// All art is drawn in code (no image files): a neon night city, the Rampart
// tower with its pulse cannon, the Glitch Hive, and glowing stick fighters.

const Draw = {};
const CHAR_SCALE = 1.2;

// ---------- helpers ----------
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
// Stroke the current path as a neon tube: soft halo, colored line, bright core.
function neon(g, color, w = 3) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = hexA(color, 0.22); g.lineWidth = w * 3.2; g.stroke();
  g.strokeStyle = color; g.lineWidth = w; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = Math.max(0.8, w * 0.35); g.stroke();
}
function seg(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function lerp(a, b, t) { return a + (b - a) * t; }

// ---------- background (static parts cached) ----------
let bgCache = null;
function buildBackground() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = vgrad(g, 0, GROUND, [[0, '#070414'], [0.55, '#1c0b3a'], [0.85, '#4a1350'], [1, '#8a1f5c']]);
  g.fillRect(0, 0, W, GROUND);
  // stars
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % W, y = (i * 61.3) % 230, r = (i % 3) * 0.5 + 0.6;
    g.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) * 0.12})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // striped retro sun
  g.save(); g.beginPath(); g.arc(480, 300, 110, Math.PI, 0); g.closePath(); g.clip();
  g.fillStyle = vgrad(g, 190, 300, [[0, '#ffe45c'], [1, '#ff3d8a']]); g.fillRect(360, 180, 240, 130);
  g.fillStyle = '#2a0e44';
  for (let i = 0; i < 7; i++) { const y = 236 + i * 10; g.fillRect(360, y, 240, 2 + i * 1.2); }
  g.restore();
  // two layers of city skyline
  const skyline = (base, col, win, seed, minH, maxH) => {
    let x = -10, i = seed;
    while (x < W + 10) {
      const w = 26 + (i * 37 % 34), h = minH + (i * 53 % (maxH - minH));
      g.fillStyle = col; g.fillRect(x, base - h, w, h);
      if (i % 4 === 0) { g.fillRect(x + w / 2 - 1, base - h - 14, 2, 14); }
      if (win) {
        for (let wy = base - h + 8; wy < base - 8; wy += 9) for (let wx = x + 4; wx < x + w - 5; wx += 7) {
          if ((wx * 7 + wy * 3 + i) % 5 === 0) { g.fillStyle = win[(wx + wy) % win.length]; g.fillRect(wx, wy, 3, 4); }
        }
        g.fillStyle = col;
      }
      x += w + 2; i++;
    }
  };
  skyline(GROUND - 20, '#2b1145', null, 3, 60, 170);
  skyline(GROUND - 8, '#150a26', ['rgba(56,246,255,0.7)', 'rgba(255,79,216,0.6)', 'rgba(255,210,61,0.6)'], 11, 40, 120);
  // ground with perspective grid
  g.fillStyle = vgrad(g, GROUND, H, [[0, '#12062a'], [1, '#05020c']]); g.fillRect(0, GROUND, W, H - GROUND);
  g.strokeStyle = 'rgba(255,61,170,0.45)'; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { const y = GROUND + Math.pow(i / 8, 1.8) * (H - GROUND); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(480 + i * 34, GROUND); g.lineTo(480 + i * 140, H); g.stroke(); }
  // glowing lane edge
  g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); neon(g, '#38f6ff', 2.5);
  return c;
}

Draw.background = (g, t) => {
  if (!bgCache) bgCache = buildBackground();
  g.drawImage(bgCache, 0, 0);
  // passing hover-cars
  [[0, 150, 60, '#38f6ff'], [1, 190, -45, '#ff4fd8']].forEach(([i, y, sp, col]) => {
    const x = ((t * sp + i * 500) % (W + 120) + W + 120) % (W + 120) - 60;
    g.fillStyle = '#0d0820'; g.fillRect(x - 12, y - 4, 24, 7);
    g.fillStyle = col; g.fillRect(sp > 0 ? x + 10 : x - 14, y - 2, 4, 3);
    g.fillStyle = hexA(col, 0.25); g.fillRect(sp > 0 ? x - 40 : x + 12, y - 1, 28, 2);
  });
};

// ---------- player base: the Rampart (dark tower with cyan trim) ----------
Draw.bastion = (g, hp, maxHp, aim, power, reloadFrac, t = 0) => {
  const dmg = 1 - hp / maxHp, top = GROUND - 190;
  g.fillStyle = vgrad(g, top, GROUND, [[0, '#2a2f45'], [1, '#141726']]);
  g.beginPath(); g.moveTo(4, GROUND); g.lineTo(10, top); g.lineTo(104, top); g.lineTo(112, GROUND); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(4, GROUND); g.lineTo(10, top); g.lineTo(104, top); g.lineTo(112, GROUND); neon(g, '#38f6ff', 2);
  // panel lines and lit strips
  for (let i = 1; i < 5; i++) {
    const y = top + i * 38;
    g.beginPath(); g.moveTo(10, y); g.lineTo(106, y); g.strokeStyle = 'rgba(56,246,255,0.18)'; g.lineWidth = 1; g.stroke();
    const on = Math.sin(t * 2 + i) > -0.3;
    if (on) { g.fillStyle = hexA('#38f6ff', 0.8); g.fillRect(20, y - 22, 6, 10); g.fillRect(88, y - 22, 6, 10); }
  }
  // gate
  g.fillStyle = '#05060c'; g.fillRect(36, GROUND - 56, 40, 56);
  g.beginPath(); g.rect(36, GROUND - 56, 40, 56); neon(g, '#38f6ff', 1.5);
  // emblem
  g.beginPath(); g.moveTo(58, top + 40); g.lineTo(70, top + 58); g.lineTo(58, top + 76); g.lineTo(46, top + 58); g.closePath(); neon(g, '#ffd23d', 2);
  // damage: sparks and dark scorch
  if (dmg > 0.3) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(30, GROUND - 100, 14, 0, Math.PI * 2); g.fill(); }
  if (dmg > 0.6 && Math.sin(t * 20) > 0.6) { g.fillStyle = '#ffd23d'; g.fillRect(84, top + 110, 3, 3); g.fillRect(88, top + 106, 2, 2); }
  // antenna
  g.beginPath(); g.moveTo(16, top); g.lineTo(16, top - 50); neon(g, '#38f6ff', 1.5);
  g.fillStyle = Math.sin(t * 4) > 0 ? '#ff4fd8' : '#5a1f4f'; g.beginPath(); g.arc(16, top - 52, 3, 0, Math.PI * 2); g.fill();

  // pulse cannon
  g.save(); g.translate(BALLISTA.x, BALLISTA.y);
  g.fillStyle = '#22273a'; g.beginPath(); g.moveTo(-20, 22); g.lineTo(-8, -2); g.lineTo(8, -2); g.lineTo(20, 22); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-20, 22); g.lineTo(-8, -2); g.lineTo(8, -2); g.lineTo(20, 22); neon(g, '#38f6ff', 1.5);
  g.rotate(aim);
  g.fillStyle = '#2f3550'; g.fillRect(-12, -7, 52, 14);
  g.beginPath(); g.rect(-12, -7, 52, 14); neon(g, '#38f6ff', 1.5);
  // charge coils light up with power
  for (let i = 0; i < 4; i++) {
    const lit = power > i / 4 || reloadFrac >= 1 && i === 0;
    g.fillStyle = lit ? '#38f6ff' : '#1a2a3a'; g.fillRect(2 + i * 9, -9, 5, 18);
  }
  if (reloadFrac >= 1) {
    const r = 4 + power * 4 + Math.sin(t * 10) * 0.8;
    g.fillStyle = hexA('#38f6ff', 0.3); g.beginPath(); g.arc(44, 0, r * 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e6feff'; g.beginPath(); g.arc(44, 0, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  if (reloadFrac < 1) {
    g.fillStyle = '#0b0d18'; g.fillRect(BALLISTA.x - 24, BALLISTA.y - 40, 48, 6);
    g.fillStyle = '#38f6ff'; g.fillRect(BALLISTA.x - 24, BALLISTA.y - 40, 48 * reloadFrac, 6);
  }
  // energy shield shimmer
  g.beginPath(); g.ellipse(58, GROUND, 74, 232, 0, Math.PI * 1.02, Math.PI * 1.98);
  g.strokeStyle = hexA('#38f6ff', 0.08 + 0.05 * Math.sin(t * 3)); g.lineWidth = 6; g.stroke();
};

// ---------- enemy base: the Glitch Hive (red crystal spire) ----------
Draw.keep = (g, hp, maxHp, t) => {
  const x = KEEP_X, dmg = 1 - hp / maxHp;
  const jit = Math.sin(t * 37) > 0.94 ? 3 : 0; // occasional glitch jitter
  const shards = [[x, GROUND, x + 18, GROUND - 150, x + 40, GROUND], [x + 26, GROUND, x + 56 + jit, GROUND - 250, x + 86, GROUND],
    [x + 70, GROUND, x + 92, GROUND - 170, x + 112, GROUND], [x + 44, GROUND - 60, x + 30, GROUND - 190, x + 60, GROUND - 120]];
  shards.forEach(([ax, ay, bx, by, cx, cy], i) => {
    g.fillStyle = vgrad(g, by, ay, [[0, i === 1 ? '#5a0f2a' : '#3a0a22'], [1, '#12040c']]);
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); neon(g, '#ff3b5c', 1.6);
  });
  // pulsing core eye
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  g.fillStyle = hexA('#ff3b5c', 0.25 * pulse); g.beginPath(); g.arc(x + 56, GROUND - 120, 26, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x + 40, GROUND - 120); g.lineTo(x + 56, GROUND - 132); g.lineTo(x + 72, GROUND - 120); g.lineTo(x + 56, GROUND - 108); g.closePath();
  g.fillStyle = '#1a0610'; g.fill(); neon(g, '#ff3b5c', 2);
  g.fillStyle = '#ffd0da'; g.beginPath(); g.arc(x + 53, GROUND - 120, 3.5 * pulse + 1, 0, Math.PI * 2); g.fill();
  // portal gate
  g.beginPath(); g.ellipse(x + 56, GROUND - 26, 18, 26, 0, 0, Math.PI * 2);
  g.fillStyle = '#05010a'; g.fill(); neon(g, '#ff4fd8', 2);
  g.beginPath(); g.ellipse(x + 56, GROUND - 26, 10 + Math.sin(t * 4) * 3, 18, 0, 0, Math.PI * 2); g.strokeStyle = hexA('#ff4fd8', 0.5); g.lineWidth = 1.5; g.stroke();
  // glitch scanline bars
  g.fillStyle = 'rgba(255,59,92,0.35)';
  for (let i = 0; i < 3; i++) { const y = GROUND - ((t * 60 + i * 80) % 250); g.fillRect(x + 4, y, 104, 2); }
  if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 60, GROUND - 200], [x + 50, GROUND - 180], [x + 62, GROUND - 160]]); g.strokeStyle = '#ffd0da'; g.lineWidth = 1.5; g.stroke(); }
  if (dmg > 0.7) { g.fillStyle = `rgba(255,255,255,${0.3 * Math.max(0, Math.sin(t * 15))})`; g.fillRect(x + 10, GROUND - 90, 90, 3); }
};

// ---------- stick fighters ----------
// Build a skeleton for the fighter's movement style and weapon. Everything faces right.
// p = stride phase, a = attack swing 0..1 (1 = just struck), returns joint positions.
function pose(move, p, a) {
  const strike = Math.sin(a * Math.PI);
  const s = Math.sin(p), c = Math.cos(p);
  let lean = 0, lift = 0, crouch = 0, stride = 9, kneel = false, legs = true;
  if (move === 'dash') { const burst = Math.max(0, Math.sin(p * 0.5)); lean = 0.15 + burst * 0.45; stride = 4 + burst * 10; crouch = burst * 3; }
  else if (move === 'glide') { lean = 0.12; stride = 2; lift = 5 + Math.sin(p * 0.5) * 2; }
  else if (move === 'jog') { lean = 0.08; stride = 8; lift = Math.abs(c) * 2; if (a > 0) { kneel = true; stride = 0; } }
  else if (move === 'stomp') { lean = 0.05; stride = 7; crouch = Math.max(0, -Math.sin(p * 0.6)) * 3; }
  else if (move === 'scuttle') { lean = 0.7; stride = 7; crouch = 8; lift = Math.abs(Math.sin(p * 2)) * 3; }
  else if (move === 'march') { lean = 0.2; stride = 7; }
  else if (move === 'float') { legs = false; lift = 10 + Math.sin(p * 0.4) * 4; lean = 0.1; }
  lean += strike * 0.15;
  const hipY = -20 + crouch - lift + (kneel ? 6 : 0);
  const hip = [0, hipY];
  const neck = [Math.sin(lean) * 18, hipY - Math.cos(lean) * 18];
  const head = [neck[0] + Math.sin(lean) * 8, neck[1] - Math.cos(lean) * 8];
  const sw = move === 'dash' || move === 'scuttle' ? Math.sin(p * 1.4) : s;
  let fL, fR, kL, kR;
  if (!legs) {
    fL = [hip[0] - 4, hip[1] + 14]; fR = [hip[0] + 3, hip[1] + 15]; kL = [hip[0] - 3, hip[1] + 7]; kR = [hip[0] + 3, hip[1] + 8];
  } else if (kneel) {
    fL = [-10, 0]; kL = [-4, -6]; fR = [8, 0]; kR = [9, -10];
  } else {
    fL = [sw * stride, 0 - lift - (move === 'stomp' ? Math.max(0, sw) * 4 : 0)];
    fR = [-sw * stride, 0 - lift - (move === 'stomp' ? Math.max(0, -sw) * 4 : 0)];
    kL = [lerp(hip[0], fL[0], 0.5) + 3, lerp(hip[1], fL[1], 0.5) - 1];
    kR = [lerp(hip[0], fR[0], 0.5) + 3, lerp(hip[1], fR[1], 0.5) - 1];
  }
  const sh = [lerp(hip[0], neck[0], 0.85), lerp(hip[1], neck[1], 0.85)];
  // back arm swings opposite the stride; front arm is driven by the weapon
  const back = [sh[0] - 6 - s * 3, sh[1] + 12];
  return { hip, neck, head, fL, fR, kL, kR, sh, back, strike, lean, legs };
}

function drawStick(g, k, col, headStyle) {
  g.beginPath();
  if (k.legs) { seg(g, [k.fL, k.kL, k.hip, k.kR, k.fR]); }
  else { seg(g, [k.hip, k.kL, k.fL]); }
  seg(g, [k.hip, k.neck]);
  seg(g, [k.sh, [lerp(k.sh[0], k.back[0], 0.5) - 2, lerp(k.sh[1], k.back[1], 0.5)], k.back]);
  neon(g, col, 2.6);
  // head: dark fill with neon ring and a visor slit
  g.beginPath(); g.arc(k.head[0], k.head[1], 7, 0, Math.PI * 2); g.fillStyle = '#07040f'; g.fill(); neon(g, col, 2.2);
  if (headStyle === 'visor') { g.fillStyle = '#ffffff'; g.fillRect(k.head[0] + 1, k.head[1] - 2, 6, 2.5); }
  else if (headStyle === 'eyes') { g.fillStyle = '#ffffff'; g.fillRect(k.head[0] + 1, k.head[1] - 2, 2, 2); g.fillRect(k.head[0] + 4.5, k.head[1] - 2, 2, 2); }
  else if (headStyle === 'eye') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(k.head[0] + 3, k.head[1] - 1, 2.4, 0, Math.PI * 2); g.fill(); }
}

// Draws the front arm and weapon. Returns nothing; uses k.sh as shoulder.
function weaponArm(g, k, ty, col, t) {
  const st = k.strike, [sx, sy] = k.sh;
  const arm = (ang, len = 13) => {
    const ex = sx + Math.cos(ang) * len * 0.55, ey = sy + Math.sin(ang) * len * 0.55;
    const hx = sx + Math.cos(ang) * len, hy = sy + Math.sin(ang) * len;
    g.beginPath(); seg(g, [[sx, sy], [ex + 1, ey + 2], [hx, hy]]); neon(g, col, 2.6);
    return [hx, hy];
  };
  const blade = (hx, hy, ang, len, bc, w = 2.4) => {
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(ang) * len, hy + Math.sin(ang) * len); neon(g, bc, w);
  };
  switch (ty.weapon) {
    case 'katana': { // overhead arc slash with a light trail
      const ang = lerp(-2.2, 0.9, st);
      const [hx, hy] = arm(lerp(-1.6, 0.4, st));
      blade(hx, hy, ang, 24, '#e6feff', 2.2);
      if (st > 0.2) { g.beginPath(); g.arc(hx, hy, 24, ang - 1.2, ang); g.strokeStyle = hexA(col, 0.35 * st); g.lineWidth = 6; g.stroke(); }
      break;
    }
    case 'whip': { // crackling energy chain lashing forward
      const [hx, hy] = arm(lerp(-0.9, 0.1, st));
      const reach = lerp(14, 46, st);
      g.beginPath(); g.moveTo(hx, hy);
      for (let i = 1; i <= 8; i++) {
        const f = i / 8;
        g.lineTo(hx + reach * f, hy + Math.sin(f * 6 + t * 18) * (st > 0.1 ? 3 : 6) * (1 - st * 0.5) + f * (st > 0.1 ? 4 : 12));
      }
      neon(g, '#c6ff5a', 1.6);
      break;
    }
    case 'rifle': { // long rail rifle held level, muzzle flash on shot
      const [hx, hy] = arm(0.15, 11);
      g.fillStyle = '#0b0d18'; g.save(); g.translate(hx, hy); g.rotate(-0.05);
      g.fillRect(-10, -3, 34, 5); g.beginPath(); g.rect(-10, -3, 34, 5); neon(g, col, 1.4);
      if (st > 0.6) { g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(27, -0.5, 4 + st * 3, 0, Math.PI * 2); g.fill(); }
      g.restore();
      break;
    }
    case 'hammer': { // energy shield on the back arm and a big pulse hammer
      g.beginPath(); g.rect(k.back[0] - 3, k.back[1] - 16, 7, 22); g.fillStyle = hexA(col, 0.25); g.fill(); neon(g, col, 1.6);
      const ang = lerp(-2.3, 0.5, st);
      const [hx, hy] = arm(lerp(-1.4, 0.3, st));
      blade(hx, hy, ang, 18, '#d9c8ff', 2);
      const ex = hx + Math.cos(ang) * 18, ey = hy + Math.sin(ang) * 18;
      g.save(); g.translate(ex, ey); g.rotate(ang);
      g.fillStyle = '#1a1030'; g.fillRect(-4, -8, 9, 16); g.beginPath(); g.rect(-4, -8, 9, 16); neon(g, col, 2);
      g.restore();
      if (st > 0.85) { g.beginPath(); g.ellipse(ex, 0, 18, 4, 0, 0, Math.PI * 2); g.strokeStyle = hexA(col, 0.6); g.lineWidth = 2; g.stroke(); }
      break;
    }
    case 'claws': { // twin slashing claws
      const [hx, hy] = arm(lerp(-0.6, 0.5, st), 11);
      for (let i = -1; i <= 1; i++) blade(hx, hy, lerp(-0.6, 0.6, st) + i * 0.3, 8, '#ffd0da', 1.4);
      break;
    }
    case 'gauntlets': { // oversized spiked fists, punch forward
      const reach = lerp(9, 18, st);
      const [hx, hy] = arm(lerp(-0.3, 0.05, st), reach);
      g.beginPath(); g.arc(hx + 3, hy, 6, 0, Math.PI * 2); g.fillStyle = '#1a0a08'; g.fill(); neon(g, col, 2);
      for (let i = 0; i < 3; i++) { const a = -0.8 + i * 0.8; g.beginPath(); g.moveTo(hx + 3 + Math.cos(a) * 6, hy + Math.sin(a) * 6); g.lineTo(hx + 3 + Math.cos(a) * 11, hy + Math.sin(a) * 11); neon(g, '#ffe0c0', 1.2); }
      break;
    }
    case 'orb': { // hovering caster channels a hex orb
      const [hx, hy] = arm(lerp(-1.0, -0.2, st), 12);
      const r = 4 + Math.sin(t * 8) * 1 + st * 2;
      g.fillStyle = hexA(col, 0.3); g.beginPath(); g.arc(hx + 5, hy - 4, r * 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe0f8'; g.beginPath(); g.arc(hx + 5, hy - 4, r, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'saw': { // spinning saw blade on a pole
      const [hx, hy] = arm(lerp(-0.8, 0.3, st), 12);
      const ang = lerp(-0.9, 0.4, st);
      blade(hx, hy, ang, 16, '#ffb0a0', 2);
      const ex = hx + Math.cos(ang) * 20, ey = hy + Math.sin(ang) * 20;
      g.save(); g.translate(ex, ey); g.rotate(t * 20);
      g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 7 : 10, a = i / 16 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
      g.fillStyle = '#1a0608'; g.fill(); neon(g, col, 1.6);
      g.restore();
      break;
    }
    case 'scythes': { // twin energy scythes
      for (let j = 0; j < 2; j++) {
        const s2 = j ? Math.max(0, st - 0.2) : st;
        const [hx, hy] = arm(lerp(-1.8, 0.6, s2) + j * 0.3, 13);
        const ang = lerp(-1.6, 0.4, s2) + j * 0.3;
        blade(hx, hy, ang, 16, '#ffd0e0', 1.8);
        const ex = hx + Math.cos(ang) * 16, ey = hy + Math.sin(ang) * 16;
        g.beginPath(); g.arc(ex - 8, ey + 2, 10, -1.2, 0.6); neon(g, col, 2);
      }
      break;
    }
  }
}

function fighter(g, x, y, ty, phase, atk, flash, t, facing, scale) {
  const col = flash > 0 ? '#ffffff' : ty.color;
  g.save(); g.translate(x, y); g.scale(facing * scale, scale);
  // ground glow
  g.fillStyle = hexA(ty.color, 0.18); g.beginPath(); g.ellipse(0, 0, 13, 3, 0, 0, Math.PI * 2); g.fill();
  const k = pose(ty.move, phase, atk);
  // dash afterimage
  if (ty.move === 'dash' && Math.sin(phase * 0.5) > 0.5) {
    g.save(); g.globalAlpha = 0.25; g.translate(-10, 0); drawStick(g, k, col, null); g.restore();
  }
  if (ty.move === 'glide' || ty.move === 'float') { // hover jets
    const fy = Math.max(k.fL[1], k.fR[1]);
    g.fillStyle = hexA(ty.color, 0.35 + 0.2 * Math.sin(t * 20));
    g.beginPath(); g.moveTo(-5, fy + 1); g.lineTo(5, fy + 1); g.lineTo(0, fy + 9 + Math.sin(t * 25) * 2); g.closePath(); g.fill();
  }
  const headStyle = ty.boss ? 'eye' : (facing > 0 ? 'visor' : (ty.move === 'float' ? 'eye' : 'eyes'));
  drawStick(g, k, col, headStyle);
  if (ty.boss || ty.weapon === 'gauntlets' || ty.weapon === 'saw') { // horns/spikes for the heavier glitches
    const [hx, hy] = k.head;
    g.beginPath(); seg(g, [[hx - 4, hy - 6], [hx - 7, hy - 14]]); seg(g, [[hx + 3, hy - 6], [hx + 5, hy - 14]]);
    if (ty.boss) { seg(g, [[hx - 1, hy - 7], [hx - 1, hy - 17]]); }
    neon(g, col, 1.8);
  }
  if (ty.weapon === 'whip' || ty.move === 'glide') { // scarf trailing behind
    const [nx, ny] = k.neck;
    g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(nx - 10, ny + Math.sin(t * 10) * 3, nx - 18, ny + 2 + Math.sin(t * 12) * 4);
    neon(g, '#c6ff5a', 1.6);
  }
  weaponArm(g, k, ty, col, t);
  g.restore();
}

Draw.hero = (g, x, y, ty, phase, atk, flash, scale = CHAR_SCALE, t = performance.now() / 1000) =>
  fighter(g, x, y, ty, phase, atk, flash, t, 1, scale * (ty.big || 1));

Draw.foe = (g, x, y, ty, phase, atk, flash, t) =>
  fighter(g, x, y, ty, phase, atk, flash, t, -1, CHAR_SCALE * (ty.size || 1));

// ---------- projectiles ----------
Draw.bolt = (g, s) => { // plasma orb from the pulse cannon, with a tail
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const tx = s.x - s.vx / sp * 22, ty = s.y - s.vy / sp * 22;
  g.beginPath(); g.moveTo(tx, ty); g.lineTo(s.x, s.y); neon(g, '#38f6ff', 3);
  g.fillStyle = hexA('#38f6ff', 0.35); g.beginPath(); g.arc(s.x, s.y, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e6feff'; g.beginPath(); g.arc(s.x, s.y, 4.5, 0, Math.PI * 2); g.fill();
};
Draw.arrow = (g, s) => { // rail slug: short bright streak
  const sp = Math.hypot(s.vx, s.vy) || 1;
  g.beginPath(); g.moveTo(s.x - s.vx / sp * 16, s.y - s.vy / sp * 16); g.lineTo(s.x, s.y); neon(g, '#ffd23d', 2);
};
Draw.gloomfire = (g, s, t) => { // hex orb from drones
  g.fillStyle = hexA('#ff4fd8', 0.3); g.beginPath(); g.arc(s.x, s.y, 9, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(s.x, s.y); g.rotate(t * 6);
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); } g.closePath();
  g.fillStyle = '#ffe0f8'; g.fill(); neon(g, '#ff4fd8', 1.4);
  g.restore();
};

Draw.hpBar = (g, x, y, w, frac, color) => {
  g.fillStyle = 'rgba(5,2,12,0.85)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  g.fillStyle = color; g.fillRect(x - w / 2, y, w * Math.max(0, frac), 3);
};

Draw.bigBar = (g, x, y, w, frac, color, label) => {
  g.fillStyle = 'rgba(5,2,12,0.85)'; g.fillRect(x, y, w, 18);
  g.fillStyle = hexA(color, 0.9); g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, frac), 14);
  g.beginPath(); g.rect(x, y, w, 18); neon(g, color, 1.5);
  g.fillStyle = '#ffffff'; g.font = 'bold 12px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + 13);
};
