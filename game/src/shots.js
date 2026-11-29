// Staged screenshot scenes behind ?shot=build|collapse|vehicle|result.
// Each one builds a real structure with the game's own placeBeam/spawnAt,
// then steps the real physics forward, so the frame is what a short game
// really looks like — and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';

function stepN(world, n, audio, particles) {
  for (let i = 0; i < n; i++) world.update(STEP, audio, particles);
}

function trussBridge(world, material) {
  // Deck across the gap, with a lower chord and diagonals.
  const xs = [430, 535, 640, 745, 850];
  for (let i = 0; i < xs.length - 1; i++) {
    world.placeBeam(material, xs[i], 430, xs[i + 1], 430);
  }
  for (let i = 0; i < xs.length - 1; i++) {
    world.placeBeam('wood', xs[i], 470, xs[i + 1], 470);
  }
  for (let i = 0; i < xs.length; i++) {
    world.placeBeam('wood', xs[i], 430, xs[i], 470);
    if (i < xs.length - 1) world.placeBeam('wood', xs[i], 470, xs[i + 1], 430);
  }
  world.placeBeam('wood', 430, 486, 535, 470);
  world.placeBeam('wood', 850, 486, 745, 470);
}

function stageBuild(world, particles) {
  // Half a bridge: one rigid triangle off the left cliff (deck + diagonal
  // between two pinned anchors), a rope dangling toward the next span,
  // a wheel rolling on the cliff and a crate waiting beside it.
  world.tool = 'wood';
  world.placeBeam('wood', 430, 430, 535, 430);
  world.placeBeam('wood', 430, 486, 535, 430);
  world.placeBeam('wood', 535, 430, 535, 470);
  world.placeBeam('rope', 535, 430, 640, 430); // rope reaching for the next span
  world.spawnAt('wheel', 240, 414);
  const wheel = world.parts.find((p) => p.kind === 'wheel');
  if (wheel) for (const pt of wheel.points) pt.px = pt.x - 3.2; // rolling right
  world.spawnAt('crate', 300, 395); // a crate waiting on the left cliff
  world.toast = 'Seret mouse untuk memasang balok — sambung ke baut kuning!';
  world.toastTimer = 99;
  stepN(world, 40, null, particles);
  return true;
}

function stageCollapse(world, particles) {
  // A bare wooden deck (no truss) under a 50 kg test ball dropped from
  // high: beams strain red, snap, and the ball plunges mid-collapse.
  world.tool = 'wood';
  const xs = [430, 535, 640, 745, 850];
  for (let i = 0; i < xs.length - 1; i++) {
    world.placeBeam('wood', xs[i], 430, xs[i + 1], 430);
  }
  world.placeBeam('wood', 430, 486, 535, 430);
  world.placeBeam('wood', 850, 486, 745, 430);
  const ball = world.dropTestBall();
  // Drop the ball straight onto the middle of the deck, from high up,
  // plus a second heavy ball: 100 kg of load snaps the bare deck.
  for (const pt of ball.points) { pt.x = 640; pt.y = 190; pt.px = 640; pt.py = 190; }
  world.spawnAt('ball', 700, 150);
  world.toast = 'Bola uji 50 kg! Jembatan kayu menahan… atau runtuh?';
  world.toastTimer = 99;
  stepN(world, 62, null, particles);
  return true;
}

function stageVehicle(world, particles) {
  // A wheeled cart launches off the left cliff, mid-flight over the gap.
  world.tool = 'wheel';
  world.spawnAt('wheel', 300, 414);
  world.spawnAt('wheel', 370, 414);
  world.spawnAt('crate', 335, 372);
  const wheels = world.parts.filter((p) => p.kind === 'wheel');
  const crate = world.parts.find((p) => p.kind === 'crate');
  // Chassis: link the crate's lower corners to the wheels. These are short
  // links that take the whole cart's weight in flight, so they break only
  // under a very large stretch.
  if (crate && wheels.length === 2) {
    world.engine.addLink(crate.points[3], wheels[0].points[0], 'wood', 1, 0.3, crate);
    world.engine.addLink(crate.points[2], wheels[1].points[0], 'wood', 1, 0.3, crate);
    crate.links.push(world.engine.links[world.engine.links.length - 2]);
    crate.links.push(world.engine.links[world.engine.links.length - 1]);
  }
  // Rolling start: give every vehicle point a rightward velocity.
  for (const part of [...wheels, crate]) {
    if (!part) continue;
    for (const pt of part.points) pt.px = pt.x - 5.2;
  }
  world.toast = 'Kendaraan meluncur! Seberapa jauh ia sampai?';
  world.toastTimer = 99;
  stepN(world, 46, null, particles);
  return true;
}

function stageResult(world, particles) {
  // A steel-deck bridge standing, test ball safely across, result banner up.
  world.tool = 'steel';
  trussBridge(world, 'steel');
  world.placeBeam('rope', 430, 430, 640, 430);
  world.spawnAt('wheel', 200, 414); // rolling on the left cliff, safely ashore
  const wheel = world.parts.find((p) => p.kind === 'wheel');
  if (wheel) for (const pt of wheel.points) pt.px = pt.x - 2.5;
  // The test ball, already across on the right cliff.
  world.dropTestBall();
  const test = world.parts.find((p) => p.kind === 'test');
  if (test) {
    for (const pt of test.points) { pt.x = 950; pt.y = 408; pt.px = 950; pt.py = 408; }
    test.counted = true;
  }
  world.stats.maxLoadKg = 50;
  world.stats.crossed = 1;
  world.stats.bridgeDone = true;
  world.stats.towerM = 6.5;
  world.stats.vehicleM = 12.4;
  world.banner = { text: 'JEMBATAN LULUS!', sub: 'Bola uji 50 kg sampai di seberang — beban maksimum 50 kg', timer: 99, good: true };
  world.toast = 'Tantangan JEMBATAN selesai! Coba menara 10 m.';
  world.toastTimer = 99;
  stepN(world, 40, null, particles);
  return true;
}

export function stageShot(name, world, particles) {
  if (name === 'build') return stageBuild(world, particles);
  if (name === 'collapse') return stageCollapse(world, particles);
  if (name === 'vehicle') return stageVehicle(world, particles);
  if (name === 'result') return stageResult(world, particles);
  return false;
}
