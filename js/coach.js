/* The coach: analyzes your decision point, recommends a play, explains it at your level, grades what you did,
   and generates quick checks. Pure logic, no DOM. Explanations use [[term-id|text]] markup for glossary links.

   House rules for every explanation:
   - Strength is always judged for THIS spot ("strong in general, but against a raise from UTG…"), never in a vacuum.
   - Every number comes in plain words ("about 1 in 3") and says how it was worked out (a.how).
   - Every grade says why, with the numbers that decided it. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const C = PK.Cards, EQ = PK.Equity, R = PK.Reads, E = PK.Engine;
  const pct = x => Math.round(x * 100) + '%';
  const chips = x => Math.round(x).toLocaleString();
  const top = x => `top ${Math.max(1, Math.round(x * 100))}%`;
  const bbs = x => { const v = Math.round(x * 10) / 10; return `${v % 1 ? v.toFixed(1) : v} big blind${v === 1 ? '' : 's'}`; };
  const chipsN = x => `${chips(x)} chip${Math.round(x) === 1 ? '' : 's'}`;
  // a signed average result; one that rounds to zero reads as break-even rather than "−0"
  const aboutChips = (v, sign) => Math.round(v) >= 1 ? `about ${sign || ''}${chipsN(v)}` : 'less than 1 chip';
  // "X% beats the Y% you need", worded so that two numbers that round the same never read as "25% is less than 25%"
  const vsNeed = (x, need, ok, beat) => pct(x) === pct(need) ? `is right at the ${pct(need)} you need, a hair ${ok ? 'over' : 'short'}` : ok ? `${beat ? 'beats' : 'is more than'} the ${pct(need)} you need` : `is less than the ${pct(need)} you need`;
  const evTxt = v => Math.round(v) === 0 ? 'about 0 chips (break-even)' : `${v > 0 ? '+' : '−'}${chipsN(Math.abs(v))}`;
  const both = x => { const f = friendly(x); return f.endsWith(' in 100') ? `about ${pct(x)}` : `${f} (${pct(x)})`; };
  // "about 1 in 3" when a simple fraction is close, otherwise "about 36 in 100"
  function friendly(x) {
    if (x >= 0.97) return 'almost every time';
    if (x <= 0.03) return 'almost never';
    { const d = Math.round(1 / x); if (d >= 2 && d <= 10 && Math.abs(1 / d - x) < 0.012) return `about 1 in ${d}`; }
    for (const [n, d] of [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 10], [7, 10], [9, 10]]) if (Math.abs(n / d - x) < 0.012) return `about ${n} in ${d}`;
    return `about ${Math.round(x * 100)} in 100`;
  }
  // a share you need to win: "almost never" reads wrong there, so tiny shares stay as numbers
  const needW = x => x <= 0.03 ? `about ${Math.max(1, Math.round(x * 100))} in 100` : friendly(x);
  const first = name => String(name || '').split(' ')[0];

  const SKILLS = {
    'preflop-open': { label: 'Choosing starting hands', short: 'Starting hands' },
    'preflop-defense': { label: 'Facing a raise before the flop', short: 'Facing raises' },
    'value': { label: 'Betting your strong hands', short: 'Strong hands' },
    'draws': { label: 'Playing hands one card from a flush or straight', short: 'Draws' },
    'bluff-catch': { label: 'Deciding with a medium hand when someone bets', short: 'Medium hands' },
    'discipline': { label: 'Letting weak hands go', short: 'Folding' },
    'initiative': { label: 'Betting when others check', short: 'Betting first' },
    'all-in': { label: 'All-in decisions', short: 'All-ins' }
  };

  // one vocabulary for starting-hand strength (in general — the spot decides whether to play it)
  function preWord(p) { return p <= 0.05 ? 'very strong' : p <= 0.12 ? 'strong' : p <= 0.3 ? 'playable' : p <= 0.5 ? 'marginal' : 'weak'; }
  // after the flop, strength uses the same cut-offs as the recommendation, so the two can't disagree
  function bucketOf(info, eq, river) {
    const strong = (info.made >= 5 && eq >= 0.5) || eq >= 0.68; // a big hand that loses to too much here isn't strong
    if (!strong && info.made <= 1 && info.drawLevel >= 2 && !river) return 'draw'; // a big draw is played as a draw, even when it wins often
    const medium = !strong && ((info.made >= 2 && eq >= (river ? 0.4 : 0.3)) || eq >= 0.45);
    return strong ? 'strong' : medium ? 'medium' : info.drawLevel >= 2 && !river ? 'draw' : 'weak';
  }
  function strengthWord(info, eq, river) {
    const b = bucketOf(info, eq, river);
    if (b === 'strong') return (info.made >= 5 && eq >= 0.8) || eq >= 0.85 ? 'very strong' : 'strong';
    return b === 'draw' ? 'a drawing hand' : b;
  }

  // seats still to act after `seat` before the flop (and not folded)
  function behindCount(h, seat) {
    const o = h.order, pre = o.length === 2 ? o.slice() : o.slice(3).concat(o.slice(0, 3));
    const i = pre.indexOf(seat);
    return i < 0 ? 0 : pre.slice(i + 1).filter(s => h.players[s] && !h.players[s].folded).length;
  }
  // after the flop, will `a` act after `b`? (the button acts last)
  function actsAfter(h, a, b) {
    const o = h.order, post = o.length === 2 ? [o[1], o[0]] : o.slice(1).concat(o[0]);
    return post.indexOf(a) > post.indexOf(b);
  }
  // hands that "dominate" a starting hand: same card, better partner
  // only hands the raiser would really hold (inside their usual group `maxPct`) are named
  function dominators(cls, maxPct = 1) {
    const RK = '23456789TJQKA';
    const inGroup = (a, b) => a === b ? EQ.percentile(a + a) <= maxPct : Math.min(EQ.percentile(a + b + 's'), EQ.percentile(a + b + 'o')) <= maxPct;
    if (cls.length === 2) { const i = RK.indexOf(cls[0]); const up = RK.slice(i + 1).split('').reverse().filter(r => inGroup(r, r)).slice(0, 2); return up.length ? up.map(r => r + '-' + r).join(' and ') + ' (bigger pairs)' : ''; }
    const hi = cls[0], lo = cls[1], out = [];
    for (const k of RK.split('').reverse()) {
      if (out.length >= 3) break;
      if (k === hi || RK.indexOf(k) <= RK.indexOf(lo)) continue;
      const [a, b] = RK.indexOf(k) > RK.indexOf(hi) ? [k, hi] : [hi, k];
      if (inGroup(a, b)) out.push(`${a}-${b}`);
    }
    return out.length ? out.join(', ') : '';
  }

  // plain-words derivations, shown under "How the numbers work"
  function potOddsHow(toCall, pot, req) {
    const d = (pot + toCall) / Math.max(1, toCall);
    const dTxt = Math.abs(d - Math.round(d)) < 0.08 ? String(Math.round(d)) : d.toFixed(1);
    return [`Call ${chips(toCall)} and the pot grows to ${chips(pot + toCall)}, counting your call. That's about ${dTxt} times your ${chips(toCall)}, so one win pays for about ${dTxt} calls.`,
      `So you need to win about 1 time in ${dTxt} just to get your chips back: ${chips(toCall)} ÷ ${chips(pot + toCall)} = ${pct(req)}. Win more often and calling makes chips over time; less often and it loses them.`];
  }
  // where the opponents' likely hands came from, in plain numbers
  function oppGroup(a) {
    const o = (a.opps || []).filter(x => x.rangePct < 0.999);
    if (!o.length) return '';
    return ' (' + o.slice(0, 3).map(x => `${first(x.name)}: about the ${top(x.rangePct)} of hands`).join(', ') + ')';
  }
  function equityHow(eq, oppWord, pre, group = '') {
    return `"${pct(eq)}" is how often you'd win (${friendly(eq)}). The coach guesses the hands ${oppWord} could have from how ${oppWord === 'they' ? 'they have' : 'they\'ve'} bet${pre ? '' : ' this hand'}${group}, deals out the rest of the cards a few thousand times, and counts your wins (ties count half).`;
  }

  // "Where the X% comes from": what they likely hold right now, and how often you win against each kind
  const CAT_PHRASE = ['a higher card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
  function eqSplit(a, stage) {
    const g = a.split; if (!g || a.nOpp !== 1) return '';
    const tot = g.ahead.n + g.draw.n + g.behind.n; if (tot < 300) return '';
    const who = a.oppWord === 'they' ? 'They' : a.oppWord, river = a.street === 'river';
    const myCat = a.info.cat;
    let topCat = -1, topN = 0; for (const c in g.ahead.cats) if (g.ahead.cats[c] > topN) { topN = g.ahead.cats[c]; topCat = +c; }
    const what = topCat < 0 ? '' : topCat === myCat ? ` (mostly ${myCat === 0 ? 'higher cards than yours' : myCat === 1 ? 'a bigger pair, or the same pair with a higher card' : `${CAT_PHRASE[topCat]} with higher cards`})` : ` (mostly ${CAT_PHRASE[topCat]})`;
    const rows = [], sum = [];
    const add = (k, txt) => {
      const x = g[k]; if (!x.n) return;
      const share = x.n / tot, win = x.eq / x.n;
      if (share < 0.04) return;
      rows.push(`<li><b>${Math.round(share * 100)} in 100</b>: ${txt} You win <b>${pct(win)}</b> of these${k === 'ahead' && !river && win > 0.02 ? ', when a later card helps you' : ''}.</li>`);
      sum.push(`${Math.round(share * 100)}% × ${pct(win)}`);
    };
    const they = a.oppWord === 'they', has = they ? 'have' : 'has';
    add('ahead', `${who} already ${has} a better hand${what}.`);
    add('draw', `${who} ${has} a worse hand, but ${they ? 'are' : 'is'} one card from a flush or straight.`);
    add('behind', `${who} ${has} a worse hand${river ? '' : ' and no flush or straight close'}.`);
    if (rows.length < 2) return '';
    return `Where ${pct(a.eq)} comes from: what ${they ? 'they' : a.oppWord} likely ${they ? 'hold' : 'holds'} now, given how ${they ? 'they have' : `${a.oppWord} has`} played this hand.<ul class="eqsplit">${rows.join('')}</ul>${stage >= 3 ? `Add them up: ${sum.join(' + ')} ≈ ${pct(a.eq)}.` : ''}`;
  }

  function analyze(g, seat) {
    const h = g.hand, L = E.legal(g), hp = h.players[seat];
    const hole = hp.hole, board = h.board.slice();
    const pos = h.pos[seat];
    const posGroup = R.POS_GROUP[pos] || 'late';
    const inPos = R.inPosition(h, seat);
    const opps = h.players.filter(x => x && !x.folded && x.seat !== seat);
    const nOpp = opps.length;
    const info = C.classify(hole, board);
    const obs = PK.Stats.observedBySeat(g);
    const field = R.equityVsField(h, seat, hole, obs, { iters: 6000, maxMs: 110, breakdown: true, table: { pro: !!(PK.Personas.skill(g.cfg.skill) || {}).pro, aggro: g.cfg.aggro } });
    const eq = field.equity;
    const eqRand = board.length ? EQ.vsRandom(hole, board, nOpp, { iters: 1500, maxMs: 50 }).equity : EQ.preflopEq(C.handClass(hole[0], hole[1]), nOpp);
    const toCall = L.callAmt, pot = L.pot - (L.toCall - L.callAmt); // short stack: the uncallable part goes back to them
    const required = toCall ? toCall / (pot + toCall) : 0;
    const outs = (board.length === 3 || board.length === 4) ? C.outs(hole, board) : null;
    const tex = C.texture(board);
    const eff = Math.min(L.stack + L.myBet, Math.max(...opps.map(o => g.players[o.seat].stack + o.bet)));
    const spr = board.length ? eff / Math.max(1, pot) : null;
    const aggressorSeat = toCall > 0 ? h.lastAggressor : -1;
    const archOf = s => (g.players[s] && g.players[s].persona) ? g.players[s].persona.archetype : null;
    const a = {
      seat, handId: h.id, street: h.street, hole: hole.slice(), board, pos, posGroup, inPos, nOpp, info, eq, eqRand, pot, toCall, required,
      outs, tex, spr, eff, L, bb: g.bb, aggressorSeat, aggressorArch: aggressorSeat >= 0 ? archOf(aggressorSeat) : null,
      aggressorName: aggressorSeat >= 0 ? first(g.players[aggressorSeat].name) : '',
      oppArchs: opps.map(o => archOf(o.seat)).filter(Boolean), callEV: toCall ? eq * (pot + toCall) - toCall : 0,
      split: field.groups || null,
      opps: field.opps.map(o => ({ seat: o.seat, line: o.line, name: g.players[o.seat].name, rangePct: o.range ? EQ.rangeSize(o.range) : 1 }))
    };
    a.nSeats = h.order.length;
    if (nOpp > 1 && nOpp <= 4 && board.length >= 3) {
      const ord = field.opps.slice().sort((x, y) => (y.seat === aggressorSeat) - (x.seat === aggressorSeat));
      a.vsEach = ord.map(o => { const r = EQ.simulate(hole, board, [o], { iters: 1600, maxMs: 30, breakdown: true }); return { seat: o.seat, name: first(g.players[o.seat].name), eq: r.equity, groups: r.groups }; });
    }
    Object.defineProperty(a, 'rangeOf', { value: s => { const o = field.opps.find(x => x.seat === s); return o ? o.range : null; }, enumerable: false });
    a.oppWord = nOpp > 1 ? 'they' : (a.opps[0] ? first(a.opps[0].name) : 'they');
    a.strength = board.length ? strengthWord(info, eq, board.length === 5) : preWord(EQ.percentile(C.handClass(hole[0], hole[1])));
    if (board.length === 0) recPre(g, h, a); else recPost(g, h, a);
    balancedView(a, h);
    applyReads(g, h, a, obs);
    a.terms = termsFor(a);
    return a;
  }

  // GTO-inspired reference points, for later stages: minimum defense frequency and bluff break-even.
  function balancedView(a, h) {
    if (a.street === 'preflop') return;
    // the defense formula holds for one bet that nobody has called yet, with none of your chips in this round
    const lone = h && h.raisesThisStreet === 1 && !(a.L.myBet > 0) && !h.actions.some(x => x.street === h.street && x.type === 'call');
    if (a.toCall > 0 && !lone) return;
    if (a.toCall > 0) {
      const potBefore = a.pot - a.toCall;
      const mdf = Math.max(0, Math.min(1, potBefore / Math.max(1, a.pot)));
      a.mdf = mdf;
      a.why.push({ s: 4, tag: 'balanced', html: `Theory check: against a bet this size, keep playing (call or raise) with at least <b>${pct(mdf)}</b> of the hands you could have here ([[mdf|minimum defense frequency]]). Their bet risks ${chips(a.toCall)} to win the ${chips(potBefore)} already in, so if you fold more than ${pct(1 - mdf)} of the time, betting any two cards makes them chips.${a.rec.type === 'fold' ? ' Your hand is among the weaker ones that fold.' : ''}` });
    } else if (a.rec.type === 'bet' && (a.handBucket === 'weak' || a.handBucket === 'draw')) {
      const to = a.rec.to || a.pot / 2;
      const be = to / (a.pot + to);
      a.bluffBE = be;
      a.why.push({ s: 4, tag: 'balanced', html: `Theory check: a bet of ${chips(to)} into ${chips(a.pot)} only has to make them fold <b>${pct(be)}</b> of the time to break even, even if you never win when called ([[fold-equity|fold equity]]). That's ${chips(to)} ÷ (${chips(a.pot)} + ${chips(to)}).` });
    }
  }

  // Exploitative adjustments from what you've actually observed (never from hidden labels).
  function applyReads(g, h, a, obs) {
    const style = PK.Settings ? PK.Settings.get('coachStyle') : 'auto';
    const stage = PK.Progress ? PK.Progress.stage() : 1;
    const on = style === 'exploit' || (style === 'auto' && stage >= 5);
    a.readsOn = on;
    if (!on || a.street === 'preflop') return;
    const readOf = s => { const r = obs && obs[s]; return r && r.hands >= 12 ? PK.Stats.styleOf(r, 12) : null; };
    const name = s => first(g.players[s].name);
    const before = a.rec.type;
    let line = null;
    if (a.toCall > 0 && a.aggressorSeat >= 0) {
      const st = readOf(a.aggressorSeat);
      if (!st) return;
      if ((st.id === 'maniac' || st.id === 'lag') && a.rec.type === 'fold' && a.eq >= a.required * 0.8) {
        a.rec = { type: 'call' };
        a.exploit = { type: st.id, who: name(a.aggressorSeat), why: `${name(a.aggressorSeat)} plays like a ${st.label} and bets weak hands a lot, so you win more often than the ${pct(a.eq)} estimate.` };
        line = `Read: ${name(a.aggressorSeat)} plays like a ${T(st.term, st.label)}: they bet weak hands a lot, so you win more often than ${pct(a.eq)}. <b>Exploit: call</b> (on numbers alone you'd fold).`;
      } else if ((st.id === 'nit' || st.id === 'tp' || st.id === 'station') && a.rec.type === 'call' && a.eq < a.required * 1.2 && a.handBucket !== 'strong') {
        a.rec = { type: 'fold' };
        a.exploit = { type: st.id, who: name(a.aggressorSeat), why: `${name(a.aggressorSeat)} plays like a ${st.label}: when they bet, they almost always hold a strong hand, so you win less often than the ${pct(a.eq)} estimate.` };
        line = `Read: ${name(a.aggressorSeat)} plays like a ${T(st.term, st.label)}: when they bet, they almost always hold a strong hand, so you win less often than ${pct(a.eq)}. <b>Exploit: fold</b> a borderline hand.`;
      }
    } else {
      const live = h.players.filter(x => x && !x.folded && x.seat !== a.seat);
      const reads = live.map(x => ({ seat: x.seat, st: readOf(x.seat) })).filter(x => x.st);
      const station = reads.find(x => x.st.id === 'station');
      const nit = reads.find(x => x.st.id === 'nit' || x.st.id === 'tp');
      const L = a.L;
      if (station && a.rec.type === 'bet' && a.handBucket !== 'strong' && a.handBucket !== 'medium') {
        a.rec = { type: 'check' };
        a.exploit = { type: 'station', who: name(station.seat), why: `${name(station.seat)} rarely folds, so bluffs against them lose chips.` };
        a.checkWhy = `${name(station.seat)} rarely folds, so a bluff would just get called`;
        line = `Read: ${name(station.seat)} is a [[calling-station|calling station]]: they rarely fold, so a bluff just gets called. <b>Exploit: check</b>.`;
      } else if (station && a.rec.type === 'bet' && a.handBucket === 'strong') {
        const f = 0.85;
        a.rec = { type: 'bet', to: Math.max(L.minTo, Math.min(L.maxTo, L.isBet ? Math.round(a.pot * f) : Math.round(L.currentBet + (a.pot + a.toCall) * f))), frac: f };
        a.exploit = { type: 'station', who: name(station.seat), why: `${name(station.seat)} calls too much, so bigger bets with your strong hands earn more.` };
        a.betWhy = `${name(station.seat)} calls too much, so a big bet with a strong hand still gets called`;
        line = `Read: ${name(station.seat)} calls too much. <b>Exploit: bet bigger</b>, about 85% of the pot. They call big bets too, so your strong hand wins more chips.`;
      } else if (nit && live.length === 1 && a.rec.type === 'check' && a.inPos && a.street !== 'river') {
        a.rec = { type: 'bet', to: Math.max(L.minTo, Math.min(L.maxTo, Math.round(a.pot * 0.5))), frac: 0.5 };
        a.exploit = { type: 'nit', who: name(nit.seat), why: `${name(nit.seat)} folds anything that isn't strong, so a bet often wins the pot.` };
        a.betWhy = `${name(nit.seat)} folds anything that isn't strong, so a half-pot bet often makes them fold and the pot is yours`;
        line = `Read: ${name(nit.seat)} plays like a [[nit|nit]]: they fold anything that isn't strong. <b>Exploit: bet</b> half the pot. They'll often fold, and the pot is yours.`;
      }
    }
    if (a.rec.type !== before || line) {
      // the read changed the play: drop the reasons for the old play so nothing contradicts the new one
      a.why = a.why.filter(w => w.tag !== 'verdict' && w.tag !== 'size' && w.tag !== 'balanced' && w.tag !== 'trap');
      if (line) a.why.push({ s: 1, tag: 'exploit', html: line });
      if (line && a.ladder && a.ladder.post) { const L2 = a.ladder.steps; L2[L2.length - 1] = { q: 'So what do you do?', a: line }; }
      a.headline = headlineFor(a.rec, a);
    }
  }

  // ---------- preflop ----------
  const stageNow = () => (PK.Progress ? PK.Progress.stage() : 1);
  // link a glossary word only once its stage has taught it; before that, the plain words stand alone
  const T = (id, label) => ((PK.Curriculum && PK.Curriculum.TERM_STAGE[id]) || 1) <= stageNow() ? `[[${id}|${label}]]` : label;
  // a named-idea aside that only appears once its lesson has been read (before that, the plain explanation stands alone)
  const taught = id => ((PK.Curriculum && PK.Curriculum.TERM_STAGE[id]) || 1) <= stageNow();
  const aside = (id, text) => taught(id) ? text : '';
  const P = () => PK.Pos;
  const named = (pos, st) => st >= 2 || ['BTN', 'SB', 'BB'].includes(pos); // before the Position lesson only the button and blinds have names
  const seatAt = (pos, st) => named(pos, st) ? P().at(pos) : 'in your seat';
  const listWords = xs => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const SUP = { 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸' };
  // a hand within 5 points of the line is a close call, and is described as one
  // close call: within 5 points of the line, or less for tight lines (top 8% → about 2.5 points), so 'just inside' means just
  const closeBand = thr => Math.min(0.05, Math.max(0.015, thr * 0.3));
  const close = (p, thr) => Math.abs(p - thr) <= closeBand(thr);
  const lineWord = (p, thr) => p <= thr ? (close(p, thr) ? 'just inside' : 'inside') : (close(p, thr) ? 'just outside' : 'outside');
  const pctN = x => Math.max(1, Math.round(x * 100));

  // ----- the "why" chain behind every preflop number: shared by the table coach and the drills -----
  const RANKW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
  const RANKP = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'];
  // "top 27%" as a picture: how often you're dealt something this good
  function rankFeel(p) {
    const n = pctN(p);
    if (n <= 3) return `one of the very best hands: you see one this good about once every ${Math.round(1 / Math.max(p, 0.005))} hands`;
    if (n < 40) {
      // the nearest simple share: "1 in 3" for 38% would be off by 5 points, so that reads "2 in 5"
      const d = Math.round(1 / p);
      if (Math.abs(1 / d - p) <= 0.021) return `about 1 hand in ${d} is this good or better`;
      const f = [[2, 5], [3, 10], [3, 20], [2, 7], [2, 9]].find(([a, b]) => Math.abs(a / b - p) <= 0.021);
      return f ? `about ${f[0]} hands in ${f[1]} are this good or better` : `about ${n} hands in 100 are this good or better`;
    }
    if (n <= 60) return 'about half of all hands are this good or better';
    if (n >= 88) return 'almost every hand is this good or better: one of the worst you can get';
    return `${Math.round(p * 10)} hands in 10 are this good or better: it's one of the weaker ones`;
  }
  // what makes these two cards good or bad, in a few plain words
  function handFeel(cls) {
    const RK = '23456789TJQKA', hi = RK.indexOf(cls[0]), lo = RK.indexOf(cls[1]);
    if (cls.length === 2) return hi >= 9 ? `a big pair: already strong before any cards come` : hi >= 5 ? `a middle pair: often best now, but higher cards on the board can pass it` : `a small pair: it mostly wins by making three of a kind, about 1 flop in 8`;
    const suited = cls[2] === 's', gap = hi - lo, big = x => x >= 8;
    const parts = [big(hi) && big(lo) ? 'two high cards' : big(hi) ? `${hi === 12 ? 'an' : 'a'} ${RANKW[hi]} with a ${lo >= 6 ? 'middling' : 'small'} partner: if you pair the ${RANKW[hi]}, anyone with ${hi === 12 ? 'an' : 'a'} ${RANKW[hi]} and a bigger partner still beats you` : hi >= 6 ? 'two middling cards' : 'two small cards'];
    if (suited) parts.push('same suit, so it can make a flush');
    if (gap === 1 && lo >= 2 && hi < 12) parts.push('side by side, so it can make a straight');
    else if (gap === 2 && lo >= 2 && hi < 12) parts.push('one gap apart, so it can still make a straight');
    return parts.join('; ');
  }
  // ---------- beginner traps: answer the thought a new player has when a hand looks better than it is ----------
  // Facts used (by the river, five board cards): suited → flush about 1 time in 16 (6.4%); side by side → straight about 1 in 11 (9%);
  // one gap → about 1 in 13 (8%); suited and connected → flush or straight about 1 in 7 (15%). A pair of sixes or lower sees a higher card on almost every flop (96%+).
  function trapNotes(cls, p, rec, a) {
    if (!rec || rec.type !== 'fold') return [];
    const RK = '23456789TJQKA', hi = RK.indexOf(cls[0]), lo = RK.indexOf(cls[1]);
    const w = r => RANKW[r], pl = r => r === 4 ? 'sixes' : RANKW[r] + 's';
    const out = [], nm = C.className(cls).replace(/ (suited|offsuit)$/, '');
    const big = x => x >= 8;
    if (cls.length === 2) {
      if (hi <= 4 && !a.domShown) out.push(`<b>Isn't any pair good?</b> Right now it beats most hands. But almost every flop brings a card higher than your ${pl(hi)}, and anyone who pairs that card then beats you.`);
    } else {
      const suited = cls[2] === 's', gap = hi - lo, conn = lo >= 2 && (gap === 1 || gap === 2) ? gap : 0;
      const rest = big(hi) ? `it's still mostly ${hi === 12 ? 'an' : 'a'} ${w(hi)} with a ${lo >= 6 ? 'middling' : 'small'} partner` : `it's still mostly two ${hi >= 6 ? 'middling' : 'small'} cards`;
      if (suited && p > 0.12 && !(big(hi) && big(lo))) {
        const pOff = EQ.percentile(cls.slice(0, 2) + 'o');
        out.push(conn
          ? `<b>Same suit and close together: isn't that good?</b> It helps: it lifts ${nm} from the ${top(pOff)} to the ${top(p)}. But a flush or straight comes only about 1 time in 7, so ${rest}.`
          : `<b>Isn't suited good?</b> It helps: same suit lifts ${nm} from the ${top(pOff)} to the ${top(p)}. But the flush comes only about 1 time in 16, so ${rest}.`);
      } else if (!suited && conn && !(big(hi) && big(lo))) {
        out.push(`<b>Aren't cards ${conn === 1 ? 'side by side' : 'that close together'} good?</b> A little: you'll make a straight about 1 time in ${conn === 1 ? 11 : 13}. Usually you end with one pair at best, and ${pl(hi)} or ${pl(lo)} are easy to beat.`);
      } else if (!suited && hi === 12 && lo <= 7 && !a.domShown) {
        out.push(`<b>Isn't any ace good?</b> When two players both pair the ace, the bigger partner card wins. People who play an ace usually hold a bigger partner than your ${w(lo)}.`);
      } else if (big(hi) && big(lo) && a.raises >= 2 && !a.domShown) {
        out.push(`<b>Two high cards: isn't that strong?</b> Not against a raise on top of a raise: that's usually a big pair or A-K, and both beat ${nm}.`);
      }
    }
    if (a.pos === 'BB' && a.spot === 'vs-raise') out.push(`<b>But you've already paid the big blind?</b> Those chips are in the pot whether you call or not. Only the ${chips(a.toCall)} more chips you'd add count, and this hand doesn't win often enough to pay them.`);
    else if (a.pos === 'SB' && a.spot === 'open') out.push(`<b>It's only half a blind more: why not call?</b> Cheap now, but then you play a weak hand against the big blind and act first on every round after the flop.`);
    return out.slice(0, 1);   // one trap at a time: the one about the hand itself comes first
  }
  function stepTop(p, clsName, cls) {
    return { q: `What does "${top(p)}" mean?`, viz: 'rank',
      a: `Line up all 169 starting hands from best (A-A) to worst (7-2 offsuit) by how often they win. Pairs, suited and connected cards get a small bonus: they make big hands more often. <b>${top(p).replace(/^t/, 'T')}</b> means ${rankFeel(p)}.${cls ? ` ${clsName}: ${handFeel(cls)}.` : ''}` };
  }
  function laddersText(n, st) {
    const seats = P().preOrder(n).filter(s => s !== 'BB');
    if (st >= 2) return seats.map(s => `${P().name(s)} ${pctN(R.rfiPct(s, n))}%`).join(' → ');
    return seats.map((s, i) => { const k = P().behind(s, n); return `${i ? k : `${k} still to act after you`}: top ${pctN(R.rfiPct(s, n))}%`; }).join(' → ');
  }
  function stepSeat(pos, n, st) {
    const k = P().behind(pos, n);
    const chance = 1 - Math.pow(0.9, k);
    let after = '';
    if (pos === 'BTN') after = ' On the button you also act <b>last</b> on every round after the flop, so you see what everyone does first. That\'s why the button raises the most hands.';
    else if (pos === 'SB') after = ' Only the big blind is left, but you act <b>first</b> on every round after the flop, so the small blind raises a little less than the button.';
    else if (k) after = ' And anyone who calls from a later seat acts after you on every round after the flop, so they see what you do before they decide.';
    const sbNote = pos !== 'SB' && pos !== 'BTN' && P().seatOrder(n).includes('SB') ? ' (The small blind raises fewer hands than the button, with fewer players left, because it acts first after the flop.)' : '';
    return { q: named(pos, st) ? `Why the ${top(R.rfiPct(pos, n))} ${P().at(pos, false)}?` : 'Why does your seat set the number?', viz: 'seats',
      a: `${k ? `<b>${k}</b> player${k === 1 ? ' still acts' : 's still act'} after you. ${k === 1 ? 'They get' : 'Each of them gets'} to look at their cards and can raise you back, and ${k === 1 ? 'they have' : 'each has'} about a 1 in 10 chance of a very strong hand (the top 10%). So there's about a <b>${pct(chance)}</b> chance (${friendly(chance)}) that ${k === 1 ? 'they hold' : 'at least one of them holds'} one, and a very strong hand beats most of the hands you'd raise.` : 'Nobody acts after you before the flop.'} The more players still to act, the likelier that is, so the stronger your hand must be to raise.${after}<br><br>At ${n} players: ${laddersText(n, st)}.${sbNote}` };
  }
  const stepSource = { q: 'Where do the exact numbers come from?',
    a: 'Strong players use these numbers when everyone before them has folded, and computer programs that work out the best play agree. They assume this many players and about 100 big blinds each. Hands as good as the line or better win chips on average from that seat; weaker hands lose them. The shape matters more than the exact number: few hands from early seats, many from late ones.' };
  function laterSeatWhereIn(p, pos, n) {
    const o = P().preOrder(n).filter(s => s !== 'BB'); const i = o.indexOf(pos);
    for (let j = i + 1; j < o.length; j++) if (p <= R.rfiPct(o[j], n)) return o[j];
    return null;
  }
  function verdictOpen(p, thr, clsName, pos, n, st, limpers) {
    const later = p > thr ? laterSeatWhereIn(p, pos, n) : null;
    let t = `${clsName} is top ${pctN(p)}%: <b>${lineWord(p, thr)}</b> the ${top(thr)} line`;
    if (p <= thr) t += close(p, thr) ? ': <b>raise</b>, but it\'s close: folding is fine too.' : ': <b>raise</b>. From this seat a hand this good wins chips on average: often everyone folds and the chips in the pot are yours, and when someone calls you usually hold the better hand.';
    else {
      t += close(p, thr) ? ': a <b>close fold</b>. Close calls cost little either way.' : ': <b>fold</b>. From this seat a hand this weak loses chips on average, because too often a player still to act holds something better.';
      if (later) t += ` ${named(later, st) ? P().at(later).replace(/^./, c => c.toUpperCase()) : `From a seat with only ${P().behind(later, n)} player${P().behind(later, n) === 1 ? '' : 's'} still to act`}, where the line is the ${top(R.rfiPct(later, n))}, it would be a raise: same cards, later seat.`;
      else if (!close(p, thr)) t += ' It\'s not a raise from any seat.';
    }
    if (limpers) t += ` (You need a slightly better hand than usual: ${limpers} player${limpers > 1 ? 's' : ''} already called and will often call your raise too.)`;
    return { q: `So what about ${clsName}?`, viz: 'line', a: t };
  }
  function openLadder(o) {
    const st = o.stage || stageNow();
    const cls = o.cls || null;
    return { title: `Why the ${top(o.thr)}? Follow the logic`, p: o.p, thr: o.thr, pos: o.pos, n: o.n,
      steps: [stepTop(o.p, o.clsName, cls), stepSeat(o.pos, o.n, st), stepSource, verdictOpen(o.p, o.thr, o.clsName, o.pos, o.n, st, o.limpers || 0)] };
  }

  function recPre(g, h, a) {
    const L = a.L, bb = g.bb, st = stageNow();
    const cls = C.handClass(a.hole[0], a.hole[1]);
    const p = EQ.percentile(cls);
    const n = h.order.length;
    const rfi = R.rfiPct(a.pos, n);
    const raises = h.raisesThisStreet;
    const limpers = h.actions.filter(x => x.street === 'preflop' && x.type === 'call' && x.facing <= bb).length;
    const behind = behindCount(h, a.seat);
    a.cls = cls; a.clsName = C.className(cls); a.handPct = p; a.rfi = rfi; a.raises = raises; a.limpers = limpers; a.behind = behind; a.nSeats = n;
    const why = [], math = [], how = [];
    const B = x => Math.round(x * bb);
    const aggr = h.lastAggressor;
    const aggrName = aggr >= 0 ? first(g.players[aggr].name) : 'Someone';
    const facingAllIn = aggr >= 0 && h.players[aggr] && h.players[aggr].allIn;
    const bigBet = a.toCall >= L.stack * 0.45 || (a.toCall > 0 && L.maxTo <= L.currentBet);
    const where = seatAt(a.pos, st);
    const you = named(a.pos, st) ? `You're ${where}` : 'In your seat';
    let rec;
    why.push({ s: 1, html: `<b>${a.clsName}</b>, ${top(p)}: ${rankFeel(p)}. It's ${handFeel(cls)}.` });
    how.push(`"${top(p)}": rank all 169 starting hands by how often they win (pairs, suited and connected cards get a small bonus). Only about ${pctN(p)} in every 100 hands you're dealt are as good as ${a.clsName} or better.`);
    if (bigBet) {
      a.spot = 'vs-allin'; a.skill = 'all-in';
      const ok = a.eq >= a.required;
      rec = { type: ok ? 'call' : 'fold' };
      const what = facingAllIn ? `${aggrName} is all in` : `${aggrName} raised big`;
      const ag = (a.opps || []).find(o => o.seat === aggr);
      const agGroup = ag && ag.rangePct < 0.999 ? ` (about the ${top(ag.rangePct)} of hands)` : '';
      why.push({ s: 1, tag: 'act', html: `${what}. Calling ${a.toCall >= L.stack ? `puts all your chips in (${chips(a.toCall)})` : `costs ${chips(a.toCall)} (${pct(a.toCall / Math.max(1, L.stack))} of your stack)`}; to break even you must win <b>${needW(a.required)}</b> (${pct(a.required)}).` });
      const verb = facingAllIn ? 'go all in' : 'raise this big';
      let pe = preEstimate(a, a.rangeOf(aggr), ag ? ag.rangePct : 0.15, verb);
      if (pe && a.nOpp > 1) {
        const others = (a.opps || []).filter(o => o.seat !== aggr).map(o => ({ o, e: preEstimate(a, a.rangeOf(o.seat), o.rangePct, 'call') }));
        if (others.every(x => x.e)) {
          const v = others.reduce((p, x) => p * x.e.v, pe.v);
          pe = { kind: 'multi', v, short: 'the matchup numbers against each player, multiplied', steps: [pe.steps[0],
            { q: 'Do the same for the others', a: others.map(x => `${first(x.o.name)} is in too, with about the ${top(x.o.rangePct)} of hands: you win about <b>${pct(x.e.v)}</b> against those.`).join(' ') },
            { q: 'Put it together: you have to beat all of them', a: `${MULTI_RULE} ${[pe.v].concat(others.map(x => x.e.v)).map(pct).join(' × ')} ≈ <b>${pct(v)}</b>.` }] };
        } else pe = null;
      }
      const same = pe ? (pe.v >= a.required) === ok : true;
      a.est = pe ? pe.v : null; a.estShort = pe ? pe.short : '';
      why.push({ s: 1, tag: 'verdict', html: pe
        ? `By the matchup numbers, ${a.clsName} wins about <b>${pct(pe.v)}</b> against the hands people ${verb} with${agGroup}; the simulation says ${pct(a.eq)}. ${same ? (ok ? 'Enough: <b>call</b>.' : `Not enough: <b>fold</b>${p <= 0.3 ? `, even though it's ${preWord(p)} in general` : ''}.`) : `The two land on opposite sides of the ${pct(a.required)} you need, so it's close; the coach goes with the simulation: <b>${ok ? 'call' : 'fold'}</b>.`}`
        : `Against the hands people ${verb} with${agGroup}, ${a.clsName} wins ${friendly(a.eq)} (${pct(a.eq)}): ${ok ? 'enough: <b>call</b>.' : `not enough: <b>fold</b>${p <= 0.3 ? `, even though it's ${preWord(p)} in general` : ''}.`}` });
      math.push(`To break even: ${chips(a.toCall)} ÷ (${chips(a.pot)} + ${chips(a.toCall)}) = ${pct(a.required)} needed`, `You win ≈ ${pct(a.eq)} against their likely hands`, ok ? '→ more than you need: call' : '→ less than you need: fold');
      how.push(...potOddsHow(a.toCall, a.pot, a.required), equityHow(a.eq, aggrName, true, agGroup));
      a.spotLine = `${facingAllIn ? `${aggrName} is all in` : `${aggrName} raised big`}: you must win ${pct(a.required)} to break even; ${pe ? `the matchups say about ${pct(pe.v)} (simulation ${pct(a.eq)})` : `you'd win ${pct(a.eq)}`} → ${ok ? 'call' : 'fold'}`;
      const num = pe && same ? `About ${pct(pe.v)}` : pct(a.eq);
      a.ladder = { title: 'Work it out like you would at the table', post: true, open: true, steps: [
        { q: 'What does the call cost?', a: `With no more betting to come, you either pay ${chips(a.toCall)} to see all five cards or you fold. ${potOddsHow(a.toCall, a.pot, a.required).join(' ')}` },
        ...(pe ? [...pe.steps, ...(Math.abs(pe.v - a.eq) <= 0.05 ? [] : [checkStep(a, pe, a.eq)])] : [{ q: `Where does "you win ${pct(a.eq)}" come from?`, a: equityHow(a.eq, aggrName, true, agGroup) }]),
        Object.assign({ q: 'So call or fold?', a: ok ? `${num} ${vsNeed(pe && same ? pe.v : a.eq, a.required, true, true)}: <b>call</b>. You'll lose some of these, but over many you end up with more chips.` : `${num} ${vsNeed(pe && same ? pe.v : a.eq, a.required, false)}: <b>fold</b>. Calling loses chips over time, even when it sometimes wins.` }, compareViz(pe ? pe.v : a.eq, a.eq, a.required))] };
    } else if (raises === 0) {
      a.spot = limpers ? 'vs-limp' : 'open'; a.skill = 'preflop-open';
      const thr = limpers ? rfi * 0.8 : rfi;
      a.thr = thr;
      if (L.canCheck && a.pos === 'BB') {
        const iso = R.bbRaiseOverLimp(h, a.seat), raise = p <= iso.pct;
        a.thr = iso.pct; a.bbOption = true;
        rec = raise ? { type: 'raise', to: B(3 + limpers) } : { type: 'check' };
        why.push({ s: 1, tag: 'verdict', html: raise ? (iso.sbOnly ? `Only the small blind called. With its best hands it would have raised, so its hand is usually ordinary, and you act after it on every later round. ${a.clsName} (top ${pctN(p)}%) is inside the top ${pctN(iso.pct)}% that raises here: <b>raise</b> and make it pay to see the flop.` : `Nobody raised. Players who only called rarely hold the best hands: with those they'd have raised. ${a.clsName} is in the top 12%, so your hand is likely the best: <b>raise</b>.`) : `Nobody raised, and your [[big-blind|big blind]] already covers the bet: the flop is free. <b>Check</b>: never fold when it costs nothing.` });
        if (raise) why.push({ s: 2, tag: 'size', html: `Raise to 3 big blinds${limpers ? `, plus 1 for each of the ${limpers} caller${limpers > 1 ? 's' : ''} (a bigger pot needs a bigger raise)` : ''}: ${chips(B(3 + limpers))} chips.` });
        a.spotLine = raise ? `Big blind, nobody raised: raise the top ${pctN(iso.pct)}%: yours is top ${pctN(p)}%` : 'Big blind, nobody raised: the flop is free: check';
        a.ladder = { title: 'Why? Follow the logic', steps: [
          { q: 'Why can you check?', a: 'The big blind is a bet you made before seeing your cards. If nobody raises, it already matches everyone, so you see the flop for nothing more.' },
          { q: raise ? 'Why raise?' : 'Why not raise?', a: raise ? `Callers usually don't have the very best hands: with one, they'd have raised. ${a.clsName} (top ${pctN(p)}%) usually beats theirs, so raise and make them pay more to stay in.` : `${a.clsName} (top ${pctN(p)}%) doesn't often beat the callers' hands. Check, see the flop for nothing more, and decide then.` }] };
      } else {
        const crowd = behind >= 2 ? `${behind} players still act after you, and each has about a 1 in 10 chance of a very strong hand (the top 10%)` : a.pos === 'SB' ? 'only the big blind acts after you now, but after the flop you act first, before seeing what they do' : `only ${behind} player${behind === 1 ? ' still acts' : 's still act'} after you, so it's unlikely someone holds a better hand`;
        const lineTxt = `so the coach raises the <b>${top(thr)}</b> of hands here (${rankFeel(thr).replace(' or better', '')})`;
        why.push({ s: 1, tag: 'act', html: `${named(a.pos, st) ? `${you}. ` : ''}${crowd.replace(/^./, c => c.toUpperCase())}, ${lineTxt}.${limpers ? ` ${limpers} player${limpers > 1 ? 's' : ''} already called and will often call your raise too, so you need a slightly better hand.` : ''}` });
        const spotHead = `${a.pos === P().preOrder(n)[0] ? 'You act first.' : limpers ? `${limpers} player${limpers > 1 ? 's' : ''} called, nobody raised.` : 'Everyone before you folded.'} ${named(a.pos, st) ? P().at(a.pos, false).replace(/^./, c => c.toUpperCase()) : `With ${behind} player${behind === 1 ? '' : 's'} still to act`}, raise the ${top(thr)}: yours is top ${pctN(p)}%`;
        if (p <= thr) {
          const size = (['BTN', 'CO'].includes(a.pos) ? 2.5 : 3) + limpers;
          rec = { type: 'raise', to: B(size) };
          why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is ${lineWord(p, thr)} that: <b>raise</b>${close(p, thr) ? ' (close: folding is fine too)' : ''}. If everyone folds to your raise, you win the chips already in the pot at once; if someone calls, you usually hold the better hand.` });
          why.push({ s: 2, tag: 'size', html: `Raise to ${size} big blinds (${chips(B(size))})${limpers ? `, including 1 extra for each player who already called` : ''}: ${['BTN', 'CO'].includes(a.pos) ? 'smaller from a late seat: with fewer players left who might call, a smaller raise is enough to make most of them fold' : a.pos === 'SB' ? 'a bit bigger from the small blind: you\'ll act first after the flop, so you\'d rather the big blind folds now than plays on' : 'a bit bigger from an earlier seat: with more players still to act, a bigger raise makes it less likely several of them call'}.` });
          a.spotLine = `${spotHead}: ${lineWord(p, thr)}, raise`;
        } else {
          rec = { type: L.canCheck ? 'check' : 'fold' };
          const later = laterSeatWhereIn(p, a.pos, n);
          why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is ${lineWord(p, thr)} that: <b>${L.canCheck ? 'check' : 'fold'}</b>${close(p, thr) ? ': a close call that costs little either way' : ''}.${!close(p, thr) ? ' From this seat a hand this weak loses chips on average, because too often a player still to act holds something better.' : ''}${!close(p, thr) && later && named(later, st) ? ` ${P().at(later).replace(/^./, c => c.toUpperCase())} it would be a raise: same cards, fewer players left to beat.` : ''}` });
          a.spotLine = `${spotHead}: ${lineWord(p, thr)}, ${close(p, thr) ? 'a close fold' : 'fold'}`;
        }
        how.push(`"${top(thr)}${named(a.pos, st) ? ` ${P().at(a.pos, false)}` : ''}": each player still to act after you has about a 1 in 10 chance of a very strong hand (the top 10%), so the more of them there are, the likelier one has it, and the fewer hands you raise. At this table: ${laddersText(n, st)}.${limpers ? ` Here it's the ${top(thr)}, not the usual ${top(rfi)}, because ${limpers} player${limpers > 1 ? 's' : ''} already called.` : ''}`);
        a.ladder = openLadder({ p, thr, clsName: a.clsName, cls, pos: a.pos, n, stage: st, limpers });
      }
    } else {
      const raiser = h.lastAggressor, rPos = h.pos[raiser], rName = first(g.players[raiser].name);
      const lateR = ['CO', 'BTN', 'SB'].includes(rPos);
      const inPos = actsAfter(h, a.seat, raiser);
      a.raiserPos = rPos; a.inPosVsRaiser = inPos;
      a.spot = raises === 1 ? 'vs-raise' : 'vs-3bet'; a.skill = 'preflop-defense';
      const rFrom = named(rPos, st) ? ` from ${P().the(rPos)}` : '';
      if (raises === 1) {
        const rr = R.rfiPct(rPos, n);
        const tb = lateR ? 0.08 : 0.05; // winning regulars 3-bet about 5-10% of the time they face a raise
        // the big blind: solver frequencies by the raiser's seat (see Reads.bbDefendPct); other seats call a share of the raiser's range
        const isBB = a.pos === 'BB', share = inPos ? 0.55 : 0.4;
        const bigRaise = isBB && a.toCall / a.bb > (rPos === 'SB' ? 2 : 1.5) * 1.15, usualTo = rPos === 'SB' ? '3 big blinds' : '2½ big blinds';
        const callT = isBB ? R.bbDefendPct(rPos, n, a.toCall / a.bb) : rr * share;
        a.raiserRange = rr; a.callT = callT; a.tbT = tb;
        const shareWhy = inPos ? 'more than usual, because you act after them on every round after the flop' : 'less than usual, because you\'d act first on every round after the flop';
        const kR = P().behind(rPos, n);
        why.push({ s: 1, tag: 'act', html: `${rName} raised${rPos === 'BB' ? ' after others just called' : ` first${rFrom}, with ${kR} player${kR === 1 ? '' : 's'} still to act after them`}. From ${rFrom ? 'there' : 'that seat'}, people raise about the <b>${top(rr)}</b> of hands: ${rr > 0.25 ? 'many hands: with few players left to act, they often raise hoping everyone folds, so they win the chips already in the pot' : 'mostly pairs and hands like A-K, A-Q and K-Q'}.` });
        why.push({ s: 1, tag: 'act', html: isBB
          ? `From the big blind it's different: your big blind is already in, so calling costs less, and nobody after you can raise again. Play on with about the <b>${top(callT)}</b> of hands${callT > rr * 1.1 ? `: more hands than ${rName} raised with` : callT >= rr * 0.9 ? `: about as many as ${rName} raised with` : ''}${bigRaise ? ` (a little fewer than usual, because this raise is bigger than the usual ${usualTo})` : ''}.`
          : `Calling a raise needs a better hand than raising first: their raise says they likely hold a good hand, and a call can't make them fold. Play on with about the <b>${top(callT)}</b> of hands (${shareWhy}).` });
        if (p <= tb) {
          const mult = inPos ? 3 : 4;
          rec = { type: 'raise', to: Math.round(L.currentBet * mult) };
          why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is in the best ${pctN(tb)}%: it beats most hands they'd raise with. <b>Raise again</b> (a ${T('three-bet', 're-raise')}) so more chips go in while yours is likely the better hand.` });
          why.push({ s: 2, tag: 'size', html: `Re-raise to ${mult}× their raise (${chips(Math.round(L.currentBet * mult))})${inPos ? '.' : ': four times, not three, because you\'ll act first after the flop, so make them pay more for the edge of acting last.'}` });
          a.spotLine = `${rName} raised (their top ${pctN(rr)}%). Re-raise the top ${pctN(tb)}%. Yours is top ${pctN(p)}%: raise`;
        } else if (p <= callT) {
          rec = { type: 'call' };
          why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is ${lineWord(p, callT)} that, but not in the top ${pctN(tb)}% worth a re-raise: <b>call</b>. It's good enough to see the flop against their raise, but not strong enough to want more chips in yet.` });
          a.spotLine = `${rName} raised (their top ${pctN(rr)}%). Call with the top ${pctN(callT)}%. Yours is top ${pctN(p)}%: ${lineWord(p, callT)}, call`;
        } else {
          rec = { type: 'fold' };
          const dom = cls.length === 3 && 'TJQKA'.includes(cls[0]) && p < 0.5 ? dominators(cls, rr) : '';   // the same-card problem only matters for hands worth thinking about
          const pairBig = cls.length === 2 ? dominators(cls, rr) : '';
          a.domShown = !!(dom || pairBig);
          why.push({ s: 1, tag: 'verdict', html: dom
            ? `${a.clsName} is ${lineWord(p, callT)} that. If you both pair the ${RANKW['23456789TJQKA'.indexOf(cls[0])]}, their ${dom} still wins: same card, bigger second card${taught('dominated') ? ' ([[dominated|dominated]])' : ''}. <b>Fold</b>.`
            : pairBig ? `${a.clsName} is ${lineWord(p, callT)} that. Against a bigger pair like ${pairBig.replace(' (bigger pairs)', '')}, you need a third card of your rank to win (about 1 flop in 8). Against their high cards, most flops bring a card above your pair for them to pair. <b>Fold</b>.`
            : `${a.clsName} is ${lineWord(p, callT)} that. Against hands this strong it rarely wins a big pot. <b>Fold</b>.` });
          if (a.eq >= a.required) why.push({ s: 3, html: `The call looks cheap: you need to win ${pct(a.required)}, and you'd win ${pct(a.eq)}: if all five board cards came with no more bets. But more betting follows${!inPos ? ', and you act first' : ''}, so you rarely get to see them all.` });
          a.spotLine = `${rName} raised (their top ${pctN(rr)}%). Call with the top ${pctN(callT)}%. Yours is top ${pctN(p)}%: ${lineWord(p, callT)}, ${close(p, callT) ? 'a close fold' : 'fold'}`;
        }
        if (isBB) how.push(`"${top(callT)}": from the big blind, against a raise${rFrom || ' from that seat'}, computer studies of the best strategy keep playing about that share of hands. The later the raiser's seat, the more weak hands they raise, so the more you keep${st >= 2 && n === 6 ? `: ${['UTG', 'HJ', 'CO', 'BTN', 'SB'].map(s => `${P().name(s)} ${pctN(R.bbDefendPct(s, 6))}%`).join(' → ')}` : ''}.`);
        else how.push(`"${top(rr)}": ${rPos === 'BB' ? 'when the small blind just calls, players in the big blind raise' : `players who raise first ${named(rPos, st) ? `from ${P().the(rPos, false)}` : 'from that seat'} play`} about that share of hands. You call with about ${Math.round(share * 100)}% of the hands they raise with: ${pctN(rr)}% × ${share} ≈ ${top(callT)}.`);
        a.ladder = { title: `Why the ${top(callT)}? Follow the logic`, p, thr: callT, pos: a.pos, n, steps: [
          stepTop(p, a.clsName, cls),
          { q: 'Why does their seat matter?', viz: 'seats', a: rr <= 0.2
            ? `${rName} raised with ${kR} player${kR === 1 ? '' : 's'} still to act after them, and any of them could hold a big hand. So a raise from there usually means a strong hand: about their top ${pctN(rr)}%.`
            : kR === 0 ? `${rName} raised from the big blind after the others just called. Callers rarely hold the very best hands, so they can raise many hands (about their top ${pctN(rr)}%), hoping the callers fold so they take the pot.` : `Only ${kR} player${kR === 1 ? ' was' : 's were'} left to act after ${rName}, so they can raise many more hands (about their top ${pctN(rr)}%), hoping everyone folds so they win the chips already in the pot.` },
          isBB ? { q: 'Why keep so many hands from the big blind?', a: `Three things help you here. Your big blind is already in, so a call costs less for the same pot. Nobody after you can raise again. And ${lateR ? 'players in late seats raise many weak hands just to take the blinds, so folding too often hands them free chips' : "even a raise from an early seat isn't always a big hand"}. Computer studies of the best strategy keep about the <b>${top(callT)}</b> here${bigRaise ? ` (a little fewer, since this raise is bigger than the usual ${usualTo})` : ''}.` } : { q: 'Why does calling need a better hand than raising first?', a: `Raise first and everyone may fold, and the chips already in the pot are yours. Call a raise and that can't happen: to win, you must beat a hand that's already good. And when you both pair the same card, the bigger second card wins: K-9 loses to K-Q, often after lots of chips go in. So call with about <b>${Math.round(share * 100)}%</b> of the hands they raise with. ${shareWhy}: ${pctN(rr)}% × ${share} ≈ <b>${top(callT)}</b>.` },
          { q: 'Why re-raise only the very best?', a: `The best ${pctN(tb)}% beat most of what ${rName} raises with${lateR ? ': more than the 5% against an early raise, because late seats raise lots of weaker hands' : ': that few, because early seats raise few weak hands (against a late-seat raise, it\'s the best 8%)'}. Re-raising them puts more chips in while yours is likely the better hand, and sometimes ${rName} just folds. With hands just below that, call: it keeps the pot small in case ${rName} holds the better hand.` },
          { q: `So what about ${a.clsName}?`, viz: 'line', a: `${a.clsName} is top ${pctN(p)}%: ${lineWord(p, callT)} the ${top(callT)}${p <= tb ? ` and in the best ${pctN(tb)}%: <b>raise again</b>.` : p <= callT ? ': <b>call</b>.' : close(p, callT) ? ': a <b>close fold</b>.' : ': <b>fold</b>.'}` }] };
      } else if (raises === 2) {
        // a raise and a re-raise: only the very best hands continue
        // after raising first: keep slightly more hands than they re-raise with (about the top 7%, more against frequent re-raisers)
        const opened = R.preflopLine(h, a.seat) === 'open';
        const ag3 = (a.opps || []).find(o => o.seat === aggr);
        const w3 = ag3 && ag3.rangePct < 0.999 ? ag3.rangePct : R.threeBetWidth(null);
        const cont = R.vs3betContinue(w3, a.pos, n), wideR = opened && w3 >= 0.08;
        const callT = opened ? Math.max(wideR ? cont.pct : 0.07, cont.floored ? cont.pct : 0) : 0.07, shove = 0.035;
        const wideO = opened && cont.floored && callT > 0.07, wide = wideR || wideO;
        const best = ['AA', 'KK', 'QQ', 'AKs', 'AKo'].includes(cls);   // the hands that raise again (a four-bet)
        const deep = a.toCall > L.stack * 0.25;
        const share = pct(a.toCall / Math.max(1, L.stack));
        a.callT = callT; a.tbT = 0.035; a.bestSet = 'A-A, K-K, Q-Q or A-K';
        why.push({ s: 1, tag: 'act', html: wideO
          ? `${aggrName} re-raised your raise (a ${T('three-bet', 're-raise')}). ${n === 2 ? 'Heads-up you raise' : `From ${P().the(a.pos, false)} you raise`} a lot of hands (about the top ${pctN(cont.own)}%), and ${aggrName} knows it, so a re-raise here is often a try to push you off them. Folding all but the best would hand over the pot too often: keep playing about the <b>top ${pctN(callT)}%</b>, about ${n === 2 ? 'half' : 'a third'} of the hands you raise with.`
          : wide
          ? `${aggrName} re-raised your raise (a ${T('three-bet', 're-raise')}). Most players do that only with very strong hands, but ${aggrName} raises a lot, so their re-raises cover more hands: about the top ${pctN(w3)}%. Folding everything but the best would hand them the pot too often. Keep playing about the <b>top ${pctN(callT)}%</b>.`
          : `A raise, then a raise on top (a ${T('three-bet', 're-raise')}): that usually means a very strong hand: about the top 5–8% (big pairs like A-A or K-K, or A-K). You keep playing only about the <b>top 7%</b> of hands.` });
        if (best) { rec = { type: 'raise', to: Math.min(L.maxTo, Math.round(L.currentBet * 2.3)) }; why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is one of the very best hands (A-A, K-K, Q-Q, A-K): <b>raise again</b>${st >= 4 ? ' (a [[four-bet|four-bet]])' : ''}. This often ends with all your chips in: fine with a hand this good.` }); a.spotLine = `Raise on top of a raise: the top 7% plays on; A-A, K-K, Q-Q and A-K raise again. Yours is ${a.clsName}: raise`; }
        else if (p <= callT && !deep) { rec = { type: 'call' }; why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is good enough to <b>call</b>. They're strong, so if the flop doesn't help you, be ready to fold.` }); a.spotLine = `Raise on top of a raise: the top ${pctN(callT)}% plays. Yours is top ${pctN(p)}%: call`; }
        else if (p <= shove) { rec = { type: 'raise', to: L.maxTo }; why.push({ s: 1, tag: 'verdict', html: `Calling puts ${share} of your stack in, and once a quarter of your chips is in, you'll usually end up putting in the rest. ${a.clsName} is strong enough: decide now and <b>go all in</b>.` }); a.spotLine = `Raise on top of a raise, and calling costs a big part of your stack: with ${a.clsName}, go all in`; }
        else if (p <= callT) { rec = { type: 'fold' }; why.push({ s: 1, tag: 'verdict', html: `Calling puts ${share} of your stack in, and once a quarter of your chips is in, you'll usually end up putting in the rest. ${a.clsName} doesn't win often enough with all your chips in against hands this strong: <b>fold</b>.` }); a.spotLine = 'Raise on top of a raise, and calling costs a big part of your stack: fold'; }
        else { rec = { type: 'fold' }; why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is ${lineWord(p, callT)} that: <b>fold</b> and wait for a better hand.` }); a.spotLine = `Raise on top of a raise: only the top ${pctN(callT)}% plays. Yours is top ${pctN(p)}%: ${lineWord(p, callT)}, fold`; }
        a.ladder = { title: wideO ? 'Which hands keep playing? Follow the logic' : 'Why so few hands? Follow the logic', p, thr: callT, pos: a.pos, n, steps: [
          stepTop(p, a.clsName, cls),
          { q: 'Why does a raise on top of a raise mean so much?', a: 'The first raise says "I have a good hand". Raising again, knowing that, is something people do mostly with the very best: big pairs and A-K, roughly the top 5–8%.' },
          { q: 'So which hands keep playing?', a: wideO ? `Since you raise so many hands here, a re-raise can't fold out most of them. Keep about ${n === 2 ? 'half' : 'a third'} of your raising hands: the top ${pctN(callT)}%. A-A, K-K, Q-Q and A-K raise again.` : wide ? `Hands that still win often enough against ${aggrName}'s wider re-raises: about the top ${pctN(callT)}%, a little more than they re-raise with. A-A, K-K, Q-Q and A-K raise again.` : 'Hands that still win often enough against those. About the top 7%: pairs of sevens or better, A-K, A-Q, A-J suited, K-Q suited. A-A, K-K, Q-Q and A-K raise again.' },
          { q: `So what about ${a.clsName}?`, viz: 'line', a: `${a.clsName} is top ${pctN(p)}%: ${best ? '<b>raise again</b>.' : p <= callT ? (deep ? (p <= shove ? 'strong, and the call is a big part of your stack: <b>go all in</b>.' : 'good, but the call is a big part of your stack: <b>fold</b>.') : '<b>call</b>.') : `outside the top ${pctN(callT)}% that keeps playing: <b>fold</b>.`}` }] };
      } else {
        // three or more raises: this is almost always A-A, K-K, Q-Q or A-K
        const best = ['AA', 'KK'].includes(cls), ok = ['QQ', 'AKs', 'AKo'].includes(cls);
        a.callT = 0.02; a.tbT = 0.01; a.bestSet = 'A-A or K-K';
        why.push({ s: 1, tag: 'act', html: 'Three raises before the flop. People only do this with the very best: almost always A-A, K-K, Q-Q or A-K.' });
        if (best) { rec = { type: 'raise', to: L.maxTo }; why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is ahead of almost all of those: <b>go all in</b>.` }); a.spotLine = `Three raises: only A-A, K-K, Q-Q, A-K play. Yours is ${a.clsName}: all in`; }
        else if (ok) { rec = { type: 'call' }; why.push({ s: 1, tag: 'verdict', html: `${a.clsName} is one of the few hands worth playing here, but A-A or K-K would beat it: <b>call</b>.` }); a.spotLine = `Three raises: only A-A, K-K, Q-Q, A-K play. Yours is ${a.clsName}: call`; }
        else { rec = { type: 'fold' }; why.push({ s: 1, tag: 'verdict', html: p <= 0.12 ? `${a.clsName} is strong in general, but against A-A, K-K, Q-Q or A-K it usually loses, and at best wins about half the time: <b>fold</b>.` : `${a.clsName} loses to A-A, K-K, Q-Q and A-K most of the time: <b>fold</b>.` }); a.spotLine = `Three raises: only A-A, K-K, Q-Q, A-K play. Yours is ${a.clsName}: fold`; }
        a.ladder = { title: 'Why fold so much? Follow the logic', p, thr: 0.02, pos: a.pos, n, steps: [
          { q: 'What do three raises mean?', a: 'Each new raise says "I know you\'re strong: I\'m stronger". By the third raise, it\'s almost always A-A, K-K, Q-Q or A-K.' },
          { q: `So what about ${a.clsName}?`, viz: 'line', a: best ? `${a.clsName} beats most of those: <b>go all in</b>.` : ok ? `${a.clsName} is one of them, so it's strong enough to keep playing: <b>call</b>.` : `${a.clsName} loses to almost all of them: <b>fold</b>.` }] };
      }
      if (a.toCall) how.push(...potOddsHow(a.toCall, a.pot, a.required));
    }
    trapNotes(cls, p, rec, a).forEach(t => why.push({ s: 1, tag: 'trap', html: t }));
    // a short stack can't make the usual raise: it becomes all in
    if ((rec.type === 'raise' || rec.type === 'bet') && rec.to > L.maxTo) {
      rec = Object.assign({}, rec, { to: L.maxTo });
      why.push({ s: 1, tag: 'verdict', html: `You have only ${chips(L.maxTo)} chips in all, less than the usual raise, so your raise puts them all in.` });
    }
    a.rec = rec; a.why = why; a.math = math; a.how = how;
    a.headline = headlineFor(rec, a);
  }

  // ---------- the estimate you can make at the table ----------
  // After the flop, and for all-ins before it, the coach first works the spot out the way you could in your head:
  // the price from the bet size, then your chance from your outs or from sorting the hands they likely hold.
  // The simulation comes last, as a check on the estimate, never as the reason.
  const OUT_WORDS = { 'Straight flush': 'a straight flush', 'Full house or better': 'a full house or better', 'Flush': 'a flush', 'Weak flush': 'a flush that a higher flush could beat', 'Straight': 'a straight', 'Set': 'three of a kind', 'Trips': 'three of a kind', 'Two pair': 'two pair', 'Overcard to top pair': 'a pair higher than every board card' };
  const OUT_LABEL = { 'Straight flush': 'Straight flush', 'Full house or better': 'Full house', 'Flush': 'Flush', 'Weak flush': 'Flush (a higher one could beat it)', 'Straight': 'Straight', 'Set': 'Three of a kind', 'Trips': 'Three of a kind', 'Two pair': 'Two pair', 'Overcard to top pair': 'Higher pair' };
  const capF = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  // the bet sizes worth knowing by heart, and the share of the time a call must win against each
  const LANDMARKS = [[1 / 3, 20, 'a third of the pot', 'a bet of a third of the pot'], [0.5, 25, 'half the pot', 'a half-pot bet'], [2 / 3, 29, 'two-thirds of the pot', 'a bet of two-thirds of the pot'], [0.75, 30, 'three-quarters of the pot', 'a bet of three-quarters of the pot'], [1, 33, 'the size of the pot', 'a bet the size of the pot'], [2, 40, 'twice the pot', 'a bet of twice the pot']];
  function priceStep(a) {
    const f = a.toCall / Math.max(1, a.pot - a.toCall);
    const lm = a.spot === 'facing-bet' ? LANDMARKS.find(([x]) => Math.abs(f - x) <= x * 0.12) : null;
    const exact = `${chips(a.toCall)} ÷ (${chips(a.pot)} + ${chips(a.toCall)}) = ${pct(a.required)}`;
    return { q: 'What does the call cost?',
      a: lm
        ? `The bet is about ${lm[2]}. Learn the common sizes by heart: against a bet this size, a call must win about <b>${lm[1]}%</b> of the time to break even. (Exactly: ${exact}.)`
        : `You put in ${chips(a.toCall)}. If you win, you take the ${chips(a.pot)} already in the middle and get your ${chips(a.toCall)} back, so your call is a share of the final pot: ${exact}. A call must win about <b>${pct(a.required)}</b> of the time to break even.` };
  }
  // what their betting says about their hand, in rules of thumb you can carry to any table
  function readAction(a, h) {
    const opp = a.oppWord, they = opp === 'they', s = h.street;
    const now = h.actions.filter(x => x.street === s && x.seat !== a.seat);
    const earlier = h.actions.some(x => x.street !== 'preflop' && x.street !== s && x.seat !== a.seat && (x.type === 'bet' || x.type === 'raise'));
    if (a.toCall > 0) {
      if (h.raisesThisStreet >= 2) return `${capF(opp)} raised. A raise after the flop is one of the strongest things a player does: it's mostly hands that beat one pair, plus a few bluffs.`;
      const f = a.toCall / Math.max(1, a.pot - a.toCall);
      if (s === 'river') return f >= 0.66 ? 'A big bet on the river comes mostly from hands that are already strong, plus some bluffs: no cards are left to draw to.' : 'A small bet on the river often comes from a medium hand hoping a worse one pays it off.';
      return f >= 0.9 ? 'A big bet leans toward strong hands and big draws.' : f >= 0.45 ? `A medium bet usually means a decent hand or a draw, and sometimes a bluff${earlier ? `; ${they ? 'they' : opp} bet earlier too, which leans a little stronger` : ''}.` : 'A small bet comes from a wide mix: good hands, draws and bluffs.';
    }
    if (now.some(x => x.type === 'check')) return `${capF(opp)} checked. Most players bet their strong hands, so a check takes many of those away.`;
    return `Nobody has bet yet this round, so ${they ? 'their' : opp + "'s"} hands are still everything ${they ? 'they' : opp} played this far.`;
  }
  // estimate from outs: count the cards that help, then ×2 or ×4
  function outsChance(o, mult) { let v = o.count * mult; if (mult === 4 && o.count > 8) v -= o.count - 8; return Math.max(1, Math.min(95, v)); }
  function outsEst(a, o, mult, dirty, vsAhead) {
    const v = outsChance(o, mult);
    const word = taught('outs') ? 'outs' : 'helping cards';
    const groups = listWords(Object.entries(o.groups).map(([k, c]) => `${c.length} give${c.length === 1 ? 's' : ''} ${OUT_WORDS[k] || lower(k)}`));
    const rule = mult === 4 ? `Two cards are still to come, so multiply by 4: ${o.count} × 4${o.count > 8 ? ` − ${o.count - 8} (with more than 8, ×4 counts too high)` : ''} ≈ <b>${v}%</b>.`
      : a.street === 'turn' ? `One card is left, so multiply by 2: ${o.count} × 2 ≈ <b>${v}%</b>.`
      : `Two cards are still to come, but if the turn misses, expect another bet, so this call only pays for one card. Multiply by 2: ${o.count} × 2 ≈ <b>${v}%</b>.`;
    return { kind: 'outs', v: v / 100, short: `${o.count} ${word} × ${mult}`,
      steps: [{ q: vsAhead ? `Against the hands that beat you: count your ${word}` : `How often do you win? Count your ${word}`, viz: 'outs', d: { groups: o.groups },
        a: `${o.count} of the cards you can't see would likely make you the best hand (${groups}). Each one is worth about 2% for every card still to come. ${rule}${dirty ? ' Some of these cards also help them (a bigger flush, or a full house on a paired board), so shade your number down a little.' : ''}${!vsAhead && a.info.cat === 1 ? ' Your pair can also win without help now and then, so the true chance is a bit higher.' : ''}` }] };
  }
  // sorting one opponent's likely hands: in tens, adding up to 10, plus your chance against them
  function sortOf(a, g, pass) {
    if (!g) return null;
    const tot = g.ahead.n + g.draw.n + g.behind.n; if (tot < 250) return null;
    const river = a.street === 'river', flop = a.street === 'flop';
    const A = g.ahead.n / tot, D = g.draw.n / tot, B = g.behind.n / tot;
    const k = [A, D, B].map(x => Math.round(x * 10)); { const diff = 10 - k[0] - k[1] - k[2]; const i = [A, D, B].indexOf(Math.max(A, D, B)); k[i] += diff; }
    const keep = river ? 1 : flop ? 0.85 : 0.92;                                     // worse hands that stay worse
    const p = pass != null ? pass : river ? 0 : flop ? 0.12 : 0.06;                  // your chance against hands that beat you
    const v = Math.max(0.05, Math.min(0.95, Math.round((B * keep + D * (flop ? 0.65 : 0.8) + A * p) * 20) / 20));
    let topCat = -1, topN = 0; for (const c in g.ahead.cats) if (g.ahead.cats[c] > topN) { topN = g.ahead.cats[c]; topCat = +c; }
    const myCat = a.info.cat;
    const what = topCat < 0 ? '' : topCat === myCat ? (myCat === 0 ? ', mostly higher cards than yours' : myCat === 1 ? ', mostly a bigger pair or the same pair with a higher side card' : `, mostly ${CAT_PHRASE[topCat]} with higher cards`) : `, mostly ${CAT_PHRASE[topCat]}`;
    const rows = [];
    const tens = x => x === 10 ? 'All' : `${x} in 10`;
    if (k[0]) rows.push(`<li><b>${tens(k[0])}</b> beat you already${what}.</li>`);
    if (k[1]) rows.push(`<li><b>${tens(k[1])}</b> are worse but one card from a flush or straight.</li>`);
    if (k[2]) rows.push(`<li><b>${tens(k[2])}</b> are worse${river ? '' : flop ? ' (a few will still catch up with two cards to come)' : ''}.</li>`);
    return { k, v, rows: `<ul class="eqsplit">${rows.join('')}</ul>`, catchUp: !!(k[1] || (!river && k[2])) };
  }
  // estimate from sorting their likely hands into ones you beat and ones that beat you (one opponent)
  function splitEst(a, h, oe) {
    if (a.nOpp !== 1) return null;
    const c = sortOf(a, a.split, oe ? oe.v : null); if (!c) return null;
    const { k, v: ev } = c, river = a.street === 'river', they = a.oppWord === 'they';
    const adj = [c.catchUp ? 'take off a little for the worse hands that will catch up' : '', k[0] && !river && !oe ? 'add a little for the times a later card passes the hands that beat you' : ''].filter(Boolean);
    const sortStep = { q: `What does ${they ? 'their' : a.oppWord + "'s"} play say about their hand?`, viz: 'split', d: { k },
      a: `${readAction(a, h)} Picture the hands ${they ? 'they' : a.oppWord} would play this way, and sort them into ones that beat you and ones you beat:${c.rows}` };
    if (oe) return { kind: 'split', v: ev, short: `the hands you beat, plus your ${taught('outs') ? 'outs' : 'helping cards'} against the rest`,
      steps: [sortStep, ...oe.steps, { q: 'Put it together', a: (k[1] + k[2] === 0 ? `You beat none of them right now, so you win only when your card comes: about ${pct(oe.v)} of the time.`
        : k[0] === 0 ? `You already beat all of them${c.catchUp ? ', and you win most of those (a few catch up)' : ''}.`
        : `You win most of the ${k[1] + k[2]} in 10 you already beat${c.catchUp ? ' (a few catch up)' : ''}, and about ${pct(oe.v)} of the ${k[0]} in 10 that beat you.`) + ` Together: about <b>${pct(ev)}</b>.` }] };
    return { kind: 'split', v: ev, short: 'sorting their likely hands',
      steps: [sortStep,
        { q: 'So how often do you win?', a: `${k[1] + k[2] === 0 ? `You beat none of them right now${river ? ', so you rarely win' : ', so you win only when a later card passes them'}` : `Start from the hands you beat (${k[1] + k[2] === 10 ? 'all of them' : `${k[1] + k[2]} in 10`})${adj.length ? `, then ${listWords(adj)}` : ''}`}: about <b>${pct(ev)}</b>. A rough sort is enough; you only need to know which side of the line you're on.` }] };
  }
  // what one player did this round, in a few words
  function didWhat(h, seat, name) {
    const acts = h.actions.filter(x => x.street === h.street && x.seat === seat), last = acts[acts.length - 1];
    if (!last) return `${name} hasn't acted yet this round`;
    return ({ bet: `${name} bet`, raise: `${name} raised`, call: `${name} called`, check: `${name} checked`, allin: `${name} went all in` })[last.type] || `${name} acted`;
  }
  // several players: beat each one, so estimate each and multiply
  const MULTI_RULE = 'To win the pot your hand has to beat every player still in, so multiply your chances against each.';
  function multiEst(a, h, oe) {
    const each = (a.vsEach || []).map(x => { const c = sortOf(a, x.groups, oe ? oe.v : null); return c ? Object.assign({ name: x.name, seat: x.seat }, c) : null; });
    if (each.length < 2 || each.some(x => !x)) return null;
    const main = each[0], rest = each.slice(1);
    const prod = each.reduce((p, x) => p * x.v, 1), ev = Math.max(0.03, Math.round(prod * 100) / 100);
    const steps = [];
    if (oe) steps.push(...oe.steps);
    steps.push({ q: `Start with ${main.name}: what does their play say?`, viz: 'split', d: { k: main.k },
      a: `${didWhat(h, main.seat, main.name)}. ${a.aggressorSeat === main.seat ? readAction(a, h).replace(/^They /, `${main.name} `) + ' ' : ''}Sort the hands ${main.name} ${h.actions.some(x => x.street === h.street && x.seat === main.seat) ? 'would play this way' : 'likely holds'}:${main.rows}So you beat ${main.name} about <b>${pct(main.v)}</b> of the time${oe ? ', counting your outs against their better hands' : ''}.` });
    const same = [];   // players who did the same thing and give the same number share one line
    for (const x of rest) { const d = didWhat(h, x.seat, '\u0000'), v = pct(x.v), g = same.find(y => y.d === d && y.v === v); if (g) g.names.push(x.name); else same.push({ d, v, names: [x.name] }); }
    steps.push({ q: 'Do the same for the others', a: same.map((g, i) => `${g.names.length === 1 ? g.d.replace('\u0000', g.names[0]) : g.d.replace('\u0000', listWords(g.names)).replace("hasn't", "haven't")}: ${i ? `about <b>${g.v}</b>` : `you beat about <b>${g.v}</b> of ${g.names.length === 1 ? 'their' : "each one's"} likely hands`}.`).join(' ') });
    steps.push({ q: 'Put it together: you have to beat all of them', a: `${MULTI_RULE} ${each.map(x => pct(x.v)).join(' × ')} ≈ <b>${pct(ev)}</b>. That's why a hand that's fine against one player gets weak against several.` });
    return { kind: 'multi', v: ev, short: `your chance against each player, multiplied`, steps };
  }
  // before the flop: the matchup numbers worth knowing by heart, weighed over the hands they go all in with
  function matchup(h1, h2, v1, v2) {
    const hp = h1 === h2, vp = v1 === v2;
    if (hp && vp) return h1 > v1 ? ['a smaller pair', 0.81] : h1 < v1 ? ['a bigger pair', 0.19] : ['the same pair', 0.5];
    if (hp) { const over = (v1 > h1) + (v2 > h1); return over === 2 ? ['two cards higher than your pair', 0.55] : over === 1 ? ['one card higher than your pair', 0.7] : ['two cards lower than your pair', 0.82]; }
    if (vp) { const over = (h1 > v1) + (h2 > v1); return over === 2 ? ['a pair lower than both your cards', 0.45] : over === 1 ? ['a pair between your two cards', 0.3] : ['a pair higher than both your cards', 0.15]; }
    if (h1 === v1 && h2 === v2) return ['the same two cards', 0.5];
    if (h1 === v1 || h1 === v2 || h2 === v1 || h2 === v2) {
      const mine = h1 === v1 || h1 === v2 ? h2 : h1, theirs = v1 === h1 || v1 === h2 ? v2 : v1;
      return mine > theirs ? ['one of your cards with a smaller second card', 0.73] : ['one of your cards with a bigger second card', 0.27];
    }
    if (h2 > v1) return ['two cards lower than both of yours', 0.63];
    if (v2 > h1) return ['two cards higher than both of yours', 0.37];
    return h1 > v1 ? ['a mix, with your top card the highest', 0.59] : ['a mix, with their top card the highest', 0.41];
  }
  function preEstimate(a, range, rangePct, verb) {
    if (!range || !range.combos || !range.total) return null;
    const hr = a.hole.map(C.rankOf).sort((x, y) => y - x), mine = new Set(a.hole);
    const bins = {}; let tot = 0;
    for (const e of range.combos) {
      if (mine.has(e.a) || mine.has(e.b)) continue;
      const vr = [C.rankOf(e.a), C.rankOf(e.b)].sort((x, y) => y - x);
      const [lab, w] = matchup(hr[0], hr[1], vr[0], vr[1]);
      (bins[lab] = bins[lab] || { w: 0, p: w }).w += e.w; tot += e.w;
    }
    if (!tot) return null;
    const list = Object.entries(bins).map(([lab, b]) => ({ lab, share: b.w / tot, p: b.p })).sort((x, y) => y.share - x.share);
    const v = list.reduce((s, x) => s + x.share * x.p, 0);
    const shown = list.filter(x => x.share >= 0.06).slice(0, 4);
    const rows = shown.map(x => `<li><b>${Math.max(1, Math.round(x.share * 10))} in 10</b> hold ${x.lab}: you win about ${pct(x.p)}.</li>`).join('');
    return { kind: 'matchups', v, short: 'the matchup numbers',
      steps: [{ q: 'How often do you win? Use the matchup numbers', a: `People ${verb} with about the ${top(rangePct)} of hands: mostly pairs and high cards. Against ${a.clsName}, those hands split up like this:<ul class="eqsplit">${rows}</ul>Weigh them together: about <b>${pct(v)}</b>. The numbers worth knowing by heart: a bigger pair beats a smaller one about 4 times in 5; a pair against two higher cards is close to even (55%); sharing one card while your second card is smaller leaves you only about 1 in 4.` }] };
  }
  // the check step: the simulation, and why your estimate came out higher or lower
  function checkStep(a, est, sim) {
    const d = est.v - sim, they = a.oppWord === 'they';
    let off = Math.abs(d) <= 0.05 ? 'close enough to decide on, which is all you need at a real table.'
      : d > 0 ? (est.kind === 'outs' ? 'a bit high: some of the cards that help you also help them, or they already have a better hand when your card comes.' : est.kind === 'split' ? 'a bit high: some hands you beat now still catch up.' : est.kind === 'multi' ? 'a bit high: with several players, one of them often catches up even when the others don\'t.' : 'a bit high: suits and straights shift these matchups a few points.')
      : (est.kind === 'outs' ? 'a bit low: your hand also wins sometimes without help.' : est.kind === 'split' ? 'a bit low: some hands that beat you now get passed by a later card.' : est.kind === 'multi' ? 'a bit low: when you beat one player you often beat the others too, so multiplying counts a little short.' : 'a bit low: suits and straights shift these matchups a few points.');
    if (Math.abs(d) > 0.1) off = off.replace(/^a bit/, 'quite').replace('counts a little short', 'counts short').replace('a few points', 'by more than you might expect');
    return { q: 'Check it: what does the simulation say?', a: `The coach deals out the rest of the cards a few thousand times against the hands ${they ? 'they' : a.oppWord} likely ${they ? 'hold' : 'holds'}, and you win <b>${pct(sim)}</b>. Your estimate was ${pct(est.v)}: ${off}` };
  }
  function compareViz(est, sim, need) { return { viz: 'compare', d: { est, sim, need } }; }
  // the whole walk-through after the flop: price, estimate, check, decision
  // Share of its win chance a hand collects when it calls before the river, by hand kind
  // [nothing, weak pair, drawing, medium, strong, monster]; the same numbers the skilled opponents use. Smaller bets shrink
  // the cut (later bets are small too), except for hands with nothing: they rarely last to the river whatever the size.
  const REALIZE = [0.65, 0.8, 1, 0.9, 1, 1];
  // simRaw/simAfter: also show the simulation's number counted the same way (when the verdict leans on it)
  function keepLine(a, raw, keep, after, simRaw, simAfter) {
    const sim = simRaw != null ? ` The simulation's ${pct(simRaw)} becomes about ${pct(simAfter)}.` : '';
    return `That ${pct(raw)} counts every card to the river. With a hand like this you rarely get there for one call: more bets usually come${a.inPos ? '' : ' (and acting first, you face each one before you see what they do)'}, so you'd often fold before the end. A rough rule of thumb: count on about ${Math.round(keep * 100)}% of it: ${pct(raw)} × ${(keep).toFixed(2)} ≈ <b>${pct(after)}</b>.${sim}`;
  }
  function postLadder(a, x) {
    const steps = [];
    if (x.facing) steps.push(priceStep(a));
    const simRaw = x.simRaw != null ? x.simRaw : x.sim;
    const agree = x.est && Math.abs(x.est.v - simRaw) <= 0.05;
    if (x.est) steps.push(...x.est.steps, ...(agree ? [] : [checkStep(a, x.est, simRaw)]));
    else steps.push({ q: 'How often do you win?', a: `${a.nOpp > 1 ? `With ${a.nOpp} players still in, sorting their hands one by one is hard, so judge the hand itself. Each extra player is one more chance that someone holds something better. ` : ''}Your ${a.info.name.toLowerCase()} is <b>${a.strength}</b> here. The simulation puts your chance at about <b>${pct(simRaw)}</b>.` });
    if (x.keep != null && x.keep < 1) steps.push({ q: 'Will you get to see every card?', a: keepLine(a, x.est ? x.est.v : simRaw, x.keep, x.est ? x.estCall : x.sim, x.est && !x.sameSide ? simRaw : null, x.sim) });
    const need = a.required, r = x.rec.type, estV = x.est ? (x.estCall != null && x.facing ? x.estCall : x.est.v) : null;
    const num = estV != null && x.sameSide ? `About ${pct(estV)}` : capF(pct(x.sim));
    let v;
    if (x.facing) {
      if (r === 'raise' && a.semi) v = `${x.sim >= need ? `${num} ${vsNeed(estV != null && x.sameSide ? estV : x.sim, need, true)}, so calling is fine` : `Your chance is a little short of the ${pct(need)} you need, but the ${chips(x.behind)} chips still in the stacks make up the gap`}. Raising does more: they often fold a weak hand and the pot is yours now, and when they call you still have your draw: <b>raise</b>.`;
      else if (r === 'raise') v = `You win most of the time (${pct(x.sim)}), far more than the ${pct(need)} you need: <b>raise</b>, so more chips go in while you're ahead.`;
      else if (r === 'call' && x.implied && x.sim < need) v = `Your chance is a little short of the ${pct(need)} you need. But ${chips(x.behind)} chips are still in the stacks, and when your card comes you can win some of them later. That makes up the gap: <b>call</b>.`;
      else if (r === 'call') v = `${num} ${vsNeed(estV != null && x.sameSide ? estV : x.sim, need, true)}: <b>call</b>.`;
      else v = `${num} ${vsNeed(estV != null && x.sameSide ? estV : x.sim, need, false)}: <b>fold</b>.`;
      if (estV != null && !x.sameSide) v += ` Your estimate (${pct(estV)}) and the simulation (${pct(x.sim)}) land on opposite sides of the line, so this one is close, and close calls cost little either way.`;
    } else {
      const reason = a.betWhy || a.checkWhy || '';
      v = `${r === 'bet' ? '<b>Bet</b>' : '<b>Check</b>'}${reason ? `: ${reason}` : ''}.`;
    }
    if (agree && x.sameSide !== false) v += ` <span class="faint">The simulation agrees: ${pct(simRaw)}${x.keep != null && x.keep < 1 ? `, or ${pct(x.sim)} counting the bets to come` : ''}.</span>`;
    steps.push(Object.assign({ q: x.facing ? 'So call or fold?' : 'So bet or check?', a: v }, compareViz(estV != null ? estV : x.sim, x.sim, x.facing ? need : null)));
    // open by default when there's a real decision; a weak hand checking stays one tap away
    return { title: 'Work it out like you would at the table', steps, post: true, open: x.facing || a.handBucket !== 'weak' };
  }

  // ---------- postflop ----------
  function recPost(g, h, a) {
    const L = a.L, st = stageNow();
    const why = [], math = [], how = [];
    const info = a.info, eq = a.eq;
    const draw = info.drawLevel >= 2;
    const river = h.street === 'river';
    const facing = a.toCall > 0;
    const wasPFR = h.preflopRaiser === a.seat;
    a.handBucket = bucketOf(info, eq, river);
    const strong = a.handBucket === 'strong', medium = a.handBucket === 'medium';
    const B = f => {
      const to = L.isBet ? Math.round(a.pot * f) : Math.round(L.currentBet + (a.pot + a.toCall) * f);
      return Math.max(L.minTo, Math.min(L.maxTo, to));
    };
    const opp = a.nOpp > 1 ? 'your opponents' : a.oppWord;
    let rec;
    const looksBig = info.made >= 4 && !strong;
    const bucketWhat = { strong: 'likely the best hand right now', medium: 'often the best if few chips go in, but if a lot go in, someone usually holds a better hand', draw: 'not much yet, but several cards still to come would give you a strong hand', weak: river ? 'it rarely beats what they hold' : 'it rarely ends up the best hand once all the cards are out' }[a.handBucket];
    why.push({ s: 1, html: `Your hand: <b>${info.name.toLowerCase()}</b>${info.detail && info.detail !== info.name && info.cat > 0 ? `: ${info.detail.toLowerCase()}` : ''}. Here that's <b>${a.strength}</b>: ${bucketWhat}${looksBig ? `: it sounds big, but on this board${a.nOpp > 1 ? ` against ${a.nOpp} players` : ''} enough hands beat it` : ''}.` });
    let eqLine = `Against the hands ${opp} likely ${a.nOpp > 1 ? 'have' : 'has'}, you win <b>${friendly(eq)}</b> (${pct(eq)}${river ? '' : ' by the end of the hand'}).`;
    // chips still behind after calling: what you can win later when your card comes (nothing if either player is all in)
    const behind = Math.max(0, a.eff - (L.myBet || 0) - a.toCall);
    const anyDraw = info.drawLevel >= 1 && info.made <= 1 && !river;
    // on the flop a call only pays for the turn card if another bet is likely, so a drawing hand counts the turn only
    const o0 = a.outs;
    const turnOnly = facing && h.street === 'flop' && anyDraw && behind > a.pot && o0 && o0.count && o0.byRiver != null;
    const eqUse = turnOnly ? Math.max(0, eq - (o0.byRiver - o0.next)) : eq;
    const dirty = o0 && o0.groups && (o0.groups['Weak flush'] || (a.tex && a.tex.paired) || (info.drawLevel === 2 && !o0.groups['Flush'] && !o0.groups['Straight'])); // your card may still lose: a higher flush, or a full house on a paired board
    // Before the river, a weak or medium hand rarely sees every card for one call: more bets usually follow, and it often
    // has to fold first, so it collects less than its simulated share (equity realization). Draws and strong hands keep theirs.
    const rb = facing ? EQ.bucket(a.hole[0], a.hole[1], h.board) : 5;
    const keep = facing && !river && behind > 0 && REALIZE[rb] < 1
      ? Math.round((1 - (1 - REALIZE[rb]) * Math.max(rb === 0 ? 0.85 : 0.5, Math.min(1, a.required / 0.3)) * (a.inPos ? 0.75 : 1)) * 20) / 20 : 1;
    const eqCall = eqUse * keep;
    // how many more chips the pot would need for this call to break even, using the same win chance as the verdict
    const shortBy = eqCall > 0 ? Math.max(0, a.toCall / eqCall - (a.pot + a.toCall)) : Infinity;
    const implied = anyDraw && behind > 0 && shortBy <= behind * (dirty ? 0.1 : 0.2);
    a.keep = keep; a.eqRaw = eqUse;
    if (facing) a.callEV = eqCall * (a.pot + a.toCall) - a.toCall;
    a.impliedOk = implied; a.eqUse = eqCall;
    // the estimate you could make at the table: outs for a draw, otherwise a sort of their likely hands
    a.spot = facing ? (h.raisesThisStreet >= 2 ? 'facing-raise' : 'facing-bet') : (wasPFR && h.street === 'flop' ? 'cbet' : 'checked-to');
    const mult = (h.street === 'turn' || turnOnly) ? 2 : 4;
    const drawEst = anyDraw && o0 && o0.count && info.made <= 1;
    const oeIn = drawEst ? outsEst(a, o0, mult, dirty, true) : null;
    const est = (a.nOpp > 1 ? multiEst(a, h, oeIn) : splitEst(a, h, oeIn)) || (drawEst ? outsEst(a, o0, mult, dirty) : null);
    const sim = facing ? eqCall : eq;
    const estCall = est ? est.v * keep : null;
    const sameSide = est && facing ? (estCall >= a.required) === (eqCall >= a.required) : true;
    a.est = est ? est.v : null; a.estShort = est ? est.short : '';
    if (est) eqLine = `Your estimate: you win about <b>${pct(est.v)}</b> (${est.short}). The coach's simulation says ${pct(facing ? eqUse : eq)}.`;
    const numTxt = x => est && sameSide ? `About ${pct(estCall != null && facing ? estCall : est.v)}` : pct(x);
    if (facing) {
      a.spot = h.raisesThisStreet >= 2 ? 'facing-raise' : 'facing-bet';
      a.skill = strong ? 'value' : draw ? 'draws' : medium ? 'bluff-catch' : 'discipline';
      const need = a.required, ok = eqCall >= need, ev = a.callEV;
      why.push({ s: 1, tag: 'act', html: `${a.aggressorName || 'They'} ${h.raisesThisStreet >= 2 ? 'raised' : 'bet'}. Call ${chips(a.toCall)} and the pot is ${chips(a.pot + a.toCall)}, so you need to win <b>${needW(need)}</b> (${pct(need)}) to break even.` });
      why.push({ s: 1, tag: 'act', html: eqLine });
      if (turnOnly && eqUse < eq - 0.02) why.push({ s: 1, tag: 'act', html: `That ${pct(eq)} assumes you see both the turn and the river. This call only pays for the turn: if your card misses, expect another bet. Counting the turn only, you win about <b>${pct(eqUse)}</b>.` });
      if (keep < 1) why.push({ s: 1, tag: 'act', html: keepLine(a, est ? est.v : eqUse, keep, est ? estCall : eqCall, est && !sameSide ? eqUse : null, eqCall) });
      if (strong && L.canRaise && (eq >= 0.6 || (info.made >= 5 && eq >= 0.5))) {
        rec = { type: 'raise', to: Math.round(Math.min(L.maxTo, L.currentBet * 3)) };
        why.push({ s: 1, tag: 'verdict', html: `You win about ${pct(eq)}${a.nOpp > 1 ? ` against all ${a.nOpp} of them` : ''}: <b>raise</b>. Worse hands that called this bet usually call a raise too, so more chips go in while you're the favorite.` });
      } else if (draw && h.street === 'flop' && a.nOpp === 1 && h.raisesThisStreet < 2 && L.canRaise && (ok || implied) && behind >= L.currentBet * 3) {
        // semi-bluff: a draw that could call anyway raises instead, so it can also win when they fold
        rec = { type: 'raise', to: Math.round(Math.min(L.maxTo, L.currentBet * 3)) }; a.semi = true;
        why.push({ s: 1, tag: 'verdict', html: `Calling is fine here, but raising does more: a [[semi-bluff|semi-bluff]]. ${a.aggressorName || 'They'} will often fold a weak hand to a raise and the pot is yours right now; when they call, you still win about ${pct(eqUse)} by the river, and the pot is bigger when your card comes.` });
      } else if (ok) {
        rec = { type: 'call' };
        why.push({ s: 1, tag: 'verdict', html: `${numTxt(eqCall)} ${vsNeed(est && sameSide ? (estCall != null ? estCall : est.v) : eqCall, need, true, true)}: <b>call</b>.${turnOnly ? '' : Math.round(ev) >= 1 ? ` Make this call many times and you'd gain about ${chipsN(ev)} each time, on average.` : ' It only just pays: close to break-even.'}` });
      } else if (implied) {
        rec = { type: 'call' };
        const short = Math.round(shortBy), card = a.outs && a.outs.count ? `one of the ${a.outs.count} cards that help you` : 'the card you need';
        why.push({ s: 1, tag: 'verdict', html: short >= 1
          ? `On the numbers alone this call loses: the pot is about ${chipsN(short)} too small. But you're waiting on a card: when ${card} comes, you can win more later, because ${chips(behind)} chips are still in the stacks after you call. You only need to win ${chipsN(short)} of them${aside('implied-odds', ' ([[implied-odds|implied odds]])')}. <b>Call</b>.`
          : `On the numbers alone this call about breaks even. And you're waiting on a card: when ${card} comes, you can win more later, because ${chips(behind)} chips are still in the stacks after you call${aside('implied-odds', ' ([[implied-odds|implied odds]])')}. <b>Call</b>.` });
      } else {
        rec = { type: 'fold' };
        const why2 = anyDraw && behind > 0 && shortBy < Infinity
          ? ` Hitting your card won't fix that: the pot is ${Math.round(shortBy) >= 1 ? chipsN(Math.round(shortBy)) : 'a little'} too small, and you'd rarely win that much more from the ${chipsN(behind)} left${dirty ? ', especially since some of your cards also help them' : ''}.`
          : anyDraw && behind === 0 ? ' No chips are left to win later, so only this pot counts.' : Math.round(-ev) >= 1 ? ` Make this call many times and you'd lose about ${chipsN(-ev)} each time, on average.` : ' It only just falls short: close to break-even, so folding costs little.';
        why.push({ s: 1, tag: 'verdict', html: `${numTxt(eqCall)} ${vsNeed(est && sameSide ? (estCall != null ? estCall : est.v) : eqCall, need, false)}: <b>fold</b>.${why2}` });
      }
      if (est && !sameSide) why.push({ s: 1, tag: 'verdict', html: `Close call: your estimate (${pct(estCall)}) and the simulation (${pct(eqCall)}) land on opposite sides of the ${pct(need)} line. Close calls cost little either way.` });
      math.push(`Pot after you call: ${chips(a.pot)} + ${chips(a.toCall)} = ${chips(a.pot + a.toCall)}`);
      math.push(`Needed = ${chips(a.toCall)} ÷ ${chips(a.pot + a.toCall)} = ${pct(need)}`);
      how.push(...potOddsHow(a.toCall, a.pot, need));
      how.push(`Average result of calling = ${pct(eqCall)} × ${chips(a.pot + a.toCall)} − ${chips(a.toCall)} = ${evTxt(ev)} per call, on average (you win the whole pot that share of the time, minus what you paid).`);
    } else {
      a.spot = wasPFR && h.street === 'flop' ? 'cbet' : 'checked-to';
      a.skill = strong ? 'value' : draw ? 'draws' : 'initiative';
      const checkedTo = h.actions.some(x => x.street === h.street && x.type === 'check' && x.seat !== a.seat);
      const lead = checkedTo ? `${a.nOpp > 1 ? 'The others' : a.oppWord} checked.` : 'Nobody has bet yet.';
      if (strong && river && (eq < 0.8 || (eq < 0.92 && a.tex && (a.tex.flushy || a.tex.straighty) && !info.terms.includes('nut-flush')))) {
        // on the river only hands that can beat something call, so a hand that wins often against everything wins far less against callers
        const small = a.nOpp === 1 && (a.inPos || checkedTo);
        rec = small ? { type: 'bet', to: B(0.33), frac: 0.33 } : { type: 'check' };
        if (small) a.betWhy = 'a small bet gets called by some worse hands; a big one only by better ones';
        else a.checkWhy = 'on the river mostly better hands call a bet, so check';
        why.push({ s: 1, tag: 'verdict', html: `${lead} ${eqLine} But no cards are left, so worse hands only call if the bet is cheap; most hands that call a big bet beat you. ${small ? 'A small <b>bet</b> (a third of the pot) still gets paid by some worse hands.' : '<b>Check</b>.'}` });
      } else if (strong) {
        const f = a.tex.label === 'wet' ? 0.7 : 0.55;
        rec = { type: 'bet', to: B(f), frac: f };
        a.betWhy = 'with a strong hand, a bet gets worse hands to put in more chips';
        why.push({ s: 1, tag: 'verdict', html: `${lead} ${eqLine} <b>Bet</b>: worse hands will still call, adding chips to a pot you'll likely win${river ? '' : '. Check, and the next card comes free: it could give them a better hand'}.` });
        why.push({ s: 2, tag: 'size', html: `About ${Math.round(f * 100)}% of the pot: as much as worse hands will still call${a.tex.label === 'wet' && !river ? ': a bit more when many hands are one card from a flush or straight, so they pay more to see that card' : ''}.${st >= 3 ? ' A [[value-bet|value bet]].' : ''}` });
      } else if (medium && info.made >= 1) { // no pair: worse hands rarely call, so the bluff and c-bet rules below decide
        if (a.nOpp === 1 && (a.inPos || wasPFR) && !river) {
          rec = { type: 'bet', to: B(0.4), frac: 0.4 };
          a.betWhy = 'a small bet against one player gets called by worse hands and makes them put in chips to see the next card';
          why.push({ s: 1, tag: 'verdict', html: `${lead} ${eqLine} Against one player${a.inPos ? ', acting last' : ', after raising before the flop'}, a small <b>bet</b> (40% of the pot) gets called by worse hands and makes them pay to see the next card. A big bet only gets called by better ones.` });
          why.push({ s: 4, tag: 'size', html: 'The names for this: [[thin-value|thin value]] (betting a medium hand because worse ones still call) and [[protection|protection]] (making players who hope for a card pay to see it).' });
        } else if (a.nOpp >= 2 && !river && eq >= 0.5) {
          rec = { type: 'bet', to: B(0.5), frac: 0.5 };
          a.betWhy = `against ${a.nOpp} players, winning ${pct(eq)} puts you well ahead of each of them, so a bet gets paid by worse hands and charges the ones hoping for a card`;
          why.push({ s: 1, tag: 'verdict', html: `${lead} ${eqLine} With ${a.nOpp} players in, an even share would be about ${pct(1 / (a.nOpp + 1))}. ${pct(eq)} is well ahead of that, so <b>bet</b> about half the pot: worse hands pay, and the ones hoping for a card must pay to see it.` });
        } else {
          rec = { type: 'check' };
          const diff = a.nOpp > 1 ? `against ${a.nOpp} players` : river ? 'on the river (no cards left, so worse hands just fold)' : 'when you act first and didn\'t raise before the flop';
          a.checkWhy = `with a medium hand ${diff}, a bet mostly gets called by better hands, so keep the pot small`;
          why.push({ s: 1, tag: 'verdict', html: `${lead} ${eqLine} With a medium hand ${diff}, a bet mostly gets called by better hands. <b>Check</b> and keep the pot small.` });
          why.push({ s: 4, html: 'Checking to keep the pot small is called [[pot-control|pot control]].' });
        }
      } else if (draw && !river && (a.inPos || a.nOpp <= 2)) {
        rec = { type: 'bet', to: B(0.55), frac: 0.55 };
        a.betWhy = 'one card from a strong hand, a bet can win the pot now if they fold, and if they call, your card can still come';
        why.push({ s: 1, tag: 'verdict', html: `${lead} You're one card short of a strong hand (a draw). A <b>bet</b> (about half the pot) wins the pot now if they all fold, and if they call, your card can still come.${aside('semi-bluff', " That's a [[semi-bluff|semi-bluff]].")}` });
      } else if (wasPFR && h.street === 'flop' && a.nOpp === 1 && (a.inPos ? a.tex.label === 'dry' || (a.tex.label !== 'wet' && eq >= 0.3) : (a.tex.label === 'dry' && eq >= 0.25) || (a.tex.label !== 'wet' && eq >= 0.38))) {
        // acting first, a bet with nothing gets called or raised more often, so it needs a little more going for it
        rec = { type: 'bet', to: B(0.33), frac: 0.33 };
        a.betWhy = 'you raised before the flop, so they expect a strong hand, and most hands get nothing from a board like this';
        why.push({ s: 1, tag: 'verdict', html: `You raised before the flop, so ${a.oppWord} expects a strong hand. Most hands get nothing from ${a.tex.label === 'dry' ? 'three cards like these' : 'these three cards'} (no pair, nothing close to a flush or straight): a small <b>bet</b> (a third of the pot) often makes them fold, and it risks little.${aside('c-bet', " That's a [[c-bet|continuation bet]].")}` });
      } else if (a.nOpp === 1 && R.barrelSpot(h, a.seat) && (R.barrelSpot(h, a.seat).scare || eq >= 0.25)) {
        // a second bet (a barrel) on the turn after the flop bet was called
        const bs = R.barrelSpot(h, a.seat), f = 0.55;
        rec = { type: 'bet', to: B(f), frac: f };
        a.spot = 'barrel';
        a.betWhy = bs.scare ? 'the turn card is one your bets say you could hold, and it helps few of the hands that only called' : 'many hands that called one bet fold to a second, and you still have chances if they call';
        why.push({ s: 1, tag: 'verdict', html: `You bet the flop and ${a.oppWord} called. ${bs.scare ? `The ${RANKW[bs.rank]} on the turn is a card your bets say you could hold, and it rarely helps the hands that just call a flop bet.` : `You still win about ${pct(eq)} if they call, because a later card can give you the best hand.`} A second <b>bet</b> (about half the pot) takes the pot often: many hands that call one bet can't take another.${aside('barrel', ' Betting again on the next card is called a [[barrel|barrel]].')}` });
      } else if (river && a.nOpp === 1 && eq < 0.2 && R.lastTurnAggressor(h, a.seat)) {
        // a river bluff: the hand can't win at showdown, and the story of the earlier bets says strong
        const f = 0.66, be = f / (1 + f), both = h.actions.some(x => x.street === 'flop' && x.seat === a.seat && (x.type === 'bet' || x.type === 'raise'));
        rec = { type: 'bet', to: B(f), frac: f };
        a.spot = 'river-bluff';
        a.betWhy = `your hand can't win if they call, but your bets so far say strong; a bet this size pays if they fold more than ${pct(be)} of the time`;
        why.push({ s: 1, tag: 'verdict', html: `${lead} Your hand loses to almost anything they'd show (you win ${friendly(eq)}), so checking gives the pot away. You bet the turn${both ? ' after betting the flop' : ''}: a strong hand would bet again here, and ${a.oppWord} can't tell this hand apart from one. A <b>bet</b> of about two thirds of the pot risks 2 chips to win 3, so it pays if they fold more than ${pct(be)} of the time. Many hands that called ${both ? 'twice ' : ''}hoping for a card fold now.${aside('bluff', " That's a [[bluff|bluff]].")}` });
      } else if (checkedTo && a.nOpp === 1 && a.inPos && !river && a.spot !== 'cbet' && eq >= 0.12) { // the flop after your raise has its own rule just above
        const f = 0.4, be = f / (1 + f);
        rec = { type: 'bet', to: B(f), frac: f };
        a.betWhy = `they checked, so they likely have little; a small bet pays if they fold more than ${pct(be)} of the time`;
        why.push({ s: 1, tag: 'verdict', html: `${lead} A check usually means a hand they don't want to bet. A small <b>bet</b> (40% of the pot) risks 4 chips for every 10 in the pot, so it makes money if they fold more than about ${pct(be)} of the time (4 ÷ 14). Players who check fold to a bet more often than that. If they call, you still win ${est ? 'about ' + pct(est.v) : friendly(eq)}, and you act last on the next card.` });
      } else {
        rec = { type: 'check' };
        if (medium) { // no pair, but a fair share of wins: still a check, for a different reason
          a.checkWhy = river ? 'with no pair, a bet only gets called by hands that beat you' : 'with no pair yet, a bet gets called by any pair and folds out the hands you beat, so check and see the next card for free';
          why.push({ s: 1, tag: 'verdict', html: river ? `You have no pair, though you'd win about ${pct(eq)} if the cards were shown now. No cards are left, so a bet only gets called by hands that beat yours. <b>Check</b>.` : `No pair yet, though you win about ${pct(eq)} against the hands they likely hold, partly by pairing up on a later card. A bet gets called by any pair and makes the hands you beat fold. <b>Check</b> and see the next card for free.` });
        } else {
        a.checkWhy = river ? 'your hand is weak and no cards are left, so a bet only gets called by better hands' : `your hand is weak${a.nOpp >= 2 ? ' and bluffing several players rarely works' : ''}, so check and see the next card without paying`;
        why.push({ s: 1, tag: 'verdict', html: river ? `Your hand is weak (you win ${est ? 'about ' + pct(est.v) : friendly(eq)}) and no cards are left: a bet only gets called by better hands. <b>Check</b>.` : `Not much yet (you win ${est ? 'about ' + pct(est.v) : friendly(eq)}). <b>Check</b>: if nobody bets, you see the next card for free.${a.nOpp >= 2 ? ' Bluffing several players rarely works.' : ''}` });
        }
      }
      how.push(equityHow(eq, a.nOpp > 1 ? 'they' : a.oppWord, false));
    }
    // outs: what you can hit, and which number to use for a call
    if (a.outs && a.outs.count && (draw || info.made <= 2) && !(est && est.kind === 'outs')) {
      const o = a.outs, flop = h.street === 'flop';
      const OUTW = { 'Straight flush': 'a straight flush', 'Full house or better': 'a full house or better', 'Flush': 'a flush', 'Weak flush': 'a flush that a higher flush could beat', 'Straight': 'a straight', 'Set': 'three of a kind', 'Trips': 'three of a kind', 'Two pair': 'two pair', 'Overcard to top pair': 'a pair higher than every board card' };
      const groups = Object.entries(o.groups).map(([k, v]) => `${v.length} give${v.length === 1 ? 's' : ''} ${OUTW[k] || lower(k)}`).join(', ');
      const est4 = Math.min(100, o.count * 4 - Math.max(0, o.count - 8));
      why.push({ s: 3, html: `<b>${o.count} [[outs|${o.count === 1 ? 'out' : 'outs'}]]</b> (${groups}): ${o.count === 1 ? 'a card that' : 'cards that'} would likely make you the best hand. Chance the next card is one: about <b>${o.count * 2}%</b> (${o.count} × 2). Your win chance above (${pct(eq)}) is the better number: it also counts the times one of these cards comes and they still win.${flop ? ` By the river: about ${est4}%: but only if you see both cards. If you'll face another bet on the turn, count on the ${o.count * 2}%.` : ''}` });
      math.push(`Outs: ${o.count} of ${o.unseen} unseen cards → next card ${pct(o.next)}${flop ? `, by the river ${pct(o.byRiver)}` : ''}`);
      how.push(`${taught('outs') ? 'Outs' : 'Cards that help you'}: ${o.count} of the ${o.unseen} cards you can't see help you, so the next card is one of them ${o.count} ÷ ${o.unseen} = ${pct(o.next)} of the time. Shortcut: each card that helps you is worth about 2% per card still to come, so multiply by 2 with one card to come and by 4 with two. With more than 8, take off the amount over 8: ×4 guesses too high when many cards help you.`);
    }
    math.push(`You win ≈ ${pct(eq)} against the hands they likely hold (simulated)`);
    if (a.toCall) math.push(`Average result of calling ≈ ${pct(a.eqUse != null ? a.eqUse : eq)} × ${chips(a.pot + a.toCall)} − ${chips(a.toCall)} = ${evTxt(a.callEV)}`);
    if (facing) how.push(equityHow(eq, a.nOpp > 1 ? 'they' : a.oppWord, false));
    if (a.tex) why.push({ s: 4, html: `Board: ${a.tex.label === 'wet' ? '[[wet-board|wet]]: many hands are one card from a flush or straight' : a.tex.label === 'dry' ? '[[dry-board|dry]]: few hands are close to a flush or straight' : 'in between: some hands are close to a flush or straight'}${a.tex.paired ? ', [[paired-board|paired]] (two cards of one rank)' : ''}${a.tex.suitTag === 'monotone' ? ', [[monotone|all one suit]]: a flush is already possible' : ''}.` });
    if (a.spr != null && a.spr < 3 && !river) why.push({ s: 4, html: `[[spr|Stack-to-pot ratio]] ${a.spr.toFixed(1)}: only about ${a.spr.toFixed(1)} pots' worth of chips are left to bet, so with a strong hand, plan to go all in.` });
    if (!(est && est.kind === 'split')) { const sp = eqSplit(a, st); if (sp) { const i = why.findIndex(w => w.html.includes(eqLine)); if (i >= 0) why.splice(i + 1, 0, { s: 1, tag: 'split', html: sp }); } }
    a.rec = rec; a.why = why; a.math = math; a.how = how;
    a.ladder = postLadder(a, { est, sim, sameSide, rec, facing, implied, behind, keep, simRaw: facing ? eqUse : eq, estCall });
    a.headline = headlineFor(rec, a);
  }

  function posTerm(pos) { return (PK.Pos && PK.Pos.TERM[pos]) || 'position'; }
  function lower(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function potWord(f) { return f < 0.4 ? 'about a third of the pot' : f < 0.58 ? 'about half the pot' : f < 0.8 ? 'about two-thirds of the pot' : f < 1.15 ? 'about the size of the pot' : 'more than the pot'; }
  function sizeWord(to, a) {
    if (a.street === 'preflop') return bbs(to / a.bb);
    if (a.L.isBet) return potWord(to / Math.max(1, a.pot));
    return `${(to / Math.max(1, a.L.currentBet)).toFixed(1)}× their bet`;
  }

  function headlineFor(rec, a) {
    const t = rec.type;
    if (t === 'raise' || t === 'bet') {
      if (!rec.to) return t === 'bet' ? 'Bet' : 'Raise';
      if (a.L && rec.to >= a.L.maxTo && (a.L.maxTo > a.L.minTo * 1.5 || a.street !== 'preflop')) return `All in (${chipsN(rec.to)})`;
      return `${t === 'bet' ? 'Bet' : 'Raise to'} ${chips(rec.to)} (${sizeWord(rec.to, a)})`;
    }
    return { call: `Call ${chips(a.toCall)}`, check: 'Check', fold: 'Fold' }[t];
  }

  function termsFor(a) {
    const t = new Set(a.info.terms || []);
    if (a.street === 'preflop') { t.add('preflop'); t.add('hole-cards'); if (a.raises) t.add('raise'); if (a.raises >= 2) t.add('three-bet'); t.add(posTerm(a.pos)); t.add('position'); if (a.limpers) t.add('limp'); }
    else { t.add(a.street); t.add('board'); if (a.toCall) { t.add('pot-odds'); t.add('call'); } else t.add('check'); }
    if (a.outs && a.outs.count) { t.add('outs'); t.add('rule-of-2-and-4'); }
    if (a.rec.type === 'bet' && a.handBucket === 'strong') t.add('value-bet');
    if (a.spot === 'cbet') t.add('c-bet');
    if (a.spot === 'barrel') t.add('barrel');
    if (a.spot === 'river-bluff') t.add('bluff');
    if (a.info.drawLevel >= 2 && a.rec.type === 'bet') t.add('semi-bluff');
    if (a.tex) t.add(a.tex.label === 'wet' ? 'wet-board' : a.tex.label === 'dry' ? 'dry-board' : 'board-texture');
    if (a.toCall) t.add('equity');
    if (a.inPos) t.add('in-position'); else if (a.street !== 'preflop') t.add('out-of-position');
    if (a.nOpp >= 2) t.add('multiway'); else t.add('heads-up');
    return [...t];
  }

  // ---------- grading ----------
  const GRADES = ['great', 'good', 'inaccuracy', 'mistake', 'blunder'];
  function scale(loss, pot) {
    const rel = loss / Math.max(1, pot);
    return rel < 0.03 ? 'good' : rel < 0.08 ? 'inaccuracy' : rel < 0.18 ? 'mistake' : 'blunder';
  }
  // "from the hijack" once seats are taught; before that, how many players are left behind you
  function seatFrom(a) { const st = stageNow(); return named(a.pos, st) ? `from ${P().the(a.pos, false)}` : `with ${a.behind} player${a.behind === 1 ? '' : 's'} still to act after you`; }
  function raiseFrom(a) { const st = stageNow(); return a.raiserPos && named(a.raiserPos, st) ? `a raise from ${P().the(a.raiserPos, false).replace(/ \([^)]*\)$/, '')} (usually their ${top(a.raiserRange || 0.15)})` : `a raise (usually their ${top(a.raiserRange || 0.15)})`; }
  // why a non-pair hand below the calling line loses to a raise: high cards get dominated, low cards start behind
  const beatenBy = (cls, tail) => cls && 'AKQJT'.includes(cls[0])
    ? `${stageNow() >= 2 ? `you're often [[dominated|dominated]]: they hold` : 'they often hold'} one of your cards with a better second card (A-K against your A-9)${tail ? ', so when you both pair, they win' : ''}`
    : 'most hands people raise hold a card higher than both of yours, so you start behind and usually need a lucky flop to catch up';
  function spotPraise(a) {
    const p = a.handPct, hand = a.clsName, t = a.rec.type;
    switch (a.spot) {
      case 'vs-allin': return t === 'call' ? `Right: calling needs you to win ${pct(a.required)} of the time, and you win about ${pct(a.eq)}.` : `Right: calling needs you to win ${pct(a.required)} of the time, and you win only about ${pct(a.eq)}.`;
      case 'open': case 'vs-limp':
        if (a.pos === 'BB' && a.L.canCheck) return t === 'check' ? 'Right: the flop is free (nothing more to pay), so never fold here.' : `Right: ${hand} (${top(p)}) is in the top ${pctN(a.thr)}% that raises from the big blind ${a.thr > 0.2 ? 'when only the small blind called' : 'when nobody else has'}.`;
        return t === 'raise' ? `Right: ${hand} (${top(p)}) is ${lineWord(p, a.thr || a.rfi)} the ${top(a.thr || a.rfi)} line ${seatFrom(a)}. Raising beats just calling: a raise can make everyone fold, and a call can't.` : `Right: ${hand} (${top(p)}) is ${lineWord(p, a.thr || a.rfi)} the ${top(a.thr || a.rfi)} line ${seatFrom(a)}, so fold: ${a.pos === 'SB' ? 'you would play a weak hand while acting first on every round after the flop' : 'too often a player still to act holds something better'}.`;
      case 'vs-raise':
        return t === 'raise' ? `Right. ${hand} is in the best ${pctN(a.tbT)}% of hands: re-raise (raise on top of their raise).` : t === 'call' ? `Right: against ${raiseFrom(a)} you call with about the ${top(a.callT)}, and ${hand} (${top(p)}) is in it.` : `Right: against ${raiseFrom(a)} you want about the ${top(a.callT)}. ${hand} (${top(p)}) isn't in it${a.domShown && a.cls && a.cls.length === 3 ? `: ${beatenBy(a.cls)}` : ''}.`;
      case 'vs-3bet':
        return t === 'raise' ? `Right: ${hand} (${top(p)}) is one of the very best hands (${a.bestSet || 'A-A, K-K, Q-Q or A-K'}): raise again.` : t === 'call' ? `Right: ${hand} (${top(p)}) is good enough to keep playing against ${a.raises >= 3 ? 'three raises' : 'a raise on top of a raise'}.` : `Right: ${a.raises >= 3 ? 'three raises' : 'a raise on top of a raise'} usually means a very strong hand. ${p <= (a.callT || 0.07) ? `${hand} (${top(p)}) could call, but the call is a big part of your stack, and once that much is in, the rest usually follows` : `Only about the ${top(a.callT || 0.07)} keeps playing, and ${hand} is ${top(p)}`}.`;
    }
    return 'Matches the coach\'s play.';
  }
  function grade(a, action) {
    let t = action.type;
    const L = a.L;
    if (t === 'allin') t = L.canRaise ? (L.isBet ? 'bet' : 'raise') : (L.canCall ? 'call' : 'check');
    if (t === 'bet' && !L.isBet) t = 'raise';
    const rt = a.rec.type;
    const out = { grade: 'good', evLoss: 0, note: '', better: a.headline };
    const potFull = a.pot + a.toCall;
    const aggressive = x => x === 'bet' || x === 'raise';
    const same = t === rt || (aggressive(t) && aggressive(rt));
    if (a.street === 'preflop') {
      const p = a.handPct, hand = a.clsName;
      if (same) {
        out.grade = 'great'; out.note = spotPraise(a);
        if (aggressive(t) && a.rec.to && action.to >= L.maxTo && a.rec.to < L.maxTo * 0.5) { out.grade = 'good'; out.note = `Right idea, but all in risks your whole stack when a raise to ${chips(a.rec.to)} chips (${sizeWord(a.rec.to, a)}) does the same job: weaker hands still fold, and you lose less when they hold something better.`; }
        else if (aggressive(t) && a.rec.to && action.to > a.rec.to * 2 && action.to < L.maxTo) { out.grade = 'good'; out.note = `Right idea, but ${chips(action.to)} chips is much bigger than needed. A raise to ${chips(a.rec.to)} (${sizeWord(a.rec.to, a)}) wins the same pots and risks less when they hold the better hand.`; }
        return out;
      }
      if (a.spot === 'vs-allin') {
        if (rt === 'call' && aggressive(t)) { out.grade = 'good'; out.note = `Going all in works too: calling needed you to win ${pct(a.required)} of the time, and you win about ${pct(a.eq)}.`; return out; }
        const loss = Math.abs(a.callEV);
        out.grade = scale(loss, potFull); out.evLoss = loss / a.bb;
        out.note = t === 'fold' ? `You folded, but calling was profitable: against their likely hands you win ${both(a.eq)} and needed only ${pct(a.required)}. That call is worth ${aboutChips(loss, '+')} on average.` : (t === 'call' ? `Calling needs you to win ${pct(a.required)} of the time, but against the hands people go all in with, ${hand} wins only about ${pct(a.eq)}. Each call like this loses ${aboutChips(loss)} on average.`
          : `Even just calling needs you to win ${pct(a.required)} of the time, and against the hands people go all in with, ${hand} wins only about ${pct(a.eq)}. Putting in more chips only adds to the loss: each play like this loses ${aboutChips(loss)} on average.`);
        return out;
      }
      if (a.spot === 'open' || a.spot === 'vs-limp') {
        const thr = a.thr || a.rfi;
        // after a limp the line is 20% tighter; say so, or the number disagrees with the seat chart
        const limpNote = a.limpers ? ` (a little tighter than usual: ${a.limpers === 1 ? 'someone has' : `${a.limpers} players have`} already called, so more players see the flop)` : '';
        if (rt === 'raise') {
          if (t === 'fold' && close(p, thr) && p > 0.05) { out.grade = 'good'; out.note = `Close call: ${hand} (${top(p)}) is just inside the ${top(thr)} line ${seatFrom(a)}. Raising is standard; folding costs very little.`; }
          else if (t === 'fold') { out.grade = p <= 0.05 ? 'blunder' : p <= thr * 0.5 ? 'mistake' : 'inaccuracy'; out.note = `You folded ${hand} (${top(p)}). ${seatFrom(a).replace(/^./, c => c.toUpperCase())}, the line is the ${top(thr)}${limpNote}, and this is inside it: raise. If everyone folds to your raise, you win the chips already in the pot at once.`; }
          else if (a.pos === 'BB' && t === 'check') { out.grade = 'inaccuracy'; out.note = `Checking is okay, but ${hand} (${top(p)}) usually holds the best hand here: raise so the others put in more chips while yours is likely best.`; }
          else { out.grade = 'inaccuracy'; out.note = `You just called (a ${T('limp', 'limp')}). ${hand} (${top(p)}) is inside the ${top(thr)} line ${seatFrom(a)}, so raise: everyone may fold and the pot is yours at once; if not, fewer players see the flop, so fewer hands can beat you.`; }
        } else {
          if (aggressive(t) && a.bbOption) {
            out.grade = p <= a.thr + 0.08 ? 'good' : 'inaccuracy';
            out.note = `In the big blind with nobody raising, the coach raises only the top ${pctN(a.thr)}%${a.thr > 0.2 ? ' (only the small blind called)' : ''}. ${hand} (${top(p)}) ${p <= a.thr + 0.08 ? 'is close, so a raise is fine' : 'does better checking and seeing the flop for nothing more: raising puts in chips when your hand often isn\'t the best'}.`;
          } else if (aggressive(t)) {
            out.grade = p <= thr * 1.25 ? 'good' : p <= thr * 2.2 ? 'inaccuracy' : 'mistake';
            out.note = out.grade === 'good' ? `Close call: ${hand} (${top(p)}) is just outside the ${top(thr)} line ${seatFrom(a)}. Raising it now and then is fine.` : `Too weak to raise here: ${hand} is ${top(p)}, but the line ${seatFrom(a)} is the ${top(thr)}${a.pos === 'SB' ? ': you would act first on every round after the flop, with a hand that rarely ends up best' : a.behind === 1 ? (/^with /.test(seatFrom(a)) ? ', and that player could hold a better hand' : ': 1 player still acts after you and could hold a better hand') : a.behind ? (/^with /.test(seatFrom(a)) ? `: with each of them, it's likelier someone holds a better hand and raises you back` : `: ${a.behind} players still act after you, and with each one it's likelier someone holds a better hand and raises you back`) : ''}.`;
          } else if (t === 'call') {
            out.grade = p <= thr * 1.4 ? 'inaccuracy' : 'mistake';
            out.note = `You called with ${hand} (${top(p)}). ${seatFrom(a).replace(/^./, c => c.toUpperCase())}, only the ${top(thr)} plays${limpNote}, and those hands raise. ${hand} is outside that line: fold. Just calling means playing a weak hand after the flop, often against players who act after you.`;
          }
        }
        out.evLoss = { good: 0, inaccuracy: 0.3, mistake: 1, blunder: 2.5 }[out.grade] || 0; out.estimate = true;
        return out;
      }
      // facing raises
      const vs = a.spot === 'vs-raise' ? raiseFrom(a) : a.raises >= 3 ? 'three raises (almost always A-A, K-K, Q-Q or A-K)' : 'a raise on top of a raise (usually the top 5–8% of hands)';
      const bestTxt = a.spot === 'vs-raise' ? `in the best ${pctN(a.tbT || 0.035)}% of hands` : `one of the very best hands (${a.bestSet || 'A-A, K-K, Q-Q or A-K'})`;
      if (rt === 'raise') {
        out.grade = t === 'call' ? 'good' : (p <= 0.03 ? 'blunder' : 'mistake');
        out.note = t === 'call' ? `Calling is fine, but ${hand} is ${bestTxt}: ${a.spot === 'vs-raise' ? 're-raising' : 'raising again'} puts more chips in while your hand is likely the best.` : `You folded ${hand} (${top(p)}): strong enough to ${a.spot === 'vs-raise' ? 're-raise' : 'raise again'}${(a.raiserRange || 0.15) <= 0.15 ? ', even against' : ' against'} ${vs}.`;
      } else if (rt === 'call') {
        if (aggressive(t)) { out.grade = 'good'; out.note = `${a.spot === 'vs-raise' ? 'Re-raising' : 'Raising again'} is okay sometimes, but ${hand} (${top(p)}) isn't ${bestTxt}. Calling keeps the pot smaller in case they hold the better hand.`; }
        else if (close(p, a.callT || 0.07)) { out.grade = 'good'; out.note = `Close call: against ${vs} you call with about the ${top(a.callT || 0.07)}, and ${hand} (${top(p)}) is just inside. Folding costs very little.`; }
        else { out.grade = 'inaccuracy'; out.note = `Folding gives up too much: against ${vs} you can call with about the ${top(a.callT || 0.07)}${a.pos === 'BB' ? ': a few more hands than usual, because your big blind already counts toward the call, so it costs you less' : ''}, and ${hand} (${top(p)}) is inside it.`; }
      } else {
        out.grade = aggressive(t) ? (p <= 0.15 ? 'inaccuracy' : 'mistake') : (p <= 0.25 ? 'inaccuracy' : 'mistake');
        out.note = a.spot === 'vs-3bet' && p <= (a.callT || 0.07)
          ? `${hand} is strong, but calling puts ${pct(a.toCall / Math.max(1, L.stack))} of your stack in against a very strong hand. With that much in, you can't fold later, so decide now: all in or fold.`
          : aggressive(t) ? `${hand} (${top(p)}) is ${preWord(p)} on its own${p <= 0.3 ? ', but' : ', and'} against ${vs} only about the best ${pctN(a.tbT || 0.035)}% is worth ${a.spot === 'vs-raise' ? 'a re-raise' : 'raising again'}, and only the ${top(a.callT || 0.07)} is worth playing at all. A raise with a weaker hand gets called or re-raised mostly by hands that beat it.`
          : `${hand} (${top(p)}) is ${preWord(p)} on its own${p <= 0.3 ? ', but' : ', and'} against ${vs} only about the ${top(a.callT || 0.07)} should call. Below that, ${a.cls && a.cls.length === 3 ? beatenBy(a.cls, true) : 'your pair often runs into a bigger one and then needs three of a kind (about 1 flop in 8)'}.`;
      }
      out.evLoss = { great: 0, good: 0.1, inaccuracy: 0.4, mistake: 1.2, blunder: 3 }[out.grade] || 0; out.estimate = true;
      return out;
    }
    // postflop
    const eqC = a.toCall > 0 && a.eqUse != null ? a.eqUse : a.eq; // win chance after counting the bets still to come
    const pr = `you needed to win more than ${a.required <= 0.03 ? `about ${pct(a.required)}` : both(a.required)} and you win ${both(eqC)}${a.keep != null && a.keep < 1 ? ', counting the bets still to come' : ''}`;
    if (a.toCall > 0) {
      const ev = a.callEV;
      if (t === 'fold') {
        if (rt === 'fold') { out.grade = 'great'; out.note = a.exploit ? `Good fold: ${a.exploit.why}` : `Good fold: ${pr}.${a.L.toCall > a.pot * 0.6 ? ' Big bets usually mean a strong hand.' : ''}`; return out; }
        if (rt === 'call' && ev <= 0) { out.grade = 'good'; out.note = a.exploit ? `Folding is reasonable on the numbers, but ${a.exploit.why}` : `Folding is reasonable: right now ${pr}. The coach would call: if the card you need comes, you can win more chips later${aside('implied-odds', ' ([[implied-odds|implied odds]])')}.`; return out; }
        const loss = Math.max(0, ev);
        out.grade = loss <= 0 ? 'good' : scale(loss, potFull); out.evLoss = loss / a.bb;
        if (a.semi) { out.grade = loss <= 0 ? 'good' : out.grade; out.note = `You folded a strong draw. Calling was fine (${pr}), and the coach would raise as a semi-bluff, so they could also fold.`; return out; }
        out.note = rt === 'raise' ? `You folded a strong hand: you win ${friendly(a.eq)} here. Raising (or at least calling) was clearly better.` : out.grade === 'good' ? `Close, but calling was a little better: ${pr}. It earns ${aboutChips(loss, '+')} on average, so folding cost little.` : `You folded, but calling was worth it: ${pr}. Calling here earns ${aboutChips(loss, '+')} on average.`;
      } else if (t === 'call') {
        if (rt === 'call') { out.grade = 'great'; out.note = ev >= 0 ? `Good call: ${pr}.` : a.exploit ? `Good call: ${a.exploit.why}` : `Good call. Right now you win ${pct(eqC)} and needed ${pct(a.required)}${pct(eqC) === pct(a.required) ? ': about even' : ': a little short'}, but with ${chips(a.eff)} chips still in the stacks, the card you need can win you more later${aside('implied-odds', ' ([[implied-odds|implied odds]])')}.`; return out; }
        if (rt === 'raise' && a.semi) { out.grade = 'good'; out.evLoss = 0; out.note = `Calling works: ${pr}. Raising as a [[semi-bluff|semi-bluff]] adds another way to win: they may fold right away.`; return out; }
        if (ev >= 0) { out.grade = 'good'; out.note = rt === 'raise' ? `Calling works: ${pr}. But you're a big favorite, so raising puts more chips in while you're ahead.` : `Close spot: ${pr}. Calling is fine.`; out.evLoss = rt === 'raise' ? 0.5 : 0; }
        else {
          const drawing = !!a.impliedOk;
          let loss = -ev; if (drawing) loss *= 0.55;
          out.grade = scale(loss, potFull); out.evLoss = loss / a.bb;
          out.note = `${out.grade === 'good' ? `Close, but folding was a little better: ${pr}` : `Calling cost you: ${pr}`}. Each call like this loses ${aboutChips(loss)} on average${drawing ? ' (after counting what you can win later when your card comes)' : ''}.${a.exploit && rt === 'fold' ? ' ' + a.exploit.why : ''}`;
        }
      } else {
        if (rt === 'raise') {
          out.grade = 'great'; out.note = `Good raise: you win ${friendly(a.eq)}, so each extra chip in the pot is more likely to end up yours.`;
          // the right move at the wrong size: too small lets them call cheaply, far too big folds out the hands you beat
          const L = a.L, to = action.to || 0, allin = to >= L.maxTo, mult = to / Math.max(1, L.currentBet);
          if (!allin && mult < 2.2) { out.grade = 'good'; out.note = `Right to raise, but to ${chips(to)} is only ${mult < 1.6 ? 'a little more than' : 'about twice'} their bet, so they can call cheaply. About 3 times their bet gets more chips in while you're ahead.`; out.evLoss = 0.5; }
          else if (allin && to - L.currentBet > 2.5 * (a.pot + a.toCall)) { out.grade = 'good'; out.note = `Right to raise, but all in for ${chips(to)} with a pot of ${chips(a.pot + a.toCall)} is far bigger than needed: the hands you beat fold, and mostly better ones call. A raise to about 3 times their bet keeps worse hands in.`; out.evLoss = 0.5; }
          return out;
        }
        if (a.handBucket === 'strong' || a.eq >= 0.55) { out.grade = 'good'; out.note = `Raising is reasonable: you win ${friendly(a.eq)}.${rt === 'call' ? ' The coach would just call, so weaker hands stay in and keep putting chips in.' : ''}`; }
        else if (a.info.drawLevel >= 2 && a.street !== 'river') { out.grade = 'good'; out.note = `Raising when one card would give you a strong hand${aside('semi-bluff', ' (a [[semi-bluff|semi-bluff]])')} is fine: they may fold now, and if they call, your card can still come.`; }
        else if (a.handBucket === 'medium') { out.grade = 'inaccuracy'; out.note = `Raise here and worse hands fold while better hands call, so you only add chips when you're losing. You win ${friendly(a.eq)}.`; out.evLoss = 1; }
        else if (a.nOpp >= 2) { out.grade = 'mistake'; out.note = `Raising with a weak hand (you win ${friendly(a.eq)}) rarely works against ${a.nOpp} players: someone already bet, and with that many in, one of them usually calls.`; out.evLoss = 2; }
        else { out.grade = 'inaccuracy'; out.note = `A bluff raise with a weak hand (you win ${friendly(a.eq)} if called). It can make them fold, but when they call, you usually lose.`; out.evLoss = 1; }
      }
      return out;
    }
    // no bet to face
    if (t === 'check') {
      if (rt === 'check') { out.grade = 'great'; out.note = `Good check: ${a.checkWhy || 'no need to put more chips in this pot'}.`; return out; }
      // what the check gives up is capped by the chips you still have to bet
      const gain = Math.min(a.pot * 0.15, a.L && a.L.maxTo ? a.L.maxTo * 0.6 : Infinity);
      if (a.handBucket === 'strong' && a.eq >= 0.72 && gain < a.bb * 0.25) { out.grade = 'good'; out.note = `Checking is fine: you have only ${chipsN(a.L.maxTo)} left, so a bet adds little. The coach would still bet them.`; out.evLoss = gain / a.bb; }
      else if (a.handBucket === 'strong' && a.eq >= 0.72) { out.grade = 'inaccuracy'; out.note = `You checked a strong hand (you win ${friendly(a.eq)}). Betting gets worse hands to put in more chips${a.street === 'river' ? '.' : '; checking lets them see the next card free, and it could beat you.'}`; out.evLoss = Math.min(4, gain / a.bb); }
      else { out.grade = 'good'; out.note = `Checking is fine. The coach would bet: ${a.betWhy || 'so they must pay to stay in'}.`; }
    } else {
      if (rt === 'bet') {
        const frac = (action.to || 0) / Math.max(1, a.pot), rf = a.rec.frac;
        // the reason quotes the coach's own size (its fold numbers come from that size), so say which size it means
        const near = !rf || (frac >= rf * 0.6 && frac <= rf * 1.6);
        out.grade = 'great'; out.note = near || !/\d%/.test(a.betWhy || '') ? `Good bet: ${a.betWhy || 'it puts more chips in while you have the better hand'}.` : `Right to bet. The coach would bet about ${pctN(rf)}% of the pot: ${a.betWhy}.`;
        if (frac < 0.25 && a.pot >= a.bb * 4) { out.grade = 'good'; out.note = `Right to bet, but ${chips(action.to)} into a pot of ${chips(a.pot)} is very small: ${a.handBucket === 'strong' ? 'worse hands call it, but they put in few chips' : 'calling costs them so little that hardly anyone folds'}. The coach bets about ${pctN(rf || 0.5)}% of the pot here.`; out.evLoss = 0.3; }
        if (a.handBucket !== 'strong' && frac > 1.3) { out.grade = 'inaccuracy'; out.note = `Right to bet, but ${chips(action.to)} chips is ${frac >= 2 ? `${Math.round(frac)} times` : 'more than'} the pot (${chips(a.pot)}). Only better hands call a bet that big; a smaller bet still gets called by worse hands and risks less.`; out.evLoss = 1; }
        return out;
      }
      const station = a.exploit && a.exploit.type === 'station';
      if (a.eq < 0.25 && a.nOpp >= 2) { out.grade = 'mistake'; out.note = `Bluffing into ${a.nOpp} players rarely works: with that many, someone usually has a pair or better and will call. If called, you win ${friendly(a.eq)}.`; out.evLoss = Math.min(5, (action.to || a.pot / 2) * 0.4 / a.bb); }
      else if (a.eq < 0.25) { out.grade = station ? 'mistake' : 'inaccuracy'; out.note = station ? `A bluff against someone who rarely folds: ${a.exploit.why}` : `A bluff: if called, you win ${friendly(a.eq)}. It works now and then against players who fold a lot, but the coach would check: ${a.checkWhy || 'your hand is weak'}.`; out.evLoss = station ? 1.5 : 0.5; }
      else { out.grade = 'good'; out.note = `Betting is reasonable. The coach would check: ${a.checkWhy || 'to keep the pot small'}.`; }
    }
    return out;
  }

  // ---------- quick checks ----------
  function shuffle(a) { return PK.Cards.shuffle(a); }
  function makeCheck(a, stage, weak) {
    const cands = [];
    const cat = a.info.cat;
    const borderline = a.street === 'preflop' && a.thr && close(a.handPct, a.thr);
    if (a.board.length >= 3) cands.push('hand-name');
    if (a.street === 'preflop' && stage >= 2) cands.push('strength');
    if (stage >= 2 && a.street === 'preflop' && (a.nSeats || 6) >= 6 && a.pos !== 'BTN' && a.posGroup !== 'blinds') cands.push('position');   // in a blind the seat's name gives the answer away
    if (stage >= 2 && a.street === 'preflop' && a.spot === 'open' && !a.bbOption && !borderline) cands.push('in-range');
    if (stage >= 3 && a.outs && a.outs.count >= 4 && a.info.drawLevel >= 1) cands.push('outs', 'rule24');
    if (stage >= 3 && a.toCall > 0 && a.street !== 'preflop') cands.push('pot-odds');
    if (stage >= 4 && a.street !== 'preflop') cands.push('ahead');
    if (stage >= 4 && a.street === 'flop') cands.push('texture');
    if (!cands.length) return null;
    let type = cands[Math.floor(Math.random() * cands.length)];
    if (weak && Math.random() < 0.6) { const w = cands.filter(c => weak.includes(c)); if (w.length) type = w[0]; }
    const opts = (correct, others) => { const o = shuffle([correct].concat(others.filter(x => x !== correct)).slice(0, 4)); return { options: o, answer: o.indexOf(correct) }; };
    switch (type) {
      case 'hand-name': {
        const names = PK.CAT_NAME;
        const correct = names[cat];
        const pool = [names[Math.max(0, cat - 1)], names[Math.min(8, cat + 1)], names[Math.max(0, cat - 2)], names[Math.min(8, cat + 2)], names[0], names[1]];
        return Object.assign({ type, term: PK.CAT_TERM[cat], q: 'What hand do you have right now (your two cards + the board)?', explain: `Your hand: <b>${a.info.name}</b>.${a.info.detail && a.info.detail !== a.info.name ? ` ${a.info.detail}.` : ''} ${a.board.length === 3 ? 'On the flop, your best five cards are your two plus the three on the board.' : `Your best five cards are picked from your two plus the ${a.board.length} on the board.`}` }, opts(correct, [...new Set(pool)]));
      }
      case 'strength': {
        const p = a.handPct; const shown = pctN(p); const correct = shown <= 12 ? 'Strong' : shown <= 30 ? 'Playable' : shown <= 50 ? 'Marginal' : 'Weak';
        return Object.assign({ type, term: 'hand-strength', q: `Judged on the two cards alone, how good is ${a.clsName}? Strong = top 12% (about 1 hand in 8), playable = top 30%, marginal = top 50%, weak = the rest.`, explain: `${a.clsName} is top ${shown}%: ${rankFeel(p)}. That makes it <b>${correct.toLowerCase()}</b>. Whether you play it still depends on your seat and on any raises before you.` }, { options: ['Strong', 'Playable', 'Marginal', 'Weak'], answer: ['Strong', 'Playable', 'Marginal', 'Weak'].indexOf(correct) });
      }
      case 'position': {
        const g2 = { early: 'Early', middle: 'Middle', late: 'Late', blinds: 'Blinds' }[a.posGroup];
        const k = P().behind(a.pos, a.nSeats || 6);
        const more = a.posGroup === 'early' ? `${k} players still act after you, so it's likelier one of them holds a better hand: you play only your best hands` : a.posGroup === 'middle' ? `${k} players still act after you: fewer than from the early seats, so you can play a few more hands` : a.posGroup === 'late' ? `only ${k} players act after you before the flop, and after it you'll often act last, seeing what everyone did first: the best seats` : a.pos === 'SB' ? 'you already have chips in, but from the flop on you act first, before everyone else' : 'you act last before the flop, but from the flop on you act first or second: the order flips';
        return Object.assign({ type, term: 'position', q: `You're ${P().at(a.pos)}. Before the flop, ${k === 0 ? 'nobody acts after you' : `${k} player${k === 1 ? ' acts' : 's act'} after you`}. Which group of seats is that?`, explain: `${g2 === 'Blinds' ? 'One of the blinds' : `${g2} position`}: ${more}.` }, opts(g2, ['Early', 'Middle', 'Late', 'Blinds']));
      }
      case 'in-range': {
        const thr = a.thr || a.rfi, inLine = a.handPct <= thr, k = a.behind;
        const correct = inLine ? 'Raise' : 'Fold';
        return Object.assign({ type, term: 'open-raise', q: `${a.limpers ? `${a.limpers} player${a.limpers === 1 ? '' : 's'} called and nobody raised` : (a.nSeats === 2 ? 'Heads-up, you act first before the flop' : 'Everyone before you folded')}. You're ${P().at(a.pos)}, with ${k} player${k === 1 ? '' : 's'} still to act after you. Your hand, ${a.clsName}, is top ${pctN(a.handPct)}%. What's the play?`, explain: `From this seat the coach raises the top ${pctN(thr)}%${a.limpers ? ' (a little tighter than usual, because the callers will often call your raise too)' : ''}. ${a.clsName} (top ${pctN(a.handPct)}%) is ${lineWord(a.handPct, thr)} that line, so ${inLine ? 'raise. Just calling is the weakest choice: a raise can make everyone fold, and then you win the chips already in the pot, but a call never makes anyone fold' : a.pos === 'SB' ? 'fold: only the big blind is left, but after the flop you\'d act first on every round, before seeing what anyone else does' : `fold: with ${k} player${k === 1 ? '' : 's'} still to act, there's about a ${pct(1 - Math.pow(0.9, k))} chance ${k === 1 ? 'they hold' : 'one of them holds'} a very strong hand (the top 10%), and this hand rarely beats one`}.` }, opts(correct, ['Raise', 'Call', 'Fold']));
      }
      case 'outs': {
        const n = a.outs.count;
        const others = [n - 4, n - 2, n + 2, n + 4, n + 6].filter(x => x > 0 && x !== n);
        const pick = shuffle(others).slice(0, 3);
        const OUT_NAME = { 'Straight flush': 'a straight flush', 'Full house or better': 'a full house or better', Flush: 'a flush', Straight: 'a straight', Set: 'three of a kind', Trips: 'three of a kind', 'Two pair': 'two pair', 'Overcard to top pair': 'top pair (one of your cards pairs, higher than the board)' }; const g = Object.entries(a.outs.groups); const groups = g.length === 1 ? `the ${n} cards that give you ${OUT_NAME[g[0][0]] || lower(g[0][0])}` : g.map(([k, v]) => `${v.length} for ${OUT_NAME[k] || lower(k)}`).join(', ');
        return Object.assign({ type, term: 'outs', q: 'How many outs do you have (unseen cards that would likely give you the best hand)?', explain: `${n} outs: ${groups}. Count only cards that make your hand good enough to win, and count each card once, even if it helps two ways.` }, opts(String(n), pick.map(String)));
      }
      case 'rule24': {
        const n = a.outs.count, flop = a.street === 'flop';
        const est = Math.min(100, flop ? n * 4 - Math.max(0, n - 8) : n * 2);
        const correct = `About ${est}%`;
        const others = [est - 15, est + 12, Math.round(est / 2), est * 2].filter(x => x > 0 && x <= 100 && x !== est).map(x => `About ${x}%`);
        return Object.assign({ type, term: 'rule-of-2-and-4', q: `With ${n} outs on the ${a.street}, roughly how likely is one of them to come ${flop ? 'by the river (seeing both cards)' : 'on the river'}?`, explain: `Each out is worth about 2% for every card still to be dealt. ${flop ? `Two cards to come: ${n} × 4${n > 8 ? ` − ${n - 8}` : ''}` : `One card to come: ${n} × 2`} ≈ ${est}%: ${friendly(est / 100)}.${flop && n > 8 ? ` Above 8 outs, × 4 runs high, so take off ${n - 8}.` : ''}${flop && a.toCall > 0 ? ' A call now only pays to see the turn, so judge it with the × 2 number.' : ''}` }, opts(correct, [...new Set(others)]));
      }
      case 'pot-odds': {
        const r = Math.round(a.required * 100);
        const correct = `${r}%`;
        const others = [Math.round(a.toCall / Math.max(1, a.pot) * 100), r + 10, Math.max(3, r - 10), Math.round(r * 1.6)].filter(x => x !== r && x > 0 && x < 100).map(x => `${x}%`);
        return Object.assign({ type, term: 'pot-odds', q: `You must call ${chips(a.toCall)}. The pot already holds ${chips(a.pot)} (including their bet). How often must you win to break even?`, explain: `After your call the pot holds ${chips(a.pot + a.toCall)}, and ${chips(a.toCall)} of it is yours: ${chips(a.toCall)} ÷ ${chips(a.pot + a.toCall)} ≈ ${r}%. One win collects ${chips(a.pot + a.toCall)}, enough to pay for about ${Math.round((a.pot + a.toCall) / Math.max(1, a.toCall))} calls like this, so winning about 1 time in ${Math.round((a.pot + a.toCall) / Math.max(1, a.toCall))} just gets your chips back. Divide by the pot after your call, not before.` }, opts(correct, [...new Set(others)]));
      }
      case 'ahead': {
        // four bands, so it takes a real estimate: two options (more or less than half) were a coin flip
        const BANDS = ['Under 1 in 4', '1 in 4 to 1 in 2', '1 in 2 to 3 in 4', 'Over 3 in 4'];
        const correct = BANDS[a.eq < 0.25 ? 0 : a.eq < 0.5 ? 1 : a.eq < 0.75 ? 2 : 3];
        const g = a.split, tot = g ? g.ahead.n + g.draw.n + g.behind.n : 0;
        const ahead = a.nOpp === 1 && tot >= 300 ? Math.round(g.ahead.n / tot * 100) : null;
        const who = a.nOpp > 1 ? 'they' : a.oppWord;
        const share = a.nOpp > 1 ? ` With ${a.nOpp} opponents, an equal share would be 1 in ${a.nOpp + 1}.` : '';
        return Object.assign({ type, term: 'equity', q: `Your hand: ${a.info.name.toLowerCase()}. Given how ${a.nOpp > 1 ? `your ${a.nOpp} opponents have` : `${who} has`} played, how often do you win against the hands ${who} likely ${a.nOpp > 1 ? 'hold' : 'holds'}${a.street === 'river' ? '' : ', counting the cards still to come'}?`,
          explain: `About ${pct(a.eq)} (${friendly(a.eq)}). Your hand is ${a.strength} here: ${a.handBucket === 'strong' ? 'likely the best hand right now' : a.handBucket === 'medium' ? 'it beats their weaker hands, but not their good ones' : a.handBucket === 'draw' ? 'usually behind now, and it wins mostly when the card you need comes' : 'it rarely ends up the best hand once all the cards are out'}.${ahead == null ? '' : ahead < 1 ? ' Almost none of their likely hands beat you right now.' : ahead > 99 ? ' Almost all of their likely hands beat you right now.' : ` In about ${ahead} in 100 of their likely hands, ${who} already ${who === 'they' ? 'have' : 'has'} you beaten.`}${share}` }, { options: BANDS, answer: BANDS.indexOf(correct) });
      }
      case 'texture': {
        const correct = a.tex.label === 'wet' ? 'Wet (many draws)' : a.tex.label === 'dry' ? 'Dry (few draws)' : 'In between';
        const suits = { rainbow: 'three different suits, so no flush is close', 'two-tone': 'two cards share a suit, so anyone holding two more of it is one card from a flush', monotone: 'all one suit, so a flush is already possible' }[a.tex.suitTag] || (a.tex.flushy ? 'a flush possible' : 'no flush close');
        const bits = [suits, a.tex.straighty ? 'cards close enough together that many hands are near a straight' : a.tex.connected ? 'some cards close in rank, so a few hands are near a straight' : 'cards too spread out for straights', a.tex.paired ? 'a pair on the board, so only two different ranks to build on' : ''].filter(Boolean).join('; '); const gist = a.tex.label === 'wet' ? 'many hands are one card away from a flush or straight' : a.tex.label === 'dry' ? 'few hands are close to a flush or straight: few, not none' : 'some hands are close to a flush or straight, but not many';
        return Object.assign({ type, term: 'board-texture', q: 'How would you describe this flop?', explain: `${correct.replace(/ \(.*\)/, '')}: ${gist}. Here: ${bits}.` }, opts(correct, ['Wet (many draws)', 'Dry (few draws)', 'In between']));
      }
    }
    return null;
  }

  PK.Coach = { analyze, grade, makeCheck, SKILLS, GRADES, posTerm, friendly, preWord, openLadder, stepTop, stepSeat, lineWord, close, closeBand, potOddsHow, scale, trapNotes, OUT_LABEL };
})();
