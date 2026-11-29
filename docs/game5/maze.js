/* Word Maze — collect the letters of the sentence hidden in the maze walls */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  Kit.topbar([{ label: 'Word Maze' }]);
  const SENT = window.CommonWordsLibrary.sentencesByLevel;
  const canvas = $('board'), c = canvas.getContext('2d');
  const CW = canvas.width, CH = canvas.height;
  const SIZES = [[15, 11], [19, 13], [23, 15], [27, 17], [29, 19]];
  const LEVELS = 5;

  const S = { source: Kit.store.get('maze:source', 'levels') };
  $('custom-text').value = Kit.store.get('maze:custom', '');
  $('source').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || G.running) return; S.source = b.dataset.v; Kit.store.set('maze:source', S.source); sync(); b.blur(); });
  $('custom-text').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z ]/g, ''); Kit.store.set('maze:custom', e.target.value); });
  function sync() {
    [...$('source').children].forEach((b) => b.classList.toggle('active', b.dataset.v === S.source));
    $('custom-field').classList.toggle('hidden', S.source !== 'custom');
  }

  // ---------------------------------------------------------- maze builder
  const WALL = 1, FLOOR = 0;
  function buildMaze(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill(WALL));
    const stack = [[1, 1]]; g[1][1] = FLOOR;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const nb = Kit.shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).map(([dx, dy]) => [x + dx, y + dy, dx, dy])
        .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && g[ny][nx] === WALL);
      if (!nb.length) { stack.pop(); continue; }
      const [nx, ny, dx, dy] = nb[0];
      g[y + dy / 2][x + dx / 2] = FLOOR; g[ny][nx] = FLOOR; stack.push([nx, ny]);
    }
    return g;
  }
  // inner walls that separate two corridors (opening them makes a shortcut)
  function thinWalls(g) {
    const H = g.length, W = g[0].length, out = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] !== WALL) continue;
      if ((g[y][x - 1] === FLOOR && g[y][x + 1] === FLOOR) || (g[y - 1][x] === FLOOR && g[y + 1][x] === FLOOR)) out.push({ x, y });
    }
    return out;
  }
  function deadEnds(g) {
    const out = [];
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) {
      if (g[y][x] !== FLOOR) continue;
      const walls = [g[y - 1][x], g[y + 1][x], g[y][x - 1], g[y][x + 1]].filter((v) => v === WALL).length;
      if (walls === 3) out.push({ x, y });
    }
    return out;
  }

  // ------------------------------------------------------------------ state
  const G = { running: false, paused: false, level: 1, score: 0, stars: 0, hints: 0, t0: 0, levelT0: 0, pausedAt: 0 };

  function sentenceFor(level) {
    if (S.source === 'custom') {
      const s = $('custom-text').value.trim().replace(/\s+/g, ' ');
      return s || 'I CAN DO IT';
    }
    return Kit.pick(SENT[level]);
  }

  function setupLevel() {
    const sentence = sentenceFor(G.level);
    const letters = sentence.replace(/ /g, '').length;
    let [W, H] = S.source === 'custom' ? (letters <= 10 ? SIZES[1] : letters <= 20 ? SIZES[2] : SIZES[3]) : SIZES[G.level - 1];
    let grid, thin;
    for (let tries = 0; tries < 20; tries++) { grid = buildMaze(W, H); thin = thinWalls(grid); if (thin.length >= letters + 4) break; }
    // place letters, spread out
    const spots = [];
    const pool = Kit.shuffle(thin.filter((p) => p.x + p.y > 3));
    for (const minD of [5, 4, 3, 2, 0]) {
      for (const p of pool) {
        if (spots.length >= letters) break;
        if (spots.includes(p)) continue;
        if (spots.every((q) => Math.abs(q.x - p.x) + Math.abs(q.y - p.y) >= minD)) spots.push(p);
      }
      if (spots.length >= letters) break;
    }
    const chars = Kit.shuffle([...sentence.replace(/ /g, '')]);
    const letterAt = {};
    spots.forEach((p, i) => { letterAt[p.x + ',' + p.y] = { ch: chars[i], got: false, x: p.x, y: p.y }; });
    const ends = Kit.shuffle(deadEnds(grid).filter((p) => !(p.x === 1 && p.y === 1) && !(p.x === W - 2 && p.y === H - 2)));
    const starsAt = {};
    ends.slice(0, 2 + G.level).forEach((p) => { starsAt[p.x + ',' + p.y] = true; });

    const cell = Math.floor(Math.min(CW / W, CH / H));
    Object.assign(G, {
      sentence, grid, W, H, cell, ox: Math.floor((CW - W * cell) / 2), oy: Math.floor((CH - H * cell) / 2),
      letterAt, starsAt, next: 0, player: { x: 1, y: 1, dx: 1, dy: 1 }, goal: { x: W - 2, y: H - 2 },
      levelT0: performance.now(), hintUntil: 0, lastProgress: performance.now(), particles: [], bump: 0,
    });
    renderSentence(); hud(); Kit.refit();
  }

  const required = () => G.sentence.replace(/ /g, '')[G.next];
  const unlocked = () => G.next >= G.sentence.replace(/ /g, '').length;

  function start() {
    if (S.source === 'custom' && $('custom-text').value.trim().replace(/ /g, '').length < 2) { Kit.toast('Type a sentence first ✏️', 'bad'); return; }
    Object.assign(G, { running: true, paused: false, level: 1, score: 0, stars: 0, hints: 0, t0: performance.now() });
    $('overlay').classList.add('hidden'); $('start-btn').textContent = '🔄 Restart';
    $('pause-btn').disabled = false; $('hint-btn').disabled = false;
    document.querySelectorAll('#settings button, #settings input').forEach((x) => (x.disabled = true));
    setupLevel(); Kit.sound.tap();
  }
  function stopUI() {
    G.running = false;
    $('pause-btn').disabled = true; $('hint-btn').disabled = true; $('start-btn').textContent = '▶ Play again';
    document.querySelectorAll('#settings button, #settings input').forEach((x) => (x.disabled = false));
  }

  function levelDone() {
    const secs = (performance.now() - G.levelT0) / 1000;
    const bonus = 100 + Math.max(0, Math.round(120 - secs));
    G.score += bonus; hud();
    Kit.speak(G.sentence.toLowerCase());
    const last = S.source === 'custom' || G.level >= LEVELS;
    if (last) {
      stopUI();
      const total = (performance.now() - G.t0) / 1000;
      Kit.results({
        gameId: 'maze', won: true, score: G.score, stars: Math.max(1, 3 - G.hints), emoji: '🏆', title: 'Maze master!',
        lines: [`Time: <b>${Kit.clock(total)}</b> · Stars collected: <b>${G.stars}</b> ⭐`, G.hints ? `Hints used: ${G.hints}` : 'No hints used! 🌟'],
        actions: [{ label: '▶ Play again', cls: 'teal', onClick: start }, { label: 'Close', cls: 'ghost' }],
      });
      return;
    }
    G.paused = true;
    Kit.sound.win(); Kit.confetti(50);
    Kit.modal({
      emoji: '🏁', title: `Level ${G.level} complete!`, dismissable: false,
      body: `<p>“${Kit.esc(G.sentence)}”</p><div class="big-score">+${bonus}</div><div class="label">bonus points</div>`,
      actions: [{ label: `Level ${G.level + 1} ▶`, cls: 'teal', onClick: () => { G.level++; G.paused = false; setupLevel(); } }],
    });
  }

  // --------------------------------------------------------------- movement
  function tryMove(dx, dy) {
    if (!G.running || G.paused) return;
    const p = G.player, nx = p.x + dx, ny = p.y + dy;
    if (nx < 0 || ny < 0 || nx >= G.W || ny >= G.H) return;
    const key = nx + ',' + ny, L = G.letterAt[key];
    if (L && !L.got) {
      if (L.ch === required()) {
        L.got = true; G.grid[ny][nx] = FLOOR; G.next++; G.score += 10; G.lastProgress = performance.now(); G.hintUntil = 0;
        burst(nx, ny, '#facc15'); Kit.sound.note([0, 2, 4, 7, 9, 12, 14, 16][G.next % 8]);
        renderSentence();
        if (unlocked()) { Kit.toast('🔓 The flag is open — go to 🏁!', 'good'); Kit.sound.good(); }
      } else {
        G.bump = 1; Kit.sound.tone(180, 0.1, 'square', 0.06);
        Kit.toast(`That's ${L.ch} — find ${required()}!`, 'bad'); return;
      }
    } else if (G.grid[ny][nx] === WALL) return;
    // The flag square may sit in a corridor, so it must stay walkable even while locked.
    if (nx === G.goal.x && ny === G.goal.y && !unlocked()) Kit.toast('🔒 Collect all the letters first, then come back!', 'bad');
    p.x = nx; p.y = ny;
    if (G.starsAt[key]) { delete G.starsAt[key]; G.stars++; G.score += 25; burst(nx, ny, '#f59e0b'); Kit.sound.good(); }
    hud();
    if (nx === G.goal.x && ny === G.goal.y && unlocked()) levelDone();
  }

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  let held = null, holdTimer = null;
  function hold(dir) {
    if (held === dir) return;
    release(); held = dir; tryMove(...DIRS[dir]);
    holdTimer = setTimeout(function rep() { if (!held) return; tryMove(...DIRS[held]); holdTimer = setTimeout(rep, 110); }, 260);
  }
  function release() { held = null; clearTimeout(holdTimer); }
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) hold(KEYS[e.key]); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') togglePause();
    if (e.key === 'Enter' && !G.running) start();
  });
  document.addEventListener('keyup', (e) => { if (KEYS[e.key] === held) release(); });
  window.addEventListener('blur', () => { release(); if (G.running && !G.paused) togglePause(true); });
  $('dpad').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); hold(b.dataset.d); } });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('dpad').addEventListener(ev, release));

  function togglePause(force) {
    if (!G.running || document.querySelector('.modal-backdrop')) return;
    G.paused = force !== undefined ? force : !G.paused;
    $('pause-btn').textContent = G.paused ? '▶ Resume' : '⏸ Pause';
    if (G.paused) {
      G.pausedAt = performance.now();
      $('overlay-emoji').textContent = '⏸️'; $('overlay-title').textContent = 'Paused';
      $('overlay-text').innerHTML = 'Press <span class="kbd">P</span> or Resume.'; $('overlay-btn').textContent = '▶ Resume';
      $('overlay').classList.remove('hidden');
    } else {
      const d = performance.now() - G.pausedAt; G.t0 += d; G.levelT0 += d; G.lastProgress += d;
      $('overlay').classList.add('hidden');
    }
  }
  function hint() {
    if (!G.running || G.paused || unlocked()) return;
    G.hints++; G.score = Math.max(0, G.score - 10); G.hintUntil = performance.now() + 3500; hud();
    Kit.toast(`💡 Look for the glowing ${required()}`);
  }
  $('start-btn').onclick = () => { $('start-btn').blur(); start(); };
  $('overlay-btn').onclick = () => (G.running ? togglePause(false) : start());
  $('pause-btn').onclick = () => { $('pause-btn').blur(); togglePause(); };
  $('hint-btn').onclick = () => { $('hint-btn').blur(); hint(); };

  // -------------------------------------------------------------------- HUD
  function hud() {
    $('score').textContent = G.score; $('level').textContent = S.source === 'custom' ? '★' : `${G.level}/${LEVELS}`; $('stars').textContent = G.stars;
  }
  function renderSentence() {
    if (!G.sentence) { $('sentence').innerHTML = ''; return; }
    let i = 0;
    $('sentence').innerHTML = [...G.sentence].map((ch) => {
      if (ch === ' ') return '<span class="gap"></span>';
      const k = i++;
      return `<span class="ch ${k < G.next ? 'got' : k === G.next ? 'now' : ''}">${ch}</span>`;
    }).join('');
    $('find').textContent = unlocked() ? '🏁' : required();
  }
  setInterval(() => { if (G.running && !G.paused) $('time').textContent = Kit.clock((performance.now() - G.t0) / 1000); }, 500);

  // ------------------------------------------------------------------- draw
  function burst(x, y, color) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, s = 50 + Math.random() * 120;
      G.particles.push({ x: G.ox + (x + 0.5) * G.cell, y: G.oy + (y + 0.5) * G.cell, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.7, color });
    }
  }

  function draw(now, dt) {
    c.fillStyle = '#e6faf6'; c.fillRect(0, 0, CW, CH);
    if (!G.grid) { drawIdle(now); return; }
    const { cell, ox, oy } = G;
    // floor
    c.fillStyle = '#fbfff9'; c.fillRect(ox, oy, G.W * cell, G.H * cell);
    // walls (hedges)
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
      if (G.grid[y][x] !== WALL || G.letterAt[x + ',' + y]) continue;
      const px = ox + x * cell, py = oy + y * cell;
      c.fillStyle = '#14b8a6'; c.fillRect(px, py, cell, cell);
      c.fillStyle = '#0f9a8b'; c.fillRect(px, py + cell * 0.72, cell, cell * 0.28);
    }
    // letters in walls
    const hintOn = now < G.hintUntil || now - G.lastProgress > 25000;
    const need = required();
    for (const L of Object.values(G.letterAt)) {
      if (L.got) continue;
      const px = ox + L.x * cell, py = oy + L.y * cell;
      c.fillStyle = '#14b8a6'; c.fillRect(px, py, cell, cell);
      const glow = hintOn && L.ch === need;
      const pad = cell * 0.08;
      c.save();
      if (glow) { c.shadowColor = '#facc15'; c.shadowBlur = 14 + 8 * Math.sin(now / 150); }
      Kit.roundRect(c, px + pad, py + pad, cell - pad * 2, cell - pad * 2, cell * 0.2);
      c.fillStyle = glow ? '#fde047' : '#fef3c7'; c.fill();
      c.restore();
      c.fillStyle = '#7c2d12'; c.font = `700 ${Math.round(cell * 0.6)}px Fredoka, Nunito, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L.ch, px + cell / 2, py + cell / 2 + 1);
    }
    // stars
    c.font = `${Math.round(cell * 0.62)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const k of Object.keys(G.starsAt)) {
      const [x, y] = k.split(',').map(Number);
      c.fillText('⭐', ox + (x + 0.5) * cell, oy + (y + 0.5) * cell + Math.sin(now / 300 + x) * 2);
    }
    // goal
    const gx = ox + (G.goal.x + 0.5) * cell, gy = oy + (G.goal.y + 0.5) * cell;
    c.beginPath(); c.arc(gx, gy, cell * 0.45, 0, Math.PI * 2);
    c.fillStyle = unlocked() ? `rgba(34,197,94,${0.35 + 0.2 * Math.sin(now / 200)})` : 'rgba(148,163,184,.3)'; c.fill();
    c.fillText(unlocked() ? '🏁' : '🔒', gx, gy + 1);

    // player (smoothly slides)
    const p = G.player, k = Math.min(1, dt * 18);
    p.dx += (p.x - p.dx) * k; p.dy += (p.y - p.dy) * k;
    let bx = 0; if (G.bump > 0) { bx = Math.sin(G.bump * 40) * 3; G.bump = Math.max(0, G.bump - dt * 3); }
    const cx = ox + (p.dx + 0.5) * cell + bx, cy = oy + (p.dy + 0.5) * cell, r = cell * 0.38;
    c.beginPath(); c.arc(cx, cy + r * 0.2, r, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,.12)'; c.fill();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = '#f97316'; c.fill();
    c.beginPath(); c.arc(cx - r * 0.35, cy - r * 0.15, r * 0.22, 0, Math.PI * 2); c.arc(cx + r * 0.35, cy - r * 0.15, r * 0.22, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
    c.beginPath(); c.arc(cx - r * 0.32, cy - r * 0.12, r * 0.1, 0, Math.PI * 2); c.arc(cx + r * 0.38, cy - r * 0.12, r * 0.1, 0, Math.PI * 2); c.fillStyle = '#1f2547'; c.fill();
    c.beginPath(); c.arc(cx, cy + r * 0.2, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); c.strokeStyle = '#7c2d12'; c.lineWidth = 2; c.stroke();

    for (let i = G.particles.length - 1; i >= 0; i--) {
      const q = G.particles[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
      if (q.life <= 0) { G.particles.splice(i, 1); continue; }
      c.globalAlpha = q.life / 0.7; c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, 4, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  }
  function drawIdle(now) {
    for (let y = 0; y < CH; y += 32) for (let x = 0; x < CW; x += 32) {
      if (((x / 32) * 7 + (y / 32) * 3) % 5 === 0) { c.fillStyle = '#b6efe6'; c.fillRect(x, y, 32, 32); }
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(now, dt);
    requestAnimationFrame(frame);
  }
  sync(); hud();
  Kit.fit(canvas.parentElement, { w: CW, h: CH, min: 260 });
  requestAnimationFrame(frame);
  window.__maze = { G, tryMove, start };
})();
