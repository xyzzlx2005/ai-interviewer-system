"""生成AI面试官软件需求设计完整Word文档

按照原始校园助手文档的详细结构，每个子功能包含：
- 功能设计描述（类、类关系图、文件列表）
- 功能实现说明（时序图）
"""

from docx import Document
from docx.shared import Pt, Cm, Inches, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False

DOCS_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_PATH = os.path.join(DOCS_DIR, "AI面试官软件需求设计_temp.docx")


# ==================== 字体工具 ====================

def set_run_font(run, font_name='宋体', size_pt=10.5, bold=False, color=RGBColor(0, 0, 0)):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = color
    r = run._element
    rPr = r.find(qn('w:rPr'))
    if rPr is None:
        rPr = r.makeelement(qn('w:rPr'), {})
        r.insert(0, rPr)
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = rPr.makeelement(qn('w:rFonts'), {})
        rPr.append(rFonts)
    rFonts.set(qn('w:eastAsia'), font_name)


def add_heading1(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 16, bold=True)
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    return p


def add_heading2(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 12, bold=True)
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    return p


def add_heading3(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 10.5, bold=True)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    return p


def add_body(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 10.5)
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = Pt(18)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Cm(0.75)
    run = p.add_run('• ' + text)
    set_run_font(run, '宋体', 10.5)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    return p


def add_image(doc, image_path, caption=None, width_inches=5.5):
    if not os.path.exists(image_path):
        add_body(doc, f'[图片缺失: {image_path}]')
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    run.add_picture(image_path, width=Inches(width_inches))
    if caption:
        cap_p = doc.add_paragraph()
        cap_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = cap_p.add_run(caption)
        set_run_font(run, '宋体', 10.5, bold=True)
        cap_p.paragraph_format.space_before = Pt(3)
        cap_p.paragraph_format.space_after = Pt(6)


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ''
        p = cell.paragraphs[0]
        run = p.add_run(header)
        set_run_font(run, '宋体', 10.5, bold=True)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = ''
            p = cell.paragraphs[0]
            run = p.add_run(str(val))
            set_run_font(run, '宋体', 10.5)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_paragraph()


# ==================== UML图生成 ====================

def draw_class_box(ax, x, y, width, height, class_name, attributes=None, methods=None):
    name_height = 0.6
    ax.add_patch(Rectangle((x, y - name_height), width, name_height,
                           fill=False, edgecolor='black', linewidth=1.5))
    ax.text(x + width/2, y - name_height/2, class_name,
            ha='center', va='center', fontsize=9, fontweight='bold')
    attr_y = y - name_height - 0.15
    if attributes:
        for attr in attributes:
            ax.text(x + 0.15, attr_y, attr, ha='left', va='top', fontsize=7, family='monospace')
            attr_y -= 0.22
    sep_y = attr_y - 0.05
    ax.plot([x, x + width], [sep_y, sep_y], color='black', linewidth=1)
    method_y = sep_y - 0.15
    if methods:
        for method in methods:
            ax.text(x + 0.15, method_y, method, ha='left', va='top', fontsize=7, family='monospace')
            method_y -= 0.22
    bottom_y = method_y + 0.05 if methods else sep_y
    ax.add_patch(Rectangle((x, bottom_y), width, y - bottom_y,
                           fill=False, edgecolor='black', linewidth=1.5))


def draw_sequence_diagram(ax, participants, messages, fig_width=12, fig_height=8):
    n = len(participants)
    spacing = fig_width / (n + 1)
    x_positions = [spacing * (i + 1) for i in range(n)]
    top_y = fig_height - 1
    bottom_y = 1
    for i, participant in enumerate(participants):
        x = x_positions[i]
        ax.text(x, top_y + 0.3, participant, ha='center', va='bottom',
                fontsize=9, fontweight='bold')
        ax.plot([x, x], [bottom_y, top_y], color='black', linewidth=1, linestyle='-')
    msg_spacing = (top_y - bottom_y - 0.5) / (len(messages) + 1)
    for idx, (from_idx, to_idx, msg) in enumerate(messages):
        y = top_y - 0.5 - idx * msg_spacing
        from_x = x_positions[from_idx]
        to_x = x_positions[to_idx]
        ax.annotate("", xy=(to_x, y), xytext=(from_x, y),
                    arrowprops=dict(arrowstyle="->", color='black', lw=1.2))
        mid_x = (from_x + to_x) / 2
        ax.text(mid_x, y + 0.08, msg, ha='center', va='bottom', fontsize=7)


def save_fig(fig, name):
    path = os.path.join(DOCS_DIR, name)
    fig.savefig(path, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)


# ==================== 各模块图表生成 ====================

def gen_class_login_register():
    """3.2.1.1 登录注册类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 3.5, 3.5, "AuthService",
        ["-db: AsyncSession", "-security: SecurityService"],
        ["+login(username, password): TokenResponse",
         "+register(user_data): UserResponse",
         "+refresh_token(token): TokenResponse"])
    draw_class_box(ax, 5, 7, 3.5, 3, "SecurityService",
        ["-secret_key: str", "-algorithm: str"],
        ["+hash_password(password): str",
         "+verify_password(pwd, hash): bool",
         "+create_access_token(data): str"])
    draw_class_box(ax, 9.5, 7, 3, 2.5, "User",
        ["+id: int", "+username: str",
         "+hashed_password: str", "+role: str"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "LoginRequest",
        ["-username: str", "-password: str"],
        ["+getUsername(): str",
         "+getPassword(): str",
         "+isValid(): bool"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "RegisterRequest",
        ["-username: str", "-email: str", "-password: str"],
        ["+getUsername(): str",
         "+getEmail(): str",
         "+isValid(): bool"])
    draw_class_box(ax, 9.5, 3, 3, 2.5, "TokenResponse",
        ["-access_token: str", "-token_type: str", "-expires_in: int"],
        ["+getAccessToken(): str",
         "+getTokenType(): str"])
    ax.annotate("", xy=(5, 5.5), xytext=(4, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(9.5, 5.5), xytext=(8.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(2.25, 5.5), xytext=(2.25, 4.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(6.75, 5.5), xytext=(6.75, 4.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-2 登录注册模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_1_1_login_register.png')


def gen_seq_login():
    """3.2.1.1 登录时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'AuthService', 'SecurityService', '数据库']
    messages = [
        (0, 1, "1. 输入用户名密码"),
        (1, 2, "2. POST /api/auth/login"),
        (2, 4, "3. 查询用户信息"),
        (4, 2, "4. 返回用户记录"),
        (2, 3, "5. verify_password()"),
        (3, 2, "6. 返回验证结果"),
        (2, 3, "7. create_access_token()"),
        (3, 2, "8. 返回JWT Token"),
        (2, 1, "9. 返回TokenResponse"),
        (1, 0, "10. 显示登录成功"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-3 登录功能时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_1_1_login.png')


def gen_seq_register():
    """3.2.1.1 注册时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'AuthService', 'SecurityService', '数据库']
    messages = [
        (0, 1, "1. 填写注册信息"),
        (1, 2, "2. POST /api/auth/register"),
        (2, 3, "3. hash_password()"),
        (3, 2, "4. 返回密码哈希"),
        (2, 4, "5. 创建用户记录"),
        (4, 2, "6. 返回创建结果"),
        (2, 3, "7. create_access_token()"),
        (3, 2, "8. 返回JWT Token"),
        (2, 1, "9. 返回注册成功"),
        (1, 0, "10. 跳转登录页"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-4 注册功能时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_1_1_register.png')


def gen_class_profile():
    """3.2.1.2 个人信息管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3, "UserProfileController",
        ["-auth_service: AuthService"],
        ["+get_profile(token): UserResponse",
         "+update_profile(token, data): UserResponse",
         "+change_password(token, data): void"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "UserProfileService",
        ["-db: AsyncSession"],
        ["+get_user_info(user_id): User",
         "+update_user_info(user_id, data): User",
         "+change_password(user_id, old, new): void"])
    draw_class_box(ax, 10, 7, 3, 2.5, "User",
        ["+id: int", "+username: str",
         "+avatar: str", "+role: str"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "ProfileUpdateRequest",
        ["-avatar: str", "-nickname: str"],
        ["+getAvatar(): str",
         "+getNickname(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "PasswordChangeRequest",
        ["-old_password: str", "-new_password: str"],
        ["+getOldPassword(): str",
         "+getNewPassword(): str"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-5 个人信息管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_1_2_profile.png')


def gen_seq_profile():
    """3.2.1.2 个人信息管理时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'UserProfileController', 'UserProfileService', '数据库']
    messages = [
        (0, 1, "1. 进入个人信息页"),
        (1, 2, "2. GET /api/auth/profile"),
        (2, 3, "3. get_user_info(user_id)"),
        (3, 4, "4. 查询用户信息"),
        (4, 3, "5. 返回用户数据"),
        (3, 2, "6. 返回用户信息"),
        (2, 1, "7. 显示个人信息"),
        (0, 1, "8. 修改信息并提交"),
        (1, 2, "9. PUT /api/auth/profile"),
        (2, 3, "10. update_user_info()"),
        (3, 4, "11. 更新用户记录"),
        (4, 3, "12. 返回更新结果"),
        (3, 2, "13. 返回成功"),
        (2, 1, "14. 显示更新成功"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-6 个人信息管理时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_1_2_profile.png')


def gen_class_admin_user():
    """3.2.1.3 用户信息管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3, "AdminUserController",
        ["-admin_service: AdminUserService"],
        ["+list_users(params): UserListResponse",
         "+get_user_detail(user_id): UserDetailResponse",
         "+toggle_user_status(user_id): void"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "AdminUserService",
        ["-db: AsyncSession"],
        ["+get_user_list(params): list",
         "+get_user_detail(user_id): User",
         "+toggle_status(user_id, status): void"])
    draw_class_box(ax, 10, 7, 3, 2.5, "User",
        ["+id: int", "+username: str",
         "+role: str", "+is_active: bool"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "UserListResponse",
        ["-items: list[User]", "-total: int", "-page: int"],
        ["+getItems(): list",
         "+getTotal(): int"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "UserDetailResponse",
        ["-user: User", "-interview_count: int", "-last_login: datetime"],
        ["+getUser(): User",
         "+getInterviewCount(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-7 用户信息管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_1_3_admin_user.png')


def gen_seq_admin_user():
    """3.2.1.3 用户信息管理时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['管理员', '前端', 'AdminUserController', 'AdminUserService', '数据库']
    messages = [
        (0, 1, "1. 进入用户管理页"),
        (1, 2, "2. GET /api/admin/users"),
        (2, 3, "3. list_users(params)"),
        (3, 4, "4. 查询用户列表"),
        (4, 3, "5. 返回用户数据"),
        (3, 2, "6. 返回用户列表"),
        (2, 1, "7. 显示用户列表"),
        (0, 1, "8. 点击禁用用户"),
        (1, 2, "9. PUT /api/admin/users/{id}/status"),
        (2, 3, "10. toggle_status()"),
        (3, 4, "11. 更新用户状态"),
        (4, 3, "12. 返回更新结果"),
        (3, 2, "13. 返回成功"),
        (2, 1, "14. 显示操作成功"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-8 用户信息管理时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_1_3_admin_user.png')


def gen_class_interview_session():
    """3.2.2.1 面试会话管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "InterviewService",
        ["-db: AsyncSession", "-ai_service: DeepSeekService"],
        ["+create_session(user_id, req): SessionResponse",
         "+get_sessions(user_id): list",
         "+get_session_detail(session_id): SessionDetail",
         "+end_session(session_id): EndResponse"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "SessionManager",
        ["-max_concurrent: int"],
        ["+create(user_id, position): Session",
         "+get_active(user_id): Session",
         "+evict_oldest(): void"])
    draw_class_box(ax, 10, 7, 3, 2.5, "InterviewSession",
        ["+id: int", "+user_id: int",
         "+position_id: int", "+status: str"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "SessionRequest",
        ["-position_id: int", "-difficulty: str"],
        ["+getPositionId(): int",
         "+getDifficulty(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "SessionResponse",
        ["-session_id: int", "-first_question: Question"],
        ["+getSessionId(): int",
         "+getFirstQuestion(): Question"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-9 面试会话管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_2_1_interview_session.png')


def gen_seq_interview_session():
    """3.2.2.1 面试会话创建时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'InterviewService', 'SessionManager', 'QuestionGenerator', '数据库']
    messages = [
        (0, 1, "1. 选择岗位，开始面试"),
        (1, 2, "2. POST /api/interview/sessions"),
        (2, 3, "3. create(user_id, position)"),
        (3, 5, "4. 创建会话记录"),
        (5, 3, "5. 返回会话ID"),
        (2, 4, "6. generate_question()"),
        (4, 2, "7. 返回第一道题目"),
        (2, 1, "8. 返回SessionResponse"),
        (1, 0, "9. 进入面试房间"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-10 面试会话创建时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_2_1_interview_session.png')


def gen_class_interview_question():
    """3.2.2.2 智能抽题类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "QuestionGenerator",
        ["-db: AsyncSession", "-ai_service: DeepSeekService"],
        ["+generate_question(session): Question",
         "+generate_follow_up(answer): Question",
         "+select_from_bank(position_id): Question"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "QuestionBank",
        ["-questions: list", "-difficulty_map: dict"],
        ["+get_by_difficulty(diff): Question",
         "+get_by_position(pos_id): list",
         "+get_used_ids(session): set"])
    draw_class_box(ax, 10, 7, 3, 2.5, "Question",
        ["+id: int", "+question_text: str",
         "+question_type: str", "+difficulty: int"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "FollowUpStrategy",
        ["-max_follow_ups: int = 2"],
        ["+should_follow_up(answer): bool",
         "+generate_prompt(context): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "DifficultyAdjuster",
        ["-current_level: int"],
        ["+adjust_up(): void",
         "+adjust_down(): void",
         "+get_current(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-11 智能抽题模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_2_2_question.png')


def gen_seq_interview_answer():
    """3.2.2.2 面试答题时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'InterviewService', 'QuestionGenerator', 'ScoringService', 'DeepSeekService']
    messages = [
        (0, 1, "1. 提交回答"),
        (1, 2, "2. POST /api/interview/answer"),
        (2, 4, "3. score_answer()"),
        (4, 5, "4. AI评估答案"),
        (5, 4, "5. 返回评分结果"),
        (4, 2, "6. 返回评分"),
        (2, 3, "7. generate_follow_up()"),
        (3, 5, "8. AI生成追问"),
        (5, 3, "9. 返回追问题目"),
        (3, 2, "10. 返回下一题"),
        (2, 1, "11. 返回NextQuestionResponse"),
        (1, 0, "12. 显示下一题"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-12 面试答题时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_2_2_answer.png')


def gen_class_interview_report():
    """3.2.2.3 面试报告生成类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "ReportService",
        ["-db: AsyncSession", "-ai_service: DeepSeekService"],
        ["+generate_report(session_id): ReportResponse",
         "+get_report(report_id): ReportResponse",
         "+get_user_reports(user_id): list"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "ScoringService",
        ["-ai_service: DeepSeekService"],
        ["+score_answer(answer, question): ScoreResult",
         "+calculate_final_score(scores): int",
         "+generate_feedback(scores): str"])
    draw_class_box(ax, 10, 7, 3, 2.5, "InterviewReport",
        ["+id: int", "+session_id: int",
         "+final_score: int", "+dimensions: JSON"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "ScoreResult",
        ["-keyword_score: float", "-completeness: float", "-ai_score: float"],
        ["+getKeywordScore(): float",
         "+getCompleteness(): float"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "ReportResponse",
        ["-report_id: int", "-final_score: int", "-feedback: str"],
        ["+getReportId(): int",
         "+getFinalScore(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-13 面试报告生成模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_2_3_report.png')


def gen_seq_interview_end():
    """3.2.2.3 面试结束时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'InterviewService', 'ScoringService', 'ReportService', '数据库']
    messages = [
        (0, 1, "1. 结束面试"),
        (1, 2, "2. POST /api/interview/sessions/{id}/end"),
        (2, 3, "3. calculate_final_score()"),
        (3, 5, "4. 汇总所有评分"),
        (5, 3, "5. 返回最终得分"),
        (2, 4, "6. generate_report()"),
        (4, 5, "7. 保存报告记录"),
        (5, 4, "8. 返回报告ID"),
        (4, 2, "9. 返回报告内容"),
        (2, 1, "10. 返回EndSessionResponse"),
        (1, 0, "11. 显示评估报告"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-14 面试结束时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_2_3_end.png')


def gen_class_resume_input():
    """3.2.3.1 简历录入类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3, "ResumeController",
        ["-resume_service: ResumeService"],
        ["+save_resume(token, data): ResumeResponse",
         "+get_resume(token): ResumeResponse",
         "+update_resume(token, data): ResumeResponse"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "ResumeService",
        ["-db: AsyncSession"],
        ["+save_resume(user_id, data): Resume",
         "+get_resume(user_id): Resume",
         "+update_resume(user_id, data): Resume"])
    draw_class_box(ax, 10, 7, 3, 2.5, "Resume",
        ["+id: int", "+user_id: int",
         "+education: str", "+skills: str"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "ResumeRequest",
        ["-education: str", "-project_exp: str", "-skills: str"],
        ["+getEducation(): str",
         "+getProjectExp(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "ResumeResponse",
        ["-resume_id: int", "-education: str", "-skills: str"],
        ["+getResumeId(): int",
         "+getEducation(): str"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-15 简历录入模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_3_1_resume_input.png')


def gen_seq_resume_save():
    """3.2.3.1 简历保存时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'ResumeController', 'ResumeService', '数据库']
    messages = [
        (0, 1, "1. 填写简历信息"),
        (1, 2, "2. POST /api/resume"),
        (2, 3, "3. save_resume(user_id, data)"),
        (3, 4, "4. 保存简历数据"),
        (4, 3, "5. 返回保存结果"),
        (3, 2, "6. 返回ResumeResponse"),
        (2, 1, "7. 显示保存成功"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-16 简历保存时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_3_1_resume_save.png')


def gen_class_resume_parse():
    """3.2.3.2 简历解析类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "ResumeParserService",
        ["-pdf_parser: PDFParser", "-docx_parser: DocxParser"],
        ["+parse(file): ParsedResume",
         "+extract_keywords(text): list",
         "+extract_skills(text): list"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "PDFParser",
        ["-pdf_lib: PyPDF2"],
        ["+parse_pdf(file): dict",
         "+extract_text(file): str",
         "+validate_pdf(file): bool"])
    draw_class_box(ax, 10, 7, 3, 2.5, "ParsedResume",
        ["-education: str", "-skills: list", "-projects: list"],
        ["+getEducation(): str",
         "+getSkills(): list"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "DocxParser",
        ["-docx_lib: python-docx"],
        ["+parse_docx(file): dict",
         "+extract_text(file): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "ResumeOptimizeService",
        ["-ai_service: DeepSeekService"],
        ["+optimize(resume, position): str",
         "+generate_cover_letter(resume, pos): str"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-17 简历解析模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_3_2_resume_parse.png')


def gen_seq_resume_parse():
    """3.2.3.2 简历解析时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'ResumeParserService', 'PDFParser', 'DeepSeekService', '数据库']
    messages = [
        (0, 1, "1. 上传简历文件"),
        (1, 2, "2. POST /api/resume/parse"),
        (2, 3, "3. parse_pdf(file)"),
        (3, 2, "4. 返回结构化数据"),
        (2, 4, "5. AI提取关键信息"),
        (4, 2, "6. 返回优化建议"),
        (2, 5, "7. 保存解析结果"),
        (5, 2, "8. 返回保存成功"),
        (2, 1, "9. 返回解析结果"),
        (1, 0, "10. 显示解析结果"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-18 简历解析时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_3_2_resume_parse.png')


def gen_class_assessment():
    """3.2.4.1 职业测评类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "AssessmentService",
        ["-db: AsyncSession", "-scoring: CareerScoring"],
        ["+start_assessment(user_id, type): Assessment",
         "+submit_answer(assessment_id, answer): dict",
         "+calculate_result(assessment_id): Result"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "CareerScoring",
        ["-holland_weights: dict", "-mbti_weights: dict"],
        ["+score_holland(answers): dict",
         "+score_mbti(answers): dict",
         "+get_type_code(scores): str"])
    draw_class_box(ax, 10, 7, 3, 2.5, "CareerAssessment",
        ["+id: int", "+user_id: int",
         "+assessment_type: str", "+scores: JSON"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "AssessmentRequest",
        ["-assessment_type: str"],
        ["+getType(): str",
         "+isValid(): bool"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "AssessmentResult",
        ["-type_code: str", "-scores: dict", "-suggestions: list"],
        ["+getTypeCode(): str",
         "+getScores(): dict"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-19 职业测评模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_4_1_assessment.png')


def gen_seq_assessment():
    """3.2.4.1 职业测评时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'AssessmentService', 'CareerScoring', '数据库']
    messages = [
        (0, 1, "1. 选择测评类型"),
        (1, 2, "2. POST /api/career/assessment/start"),
        (2, 4, "3. 创建测评记录"),
        (4, 2, "4. 返回测评ID"),
        (2, 1, "5. 返回题目列表"),
        (0, 1, "6. 逐题作答"),
        (1, 2, "7. POST /api/career/assessment/answer"),
        (2, 3, "8. 记录答题"),
        (3, 2, "9. 返回下一题"),
        (0, 1, "10. 完成所有题目"),
        (1, 2, "11. POST /api/career/assessment/submit"),
        (2, 3, "12. 计算得分"),
        (3, 2, "13. 返回测评结果"),
        (2, 1, "14. 返回AssessmentResult"),
        (1, 0, "15. 显示测评结果"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-20 职业测评时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_4_1_assessment.png')


def gen_class_pathway():
    """3.2.4.2 职业路径类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "PathwayService",
        ["-db: AsyncSession", "-ai_service: DeepSeekService"],
        ["+get_pathway(position_id): PathwayResponse",
         "+get_skill_tree(position_id): SkillTree",
         "+generate_pathway(position): Pathway"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "PathwayRenderer",
        ["-layout_engine: str"],
        ["+render_phases(phases): dict",
         "+render_nodes(nodes): dict",
         "+export_svg(data): str"])
    draw_class_box(ax, 10, 7, 3, 2.5, "CareerPathway",
        ["+id: int", "+position_id: int",
         "+phases: JSON", "+nodes: JSON"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "PathwayResponse",
        ["-pathway_id: int", "-phases: list", "-skill_tree: dict"],
        ["+getPathwayId(): int",
         "+getPhases(): list"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "SkillNode",
        ["-skill_name: str", "-level: int", "-learned: bool"],
        ["+getSkillName(): str",
         "+getLevel(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-21 职业路径模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_4_2_pathway.png')


def gen_seq_pathway():
    """3.2.4.2 职业路径查询时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['用户', '前端', 'PathwayService', 'PathwayRenderer', '数据库']
    messages = [
        (0, 1, "1. 选择目标岗位"),
        (1, 2, "2. GET /api/career/pathway/{position_id}"),
        (2, 4, "3. 查询路径模板"),
        (4, 2, "4. 返回路径数据"),
        (2, 3, "5. render_phases()"),
        (3, 2, "6. 返回渲染数据"),
        (2, 1, "7. 返回PathwayResponse"),
        (1, 0, "8. 显示职业路径图"),
        (0, 1, "9. 点击节点查看详情"),
        (1, 2, "10. GET /api/career/pathway/node/{id}"),
        (2, 4, "11. 查询节点详情"),
        (4, 2, "12. 返回节点数据"),
        (2, 1, "13. 返回节点信息"),
        (1, 0, "14. 显示节点详情"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-22 职业路径查询时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_4_2_pathway.png')


def gen_class_article():
    """3.2.5.1 文章管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "ContentController",
        ["-content_service: ContentService"],
        ["+list_articles(params): ArticleListResponse",
         "+get_article(article_id): ArticleResponse",
         "+create_article(data): ArticleResponse"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "ContentService",
        ["-db: AsyncSession"],
        ["+get_articles(params): list",
         "+get_article_detail(id): Article",
         "+create_article(data): Article",
         "+toggle_status(id): void"])
    draw_class_box(ax, 10, 7, 3, 2.5, "Article",
        ["+id: int", "+title: str",
         "+content_md: str", "+status: str"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "ArticleRequest",
        ["-title: str", "-content_md: str", "-category_id: int"],
        ["+getTitle(): str",
         "+getContentMd(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "ArticleResponse",
        ["-article_id: int", "-title: str", "-author: str"],
        ["+getArticleId(): int",
         "+getTitle(): str"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-23 文章管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_5_1_article.png')


def gen_seq_article():
    """3.2.5.1 文章发布时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['管理员', '前端', 'ContentController', 'ContentService', '数据库']
    messages = [
        (0, 1, "1. 编写文章内容"),
        (1, 2, "2. POST /api/admin/articles"),
        (2, 3, "3. create_article(data)"),
        (3, 4, "4. 保存文章记录"),
        (4, 3, "5. 返回保存结果"),
        (3, 2, "6. 返回ArticleResponse"),
        (2, 1, "7. 显示发布成功"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-24 文章发布时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_5_1_article.png')


def gen_class_category():
    """3.2.5.2 分类标签管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3, "CategoryController",
        ["-content_service: ContentService"],
        ["+list_categories(): CategoryListResponse",
         "+create_category(data): CategoryResponse",
         "+update_category(id, data): void"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "TagController",
        ["-content_service: ContentService"],
        ["+list_tags(): TagListResponse",
         "+create_tag(data): TagResponse",
         "+delete_tag(id): void"])
    draw_class_box(ax, 10, 7, 3, 2.5, "Category",
        ["+id: int", "+name: str",
         "+parent_id: int", "+sort_order: int"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "Tag",
        ["+id: int", "+name: str",
         "+color: str", "+article_count: int"],
        ["+getName(): str",
         "+getColor(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "CategoryTree",
        ["-root: Category", "-children: list"],
        ["+build_tree(categories): dict",
         "+get_children(parent_id): list"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-25 分类标签管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_5_2_category.png')


def gen_seq_category():
    """3.2.5.2 分类管理时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['管理员', '前端', 'CategoryController', 'ContentService', '数据库']
    messages = [
        (0, 1, "1. 进入分类管理"),
        (1, 2, "2. GET /api/admin/categories"),
        (2, 3, "3. list_categories()"),
        (3, 4, "4. 查询分类列表"),
        (4, 3, "5. 返回分类数据"),
        (3, 2, "6. 返回分类树"),
        (2, 1, "7. 显示分类树"),
        (0, 1, "8. 添加新分类"),
        (1, 2, "9. POST /api/admin/categories"),
        (2, 3, "10. create_category()"),
        (3, 4, "11. 保存分类"),
        (4, 3, "12. 返回结果"),
        (3, 2, "13. 返回成功"),
        (2, 1, "14. 刷新分类树"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-26 分类管理时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_5_2_category.png')


def gen_class_dashboard():
    """3.2.6.1 数据看板类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "DashboardController",
        ["-dashboard_service: DashboardService"],
        ["+get_overview(): DashboardResponse",
         "+get_trends(period): TrendResponse",
         "+get_user_stats(): UserStatsResponse"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "DashboardService",
        ["-db: AsyncSession"],
        ["+get_overview_metrics(): dict",
         "+get_trend_data(period): list",
         "+get_user_statistics(): dict"])
    draw_class_box(ax, 10, 7, 3, 2.5, "DashboardResponse",
        ["-total_users: int", "-total_interviews: int", "-active_rate: float"],
        ["+getTotalUsers(): int",
         "+getTotalInterviews(): int"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "TrendData",
        ["-date: str", "-value: int", "-metric: str"],
        ["+getDate(): str",
         "+getValue(): int"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "UserStats",
        ["-total: int", "-active: int", "-new_today: int"],
        ["+getTotal(): int",
         "+getActive(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-27 数据看板模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_6_1_dashboard.png')


def gen_seq_dashboard():
    """3.2.6.1 数据看板时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['管理员', '前端', 'DashboardController', 'DashboardService', '数据库']
    messages = [
        (0, 1, "1. 进入数据看板"),
        (1, 2, "2. GET /api/admin/dashboard/overview"),
        (2, 3, "3. get_overview_metrics()"),
        (3, 4, "4. 查询统计数据"),
        (4, 3, "5. 返回统计结果"),
        (3, 2, "6. 返回DashboardResponse"),
        (2, 1, "7. 显示核心指标"),
        (0, 1, "8. 切换时间范围"),
        (1, 2, "9. GET /api/admin/dashboard/trends"),
        (2, 3, "10. get_trend_data(period)"),
        (3, 4, "11. 查询趋势数据"),
        (4, 3, "12. 返回趋势列表"),
        (3, 2, "13. 返回TrendResponse"),
        (2, 1, "14. 显示趋势图表"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-28 数据看板时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_6_1_dashboard.png')


def gen_class_question_bank():
    """3.2.6.2 题库管理类图"""
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14); ax.set_ylim(0, 8); ax.axis('off'); ax.set_aspect('equal')
    draw_class_box(ax, 0.5, 7, 4, 3.5, "QuestionBankController",
        ["-question_service: QuestionService"],
        ["+list_questions(params): QuestionListResponse",
         "+create_question(data): QuestionResponse",
         "+batch_import(file): ImportResponse"])
    draw_class_box(ax, 5.5, 7, 3.5, 3, "QuestionService",
        ["-db: AsyncSession"],
        ["+get_questions(params): list",
         "+create_question(data): Question",
         "+batch_import(questions): int"])
    draw_class_box(ax, 10, 7, 3, 2.5, "InterviewQuestion",
        ["+id: int", "+question_text: str",
         "+question_type: str", "+difficulty: int"])
    draw_class_box(ax, 0.5, 3, 3.5, 2.5, "QuestionRequest",
        ["-question_text: str", "-question_type: str", "-difficulty: int"],
        ["+getQuestionText(): str",
         "+getQuestionType(): str"])
    draw_class_box(ax, 5, 3, 3.5, 2.5, "ImportResponse",
        ["-total: int", "-success: int", "-failed: int"],
        ["+getTotal(): int",
         "+getSuccess(): int"])
    ax.annotate("", xy=(5.5, 5.5), xytext=(4.5, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.annotate("", xy=(10, 5.5), xytext=(9, 5.5),
                arrowprops=dict(arrowstyle="->", color='black', lw=1.5))
    ax.set_title('图3-29 题库管理模块类图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'cls_3_2_6_2_question_bank.png')


def gen_seq_question_bank():
    """3.2.6.2 题库管理时序图"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis('off')
    participants = ['管理员', '前端', 'QuestionBankController', 'QuestionService', '数据库']
    messages = [
        (0, 1, "1. 进入题库管理"),
        (1, 2, "2. GET /api/admin/questions"),
        (2, 3, "3. list_questions(params)"),
        (3, 4, "4. 查询题目列表"),
        (4, 3, "5. 返回题目数据"),
        (3, 2, "6. 返回题目列表"),
        (2, 1, "7. 显示题目列表"),
        (0, 1, "8. 批量导入题目"),
        (1, 2, "9. POST /api/admin/questions/import"),
        (2, 3, "10. batch_import(file)"),
        (3, 4, "11. 解析并保存题目"),
        (4, 3, "12. 返回导入结果"),
        (3, 2, "13. 返回ImportResponse"),
        (2, 1, "14. 显示导入结果"),
    ]
    draw_sequence_diagram(ax, participants, messages, 12, 8)
    ax.set_title('图3-30 题库管理时序图', fontsize=12, fontweight='bold', pad=15)
    save_fig(fig, 'seq_3_2_6_2_question_bank.png')


# ==================== 文档构建 ====================

def add_cover_page(doc):
    for _ in range(4):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('专业综合课程设计')
    set_run_font(run, '宋体', 22, bold=True)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('软件需求规格说明书')
    set_run_font(run, '宋体', 18, bold=True)
    for _ in range(3):
        doc.add_paragraph()
    info_table = doc.add_table(rows=6, cols=4)
    info_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    info_data = [
        ['组长姓名', '江盈盈', '学号', '22201410'],
        ['专业', '软件工程', '班级', '222014'],
        ['成员', '22201430 闫叙丞', '', ''],
        ['', '22201411 金人奇', '', ''],
        ['', '22201420 罗城辉', '', ''],
        ['', '22201433 张涛伟', '', ''],
    ]
    for r_idx, row_data in enumerate(info_data):
        for c_idx, val in enumerate(row_data):
            cell = info_table.rows[r_idx].cells[c_idx]
            cell.text = ''
            p = cell.paragraphs[0]
            run = p.add_run(val)
            is_label = bool(c_idx in [0, 2] and val)
            set_run_font(run, '宋体', 12, bold=is_label)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('课题名称：AI模拟面试官与职业规划系统')
    set_run_font(run, '宋体', 12, bold=True)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('指导教师：冯佳琪')
    set_run_font(run, '宋体', 12, bold=True)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('开课学期：2024-2025 第二学期')
    set_run_font(run, '宋体', 12, bold=True)
    doc.add_page_break()


def build_document():
    doc = Document()
    for section in doc.sections:
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)
        section.left_margin = Cm(3.17)
        section.right_margin = Cm(3.17)

    # 封面
    add_cover_page(doc)

    # 目录
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('目录')
    set_run_font(run, '宋体', 16, bold=True)
    doc.add_paragraph()
    toc_items = [
        '1 引言',
        '  1.1 课题的来源、意义和目标',
        '  1.2 读者对象',
        '  1.3 参考文档',
        '  1.4 术语与缩写解释',
        '2 系统功能性需求',
        '  2.1 可行性分析',
        '  2.2 方案比选',
        '3 系统功能性需求',
        '  3.1 系统结构',
        '  3.2 功能模块',
        '    3.2.1 用户管理模块',
        '      3.2.1.1 登录注册功能',
        '      3.2.1.2 个人信息管理功能',
        '      3.2.1.3 用户信息管理功能',
        '    3.2.2 面试引擎模块',
        '      3.2.2.1 面试会话管理功能',
        '      3.2.2.2 智能抽题与答题功能',
        '      3.2.2.3 面试报告生成功能',
        '    3.2.3 简历管理模块',
        '      3.2.3.1 简历录入功能',
        '      3.2.3.2 简历解析与优化功能',
        '    3.2.4 职业发展模块',
        '      3.2.4.1 职业测评功能',
        '      3.2.4.2 职业路径图功能',
        '    3.2.5 内容管理模块',
        '      3.2.5.1 文章管理功能',
        '      3.2.5.2 分类标签管理功能',
        '    3.2.6 运营管理后台模块',
        '      3.2.6.1 数据看板功能',
        '      3.2.6.2 题库管理功能',
        '  3.3 数据库设计',
        '4 系统非功能性需求',
        '  4.1 安全性',
        '  4.2 可靠性',
        '  4.3 互操作性',
        '  4.4 健壮性',
        '  4.5 易使用性',
        '  4.6 可维护性',
        '  4.7 可移植性',
        '  4.8 性能需求',
        '5 实施方案设计',
        '  5.1 技术方案',
        '  5.2 人员安排与分配',
        '6 方案分析与总结',
        '  6.1 方案在社会、健康、安全、法律等方面的影响',
        '  6.2 应承担的相应责任',
    ]
    for item in toc_items:
        p = doc.add_paragraph()
        run = p.add_run(item)
        set_run_font(run, '宋体', 10.5)
    doc.add_page_break()

    # ==================== 1 引言 ====================
    add_heading1(doc, '1 引言')
    add_heading2(doc, '1.1 课题的来源、意义和目标')
    add_body(doc,
        '随着人工智能技术的快速发展，AI大语言模型在教育领域的应用日益广泛。'
        '高校毕业生在求职面试过程中，面临着面试经验不足、缺乏系统化练习渠道、'
        '无法获得专业反馈等痛点。传统的面试准备方式主要依赖于自主练习或参加付费培训班，'
        '存在效率低、成本高、缺乏个性化指导等问题。')
    add_body(doc,
        '因此，开发一款"AI模拟面试官与职业规划系统"，旨在通过整合AI大语言模型能力，'
        '为高校毕业生提供一个智能化、个性化的面试训练与职业规划平台。'
        '系统通过模拟真实面试场景，结合伪2D数字人面试官形象，'
        '实现从面试练习、简历优化到职业发展路径规划的全流程服务，'
        '具有重要的现实意义和应用价值。')
    add_body(doc, '本项目的目标是构建一个基于FastAPI + React的AI模拟面试训练平台，实现以下功能：')
    add_bullet(doc, '提供AI驱动的模拟面试功能，支持多岗位、多难度等级的面试训练')
    add_bullet(doc, '实现伪2D数字人面试官形象，配合Edge TTS语音合成，提供沉浸式面试体验')
    add_bullet(doc, '提供简历解析与优化功能，支持PDF/Word简历文件解析和AI改写建议')
    add_bullet(doc, '提供职业测评功能（霍兰德/MBTI），帮助用户了解自身职业倾向')
    add_bullet(doc, '提供职业路径图功能，展示各岗位的成长路径和技能树')
    add_bullet(doc, '提供多维度AI评估报告，从专业、逻辑、沟通、匹配、抗压五个维度评分')
    add_bullet(doc, '提供运营管理后台，支持内容管理、题库管理、用户管理、数据看板等功能')

    add_heading2(doc, '1.2 读者对象')
    add_body(doc, '本文档的预期读者包括：')
    add_bullet(doc, '项目管理人员：用于了解系统整体架构和开发计划')
    add_bullet(doc, '设计人员：作为详细设计的基础依据')
    add_bullet(doc, '开发人员：指导具体编码实现')
    add_bullet(doc, '测试人员：了解系统架构以制定测试方案')
    add_bullet(doc, '质量保证人员：用于评估设计方案的合理性')

    add_heading2(doc, '1.3 参考文档')
    add_bullet(doc, '《AI模拟面试官与职业规划系统需求规格说明书》v1.2')
    add_bullet(doc, 'FastAPI官方文档（Version 0.100+）')
    add_bullet(doc, 'React 18官方文档')
    add_bullet(doc, 'RESTful API设计指南')
    add_bullet(doc, 'PostgreSQL 15官方文档')
    add_bullet(doc, 'DeepSeek API接口文档')
    add_bullet(doc, 'OpenAPI 3.0规范')
    add_bullet(doc, '项目宪法文件 constitution.md v1.2')

    add_heading2(doc, '1.4 术语与缩写解释')
    add_table(doc, ['术语/缩写', '解释'], [
        ['API', '应用程序编程接口'],
        ['B/S', '浏览器/服务器架构'],
        ['JWT', '基于JSON的开放令牌标准（用于认证）'],
        ['REST', '表述性状态传递（接口设计风格）'],
        ['TTS', 'Text-to-Speech，文本转语音'],
        ['ASR', 'Automatic Speech Recognition，自动语音识别'],
        ['FAISS', 'Facebook AI Similarity Search，向量相似度检索库'],
        ['RAG', 'Retrieval-Augmented Generation，检索增强生成'],
        ['SPA', 'Single Page Application，单页面应用'],
    ])

    # ==================== 2 可行性分析 ====================
    add_heading1(doc, '2 系统功能性需求')
    add_heading2(doc, '2.1 可行性分析')
    add_heading2(doc, '2.1.1 经济可行性分析')
    add_body(doc,
        '本项目在经济上是可行的。开发团队为学生，人力成本较低。'
        '系统采用开源技术栈（FastAPI、React、PostgreSQL等），无需昂贵的商业软件授权费用。'
        'AI服务使用DeepSeek API（已获取API Key），部署使用Render免费层和Supabase免费层（500MB PostgreSQL），'
        '满足零预算硬约束。系统开发完成后可提升高校面试训练效率，长期来看具有显著的应用价值。')
    add_heading2(doc, '2.1.2 技术可行性分析')
    add_body(doc, '本项目在技术上是可行的。')
    add_bullet(doc, '技术栈成熟：采用FastAPI作为后端框架，React 18作为前端框架，PostgreSQL作为数据库')
    add_bullet(doc, 'AI能力可集成：DeepSeek API提供稳定的大语言模型推理能力，Edge TTS提供免费的神经网络语音合成')
    add_bullet(doc, '开发团队能力：开发团队具备Python、FastAPI、React、数据库等相关技术知识和开发经验')
    add_bullet(doc, '现有资源：可利用Supabase免费层进行部署和测试，降低硬件投入成本')
    add_heading2(doc, '2.1.3 法律可行性分析')
    add_body(doc, '本项目在法律上是可行的。')
    add_bullet(doc, '数据隐私：系统将严格遵守国家关于个人信息保护的法律法规，对用户数据进行加密存储和传输')
    add_bullet(doc, '版权问题：系统开发过程中使用开源技术栈，确保知识产权合规性')
    add_bullet(doc, 'AI使用规范：DeepSeek API使用符合其服务条款，不用于商业环境')
    add_heading2(doc, '2.1.4 环境影响因素分析')
    add_body(doc,
        '本项目对环境的影响较小。作为一个软件系统，其主要影响在于服务器运行所需的电力消耗。'
        '在设计和部署时，将考虑采用节能的服务器配置和优化代码，以降低能耗。'
        '系统不存储用户原始录音文件（仅存储ASR识别后的文本），减少数据存储带来的环境负担。')

    add_heading2(doc, '2.2 方案比选')
    add_body(doc, '本项目选择基于FastAPI的B/S架构，并采用前后端分离的开发模式。')
    add_bullet(doc, 'B/S架构优势：用户无需安装客户端，通过浏览器即可访问，方便快捷，易于维护和升级')
    add_bullet(doc, '前后端分离优势：前后端职责分离，有利于团队协作；前端可独立部署；后端API可复用于多端应用')
    add_bullet(doc, 'FastAPI优势：高性能异步框架，自动生成OpenAPI文档，类型安全，开发效率高')
    add_bullet(doc, 'React优势：组件化开发，生态丰富，适合构建复杂交互的单页面应用')
    add_bullet(doc, 'PostgreSQL+Supabase优势：关系型数据库提供数据持久化，Supabase免费层满足零预算需求')
    add_bullet(doc, 'FastAPI单体架构优势：避免微服务复杂度，通过路由模块划分实现逻辑解耦，适合学生项目')

    # ==================== 3 系统功能性需求 ====================
    add_heading1(doc, '3 系统功能性需求')
    add_heading2(doc, '3.1 系统结构')
    add_body(doc,
        '本系统采用经典的三层架构设计，各层职责明确：表现层（前端React应用）、'
        '业务逻辑层（FastAPI后端服务）、数据访问层（PostgreSQL数据库 + FAISS向量索引）。'
        '系统通过RESTful API实现前后端交互，通过HTTPS调用外部AI服务（DeepSeek API、Edge TTS）。')
    add_image(doc, os.path.join(DOCS_DIR, 'class_diagram_auth.png'),
              '图3-1 系统架构示意图', 5.0)
    add_body(doc, '架构特点：')
    add_bullet(doc, '前后端分离：React前端 + FastAPI后端，通过REST API交互，前端可独立部署')
    add_bullet(doc, '单体应用 + 模块化：FastAPI单体部署，按业务划分路由模块（auth/interview/content/career/admin）')
    add_bullet(doc, 'JWT无状态认证：滑动窗口自动续期（剩余<3天），用户端/管理端角色隔离')
    add_bullet(doc, 'AI服务集成：DeepSeek API（推理）+ Edge TTS（语音），支持降级策略（超时→内存题库兜底）')
    add_bullet(doc, '本地化存储：PostgreSQL主数据库 + FAISS进程内向量索引 + 本地音频存储，零外部依赖')
    add_bullet(doc, '契约优先：OpenAPI 3.0规范文档作为前后端唯一事实来源，API变更必须同步文档')

    # ==================== 3.2 功能模块 ====================
    add_heading2(doc, '3.2 功能模块')
    add_body(doc, '本系统包含六大核心功能模块：用户管理、面试引擎、简历管理、职业发展、内容管理、运营管理后台。')

    # ---------- 3.2.1 用户管理模块 ----------
    add_heading2(doc, '3.2.1 用户管理模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '用户管理模块是整个系统的核心组成部分，主要负责用户身份验证、个人信息维护以及管理员对用户账户的全面管理。'
        '系统支持Web端用户名密码注册登录，运营后台使用固定账号登录，JWT无状态认证。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '登录注册：Web端用户名密码注册登录，bcrypt哈希存储（salt rounds=12）')
    add_bullet(doc, '个人信息管理：用户可修改昵称、头像等个人资料')
    add_bullet(doc, '用户信息管理：管理员可查看用户列表、搜索、禁用/启用、查看详情')

    # 3.2.1.1 登录注册
    add_heading2(doc, '3.2.1.1 登录注册功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'AuthService：负责处理用户注册、登录验证、JWT Token生成与续期')
    add_bullet(doc, 'SecurityService：负责密码哈希（bcrypt）、Token编解码、权限校验')
    add_bullet(doc, 'User：用户实体类，包含id、username、hashed_password、role、is_active等属性')
    add_bullet(doc, 'LoginRequest：登录请求DTO，封装用户名和密码，提供参数校验')
    add_bullet(doc, 'RegisterRequest：注册请求DTO，封装用户名、邮箱、密码，提供参数校验')
    add_bullet(doc, 'TokenResponse：认证响应DTO，包含access_token、token_type、expires_in')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_1_1_login_register.png'), '图3-2 登录注册模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['LoginPage.tsx', 'React', 'apps/admin/src/pages/', '管理后台登录页面'],
        ['auth.py', 'Python', 'apps/api/app/routers/', '用户认证路由'],
        ['auth.py', 'Python', 'apps/api/app/routers/admin/', '管理后台认证路由'],
        ['security.py', 'Python', 'apps/api/app/core/', '安全工具（JWT/bcrypt）'],
        ['auth_service.py', 'Python', 'apps/api/app/services/', '认证业务逻辑'],
        ['user.py', 'Python', 'apps/api/app/models/', '用户数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_1_1_login.png'), '图3-3 登录功能时序图')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_1_1_register.png'), '图3-4 注册功能时序图')

    # 3.2.1.2 个人信息管理
    add_heading2(doc, '3.2.1.2 个人信息管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'UserProfileController：负责处理用户个人信息页面的请求，包括显示当前用户信息和接收修改请求')
    add_bullet(doc, 'UserProfileService：负责处理用户提交的个人信息修改请求，包括数据验证、业务逻辑处理')
    add_bullet(doc, 'User：用户实体类，包含id、username、avatar、role等属性')
    add_bullet(doc, 'ProfileUpdateRequest：个人信息修改请求DTO')
    add_bullet(doc, 'PasswordChangeRequest：密码修改请求DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_1_2_profile.png'), '图3-5 个人信息管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['ProfilePage.tsx', 'React', 'apps/web/src/pages/', '用户个人信息页面'],
        ['auth.py', 'Python', 'apps/api/app/routers/', '用户认证路由（含profile端点）'],
        ['auth_service.py', 'Python', 'apps/api/app/services/', '认证业务逻辑'],
        ['user.py', 'Python', 'apps/api/app/models/', '用户数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_1_2_profile.png'), '图3-6 个人信息管理时序图')

    # 3.2.1.3 用户信息管理
    add_heading2(doc, '3.2.1.3 用户信息管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'AdminUserController：负责处理管理员对用户列表的请求、用户详情的查看以及用户管理操作')
    add_bullet(doc, 'AdminUserService：负责处理管理员的用户管理业务逻辑，包括获取用户列表、查询用户详情、执行禁用/启用账户')
    add_bullet(doc, 'User：用户实体类')
    add_bullet(doc, 'UserListResponse：用户列表响应DTO，包含分页信息')
    add_bullet(doc, 'UserDetailResponse：用户详情响应DTO，包含面试次数等统计')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_1_3_admin_user.png'), '图3-7 用户信息管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['UsersPage.tsx', 'React', 'apps/admin/src/pages/', '管理员用户列表页面'],
        ['users.py', 'Python', 'apps/api/app/routers/admin/', '管理员用户管理路由'],
        ['admin_service.py', 'Python', 'apps/api/app/services/', '管理员业务逻辑'],
        ['user.py', 'Python', 'apps/api/app/models/', '用户数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_1_3_admin_user.png'), '图3-8 用户信息管理时序图')

    # ---------- 3.2.2 面试引擎模块 ----------
    add_heading2(doc, '3.2.2 面试引擎模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '面试引擎模块是系统的核心业务模块，负责面试会话的全生命周期管理。'
        '包含会话创建、智能抽题、AI追问、实时评分、面试结束与报告生成等功能。'
        '支持伪2D数字人面试官形象，配合Edge TTS语音合成，提供沉浸式面试体验。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '会话管理：创建面试会话、查询面试记录、获取面试详情')
    add_bullet(doc, '智能抽题：第一题从题库按难度抽取，后续AI生成追问优先，题库抽下一题')
    add_bullet(doc, '追问逻辑：每道原题最多追问2轮，根据回答质量动态调整')
    add_bullet(doc, '评分计算：关键词匹配分×0.4 + 完整度分×0.3 + AI质量分×0.3')
    add_bullet(doc, '动态调压：连续高分升压（L1→L2→L3），连续低分降压')
    add_bullet(doc, '终止条件：用户主动结束 / 题目用完（默认8题）/ 时长上限（30分钟）')
    add_bullet(doc, '降级策略：DeepSeek超时 → 内存题库兜底（60s熔断器）')
    add_bullet(doc, 'TTS语音合成：Edge TTS zh-CN-YunjianNeural，音频驱动数字人动效')

    # 3.2.2.1 面试会话管理
    add_heading2(doc, '3.2.2.1 面试会话管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'InterviewService：面试引擎核心服务，负责会话管理、抽题、评分编排')
    add_bullet(doc, 'SessionManager：会话管理器，负责创建会话、获取活跃会话、FIFO淘汰')
    add_bullet(doc, 'InterviewSession：面试会话实体，存储对话日志和评分')
    add_bullet(doc, 'SessionRequest：会话创建请求DTO')
    add_bullet(doc, 'SessionResponse：会话创建响应DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_2_1_interview_session.png'), '图3-9 面试会话管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['interview.py', 'Python', 'apps/api/app/routers/', '面试路由（6个端点）'],
        ['interview_service.py', 'Python', 'apps/api/app/services/', '面试引擎核心服务'],
        ['interview.py', 'Python', 'apps/api/app/models/', '面试会话数据模型'],
        ['InterviewRoom.tsx', 'React', 'apps/web/src/', '面试房间前端组件'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_2_1_interview_session.png'), '图3-10 面试会话创建时序图')

    # 3.2.2.2 智能抽题与答题
    add_heading2(doc, '3.2.2.2 智能抽题与答题功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'QuestionGenerator：题目生成器，支持题库抽取和AI生成追问')
    add_bullet(doc, 'QuestionBank：题库管理器，按难度和岗位管理题目')
    add_bullet(doc, 'Question：面试题目实体')
    add_bullet(doc, 'FollowUpStrategy：追问策略类，控制追问次数和生成逻辑')
    add_bullet(doc, 'DifficultyAdjuster：难度调节器，实现动态调压')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_2_2_question.png'), '图3-11 智能抽题模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['question.py', 'Python', 'apps/api/app/models/', '面试题目数据模型'],
        ['interview_service.py', 'Python', 'apps/api/app/services/', '面试引擎核心服务'],
        ['prompts.py', 'Python', 'apps/api/app/services/', 'Prompt模板'],
        ['question_bank.json', 'JSON', 'apps/api/app/data/', '内存题库数据'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_2_2_answer.png'), '图3-12 面试答题时序图')

    # 3.2.2.3 面试报告生成
    add_heading2(doc, '3.2.2.3 面试报告生成功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'ReportService：报告服务，负责AI评估报告生成和管理')
    add_bullet(doc, 'ScoringService：评分服务，实现多维度评分计算')
    add_bullet(doc, 'InterviewReport：面试报告实体')
    add_bullet(doc, 'ScoreResult：评分结果DTO')
    add_bullet(doc, 'ReportResponse：报告响应DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_2_3_report.png'), '图3-13 面试报告生成模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['scoring_service.py', 'Python', 'apps/api/app/services/', '评分计算服务'],
        ['report_service.py', 'Python', 'apps/api/app/services/', '报告生成服务'],
        ['interview.py', 'Python', 'apps/api/app/models/', '面试会话数据模型'],
        ['ReportPage.tsx', 'React', 'apps/web/src/pages/', '评估报告页面'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_2_3_end.png'), '图3-14 面试结束时序图')

    # ---------- 3.2.3 简历管理模块 ----------
    add_heading2(doc, '3.2.3 简历管理模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '简历管理模块提供简历录入、解析、优化等全流程服务。'
        '支持手动录入（MVP）和文件解析（二期），使用Python开源库（PyPDF2/python-docx）进行本地解析。'
        '简历优化功能通过AI分析简历内容，提供针对性的改进建议。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '简历录入：支持三个多行文本框手动录入（教育背景、项目经历、技能特长）')
    add_bullet(doc, '简历解析：PDF/Word文件解析，提取关键信息（教育、项目、技能）')
    add_bullet(doc, '简历优化：AI分析简历内容，提供改写建议和改进点说明')
    add_bullet(doc, '求职信生成：根据目标岗位生成个性化求职信')
    add_bullet(doc, '自我介绍稿：根据岗位和时长生成自我介绍稿')

    # 3.2.3.1 简历录入
    add_heading2(doc, '3.2.3.1 简历录入功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'ResumeController：负责处理简历相关的HTTP请求')
    add_bullet(doc, 'ResumeService：简历管理服务，负责简历的CRUD')
    add_bullet(doc, 'Resume：简历实体类，存储教育背景、项目经历、技能特长等')
    add_bullet(doc, 'ResumeRequest：简历录入请求DTO')
    add_bullet(doc, 'ResumeResponse：简历响应DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_3_1_resume_input.png'), '图3-15 简历录入模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['ResumePage.tsx', 'React', 'apps/web/src/pages/', '简历管理页面'],
        ['resume.py', 'Python', 'apps/api/app/routers/', '简历路由'],
        ['resume_service.py', 'Python', 'apps/api/app/services/', '简历业务逻辑'],
        ['resume.py', 'Python', 'apps/api/app/models/', '简历数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_3_1_resume_save.png'), '图3-16 简历保存时序图')

    # 3.2.3.2 简历解析与优化
    add_heading2(doc, '3.2.3.2 简历解析与优化功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'ResumeParserService：简历解析服务，支持PDF和Word格式')
    add_bullet(doc, 'PDFParser：PDF解析器，使用PyPDF2库')
    add_bullet(doc, 'DocxParser：Word解析器，使用python-docx库')
    add_bullet(doc, 'ParsedResume：解析结果DTO')
    add_bullet(doc, 'ResumeOptimizeService：简历优化服务，使用AI分析')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_3_2_resume_parse.png'), '图3-17 简历解析模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['resume_parser_service.py', 'Python', 'apps/api/app/services/resume_parser/', '简历解析服务'],
        ['pdf_parser.py', 'Python', 'apps/api/app/services/resume_parser/', 'PDF解析器'],
        ['docx_parser.py', 'Python', 'apps/api/app/services/resume_parser/', 'Word解析器'],
        ['resume_optimize_service.py', 'Python', 'apps/api/app/services/', '简历优化服务'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_3_2_resume_parse.png'), '图3-18 简历解析时序图')

    # ---------- 3.2.4 职业发展模块 ----------
    add_heading2(doc, '3.2.4 职业发展模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '职业发展模块提供职业测评、职业路径图、AI评估报告等功能。'
        '支持霍兰德（60题）和MBTI（93题）标准量表测评，'
        '提供可视化的职业路径图和技能树，以及5维度AI评估报告。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '职业测评：霍兰德（RIA SEC 60题）和MBTI（93题）标准量表')
    add_bullet(doc, '职业路径图：可视化展示岗位成长路径，支持缩放、节点点击、阶段切换')
    add_bullet(doc, '技能树：展示各岗位所需技能及学习进度')
    add_bullet(doc, 'AI评估报告：5维度评分（专业/逻辑/沟通/匹配/抗压）+ 逐题点评 + 改进建议')
    add_bullet(doc, '降级策略：AI不可用时使用标准量表得分 + 静态模板化建议')

    # 3.2.4.1 职业测评
    add_heading2(doc, '3.2.4.1 职业测评功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'AssessmentService：测评服务，负责量表答题和得分计算')
    add_bullet(doc, 'CareerScoring：测评得分计算，支持霍兰德和MBTI评分')
    add_bullet(doc, 'CareerAssessment：测评实体，存储答题记录和得分')
    add_bullet(doc, 'AssessmentRequest：测评请求DTO')
    add_bullet(doc, 'AssessmentResult：测评结果DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_4_1_assessment.png'), '图3-19 职业测评模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['AssessmentPage.tsx', 'React', 'apps/web/src/pages/', '职业测评页面'],
        ['career.py', 'Python', 'apps/api/app/routers/', '职业发展路由'],
        ['assessment_service.py', 'Python', 'apps/api/app/services/', '测评服务'],
        ['career_scoring.py', 'Python', 'apps/api/app/services/', '测评得分计算'],
        ['career.py', 'Python', 'apps/api/app/models/', '职业发展数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_4_1_assessment.png'), '图3-20 职业测评时序图')

    # 3.2.4.2 职业路径图
    add_heading2(doc, '3.2.4.2 职业路径图功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'PathwayService：路径服务，负责职业路径的查询和生成')
    add_bullet(doc, 'PathwayRenderer：路径渲染器，负责将路径数据转换为可视化格式')
    add_bullet(doc, 'CareerPathway：路径模板实体，存储阶段、节点、技能树')
    add_bullet(doc, 'PathwayResponse：路径响应DTO')
    add_bullet(doc, 'SkillNode：技能节点DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_4_2_pathway.png'), '图3-21 职业路径模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['CareerPathPage.tsx', 'React', 'apps/web/src/pages/', '职业路径图页面'],
        ['career.py', 'Python', 'apps/api/app/routers/', '职业发展路由'],
        ['pathway_service.py', 'Python', 'apps/api/app/services/', '路径服务'],
        ['career.py', 'Python', 'apps/api/app/models/', '职业发展数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_4_2_pathway.png'), '图3-22 职业路径查询时序图')

    # ---------- 3.2.5 内容管理模块 ----------
    add_heading2(doc, '3.2.5 内容管理模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '内容管理模块提供文章管理、分类管理、标签管理、岗位管理等功能。'
        '支持Markdown格式文章编辑，3级分类树，多标签关联。'
        '运营后台提供完整的CRUD操作和发布/下架管理。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '文章管理：文章CRUD、Markdown编辑、发布/下架、精选/置顶')
    add_bullet(doc, '分类管理：3级分类树、排序、启用/禁用')
    add_bullet(doc, '标签管理：标签CRUD、颜色设置、使用统计')
    add_bullet(doc, '岗位管理：岗位CRUD、分类、描述')
    add_bullet(doc, '行业数据：行业薪资数据查询、AI分析')

    # 3.2.5.1 文章管理
    add_heading2(doc, '3.2.5.1 文章管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'ContentController：负责处理文章相关的HTTP请求')
    add_bullet(doc, 'ContentService：内容业务逻辑，负责文章的CRUD和状态管理')
    add_bullet(doc, 'Article：文章实体类')
    add_bullet(doc, 'ArticleRequest：文章请求DTO')
    add_bullet(doc, 'ArticleResponse：文章响应DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_5_1_article.png'), '图3-23 文章管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['ArticlesPage.tsx', 'React', 'apps/web/src/pages/', '文章列表页面'],
        ['ArticleDetailPage.tsx', 'React', 'apps/web/src/pages/', '文章详情页面'],
        ['content.py', 'Python', 'apps/api/app/routers/', '内容路由（用户端）'],
        ['content.py', 'Python', 'apps/api/app/routers/admin/', '内容路由（管理端）'],
        ['content_service.py', 'Python', 'apps/api/app/services/', '内容业务逻辑'],
        ['article.py', 'Python', 'apps/api/app/models/', '文章数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_5_1_article.png'), '图3-24 文章发布时序图')

    # 3.2.5.2 分类标签管理
    add_heading2(doc, '3.2.5.2 分类标签管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'CategoryController：负责处理分类管理的HTTP请求')
    add_bullet(doc, 'TagController：负责处理标签管理的HTTP请求')
    add_bullet(doc, 'Category：分类实体类，支持3级树形结构')
    add_bullet(doc, 'Tag：标签实体类')
    add_bullet(doc, 'CategoryTree：分类树构建器')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_5_2_category.png'), '图3-25 分类标签管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['CategoriesPage.tsx', 'React', 'apps/admin/src/pages/', '分类管理页面'],
        ['TagsPage.tsx', 'React', 'apps/admin/src/pages/', '标签管理页面'],
        ['content.py', 'Python', 'apps/api/app/routers/admin/', '内容管理路由'],
        ['article.py', 'Python', 'apps/api/app/models/', '文章数据模型（含分类标签）'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_5_2_category.png'), '图3-26 分类管理时序图')

    # ---------- 3.2.6 运营管理后台模块 ----------
    add_heading2(doc, '3.2.6 运营管理后台模块')
    add_body(doc, '1. 简介')
    add_body(doc,
        '运营管理后台提供数据看板、用户管理、内容管理、题库管理、面试记录、系统设置等功能。'
        '后台接口统一使用/api/admin/前缀，与用户端完全隔离。'
        '所有后台接口必须校验admin角色，普通用户调用返回403。')
    add_body(doc, '2. 功能列表')
    add_bullet(doc, '数据看板：核心指标统计（用户数、面试数、使用率），趋势图表')
    add_bullet(doc, '用户管理：用户列表、搜索、禁用/启用、查看详情')
    add_bullet(doc, '内容管理：文章/分类/标签CRUD，富文本编辑器，发布/下架')
    add_bullet(doc, '题库管理：题目CRUD，批量导入，分类管理，6种答题形式')
    add_bullet(doc, '面试记录：会话列表、详情查看、评分记录导出')
    add_bullet(doc, '系统设置：系统参数配置管理')
    add_bullet(doc, '操作日志：记录管理员操作（操作人、类型、时间、IP）')

    # 3.2.6.1 数据看板
    add_heading2(doc, '3.2.6.1 数据看板功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'DashboardController：负责处理数据看板相关的HTTP请求')
    add_bullet(doc, 'DashboardService：数据看板服务，负责统计指标计算和趋势数据获取')
    add_bullet(doc, 'DashboardResponse：看板响应DTO，包含核心指标')
    add_bullet(doc, 'TrendData：趋势数据DTO')
    add_bullet(doc, 'UserStats：用户统计DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_6_1_dashboard.png'), '图3-27 数据看板模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['DashboardPage.tsx', 'React', 'apps/admin/src/pages/', '数据看板页面'],
        ['dashboard.py', 'Python', 'apps/api/app/routers/admin/', '数据看板路由'],
        ['dashboard_service.py', 'Python', 'apps/api/app/services/', '数据看板业务逻辑'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_6_1_dashboard.png'), '图3-28 数据看板时序图')

    # 3.2.6.2 题库管理
    add_heading2(doc, '3.2.6.2 题库管理功能')
    add_body(doc, '1. 功能设计描述')
    add_body(doc, '（1）类')
    add_bullet(doc, 'QuestionBankController：负责处理题库管理相关的HTTP请求')
    add_bullet(doc, 'QuestionService：题库业务逻辑，负责题目的CRUD和批量导入')
    add_bullet(doc, 'InterviewQuestion：面试题目实体')
    add_bullet(doc, 'QuestionRequest：题目请求DTO')
    add_bullet(doc, 'ImportResponse：批量导入响应DTO')
    add_body(doc, '（2）类与类之间关系')
    add_image(doc, os.path.join(DOCS_DIR, 'cls_3_2_6_2_question_bank.png'), '图3-29 题库管理模块类图')
    add_body(doc, '（3）文件列表')
    add_table(doc, ['名称', '类型', '存放位置', '说明'], [
        ['QuestionBankPage.tsx', 'React', 'apps/admin/src/pages/', '题库管理页面'],
        ['question_bank.py', 'Python', 'apps/api/app/routers/admin/', '题库管理路由'],
        ['question.py', 'Python', 'apps/api/app/models/', '面试题目数据模型'],
    ])
    add_body(doc, '2. 功能实现说明')
    add_image(doc, os.path.join(DOCS_DIR, 'seq_3_2_6_2_question_bank.png'), '图3-30 题库管理时序图')

    # ==================== 3.3 数据库设计 ====================
    add_heading2(doc, '3.3 数据库设计')
    add_body(doc,
        '系统使用PostgreSQL作为主数据库，SQLAlchemy作为ORM框架。'
        '数据库包含9个核心实体表，通过外键关联构建完整的数据结构体系。'
        '使用Alembic进行数据库版本迁移管理。')
    add_image(doc, os.path.join(DOCS_DIR, 'er_diagram.png'), '图3-31 系统数据库ER图', 6.0)
    add_body(doc, '核心数据表说明：')
    add_table(doc, ['表名', '说明', '主要字段'], [
        ['users', '用户表', 'id, username, hashed_password, role, is_active'],
        ['positions', '岗位表', 'id, title, category, description'],
        ['interview_sessions', '面试会话表', 'id, user_id, position_id, status, final_score'],
        ['interview_questions', '面试题目表', 'id, position_id, question_text, question_type, difficulty'],
        ['resumes', '简历表', 'id, user_id, education, skills, project_exp'],
        ['career_assessments', '职业测评表', 'id, user_id, assessment_type, scores, type_code'],
        ['career_pathways', '职业路径表', 'id, position_id, phases, nodes, skill_tree'],
        ['articles', '文章表', 'id, title, content_md, category_id, status'],
        ['operation_logs', '操作日志表', 'id, user_id, operation_type, target_type'],
    ])

    # ==================== 4 非功能性需求 ====================
    add_heading1(doc, '4 系统非功能性需求')
    add_heading2(doc, '4.1 安全性')
    add_bullet(doc, '用户认证与授权：采用JWT进行无状态身份认证，bcrypt哈希存储密码（salt rounds=12）')
    add_bullet(doc, '角色权限控制：用户端/管理端接口完全隔离，管理端统一/api/admin/前缀，admin角色校验')
    add_bullet(doc, '数据加密：敏感数据（密码、Token、简历文本）日志脱敏，仅打印错误类型与请求ID')
    add_bullet(doc, '防SQL注入：使用SQLAlchemy ORM，所有查询参数化')
    add_bullet(doc, 'CORS配置：严格配置允许的源地址，防止跨域攻击')
    add_bullet(doc, '操作日志：记录管理员操作（操作人、操作类型、操作时间、IP地址）')
    add_heading2(doc, '4.2 可靠性')
    add_bullet(doc, '系统稳定性：FastAPI全局异常处理器统一捕获异常，避免系统崩溃')
    add_bullet(doc, '数据一致性：关键操作通过数据库事务保证原子性')
    add_bullet(doc, '降级策略：DeepSeek API超时 → 内存题库兜底（60s熔断器）；TTS不可用 → 仅返回文本')
    add_bullet(doc, 'AI降级：测评AI不可用 → 标准量表得分 + 静态模板化建议')
    add_heading2(doc, '4.3 互操作性')
    add_bullet(doc, 'API接口：提供RESTful风格的API接口，通过OpenAPI 3.0规范文档约束')
    add_bullet(doc, '数据格式：采用JSON作为数据交换格式')
    add_bullet(doc, '契约优先：docs/openapi.yaml是前后端交互的唯一事实来源')
    add_heading2(doc, '4.4 健壮性')
    add_bullet(doc, '异常处理：统一异常处理机制，6类23码错误码体系')
    add_bullet(doc, '输入校验：Pydantic模型进行请求参数校验')
    add_bullet(doc, '降级方案：AI服务不可用时提供降级路径，保证核心功能可用')
    add_bullet(doc, '面试引擎：FIFO淘汰策略，进行中会话超过上限自动结束最早的')
    add_heading2(doc, '4.5 易使用性')
    add_bullet(doc, '用户界面：React + shadcn/ui组件库，界面简洁直观')
    add_bullet(doc, '响应速度：P95 ≤ 5秒（含AI调用链路）')
    add_bullet(doc, '兼容性：支持主流浏览器（Chrome、Firefox、Edge等）')
    add_bullet(doc, '数字人体验：伪2D数字人面试官，5态状态机 + 全双工打断')
    add_heading2(doc, '4.6 可维护性')
    add_bullet(doc, '代码规范：后端ruff检查零error，前端ESLint零error')
    add_bullet(doc, '模块化设计：按业务功能划分路由模块（auth/interview/content/career/admin）')
    add_bullet(doc, '文档完善：OpenAPI契约文档、spec驱动开发文档、AGENTS.md协作指南')
    add_bullet(doc, '数据库迁移：Alembic迁移脚本可正向/反向执行')
    add_heading2(doc, '4.7 可移植性')
    add_bullet(doc, '环境配置：通过.env文件分离环境配置，支持开发/测试/生产独立配置')
    add_bullet(doc, '容器化部署：Docker容器化，支持跨平台部署')
    add_bullet(doc, '数据库适配：SQLAlchemy ORM支持PostgreSQL/SQLite切换')
    add_heading2(doc, '4.8 性能需求')
    add_bullet(doc, '响应时间：P95 ≤ 5秒（含AI调用链路）')
    add_bullet(doc, '并发处理：FastAPI异步架构支持高并发请求')
    add_bullet(doc, 'AI调用优化：DeepSeek API超时降级 + 60s熔断器')
    add_bullet(doc, '数据库优化：SQLAlchemy异步查询，合理索引设计')
    add_bullet(doc, 'CPU密集任务：bcrypt、FAISS索引构建等卸载到线程池')

    # ==================== 5 实施方案设计 ====================
    add_heading1(doc, '5 实施方案设计')
    add_heading2(doc, '5.1 技术方案')
    add_table(doc, ['层级', '技术选型', '说明'], [
        ['后端框架', 'FastAPI (Python 3.11+)', '高性能异步Web框架'],
        ['前端框架', 'React 18 + Vite', '组件化单页面应用'],
        ['UI组件库', 'shadcn/ui + Tailwind CSS', '现代化UI组件'],
        ['数据库', 'PostgreSQL (Supabase免费层)', '关系型数据库，500MB免费'],
        ['ORM', 'SQLAlchemy 2.0 (异步)', 'Python ORM框架'],
        ['数据库迁移', 'Alembic', '数据库版本管理'],
        ['AI推理', 'DeepSeek API', '大语言模型推理服务'],
        ['语音合成', 'Edge TTS', '微软神经网络语音合成'],
        ['向量检索', 'FAISS (进程内索引)', '向量相似度检索'],
        ['认证', 'JWT (滑动窗口续期)', '无状态身份认证'],
        ['部署', 'Render (免费层)', 'Web应用托管'],
        ['版本控制', 'Git + GitHub', '代码版本管理'],
    ])
    add_heading2(doc, '5.2 人员安排与分配')
    add_table(doc, ['角色', '姓名', '职责'], [
        ['组长/项目经理', '江盈盈', '负责项目整体规划、进度管理、可行性分析、协调沟通'],
        ['成员', '闫叙丞', '负责用户管理模块、课题来源、意义和目标'],
        ['成员', '金人奇', '负责系统概述、开发、测试与运行环境、用户界面设计概述'],
        ['成员', '罗城辉', '负责方案比选、数据库设计概述、综合考虑'],
        ['成员', '张涛伟', '负责系统结构、功能模块设计概要、设计约束'],
    ])

    # ==================== 6 方案分析与总结 ====================
    add_heading1(doc, '6 方案分析与总结')
    add_heading2(doc, '6.1 方案在社会、健康、安全、法律等方面的影响')
    add_bullet(doc, '社会影响：提升高校面试训练数字化水平，帮助毕业生更好地准备求职面试，促进教育公平和资源共享')
    add_bullet(doc, '健康影响：减少纸质材料使用，降低资源消耗，符合环保理念')
    add_bullet(doc, '安全影响：严格遵守数据安全和隐私保护法律法规，保障用户数据安全，不存储用户原始录音文件')
    add_bullet(doc, '法律影响：遵循相关法律法规，使用开源技术栈，确保系统合法合规运行')
    add_heading2(doc, '6.2 应承担的相应责任')
    add_bullet(doc, '数据安全责任：确保用户数据不被泄露、篡改或滥用，密码bcrypt哈希存储，敏感数据日志脱敏')
    add_bullet(doc, '系统稳定性责任：保证系统稳定运行，提供降级策略应对AI服务不可用情况')
    add_bullet(doc, '功能实现责任：确保系统功能符合需求规格说明书的要求，所有API端点与openapi.yaml一一对应')
    add_bullet(doc, '合规性责任：遵守相关法律法规和学校规章制度，零预算硬约束，不引入付费服务')
    add_bullet(doc, '持续改进责任：根据用户反馈和技术发展，持续优化和完善系统')

    # 保存
    doc.save(OUTPUT_PATH)
    print(f"Document saved to: {OUTPUT_PATH}")


if __name__ == '__main__':
    print("Generating all UML diagrams...")
    gen_class_login_register()
    gen_seq_login()
    gen_seq_register()
    gen_class_profile()
    gen_seq_profile()
    gen_class_admin_user()
    gen_seq_admin_user()
    gen_class_interview_session()
    gen_seq_interview_session()
    gen_class_interview_question()
    gen_seq_interview_answer()
    gen_class_interview_report()
    gen_seq_interview_end()
    gen_class_resume_input()
    gen_seq_resume_save()
    gen_class_resume_parse()
    gen_seq_resume_parse()
    gen_class_assessment()
    gen_seq_assessment()
    gen_class_pathway()
    gen_seq_pathway()
    gen_class_article()
    gen_seq_article()
    gen_class_category()
    gen_seq_category()
    gen_class_dashboard()
    gen_seq_dashboard()
    gen_class_question_bank()
    gen_seq_question_bank()
    print("All diagrams generated. Building document...")
    build_document()
    print("Done!")
