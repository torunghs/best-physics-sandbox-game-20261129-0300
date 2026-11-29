// All sound is synthesized with WebAudio: no audio files, no network.
// Thuds, creaks, snaps, splashes and a little success jingle.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch { return null; }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch { /* audio is best-effort */ }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(filter); filter.connect(g); g.connect(master);
      src.start(t0);
    } catch { /* audio is best-effort */ }
  }

  return {
    get muted() { return muted; },
    unlock,
    toggleMute() { muted = !muted; return muted; },
    click() { tone(660, 0.06, 'square', 0.12); },
    pickup() { tone(520, 0.08, 'triangle', 0.18, 780); },
    place() { tone(220, 0.09, 'triangle', 0.22, 160); noise(0.05, 0.1, 900); },
    thud(strength) {
      const v = Math.min(1, Math.max(0.05, strength));
      noise(0.12, 0.25 * v, 300 + 500 * v);
      tone(90, 0.12, 'sine', 0.3 * v, 45);
    },
    creak() { tone(140 + Math.random() * 60, 0.25, 'sawtooth', 0.05, 90); },
    snap() { noise(0.18, 0.4, 2400); tone(320, 0.12, 'square', 0.15, 70); },
    splash() { noise(0.35, 0.3, 1200); tone(300, 0.3, 'sine', 0.12, 90); },
    success() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.22), i * 110);
      });
    },
    fail() { tone(220, 0.5, 'sawtooth', 0.12, 110); },
  };
}
