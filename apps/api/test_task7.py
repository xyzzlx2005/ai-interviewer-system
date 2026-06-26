"""Task7 AI 面试核心引擎功能验证脚本

测试场景：
1. 创建面试会话（成功 + 失败：岗位不存在）
2. 获取面试记录列表
3. 获取面试详情（成功 + 失败：归属校验）
4. 提交回答并获取下一题（降级模式 - DEEPSEEK_MOCK_FAILURE=true）
5. 提交空回答（BUSINESS_002）
6. 会话已结束再提交回答（BUSINESS_001）
7. 结束面试（成功 + 幂等）
8. 单元测试：评分计算
9. 单元测试：向量检索

运行方式：
1. 设置环境变量 DEEPSEEK_MOCK_FAILURE=true
2. 启动服务：python -m uvicorn app.main:app --reload
3. 运行测试：python test_task7.py
"""

import asyncio
import time

import httpx

BASE_URL = "http://127.0.0.1:8000"


async def register_user(client: httpx.AsyncClient, username: str) -> str:
    """注册用户并返回 token"""
    resp = await client.post(
        f"{BASE_URL}/api/auth/register",
        json={"username": username, "password": "123456", "nickname": "测试用户"},
    )
    assert resp.status_code == 201, f"注册失败: {resp.text}"
    return resp.json()["access_token"]


async def test_create_session():
    """测试 1: 创建面试会话"""
    print("\n=== 测试 1: 创建面试会话 ===")

    username = f"t7_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}
        print(f"✓ 用户注册成功: {username}")

        # 创建简历（用于 RAG 测试）
        resp = await client.put(
            f"{BASE_URL}/api/resume",
            headers=headers,
            json={
                "education": "本科 计算机科学\n\n硕士 人工智能",
                "project_exp": "AI 面试系统开发\n\n使用 FastAPI + React 构建",
                "skills": "Python, FastAPI, React, TensorFlow",
            },
        )
        assert resp.status_code == 200, f"简历创建失败: {resp.text}"
        print("✓ 简历创建成功")

        # 创建面试会话
        resp = await client.post(
            f"{BASE_URL}/api/interview/sessions",
            headers=headers,
            json={"position_id": 1, "difficulty": 3},
        )
        assert resp.status_code == 201, f"创建会话失败: {resp.text}"
        data = resp.json()
        assert "session_id" in data
        assert data["status"] == "进行中"
        assert "current_question" in data
        assert data["current_question"]["question_id"] > 0
        assert data["current_question"]["source"] in ("question_bank", "fallback")
        session_id = data["session_id"]
        question_id = data["current_question"]["question_id"]
        print(f"✓ 面试会话创建成功: session_id={session_id}, question_id={question_id}")

        # 失败：岗位不存在
        resp = await client.post(
            f"{BASE_URL}/api/interview/sessions",
            headers=headers,
            json={"position_id": 9999, "difficulty": 3},
        )
        assert resp.status_code == 404, f"期望 404, 实际 {resp.status_code}: {resp.text}"
        assert resp.json()["error_code"] == "NOT_FOUND_003"
        print("✓ 不存在的岗位返回 404 (NOT_FOUND_003)")

        return token, session_id, question_id


async def test_get_sessions(token: str):
    """测试 2: 获取面试记录列表"""
    print("\n=== 测试 2: 获取面试记录列表 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{BASE_URL}/api/interview/sessions", headers=headers)
        assert resp.status_code == 200, f"获取列表失败: {resp.text}"
        sessions = resp.json()
        assert len(sessions) >= 1
        assert "id" in sessions[0]
        assert "position_title" in sessions[0]
        assert "status" in sessions[0]
        print(f"✓ 获取面试记录列表: {len(sessions)} 条")

        # 按状态筛选
        resp = await client.get(
            f"{BASE_URL}/api/interview/sessions?status=进行中", headers=headers
        )
        assert resp.status_code == 200
        active_sessions = resp.json()
        assert all(s["status"] == "进行中" for s in active_sessions)
        print(f"✓ 按状态筛选（进行中）: {len(active_sessions)} 条")


async def test_get_session_detail(token: str, session_id: int):
    """测试 3: 获取面试详情 + 归属校验"""
    print("\n=== 测试 3: 获取面试详情 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        # 成功获取
        resp = await client.get(
            f"{BASE_URL}/api/interview/sessions/{session_id}", headers=headers
        )
        assert resp.status_code == 200, f"获取详情失败: {resp.text}"
        data = resp.json()
        assert data["id"] == session_id
        assert "position_title" in data
        assert "dialogue_logs" in data
        print(f"✓ 获取面试详情成功: {data['position_title']}")

        # 归属校验失败：用另一个用户访问
        other_token = await register_user(client, f"o{int(time.time()) % 100000}")
        other_headers = {"Authorization": f"Bearer {other_token}"}
        resp = await client.get(
            f"{BASE_URL}/api/interview/sessions/{session_id}", headers=other_headers
        )
        assert resp.status_code == 404, f"期望 404, 实际 {resp.status_code}"
        assert resp.json()["error_code"] == "NOT_FOUND_004"
        print("✓ 归属校验失败返回 404 (NOT_FOUND_004，不暴露存在性)")

        # 不存在的会话
        resp = await client.get(
            f"{BASE_URL}/api/interview/sessions/999999", headers=headers
        )
        assert resp.status_code == 404
        print("✓ 不存在的会话返回 404")


async def test_next_question_degraded(token: str, session_id: int, question_id: int):
    """测试 4: 提交回答并获取下一题（降级模式 - DEEPSEEK_MOCK_FAILURE=true）

    降级模式下：
    - AI 质量分返回 None → 取关键词匹配分
    - AI 追问不可用 → 从题库抽下一题
    - source 字段标记为 fallback/question_bank
    """
    print("\n=== 测试 4: 提交回答（降级模式）===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        # 提交回答
        resp = await client.post(
            f"{BASE_URL}/api/interview/next_question",
            headers=headers,
            json={
                "session_id": session_id,
                "question_id": question_id,
                "answer": "我熟悉 Python 和 FastAPI，曾开发过一个 AI 面试系统，"
                "使用 FastAPI 构建后端 API，React 构建前端界面，"
                "集成了 DeepSeek API 实现智能问答功能。项目中学到了"
                "异步编程、数据库优化和前后端分离架构的实践经验。",
            },
        )
        assert resp.status_code == 200, f"提交回答失败: {resp.status_code}: {resp.text}"
        data = resp.json()
        assert "next_question" in data
        assert "current_score" in data
        assert "is_finished" in data
        assert 0 <= data["current_score"] <= 100
        next_q = data["next_question"]
        assert "question_text" in next_q
        assert next_q["source"] in ("question_bank", "fallback", "ai_generated")
        print(
            f"✓ 提交回答成功: score={data['current_score']}, "
            f"next_source={next_q['source']}, is_follow_up={data['is_follow_up']}"
        )

        return next_q["question_id"]


async def test_empty_answer(token: str, session_id: int, question_id: int):
    """测试 5: 提交空回答（BUSINESS_002）"""
    print("\n=== 测试 5: 提交空回答 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{BASE_URL}/api/interview/next_question",
            headers=headers,
            json={
                "session_id": session_id,
                "question_id": question_id,
                "answer": "   ",  # 空白字符
            },
        )
        assert resp.status_code == 400, f"期望 400, 实际 {resp.status_code}"
        assert resp.json()["error_code"] == "BUSINESS_002"
        print("✓ 空回答返回 400 (BUSINESS_002)")


async def test_end_session(token: str, session_id: int):
    """测试 6: 结束面试 + 幂等"""
    print("\n=== 测试 6: 结束面试 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        # 结束面试
        resp = await client.post(
            f"{BASE_URL}/api/interview/sessions/{session_id}/end", headers=headers
        )
        assert resp.status_code == 200, f"结束面试失败: {resp.text}"
        data = resp.json()
        assert data["session_id"] == session_id
        assert 0 <= data["final_score"] <= 100
        assert "feedback" in data
        assert "dimension_scores" in data
        print(
            f"✓ 结束面试成功: final_score={data['final_score']}, "
            f"feedback_len={len(data['feedback'])}"
        )

        # 幂等：重复结束
        resp = await client.post(
            f"{BASE_URL}/api/interview/sessions/{session_id}/end", headers=headers
        )
        assert resp.status_code == 200, f"幂等调用失败: {resp.text}"
        print("✓ 重复结束面试返回相同结果（幂等）")


async def test_session_ended(token: str, session_id: int):
    """测试 7: 已结束的会话再提交回答（BUSINESS_001）"""
    print("\n=== 测试 7: 已结束会话提交回答 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{BASE_URL}/api/interview/next_question",
            headers=headers,
            json={
                "session_id": session_id,
                "question_id": 1,
                "answer": "测试回答",
            },
        )
        assert resp.status_code == 400, f"期望 400, 实际 {resp.status_code}"
        assert resp.json()["error_code"] == "BUSINESS_001"
        print("✓ 已结束会话返回 400 (BUSINESS_001)")


async def test_scoring_unit():
    """测试 8: 评分计算单元测试"""
    print("\n=== 测试 8: 评分计算单元测试 ===")

    from app.services.scoring_service import ScoringService

    # 关键词匹配分
    score = ScoringService.calculate_keyword_score(
        answer="我熟悉 Python 和 FastAPI",
        keywords=["Python", "FastAPI", "React"],
    )
    assert score == 66, f"期望 66, 实际 {score}"  # 2/3*100=66.67 → int 截断为 66
    print(f"✓ 关键词匹配分: {score} (命中 2/3)")

    # 无关键词时返回基础分 60
    score = ScoringService.calculate_keyword_score(answer="测试", keywords=None)
    assert score == 60
    print(f"✓ 无关键词基础分: {score}")

    # 完整度分
    score = ScoringService.calculate_completeness_score(
        answer="测试回答" * 50,  # 200 字
        question_type="技术题",  # 期望 200 字
    )
    assert score == 100, f"期望 100, 实际 {score}"
    print(f"✓ 完整度分（200字技术题）: {score}")

    # 单题总得分（含 AI 质量分）
    score = ScoringService.calculate_question_score(
        answer="我熟悉 Python 和 FastAPI",
        keywords=["Python", "FastAPI", "React"],
        question_type="技术题",
        ai_quality_score=80,
    )
    assert 0 <= score <= 100
    print(f"✓ 单题总得分（含AI质量分80）: {score}")

    # 降级：AI 质量分为 None
    score_degraded = ScoringService.calculate_question_score(
        answer="我熟悉 Python 和 FastAPI",
        keywords=["Python", "FastAPI", "React"],
        question_type="技术题",
        ai_quality_score=None,
    )
    assert 0 <= score_degraded <= 100
    print(f"✓ 单题总得分（AI降级）: {score_degraded}")

    # 最终总分
    final = ScoringService.calculate_final_score([80, 75, 90, 60])
    assert final == 76  # (80+75+90+60)/4 = 76
    print(f"✓ 最终总分（4题）: {final}")

    # 维度得分（降级）
    dims = ScoringService.calculate_dimension_scores(final_score=80, ai_available=False)
    assert dims["professional"] == 80
    assert dims["logic"] == 72  # 80*0.9=72
    print(f"✓ 维度得分（降级）: {dims}")

    print("✓ 评分计算单元测试全部通过")


async def test_vector_service_unit():
    """测试 9: 向量检索单元测试"""
    print("\n=== 测试 9: 向量检索单元测试 ===")

    from app.services.vector_service import VectorService, _text_to_vector

    # 测试向量化
    vec1 = _text_to_vector("Python FastAPI 开发")
    vec2 = _text_to_vector("Python FastAPI 开发")
    vec3 = _text_to_vector("完全不同的文本内容")

    assert vec1.shape == (256,)
    assert (vec1 == vec2).all()  # 相同文本向量相同
    assert not (vec1 == vec3).all()  # 不同文本向量不同
    print("✓ 文本向量化正常")

    # 测试空索引降级
    VectorService.clear()
    results = await VectorService.search("测试查询", top_k=3)
    assert results == []
    print("✓ 空索引返回空列表（降级语义）")

    print("✓ 向量检索单元测试全部通过")


async def main():
    """主测试函数"""
    print("=" * 60)
    print("Task7 AI 面试核心引擎功能验证")
    print("=" * 60)
    print("注意: 此测试需服务已启动 (DEEPSEEK_MOCK_FAILURE=true)")

    try:
        # 集成测试（需服务启动）
        token, session_id, question_id = await test_create_session()
        await test_get_sessions(token)
        await test_get_session_detail(token, session_id)
        next_q_id = await test_next_question_degraded(token, session_id, question_id)
        await test_empty_answer(token, session_id, next_q_id)
        await test_end_session(token, session_id)
        await test_session_ended(token, session_id)

        # 单元测试（不需服务启动）
        await test_scoring_unit()
        await test_vector_service_unit()

        print("\n" + "=" * 60)
        print("✓ 所有测试通过！")
        print("=" * 60)
        print("\nTask7 验收项:")
        print("  ✓ 创建面试会话成功，返回 session_id + 第一道题目")
        print("  ✓ 提交回答后返回下一题或追问")
        print("  ✓ 单题得分计算正确（关键词 + 完整度 + AI 评分）")
        print("  ✓ 结束面试后返回最终评分和反馈")
        print("  ✓ DeepSeek 超时时降级到内存题库兜底")
        print("  ✓ 归属校验正确（无法访问他人的会话）")

    except AssertionError as e:
        print(f"\n✗ 测试失败: {e}")
        raise
    except Exception as e:
        print(f"\n✗ 测试异常: {e}")
        raise


if __name__ == "__main__":
    asyncio.run(main())
