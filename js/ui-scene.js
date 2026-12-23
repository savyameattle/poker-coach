/* Lesson scenes: the moving pictures in the step-by-step lessons (steps live in js/content-steps.js).
   PK.Scene.render(box, o, ctx) draws the visual kind o.v into box and returns a function that stops it.
   ctx.still    show end states without animation (reduced motion, or a redraw after an answer)
   ctx.answered the learner's answer to this screen's question, once given (tap questions mark seats with it)
   ctx.answer   a tap question reports the learner's pick through this */
(function () {
  const PK = window.PK;
  const U = PK.UI, C = PK.Cards;
  const { esc, md, icon } = U;
  const cardEl = (s, cls = '', delay = 0) => {
    const h = U.cardHTML(s == null || s === 'back' ? -1 : C.parse(s), cls);
    return delay ? h.replace('<div class="card', `<div style="animation-delay:${delay}ms" class="card`) : h;
  };
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const signed = (n, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = x => `${Math.round(x * 100)}%`;
  const ico = (n, s = 14) => icon(n).replace('<svg', `<svg width="${s}" height="${s}"`);
  const replayBtn = (label = 'Replay') => `<button class="btn sm ghost sc-replay" type="button">${ico('replay')} ${esc(label)}</button>`;

  // timers that die with the screen
  function clock() {
    const ts = new Set();
    return {
      after(ms, fn) { const t = setTimeout(() => { ts.delete(t); fn(); }, ms); ts.add(t); return t; },
      stop() { ts.forEach(t => clearTimeout(t)); ts.clear(); }
    };
  }
  function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ================= the table =================
     Seats are drawn clockwise with you at the bottom (seat index 0). Labels come from PK.Pos and follow the dealer button.
     o: n, you (your seat label), hero (your two cards), dealt, bets {label: chips}, fold [labels], says {label: text}, show {label: cards},
        names false / labels false (hide seat names / short labels), only [labels] (name just these seats: for lessons before seat names are taught),
        board, shown, pot, numbers 'pre'|'post', after 'pre'|'post' (outline seats that act after you), lit [labels], cap,
        script: [[delay?, op, ...args]], tap (answer by tapping a seat), answer (the right seat for a tap question)
     ops: post seat chips text · deal · act seat text chips? · turn seat · collect · board k · btn (button moves one seat left) · you seat
          after mode · numbers mode · order mode (numbers appear one by one) · show seat cards · win seat text · say seat text
          lit seats cls · clear · cap text · pot chips */
  const DELAY = { post: 650, deal: 700, act: 950, turn: 500, collect: 850, board: 950, btn: 1000, you: 1000, after: 700, numbers: 500, show: 800, win: 900, say: 800, lit: 600, clear: 400, cap: 300, pot: 300, num: 430 };
  const VERB = t => { const w = String(t).toLowerCase().split(/\s/)[0]; return /^(fold|folds)$/.test(w) ? 'fold' : /^(call|calls|check|checks)$/.test(w) ? 'call' : /^(raise|raises|bet|bets|all-in|re-raise)$/.test(w) ? 'raise' : /^wins?$/.test(w) ? 'win' : 'info'; };

  function table(host, o, ctx) {
    const Pos = PK.Pos, n = o.n || 6, order = Pos.seatOrder(n);
    const tc = clock();
    let btn = 0, S = null, collecting = 0;
    const lab = i => order[((i - btn) % n + n) % n];
    const idx = l => { if (l === 'you') return 0; for (let i = 0; i < n; i++) if (lab(i) === l) return i; return -1; };
    const youTo = l => { const k = order.indexOf(l); btn = k < 0 ? 0 : (n - k) % n; };
    const ang = i => (90 + i * 360 / n) * Math.PI / 180;
    const at = (i, f = 1, da = 0) => [50 + 41 * f * Math.cos(ang(i) + da), 50 + 36 * f * Math.sin(ang(i) + da)];
    host.innerHTML = `<div class="sc-table${n > 6 ? ' many' : ''}"><div class="sc-felt"></div>
      <div class="sc-board">${'<div class="sc-slot"></div>'.repeat(5)}</div><div class="sc-pot"></div>
      <div class="sc-dealer" title="Dealer button">D</div>
      ${Array.from({ length: n }, (_, i) => { const [x, y] = at(i), [bx, by] = at(i, 0.52); return `<div class="sc-bet" data-x="${bx.toFixed(1)}" data-y="${by.toFixed(1)}" style="left:${bx.toFixed(1)}%;top:${by.toFixed(1)}%"><i class="chipd"></i><span></span></div>
        <div class="sc-seat" data-i="${i}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%"><div class="sc-hole"></div><div class="sc-ava"><b></b></div><div class="sc-nm"></div><div class="sc-bub"></div><span class="sc-num"></span></div>`; }).join('')}
      </div><div class="sc-foot"><div class="sc-cap"></div>${o.script && o.script.length && !ctx.still ? replayBtn() : ''}</div>`;
    const root = host.querySelector('.sc-table');
    const seatEl = [...root.querySelectorAll('.sc-seat')], betEl = [...root.querySelectorAll('.sc-bet')];
    const blank = () => ({ bet: 0, say: '', fold: false, cards: null, lit: '', num: 0, turn: false, glow: false });
    const seat = l => { const i = idx(l); return i >= 0 ? S.seats[i] : blank(); };
    function after(mode) {
      const me = lab(0), aft = mode === 'post' ? Pos.afterPost(me, n) : Pos.behindNames(me, n);
      const ord = mode === 'post' ? Pos.postOrder(n) : Pos.preOrder(n), before = ord.slice(0, ord.indexOf(me));
      S.seats.forEach((s, i) => { const l = lab(i); s.lit = aft.includes(l) ? 'after' : before.includes(l) ? 'before' : ''; });
    }
    // folded seats get no number, so the order shown is the order among players still in
    function numbers(mode) { const ord = (mode === 'post' ? Pos.postOrder(n) : Pos.preOrder(n)).filter(l => !seat(l).fold); S.seats.forEach((s, i) => { s.num = s.fold ? 0 : ord.indexOf(lab(i)) + 1; }); }
    function init() {
      S = { pot: o.pot || 0, board: o.board || [], shown: o.shown != null ? o.shown : (o.board || []).length, cap: o.cap || '', seats: Array.from({ length: n }, blank) };
      youTo(o.you || 'BTN');
      const each = (obj, f) => Object.entries(obj || {}).forEach(([l, v]) => f(seat(l), v));
      each(o.bets, (s, v) => { s.bet = v; });
      if (o.dealt) S.seats.forEach((s, i) => { s.cards = i === 0 && o.hero ? o.hero : 'back'; });
      (o.fold || []).forEach(l => { seat(l).fold = true; });
      each(o.says, (s, v) => { s.say = v; });
      each(o.show, (s, v) => { s.cards = v; });
      if (o.numbers) numbers(o.numbers);
      if (o.after) after(o.after);
      (o.lit || []).forEach(l => { seat(l).lit = 'lit'; });
      if (ctx.answered != null && o.answer) { seat(ctx.answered).lit = ctx.answered === o.answer ? 'right' : 'wrong'; if (ctx.answered !== o.answer) seat(o.answer).lit = 'right'; }
    }
    function apply(op, instant) {
      const [k, a, b, c] = op, s = typeof a === 'string' && k !== 'cap' && k !== 'after' && k !== 'numbers' && k !== 'you' ? seat(a) : null;
      const noTurn = () => S.seats.forEach(x => { x.turn = false; });
      switch (k) {
        case 'post': s.bet = b; s.say = c || `Puts in ${b}`; break;
        case 'deal': S.seats.forEach((x, i) => { if (!x.fold) x.cards = i === 0 && o.hero ? o.hero : 'back'; }); break;
        case 'act': noTurn(); s.turn = true; s.say = b; if (VERB(b) === 'fold') s.fold = true; if (c != null) s.bet = c; break;
        case 'turn': noTurn(); if (s) s.turn = true; break;
        case 'num': noTurn(); s.turn = true; s.num = b; break;
        case 'collect': { const sum = S.seats.reduce((t, x) => t + x.bet, 0); noTurn(); S.seats.forEach(x => { x.say = ''; }); if (instant) { S.pot += sum; S.seats.forEach(x => { x.bet = 0; }); } else collecting = sum; break; }
        case 'board': S.shown = a; break;
        case 'btn': btn = (btn + 1) % n; break;
        case 'you': youTo(a); break;
        case 'after': after(a); break;
        case 'numbers': numbers(a); break;
        case 'show': s.cards = b; break;
        case 'win': noTurn(); s.glow = true; s.say = b || `Wins ${S.pot}`; break;
        case 'say': s.say = b; break;
        case 'lit': [].concat(a).forEach(l => { seat(l).lit = b || 'lit'; }); break;
        case 'clear': S.seats.forEach(x => { x.lit = ''; x.num = 0; x.say = ''; x.turn = false; x.glow = false; }); break;
        case 'cap': S.cap = a; break;
        case 'pot': S.pot = a; break;
      }
    }
    function draw(anim) {
      const W = root.clientWidth || 500, H = root.clientHeight || 300;
      let firstNew = -1;
      for (let i = 0; i < n; i++) {
        const s = S.seats[i], el = seatEl[i], l = lab(i), top = at(i)[1] < 48;
        el.className = `sc-seat${i === 0 ? ' sc-you' : ''}${top ? ' top' : ''}${s.fold ? ' fold' : ''}${s.lit ? ' ' + s.lit : ''}${s.turn ? ' turn' : ''}${s.glow ? ' glow' : ''}${(o.tap && ctx.answered == null) || o.onTap ? ' tap' : ''}`;
        const showL = !(o.only && !o.only.includes(l)), nm = o.names === false || !showL ? '' : esc(Pos.name(l));
        el.querySelector('.sc-ava b').textContent = o.labels === false || !showL ? '' : l;
        el.querySelector('.sc-nm').innerHTML = i === 0 ? `<b>You</b>${nm ? ' · ' + nm : ''}` : nm;
        const want = s.fold ? null : s.cards, key = JSON.stringify(want), hole = el.querySelector('.sc-hole');
        if (hole.dataset.k !== key) {
          const was = hole.dataset.k;
          const [x, y] = at(i);
          hole.style.setProperty('--dx', ((50 - x) * W / 100).toFixed(0) + 'px'); hole.style.setProperty('--dy', ((50 - y) * H / 100).toFixed(0) + 'px');
          hole.dataset.k = key;
          const cls = !anim ? '' : was === '"back"' && Array.isArray(want) ? 'flip' : (!was || was === 'null') && want ? 'scdeal' : '';
          const d = ((i - btn - 1) % n + n) % n * 70;
          hole.innerHTML = want ? (want === 'back' ? ['back', 'back'] : want).map((c, j) => cardEl(c, cls, cls === 'scdeal' ? d + j * n * 35 : 0)).join('') : '';
        }
        const bub = el.querySelector('.sc-bub');
        if (bub.dataset.t !== s.say) {
          bub.dataset.t = s.say; bub.textContent = s.say;
          bub.className = 'sc-bub' + (s.say ? ' on ' + VERB(s.say) + (anim ? ' sc-pop' : '') : '');
        }
        el.querySelector('.sc-num').textContent = s.num || '';
        const b = betEl[i];
        b.querySelector('span').textContent = s.bet || '';
        b.classList.toggle('on', s.bet > 0);
      }
      const [dx, dy] = at(btn, 0.66, 0.42), d = root.querySelector('.sc-dealer');
      d.style.left = dx.toFixed(1) + '%'; d.style.top = dy.toFixed(1) + '%';
      root.querySelectorAll('.sc-slot').forEach((sl, k) => {
        const c = k < S.shown ? S.board[k] : null, key = c || '';
        if (sl.dataset.k !== key) {
          if (c && firstNew < 0) firstNew = k;
          sl.dataset.k = key; sl.classList.toggle('full', !!c);
          sl.innerHTML = c ? cardEl(c, anim ? 'flip' : '', anim ? (k - firstNew) * 140 : 0) : '';
        }
      });
      root.querySelector('.sc-board').classList.toggle('none', !S.board.length);
      root.querySelector('.sc-pot').innerHTML = S.pot ? `<i class="chipd"></i>Pot ${S.pot}` : '';
      host.querySelector('.sc-cap').innerHTML = S.cap ? md(S.cap) : '';
      if (collecting) {
        const sum = collecting; collecting = 0;
        betEl.forEach(b => { if (b.classList.contains('on')) { b.classList.add('go'); b.style.left = '50%'; b.style.top = '61%'; } });
        tc.after(560, () => {
          betEl.forEach(b => { b.classList.remove('go'); b.style.left = b.dataset.x + '%'; b.style.top = b.dataset.y + '%'; });
          S.seats.forEach(x => { x.bet = 0; }); S.pot += sum; draw(false);
        });
      }
    }
    function run(script, instant) {
      tc.stop();
      const q = [];
      (script || []).forEach(raw => {
        const op = raw.slice(); let d = null;
        if (typeof op[0] === 'number') d = op.shift();
        if (op[0] === 'order') {
          const ord = op[1] === 'post' ? Pos.postOrder(n) : Pos.preOrder(n);
          ord.forEach((l, k) => q.push([k === 0 ? (d != null ? d : 600) : DELAY.num, ['num', l, k + 1]]));
          q.push([DELAY.num, ['turn', null]]);
        } else q.push([d != null ? d : (DELAY[op[0]] || 700), op]);
      });
      if (instant) { q.forEach(([, op]) => apply(op, true)); draw(false); return; }
      let t = 0;
      q.forEach(([d, op]) => { t += d; tc.after(t, () => { apply(op, false); draw(true); }); });
    }
    const start = () => { init(); draw(false); if (o.script) run(o.script, ctx.still); };
    start();
    const rb = host.querySelector('.sc-replay'); if (rb) rb.onclick = () => { tc.stop(); seatEl.forEach(el => { el.querySelector('.sc-hole').dataset.k = ''; }); root.querySelectorAll('.sc-slot').forEach(sl => { sl.dataset.k = ''; }); start(); };
    root.addEventListener('click', e => {
      const a = e.target.closest('.sc-seat'); if (!a) return;
      const l = lab(+a.dataset.i);
      if (o.onTap) o.onTap(l);
      else if (o.tap && ctx.answered == null && ctx.answer) ctx.answer(l);
    });
    return { stop: tc.stop, youTo: l => { youTo(l); }, after: m => after(m), redraw: anim => draw(anim), state: () => S, lab };
  }

  const KINDS = {};
  KINDS.table = (box, o, ctx) => table(box, o, ctx);

  /* ================= your seat: who acts after you, and how many hands you raise =================
     Pick a seat: the button slides so you sit there, the players still to act after you light up, and the hand grid fills to that seat's line. */
  KINDS.seatRange = (box, o, ctx) => {
    const Pos = PK.Pos, n = 6, seats = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
    let cur = o.start || 'UTG';
    box.innerHTML = `<div class="sr"><div class="sr-left"><div class="sr-t"></div><div class="sr-hands">
      <div class="sr-gh">All 169 starting hands</div>
      <div class="handgrid sr-grid">${C.allClasses().map(c => `<div data-c="${c}">${c.slice(0, 2)}<sup>${c[2] || ''}</sup></div>`).join('')}</div>
      <div class="hg-guide">Pairs run corner to corner. Suited hands (s) sit above them, offsuit hands (o) below.</div>
      <div class="hg-legend row"><span><i class="hg-sw"></i><b class="sr-kn"></b></span><span><i class="hg-sw off"></i>Fold</span></div></div></div>
      <div class="sr-side"><div class="faint sr-h">Pick your seat</div>
      <div class="seg sr-pick">${seats.map(s => `<button type="button" data-s="${s}">${esc(Pos.name(s).replace(/^./, c => c.toUpperCase()))}</button>`).join('')}</div>
      <div class="sr-facts"></div><p class="sr-why"></p></div></div>`;
    const T = table(box.querySelector('.sr-t'), { n, you: cur, after: 'pre', names: true, onTap: l => { if (seats.includes(l)) pick(l); } }, ctx);
    const cells = [...box.querySelectorAll('.sr-grid div')];
    function pick(s) {
      cur = s; T.youTo(s); T.after('pre'); T.redraw(!ctx.still);
      const k = Pos.behind(s, n), line = PK.Reads.rfiPct(s, n), risk = 1 - Math.pow(0.9, k);
      box.querySelectorAll('.sr-pick button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
      const names = Pos.behindNames(s, n).map(l => Pos.name(l)), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      box.querySelector('.sr-facts').innerHTML = `<div class="sr-row"><b class="sr-big">${k}</b><span>player${k === 1 ? '' : 's'} still to act after you: the ${esc(list)}</span></div>
        <div class="sr-row"><b class="sr-big">${pc(risk)}</b><span>chance at least one of them holds a top-10% hand</span></div>
        <div class="sr-row"><b class="sr-big acc">${Math.round(line * 100)}</b><span>hands in every 100 you're dealt are worth a raise from here</span></div>`;
      box.querySelector('.sr-why').innerHTML = `A top-10% hand (5-5 or better, A-Q, A-K, and a few suited ones) comes about 1 deal in 10. With ${k} player${k === 1 ? '' : 's'} left, the chance that someone has one is ${pc(risk)}. The likelier you are to run into a strong hand, the stronger yours needs to be.`;
      box.querySelector('.sr-kn').textContent = `Raise from the ${Pos.name(s)} (${Math.round(line * 100)} in 100)`;
      cells.forEach(c => c.classList.toggle('in', PK.Equity.percentile(c.dataset.c) <= line + 1e-9));
    }
    box.querySelectorAll('.sr-pick button').forEach(b => { b.onclick = () => pick(b.dataset.s); });
    pick(cur);
    return T;
  };

  /* ================= seat plan: hands per seat change, raise size doesn't ================= */
  KINDS.seatplan = (box, o, ctx) => {
    const Pos = PK.Pos, seats = o.seats || ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
    box.innerHTML = `<div class="sp-grid"><div class="sp-row sp-head"><span>Your seat</span><span>Hands you raise, out of 100</span><span>Raise to</span></div>
      ${seats.map((s, i) => { const p = Math.round(PK.Reads.rfiPct(s, 6) * 100), k = Pos.behind(s, 6); return `<div class="sp-row" style="--d:${i * 160}ms">
        <span class="sp-seat">${esc(Pos.name(s).replace(/^./, c => c.toUpperCase()))}<small>${k} still to act after you</small></span>
        <span class="sp-bar"><i style="--w:${p}%"></i><em>${p}</em></span>
        <span class="sp-raise"><i class="chipd"></i>${o.raise || 6}</span></div>`; }).join('')}</div>${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
    if (ctx.still) box.querySelector('.sp-grid').classList.add('still');
  };

  /* ================= cards =================
     groups: [{label, cards, hi, note}] · or hole + board (best: true lights the best five) · or players [{name, hole}] + board (best: true shows each best five and the winner) */
  const bestOf = cards => { const ints = cards.map(c => C.parse(c)); const b = C.best5(ints); return { cards: b.map(C.str), name: C.describe(C.evaluate(b)), score: C.evaluate(ints) }; };
  KINDS.cards = (box, o, ctx) => {
    const anim = !ctx.still; let k = 0;
    const row = (cs, hi, lg) => `<div class="cardrow sc-row">${cs.map(c => cardEl(c, `${lg ? 'lg ' : ''}${hi ? (hi.includes(c) ? 'win' : 'dim') : ''}${anim ? ' flip' : ''}`, anim ? (k++) * 90 : 0)).join('')}</div>`;
    let html = '';
    if (o.groups) {
      html = `<div class="sc-groups">${o.groups.map(g => `<div class="sc-grp${g.x ? ' crossed' : ''}">${g.label ? `<div class="sc-lbl">${md(g.label)}</div>` : ''}${row(g.cards, g.hi)}${g.note ? `<div class="sc-note">${md(g.note)}</div>` : ''}</div>`).join('')}</div>`;
    } else if (o.players) {
      const res = o.players.map(p => bestOf(p.hole.concat(o.board || [])));
      const top = Math.max(...res.map(r => r.score)), wins = res.filter(r => r.score === top).length;
      const best = o.best || (ctx.answered != null && o.bestOnReveal);
      html = `${o.board ? `<div class="sc-grp center"><div class="sc-lbl">Shared cards</div>${row(o.board)}</div>` : ''}
        <div class="sc-players">${o.players.map((p, i) => `<div class="sc-grp pl${best && res[i].score === top ? ' won' : ''}"><div class="sc-lbl">${esc(p.name)}</div>${row(p.hole)}
          ${best ? `<div class="sc-best">${res[i].cards.map(c => cardEl(c, 'xs')).join('')}<div>${esc(res[i].name)}${res[i].score === top ? ` <b class="sc-wtag">${wins > 1 ? 'Split' : 'Wins'}</b>` : ''}</div></div>` : ''}</div>`).join('')}</div>`;
    } else {
      const all = (o.hole || []).concat(o.board || []);
      const b = (o.best || (ctx.answered != null && o.bestOnReveal)) && all.length >= 5 ? bestOf(all) : null;
      const hi = o.hi || (b && b.cards);
      html = `<div class="sc-hb">${o.hole ? `<div class="sc-grp"><div class="sc-lbl">${esc(o.holeLabel || 'Your cards')}</div>${row(o.hole, hi, o.lg)}</div>` : ''}${o.hole && o.board ? '<span class="sc-plus">+</span>' : ''}${o.board ? `<div class="sc-grp"><div class="sc-lbl">${esc(o.boardLabel || 'Shared cards')}</div>${row(o.board, hi, o.lg)}</div>` : ''}</div>
        ${b && o.name !== false ? `<div class="sc-name">Best five: <b>${esc(b.name)}</b></div>` : ''}`;
    }
    box.innerHTML = html + (o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : '');
  };

  /* ================= deck: all 52 cards, the ones you can see, and your outs =================
     outs / dirty: 'h' (a suit), 'T5' (ranks), 'h|T5' (either), or a list of cards */
  const ROWS = ['s', 'h', 'd', 'c'], COLS = 'AKQJT98765432';
  const matcher = spec => {
    if (!spec) return () => false;
    if (Array.isArray(spec)) return c => spec.includes(c);
    const parts = String(spec).split('|');
    return c => parts.some(p => (/^[cdhs]$/.test(p) ? c[1] === p : p.includes(c[0])));
  };
  KINDS.deck = (box, o, ctx) => {
    const seen = new Set((o.hole || []).concat(o.board || []));
    const isOut = matcher(o.outs), isDirty = matcher(o.dirty);
    const all = ROWS.flatMap(s => COLS.split('').map(r => r + s));
    const outs = all.filter(c => !seen.has(c) && isOut(c));
    const SYM = { s: '♠', h: '♥', d: '♦', c: '♣' };
    box.innerHTML = `<div class="dk-top">${o.hole ? `<div class="sc-grp"><div class="sc-lbl">Your cards</div><div class="cardrow sc-row">${o.hole.map(c => cardEl(c, 'sm')).join('')}</div></div>` : ''}${o.board ? `<div class="sc-grp"><div class="sc-lbl">Shared cards</div><div class="cardrow sc-row">${o.board.map(c => cardEl(c, 'sm')).join('')}</div></div>` : ''}
      ${o.outs ? `<div class="dk-count"><b>0</b><span>${esc(o.unit || 'outs')}</span></div>` : ''}</div>
      <div class="dk">${all.map(c => `<div class="dk-c${seen.has(c) ? ' seen' : ''}${c[1] === 'h' || c[1] === 'd' ? ' red' : ''} s-${c[1]}" data-c="${c}"><b>${c[0] === 'T' ? '10' : c[0]}</b><i>${SYM[c[1]]}</i></div>`).join('')}</div>
      <div class="dk-key faint"><span class="dk-sw seen"></span>cards you can see ${o.outs ? `<span class="dk-sw out"></span>${esc(o.unit || 'outs')}` : ''}${o.dirty ? ' <span class="dk-sw dirty"></span>outs that could also help an opponent' : ''} · ${52 - seen.size} cards unseen</div>
      ${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
    const cnt = box.querySelector('.dk-count b');
    const light = (c, j) => { const el = box.querySelector(`.dk-c[data-c="${c}"]`); el.classList.add(isDirty(c) ? 'dirty' : 'out'); if (cnt) cnt.textContent = j + 1; };
    if (ctx.still || !outs.length) { outs.forEach(light); return; }
    const step = Math.min(160, 1600 / outs.length);
    outs.forEach((c, j) => ctx.clk.after(500 + j * step, () => light(c, j)));
  };

  /* ================= dots: k lit out of n ================= */
  KINDS.dots = (box, o, ctx) => {
    const sets = o.sets || [{ n: o.n, k: o.k, label: o.label, sub: o.sub, cls: o.cls, cols: o.cols }];
    box.innerHTML = `<div class="dt-sets">${sets.map(s => {
      const cols = s.cols || (s.n <= 20 ? s.n : s.n <= 120 ? 10 : 17);
      return `<div class="dt-set"><div class="dt-big"><b>${esc(s.label || `${s.k} in ${s.n}`)}</b>${s.sub ? `<span>${md(s.sub)}</span>` : ''}</div>
        <div class="dt-grid${s.n > 120 ? ' small' : ''}" style="grid-template-columns:repeat(${cols}, var(--ds))">${Array.from({ length: s.n }, () => `<i class="${s.cls || ''}"></i>`).join('')}</div></div>`; }).join('')}</div>${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
    box.querySelectorAll('.dt-set').forEach((el, si) => {
      const k = sets[si].k, dots = el.querySelectorAll('.dt-grid i');
      const lit = j => dots[j].classList.add('on');
      if (ctx.still) { for (let j = 0; j < k; j++) lit(j); return; }
      const step = Math.min(45, 1100 / Math.max(1, k));
      for (let j = 0; j < k; j++) ctx.clk.after(300 + si * 400 + j * step, () => lit(j));
    });
  };

  /* ================= hand grid: all 169 starting hands =================
     top: share lit (by PK.Equity.percentile) · grow: [from, to] animates it · sets: [{spec, cls, label}] · cross: spec · focus: 'QTo' · cycle: regions to show in turn */
  const R13 = '23456789TJQKA';
  function expand(spec) {
    const out = new Set();
    String(spec || '').split(/[\s,]+/).filter(Boolean).forEach(t => {
      const m = t.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)(\+?)$/); if (!m) return;
      const [, a, b, s, plus] = m, ia = R13.indexOf(a), ib = R13.indexOf(b);
      if (ia === ib) { for (let r = ia; r <= (plus ? 12 : ia); r++) out.add(R13[r] + R13[r]); return; }
      const hi = Math.max(ia, ib), lo = Math.min(ia, ib);
      for (let r = lo; r <= (plus ? hi - 1 : lo); r++) { const base = R13[hi] + R13[r]; if (s !== 'o') out.add(base + 's'); if (s !== 's') out.add(base + 'o'); }
    });
    return out;
  }
  const combos = c => c.length === 2 ? 6 : c[2] === 's' ? 4 : 12;
  KINDS.handgrid = (box, o, ctx) => {
    const cls = C.allClasses(), sets = (o.sets || []).map(s => Object.assign({}, s, { has: expand(s.spec) })), cross = expand(o.cross), dim = expand(o.dim);
    const region = (c, r) => r === 'pairs' ? c.length === 2 : r === 'suited' ? c[2] === 's' : r === 'offsuit' ? c[2] === 'o' : false;
    box.innerHTML = `${o.label ? `<div class="hg-label">${md(o.label)}</div>` : ''}<div class="hg-wrap"><div class="handgrid sc-hg">${cls.map(c => `<div data-c="${c}">${c.slice(0, 2)}<sup>${c[2] || ''}</sup></div>`).join('')}</div>
      <div class="hg-side"><div class="hg-count"></div>${sets.length ? `<div class="hg-legend">${sets.filter(s => s.label).map(s => `<span><i class="hg-sw ${s.cls}"></i>${md(s.label)}</span>`).join('')}${o.cross ? '<span><i class="hg-sw x"></i>Crossed off</span>' : ''}</div>` : ''}${o.legend ? `<div class="hg-legend"><span><i class="hg-sw"></i>${md(o.legend[0])}</span>${o.legend[1] ? `<span><i class="hg-sw off"></i>${md(o.legend[1])}</span>` : ''}</div>` : ''}<div class="hg-note"></div></div></div>
      ${o.cycle ? '' : '<div class="hg-guide">Each square is one starting hand. Pairs run corner to corner, suited hands (s) sit above them, offsuit hands (o) below.</div>'}${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
    const cells = [...box.querySelectorAll('.sc-hg div')];
    const paint = (thr, reg) => {
      let n = 0;
      cells.forEach(el => {
        const c = el.dataset.c, p = PK.Equity.percentile(c);
        let k = '';
        if (thr != null && p <= thr + 1e-9) k = 'in';
        sets.forEach(s => { if (s.has.has(c)) k = s.cls || 'in'; });
        if (reg && region(c, reg)) k = 'in';
        if (k && k !== 'fold') n += combos(c);
        el.className = `${k}${cross.has(c) ? ' x' : ''}${dim.has(c) ? ' off' : ''}${o.focus === c ? ' picked' : ''}`;
      });
      return n;
    };
    const countEl = box.querySelector('.hg-count');
    const say = (thr, n) => { if (o.count === false) return; countEl.innerHTML = thr != null && !sets.length ? `<b>${Math.round(thr * 100)}</b><span>hands in 100</span>` : o.count ? `<b>${Math.round(n / 1326 * 100)}</b><span>hands in 100</span>` : ''; };
    if (o.focus) box.querySelector('.hg-note').innerHTML = `<span class="mini">${esc(C.className(o.focus))}</span><br>top ${Math.max(1, Math.round(PK.Equity.percentile(o.focus) * 100))}% of hands`;
    if (o.cycle && !ctx.still) {
      const names = { pairs: 'Pairs: corner to corner', suited: 'Suited (same suit): above the pairs', offsuit: 'Offsuit (different suits): below the pairs' };
      let j = 0;
      const tick = () => { const r = o.cycle[j % o.cycle.length]; paint(null, r); countEl.innerHTML = `<b class="hg-reg">${esc(names[r] || r)}</b>`; j++; ctx.clk.after(1900, tick); };
      tick(); return;
    }
    if (o.grow && !ctx.still) {
      const [a, b] = o.grow, N = 24;
      for (let j = 0; j <= N; j++) ctx.clk.after(300 + j * 55, () => { const t = a + (b - a) * j / N; say(t, paint(t)); });
      say(a, paint(a)); return;
    }
    const thr = o.grow ? o.grow[1] : o.top;
    say(thr, paint(thr));
  };

  /* ================= bet size: drag your raise ================= */
  KINDS.betsize = (box, o, ctx) => {
    const k = o.limpers || 0, mid = 3 + 2 * k, rec = 6 + 2 * k;
    box.innerHTML = `<div class="bs">
      <div class="bs-stacks"><div class="bs-st"><div class="bs-pile mid"></div><b>${mid}</b><span>in the middle${k ? ` (blinds + ${k} caller${k > 1 ? 's' : ''})` : ' (the blinds)'}</span></div>
        <div class="bs-st"><div class="bs-pile you"></div><b class="bs-v"></b><span>your raise</span></div></div>
      <input type="range" class="bs-r" min="${4 + 2 * k}" max="${30 + 4 * k}" step="1" value="${o.start || 4 + 2 * k}" aria-label="Your raise in chips">
      <div class="bs-scale faint"><span>small</span><span>big</span></div>
      <div class="bs-out"></div></div>`;
    const r = box.querySelector('.bs-r');
    const pile = (el, v) => { el.innerHTML = Array.from({ length: Math.min(16, Math.ceil(v / 2)) }, (_, i) => `<i style="bottom:${i * 5}px"></i>`).join(''); };
    pile(box.querySelector('.bs-pile.mid'), mid);
    const upd = () => {
      const v = +r.value, bb = v / 2;
      box.querySelector('.bs-v').textContent = v; pile(box.querySelector('.bs-pile.you'), v);
      let cls, t;
      if (v <= rec - 2) { cls = 'no'; t = `<b>Too small.</b> The big blind calls ${v - 2} more with almost anything.`; }
      else if (v <= rec + 1) { cls = 'ok'; t = `<b>About right: ${bb} big blinds.</b> Weak hands pay to play, and folding to a re-raise costs you little.`; }
      else if (v <= rec * 2) { cls = 'meh'; t = `<b>Bigger than needed.</b> Weak hands fold anyway, and a re-raise costs you more.`; }
      else { cls = 'no'; t = `<b>Too big.</b> ${v} risked to win ${mid}. Mostly better hands call.`; }
      const out = box.querySelector('.bs-out'); out.className = 'bs-out ' + cls; out.innerHTML = t;
    };
    r.oninput = upd; upd();
  };

  /* ================= pot odds: what you pay against what you can win =================
     pot, bet · sizes: [[label, fraction of pot]] · eq: your chance, compared with what you need · tries: [{t, v}] plays the call several times */
  KINDS.potbar = (box, o, ctx) => {
    if (o.tries) return tries(box, o, ctx);
    let pot = o.pot, bet = o.bet;
    box.innerHTML = `${o.sizes ? `<div class="seg pb-sizes">${o.sizes.map(([l, f], i) => `<button type="button" data-i="${i}">${esc(l)}</button>`).join('')}</div>` : ''}<div class="pb"></div>`;
    const draw = (anim) => {
      const fin = pot + 2 * bet, need = bet / fin, parts = fin / bet;
      const times = Math.abs(parts - Math.round(parts)) < 0.05 ? String(Math.round(parts)) : parts.toFixed(1);
      box.querySelector('.pb').innerHTML = `<div class="pb-row${anim ? ' anim' : ''}"><div class="pb-blk pb-pot" style="flex:${pot}"><b>${pot}</b><span>pot</span></div><div class="pb-blk pb-bet" style="flex:${bet}"><b>${bet}</b><span>their bet</span></div><div class="pb-blk pb-you" style="flex:${bet}"><b>${bet}</b><span>your call</span></div></div>
        <div class="pb-stats"><span><b>${bet}</b>you pay</span><span><b>${pot + bet}</b>you can win</span><span class="need"><b>1 in ${times}</b>you must win (${pc(need)})</span></div>
        ${o.eq != null ? `<div class="pb-eq"><div class="pb-eqbar"><i style="width:${(o.eq * 100).toFixed(1)}%"></i><span class="pb-need" style="left:${(need * 100).toFixed(1)}%"><em>need ${pc(need)}</em></span></div>
          <p class="pb-verdict">${esc(o.eqLabel || 'You win')} ${(o.eq * 100).toFixed(0)}% · <b class="${o.eq >= need ? 'good' : 'bad'}">${o.eq >= need ? 'Call' : 'Fold'}</b></p></div>` : ''}`;
    };
    box.querySelectorAll('.pb-sizes button').forEach(b => { b.onclick = () => { bet = Math.round(pot * o.sizes[+b.dataset.i][1]); box.querySelectorAll('.pb-sizes button').forEach(x => x.classList.toggle('on', x === b)); draw(true); }; });
    if (o.sizes) { const i = o.sizeStart || 0; bet = Math.round(pot * o.sizes[i][1]); box.querySelectorAll('.pb-sizes button')[i].classList.add('on'); }
    draw(!ctx.still);
  };
  function tries(box, o, ctx) {
    box.innerHTML = `<div class="pt-grid">${o.tries.map((t, i) => `<div class="pt-t ${t.v >= 0 ? 'win' : 'lose'}" data-i="${i}"><span class="pt-n">${esc(o.tryLabel || 'Try')} ${i + 1}</span><b>${esc(t.t)}</b><em>${signed(t.v)}</em></div>`).join('')}</div>
      <div class="pt-total"><span>Running total</span><b>0</b></div>${o.sum ? `<div class="pt-sum">${md(o.sum)}</div>` : ''}${ctx.still ? '' : replayBtn()}`;
    const tiles = [...box.querySelectorAll('.pt-t')], tot = box.querySelector('.pt-total b'), sum = box.querySelector('.pt-sum');
    const go = () => {
      ctx.clk.stop(); let run = 0;
      tiles.forEach(t => t.classList.remove('on')); tot.textContent = '0'; if (sum) sum.classList.remove('on');
      const show = i => { run += o.tries[i].v; tiles[i].classList.add('on'); tot.textContent = signed(run); tot.className = run > 0 ? 'good' : run < 0 ? 'bad' : ''; };
      if (ctx.still) { tiles.forEach((_, i) => show(i)); if (sum) sum.classList.add('on'); return; }
      tiles.forEach((_, i) => ctx.clk.after(500 + i * 850, () => show(i)));
      if (sum) ctx.clk.after(500 + tiles.length * 850, () => sum.classList.add('on'));
    };
    const rb = box.querySelector('.sc-replay'); if (rb) rb.onclick = go;
    go();
  }

  /* ================= versus: two hands and how often each wins ================= */
  KINDS.versus = (box, o, ctx) => {
    const [a, b] = o.hands;
    box.innerHTML = `${o.board ? `<div class="sc-grp center"><div class="sc-lbl">Shared cards</div><div class="cardrow sc-row">${o.board.map(c => cardEl(c, 'sm')).join('')}</div></div>` : ''}
      <div class="vs"><div class="sc-grp"><div class="sc-lbl">${esc(a.name)}</div><div class="cardrow sc-row">${a.cards.map(c => cardEl(c)).join('')}</div></div><span class="vs-x">vs</span>
      <div class="sc-grp"><div class="sc-lbl">${esc(b.name)}</div><div class="cardrow sc-row">${b.cards.map(c => cardEl(c)).join('')}</div></div></div>
      <div class="vs-bar${ctx.still ? '' : ' anim'}"><i class="a" style="--w:${a.eq * 100}%"><b>${pc(a.eq)}</b></i><i class="b" style="--w:${b.eq * 100}%"><b>${pc(b.eq)}</b></i></div>
      <div class="vs-key">${[a, b].map(h => `<span>${esc(h.name)} ${/^(you|them)$/i.test(h.name) ? 'win' : 'wins'} ${pc(h.eq)}</span>`).join('')}</div>
      ${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
  };

  /* ================= sim: play it many times =================
     outcomes: [{k, v, label, cls}] exact counts in a fresh random order · or random: [{p, v, label, cls}] fresh luck every run
     unit: what one dot is ('call', 'all-in') · tally: 'count' shows counts instead of chips */
  KINDS.sim = (box, o, ctx) => {
    const kinds = o.outcomes || o.random;
    const build = () => {
      if (o.random) return Array.from({ length: o.n }, () => { let r = Math.random(), acc = 0; for (const x of o.random) { acc += x.p; if (r < acc) return x; } return o.random[o.random.length - 1]; });
      const arr = []; o.outcomes.forEach(x => { for (let j = 0; j < x.k; j++) arr.push(x); }); return C.shuffle(arr);
    };
    const n = o.n || kinds.reduce((t, x) => t + (x.k || 0), 0);
    const cols = o.cols || (n <= 12 ? n : n <= 50 ? Math.ceil(n / Math.ceil(n / 12)) : 10);
    box.innerHTML = `<div class="si-legend">${kinds.map((x, i) => `<span><i class="si-d ${x.cls || (x.v >= 0 ? 'win' : 'lose')}"></i>${md(x.label)}${o.tally === 'count' ? ` <b class="si-c" data-i="${i}">0</b>` : ''}</span>`).join('')}</div>
      <div class="si-grid" style="grid-template-columns:repeat(${cols}, var(--ds))">${Array.from({ length: n }, () => '<i></i>').join('')}</div>
      <div class="si-tot">${o.tally === 'count' ? '' : `<span>Total after <b class="si-done">0</b> ${esc(o.unit || 'call')}s</span><b class="si-sum">0</b><span class="si-avg"></span>`}</div>
      ${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}${ctx.still && !o.random ? '' : replayBtn(o.again || 'Run it again')}`;
    const dots = [...box.querySelectorAll('.si-grid i')];
    const go = () => {
      ctx.clk.stop();
      const seq = build(); let tot = 0; const cnt = kinds.map(() => 0);
      dots.forEach(d => { d.className = ''; });
      box.querySelectorAll('.si-c').forEach(c => { c.textContent = '0'; });
      const put = j => {
        const x = seq[j]; dots[j].className = 'on ' + (x.cls || (x.v >= 0 ? 'win' : 'lose')); tot += x.v || 0; cnt[kinds.indexOf(x)]++;
        if (o.tally === 'count') { const c = box.querySelector(`.si-c[data-i="${kinds.indexOf(x)}"]`); c.textContent = cnt[kinds.indexOf(x)]; }
        else {
          box.querySelector('.si-done').textContent = j + 1;
          const s = box.querySelector('.si-sum'); s.textContent = signed(tot); s.className = 'si-sum ' + (tot > 0 ? 'good' : tot < 0 ? 'bad' : '');
          box.querySelector('.si-avg').textContent = `${signed(tot / (j + 1), 1)} per ${o.unit || 'call'} on average`;
        }
      };
      if (ctx.still && !o.random) { seq.forEach((_, j) => put(j)); return; }
      const step = Math.min(160, 2600 / n);
      seq.forEach((_, j) => ctx.clk.after(300 + j * step, () => put(j)));
    };
    const rb = box.querySelector('.sc-replay'); if (rb) rb.onclick = go;
    go();
  };

  /* ================= line: a winning player's chips over many hands ================= */
  KINDS.line = (box, o, ctx) => {
    const gauss = rnd => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const draw = seed => {
      const rnd = seeded(seed), pts = [0]; let v = 0;
      for (let i = 0; i < (o.points || 100); i++) { v += (o.mean || 8) + (o.sd || 80) * gauss(rnd); pts.push(Math.round(v)); }
      let hi = 0, dd = 0; pts.forEach(p => { hi = Math.max(hi, p); dd = Math.max(dd, hi - p); });
      const xl = pts.map((_, i) => i === 0 ? '0' : i === pts.length - 1 ? ((pts.length - 1) * 100).toLocaleString() : '');
      box.querySelector('.ln-chart').innerHTML = U.lineChart([{ values: pts, color: 'var(--accent)' }], { w: 640, h: 230, zero: true, area: true, label: 'Big blinds won', xlabels: xl, fmt: x => `${Math.round(x)}` });
      box.querySelector('.ln-cap').innerHTML = `After ${((pts.length - 1) * 100).toLocaleString()} hands: <b>${signed(pts[pts.length - 1])}</b> big blinds · worst drop along the way <b>${dd.toLocaleString()}</b>`;
      const path = [...box.querySelectorAll('.ln-chart path')].find(p => p.getAttribute('fill') === 'none');
      if (path && !ctx.still && path.getTotalLength) { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = 'stroke-dashoffset 1.8s ease-out'; path.style.strokeDashoffset = '0'; }
    };
    box.innerHTML = `<div class="ln-chart chart"></div><div class="ln-cap sc-cap"></div>${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}<button class="btn sm ghost sc-replay" type="button">${ico('replay')} Show another player</button>`;
    box.querySelector('.sc-replay').onclick = () => draw((Math.random() * 1e9) | 0);
    draw(o.seed || 11);
  };

  /* ================= quad: four player types ================= */
  KINDS.quad = (box, o, ctx) => {
    const cells = o.cells;
    box.innerHTML = `<div class="qd"><span class="qd-ax y1">Few hands</span><span class="qd-ax y2">Many hands</span><span class="qd-ax x1">Checks and calls</span><span class="qd-ax x2">Bets and raises</span>
      <div class="qd-grid">${cells.map((c, i) => `<button type="button" class="qd-c" data-i="${i}">${c.face ? `<span class="qd-face">${U.avatar(c.face)}</span>` : ''}<b>${esc(c.t)}</b><span>${esc(c.sub)}</span></button>`).join('')}</div></div>
      <div class="qd-out">${esc(o.hint || 'Tap a box to see how to play against that type.')}</div>`;
    const pick = i => {
      box.querySelectorAll('.qd-c').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
      box.querySelector('.qd-out').innerHTML = `<b>${esc(cells[i].t)}.</b> ${md(cells[i].beat)}`;
    };
    box.querySelectorAll('.qd-c').forEach(b => { b.onclick = () => pick(+b.dataset.i); });
    if (o.pick != null) pick(o.pick);
  };

  /* ================= simple pieces ================= */
  KINDS.tiles = (box, o) => {
    box.innerHTML = `<div class="sc-tiles${o.cols ? ' c' + o.cols : ''}">${o.items.map((t, i) => `<div class="sc-tile${t.cls ? ' ' + t.cls : ''}" style="animation-delay:${i * 140}ms">${t.icon ? `<span class="sc-ti">${ico(t.icon, 18)}</span>` : ''}<b>${md(t.t)}</b>${t.d ? `<span>${md(t.d)}</span>` : ''}</div>`).join('')}</div>${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
  };
  KINDS.bars = (box, o, ctx) => {
    const tot = r => r.segs ? r.segs.reduce((t, s) => t + s.v, 0) : r.v;
    const max = o.max || Math.max(...o.rows.map(tot));
    box.innerHTML = `<div class="br${ctx.still ? ' still' : ''}">${o.rows.map((r, i) => `<div class="br-row${r.hi ? ' hi' : ''}" style="--d:${i * 180}ms"><span class="br-l">${md(r.label)}</span>
      <span class="br-bar">${(r.segs || [{ v: r.v, cls: r.cls }]).map(s => `<i class="${s.cls ? 'br-' + s.cls : ''}" style="--w:${(s.v / max * 100).toFixed(1)}%">${s.t ? `<em>${esc(s.t)}</em>` : ''}</i>`).join('')}</span>
      <span class="br-v">${md(r.text != null ? r.text : String(tot(r)) + (o.unit || ''))}</span></div>`).join('')}</div>${o.cap ? `<div class="sc-cap">${md(o.cap)}</div>` : ''}`;
  };
  KINDS.big = (box, o) => {
    box.innerHTML = `<div class="sc-big"><div class="n">${md(o.n)}</div>${o.label ? `<div class="l">${md(o.label)}</div>` : ''}${o.sub ? `<div class="s">${md(o.sub)}</div>` : ''}</div>`;
  };
  KINDS.widget = (box, o) => { const f = PK.Widgets && PK.Widgets[o.name]; box.classList.add('sc-widget'); if (f) f(box); };
  KINDS.stack = (box, o, ctx) => {
    box.innerHTML = o.parts.map(() => '<div class="sc-part"></div>').join('');
    const stops = [];
    [...box.children].forEach((el, i) => { const p = o.parts[i], f = KINDS[p.v]; if (f) { const r = f(el, p, ctx); if (r && r.stop) stops.push(r.stop); if (p.title) el.insertAdjacentHTML('afterbegin', `<div class="sc-title">${md(p.title)}</div>`); } });
    return { stop: () => stops.forEach(s => s()) };
  };

  function render(box, o, ctx = {}) {
    ctx = Object.assign({}, ctx);
    if (reduced()) ctx.still = true;
    const clk = clock(); ctx.clk = clk;
    const stops = [clk.stop];
    box.innerHTML = '';
    if (box.dataset.base == null) box.dataset.base = box.className;
    box.className = `${box.dataset.base} sc sc-k-${o.v}`.trim();
    const f = KINDS[o.v];
    if (f) { try { const r = f(box, o, ctx); if (r && r.stop) stops.push(r.stop); } catch (e) { console.error(e); box.innerHTML = ''; } }
    // every chart says what it shows
    if (o.title && box.innerHTML) box.insertAdjacentHTML('afterbegin', `<div class="sc-title">${md(o.title)}</div>`);
    return () => stops.forEach(s => { try { s(); } catch (e) { } });
  }
  PK.Scene = { render, KINDS, expand };
})();
