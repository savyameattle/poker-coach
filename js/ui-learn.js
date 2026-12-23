/* Learn: lesson library, lesson reader with quizzes, and interactive widgets. */
(function () {
  const PK = window.PK;
  const U = PK.UI, C = PK.Cards, P = PK.Progress, CU = PK.Curriculum;
  const { $, $$, esc, md, icon, pct } = U;
  const parse = s => C.parse(s);

  // ---------- library ----------
  U.route('learn', view => {
    const D = P.data, learned = P.learned();
    const L = PK.LESSONS || [];
    const done = L.filter(l => D.lessons[l.id] && D.lessons[l.id].done).length;
    const order = CU.PATH.flatMap(p => p.steps.filter(x => x.k === 'lesson').map(x => L.find(l => l.id === x.id))).filter(Boolean).concat(L);
    const next = order.find(l => !(D.lessons[l.id] && D.lessons[l.id].done));
    const grid = ls => `<div class="lesson-grid">${ls.map(l => { const i = L.indexOf(l); const isDone = D.lessons[l.id] && D.lessons[l.id].done;
        return `<button class="lcard" data-lesson="${l.id}" style="${next && next.id === l.id ? 'box-shadow:0 0 0 2px var(--accent)' : ''}">
          ${isDone ? `<span class="done">${icon('check').replace('<svg', '<svg width="13" height="13"')}</span>` : ''}
          <span class="faint" style="font-size:12px;font-weight:650;letter-spacing:.02em">${l.screens ? `${l.screens} SCREENS · ` : ''}${l.minutes} MIN${isDone ? ' · DONE' : ''}</span>
          <span class="t">${esc(l.title)}</span><span class="muted" style="font-size:13.5px">${esc(l.summary)}</span></button>`; }).join('')}</div>`;
    view.innerHTML = `<div class="page">
      <h1>Lessons</h1><p class="lede">Short lessons you watch and tap through, grouped by the stages of <a href="#/home">your path</a>. Do one, then play: the coach uses the same ideas and words at the table.</p>
      <div class="row" style="gap:16px;margin-bottom:24px"><div style="flex:1;max-width:420px"><div class="progressbar"><i style="width:${L.length ? done / L.length * 100 : 0}%"></i></div></div><span class="muted num" style="font-size:14px">${done} of ${L.length} complete</span></div>
      ${CU.PATH.map(p => { const st = CU.STAGES[p.stage - 1]; const ids = p.steps.filter(x => x.k === 'lesson').map(x => x.id); const ls = ids.map(id => L.find(l => l.id === id)).filter(Boolean); return ls.length ? `<h2 style="margin-top:26px">Stage ${st.n} · ${esc(st.title)}</h2><p class="muted" style="margin:-6px 0 12px;font-size:14px">You'll be able to: ${esc(p.outcome.charAt(0).toLowerCase() + p.outcome.slice(1))}${st.n > learned + 1 ? ` <span class="faint">(opens after stage ${st.n - 1}'s lessons; you can read ahead now)</span>` : ''}</p>${grid(ls)}` : ''; }).join('')}
      ${(() => { const inPath = new Set(CU.PATH.flatMap(p => p.steps.filter(x => x.k === 'lesson').map(x => x.id))); const rest = L.filter(l => !inPath.has(l.id)); return rest.length ? `<h2 style="margin-top:26px">Extra reading</h2>${grid(rest)}` : ''; })()}
      <h2>Glossary</h2><p class="lede">Every word, searchable. <button class="btn sm" data-go="words/glossary">Open glossary</button></p>
    </div>`;
    $$('[data-lesson]', view).forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
    $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go));
  });

  // ---------- reader ----------
  function cardsRow(hole, board, size = '') {
    const h = (hole || []).map(s => U.cardHTML(parse(s), size)).join('');
    const b = (board || []).map(s => U.cardHTML(parse(s), size)).join('');
    return `<div class="cardrow">${h}${h && b ? '<span class="plus">+</span>' : ''}${b}</div>`;
  }
  function section(s, li, qi) {
    switch (s.t) {
      case 'p': return `<p>${md(s.html)}</p>`;
      case 'h': return `<h3>${esc(s.text)}</h3>`;
      case 'list': return `<ul>${s.items.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
      case 'cards': return `${cardsRow(s.hole, s.board)}${s.caption ? `<div class="caption">${md(s.caption)}</div>` : ''}`;
      case 'tip': return `<div class="tip">${md(s.html)}</div>`;
      case 'math': return `<div class="panel soft" style="margin:16px 0"><h3 style="margin-bottom:8px">${md(s.title)}</h3><div class="num" style="display:grid;gap:4px;font-size:15px">${(s.lines || []).map(l => `<div>${md(l)}</div>`).join('')}</div>${s.result ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>${md(s.result)}</b></div>` : ''}</div>`;
      case 'table': return `<div class="scroll"><table class="t"><thead><tr>${s.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'quiz': return `<div class="panel quiz" data-q="${qi}" style="margin:18px 0"><div class="faint" style="font-size:12px;font-weight:650;margin-bottom:6px">${icon('target').replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"')} QUICK QUESTION</div><div style="font-weight:600;font-size:16px;margin-bottom:10px">${md(s.q)}</div>
        <div class="check"><div class="opts">${s.options.map((o, i) => `<button data-i="${i}">${md(o)}</button>`).join('')}</div></div><div class="qx muted" style="font-size:14px;margin-top:10px" hidden></div></div>`;
      case 'widget': return `<div class="panel" style="margin:18px 0" data-widget="${s.name}"></div>`;
    }
    return '';
  }
  // Marks a lesson read: up to 4 of its words into the review deck, and the drills it opened. Null if it was already done.
  function completeLesson(l) {
    const drillsBefore = (PK.Drills || []).filter(d => PK.DrillsInfo && PK.DrillsInfo.open(d)).map(d => d.id);
    if (!P.lessonDone(l.id)) return null;
    const terms = [...new Set((JSON.stringify(l.sections).match(/\[\[([a-z0-9-]+)/g) || []).map(x => x.slice(2)))].filter(t => U.GL[t] && !P.termKnown(t));
    terms.slice(0, 4).forEach(t => P.introduce(t));
    U.sound('level');
    const opened = (PK.Drills || []).filter(d => PK.DrillsInfo && PK.DrillsInfo.open(d) && !drillsBefore.includes(d.id));
    U.renderSidebar();
    return { words: Math.min(4, terms.length), opened };
  }

  // ---------- step-by-step lessons: a picture, a line, often something to tap ----------
  function player(view, l, idx) {
    const steps = PK.STEPS[l.id], L = PK.LESSONS, nxt = L[idx + 1];
    const lq = P.data.lessonQuiz = P.data.lessonQuiz || {};
    const picks = {};
    let i = 0, far = 0, stop = null;
    const ico = (n, s = 15) => icon(n).replace('<svg', `<svg width="${s}" height="${s}"`);
    view.innerHTML = `<div class="lx">
      <div class="lx-top"><button class="btn ghost sm" data-go="learn">${ico('back')} Lessons</button>
        <div class="lx-dots" aria-hidden="true">${steps.map((_, k) => `<i data-k="${k}"></i>`).join('')}<i class="end" data-k="${steps.length}"></i></div>
        <a class="lx-text" href="#/lesson/${l.id}/text">Prefer reading? Text version</a></div>
      <div class="lx-head"><span class="lx-kick">Lesson ${idx + 1} · ${esc(l.title)}</span><span class="faint num lx-count" style="font-size:13px"></span></div>
      <div class="lx-card"><div class="lx-say"></div><div class="lx-vis"></div><div class="lx-try"></div></div>
      <div class="lx-nav"><button class="btn" id="lx-back">${ico('back')} Back</button><button class="btn primary" id="lx-next">Next ${ico('arrow')}</button></div>
    </div>`;
    const card = $('.lx-card', view), vis = $('.lx-vis', view), say = $('.lx-say', view), tr = $('.lx-try', view);
    const back = $('#lx-back', view), next = $('#lx-next', view);
    const scene = still => {
      if (stop) { stop(); stop = null; }
      const s = steps[i];
      let o = s;
      if (s.try && picks[i] != null && s.try.reveal) o = Object.assign({}, s, s.try.reveal);
      if (s.try && s.try.tap) o = Object.assign({}, o, { tap: true, answer: s.try.answer });
      if (!o.v) { vis.innerHTML = ''; vis.className = 'lx-vis'; return; }
      stop = PK.Scene.render(vis, o, { still, answered: picks[i], answer: v => answer(v) });
    };
    function drawTry() {
      const t = steps[i].try;
      if (!t) { tr.innerHTML = ''; return; }
      const p = picks[i], ok = p === t.answer;
      tr.innerHTML = `<div class="lx-q">${md(t.q)}</div>
        ${t.tap ? (p == null ? '<div class="lx-hint">Tap a seat on the table.</div>' : '') : `<div class="lx-opts${p != null ? ' done' : ''}">${t.options.map((o, k) => `<button type="button" data-k="${k}" class="${p == null ? '' : k === t.answer ? 'right' : k === p ? 'wrong' : 'off'}">${md(o)}</button>`).join('')}</div>`}
        ${p != null ? `<div class="lx-why ${ok ? 'ok' : 'no'}"><b>${ok ? 'Right.' : 'Not quite.'}</b> ${md(t.why)}</div>` : ''}`;
      tr.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => answer(+b.dataset.k); });
    }
    function answer(v) {
      const t = steps[i].try;
      if (!t || picks[i] != null) return;
      picks[i] = v;
      const ok = v === t.answer, key = `${l.id}:s${i}`;
      U.sound(ok ? 'right' : 'wrong');
      if (ok && !lq[key]) lq[key] = 1;
      if (t.reveal || t.tap || steps[i].bestOnReveal) scene(true);
      drawTry(); nav();
      next.focus({ preventScroll: true });
    }
    function nav() {
      const end = i >= steps.length, s = steps[i];
      back.disabled = i === 0;
      next.hidden = end;
      next.disabled = !end && !!(s.try && picks[i] == null);
      next.innerHTML = `${i === steps.length - 1 ? 'Finish' : 'Next'} ${ico('arrow')}`;
      $$('.lx-dots i', view).forEach(d => { const k = +d.dataset.k; d.className = `${k === steps.length ? 'end ' : ''}${k < i ? 'done' : k === i ? 'on' : ''}${k <= far ? ' seen' : ''}`; });
      $('.lx-count', view).textContent = end ? 'Done' : `${i + 1} of ${steps.length}`;
    }
    function finish() {
      if (stop) { stop(); stop = null; }
      const res = completeLesson(l);
      const drill = res && res.opened.length ? res.opened[0] : null;
      vis.innerHTML = ''; vis.className = 'lx-vis'; tr.innerHTML = '';
      say.innerHTML = `<div class="lx-end">${U.mascot('lx-chip', 'happy')}
        <h2>${res ? 'Lesson complete' : 'You finished this one before'}</h2>
        <p>${res ? ([res.words ? `${res.words} word${res.words === 1 ? '' : 's'} from it went into your review deck.` : '', drill ? `It opened the <b>${esc(drill.title)}</b> drill.` : ''].filter(Boolean).join(' ') || 'Try it out at the table.') : 'Go through it again any time, or open the text version to look something up.'}</p>
        <div class="row">${drill ? `<button class="btn" data-go="drills/${drill.id}">Try the drill</button>` : ''}<button class="btn" data-go="play">Play a few hands</button>
          ${nxt ? `<button class="btn primary" data-lesson="${nxt.id}">Next: ${esc(nxt.title)} ${ico('arrow')}</button>` : ''}</div>
        <button class="btn ghost sm" id="lx-again">${ico('replay', 14)} Go through it again</button></div>`;
      say.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => U.go(b.dataset.go); });
      say.querySelectorAll('[data-lesson]').forEach(b => { b.onclick = () => U.go('lesson/' + b.dataset.lesson); });
      $('#lx-again', view).onclick = () => show(0);
    }
    function show(k) {
      i = Math.max(0, Math.min(steps.length, k)); far = Math.max(far, i);
      card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
      nav();
      if (i === steps.length) { finish(); return; }
      const s = steps[i];
      // headline, then the explanation in full: what you're looking at and why it's true
      const body = s.body || s.more;
      say.innerHTML = `<div class="lx-hl">${md(s.say || '')}</div>${body ? `<p class="lx-body">${md(body)}</p>` : ''}`;
      scene(false); drawTry();
    }
    back.onclick = () => show(i - 1);
    next.onclick = () => { if (!next.disabled) show(i + 1); };
    $('.lx-dots', view).onclick = e => { const d = e.target.closest('i'); if (d && +d.dataset.k <= far) show(+d.dataset.k); };
    $$('[data-go]', view).forEach(b => { b.onclick = () => U.go(b.dataset.go); });
    const onKey = e => {
      if (e.target.closest && e.target.closest('input, textarea, select, .modal')) return;
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target.closest && e.target.closest('button, a')))) { if (!next.hidden && !next.disabled) { e.preventDefault(); show(i + 1); } }
      else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); show(i - 1); }
    };
    document.addEventListener('keydown', onKey);
    show(0);
    return () => { document.removeEventListener('keydown', onKey); if (stop) stop(); };
  }

  U.route('lesson', (view, arg) => {
    const [id, mode] = String(arg || '').split('/');
    const L = PK.LESSONS || [];
    const idx = L.findIndex(l => l.id === id);
    const l = L[idx];
    if (!l) { U.go('learn'); return; }
    const visual = PK.STEPS && PK.STEPS[l.id] && PK.Scene;
    if (visual && mode !== 'text') return player(view, l, idx);
    const done = P.data.lessons[l.id] && P.data.lessons[l.id].done;
    const quizzes = []; let qi = 0;
    const body = l.sections.map(s => { if (s.t === 'quiz') { quizzes.push(s); return section(s, idx, qi++); } return section(s, idx); }).join('');
    const nxt = L[idx + 1];
    view.innerHTML = `<div class="reader">
      <div class="row backvis"><button class="btn ghost sm" data-go="learn">${icon('back').replace('<svg', '<svg width="15" height="15"')} All lessons</button>${visual ? `<button class="btn sm" data-go="lesson/${l.id}">Back to the step-by-step version</button>` : ''}</div>
      <div class="faint" style="font-size:12.5px;font-weight:650;margin-top:16px">LESSON ${idx + 1} · ${visual ? 'TEXT VERSION' : `${l.minutes} MIN READ`}</div>
      <h1>${esc(l.title)}</h1><p class="lede">${esc(l.summary)}</p>
      ${body}
      <div class="panel" style="margin-top:30px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        ${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:46px;height:46px;flex:none"')}
        <div style="flex:1;min-width:200px"><b>${done ? 'Lesson complete' : 'Finished reading?'}</b><div class="muted" style="font-size:14px">${done ? 'Come back any time to refresh.' : 'Mark it complete. Words from this lesson go into your review deck.'}</div></div>
        ${done ? '' : '<button class="btn primary" id="complete">Mark complete</button>'}
        ${nxt ? `<button class="btn" data-lesson="${nxt.id}">Next: ${esc(nxt.title)} ${icon('arrow').replace('<svg', '<svg width="15" height="15"')}</button>` : ''}
      </div></div>`;
    $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go));
    $$('[data-lesson]', view).forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
    const lq = P.data.lessonQuiz = P.data.lessonQuiz || {};
    $$('.quiz', view).forEach(box => {
      const q = quizzes[+box.dataset.q];
      const key = `${l.id}:${box.dataset.q}`;
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (box.dataset.answered) return;
        box.dataset.answered = 1;
        const i = +b.dataset.i, ok = i === q.answer;
        box.querySelectorAll('[data-i]').forEach(x => { const j = +x.dataset.i; if (j === q.answer) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
        const ex = box.querySelector('.qx'); ex.hidden = false; ex.innerHTML = `<b style="color:${ok ? 'var(--great)' : 'var(--blunder)'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${md(q.explain)}`;
        U.sound(ok ? 'right' : 'wrong');
        if (ok && !lq[key]) lq[key] = 1;
      });
    });
    $$('[data-widget]', view).forEach(w => { const f = WIDGETS[w.dataset.widget]; if (f) f(w); });
    const cb = $('#complete', view);
    if (cb) cb.onclick = () => {
      const res = completeLesson(l);
      if (res) {
        // say what reading it opened, in the page itself (a toast is gone in seconds), and keep the quiz answers on screen
        const { words, opened } = res;
        const panel = cb.closest('.panel');
        panel.innerHTML = `${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:46px;height:46px;flex:none"')}
          <div style="flex:1;min-width:200px"><b>Lesson complete</b><div class="muted" style="font-size:14px">${words ? `${words} word${words === 1 ? '' : 's'} added to your review deck.` : 'Come back any time to refresh.'}${opened.length ? ` Unlocked: ${opened.map(d => `the <b>${esc(d.title)}</b> drill`).join(' and ')}.` : ''}</div></div>
          ${opened.length ? `<button class="btn" data-go="drills/${opened[0].id}">Try the drill</button>` : ''}${nxt ? `<button class="btn primary" data-lesson="${nxt.id}">Next: ${esc(nxt.title)} ${icon('arrow').replace('<svg', '<svg width="15" height="15"')}</button>` : ''}`;
        panel.querySelectorAll('[data-go]').forEach(b => b.onclick = () => U.go(b.dataset.go));
        panel.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
      }
    };
  });

  // ---------- widgets ----------
  const RANKINGS = [
    ['Royal flush', ['As', 'Ks', 'Qs', 'Js', 'Ts'], 0.000032, 'royal-flush'], ['Straight flush', ['9h', '8h', '7h', '6h', '5h'], 0.000279, 'straight-flush'],
    ['Four of a kind', ['Qc', 'Qd', 'Qh', 'Qs', '7d'], 0.00168, 'quads'], ['Full house', ['Jh', 'Jd', 'Js', '4c', '4h'], 0.026, 'full-house'],
    ['Flush', ['Ad', 'Jd', '8d', '6d', '2d'], 0.0303, 'flush'], ['Straight', ['Tc', '9d', '8h', '7s', '6c'], 0.0462, 'straight'],
    ['Three of a kind', ['7c', '7d', '7s', 'Kh', '2c'], 0.0483, 'trips'], ['Two pair', ['Ah', 'As', '9c', '9d', '5h'], 0.235, 'two-pair'],
    ['One pair', ['Kc', 'Kd', 'Jh', '8s', '3c'], 0.438, 'pair'], ['High card', ['Ah', 'Qd', '9s', '6c', '3h'], 0.174, 'high-card']
  ];
  const r4 = o => o > 8 ? o * 4 - (o - 8) : o * 4; // rule of 4, with the correction for big draws
  const WIDGETS = {
    // who acts when: pick a table size, a seat and a betting round; the map numbers the turn order and outlines who acts after you
    seats(box) {
      let n = 6, pos = 'UTG', mode = 'pre';
      const Pos = PK.Pos;
      box.innerHTML = `<h3>Who acts when</h3>
        <div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:10px"><div class="seg" data-g="n"><button data-n="6">6 players</button><button data-n="9">9 players</button></div>
        <div class="seg" data-g="m"><button data-m="pre">Before the flop</button><button data-m="post">After the flop</button></div></div>
        <div class="faint" style="font-size:13px;margin:4px 0 6px">Pick the seat you're sitting in:</div><div class="seg seatpick" data-g="p" style="flex-wrap:wrap"></div><div class="sw" style="margin-top:8px"></div>`;
      const draw = () => {
        const seats = Pos.preOrder(n); if (!seats.includes(pos)) pos = seats[0];
        box.querySelector('[data-g="p"]').innerHTML = seats.map(x => `<button data-p="${x}" class="${x === pos ? 'on' : ''}" title="${esc(x)}">${esc(Pos.name(x).replace(/^./, c => c.toUpperCase()))}</button>`).join('');
        box.querySelectorAll('[data-g="p"] button').forEach(b => b.onclick = () => { pos = b.dataset.p; draw(); });
        box.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
        box.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
        const facts = U.seatFacts(pos, n);
        box.querySelector('.sw').innerHTML = `${U.seatMap(n, pos, { mode })}<ul class="whylist">${facts.map(x => `<li>${md(x)}</li>`).join('')}</ul>
          ${P.lessonRead('position') ? '' : '<p class="faint" style="font-size:12.5px;margin:6px 0 0">Seat names like "hijack" and "cutoff" are explained in the Position lesson. For now, follow the numbers: they show the order players act in.</p>'}`;
      };
      box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { n = +b.dataset.n; draw(); });
      box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      draw();
    },
    rankings(box) {
      box.innerHTML = `<h3>Hand rankings, best to worst</h3><div class="faint" style="font-size:13px;margin-bottom:10px">Percent = how often you finish with this hand when you see all seven cards.</div>
        <div class="ladder">${RANKINGS.map(([n, cs, p, t], i) => `<div class="rung"><b>${i + 1}</b><div><div style="font-weight:620">${md(`[[${t}|${n}]]`)}</div><div class="cardrow" style="margin:6px 0 0">${cs.map(c => U.cardHTML(parse(c), 'xs')).join('')}</div></div><span class="faint num" style="font-size:13px">${p < 0.001 ? (p * 100).toFixed(4) : p < 0.01 ? (p * 100).toFixed(2) : (p * 100).toFixed(1)}%</span></div>`).join('')}</div>`;
    },
    handChart(box) {
      const cls = C.allClasses();
      const pos = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
      let cur = 'CO', picked = null;
      // tap a hand: where it ranks, what to do with it from this seat, and the trap it might hide ("isn't suited good?")
      const pickLine = rfi => {
        if (!picked) return 'Tap any hand to see where it ranks.';
        const p = PK.Equity.percentile(picked), nm = esc(C.className(picked)), co = PK.Coach;
        const verdict = co.close(p, rfi) ? 'close call: so near the line that raising and folding work out about the same, so either is fine' : p <= rfi ? '<b>raise</b>. From this seat, hands this good win chips on average' : '<b>fold</b>. From this seat, hands this weak lose chips on average, because a player still to act too often holds something better';
        const trap = p > rfi ? (co.trapNotes(picked, p, { type: 'fold' }, { pos: cur, spot: 'open', raises: 0 })[0] || '') : '';
        return `<b>${nm}</b> is top ${Math.max(1, Math.round(p * 100))}%, ${co.lineWord(p, rfi)} the top ${Math.round(rfi * 100)}% line here: ${verdict}.${trap ? `<br>${trap}` : ''}`;
      };
      const draw = () => {
        const rfi = PK.Reads.rfiPct(cur, 6);
        box.querySelector('.handgrid').innerHTML = cls.map(c => { const p = PK.Equity.percentile(c); return `<div data-c="${c}" style="cursor:pointer" class="${p <= rfi ? 'in' : PK.Coach.close(p, rfi) ? 'edge' : ''}${c === picked ? ' picked' : ''}" title="${esc(C.className(c))} · top ${Math.max(1, Math.round(p * 100))}%">${c.replace(/[so]$/, '')}<sup style="font-size:7px;opacity:.7">${c.length === 3 ? c[2] : ''}</sup></div>`; }).join('');
        const t = Math.round(rfi * 100), k = PK.Pos.behind(cur, 6);
        box.querySelector('.hc-cap').innerHTML = `Six players, you're ${md(PK.Pos.at(cur))}, and everyone before you has folded. Raise with about the <b>top ${t}%</b> of hands: the best ${t} of every 100 you could be dealt. ${k} player${k === 1 ? '' : 's'} still act${k === 1 ? 's' : ''} after you, and ${k === 1 ? 'that player gets' : 'each of them gets'} to look at their cards and raise you back. Each holds a very strong hand about 1 time in 10, so the more of them there are, the likelier one does, and the fewer hands you should raise. Dark cells: raise. Light cells: close calls just outside the line. Top-right triangle = suited, bottom-left = offsuit, diagonal = pairs.`;
        box.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.p === cur));
        box.querySelector('.hc-pick').innerHTML = pickLine(rfi);
      };
      box.innerHTML = `<h3>Starting hand chart</h3><div class="seg" style="margin-bottom:12px;flex-wrap:wrap">${pos.map(p => `<button data-p="${p}" title="${esc(PK.Pos.name(p))}">${esc(PK.Pos.name(p).replace(/^./, c => c.toUpperCase()))}</button>`).join('')}</div><p class="hc-pick" style="font-size:14px;margin:0 0 10px;min-height:4.4em"></p><div class="handgrid"></div><p class="caption hc-cap" style="margin-top:10px"></p>`;
      box.querySelector('.handgrid').onclick = e => { const d = e.target.closest('[data-c]'); if (d) { picked = d.dataset.c; draw(); } };
      box.querySelectorAll('.seg button').forEach(b => b.onclick = () => { cur = b.dataset.p; draw(); });
      draw();
    },
    potOdds(box) {
      let pot = 60, bet = 30, outs = 9;
      box.innerHTML = `<h3>Pot odds calculator</h3>
        <div class="grid2" style="gap:14px"><div class="field"><label>Pot before the bet: <b class="num" id="po-p"></b></label><input type="range" min="10" max="300" step="2" id="po-pr"></div>
        <div class="field"><label>Opponent bets: <b class="num" id="po-b"></b></label><input type="range" min="2" max="300" step="2" id="po-br"></div></div>
        <div class="field"><label>Your outs (cards that would complete your hand): <b class="num" id="po-o"></b></label><input type="range" min="0" max="20" step="1" id="po-or"></div>
        <div class="eqbar" style="margin-top:4px"><div class="fill" id="po-fill"></div><div class="need" id="po-need"><span></span></div></div>
        <div id="po-out" style="font-size:15px;margin-top:8px"></div>`;
      const upd = () => {
        const req = bet / (pot + 2 * bet);
        const eqT = 1 - ((47 - outs) / 47) * ((46 - outs) / 46);
        $('#po-p', box).textContent = pot; $('#po-b', box).textContent = bet; $('#po-o', box).textContent = outs;
        $('#po-fill', box).style.width = (eqT * 100) + '%';
        $('#po-need', box).style.left = (req * 100) + '%'; $('#po-need span', box).textContent = 'need ' + pct(req);
        $('#po-out', box).innerHTML = `You call <b>${bet}</b> to win <b>${pot + bet}</b> → to break even, you must win <b>${pct(req)}</b> of the time (the pot pays ${((pot + bet) / bet).toFixed(1)} to 1).<br>With ${outs} outs on the flop, one of them comes by the river about <b>${pct(eqT)}</b> of the time (rule of 4: ${Math.min(100, r4(outs))}%${outs > 8 ? `, after taking off ${outs - 8} because you have more than 8 outs` : ''}). <b style="color:${eqT >= req ? 'var(--great)' : 'var(--blunder)'}">${eqT >= req ? 'Calling is profitable' : 'Calling costs more than it wins over time, so fold'}</b> <span class="faint">(ignoring future bets)</span>`;
      };
      [['#po-pr', v => pot = v, pot], ['#po-br', v => bet = v, bet], ['#po-or', v => outs = v, outs]].forEach(([sel, set, init]) => { const r = $(sel, box); r.value = init; r.oninput = () => { set(+r.value); upd(); }; });
      upd();
    },
    outs(box) {
      const draws = [['Flush draw', 9, ['Ah', '7h'], ['Kh', '9h', '2c']], ['Open-ended straight draw', 8, ['9s', '8d'], ['Tc', '7h', '2s']], ['Gutshot', 4, ['9s', '8d'], ['Jc', '7h', '2s']], ['Two overcards', 6, ['Ah', 'Kd'], ['9c', '6h', '2s'], 'Pairing the ace or the king gives you top pair, which is usually but not always the best hand, so these outs are worth a bit less than they look.'], ['Flush + straight draw', 15, ['9h', '8h'], ['Th', '7h', '2c']], ['Pocket pair → three of a kind', 2, ['5s', '5d'], ['Kc', '9h', '2s']]];
      let cur = 0;
      const draw = () => {
        const [n, o, h, b, note] = draws[cur];
        const flop = 1 - ((47 - o) / 47) * ((46 - o) / 46), turn = o / 46;
        box.querySelector('.ow').innerHTML = `${cardsRow(h, b, 'sm')}<div class="kv" style="margin-top:10px;font-size:15px"><span>Outs</span><b>${o}</b><span>Flop → river (two cards)</span><b>${pct(flop, 1)} <span class="faint" style="font-weight:500">· rule of 4 ≈ ${Math.min(100, r4(o))}%${o > 8 ? ` (${o}×4 − ${o - 8})` : ''}</span></b><span>Turn → river (one card)</span><b>${pct(turn, 1)} <span class="faint" style="font-weight:500">· rule of 2 ≈ ${o * 2}%</span></b></div>${note ? `<p class="caption" style="margin-top:8px">${esc(note)}</p>` : ''}`;
        box.querySelectorAll('.seg button').forEach((x, i) => x.classList.toggle('on', i === cur));
      };
      box.innerHTML = `<h3>Outs and your chances</h3><div class="seg" style="margin-bottom:12px">${draws.map((d, i) => `<button data-i="${i}">${d[0]}</button>`).join('')}</div><div class="ow"></div>`;
      box.querySelectorAll('.seg button').forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); });
      draw();
    },
    positions(box) {
      let n = 6;
      const COL = { early: '#e5484d', middle: '#d99a00', late: '#12a46b', blinds: '#4f86f0' };
      const draw = () => {
        const labels = PK.Engine.positionLabels(n);
        box.querySelector('.pw').innerHTML = `<div class="preview-table" style="max-width:460px;margin:10px auto 26px">${labels.map((l, i) => {
          const ang = (90 + i * 360 / n) * Math.PI / 180; const x = 50 + 46 * Math.cos(ang), y = 50 + 44 * Math.sin(ang);
          const g = PK.Reads.POS_GROUP[l] || 'late';
          return `<div class="pseat" style="left:${x}%;top:${y}%;width:48px;height:48px;background:${COL[g]};color:#fff;font-size:11px;font-weight:750;overflow:visible" title="${esc(PK.Pos.name(l))}">${l}<span style="position:absolute;top:52px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:10.5px;font-weight:600;color:var(--ink-2)">${esc(PK.Pos.name(l))}</span></div>`;
        }).join('')}</div>
        <div class="row" style="justify-content:center;gap:14px;font-size:13px">${Object.entries(COL).map(([k, c]) => `<span class="row" style="gap:6px"><span class="dot" style="background:${c}"></span>${k[0].toUpperCase() + k.slice(1)}</span>`).join('')}</div>
        <p class="caption" style="text-align:center;margin-top:10px">Colors show the groups. Play moves clockwise. Before the flop, action starts left of the big blind (under the gun), so early seats act first, late seats act just before the blinds, and the big blind acts last. After the flop, the first player still in to the left of the button acts first and the <b>button acts last</b>. That makes the button the best seat: you see what everyone else does before you decide.</p>`;
        box.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
      };
      box.innerHTML = `<h3>The seats</h3><div class="seg"><button data-n="6">6 players</button><button data-n="9">9 players</button></div><div class="pw"></div>`;
      box.querySelectorAll('.seg button').forEach(b => b.onclick = () => { n = +b.dataset.n; draw(); });
      draw();
    },
    flow(box) {
      const steps = [
        ['Blinds', 'The two players left of the button put in forced bets (the small blind and the big blind), so there is something to win.', 0, false],
        ['Hole cards', 'Everyone gets two private cards.', 0, true],
        ['Preflop', 'Before the flop: the first betting round. Starting left of the big blind, each player folds, calls the big blind, or raises.', 0, true],
        ['Flop', 'Three shared cards face up, then a betting round.', 3, true],
        ['Turn', 'A fourth shared card, then a betting round.', 4, true],
        ['River', 'The fifth and final card, then the last betting round.', 5, true],
        ['Showdown', 'Players still in show their cards. Best five-card hand wins the pot.', 5, true]
      ];
      const hole = ['Ah', 'Qh'], board = ['Kh', '7h', '2c', 'Js', '9h'];
      let i = 0;
      const draw = () => {
        const [name, txt, nb, showHole] = steps[i];
        box.querySelector('.fw').innerHTML = `<div class="row" style="gap:6px;margin:8px 0 14px;flex-wrap:wrap">${steps.map((s, j) => `<span class="chip-tag" style="${j === i ? 'background:var(--accent);color:#fff' : j < i ? 'color:var(--ink)' : ''}">${j + 1}. ${s[0]}</span>`).join('')}</div>
          <div style="background:radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--felt) 80%, #fff 20%), var(--felt) 60%, var(--felt2));border-radius:20px;padding:20px;display:flex;gap:18px;align-items:center;justify-content:center;flex-wrap:wrap;min-height:150px">
            <div style="display:flex;gap:4px">${(showHole ? hole.map(parse) : [-1, -1]).map(c => U.cardHTML(c, showHole ? 'flip' : '')).join('')}</div>
            <div style="display:flex;gap:4px">${board.map((c, j) => j < nb ? U.cardHTML(parse(c), j >= (steps[i - 1] ? steps[i - 1][2] : 0) ? 'flip' : '') : '<div class="card" style="background:rgba(255,255,255,.08);box-shadow:none;border:1.5px dashed rgba(255,255,255,.25)"></div>').join('')}</div></div>
          <p style="margin:12px 0 0"><b>${name}.</b> ${txt}${i === 6 ? ' Here: ace-high flush with ' + U.minis([parse('Ah'), parse('Kh'), parse('Qh'), parse('9h'), parse('7h')]) + '.' : ''}</p>`;
      };
      box.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">One hand, step by step</h3><div class="row"><button class="btn sm" id="fb">${icon('back').replace('<svg', '<svg width="14" height="14"')}</button><button class="btn sm primary" id="fn">Next ${icon('arrow').replace('<svg', '<svg width="14" height="14"')}</button></div></div><div class="fw"></div>`;
      $('#fn', box).onclick = () => { i = (i + 1) % steps.length; draw(); };
      $('#fb', box).onclick = () => { i = (i + steps.length - 1) % steps.length; draw(); };
      draw();
    }
  };
  PK.Widgets = WIDGETS;
})();
