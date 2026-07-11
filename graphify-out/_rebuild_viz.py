"""Rebuild graph.html with proper node type classification and better visuals."""
import json
from pathlib import Path

# Load graph data
graph = json.loads(Path('graphify-out/graph.json').read_text(encoding='utf-8'))
nodes = graph['nodes']
edges = graph['edges']

# Build adjacency for degree calculation
adj = {}
for e in edges:
    s, t = e['source'], e['target']
    adj.setdefault(s, []).append(t)
    adj.setdefault(t, []).append(s)

# Calculate degree
for n in nodes:
    n['degree'] = len(adj.get(n['id'], []))

# Sort by degree, take top 150
nodes.sort(key=lambda x: x['degree'], reverse=True)
top_nodes = nodes[:150]
top_ids = {n['id'] for n in top_nodes}

# Classify node type by id prefix
def classify(nid):
    nid_lower = nid.lower()
    if 'model' in nid_lower or 'schema' in nid_lower:
        return 'model'
    if 'router' in nid_lower:
        return 'router'
    if 'service' in nid_lower:
        return 'service'
    if nid_lower.startswith('apps_api'):
        return 'backend'
    if nid_lower.startswith('apps_web'):
        return 'frontend'
    if nid_lower.startswith('apps_wechat'):
        return 'wechat'
    if nid_lower.startswith('apps_admin'):
        return 'admin'
    if nid_lower.startswith('docs'):
        return 'docs'
    if nid_lower.startswith('_trae'):
        return 'config'
    return 'other'

# Color palette - distinct, professional
COLORS = {
    'model':     '#e74c3c',  # red
    'router':    '#e67e22',  # orange
    'service':   '#2ecc71',  # green
    'backend':   '#3498db',  # blue
    'frontend':  '#9b59b6',  # purple
    'wechat':    '#1abc9c',  # teal
    'admin':     '#f39c12',  # amber
    'docs':      '#34495e',  # dark blue-gray
    'config':    '#95a5a6',  # gray
    'other':     '#bdc3c7',  # light gray
}

TYPE_LABELS = {
    'model':     '数据模型/Schema',
    'router':    'API 路由',
    'service':   '业务服务',
    'backend':   '后端模块',
    'frontend':  '前端 (Web)',
    'wechat':    '微信小程序',
    'admin':     '管理后台',
    'docs':      '文档/脚本',
    'config':    '配置/规则',
    'other':     '其他',
}

# Prepare viz nodes
viz_nodes = []
for n in top_nodes:
    ntype = classify(n['id'])
    label = n.get('label', n['id'].split('_')[-1] if '_' in n['id'] else n['id'])
    # Clean up label
    if len(label) > 35:
        label = label[:32] + '...'
    viz_nodes.append({
        'id': n['id'],
        'label': label,
        'type': ntype,
        'degree': n['degree'],
    })

# Filter edges
viz_edges = []
for e in edges:
    if e['source'] in top_ids and e['target'] in top_ids:
        viz_edges.append({'source': e['source'], 'target': e['target']})

print(f"Nodes: {len(viz_nodes)}, Edges: {len(viz_edges)}")

# Count by type
from collections import Counter
type_counts = Counter(n['type'] for n in viz_nodes)
for t, c in type_counts.most_common():
    print(f"  {TYPE_LABELS.get(t, t)}: {c}")

# Generate HTML
nodes_json = json.dumps(viz_nodes, ensure_ascii=False)
edges_json = json.dumps(viz_edges, ensure_ascii=False)
colors_json = json.dumps(COLORS, ensure_ascii=False)
labels_json = json.dumps(TYPE_LABELS, ensure_ascii=False)

html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>知识图谱 - AI模拟面试官与职业规划系统</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{
            font-family: 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            background: #1a1a2e;
            min-height: 100vh;
            color: #eee;
        }}
        .header {{
            background: linear-gradient(135deg, #16213e 0%, #0f3460 100%);
            padding: 20px 30px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid #333;
        }}
        .header h1 {{ font-size: 22px; color: #e0e0e0; }}
        .header .stats {{ display: flex; gap: 25px; font-size: 14px; color: #aaa; }}
        .header .stats span {{ color: #4ecdc4; font-weight: bold; }}
        .toolbar {{
            background: #16213e;
            padding: 10px 20px;
            display: flex;
            gap: 8px;
            align-items: center;
            border-bottom: 1px solid #333;
            flex-wrap: wrap;
        }}
        .toolbar button {{
            background: #0f3460;
            color: #ccc;
            border: 1px solid #444;
            padding: 6px 14px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            transition: all 0.2s;
        }}
        .toolbar button:hover {{ background: #1a4a8a; color: #fff; }}
        .toolbar button.active {{ background: #4ecdc4; color: #1a1a2e; border-color: #4ecdc4; }}
        .toolbar .sep {{ width: 1px; height: 24px; background: #444; margin: 0 5px; }}
        .main {{ display: flex; height: calc(100vh - 110px); }}
        .sidebar {{
            width: 240px;
            background: #16213e;
            border-right: 1px solid #333;
            overflow-y: auto;
            padding: 15px;
            flex-shrink: 0;
        }}
        .sidebar h3 {{ font-size: 13px; color: #888; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 1px; }}
        .legend-item {{
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 6px 0;
            font-size: 13px;
            color: #bbb;
            cursor: pointer;
            transition: opacity 0.2s;
        }}
        .legend-item:hover {{ color: #fff; }}
        .legend-item.dimmed {{ opacity: 0.3; }}
        .legend-dot {{
            width: 12px;
            height: 12px;
            border-radius: 50%;
            flex-shrink: 0;
        }}
        .legend-count {{
            margin-left: auto;
            background: #0f3460;
            padding: 1px 8px;
            border-radius: 10px;
            font-size: 11px;
            color: #888;
        }}
        .canvas-wrap {{
            flex: 1;
            position: relative;
            overflow: hidden;
        }}
        canvas {{ display: block; width: 100%; height: 100%; cursor: grab; }}
        canvas.dragging {{ cursor: grabbing; }}
        .tooltip {{
            position: absolute;
            background: rgba(15, 52, 96, 0.95);
            color: #eee;
            padding: 10px 14px;
            border-radius: 6px;
            font-size: 13px;
            pointer-events: none;
            z-index: 100;
            display: none;
            max-width: 320px;
            border: 1px solid #4ecdc4;
            box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }}
        .tooltip strong {{ color: #4ecdc4; display: block; margin-bottom: 4px; font-size: 14px; }}
        .tooltip .meta {{ color: #aaa; font-size: 12px; }}
        .search-box {{
            background: #0f3460;
            border: 1px solid #444;
            color: #ccc;
            padding: 6px 12px;
            border-radius: 4px;
            font-size: 13px;
            width: 180px;
            outline: none;
        }}
        .search-box:focus {{ border-color: #4ecdc4; }}
        .search-box::placeholder {{ color: #666; }}
    </style>
</head>
<body>
    <div class="header">
        <h1>🕸️ 知识图谱可视化</h1>
        <div class="stats">
            <div>节点 <span id="nodeCount">{len(viz_nodes)}</span></div>
            <div>连线 <span id="edgeCount">{len(viz_edges)}</span></div>
            <div>最高度数 <span id="maxDegree">{max(n['degree'] for n in viz_nodes)}</span></div>
        </div>
    </div>
    <div class="toolbar">
        <input class="search-box" id="search" type="text" placeholder="🔍 搜索节点...">
        <div class="sep"></div>
        <button onclick="resetView()">重置视图</button>
        <button id="btnLabels" class="active" onclick="toggleLabels(this)">标签</button>
        <button id="btnPhysics" class="active" onclick="togglePhysics(this)">物理模拟</button>
        <button onclick="zoomIn()">放大</button>
        <button onclick="zoomOut()">缩小</button>
        <div class="sep"></div>
        <button onclick="spreadOut()">展开</button>
        <button onclick="clusterIn()">聚合</button>
    </div>
    <div class="main">
        <div class="sidebar">
            <h3>节点类型</h3>
            <div id="legend"></div>
            <h3 style="margin-top:20px;">操作说明</h3>
            <div style="font-size:12px;color:#777;line-height:1.8;">
                • 拖拽节点调整位置<br>
                • 滚轮缩放<br>
                • 拖拽空白处平移<br>
                • 悬停查看详情<br>
                • 点击图例筛选类型
            </div>
        </div>
        <div class="canvas-wrap">
            <canvas id="canvas"></canvas>
            <div class="tooltip" id="tooltip"></div>
        </div>
    </div>

    <script>
const nodes = {nodes_json};
const edges = {edges_json};
const COLORS = {colors_json};
const TYPE_LABELS = {labels_json};

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');
const wrap = canvas.parentElement;

let W, H;
function resize() {{
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}}
resize();
window.addEventListener('resize', resize);

// Node map
const nodeMap = new Map();
nodes.forEach(n => nodeMap.set(n.id, n));

// Filter valid edges
const validEdges = edges.filter(e => nodeMap.has(e.source) && nodeMap.has(e.target));

// Init positions - spread by type
const typeGroups = {{}};
nodes.forEach(n => {{
    (typeGroups[n.type] = typeGroups[n.type] || []).push(n);
}});
const typeKeys = Object.keys(typeGroups);
typeKeys.forEach((t, gi) => {{
    const angle = (gi / typeKeys.length) * Math.PI * 2;
    const cx = W/2 + Math.cos(angle) * 200;
    const cy = H/2 + Math.sin(angle) * 200;
    typeGroups[t].forEach((n, i) => {{
        const a2 = (i / typeGroups[t].length) * Math.PI * 2;
        const r = 30 + Math.random() * 80;
        n.x = cx + Math.cos(a2) * r;
        n.y = cy + Math.sin(a2) * r;
        n.vx = 0;
        n.vy = 0;
        n.radius = Math.max(6, Math.min(22, n.degree / 2.5));
        n.color = COLORS[n.type] || COLORS.other;
    }});
}});

// State
let showLabels = true;
let physicsEnabled = true;
let scale = 1;
let offsetX = 0, offsetY = 0;
let draggedNode = null;
let hoveredNode = null;
let hiddenTypes = new Set();
let searchTerm = '';
let alpha = 1.0;  // simulation temperature

// Build legend
const legendDiv = document.getElementById('legend');
const typeCounts = {{}};
nodes.forEach(n => typeCounts[n.type] = (typeCounts[n.type]||0) + 1);

Object.entries(COLORS).forEach(([type, color]) => {{
    const count = typeCounts[type] || 0;
    if (count === 0) return;
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `<div class="legend-dot" style="background:${{color}}"></div>
        <span>${{TYPE_LABELS[type] || type}}</span>
        <span class="legend-count">${{count}}</span>`;
    item.onclick = () => {{
        if (hiddenTypes.has(type)) {{
            hiddenTypes.delete(type);
            item.classList.remove('dimmed');
        }} else {{
            hiddenTypes.add(type);
            item.classList.add('dimmed');
        }}
    }};
    legendDiv.appendChild(item);
}});

// Drawing
function draw() {{
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    const visibleIds = new Set(visibleNodes.map(n => n.id));

    // Search highlight
    const searchLower = searchTerm.toLowerCase();
    const matchIds = new Set();
    if (searchTerm) {{
        visibleNodes.forEach(n => {{
            if (n.label.toLowerCase().includes(searchLower) || n.id.toLowerCase().includes(searchLower)) {{
                matchIds.add(n.id);
            }}
        }});
    }}

    // Draw edges
    ctx.lineWidth = 1 / scale;
    validEdges.forEach(e => {{
        if (!visibleIds.has(e.source) || !visibleIds.has(e.target)) return;
        const s = nodeMap.get(e.source);
        const t = nodeMap.get(e.target);
        const isHighlight = hoveredNode && (e.source === hoveredNode.id || e.target === hoveredNode.id);
        ctx.strokeStyle = isHighlight ? 'rgba(78,205,196,0.6)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = (isHighlight ? 2 : 0.5) / scale;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
    }});

    // Draw nodes
    visibleNodes.forEach(n => {{
        const isHovered = n === hoveredNode;
        const isMatch = matchIds.size > 0 && matchIds.has(n.id);
        const isDimmed = (searchTerm && !isMatch) || (hoveredNode && !isHovered && !validEdges.some(e => (e.source === hoveredNode.id && e.target === n.id) || (e.target === hoveredNode.id && e.source === n.id)));
        const r = isHovered ? n.radius * 1.4 : n.radius;

        // Glow for hovered/matched
        if (isHovered || isMatch) {{
            ctx.shadowColor = n.color;
            ctx.shadowBlur = 15;
        }}

        ctx.globalAlpha = isDimmed ? 0.15 : 1;
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isHovered ? '#fff' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = (isHovered ? 2.5 : 1) / scale;
        ctx.stroke();

        // Label
        if (showLabels && scale > 0.4 && (n.degree > 15 || isHovered || isMatch)) {{
            ctx.fillStyle = isDimmed ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)';
            ctx.font = `${{Math.max(10, 12) / scale}}px Microsoft YaHei`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.label, n.x + r + 4, n.y);
        }}

        ctx.globalAlpha = 1;
    }});

    ctx.restore();
}}

// Physics simulation
function simulate() {{
    if (!physicsEnabled) {{
        draw();
        requestAnimationFrame(simulate);
        return;
    }}

    if (alpha < 0.001) {{
        draw();
        requestAnimationFrame(simulate);
        return;
    }}

    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    const N = visibleNodes.length;

    // Repulsion (Barnes-Hut would be better but this is fine for 150 nodes)
    for (let i = 0; i < N; i++) {{
        for (let j = i + 1; j < N; j++) {{
            const dx = visibleNodes[j].x - visibleNodes[i].x;
            const dy = visibleNodes[j].y - visibleNodes[i].y;
            const dist2 = dx * dx + dy * dy;
            const dist = Math.sqrt(dist2) || 1;
            const force = 800 / dist2;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            visibleNodes[i].vx -= fx;
            visibleNodes[i].vy -= fy;
            visibleNodes[j].vx += fx;
            visibleNodes[j].vy += fy;
        }}
    }}

    // Attraction along edges
    validEdges.forEach(e => {{
        const s = nodeMap.get(e.source);
        const t = nodeMap.get(e.target);
        if (!s || !t || hiddenTypes.has(s.type) || hiddenTypes.has(t.type)) return;
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - 120) * 0.005;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        s.vx += fx;
        s.vy += fy;
        t.vx -= fx;
        t.vy -= fy;
    }});

    // Center gravity
    visibleNodes.forEach(n => {{
        n.vx += (W / 2 - n.x) * 0.0003;
        n.vy += (H / 2 - n.y) * 0.0003;
    }});

    // Update positions with damping
    visibleNodes.forEach(n => {{
        if (n === draggedNode) return;
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x += n.vx * alpha;
        n.y += n.vy * alpha;
    }});

    // Cool down
    alpha *= 0.999;

    draw();
    requestAnimationFrame(simulate);
}}

// Mouse interactions
function getMousePos(e) {{
    const rect = canvas.getBoundingClientRect();
    return {{
        x: (e.clientX - rect.left - offsetX) / scale,
        y: (e.clientY - rect.top - offsetY) / scale
    }};
}}

function findNode(mx, my) {{
    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    for (let i = visibleNodes.length - 1; i >= 0; i--) {{
        const n = visibleNodes[i];
        const dx = mx - n.x, dy = my - n.y;
        if (dx*dx + dy*dy < n.radius * n.radius * 2) return n;
    }}
    return null;
}}

let isPanning = false;
let panStart = {{x:0, y:0}};

canvas.addEventListener('mousedown', e => {{
    const pos = getMousePos(e);
    const node = findNode(pos.x, pos.y);
    if (node) {{
        draggedNode = node;
        canvas.classList.add('dragging');
    }} else {{
        isPanning = true;
        panStart = {{x: e.clientX - offsetX, y: e.clientY - offsetY}};
        canvas.classList.add('dragging');
    }}
}});

canvas.addEventListener('mousemove', e => {{
    const pos = getMousePos(e);
    if (draggedNode) {{
        draggedNode.x = pos.x;
        draggedNode.y = pos.y;
        draggedNode.vx = 0;
        draggedNode.vy = 0;
        alpha = Math.max(alpha, 0.3);
    }} else if (isPanning) {{
        offsetX = e.clientX - panStart.x;
        offsetY = e.clientY - panStart.y;
    }} else {{
        const node = findNode(pos.x, pos.y);
        hoveredNode = node;
        if (node) {{
            canvas.style.cursor = 'pointer';
            tooltip.style.display = 'block';
            const rect = canvas.getBoundingClientRect();
            tooltip.style.left = (e.clientX - rect.left + 15) + 'px';
            tooltip.style.top = (e.clientY - rect.top + 15) + 'px';
            const neighbors = validEdges.filter(ed => ed.source === node.id || ed.target === node.id);
            const connTypes = {{}};
            neighbors.forEach(ed => {{
                const other = nodeMap.get(ed.source === node.id ? ed.target : ed.source);
                if (other) connTypes[other.type] = (connTypes[other.type]||0)+1;
            }});
            let connHtml = Object.entries(connTypes).map(([t,c]) => `${{TYPE_LABELS[t]||t}}: ${{c}}`).join('<br>');
            tooltip.innerHTML = `<strong>${{node.label}}</strong>
                <div class="meta">类型: ${{TYPE_LABELS[node.type]||node.type}} | 度数: ${{node.degree}}</div>
                <div class="meta" style="margin-top:4px">关联:<br>${{connHtml || '无'}}</div>`;
        }} else {{
            canvas.style.cursor = 'grab';
            tooltip.style.display = 'none';
        }}
    }}
}});

canvas.addEventListener('mouseup', () => {{
    draggedNode = null;
    isPanning = false;
    canvas.classList.remove('dragging');
}});

canvas.addEventListener('mouseleave', () => {{
    hoveredNode = null;
    tooltip.style.display = 'none';
}});

canvas.addEventListener('wheel', e => {{
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Zoom toward cursor
    offsetX = mx - (mx - offsetX) * delta;
    offsetY = my - (my - offsetY) * delta;
    scale *= delta;
    scale = Math.max(0.1, Math.min(8, scale));
}});

// Controls
function resetView() {{ scale = 1; offsetX = 0; offsetY = 0; alpha = 1.0; }}
function toggleLabels(btn) {{ showLabels = !showLabels; btn.classList.toggle('active'); }}
function togglePhysics(btn) {{
    physicsEnabled = !physicsEnabled;
    btn.classList.toggle('active');
    if (physicsEnabled) alpha = 0.5;
}}
function zoomIn() {{ scale = Math.min(8, scale * 1.3); }}
function zoomOut() {{ scale = Math.max(0.1, scale * 0.7); }}
function spreadOut() {{ alpha = 1.0; }}
function clusterIn() {{
    nodes.forEach(n => {{
        n.vx += (W/2 - n.x) * 0.05;
        n.vy += (H/2 - n.y) * 0.05;
    }});
    alpha = 0.8;
}}

// Search
document.getElementById('search').addEventListener('input', e => {{
    searchTerm = e.target.value;
}});

// Start
simulate();
    </script>
</body>
</html>"""

Path('graphify-out/graph.html').write_text(html, encoding='utf-8')
print(f"\n✅ Generated graph.html ({len(html)//1024} KB)")
