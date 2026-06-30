# Checklist — AGENTS.md 文档系统性改进验收

> **change-id**: `agents-doc-systematic-improvement`
> **验收原则**: 每项可独立验证，无需依赖产出方主观判断（宪法原则 5）
> **验证方式**: Read 工具读取 AGENTS.md 相应章节 + Grep 工具校验关键词

---

## §1 文档顶部结构化元数据

- [x] AGENTS.md 第 1 行（`# AGENTS.md` 标题前）存在 HTML 注释元数据块
- [x] 元数据块含 5 个字段：version / last_updated / maintainer / status / depends_on
- [x] version 值为 `0.6.0`
- [x] depends_on 值为 `.trae/rules/constitution.md`
- [x] 元数据块为 HTML 注释格式（`<!-- ... -->`），不破坏 Markdown 渲染

---

## §3 产出物标准可验证化

- [x] 架构师 Agent 产出物标准中无 `swagger-cli validate`，改为 `@redocly/cli lint`
- [x] 后端开发 Agent 产出物标准中无"接口响应时间符合性能指标"模糊表述
- [x] 后端开发 Agent 产出物标准含 `P95 ≤ 5s` 具体数值
- [x] Web 端开发 Agent 产出物标准含 `E2E 通过率 ≥ 90%`
- [x] Web 端开发 Agent 产出物标准含 `Vitest 单元测试覆盖率 ≥ 80%`
- [x] 测试 Agent 产出物标准含 `降级路径有单元测试覆盖（宪法 A-03）`
- [x] §3 全表无"符合性能指标""合规""良好"等模糊词汇（Grep 验证）

---

## §4.3 API 契约优先工具与规范升级

- [x] §4.3 正文中无 `swagger-cli validate`，改为 `@redocly/cli lint`
- [x] §4.3 含"公开 API 端点必须显式声明 `security: []`"条款
- [x] §4.3 含"每个 API 端点必须定义至少 2 种错误响应：400 + 500/503"条款
- [x] §4.3 含"引用宪法 D-03"标记
- [x] §4.3 含"API 错误响应统一使用 `error_code` 字段（6 类 23 码）"条款
- [x] §4.3 含"`apps/api/app/core/exceptions.py` 一致"引用

---

## §4.4 文档维护流程补充

- [x] §4.4 含"文档同步检查流程"小节
- [x] §4.4 含"引用宪法 C-03"标记
- [x] §4.4 文档同步流程含三级判定链（API → 数据模型 → 功能行为）
- [x] §4.4 含"spec 文档体系"小节，引用 `.trae/specs/`
- [x] §4.4 含 spec.md → tasks.md → checklist.md 三件套流程说明
- [x] §4.4 含"文档版本控制"小节，说明语义化版本规则

---

## §7 技术决策记录补全 6 项

- [x] §7 表格含"网络降级策略"行，方案含 `withRetry` + `OfflineError` + `useOnlineStatus`，日期 2026-06-27
- [x] §7 表格含"单元测试框架"行，方案含 `Vitest` + `@testing-library/react` + `jsdom`，日期 2026-06-27
- [x] §7 表格含"E2E 测试策略"行，方案含 `Playwright` + `channel: 'chrome'` + `page.route mock`，日期 2026-06-27
- [x] §7 表格含"数字人状态机"行，方案含 `5 态` + `全双工打断`，日期 2026-06-22
- [x] §7 表格含"评分公式"行，方案含 `关键词 × 0.4 + 完整度 × 0.3 + AI × 0.3`，日期 2026-06-22
- [x] §7 表格含"JWT 续期策略"行，方案含 `滑动窗口` + `<3 天自动续期`，日期 2026-06-25
- [x] §7 表格共 17 行决策（原 11 + 新 6）

---

## §8 变更日志精简与补全

- [x] v0.4 条目中无 `useMicrophone` / `useVad` / `useAudioRecorder` / `asrService` 组件名实现细节
- [x] v0.4 条目保留"ASR 选型决策 + 端点契约 + 错误码"决策语义
- [x] §8 含 v0.5 行（2026-06-28），描述网络降级 + Vitest + E2E 修复
- [x] §8 含 v0.6 行（2026-06-28），描述 AGENTS.md 系统性改进
- [x] §8 表格共 6 行（v0.1 ~ v0.6）

---

## §9 关键技术约束清单（新增章节）

- [x] AGENTS.md 含 `## 9. 关键技术约束清单` 章节标题
- [x] §9 含"后端约束"小节，6 条约束
- [x] §9 后端约束含"async/await，禁止 callback"
- [x] §9 后端约束含"CPU 密集任务卸载到线程池"
- [x] §9 后端约束含"JWT 滑动窗口续期"
- [x] §9 后端约束含"日志脱敏"
- [x] §9 后端约束含"error_code 字段统一"
- [x] §9 后端约束含"归属校验返回 404"
- [x] §9 含"前端约束"小节，5 条约束
- [x] §9 前端约束含"withRetry 仅 GET 重试"
- [x] §9 前端约束含"OfflineError 不进 error 态"
- [x] §9 前端约束含"ASR 计数器 useRef"
- [x] §9 前端约束含"DigitalHuman useEffect 监听状态"
- [x] §9 前端约束含"全双工打断数据流"
- [x] §9 含"面试引擎约束"小节，4 条约束
- [x] §9 面试引擎约束含"追问策略（最多 2 次，权重 0.4）"
- [x] §9 面试引擎约束含"终止条件（8 题 / 30 分钟）"
- [x] §9 面试引擎约束含"评分公式"
- [x] §9 面试引擎约束含"DeepSeek 降级（60s 熔断）"

---

## §10 文档体系地图（新增章节）

- [x] AGENTS.md 含 `## 10. 文档体系地图` 章节标题
- [x] §10 含文档索引表，5 列（文档 / 路径 / 用途 / 维护者 / 依从关系）
- [x] §10 表格含 8 行文档
- [x] §10 含 `.trae/rules/constitution.md`（Agent 宪法）
- [x] §10 含 `docs/openapi.yaml`（OpenAPI 契约）
- [x] §10 含 `.trae/specs/init-project-planning/backend-design.md`（后端设计真源）
- [x] §10 含 `.trae/specs/ui-ux-complete-design-system/spec.md`（UI/UX 设计规范）
- [x] §10 含 `.trae/specs/ui-ux-complete-design-system/ai-native-ui-protocol.md`（AI 原生界面协议）
- [x] §10 含 `.trae/specs/interview-experience-optimization/spec.md`（面试体验优化方案）
- [x] §10 含 `立项规划与功能清单.md`（项目规划）
- [x] §10 所有路径与实际文件存在性一致（Glob 验证）

---

## 全文一致性校验

- [x] §4.3/§4.4/§9 中宪法引用标记（P-01/P-05/P-07/P-08/P-10、D-01/D-03/D-04、C-03、A-03）与 `.trae/rules/constitution.md` 一致
- [x] §10 文档路径全部存在（Glob 验证 8 个路径）
- [x] §7 新增 6 项决策的日期与 project_memory 一致
- [x] §8 v0.6 变更日志与实际改动（§3/§4.3/§4.4/§7/§8/§9/§10/元数据）一致
- [x] AGENTS.md 无残留 `swagger-cli validate`（Grep 验证）
- [x] AGENTS.md 无残留"符合性能指标"等模糊词汇（Grep 验证）
