/* Built-in opponents: personality-driven decisions that work offline. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const C = PK.Cards, EQ = PK.Equity, R = PK.Reads, E = PK.Engine;

  const POS_FACTOR = { 'UTG': 0.55, 'UTG+1': 0.6, 'UTG+2': 0.66, 'LJ': 0.72, 'HJ': 0.85, 'CO': 1.05, 'BTN': 1.4, 'SB': 0.95, 'BB': 1.0 };
  const rnd = Math.random;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const proTable = g => !!(g && g.cfg && PK.Personas.skill && PK.Personas.skill(g.cfg.skill).pro);

  // Every pro has one small, steady habit, the way real regulars do, so they aren't perfectly predictable.
  // sticky: calls a little light on the river. spewy: bluffs the river a little too often. suited: opens extra suited hands.
  // cautious: folds a little too much to big bets. sizer: bets a bit bigger with strong hands and smaller with weak ones.
  const QUIRKS = ['sticky', 'spewy', 'suited', 'cautious', 'sizer'];
  function quirkOf(player) { const s = (player.persona && player.persona.name) || ''; let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return QUIRKS[x % QUIRKS.length]; }

  function params(player, g) {
    const A = PK.Personas.ARCHETYPES[player.persona && player.persona.archetype] || PK.Personas.ARCHETYPES.shark; // the human has no persona: read them as a solid regular
    const p = Object.assign({ id: A.id, f: 1, sizeVar: A.id === 'maniac' ? 2 : 0.4 }, A.params);
    // table temperament (the setup slider): shift the whole table's aggression, keeping each personality's shape
    const lvl = PK.Personas.aggro(g && g.cfg && g.cfg.aggro);
    let f = lvl.f, gm = lvl.g || 1;
    // Pros stay close to their best play whatever the table's mood: the setting moves them only a third as far
    if (proTable(g)) { f = 1 + (f - 1) / 3; gm = 1 + (gm - 1) / 3; }
    p.gamble = gm;
    p.sizeMul = 1 + (gm - 1) * 0.45;                               // bigger bets at wild tables
    p.shove = gm > 1 ? (gm - 1) * 0.25 * clamp(p.aggr * f, 0, 1) : 0; // chance a raise becomes all-in
    p.callLoose = 1 + (gm - 1) * 0.35;                             // >1: call big bets with less
    if (gm > 1) p.callDown = Math.min(0.95, p.callDown * (1 + (gm - 1) * 0.2));
    if (f !== 1) {
      p.f = f;
      if (f > 1) p.vpip = Math.min(0.85, p.vpip * (1 + (f - 1) * 0.5));
      p.pfr = Math.min(p.vpip * 0.95, p.pfr * f);
      p.threeBet = Math.min(0.4, p.threeBet * f);
      p.aggr = clamp(p.aggr * f, 0.05, 0.95);
      p.bluff = clamp(p.bluff * f, 0, 0.8);
      p.cbet = clamp(p.cbet * (0.5 + 0.5 * f), 0.1, 0.95);
      p.cr = clamp(p.cr * f, 0, 0.6);
      p.openSize = 2 + (p.openSize - 2) * f;
      p.sizeVar *= f;
      if (f < 1) p.limps = true; // gentler tables limp the hands they'd no longer raise
    }
    // Pros table: everyone plays near their best: little randomness, no limping, steady bet sizes
    if (proTable(g)) { p.pro = true; p.noise *= 0.4; p.cbet *= 0.8; /* their value bets and draws already make up much of their flop bets */ p.sizeVar = Math.min(p.sizeVar, 0.4); p.limps = false; p.quirk = quirkOf(player); if (p.id === 'lag' || p.id === 'trapper') p.callDown = Math.min(p.callDown, 0.44); }
    const tilt = player.tilt || 0;
    if (tilt > 0) {
      const t = Math.min(1, tilt / 3) * (p.pro ? 0.3 : 1); // pros barely tilt
      p.vpip = Math.min(0.85, p.vpip * (1 + 0.5 * t)); p.pfr = Math.min(0.7, p.pfr * (1 + 0.6 * t));
      p.aggr = Math.min(0.95, p.aggr + 0.15 * t); p.bluff = Math.min(0.8, p.bluff + 0.2 * t); p.callDown = Math.min(0.95, p.callDown + 0.1 * t);
    }
    return p;
  }

  // ---------- reading the other players ----------
  // How much each personality adjusts to what it has seen: good players a lot, weak ones barely (that is part of why they are weak).
  const ADAPT = { shark: 1, lag: 0.9, trapper: 0.65, maniac: 0.3, rock: 0.25, newbie: 0.15, station: 0.1 };
  // Weak players size bets by hand strength (big = strong, small = weak or unsure). Good players don't give that away.
  const SIZE_TELL = { newbie: 1, station: 0.8, rock: 0.6 };
  // Share of a hand's raw win chance it actually collects when calling a bet before the river (equity realization),
  // by hand kind: [nothing, weak pair, drawing, medium, strong, monster]. Draws keep theirs: their card can still come.
  const REALIZE = [0.65, 0.8, 1, 0.9, 1, 1];
  // How much each personality allows for that: good players fully, weak ones barely.
  const SKILL_R = { shark: 1, lag: 0.95, trapper: 0.9, rock: 0.75, maniac: 0.15, newbie: 0.3, station: 0 };
  // How readily each personality bets when everyone checks to them
  const STAB = { shark: 1.3, lag: 1.35, trapper: 0.7, maniac: 1.2, rock: 0.35, newbie: 0.3, station: 0.2 };
  const SKILL_STAB = P => (P.pro ? Math.max(1, STAB[P.id] || 1) : STAB[P.id] != null ? STAB[P.id] : 1);
  const first = n => String(n || 'They').split(' ')[0];

  // Share of `target`'s recent hands where they went all in before the flop (0 until it's happened at least 3 times).
  function shoveRate(g, target) {
    let dealt = 0, shoves = 0;
    for (const r of (g.history || []).slice(-15)) {
      const me = r.players.find(p => p.seat === target);
      if (!me) continue;
      dealt++;
      if (r.actions.some(a => a.st === 'preflop' && a.s === target && (a.ty === 'raise' || a.ty === 'bet') && a.to >= me.stack0 * 0.9)) shoves++;
    }
    return dealt >= 4 && shoves >= 3 ? shoves / dealt : 0;
  }
  // What `seat` has learned about `target` this session, as pushes in -1..1, already scaled by skill and by how much they've seen.
  function readOf(g, seat, target) {
    if (target == null || target < 0 || target === seat) return null;
    const me = g.players[seat], them = g.players[target];
    if (!me || !them) return null;
    const ad = proTable(g) ? 1 : ADAPT[me.persona && me.persona.archetype] != null ? ADAPT[me.persona.archetype] : 1;
    const acc = g.obs && g.obs[target];
    const out = { seat: target, name: first(them.name), folds: 0, sticky: 0, aggro: 0, tight: 0, raisesLight: 0, caught: 0, why: {} };
    if (acc) {
      const r = PK.Stats.rates(acc);
      const conf = clamp((r.hands - 6) / 24, 0, 1) * ad;
      const fbConf = clamp(((acc.f2bOpp || 0) - 2) / 10, 0, 1) * ad;   // how often they fold when bet into after the flop
      const sdConf = clamp((acc.sawFlop - 3) / 10, 0, 1) * ad;
      const afConf = clamp((acc.aggr + acc.passive - 4) / 14, 0, 1) * ad;
      // folding to bets is the direct signal; reaching showdown often only means "sticky" if they don't fold when bet into
      out.folds = clamp((r.f2b - 0.45) / 0.25, -1, 1) * fbConf;
      // what counts as loose depends on the table size: good players play about 1 hand in 4 at six seats,
      // around 1 in 6 at nine, and most hands heads-up, where the blinds come round every hand
      const seats = g.players.filter(p => p.stack > 0 || p.isHuman).length, ts = seats <= 2 ? 2 : seats <= 4 ? 1.45 : seats <= 6 ? 1 : 0.8;
      out.sticky = clamp((0.4 - r.f2b) / 0.25, -1, 1) * fbConf * 0.7 + clamp((r.vpip - 0.3 * ts) / (0.2 * ts), -1, 1) * conf * 0.3;
      if (fbConf < 0.3) out.sticky += clamp((r.wtsd - 0.28) / 0.17, -1, 1) * sdConf * 0.3;
      out.aggro = clamp((r.af - 1.6) / 1.8, -1, 1) * afConf;
      out.tight = clamp((0.24 * ts - r.vpip) / (0.1 * ts), -1, 1) * conf;
      out.raisesLight = clamp((r.pfr - 0.16 * ts) / (0.14 * ts), -1, 1) * conf;
      out.r = r;
    }
    // a bluff shown down is remembered by everyone, good or bad, for a while
    const im = g.image && g.image[target];
    if (im && g.handNo - im.hand <= 15) out.caught = clamp(1 - (g.handNo - im.hand) / 16, 0, 1) * Math.max(0.5, ad);
    return out;
  }
  // Short reasons a bot gives in its thoughts, so the learner can see the read behind a move.
  function readWhy(rd, kind) {
    if (!rd) return '';
    const n = rd.name, you = n === 'You'; // the learner's default name: say it to them directly
    const v = (it, them) => (you ? it : them);
    const lines = {
      folds: `${n} ${v('have', 'has')} folded to most bets after the flop this session.`,
      sticky: `${n} ${v('call', 'calls')} bets a lot and rarely ${v('fold', 'folds')}, so a bluff won't work, but a good hand gets paid.`,
      aggro: `${n} ${v('bet and raise', 'bets and raises')} a lot, often with weak hands, so this bet doesn't have to mean much.`,
      passive: `${n} hardly ever ${v('bet', 'bets')} without a good hand.`,
      tight: `${n} ${v('play', 'plays')} very few hands and usually ${v('fold', 'folds')}.`,
      loose: `${n} ${v('raise', 'raises')} a lot of weak hands.`,
      tightRaiser: `${n} ${v('play', 'plays')} very few hands, so this raise means a strong one.`,
      caught: `${n} ${v('were', 'was')} caught bluffing a few hands ago.`
    };
    return ' ' + (lines[kind] || '');
  }

  function sizeTo(L, frac) { // bet/raise to, as fraction of pot
    let to;
    if (L.isBet) to = Math.round(L.pot * frac);
    else to = Math.round(L.currentBet + (L.pot + L.toCall) * frac);
    return clamp(to, L.minTo, L.maxTo);
  }

  function decide(g, seat) {
    const h = g.hand, L = E.legal(g), player = g.players[seat], hp = h.players[seat];
    const P = params(player, g);
    const hole = hp.hole, bb = g.bb;
    const noise = 1 + (rnd() - 0.5) * 0.5 * P.noise;
    const liveOpp = h.players.filter(x => x && !x.folded && x.seat !== seat).length;
    const res = h.street === 'preflop' ? preflop(g, h, L, player, P, hole, noise, liveOpp) : postflop(g, h, L, player, P, hole, noise, liveOpp);
    // final legality
    if ((res.type === 'bet' || res.type === 'raise') && !L.canRaise) res.type = L.canCall ? 'call' : 'check';
    if (res.type === 'fold' && L.canCheck) res.type = 'check';
    if ((res.type === 'bet' || res.type === 'raise')) {
      if (h.street !== 'preflop' && P.sizeMul !== 1 && res.to) res.to = L.currentBet + (res.to - L.currentBet) * P.sizeMul;
      // wild tables: some raises become all-ins. The deeper the stacks, the rarer: risking 100 big blinds on a whim is rare even at a wild table.
      const effBB = Math.min(L.maxTo, Math.max(...h.players.filter(x => x && !x.folded && x.seat !== seat).map(x => x.bet + g.players[x.seat].stack))) / bb;
      if (P.shove && (h.street !== 'preflop' || h.raisesThisStreet >= 1) && rnd() < P.shove * clamp(40 / effBB, 0.15, 1)) { res.to = L.maxTo; res.thought = (res.thought || '') + ' Wild table: I\'m putting it all in.'; }
      res.to = clamp(Math.round(res.to || L.minTo), L.minTo, L.maxTo);
      // if it leaves a tiny stack behind, just shove
      if (L.maxTo - res.to < L.pot * 0.25) res.to = L.maxTo;
    }
    // how long they think. Weak players give it away (snap folds, long thinks on close calls, quick when strong);
    // good players take about the same time whatever they hold.
    const tell = P.pro ? 0 : SIZE_TELL[P.id] || 0;
    let think = res.think || 1;
    if (res.type === 'fold' && h.street === 'preflop' && !h.raisesThisStreet) think = 0.45;
    else if (res.type === 'check' && !res.think) think = 0.7;
    if (res.type === 'allin' || (res.to && res.to >= L.maxTo)) think = Math.max(think, 1.4);
    res.think = 1 + (think - 1) * (0.25 + 0.75 * tell);
    if (res.thought) res.thought = res.thought.trim().replace(/^[a-z]/, c => c.toUpperCase());
    return res;
  }

  function preflop(g, h, L, player, P, hole, noise, liveOpp) {
    const bb = g.bb, pos = h.pos[player.seat];
    const cls = C.handClass(hole[0], hole[1]);
    const hp = EQ.percentile(cls);
    const n = h.order.length;
    const tsf = clamp(1 + (6 - n) * 0.09, 0.85, 1.45);
    const pf = (POS_FACTOR[pos] || 1) * tsf * (n === 2 ? 1.5 : 1);
    const raises = h.raisesThisStreet;
    const limpers = h.actions.filter(a => a.street === 'preflop' && a.type === 'call').length;
    const stackBB = (L.stack + L.myBet) / bb;
    const toCallBB = L.toCall / bb;
    // a bet bigger than my stack: I only call what I have, and the excess goes back to the bettor
    const required = L.callAmt / (L.pot - (L.toCall - L.callAmt) + L.callAmt || 1);
    const name = C.className(cls);
    const stealPos = ['CO', 'BTN', 'SB'].includes(pos);
    const seatName = p => (PK.Pos ? PK.Pos.the(p, false) : p); // "the hijack (HJ)"

    // short stack (12 big blinds or less): real players stop raising small and either go all in or fold
    if (stackBB <= 12 && L.canRaise && (raises === 0 || (raises === 1 && L.toCall < L.stack * 0.45))) {
      const deep = Math.sqrt(12 / Math.max(3, stackBB));
      const shoveT = clamp((raises === 0 ? P.pfr * pf * 1.6 : P.threeBet * 2.2) * deep * noise, 0.04, raises === 0 ? 0.6 : 0.3);
      if (hp <= shoveT) return { type: 'allin', to: L.maxTo, think: 1.2, thought: `I only have ${Math.round(stackBB)} big blinds left. Too few to raise and fold later, so with ${name} I put it all in.` };
      if (raises === 0 && !L.canCheck) return { type: 'fold', thought: `Only ${Math.round(stackBB)} big blinds left, so I wait for a hand good enough to put them all in. ${name} isn't.` };
    }

    if (raises === 0) {
      // the blinds still to act: if they fold a lot, raise more hands to take their forced bets
      let steal = 1, bbRead = null;
      if (stealPos) {
        const bbSeat = Object.keys(h.pos).find(s => h.pos[s] === 'BB');
        bbRead = readOf(g, player.seat, bbSeat != null ? +bbSeat : -1);
        if (bbRead) steal = 1 + 0.45 * bbRead.tight - 0.15 * Math.max(0, bbRead.sticky);
      }
      // folded to the small blind: shark and trapper Pros raise some hands and just call with others, as solved play does
      // (Simple GTO, six players, 100 big blinds: raise 35.8%, call 14.6%); the LAG raises or folds
      const sbMix = P.pro && pos === 'SB' && P.id !== 'lag' && !limpers && n > 2;
      const tf = P.id === 'trapper' ? 0.9 : 1;
      // the big blind after limps: one rule shared with the coach (see Reads.bbRaiseOverLimp)
      const bbIso = P.pro && pos === 'BB' && limpers && L.canCheck ? R.bbRaiseOverLimp(h, player.seat).pct : null;
      const base = P.pro ? (sbMix ? 0.358 * tf : bbIso != null ? bbIso * (P.id === 'lag' ? 1.3 : tf) : R.rfiPct(pos, n) * (P.id === 'lag' ? 1.35 : tf)) * noise : P.pfr * pf * noise * 1.3;
      const openT = base * steal * (P.quirk === 'suited' && cls.length === 3 && cls[2] === 's' ? 1.2 : 1), limpT = P.vpip * pf * noise * 1.25;
      if (hp <= openT) {
        if (bbRead && bbRead.tight > 0.3 && hp > base) {
          const size = (P.openSize + (rnd() - 0.5) * P.sizeVar + limpers) * bb;
          return { type: 'raise', to: Math.round(size), thought: `${name} is a bit weak to raise from ${seatName(pos)}, but the big blind will probably fold.${readWhy(bbRead, 'tight')}` };
        }
        const size = (P.openSize + (rnd() - 0.5) * P.sizeVar + limpers) * bb;
        return { type: 'raise', to: Math.round(size), thought: `${name} is strong enough to ${limpers ? `raise ${limpers === 1 ? 'the player who just called' : `the ${limpers} players who just called`}` : 'raise first'} from ${seatName(pos)}.` };
      }
      if (sbMix && hp <= 0.504 * tf * noise) return { type: 'call', thought: `${name}: from the small blind I just call. Half a big blind more to see the flop is cheap.` };
      if (L.canCheck) return { type: 'check', thought: `${name}: I'm the big blind and nobody raised, so I see the flop for free.` };
      if (hp <= limpT && (P.limps || pos === 'SB') && !P.pro) return { type: 'call', thought: `${name}: I'll just call the big blind and see the flop.` };
      return { type: 'fold', thought: `${name} isn't worth playing from ${seatName(pos)}.` };
    }

    // facing a raise
    const allInPressure = L.toCall >= L.stack * 0.45 || L.maxTo <= L.currentBet;
    if (allInPressure) {
      // estimate the aggressor's range and compare equity to the price
      const agg = h.lastAggressor;
      const aggP = agg >= 0 ? params(g.players[agg], g) : P;
      // what I've seen them raise with counts too: someone who goes all in every hand isn't shoving only strong hands
      const seen = agg >= 0 && g.obs && g.obs[agg] ? PK.Stats.rates(g.obs[agg]) : null;
      const ad = proTable(g) ? 1 : ADAPT[P.id] != null ? ADAPT[P.id] : 1;
      // all-ins stand out: a player who has shoved three of their last few hands gets noticed long before 12 hands
      const sr = agg >= 0 ? shoveRate(g, agg) : 0;
      const seenPfr = Math.max(seen && seen.hands >= 12 ? seen.pfr : 0, sr);
      const aggPfr = seenPfr > aggP.pfr ? aggP.pfr + (seenPfr - aggP.pfr) * ad : aggP.pfr;
      // a re-raise all in is normally much stronger than a first raise, but not from someone who shoves nearly every hand
      const shoveRange = EQ.rangeBetween(0, clamp(Math.max(aggPfr * (raises >= 2 ? 0.45 : 0.9), sr * ad * 0.95), 0.03, aggPfr > aggP.pfr ? 1 : 0.6));
      // anyone who already called the big bet is in too, with a strong hand of their own: I have to beat all of them
      const callers = h.players.filter(x => x && !x.folded && x.seat !== player.seat && x.seat !== agg && x.bet >= L.currentBet * 0.6 && x.bet > bb * 3);
      const opps = [{ range: shoveRange }].concat(callers.map(x => ({ range: EQ.rangeBetween(0, clamp(0.1 * params(g.players[x.seat], g).callLoose, 0.04, 0.2)) })));
      const r = EQ.simulate(hole, [], opps, { iters: 1500, maxMs: 40 });
      // loose players call a little short of the price; nobody gambles like that against two players already in
      const need = callers.length ? required : required * (1.05 - P.callDown * 0.2) / P.callLoose;
      const vs = callers.length ? `${name} wins about ${Math.round(r.equity * 100)}% against the raiser and the ${callers.length === 1 ? 'player who already called' : callers.length + ' players who already called'}.` : `${name} wins about ${Math.round(r.equity * 100)}% of the time against the hands they'd likely do this with.`;
      if (r.equity >= need) return { type: hp < 0.03 && L.canRaise ? 'allin' : 'call', to: L.maxTo, thought: r.equity >= required ? `${vs} I only need ${Math.round(required * 100)}% to break even, so I call.` : required - r.equity < 0.015 ? `${vs} That's about the ${Math.round(required * 100)}% I need, so I call.` : required - r.equity < 0.06 ? `${vs} That's a little short of the ${Math.round(required * 100)}% I need, but I'm feeling lucky. I call.` : `${vs} That's well short of the ${Math.round(required * 100)}% I need, but I'm gambling. I call.` };
      return { type: 'fold', thought: Math.round(r.equity * 100) >= Math.round(required * 100) ? `${vs} That's only just short of the ${Math.round(required * 100)}% calling needs. Fold.` : `${vs} Calling needs ${Math.round(required * 100)}%. Fold.` };
    }

    const inPos = R.inPosition(h, player.seat);
    const priceF = clamp(3 / Math.max(1, toCallBB), 0.55, 1.6) * (pos === 'BB' ? 1.35 : 1);
    if (raises === 1 && P.pro && pos === 'SB' && R.preflopLine(h, player.seat) === 'limp') {
      if (hp <= 0.43 * noise && stackBB > toCallBB * 3) return { type: 'call', thought: `${name}: I already called, so seeing the flop costs only a little more. I call.` };
      return { type: 'fold', thought: `${name} was worth a cheap look, but not a raise. Fold.` };
    }
    if (raises === 1) {
      const raiserPos = h.pos[h.lastAggressor];
      const lateRaiser = ['CO', 'BTN', 'SB'].includes(raiserPos);
      // a raiser who raises lots of hands gets re-raised and called more; a very tight one gets respect
      const rd = readOf(g, player.seat, h.lastAggressor);
      const light = rd ? rd.raisesLight - 0.6 * Math.max(0, rd.tight) : 0;
      const tb = P.threeBet * 0.7 * (lateRaiser ? 1.45 : 1) * noise * (inPos ? 1.1 : 0.9) * (1 + 0.6 * light);
      // pros call with a share of the hands the raiser likely holds (as the coach teaches); others go by how loose they are
      const callT = (P.pro ? (pos === 'BB' ? R.bbDefendPct(raiserPos, n, toCallBB) * (P.id === 'lag' ? 1.12 : P.id === 'trapper' ? 1.05 : 1) : R.rfiPct(raiserPos, n) * (inPos ? 0.55 : 0.4) * (P.id === 'lag' ? 1.3 : P.id === 'trapper' ? 1.1 : 1))
        : P.vpip * 0.75 * priceF * (lateRaiser ? 1.25 : 0.85)) * noise * (1 + 0.35 * light);
      const baseTb = tb / (1 + 0.6 * light), baseCall = callT / (1 + 0.35 * light);
      if (hp <= tb) {
        const mult = inPos ? 3 : 3.8;
        const note = light > 0.25 && hp > baseTb ? readWhy(rd, 'loose') : '';
        return { type: 'raise', to: Math.round(L.currentBet * mult + limpers * bb), thought: `${name} is strong enough to re-raise a raise from ${seatName(raiserPos)}.${note}` };
      }
      const suited = cls.length === 3 && cls[2] === 's';
      if (suited && hp > tb && hp < 0.4 && rnd() < P.bluff * 0.18 && L.canRaise) {
        return { type: 'raise', to: Math.round(L.currentBet * (inPos ? 3 : 3.8)), thought: `${name}: re-raising to make them fold. If they call, it can still make a flush.` };
      }
      if (hp <= callT && stackBB > toCallBB * 3) return { type: 'call', think: Math.abs(hp - callT) < 0.04 ? 1.5 : 1, thought: `${name} is good enough to call the raise${pos === 'BB' ? ': my big blind is already in, so it costs me less' : ''}.${light > 0.25 && hp > baseCall ? readWhy(rd, 'loose') : ''}` };
      return { type: 'fold', think: hp < baseCall * 1.15 ? 1.4 : 0.8, thought: `${name} is too weak to call a raise from ${seatName(raiserPos)}.${light < -0.25 && hp <= baseCall ? readWhy(rd, 'tightRaiser') : ''}` };
    }
    // facing 3-bet or more
    let fourT = P.threeBet * 0.32 * noise, callT = (P.pro ? Math.min(P.threeBet, 0.07) : P.threeBet) * 0.95 * priceF * noise;
    if (P.pro && raises === 2 && R.preflopLine(h, player.seat) === 'open') {
      const w = R.threeBetWidth(g.obs && g.obs[h.lastAggressor] ? PK.Stats.rates(g.obs[h.lastAggressor]) : null);
      callT = R.vs3betContinue(w, pos, n).pct * noise; fourT = 0.026;
    }
    if (hp <= fourT) {
      const to = L.currentBet * 2.3;
      return { type: 'raise', to: to > L.maxTo * 0.4 ? L.maxTo : Math.round(to), thought: hp <= 0.03 ? `${name} is one of my very best hands: re-raising again.` : `${name} is strong enough to re-raise again here.` };
    }
    if (hp <= callT) return { type: 'call', thought: `${name}: strong enough to call the re-raise.` };
    return { type: 'fold', thought: `${name} isn't strong enough to call a re-raise.` };
  }

  // "top pair (tens) with a strong kicker (my other card, the king)", "a set", "flush": a phrase that fits "with ___ I win"
  function handPhrase(info) {
    const d = info.detail || info.name, bare = d.replace(/\([^)]*\)/g, '');
    // hands the board makes for everyone: say what I really have
    const own = (d.match(/your own best card is an? (\w+)/) || [])[1];
    if (/^The \w+ is on the board/.test(d) && own) return `nothing but ${/^[aeiou]/i.test(own) ? 'an' : 'a'} ${own.toLowerCase()}`;
    if (/^Both pairs are on the board/.test(d)) return "only the board's two pairs";
    if (/^Both \w+ are on the board/.test(d)) return own ? `only the board's pair and ${/^[aeiou]/i.test(own) ? 'an' : 'a'} ${own.toLowerCase()}` : "only the board's pair";
    if (/^All three are on the board/.test(d)) return "only the board's three of a kind";
    if (/^The five board cards/.test(d)) return 'only the hand the board makes';
    const sentence = /:|, so |, but |, though |\b(is|are)\b/.test(bare);
    let out = d;
    if (sentence) {
      const head = bare.split(':')[0].trim();
      out = head && head.split(' ').length <= 4 && !/,|\b(is|are|so|very)\b/i.test(head) ? head : info.name;
    }
    return out.toLowerCase().replace(/\byour\b/g, 'my').replace(/\byou (pair|have|hold)\b/g, 'I $1').replace(/\byou\b/g, 'me');
  }

  function postflop(g, h, L, player, P, hole, noise, liveOpp) {
    const seat = player.seat;
    const info = C.classify(hole, h.board);
    const tex = C.texture(h.board);
    const obs = PK.Stats ? PK.Stats.observedBySeat(g) : null;
    const eqR = R.equityVsField(h, seat, hole, obs, { iters: 1500, maxMs: 40, table: { pro: proTable(g), aggro: g.cfg && g.cfg.aggro } });
    let eq = eqR.equity;
    let pct = Math.round(eq * 100);
    const street = h.street, river = street === 'river';
    const wasAggressor = h.preflopRaiser === seat;
    const required = L.callAmt / (L.pot - (L.toCall - L.callAmt) + L.callAmt || 1); // only what I can match counts
    // chips that could still be bet after this call: none if it puts me (or every other live player) all in
    const behindAfter = Math.min(L.stack - L.callAmt, Math.max(0, ...h.players.filter(x => x && x.seat !== seat && !x.folded && !x.allIn).map(x => g.players[x.seat].stack - (L.currentBet - x.bet))));
    const wet = tex.wetness >= 2.5;
    const valueSize = (wet ? 0.7 : 0.55) + (rnd() - 0.5) * 0.15 + (P.id === 'maniac' ? 0.3 * rnd() : 0);
    const draw = info.drawLevel >= 2;
    const winTag = () => desc.endsWith(')') ? `, about ${pct}% to win` : ` (${pct}% to win)`;
    const desc = handPhrase(info); // hand details are written to the player as sentences; bots think in first person, in a short phrase
    const stackBB = L.stack / g.bb;
    const tell = P.pro ? (P.quirk === 'sizer' ? 0.3 : 0) : SIZE_TELL[P.id] || 0;
    // bet size: good players use one size whatever they hold; weak ones bet big when strong and small when not
    const sized = (frac, strength) => sizeTo(L, frac + tell * (strength === 'strong' ? 0.3 : strength === 'weak' ? -0.25 : -0.1));

    if (L.canCheck) {
      // who would face this bet: read them if it's one player
      const others = h.players.filter(x => x && !x.folded && x.seat !== seat);
      const rd = liveOpp === 1 ? readOf(g, seat, others[0].seat) : null;
      const folds = rd ? Math.max(rd.folds, -rd.sticky * 0.5) : 0, sticky = rd ? Math.max(0, rd.sticky) : 0;
      const bluffMul = clamp(1 + 0.9 * folds - 0.9 * sticky, 0.1, 2.2);
      if (eq >= 0.72 || info.made >= 5) {
        const slow = P.slowplay * (rd ? 1 + 0.8 * Math.max(0, rd.aggro) - 0.6 * sticky : 1);
        if (!river && rnd() < slow) return { type: 'check', thought: `${desc}${winTag()}: checking to hide it, hoping they bet.${rd && rd.aggro > 0.3 ? readWhy(rd, 'aggro').replace(', so this bet doesn\'t have to mean much', ', so they will probably bet for me') : ''}` };
        return { type: 'bet', to: sized(valueSize + 0.2 * sticky, 'strong'), thought: `${desc}, about ${pct}% to win: betting so worse hands pay me.${sticky > 0.3 ? readWhy(rd, 'sticky') : ''}` };
      }
      if (eq >= 0.55 && rnd() < (P.aggr * 0.85 + (P.pro ? 0.25 : 0)) * noise * (1 + 0.4 * sticky)) return { type: 'bet', to: sized(0.5 + rnd() * 0.15 + 0.1 * sticky, 'medium'), thought: `${desc} is probably winning, about ${pct}%: betting so worse hands pay, and hands hoping for a card must pay to see it.${sticky > 0.3 ? readWhy(rd, 'sticky') : ''}` };
      // against someone who calls everything, even a medium hand is worth a bet
      if (sticky > 0.35 && eq >= 0.45 && rnd() < sticky * ADAPT_OF(P)) return { type: 'bet', to: sized(0.45, 'medium'), thought: `${desc}${winTag()}: normally I'd check, but ${rd.name} calls with worse hands.` };
      if (draw && !river && rnd() < (P.bluff + 0.22 * P.f) * bluffMul) return { type: 'bet', to: sized(0.55 + rnd() * 0.15, 'weak'), thought: `I need one more card for a strong hand (${pct}% to win). Betting: they may fold now, or my card may come.${folds > 0.3 ? readWhy(rd, 'folds') : ''}` };
      if (wasAggressor && street === 'flop' && liveOpp <= 2 && rnd() < P.cbet * (tex.label === 'dry' ? 1.1 : 0.8) * clamp(1 + 0.5 * folds - 0.5 * sticky, 0.3, 1.5)) return { type: 'bet', to: sized(tex.label === 'dry' ? 0.33 : 0.5, eq >= 0.5 ? 'medium' : 'weak'), thought: `I raised before the flop, so I keep betting: they may fold${tex.label === 'dry' ? ', since cards this spread out rarely help anyone' : ''}.${folds > 0.3 ? readWhy(rd, 'folds') : ''}` };
      // a second bet on the turn after betting the flop: many hands that called once can't take another bet
      const bs = liveOpp === 1 && eq < 0.55 ? R.barrelSpot(h, seat) : null;
      if (bs && rnd() < (P.pro ? (bs.scare || eq >= 0.25 ? 0.6 : 0.2) : P.bluff * (bs.scare ? 0.6 : 0.3)) * bluffMul) return { type: 'bet', to: sized(0.55 + rnd() * 0.15, 'weak'), thought: bs.scare ? `They called my bet on the flop, but this ${C.RANK_NAME ? C.RANK_NAME[bs.rank].toLowerCase() : 'card'} is a card my bets say I could have. Betting again: many hands that called once fold now.` : `They called my bet on the flop. Betting again: many hands that called once can't take a second bet, and I still win ${pct}% if they call.` };
      if (P.pro && river && liveOpp === 1 && eq < 0.25 && rnd() < (P.quirk === 'spewy' ? 0.4 : 0.26) * bluffMul) return { type: 'bet', to: sized(0.66 + rnd() * 0.15, 'weak'), thought: `Bluff: my hand can't win if they call, so a bet is my only way to win this pot. I bet the same size I bet strong hands with, so they can't tell which this is.${folds > 0.3 ? readWhy(rd, 'folds') : ''}` };
      // everyone checked to me: nobody showed strength, so a bet often takes the pot. Good players do this a lot, weak ones rarely.
      const allChecked = others.every(x => hasChecked(h, x.seat));
      if (allChecked && !(wasAggressor && street === 'flop') && liveOpp <= 2 && eq < (river && P.pro ? 0.25 : 0.55) && rnd() < (P.bluff * 0.9 + 0.1) * SKILL_STAB(P) * (liveOpp === 2 ? 0.5 : 1) * bluffMul) return { type: 'bet', to: sized(0.4 + rnd() * 0.2, 'weak'), thought: `${liveOpp === 1 ? 'They checked' : 'Both players checked'}, so nobody showed a hand they like. I'd win only ${pct}% if it went to the end, but a small bet may take the pot right now.${folds > 0.3 ? readWhy(rd, 'folds') : ''}` };
      if (eq < 0.3 && liveOpp === 1 && rnd() < P.bluff * 0.45 * noise * bluffMul) return { type: 'bet', to: sized(0.6 + rnd() * 0.25, 'weak'), thought: `Bluff: I win only ${pct}% if they call, but they might fold.${folds > 0.3 ? readWhy(rd, 'folds') : ''}` };
      return { type: 'check', thought: `${desc}${winTag()}: checking.${sticky > 0.4 && eq < 0.45 ? readWhy(rd, 'sticky') : ''}` };
    }

    // facing a bet: how much does a bet from this player mean?
    const rd = readOf(g, seat, h.lastAggressor);
    const loosen = rd ? clamp(0.2 * rd.aggro + 0.15 * rd.caught, -0.2, 0.3) : 0; // >0: their bets mean less, so call more
    let threshold = required * (1.08 - P.callDown * 0.38) / P.callLoose * (1 - loosen);
    const base0 = threshold / (1 - loosen);
    if (!draw && behindAfter > 0) threshold *= P.pro ? (street === 'flop' ? 1.12 : street === 'turn' ? 1.08 : 1.04) : street === 'flop' ? 1.18 : street === 'turn' ? 1.1 : 1.02; // more streets to pay off
    const implied = draw && !river && stackBB > 25, tiny = L.toCall <= L.pot * 0.12;
    if (implied) threshold -= 0.06; // implied odds
    if (tiny) threshold *= 0.6;
    if (P.id === 'station' && !P.pro) threshold *= 0.7; // hates folding: calls with any piece of the board
    if (P.quirk === 'sticky' && river) threshold *= 0.9;
    if (P.quirk === 'cautious' && required > 0.33) threshold *= 1.07;
    const canRaise = L.canRaise;
    // raise sizes after the flop: a multiple of the bet, but never less than about 70% of the pot, so a tiny bet can't make the raise tiny too
    const rz = k => Math.round(Math.max(L.currentBet * k, L.currentBet + (L.pot + L.toCall) * 0.7));
    if (canRaise && (eq >= (P.pro ? 0.62 : 0.72) || info.made >= 5) && rnd() < P.aggr * 0.75 + (P.pro ? 0.2 : 0) + (h.raisesThisStreet === 0 ? 0 : -0.25)) {
      return { type: 'raise', to: rz(2.6 + rnd() * 0.6), thought: `${desc}${winTag()}: raising so worse hands put in more.` };
    }
    if (canRaise && draw && !river && h.raisesThisStreet <= 1 && rnd() < P.bluff * 0.35 + (P.pro ? 0.12 : 0)) {
      return { type: 'raise', to: rz(2.8), thought: `Raising with a hand that needs one more card (${pct}% to win): they may fold, or my card may come.` };
    }
    if (canRaise && P.cr > 0 && hasChecked(h, seat) && eq >= 0.6 && rnd() < P.cr) {
      return { type: 'raise', to: rz(3), thought: `I checked ${desc} hoping they'd bet, and they did. Now I raise.` };
    }
    if (P.pro && canRaise && hasChecked(h, seat) && liveOpp === 1 && !river && (draw ? rnd() < 0.3 : eq < 0.3 && rnd() < 0.08)) {
      return { type: 'raise', to: rz(3), thought: draw ? 'Check-raising with a hand that needs one more card: they may fold now, and if not, my card may come.' : 'Check-raise bluff: if my check-raises always meant a strong hand, they could safely fold to every one.' };
    }
    // Equity you can actually collect: before the river, a weak hand that calls now faces more bets later and often
    // has to fold before the cards are shown, so it wins less than its raw share. Out of position it's worse.
    // Good players allow for this; weak players mostly don't, which is part of why they pay off good hands.
    const bk = EQ.bucket(hole[0], hole[1], h.board);
    const realize = river || behindAfter <= 0 ? 1 : 1 - (1 - REALIZE[bk]) * clamp(required / 0.3, 0.5, 1) * (P.pro ? 1 : SKILL_R[P.id] != null ? SKILL_R[P.id] : 1) * (R.inPosition(h, seat) ? 0.75 : 1);
    eq = eq * realize;
    pct = Math.round(eq * 100);
    const later = realize < 0.9 ? ', counting the bets still to come that could make me fold first' : '';
    const close = Math.abs(eq - threshold) < 0.06 ? 1.7 : 1;
    // even pros misjudge the closest spots now and then
    if (P.pro && Math.abs(eq - threshold) < 0.035 && rnd() < 0.15) return eq >= threshold
      ? { type: 'fold', think: 1.8, thought: `I win about ${pct}%${later}, right at the ${Math.round(threshold * 100)}% I'd want to call. Too close; I don't like it. Folding.` }
      : { type: 'call', think: 1.8, thought: `I win about ${pct}%${later}, a hair short of the ${Math.round(threshold * 100)}% I'd want to call. Close enough; I'll pay to see it.` };
    if (eq >= threshold) {
      const note = eq < base0 && rd ? readWhy(rd, rd.caught > 0.3 ? 'caught' : 'aggro') : '';
      const need = Math.round(required * 100);
      if (pct >= need) return { type: 'call', think: close, thought: `Calling pays off if I win ${need}% of the time; with ${desc} I win about ${pct}%${later}, so I call.${note}` };
      // calling below the price: say the real reason
      const why = implied ? 'but if my card comes, they can pay me more on the later bets' : tiny ? 'but the bet is small, and folding to every small bet lets anyone steal the pot'
        : note ? 'but' + note.replace(/\.$/, '').replace(/^ You\b/, ' you') : P.id === 'station' ? (info.made >= 1 ? "but I hate folding once I've hit something" : 'but I hate folding') : P.pro ? 'but if I folded this often, they could bet with anything' : 'but I don\'t like folding';
      return { type: 'call', think: close, thought: `${desc} wins about ${pct}%${later}, ${need - pct <= 1 ? 'about' : 'a bit short of'} the ${need}% this call needs, ${why}. I call.` };
    }
    const smallBet = required <= 0.25; // against small bets, folding everything weak lets any bet win, so pros defend wider
    if (P.pro && (bk >= 1 || smallBet) && eq >= threshold * (smallBet ? 0.6 : 0.72) && rnd() < (smallBet ? 0.16 : 0.08)) return { type: 'call', think: 1.4, thought: `${desc} wins about ${pct}%, ${eq >= threshold * 0.85 ? "a little short of" : "short of"} the ${Math.round(required * 100)}% this call needs. But if I always folded here, they could bet with anything${smallBet ? ", and a bet this small needs only a few folds to pay" : ""}, so I call some of the time.` };
    if (canRaise && liveOpp === 1 && (!river || P.pro) && rnd() < P.bluff * (P.pro ? 0.32 : 0.06) * (rd ? clamp(1 + rd.folds, 0.3, 2) : 1)) return { type: 'raise', to: rz(2.7), thought: `Bluff raise: acting strong so they fold.` };
    const note = eq >= base0 && rd ? readWhy(rd, 'passive') : '';
    return { type: 'fold', think: close, thought: pct >= Math.round(required * 100) ? `${desc} wins about ${pct}%${later}, only just short of the ${Math.round(required * 100)}% this call needs. Folding.${note}` : `${desc} wins about ${pct}%${later}, but calling needs ${Math.round(required * 100)}%. Folding.${note}` };
  }

  function ADAPT_OF(P) { return P.pro ? 1 : ADAPT[P.id] != null ? ADAPT[P.id] : 1; }
  function hasChecked(h, seat) { return h.actions.some(a => a.street === h.street && a.seat === seat && a.type === 'check'); }

  // after a hand: update tilt and choose a line to say
  function afterHand(g, rec) {
    const lines = [];
    // a player who bet or raised on the river and then showed a weak losing hand was caught bluffing: the whole table remembers
    if (rec.result.showdown) {
      const winners = new Set(rec.result.pots.flatMap(p => p.winners));
      for (const sh of rec.result.shown) {
        if (winners.has(sh.seat)) continue;
        const riverAgg = rec.actions.some(a => a.st === 'river' && a.s === sh.seat && (a.ty === 'bet' || a.ty === 'raise'));
        const pl = rec.players.find(p => p.seat === sh.seat);
        if (riverAgg && pl && C.classify(pl.hole, rec.board).made <= 1) { g.image = g.image || {}; g.image[sh.seat] = { hand: g.handNo }; }
      }
    }
    for (const p of rec.players) {
      const pl = g.players[p.seat];
      if (pl.isHuman) continue;
      const net = rec.result.net[p.seat] || 0;
      pl.tilt = Math.max(0, (pl.tilt || 0) - 0.5);
      if (net < -25 * rec.bb) pl.tilt += 2;
      const A = PK.Personas.ARCHETYPES[pl.persona.archetype];
      const chance = A.params.talk;
      if (net > 15 * rec.bb && rnd() < chance + 0.3) lines.push({ seat: p.seat, text: PK.Personas.talk(A.id, 'win') });
      else if (net < -20 * rec.bb && rnd() < chance + 0.2) lines.push({ seat: p.seat, text: PK.Personas.talk(A.id, 'lose') });
    }
    return lines.slice(0, 2);
  }

  function actionLine(player, type, L) {
    const A = PK.Personas.ARCHETYPES[player.persona.archetype];
    if (rnd() > A.params.talk * 0.6) return '';
    if (type === 'allin') return PK.Personas.talk(A.id, 'allin');
    if ((type === 'raise' || type === 'bet') && L && L.pot > 20 * L.bb) return PK.Personas.talk(A.id, 'bigBet');
    if (type === 'fold' && rnd() < 0.3) return PK.Personas.talk(A.id, 'fold');
    return '';
  }

  PK.Bots = { decide, afterHand, actionLine, params, readOf, handPhrase };
})();
