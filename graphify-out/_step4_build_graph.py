"""Step 4: Build final graph.json with community detection."""
import json
from pathlib import Path
from collections import defaultdict

print('=== Step 4: 构建最终知识图谱 ===\n')

# 1. Load merged data
merged_file = Path('graphify-out/.graphify_merged.json')
merged_data = json.loads(merged_file.read_text(encoding='utf-8'))

nodes = merged_data['nodes']
edges = merged_data['edges']
hyperedges = merged_data.get('hyperedges', [])

print(f'输入: {len(nodes)} nodes, {len(edges)} edges, {len(hyperedges)} hyperedges')

# 2. Build adjacency list for community detection
adj = defaultdict(set)
node_ids = {n['id'] for n in nodes if 'id' in n}

for edge in edges:
    src = edge.get('source')
    tgt = edge.get('target')
    if src in node_ids and tgt in node_ids:
        adj[src].add(tgt)
        adj[tgt].add(src)

# 3. Simple community detection (connected components)
visited = set()
communities = []

def bfs(start):
    component = []
    queue = [start]
    while queue:
        node = queue.pop(0)
        if node not in visited:
            visited.add(node)
            component.append(node)
            for neighbor in adj[node]:
                if neighbor not in visited:
                    queue.append(neighbor)
    return component

for node in nodes:
    node_id = node.get('id')
    if node_id and node_id not in visited:
        community = bfs(node_id)
        if community:
            communities.append(community)

print(f'检测到 {len(communities)} 个社区')

# 4. Assign community IDs to nodes
node_to_community = {}
for comm_id, community in enumerate(communities):
    for node_id in community:
        node_to_community[node_id] = comm_id

# 5. Calculate node degrees
node_degrees = {n['id']: len(adj[n['id']]) for n in nodes if 'id' in n}

# 6. Find god nodes (top 10 by degree)
sorted_nodes = sorted(node_degrees.items(), key=lambda x: x[1], reverse=True)
god_nodes = sorted_nodes[:10]

print(f'\n=== God Nodes (Top 10) ===')
for node_id, degree in god_nodes:
    print(f'  {node_id}: degree={degree}')

# 7. Add community and degree info to nodes
for node in nodes:
    node_id = node.get('id')
    if node_id:
        node['community'] = node_to_community.get(node_id, -1)
        node['degree'] = node_degrees.get(node_id, 0)

# 8. Create final graph structure
graph = {
    'nodes': nodes,
    'edges': edges,
    'hyperedges': hyperedges,
    'metadata': {
        'total_nodes': len(nodes),
        'total_edges': len(edges),
        'total_hyperedges': len(hyperedges),
        'total_communities': len(communities),
        'god_nodes': [n[0] for n in god_nodes],
        'community_sizes': [len(c) for c in communities]
    }
}

# 9. Save graph.json
graph_file = Path('graphify-out/graph.json')
graph_file.write_text(json.dumps(graph, indent=2, ensure_ascii=False), encoding='utf-8')

print(f'\n✓ 已保存: {graph_file.name}')
print(f'  节点: {len(nodes)}')
print(f'  边: {len(edges)}')
print(f'  超边: {len(hyperedges)}')
print(f'  社区: {len(communities)}')
