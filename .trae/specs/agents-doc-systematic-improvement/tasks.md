# Tasks — AGENTS.md 文档系统性改进

> **change-id**: `agents-doc-systematic-improvement`
> **规范依从**: spec.md（8 项 Requirement，5 项 MODIFIED + 3 项 ADDED）
> **原则**: 仅文档变更，无代码变更；所有改动需用户确认后执行

---

## Task 1: 添加文档顶部结构化元数据

- [x] SubTask 1.1: 在 `AGENTS.md` 第 1 行（标题前）插入 HTML 注释元数据块，包含 version: 0.6.0、last_updated: 2026-06-28、maintainer: 架构师 Agent、status: active、depends_on: .trae/rules/constitution.md
- [x] SubTask 1.2: 验证元数据块不破坏 Markdown 渲染（HTML 注释在 GitHub/IDE 均不可见）

**验证**: 读取 AGENTS.md 前 10 行，确认元数据块存在且格式正确

---

## Task 2: §3 产出物标准可验证化

- [x] SubTask 2.1: 修改"架构师 Agent"产出物标准：`swagger-cli validate` → `@redocly/cli lint docs/openapi.yaml` 零 error
- [x] SubTask 2.2: 修改"后端开发 Agent"产出物标准："接口响应时间符合性能指标" → "P95 ≤ 5s（含 AI 调用链路）；`ruff check .` 零 error"
- [x] SubTask 2.3: 修改"Web 端开发 Agent"产出物标准：补充 "E2E 通过率 ≥ 90%；Vitest 单元测试覆盖率 ≥ 80%"
- [x] SubTask 2.4: 修改"测试 Agent"产出物标准：补充 "Vitest 单元测试覆盖率 ≥ 80%；E2E 通过率 ≥ 90%；降级路径有单元测试覆盖（宪法 A-03）"

**验证**: §3 表格中无"符合性能指标""合规"等模糊词汇，所有标准含具体数值/命令

---

## Task 3: §4.3 API 契约优先工具与规范升级

- [x] SubTask 3.1: 将 §4.3 中 `swagger-cli validate` 替换为 `@redocly/cli lint`（共 2 处：§3 表格 + §4.3 正文，Task 2 已处理 §3，此处仅 §4.3）
- [x] SubTask 3.2: §4.3 新增条款："公开 API 端点必须显式声明 `security: []`，避免被全局 security 定义隐式保护"
- [x] SubTask 3.3: §4.3 新增条款："每个 API 端点必须定义至少 2 种错误响应：400（客户端错误）+ 500/503（服务端错误/降级），引用宪法 D-03"
- [x] SubTask 3.4: §4.3 新增条款："API 错误响应统一使用 `error_code` 字段（6 类 23 码），与 `apps/api/app/core/exceptions.py` 一致"

**验证**: §4.3 含 4 条新增条款，校验工具统一为 `@redocly/cli lint`

---

## Task 4: §4.4 文档维护流程补充

- [x] SubTask 4.1: §4.4 新增"文档同步检查流程"小节，引用宪法 C-03 三级判定链（API → 数据模型 → 功能行为）
- [x] SubTask 4.2: §4.4 新增"spec 文档体系"小节，说明 `.trae/specs/` 下 spec.md → tasks.md → checklist.md 三件套流程
- [x] SubTask 4.3: §4.4 新增"文档版本控制"小节，说明语义化版本规则（主.次.修订，重大决策 +1.0.0）

**验证**: §4.4 含 3 个新增小节，均引用宪法或 spec 体系

---

## Task 5: §7 技术决策记录补全 6 项

- [x] SubTask 5.1: 在 §7 表格末尾（ASR 行之后）追加 6 行决策记录：
  - 网络降级策略（2026-06-27）
  - 单元测试框架（2026-06-27）
  - E2E 测试策略（2026-06-27）
  - 数字人状态机（2026-06-22）
  - 评分公式（2026-06-22）
  - JWT 续期策略（2026-06-25）
- [x] SubTask 5.2: 验证 6 行决策的"最终方案"描述精确（含具体数值/工具名/参数）

**验证**: §7 表格共 17 行决策（原 11 + 新 6），无"幽灵依赖"

---

## Task 6: §8 变更日志精简与补全

- [x] SubTask 6.1: 精简 v0.4 条目：移除 "前端实现 useMicrophone/useVad/useAudioRecorder/asrService 四件套" 实现细节，保留"ASR 选型决策 + 端点契约 + 错误码"决策语义
- [x] SubTask 6.2: 新增 v0.5 行（2026-06-28）：网络降级基础设施（withRetry + OfflineError）+ Vitest 单元测试框架（41 用例，覆盖率 98.23%）+ E2E 修复（41 passed / 1 skipped）
- [x] SubTask 6.3: 新增 v0.6 行（2026-06-28）：AGENTS.md 系统性改进（§3 可验证化 + §4.3 工具升级 + §7 补 6 项决策 + §9/§10 新增章节 + 顶部元数据）

**验证**: §8 表格含 v0.1~v0.6 共 6 行，v0.4 无组件名实现细节

---

## Task 7: 新增 §9 关键技术约束清单

- [x] SubTask 7.1: 在 §8 之后新增 §9 章节，标题"关键技术约束清单"
- [x] SubTask 7.2: 添加"后端约束"小节（6 条：async/await、CPU 密集任务线程池、JWT 续期、日志脱敏、error_code 统一、归属校验 404）
- [x] SubTask 7.3: 添加"前端约束"小节（5 条：withRetry 仅 GET、OfflineError 不进 error 态、ASR 计数器 useRef、DigitalHuman useEffect 监听、全双工打断数据流）
- [x] SubTask 7.4: 添加"面试引擎约束"小节（4 条：追问策略、终止条件、评分公式、DeepSeek 降级）

**验证**: §9 含 3 个小节共 15 条约束，每条可独立检查

---

## Task 8: 新增 §10 文档体系地图

- [x] SubTask 8.1: 在 §9 之后新增 §10 章节，标题"文档体系地图"
- [x] SubTask 8.2: 添加文档索引表（8 行：宪法、AGENTS.md、openapi.yaml、backend-design.md、ui-ux spec.md、ai-native-ui-protocol.md、interview-experience-optimization spec.md、立项规划）
- [x] SubTask 8.3: 表格列：文档、路径、用途、维护者、依从关系

**验证**: §10 表格含 8 行文档，路径与实际文件一致（可用 Glob 验证）

---

## Task 9: 全文交叉引用与一致性校验

- [x] SubTask 9.1: 检查 §4.3/§4.4/§9 中宪法引用标记（P-01/P-05/P-07/P-08/P-10、D-01/D-03/D-04、C-03、A-03）与 `.trae/rules/constitution.md` 一致
- [x] SubTask 9.2: 检查 §10 文档路径与实际文件存在性（Glob 验证 8 个路径）
- [x] SubTask 9.3: 检查 §7 新增 6 项决策的日期与 project_memory 一致
- [x] SubTask 9.4: 检查 §8 v0.6 变更日志与实际改动一致

**验证**: 无断链引用、无幽灵路径、无日期冲突

---

# Task Dependencies

- Task 1（元数据）→ 独立，可最先执行
- Task 2（§3）→ 独立
- Task 3（§4.3）→ 独立（但 §3 表格中 swagger-cli 已在 Task 2 处理，此处仅 §4.3 正文）
- Task 4（§4.4）→ 独立
- Task 5（§7）→ 独立
- Task 6（§8）→ 依赖 Task 2~5 完成（v0.6 日志需记录实际改动）
- Task 7（§9）→ 独立
- Task 8（§10）→ 独立
- Task 9（校验）→ 依赖 Task 1~8 全部完成

**并行执行建议**：Task 1/2/3/4/5/7/8 可并行（7 个独立章节修改），Task 6 串行（最后执行日志），Task 9 串行（最终校验）
