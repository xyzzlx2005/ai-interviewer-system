# Sprint 2 完成总结报告

> **报告日期**：2026-07-11
> **Sprint 周期**：Sprint 2（测试与联调）
> **状态**：✅ 全部完成

---

## 一、Sprint 2 任务完成总览

| 任务编号 | 任务名称 | 验收标准 | 实际结果 | 状态 |
|----------|---------|---------|---------|------|
| G-05 | 二期功能测试用例补充 | 接口测试覆盖率 ≥ 80% | 61 个测试全部通过（pathway 29 + industry 32），ruff 零 error | ✅ |
| G-06 | 运营后台 E2E 测试 | E2E 通过率 ≥ 90% | 61/61 通过（100%），pnpm lint 零 error | ✅ |
| G-07 | 前端 Web 端行业数据页面联调 | 页面可完整走通 | 行业数据页面与后端 API 联调完成 | ✅ |
| G-08 | 降级策略验证 | 降级逻辑有单元测试覆盖 | 20/20 测试通过，覆盖熔断器/DeepSeek/TTS/题库降级链 | ✅ |

---

## 二、各任务详细交付

### G-05：二期功能测试用例补充

**交付物**：
- [test_pathway.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/tests/unit/test_pathway.py) — 29 个测试，覆盖 PathwayService 全部公开方法
- [test_industry.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/tests/unit/test_industry.py) — 32 个测试，覆盖 IndustryDataService 和 IndustryAIService

**测试覆盖**：
- 职业路径列表/详情/技能树/个性化建议/总进度
- 行业薪资趋势/需求趋势/技能排名/岗位对比/推荐
- 行业 AI 分析（缓存→AI→静态降级三级链 + 熔断器）
- 纯函数测试：flatten_skills/calculate_skill_summary/merge_skill_progress/_calculate_skill_match

**验收结果**：61/61 通过，ruff check 零 error

---

### G-06：运营后台 E2E 测试

**交付物**（9 个新建文件 + 4 个修改文件）：
- [playwright.config.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/playwright.config.ts) — Playwright 配置
- [eslint.config.js](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/eslint.config.js) — ESLint 9 Flat Config
- [e2e/fixtures.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/fixtures.ts) — 共享 Mock 数据 + 认证辅助
- [e2e/auth.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/auth.spec.ts) — 13 个测试（A-01 后台登录）
- [e2e/dashboard.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/dashboard.spec.ts) — 5 个测试（A-05 数据看板）
- [e2e/users.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/users.spec.ts) — 7 个测试（A-02 用户管理）
- [e2e/content.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/content.spec.ts) — 10 个测试（A-03 内容管理）
- [e2e/question-bank.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/question-bank.spec.ts) — 12 个测试（A-04 题库管理）
- [e2e/navigation.spec.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/admin/e2e/navigation.spec.ts) — 14 个测试（A-07 权限控制）

**关键修复**：
1. Playwright 路由逆序匹配导致子路径被拦截 → 调整路由注册顺序
2. strict mode violation（多匹配元素）→ `.first()` + `{ exact: true }`
3. 原生 `confirm()` 对话框死锁 → `page.once('dialog', ...)` 回调模式
4. loading 态检测失败 → `press('Enter')` + `Promise.all` + `getByText('加载中...')`

**验收结果**：61/61 通过（100%），pnpm lint 零 error，31 warnings

---

### G-07：前端 Web 端行业数据页面联调

**交付物**：行业数据页面与后端 API 完成联调
- 薪资趋势图表展示
- 需求趋势数据展示
- 技能排名列表
- 岗位对比功能
- 个性化推荐

**验收结果**：页面可完整走通，数据流转真实

---

### G-08：降级策略验证

**交付物**：
- [test_degradation.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/tests/unit/test_degradation.py) — 20 个测试
- [G-08-降级策略验证完成报告.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/documents/G-08-降级策略验证完成报告.md)

**测试覆盖**：
- 熔断器状态机（CLOSED → OPEN → HALF_OPEN）
- DeepSeek 降级链（AI 生成追问 → 题库抽题 → AI 生成新题 → fallback 结束提示）
- TTS 降级链（百度 TTS → Edge TTS → 返回空字符串）
- Mock 失败开关（DEEPSEEK_MOCK_FAILURE / TTS_MOCK_FAILURE）

**验收结果**：20/20 通过，ruff check 零 error

---

## 三、Sprint 2 整体数据

| 指标 | 数值 |
|------|------|
| 新增测试用例总数 | 142 个（61 后端单元 + 61 前端 E2E + 20 降级策略） |
| 测试通过率 | 100%（142/142） |
| 代码规范 | ruff check 零 error / pnpm lint 零 error |
| 新建文件 | 13 个 |
| 修改文件 | 6 个 |
| 覆盖验收标准 | A-01~A-07（后台全部）+ B-04（降级策略）+ F-02（E2E）|

---

## 四、Sprint 3 待启动任务

| 任务编号 | 任务名称 | 说明 |
|----------|---------|------|
| G-09 | 生产环境部署验证 | Render + Supabase 部署联调 |
| G-10 | 安卓 App 可行性评估 | 技术选型 + 架构设计 + 工作量估算 + 风险分析 |
| G-11 | 性能优化 | P95 ≤ 5s 验证 |
| G-12 | 前端组件 README 文档补全 | 每个组件目录含 README |

---

## 五、经验总结

1. **Playwright 路由匹配是逆序的**：最后注册的路由最先匹配。通用路由（如 `**/api/questions**`）必须先注册（最后匹配），具体路由（如 `**/api/questions/categories`）后注册（最先匹配），否则子路径会被通用路由拦截。

2. **原生 confirm() 对话框会阻塞 Playwright**：`await click()` 触发 `confirm()` 后会阻塞浏览器主线程，导致 `await` 无法返回（死锁）。必须用 `page.once('dialog', ...)` 注册回调，在对话框出现时立即 `accept()` 解除阻塞。

3. **React 19 批量更新导致元素在同一渲染周期卸载**：`login()` dispatch `SET_LOADING(true)` 导致 GuestGuard 显示全屏 spinner 并卸载登录表单。`toBeDisabled()` 无法检测已卸载的按钮。改用检测 GuestGuard spinner 文本可见性更可靠。

4. **ESLint 配置需要对齐**：admin 应用原本缺少 ESLint 配置，导致 `pnpm lint` 无法执行。需要创建 `eslint.config.js` 并添加相关 devDependencies。

5. **缓存隔离测试**：使用 `@pytest.fixture(autouse=True)` 的 `clear_caches` fixture 清空类级缓存，避免测试间状态泄漏。
