// Tiny floating-text / burst / splash particles. Pure presentation: they
// never change the physics.
export function createParticles(random) {
  const list = [];
  const MAX = 240;

  function add(p) {
    if (list.length >= MAX) list.shift();
    list.push(p);
  }

  return {
    list,
    spawnBurst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = random() * Math.PI * 2;
        const s = 40 + random() * 160;
        add({ kind: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5 + random() * 0.5, max: 1, color, size: 2 + random() * 3 });
      }
    },
    spawnSplinters(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = random() * Math.PI * 2;
        const s = 60 + random() * 200;
        add({ kind: 'chip', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, rot: random() * 6.28, vr: (random() - 0.5) * 12, life: 0.7 + random() * 0.6, max: 1.3, color, size: 3 + random() * 5 });
      }
    },
    spawnSplash(x, y, n) {
      for (let i = 0; i < n; i++) {
        add({ kind: 'drop', x: x + (random() - 0.5) * 30, y, vx: (random() - 0.5) * 120, vy: -120 - random() * 220, life: 0.5 + random() * 0.4, max: 0.9, color: '#7ec8f0', size: 2 + random() * 3 });
      }
    },
    spawnDust(x, y, n) {
      for (let i = 0; i < n; i++) {
        add({ kind: 'dot', x: x + (random() - 0.5) * 20, y: y + (random() - 0.5) * 10, vx: (random() - 0.5) * 40, vy: -10 - random() * 40, life: 0.6 + random() * 0.5, max: 1.1, color: '#cbb28a', size: 2 + random() * 3 });
      }
    },
    spawnFloatText(x, y, text, color) {
      add({ kind: 'text', x, y, vx: 0, vy: -46, life: 1.4, max: 1.4, color, text });
    },
    spawnRing(x, y, color) {
      add({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, color, size: 6 });
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) { list.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'dot' || p.kind === 'chip' || p.kind === 'drop') p.vy += 500 * dt;
        if (p.kind === 'chip') p.rot += p.vr * dt;
        if (p.kind === 'ring') p.size += 260 * dt;
      }
    },
  };
}
