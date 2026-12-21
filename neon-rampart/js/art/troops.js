// Player troops: stick figures whose gear gets more detailed in each world.
// World 1 is flat ink, world 2 is neon, worlds 3-6 add cloth, shading, metal and glow.

// Skeleton for a gait (p = stride phase, a = attack swing 0..1, 1 = just struck). Faces right, feet at y=0.
function pose(move, p, a) {
  const strike = Math.sin(a * Math.PI);
  const s = Math.sin(p), c = Math.cos(p);
  let lean = 0, lift = 0, crouch = 0, stride = 9, legs = true;
  if (move === 'dash') { const burst = Math.max(0, Math.sin(p * 0.5)); lean = 0.15 + burst * 0.45; stride = 4 + burst * 10; crouch = burst * 3; }
  else if (move === 'glide') { lean = 0.12; stride = 2; lift = 5 + Math.sin(p * 0.5) * 2; }
  else if (move === 'jog') { lean = 0.08; stride = 8; lift = Math.abs(c) * 2; }
  else if (move === 'stomp') { lean = 0.05; stride = 7; crouch = Math.max(0, -Math.sin(p * 0.6)) * 3; }
  else if (move === 'march') { lean = 0.12; stride = 7; }
  lean += strike * 0.15;
  const hipY = -20 + crouch - lift;
  const hip = [0, hipY];
  const neck = [Math.sin(lean) * 18, hipY - Math.cos(lean) * 18];
  const head = [neck[0] + Math.sin(lean) * 8, neck[1] - Math.cos(lean) * 8];
  const sw = move === 'dash' ? Math.sin(p * 1.4) : s;
  const fL = [sw * stride, -lift - (move === 'stomp' ? Math.max(0, sw) * 4 : 0)];
  const fR = [-sw * stride, -lift - (move === 'stomp' ? Math.max(0, -sw) * 4 : 0)];
  const kL = [lerp(hip[0], fL[0], 0.5) + 3, lerp(hip[1], fL[1], 0.5) - 1];
  const kR = [lerp(hip[0], fR[0], 0.5) + 3, lerp(hip[1], fR[1], 0.5) - 1];
  const sh = [lerp(hip[0], neck[0], 0.85), lerp(hip[1], neck[1], 0.85)];
  const back = [sh[0] - 6 - s * 3, sh[1] + 12];
  return { hip, neck, head, fL, fR, kL, kR, sh, back, strike, lean, atk: a };
}

// Per-world line style for the stick body.
const TROOP_STYLE = [
  { line: '#1b1426', w: 3.2, head: '#ffffff' },        // Greenvale: bold ink, white heads
  { line: null, w: 2.6, head: '#07040f' },             // Neon: glowing tubes (color = role)
  { line: '#2a1f2a', w: 2.8, head: '#fbe6d0' },        // Blossom
  { line: '#14181c', w: 2.8, head: '#d8d2c8' },        // Marsh
  { line: '#1a1412', w: 3, head: '#3a3030' },          // Forge
  { line: '#120a1c', w: 3, head: '#2a1a3a' },          // Rift
];

function limb(g, pts, st, color, flash) {
  g.beginPath(); seg(g, pts);
  if (flash) stroke(g, st.w, '#ffffff');
  else if (st.line) stroke(g, st.w, st.line);
  else neon(g, color, st.w);
}
// draw the front arm at an angle; returns the hand position
function armTo(g, k, ang, len, st, color, flash) {
  const [sx, sy] = k.sh;
  const ex = sx + Math.cos(ang) * len * 0.55, ey = sy + Math.sin(ang) * len * 0.55 + 1.5;
  const hx = sx + Math.cos(ang) * len, hy = sy + Math.sin(ang) * len;
  limb(g, [[sx, sy], [ex, ey], [hx, hy]], st, color, flash);
  return [hx, hy];
}
// a cape/cloak hanging from the neck and fluttering behind
function cape(g, k, c, t, len = 22, detail = 1) {
  const [nx, ny] = k.neck, fl = Math.sin(t * 6 + k.hip[0]) * 3;
  g.beginPath(); g.moveTo(nx + 2, ny);
  g.quadraticCurveTo(nx - 10, ny + len * 0.5, nx - 12 + fl, ny + len);
  g.lineTo(nx - 4 + fl * 0.5, ny + len - 3); g.lineTo(nx - 1, ny + len * 0.9);
  g.quadraticCurveTo(nx - 2, ny + len * 0.4, nx + 2, ny + 3); g.closePath();
  if (detail >= 3) g.fillStyle = vgrad(g, ny, ny + len, [[0, shade(c, 0.1)], [1, shade(c, -0.35)]]); else g.fillStyle = c;
  g.fill(); stroke(g, detail >= 4 ? 1.5 : 2.2, INK);
}
function headCircle(g, k, st, color, flash, r = 7) {
  circle(g, k.head[0], k.head[1], r);
  if (flash) { fill(g, '#ffffff'); return; }
  if (st.line) solid(g, st.head, st.w * 0.8, st.line);
  else { fill(g, st.head); neon(g, color, 2.2); }
}
function blade(g, x, y, ang, len, w, c, edge = '#ffffff', detail = 1) {
  g.save(); g.translate(x, y); g.rotate(ang);
  poly(g, [[0, -w / 2], [len - w, -w / 2], [len, 0], [len - w, w / 2], [0, w / 2]]);
  if (detail >= 4) g.fillStyle = vgrad(g, -w / 2, w / 2, [[0, '#ffffff'], [0.5, c], [1, shade(c, -0.4)]]); else g.fillStyle = c;
  g.fill(); stroke(g, 1.8);
  if (detail >= 2) { g.beginPath(); g.moveTo(2, -w / 4); g.lineTo(len - w, -w / 4); stroke(g, 1, edge); }
  g.restore();
}
function metal(g, y0, y1, base) { return vgrad(g, y0, y1, [[0, shade(base, 0.45)], [0.45, base], [1, shade(base, -0.45)]]); }

// Each troop: body extras behind (back), then the front arm/weapon (front), and headgear.
const TROOP_ART = {
  // ----- Greenvale (flat) -----
  swordsman: {
    color: '#3b82f6',
    back(g, k, t) { cape(g, k, '#3b82f6', t, 18, 1); },
    hat(g, k) { g.beginPath(); g.arc(k.head[0], k.head[1], 7.5, Math.PI * 1.1, Math.PI * 1.95); g.lineTo(k.head[0] + 7, k.head[1] - 1); g.lineTo(k.head[0] - 7, k.head[1] - 1); g.closePath(); solid(g, '#c9ced8', 2.4); },
    front(g, k, st, c, fl) { const ang = lerp(-2.0, 0.7, k.strike); const [hx, hy] = armTo(g, k, lerp(-1.4, 0.3, k.strike), 13, st, c, fl); blade(g, hx, hy, ang, 22, 4.5, '#e6eaf2', '#fff', 1); rect(g, hx - 2, hy - 2, 4, 4); fill(g, '#8a5a2b'); },
  },
  shield: {
    color: '#3b82f6',
    hat(g, k) { g.beginPath(); g.arc(k.head[0], k.head[1], 7.5, Math.PI, Math.PI * 2); g.closePath(); solid(g, '#8a8f9c', 2.4); },
    front(g, k, st, c, fl) { const push = k.strike * 8; const [hx, hy] = armTo(g, k, 0.2, 9 + push, st, c, fl); circle(g, hx + 4, hy + 2, 11); solid(g, '#b5793c', 3); circle(g, hx + 4, hy + 2, 4); solid(g, '#c9ced8', 2); },
  },
  archer: {
    color: '#3fae5a',
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 8, y + 2); g.quadraticCurveTo(x - 6, y - 12, x + 4, y - 9); g.lineTo(x + 8, y - 4); g.quadraticCurveTo(x, y - 6, x - 3, y + 5); g.closePath(); solid(g, '#3fae5a', 2.4); },
    front(g, k, st, c, fl, t) { const [hx, hy] = armTo(g, k, -0.05, 13, st, c, fl); g.beginPath(); g.arc(hx - 4, hy, 14, -1.2, 1.2); stroke(g, 3, '#8a5a2b'); const pull = k.strike * 8; g.beginPath(); g.moveTo(hx - 4 + Math.cos(-1.2) * 14, hy + Math.sin(-1.2) * 14); g.lineTo(hx - 10 - pull, hy); g.lineTo(hx - 4 + Math.cos(1.2) * 14, hy + Math.sin(1.2) * 14); stroke(g, 1, '#444'); if (k.atk > 0.05) { g.beginPath(); g.moveTo(hx - 10 - pull, hy); g.lineTo(hx + 12 - pull, hy); stroke(g, 2, '#5a3a1a'); } },
  },
  // ----- Neon Frontier (glow) -----
  lancer: {
    color: '#38f6ff',
    hat(g, k) { g.fillStyle = '#ffffff'; g.fillRect(k.head[0] + 1, k.head[1] - 2, 6, 2.5); },
    front(g, k, st, c, fl) { const [hx, hy] = armTo(g, k, 0.1, 10 + k.strike * 10, st, c, fl); g.beginPath(); g.moveTo(hx - 18, hy + 1); g.lineTo(hx + 26, hy - 1); neon(g, '#e6feff', 1.6); poly(g, [[hx + 26, hy - 5], [hx + 38, hy - 1], [hx + 26, hy + 3]]); fill(g, '#07040f'); neon(g, c, 1.6); if (k.strike > 0.5) glow(g, hx + 36, hy, 16, c, 0.6); },
  },
  medic: {
    color: '#5fe08a',
    hat(g, k) { g.fillStyle = '#ffffff'; g.fillRect(k.head[0] + 1, k.head[1] - 2, 6, 2.5); },
    back(g, k, t) { // hovering heal drone
      const dx = k.head[0] - 4, dy = k.head[1] - 18 + Math.sin(t * 4) * 2;
      rect(g, dx - 7, dy - 4, 14, 8, 3); fill(g, '#07140c'); neon(g, '#5fe08a', 1.4);
      g.fillStyle = '#ffffff'; g.fillRect(dx - 1, dy - 3, 2, 6); g.fillRect(dx - 3, dy - 1, 6, 2);
      g.beginPath(); g.moveTo(dx - 10, dy - 6); g.lineTo(dx - 4, dy - 6); g.moveTo(dx + 4, dy - 6); g.lineTo(dx + 10, dy - 6); neon(g, '#5fe08a', 1);
    },
    front(g, k, st, c, fl) { const [hx, hy] = armTo(g, k, lerp(0.5, -0.4, k.strike), 12, st, c, fl); rect(g, hx - 2, hy - 3, 10, 6, 2); fill(g, '#07140c'); neon(g, c, 1.4); if (k.strike > 0.3) glow(g, hx + 10, hy, 14, c, 0.7); },
  },
  sniper: {
    color: '#ffd23d',
    hat(g, k) { g.fillStyle = '#ffffff'; g.fillRect(k.head[0] + 1, k.head[1] - 2, 6, 2.5); },
    front(g, k, st, c, fl) { const [hx, hy] = armTo(g, k, 0.12, 11, st, c, fl); rect(g, hx - 12, hy - 3, 40, 5, 1); fill(g, '#0b0d18'); neon(g, c, 1.3); rect(g, hx - 2, hy - 8, 10, 4, 1); fill(g, '#0b0d18'); neon(g, c, 1); if (k.strike > 0.6) glow(g, hx + 30, hy - 1, 14, '#fff6b0', 0.9); },
  },
  // ----- Blossom Wilds (cloth, soft gradients) -----
  thorn: {
    color: '#4f9a3a',
    back(g, k, t) { cape(g, k, '#4f9a3a', t, 20, 3); },
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.arc(x, y, 8, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); solid(g, '#7a5a3a', 2.2); for (let i = 0; i < 3; i++) { poly(g, [[x - 5 + i * 5, y - 7], [x - 3 + i * 5, y - 13], [x - 1 + i * 5, y - 7]]); solid(g, '#5fbf4a', 1.4); } },
    front(g, k, st, c, fl) {
      const [hx, hy] = armTo(g, k, 0.25, 9 + k.strike * 6, st, c, fl);
      rect(g, hx, hy - 16, 14, 30, 5); g.fillStyle = hgrad(g, hx, hx + 14, [[0, '#8a6a3a'], [1, '#5a3a1a']]); g.fill(); stroke(g, 2.4);
      for (let i = 0; i < 4; i++) { poly(g, [[hx + 14, hy - 12 + i * 8], [hx + 20, hy - 10 + i * 8], [hx + 14, hy - 8 + i * 8]]); solid(g, '#e8f0c0', 1.2); }
      g.beginPath(); g.moveTo(hx + 2, hy - 10); g.bezierCurveTo(hx + 10, hy - 4, hx + 2, hy + 4, hx + 10, hy + 10); stroke(g, 2, '#3f8f3a');
    },
  },
  witch: {
    color: '#a35ad8',
    back(g, k, t) { cape(g, k, '#a35ad8', t, 24, 3); },
    hat(g, k) { const [x, y] = k.head; poly(g, [[x - 11, y - 3], [x + 11, y - 3], [x + 2, y - 6], [x - 6, y - 22], [x - 3, y - 6]]); g.fillStyle = vgrad(g, y - 22, y, [[0, '#c78af0'], [1, '#6a2a9a']]); g.fill(); stroke(g, 2.2); circle(g, x + 4, y - 8, 3); fill(g, '#ff9ccc'); },
    front(g, k, st, c, fl, t) { const [hx, hy] = armTo(g, k, lerp(-0.7, 0.1, k.strike), 12, st, c, fl); g.beginPath(); g.moveTo(hx - 2, hy + 14); g.lineTo(hx + 3, hy - 20); stroke(g, 3, '#6b4a2b'); glow(g, hx + 3, hy - 23, 14, '#c6ff5a', 0.6 + 0.2 * Math.sin(t * 6)); circle(g, hx + 3, hy - 23, 5); g.fillStyle = vgrad(g, hy - 28, hy - 18, [[0, '#f4ffc0'], [1, '#8ad03a']]); g.fill(); stroke(g, 1.6); },
  },
  berserker: {
    color: '#e04a3a',
    hat(g, k, t) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 7, y - 3); g.lineTo(x + 7, y - 4); stroke(g, 3, '#e04a3a'); g.beginPath(); g.moveTo(x - 7, y - 3); g.quadraticCurveTo(x - 14, y - 2 + Math.sin(t * 10) * 2, x - 18, y + 2); stroke(g, 2.5, '#e04a3a'); },
    front(g, k, st, c, fl) {
      for (const [off, s] of [[-0.4, Math.max(0, Math.sin(Math.min(1, k.atk * 1.5) * Math.PI))], [0, k.strike]]) {
        const ang = lerp(-1.8, 0.8, s) + off; const [hx, hy] = armTo(g, k, lerp(-1.2, 0.4, s) + off, 12, st, c, fl);
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(ang) * 14, hy + Math.sin(ang) * 14); stroke(g, 2.5, '#6b4a2b');
        g.save(); g.translate(hx + Math.cos(ang) * 13, hy + Math.sin(ang) * 13); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, -9, -3, -10); g.lineTo(-2, 0); g.closePath(); g.fillStyle = vgrad(g, -10, 0, [[0, '#ffffff'], [1, '#9aa0ad']]); g.fill(); stroke(g, 1.6); g.restore();
      }
    },
  },
  // ----- Sunken Marsh (cloaks, shading) -----
  warden: {
    color: '#3a5a6a',
    back(g, k, t) { cape(g, k, '#2a3a4a', t, 26, 4); },
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 9, y + 5); g.quadraticCurveTo(x - 10, y - 12, x + 2, y - 11); g.quadraticCurveTo(x + 10, y - 8, x + 9, y + 1); g.lineTo(x + 4, y + 1); g.quadraticCurveTo(x - 2, y - 4, x - 3, y + 6); g.closePath(); g.fillStyle = vgrad(g, y - 12, y + 6, [[0, '#4a6478'], [1, '#1e2a34']]); g.fill(); stroke(g, 1.8); circle(g, x + 5, y - 1, 1.2); fill(g, '#9ff0ff'); },
    front(g, k, st, c, fl) { const [hx, hy] = armTo(g, k, 0.08, 11, st, c, fl); rect(g, hx - 10, hy - 3, 30, 6, 2); g.fillStyle = metal(g, hy - 3, hy + 3, '#6b4a2b'); g.fill(); stroke(g, 1.6); g.beginPath(); g.moveTo(hx + 16, hy - 12); g.quadraticCurveTo(hx + 24, hy, hx + 16, hy + 12); stroke(g, 3, '#3a3a44'); const pull = k.strike * 6; g.beginPath(); g.moveTo(hx + 16, hy - 12); g.lineTo(hx + 6 - pull, hy); g.lineTo(hx + 16, hy + 12); stroke(g, 1, '#d8d2c8'); if (k.atk < 0.4) { g.beginPath(); g.moveTo(hx + 4, hy - 1); g.lineTo(hx + 24, hy - 1); stroke(g, 2, '#bfe8ff'); } },
  },
  priest: {
    color: '#e8dcc0',
    back(g, k, t) { cape(g, k, '#e8dcc0', t, 28, 4); },
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 9, y + 5); g.quadraticCurveTo(x - 10, y - 13, x + 2, y - 12); g.quadraticCurveTo(x + 10, y - 9, x + 9, y + 1); g.lineTo(x + 4, y + 1); g.quadraticCurveTo(x - 1, y - 4, x - 2, y + 6); g.closePath(); g.fillStyle = vgrad(g, y - 12, y + 6, [[0, '#ffffff'], [1, '#b8ac90']]); g.fill(); stroke(g, 1.8); },
    front(g, k, st, c, fl, t) { const [hx, hy] = armTo(g, k, lerp(-0.5, -1.0, k.strike), 12, st, c, fl); g.beginPath(); g.moveTo(hx, hy + 16); g.lineTo(hx + 2, hy - 18); g.lineTo(hx + 10, hy - 18); stroke(g, 2.6, '#3a2a1a'); lantern(g, hx + 10, hy - 14, t, '#ffe58a'); if (k.strike > 0.3) glow(g, hx + 10, hy - 8, 40, '#9dffb0', 0.4 * k.strike); },
  },
  paladin: {
    color: '#c9a24a',
    back(g, k, t) { cape(g, k, '#24407a', t, 24, 4); },
    hat(g, k) { const [x, y] = k.head; rect(g, x - 8, y - 9, 16, 17, 4); g.fillStyle = metal(g, y - 9, y + 8, '#9aa0ad'); g.fill(); stroke(g, 1.8); g.fillStyle = '#14181c'; g.fillRect(x + 1, y - 2, 7, 2); g.beginPath(); g.moveTo(x - 2, y - 9); g.quadraticCurveTo(x - 10, y - 18, x - 16, y - 10); stroke(g, 3, '#c8283a'); },
    body(g, k) { const [nx, ny] = k.neck, [hx, hy] = k.hip; poly(g, [[nx - 7, ny + 1], [nx + 7, ny + 1], [hx + 6, hy], [hx - 6, hy]]); g.fillStyle = metal(g, ny, hy, '#8a92a0'); g.fill(); stroke(g, 1.8); },
    front(g, k, st, c, fl) {
      const ang = lerp(-2.1, 0.6, k.strike); const [hx, hy] = armTo(g, k, lerp(-1.3, 0.3, k.strike), 12, st, c, fl);
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(ang) * 18, hy + Math.sin(ang) * 18); stroke(g, 3, '#4a3a2a');
      g.save(); g.translate(hx + Math.cos(ang) * 18, hy + Math.sin(ang) * 18); g.rotate(ang); rect(g, -4, -7, 9, 14, 2); g.fillStyle = metal(g, -7, 7, '#9aa0ad'); g.fill(); stroke(g, 1.8); g.restore();
      rect(g, k.sh[0] + 2, k.sh[1] - 6, 14, 30, 4); g.fillStyle = hgrad(g, k.sh[0] + 2, k.sh[0] + 16, [[0, '#2f56a8'], [1, '#1a2f66']]); g.fill(); stroke(g, 2);
      emblem(g, 'rose', k.sh[0] + 9, k.sh[1] + 8, 0.7, '#f3f0e8');
    },
  },
  // ----- Forge Abyss (metal, sparks) -----
  gunner: {
    color: '#b08a3a',
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.arc(x, y - 1, 8, Math.PI, Math.PI * 2); g.closePath(); g.fillStyle = metal(g, y - 9, y, '#6b4a2b'); g.fill(); stroke(g, 1.8); circle(g, x + 4, y - 2, 3); solid(g, '#ffb04a', 1.4); circle(g, x - 2, y - 2, 3); solid(g, '#ffb04a', 1.4); },
    body(g, k) { const [nx, ny] = k.neck, [hx, hy] = k.hip; poly(g, [[nx - 6, ny], [nx + 6, ny], [hx + 5, hy], [hx - 5, hy]]); g.fillStyle = vgrad(g, ny, hy, [[0, '#7a5a3a'], [1, '#3a2a1a']]); g.fill(); stroke(g, 1.6); },
    front(g, k, st, c, fl) { const kick = -k.strike * 5; const [hx, hy] = armTo(g, k, 0.15, 11 + kick, st, c, fl); rect(g, hx - 8, hy - 3, 26, 7, 2); g.fillStyle = metal(g, hy - 3, hy + 4, '#6a6a74'); g.fill(); stroke(g, 1.6); poly(g, [[hx + 18, hy - 3], [hx + 26, hy - 7], [hx + 26, hy + 8], [hx + 18, hy + 4]]); g.fillStyle = metal(g, hy - 7, hy + 8, '#b08a3a'); g.fill(); stroke(g, 1.6); if (k.strike > 0.6) { glow(g, hx + 32, hy, 22, '#ffb23d', 0.9); circle(g, hx + 30, hy, 5); fill(g, '#fff0b0'); } },
  },
  monk: {
    color: '#e0602a',
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 7, y + 1); g.lineTo(x + 7, y + 1); stroke(g, 2.5, '#e0602a'); },
    body(g, k, t) { const [nx, ny] = k.neck, [hx, hy] = k.hip; g.beginPath(); g.moveTo(nx + 5, ny + 2); g.lineTo(hx - 5, hy - 2); stroke(g, 4, '#e0602a'); g.beginPath(); g.moveTo(hx - 3, hy - 1); g.quadraticCurveTo(hx - 12, hy + 4 + Math.sin(t * 8) * 2, hx - 16, hy + 10); stroke(g, 3, '#e0602a'); },
    front(g, k, st, c, fl, t) {
      for (const [off, s] of [[-3, Math.max(0, Math.sin(Math.min(1, k.atk * 1.5) * Math.PI))], [0, k.strike]]) {
        const ang = lerp(0.6, -0.1, s); const [hx, hy] = armTo(g, k, ang, 9 + s * 8, st, c, fl);
        glow(g, hx + 2, hy, 10 + s * 8, '#ff7a2f', 0.6 + s * 0.3);
        circle(g, hx + 1, hy, 3.5); fill(g, '#ffe06a');
        if (s > 0.3) for (let i = 0; i < 3; i++) { circle(g, hx - 6 - i * 5, hy + Math.sin(t * 20 + i) * 2, 2.5 - i * 0.6); fill(g, hexA('#ff9a3a', 0.7 - i * 0.2)); }
      }
    },
  },
  colossus: {
    color: '#8a92a0',
    hat(g, k) { const [x, y] = k.head; rect(g, x - 9, y - 10, 18, 19, 3); g.fillStyle = metal(g, y - 10, y + 9, '#6a6a74'); g.fill(); stroke(g, 2); glow(g, x + 4, y - 1, 8, '#ff7a2f', 0.8); g.fillStyle = '#ffb04a'; g.fillRect(x - 1, y - 2, 9, 3); for (const rx of [-6, 6]) { circle(g, x + rx, y + 6, 1.2); fill(g, '#d8c8b0'); } },
    body(g, k) {
      const [nx, ny] = k.neck, [hx, hy] = k.hip;
      poly(g, [[nx - 11, ny - 1], [nx + 11, ny - 1], [hx + 8, hy + 2], [hx - 8, hy + 2]]); g.fillStyle = metal(g, ny, hy, '#5a5a64'); g.fill(); stroke(g, 2);
      ellipse(g, nx - 6, ny + 1, 8, 6); g.fillStyle = metal(g, ny - 5, ny + 7, '#7a7a84'); g.fill(); stroke(g, 1.8);
      g.beginPath(); g.moveTo(hx - 6, (ny + hy) / 2); g.lineTo(hx + 6, (ny + hy) / 2); stroke(g, 1.5, '#b08a3a');
    },
    front(g, k, st, c, fl) {
      const ang = lerp(-0.2, 0.5, k.strike); const [hx, hy] = armTo(g, k, ang, 12 + k.strike * 6, st, c, fl);
      rect(g, hx - 4, hy - 7, 14, 14, 3); g.fillStyle = metal(g, hy - 7, hy + 7, '#7a7a84'); g.fill(); stroke(g, 2);
      ellipse(g, k.sh[0] + 2, k.sh[1] - 1, 8, 6); g.fillStyle = metal(g, k.sh[1] - 7, k.sh[1] + 5, '#8a8a94'); g.fill(); stroke(g, 1.8);
      if (k.strike > 0.8) { ellipse(g, hx + 6, 0, 22, 4); stroke(g, 2, 'rgba(255,170,80,0.7)'); }
    },
  },
  // ----- Eldritch Rift (ornate, runes, glow) -----
  templar: {
    color: '#7a3ad8',
    back(g, k, t) { cape(g, k, '#3a1a5a', t, 26, 6); },
    hat(g, k, t) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 8, y + 6); g.lineTo(x - 8, y - 6); g.quadraticCurveTo(x, y - 16, x + 8, y - 6); g.lineTo(x + 8, y + 6); g.closePath(); g.fillStyle = metal(g, y - 12, y + 6, '#4a3a5a'); g.fill(); stroke(g, 1.8); glow(g, x + 4, y - 1, 9, '#d86bff', 0.7); g.fillStyle = '#f3d8ff'; g.fillRect(x, y - 2, 8, 2); poly(g, [[x - 2, y - 12], [x, y - 20], [x + 2, y - 12]]); solid(g, '#c9a24a', 1.2); },
    body(g, k) { const [nx, ny] = k.neck, [hx, hy] = k.hip; poly(g, [[nx - 8, ny], [nx + 8, ny], [hx + 6, hy], [hx - 6, hy]]); g.fillStyle = metal(g, ny, hy, '#3a2a4a'); g.fill(); stroke(g, 1.8); g.beginPath(); g.moveTo(nx, ny + 3); g.lineTo(hx, hy - 3); stroke(g, 1.5, '#d86bff'); },
    front(g, k, st, c, fl, t) {
      const ang = lerp(-2.2, 0.7, k.strike); const [hx, hy] = armTo(g, k, lerp(-1.5, 0.3, k.strike), 13, st, c, fl);
      glow(g, hx + Math.cos(ang) * 16, hy + Math.sin(ang) * 16, 20, '#d86bff', 0.45);
      blade(g, hx, hy, ang, 32, 6, '#b88aff', '#f3d8ff', 6);
      rect(g, hx - 3, hy - 3, 6, 6, 1); solid(g, '#c9a24a', 1.4);
      if (k.strike > 0.3) { g.beginPath(); g.arc(hx, hy, 32, ang - 1.3, ang); stroke(g, 6, hexA('#d86bff', 0.35 * k.strike)); }
    },
  },
  seer: {
    color: '#3af0d0',
    back(g, k, t) { cape(g, k, '#1f6a6a', t, 30, 6); const [x, y] = k.head; g.save(); g.translate(x - 2, y + 28); g.rotate(t * 0.8); g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); stroke(g, 1.2, hexA('#3af0d0', 0.4)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; circle(g, Math.cos(a) * 22, Math.sin(a) * 22, 1.6); fill(g, '#9ffff0'); } g.restore(); },
    hat(g, k) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 9, y + 6); g.quadraticCurveTo(x - 11, y - 14, x + 1, y - 14); g.quadraticCurveTo(x + 11, y - 10, x + 10, y + 2); g.lineTo(x + 4, y + 2); g.quadraticCurveTo(x - 1, y - 3, x - 2, y + 6); g.closePath(); g.fillStyle = vgrad(g, y - 14, y + 6, [[0, '#2a8a8a'], [1, '#0f3a3a']]); g.fill(); stroke(g, 1.8); glow(g, x + 1, y - 8, 8, '#3af0d0', 0.8); ellipse(g, x + 1, y - 8, 3, 1.8); fill(g, '#e0fff8'); },
    front(g, k, st, c, fl, t) { const [hx, hy] = armTo(g, k, lerp(-0.6, -1.1, k.strike), 12, st, c, fl); g.beginPath(); g.moveTo(hx - 1, hy + 18); g.lineTo(hx + 2, hy - 18); stroke(g, 2.6, '#c9a24a'); const r = 5 + Math.sin(t * 4); glow(g, hx + 2, hy - 23, 18, '#3af0d0', 0.6); circle(g, hx + 2, hy - 23, r); g.fillStyle = vgrad(g, hy - 28, hy - 18, [[0, '#ffffff'], [1, '#3af0d0']]); g.fill(); stroke(g, 1.4); },
  },
  riftwalker: {
    color: '#b44bff',
    back(g, k, t) { cape(g, k, '#2a0f44', t, 30, 6); },
    hat(g, k, t) { const [x, y] = k.head; g.beginPath(); g.moveTo(x - 9, y + 6); g.quadraticCurveTo(x - 12, y - 16, x + 2, y - 14); g.quadraticCurveTo(x + 12, y - 10, x + 9, y + 2); g.lineTo(x + 4, y + 2); g.quadraticCurveTo(x - 1, y - 3, x - 2, y + 6); g.closePath(); g.fillStyle = vgrad(g, y - 14, y + 6, [[0, '#4a1f7a'], [1, '#14081f']]); g.fill(); stroke(g, 1.8); for (const ex of [3, 7]) { glow(g, x + ex, y - 1, 5, '#ff6bf0', 0.9); circle(g, x + ex, y - 1, 1.3); fill(g, '#ffe0fa'); } },
    front(g, k, st, c, fl, t) {
      // void chain-glaive: a crescent blade on a glowing chain that lashes out
      const [hx, hy] = armTo(g, k, lerp(-0.6, 0.05, k.strike), 12, st, c, fl);
      const reach = lerp(16, 56, k.strike), ex = hx + reach, ey = hy + lerp(-10, 2, k.strike) + Math.sin(t * 6) * 2;
      g.beginPath(); for (let i = 0; i <= 8; i++) { const f = i / 8; const px = lerp(hx, ex, f), py = lerp(hy, ey, f) + Math.sin(f * Math.PI) * (6 - k.strike * 5); if (!i) g.moveTo(px, py); else g.lineTo(px, py); } stroke(g, 2, '#9a8ab0');
      glow(g, ex, ey, 18, '#b44bff', 0.55);
      g.save(); g.translate(ex, ey); g.rotate(-0.4 + k.strike * 0.8); g.beginPath(); g.arc(0, 0, 10, -1.6, 1.2); g.arc(-3, 0, 7, 1.2, -1.6, true); g.closePath(); g.fillStyle = vgrad(g, -10, 10, [[0, '#f3d8ff'], [1, '#7a2ad8']]); g.fill(); stroke(g, 1.5); g.restore();
    },
  },
};

Draw.troop = (g, x, y, ty, phase, atk, flash, t, scale = CHAR_SCALE) => {
  const art = TROOP_ART[ty.id], st = TROOP_STYLE[ty.w], s = scale * (ty.big || 1);
  const col = art.color, fl = flash > 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  ellipse(g, 0, 0, 12, 3); fill(g, ty.w === 1 ? hexA(col, 0.25) : 'rgba(0,0,0,0.25)');
  const k = pose(ty.move, phase, atk);
  if (ty.move === 'dash' && Math.sin(phase * 0.5) > 0.5) { // afterimage while sprinting
    g.save(); g.globalAlpha = 0.25; g.translate(-10, 0); limb(g, [k.fL, k.kL, k.hip, k.kR, k.fR], st, col, fl); limb(g, [k.hip, k.neck], st, col, fl); g.restore();
  }
  if (ty.move === 'glide') { const fy = Math.max(k.fL[1], k.fR[1]); g.fillStyle = hexA(col, 0.35 + 0.2 * Math.sin(t * 20)); poly(g, [[-5, fy + 1], [5, fy + 1], [0, fy + 9 + Math.sin(t * 25) * 2]]); g.fill(); }
  if (art.back) art.back(g, k, t);
  limb(g, [k.fL, k.kL, k.hip, k.kR, k.fR], st, col, fl);
  limb(g, [k.hip, k.neck], st, col, fl);
  limb(g, [k.sh, [lerp(k.sh[0], k.back[0], 0.5) - 2, lerp(k.sh[1], k.back[1], 0.5)], k.back], st, col, fl);
  if (art.body && !fl) art.body(g, k, t);
  headCircle(g, k, st, col, fl);
  if (art.hat && !fl) art.hat(g, k, t);
  art.front(g, k, st, col, fl, t);
  g.restore();
};
