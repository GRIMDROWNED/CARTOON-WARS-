// Enemy monsters for all six worlds. Each look is drawn facing right with feet at (0,0);
// Draw.foe flips them to face left. Options on the enemy (fire, crown, moss, cap...) vary a look.

function mbody(g, col, flash, draw, w = 2.2) {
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
    mbody(g, col, fl, () => g.ellipse(-2, -11 - hop, 12, 7, -0.1, 0, Math.PI * 2));
    // back spikes
    g.beginPath(); for (let i = 0; i < 3; i++) seg(g, [[-10 + i * 6, -16 - hop], [-12 + i * 6, -23 - hop]]); neon(g, fl ? '#fff' : col, 1.4);
    mbody(g, col, fl, () => g.arc(11, -11 - hop, 6, 0, Math.PI * 2));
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
    mbody(g, col, fl, () => { g.moveTo(-14, -14); g.quadraticCurveTo(-16, -40, 4, -38); g.quadraticCurveTo(18, -34, 14, -20); g.quadraticCurveTo(4, -10, -14, -14); });
    // shoulder spikes
    g.beginPath(); seg(g, [[-6, -36], [-10, -46]]); seg(g, [[0, -38], [0, -48]]); seg(g, [[6, -36], [10, -45]]); neon(g, fl ? '#fff' : col, 1.6);
    // low head with horns and a jaw
    mbody(g, col, fl, () => g.ellipse(16, -24, 7, 6, 0, 0, Math.PI * 2));
    g.beginPath(); g.moveTo(14, -29); g.quadraticCurveTo(12, -38, 20, -38); neon(g, '#ffe9f0', 1.6);
    glowEye(g, 19, -26, 1.8, col);
    teeth(g, 14, -20, 23, -20, 3, 3, true);
    // giant arm: raised back, then slammed down in front
    // knuckle-walks with the fist low in front; rears it up overhead to smash
    const ang = 0.9 - st * 2.7 + Math.sin(p) * 0.12;
    const sx = 6, sy = -30, ex = sx + Math.cos(ang) * 14, ey = sy + Math.sin(ang) * 14;
    const hx = ex + Math.cos(ang + 0.5) * 12, hy = ey + Math.sin(ang + 0.5) * 12;
    g.beginPath(); seg(g, [[sx, sy], [ex, ey], [hx, hy]]); neon(g, fl ? '#fff' : col, 3.4);
    mbody(g, col, fl, () => g.arc(hx, hy, 6.5, 0, Math.PI * 2));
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
    mbody(g, col, fl, () => g.arc(0, y0, 12, 0, Math.PI * 2));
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
    mbody(g, col, fl, () => { g.moveTo(-22, -16); g.quadraticCurveTo(-24, -40, -2, -38); g.quadraticCurveTo(16, -36, 18, -22); g.lineTo(14, -12); g.lineTo(-18, -12); g.closePath(); });
    // armor plates and back spikes
    g.beginPath(); seg(g, [[-10, -38], [-6, -24]]); seg(g, [[2, -37], [4, -24]]); g.strokeStyle = hexA(col, 0.5); g.lineWidth = 1.2; g.stroke();
    g.beginPath(); for (let i = 0; i < 4; i++) seg(g, [[-18 + i * 8, -36 - (i % 2)], [-20 + i * 8, -45 - (i % 2) * 2]]); neon(g, fl ? '#fff' : col, 1.6);
    g.restore();
    leg(-8, s); leg(12, -s);
    // head with tusks, lowered for the charge
    g.save(); g.translate(18 + lunge, -22 + st * 4);
    mbody(g, col, fl, () => { g.moveTo(-4, -8); g.lineTo(10, -6); g.lineTo(14, 2); g.lineTo(2, 8); g.lineTo(-4, 6); g.closePath(); });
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
    mbody(g, col, fl, () => g.arc(0, y0, 16, 0, Math.PI * 2), 2.6);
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

  // ---------- painted monsters (worlds 1, 3-6): solid bodies with more shading per world ----------
  // low four-legged hound; `fire` gives it a burning mane (Cinder Hound)
  pup(g, ty, p, st, fl, t) {
    const c = ty.color, d = ty.w, ow = d >= 3 ? 2 : 2.8, s = Math.sin(p * 2);
    const leg = (x, ph) => { g.beginPath(); seg(g, [[x, -8], [x + ph * 3, -3], [x + ph * 4, 0]]); stroke(g, 3.2, fl ? '#fff' : shade(c, -0.3)); };
    leg(-9, -s); leg(5, s);
    if (ty.fire) { for (let i = 0; i < 5; i++) { const fx = -8 + i * 4, h = 8 + Math.sin(t * 14 + i) * 3; poly(g, [[fx - 3, -18], [fx, -18 - h], [fx + 3, -18]]); fill(g, i % 2 ? '#ffb23d' : '#ff6a1f'); } glow(g, 0, -20, 20, '#ff7a2f', 0.4); }
    g.beginPath(); g.moveTo(-14, -12); g.quadraticCurveTo(-12, -22, 0, -21); g.quadraticCurveTo(10, -22, 12, -15); g.lineTo(10, -8); g.quadraticCurveTo(-4, -6, -14, -10); g.closePath();
    g.fillStyle = fl ? '#fff' : (d >= 3 ? vgrad(g, -22, -6, [[0, shade(c, 0.25)], [1, shade(c, -0.3)]]) : c); g.fill(); stroke(g, ow);
    for (let i = 0; i < 4; i++) { poly(g, [[-10 + i * 4, -20], [-8 + i * 4, -26], [-6 + i * 4, -20]]); solid(g, fl ? '#fff' : shade(c, -0.2), 1.6); }
    g.beginPath(); g.moveTo(-14, -12); g.quadraticCurveTo(-20, -16 + s * 2, -22, -20); stroke(g, 2.5, fl ? '#fff' : c);
    leg(-6, s); leg(8, -s);
    // head with snapping jaw
    const bite = st * 5;
    g.beginPath(); g.moveTo(8, -22); g.quadraticCurveTo(18, -25, 22, -18); g.lineTo(16, -15); g.quadraticCurveTo(10, -14, 8, -16); g.closePath(); solid(g, fl ? '#fff' : c, ow);
    g.beginPath(); g.moveTo(10, -14); g.lineTo(20, -14 + bite); g.lineTo(12, -11); g.closePath(); solid(g, fl ? '#fff' : shade(c, -0.25), ow * 0.8);
    poly(g, [[9, -22], [10, -29], [14, -23]]); solid(g, fl ? '#fff' : c, 1.6);
    circle(g, 15, -20, 1.8); fill(g, ty.fire ? '#ffe06a' : '#ffe14d');
    teeth(g, 14, -15, 21, -15, 3, 2.5, false);
  },
  // armored stone beetle with a rocky shell
  beetle(g, ty, p, st, fl, t) {
    const c = ty.color, s = Math.sin(p * 2);
    for (let i = 0; i < 3; i++) { const sw = Math.sin(p * 2 + i * 2) * 3; g.beginPath(); seg(g, [[-8 + i * 7, -7], [-10 + i * 7 + sw, -3], [-11 + i * 7 + sw, 0]]); stroke(g, 2.4, fl ? '#fff' : '#2a2838'); }
    g.beginPath(); g.ellipse(-1, -11, 16, 11, 0, Math.PI, 0); g.lineTo(15, -6); g.lineTo(-17, -6); g.closePath(); solid(g, fl ? '#fff' : c, 2.8);
    g.beginPath(); g.moveTo(-1, -22); g.lineTo(-1, -7); stroke(g, 2, INK);
    for (let i = 0; i < 5; i++) { circle(g, -10 + rnd(i) * 18, -15 + rnd(i + 1) * 6, 2 + rnd(i + 2) * 1.5); fill(g, 'rgba(255,255,255,0.25)'); }
    circle(g, 17, -10, 6); solid(g, fl ? '#fff' : shade(c, -0.25), 2.6);
    g.beginPath(); g.moveTo(21, -12); g.lineTo(26 + st * 3, -16); g.moveTo(21, -8); g.lineTo(26 + st * 3, -4); stroke(g, 2.4, '#e8e0c8');
    circle(g, 19, -12, 1.6); fill(g, '#ff4a3d');
  },
  // big two-legged brute: ogre, moss giant, crystal shardback, magma brute; boss variant wears a crown
  brute(g, ty, p, st, fl, t) {
    const c = ty.color, d = ty.w, s = Math.sin(p * 0.6), ow = d >= 3 ? 2.2 : 2.8;
    const skin = fl ? '#fff' : (d >= 2 ? vgrad(g, -48, -8, [[0, shade(c, 0.25)], [1, shade(c, -0.35)]]) : c);
    // legs
    for (const [x, ph] of [[-6, s], [5, -s]]) { rect(g, x - 4 + ph * 3, -14, 9, 14, 3); g.fillStyle = fl ? '#fff' : shade(c, -0.3); g.fill(); stroke(g, ow); }
    // back arm
    g.beginPath(); seg(g, [[-6, -36], [-12, -26], [-10, -16]]); stroke(g, 6, fl ? '#fff' : shade(c, -0.3)); stroke(g, 1.2, INK);
    // torso and belly
    g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(-18, -46, 0, -46); g.quadraticCurveTo(16, -46, 14, -14); g.closePath(); g.fillStyle = skin; g.fill(); stroke(g, ow);
    ellipse(g, 2, -24, 8, 8); fill(g, fl ? '#fff' : hexA('#ffffff', 0.18));
    rect(g, -13, -18, 27, 5, 2); solid(g, fl ? '#fff' : '#5a3a24', 1.6);
    // extras
    if (ty.moss) { for (let i = 0; i < 6; i++) { ellipse(g, -10 + i * 4, -44 + Math.abs(i - 2.5) * 2, 5, 3); fill(g, '#6fbf4a'); } circle(g, 6, -42, 3); fill(g, '#ff9ccc'); }
    if (ty.crystals) { for (let i = 0; i < 4; i++) { g.save(); g.translate(-10 + i * 6, -44 + Math.abs(i - 1.5) * 2); g.rotate(-0.4 + i * 0.25); poly(g, [[-3, 0], [0, -14 - i % 2 * 4], [3, 0]]); g.fillStyle = vgrad(g, -16, 0, [[0, '#e0fff4'], [1, ty.crystals]]); g.fill(); stroke(g, 1.5); g.restore(); } glow(g, -2, -50, 22, ty.crystals, 0.35); }
    if (ty.fire) { g.save(); g.globalAlpha = 0.85; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-10 + i * 7, -40); g.lineTo(-6 + i * 6, -26 - i % 2 * 6); stroke(g, 2, '#ffb23d'); } g.restore(); glow(g, 0, -30, 26, '#ff6a1f', 0.35); }
    if (!ty.moss && !ty.crystals && !ty.fire) for (const sx of [-9, -1, 7]) { poly(g, [[sx - 3, -44], [sx, -52], [sx + 3, -44]]); solid(g, '#f3e6c8', 1.6); }
    // head
    ellipse(g, 12, -40, 8, 7); g.fillStyle = skin; g.fill(); stroke(g, ow);
    g.beginPath(); g.moveTo(9, -46); g.quadraticCurveTo(6, -54, 12, -56); stroke(g, 2.4, '#f3e6c8');
    circle(g, 15, -42, 2); fill(g, ty.fire ? '#ffe06a' : '#ffe14d');
    teeth(g, 11, -36, 19, -36, 2, 3.5, true);
    if (ty.crown) { poly(g, [[5, -46], [6, -54], [9, -49], [12, -56], [15, -49], [18, -54], [19, -46]]); solid(g, '#f2c230', 1.6); }
    // weapon arm: club / giant fist overhead smash
    const ang = 0.8 - st * 2.6 + s * 0.1;
    const sx = 8, sy = -36, ex = sx + Math.cos(ang) * 12, ey = sy + Math.sin(ang) * 12, hx = ex + Math.cos(ang + 0.4) * 11, hy = ey + Math.sin(ang + 0.4) * 11;
    g.beginPath(); seg(g, [[sx, sy], [ex, ey], [hx, hy]]); stroke(g, 7, fl ? '#fff' : shade(c, -0.1)); stroke(g, 1.2, INK);
    if (ty.crown) { g.save(); g.translate(hx, hy); g.rotate(ang + 0.4); rect(g, -2, -2, 22, 4, 1); solid(g, '#6b4a2b', 1.4); poly(g, [[18, -6], [30, -2], [30, 4], [18, 6]]); g.fillStyle = vgrad(g, -6, 6, [[0, '#ffd0e8'], [1, '#ff3d75']]); g.fill(); stroke(g, 1.6); g.restore(); }
    else { circle(g, hx, hy, 5.5); solid(g, fl ? '#fff' : shade(c, -0.1), ow); }
  },
  // bouncy jelly blob that squashes and stretches as it hops
  slime(g, ty, p, st, fl, t) {
    const c = ty.color, hop = Math.max(0, Math.sin(p * 0.7)), sq = 1 + (1 - hop) * 0.2 - st * 0.1, y0 = -hop * 10;
    g.save(); g.translate(0, y0); g.scale(sq, 2 - sq);
    g.beginPath(); g.moveTo(-15, 0); g.bezierCurveTo(-16, -22, 16, -24, 15, 0); g.closePath();
    g.fillStyle = fl ? '#fff' : vgrad(g, -22, 0, [[0, shade(c, 0.35)], [1, shade(c, -0.15)]]); g.fill(); stroke(g, 2.4);
    ellipse(g, -6, -13, 4, 2.5, -0.5); fill(g, 'rgba(255,255,255,0.6)');
    g.restore();
    circle(g, 4, -12 + y0, 2.2); fill(g, INK); circle(g, 10, -12 + y0, 2.2); fill(g, INK);
    g.beginPath(); g.moveTo(3, -16 + y0); g.lineTo(7, -14 + y0); g.moveTo(11, -16 + y0); g.lineTo(8, -14 + y0); stroke(g, 1.6);
    g.beginPath(); g.arc(7, -7 + y0, 3 + st * 2, 0.1 * Math.PI, 0.9 * Math.PI); stroke(g, 1.6);
  },
  // grumpy walking mushroom that puffs spore balls
  shroom(g, ty, p, st, fl, t) {
    const c = ty.color, s = Math.sin(p);
    g.beginPath(); seg(g, [[-3, -8], [-3 + s * 3, 0]]); seg(g, [[3, -8], [3 - s * 3, 0]]); stroke(g, 2.6);
    rect(g, -6, -20, 12, 14, 5); solid(g, fl ? '#fff' : '#f6e8d0', 2.2);
    circle(g, 2, -14, 1.5); fill(g, INK); circle(g, 5, -14, 1.5); fill(g, INK);
    g.beginPath(); g.moveTo(0, -17); g.lineTo(4, -16); g.moveTo(7, -17); g.lineTo(4, -16); stroke(g, 1.3);
    const puff = st * 0.15;
    g.beginPath(); g.ellipse(0, -20, 17 * (1 + puff), 11 * (1 + puff), 0, Math.PI, 0); g.closePath();
    g.fillStyle = fl ? '#fff' : vgrad(g, -32, -20, [[0, shade(c, 0.3)], [1, shade(c, -0.15)]]); g.fill(); stroke(g, 2.4);
    for (const [sx, sy, r] of [[-8, -25, 3], [2, -28, 3.6], [10, -24, 2.6]]) { ellipse(g, sx, sy, r, r * 0.75); fill(g, '#fff4f0'); }
    if (st > 0.3) for (let i = 0; i < 3; i++) { circle(g, 12 + i * 4, -30 - i * 3, 2 - i * 0.4); fill(g, hexA('#ff9ad0', 0.7)); }
  },
  // giant striped hive queen hovering on buzzing wings
  flyer(g, ty, p, st, fl, t) {
    const c = ty.color, y0 = -38 + Math.sin(p * 0.5) * 4, buzz = Math.sin(t * 50) * 0.3;
    for (const [wx, wa] of [[-4, -0.6 + buzz], [2, -0.3 - buzz]]) { g.save(); g.translate(wx, y0 - 8); g.rotate(wa); ellipse(g, -6, -10, 7, 14, 0.3); fill(g, 'rgba(220,240,255,0.55)'); stroke(g, 1.2, 'rgba(60,80,120,0.6)'); g.restore(); }
    // abdomen with stripes and stinger
    g.save(); g.translate(-10, y0 + 4); g.rotate(0.5 + st * 0.3);
    ellipse(g, 0, 0, 12, 9); g.fillStyle = fl ? '#fff' : vgrad(g, -9, 9, [[0, shade(c, 0.3)], [1, shade(c, -0.2)]]); g.fill(); stroke(g, 2);
    for (const sx of [-4, 3]) { g.save(); ellipse(g, 0, 0, 12, 9); g.clip(); g.fillStyle = '#2a1a0a'; g.fillRect(sx, -10, 3.5, 20); g.restore(); }
    poly(g, [[-11, -2], [-19, 0], [-11, 2]]); solid(g, '#2a1a0a', 1.2);
    g.restore();
    ellipse(g, 2, y0, 8, 7); solid(g, fl ? '#fff' : '#3a2a1a', 2);
    circle(g, 11, y0 - 3, 7); solid(g, fl ? '#fff' : c, 2);
    ellipse(g, 14, y0 - 4, 3, 4); fill(g, '#2a0a0a'); circle(g, 15, y0 - 5, 1); fill(g, '#ffffff');
    g.beginPath(); g.moveTo(9, y0 - 9); g.quadraticCurveTo(10, y0 - 16, 16, y0 - 18); g.moveTo(12, y0 - 9); g.quadraticCurveTo(16, y0 - 14, 20, y0 - 14); stroke(g, 1.5);
    poly(g, [[5, y0 - 10], [6, y0 - 16], [9, y0 - 12], [12, y0 - 17], [14, y0 - 10]]); solid(g, '#f2c230', 1.4);
    for (let i = 0; i < 3; i++) { g.beginPath(); seg(g, [[0 + i * 3, y0 + 6], [-2 + i * 3, y0 + 12 + Math.sin(t * 4 + i) * 2]]); stroke(g, 1.6); }
  },
  // hunched ghoul: rotling, capghoul (mushroom cap), slag ghoul (blade arm), ghast (extra eyes), drowned king (crown)
  ghoul(g, ty, p, st, fl, t) {
    const c = ty.color, d = ty.w, s = Math.sin(p * (ty.move === 'scuttle' ? 1.6 : 1));
    const skin = fl ? '#fff' : vgrad(g, -44, 0, [[0, shade(c, 0.25)], [1, shade(c, -0.4)]]);
    g.beginPath(); seg(g, [[-4, -16], [-6 + s * 5, -8], [-3 + s * 6, 0]]); seg(g, [[2, -16], [2 - s * 5, -8], [4 - s * 6, 0]]); stroke(g, 3.4, fl ? '#fff' : shade(c, -0.3)); stroke(g, 1, INK);
    if (ty.crown) { // tattered robe and seaweed for the Drowned King
      g.beginPath(); g.moveTo(-10, -34); g.quadraticCurveTo(-18, -14, -12, 0); g.lineTo(8, 0); g.quadraticCurveTo(10, -18, 8, -34); g.closePath(); g.fillStyle = vgrad(g, -34, 0, [[0, '#2a4a4a'], [1, '#14262a']]); g.fill(); stroke(g, 1.8);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-8 + i * 5, -30); g.quadraticCurveTo(-10 + i * 5 + Math.sin(t * 2 + i) * 3, -16, -8 + i * 5, -4); stroke(g, 1.6, '#4f7a3a'); }
    }
    g.beginPath(); g.moveTo(-8, -16); g.quadraticCurveTo(-12, -38, 2, -40); g.quadraticCurveTo(12, -38, 10, -18); g.closePath(); g.fillStyle = skin; g.fill(); stroke(g, 2);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-6, -30 + i * 5); g.quadraticCurveTo(0, -28 + i * 5, 6, -31 + i * 5); stroke(g, 1, 'rgba(0,0,0,0.35)'); }
    // head forward and low
    ellipse(g, 12, -36, 7, 6.5); g.fillStyle = skin; g.fill(); stroke(g, 2);
    const eyes = ty.eyes || 1;
    for (let i = 0; i < eyes; i++) { const ex = 14 + (i - (eyes - 1) / 2) * 3.5, ey = -38 + (i % 2) * 2; glow(g, ex, ey, 5, ty.w >= 5 ? '#d86bff' : '#9aff6a', 0.6); circle(g, ex, ey, 1.5); fill(g, ty.w >= 5 ? '#f3d8ff' : '#e0ffb0'); }
    teeth(g, 12, -32, 18, -32, 3, 2.5, false);
    if (ty.cap) { g.beginPath(); g.ellipse(11, -41, 13, 8, -0.15, Math.PI, 0); g.closePath(); g.fillStyle = vgrad(g, -50, -40, [[0, '#d8c0a0'], [1, '#8a6a4a']]); g.fill(); stroke(g, 1.8); for (const [sx, sy] of [[6, -45], [14, -46]]) { circle(g, sx, sy, 1.8); fill(g, '#f3e8d8'); } }
    if (ty.crown) { poly(g, [[5, -41], [6, -49], [9, -44], [12, -51], [15, -44], [18, -49], [19, -41]]); g.fillStyle = vgrad(g, -51, -41, [[0, '#fff0a0'], [1, '#b08a2a']]); g.fill(); stroke(g, 1.5); glow(g, 12, -46, 8, '#3af0d0', 0.6); }
    // reaching claw arm, or a slag blade
    const ang = lerp(0.6, -0.3, st) + Math.sin(p) * 0.1;
    const sx = 6, sy = -32, hx = sx + Math.cos(ang) * 16, hy = sy + Math.sin(ang) * 16 + 4;
    g.beginPath(); seg(g, [[sx, sy], [sx + Math.cos(ang) * 8, sy + Math.sin(ang) * 8 + 4], [hx, hy]]); stroke(g, 3.2, fl ? '#fff' : shade(c, -0.15)); stroke(g, 1, INK);
    if (ty.blade) { g.save(); g.translate(hx, hy); g.rotate(ang - 0.5); poly(g, [[0, -2], [16, -4], [20, 0], [0, 3]]); g.fillStyle = vgrad(g, -4, 3, [[0, '#ffd27a'], [1, '#a84a1a']]); g.fill(); stroke(g, 1.4); g.restore(); glow(g, hx + 8, hy, 12, '#ff7a2f', 0.4); }
    else for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(ang + i * 0.4) * 6, hy + Math.sin(ang + i * 0.4) * 6); stroke(g, 1.5, '#f3e6c8'); }
  },
  // floating mass of eyes and tentacles; with `maw` it gets a huge toothed mouth (Elder Maw)
  horror(g, ty, p, st, fl, t) {
    const c = ty.color, y0 = -40 + Math.sin(p * 0.4) * 4;
    for (let i = 0; i < 6; i++) tentacle(g, -10 + i * 4, y0 + 10, 26 + (i % 3) * 6, 1.3 + (i - 2.5) * 0.15, 3.2, '#5a2a6a', t, i, 1.2);
    circle(g, 0, y0, 16); g.fillStyle = fl ? '#fff' : vgrad(g, y0 - 16, y0 + 16, [[0, shade('#7a4a8a', 0.2)], [1, '#2a1030']]); g.fill(); stroke(g, 2);
    glow(g, 0, y0, 34, c, 0.3);
    if (ty.maw) {
      const open = 3 + st * 9;
      ellipse(g, 6, y0 + 4, 11, open); fill(g, '#14000f'); stroke(g, 1.6);
      teeth(g, -4, y0 + 4 - open + 1, 16, y0 + 4 - open + 1, 6, 3 + st * 2, false);
      teeth(g, -4, y0 + 4 + open - 1, 16, y0 + 4 + open - 1, 6, 3 + st * 2, true);
      for (let i = 0; i < 6; i++) { const a = -2.8 + i * 0.35; g.save(); g.translate(Math.cos(a) * 16, y0 + Math.sin(a) * 16); g.rotate(a); poly(g, [[0, -3], [9 + i % 2 * 4, 0], [0, 3]]); solid(g, '#fff4dc', 1.2); g.restore(); }
    }
    const eyes = ty.maw ? [[-6, -8, 4], [6, -10, 5], [-10, 2, 2.6]] : [[3, -2, 6], [-8, -7, 3], [-6, 6, 2.6], [8, 8, 2.4], [-1, -11, 2.2]];
    eyes.forEach(([ex, ey, r], i) => {
      const open = Math.sin(t * 0.9 + i * 2) > -0.85 ? 1 : 0.15;
      ellipse(g, ex, y0 + ey, r, r * open); fill(g, '#f3d8ff');
      if (open > 0.5) { circle(g, ex + 0.3 * r + st * 1.5, y0 + ey, r * 0.5); fill(g, c); circle(g, ex + 0.3 * r + st * 1.5, y0 + ey, r * 0.2); fill(g, '#1a0a2a'); }
    });
    if (st > 0.3 && !ty.maw) glow(g, 14, y0 - 2, 12 + st * 6, c, 0.6);
  },
};

Draw.foe = (g, x, y, ty, phase, atk, flash, t) => {
  const s = CHAR_SCALE * (ty.size || 1);
  g.save(); g.translate(x, y); g.scale(-s, s);
  ellipse(g, 0, 0, 16, 3.5); fill(g, ty.w === 1 ? hexA(ty.color, 0.22) : 'rgba(0,0,0,0.28)');
  if (ty.tentacles) for (let i = 0; i < 3; i++) tentacle(g, -6 + i * 5, -12, 14, 1.4 + i * 0.2, 2.2, '#6a2a7a', t, i, 1);
  MONSTERS[ty.look](g, ty, phase, Math.sin(atk * Math.PI), flash > 0, t);
  if (ty.fire && ty.look === 'behemoth') { glow(g, 0, -26, 40, '#ff7a2f', 0.35); for (let i = 0; i < 4; i++) { circle(g, -14 + i * 8, -42 - ((t * 30 + i * 9) % 20), 2); fill(g, hexA('#ffb23d', 0.8)); } }
  g.restore();
};
