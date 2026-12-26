// Core battle simulation for Neon Rampart: 60 levels across six worlds,
// role-based troops, a 10-troop squad and world-specific enemies.

const SAVE_KEY = 'doodleBastionSave.v1'; // kept so older saves carry over

const Save = {
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { this.data = null; }
    if (!this.data) this.data = { stage: 1, best: 0, drops: 0, up: {} };
    UPGRADES.forEach(u => { if (this.data.up[u.id] == null) this.data.up[u.id] = 0; });
    this.data.stage = Math.min(MAX_LEVEL, this.data.stage || 1);
    if (!Array.isArray(this.data.squad)) this.data.squad = [];
    this.data.squad = this.data.squad.filter(id => TROOP_BY_ID[id] && this.unlocked(id));
    this.fillSquad();
    return this.data;
  },
  unlocked(id) { return TROOP_BY_ID[id].unlock <= this.data.stage; },
  unlockedTroops() { return TROOPS.filter(t => this.unlocked(t.id)); },
  // newly unlocked troops join the squad automatically while there is room
  fillSquad() {
    for (const t of this.unlockedTroops()) {
      if (this.data.squad.length >= SQUAD_SIZE) break;
      if (!this.data.squad.includes(t.id) && !(this.data.benched || []).includes(t.id)) this.data.squad.push(t.id);
    }
  },
  toggleSquad(id) {
    const sq = this.data.squad, bench = this.data.benched || (this.data.benched = []);
    const i = sq.indexOf(id);
    if (i >= 0) { sq.splice(i, 1); if (!bench.includes(id)) bench.push(id); }
    else if (sq.length < SQUAD_SIZE && this.unlocked(id)) { sq.push(id); bench.splice(bench.indexOf(id), 1); }
    this.store();
  },
  store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* storage blocked */ } },
  reset() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } return this.load(); },
};

const Game = {
  state: 'menu', // menu | battle
  speed: 1,
  paused: false,
  t: 0,
  stage: 1,

  get world() { return worldOf(this.stage); },

  start(stage) {
    const up = Save.data.up;
    this.stage = stage;
    this.t = 0;
    FIELD_W = fieldWidth(stage); KEEP_X = FIELD_W - 130;
    applyFort(worldIndex(stage));
    this.camX = 0; this.camV = 0; this.edge = 0;
    this.units = []; this.enemies = []; this.shots = []; this.parts = []; this.texts = []; this.fx = [];
    this.squad = Save.data.squad.map(id => TROOP_BY_ID[id]);
    this.gold = 60 * incomeScale(stage); this.mana = 20;
    this.maxMana = 100 + up.ink * 15;
    this.manaRegen = 4 * (1 + up.ink * 0.1);
    this.goldRate = 9 * (1 + up.goldRate * 0.15) * incomeScale(stage);
    this.maxHp = Math.round(1000 * (1 + up.wall * 0.2) * (1 + (stage - 1) * 0.08));
    this.hp = this.maxHp;
    this.keepMax = Math.round((500 + stage * 260) * (1 + Math.max(0, stage - 20) * 0.04));
    this.keepHp = this.keepMax;
    this.aim = -0.35; this.power = 0; this.charging = false;
    this.reloadTime = 1.1 * (1 - up.reload * 0.12);
    this.reload = this.reloadTime;
    this.unitCd = this.squad.map(() => 0);
    this.spellCd = SPELLS.map(() => 0);
    this.freezeT = 0;
    this.spawnT = 2.5;
    this.eliteT = 18;
    this.bossSpawned = false;
    this.kills = 0;
    this.result = null; this.resultT = 0;
    this.state = 'battle';
    this.paused = false;
  },

  unitScale() { return 1 + Save.data.up.train * 0.12; },
  boltMul() { return (1 + Save.data.up.boltDmg * 0.25) * (1 + (this.stage - 1) * 0.12); },

  // ---------- player actions ----------
  spawnUnit(i) {
    const ty = this.squad && this.squad[i];
    if (!ty || this.state !== 'battle' || this.result) return false;
    if (this.gold < ty.cost || this.unitCd[i] > 0) return false;
    this.gold -= ty.cost; this.unitCd[i] = ty.cd;
    const k = this.unitScale();
    this.units.push(this.makeFighter(ty, BASTION_X - 10, ty.hp * k, ty.dmg * k, 1));
    Sfx.spawn();
    return true;
  },

  makeFighter(type, x, hp, dmg, side) {
    return { type, x, y: GROUND, hp, maxHp: hp, dmg, atkT: 0, swing: 0, phase: Math.random() * 6, flash: 0, side,
      slowT: 0, slowF: 1, stunT: 0, wardT: 0 };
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
      for (const e of this.enemies) { const sz = this.sizeOf(e); this.fxAdd('ring', e.x, e.y - 22 * sz, { size: 44 * sz, life: 0.45, grow: 0.8 }); }
      for (let j = 0; j < 30; j++) this.puff(this.camX + 300 + Math.random() * 600, 200 + Math.random() * 220, '#8fe8ff');
    } else if (sp.id === 'mend') {
      const heal = this.maxHp * (0.15 + lvl * 0.05);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.text(BALLISTA.x, BALLISTA.y - 40, '+' + Math.round(heal), '#7dff6a');
      for (let j = 0; j < 20; j++) this.puff(20 + Math.random() * 100, 250 + Math.random() * 170, '#7dff6a');
    }
    return true;
  },

  // ---------- camera ----------
  maxCam() { return Math.max(0, FIELD_W - W); },
  stepCamera(dt) {
    const v = this.camV + this.edge;            // keys / drag-free edge scrolling
    if (v) this.camX += v * 520 * dt;
    this.camX = Math.max(0, Math.min(this.maxCam(), this.camX));
  },
  minimapRect() { return { x: 300, y: 50, w: 360, h: 14 }; },
  minimapHit(sx, sy) {
    const m = this.minimapRect();
    if (this.maxCam() <= 0 || sx < m.x - 4 || sx > m.x + m.w + 4 || sy < m.y - 6 || sy > m.y + m.h + 6) return false;
    this.camX = Math.max(0, Math.min(this.maxCam(), (sx - m.x) / m.w * FIELD_W - W / 2));
    return true;
  },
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
      const m = ballistaMuzzle(a);
      this.shots.push({ kind: 'bolt', x: m.x, y: m.y,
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
  // painted one-shot effects (drawn by Draw.fx; worlds without art skip them)
  fxAdd(name, x, y, o = {}) {
    if (!this.fx || this.fx.length > 90) return;
    this.fx.push({ name, x, y, t: 0, life: o.life || 0.3, size: o.size || 24, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, rot: o.rot || 0, vr: o.vr || 0, grow: o.grow || 0 });
  },
  text(x, y, s, color = '#ffffff') { if (this.texts.length < 60) this.texts.push({ x, y, s, color, life: 0.9 }); },

  // ---------- enemy director ----------
  spawnEnemy(id) {
    const ty = ENEMY_BY_ID[id], k = levelScale(this.stage);
    this.enemies.push(this.makeFighter(ty, KEEP_X + 30, ty.hp * k, ty.dmg * (0.6 + k * 0.4), -1));
  },
  // Weighted pool: this world's regulars, earlier worlds' regulars, and elites from mid-world on.
  enemyPool() {
    const wi = worldIndex(this.stage), li = (this.stage - 1) % 10 + 1;
    const pool = [];
    for (const e of ENEMIES) {
      if (e.tier === 'reg' && e.w === wi) pool.push([e.id, 10]);
      else if (e.tier === 'reg' && e.w < wi) pool.push([e.id, 3]);
    }
    if (li >= 3 && pool.length) pool.push([pool[0][0], 3]); // denser waves later in a world
    return pool;
  },
  elitePool() {
    const wi = worldIndex(this.stage), li = (this.stage - 1) % 10 + 1;
    return ENEMIES.filter(e => e.tier === 'elite' && (e.w < wi || (e.w === wi && li >= 5))).map(e => e.id);
  },
  director(dt) {
    const li = (this.stage - 1) % 10 + 1;
    this.spawnT -= dt; this.eliteT -= dt;
    const elites = this.elitePool();
    if (elites.length && this.eliteT <= 0) {
      this.spawnEnemy(elites[Math.floor(Math.random() * elites.length)]);
      this.eliteT = Math.max(10, 26 - li);
    }
    if (li === 10 && !this.bossSpawned && this.keepHp < this.keepMax * 0.7) {
      const boss = ENEMIES.find(e => e.tier === 'boss' && e.w === worldIndex(this.stage));
      this.bossSpawned = true; this.spawnEnemy(boss.id);
      this.text(KEEP_X - 60, 160, boss.name + ' appears!', '#ff4f6b');
    }
    if (this.spawnT > 0) return;
    const pool = this.enemyPool();
    let r = Math.random() * pool.reduce((a, b) => a + b[1], 0), pick = pool[0][0];
    for (const [id, w] of pool) { r -= w; if (r <= 0) { pick = id; break; } }
    this.spawnEnemy(pick);
    if (li >= 4 && Math.random() < 0.25) this.spawnEnemy(pool[0][0]);
    const base = Math.max(1.5, 4.2 - li * 0.25);
    this.spawnT = base * (0.7 + Math.random() * 0.6);
    if (this.keepHp < this.keepMax * 0.5) this.spawnT *= 0.75;
  },

  // ---------- combat helpers ----------
  sizeOf(f) { return f.type.size || f.type.big || 1; },
  frontOf(list, side, me) {
    let best = null, bd = Infinity;
    for (const o of list) { const d = (o.x - me.x) * side; if (d > -10 && d < bd) { bd = d; best = o; } }
    return [best, bd];
  },
  damage(target, amount, toEnemy, attacker) {
    let a = amount * (1 - (target.type.armor || 0)) * (target.wardT > 0 ? 0.7 : 1);
    target.hp -= a; target.flash = 0.08;
    if (attacker) { const sz = this.sizeOf(target); this.fxAdd('star', target.x + (toEnemy ? -8 : 8) * sz, target.y - 26 * sz, { size: 16 + 6 * Math.random(), life: 0.15, rot: Math.random() * 6 }); }
    if (attacker && target.type.thorns && attacker.hp > 0) { attacker.hp -= a * target.type.thorns; attacker.flash = 0.08; }
    this.text(target.x + (Math.random() - 0.5) * 10, target.y - 62 * this.sizeOf(target), Math.round(a), toEnemy ? '#ffd23d' : '#ff8fa0');
    Sfx.hit();
  },
  applyEffects(src, target) {
    const ty = src.type;
    if (ty.slow) { target.slowF = ty.slow[0]; target.slowT = Math.max(target.slowT, ty.slow[1]); }
    if (ty.stun && !target.type.boss && target.type.tier !== 'boss') target.stunT = Math.max(target.stunT, ty.stun);
    if (ty.knock && target.type.tier !== 'boss') {
      const resist = this.sizeOf(target);
      target.x += src.side * ty.knock / resist;
      target.x = Math.max(BASTION_X + 10, Math.min(KEEP_X + 20, target.x));
    }
  },
  hitArea(x, radius, dmg, toEnemy, src) {
    const list = toEnemy ? this.enemies : this.units;
    for (const f of list) if (Math.abs(f.x - x) <= radius) { this.damage(f, dmg, toEnemy, null); if (src) this.applyEffects(src, f); }
    if (toEnemy && x + radius > KEEP_X) this.hitCastle(1, dmg * 0.5);
  },

  // healer: mend the most hurt ally in range; seer also wards allies
  trySupport(u) {
    const ty = u.type;
    let best = null, frac = 0.98;
    for (const a of this.units) {
      if (Math.abs(a.x - u.x) > ty.healRange) continue;
      const f = a.hp / a.maxHp; if (f < frac) { frac = f; best = a; }
    }
    if (!best && !ty.ward) return false;
    const heal = ty.heal * this.unitScale();
    if (best) {
      best.hp = Math.min(best.maxHp, best.hp + heal);
      u.healFx = 0.45; u.healTgt = best;
      this.fxAdd('sparkle', best.x, best.y - 50 * this.sizeOf(best), { size: 22, life: 0.6, vy: -30 });
      this.text(best.x, best.y - 66 * this.sizeOf(best), '+' + Math.round(heal), '#7dff6a');
      this.puff(best.x, best.y - 30, '#9dffb0', 3);
    }
    if (ty.ward) for (const a of this.units) if (Math.abs(a.x - u.x) <= ty.healRange) a.wardT = 3;
    return !!best;
  },

  stepFighters(list, foes, dt, side) {
    const globalSlow = side < 0 && this.freezeT > 0 ? 0.45 : 1;
    for (const u of list) {
      u.flash -= dt; u.slowT -= dt; u.stunT -= dt; u.wardT -= dt; u.healFx = (u.healFx || 0) - dt;
      u.moving = false; u.fighting = false;
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt * 3);
      if (u.stunT > 0) continue;
      const slow = globalSlow * (u.slowT > 0 ? u.slowF : 1);
      u.atkT -= dt * slow;
      const ty = u.type;
      const [foe, dist] = this.frontOf(foes, side, u);
      const castleDist = side > 0 ? KEEP_X - u.x : u.x - BASTION_X;
      const reach = ty.range + (foe ? 10 * this.sizeOf(foe) : 0);
      let target = null;
      if (foe && dist <= reach) target = foe;
      else if (castleDist <= ty.range + 4) target = 'castle';

      // supports heal on their own timer and hang back behind the front line
      if (ty.heal && u.atkT <= 0 && this.trySupport(u)) { u.atkT = ty.atk; u.swing = 1; continue; }
      if (ty.heal && !target) {
        const [ally, ad] = this.frontOf(this.units.filter(a => a !== u && !a.type.heal), 1, u);
        if (ally && ad < 70) { u.phase += dt * 2; continue; }
      }

      if (target) {
        u.fighting = true;
        if (u.atkT <= 0) {
          u.atkT = ty.atk; u.swing = 1;
          const ranged = side > 0 ? ty.proj : ty.ranged;
          if (ranged) this.shoot(u, target, side, ranged);
          else if (target === 'castle') this.hitCastle(side, u.dmg);
          else { this.damage(target, u.dmg, side > 0, u); this.applyEffects(u, target); if (ty.fire) this.puff(target.x, target.y - 20, '#ffb23d', 3); }
        }
      } else {
        u.x += side * ty.speed * dt * slow * moveFactor(ty.move, u.phase);
        u.moving = true;
        u.phase += dt * 9 * slow;
      }
    }
  },

  shoot(u, target, side, kind) {
    const tx = target === 'castle' ? (side > 0 ? KEEP_X + 20 : BASTION_X - 20) : target.x;
    const ty2 = target === 'castle' ? GROUND - 80 : GROUND - 25;
    const flat = kind === 'rail' || kind === 'quarrel';
    const speed = flat ? 620 : 260;
    const dx = tx - u.x, T = Math.max(flat ? 0.05 : 0.35, Math.abs(dx) / speed);
    const grav = flat ? 60 : 500;
    const sd = side > 0 && typeof SPRITES !== 'undefined' && SPRITES[u.type.id] && SPRITES[u.type.id].d.muzzle;
    const ox = u.x + (sd ? sd[0] : 0), oy = u.y + (sd ? sd[1] : -30 * this.sizeOf(u));
    this.shots.push({ kind, x: ox, y: oy, vx: (tx - ox) / T,
      vy: (ty2 - oy) / T - 0.5 * grav * T, dmg: u.dmg, pierce: u.type.pierce || 1,
      hit: new Set(), from: side, g: grav, src: u, splash: u.type.splash });
  },

  hitCastle(side, dmg) {
    if (side > 0) { this.keepHp -= dmg; this.fxAdd('crystal', KEEP_X + 30 + Math.random() * 60, GROUND - 120 - Math.random() * 60, { size: 14, life: 0.9, vx: -40 - Math.random() * 80, vy: -150, g: 520, vr: 9 }); this.text(KEEP_X + 40, GROUND - 150, Math.round(dmg), '#ffd23d'); }
    else { this.hp -= dmg; this.text(60, GROUND - 150, Math.round(dmg), '#ff8fa0'); }
    Sfx.hit();
  },

  stepShots(dt) {
    for (const s of this.shots) {
      if (s.dead) continue;
      if (s.stuck != null) { s.stuck -= dt; if (s.stuck <= 0) s.dead = true; continue; }
      s.vy += (s.g || 420) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const toEnemy = s.from > 0;
      const foes = toEnemy ? this.enemies : this.units;
      for (const f of foes) {
        if (s.hit.has(f) || f.hp <= 0) continue;
        const sz = this.sizeOf(f);
        if (Math.abs(f.x - s.x) < 15 * sz && s.y > f.y - 56 * sz && s.y < f.y + 2) {
          s.hit.add(f);
          if (s.splash) { this.hitArea(s.x, s.splash, s.dmg, toEnemy, s.src); this.burst(s); s.dead = true; break; }
          this.damage(f, s.dmg, toEnemy, null);
          if (s.src) this.applyEffects(s.src, f);
          this.puff(s.x, s.y, toEnemy ? '#ff3b5c' : '#38f6ff', 3);
          this.fxAdd('star', s.x, s.y, { size: s.kind === 'bolt' ? 26 : 18, life: 0.16, rot: Math.random() * 6 });
          if (--s.pierce <= 0) { s.dead = true; break; }
        }
      }
      if (s.dead) continue;
      if (toEnemy && s.x > KEEP_X + 6 && s.x < KEEP_X + 110 && s.y > GROUND - 230) {
        this.hitCastle(1, s.kind === 'bolt' ? s.dmg * 0.35 : s.dmg); s.dead = true; this.puff(s.x, s.y, '#ff3b5c', 4); continue;
      }
      if (!toEnemy && s.x < BASTION_X && s.y > GROUND - 200) { this.hitCastle(-1, s.dmg); s.dead = true; continue; }
      if (s.y >= GROUND + 4) {
        if (s.splash) { this.hitArea(s.x, s.splash, s.dmg, toEnemy, s.src); this.burst(s); s.dead = true; }
        else if (s.kind === 'bolt') { s.y = GROUND + 4; s.stuck = 1.2; this.fxAdd('dust', s.x, GROUND - 4, { size: 30, life: 0.5, vy: -12 }); } else s.dead = true;
        this.puff(s.x, GROUND, this.world.orb, 2);
      }
      if (s.x < -50 || s.x > FIELD_W + 50) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead);
  },
  burst(s) {
    const c = s.kind === 'spore' ? '#c6ff5a' : '#ffb23d';
    for (let i = 0; i < 10; i++) this.puff(s.x, s.y, c);
    this.fxAdd('boom', s.x, Math.min(s.y, GROUND - 14), { size: (s.splash || 36) * 1.3, life: 0.32, grow: 0.5 });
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
    this.stepCamera(dt / this.speed);

    this.director(dt);
    this.stepFighters(this.units, this.enemies, dt, 1);
    this.stepFighters(this.enemies, this.units, dt, -1);
    this.stepShots(dt);

    const rewardMul = Math.pow(incomeScale(this.stage), 0.8);
    this.enemies = this.enemies.filter(e => {
      if (e.hp > 0) return true;
      const r = Math.round(e.type.reward * rewardMul);
      this.gold += r; this.kills++;
      this.text(e.x, e.y - 60, '+' + r + 'c', '#ffd23d'); Sfx.coin();
      for (let i = 0; i < 8; i++) this.puff(e.x, e.y - 20, e.type.color);
      return false;
    });
    this.units = this.units.filter(u => {
      if (u.hp > 0) return true;
      for (let i = 0; i < 6; i++) this.puff(u.x, u.y - 20, ROLES[u.type.role].color);
      return false;
    });

    this.stepParticles(dt);
    if (this.keepHp <= 0) this.finish(true);
    else if (this.hp <= 0) this.finish(false);
  },

  stepParticles(dt) {
    for (const e of this.fx) { e.t += dt; e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt; }
    this.fx = this.fx.filter(e => e.t < e.life);
    for (const p of this.parts) { p.life -= dt; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
    for (const tx of this.texts) { tx.life -= dt; tx.y -= 30 * dt; }
    this.texts = this.texts.filter(tx => tx.life > 0);
  },

  finish(won) {
    const d = Save.data;
    this.keepHp = Math.max(0, this.keepHp); this.hp = Math.max(0, this.hp);
    let drops, unlocked = [];
    if (won) {
      drops = 3 + Math.ceil(this.stage * 0.6) + (this.stage === d.stage ? 2 : 0);
      if (this.stage === d.stage && d.stage < MAX_LEVEL) {
        d.stage++;
        unlocked = TROOPS.filter(t => t.unlock === d.stage);
        Save.fillSquad();
      }
      d.best = Math.max(d.best, this.stage);
      Sfx.boom(); setTimeout(() => Sfx.win(), 300);
      for (let i = 0; i < 40; i++) this.puff(KEEP_X + Math.random() * 110, GROUND - Math.random() * 230, Math.random() < 0.5 ? '#ff3b5c' : '#ff4fd8');
    } else {
      drops = 1 + Math.floor(this.kills / 8);
      Sfx.lose();
    }
    d.drops += drops;
    Save.store();
    this.result = { won, drops, unlocked, newWorld: won && unlocked.length && (d.stage - 1) % 10 === 0 };
  },

  // ---------- rendering ----------
  render(g) {
    const level = this.state === 'battle' ? this.stage : (this.previewLevel || Save.data.stage);
    const wi = worldIndex(level);
    if (this.state !== 'battle') { FIELD_W = W; KEEP_X = 830; this.camX = 0; }
    const cam = this.camX || 0;
    Draw.background(g, this.t, wi, cam);
    if (this.state !== 'battle') { this.renderMenuScene(g, wi); return; }
    g.save(); g.translate(-Math.round(cam), 0);
    Draw.keep(g, this.keepHp, this.keepMax, this.t, wi);
    Draw.bastion(g, this.hp, this.maxHp, this.aim, this.power, this.reload / this.reloadTime, this.t, wi);

    if (this.charging && this.reload >= this.reloadTime) {
      const speed = 260 + this.power * 560;
      const m0 = ballistaMuzzle(this.aim); let x = m0.x, y = m0.y;
      let vx = Math.cos(this.aim) * speed, vy = Math.sin(this.aim) * speed;
      g.fillStyle = Draw.alpha(WORLDS[wi].orb, 0.75);
      for (let i = 0; i < 22 && y < GROUND; i++) {
        for (let k = 0; k < 4; k++) { vy += 420 * 0.02; x += vx * 0.02; y += vy * 0.02; }
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }

    const all = [...this.units, ...this.enemies].sort((a, b) => a.x - b.x);
    for (const u of this.units) if (u.healFx > 0 && u.healTgt && u.healTgt.hp > 0 && Draw.healBeams) Draw.healBeams(g, u, u.healTgt, this.t);
    for (const f of all) {
      if (f.side > 0) Draw.troop(g, f.x, f.y, f.type, f.phase, f.swing, f.flash, this.t, CHAR_SCALE, f.moving, f.fighting && f.atkT > 0 && f.atkT < 0.3 ? 1 - f.atkT / 0.3 : 0, f.fighting);
      else Draw.foe(g, f.x, f.y, f.type, f.phase, f.swing, f.flash, this.t, f.moving, f.fighting && f.atkT > 0 && f.atkT < 0.3 ? 1 - f.atkT / 0.3 : 0, f.fighting);
      const sz = this.sizeOf(f);
      if (f.side < 0 && (this.freezeT > 0 || f.slowT > 0) && Draw.frozen && Draw.frozen(g, f.x, f.y - 22 * sz, 36 * sz, this.t, wi)) { /* painted ring */ }
      else if (f.side < 0 && (this.freezeT > 0 || f.slowT > 0)) { g.fillStyle = 'rgba(120,230,255,0.22)'; g.beginPath(); g.arc(f.x, f.y - 20 * sz, 18 * sz, 0, Math.PI * 2); g.fill(); }
      if (f.stunT > 0) { g.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const a = this.t * 6 + i * 2.1; g.beginPath(); g.arc(f.x + Math.cos(a) * 10, f.y - 64 * sz + Math.sin(a) * 3, 2, 0, Math.PI * 2); g.fill(); } }
      if (f.wardT > 0) { g.strokeStyle = 'rgba(216,107,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y - 26 * sz, 22 * sz, 0, Math.PI * 2); g.stroke(); }
      if (f.hp < f.maxHp) Draw.hpBar(g, f.x, f.y - 72 * sz, 28 * Math.sqrt(sz), f.hp / f.maxHp, f.side > 0 ? '#3ba8ff' : '#ff3b5c');
    }

    for (const s of this.shots) Draw.shot(g, s, this.t, wi);
    if (Draw.fx) Draw.fx(g, this.fx, wi);

    for (const p of this.parts) { g.globalAlpha = Math.max(0, p.life / 0.6); g.fillStyle = p.color; g.fillRect(p.x - 2, p.y - 2, 4, 4); }
    g.globalAlpha = 1;
    g.font = 'bold 14px Trebuchet MS'; g.textAlign = 'center';
    for (const tx of this.texts) { g.globalAlpha = Math.min(1, tx.life * 2); g.fillStyle = tx.color; g.fillText(tx.s, tx.x, tx.y); }
    g.globalAlpha = 1;
    g.restore();
    Draw.overlay(g, this.t, wi);
    this.renderMinimap(g);

    Draw.bigBar(g, 10, 48, 200, this.hp / this.maxHp, '#3ba8ff', `Castle ${Math.ceil(this.hp)} / ${this.maxHp}`);
    Draw.bigBar(g, W - 210, 48, 200, this.keepHp / this.keepMax, '#ff3b5c', `Enemy base ${Math.ceil(this.keepHp)} / ${this.keepMax}`);

    if (this.result) {
      g.fillStyle = 'rgba(5,2,12,' + Math.min(0.6, this.resultT) + ')'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.textAlign = 'center';
      g.font = 'bold 50px Trebuchet MS';
      g.fillText(this.result.won ? 'Enemy base destroyed!' : 'Your castle fell...', W / 2, 200);
      g.font = 'bold 24px Trebuchet MS';
      g.fillText(`+${this.result.drops} cores`, W / 2, 245);
      let y = 285;
      if (this.result.newWorld) { g.fillStyle = '#ffd23d'; g.fillText('New world: ' + worldOf(Save.data.stage).name, W / 2, y); y += 32; }
      for (const t of this.result.unlocked) { g.fillStyle = ROLES[t.role].color; g.fillText(`New troop: ${t.name} (${ROLES[t.role].name})`, W / 2, y); y += 30; }
      if (this.resultT > 1.2) { g.fillStyle = '#ffffff'; g.font = '18px Trebuchet MS'; g.fillText('Click to continue', W / 2, y + 10); }
    }
  },

  renderMinimap(g) {
    if (this.maxCam() <= 0) return;
    const m = this.minimapRect(), k = m.w / FIELD_W;
    g.fillStyle = 'rgba(10,14,30,0.55)'; g.beginPath(); g.roundRect(m.x - 4, m.y - 4, m.w + 8, m.h + 8, 6); g.fill();
    g.fillStyle = 'rgba(59,168,255,0.9)'; g.fillRect(m.x, m.y, 6, m.h);
    g.fillStyle = 'rgba(255,59,92,0.9)'; g.fillRect(m.x + m.w - 6, m.y, 6, m.h);
    for (const u of this.units) { g.fillStyle = '#7fe3ff'; g.fillRect(m.x + u.x * k - 1, m.y + 4, 2, m.h - 8); }
    for (const e of this.enemies) { g.fillStyle = '#ff6b7f'; g.fillRect(m.x + e.x * k - 1, m.y + 4, 2, m.h - 8); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(m.x + this.camX * k, m.y - 2, W * k, m.h + 4);
  },

  renderMenuScene(g, wi) {
    Draw.keep(g, 1, 1, this.t, wi);
    Draw.bastion(g, 1, 1, -0.3 + Math.sin(this.t) * 0.15, 0, 1, this.t, wi);
    const troops = TROOPS.filter(t => t.w === wi), foes = ENEMIES.filter(e => e.w === wi && e.tier !== 'boss');
    troops.forEach((ty, i) => Draw.troop(g, 170 + ((this.t * 40 + i * 90) % 300), GROUND, ty, this.t * 9 + i, 0, 0, this.t));
    foes.forEach((ty, i) => Draw.foe(g, 800 - ((this.t * 35 + i * 100) % 280), GROUND, ty, this.t * 9 + i, 0, 0, this.t));
    Draw.overlay(g, this.t, wi);
  },
};
