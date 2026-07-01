# Task 16: 职业发展路径图与技能学习路线图系统

> **Task 编号**：Task 16
> **优先级**：P1
> **对应功能**：F7.4 个性化职业发展路径图（短/中/长期目标） + F7.5 技能学习路线图
> **负责人**：Web 端开发 Agent + AI 工程师 Agent + 后端开发 Agent
> **预计工时**：3 周
> **依从文档**：宪法 v1.1 §2.2.6 S-03、AGENTS.md v0.7 §7 二期技术决策、立项规划与功能清单.md
> **验收标准**：S-03 职业路径图可交互（支持缩放、节点点击查看详情、路径阶段切换）

---

## 1. Requirement（需求定义）

### 1.1 背景与目标

现有 MVP 版本聚焦于面试技能训练，但缺乏职业发展的长期规划能力。Task 16 的目标是构建可视化的职业发展路径系统，为用户提供：
1. **职业发展路径图**：基于用户当前水平和目标岗位，规划短期（0-6 月）、中期（6-18 月）、长期（18 月+）三阶段发展路径
2. **技能学习路线图**：针对目标岗位的技能树图谱，明确各阶段需掌握的核心技能、知识体系和学习资源
3. **AI 个性化定制**：结合用户简历画像、面试评估结果、职业测评，生成个性化发展建议
4. **交互式可视化**：纯 SVG 实现的可交互路径图和技能树，支持缩放、点击、展开/收起等操作

### 1.2 核心需求（5 大需求）

**R1: 三阶段职业路径图（Career Pathway）**

- **功能描述**：展示目标岗位的职业发展路径，分为短期、中期、长期三个阶段
- **阶段定义**：
  - 短期（0-6 月）：入门阶段，掌握基础技能，胜任初级岗位
  - 中期（6-18 月）：进阶阶段，深化专业能力，独当一面
  - 长期（18 月+）：资深阶段，具备架构/管理能力，成为领域专家
- **每个阶段包含**：
  - 阶段目标：该阶段的总体目标描述
  - 核心任务：3-5 项关键任务节点
  - 关键里程碑：标志性成果或能力认证
  - 预期产出：可量化的产出物
- **路径图形式**：SVG 手绘风格时间轴/路线图，节点可点击查看详情
- **阶段切换**：Tab 切换短期/中期/长期，内容平滑过渡
- **晋升条件**：每个阶段明确标注进入下一阶段的能力要求

**R2: 技能树路线图（Skill Roadmap）**

- **功能描述**：可视化展示目标岗位的技能体系，层级结构清晰
- **层级结构**：
  - 第一层：技能分类（技术技能 / 软技能 / 行业知识）
  - 第二层：核心技能领域（如前端工程化、React 生态、性能优化）
  - 第三层：具体技能点（如 Hooks、状态管理、路由、SSR）
  - 第四层（可选）：知识点细分
- **每个技能节点包含**：
  - 技能名称
  - 掌握程度评估（入门 / 熟练 / 精通）
  - 学习目标：掌握该技能后能做什么
  - 推荐资源：书籍 / 课程 / 项目实战（至少各 1 个）
  - 掌握标准：如何评估是否达标
- **交互能力**：
  - 点击技能节点展开/收起子技能
  - 点击技能在右侧面板显示详情
  - 支持标记学习状态（未开始 / 学习中 / 已掌握）
  - 学习进度实时更新到技能树视觉表现
- **与面试评估联动**：根据评估报告薄弱项高亮推荐优先学习的技能

**R3: AI 个性化定制**

- **功能描述**：基于用户多维度数据生成个性化发展路径和建议
- **数据来源**：
  - 用户简历画像（教育背景、工作经验、技能栈）
  - 面试评估结果（5 维度得分、薄弱项分析）
  - 职业测评结果（霍兰德/MBTI，Task 15）
  - 用户自选目标岗位
- **AI 生成内容**：
  - 当前水平评估：与目标岗位要求的差距分析
  - 路径调整建议：哪些节点需要重点加强，哪些可以加速
  - 节点高亮标记：在路径图上标注"重点加强""可跳过""建议提前"
  - 技能优先级排序：基于薄弱项生成学习优先级列表
  - 3-5 条个性化发展建议（含具体行动方案）
- **用户偏好收集**：
  - 每日可投入学习时间（30min / 1h / 2h+）
  - 学习风格偏好（视频 / 阅读 / 实践）
  - 目标薪资或职级
- **保存与更新**：
  - 个性化路径可保存，支持后续查看
  - 用户可手动调整目标和时间线
  - 支持重新生成 AI 建议

**R4: SVG 交互可视化**

- **路径图可视化规范**：
  - 布局：水平时间轴布局，从左到右代表时间推进
  - 节点样式：圆形节点，不同状态不同颜色（已完成/当前/未完成）
  - 连线样式：贝塞尔曲线连接节点，模拟手绘质感
  - 阶段分隔：垂直虚线分隔三个阶段，顶部标注阶段名称
  - 背景：浅灰色纸张纹理，增强手绘感
- **交互规范**：
  - 缩放：鼠标滚轮缩放 + 缩放按钮（适应宽度/1:1/放大/缩小）
  - 平移：拖拽平移（SVG viewBox 实现）
  - 节点点击：点击节点弹出详情面板或弹窗
  - 悬停效果：节点放大 + 阴影 + Tooltip 预览
  - 阶段切换：Tab 切换有平滑过渡动画
- **技能树可视化规范**：
  - 布局：垂直树形结构，根节点在顶部或左侧
  - 展开/收起：点击父节点展开/收起子节点，有旋转动画
  - 连接线：直线或折线连接父子节点
  - 状态标记：不同颜色/图标表示学习状态（未开始/学习中/已掌握）
  - 高亮效果：AI 推荐优先学习的技能有特殊高亮标记
- **性能要求**：
  - 首次渲染 < 500ms
  - 缩放/平移 60fps
  - 节点展开/收起动画 < 300ms

**R5: 静态模板降级方案**

- **降级触发条件**：
  - DeepSeek API 不可用（超时/5xx/熔断）
  - 用户网络异常
  - 首次加载无缓存
- **降级策略**：
  - 路径图：展示预置的标准路径模板（按岗位分类）
  - 技能树：展示标准技能清单（无个性化推荐标记）
  - AI 建议：展示通用发展建议模板（3-5 条）
  - 学习进度：仍然可以保存和加载用户进度
- **降级状态标识**：
  - 页面顶部黄色警告条："AI 个性化分析暂不可用，展示标准发展路径"
  - is_degraded = true 字段标记
  - AI 建议区域显示"AI 分析暂不可用"占位
- **恢复机制**：
  - 用户可点击"重新生成个性化建议"按钮
  - 后端检测到 DeepSeek 恢复后自动清除降级标记
  - 前端轮询建议状态，生成完成后自动更新
- **标准模板质量要求**：
  - 至少覆盖 3 个核心岗位（前端/后端/产品）
  - 每个岗位路径节点完整（每阶段 3-5 个节点）
  - 技能树层级完整（至少 3 层）
  - 资源推荐真实有效（非占位符）

---

## 2. Scenario（场景定义）

### Scenario 1: 标准路径场景 — 查看目标岗位的标准职业路径

- **GIVEN** 用户已登录，进入职业路径页面
- **WHEN** 用户选择目标岗位为"前端工程师"，查看标准路径
- **THEN**
  1. 页面顶部显示岗位选择器，当前选中"前端工程师"
  2. 主区域展示 SVG 手绘风格的职业发展路径图
  3. 路径图上方有三个阶段 Tab：短期（入门）/ 中期（进阶）/ 长期（资深）
  4. 默认显示短期阶段，包含 4 个里程碑节点，用曲线连接
  5. 用户点击"HTML/CSS 基础"节点，右侧面板显示详情：
     - 节点目标：掌握 HTML5 语义化标签和 CSS3 核心特性
     - 核心任务：完成 3 个静态页面项目
     - 里程碑：通过 W3C 规范认证（可选）
     - 推荐资源：《CSS 权威指南》、MDN Web Docs、FreeCodeCamp
     - 掌握标准：能独立还原复杂设计稿，像素级还原度 ≥ 95%
  6. 用户点击中期 Tab，路径图平滑切换到中期阶段节点
  7. 路径图支持鼠标滚轮缩放，放大后可看到更多细节
  8. 下方展示技能学习路线图（技能树），默认展开技术技能分类

### Scenario 2: AI 个性化场景 — 生成个性化发展路径

- **GIVEN** 用户已填写简历，完成过一次模拟面试，目标岗位为"后端工程师"
- **WHEN** 用户点击"生成个性化路径"按钮，DeepSeek API 可用
- **THEN**
  1. 按钮变为"生成中..."状态，显示加载动画
  2. 后端收集用户数据：简历画像 + 面试评估结果 + 目标岗位
  3. AI 分析当前水平与目标差距，生成个性化调整建议
  4. 约 8-12 秒后生成完成，页面自动更新
  5. 路径图上：
     - "数据库优化"节点标注为红色"需重点加强"
     - "RESTful API 设计"节点标注为绿色"已掌握，可加速"
     - 节点顺序有微调建议（虚线提示）
  6. 技能树中：
     - 根据评估薄弱项标记"优先学习"的技能（黄色闪烁标记）
     - 已掌握的技能自动标记为"已掌握"状态
  7. 右侧 AI 建议栏展示 4 条个性化发展建议：
     - "建议先攻克数据库索引优化，这是你面试中的薄弱项"
     - "你的 Python 基础扎实，可以加速进入框架学习阶段"
     - "建议增加系统设计相关知识储备，为中期做准备"
     - "推荐每周完成 1 个 LeetCode 中等题，提升算法能力"
  8. 底部出现"保存个性化路径"按钮，点击后保存到用户进度
  9. 后续再次进入页面时，自动加载已保存的个性化路径

### Scenario 3: 降级场景 — AI 服务不可用时的降级处理

- **GIVEN** 用户进入职业路径页面，DeepSeek API 不可用（熔断中）
- **WHEN** 用户尝试点击"生成个性化路径"按钮
- **THEN**
  1. 页面顶部立即显示黄色警告条："AI 个性化分析暂不可用，展示标准发展路径"
  2. 路径图展示该岗位的标准路径模板（静态数据），无个性化标记
  3. 技能树展示标准技能清单，无"优先学习"高亮标记
  4. AI 建议区域显示：
     - "AI 个性化建议暂不可用"
     - 展示 3 条通用发展建议（模板）
     - 有"重新生成"按钮，但置灰并提示"AI 服务恢复后可使用"
  5. is_degraded = true 标记在响应中返回
  6. 用户仍可正常浏览路径图、技能树、节点详情
  7. 用户仍可标记技能学习状态，保存进度正常
  8. 60 秒后（熔断器自动恢复），"重新生成"按钮变为可用状态
  9. 用户点击"重新生成"，成功后警告条消失，展示个性化内容

### Scenario 4: 技能探索场景 — 技能树发现与学习路径推荐

- **GIVEN** 用户正在查看"前端工程师"的技能路线图
- **WHEN** 用户探索技能树，标记学习进度
- **THEN**
  1. 技能树默认显示 3 个一级分类：技术技能 / 软技能 / 行业知识
  2. 用户点击"技术技能"展开，显示：前端基础、前端框架、工程化、性能优化等
  3. 用户点击"React"节点，右侧详情面板展示：
     - 技能名称：React
     - 掌握程度：熟练（目标）
     - 学习目标：能够使用 React 独立开发中大型 SPA 应用
     - 推荐资源：
       - 书籍：《React 设计模式与最佳实践》
       - 课程：React 官方教程、极客时间《React 进阶 45 讲》
       - 项目：TodoList、博客系统、电商后台管理系统
     - 掌握标准：
       - 理解 Hooks 原理，能自定义复杂 Hook
       - 熟练使用状态管理方案（Redux/Zustand）
       - 能进行基本的性能优化（memo、useMemo、code splitting）
  4. 用户点击详情面板中的"标记为学习中"按钮
  5. 技能树中"React"节点变为蓝色（学习中状态），图标更新
  6. 进度条显示该技能的学习进度（0% 初始）
  7. 用户可继续展开子技能：Hooks、状态管理、路由、性能优化等
  8. 用户标记"Hooks"为"已掌握"，父节点"React"进度自动更新为 25%
  9. 底部显示整体学习进度统计：已掌握 3 项 / 学习中 2 项 / 未开始 15 项

---

## 3. 模块边界与职责

### 3.1 后端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **PathwayService** | 路径模板管理、用户定制路径保存/查询、进度管理 | 岗位 ID、用户 ID、定制数据 | 路径图数据、技能树数据、进度数据 | PostgreSQL、静态模板数据 | 数据库失败 → 返回 500 错误 |
| **AIService（扩展）** | AI 生成个性化路径建议、技能优先级推荐 | 用户画像 + 标准路径 + 评估结果 + 测评结果 | AI 生成的建议 JSON + 节点调整标记 + 发展建议文本 | DeepSeek API | 超时/5xx/熔断 → 降级模板 |
| **CareerRouter（扩展）** | 职业路径相关 API 端点路由（7 个端点） | HTTP 请求 | API 响应（JSON） | PathwayService、Auth 依赖 | 参数错误 → 400；未登录 → 401 |

### 3.2 前端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **CareerPathwayPage** | 职业路径主页容器、状态管理、布局协调 | 岗位 ID（URL 参数） | 完整路径页面 | pathwayService API | 加载失败 → 错误状态页 |
| **PathwayMap 组件** | SVG 路径图绘制（三阶段时间轴） | 路径节点数据、当前阶段索引 | SVG 路线图（支持缩放/平移/点击） | 无（纯 SVG） | 数据异常 → 空状态占位 |
| **PathwayNode 组件** | 路径节点详情面板/弹窗 | 节点数据 | 节点详情卡片 | 无 | - |
| **SkillTree 组件** | 技能树可视化（可展开/收起） | 技能树数据、用户进度 | 可交互技能树 | 无 | - |
| **SkillDetail 组件** | 技能详情面板 | 技能数据、当前学习状态 | 技能详情（目标/资源/标准/进度标记） | 无 | - |
| **AIAdvicePanel 组件** | AI 个性化建议面板 | 建议列表、生成状态 | AI 建议展示区（三态：生成中/已完成/失败） | 无 | - |
| **PathwaySelector 组件** | 岗位选择器（路径列表） | 可用路径列表 | 下拉选择器 / 卡片选择器 | 无 | - |
| **pathwayService（前端）** | 前端 API 封装（含降级处理） | 请求参数 | 响应数据 | api.ts、withRetry | 网络失败 → OfflineError |

---

## 4. 数据流设计

```
用户进入职业路径页
    │
    ▼
GET /api/career/pathways
    │  获取可用的职业路径列表（按岗位）
    └─→ PathwayService.list_pathways()
         └─→ 从 career_pathways 表查询所有模板
    │
    ▼
GET /api/career/pathways/{position_id} （选择岗位后）
    │
    └─→ PathwayService.get_pathway(position_id, user_id)
         ├─→ 从 career_pathways 表加载标准路径数据
         ├─→ 查询 user_pathway_progress 表获取用户定制数据（如有）
         └─→ 返回：标准路径 + 定制数据 + AI 建议状态

用户查看技能树
    │
    ▼
GET /api/career/pathways/{position_id}/skills
    │
    └─→ PathwayService.get_skill_tree(position_id, user_id)
         ├─→ 从 career_pathways.skill_tree 加载标准技能树
         ├─→ 从 user_pathway_progress.skill_progress 加载用户进度
         └─→ 返回：技能树 + 用户学习进度标记

用户生成个性化路径
    │
    ▼
POST /api/career/pathways/{position_id}/personalize
    │
    └─→ PathwayService.trigger_personalization()
         ├─→ 创建/更新用户进度记录为 generating 状态
         ├─→ 异步后台生成（asyncio.create_task）
         │    │
         │    ├─ 成功路径:
         │    │   ├─ 收集用户数据：简历 + 面试评估 + 测评结果
         │    │   ├─ AIService.generate_pathway_advice(用户数据, 标准路径)
         │    │   ├─ AI 生成：节点调整标记 + 技能优先级 + 发展建议
         │    │   └─ PathwayService.save_personalization(data)
         │    │        └─→ status = completed
         │    │
         │    └─ 失败路径（降级）:
         │        ├─ 保持标准路径不变
         │        ├─ is_degraded = true
         │        └─ status = completed（标记为降级完成）
         │
         └─→ 立即返回 202 Accepted + estimated_time

轮询 AI 建议状态
    │
    ▼
GET /api/career/pathways/{position_id}/advice
    │
    └─→ PathwayService.get_advice_status(position_id, user_id)
         ├─→ 查询用户进度记录
         ├─→ generating → 202 + 进度提示
         ├─→ completed → 200 + 建议数据
         └─→ failed → 500 + 错误信息

用户保存技能学习进度
    │
    ▼
PUT /api/career/pathways/{position_id}/skill-progress
    │
    └─→ PathwayService.save_skill_progress(user_id, skill_id, status)
         ├─→ 更新 user_pathway_progress.skill_progress
         └─→ 返回保存成功状态 + 更新后的整体进度

获取整体路径进度
    │
    ▼
GET /api/career/pathways/{position_id}/progress
    │
    └─→ PathwayService.get_overall_progress(user_id, position_id)
         ├─→ 统计已完成节点数 / 总节点数
         ├─→ 统计技能学习完成率
         └─→ 返回整体进度数据
```

---

## 5. API 接口设计（详细）

> 详见 `docs/openapi.yaml` 中 career tag 下新增端点。以下为接口概要与设计说明。

### 5.1 API 端点清单

| 序号 | 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|------|
| 1 | GET | `/api/career/pathways` | 获取可用的职业路径列表（按岗位分类） | 登录 |
| 2 | GET | `/api/career/pathways/{position_id}` | 获取指定岗位的职业路径详情（含阶段节点） | 登录 |
| 3 | GET | `/api/career/pathways/{position_id}/skills` | 获取指定岗位的技能树数据 + 用户进度 | 登录 |
| 4 | POST | `/api/career/pathways/{position_id}/personalize` | 触发生成个性化路径建议（异步） | 登录 |
| 5 | GET | `/api/career/pathways/{position_id}/advice` | 获取 AI 个性化建议状态与内容 | 登录 |
| 6 | PUT | `/api/career/pathways/{position_id}/skill-progress` | 保存技能学习进度 | 登录 |
| 7 | GET | `/api/career/pathways/{position_id}/progress` | 获取用户整体路径进度 | 登录 |

### 5.2 各端点详细设计

**1. GET /api/career/pathways — 获取职业路径列表**

- **功能**：获取所有可用的职业路径模板（按岗位）
- **请求参数**：无
- **响应格式**：
  ```json
  {
    "pathways": [
      {
        "position_id": 1,
        "position_title": "前端工程师",
        "description": "从入门到资深的完整前端发展路径",
        "total_phases": 3,
        "total_nodes": 12,
        "total_skills": 45,
        "difficulty": "入门级"
      }
    ]
  }
  ```
- **错误处理**：401（未登录）、500（服务器错误）
- **备注**：公开列表，但需登录才能查看详情

**2. GET /api/career/pathways/{position_id} — 获取路径详情**

- **功能**：获取指定岗位的职业路径详情（阶段定义 + 节点数据）
- **路径参数**：position_id（整数，岗位 ID）
- **响应格式**：
  ```json
  {
    "pathway_id": 1,
    "position_id": 1,
    "position_title": "前端工程师",
    "phases": [
      {
        "index": 0,
        "name": "短期（入门）",
        "duration": "0-6 月",
        "description": "掌握前端基础，胜任初级岗位",
        "milestones": ["HTML/CSS 精通", "JavaScript 基础", "完成 3 个项目"]
      }
    ],
    "nodes": [
      {
        "id": "node-1",
        "phase_index": 0,
        "title": "HTML/CSS 基础",
        "description": "掌握 HTML5 语义化和 CSS3 核心特性",
        "order": 1,
        "milestones": ["完成 3 个静态页面项目", "通过 W3C 规范认证"],
        "resources": [
          {"type": "book", "name": "CSS 权威指南", "url": ""},
          {"type": "course", "name": "MDN Web Docs", "url": ""}
        ],
        "mastery_criteria": "能独立还原复杂设计稿，像素级还原度 ≥ 95%",
        "personalization_tag": null,
        "is_completed": false,
        "is_current": true
      }
    ],
    "is_degraded": false,
    "ai_advice_status": "none"
  }
  ```
- **错误处理**：400（参数错误）、401（未登录）、404（路径不存在）、500（服务器错误）
- **归属校验**：无（路径模板是公开的），但用户定制数据按 user_id 过滤

**3. GET /api/career/pathways/{position_id}/skills — 获取技能树**

- **功能**：获取指定岗位的技能树数据 + 用户学习进度
- **路径参数**：position_id
- **响应格式**：
  ```json
  {
    "skill_tree": [
      {
        "id": "tech",
        "name": "技术技能",
        "level": 0,
        "children": [
          {
            "id": "frontend-basic",
            "name": "前端基础",
            "level": 1,
            "children": [...],
            "status": "not_started",
            "progress": 0,
            "is_priority": false
          }
        ],
        "status": "not_started",
        "progress": 0
      }
    ],
    "summary": {
      "total_skills": 45,
      "mastered": 3,
      "learning": 2,
      "not_started": 40,
      "overall_progress": 6.7
    }
  }
  ```
- **技能状态**：not_started / learning / mastered
- **错误处理**：401、404、500

**4. POST /api/career/pathways/{position_id}/personalize — 触发个性化生成**

- **功能**：异步触发生成个性化路径建议
- **请求体**（可选，用户偏好）：
  ```json
  {
    "daily_study_time": "1h",
    "learning_style": "practice",
    "target_level": "senior"
  }
  ```
- **响应格式**（202 Accepted）：
  ```json
  {
    "status": "generating",
    "estimated_time": 10,
    "message": "个性化路径正在生成中，请稍后查询"
  }
  ```
- **错误处理**：400、401、404、500
- **幂等性**：生成中重复请求返回 400 + "正在生成中，请勿重复请求"

**5. GET /api/career/pathways/{position_id}/advice — 获取 AI 建议**

- **功能**：获取个性化建议的生成状态与内容
- **响应格式**：
  - 生成中（202）：
    ```json
    {
      "status": "generating",
      "estimated_time": 5,
      "message": "正在生成中..."
    }
    ```
  - 已完成（200）：
    ```json
    {
      "status": "completed",
      "is_degraded": false,
      "node_adjustments": [
        {"node_id": "node-3", "tag": "priority", "reason": "面试评估薄弱项"}
      ],
      "skill_priorities": [
        {"skill_id": "sql-optimization", "priority": "high", "reason": "数据库优化需加强"}
      ],
      "advice_list": [
        {
          "id": 1,
          "title": "攻克数据库优化",
          "content": "建议先攻克数据库索引优化...",
          "action_plan": "每周 2 小时专项练习"
        }
      ]
    }
    ```
  - 失败（503）：
    ```json
    {
      "error_code": "AI_001",
      "message": "AI 服务暂时不可用",
      "is_degraded": true
    }
    ```
- **错误处理**：401、404、500

**6. PUT /api/career/pathways/{position_id}/skill-progress — 保存技能进度**

- **功能**：更新单个技能的学习状态
- **请求体**：
  ```json
  {
    "skill_id": "react-hooks",
    "status": "learning",
    "progress": 50
  }
  ```
- **响应格式**：
  ```json
  {
    "success": true,
    "updated_summary": {
      "total_skills": 45,
      "mastered": 4,
      "learning": 2,
      "not_started": 39,
      "overall_progress": 8.9
    }
  }
  ```
- **错误处理**：400（skill_id 不存在）、401、404、500
- **归属校验**：Service 层校验 user_id 匹配

**7. GET /api/career/pathways/{position_id}/progress — 获取整体进度**

- **功能**：获取用户在该路径上的整体学习进度
- **响应格式**：
  ```json
  {
    "pathway_progress": {
      "current_phase": 0,
      "completed_nodes": ["node-1", "node-2"],
      "total_nodes": 12,
      "node_completion_rate": 16.7
    },
    "skill_progress": {
      "total_skills": 45,
      "mastered": 3,
      "learning": 2,
      "overall_progress": 6.7
    },
    "last_updated": "2026-06-30T12:00:00Z"
  }
  ```
- **错误处理**：401、404、500

### 5.3 统一错误响应

所有端点错误响应格式统一（遵循宪法 P-10 / AGENTS.md §4.3）：
```json
{
  "error_code": "PARAM_001",
  "message": "参数错误",
  "detail": "position_id 必须为正整数"
}
```

错误码分类：
- PARAM_xxx：参数错误（400）
- AUTH_xxx：认证错误（401）
- NOT_FOUND_xxx：资源不存在（404）
- AI_xxx：AI 服务错误（503）
- SERVER_xxx：服务器内部错误（500）

---

## 6. 数据模型设计（详细）

### 6.1 career_pathways — 职业路径模板表

> 静态种子数据，预置各岗位的标准路径模板和技能树。不做后台管理，通过 seed 脚本维护。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | Integer | PK, auto_increment | 路径模板 ID |
| position_id | Integer | FK → positions.id, NOT NULL, UNIQUE | 关联岗位 ID（一对一） |
| title | String(100) | NOT NULL | 路径标题 |
| description | TEXT | - | 路径描述 |
| difficulty | String(20) | DEFAULT "入门级" | 难度等级（入门级/进阶级/专家级） |
| phases | JSON | NOT NULL, DEFAULT [] | 阶段定义数组 |
| nodes | JSON | NOT NULL, DEFAULT [] | 路径节点数据数组 |
| skill_tree | JSON | NOT NULL, DEFAULT [] | 技能树数据（嵌套结构） |
| created_at | TIMESTAMP | DEFAULT now() | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT now(), onupdate now() | 更新时间 |

**phases JSON 结构**：
```json
[
  {
    "index": 0,
    "name": "短期（入门）",
    "duration": "0-6 月",
    "description": "掌握前端基础，胜任初级岗位",
    "milestones": ["HTML/CSS 精通", "JavaScript 基础", "完成 3 个项目"],
    "promotion_criteria": "能独立完成静态页面开发，JS 基础扎实"
  }
]
```

**nodes JSON 结构**：
```json
[
  {
    "id": "node-1",
    "phase_index": 0,
    "order": 1,
    "title": "HTML/CSS 基础",
    "description": "掌握 HTML5 语义化标签和 CSS3 核心特性",
    "core_tasks": ["学习 HTML5 语义化标签", "掌握 CSS 布局", "完成 3 个实战项目"],
    "milestones": ["完成 3 个静态页面项目", "通过 W3C 规范认证（可选）"],
    "resources": [
      {"type": "book", "name": "CSS 权威指南", "url": "", "description": "CSS 经典教材"},
      {"type": "course", "name": "MDN Web Docs", "url": "https://developer.mozilla.org", "description": "官方文档"},
      {"type": "project", "name": "FreeCodeCamp 响应式网页设计", "url": "", "description": "实战项目"}
    ],
    "mastery_criteria": "能独立还原复杂设计稿，像素级还原度 ≥ 95%"
  }
]
```

**skill_tree JSON 结构**（递归嵌套）：
```json
[
  {
    "id": "tech",
    "name": "技术技能",
    "level": 0,
    "description": "技术类核心技能",
    "children": [
      {
        "id": "frontend-basic",
        "name": "前端基础",
        "level": 1,
        "description": "前端开发基础知识",
        "children": [...],
        "learning_goal": "掌握前端三件套基础",
        "resources": [...],
        "mastery_criteria": "..."
      }
    ]
  }
]
```

### 6.2 user_pathway_progress — 用户路径进度表

> 记录用户在某条路径上的学习进度、个性化定制数据、AI 建议状态。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | Integer | PK, auto_increment | 进度记录 ID |
| user_id | Integer | FK → users.id, NOT NULL | 用户 ID |
| pathway_id | Integer | FK → career_pathways.id, NOT NULL | 路径模板 ID |
| current_phase | Integer | DEFAULT 0 | 当前阶段索引 |
| completed_nodes | JSON | DEFAULT [] | 已完成节点 ID 数组 |
| skill_progress | JSON | DEFAULT {} | 技能学习进度 `{skill_id: {status, progress}}` |
| ai_advice_status | String(20) | DEFAULT "none" | AI 建议状态：none/generating/completed/failed |
| ai_advice_data | JSON | DEFAULT null | AI 生成的建议数据（节点调整+技能优先级+建议列表） |
| is_degraded | Boolean | DEFAULT false | 是否为降级状态（AI 不可用时） |
| user_preferences | JSON | DEFAULT null | 用户偏好设置（学习时间、学习风格等） |
| created_at | TIMESTAMP | DEFAULT now() | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT now(), onupdate now() | 更新时间 |

**唯一约束**：`(user_id, pathway_id)` 联合唯一（每个用户对每条路径只有一条进度记录）

**skill_progress JSON 结构**：
```json
{
  "html-css": {"status": "mastered", "progress": 100, "updated_at": "2026-06-15T10:00:00Z"},
  "javascript": {"status": "learning", "progress": 60, "updated_at": "2026-06-20T14:30:00Z"},
  "react": {"status": "not_started", "progress": 0, "updated_at": null}
}
```

**ai_advice_data JSON 结构**：
```json
{
  "node_adjustments": [
    {"node_id": "node-3", "tag": "priority", "reason": "面试评估薄弱项"}
  ],
  "skill_priorities": [
    {"skill_id": "sql-optimization", "priority": "high", "reason": "数据库优化需加强"}
  ],
  "advice_list": [
    {"id": 1, "title": "攻克数据库优化", "content": "...", "action_plan": "每周 2 小时"}
  ],
  "generated_at": "2026-06-30T12:00:00Z",
  "model_version": "deepseek-chat"
}
```

### 6.3 与现有表的关系

```
positions 表  ─── 1:1 ───  career_pathways 表
     │                            │
     │                            │
users 表  ──── 1:N ────  user_pathway_progress 表
                                    │
                                    └── 引用 → career_pathways.id
```

- 与 `positions` 表：每条路径模板对应一个岗位（1:1）
- 与 `users` 表：每个用户可有多条路径进度（1:N）
- 与 `interview_reports` 表：AI 个性化生成时可关联最新报告数据（通过 user_id 隐式关联）
- 与 `resumes` 表：AI 个性化生成时使用用户简历数据（通过 user_id 隐式关联）

---

## 7. 关键技术决策文档

### 7.1 纯 SVG 实现方案（零第三方图表库）

**决策结论**：职业路径图和技能树均使用原生 SVG 实现，不引入 ECharts / G6 / D3.js 等第三方图表库。

**选型理由**：

1. **零预算约束**（宪法原则 4）：
   - ECharts/G6/D3 等库体积较大（ECharts 全量 ~800KB，G6 ~500KB）
   - 纯 SVG 实现零额外依赖，bundle size 增加 < 10KB
   - 符合项目"轻量化、零依赖"的技术取向

2. **交互可控性**：
   - 原生 SVG + React 组件可精确控制每个节点的渲染和交互
   - 避免第三方库的"黑盒"行为，便于定制手绘风格
   - 事件处理更直接，无需学习库的 API

3. **性能更优**（对于当前数据规模）：
   - 路径图节点数 < 20，技能树节点数 < 100
   - 此规模下原生 SVG 性能优于任何图表库
   - 无额外的抽象层开销，渲染更快

4. **手绘风格定制**：
   - SVG filter（turbulence + displacement）可模拟手绘抖动效果
   - 贝塞尔曲线可精确控制路径连线形状
   - CSS 变量 + SVG 属性便于主题切换和状态标记

5. **与现有技术栈一致**：
   - 项目已有 RadarChart 组件纯 SVG 实现（Task 19）
   - 开发模式统一，团队学习成本低

**技术实现路径**：

| 功能 | 实现方案 | 技术点 |
|------|---------|--------|
| 路径图布局 | 水平时间轴，节点按 phase_index + order 定位 | SVG `<g>` transform 定位 |
| 节点连线 | 贝塞尔曲线连接相邻节点 | `<path>` d 属性 + cubic-bezier |
| 缩放平移 | SVG viewBox 变换 + transform: scale/translate | viewBox 属性 + CSS transform |
| 节点点击 | React 事件绑定 + 状态管理 | onClick + useState |
| 手绘效果 | SVG filter + stroke-dasharray 模拟 | `<filter>` + turbulence |
| 技能树布局 | 递归渲染子节点，缩进表示层级 | 递归组件 + transform: translate |
| 展开/收起 | CSS max-height 过渡 + opacity 动画 | transition + overflow: hidden |
| 状态标记 | 不同 fill 颜色 + 图标 | CSS class 切换 |

**风险与缓解**：

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| 节点过多时布局混乱 | 低 | 中 | 限制单阶段节点 ≤ 6 个，超出时分组展示 |
| 缩放时性能下降 | 低 | 低 | 节点数少时无影响；如增多可考虑 will-change |
| 浏览器兼容性 | 低 | 低 | SVG 2 特性所有主流浏览器均支持，不依赖实验性 API |

### 7.2 静态模板优先 + AI 增量定制架构

**决策结论**：路径图和技能树的基础结构为预置静态模板（种子数据），AI 仅生成个性化调整增量，不生成完整路径。

**选型理由**：

1. **质量保障**（宪法 P-03 降级策略）：
   - 静态模板由人工精心设计，质量有保障
   - AI 生成内容可能不稳定或不准确，仅作增量调整
   - 降级时用户体验不受影响

2. **性能与成本**：
   - 静态数据直接从数据库读取，响应时间 < 50ms
   - AI 仅生成调整建议，token 消耗减少 80% 以上
   - 生成速度更快（10s vs 30s+）

3. **可维护性**：
   - 模板数据通过 seed 脚本管理，可版本控制
   - 路径更新不依赖 AI，可独立迭代
   - 岗位路径扩展只需新增种子数据

4. **用户体验**：
   - 首次加载立即展示标准路径，无需等待 AI 生成
   - AI 生成过程中用户可先浏览标准内容
   - 个性化标记渐进式增强，不打断用户流

**架构图**：

```
┌─────────────────────────────────────────────────────────┐
│                     前端展示层                            │
│  路径图 SVG 渲染 ←── 标准路径 + 个性化标记（叠加）         │
│  技能树渲染    ←── 标准技能树 + 进度标记 + 优先级标记      │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│                     后端服务层                            │
│  PathwayService:                                        │
│  ├─ 基础数据：career_pathways 表（静态模板）             │
│  ├─ 用户进度：user_pathway_progress 表（动态）           │
│  └─ AI 增量：ai_advice_data（JSON，叠加层）              │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│                    AI 服务层                              │
│  DeepSeekService.generate_pathway_advice()              │
│  输入：用户画像 + 标准路径 + 评估结果                     │
│  输出：节点调整 + 技能优先级 + 发展建议（增量 JSON）       │
└─────────────────────────────────────────────────────────┘
```

### 7.3 异步生成 + 轮询状态架构

**决策结论**：AI 个性化路径建议采用异步生成 + 前端轮询状态的模式，与 Task 19 报告生成架构保持一致。

**选型理由**：

1. **用户体验**：
   - 点击后立即反馈，不阻塞 UI
   - 用户可在生成过程中浏览其他内容
   - 生成进度可感知（estimated_time 倒计时）

2. **服务端稳定性**：
   - 请求快速返回，避免长连接超时
   - 生成失败不影响当前请求响应
   - 便于后续添加进度推送（如 SSE/WebSocket）

3. **与现有架构一致**：
   - Task 19 评估报告已采用此模式，架构统一
   - 开发模式可复用，降低实现成本

**实现要点**：
- 使用 `asyncio.create_task()` 后台生成
- 状态字段：none / generating / completed / failed
- 前端轮询间隔：2 秒
- 熔断器集成：DeepSeek 不可用时直接降级

---

## 8. 与现有 MVP 功能的集成点

1. **岗位库**：复用 `positions` 表，路径模板按岗位分类（1:1 关联）
2. **用户体系**：复用 JWT 认证，用户进度与账号绑定
3. **简历画像**：AI 个性化建议生成时结合用户简历信息
4. **面试评估报告**（Task 19）：AI 路径建议结合面试评估的薄弱项分析
5. **职业测评**（Task 15）：路径推荐参考霍兰德/MBTI 测评结果
6. **导航入口**：主导航栏增加"职业路径"入口（SiteHeader）
7. **结果页关联**：面试结果页增加"查看发展建议"入口，跳转到对应岗位路径页

---

## 9. 验收标准（Checklist 概要）

> 详细检查清单见 `checklist.md`，以下为核心验收项摘要。

- [ ] **需求完整性**：5 大需求全部实现，4 个 Scenario 均可复现
- [ ] **路径图 SVG**：三阶段时间轴布局正确，支持缩放/平移/节点点击
- [ ] **技能树**：支持展开/收起、学习状态标记、进度统计
- [ ] **AI 个性化**：结合用户画像+评估结果生成建议，节点高亮+技能优先级标记
- [ ] **降级策略**：AI 不可用时展示标准模板，有明确降级提示
- [ ] **API 一致性**：7 个端点与 openapi.yaml 完全一致
- [ ] **数据模型**：2 张新表结构正确，种子数据完整（3 个岗位）
- [ ] **前端质量**：pnpm lint 零 error，pnpm build 成功，响应式适配
- [ ] **后端质量**：ruff check 零 error，归属校验正确，日志脱敏
- [ ] **测试覆盖**：核心流程 E2E 测试通过，降级逻辑有单元测试
- [ ] **文档同步**：openapi.yaml、立项规划、spec.md 与代码一致
