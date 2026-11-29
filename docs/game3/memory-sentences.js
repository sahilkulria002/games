/* Memory Table — Sentence mode */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  Kit.topbar([{ label: 'Memory Table', href: 'game3/index.html' }, { label: 'Sentences' }]);
  const LIB = window.CommonWordsLibrary.sentencesByDifficulty;
  const RANGE = { easy: [3, 5], medium: [6, 8], hard: [9, 12] };
  const MAX_LIVES = 3;
  const arena = $('arena');

  const S = { level: Kit.store.get('sent:level', 'easy'), count: Kit.store.get('sent:count', 5), show: Kit.store.get('sent:show', 6), source: Kit.store.get('sent:source', 'builtin') };
  $('custom-text').value = Kit.store.get('sent:custom', '');
  ['count', 'show'].forEach((k) => {
    $(k).value = S[k];
    $(k).addEventListener('input', (e) => { S[k] = +e.target.value; Kit.store.set('sent:' + k, S[k]); sync(); });
  });
  ['level', 'source'].forEach((k) => $(k).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S[k] = b.dataset.v; Kit.store.set('sent:' + k, S[k]); sync(); b.blur();
  }));
  $('custom-text').addEventListener('input', (e) => { Kit.store.set('sent:custom', e.target.value); sync(); });
  const perWord = () => S.show * 0.25;
  function sync() {
    ['level', 'source'].forEach((k) => [...$(k).children].forEach((b) => b.classList.toggle('active', b.dataset.v === S[k])));
    $('count-out').textContent = S.count;
    $('show-out').textContent = perWord().toFixed(2).replace(/0$/, '') + ' s';
    $('custom-field').classList.toggle('hidden', S.source !== 'custom');
    $('custom-info').textContent = customSentences().length + ' sentences found';
  }
  const wordsOf = (s) => s.trim().split(/\s+/).filter(Boolean);
  function customSentences() {
    return $('custom-text').value.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map((s) => s.trim())
      .filter((s) => wordsOf(s).length >= 2 && wordsOf(s).length <= 14);
  }
  function pickSentences() {
    if (S.source === 'custom') return customSentences().slice(0, S.count);
    const [lo, hi] = RANGE[S.level];
    const all = [...new Set([...LIB.easy, ...LIB.medium, ...LIB.hard])];
    return Kit.shuffle(all.filter((s) => { const n = wordsOf(s).length; return n >= lo && n <= hi; })).slice(0, S.count);
  }
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

  const G = { running: false, phase: 'idle', list: [], ri: 0, words: [], next: 0, score: 0, lives: MAX_LIVES, done: 0, timers: [] };
  const later = (fn, ms) => G.timers.push(setTimeout(fn, ms));
  const clearTimers = () => { G.timers.forEach(clearTimeout); G.timers = []; };

  function start() {
    const list = pickSentences();
    if (!list.length) { Kit.toast(S.source === 'custom' ? 'Type a few sentences first ✏️' : 'No sentences found', 'bad'); return; }
    clearTimers();
    Object.assign(G, { running: true, list, ri: 0, score: 0, lives: MAX_LIVES, done: 0 });
    $('overlay').classList.add('hidden'); $('start-btn').textContent = '🔄 Restart';
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = true));
    hud(); startRound();
  }

  function finish(won) {
    G.running = false; G.phase = 'idle'; clearTimers();
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = false));
    $('peek-btn').disabled = $('skip-btn').disabled = true; $('start-btn').textContent = '▶ Play again';
    Kit.results({
      gameId: 'memory-sentences', won, score: G.score, stars: won ? G.lives : 0,
      emoji: won ? '📚' : '💫', title: won ? 'Brilliant memory!' : 'Out of hearts',
      lines: [`Sentences rebuilt: <b>${G.done}</b> of ${G.list.length}`],
      actions: [{ label: '▶ Play again', cls: 'pink', onClick: start }, { label: 'Close', cls: 'ghost' }],
    });
  }

  function startRound() {
    arena.querySelectorAll('.chip').forEach((c) => c.remove());
    G.words = wordsOf(G.list[G.ri]); G.next = 0;
    $('slots').innerHTML = G.words.map((w) => `<div class="slot show">${Kit.esc(w)}</div>`).join('');
    G.phase = 'show'; hud();
    $('peek-btn').disabled = $('skip-btn').disabled = true;
    $('phase').textContent = '👀 Remember this sentence!';
    Kit.speak(G.list[G.ri]);
    const ms = Math.max(2000, perWord() * 1000 * G.words.length);
    const bar = $('timer-bar');
    bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = `width ${ms}ms linear`; bar.style.width = '0%';
    later(scatter, ms);
  }

  const rel = (n) => { const a = arena.getBoundingClientRect(), r = n.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; };
  const slots = () => [...$('slots').children];

  function scatter() {
    G.phase = 'build'; $('phase').textContent = '🧩 Click the words in order!';
    $('peek-btn').disabled = $('skip-btn').disabled = false;
    const top = rel($('slots')).y + $('slots').offsetHeight + 10;
    const W = arena.clientWidth;
    // lay chips out in shuffled rows, then jitter them
    const order = Kit.shuffle(G.words.map((w, i) => i));
    const chips = order.map((i) => {
      const s = slots()[i]; const p = rel(s);
      const chip = Kit.el('div', { class: 'chip', style: `left:${p.x}px;top:${p.y}px` }, G.words[i]);
      chip.dataset.i = i; arena.append(chip);
      s.classList.remove('show');
      return chip;
    });
    // Lay the chips out in rows under the sentence; squeeze the rows if the arena is short
    const H = arena.clientHeight;
    const layout = (gapX) => {
      let x = 24, y = 0, rows = 1;
      const pos = chips.map((chip) => {
        const w = chip.offsetWidth * 1.08 + gapX;
        if (x + w > W - 20) { x = 24; rows++; y++; }
        const t = { x, row: y }; x += w; return t;
      });
      return { pos, rows };
    };
    let L = layout(26 + 12);
    if (top + L.rows * 70 > H - 10) L = layout(16);
    const rowH = Math.max(56, Math.min(70, (H - 10 - top) / L.rows));
    const targets = L.pos.map((t) => ({ x: t.x + Kit.rand(0, 6), y: top + t.row * rowH + Kit.rand(-4, 4) }));
    requestAnimationFrame(() => requestAnimationFrame(() => chips.forEach((chip, k) => {
      chip.style.left = targets[k].x + 'px'; chip.style.top = targets[k].y + 'px';
      chip.style.transform = `rotate(${Kit.rand(-8, 8)}deg)`;
    })));
    markCursor();
  }
  function markCursor() { slots().forEach((s, i) => s.classList.toggle('cursor', i === G.next && G.phase === 'build')); }

  function choose(chip) {
    if (G.phase !== 'build' || chip.classList.contains('used')) return;
    const want = G.words[G.next];
    if (norm(chip.textContent) === norm(want)) {
      const slot = slots()[G.next]; const p = rel(slot);
      chip.classList.add('used'); chip.style.opacity = 1; chip.style.zIndex = 6;
      chip.style.left = p.x + 'px'; chip.style.top = p.y + 'px'; chip.style.transform = 'none';
      setTimeout(() => { chip.style.opacity = 0; slot.textContent = want; slot.classList.add('filled'); Kit.pop(slot); }, 380);
      G.next++; G.score += 10; Kit.sound.note([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][Math.min(11, G.next - 1)]);
      markCursor(); hud();
      if (G.next >= G.words.length) {
        G.phase = 'between'; G.done++; G.score += 20 + G.lives * 5;
        $('peek-btn').disabled = $('skip-btn').disabled = true;
        $('phase').textContent = '✅ Perfect!'; Kit.toast('🌟 Sentence complete!', 'good'); Kit.sound.good(); hud();
        later(nextRound, 1500);
      }
    } else {
      G.lives--; Kit.sound.bad(); Kit.shake(chip); hud();
      if (G.lives <= 0) { G.phase = 'idle'; later(() => finish(false), 400); }
      else Kit.toast(`Not that one! ${Kit.hearts(G.lives, MAX_LIVES)}`, 'bad');
    }
  }
  function nextRound() { G.ri++; if (G.ri >= G.list.length) finish(true); else startRound(); }

  function peek() {
    if (G.phase !== 'build') return;
    G.score = Math.max(0, G.score - 5); hud();
    slots().forEach((s, i) => { if (i >= G.next) { s.textContent = G.words[i]; s.classList.add('show'); } });
    later(() => slots().forEach((s, i) => { if (i >= G.next) { s.classList.remove('show'); } }), 1500);
  }
  function skip() {
    if (G.phase !== 'build') return;
    G.phase = 'between';
    slots().forEach((s, i) => { s.textContent = G.words[i]; s.classList.add('filled'); });
    arena.querySelectorAll('.chip').forEach((c) => c.remove());
    $('peek-btn').disabled = $('skip-btn').disabled = true;
    later(nextRound, 1500);
  }

  function hud() {
    $('score').textContent = G.score; $('lives').textContent = Kit.hearts(G.lives, MAX_LIVES);
    $('round').textContent = G.list.length ? `${Math.min(G.ri + 1, G.list.length)}/${G.list.length}` : '–';
  }

  arena.addEventListener('click', (e) => { const chip = e.target.closest('.chip'); if (chip) choose(chip); });
  $('start-btn').onclick = () => { $('start-btn').blur(); start(); };
  $('overlay-btn').onclick = start;
  $('peek-btn').onclick = () => { $('peek-btn').blur(); peek(); };
  $('skip-btn').onclick = () => { $('skip-btn').blur(); skip(); };
  sync(); hud();
  Kit.fit(arena, { mode: 'height', min: 340 });
  window.__sent = { G, choose, start };
})();
