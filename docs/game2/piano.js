/* Piano Typing — catch the falling letters by typing them */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  Kit.topbar([{ label: 'Piano Typing' }]);

  const ROWS = { upper: 'QWERTYUIOP', middle: 'ASDFGHJKL', lower: 'ZXCVBNM' };
  const ROW_COLOR = { upper: '#8b5cf6', middle: '#3b82f6', lower: '#ec4899', digit: '#f97316' };
  const ROW_OF = {}; for (const [r, s] of Object.entries(ROWS)) for (const ch of s) ROW_OF[ch] = r;
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function noteFor(ch) {
    const r = ROW_OF[ch];
    if (!r) return 7 + (ch.charCodeAt(0) % 5);
    const i = ROWS[r].indexOf(ch);
    return PENTA[i] + (r === 'upper' ? 7 : r === 'middle' ? 0 : -7);
  }

  const canvas = $('board'), c = canvas.getContext('2d');
  const Wd = canvas.width, H = canvas.height, LINE = H - 46, SIZE = 56;

  // --------------------------------------------------------------- keyboard
  const keyEls = {};
  $('keyboard').innerHTML = Object.entries(ROWS).map(([r, s], ri) =>
    `<div class="krow">${[...s].map((ch) =>
      `<div class="key ${ch === 'F' || ch === 'J' ? 'home' : ''}" data-k="${ch}" style="--c:${ROW_COLOR[r]}">${ch}</div>`).join('')}</div>`).join('');
  document.querySelectorAll('.key').forEach((k) => (keyEls[k.dataset.k] = k));
  function flashKey(ch, cls) {
    const k = keyEls[ch]; if (!k) return;
    k.classList.remove('hit', 'miss'); void k.offsetWidth; k.classList.add(cls);
    setTimeout(() => k.classList.remove(cls), 160);
  }
  function keyX(ch) { // x (canvas units) of the key on the on-screen keyboard
    const k = keyEls[ch]; if (!k) return null;
    const kr = k.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    if (!cr.width) return null;
    const x = ((kr.left + kr.width / 2) - cr.left) * (Wd / cr.width);
    return Math.max(SIZE / 2 + 4, Math.min(Wd - SIZE / 2 - 4, x));
  }

  // --------------------------------------------------------------- settings
  const settings = { mode: Kit.store.get('piano:mode', 'middle'), speed: Kit.store.get('piano:speed', 3), rate: Kit.store.get('piano:rate', 30) };
  $('custom-text').value = Kit.store.get('piano:custom', 'The quick brown fox jumps over the lazy dog.');
  $('speed').value = settings.speed; $('rate').value = settings.rate;
  const pxPerSec = () => (40 + settings.speed * 22) * state.boost;
  function syncSettings() {
    [...$('mode').children].forEach((b) => b.classList.toggle('active', b.dataset.v === settings.mode));
    $('speed-out').textContent = ['', 'Snail 🐌', 'Very slow', 'Slow', 'Easy', 'Medium', 'Quick', 'Fast', 'Very fast', 'Super', 'Rocket 🚀'][settings.speed];
    $('rate-out').textContent = settings.rate;
    $('custom-card').classList.toggle('hidden', settings.mode !== 'custom'); Kit.refit && Kit.refit();
    const letters = lettersForMode();
    Object.entries(keyEls).forEach(([ch, k]) => k.classList.toggle('on', letters.includes(ch)));
    renderTextProgress();
  }
  $('mode').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (state.running) { Kit.toast('Finish or pause this game to change mode'); return; }
    settings.mode = b.dataset.v; Kit.store.set('piano:mode', settings.mode); syncSettings(); b.blur();
  });
  $('speed').addEventListener('input', (e) => { settings.speed = +e.target.value; Kit.store.set('piano:speed', settings.speed); syncSettings(); });
  $('rate').addEventListener('input', (e) => { settings.rate = +e.target.value; Kit.store.set('piano:rate', settings.rate); syncSettings(); });
  $('custom-text').addEventListener('input', (e) => { Kit.store.set('piano:custom', e.target.value); buildText(); renderTextProgress(); });

  function lettersForMode() {
    if (settings.mode === 'all' || settings.mode === 'keyboard') return ROWS.upper + ROWS.middle + ROWS.lower;
    if (settings.mode === 'custom') return [...new Set(text.chars.map((x) => x.ch))].join('');
    return ROWS[settings.mode];
  }

  // ------------------------------------------------------------ custom text
  const text = { raw: '', chars: [] }; // chars: [{ch, idx}] typeable characters with index in raw
  function buildText() {
    text.raw = $('custom-text').value.trim().replace(/\s+/g, ' ');
    text.chars = [];
    [...text.raw].forEach((ch, idx) => { const u = ch.toUpperCase(); if (/[A-Z0-9]/.test(u)) text.chars.push({ ch: u, idx }); });
  }
  function renderTextProgress() {
    const el = $('text-progress');
    if (settings.mode !== 'custom') { el.innerHTML = ''; return; }
    if (!text.chars.length) { el.innerHTML = '<span class="todo">Type some text above to practise.</span>'; return; }
    const cur = state.running || state.textIndex > 0 ? state.textIndex : 0;
    const curIdx = cur < text.chars.length ? text.chars[cur].idx : text.raw.length;
    el.innerHTML = `<span class="done">${Kit.esc(text.raw.slice(0, curIdx))}</span>` +
      (curIdx < text.raw.length ? `<span class="now">${Kit.esc(text.raw[curIdx])}</span><span class="todo">${Kit.esc(text.raw.slice(curIdx + 1))}</span>` : '');
    document.querySelectorAll('.key.target').forEach((k) => k.classList.remove('target'));
    if (state.running && cur < text.chars.length && keyEls[text.chars[cur].ch]) keyEls[text.chars[cur].ch].classList.add('target');
  }

  // ------------------------------------------------------------------ state
  const MAX_LIVES = 5;
  const state = {
    running: false, paused: false, tiles: [], particles: [], score: 0, lives: MAX_LIVES, combo: 0, bestCombo: 0,
    hits: 0, misses: 0, spawnT: 0, boost: 1, textIndex: 0, nextSeq: 0, lastLetter: '',
  };

  function newGame() {
    buildText();
    if (settings.mode === 'custom' && !text.chars.length) { Kit.toast('Type some text first ✏️', 'bad'); $('custom-text').focus(); return; }
    Object.assign(state, { running: true, paused: false, tiles: [], particles: [], score: 0, lives: MAX_LIVES, combo: 0, bestCombo: 0, hits: 0, misses: 0, spawnT: 0.6, boost: 1, textIndex: 0, nextSeq: 0 });
    $('overlay').classList.add('hidden');
    $('start-btn').textContent = '🔄 Restart'; $('pause-btn').disabled = false; $('pause-btn').textContent = '⏸ Pause';
    $('custom-text').disabled = true;
    hud(); renderTextProgress(); Kit.sound.tap();
    document.activeElement && document.activeElement.blur();
  }

  function endGame(won) {
    state.running = false;
    $('pause-btn').disabled = true; $('start-btn').textContent = '▶ Play again'; $('custom-text').disabled = false;
    const total = state.hits + state.misses;
    const acc = total ? Math.round((state.hits / total) * 100) : 0;
    const stars = acc >= 95 ? 3 : acc >= 80 ? 2 : acc >= 50 ? 1 : 0;
    Kit.results({
      gameId: 'piano', won: won || state.hits >= 20, score: state.score, stars,
      title: won ? 'Text complete!' : 'Game over', emoji: won ? '🎼' : '🎹',
      lines: [`Letters caught: <b>${state.hits}</b> · Accuracy: <b>${acc}%</b>`, `Best combo: <b>${state.bestCombo}</b>`],
      actions: [{ label: '▶ Play again', cls: 'purple', onClick: newGame }, { label: 'Close', cls: 'ghost', onClick: () => showOverlay('🎹', 'Play again?', 'Pick a mode and press Start.', '▶ Start') }],
    });
    document.querySelectorAll('.key.target').forEach((k) => k.classList.remove('target'));
  }

  function togglePause(force) {
    if (!state.running) return;
    state.paused = force !== undefined ? force : !state.paused;
    $('pause-btn').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
    if (state.paused) showOverlay('⏸️', 'Paused', 'Press <span class="kbd">Esc</span> or Resume to continue.', '▶ Resume');
    else $('overlay').classList.add('hidden');
  }
  function showOverlay(e, t, p, b) {
    $('overlay-emoji').textContent = e; $('overlay-title').textContent = t; $('overlay-text').innerHTML = p; $('overlay-btn').textContent = b;
    $('overlay').classList.remove('hidden');
  }
  $('overlay-btn').onclick = () => (state.running ? togglePause(false) : newGame());
  $('start-btn').onclick = newGame;
  $('pause-btn').onclick = () => { togglePause(); $('pause-btn').blur(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
  window.addEventListener('blur', () => { if (state.running && !state.paused) togglePause(true); });

  function hud() {
    $('score').textContent = state.score;
    $('lives').textContent = Kit.hearts(state.lives, MAX_LIVES);
    $('combo').textContent = state.combo;
    const total = state.hits + state.misses;
    $('accuracy').textContent = total ? Math.round((state.hits / total) * 100) + '%' : '–';
  }

  // --------------------------------------------------------------- spawning
  const LANES = 9;
  function spawn() {
    let ch, seq = null;
    if (settings.mode === 'custom') {
      if (state.nextSeq >= text.chars.length) return;
      seq = state.nextSeq++; ch = text.chars[seq].ch;
    } else {
      const pool = lettersForMode();
      do { ch = Kit.pick([...pool]); } while (pool.length > 2 && ch === state.lastLetter);
    }
    state.lastLetter = ch;
    let x = settings.mode === 'keyboard' ? keyX(ch) : null;
    if (x === null) {
      const laneW = (Wd - 80) / LANES;
      const free = [...Array(LANES).keys()].filter((l) => !state.tiles.some((t) => t.lane === l && t.y < SIZE * 2.2));
      const lane = free.length ? Kit.pick(free) : Kit.rand(0, LANES - 1);
      x = 40 + laneW * lane + laneW / 2;
      state.tiles.push(makeTile(ch, x, seq, lane));
    } else state.tiles.push(makeTile(ch, x, seq, -1));
  }
  const makeTile = (ch, x, seq, lane) => ({ ch, x, y: -SIZE / 2, seq, lane, state: 'fall', t: 0, color: ROW_COLOR[ROW_OF[ch]] || ROW_COLOR.digit, wob: Math.random() * 6 });

  // ------------------------------------------------------------------ input
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Escape') { togglePause(); return; }
    if (e.key === 'Enter' && !state.running) { newGame(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (e.key === ' ') { e.preventDefault(); if (!state.running) newGame(); else if (state.paused) togglePause(false); return; }
    if (!state.running || state.paused) return;
    const ch = e.key.toUpperCase();
    if (!/[A-Z0-9]/.test(ch)) return;
    press(ch);
  });

  function press(ch) {
    let tile = null;
    if (settings.mode === 'custom') {
      tile = state.tiles.find((t) => t.state === 'fall' && t.seq === state.textIndex && t.ch === ch);
    } else {
      for (const t of state.tiles) if (t.state === 'fall' && t.ch === ch && (!tile || t.y > tile.y)) tile = t;
    }
    if (tile) {
      tile.state = 'hit'; tile.t = 0;
      state.hits++; state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo);
      const pts = 10 + Math.min(20, state.combo) + Math.round((1 - tile.y / LINE) * 10);
      state.score += pts;
      Kit.sound.note(noteFor(ch));
      flashKey(ch, 'hit'); burst(tile.x, tile.y, tile.color);
      if (settings.mode === 'custom') { state.textIndex = tile.seq + 1; renderTextProgress(); }
      if (state.hits % 15 === 0) { state.boost *= 1.08; Kit.toast('🚀 Speed up!', 'good'); }
      if (state.combo > 0 && state.combo % 10 === 0) Kit.toast(`🔥 ${state.combo} combo!`, 'good');
    } else {
      state.misses++; state.combo = 0;
      flashKey(ch, 'miss'); Kit.sound.tone(150, 0.08, 'square', 0.05);
    }
    hud();
  }

  // -------------------------------------------------------------- particles
  function burst(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 180;
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.7, color, note: i < 2 });
    }
  }

  // ------------------------------------------------------------------- loop
  function update(dt) {
    state.spawnT -= dt;
    const interval = 60 / settings.rate;
    if (state.spawnT <= 0) {
      if (settings.mode !== 'custom' || state.tiles.filter((t) => t.state === 'fall').length < 5) spawn();
      state.spawnT = interval;
    }
    const v = pxPerSec();
    for (const t of state.tiles) {
      t.t += dt;
      if (t.state === 'fall') {
        t.y += v * dt;
        if (t.y + SIZE / 2 >= LINE) {
          t.state = 'miss'; t.t = 0; state.lives--; state.combo = 0; state.misses++;
          Kit.sound.bad(); flashKey(t.ch, 'miss'); Kit.shake(canvas.parentElement);
          if (settings.mode === 'custom' && t.seq >= state.textIndex) { state.textIndex = t.seq + 1; renderTextProgress(); }
          hud();
          if (state.lives <= 0) { endGame(false); return; }
        }
      }
    }
    state.tiles = state.tiles.filter((t) => t.state === 'fall' || t.t < 0.45);
    if (settings.mode === 'custom' && state.nextSeq >= text.chars.length && !state.tiles.some((t) => t.state === 'fall')) {
      endGame(true);
    }
  }

  function draw(now) {
    // background: soft music-sheet stripes
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f5f3ff'); g.addColorStop(1, '#ede9fe');
    c.fillStyle = g; c.fillRect(0, 0, Wd, H);
    c.strokeStyle = 'rgba(139,92,246,.10)'; c.lineWidth = 2;
    for (let i = 1; i <= 5; i++) { c.beginPath(); c.moveTo(0, i * 62); c.lineTo(Wd, i * 62); c.stroke(); }

    // danger line
    const pulse = 0.5 + 0.5 * Math.sin(now / 300);
    c.fillStyle = `rgba(236,72,153,${0.08 + pulse * 0.06})`; c.fillRect(0, LINE, Wd, H - LINE);
    c.strokeStyle = '#ec4899'; c.lineWidth = 4; c.setLineDash([14, 10]);
    c.beginPath(); c.moveTo(0, LINE); c.lineTo(Wd, LINE); c.stroke(); c.setLineDash([]);

    // tiles
    for (const t of state.tiles) {
      let scale = 1, alpha = 1, color = t.color, dx = 0;
      if (t.state === 'hit') { scale = 1 + t.t * 2; alpha = 1 - t.t / 0.45; }
      if (t.state === 'miss') { color = '#ef4444'; alpha = 1 - t.t / 0.45; dx = Math.sin(t.t * 60) * 5; }
      if (t.state === 'fall') dx = Math.sin(now / 400 + t.wob) * 3;
      const next = settings.mode === 'custom' && t.seq === state.textIndex && t.state === 'fall';
      const s = SIZE * scale;
      c.save(); c.globalAlpha = Math.max(0, alpha);
      c.translate(t.x + dx, t.y);
      c.shadowColor = 'rgba(31,37,71,.25)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      Kit.roundRect(c, -s / 2, -s / 2, s, s, 16 * scale); c.fillStyle = color; c.fill();
      c.shadowColor = 'transparent';
      Kit.roundRect(c, -s / 2 + 5, -s / 2 + 4, s - 10, s * 0.35, 10 * scale); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill();
      if (next) { c.lineWidth = 5; c.strokeStyle = '#facc15'; Kit.roundRect(c, -s / 2 - 3, -s / 2 - 3, s + 6, s + 6, 18); c.stroke(); }
      c.fillStyle = '#fff'; c.font = `700 ${30 * scale}px Fredoka, Nunito, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.ch, 0, 2);
      c.restore();
    }

    // particles (some are little music notes)
    for (const p of state.particles) {
      c.globalAlpha = Math.max(0, p.life / 0.7);
      if (p.note) { c.fillStyle = p.color; c.font = '22px sans-serif'; c.fillText('♪', p.x, p.y); }
      else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state.running && !state.paused) update(dt);
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    draw(now);
    requestAnimationFrame(frame);
  }

  buildText(); syncSettings(); hud();
  Kit.fit(canvas.parentElement, { w: Wd, h: H, min: 200 });
  requestAnimationFrame(frame);
  window.__piano = { state, press, settings, newGame };
})();
