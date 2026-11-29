/* Snake Words — one engine, four modes: words | attack | time | math */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const W = window.CommonWordsLibrary || { wordsByLength: {}, sentencesByDifficulty: { easy: [] } };

  const MODES = {
    words: {
      id: 'snake-words', title: 'Word Snake', icon: '📚', color: 'green', sub: 'Spell words by eating letters',
      help: ['Eat the letters <b>in order</b> to spell the word at the top.', 'Wrong letter or a crash costs a ❤️.', 'Finish every word to win!'],
      text: true, lives: 3,
    },
    attack: {
      id: 'snake-attack', title: 'Python Attack', icon: '🎯', color: 'red', sub: 'Freeze the runaway letters',
      help: ['Letters run around the board!', 'Press <span class="kbd">Space</span> to shoot. A hit letter <b>freezes</b> 🧊 for 4 seconds.', 'You can only eat <b>frozen</b> letters — in the right order.'],
      text: true, lives: 3, shooting: true, moving: true,
    },
    time: {
      id: 'snake-time', title: 'Time Attack', icon: '⏱️', color: 'orange', sub: 'Beat the clock',
      help: ['Spell as many words as you can before time runs out.', 'Each finished word gives <b>+5 seconds</b>.', 'Wrong letters or crashes cost 3 seconds.'],
      text: true, timed: 60,
    },
    math: {
      id: 'snake-math', title: 'Math Snake', icon: '➕', color: 'blue', sub: 'Eat the right answer',
      help: ['Solve the sum at the top.', 'Eat the number with the <b>correct answer</b>.', 'Get 20 right to win. Sums get harder as you go!'],
      lives: 3, goal: 20,
    },
  };

  const modeKey = MODES[Kit.param('mode')] ? Kit.param('mode') : 'words';
  const M = MODES[modeKey];
  document.documentElement.style.setProperty('--accent', `var(--${M.color})`);
  document.documentElement.style.setProperty('--accent-d', `var(--${M.color}-d)`);
  Kit.topbar([{ label: 'Snake Words', href: 'game1/index.html' }, { label: M.title }]);
  document.title = M.title + ' — Play & Learn';
  $('mode-icon').textContent = M.icon;
  $('mode-title').textContent = M.title;
  $('mode-sub').textContent = M.sub;
  $('help').innerHTML = M.help.map((h) => `<li>${h}</li>`).join('');
  if (!M.text) $('source-field').classList.add('hidden');
  if (M.timed) { $('lives-stat').classList.add('hidden'); $('time-stat').classList.remove('hidden'); }
  if (modeKey === 'math') { $('progress-label').textContent = 'Correct'; $('target-label').textContent = 'Solve'; }
  if (!M.shooting) $('fire-btn').style.visibility = 'hidden';

  // ------------------------------------------------------------------ board
  const N = 20, CELL = 30;
  const canvas = $('board');
  const c = canvas.getContext('2d');
  const SPEEDS = [null, { r: 3.5, n: 'Slow 🐢' }, { r: 5, n: 'Easy' }, { r: 6.5, n: 'Normal' }, { r: 8.5, n: 'Fast' }, { r: 11, n: 'Super 🐇' }];

  // --------------------------------------------------------------- settings
  const settings = { source: Kit.store.get('snake:source', 'short'), walls: Kit.store.get('snake:walls', 'wrap'), speed: Kit.store.get('snake:speed', 3) };
  $('custom-text').value = Kit.store.get('snake:custom', '');
  function bindSeg(id, key) {
    const seg = $(id);
    const sync = () => [...seg.children].forEach((b) => b.classList.toggle('active', b.dataset.v === settings[key]));
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || state.running) return;
      settings[key] = b.dataset.v; Kit.store.set('snake:' + key, b.dataset.v); sync(); onSettings();
    });
    sync();
  }
  bindSeg('source', 'source'); bindSeg('walls', 'walls');
  $('speed').value = settings.speed;
  $('speed').addEventListener('input', (e) => { settings.speed = +e.target.value; Kit.store.set('snake:speed', settings.speed); onSettings(); });
  $('custom-text').addEventListener('input', (e) => Kit.store.set('snake:custom', e.target.value));
  function onSettings() {
    $('speed-out').textContent = SPEEDS[settings.speed].n;
    $('custom-field').classList.toggle('hidden', settings.source !== 'custom' || !M.text);
    draw(0);
  }

  // ------------------------------------------------------------------ words
  const cleanWord = (w) => w.toUpperCase().replace(/[^A-Z0-9]/g, '');
  function buildWordList() {
    const lib = W.wordsByLength;
    if (modeKey === 'time') {
      const pool = settings.source === 'long' ? [...lib[5], ...lib[6]] : [...lib[3], ...lib[4]];
      return Kit.shuffle(pool); // more than enough for a minute
    }
    switch (settings.source) {
      case 'long': return Kit.shuffle([...lib[5], ...lib[6], ...lib[7]]).slice(0, 8);
      case 'sentence': {
        const s = Kit.pick(W.sentencesByDifficulty.easy.filter((x) => x.split(' ').length <= 8));
        return s.split(/\s+/).map(cleanWord).filter(Boolean);
      }
      case 'custom': {
        const words = $('custom-text').value.split(/\s+/).map(cleanWord).filter(Boolean);
        if (words.length) return words;
        Kit.toast('Your text is empty — using short words instead');
        return Kit.shuffle([...lib[3], ...lib[4]]).slice(0, 8);
      }
      default: return Kit.shuffle([...lib[3], ...lib[4]]).slice(0, 8);
    }
  }

  // ------------------------------------------------------------------- math
  function makeQuestion(level) {
    const r = Kit.rand;
    let a, b, op, ans;
    const kind = level <= 1 ? 'add10' : level === 2 ? Kit.pick(['add20', 'sub20']) : level === 3 ? Kit.pick(['add20', 'sub20', 'mul5']) : Kit.pick(['add100', 'sub20', 'mul10']);
    switch (kind) {
      case 'add10': a = r(0, 9); b = r(1, 10 - a); op = '+'; ans = a + b; break;
      case 'add20': a = r(2, 12); b = r(2, 9); op = '+'; ans = a + b; break;
      case 'sub20': a = r(5, 20); b = r(1, a); op = '−'; ans = a - b; break;
      case 'mul5': a = r(2, 5); b = r(1, 10); op = '×'; ans = a * b; break;
      case 'mul10': a = r(2, 10); b = r(2, 10); op = '×'; ans = a * b; break;
      default: a = r(10, 60); b = r(5, 39); op = '+'; ans = a + b;
    }
    const options = new Set([ans]);
    while (options.size < 4) {
      const d = ans + Kit.pick([-3, -2, -1, 1, 2, 3, 10, -10, 5]);
      if (d >= 0) options.add(d);
    }
    return { text: `${a} ${op} ${b} = ?`, answer: ans, options: Kit.shuffle([...options]) };
  }

  // ------------------------------------------------------------------ state
  const state = {
    running: false, paused: false, over: false,
    snake: [], prev: [], dir: { x: 1, y: 0 }, queue: [], grow: 0,
    items: [], bullets: [], particles: [],
    words: [], wi: 0, li: 0, question: null, correct: 0,
    score: 0, lives: 3, timeLeft: 60, acc: 0, stepCount: 0,
    lastShot: 0, flash: 0, invuln: 0,
  };

  const required = () => (modeKey === 'math' ? String(state.question.answer) : (state.words[state.wi] || '')[state.li]);
  const occupied = (x, y) => state.snake.some((s) => s.x === x && s.y === y) || state.items.some((i) => !i.gone && Math.round(i.x) === x && Math.round(i.y) === y);

  function freeCell() {
    const h = state.snake[0] || { x: -9, y: -9 };
    for (let tries = 0; tries < 500; tries++) {
      const x = Kit.rand(1, N - 2), y = Kit.rand(1, N - 2);
      if (occupied(x, y)) continue;
      if (Math.abs(x - h.x) + Math.abs(y - h.y) < 4) continue;
      if (state.items.some((i) => !i.gone && Math.abs(i.x - x) <= 1 && Math.abs(i.y - y) <= 1) && tries < 300) continue;
      return { x, y };
    }
    return { x: Kit.rand(0, N - 1), y: Kit.rand(0, N - 1) };
  }

  function makeItem(label) {
    const p = freeCell();
    const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    return { x: p.x, y: p.y, px: p.x, py: p.y, label, eaten: false, gone: false, frozen: 0, d: Kit.pick(dirs), born: performance.now() };
  }

  function spawnTargets() {
    state.items = [];
    if (modeKey === 'math') {
      state.question = makeQuestion(1 + Math.floor(state.correct / 5));
      state.question.options.forEach((o) => state.items.push(makeItem(String(o))));
    } else {
      const w = state.words[state.wi];
      [...w].forEach((ch) => state.items.push(makeItem(ch)));
    }
    renderTarget();
  }

  function resetSnake() {
    const cx = Math.floor(N / 2), cy = Math.floor(N / 2);
    state.snake = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
    state.prev = state.snake.map((s) => ({ ...s }));
    state.dir = { x: 1, y: 0 }; state.queue = []; state.grow = 0;
  }

  function newGame() {
    state.score = 0; state.correct = 0; state.lives = M.lives || 0; state.timeLeft = M.timed || 0;
    state.wi = 0; state.li = 0; state.bullets = []; state.particles = []; state.over = false;
    state.items = [];
    resetSnake();
    if (M.text) state.words = buildWordList();
    spawnTargets();
    state.running = true; state.paused = false; state.acc = 0; state.invuln = 0;
    hideOverlay(); updateHud();
    $('start-btn').textContent = '🔄 Restart';
    $('pause-btn').disabled = false; $('pause-btn').textContent = '⏸ Pause';
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = true));
    $('speed').disabled = false; // speed can change mid-game
    Kit.sound.tap();
  }

  function endGame(won) {
    state.running = false; state.over = true;
    $('pause-btn').disabled = true; $('start-btn').textContent = '▶ Play again';
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = false));
    let stars = 0;
    if (M.timed) stars = state.correct >= 12 ? 3 : state.correct >= 7 ? 2 : state.correct >= 3 ? 1 : 0;
    else stars = won ? state.lives : 0;
    const lines = [];
    if (M.text && !M.timed) lines.push(`Words spelled: <b>${state.wi}</b> of ${state.words.length}`);
    if (M.timed) lines.push(`Words spelled: <b>${state.correct}</b>`);
    if (modeKey === 'math') lines.push(`Correct answers: <b>${state.correct}</b>`);
    Kit.results({
      gameId: M.id, won: won || (M.timed && state.correct > 0), score: state.score, stars, lines,
      title: M.timed ? "Time's up!" : won ? 'You did it!' : 'Game over',
      emoji: M.timed ? '⏰' : won ? '🏆' : '🐍',
      actions: [{ label: '▶ Play again', cls: 'green', onClick: newGame }, { label: 'Close', cls: 'ghost', onClick: () => showOverlay('🐍', 'Play again?', 'Change the settings or press Start.') }],
    });
  }

  function togglePause(force) {
    if (!state.running) return;
    state.paused = force !== undefined ? force : !state.paused;
    $('pause-btn').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
    if (state.paused) showOverlay('⏸️', 'Paused', 'Press <span class="kbd">P</span> or Resume to keep playing.', '▶ Resume');
    else hideOverlay();
  }

  // ---------------------------------------------------------------- overlay
  function showOverlay(emoji, title, text, btn = '▶ Start') {
    $('overlay-emoji').textContent = emoji; $('overlay-title').textContent = title; $('overlay-text').innerHTML = text;
    $('overlay-btn').textContent = btn; $('overlay').classList.remove('hidden');
  }
  const hideOverlay = () => $('overlay').classList.add('hidden');
  $('overlay-btn').onclick = () => (state.running ? togglePause(false) : newGame());
  $('start-btn').onclick = () => { $('start-btn').blur(); newGame(); };
  $('pause-btn').onclick = () => { $('pause-btn').blur(); togglePause(); };

  // -------------------------------------------------------------------- HUD
  function updateHud() {
    $('score').textContent = state.score;
    $('lives').textContent = Kit.hearts(state.lives, M.lives || 3);
    $('time').textContent = Math.ceil(state.timeLeft);
    $('progress').textContent = modeKey === 'math' ? `${state.correct}/${M.goal}` : M.timed ? state.correct : `${state.wi}/${state.words.length}`;
  }
  function renderTarget() {
    const box = $('word-tiles');
    if (modeKey === 'math') { box.innerHTML = `<span class="question">${state.question.text}</span>`; return; }
    const w = state.words[state.wi] || '';
    box.innerHTML = [...w].map((ch, i) => `<span class="lt ${i < state.li ? 'done' : i === state.li ? 'next' : ''}">${ch}</span>`).join('');
  }

  // ------------------------------------------------------------------ input
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  function turn(name) {
    if (!state.running || state.paused) return;
    const nd = DIRS[name];
    const last = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
    if (nd.x === -last.x && nd.y === -last.y) return; // no reversing
    if (nd.x === last.x && nd.y === last.y) return;
    if (state.queue.length < 3) state.queue.push(nd);
  }
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (KEYMAP[e.key]) { e.preventDefault(); turn(KEYMAP[e.key]); return; }
    if (e.key === ' ') {
      e.preventDefault();
      if (!state.running) newGame(); else if (state.paused) togglePause(false); else if (M.shooting) shoot();
      return;
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); if (state.running) togglePause(); else if (e.key === 'Enter') newGame(); }
  });
  $('dpad').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    if (b.dataset.d === 'fire') { if (state.running) shoot(); } else turn(b.dataset.d);
  });
  let touch0 = null;
  canvas.addEventListener('touchstart', (e) => { touch0 = e.touches[0]; }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!touch0) return; const t = e.changedTouches[0];
    const dx = t.clientX - touch0.clientX, dy = t.clientY - touch0.clientY; touch0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (M.shooting) shoot(); return; }
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  // Auto-pause when the tab/window loses focus
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.running && !state.paused) togglePause(true); });
  window.addEventListener('blur', () => { if (state.running && !state.paused) togglePause(true); });

  function shoot() {
    const now = performance.now();
    if (now - state.lastShot < 220) return;
    state.lastShot = now;
    const h = state.snake[0];
    state.bullets.push({ x: h.x + state.dir.x * 0.6, y: h.y + state.dir.y * 0.6, dx: state.dir.x, dy: state.dir.y });
    Kit.sound.tone(880, 0.05, 'square', 0.06);
  }

  // ---------------------------------------------------------------- gameplay
  const stepMs = () => 1000 / SPEEDS[settings.speed].r;

  function step() {
    state.prev = state.snake.map((s) => ({ ...s }));
    if (state.queue.length) state.dir = state.queue.shift();
    const h = state.snake[0];
    let nx = h.x + state.dir.x, ny = h.y + state.dir.y;
    if (settings.walls === 'wrap') { nx = (nx + N) % N; ny = (ny + N) % N; }

    // letters wander at half speed (Python Attack)
    state.stepCount++;
    if (M.moving && state.stepCount % 2 === 0) moveItems();

    const hitWall = nx < 0 || ny < 0 || nx >= N || ny >= N;
    const body = state.grow > 0 ? state.snake : state.snake.slice(0, -1);
    const hitSelf = body.some((s) => s.x === nx && s.y === ny);
    if ((hitWall || hitSelf) && state.invuln <= 0) { crash(); return; }
    if (hitWall) { nx = Math.max(0, Math.min(N - 1, nx)); ny = Math.max(0, Math.min(N - 1, ny)); }

    state.snake.unshift({ x: nx, y: ny });
    if (state.grow > 0) { state.grow--; state.prev.push({ ...state.prev[state.prev.length - 1] }); }
    else state.snake.pop();
    checkEat();
  }

  function moveItems() {
    for (const it of state.items) {
      if (it.gone || it.eaten || it.frozen > 0) { it.px = it.x; it.py = it.y; continue; }
      it.px = it.x; it.py = it.y;
      if (Math.random() < 0.25) it.d = Kit.pick([{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]);
      let tx = it.x + it.d.x, ty = it.y + it.d.y;
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) { it.d = { x: -it.d.x, y: -it.d.y }; tx = it.x + it.d.x; ty = it.y + it.d.y; }
      const blocked = state.items.some((o) => o !== it && !o.gone && o.x === tx && o.y === ty);
      if (!blocked) { it.x = tx; it.y = ty; }
    }
  }

  function checkEat() {
    const h = state.snake[0];
    const it = state.items.find((i) => !i.gone && !i.eaten && i.x === h.x && i.y === h.y);
    if (!it) return;
    if (M.moving && it.frozen <= 0) return; // can't catch a running letter

    const px = it.x * CELL + CELL / 2, py = it.y * CELL + CELL / 2;
    if (it.label === required()) {
      burst(px, py, '#22c55e', 14);
      if (modeKey === 'math') {
        state.correct++; state.score += 10 * (1 + Math.floor((state.correct - 1) / 5)); state.grow += 1;
        Kit.sound.good(); popScreen(px, py, '+' + 10 * (1 + Math.floor((state.correct - 1) / 5)), '#15803d');
        if (state.correct >= M.goal) { updateHud(); endGame(true); return; }
        spawnTargets();
      } else {
        it.eaten = true; state.li++; state.score += 10; state.grow += 1;
        Kit.sound.note([0, 2, 4, 5, 7, 9, 11, 12][Math.min(state.li - 1, 7)]);
        popScreen(px, py, '+10', '#15803d');
        if (state.li >= state.words[state.wi].length) wordDone();
        else renderTarget();
      }
    } else {
      // wrong
      Kit.sound.bad(); burst(px, py, '#ef4444', 10);
      Kit.shake($('target-box'));
      popScreen(px, py, modeKey === 'math' ? '✗' : `Need ${required()}`, '#b91c1c');
      if (M.timed) state.timeLeft = Math.max(0, state.timeLeft - 3);
      else loseLife();
      if (state.running) { const p = freeCell(); it.x = it.px = p.x; it.y = it.py = p.y; it.frozen = 0; }
    }
    updateHud();
  }

  function wordDone() {
    const word = state.words[state.wi];
    state.score += word.length * 5; state.correct++;
    Kit.speak(word.toLowerCase());
    Kit.toast(`⭐ ${word}!`, 'good');
    state.wi++; state.li = 0;
    if (M.timed) { state.timeLeft += 5; if (state.wi >= state.words.length) { state.words = state.words.concat(buildWordList()); } }
    if (state.wi >= state.words.length) { updateHud(); renderTarget(); setTimeout(() => endGame(true), 300); state.running = false; return; }
    spawnTargets();
  }

  function crash() {
    Kit.sound.bad(); Kit.shake(canvas.parentElement);
    const h = state.snake[0]; burst(h.x * CELL + 15, h.y * CELL + 15, '#f97316', 18);
    if (M.timed) { state.timeLeft = Math.max(0, state.timeLeft - 3); Kit.toast('Bonk! −3 seconds', 'bad'); }
    else loseLife();
    if (state.running) { resetSnake(); state.invuln = 2; }
    updateHud();
  }

  function loseLife() {
    state.lives--;
    if (state.lives <= 0) { updateHud(); endGame(false); }
    else Kit.toast(`Ouch! ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left`, 'bad');
  }

  function updateBullets(dt) {
    const speed = SPEEDS[settings.speed].r * 3.2; // cells per second
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.dx * speed * dt; b.y += b.dy * speed * dt;
      if (settings.walls === 'wrap') {
        if (b.x < -0.5) b.x += N; if (b.x > N - 0.5) b.x -= N;
        if (b.y < -0.5) b.y += N; if (b.y > N - 0.5) b.y -= N;
      }
      b.life = (b.life || 0) + dt;
      if (b.life > 1.6 || b.x < -1 || b.y < -1 || b.x > N || b.y > N) { state.bullets.splice(i, 1); continue; }
      const hit = state.items.find((it) => !it.gone && !it.eaten && Math.abs(it.x - b.x) < 0.6 && Math.abs(it.y - b.y) < 0.6);
      if (hit) {
        hit.frozen = 4; hit.px = hit.x; hit.py = hit.y;
        burst(hit.x * CELL + 15, hit.y * CELL + 15, '#7dd3fc', 10);
        Kit.sound.tone(1200, 0.08, 'sine', 0.12);
        state.bullets.splice(i, 1);
      }
    }
  }

  // ---------------------------------------------------------------- effects
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140;
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.3, color });
    }
  }
  function popScreen(px, py, text, color) {
    const r = canvas.getBoundingClientRect();
    Kit.floatText(r.left + px * (r.width / canvas.width), r.top + py * (r.height / canvas.height) - 10, text, color);
  }

  // ------------------------------------------------------------------- draw
  const lerp = (a, b, t) => a + (b - a) * t;
  function draw(alpha) {
    // grass
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      c.fillStyle = (x + y) % 2 ? '#bff0b4' : '#cdf5c3';
      c.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
    if (settings.walls === 'solid') { c.strokeStyle = '#7c5a3a'; c.lineWidth = 6; c.strokeRect(3, 3, canvas.width - 6, canvas.height - 6); }

    const now = performance.now();
    // items
    for (const it of state.items) {
      if (it.gone) continue;
      let x = it.x, y = it.y;
      if (M.moving && !it.frozen && Math.abs(it.x - it.px) + Math.abs(it.y - it.py) === 1) {
        const t = ((state.stepCount % 2) + alpha) / 2;
        x = lerp(it.px, it.x, t); y = lerp(it.py, it.y, t);
      }
      const cx = x * CELL + CELL / 2, cy = y * CELL + CELL / 2;
      const appear = Math.min(1, (now - it.born) / 250);
      const r = 14 * appear * (it.eaten ? 0.8 : 1);
      c.save();
      c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
      if (it.eaten) c.fillStyle = '#22c55e';
      else if (it.frozen > 0) c.fillStyle = '#bae6fd';
      else c.fillStyle = '#ffffff';
      c.fill();
      c.shadowColor = 'transparent';
      c.lineWidth = 3;
      c.strokeStyle = it.eaten ? '#15803d' : it.frozen > 0 ? '#0284c7' : M.moving ? '#f97316' : modeKey === 'math' ? '#3b82f6' : '#8b5cf6';
      c.stroke();
      c.fillStyle = it.eaten ? '#fff' : '#1f2547';
      const fs = it.label.length > 2 ? 13 : it.label.length > 1 ? 16 : 19;
      c.font = `700 ${fs}px Fredoka, Nunito, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(it.label, cx, cy + 1);
      if (it.frozen > 0) { c.font = '12px sans-serif'; c.fillText('❄', cx + 10, cy - 11); }
      c.restore();
    }

    // bullets
    for (const b of state.bullets) {
      c.beginPath(); c.arc(b.x * CELL + 15, b.y * CELL + 15, 5, 0, Math.PI * 2);
      c.fillStyle = '#facc15'; c.shadowColor = '#facc15'; c.shadowBlur = 12; c.fill(); c.shadowBlur = 0;
    }

    // snake
    const pts = state.snake.map((s, i) => {
      const p = state.prev[i] || s;
      if (Math.abs(p.x - s.x) + Math.abs(p.y - s.y) > 1) return { x: s.x, y: s.y };
      return { x: lerp(p.x, s.x, alpha), y: lerp(p.y, s.y, alpha) };
    });
    const blink = state.invuln > 0 && Math.floor(now / 120) % 2 === 0;
    if (!blink) {
      // continuous body: thick rounded line between neighbours (broken where the snake wraps)
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = pts.length - 1; i > 0; i--) {
        const a = pts[i], b = pts[i - 1];
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1.01) continue;
        const t = i / Math.max(1, pts.length - 1);
        c.strokeStyle = `hsl(${142 - t * 20}, 70%, ${42 + t * 14}%)`;
        c.lineWidth = 2 * (12 - t * 3);
        c.beginPath(); c.moveTo(a.x * CELL + 15, a.y * CELL + 15); c.lineTo(b.x * CELL + 15, b.y * CELL + 15); c.stroke();
      }
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i], t = i / Math.max(1, pts.length - 1);
        const cx = p.x * CELL + CELL / 2, cy = p.y * CELL + CELL / 2;
        const r = i === 0 ? 14 : 12 - t * 3;
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
        c.fillStyle = i === 0 ? '#16a34a' : `hsl(${142 - t * 20}, 70%, ${42 + t * 14}%)`;
        c.fill();
        if (i > 0 && i % 2 === 0) { c.beginPath(); c.arc(cx, cy, r * 0.35, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(); }
      }
      // face
      if (pts.length) {
        const hp = pts[0], hx = hp.x * CELL + 15, hy = hp.y * CELL + 15, d = state.dir;
        const ex = -d.y, ey = d.x; // perpendicular
        for (const s of [-1, 1]) {
          const x = hx + d.x * 5 + ex * 6 * s, y = hy + d.y * 5 + ey * 6 * s;
          c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
          c.beginPath(); c.arc(x + d.x * 1.5, y + d.y * 1.5, 2.2, 0, Math.PI * 2); c.fillStyle = '#1f2547'; c.fill();
        }
        if (Math.floor(now / 300) % 3 === 0) {
          c.strokeStyle = '#ef4444'; c.lineWidth = 2; c.beginPath();
          c.moveTo(hx + d.x * 13, hy + d.y * 13); c.lineTo(hx + d.x * 20, hy + d.y * 20); c.stroke();
        }
      }
    }

    // particles
    for (const p of state.particles) {
      c.globalAlpha = Math.max(0, p.life / 0.9);
      c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ------------------------------------------------------------------- loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (state.running && !state.paused) {
      state.acc += dt * 1000;
      const sm = stepMs();
      while (state.acc >= sm && state.running) { step(); state.acc -= sm; }
      if (state.invuln > 0) state.invuln -= dt;
      for (const it of state.items) if (it.frozen > 0) it.frozen = Math.max(0, it.frozen - dt);
      updateBullets(dt);
      if (M.timed && state.running) {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) { state.timeLeft = 0; updateHud(); endGame(false); }
        else if (Math.ceil(state.timeLeft) !== +$('time').textContent) updateHud();
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    const alpha = state.running && !state.paused ? Math.min(1, state.acc / stepMs()) : 1;
    draw(alpha);
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------- init
  resetSnake();
  if (M.text) { state.words = buildWordList(); }
  if (modeKey === 'math') state.question = makeQuestion(1);
  renderTarget(); updateHud(); onSettings();
  showOverlay(M.icon, M.title, M.help[0] + '<br>Press <b>Start</b> or <span class="kbd">Space</span> to play.');
  Kit.fit(canvas.parentElement, { w: canvas.width, h: canvas.height, min: 260 });
  requestAnimationFrame(frame);
  window.__snake = { state, newGame, step, turn, shoot }; // handy for testing
})();
