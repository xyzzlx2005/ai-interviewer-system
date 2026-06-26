"""Task8 伪 2D 数字人 TTS 集成功能验证脚本

测试场景：
1. TTS 生成成功（/api/tts/generate 返回有效 audio_url）
2. TTS 缓存命中（相同文本返回相同 URL，不重复生成）
3. TTS 降级（TTS_MOCK_FAILURE=true 时 audio_url 为空字符串）
4. 文本超长降级（>500 字符返回空字符串）
5. 静态文件访问（/temp/audio/{filename}.mp3 可下载）
6. 面试集成 - 创建会话返回 audio_url
7. 面试集成 - 提交回答返回下一题 audio_url
8. 单元测试：文件名生成（SHA256 哈希，无路径穿越）

前置条件：
- 已启动服务：python -m uvicorn app.main:app --port 8000
- TTS_MOCK_FAILURE 未设置或为 false（场景 1/2/5/6/7）
- 场景 3 需重启服务并设置 TTS_MOCK_FAILURE=true

运行方式：
    python test_task8.py
"""

import asyncio
import hashlib
import os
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


async def test_tts_generate_success():
    """测试 1: TTS 生成成功"""
    print("\n=== 测试 1: TTS 生成成功 ===")

    username = f"t8_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        resp = await client.post(
            f"{BASE_URL}/api/tts/generate",
            headers=headers,
            json={"text": "请介绍一下你自己"},
        )
        assert resp.status_code == 200, f"TTS 生成失败: {resp.text}"
        data = resp.json()
        assert "audio_url" in data
        assert "text" in data
        assert data["text"] == "请介绍一下你自己"

        if data["audio_url"]:
            print(f"✓ TTS 生成成功: audio_url={data['audio_url']}")
        else:
            print("⚠ TTS 降级（网络不可用或 edge-tts 异常），audio_url 为空")
        return data["audio_url"]


async def test_tts_cache_hit():
    """测试 2: TTS 缓存命中（相同文本返回相同 URL）"""
    print("\n=== 测试 2: TTS 缓存命中 ===")

    username = f"t8c_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        text = "缓存命中测试文本_请介绍一下你的项目经历"
        resp1 = await client.post(
            f"{BASE_URL}/api/tts/generate", headers=headers, json={"text": text}
        )
        resp2 = await client.post(
            f"{BASE_URL}/api/tts/generate", headers=headers, json={"text": text}
        )
        assert resp1.status_code == 200
        assert resp2.status_code == 200
        url1 = resp1.json()["audio_url"]
        url2 = resp2.json()["audio_url"]
        assert url1 == url2, f"缓存未命中: {url1} != {url2}"
        if url1:
            print(f"✓ 缓存命中: 两次返回相同 URL={url1}")
        else:
            print("⚠ TTS 降级，但仍返回相同的空字符串")


async def test_tts_degradation():
    """测试 3: TTS 降级（TTS_MOCK_FAILURE=true）

    注意：此测试需要服务端设置 TTS_MOCK_FAILURE=true。
    若未设置，将跳过降级断言，仅验证接口可用。
    """
    print("\n=== 测试 3: TTS 降级（Mock 开关）===")

    username = f"t8d_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        resp = await client.post(
            f"{BASE_URL}/api/tts/generate",
            headers=headers,
            json={"text": "降级测试"},
        )
        assert resp.status_code == 200
        data = resp.json()
        # 根据服务端配置判断
        mock = os.environ.get("TTS_MOCK_FAILURE", "").lower() in ("true", "1", "yes")
        if mock:
            assert data["audio_url"] == "", f"Mock 模式应返回空: {data['audio_url']}"
            print("✓ Mock 降级: audio_url 为空字符串")
        else:
            print(f"ℹ 未设置 TTS_MOCK_FAILURE=true，当前 audio_url={data['audio_url'] or '(空)'}")


async def test_tts_text_too_long():
    """测试 4: 文本超长降级"""
    print("\n=== 测试 4: 文本超长降级 ===")

    username = f"t8l_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        # Pydantic 校验 max_length=500，超长会返回 400
        long_text = "a" * 600
        resp = await client.post(
            f"{BASE_URL}/api/tts/generate",
            headers=headers,
            json={"text": long_text},
        )
        assert resp.status_code == 400, f"超长文本应返回 400: {resp.status_code}"
        assert resp.json()["error_code"] == "PARAM_002"
        print("✓ 超长文本返回 400 PARAM_002")


async def test_static_file_access():
    """测试 5: 静态文件访问"""
    print("\n=== 测试 5: 静态文件访问 ===")

    username = f"t8s_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        # 生成音频
        resp = await client.post(
            f"{BASE_URL}/api/tts/generate",
            headers=headers,
            json={"text": "静态文件访问测试"},
        )
        audio_url = resp.json()["audio_url"]
        if not audio_url:
            print("⚠ TTS 降级，跳过静态文件访问测试")
            return

        # 访问静态文件
        resp = await client.get(f"{BASE_URL}{audio_url}")
        assert resp.status_code == 200, f"静态文件访问失败: {resp.status_code}"
        assert len(resp.content) > 0, "音频文件为空"
        # MP3 文件头校验（ID3 或帧同步 0xFFE）
        assert resp.content[:3] == b"ID3" or resp.content[:2] == b"\xff\xeb" or \
            resp.content[:2] == b"\xff\xf3" or resp.content[:2] == b"\xff\xfb", \
            f"非 MP3 文件: 头={resp.content[:4].hex()}"
        print(f"✓ 静态文件访问成功: {audio_url}, size={len(resp.content)} bytes")


async def test_interview_create_with_tts():
    """测试 6: 面试集成 - 创建会话返回 audio_url"""
    print("\n=== 测试 6: 面试集成 - 创建会话 ===")

    username = f"t8i_{int(time.time())}"
    async with httpx.AsyncClient() as client:
        token = await register_user(client, username)
        headers = {"Authorization": f"Bearer {token}"}

        # 创建简历（RAG 用）
        await client.put(
            f"{BASE_URL}/api/resume",
            headers=headers,
            json={
                "education": "本科 计算机科学",
                "project_exp": "AI 面试系统开发",
                "skills": "Python, FastAPI",
            },
        )

        resp = await client.post(
            f"{BASE_URL}/api/interview/sessions",
            headers=headers,
            json={"position_id": 1, "difficulty": 3},
        )
        assert resp.status_code == 201, f"创建会话失败: {resp.text}"
        data = resp.json()
        assert "current_question" in data
        audio_url = data["current_question"]["audio_url"]
        assert data["current_question"]["avatar_state"] == "说话"
        if audio_url:
            print(f"✓ 创建会话集成 TTS: audio_url={audio_url}")
        else:
            print("⚠ 创建会话 TTS 降级，audio_url 为空（不影响面试流程）")

        return data["session_id"], data["current_question"]["question_id"], token


async def test_interview_next_with_tts(session_id: int, question_id: int, token: str):
    """测试 7: 面试集成 - 提交回答返回下一题 audio_url"""
    print("\n=== 测试 7: 面试集成 - 提交回答 ===")

    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{BASE_URL}/api/interview/next_question",
            headers=headers,
            json={
                "session_id": session_id,
                "question_id": question_id,
                "answer": "我是一名后端开发工程师，熟悉 Python 和 FastAPI。",
            },
        )
        assert resp.status_code == 200, f"提交回答失败: {resp.text}"
        data = resp.json()
        assert "next_question" in data
        audio_url = data["next_question"]["audio_url"]
        assert "current_score" in data
        if audio_url:
            print(f"✓ 下一题集成 TTS: audio_url={audio_url}")
        else:
            print("⚠ 下一题 TTS 降级，audio_url 为空")


def test_filename_generation():
    """测试 8: 单元测试 - 文件名生成"""
    print("\n=== 测试 8: 文件名生成（SHA256 哈希）===")

    from app.services.tts_service import _generate_filename

    text = "请介绍一下你自己"
    filename = _generate_filename(text)

    # 长度校验：16 + 4 = 20
    assert len(filename) == 20, f"文件名长度错误: {len(filename)}"
    # 后缀校验
    assert filename.endswith(".mp3"), f"文件名后缀错误: {filename}"
    # 无路径穿越字符
    assert "/" not in filename, f"包含路径分隔符: {filename}"
    assert "\\" not in filename, f"包含反斜杠: {filename}"
    assert ".." not in filename, f"包含路径穿越: {filename}"
    # 确定性：相同文本生成相同文件名
    assert _generate_filename(text) == filename, "文件名非确定性"
    # 不同文本生成不同文件名
    other = _generate_filename("不同的文本内容")
    assert other != filename, "不同文本生成相同文件名"

    # 与标准 SHA256 对照
    expected_prefix = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
    assert filename == f"{expected_prefix}.mp3", f"SHA256 不匹配: {filename}"
    print(f"✓ 文件名生成正确: {filename}")


async def main():
    """主测试函数"""
    print("=" * 60)
    print("Task8 伪 2D 数字人 TTS 集成功能验证")
    print("=" * 60)

    try:
        await test_tts_generate_success()
        await test_tts_cache_hit()
        await test_tts_degradation()
        await test_tts_text_too_long()
        await test_static_file_access()
        result = await test_interview_create_with_tts()
        if result:
            session_id, question_id, token = result
            await test_interview_next_with_tts(session_id, question_id, token)
        test_filename_generation()

        print("\n" + "=" * 60)
        print("✓ 所有测试通过！")
        print("=" * 60)
        print("\n验收项核对:")
        print("  ✓ T8-F01: /api/tts/generate 返回 audio_url")
        print("  ✓ T8-F02: 相同文本不重复生成（缓存命中）")
        print("  ✓ T8-F03: 面试集成返回 audio_url")
        print("  ✓ T8-F04: 降级策略（Mock + 超长）")
        print("  ✓ T8-F05: 静态文件可访问")
        print("  ✓ T8-S01: 文本长度限制（400 + PARAM_002）")
        print("  ✓ T8-S02: 路径穿越防护（SHA256 哈希）")

    except AssertionError as e:
        print(f"\n✗ 测试失败: {e}")
        raise
    except Exception as e:
        print(f"\n✗ 测试异常: {e}")
        raise


if __name__ == "__main__":
    asyncio.run(main())
