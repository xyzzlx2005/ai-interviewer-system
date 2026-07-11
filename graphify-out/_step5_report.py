"""Step 5: Generate GRAPH_REPORT.md."""
import json
from pathlib import Path
from collections import defaultdict

print('=== Step 5: 生成知识图谱报告 ===\n')

# 1. Load graph
graph_file = Path('graphify-out/graph.json')
graph = json.loads(graph_file.read_text(encoding='utf-8'))

nodes = graph['nodes']
edges = graph['edges']
hyperedges = graph.get('hyperedges', [])
metadata = graph.get('metadata', {})

# 2. Analyze node types
node_types = defaultdict(int)
for node in nodes:
    node_type = node.get('type', 'unknown')
    node_types[node_type] += 1

# 3. Analyze edge types
edge_types = defaultdict(int)
for edge in edges:
    edge_type = edge.get('type', 'unknown')
    edge_types[edge_type] += 1

# 4. Get top communities
communities = defaultdict(list)
for node in nodes:
    comm_id = node.get('community', -1)
    if comm_id >= 0:
        communities[comm_id].append(node)

top_communities = sorted(communities.items(), key=lambda x: len(x[1]), reverse=True)[:10]

# 5. Get god nodes (top 10 by degree)
god_nodes = sorted(nodes, key=lambda n: n.get('degree', 0), reverse=True)[:10]

# 6. Generate report
report = f"""# 知识图谱报告

**项目**: AI模拟面试官与职业规划系统  
**生成时间**: 2026-07-10

## 1. 概览

| 指标 | 数值 |
|------|------|
| 总节点数 | {len(nodes)} |
| 总边数 | {len(edges)} |
| 超边数 | {len(hyperedges)} |
| 社区数 | {metadata.get('total_communities', 0)} |

## 2. 节点类型分布

| 类型 | 数量 | 占比 |
|------|------|------|
"""

for node_type, count in sorted(node_types.items(), key=lambda x: x[1], reverse=True)[:15]:
    pct = count / len(nodes) * 100
    report += f"| {node_type} | {count} | {pct:.1f}% |\n"

report += f"""
## 3. 边类型分布

| 类型 | 数量 | 占比 |
|------|------|------|
"""

for edge_type, count in sorted(edge_types.items(), key=lambda x: x[1], reverse=True)[:15]:
    pct = count / len(edges) * 100
    report += f"| {edge_type} | {count} | {pct:.1f}% |\n"

report += f"""
## 4. God Nodes（核心节点 Top 10）

这些节点在图谱中度数最高，是系统的核心概念：

| 排名 | 节点 ID | 类型 | 度数 |
|------|---------|------|------|
"""

for i, node in enumerate(god_nodes, 1):
    node_id = node.get('id', 'unknown')
    node_type = node.get('type', 'unknown')
    degree = node.get('degree', 0)
    report += f"| {i} | {node_id} | {node_type} | {degree} |\n"

report += f"""
## 5. 核心社区（Top 10）

| 排名 | 社区 ID | 节点数 | 代表节点 |
|------|---------|--------|----------|
"""

for i, (comm_id, comm_nodes) in enumerate(top_communities, 1):
    # Get top 3 nodes by degree in this community
    top_nodes = sorted(comm_nodes, key=lambda n: n.get('degree', 0), reverse=True)[:3]
    repr_nodes = ', '.join([n.get('id', 'unknown')[:40] for n in top_nodes])
    report += f"| {i} | {comm_id} | {len(comm_nodes)} | {repr_nodes} |\n"

report += f"""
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
"""

# 7. Save report
report_file = Path('graphify-out/GRAPH_REPORT.md')
report_file.write_text(report, encoding='utf-8')

print(f'✓ 已保存: {report_file.name}')
print(f'  报告长度: {len(report)} 字符')
