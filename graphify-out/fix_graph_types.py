"""Fix graph.html - classify nodes by type and regenerate with colors."""
import json
from pathlib import Path

def classify_node(node_id):
    """Classify node type based on ID pattern."""
    nid = node_id.lower()
    
    # Database models
    if '_models_' in nid or any(m in nid for m in ['_user', '_resume', '_interview', '_article', '_question', '_position']):
        return 'database'
    
    # API routers
    if '_routers_' in nid or '/api/' in nid:
        return 'router'
    
    # Services
    if '_service' in nid or '_services_' in nid:
        return 'service'
    
    # Frontend pages/components
    if '_web_src_pages_' in nid or '_web_src_components_' in nid:
        return 'page'
    
    # Backend schemas
    if '_schemas_' in nid:
        return 'service'
    
    # Config files
    if any(c in nid for c in ['tsconfig', 'package.json', '.env', 'pyproject']):
        return 'other'
    
    # Documentation
    if nid.startswith('docs_') or '.md' in nid:
        return 'other'
    
    # Default to API/backend
    if '_api_' in nid:
        return 'api'
    
    return 'other'


# Read current graph data
html_path = Path('graphify-out/graph.html')
content = html_path.read_text(encoding='utf-8')

# Extract JSON data from script section
import re
nodes_match = re.search(r'const nodes = (\[.*?\]);', content, re.DOTALL)
edges_match = re.search(r'const edges = (\[.*?\]);', content, re.DOTALL)

if not nodes_match or not edges_match:
    print("Error: Could not find nodes/edges data")
    exit(1)

nodes_data = json.loads(nodes_match.group(1))
edges_data = json.loads(edges_match.group(1))

print(f"Loaded {len(nodes_data)} nodes and {len(edges_data)} edges")

# Classify each node
for node in nodes_data:
    node['type'] = classify_node(node['id'])

# Count by type
type_counts = {}
for node in nodes_data:
    t = node['type']
    type_counts[t] = type_counts.get(t, 0) + 1

print("\nNode classification:")
for t, count in sorted(type_counts.items()):
    print(f"  {t}: {count}")

# Generate new HTML with proper colors
new_html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>知识图谱 - AI模拟面试官系统</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }}
        
        .container {{
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-width: 1400px;
            width: 100%;
            overflow: hidden;
        }}
        
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        
        .header h1 {{
            font-size: 2.5em;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }}
        
        .header p {{
            font-size: 1.1em;
            opacity: 0.95;
        }}
        
        .controls {{
            padding: 20px;
            background: #f8f9fa;
            border-bottom: 2px solid #e9ecef;
            display: flex;
            gap: 15px;
            flex-wrap: wrap;
            align-items: center;
        }}
        
        .control-group {{
            display: flex;
            align-items: center;
            gap: 8px;
        }}
        
        button {{
            padding: 8px 16px;
            border: none;
            border-radius: 6px;
            background: #667eea;
            color: white;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.3s;
        }}
        
        button:hover {{
            background: #5568d3;
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        }}
        
        .legend {{
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
        }}
        
        .legend-item {{
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 14px;
            color: #495057;
        }}
        
        .legend-color {{
            width: 20px;
            height: 20px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }}
        
        .graph-container {{
            position: relative;
            height: 700px;
            background: #fafbfc;
        }}
        
        canvas {{
            display: block;
            width: 100%;
            height: 100%;
        }}
        
        .tooltip {{
            position: absolute;
            background: rgba(0, 0, 0, 0.85);
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 13px;
            pointer-events: none;
            z-index: 1000;
            display: none;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        }}
        
        .tooltip strong {{
            color: #667eea;
            display: block;
            margin-bottom: 5px;
            font-size: 14px;
        }}
        
        .tooltip .detail {{
            color: #ccc;
            font-size: 12px;
            margin-top: 4px;
        }}
        
        .info {{
            padding: 20px;
            background: #f8f9fa;
            border-top: 2px solid #e9ecef;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🕸️ 项目知识图谱</h1>
            <p>AI模拟面试官与职业规划系统 - 核心模块与依赖关系可视化</p>
        </div>
        
        <div class="controls">
            <div class="control-group">
                <strong>节点类型：</strong>
                <div class="legend">
                    <div class="legend-item">
                        <div class="legend-color" style="background: #e74c3c"></div>
                        <span>API接口 ({type_counts.get('api', 0)})</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color" style="background: #3498db"></div>
                        <span>业务服务 ({type_counts.get('service', 0)})</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color" style="background: #2ecc71"></div>
                        <span>数据模型 ({type_counts.get('database', 0)})</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color" style="background: #f39c12"></div>
                        <span>路由层 ({type_counts.get('router', 0)})</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color" style="background: #9b59b6"></div>
                        <span>页面组件 ({type_counts.get('page', 0)})</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color" style="background: #95a5a6"></div>
                        <span>其他 ({type_counts.get('other', 0)})</span>
                    </div>
                </div>
            </div>
            
            <button onclick="resetView()">🔄 重置视图</button>
            <button onclick="toggleLabels()">🏷️ 切换标签</button>
            <button onclick="togglePhysics()">⚡ 暂停/恢复动画</button>
        </div>
        
        <div class="graph-container">
            <canvas id="canvas"></canvas>
            <div class="tooltip" id="tooltip"></div>
        </div>
        
        <div class="info">
            💡 <strong>操作提示：</strong>拖拽节点调整位置 | 鼠标悬停查看详情 | 滚轮缩放 | 拖拽空白区域平移画布
        </div>
    </div>

    <script>
        // Graph data
        const nodes = {json.dumps(nodes_data, ensure_ascii=False)};
        const edges = {json.dumps(edges_data, ensure_ascii=False)};
        
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        const tooltip = document.getElementById('tooltip');
        
        // Set canvas size
        const container = canvas.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        
        const width = canvas.width;
        const height = canvas.height;
        
        // Color scheme by type
        const colors = {{
            'api': '#e74c3c',      // Red
            'service': '#3498db',   // Blue
            'database': '#2ecc71',  // Green
            'router': '#f39c12',    // Orange
            'page': '#9b59b6',      // Purple
            'other': '#95a5a6'      // Gray
        }};
        
        // Initialize node positions and properties
        nodes.forEach((node, i) => {{
            // Arrange in clusters by type
            const angle = (i / nodes.length) * Math.PI * 2;
            const radius = 200 + Math.random() * 100;
            node.x = width / 2 + Math.cos(angle) * radius;
            node.y = height / 2 + Math.sin(angle) * radius;
            node.vx = 0;
            node.vy = 0;
            node.radius = Math.max(8, Math.min(20, node.degree / 3));
            node.color = colors[node.type] || colors.other;
            node.label = node.label || node.id.split('_').pop();
        }});
        
        // Build adjacency list
        const nodeMap = new Map(nodes.map(n => [n.id, n]));
        const validEdges = edges.filter(e => nodeMap.has(e.source) && nodeMap.has(e.target));
        
        // Interaction state
        let showLabels = true;
        let physicsEnabled = true;
        let scale = 1;
        let offsetX = 0, offsetY = 0;
        let dragNode = null;
        let hoveredNode = null;
        let lastMouseX = 0, lastMouseY = 0;
        let isDraggingCanvas = false;
        
        function draw() {{
            ctx.clearRect(0, 0, width, height);
            ctx.save();
            ctx.translate(offsetX, offsetY);
            ctx.scale(scale, scale);
            
            // Draw edges
            ctx.strokeStyle = 'rgba(150, 150, 150, 0.3)';
            ctx.lineWidth = 1 / scale;
            validEdges.forEach(edge => {{
                const source = nodeMap.get(edge.source);
                const target = nodeMap.get(edge.target);
                if (source && target) {{
                    ctx.beginPath();
                    ctx.moveTo(source.x, source.y);
                    ctx.lineTo(target.x, target.y);
                    ctx.stroke();
                }}
            }});
            
            // Draw nodes
            nodes.forEach(node => {{
                const isHovered = node === hoveredNode;
                const baseRadius = node.radius;
                const radius = isHovered ? baseRadius * 1.3 : baseRadius;
                
                // Glow effect for hovered node
                if (isHovered) {{
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = node.color;
                }} else {{
                    ctx.shadowBlur = 0;
                }}
                
                // Node circle
                ctx.fillStyle = node.color;
                ctx.beginPath();
                ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Border
                ctx.strokeStyle = isHovered ? '#fff' : 'rgba(255,255,255,0.5)';
                ctx.lineWidth = (isHovered ? 3 : 1.5) / scale;
                ctx.stroke();
                
                // Label
                if (showLabels && (scale > 0.7 || isHovered || node.degree > 15)) {{
                    ctx.fillStyle = '#2c3e50';
                    ctx.font = `${{Math.max(10, 12 / scale)}}px Arial`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    
                    const label = node.label.length > 20 ? node.label.substring(0, 18) + '...' : node.label;
                    ctx.fillText(label, node.x, node.y + radius + 12 / scale);
                }}
                
                // Reset shadow
                ctx.shadowBlur = 0;
            }});
            
            ctx.restore();
        }}
        
        function simulate() {{
            if (!physicsEnabled && !dragNode) {{
                draw();
                requestAnimationFrame(simulate);
                return;
            }}
            
            // Force-directed layout
            const alpha = 0.1;
            
            // Repulsion between all nodes
            for (let i = 0; i < nodes.length; i++) {{
                for (let j = i + 1; j < nodes.length; j++) {{
                    const dx = nodes[j].x - nodes[i].x;
                    const dy = nodes[j].y - nodes[i].y;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const force = 1000 / (dist * dist);
                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;
                    nodes[i].vx -= fx;
                    nodes[i].vy -= fy;
                    nodes[j].vx += fx;
                    nodes[j].vy += fy;
                }}
            }}
            
            // Attraction along edges
            validEdges.forEach(edge => {{
                const source = nodeMap.get(edge.source);
                const target = nodeMap.get(edge.target);
                if (source && target) {{
                    const dx = target.x - source.x;
                    const dy = target.y - source.y;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const force = (dist - 100) * 0.01;
                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;
                    source.vx += fx;
                    source.vy += fy;
                    target.vx -= fx;
                    target.vy -= fy;
                }}
            }});
            
            // Center gravity
            nodes.forEach(node => {{
                node.vx += (width / 2 - node.x) * 0.0005;
                node.vy += (height / 2 - node.y) * 0.0005;
            }});
            
            // Update positions
            nodes.forEach(node => {{
                if (node === dragNode) return;
                node.vx *= 0.9;
                node.vy *= 0.9;
                node.x += node.vx * alpha;
                node.y += node.vy * alpha;
            }});
            
            draw();
            requestAnimationFrame(simulate);
        }}
        
        // Mouse interactions
        canvas.addEventListener('mousedown', (e) => {{
            const rect = canvas.getBoundingClientRect();
            const mouseX = (e.clientX - rect.left - offsetX) / scale;
            const mouseY = (e.clientY - rect.top - offsetY) / scale;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
            
            // Check if clicking on a node
            for (let node of nodes) {{
                const dx = mouseX - node.x;
                const dy = mouseY - node.y;
                if (dx * dx + dy * dy < node.radius * node.radius) {{
                    dragNode = node;
                    return;
                }}
            }}
            
            // Otherwise, start dragging canvas
            isDraggingCanvas = true;
        }});
        
        canvas.addEventListener('mousemove', (e) => {{
            const rect = canvas.getBoundingClientRect();
            const mouseX = (e.clientX - rect.left - offsetX) / scale;
            const mouseY = (e.clientY - rect.top - offsetY) / scale;
            
            if (dragNode) {{
                dragNode.x = mouseX;
                dragNode.y = mouseY;
                dragNode.vx = 0;
                dragNode.vy = 0;
            }} else if (isDraggingCanvas) {{
                offsetX += e.clientX - lastMouseX;
                offsetY += e.clientY - lastMouseY;
                lastMouseX = e.clientX;
                lastMouseY = e.clientY;
            }} else {{
                // Hover detection
                hoveredNode = null;
                for (let node of nodes) {{
                    const dx = mouseX - node.x;
                    const dy = mouseY - node.y;
                    if (dx * dx + dy * dy < node.radius * node.radius) {{
                        hoveredNode = node;
                        break;
                    }}
                }}
                
                if (hoveredNode) {{
                    tooltip.style.display = 'block';
                    tooltip.style.left = (e.clientX - rect.left + 15) + 'px';
                    tooltip.style.top = (e.clientY - rect.top + 15) + 'px';
                    tooltip.innerHTML = `
                        <strong>${{hoveredNode.label}}</strong>
                        <div>ID: ${{hoveredNode.id}}</div>
                        <div class="detail">类型: ${{hoveredNode.type}}</div>
                        <div class="detail">连接数: ${{hoveredNode.degree}}</div>
                    `;
                }} else {{
                    tooltip.style.display = 'none';
                }}
            }}
        }});
        
        canvas.addEventListener('mouseup', () => {{
            dragNode = null;
            isDraggingCanvas = false;
        }});
        
        canvas.addEventListener('wheel', (e) => {{
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            // Zoom toward mouse position
            offsetX = mouseX - (mouseX - offsetX) * delta;
            offsetY = mouseY - (mouseY - offsetY) * delta;
            scale *= delta;
            scale = Math.max(0.3, Math.min(3, scale));
        }});
        
        function resetView() {{
            scale = 1;
            offsetX = 0;
            offsetY = 0;
            nodes.forEach((node, i) => {{
                const angle = (i / nodes.length) * Math.PI * 2;
                const radius = 200 + Math.random() * 100;
                node.x = width / 2 + Math.cos(angle) * radius;
                node.y = height / 2 + Math.sin(angle) * radius;
                node.vx = 0;
                node.vy = 0;
            }});
        }}
        
        function toggleLabels() {{
            showLabels = !showLabels;
        }}
        
        function togglePhysics() {{
            physicsEnabled = !physicsEnabled;
        }}
        
        // Start simulation
        simulate();
        
        // Handle window resize
        window.addEventListener('resize', () => {{
            canvas.width = container.clientWidth;
            canvas.height = container.clientHeight;
        }});
    </script>
</body>
</html>
"""

# Write new HTML
html_path.write_text(new_html, encoding='utf-8')
print(f"\n✅ Fixed graph.html saved")
print(f"File size: {len(new_html):,} bytes")
print(f"\nNow open graph.html in your browser to see the colorful interactive graph!")
