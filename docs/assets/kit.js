/* ==========================================================================
   Play & Learn — shared helpers for every page.
   Exposes a single global: window.Kit
   --------------------------------------------------------------------------
   ACCOUNTS: everything that is saved goes through Kit.store. Today it uses
   localStorage on this device. When real accounts are added, swap the four
   methods of `backend` below for API calls — no game code needs to change.
   ========================================================================== */
(function () {
  'use strict';

  // Root URL of the site (folder that contains /assets/)
  const scriptSrc = document.currentScript && document.currentScript.src;
  const ROOT = scriptSrc ? scriptSrc.replace(/assets\/kit\.js.*$/, '') : '/';

  // ---------------------------------------------------------------- storage
  const backend = {
    read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
    write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) {} },
  };
  const PREFIX = 'playlearn:';

  const profile = {
    get() {
      return backend.read(PREFIX + 'profile') || { id: 'guest', name: 'Guest', avatar: '🦊', signedIn: false };
    },
    set(changes) {
      const p = Object.assign(profile.get(), changes);
      backend.write(PREFIX + 'profile', p);
      renderPlayerChip();
      return p;
    },
  };

  const store = {
    _key(k) { return PREFIX + profile.get().id + ':' + k; },
    get(k, fallback) { const v = backend.read(store._key(k)); return v === null || v === undefined ? fallback : v; },
    set(k, v) { backend.write(store._key(k), v); },
    remove(k) { backend.remove(store._key(k)); },
  };

  const progress = {
    best(gameId) { return store.get('best:' + gameId, 0); },
    /** Save a score. Returns true if it is a new personal best. */
    record(gameId, score) {
      const prev = progress.best(gameId);
      const plays = store.get('plays:' + gameId, 0) + 1;
      store.set('plays:' + gameId, plays);
      if (score > prev) { store.set('best:' + gameId, score); return true; }
      return false;
    },
    plays(gameId) { return store.get('plays:' + gameId, 0); },
  };

  // ------------------------------------------------------------------ sound
  let audioCtx = null;
  let muted = backend.read(PREFIX + 'muted') === true;
  function ctx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.18, delay = 0) {
    if (muted) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const sound = {
    tone,
    tap() { tone(660, 0.06, 'triangle', 0.12); },
    good() { tone(660, 0.1, 'triangle'); tone(990, 0.14, 'triangle', 0.18, 0.08); },
    bad() { tone(220, 0.18, 'square', 0.08); tone(160, 0.22, 'square', 0.08, 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.11)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.25, 'sine', 0.18, i * 0.14)); },
    note(i) { // piano-ish note by index (0 = C4)
      const f = 261.63 * Math.pow(2, i / 12);
      tone(f, 0.35, 'triangle', 0.2); tone(f * 2, 0.2, 'sine', 0.05);
    },
    get muted() { return muted; },
    toggle() { muted = !muted; backend.write(PREFIX + 'muted', muted); renderSoundBtn(); return muted; },
  };

  // ---------------------------------------------------------------- speech
  function speak(text, lang = 'en') {
    if (!('speechSynthesis' in window) || muted) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  // ----------------------------------------------------------------- random
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // -------------------------------------------------------------------- DOM
  function el(tag, attrs = {}, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) n.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c !== null && c !== undefined) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ----------------------------------------------------------------- topbar
  let soundBtn = null, playerChip = null;
  function renderSoundBtn() { if (soundBtn) soundBtn.textContent = muted ? '🔇' : '🔊'; }
  function renderPlayerChip() {
    if (!playerChip) return;
    const p = profile.get();
    playerChip.innerHTML = `<span class="avatar">${esc(p.avatar)}</span><span>${esc(p.name)}</span>`;
  }

  /**
   * Adds the shared top bar.
   * crumbs: [{label, href}] relative to the site root, e.g. {label:'Snake', href:'game1/index.html'}
   */
  function topbar(crumbs = []) {
    const bar = el('header', { class: 'topbar' });
    bar.append(el('a', { class: 'brand', href: ROOT + 'index.html' }, el('span', { class: 'logo' }, '🎈'), 'Play & Learn'));
    const cr = el('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' });
    crumbs.forEach((c) => {
      cr.append(el('span', { class: 'sep' }, '›'));
      cr.append(c.href ? el('a', { href: ROOT + c.href }, c.label) : el('span', {}, c.label));
    });
    bar.append(cr, el('div', { class: 'spacer' }));
    soundBtn = el('button', { class: 'icon-btn', title: 'Sound on/off', 'aria-label': 'Toggle sound', onclick: () => sound.toggle() });
    playerChip = el('button', { class: 'icon-btn player-chip', title: 'Player profile', onclick: openProfile });
    bar.append(soundBtn, playerChip);
    document.body.prepend(bar);
    renderSoundBtn(); renderPlayerChip();
  }

  const AVATARS = ['🦊', '🐼', '🐯', '🐸', '🦄', '🐙', '🐵', '🐧', '🦁', '🐰', '🐨', '🐲'];
  function openProfile() {
    const p = profile.get();
    let chosen = p.avatar;
    const nameInput = el('input', { type: 'text', value: p.name === 'Guest' ? '' : p.name, placeholder: 'Your name', maxlength: 16, style: 'width:100%;font-size:1.1rem;text-align:center' });
    const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:14px 0' });
    AVATARS.forEach((a) => {
      const b = el('button', { class: 'icon-btn', style: 'height:52px;font-size:1.6rem;justify-content:center' + (a === chosen ? ';border-color:var(--accent);background:var(--bg)' : '') }, a);
      b.onclick = () => { chosen = a; [...grid.children].forEach((x) => { x.style.borderColor = ''; x.style.background = ''; }); b.style.borderColor = 'var(--accent)'; b.style.background = 'var(--bg)'; };
      grid.append(b);
    });
    const body = el('div', {}, nameInput, grid,
      el('p', { class: 'muted', style: 'font-size:.9rem;margin:0' }, '☁️ Accounts are coming soon. For now your scores are saved on this device.'));
    modal({
      emoji: chosen, title: 'Who is playing?', body,
      actions: [
        { label: 'Save', cls: 'green', onClick: () => profile.set({ name: nameInput.value.trim() || 'Guest', avatar: chosen }) },
        { label: 'Cancel', cls: 'ghost' },
      ],
    });
    setTimeout(() => nameInput.focus(), 50);
  }

  // ------------------------------------------------------------------ modal
  /**
   * modal({emoji, title, body (string html | Node), actions:[{label, cls, onClick, keep}], onClose, dismissable})
   * Returns a close() function. An action closes the modal unless its onClick returns false or keep is true.
   */
  function modal(opts) {
    const back = el('div', { class: 'modal-backdrop' });
    const box = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' });
    if (opts.emoji) box.append(el('div', { class: 'modal-emoji' }, opts.emoji));
    if (opts.title) box.append(el('h2', {}, opts.title));
    if (opts.body) {
      const b = el('div', { class: 'modal-body' });
      if (typeof opts.body === 'string') b.innerHTML = opts.body; else b.append(opts.body);
      box.append(b);
    }
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      back.remove(); document.removeEventListener('keydown', onKey, true);
      if (opts.onClose) opts.onClose();
    };
    const acts = el('div', { class: 'modal-actions' });
    (opts.actions || [{ label: 'OK' }]).forEach((a, i) => {
      const btn = el('button', { class: 'btn ' + (a.cls || 'blue') }, a.label);
      btn.onclick = () => { const r = a.onClick && a.onClick(); if (r !== false && !a.keep) close(); };
      if (i === 0) setTimeout(() => btn.focus(), 30);
      acts.append(btn);
    });
    box.append(acts);
    back.append(box);
    if (opts.dismissable !== false) back.addEventListener('click', (e) => { if (e.target === back) close(); });
    function onKey(e) {
      // Keep game key handlers from firing while a modal is open
      if (e.key === 'Escape' && opts.dismissable !== false) { e.stopPropagation(); close(); return; }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab' || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        e.stopPropagation(); return; // let the focused button/input handle it
      }
      e.stopPropagation(); e.preventDefault();
    }
    document.addEventListener('keydown', onKey, true);
    document.body.append(back);
    return close;
  }
  const isModalOpen = () => !!document.querySelector('.modal-backdrop');

  /** Standard end-of-round modal with score, stars and best score */
  function results({ gameId, won = true, title, emoji, score = 0, stars = null, lines = [], actions }) {
    const isBest = gameId ? progress.record(gameId, score) : false;
    const best = gameId ? progress.best(gameId) : null;
    const parts = [];
    if (stars !== null) parts.push(`<div class="stars">${[0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">⭐</span>`).join('')}</div>`);
    parts.push(`<div class="big-score">${score}</div><div class="label">points</div>`);
    if (gameId) parts.push(`<p style="margin:10px 0 0">${isBest && score > 0 ? '🏆 <b>New best score!</b>' : `Best: <b>${best}</b>`}</p>`);
    lines.forEach((l) => parts.push(`<p style="margin:6px 0 0">${l}</p>`));
    if (won) { sound.win(); confetti(); } else sound.lose();
    return modal({ emoji: emoji || (won ? '🎉' : '💫'), title: title || (won ? 'Great job!' : 'Nice try!'), body: parts.join(''), actions, dismissable: false });
  }

  // ------------------------------------------------------------------ toast
  let toastWrap = null;
  function toast(msg, type = '') {
    if (!toastWrap) { toastWrap = el('div', { class: 'toast-wrap' }); document.body.append(toastWrap); }
    while (toastWrap.children.length >= 3) toastWrap.firstChild.remove();
    const t = el('div', { class: 'toast ' + type }, msg);
    toastWrap.append(t);
    setTimeout(() => t.remove(), 2600);
  }

  // ---------------------------------------------------------------- effects
  const COLORS = ['#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#facc15', '#14b8a6'];
  function confetti(n = 90) {
    for (let i = 0; i < n; i++) {
      const p = el('div', { class: 'confetti-piece' });
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = pick(COLORS);
      p.style.animationDuration = 1.8 + Math.random() * 1.8 + 's';
      p.style.animationDelay = Math.random() * 0.5 + 's';
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      document.body.append(p);
      setTimeout(() => p.remove(), 4500);
    }
  }
  function floatText(x, y, text, color = '#15803d') {
    const f = el('div', { class: 'float-text' }, text);
    f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.color = color;
    document.body.append(f);
    setTimeout(() => f.remove(), 1000);
  }
  function floatAt(node, text, color) {
    const r = node.getBoundingClientRect();
    floatText(r.left + r.width / 2, r.top, text, color);
  }
  function shake(node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
  function popEl(node) { node.classList.remove('pop'); void node.offsetWidth; node.classList.add('pop'); }

  function hearts(n, max) { return '❤️'.repeat(Math.max(0, n)) + '🤍'.repeat(Math.max(0, max - n)); }

  /** Seconds -> m:ss */
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /** Read ?a=b query params */
  const param = (name, fallback = null) => new URLSearchParams(location.search).get(name) || fallback;

  /** Canvas helper: rounded rectangle path */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  // ------------------------------------------------------------ fit to screen
  /**
   * Keep a game board inside the visible screen.
   * Kit.fit(el, {w, h})          -> sets el's width so a w×h canvas (plus border) fits the free height
   * Kit.fit(el, {mode:'height'}) -> sets el's height to the free height (for DOM boards)
   * "Free height" = from el's top to the bottom of the window, minus whatever sits below el in its parent.
   */
  const fitted = [];
  let fitQueued = false;
  function refit() {
    if (fitQueued) return; fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      for (const { el, o } of fitted) {
        if (!el.isConnected) continue;
        const parent = el.parentElement;
        const gap = parseFloat(getComputedStyle(parent).rowGap) || 0;
        let below = 0;
        for (let n = el.nextElementSibling; n; n = n.nextElementSibling) if (n.offsetParent !== null) below += n.offsetHeight + gap;
        const page = el.closest('.page');
        const top = el.getBoundingClientRect().top + window.scrollY + (page ? page.scrollTop : 0);
        const bottomPad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 12 : 12;
        const avail = Math.max(o.min || 200, Math.floor(window.innerHeight - top - below - Math.min(bottomPad, 16) - 2));
        if (o.mode === 'height') { el.style.height = avail + 'px'; }
        else {
          const b = o.border === undefined ? 12 : o.border;
          const maxW = Math.min(parent.clientWidth, (o.maxScale || 1) * o.w + b);
          el.style.width = Math.floor(Math.min(maxW, ((avail - b) * o.w) / o.h + b)) + 'px';
        }
        if (o.onFit) o.onFit();
      }
    });
  }
  const fitRO = 'ResizeObserver' in window ? new ResizeObserver(refit) : null;
  function fit(el, o = {}) {
    fitted.push({ el, o });
    if (fitRO) [...el.parentElement.children].forEach((n) => { if (n !== el) fitRO.observe(n); });
    refit();
    return refit;
  }
  window.addEventListener('resize', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  // Warm up the font weights used on canvases/measured layouts so sizes don't jump later
  if (document.fonts && document.fonts.load) {
    ['500', '600', '700'].forEach((w) => document.fonts.load(`${w} 20px Fredoka`).catch(() => {}));
    document.fonts.load('800 20px Nunito').catch(() => {});
  }

  window.Kit = {
    ROOT, store, profile, progress, sound, speak, rand, pick, shuffle, el, esc,
    topbar, modal, isModalOpen, results, toast, confetti, floatText, floatAt, shake, pop: popEl,
    hearts, clock, param, roundRect, COLORS, fit, refit,
  };
})();
