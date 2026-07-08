# Task 12: 行业数据与趋势洞察系统 — 实施任务清单

> 基于 [spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/task12-industry-data/spec.md) 拆解的可执行任务列表
> 优先级：P0 > P1 > P2 > P3
> 依赖关系：按顺序执行，前置任务完成后方可启动

---

## Phase 0：API 契约与数据模型（1 天）

### [ ] Task P0-1：定义 OpenAPI 契约
- **优先级**：P0
- **依赖**：无
- **描述**：
  - 在 [openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml) 中新增 industry 标签
  - 定义 8 个 API 端点（参考 spec.md §5）
  - 定义请求/响应 Schema（薪资数据、需求数据、技能排行、分析文本、对比数据）
  - 定义错误响应（400 + 500）
  - 公开端点声明 `security: []`，推荐端点需登录
- **对应验收标准**：契约一致性
- **测试要求**：
  - `programmatic`：`npx @redocly/cli lint docs/openapi.yaml` 零 error
  - `programmatic`：每个端点至少定义 400 和 500 两种错误响应
- **工作量**：0.5 天
- **风险**：低

### [ ] Task P0-2：设计数据模型与种子数据
- **优先级**：P0
- **依赖**：P0-1 完成
- **描述**：
  - 在 [models/](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/models/) 中新增 industry_data.py 模型文件
  - 定义 4 张表：industry_salary_data / industry_demand_data / skill_ranking_data / industry_analysis_cache
  - 编写 Alembic 迁移脚本
  - 准备种子数据：3 个行业（互联网/AI/金融）、5 个岗位（前端/后端/产品/测试/运维）、4 个城市（北京/上海/深圳/杭州）、5 年数据
  - 种子数据以 JSON 文件形式存放在 `apps/api/app/data/industry/` 目录
- **对应验收标准**：数据完整性
- **测试要求**：
  - `programmatic`：Alembic 迁移可正向/反向执行
  - `programmatic`：种子数据初始化脚本可独立运行
- **工作量**：0.5 天
- **风险**：低

---

## Phase 1：后端服务实现（3 天）

### [ ] Task P1-1：IndustryDataService 数据查询服务
- **优先级**：P0
- **依赖**：P0-2 完成
- **描述**：
  - 创建 `services/industry_data_service.py`
  - 实现薪资趋势查询（按行业/岗位/城市/时间筛选）
  - 实现需求趋势查询（月度/季度/年度切换）
  - 实现技能热度排行查询（按行业分类筛选）
  - 实现岗位对比数据计算（5 维度标准化）
  - 实现概览数据聚合接口
  - 进程内 LRU 缓存（TTL 1 小时）
  - 空数据/异常参数处理
- **对应验收标准**：数据查询准确性
- **测试要求**：
  - `programmatic`：所有查询方法返回正确数据结构
  - `programmatic`：边界参数处理正确（空行业、不存在的岗位）
  - `programmatic`：`ruff check .` 零 error
- **工作量**：1 天
- **风险**：低

### [ ] Task P1-2：IndustryAIService AI 分析服务
- **优先级**：P1
- **依赖**：P0-2 完成
- **描述**：
  - 创建 `services/industry_ai_service.py`
  - 实现 AI 分析 Prompt 模板（行业现状/驱动因素/未来展望/风险提示 4 段结构）
  - 调用 DeepSeek API 生成分析文本
  - 3 次重试 + 指数退避
  - 24 小时缓存机制（命中直接返回）
  - 降级策略：AI 不可用时返回预写的静态行业概览
  - 分析结果结构化解析（4 段分离）
- **对应验收标准**：AI 分析质量、降级策略
- **测试要求**：
  - `programmatic`：缓存命中时不调用 AI
  - `programmatic`：模拟 AI 失败时触发降级，is_degraded = true
  - `human-judgement`：AI 生成内容 4 段结构完整，300-500 字
- **工作量**：1 天
- **风险**：中（依赖 DeepSeek API 稳定性）

### [ ] Task P1-3：路由层实现（8 个端点）
- **优先级**：P0
- **依赖**：P1-1 + P1-2 完成
- **描述**：
  - 创建 `routers/industry.py` 路由文件
  - 实现 8 个 API 端点（参考 spec.md §5）
  - 遵循现有代码风格：参数解析 → Service 调用 → 返回响应
  - 端点鉴权：推荐接口需 JWT，其余公开
  - 错误处理复用 AppException 体系
  - 日志脱敏（不记录用户敏感信息）
- **对应验收标准**：API 契约一致性
- **测试要求**：
  - `programmatic`：8 个端点均返回正确响应结构
  - `programmatic`：与 openapi.yaml 定义完全一致
  - `programmatic`：未登录访问推荐接口返回 401
- **工作量**：1 天
- **风险**：低

---

## Phase 2：前端页面与图表（4 天）

### [ ] Task P2-1：前端基础架构与类型定义
- **优先级**：P0
- **依赖**：P0-1 完成
- **描述**：
  - 创建 `src/types/industry.ts` 类型定义文件
  - 创建 `src/services/industryService.ts` API 封装（8 个接口）
  - 创建 `src/pages/IndustryPage.tsx` 主页面骨架
  - 配置 ECharts（CDN 引入或按需安装）
  - 导航栏增加"行业洞察"入口
- **对应验收标准**：基础架构完整性
- **测试要求**：
  - `programmatic`：TypeScript 类型编译无错
  - `programmatic`：`pnpm lint` 零 error
- **工作量**：0.5 天
- **风险**：低

### [ ] Task P2-2：薪资趋势与需求趋势图表
- **优先级**：P0
- **依赖**：P2-1 + P1-3 完成
- **描述**：
  - 开发 `SalaryTrendChart.tsx` 组件（折线图，4 条分位线）
  - 开发 `DemandTrendChart.tsx` 组件（柱状图 + 趋势线）
  - 图表支持 hover tooltip、图例切换
  - 筛选器组件（行业/岗位/城市/时间范围）
  - 概览统计卡片（平均薪资、需求量、同比增长）
  - 加载状态与空状态处理
- **对应验收标准**：图表正确性、交互流畅
- **测试要求**：
  - `human-judgement`：图表数据展示正确，与 API 返回一致
  - `human-judgement`：筛选器切换图表实时更新
  - `human-judgement`：hover 显示具体数值
- **工作量**：1 天
- **风险**：低

### [ ] Task P2-3：技能排行与 AI 分析面板
- **优先级**：P1
- **依赖**：P2-1 + P1-3 完成
- **描述**：
  - 开发 `SkillRankingChart.tsx` 组件（横向条形图 TOP 20）
  - 开发 `SkillPieChart.tsx` 组件（软/硬技能占比饼图）
  - 开发 `AIAnalysisPanel.tsx` 组件（4 段结构化文本展示）
  - AI 分析加载状态、生成中动画
  - 降级状态提示（黄色警告条 + 重试按钮）
  - Markdown 渲染支持
- **对应验收标准**：AI 分析展示完整性
- **测试要求**：
  - `human-judgement`：技能排行条形图排序正确
  - `human-judgement`：AI 分析 4 段结构清晰，排版美观
  - `human-judgement`：降级状态有明确提示和重试入口
- **工作量**：1 天
- **风险**：低

### [ ] Task P2-4：岗位对比页面
- **优先级**：P1
- **依赖**：P2-1 + P1-3 完成
- **描述**：
  - 开发 `PositionComparePage.tsx` 对比页面
  - 开发 `PositionRadarChart.tsx` 雷达图组件（5 维度）
  - 开发 `CompareTable.tsx` 对比表格组件
  - 岗位选择器（支持 2-3 个岗位选择）
  - 维度切换（城市/经验等级）
  - 每个岗位卡片的"查看路径图"跳转按钮（跳 Task 16）
- **对应验收标准**：对比功能完整性
- **测试要求**：
  - `human-judgement`：雷达图 5 维度对比清晰
  - `human-judgement`：对比表格数据完整，可横向滚动
  - `human-judgement`：选择 2 个和 3 个岗位均正常展示
- **工作量**：1 天
- **风险**：低

### [ ] Task P2-5：响应式适配与交互优化
- **优先级**：P2
- **依赖**：P2-2 + P2-3 + P2-4 完成
- **描述**：
  - 移动端适配（图表自适应、筛选器折叠）
  - 骨架屏加载效果
  - 图表切换动画
  - Tab 切换（概览/薪资/需求/技能/对比）
  - 性能优化（图表懒加载、数据缓存）
- **对应验收标准**：响应式、交互体验
- **测试要求**：
  - `human-judgement`：移动端（375px）布局正常，无横向滚动
  - `human-judgement`：平板（768px）布局合理
  - `human-judgement`：图表切换流畅无卡顿
- **工作量**：0.5 天
- **风险**：低

---

## Phase 3：集成与验收（2 天）

### [ ] Task P3-1：与现有模块集成
- **优先级**：P1
- **依赖**：Phase 2 完成
- **描述**：
  - 岗位详情页底部增加行业数据面板（薪资趋势 + 需求趋势）
  - 职业路径页（Task 16）顶部增加行业趋势概览卡片
  - 测评结果页（Task 15）职业推荐增加行业数据标签
  - 岗位列表增加薪资范围和热度标签
  - 跳转链接互通（行业洞察 ↔ 岗位详情 ↔ 职业路径）
- **对应验收标准**：集成无缝性
- **测试要求**：
  - `human-judgement`：各模块跳转链接正确
  - `human-judgement`：集成位置合理，不破坏原有布局
- **工作量**：1 天
- **风险**：低

### [ ] Task P3-2：端到端测试与质量保障
- **优先级**：P1
- **依赖**：P3-1 完成
- **描述**：
  - 编写 E2E 测试用例（核心流程：浏览 → 筛选 → AI 分析 → 对比）
  - 后端 ruff check 零 error
  - 前端 pnpm lint 零 error
  - pnpm build 构建成功
  - 降级路径测试（模拟 AI 失败）
  - 边界情况测试（空数据、异常参数）
- **对应验收标准**：全部验收项通过
- **测试要求**：
  - `programmatic`：所有自动化检查通过
  - `human-judgement`：核心流程体验流畅无 Bug
- **工作量**：1 天
- **风险**：中

---

## 任务依赖总览

```
Phase 0（契约+模型）
  P0-1 API契约 ──→ P0-2 数据模型
        │               │
        ▼               ▼
Phase 1（后端服务）
  P1-1 数据服务 ──┐
                  ├──→ P1-3 路由层
  P1-2 AI 服务 ────┘
        │
        ▼
Phase 2（前端页面）
  P2-1 基础架构 ──┬──→ P2-2 薪资+需求图
                  ├──→ P2-3 技能+AI面板
                  └──→ P2-4 岗位对比
                        │
                        ▼
                  P2-5 响应式优化
                        │
                        ▼
Phase 3（集成验收）
  P3-1 模块集成 ──→ P3-2 E2E测试
```

**关键路径**：P0-1 → P0-2 → P1-1 → P1-3 → P2-1 → P2-2 → P3-1 → P3-2（约 7 天）

**可并行**：P1-2 与 P1-1 并行；P2-2/P2-3/P2-4 三者并行
