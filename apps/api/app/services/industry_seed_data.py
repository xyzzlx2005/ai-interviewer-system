"""行业数据种子数据初始化服务

提供行业数据的静态种子数据，以及数据库初始化方法。
零预算方案下，数据为模拟演示数据，标注数据来源。
"""

from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.industry import (
    IndustryAnalysisCache,
    IndustryDemandData,
    IndustrySalaryData,
    SkillRankingData,
)

# ========== 行业与岗位定义 ==========

INDUSTRIES = {
    "internet": {"name": "互联网", "code": "internet"},
    "ai": {"name": "人工智能", "code": "ai"},
    "finance": {"name": "金融科技", "code": "finance"},
}

POSITIONS = {
    "frontend": {
        "name": "前端开发工程师",
        "code": "frontend",
        "category": "技术",
        "position_id": 1,
        "entry_barrier": 55,
        "growth_potential": 75,
        "work_pressure": 70,
        "core_skills": ["React", "Vue", "TypeScript", "CSS", "JavaScript"],
        "education": "本科",
    },
    "backend": {
        "name": "后端开发工程师",
        "code": "backend",
        "category": "技术",
        "position_id": 2,
        "entry_barrier": 70,
        "growth_potential": 80,
        "work_pressure": 75,
        "core_skills": ["Java", "MySQL", "Spring Boot", "Redis", "分布式系统"],
        "education": "本科",
    },
    "product": {
        "name": "产品经理",
        "code": "product",
        "category": "产品",
        "position_id": 3,
        "entry_barrier": 60,
        "growth_potential": 85,
        "work_pressure": 80,
        "core_skills": ["需求分析", "产品设计", "项目管理", "数据分析", "用户研究"],
        "education": "本科",
    },
    "test": {
        "name": "测试工程师",
        "code": "test",
        "category": "技术",
        "position_id": 4,
        "entry_barrier": 45,
        "growth_potential": 65,
        "work_pressure": 60,
        "core_skills": ["功能测试", "自动化测试", "性能测试", "SQL", "Python"],
        "education": "本科",
    },
    "devops": {
        "name": "运维/DevOps工程师",
        "code": "devops",
        "category": "技术",
        "position_id": 5,
        "entry_barrier": 75,
        "growth_potential": 78,
        "work_pressure": 85,
        "core_skills": ["Linux", "Docker", "Kubernetes", "CI/CD", "监控告警"],
        "education": "本科",
    },
}

CITIES = {
    "beijing": {"name": "北京", "code": "beijing"},
    "shanghai": {"name": "上海", "code": "shanghai"},
    "shenzhen": {"name": "深圳", "code": "shenzhen"},
    "hangzhou": {"name": "杭州", "code": "hangzhou"},
}


# ========== 薪资数据（2021-2025，北京，中位数）==========

SALARY_DATA = {
    # 互联网行业
    ("internet", "frontend", "beijing"): [
        {"year": 2021, "p25": 12, "p50": 18, "p75": 25, "p90": 35},
        {"year": 2022, "p25": 13, "p50": 19, "p75": 27, "p90": 38},
        {"year": 2023, "p25": 12, "p50": 18, "p75": 26, "p90": 36},
        {"year": 2024, "p25": 14, "p50": 20, "p75": 28, "p90": 40},
        {"year": 2025, "p25": 15, "p50": 22, "p75": 30, "p90": 42},
    ],
    ("internet", "backend", "beijing"): [
        {"year": 2021, "p25": 15, "p50": 22, "p75": 30, "p90": 42},
        {"year": 2022, "p25": 16, "p50": 24, "p75": 32, "p90": 45},
        {"year": 2023, "p25": 15, "p50": 23, "p75": 31, "p90": 43},
        {"year": 2024, "p25": 17, "p50": 25, "p75": 34, "p90": 48},
        {"year": 2025, "p25": 18, "p50": 27, "p75": 36, "p90": 50},
    ],
    ("internet", "product", "beijing"): [
        {"year": 2021, "p25": 13, "p50": 20, "p75": 28, "p90": 38},
        {"year": 2022, "p25": 14, "p50": 21, "p75": 29, "p90": 40},
        {"year": 2023, "p25": 13, "p50": 20, "p75": 28, "p90": 38},
        {"year": 2024, "p25": 15, "p50": 22, "p75": 30, "p90": 42},
        {"year": 2025, "p25": 16, "p50": 24, "p75": 32, "p90": 45},
    ],
    ("internet", "test", "beijing"): [
        {"year": 2021, "p25": 10, "p50": 15, "p75": 20, "p90": 28},
        {"year": 2022, "p25": 11, "p50": 16, "p75": 22, "p90": 30},
        {"year": 2023, "p25": 10, "p50": 15, "p75": 21, "p90": 29},
        {"year": 2024, "p25": 12, "p50": 17, "p75": 23, "p90": 32},
        {"year": 2025, "p25": 13, "p50": 18, "p75": 24, "p90": 34},
    ],
    ("internet", "devops", "beijing"): [
        {"year": 2021, "p25": 12, "p50": 18, "p75": 25, "p90": 35},
        {"year": 2022, "p25": 13, "p50": 19, "p75": 26, "p90": 37},
        {"year": 2023, "p25": 13, "p50": 19, "p75": 26, "p90": 36},
        {"year": 2024, "p25": 14, "p50": 20, "p75": 28, "p90": 39},
        {"year": 2025, "p25": 15, "p50": 22, "p75": 30, "p90": 42},
    ],
    # AI 行业
    ("ai", "frontend", "beijing"): [
        {"year": 2021, "p25": 14, "p50": 20, "p75": 28, "p90": 38},
        {"year": 2022, "p25": 16, "p50": 23, "p75": 32, "p90": 44},
        {"year": 2023, "p25": 18, "p50": 26, "p75": 36, "p90": 50},
        {"year": 2024, "p25": 20, "p50": 29, "p75": 40, "p90": 55},
        {"year": 2025, "p25": 22, "p50": 32, "p75": 45, "p90": 62},
    ],
    ("ai", "backend", "beijing"): [
        {"year": 2021, "p25": 18, "p50": 26, "p75": 35, "p90": 48},
        {"year": 2022, "p25": 20, "p50": 29, "p75": 40, "p90": 55},
        {"year": 2023, "p25": 24, "p50": 35, "p75": 48, "p90": 65},
        {"year": 2024, "p25": 28, "p50": 40, "p75": 55, "p90": 75},
        {"year": 2025, "p25": 32, "p50": 45, "p75": 62, "p90": 85},
    ],
    ("ai", "product", "beijing"): [
        {"year": 2021, "p25": 15, "p50": 22, "p75": 30, "p90": 40},
        {"year": 2022, "p25": 17, "p50": 25, "p75": 34, "p90": 46},
        {"year": 2023, "p25": 20, "p50": 29, "p75": 40, "p90": 54},
        {"year": 2024, "p25": 23, "p50": 33, "p75": 45, "p90": 62},
        {"year": 2025, "p25": 26, "p50": 37, "p75": 50, "p90": 68},
    ],
    ("ai", "frontend", "shanghai"): [
        {"year": 2021, "p25": 13, "p50": 19, "p75": 27, "p90": 36},
        {"year": 2022, "p25": 15, "p50": 22, "p75": 31, "p90": 42},
        {"year": 2023, "p25": 17, "p50": 25, "p75": 35, "p90": 48},
        {"year": 2024, "p25": 19, "p50": 28, "p75": 39, "p90": 53},
        {"year": 2025, "p25": 21, "p50": 31, "p75": 44, "p90": 60},
    ],
    ("ai", "backend", "shanghai"): [
        {"year": 2021, "p25": 17, "p50": 25, "p75": 34, "p90": 46},
        {"year": 2022, "p25": 19, "p50": 28, "p75": 39, "p90": 53},
        {"year": 2023, "p25": 23, "p50": 34, "p75": 47, "p90": 63},
        {"year": 2024, "p25": 27, "p50": 39, "p75": 54, "p90": 73},
        {"year": 2025, "p25": 31, "p50": 44, "p75": 61, "p90": 83},
    ],
    ("ai", "product", "shanghai"): [
        {"year": 2021, "p25": 14, "p50": 21, "p75": 29, "p90": 39},
        {"year": 2022, "p25": 16, "p50": 24, "p75": 33, "p90": 45},
        {"year": 2023, "p25": 19, "p50": 28, "p75": 39, "p90": 53},
        {"year": 2024, "p25": 22, "p50": 32, "p75": 44, "p90": 61},
        {"year": 2025, "p25": 25, "p50": 36, "p75": 49, "p90": 67},
    ],
    ("ai", "frontend", "shenzhen"): [
        {"year": 2021, "p25": 13, "p50": 19, "p75": 27, "p90": 37},
        {"year": 2022, "p25": 15, "p50": 22, "p75": 31, "p90": 43},
        {"year": 2023, "p25": 17, "p50": 25, "p75": 35, "p90": 49},
        {"year": 2024, "p25": 19, "p50": 28, "p75": 39, "p90": 54},
        {"year": 2025, "p25": 21, "p50": 31, "p75": 44, "p90": 61},
    ],
    ("ai", "backend", "shenzhen"): [
        {"year": 2021, "p25": 17, "p50": 25, "p75": 34, "p90": 47},
        {"year": 2022, "p25": 19, "p50": 28, "p75": 39, "p90": 54},
        {"year": 2023, "p25": 23, "p50": 34, "p75": 47, "p90": 64},
        {"year": 2024, "p25": 27, "p50": 39, "p75": 54, "p90": 74},
        {"year": 2025, "p25": 31, "p50": 44, "p75": 61, "p90": 84},
    ],
    ("ai", "product", "shenzhen"): [
        {"year": 2021, "p25": 14, "p50": 21, "p75": 29, "p90": 40},
        {"year": 2022, "p25": 16, "p50": 24, "p75": 33, "p90": 46},
        {"year": 2023, "p25": 19, "p50": 28, "p75": 39, "p90": 54},
        {"year": 2024, "p25": 22, "p50": 32, "p75": 44, "p90": 62},
        {"year": 2025, "p25": 25, "p50": 36, "p75": 49, "p90": 68},
    ],
    ("ai", "frontend", "hangzhou"): [
        {"year": 2021, "p25": 12, "p50": 18, "p75": 26, "p90": 35},
        {"year": 2022, "p25": 14, "p50": 21, "p75": 30, "p90": 41},
        {"year": 2023, "p25": 16, "p50": 24, "p75": 34, "p90": 47},
        {"year": 2024, "p25": 18, "p50": 27, "p75": 38, "p90": 52},
        {"year": 2025, "p25": 20, "p50": 30, "p75": 43, "p90": 59},
    ],
    ("ai", "backend", "hangzhou"): [
        {"year": 2021, "p25": 16, "p50": 24, "p75": 33, "p90": 45},
        {"year": 2022, "p25": 18, "p50": 27, "p75": 38, "p90": 52},
        {"year": 2023, "p25": 22, "p50": 33, "p75": 46, "p90": 62},
        {"year": 2024, "p25": 26, "p50": 38, "p75": 53, "p90": 72},
        {"year": 2025, "p25": 30, "p50": 43, "p75": 60, "p90": 82},
    ],
    ("ai", "product", "hangzhou"): [
        {"year": 2021, "p25": 13, "p50": 20, "p75": 28, "p90": 38},
        {"year": 2022, "p25": 15, "p50": 23, "p75": 32, "p90": 44},
        {"year": 2023, "p25": 18, "p50": 27, "p75": 38, "p90": 52},
        {"year": 2024, "p25": 21, "p50": 31, "p75": 43, "p90": 60},
        {"year": 2025, "p25": 24, "p50": 35, "p75": 48, "p90": 66},
    ],
    # 金融科技行业
    ("finance", "frontend", "beijing"): [
        {"year": 2021, "p25": 11, "p50": 17, "p75": 24, "p90": 33},
        {"year": 2022, "p25": 12, "p50": 18, "p75": 25, "p90": 35},
        {"year": 2023, "p25": 12, "p50": 18, "p75": 25, "p90": 34},
        {"year": 2024, "p25": 13, "p50": 19, "p75": 27, "p90": 37},
        {"year": 2025, "p25": 14, "p50": 20, "p75": 28, "p90": 39},
    ],
    ("finance", "backend", "beijing"): [
        {"year": 2021, "p25": 14, "p50": 21, "p75": 29, "p90": 40},
        {"year": 2022, "p25": 15, "p50": 22, "p75": 31, "p90": 43},
        {"year": 2023, "p25": 15, "p50": 23, "p75": 31, "p90": 42},
        {"year": 2024, "p25": 16, "p50": 24, "p75": 33, "p90": 45},
        {"year": 2025, "p25": 17, "p50": 26, "p75": 35, "p90": 48},
    ],
    ("finance", "product", "beijing"): [
        {"year": 2021, "p25": 12, "p50": 19, "p75": 27, "p90": 37},
        {"year": 2022, "p25": 13, "p50": 20, "p75": 28, "p90": 39},
        {"year": 2023, "p25": 13, "p50": 20, "p75": 28, "p90": 38},
        {"year": 2024, "p25": 14, "p50": 21, "p75": 30, "p90": 41},
        {"year": 2025, "p25": 15, "p50": 23, "p75": 32, "p90": 44},
    ],
    ("finance", "test", "beijing"): [
        {"year": 2021, "p25": 9, "p50": 14, "p75": 19, "p90": 26},
        {"year": 2022, "p25": 10, "p50": 15, "p75": 20, "p90": 28},
        {"year": 2023, "p25": 10, "p50": 15, "p75": 20, "p90": 27},
        {"year": 2024, "p25": 11, "p50": 16, "p75": 22, "p90": 30},
        {"year": 2025, "p25": 12, "p50": 17, "p75": 23, "p90": 32},
    ],
    ("finance", "frontend", "shanghai"): [
        {"year": 2021, "p25": 12, "p50": 18, "p75": 25, "p90": 35},
        {"year": 2022, "p25": 13, "p50": 19, "p75": 27, "p90": 37},
        {"year": 2023, "p25": 13, "p50": 19, "p75": 27, "p90": 36},
        {"year": 2024, "p25": 14, "p50": 20, "p75": 28, "p90": 39},
        {"year": 2025, "p25": 15, "p50": 22, "p75": 30, "p90": 41},
    ],
    ("finance", "backend", "shanghai"): [
        {"year": 2021, "p25": 15, "p50": 22, "p75": 31, "p90": 42},
        {"year": 2022, "p25": 16, "p50": 24, "p75": 33, "p90": 45},
        {"year": 2023, "p25": 16, "p50": 24, "p75": 33, "p90": 44},
        {"year": 2024, "p25": 17, "p50": 25, "p75": 35, "p90": 47},
        {"year": 2025, "p25": 18, "p50": 27, "p75": 37, "p90": 50},
    ],
    ("finance", "product", "shanghai"): [
        {"year": 2021, "p25": 13, "p50": 20, "p75": 28, "p90": 39},
        {"year": 2022, "p25": 14, "p50": 21, "p75": 30, "p90": 41},
        {"year": 2023, "p25": 14, "p50": 21, "p75": 30, "p90": 40},
        {"year": 2024, "p25": 15, "p50": 23, "p75": 32, "p90": 43},
        {"year": 2025, "p25": 16, "p50": 24, "p75": 34, "p90": 46},
    ],
    ("finance", "test", "shanghai"): [
        {"year": 2021, "p25": 10, "p50": 15, "p75": 20, "p90": 28},
        {"year": 2022, "p25": 11, "p50": 16, "p75": 22, "p90": 30},
        {"year": 2023, "p25": 11, "p50": 16, "p75": 22, "p90": 29},
        {"year": 2024, "p25": 12, "p50": 17, "p75": 23, "p90": 32},
        {"year": 2025, "p25": 13, "p50": 19, "p75": 25, "p90": 34},
    ],
    ("finance", "frontend", "shenzhen"): [
        {"year": 2021, "p25": 11, "p50": 17, "p75": 24, "p90": 34},
        {"year": 2022, "p25": 12, "p50": 18, "p75": 26, "p90": 36},
        {"year": 2023, "p25": 12, "p50": 18, "p75": 26, "p90": 35},
        {"year": 2024, "p25": 13, "p50": 19, "p75": 27, "p90": 38},
        {"year": 2025, "p25": 14, "p50": 21, "p75": 29, "p90": 40},
    ],
    ("finance", "backend", "shenzhen"): [
        {"year": 2021, "p25": 14, "p50": 21, "p75": 30, "p90": 41},
        {"year": 2022, "p25": 15, "p50": 23, "p75": 32, "p90": 44},
        {"year": 2023, "p25": 15, "p50": 23, "p75": 32, "p90": 43},
        {"year": 2024, "p25": 16, "p50": 24, "p75": 34, "p90": 46},
        {"year": 2025, "p25": 17, "p50": 26, "p75": 36, "p90": 49},
    ],
    ("finance", "product", "shenzhen"): [
        {"year": 2021, "p25": 12, "p50": 19, "p75": 27, "p90": 38},
        {"year": 2022, "p25": 13, "p50": 20, "p75": 29, "p90": 40},
        {"year": 2023, "p25": 13, "p50": 20, "p75": 29, "p90": 39},
        {"year": 2024, "p25": 14, "p50": 22, "p75": 31, "p90": 42},
        {"year": 2025, "p25": 15, "p50": 23, "p75": 33, "p90": 45},
    ],
    ("finance", "test", "shenzhen"): [
        {"year": 2021, "p25": 9, "p50": 14, "p75": 19, "p90": 27},
        {"year": 2022, "p25": 10, "p50": 15, "p75": 21, "p90": 29},
        {"year": 2023, "p25": 10, "p50": 15, "p75": 21, "p90": 28},
        {"year": 2024, "p25": 11, "p50": 16, "p75": 22, "p90": 31},
        {"year": 2025, "p25": 12, "p50": 18, "p75": 24, "p90": 33},
    ],
    ("finance", "frontend", "hangzhou"): [
        {"year": 2021, "p25": 10, "p50": 16, "p75": 23, "p90": 32},
        {"year": 2022, "p25": 11, "p50": 17, "p75": 24, "p90": 34},
        {"year": 2023, "p25": 11, "p50": 17, "p75": 24, "p90": 33},
        {"year": 2024, "p25": 12, "p50": 18, "p75": 26, "p90": 36},
        {"year": 2025, "p25": 13, "p50": 19, "p75": 27, "p90": 38},
    ],
    ("finance", "backend", "hangzhou"): [
        {"year": 2021, "p25": 13, "p50": 20, "p75": 28, "p90": 39},
        {"year": 2022, "p25": 14, "p50": 21, "p75": 30, "p90": 42},
        {"year": 2023, "p25": 14, "p50": 22, "p75": 30, "p90": 41},
        {"year": 2024, "p25": 15, "p50": 23, "p75": 32, "p90": 44},
        {"year": 2025, "p25": 16, "p50": 25, "p75": 34, "p90": 47},
    ],
    ("finance", "product", "hangzhou"): [
        {"year": 2021, "p25": 11, "p50": 18, "p75": 26, "p90": 36},
        {"year": 2022, "p25": 12, "p50": 19, "p75": 27, "p90": 38},
        {"year": 2023, "p25": 12, "p50": 19, "p75": 27, "p90": 37},
        {"year": 2024, "p25": 13, "p50": 20, "p75": 29, "p90": 40},
        {"year": 2025, "p25": 14, "p50": 22, "p75": 31, "p90": 43},
    ],
    ("finance", "test", "hangzhou"): [
        {"year": 2021, "p25": 8, "p50": 13, "p75": 18, "p90": 25},
        {"year": 2022, "p25": 9, "p50": 14, "p75": 19, "p90": 27},
        {"year": 2023, "p25": 9, "p50": 14, "p75": 19, "p90": 26},
        {"year": 2024, "p25": 10, "p50": 15, "p75": 21, "p90": 29},
        {"year": 2025, "p25": 11, "p50": 16, "p75": 22, "p90": 31},
    ],
}


# ========== 需求数据（2021-2025，年度）==========

DEMAND_DATA = {
    ("internet", "frontend", "beijing"): [
        {"period_value": "2021", "demand": 120000, "supply": 100000, "ratio": 1.20, "yoy": 15.0, "qoq": 3.0},
        {"period_value": "2022", "demand": 130000, "supply": 115000, "ratio": 1.13, "yoy": 8.3, "qoq": 2.0},
        {"period_value": "2023", "demand": 110000, "supply": 120000, "ratio": 0.92, "yoy": -15.4, "qoq": -5.0},
        {"period_value": "2024", "demand": 125000, "supply": 115000, "ratio": 1.09, "yoy": 13.6, "qoq": 4.0},
        {"period_value": "2025", "demand": 145000, "supply": 120000, "ratio": 1.21, "yoy": 16.0, "qoq": 5.0},
    ],
    ("internet", "backend", "beijing"): [
        {"period_value": "2021", "demand": 150000, "supply": 130000, "ratio": 1.15, "yoy": 12.0, "qoq": 2.5},
        {"period_value": "2022", "demand": 160000, "supply": 145000, "ratio": 1.10, "yoy": 6.7, "qoq": 1.5},
        {"period_value": "2023", "demand": 140000, "supply": 150000, "ratio": 0.93, "yoy": -12.5, "qoq": -4.0},
        {"period_value": "2024", "demand": 160000, "supply": 145000, "ratio": 1.10, "yoy": 14.3, "qoq": 3.5},
        {"period_value": "2025", "demand": 180000, "supply": 150000, "ratio": 1.20, "yoy": 12.5, "qoq": 4.0},
    ],
    ("internet", "product", "beijing"): [
        {"period_value": "2021", "demand": 50000, "supply": 45000, "ratio": 1.11, "yoy": 10.0, "qoq": 2.0},
        {"period_value": "2022", "demand": 52000, "supply": 50000, "ratio": 1.04, "yoy": 4.0, "qoq": 1.0},
        {"period_value": "2023", "demand": 45000, "supply": 52000, "ratio": 0.87, "yoy": -13.5, "qoq": -3.5},
        {"period_value": "2024", "demand": 50000, "supply": 48000, "ratio": 1.04, "yoy": 11.1, "qoq": 3.0},
        {"period_value": "2025", "demand": 58000, "supply": 50000, "ratio": 1.16, "yoy": 16.0, "qoq": 4.5},
    ],
    ("internet", "test", "beijing"): [
        {"period_value": "2021", "demand": 60000, "supply": 55000, "ratio": 1.09, "yoy": 8.0, "qoq": 2.0},
        {"period_value": "2022", "demand": 62000, "supply": 60000, "ratio": 1.03, "yoy": 3.3, "qoq": 1.0},
        {"period_value": "2023", "demand": 55000, "supply": 62000, "ratio": 0.89, "yoy": -11.3, "qoq": -3.0},
        {"period_value": "2024", "demand": 60000, "supply": 58000, "ratio": 1.03, "yoy": 9.1, "qoq": 2.5},
        {"period_value": "2025", "demand": 68000, "supply": 60000, "ratio": 1.13, "yoy": 13.3, "qoq": 3.5},
    ],
    ("internet", "devops", "beijing"): [
        {"period_value": "2021", "demand": 40000, "supply": 35000, "ratio": 1.14, "yoy": 20.0, "qoq": 5.0},
        {"period_value": "2022", "demand": 48000, "supply": 40000, "ratio": 1.20, "yoy": 20.0, "qoq": 4.5},
        {"period_value": "2023", "demand": 45000, "supply": 42000, "ratio": 1.07, "yoy": -6.3, "qoq": -2.0},
        {"period_value": "2024", "demand": 55000, "supply": 45000, "ratio": 1.22, "yoy": 22.2, "qoq": 5.5},
        {"period_value": "2025", "demand": 65000, "supply": 50000, "ratio": 1.30, "yoy": 18.2, "qoq": 4.0},
    ],
    # AI 行业
    ("ai", "backend", "beijing"): [
        {"period_value": "2021", "demand": 15000, "supply": 10000, "ratio": 1.50, "yoy": 50.0, "qoq": 10.0},
        {"period_value": "2022", "demand": 25000, "supply": 15000, "ratio": 1.67, "yoy": 66.7, "qoq": 12.0},
        {"period_value": "2023", "demand": 45000, "supply": 25000, "ratio": 1.80, "yoy": 80.0, "qoq": 15.0},
        {"period_value": "2024", "demand": 70000, "supply": 35000, "ratio": 2.00, "yoy": 55.6, "qoq": 10.0},
        {"period_value": "2025", "demand": 100000, "supply": 50000, "ratio": 2.00, "yoy": 42.9, "qoq": 8.0},
    ],
    ("ai", "frontend", "beijing"): [
        {"period_value": "2021", "demand": 8000, "supply": 6000, "ratio": 1.33, "yoy": 30.0, "qoq": 6.0},
        {"period_value": "2022", "demand": 12000, "supply": 8000, "ratio": 1.50, "yoy": 50.0, "qoq": 8.0},
        {"period_value": "2023", "demand": 20000, "supply": 12000, "ratio": 1.67, "yoy": 66.7, "qoq": 10.0},
        {"period_value": "2024", "demand": 30000, "supply": 18000, "ratio": 1.67, "yoy": 50.0, "qoq": 7.0},
        {"period_value": "2025", "demand": 42000, "supply": 25000, "ratio": 1.68, "yoy": 40.0, "qoq": 6.0},
    ],
    ("ai", "product", "beijing"): [
        {"period_value": "2021", "demand": 5000, "supply": 3000, "ratio": 1.67, "yoy": 40.0, "qoq": 8.0},
        {"period_value": "2022", "demand": 8000, "supply": 5000, "ratio": 1.60, "yoy": 60.0, "qoq": 10.0},
        {"period_value": "2023", "demand": 15000, "supply": 8000, "ratio": 1.88, "yoy": 87.5, "qoq": 12.0},
        {"period_value": "2024", "demand": 25000, "supply": 12000, "ratio": 2.08, "yoy": 66.7, "qoq": 8.0},
        {"period_value": "2025", "demand": 35000, "supply": 18000, "ratio": 1.94, "yoy": 40.0, "qoq": 5.0},
    ],
    ("ai", "backend", "shanghai"): [
        {"period_value": "2021", "demand": 12000, "supply": 8000, "ratio": 1.50, "yoy": 45.0, "qoq": 9.0},
        {"period_value": "2022", "demand": 20000, "supply": 12000, "ratio": 1.67, "yoy": 66.7, "qoq": 11.0},
        {"period_value": "2023", "demand": 38000, "supply": 22000, "ratio": 1.73, "yoy": 90.0, "qoq": 14.0},
        {"period_value": "2024", "demand": 60000, "supply": 32000, "ratio": 1.88, "yoy": 57.9, "qoq": 9.0},
        {"period_value": "2025", "demand": 85000, "supply": 45000, "ratio": 1.89, "yoy": 41.7, "qoq": 7.0},
    ],
    ("ai", "frontend", "shanghai"): [
        {"period_value": "2021", "demand": 6500, "supply": 5000, "ratio": 1.30, "yoy": 28.0, "qoq": 5.5},
        {"period_value": "2022", "demand": 10000, "supply": 7000, "ratio": 1.43, "yoy": 53.8, "qoq": 7.5},
        {"period_value": "2023", "demand": 17000, "supply": 10500, "ratio": 1.62, "yoy": 70.0, "qoq": 9.5},
        {"period_value": "2024", "demand": 26000, "supply": 16000, "ratio": 1.63, "yoy": 52.9, "qoq": 6.5},
        {"period_value": "2025", "demand": 37000, "supply": 22000, "ratio": 1.68, "yoy": 42.3, "qoq": 5.5},
    ],
    ("ai", "product", "shanghai"): [
        {"period_value": "2021", "demand": 4000, "supply": 2500, "ratio": 1.60, "yoy": 38.0, "qoq": 7.5},
        {"period_value": "2022", "demand": 6500, "supply": 4200, "ratio": 1.55, "yoy": 62.5, "qoq": 9.5},
        {"period_value": "2023", "demand": 12500, "supply": 7000, "ratio": 1.79, "yoy": 92.3, "qoq": 11.5},
        {"period_value": "2024", "demand": 21000, "supply": 10500, "ratio": 2.00, "yoy": 68.0, "qoq": 7.5},
        {"period_value": "2025", "demand": 30000, "supply": 16000, "ratio": 1.88, "yoy": 42.9, "qoq": 4.5},
    ],
    ("ai", "backend", "shenzhen"): [
        {"period_value": "2021", "demand": 10000, "supply": 7000, "ratio": 1.43, "yoy": 42.0, "qoq": 8.5},
        {"period_value": "2022", "demand": 18000, "supply": 11000, "ratio": 1.64, "yoy": 80.0, "qoq": 10.5},
        {"period_value": "2023", "demand": 35000, "supply": 20000, "ratio": 1.75, "yoy": 94.4, "qoq": 13.0},
        {"period_value": "2024", "demand": 55000, "supply": 30000, "ratio": 1.83, "yoy": 57.1, "qoq": 8.5},
        {"period_value": "2025", "demand": 80000, "supply": 42000, "ratio": 1.90, "yoy": 45.5, "qoq": 6.5},
    ],
    ("ai", "frontend", "shenzhen"): [
        {"period_value": "2021", "demand": 5500, "supply": 4200, "ratio": 1.31, "yoy": 26.0, "qoq": 5.0},
        {"period_value": "2022", "demand": 9000, "supply": 6200, "ratio": 1.45, "yoy": 63.6, "qoq": 7.0},
        {"period_value": "2023", "demand": 16000, "supply": 9800, "ratio": 1.63, "yoy": 77.8, "qoq": 9.0},
        {"period_value": "2024", "demand": 24000, "supply": 15000, "ratio": 1.60, "yoy": 50.0, "qoq": 6.0},
        {"period_value": "2025", "demand": 35000, "supply": 21000, "ratio": 1.67, "yoy": 45.8, "qoq": 5.0},
    ],
    ("ai", "product", "shenzhen"): [
        {"period_value": "2021", "demand": 3500, "supply": 2200, "ratio": 1.59, "yoy": 36.0, "qoq": 7.0},
        {"period_value": "2022", "demand": 6000, "supply": 3800, "ratio": 1.58, "yoy": 71.4, "qoq": 9.0},
        {"period_value": "2023", "demand": 11500, "supply": 6500, "ratio": 1.77, "yoy": 91.7, "qoq": 11.0},
        {"period_value": "2024", "demand": 20000, "supply": 10000, "ratio": 2.00, "yoy": 73.9, "qoq": 7.0},
        {"period_value": "2025", "demand": 29000, "supply": 15000, "ratio": 1.93, "yoy": 45.0, "qoq": 4.0},
    ],
    ("ai", "backend", "hangzhou"): [
        {"period_value": "2021", "demand": 8000, "supply": 5500, "ratio": 1.45, "yoy": 40.0, "qoq": 8.0},
        {"period_value": "2022", "demand": 15000, "supply": 9000, "ratio": 1.67, "yoy": 87.5, "qoq": 10.0},
        {"period_value": "2023", "demand": 30000, "supply": 17000, "ratio": 1.76, "yoy": 100.0, "qoq": 12.5},
        {"period_value": "2024", "demand": 48000, "supply": 26000, "ratio": 1.85, "yoy": 60.0, "qoq": 8.0},
        {"period_value": "2025", "demand": 70000, "supply": 38000, "ratio": 1.84, "yoy": 45.8, "qoq": 6.0},
    ],
    ("ai", "frontend", "hangzhou"): [
        {"period_value": "2021", "demand": 4500, "supply": 3500, "ratio": 1.29, "yoy": 25.0, "qoq": 4.5},
        {"period_value": "2022", "demand": 7500, "supply": 5200, "ratio": 1.44, "yoy": 66.7, "qoq": 6.5},
        {"period_value": "2023", "demand": 14000, "supply": 8500, "ratio": 1.65, "yoy": 86.7, "qoq": 8.5},
        {"period_value": "2024", "demand": 22000, "supply": 13500, "ratio": 1.63, "yoy": 57.1, "qoq": 5.5},
        {"period_value": "2025", "demand": 32000, "supply": 19000, "ratio": 1.68, "yoy": 45.5, "qoq": 4.5},
    ],
    ("ai", "product", "hangzhou"): [
        {"period_value": "2021", "demand": 2800, "supply": 1800, "ratio": 1.56, "yoy": 35.0, "qoq": 6.5},
        {"period_value": "2022", "demand": 5000, "supply": 3200, "ratio": 1.56, "yoy": 78.6, "qoq": 8.5},
        {"period_value": "2023", "demand": 10000, "supply": 5500, "ratio": 1.82, "yoy": 100.0, "qoq": 10.5},
        {"period_value": "2024", "demand": 17500, "supply": 9000, "ratio": 1.94, "yoy": 75.0, "qoq": 6.5},
        {"period_value": "2025", "demand": 25000, "supply": 13500, "ratio": 1.85, "yoy": 42.9, "qoq": 3.8},
    ],
    # 金融科技行业
    ("finance", "backend", "beijing"): [
        {"period_value": "2021", "demand": 80000, "supply": 70000, "ratio": 1.14, "yoy": 12.0, "qoq": 2.5},
        {"period_value": "2022", "demand": 85000, "supply": 78000, "ratio": 1.09, "yoy": 6.3, "qoq": 1.5},
        {"period_value": "2023", "demand": 82000, "supply": 80000, "ratio": 1.03, "yoy": -3.5, "qoq": -1.0},
        {"period_value": "2024", "demand": 90000, "supply": 82000, "ratio": 1.10, "yoy": 9.8, "qoq": 3.0},
        {"period_value": "2025", "demand": 98000, "supply": 85000, "ratio": 1.15, "yoy": 8.9, "qoq": 2.5},
    ],
    ("finance", "frontend", "beijing"): [
        {"period_value": "2021", "demand": 55000, "supply": 50000, "ratio": 1.10, "yoy": 10.0, "qoq": 2.0},
        {"period_value": "2022", "demand": 58000, "supply": 55000, "ratio": 1.05, "yoy": 5.5, "qoq": 1.0},
        {"period_value": "2023", "demand": 55000, "supply": 58000, "ratio": 0.95, "yoy": -5.2, "qoq": -1.5},
        {"period_value": "2024", "demand": 62000, "supply": 57000, "ratio": 1.09, "yoy": 12.7, "qoq": 3.5},
        {"period_value": "2025", "demand": 68000, "supply": 60000, "ratio": 1.13, "yoy": 9.7, "qoq": 2.5},
    ],
    ("finance", "product", "beijing"): [
        {"period_value": "2021", "demand": 35000, "supply": 32000, "ratio": 1.09, "yoy": 8.0, "qoq": 1.5},
        {"period_value": "2022", "demand": 38000, "supply": 36000, "ratio": 1.06, "yoy": 8.6, "qoq": 2.0},
        {"period_value": "2023", "demand": 36000, "supply": 38000, "ratio": 0.95, "yoy": -5.3, "qoq": -1.0},
        {"period_value": "2024", "demand": 40000, "supply": 37000, "ratio": 1.08, "yoy": 11.1, "qoq": 3.0},
        {"period_value": "2025", "demand": 45000, "supply": 40000, "ratio": 1.13, "yoy": 12.5, "qoq": 3.0},
    ],
    ("finance", "test", "beijing"): [
        {"period_value": "2021", "demand": 28000, "supply": 25000, "ratio": 1.12, "yoy": 9.0, "qoq": 2.0},
        {"period_value": "2022", "demand": 30000, "supply": 28000, "ratio": 1.07, "yoy": 7.1, "qoq": 1.5},
        {"period_value": "2023", "demand": 29000, "supply": 30000, "ratio": 0.97, "yoy": -3.3, "qoq": -0.8},
        {"period_value": "2024", "demand": 32000, "supply": 29500, "ratio": 1.08, "yoy": 10.3, "qoq": 2.8},
        {"period_value": "2025", "demand": 35000, "supply": 31000, "ratio": 1.13, "yoy": 9.4, "qoq": 2.2},
    ],
    ("finance", "backend", "shanghai"): [
        {"period_value": "2021", "demand": 85000, "supply": 75000, "ratio": 1.13, "yoy": 11.0, "qoq": 2.2},
        {"period_value": "2022", "demand": 90000, "supply": 82000, "ratio": 1.10, "yoy": 5.9, "qoq": 1.2},
        {"period_value": "2023", "demand": 88000, "supply": 85000, "ratio": 1.04, "yoy": -2.2, "qoq": -0.8},
        {"period_value": "2024", "demand": 95000, "supply": 87000, "ratio": 1.09, "yoy": 8.0, "qoq": 2.5},
        {"period_value": "2025", "demand": 105000, "supply": 90000, "ratio": 1.17, "yoy": 10.5, "qoq": 2.8},
    ],
    ("finance", "frontend", "shanghai"): [
        {"period_value": "2021", "demand": 60000, "supply": 55000, "ratio": 1.09, "yoy": 9.0, "qoq": 1.8},
        {"period_value": "2022", "demand": 63000, "supply": 60000, "ratio": 1.05, "yoy": 5.0, "qoq": 0.8},
        {"period_value": "2023", "demand": 60000, "supply": 63000, "ratio": 0.95, "yoy": -4.8, "qoq": -1.2},
        {"period_value": "2024", "demand": 67000, "supply": 62000, "ratio": 1.08, "yoy": 11.7, "qoq": 3.2},
        {"period_value": "2025", "demand": 74000, "supply": 65000, "ratio": 1.14, "yoy": 10.4, "qoq": 2.6},
    ],
    ("finance", "product", "shanghai"): [
        {"period_value": "2021", "demand": 38000, "supply": 35000, "ratio": 1.09, "yoy": 7.5, "qoq": 1.5},
        {"period_value": "2022", "demand": 41000, "supply": 39000, "ratio": 1.05, "yoy": 7.9, "qoq": 1.8},
        {"period_value": "2023", "demand": 39000, "supply": 41000, "ratio": 0.95, "yoy": -4.9, "qoq": -0.8},
        {"period_value": "2024", "demand": 44000, "supply": 40000, "ratio": 1.10, "yoy": 12.8, "qoq": 3.2},
        {"period_value": "2025", "demand": 49000, "supply": 43000, "ratio": 1.14, "yoy": 11.4, "qoq": 2.8},
    ],
    ("finance", "test", "shanghai"): [
        {"period_value": "2021", "demand": 30000, "supply": 27000, "ratio": 1.11, "yoy": 8.5, "qoq": 1.8},
        {"period_value": "2022", "demand": 32000, "supply": 30000, "ratio": 1.07, "yoy": 6.7, "qoq": 1.3},
        {"period_value": "2023", "demand": 31000, "supply": 32000, "ratio": 0.97, "yoy": -3.1, "qoq": -0.6},
        {"period_value": "2024", "demand": 34500, "supply": 31500, "ratio": 1.10, "yoy": 11.3, "qoq": 3.0},
        {"period_value": "2025", "demand": 38000, "supply": 33500, "ratio": 1.13, "yoy": 10.1, "qoq": 2.3},
    ],
    ("finance", "backend", "shenzhen"): [
        {"period_value": "2021", "demand": 45000, "supply": 40000, "ratio": 1.13, "yoy": 10.0, "qoq": 2.0},
        {"period_value": "2022", "demand": 48000, "supply": 44000, "ratio": 1.09, "yoy": 6.7, "qoq": 1.2},
        {"period_value": "2023", "demand": 46000, "supply": 47000, "ratio": 0.98, "yoy": -4.2, "qoq": -1.0},
        {"period_value": "2024", "demand": 52000, "supply": 47000, "ratio": 1.11, "yoy": 13.0, "qoq": 3.5},
        {"period_value": "2025", "demand": 58000, "supply": 50000, "ratio": 1.16, "yoy": 11.5, "qoq": 2.8},
    ],
    ("finance", "frontend", "shenzhen"): [
        {"period_value": "2021", "demand": 32000, "supply": 29000, "ratio": 1.10, "yoy": 8.5, "qoq": 1.5},
        {"period_value": "2022", "demand": 34000, "supply": 32000, "ratio": 1.06, "yoy": 6.3, "qoq": 0.8},
        {"period_value": "2023", "demand": 32500, "supply": 34000, "ratio": 0.96, "yoy": -4.4, "qoq": -1.2},
        {"period_value": "2024", "demand": 36500, "supply": 33500, "ratio": 1.09, "yoy": 12.3, "qoq": 3.2},
        {"period_value": "2025", "demand": 41000, "supply": 36000, "ratio": 1.14, "yoy": 12.3, "qoq": 2.5},
    ],
    ("finance", "product", "shenzhen"): [
        {"period_value": "2021", "demand": 20000, "supply": 18500, "ratio": 1.08, "yoy": 7.0, "qoq": 1.2},
        {"period_value": "2022", "demand": 22000, "supply": 21000, "ratio": 1.05, "yoy": 10.0, "qoq": 1.5},
        {"period_value": "2023", "demand": 21000, "supply": 22000, "ratio": 0.95, "yoy": -4.5, "qoq": -0.8},
        {"period_value": "2024", "demand": 24000, "supply": 22000, "ratio": 1.09, "yoy": 14.3, "qoq": 3.0},
        {"period_value": "2025", "demand": 27000, "supply": 24000, "ratio": 1.13, "yoy": 12.5, "qoq": 2.5},
    ],
    ("finance", "test", "shenzhen"): [
        {"period_value": "2021", "demand": 16000, "supply": 14500, "ratio": 1.10, "yoy": 7.5, "qoq": 1.5},
        {"period_value": "2022", "demand": 17000, "supply": 16000, "ratio": 1.06, "yoy": 6.3, "qoq": 1.0},
        {"period_value": "2023", "demand": 16500, "supply": 17000, "ratio": 0.97, "yoy": -2.9, "qoq": -0.5},
        {"period_value": "2024", "demand": 18500, "supply": 17000, "ratio": 1.09, "yoy": 12.1, "qoq": 2.8},
        {"period_value": "2025", "demand": 20500, "supply": 18000, "ratio": 1.14, "yoy": 10.8, "qoq": 2.2},
    ],
    ("finance", "backend", "hangzhou"): [
        {"period_value": "2021", "demand": 35000, "supply": 32000, "ratio": 1.09, "yoy": 9.0, "qoq": 1.8},
        {"period_value": "2022", "demand": 38000, "supply": 35500, "ratio": 1.07, "yoy": 8.6, "qoq": 1.5},
        {"period_value": "2023", "demand": 36500, "supply": 37500, "ratio": 0.97, "yoy": -3.9, "qoq": -0.8},
        {"period_value": "2024", "demand": 41000, "supply": 38000, "ratio": 1.08, "yoy": 12.3, "qoq": 3.0},
        {"period_value": "2025", "demand": 46000, "supply": 40500, "ratio": 1.14, "yoy": 12.2, "qoq": 2.8},
    ],
    ("finance", "frontend", "hangzhou"): [
        {"period_value": "2021", "demand": 25000, "supply": 23000, "ratio": 1.09, "yoy": 8.0, "qoq": 1.5},
        {"period_value": "2022", "demand": 27000, "supply": 25500, "ratio": 1.06, "yoy": 8.0, "qoq": 1.2},
        {"period_value": "2023", "demand": 26000, "supply": 27000, "ratio": 0.96, "yoy": -3.7, "qoq": -0.8},
        {"period_value": "2024", "demand": 29500, "supply": 27500, "ratio": 1.07, "yoy": 13.5, "qoq": 3.2},
        {"period_value": "2025", "demand": 33000, "supply": 29500, "ratio": 1.12, "yoy": 11.9, "qoq": 2.5},
    ],
    ("finance", "product", "hangzhou"): [
        {"period_value": "2021", "demand": 15000, "supply": 14000, "ratio": 1.07, "yoy": 6.5, "qoq": 1.2},
        {"period_value": "2022", "demand": 16500, "supply": 15800, "ratio": 1.04, "yoy": 10.0, "qoq": 1.8},
        {"period_value": "2023", "demand": 16000, "supply": 16500, "ratio": 0.97, "yoy": -3.0, "qoq": -0.5},
        {"period_value": "2024", "demand": 18000, "supply": 16500, "ratio": 1.09, "yoy": 12.5, "qoq": 2.8},
        {"period_value": "2025", "demand": 20500, "supply": 18000, "ratio": 1.14, "yoy": 13.9, "qoq": 2.5},
    ],
    ("finance", "test", "hangzhou"): [
        {"period_value": "2021", "demand": 12000, "supply": 11000, "ratio": 1.09, "yoy": 7.0, "qoq": 1.2},
        {"period_value": "2022", "demand": 13000, "supply": 12300, "ratio": 1.06, "yoy": 8.3, "qoq": 1.0},
        {"period_value": "2023", "demand": 12500, "supply": 13000, "ratio": 0.96, "yoy": -3.8, "qoq": -0.5},
        {"period_value": "2024", "demand": 14000, "supply": 13000, "ratio": 1.08, "yoy": 12.0, "qoq": 2.5},
        {"period_value": "2025", "demand": 15800, "supply": 14200, "ratio": 1.11, "yoy": 12.9, "qoq": 2.2},
    ],
}


# ========== 技能热度排行（互联网行业）==========

SKILL_RANKING = {
    "internet": {
        "technical": [
            {"skill": "React", "heat": 95, "yoy": 12, "mention": 85000, "rank": 1},
            {"skill": "TypeScript", "heat": 92, "yoy": 25, "mention": 78000, "rank": 2},
            {"skill": "Python", "heat": 90, "yoy": 18, "mention": 92000, "rank": 3},
            {"skill": "Vue.js", "heat": 88, "yoy": 8, "mention": 65000, "rank": 4},
            {"skill": "Node.js", "heat": 85, "yoy": 10, "mention": 60000, "rank": 5},
            {"skill": "Java", "heat": 82, "yoy": 5, "mention": 70000, "rank": 6},
            {"skill": "Go", "heat": 80, "yoy": 22, "mention": 45000, "rank": 7},
            {"skill": "MySQL", "heat": 78, "yoy": 3, "mention": 55000, "rank": 8},
            {"skill": "Docker", "heat": 75, "yoy": 15, "mention": 42000, "rank": 9},
            {"skill": "Kubernetes", "heat": 72, "yoy": 20, "mention": 35000, "rank": 10},
            {"skill": "Redis", "heat": 70, "yoy": 8, "mention": 38000, "rank": 11},
            {"skill": "Next.js", "heat": 68, "yoy": 30, "mention": 28000, "rank": 12},
            {"skill": "Spring Boot", "heat": 65, "yoy": 2, "mention": 40000, "rank": 13},
            {"skill": "MongoDB", "heat": 62, "yoy": 5, "mention": 25000, "rank": 14},
            {"skill": "GraphQL", "heat": 60, "yoy": 12, "mention": 22000, "rank": 15},
            {"skill": "Webpack", "heat": 58, "yoy": -3, "mention": 30000, "rank": 16},
            {"skill": "Git", "heat": 55, "yoy": 1, "mention": 45000, "rank": 17},
            {"skill": "Linux", "heat": 52, "yoy": 4, "mention": 35000, "rank": 18},
            {"skill": "Tailwind CSS", "heat": 50, "yoy": 35, "mention": 18000, "rank": 19},
            {"skill": "Rust", "heat": 48, "yoy": 28, "mention": 15000, "rank": 20},
        ],
        "soft": [
            {"skill": "沟通协作", "heat": 92, "yoy": 5, "mention": 80000, "rank": 1},
            {"skill": "问题解决", "heat": 90, "yoy": 8, "mention": 75000, "rank": 2},
            {"skill": "学习能力", "heat": 88, "yoy": 10, "mention": 72000, "rank": 3},
            {"skill": "团队合作", "heat": 85, "yoy": 3, "mention": 70000, "rank": 4},
            {"skill": "逻辑思维", "heat": 82, "yoy": 6, "mention": 65000, "rank": 5},
            {"skill": "抗压能力", "heat": 78, "yoy": 8, "mention": 58000, "rank": 6},
            {"skill": "创新思维", "heat": 72, "yoy": 12, "mention": 45000, "rank": 7},
            {"skill": "时间管理", "heat": 70, "yoy": 4, "mention": 42000, "rank": 8},
            {"skill": "领导力", "heat": 65, "yoy": 6, "mention": 30000, "rank": 9},
            {"skill": "英语能力", "heat": 60, "yoy": 2, "mention": 35000, "rank": 10},
        ],
    },
    "ai": {
        "technical": [
            {"skill": "Python", "heat": 98, "yoy": 20, "mention": 95000, "rank": 1},
            {"skill": "PyTorch", "heat": 95, "yoy": 35, "mention": 65000, "rank": 2},
            {"skill": "TensorFlow", "heat": 88, "yoy": 15, "mention": 55000, "rank": 3},
            {"skill": "LangChain", "heat": 92, "yoy": 120, "mention": 45000, "rank": 4},
            {"skill": "Transformer", "heat": 90, "yoy": 45, "mention": 50000, "rank": 5},
            {"skill": "LLM", "heat": 96, "yoy": 200, "mention": 60000, "rank": 6},
            {"skill": "NLP", "heat": 85, "yoy": 25, "mention": 42000, "rank": 7},
            {"skill": "CV/计算机视觉", "heat": 82, "yoy": 18, "mention": 38000, "rank": 8},
            {"skill": "CUDA", "heat": 78, "yoy": 30, "mention": 28000, "rank": 9},
            {"skill": "RAG", "heat": 85, "yoy": 150, "mention": 32000, "rank": 10},
            {"skill": "向量数据库", "heat": 80, "yoy": 180, "mention": 25000, "rank": 11},
            {"skill": "C++", "heat": 75, "yoy": 10, "mention": 35000, "rank": 12},
            {"skill": "机器学习", "heat": 88, "yoy": 12, "mention": 58000, "rank": 13},
            {"skill": "深度学习", "heat": 90, "yoy": 22, "mention": 52000, "rank": 14},
            {"skill": "HuggingFace", "heat": 82, "yoy": 80, "mention": 22000, "rank": 15},
            {"skill": "强化学习", "heat": 70, "yoy": 15, "mention": 18000, "rank": 16},
            {"skill": "Diffusion Model", "heat": 75, "yoy": 60, "mention": 20000, "rank": 17},
            {"skill": "多模态", "heat": 78, "yoy": 90, "mention": 18000, "rank": 18},
            {"skill": "Agent", "heat": 80, "yoy": 200, "mention": 15000, "rank": 19},
            {"skill": "Prompt Engineering", "heat": 72, "yoy": 150, "mention": 12000, "rank": 20},
        ],
        "soft": [
            {"skill": "创新思维", "heat": 95, "yoy": 20, "mention": 50000, "rank": 1},
            {"skill": "问题解决", "heat": 92, "yoy": 15, "mention": 48000, "rank": 2},
            {"skill": "学习能力", "heat": 96, "yoy": 25, "mention": 52000, "rank": 3},
            {"skill": "数学建模", "heat": 88, "yoy": 12, "mention": 40000, "rank": 4},
            {"skill": "沟通协作", "heat": 85, "yoy": 8, "mention": 42000, "rank": 5},
            {"skill": "论文阅读", "heat": 80, "yoy": 15, "mention": 30000, "rank": 6},
            {"skill": "跨领域思维", "heat": 78, "yoy": 18, "mention": 25000, "rank": 7},
            {"skill": "抗压能力", "heat": 75, "yoy": 10, "mention": 28000, "rank": 8},
            {"skill": "团队合作", "heat": 72, "yoy": 5, "mention": 32000, "rank": 9},
            {"skill": "英文读写", "heat": 82, "yoy": 12, "mention": 38000, "rank": 10},
        ],
    },
    "finance": {
        "technical": [
            {"skill": "Java", "heat": 95, "yoy": 5, "mention": 80000, "rank": 1},
            {"skill": "Spring Boot", "heat": 92, "yoy": 8, "mention": 72000, "rank": 2},
            {"skill": "MySQL", "heat": 90, "yoy": 3, "mention": 75000, "rank": 3},
            {"skill": "Python", "heat": 88, "yoy": 15, "mention": 65000, "rank": 4},
            {"skill": "Redis", "heat": 85, "yoy": 10, "mention": 58000, "rank": 5},
            {"skill": "Dubbo", "heat": 80, "yoy": 5, "mention": 45000, "rank": 6},
            {"skill": "RocketMQ", "heat": 78, "yoy": 8, "mention": 42000, "rank": 7},
            {"skill": "Vue.js", "heat": 75, "yoy": 6, "mention": 50000, "rank": 8},
            {"skill": "TypeScript", "heat": 72, "yoy": 20, "mention": 40000, "rank": 9},
            {"skill": "Docker", "heat": 70, "yoy": 12, "mention": 38000, "rank": 10},
            {"skill": "Kubernetes", "heat": 68, "yoy": 18, "mention": 32000, "rank": 11},
            {"skill": "分布式系统", "heat": 82, "yoy": 10, "mention": 48000, "rank": 12},
            {"skill": "高并发", "heat": 85, "yoy": 12, "mention": 52000, "rank": 13},
            {"skill": "金融业务知识", "heat": 90, "yoy": 8, "mention": 60000, "rank": 14},
            {"skill": "风控系统", "heat": 80, "yoy": 15, "mention": 35000, "rank": 15},
            {"skill": "支付系统", "heat": 78, "yoy": 10, "mention": 30000, "rank": 16},
            {"skill": "Go", "heat": 65, "yoy": 25, "mention": 25000, "rank": 17},
            {"skill": "Kafka", "heat": 68, "yoy": 12, "mention": 28000, "rank": 18},
            {"skill": "Elasticsearch", "heat": 62, "yoy": 8, "mention": 22000, "rank": 19},
            {"skill": "数据仓库", "heat": 60, "yoy": 15, "mention": 20000, "rank": 20},
        ],
        "soft": [
            {"skill": "风险意识", "heat": 95, "yoy": 10, "mention": 60000, "rank": 1},
            {"skill": "责任心", "heat": 92, "yoy": 5, "mention": 58000, "rank": 2},
            {"skill": "沟通协作", "heat": 90, "yoy": 6, "mention": 55000, "rank": 3},
            {"skill": "问题解决", "heat": 88, "yoy": 8, "mention": 52000, "rank": 4},
            {"skill": "严谨细致", "heat": 93, "yoy": 7, "mention": 56000, "rank": 5},
            {"skill": "学习能力", "heat": 85, "yoy": 10, "mention": 50000, "rank": 6},
            {"skill": "团队合作", "heat": 82, "yoy": 4, "mention": 48000, "rank": 7},
            {"skill": "抗压能力", "heat": 80, "yoy": 12, "mention": 45000, "rank": 8},
            {"skill": "逻辑思维", "heat": 78, "yoy": 5, "mention": 42000, "rank": 9},
            {"skill": "合规意识", "heat": 88, "yoy": 15, "mention": 40000, "rank": 10},
        ],
    },
}


# ========== 静态行业分析（降级用）==========

STATIC_ANALYSIS = {
    "internet": {
        "current_situation": (
            "互联网行业在经历2022-2023年的调整期后，2024年开始逐步回暖。"
            "从招聘数据来看，2025年整体岗位需求量同比增长约15%，已恢复并超过2022年峰值水平。"
            "前端、后端、产品等核心岗位需求均呈现上升趋势，其中DevOps和AI相关岗位增长最为明显。"
            "行业整体薪资水平稳中有升，技术岗中位薪资年增长率约8-12%。"
            "供需关系从2023年的供过于求转变为供需基本平衡，部分稀缺岗位仍处于人才紧缺状态。"
        ),
        "driving_factors": (
            "1. AI技术浪潮驱动：大模型应用爆发，企业纷纷布局AI产品，带动相关岗位需求激增。\n"
            "2. 产业数字化转型：传统行业数字化改造持续深入，对互联网技术人才需求稳定增长。\n"
            "3. 出海业务扩张：中国互联网企业加速出海，带动国际化人才需求。\n"
            "4. 基础设施升级：云原生、DevOps、大数据等基础设施建设投入增加。\n"
            "5. 政策支持：数字经济发展规划等政策利好，推动行业长期发展。"
        ),
        "future_outlook": (
            "展望未来3-5年，互联网行业将呈现以下发展趋势：\n"
            "1. AI+全行业渗透：几乎所有互联网产品都将接入AI能力，AI工程师需求持续旺盛。\n"
            "2. 前端智能化：AI辅助编程工具普及，前端开发者向AI增强型工程师转型。\n"
            "3. 全栈化趋势：前后端边界模糊，全栈工程师更受青睐。\n"
            "4. 垂直领域深耕：金融、医疗、教育等垂直领域互联网化加速，领域专家价值提升。\n"
            "5. 国际化人才：具备跨文化沟通和海外市场经验的人才将更具竞争力。\n\n"
            "整体来看，互联网行业仍然是最具活力和成长性的行业之一，但对人才的要求也在不断提高。"
        ),
        "risk_warning": (
            "需要关注以下风险因素：\n"
            "1. 技术迭代速度快：技术栈更新换代加速，如不持续学习容易被淘汰。\n"
            "2. 行业周期性波动：互联网行业受宏观经济影响较大，存在周期性裁员风险。\n"
            "3. 竞争加剧：从业者数量增加，中低端岗位竞争激烈，高端人才仍然稀缺。\n"
            "4. 工作强度：部分企业存在996等超时工作现象，需关注工作生活平衡。\n"
            "5. AI替代风险：基础编码工作可能被AI工具部分替代，需向高阶能力升级。\n\n"
            "建议：保持技术敏感度，持续学习新技术，培养跨领域能力，向T型人才发展。"
        ),
    },
    "ai": {
        "current_situation": (
            "人工智能行业正处于爆发式增长期，2023年以来大模型技术突破带动整个行业进入高速发展阶段。"
            "2025年AI相关岗位需求量同比增长超过40%，是增长最快的行业之一。"
            "供需比持续在2:1左右，高端AI人才严重稀缺，薪资水平水涨船高。"
            "AI算法工程师中位薪资已达到45K/月，远超传统互联网岗位。"
            "应用层快速发展，大模型落地场景不断扩展，从NLP到多模态、从对话到Agent，应用边界持续拓展。"
        ),
        "driving_factors": (
            "1. 大模型技术突破：GPT、Claude等大模型能力持续提升，商业化加速落地。\n"
            "2. 产业AI化：各行业积极拥抱AI，从降本增效到创新业务，需求全面开花。\n"
            "3. 国家战略支持：多地出台AI产业扶持政策，算力基础设施建设加速。\n"
            "4. 资本持续投入：AI领域融资活跃，初创企业大量涌现，人才需求旺盛。\n"
            "5. 开源生态繁荣：HuggingFace、LangChain等开源生态降低了AI应用开发门槛。"
        ),
        "future_outlook": (
            "未来3-5年AI行业将继续高速发展，主要趋势包括：\n"
            "1. Agent时代来临：AI Agent将成为下一代人机交互范式，相关人才需求激增。\n"
            "2. 多模态融合：文本、图像、视频、语音多模态大模型成为标配。\n"
            "3. 端侧AI部署：模型轻量化推动AI应用向端侧迁移，端云协同成主流。\n"
            "4. 垂直行业深化：AI在医疗、金融、教育、制造等垂直领域深度落地。\n"
            "5. AI基础设施完善：算力、数据、工具链等基础设施持续升级。\n\n"
            "AI行业前景广阔，但也需要从业者保持快速学习能力，跟上技术发展步伐。"
        ),
        "risk_warning": (
            "需要关注以下风险因素：\n"
            "1. 技术迭代极快：AI领域技术更新以月为单位，学习压力巨大。\n"
            "2. 泡沫风险：行业存在一定泡沫，部分企业可能在洗牌中被淘汰。\n"
            "3. 学历门槛高：高端AI岗位普遍要求硕士以上学历，转行者难度较大。\n"
            "4. 数学基础要求高：算法岗对数学、统计学基础要求高，非科班出身需补基础。\n"
            "5. 不确定性高：AI技术路线可能发生重大变化，押注单一方向有风险。\n\n"
            "建议：打好数学和编程基础，关注前沿进展，动手实践项目，积累实战经验。"
        ),
    },
    "finance": {
        "current_situation": (
            "金融科技行业保持稳健增长，数字化转型持续深入。"
            "银行、证券、保险等传统金融机构加速科技投入，金融科技人才需求稳定。"
            "2025年金融科技岗位需求量同比增长约10%，增速低于AI但高于传统行业。"
            "岗位结构上，后端开发、数据分析、风控算法等岗位需求较大。"
            "薪资水平相对稳定，技术岗中位薪资略低于互联网头部企业，但工作节奏相对平衡。"
        ),
        "driving_factors": (
            "1. 金融数字化转型：传统金融机构全面推进数字化，科技投入持续增加。\n"
            "2. 监管科技发展：合规要求提升带动监管科技（RegTech）需求增长。\n"
            "3. AI+金融应用：智能投顾、智能风控、智能客服等AI应用加速落地。\n"
            "4. 支付与数字货币：数字人民币推广、移动支付创新带来新机遇。\n"
            "5. 金融开放：金融业对外开放加速，国际化金融科技人才需求增加。"
        ),
        "future_outlook": (
            "未来3-5年金融科技行业发展趋势：\n"
            "1. AI深度赋能：AI将在风控、投研、客服等领域深度应用，重塑金融业形态。\n"
            "2. 数据要素价值：数据作为生产要素，数据治理和数据安全重要性提升。\n"
            "3. 监管科技崛起：合规需求驱动监管科技市场快速增长。\n"
            "4. 嵌入式金融：金融服务嵌入各类生活场景，开放银行持续发展。\n"
            "5. 量化与算法交易：量化投资和算法交易规模持续扩大，技术人才需求旺盛。\n\n"
            "金融科技行业兼具金融的稳定性和科技的成长性，是相对稳健的职业选择。"
        ),
        "risk_warning": (
            "需要关注以下风险因素：\n"
            "1. 监管政策变化：金融行业监管严格，政策变化可能影响业务方向。\n"
            "2. 行业周期波动：金融业受宏观经济周期影响，存在周期性波动。\n"
            "3. 合规要求高：金融科技岗位对合规和风控要求高，容错空间小。\n"
            "4. 技术栈相对保守：金融行业技术选型偏保守，前沿技术应用相对滞后。\n"
            "5. 资质要求：部分岗位需要金融相关资质证书，转行需补充金融知识。\n\n"
            "建议：兼顾技术和金融知识，考取相关证书，培养复合型能力。"
        ),
    },
}


# ========== 数据库初始化方法 ==========

async def init_seed_data(db: AsyncSession) -> bool:
    """初始化行业数据种子数据

    如果数据表为空，则插入种子数据。
    返回 True 表示执行了初始化，False 表示数据已存在。
    """
    # 检查是否已有数据
    result = await db.execute(select(IndustrySalaryData).limit(1))
    if result.scalar_one_or_none():
        return False

    # 插入薪资数据
    salary_records = []
    for (industry, position, city), data_list in SALARY_DATA.items():
        for data in data_list:
            salary_records.append(
                IndustrySalaryData(
                    industry_code=industry,
                    position_code=position,
                    city_code=city,
                    year=data["year"],
                    experience_level="mid",
                    p25_salary=data["p25"],
                    p50_salary=data["p50"],
                    p75_salary=data["p75"],
                    p90_salary=data["p90"],
                    sample_size=1000,
                    data_source="static_demo",
                )
            )
    db.add_all(salary_records)

    # 插入需求数据
    demand_records = []
    for (industry, position, city), data_list in DEMAND_DATA.items():
        for data in data_list:
            demand_records.append(
                IndustryDemandData(
                    industry_code=industry,
                    position_code=position,
                    city_code=city,
                    period_type="year",
                    period_value=data["period_value"],
                    demand_count=data["demand"],
                    supply_count=data["supply"],
                    demand_ratio=data["ratio"],
                    yoy_growth=data["yoy"],
                    qoq_growth=data["qoq"],
                )
            )
    db.add_all(demand_records)

    # 插入技能排行数据
    skill_records = []
    stat_date = datetime.now().date()
    for industry_code, categories in SKILL_RANKING.items():
        for category, skills in categories.items():
            for s in skills:
                skill_records.append(
                    SkillRankingData(
                        industry_code=industry_code,
                        skill_name=s["skill"],
                        skill_category=category,
                        heat_score=s["heat"],
                        rank=s["rank"],
                        yoy_growth=s["yoy"],
                        mention_count=s["mention"],
                        stat_date=stat_date,
                    )
                )
    db.add_all(skill_records)

    # 插入降级用静态分析缓存（永久缓存，过期时间设为10年后）
    cache_records = []
    now = datetime.now()
    far_future = now + timedelta(days=365 * 10)
    for industry_code, content in STATIC_ANALYSIS.items():
        import json
        cache_records.append(
            IndustryAnalysisCache(
                cache_key=f"static_{industry_code}",
                industry_code=industry_code,
                position_code=None,
                content=json.dumps(content, ensure_ascii=False),
                is_degraded=True,
                expires_at=far_future,
            )
        )
    db.add_all(cache_records)

    await db.commit()
    return True


def get_industry_name(industry_code: str) -> str:
    """获取行业名称"""
    return INDUSTRIES.get(industry_code, {}).get("name", industry_code)


def get_position_name(position_code: str) -> str:
    """获取岗位名称"""
    return POSITIONS.get(position_code, {}).get("name", position_code)


def get_city_name(city_code: str) -> str:
    """获取城市名称"""
    return CITIES.get(city_code, {}).get("name", city_code)
