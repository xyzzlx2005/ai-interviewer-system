"""Fix graph.html canvas initialization and physics parameters."""
import json
from pathlib import Path

# Read existing HTML
html_path = Path('graphify-out/graph.html')
content = html_path.read_text(encoding='utf-8')

# Fix 1: Canvas initialization - ensure minimum size
old_resize = """let W, H;
function resize() {
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
resize();"""

new_resize = """let W, H;
function resize() {
    W = Math.max(800, wrap.clientWidth);
    H = Math.max(600, wrap.clientHeight);
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
resize();"""

content = content.replace(old_resize, new_resize)

# Fix 2: Better initial node positions - use golden spiral for even distribution
old_init = """// Init positions - spread by type
const typeGroups = {};
nodes.forEach(n => {
    (typeGroups[n.type] = typeGroups[n.type] || []).push(n);
});
const typeKeys = Object.keys(typeGroups);
typeKeys.forEach((t, gi) => {
    const angle = (gi / typeKeys.length) * Math.PI * 2;
    const cx = W/2 + Math.cos(angle) * 200;
    const cy = H/2 + Math.sin(angle) * 200;
    typeGroups[t].forEach((n, i) => {
        const a2 = (i / typeGroups[t].length) * Math.PI * 2;
        const r = 30 + Math.random() * 80;
        n.x = cx + Math.cos(a2) * r;
        n.y = cy + Math.sin(a2) * r;
        n.vx = 0;
        n.vy = 0;
        n.radius = Math.max(6, Math.min(22, n.degree / 2.5));
        n.color = COLORS[n.type] || COLORS.other;
    });
});"""

new_init = """// Init positions - golden spiral distribution
const phi = (1 + Math.sqrt(5)) / 2; // golden ratio
nodes.forEach((n, i) => {
    const theta = 2 * Math.PI * i / phi;
    const r = Math.sqrt(i) * 25;
    n.x = W/2 + r * Math.cos(theta);
    n.y = H/2 + r * Math.sin(theta);
    n.vx = 0;
    n.vy = 0;
    n.radius = Math.max(6, Math.min(22, n.degree / 2.5));
    n.color = COLORS[n.type] || COLORS.other;
});"""

content = content.replace(old_init, new_init)

# Fix 3: Adjust physics parameters for better stability
old_physics = """    // Repulsion (Barnes-Hut would be better but this is fine for 150 nodes)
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
    });"""

new_physics = """    // Repulsion
    for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
            const dx = visibleNodes[j].x - visibleNodes[i].x;
            const dy = visibleNodes[j].y - visibleNodes[i].y;
            const dist2 = dx * dx + dy * dy + 1;
            const dist = Math.sqrt(dist2);
            const force = Math.min(50, 500 / dist2);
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
        const force = (dist - 100) * 0.01;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        s.vx += fx;
        s.vy += fy;
        t.vx -= fx;
        t.vy -= fy;
    });

    // Center gravity
    visibleNodes.forEach(n => {
        n.vx += (W / 2 - n.x) * 0.001;
        n.vy += (H / 2 - n.y) * 0.001;
    });

    // Update positions with damping
    visibleNodes.forEach(n => {
        if (n === draggedNode) return;
        n.vx *= 0.8;
        n.vy *= 0.8;
        n.x += n.vx * alpha;
        n.y += n.vy * alpha;
    });"""

content = content.replace(old_physics, new_physics)

# Write fixed version
html_path.write_text(content, encoding='utf-8')
print(f"✅ Fixed graph.html ({len(content)//1024} KB)")
print("\n修复内容:")
print("  1. Canvas 最小尺寸保证 (800x600)")
print("  2. 节点初始位置使用黄金螺旋分布")
print("  3. 物理参数优化（斥力上限、更强的向心力）")
