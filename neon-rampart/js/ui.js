// Menus, HUD, input and the main loop.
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
    wrap.dataset.scale = s;
  }
  window.addEventListener('resize', fit); fit();

  function show(id) {
    ['menu', 'shop', 'pausePanel'].forEach(p => $(p).classList.toggle('hidden', p !== id));
    $('hud').classList.toggle('hidden', !(Game.state === 'battle' && (id === null || id === 'pausePanel')));
  }

  // ---- HUD buttons ----
  const unitBtns = UNIT_TYPES.map((ty, i) => {
    const b = document.createElement('button'); b.className = 'ubtn';
    const ic = document.createElement('canvas'); ic.width = 40; ic.height = 40;
    const ig = ic.getContext('2d'); ig.fillStyle = '#0b0618'; ig.fillRect(0, 0, 40, 40); Draw.hero(ig, 20, 38, ty, 0.6, 0, 0, ty.big ? 0.5 : 0.7, 0);
    b.innerHTML = `<span class="key">${i + 1}</span>`;
    b.appendChild(ic);
    b.insertAdjacentHTML('beforeend', `<span>${ty.name}</span><span class="cost">${ty.cost}c</span><div class="cd"></div>`);
    b.addEventListener('pointerdown', e => { e.stopPropagation(); Sfx.unlock(); Game.spawnUnit(i); });
    $('unitBtns').appendChild(b);
    return b;
  });
  const spellBtns = SPELLS.map((sp, i) => {
    const b = document.createElement('button'); b.className = 'sbtn ink';
    b.title = sp.desc;
    b.innerHTML = `<span class="key" style="position:absolute;top:1px;left:4px;font-size:11px;opacity:.6">${sp.key}</span>${sp.name}<br><small>${sp.mana} energy</small><div class="cd" style="position:absolute;left:0;bottom:0;width:100%;background:rgba(0,0,0,.45)"></div>`;
    b.addEventListener('pointerdown', e => { e.stopPropagation(); Sfx.unlock(); Game.castSpell(i); });
    $('spellBtns').appendChild(b);
    return b;
  });

  function refreshHud() {
    $('goldTxt').textContent = Math.floor(Game.gold);
    $('manaTxt').textContent = Math.floor(Game.mana) + ' / ' + Game.maxMana;
    $('waveLabel').textContent = 'Stage ' + Game.stage;
    UNIT_TYPES.forEach((ty, i) => {
      const b = unitBtns[i];
      const locked = Math.max(Save.data.stage, Game.stage) < ty.unlock;
      b.style.display = locked ? 'none' : '';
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

  // ---- shop ----
  function renderShop(title) {
    const d = Save.data;
    $('shopTitle').textContent = title || 'Workshop';
    $('dropsTxt').textContent = d.drops;
    $('nextBtn').textContent = `Play stage ${d.stage}`;
    const list = $('shopList'); list.innerHTML = '';
    UPGRADES.forEach(u => {
      const lvl = d.up[u.id], maxed = lvl >= u.max, cost = upgradeCost(u, lvl);
      const el = document.createElement('div'); el.className = 'item';
      el.innerHTML = `<div><div class="name">${u.name} <span class="lvl">${lvl}/${u.max}</span></div><div>${u.desc(lvl)}</div></div>`;
      const b = document.createElement('button');
      b.textContent = maxed ? 'Max' : `${cost} cores`;
      b.disabled = maxed || d.drops < cost;
      b.addEventListener('click', () => {
        if (d.drops < cost || maxed) return;
        d.drops -= cost; d.up[u.id]++; Save.store(); Sfx.buy(); renderShop(title);
      });
      el.appendChild(b); list.appendChild(el);
    });
    // replay older stages
    if (d.stage > 2) {
      const el = document.createElement('div'); el.className = 'item'; el.style.gridColumn = '1 / -1';
      el.innerHTML = `<div><div class="name">Replay a cleared stage</div><div>Farm cores on earlier stages.</div></div>`;
      const sel = document.createElement('select');
      for (let s = 1; s < d.stage; s++) sel.add(new Option('Stage ' + s, s));
      sel.value = d.stage - 1;
      const b = document.createElement('button'); b.textContent = 'Play';
      b.addEventListener('click', () => startStage(+sel.value));
      const box = document.createElement('div'); box.append(sel, b); el.appendChild(box); list.appendChild(el);
    }
  }

  function startStage(s) { Sfx.unlock(); Game.start(s); show(null); }

  $('playBtn').addEventListener('click', () => {
    Sfx.unlock();
    if (Save.data.stage === 1 && Save.data.drops === 0) startStage(1);
    else { Game.state = 'menu'; renderShop(); show('shop'); }
  });
  $('resetBtn').addEventListener('click', () => {
    if (confirm('Erase all progress?')) { Save.reset(); }
  });
  $('nextBtn').addEventListener('click', () => startStage(Save.data.stage));
  $('menuBtn').addEventListener('click', () => { Game.state = 'menu'; show('menu'); });
  $('pauseBtn').addEventListener('click', togglePause);
  $('resumeBtn').addEventListener('click', togglePause);
  $('quitBtn').addEventListener('click', () => { Game.paused = false; Game.state = 'menu'; renderShop(); show('shop'); });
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
    if (Game.state === 'battle' && Game.result && Game.resultT > 1.2) { Game.state = 'menu'; renderShop(Game.result.won ? 'Victory! Workshop' : 'Regroup in the workshop'); show('shop'); return; }
    if (Game.paused) return;
    canvas.setPointerCapture(e.pointerId);
    Game.beginCharge(...toStage(e));
  });
  canvas.addEventListener('pointermove', e => { if (Game.charging) Game.aimAt(...toStage(e)); });
  canvas.addEventListener('pointerup', () => Game.release());
  canvas.addEventListener('pointercancel', () => { Game.charging = false; Game.power = 0; });

  // ---- keyboard ----
  let spaceDown = false;
  window.addEventListener('keydown', e => {
    if (Game.state !== 'battle') return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '4') Game.spawnUnit(+k - 1);
    else if (k === 'q') Game.castSpell(0);
    else if (k === 'w') Game.castSpell(1);
    else if (k === 'e') Game.castSpell(2);
    else if (k === 'p' || k === 'escape') togglePause();
    else if (k === 'f') toggleSpeed();
    else if (k === 'm') Sfx.toggle();
    else if (k === 'arrowup') Game.aim = Math.max(-1.45, Game.aim - 0.05);
    else if (k === 'arrowdown') Game.aim = Math.min(0.9, Game.aim + 0.05);
    else if (k === ' ' && !spaceDown) { spaceDown = true; if (!Game.paused && !Game.result) { Game.charging = true; Game.power = 0.15; } e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; Game.release(); } });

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

  window.NeonRampart = { Game, Save }; // handy for debugging
})();
