// RUNTUH! — everything drawn: sky, canyon, river, parts, toolbar, HUD,
// title screen and overlays. Layout constants are exported so the
// playtest driver can click the same spots a player would.
import { BUDGET, FIELD, TOOLS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

export const START_BUTTON = { x: 490, y: 540, w: 300, h: 64 };
export const HELP_BUTTON = { x: 490, y: 620, w: 300, h: 40 };

// Toolbar strip under the HUD: one slot per tool, left to right.
export const TOOL_SLOTS = TOOLS.map((t, i) => ({ id: t.id, x: 16 + i * 118, y: 68, w: 108, h: 44 }));
export const ACTION_BUTTONS = [
  { id: 'test', label: 'UJI BEBAN (T)', x: 862, y: 68, w: 96, h: 44 },
  { id: 'wind', label: 'ANGIN (W)', x: 964, y: 68, w: 96, h: 44 },
  { id: 'quake', label: 'GEMPA (E)', x: 1066, y: 68, w: 96, h: 44 },
  { id: 'pause', label: 'JEDA (P)', x: 1168, y: 68, w: 96, h: 44 },
];
export const CHALLENGE_RECTS = [
  { id: 'bridge', x: 16, y: 122, w: 300, h: 46 },
  { id: 'tower', x: 16, y: 172, w: 300, h: 46 },
  { id: 'vehicle', x: 16, y: 222, w: 300, h: 46 },
];

const WOOD = '#b07a3e';
const WOOD_DARK = '#7d5426';
const STEEL = '#8fa3b5';
const STEEL_DARK = '#5d7080';
const ROPE = '#d9c08a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let time = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = 1280 * dpr;
    canvas.height = 720 * dpr;
    scale = dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBackground(world) {
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, '#8ec9ee');
    sky.addColorStop(0.55, '#cfe8f7');
    sky.addColorStop(1, '#f6e3b8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 720);
    // Sun + clouds.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1120, 90, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 430 + time * 12) % 1400) - 60;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = '#a8c98a';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.quadraticCurveTo(200, 330, 430, 430);
    ctx.quadraticCurveTo(640, 350, 850, 430);
    ctx.quadraticCurveTo(1080, 330, 1280, 430);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();

    // Cliffs.
    drawCliff(0, FIELD.gapLeft);
    drawCliff(FIELD.gapRight, 1280);

    // River in the gap.
    const river = ctx.createLinearGradient(0, 640, 0, 720);
    river.addColorStop(0, '#4aa3d8');
    river.addColorStop(1, '#2b6ea6');
    ctx.fillStyle = river;
    ctx.fillRect(FIELD.gapLeft, 640, FIELD.gapRight - FIELD.gapLeft, 80);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const wy = 652 + i * 16;
      ctx.beginPath();
      for (let x = FIELD.gapLeft; x <= FIELD.gapRight; x += 16) {
        const y = wy + Math.sin(x * 0.05 + time * 2 + i * 1.7) * 3;
        if (x === FIELD.gapLeft) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(FIELD.gapLeft, 682, FIELD.gapRight - FIELD.gapLeft, 38);
  }

  function drawCliff(x0, x1) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(x0, FIELD.cliffTop, x1 - x0, 720 - FIELD.cliffTop);
    // Rock strata.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x0, FIELD.cliffTop + 40 + i * 60, x1 - x0, 8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 5; i++) {
      const rx = x0 + ((i * 97 + 31) % Math.max(1, (x1 - x0 - 40)));
      ctx.beginPath(); ctx.ellipse(rx, FIELD.cliffTop + 90 + i * 55, 26, 12, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // Grass top.
    ctx.fillStyle = '#5da24a';
    ctx.fillRect(x0, FIELD.cliffTop - 6, x1 - x0, 12);
    ctx.fillStyle = '#4c8a3e';
    for (let x = x0; x < x1; x += 18) {
      ctx.beginPath(); ctx.moveTo(x, FIELD.cliffTop - 6); ctx.lineTo(x + 5, FIELD.cliffTop - 16); ctx.lineTo(x + 10, FIELD.cliffTop - 6); ctx.fill();
    }
  }

  function drawLink(l) {
    const { a, b } = l;
    if (l.type === 'rope') {
      // Sagging rope: a quadratic dip between the ends.
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const sag = Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
      ctx.strokeStyle = ROPE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my + sag, b.x, b.y);
      ctx.stroke();
      return;
    }
    const strain = Math.min(1, l.strain / l.breakStrain);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const w = l.type === 'steel' ? 7 : 10;
    // Beam body.
    ctx.strokeStyle = l.type === 'steel' ? STEEL : WOOD;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    // Strain tint: the closer to snapping, the redder.
    if (strain > 0.45) {
      ctx.strokeStyle = `rgba(214,48,32,${0.25 + strain * 0.55})`;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Grain / bolts.
    ctx.strokeStyle = l.type === 'steel' ? STEEL_DARK : WOOD_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * 2, a.y + ny * 2);
    ctx.lineTo(b.x + nx * 2, b.y + ny * 2);
    ctx.stroke();
    if (l.type === 'steel') {
      ctx.fillStyle = STEEL_DARK;
      for (const t of [0.25, 0.5, 0.75]) {
        ctx.beginPath(); ctx.arc(a.x + dx * t, a.y + dy * t, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawPoint(p, part) {
    if (part && part.kind === 'wheel') {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 2.5;
      const ang = (p.x * 0.05) % (Math.PI * 2);
      for (let i = 0; i < 3; i++) {
        const a = ang + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (part && (part.kind === 'ball' || part.kind === 'test')) {
      const r = p.r;
      const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
      if (part.kind === 'test') { g.addColorStop(0, '#7d8590'); g.addColorStop(1, '#2f3338'); }
      else { g.addColorStop(0, '#9aa2ad'); g.addColorStop(1, '#565d66'); }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(part.kind === 'test' ? '50kg' : '', p.x, p.y);
      return;
    }
    if (part && part.kind === 'joint') {
      ctx.fillStyle = '#5b3a1a';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
      return;
    }
    // Crate corner.
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }

  function drawCrate(part) {
    const pts = part.points;
    if (pts.length < 4) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = '#c89b62';
    ctx.fill();
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
    ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
  }

  function drawAnchors(world) {
    for (const a of world.anchors) {
      ctx.fillStyle = '#3f3f3f';
      ctx.beginPath(); ctx.arc(a.x, a.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(a.x, a.y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawDebris(world) {
    for (const d of world.debris) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, d.life / d.max));
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.type === 'steel' ? STEEL : WOOD;
      ctx.fillRect(-d.len / 2, -5, d.len, 10);
      ctx.fillStyle = d.type === 'steel' ? STEEL_DARK : WOOD_DARK;
      ctx.fillRect(-d.len / 2, -1.5, d.len, 3);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(particles) {
    for (const p of particles.list) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.kind === 'text') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'chip') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawToolbar(world, drag) {
    // Strip.
    ctx.fillStyle = 'rgba(24,20,14,0.82)';
    roundRect(ctx, 8, 62, 1264, 56, 10);
    ctx.fill();
    for (const slot of TOOL_SLOTS) {
      const tool = TOOLS.find((t) => t.id === slot.id);
      const active = world.tool === slot.id;
      ctx.fillStyle = active ? '#ffd34d' : 'rgba(255,255,255,0.14)';
      roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fill();
      ctx.fillStyle = active ? '#241a08' : '#f5ecd7';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${tool.key}. ${tool.name}`, slot.x + slot.w / 2, slot.y + 16);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = active ? '#5b4a1e' : '#cbbf9e';
      ctx.fillText(`biaya ${tool.cost}`, slot.x + slot.w / 2, slot.y + 33);
    }
    for (const b of ACTION_BUTTONS) {
      ctx.fillStyle = 'rgba(120,200,120,0.25)';
      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#7ec87e';
      ctx.lineWidth = 1.5;
      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.stroke();
      ctx.fillStyle = '#dff5df';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
    }
    // Drag preview for beams/ropes.
    if (drag && (world.tool === 'wood' || world.tool === 'steel' || world.tool === 'rope')) {
      const snapped = snapPreview(world, drag.x, drag.y);
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = world.tool === 'rope' ? ROPE : (world.tool === 'steel' ? STEEL : WOOD);
      ctx.lineWidth = world.tool === 'steel' ? 7 : 9;
      ctx.beginPath();
      ctx.moveTo(drag.x0, drag.y0);
      ctx.lineTo(snapped.x, snapped.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(snapped.x, snapped.y, 6, 0, Math.PI * 2); ctx.fill();
      const len = Math.hypot(snapped.x - drag.x0, snapped.y - drag.y0);
      ctx.fillStyle = '#241a08';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(len)} px`, snapped.x + 12, snapped.y - 10);
    }
  }

  function snapPreview(world, x, y) {
    // Snap to grid and to existing joints, like placeBeam does.
    const p = world.nearestPoint(x, y, 26);
    if (p) return { x: p.x, y: p.y };
    return { x: Math.round(x / 20) * 20, y: Math.round(y / 20) * 20 };
  }

  function drawHUD(world) {
    ctx.fillStyle = 'rgba(24,20,14,0.88)';
    ctx.fillRect(0, 0, 1280, 56);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('RUNTUH! Bengkel Jembatan', 16, 29);
    ctx.fillStyle = '#f5ecd7';
    ctx.font = '14px sans-serif';
    const s = world.stats;
    ctx.fillText(`Beban maks: ${s.maxLoadKg} kg`, 350, 29);
    ctx.fillText(`Menara: ${s.towerM} m`, 510, 29);
    ctx.fillText(`Kendaraan: ${s.vehicleM} m`, 645, 29);
    ctx.fillText(`Runtuh: ${world.snaps}x`, 805, 29);
    ctx.fillStyle = world.spent > BUDGET * 0.8 ? '#ff9a7a' : '#dff5df';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Anggaran: ${world.spent}/${BUDGET}`, 1264, 29);
    ctx.textAlign = 'left';
    // Gravity + pause state.
    ctx.fillStyle = '#cbbf9e';
    ctx.font = '12px sans-serif';
    ctx.fillText(world.paused ? '⏸ JEDA (P)' : (world.gravityOn ? 'Gravitasi: ON (G)' : 'Gravitasi: OFF (G)'), 940, 29);
  }

  function drawChallenges(world) {
    for (const r of CHALLENGE_RECTS) {
      const c = world.challenges.find((x) => x.id === r.id);
      const active = world.challenge === r.id;
      const done = r.id === 'bridge' ? world.stats.bridgeDone
        : r.id === 'tower' ? world.stats.towerM >= 10
        : world.stats.vehicleM >= 20;
      ctx.fillStyle = active ? 'rgba(255,211,77,0.92)' : 'rgba(24,20,14,0.75)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.fillStyle = active ? '#241a08' : '#f5ecd7';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${done ? '✓ ' : ''}${c.name}`, r.x + 10, r.y + 15);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = active ? '#5b4a1e' : '#cbbf9e';
      ctx.fillText(c.desc, r.x + 10, r.y + 33);
    }
  }

  function drawToast(world) {
    if (world.toastTimer <= 0 || !world.toast) return;
    ctx.globalAlpha = Math.min(1, world.toastTimer);
    ctx.font = '14px sans-serif';
    const w = ctx.measureText(world.toast).width + 36;
    ctx.fillStyle = 'rgba(24,20,14,0.85)';
    roundRect(ctx, 640 - w / 2, 664, w, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f5ecd7';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(world.toast, 640, 682);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawBanner(world) {
    const b = world.banner;
    if (!b || b.timer <= 0) return;
    ctx.globalAlpha = Math.min(1, b.timer);
    ctx.fillStyle = b.good ? 'rgba(38,110,52,0.92)' : 'rgba(140,40,20,0.92)';
    roundRect(ctx, 340, 250, 600, 110, 14);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, 640, 292);
    ctx.font = '15px sans-serif';
    ctx.fillText(b.sub, 640, 328);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawTitle(world, best) {
    drawBackground(world);
    // Decorative standing bridge drawn straight on the canvas.
    ctx.strokeStyle = WOOD; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(430, 430); ctx.lineTo(560, 400); ctx.lineTo(690, 400); ctx.lineTo(850, 430);
    ctx.stroke();
    ctx.strokeStyle = ROPE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 430); ctx.lineTo(560, 400); ctx.moveTo(800, 430); ctx.lineTo(690, 400); ctx.stroke();
    ctx.fillStyle = 'rgba(24,20,14,0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RUNTUH!', 640, 190);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Bengkel Jembatan', 640, 238);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#f5ecd7';
    ctx.fillText('Sandbox fisika Indonesia: bangun jembatan, menara, dan kendaraan', 640, 290);
    ctx.fillText('dari balok, tali, dan roda — lalu uji sampai runtuh.', 640, 316);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#cbbf9e';
    ctx.fillText('Mouse: seret untuk memasang balok • Klik: taruh roda / bola / peti • 1–7: alat • T: uji beban • W: angin • E: gempa • P: jeda', 640, 360);
    ctx.fillText('Tantangan: jembatan 50 kg • menara 10 m • kendaraan 20 m', 640, 386);
    if (best && (best.loadKg > 0 || best.towerM > 0 || best.vehicleM > 0)) {
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`Rekor: beban ${best.loadKg} kg • menara ${best.towerM} m • kendaraan ${best.vehicleM} m`, 640, 424);
    }
    ctx.fillStyle = '#ffd34d';
    roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12);
    ctx.fill();
    ctx.fillStyle = '#241a08';
    ctx.font = 'bold 26px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('MULAI MEMBANGUN', 640, START_BUTTON.y + 33);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, HELP_BUTTON.x, HELP_BUTTON.y, HELP_BUTTON.w, HELP_BUTTON.h, 8);
    ctx.fill();
    ctx.fillStyle = '#f5ecd7';
    ctx.font = '15px sans-serif';
    ctx.fillText('Cara main (H)', 640, HELP_BUTTON.y + 21);
    ctx.textAlign = 'left';
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(24,20,14,0.92)';
    roundRect(ctx, 290, 120, 700, 470, 14);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARA MAIN', 640, 165);
    ctx.fillStyle = '#f5ecd7';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      '1  Balok Kayu — seret mouse dari satu titik ke titik lain.',
      '2  Balok Baja — kuat & mahal, untuk bentang panjang.',
      '3  Tali — hanya menahan tarikan; cocok untuk jembatan gantung.',
      '4  Roda — klik untuk menaruh roda yang menggelinding.',
      '5  Bola Besi — klik untuk menjatuhkan beban berat.',
      '6  Peti — klik untuk menaruh peti sebagai pemberat / dinding.',
      '7  Hapus — klik bagian untuk menghapus & mengembalikan anggaran.',
      '',
      'T  Uji beban: bola 50 kg meluncur dari tebing kiri.',
      'W  Angin: hembusan kencang 3 detik.   E  Gempa: guncangan 2 detik.',
      'G  Gravitasi on/off.   P / Spasi  Jeda.   C  Bersihkan bengkel.',
      'M  Suara on/off.   H  Tutup panel ini.',
      '',
      'Balok patah bila terlalu tegang — lihat warnanya memerah dulu.',
      'Titik kuning di tebing adalah baut jangkar: balok menempel di sana.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 320, 205 + i * 26));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbbf9e';
    ctx.fillText('Tekan H atau Enter untuk kembali', 640, 560);
    ctx.textAlign = 'left';
  }

  function draw(world, screen, opts, particles, drag) {
    time += 1 / 60;
    ctx.clearRect(0, 0, 1280, 720);
    if (screen === SCREEN_TITLE) {
      drawTitle(world, opts.best);
      if (opts.helpOpen) drawHelp();
      return;
    }
    drawBackground(world);
    drawAnchors(world);
    // Crates first (filled shapes), then links, then points.
    for (const part of world.parts) {
      if (part.kind === 'crate') drawCrate(part);
    }
    for (const l of world.engine.links) {
      if (!l.dead) drawLink(l);
    }
    for (const p of world.engine.points) {
      if (!p.dead) drawPoint(p, p.part);
    }
    drawDebris(world);
    drawParticles(particles);
    drawChallenges(world);
    drawToolbar(world, drag);
    drawHUD(world);
    drawToast(world);
    drawBanner(world);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(24,20,14,0.55)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JEDA', 640, 340);
      ctx.font = '17px sans-serif';
      ctx.fillText('Tekan P atau Spasi untuk lanjut', 640, 380);
      ctx.textAlign = 'left';
    }
    if (opts.helpOpen) drawHelp();
  }

  return { draw, resize };
}

// Hit-testing shared by main.js and the playtest: what did this click hit?
export function hitAt(world, x, y) {
  if (y < 56) return null;
  for (const slot of TOOL_SLOTS) {
    if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
      return { type: 'tool', id: slot.id };
    }
  }
  for (const b of ACTION_BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      return { type: 'action', id: b.id };
    }
  }
  for (const r of CHALLENGE_RECTS) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return { type: 'challenge', id: r.id };
    }
  }
  if (x >= START_BUTTON.x && x <= START_BUTTON.x + START_BUTTON.w
    && y >= START_BUTTON.y && y <= START_BUTTON.y + START_BUTTON.h) {
    return { type: 'start' };
  }
  return { type: 'field', x, y };
}
