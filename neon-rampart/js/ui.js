// Menus, squad picker, HUD, input and the main loop.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('game'), g = canvas.getContext('2d');
  const wrap = $('wrap');
  Save.load();

  // ---- scale the 960x540 stage to fit the window ----
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    wrap.style.transform = `scale(${s}) translate(-50%, -50%)`;
    wrap.style.transformOrigin = '0 0';
  }
  window.addEventListener('resize', fit); fit();

  function show(id) {
    ['menu', 'shop', 'pausePanel'].forEach(p => $(p).classList.toggle('hidden', p !== id));
    $('hud').classList.toggle('hidden', !(Game.state === 'battle' && (id === null || id === 'pausePanel')));
  }

  // small canvas portrait of a troop, drawn in its world's style
  function troopIcon(ty, size = 40, locked = false) {
    const ic = document.createElement('canvas'); ic.width = size; ic.height = size;
    const ig = ic.getContext('2d');
    ig.fillStyle = ['#cfe8ff', '#0b0618', '#fff1f8', '#1e2e30', '#2a1a18', '#1a0f2e'][ty.w]; ig.fillRect(0, 0, size, size);
    const sc = (size / 40) * (ty.big ? 0.72 / ty.big : 0.72);
    const sp = typeof spriteOf === 'function' && spriteOf(ty);
    if (sp) { // painted sprite: fit the idle pose into the icon
      const im = sp.img.idle, f = Math.min((size - 4) / im.width, (size - 4) / im.height);
      ig.drawImage(im, (size - im.width * f) / 2, size - 2 - im.height * f, im.width * f, im.height * f);
    } else Draw.troop(ig, size / 2 - 2, size - 3, ty, 0.6, 0, 0, 0, sc, false);
    if (locked) { ig.fillStyle = 'rgba(0,0,0,0.75)'; ig.fillRect(0, 0, size, size); }
    return ic;
  }

  // ---- HUD (rebuilt for each battle from the chosen squad) ----
  let unitBtns = [];
  function buildUnitBar() {
    const box = $('unitBtns'); box.innerHTML = '';
    unitBtns = Game.squad.map((ty, i) => {
      const b = document.createElement('button'); b.className = 'ubtn';
      b.style.borderColor = ROLES[ty.role].color;
      b.innerHTML = `<span class="key">${(i + 1) % 10}</span>`;
      b.appendChild(troopIcon(ty, 36));
      b.insertAdjacentHTML('beforeend', `<span class="nm">${ty.name}</span><span class="cost">${ty.cost}</span><div class="cd"></div>`);
      b.title = `${ty.name}: ${ROLES[ty.role].name}`;
      b.addEventListener('pointerdown', e => { e.stopPropagation(); Sfx.unlock(); Game.spawnUnit(i); });
      box.appendChild(b);
      return b;
    });
  }
  const spellBtns = SPELLS.map((sp, i) => {
    const b = document.createElement('button'); b.className = 'sbtn ink';
    b.title = sp.desc;
    b.innerHTML = `<span class="key">${sp.key}</span><img class="ico" src="img/icons/${sp.id}.png" alt="">${sp.name}<br><small>${sp.mana} energy</small><div class="cd"></div>`;
    b.addEventListener('pointerdown', e => { e.stopPropagation(); Sfx.unlock(); Game.castSpell(i); });
    $('spellBtns').appendChild(b);
    return b;
  });

  function refreshHud() {
    $('goldTxt').textContent = Math.floor(Game.gold);
    $('manaTxt').textContent = Math.floor(Game.mana) + ' / ' + Game.maxMana;
    $('waveLabel').textContent = `Level ${Game.stage} · ${Game.world.name}`;
    Game.squad.forEach((ty, i) => {
      const b = unitBtns[i];
      b.disabled = Game.gold < ty.cost || Game.unitCd[i] > 0 || !!Game.result;
      b.querySelector('.cd').style.height = (Game.unitCd[i] / ty.cd * 100) + '%';
    });
    SPELLS.forEach((sp, i) => {
      const b = spellBtns[i], lvl = Save.data.up[sp.id];
      b.style.display = lvl ? '' : 'none';
      b.disabled = Game.mana < sp.mana || Game.spellCd[i] > 0 || !!Game.result;
      b.querySelector('.cd').style.height = (Game.spellCd[i] / 4 * 100) + '%';
    });
  }

  // ---- squad picker + upgrades screen ----
  let tab = 'squad', selLevel = null;
  function setTab(t) {
    tab = t;
    $('tabSquad').classList.toggle('on', t === 'squad'); $('tabShop').classList.toggle('on', t === 'shop');
    $('squadList').classList.toggle('hidden', t !== 'squad'); $('shopList').classList.toggle('hidden', t !== 'shop');
  }
  $('tabSquad').addEventListener('click', () => setTab('squad'));
  $('tabShop').addEventListener('click', () => setTab('shop'));

  function renderSquad() {
    const d = Save.data, list = $('squadList'); list.innerHTML = '';
    $('squadCount').textContent = `${d.squad.length}/${SQUAD_SIZE}`;
    // role balance of the current squad
    const counts = {}; d.squad.forEach(id => { const r = TROOP_BY_ID[id].role; counts[r] = (counts[r] || 0) + 1; });
    const bal = document.createElement('div'); bal.className = 'balance';
    bal.innerHTML = Object.entries(ROLES).map(([k, r]) => `<span class="role" style="background:${r.color}">${r.name} ${counts[k] || 0}</span>`).join(' ');
    list.appendChild(bal);
    WORLDS.forEach((w, wi) => {
      const row = document.createElement('div'); row.className = 'worldRow';
      row.innerHTML = `<div class="wname" style="color:${w.ui}">${w.name}<small>Levels ${wi * 10 + 1}-${wi * 10 + 10}</small></div>`;
      TROOPS.filter(t => t.w === wi).forEach(ty => {
        const unlocked = Save.unlocked(ty.id), inSquad = d.squad.includes(ty.id);
        const card = document.createElement('button');
        card.className = 'tcard' + (inSquad ? ' in' : '') + (unlocked ? '' : ' locked');
        card.style.borderColor = unlocked ? ROLES[ty.role].color : '#555';
        card.appendChild(troopIcon(ty, 44, !unlocked));
        const info = document.createElement('div'); info.className = 'tinfo';
        info.innerHTML = unlocked
          ? `<b>${ty.name}</b><span class="role" style="background:${ROLES[ty.role].color}">${ROLES[ty.role].name}</span><small>${ty.cost}c · HP ${ty.hp} · DMG ${ty.dmg}${ty.heal ? ' · Heal ' + ty.heal : ''}</small>`
          : `<b>???</b><small>Unlocks at level ${ty.unlock}</small>`;
        card.appendChild(info);
        if (unlocked) card.addEventListener('click', () => { Save.toggleSquad(ty.id); Sfx.buy(); renderSquad(); });
        row.appendChild(card);
      });
      list.appendChild(row);
    });
  }

  function renderShop(title) {
    const d = Save.data;
    $('shopTitle').textContent = title || 'Prepare for battle';
    $('dropsTxt').textContent = d.drops;
    // level selector: next level plus every cleared level
    const sel = $('levelSel'); sel.innerHTML = '';
    for (let s = d.stage; s >= 1; s--) sel.add(new Option(s === d.stage ? `Level ${s} (next)` : `Replay level ${s}`, s));
    sel.value = selLevel && selLevel <= d.stage ? selLevel : d.stage;
    selLevel = +sel.value;
    updateLevelInfo();
    const list = $('shopList'); list.innerHTML = '';
    UPGRADES.forEach(u => {
      const lvl = d.up[u.id], maxed = lvl >= u.max, cost = upgradeCost(u, lvl);
      const el = document.createElement('div'); el.className = 'item';
      el.innerHTML = `<img class="upico" src="img/icons/${u.id}.png" alt=""><div class="grow"><div class="name">${u.name} <span class="lvl">${lvl}/${u.max}</span></div><div>${u.desc(lvl)}</div></div>`;
      const b = document.createElement('button');
      b.innerHTML = maxed ? 'Max' : `${cost} <img class="ico" src="img/icons/cores.png" alt="cores">`;
      b.disabled = maxed || d.drops < cost;
      b.addEventListener('click', () => {
        if (d.drops < cost || maxed) return;
        d.drops -= cost; d.up[u.id]++; Save.store(); Sfx.buy(); renderShop(title);
      });
      el.appendChild(b); list.appendChild(el);
    });
    renderSquad();
    setTab(tab);
  }
  function updateLevelInfo() {
    const w = worldOf(selLevel);
    $('levelInfo').innerHTML = `<b style="color:${w.ui}">${w.name}</b> · Level ${selLevel}`;
    $('nextBtn').textContent = `Play level ${selLevel}`;
    Game.previewLevel = selLevel;
  }
  $('levelSel').addEventListener('change', e => { selLevel = +e.target.value; updateLevelInfo(); });

  function startStage(s) {
    if (!Save.data.squad.length) { setTab('squad'); return; }
    Sfx.unlock(); Game.start(s); buildUnitBar(); show(null);
  }
  function openShop(title) { Game.state = 'menu'; selLevel = Save.data.stage; renderShop(title); show('shop'); }

  $('playBtn').addEventListener('click', () => { Sfx.unlock(); openShop(); });
  $('resetBtn').addEventListener('click', () => { if (confirm('Erase all progress?')) { Save.reset(); Game.previewLevel = 1; } });
  $('nextBtn').addEventListener('click', () => startStage(selLevel || Save.data.stage));
  $('menuBtn').addEventListener('click', () => { Game.state = 'menu'; show('menu'); });
  $('pauseBtn').addEventListener('click', togglePause);
  $('resumeBtn').addEventListener('click', togglePause);
  $('quitBtn').addEventListener('click', () => { Game.paused = false; openShop(); });
  $('speedBtn').addEventListener('click', toggleSpeed);

  function togglePause() {
    if (Game.state !== 'battle' || Game.result) return;
    Game.paused = !Game.paused; show(Game.paused ? 'pausePanel' : null);
  }
  function toggleSpeed() { Game.speed = Game.speed === 1 ? 2 : 1; $('speedBtn').textContent = Game.speed + 'x'; }

  // ---- pointer aiming ----
  function toStage(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }
  canvas.addEventListener('pointerdown', e => {
    Sfx.unlock();
    if (Game.state === 'battle' && Game.result && Game.resultT > 1.2) {
      const r = Game.result;
      openShop(r.won ? (r.unlocked.length ? 'New troop unlocked!' : 'Victory!') : 'Regroup and try again');
      if (r.unlocked.length) setTab('squad');
      return;
    }
    if (Game.paused) return;
    const [sx, sy] = toStage(e);
    if (Game.state === 'battle' && Game.minimapHit(sx, sy)) { mapDrag = true; canvas.setPointerCapture(e.pointerId); return; }
    canvas.setPointerCapture(e.pointerId);
    Game.beginCharge(sx + Game.camX, sy);
  });
  let mapDrag = false;
  canvas.addEventListener('pointermove', e => {
    const [sx, sy] = toStage(e);
    if (mapDrag) { Game.minimapHit(sx, Game.minimapRect().y); return; }
    if (Game.charging) Game.aimAt(sx + Game.camX, sy);
    // scroll when the pointer rests near the left or right edge
    Game.edge = Game.state === 'battle' && e.pointerType === 'mouse' ? (sx < 28 ? -1 : sx > W - 28 ? 1 : 0) : 0;
  });
  canvas.addEventListener('pointerleave', () => { Game.edge = 0; });
  canvas.addEventListener('wheel', e => { if (Game.state === 'battle') { Game.camX = Math.max(0, Math.min(Game.maxCam(), Game.camX + (e.deltaX || e.deltaY))); e.preventDefault(); } }, { passive: false });
  canvas.addEventListener('pointerup', () => { if (mapDrag) { mapDrag = false; return; } Game.release(); });
  canvas.addEventListener('pointercancel', () => { Game.charging = false; Game.power = 0; });

  // ---- keyboard ----
  let spaceDown = false;
  window.addEventListener('keydown', e => {
    if (Game.state !== 'battle') return;
    const k = e.key.toLowerCase();
    if (k >= '0' && k <= '9') Game.spawnUnit(k === '0' ? 9 : +k - 1);
    else if (k === 'q') Game.castSpell(0);
    else if (k === 'w') Game.castSpell(1);
    else if (k === 'e') Game.castSpell(2);
    else if (k === 'p' || k === 'escape') togglePause();
    else if (k === 'f') toggleSpeed();
    else if (k === 'm') Sfx.toggle();
    else if (k === 'arrowup') Game.aim = Math.max(-1.45, Game.aim - 0.05);
    else if (k === 'arrowdown') Game.aim = Math.min(0.9, Game.aim + 0.05);
    else if (k === 'arrowleft' || k === 'a') Game.camV = -1;
    else if (k === 'arrowright' || k === 'd') Game.camV = 1;
    else if (k === ' ' && !spaceDown) { spaceDown = true; if (!Game.paused && !Game.result) { Game.charging = true; Game.power = 0.15; } e.preventDefault(); }
  });
  window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (k === ' ') { spaceDown = false; Game.release(); }
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) Game.camV = 0;
  });

  // ---- main loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (Game.state === 'battle') { Game.update(dt); refreshHud(); }
    else Game.t += dt;
    Game.render(g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  show('menu');

  window.NeonRampart = { Game, Save, buildUnitBar }; // handy for debugging
})();
