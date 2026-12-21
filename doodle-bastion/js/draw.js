// All art is drawn in code: a notebook-paper battlefield, stick-figure Scribble Squad
// and blobby Smudge Horde. No image files.

const Draw = {};

Draw.background = (g, t) => {
  // sky: warm paper
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#fdf3d6'); sky.addColorStop(1, '#f6e6bd');
  g.fillStyle = sky; g.fillRect(0, 0, W, GROUND);
  // notebook ruled lines
  g.strokeStyle = 'rgba(80,120,200,0.13)'; g.lineWidth = 1;
  for (let y = 30; y < GROUND; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = 'rgba(220,80,80,0.18)';
  g.beginPath(); g.moveTo(36, 0); g.lineTo(36, GROUND); g.stroke();
  // doodled sun
  g.save(); g.translate(480, 70); g.rotate(t * 0.1);
  g.strokeStyle = '#e8a33b'; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); g.stroke();
  }
  g.restore();
  // scribbly clouds
  g.strokeStyle = 'rgba(60,60,90,0.35)'; g.lineWidth = 2;
  [[200, 90], [700, 60], [380, 150]].forEach(([cx, cy], i) => {
    const x = (cx + t * (6 + i * 3)) % (W + 160) - 80;
    g.beginPath();
    g.arc(x, cy, 16, Math.PI, 0); g.arc(x + 24, cy - 6, 20, Math.PI, 0); g.arc(x + 50, cy, 15, Math.PI, 0);
    g.lineTo(x - 16, cy); g.stroke();
  });
  // far hills
  g.fillStyle = '#e9d7a7';
  g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, GROUND - 40 - Math.sin(x * 0.012) * 26 - Math.sin(x * 0.031) * 10);
  g.lineTo(W, GROUND); g.fill();
  // ground
  g.fillStyle = '#c9e29a'; g.fillRect(0, GROUND, W, H - GROUND);
  g.strokeStyle = '#2a2433'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, GROUND + Math.sin(x * 0.7) * 1.2);
  g.stroke();
  g.strokeStyle = 'rgba(60,110,40,0.5)'; g.lineWidth = 1.5;
  for (let x = 8; x < W; x += 23) {
    const y = GROUND + 18 + (x * 7 % 40);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y - 7); g.moveTo(x, y); g.lineTo(x + 3, y - 8); g.stroke();
  }
};

function outline(g, w = 3) { g.strokeStyle = '#2a2433'; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }

// Player castle: a stacked-book tower with a ballista on top.
Draw.bastion = (g, hp, maxHp, aim, power, reloadFrac) => {
  const dmg = 1 - hp / maxHp;
  const books = [['#d95c4f', 98], ['#4f8fd9', 92], ['#e2b33d', 100], ['#5fae6b', 90], ['#9a6fd1', 96], ['#d95c4f', 88]];
  let y = GROUND;
  books.forEach(([c, w], i) => {
    const h = 34;
    const x = 10 + (i % 2 ? 6 : 0);
    g.fillStyle = c; outline(g);
    g.beginPath(); g.rect(x, y - h, w, h); g.fill(); g.stroke();
    g.fillStyle = '#fff7e0'; g.fillRect(x + w - 10, y - h + 4, 6, h - 8);
    g.beginPath(); g.moveTo(x + 8, y - h / 2); g.lineTo(x + w - 18, y - h / 2); g.stroke();
    y -= h;
  });
  // cracks
  if (dmg > 0.3) { outline(g, 2); g.beginPath(); g.moveTo(40, GROUND - 60); g.lineTo(52, GROUND - 80); g.lineTo(46, GROUND - 96); g.stroke(); }
  if (dmg > 0.6) { g.beginPath(); g.moveTo(80, GROUND - 150); g.lineTo(70, GROUND - 170); g.lineTo(84, GROUND - 186); g.stroke(); }
  // flag
  outline(g, 2); g.beginPath(); g.moveTo(22, y); g.lineTo(22, y - 40); g.stroke();
  g.fillStyle = '#3b5fd0'; g.beginPath(); g.moveTo(22, y - 40); g.lineTo(46, y - 33); g.lineTo(22, y - 26); g.fill(); g.stroke();
  // ballista
  g.save(); g.translate(BALLISTA.x, BALLISTA.y);
  g.fillStyle = '#8a5a2b'; outline(g);
  g.beginPath(); g.moveTo(-14, 14); g.lineTo(0, -2); g.lineTo(14, 14); g.closePath(); g.fill(); g.stroke();
  g.rotate(aim);
  g.fillStyle = '#b07a3e'; g.beginPath(); g.rect(-10, -5, 46, 10); g.fill(); g.stroke();
  // bow arms
  const pull = power * 10;
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(30, -18); g.quadraticCurveTo(38, 0, 30, 18); g.stroke();
  g.strokeStyle = '#2a2433'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(30, -18); g.lineTo(18 - pull, 0); g.lineTo(30, 18); g.stroke();
  if (reloadFrac >= 1) { g.fillStyle = '#2a2433'; g.fillRect(14 - pull, -1.5, 34, 3); }
  g.restore();
  // reload bar
  if (reloadFrac < 1) {
    g.fillStyle = '#fff7e0'; outline(g, 2); g.fillRect(BALLISTA.x - 22, BALLISTA.y - 34, 44, 6); g.strokeRect(BALLISTA.x - 22, BALLISTA.y - 34, 44, 6);
    g.fillStyle = '#3b5fd0'; g.fillRect(BALLISTA.x - 22, BALLISTA.y - 34, 44 * reloadFrac, 6);
  }
};

// Enemy castle: a lopsided ink-bottle fortress.
Draw.keep = (g, hp, maxHp, t) => {
  const x = KEEP_X, dmg = 1 - hp / maxHp;
  g.save();
  g.fillStyle = '#3d2c5c'; outline(g);
  g.beginPath();
  g.moveTo(x, GROUND); g.lineTo(x + 6, GROUND - 170); g.lineTo(x + 30, GROUND - 190); g.lineTo(x + 30, GROUND - 230);
  g.lineTo(x + 80, GROUND - 230); g.lineTo(x + 80, GROUND - 190); g.lineTo(x + 104, GROUND - 170); g.lineTo(x + 110, GROUND);
  g.closePath(); g.fill(); g.stroke();
  // label
  g.fillStyle = '#fff7e0'; g.beginPath(); g.rect(x + 18, GROUND - 130, 74, 40); g.fill(); g.stroke();
  g.fillStyle = '#2a2433'; g.font = 'bold 14px Trebuchet MS'; g.textAlign = 'center';
  g.fillText('SMUDGE', x + 55, GROUND - 106);
  // gate
  g.fillStyle = '#1b1226'; g.beginPath(); g.arc(x + 55, GROUND, 24, Math.PI, 0); g.fill(); g.stroke();
  // drips
  g.fillStyle = '#3d2c5c';
  for (let i = 0; i < 4; i++) {
    const dx = x + 14 + i * 24, len = 10 + ((t * 20 + i * 13) % 30);
    g.beginPath(); g.ellipse(dx, GROUND - 168 + len, 4, 6, 0, 0, Math.PI * 2); g.fill();
  }
  // cork + eye
  g.fillStyle = '#c49a6c'; g.beginPath(); g.rect(x + 36, GROUND - 252, 38, 22); g.fill(); g.stroke();
  const blink = (t % 4) < 0.15;
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 55, GROUND - 205, 14, blink ? 2 : 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  if (!blink) { g.fillStyle = '#d0263b'; g.beginPath(); g.arc(x + 50, GROUND - 205, 4, 0, Math.PI * 2); g.fill(); }
  if (dmg > 0.4) { outline(g, 2); g.beginPath(); g.moveTo(x + 20, GROUND - 60); g.lineTo(x + 34, GROUND - 76); g.lineTo(x + 28, GROUND - 92); g.stroke(); }
  if (dmg > 0.7) { g.beginPath(); g.moveTo(x + 90, GROUND - 150); g.lineTo(x + 80, GROUND - 165); g.stroke(); }
  g.restore();
};

// Stick figure (Scribble Squad). phase drives walking, atk (0..1) drives swing.
Draw.stick = (g, x, y, type, phase, atk, flash, scale = 1) => {
  const s = scale * (type.big || 1);
  g.save(); g.translate(x, y); g.scale(s, s);
  const ink = flash > 0 ? '#ffffff' : '#2a2433';
  g.strokeStyle = ink; g.lineWidth = 3 / s * scale * 1.1; g.lineCap = 'round'; g.lineJoin = 'round';
  const leg = Math.sin(phase) * 7;
  // legs
  g.beginPath(); g.moveTo(0, -16); g.lineTo(leg, 0); g.moveTo(0, -16); g.lineTo(-leg, 0); g.stroke();
  // body
  g.beginPath(); g.moveTo(0, -16); g.lineTo(0, -34); g.stroke();
  // head
  g.fillStyle = type.color;
  g.beginPath(); g.arc(0, -41, 7, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = ink; g.fillRect(2, -43, 2, 2);
  // arms + weapon
  const swing = Math.sin(atk * Math.PI);
  g.beginPath(); g.moveTo(0, -29); g.lineTo(-6, -20 + leg * 0.3); g.stroke();
  g.save(); g.translate(0, -29); g.rotate(-0.9 + swing * 1.6);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(10, 0); g.stroke();
  if (type.weapon === 'pencil') {
    g.fillStyle = '#f2c94c'; g.beginPath(); g.rect(9, -2, 14, 4); g.fill(); g.stroke();
    g.fillStyle = '#2a2433'; g.beginPath(); g.moveTo(23, -2); g.lineTo(28, 0); g.lineTo(23, 2); g.fill();
  } else if (type.weapon === 'ruler') {
    g.fillStyle = '#e8e2c8'; g.beginPath(); g.rect(6, -2.5, 30, 5); g.fill(); g.stroke();
  } else if (type.weapon === 'sling') {
    g.fillStyle = '#f08ca0'; g.beginPath(); g.rect(9, -3, 7, 6); g.fill(); g.stroke();
  } else {
    g.fillStyle = '#a7a7b8'; g.beginPath(); g.arc(12, 0, 5, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.restore();
  if (type.weapon === 'fists') { // golem: paperclip loops on body
    g.strokeStyle = '#a7a7b8'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(0, -25, 6, 11, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
};

// Smudge Horde enemy: a wobbly ink blot with horns and tiny legs.
Draw.blot = (g, x, y, type, phase, atk, flash, t) => {
  const s = type.size || 1;
  g.save(); g.translate(x, y); g.scale(-s, s); // faces left
  const ink = flash > 0 ? '#ffffff' : '#2a2433';
  g.strokeStyle = ink; g.lineWidth = 2.5 / s; g.lineCap = 'round';
  const leg = Math.sin(phase) * 5;
  g.beginPath(); g.moveTo(-4, -8); g.lineTo(-4 + leg, 0); g.moveTo(4, -8); g.lineTo(4 - leg, 0); g.stroke();
  const lunge = Math.sin(atk * Math.PI) * 6;
  g.translate(lunge, 0);
  // body
  g.fillStyle = flash > 0 ? '#ffffff' : type.color;
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const r = 13 + Math.sin(a * 3 + t * 5 + phase) * 1.6;
    const px = Math.cos(a) * r, py = -20 + Math.sin(a) * r * 0.9;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill(); g.stroke();
  // horns
  g.fillStyle = '#f2e6c9';
  g.beginPath(); g.moveTo(-8, -30); g.lineTo(-12, -40); g.lineTo(-3, -32); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(6, -31); g.lineTo(9, -41); g.lineTo(11, -29); g.fill(); g.stroke();
  // eye
  g.fillStyle = '#fff'; g.beginPath(); g.arc(5, -22, 4.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a2433'; g.beginPath(); g.arc(6.5, -22, 2, 0, Math.PI * 2); g.fill();
  // mouth
  g.beginPath(); g.moveTo(2, -14); g.lineTo(10, -15); g.stroke();
  if (type.ranged) { g.fillStyle = '#8fd16a'; g.beginPath(); g.arc(13, -14, 3, 0, Math.PI * 2); g.fill(); }
  if (type.boss) {
    g.fillStyle = '#e8b93b'; g.beginPath();
    g.moveTo(-9, -37); g.lineTo(-6, -46); g.lineTo(-1, -39); g.lineTo(3, -48); g.lineTo(6, -38); g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
};

Draw.hpBar = (g, x, y, w, frac, color) => {
  g.fillStyle = 'rgba(42,36,51,0.6)'; g.fillRect(x - w / 2, y, w, 4);
  g.fillStyle = color; g.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
};

Draw.bigBar = (g, x, y, w, frac, color, label) => {
  outline(g, 2);
  g.fillStyle = '#fff7e0'; g.fillRect(x, y, w, 14); g.strokeRect(x, y, w, 14);
  g.fillStyle = color; g.fillRect(x + 1, y + 1, (w - 2) * Math.max(0, frac), 12);
  g.fillStyle = '#2a2433'; g.font = 'bold 11px Trebuchet MS'; g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + 11);
};
