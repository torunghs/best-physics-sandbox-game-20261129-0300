// RUNTUH! — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: title, play, paused. ?seed=N fixes the world; ?shot=build|
// collapse|vehicle|result stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CLEAR, ACTION_CONFIRM, ACTION_GRAVITY, ACTION_MUTE, ACTION_PAUSE, ACTION_QUAKE, ACTION_TEST, ACTION_WIND } from './input.js';
import { createParticles } from './particles.js';
import { createWorld } from './world.js';
import { createRenderer, hitAt, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, START_BUTTON } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const particles = createParticles(random);
const audio = createAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas, (nx, ny) => ({ x: nx * 1280, y: ny * 720 }));

let screen = SCREEN_TITLE;
let helpOpen = false;
let best = { loadKg: 0, towerM: 0, vehicleM: 0 };
try {
  const saved = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? 'null');
  if (saved) best = { loadKg: saved.loadKg || 0, towerM: saved.towerM || 0, vehicleM: saved.vehicleM || 0 };
} catch { /* storage can be off */ }

function saveBest() {
  try { window.localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* storage can be off */ }
}

function announce(text) {
  status.textContent = text;
}

function startGame() {
  audio.unlock();
  screen = SCREEN_PLAY;
  helpOpen = false;
  announce('Bangun jembatanmu — seret mouse untuk memasang balok.');
}

function snapPoint(x, y) {
  const p = world.nearestPoint(x, y, 26);
  if (p) return { x: p.x, y: p.y };
  return { x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID };
}

function doAction(id) {
  if (id === 'test') { world.dropTestBall(); audio.pickup(); }
  else if (id === 'wind') {
    world.engine.gust(700, 3);
    world.toast = 'Angin kencang! Tahan strukturnya.';
    world.toastTimer = 2.5;
    audio.thud(0.4);
  } else if (id === 'quake') {
    world.engine.quake(2);
    world.toast = 'Gempa! Semua berguncang.';
    world.toastTimer = 2.5;
    audio.thud(0.7);
  } else if (id === 'pause') {
    world.paused = !world.paused;
    screen = world.paused ? SCREEN_PAUSED : SCREEN_PLAY;
  }
}

function handleClick(click) {
  audio.unlock();
  if (helpOpen) { helpOpen = false; return; }
  if (screen === SCREEN_TITLE) {
    const hit = hitAt(world, click.x, click.y);
    if (hit && hit.type === 'start') { startGame(); return; }
    if (click.x >= 490 && click.x <= 790 && click.y >= 620 && click.y <= 660) { helpOpen = true; }
    return;
  }
  if (screen === SCREEN_PAUSED) {
    if (click.kind === 'down') { world.paused = false; screen = SCREEN_PLAY; }
    return;
  }
  if (click.kind !== 'down' && click.kind !== 'up') return;
  const hit = hitAt(world, click.x, click.y);
  if (!hit) return;
  // Toolbar / action / challenge buttons act on press only, not release.
  if (hit.type === 'tool' || hit.type === 'action' || hit.type === 'challenge') {
    if (click.kind !== 'down') return;
  }
  if (hit.type === 'tool') {
    world.tool = hit.id;
    audio.click();
    return;
  }
  if (hit.type === 'action') { doAction(hit.id); return; }
  if (hit.type === 'challenge') {
    world.challenge = hit.id;
    audio.click();
    return;
  }
  if (hit.type !== 'field') return;
  // Field interaction, by tool.
  if (click.kind === 'up' && (world.tool === 'wood' || world.tool === 'steel' || world.tool === 'rope')) {
    const dx = click.x - click.x0, dy = click.y - click.y0;
    if (Math.hypot(dx, dy) < 12) return; // a tap is not a beam
    const a = snapPoint(click.x0, click.y0);
    const b = snapPoint(click.x, click.y);
    const result = world.placeBeam(world.tool, a.x, a.y, b.x, b.y);
    if (result === 'ok') audio.place();
    return;
  }
  if (click.kind !== 'down') return;
  if (world.tool === 'wheel' || world.tool === 'ball' || world.tool === 'crate') {
    if (world.spawnAt(world.tool, click.x, click.y) === 'ok') audio.place();
  } else if (world.tool === 'erase') {
    if (world.eraseAt(click.x, click.y) === 'ok') audio.click();
  }
}

function handleKey(key) {
  if (key === ACTION_CONFIRM) {
    audio.unlock();
    if (helpOpen) { helpOpen = false; return; }
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_PAUSED) { world.paused = false; screen = SCREEN_PLAY; }
    return;
  }
  if (key === 'h') { helpOpen = !helpOpen; return; }
  if (key === ACTION_MUTE) { audio.toggleMute(); return; }
  if (screen === SCREEN_TITLE) return;
  if (key === ACTION_PAUSE || key === ' ') {
    world.paused = !world.paused;
    screen = world.paused ? SCREEN_PAUSED : SCREEN_PLAY;
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (key >= '1' && key <= '7') {
    const tools = ['wood', 'steel', 'rope', 'wheel', 'ball', 'crate', 'erase'];
    world.tool = tools[Number(key) - 1];
    audio.click();
    return;
  }
  if (key === ACTION_TEST) doAction('test');
  else if (key === ACTION_WIND) doAction('wind');
  else if (key === ACTION_QUAKE) doAction('quake');
  else if (key === ACTION_GRAVITY) {
    world.gravityOn = !world.gravityOn;
    world.engine.setGravity(world.gravityOn ? 980 : 0);
    world.toast = world.gravityOn ? 'Gravitasi menyala.' : 'Gravitasi mati — semua melayang!';
    world.toastTimer = 2;
  } else if (key === ACTION_CLEAR) {
    world.clearParts();
    audio.click();
  }
}

function stage(name) {
  if (!stageShot(name, world, particles)) return;
  renderer.draw(world, SCREEN_PLAY, { best, muted: audio.muted, helpOpen: false }, particles, null);
  renderer.draw(world, SCREEN_PLAY, { best, muted: audio.muted, helpOpen: false }, particles, null);
  window.__shotReady = true;
}

window.__shot = stage;
window.__world = world;
window.__screen = () => screen;

if (shot) {
  // Staged screenshot mode: one scene, no loop, no audio.
  renderer.resize();
  stage(shot);
} else {
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    for (const click of input.takeClicks()) handleClick(click);
    for (const key of input.takeKeys()) handleKey(key);
    if (screen === SCREEN_PLAY && !world.paused) {
      acc += dt;
      while (acc >= STEP) {
        world.update(STEP, audio, particles);
        acc -= STEP;
      }
      particles.update(dt);
      // Record bests.
      if (world.stats.maxLoadKg > best.loadKg) { best.loadKg = world.stats.maxLoadKg; saveBest(); }
      if (world.stats.towerM > best.towerM) { best.towerM = world.stats.towerM; saveBest(); }
      if (world.stats.vehicleM > best.vehicleM) { best.vehicleM = world.stats.vehicleM; saveBest(); }
    } else {
      particles.update(dt);
    }
    renderer.draw(world, screen, { best, muted: audio.muted, helpOpen }, particles, input.drag());
  }
  requestAnimationFrame(frame);
}
