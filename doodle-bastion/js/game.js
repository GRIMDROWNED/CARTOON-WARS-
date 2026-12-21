// Core battle simulation for Doodle Bastion.

const SAVE_KEY = 'doodleBastionSave.v1';

const Save = {
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { this.data = null; }
    if (!this.data) this.data = { stage: 1, best: 0, drops: 0, up: {} };
    UPGRADES.forEach(u => { if (this.data.up[u.id] == null) this.data.up[u.id] = 0; });
    return this.data;
  },
  store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* storage blocked */ } },
  reset() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } return this.load(); },
};

const Game = {
  state: 'menu', // menu | battle | over
  speed: 1,
  paused: false,
  t: 0,

  start(stage) {
    const up = Save.data.up;
    this.stage = stage;
    this.t = 0;
    this.units = []; this.enemies = []; this.shots = []; this.parts = []; this.texts = [];
    this.gold = 60; this.mana = 20;
    this.maxMana = 100 + up.ink * 15;
    this.manaRegen = 4 * (1 + up.ink * 0.1);
    this.goldRate = 9 * (1 + up.goldRate * 0.15);
    this.maxHp = Math.round(1000 * (1 + up.wall * 0.2));
    this.hp = this.maxHp;
    this.keepMax = 500 + stage * 260;
    this.keepHp = this.keepMax;
    this.aim = -0.35; this.power = 0; this.charging = false;
    this.reloadTime = 1.1 * (1 - up.reload * 0.12);
    this.reload = this.reloadTime;
    this.unitCd = UNIT_TYPES.map(() => 0);
    this.spellCd = SPELLS.map(() => 0);
    this.freezeT = 0;
    this.spawnT = 2.5;
    this.bossSpawned = false;
    this.kills = 0;
    this.result = null; this.resultT = 0;
    this.state = 'battle';
    this.paused = false;
  },

  enemyScale() { return 1 + (this.stage - 1) * 0.16; },
  unitScale() { return 1 + Save.data.up.train * 0.12; },

  // ---------- player actions ----------
  spawnUnit(i) {
    const ty = UNIT_TYPES[i];
    if (this.state !== 'battle' || this.result) return false;
    if (Save.data.stage < ty.unlock && this.stage < ty.unlock) return false;
    if (this.gold < ty.cost || this.unitCd[i] > 0) return false;
    this.gold -= ty.cost; this.unitCd[i] = ty.cd;
    const k = this.unitScale();
    this.units.push({ type: ty, x: BASTION_X - 10, y: GROUND, hp: ty.hp * k, maxHp: ty.hp * k, dmg: ty.dmg * k,
      atkT: 0, swing: 0, phase: Math.random() * 6, flash: 0, side: 1 });
    Sfx.spawn();
    return true;
  },

  castSpell(i) {
    const sp = SPELLS[i], lvl = Save.data.up[sp.id];
    if (this.state !== 'battle' || this.result || !lvl) return false;
    if (this.mana < sp.mana || this.spellCd[i] > 0) return false;
    this.mana -= sp.mana; this.spellCd[i] = 4;
    Sfx.spell();
    if (sp.id === 'rain') {
      const front = this.enemies.length ? Math.min(...this.enemies.map(e => e.x)) : 600;
      const n = 14 + lvl * 4;
      for (let j = 0; j < n; j++) {
        const x = front - 40 + Math.random() * 220;
        this.shots.push({ kind: 'bolt', x: x - 60, y: -20 - Math.random() * 200, vx: 60, vy: 250,
          dmg: (14 + lvl * 6) * this.boltMul(), pierce: 1, hit: new Set(), from: 1 });
      }
    } else if (sp.id === 'freeze') {
      this.freezeT = 3 + lvl;
      for (let j = 0; j < 30; j++) this.puff(500 + Math.random() * 400, 200 + Math.random() * 220, '#9fd8ff');
    } else if (sp.id === 'mend') {
      const heal = this.maxHp * (0.15 + lvl * 0.05);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.text(BALLISTA.x, BALLISTA.y - 40, '+' + Math.round(heal), '#2f9e44');
      for (let j = 0; j < 20; j++) this.puff(20 + Math.random() * 100, 250 + Math.random() * 170, '#9be39b');
    }
    return true;
  },

  boltMul() { return 1 + Save.data.up.boltDmg * 0.25; },

  aimAt(px, py) {
    this.aim = Math.max(-1.45, Math.min(0.9, Math.atan2(py - BALLISTA.y, px - BALLISTA.x)));
  },
  beginCharge(px, py) {
    if (this.state !== 'battle' || this.result) return;
    this.aimAt(px, py); this.charging = true; this.power = 0.15;
  },
  release() {
    if (!this.charging) return;
    this.charging = false;
    if (this.reload < this.reloadTime) { this.power = 0; return; }
    this.fire(this.power); this.power = 0;
  },
  fire(power) {
    const up = Save.data.up;
    const count = 1 + up.multi;
    const speed = 260 + power * 560;
    for (let i = 0; i < count; i++) {
      const a = this.aim + (i - (count - 1) / 2) * 0.06;
      this.shots.push({ kind: 'bolt', x: BALLISTA.x + Math.cos(a) * 30, y: BALLISTA.y + Math.sin(a) * 30,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg: 26 * this.boltMul(), pierce: 1 + up.pierce,
        hit: new Set(), from: 1 });
    }
    this.reload = 0;
    Sfx.shoot();
  },

  // ---------- effects ----------
  puff(x, y, color, n = 1) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120, life: 0.6, color });
  },
  text(x, y, s, color = '#2a2433') { this.texts.push({ x, y, s, color, life: 0.9 }); },

  // ---------- enemy director ----------
  spawnEnemy(key) {
    const ty = ENEMY_TYPES[key], k = this.enemyScale();
    this.enemies.push({ type: ty, key, x: KEEP_X + 30, y: GROUND, hp: ty.hp * k, maxHp: ty.hp * k, dmg: ty.dmg * (0.6 + k * 0.4),
      atkT: 0, swing: 0, phase: Math.random() * 6, flash: 0, side: -1 });
  },
  director(dt) {
    this.spawnT -= dt;
    if (this.spawnT > 0) return;
    const s = this.stage;
    const pool = Object.entries(ENEMY_TYPES).filter(([, e]) => e.from <= s);
    const weights = pool.map(([k]) => ({ blot: 10, horn: 5, spitter: 4, hulk: 1.5 })[k] || 0);
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let pick = pool[0][0];
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { pick = pool[i][0]; break; } }
    this.spawnEnemy(pick);
    // small packs later on
    if (s >= 3 && Math.random() < 0.25) this.spawnEnemy('blot');
    const base = Math.max(1.2, 4.2 - s * 0.22);
    this.spawnT = base * (0.7 + Math.random() * 0.6);
    // pressure ramps up when the keep is hurt
    if (this.keepHp < this.keepMax * 0.5) this.spawnT *= 0.75;
    if (s % 5 === 0 && !this.bossSpawned && this.keepHp < this.keepMax * 0.7) {
      this.bossSpawned = true; this.spawnEnemy('boss');
      this.text(KEEP_X - 40, 160, 'The Grand Smear appears!', '#a0336e');
    }
  },

  // ---------- combat helpers ----------
  frontOf(list, side) {
    // nearest opponent along the lane for a fighter moving in `side` direction
    let best = null, bd = Infinity;
    for (const o of list) { const d = (o.x - this.cur.x) * side; if (d > -10 && d < bd) { bd = d; best = o; } }
    return [best, bd];
  },
  damage(target, amount, isEnemyList) {
    target.hp -= amount; target.flash = 0.08;
    this.text(target.x + (Math.random() - 0.5) * 10, target.y - 50 * (target.type.size || target.type.big || 1), Math.round(amount),
      isEnemyList ? '#d0263b' : '#555');
    Sfx.hit();
  },

  stepFighters(list, foes, dt, side) {
    const slow = side < 0 && this.freezeT > 0 ? 0.45 : 1;
    for (const u of list) {
      this.cur = u;
      u.flash -= dt; u.atkT -= dt * slow;
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt * 3);
      const [foe, dist] = this.frontOf(foes, side);
      const ty = u.type;
      const castleDist = side > 0 ? KEEP_X - u.x : u.x - BASTION_X;
      const reach = ty.range + (foe ? 10 * ((foe.type.size || foe.type.big || 1)) : 0);
      let target = null;
      if (foe && dist <= reach) target = foe;
      else if (castleDist <= ty.range + 4) target = 'castle';
      // also stop behind friendly in front so the line looks orderly? keep it simple: no blocking among friends.
      if (target) {
        if (u.atkT <= 0) {
          u.atkT = ty.atk; u.swing = 1;
          if (ty.ranged) {
            const tx = target === 'castle' ? (side > 0 ? KEEP_X + 20 : BASTION_X - 20) : target.x;
            const ty2 = target === 'castle' ? GROUND - 80 : GROUND - 25;
            const dx = tx - u.x, T = Math.max(0.35, Math.abs(dx) / 260);
            this.shots.push({ kind: side > 0 ? 'eraser' : 'spit', x: u.x, y: u.y - 30, vx: dx / T,
              vy: (ty2 - (u.y - 30)) / T - 0.5 * 500 * T, dmg: u.dmg, pierce: 1, hit: new Set(), from: side, g: 500 });
          } else if (target === 'castle') {
            this.hitCastle(side, u.dmg);
          } else {
            this.damage(target, u.dmg, side > 0);
          }
        }
      } else {
        u.x += side * ty.speed * dt * slow;
        u.phase += dt * 9 * slow;
      }
    }
  },

  hitCastle(side, dmg) {
    if (side > 0) { this.keepHp -= dmg; this.text(KEEP_X + 40, GROUND - 150, Math.round(dmg), '#d0263b'); }
    else { this.hp -= dmg; this.text(60, GROUND - 150, Math.round(dmg), '#555'); }
    Sfx.hit();
  },

  stepShots(dt) {
    for (const s of this.shots) {
      if (s.dead) continue;
      if (s.stuck != null) { s.stuck -= dt; if (s.stuck <= 0) s.dead = true; continue; }
      s.vy += (s.g || 420) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const foes = s.from > 0 ? this.enemies : this.units;
      for (const f of foes) {
        if (s.hit.has(f) || f.hp <= 0) continue;
        const sz = f.type.size || f.type.big || 1;
        if (Math.abs(f.x - s.x) < 13 * sz && s.y > f.y - 46 * sz && s.y < f.y + 2) {
          s.hit.add(f); this.damage(f, s.dmg, s.from > 0);
          this.puff(s.x, s.y, s.from > 0 ? '#7b3fa0' : '#3b5fd0', 3);
          if (--s.pierce <= 0) { s.dead = true; break; }
        }
      }
      if (s.dead) continue;
      // castles
      if (s.from > 0 && s.x > KEEP_X + 6 && s.x < KEEP_X + 110 && s.y > GROUND - 230) {
        this.hitCastle(1, s.kind === 'bolt' ? s.dmg * 0.35 : s.dmg); s.dead = true; this.puff(s.x, s.y, '#3d2c5c', 4); continue;
      }
      if (s.from < 0 && s.x < BASTION_X && s.y > GROUND - 200) {
        this.hitCastle(-1, s.dmg); s.dead = true; continue;
      }
      if (s.y >= GROUND + 4) {
        if (s.kind === 'bolt') { s.y = GROUND + 4; s.stuck = 1.2; } else s.dead = true;
        this.puff(s.x, GROUND, '#a58a5a', 2);
      }
      if (s.x < -50 || s.x > W + 50) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead);
  },

  update(dt) {
    if (this.state !== 'battle' || this.paused) return;
    dt *= this.speed;
    this.t += dt;
    if (this.result) { this.resultT += dt; this.stepParticles(dt); return; }

    this.gold += this.goldRate * dt;
    this.mana = Math.min(this.maxMana, this.mana + this.manaRegen * dt);
    this.reload = Math.min(this.reloadTime, this.reload + dt);
    if (this.charging) this.power = Math.min(1, this.power + dt * 1.4);
    this.unitCd = this.unitCd.map(c => Math.max(0, c - dt));
    this.spellCd = this.spellCd.map(c => Math.max(0, c - dt));
    this.freezeT = Math.max(0, this.freezeT - dt);

    this.director(dt);
    this.stepFighters(this.units, this.enemies, dt, 1);
    this.stepFighters(this.enemies, this.units, dt, -1);
    this.stepShots(dt);

    // deaths
    this.enemies = this.enemies.filter(e => {
      if (e.hp > 0) return true;
      this.gold += e.type.reward; this.kills++;
      this.text(e.x, e.y - 60, '+' + e.type.reward + 'g', '#b07800'); Sfx.coin();
      for (let i = 0; i < 8; i++) this.puff(e.x, e.y - 20, e.type.color);
      return false;
    });
    this.units = this.units.filter(u => {
      if (u.hp > 0) return true;
      for (let i = 0; i < 6; i++) this.puff(u.x, u.y - 20, u.type.color);
      return false;
    });

    this.stepParticles(dt);

    if (this.keepHp <= 0) this.finish(true);
    else if (this.hp <= 0) this.finish(false);
  },

  stepParticles(dt) {
    for (const p of this.parts) { p.life -= dt; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const tx of this.texts) { tx.life -= dt; tx.y -= 30 * dt; }
    this.texts = this.texts.filter(tx => tx.life > 0);
  },

  finish(won) {
    const d = Save.data;
    this.keepHp = Math.max(0, this.keepHp); this.hp = Math.max(0, this.hp);
    let drops;
    if (won) {
      drops = 3 + this.stage + (this.stage === d.stage ? 2 : 0);
      if (this.stage === d.stage) d.stage++;
      d.best = Math.max(d.best, this.stage);
      Sfx.boom(); setTimeout(() => Sfx.win(), 300);
      for (let i = 0; i < 40; i++) this.puff(KEEP_X + Math.random() * 110, GROUND - Math.random() * 230, '#3d2c5c');
    } else {
      drops = 1 + Math.floor(this.kills / 8);
      Sfx.lose();
    }
    d.drops += drops;
    Save.store();
    this.result = { won, drops };
  },

  // ---------- rendering ----------
  render(g) {
    Draw.background(g, this.t);
    if (this.state !== 'battle') { this.renderMenuScene(g); return; }
    Draw.keep(g, this.keepHp, this.keepMax, this.t);
    Draw.bastion(g, this.hp, this.maxHp, this.aim, this.power, this.reload / this.reloadTime);

    // trajectory preview while charging
    if (this.charging && this.reload >= this.reloadTime) {
      const speed = 260 + this.power * 560;
      let x = BALLISTA.x + Math.cos(this.aim) * 30, y = BALLISTA.y + Math.sin(this.aim) * 30;
      let vx = Math.cos(this.aim) * speed, vy = Math.sin(this.aim) * speed;
      g.fillStyle = 'rgba(42,36,51,0.45)';
      for (let i = 0; i < 22 && y < GROUND; i++) {
        for (let k = 0; k < 4; k++) { vy += 420 * 0.02; x += vx * 0.02; y += vy * 0.02; }
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }

    const all = [...this.units, ...this.enemies].sort((a, b) => a.x - b.x);
    for (const f of all) {
      if (f.side > 0) Draw.stick(g, f.x, f.y, f.type, f.phase, f.swing, f.flash);
      else {
        Draw.blot(g, f.x, f.y, f.type, f.phase, f.swing, f.flash, this.t);
        if (this.freezeT > 0) { g.fillStyle = 'rgba(150,210,255,0.35)'; g.beginPath(); g.arc(f.x, f.y - 20 * (f.type.size || 1), 18 * (f.type.size || 1), 0, Math.PI * 2); g.fill(); }
      }
      const sz = f.type.size || f.type.big || 1;
      if (f.hp < f.maxHp) Draw.hpBar(g, f.x, f.y - 56 * sz, 26 * Math.sqrt(sz), f.hp / f.maxHp, f.side > 0 ? '#3b5fd0' : '#d0263b');
    }

    for (const s of this.shots) {
      g.save(); g.translate(s.x, s.y);
      if (s.kind === 'bolt') {
        g.rotate(Math.atan2(s.vy, s.vx));
        g.strokeStyle = '#2a2433'; g.lineWidth = 3; g.beginPath(); g.moveTo(-16, 0); g.lineTo(8, 0); g.stroke();
        g.fillStyle = '#2a2433'; g.beginPath(); g.moveTo(8, -4); g.lineTo(15, 0); g.lineTo(8, 4); g.fill();
        g.strokeStyle = '#d0263b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-16, -4); g.lineTo(-11, 0); g.lineTo(-16, 4); g.stroke();
      } else if (s.kind === 'eraser') {
        g.rotate(s.x * 0.05); g.fillStyle = '#f08ca0'; g.strokeStyle = '#2a2433'; g.lineWidth = 1.5;
        g.fillRect(-4, -3, 8, 6); g.strokeRect(-4, -3, 8, 6);
      } else {
        g.fillStyle = '#8fd16a'; g.strokeStyle = '#2a2433'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.restore();
    }

    for (const p of this.parts) { g.globalAlpha = Math.max(0, p.life / 0.6); g.fillStyle = p.color; g.fillRect(p.x - 2, p.y - 2, 4, 4); }
    g.globalAlpha = 1;
    g.font = 'bold 14px Trebuchet MS'; g.textAlign = 'center';
    for (const tx of this.texts) { g.globalAlpha = Math.min(1, tx.life * 2); g.fillStyle = tx.color; g.fillText(tx.s, tx.x, tx.y); }
    g.globalAlpha = 1;

    Draw.bigBar(g, 10, 48, 200, this.hp / this.maxHp, '#3b5fd0', `Bastion ${Math.ceil(this.hp)} / ${this.maxHp}`);
    Draw.bigBar(g, W - 210, 48, 200, this.keepHp / this.keepMax, '#a0336e', `Smudge Keep ${Math.ceil(this.keepHp)} / ${this.keepMax}`);

    if (this.result) {
      g.fillStyle = 'rgba(29,27,38,' + Math.min(0.55, this.resultT) + ')'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff7e0'; g.textAlign = 'center';
      g.font = 'bold 54px Trebuchet MS';
      g.fillText(this.result.won ? 'Keep toppled!' : 'Bastion fell...', W / 2, 220);
      g.font = 'bold 24px Trebuchet MS';
      g.fillText(`+${this.result.drops} ink drops`, W / 2, 265);
      if (this.resultT > 1.2) { g.font = '18px Trebuchet MS'; g.fillText('Click to visit the workshop', W / 2, 310); }
    }
  },

  renderMenuScene(g) {
    Draw.keep(g, 1, 1, this.t);
    Draw.bastion(g, 1, 1, -0.3 + Math.sin(this.t) * 0.15, 0, 1);
    for (let i = 0; i < 4; i++) {
      const x = 170 + ((this.t * 40 + i * 70) % 300);
      Draw.stick(g, x, GROUND, UNIT_TYPES[i], this.t * 9 + i, 0, 0);
    }
    for (let i = 0; i < 3; i++) {
      const x = 800 - ((this.t * 35 + i * 90) % 280);
      Draw.blot(g, x, GROUND, Object.values(ENEMY_TYPES)[i], this.t * 9 + i, 0, 0, this.t);
    }
  },
};
