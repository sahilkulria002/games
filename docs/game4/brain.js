/* Brain Games — Brain Chain, Speed Math, Pattern Memory */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const view = $('view');
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  let timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  // ------------------------------------------------------------ math helper
  function makeSum(level, op = 'mix') {
    const r = Kit.rand;
    const ops = op === 'mix' ? (level <= 2 ? ['+', '−'] : ['+', '−', '×']) : [op];
    const o = Kit.pick(ops);
    let a, b;
    if (o === '+') { const max = [10, 20, 50, 100, 200][level - 1]; a = r(1, max - 1); b = r(1, max - a); }
    else if (o === '−') { const max = [10, 20, 50, 100, 200][level - 1]; a = r(2, max); b = r(1, a); }
    else { const max = [5, 5, 10, 12, 15][level - 1]; a = r(2, max); b = r(1, level <= 2 ? 5 : 10); }
    const ans = o === '+' ? a + b : o === '−' ? a - b : a * b;
    return { text: `${a} ${o} ${b}`, ans };
  }

  // -------------------------------------------------------------- the shell
  const shell = {
    setStats(list) { $('stats').innerHTML = list.map(([id, label]) => `<div class="stat"><b id="${id}">0</b><small>${label}</small></div>`).join(''); },
    stat(id, v) { const n = $(id); if (n) n.textContent = v; },
    overlay(emoji, title, text, btn = '▶ Start') {
      $('overlay-emoji').textContent = emoji; $('overlay-title').textContent = title; $('overlay-text').innerHTML = text;
      $('overlay-btn').textContent = btn; $('overlay').classList.remove('hidden');
    },
    hideOverlay() { $('overlay').classList.add('hidden'); },
    lockSettings(on) { document.querySelectorAll('#settings button, #settings input').forEach((x) => (x.disabled = on)); },
    seg(id, label, options, key, store) {
      return { html: `<div class="field"><span>${label}</span><div class="seg" id="${id}">${options.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div></div>`,
        bind(S) {
          const seg = $(id);
          const sync = () => [...seg.children].forEach((b) => b.classList.toggle('active', b.dataset.v === String(S[key])));
          seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S[key] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; Kit.store.set(store + key, S[key]); sync(); b.blur(); });
          sync();
        } };
    },
  };

  function numpad(onKey) {
    const pad = Kit.el('div', { class: 'numpad' });
    ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓'].forEach((k) => {
      const b = Kit.el('button', { class: k === '✓' ? 'ok' : k === '⌫' ? 'del' : '' }, k);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); onKey(k); });
      pad.append(b);
    });
    return pad;
  }

  // ================================================================ CHAIN
  const Chain = {
    id: 'brain-chain', icon: '🔗', color: 'orange', title: 'Brain Chain',
    help: ['Solve the sum <b>in your head</b> and remember the answer.', 'Press <b>Next</b> — a new sum appears.', 'Now type the answer of the sum from <b>before</b>!', 'Finish 3 chains to win. You have 3 ❤️.'],
    S: { back: Kit.store.get('chain:back', 1), level: Kit.store.get('chain:level', 1) },
    init() {
      const a = shell.seg('back', 'Remember how many steps back?', [[1, '1'], [2, '2'], [3, '3']], 'back', 'chain:');
      const b = shell.seg('level', 'Starting level', [[1, '🌱 Easy'], [2, '🌿 Medium'], [3, '🌳 Hard']], 'level', 'chain:');
      $('settings').innerHTML = a.html + b.html; a.bind(this.S); b.bind(this.S);
      shell.setStats([['c-score', 'Score'], ['c-lives', 'Lives'], ['c-chain', 'Chain'], ['c-level', 'Level']]);
      $('c-lives').classList.add('hearts');
      this.G = { score: 0, lives: 3 }; this.hud();
    },
    LEN: 5,
    start() {
      this.G = { running: true, score: 0, lives: 3, chain: 0, level: this.S.level, back: this.S.back };
      this.newChain();
    },
    newChain() {
      const G = this.G;
      G.eqs = Array.from({ length: this.LEN }, () => makeSum(G.level));
      G.k = 0; G.status = Array(this.LEN).fill('');
      this.hud(); this.render();
    },
    hud() {
      const G = this.G;
      shell.stat('c-score', G.score); shell.stat('c-lives', Kit.hearts(G.lives, 3));
      shell.stat('c-chain', G.running ? `${G.chain + 1}/3` : '–'); shell.stat('c-level', G.level || this.S.level);
    },
    render() {
      const G = this.G, k = G.k, N = G.back, showEq = k < this.LEN, askIdx = k - N;
      const links = G.eqs.map((e, i) => `<div class="link ${G.status[i] || (i === k ? 'now' : i < k ? 'mem' : '')}">${G.status[i] === 'ok' ? '✓' : G.status[i] === 'no' ? '✗' : i < k ? '🧠' : '#' + (i + 1)}</div>`).join('');
      view.innerHTML = `
        <div class="chain">${links}</div>
        <div class="prompt">${showEq ? (askIdx < 0 ? 'Solve this in your head and <b>remember</b> the answer!' : 'Remember this one too…') : 'No new sum — just remember!'}</div>
        <div class="equation ${showEq ? '' : 'hidden-eq'}">${showEq ? G.eqs[k].text + ' = ?' : '? ? ?'}</div>
        <div id="ask"></div>`;
      const ask = $('ask');
      if (askIdx < 0) {
        const next = Kit.el('button', { class: 'btn orange big' }, 'Next ▶');
        next.onclick = () => this.advance();
        ask.append(next);
        setTimeout(() => next.focus(), 30);
      } else {
        const stepsWord = N === 1 ? 'the sum before' : `the sum ${N} steps back (#${askIdx + 1})`;
        const input = Kit.el('input', { class: 'answer-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 4, 'aria-label': 'Answer' });
        ask.className = 'ask-row';
        ask.append(Kit.el('div', { class: 'ask-col' }, Kit.el('div', { class: 'prompt', html: `What was the answer to<br><b>${stepsWord}</b>?` }), input), numpad((key) => {
            if (key === '⌫') input.value = input.value.slice(0, -1);
            else if (key === '✓') this.submit(input);
            else if (input.value.length < 4) input.value += key;
          }));
        input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, ''); });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.submit(input); } });
        setTimeout(() => input.focus(), 30);
      }
    },
    submit(input) {
      const G = this.G; if (G.locked || input.value === '') return;
      const idx = G.k - G.back, right = G.eqs[idx].ans, ok = +input.value === right;
      G.locked = true;
      input.classList.add(ok ? 'good' : 'bad');
      if (ok) { G.status[idx] = 'ok'; G.score += 10 * G.level; Kit.sound.good(); Kit.floatAt(input, '+' + 10 * G.level, '#15803d'); }
      else {
        G.status[idx] = 'no'; G.lives--; Kit.sound.bad(); Kit.shake(input);
        Kit.toast(`${G.eqs[idx].text} = ${right}`, 'bad');
      }
      this.hud();
      later(() => {
        G.locked = false;
        if (G.lives <= 0) return this.finish(false);
        this.advance();
      }, ok ? 650 : 1500);
    },
    advance() {
      const G = this.G; G.k++;
      if (G.k >= this.LEN + G.back) {
        const perfect = G.status.every((s) => s === 'ok');
        G.score += 50 * G.level + (perfect ? 50 : 0); G.chain++;
        Kit.sound.win(); Kit.toast(perfect ? '🔗 Perfect chain! +bonus' : '🔗 Chain complete!', 'good');
        if (G.chain >= 3) return this.finish(true);
        G.level = Math.min(5, G.level + 1);
        return later(() => this.newChain(), 400);
      }
      this.render();
    },
    finish(won) {
      const G = this.G; G.running = false; this.hud(); end();
      Kit.results({ gameId: this.id, won, score: G.score, stars: won ? G.lives : 0, emoji: won ? '🔗' : '🧠', title: won ? 'Chain master!' : 'Out of hearts',
        lines: [`Chains finished: <b>${G.chain}</b> of 3`], actions: [{ label: '▶ Play again', cls: 'orange', onClick: begin }, { label: 'Close', cls: 'ghost' }] });
    },
    onKey(e) {
      if (e.key === 'Enter' && !this.G.locked && this.G.k - this.G.back < 0) { e.preventDefault(); this.advance(); }
    },
  };

  // ================================================================ SPEED
  const Speed = {
    id: 'speed-math', icon: '⚡', color: 'yellow', title: 'Speed Math',
    help: ['Solve as many sums as you can in <b>60 seconds</b>.', 'Just type the answer — it checks by itself!', 'Get answers right in a row for a <b>streak bonus</b> 🔥.'],
    S: { op: Kit.store.get('speed:op', 'mix'), level: Kit.store.get('speed:level', 1) },
    init() {
      const a = shell.seg('op', 'Type of sums', [['+', '➕'], ['−', '➖'], ['×', '✖️'], ['mix', '🔀 Mix']], 'op', 'speed:');
      const b = shell.seg('level', 'Level', [[1, '🌱 Easy'], [2, '🌿 Medium'], [3, '🌳 Hard']], 'level', 'speed:');
      $('settings').innerHTML = a.html + b.html; a.bind(this.S); b.bind(this.S);
      shell.setStats([['s-score', 'Score'], ['s-correct', 'Correct'], ['s-streak', 'Streak 🔥']]);
      this.G = { score: 0, correct: 0, streak: 0 }; this.hud();
    },
    TIME: 60,
    start() {
      this.G = { running: true, score: 0, correct: 0, wrong: 0, streak: 0, best: 0, left: this.TIME, q: null };
      view.innerHTML = `
        <div class="ask-row"><div class="timer-ring" id="ring"><span id="secs">${this.TIME}</span></div><div class="equation" id="sq"></div></div>
        <div class="ask-row"><input class="answer-input" id="sa" type="text" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="Answer"><div id="pad"></div></div>`;
      const input = $('sa');
      $('pad').append(numpad((k) => { if (k === '⌫') input.value = input.value.slice(0, -1); else if (k === '✓') this.check(true); else input.value += k; this.check(false); }));
      input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, ''); this.check(false); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.check(true); } });
      this.next(); input.focus(); this.hud();
      const t0 = performance.now();
      this.tick = setInterval(() => {
        const left = Math.max(0, this.TIME - (performance.now() - t0) / 1000);
        this.G.left = left; $('secs').textContent = Math.ceil(left); $('ring').style.setProperty('--p', (left / this.TIME) * 100);
        if (left <= 0) this.finish();
      }, 100);
    },
    next() {
      let q; do { q = makeSum(this.S.level + (this.G.correct >= 15 ? 1 : 0), this.S.op); } while (this.G.q && q.text === this.G.q.text);
      this.G.q = q; $('sq').textContent = q.text + ' = ?'; $('sa').value = ''; $('sa').className = 'answer-input';
    },
    check(force) {
      const G = this.G, input = $('sa'); if (!G.running || !input.value) return;
      const want = String(G.q.ans);
      if (input.value === want) {
        G.correct++; G.streak++; G.best = Math.max(G.best, G.streak);
        const pts = 10 + Math.min(20, G.streak * 2); G.score += pts;
        Kit.sound.good(); Kit.floatAt(input, '+' + pts, '#15803d');
        if (G.streak % 5 === 0) Kit.toast(`🔥 ${G.streak} in a row!`, 'good');
        this.next();
      } else if (force || input.value.length >= want.length) {
        G.wrong++; G.streak = 0; Kit.sound.bad(); Kit.shake(input); input.classList.add('bad');
        Kit.toast(`${G.q.text} = ${want}`, 'bad');
        later(() => this.G.running && this.next(), 700);
      }
      this.hud();
    },
    hud() { shell.stat('s-score', this.G.score); shell.stat('s-correct', this.G.correct); shell.stat('s-streak', this.G.streak); },
    finish() {
      clearInterval(this.tick); if (!this.G.running) return;
      const G = this.G; G.running = false; end();
      Kit.results({ gameId: this.id, won: G.correct > 0, score: G.score, stars: G.correct >= 20 ? 3 : G.correct >= 12 ? 2 : G.correct >= 5 ? 1 : 0,
        emoji: '⚡', title: "Time's up!", lines: [`Correct: <b>${G.correct}</b> · Wrong: <b>${G.wrong}</b>`, `Longest streak: <b>${G.best}</b> 🔥`],
        actions: [{ label: '▶ Play again', cls: 'yellow', onClick: begin }, { label: 'Close', cls: 'ghost' }] });
    },
    stop() { clearInterval(this.tick); },
    onKey() {},
  };

  // ============================================================== PATTERN
  const PCOLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f43f5e', '#a855f7', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1'];
  const Pattern = {
    id: 'pattern-memory', icon: '🟪', color: 'purple', title: 'Pattern Memory',
    help: ['Watch the squares light up.', 'Tap them in the <b>same order</b> (or press the number keys).', 'Each round adds one more step. A mistake costs a ❤️ and replays the pattern.'],
    S: { size: Kit.store.get('pat:size', 3), speed: Kit.store.get('pat:speed', 2) },
    init() {
      const a = shell.seg('size', 'Board', [[3, '3 × 3'], [4, '4 × 4']], 'size', 'pat:');
      const b = shell.seg('speed', 'Speed', [[1, '🐢 Slow'], [2, 'Normal'], [3, '🐇 Fast']], 'speed', 'pat:');
      $('settings').innerHTML = a.html + b.html; a.bind(this.S); b.bind(this.S);
      shell.setStats([['p-score', 'Score'], ['p-lives', 'Lives'], ['p-len', 'Pattern']]);
      $('p-lives').classList.add('hearts');
      this.G = { score: 0, lives: 3, seq: [] }; this.hud();
    },
    start() {
      const n = this.S.size;
      this.G = { running: true, score: 0, lives: 3, seq: [], pos: 0, busy: true, round: 0 };
      view.innerHTML = `<div class="prompt" id="pp">Watch carefully…</div>
        <div class="pattern-grid locked" id="pg" style="grid-template-columns:repeat(${n},auto);--n:${n}">
        ${Array.from({ length: n * n }, (_, i) => `<button data-i="${i}" style="--pc:${PCOLORS[i]}">${n === 3 ? i + 1 : ''}</button>`).join('')}</div>`;
      $('pg').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); this.press(+b.dataset.i); } });
      for (let i = 0; i < 2; i++) this.G.seq.push(Kit.rand(0, n * n - 1));
      this.nextRound();
    },
    nextRound() {
      const G = this.G; let r;
      do { r = Kit.rand(0, this.S.size ** 2 - 1); } while (r === G.seq[G.seq.length - 1]);
      G.seq.push(r); G.round++; this.hud(); later(() => this.play(), 700);
    },
    play() {
      const G = this.G; G.busy = true; G.pos = 0; $('pg').classList.add('locked'); $('pp').textContent = '👀 Watch carefully…';
      const gap = [0, 750, 550, 380][this.S.speed];
      G.seq.forEach((i, k) => later(() => this.flash(i, gap * 0.7), k * gap));
      later(() => { G.busy = false; $('pg').classList.remove('locked'); $('pp').textContent = '👆 Your turn!'; }, G.seq.length * gap);
    },
    flash(i, ms) {
      const b = $('pg').children[i]; if (!b) return;
      b.classList.add('lit'); Kit.sound.note([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36][i]);
      setTimeout(() => b.classList.remove('lit'), ms);
    },
    press(i) {
      const G = this.G; if (!G.running || G.busy) return;
      if (i === G.seq[G.pos]) {
        this.flash(i, 220); G.pos++;
        if (G.pos >= G.seq.length) {
          G.busy = true; G.score += G.seq.length * 10; this.hud();
          $('pp').textContent = '🌟 Great!'; Kit.toast(`🌟 ${G.seq.length} steps!`, 'good');
          later(() => this.nextRound(), 600);
        }
      } else {
        const b = $('pg').children[i]; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 400);
        Kit.sound.bad(); Kit.shake($('pg')); G.lives--; this.hud(); G.busy = true;
        if (G.lives <= 0) return later(() => this.finish(), 600);
        $('pp').textContent = 'Oops! Watch again…';
        later(() => this.play(), 1100);
      }
    },
    hud() { const G = this.G; shell.stat('p-score', G.score); shell.stat('p-lives', Kit.hearts(G.lives, 3)); shell.stat('p-len', G.seq.length || '–'); },
    finish() {
      const G = this.G; G.running = false; end();
      const best = G.seq.length - 1;
      Kit.results({ gameId: this.id, won: best >= 5, score: G.score, stars: best >= 9 ? 3 : best >= 7 ? 2 : best >= 5 ? 1 : 0, emoji: '🟪',
        title: best >= 5 ? 'Amazing memory!' : 'Good try!', lines: [`Longest pattern: <b>${best}</b> steps`],
        actions: [{ label: '▶ Play again', cls: 'purple', onClick: begin }, { label: 'Close', cls: 'ghost' }] });
    },
    onKey(e) { if (/^[1-9]$/.test(e.key) && this.S.size === 3) this.press(+e.key - 1); },
  };

  // ------------------------------------------------------------------ setup
  const MODES = { chain: Chain, speed: Speed, pattern: Pattern };
  const key = MODES[Kit.param('mode')] ? Kit.param('mode') : 'chain';
  const M = MODES[key];
  document.documentElement.style.setProperty('--accent', `var(--${M.color})`);
  document.documentElement.style.setProperty('--accent-d', `var(--${M.color}-d)`);
  document.title = M.title + ' — Play & Learn';
  Kit.topbar([{ label: 'Brain Games', href: 'game4/index.html' }, { label: M.title }]);
  $('mode-icon').textContent = M.icon; $('mode-title').textContent = M.title;
  $('help').innerHTML = M.help.map((h) => `<li>${h}</li>`).join('');
  $('start-btn').classList.add(M.color); $('overlay-btn').classList.add(M.color);
  M.init();
  Kit.fit($('board'), { mode: 'height', min: 360 });
  shell.overlay(M.icon, M.title, M.help[0], '▶ Start');

  function begin() {
    clearTimers(); if (M.stop) M.stop();
    shell.hideOverlay(); shell.lockSettings(true);
    $('start-btn').textContent = '🔄 Restart';
    M.start();
  }
  function end() { clearTimers(); shell.lockSettings(false); $('start-btn').textContent = '▶ Play again'; }
  $('start-btn').onclick = () => { $('start-btn').blur(); begin(); };
  $('overlay-btn').onclick = begin;
  document.addEventListener('keydown', (e) => { if (M.G && M.G.running) M.onKey(e); });
  window.__brain = { M, begin };
})();
