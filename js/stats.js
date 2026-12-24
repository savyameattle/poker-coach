/* Player statistics: per-session observed stats for every seat, and a style classifier used for opponents and for you. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;

  function blank() {
    return { hands: 0, vpip: 0, pfr: 0, threeBet: 0, threeBetOpp: 0, cbet: 0, cbetOpp: 0, f2cb: 0, f2cbOpp: 0, aggr: 0, passive: 0,
      wtsd: 0, wsd: 0, sawFlop: 0, netBB: 0, limp: 0, steal: 0, stealOpp: 0, f2b: 0, f2bOpp: 0 };
  }
  function addHand(acc, st, bb) {
    acc.hands++;
    if (st.vpip) acc.vpip++;
    if (st.pfr) acc.pfr++;
    if (st.threeBetOpp) acc.threeBetOpp++;
    if (st.threeBet) acc.threeBet++;
    if (st.cbetOpp) acc.cbetOpp++;
    if (st.cbet) acc.cbet++;
    if (st.foldToCbetOpp) acc.f2cbOpp++;
    if (st.foldToCbet) acc.f2cb++;
    if (st.sawFlop) acc.sawFlop++;
    if (st.wtsd) acc.wtsd++;
    if (st.wsd) acc.wsd++;
    if (st.limp) acc.limp++;
    if (st.steal) acc.steal++;
    if (st.stealOpp != null ? st.stealOpp : ['CO', 'BTN', 'SB'].includes(st.pos)) acc.stealOpp++;
    acc.f2b = (acc.f2b || 0) + (st.f2b || 0); acc.f2bOpp = (acc.f2bOpp || 0) + (st.f2bOpp || 0);
    acc.aggr += st.aggr; acc.passive += st.passive;
    acc.netBB += st.net / bb;
    return acc;
  }
  function rates(acc) {
    const d = (a, b) => b ? a / b : 0;
    return {
      hands: acc.hands, vpip: d(acc.vpip, acc.hands), pfr: d(acc.pfr, acc.hands), threeBet: d(acc.threeBet, acc.threeBetOpp),
      cbet: d(acc.cbet, acc.cbetOpp), f2cb: d(acc.f2cb, acc.f2cbOpp), af: Math.min(10, (acc.aggr || 0) / Math.max(1, acc.passive || 0)), // capped: with almost no calls the ratio means little
      wtsd: d(acc.wtsd, acc.sawFlop), wsd: d(acc.wsd, acc.wtsd), bb100: d(acc.netBB, acc.hands) * 100, limp: d(acc.limp, acc.hands),
      steal: d(acc.steal, acc.stealOpp), f2b: d(acc.f2b || 0, acc.f2bOpp || 0), f2bOpp: acc.f2bOpp || 0, postN: (acc.aggr || 0) + (acc.passive || 0)
    };
  }

  // session stats live on the game object: g.obs[seat] = accumulator
  function recordHand(g, rec) {
    g.obs = g.obs || {};
    const hs = PK.Engine.handStats(rec);
    for (const s in hs) { g.obs[s] = g.obs[s] || blank(); addHand(g.obs[s], hs[s], rec.bb); }
    return hs;
  }
  function observedBySeat(g) {
    const out = {};
    if (!g.obs) return out;
    for (const s in g.obs) out[s] = rates(g.obs[s]);
    return out;
  }

  // Style classification from rates. `label` and `term` are the player-type names taught in stage 5;
  // `plain` says the same thing in everyday words for screens shown before that stage.
  // Rock = tight-passive (plays few hands, rarely bets); Nit = extremely tight (plays almost nothing, rarely raises even then).
  const STYLES = {
    nit: { id: 'nit', label: 'Nit', plain: 'Very cautious', term: 'nit', desc: 'You play very few hands, fewer than 1 in 5. Safe but easy to read: opponents fold whenever you bet, so your good hands win only small pots. Add more hands from the late seats.' },
    tp: { id: 'tp', label: 'Rock', plain: 'Careful, but mostly calls', term: 'rock', desc: 'You pick good hands, then mostly check and call. Bet and raise them instead: players with worse hands then put more chips into a pot you win.' },
    tag: { id: 'tag', label: 'Tight-Aggressive', plain: 'Picky and assertive', term: 'tag', desc: 'You play few hands and bet and raise with them. Most coaches teach this style because it wins, and it is how this coach plays.' },
    lag: { id: 'lag', label: 'Loose-Aggressive', plain: 'Plays many hands, bets them hard', term: 'lag', desc: 'You play many hands and keep betting and raising. It wins chips when you bet at good moments, and loses them fast when you don\'t.' },
    station: { id: 'station', label: 'Calling Station', plain: 'Plays many hands, calls a lot', term: 'calling-station', desc: 'You play lots of hands and call too much. A call never makes anyone fold, so fold more weak hands and bet or raise the good ones.' },
    maniac: { id: 'maniac', label: 'Maniac', plain: 'Raises nearly everything', term: 'maniac', desc: 'You play most hands and raise lots of them. You win many small pots when others fold, but lose the big ones when someone with a strong hand calls. Play fewer hands.' },
    unknown: { id: 'unknown', label: 'Still reading you', plain: 'Still reading you', term: 'player-type', desc: 'Play a few more hands so the coach can read your style.' }
  };
  function styleOf(r, minHands = 15) {
    if (!r || r.hands < minHands) return STYLES.unknown;
    // VPIP bands follow PokerTracker's player types: nit under 18%, TAG 18-24%, LAG 25-35%, maniac 35%+.
    // Raising most hands played (PFR at least 60% of VPIP) marks aggressive; mostly calling marks passive.
    const tight = r.vpip < 0.18, loose = r.vpip >= 0.25, veryLoose = r.vpip >= 0.35;
    // with fewer than 5 bets, raises and calls after the flop, the aggression number means nothing: judge by the raises alone
    const afOK = r.postN == null || r.postN >= 5, afHigh = afOK && r.af >= 1.5;
    const raises = r.pfr >= r.vpip * 0.6, aggressive = raises && (afHigh || !afOK);
    if (tight) return raises || afHigh ? STYLES.nit : STYLES.tp;
    if (veryLoose) return raises ? STYLES.maniac : STYLES.station;
    if (loose) return aggressive ? STYLES.lag : STYLES.station;
    return aggressive || raises ? STYLES.tag : STYLES.tp;
  }

  PK.Stats = { blank, addHand, rates, recordHand, observedBySeat, styleOf, STYLES };
})();
