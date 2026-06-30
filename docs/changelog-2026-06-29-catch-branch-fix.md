# 变更说明 — InterviewPage.tsx catch 分支状态机修复 + 文档同步

> **变更日期**：2026-06-29
> **变更类型**：P0 紧急 bug 修复 + 文档同步
> **负责人**：Web 端开发 Agent
> **关联文档**：`WORK_HANDOFF.md` §三 阻塞问题 2

---

## 一、变更概述

本次变更包含两部分：
1. **P0 bug 修复**：InterviewPage.tsx handleSubmit catch 分支状态机错误（`setAvatarStatus('thinking')` → `setAvatarStatus('idle')`）
2. **文档更新**：创建未完成前端任务扫描报告 + 同步 3 个文档的完成状态

---

## 二、代码修复详情

### 2.1 修复文件

| 文件 | 修改行 | 修改内容 |
|------|--------|---------|
| `apps/web/src/pages/InterviewPage.tsx` | 第 321 行 | `setAvatarStatus('thinking')` → `setAvatarStatus('idle')` + 补充修复注释 |

### 2.2 根因分析

**问题代码**（修复前）：
```typescript
// handleSubmit catch 分支（第 321 行）
} catch (err) {
  // ...
  toast.error(err instanceof Error ? err.message : '提交失败，请重试')
  setAvatarStatus('thinking')  // ❌ 错误：保持在阻塞态
}
```

**状态转换异常根本原因**：
1. `handleSubmit` 在请求开始时设置 `setAvatarStatus('thinking')`（第 269 行，进入处理态）
2. 请求失败时进入 catch 分支，理论上应恢复到可交互状态
3. 但代码错误地再次设置 `setAvatarStatus('thinking')`，导致状态停留在"思考中"
4. 用户感知：提交失败后，数字人持续显示"思考中"，提交按钮视觉上仍像在处理中
5. **状态机违反**：catch 分支应恢复到错误前的可交互态（idle），而非保持在阻塞态（thinking）

**对比 handleEnd**：handleEnd catch 分支已正确使用 `setAvatarStatus('idle')`，handleSubmit 属于遗漏修复。

### 2.3 修复方案

```typescript
// handleSubmit catch 分支（第 321 行，修复后）
} catch (err) {
  // ...
  toast.error(err instanceof Error ? err.message : '提交失败，请重试')
  // 错误恢复：切回 idle 态，确保用户可立即重试提交（与 handleEnd catch 分支一致）。
  // 修复 P0 bug：原代码设为 'thinking' 会让数字人持续显示"思考中"，
  // 用户误以为系统卡死，且提交按钮视觉上仍像在处理中（虽然 isSubmitting 已恢复）。
  // 状态机约束：catch 分支应恢复到错误前的可交互态（idle），而非保持在阻塞态（thinking）。
  setAvatarStatus('idle')
}
```

### 2.4 修复影响分析

| 场景 | 修复前行为 | 修复后行为 |
|------|-----------|-----------|
| 提交回答时 DeepSeek 500 错误 | 数字人持续"思考中"，用户困惑 | 数字人恢复 idle，toast 提示错误，用户可重试 |
| 提交回答时 401 鉴权失败 | 数字人持续"思考中" | 数字人恢复 idle（401 由全局拦截器跳转登录） |
| 提交回答时网络断开（OfflineError） | 不切换状态（保持 thinking） | 不切换状态（保持 thinking）— 行为不变 |
| 正常提交成功 | 切换为下一题状态 | 切换为下一题状态 — 行为不变 |

**无功能回归**：
- 正常流程不受影响（catch 分支仅在异常时执行）
- OfflineError 分支不受影响（return 在 setAvatarStatus 之前）
- finally 块的 isSubmitting 恢复不受影响

---

## 三、单元测试详情

### 3.1 新增测试文件

| 文件 | 测试用例数 | 覆盖范围 |
|------|-----------|---------|
| `apps/web/tests/pages/interview-page.test.tsx` | 6 | catch 分支状态机行为 |

### 3.2 测试用例清单

| # | 测试场景 | 验证点 | 结果 |
|---|---------|--------|------|
| 1 | handleSubmit catch 分支 - API 错误（500） | avatarStatus 恢复 'idle' + toast.error 调用 + isSubmitting 恢复 | ✅ Pass |
| 2 | handleSubmit catch 分支 - OfflineError | 不调用 toast.error + isSubmitting 恢复 | ✅ Pass |
| 3 | handleSubmit catch 分支 - 401 鉴权失败 | avatarStatus 恢复 'idle' | ✅ Pass |
| 4 | handleEnd catch 分支 - API 错误（500） | avatarStatus 恢复 'idle' + toast.error 调用（回归保护） | ✅ Pass |
| 5 | handleEnd catch 分支 - OfflineError | 不调用 toast.error + isSubmitting 恢复 | ✅ Pass |
| 6 | 正常提交成功 | avatarStatus 切换为下一题推断状态 + toast.info 调用（不回归） | ✅ Pass |

### 3.3 Mock 策略

- `vi.mock('react-router-dom')`：提供 useParams/useNavigate/useLocation，无需 Router 包裹
- `vi.mock('sonner')`：全模块 mock，避免真实 toast 渲染
- `vi.mock('@/services/interviewService')`：mock getSession/nextQuestion/endSession
- `vi.mock('@/components/interview/InterviewRoom')`：捕获 avatarStatus prop + 暴露 onSubmit/onEnd 回调
- `vi.mock('@/components/interview/InterviewResult')`：简单占位

---

## 四、文档更新详情

### 4.1 新建文档

| 文档 | 路径 | 用途 |
|------|------|------|
| 未完成前端任务扫描报告 | `docs/unfinished-frontend-tasks-report.md` | 扫描 43 个 md 文件，识别 6 项未完成前端任务 + 7 项二期任务 + 4 项文档同步问题 |
| 变更说明 | `docs/changelog-2026-06-29-catch-branch-fix.md` | 本文件 |

### 4.2 更新文档

| 文档 | 路径 | 更新内容 |
|------|------|---------|
| 项目交接文档 | `WORK_HANDOFF.md` | 阻塞问题 2 标记为 ✅ 已修复 + 任务 2 标记为已完成 + 添加修复验证结果 |
| 初始任务清单 | `.trae/specs/init-project-planning/tasks.md` | 顶部添加完成状态汇总 + Task 1-8/10 顶级复选框标记为 `[x]` + 添加完成日期 |

### 4.3 待同步文档（已识别，未本次更新）

以下文档存在状态不一致问题，已在扫描报告中记录，建议后续逐项核对：

| 文档 | 问题 | 优先级 |
|------|------|--------|
| `.trae/specs/task10-web-portal/checklist.md` | 阶段 1-9、阶段 12 验收项多数未勾选（实际已完成） | 中 |
| `.trae/specs/ui-ux-complete-design-system/tasks.md` | Task 1-4、9-18 标记 `[ ]`（实际已完成，checklist 审计 PASS） | 中 |
| `.trae/specs/init-project-planning/checklist.md` | 全部 39 项未勾选（后端 Task 1-8、前端 Task 10 已完成） | 中 |

---

## 五、测试结果

### 5.1 代码质量门禁

| 验证项 | 命令 | 结果 |
|--------|------|------|
| 前端 lint | `pnpm lint` | ✅ 0 errors, 1 warning（旧 warning，与本次修改无关） |
| 前端构建 | `pnpm build` | ✅ 成功（536 modules，1.40s） |
| 单元测试 | `pnpm vitest run` | ✅ 47 tests passed（5 test files） |

### 5.2 单元测试明细

```
✓ tests/services/api.test.ts (10 tests) 15ms
✓ tests/services/api-interceptors.test.ts (19 tests) 16ms
✓ tests/services/asrService.test.ts (5 tests) 7ms
✓ tests/hooks/use-online-status.test.ts (7 tests) 8ms
✓ tests/pages/interview-page.test.tsx (6 tests) 164ms  ← 新增

Test Files  5 passed (5)
     Tests  47 passed (47)
```

### 5.3 宪法合规检查

| 宪法条款 | 合规状态 | 说明 |
|---------|---------|------|
| Q-01 提交前检查清单 | ✅ | lint 零 error + 无 console.log + 无注释代码块 |
| F-01 代码规范 | ✅ | `pnpm lint` 零 error |
| F-02 核心流程 | ✅ | E2E + 单元测试覆盖核心流程 |
| A-03 降级策略 | ✅ | catch 分支恢复 idle + OfflineError 分支保持当前态 |
| 原则 5 可验证交付 | ✅ | 6 个量化测试用例验证状态机行为 |

---

## 六、PR 描述

```
## P0 修复：InterviewPage.tsx catch 分支状态机 bug + 文档同步

### 变更类型
- [x] Bug 修复（P0 阻塞级）
- [x] 测试新增
- [x] 文档更新

### 变更摘要
1. 修复 handleSubmit catch 分支状态机错误：`setAvatarStatus('thinking')` → `setAvatarStatus('idle')`
2. 新增 6 个单元测试覆盖 catch 分支状态机行为（API 错误/OfflineError/401/正常流程）
3. 创建未完成前端任务扫描报告（docs/unfinished-frontend-tasks-report.md）
4. 同步 init-project-planning/tasks.md 完成状态（Task 1-8, 10 标记 [x]）
5. 更新 WORK_HANDOFF.md 阻塞问题 2 状态为已修复

### 根因
handleSubmit catch 分支错误地设置 setAvatarStatus('thinking')，导致请求失败时
数字人永久卡在"思考中"态。handleEnd catch 分支此前已修复为 idle，handleSubmit
属于遗漏修复。

### 测试结果
- pnpm lint: 0 errors, 1 warning（旧）
- pnpm build: 536 modules, 1.40s
- pnpm vitest run: 47 tests passed (5 files)，含新增 6 个 InterviewPage 测试

### 影响范围
- 修改文件：apps/web/src/pages/InterviewPage.tsx（1 行代码 + 注释）
- 新增文件：apps/web/tests/pages/interview-page.test.tsx（6 个测试）
- 文档：3 个文档更新 + 2 个新建文档
- 无功能回归：正常流程和 OfflineError 分支不受影响
```

---

## 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-29 | v1.0 | 初始创建：P0 bug 修复 + 文档同步变更说明 | Web 端开发 Agent |
