/* Chess rules + a small alpha-beta computer player. Exposes window.ChessEngine.
   Board: 8x8 array, row 0 = rank 8. Pieces are 'wK', 'bP', ... or null. */
(function () {
  'use strict';
  const FILES = 'abcdefgh';
  const sqName = (r, c) => FILES[c] + (8 - r);
  const colorOf = (p) => (p ? p[0] : null);
  const other = (c) => (c === 'w' ? 'b' : 'w');
  const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function initial() {
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let c = 0; c < 8; c++) {
      board[0][c] = 'b' + back[c]; board[1][c] = 'bP';
      board[6][c] = 'wP'; board[7][c] = 'w' + back[c];
    }
    return { board, turn: 'w', castle: { wK: true, wQ: true, bK: true, bQ: true }, ep: null, half: 0, full: 1 };
  }

  function attacked(board, r, c, by) {
    const pr = by === 'w' ? r + 1 : r - 1; // pawn that attacks (r,c) sits one row "behind" from its view
    for (const dc of [-1, 1]) if (inside(pr, c + dc) && board[pr][c + dc] === by + 'P') return true;
    for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
      const rr = r + dr, cc = c + dc; if (inside(rr, cc) && board[rr][cc] === by + 'N') return true;
    }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue; const rr = r + dr, cc = c + dc;
      if (inside(rr, cc) && board[rr][cc] === by + 'K') return true;
    }
    const rays = [[1, 0, 'RQ'], [-1, 0, 'RQ'], [0, 1, 'RQ'], [0, -1, 'RQ'], [1, 1, 'BQ'], [1, -1, 'BQ'], [-1, 1, 'BQ'], [-1, -1, 'BQ']];
    for (const [dr, dc, kinds] of rays) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) {
        const p = board[rr][cc];
        if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === color + 'K') return [r, c];
    return null;
  }
  const inCheck = (s, color) => { const k = findKing(s.board, color); return !!k && attacked(s.board, k[0], k[1], other(color)); };

  function pseudo(s, onlyFrom) {
    const { board, turn } = s, moves = [];
    const add = (fr, fc, tr, tc, extra) => moves.push(Object.assign({ from: [fr, fc], to: [tr, tc], piece: board[fr][fc], captured: board[tr][tc] }, extra));
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p[0] !== turn) continue;
      if (onlyFrom && (onlyFrom[0] !== r || onlyFrom[1] !== c)) continue;
      const t = p[1];
      if (t === 'P') {
        const dir = turn === 'w' ? -1 : 1, start = turn === 'w' ? 6 : 1, last = turn === 'w' ? 0 : 7;
        const pushPromo = (tr, tc, extra = {}) => {
          if (tr === last) ['Q', 'R', 'B', 'N'].forEach((q) => add(r, c, tr, tc, Object.assign({ promo: q }, extra)));
          else add(r, c, tr, tc, extra);
        };
        if (inside(r + dir, c) && !board[r + dir][c]) {
          pushPromo(r + dir, c);
          if (r === start && !board[r + 2 * dir][c]) add(r, c, r + 2 * dir, c, { double: true });
        }
        for (const dc of [-1, 1]) {
          const tr = r + dir, tc = c + dc; if (!inside(tr, tc)) continue;
          if (board[tr][tc] && board[tr][tc][0] !== turn) pushPromo(tr, tc);
          else if (s.ep && s.ep[0] === tr && s.ep[1] === tc) add(r, c, tr, tc, { enPassant: true, captured: other(turn) + 'P' });
        }
      } else if (t === 'N' || t === 'K') {
        const deltas = t === 'N' ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
          : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dr, dc] of deltas) {
          const tr = r + dr, tc = c + dc;
          if (inside(tr, tc) && colorOf(board[tr][tc]) !== turn) add(r, c, tr, tc);
        }
        if (t === 'K') {
          const row = turn === 'w' ? 7 : 0, opp = other(turn);
          if (r === row && c === 4 && !attacked(board, row, 4, opp)) {
            if (s.castle[turn + 'K'] && board[row][7] === turn + 'R' && !board[row][5] && !board[row][6] && !attacked(board, row, 5, opp) && !attacked(board, row, 6, opp)) add(r, c, row, 6, { castle: 'K' });
            if (s.castle[turn + 'Q'] && board[row][0] === turn + 'R' && !board[row][1] && !board[row][2] && !board[row][3] && !attacked(board, row, 3, opp) && !attacked(board, row, 2, opp)) add(r, c, row, 2, { castle: 'Q' });
          }
        }
      } else {
        const dirs = t === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : t === 'B' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
          : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dr, dc] of dirs) {
          let tr = r + dr, tc = c + dc;
          while (inside(tr, tc)) {
            const q = board[tr][tc];
            if (!q) add(r, c, tr, tc);
            else { if (q[0] !== turn) add(r, c, tr, tc); break; }
            tr += dr; tc += dc;
          }
        }
      }
    }
    return moves;
  }

  function apply(s, m) {
    const board = s.board.map((row) => row.slice());
    const [fr, fc] = m.from, [tr, tc] = m.to, color = s.turn;
    board[tr][tc] = m.promo ? color + m.promo : board[fr][fc];
    board[fr][fc] = null;
    if (m.enPassant) board[fr][tc] = null;
    if (m.castle === 'K') { board[tr][5] = board[tr][7]; board[tr][7] = null; }
    if (m.castle === 'Q') { board[tr][3] = board[tr][0]; board[tr][0] = null; }
    const castle = Object.assign({}, s.castle);
    if (m.piece[1] === 'K') { castle[color + 'K'] = false; castle[color + 'Q'] = false; }
    const touch = (r, c) => {
      if (r === 7 && c === 0) castle.wQ = false; if (r === 7 && c === 7) castle.wK = false;
      if (r === 0 && c === 0) castle.bQ = false; if (r === 0 && c === 7) castle.bK = false;
    };
    touch(fr, fc); touch(tr, tc);
    return {
      board, turn: other(color), castle, ep: m.double ? [(fr + tr) / 2, fc] : null,
      half: m.piece[1] === 'P' || m.captured ? 0 : s.half + 1, full: s.full + (color === 'b' ? 1 : 0),
    };
  }

  function legal(s, from) {
    return pseudo(s, from).filter((m) => { const n = apply(s, m); return !inCheck(n, s.turn); });
  }

  function key(s) { // position key for repetition
    return s.board.map((r) => r.map((p) => p || '..').join('')).join('/') + s.turn + JSON.stringify(s.castle) + (s.ep ? s.ep.join() : '-');
  }

  function insufficient(board) {
    const pcs = []; for (const row of board) for (const p of row) if (p && p[1] !== 'K') pcs.push(p);
    if (!pcs.length) return true;
    if (pcs.length === 1 && (pcs[0][1] === 'B' || pcs[0][1] === 'N')) return true;
    return false;
  }

  /** Game result: null while playing, else {type, winner} */
  function result(s, history) {
    const moves = legal(s);
    if (!moves.length) return inCheck(s, s.turn) ? { type: 'checkmate', winner: other(s.turn) } : { type: 'stalemate' };
    if (insufficient(s.board)) return { type: 'material' };
    if (s.half >= 100) return { type: 'fifty' };
    if (history) { const k = key(s); if (history.filter((h) => h === k).length >= 3) return { type: 'repetition' }; }
    return null;
  }

  function san(s, m) {
    if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
    const t = m.piece[1], to = sqName(m.to[0], m.to[1]);
    let out = '';
    if (t === 'P') out = (m.captured ? FILES[m.from[1]] + 'x' : '') + to + (m.promo ? '=' + m.promo : '');
    else {
      const twins = legal(s).filter((o) => o.piece === m.piece && o.to[0] === m.to[0] && o.to[1] === m.to[1] && (o.from[0] !== m.from[0] || o.from[1] !== m.from[1]));
      let dis = '';
      if (twins.length) dis = twins.some((o) => o.from[1] === m.from[1]) ? String(8 - m.from[0]) : FILES[m.from[1]];
      out = t + dis + (m.captured ? 'x' : '') + to;
    }
    const n = apply(s, m);
    if (inCheck(n, n.turn)) out += legal(n).length ? '+' : '#';
    return out;
  }

  // ------------------------------------------------------------------- AI
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const PST = { // from white's view, row 0 = rank 8
    P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  };
  function evaluate(board) { // positive = good for white
    let score = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c]; if (!p) continue;
      const t = p[1];
      if (p[0] === 'w') score += VAL[t] + PST[t][r * 8 + c];
      else score -= VAL[t] + PST[t][(7 - r) * 8 + c];
    }
    return score;
  }
  function ordered(s) {
    return legal(s).sort((a, b) => (b.captured ? VAL[b.captured[1]] * 10 - VAL[b.piece[1]] : 0) + (b.promo ? 800 : 0) - ((a.captured ? VAL[a.captured[1]] * 10 - VAL[a.piece[1]] : 0) + (a.promo ? 800 : 0)));
  }
  function search(s, depth, alpha, beta, ply) {
    const moves = ordered(s);
    if (!moves.length) return inCheck(s, s.turn) ? -100000 + ply : 0;
    if (depth === 0) return (s.turn === 'w' ? 1 : -1) * evaluate(s.board);
    let best = -Infinity;
    for (const m of moves) {
      const v = -search(apply(s, m), depth - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  /** level 1 easy (depth 1 + randomness), 2 medium, 3 hard */
  function bestMove(s, level) {
    const depth = level === 1 ? 1 : level === 2 ? 2 : 3;
    const noise = level === 1 ? 120 : level === 2 ? 20 : 0;
    let best = null, bestV = -Infinity;
    for (const m of ordered(s)) {
      const a = noise ? -Infinity : bestV; // without randomness we can prune against the best so far
      const v = -search(apply(s, m), depth - 1, -Infinity, -a, 1) + Math.random() * noise;
      if (v > bestV) { bestV = v; best = m; }
    }
    return best;
  }

  window.ChessEngine = { initial, legal, apply, inCheck, result, san, key, bestMove, sqName, other, findKing };
})();
