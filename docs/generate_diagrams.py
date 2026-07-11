"""生成AI面试官系统UML图表"""

import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
import os

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False

OUTPUT_DIR = os.path.dirname(os.path.abspath(__file__))


def save_fig(fig, name):
    path = os.path.join(OUTPUT_DIR, name)
    fig.savefig(path, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    print(f"Generated: {path}")


def draw_class_box(ax, x, y, width, height, class_name, attributes=None, methods=None):
    """绘制UML类框"""
    # 类名区域
    name_height = 0.6
    ax.add_patch(Rectangle((x, y - name_height), width, name_height, 
                           fill=False, edgecolor='black', linewidth=1.5))
    ax.text(x + width/2, y - name_height/2, class_name, 
            ha='center', va='center', fontsize=9, fontweight='bold')
    
    # 属性区域
    attr_y = y - name_height - 0.15
    if attributes:
        for attr in attributes:
            ax.text(x + 0.15, attr_y, attr, ha='left', va='top', fontsize=7, family='monospace')
            attr_y -= 0.22
    
    # 分隔线
    sep_y = attr_y - 0.05
    ax.plot([x, x + width], [sep_y, sep_y], color='black', linewidth=1)
    
    # 方法区域
    method_y = sep_y - 0.15
    if methods:
        for method in methods:
            ax.text(x + 0.15, method_y, method, ha='left', va='top', fontsize=7, family='monospace')
            method_y -= 0.22
    
    # 底部边框
    bottom_y = method_y + 0.05 if methods else sep_y
    ax.add_patch(Rectangle((x, bottom_y), width, y - bottom_y, 
                           fill=False, edgecolor='black', linewidth=1.5))


def draw_sequence_diagram(ax, participants, messages, title, fig_width=12, fig_height=10):
    """绘制时序图"""
    n = len(participants)
    spacing = fig_width / (n + 1)
    x_positions = [spacing * (i + 1) for i in range(n)]
    
    top_y = fig_height - 1
    bottom_y = 1
    
    # 参与者
    for i, participant in enumerate(participants):
        x = x_positions[i]
        ax.text(x, top_y + 0.3, participant, ha='center', va='bottom', 
                fontsize=9, fontweight='bold')
        # 生命线
        ax.plot([x, x], [bottom_y, top_y], color='black', linewidth=1, linestyle='-')
    
    # 消息
    msg_spacing = (top_y - bottom_y - 0.5) / (len(messages) + 1)
    for idx, (from_idx, to_idx, msg) in enumerate(messages):
        y = top_y - 0.5 - idx * msg_spacing
        from_x = x_positions[from_idx]
        to_x = x_positions[to_idx]
        
        # 箭头
        ax.annotate("", xy=(to_x, y), xytext=(from_x, y),
                    arrowprops=dict(arrowstyle="->", color='black', lw=1.2))
        
        # 消息文本
        mid_x = (from_x + to_x) / 2
        ax.text(mid_x, y + 0.08, msg, ha='center', va='bottom', fontsize=7)


# ==================== 类图 ====================

def generate_class_diagram_auth():
    """用户认证模块类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8)
    ax.axis('off')
    ax.set_aspect('equal')
    
    # AuthService
    draw_class_box(ax, 0.5, 7, 4, 3.5, "AuthService",
                  ["-db: AsyncSession", "-security: SecurityService"],
                  ["+login(username, password): TokenResponse",
                   "+register(user_data): UserResponse",
                   "+refresh_token(token): TokenResponse",
                   "+logout(token): void"])
    
    # SecurityService
    draw_class_box(ax, 5.5, 7, 4, 3.5, "SecurityService",
                  ["-secret_key: str", "-algorithm: str = 'HS256'"],
                  ["+hash_password(password): str",
                   "+verify_password(pwd, hash): bool",
                   "+create_access_token(data): str",
                   "+decode_token(token): dict"])
    
    # User Model
    draw_class_box(ax, 10.5, 7, 3, 3, "User",
                  ["+id: int", "+username: str",
                   "+hashed_password: str", "+role: str",
                   "+is_active: bool", "+created_at: datetime"])
    
    # 关系
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(5, 5.7, "uses", ha='center', fontsize=8, style='italic')
    
    ax.annotate("", xy=(10.5, 5.5), xytext=(9.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(10, 5.7, "manages", ha='center', fontsize=8, style='italic')
    
    ax.set_title('图3-1 用户认证模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'class_diagram_auth.png')


def generate_class_diagram_interview():
    """面试引擎模块类图"""
    fig, ax = plt.subplots(figsize=(16, 10))
    ax.set_xlim(0, 16)
    ax.set_ylim(0, 10)
    ax.axis('off')
    ax.set_aspect('equal')
    
    # InterviewService
    draw_class_box(ax, 0.5, 9, 4.5, 4, "InterviewService",
                  ["-db: AsyncSession", "-ai_service: DeepSeekService"],
                  ["+create_session(user_id, request): SessionResponse",
                   "+submit_answer(session_id, answer): NextQuestionResponse",
                   "+end_session(session_id): EndSessionResponse",
                   "+get_sessions(user_id): list[SessionListItem]"])
    
    # QuestionGenerator
    draw_class_box(ax, 6, 9, 4, 3.5, "QuestionGenerator",
                  ["-position: Position", "-difficulty: int"],
                  ["+generate_question(): Question",
                   "+generate_follow_up(answer): Question",
                   "+select_from_bank(position_id): Question"])
    
    # ScoringService
    draw_class_box(ax, 11, 9, 4.5, 3.5, "ScoringService",
                  ["-ai_service: DeepSeekService"],
                  ["+score_answer(answer, question): ScoreResult",
                   "+calculate_final_score(scores): int",
                   "+generate_feedback(scores): str"])
    
    # InterviewSession Model
    draw_class_box(ax, 0.5, 4, 4.5, 3, "InterviewSession",
                  ["+id: int", "+user_id: int",
                   "+position_id: int", "+status: str",
                   "+dialogue_logs: JSON", "+final_score: int"])
    
    # Question Model
    draw_class_box(ax, 6, 4, 4, 2.5, "InterviewQuestion",
                  ["+id: int", "+question_text: str",
                   "+question_type: str", "+difficulty: int",
                   "+keywords: JSON"])
    
    # DeepSeekService
    draw_class_box(ax, 11, 4, 4.5, 3, "DeepSeekService",
                  ["-api_key: str", "-model: str"],
                  ["+chat(prompt): str",
                   "+evaluate_answer(answer, question): dict",
                   "+generate_follow_up(context): str"])
    
    # 关系线
    # InterviewService -> QuestionGenerator
    ax.annotate("", xy=(6, 7.5), xytext=(5, 7.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    # InterviewService -> ScoringService
    ax.annotate("", xy=(11, 7.5), xytext=(9.5, 7.5),  # Fixed: was (10, 7.5)
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    # InterviewService -> InterviewSession
    ax.annotate("", xy=(2.75, 7), xytext=(2.75, 6),  # Fixed: was (2.5, 7) to (2.5, 6)
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    # QuestionGenerator -> InterviewQuestion
    ax.annotate("", xy=(8, 6.5), xytext=(8, 6),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    # ScoringService -> DeepSeekService
    ax.annotate("", xy=(13.25, 7), xytext=(13.25, 6),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    
    ax.set_title('图3-2 面试引擎模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'class_diagram_interview.png')


def generate_class_diagram_resume():
    """简历模块类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8)
    ax.axis('off')
    ax.set_aspect('equal')
    
    # ResumeService
    draw_class_box(ax, 0.5, 7, 4, 3.5, "ResumeService",
                  ["-db: AsyncSession", "-parser: ResumeParser"],
                  ["+parse_resume(file): ResumeData",
                   "+optimize_resume(resume, position): Resume",
                   "+save_resume(user_id, data): Resume",
                   "+get_resume(user_id): Resume"])
    
    # ResumeParser
    draw_class_box(ax, 5.5, 7, 4, 3, "ResumeParser",
                  ["-pdf_parser: PDFParser", "-docx_parser: DocxParser"],
                  ["+parse(file): dict",
                   "+extract_keywords(text): list",
                   "+extract_skills(text): list"])
    
    # Resume Model
    draw_class_box(ax, 10.5, 7, 3, 3, "Resume",
                  ["+id: int", "+user_id: int",
                   "+education: str", "+skills: str",
                   "+project_exp: str"])
    
    # 关系
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(5, 5.7, "uses", ha='center', fontsize=8, style='italic')
    
    ax.annotate("", xy=(10.5, 5.5), xytext=(9.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(10, 5.7, "manages", ha='center', fontsize=8, style='italic')
    
    ax.set_title('图3-3 简历模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'class_diagram_resume.png')


def generate_class_diagram_career():
    """职业发展模块类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8)
    ax.axis('off')
    ax.set_aspect('equal')
    
    # CareerService
    draw_class_box(ax, 0.5, 7, 4, 3.5, "CareerService",
                  ["-db: AsyncSession", "-ai_service: DeepSeekService"],
                  ["+start_assessment(user_id, type): Assessment",
                   "+submit_answer(assessment_id, answer): dict",
                   "+generate_report(assessment_id): Report",
                   "+get_pathway(position_id): Pathway"])
    
    # Assessment Model
    draw_class_box(ax, 5.5, 7, 3.5, 3, "CareerAssessment",
                  ["+id: int", "+user_id: int",
                   "+assessment_type: str", "+scores: JSON",
                   "+type_code: str", "+report_content: str"])
    
    # CareerPathway Model
    draw_class_box(ax, 10, 7, 3.5, 3, "CareerPathway",
                  ["+id: int", "+position_id: int",
                   "+phases: JSON", "+nodes: JSON",
                   "+skill_tree: JSON"])
    
    # 关系
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(5, 5.7, "manages", ha='center', fontsize=8, style='italic')
    
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.text(9.5, 5.7, "generates", ha='center', fontsize=8, style='italic')
    
    ax.set_title('图3-4 职业发展模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'class_diagram_career.png')


# ==================== 时序图 ====================

def generate_sequence_diagram_login():
    """用户登录时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 8)
    ax.axis('off')
    
    # 参与者 (索引: 0=用户, 1=前端, 2=AuthService, 3=SecurityService, 4=数据库)
    participants = ['用户', '前端', 'AuthService', 'SecurityService', '数据库']
    
    messages = [
        (0, 1, "1. 输入用户名密码"),
        (1, 2, "2. POST /api/auth/login"),
        (2, 3, "3. verify_password()"),
        (3, 2, "4. 返回验证结果"),
        (2, 4, "5. 查询用户信息"),
        (4, 2, "6. 返回用户数据"),
        (2, 1, "7. 返回JWT Token"),
        (1, 0, "8. 显示登录成功"),
    ]
    
    draw_sequence_diagram(ax, participants, messages, '用户登录时序图', 12, 8)
    ax.set_title('图3-5 用户登录时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'sequence_diagram_login.png')


def generate_sequence_diagram_interview():
    """面试会话时序图"""
    fig, ax = plt.subplots(figsize=(14, 10))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 10)
    ax.axis('off')
    
    # 参与者 (索引: 0=用户, 1=前端, 2=InterviewService, 3=QuestionGenerator, 4=ScoringService, 5=DeepSeekService, 6=数据库)
    participants = ['用户', '前端', 'InterviewService', 'QuestionGenerator', 'ScoringService', 'DeepSeekService', '数据库']
    
    messages = [
        (0, 1, "1. 选择岗位，开始面试"),
        (1, 2, "2. POST /api/interview/sessions"),
        (2, 6, "3. 创建会话记录"),
        (6, 2, "4. 返回会话ID"),
        (2, 3, "5. 生成第一道题目"),
        (3, 2, "6. 返回题目"),
        (2, 1, "7. 返回会话和题目"),
        (1, 0, "8. 显示题目"),
        (0, 1, "9. 提交答案"),
        (1, 2, "10. POST /api/interview/answer"),
        (2, 4, "11. 评分分析"),
        (4, 5, "12. AI评估答案"),
        (5, 4, "13. 返回评分"),
        (4, 2, "14. 返回评分结果"),
        (2, 3, "15. 生成下一题"),
        (3, 2, "16. 返回题目"),
        (2, 1, "17. 返回下一题"),
        (1, 0, "18. 显示下一题"),
    ]
    
    draw_sequence_diagram(ax, participants, messages, '面试会话时序图', 14, 10)
    ax.set_title('图3-6 面试会话时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'sequence_diagram_interview.png')


def generate_sequence_diagram_resume():
    """简历解析时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 8)
    ax.axis('off')
    
    # 参与者 (索引: 0=用户, 1=前端, 2=ResumeService, 3=ResumeParser, 4=DeepSeekService, 5=数据库)
    participants = ['用户', '前端', 'ResumeService', 'ResumeParser', 'DeepSeekService', '数据库']
    
    messages = [
        (0, 1, "1. 上传简历文件"),
        (1, 2, "2. POST /api/resume/parse"),
        (2, 3, "3. 解析文件内容"),
        (3, 2, "4. 返回结构化数据"),
        (2, 4, "5. AI提取关键信息"),
        (4, 2, "6. 返回优化建议"),
        (2, 5, "7. 保存简历数据"),
        (5, 2, "8. 返回保存成功"),
        (2, 1, "9. 返回解析结果"),
        (1, 0, "10. 显示解析结果"),
    ]
    
    draw_sequence_diagram(ax, participants, messages, '简历解析时序图', 12, 8)
    ax.set_title('图3-7 简历解析时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'sequence_diagram_resume.png')


# ==================== ER图 ====================

def generate_er_diagram():
    """系统数据库ER图"""
    fig, ax = plt.subplots(figsize=(18, 14))
    ax.set_xlim(0, 18)
    ax.set_ylim(0, 14)
    ax.axis('off')
    
    # 实体定义 (x, y, 属性列表)
    entities = {
        'users': (1, 12, ['id (PK)', 'username', 'hashed_password', 'role', 'is_active', 'created_at']),
        'positions': (7, 12, ['id (PK)', 'title', 'category', 'description']),
        'interview_sessions': (13, 12, ['id (PK)', 'user_id (FK)', 'position_id (FK)', 'status', 'final_score']),
        'interview_questions': (13, 7, ['id (PK)', 'position_id (FK)', 'question_text', 'question_type', 'difficulty']),
        'resumes': (1, 7, ['id (PK)', 'user_id (FK)', 'education', 'skills', 'project_exp']),
        'career_assessments': (7, 7, ['id (PK)', 'user_id (FK)', 'assessment_type', 'scores', 'type_code']),
        'career_pathways': (1, 2, ['id (PK)', 'position_id (FK)', 'phases', 'nodes', 'skill_tree']),
        'articles': (7, 2, ['id (PK)', 'title', 'content_md', 'category_id', 'status']),
        'operation_logs': (13, 2, ['id (PK)', 'user_id (FK)', 'operation_type', 'target_type', 'created_at']),
    }
    
    entity_width = 4
    entity_name_height = 0.6
    attr_height = 0.3
    
    # 绘制实体
    for name, (x, y, attrs) in entities.items():
        total_height = entity_name_height + len(attrs) * attr_height + 0.2
        
        # 实体名框
        ax.add_patch(Rectangle((x, y - entity_name_height), entity_width, entity_name_height, 
                               fill=False, edgecolor='black', linewidth=2))
        ax.text(x + entity_width/2, y - entity_name_height/2, name, 
                ha='center', va='center', fontsize=9, fontweight='bold')
        
        # 属性区域
        ax.add_patch(Rectangle((x, y - total_height), entity_width, total_height - entity_name_height, 
                               fill=False, edgecolor='black', linewidth=1.5))
        
        attr_y = y - entity_name_height - 0.2
        for attr in attrs:
            ax.text(x + 0.2, attr_y, attr, ha='left', va='top', fontsize=8)
            attr_y -= attr_height
    
    # 关系线
    relationships = [
        ('users', 'interview_sessions', '1:N', 'right', 'left'),
        ('users', 'resumes', '1:1', 'bottom', 'top'),
        ('users', 'career_assessments', '1:N', 'bottom', 'top'),
        ('users', 'operation_logs', '1:N', 'right', 'left'),
        ('positions', 'interview_sessions', '1:N', 'left', 'right'),
        ('positions', 'interview_questions', '1:N', 'bottom', 'top'),
        ('positions', 'career_pathways', '1:N', 'bottom', 'top'),
    ]
    
    for entity1, entity2, relation, side1, side2 in relationships:
        x1, y1, attrs1 = entities[entity1]
        x2, y2, attrs2 = entities[entity2]
        
        height1 = entity_name_height + len(attrs1) * attr_height + 0.2
        height2 = entity_name_height + len(attrs2) * attr_height + 0.2
        
        # 计算连接点
        if side1 == 'right':
            start_x = x1 + entity_width
            start_y = y1 - height1/2
        elif side1 == 'bottom':
            start_x = x1 + entity_width/2
            start_y = y1 - height1
        else:
            start_x = x1
            start_y = y1 - height1/2
        
        if side2 == 'left':
            end_x = x2
            end_y = y2 - height2/2
        elif side2 == 'top':
            end_x = x2 + entity_width/2
            end_y = y2
        else:
            end_x = x2 + entity_width
            end_y = y2 - height2/2
        
        # 画线
        ax.plot([start_x, end_x], [start_y, end_y], color='black', linewidth=1.5)
        
        # 关系标签
        mid_x = (start_x + end_x) / 2
        mid_y = (start_y + end_y) / 2
        ax.text(mid_x, mid_y + 0.2, relation, ha='center', va='bottom', fontsize=8,
                bbox=dict(boxstyle='round,pad=0.2', facecolor='white', edgecolor='black', linewidth=1))
    
    ax.set_title('图3-8 系统数据库ER图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'er_diagram.png')


if __name__ == '__main__':
    print("Generating UML diagrams...")
    generate_class_diagram_auth()
    generate_class_diagram_interview()
    generate_class_diagram_resume()
    generate_class_diagram_career()
    generate_sequence_diagram_login()
    generate_sequence_diagram_interview()
    generate_sequence_diagram_resume()
    generate_er_diagram()
    print("All diagrams generated successfully!")
