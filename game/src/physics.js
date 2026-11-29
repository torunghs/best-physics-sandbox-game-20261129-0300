// Verlet physics: points with previous positions, distance links (beams,
// ropes, crate edges), circles for wheels and balls, and static ground
// segments (cliffs, riverbed). No library — about 200 lines, tuned so a
// wooden bridge sags, a steel one holds, and an overloaded beam snaps.
import { GRAVITY, STEP } from './config.js';

export function createEngine() {
  const points = []; // {x,y,px,py,r,mass,invMass,pinned,part,dead}
  const links = []; // {a,b,rest,type,stiffness,breakStrain,part,dead}
  const segments = []; // static {x1,y1,x2,y2} ground the points collide with
  let gravity = GRAVITY;
  let wind = 0; // extra horizontal acceleration while a gust lasts
  let windTimer = 0;
  let quakeTimer = 0;

  function addPoint(x, y, r, mass, pinned, part) {
    const p = { x, y, px: x, py: y, r, mass, invMass: pinned ? 0 : 1 / mass, pinned, part, dead: false };
    points.push(p);
    return p;
  }

  function addLink(a, b, type, stiffness, breakStrain, part) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const l = { a, b, rest, type, stiffness, breakStrain, part, dead: false, strain: 0, restJoints: [] };
    // Remember the angle this link makes with every link already sharing
    // an endpoint: that is the joint's rest shape. A beam later snaps when
    // a joint folds too far from the shape it was built in (a diagonal
    // placed at 45 degrees is fine at 45 degrees; a straight deck folding
    // into a V is not).
    for (const m of links) {
      if (m.dead) continue;
      for (const p of [a, b]) {
        if (m.a !== p && m.b !== p) continue;
        const other = m.a === p ? m.b : m.a;
        const me = p === a ? b : a;
        const v1x = me.x - p.x, v1y = me.y - p.y;
        const v2x = other.x - p.x, v2y = other.y - p.y;
        const dot = v1x * v2x + v1y * v2y;
        const m1 = Math.hypot(v1x, v1y) || 1, m2 = Math.hypot(v2x, v2y) || 1;
        const angle = Math.acos(Math.max(-1, Math.min(1, dot / (m1 * m2)))) * 180 / Math.PI;
        l.restJoints.push({ p, other: m, angle });
        m.restJoints.push({ p, other: l, angle });
      }
    }
    links.push(l);
    return l;
  }

  function addSegment(x1, y1, x2, y2) {
    segments.push({ x1, y1, x2, y2 });
  }

  function removePart(part) {
    for (const p of points) if (p.part === part) p.dead = true;
    for (const l of links) if (l.part === part) l.dead = true;
  }

  function livePoints() { return points.filter((p) => !p.dead); }
  function liveLinks() { return links.filter((l) => !l.dead); }

  function collidePointSegment(p, s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
    let ox = p.x - cx, oy = p.y - cy;
    const d2 = ox * ox + oy * oy;
    if (d2 >= p.r * p.r || d2 === 0) return 0;
    const d = Math.sqrt(d2);
    ox /= d; oy /= d;
    const push = p.r - d;
    p.x += ox * push; p.y += oy * push;
    return push;
  }

  function collideCircles(p, q) {
    const dx = q.x - p.x, dy = q.y - p.y;
    const min = p.r + q.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min || d2 === 0) return;
    const d = Math.sqrt(d2);
    const overlap = (min - d) / d;
    const w = p.invMass + q.invMass;
    if (w === 0) return;
    const px = dx * overlap * (p.invMass / w);
    const py = dy * overlap * (p.invMass / w);
    const qx = dx * overlap * (q.invMass / w);
    const qy = dy * overlap * (q.invMass / w);
    p.x -= px; p.y -= py;
    q.x += qx; q.y += qy;
  }

  // One fixed step. Returns events the caller turns into sound/particles:
  // {snaps: [{x,y,type}], thuds: [{x,y,strength}], splashes: [{x,y}]}.
  function step(onEvent) {
    const events = { snaps: [], thuds: [], splashes: [] };
    const dt = STEP;
    const g = gravity;
    if (windTimer > 0) windTimer -= dt;
    if (quakeTimer > 0) quakeTimer -= dt;
    const windAcc = windTimer > 0 ? wind : 0;
    const quake = quakeTimer > 0 ? (Math.random() - 0.5) * 900 : 0;

    for (const p of points) {
      if (p.dead || p.pinned) continue;
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      p.x += vx + (windAcc + quake) * dt * dt;
      p.y += vy + g * dt * dt;
    }

    // Constraint relaxation: beams are stiff, ropes only pull.
    for (let iter = 0; iter < 10; iter++) {
      for (const l of links) {
        if (l.dead) continue;
        const { a, b } = l;
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - l.rest) / d;
        // Strain is read on the first pass, before the solver pulls the
        // link back to its rest length: that is the load the link carries.
        // Reading it after the last pass would see almost nothing, and
        // nothing would ever snap. Signed: stretch is positive, a link
        // squeezed shorter is compression, which never snaps a beam.
        if (iter === 0) l.strain = diff;
        if (l.type === 'rope' && diff < 0) continue; // rope goes slack
        const k = l.stiffness * 0.5;
        const w = a.invMass + b.invMass;
        if (w === 0) continue;
        const fa = (a.invMass / w) * k;
        const fb = (b.invMass / w) * k;
        a.x += dx * diff * fa; a.y += dy * diff * fa;
        b.x -= dx * diff * fb; b.y -= dy * diff * fb;
      }
    }

    // Break overloaded links: stretched past their breaking strain.
    for (const l of links) {
      if (l.dead) continue;
      if (l.strain > l.breakStrain) {
        l.dead = true;
        events.snaps.push({ x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2, type: l.type });
      }
    }

    // Beams snap when a joint folds too far from the shape it was built
    // in: a straight deck folding into a V under load, for example.
    const BEND = { wood: 18, steel: 12 };
    for (const p of points) {
      if (p.dead || p.pinned) continue;
      const attached = links.filter((l) => !l.dead && (l.a === p || l.b === p) && (l.type === 'wood' || l.type === 'steel'));
      for (let i = 0; i < attached.length; i++) {
        for (let j = i + 1; j < attached.length; j++) {
          const l1 = attached[i], l2 = attached[j];
          if (l1.type !== l2.type || l1.dead || l2.dead) continue;
          const entry = (l1.restJoints || []).find((e) => e.p === p && e.other === l2);
          if (!entry) continue;
          const o1 = l1.a === p ? l1.b : l1.a;
          const o2 = l2.a === p ? l2.b : l2.a;
          const v1x = o1.x - p.x, v1y = o1.y - p.y;
          const v2x = o2.x - p.x, v2y = o2.y - p.y;
          const dot = v1x * v2x + v1y * v2y;
          const m1 = Math.hypot(v1x, v1y) || 1, m2 = Math.hypot(v2x, v2y) || 1;
          const angle = Math.acos(Math.max(-1, Math.min(1, dot / (m1 * m2)))) * 180 / Math.PI;
          if (Math.abs(angle - entry.angle) > BEND[l1.type]) {
            const victim = Math.abs(l1.strain) >= Math.abs(l2.strain) ? l1 : l2;
            victim.dead = true;
            events.snaps.push({ x: p.x, y: p.y, type: victim.type });
          }
        }
      }
    }

    // Collisions: points against static segments, then against the beams
    // themselves (a ball must rest and roll on a deck, not fall through it).
    // A point pushed out of a beam also shoves the beam's ends a little, so
    // a heavy load really strains the structure it sits on.
    for (const p of points) {
      if (p.dead || p.pinned) continue;
      for (const s of segments) {
        const push = collidePointSegment(p, s);
        if (push > 1.5) {
          const vy = p.y - p.py;
          if (vy > 90) events.thuds.push({ x: p.x, y: p.y, strength: Math.min(1, vy / 600) });
        }
      }
      // River surface: a point dipping under the water line splashes once.
      if (p.y > 640 && p.py <= 640 && p.x > 430 && p.x < 850) {
        events.splashes.push({ x: p.x, y: 640 });
      }
    }
    for (const p of points) {
      if (p.dead || p.pinned) continue;
      for (const l of links) {
        if (l.dead || l.a === p || l.b === p || l.part === p.part) continue;
        const rad = l.type === 'wood' ? 5 : l.type === 'steel' ? 3.5 : l.type === 'rope' ? 1.5 : 3;
        const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - l.a.x) * dx + (p.y - l.a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = l.a.x + dx * t, cy = l.a.y + dy * t;
        let ox = p.x - cx, oy = p.y - cy;
        const min = p.r + rad;
        const d2 = ox * ox + oy * oy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        ox /= d; oy /= d;
        const overlap = min - d;
        p.x += ox * overlap; p.y += oy * overlap;
        // Shove the beam's ends back: the load reaches the structure.
        const w = l.a.invMass + l.b.invMass;
        if (w > 0) {
          const shove = overlap * 0.3;
          l.a.x -= ox * shove * (l.a.invMass / w);
          l.a.y -= oy * shove * (l.a.invMass / w);
          l.b.x -= ox * shove * (l.b.invMass / w);
          l.b.y -= oy * shove * (l.b.invMass / w);
        }
        const vy = p.y - p.py;
        if (vy > 120) events.thuds.push({ x: p.x, y: p.y, strength: Math.min(1, vy / 600) });
      }
    }
    const live = livePoints();
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        // Skip pairs already joined by a link (they hold their distance).
        collideCircles(live[i], live[j]);
      }
    }

    // Cleanup: dead points/links are dropped lazily by the caller.
    if (onEvent) onEvent(events);
    return events;
  }

  function prune() {
    for (let i = points.length - 1; i >= 0; i--) if (points[i].dead) points.splice(i, 1);
    for (let i = links.length - 1; i >= 0; i--) if (links[i].dead) links.splice(i, 1);
  }

  return {
    points, links, segments,
    get gravity() { return gravity; },
    setGravity(v) { gravity = v; },
    gust(strength, seconds) { wind = strength; windTimer = seconds; },
    quake(seconds) { quakeTimer = seconds; },
    get windTimer() { return windTimer; },
    get quakeTimer() { return quakeTimer; },
    addPoint, addLink, addSegment, removePart, livePoints, liveLinks, step, prune,
  };
}
