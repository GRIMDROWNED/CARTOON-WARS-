// Painted Greenvale castle and ballista. Both have three looks that follow the workshop:
// Shield plating upgrades the castle, Overcharge upgrades the ballista (levels 0-3, 4-7, 8+).
// Other worlds keep their code-drawn castle until their art arrives.
const FORT = {
  castle: [{ w: 309, h: 433, top: 134.4 }, { w: 341, h: 433, top: 124.2 }, { w: 376, h: 453, top: 110.1 }],
  ballista: [
    { px: 85.3, py: 73.4, bottom: 99.9, ay: -25.4, tip: 132.0 },
    { px: 87.8, py: 78.3, bottom: 102.6, ay: -29.2, tip: 135.0 },
    { px: 89.1, py: 80.5, bottom: 107.5, ay: -30.5, tip: 137.7 },
  ],
  img: {}, need: 0, ready: 0,
};
(function loadFort() {
  const names = ['gunner', 'keep0'];
  for (let i = 0; i < 3; i++) names.push('castle' + i, `ballista${i}_top`, `ballista${i}_base`);
  FORT.need = names.length;
  for (const n of names) {
    const im = new Image();
    im.onload = () => FORT.ready++;
    im.src = `img/fort/${n}.png`;
    FORT.img[n] = im;
  }
})();

const fortTier = lvl => (lvl >= 8 ? 2 : lvl >= 4 ? 1 : 0);
const fortPainted = wi => wi === 0 && FORT.ready === FORT.need;
const CASTLE_RIGHT = 172, BS = 0.65, GS = 0.62; // ballista and gunner draw scales (stored art is 2x)

// Lays out the castle for a world: where the castle front is, and where the ballista pivots.
function fortLayout(wi) {
  const up = (typeof Save !== 'undefined' && Save.data && Save.data.up) || {};
  if (wi !== 0) { BASTION_X = 110; BALLISTA.x = 72; BALLISTA.y = 222; return null; }
  const ct = fortTier(up.wall || 0), bt = fortTier(up.boltDmg || 0);
  const c = FORT.castle[ct], b = FORT.ballista[bt];
  const w = c.w / 2, h = c.h / 2, x0 = CASTLE_RIGHT - w, y0 = GROUND + 3 - h;
  const crenel = y0 + c.top / 2, floor = crenel + 9;
  BASTION_X = 165;
  BALLISTA.x = Math.round(x0 + w * 0.6);
  BALLISTA.y = Math.round(floor - (b.bottom - b.py) * BS);
  return { ct, bt, c, b, w, h, x0, y0, floor };
}

ballistaMuzzle = a => {
  const L = fortLayout.last;
  if (!L) return { x: BALLISTA.x + Math.cos(a) * 30, y: BALLISTA.y + Math.sin(a) * 30 };
  const tx = L.b.tip * BS - 8, ty = L.b.ay * BS, c = Math.cos(a), s = Math.sin(a);
  return { x: BALLISTA.x + tx * c - ty * s, y: BALLISTA.y + tx * s + ty * c };
};

function applyFort(wi) {
  fortLayout.last = fortLayout(wi);
  if (!fortPainted(wi)) fortLayout.last = null;
  return fortLayout.last;
}

const drawCodeBastion = Draw.bastion;
Draw.bastion = (g, hp, maxHp, aim, power, reloadFrac, t = 0, wi = 0) => {
  const L = applyFort(wi);
  if (!L) return drawCodeBastion(g, hp, maxHp, aim, power, reloadFrac, t, wi);
  const I = FORT.img, P = BALLISTA, b = L.b, dmg = 1 - hp / maxHp;
  // gunner and ballista sit behind the battlements
  const gn = I.gunner, gw = gn.width * GS, gh = gn.height * GS;
  g.drawImage(gn, P.x - 50 - gw, L.floor - gh + Math.sin(t * 2) * 0.6, gw, gh);
  const base = I[`ballista${L.bt}_base`], top = I[`ballista${L.bt}_top`];
  g.drawImage(base, P.x - b.px * BS, P.y - b.py * BS, base.width * BS, base.height * BS);
  g.save(); g.translate(P.x, P.y); g.rotate(aim);
  g.drawImage(top, -b.px * BS, -b.py * BS, top.width * BS, top.height * BS);
  g.restore();
  g.drawImage(I['castle' + L.ct], L.x0, L.y0, L.w, L.h);
  // battle damage
  const cx = L.x0, cw = L.w, body = L.y0 + L.c.top / 2;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1a1a24'; g.lineWidth = 2.6;
  const crack = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, cx + x * cw, body + y)); g.stroke(); };
  if (dmg > 0.3) crack([[0.3, 40], [0.36, 52], [0.31, 62], [0.38, 76]]);
  if (dmg > 0.55) crack([[0.78, 30], [0.7, 44], [0.76, 56], [0.68, 70], [0.72, 82]]);
  if (dmg > 0.8) { crack([[0.5, 18], [0.56, 30], [0.5, 40]]); crack([[0.2, 90], [0.28, 100], [0.22, 112]]); }
  g.restore();
  // charge glow at the bolt tip, and the reload bar
  const m = ballistaMuzzle(aim), orb = WORLDS[wi].orb;
  if (reloadFrac >= 1 && power > 0) glow(g, m.x, m.y, 6 + power * 14, orb, 0.35 + power * 0.4);
  if (reloadFrac < 1) {
    g.fillStyle = 'rgba(10,8,20,0.8)'; g.beginPath(); g.roundRect(P.x - 24, P.y - 44, 48, 6, 2); g.fill();
    g.fillStyle = orb; g.beginPath(); g.roundRect(P.x - 24, P.y - 44, 48 * reloadFrac, 6, 2); g.fill();
  }
};

// Painted Greenvale enemy fort: its door faces the player's side.
const drawCodeKeep = Draw.keep;
Draw.keep = (g, hp, maxHp, t, wi = 0) => {
  if (!fortPainted(wi)) return drawCodeKeep(g, hp, maxHp, t, wi);
  const im = FORT.img.keep0, w = im.width / 2, h = im.height / 2;
  const x0 = KEEP_X - 10, y0 = GROUND + 3 - h, dmg = 1 - hp / maxHp;
  g.drawImage(im, x0, y0, w, h);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#12060f'; g.lineWidth = 2.6;
  const crack = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, x0 + x * w, y0 + y * h)); g.stroke(); };
  if (dmg > 0.3) crack([[0.6, 0.45], [0.66, 0.5], [0.6, 0.55], [0.68, 0.6]]);
  if (dmg > 0.55) crack([[0.3, 0.42], [0.38, 0.48], [0.32, 0.54], [0.4, 0.6]]);
  if (dmg > 0.8) crack([[0.5, 0.3], [0.56, 0.36], [0.5, 0.41]]);
  g.restore();
};

// Painted monsters (stored facing left, toward the player) use the same frame logic as troops.
const drawCodeFoe = Draw.foe;
Draw.foe = (g, x, y, ty, phase, atk, flash, t, moving = true, windup = 0, fighting = false) => {
  if (!spriteOf(ty)) return drawCodeFoe(g, x, y, ty, phase, atk, flash, t);
  Draw.troop(g, x, y, ty, phase, atk, flash, t, CHAR_SCALE * (ty.size || 1), moving, windup, fighting);
};
