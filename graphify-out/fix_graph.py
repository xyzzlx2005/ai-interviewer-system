"""Fix graph.html - complete rewrite of initialization."""
import re

path = r'd:\IDEA专业版\项目\AI模拟面试官与职业规划系统\graphify-out\graph.html'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the script section and replace the entire initialization logic
script_pattern = r'(<script>\s*const nodes = \[.*?\];\s*const edges = \[.*?\];\s*const COLORS = \{.*?\};\s*const TYPE_LABELS = \{.*?\};)(.*?)(</script>)'

match = re.search(script_pattern, content, re.DOTALL)
if not match:
    print("❌ Could not find script section")
    exit(1)

data_section = match.group(1)
old_logic = match.group(2)
script_end = match.group(3)

# New initialization logic with proper DOM readiness handling
new_logic = """

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');
const wrap = canvas.parentElement;

let W, H;
function resize() {
    W = Math.max(800, wrap.clientWidth);
    H = Math.max(600, wrap.clientHeight);
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

// Node map
const nodeMap = new Map();
nodes.forEach(n => nodeMap.set(n.id, n));

// Filter valid edges
const validEdges = edges.filter(e => nodeMap.has(e.source) && nodeMap.has(e.target));

// State
let showLabels = true;
let physicsEnabled = true;
let scale = 1;
let offsetX = 0, offsetY = 0;
let draggedNode = null;
let hoveredNode = null;
let hiddenTypes = new Set();
let searchTerm = '';
let alpha = 1.0;

// Initialize nodes with golden ratio spiral
const phi = (1 + Math.sqrt(5)) / 2;
function initNodePositions() {
    const initW = Math.max(800, wrap.clientWidth);
    const initH = Math.max(600, wrap.clientHeight);
    nodes.forEach((n, i) => {
        const theta = 2 * Math.PI * i / phi;
        const r = Math.sqrt(i) * 20;
        n.x = initW / 2 + Math.cos(theta) * r;
        n.y = initH / 2 + Math.sin(theta) * r;
        n.vx = 0;
        n.vy = 0;
        n.radius = Math.max(6, Math.min(22, n.degree / 2.5));
        n.color = COLORS[n.type] || COLORS.other;
    });
}

// Build legend
const legendDiv = document.getElementById('legend');
const typeCounts = {};
nodes.forEach(n => typeCounts[n.type] = (typeCounts[n.type]||0) + 1);

Object.entries(COLORS).forEach(([type, color]) => {
    const count = typeCounts[type] || 0;
    if (count === 0) return;
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `<div class="legend-dot" style="background:${color}"></div>
        <span>${TYPE_LABELS[type] || type}</span>
        <span class="legend-count">${count}</span>`;
    item.onclick = () => {
        if (hiddenTypes.has(type)) {
            hiddenTypes.delete(type);
            item.classList.remove('dimmed');
        } else {
            hiddenTypes.add(type);
            item.classList.add('dimmed');
        }
    };
    legendDiv.appendChild(item);
});

// Drawing
function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    const visibleIds = new Set(visibleNodes.map(n => n.id));

    // Search highlight
    const searchLower = searchTerm.toLowerCase();
    const matchIds = new Set();
    if (searchTerm) {
        visibleNodes.forEach(n => {
            if (n.label.toLowerCase().includes(searchLower) || n.id.toLowerCase().includes(searchLower)) {
                matchIds.add(n.id);
            }
        });
    }

    // Draw edges
    ctx.lineWidth = 1 / scale;
    validEdges.forEach(e => {
        if (!visibleIds.has(e.source) || !visibleIds.has(e.target)) return;
        const s = nodeMap.get(e.source);
        const t = nodeMap.get(e.target);
        const isHighlight = hoveredNode && (e.source === hoveredNode.id || e.target === hoveredNode.id);
        ctx.strokeStyle = isHighlight ? 'rgba(78,205,196,0.8)' : 'rgba(255,255,255,0.15)';
        ctx.lineWidth = (isHighlight ? 2 : 0.5) / scale;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
    });

    // Draw nodes
    visibleNodes.forEach(n => {
        const isHovered = n === hoveredNode;
        const isMatch = matchIds.size > 0 && matchIds.has(n.id);
        const isDimmed = (searchTerm && !isMatch) || (hoveredNode && !isHovered && !validEdges.some(e => (e.source === hoveredNode.id && e.target === n.id) || (e.target === hoveredNode.id && e.source === n.id)));
        const r = isHovered ? n.radius * 1.4 : n.radius;

        // Glow for hovered/matched
        if (isHovered || isMatch) {
            ctx.shadowColor = n.color;
            ctx.shadowBlur = 15;
        }

        ctx.globalAlpha = isDimmed ? 0.15 : 1;
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isHovered ? '#fff' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = (isHovered ? 2.5 : 1) / scale;
        ctx.stroke();

        // Label - show more labels
        if (showLabels && scale > 0.3 && (n.degree > 10 || isHovered || isMatch)) {
            ctx.fillStyle = isDimmed ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)';
            ctx.font = `${Math.max(10, 12) / scale}px Microsoft YaHei`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.label, n.x + r + 4, n.y);
        }

        ctx.globalAlpha = 1;
    });

    ctx.restore();
}

// Physics simulation
function simulate() {
    if (!physicsEnabled) {
        draw();
        requestAnimationFrame(simulate);
        return;
    }

    if (alpha < 0.001) {
        draw();
        requestAnimationFrame(simulate);
        return;
    }

    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    const N = visibleNodes.length;

    // Repulsion
    for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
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
        }
    }

    // Attraction along edges
    validEdges.forEach(e => {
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
    });

    // Center gravity
    visibleNodes.forEach(n => {
        n.vx += (W / 2 - n.x) * 0.0003;
        n.vy += (H / 2 - n.y) * 0.0003;
    });

    // Update positions with damping
    visibleNodes.forEach(n => {
        if (n === draggedNode) return;
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x += n.vx * alpha;
        n.y += n.vy * alpha;
    });

    // Cool down
    alpha *= 0.999;

    draw();
    requestAnimationFrame(simulate);
}

// Mouse interactions
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX - rect.left - offsetX) / scale,
        y: (e.clientY - rect.top - offsetY) / scale
    };
}

function findNode(mx, my) {
    const visibleNodes = nodes.filter(n => !hiddenTypes.has(n.type));
    for (let i = visibleNodes.length - 1; i >= 0; i--) {
        const n = visibleNodes[i];
        const dx = mx - n.x, dy = my - n.y;
        if (dx*dx + dy*dy < n.radius * n.radius * 2) return n;
    }
    return null;
}

let isPanning = false;
let panStart = {x:0, y:0};

canvas.addEventListener('mousedown', e => {
    const pos = getMousePos(e);
    const node = findNode(pos.x, pos.y);
    if (node) {
        draggedNode = node;
        canvas.classList.add('dragging');
    } else {
        isPanning = true;
        panStart = {x: e.clientX - offsetX, y: e.clientY - offsetY};
        canvas.classList.add('dragging');
    }
});

canvas.addEventListener('mousemove', e => {
    const pos = getMousePos(e);
    if (draggedNode) {
        draggedNode.x = pos.x;
        draggedNode.y = pos.y;
        draggedNode.vx = 0;
        draggedNode.vy = 0;
        alpha = Math.max(alpha, 0.3);
    } else if (isPanning) {
        offsetX = e.clientX - panStart.x;
        offsetY = e.clientY - panStart.y;
    } else {
        const node = findNode(pos.x, pos.y);
        hoveredNode = node;
        if (node) {
            canvas.style.cursor = 'pointer';
            tooltip.style.display = 'block';
            const rect = canvas.getBoundingClientRect();
            tooltip.style.left = (e.clientX - rect.left + 15) + 'px';
            tooltip.style.top = (e.clientY - rect.top + 15) + 'px';
            const neighbors = validEdges.filter(ed => ed.source === node.id || ed.target === node.id);
            const connTypes = {};
            neighbors.forEach(ed => {
                const other = nodeMap.get(ed.source === node.id ? ed.target : ed.source);
                if (other) connTypes[other.type] = (connTypes[other.type]||0)+1;
            });
            let connHtml = Object.entries(connTypes).map(([t,c]) => `${TYPE_LABELS[t]||t}: ${c}`).join('<br>');
            tooltip.innerHTML = `<strong>${node.label}</strong>
                <div class="meta">类型: ${TYPE_LABELS[node.type]||node.type} | 度数: ${node.degree}</div>
                <div class="meta" style="margin-top:4px">关联:<br>${connHtml || '无'}</div>`;
        } else {
            canvas.style.cursor = 'grab';
            tooltip.style.display = 'none';
        }
    }
});

canvas.addEventListener('mouseup', () => {
    draggedNode = null;
    isPanning = false;
    canvas.classList.remove('dragging');
});

canvas.addEventListener('mouseleave', () => {
    draggedNode = null;
    isPanning = false;
    hoveredNode = null;
    tooltip.style.display = 'none';
    canvas.classList.remove('dragging');
});

canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const pos = getMousePos(e);
    const zoom = e.deltaY < 0 ? 1.1 : 0.9;
    const newScale = Math.max(0.1, Math.min(5, scale * zoom));
    
    offsetX += (pos.x * scale - pos.x * newScale);
    offsetY += (pos.y * scale - pos.y * newScale);
    scale = newScale;
}, {passive: false});

// Toolbar functions
function resetView() {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    alpha = 1.0;
}

function toggleLabels(btn) {
    showLabels = !showLabels;
    btn.classList.toggle('active');
}

function togglePhysics(btn) {
    physicsEnabled = !physicsEnabled;
    btn.classList.toggle('active');
    if (physicsEnabled) alpha = 1.0;
}

function zoomIn() {
    scale = Math.min(5, scale * 1.2);
}

function zoomOut() {
    scale = Math.max(0.1, scale / 1.2);
}

function spreadOut() {
    alpha = 1.0;
    nodes.forEach(n => {
        n.vx += (Math.random() - 0.5) * 10;
        n.vy += (Math.random() - 0.5) * 10;
    });
}

function clusterIn() {
    nodes.forEach(n => {
        n.vx += (W / 2 - n.x) * 0.01;
        n.vy += (H / 2 - n.y) * 0.01;
    });
    alpha = 0.5;
}

// Search
document.getElementById('search').addEventListener('input', e => {
    searchTerm = e.target.value;
});

// Initialize on DOM ready
window.addEventListener('DOMContentLoaded', () => {
    resize();
    initNodePositions();
    window.addEventListener('resize', () => {
        resize();
        alpha = Math.max(alpha, 0.3);
    });
    simulate();
});
"""

content = content[:match.start(2)] + new_logic + content[match.end(2):]

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("✅ 完全重写初始化逻辑:")
print("  - 使用 DOMContentLoaded 确保 DOM 完全加载")
print("  - 改进 canvas 尺寸计算")
print("  - 优化节点初始分布")
print("  - 增强边的可见度 (0.08 → 0.15)")
print("  - 降低标签显示阈值 (degree > 15 → > 10)")
print("  - 添加完整的交互功能")
print("\n🎨 现在刷新浏览器应该能看到彩色交互式图谱了！")
