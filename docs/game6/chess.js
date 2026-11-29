/* Chess UI */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const E = window.ChessEngine;
  Kit.topbar([{ label: 'Chess' }]);

  const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  const NAMES = {
    en: { P: 'Pawn', R: 'Rook', N: 'Knight', B: 'Bishop', Q: 'Queen', K: 'King' },
    hi: { P: 'प्यादा', R: 'हाथी', N: 'घोड़ा', B: 'ऊँट', Q: 'रानी', K: 'राजा' },
  };
  const HOW = {
    en: {
      P: 'moves forward one square (two squares on its first move). It captures one square diagonally forward.',
      R: 'moves in straight lines — up, down, left or right — as far as it likes.',
      N: 'jumps in an <b>L-shape</b>: two squares one way, then one square to the side. It can jump over pieces!',
      B: 'moves diagonally as far as it likes. It always stays on the same colour.',
      Q: 'is the strongest piece! It moves in straight lines <b>and</b> diagonals, as far as it likes.',
      K: 'moves one square in any direction. Keep him safe! He can also <b>castle</b> with a rook.',
    },
    hi: {
      P: 'एक कदम आगे चलता है (पहली चाल में दो कदम)। यह तिरछा एक कदम आगे मारता है।',
      R: 'सीधी लाइन में — ऊपर, नीचे, दाएँ या बाएँ — जितना चाहे चलता है।',
      N: '<b>L-आकार</b> में कूदता है: एक तरफ दो कदम, फिर बगल में एक कदम। यह मोहरों के ऊपर से कूद सकता है!',
      B: 'तिरछा जितना चाहे चलता है। यह हमेशा एक ही रंग के खानों पर रहता है।',
      Q: 'सबसे ताकतवर मोहरा! सीधी लाइन <b>और</b> तिरछा, जितना चाहे चलती है।',
      K: 'किसी भी दिशा में एक कदम चलता है। इसे बचाकर रखें! यह हाथी के साथ <b>कासलिंग</b> भी कर सकता है।',
    },
  };
  const T = {
    en: { canGo: 'It can go to', none: 'It has no moves right now.', toMove: (c) => `${c === 'w' ? 'White' : 'Black'} to move`, check: 'Check!', you: 'You', friend: 'Friend', cpu: 'Computer', white: 'White', black: 'Black' },
    hi: { canGo: 'यह जा सकता है:', none: 'अभी इसकी कोई चाल नहीं है।', toMove: (c) => `${c === 'w' ? 'सफ़ेद' : 'काले'} की चाल`, check: 'शह!', you: 'आप', friend: 'दोस्त', cpu: 'कंप्यूटर', white: 'सफ़ेद', black: 'काला' },
  };

  // --------------------------------------------------------------- settings
  const S = {
    opponent: Kit.store.get('chess:opponent', 'computer'), level: Kit.store.get('chess:level', '1'),
    color: Kit.store.get('chess:color', 'w'), lang: Kit.store.get('chess:lang', 'en'),
    showMoves: Kit.store.get('chess:show', true), teach: Kit.store.get('chess:teach', false),
  };
  ['opponent', 'level', 'color', 'lang'].forEach((k) => $(k).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const changed = S[k] !== b.dataset.v;
    S[k] = b.dataset.v; Kit.store.set('chess:' + k, S[k]); syncSettings(); b.blur();
    if (changed && (k === 'opponent' || k === 'color')) newGame();
    if (k === 'lang') { render(); teach(); }
  }));
  $('show-moves').checked = S.showMoves; $('teach').checked = S.teach;
  $('show-moves').onchange = (e) => { S.showMoves = e.target.checked; Kit.store.set('chess:show', S.showMoves); render(); };
  $('teach').onchange = (e) => { S.teach = e.target.checked; Kit.store.set('chess:teach', S.teach); syncSettings(); teach(); };
  function syncSettings() {
    ['opponent', 'level', 'color', 'lang'].forEach((k) => [...$(k).children].forEach((b) => b.classList.toggle('active', b.dataset.v === S[k])));
    $('ai-field').classList.toggle('hidden', S.opponent !== 'computer');
    $('color-field').classList.toggle('hidden', S.opponent !== 'computer');
    $('teach-box').classList.toggle('on', S.teach);
  }

  // ------------------------------------------------------------------ state
  let state, history, keys, sel, selMoves, flipped = false, over = null, thinking = false, aiTimer = null;
  const vsCpu = () => S.opponent === 'computer';
  const cpuColor = () => (S.color === 'w' ? 'b' : 'w');

  function newGame() {
    clearTimeout(aiTimer); thinking = false;
    state = E.initial(); history = []; keys = [E.key(state)]; sel = null; selMoves = []; over = null;
    flipped = vsCpu() && S.color === 'b';
    render(); teach();
    maybeAI();
  }

  // ------------------------------------------------------------------ board
  const boardEl = $('board');
  function render() {
    const t = T[S.lang];
    const last = history.length ? history[history.length - 1].move : null;
    const checkSq = E.inCheck(state, state.turn) ? E.findKing(state.board, state.turn) : null;
    let html = '';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const r = flipped ? 7 - i : i, c = flipped ? 7 - j : j;
      const p = state.board[r][c];
      const cls = ['sq', (r + c) % 2 ? 'dark' : 'light'];
      if (last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c))) cls.push('last');
      if (sel && sel[0] === r && sel[1] === c) cls.push('sel');
      if (checkSq && checkSq[0] === r && checkSq[1] === c) cls.push('check');
      let inner = '';
      if (j === 0) inner += `<span class="coord rank">${8 - r}</span>`;
      if (i === 7) inner += `<span class="coord file">${'abcdefgh'[c]}</span>`;
      if (p) inner += `<span class="piece ${p[0]}">${GLYPH[p[1]]}</span>`;
      if (S.showMoves && selMoves.some((m) => m.to[0] === r && m.to[1] === c)) inner += p || selMoves.find((m) => m.to[0] === r && m.to[1] === c).enPassant ? '<span class="ring"></span>' : '<span class="dot"></span>';
      html += `<div class="${cls.join(' ')}" data-r="${r}" data-c="${c}">${inner}</div>`;
    }
    boardEl.innerHTML = html;

    // status
    $('turn-dot').className = 'turn-dot ' + state.turn;
    if (over) {
      const msg = over.type === 'checkmate' ? `Checkmate! ${over.winner === 'w' ? t.white : t.black} wins 🏆` : over.type === 'stalemate' ? 'Stalemate — draw 🤝' :
        over.type === 'material' ? 'Draw — not enough pieces 🤝' : over.type === 'fifty' ? 'Draw — 50-move rule 🤝' : 'Draw — repeated position 🤝';
      $('status').textContent = msg; $('status-sub').textContent = 'Press New game to play again.';
    } else {
      $('status').textContent = t.toMove(state.turn) + (checkSq ? ' — ' + t.check : '');
      $('status-sub').textContent = thinking ? '🤖 Thinking…' : vsCpu() && state.turn === S.color ? 'Your turn! Click a piece.' : vsCpu() ? '' : 'Click a piece to see where it can go.';
    }
    $('undo-btn').disabled = !history.length || thinking;

    // strips: captured pieces
    const caps = { w: [], b: [] };
    history.forEach((h) => { if (h.move.captured) caps[h.move.piece[0]].push(h.move.captured[1]); });
    const order = 'QRBNP';
    const val = { Q: 9, R: 5, B: 3, N: 3, P: 1 };
    const sum = (arr) => arr.reduce((s, p) => s + val[p], 0);
    const strip = (color) => {
      const name = vsCpu() ? (color === S.color ? `${Kit.profile.get().avatar} ${t.you}` : `🤖 ${t.cpu}`) : (color === 'w' ? `⚪ ${t.white}` : `⚫ ${t.black}`);
      const mine = caps[color].sort((a, b) => order.indexOf(a) - order.indexOf(b));
      const adv = sum(caps[color]) - sum(caps[E.other(color)]);
      return { html: `<div class="who">${name}</div><div class="captured">${mine.map((p) => GLYPH[p]).join('')}${adv > 0 ? `<span class="adv">+${adv}</span>` : ''}</div>`, active: !over && state.turn === color };
    };
    const top = strip(flipped ? 'w' : 'b'), bottom = strip(flipped ? 'b' : 'w');
    $('strip-top').innerHTML = top.html; $('strip-top').classList.toggle('active', top.active);
    $('strip-bottom').innerHTML = bottom.html; $('strip-bottom').classList.toggle('active', bottom.active);

    // move list
    const pairs = [];
    history.forEach((h, i) => { if (i % 2 === 0) pairs.push([h.san]); else pairs[pairs.length - 1].push(h.san); });
    $('moves').innerHTML = pairs.map((p) => `<li><span class="m">${p[0]}</span><span class="m">${p[1] || ''}</span></li>`).join('');
    $('moves').scrollTop = $('moves').scrollHeight;
  }

  function teach(piece, moves) {
    const box = $('teach-box');
    if (!S.teach) return;
    const L = S.lang;
    if (!piece) { box.innerHTML = L === 'en' ? '🎓 Click any piece and I will tell you how it moves.' : '🎓 किसी भी मोहरे पर क्लिक करें, मैं बताऊँगा कि वह कैसे चलता है।'; return; }
    const name = NAMES[L][piece[1]];
    const targets = moves.map((m) => E.sqName(m.to[0], m.to[1]));
    const text = `<b>${name}</b> ${HOW[L][piece[1]]}<br>${targets.length ? `${T[L].canGo} <b>${[...new Set(targets)].join(', ')}</b>` : T[L].none}`;
    box.innerHTML = text;
    Kit.speak(box.textContent, L);
  }

  // ---------------------------------------------------------------- clicks
  boardEl.addEventListener('click', (e) => {
    const sq = e.target.closest('.sq'); if (!sq || over || thinking) return;
    if (vsCpu() && state.turn !== S.color) return;
    const r = +sq.dataset.r, c = +sq.dataset.c, p = state.board[r][c];
    if (sel) {
      const choices = selMoves.filter((m) => m.to[0] === r && m.to[1] === c);
      if (choices.length) {
        if (choices.length > 1) return choosePromotion(choices);
        return play(choices[0]);
      }
    }
    if (p && p[0] === state.turn) {
      sel = [r, c]; selMoves = E.legal(state, sel);
      Kit.sound.tap(); render(); teach(p, selMoves);
      return;
    }
    if (p && p[0] !== state.turn && !sel) { sq.classList.add('bump'); Kit.toast(S.lang === 'en' ? `It's ${state.turn === 'w' ? 'White' : 'Black'}'s turn` : T.hi.toMove(state.turn)); }
    sel = null; selMoves = []; render();
  });

  function choosePromotion(choices) {
    const color = state.turn;
    const wrap = Kit.el('div', { class: 'promo' });
    let close;
    ['Q', 'R', 'B', 'N'].forEach((q) => {
      const b = Kit.el('button', { style: color === 'w' ? 'color:#fff;-webkit-text-stroke:1px #333' : 'color:#262a3d' }, GLYPH[q]);
      b.onclick = () => { close(); play(choices.find((m) => m.promo === q)); };
      wrap.append(b);
    });
    close = Kit.modal({ emoji: '👑', title: 'Choose a new piece', body: wrap, actions: [{ label: 'Cancel', cls: 'ghost' }] });
  }

  function play(m) {
    const notation = E.san(state, m);
    history.push({ state, move: m, san: notation });
    state = E.apply(state, m); keys.push(E.key(state));
    sel = null; selMoves = [];
    if (m.captured) Kit.sound.tone(330, 0.12, 'triangle', 0.2); else Kit.sound.tone(520, 0.07, 'triangle', 0.15);
    over = E.result(state, keys);
    if (!over && E.inCheck(state, state.turn)) { Kit.sound.tone(880, 0.15, 'square', 0.06); }
    render(); teach();
    if (over) return gameOver();
    maybeAI();
  }

  function maybeAI() {
    if (!vsCpu() || over || state.turn !== cpuColor()) return;
    thinking = true; render();
    aiTimer = setTimeout(() => {
      const m = E.bestMove(state, +S.level);
      thinking = false;
      if (m) play(m);
    }, 350);
  }

  function gameOver() {
    if (over.type === 'checkmate') {
      const youWon = !vsCpu() || over.winner === S.color;
      Kit.results({
        gameId: vsCpu() ? 'chess' : null, won: youWon, score: vsCpu() && youWon ? 100 * +S.level : 0, stars: vsCpu() ? (youWon ? +S.level : 0) : null,
        emoji: youWon ? '🏆' : '🤖', title: vsCpu() ? (youWon ? 'Checkmate! You win!' : 'The computer wins') : `${over.winner === 'w' ? 'White' : 'Black'} wins!`,
        lines: [`Game finished in ${Math.ceil(history.length / 2)} moves.`],
        actions: [{ label: '✨ New game', cls: 'blue', onClick: newGame }, { label: 'Look at the board', cls: 'ghost' }],
      });
    } else {
      Kit.modal({ emoji: '🤝', title: "It's a draw!", body: $('status').textContent, actions: [{ label: '✨ New game', cls: 'blue', onClick: newGame }, { label: 'Close', cls: 'ghost' }] });
    }
  }

  $('new-btn').onclick = newGame;
  $('flip-btn').onclick = () => { flipped = !flipped; render(); };
  $('undo-btn').onclick = () => {
    if (!history.length || thinking) return;
    clearTimeout(aiTimer);
    // vs computer: take back the computer's reply as well as your move
    let n = vsCpu() ? (state.turn === S.color ? 2 : 1) : 1;
    n = Math.min(n, history.length);
    for (let i = 0; i < n; i++) { state = history.pop().state; keys.pop(); }
    over = null; sel = null; selMoves = []; render(); teach();
    maybeAI();
  };

  syncSettings(); newGame();
  window.__chess = { get state() { return state; }, play, E, newGame, S };
})();
