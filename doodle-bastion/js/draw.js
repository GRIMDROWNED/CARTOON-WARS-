// All art is drawn in code (no image files): a storybook meadow, the stone
// Sunhold Bastion, the goblin Gloomfort, chunky chibi heroes and goblin foes.

const Draw = {};

// ---------- helpers ----------
const INK = '#2b2233';
const CHAR_SCALE = 1.25; // battlefield size of heroes and goblins
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g2 = (n >> 8) & 255, b = n & 255;
  if (amt > 0) { r += (255 - r) * amt; g2 += (255 - g2) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g2 *= 1 + amt; b *= 1 + amt; }
  return `rgb(${r | 0},${g2 | 0},${b | 0})`;
}
function line(g, w = 2.5, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }
function ell(g, x, y, rx, ry, fill, stroke = true, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) g.stroke();
}
function rrect(g, x, y, w, h, r, fill, stroke = true) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) g.stroke();
}
function poly(g, pts, fill, stroke = true) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) g.stroke();
}
function vgrad(g, y0, y1, c0, c1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; }

// ---------- background (static layers cached) ----------
let bgCache = null;
function buildBackground() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = vgrad(g, 0, GROUND, '#6fb7ff', '#ffe1b3'); g.fillRect(0, 0, W, GROUND);
  // distant mountains
  g.fillStyle = '#a9b8e8';
  poly(g, [[0, 330], [90, 230], [170, 300], [290, 200], [400, 310], [520, 215], [640, 300], [760, 190], [880, 290], [960, 240], [960, 400], [0, 400]], '#a9b8e8', false);
  g.fillStyle = '#ffffff';
  [[290, 200], [520, 215], [760, 190]].forEach(([x, y]) => poly(g, [[x, y], [x - 22, y + 24], [x - 8, y + 18], [x + 4, y + 28], [x + 20, y + 20]], 'rgba(255,255,255,0.85)', false));
  // rolling hills (two layers)
  const hill = (base, amp, f, col) => {
    g.beginPath(); g.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 10) g.lineTo(x, base - Math.sin(x * f) * amp - Math.sin(x * f * 2.3 + 1) * amp * 0.4);
    g.lineTo(W, GROUND); g.closePath(); g.fillStyle = col; g.fill();
  };
  hill(360, 22, 0.009, '#8fcf7a');
  // trees on back hill
  for (let i = 0; i < 16; i++) {
    const x = 20 + i * 61 + (i * 37 % 23), y = 362 - Math.sin(x * 0.009) * 22 - Math.sin(x * 0.0207 + 1) * 9;
    g.fillStyle = '#6b4a2b'; g.fillRect(x - 2, y - 8, 4, 12);
    g.fillStyle = i % 3 ? '#4fa35a' : '#5cb867';
    g.beginPath(); g.arc(x, y - 16, 11, 0, Math.PI * 2); g.arc(x - 7, y - 10, 8, 0, Math.PI * 2); g.arc(x + 7, y - 10, 8, 0, Math.PI * 2); g.fill();
  }
  hill(398, 14, 0.013, '#74bd5e');
  // ground and lane
  g.fillStyle = vgrad(g, GROUND, H, '#6db552', '#4e9440'); g.fillRect(0, GROUND - 6, W, H - GROUND + 6);
  g.fillStyle = vgrad(g, GROUND - 4, GROUND + 30, '#d8b27a', '#b98d55');
  g.beginPath(); g.moveTo(0, GROUND - 4);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, GROUND - 4 + Math.sin(x * 0.05) * 1.5);
  for (let x = W; x >= 0; x -= 20) g.lineTo(x, GROUND + 26 + Math.sin(x * 0.07) * 2);
  g.fill();
  // pebbles on path
  for (let i = 0; i < 40; i++) {
    const x = (i * 97) % W, y = GROUND + 4 + (i * 13) % 20;
    g.fillStyle = 'rgba(120,85,45,0.45)'; g.beginPath(); g.ellipse(x, y, 3 + i % 3, 1.6, 0, 0, Math.PI * 2); g.fill();
  }
  // grass tufts + flowers
  for (let i = 0; i < 70; i++) {
    const x = (i * 53) % W + (i % 7), y = GROUND + 36 + (i * 29) % (H - GROUND - 42);
    g.strokeStyle = '#3d7d33'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y - 7); g.moveTo(x, y); g.lineTo(x + 1, y - 9); g.moveTo(x, y); g.lineTo(x + 4, y - 6); g.stroke();
    if (i % 5 === 0) { g.fillStyle = ['#ffd84d', '#ff8fb1', '#ffffff'][i % 3]; g.beginPath(); g.arc(x + 6, y - 4, 2.6, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

Draw.background = (g, t) => {
  if (!bgCache) bgCache = buildBackground();
  g.drawImage(bgCache, 0, 0);
  // sun with glow
  const sg = g.createRadialGradient(470, 80, 10, 470, 80, 90);
  sg.addColorStop(0, 'rgba(255,240,170,0.9)'); sg.addColorStop(1, 'rgba(255,240,170,0)');
  g.fillStyle = sg; g.fillRect(380, 0, 180, 180);
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(470, 80, 26, 0, Math.PI * 2); g.fill();
  // drifting puffy clouds
  [[120, 80, 1], [620, 50, 0.8], [340, 140, 0.6], [860, 120, 0.7]].forEach(([cx, cy, s], i) => {
    const x = (cx + t * (5 + i * 2)) % (W + 200) - 100;
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.arc(x, cy, 18 * s, 0, Math.PI * 2); g.arc(x + 22 * s, cy - 10 * s, 22 * s, 0, Math.PI * 2);
    g.arc(x + 46 * s, cy, 17 * s, 0, Math.PI * 2); g.rect(x, cy, 46 * s, 14 * s);
    g.fill();
  });
};

// ---------- player castle: Sunhold Bastion ----------
function bricks(g, x, y, w, h, base) {
  g.fillStyle = vgrad(g, y, y + h, shade(base, 0.12), shade(base, -0.12)); g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(43,34,51,0.25)'; g.lineWidth = 1.5;
  for (let r = 0, yy = y + 14; yy < y + h; yy += 14, r++) {
    g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke();
    for (let xx = x + (r % 2 ? 10 : 22); xx < x + w; xx += 24) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 14); g.stroke(); }
  }
}

Draw.bastion = (g, hp, maxHp, aim, power, reloadFrac, t = 0) => {
  const dmg = 1 - hp / maxHp;
  const top = GROUND - 190;
  // tower body
  line(g, 3);
  bricks(g, 6, top, 100, 190, '#c9c2b8');
  g.strokeRect(6, top, 100, 190);
  // crenellations
  for (let i = 0; i < 5; i++) { line(g, 3); rrect(g, 2 + i * 22, top - 16, 18, 18, 2, '#d7d1c8'); }
  rrect(g, 0, top - 2, 112, 10, 3, '#b3aca1');
  // gate
  g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(34, GROUND); g.lineTo(34, GROUND - 46); g.arc(56, GROUND - 46, 22, Math.PI, 0); g.lineTo(78, GROUND); g.closePath(); g.fill(); g.stroke();
  line(g, 2, 'rgba(0,0,0,0.35)'); for (let x = 42; x < 78; x += 9) { g.beginPath(); g.moveTo(x, GROUND - 62); g.lineTo(x, GROUND); g.stroke(); }
  g.fillStyle = '#e2b33d'; g.beginPath(); g.arc(70, GROUND - 26, 2.5, 0, Math.PI * 2); g.fill();
  // window with warm light
  line(g, 3); g.fillStyle = '#ffd36b'; g.beginPath(); g.moveTo(48, top + 70); g.arc(56, top + 62, 8, Math.PI, 0); g.lineTo(64, top + 82); g.lineTo(48, top + 82); g.closePath(); g.fill(); g.stroke();
  // banner
  const wave = Math.sin(t * 3) * 3;
  line(g, 2.5); rrect(g, 84, top + 18, 20, 4, 1, '#8a5a2b');
  poly(g, [[86, top + 22], [102, top + 22], [102 + wave * 0.3, top + 62], [94, top + 54 + wave], [86 + wave * 0.3, top + 62]], '#2f6fd6');
  g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(94, top + 36, 5, 0, Math.PI * 2); g.fill();
  // damage cracks + rubble
  line(g, 2.5);
  if (dmg > 0.3) { g.beginPath(); g.moveTo(20, GROUND - 90); g.lineTo(30, GROUND - 110); g.lineTo(24, GROUND - 128); g.stroke(); }
  if (dmg > 0.6) { g.beginPath(); g.moveTo(92, top + 100); g.lineTo(80, top + 118); g.lineTo(90, top + 136); g.stroke(); ell(g, 112, GROUND - 3, 7, 4, '#b3aca1'); }
  // flag pole
  line(g, 3); g.beginPath(); g.moveTo(16, top - 16); g.lineTo(16, top - 62); g.stroke();
  poly(g, [[16, top - 62], [44 + wave, top - 54], [16, top - 44]], '#ffd84d');

  // ballista on the roof
  g.save(); g.translate(BALLISTA.x, BALLISTA.y);
  line(g, 3);
  poly(g, [[-18, 18], [-4, -2], [4, -2], [18, 18]], '#8a5a2b');
  ell(g, 0, 0, 6, 6, '#6b6b78');
  g.rotate(aim);
  rrect(g, -14, -5, 54, 10, 3, '#a8703a');
  line(g, 1.5, 'rgba(0,0,0,0.3)'); g.beginPath(); g.moveTo(-10, 0); g.lineTo(36, 0); g.stroke();
  const pull = power * 12;
  line(g, 5, '#5a3a1a'); g.beginPath(); g.moveTo(32, -22); g.quadraticCurveTo(44, 0, 32, 22); g.stroke();
  line(g, 2.5); g.beginPath(); g.moveTo(32, -22); g.quadraticCurveTo(44, 0, 32, 22); g.stroke();
  g.fillStyle = '#9aa0ad'; ell(g, 32, -22, 3, 3, '#9aa0ad'); ell(g, 32, 22, 3, 3, '#9aa0ad');
  line(g, 1.5, '#f3ead6'); g.beginPath(); g.moveTo(32, -22); g.lineTo(16 - pull, 0); g.lineTo(32, 22); g.stroke();
  if (reloadFrac >= 1) {
    line(g, 3, '#6b4a2b'); g.beginPath(); g.moveTo(14 - pull, 0); g.lineTo(50 - pull, 0); g.stroke();
    line(g, 2); poly(g, [[50 - pull, -5], [60 - pull, 0], [50 - pull, 5]], '#cfd6e2');
  }
  g.restore();
  if (reloadFrac < 1) {
    line(g, 2); rrect(g, BALLISTA.x - 24, BALLISTA.y - 40, 48, 8, 3, '#2b2233');
    g.fillStyle = '#7fd0ff'; g.fillRect(BALLISTA.x - 22, BALLISTA.y - 38, 44 * reloadFrac, 4);
  }
};

// ---------- enemy castle: the Gloomfort (goblin stronghold) ----------
Draw.keep = (g, hp, maxHp, t) => {
  const x = KEEP_X, dmg = 1 - hp / maxHp;
  line(g, 3);
  // back tower
  g.fillStyle = vgrad(g, GROUND - 240, GROUND, '#5b4a6e', '#3a2d4a');
  poly(g, [[x + 30, GROUND], [x + 36, GROUND - 210], [x + 84, GROUND - 210], [x + 90, GROUND]], null); g.fill(); g.stroke();
  poly(g, [[x + 26, GROUND - 206], [x + 60, GROUND - 262], [x + 94, GROUND - 206]], '#7c3b5e');
  // glowing eye window
  const pulse = 0.6 + Math.sin(t * 3) * 0.4;
  g.fillStyle = `rgba(150,255,120,${0.25 * pulse})`; g.beginPath(); g.arc(x + 60, GROUND - 180, 20, 0, Math.PI * 2); g.fill();
  ell(g, x + 60, GROUND - 180, 11, 7, '#b6ff7a');
  g.fillStyle = INK; g.beginPath(); g.ellipse(x + 58, GROUND - 180, 2.5, 6, 0, 0, Math.PI * 2); g.fill();
  // palisade of spiked logs
  for (let i = 0; i < 7; i++) {
    const lx = x - 4 + i * 17, h = 120 + (i * 23 % 30);
    g.fillStyle = vgrad(g, GROUND - h, GROUND, '#8b5e3c', '#5e3d24');
    poly(g, [[lx, GROUND], [lx, GROUND - h], [lx + 8, GROUND - h - 14], [lx + 16, GROUND - h], [lx + 16, GROUND]], null); g.fill(); g.stroke();
    line(g, 1.5, 'rgba(0,0,0,0.3)'); g.beginPath(); g.moveTo(lx + 5, GROUND - h + 10); g.lineTo(lx + 5, GROUND - 10); g.stroke(); line(g, 3);
  }
  // iron bands
  rrect(g, x - 6, GROUND - 100, 124, 8, 2, '#4a4a55'); rrect(g, x - 6, GROUND - 40, 124, 8, 2, '#4a4a55');
  // gate
  g.fillStyle = '#1c1424'; g.beginPath(); g.moveTo(x + 36, GROUND); g.lineTo(x + 36, GROUND - 40); g.arc(x + 56, GROUND - 40, 20, Math.PI, 0); g.lineTo(x + 76, GROUND); g.closePath(); g.fill(); g.stroke();
  // jagged teeth on gate
  g.fillStyle = '#e8e0c8'; for (let i = 0; i < 4; i++) poly(g, [[x + 40 + i * 9, GROUND - 46], [x + 44 + i * 9, GROUND - 36], [x + 48 + i * 9, GROUND - 46]], '#e8e0c8');
  // tattered banners
  const wv = Math.sin(t * 2.5) * 3;
  [[x + 2, '#6fbf3a'], [x + 100, '#7c3b5e']].forEach(([bx, c]) => {
    line(g, 2.5); g.beginPath(); g.moveTo(bx, GROUND - 130); g.lineTo(bx, GROUND - 175); g.stroke();
    poly(g, [[bx, GROUND - 175], [bx + 18 + wv, GROUND - 170], [bx + 14, GROUND - 160], [bx + 18 + wv, GROUND - 150], [bx, GROUND - 150]], c);
  });
  // torches
  [[x - 10, GROUND - 70], [x + 120, GROUND - 70]].forEach(([tx, ty], i) => {
    line(g, 2.5); rrect(g, tx - 3, ty, 6, 16, 1, '#6b4a2b');
    const fl = Math.sin(t * 12 + i) * 2;
    g.fillStyle = '#ff9d2e'; g.beginPath(); g.ellipse(tx, ty - 6, 6, 10 + fl, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe36b'; g.beginPath(); g.ellipse(tx, ty - 3, 3, 5 + fl * 0.5, 0, 0, Math.PI * 2); g.fill();
  });
  line(g, 2.5);
  if (dmg > 0.4) { g.beginPath(); g.moveTo(x + 14, GROUND - 70); g.lineTo(x + 26, GROUND - 86); g.lineTo(x + 18, GROUND - 100); g.stroke(); }
  if (dmg > 0.7) { g.beginPath(); g.moveTo(x + 86, GROUND - 120); g.lineTo(x + 96, GROUND - 136); g.stroke(); ell(g, x - 10, GROUND - 3, 8, 4, '#5e3d24'); }
};

// ---------- characters ----------
// Shared chibi body. o = { skin, tunic, flash, ... }. Drawn facing right, feet at (0,0).
function eye(g, x, y, r, iris, angry, flash) {
  ell(g, x, y, r, r * 1.15, flash ? '#fff' : '#ffffff', true);
  g.fillStyle = flash ? '#fff' : iris; g.beginPath(); g.arc(x + r * 0.3, y + r * 0.1, r * 0.55, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * 0.45, y - r * 0.2, r * 0.2, 0, Math.PI * 2); g.fill();
  if (angry) { line(g, 2.5); g.beginPath(); g.moveTo(x - r, y - r * 1.4); g.lineTo(x + r * 1.1, y - r * 0.8); g.stroke(); }
}

function legs(g, phase, boot, spread = 5, len = 9) {
  const st = Math.sin(phase) * 4;
  line(g, 2.5);
  rrect(g, -spread - 3 + st, -len, 7, len, 3, boot);
  rrect(g, spread - 3 - st, -len, 7, len, 3, boot);
}

Draw.hero = (g, x, y, ty, phase, atk, flash, scale = CHAR_SCALE) => {
  const s = scale * (ty.big || 1);
  const F = c => (flash > 0 ? '#ffffff' : c);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2); g.fill();
  if (ty.weapon === 'golem') { golem(g, phase, atk, F); g.restore(); return; }
  const bob = Math.abs(Math.cos(phase)) * 1.5;
  const swing = Math.sin(atk * Math.PI);
  legs(g, phase, F('#5a3a22'));
  g.translate(0, -bob);
  // back arm / shield
  if (ty.weapon === 'sword') {
    line(g, 2.5); ell(g, -7, -17, 7, 9, F('#c9ced8'));
    ell(g, -7, -17, 3, 4, F(ty.color));
  }
  // body
  line(g, 2.5);
  rrect(g, -8, -24, 16, 16, 6, F(ty.color));
  rrect(g, -8, -14, 16, 3, 1, F('#6b4a2b'), false);
  g.fillStyle = F('#e2b33d'); g.fillRect(-2, -14.5, 4, 4);
  // head
  ell(g, 1, -34, 11, 10, F('#f4c9a0'));
  eye(g, 6, -35, 3, '#2b2233', false, flash > 0);
  g.fillStyle = F('#ff9b9b'); g.globalAlpha = 0.5; g.beginPath(); g.arc(3, -29, 2.5, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  // headgear
  line(g, 2.5);
  if (ty.weapon === 'sword') {
    g.beginPath(); g.arc(1, -35, 11.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fillStyle = F('#b9c0cc'); g.fill(); g.stroke();
    rrect(g, -1, -50, 4, 6, 1, F('#d64545'));
  } else if (ty.weapon === 'pike') {
    g.beginPath(); g.ellipse(0, -40, 12, 5, -0.15, Math.PI, 0); g.closePath(); g.fillStyle = F('#3f8f4f'); g.fill(); g.stroke();
    line(g, 2); g.beginPath(); g.moveTo(-6, -43); g.quadraticCurveTo(-14, -56, -2, -54); g.stroke();
  } else if (ty.weapon === 'bow') {
    g.beginPath(); g.moveTo(-11, -30); g.quadraticCurveTo(-10, -48, 4, -46); g.quadraticCurveTo(12, -44, 11, -38);
    g.lineTo(2, -40); g.quadraticCurveTo(-6, -38, -6, -28); g.closePath(); g.fillStyle = F('#c4642b'); g.fill(); g.stroke();
  }
  // front arm + weapon
  g.save(); g.translate(3, -19);
  if (ty.weapon === 'sword') {
    g.rotate(-0.9 + swing * 1.8);
    line(g, 2.5); ell(g, 6, 0, 3.5, 3.5, F('#f4c9a0'));
    rrect(g, 8, -2, 4, 4, 1, F('#6b4a2b'));
    rrect(g, 10, -5, 3, 10, 1, F('#e2b33d'));
    poly(g, [[13, -2.5], [32, -2], [36, 0], [32, 2], [13, 2.5]], F('#e4e8f0'));
  } else if (ty.weapon === 'pike') {
    g.translate(swing * 12, 0); g.rotate(-0.15);
    line(g, 3, '#2b2233'); g.beginPath(); g.moveTo(-14, 0); g.lineTo(34, 0); g.stroke();
    line(g, 2, F('#a8703a')); g.beginPath(); g.moveTo(-13, 0); g.lineTo(33, 0); g.stroke();
    line(g, 2.5); poly(g, [[33, -4], [46, 0], [33, 4]], F('#d7dde8'));
    ell(g, 4, 0, 3.5, 3.5, F('#f4c9a0'));
  } else if (ty.weapon === 'bow') {
    line(g, 3); g.beginPath(); g.arc(4, 0, 14, -1.25, 1.25); g.stroke();
    line(g, 2, F('#a8703a')); g.beginPath(); g.arc(4, 0, 14, -1.25, 1.25); g.stroke();
    const pull = swing * 8;
    line(g, 1, '#f3ead6'); g.beginPath(); g.moveTo(8, -13.3); g.lineTo(-pull, 0); g.lineTo(8, 13.3); g.stroke();
    if (atk > 0.05) { line(g, 2, '#6b4a2b'); g.beginPath(); g.moveTo(-pull, 0); g.lineTo(20 - pull, 0); g.stroke(); }
    line(g, 2.5); ell(g, 14, 0, 3.5, 3.5, F('#f4c9a0'));
  }
  g.restore();
  g.restore();
};

function golem(g, phase, atk, F) {
  const bob = Math.abs(Math.cos(phase)) * 1.2, swing = Math.sin(atk * Math.PI);
  const st = Math.sin(phase) * 3;
  line(g, 2.5);
  // stubby rock legs
  rrect(g, -11 + st, -11, 10, 11, 3, F('#7d8796')); rrect(g, 2 - st, -11, 10, 11, 3, F('#7d8796'));
  g.translate(0, -bob);
  // back arm boulder
  rrect(g, -17, -34, 10, 18, 4, F('#808a9a'));
  // blocky torso
  g.fillStyle = vgrad(g, -42, -10, F('#b4bdca'), F('#848e9e'));
  poly(g, [[-12, -10], [-14, -36], [-6, -44], [10, -44], [15, -34], [12, -10]], null); g.fill(); g.stroke();
  // cracks, moss and glowing rune
  line(g, 1.5, 'rgba(43,34,51,0.45)'); g.beginPath(); g.moveTo(-10, -20); g.lineTo(-5, -24); g.lineTo(-7, -30); g.stroke();
  g.fillStyle = F('#6fbf5a'); g.beginPath(); g.ellipse(-2, -43, 10, 3, 0.1, 0, Math.PI * 2); g.fill();
  line(g, 2.5, F('#6fd7ff')); g.beginPath(); g.moveTo(2, -30); g.lineTo(6, -24); g.lineTo(2, -18); g.stroke();
  // glowing eyes in the brow
  g.fillStyle = F('#6fd7ff'); g.fillRect(2, -39, 4, 3); g.fillRect(8, -39, 4, 3);
  // front arm with a big fist
  line(g, 2.5);
  g.save(); g.translate(8, -30); g.rotate(0.3 - swing * 1.6);
  rrect(g, -3, -4, 14, 8, 3, F('#8e98a8'));
  rrect(g, 9, -7, 12, 14, 4, F('#a2acbb'));
  g.restore();
}

// Goblin-kind foes: drawn facing left.
Draw.foe = (g, x, y, ty, phase, atk, flash, t) => {
  const s = (ty.size || 1) * CHAR_SCALE;
  const F = c => (flash > 0 ? '#ffffff' : c);
  g.save(); g.translate(x, y); g.scale(-s, s);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2); g.fill();
  const bob = Math.abs(Math.cos(phase)) * 1.5, swing = Math.sin(atk * Math.PI);
  const look = ty.look;
  legs(g, phase, F('#3d2b22'), 5, 8);
  g.translate(0, -bob);
  line(g, 2.5);
  // body
  if (look === 'shaman') {
    poly(g, [[-10, -6], [-6, -26], [6, -26], [11, -6]], F(ty.color));
  } else if (look === 'king') {
    poly(g, [[-14, -6], [-12, -30], [-4, -10]], F('#8a1f3d')); // cape
    rrect(g, -9, -27, 18, 20, 7, F(ty.color));
  } else {
    rrect(g, -8, -24, 16, 17, 6, F(ty.color));
    if (look === 'brute' || look === 'troll') { line(g, 1.5, 'rgba(0,0,0,0.35)'); g.beginPath(); g.moveTo(-6, -18); g.lineTo(6, -12); g.stroke(); line(g, 2.5); }
  }
  // head
  const skin = F(ty.skin);
  // ears
  poly(g, [[-6, -38], [-20, -44], [-8, -31]], skin);
  poly(g, [[7, -39], [14, -50], [10, -33]], skin);
  ell(g, 1, -34, 11, 10, skin);
  eye(g, 5, -36, 3.2, '#d6272f', true, flash > 0);
  if (look !== 'shaman') eye(g, -3, -36, 2.6, '#d6272f', false, flash > 0);
  // grin with tooth
  line(g, 2); g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(5, -25, 10, -29); g.stroke();
  g.fillStyle = '#fff6dc'; poly(g, [[5, -27], [7, -23], [8, -27.5]], '#fff6dc', false);
  if (look === 'troll' || look === 'king') { line(g, 2); poly(g, [[0, -28], [-1, -21], [3, -27]], '#fff6dc'); poly(g, [[9, -29], [10, -22], [12, -29]], '#fff6dc'); }
  line(g, 2.5);
  // headgear
  if (look === 'brute') { g.beginPath(); g.arc(1, -36, 11.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fillStyle = F('#6b6b78'); g.fill(); g.stroke(); poly(g, [[-4, -46], [-2, -54], [2, -46]], F('#e8e0c8')); }
  if (look === 'shaman') { poly(g, [[-12, -38], [2, -62], [14, -38]], F(ty.color)); g.fillStyle = F('#b6ff7a'); g.beginPath(); g.arc(3, -46, 2.5, 0, Math.PI * 2); g.fill(); }
  if (look === 'king') { poly(g, [[-9, -42], [-7, -54], [-2, -46], [2, -56], [6, -46], [10, -54], [11, -42]], F('#f2c230')); }
  // weapon arm
  g.save(); g.translate(4, -18);
  if (look === 'shaman') {
    g.rotate(-0.2 - swing * 0.6);
    line(g, 3, '#2b2233'); g.beginPath(); g.moveTo(6, 10); g.lineTo(10, -26); g.stroke();
    line(g, 2, F('#6b4a2b')); g.beginPath(); g.moveTo(6, 10); g.lineTo(10, -26); g.stroke();
    g.fillStyle = `rgba(180,255,120,${0.35 + 0.3 * Math.sin(t * 6)})`; g.beginPath(); g.arc(10, -29, 8, 0, Math.PI * 2); g.fill();
    line(g, 2); ell(g, 10, -29, 4, 4, F('#b6ff7a'));
    ell(g, 6, 0, 3.5, 3.5, skin);
  } else {
    g.rotate(-1.3 + swing * 2.0);
    line(g, 2.5); ell(g, 5, 0, 3.5, 3.5, skin);
    if (look === 'gobbo') { poly(g, [[8, -2], [22, -3], [26, 0], [22, 3], [8, 2]], F('#b8bcc6')); rrect(g, 6, -3, 4, 6, 1, F('#6b4a2b')); }
    else { // club
      rrect(g, 6, -2, 10, 4, 1, F('#6b4a2b'));
      ell(g, 22, 0, 9, 5.5, F('#8b5e3c'));
      g.fillStyle = F('#b8bcc6'); [[18, -5], [24, -5], [26, 4]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 1.8, 0, Math.PI * 2); g.fill(); });
    }
  }
  g.restore();
  g.restore();
};

// Projectiles
Draw.arrow = (g, s) => {
  g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx));
  line(g, 2, '#6b4a2b'); g.beginPath(); g.moveTo(-10, 0); g.lineTo(8, 0); g.stroke();
  g.fillStyle = '#cfd6e2'; g.beginPath(); g.moveTo(8, -3); g.lineTo(13, 0); g.lineTo(8, 3); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-14, -3); g.lineTo(-7, 0); g.lineTo(-14, 3); g.fill();
  g.restore();
};
Draw.bolt = (g, s) => {
  g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx));
  line(g, 4); g.beginPath(); g.moveTo(-18, 0); g.lineTo(10, 0); g.stroke();
  line(g, 2.5, '#a8703a'); g.beginPath(); g.moveTo(-18, 0); g.lineTo(10, 0); g.stroke();
  line(g, 2); poly(g, [[9, -5], [18, 0], [9, 5]], '#cfd6e2');
  poly(g, [[-18, 0], [-23, -5], [-13, 0], [-23, 5]], '#2f6fd6');
  g.restore();
};
Draw.gloomfire = (g, s, t) => {
  g.fillStyle = 'rgba(160,255,100,0.35)'; g.beginPath(); g.arc(s.x, s.y, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b6ff7a'; g.beginPath(); g.arc(s.x, s.y, 4.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(s.x - 1, s.y - 1, 1.6, 0, Math.PI * 2); g.fill();
};

Draw.hpBar = (g, x, y, w, frac, color) => {
  g.fillStyle = 'rgba(43,34,51,0.7)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  g.fillStyle = color; g.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
};

Draw.bigBar = (g, x, y, w, frac, color, label) => {
  line(g, 2.5);
  rrect(g, x, y, w, 18, 6, '#2b2233');
  g.save(); g.beginPath(); g.roundRect ? g.roundRect(x + 2, y + 2, w - 4, 14, 4) : g.rect(x + 2, y + 2, w - 4, 14); g.clip();
  g.fillStyle = color; g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, frac), 14);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, frac), 5);
  g.restore();
  g.fillStyle = '#ffffff'; g.font = 'bold 12px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + 13);
};
