# AI模拟面试官与职业规划系统 - 全面问题修复方案

**文档版本**: v1.0
**生成日期**: 2026-06-30
**适用范围**: Task 14（简历解析）+ Task 15（职业测评）+ 核心质量问题
**文档状态**: 待实施

---

## 目录

1. [问题总览与优先级矩阵](#1-问题总览与优先级矩阵)
2. [阻断级问题修复方案](#2-阻断级问题修复方案)
3. [严重级问题修复方案](#3-严重级问题修复方案)
4. [一般级问题修复方案](#4-一般级问题修复方案)
5. [优化级问题改进建议](#5-优化级问题改进建议)
6. [修复实施路线图](#6-修复实施路线图)
7. [验证与回归测试方案](#7-验证与回归测试方案)

---

## 1. 问题总览与优先级矩阵

### 1.1 问题分类标准

| 优先级 | 定义 | 影响范围 | 修复时效 |
|--------|------|----------|----------|
| **阻断 (P0)** | 导致核心功能不可用、构建失败、测试全部失败 | 全局 / 核心链路 | 立即修复 |
| **严重 (P1)** | 功能存在明显缺陷、违反架构原则、存在安全隐患 | 特定模块 / 关键路径 | 24小时内 |
| **一般 (P2)** | 用户体验不佳、代码有异味、测试覆盖不足 | 边缘场景 / 非核心 | 本迭代内 |
| **优化 (P3)** | 可维护性改进、性能微调、文档完善 | 代码质量 / 开发者体验 | 后续迭代 |

### 1.2 问题清单总览

| 编号 | 问题描述 | 所属模块 | 优先级 | 宪法关联 |
|------|---------|----------|--------|----------|
| P0-01 | InterviewResult 组件单元测试 22 个全部失败（useNavigate 缺少 Router 上下文） | 前端测试 | 🔴 阻断 | T-01 |
| P0-02 | 后端无 pytest 测试框架，现有测试脚本无法被 CI 识别 | 后端测试 | 🔴 阻断 | T-01 |
| P1-01 | 简历解析同步执行，阻塞 FastAPI 事件循环（违反宪法 CPU 密集任务必须线程化） | Task 14 后端 | 🟠 严重 | A-01 / §9 后端约束 |
| P1-02 | MBTI 计分逻辑缺少一致性检验，乱选也能出结果 | Task 15 后端 | 🟠 严重 | S-02 |
| P1-03 | 测评进度保存无并发控制，多标签页答题会覆盖数据 | Task 15 后端 | 🟠 严重 | 设计缺陷 |
| P1-04 | 霍兰德/MBTI 量表无标准样题验证用例，计分正确性无法保证 | Task 15 后端 | 🟠 严重 | S-02 |
| P2-01 | 简历解析仅支持标准单栏 PDF，两栏/表格简历提取乱序 | Task 14 后端 | 🟡 一般 | S-01 |
| P2-02 | 技能词典缺少同义词/缩写映射（JS=JavaScript, TS=TypeScript 等） | Task 14 后端 | 🟡 一般 | S-01 |
| P2-03 | 扫描件 PDF 降级方案过于简陋，仅返回错误无引导 | Task 14 前后端 | 🟡 一般 | 体验缺陷 |
| P2-04 | 前端 lint 存在 3 个 unused vars 警告 | 前端质量 | 🟡 一般 | F-01 |
| P3-01 | 后端缺少统一的测试目录结构和 pytest 配置 | 工程质量 | 🔵 优化 | B-01 |
| P3-02 | Task 14 与 Task 15 功能割裂，无数据联动 | 产品设计 | 🔵 优化 | 原则7 |
| P3-03 | 测评题目硬编码在 Python 文件中，不利于维护 | Task 15 架构 | 🔵 优化 | 可维护性 |

---

## 2. 阻断级问题修复方案

### 2.1 P0-01: InterviewResult 组件测试全部失败

#### 问题描述

**错误信息**:
```
Error: useNavigate() may be used only in the context of a <Router> component.
  at InterviewResult src/components/interview/InterviewResult.tsx:253:20
```

**复现步骤**:
1. 进入 `apps/web` 目录
2. 执行 `npx vitest run tests/components/interview-result.test.tsx`
3. 22 个测试用例全部失败

**影响组件**:
- [InterviewResult.tsx](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/InterviewResult.tsx#L253-L253)
- [interview-result.test.tsx](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/tests/components/interview-result.test.tsx)

#### 根因分析

`InterviewResult` 组件内部使用了 `useNavigate()` hook（第 253 行），用于"查看回放"按钮的页面跳转。但单元测试直接渲染组件，没有包裹在 `<MemoryRouter>` 或 `<BrowserRouter>` 中，导致 `useNavigate()` 找不到 Router 上下文而抛出异常。

这是一个典型的**测试环境缺失依赖**问题。组件对 Router 有隐式依赖，但测试 setup 未提供该依赖。

#### 修复方案

**方案选择**: 在测试工具函数中封装带 Router 的 render 辅助函数（推荐）

**实施步骤**:

1. **创建测试工具封装** `tests/utils/test-utils.tsx`:

```tsx
import React from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

/**
 * 带 Router 上下文的 render 辅助函数
 * 用于测试依赖 useNavigate/useParams 等路由 hook 的组件
 */
function renderWithRouter(
  ui: React.ReactElement,
  { route = '/', ...renderOptions }: { route?: string } & Omit<RenderOptions, 'queries'> = {},
) {
  window.history.pushState({}, 'Test page', route)
  return {
    ...render(ui, { wrapper: MemoryRouter, ...renderOptions }),
  }
}

export { renderWithRouter }
```

2. **修改测试文件** `tests/components/interview-result.test.tsx`:

将所有 `render(<InterviewResult ... />)` 替换为 `renderWithRouter(<InterviewResult ... />)`。

```typescript
// 修改前
import { render, screen, fireEvent } from '@testing-library/react'

// 修改后
import { screen, fireEvent } from '@testing-library/react'
import { renderWithRouter } from '@/tests/utils/test-utils'

// 所有 render 调用改为 renderWithRouter
renderWithRouter(<InterviewResult result={MOCK_RESULT_WITH_SCORES} />)
```

3. **验证 onReplay 回调逻辑**:
   由于组件内部使用 `navigate()` 跳转，测试中应该验证的是：
   - 点击"查看回放"按钮不抛出异常
   - 如果传入了 `onReplay`，应该调用传入的回调（而非内部 navigate）

#### 验证步骤

```bash
cd apps/web
npx vitest run tests/components/interview-result.test.tsx
# 预期: 22 passed, 0 failed
```

#### 预防措施

1. 在项目的 `eslint-plugin-testing-library` 规则中增加对未包裹 Router 组件的检测
2. 新建组件的测试模板默认使用 `renderWithRouter`
3. Code Review 检查清单中增加"测试是否提供了所有必需的 Provider 上下文"

---

### 2.2 P0-02: 后端无 pytest 测试框架

#### 问题描述

**错误信息**:
```
No module named pytest
```

**复现步骤**:
1. 进入 `apps/api` 目录
2. 执行 `python -m pytest`
3. 报错：找不到 pytest 模块

**影响范围**:
- 所有后端测试无法通过标准 CI 流程执行
- 现有测试脚本（test_task14_resume_parser.py 等）采用自定义 main 函数模式，无法生成覆盖率报告
- 违反宪法 T-01：接口测试覆盖率 ≥ 80%

#### 根因分析

1. `pyproject.toml` 中缺少 `pytest` 作为开发依赖
2. 现有测试文件采用脚本式写法（`if __name__ == "__main__"`），不符合 pytest 发现规则
3. 缺少统一的 `tests/` 目录结构

#### 修复方案

**实施步骤**:

1. **安装 pytest 及相关依赖**:

```bash
cd apps/api
pip install pytest pytest-asyncio pytest-cov
```

2. **更新 pyproject.toml** 增加 pytest 配置:

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
pythonpath = ["."]
asyncio_mode = "auto"
addopts = "-v --tb=short"

[tool.pytest.ini_options.markers]
slow: "标记为慢速测试"
unit: "单元测试"
integration: "集成测试"
```

3. **创建 tests 目录结构**:

```
apps/api/tests/
├── __init__.py
├── conftest.py              # pytest 配置与 fixtures
├── unit/
│   ├── test_resume_parser.py
│   ├── test_career_scoring.py
│   └── test_text_processor.py
└── integration/
    └── test_resume_api.py
```

4. **迁移现有测试到 pytest 风格**:

将 `test_task14_resume_parser.py` 中的函数从 `test_xxx()` 包装风格改为 pytest 原生风格，使用 `assert` 而非自定义异常。

```python
# 修改前：自定义 test 函数 + try/except
def test_skill_dictionary():
    assert SKILL_DICTIONARY is not None
    print("✅ 技能词典测试通过")

# 修改后：pytest 风格
def test_skill_dictionary_loaded():
    assert SKILL_DICTIONARY is not None
    assert len(SKILL_DICTIONARY) > 0
```

#### 验证步骤

```bash
cd apps/api
python -m pytest tests/unit/test_resume_parser.py -v
# 预期: 所有测试通过
python -m pytest --cov=app/services/resume_parser tests/unit/
# 预期: 覆盖率报告生成
```

#### 预防措施

1. 项目初始化模板中默认包含 pytest 配置
2. CI 流水线中强制要求 `pytest --cov` 通过率和覆盖率门槛
3. 代码审查中检查测试文件是否符合 pytest 规范

---

## 3. 严重级问题修复方案

### 3.1 P1-01: 简历解析同步执行阻塞事件循环

#### 问题描述

**错误现象**: 高并发下，简历解析请求会阻塞 FastAPI 事件循环，导致所有其他请求（包括轻量级请求）响应延迟。

**复现步骤**:
1. 同时发送 10 个简历解析请求（POST /api/resume/parse）
2. 观察其他简单请求（如 GET /api/positions）的响应时间
3. 预期：简单请求响应时间显著增加（被阻塞）

**影响组件**:
- [resume.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/resume.py#L168-L169) 第 168-169 行
- [resume_parser_service.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/resume_parser/resume_parser_service.py) 全部同步方法

**宪法关联**: 违反 §9 后端约束第一条 — "CPU 密集任务（>10ms）必须卸载到线程池"

#### 根因分析

`ResumeParserService.parse_resume()` 是一个纯同步方法，内部调用：
- `PDFParser.extract_text()` — PyPDF2 文本提取，CPU 密集型，耗时 100ms ~ 2s
- `TextProcessor.split_sections()` — 正则匹配，O(n) 复杂度
- 各 extractor 的 extract 方法 — 关键词匹配、正则提取

整个解析流程对于 5MB 的 PDF 可能耗时 2-5 秒，全程阻塞事件循环。

参考正确实现：[security.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/security.py#L22-L29) 中的 bcrypt 操作使用了 `asyncio.to_thread()`。

#### 修复方案

**方案选择**: 使用 `asyncio.to_thread()` 将同步解析逻辑卸载到线程池

**实施步骤**:

1. **在 ResumeParserService 中增加异步方法**:

```python
# resume_parser_service.py

import asyncio

class ResumeParserService:
    # ... 现有 __init__ 和同步方法保持不变 ...

    async def parse_resume_async(
        self,
        file_bytes: bytes,
        file_name: str,
        file_type: str,
    ) -> ParseResumeResponse:
        """异步解析简历文件（线程池执行，不阻塞事件循环）

        Args:
            file_bytes: 文件字节数据
            file_name: 原始文件名
            file_type: 文件类型（pdf/docx）

        Returns:
            解析结果响应对象
        """
        return await asyncio.to_thread(
            self.parse_resume,
            file_bytes,
            file_name,
            file_type,
        )
```

2. **修改 Router 层调用异步方法**:

```python
# routers/resume.py 第 168-169 行

# 修改前
parser_service = ResumeParserService()
result = parser_service.parse_resume(file_bytes, file_name, ext)

# 修改后
parser_service = ResumeParserService()
result = await parser_service.parse_resume_async(file_bytes, file_name, ext)
```

3. **考虑 Service 实例生命周期**:
   - 当前每次请求都 `ResumeParserService()` 新建实例
   - 可以考虑改为依赖注入单例，但由于对象很轻量（仅持有几个无状态 parser），新建开销可忽略
   - 保持现状，避免引入不必要的复杂度

#### 验证步骤

```python
# 测试用例：验证异步方法不阻塞事件循环
import asyncio
import time

async def test_parse_resume_non_blocking():
    service = ResumeParserService()
    
    # 创建模拟 PDF 数据
    test_pdf = create_test_pdf()
    
    # 并发执行 5 个解析任务
    start = time.time()
    tasks = [service.parse_resume_async(test_pdf, f"test_{i}.pdf", "pdf") for i in range(5)]
    results = await asyncio.gather(*tasks)
    total_time = time.time() - start
    
    # 如果是串行的，总时间约为 5x 单次时间
    # 如果是并行的（线程池），总时间接近单次时间
    # 由于 GIL 的存在，CPU 密集任务不会真正并行，但不会阻塞事件循环
    assert all(r.success for r in results)
    # 关键验证：事件循环没有被阻塞（可以通过在解析过程中插入心跳来验证）
```

#### 预防措施

1. 代码审查清单中增加："新增的同步耗时操作是否放到了线程池？"
2. 在 ruff 中增加自定义规则，检测 Router 层的同步调用
3. 性能测试中加入并发场景，监测事件循环延迟

---

### 3.2 P1-02: MBTI 计分缺少一致性检验

#### 问题描述

**错误现象**: 用户乱选答案（如全选 A 或交替选 A/B），系统仍然返回一个"正常"的 MBTI 类型，且没有任何可信度提示。

**复现步骤**:
1. 开始 MBTI 测评
2. 所有题目都选 A（或随机乱选）
3. 提交测评
4. 预期：系统返回一个 4 字母类型，没有任何可信度警告

**影响组件**:
- [career_scoring.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/career_scoring.py)
- [assessment_service.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/assessment_service.py)

**宪法关联**: S-02 验收标准 — "得分计算与标准一致"

#### 根因分析

当前 MBTI 计分逻辑只做了一件事：统计每个维度的两极得分，取高的那个字母。没有任何：
1. **测谎题**（Lie Scale）— 检测用户是否在"装好"或乱答
2. **一致性检验** — 同一维度的不同题目答案是否一致
3. **可信度指标** — 结果的可靠性评估
4. **极端答案模式检测** — 全选同一选项的模式

标准 MBTI 测试（如 MBTI Step I）通常包含：
- 一致性指数（Consistency Index）
- 应答风格指标
- 类型清晰度（Type Clarity）

#### 修复方案

**方案选择**: 增加一致性检验 + 结果可信度评分

**实施步骤**:

1. **在 career_scoring.py 中增加一致性计算**:

```python
def calculate_mbti_consistency(answers: dict, questions: list) -> dict:
    """计算 MBTI 答题一致性

    检验维度：
    1. 答案分布均匀度 — 如果全选同一选项，一致性低
    2. 同维度内部一致性 — 同一维度的题目得分方向是否一致
    3. 作答时间（可选）— 答题过快可能是乱选

    Returns:
        {
            "consistency_score": float,  # 0.0 - 1.0
            "warning_flags": list[str],
            "is_reliable": bool,
        }
    """
    total_questions = len(questions)
    answered = len(answers)
    
    if answered == 0:
        return {"consistency_score": 0.0, "warning_flags": ["未作答"], "is_reliable": False}
    
    warning_flags = []
    score = 1.0
    
    # 检查 1: 答案分布
    option_a_count = sum(1 for v in answers.values() if v == "A")
    option_b_count = sum(1 for v in answers.values() if v == "B")
    max_ratio = max(option_a_count, option_b_count) / answered
    
    if max_ratio > 0.9:
        score -= 0.4
        warning_flags.append("答案高度集中，可能为乱选")
    elif max_ratio > 0.8:
        score -= 0.2
        warning_flags.append("答案分布偏态明显")
    
    # 检查 2: 同维度一致性
    dimensions = ["EI", "SN", "TF", "JP"]
    for dim in dimensions:
        dim_questions = [q for q in questions if q.get("dimension") == dim]
        if len(dim_questions) < 2:
            continue
        dim_answers = [answers.get(str(q["id"])) for q in dim_questions if str(q["id"]) in answers]
        if len(dim_answers) < 2:
            continue
        a_count = dim_answers.count("A")
        b_count = dim_answers.count("B")
        # 如果同维度内 A 和 B 各占约 50%，说明一致性差
        dim_ratio = min(a_count, b_count) / len(dim_answers)
        if dim_ratio > 0.45:
            score -= 0.1
            warning_flags.append(f"{dim} 维度答案不一致")
    
    # 检查 3: 作答完整度
    completion_ratio = answered / total_questions
    if completion_ratio < 0.5:
        score -= 0.3
        warning_flags.append("答题完成度过低")
    
    return {
        "consistency_score": max(0.0, min(1.0, score)),
        "warning_flags": warning_flags,
        "is_reliable": score >= 0.6,
    }
```

2. **在 SubmitAssessmentResponse 中增加可信度字段**:

```python
# schemas/career.py

class SubmitAssessmentResponse(BaseModel):
    # ... 现有字段 ...
    consistency_score: float = Field(..., description="答题一致性得分（0.0-1.0）")
    is_reliable: bool = Field(..., description="结果是否可靠")
    warnings: list[str] = Field(default_factory=list, description="警告信息")
```

3. **前端展示调整**:
   - 一致性低于 0.6 时，在结果页面显示醒目的警告
   - 建议用户"认真作答以获得更准确的结果"
   - 提供重新测试的入口

#### 验证步骤

```python
# 测试用例
def test_mbti_consistency_all_a():
    """全选 A 的极端情况"""
    answers = {str(i): "A" for i in range(1, 94)}
    result = calculate_mbti_consistency(answers, MBTI_QUESTIONS)
    assert result["is_reliable"] is False
    assert result["consistency_score"] < 0.6

def test_mbti_consistency_normal():
    """正常作答模式"""
    answers = {}
    for q in MBTI_QUESTIONS:
        dim = q.get("dimension", "")
        # 模拟正常作答：EI 维度偏 E，SN 维度偏 N 等
        if dim == "EI":
            answers[str(q["id"])] = "A" if random.random() < 0.7 else "B"
        elif dim == "SN":
            answers[str(q["id"])] = "B" if random.random() < 0.7 else "A"
        # ... 其他维度
    result = calculate_mbti_consistency(answers, MBTI_QUESTIONS)
    assert result["is_reliable"] is True
    assert result["consistency_score"] >= 0.6
```

#### 预防措施

1. 所有测评类功能上线前必须设计"可信度检验"机制
2. 心理学量表的使用需要参考学术标准，不能只做"有结果就行"
3. 产品设计中要考虑"用户不好好用"的各种场景

---

### 3.3 P1-03: 测评进度保存无并发控制

#### 问题描述

**错误现象**: 用户打开两个标签页同时答题，两边的进度会互相覆盖。

**复现步骤**:
1. 打开两个浏览器标签页，都进入同一份测评
2. 标签页 A 答到第 10 题，保存
3. 标签页 B 答到第 5 题，保存
4. 刷新标签页 A — 进度变成了第 5 题（被 B 覆盖了）

**影响组件**:
- [assessment_service.py](file:///D:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/assessment_service.py#L180-L221) save_progress 方法

**问题级别**: 严重 — 数据丢失风险

#### 根因分析

`save_progress` 方法直接覆盖写入 `current_question` 和 `answers`，没有：
1. **乐观锁** — 检查版本号或最后更新时间
2. **进度回退检测** — 如果新进度比旧进度还靠前，应该拒绝或合并
3. **答案合并策略** — 两个标签页答了不同的题目，应该合并而非覆盖

#### 修复方案

**方案选择**: 乐观锁 + 进度回退检测 + 答案合并

**实施步骤**:

1. **在 CareerAssessment 模型中增加版本号**:

```python
# models/career.py

class CareerAssessment(Base):
    # ... 现有字段 ...
    
    version = Column(Integer, default=0, nullable=False)
    """乐观锁版本号"""
```

2. **修改 save_progress 增加并发控制**:

```python
@staticmethod
async def save_progress(
    db: AsyncSession,
    user_id: int,
    assessment_id: int,
    current_question: int,
    answers: dict,
    client_version: int | None = None,
) -> SaveProgressResponse:
    assessment = await AssessmentService._get_assessment_with_ownership(
        db, user_id, assessment_id
    )
    
    if assessment.status != "in_progress":
        raise param_invalid("assessment_id", "测评已完成，无法保存进度")
    
    # 乐观锁检查
    if client_version is not None and assessment.version != client_version:
        raise param_invalid(
            "version",
            f"版本冲突：客户端版本 {client_version}，服务端版本 {assessment.version}。"
            "请刷新页面获取最新进度。"
        )
    
    # 答案合并（而不是覆盖）
    merged_answers = dict(assessment.answers or {})
    if answers:
        merged_answers.update(answers)
    
    # 进度只能前进，不能后退
    new_question = max(current_question, assessment.current_question or 0)
    
    assessment.current_question = new_question
    assessment.answers = merged_answers
    assessment.version = (assessment.version or 0) + 1
    
    await db.flush()
    
    return SaveProgressResponse(
        assessment_id=assessment.id,
        current_question=assessment.current_question,
        saved=True,
        version=assessment.version,  # 返回新版本号
    )
```

3. **前端适配**:
   - 保存进度时带上当前版本号
   - 收到版本冲突错误时，拉取最新进度并提示用户
   - 展示"检测到另一设备正在答题"的提示

#### 验证步骤

```python
async def test_save_progress_concurrent():
    """并发保存进度测试"""
    # 创建测评
    result = await AssessmentService.start_assessment(db, user_id=1, assessment_type="holland")
    
    # 模拟两个并发保存
    # 第一个保存（第 5 题）
    r1 = await AssessmentService.save_progress(
        db, user_id=1, assessment_id=result.assessment_id,
        current_question=5, answers={"1": 5, "2": 4},
        client_version=0,
    )
    assert r1.version == 1
    
    # 第二个保存（第 3 题，但版本号还是 0，应该冲突）
    with pytest.raises(AppException) as exc:
        await AssessmentService.save_progress(
            db, user_id=1, assessment_id=result.assessment_id,
            current_question=3, answers={"3": 3},
            client_version=0,  # 版本号过期
        )
    assert "版本冲突" in str(exc.value)
```

#### 预防措施

1. 所有有状态的用户操作都要考虑并发场景
2. 设计 API 时，对于更新操作，考虑是否需要版本号/ETag
3. 测试用例中必须包含并发场景

---

### 3.4 P1-04: 测评计分缺少标准样题验证

#### 问题描述

**错误现象**: 霍兰德和 MBTI 的计分逻辑正确性完全依赖人工审查，没有自动化的标准样题验证。

**影响范围**:
- 霍兰德 60 题计分
- MBTI 93 题计分
- 类型代码生成逻辑

**风险**: 如果计分逻辑有 bug（如某维度算错了、题目分配错了维度），用户拿到的结果就是错的，但系统不会报错。

#### 根因分析

缺少**黄金数据集**（Golden Dataset）验证：
1. 没有标准样题的预期得分
2. 没有已知类型的验证用例
3. 没有边界情况测试（全最高分、全最低分、平局等）

#### 修复方案

**实施步骤**:

1. **霍兰德计分验证用例**:

```python
# tests/unit/test_career_scoring.py

class TestHollandScoring:
    def test_all_max_scores(self):
        """所有题目都答最高分（5分），各维度应该是 10*5=50 分"""
        answers = {str(i): 5 for i in range(1, 61)}
        scores = calculate_holland_scores(answers)
        assert scores["realistic"] == 50
        assert scores["investigative"] == 50
        assert scores["artistic"] == 50
        assert scores["social"] == 50
        assert scores["enterprising"] == 50
        assert scores["conventional"] == 50
    
    def test_all_min_scores(self):
        """所有题目都答最低分（1分），各维度应该是 10*1=10 分"""
        answers = {str(i): 1 for i in range(1, 61)}
        scores = calculate_holland_scores(answers)
        assert all(v == 10 for v in scores.values())
    
    def test_type_code_order(self):
        """验证类型代码按得分从高到低排列"""
        # 构造已知得分顺序的答案
        answers = {}
        # R 维度全 5 分，I 全 4 分，A 全 3 分，以此类推
        dim_scores = {"R": 5, "I": 4, "A": 3, "S": 2, "E": 1, "C": 1}
        for q in HOLLAND_QUESTIONS:
            answers[str(q["id"])] = dim_scores[q["dimension"]]
        
        scores = calculate_holland_scores(answers)
        type_code = get_holland_type_code(scores)
        assert type_code == "RIAS"  # R 最高，然后 I, A, S/E/C 并列
    
    def test_tie_breaker(self):
        """得分相同时的处理"""
        # 构造 R 和 I 得分相同的情况
        answers = {str(i): 3 for i in range(1, 61)}  # 全 3 分
        scores = calculate_holland_scores(answers)
        type_code = get_holland_type_code(scores)
        # 全相同的情况下，应该按维度定义顺序取前 3
        assert len(type_code) == 3
```

2. **MBTI 计分验证用例**:

```python
    def test_mbti_all_a(self):
        """全选 A 的类型代码"""
        answers = {str(q["id"]): "A" for q in MBTI_QUESTIONS}
        scores = calculate_mbti_scores(answers)
        type_code = get_mbti_type_code(scores)
        # 需要验证：全 A 对应的类型是什么
        # 这取决于题目的方向设置，需要根据实际题目数据确定
    
    def test_mbti_known_type(self):
        """已知类型的样题验证"""
        # 构造一个明确的 INTJ 答案模式
        # （需要根据实际题目方向来构造）
        pass
```

3. **题目-维度映射完整性测试**:

```python
    def test_holland_question_distribution(self):
        """验证霍兰德题目分布：6 个维度各 10 题"""
        dim_counts = Counter(q["dimension"] for q in HOLLAND_QUESTIONS)
        assert len(HOLLAND_QUESTIONS) == 60
        assert all(dim_counts[d] == 10 for d in ["R", "I", "A", "S", "E", "C"])
    
    def test_mbti_question_distribution(self):
        """验证 MBTI 题目分布：4 个维度"""
        dims = set(q.get("dimension") for q in MBTI_QUESTIONS)
        assert len(MBTI_QUESTIONS) == 93
        # 4 个维度都要有题
        assert dims == {"EI", "SN", "TF", "JP"}
```

#### 验证步骤

```bash
cd apps/api
python -m pytest tests/unit/test_career_scoring.py -v
# 预期: 所有测试通过
```

#### 预防措施

1. 所有算法类功能上线前必须有"已知输入 → 预期输出"的黄金测试
2. 代码审查时检查：测试用例是否覆盖了边界情况
3. 计分逻辑的修改必须同步更新验证用例

---

## 4. 一般级问题修复方案

### 4.1 P2-01: 多栏 PDF 文本提取乱序

#### 问题描述

**现象**: 两栏布局的简历（非常常见），PyPDF2 提取的文本顺序混乱，左右栏内容交错。

**影响**: 教育背景、技能、项目经历等关键信息提取失败或错误。

**宪法关联**: S-01 — "PDF 文本提取准确率 ≥ 90%"

#### 根因分析

PyPDF2 的 `extract_text()` 方法按 PDF 内容流的顺序提取文本，而两栏布局的 PDF 中，内容流的顺序可能是：
- 左栏第 1 行 → 右栏第 1 行 → 左栏第 2 行 → 右栏第 2 行 ...

这导致提取出的文本左右栏交错，无法正常阅读。

#### 修复方案

**方案选择**: 增加布局检测 + 按列排序的文本提取策略（短期改进）

**实施步骤**:

1. **检测两栏布局**:
   - 分析每页中 text fragments 的 x 坐标
   - 如果文本明显分为左右两组 x 坐标，判定为两栏布局

2. **按列重排文本**:
   - 左栏所有行按 y 坐标排序
   - 右栏所有行按 y 坐标排序
   - 先输出左栏全部，再输出右栏全部

3. **实现方式**:
   - 由于 PyPDF2 提供的位置信息有限，可以考虑换用 `pdfplumber`（开源免费）
   - pdfplumber 提供更精确的单词级位置信息
   - 但引入新库需要遵循宪法 A-01 决策流程

**短期方案（不引入新依赖）**:

```python
# pdf_parser.py 中增加启发式重排

def _heuristic_reorder(text: str) -> str:
    """启发式文本重排（尝试修复两栏布局）
    
    基于简单规则：如果一行很短且下一行也短，可能是两栏交错
    这是一个粗糙的启发式，仅作为改进方向
    """
    # 注意：纯文本层面很难准确判断两栏布局
    # 更好的方案是使用 pdfplumber 等提供位置信息的库
    return text  # 暂不启用，避免引入更多错误
```

**推荐中期方案**: 引入 `pdfplumber` 替代 PyPDF2

- **优点**: 提供单词级位置信息，可准确处理两栏/多栏布局
- **缺点**: 新增依赖，需要决策流程
- **预期**: 文本提取准确率从约 70% 提升到 90%+

#### 验证步骤

准备 5 份两栏布局的简历 PDF，人工标注期望文本顺序，对比提取结果。

#### 预防措施

1. 文本提取类功能需要在真实数据集上验证，不能只测标准样本
2. 准确率指标必须明确样本来源和评判标准
3. 选择 PDF 解析库时，优先考虑布局处理能力

---

### 4.2 P2-02: 技能词典缺少同义词映射

#### 问题描述

**现象**: 简历中写的是 "JS"，技能词典里只有 "JavaScript"，导致匹配失败。

**常见同义词/缩写**:
- JS / JavaScript
- TS / TypeScript
- PG / PostgreSQL / Postgres
- 前端 / FE / Front-end
- 后端 / BE / Back-end
- Vue / Vue.js / VueJS
- React / React.js / ReactJS
- Node / Node.js / NodeJS

#### 修复方案

**实施步骤**:

1. **在 skill_dictionary.py 中增加同义词映射**:

```python
# 同义词/缩写映射
# key: 可能出现的写法（小写）, value: 标准名称
SYNONYM_MAP = {
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "pg": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "vue": "Vue.js",
    "vue.js": "Vue.js",
    "vuejs": "Vue.js",
    "react": "React",
    "react.js": "React",
    "reactjs": "React",
    "node": "Node.js",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "fe": "前端",
    "frontend": "前端",
    "front-end": "前端",
    "be": "后端",
    "backend": "后端",
    "back-end": "后端",
}

def normalize_skill_name(name: str) -> str:
    """标准化技能名称
    
    将各种写法统一为标准名称
    """
    normalized = name.strip().lower()
    return SYNONYM_MAP.get(normalized, name)
```

2. **修改 SkillsExtractor 使用标准化匹配**:

```python
def _keyword_in_text(self, text_lower: str, keyword: str) -> bool:
    # 先检查原始关键词
    if keyword.lower() in text_lower:
        return True
    # 检查同义词
    for syn, std_name in SYNONYM_MAP.items():
        if std_name == keyword and syn in text_lower:
            return True
    return False
```

#### 验证步骤

```python
def test_skill_synonym_matching():
    """测试同义词匹配"""
    extractor = SkillsExtractor()
    
    # JS 应该能匹配到 JavaScript
    result = extractor.extract("熟练使用 JS 和 React 开发")
    assert "JavaScript" in result
    assert "React" in result
    
    # PG 应该能匹配到 PostgreSQL
    result = extractor.extract("数据库使用 PG")
    assert "PostgreSQL" in result
```

#### 预防措施

1. 词典类数据维护时，主动收集常见同义词和缩写
2. 每次更新词典都要有对应的测试用例
3. 用户反馈匹配不准确时，补充同义词

---

### 4.3 P2-03: 扫描件 PDF 降级方案简陋

#### 问题描述

**现象**: 用户上传扫描件 PDF，系统返回"解析失败"，然后就没有然后了。

**用户体验问题**:
1. 用户不知道为什么失败（什么是"无文本层"？）
2. 用户不知道接下来该怎么办
3. 三个空文本框从零开始填，门槛太高

#### 修复方案

**方案选择**: 结构化引导表单 + 逐步填写

**实施步骤**:

1. **前端优化 — 友好的失败提示**:
   - 用通俗语言解释："这份简历看起来是图片格式（扫描件/照片），无法自动提取文字"
   - 提供两个选项：
     - "手动填写简历" → 进入结构化表单
     - "重新上传" → 选择其他文件

2. **结构化表单替代多行文本框**:
   - 教育背景：学校（输入框）+ 学历（下拉）+ 专业（输入框）+ 时间（日期选择）
   - 技能：标签式输入，支持自动补全
   - 项目经历：可添加多个项目，每个项目有名称/时间/描述

3. **渐进式引导**:
   - 第一步：教育背景（必填）
   - 第二步：技能标签（必填）
   - 第三步：项目经历（可选）
   - 每完成一步都有进度提示

#### 验证步骤

1. 上传扫描件 PDF，确认提示友好且有明确下一步
2. 走完结构化表单，确认数据能正确保存
3. 对比：结构化表单填写时间 vs 三个文本框填写时间

#### 预防措施

1. 设计降级方案时，要考虑用户的认知成本
2. "失败"不是终点，要给用户提供替代路径
3. 用用户能听懂的语言，而不是技术术语

---

### 4.4 P2-04: 前端 lint 有 3 个 unused vars 警告

#### 问题描述

**lint 输出**:
```
3 problems (0 errors, 3 warnings)

1. e2e/showcase-screenshot.spec.ts:1:16 - 'expect' is defined but never used
2. tests/components/session-list.test.tsx:6:32 - 'SessionFilter' is defined but never used
3. tests/utils/resume-suggestions.test.ts:343:30 - 'idx' is defined but never used
```

#### 修复方案

| 文件 | 问题 | 修复方式 |
|------|------|----------|
| `e2e/showcase-screenshot.spec.ts` | `expect` 未使用 | 删除未使用的 import，或添加 `_` 前缀 |
| `tests/components/session-list.test.tsx` | `SessionFilter` 未使用 | 删除未使用的 import |
| `tests/utils/resume-suggestions.test.ts` | `idx` 参数未使用 | 改为 `_idx` 或使用下划线 |

#### 验证步骤

```bash
cd apps/web
pnpm lint
# 预期: 0 problems (0 errors, 0 warnings)
```

#### 预防措施

1. 将未使用变量升级为 error 级别（而非 warning）
2. CI 中 lint 有 warning 也视为失败
3. pre-commit hook 自动修复简单的 lint 问题

---

## 5. 优化级问题改进建议

### 5.1 P3-01: 后端测试工程化

#### 现状

- 测试文件散落在根目录，命名不统一
- 没有 pytest 配置，无法跑覆盖率
- 没有 conftest.py，fixture 管理混乱

#### 建议方案

```
apps/api/tests/
├── conftest.py              # 全局 fixtures（数据库会话、测试用户等）
├── unit/                    # 单元测试
│   ├── test_resume_parser.py
│   ├── test_career_scoring.py
│   ├── test_security.py
│   └── test_text_processor.py
├── integration/             # 集成测试（API 级别）
│   ├── test_auth_api.py
│   ├── test_resume_api.py
│   └── test_interview_api.py
└── conftest.py
```

### 5.2 P3-02: Task 14 与 Task 15 功能联动

#### 现状

- 简历解析和职业测评是两个独立功能
- 解析的技能数据没有用于测评
- 测评结果没有反哺简历建议

#### 建议联动方案

1. **简历 → 测评**:
   - 解析出的技能栈 → 推荐相关的岗位方向
   - 教育背景 → 推荐匹配的职业类型

2. **测评 → 简历**:
   - 霍兰德类型 → 建议在简历中突出哪些特质
   - MBTI 类型 → 建议面试时的沟通策略

3. **综合画像**:
   - 简历（硬技能）+ 测评（软特质）= 完整职业画像
   - 基于综合画像推荐岗位和学习路径

### 5.3 P3-03: 测评题目数据管理

#### 现状

- 题目硬编码在 Python 文件中
- 修改题目需要改代码
- 没有版本管理

#### 建议方案

短期：保持 Python 文件，但结构化管理
- 每个测评类型一个独立文件
- 增加元数据（版本、创建日期、来源说明）

中期：迁移到 JSON/YAML 数据文件
- 非工程师也能修改
- 有版本控制
- 可以热加载（不需要重启服务）

长期：存入数据库
- 支持后台管理
- 支持多套量表
- 支持题目权重调整

---

## 6. 修复实施路线图

### 6.1 第一阶段：阻断修复（2 小时）

| 任务 | 预估时间 | 依赖 |
|------|---------|------|
| P0-01: InterviewResult 测试修复 | 0.5h | - |
| P0-02: pytest 框架搭建 + 测试迁移 | 1.5h | - |

**交付标准**: 前端 121 测试全部通过，后端 pytest 可正常运行

### 6.2 第二阶段：严重问题修复（1 天）

| 任务 | 预估时间 | 依赖 |
|------|---------|------|
| P1-01: 简历解析异步化 | 0.5h | P0-02 |
| P1-02: MBTI 一致性检验 | 2h | P0-02 |
| P1-03: 测评进度并发控制 | 2h | P0-02 |
| P1-04: 计分逻辑验证用例 | 2h | P0-02 |

**交付标准**: 4 个 P1 问题全部修复，有对应测试用例

### 6.3 第三阶段：一般问题修复（1 天）

| 任务 | 预估时间 | 依赖 |
|------|---------|------|
| P2-01: 两栏 PDF 改进 | 2h | P1-01 |
| P2-02: 技能同义词映射 | 1h | P0-02 |
| P2-03: 扫描件降级优化 | 3h | P2-02 |
| P2-04: lint 警告清理 | 0.5h | - |

**交付标准**: 4 个 P2 问题全部修复

### 6.4 第四阶段：优化改进（后续迭代）

| 任务 | 优先级 | 预估时间 |
|------|--------|---------|
| P3-01: 后端测试工程化 | 中 | 1 天 |
| P3-02: 功能联动设计 | 高 | 2 天（设计）+ 3 天（开发）|
| P3-03: 题目数据管理 | 低 | 1 天 |

---

## 7. 验证与回归测试方案

### 7.1 验证检查清单

| 类别 | 检查项 | 通过标准 |
|------|--------|---------|
| 构建 | 前端 build | `pnpm build` 零 error |
| 构建 | 后端 lint | `ruff check .` 零 error |
| 测试 | 前端单元测试 | `npx vitest run` 全部通过 |
| 测试 | 后端单元测试 | `pytest tests/unit` 全部通过 |
| 测试 | 测试覆盖率 | 前端 ≥ 80%，后端 ≥ 80% |
| 契约 | openapi 校验 | `@redocly/cli lint` 零 error |
| 性能 | 并发解析 | 10 并发不阻塞事件循环 |
| 安全 | 敏感数据日志 | 日志中无简历内容、密码、Token |

### 7.2 回归测试范围

每次修复后必须运行：
1. 受影响模块的所有单元测试
2. 相关的 E2E 测试
3. lint 检查
4. build 检查

### 7.3 验收标准

- **阻断级**: 0 个
- **严重级**: 0 个
- **一般级**: ≤ 2 个（且有明确修复计划）
- **优化级**: 不限（纳入 backlog）

---

**文档结束**

> 本修复方案文档基于 2026-06-30 的代码状态生成，实施前请确认代码基线。
