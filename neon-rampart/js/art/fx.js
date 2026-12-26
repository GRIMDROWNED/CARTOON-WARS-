// Painted Greenvale projectiles and effects. Other worlds keep their code-drawn look.
const FX = {
  names: ['arrow', 'stone', 'crystal', 'star', 'boom', 'dust', 'sparkle', 'ring'],
  img: {}, ready: 0,
  ok() { return this.ready === this.names.length; },
};
FX.names.forEach(n => { const im = new Image(); im.onload = () => FX.ready++; im.src = `img/fx/${n}.png`; FX.img[n] = im; });

const fxSprite = (g, name, x, y, size, rot = 0, alpha = 1) => {
  const im = FX.img[name], s = size / Math.max(im.width, im.height);
  g.save(); g.globalAlpha = alpha; g.translate(x, y); if (rot) g.rotate(rot);
  g.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s);
  g.restore();
};

const drawCodeShot = Draw.shot;
Draw.shot = (g, s, t, wi) => {
  if (FX.ok()) {
    const ang = Math.atan2(s.vy, s.vx);
    if (s.kind === 'bolt' && wi === 0) return fxSprite(g, 'arrow', s.x - Math.cos(ang) * 14, s.y - Math.sin(ang) * 14, 46, s.stuck != null ? s.ang || (s.ang = ang) : ang);
    if (s.kind === 'stone') return fxSprite(g, 'stone', s.x, s.y, 15, t * 8);
  }
  drawCodeShot(g, s, t, wi);
};

Draw.fx = (g, list, wi) => {
  if (!FX.ok() || wi !== 0) return;
  for (const e of list) {
    const k = e.t / e.life, size = e.size * (1 + e.grow * k);
    const alpha = e.name === 'star' ? 1 : Math.min(1, (1 - k) * 2);
    fxSprite(g, e.name, e.x, e.y, size, e.rot, alpha);
  }
};

// frozen enemies get a pulsing ice ring instead of the plain blue bubble
Draw.frozen = (g, x, y, size, t, wi) => {
  if (!FX.ok() || wi !== 0) return false;
  fxSprite(g, 'ring', x, y, size * (1 + Math.sin(t * 6) * 0.05), 0, 0.55);
  return true;
};
