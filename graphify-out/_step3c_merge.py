"""Merge AST and semantic extraction results."""
import json
from pathlib import Path

print('=== Step 3 Part C: 合并 AST + 语义提取 ===\n')

# 1. Load AST results
ast_file = Path('graphify-out/.graphify_ast.json')
ast_data = json.loads(ast_file.read_text(encoding='utf-8'))
print(f'AST: {len(ast_data["nodes"])} nodes, {len(ast_data["edges"])} edges')

# 2. Load and merge all semantic chunks
semantic_nodes = []
semantic_edges = []
semantic_hyperedges = []
total_input_tokens = 0
total_output_tokens = 0

for i in range(1, 13):
    chunk_file = Path(f'graphify-out/.graphify_chunk_{i:02d}.json')
    if not chunk_file.exists():
        print(f'  Chunk {i:02d}: 不存在，跳过')
        continue
    
    try:
        chunk_data = json.loads(chunk_file.read_text(encoding='utf-8-sig'))
        
        # Handle both dict and list formats
        if isinstance(chunk_data, list):
            chunk_data = {
                'nodes': chunk_data,
                'edges': [],
                'hyperedges': [],
                'input_tokens': 0,
                'output_tokens': 0
            }
        
        nodes = chunk_data.get('nodes', [])
        edges = chunk_data.get('edges', [])
        hyperedges = chunk_data.get('hyperedges', [])
        input_tokens = chunk_data.get('input_tokens', 0)
        output_tokens = chunk_data.get('output_tokens', 0)
        
        semantic_nodes.extend(nodes)
        semantic_edges.extend(edges)
        semantic_hyperedges.extend(hyperedges)
        total_input_tokens += input_tokens
        total_output_tokens += output_tokens
        
        print(f'  Chunk {i:02d}: {len(nodes)} nodes, {len(edges)} edges, {len(hyperedges)} hyperedges')
    except Exception as e:
        print(f'  Chunk {i:02d}: 解析失败 - {str(e)[:60]}')

print(f'\n语义提取总计: {len(semantic_nodes)} nodes, {len(semantic_edges)} edges, {len(semantic_hyperedges)} hyperedges')
print(f'Token 使用: input={total_input_tokens}, output={total_output_tokens}')

# 3. Merge AST and semantic (deduplicate by id)
merged_nodes = {}
merged_edges = {}

# Add AST nodes first
for node in ast_data['nodes']:
    node_id = node.get('id')
    if node_id:
        merged_nodes[node_id] = node

# Add semantic nodes (skip if already exists)
for node in semantic_nodes:
    node_id = node.get('id')
    if node_id and node_id not in merged_nodes:
        merged_nodes[node_id] = node

# Add AST edges
for edge in ast_data['edges']:
    edge_key = (edge.get('source'), edge.get('target'), edge.get('type'))
    merged_edges[edge_key] = edge

# Add semantic edges (skip if already exists)
for edge in semantic_edges:
    edge_key = (edge.get('source'), edge.get('target'), edge.get('type'))
    if edge_key not in merged_edges:
        merged_edges[edge_key] = edge

# 4. Create merged semantic file
merged_semantic = {
    'nodes': semantic_nodes,
    'edges': semantic_edges,
    'hyperedges': semantic_hyperedges,
    'input_tokens': total_input_tokens,
    'output_tokens': total_output_tokens
}

semantic_file = Path('graphify-out/.graphify_semantic.json')
semantic_file.write_text(json.dumps(merged_semantic, indent=2, ensure_ascii=False), encoding='utf-8')
print(f'\n✓ 已保存合并的语义结果: {semantic_file.name}')

# 5. Create final merged result
final_merged = {
    'nodes': list(merged_nodes.values()),
    'edges': list(merged_edges.values()),
    'hyperedges': semantic_hyperedges,
    'metadata': {
        'ast_nodes': len(ast_data['nodes']),
        'ast_edges': len(ast_data['edges']),
        'semantic_nodes': len(semantic_nodes),
        'semantic_edges': len(semantic_edges),
        'semantic_hyperedges': len(semantic_hyperedges),
        'merged_nodes': len(merged_nodes),
        'merged_edges': len(merged_edges),
        'total_input_tokens': total_input_tokens,
        'total_output_tokens': total_output_tokens
    }
}

merged_file = Path('graphify-out/.graphify_merged.json')
merged_file.write_text(json.dumps(final_merged, indent=2, ensure_ascii=False), encoding='utf-8')

print(f'\n=== 合并完成 ===')
print(f'最终结果: {len(merged_nodes)} nodes, {len(merged_edges)} edges, {len(semantic_hyperedges)} hyperedges')
print(f'✓ 已保存: {merged_file.name}')
