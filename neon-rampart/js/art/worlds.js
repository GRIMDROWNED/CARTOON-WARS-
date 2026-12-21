// World art: backgrounds, castles and enemy bases for the six worlds.
// Each world draws with more detail than the one before (flat -> neon -> painted ->
// shaded with fog, embers, glow). Static layers are drawn once and cached.

// ---------- shared scenery pieces ----------
function ridge(g, base, amp, freq, phase, color, step = 10) {
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += step) g.lineTo(x, base - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.7 + phase * 1.7) * amp * 0.35);
  g.lineTo(W, H); g.closePath(); g.fillStyle = color; g.fill();
}
function peaks(g, base, pts, color) { g.beginPath(); g.moveTo(0, base); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, base); g.closePath(); g.fillStyle = color; g.fill(); }
function puffCloud(g, x, y, s, color, outlineW = 0) {
  g.beginPath();
  g.arc(x, y, 18 * s, Math.PI * 0.5, Math.PI * 1.5); g.arc(x + 22 * s, y - 12 * s, 22 * s, Math.PI, Math.PI * 2);
  g.arc(x + 48 * s, y - 2 * s, 16 * s, Math.PI * 1.4, Math.PI * 0.5); g.closePath();
  g.fillStyle = color; g.fill(); if (outlineW) stroke(g, outlineW, 'rgba(60,90,140,0.5)');
}
function bricks(g, x, y, w, h, base, rowH = 14, line = 'rgba(20,14,30,0.25)') {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.strokeStyle = line; g.lineWidth = 1.5;
  for (let r = 0, yy = y + rowH; yy < y + h; yy += rowH, r++) {
    g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke();
    for (let xx = x + (r % 2 ? 9 : 20); xx < x + w; xx += 22) { g.beginPath(); g.moveTo(xx, yy - rowH); g.lineTo(xx, yy); g.stroke(); }
  }
  g.restore();
}
function crenels(g, x, y, w, n, c, ow = 3) { const cw = w / (n * 2 - 1); for (let i = 0; i < n; i++) { rect(g, x + i * cw * 2, y - 14, cw, 15, 2); solid(g, c, ow); } }
function emblem(g, kind, x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = c;
  if (kind === 'crown') { poly(g, [[-8, 4], [-8, -4], [-4, 0], [0, -7], [4, 0], [8, -4], [8, 4]]); g.fill(); }
  else if (kind === 'wings') { g.beginPath(); seg(g, [[0, 4], [-9, -4], [-5, 0], [-8, 2], [0, 6]]); seg(g, [[0, 4], [9, -4], [5, 0], [8, 2], [0, 6]]); g.fill(); poly(g, [[0, -2], [3, 3], [0, 7], [-3, 3]]); g.fill(); }
  else if (kind === 'rose') { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; circle(g, Math.cos(a) * 3.5, Math.sin(a) * 3.5, 3.5); g.fill(); } circle(g, 0, 0, 2.5); g.fillStyle = shade(c, -0.3); g.fill(); }
  else if (kind === 'gear') { g.lineWidth = 3; circle(g, 0, 0, 5); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.fillRect(Math.cos(a) * 7 - 1.5, Math.sin(a) * 7 - 1.5, 3, 3); } }
  else if (kind === 'eye') { g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(0, -8, 9, 0); g.quadraticCurveTo(0, 8, -9, 0); g.fill(); circle(g, 0, 0, 3); g.fillStyle = '#1b0a2a'; g.fill(); }
  else if (kind === 'skull') { circle(g, 0, -1, 6); g.fill(); g.fillRect(-3, 3, 6, 4); g.fillStyle = '#000'; circle(g, -2.2, -1, 1.6); g.fill(); circle(g, 2.2, -1, 1.6); g.fill(); g.fillStyle = c; poly(g, [[-6, -4], [-10, -10], [-4, -7]]); g.fill(); poly(g, [[6, -4], [10, -10], [4, -7]]); g.fill(); }
  g.restore();
}
function banner(g, x, y, w, h, c, mark, markC, t, ow = 3) {
  const sway = Math.sin(t * 2 + x) * 1.5;
  rect(g, x - 3, y - 3, w + 6, 5, 2); solid(g, '#c9a24a', ow ? 2 : 0);
  poly(g, [[x, y], [x + w, y], [x + w + sway, y + h], [x + w / 2, y + h - 10], [x + sway, y + h]]); solid(g, c, ow);
  emblem(g, mark, x + w / 2, y + h * 0.42, w / 26, markC);
}
function flag(g, x, y, pole, c, mark, markC, t, ow = 3) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - pole); stroke(g, 3.5, '#5a4630');
  circle(g, x, y - pole - 3, 3.5); solid(g, '#e2b33d', 2);
  const wv = Math.sin(t * 3) * 4;
  g.beginPath(); g.moveTo(x, y - pole); g.quadraticCurveTo(x + 22, y - pole - 6 + wv, x + 44, y - pole + 2 + wv * 0.5);
  g.lineTo(x + 36, y - pole + 12); g.lineTo(x + 44, y - pole + 22 + wv * 0.5); g.quadraticCurveTo(x + 22, y - pole + 18 + wv, x, y - pole + 22); g.closePath();
  solid(g, c, ow);
  emblem(g, mark, x + 20, y - pole + 10 + wv * 0.6, 0.9, markC);
}
function lantern(g, x, y, t, c = '#ffd36b') {
  g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y); stroke(g, 2, '#3a2a1a');
  glow(g, x, y + 8, 22 + Math.sin(t * 5 + x) * 2, c, 0.45);
  rect(g, x - 5, y, 10, 14, 2); solid(g, c, 2, '#3a2a1a');
}
function archDoor(g, x, y, w, h, c, glowC, t, ow = 3) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + w / 2); g.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y); g.closePath();
  if (glowC) { glow(g, x + w / 2, y - h / 2, h, glowC, 0.35); }
  solid(g, c, ow);
}
function tentacle(g, x, y, len, ang, w, c, t, phase = 0, ow = 2.5) {
  // tapered curling tentacle drawn as a filled strip
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const f = i / 12, a = ang + Math.sin(t * 1.5 + phase + f * 3) * 0.5 * f + f * 1.2;
    const px = (pts.length ? pts[pts.length - 1][0] : x) + Math.cos(a) * len / 12;
    const py = (pts.length ? pts[pts.length - 1][1] : y) + Math.sin(a) * len / 12;
    pts.push([px, py, w * (1 - f * 0.85)]);
  }
  g.beginPath();
  pts.forEach(([px, py, ww], i) => { const n = Math.atan2(py - (pts[i - 1] || [x, y])[1], px - (pts[i - 1] || [x, y])[0]) + Math.PI / 2; i ? g.lineTo(px + Math.cos(n) * ww, py + Math.sin(n) * ww) : g.moveTo(px, py); });
  for (let i = pts.length - 1; i >= 0; i--) { const [px, py, ww] = pts[i]; const n = Math.atan2(py - (pts[i - 1] || [x, y])[1], px - (pts[i - 1] || [x, y])[0]) - Math.PI / 2; g.lineTo(px + Math.cos(n) * ww, py + Math.sin(n) * ww); }
  g.closePath(); g.fillStyle = vgrad(g, y - len, y + len, [[0, shade(c, 0.15)], [1, shade(c, -0.35)]]); g.fill(); if (ow) stroke(g, ow);
  for (let i = 2; i < pts.length - 2; i += 2) { circle(g, pts[i][0], pts[i][1], pts[i][2] * 0.35); fill(g, hexA('#ffd0f0', 0.5)); }
}
function arches(g0, x, y, n, aw, h, c, depth = 0) {
  // drawn on a scratch canvas so cutting the openings does not punch through the sky behind
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = c;
  g.fillRect(x, y - h, n * aw, 16);
  for (let i = 0; i <= n; i++) g.fillRect(x + i * aw - 5, y - h, 10, h);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x + i * aw + aw / 2, y - h + 16 + aw * 0.4, aw / 2 - 5, aw * 0.4, 0, Math.PI, 0); g.fill(); }
  if (depth) for (let i = 0; i < n; i += 3) g.clearRect(x + i * aw + aw * 0.2, y - h - 2, aw * 0.4, 6 + depth * (i % 2));
  g0.drawImage(cv, 0, 0);
}
function ruinSkyline(g, base, c, seed, count, minH, maxH) {
  g.fillStyle = c;
  for (let i = 0; i < count; i++) {
    const x = rnd(seed + i) * W, w = 18 + rnd(seed + i * 3) * 34, h = minH + rnd(seed + i * 7) * (maxH - minH);
    g.fillRect(x, base - h, w, h);
    poly(g, [[x - 2, base - h], [x + w / 2, base - h - w * 0.8], [x + w + 2, base - h]]); g.fill();
    if (rnd(seed + i * 11) > 0.5) { g.fillRect(x + w / 2 - 1.5, base - h - w * 0.8 - 14, 3, 14); }
  }
}

// ---------- 1. Greenvale: flat, bold cartoon ----------
const ART_GREENVALE = {
  cannon: { base: '#8a8f9c', trim: '#5f6470', barrel: '#6c7280', hood: '#ffffff' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#3d9bff'], [1, '#9fd3ff']]); g.fillRect(0, 0, W, GROUND);
    peaks(g, 360, [[0, 330], [120, 300], [210, 330], [330, 290], [450, 335], [560, 300], [700, 320], [820, 292], [960, 330]], '#6f9fe0');
    // round bushy tree line
    g.fillStyle = '#4fa84a';
    g.beginPath(); g.moveTo(0, GROUND);
    for (let x = 0; x <= W + 40; x += 34) g.arc(x, 392 - rnd(x) * 10, 26 + rnd(x + 3) * 8, Math.PI, 0);
    g.lineTo(W, GROUND); g.fill();
    g.fillStyle = '#5cbd52'; g.beginPath(); g.moveTo(0, GROUND);
    for (let x = 18; x <= W + 40; x += 46) g.arc(x, 410 - rnd(x + 9) * 6, 20 + rnd(x + 5) * 6, Math.PI, 0);
    g.lineTo(W, GROUND); g.fill();
    // grass lip and dirt
    g.fillStyle = '#5a3a24'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = '#7a4f30'; g.fillRect(0, GROUND + 18, W, H - GROUND);
    for (let i = 0; i < 18; i++) { ellipse(g, rnd(i) * W, GROUND + 50 + rnd(i + 40) * 50, 12 + rnd(i + 9) * 10, 6 + rnd(i + 2) * 4); solid(g, '#7d7f8c', 2.5); }
    rect(g, -5, GROUND - 6, W + 10, 22, 6); solid(g, '#7ed957', 3);
    g.beginPath(); g.moveTo(0, GROUND + 4); g.lineTo(W, GROUND + 4); stroke(g, 2, 'rgba(255,255,255,0.35)');
  },
  anim(g, t) {
    [[60, 80, 1], [520, 60, 1.2], [820, 110, 0.9], [300, 140, 0.7]].forEach(([cx, cy, s], i) => {
      const x = (cx + t * (6 + i * 2)) % (W + 160) - 80;
      puffCloud(g, x, cy, s, '#ffffff', 0);
    });
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    rect(g, 4, top, 104, 190); solid(g, '#a8adb8', 3.5);
    bricks(g, 4, top, 104, 190, '#a8adb8', 18, 'rgba(30,30,45,0.35)');
    rect(g, 4, top, 104, 190); stroke(g, 3.5);
    rect(g, -2, top - 4, 116, 10, 3); solid(g, '#8f95a3', 3.5);
    crenels(g, -2, top - 4, 116, 5, '#a8adb8', 3.5);
    banner(g, 30, top + 30, 26, 52, '#2f6fe0', 'crown', '#ffffff', t);
    banner(g, 70, top + 40, 18, 36, '#2f6fe0', 'crown', '#ffffff', t);
    archDoor(g, 36, GROUND, 40, 58, '#ffc83d', null, t, 3.5);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[18, GROUND - 110], [30, GROUND - 126], [22, GROUND - 140]]); stroke(g, 3); }
    if (dmg > 0.7) { g.beginPath(); seg(g, [[92, top + 90], [80, top + 108], [94, top + 122]]); stroke(g, 3); }
    flag(g, 14, top - 18, 46, '#2f6fe0', 'crown', '#ffffff', t, 3);
  },
  keep(g, dmg, t) {
    const x = KEEP_X;
    // spikes behind
    for (let i = 0; i < 6; i++) { poly(g, [[x - 6 + i * 22, GROUND - 160], [x + 4 + i * 22, GROUND - 240 + (i % 2) * 30], [x + 14 + i * 22, GROUND - 160]]); solid(g, '#4a3a6e', 3); }
    poly(g, [[x - 10, GROUND], [x + 4, GROUND - 190], [x + 106, GROUND - 190], [x + 120, GROUND]]); solid(g, '#5d4a86', 3.5);
    bricks(g, x, GROUND - 190, 110, 190, '#5d4a86', 20, 'rgba(10,0,20,0.35)');
    poly(g, [[x - 10, GROUND], [x + 4, GROUND - 190], [x + 106, GROUND - 190], [x + 120, GROUND]]); stroke(g, 3.5);
    // horns
    g.beginPath(); g.moveTo(x + 2, GROUND - 170); g.quadraticCurveTo(x - 30, GROUND - 200, x - 18, GROUND - 240); g.quadraticCurveTo(x - 10, GROUND - 205, x + 12, GROUND - 186); solid(g, '#f3e6c8', 3);
    g.beginPath(); g.moveTo(x + 108, GROUND - 170); g.quadraticCurveTo(x + 140, GROUND - 200, x + 128, GROUND - 240); g.quadraticCurveTo(x + 120, GROUND - 205, x + 98, GROUND - 186); solid(g, '#f3e6c8', 3);
    // windows and gate glowing red
    [[x + 24, GROUND - 150], [x + 72, GROUND - 150]].forEach(([wx, wy]) => { rect(g, wx, wy, 14, 20, 2); solid(g, '#ff4a3d', 3); });
    archDoor(g, x + 30, GROUND, 50, 74, '#ff4a3d', '#ff4a3d', t, 3.5);
    // crystals
    [[x - 6, 34], [x + 18, 46], [x + 96, 40], [x + 112, 28]].forEach(([cx, h]) => { poly(g, [[cx - 9, GROUND], [cx - 5, GROUND - h], [cx + 2, GROUND - h - 8], [cx + 9, GROUND]]); solid(g, '#ff3d55', 3); });
    if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 60, GROUND - 180], [x + 50, GROUND - 160], [x + 62, GROUND - 140]]); stroke(g, 3); }
    flag(g, x + 54, GROUND - 190, 50, '#e8323c', 'skull', '#ffffff', t, 3);
  },
};

// ---------- 2. Neon Frontier: night sci-fi with neon glow ----------
const ART_NEON = {
  cannon: { base: '#22273a', trim: '#2f3550', barrel: '#2f3550' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#1a1d5c'], [0.6, '#3b2a8a'], [1, '#8a3fbf']]); g.fillRect(0, 0, W, GROUND);
    for (let i = 0; i < 80; i++) { circle(g, rnd(i) * W, rnd(i + 100) * 250, 0.6 + rnd(i + 7)); fill(g, `rgba(255,255,255,${0.3 + rnd(i + 3) * 0.5})`); }
    // big planet
    glow(g, 760, 130, 170, '#6f8cff', 0.25);
    circle(g, 760, 130, 110); g.fillStyle = vgrad(g, 20, 240, [[0, '#4f72d8'], [1, '#2a2f7a']]); g.fill();
    g.save(); circle(g, 760, 130, 110); g.clip();
    for (let i = 0; i < 6; i++) { ellipse(g, 760, 70 + i * 28, 140, 6, -0.15); fill(g, 'rgba(255,255,255,0.06)'); }
    circle(g, 800, 110, 110); fill(g, 'rgba(10,8,40,0.35)'); g.restore();
    // industrial skyline: pipes, towers, platforms
    g.fillStyle = '#3a2f86';
    for (let i = 0; i < 14; i++) { const x = rnd(i + 20) * W, w = 16 + rnd(i) * 30, h = 60 + rnd(i + 5) * 130; g.fillRect(x, GROUND - h, w, h); if (i % 3 === 0) g.fillRect(x + w / 2 - 2, GROUND - h - 30, 4, 30); }
    g.fillRect(560, 300, 340, 10); g.fillRect(600, 250, 200, 8); g.fillRect(300, 340, 260, 8);
    for (let i = 0; i < 9; i++) g.fillRect(600 + i * 34, 250, 4, 180);
    g.fillStyle = '#2a2266'; for (let i = 0; i < 10; i++) { const x = rnd(i + 60) * W, w = 26 + rnd(i + 1) * 40, h = 30 + rnd(i + 2) * 70; g.fillRect(x, GROUND - h, w, h); }
    for (let i = 0; i < 24; i++) { rect(g, rnd(i + 70) * W, 300 + rnd(i + 80) * 120, 10, 3); fill(g, i % 2 ? 'rgba(255,79,216,0.8)' : 'rgba(56,246,255,0.7)'); }
    // metal deck with neon strips: cyan on the left fading to pink on the right
    g.fillStyle = vgrad(g, GROUND, H, [[0, '#3c4566'], [1, '#1c2036']]); g.fillRect(0, GROUND, W, H - GROUND);
    for (let x = 0; x < W; x += 96) { g.beginPath(); g.moveTo(x, GROUND); g.lineTo(x, H); stroke(g, 2, 'rgba(10,10,30,0.6)'); }
    g.beginPath(); g.moveTo(0, GROUND + 22); g.lineTo(W, GROUND + 22); stroke(g, 2, 'rgba(10,10,30,0.6)');
    for (let x = 30; x < W; x += 96) { rect(g, x, GROUND + 50, 40, 7, 3); fill(g, x < W / 2 ? '#38f6ff' : '#ff4fd8'); glow(g, x + 20, GROUND + 54, 30, x < W / 2 ? '#38f6ff' : '#ff4fd8', 0.25); }
    g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.strokeStyle = hgrad(g, 0, W, [[0, '#38f6ff'], [1, '#ff4fd8']]); g.lineWidth = 3; g.stroke();
  },
  anim(g, t) {
    [[0, 160, 60, '#38f6ff'], [1, 200, -45, '#ff4fd8']].forEach(([i, y, sp, col]) => {
      const x = ((t * sp + i * 500) % (W + 120) + W + 120) % (W + 120) - 60;
      rect(g, x - 12, y - 4, 24, 7, 2); fill(g, '#0d0820');
      rect(g, sp > 0 ? x + 10 : x - 14, y - 2, 4, 3); fill(g, col);
    });
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    poly(g, [[0, GROUND], [8, top + 20], [24, top], [96, top], [110, top + 20], [114, GROUND]]); g.fillStyle = vgrad(g, top, GROUND, [[0, '#6a7590'], [1, '#3a4258']]); g.fill();
    g.beginPath(); seg(g, [[0, GROUND], [8, top + 20], [24, top], [96, top], [110, top + 20], [114, GROUND]]); neon(g, '#38f6ff', 2);
    for (let i = 0; i < 4; i++) { const y = top + 40 + i * 34; rect(g, 14, y, 16, 5, 2); fill(g, Math.sin(t * 2 + i) > -0.5 ? '#38f6ff' : '#1a3a4a'); rect(g, 86, y, 16, 5, 2); fill(g, '#38f6ff'); }
    banner(g, 44, top + 28, 28, 56, '#2a62d8', 'wings', '#e6f4ff', t, 0);
    rect(g, 36, GROUND - 60, 42, 60, 6); fill(g, '#0b1830'); g.beginPath(); g.rect(36, GROUND - 60, 42, 60); neon(g, '#38f6ff', 2);
    glow(g, 57, GROUND - 30, 40, '#38f6ff', 0.25);
    if (dmg > 0.3) { circle(g, 26, GROUND - 100, 14); fill(g, 'rgba(0,0,0,0.45)'); }
    if (dmg > 0.6 && Math.sin(t * 20) > 0.6) { g.fillStyle = '#ffd23d'; g.fillRect(92, top + 110, 3, 3); }
    flag(g, 14, top, 44, '#2a62d8', 'wings', '#ffffff', t, 0);
  },
  keep(g, dmg, t) {
    const x = KEEP_X;
    g.beginPath(); g.moveTo(x + 4, GROUND - 200); g.quadraticCurveTo(x - 30, GROUND - 250, x - 4, GROUND - 300); g.quadraticCurveTo(x + 6, GROUND - 240, x + 24, GROUND - 210); g.closePath(); fill(g, '#5a1d55'); neon(g, '#ff4fd8', 2);
    g.beginPath(); g.moveTo(x + 106, GROUND - 200); g.quadraticCurveTo(x + 140, GROUND - 250, x + 114, GROUND - 300); g.quadraticCurveTo(x + 104, GROUND - 240, x + 86, GROUND - 210); g.closePath(); fill(g, '#5a1d55'); neon(g, '#ff4fd8', 2);
    poly(g, [[x - 10, GROUND], [x + 2, GROUND - 120], [x + 16, GROUND - 210], [x + 94, GROUND - 210], [x + 108, GROUND - 120], [x + 120, GROUND]]);
    g.fillStyle = vgrad(g, GROUND - 210, GROUND, [[0, '#3a3450'], [1, '#1e1a2c']]); g.fill(); neon(g, '#ff4fd8', 2);
    for (let i = 0; i < 4; i++) { const pulse = 0.6 + 0.4 * Math.sin(t * 3 + i); rect(g, x + 22 + (i % 2) * 52, GROUND - 180 + Math.floor(i / 2) * 40, 14, 24, 2); fill(g, hexA('#ff4fd8', pulse)); }
    poly(g, [[x + 30, GROUND], [x + 30, GROUND - 60], [x + 55, GROUND - 80], [x + 80, GROUND - 60], [x + 80, GROUND]]); fill(g, '#ff2fb0'); glow(g, x + 55, GROUND - 40, 60, '#ff4fd8', 0.35); g.beginPath(); seg(g, [[x + 30, GROUND], [x + 30, GROUND - 60], [x + 55, GROUND - 80], [x + 80, GROUND - 60], [x + 80, GROUND]]); neon(g, '#ffffff', 1.5);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 60, GROUND - 200], [x + 50, GROUND - 180], [x + 62, GROUND - 160]]); stroke(g, 1.5, '#ffd0da'); }
    flag(g, x + 56, GROUND - 210, 48, '#ff2f8a', 'skull', '#ffffff', t, 0);
  },
};

// ---------- 3. Blossom Wilds: bright painted fantasy with soft shading ----------
const ART_BLOSSOM = {
  cannon: { base: '#9a7a5a', trim: '#e2b33d', barrel: '#5b6a8a', hood: '#ffffff' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#4fb3ff'], [0.7, '#bfe6ff'], [1, '#fff1f8']]); g.fillRect(0, 0, W, GROUND);
    // rainbow
    ['#ff6b6b', '#ffb84d', '#ffe66b', '#7bdc6b', '#5fb8ff', '#a77bff'].forEach((c, i) => { g.beginPath(); g.arc(700, 260, 150 - i * 7, Math.PI * 1.05, Math.PI * 1.75); stroke(g, 7, hexA(c, 0.35)); });
    // floating islands with waterfalls and a distant castle
    const isle = (x, y, w, h) => {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.7, y + h); g.lineTo(x + w * 0.35, y + h * 1.3); g.lineTo(x + w * 0.15, y + h * 0.6); g.closePath();
      g.fillStyle = vgrad(g, y, y + h * 1.3, [[0, '#9b8a7a'], [1, '#6a5a6a']]); g.fill();
      rect(g, x - 4, y - 8, w + 8, 12, 6); fill(g, '#6fcf5a');
    };
    isle(380, 170, 120, 50); isle(610, 210, 180, 60); isle(820, 150, 110, 40); isle(120, 200, 90, 36);
    // fairy castle
    g.fillStyle = '#f6d8ff'; g.fillRect(650, 140, 90, 70); [[650, 140], [690, 120], [730, 135]].forEach(([tx, ty]) => { g.fillRect(tx, ty, 18, 70); poly(g, [[tx - 4, ty], [tx + 9, ty - 28], [tx + 22, ty]]); fill(g, '#d16bd8'); g.fillStyle = '#f6d8ff'; });
    // cliffs with waterfalls
    ridge(g, 340, 26, 0.008, 1, '#8fcf7a');
    for (const [x, w] of [[300, 18], [560, 26], [770, 16]]) { g.fillStyle = vgrad(g, 230, 360, [[0, 'rgba(190,240,255,0.95)'], [1, 'rgba(120,210,255,0.6)']]); g.fillRect(x, 240, w, 120); }
    ridge(g, 372, 18, 0.012, 2, '#79c45e');
    // cherry trees
    const tree = (x, y, s) => {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 4 * s, y - 30 * s, x + 2 * s, y - 50 * s); stroke(g, 6 * s, '#7a4a3a');
      for (let i = 0; i < 7; i++) { circle(g, x + (rnd(i + x) - 0.5) * 60 * s, y - 55 * s + (rnd(i + y) - 0.5) * 30 * s, (16 + rnd(i * 3 + x) * 10) * s); fill(g, i % 2 ? '#ffb3d9' : '#ff9ccc'); }
    };
    tree(40, 400, 1.3); tree(250, 392, 0.9); tree(520, 395, 1); tree(930, 400, 1.4);
    // giant mushrooms in the background
    [[180, 405, 0.7], [470, 400, 0.6], [880, 405, 0.8]].forEach(([x, y, s]) => { rect(g, x - 5 * s, y - 40 * s, 10 * s, 40 * s, 3); fill(g, '#f3e6d0'); g.beginPath(); g.ellipse(x, y - 40 * s, 30 * s, 16 * s, 0, Math.PI, 0); fill(g, '#ff7ab8'); });
    // grass and flower lane
    g.fillStyle = vgrad(g, GROUND, H, [[0, '#7fd05a'], [1, '#4f9a3a']]); g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = vgrad(g, GROUND - 4, GROUND + 22, [[0, '#d8f06a'], [1, '#9ad050']]); g.fillRect(0, GROUND - 4, W, 22);
    g.beginPath(); g.moveTo(0, GROUND - 4); g.lineTo(W, GROUND - 4); stroke(g, 3, '#3a6a2a');
    for (let i = 0; i < 80; i++) { const x = rnd(i + 200) * W, y = GROUND + 30 + rnd(i + 300) * 90; circle(g, x, y, 2.6); fill(g, ['#ffffff', '#ff9ccc', '#ffe14d', '#c79cff'][i % 4]); }
  },
  anim(g, t) {
    [[100, 80, 1], [500, 50, 0.8], [800, 90, 1.1]].forEach(([cx, cy, s], i) => puffCloud(g, (cx + t * (5 + i)) % (W + 160) - 80, cy, s, 'rgba(255,255,255,0.9)'));
    for (const [x, w] of [[300, 18], [560, 26], [770, 16]]) for (let k = 0; k < 4; k++) { const y = 240 + ((t * 60 + k * 30) % 120); g.fillRect(x + 3, y, w - 6, 3); g.fillStyle = 'rgba(255,255,255,0.7)'; }
  },
  overlay(g, t) { // drifting petals
    for (let i = 0; i < 14; i++) {
      const x = (rnd(i) * W - t * (20 + rnd(i + 1) * 20)) % W, y = (rnd(i + 5) * 300 + t * (25 + rnd(i + 2) * 15)) % 420;
      g.save(); g.translate(x < 0 ? x + W : x, y); g.rotate(t * 2 + i); ellipse(g, 0, 0, 3.5, 2); fill(g, '#ffb3d9'); g.restore();
    }
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    rect(g, 10, top + 30, 92, 160); g.fillStyle = hgrad(g, 10, 102, [[0, '#f3e9d8'], [1, '#c9b9a0']]); g.fill(); stroke(g, 3);
    bricks(g, 10, top + 30, 92, 160, '#e8dcc6', 16, 'rgba(120,90,60,0.35)');
    // blue cone roof turret
    rect(g, 0, top + 18, 112, 14, 4); solid(g, '#e2b33d', 3);
    poly(g, [[4, top + 18], [56, top - 70], [108, top + 18]]); g.fillStyle = hgrad(g, 4, 108, [[0, '#5fa0ff'], [1, '#2a58c8']]); g.fill(); stroke(g, 3);
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(4 + i * 26, top + 18); g.lineTo(56, top - 70); stroke(g, 1.5, 'rgba(255,255,255,0.35)'); }
    rect(g, 34, top + 50, 44, 60, 4); solid(g, '#2a58c8', 3); emblem(g, 'crown', 56, top + 78, 1.4, '#ffe14d');
    archDoor(g, 38, GROUND, 36, 52, '#ffc83d', '#ffd36b', t, 3);
    // vines and flowers
    g.beginPath(); g.moveTo(12, GROUND); g.bezierCurveTo(30, GROUND - 60, 0, GROUND - 100, 20, GROUND - 150); stroke(g, 3, '#3f8f3a');
    for (let i = 0; i < 6; i++) { circle(g, 14 + rnd(i) * 14, GROUND - 20 - i * 24, 3.5); fill(g, i % 2 ? '#ff7ab8' : '#ffffff'); }
    lantern(g, 108, top + 70, t);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[86, GROUND - 120], [76, GROUND - 136], [88, GROUND - 150]]); stroke(g, 2.5); }
    flag(g, 56, top - 70, 30, '#2a58c8', 'crown', '#ffe14d', t, 2.5);
  },
  keep(g, dmg, t) {
    const x = KEEP_X;
    // stem house
    rect(g, x + 8, GROUND - 170, 96, 170, 20); g.fillStyle = hgrad(g, x + 8, x + 104, [[0, '#f6e8d0'], [1, '#d8c2a0']]); g.fill(); stroke(g, 3);
    // giant cap with spots
    g.beginPath(); g.ellipse(x + 56, GROUND - 170, 92, 66, 0, Math.PI, 0); g.closePath(); g.fillStyle = vgrad(g, GROUND - 240, GROUND - 170, [[0, '#ff6b8a'], [1, '#d83a5a']]); g.fill(); stroke(g, 3);
    [[x + 20, 196, 10], [x + 56, 222, 13], [x + 92, 196, 10], [x + 38, 180, 6], [x + 78, 182, 7]].forEach(([sx, sy, r]) => { ellipse(g, sx, GROUND - sy, r, r * 0.7); fill(g, '#fff4f0'); });
    // swirl portal door
    archDoor(g, x + 30, GROUND, 52, 84, '#7a2ad8', '#c46bff', t, 3);
    g.save(); g.translate(x + 56, GROUND - 38); g.rotate(t * 2);
    g.beginPath(); for (let a = 0; a < 12; a += 0.3) g.lineTo(Math.cos(a) * a * 1.8, Math.sin(a) * a * 1.8); stroke(g, 2.5, '#f3d8ff'); g.restore();
    // windows, banners, crystals, baby mushrooms
    circle(g, x + 84, GROUND - 120, 10); solid(g, '#ffd36b', 3);
    banner(g, x - 4, GROUND - 150, 16, 40, '#a13ad0', 'eye', '#f3d8ff', t, 2.5);
    banner(g, x + 100, GROUND - 150, 16, 40, '#a13ad0', 'eye', '#f3d8ff', t, 2.5);
    [[x - 8, 26], [x + 116, 32]].forEach(([cx, h]) => { poly(g, [[cx - 7, GROUND], [cx - 3, GROUND - h], [cx + 3, GROUND - h - 6], [cx + 7, GROUND]]); solid(g, '#c79cff', 2.5); });
    [[x - 20, 0.5], [x + 128, 0.6]].forEach(([mx, s]) => { rect(g, mx - 4, GROUND - 22 * s, 8, 22 * s, 2); solid(g, '#f6e8d0', 2); g.beginPath(); g.ellipse(mx, GROUND - 22 * s, 16 * s, 12 * s, 0, Math.PI, 0); g.closePath(); solid(g, '#ff6b8a', 2); });
    if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 20, GROUND - 90], [x + 30, GROUND - 110], [x + 22, GROUND - 130]]); stroke(g, 2.5); }
  },
};

// ---------- 4. Sunken Marsh: gloomy swamp with fog, moon and reflections ----------
const ART_MARSH = {
  cannon: { base: '#3a3a42', trim: '#c9a24a', barrel: '#2a3a46', hood: '#d8dde6' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#1a2a30'], [0.6, '#2e4a4a'], [1, '#3a5a52']]); g.fillRect(0, 0, W, GROUND);
    glow(g, 720, 120, 160, '#ff4a4a', 0.25);
    circle(g, 720, 120, 62); g.fillStyle = vgrad(g, 60, 180, [[0, '#ff6a5a'], [1, '#c8323a']]); g.fill();
    for (let i = 0; i < 6; i++) { circle(g, 700 + rnd(i) * 40, 100 + rnd(i + 3) * 40, 5 + rnd(i + 6) * 7); fill(g, 'rgba(120,20,30,0.35)'); }
    // gothic castle silhouette on a hill
    g.fillStyle = '#1e2e34'; ridge(g, 250, 30, 0.006, 3, '#22343a');
    ruinSkyline(g, 230, '#1a2a30', 40, 10, 40, 110);
    // ruined aqueduct arches
    arches(g, 140, 330, 8, 56, 120, '#2a3c40', 1);
    arches(g, 560, 320, 7, 50, 100, '#2a3c40', 1);
    ridge(g, 380, 14, 0.01, 4, '#253a36');
    // dead trees and hanging moss at the top
    for (const [x, s] of [[20, 1.2], [930, 1.1]]) { g.beginPath(); g.moveTo(x, GROUND); g.quadraticCurveTo(x + 10 * s, 300, x - 10 * s, 160); stroke(g, 10 * s, '#1a2420'); g.beginPath(); g.moveTo(x - 4, 220); g.lineTo(x + 40 * s, 190); g.moveTo(x, 260); g.lineTo(x - 36 * s, 230); stroke(g, 4 * s, '#1a2420'); }
    for (let i = 0; i < 30; i++) { const x = rnd(i + 90) * W, l = 20 + rnd(i + 91) * 50; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4, l / 2, x - 2, l); stroke(g, 2, 'rgba(90,120,70,0.6)'); }
    // mossy stone bridge over dark water
    g.fillStyle = vgrad(g, GROUND + 30, H, [[0, '#14262a'], [1, '#0a1416']]); g.fillRect(0, GROUND + 30, W, H - GROUND - 30);
    g.fillStyle = vgrad(g, GROUND - 4, GROUND + 34, [[0, '#4a5a58'], [1, '#2a3434']]); g.fillRect(0, GROUND - 4, W, 38);
    bricks(g, 0, GROUND - 4, W, 38, '#3a4646', 12, 'rgba(0,0,0,0.4)');
    for (let i = 0; i < 40; i++) { const x = rnd(i + 400) * W, l = 6 + rnd(i + 401) * 26; rect(g, x, GROUND + 28, 3, l, 1.5); fill(g, 'rgba(110,150,60,0.7)'); }
    g.fillStyle = '#4f7a3a'; g.fillRect(0, GROUND - 6, W, 4);
    // lily pads and reeds
    for (let i = 0; i < 10; i++) { ellipse(g, rnd(i + 500) * W, GROUND + 70 + rnd(i + 501) * 60, 14, 4); fill(g, '#2f5a30'); }
    for (let i = 0; i < 30; i++) { const x = rnd(i + 600) * W; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 6, H - 40, x + 2, H - 60 - rnd(i) * 30); stroke(g, 2.5, '#1e3a22'); }
  },
  anim(g, t) {
    for (let i = 0; i < 6; i++) { const y = GROUND + 50 + i * 12; g.fillStyle = `rgba(160,200,200,${0.04 + 0.02 * Math.sin(t + i)})`; g.fillRect(0, y + Math.sin(t * 0.8 + i) * 2, W, 2); }
    glow(g, 720, GROUND + 80, 60, '#ff4a4a', 0.12 + 0.03 * Math.sin(t));
  },
  overlay(g, t) { // low fog and fireflies
    for (let i = 0; i < 5; i++) { const x = ((t * (8 + i * 3) + i * 220) % (W + 400)) - 200; glow(g, x, GROUND - 10 + i * 6, 160, '#bfe0d8', 0.08); }
    for (let i = 0; i < 12; i++) { const x = (rnd(i) * W + Math.sin(t * 0.7 + i) * 30), y = 260 + rnd(i + 9) * 150 + Math.cos(t + i) * 10; const a = 0.4 + 0.4 * Math.sin(t * 3 + i * 2); glow(g, x, y, 8, '#d8ff6a', a * 0.6); circle(g, x, y, 1.4); fill(g, hexA('#f0ffb0', a)); }
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    rect(g, 6, top, 100, 190); g.fillStyle = hgrad(g, 6, 106, [[0, '#5a5e66'], [0.6, '#44484f'], [1, '#2e3138']]); g.fill(); stroke(g, 3);
    bricks(g, 6, top, 100, 190, '#4a4e56', 16, 'rgba(0,0,0,0.4)');
    // moss patches
    for (let i = 0; i < 8; i++) { ellipse(g, 10 + rnd(i + 30) * 90, top + 20 + rnd(i + 31) * 160, 10 + rnd(i) * 8, 4); fill(g, 'rgba(90,130,60,0.6)'); }
    rect(g, 0, top - 6, 112, 12, 3); solid(g, '#5a5e66', 3);
    crenels(g, 0, top - 6, 112, 5, '#5a5e66', 3);
    banner(g, 22, top + 26, 26, 64, '#24407a', 'rose', '#f3f0e8', t, 2.5);
    banner(g, 64, top + 26, 26, 64, '#24407a', 'rose', '#f3f0e8', t, 2.5);
    g.beginPath(); g.moveTo(20, top + 22); g.lineTo(96, top + 22); stroke(g, 3, '#c9a24a');
    archDoor(g, 36, GROUND, 40, 62, '#ffb84d', '#ffb84d', t, 3);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(60,30,10,0.6)'; g.fillRect(40 + i * 9, GROUND - 58, 2, 58); }
    lantern(g, 108, top + 80, t, '#ffcc66');
    // climbing roses
    g.beginPath(); g.moveTo(100, GROUND); g.bezierCurveTo(118, GROUND - 50, 90, GROUND - 90, 108, GROUND - 130); stroke(g, 2.5, '#2f4a2a');
    for (let i = 0; i < 5; i++) { circle(g, 102 + rnd(i + 5) * 10, GROUND - 14 - i * 26, 4); solid(g, '#c8283a', 1.5); }
    if (dmg > 0.4) { g.beginPath(); seg(g, [[20, GROUND - 100], [32, GROUND - 120], [24, GROUND - 136]]); stroke(g, 2.5); }
    flag(g, 16, top - 20, 40, '#24407a', 'rose', '#f3f0e8', t, 2.5);
  },
  keep(g, dmg, t) {
    const x = KEEP_X;
    poly(g, [[x - 6, GROUND], [x, GROUND - 160], [x + 20, GROUND - 190], [x + 92, GROUND - 190], [x + 112, GROUND - 160], [x + 118, GROUND]]);
    g.fillStyle = hgrad(g, x, x + 118, [[0, '#3e4a44'], [1, '#25302c']]); g.fill(); stroke(g, 3);
    bricks(g, x, GROUND - 190, 118, 190, '#333', 16, 'rgba(0,0,0,0.35)');
    // green gate
    glow(g, x + 56, GROUND - 40, 70, '#5aff6a', 0.35);
    archDoor(g, x + 30, GROUND, 52, 86, '#3ad04a', null, t, 3);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(220,255,200,0.4)'; g.fillRect(x + 38 + i * 11, GROUND - 70, 2, 70); }
    // green crystals
    [[x + 8, 70, -0.2], [x + 96, 60, 0.2], [x + 50, 90, 0]].forEach(([cx, h, r]) => { g.save(); g.translate(cx, GROUND - 180); g.rotate(r); poly(g, [[-10, 0], [-6, -h], [0, -h - 14], [6, -h], [10, 0]]); g.fillStyle = vgrad(g, -h, 0, [[0, '#b0ffe0'], [1, '#2ad08a']]); g.fill(); stroke(g, 2.5); g.restore(); });
    // red thorn vines wrapping the shrine
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 10 + k * 50, GROUND); g.bezierCurveTo(x + 40 - k * 10, GROUND - 60, x - 20 + k * 40, GROUND - 120, x + 30 + k * 30, GROUND - 190); stroke(g, 5, '#6a1a24'); stroke(g, 2, '#a82a3a'); }
    // big rose on top
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; circle(g, x + 56 + Math.cos(a) * 10, GROUND - 205 + Math.sin(a) * 8, 9); solid(g, '#b8283a', 2); }
    circle(g, x + 56, GROUND - 205, 7); solid(g, '#e8384a', 2);
    banner(g, x + 2, GROUND - 150, 18, 50, '#8a2030', 'eye', '#f3e0c0', t, 2.5);
    banner(g, x + 96, GROUND - 150, 18, 50, '#8a2030', 'eye', '#f3e0c0', t, 2.5);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 70, GROUND - 160], [x + 60, GROUND - 140], [x + 72, GROUND - 120]]); stroke(g, 2.5, '#9ad0a0'); }
  },
};

// ---------- 5. Forge Abyss: smoky industrial hellscape, heavy shading, embers ----------
const ART_FORGE = {
  cannon: { base: '#3a3434', trim: '#b08a3a', barrel: '#3a3a42', hood: '#3a3434', gunner: '#d8c8b0' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#2a1416'], [0.5, '#5a2420'], [1, '#a8401e']]); g.fillRect(0, 0, W, GROUND);
    // smoke clouds
    for (let i = 0; i < 16; i++) { circle(g, rnd(i + 700) * W, 40 + rnd(i + 701) * 140, 40 + rnd(i + 702) * 50); fill(g, `rgba(30,20,22,${0.25 + rnd(i) * 0.25})`); }
    // factory skyline with smokestacks and gears
    g.fillStyle = '#2a1a1a';
    for (let i = 0; i < 9; i++) { const x = 60 + i * 110 + rnd(i) * 40, h = 120 + rnd(i + 3) * 110; g.fillRect(x, GROUND - 60 - h, 40, h); if (i % 2) { g.fillRect(x + 12, GROUND - 60 - h - 60, 14, 60); } }
    for (const [gx, gy, r] of [[230, 250, 60], [640, 230, 70], [880, 270, 46]]) { g.save(); g.translate(gx, gy); circle(g, 0, 0, r); g.lineWidth = r * 0.22; g.strokeStyle = '#2a1a1a'; g.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.fillStyle = '#2a1a1a'; g.save(); g.rotate(a); g.fillRect(r * 0.9, -r * 0.12, r * 0.3, r * 0.24); g.restore(); } for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-r, -3, r * 2, 6); g.restore(); } g.restore(); }
    arches(g, 120, 330, 6, 60, 90, '#331e1c');
    arches(g, 560, 340, 5, 64, 100, '#331e1c');
    // lavafalls
    for (const [x, w] of [[420, 14], [700, 22], [770, 12], [520, 10]]) { glow(g, x + w / 2, 330, 70, '#ff7a2f', 0.3); g.fillStyle = vgrad(g, 220, 400, [[0, '#ffd06a'], [1, '#ff5a1f']]); g.fillRect(x, 220, w, 180); }
    // iron deck with pipes and glowing grates
    g.fillStyle = vgrad(g, GROUND, H, [[0, '#4a4040'], [1, '#1e1818']]); g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = vgrad(g, GROUND - 4, GROUND + 18, [[0, '#6a5e58'], [1, '#3a3230']]); g.fillRect(0, GROUND - 4, W, 22);
    for (let x = 0; x < W; x += 48) { rect(g, x, GROUND - 4, 46, 22); stroke(g, 1.5, 'rgba(0,0,0,0.5)'); circle(g, x + 5, GROUND + 2, 1.6); fill(g, '#8a7a70'); circle(g, x + 41, GROUND + 2, 1.6); fill(g, '#8a7a70'); }
    for (const x of [80, 330, 600, 860]) { glow(g, x + 30, GROUND + 70, 60, '#ff7a2f', 0.4); rect(g, x, GROUND + 50, 60, 36, 3); fill(g, '#ff8a2f'); for (let i = 0; i < 5; i++) { g.fillStyle = '#2a1a1a'; g.fillRect(x + 4 + i * 12, GROUND + 50, 4, 36); } stroke(g, 3, '#2a1a1a'); }
    for (const [x, w] of [[0, 260], [400, 180], [700, 260]]) { g.beginPath(); g.moveTo(x, H - 20); g.lineTo(x + w, H - 20); stroke(g, 14, '#3a3030'); stroke(g, 8, '#5a4a44'); }
  },
  anim(g, t) {
    for (const [x, w] of [[420, 14], [700, 22], [770, 12], [520, 10]]) for (let k = 0; k < 3; k++) { const y = 220 + ((t * 90 + k * 60) % 180); g.fillStyle = 'rgba(255,240,180,0.6)'; g.fillRect(x + 2, y, w - 4, 4); }
    for (let i = 0; i < 4; i++) { const x = 72 + [1, 3, 5, 7][i] * 110 + 19, y = 120 - ((t * 20 + i * 40) % 120); circle(g, x, y + 100, 14 + (120 - y) * 0.2); fill(g, 'rgba(40,30,30,0.35)'); }
  },
  overlay(g, t) { // rising embers
    for (let i = 0; i < 26; i++) { const x = (rnd(i) * W + Math.sin(t + i) * 20), y = H - ((t * (30 + rnd(i + 1) * 40) + rnd(i + 2) * H) % H); const a = 0.5 + 0.5 * Math.sin(t * 5 + i); circle(g, x, y, 1.4 + rnd(i + 3)); fill(g, `rgba(255,${150 + (i % 3) * 30},60,${a})`); }
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    poly(g, [[0, GROUND], [4, top + 30], [16, top], [100, top], [110, top + 30], [116, GROUND]]);
    g.fillStyle = hgrad(g, 0, 116, [[0, '#6a6260'], [0.5, '#4a4442'], [1, '#2a2626']]); g.fill(); stroke(g, 3);
    for (let y = top + 20; y < GROUND; y += 34) { g.beginPath(); g.moveTo(6, y); g.lineTo(110, y); stroke(g, 2, 'rgba(0,0,0,0.45)'); for (let x = 12; x < 108; x += 16) { circle(g, x, y + 4, 1.6); fill(g, '#9a8a80'); } }
    // pipes
    g.beginPath(); g.moveTo(110, GROUND - 40); g.lineTo(122, GROUND - 40); g.lineTo(122, top + 60); g.lineTo(104, top + 60); stroke(g, 9, '#2a2222'); stroke(g, 5, '#7a6248');
    // gear
    g.save(); g.translate(26, GROUND - 60); g.rotate(t * 0.6); circle(g, 0, 0, 20); solid(g, '#8a6a3a', 3); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); rect(g, 18, -4, 8, 8, 1); solid(g, '#8a6a3a', 2); g.restore(); } circle(g, 0, 0, 7); solid(g, '#3a2a1a', 2); g.restore();
    banner(g, 48, top + 26, 34, 70, '#8a1e1e', 'gear', '#f0c060', t, 2.5);
    // furnace windows
    for (const [wx, wy] of [[60, GROUND - 60], [86, GROUND - 60]]) { glow(g, wx + 7, wy + 10, 30, '#ff7a2f', 0.5); rect(g, wx, wy, 16, 22, 2); solid(g, '#ff9a3a', 2.5); for (let i = 0; i < 3; i++) { g.fillStyle = '#2a1a1a'; g.fillRect(wx + 3 + i * 5, wy, 2, 22); } }
    lantern(g, 110, top + 120, t, '#ffb04a');
    if (dmg > 0.3) { circle(g, 70, top + 120, 12); fill(g, 'rgba(0,0,0,0.5)'); }
    if (dmg > 0.6) { glow(g, 30, top + 60, 20, '#ff7a2f', 0.6 + 0.3 * Math.sin(t * 9)); }
    flag(g, 18, top, 40, '#8a1e1e', 'gear', '#f0c060', t, 2.5);
  },
  keep(g, dmg, t) {
    const x = KEEP_X;
    for (let i = 0; i < 5; i++) { poly(g, [[x - 4 + i * 26, GROUND - 180], [x + 8 + i * 26, GROUND - 250 - (i % 2) * 20], [x + 20 + i * 26, GROUND - 180]]); g.fillStyle = hgrad(g, x + i * 26, x + 20 + i * 26, [[0, '#9a9090'], [1, '#4a4444']]); g.fill(); stroke(g, 2.5); }
    poly(g, [[x - 10, GROUND], [x - 2, GROUND - 180], [x + 112, GROUND - 180], [x + 120, GROUND]]);
    g.fillStyle = hgrad(g, x, x + 120, [[0, '#4a4444'], [1, '#262222']]); g.fill(); stroke(g, 3);
    bricks(g, x - 6, GROUND - 180, 124, 180, '#333', 18, 'rgba(0,0,0,0.45)');
    // lava gate
    glow(g, x + 56, GROUND - 40, 80, '#ff5a1f', 0.5);
    archDoor(g, x + 28, GROUND, 56, 96, '#ff6a1f', null, t, 3);
    for (let k = 0; k < 4; k++) { const y = GROUND - 90 + ((t * 40 + k * 22) % 90); g.fillStyle = 'rgba(255,230,140,0.55)'; g.fillRect(x + 34, y, 44, 3); }
    // spikes on the front, chains, braziers
    for (let i = 0; i < 4; i++) { poly(g, [[x - 8, GROUND - 40 - i * 36], [x - 22, GROUND - 34 - i * 36], [x - 8, GROUND - 28 - i * 36]]); solid(g, '#9a9090', 2); }
    g.beginPath(); for (let i = 0; i < 12; i++) { const yy = GROUND - 180 + i * 10; g.moveTo(x + 116, yy); g.ellipse(x + 118, yy + 4, 3, 5, 0, 0, Math.PI * 2); } stroke(g, 2, '#6a6060');
    for (const bx of [x - 26, x + 134]) { rect(g, bx - 8, GROUND - 30, 16, 30, 2); solid(g, '#3a3434', 2.5); const fl = Math.sin(t * 12 + bx) * 3; glow(g, bx, GROUND - 40, 30, '#ff7a2f', 0.5); ellipse(g, bx, GROUND - 40, 8, 14 + fl); fill(g, '#ff8a2f'); ellipse(g, bx, GROUND - 36, 4, 8 + fl / 2); fill(g, '#ffe06a'); }
    banner(g, x + 4, GROUND - 160, 20, 54, '#7a1414', 'gear', '#f0c060', t, 2.5);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[x + 80, GROUND - 170], [x + 70, GROUND - 150], [x + 84, GROUND - 130]]); stroke(g, 2.5, '#ff9a3a'); }
    flag(g, x + 60, GROUND - 250, 44, '#a81e1e', 'skull', '#f3e6c8', t, 2.5);
  },
};

// ---------- 6. Eldritch Rift: cosmic horror, the most detailed world ----------
const ART_RIFT = {
  cannon: { base: '#4a3a5a', trim: '#c9a24a', barrel: '#3a2a4a', hood: '#2a1a3a', gunner: '#d8c8ff' },
  bg(g) {
    g.fillStyle = vgrad(g, 0, GROUND, [[0, '#1a0f2e'], [0.5, '#203a44'], [1, '#2a5a5a']]); g.fillRect(0, 0, W, GROUND);
    for (let i = 0; i < 70; i++) { circle(g, rnd(i + 900) * W, rnd(i + 901) * 260, 0.6 + rnd(i + 902)); fill(g, `rgba(230,200,255,${0.2 + rnd(i) * 0.5})`); }
    // gothic ruins in layers
    ruinSkyline(g, 330, '#1e3a40', 50, 14, 60, 190);
    arches(g, 80, 360, 9, 46, 110, '#24464a', 1);
    arches(g, 520, 350, 8, 52, 120, '#24464a', 1);
    // floating rocks with dangling roots
    for (const [x, y, w] of [[300, 150, 70], [470, 110, 50], [840, 180, 60]]) { poly(g, [[x, y], [x + w, y], [x + w * 0.6, y + w * 0.5], [x + w * 0.3, y + w * 0.6]]); g.fillStyle = vgrad(g, y, y + w * 0.6, [[0, '#3a4a50'], [1, '#1a2228']]); g.fill(); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + w * (0.2 + k * 0.15), y + w * 0.4); g.lineTo(x + w * (0.2 + k * 0.15) + 2, y + w * 0.4 + 30); stroke(g, 1.5, 'rgba(60,90,90,0.8)'); } }
    ridge(g, 390, 12, 0.012, 5, '#1c3234');
    // stone walkway with glowing puddles
    g.fillStyle = vgrad(g, GROUND, H, [[0, '#2a3238'], [1, '#101418']]); g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = vgrad(g, GROUND - 4, GROUND + 26, [[0, '#4a5258'], [1, '#262c30']]); g.fillRect(0, GROUND - 4, W, 30);
    bricks(g, 0, GROUND - 4, W, 30, '#333', 15, 'rgba(0,0,0,0.45)');
    for (let i = 0; i < 9; i++) { const x = rnd(i + 950) * W, y = GROUND + 50 + rnd(i + 951) * 60; glow(g, x, y, 40, i % 2 ? '#c46bff' : '#3af0d0', 0.35); ellipse(g, x, y, 24 + rnd(i) * 20, 4); fill(g, hexA(i % 2 ? '#c46bff' : '#3af0d0', 0.5)); }
    for (let i = 0; i < 30; i++) { const x = rnd(i + 980) * W, l = 6 + rnd(i + 981) * 20; g.fillStyle = 'rgba(120,200,120,0.5)'; g.fillRect(x, GROUND + 24, 2, l); }
  },
  anim(g, t) {
    // swirling vortex with a giant eye beaming down
    const cx = 560, cy = 90;
    g.save(); g.translate(cx, cy);
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(t * 0.15 * (k % 2 ? 1 : -1) + k); g.beginPath(); for (let a = 0; a < 9; a += 0.2) g.lineTo(Math.cos(a) * a * 22, Math.sin(a) * a * 9); stroke(g, 14 - k * 2, `rgba(${120 + k * 20},60,${180 + k * 10},${0.18})`); g.restore(); }
    g.restore();
    glow(g, cx, cy, 90, '#d86bff', 0.5 + 0.1 * Math.sin(t * 2));
    g.beginPath(); g.moveTo(cx - 32, cy); g.quadraticCurveTo(cx, cy - 26, cx + 32, cy); g.quadraticCurveTo(cx, cy + 26, cx - 32, cy); fill(g, '#f3d8ff');
    ellipse(g, cx, cy, 6, 14); fill(g, '#9a2ad8'); ellipse(g, cx, cy, 2, 9); fill(g, '#1a0a2a');
    g.fillStyle = vgrad(g, cy, GROUND, [[0, 'rgba(216,107,255,0.5)'], [1, 'rgba(216,107,255,0)']]); g.fillRect(cx - 4 - Math.sin(t * 3), cy + 18, 8 + Math.sin(t * 3) * 2, GROUND - cy - 60);
  },
  overlay(g, t) {
    for (let i = 0; i < 18; i++) { const x = (rnd(i + 1000) * W + Math.sin(t * 0.5 + i) * 30), y = (rnd(i + 1001) * 420 - t * (8 + rnd(i) * 10) % 420 + 420) % 420; const a = 0.3 + 0.4 * Math.sin(t * 2 + i); circle(g, x, y, 1.6); fill(g, `rgba(216,107,255,${a})`); }
    tentacle(g, -10, H, 120, -1.3, 12, '#5a2a6a', t, 0, 2);
    tentacle(g, W + 10, H, 110, -1.9, 12, '#5a2a6a', t, 2, 2);
  },
  bastion(g, dmg, t) {
    const top = GROUND - 190;
    tentacle(g, -6, GROUND, 150, -1.2, 14, '#6a2a7a', t, 0);
    poly(g, [[4, GROUND], [10, top + 20], [20, top], [94, top], [104, top + 20], [110, GROUND]]);
    g.fillStyle = hgrad(g, 4, 110, [[0, '#d8cdb0'], [0.6, '#a89a7a'], [1, '#6a5e48']]); g.fill(); stroke(g, 3);
    for (let y = top + 18; y < GROUND; y += 22) { g.beginPath(); g.moveTo(10, y); g.lineTo(104, y); stroke(g, 1.5, 'rgba(60,40,20,0.4)'); }
    // bone spikes
    for (const [sx, sy, a] of [[4, top + 40, -2.4], [108, top + 50, -0.7], [6, top + 110, -2.6], [110, top + 120, -0.5]]) { g.save(); g.translate(sx, sy); g.rotate(a); poly(g, [[0, -5], [26, 0], [0, 5]]); solid(g, '#efe4c8', 2); g.restore(); }
    rect(g, 0, top - 6, 114, 12, 3); solid(g, '#c9b48a', 3);
    crenels(g, 0, top - 6, 114, 5, '#d8cdb0', 3);
    banner(g, 40, top + 22, 34, 70, '#5a1f7a', 'eye', '#f3d8ff', t, 2.5);
    // teal portal door
    glow(g, 57, GROUND - 34, 60, '#3af0d0', 0.45);
    archDoor(g, 38, GROUND, 38, 60, '#1fbfa8', null, t, 3);
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(57, GROUND - 26, 6 + k * 5 + Math.sin(t * 3 + k) * 2, 0, Math.PI * 2); stroke(g, 1.5, 'rgba(200,255,240,0.5)'); }
    lantern(g, 112, top + 60, t, '#3af0d0');
    lantern(g, 2, top + 70, t, '#3af0d0');
    tentacle(g, 116, GROUND, 130, -1.9, 12, '#6a2a7a', t, 1.5);
    if (dmg > 0.4) { g.beginPath(); seg(g, [[24, GROUND - 100], [36, GROUND - 120], [28, GROUND - 140]]); stroke(g, 2.5); }
    flag(g, 18, top - 20, 40, '#5a1f7a', 'eye', '#f3d8ff', t, 2.5);
  },
  keep(g, dmg, t) {
    const x = KEEP_X, cx = x + 56, cy = GROUND - 100;
    tentacle(g, x - 20, GROUND, 120, -1.1, 13, '#6a2a7a', t, 0.5);
    tentacle(g, x + 130, GROUND, 130, -2.0, 13, '#6a2a7a', t, 2.5);
    // fleshy horned body
    for (const a of [-2.3, -1.9, -1.2, -0.8]) { g.save(); g.translate(cx + Math.cos(a) * 80, cy + Math.sin(a) * 90); g.rotate(a); poly(g, [[0, -8], [40, 0], [0, 8]]); g.fillStyle = hgrad(g, 0, 40, [[0, '#d8c8a0'], [1, '#fff4dc']]); g.fill(); stroke(g, 2.5); g.restore(); }
    ellipse(g, cx, cy, 82, 100); g.fillStyle = vgrad(g, cy - 100, cy + 100, [[0, '#b89a8a'], [0.6, '#8a6a6a'], [1, '#5a4048']]); g.fill(); stroke(g, 3);
    for (let i = 0; i < 14; i++) { ellipse(g, cx + (rnd(i + 70) - 0.5) * 140, cy + (rnd(i + 71) - 0.5) * 170, 4 + rnd(i) * 6, 3 + rnd(i) * 4); fill(g, 'rgba(90,50,60,0.45)'); }
    // eyes all over, blinking at different times
    for (let i = 0; i < 9; i++) {
      const ex = cx + (rnd(i + 80) - 0.5) * 130, ey = cy - 90 + rnd(i + 81) * 70, r = 6 + rnd(i + 82) * 6;
      const open = Math.sin(t * 0.8 + i * 1.7) > -0.9 ? 1 : 0.15;
      glow(g, ex, ey, r * 2.4, '#d86bff', 0.35);
      ellipse(g, ex, ey, r, r * open); solid(g, '#f3d8ff', 2);
      if (open > 0.5) { circle(g, ex + Math.sin(t + i) * r * 0.3, ey, r * 0.45); fill(g, '#9a2ad8'); }
    }
    // gaping fanged maw with a purple portal inside
    const mo = 0.9 + 0.1 * Math.sin(t * 1.5);
    ellipse(g, cx, GROUND - 46, 48, 50 * mo); g.fillStyle = vgrad(g, GROUND - 96, GROUND, [[0, '#ff6bf0'], [0.5, '#9a2ad8'], [1, '#3a0a5a']]); g.fill(); stroke(g, 3);
    glow(g, cx, GROUND - 46, 70, '#ff6bf0', 0.35);
    for (let i = 0; i < 7; i++) { const tx = cx - 42 + i * 14; poly(g, [[tx - 6, GROUND - 92 * mo + 2], [tx, GROUND - 70], [tx + 6, GROUND - 92 * mo + 2]]); solid(g, '#fff4dc', 1.5); poly(g, [[tx - 5, GROUND - 4], [tx, GROUND - 24], [tx + 5, GROUND - 4]]); solid(g, '#fff4dc', 1.5); }
    if (dmg > 0.4) { g.beginPath(); seg(g, [[cx + 40, cy - 60], [cx + 30, cy - 40], [cx + 44, cy - 20]]); stroke(g, 2.5, '#ffb0e0'); }
    flag(g, cx - 4, cy - 100, 40, '#5a1f7a', 'eye', '#f3d8ff', t, 2.5);
  },
};

const WORLD_ART = [ART_GREENVALE, ART_NEON, ART_BLOSSOM, ART_MARSH, ART_FORGE, ART_RIFT];
