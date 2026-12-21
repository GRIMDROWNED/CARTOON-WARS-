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
  let lean = 0, lift = 0, crouch = 0, stride = 9, legs = true;
  if (move === 'dash') { const burst = Math.max(0, Math.sin(p * 0.5)); lean = 0.15 + burst * 0.45; stride = 4 + burst * 10; crouch = burst * 3; }
  else if (move === 'glide') { lean = 0.12; stride = 2; lift = 5 + Math.sin(p * 0.5) * 2; }
  else if (move === 'jog') { lean = 0.08; stride = 8; lift = Math.abs(c) * 2; if (a > 0) { stride = 0; lean = -0.1 + Math.sin(a * Math.PI) * 0.4; } }
  else if (move === 'stomp') { lean = 0.05; stride = 7; crouch = Math.max(0, -Math.sin(p * 0.6)) * 3; }
  else if (move === 'scuttle') { lean = 0.7; stride = 7; crouch = 8; lift = Math.abs(Math.sin(p * 2)) * 3; }
  else if (move === 'march') { lean = 0.2; stride = 7; }
  else if (move === 'float') { legs = false; lift = 10 + Math.sin(p * 0.4) * 4; lean = 0.1; }
  lean += strike * 0.15;
  const hipY = -20 + crouch - lift;
  const hip = [0, hipY];
  const neck = [Math.sin(lean) * 18, hipY - Math.cos(lean) * 18];
  const head = [neck[0] + Math.sin(lean) * 8, neck[1] - Math.cos(lean) * 8];
  const sw = move === 'dash' || move === 'scuttle' ? Math.sin(p * 1.4) : s;
  let fL, fR, kL, kR;
  if (!legs) {
    fL = [hip[0] - 4, hip[1] + 14]; fR = [hip[0] + 3, hip[1] + 15]; kL = [hip[0] - 3, hip[1] + 7]; kR = [hip[0] + 3, hip[1] + 8];
  } else {
    fL = [sw * stride, 0 - lift - (move === 'stomp' ? Math.max(0, sw) * 4 : 0)];
    fR = [-sw * stride, 0 - lift - (move === 'stomp' ? Math.max(0, -sw) * 4 : 0)];
    kL = [lerp(hip[0], fL[0], 0.5) + 3, lerp(hip[1], fL[1], 0.5) - 1];
    kR = [lerp(hip[0], fR[0], 0.5) + 3, lerp(hip[1], fR[1], 0.5) - 1];
  }
  const sh = [lerp(hip[0], neck[0], 0.85), lerp(hip[1], neck[1], 0.85)];
  // back arm swings opposite the stride; front arm is driven by the weapon
  const back = [sh[0] - 6 - s * 3, sh[1] + 12];
  return { hip, neck, head, fL, fR, kL, kR, sh, back, strike, lean, legs, atk: a };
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
    case 'daggers': { // twin plasma daggers: quick alternating stabs, one in each hand
      const s1 = st, s2 = Math.max(0, Math.sin(Math.min(1, k.atk * 1.4) * Math.PI));
      for (const [ss, off] of [[s2, -3], [s1, 0]]) {
        const ang = lerp(0.6, -0.1, ss);
        const len = lerp(9, 15, ss);
        const hx = sx + off + Math.cos(ang) * len, hy = sy + Math.sin(ang) * len;
        g.beginPath(); seg(g, [[sx, sy], [sx + off + Math.cos(ang) * len * 0.5, sy + Math.sin(ang) * len * 0.5 + 2], [hx, hy]]); neon(g, col, 2.4);
        g.beginPath(); g.moveTo(hx - 1, hy + 1); g.lineTo(hx + 4, hy - 1); neon(g, '#e6feff', 2.2); // grip
        g.beginPath(); g.moveTo(hx + 3, hy - 1); g.lineTo(hx + 12, hy - 3); neon(g, '#ff9be8', 1.8);    // blade
      }
      break;
    }
    case 'glaive': { // double-ended beam staff, twirled in front like a propeller
      const [hx, hy] = arm(lerp(-0.3, 0.1, st), 13);
      const spin = st > 0 ? st * Math.PI * 2 + 0.3 : Math.sin(t * 2) * 0.3 + 1.2;
      const dx = Math.cos(spin) * 18, dy = Math.sin(spin) * 18;
      g.beginPath(); g.moveTo(hx - dx, hy - dy); g.lineTo(hx + dx, hy + dy); neon(g, '#e6feff', 1.6);
      for (const sg of [1, -1]) { // glowing blade tips
        g.beginPath(); g.moveTo(hx + dx * sg * 0.75, hy + dy * sg * 0.75); g.lineTo(hx + dx * sg * 1.25, hy + dy * sg * 1.25); neon(g, col, 3);
      }
      if (st > 0.1) { g.beginPath(); g.arc(hx, hy, 22, 0, Math.PI * 2); g.strokeStyle = hexA(col, 0.25 * st); g.lineWidth = 5; g.stroke(); }
      break;
    }
    case 'disc': { // throws glowing ring-blades; arm winds back across the body, then whips forward
      const ang = lerp(2.6, -0.2, st);
      const [hx, hy] = arm(k.atk > 0 ? ang : 0.9, 12);
      if (k.atk === 0 || st < 0.6) { // disc in hand until release
        g.save(); g.translate(hx, hy); g.scale(1, 0.55);
        g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); neon(g, col, 2); g.restore();
      }
      // spare discs on the back
      g.save(); g.translate(k.neck[0] - 5, k.neck[1] + 6); g.scale(0.5, 1);
      g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); neon(g, col, 1.4); g.restore();
      break;
    }
    case 'drill': { // huge drill lance strapped to one arm, a round buckler on the other
      g.beginPath(); g.arc(k.back[0], k.back[1] - 4, 8, 0, Math.PI * 2); g.fillStyle = hexA(col, 0.2); g.fill(); neon(g, col, 1.6);
      const thrust = st * 10;
      const [hx, hy] = arm(0.15, 10 + thrust);
      g.save(); g.translate(hx, hy); g.rotate(0.05);
      g.fillStyle = '#1a1030'; g.fillRect(-6, -6, 10, 12); g.beginPath(); g.rect(-6, -6, 10, 12); neon(g, col, 1.6);
      g.beginPath(); g.moveTo(4, -7); g.lineTo(30, 0); g.lineTo(4, 7); g.closePath(); g.fillStyle = '#120a22'; g.fill(); neon(g, '#d9c8ff', 1.8);
      // spinning thread lines (spin faster while attacking)
      const sp = t * (st > 0 ? 40 : 10);
      g.beginPath();
      for (let i = 0; i < 4; i++) { const f = ((i / 4 + sp * 0.05) % 1); const x = 4 + f * 24, h = 7 * (1 - f); g.moveTo(x, -h); g.lineTo(x + 3, h); }
      g.strokeStyle = col; g.lineWidth = 1.2; g.stroke();
      if (st > 0.5) { g.fillStyle = '#fff6b0'; for (let i = 0; i < 3; i++) g.fillRect(30 + Math.random() * 6, -3 + Math.random() * 6, 2, 2); }
      g.restore();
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
  drawStick(g, k, col, 'visor');
  if (ty.move === 'glide') { // scarf trailing behind
    const [nx, ny] = k.neck;
    g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(nx - 10, ny + Math.sin(t * 10) * 3, nx - 18, ny + 2 + Math.sin(t * 12) * 4);
    neon(g, '#c6ff5a', 1.6);
  }
  weaponArm(g, k, ty, col, t);
  g.restore();
}

Draw.hero = (g, x, y, ty, phase, atk, flash, scale = CHAR_SCALE, t = performance.now() / 1000) =>
  fighter(g, x, y, ty, phase, atk, flash, t, 1, scale * (ty.big || 1));

// ---------- monsters (the Glitch Swarm) ----------
// Each monster is drawn facing right with feet at (0,0); Draw.foe flips them to face left.
// Bodies are dark with a hot neon outline so they read clearly against the cyan heroes.
function body(g, col, flash, draw, w = 2.2) {
  g.beginPath(); draw();
  g.fillStyle = flash ? '#ffffff' : '#14040c'; g.fill();
  neon(g, flash ? '#ffffff' : col, w);
}
function glowEye(g, x, y, r, col) {
  g.fillStyle = hexA(col, 0.35); g.beginPath(); g.arc(x, y, r * 2.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function teeth(g, x0, y0, x1, y1, n, len, up) {
  g.fillStyle = '#ffe9f0';
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, x = lerp(x0, x1, f), y = lerp(y0, y1, f), w = Math.abs(x1 - x0) / n * 0.45;
    g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y + (up ? -len : len)); g.lineTo(x + w, y); g.fill();
  }
}

const MONSTERS = {
  // six-legged bug that skitters low and snaps its mandibles
  skitter(g, ty, p, st, fl, t) {
    const col = ty.color, hop = Math.abs(Math.sin(p * 2)) * 2;
    for (let side = 0; side < 2; side++) for (let i = 0; i < 3; i++) {
      const sw = Math.sin(p * 2 + i * 2.1 + side * Math.PI) * 4;
      const hx = -6 + i * 6, hy = -9 - hop;
      g.beginPath(); seg(g, [[hx, hy], [hx - 4 + sw + (side ? 2 : 0), hy - 7], [hx - 6 + sw * 1.4 + (side ? 2 : 0), 0]]);
      neon(g, fl ? '#fff' : col, 1.5);
    }
    body(g, col, fl, () => g.ellipse(-2, -11 - hop, 12, 7, -0.1, 0, Math.PI * 2));
    // back spikes
    g.beginPath(); for (let i = 0; i < 3; i++) seg(g, [[-10 + i * 6, -16 - hop], [-12 + i * 6, -23 - hop]]); neon(g, fl ? '#fff' : col, 1.4);
    body(g, col, fl, () => g.arc(11, -11 - hop, 6, 0, Math.PI * 2));
    const open = 0.25 + st * 0.6;
    g.beginPath(); seg(g, [[15, -13 - hop], [21, -13 - hop - open * 6], [24, -10 - hop]]);
    seg(g, [[15, -9 - hop], [21, -9 - hop + open * 6], [24, -11 - hop]]); neon(g, '#ffe9f0', 1.6);
    glowEye(g, 12, -13 - hop, 1.6, col); glowEye(g, 15, -12 - hop, 1.3, col); glowEye(g, 10, -10 - hop, 1.1, col);
  },
  // hunched brute that knuckle-walks and hammers down with a huge fist
  mauler(g, ty, p, st, fl, t) {
    const col = ty.color, s = Math.sin(p);
    g.beginPath(); seg(g, [[-8, -14], [-10 + s * 4, -6], [-8 + s * 5, 0]]); seg(g, [[-2, -14], [-1 - s * 4, -6], [0 - s * 5, 0]]);
    neon(g, fl ? '#fff' : col, 2.6);
    body(g, col, fl, () => { g.moveTo(-14, -14); g.quadraticCurveTo(-16, -40, 4, -38); g.quadraticCurveTo(18, -34, 14, -20); g.quadraticCurveTo(4, -10, -14, -14); });
    // shoulder spikes
    g.beginPath(); seg(g, [[-6, -36], [-10, -46]]); seg(g, [[0, -38], [0, -48]]); seg(g, [[6, -36], [10, -45]]); neon(g, fl ? '#fff' : col, 1.6);
    // low head with horns and a jaw
    body(g, col, fl, () => g.ellipse(16, -24, 7, 6, 0, 0, Math.PI * 2));
    g.beginPath(); g.moveTo(14, -29); g.quadraticCurveTo(12, -38, 20, -38); neon(g, '#ffe9f0', 1.6);
    glowEye(g, 19, -26, 1.8, col);
    teeth(g, 14, -20, 23, -20, 3, 3, true);
    // giant arm: raised back, then slammed down in front
    // knuckle-walks with the fist low in front; rears it up overhead to smash
    const ang = 0.9 - st * 2.7 + Math.sin(p) * 0.12;
    const sx = 6, sy = -30, ex = sx + Math.cos(ang) * 14, ey = sy + Math.sin(ang) * 14;
    const hx = ex + Math.cos(ang + 0.5) * 12, hy = ey + Math.sin(ang + 0.5) * 12;
    g.beginPath(); seg(g, [[sx, sy], [ex, ey], [hx, hy]]); neon(g, fl ? '#fff' : col, 3.4);
    body(g, col, fl, () => g.arc(hx, hy, 6.5, 0, Math.PI * 2));
  },
  // floating eyeball with dangling tentacles; spits acid
  eye(g, ty, p, st, fl, t) {
    const col = ty.color, y0 = -34 + Math.sin(p * 0.4) * 4;
    for (let i = 0; i < 5; i++) {
      const x = -8 + i * 4;
      g.beginPath(); g.moveTo(x, y0 + 8);
      for (let k = 1; k <= 5; k++) g.lineTo(x + Math.sin(t * 4 + i + k * 0.9) * 3, y0 + 8 + k * 4);
      neon(g, fl ? '#fff' : col, 1.3);
    }
    body(g, col, fl, () => g.arc(0, y0, 12, 0, Math.PI * 2));
    // spiky crest
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.4; seg(g, [[Math.cos(a) * 12, y0 + Math.sin(a) * 12], [Math.cos(a) * 18, y0 + Math.sin(a) * 18]]); }
    neon(g, fl ? '#fff' : col, 1.4);
    // big eye that widens when it spits
    const r = 6 + st * 2;
    g.fillStyle = '#ffe9f0'; g.beginPath(); g.ellipse(3, y0, r, r * (0.75 + st * 0.25), 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(5, y0, 2.6, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#14040c'; g.beginPath(); g.ellipse(5.5, y0, 1, 3, 0, 0, Math.PI * 2); g.fill();
    if (st > 0.3) { g.fillStyle = hexA('#b6ff3a', st * 0.6); g.beginPath(); g.arc(13, y0 + 4, 4 + st * 3, 0, Math.PI * 2); g.fill(); }
  },
  // armored four-legged beast with glowing tusks that rams forward
  behemoth(g, ty, p, st, fl, t) {
    const col = ty.color, s = Math.sin(p * 0.6), lunge = st * 7;
    const leg = (x, ph) => { g.beginPath(); seg(g, [[x, -14], [x + ph * 3, -6], [x + ph * 4, 0 - Math.max(0, ph) * 3]]); neon(g, fl ? '#fff' : col, 3); };
    leg(-14, -s); leg(6, s);
    g.save(); g.translate(lunge * 0.5, 0);
    body(g, col, fl, () => { g.moveTo(-22, -16); g.quadraticCurveTo(-24, -40, -2, -38); g.quadraticCurveTo(16, -36, 18, -22); g.lineTo(14, -12); g.lineTo(-18, -12); g.closePath(); });
    // armor plates and back spikes
    g.beginPath(); seg(g, [[-10, -38], [-6, -24]]); seg(g, [[2, -37], [4, -24]]); g.strokeStyle = hexA(col, 0.5); g.lineWidth = 1.2; g.stroke();
    g.beginPath(); for (let i = 0; i < 4; i++) seg(g, [[-18 + i * 8, -36 - (i % 2)], [-20 + i * 8, -45 - (i % 2) * 2]]); neon(g, fl ? '#fff' : col, 1.6);
    g.restore();
    leg(-8, s); leg(12, -s);
    // head with tusks, lowered for the charge
    g.save(); g.translate(18 + lunge, -22 + st * 4);
    body(g, col, fl, () => { g.moveTo(-4, -8); g.lineTo(10, -6); g.lineTo(14, 2); g.lineTo(2, 8); g.lineTo(-4, 6); g.closePath(); });
    g.beginPath(); g.moveTo(10, 2); g.quadraticCurveTo(20, 2, 22, -8); g.moveTo(6, 5); g.quadraticCurveTo(14, 10, 18, 2); neon(g, '#ffe9f0', 2);
    g.beginPath(); seg(g, [[4, -7], [6, -15]]); neon(g, '#ffe9f0', 2);
    glowEye(g, 6, -2, 1.8, col);
    g.restore();
  },
  // boss: a floating maw ringed with teeth, crowned with spikes, trailing tentacles
  maw(g, ty, p, st, fl, t) {
    const col = ty.color, y0 = -36 + Math.sin(p * 0.4) * 3;
    for (let i = 0; i < 6; i++) {
      const x = -12 + i * 5;
      g.beginPath(); g.moveTo(x, y0 + 12);
      for (let k = 1; k <= 6; k++) g.lineTo(x + Math.sin(t * 3 + i * 1.3 + k * 0.8) * 4, y0 + 12 + k * 3.6);
      neon(g, fl ? '#fff' : col, 1.6);
    }
    body(g, col, fl, () => g.arc(0, y0, 16, 0, Math.PI * 2), 2.6);
    g.beginPath(); for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.3; seg(g, [[Math.cos(a) * 16, y0 + Math.sin(a) * 16], [Math.cos(a) * (24 + (i % 2) * 5), y0 + Math.sin(a) * (24 + (i % 2) * 5)]]); }
    neon(g, fl ? '#fff' : '#ffd23d', 1.8);
    // mouth opens wide on bite
    const open = 2 + st * 9;
    g.fillStyle = '#05000a'; g.beginPath(); g.ellipse(6, y0 + 5, 9, open, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(6, y0 + 5, 9, open, 0, 0, Math.PI * 2); neon(g, fl ? '#fff' : col, 1.2);
    teeth(g, -2, y0 + 5 - open + 1, 14, y0 + 5 - open + 1, 5, 3 + st * 2, false);
    teeth(g, -2, y0 + 5 + open - 1, 14, y0 + 5 + open - 1, 5, 3 + st * 2, true);
    // one big eye above the mouth, plus small ones
    g.fillStyle = '#ffe9f0'; g.beginPath(); g.ellipse(4, y0 - 7, 6, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(6, y0 - 7, 2.6, 0, Math.PI * 2); g.fill();
    glowEye(g, -8, y0 - 4, 1.3, col); glowEye(g, -6, y0 + 3, 1.1, col);
  },
};

Draw.foe = (g, x, y, ty, phase, atk, flash, t) => {
  const s = CHAR_SCALE * (ty.size || 1);
  g.save(); g.translate(x, y); g.scale(-s, s);
  g.fillStyle = hexA(ty.color, 0.2); g.beginPath(); g.ellipse(0, 0, 16, 3.5, 0, 0, Math.PI * 2); g.fill();
  MONSTERS[ty.look](g, ty, phase, Math.sin(atk * Math.PI), flash > 0, t);
  g.restore();
};

// ---------- projectiles ----------
Draw.bolt = (g, s) => { // plasma orb from the pulse cannon, with a tail
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const tx = s.x - s.vx / sp * 22, ty = s.y - s.vy / sp * 22;
  g.beginPath(); g.moveTo(tx, ty); g.lineTo(s.x, s.y); neon(g, '#38f6ff', 3);
  g.fillStyle = hexA('#38f6ff', 0.35); g.beginPath(); g.arc(s.x, s.y, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e6feff'; g.beginPath(); g.arc(s.x, s.y, 4.5, 0, Math.PI * 2); g.fill();
};
Draw.arrow = (g, s, t = 0) => { // spinning ring-blade thrown by Disc Slingers
  g.save(); g.translate(s.x, s.y); g.scale(1, 0.55); g.rotate(t * 25);
  g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); neon(g, '#ffd23d', 2);
  g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a + 0.5) * 9, Math.sin(a + 0.5) * 9); }
  neon(g, '#ffd23d', 1.4);
  g.restore();
};
Draw.gloomfire = (g, s, t) => { // acid glob spat by Spore Eyes
  g.fillStyle = 'rgba(182,255,58,0.3)'; g.beginPath(); g.arc(s.x, s.y, 8, 0, Math.PI * 2); g.fill();
  const ang = Math.atan2(s.vy, s.vx);
  g.save(); g.translate(s.x, s.y); g.rotate(ang);
  g.fillStyle = '#d8ff7a'; g.beginPath(); g.ellipse(0, 0, 6, 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(182,255,58,0.6)'; g.beginPath(); g.arc(-7, 0, 2.5, 0, Math.PI * 2); g.arc(-11, 1, 1.5, 0, Math.PI * 2); g.fill();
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
