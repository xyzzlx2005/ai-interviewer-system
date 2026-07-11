# Task 7: AI 面试核心引擎 - 开发指引

> **文档地位**：Task 7 开发的唯一指引文档，开发前必须通读
> 
> **关联真源**：
> - [Agent 宪法](.trae/rules/constitution.md) — 最高行为准则
> - [后端技术设计](.trae/specs/init-project-planning/backend-design.md) — 业务规则真源
> - [API 契约](docs/openapi.yaml) — 接口契约

---

## 一、阶段目标

**核心目标**：实现 AI 面试核心引擎，支撑 MVP 第 5 项功能"面试交互闭环"

**具体目标**：
1. 创建面试会话 → 抽第一道题（AI 生成或题库兜底）
2. 用户提交回答 → AI 评分 → 生成追问或下一题
3. 循环直到面试结束 → 计算最终评分 + 生成反馈
4. DeepSeek 不可用时降级到内存题库兜底

---

## 二、已完成的前置工作

### Task 4: 用户与认证模块 ✅
- [apps/api/app/routers/auth.py](apps/api/app/routers/auth.py) - 4 个认证端点
- [apps/api/app/services/auth_service.py](apps/api/app/services/auth_service.py) - 认证服务
- [apps/api/app/core/security.py](apps/api/app/core/security.py) - JWT + bcrypt
- [apps/api/app/core/dependencies.py](apps/api/app/core/dependencies.py) - get_current_user 依赖

### Task 5: 简历手动录入模块 ✅
- [apps/api/app/routers/resume.py](apps/api/app/routers/resume.py) - GET/PUT /api/resume
- [apps/api/app/services/resume_service.py](apps/api/app/services/resume_service.py) - 简历服务（含异步 FAISS 触发）
- [apps/api/app/models/resume.py](apps/api/app/models/resume.py) - resumes 表模型

### Task 6: 岗位库与题库 ✅
- [apps/api/app/routers/content.py](apps/api/app/routers/content.py) - 岗位/题库查询端点
- [apps/api/app/services/content_service.py](apps/api/app/services/content_service.py) - 内存题库缓存（降级兜底）
- [apps/api/app/models/position.py](apps/api/app/models/position.py) - positions 表模型
- [apps/api/app/models/question.py](apps/api/app/models/question.py) - question_bank 表模型
- [apps/api/scripts/seed_data.py](apps/api/scripts/seed_data.py) - 种子数据（12 岗位 × 124 题）

---

## 三、Task 7 开发任务清单

### SubTask 7.1: 确认数据模型 ✅
- [apps/api/app/models/interview.py](apps/api/app/models/interview.py) - interview_sessions 表
- **关键字段**：dialogue_logs（JSON 数组，存储每轮对话）
- **状态枚举**：进行中 / 已结束

### SubTask 7.2: 实现 VectorService（FAISS 向量检索）
- **文件**：[apps/api/app/services/vector_service.py](apps/api/app/services/vector_service.py)
- **职责**：
  - 构建 FAISS 进程内向量索引（简历文本 → 向量）
  - RAG 检索：根据查询文本检索相似简历内容
  - 并发安全：asyncio.Lock 互斥锁（backend-design.md §10.3）
- **关键规则**：
  - 索引为空时跳过 RAG，走降级逻辑
  - CPU 密集型操作（索引构建）用 asyncio.to_thread 丢线程池
  - 日志不打印简历文本（P-07）

### SubTask 7.3: 实现 DeepSeekService（AI 服务）
- **文件**：[apps/api/app/services/ai_service.py](apps/api/app/services/ai_service.py)
- **职责**：
  - 调用 DeepSeek API 生成面试题目
  - 生成追问（基于用户回答质量判断）
  - 评估回答质量（AI 质量分）
  - 生成面试反馈
- **关键规则**：
  - 超时时间：5 秒（httpx timeout=5.0）
  - 熔断器：连续 3 次失败 → 熔断 60 秒（backend-design.md §9.2）
  - 降级标识：响应中 source 字段标记为 ai_generated / fallback
  - Mock 测试：环境变量 DEEPSEEK_MOCK_FAILURE=true 模拟失败

### SubTask 7.4: 实现 InterviewEngine（面试引擎）
- **文件**：新建 `apps/api/app/services/interview_service.py`
- **职责**：
  - 面试会话管理（创建/查询/结束）
  - 抽题策略（AI 生成优先，降级时内存题库兜底）
  - 评分计算（关键词匹配 + 完整度 + AI 质量分）
  - 追问逻辑（每道原题最多追问 2 轮）
  - 归属校验（Service 层校验 user_id 匹配）
- **关键规则**：
  - **追问策略**：每道原题最多追问 2 轮，追问评分权重 0.4（backend-design.md §4.6.1）
  - **评分公式**：关键词匹配分 × 0.4 + 回答完整度分 × 0.3 + AI 质量分 × 0.3（backend-design.md §4.6.2）
  - **面试终止**：用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟）
  - **归属校验**：失败返回 404（不返回 403 防枚举，backend-design.md §7.4）

### SubTask 7.5: 实现面试 API 端点
- **文件**：[apps/api/app/routers/interview.py](apps/api/app/routers/interview.py)
- **端点清单**（5 个）：

| # | 方法 | 路径 | 权限 | 说明 |
|---|------|------|------|------|
| 10 | POST | `/api/interview/sessions` | JWT, 仅本人 | 创建面试会话，返回第一道题 |
| 11 | GET | `/api/interview/sessions` | JWT, 仅本人 | 获取面试记录列表 |
| 12 | GET | `/api/interview/sessions/{id}` | JWT, 仅本人 | 获取面试详情（含对话回放） |
| 13 | POST | `/api/interview/next_question` | JWT, 仅本人 | 提交回答并获取下一题/追问 |
| 14 | POST | `/api/interview/sessions/{id}/end` | JWT, 仅本人 | 结束面试并生成最终评分 |

- **关键规则**：
  - Router 层只做参数解析、调用 Service、返回响应
  - 不直接操作数据库
  - 所有端点必须与 openapi.yaml 一一对应

### SubTask 7.6: 实现降级策略
- **降级矩阵**（backend-design.md §9.4）：

| 场景 | 触发条件 | 降级行为 | 用户感知 |
|------|---------|---------|---------|
| DeepSeek 超时 | API 调用 >5s 或返回 5xx | 从内存题库随机抽题，不加追问 | "AI 思考超时，为您抽取题库题目" |
| DeepSeek 完全不可用 | 连续 3 次失败 → 熔断 60s | 全程走内存题库抽题模式 | 面试仍可进行，少了个性化追问 |
| 向量索引未就绪 | FAISS 索引为空 | 跳过 RAG 检索，直接用通用 Prompt | AI 回答不引用简历上下文 |

- **降级标识字段**：
  - `next_question.source`：ai_generated / fallback / question_bank
  - 降级不返回 500，正常返回但数据质量降低

### SubTask 7.7: 编写测试
- **测试覆盖**：
  - 成功路径：创建会话 → 提交回答 → 结束面试
  - 失败路径：会话不存在/已结束、归属校验失败、参数错误
  - 降级路径：DeepSeek 超时、向量索引为空
- **验收标准**：测试覆盖率 ≥ 80%

---

## 四、禁止事项（零容忍）

### 宪法禁止性原则

| 编号 | 禁止行为 | 替代方案 |
|------|---------|---------|
| P-01 | 视频流数字人（HeyGen/D-ID/WebRTC） | 仅实现文本交互，TTS 在 Task 8 |
| P-04/P-05 | Redis/Milvus/OSS | FAISS 进程内索引，本地文件存储 |
| P-07 | 打印用户敏感数据（简历/密码/Token） | 日志脱敏，仅打印错误类型和请求 ID |
| P-08 | 存储用户原始录音 | 仅存 ASR 文本 |
| P-10 | 无契约编码 | 所有 API 必须与 openapi.yaml 一致 |

### 架构禁止

- ❌ 禁止在 Router 层写业务逻辑
- ❌ 禁止跳过归属校验
- ❌ 禁止硬编码 DeepSeek 调用（必须通过 Service 封装）
- ❌ 禁止直接 raise HTTPException（统一用 AppException）
- ❌ 禁止在日志中打印简历文本、对话内容

---

## 五、验收标准

### 功能验收

- ✅ 创建面试会话成功，返回 session_id + 第一道题目
- ✅ 提交回答后返回下一题或追问
- ✅ 单题得分计算正确（关键词匹配 + 完整度 + AI 评分）
- ✅ 结束面试后返回最终评分和反馈
- ✅ DeepSeek 超时时降级到内存题库兜底
- ✅ 归属校验正确（无法访问他人的会话）

### 性能验收

- ✅ DeepSeek API 调用 ≤ 3 秒
- ✅ API 整体响应 P95 ≤ 5 秒
- ✅ FAISS 索引检索 ≤ 100ms

### 安全验收

- ✅ 日志中不打印简历文本、对话内容
- ✅ 归属校验失败返回 404（不暴露存在性）
- ✅ 所有接口通过 JWT 认证

### 代码质量验收

- ✅ `ruff check .` 零 error
- ✅ 测试覆盖率 ≥ 80%
- ✅ 命名规范符合 Q-02（snake_case 文件/函数、PascalCase 类）

---

## 六、关键设计规则速查

### 错误码体系（backend-design.md §8.6）

| 前缀 | 类别 | HTTP 状态码 |
|------|------|------------|
| PARAM_ | 参数错误 | 400 |
| AUTH_ | 认证错误 | 401 / 403 |
| NOT_FOUND_ | 资源不存在 | 404 |
| BUSINESS_ | 业务错误 | 400 / 409 |
| RATE_LIMIT_ | 限流错误 | 429 |
| SERVER_ | 服务端错误 | 500 / 503 |

### 权限矩阵（backend-design.md §8.7）

| 接口 | guest | user | admin |
|------|-------|------|-------|
| POST /api/interview/sessions | ❌ | ✅（本人） | ✅（本人） |
| GET /api/interview/sessions | ❌ | ✅（本人） | ✅（全部） |
| GET /api/interview/sessions/{id} | ❌ | ✅（本人） | ✅（全部） |
| POST /api/interview/next_question | ❌ | ✅（本人） | ❌ |
| POST /api/interview/sessions/{id}/end | ❌ | ✅（本人） | ✅（全部） |

### 面试核心规则（backend-design.md §4.6）

- **追问策略**：每道原题最多追问 2 轮，追问评分权重 0.4
- **评分公式**：关键词匹配分 × 0.4 + 回答完整度分 × 0.3 + AI 质量分 × 0.3
- **面试终止**：用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟）
- **对话日志**：dialogue_logs JSON 数组，每项包含 question_id/question_text/answer/score/is_follow_up/source/timestamp

### 降级策略（backend-design.md §9）

- **DeepSeek 熔断器**：连续 3 次失败 → 熔断 60 秒
- **降级标识**：source 字段标记为 ai_generated / fallback / question_bank
- **降级不报错**：正常返回但数据质量降低，前端根据标识调整展示

### 归属校验（backend-design.md §7.4）

```
请求 → Router 层 → 解析 JWT → 获取 current_user
                → 调用 Service 方法（传入 current_user.id）
                → Service 层 → 查询数据 → 校验 user_id 匹配
                → 不匹配 → 抛出 404（"资源不存在"，不暴露存在性）
                → 匹配 → 执行业务逻辑
```

---

## 七、开发顺序建议

1. **先读真源文档**：backend-design.md §4.6（面试核心规则）、§9（降级策略）
2. **实现 VectorService**：FAISS 索引构建 + RAG 检索
3. **实现 DeepSeekService**：题目生成 + 追问 + 评分（含熔断器）
4. **实现 InterviewEngine**：抽题、评分、追问逻辑编排
5. **实现面试 API**：5 个端点
6. **实现降级策略**：DeepSeek 超时 → 内存题库随机抽题
7. **编写测试**：成功路径 + 失败路径 + 降级路径
8. **运行 ruff check**：确保零 error
9. **用 Swagger UI 测试**：http://localhost:8000/docs

---

## 八、风险点与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| DeepSeek API 超时/不可用 | 高 | 高 | 内存题库兜底降级，熔断器 60s |
| FAISS 索引并发安全 | 中 | 中 | asyncio.Lock 互斥锁（MVP 简化） |
| AI 评分波动 | 中 | 中 | 关键词匹配做兜底校准 |
| 对话日志 JSON 膨胀 | 中 | 中 | 设置单用户会话上限，定期清理 |

---

## 九、环境变量清单

```env
DEEPSEEK_API_KEY=sk-xxxx              # DeepSeek API 密钥
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_TIMEOUT=5                    # 超时秒数
DEEPSEEK_MOCK_FAILURE=false           # 设为 true 模拟降级
```

---

## 十、真源文档索引

| 文档 | 路径 | 用途 | 必读优先级 |
|------|------|------|-----------|
| Agent 宪法 | `.trae/rules/constitution.md` | 最高行为准则 | ⭐⭐⭐⭐⭐ |
| 后端技术设计 | `.trae/specs/init-project-planning/backend-design.md` | 业务规则真源 | ⭐⭐⭐⭐⭐ |
| API 契约 | `docs/openapi.yaml` | 接口契约 | ⭐⭐⭐⭐⭐ |
| 协作指南 | `AGENTS.md` | 技术决策记录 | ⭐⭐⭐⭐ |
| 立项规划 | `立项规划与功能清单.md` | 功能清单 | ⭐⭐⭐⭐ |

---

**交接日期**：2026-06-25
**当前阶段**：Task 7 AI 面试核心引擎开发
**下一阶段**：Task 8 伪 2D 数字人面试官（TTS 服务）
