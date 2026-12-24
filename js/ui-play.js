/* The table: game loop, animations, action dock, live coach, quick checks, new words, reads, hand log. */
(function () {
  const PK = window.PK;
  const U = PK.UI, E = PK.Engine, C = PK.Cards, S = PK.Settings, P = PK.Progress, CU = PK.Curriculum;
  const ARCH = PK.Personas.ARCHETYPES;
  const { $, $$, esc, md, icon, sleep, pct } = U;
  const SAVE_KEY = 'pokercoach.game.v1';

  let G = null; // live game session

  // ---------- persistence ----------
  function saveGame() {
    if (!G) return;
    try {
      G.g.history = G.g.history.slice(-20);
      localStorage.setItem(SAVE_KEY, JSON.stringify({ g: G.g, session: G.session, at: Date.now() }));
    } catch (e) { }
  }
  function savedGame() { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  function newSession(opts, g) {
    return {
      id: 's' + Date.now().toString(36), start: Date.now(), mode: opts.mode, bb: g.bb, startStack: opts.stack, buyins: opts.stack,
      hideTypes: !!opts.hideTypes || !!opts.real, brain: opts.brain, aggro: opts.aggro || 3, skill: opts.skill || 'regulars', real: !!opts.real, coachOn: S.get('coachOn') && !opts.real, hands: 0, decisions: [], stack: [opts.stack], minStack: opts.stack,
      reads: {}, readAt: {}, words: [], checks: { r: 0, w: 0 }, vsArch: {}, thoughts: {}, rebuys: 0, biggestPot: 0, place: null, n: g.players.length
    };
  }
  function start(opts) {
    const chars = PK.Personas.pickTable(opts.n, opts.types, opts.aggro, opts.skill);
    const players = [{ name: S.get('playerName') || 'You', isHuman: true }].concat(chars.map(c => ({ name: c.name, persona: c })));
    const g = E.createGame({ players, sb: 1, bb: 2, startStack: opts.stack, mode: opts.mode, blindUpEvery: opts.mode === 'tournament' ? 10 : 0, botRebuy: opts.mode === 'cash', aggro: opts.aggro || 3, skill: opts.skill || 'regulars' });
    attach(g, newSession(opts, g));
    saveGame();
    U.go('play');
  }
  function attach(g, session) {
    G = { g, session, mounted: false, running: false, dom: null, view: freshView(), cur: null, waitHuman: null, waitNext: null, needNext: false,
      handDecisions: [], handWords: 0, handChecks: 0, ff: false, tab: 'coach', autoNext: !!S.get('autoDeal'), llmOff: false, pendingBot: null, lastFeedback: null, log: [] };
  }
  function resume() { const s = savedGame(); if (!s) return false; attach(s.g, s.session); if (s.g.hand && !s.g.hand.done) s.g.hand = null; return true; }
  // Real table: no coach, no hand names, no odds on the buttons, no player stats, no warnings or pauses; the review still grades every decision
  const real = () => !!(G && G.session && G.session.real);
  const coachOnNow = () => !!S.get('coachOn') && !real();
  function freshView() { return { bets: {}, pot: 0, shown: {}, last: {}, board: 0, winners: [], best5: [] }; }

  // ---------- geometry ----------
  function seatXY(seat) {
    const n = G.g.players.length;
    const ang = (90 + seat * 360 / n) * Math.PI / 180;
    // on a phone the table is taller than wide: stretch the ring of seats up and down so plates don't overlap
    const narrow = G.dom && G.dom.arena && G.dom.arena.clientWidth < 560;
    return narrow ? { x: 50 + 39 * Math.cos(ang), y: 50 + 40 * Math.sin(ang) } : { x: 50 + 42 * Math.cos(ang), y: 50 + 34 * Math.sin(ang) };
  }
  const toward = (p, f) => ({ x: 50 + (p.x - 50) * f, y: 50 + (p.y - 50) * f });

  // ---------- view ----------
  function mount(view) {
    G.mounted = true;
    const coachOn = coachOnNow();
    view.innerHTML = `<div class="play ${coachOn ? '' : 'nocoach'}">
      <div class="tablecol">
        <div class="topbar">
          <span class="title" id="tb-title"></span><span class="chip-tag" id="tb-mode"></span>
          <span class="sp"></span>
          <label class="row" style="gap:8px;font-size:13px;color:var(--ink-2)" title="Deal the next hand automatically">Auto-deal <button class="switch ${G.autoNext ? 'on' : ''}" id="tb-auto" aria-label="Auto-deal"></button></label>
          ${real() ? '<span class="chip-tag" title="No coach this session. Your review grades every decision.">Real table</span>' : `<label class="row" style="gap:8px;font-size:13px;color:var(--ink-2)">Coach <button class="switch ${coachOn ? 'on' : ''}" id="tb-coach" aria-label="Coach on or off"></button></label>`}
          <button class="btn sm" id="tb-end">${icon('stop').replace('<svg', '<svg width="14" height="14"')} End session</button>
        </div>
        <div class="arena" id="arena"><div class="felt"><div class="logo">Poker Coach</div></div><div class="board" id="board"></div><div class="pot" id="pot"><div class="amt" hidden></div><div class="potside"></div></div><div class="dealer" id="dealer">D</div><div id="fx"></div></div>
        <div class="dock" id="dock"></div>
      </div>
      <aside class="side">
        <div class="side-tabs">
          <div class="seg" id="tabs"><button data-tab="coach">Coach</button><button data-tab="log">Hand log</button><button data-tab="table">Players</button></div>
        </div>
        <div class="side-body" id="sidebody"></div>
        <div class="ask" id="ask"></div>
      </aside></div>`;
    G.dom = { arena: $('#arena', view), board: $('#board', view), pot: $('#pot', view), dealer: $('#dealer', view), dock: $('#dock', view), side: $('#sidebody', view), ask: $('#ask', view), fx: $('#fx', view) };
    buildSeats();
    $('#tb-end', view).onclick = endPrompt;
    if ($('#tb-coach', view)) $('#tb-coach', view).onclick = e => { const on = !S.get('coachOn'); S.set('coachOn', on); e.currentTarget.classList.toggle('on', on); $('.play', view).classList.toggle('nocoach', !on); renderSide(); };
    $('#tb-auto', view).onclick = e => { G.autoNext = !G.autoNext; S.set('autoDeal', G.autoNext); e.currentTarget.classList.toggle('on', G.autoNext); if (G.needNext) { if (G.autoNext && !G.nextHeld) startCountdown(); else { G.nextAt = 0; renderDock(); } } };
    $$('#tabs button', view).forEach(b => b.onclick = () => { G.tab = b.dataset.tab; renderSide(); });
    renderAll();
    renderAsk();
    const onKey = e => keyHandler(e);
    document.addEventListener('keydown', onKey);
    if (!G.running) run();
    return () => { document.removeEventListener('keydown', onKey); if (G) { G.mounted = false; G.dom = null; } };
  }

  function buildSeats() {
    const { arena } = G.dom;
    $$('.seat, .bet', arena).forEach(x => x.remove());
    arena.dataset.n = G.g.players.length;
    const short = arena.clientWidth < 560; // phones: first names only
    for (const p of G.g.players) {
      const xy = seatXY(p.seat), b = toward(xy, 0.56);
      const seat = U.el(`<div class="seat ${p.isHuman ? 'me' : ''} ${xy.y < 36 ? 'top' : ''} ${xy.x > 68 ? 'right' : xy.x < 32 ? 'left' : ''}" data-seat="${p.seat}" style="left:${xy.x}%;top:${xy.y}%">
        <div class="hole"></div>
        <div class="ava"><div class="ring"></div>${U.avatar(p.name, { me: p.isHuman })}</div>
        <div class="plate"><div class="nm" title="${esc(p.name)}">${esc(p.isHuman ? (p.name === 'You' ? 'You' : (short ? p.name.split(' ')[0] : p.name) + ' (you)') : short ? p.name.split(' ')[0] : p.name)}</div><div class="stk num"></div>${p.isHuman ? '' : '<button class="tag" type="button"></button>'}</div>
        <span class="pos" hidden></span>
        <span class="lastslot"></span><span class="shownslot"></span>
      </div>`);
      arena.appendChild(seat);
      const bet = U.el(`<div class="bet" data-seat="${p.seat}" style="left:${b.x}%;top:${b.y}%" hidden><div class="chips"></div><span class="num"></span></div>`);
      arena.appendChild(bet);
      const tag = seat.querySelector('.tag');
      if (tag) tag.onclick = e => { e.stopPropagation(); readMenu(p.seat, tag); };
      seat.querySelector('.pos').onclick = e => { e.stopPropagation(); const h = G.g.hand; if (h && h.pos[p.seat]) U.seatModal(h.pos[p.seat], h.order.length); };
    }
  }

  function renderAll() {
    if (!G.dom) return;
    renderTop();
    for (const p of G.g.players) renderSeat(p.seat);
    renderBets(); renderPot(); renderBoard(false); renderDealer();
    renderDock(); renderSide();
  }
  function renderTop() {
    const g = G.g; const t = $('#tb-title'); if (!t) return;
    t.textContent = g.hand ? `Hand ${g.handNo}` : 'Waiting to deal';
    $('#tb-mode').textContent = `${g.mode === 'tournament' || g.cfg.mode === 'tournament' ? `Tournament · level ${g.level}` : 'Cash game'} · blinds ${g.sb}/${g.bb} · ${PK.Personas.skill(g.cfg.skill).label} · ${PK.Personas.aggro(g.cfg.aggro).label.toLowerCase()} table · ${useLLM() ? 'AI opponents' : 'built-in opponents'}`;
  }
  function chipsHTML(amount) {
    const bb = G.g.bb, n = Math.min(4, Math.max(1, Math.ceil(Math.log2(1 + amount / bb))));
    const col = amount >= 100 * bb ? '#1b1b22' : amount >= 25 * bb ? '#1f8a4c' : amount >= 5 * bb ? '#d23b3b' : '#3a6df0';
    let s = ''; for (let i = 0; i < n; i++) s += `<i class="chipd" style="top:${-i * 3}px;background:${col}"></i>`;
    return s;
  }
  function renderSeat(seat) {
    if (!G.dom) return;
    const g = G.g, p = g.players[seat], h = g.hand, hp = h && h.players[seat];
    const el = $(`.seat[data-seat="${seat}"]`, G.dom.arena); if (!el) return;
    el.classList.toggle('out', p.status === 'out');
    el.classList.toggle('folded', !!(hp && hp.folded));
    el.classList.toggle('turn', !!(h && !h.done && h.toAct === seat));
    el.classList.toggle('winner', G.view.winners.includes(seat));
    el.querySelector('.stk').textContent = p.status === 'out' ? 'Out' : U.fmt(p.stack) + (hp && hp.allIn && !h.done ? ' · all-in' : '');
    const pos = el.querySelector('.pos');
    if (h && h.pos[seat] && hp) { pos.hidden = false; pos.textContent = h.pos[seat]; pos.title = `${PK.Pos.name(h.pos[seat]).replace(/^./, c => c.toUpperCase())} (${h.pos[seat]}) : tap to see the seat map`; } else pos.hidden = true;
    // hole cards
    const hole = el.querySelector('.hole');
    const showFace = p.isHuman || G.view.shown[seat];
    const cards = hp ? hp.hole : [];
    const want = hp ? cards.map(c => showFace ? c : -1).join(',') : '';
    if (hole.dataset.k !== want) {
      const anim = G.view.dealAnim ? 'deal' : (showFace && !p.isHuman ? 'flip' : '');
      hole.innerHTML = hp ? cards.map((c, i) => U.cardHTML(showFace ? c : -1, anim + (G.view.best5.includes(c) ? ' win' : '')).replace('class="card', `style="animation-delay:${G.view.dealAnim ? (seat * 40 + i * 120) : 0}ms" class="card`)).join('') : '';
      hole.dataset.k = want;
    }
    // type / read tag
    const tag = el.querySelector('.tag');
    if (tag) {
      const A = p.persona && ARCH[p.persona.archetype];
      if (!G.session.hideTypes && A) { tag.className = 'tag'; tag.style.background = A.color; tag.textContent = A.label; tag.title = A.short; }
      else {
        const r = G.session.reads[seat];
        tag.className = 'tag ' + (r ? 'guess' : 'read'); tag.style.background = '';
        tag.textContent = r ? ARCH[r].label : 'Guess type'; tag.title = r ? 'Your guess. Click to change it. The real types are revealed at the end of the session.' : 'Tag what kind of player you think this is. You\'ll find out at the end of the session.';
      }
    }
    // last action label
    const ls = el.querySelector('.lastslot');
    const last = G.view.last[seat];
    const lk = last ? last.k : '';
    if (ls.dataset.k !== lk) { ls.innerHTML = last ? `<span class="last ${last.type}">${esc(last.text)}</span>` : ''; ls.dataset.k = lk; }
    const ss = el.querySelector('.shownslot');
    const sh = G.view.shown[seat];
    const sk = sh && sh.name && !p.isHuman ? sh.name : '';
    if (ss.dataset.k !== sk) { ss.innerHTML = sk ? `<span class="shown">${esc(sk)}</span>` : ''; ss.dataset.k = sk; }
  }
  function renderBets() {
    if (!G.dom) return;
    for (const p of G.g.players) {
      const b = $(`.bet[data-seat="${p.seat}"]`, G.dom.arena); if (!b) continue;
      const v = G.view.bets[p.seat] || 0;
      if (!v) { b.hidden = true; continue; }
      b.hidden = false; b.querySelector('.chips').innerHTML = chipsHTML(v); b.querySelector('span').textContent = U.fmt(v);
    }
  }
  function renderPot() {
    if (!G.dom) return;
    const amt = G.dom.pot.querySelector('.amt'), side = G.dom.pot.querySelector('.potside');
    const h = G.g.hand;
    if (G.view.pot > 0) { amt.hidden = false; amt.innerHTML = `<span class="chips">${chipsHTML(G.view.pot)}</span><span class="num">${U.fmt(G.view.pot)}</span>`; } else amt.hidden = true;
    const total = h && !h.done ? E.potTotal(h) : 0;
    side.textContent = total && total !== G.view.pot ? `Total pot ${U.fmt(total)}` : (G.view.sideNote || '');
  }
  function renderBoard(animate) {
    if (!G.dom) return;
    const h = G.g.hand, board = h ? h.board : [];
    const have = G.dom.board.querySelectorAll('.card').length;
    if (!animate || board.length < have || G.view.reboard) {
      G.dom.board.innerHTML = board.map(c => U.cardHTML(c, G.view.best5.length ? (G.view.best5.includes(c) ? 'win' : 'dim') : '')).join('') + '<div class="slot"></div>'.repeat(5 - board.length);
      G.view.reboard = false;
      return;
    }
    const slots = G.dom.board.querySelectorAll('.slot');
    for (let i = have; i < board.length; i++) {
      const c = U.el(U.cardHTML(board[i], 'flip'));
      c.style.animationDelay = ((i - have) * 140) + 'ms';
      if (slots[i - have]) slots[i - have].replaceWith(c); else G.dom.board.appendChild(c);
    }
  }
  function renderDealer() {
    if (!G.dom) return;
    const d = G.g.hand ? G.g.hand.dealer : G.g.dealer;
    if (d == null || d < 0) { G.dom.dealer.hidden = true; return; }
    const xy = seatXY(d), dx = xy.x - 50, dy = xy.y - 50;
    G.dom.dealer.hidden = false;
    G.dom.dealer.style.left = (50 + dx * 0.74 - dy * 0.22) + '%';
    G.dom.dealer.style.top = (50 + dy * 0.74 + dx * 0.12) + '%';
  }
  function bubble(seat, text) {
    if (!G.dom || !text) return;
    const el = $(`.seat[data-seat="${seat}"]`, G.dom.arena); if (!el) return;
    el.querySelectorAll('.bubble').forEach(b => b.remove());
    const b = U.el(`<div class="bubble">${esc(text)}</div>`);
    if (el.classList.contains('top')) { b.style.bottom = 'auto'; b.style.top = 'calc(100% + 12px)'; }
    el.appendChild(b); setTimeout(() => b.remove(), 4300);
  }
  function thinking(seat, on) {
    if (!G.dom) return;
    const el = $(`.seat[data-seat="${seat}"]`, G.dom.arena); if (!el) return;
    el.querySelectorAll('.think').forEach(t => t.remove());
    if (on) el.appendChild(U.el('<div class="think"><i></i><i></i><i></i></div>'));
  }
  function floatWin(seat, amount) {
    if (!G.dom) return;
    const el = $(`.seat[data-seat="${seat}"]`, G.dom.arena); if (!el) return;
    const w = U.el(`<div class="won">+${U.fmt(amount)}</div>`); el.appendChild(w); setTimeout(() => w.remove(), 2300);
  }
  async function animateCollect() {
    if (!G.dom) return;
    const bets = $$('.bet:not([hidden])', G.dom.arena);
    if (!bets.length) return;
    U.sound('chip');
    bets.forEach(b => { b.dataset.home = b.style.left + '|' + b.style.top; b.style.left = '50%'; b.style.top = '62%'; b.style.opacity = '0'; });
    await sleep(G.ff ? 150 : 460);
    bets.forEach(b => { b.style.transition = 'none'; const [l, t] = b.dataset.home.split('|'); b.style.left = l; b.style.top = t; b.style.opacity = ''; b.hidden = true; void b.offsetWidth; b.style.transition = ''; });
  }
  async function animateAward(seat) {
    if (!G.dom) return;
    const xy = seatXY(seat);
    const chip = U.el(`<div class="bet" style="left:50%;top:62%"><div class="chips">${chipsHTML(G.view.pot || 10)}</div></div>`);
    G.dom.arena.appendChild(chip); void chip.offsetWidth;
    chip.style.left = xy.x + '%'; chip.style.top = xy.y + '%'; chip.style.opacity = '0.2';
    U.sound('chip');
    await sleep(500); chip.remove();
  }

  // ---------- log ----------
  const nameOf = s => G.g.players[s].isHuman ? 'You' : G.g.players[s].name.split(' ')[0];
  function actText(ev) {
    const t = ev.type, amt = U.fmt(ev.to), s = ev.seat === 0 ? '' : 's', ai = ev.allIn ? ' (all-in)' : '';
    if (t === 'fold') return 'fold' + s; if (t === 'check') return 'check' + s;
    if (t === 'call') return `call${s} ${U.fmt(ev.amount)}${ai}`;
    if (t === 'bet') return `bet${s} ${amt}${ai}`;
    if (t === 'raise') return `raise${s} to ${amt}${ai}`;
    return t;
  }
  function shortAct(ev) {
    const t = ev.type;
    if (ev.allIn && t !== 'fold' && t !== 'check') return 'All-in';
    return { fold: 'Fold', check: 'Check', call: `Call ${U.fmt(ev.amount)}`, bet: `Bet ${U.fmt(ev.to)}`, raise: `Raise ${U.fmt(ev.to)}` }[t] || t;
  }
  function log(html, cls = 'ln') {
    G.log.push({ html, cls });
    if (G.log.length > 160) G.log = G.log.slice(-120);
    if (G.mounted && G.tab === 'log') renderSide();
  }

  // ---------- event processing ----------
  async function processEvents(events) {
    const fast = () => G.ff || !G.mounted;
    const d = S.delay();
    for (const ev of events) {
      if (!G) return;
      switch (ev.t) {
        case 'deal': {
          G.view = freshView(); G.view.dealAnim = true; G.view.reboard = true;
          // last hand's coaching stays one tap away during the next hand
          G.prevHand = G.handDecisions && G.handDecisions.length ? { no: G.g.handNo - 1, decs: G.handDecisions } : null;
          G.handDecisions = []; G.handWords = 0; G.handChecks = 0; G.ff = false; G.cur = null; G.lastFeedback = null;
          G.log = G.log.slice(-60);
          log(`Hand ${G.g.handNo} · ${G.g.players[ev.dealer].isHuman ? 'you are' : esc(nameOf(ev.dealer)) + ' is'} on the button`, 'st');
          renderAll(); U.sound('card');
          G.view.dealAnim = false;
          await sleep(fast() ? 50 : 520);
          break;
        }
        case 'post': {
          G.view.bets[ev.seat] = ev.amount;
          G.view.last[ev.seat] = { type: 'post', text: (G.dom && G.dom.arena && G.dom.arena.clientWidth < 560) ? `${ev.blind === 'sb' ? 'SB' : 'BB'} ${ev.amount}` : ev.blind === 'sb' ? `Small blind ${ev.amount}` : `Big blind ${ev.amount}`, k: 'p' + ev.seat + G.g.handNo };
          renderSeat(ev.seat); renderBets();
          break;
        }
        case 'action': {
          G.view.bets[ev.seat] = ev.to;
          G.view.last[ev.seat] = { type: ev.allIn && ev.type !== 'fold' ? 'allin' : ev.type, text: shortAct(ev), k: G.g.hand.actions.length + '' };
          log(`<b>${esc(nameOf(ev.seat))}</b> ${actText(ev)}`);
          if (ev.type !== 'fold' && ev.type !== 'check') U.sound('chip');
          for (const p of G.g.players) renderSeat(p.seat);
          renderBets(); renderPot();
          if (G.g.players[ev.seat].isHuman) renderDock();
          break;
        }
        case 'refund': {
          G.view.bets[ev.seat] = Math.max(0, (G.view.bets[ev.seat] || 0) - ev.amount);
          log(`${esc(nameOf(ev.seat))} ${ev.seat === 0 ? 'get' : 'gets'} ${U.fmt(ev.amount)} back (nobody called that much)`);
          renderBets();
          break;
        }
        case 'collect': {
          await sleep(fast() ? 40 : 260);
          await animateCollect();
          G.view.bets = {}; G.view.pot = ev.pot;
          renderBets(); renderPot();
          break;
        }
        case 'street': {
          G.view.last = {};
          const runout = G.g.hand && G.g.hand.runout;
          log(`${ev.street[0].toUpperCase() + ev.street.slice(1)} ${U.minis(ev.cards)}`, 'st');
          renderBoard(true); U.sound('card');
          for (const p of G.g.players) renderSeat(p.seat);
          renderDock(); renderPot(); renderTop();
          await sleep(fast() ? 60 : runout ? d * 1.1 + 300 : d * 0.55);
          break;
        }
        case 'allin-runout': {
          for (const x of ev.hands) G.view.shown[x.seat] = { hole: x.hole };
          log('All in: cards face up, and the rest of the board is dealt', 'st');
          for (const p of G.g.players) renderSeat(p.seat);
          await sleep(fast() ? 60 : 900);
          break;
        }
        case 'showdown': {
          const winSet = new Set(ev.pots.flatMap(p => p.winners));
          for (const x of ev.hands) G.view.shown[x.seat] = { hole: x.hole, name: x.name };
          G.view.winners = [...winSet];
          const main = ev.pots[0];
          const wh = ev.hands.find(x => x.seat === main.winners[0]);
          G.view.best5 = wh ? wh.best5 : [];
          G.view.reboard = true;
          log('Showdown: the players left show their cards', 'st');
          for (const x of ev.hands) log(`${esc(nameOf(x.seat))}: ${U.minis(x.hole)} — ${esc(x.name)}`);
          renderBoard(false);
          for (const p of G.g.players) renderSeat(p.seat);
          await sleep(fast() ? 80 : 1100);
          for (const pot of ev.pots) {
            const share = Math.floor(pot.amount / pot.winners.length);
            for (const w of pot.winners) { floatWin(w, share); animateAward(w); }
            log(`<b>${pot.winners.map(w => esc(nameOf(w))).join(' & ')}</b> ${pot.winners.length > 1 ? 'split' : pot.winners[0] === 0 ? 'win' : 'wins'} ${U.fmt(pot.amount)}${ev.pots.length > 1 ? ' (' + (pot === main ? 'main pot' : 'side pot') + ')' : ''} with ${esc(pot.name)}`);
          }
          if (winSet.has(0)) U.sound('win');
          G.view.pot = 0; renderPot();
          break;
        }
        case 'win': {
          G.view.winners = [ev.seat];
          await animateCollect(); G.view.bets = {};
          renderBets();
          floatWin(ev.seat, ev.amount); await animateAward(ev.seat);
          log(`<b>${esc(nameOf(ev.seat))}</b> ${ev.seat === 0 ? 'win' : 'wins'} ${U.fmt(ev.amount)} because everyone else folded`);
          if (ev.seat === 0) U.sound('win');
          G.view.pot = 0; renderPot();
          for (const p of G.g.players) renderSeat(p.seat);
          break;
        }
        case 'end': {
          handEnded(ev.record);
          for (const p of G.g.players) renderSeat(p.seat);
          renderTop();
          break;
        }
        case 'rebuy': log(`${esc(nameOf(ev.seat))} buys back in for ${U.fmt(ev.amount)} chips`); break;
        case 'bust': log(`${esc(nameOf(ev.seat))} is out of chips`); if (ev.seat !== 0) { const left = G.g.players.filter(p => p.status === 'in').length; if (G.g.cfg.mode === 'tournament') U.toast(`${esc(G.g.players[ev.seat].name)} is out · ${left} left`); } break;
        case 'blinds': log(`Blinds go up to ${ev.sb}/${ev.bb}`, 'st'); U.toast(`Blinds are now ${ev.sb}/${ev.bb}`); break;
      }
    }
  }

  // ---------- main loop ----------
  async function run() {
    if (!G || G.running) return;
    G.running = true;
    const me = G;
    try {
      while (G === me && G.mounted && !G.ended) {
        const g = G.g, h = g.hand;
        if (!h || h.done) {
          if (G.needNext) { const ok = await waitNext(); if (!ok || G !== me || !G.mounted) break; }
          const pl = g.players[0];
          if (pl.stack <= 0 && g.cfg.mode === 'cash') { const go = await bustPrompt(); if (!go) break; }
          await waitForModals(me);
          if (G !== me || !G.mounted) break;
          const r = E.startHand(g);
          await processEvents(r.events);
          if (r.gameOver) { await gameOver(); break; }
          continue;
        }
        if (h.toAct < 0) { console.warn('no actor'); break; }
        if (G !== me || !G.mounted) break;   // the table was left or replaced while we waited: never act on another game
        if (g.players[h.toAct].isHuman) { const r = await humanTurn(h.toAct); if (r === 'paused') break; }
        else { const r = await botTurn(h.toAct); if (r === 'paused') break; }
      }
    } catch (e) { if (G === me) { console.error(e); U.toast('Something went wrong at the table: ' + esc(e.message)); } }
    finally { if (G === me) G.running = false; }
  }
  // Between hands. With auto-deal on, a visible countdown (that a pop-up pauses and "Wait" cancels) — and never after a costly decision.
  function waitNext() {
    G.needNext = true;
    G.nextHeld = (G.handDecisions || []).some(d => d.grade !== 'great' && d.grade !== 'good');
    const p = waitNextManual();
    if (G.autoNext && !G.nextHeld) startCountdown(); else { G.nextAt = 0; renderDock(); }
    return p;
  }
  function startCountdown() {
    const me = G; G.nextAt = Date.now() + 5000; renderDock();
    const tick = () => {
      if (G !== me || !G.needNext || !G.nextAt) return;
      if (!G.autoNext) { G.nextAt = 0; renderDock(); return; }
      if (document.querySelector('.modal-bg')) G.nextAt += 250; // paused while a pop-up is open
      const left = Math.ceil((G.nextAt - Date.now()) / 1000);
      if (left <= 0) { G.nextAt = 0; if (G.waitNext) G.waitNext(); return; }
      const el = document.getElementById('nextcd'); if (el) el.textContent = `Next hand in ${left}…`;
      setTimeout(tick, 250);
    };
    tick();
  }
  function waitNextManual() {
    if (!G.needNext) return Promise.resolve(true);
    return new Promise(res => { G.waitNext = () => { G.waitNext = null; G.needNext = false; res(true); }; G.cancelNext = () => res(false); });
  }

  function useLLM() { return G.session.brain === 'ai' && !G.llmOff && PK.LLM.mode(); }

  // the table waits while a pop-up (level up, seat map, a lesson prompt) covers it, so nothing happens unseen
  async function waitForModals(me) { while (document.querySelector('.modal-bg') && G === me && G.mounted) await sleep(250); }
  async function botTurn(seat) {
    const g = G.g, me = G;
    await waitForModals(me);
    if (G !== me || !G.mounted) return 'paused';
    const key = `${g.handNo}:${g.hand.actions.length}:${seat}`;
    renderSeat(seat); renderDock();
    thinking(seat, true);
    const t0 = Date.now();
    let d = G.pendingBot && G.pendingBot.key === key ? G.pendingBot.d : null;
    if (!d && useLLM()) {
      try {
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 15000);
        d = await PK.LLM.decide(g, seat, ctrl.signal); clearTimeout(tm);
      } catch (e) {
        if (['auth', 'credits', 'none'].includes(e.code)) { G.llmOff = true; U.toast(`AI opponents paused: ${esc(e.message)} Using built-in opponents.`, 6000); }
        else if (!G.llmWarned) { G.llmWarned = true; U.toast(e.name === 'AbortError' ? 'An AI opponent took too long, so a built-in bot played that turn.' : e.code === 'rate' ? 'The API is limiting requests, so a built-in bot played that turn.' : 'An AI opponent gave an answer the game couldn\'t use, so a built-in bot played that turn.', 4200); }
      }
    }
    if (!d) {
      try { d = PK.Bots.decide(g, seat); }
      catch (e) { console.error(e); const L0 = E.legal(g); d = { type: L0 && L0.canCheck ? 'check' : 'fold' }; } // a bot bug must never freeze the table
    }
    G.pendingBot = { key, d };
    const base = S.delay() * (G.ff ? 0.12 : 1);
    const wait = base * (d.think || 1) * (0.7 + Math.random() * 0.6) - (Date.now() - t0); // weak players' timing gives their hand away
    if (wait > 0) await sleep(wait);
    thinking(seat, false);
    if (G !== me || !G.mounted) return 'paused';
    G.pendingBot = null;
    const L = E.legal(g);
    const say = d.say || (d.llm ? '' : PK.Bots.actionLine(g.players[seat], d.type, L));
    const r = E.act(g, { type: d.type, to: d.to }, d.thought ? { thought: d.thought, llm: !!d.llm } : undefined);
    if (d.thought) (G.session.thoughts[g.handNo] = G.session.thoughts[g.handNo] || []).push({ seat, st: r.record.street, a: r.record.type, text: d.thought, llm: !!d.llm });
    if (say && !G.ff) { bubble(seat, say); log(`<span class="faint">${esc(nameOf(seat))}: “${esc(say)}”</span>`); }
    await processEvents(r.events);
  }

  // ---------- human turn ----------
  function stage() { return P.stage(); }
  function humanTurn(seat) {
    const g = G.g;
    const key = `${g.handNo}:${g.hand.actions.length}`;
    if (!G.cur || G.cur.key !== key) {
      const a = PK.Coach.analyze(g, seat);
      const coachOn = coachOnNow();
      const st = stage();
      let check = null;
      if (coachOn && S.get('quizzes') && G.handChecks < 1 && Math.random() < (S.get('quizRate') || 0.35)) {
        check = PK.Coach.makeCheck(a, st, P.weakChecks());
        if (check) G.handChecks++;
      }
      let word = null;
      if (coachOn && G.handWords < 1 && G.session.words.length < 10) {
        const cand = (a.terms || []).filter(id => U.GL[id] && !P.termKnown(id) && (CU.TERM_STAGE[id] || 9) <= st);
        if (cand.length) { word = cand[0]; G.handWords++; P.introduce(word); G.session.words.push(word); }
      }
      const thinkFirst = S.get('thinkFirst') !== false;
      foldAnswer(); // an answer to an earlier question stays, folded up, instead of vanishing
      G.cur = { key, a, check, checkDone: !check, word, revealed: !thinkFirst || st === 1, autoShown: !thinkFirst || st === 1, peekClicked: false, confirmed: false };
    }
    const wait = new Promise(res => { G.waitHuman = res; });
    if (G.tab === 'log' && coachOnNow()) G.tab = 'coach';
    renderSeat(seat); renderDock(); renderSide(); U.sound('turn');
    return wait.then(async action => {
      G.waitHuman = null;
      if (action === 'paused') return 'paused';
      const a = G.cur.a;
      const gr = PK.Coach.grade(a, action);
      const r = E.act(g, action);
      const rec = r.record;
      if (rec.type === 'fold' && S.get('skipFolded') !== false) G.ff = true; // nothing left to decide: play the rest out quickly
      const dec = { handId: a.handId, street: a.street, spot: a.spot, skill: a.skill, posGroup: a.posGroup, inPos: a.inPos, nOpp: a.nOpp, bucket: a.handBucket,
        archs: a.oppArchs, aggressorArch: a.aggressorArch, action: rec.type, amount: rec.to, rec: a.rec.type, recTo: a.rec.to, grade: gr.grade, evLoss: gr.evLoss || 0,
        eq: a.eq, required: a.required, hole: a.hole, board: a.board, pot: a.pot, toCall: a.toCall, note: gr.note, better: gr.better || a.headline,
        headline: a.headline, pos: a.pos, coachOn: coachOnNow(), peeked: G.cur.peekClicked, shown: G.cur.revealed, at: Date.now(),
        estimate: !!gr.estimate, spotLine: a.spotLine || '', exploit: a.exploit ? a.exploit.why : '' };
      const lv = stage();
      G.lastLadder = a.ladder || null;
      dec.why = (a.why || []).filter(w => w.s <= lv).map(w => w.html);
      dec.how = (a.how || []).slice(0, 6);
      dec.checkHTML = G.cur.checkResult || ''; dec.word = G.cur.word || null;
      const lean = Object.assign({}, dec); delete lean.why; delete lean.how; delete lean.checkHTML;
      P.recordDecision(lean);
      G.handDecisions.push(dec);
      G.session.decisions.push(dec);
      G.lastFeedback = dec;
      G.cur = null;
      renderDock(); renderSide();
      await processEvents(r.events);
      // a costly decision: hold the table until the learner has read why (the hand recap already waits for "Next hand")
      if (G && coachOnNow() && S.get('pauseOnMistakes') && dec.grade !== 'great' && dec.grade !== 'good' && g.hand && !g.hand.done) {
        G.holding = true; if (G.tab !== 'coach') G.tab = 'coach'; // the note lives on the Coach tab
        await new Promise(res => { G.waitAck = () => { G.waitAck = null; if (G) G.holding = false; res(); }; renderDock(); renderSide();
          if (sideBelow()) { const fbc = G.dom.side.querySelector('[data-ack]'); ((fbc && fbc.closest('.feedback')) || G.dom.side).scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
        if (G) { renderDock(); renderSide(); }
      }
    });
  }

  function doAction(type, to) {
    if (!G || !G.waitHuman || !G.cur) return;
    const L = E.legal(G.g); if (!L) return;
    const action = { type, to };
    if (type === 'raise' || type === 'bet') { action.type = L.isBet ? 'bet' : 'raise'; action.to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to))); }
    if (S.get('confirmMistakes') && !real() && !G.cur.confirmed) {
      const gr = PK.Coach.grade(G.cur.a, action);
      if (gr.grade === 'blunder') {
        G.cur.confirmed = true;
        U.modal(`<div class="row" style="gap:12px;align-items:center;margin-bottom:6px">${U.mascot('mascot', 'oh').replace('class="mascot"', 'style="width:44px;height:44px"')}<h2 style="margin:0">Hold on a second</h2></div>
          <p class="muted" style="margin-bottom:6px">The coach thinks ${esc(verbIng(action))} here is a big mistake. The coach would <b style="color:var(--ink)">${esc(lowerFirst(G.cur.a.headline || ''))}</b>, because:</p>
          <ul class="whylist">${reasonsFor(G.cur.a).map(h => `<li>${md(h)}</li>`).join('')}</ul>
          <p style="font-size:13.5px" class="faint">You can still go ahead. This check appears only before clear mistakes.</p>
          <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" data-close="go">Do it anyway</button><button class="btn primary" data-close="back">Let me rethink</button></div>`, { locked: true })
          .then(v => { if (v === 'go') doAction(type, to); });
        return;
      }
    }
    const f = G.waitHuman; G.waitHuman = null;
    f(action);
  }

  // ---------- reasoning helpers ----------
  const lowerFirst = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  function verbIng(action) { return { fold: 'folding', check: 'checking', call: 'calling', bet: 'betting', raise: 'raising', allin: 'going all in' }[action.type] || action.type; }
  function coachVerb(t) { return { fold: 'fold', check: 'check', call: 'call', bet: 'bet', raise: 'raise' }[t] || t; }
  // the situational reasons for the coach's play, at this player's level (never fewer than the basics)
  function reasonsFor(a) {
    const lv = stage();
    const ws = (a.why || []).filter(w => w.s <= lv);
    const key = ws.filter(w => w.tag === 'act' || w.tag === 'verdict' || w.tag === 'exploit' || w.tag === 'trap');
    return (key.length ? [ws[0]].concat(key.filter(w => w !== ws[0])) : ws).map(w => w.html);
  }
  function sizeHint(to, L) {
    const g = G.g;
    if (L.street === 'preflop') { const b = Math.round(to / g.bb * 10) / 10; return `= ${b} big blind${b === 1 ? '' : 's'}`; }
    const f = L.isBet ? to / Math.max(1, L.pot) : (to - L.currentBet) / Math.max(1, L.pot + L.toCall);
    return f < 0.4 ? '≈ ⅓ pot' : f < 0.6 ? '≈ ½ pot' : f < 0.85 ? '≈ ¾ pot' : f < 1.2 ? '≈ pot' : `≈ ${f.toFixed(1)}× pot`;
  }

  // ---------- dock ----------
  function renderDock() {
    if (!G || !G.dom) return;
    const g = G.g, h = g.hand, dock = G.dom.dock;
    const me = g.players[0], hp = h && h.players[0];
    const coachOn = coachOnNow();
    let left = '';
    if (hp) {
      const info = C.classify(hp.hole, h.board);
      left = `<div class="myhand"><div class="cards">${hp.hole.map(c => U.cardHTML(c, 'lg' + (hp.folded ? ' dim' : '') + (G.view.best5.includes(c) ? ' win' : ''))).join('')}</div>
        <div>${!real() && (coachOn || stage() >= 2) ? `<div class="hn">${esc(hp.folded ? 'Folded' : h.board.length ? info.name : (info.detail || info.name))}</div><div class="hd">${esc(hp.folded ? 'Watching the rest of the hand' : h.board.length ? (info.detail || '') : 'Before the flop')}</div>` : `<div class="hn">${hp.folded ? 'Folded' : 'Your cards'}</div>`}
        <div class="hd num" style="margin-top:2px">Stack ${U.fmt(me.stack)}${h.pos[0] ? ` · <button class="seatchip" data-seatinfo="${h.pos[0]}" title="See the seat map">${esc(PK.Pos.name(h.pos[0]))} (${h.pos[0]})</button>` : ''}</div></div></div>`;
    } else left = `<div class="myhand"><div class="cards">${U.cardHTML(-1, 'lg')}${U.cardHTML(-1, 'lg')}</div><div><div class="hn">Stack ${U.fmt(me.stack)}</div></div></div>`;
    let right = '';
    if (G.waitHuman && h && !h.done && h.toAct === 0) right = actionsHTML();
    else if (G.holding && G.waitAck) {
      right = `<div class="row" style="justify-content:space-between;gap:12px"><div><div style="font-weight:650">Table paused</div><div class="faint" style="font-size:13px">Read the coach's note ${sideBelow() ? 'below the table' : 'on the right'}, then carry on.</div></div>
        <button class="btn primary lg" id="ackbtn">Continue <kbd style="opacity:.6;font:600 11px var(--font)">Space</kbd></button></div>`;
    } else if (G.needNext) {
      const last = g.history[g.history.length - 1];
      const net = last ? (last.result.net[0] || 0) : 0;
      right = `<div class="row" style="justify-content:space-between"><div><div style="font-weight:650">${net > 0 ? `You won ${U.fmt(net)} chip${net === 1 ? '' : 's'}` : net < 0 ? `You lost ${U.fmt(-net)} chip${net === -1 ? '' : 's'}` : 'No change'}</div><div class="faint" style="font-size:13px">${handLine(last)}</div></div>
        <div class="row" style="gap:8px;flex-wrap:nowrap">${G.nextAt ? `<span class="faint num" id="nextcd" style="font-size:12.5px">Next hand in ${Math.max(1, Math.ceil((G.nextAt - Date.now()) / 1000))}…</span><button class="btn sm ghost" id="holdbtn" title="Stop the countdown for this hand">Wait</button>` : G.autoNext && G.nextHeld ? '<span class="faint" style="font-size:12.5px;max-width:190px">Auto-deal is waiting: read the recap first.</span>' : ''}<button class="btn primary lg" id="nextbtn">Next hand <kbd style="opacity:.6;font:600 11px var(--font)">Space</kbd></button></div></div>`;
    } else if (h && !h.done) {
      const who = h.toAct >= 0 ? nameOf(h.toAct) : '';
      right = `<div class="waiting">${hp && hp.folded ? '' : '<span class="think" style="position:static;transform:none;display:flex;gap:3px"><i style="background:var(--ink-3)"></i><i style="background:var(--ink-3)"></i><i style="background:var(--ink-3)"></i></span>'}
        <span>${who && who !== 'You' ? `${esc(who)} is thinking…` : 'Dealing…'}</span>${hp && (hp.folded || hp.allIn) && !G.ff ? '<button class="btn sm" id="ffbtn" style="margin-left:auto">Skip to the end</button>' : ''}</div>`;
    } else right = `<div class="waiting">Shuffling…</div>`;
    dock.innerHTML = left + `<div class="actions">${right}</div>`;
    wireDock();
  }
  // on narrow windows the coach panel sits under the table instead of beside it
  function sideBelow() { const sd = G && G.dom && G.dom.side; if (!sd) return false; const r = sd.getBoundingClientRect(), t = G.dom.arena.getBoundingClientRect(); return r.top >= t.bottom - 4; }
  function handLine(rec) {
    if (!rec) return '';
    if (!rec.result.showdown) { const w = rec.result.pots[0].winners[0]; return `${w === 0 ? 'Everyone else folded, so you won without showing your cards' : esc(nameOf(w)) + ' won it: everyone else folded'}`; }
    return rec.result.pots.map(p => `${p.winners.map(nameOf).map(esc).join(' & ')}: ${esc(p.name)}`).join(' · ');
  }
  function presets(L) {
    const g = G.g, bb = g.bb, out = [];
    if (L.street === 'preflop') {
      if (L.currentBet <= bb) {
        const limpers = g.hand.actions.filter(x => x.street === 'preflop' && x.type === 'call').length;
        [2.5, 3, 4].forEach(x => out.push({ label: `${x} big blinds`, to: Math.round((x + limpers) * bb) }));
      } else { out.push({ label: '3×', to: L.currentBet * 3 }, { label: '4×', to: L.currentBet * 4 }, { label: 'Pot', to: L.potRaiseTo }); }
    } else {
      const fr = L.isBet ? [[1 / 3, '⅓ pot'], [1 / 2, '½ pot'], [3 / 4, '¾ pot'], [1, 'Pot']] : [[0.5, '½ pot'], [0.75, '¾ pot'], [1, 'Pot']];
      for (const [f, l] of fr) out.push({ label: l, to: Math.round(L.isBet ? L.pot * f : L.currentBet + f * (L.pot + L.toCall)) });
    }
    out.push({ label: 'All-in', to: L.maxTo });
    const seen = new Set();
    return out.map(p => ({ label: p.label, to: Math.max(L.minTo, Math.min(L.maxTo, p.to)) })).filter(p => { if (seen.has(p.to) && p.label !== 'All-in') return false; seen.add(p.to); return true; });
  }
  function actionsHTML() {
    const L = E.legal(G.g);
    const ps = L.canRaise ? presets(L) : [];
    const def = ps.length ? (ps[Math.min(1, ps.length - 1)].to) : L.minTo;
    G.size = G.size && G.sizeKey === G.cur.key ? G.size : def; G.sizeKey = G.cur.key;
    const callAllIn = L.canCall && L.callAmt >= L.stack;
    const raiseWord = L.isBet ? 'Bet' : 'Raise to';
    const onlyAllIn = L.canRaise && L.maxTo <= L.minTo;
    return `<div class="actbtns">
        <button class="act fold" data-act="fold" ${L.canCheck ? 'disabled title="Checking costs nothing, so there is no reason to fold"' : ''}>Fold<small><kbd>F</kbd></small></button>
        <button class="act call" data-act="${L.canCheck ? 'check' : 'call'}">${L.canCheck ? 'Check' : `Call ${U.fmt(L.callAmt)}`}<small>${callAllIn ? 'all-in · ' : ''}${L.canCheck ? 'free · ' : !real() && stage() >= 3 && (L.street !== 'preflop' || callAllIn || L.callAmt >= L.stack * 0.45) ? 'must win ' + pct(L.callAmt / (L.pot + L.callAmt)) + ' · ' : ''}<kbd>C</kbd></small></button>
        ${L.canRaise ? `<button class="act raise" data-act="raise">${onlyAllIn ? `All-in ${U.fmt(L.maxTo)}` : `<span>${raiseWord} <span id="sizeLbl" class="num">${U.fmt(G.size)}</span></span>`}<small>${onlyAllIn ? '' : `<span id="sizeHint">${sizeHint(G.size, L)}</span>`} <kbd>R</kbd></small></button>` : '<button class="act" disabled>Raise<small>not allowed</small></button>'}
      </div>
      ${L.canRaise && !onlyAllIn ? `<div class="sizer"><div style="display:grid;gap:8px"><div class="presets">${ps.map((p, i) => `<button data-to="${p.to}" title="Key ${i + 1}">${p.label}<kbd>${i + 1}</kbd></button>`).join('')}</div>
        <input type="range" id="sizeR" min="${L.minTo}" max="${L.maxTo}" step="1" value="${G.size}" aria-label="Bet size"></div>
        <input type="number" id="sizeN" min="${L.minTo}" max="${L.maxTo}" value="${G.size}" aria-label="Bet amount"></div>` : ''}`;
  }
  function setSize(v) {
    const L = E.legal(G.g); if (!L) return;
    G.size = Math.max(L.minTo, Math.min(L.maxTo, Math.round(v) || L.minTo));
    const r = $('#sizeR'), n = $('#sizeN'), l = $('#sizeLbl');
    if (r) r.value = G.size; if (n && document.activeElement !== n) n.value = G.size; if (l) l.textContent = U.fmt(G.size);
    const sh = $('#sizeHint'); if (sh) sh.textContent = sizeHint(G.size, L);
  }
  function wireDock() {
    const dock = G.dom.dock;
    dock.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const t = b.dataset.act;
      if (t === 'raise') doAction('raise', G.size); else doAction(t);
    });
    dock.querySelectorAll('[data-to]').forEach(b => b.onclick = () => setSize(+b.dataset.to));
    const r = $('#sizeR', dock), n = $('#sizeN', dock);
    if (r) r.oninput = () => setSize(+r.value);
    if (n) { n.oninput = () => setSize(+n.value); n.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); doAction('raise', G.size); } }; }
    const nb = $('#nextbtn', dock); if (nb) nb.onclick = () => { G.nextAt = 0; if (G.waitNext) G.waitNext(); };
    const hb = $('#holdbtn', dock); if (hb) hb.onclick = () => { G.nextAt = 0; renderDock(); };
    const ab = $('#ackbtn', dock); if (ab) ab.onclick = () => G.waitAck && G.waitAck();
    const ff = $('#ffbtn', dock); if (ff) ff.onclick = () => { G.ff = true; renderDock(); };
    dock.querySelectorAll('[data-seatinfo]').forEach(b => b.onclick = () => U.seatModal(b.dataset.seatinfo, G.g.hand ? G.g.hand.order.length : G.g.players.length));
  }
  function keysModal() {
    const row = (k, t) => `<div class="keyrow"><span>${k.map(x => `<kbd>${x}</kbd>`).join(' ')}</span><span>${t}</span></div>`;
    U.modal(`<h2 style="margin-top:0">Keyboard</h2><div class="keys">
      ${row(['F'], 'Fold')}${row(['C'], 'Check or call')}${row(['R'], 'Bet or raise the amount shown')}
      ${row(['1', '2', '3', '4'], 'Pick a bet size')}${row(['↑', '↓'], 'Bet size up or down by one big blind')}
      ${row(['Space'], 'Next hand, or carry on after a pause')}${row(['?'], 'This list')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn primary" data-close="ok">Got it</button></div>`);
  }
  function keyHandler(e) {
    if (!G || !G.mounted) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if ($('.modal-bg')) return;
    const k = e.key.toLowerCase();
    if (G.needNext && (k === ' ' || k === 'enter' || k === 'n')) { e.preventDefault(); G.waitNext && G.waitNext(); return; }
    if (G.waitAck && (k === ' ' || k === 'enter')) { e.preventDefault(); G.waitAck(); return; }
    if (e.key === '?') { e.preventDefault(); keysModal(); return; }
    if (!G.waitHuman) return;
    const L = E.legal(G.g); if (!L) return;
    if (/^[1-6]$/.test(k) && L.canRaise) { const b = G.dom.dock.querySelectorAll('[data-to]')[+k - 1]; if (b) { e.preventDefault(); setSize(+b.dataset.to); } return; }
    if (k === 'f' && !L.canCheck) doAction('fold');
    else if (k === 'c' || k === 'k') doAction(L.canCheck ? 'check' : 'call');
    else if (k === 'r' || k === 'b') { if (L.canRaise) doAction('raise', G.size || L.minTo); }
    else if (k === 'arrowup' && L.canRaise) { e.preventDefault(); setSize((G.size || L.minTo) + G.g.bb); }
    else if (k === 'arrowdown' && L.canRaise) { e.preventDefault(); setSize((G.size || L.minTo) - G.g.bb); }
  }

  // ---------- side panel ----------
  function renderSide() {
    if (!G || !G.dom) return;
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === G.tab));
    const body = G.dom.side;
    const html = G.tab === 'log' ? logHTML() : G.tab === 'table' ? tableHTML() : coachHTML();
    G.dom.ask.hidden = G.tab !== 'coach' || !coachOnNow();
    // Redrawing on every opponent action used to snap open "why" sections shut and jump to the top. Now: same content → leave it alone;
    // same spot with new content → keep which sections are open and where you'd scrolled to.
    const spotKey = G.tab + '|' + (G.cur ? G.cur.key : G.lastFeedback ? 'fb' + G.lastFeedback.at : 'none') + '|' + (G.g.hand ? G.g.hand.id : '');
    if (html === G.sideHTML && spotKey === G.sideKey) return;
    const sameSpot = spotKey === G.sideKey;
    const state = {}; body.querySelectorAll('details > summary').forEach(sm => { state[sm.textContent.trim()] = sm.parentElement.open; });
    const top = body.scrollTop;
    body.innerHTML = html; G.sideHTML = html; G.sideKey = spotKey;
    if (sameSpot) { body.querySelectorAll('details > summary').forEach(sm => { const k = sm.textContent.trim(); if (k in state) sm.parentElement.open = state[k]; }); body.scrollTop = top; }
    wireSide(body);
    if (G.tab === 'log') body.scrollTop = body.scrollHeight;
  }
  function logHTML() {
    if (!G.log.length) return '<div class="faint" style="font-size:13px">The hand history will appear here.</div>';
    return `<div class="log">${G.log.map(l => `<div class="${l.cls}">${l.html}</div>`).join('')}</div>`;
  }
  function plainRates(r) {
    if (!r || !r.hands) return '<span class="faint">No hands seen yet</span>';
    const st5 = stage() >= 5;
    const loose = r.vpip > 0.38 ? 'a lot' : r.vpip < 0.2 ? 'very few' : 'about average';
    const agg = r.af >= 2.5 ? 'bets and raises a lot' : r.af < 1 ? 'mostly calls' : 'a mix of betting and calling';
    return `Plays <b>${pct(r.vpip)}</b> of hands (${loose})${st5 ? ' · <span class="faint">VPIP</span>' : ''}<br>Raises <b>${pct(r.pfr)}</b> before the flop${st5 ? ' · <span class="faint">PFR</span>' : ''}<br>After the flop: <b>${agg}</b>${r.af ? ` (bets or raises ${r.af.toFixed(1)} times for every call)` : ''} <span class="faint">· ${r.hands} hands</span>`;
  }
  function tableHTML() {
    const obs = PK.Stats.observedBySeat(G.g);
    const rows = G.g.players.filter(p => !p.isHuman).map(p => {
      const A = p.persona && ARCH[p.persona.archetype];
      const r = G.session.reads[p.seat];
      const known = !G.session.hideTypes;
      return `<div class="cc" style="display:grid;grid-template-columns:44px 1fr;gap:12px">
        <div class="seat-ava" style="width:44px;height:44px;border-radius:50%;overflow:hidden">${U.avatar(p.name)}</div>
        <div><div class="row" style="justify-content:space-between"><b>${esc(p.name)}</b><span class="num faint">${p.status === 'out' ? 'out' : U.fmt(p.stack)}</span></div>
          ${known && A ? `<div style="margin:4px 0"><span class="tag" style="position:static;background:${A.color};color:#fff;font-size:11px;font-weight:650;padding:2px 8px;border-radius:99px">${A.label}</span> <span class="faint" style="font-size:12.5px">${esc(A.short)}</span></div>` : ''}
          <div style="font-size:13px;color:var(--ink-2);margin-top:4px">${real() ? '<span class="faint">At a real table you track this yourself: watch how often they play and bet.</span>' : plainRates(obs[p.seat])}</div>
          ${!known ? `<div class="row" style="margin-top:8px;gap:6px"><select data-read="${p.seat}" style="min-height:34px;font-size:13px;padding:4px 8px"><option value="">Your guess: not sure yet</option>${Object.values(ARCH).map(x => `<option value="${x.id}" ${r === x.id ? 'selected' : ''}>${x.label} — ${esc(x.plain || x.style)}</option>`).join('')}</select></div>` : ''}
        </div></div>`;
    }).join('');
    const hint = G.session.hideTypes ? `<div class="cc soft" style="background:var(--card-2);box-shadow:none;border:0;font-size:13px"><b>Reading players.</b> Their styles are hidden, like at a real table. Watch how often each one plays and bets, then guess what type they are. Your session review shows who they were.</div>` : '';
    return hint + rows;
  }
  function meterN(w) { return { 'very strong': 5, strong: 4, medium: 3, playable: 3, marginal: 2, 'a drawing hand': 2, weak: 1 }[w] || 2; }
  function coachHTML() {
    const coachOn = coachOnNow();
    if (real()) return `<div class="cc" style="text-align:center">${U.mascot('mascot', 'hmm').replace('class="mascot"', 'style="width:54px;height:54px"')}<div class="big serif" style="font-size:24px;margin:6px 0">Real table</div>
      <div class="muted" style="font-size:13.5px">No coach, no hand names, no odds and no player stats: just you, like a real game. Every decision is still graded quietly, and your review shows how you did.</div></div>`;
    if (!coachOn) return `<div class="cc" style="text-align:center">${U.mascot('mascot', 'hmm').replace('class="mascot"', 'style="width:54px;height:54px"')}<div class="big serif" style="font-size:24px;margin:6px 0">Coach is off</div>
      <div class="muted" style="font-size:13.5px">You're on your own. Every decision is still graded quietly so your session review can show where you're strong and where you lose chips.</div>
      <button class="btn sm" style="margin-top:12px" id="coachOnBtn">Turn the coach on</button></div>` + (G.lastFeedback ? '' : '');
    const out = [];
    const st = stage();
    if (P.data.counters.hands < 2 && !P.data.seenTips.coachIntro) out.push(`<div class="cc newword"><h5>${U.mascot()} Hi, I'm Chip, your coach</h5><div style="font-size:13.5px">When it's your turn I'll show how strong your hand is and what I'd do. Tap any word with a dotted underline to learn it. I'll add new ideas a few at a time, as you read each stage's lessons. Tap your seat label to see where everyone sits.</div><button class="btn sm" style="margin-top:10px" data-dismiss="coachIntro">Got it</button></div>`);
    if (G.cur && G.waitHuman) {
      const c = G.cur, a = c.a;
      if (c.check && !c.checkDone) {
        out.push(`<div class="cc check"><h5>${icon('target').replace('<svg', '<svg width="14" height="14"')} Quick check</h5><div class="q">${md(c.check.q)}</div>
          <div class="opts">${c.check.options.map((o, i) => `<button data-ans="${i}">${md(o)}</button>`).join('')}</div>
          <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn ghost sm" data-ans="-1">Skip</button></div></div>`);
        return out.join('');
      }
      if (c.checkResult) out.push(c.checkResult);
      // hand card
      const pre = a.street === 'preflop';
      const F = PK.Coach.friendly;
      // after the flop: the estimate you could make yourself comes first, the simulation second
      const simEq = a.eqUse != null ? a.eqUse : a.eq;
      const spotLine = pre ? (a.spotLine || '') : a.toCall
        ? (a.keep != null && a.keep < 1 ? `Calling must win ${pct(a.required)} to break even. The simulation says you'd win ${pct(a.eqRaw)} if you saw every card, but with more bets to come, count on roughly ${pct(simEq)}` : a.est != null ? `Calling must win ${pct(a.required)} to break even. Your estimate: about ${pct(a.est)} (${a.estShort}); the simulation: ${pct(simEq)}` : `Calling must win ${F(a.required)} (${pct(a.required)}) to break even; you win ${F(simEq)} (${pct(simEq)}). On these numbers alone, calling ${simEq >= a.required ? 'makes money' : 'loses chips'}`)
        : (a.est != null ? `Your estimate: you win about ${pct(a.est)} (${a.estShort}); the simulation: ${pct(a.eq)}` : `Against their likely hands you win ${F(a.eq)} (${pct(a.eq)})`);
      const hp1 = Math.max(1, Math.round((a.handPct || 0) * 100));
      const lineP = a.ladder && a.ladder.thr != null ? Math.max(1, Math.round(a.ladder.thr * 100)) : null;
      const nT = a.nSeats || G.g.hand.order.length;
      const behindN = PK.Pos.behind(a.pos, nT);
      const seatTxt = st >= 2 || ['BTN', 'SB', 'BB'].includes(a.pos) ? `${PK.Pos.name(a.pos).replace(/^./, c => c.toUpperCase())} (${a.pos})` : 'Your seat';
      const seatSub = pre ? (a.pos === 'BB' ? 'you act last before the flop' : `${behindN} ${behindN === 1 ? 'acts' : 'act'} after you`) : (st >= 2 ? (a.inPos ? 'you act last' : 'someone acts after you') : '');
      out.push(`<div class="cc"><h5>${U.mascot()} Your hand</h5><div class="big">${esc(pre ? a.clsName : a.info.name)}</div>
        <div class="muted" style="font-size:13px">${esc(pre ? (hp1 <= 50 ? `Starting hand · top ${hp1}%: only about ${hp1} in every 100 hands you're dealt are this good or better` : `Starting hand · top ${hp1}%: it beats only about ${100 - hp1} in every 100 starting hands`) : (a.info.detail || ''))}</div>
        <div class="meter">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= meterN(a.strength) ? 'on' : ''}"></i>`).join('')}</div>
        ${spotLine ? `<div class="spotline"><span class="faint">In this spot</span><span>${esc(spotLine)}</span></div>` : ''}
        <div class="row" style="justify-content:space-between;margin-top:6px;font-size:12px;gap:8px"><span class="faint">${pre ? `In general: <b style="color:var(--ink)">${esc(a.strength)}</b>${lineP ? ` · here the line (the weakest hand worth playing) is top ${lineP}%` : ''}` : `Here: <b style="color:var(--ink)">${esc(a.strength)}</b>`}</span><button class="seatchip" data-seatinfo="${a.pos}" title="See where everyone sits and who acts after you">${esc(seatTxt)}${seatSub ? ` · ${esc(seatSub)}` : ''}</button></div></div>`);
      // math
      if (st >= 3 && (a.toCall > 0 || a.outs) && (a.street !== 'preflop' || a.spot === 'vs-allin')) {
        out.push(`<div class="cc"><h5>The math</h5>
          <div class="kv">${a.est != null ? `<span>Your estimate (${esc(a.estShort)})</span><b>${pct(a.est)}</b>` : ''}<span>Simulated win chance (${md('[[equity|equity]]')})</span><b>${pct(a.eq)}</b>${a.toCall && a.keep != null && a.keep < 1 ? `<span>Counting the bets still to come</span><b>${pct(a.eqUse)}</b>` : ''}
          ${a.toCall ? `<span>How often calling needs to win (${md('[[pot-odds|pot odds]]')})</span><b>${pct(a.required)}</b>` : ''}
          ${a.outs && a.outs.count ? `<span>${md('[[outs|Outs]]')} · chance on the next card</span><b>${a.outs.count} · ${pct(a.outs.next)}</b>` : ''}
          ${st >= 4 && a.spr != null ? `<span>${md('[[spr|SPR]]')}</span><b>${a.spr.toFixed(1)}</b>` : ''}</div>
          <div class="eqbar"><div class="fill" style="width:${Math.round(a.eq * 100)}%"></div>${a.toCall ? `<div class="need" style="left:${Math.round(a.required * 100)}%"><span>need ${pct(a.required)}</span></div>` : ''}</div>
          ${a.math && a.math.length && c.revealed ? `<div class="math">${a.math.map(m => `<div>${md(esc(m))}</div>`).join('')}</div>` : ''}
          ${a.how && a.how.length ? `<details class="howbox"><summary>Where these numbers come from</summary><ul>${a.how.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}</div>`);
      }
      // suggestion
      const why = (a.why || []).filter(w => w.s <= st);
      out.push(`<div class="cc sugg"><h5>Coach suggests</h5><div class="reveal ${c.revealed ? '' : 'hide'}"><div class="inner">
        <div class="head">${esc(a.headline || '')}</div>
        <ul>${why.slice(0, 2).map(w => `<li class="${w.tag ? 'tag-' + w.tag : ''}">${md(w.html)}</li>`).join('')}</ul>${why.length > 2 ? `<details class="morewhy"><summary>${why.length - 2} more reason${why.length === 3 ? '' : 's'}</summary><ul>${why.slice(2).map(w => `<li class="${w.tag ? 'tag-' + w.tag : ''}">${md(w.html)}</li>`).join('')}</ul></details>` : ''}
        ${c.revealed && a.ladder ? U.ladderHTML(Object.assign({ seatsLine: a.spot === 'open' || a.spot === 'vs-limp' }, a.ladder), { open: a.ladder.p != null && a.ladder.thr != null && PK.Coach.close(a.ladder.p, a.ladder.thr) }) : ''}</div>
        ${c.revealed ? '' : '<div class="peek"><button class="btn sm primary" id="peek">' + icon('eye').replace('<svg', '<svg width="15" height="15"') + ' Think first, then peek</button></div>'}</div></div>`);
      const earlier = (G.handDecisions || []).slice().reverse();
      if (!earlier.length && G.prevHand) out.push(prevHandHTML());
      if (earlier.length) out.push(`<details class="prevfb"><summary>Earlier this hand: ${earlier.map(d => `${esc(streetName(d.street))} <span class="grade ${d.grade}">${d.grade}</span>`).join(' · ')} <span class="faint">— tap to reread</span></summary>${earlier.map(d => feedbackHTML(d)).join('')}</details>`);
      if (c.word) {
        const g = U.GL[c.word];
        out.push(`<div class="cc newword"><h5>${icon('sparkle').replace('<svg', '<svg width="14" height="14"')} New word</h5><div class="w">${esc(g.term)}</div><div style="font-size:13.5px;margin-top:4px">${esc(g.short)}</div>${g.example ? `<div class="faint" style="font-size:12.5px;margin-top:6px">${esc(g.example)}</div>` : ''}</div>`);
      }
      return out.join('');
    }
    if (G.lastFeedback) out.push(feedbackHTML(G.lastFeedback));
    else if (G.prevHand && !(G.needNext || (G.g.hand && G.g.hand.done))) out.push(prevHandHTML());
    const h = G.g.hand;
    if (G.needNext || (h && h.done)) out.push(recapHTML());
    else if (!G.lastFeedback) out.push(`<div class="cc"><h5>${U.mascot()} Watching</h5><div class="muted" style="font-size:13.5px">${h && h.players[0] && h.players[0].folded ? 'You folded. Watch who bets and who only calls: it shows who bets only with strong hands and who bets with anything.' : 'Waiting for your turn. Watch what the others do before you act.'}</div></div>`);
    return out.join('');
  }
  const streetName = st => ({ preflop: 'before the flop', flop: 'flop', turn: 'turn', river: 'river' })[st] || st;
  const decisionTitle = st => st === 'preflop' ? 'Your decision before the flop' : `Your ${streetName(st)} decision`;
  const onStreet = st => st === 'preflop' ? 'before the flop' : 'on the ' + st;
  function feedbackHTML(d) {
    const verb = { fold: 'folded', check: 'checked', call: 'called', bet: `bet ${U.fmt(d.amount)}`, raise: `raised to ${U.fmt(d.amount)}`, allin: 'went all in' }[d.action] || d.action;
    const agg = x => x === 'bet' || x === 'raise' || x === 'allin';
    const differs = !(d.action === d.rec || (agg(d.action) && agg(d.rec)));
    const bad = d.grade !== 'great' && d.grade !== 'good';
    const why = d.why || [];
    const held = G.holding && d === G.lastFeedback;
    return `${d.checkHTML || ''}<div class="cc feedback ${d.grade}"><h5>${esc(decisionTitle(d.street))}</h5>
      <div class="row" style="gap:8px"><span class="grade ${d.grade}">${d.grade}</span><b>You ${esc(verb)}</b></div>
      <div style="font-size:13.5px">${md(d.note)}</div>
      ${d.word && U.GL[d.word] ? `<div class="faint" style="font-size:12.5px">New word this turn: <button class="term" data-term="${d.word}">${esc(U.GL[d.word].term)}</button> — ${esc(U.GL[d.word].short)}</div>` : ''}
      ${differs && d.better ? `<div style="font-size:13px" class="muted">Coach's play: <b style="color:var(--ink)">${esc(d.better)}</b></div>` : ''}
      ${why.length ? `<details class="whybox" ${bad ? 'open' : ''}><summary>${differs ? `Why the coach would ${coachVerb(d.rec)}` : 'The coach\'s reasoning'}</summary><ul>${why.map(h => `<li>${md(h)}</li>`).join('')}</ul></details>` : ''}
      ${d.how && d.how.length ? `<details class="howbox"><summary>How the numbers were worked out</summary><ul>${d.how.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
      ${d === G.lastFeedback && G.lastLadder ? U.ladderHTML(Object.assign({ seatsLine: d.spot === 'open' || d.spot === 'vs-limp' }, G.lastLadder)) : ''}
      <details class="howbox"><summary>What the grades mean</summary><ul class="gradekey">
        <li><b>Great</b>: the coach's own play.</li>
        <li><b>Good</b>: gives up less than about 3% of the pot on average, compared with the coach's play.</li>
        <li><b>Inaccuracy</b>: gives up 3–8% of the pot on average. <b>Mistake</b>: 8–18%. <b>Blunder</b>: more than that.</li>
        <li>Before the flop the coach doesn't work out the chips won or lost, so the grade depends on how far your hand was from the line (the weakest hand worth playing from your seat). Close calls are "good"; hands far outside it are mistakes.</li></ul></details>
      ${d.estimate && d.evLoss ? `<div class="faint" style="font-size:11.5px;margin-top:6px">Cost shown in reviews is an estimate (≈${d.evLoss.toFixed(1)} big blinds), because before the flop the coach doesn't work out an exact amount.</div>` : ''}
      ${held ? `<div class="row" style="justify-content:space-between;margin-top:10px;gap:8px"><span class="faint" style="font-size:12.5px">The table is paused so you can read this.</span><button class="btn sm primary" data-ack="1">Continue</button></div>` : ''}</div>`;
  }
  function prevHandHTML() {
    const ph = G.prevHand; if (!ph) return '';
    return `<details class="prevfb"><summary>Last hand${ph.no ? ` (hand ${ph.no})` : ''}: ${ph.decs.map(d => `${esc(streetName(d.street))} <span class="grade ${d.grade}">${d.grade}</span>`).join(' · ')} <span class="faint">— tap to reread</span></summary>${ph.decs.map(d => feedbackHTML(d)).join('')}</details>`;
  }
  // the trap every new player falls into: judging a decision by whether that one hand won
  function resultLesson(net, decs) {
    if (!decs.length) return '';
    const bad = decs.filter(d => d.grade === 'mistake' || d.grade === 'blunder');
    const sound = decs.every(d => d.grade === 'great' || d.grade === 'good');
    const msg = net < 0 && sound ? 'You lost chips, but every decision was sound. One hand is mostly luck; good decisions win over many hands.'
      : net > 0 && bad.length ? `You won, but your ${bad[0].action} ${onStreet(bad[0].street)} was a ${bad[0].grade}: over many hands that play loses chips. This time luck covered it.`
      : '';
    return msg ? `<div class="muted" style="font-size:12.5px;margin-top:8px">${msg}</div>` : '';
  }
  function recapHTML() {
    const last = G.g.history[G.g.history.length - 1];
    if (!last) return '';
    const net = last.result.net[0] || 0;
    const decs = G.handDecisions;
    const th = !G.session.hideTypes ? (G.session.thoughts[last.id] || []).filter(t => t.text) : [];
    return `<div class="cc"><h5>Hand ${last.id} recap</h5>
      <div class="big" style="color:${net > 0 ? 'var(--great)' : net < 0 ? 'var(--ink)' : 'var(--ink-2)'}">${net > 0 ? '+' : ''}${U.fmt(net)} <span style="font-size:15px" class="muted">chips</span></div>
      <div class="muted" style="font-size:13px;margin-bottom:8px">${handLine(last)}</div>
      ${decs.length ? decs.map(d => `<div class="row" style="gap:8px;font-size:13px;padding:3px 0"><span class="grade ${d.grade}" style="font-size:10.5px;padding:2px 8px">${d.grade}</span><span class="faint">${esc(streetName(d.street).replace(/^./, c => c.toUpperCase()))}</span><span>you: ${esc(d.action)}${d.grade !== 'great' && d.grade !== 'good' ? ` · coach: ${esc(lowerFirst(d.better || ''))}` : ''}</span></div>`).join('') : '<div class="faint" style="font-size:13px">You didn\'t have to make a decision this hand.</div>'}
      ${resultLesson(net, decs)}
      ${th.length ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:13px;font-weight:600">What the others were thinking</summary>${th.slice(-4).map(t => `<div style="font-size:12.5px;margin-top:6px"><b>${esc(nameOf(t.seat))}</b> <span class="faint">(${t.st})</span>: ${esc(t.text)}</div>`).join('')}</details>` : ''}
    </div>`;
  }
  function wireSide(body) {
    body.querySelectorAll('[data-ans]').forEach(b => b.onclick = () => answerCheck(+b.dataset.ans));
    const pk = $('#peek', body); if (pk) pk.onclick = () => { G.cur.revealed = true; G.cur.peekClicked = true; renderSide(); };
    body.querySelectorAll('[data-ask]').forEach(b => b.onclick = () => askQuick(b.dataset.ask));
    const co = $('#coachOnBtn', body); if (co) co.onclick = () => { S.set('coachOn', true); const sw = $('#tb-coach'); if (sw) sw.classList.add('on'); $('.play').classList.remove('nocoach'); renderSide(); renderDock(); };
    body.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => { P.data.seenTips[b.dataset.dismiss] = 1; P.save(); renderSide(); });
    body.querySelectorAll('[data-read]').forEach(s => s.onchange = () => setRead(+s.dataset.read, s.value));
    body.querySelectorAll('[data-ack]').forEach(b => b.onclick = () => G.waitAck && G.waitAck());
    body.querySelectorAll('[data-seatinfo]').forEach(b => b.onclick = () => U.seatModal(b.dataset.seatinfo, G.g.hand ? G.g.hand.order.length : G.g.players.length));
  }
  function answerCheck(i) {
    const c = G.cur; if (!c || !c.check) return;
    c.checkDone = true;
    if (i < 0) { renderSide(); return; }
    const ok = i === c.check.answer;
    P.recordCheck(c.check.type, ok);
    G.session.checks[ok ? 'r' : 'w']++;
    U.sound(ok ? 'right' : 'wrong');
    c.checkResult = `<div class="cc" style="border-left:4px solid ${ok ? 'var(--great)' : 'var(--blunder)'}"><h5>${ok ? 'Correct' : 'Not quite'}</h5><div style="font-size:13.5px">${ok ? '' : `Answer: <b>${md(c.check.options[c.check.answer])}</b>. `}${md(c.check.explain)}</div></div>`;
    renderSide();
  }

  // ---------- reads ----------
  function setRead(seat, arch) {
    if (arch) { G.session.reads[seat] = arch; G.session.readAt[seat] = G.g.handNo; } else { delete G.session.reads[seat]; }
    renderSeat(seat);
    saveGame();
  }
  function readMenu(seat, anchor) {
    if (!G.session.hideTypes) { const A = ARCH[G.g.players[seat].persona.archetype]; U.toast(`<b>${esc(A.label)}</b> — ${esc(A.short)}`); return; }
    U.closePop();
    const obs = PK.Stats.observedBySeat(G.g)[seat];
    const pop = U.el(`<div class="pop" style="max-width:320px"><div class="t">${esc(G.g.players[seat].name)}</div>
      <div class="muted" style="font-size:12.5px;margin-bottom:8px">${plainRates(obs)}</div>
      <div style="display:grid;gap:4px">${Object.values(ARCH).map(x => `<button class="btn sm ghost" style="justify-content:flex-start;text-align:left;height:auto;padding:6px 8px" data-r="${x.id}"><span><b>${x.label}</b> <span class="faint" style="font-weight:500">· ${esc(x.plain || x.style)}</span></span></button>`).join('')}
      <button class="btn sm ghost" style="justify-content:flex-start" data-r="">Not sure yet</button></div></div>`);
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(12, Math.min(window.innerWidth - 332, r.left + r.width / 2 - 160)) + 'px';
    pop.style.top = Math.max(12, Math.min(window.innerHeight - pop.offsetHeight - 12, r.bottom + 6)) + 'px';
    const close = e => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('mousedown', close); } };
    setTimeout(() => document.addEventListener('mousedown', close), 0);
    pop.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { setRead(seat, b.dataset.r); pop.remove(); document.removeEventListener('mousedown', close); if (G.tab === 'table') renderSide(); });
  }

  // ---------- ask the coach ----------
  function renderAsk() {
    const box = G.dom.ask;
    const m = PK.LLM.mode();
    box.innerHTML = `<div class="askchips"><button data-q="Why this play?">Why this play?</button><button data-q="What do the numbers mean?">What do the numbers mean?</button><button data-q="Why was my last decision graded that way?">Why that grade?</button></div>
      <div class="row" style="gap:8px;flex-wrap:nowrap"><input type="text" id="askq" placeholder="${m ? 'Ask the coach anything…' : 'Ask “why”, or look up a word…'}" style="min-height:38px;font-size:14px"><button class="btn sm primary" id="askb">Ask</button></div><div class="ans" id="askans" hidden></div>`;
    const q = $('#askq', box), b = $('#askb', box), ans = $('#askans', box);
    const go = async () => {
      const text = q.value.trim(); if (!text) return;
      ans.hidden = false; G.lastAskQ = text;
      if (!PK.LLM.mode() || G.askLocal) { ans.innerHTML = offlineAnswer(text); return; }
      // write into our own element, so the answer keeps streaming even if it gets folded up when your next turn starts
      ans.innerHTML = ''; const out = document.createElement('div'); ans.appendChild(out); out.textContent = 'Thinking…';
      try {
        const ctx = contextText();
        const st = CU.STAGES[stage() - 1];
        if (G.askCtrl) G.askCtrl.abort();
        G.askCtrl = new AbortController();
        await PK.LLM.askCoach(text, ctx, st.title, t => { out.textContent = t; }, G.askCtrl.signal);
      } catch (e) { if (e.name !== 'AbortError') out.innerHTML = `${esc(e.message)}<br><br>${offlineAnswer(text)}`; }
    };
    b.onclick = go; q.onkeydown = e => { if (e.key === 'Enter') go(); };
    box.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { q.value = x.dataset.q; G.askLocal = true; go(); G.askLocal = false; });
    G.askGo = t => { q.value = t; go(); };
  }
  function askQuick(t) { if (G.askGo) G.askGo(t); }
  function foldAnswer() {
    const a = $('#askans'); if (!a || a.hidden || !a.firstChild || a.querySelector('.prevq')) return;
    const d = document.createElement('details'); d.className = 'prevfb prevq';
    d.innerHTML = `<summary>Your earlier question: “${esc(G.lastAskQ || '')}” <span class="faint">— tap to reread</span></summary>`;
    const body = document.createElement('div'); while (a.firstChild) body.appendChild(a.firstChild);
    d.appendChild(body); a.appendChild(d);
  }
  const plain = t => String(t || '').replace(/\[\[[^|\]]+\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, (m, id) => id.replace(/-/g, ' ')).replace(/<[^>]+>/g, '');
  function contextText() {
    const g = G.g, h = g.hand;
    const fb = G.lastFeedback;
    const fbText = fb ? `\nThe student's last decision: they ${fb.action}${fb.amount && fb.action !== 'call' ? ' ' + fb.amount : ''} on the ${fb.street} holding ${fb.hole.map(C.pretty).join(' ')}${fb.board.length ? ' on ' + fb.board.map(C.pretty).join(' ') : ''}. Graded "${fb.grade}". Grade note: ${plain(fb.note)}. The coach's play was: ${fb.better}. The coach's reasons: ${(fb.why || []).map(plain).join(' ')}${fb.how && fb.how.length ? ' How the numbers were worked out: ' + fb.how.join(' ') : ''}` : '';
    if (!h || h.done) {
      const last = g.history[g.history.length - 1];
      return (last ? `Between hands. Last hand: ${plain(handLine(last))}.` : 'No hand in progress.') + fbText;
    }
    if (!h.players[0] || h.players[0].folded) {
      const hp = h.players[0];
      return `The student has folded this hand and is watching. ${hp ? `Their cards were ${hp.hole.map(C.pretty).join(' ')}. ` : ''}Board: ${h.board.length ? h.board.map(C.pretty).join(' ') : 'none yet'}. Pot: ${h.players.reduce((t, p) => t + (p ? p.bet : 0), 0) + (h.pot || 0)}.` + fbText;
    }
    let t = PK.LLM.situation(g, 0).text;
    if (G.cur) {
      const a = G.cur.a;
      t += `\nCoach's computed view (simulated against the hands opponents likely hold given their betting): the student wins ${pct(a.eq)} of the time${a.toCall ? `; calling needs ${pct(a.required)} to break even (call ÷ pot after calling)` : ''}. Suggested play: ${a.headline}.`;
      t += `\nThe coach's reasons: ${(a.why || []).map(w => plain(w.html)).join(' ')}`;
      if (a.ladder) t += `\nThe reasoning chain shown to the student: ${a.ladder.steps.map(x => x.q + ' ' + plain(x.a)).join(' ')}`;
    }
    return t + fbText;
  }
  // Without an API key the coach still answers "why" and "what do the numbers mean" from its own stored reasoning.
  function offlineAnswer(text) {
    const q = text.toLowerCase();
    const hits = PK.GLOSSARY.filter(g => q.includes(g.term.toLowerCase()) || q.includes(g.id.replace(/-/g, ' '))).slice(0, 3);
    const words = hits.map(g => `<div style="margin-bottom:8px"><button class="term" data-term="${g.id}">${esc(g.term)}</button> — ${esc(g.short)}</div>`).join('');
    const askNums = /number|%|percent|equity|odds|calculat|mean|math|how (did|do|is|was)|where/.test(q);
    const askGrade = /grade|graded|last|mistake|blunder|inaccura|wrong|did i/.test(q);
    const askWhy = askNums || askGrade || /why|reason|explain|should|what would|how come|play/.test(q);
    const live = G.cur && G.waitHuman ? G.cur.a : null;
    const fb = G.lastFeedback;
    const out = [];
    const list = xs => `<ul class="whylist">${xs.map(x => `<li>${x}</li>`).join('')}</ul>`;
    if (askWhy && live && !askGrade) {
      if (!G.cur.revealed) { G.cur.revealed = true; G.cur.peekClicked = true; setTimeout(renderSide, 0); }
      if (!askNums || /why|play/.test(q)) out.push(`<div class="anshead">Why ${esc(lowerFirst(live.headline))}</div>` + list(reasonsFor(live).map(h => md(h))) + (live.ladder ? U.ladderHTML(Object.assign({ seatsLine: live.spot === 'open' || live.spot === 'vs-limp' }, live.ladder), { open: true }) : ''));
      if (askNums && live.how && live.how.length) out.push(`<div class="anshead">Where the numbers come from</div>` + list(live.how.map(esc)));
      else if (askNums && live.ladder) out.push(U.ladderHTML(Object.assign({ seatsLine: live.spot === 'open' || live.spot === 'vs-limp' }, live.ladder), { open: true }));
      else if (askNums) out.push(`<div class="faint">No numbers to explain yet for this decision.</div>`);
    } else if (askWhy && fb) {
      out.push(`<div class="anshead">${esc(decisionTitle(fb.street))}: ${esc(fb.grade)}</div><div style="margin-bottom:6px">${md(fb.note)}</div>`);
      if (fb.why && fb.why.length) out.push(`<div class="anshead">The coach's reasoning (${esc(lowerFirst(fb.better || ''))})</div>` + list(fb.why.map(h => md(h))));
      if ((askNums || askGrade) && fb.how && fb.how.length) out.push(`<div class="anshead">How the numbers were worked out</div>` + list(fb.how.map(esc)));
    } else if (askWhy) out.push('<span class="muted">Ask again when it\'s your turn (or after a decision) and I\'ll explain that decision.</span>');
    if (words) out.push(words);
    if (!out.length) out.push('<span class="muted">I can explain your current decision (“why?”), the numbers (“what do the numbers mean?”) or any poker word. For free-form questions, add an API key in Settings.</span>');
    return out.join('');
  }


  // ---------- hand end bookkeeping ----------
  // the players you shared a pot with: you put chips in by choice (or played past the flop), and so did they
  function involvedSeats(rec) {
    const humanIn = rec.actions.some(a => a.s === 0 && ['call', 'bet', 'raise'].includes(a.ty)) || rec.actions.some(a => a.s === 0 && a.st !== 'preflop');
    if (!humanIn) return [];
    return [...new Set(rec.actions.filter(a => a.s !== 0 && ['call', 'bet', 'raise'].includes(a.ty)).map(a => a.s))].filter(s => G.g.players[s].persona);
  }
  function involvedArchs(rec) { return involvedSeats(rec).map(s => G.g.players[s].persona.archetype); }
  function handEnded(rec) {
    const g = G.g, s = G.session;
    const hs = PK.Stats.recordHand(g, rec);
    const inv = involvedArchs(rec);
    if (hs[0]) P.recordHand(rec, 0, hs, inv, G.handDecisions);
    const net = rec.result.net[0] || 0;
    s.hands++;
    s.stack.push(g.players[0].stack);
    s.minStack = Math.min(s.minStack, g.players[0].stack);
    const potTotal = rec.result.pots.reduce((t, p) => t + p.amount, 0);
    if (rec.result.pots.some(p => p.winners.includes(0))) s.biggestPot = Math.max(s.biggestPot, potTotal);
    const share = inv.length ? net / rec.bb / inv.length : 0;
    for (const a of inv) { const v = s.vsArch[a] = s.vsArch[a] || { hands: 0, netBB: 0 }; v.hands++; v.netBB += share; }
    // the same pots and the same split as the totals by player type above, so the two always agree
    s.vsSeat = s.vsSeat || {};
    for (const st of involvedSeats(rec)) { const v = s.vsSeat[st] = s.vsSeat[st] || { hands: 0, netBB: 0 }; v.hands++; v.netBB += share; }
    const talk = PK.Bots.afterHand(g, rec);
    talk.forEach((t, i) => setTimeout(() => { if (!G) return; bubble(t.seat, t.text); log(`<span class="faint">${esc(nameOf(t.seat))}: “${esc(t.text)}”</span>`); }, 400 + i * 900));
    if (g.cfg.mode === 'tournament' && g.players[0].stack <= 0) {
      // players who went out in this same hand share the place below everyone left, so count them as finishing ahead
      // only if they started the hand with more chips (the usual tournament rule)
      const left = g.players.filter(p => p.status === 'in' && p.stack > 0).length;
      const start = seat => { const q = (rec.players || []).find(x => x.seat === seat); return q ? q.stack0 : null; };
      const myStart = start(0);
      const sameHand = myStart == null ? [] : g.players.filter(p => p.seat !== 0 && p.stack <= 0 && start(p.seat) != null && start(p.seat) > myStart);
      s.place = left + 1 + sameHand.length;
    }
    G.needNext = true;
    saveGame();
    U.renderSidebar();
  }

  async function bustPrompt() {
    const decs = G.session.decisions, acc = decs.length ? decs.reduce((t, d) => t + (P.W[d.grade] || 0), 0) / decs.length : 1;
    const why = acc >= 0.8 ? 'Your decisions were mostly good. Good decisions still lose some hands, and over a few hands luck can go either way.' : 'Some of those chips went on costly decisions; the review shows which ones. Luck played a part too: over a few hands it can go either way.';
    const v = await U.modal(`<h2>Out of chips</h2><p class="muted">${why} Buy back in for ${U.fmt(G.session.startStack)} chips and keep practicing, or end the session and see your review.</p>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" data-close="end">End & review</button><button class="btn primary" data-close="rebuy">Buy back in</button></div>`, { locked: true });
    if (v === 'rebuy') { G.g.players[0].stack = G.session.startStack; G.session.buyins += G.session.startStack; G.session.rebuys++; renderAll(); saveGame(); return true; }
    endSession();
    return false;
  }
  async function gameOver() {
    const g = G.g, s = G.session;
    if (g.cfg.mode === 'tournament') {
      const won = g.players[0].status === 'in' && g.players[0].stack > 0;
      if (won) s.place = 1;
      await U.modal(`<h2>${won ? 'You won the tournament' : `You finished ${ordinal(s.place || g.players.length)}`}</h2><p class="muted">${won ? 'You were the last player with chips.' : 'In a tournament your place depends on how long you last before running out of chips. Your review shows which decisions mattered most.'}</p>
        <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn primary" data-close="ok">See my review</button></div>`, { confetti: won, locked: true });
    }
    endSession();
  }
  const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

  async function endPrompt() {
    if (!G) return;
    const ok = await U.confirmBox('End this session?', G.session.hands ? `You've played ${G.session.hands} hand${G.session.hands === 1 ? '' : 's'}. You'll get a full review: your decisions, who your opponents were, and what to work on.` : 'You haven\'t finished a hand yet.', 'End & review', 'Keep playing');
    if (ok) endSession();
  }
  function endSession() {
    if (!G) return;
    G.ended = true;
    if (G.waitHuman) { const f = G.waitHuman; G.waitHuman = null; f('paused'); }
    if (G.cancelNext) G.cancelNext();
    const summary = PK.Review.build(G);
    clearSaved();
    G = null;
    if (summary) { PK.Review.store(summary); U.go('review'); }
    else U.go('play');
    U.renderSidebar();
  }

  // ---------- route ----------
  U.route('play', view => {
    if (!G) { const sv = savedGame(); return PK.Setup.render(view, sv); }
    return mount(view);
  });

  PK.Play = { start, resume, live: () => !!G, savedGame, clearSaved, game: () => G, endSession };
})();
