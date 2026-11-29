// RUNTUH! — game state: the canyon, the parts the player builds, the three
// challenges and their scores. No drawing and no browser in here; the
// renderer reads this state, main.js drives it.
import { BREAK, BUDGET, CHALLENGES, COST, FIELD, STEP, STRENGTH, TEST_BALL_KG, TEST_BALL_R } from './config.js';
import { createEngine } from './physics.js';

export const PART_WOOD = 'wood';
export const PART_STEEL = 'steel';
export const PART_ROPE = 'rope';
export const PART_WHEEL = 'wheel';
export const PART_BALL = 'ball';
export const PART_CRATE = 'crate';
export const PART_TEST = 'test';

let nextPartId = 1;

export function createWorld(random) {
  const engine = createEngine();
  const parts = []; // {id, kind, points, links, cost, born, startX}
  const anchors = [];

  // Static terrain: cliff tops, cliff faces, riverbed, floor.
  engine.addSegment(0, FIELD.cliffTop, FIELD.gapLeft, FIELD.cliffTop);
  engine.addSegment(FIELD.gapRight, FIELD.cliffTop, FIELD.width, FIELD.cliffTop);
  engine.addSegment(FIELD.gapLeft, FIELD.cliffTop, FIELD.gapLeft, FIELD.height);
  engine.addSegment(FIELD.gapRight, FIELD.cliffTop, FIELD.gapRight, FIELD.height);
  engine.addSegment(FIELD.gapLeft, 682, FIELD.gapRight, 682);
  engine.addSegment(0, FIELD.height, FIELD.width, FIELD.height);

  // Anchor bolts on the cliff edges: beams snap to these.
  for (const [x, y] of [
    [FIELD.gapLeft, FIELD.cliffTop], [FIELD.gapRight, FIELD.cliffTop],
    [FIELD.gapLeft, 486], [FIELD.gapRight, 486],
    [FIELD.gapLeft - 60, FIELD.cliffTop], [FIELD.gapRight + 60, FIELD.cliffTop],
  ]) {
    const p = engine.addPoint(x, y, 6, 1, true, null);
    anchors.push(p);
  }

  const world = {
    random,
    engine,
    parts,
    anchors,
    tool: 'wood',
    challenge: 'bridge',
    paused: false,
    gravityOn: true,
    spent: 0,
    elapsed: 0,
    snaps: 0,
    testBalls: 0,
    stats: { maxLoadKg: 0, towerM: 0, vehicleM: 0, bridgeDone: false, crossed: 0 },
    best: { loadKg: 0, towerM: 0, vehicleM: 0 },
    toast: '',
    toastTimer: 0,
    banner: null, // {text, sub, timer, good}
    debris: [], // snapped beams, falling as visible planks, then gone
    over: false,
  };

  function partPoints(kind) {
    return parts.filter((p) => p.kind === kind);
  }

  function nearestPoint(x, y, maxDist) {
    let bestP = null;
    let bestD = maxDist;
    for (const p of engine.points) {
      if (p.dead || p.part === null) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; bestP = p; }
    }
    // Anchors are free to join even when a little further away.
    for (const a of anchors) {
      const d = Math.hypot(a.x - x, a.y - y);
      if (d < bestD) { bestD = d; bestP = a; }
    }
    return bestP;
  }

  function newPart(kind, cost) {
    const part = { id: nextPartId++, kind, points: [], links: [], cost, born: world.elapsed, startX: 0 };
    parts.push(part);
    world.spent += cost;
    return part;
  }

  function jointAt(x, y, mass) {
    const found = nearestPoint(x, y, 26);
    if (found) return found;
    const part = { id: nextPartId++, kind: 'joint', points: [], links: [], cost: 0, born: world.elapsed, startX: x };
    parts.push(part);
    const p = engine.addPoint(x, y, 4, mass, false, part);
    part.points.push(p);
    return p;
  }

  function placeBeam(kind, x0, y0, x1, y1) {
    const cost = COST[kind];
    if (world.spent + cost > BUDGET) {
      world.toast = 'Anggaran habis! Hapus bagian lama dulu (alat Hapus / tombol C).';
      world.toastTimer = 2.5;
      return 'budget';
    }
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 24) return 'short';
    if (len > 340) {
      world.toast = 'Terlalu panjang — balok maks 340 px. Sambung beberapa balok.';
      world.toastTimer = 2.5;
      return 'long';
    }
    const mass = kind === 'steel' ? 4 : 2;
    const a = jointAt(x0, y0, mass);
    const b = jointAt(x1, y1, mass);
    if (a === b) return 'same';
    const part = newPart(kind, cost);
    const link = engine.addLink(a, b, kind, kind === 'steel' ? 1 : 0.9, BREAK[kind], part);
    part.points.push(a, b);
    part.links.push(link);
    part.startX = Math.min(a.x, b.x);
    return 'ok';
  }

  function spawnAt(kind, x, y) {
    const cost = COST[kind];
    if (world.spent + cost > BUDGET) {
      world.toast = 'Anggaran habis! Hapus bagian lama dulu.';
      world.toastTimer = 2.5;
      return 'budget';
    }
    const part = newPart(kind, cost);
    if (kind === 'wheel') {
      const p = engine.addPoint(x, y, 16, 3, false, part);
      part.points.push(p);
      part.startX = x;
    } else if (kind === 'ball') {
      const p = engine.addPoint(x, y, 18, 10, false, part);
      part.points.push(p);
      part.startX = x;
    } else if (kind === 'crate') {
      const s = 17;
      const pts = [
        engine.addPoint(x - s, y - s, 5, 2, false, part),
        engine.addPoint(x + s, y - s, 5, 2, false, part),
        engine.addPoint(x + s, y + s, 5, 2, false, part),
        engine.addPoint(x - s, y + s, 5, 2, false, part),
      ];
      part.points.push(...pts);
      const mk = (i, j, type) => engine.addLink(pts[i], pts[j], type, 1, BREAK.crate, part);
      part.links.push(mk(0, 1, 'crate'), mk(1, 2, 'crate'), mk(2, 3, 'crate'), mk(3, 0, 'crate'), mk(0, 2, 'crate'));
      part.startX = x;
    }
    return 'ok';
  }

  function eraseAt(x, y) {
    let bestPart = null;
    let bestD = 34;
    for (const part of parts) {
      if (part.kind === 'joint') continue;
      for (const p of part.points) {
        if (p.dead) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; bestPart = part; }
      }
      for (const l of part.links) {
        if (l.dead) continue;
        const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
        const d = Math.hypot(mx - x, my - y);
        if (d < bestD) { bestD = d; bestPart = part; }
      }
    }
    if (!bestPart) return 'none';
    world.spent = Math.max(0, world.spent - bestPart.cost);
    engine.removePart(bestPart);
    parts.splice(parts.indexOf(bestPart), 1);
    // Drop joints left with no links.
    for (let i = parts.length - 1; i >= 0; i--) {
      const j = parts[i];
      if (j.kind !== 'joint') continue;
      const alive = j.points.some((p) => !p.dead) && engine.links.some((l) => !l.dead && (l.a === j.points[0] || l.b === j.points[0]));
      if (!alive) {
        engine.removePart(j);
        parts.splice(i, 1);
      }
    }
    return 'ok';
  }

  function dropTestBall() {
    const part = newPart(PART_TEST, 0);
    const p = engine.addPoint(FIELD.gapLeft - 90, FIELD.cliffTop - 60, TEST_BALL_R, 20, false, part);
    part.points.push(p);
    part.startX = p.x;
    world.testBalls++;
    world.toast = 'Bola uji 50 kg meluncur! Tahan jembatanmu.';
    world.toastTimer = 2.5;
    return part;
  }

  function clearParts() {
    for (const part of [...parts]) {
      if (part.kind === 'joint') continue;
      world.spent = Math.max(0, world.spent - part.cost);
      engine.removePart(part);
      parts.splice(parts.indexOf(part), 1);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      if (parts[i].kind === 'joint') { engine.removePart(parts[i]); parts.splice(i, 1); }
    }
    engine.prune();
    world.stats.maxLoadKg = 0;
    world.toast = 'Bengkel dibersihkan.';
    world.toastTimer = 2;
  }

  function update(dt, audio, particles) {
    if (world.paused) return;
    world.elapsed += dt;
    if (world.toastTimer > 0) world.toastTimer -= dt;
    if (world.banner && world.banner.timer > 0) world.banner.timer -= dt;

    const events = engine.step();
    for (const s of events.snaps) {
      world.snaps++;
      world.stats.snaps = world.snaps;
      if (audio) audio.snap();
      if (particles) particles.spawnSplinters(s.x, s.y, s.type === 'steel' ? '#9fb4c8' : '#c89b62', 8);
      // The snapped beam keeps falling as a visible plank.
      world.debris.push({
        x: s.x, y: s.y,
        vx: (random() - 0.5) * 140, vy: -30 - random() * 90,
        rot: random() * Math.PI, vr: (random() - 0.5) * 7,
        life: 2.4, max: 2.4, type: s.type, len: 55 + random() * 55,
      });
      if (world.snaps % 3 === 1 && audio) audio.creak();
    }
    for (const t of events.thuds) {
      if (audio) audio.thud(t.strength);
      if (particles && t.strength > 0.35) particles.spawnDust(t.x, t.y, 5);
    }
    for (const s of events.splashes) {
      if (audio) audio.splash();
      if (particles) particles.spawnSplash(s.x, s.y, 12);
    }
    if (world.elapsed % 1 < dt) engine.prune();

    // Debris falls with gravity and fades out.
    for (let i = world.debris.length - 1; i >= 0; i--) {
      const d = world.debris[i];
      d.life -= dt;
      d.vy += 980 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vr * dt;
      if (d.life <= 0 || d.y > 720) world.debris.splice(i, 1);
    }

    // Scores.
    let loadKg = 0;
    let minY = FIELD.cliffTop;
    for (const part of parts) {
      if (part.kind === PART_TEST) {
        for (const p of part.points) {
          if (p.dead) continue;
          if (p.x > FIELD.gapLeft && p.x < FIELD.gapRight && p.y < 560) loadKg += TEST_BALL_KG;
          // Crossed to the right cliff?
          if (p.x > FIELD.gapRight + 30 && p.y < 520 && !part.counted) {
            part.counted = true;
            world.stats.crossed++;
            world.stats.bridgeDone = true;
            world.banner = { text: 'JEMBATAN LULUS!', sub: `Bola uji 50 kg sampai di seberang — beban maksimum ${world.stats.maxLoadKg} kg`, timer: 5, good: true };
            if (audio) audio.success();
            if (particles) particles.spawnBurst(p.x, p.y - 30, '#ffd34d', 24);
          }
          // Fell in the river.
          if (p.y > 636 && !part.sunk) {
            part.sunk = true;
            world.toast = 'Bola uji jatuh ke sungai! Perkuat jembatanmu.';
            world.toastTimer = 3;
            if (audio) audio.fail();
          }
        }
      }
      if (part.kind === 'wheel') {
        for (const p of part.points) {
          if (p.dead) continue;
          const dist = Math.max(0, (p.x - part.startX) / 20);
          if (dist > world.stats.vehicleM) world.stats.vehicleM = Math.round(dist * 10) / 10;
        }
      }
      if (part.kind === 'wood' || part.kind === 'steel' || part.kind === 'rope' || part.kind === 'crate') {
        for (const p of part.points) {
          if (p.dead || p.pinned) continue;
          if (p.y < minY) minY = p.y;
        }
      }
    }
    if (loadKg > world.stats.maxLoadKg) world.stats.maxLoadKg = loadKg;
    const towerM = Math.max(0, (FIELD.cliffTop - minY) / 20);
    if (towerM > world.stats.towerM) world.stats.towerM = Math.round(towerM * 10) / 10;
  }

  world.placeBeam = placeBeam;
  world.spawnAt = spawnAt;
  world.eraseAt = eraseAt;
  world.dropTestBall = dropTestBall;
  world.clearParts = clearParts;
  world.update = update;
  world.nearestPoint = nearestPoint;
  world.partPoints = partPoints;
  world.challenges = CHALLENGES;
  return world;
}
