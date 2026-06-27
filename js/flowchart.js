// ================================================================
// LAKSHMI TANTRAM — Animated Flowchart (Canvas 2D)
// Creation sequence: Parabrahma → Vyuha → Lakshmi → Srishti → Kosha
// ================================================================

(function() {

const NODES = LT.CREATION_FLOW;
const ANIM_DELAY = 180; // ms per node reveal

let canvas, ctx, W, H;
let nodesDrawn = 0;
let selectedNode = null;
let nodePositions = [];
let animTimer = null;
let isAnimating = false;
let scale = 1;

// Layout: nodes arranged in rows by level
function computeLayout() {
  const levelGroups = {};
  NODES.forEach(n => {
    if (!levelGroups[n.level]) levelGroups[n.level] = [];
    levelGroups[n.level].push(n);
  });

  const maxLevel = Math.max(...NODES.map(n => n.level));
  const ROW_H = Math.min(90, (H - 60) / (maxLevel + 1));
  const NW = Math.min(160, W * 0.22);
  const NH = 56;

  nodePositions = [];
  NODES.forEach(node => {
    const group = levelGroups[node.level];
    const idx = group.indexOf(node);
    const total = group.length;
    const spacingX = Math.min(180, (W - 40) / Math.max(total, 1));
    const startX = W / 2 - (total - 1) * spacingX / 2;
    const x = startX + idx * spacingX;
    const y = 40 + node.level * ROW_H;
    nodePositions.push({ id: node.id, x, y, w: NW, h: NH, node, drawn: false, alpha: 0 });
  });
}

function hexToRgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function drawNode(pos, alpha) {
  const { x, y, w, h, node } = pos;
  const isSelected = selectedNode && selectedNode.id === node.id;
  const borderW = isSelected ? 2.5 : 1.5;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Glow
  if (isSelected || alpha === 1) {
    ctx.shadowColor = node.glow || node.color;
    ctx.shadowBlur = isSelected ? 30 : 16;
  }

  // Background
  const grad = ctx.createLinearGradient(x - w/2, y - h/2, x + w/2, y + h/2);
  grad.addColorStop(0, hexToRgba(node.color, 0.15));
  grad.addColorStop(1, hexToRgba(node.color, 0.06));
  ctx.fillStyle = grad;
  ctx.strokeStyle = node.color + (isSelected ? 'FF' : '99');
  ctx.lineWidth = borderW;
  ctx.beginPath();
  ctx.roundRect(x - w/2, y - h/2, w, h, 10);
  ctx.fill();
  ctx.stroke();

  // Icon + Name
  ctx.shadowBlur = 0;
  ctx.font = '16px serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFF';
  ctx.fillText(node.symbol, x, y - 6);

  ctx.font = `bold 12px "Noto Sans Devanagari", sans-serif`;
  ctx.fillStyle = node.color;
  ctx.fillText(node.name.length > 14 ? node.name.slice(0, 13) + '…' : node.name, x, y + 12);

  ctx.font = '9px Rajdhani, sans-serif';
  ctx.fillStyle = 'rgba(200,200,200,0.6)';
  ctx.fillText(`Adhyaya ${node.adhyaya}`, x, y + 24);

  ctx.restore();
}

function drawConnections(alpha) {
  NODES.forEach(node => {
    const from = nodePositions.find(p => p.id === node.id);
    if (!from || !from.drawn) return;
    (node.children || []).forEach(childId => {
      const to = nodePositions.find(p => p.id === childId);
      if (!to || !to.drawn) return;

      ctx.save();
      ctx.globalAlpha = Math.min(from.alpha, to.alpha) * 0.7;
      ctx.strokeStyle = node.color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.shadowColor = node.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y + from.h / 2);
      // Curved line
      const midY = (from.y + from.h / 2 + to.y - to.h / 2) / 2;
      ctx.bezierCurveTo(from.x, midY + 10, to.x, midY - 10, to.x, to.y - to.h / 2);
      ctx.stroke();

      // Arrow
      const angle = Math.atan2(to.y - to.h / 2 - midY + 10, to.x - from.x);
      const ax = to.x, ay = to.y - to.h / 2;
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      ctx.fillStyle = node.color;
      ctx.globalAlpha = Math.min(from.alpha, to.alpha) * 0.9;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 8 * Math.cos(angle - 0.4), ay - 8 * Math.sin(angle - 0.4));
      ctx.lineTo(ax - 8 * Math.cos(angle + 0.4), ay - 8 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  });
}

function render() {
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = 'rgba(10,2,8,0.95)';
  ctx.fillRect(0, 0, W, H);

  // Faint grid
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,0,0.04)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // Stars
  ctx.save();
  for (let i = 0; i < 60; i++) {
    const sx = (i * 137 + 7) % W;
    const sy = (i * 251 + 13) % H;
    ctx.fillStyle = `rgba(255,255,255,${0.1 + (i % 5) * 0.04})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawConnections();

  nodePositions.forEach(pos => {
    if (pos.alpha > 0) drawNode(pos, pos.alpha);
  });
}

function revealNextNode() {
  const nextIdx = nodePositions.findIndex(p => !p.drawn);
  if (nextIdx === -1) { isAnimating = false; return; }
  const pos = nodePositions[nextIdx];
  pos.drawn = true;

  let startTime = null;
  const duration = 500;
  function fadeIn(ts) {
    if (!startTime) startTime = ts;
    const t = Math.min(1, (ts - startTime) / duration);
    pos.alpha = t;
    render();
    if (t < 1) requestAnimationFrame(fadeIn);
    else {
      pos.alpha = 1;
      render();
      animTimer = setTimeout(revealNextNode, ANIM_DELAY);
    }
  }
  requestAnimationFrame(fadeIn);
}

function startAnimation() {
  if (isAnimating) return;
  isAnimating = true;
  nodePositions.forEach(p => { p.drawn = false; p.alpha = 0; });
  selectedNode = null;
  nodesDrawn = 0;
  updateInfoPanel(null);
  revealNextNode();
}

function showAll() {
  if (animTimer) clearTimeout(animTimer);
  isAnimating = false;
  nodePositions.forEach(p => { p.drawn = true; p.alpha = 1; });
  render();
}

function getNodeAt(mx, my) {
  return nodePositions.find(p =>
    p.drawn &&
    mx >= p.x - p.w / 2 && mx <= p.x + p.w / 2 &&
    my >= p.y - p.h / 2 && my <= p.y + p.h / 2
  );
}

function updateInfoPanel(node) {
  const panel = document.getElementById('fc-info-panel');
  if (!panel) return;
  if (!node) {
    panel.innerHTML = `<p style="color:#666;text-align:center;margin-top:40px">↖ Kisi node pe click karo — details yahan dikhenge</p>`;
    return;
  }
  panel.innerHTML = `
    <div class="ni-title">${node.symbol} ${node.name}</div>
    <div class="ni-hinglish">${node.hinglish}</div>
    <div class="ni-desc">${node.desc}</div>
    <div style="margin-top:8px">
      <span class="ni-tag" style="color:${node.color};border-color:${node.color}40">Adhyaya ${node.adhyaya}</span>
      <span class="ni-tag" style="color:#AAA;border-color:#AAA4">Shloka ${node.shloka}</span>
    </div>
    <div style="margin-top:10px;font-size:12px;color:#AAA;font-style:italic;line-height:1.6">${node.english}</div>
    ${node.children && node.children.length ? `
      <div style="margin-top:12px;font-size:12px;color:#888">
        ↓ <b style="color:#FFD700">Isse paida hua:</b>
        ${node.children.map(cid => {
          const child = NODES.find(n => n.id === cid);
          return child ? `<span style="color:${child.color}">${child.name}</span>` : '';
        }).join(', ')}
      </div>
    ` : ''}
  `;
}

function initFlowchart() {
  canvas = document.getElementById('flowchart-canvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');

  function resize() {
    const container = canvas.parentElement;
    W = canvas.width = container.clientWidth || 700;
    H = canvas.height = Math.max(700, window.innerHeight * 0.75);
    computeLayout();
    showAll();
  }

  resize();
  window.addEventListener('resize', resize);

  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    const hit = getNodeAt(mx, my);
    if (hit) {
      selectedNode = selectedNode?.id === hit.node.id ? null : hit.node;
      updateInfoPanel(selectedNode);
      render();
    }
  });

  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    canvas.style.cursor = getNodeAt(mx, my) ? 'pointer' : 'default';
  });

  const animBtn = document.getElementById('fc-anim-btn');
  if (animBtn) animBtn.addEventListener('click', startAnimation);

  const showBtn = document.getElementById('fc-show-btn');
  if (showBtn) showBtn.addEventListener('click', showAll);

  updateInfoPanel(null);
  // Auto-start animation after 500ms
  setTimeout(startAnimation, 500);
}

// Hook into tab clicks
document.addEventListener('click', e => {
  if (e.target.dataset?.tab === 'srishti') {
    setTimeout(() => { computeLayout(); showAll(); }, 50);
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFlowchart);
} else {
  setTimeout(initFlowchart, 100);
}

})();
