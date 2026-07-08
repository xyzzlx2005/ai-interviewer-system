-- ============================================================
-- AI模拟面试官与职业规划系统 - 数据库表结构
-- 数据库引擎: SQLite (开发) / PostgreSQL (部署)
-- 生成日期: 2026-07-08
-- ============================================================

-- ============================================================
-- 1. 用户模块
-- ============================================================

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    username        VARCHAR(20)     UNIQUE,
    openid          VARCHAR(100)    UNIQUE,
    email           VARCHAR(100)    UNIQUE,
    hashed_password VARCHAR(200),
    nickname        VARCHAR(50)     NOT NULL,
    avatar_url      VARCHAR(500),
    role            VARCHAR(20)     NOT NULL DEFAULT 'user',
    is_active       INTEGER         NOT NULL DEFAULT 1,
    last_login_at   DATETIME,
    last_login_ip   VARCHAR(50),
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_openid ON users(openid);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ============================================================
-- 2. 岗位模块
-- ============================================================

-- 岗位表
CREATE TABLE IF NOT EXISTS positions (
    id          INTEGER         PRIMARY KEY AUTOINCREMENT,
    title       VARCHAR(100)    NOT NULL,
    category    VARCHAR(50)     NOT NULL,
    description TEXT            NOT NULL,
    icon        VARCHAR(50)
);

-- ============================================================
-- 3. 题库模块
-- ============================================================

-- 面试题库表（旧版，保留向后兼容）
CREATE TABLE IF NOT EXISTS question_bank (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    position_id     INTEGER         NOT NULL,
    question_text   TEXT            NOT NULL,
    difficulty      INTEGER         NOT NULL DEFAULT 3,
    question_type   VARCHAR(20)     NOT NULL,
    keywords        TEXT,
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

-- 题目分类表（支持多级树形结构）
CREATE TABLE IF NOT EXISTS question_categories (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(50)     NOT NULL,
    parent_id       INTEGER,
    sort_order      INTEGER         DEFAULT 0,
    level           INTEGER         NOT NULL DEFAULT 1,
    is_active       INTEGER         DEFAULT 1,
    question_count  INTEGER         DEFAULT 0,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES question_categories(id)
);

CREATE INDEX IF NOT EXISTS idx_question_category_parent ON question_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_question_category_sort ON question_categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_question_category_active ON question_categories(is_active);

-- 面试题目表（统一题库）
CREATE TABLE IF NOT EXISTS interview_questions (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    question_type       VARCHAR(20)     NOT NULL DEFAULT 'short_answer',
    interview_type      VARCHAR(20)     NOT NULL DEFAULT '技术题',
    category_id         INTEGER,
    difficulty          INTEGER         NOT NULL DEFAULT 3,
    question_text       TEXT            NOT NULL,
    options             TEXT,
    correct_answer      TEXT,
    explanation         TEXT,
    reference_answer    TEXT,
    keywords            TEXT,
    position_id         INTEGER         NOT NULL,
    is_active           INTEGER         DEFAULT 1,
    sort_order          INTEGER         DEFAULT 0,
    created_by          INTEGER,
    updated_by          INTEGER,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    is_deleted          INTEGER         DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES question_categories(id),
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

CREATE INDEX IF NOT EXISTS idx_iq_category ON interview_questions(category_id);
CREATE INDEX IF NOT EXISTS idx_iq_type ON interview_questions(question_type);
CREATE INDEX IF NOT EXISTS idx_iq_interview_type ON interview_questions(interview_type);
CREATE INDEX IF NOT EXISTS idx_iq_difficulty ON interview_questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_iq_position_difficulty ON interview_questions(position_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_iq_position_interview_type ON interview_questions(position_id, interview_type);
CREATE INDEX IF NOT EXISTS idx_iq_position ON interview_questions(position_id);
CREATE INDEX IF NOT EXISTS idx_iq_active ON interview_questions(is_active);
CREATE INDEX IF NOT EXISTS idx_iq_deleted ON interview_questions(is_deleted);

-- ============================================================
-- 4. 面试模块
-- ============================================================

-- 面试会话表
CREATE TABLE IF NOT EXISTS interview_sessions (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER         NOT NULL,
    position_id     INTEGER         NOT NULL,
    status          VARCHAR(20)     NOT NULL DEFAULT '进行中',
    dialogue_logs   TEXT,
    final_score     INTEGER,
    feedback        TEXT,
    start_time      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    end_time        DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

-- 面试评估报告表
CREATE TABLE IF NOT EXISTS interview_reports (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    session_id          INTEGER         NOT NULL UNIQUE,
    user_id             INTEGER         NOT NULL,
    total_score         INTEGER,
    dimension_scores    TEXT,
    strengths           TEXT,
    weaknesses          TEXT,
    summary             TEXT,
    question_reviews    TEXT,
    improvement_tips    TEXT,
    is_degraded         INTEGER         NOT NULL DEFAULT 0,
    status              VARCHAR(20)     NOT NULL DEFAULT 'generating',
    error_message       TEXT,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES interview_sessions(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================================
-- 5. 简历模块
-- ============================================================

-- 简历表
CREATE TABLE IF NOT EXISTS resumes (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER         NOT NULL UNIQUE,
    education       TEXT            NOT NULL,
    project_exp     TEXT            NOT NULL,
    skills          TEXT            NOT NULL,
    awards          TEXT,
    updated_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 简历优化记录表
CREATE TABLE IF NOT EXISTS resume_optimizations (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id             INTEGER         NOT NULL,
    target_position_id  INTEGER,
    optimize_type       VARCHAR(20)     NOT NULL DEFAULT 'full',
    original_content    TEXT            NOT NULL,
    optimized_content   TEXT            NOT NULL,
    improvements        TEXT,
    overall_suggestions TEXT,
    is_ai_generated     INTEGER         DEFAULT 1,
    is_applied          INTEGER         DEFAULT 0,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (target_position_id) REFERENCES positions(id)
);

CREATE INDEX IF NOT EXISTS idx_ro_user ON resume_optimizations(user_id);

-- 求职信记录表
CREATE TABLE IF NOT EXISTS cover_letter_records (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER         NOT NULL,
    position_id     INTEGER,
    content         TEXT            NOT NULL,
    job_description TEXT,
    style           VARCHAR(20)     NOT NULL DEFAULT 'professional',
    is_ai_generated INTEGER         DEFAULT 1,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

CREATE INDEX IF NOT EXISTS idx_cl_user ON cover_letter_records(user_id);

-- 自我介绍稿记录表
CREATE TABLE IF NOT EXISTS self_intro_records (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER         NOT NULL,
    position_id     INTEGER,
    content         TEXT            NOT NULL,
    duration        VARCHAR(10)     NOT NULL DEFAULT '2min',
    is_ai_generated INTEGER         DEFAULT 1,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

CREATE INDEX IF NOT EXISTS idx_si_user ON self_intro_records(user_id);

-- ============================================================
-- 6. 文章/内容模块
-- ============================================================

-- 文章分类表（支持多级分类树）
CREATE TABLE IF NOT EXISTS article_categories (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(50)     NOT NULL,
    slug            VARCHAR(50)     UNIQUE NOT NULL,
    parent_id       INTEGER,
    description     VARCHAR(200),
    icon            VARCHAR(30),
    sort_order      INTEGER         DEFAULT 0,
    level           INTEGER         NOT NULL,
    is_active       INTEGER         DEFAULT 1,
    article_count   INTEGER         DEFAULT 0,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES article_categories(id)
);

CREATE INDEX IF NOT EXISTS idx_article_category_parent ON article_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_article_category_sort ON article_categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_article_category_active ON article_categories(is_active);

-- 文章主表
CREATE TABLE IF NOT EXISTS articles (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    title           VARCHAR(200)    NOT NULL,
    slug            VARCHAR(200)    UNIQUE,
    summary         VARCHAR(500),
    content_md      TEXT            NOT NULL,
    cover_image     VARCHAR(500),
    category_id     INTEGER         NOT NULL,
    author_id       INTEGER,
    view_count      INTEGER         DEFAULT 0,
    like_count      INTEGER         DEFAULT 0,
    read_time_minutes INTEGER       DEFAULT 5,
    is_featured     INTEGER         DEFAULT 0,
    is_top          INTEGER         DEFAULT 0,
    sort_order      INTEGER         DEFAULT 0,
    status          VARCHAR(20)     DEFAULT 'draft',
    seo_title       VARCHAR(200),
    seo_description VARCHAR(500),
    published_at    DATETIME,
    created_by      INTEGER,
    updated_by      INTEGER,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        DEFAULT CURRENT_TIMESTAMP,
    is_deleted      INTEGER         DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES article_categories(id)
);

CREATE INDEX IF NOT EXISTS idx_article_category ON articles(category_id);
CREATE INDEX IF NOT EXISTS idx_article_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_article_featured ON articles(is_featured);
CREATE INDEX IF NOT EXISTS idx_article_top ON articles(is_top);
CREATE INDEX IF NOT EXISTS idx_article_deleted ON articles(is_deleted);
CREATE INDEX IF NOT EXISTS idx_article_published ON articles(published_at);

-- 文章标签表
CREATE TABLE IF NOT EXISTS article_tags (
    id          INTEGER         PRIMARY KEY AUTOINCREMENT,
    name        VARCHAR(30)     UNIQUE NOT NULL,
    slug        VARCHAR(30)     UNIQUE,
    color       VARCHAR(20)     DEFAULT 'blue',
    use_count   INTEGER         DEFAULT 0,
    created_at  DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME        DEFAULT CURRENT_TIMESTAMP
);

-- 文章-标签多对多关联表
CREATE TABLE IF NOT EXISTS article_tag_relations (
    article_id  INTEGER NOT NULL,
    tag_id      INTEGER NOT NULL,
    PRIMARY KEY (article_id, tag_id),
    FOREIGN KEY (article_id) REFERENCES articles(id),
    FOREIGN KEY (tag_id) REFERENCES article_tags(id)
);

-- ============================================================
-- 7. 职业测评与发展路径模块
-- ============================================================

-- 职业测评表
CREATE TABLE IF NOT EXISTS career_assessments (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id             INTEGER         NOT NULL,
    assessment_type     VARCHAR(20)     NOT NULL,
    status              VARCHAR(20)     NOT NULL DEFAULT 'in_progress',
    current_question    INTEGER         NOT NULL DEFAULT 0,
    answers             TEXT,
    scores              TEXT,
    type_code           VARCHAR(10),
    report_content      TEXT,
    is_degraded         INTEGER         NOT NULL DEFAULT 0,
    report_status       VARCHAR(20)     NOT NULL DEFAULT 'none',
    completed_at        DATETIME,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 职业路径模板表
CREATE TABLE IF NOT EXISTS career_pathways (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    position_id         INTEGER         NOT NULL,
    position_title      VARCHAR(100)    NOT NULL,
    description         TEXT,
    phases              TEXT            NOT NULL DEFAULT '[]',
    nodes               TEXT            NOT NULL DEFAULT '[]',
    skill_tree          TEXT            NOT NULL DEFAULT '[]',
    total_phases        INTEGER         NOT NULL DEFAULT 3,
    total_nodes         INTEGER         NOT NULL DEFAULT 0,
    total_skills        INTEGER         NOT NULL DEFAULT 0,
    difficulty          VARCHAR(20),
    estimated_duration  VARCHAR(50),
    is_active           INTEGER         NOT NULL DEFAULT 1,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (position_id) REFERENCES positions(id)
);

-- 用户路径进度表
CREATE TABLE IF NOT EXISTS user_pathway_progress (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id             INTEGER         NOT NULL,
    pathway_id          INTEGER         NOT NULL,
    current_phase       INTEGER         NOT NULL DEFAULT 0,
    completed_nodes     TEXT            NOT NULL DEFAULT '[]',
    node_progress       TEXT            NOT NULL DEFAULT '{}',
    ai_advice_status    VARCHAR(20)     NOT NULL DEFAULT 'none',
    ai_advice           TEXT,
    is_degraded         INTEGER         NOT NULL DEFAULT 0,
    last_studied_at     DATETIME,
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (pathway_id) REFERENCES career_pathways(id)
);

-- 用户技能学习进度表
CREATE TABLE IF NOT EXISTS user_skill_progress (
    id          INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER         NOT NULL,
    pathway_id  INTEGER         NOT NULL,
    skill_id    VARCHAR(100)    NOT NULL,
    status      VARCHAR(20)     NOT NULL DEFAULT 'not_started',
    progress    INTEGER         NOT NULL DEFAULT 0,
    notes       TEXT,
    completed_at DATETIME,
    created_at  DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME        DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (pathway_id) REFERENCES career_pathways(id)
);

-- ============================================================
-- 8. 行业数据模块
-- ============================================================

-- 行业薪资数据表
CREATE TABLE IF NOT EXISTS industry_salary_data (
    id                  INTEGER         PRIMARY KEY AUTOINCREMENT,
    industry_code       VARCHAR(50)     NOT NULL,
    position_code       VARCHAR(50)     NOT NULL,
    city_code           VARCHAR(50)     NOT NULL,
    year                INTEGER         NOT NULL,
    experience_level    VARCHAR(20)     NOT NULL DEFAULT 'mid',
    p25_salary          NUMERIC(10,2)   NOT NULL,
    p50_salary          NUMERIC(10,2)   NOT NULL,
    p75_salary          NUMERIC(10,2)   NOT NULL,
    p90_salary          NUMERIC(10,2)   NOT NULL,
    sample_size         INTEGER         DEFAULT 0,
    data_source         VARCHAR(50)     DEFAULT 'static',
    created_at          DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_salary_composite ON industry_salary_data(
    industry_code, position_code, city_code, year, experience_level
);

-- 行业需求数据表
CREATE TABLE IF NOT EXISTS industry_demand_data (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    industry_code   VARCHAR(50)     NOT NULL,
    position_code   VARCHAR(50)     NOT NULL,
    city_code       VARCHAR(50)     NOT NULL,
    period_type     VARCHAR(20)     NOT NULL DEFAULT 'year',
    period_value    VARCHAR(20)     NOT NULL,
    demand_count    INTEGER         DEFAULT 0,
    supply_count    INTEGER         DEFAULT 0,
    demand_ratio    NUMERIC(5,2)    DEFAULT 1.0,
    yoy_growth      NUMERIC(5,2)    DEFAULT 0.0,
    qoq_growth      NUMERIC(5,2)    DEFAULT 0.0,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_demand_composite ON industry_demand_data(
    industry_code, position_code, city_code, period_type, period_value
);

-- 技能热度排行数据表
CREATE TABLE IF NOT EXISTS skill_ranking_data (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    industry_code   VARCHAR(50)     NOT NULL,
    skill_name      VARCHAR(100)    NOT NULL,
    skill_category  VARCHAR(20)     NOT NULL DEFAULT 'technical',
    heat_score      NUMERIC(5,2)    DEFAULT 0.0,
    rank            INTEGER         DEFAULT 0,
    yoy_growth      NUMERIC(5,2)    DEFAULT 0.0,
    mention_count   INTEGER         DEFAULT 0,
    stat_date       DATE,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_skill_composite ON skill_ranking_data(
    industry_code, skill_name
);

-- AI 行业分析缓存表
CREATE TABLE IF NOT EXISTS industry_analysis_cache (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    cache_key       VARCHAR(100)    UNIQUE NOT NULL,
    industry_code   VARCHAR(50)     NOT NULL,
    position_code   VARCHAR(50),
    content         TEXT            NOT NULL,
    is_degraded     INTEGER         DEFAULT 0,
    expires_at      DATETIME        NOT NULL,
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_iac_cache_key ON industry_analysis_cache(cache_key);

-- ============================================================
-- 9. 日志模块
-- ============================================================

-- 管理员操作日志表
CREATE TABLE IF NOT EXISTS admin_operation_logs (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    admin_id        INTEGER         NOT NULL,
    operation_type  VARCHAR(50)     NOT NULL,
    target_type     VARCHAR(50),
    target_id       INTEGER,
    detail          TEXT,
    ip_address      VARCHAR(50),
    user_agent      VARCHAR(500),
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aol_admin ON admin_operation_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_aol_type ON admin_operation_logs(operation_type);
CREATE INDEX IF NOT EXISTS idx_aol_target_type ON admin_operation_logs(target_type);
CREATE INDEX IF NOT EXISTS idx_aol_target_id ON admin_operation_logs(target_id);
CREATE INDEX IF NOT EXISTS idx_aol_created ON admin_operation_logs(created_at);

-- 用户操作日志表
CREATE TABLE IF NOT EXISTS user_operation_logs (
    id              INTEGER         PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER         NOT NULL,
    operation_type  VARCHAR(50)     NOT NULL,
    target_type     VARCHAR(50),
    target_id       INTEGER,
    detail          TEXT,
    ip_address      VARCHAR(50),
    user_agent      VARCHAR(500),
    created_at      DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_uol_user ON user_operation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_uol_type ON user_operation_logs(operation_type);
CREATE INDEX IF NOT EXISTS idx_uol_target_type ON user_operation_logs(target_type);
CREATE INDEX IF NOT EXISTS idx_uol_target_id ON user_operation_logs(target_id);
CREATE INDEX IF NOT EXISTS idx_uol_created ON user_operation_logs(created_at);

-- ============================================================
-- 10. 系统设置模块
-- ============================================================

-- 系统设置表
CREATE TABLE IF NOT EXISTS system_settings (
    id          INTEGER         PRIMARY KEY AUTOINCREMENT,
    key         VARCHAR(100)    UNIQUE NOT NULL,
    value       TEXT,
    value_type  VARCHAR(20)     NOT NULL DEFAULT 'string',
    group_name  VARCHAR(50)     NOT NULL DEFAULT 'basic',
    description VARCHAR(500),
    is_system   INTEGER         NOT NULL DEFAULT 0,
    updated_by  INTEGER,
    created_at  DATETIME        DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ss_key ON system_settings(key);
CREATE INDEX IF NOT EXISTS idx_ss_group ON system_settings(group_name);
