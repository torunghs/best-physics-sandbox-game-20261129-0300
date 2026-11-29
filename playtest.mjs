// Playtest driver for RUNTUH!: starts a real game in headless Chrome,
// builds one beam with a real mouse drag, spawns a wheel, drops the 50 kg
// test ball, and reports the outcome plus console errors.
const [url] = process.argv.slice(2);
const port = process.env.CDP_PORT || '9226';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const errors = [];
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) { pending.get(data.id)(data); pending.delete(data.id); }
  else if (data.method === 'Runtime.exceptionThrown') {
    errors.push(JSON.stringify(data.params.exceptionDetails).slice(0, 500));
  } else if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
    errors.push(JSON.stringify(data.params.args).slice(0, 500));
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => { pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errors.push(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}
async function drag(x0, y0, x1, y1) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps, button: 'left' });
    await sleep(30);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
  await sleep(200);
}
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(2500);

console.log('screen at load:', await evalJs('window.__screen()'));
await click(640, 572); // MULAI MEMBANGUN
await sleep(500);
console.log('screen after start:', await evalJs('window.__screen()'));
if (await evalJs('window.__screen()') !== 'play') { console.log('PLAYTEST FAIL: did not reach play'); process.exit(1); }

// Build one wooden beam: drag from the left cliff anchor to mid-gap.
await drag(430, 430, 535, 430);
const afterBeam = await evalJs('({parts: window.__world.parts.length, links: window.__world.engine.links.length, spent: window.__world.spent})');
console.log('after beam drag:', JSON.stringify(afterBeam));
if (afterBeam.links < 1) { console.log('PLAYTEST FAIL: no beam placed'); process.exit(1); }

// Select the wheel tool (slot 4) and spawn a wheel on the left cliff.
await click(424, 90);
await click(300, 414);
const afterWheel = await evalJs('({wheels: window.__world.parts.filter(p=>p.kind==="wheel").length, spent: window.__world.spent})');
console.log('after wheel spawn:', JSON.stringify(afterWheel));
if (afterWheel.wheels < 1) { console.log('PLAYTEST FAIL: no wheel spawned'); process.exit(1); }

// Drop the 50 kg test ball via the UJI BEBAN button.
await click(910, 90);
await sleep(3000);
const afterTest = await evalJs('({testBalls: window.__world.testBalls, elapsed: Math.round(window.__world.elapsed), snaps: window.__world.snaps, points: window.__world.engine.points.length, stats: window.__world.stats})');
console.log('after test ball + 3s:', JSON.stringify(afterTest));
console.log('console errors:', errors.length ? errors : 'none');
if (afterTest.testBalls < 1) { console.log('PLAYTEST FAIL: no test ball'); process.exit(1); }
if (afterTest.elapsed < 2) { console.log('PLAYTEST FAIL: simulation clock did not advance'); process.exit(1); }
if (errors.length) { console.log('PLAYTEST FAIL: console errors'); process.exit(1); }
console.log('PLAYTEST PASS: beam built, wheel spawned, test ball dropped, sim running');
ws.close();
process.exit(0);
