"""Check graphify pipeline status."""
import json
from pathlib import Path

print('=== graphify 流程状态检查 ===\n')

# Step 1: Check AST extraction
ast_file = Path('graphify-out/.graphify_ast.json')
if ast_file.exists():
    ast_data = json.loads(ast_file.read_text(encoding='utf-8'))
    print(f'✓ Step 3 Part A (AST): 完成 - {len(ast_data["nodes"])} nodes, {len(ast_data["edges"])} edges')
else:
    print('✗ Step 3 Part A (AST): 未完成')

# Step 2: Check semantic chunks
valid_chunks = []
invalid_chunks = []
for i in range(1, 13):
    chunk_file = Path(f'graphify-out/.graphify_chunk_{i:02d}.json')
    if chunk_file.exists():
        try:
            chunk_data = json.loads(chunk_file.read_text(encoding='utf-8-sig'))
            if isinstance(chunk_data, list):
                chunk_data = {'nodes': chunk_data, 'edges': [], 'hyperedges': []}
            nodes = len(chunk_data.get('nodes', []))
            edges = len(chunk_data.get('edges', []))
            valid_chunks.append(i)
            print(f'✓ Chunk {i:02d}: {nodes} nodes, {edges} edges')
        except Exception as e:
            invalid_chunks.append((i, str(e)))
            print(f'✗ Chunk {i:02d}: 解析失败 - {str(e)[:50]}')
    else:
        print(f'✗ Chunk {i:02d}: 文件不存在')

print(f'\n✓ Step 3 Part B (Semantic): {len(valid_chunks)}/12 chunks 有效')

# Step 3: Check merged semantic
semantic_file = Path('graphify-out/.graphify_semantic.json')
if semantic_file.exists():
    sem_data = json.loads(semantic_file.read_text(encoding='utf-8-sig'))
    print(f'✓ Step 3 Part C (Merge): 完成 - {len(sem_data.get("nodes", []))} nodes, {len(sem_data.get("edges", []))} edges')
else:
    print('✗ Step 3 Part C (Merge): 未执行')

# Step 4: Check final graph
graph_file = Path('graphify-out/graph.json')
if graph_file.exists():
    graph_data = json.loads(graph_file.read_text(encoding='utf-8'))
    print(f'✓ Step 4 (Build Graph): 完成 - {len(graph_data.get("nodes", []))} nodes, {len(graph_data.get("edges", []))} edges')
else:
    print('✗ Step 4 (Build Graph): 未执行')

# Step 5: Check report
report_file = Path('graphify-out/GRAPH_REPORT.md')
if report_file.exists():
    print(f'✓ Step 5 (Report): 完成')
else:
    print('✗ Step 5 (Report): 未执行')

# Step 6: Check HTML visualization
html_file = Path('graphify-out/graph.html')
if html_file.exists():
    print(f'✓ Step 6 (HTML Viz): 完成')
else:
    print('✗ Step 6 (HTML Viz): 未执行')

print('\n=== 总结 ===')
if graph_file.exists() and report_file.exists() and html_file.exists():
    print('✓ graphify 流程已完成！')
else:
    print('⚠ graphify 流程尚未完成，需要继续执行后续步骤')
