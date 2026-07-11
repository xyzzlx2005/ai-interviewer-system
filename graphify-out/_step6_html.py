"""Step 6: Generate interactive HTML visualization."""
import json
from pathlib import Path

print('=== Step 6: 生成 HTML 可视化 ===\n')

# 1. Load graph
graph_file = Path('graphify-out/graph.json')
graph = json.loads(graph_file.read_text(encoding='utf-8'))

nodes = graph['nodes']
edges = graph['edges']
metadata = graph.get('metadata', {})

# 2. Prepare data for D3.js
d3_nodes = []
for node in nodes:
    d3_nodes.append({
        'id': node.get('id', ''),
        'label': node.get('label', node.get('id', '')),
        'type': node.get('type', 'unknown'),
        'community': node.get('community', -1),
        'degree': node.get('degree', 0)
    })

d3_edges = []
for edge in edges:
    d3_edges.append({
        'source': edge.get('source', ''),
        'target': edge.get('target', ''),
        'type': edge.get('type', 'unknown')
    })

# 3. Generate HTML
html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>知识图谱可视化 - AI模拟面试官与职业规划系统</title>
    <script src="https://d3js.org/d3.v7.min.js"></script>
    <style>
        body {{
            margin: 0;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: #f5f5f5;
        }}
        .container {{
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 20px;
        }}
        h1 {{
            color: #333;
            margin-top: 0;
            font-size: 24px;
        }}
        .stats {{
            display: flex;
            gap: 20px;
            margin-bottom: 20px;
            flex-wrap: wrap;
        }}
        .stat-card {{
            background: #f8f9fa;
            padding: 15px 20px;
            border-radius: 6px;
            min-width: 150px;
        }}
        .stat-label {{
            font-size: 12px;
            color: #666;
            text-transform: uppercase;
        }}
        .stat-value {{
            font-size: 24px;
            font-weight: bold;
            color: #333;
            margin-top: 5px;
        }}
        #graph {{
            width: 100%;
            height: 600px;
            border: 1px solid #e0e0e0;
            border-radius: 6px;
            background: white;
        }}
        .node {{
            cursor: pointer;
        }}
        .node circle {{
            stroke: #fff;
            stroke-width: 1.5px;
        }}
        .node text {{
            font-size: 10px;
            fill: #333;
            pointer-events: none;
        }}
        .link {{
            stroke: #999;
            stroke-opacity: 0.6;
        }}
        .tooltip {{
            position: absolute;
            padding: 10px;
            background: rgba(0,0,0,0.8);
            color: white;
            border-radius: 4px;
            font-size: 12px;
            pointer-events: none;
            z-index: 1000;
        }}
        .legend {{
            margin-top: 20px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 6px;
        }}
        .legend-item {{
            display: inline-block;
            margin-right: 20px;
            margin-bottom: 10px;
        }}
        .legend-color {{
            display: inline-block;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            margin-right: 5px;
        }}
        .controls {{
            margin-bottom: 20px;
        }}
        button {{
            background: #007bff;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            margin-right: 10px;
        }}
        button:hover {{
            background: #0056b3;
        }}
    </style>
</head>
<body>
    <div class="container">
        <h1>🕸️ 知识图谱可视化</h1>
        
        <div class="stats">
            <div class="stat-card">
                <div class="stat-label">节点数</div>
                <div class="stat-value">{metadata.get('total_nodes', len(nodes))}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">边数</div>
                <div class="stat-value">{metadata.get('total_edges', len(edges))}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">社区数</div>
                <div class="stat-value">{metadata.get('total_communities', 0)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">超边数</div>
                <div class="stat-value">{len(graph.get('hyperedges', []))}</div>
            </div>
        </div>
        
        <div class="controls">
            <button onclick="resetZoom()">重置视图</button>
            <button onclick="toggleLabels()">切换标签</button>
        </div>
        
        <svg id="graph"></svg>
        
        <div class="legend">
            <strong>节点类型：</strong>
            <div id="legend-items"></div>
        </div>
    </div>
    
    <div class="tooltip" id="tooltip" style="display: none;"></div>
    
    <script>
        const nodes = {json.dumps(d3_nodes[:500])};
        const links = {json.dumps(d3_edges[:1000])};
        
        const width = document.getElementById('graph').clientWidth;
        const height = 600;
        
        const svg = d3.select('#graph')
            .attr('width', width)
            .attr('height', height);
        
        const g = svg.append('g');
        
        const zoom = d3.zoom()
            .scaleExtent([0.1, 10])
            .on('zoom', (event) => {{
                g.attr('transform', event.transform);
            }});
        
        svg.call(zoom);
        
        const color = d3.scaleOrdinal(d3.schemeCategory10);
        
        const simulation = d3.forceSimulation(nodes)
            .force('link', d3.forceLink(links).id(d => d.id).distance(50))
            .force('charge', d3.forceManyBody().strength(-100))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(10));
        
        const link = g.append('g')
            .selectAll('line')
            .data(links)
            .enter().append('line')
            .attr('class', 'link')
            .attr('stroke-width', 1);
        
        const node = g.append('g')
            .selectAll('.node')
            .data(nodes)
            .enter().append('g')
            .attr('class', 'node')
            .call(d3.drag()
                .on('start', dragstarted)
                .on('drag', dragged)
                .on('end', dragended));
        
        node.append('circle')
            .attr('r', d => Math.max(3, Math.min(15, d.degree / 5)))
            .attr('fill', d => color(d.type));
        
        let showLabels = true;
        const text = node.append('text')
            .attr('dx', 12)
            .attr('dy', '.35em')
            .text(d => d.label.length > 30 ? d.label.substring(0, 30) + '...' : d.label);
        
        const tooltip = d3.select('#tooltip');
        
        node.on('mouseover', (event, d) => {{
            tooltip.style('display', 'block')
                .html(`<strong>${{d.label}}</strong><br>类型: ${{d.type}}<br>度数: ${{d.degree}}<br>社区: ${{d.community}}`)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        }})
        .on('mousemove', (event) => {{
            tooltip.style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        }})
        .on('mouseout', () => {{
            tooltip.style('display', 'none');
        }});
        
        simulation.on('tick', () => {{
            link.attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);
            
            node.attr('transform', d => `translate(${{d.x}},${{d.y}})`);
        }});
        
        function dragstarted(event, d) {{
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        }}
        
        function dragged(event, d) {{
            d.fx = event.x;
            d.fy = event.y;
        }}
        
        function dragended(event, d) {{
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        }}
        
        function resetZoom() {{
            svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity);
        }}
        
        function toggleLabels() {{
            showLabels = !showLabels;
            text.style('display', showLabels ? 'block' : 'none');
        }}
        
        // Legend
        const types = [...new Set(nodes.map(n => n.type))];
        const legendItems = d3.select('#legend-items');
        types.forEach(type => {{
            legendItems.append('div')
                .attr('class', 'legend-item')
                .html(`<span class="legend-color" style="background: ${{color(type)}}"></span>${{type}}`);
        }});
    </script>
</body>
</html>
"""

# 4. Save HTML
html_file = Path('graphify-out/graph.html')
html_file.write_text(html, encoding='utf-8')

print(f'✓ 已保存: {html_file.name}')
print(f'  文件大小: {html_file.stat().st_size / 1024:.1f} KB')
print(f'\n=== graphify 流程完成！===')
print(f'📊 可视化: {html_file.absolute()}')
print(f'📄 报告: graphify-out/GRAPH_REPORT.md')
print(f'🗂️  图谱: graphify-out/graph.json')
