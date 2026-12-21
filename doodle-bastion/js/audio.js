// Tiny synthesized sound effects (no audio files needed, works offline).
const Sfx = (() => {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'square', vol = 0.08, slide = 0) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  }
  function noise(dur, vol = 0.08) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), g = a.createGain();
    g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(a.destination); s.start();
  }
  let lastHit = 0;
  return {
    unlock: ac,
    toggle() { muted = !muted; return muted; },
    shoot() { tone(520, 0.12, 'triangle', 0.09, -300); },
    hit() { const t = performance.now(); if (t - lastHit < 40) return; lastHit = t; noise(0.06, 0.05); },
    spawn() { tone(330, 0.08, 'square', 0.05, 200); },
    coin() { tone(880, 0.07, 'square', 0.03, 300); },
    spell() { tone(200, 0.4, 'sawtooth', 0.06, 600); },
    boom() { noise(0.35, 0.12); tone(90, 0.35, 'sine', 0.15, -50); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.08), i * 120)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 160)); },
    buy() { tone(660, 0.1, 'square', 0.05, 400); },
  };
})();
