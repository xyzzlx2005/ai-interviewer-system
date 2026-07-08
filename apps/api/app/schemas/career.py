"""职业测评与发展路径模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的职业测评 + 路径 Schema：
- AssessmentListItem / StartAssessmentRequest / ... （测评相关）
- PathwayListItem / PathwayDetailResponse / SkillTreeResponse / ... （路径相关）
"""

from datetime import datetime

from pydantic import BaseModel, Field

# ========== 测评相关 ==========


class StartAssessmentRequest(BaseModel):
    """开始测评请求"""

    assessment_type: str = Field(..., description="测评类型（holland/mbti）")


class SaveProgressRequest(BaseModel):
    """保存答题进度请求"""

    current_question: int = Field(..., description="当前题目索引", ge=0)
    answers: dict = Field(default_factory=dict, description="答题记录")


class AssessmentQuestion(BaseModel):
    """测评题目"""

    question_id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    question_type: str = Field("likert", description="题目类型（likert/forced_choice）")
    options: list[str] = Field(default_factory=list, description="选项列表")
    dimension: str | None = Field(None, description="所属维度")


class AssessmentListItem(BaseModel):
    """测评记录列表项"""

    id: int = Field(..., description="测评 ID")
    assessment_type: str = Field(..., description="测评类型（holland/mbti）")
    status: str = Field(..., description="状态（in_progress/completed）")
    type_code: str | None = Field(None, description="类型代码")
    report_status: str = Field(..., description="报告状态")
    is_degraded: bool = Field(False, description="是否降级生成")
    created_at: datetime = Field(..., description="创建时间")
    completed_at: datetime | None = Field(None, description="完成时间")


class StartAssessmentResponse(BaseModel):
    """开始测评响应"""

    assessment_id: int = Field(..., description="测评 ID")
    assessment_type: str = Field(..., description="测评类型")
    total_questions: int = Field(..., description="题目总数")
    questions: list[AssessmentQuestion] = Field(default_factory=list, description="题目列表")
    current_question: int = Field(0, description="当前题目索引（继续测评时使用）")
    answers: dict = Field(default_factory=dict, description="已答题记录（继续测评时使用）")


class SaveProgressResponse(BaseModel):
    """保存进度响应"""

    assessment_id: int = Field(..., description="测评 ID")
    current_question: int = Field(..., description="当前题目索引")
    saved: bool = Field(True, description="是否保存成功")
    version: int = Field(1, description="进度版本号（用于并发控制，预留扩展）")


class HollandScores(BaseModel):
    """霍兰德职业兴趣得分"""

    realistic: int = Field(..., description="现实型（R）得分", ge=0, le=50)
    investigative: int = Field(..., description="研究型（I）得分", ge=0, le=50)
    artistic: int = Field(..., description="艺术型（A）得分", ge=0, le=50)
    social: int = Field(..., description="社会型（S）得分", ge=0, le=50)
    enterprising: int = Field(..., description="企业型（E）得分", ge=0, le=50)
    conventional: int = Field(..., description="常规型（C）得分", ge=0, le=50)


class MbtiDimension(BaseModel):
    """MBTI 单维度得分"""

    left_label: str = Field(..., description="左侧倾向标签（如 E/S/T/J）")
    right_label: str = Field(..., description="右侧倾向标签（如 I/N/F/P）")
    left_score: int = Field(..., description="左侧得分", ge=0)
    right_score: int = Field(..., description="右侧得分", ge=0)
    dominant: str = Field(..., description="占优倾向")
    percentage: float = Field(..., description="占优百分比（0-100）")


class MbtiScores(BaseModel):
    """MBTI 性格类型得分"""

    ei: MbtiDimension = Field(..., description="外向-内向维度")
    sn: MbtiDimension = Field(..., description="感觉-直觉维度")
    tf: MbtiDimension = Field(..., description="思考-情感维度")
    jp: MbtiDimension = Field(..., description="判断-知觉维度")


class SubmitAssessmentResponse(BaseModel):
    """提交测评响应"""

    assessment_id: int = Field(..., description="测评 ID")
    status: str = Field(..., description="测评状态")
    type_code: str = Field(..., description="类型代码")
    scores: dict = Field(..., description="各维度得分")
    report_status: str = Field(..., description="报告生成状态")
    report_content: str | None = Field(None, description="报告内容（生成完成时返回）")
    is_degraded: bool = Field(False, description="是否降级生成")
    consistency_score: float = Field(0.0, description="一致性评分", ge=0.0, le=1.0)
    is_reliable: bool = Field(True, description="答题结果是否可靠")
    warnings: list[str] = Field(default_factory=list, description="警告标志列表")


class AssessmentDetailResponse(BaseModel):
    """测评详情响应"""

    id: int = Field(..., description="测评 ID")
    assessment_type: str = Field(..., description="测评类型")
    status: str = Field(..., description="测评状态")
    current_question: int = Field(..., description="当前题目索引")
    answers: dict = Field(default_factory=dict, description="答题记录")
    scores: dict = Field(default_factory=dict, description="各维度得分")
    type_code: str | None = Field(None, description="类型代码")
    report_content: str | None = Field(None, description="报告内容")
    is_degraded: bool = Field(False, description="是否降级生成")
    report_status: str = Field(..., description="报告状态")
    created_at: datetime = Field(..., description="创建时间")
    completed_at: datetime | None = Field(None, description="完成时间")


# ========== 职业路径相关（Task 16）==========


class ResourceItem(BaseModel):
    """推荐资源项"""

    type: str = Field(..., description="资源类型（book/course/project/article）")
    name: str = Field(..., description="资源名称")
    url: str = Field("", description="资源链接")
    description: str = Field("", description="资源描述")


class PathwayListItem(BaseModel):
    """路径列表项"""

    pathway_id: int = Field(..., description="路径 ID")
    position_id: int = Field(..., description="岗位 ID")
    position_title: str = Field(..., description="岗位名称")
    description: str = Field("", description="路径描述")
    total_phases: int = Field(0, description="阶段总数")
    total_nodes: int = Field(0, description="节点总数")
    total_skills: int = Field(0, description="技能总数")
    difficulty: str = Field("", description="难度等级")


class PathwayPhase(BaseModel):
    """路径阶段"""

    index: int = Field(..., description="阶段索引（0-based）")
    name: str = Field(..., description="阶段名称")
    duration: str = Field("", description="持续时间")
    description: str = Field("", description="阶段描述")
    milestones: list[str] = Field(default_factory=list, description="关键里程碑")
    promotion_criteria: str = Field("", description="晋升条件")


class PathwayNode(BaseModel):
    """路径节点"""

    id: str = Field(..., description="节点 ID")
    phase_index: int = Field(..., description="所属阶段索引")
    order: int = Field(0, description="节点顺序")
    title: str = Field(..., description="节点标题")
    description: str = Field("", description="节点描述")
    core_tasks: list[str] = Field(default_factory=list, description="核心任务")
    milestones: list[str] = Field(default_factory=list, description="里程碑")
    resources: list[ResourceItem] = Field(default_factory=list, description="推荐资源")
    mastery_criteria: str = Field("", description="掌握标准")
    personalization_tag: str | None = Field(None, description="个性化标记")
    is_completed: bool = Field(False, description="是否已完成")
    is_current: bool = Field(False, description="是否为当前节点")


class PathwayDetailResponse(BaseModel):
    """路径详情响应"""

    pathway_id: int = Field(..., description="路径 ID")
    position_id: int = Field(..., description="岗位 ID")
    position_title: str = Field(..., description="岗位名称")
    phases: list[PathwayPhase] = Field(default_factory=list, description="阶段列表")
    nodes: list[PathwayNode] = Field(default_factory=list, description="节点列表")
    is_degraded: bool = Field(False, description="是否降级状态")
    ai_advice_status: str = Field("none", description="AI 建议状态")


class SkillTreeNode(BaseModel):
    """技能树节点"""

    id: str = Field(..., description="技能 ID")
    name: str = Field(..., description="技能名称")
    level: int = Field(..., description="层级（0-based）")
    description: str = Field("", description="技能描述")
    children: list["SkillTreeNode"] = Field(default_factory=list, description="子技能")
    learning_goal: str = Field("", description="学习目标")
    resources: list[ResourceItem] = Field(default_factory=list, description="推荐资源")
    mastery_criteria: str = Field("", description="掌握标准")
    status: str = Field("not_started", description="学习状态")
    progress: float = Field(0, description="学习进度百分比")
    is_priority: bool = Field(False, description="是否 AI 推荐优先")


SkillTreeNode.model_rebuild()


class SkillProgressSummary(BaseModel):
    """技能进度汇总"""

    total_skills: int = Field(..., description="技能总数")
    mastered: int = Field(0, description="已掌握数量")
    learning: int = Field(0, description="学习中数量")
    not_started: int = Field(0, description="未开始数量")
    overall_progress: float = Field(0, description="整体进度百分比")


class SkillTreeResponse(BaseModel):
    """技能树响应"""

    skill_tree: list[SkillTreeNode] = Field(..., description="技能树数据")
    summary: SkillProgressSummary = Field(..., description="进度汇总")


class PersonalizeRequest(BaseModel):
    """个性化请求"""

    daily_study_time: str = Field("", description="每日可投入学习时间")
    learning_style: str = Field("", description="学习风格偏好")
    target_level: str = Field("", description="目标水平")


class NodeAdjustment(BaseModel):
    """节点调整"""

    node_id: str = Field(..., description="节点 ID")
    tag: str = Field(..., description="调整标记（priority/accelerate/skip）")
    reason: str = Field("", description="调整原因")


class SkillPriority(BaseModel):
    """技能优先级"""

    skill_id: str = Field(..., description="技能 ID")
    priority: str = Field(..., description="优先级（high/medium/low）")
    reason: str = Field("", description="原因")


class AdviceItem(BaseModel):
    """建议项"""

    id: int = Field(0, description="建议 ID")
    title: str = Field(..., description="建议标题")
    content: str = Field(..., description="建议内容")
    action_plan: str = Field("", description="行动计划")


class PathwayAdviceResponse(BaseModel):
    """路径建议响应"""

    status: str = Field(..., description="状态（completed）")
    is_degraded: bool = Field(False, description="是否降级")
    node_adjustments: list[NodeAdjustment] = Field(default_factory=list, description="节点调整")
    skill_priorities: list[SkillPriority] = Field(default_factory=list, description="技能优先级")
    advice_list: list[AdviceItem] = Field(..., description="建议列表")


class SkillProgressRequest(BaseModel):
    """技能进度更新请求"""

    skill_id: str = Field(..., description="技能 ID")
    status: str = Field(..., description="学习状态（not_started/learning/mastered）")
    progress: int = Field(0, description="进度百分比（0-100）", ge=0, le=100)


class SkillProgressResponse(BaseModel):
    """技能进度更新响应"""

    success: bool = Field(..., description="是否成功")
    updated_summary: SkillProgressSummary | None = Field(None, description="更新后的汇总")


class PathwayProgressDetail(BaseModel):
    """路径进度详情"""

    current_phase: int = Field(0, description="当前阶段索引")
    completed_nodes: list[str] = Field(default_factory=list, description="已完成节点 ID")
    total_nodes: int = Field(0, description="节点总数")
    node_completion_rate: float = Field(0, description="节点完成率（百分比）")


class PathwayProgressResponse(BaseModel):
    """整体路径进度响应"""

    pathway_progress: PathwayProgressDetail = Field(..., description="路径进度")
    skill_progress: SkillProgressSummary = Field(..., description="技能进度")
    last_updated: datetime = Field(..., description="最后更新时间")


class ReportGeneratingResponse(BaseModel):
    """报告/建议生成中响应"""

    status: str = Field(..., description="状态（generating）")
    estimated_time: int = Field(..., description="预计剩余时间（秒）")
    message: str = Field("", description="提示消息")


class PathwayListResponse(BaseModel):
    """路径列表响应"""

    pathways: list[PathwayListItem] = Field(..., description="路径列表")
