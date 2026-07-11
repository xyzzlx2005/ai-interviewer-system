"""
G-11 性能优化验证测试

验收标准 B-03：P95 ≤ 5 秒（含 AI 调用链路）

本脚本对关键 API 端点进行性能测试，测量 P95 响应时间。
测试分类：
  1. 快速端点（CRUD/查询，预期 < 200ms）
  2. 中速端点（含数据库聚合/缓存，预期 < 1s）
  3. AI 端点（含 DeepSeek 调用，预期 < 5s）— 仅测 3 次（避免消耗 API 额度）

运行方式：
  cd apps/api && python -m tests.performance.test_performance
"""

from __future__ import annotations

import asyncio
import os
import statistics
import sys
import time
from dataclasses import dataclass, field

import httpx

# ── 配置 ────────────────────────────────────────────────────
BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:8000")
N_FAST = 5  # 快速端点测试次数（控制在限流阈值内）
N_AI = 3  # AI 端点测试次数（避免消耗 API 额度）
TIMEOUT = 30.0
REQUEST_INTERVAL = 1.1  # 请求间隔（秒），避免触发 60 次/分钟限流


@dataclass
class PerfResult:
    """单个端点的性能测试结果"""

    name: str
    method: str
    path: str
    times: list[float] = field(default_factory=list)
    status_codes: list[int] = field(default_factory=list)
    error: str | None = None
    is_ai: bool = False

    @property
    def p50(self) -> float:
        return statistics.median(self.times) if self.times else 0

    @property
    def p95(self) -> float:
        """P95 响应时间

        数据点 >= 20 时使用精确分位数算法；
        数据点不足时取最大值作为保守估计（P95 ≈ max when n is small）。
        """
        if not self.times:
            return 0
        if len(self.times) >= 20:
            return statistics.quantiles(self.times, n=20)[18]
        # 数据点不足时，P95 近似于最大值（保守估计）
        return max(self.times)

    @property
    def mean(self) -> float:
        return statistics.mean(self.times) if self.times else 0

    @property
    def min_t(self) -> float:
        return min(self.times) if self.times else 0

    @property
    def max_t(self) -> float:
        return max(self.times) if self.times else 0

    @property
    def pass_b03(self) -> bool:
        return self.p95 <= 5.0

    def summary(self) -> str:
        tag = "AI" if self.is_ai else "  "
        status = "✅ PASS" if self.pass_b03 else "❌ FAIL"
        codes = set(self.status_codes)
        return (
            f"  {status} [{tag}] | {self.name:38s} | "
            f"P50={self.p50*1000:7.0f}ms  P95={self.p95*1000:7.0f}ms  "
            f"Min={self.min_t*1000:7.0f}ms  Max={self.max_t*1000:7.0f}ms  "
            f"Codes={codes}"
        )


async def measure_endpoint(
    client: httpx.AsyncClient,
    name: str,
    method: str,
    path: str,
    *,
    json: dict | None = None,
    headers: dict | None = None,
    n: int = N_FAST,
    is_ai: bool = False,
) -> PerfResult:
    """对单个端点发送 n 次请求，记录响应时间

    遇到 429 限流时等待 62 秒后重试（最多重试 1 次）。
    每次请求间隔 REQUEST_INTERVAL 秒，避免触发限流中间件。
    """
    result = PerfResult(name=name, method=method, path=path, is_ai=is_ai)

    for i in range(n):
        # 请求间隔（首次不等待）
        if i > 0:
            await asyncio.sleep(REQUEST_INTERVAL)

        retry_count = 0
        while retry_count < 2:
            try:
                start = time.perf_counter()
                resp = await client.request(
                    method,
                    f"{BASE_URL}{path}",
                    json=json,
                    headers=headers,
                    timeout=TIMEOUT,
                )
                elapsed = time.perf_counter() - start

                # 遇到 429 限流，等待 62 秒后重试
                if resp.status_code == 429 and retry_count == 0:
                    print(f"    ⏳ {name} 触发限流，等待 62s 后重试...")
                    await asyncio.sleep(62)
                    retry_count += 1
                    continue

                result.times.append(elapsed)
                result.status_codes.append(resp.status_code)
                break
            except Exception as e:
                result.error = str(e)
                result.times.append(TIMEOUT)
                result.status_codes.append(0)
                break

    return result


async def run_performance_tests():
    """运行全部性能测试"""

    results: list[PerfResult] = []

    # 端点间间隔辅助函数（避免触发限流）
    async def _gap():
        await asyncio.sleep(REQUEST_INTERVAL)

    async with httpx.AsyncClient() as client:
        # ── 1. 健康检查 ────────────────────────────────────
        results.append(
            await measure_endpoint(client, "健康检查", "GET", "/health", n=5)
        )

        # ── 2. 用户注册/登录 ──────────────────────────────
        ts = int(time.time())
        test_user = {
            "username": f"perf_test_{ts}",
            "password": "TestPass123!",
            "email": f"perf_{ts}@test.com",
        }
        try:
            await client.post(
                f"{BASE_URL}/api/auth/register",
                json=test_user,
                timeout=10.0,
            )
        except Exception:
            pass

        login_resp = await client.post(
            f"{BASE_URL}/api/auth/login",
            json={"username": test_user["username"], "password": test_user["password"]},
            timeout=10.0,
        )
        user_token = None
        if login_resp.status_code == 200:
            user_token = login_resp.json().get("access_token")

        user_headers = {"Authorization": f"Bearer {user_token}"} if user_token else {}

        # Admin 登录
        admin_login = await client.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={"username": "admin", "password": "admin123"},
            timeout=10.0,
        )
        admin_token = None
        if admin_login.status_code == 200:
            admin_token = admin_login.json().get("access_token")

        admin_headers = {"Authorization": f"Bearer {admin_token}"} if admin_token else {}

        # ── 3. 快速端点（公开，无需认证） ──────────────────
        results.append(
            await measure_endpoint(
                client, "文章列表", "GET", "/api/articles?page=1&page_size=10"
            )
        )

        results.append(
            await measure_endpoint(
                client, "文章分类", "GET", "/api/articles/categories"
            )
        )

        results.append(
            await measure_endpoint(
                client, "题目列表", "GET", "/api/questions?page=1&page_size=10"
            )
        )

        results.append(
            await measure_endpoint(
                client, "行业概览", "GET", "/api/industry/overview"
            )
        )

        results.append(
            await measure_endpoint(
                client, "行业薪资趋势", "GET", "/api/industry/salary-trend?industry=IT"
            )
        )

        results.append(
            await measure_endpoint(
                client, "行业需求趋势", "GET", "/api/industry/demand-trend?industry=IT"
            )
        )

        results.append(
            await measure_endpoint(
                client, "岗位列表", "GET", "/api/positions"
            )
        )

        # ── 4. 用户认证端点 ──────────────────────────────
        if user_token:
            results.append(
                await measure_endpoint(
                    client,
                    "用户信息",
                    "GET",
                    "/api/auth/me",
                    headers=user_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "职业路径列表",
                    "GET",
                    "/api/career/pathways",
                    headers=user_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "面试会话列表",
                    "GET",
                    "/api/interview/sessions?page=1&page_size=10",
                    headers=user_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "职业测评列表",
                    "GET",
                    "/api/career/assessments?page=1&page_size=10",
                    headers=user_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "用户简历",
                    "GET",
                    "/api/resume",
                    headers=user_headers,
                )
            )

        # ── 5. Admin 端点 ────────────────────────────────
        if admin_token:
            results.append(
                await measure_endpoint(
                    client,
                    "Admin-数据看板汇总",
                    "GET",
                    "/api/admin/dashboard/summary",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-用户增长",
                    "GET",
                    "/api/admin/dashboard/user-growth",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-用户列表",
                    "GET",
                    "/api/admin/users?page=1&page_size=10",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-文章列表",
                    "GET",
                    "/api/admin/content/articles?page=1&page_size=10",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-题目列表",
                    "GET",
                    "/api/admin/questions?page=1&page_size=10",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-面试记录列表",
                    "GET",
                    "/api/admin/interviews?page=1&page_size=10",
                    headers=admin_headers,
                )
            )

            results.append(
                await measure_endpoint(
                    client,
                    "Admin-操作日志",
                    "GET",
                    "/api/admin/logs?page=1&page_size=10",
                    headers=admin_headers,
                )
            )

        # ── 6. AI 端点（仅测 3 次，避免消耗 API 额度） ────
        if user_token:
            # 创建面试会话（会触发 AI 出题）
            results.append(
                await measure_endpoint(
                    client,
                    "AI-创建面试会话",
                    "POST",
                    "/api/interview/sessions",
                    json={
                        "position_id": 1,
                        "difficulty": 3,
                        "question_count": 5,
                    },
                    headers=user_headers,
                    n=N_AI,
                    is_ai=True,
                )
            )

            # 行业 AI 分析
            results.append(
                await measure_endpoint(
                    client,
                    "AI-行业分析",
                    "GET",
                    "/api/industry/IT/analysis",
                    headers=user_headers,
                    n=N_AI,
                    is_ai=True,
                )
            )

            # 简历优化（需要先有简历，可能失败但能测响应时间）
            results.append(
                await measure_endpoint(
                    client,
                    "AI-简历优化",
                    "POST",
                    "/api/resume/optimize",
                    json={
                        "resume_text": "前端开发工程师，3年经验，熟练 React/Vue/TypeScript",
                        "target_position": "高级前端开发工程师",
                    },
                    headers=user_headers,
                    n=N_AI,
                    is_ai=True,
                )
            )

            # TTS 生成
            results.append(
                await measure_endpoint(
                    client,
                    "AI-TTS语音合成",
                    "POST",
                    "/api/tts/generate",
                    json={"text": "你好，欢迎参加面试。", "voice": "zh-CN-YunjianNeural"},
                    headers=user_headers,
                    n=N_AI,
                    is_ai=True,
                )
            )

    return results


def print_report(results: list[PerfResult]):
    """打印性能测试报告"""

    print("\n" + "=" * 130)
    print("  G-11 性能优化验证报告 — B-03 验收标准：P95 ≤ 5s")
    print("=" * 130)
    print(f"  测试目标：{BASE_URL}")
    print(f"  快速端点请求次数：{N_FAST} | AI 端点请求次数：{N_AI}")
    print(f"  测试时间：{time.strftime('%Y-%m-%d %H:%M:%S')}")
    print("-" * 130)

    # 分类打印
    print("\n  ── 快速端点（CRUD/查询） ────────────────────────────────────────────────────────────────")
    pass_fast = 0
    fail_fast = 0
    for r in results:
        if not r.is_ai:
            if r.error:
                print(f"  ❌ ERROR | {r.name:38s} | {r.error}")
                fail_fast += 1
                continue
            print(r.summary())
            if r.pass_b03:
                pass_fast += 1
            else:
                fail_fast += 1

    print("\n  ── AI 端点（含 DeepSeek/TTS 调用链路） ─────────────────────────────────────────────────")
    pass_ai = 0
    fail_ai = 0
    for r in results:
        if r.is_ai:
            if r.error:
                print(f"  ❌ ERROR | {r.name:38s} | {r.error}")
                fail_ai += 1
                continue
            print(r.summary())
            if r.pass_b03:
                pass_ai += 1
            else:
                fail_ai += 1

    total_pass = pass_fast + pass_ai
    total_fail = fail_fast + fail_ai
    total = total_pass + total_fail

    print("\n" + "-" * 130)
    print(f"  总计：{total} 个端点 | ✅ {total_pass} 通过 | ❌ {total_fail} 失败")
    print(f"    快速端点：{pass_fast + fail_fast} 个 | ✅ {pass_fast} | ❌ {fail_fast}")
    print(f"    AI 端点：{pass_ai + fail_ai} 个 | ✅ {pass_ai} | ❌ {fail_ai}")
    print(f"  验收标准 B-03（P95 ≤ 5s）：{'✅ 通过' if total_fail == 0 else '❌ 未通过'}")
    print("=" * 130 + "\n")

    return total_fail == 0


def main():
    results = asyncio.run(run_performance_tests())
    all_pass = print_report(results)
    sys.exit(0 if all_pass else 1)


if __name__ == "__main__":
    main()
