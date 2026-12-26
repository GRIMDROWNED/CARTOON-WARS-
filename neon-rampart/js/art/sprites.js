// Painted troop sprites (idle / move / attack). Troops without sprites keep their code-drawn look.
const SPRITES = {};
(function loadSprites() {
  for (const id in SPRITE_DATA) {
    const d = SPRITE_DATA[id], ent = { d, img: {}, white: {}, ready: 0, need: 3 };
    const names = ['idle', 'move', 'attack'];
    (d.run || []).forEach((_, i) => names.push('run' + i));
    (d.atk || []).forEach((_, i) => names.push('atk' + i));
    (d.idle || []).forEach((_, i) => names.push('idle' + i));
    ent.need = names.length;
    for (const p of names) {
      const im = new Image();
      im.onload = () => {
        // white silhouette for the hit flash (canvas compositing only, so it also works from file://)
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const cg = c.getContext('2d'); cg.drawImage(im, 0, 0);
        cg.globalCompositeOperation = 'source-in'; cg.fillStyle = '#fff'; cg.fillRect(0, 0, c.width, c.height);
        ent.white[p] = c; ent.ready++;
      };
      im.src = `img/troops/${id}_${p}.png`;
      ent.img[p] = im;
    }
    SPRITES[id] = ent;
  }
})();

const spriteOf = ty => { const s = SPRITES[ty.id]; return s && s.ready === s.need ? s : null; };

// Hover units float; everything else walks.
const HOVER = { lancer: true };

const drawCodeTroop = Draw.troop;
Draw.troop = (g, x, y, ty, phase, atk, flash, t, scale = CHAR_SCALE, moving = true, windup = 0, fighting = false) => {
  const sp = spriteOf(ty);
  if (!sp) return drawCodeTroop(g, x, y, ty, phase, atk, flash, t, scale);
  let pose = atk > 0.35 ? 'attack' : moving ? 'move' : 'idle';
  let P = sp.d.poses[pose], frame = pose;
  const run = sp.d.run, af = sp.d.atk;
  if (af && (atk > 0 || windup > 0 || (fighting && !moving))) { // multi-frame attack: wind-up, strike, follow-through
    const hit = sp.d.hit || af.length / 2; // frames before this are wind-up, this one lands the blow
    const i = atk > 0 ? Math.min(af.length - 1, hit + Math.floor((1 - atk) * (af.length - hit)))
      : windup > 0 ? Math.min(hit - 1, Math.floor(windup * hit)) : 0;
    pose = 'attack'; frame = 'atk' + i; P = af[i];
  }
  if (pose === 'idle' && sp.d.idle) { // multi-frame idle loop
    const i = Math.floor(t * 6 + Math.abs(phase)) % sp.d.idle.length;
    frame = 'idle' + i; P = sp.d.idle[i];
  }
  if (pose === 'move' && run && frame === 'move') { // multi-frame run cycle
    const i = Math.floor(Math.abs(phase) * (sp.d.runRate || 1.4)) % run.length;
    frame = 'run' + i; P = run[i];
  }
  const k = sp.d.k * (scale / CHAR_SCALE);
  const hover = HOVER[ty.id];
  let dy = 0, lean = 0, sx = 1, sy = 1, dx = 0;
  if (hover) dy = -3 + Math.sin(t * 4 + phase) * 2;
  else if (pose === 'move' && !run) { dy = -Math.abs(Math.sin(phase)) * 2.5; lean = Math.sin(phase) * 0.03; }
  else if (pose === 'idle' && !sp.d.idle) { sy = 1 + Math.sin(t * 3 + phase) * 0.015; sx = 2 - sy; }
  if (pose === 'attack' && !af) dx = atk * 3;

  g.save(); g.translate(x + dx, y);
  // ground shadow
  ellipse(g, 0, 0, P.w * k * 0.3, 3.5); fill(g, 'rgba(0,0,0,0.28)');
  if (hover) { glow(g, 0, -2, 14, '#38f6ff', 0.35 + 0.15 * Math.sin(t * 20)); }
  g.translate(0, dy); g.rotate(lean); g.scale(sx * k, sy * k);
  g.drawImage(sp.img[frame], -P.ax, -P.h);
  if (flash > 0) { g.globalAlpha = Math.min(1, flash * 6) * 0.8; g.drawImage(sp.white[frame], -P.ax, -P.h); }
  g.restore();
  // dust kicked up by wheels and feet while moving
  if (pose === 'move' && !hover && scale === CHAR_SCALE && Math.sin(phase * 2) > 0.6) {
    g.fillStyle = 'rgba(220,210,190,0.5)';
    const dust = typeof FX !== 'undefined' && FX.ok() && FX.img.dust;
    if (dust) { g.globalAlpha = 0.7; g.drawImage(dust, x - P.ax * k * 0.6 - 8, y - 10, 16, 10); g.globalAlpha = 1; }
    else { circle(g, x - P.ax * k * 0.6, y - 3, 3 + Math.sin(phase * 3) * 1.5); g.fill(); }
  }
};

// green heal beams from the Drone Medic's drones to the ally it is healing
Draw.healBeams = (g, u, target, t) => {
  const sp = spriteOf(u.type);
  const pts = sp && sp.d.beams ? sp.d.beams : [[0, -60]];
  const tx = target.x, ty = target.y - 26 * (target.type.big || 1);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [bx, by] of pts) {
    const x0 = u.x + bx, y0 = u.y + by, w = 5 + Math.sin(t * 30) * 1.5;
    const gr = g.createLinearGradient(x0, y0, tx, ty);
    gr.addColorStop(0, 'rgba(160,255,140,0.9)'); gr.addColorStop(1, 'rgba(90,255,120,0.25)');
    g.strokeStyle = gr; g.lineCap = 'round';
    g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(tx, ty); g.stroke();
    g.lineWidth = w * 0.35; g.strokeStyle = 'rgba(240,255,235,0.9)'; g.stroke();
  }
  glow(g, tx, ty, 20, '#7dff6a', 0.5);
  g.fillStyle = '#c8ffb8'; g.font = 'bold 10px sans-serif';
  for (let i = 0; i < 3; i++) { const a = (t * 1.5 + i / 3) % 1; g.globalAlpha = 1 - a; g.fillText('+', tx - 10 + i * 9, ty - a * 24); }
  g.restore();
};

