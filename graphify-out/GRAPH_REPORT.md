# 知识图谱报告

**项目**: AI模拟面试官与职业规划系统  
**生成时间**: 2026-07-10

## 1. 概览

| 指标 | 数值 |
|------|------|
| 总节点数 | 4257 |
| 总边数 | 8087 |
| 超边数 | 33 |
| 社区数 | 270 |

## 2. 节点类型分布

| 类型 | 数量 | 占比 |
|------|------|------|
| unknown | 4182 | 98.2% |
| requirement | 29 | 0.7% |
| database_table | 12 | 0.3% |
| api_endpoint | 11 | 0.3% |
| service | 8 | 0.2% |
| task | 7 | 0.2% |
| component | 3 | 0.1% |
| concept | 3 | 0.1% |
| package | 1 | 0.0% |
| document | 1 | 0.0% |

## 3. 边类型分布

| 类型 | 数量 | 占比 |
|------|------|------|
| unknown | 8013 | 99.1% |
| EXTRACTED | 69 | 0.9% |
| INFERRED | 5 | 0.1% |

## 4. God Nodes（核心节点 Top 10）

这些节点在图谱中度数最高，是系统的核心概念：

| 排名 | 节点 ID | 类型 | 度数 |
|------|---------|------|------|
| 1 | apps_api_app_core_dependencies_currentuser | unknown | 95 |
| 2 | apps_api_app_core_exceptions_appexception | unknown | 56 |
| 3 | apps_wechat_pages_interview_room_index | unknown | 50 |
| 4 | docs_generate_full_docx | unknown | 43 |
| 5 | apps_api_app_core_exceptions | unknown | 36 |
| 6 | apps_admin_src_components_charts_index | unknown | 34 |
| 7 | apps_api_app_services_admin_content_service_admincontentservice | unknown | 34 |
| 8 | apps_web_src_pages_pathwaypage | unknown | 34 |
| 9 | apps_admin_tsconfig_app_compileroptions | unknown | 33 |
| 10 | apps_web_tsconfig_app_compileroptions | unknown | 33 |

## 5. 核心社区（Top 10）

| 排名 | 社区 ID | 节点数 | 代表节点 |
|------|---------|--------|----------|
| 1 | 85 | 2239 | apps_api_app_core_dependencies_currentus, apps_api_app_core_exceptions_appexceptio, apps_wechat_pages_interview_room_index |
| 2 | 128 | 144 | apps_web_src_pages_pathwaypage, apps_web_src_services_api, apps_web_src_types_pathway |
| 3 | 238 | 103 | _trae_rules_constitution, _trae_specs_admin_init_spec, _trae_specs_admin_p1_readme |
| 4 | 56 | 102 | apps_admin_src_services_content, apps_admin_src_services_questionbank, apps_admin_src_services_api |
| 5 | 235 | 44 | docs_generate_full_docx, docs_generate_full_docx_save_fig, docs_generate_full_docx_draw_sequence_di |
| 6 | 247 | 43 | task_10_web_portal, task_12_industry_data, service_industry_data |
| 7 | 243 | 42 | trae_specs_admin_p1_readme_system_design, api_admin_prefix, trae_specs_admin_p1_07_api_dev_guideline |
| 8 | 19 | 36 | apps_admin_src_components_charts_index, apps_admin_src_components_charts_theme, apps_admin_src_components_charts_basecha |
| 9 | 63 | 36 | apps_admin_tsconfig_app_compileroptions, apps_admin_tsconfig_app, apps_admin_tsconfig_app_compileroptions_ |
| 10 | 222 | 36 | apps_web_tsconfig_app_compileroptions, apps_web_tsconfig_app, apps_web_tsconfig_app_compileroptions_pa |

## 6. 关键发现

### 6.1 架构特点
- **单体架构**: FastAPI 后端 + React 前端 + 微信小程序
- **核心服务**: 面试引擎、AI 服务、TTS 服务、RAG 服务
- **数据存储**: PostgreSQL (Supabase) + FAISS 向量索引

### 6.2 功能模块
- **MVP 核心**: 模拟面试、数字人交互、简历管理、岗位选择
- **二期功能**: 职业测评、简历优化、技巧库、行业数据
- **运营后台**: 用户管理、内容管理、题库管理、数据看板

### 6.3 技术栈
- **后端**: Python 3.11+, FastAPI, SQLAlchemy, Alembic
- **前端**: React 18, TypeScript, Vite, Tailwind CSS
- **AI**: DeepSeek API, Edge TTS, FAISS
- **部署**: Render (免费层) + Supabase (免费层)

## 7. 使用指南

### 7.1 查询图谱
```bash
/graphify query "问题"
```

### 7.2 查找路径
```bash
/graphify path "节点A" "节点B"
```

### 7.3 解释节点
```bash
/graphify explain "节点ID"
```

---

**生成工具**: graphify  
**图谱文件**: `graphify-out/graph.json`  
**可视化**: `graphify-out/graph.html`
