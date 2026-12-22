// Shared drawing helpers, projectiles, HUD bars and per-world dispatch.
// All art is drawn in code; world art lives in js/art/*.js.

const Draw = {};
const CHAR_SCALE = 1.2;
const INK = '#1b1426';

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
Draw.alpha = hexA;
// lighten (amt > 0) or darken (amt < 0) a #rrggbb color
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (amt > 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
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
function hgrad(g, x0, x1, stops) { const gr = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function lerp(a, b, t) { return a + (b - a) * t; }
function stroke(g, w = 3, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function fill(g, c) { g.fillStyle = c; g.fill(); }
// fill the current path, then outline it
function solid(g, c, w = 3, oc = INK) { g.fillStyle = c; g.fill(); if (w) stroke(g, w, oc); }
function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function poly(g, pts) { g.beginPath(); seg(g, pts); g.closePath(); }
function rect(g, x, y, w, h, r = 0) { g.beginPath(); if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function glow(g, x, y, r, color, a = 0.35) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, hexA(color, a)); gr.addColorStop(1, hexA(color, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// deterministic pseudo-random in [0,1) from an integer seed
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// ---------- world dispatch (static backgrounds are cached per world) ----------
const bgCache = {};
// Painted backgrounds (optional, per world). Drawn so the image's walking line sits on GROUND.
const BG_IMAGES = { 0: { src: 'img/bg/greenvale.jpg', groundY: 800, skyY: 460, fill: '#915b3a' } };
for (const k in BG_IMAGES) { const b = BG_IMAGES[k]; b.img = new Image(); b.img.onload = () => { b.ready = true; }; b.img.src = b.src; }

// Tile a strip of an image across the screen, mirroring every other copy so the seams always match.
function tileMirrored(g, img, sy, sh, dy, dh, offset) {
  const tw = img.width * dh / sh;
  const first = Math.floor(offset / tw);
  for (let i = first; i * tw - offset < W; i++) {
    const x = Math.round(i * tw - offset);
    if (i % 2 === 0) g.drawImage(img, 0, sy, img.width, sh, x, dy, Math.ceil(tw) + 1, dh);
    else { g.save(); g.translate(x + tw, dy); g.scale(-1, 1); g.drawImage(img, 0, sy, img.width, sh, 0, 0, Math.ceil(tw) + 1, dh); g.restore(); }
  }
}

Draw.background = (g, t, wi = 0, cam = 0) => {
  const art = WORLD_ART[wi], b = BG_IMAGES[wi];
  if (b && b.ready) {
    const k = H / b.img.height, dy = GROUND - b.groundY * k;
    g.fillStyle = b.fill; g.fillRect(0, 0, W, H);
    tileMirrored(g, b.img, 0, b.skyY, dy, b.skyY * k, cam * 0.5);                                   // sky drifts slower
    tileMirrored(g, b.img, b.skyY, b.img.height - b.skyY, dy + b.skyY * k, (b.img.height - b.skyY) * k, cam);
    return;
  }
  if (!bgCache[wi]) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    art.bg(c.getContext('2d')); bgCache[wi] = c;
  }
  tileMirrored(g, bgCache[wi], 0, H, 0, H, cam);
  if (art.anim) art.anim(g, t);
};
Draw.overlay = (g, t, wi = 0) => { const a = WORLD_ART[wi]; if (a.overlay) a.overlay(g, t); };
Draw.bastion = (g, hp, maxHp, aim, power, reloadFrac, t = 0, wi = 0) => {
  WORLD_ART[wi].bastion(g, 1 - hp / maxHp, t);
  Draw.cannon(g, aim, power, reloadFrac, t, wi);
};
Draw.keep = (g, hp, maxHp, t, wi = 0) => WORLD_ART[wi].keep(g, 1 - hp / maxHp, t);

// The castle cannon, restyled per world, with a hooded stick gunner beside it.
Draw.cannon = (g, aim, power, reloadFrac, t, wi) => {
  const w = WORLDS[wi], cs = WORLD_ART[wi].cannon;
  const { x, y } = BALLISTA;
  // gunner
  g.save(); g.translate(x - 26, y + 18);
  g.beginPath(); seg(g, [[-4, 0], [0, -12], [4, 0]]); seg(g, [[0, -12], [0, -24]]); seg(g, [[0, -20], [12, -18]]);
  if (wi === 1) neon(g, '#38f6ff', 2); else stroke(g, 2.6, cs.gunner || INK);
  circle(g, 0, -29, 5.5);
  if (wi === 1) { g.fillStyle = '#07040f'; g.fill(); neon(g, '#38f6ff', 1.6); }
  else solid(g, cs.hood || '#ffffff', 2.2);
  g.restore();
  g.save(); g.translate(x, y);
  // carriage
  poly(g, [[-16, 20], [-8, 0], [8, 0], [16, 20]]);
  if (wi === 1) { fill(g, '#22273a'); neon(g, '#38f6ff', 1.5); } else solid(g, cs.base, 2.5);
  circle(g, 0, 2, 6); if (wi === 1) { fill(g, '#2f3550'); neon(g, '#38f6ff', 1.2); } else solid(g, cs.trim, 2);
  g.rotate(aim);
  // barrel with a flared muzzle
  rect(g, -12, -8, 46, 16, 5);
  if (wi === 1) { fill(g, '#2f3550'); neon(g, '#38f6ff', 1.5); }
  else { g.fillStyle = vgrad(g, -8, 8, [[0, shade(cs.barrel, 0.25)], [0.5, cs.barrel], [1, shade(cs.barrel, -0.35)]]); g.fill(); stroke(g, 2.5); }
  rect(g, 30, -11, 10, 22, 3);
  if (wi === 1) { fill(g, '#2f3550'); neon(g, '#38f6ff', 1.5); } else solid(g, cs.trim, 2.5);
  for (let i = 0; i < 3; i++) {
    const lit = power > i / 3;
    rect(g, 2 + i * 9, -9, 4, 18, 1); fill(g, lit ? w.orb : (wi === 1 ? '#1a2a3a' : shade(cs.barrel, -0.4)));
  }
  if (reloadFrac >= 1) {
    const r = 4 + power * 4 + Math.sin(t * 10) * 0.8;
    glow(g, 42, 0, r * 3, w.orb, 0.5);
    circle(g, 42, 0, r); fill(g, '#ffffff');
  }
  g.restore();
  if (reloadFrac < 1) {
    rect(g, x - 24, y - 40, 48, 6, 2); fill(g, 'rgba(10,8,20,0.8)');
    rect(g, x - 24, y - 40, 48 * reloadFrac, 6, 2); fill(g, w.orb);
  }
};

// ---------- projectiles ----------
Draw.shot = (g, s, t, wi) => {
  const ang = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy) || 1;
  switch (s.kind) {
    case 'bolt': { // cannon orb with a tail, colored per world
      if (wi === 0) { // Greenvale ballista bolt
        g.save(); g.translate(s.x, s.y); g.rotate(ang);
        g.beginPath(); g.moveTo(-30, 0); g.lineTo(6, 0); stroke(g, 5, '#1a1a24'); g.beginPath(); g.moveTo(-29, 0); g.lineTo(5, 0); stroke(g, 2.6, '#9a5a2e');
        poly(g, [[4, -5], [16, 0], [4, 5]]); solid(g, '#d0d6e0', 2);
        poly(g, [[-30, 0], [-36, -6], [-24, 0], [-36, 6]]); solid(g, '#f3ead8', 1.6);
        g.restore(); break;
      }
      const c = WORLDS[wi].orb;
      g.beginPath(); g.moveTo(s.x - s.vx / sp * 22, s.y - s.vy / sp * 22); g.lineTo(s.x, s.y); neon(g, c, 3);
      glow(g, s.x, s.y, 12, c, 0.5); circle(g, s.x, s.y, 4.5); fill(g, '#ffffff');
      break;
    }
    case 'arrow': {
      g.save(); g.translate(s.x, s.y); g.rotate(ang);
      g.beginPath(); g.moveTo(-12, 0); g.lineTo(8, 0); stroke(g, 2, '#6b4a2b');
      poly(g, [[8, -3], [13, 0], [8, 3]]); fill(g, '#d0d6e0');
      poly(g, [[-12, 0], [-16, -3], [-9, 0], [-16, 3]]); fill(g, '#ffffff');
      g.restore(); break;
    }
    case 'rail': {
      g.beginPath(); g.moveTo(s.x - s.vx / sp * 26, s.y - s.vy / sp * 26); g.lineTo(s.x, s.y); neon(g, '#ffd23d', 2.2);
      break;
    }
    case 'spore': {
      glow(g, s.x, s.y, 10, '#c6ff5a', 0.5);
      for (let i = 0; i < 3; i++) { circle(g, s.x + Math.cos(t * 8 + i * 2) * 3, s.y + Math.sin(t * 8 + i * 2) * 3, 2.6); fill(g, '#e9ffb0'); }
      break;
    }
    case 'quarrel': {
      g.save(); g.translate(s.x, s.y); g.rotate(ang);
      g.beginPath(); g.moveTo(-10, 0); g.lineTo(8, 0); stroke(g, 3, '#3a2a1a');
      poly(g, [[8, -4], [15, 0], [8, 4]]); fill(g, '#bfe8ff');
      glow(g, 10, 0, 8, '#6ff7ff', 0.4);
      g.restore(); break;
    }
    case 'stone': {
      g.save(); g.translate(s.x, s.y); g.rotate(t * 8);
      poly(g, [[-6, -3], [-2, -7], [4, -6], [7, -1], [5, 5], [-1, 7], [-6, 4]]); solid(g, '#8d8f96', 2);
      circle(g, -1.5, -2.5, 1.8); fill(g, '#c4c6cc');
      g.restore(); break;
    }
    case 'shell': {
      glow(g, s.x, s.y, 12, '#ffb23d', 0.45);
      circle(g, s.x, s.y, 5); solid(g, '#3a3a44', 2);
      circle(g, s.x - 2, s.y - 2, 1.6); fill(g, '#ffd27a');
      break;
    }
    case 'acid': case 'puff': {
      const c = s.kind === 'acid' ? '#b6ff3a' : '#ff9ad0';
      glow(g, s.x, s.y, 10, c, 0.4);
      g.save(); g.translate(s.x, s.y); g.rotate(ang);
      ellipse(g, 0, 0, 6, 4); fill(g, shade(c, 0.4));
      circle(g, -7, 0, 2.4); fill(g, hexA(c, 0.6));
      g.restore(); break;
    }
    case 'sting': {
      g.save(); g.translate(s.x, s.y); g.rotate(ang);
      poly(g, [[-8, -2], [6, 0], [-8, 2]]); solid(g, '#ffe14d', 1.5);
      g.restore(); break;
    }
    case 'void': {
      glow(g, s.x, s.y, 12, '#d86bff', 0.5);
      g.save(); g.translate(s.x, s.y); g.rotate(t * 6);
      poly(g, [[0, -6], [5, 0], [0, 6], [-5, 0]]); fill(g, '#f3d8ff');
      g.restore(); break;
    }
    default: circle(g, s.x, s.y, 4); fill(g, '#ffffff');
  }
};

Draw.hpBar = (g, x, y, w, frac, color) => {
  g.fillStyle = 'rgba(5,2,12,0.85)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  g.fillStyle = color; g.fillRect(x - w / 2, y, w * Math.max(0, frac), 3);
};

Draw.bigBar = (g, x, y, w, frac, color, label) => {
  rect(g, x, y, w, 18, 6); fill(g, 'rgba(10,6,20,0.85)');
  g.save(); rect(g, x + 2, y + 2, w - 4, 14, 4); g.clip();
  g.fillStyle = color; g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, frac), 14);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, frac), 5);
  g.restore();
  rect(g, x, y, w, 18, 6); stroke(g, 2, '#e8d9a8');
  g.fillStyle = '#ffffff'; g.font = 'bold 12px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + 13);
};
