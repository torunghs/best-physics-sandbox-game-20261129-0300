// Probe: load a ?shot= scene and report link strains / dead links.
const [url] = process.argv.slice(2);
const port = process.env.CDP_PORT || '9226';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) { pending.get(data.id)(data); pending.delete(data.id); }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => { pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(1500);
const ready = await evalJs('!!window.__shotReady');
console.log('ready:', ready);
const info = await evalJs(`(() => {
  const w = window.__world;
  const links = w.engine.links.map((l) => ({ t: l.type, s: +l.strain.toFixed(4), dead: l.dead, rest: Math.round(l.rest) }));
  const byType = {};
  for (const l of links) {
    byType[l.t] = byType[l.t] || { n: 0, dead: 0, maxStrain: 0 };
    byType[l.t].n++;
    if (l.dead) byType[l.t].dead++;
    if (l.s > byType[l.t].maxStrain) byType[l.t].maxStrain = l.s;
  }
  return { snaps: w.snaps, byType, deadLinks: links.filter((l) => l.dead) };
})()`);
console.log(JSON.stringify(info, null, 1));
ws.close();
process.exit(0);
