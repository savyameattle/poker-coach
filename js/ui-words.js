/* Words (spaced-repetition review + glossary) and Drills. */
(function () {
  const PK = window.PK;
  const U = PK.UI, C = PK.Cards, P = PK.Progress, CU = PK.Curriculum;
  const { $, $$, esc, md, icon, pct } = U;
  const GLOS = PK.GLOSSARY || [];
  const shuffle = a => C.shuffle(a.slice());
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CATS = ['basics', 'actions', 'positions', 'hands', 'math', 'strategy', 'players'];

  // ---------- words ----------
  U.route('words', (view, arg) => {
    const tab = arg === 'glossary' ? 'glossary' : 'review';
    view.innerHTML = `<div class="page"><h1>Words</h1><p class="lede">Every word you meet at the table or in a lesson lands here. Short reviews, spaced out over days, make them stick.</p>
      <div class="seg" style="margin-bottom:22px"><button data-t="review" class="${tab === 'review' ? 'on' : ''}">Review</button><button data-t="glossary" class="${tab === 'glossary' ? 'on' : ''}">Glossary</button></div><div id="wbody"></div></div>`;
    $$('[data-t]', view).forEach(b => b.onclick = () => U.go(b.dataset.t === 'glossary' ? 'words/glossary' : 'words'));
    const body = $('#wbody', view);
    if (tab === 'glossary') glossary(body); else reviewHome(body);
  });

  function boxDots(box) { return `<span class="row" style="gap:3px" title="Memory strength ${box}/6">${[1, 2, 3, 4, 5, 6].map(i => `<i class="dot" style="width:6px;height:6px;background:${i <= box ? 'var(--accent)' : 'var(--line-2)'}"></i>`).join('')}</span>`; }
  function when(ts) {
    const d = ts - Date.now(); if (d <= 0) return 'now';
    const m = Math.round(d / 60000); if (m < 60) return `in ${m} min`;
    const h = Math.round(m / 60); if (h < 36) return `in ${h} h`;
    return `in ${Math.round(h / 24)} days`;
  }
  function reviewHome(body) {
    const T = P.data.terms, ws = P.wordStats(), due = P.dueTerms(20);
    const ids = Object.keys(T).filter(id => U.GL[id]).sort((a, b) => T[a].due - T[b].due);
    if (!ids.length) { body.innerHTML = `<div class="empty">${U.mascot('', 'happy').replace('<svg class=""', '<svg')}<h2 class="serif">No words yet</h2><p>Play a few hands with the coach on, or read a lesson. New words show up as you go.</p><button class="btn primary" data-go="play">Go to the table</button></div>`; $$('[data-go]', body).forEach(b => b.onclick = () => U.go(b.dataset.go)); return; }
    const nextDue = ids.length ? T[ids[0]].due : null;
    body.innerHTML = `<div class="stats4" style="margin-bottom:18px"><div class="stat"><div class="v">${ws.learned}</div><div class="l">words learned</div></div><div class="stat"><div class="v">${ws.mastered}</div><div class="l">mastered</div></div><div class="stat"><div class="v">${ws.due}</div><div class="l">due now</div></div></div>
      <div class="panel" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:22px">${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:46px;height:46px;flex:none"')}
        <div style="flex:1;min-width:220px"><b>${due.length ? (ws.due > due.length ? `${ws.due} words due. This round: ${due.length}` : `${due.length} word${due.length === 1 ? '' : 's'} ready`) : 'All caught up'}</b><div class="muted" style="font-size:14px">${due.length ? `About ${Math.max(1, Math.round(due.length * 0.25))} minute${Math.max(1, Math.round(due.length * 0.25)) === 1 ? '' : 's'}.` : `Next word is due ${when(nextDue)}.`}</div></div>
        ${due.length ? '<button class="btn primary" id="start">Start review</button>' : '<button class="btn" id="practice">Practice anyway</button>'}</div>
      <h3>Your words</h3><div class="panel" style="padding:6px 16px">${ids.map(id => `<div class="row" style="justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)"><button class="term" data-term="${id}" style="font-weight:600">${esc(U.GL[id].term)}</button><span class="row" style="gap:12px"><span class="faint" style="font-size:12.5px">${T[id].box >= 6 ? 'mastered' : 'due ' + when(T[id].due)}</span>${boxDots(T[id].box)}</span></div>`).join('')}</div>`;
    const st = $('#start', body); if (st) st.onclick = () => runReview(body, due, true);
    const pr = $('#practice', body); if (pr) pr.onclick = () => runReview(body, shuffle(ids).slice(0, 10), false);
  }
  function makeQ(id) {
    const g = U.GL[id];
    // wrong answers come from words you've already met, so a question never hinges on a word you've never seen
    const met = GLOS.filter(x => x.id !== id && P.termKnown(x.id));
    const staged = GLOS.filter(x => x.id !== id && (CU.TERM_STAGE[x.id] || 9) <= P.stage());
    const same = met.filter(x => x.cat === g.cat);
    const pool = same.length >= 3 ? same : met.length >= 3 ? met : staged.length >= 3 ? staged : GLOS.filter(x => x.id !== id);
    const others = shuffle(pool).slice(0, 3);
    const mode = Math.random() < 0.5 ? 'def' : 'term';
    const opts = shuffle([g].concat(others));
    return { id, g, mode, opts, answer: opts.indexOf(g) };
  }
  function runReview(body, ids, counts) {
    const queue = ids.slice(); let i = 0, right = 0, xp0 = P.data.xp;
    const next = () => {
      if (i >= queue.length) return done();
      const q = makeQ(queue[i]);
      body.innerHTML = `<div class="flash"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="faint num" style="font-size:13px">${i + 1} / ${queue.length}</span><button class="btn ghost sm" id="quit">End</button></div>
        <div class="progressbar"><i style="width:${i / queue.length * 100}%"></i></div>
        <div class="faint" style="font-size:12.5px;font-weight:650;margin-top:22px">${q.mode === 'def' ? 'WHAT DOES THIS MEAN?' : 'WHICH WORD IS THIS?'}</div>
        <div class="q">${q.mode === 'def' ? esc(q.g.term) : esc(q.g.short)}</div>
        <div class="opts">${q.opts.map((o, j) => `<button data-j="${j}">${esc(q.mode === 'def' ? o.short : o.term)}</button>`).join('')}</div><div id="after"></div></div>`;
      $('#quit', body).onclick = () => done();
      $$('[data-j]', body).forEach(b => b.onclick = () => {
        if (body.dataset.lock === '1') return; body.dataset.lock = '1';
        const j = +b.dataset.j, ok = j === q.answer;
        $$('[data-j]', body).forEach(x => { const k = +x.dataset.j; if (k === q.answer) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
        if (counts) P.review(q.id, ok); else if (ok) P.addXP(1, 'Practice');
        if (ok) right++;
        U.sound(ok ? 'right' : 'wrong');
        $('#after', body).innerHTML = `<div class="panel soft" style="margin-top:14px"><b>${esc(q.g.term)}</b>: ${esc(q.g.short)}${q.g.example ? `<div class="muted" style="font-size:13.5px;margin-top:6px">${esc(q.g.example)}</div>` : ''}</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" id="nx">Next ${icon('arrow').replace('<svg', '<svg width="15" height="15"')}</button></div>`;
        const go = () => { body.dataset.lock = '0'; i++; next(); };
        $('#nx', body).onclick = go; $('#nx', body).focus();
      });
    };
    const done = () => {
      const gained = P.data.xp - xp0;
      body.innerHTML = `<div class="flash" style="text-align:center">${U.mascot('', right >= i * 0.7 ? 'happy' : 'hmm').replace('<svg class=""', '<svg style="width:80px;height:80px"')}<div class="q" style="margin-bottom:6px">${right} of ${i} right</div>
        <p class="muted">${counts ? 'Words you missed come back in a few minutes; the ones you knew come back later.' : 'Practice rounds don\'t change your review schedule.'}</p>
        <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" id="back">Back to words</button><button class="btn primary" data-go="play">Go play</button></div></div>`;
      $('#back', body).onclick = () => reviewHome(body);
      $$('[data-go]', body).forEach(b => b.onclick = () => U.go(b.dataset.go));
      U.renderSidebar();
    };
    next();
  }
  function glossary(body) {
    let q = '', cat = 'all';
    body.innerHTML = `<div class="row" style="margin-bottom:14px"><input type="text" id="gq" placeholder="Search ${GLOS.length} words…" style="max-width:360px"></div>
      <div class="seg" id="gc" style="margin-bottom:18px"><button data-c="all" class="on">All</button>${CATS.map(c => `<button data-c="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('')}</div><div id="gl" class="grid2"></div>`;
    const draw = () => {
      const qq = q.toLowerCase();
      const list = GLOS.filter(g => (cat === 'all' || g.cat === cat) && (!qq || g.term.toLowerCase().includes(qq) || g.short.toLowerCase().includes(qq)));
      $('#gl', body).innerHTML = list.length ? list.map(g => `<div class="panel" style="padding:14px 16px"><div class="row" style="justify-content:space-between"><button class="term serif" data-term="${g.id}" style="font-size:22px;border:0">${esc(g.term)}</button>${P.termKnown(g.id) ? `<span class="chip-tag" style="color:var(--accent)">${icon('check').replace('<svg', '<svg width="12" height="12"')} learned</span>` : ''}</div><div class="muted" style="font-size:14px;margin-top:2px">${esc(g.short)}</div></div>`).join('') : '<div class="faint">No words match.</div>';
    };
    $('#gq', body).oninput = e => { q = e.target.value; draw(); };
    $$('#gc button', body).forEach(b => b.onclick = () => { cat = b.dataset.c; $$('#gc button', body).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  }

  // ---------- drills ----------
  // A drill opens once you've read the lessons it practices: nothing is drilled before it's been taught.
  const DRILLS = [
    { id: 'name', title: 'Name that hand', desc: 'Your two cards plus the board: what\'s the best five-card hand you can make?', needs: ['hand-rankings'], gen: genName,
      how: ['You see your two private cards and the shared cards in the middle (the board).',
        'Pick the best five-card hand you can make from all seven cards. You can use both of your cards, one of them, or none.',
        'After you answer, the five cards that make the hand are shown, so you can check how it was built.'] },
    { id: 'winner', title: 'Which hand wins?', desc: 'Same shared cards, two players. Who wins the pot when both show their cards?', needs: ['hand-rankings'], gen: genWinner,
      how: ['Two players are still in at the end. Both use the same five shared cards plus their own two.',
        'Work out each player\'s best five-card hand, then pick the winner, or a split pot if the hands are exactly equal.',
        'A higher kind of hand always wins. If both have the same kind, compare the cards in order, from the most important down.'] },
    { id: 'preflop', title: 'Raise or fold?', desc: 'Everyone before you folded. Is your hand good enough to play from your seat, and if so, how?', needs: ['position', 'starting-hands'], gen: genPreflop,
      how: ['Six players at the table. Everyone who acted before you folded, so you\'re the first to put chips in by choice (the blinds were forced).',
        'Each seat has a line: a share of the best starting hands, like the top 21% (about 1 hand in 5). Raise with hands inside that share and fold the rest. The more players still to act after you, the smaller the share. Each of them looks at their cards and can raise you back, and each has about a 1 in 10 chance of a very strong hand, so the more of them there are, the likelier one has it.',
        'Hands near the line are close calls: raise and fold both count, because either one wins or loses very little. Just calling never counts: it gives up the chance that everyone folds.',
        'After each answer you can open "Follow the logic" to see the whole reasoning, step by step, with the seat map and the line.'] },
    { id: 'outs', title: 'Count the outs', desc: 'Your hand needs one more good card. How many of the unseen cards would give you a hand that probably wins?', needs: ['outs-and-draws'], gen: genOuts,
      how: ['You have two cards, and three shared cards are on the board (the flop). You don\'t have a strong hand yet.',
        'Count the unseen cards that would give you a hand that probably wins: cards that finish your flush or straight. If you already have a pair, also count cards that give you two pair or three of a kind.',
        'Don\'t count cards that help everyone equally (like a card that pairs the board), and don\'t count the same card twice.',
        'The answer shows each out, and turns the count into a chance with the rule of 2 and 4.'] },
    { id: 'potodds', title: 'Is the call worth it?', desc: 'Someone bets. How often must you win for calling to break even?', needs: ['pot-odds'], gen: genPotOdds,
      how: ['The pot holds some chips and an opponent bets. You decide whether calling is worth what it costs.',
        'Work out the share of the final pot that your call pays for: your call ÷ (the pot + their bet + your call).',
        'That share is how often you must win just to break even. Win more often than that and calling makes money over time.'] }
  ];
  const lessonTitle = id => { const l = (PK.LESSONS || []).find(x => x.id === id); return l ? l.title : id; };
  const drillOpen = d => !!d && (d.needs || []).every(id => P.lessonRead(id));
  const drillNeeds = d => (d.needs || []).filter(id => !P.lessonRead(id));
  const deal = n => C.shuffle(C.fullDeck()).slice(0, n);
  const row = (h, b) => `<div class="cardrow" style="justify-content:center">${h.map(c => U.cardHTML(c, 'lg')).join('')}${h.length && b.length ? '<span class="plus">+</span>' : ''}${b.map(c => U.cardHTML(c)).join('')}</div>`;
  const termOk = id => U.GL[id] && (CU.TERM_STAGE[id] || 9) <= Math.max(P.stage(), 1);
  function opts4(correct, pool) { const o = shuffle([correct].concat(shuffle([...new Set(pool)].filter(x => x !== correct)).slice(0, 3))); return { options: o, answer: o.indexOf(correct) }; }
  function genName() {
    const want = pick([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7]);
    let cards, info;
    for (let t = 0; t < 400; t++) { cards = deal(7); info = C.classify(cards.slice(0, 2), cards.slice(2)); if (info.cat === want) break; }
    const N = PK.CAT_NAME, cat = info.cat;
    const hole = cards.slice(0, 2), board = cards.slice(2), five = C.best5(cards);
    const used = hole.filter(c => five.includes(c)).length;
    const boardCat = C.catOf(C.evaluate(board));
    // a hand that lives entirely on the board still counts, but everyone shares it
    const shared = boardCat === cat;
    const detail = info.detail && !/really have/.test(info.detail) ? info.detail : '';
    const extra = (info.terms || []).filter(t => t !== PK.CAT_TERM[cat] && termOk(t)).map(t => `[[${t}|${U.GL[t].term}]]`);
    const explain = `<b>${N[cat]}</b>${detail ? `: ${esc(detail.charAt(0).toLowerCase() + detail.slice(1))}` : ''}. Best five: ${U.minis(five)}. ${used === 2 ? 'Both of your cards play' : used === 1 ? 'One of your cards plays' : 'None of your cards play: the board alone is your best hand'}.`
      + (shared ? ` The ${N[cat].toLowerCase()} is on the board, so it counts as your hand, but every player still in has it too. Against them, the highest extra cards decide.` : '')
      + (extra.length ? ` Words for it: ${extra.join(', ')}.` : '');
    return Object.assign({ prompt: 'What is your best five-card hand?', html: row(hole, board), explain, term: PK.CAT_TERM[cat] },
      opts4(N[cat], [N[Math.max(0, cat - 1)], N[Math.min(8, cat + 1)], N[Math.max(0, cat - 2)], N[Math.min(8, cat + 2)], N[0], N[1], N[2]]));
  }
  function genWinner() {
    let best = null;
    for (let t = 0; t < 60; t++) {
      const c = deal(9), a = c.slice(0, 2), b = c.slice(2, 4), bd = c.slice(4);
      const ea = C.evaluate(a.concat(bd)), eb = C.evaluate(b.concat(bd));
      const close = Math.abs(C.catOf(ea) - C.catOf(eb)) <= 1;
      best = { a, b, bd, ea, eb }; if (close && C.catOf(ea) >= 1 && C.catOf(eb) >= 1) break;
    }
    const { a, b, bd, ea, eb } = best;
    const ans = ea > eb ? 0 : eb > ea ? 1 : 2;
    // explain it: each player's best five, in order of importance, and the card that decides
    const RN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'];
    const ordered = five => {
      const cnt = {}; five.forEach(c => cnt[c >> 2] = (cnt[c >> 2] || 0) + 1);
      let o = five.slice().sort((x, y) => (cnt[y >> 2] - cnt[x >> 2]) || ((y >> 2) - (x >> 2)));
      const rs = o.map(c => c >> 2);
      if ((C.catOf(C.evaluate(five)) === 4 || C.catOf(C.evaluate(five)) === 8) && rs[0] === 12 && rs[1] === 3) o = o.slice(1).concat(o[0]); // A-2-3-4-5: the ace plays low
      return o;
    };
    const fa = ordered(C.best5(a.concat(bd))), fb = ordered(C.best5(b.concat(bd)));
    const ca = C.catOf(ea), cb = C.catOf(eb);
    const CP = ['high card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
    let why;
    if (ans === 2) why = `Both make the same five-card hand (often because the best five are mostly on the board), so the pot is split.`;
    else if (ca !== cb) why = `${ans === 0 ? 'A' : 'B'} wins: ${CP[Math.max(ca, cb)]} beats ${CP[Math.min(ca, cb)]}. A higher kind of hand always wins, whatever the cards in it.`;
    else {
      let i = 0; while (i < 5 && (fa[i] >> 2) === (fb[i] >> 2)) i++;
      const groupLen = { 1: 2, 2: 4, 3: 3, 6: 5, 7: 4 }[ca] || 5;
      if (ca === 0) why = `Neither has a pair, so compare the highest cards first, then the next highest, and so on. The first card that differs decides: <b>${RN[fa[i] >> 2]}</b> vs <b>${RN[fb[i] >> 2]}</b>, so ${ans === 0 ? 'A' : 'B'} wins.`;
      else why = `Both have ${CP[ca]}. Line up each best five from most to least important (the ${ca === 4 || ca === 8 ? 'top card of the straight' : ca === 5 ? 'highest flush card' : 'cards that make the hand'} first). The first card that differs decides: <b>${RN[fa[i] >> 2]}</b> vs <b>${RN[fb[i] >> 2]}</b>, so ${ans === 0 ? 'A' : 'B'} wins${i >= groupLen && ca !== 4 && ca !== 5 && ca !== 8 ? ' on the [[kicker|kicker]] (the best extra card, when the main part of the hand is the same)' : ''}.`;
    }
    return { prompt: 'Both players show their cards. Which hand wins?', html: `<div class="cardrow" style="justify-content:center">${bd.map(c => U.cardHTML(c)).join('')}</div>
      <div class="row" style="justify-content:center;gap:40px;margin-top:10px"><div style="text-align:center"><div class="faint" style="font-size:12px;font-weight:700">HAND A</div><div class="cardrow" style="justify-content:center;margin:4px 0">${a.map(c => U.cardHTML(c, 'sm')).join('')}</div></div><div style="text-align:center"><div class="faint" style="font-size:12px;font-weight:700">HAND B</div><div class="cardrow" style="justify-content:center;margin:4px 0">${b.map(c => U.cardHTML(c, 'sm')).join('')}</div></div></div>`,
      options: ['Hand A', 'Hand B', 'Split pot'], answer: ans, explain: `<div class="bestfive"><span>A · ${esc(C.describe(ea))}</span>${U.minis(fa)}</div><div class="bestfive"><span>B · ${esc(C.describe(eb))}</span>${U.minis(fb)}</div>${why}`, term: 'kicker' };
  }
  function genPreflop() {
    const Pos = PK.Pos, n = 6;
    const pos = pick(['UTG', 'HJ', 'CO', 'BTN', 'SB']);
    const rfi = PK.Reads.rfiPct(pos, n);
    let c, p;
    const near = Math.random() < 0.6;
    for (let t = 0; t < 200; t++) { c = deal(2); p = PK.Equity.percentileOf(c[0], c[1]); if (!near || Math.abs(p - rfi) < 0.12) break; }
    const cls = C.handClass(c[0], c[1]), name = C.className(cls);
    const k = Pos.behind(pos, n), ok = p <= rfi, isClose = PK.Coach.close(p, rfi);
    const pN = Math.max(1, Math.round(p * 100)), tN = Math.round(rfi * 100);
    const after = pos === 'SB' ? ' (only the big blind), but you\'ll act first on every round after the flop' : pos === 'BTN' ? ' (the two blinds), and you\'ll act last on every round after the flop' : '';
    const verdict = isClose
      ? `<b>Close call: raise and fold both count.</b> ${esc(name)} is top ${pN}%, ${PK.Coach.lineWord(p, rfi)} the top ${tN}% line. Hands this near the line win or lose very little either way; strong players differ on them.`
      : `${esc(name)} is top ${pN}%: ${ok ? `inside the top ${tN}% line: <b>raise</b>` : `outside the top ${tN}% line: <b>fold</b>`}. ${ok ? 'Raise rather than just call: if everyone folds, you win the chips already in the pot at once; if someone calls, you usually hold the better hand.' : pos === 'BTN' || pos === 'SB' ? `Even with only ${pos === 'BTN' ? 'the two blinds' : 'the big blind'} still to act, a hand this weak loses more when they call or raise than it wins when they fold.` : `Each of the ${k} players still to act has about a 1 in 10 chance of a very strong hand (the top 10%), so about ${Math.round((1 - Math.pow(0.9, k)) * 100)} times in 100 at least one of them has one. A hand this far down the list rarely beats it, and it often loses even when nobody does.`}`;
    const ladder = PK.Coach.openLadder({ p, thr: rfi, clsName: name, cls, pos, n, stage: Math.max(2, P.stage()) });
    const trap = ok ? '' : (PK.Coach.trapNotes(cls, p, { type: 'fold' }, { pos, spot: 'open', raises: 0 })[0] || '');
    return { prompt: `Six players. Everyone before you folded. You're ${Pos.at(pos)}, with <b>${k} player${k === 1 ? '' : 's'}</b> still to act after you${after}. What's the play?`,
      html: `${row(c, [])}<details class="logic" style="margin-top:12px"><summary>Where you're sitting</summary>${U.seatMap(n, pos)}</details>`,
      hint: `From ${Pos.the(pos, false)} the coach raises first with about the <b>top ${tN}%</b> of hands. Is ${esc(name)} one of the best ${tN} in every 100? Pairs, an ace with a big second card, and two high cards of the same suit rank highest.`,
      options: ['Raise', 'Call', 'Fold'], answer: ok ? 0 : 2, accept: isClose ? [0, 2] : null,
      why: j => j === 1 ? 'Just calling is the one play that\'s never right here: a raise can make everyone fold and win the chips already in the pot, and a call can\'t.' : '',
      explain: verdict + (trap ? `<div style="margin-top:8px">${trap}</div>` : ''), after: L => U.ladderHTML(Object.assign({ seatsLine: true }, ladder), { open: !L.ok || isClose }), term: 'open-raise' };
  }
  function genOuts() {
    let h, b, o, info;
    for (let t = 0; t < 600; t++) { const c = deal(5); h = c.slice(0, 2); b = c.slice(2); info = C.classify(h, b); if (info.made >= 1 && info.made < 2 && Math.random() < 0.7) continue; o = C.outs(h, b); if (o.count >= 4 && o.count <= 15 && info.drawLevel >= 1 && !o.dirty.length) break; }
    const n = o.count;
    const est = n > 8 ? n * 4 - (n - 8) : n * 4;
    const OUTW = { 'Straight flush': 'a straight flush', 'Full house or better': 'a full house or better', Flush: 'a flush', 'Weak flush': 'a flush that a higher flush could beat', Straight: 'a straight', Set: 'three of a kind', Trips: 'three of a kind', 'Two pair': 'two pair', 'Overcard to top pair': 'a pair higher than every board card' };
    const groups = Object.entries(o.groups).map(([k, v]) => `<div class="bestfive"><span>${v.length} for ${esc(OUTW[k] || k.toLowerCase())}</span>${U.minis(v)}</div>`).join('');
    const explain = `<b>${n} outs.</b>${groups}`
      + `<div style="margin-top:8px">Next card: about ${n} × 2 = <b>${n * 2}%</b> (use this when you'll only see one more card, or when calling buys just one card). Exact: ${pct(o.next)}.</div>`
      + `<div>By the river (two cards to come): about ${n} × 4${n > 8 ? ` − ${n - 8} (with more than 8 outs, take off one for each out above 8)` : ''} = <b>${est}%</b>, if you get to see both cards without paying more. Exact: ${pct(o.byRiver)}.</div>`;
    return Object.assign({ prompt: 'How many outs do you have (unseen cards that would give you a hand that probably wins)?', html: row(h, b), explain, term: 'outs' },
      opts4(String(n), [n - 4, n - 2, n - 1, n + 1, n + 2, n + 4].filter(x => x > 0).map(String)));
  }
  function genPotOdds() {
    const pot = 20 + 2 * Math.floor(Math.random() * 90);
    const f = pick([1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 1.5]);
    const bet = Math.max(2, Math.round(pot * f / 2) * 2);
    const req = bet / (pot + 2 * bet), r = Math.round(req * 100);
    const fr = bet / pot, fWord = fr < 0.417 ? 'about a third of the pot' : fr < 0.583 ? 'about half the pot' : fr < 0.708 ? 'about two-thirds of the pot' : fr < 0.875 ? 'about three-quarters of the pot' : fr < 1.25 ? 'about the size of the pot' : `about ${fr.toFixed(1)} times the pot`;
    const SHORT = [['a third of the pot', 20], ['half the pot', 25], ['two-thirds', 29], ['three-quarters', 30], ['the whole pot', 33], ['1.5 times the pot', 38]];
    const wrongPot = `${Math.round(bet / pot * 100)}%`, wrongNoCall = `${Math.round(bet / (pot + bet) * 100)}%`;
    const o = opts4(`${r}%`, [bet / pot, bet / (pot + bet)].map(x => Math.round(x * 100)).concat([r + 8, Math.max(5, r - 8), r + 15]).filter(x => x !== r && x > 0 && x < 100).map(x => `${x}%`));
    return Object.assign({ prompt: `The pot is <b>${pot}</b>. Your opponent bets <b>${bet}</b>. How often must you win for calling to break even?`, html: '',
      explain: `If you call, the final pot holds ${pot} + ${bet} (their bet) + ${bet} (your call) = ${pot + 2 * bet}. Your call pays for ${bet} of that: ${bet} ÷ ${pot + 2 * bet} = <b>${r}%</b>. Win more often than ${r}% and calling makes money over time; less, and it loses.
        <div class="faint" style="font-size:13.5px;margin-top:8px">Shortcut: this bet is ${fWord}, and every bet of the same size needs the same share, whatever the chips: ${SHORT.map(([w, v]) => `${w} → ${v}%`).join(' · ')}. Bigger bets demand that you win more often.</div>`,
      hint: 'Final pot = the pot + their bet + your call. Your share = your call ÷ the final pot.',
      why: j => o.options[j] === wrongNoCall ? 'That divides by the pot <i>before</i> your call, but your own call ends up in the pot too, so add it in.' : o.options[j] === wrongPot ? 'That compares the bet with the pot, but what a call wins is the whole final pot, including both bets.' : '',
      term: 'pot-odds' }, o);
  }

  U.route('drills', (view, arg) => {
    const d = DRILLS.find(x => x.id === arg);
    if (d && drillOpen(d)) return runDrill(view, d);
    const D = P.data;
    view.innerHTML = `<div class="page"><h1>Drills</h1><p class="lede">Quick-fire practice, ten questions at a time. Each drill opens once you've done the lessons it practices, so you're never drilled on something you haven't been taught.</p>
      <div class="grid3">${DRILLS.map(x => { const s = D.drills[x.id]; const need = drillNeeds(x); const locked = need.length > 0;
        return `<button class="drillcard${locked ? ' locked' : ''}" data-d="${x.id}" ${locked ? `data-need="${need[0]}"` : ''}>
        <span class="faint" style="font-size:12px;font-weight:650">${locked ? `${icon('lock').replace('<svg', '<svg width="12" height="12" style="vertical-align:-1px"')} READ FIRST: ${need.map(id => esc(lessonTitle(id)).toUpperCase()).join(' + ')}` : s ? `${s.r} RIGHT · ${pct(s.r / Math.max(1, s.r + s.w))}` : 'NEW'}</span>
        <span class="t">${x.title}</span><span class="muted" style="font-size:14px">${x.desc}</span>${locked ? `<span class="faint" style="font-size:12.5px">Tap to open the lesson.</span>` : ''}</button>`; }).join('')}</div></div>`;
    $$('[data-d]', view).forEach(b => b.onclick = () => b.dataset.need ? U.go('lesson/' + b.dataset.need) : U.go('drills/' + b.dataset.d));
  });
  function howHTML(d) { return `<ol class="howlist">${d.how.map(x => `<li>${md(x)}</li>`).join('')}</ol>`; }
  function runDrill(view, d) {
    let i = 0, right = 0, streak = 0; const N = 10; const xp0 = P.data.xp;
    view.innerHTML = `<div class="page"><div class="flash" id="dbody"></div></div>`;
    const body = $('#dbody', view);
    const seen = P.data.seenTips = P.data.seenTips || {};
    const head = () => `<div class="row" style="justify-content:space-between;margin-bottom:6px"><button class="btn ghost sm" data-go="drills">${icon('back').replace('<svg', '<svg width="14" height="14"')} ${d.title}</button><span class="row" style="gap:10px"><span class="faint num" style="font-size:13px">${i + 1} / ${N}${streak >= 3 ? ` · <span style="color:var(--accent);font-weight:700">${streak} in a row</span>` : ''}</span><button class="btn ghost sm" id="howbtn" title="How this drill works">How it works</button></span></div>`;
    const wireHead = () => {
      $$('[data-go]', body).forEach(b => b.onclick = () => U.go(b.dataset.go));
      const hb = $('#howbtn', body); if (hb) hb.onclick = () => U.modal(`<h2>${esc(d.title)}: how it works</h2>${howHTML(d)}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" data-close="ok">Got it</button></div>`);
    };
    const intro = () => {
      body.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:6px"><button class="btn ghost sm" data-go="drills">${icon('back').replace('<svg', '<svg width="14" height="14"')} All drills</button></div>
        <div class="faint" style="font-size:12.5px;font-weight:650;margin-top:18px">HOW THIS DRILL WORKS</div><div class="q" style="font-size:28px;margin:4px 0 10px">${esc(d.title)}</div>${howHTML(d)}
        <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn primary" id="go">Start · ${N} questions</button></div>`;
      $$('[data-go]', body).forEach(b => b.onclick = () => U.go(b.dataset.go));
      $('#go', body).onclick = () => { seen['drill-' + d.id] = Date.now(); P.save(); next(); };
      $('#go', body).focus();
    };
    const next = () => {
      if (i >= N) return done();
      const q = d.gen();
      body.innerHTML = `${head()}
        <div class="progressbar"><i style="width:${i / N * 100}%"></i></div>
        <div class="q" style="font-size:24px;margin-top:22px">${md(q.prompt)}</div>${q.html ? `<div style="margin:6px 0 18px">${q.html}</div>` : ''}
        ${q.hint ? `<details class="logic" style="margin:-6px 0 14px"><summary>Need a hint?</summary><div class="la" style="padding:4px 2px 2px">${md(q.hint)}</div></details>` : ''}
        <div class="opts">${q.options.map((o, j) => `<button data-j="${j}">${esc(o)}</button>`).join('')}</div><div id="after"></div>`;
      wireHead();
      let locked = false;
      $$('[data-j]', body).forEach(b => b.onclick = () => {
        if (locked) return; locked = true;
        const j = +b.dataset.j, ok = q.accept ? q.accept.includes(j) : j === q.answer;
        $$('[data-j]', body).forEach(x => { const k = +x.dataset.j; if (q.accept ? q.accept.includes(k) && k === j : k === q.answer) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
        P.recordDrill(d.id, ok); U.sound(ok ? 'right' : 'wrong');
        if (ok) { right++; streak++; } else streak = 0;
        const why = !ok && q.why ? q.why(j) : '';
        $('#after', body).innerHTML = `<div class="panel soft" style="margin-top:14px"><b style="color:${ok ? 'var(--great)' : 'var(--blunder)'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${why ? `${why} ` : ''}${md(q.explain)}${q.term && U.GL[q.term] && termOk(q.term) ? ` <button class="term" data-term="${q.term}">${esc(U.GL[q.term].term)}</button>` : ''}${q.after ? q.after({ ok, j }) : ''}</div>
          <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" id="nx">Next ${icon('arrow').replace('<svg', '<svg width="15" height="15"')}</button></div>`;
        const nx = $('#nx', body); nx.onclick = () => { i++; next(); }; nx.focus({ preventScroll: true });
      });
    };
    const done = () => {
      body.innerHTML = `<div style="text-align:center">${U.mascot('', right >= 7 ? 'happy' : 'hmm').replace('<svg class=""', '<svg style="width:80px;height:80px"')}<div class="q" style="margin-bottom:6px">${right} / ${N}</div>${right === N ? '<p class="muted">All correct.</p>' : ''}
        <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-go="drills">All drills</button><button class="btn primary" id="again">Go again</button></div></div>`;
      if (right === N) U.sound('level');
      $$('[data-go]', body).forEach(b => b.onclick = () => U.go(b.dataset.go));
      $('#again', body).onclick = () => runDrill(view, d);
      U.renderSidebar();
    };
    if (!seen['drill-' + d.id]) intro(); else next();
  }
  PK.Drills = DRILLS;
  PK.DrillsInfo = { open: drillOpen, needs: drillNeeds, lessonTitle };
})();
