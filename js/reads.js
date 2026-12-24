/* Reads: estimating opponents' ranges from their actions, plus standard opening ranges by position. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const EQ = PK.Equity;

  // Standard "raise first in" opening percentages by position (approximate, 100bb deep).
  function rfiPct(pos, nPlayers) {
    if (nPlayers === 2) return pos === 'BTN' ? 0.8 : 0.45;
    const t = { 'UTG': nPlayers >= 7 ? 0.11 : 0.15, 'UTG+1': 0.13, 'UTG+2': 0.15, 'LJ': 0.17, 'HJ': 0.21, 'CO': 0.28, 'BTN': 0.45, 'SB': 0.38, 'BB': 0.5 };
    let v = t[pos] != null ? t[pos] : 0.2;
    if (nPlayers <= 4 && pos === 'CO') v = 0.3;
    if (nPlayers === 3 && pos === 'BTN') v = 0.48;
    return v;
  }
  // How often the big blind raises when nobody raised and it can check. If only the small blind limped, its range is
  // capped (it would raise its best hands), so solved play attacks it often: about 40% at 100 big blinds in cash
  // (GTO Preflop, blind vs blind). Against limps from other seats the coach's rule is the top 12%: several players
  // will see the flop, so a raise needs a hand that is likely ahead of all of them.
  function bbRaiseOverLimp(hand, bbSeat) {
    const callers = hand.actions.filter(a => a.street === 'preflop' && a.type === 'call' && a.seat !== bbSeat);
    const sbOnly = callers.length === 1 && hand.pos[callers[0].seat] === 'SB';
    return { pct: sbOnly ? 0.4 : 0.12, sbOnly };
  }
  // How often the big blind keeps playing (calls or re-raises) against a single raise, by the raiser's seat.
  // Simple GTO solver, six players, 100 big blinds, cash (numbers as of Oct 2026): against UTG 26.5%, HJ 29.0%,
  // CO 33.7%, BTN 46.0%, SB 58.0%. Those face a standard raise (1.5 big blinds more to call, 2 against the small
  // blind); a bigger raise gives a worse price, so fewer hands are worth it.
  function bbDefendPct(rPos, nPlayers, toCallBB) {
    const t = { 'UTG': 0.265, 'UTG+1': 0.27, 'UTG+2': 0.28, 'LJ': 0.28, 'HJ': 0.29, 'CO': 0.337, 'BTN': 0.46, 'SB': 0.58 };
    const v = nPlayers === 2 ? 0.58 : t[rPos] != null ? t[rPos] : 0.3;
    const ref = rPos === 'SB' && nPlayers > 2 ? 2 : 1.5;
    return v * Math.max(0.6, Math.min(1, Math.sqrt(ref / Math.max(0.5, toCallBB || ref))));
  }
  // How wide someone re-raises (three-bets), from what's been seen of them: about the top 6.5% by default
  // (winning regulars three-bet about 5-10% of the time), wider for players who raise a lot.
  function threeBetWidth(obs) {
    return obs && obs.hands >= 12 ? Math.min(0.3, Math.max(0.04, obs.pfr) * 0.35) : 0.065;
  }
  // After raising first and facing a re-raise: keep playing slightly more hands than they re-raise with.
  // About the top 7% against a typical re-raiser; more against one who re-raises often.
  function vs3betCall(w) { return Math.max(0.06, Math.min(0.3, w * 1.15)); }
  // The same, for the player who raised first: never fold most of a wide opening range. From the button, and above all
  // heads-up, a re-raise is often aimed at how many hands you open, so keep about a third of your opens (half heads-up).
  function vs3betContinue(w, pos, nPlayers) {
    const own = rfiPct(pos, nPlayers), floor = own * (nPlayers === 2 ? 0.5 : 0.3);
    return { pct: Math.max(vs3betCall(w), floor), own, floored: floor > vs3betCall(w) };
  }
  // On the turn, after `seat` bet the flop and was only called: the spot for a second bet (a barrel).
  // scare: the turn is a queen, king or ace above every flop card, a card the bettor's story says they could hold.
  function barrelSpot(hand, seat) {
    if (hand.street !== 'turn' || hand.board.length < 4) return null;
    const flop = hand.actions.filter(a => a.street === 'flop');
    const lastAgg = flop.filter(a => a.type === 'bet' || a.type === 'raise').pop();
    if (!lastAgg || lastAgg.seat !== seat) return null;
    const r = hand.board[3] >> 2;
    return { scare: r >= 10 && hand.board.slice(0, 3).every(c => (c >> 2) < r), rank: r };
  }
  // On the river: did `seat` make the last bet or raise on the turn (and get called)?
  function lastTurnAggressor(hand, seat) {
    if (hand.street !== 'river') return false;
    const agg = hand.actions.filter(a => a.street === 'turn' && (a.type === 'bet' || a.type === 'raise')).pop();
    return !!agg && agg.seat === seat;
  }
  const POS_GROUP = { 'UTG': 'early', 'UTG+1': 'early', 'UTG+2': 'early', 'LJ': 'middle', 'HJ': 'middle', 'CO': 'late', 'BTN': 'late', 'SB': 'blinds', 'BB': 'blinds' };

  // Describe each seat's preflop line in the current hand: 'open', 'limp', 'call', '3bet', '4bet', 'check', 'blind', 'allin'
  function preflopLine(hand, seat) {
    let raises = 0, line = null, faced = 0;
    for (const a of hand.actions) {
      if (a.street !== 'preflop' || a.type === 'sb' || a.type === 'bb') continue;
      if (a.seat === seat) {
        if (a.type === 'raise' || a.type === 'bet') line = a.allIn && a.to > hand.bb * 25 ? 'allin' : raises === 0 ? 'open' : raises === 1 ? '3bet' : '4bet';
        else if (a.type === 'call') line = a.allIn ? 'callallin' : raises === 0 ? 'limp' : raises >= 2 ? 'call3bet' : 'call';
        else if (a.type === 'check') line = 'check';
        else if (a.type === 'fold') line = 'fold';
        faced = raises;
      }
      if (a.type === 'raise' || a.type === 'bet') raises++;
    }
    return line || 'blind';
  }

  // obs: optional observed stats {hands, vpip, pfr} (fractions)
  function preflopRange(hand, seat, obs) {
    const line = preflopLine(hand, seat);
    const pos = hand.pos[seat];
    const n = hand.order.length;
    const known = obs && obs.hands >= 12;
    const vpip = known ? Math.max(0.08, obs.vpip) : 0.3;
    const pfr = known ? Math.max(0.04, obs.pfr) : null;
    const open = pfr != null ? Math.min(0.85, pfr * (POS_GROUP[pos] === 'late' ? 1.4 : POS_GROUP[pos] === 'early' ? 0.7 : 1)) : rfiPct(pos, n);
    switch (line) {
      case 'open': return EQ.rangeBetween(0, open);
      case '3bet': return EQ.rangeBetween(0, threeBetWidth(obs));
      case '4bet': return EQ.rangeBetween(0, 0.03);
      case 'allin': return EQ.rangeBetween(0, known ? Math.min(0.5, pfr * 0.5) : 0.12);
      case 'callallin': return EQ.rangeBetween(0, 0.1);
      case 'call3bet': return EQ.rangeFromWeights((i, p) => p <= 0.12 ? (p <= 0.025 ? 0.3 : 1) : 0);
      case 'call': return EQ.rangeFromWeights((i, p) => p <= Math.min(0.6, vpip * 1.05) ? (p <= 0.035 ? 0.25 : 1) : 0);
      case 'limp': return EQ.rangeFromWeights((i, p) => p <= Math.min(0.85, vpip * 1.2) ? (p <= 0.07 ? 0.25 : 1) : 0);
      case 'check': return EQ.rangeFromWeights((i, p) => p <= 0.07 ? 0.2 : 1); // big blind checked
      case 'blind': return null;
      default: return null;
    }
  }

  function postflopHistory(hand, seat) {
    const out = [];
    let flopBet = false;
    const sawFlop = hand.players.filter(p => p && !hand.actions.some(x => x.street === 'preflop' && x.seat === p.seat && x.type === 'fold')).length;
    for (const a of hand.actions) {
      if (a.street === 'flop' && (a.type === 'bet' || a.type === 'raise') && a.seat !== seat) flopBet = true;
      if (a.street === 'preflop' || a.seat !== seat) continue;
      const n = a.street === 'flop' ? 3 : a.street === 'turn' ? 4 : 5;
      const board = hand.board.slice(0, n);
      // a continuation bet: the preflop raiser bets the flop first. Raisers do this with most hands, strong or not.
      if (a.type === 'bet' && a.street === 'flop' && !flopBet && seat === hand.preflopRaiser) { out.push({ board, action: 'cbet', multi: sawFlop > 2 }); flopBet = true; }
      else if (a.type === 'bet') out.push({ board, action: 'bet' });
      else if (a.type === 'raise') out.push({ board, action: 'raise' });
      else if (a.type === 'call') out.push({ board, action: 'call' });
      else if (a.type === 'check') out.push({ board, action: 'check' });
    }
    return out;
  }

  // Model of all live opponents of `heroSeat` for equity simulation.
  // How often a player bets weak hands compared with strong ones, measured from how the app's players bet. It follows what you
  // can see: players who raise most of the hands they play (PFR close to VPIP) bluff far more than ones who mostly call, and
  // pros keep bluffing on the turn and river, where everyone else mostly stops. table: { pro, aggro } from the game settings.
  function bluffModel(obs, table) {
    const known = obs && obs.hands >= 12 && obs.vpip > 0;
    const pr = known ? Math.max(0, Math.min(1, obs.pfr / obs.vpip)) : table && table.pro ? 0.8 : 0.5;
    let base = 0.06 + 0.45 * Math.max(0, Math.min(1, (pr - 0.1) / 0.75));
    const lvl = PK.Personas && table ? PK.Personas.aggro(table.aggro) : null;
    if (lvl) base *= 1 + (lvl.f - 1) * (table.pro ? 0.17 : 0.5);
    return { bluff: base, streetF: table && table.pro ? [0.9, 1.0, 0.85] : [1.0, 0.55, 0.55] };
  }

  function opponents(hand, heroSeat, obsBySeat, table) {
    const out = [];
    for (const hp of hand.players) {
      if (!hp || hp.folded || hp.seat === heroSeat) continue;
      const obs = obsBySeat && obsBySeat[hp.seat];
      let aggr = 0, cbet = 0.65;
      if (obs && obs.hands >= 12) aggr = Math.max(-0.6, Math.min(1, (obs.af - 1.5) / 2));
      if (obs && obs.hands >= 12 && obs.cbet > 0) cbet = Math.max(0.3, Math.min(0.9, obs.cbet)); // how often they c-bet; unknown players get a typical 65%
      const bm = bluffModel(obs, table);
      out.push({ seat: hp.seat, range: preflopRange(hand, hp.seat, obs), history: postflopHistory(hand, hp.seat), aggr, cbet, bluff: bm.bluff, streetF: bm.streetF, line: preflopLine(hand, hp.seat) });
    }
    return out;
  }

  function equityVsField(hand, heroSeat, hole, obsBySeat, opts) {
    const opps = opponents(hand, heroSeat, obsBySeat, opts && opts.table);
    const r = EQ.simulate(hole, hand.board, opps, opts || { iters: 1800, maxMs: 70 });
    r.opps = opps;
    return r;
  }

  // Will `seat` act last after the flop among players still in the hand (or yet to act preflop)?
  function inPosition(hand, seat) {
    const n = hand.order.length;
    const rank = s => { const i = hand.order.indexOf(s); return i === 0 ? n : i; };
    let best = -1, bestSeat = -1;
    for (const hp of hand.players) if (hp && !hp.folded && rank(hp.seat) > best) { best = rank(hp.seat); bestSeat = hp.seat; }
    return bestSeat === seat;
  }

  PK.Reads = { inPosition, rfiPct, bbDefendPct, bbRaiseOverLimp, threeBetWidth, vs3betCall, vs3betContinue, barrelSpot, lastTurnAggressor, POS_GROUP, preflopLine, preflopRange, postflopHistory, opponents, equityVsField };

  // ---------- seats, in plain words ----------
  // Everything the learner reads names seats in full ("the hijack"), with the short label the table shows in brackets.
  const NAME = { 'UTG': 'under the gun', 'UTG+1': 'under the gun +1', 'UTG+2': 'under the gun +2', 'LJ': 'lojack', 'HJ': 'hijack', 'CO': 'cutoff', 'BTN': 'button', 'SB': 'small blind', 'BB': 'big blind' };
  // the button and blinds are taught in stage 1; every other seat in stage 2
  const TERM = { 'UTG': 'utg', 'UTG+1': 'utg1', 'UTG+2': 'early-position', 'LJ': 'lojack', 'HJ': 'hijack', 'CO': 'cutoff', 'BTN': 'button', 'SB': 'small-blind', 'BB': 'big-blind' };
  const isUTG = p => /^UTG/.test(p);
  // seat labels for an n-player table, in seat order going clockwise from the button
  function seatOrder(n) {
    if (n === 2) return ['BTN', 'BB'];
    const early = { 0: [], 1: ['CO'], 2: ['HJ', 'CO'], 3: ['UTG', 'HJ', 'CO'], 4: ['UTG', 'LJ', 'HJ', 'CO'], 5: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO'], 6: ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO'] }[n - 3] || [];
    return ['BTN', 'SB', 'BB'].concat(early);
  }
  // the order seats act before the flop (left of the big blind first, big blind last) and after it (small blind first, button last)
  function preOrder(n) { const o = seatOrder(n); return n === 2 ? ['BTN', 'BB'] : o.slice(3).concat(o.slice(0, 3)); }
  function postOrder(n) { const o = seatOrder(n); return n === 2 ? ['BB', 'BTN'] : o.slice(1).concat(o[0]); }
  const Pos = {
    NAME, TERM, seatOrder, preOrder, postOrder,
    name: p => NAME[p] || p,
    // "the hijack" / "under the gun"; linked for the glossary, with the table's short label
    the: (p, link = true) => `${isUTG(p) ? '' : 'the '}${link ? `[[${TERM[p] || 'position'}|${NAME[p] || p}]]` : (NAME[p] || p)} (${p})`,
    // "in the hijack (HJ)" / "under the gun (UTG)" / "on the button (BTN)"
    at: (p, link = true) => `${isUTG(p) ? '' : p === 'BTN' ? 'on ' : 'in '}${Pos.the(p, link)}`,
    // players still to act after p before the flop, if everyone before p folded
    behind: (p, n) => { const o = preOrder(n); const i = o.indexOf(p); return i < 0 ? 0 : o.length - 1 - i; },
    // names of the seats still to act after p before the flop
    behindNames: (p, n) => { const o = preOrder(n); const i = o.indexOf(p); return i < 0 ? [] : o.slice(i + 1); },
    // after the flop, which seats act after p
    afterPost: (p, n) => { const o = postOrder(n); const i = o.indexOf(p); return i < 0 ? [] : o.slice(i + 1); }
  };
  PK.Pos = Pos;
})();
