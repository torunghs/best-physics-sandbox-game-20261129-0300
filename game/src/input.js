// Keyboard + mouse input, normalized to the 1280x720 field. The game reads
// queued clicks and keys once per frame; nothing here knows about the world.
export const ACTION_CONFIRM = 'Enter';
export const ACTION_PAUSE = 'p';
export const ACTION_MUTE = 'm';
export const ACTION_TEST = 't';
export const ACTION_WIND = 'w';
export const ACTION_QUAKE = 'e';
export const ACTION_CLEAR = 'c';
export const ACTION_GRAVITY = 'g';
export const ACTION_DELETE = 'Backspace';

export function createInput(canvas, toField) {
  const clicks = [];
  const keys = [];
  let mouse = { x: 0, y: 0, down: false };
  let drag = null; // {x0, y0, x, y} in field coords while dragging

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return toField((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }

  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    mouse = { x: p.x, y: p.y, down: true };
    drag = { x0: p.x, y0: p.y, x: p.x, y: p.y, button: e.button };
    clicks.push({ x: p.x, y: p.y, button: e.button, kind: 'down' });
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    mouse = { x: p.x, y: p.y, down: mouse.down };
    if (drag) { drag.x = p.x; drag.y = p.y; }
  });
  window.addEventListener('mouseup', (e) => {
    const p = pos(e);
    mouse = { x: p.x, y: p.y, down: false };
    if (drag) {
      clicks.push({ x: p.x, y: p.y, button: drag.button, kind: 'up', x0: drag.x0, y0: drag.y0 });
      drag = null;
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.push(k);
    if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  });

  return {
    takeClicks() { return clicks.splice(0); },
    takeKeys() { return keys.splice(0); },
    mouse() { return mouse; },
    drag() { return drag; },
  };
}
