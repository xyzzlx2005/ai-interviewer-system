# Task 17 问题修复方案手册

> **文档版本**：v1.0
> **创建日期**：2026-06-30
> **适用范围**：Task 17（简历优化与求职材料生成系统）
> **严重等级分布**：P0 × 4 | P1 × 3 | P2 × 4
> **预计修复工作量**：约 3-4 小时

---

## 目录

- [P0-01：降级模板 optimized_content 等于原文](#p0-01降级模板-optimized_content-等于原文)
- [P0-02：improvements 中 original_text 是硬编码假数据](#p0-02improvements-中-original_text-是硬编码假数据)
- [P0-03：求职信模板未注入用户简历数据](#p0-03求职信模板未注入用户简历数据)
- [P0-04：自我介绍模板未注入用户简历数据](#p0-04自我介绍模板未注入用户简历数据)
- [P1-01：optimize_type 过滤逻辑无效](#p1-01optimize_type-过滤逻辑无效)
- [P1-02：自我介绍缺少历史记录功能](#p1-02自我介绍缺少历史记录功能)
- [P1-03：缺少 SelfIntroRecord 数据模型](#p1-03缺少-selfintros-数据模型)
- [P2-01：应用优化结果无二次确认](#p2-01应用优化结果无二次确认)
- [P2-02：自实现 diff 算法缺少验证](#p2-02自实现-diff-算法缺少验证)
- [P2-03：AI 生成类接口缺少限流保护](#p2-03ai-生成类接口缺少限流保护)
- [P2-04：前端缺少简历页到优化页的入口](#p2-04前端缺少简历页到优化页的入口)

---

## P0-01：降级模板 optimized_content 等于原文

### 1. 问题描述

**现象**：降级模板优化返回的 `optimized_content` 与用户原始简历内容完全一致，没有任何修改。

**复现步骤**：
1. 用户录入一份简历
2. 点击"开始智能优化"
3. 由于 AI 未接入，走降级模板路径
4. 查看优化结果，发现 `optimized_content` 中的 4 个字段与原文完全相同
5. 点击"应用到简历"后，简历内容毫无变化

**影响范围**：核心功能失效，用户感知为"系统在骗人"

### 2. 根因分析

**技术原因**：
- `_template_optimize` 方法中，`optimized_content` 直接赋值为 `resume.education`、`resume.skills` 等原值
- 降级策略的设计目标是"提供建议"而非"直接修改原文"，但输出结构与 AI 优化不一致
- 前端 diff 对比组件依赖 `optimized_content` 做字段级对比，原文返回导致 diff 结果为 0 处差异

**设计缺陷**：
- 降级模板的定位模糊：是"给出改进建议"还是"生成优化后的版本"？
- openapi 契约定义了 `optimized_content` 字段，语义上应该是"优化后的内容"，而非"原文拷贝"

### 3. 修复方案

**修复思路**：降级模板必须对原文进行**真实的改写操作**，即使是规则驱动的简单改写，也要产生可感知的变化。

**实施步骤**：

#### Step 1：新增规则改写工具函数

在 `resume_optimize_service.py` 中新增 4 个规则改写函数：

```python
@staticmethod
def _rule_rewrite_education(original: str) -> str:
    """规则改写教育经历：补充 GPA、核心课程等建议占位"""
    if not original or len(original.strip()) == 0:
        return original
    # 在末尾添加量化建议引导
    suffix = "\n\n【建议补充】\n· GPA（如 3.8/4.0，专业前 10%）\n· 核心课程（数据结构、算法、操作系统等）\n· 学术成果/奖学金"
    return original + suffix

@staticmethod
def _rule_rewrite_skills(original: str, position_type: str) -> str:
    """规则改写技能清单：按熟练度分层、补充关键词"""
    if not original or len(original.strip()) == 0:
        return original
    # 按类型分层重构
    lines = [line.strip() for line in original.split("\n") if line.strip()]
    joined = "、".join(lines)
    
    category_suggestions = {
        "frontend": "前端框架 | 工程化 | 性能优化 | 浏览器原理",
        "backend": "后端框架 | 数据库 | 缓存 | 分布式系统",
        "product": "产品方法论 | 数据分析 | 用户研究 | 项目管理",
        "default": "专业技能 | 工具使用 | 软技能"
    }
    cat = category_suggestions.get(position_type, category_suggestions["default"])
    
    return f"【核心技能】{joined}\n\n【能力方向】{cat}\n\n【建议补充】可按熟练度（精通/熟练/了解）分层展示"

@staticmethod
def _rule_rewrite_project_exp(original: str) -> str:
    """规则改写项目经验：注入 STAR 结构引导、量化模板"""
    if not original or len(original.strip()) == 0:
        return original
    
    # 提取第一句作为项目背景
    lines = [line.strip() for line in original.split("\n") if line.strip()]
    first_line = lines[0] if lines else "项目描述"
    
    return (
        f"【项目背景】{first_line}\n\n"
        f"【我的职责】\n· 负责核心模块的设计与开发\n· 参与技术方案评审和代码审查\n· 推动功能迭代和性能优化\n\n"
        f"【主要成果】\n· 通过 XX 优化，将系统性能提升 30%+（建议补充具体数据）\n"
        f"· 主导 XX 功能从 0 到 1 落地，服务 X 万用户（建议补充具体数据）\n"
        f"· 代码覆盖率从 XX% 提升至 XX%（建议补充具体数据）\n\n"
        f"【原始内容参考】\n{original}"
    )

@staticmethod
def _rule_rewrite_awards(original: str) -> str:
    """规则改写奖项荣誉：补充级别和含金量说明"""
    if not original or len(original.strip()) == 0:
        return original
    return original + "\n\n【建议补充】标注奖项级别（国家级/省级/校级）、获奖比例（如前 5%）"
```

#### Step 2：修改 `_template_optimize` 调用改写函数

```python
# 构建优化内容（规则改写后的版本）
optimized_content = {
    "education": ResumeOptimizeService._rule_rewrite_education(resume.education or ""),
    "skills": ResumeOptimizeService._rule_rewrite_skills(resume.skills or "", position_type),
    "project_exp": ResumeOptimizeService._rule_rewrite_project_exp(resume.project_exp or ""),
    "awards": ResumeOptimizeService._rule_rewrite_awards(resume.awards or ""),
}
```

#### Step 3：按 optimize_type 过滤优化字段

```python
# 根据优化类型过滤
if optimize_type == "skills":
    optimized_content = {
        "education": resume.education or "",
        "skills": optimized_content["skills"],
        "project_exp": resume.project_exp or "",
        "awards": resume.awards or "",
    }
elif optimize_type == "projects":
    optimized_content = {
        "education": resume.education or "",
        "skills": resume.skills or "",
        "project_exp": optimized_content["project_exp"],
        "awards": resume.awards or "",
    }
# full 类型保持全部优化
```

### 4. 验证步骤

1. **单元测试验证**：
   - 输入空字符串 → 返回空字符串（不崩溃）
   - 输入正常文本 → 返回内容长度 > 原文长度
   - 输入前端岗位 → skills 中包含"前端框架"等关键词

2. **接口测试验证**：
   - 调用 `POST /api/resume/optimize`（降级模式）
   - 检查 `optimized_content` 与原文的 diff：至少 3 处差异
   - 检查优化后的内容包含"【项目背景】"、"【主要成果】"等结构化标签

3. **集成测试验证**：
   - 前端点击"应用到简历"后，简历内容确实发生变化
   - diff 组件能正确展示修改痕迹

### 5. 预防措施

- **降级策略验收标准**：降级方案必须满足"用户能感知到价值"，不能以"有字符串返回"为标准
- **diff 自测**：每个降级模板上线前，必须用真实简历数据跑一遍 diff，确认差异率 > 10%
- **契约对齐**：`optimized_content` 的语义是"优化后的内容"，降级方案也必须遵守这个语义

---

## P0-02：improvements 中 original_text 是硬编码假数据

### 1. 问题描述

**现象**：降级模板返回的 `improvements` 数组中，`original_text` 字段是硬编码的"当前技能描述"、"项目描述"等固定字符串，而非用户简历中的真实原文片段。

**复现步骤**：
1. 用户录入简历（技能栏写着"React、Vue、TypeScript"）
2. 发起简历优化，走降级模板
3. 查看逐段改进点，发现"原文"显示的是"当前技能描述"这 6 个字
4. 用户意识到这是假数据，信任感崩塌

**影响范围**：用户信任度严重受损，比没有这个功能还糟糕

### 2. 根因分析

**技术原因**：
- 开发时把 improvements 当成"建议列表"来做，没有理解前端 diff 组件需要真实原文才能做对比展示
- `original_text` 字段被当成了"占位符"使用，而非"被修改的原文片段"

**设计缺陷**：
- 后端开发时没有与前端对齐 improvements 的数据结构语义
- 缺少"improvements 必须基于真实原文"的明确验收标准

### 3. 修复方案

**修复思路**：从用户简历的真实文本中提取片段作为 `original_text`，然后生成对应的改写版本作为 `optimized_text`。

**实施步骤**：

#### Step 1：新增真实片段提取函数

```python
@staticmethod
def _extract_skill_fragments(skills_text: str) -> list[str]:
    """从技能文本中提取真实片段"""
    if not skills_text:
        return []
    # 按常见分隔符拆分
    fragments = [f.strip() for f in re.split(r'[，,、\n；;]', skills_text) if f.strip()]
    # 取前 3 个作为改进点基础
    return fragments[:3]

@staticmethod
def _extract_project_sentences(project_text: str) -> list[str]:
    """从项目经验中提取真实句子"""
    if not project_text:
        return []
    # 按句号、换行拆分
    sentences = [s.strip() for s in re.split(r'[。\n]', project_text) if len(s.strip()) > 5]
    return sentences[:2]
```

#### Step 2：重构 improvements 生成逻辑

```python
# ===== 技能改进点（基于真实文本） =====
skill_fragments = ResumeOptimizeService._extract_skill_fragments(resume.skills or "")
skill_sugs = SKILL_SUGGESTIONS.get(position_type, SKILL_SUGGESTIONS["default"])

for i, fragment in enumerate(skill_fragments[:2]):
    sug_idx = i % len(skill_sugs)
    improvements.append({
        "section": "skills",
        "original_text": fragment,  # ← 真实原文片段
        "optimized_text": f"{fragment}（{skill_sugs[sug_idx]}）",
        "improvement_type": "keyword",
        "reason": skill_sugs[sug_idx],
    })

# 如果技能文本太短，补充通用建议
if len(skill_fragments) == 0:
    improvements.append({
        "section": "skills",
        "original_text": "（技能内容较少）",
        "optimized_text": skill_sugs[0] + "：补充 8-15 项核心技能",
        "improvement_type": "keyword",
        "reason": "技能清单建议包含编程语言、框架、工具等多个维度",
    })

# ===== 项目改进点（基于真实文本） =====
proj_sentences = ResumeOptimizeService._extract_project_sentences(resume.project_exp or "")

for i, sentence in enumerate(proj_sentences[:2]):
    template_idx = i % len(QUANTIFY_TEMPLATES)
    # 在原句末尾追加量化引导
    improved = sentence.rstrip("。.") + "，通过数据量化成果（如提升 X%、服务 X 万用户）"
    improvements.append({
        "section": "project_exp",
        "original_text": sentence,  # ← 真实原文句子
        "optimized_text": improved,
        "improvement_type": "quantification",
        "reason": QUANTIFY_TEMPLATES[template_idx],
    })

# 如果项目描述太短，补充通用模板建议
if len(proj_sentences) == 0:
    improvements.append({
        "section": "project_exp",
        "original_text": "（项目内容需要补充）",
        "optimized_text": QUANTIFY_TEMPLATES[0],
        "improvement_type": "structure",
        "reason": "建议使用 STAR 法则重构项目描述",
    })
```

#### Step 3：确保 reason 与 optimized_text 有区分度

```python
# reason 用更详细的解释，不和 optimized_text 重复
"reason": f"原句缺少量化数据支撑。{QUANTIFY_TEMPLATES[template_idx]}",
```

### 4. 验证步骤

1. **数据真实性验证**：
   - 输入简历：技能 = "React, Vue, TypeScript, Node.js"
   - 验证：improvements[0].original_text 是 "React" 或 "Vue" 等真实片段，而非硬编码字符串

2. **前端展示验证**：
   - diff 组件能正确展示"原文 → 优化后"的对比
   - 原文是用户写的内容，优化后是在原文基础上的改进版本

3. **边界 case 验证**：
   - 空简历：improvements 数量 ≥ 1，不崩溃
   - 单字简历：improvements 合理生成，不出现空字符串
   - 超长简历：improvements 数量控制在合理范围（建议 4-6 条）

### 5. 预防措施

- **数据语义对齐**：前后端联调时，必须对齐每个字段的语义，特别是"original"、"raw"这类字段
- **假数据红线**：任何展示给用户的数据，绝对不允许硬编码占位符文本
- **前端视角审查**：后端写完 API 后，用前端视角想一遍"用户看到这个数据会是什么感受"

---

## P0-03：求职信模板未注入用户简历数据

### 1. 问题描述

**现象**：降级模式生成的求职信，内容与用户简历完全无关。只有岗位名称是动态的，其余全是通用模板，用户复制后需要手动修改 10+ 处。

**复现步骤**：
1. 用户录入简历（教育：XX大学计算机专业，技能：Python、Django，项目：电商平台）
2. 生成求职信，走降级模板
3. 看到的内容是："我是一名有着扎实专业基础的XX从业者..."
4. 和百度搜出来的模板一模一样，没有任何个人化内容

**影响范围**：功能价值极低，用户宁可自己写也不用这个

### 2. 根因分析

**技术原因**：
- `_template_cover_letter` 方法只接收了 `position_title` 和 `style` 两个参数
- 用户简历数据（`resume` 对象）完全没有传入模板生成函数
- 模板用 f-string 只替换了 `{position}` 一个变量

**设计缺陷**：
- 降级方案的设计目标模糊：是"生成一个能用的模板"还是"生成个性化的求职信"？
- 既然是"AI 求职信生成"的降级，至少应该做到"基于简历信息生成"，而不是"通用模板"

### 3. 修复方案

**修复思路**：从用户简历中提取关键信息，注入到求职信模板中，至少包含：技能关键词、项目亮点、教育背景。

**实施步骤**：

#### Step 1：新增简历信息提取函数

```python
@staticmethod
def _extract_resume_highlights(resume: Resume) -> dict[str, str]:
    """从简历中提取求职信需要的关键信息"""
    # 提取技能关键词（前 3 个）
    skills = resume.skills or ""
    skill_list = [s.strip() for s in re.split(r'[，,、\n；;]', skills) if s.strip()]
    top_skills = skill_list[:3] if len(skill_list) >= 3 else skill_list
    skills_str = "、".join(top_skills) if top_skills else "扎实的专业技能"
    
    # 提取第一个项目名称（如果有的话）
    projects = resume.project_exp or ""
    proj_lines = [line.strip() for line in projects.split("\n") if len(line.strip()) > 3]
    first_project = proj_lines[0][:30] if proj_lines else "核心项目"
    
    # 提取教育背景（学校/专业，前 20 字）
    education = resume.education or ""
    edu_short = education[:30] + ("..." if len(education) > 30 else "") if education else "相关专业背景"
    
    return {
        "skills": skills_str,
        "first_project": first_project,
        "education": edu_short,
    }
```

#### Step 2：重写求职信模板，注入简历数据

```python
@staticmethod
def _template_cover_letter(
    resume: Resume,  # ← 新增 resume 参数
    position_title: str | None,
    style: str,
) -> str:
    position = position_title or "贵司相关岗位"
    highlights = ResumeOptimizeService._extract_resume_highlights(resume)
    
    if style == "passionate":
        return f"""尊敬的招聘负责人：

您好！

我怀着极大的热情向贵公司申请{position}一职。我拥有{highlights['education']}的背景，以及{highlights['skills']}等核心技能，对技术充满热爱，一直关注着贵公司的发展。

在过去的工作中，我积累了丰富的项目经验，其中{highlights['first_project']}等项目让我对这个领域有了深入理解。我善于主动学习新技术，勇于面对挑战，在团队中总能以积极的态度带动氛围，推动项目高效前进。

我相信我的技术能力和工作热情能够为贵公司创造价值。非常期待能有机会加入贵公司，与优秀的团队一起成长！

感谢您抽出宝贵时间阅读我的求职信，期待您的回复！

此致
敬礼！"""

    elif style == "concise":
        return f"""您好：

申请{position}岗位。

核心优势：
- {highlights['skills']}
- {highlights['education']}背景
- {highlights['first_project']}项目经验

期待进一步沟通的机会。

谢谢！"""

    else:  # professional
        return f"""尊敬的招聘负责人：

您好！

我是一名有着{highlights['education']}背景的{position}从业者，在了解到贵公司的招聘信息后，我认为我的工作经历和技能与该岗位高度匹配，特此投递简历。

在专业技能方面，我熟练掌握{highlights['skills']}，具备系统的理论知识和丰富的实践经验，能够独立完成复杂的技术任务。在项目经历中，我曾参与{highlights['first_project']}等重要项目的开发，积累了从需求分析到上线运维的全流程经验。

我具备良好的沟通能力和团队协作精神，能够在跨部门协作中高效推进工作。同时，我注重自我提升，保持持续学习的习惯，紧跟行业技术发展趋势。

我相信自己能够胜任贵公司{position}岗位的工作，为团队贡献价值。期待能有机会与您进一步交流。

感谢您的阅读，期待您的回复！

此致
敬礼！"""
```

#### Step 3：更新调用方，传入 resume 参数

```python
# 在 generate_cover_letter 方法中
content = ResumeOptimizeService._template_cover_letter(
    resume=resume,  # ← 传入 resume 对象
    position_title=position_title,
    style=style,
)
```

### 4. 验证步骤

1. **个性化验证**：
   - 输入简历：技能 = "Python、Django、MySQL"，教育 = "XX大学计算机科学与技术专业"
   - 验证：求职信中出现"Python、Django、MySQL"和"XX大学计算机科学"等个人信息

2. **风格差异验证**：
   - 三种风格（professional/passionate/concise）的求职信内容、长度、语气有明显区别
   - 不会出现"换汤不换药"的情况

3. **边界 case 验证**：
   - 简历全空：求职信不崩溃，使用默认占位（但要明显提示用户补全简历）
   - 简历超长：关键信息被合理截断，求职信整体长度适中

### 5. 预防措施

- **降级功能标准**：降级 ≠ 通用模板。降级方案至少要做到"基于用户数据生成"，否则这个功能不如不做
- **变量覆盖率检查**：模板类功能上线前，检查"动态变量 / 总字数"的比例，低于 5% 视为不合格
- **用户视角测试**：写完模板后，问自己"如果我是用户，我会用这个吗？还是自己写更快？"

---

## P0-04：自我介绍模板未注入用户简历数据

### 1. 问题描述

**现象**：与求职信问题相同，自我介绍模板全是 `[你的名字]`、`[X]年经验`、`[核心技能1]` 这种占位符，完全没有使用用户简历数据。

**复现步骤**：
1. 用户录入完整简历
2. 生成 1 分钟自我介绍
3. 看到的内容是："面试官您好，我叫[你的名字]，有[X]年相关开发经验..."
4. 用户需要手动把所有方括号内容替换掉，比自己写还麻烦

**影响范围**：同 P0-03，功能价值极低

### 2. 根因分析

同 P0-03，模板生成函数没有接收 resume 参数，也没有做任何简历信息提取。

### 3. 修复方案

**修复思路**：同求职信，从简历中提取关键信息注入模板。

**实施步骤**：

#### Step 1：扩展简历信息提取（已有函数复用 + 补充）

```python
@staticmethod
def _extract_resume_highlights(resume: Resume) -> dict[str, str]:
    # ... （已有代码，补充以下内容）
    
    # 估算工作年限（从项目经历长度推测，或默认"相关"）
    proj_len = len(resume.project_exp or "")
    if proj_len > 500:
        exp_years = "3年以上"
    elif proj_len > 200:
        exp_years = "1-3年"
    else:
        exp_years = "相关"
    
    return {
        "skills": skills_str,
        "first_project": first_project,
        "education": edu_short,
        "exp_years": exp_years,  # ← 新增
    }
```

#### Step 2：重写自我介绍模板

```python
@staticmethod
def _template_self_intro(
    resume: Resume,  # ← 新增 resume 参数
    position_title: str | None,
    duration: str,
) -> str:
    position = position_title or "相关"
    highlights = ResumeOptimizeService._extract_resume_highlights(resume)
    
    if duration == "1min":
        return f"""面试官您好，我有{highlights['exp_years']}{position}经验。

我主要擅长{highlights['skills']}，在之前的工作中负责过{highlights['first_project']}等项目，积累了扎实的实战经验。

我对贵公司的这个岗位非常感兴趣，希望能有机会加入团队，谢谢！"""

    elif duration == "3min":
        return f"""面试官您好，我拥有{highlights['education']}背景，有{highlights['exp_years']}{position}经验。

首先介绍一下我的专业技能。我精通{highlights['skills']}，具备扎实的基本功和良好的工程素养，在项目中注重代码质量和可维护性。

然后说说我的项目经历。在上一份工作中，我主要负责{highlights['first_project']}相关的开发工作。在这个项目中，我承担了核心模块的设计与实现，通过优化和重构，提升了系统的整体性能和稳定性。除此之外，我还参与过多个不同类型的项目，积累了丰富的实战经验和问题解决能力。

最后说说我的个人特点。我热爱技术，平时会主动关注行业动态和新技术，保持持续学习的习惯。我也很看重团队协作，善于沟通，能够在团队中发挥积极作用。

我对贵公司的这个岗位非常感兴趣，相信我的经验和能力能够匹配岗位需求。非常期待能有机会加入贵公司，谢谢！"""

    else:  # 2min
        return f"""面试官您好，我有{highlights['exp_years']}{position}经验。

在技术方面，我精通{highlights['skills']}，具备扎实的基本功和良好的工程素养，能够独立完成复杂的功能开发。

项目经历方面，我在上一家公司主要负责{highlights['first_project']}的开发工作。在项目中，我负责核心模块的设计与实现，通过技术优化提升了系统性能和用户体验。此外，我还参与过多个项目的迭代，积累了丰富的实战经验。

我个人比较注重代码质量和团队协作，平时也会主动学习新技术，保持技术敏感度。

我对贵公司的这个岗位很感兴趣，觉得和我的经验匹配度很高，期待能有机会加入团队，谢谢！"""
```

#### Step 3：更新调用方

```python
content = ResumeOptimizeService._template_self_intro(
    resume=resume,
    position_title=position_title,
    duration=duration,
)
```

### 4. 验证步骤

同 P0-03 的验证方法，重点检查：
- 自我介绍中是否包含用户真实的技能关键词
- 项目名称是否来自用户简历
- 教育背景是否正确提取
- 三种时长的内容长度和详略程度有明显差异

### 5. 预防措施

同 P0-03，模板类功能必须有"个性化程度"的量化标准。

---

## P1-01：optimize_type 过滤逻辑无效

### 1. 问题描述

**现象**：`optimize_type` 参数有三个选项（full/skills/projects），但后端的降级模板对这三个选项的处理完全一样，返回内容没有区别。

**复现步骤**：
1. 选择"仅技能"优化，发起请求
2. 选择"仅项目"优化，发起请求
3. 对比两次返回结果，`optimized_content` 完全相同
4. improvements 也完全相同

**影响范围**：参数语义失效，用户选择不同类型得到相同结果

### 2. 根因分析

**技术原因**：
- `_template_optimize` 中的过滤逻辑是：`if optimize_type == "skills"` 时，把 `optimized_content` 重新赋值了一遍，但赋值内容和原来一模一样
- 相当于写了 `a = 1; if condition: a = 1`，等于什么都没做

**设计缺陷**：
- `optimize_type` 的语义没有明确：是"只优化指定字段"还是"只展示指定字段的改进点"？
- 三种类型的差异应该体现在哪里？（optimized_content？improvements？还是两者都有？）

### 3. 修复方案

**修复思路**：明确定义 `optimize_type` 的语义 = "优化范围"，即：
- `full`：优化所有字段，返回所有改进点
- `skills`：只优化技能字段，improvements 只包含 skills 相关
- `projects`：只优化项目经验字段，improvements 只包含 project_exp 相关

**实施步骤**：

```python
# 根据优化类型过滤 improvements
if optimize_type == "skills":
    improvements = [imp for imp in improvements if imp["section"] == "skills"]
elif optimize_type == "projects":
    improvements = [imp for imp in improvements if imp["section"] == "project_exp"]
# full 类型保留全部

# 根据优化类型过滤 optimized_content（非优化字段保持原值）
if optimize_type == "skills":
    optimized_content = {
        "education": resume.education or "",
        "skills": optimized_content["skills"],
        "project_exp": resume.project_exp or "",
        "awards": resume.awards or "",
    }
elif optimize_type == "projects":
    optimized_content = {
        "education": resume.education or "",
        "skills": resume.skills or "",
        "project_exp": optimized_content["project_exp"],
        "awards": resume.awards or "",
    }
```

### 4. 验证步骤

| optimize_type | 验证点 |
|--------------|--------|
| full | optimized_content 4 个字段都有优化痕迹；improvements 包含多种 section |
| skills | optimized_content 中只有 skills 变化，其他字段 = 原文；improvements 全是 skills 类型 |
| projects | optimized_content 中只有 project_exp 变化，其他字段 = 原文；improvements 全是 project_exp 类型 |

### 5. 预防措施

- **枚举参数必有测试**：每个枚举类型的参数，必须写测试验证每种值的行为差异
- **不要写"死代码"**：if 分支里的逻辑必须和分支外有差异，否则就是迷惑人的死代码
- **参数语义文档化**：openapi 中每个枚举参数，都要写清楚每种值的行为差异

---

## P1-02：自我介绍缺少历史记录功能

### 1. 问题描述

**现象**：求职信生成后会保存历史记录，自我介绍生成后不保存，刷新页面就没了。三大功能（优化、求职信、自我介绍）的体验不一致。

**复现步骤**：
1. 生成一封求职信 → 历史记录里能看到
2. 生成一份自我介绍 → 历史记录里找不到
3. 用户关闭页面再回来 → 之前生成的自我介绍没了

**影响范围**：功能不一致，数据丢失风险

### 2. 根因分析

**技术原因**：
- `generate_self_intro` 方法中只有 `return {content, is_ai_generated}`，没有 `db.add(record)` 的逻辑
- 前端也没有对应的历史记录页面和 API 调用

**设计缺陷**：
- 设计阶段没有明确"哪些功能需要历史记录"
- 求职信做了历史，自我介绍没做，属于遗漏
- 数据模型层面也缺少 `SelfIntroRecord` 表（见 P1-03）

### 3. 修复方案

**修复思路**：补齐自我介绍的历史记录功能，与求职信保持一致。

**实施步骤**：

#### Step 1：新增 SelfIntroRecord 数据模型（详见 P1-03）

#### Step 2：修改 generate_self_intro 保存记录

```python
# 保存记录（和求职信保持一致的模式）
record = SelfIntroRecord(
    user_id=user_id,
    position_id=position_id,
    content=content,
    duration=duration,
    is_ai_generated=is_ai_generated,
)
db.add(record)
await db.flush()
await db.refresh(record)

logger.info(
    f"自我介绍生成完成: record_id={record.id}, "
    f"user_id={user_id}, is_ai={is_ai_generated}"
)

return {
    "record_id": record.id,  # ← 新增 record_id
    "content": content,
    "is_ai_generated": is_ai_generated,
}
```

#### Step 3：新增历史查询接口

在 Router 中添加：
```python
@router.get("/self-intro/history", response_model=SelfIntroHistoryResponse)
async def get_self_intro_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=20),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取自我介绍历史列表"""
    result = await ResumeOptimizeService.get_self_intro_history(
        db=db,
        user_id=current_user.user_id,
        page=page,
        page_size=page_size,
    )
    return SelfIntroHistoryResponse(**result)
```

#### Step 4：前端添加历史记录 Tab（可选，根据优先级决定是否做）

### 4. 验证步骤

1. **数据持久化验证**：生成自我介绍后，查询数据库确认记录已保存
2. **历史列表验证**：调用历史接口，确认能查到刚生成的记录
3. **一致性验证**：求职信和自我介绍的历史记录功能模式一致

### 5. 预防措施

- **功能对称原则**：同一类功能（AIGC 生成类），是否有历史记录、是否有详情页，必须保持一致
- **CRUD 完整性检查**：新增"创建"功能时，自动问自己：需要查询列表吗？需要查询详情吗？需要删除吗？

---

## P1-03：缺少 SelfIntroRecord 数据模型

### 1. 问题描述

**现象**：数据库模型中只有 `ResumeOptimization` 和 `CoverLetterRecord`，没有 `SelfIntroRecord`。三个生成类功能，两个有数据模型一个没有，设计不完整。

**影响范围**：
- 自我介绍无法保存历史记录（直接导致 P1-02）
- 未来想加功能时还得补迁移，增加维护成本

### 2. 根因分析

**设计缺陷**：
- 设计数据模型时，可能把"自我介绍"当成了"轻量功能"，觉得不需要存
- 没有从"三大功能对称"的角度做完整性检查

### 3. 修复方案

**实施步骤**：

#### Step 1：新增 SelfIntroRecord 模型

```python
class SelfIntroRecord(Base):
    """自我介绍稿记录表"""
    __tablename__ = "self_intro_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=True)
    content = Column(Text, nullable=False, comment="自我介绍内容")
    duration = Column(String(10), nullable=False, default="2min", comment="时长类型")
    is_ai_generated = Column(Boolean, default=True, comment="是否 AI 生成")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="self_intro_records")
    position = relationship("Position")
```

#### Step 2：在 User 模型中添加反向关系

```python
self_intro_records = relationship("SelfIntroRecord", back_populates="user", cascade="all, delete-orphan")
```

#### Step 3：新增 Alembic 迁移脚本

```python
def upgrade() -> None:
    op.create_table(
        "self_intro_records",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("position_id", sa.Integer(), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("duration", sa.String(length=10), nullable=False, server_default="2min"),
        sa.Column("is_ai_generated", sa.Boolean(), nullable=True, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["position_id"], ["positions.id"], ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_self_intro_records_user_id"), "self_intro_records", ["user_id"], unique=False)
```

#### Step 4：在 Service 层添加历史查询方法

```python
@staticmethod
async def get_self_intro_history(
    db: AsyncSession,
    user_id: int,
    page: int = 1,
    page_size: int = 10,
) -> dict[str, Any]:
    """获取自我介绍历史列表"""
    count_result = await db.execute(
        select(func.count(SelfIntroRecord.id)).where(
            SelfIntroRecord.user_id == user_id
        )
    )
    total = count_result.scalar() or 0

    offset = (page - 1) * page_size
    result = await db.execute(
        select(SelfIntroRecord, Position.title)
        .outerjoin(Position, SelfIntroRecord.position_id == Position.id)
        .where(SelfIntroRecord.user_id == user_id)
        .order_by(desc(SelfIntroRecord.created_at))
        .offset(offset)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for record, pos_title in rows:
        items.append({
            "id": record.id,
            "position_title": pos_title,
            "duration": record.duration,
            "is_ai_generated": record.is_ai_generated,
            "created_at": record.created_at,
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }
```

#### Step 5：更新 openapi.yaml，添加对应 Schema 和端点

### 4. 验证步骤

1. 执行 `alembic upgrade head`，确认表创建成功
2. 生成一条自我介绍，确认数据库中有记录
3. 查询历史列表，确认分页和排序正确
4. 执行 `alembic downgrade -1`，确认回滚正常

### 5. 预防措施

- **数据模型完整性审查**：每个新功能设计时，检查"是否需要持久化"，不能凭感觉决定
- **对称设计原则**：同类型的 N 个功能，要么都存历史，要么都不存，不能有的存有的不存
- **迁移脚本双向验证**：每个迁移必须能正向 upgrade，也能反向 downgrade

---

## P2-01：应用优化结果无二次确认

### 1. 问题描述

**现象**：用户点击"应用到简历"按钮后，系统直接覆盖原简历内容，没有任何确认弹窗。

**风险**：
- 用户手滑点错，简历被覆盖，无法撤销
- 降级模式下，优化后的内容可能不如原文（甚至更差），应用后后悔了怎么办
- 不符合"破坏性操作必须确认"的通用 UX 原则

### 2. 根因分析

开发时只考虑了"正向流程"，没有考虑"用户误操作"和"撤销需求"。

### 3. 修复方案

**修复思路**：点击"应用到简历"时，弹出确认对话框，明确告知用户"这将覆盖你的简历内容，确定要应用吗？"

**实施步骤**：

#### Step 1：使用 Dialog 组件或 Confirm 对话框

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

// 在操作按钮处替换为：
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button disabled={isApplying} className="flex-1">
      {isApplying ? (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" />
          应用中...
        </>
      ) : (
        <>
          <Check className="mr-2 size-4" />
          应用到简历
        </>
      )}
    </Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>确认应用优化结果？</AlertDialogTitle>
      <AlertDialogDescription>
        应用后将覆盖你当前的简历内容。此操作不可撤销，建议先确认优化结果符合预期。
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>取消</AlertDialogCancel>
      <AlertDialogAction onClick={handleApplyConfirm}>
        确认应用
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

#### Step 2：检查项目是否有 AlertDialog 组件

如果项目没有使用 shadcn/ui 的 AlertDialog，可以用原生 `window.confirm` 或自己实现一个简单的确认弹窗。

### 4. 验证步骤

1. 点击"应用到简历" → 弹出确认框
2. 点击"取消" → 弹窗关闭，简历不变化
3. 点击"确认应用" → 执行应用逻辑，成功后跳转
4. 快速点击两次按钮 → 不会重复提交（loading 状态禁用）

### 5. 预防措施

- **破坏性操作确认原则**：所有会导致数据覆盖/删除的操作，必须有二次确认
- **撤销路径设计**：设计功能时就想"用户反悔了怎么办"，能撤销就做撤销，不能撤销就做确认
- **按钮语义明确**：按钮文字要说明后果，不能只写"应用""删除"这种动作词，最好加上"将覆盖简历"等提示

---

## P2-02：自实现 diff 算法缺少验证

### 1. 问题描述

**现象**：前端 `diff.ts` 中自实现了 LCS diff 算法，但没有任何测试用例验证其正确性和性能。

**风险**：
- 边界 case 处理不当（空字符串、完全相同、完全不同、单字符）
- 长文本性能问题（O(mn) 空间复杂度，10000 字的文本可能爆内存）
- 算法 bug 导致 diff 结果错误，用户看到乱码

### 2. 根因分析

- 为了"零预算约束"和"不引入第三方依赖"，选择了自实现
- 但自实现后没有做充分的测试验证
- 没有做性能评估，不知道长文本会不会卡

### 3. 修复方案

**修复思路**：补充单元测试 + 性能验证 + 考虑替换为成熟的轻量库。

**方案 A（推荐）：使用成熟的轻量开源库**

```bash
pnpm add diff-match-patch
```

优点：Google 出品，经过大规模验证，体积小（~15KB gzipped）
注意：开源库是免费的，不违反"零预算"原则

**方案 B：补充测试用例**

如果坚持自实现，必须补充以下测试：

```typescript
// diff.test.ts
describe('diffChars', () => {
  test('空字符串', () => {
    expect(diffChars('', '')).toEqual([])
  })

  test('完全相同', () => {
    const result = diffChars('hello', 'hello')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('unchanged')
  })

  test('完全不同', () => {
    const result = diffChars('abc', 'xyz')
    expect(result.filter(s => s.type === 'removed').length).toBeGreaterThan(0)
    expect(result.filter(s => s.type === 'added').length).toBeGreaterThan(0)
  })

  test('单字符差异', () => {
    const result = diffChars('cat', 'car')
    const added = result.find(s => s.type === 'added' && s.value === 'r')
    const removed = result.find(s => s.type === 'removed' && s.value === 't')
    expect(added).toBeDefined()
    expect(removed).toBeDefined()
  })

  test('中文支持', () => {
    const result = diffChars('我是中国人', '我是北京人')
    expect(result.length).toBeGreaterThan(1)
  })

  test('长文本性能（1000字）', () => {
    const long1 = 'a'.repeat(1000)
    const long2 = 'a'.repeat(500) + 'b' + 'a'.repeat(499)
    const start = Date.now()
    const result = diffChars(long1, long2)
    const duration = Date.now() - start
    expect(duration).toBeLessThan(1000) // 1秒内完成
    expect(result.length).toBeGreaterThan(0)
  })
})
```

### 4. 验证步骤

1. 运行单元测试，所有 case 通过
2. 性能测试：1000 字 diff < 1 秒，5000 字 diff < 5 秒
3. 手动验证：输入两段真实简历文本，diff 结果符合预期

### 5. 预防措施

- **不重复造轮子**：除非有明确的理由（体积、定制化需求），否则优先用成熟的开源库
- **自实现必须有测试**：算法类代码，如果没有测试，默认就是有 bug 的
- **性能预算**：前端计算密集型操作，必须设定性能预算（如"1000 字 < 100ms"）

---

## P2-03：AI 生成类接口缺少限流保护

### 1. 问题描述

**现象**：7 个新接口（优化、求职信、自我介绍等）都没有调用频率限制。

**风险**：
- 恶意用户刷接口，导致 DeepSeek API 费用飙升（虽然现在是 mock，但未来接入真 API 就有风险）
- 即使是降级模板，大量请求也会拖垮数据库（每次都要写入历史记录）
- 宪法里定义了 `RATE_LIMIT_001` 错误码，但没有实际使用

### 2. 根因分析

- 开发时只关注功能实现，忽略了安全和成本控制
- 项目已有错误码定义，但没有配套的限流中间件

### 3. 修复方案

**修复思路**：为 AI 生成类接口添加简单的限流策略（基于用户 ID 的滑动窗口限流）。

**实施步骤**：

#### Step 1：使用内存缓存实现简单限流（零依赖）

```python
# app/core/rate_limiter.py
from collections import defaultdict
from time import time

class SimpleRateLimiter:
    """简单的内存滑动窗口限流（单进程可用，生产环境建议用 Redis）"""
    
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._user_requests: dict[str, list[float]] = defaultdict(list)
    
    def is_allowed(self, key: str) -> bool:
        """检查是否允许请求"""
        now = time()
        window_start = now - self.window_seconds
        
        # 清理过期记录
        self._user_requests[key] = [
            t for t in self._user_requests[key] if t > window_start
        ]
        
        if len(self._user_requests[key]) >= self.max_requests:
            return False
        
        self._user_requests[key].append(now)
        return True

# 简历优化限流：每用户每分钟最多 5 次
resume_optimize_limiter = SimpleRateLimiter(max_requests=5, window_seconds=60)

# 求职信/自我介绍限流：每用户每分钟最多 3 次
content_generate_limiter = SimpleRateLimiter(max_requests=3, window_seconds=60)
```

#### Step 2：在 Service 层添加限流检查

```python
from app.core.rate_limiter import resume_optimize_limiter
from app.core.exceptions import rate_limit_exceeded

@staticmethod
async def optimize_resume(...):
    # 限流检查
    if not resume_optimize_limiter.is_allowed(f"user:{user_id}"):
        raise rate_limit_exceeded()
    # ... 后续逻辑
```

#### Step 3：确认 RATE_LIMIT 错误码已定义（宪法已定义 RATE_LIMIT_001）

### 4. 验证步骤

1. 连续快速调用 6 次优化接口 → 第 6 次返回 429 限流错误
2. 等待 1 分钟后再调用 → 恢复正常
3. 不同用户互不影响 → 用户 A 被限流，用户 B 正常使用

### 5. 预防措施

- **API 接入 checklist**：新增外部 API 调用的接口，必须检查：限流了吗？降级了吗？超时处理了吗？
- **成本意识**：只要涉及按量付费的外部服务，第一时间就要想"怎么防刷"
- **错误码即契约**：定义了的错误码就要用到，不然就是死代码

---

## P2-04：前端缺少简历页到优化页的入口

### 1. 问题描述

**现象**：用户在简历页面（`/resume`），找不到入口去简历优化页（`/resume/optimize`）。只能靠手动输入 URL 访问。

**影响范围**：功能发现率为零，用户不知道有这个功能

### 2. 根因分析

只做了功能页面，忘了做入口导航。属于"开发完了但用户用不到"的典型问题。

### 3. 修复方案

**修复思路**：在简历页面添加优化工具入口区域，至少包含三个入口：简历优化、求职信生成、自我介绍生成。

**实施步骤**：

在 `ResumePage.tsx` 的合适位置（建议在优化建议面板上方或下方）添加入口区：

```tsx
{/* 简历工具箱入口 */}
<Card className="mt-6 overflow-hidden">
  <div className="h-1 w-full bg-gradient-to-r from-accent to-indigo-500" aria-hidden="true" />
  <CardContent className="pt-5">
    <h3 className="mb-4 text-sm font-medium">简历工具箱</h3>
    <div className="grid grid-cols-3 gap-3">
      <Link to="/resume/optimize" className="block">
        <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-accent/40 hover:bg-accent/5">
          <Wand2 className="size-6 text-accent" />
          <span className="text-sm font-medium">智能优化</span>
          <span className="text-xs text-muted-foreground">AI 润色简历</span>
        </div>
      </Link>
      <Link to="/resume/cover-letter" className="block">
        <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-blue-500/40 hover:bg-blue-500/5">
          <FileText className="size-6 text-blue-500" />
          <span className="text-sm font-medium">求职信</span>
          <span className="text-xs text-muted-foreground">一键生成</span>
        </div>
      </Link>
      <Link to="/resume/self-intro" className="block">
        <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-purple-500/40 hover:bg-purple-500/5">
          <Mic className="size-6 text-purple-500" />
          <span className="text-sm font-medium">自我介绍</span>
          <span className="text-xs text-muted-foreground">面试必备</span>
        </div>
      </Link>
    </div>
  </CardContent>
</Card>
```

### 4. 验证步骤

1. 进入简历页面 → 能看到"简历工具箱"区域
2. 三个卡片都可点击 → 跳转到对应页面
3. 每个卡片有图标、标题、描述，视觉清晰
4. hover 状态有反馈

### 5. 预防措施

- **功能上线 checklist**：新功能开发完成后，必须检查：有入口吗？用户怎么找到这个功能？
- **用户路径思维**：从用户视角走一遍"我想用这个功能，我该怎么操作"，而不是从开发者视角"我做了这个功能"
- **导航完整性**：新增页面后，检查从首页/主功能页能不能找到入口

---

## 修复优先级与排期建议

| 优先级 | 问题编号 | 预计工时 | 依赖关系 |
|--------|---------|---------|---------|
| 🔴 P0 | P0-01 | 30min | 无 |
| 🔴 P0 | P0-02 | 45min | 无 |
| 🔴 P0 | P0-03 | 30min | 无 |
| 🔴 P0 | P0-04 | 30min | P0-03 可复用提取函数 |
| 🟠 P1 | P1-01 | 15min | 无 |
| 🟠 P1 | P1-02 | 45min | 依赖 P1-03 |
| 🟠 P1 | P1-03 | 45min | 无 |
| 🟡 P2 | P2-01 | 20min | 无 |
| 🟡 P2 | P2-02 | 60min | 视方案而定 |
| 🟡 P2 | P2-03 | 45min | 无 |
| 🟡 P2 | P2-04 | 20min | 无 |

**建议修复顺序**：
1. 第一波（P0，~2 小时）：P0-01 → P0-02 → P0-03 → P0-04
2. 第二波（P1，~1.5 小时）：P1-03 → P1-02 → P1-01
3. 第三波（P2，~2 小时）：P2-04 → P2-01 → P2-03 → P2-02

---

## 总体预防措施总结

1. **降级策略验收标准**：降级 ≠ 通用模板，必须基于用户数据生成，必须让用户感知到价值
2. **假数据红线**：任何展示给用户的数据，绝对不允许硬编码占位符文本
3. **功能对称原则**：同一类功能的能力（历史记录、详情页、删除等）必须保持一致
4. **破坏性操作确认**：所有数据覆盖/删除操作，必须有二次确认
5. **入口检查**：新功能上线前，从用户视角走一遍"我怎么找到并使用这个功能"
6. **算法自测**：自实现的算法/工具函数，必须有单元测试覆盖边界 case
7. **限流思维**：只要涉及外部 API 调用或计算密集型操作，就要有限流保护

---

> **文档结束**
> 
> 下一次评审日期：修复完成后
> 维护者：后端开发 Agent + 前端开发 Agent
