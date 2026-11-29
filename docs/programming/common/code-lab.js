/* Coding Lab engine — shared by the Python and Arduino courses.
   A course page sets window.COURSE = { id, name, icon, color, commentMark, tryLinks:[{href,label}], tutor:[{keys,en,hi}], tutorFallback:{en,hi} }
   and loads levels.js (window.CODE_LEVELS) before this file. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const C = window.COURSE, LV = window.CODE_LEVELS;
  const ids = Object.keys(LV).map(Number).sort((a, b) => a - b);
  document.documentElement.style.setProperty('--accent', `var(--${C.color})`);
  document.documentElement.style.setProperty('--accent-d', `var(--${C.color}-d)`);
  Kit.topbar([{ label: 'Coding Lab', href: 'programming/index.html' }, { label: C.name }]);

  const prog = () => Kit.store.get('code:' + C.id, {});
  const saveProg = (p) => Kit.store.set('code:' + C.id, p);
  let lang = Kit.store.get('code:lang', 'en');
  let level = null, step = 'learn';
  const tryLinks = C.tryLinks || (C.tryLink ? [C.tryLink] : []);
  const tryHtml = () => tryLinks.map((t) => `<a class="btn ghost" href="${t.href}" target="_blank" rel="noopener">${t.label}</a>`).join('');
  const isDone = (st) => st && st.order && st.typed;

  // ------------------------------------------------------------- level map
  function showMap() {
    window.speechSynthesis && speechSynthesis.cancel();
    level = null; history.replaceState(null, '', location.pathname);
    const p = prog();
    const done = ids.filter((i) => isDone(p[i])).length;
    $('app').innerHTML = `
      <div class="page-head"><h1>${C.icon} ${C.name}</h1><p>${done} of ${ids.length} levels finished. Pick a level to start!</p></div>
      <div class="level-grid">${ids.map((i) => {
        const L = LV[i], st = p[i] || {};
        const complete = isDone(st);
        return `<button class="tile ${L.assignment ? 'orange' : C.color} level-card" data-l="${i}">
          <div class="tile-icon">${complete ? '✓' : i}</div>
          <h3>${Kit.esc(L.title.replace(/^Level \d+:\s*/, ''))}</h3>
          <div class="checks">${L.assignment
            ? `<span class="badge ${complete ? 'best' : ''}">${complete ? '✓' : '📝'} Assignment</span>`
            : `<span class="badge ${st.order ? 'best' : ''}">${st.order ? '✓' : '○'} Order</span><span class="badge ${st.typed ? 'best' : ''}">${st.typed ? '✓' : '○'} Type</span>`}</div>
          <div class="tile-foot"><span class="muted">Level ${i}</span><span class="play">${complete ? 'Play again ▶' : 'Start ▶'}</span></div>
        </button>`;
      }).join('')}</div>`;
    $('app').querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => openLevel(+b.dataset.l)));
  }

  // ----------------------------------------------------------------- level
  function openLevel(i, s = 'learn') {
    level = i; step = s;
    history.replaceState(null, '', '?level=' + i);
    const L = LV[i];
    $('app').innerHTML = `
      <div class="lab-head">
        <div><div class="label">${C.name} · Level ${i} of ${ids.length}</div><h1>${Kit.esc(L.title.replace(/^Level \d+:\s*/, ''))}</h1></div>
        <div class="row"><button class="btn ghost small" id="map-btn">🗺️ All levels</button>${i < ids[ids.length - 1] ? '<button class="btn ghost small" id="skip-btn">Next level ▶</button>' : ''}</div>
      </div>
      <div class="lab">
        <div>
          <div class="steps" id="steps"></div>
          <div class="card" id="step-body"></div>
        </div>
        <aside class="tutor card">
          <div class="row" style="justify-content:space-between"><h3>🤖 Code Buddy</h3><div class="seg" id="lang"><button data-v="en">EN</button><button data-v="hi">हिं</button></div></div>
          <div class="chat" id="chat"></div>
          <div class="chips" id="chips"></div>
          <div class="row" style="flex-wrap:nowrap"><input type="text" id="ask" placeholder="Ask a question…" style="flex:1;min-width:0"><button class="btn small" id="ask-btn">Ask</button></div>
        </aside>
      </div>`;
    $('map-btn').onclick = showMap;
    if ($('skip-btn')) $('skip-btn').onclick = () => openLevel(i + 1);
    $('lang').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.v; Kit.store.set('code:lang', lang); syncLang(); if (step === 'learn') renderStep(); });
    $('ask-btn').onclick = ask;
    $('ask').addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
    syncLang();
    bot(lang === 'hi' ? `Namaste! Level ${i} mein aapka swagat hai. Mujhse kuch bhi poochhein 👋` : `Hi! Welcome to level ${i}. Ask me anything about the code 👋`);
    renderSteps(); renderStep();
  }
  function syncLang() {
    [...$('lang').children].forEach((b) => b.classList.toggle('active', b.dataset.v === lang));
    $('chips').innerHTML = C.tutor.slice(0, 6).map((t) => `<button>${t.keys[0]}</button>`).join('');
    $('chips').querySelectorAll('button').forEach((b) => (b.onclick = () => { $('ask').value = b.textContent; ask(); }));
  }

  const STEPS = [['learn', '📖 Learn'], ['order', '🧩 Put in order'], ['type', '⌨️ Type it']];
  const ASSIGN_STEPS = [['learn', '📝 The task'], ['type', '⌨️ Write it']];
  function renderSteps() {
    const st = prog()[level] || {};
    $('steps').innerHTML = (LV[level].assignment ? ASSIGN_STEPS : STEPS).map(([k, label], n) =>
      `<button class="step-tab ${k === step ? 'active' : ''} ${st[k] || (k === 'learn' && (st.order || st.typed)) ? 'done' : ''}" data-s="${k}"><span class="num">${st[k] ? '✓' : n + 1}</span>${label}</button>`).join('');
    $('steps').querySelectorAll('button').forEach((b) => (b.onclick = () => { step = b.dataset.s; renderSteps(); renderStep(); }));
  }

  function renderStep() {
    const L = LV[level], body = $('step-body');
    window.speechSynthesis && speechSynthesis.cancel();
    if (L.assignment && step === 'order') step = 'type';
    if (step === 'learn') {
      const text = (L.instructions && (L.instructions[lang] || L.instructions.en)) || '';
      body.innerHTML = `
        <div class="row" style="justify-content:space-between"><h3>📖 What you will learn</h3>
          <div class="row"><button class="btn small ${C.color}" id="read-btn">🔊 Read aloud</button><button class="btn small ghost" id="stop-btn">⏹ Stop</button></div></div>
        <p class="learn-text">${Kit.esc(text)}</p>
        ${L.assignment ? `<div class="feedback" style="background:#fff7ed;color:#9a3412">📝 <b>Assignment:</b> there is no starter code — plan it, write it yourself, then test it on a simulator.</div>`
          : `<div class="label" style="margin:16px 0 8px">The code for this level</div>
        <pre class="answer">${Kit.esc(L.correctCode)}</pre>`}
        <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn ${C.color}" id="go-order">${L.assignment ? 'Next: write it ▶' : 'Next: put it in order ▶'}</button></div>`;
      $('read-btn').onclick = () => { Kit.speak(text, lang); if (Kit.sound.muted) Kit.toast('Sound is off — turn it on with 🔇 at the top'); };
      $('stop-btn').onclick = () => window.speechSynthesis && speechSynthesis.cancel();
      $('go-order').onclick = () => { step = L.assignment ? 'type' : 'order'; renderSteps(); renderStep(); };
    } else if (step === 'order') renderOrder(body, L);
    else if (L.assignment) renderAssignment(body, L);
    else renderType(body, L);
  }

  // ---------------------------------------------------- step: assignment
  // No answer to compare against: the learner writes it, tests it on a simulator, then marks it done.
  function renderAssignment(body, L) {
    const draft = Kit.store.get(`code:${C.id}:draft:${level}`, '');
    const task = (L.instructions && (L.instructions[lang] || L.instructions.en)) || '';
    body.innerHTML = `
      <h3>⌨️ Write your own sketch</h3>
      <details class="muted" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:800">Show the task again</summary><p class="learn-text">${Kit.esc(task)}</p></details>
      <div class="editor"><textarea id="code" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="void setup() {&#10;  &#10;}&#10;&#10;void loop() {&#10;  &#10;}"></textarea></div>
      <div class="row" style="margin-top:14px;justify-content:space-between">
        <div class="row"><button class="btn ghost" id="copy">📋 Copy code</button>${tryHtml()}</div>
        <button class="btn green" id="mark-done">✓ I tested it — done!</button>
      </div>
      <div id="fb"></div>`;
    const ta = $('code'); ta.value = draft;
    ta.addEventListener('input', () => Kit.store.set(`code:${C.id}:draft:${level}`, ta.value));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); }
    });
    $('copy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(ta.value).then(() => Kit.toast('Copied! Paste it into the simulator.'), () => {}); };
    $('mark-done').onclick = () => {
      const code = ta.value;
      if (!/void\s+setup\s*\(/.test(code) || !/void\s+loop\s*\(/.test(code)) {
        Kit.sound.bad();
        $('fb').innerHTML = '<div class="feedback bad">Your sketch needs both <code>void setup()</code> and <code>void loop()</code>. Write them, test on the simulator, then try again.</div>';
        return;
      }
      $('fb').innerHTML = '<div class="feedback good">🎉 Great work finishing the assignment!</div>';
      const p = prog(); p[level] = Object.assign({}, p[level], { order: true }); saveProg(p);
      markDone('typed');
    };
    setTimeout(() => ta.focus(), 30);
  }

  // ------------------------------------------------------- step: ordering
  const isBlank = (l) => l.trim() === '';
  function renderOrder(body, L) {
    const lines = L.wordBlocks.filter((l) => !isBlank(l));
    let shuffled; do { shuffled = Kit.shuffle(lines); } while (lines.length > 2 && shuffled.join('\n') === lines.join('\n'));
    body.innerHTML = `
      <h3>🧩 Put the lines in the right order</h3>
      <p class="muted">Drag the lines, or use the ▲ ▼ buttons. Then press <b>Check</b>.</p>
      <ul class="lines" id="lines">${shuffled.map((l) => `<li class="line" draggable="true"><code>${Kit.esc(l)}</code><button class="mv" data-d="-1" aria-label="Move up">▲</button><button class="mv" data-d="1" aria-label="Move down">▼</button></li>`).join('')}</ul>
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn ghost" id="reshuffle">🔀 Shuffle</button><button class="btn green" id="check-order">✓ Check</button></div>
      <div id="fb"></div>`;
    const list = $('lines');
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.mv'); if (!b) return;
      const li = b.closest('.line'); clearMarks();
      if (b.dataset.d === '-1' && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
      if (b.dataset.d === '1' && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
    });
    let drag = null;
    list.addEventListener('dragstart', (e) => { drag = e.target.closest('.line'); if (drag) { drag.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; } });
    list.addEventListener('dragend', () => { if (drag) drag.classList.remove('dragging'); drag = null; clearMarks(); });
    list.addEventListener('dragover', (e) => {
      e.preventDefault(); if (!drag) return;
      const after = [...list.querySelectorAll('.line:not(.dragging)')].find((el) => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      if (after) list.insertBefore(drag, after); else list.append(drag);
    });
    const clearMarks = () => list.querySelectorAll('.line').forEach((x) => x.classList.remove('ok', 'no'));
    $('reshuffle').onclick = () => renderOrder(body, L);
    $('check-order').onclick = () => {
      const got = [...list.querySelectorAll('code')].map((c) => c.textContent);
      let right = 0;
      [...list.children].forEach((li, k) => { const ok = got[k].trim() === lines[k].trim(); li.classList.toggle('ok', ok); li.classList.toggle('no', !ok); if (ok) right++; });
      if (right === lines.length) {
        $('fb').innerHTML = '<div class="feedback good">🎉 Perfect order! Now try typing it yourself.</div>';
        Kit.sound.good(); markDone('order');
        $('fb').append(Kit.el('div', { class: 'row', style: 'justify-content:flex-end;margin-top:10px' }, Kit.el('button', { class: 'btn ' + C.color, onclick: () => { step = 'type'; renderSteps(); renderStep(); } }, 'Next: type it ▶')));
      } else {
        $('fb').innerHTML = `<div class="feedback bad">${right} of ${lines.length} lines are in the right place (green). Move the red ones!</div>`;
        Kit.sound.bad();
      }
    };
  }

  // ---------------------------------------------------------- step: typing
  // Comments and blank lines are optional; spaces inside a line don't matter.
  function codeLines(src) {
    return src.split('\n').map((l) => l.replace(C.commentMark === '#' ? /#.*$/ : /\/\/.*$/, '').trim().replace(/\s+/g, ' ').replace(/\s*([(),;{}=+\-*/<>:\[\]])\s*/g, '$1'))
      .filter((l) => l !== '');
  }
  function renderType(body, L) {
    const draft = Kit.store.get(`code:${C.id}:draft:${level}`, '');
    body.innerHTML = `
      <h3>⌨️ Type the code yourself</h3>
      <p class="muted">Write the code from memory. Comments (<code>${C.commentMark} …</code>) are optional. Press <span class="kbd">Tab</span> to indent.</p>
      <div class="editor"><textarea id="code" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Start typing here…"></textarea></div>
      <div class="row" style="margin-top:14px;justify-content:space-between">
        <div class="row"><button class="btn ghost" id="peek">👀 Peek at the answer</button>${tryHtml()}</div>
        <button class="btn green" id="check-type">✓ Check my code</button>
      </div>
      <div id="fb"></div>`;
    const ta = $('code'); ta.value = draft;
    ta.addEventListener('input', () => Kit.store.set(`code:${C.id}:draft:${level}`, ta.value));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); }
    });
    $('peek').onclick = () => {
      Kit.modal({ emoji: '👀', title: 'The answer', body: Kit.el('pre', { class: 'answer', style: 'text-align:left' }, L.correctCode), actions: [{ label: 'Got it!', cls: C.color }] });
    };
    $('check-type').onclick = () => {
      const want = codeLines(L.correctCode), got = codeLines(ta.value);
      let bad = -1;
      for (let k = 0; k < Math.max(want.length, got.length); k++) if (want[k] !== got[k]) { bad = k; break; }
      if (bad === -1) {
        $('fb').innerHTML = '<div class="feedback good">🎉 Your code is correct!</div>';
        markDone('typed');
      } else {
        Kit.sound.bad();
        const msg = bad >= got.length ? `Almost! You still need ${want.length - got.length} more line${want.length - got.length > 1 ? 's' : ''} of code.`
          : bad >= want.length ? 'You have some extra lines at the end.'
          : `Check code line ${bad + 1}: <code>${Kit.esc(got[bad])}</code> — something there is different.`;
        $('fb').innerHTML = `<div class="feedback bad">${msg}</div>`;
      }
    };
    setTimeout(() => ta.focus(), 30);
  }

  function markDone(what) {
    const p = prog(); p[level] = Object.assign({}, p[level], { [what]: true }); saveProg(p);
    renderSteps();
    if (p[level].order && p[level].typed && !p[level].celebrated) {
      p[level].celebrated = true; saveProg(p);
      const total = ids.filter((i) => isDone(p[i])).length;
      Kit.progress.record(C.id, total * 100);
      Kit.sound.win(); Kit.confetti();
      const next = ids.find((i) => i > level);
      Kit.modal({
        emoji: '🏆', title: `Level ${level} complete!`, body: `<p>You finished <b>${total}</b> of ${ids.length} ${C.name} levels.</p>`,
        actions: next ? [{ label: `Level ${next} ▶`, cls: C.color, onClick: () => openLevel(next) }, { label: 'Stay here', cls: 'ghost' }]
          : [{ label: '🗺️ All levels', cls: C.color, onClick: showMap }],
      });
    } else if (what === 'typed') Kit.sound.good();
  }

  // ------------------------------------------------------------------ tutor
  function bot(text) { $('chat').append(Kit.el('div', { class: 'bubble bot', html: text })); $('chat').scrollTop = 1e9; }
  function ask() {
    const q = $('ask').value.trim(); if (!q) return;
    $('chat').append(Kit.el('div', { class: 'bubble me' }, q)); $('ask').value = '';
    const low = q.toLowerCase();
    let ans = null;
    const pin = C.id === 'arduino' && low.match(/pin\s*(\d+)/);
    if (pin) ans = lang === 'hi' ? `Pin ${pin[1]} ko output banane ke liye <code>pinMode(${pin[1]}, OUTPUT);</code> aur input ke liye <code>pinMode(${pin[1]}, INPUT);</code> likhein.`
      : `To use pin ${pin[1]} as an output write <code>pinMode(${pin[1]}, OUTPUT);</code> — for a sensor/button use <code>INPUT</code>.`;
    if (!ans) { const hit = C.tutor.find((t) => t.keys.some((k) => low.includes(k))); if (hit) ans = hit[lang] || hit.en; }
    if (!ans && /this|level|code|kya|what/.test(low)) {
      const text = (LV[level].instructions && (LV[level].instructions[lang] || LV[level].instructions.en)) || '';
      ans = (lang === 'hi' ? 'Is level mein: ' : 'In this level: ') + Kit.esc(text.split(/(?<=[.।])\s/).slice(0, 2).join(' '));
    }
    if (!ans) ans = C.tutorFallback[lang];
    setTimeout(() => { bot(ans); Kit.speak($('chat').lastChild.textContent, lang); }, 250);
  }

  // ------------------------------------------------------------------ start
  const want = +Kit.param('level');
  if (LV[want]) openLevel(want); else showMap();
})();
