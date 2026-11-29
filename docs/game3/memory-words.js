/* Memory Table — Word mode */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  Kit.topbar([{ label: 'Memory Table', href: 'game3/index.html' }, { label: 'Words' }]);
  const LIB = window.CommonWordsLibrary.wordsByLength;
  const WORD_COLORS = ['#ec4899', '#8b5cf6', '#3b82f6'];
  const arena = $('arena');

  // --------------------------------------------------------------- settings
  const S = {
    count: Kit.store.get('mem:count', '1'), show: Kit.store.get('mem:show', 4), len: Kit.store.get('mem:len', 3),
    per: Kit.store.get('mem:per', 3), source: Kit.store.get('mem:source', 'builtin'),
  };
  $('custom-text').value = Kit.store.get('mem:custom', '');
  ['show', 'len', 'per'].forEach((k) => {
    $(k).value = S[k];
    $(k).addEventListener('input', (e) => { S[k] = +e.target.value; Kit.store.set('mem:' + k, S[k]); sync(); });
  });
  ['count', 'source'].forEach((k) => $(k).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S[k] = b.dataset.v; Kit.store.set('mem:' + k, S[k]); sync(); b.blur();
  }));
  $('custom-text').addEventListener('input', (e) => { Kit.store.set('mem:custom', e.target.value); sync(); });
  const showSeconds = () => S.show * 0.5;
  function sync() {
    ['count', 'source'].forEach((k) => [...$(k).children].forEach((b) => b.classList.toggle('active', b.dataset.v === S[k])));
    $('show-out').textContent = showSeconds().toFixed(1) + ' s' + (S.count > 1 ? ' per word' : '');
    $('len-out').textContent = S.len + ' letters';
    $('per-out').textContent = S.per;
    $('custom-field').classList.toggle('hidden', S.source !== 'custom');
    const n = customWords().length;
    $('custom-info').textContent = n ? `${n} words found` : 'No words yet';
  }

  function customWords() {
    const seen = new Set();
    return $('custom-text').value.split(/\s+/).map((w) => w.toUpperCase().replace(/[^A-Z]/g, ''))
      .filter((w) => w.length >= 2 && w.length <= 12 && !seen.has(w) && seen.add(w));
  }

  function buildRounds() {
    const n = +S.count, rounds = [];
    if (S.source === 'custom') {
      const words = customWords();
      for (let i = 0; i < words.length; i += n) rounds.push(words.slice(i, i + n));
      return rounds;
    }
    const used = new Set();
    for (let step = 0; step < 4; step++) {
      const L = Math.min(10, S.len + step);
      const pool = Kit.shuffle(LIB[L].filter((w) => !used.has(w)));
      for (let r = 0; r < S.per; r++) {
        const words = pool.splice(0, n);
        words.forEach((w) => used.add(w));
        rounds.push(words);
      }
    }
    return rounds;
  }

  // ------------------------------------------------------------------ state
  const G = { running: false, phase: 'idle', rounds: [], ri: 0, words: [], active: 0, score: 0, stars: 0, maxStars: 0, t0: 0, timers: [] };
  const later = (fn, ms) => { const t = setTimeout(fn, ms); G.timers.push(t); return t; };
  const clearTimers = () => { G.timers.forEach(clearTimeout); G.timers = []; };

  function start() {
    if (S.source === 'custom' && !customWords().length) { Kit.toast('Type some text with words first ✏️', 'bad'); return; }
    clearTimers();
    Object.assign(G, { running: true, rounds: buildRounds(), ri: 0, score: 0, stars: 0, maxStars: 0, t0: performance.now() });
    $('overlay').classList.add('hidden');
    $('start-btn').textContent = '🔄 Restart';
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = true));
    hud(); startRound();
  }

  function finish() {
    G.running = false; G.phase = 'idle'; clearTimers();
    document.querySelectorAll('#settings button, #settings input, #settings textarea').forEach((x) => (x.disabled = false));
    $('peek-btn').disabled = $('skip-btn').disabled = true;
    $('start-btn').textContent = '▶ Play again';
    $('phase').textContent = 'All done!';
    const ratio = G.maxStars ? G.stars / G.maxStars : 0;
    Kit.results({
      gameId: 'memory-words', won: true, score: G.score, stars: ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio > 0.2 ? 1 : 0,
      emoji: '🧠', title: 'Super memory!',
      lines: [`You collected <b>${G.stars}</b> of ${G.maxStars} ⭐`, `Time: <b>${Kit.clock((performance.now() - G.t0) / 1000)}</b>`],
      actions: [{ label: '▶ Play again', cls: 'pink', onClick: start }, { label: 'Close', cls: 'ghost' }],
    });
  }

  // ------------------------------------------------------------------ round
  function startRound() {
    clearTiles();
    const list = G.rounds[G.ri];
    G.words = list.map((w, i) => ({ word: w, filled: 0, mistakes: 0, color: WORD_COLORS[i % 3], wrongHere: 0 }));
    G.active = 0;
    $('rows').innerHTML = G.words.map((w, i) => `
      <div class="word-row" data-i="${i}" style="--wc:${w.color}">
        ${G.words.length > 1 ? `<div class="num">${i + 1}</div>` : ''}
        <div class="boxes">${[...w.word].map((ch) => `<div class="box show">${ch}</div>`).join('')}</div>
      </div>`).join('');
    $('switch-hint').innerHTML = G.words.length > 1 ? 'Switch words: press <span class="kbd">1</span>–<span class="kbd">' + G.words.length + '</span> or click a word' : '';
    hud();
    G.phase = 'show';
    $('peek-btn').disabled = $('skip-btn').disabled = true;
    $('phase').textContent = G.words.length > 1 ? '👀 Remember these words!' : '👀 Remember this word!';
    const ms = showSeconds() * 1000 * G.words.length;
    const bar = $('timer-bar');
    bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = `width ${ms}ms linear`; bar.style.width = '0%';
    G.words.forEach((w) => Kit.speak(w.word.toLowerCase()));
    later(scatter, ms);
  }

  function rel(node) {
    const a = arena.getBoundingClientRect(), r = node.getBoundingClientRect();
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  }

  function scatter() {
    G.phase = 'type';
    $('phase').textContent = '⌨️ Type the word!';
    $('peek-btn').disabled = $('skip-btn').disabled = false;
    // Scatter over the whole arena, skipping the area taken by the word rows
    const W = arena.clientWidth, H = arena.clientHeight;
    const total = G.words.reduce((s, w) => s + w.word.length, 0);
    const rowRects = [...document.querySelectorAll('.word-row')].map(rel);
    let slots = [], T = 54;
    // try big tiles first; shrink them when the screen is short
    search: for (const size of [54, 46, 40]) {
      T = size;
      const blocked = (x, y) => rowRects.some((r) => x < r.x + r.w + 6 && x + T > r.x - 6 && y < r.y + r.h + 6 && y + T > r.y - 6);
      for (let step = T + 22; step >= T + 8; step -= 4) {
        slots = [];
        const cols = Math.floor((W - 28 - T) / step) + 1, x0 = (W - ((cols - 1) * step + T)) / 2;
        for (let y = 52; y + T <= H - 8; y += step) for (let k = 0; k < cols; k++) { const x = x0 + k * step; if (!blocked(x, y)) slots.push({ x, y }); }
        if (slots.length >= total * 1.15) break search;
      }
    }
    const jitter = Math.max(0, Math.min(6, (slots.length / total - 1) * 20));
    const free = Kit.shuffle(slots);

    G.words.forEach((w, wi) => {
      const boxes = rowBoxes(wi);
      [...w.word].forEach((ch, li) => {
        const p = rel(boxes[li]);
        const t = Kit.el('div', { class: 'tile', style: `--wc:${w.color};left:${p.x}px;top:${p.y + 4}px;--t:${T}px` }, ch);
        t.dataset.w = wi; t.dataset.ch = ch;
        arena.append(t);
        boxes[li].textContent = ''; boxes[li].classList.remove('show');
        const s = free.pop() || Kit.pick(slots);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          t.style.left = s.x + Kit.rand(-jitter, jitter) + 'px'; t.style.top = s.y + Kit.rand(-jitter, jitter) + 'px';
          const tilt = jitter >= 4 ? 18 : 6; t.style.transform = `rotate(${Kit.rand(-tilt, tilt)}deg)`;
        }));
      });
    });
    Kit.sound.tone(500, 0.25, 'sine', 0.12); Kit.sound.tone(800, 0.2, 'sine', 0.1, 0.1);
    setActive(0);
  }

  const rowBoxes = (wi) => [...document.querySelectorAll(`.word-row[data-i="${wi}"] .box`)];
  function setActive(i) {
    G.active = i;
    document.querySelectorAll('.word-row').forEach((r) => r.classList.toggle('active', +r.dataset.i === i && G.phase === 'type'));
    document.querySelectorAll('.box.cursor').forEach((b) => b.classList.remove('cursor'));
    const w = G.words[i];
    if (G.phase === 'type' && w && w.filled < w.word.length) rowBoxes(i)[w.filled].classList.add('cursor');
  }

  function typed(ch) {
    const w = G.words[G.active];
    if (!w || w.filled >= w.word.length) return;
    const need = w.word[w.filled];
    const box = rowBoxes(G.active)[w.filled];
    if (ch !== need) {
      w.mistakes++; w.wrongHere++;
      Kit.sound.bad(); Kit.shake(box);
      if (w.wrongHere >= 2) { // gentle hint: the right tile wiggles
        const t = [...arena.querySelectorAll(`.tile[data-w="${G.active}"]`)].find((x) => x.dataset.ch === need && !x.dataset.used);
        if (t) { t.classList.remove('hint'); void t.offsetWidth; t.classList.add('hint'); }
      }
      return;
    }
    w.wrongHere = 0;
    const tile = [...arena.querySelectorAll(`.tile[data-w="${G.active}"]`)].find((x) => x.dataset.ch === ch && !x.dataset.used);
    const p = rel(box);
    if (tile) {
      tile.dataset.used = '1'; tile.style.zIndex = 6;
      tile.style.left = p.x + 'px'; tile.style.top = p.y + 4 + 'px'; tile.style.transform = 'rotate(0deg)';
      setTimeout(() => { tile.remove(); box.textContent = ch; box.classList.add('filled'); Kit.pop(box); }, 420);
    } else { box.textContent = ch; box.classList.add('filled'); }
    w.filled++; G.score += 10;
    Kit.sound.note([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, w.filled - 1)]);
    if (w.filled >= w.word.length) {
      const bonus = w.word.length * 5; G.score += bonus;
      document.querySelector(`.word-row[data-i="${G.active}"]`).classList.add('complete');
      setTimeout(() => Kit.floatAt(box, '+' + bonus, '#be185d'), 300);
      const next = G.words.findIndex((x) => x.filled < x.word.length);
      if (next === -1) { setActive(-1); later(roundDone, 650); }
      else setActive(next);
    } else setActive(G.active);
    hud();
  }

  function roundDone(skipped = false) {
    G.phase = 'between';
    $('peek-btn').disabled = $('skip-btn').disabled = true;
    const mistakes = G.words.reduce((s, w) => s + w.mistakes, 0);
    const stars = skipped ? 0 : mistakes === 0 ? 3 : mistakes <= 2 * G.words.length ? 2 : 1;
    G.stars += stars; G.maxStars += 3;
    if (!skipped) {
      Kit.sound.good();
      Kit.toast(stars === 3 ? '🌟 Perfect! ⭐⭐⭐' : stars === 2 ? 'Well done! ⭐⭐' : 'You got it! ⭐', 'good');
      G.words.forEach((w) => Kit.speak(w.word.toLowerCase()));
    }
    $('phase').textContent = skipped ? 'Skipped' : '✅ Correct!';
    hud();
    later(() => { G.ri++; if (G.ri >= G.rounds.length) finish(); else startRound(); }, 1300);
  }

  function peek() {
    if (G.phase !== 'type') return;
    G.score = Math.max(0, G.score - 5);
    G.words.forEach((w, wi) => { w.mistakes++; rowBoxes(wi).forEach((b, i) => { if (i >= w.filled) { b.textContent = w.word[i]; b.classList.add('ghost'); } }); });
    later(() => G.words.forEach((w, wi) => rowBoxes(wi).forEach((b, i) => { if (b.classList.contains('ghost')) { b.textContent = ''; b.classList.remove('ghost'); } })), 1200);
    hud();
  }
  function skip() {
    if (G.phase !== 'type') return;
    G.words.forEach((w, wi) => rowBoxes(wi).forEach((b, i) => { b.textContent = w.word[i]; b.classList.add('filled'); }));
    clearTiles(); roundDone(true);
  }
  function clearTiles() { arena.querySelectorAll('.tile').forEach((t) => t.remove()); }

  // -------------------------------------------------------------------- HUD
  function hud() {
    $('score').textContent = G.score;
    $('round').textContent = G.rounds.length ? `${Math.min(G.ri + 1, G.rounds.length)}/${G.rounds.length}` : '–';
    $('stars').textContent = G.stars;
  }
  setInterval(() => { if (G.running) $('time').textContent = Kit.clock((performance.now() - G.t0) / 1000); }, 500);

  // ------------------------------------------------------------------ input
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!G.running) { if (e.key === 'Enter') start(); return; }
    if (G.phase !== 'type') return;
    if (/^[1-3]$/.test(e.key) && +e.key <= G.words.length) { setActive(+e.key - 1); return; }
    const ch = e.key.toUpperCase();
    if (e.key.length === 1 && /[A-Z]/.test(ch)) { e.preventDefault(); typed(ch); }
  });
  arena.addEventListener('click', (e) => { // tablets: tap a flying letter to "type" it
    const t = e.target.closest('.tile');
    if (t && G.phase === 'type' && !t.dataset.used) typed(t.dataset.ch);
  });
  $('rows').addEventListener('click', (e) => { const r = e.target.closest('.word-row'); if (r && G.phase === 'type') setActive(+r.dataset.i); });
  $('start-btn').onclick = () => { $('start-btn').blur(); start(); };
  $('overlay-btn').onclick = start;
  $('peek-btn').onclick = () => { $('peek-btn').blur(); peek(); };
  $('skip-btn').onclick = () => { $('skip-btn').blur(); skip(); };

  sync(); hud();
  Kit.fit(arena, { mode: 'height', min: 340 });
  window.__mem = { G, typed, start };
})();
