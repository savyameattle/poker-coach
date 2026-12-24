/* No-Limit Texas Hold'em game engine: blinds, betting rules, all-ins, side pots, showdown, per-hand stats. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const C = PK.Cards;
  const STREETS = ['preflop', 'flop', 'turn', 'river'];

  function createGame(cfg) {
    const players = cfg.players.map((p, i) => Object.assign({
      seat: i, stack: cfg.startStack, status: 'in', rebuys: 0, isHuman: false
    }, p, { seat: i, stack: p.stack != null ? p.stack : cfg.startStack }));
    return {
      cfg: Object.assign({ sb: 1, bb: 2, startStack: 200, mode: 'cash', blindUpEvery: 0, botRebuy: true }, cfg),
      players, dealer: Math.floor(Math.random() * players.length), handNo: 0, sb: cfg.sb || 1, bb: cfg.bb || 2, level: 1, hand: null, history: []
    };
  }

  const nextSeat = (g, s) => (s + 1) % g.players.length;
  function nextWhere(g, from, pred) {
    let s = from;
    for (let i = 0; i < g.players.length; i++) { s = nextSeat(g, s); if (pred(s)) return s; }
    return -1;
  }

  function positionLabels(n) {
    // returns labels in seat order starting with the button
    if (n === 2) return ['BTN', 'BB']; // heads-up: button is also the small blind
    const early = { 0: [], 1: ['CO'], 2: ['HJ', 'CO'], 3: ['UTG', 'HJ', 'CO'], 4: ['UTG', 'LJ', 'HJ', 'CO'],
      5: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO'], 6: ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO'] }[n - 3];
    return ['BTN', 'SB', 'BB'].concat(early);
  }

  // About half again each level, rounded to the values a real blind clock uses: 1, 2, 3, 5, 8, 15, 25, 40, 60, 100...
  function niceBlind(x) {
    const m = Math.pow(10, Math.floor(Math.log10(x)));
    const steps = m === 1 ? [1, 2, 3, 4, 5, 6, 8, 10] : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    return Math.round(m * steps.find(v => v * m >= x - 1e-9));
  }
  function startHand(g) {
    const events = [];
    // blinds schedule (tournament)
    if (g.cfg.mode === 'tournament' && g.cfg.blindUpEvery && g.handNo > 0 && g.handNo % g.cfg.blindUpEvery === 0) {
      g.level++; g.sb = niceBlind(g.sb * 1.5); g.bb = g.sb * 2;
      events.push({ t: 'blinds', sb: g.sb, bb: g.bb, level: g.level });
    }
    // busts & rebuys
    for (const p of g.players) {
      if (p.status === 'in' && p.stack <= 0) {
        if (!p.isHuman && g.cfg.mode === 'cash' && g.cfg.botRebuy) { p.stack = g.cfg.startStack; p.rebuys++; events.push({ t: 'rebuy', seat: p.seat, amount: p.stack }); }
        else { p.status = 'out'; events.push({ t: 'bust', seat: p.seat }); }
      }
    }
    const active = g.players.filter(p => p.status === 'in' && p.stack > 0);
    if (active.length < 2 || !g.players.some(p => p.isHuman && p.status === 'in')) {
      g.hand = null;
      return { events: events.concat([{ t: 'gameover' }]), gameOver: true };
    }
    g.handNo++;
    const inHand = s => g.players[s].status === 'in' && g.players[s].stack > 0;
    g.dealer = nextWhere(g, g.dealer < 0 ? g.players.length - 1 : g.dealer, inHand);
    if (g.dealer < 0) g.dealer = active[0].seat;
    const deck = C.shuffle(C.fullDeck());
    const hps = g.players.map(p => inHand(p.seat) ? {
      seat: p.seat, hole: [], folded: false, allIn: false, bet: 0, total: 0, acted: false, canRaise: true, stack0: p.stack
    } : null);
    // seat order from button
    const order = [g.dealer];
    for (let s = nextWhere(g, g.dealer, inHand); s !== g.dealer; s = nextWhere(g, s, inHand)) order.push(s);
    const labels = positionLabels(order.length);
    const pos = {}; order.forEach((s, i) => pos[s] = labels[i]);
    const headsUp = order.length === 2;
    const sbSeat = headsUp ? g.dealer : order[1];
    const bbSeat = headsUp ? order[1] : order[2];
    const h = g.hand = {
      id: g.handNo, dealer: g.dealer, sbSeat, bbSeat, sb: g.sb, bb: g.bb, deck, board: [], street: 'preflop',
      players: hps, order, pos, toAct: -1, currentBet: 0, minRaise: g.bb, lastAggressor: -1, preflopRaiser: -1,
      raisesThisStreet: 0, actions: [], done: false, result: null
    };
    // deal
    for (let r = 0; r < 2; r++) for (let i = 1; i <= order.length; i++) { const s = order[i % order.length]; hps[s].hole.push(deck.pop()); }
    // post blinds
    const post = (s, amt, kind) => {
      const p = g.players[s], hp = hps[s];
      const a = Math.min(amt, p.stack);
      p.stack -= a; hp.bet += a; hp.total += a;
      if (p.stack === 0) hp.allIn = true;
      h.actions.push({ street: 'preflop', seat: s, type: kind, amount: a, to: hp.bet, pot: potTotal(h) - a });
      events.push({ t: 'post', seat: s, amount: a, blind: kind });
    };
    post(sbSeat, g.sb, 'sb');
    post(bbSeat, g.bb, 'bb');
    h.currentBet = Math.max(hps[sbSeat].bet, hps[bbSeat].bet, g.bb);
    events.unshift({ t: 'deal', hand: h.id, dealer: g.dealer });
    // first to act preflop: heads-up the button (SB); otherwise left of BB
    const first = headsUp ? sbSeat : nextWhere(g, bbSeat, s => hps[s] && !hps[s].folded);
    h.toAct = findActor(g, first, true);
    const more = advanceIfNeeded(g);
    return { events: events.concat(more), gameOver: false };
  }

  const potTotal = h => h.players.reduce((t, hp) => t + (hp ? hp.total : 0), 0);
  const potBehind = h => h.players.reduce((t, hp) => t + (hp ? hp.total - hp.bet : 0), 0);
  const canAct = hp => hp && !hp.folded && !hp.allIn;
  const live = h => h.players.filter(hp => hp && !hp.folded);

  function needsAction(h, hp) { return canAct(hp) && (!hp.acted || hp.bet < h.currentBet); }

  // find the next seat (starting at `from`, inclusive if `inclusive`) that needs to act
  function findActor(g, from, inclusive) {
    const h = g.hand; let s = from;
    for (let i = 0; i <= g.players.length; i++) {
      if (!(i === 0 && !inclusive)) { const hp = h.players[s]; if (needsAction(h, hp)) return s; }
      s = nextSeat(g, s);
    }
    return -1;
  }

  function legal(g) {
    const h = g.hand; if (!h || h.done || h.toAct < 0) return null;
    const s = h.toAct, hp = h.players[s], p = g.players[s];
    const toCall = Math.max(0, h.currentBet - hp.bet);
    const callAmt = Math.min(toCall, p.stack);
    const maxTo = hp.bet + p.stack;
    const others = h.players.filter(x => x && x.seat !== s && !x.folded && !x.allIn).length;
    const canRaise = hp.canRaise && maxTo > h.currentBet && others > 0;
    const minTo = h.currentBet === 0 ? Math.min(g.bb, maxTo) : Math.min(h.currentBet + h.minRaise, maxTo);
    const pot = potTotal(h);
    return {
      seat: s, toCall, callAmt, canCheck: toCall === 0, canCall: toCall > 0, canRaise,
      isBet: h.currentBet === 0, minTo, maxTo, pot, myBet: hp.bet, stack: p.stack, currentBet: h.currentBet,
      potAfterCall: pot + callAmt, street: h.street, bb: g.bb,
      potRaiseTo: Math.min(maxTo, h.currentBet + pot + toCall)
    };
  }

  // action: {type: 'fold'|'check'|'call'|'bet'|'raise'|'allin', to?}
  function act(g, action, meta) {
    const h = g.hand, L = legal(g);
    if (!L) throw new Error('No action expected');
    const s = L.seat, hp = h.players[s], p = g.players[s];
    let type = action.type, to = action.to;
    if (type === 'allin') { if (L.canRaise && L.maxTo > h.currentBet) { type = L.isBet ? 'bet' : 'raise'; to = L.maxTo; } else type = L.canCall ? 'call' : 'check'; }
    if (type === 'fold' && L.canCheck) type = 'check';
    if (type === 'check' && !L.canCheck) type = 'call';
    if ((type === 'bet' || type === 'raise') && !L.canRaise) type = L.canCall ? 'call' : 'check';
    if (type === 'bet' && !L.isBet) type = 'raise';
    if (type === 'raise' && L.isBet) type = 'bet';
    const events = [];
    const potBefore = potTotal(h);
    let added = 0;
    if (type === 'fold') { hp.folded = true; }
    else if (type === 'check') { /* nothing */ }
    else if (type === 'call') { added = L.callAmt; }
    else {
      to = Math.round(Math.max(L.minTo, Math.min(L.maxTo, to || L.minTo)));
      added = to - hp.bet;
      const inc = to - h.currentBet;
      const full = inc >= h.minRaise || h.currentBet === 0 && to >= g.bb;
      if (inc >= h.minRaise) h.minRaise = inc;
      h.currentBet = to;
      h.lastAggressor = s; h.raisesThisStreet++;
      if (h.street === 'preflop') h.preflopRaiser = s;
      for (const o of h.players) {
        if (!o || o.seat === s || o.folded || o.allIn) continue;
        if (full) { o.acted = false; o.canRaise = true; }
        else if (o.acted) { o.acted = false; o.canRaise = false; }
      }
    }
    if (added) { p.stack -= added; hp.bet += added; hp.total += added; }
    if (p.stack === 0 && !hp.folded) hp.allIn = true;
    hp.acted = true;
    const rec = { street: h.street, seat: s, type, amount: added, to: hp.bet, pot: potBefore, toCall: L.toCall, allIn: hp.allIn,
      facing: L.currentBet, raiseN: h.raisesThisStreet };
    if (meta) rec.meta = meta;
    h.actions.push(rec);
    events.push(Object.assign({ t: 'action' }, rec));
    return { events: events.concat(advance(g, s)), record: rec };
  }

  function advance(g, lastSeat) {
    const h = g.hand, events = [];
    const lv = live(h);
    if (lv.length === 1) { events.push(...finishUncontested(g, lv[0].seat)); return events; }
    const nxt = findActor(g, nextSeat(g, lastSeat), true);
    if (nxt >= 0) { h.toAct = nxt; return events; }
    return events.concat(endStreet(g));
  }

  function advanceIfNeeded(g) {
    const h = g.hand;
    if (h.toAct >= 0) return [];
    return endStreet(g);
  }

  function refundUncalled(g) {
    const h = g.hand, events = [];
    const bets = h.players.filter(Boolean).map(hp => hp.bet).sort((a, b) => b - a);
    if (bets.length < 2) return events;
    const top = bets[0], second = bets[1];
    if (top > second) {
      const hp = h.players.find(x => x && x.bet === top);
      const r = top - second;
      hp.bet -= r; hp.total -= r; g.players[hp.seat].stack += r;
      if (g.players[hp.seat].stack > 0) hp.allIn = false;
      events.push({ t: 'refund', seat: hp.seat, amount: r });
    }
    return events;
  }

  function endStreet(g) {
    const h = g.hand, events = [];
    events.push(...refundUncalled(g));
    events.push({ t: 'collect', pot: potTotal(h) });
    for (const hp of h.players) if (hp) { hp.bet = 0; hp.acted = false; hp.canRaise = true; }
    h.currentBet = 0; h.minRaise = g.bb; h.raisesThisStreet = 0;
    const lv = live(h);
    if (lv.length === 1) return events.concat(finishUncontested(g, lv[0].seat));
    const actors = lv.filter(hp => !hp.allIn).length;
    const idx = STREETS.indexOf(h.street);
    if (idx === 3) return events.concat(showdown(g));
    // deal next street
    const dealStreet = () => {
      const st = STREETS[STREETS.indexOf(h.street) + 1];
      h.deck.pop(); // burn
      const n = st === 'flop' ? 3 : 1, cards = [];
      for (let i = 0; i < n; i++) { const c = h.deck.pop(); h.board.push(c); cards.push(c); }
      h.street = st;
      events.push({ t: 'street', street: st, cards, board: h.board.slice() });
    };
    if (actors <= 1) { // everyone (or all but one) is all-in: run it out
      if (!h.runout) { h.runout = true; events.push({ t: 'allin-runout', hands: lv.map(hp => ({ seat: hp.seat, hole: hp.hole.slice() })) }); }
      while (h.street !== 'river') dealStreet();
      return events.concat(showdown(g));
    }
    dealStreet();
    h.toAct = findActor(g, nextSeat(g, h.dealer), true);
    if (h.toAct < 0) return events.concat(endStreet(g));
    return events;
  }

  function computePots(h) {
    const hps = h.players.filter(Boolean);
    const levels = [...new Set(hps.filter(x => !x.folded).map(x => x.total))].sort((a, b) => a - b);
    const pots = []; let prev = 0;
    for (const L of levels) {
      let amount = 0;
      for (const x of hps) amount += Math.max(0, Math.min(x.total, L) - prev);
      const eligible = hps.filter(x => !x.folded && x.total >= L).map(x => x.seat);
      if (amount > 0) pots.push({ amount, eligible });
      prev = L;
    }
    // any dead money above the top live level (rare) goes into the last pot
    let extra = 0; for (const x of hps) extra += Math.max(0, x.total - prev);
    if (extra && pots.length) pots[pots.length - 1].amount += extra;
    return pots;
  }

  function showdown(g) {
    const h = g.hand, events = [];
    h.street = 'showdown';
    const lv = live(h);
    const scores = {};
    for (const hp of lv) scores[hp.seat] = C.evaluate(hp.hole.concat(h.board));
    const pots = computePots(h);
    const won = {};
    const potsOut = [];
    for (const pot of pots) {
      let best = -1, winners = [];
      for (const s of pot.eligible) { if (scores[s] > best) { best = scores[s]; winners = [s]; } else if (scores[s] === best) winners.push(s); }
      // an odd chip goes to the first winner clockwise from the dealer button (the button itself last), the usual rule
      const N = g.players.length, fromBtn = s => (s - h.dealer - 1 + 2 * N) % N;
      winners.sort((a, b) => fromBtn(a) - fromBtn(b));
      const share = Math.floor(pot.amount / winners.length);
      let rem = pot.amount - share * winners.length;
      for (const w of winners) { const amt = share + (rem > 0 ? 1 : 0); if (rem > 0) rem--; won[w] = (won[w] || 0) + amt; }
      potsOut.push({ amount: pot.amount, winners: winners.slice(), eligible: pot.eligible, score: best, name: C.describe(best) });
    }
    for (const s in won) g.players[s].stack += won[s];
    const hands = lv.map(hp => ({ seat: hp.seat, hole: hp.hole.slice(), score: scores[hp.seat], name: C.describe(scores[hp.seat]),
      best5: C.best5(hp.hole.concat(h.board)) }));
    events.push({ t: 'showdown', hands, pots: potsOut });
    return events.concat(finish(g, won, true, potsOut, hands));
  }

  function finishUncontested(g, seat) {
    const h = g.hand;
    const amount = potTotal(h);
    g.players[seat].stack += amount;
    const won = { [seat]: amount };
    return [{ t: 'win', seat, amount, uncontested: true }].concat(finish(g, won, false, [{ amount, winners: [seat], eligible: [seat] }], []));
  }

  function finish(g, won, showdownHappened, pots, hands) {
    const h = g.hand;
    h.done = true; h.toAct = -1;
    const results = h.players.filter(Boolean).map(hp => ({
      seat: hp.seat, invested: hp.total, won: won[hp.seat] || 0, net: (won[hp.seat] || 0) - hp.total, stack: g.players[hp.seat].stack
    }));
    h.result = { won, showdown: showdownHappened, pots, hands, results };
    const rec = handRecord(g);
    g.history.push(rec);
    return [{ t: 'end', result: h.result, record: rec }];
  }

  // Compact, serialisable record of the finished hand
  function handRecord(g) {
    const h = g.hand;
    return {
      id: h.id, at: Date.now(), dealer: h.dealer, sb: h.sb, bb: h.bb, board: h.board.slice(),
      players: h.players.filter(Boolean).map(hp => {
        const p = g.players[hp.seat];
        return { seat: hp.seat, name: p.name, human: !!p.isHuman, persona: p.persona && p.persona.archetype, pos: h.pos[hp.seat],
          stack0: hp.stack0, hole: hp.hole.slice(), folded: hp.folded };
      }),
      actions: h.actions.map(a => {
        const o = { st: a.street, s: a.seat, ty: a.type, a: a.amount, to: a.to, pot: a.pot, tc: a.toCall || 0 };
        if (a.meta) o.meta = a.meta;
        return o;
      }),
      result: { showdown: h.result.showdown, pots: h.result.pots.map(p => ({ amount: p.amount, winners: p.winners, name: p.name })),
        net: Object.fromEntries(h.result.results.map(r => [r.seat, r.net])),
        shown: h.result.hands.map(x => ({ seat: x.seat, name: x.name })) }
    };
  }

  // ---------- per-hand stats (for HUD / player profile) ----------
  // Returns {seat: {vpip, pfr, threeBetOpp, threeBet, cbetOpp, cbet, foldToCbetOpp, foldToCbet, aggr, passive, wtsd, wsd, won, net, saw: {flop..}}}
  function handStats(rec) {
    const out = {};
    const pre = rec.actions.filter(a => a.st === 'preflop' && a.ty !== 'sb' && a.ty !== 'bb');
    for (const p of rec.players) out[p.seat] = { vpip: false, pfr: false, threeBetOpp: false, threeBet: false, cbetOpp: false, cbet: false,
      foldToCbetOpp: false, foldToCbet: false, aggr: 0, passive: 0, folds: 0, sawFlop: false, wtsd: false, wsd: false, net: rec.result.net[p.seat] || 0,
      pos: p.pos, limp: false, steal: false, stealOpp: false, f2bOpp: 0, f2b: 0 };
    let raises = 0, pfRaiser = -1, entered = false;
    for (const a of pre) {
      const st = out[a.s];
      // facing exactly one raise is a chance to re-raise, whatever they then do (counted before a re-raise changes the count)
      if (raises === 1 && a.s !== pfRaiser && (a.ty === 'call' || a.ty === 'fold' || a.ty === 'raise')) st.threeBetOpp = true;
      if (!entered && ['CO', 'BTN', 'SB'].includes(st.pos)) st.stealOpp = true; // folded to them
      if (a.ty === 'call' || a.ty === 'raise' || a.ty === 'bet') entered = true;
      if (a.ty === 'call') { st.vpip = true; if (raises === 0) st.limp = true; }
      if (a.ty === 'raise' || a.ty === 'bet') {
        st.vpip = true; st.pfr = true;
        if (raises === 1) st.threeBet = true;
        if (raises === 0 && st.stealOpp) st.steal = true;
        raises++; pfRaiser = a.s;
      }
    }
    const flopActs = rec.actions.filter(a => a.st === 'flop');
    const sawFlop = new Set(flopActs.map(a => a.s));
    // players all in before the flop still see it (no flop actions get recorded for them)
    if (rec.board.length >= 3) for (const p of rec.players) if (!pre.some(a => a.s === p.seat && a.ty === 'fold')) sawFlop.add(p.seat);
    for (const s of sawFlop) out[s].sawFlop = true;
    if (pfRaiser >= 0 && sawFlop.has(pfRaiser)) {
      // c-bet: preflop raiser bets the flop when checked to (or first to act)
      let betBefore = false;
      for (const a of flopActs) {
        if (a.s === pfRaiser && !betBefore) { out[pfRaiser].cbetOpp = true; if (a.ty === 'bet') out[pfRaiser].cbet = true; break; }
        if (a.ty === 'bet') betBefore = true;
      }
      if (out[pfRaiser].cbet) {
        let afterCbet = false;
        for (const a of flopActs) {
          if (a.s === pfRaiser && a.ty === 'bet') { afterCbet = true; continue; }
          if (afterCbet && a.s !== pfRaiser) { out[a.s].foldToCbetOpp = true; if (a.ty === 'fold') out[a.s].foldToCbet = true; }
          if (afterCbet && a.ty === 'raise') break;
        }
      }
    }
    for (const a of rec.actions) {
      if (a.ty === 'sb' || a.ty === 'bb') continue;
      const st = out[a.s];
      if (a.st !== 'preflop') { if (a.ty === 'bet' || a.ty === 'raise') st.aggr++; else if (a.ty === 'call') st.passive++; }
      if (a.ty === 'fold') st.folds++;
      if (a.st !== 'preflop' && a.tc > 0) { st.f2bOpp++; if (a.ty === 'fold') st.f2b++; } // facing a bet after the flop
    }
    if (rec.result.showdown) {
      const winners = new Set(rec.result.pots.flatMap(p => p.winners));
      for (const sh of rec.result.shown) { out[sh.seat].wtsd = true; out[sh.seat].wsd = winners.has(sh.seat); }
    }
    return out;
  }

  PK.Engine = { STREETS, createGame, startHand, legal, act, positionLabels, potTotal, potBehind, computePots, handStats, live, canAct };
})();
