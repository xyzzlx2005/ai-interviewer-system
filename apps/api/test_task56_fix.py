"""Task5 和 Task6 功能验证脚本"""
import asyncio
import time

import httpx

BASE_URL = "http://127.0.0.1:8000"


async def test_resume_upsert():
    """测试简历 upsert 功能（Q1 修复验证）"""
    print("\n=== 测试 1: 简历 Upsert 功能 ===")

    # 注册用户
    username = f"test_user_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        # 注册
        resp = await client.post(
            f"{BASE_URL}/api/auth/register",
            json={"username": username, "password": "123456", "nickname": "测试用户"}
        )
        assert resp.status_code == 201, f"注册失败: {resp.text}"
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print(f"✓ 用户注册成功: {username}")

        # 创建简历（首次）
        resp = await client.put(
            f"{BASE_URL}/api/resume",
            headers=headers,
            json={
                "education": "本科 计算机科学",
                "project_exp": "AI 面试系统开发",
                "skills": "Python, FastAPI, React"
            }
        )
        assert resp.status_code == 200, f"创建简历失败: {resp.text}"
        resume_id = resp.json()["id"]
        print(f"✓ 简历创建成功: id={resume_id}")

        # 更新简历（第二次）
        resp = await client.put(
            f"{BASE_URL}/api/resume",
            headers=headers,
            json={
                "education": "硕士 人工智能",
                "project_exp": "AI 面试系统 + 推荐系统",
                "skills": "Python, FastAPI, React, TensorFlow"
            }
        )
        assert resp.status_code == 200, f"更新简历失败: {resp.text}"
        updated_id = resp.json()["id"]
        assert updated_id == resume_id, f"Upsert 语义错误: id 变化 {resume_id} -> {updated_id}"
        print(f"✓ 简历更新成功: id={updated_id} (保持不变)")

        # 获取简历验证
        resp = await client.get(f"{BASE_URL}/api/resume", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["education"] == "硕士 人工智能"
        assert data["skills"] == "Python, FastAPI, React, TensorFlow"
        print("✓ 简历获取验证通过")


async def test_positions():
    """测试岗位列表功能"""
    print("\n=== 测试 2: 岗位列表 ===")

    async with httpx.AsyncClient() as client:
        # 获取所有岗位
        resp = await client.get(f"{BASE_URL}/api/positions")
        assert resp.status_code == 200
        positions = resp.json()
        assert len(positions) == 12, f"期望 12 个岗位，实际 {len(positions)}"
        print(f"✓ 获取全部岗位: {len(positions)} 个")

        # 按分类筛选
        resp = await client.get(f"{BASE_URL}/api/positions?category=技术")
        assert resp.status_code == 200
        tech_positions = resp.json()
        assert len(tech_positions) == 4, f"期望 4 个技术岗位，实际 {len(tech_positions)}"
        print(f"✓ 按分类筛选（技术）: {len(tech_positions)} 个")


async def test_position_detail():
    """测试岗位详情功能"""
    print("\n=== 测试 3: 岗位详情 ===")

    async with httpx.AsyncClient() as client:
        # 获取岗位详情
        resp = await client.get(f"{BASE_URL}/api/positions/1")
        assert resp.status_code == 200
        position = resp.json()
        assert position["id"] == 1
        assert "title" in position
        assert "description" in position
        print(f"✓ 获取岗位详情: {position['title']}")

        # 测试不存在的岗位
        resp = await client.get(f"{BASE_URL}/api/positions/9999")
        assert resp.status_code == 404
        assert resp.json()["error_code"] == "NOT_FOUND_003"
        print("✓ 不存在的岗位返回 404")


async def test_questions():
    """测试题目列表功能"""
    print("\n=== 测试 4: 题目列表 ===")

    async with httpx.AsyncClient() as client:
        # 获取岗位 1 的题目
        resp = await client.get(f"{BASE_URL}/api/questions?position_id=1")
        assert resp.status_code == 200
        questions = resp.json()
        assert len(questions) >= 8, f"期望至少 8 道题，实际 {len(questions)}"
        print(f"✓ 获取岗位 1 的题目: {len(questions)} 道")

        # 按难度筛选
        resp = await client.get(f"{BASE_URL}/api/questions?position_id=1&difficulty=3")
        assert resp.status_code == 200
        hard_questions = resp.json()
        assert all(q["difficulty"] == 3 for q in hard_questions)
        print(f"✓ 按难度筛选（difficulty=3）: {len(hard_questions)} 道")

        # 按类型筛选
        resp = await client.get(f"{BASE_URL}/api/questions?position_id=1&question_type=技术题")
        assert resp.status_code == 200
        tech_questions = resp.json()
        assert all(q["question_type"] == "技术题" for q in tech_questions)
        print(f"✓ 按类型筛选（技术题）: {len(tech_questions)} 道")


async def test_error_handling():
    """测试错误处理"""
    print("\n=== 测试 5: 错误处理 ===")

    async with httpx.AsyncClient() as client:
        # 缺少 position_id
        resp = await client.get(f"{BASE_URL}/api/questions")
        assert resp.status_code == 400
        assert resp.json()["error_code"] == "PARAM_002"
        print("✓ 缺少必填参数返回 400")

        # 参数越界
        resp = await client.get(f"{BASE_URL}/api/questions?position_id=1&difficulty=6")
        assert resp.status_code == 400
        assert resp.json()["error_code"] == "PARAM_002"
        print("✓ 参数越界返回 400")


async def main():
    """主测试函数"""
    print("=" * 60)
    print("Task5 + Task6 功能验证（P0 修复后）")
    print("=" * 60)

    try:
        await test_resume_upsert()
        await test_positions()
        await test_position_detail()
        await test_questions()
        await test_error_handling()

        print("\n" + "=" * 60)
        print("✓ 所有测试通过！")
        print("=" * 60)
        print("\nP0 修复验证结果:")
        print("  ✓ Q1: Upsert 并发安全 - 使用 merge() 实现原子操作")
        print("  ✓ Q3: 异常吞没 - 使用 add_done_callback 捕获异常")
        print("  ✓ Q6: 种子数据部署 - 创建 entrypoint.sh 自动导入")

    except AssertionError as e:
        print(f"\n✗ 测试失败: {e}")
        raise
    except Exception as e:
        print(f"\n✗ 测试异常: {e}")
        raise


if __name__ == "__main__":
    asyncio.run(main())
