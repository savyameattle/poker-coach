/* Session review (postmortem): results vs decisions, your style today, key moments, opponents revealed, reads scored, reflection. */
(function () {
  const PK = window.PK;
  const U = PK.UI, S = PK.Settings, P = PK.Progress, CU = PK.Curriculum;
  const ARCH = PK.Personas.ARCHETYPES;
  const { $, $$, esc, icon, md, pct } = U;
  const W = P.W;
  const GRADES = ['great', 'good', 'inaccuracy', 'mistake', 'blunder'];
  const FAMILY = { shark: 'ta', trapper: 'ta', lag: 'la', maniac: 'la', station: 'lp', newbie: 'lp', rock: 'tp' };
  // Plain words only: these tips show at every stage (here, in the profile's leak list and in the reflection),
  // so each one gives the reason in everyday language rather than leaning on terms taught later.
  const SKILL_TIP = {
    'preflop-open': { tip: 'Play fewer hands when many players still act after you: each one is another chance that someone holds better. When you do play, raise rather than call: if everyone folds to your raise, you take the blinds\' chips straight away.', lessons: ['starting-hands', 'position'], drill: 'preflop' },
    'preflop-defense': { tip: 'When someone raises before the flop, let weak hands like K-7 go. Raisers often hold hands like K-Q, so even when you pair your king, theirs wins with the better side card.', lessons: ['starting-hands', 'betting-basics'], drill: 'preflop' },
    'value': { tip: 'Bet your strong hands: players with worse hands often call, so the pot you win grows. If you only check, those chips never go in.', lessons: ['betting-basics', 'expected-value'], drill: 'winner' },
    'draws': { tip: 'When you need one more card, count the cards that would complete your hand. Call if your chance of getting one beats your call\'s share of the final pot: a small call into a big pot only has to work now and then.', lessons: ['outs-and-draws', 'pot-odds'], drill: 'outs' },
    'bluff-catch': { tip: 'With a medium hand facing a bet, work it out instead of going on a feeling. Call 10 to win 30 and your call is 10 of the final 40, so you only need to win 1 time in 4.', lessons: ['pot-odds', 'reading-hands'], drill: 'potodds' },
    'discipline': { tip: 'Let weak hands go when someone bets, because a bet usually means they have something. Calling “just to see” with weak hands loses chips hand after hand.', lessons: ['pot-odds', 'mindset-and-bankroll'], drill: 'potodds' },
    'initiative': { tip: 'When everyone checks to you, a bet often makes them all fold, so you win the pot at once: checks usually mean weak hands. Bet when you have something, and sometimes when you don\'t.', lessons: ['betting-basics', 'bluffing'], drill: 'name' },
    'all-in': { tip: 'People rarely risk everything without a strong hand, so call a big all-in only with a strong one, and only if your chance of winning beats your call\'s share of the final pot.', lessons: ['pot-odds', 'expected-value'], drill: 'potodds' }
  };
  const IDEAL = { vpip: [0.18, 0.28], pfr: [0.13, 0.22], af: [1.5, 3.5], wtsd: [0.24, 0.33], f2b: [0.35, 0.55], threeBet: [0.06, 0.11], cbet: [0.5, 0.75], steal: [0.25, 0.4], limp: [0, 0.05], wsd: [0.48, 0.6] };
  // What the learner has been taught so far (stage 1–5). Glossary words and seat names wait for their stage.
  const stg = () => P.stage();
  const T = (id, label) => ((CU.TERM_STAGE[id] || 1) <= stg() ? `[[${id}|${label}]]` : label);
  const seatNamed = pos => !!pos && (stg() >= 2 || ['BTN', 'SB', 'BB'].includes(pos)); // other seats are taught in stage 2
  const STREET = { preflop: 'Before the flop', flop: 'Flop', turn: 'Turn', river: 'River' };
  const where = s => s === 'preflop' ? 'before the flop' : 'on the ' + s;
  // player-type names (Rock, Calling Station...) are taught in stage 5; before that, say it in everyday words
  const styleName = st => stg() >= 5 ? st.label : ((PK.Stats.STYLES[st.id] || {}).plain || st.label);
  const lessonStage = id => { const p = CU.PATH.find(x => x.steps.some(s => s.k === 'lesson' && s.id === id)); return p ? p.stage : 1; };

  // ---------- habits: a costly decision, named by what you did instead of the coach's play ----------
  // label = the habit; count = "this session you … N times"; why = the reason in plain words; rule = what to do instead;
  // ask = a question to ask yourself at the table (used when the same habit keeps coming back); drill = the drill that practises it.
  const HABITS = {
    'pre-folded-open': { label: 'Folding hands worth raising when everyone folded to you', count: 'folded a hand worth raising', why: 'With few players left to act, a hand like this is usually the best one left, and a raise often wins the blinds straight away.', rule: 'When only two or three players are left to act, raise at least any pair, any suited ace and any two cards ten or higher. With two left, add suited kings and suited cards next to each other, like 7-6.', ask: 'How many players act after me? Three or fewer: is this hand really worse than what they probably hold?', drill: 'preflop' },
    'pre-limped': { label: 'Calling the big blind when you could raise first', count: 'just called the big blind when you could have raised first', why: 'A call can\'t make anyone fold. If everyone folds to a raise, you take the chips already in the pot. If someone calls, a bet on the flop often wins, because your raise said you were strong.', rule: 'When everyone before you has folded, raise or fold. Never just call.', ask: 'Is this hand good enough to raise? If not, it\'s a fold.', drill: 'preflop' },
    'pre-raised-weak': { label: 'Raising hands too weak for your seat', count: 'raised a hand too weak for the seat', why: 'Each player still to act is another chance someone holds a better hand. With four or five still to act, it happens often.', rule: 'With four or five players still to act, raise only pairs from 5-5 up, A-Q or better, suited aces from A-10 up, and two high cards of one suit like K-Q or J-10.', ask: 'How many players act after me? More than three: is this hand near the very top?', drill: 'preflop' },
    'pre-called-weak': { label: 'Calling raises with hands that are usually behind', count: 'called a raise with a hand that is usually behind', why: 'A raise usually means a strong hand. When you both pair, their higher second card often wins, and that costs you a big pot.', rule: 'Facing a raise, call with pairs and suited high cards like A-Q or K-Q of one suit. Fold hands like K-7 or Q-8.', ask: 'If I pair my highest card, does the raiser often hold the same card with a better one beside it?', drill: 'preflop' },
    'pre-folded-vs-raise': { label: 'Folding hands good enough to call a raise', count: 'folded a hand good enough to call a raise', why: 'Some hands do well against a raiser, especially in the big blind, where part of the call is already paid.', rule: 'In the big blind facing one small raise, call with any pair, suited high cards and suited cards next to each other.', ask: 'How much more do I need to put in, compared with what is already in the pot?', drill: 'preflop' },
    'pre-called-not-3bet': { label: 'Calling raises with hands worth re-raising', count: 'called a raise with a hand worth re-raising', why: 'Hands like Q-Q, K-K, A-A and A-K beat most of what a raiser holds, so put more chips in while they are behind.', rule: 'Facing a raise, re-raise with Q-Q, K-K, A-A and A-K: to about 3 times their raise if you act after them, 4 times if you act first.', ask: 'Does my hand beat most of the hands that raise from that seat?', drill: 'preflop' },
    'post-folded-draw': { label: 'Folding draws that had the right price', count: 'folded a draw that had the right price', why: 'When the call is small next to the pot, hitting even 1 time in 4 or 5 pays for all the misses.', rule: 'Count the cards that would complete your hand. Each one is worth about 2% on the next card. If that total beats your call\'s share of the pot after you call, call.', ask: 'What share of the final pot is my call, and how many cards complete my hand?', drill: 'outs' },
    'post-chased': { label: 'Chasing a draw when the bet was too big', count: 'called a big bet to chase a draw', why: 'Against a big bet, the times you hit don\'t pay for the times you miss.', rule: 'A half-pot bet needs you to win 1 time in 4; a pot-size bet, 1 time in 3. A flush draw with one card to come wins about 1 time in 5.', ask: 'What share of the final pot is my call, and how often does my card come?', drill: 'potodds' },
    'post-paid-off': { label: 'Calling bets with hands that usually lose', count: 'called a bet with a hand that usually loses', why: 'A bet usually means a real hand. A weak pair or a high card loses to most of the hands that bet.', rule: 'Before calling, ask which hands would bet like this and how many of them you beat. If that share is smaller than your call\'s share of the final pot, fold.', ask: 'Which hands bet like this, and do I beat enough of them?', drill: 'potodds' },
    'post-folded-call': { label: 'Folding hands good enough to call', count: 'folded a hand good enough to call', why: 'You only need to win your call\'s share of the final pot, and this hand won more often than that.', rule: 'Call 10 to win 30 and your call is 10 of the final 40: you need to win only 1 time in 4. Many medium hands do.', ask: 'What share of the final pot is my call?', drill: 'potodds' },
    'post-checked-strong': { label: 'Checking strong hands instead of betting', count: 'checked a strong hand', why: 'Worse hands would have called a bet. When you check, those chips never go in.', rule: 'With a strong hand, bet about half to three quarters of the pot on each card while worse hands can still call.', ask: 'Which worse hands would call if I bet?' },
    'post-checked-initiative': { label: 'Checking when a bet would often win the pot', count: 'checked when a bet would often have won the pot', why: 'When the others check, they are usually weak, and a bet often makes them all fold.', rule: 'With one other player left who checks to you, bet about a third to half the pot most of the time.', ask: 'They checked: would they fold to a bet?' },
    'post-called-not-raised': { label: 'Calling with hands strong enough to raise', count: 'called with a hand strong enough to raise', why: 'A raise makes worse hands pay more and makes players hoping for one card pay to see it.', rule: 'When your hand beats most of what bets like this, raise to about 3 times their bet.', ask: 'Do I beat most of the hands that bet here?' },
    'post-overplayed': { label: 'Betting medium hands too hard', count: 'bet or raised a medium hand where checking was better', why: 'Only better hands call big bets; worse hands fold. You win small pots and lose big ones.', rule: 'With one medium pair, keep the pot small: check, or bet small once.', ask: 'If I bet big, which worse hands still call?' },
    'post-bluffed': { label: 'Betting with nothing when a fold was unlikely', count: 'bet with nothing where a fold was unlikely', why: 'Against several players, or a player who calls a lot, a bet with nothing rarely makes everyone fold.', rule: 'Bet with nothing only against one player who has shown weakness, never against someone who calls almost everything.', ask: 'Who is left, and do they fold?' },
    'allin-called': { label: 'Calling all-ins without a strong enough hand', count: 'called an all-in without a strong enough hand', why: 'People rarely risk all their chips without a strong hand.', rule: 'Call an all-in only when your chance of winning beats your call\'s share of the final pot.', ask: 'What share of the final pot is my call, and how often do I win against the hands that go all in here?', drill: 'potodds' },
    'allin-folded': { label: 'Folding to all-ins with hands good enough to call', count: 'folded to an all-in with a hand good enough to call', why: 'Some players go all in with weak hands. When the price is right, calling wins chips over time.', rule: 'Call an all-in when your chance of winning beats your call\'s share of the final pot.', ask: 'What share of the final pot is my call?', drill: 'potodds' },
    'sizing': { label: 'Right move, wrong size', count: 'chose a bet size far from the coach\'s', why: 'Too small lets players hoping for one card see it cheaply; too big makes worse hands fold.', rule: 'Before the flop, raise first to about 2.5–3 big blinds. After it, bet about half to three quarters of the pot with strong hands.', ask: 'Which hands do I want to call this bet?' },
    'folded-free': { label: 'Folding when checking was free', count: 'folded when you could have checked for free', why: 'Checking costs nothing and keeps your cards, and you might still win.', rule: 'If nobody has bet, check instead of folding.', ask: 'Has anyone bet? If not, check.' }
  };
  const PLAYS = a => a === 'call' || a === 'raise' || a === 'bet' || a === 'allin';
  const AGGR = a => a === 'raise' || a === 'bet' || a === 'allin';
  function habitKey(d) {
    const act = d.action, rec = d.rec, pre = d.street === 'preflop';
    if (d.spot === 'vs-allin') return act === 'fold' ? 'allin-folded' : act === 'call' && rec === 'fold' ? 'allin-called' : null;
    if (act === 'fold' && rec === 'check') return 'folded-free';
    if (act === 'fold' && PLAYS(rec)) return pre ? (d.spot === 'open' || d.spot === 'vs-limp' ? 'pre-folded-open' : 'pre-folded-vs-raise') : d.skill === 'draws' ? 'post-folded-draw' : 'post-folded-call';
    if (act === 'call' && rec === 'fold') return pre ? 'pre-called-weak' : d.skill === 'draws' ? 'post-chased' : 'post-paid-off';
    if (act === 'call' && AGGR(rec)) return pre ? (d.spot === 'open' || d.spot === 'vs-limp' ? 'pre-limped' : 'pre-called-not-3bet') : 'post-called-not-raised';
    if (act === 'check' && AGGR(rec)) return d.skill === 'value' ? 'post-checked-strong' : 'post-checked-initiative';
    if (AGGR(act) && !AGGR(rec)) return pre ? 'pre-raised-weak' : d.bucket === 'weak' || d.skill === 'initiative' || d.skill === 'discipline' ? 'post-bluffed' : 'post-overplayed';
    if (AGGR(act) && AGGR(rec)) return 'sizing';
    return null;
  }

  // ---------- small wording helpers ----------
  const cap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const low = s => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);
  const bbN = v => { const a = Math.abs(v); return a >= 10 ? String(Math.round(a)) : a.toFixed(1).replace(/\.0$/, ''); };
  const bbW = v => `${bbN(v)} big blind${bbN(v) === '1' ? '' : 's'}`;
  const oneIn = x => x == null ? '' : x >= 0.45 ? pct(x) : `1 time in ${Math.max(2, Math.round(1 / Math.max(0.01, x)))} (${pct(x)})`;
  const firstName = nm => String(nm || '').split(' ')[0];
  // "Pair of Aces" -> "a pair of Aces"; "Two pair, ..." -> "two pair, ..."; "King high" stays
  const aHand = nm => { const t = String(nm || ''); if (/^[A-Z][a-z]+ high$/.test(t)) return t; const l = low(t); return /^(pair|straight|flush|full house|royal)/.test(l) ? 'a ' + l : l; };
  const andList = xs => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  // "In the cutoff (CO)"; before seat names are taught, "With 3 players still to act after you"
  function seatLabel(pos, n) {
    if (!pos) return '';
    if (seatNamed(pos)) { const nm = PK.Pos.name(pos); return cap(/^UTG/.test(pos) ? nm : (pos === 'BTN' ? 'on the ' : 'in the ') + nm) + ` (${pos})`; }
    const k = PK.Pos.behind(pos, n); return `With ${k} player${k === 1 ? '' : 's'} still to act after you`;
  }
  function didTxt(d) {
    return { fold: 'folded', check: 'checked', call: `called ${d.toCall || ''}`.trim() + (d.pot ? ` into a pot of ${d.pot}` : ''), bet: `bet ${d.amount}` + (d.pot ? ` into ${d.pot}` : ''),
      raise: `raised to ${d.amount}`, allin: 'went all in' }[d.action] || d.action;
  }
  const cardsAt = d => `${U.minis(d.hole)}${d.board && d.board.length ? ` <span class="faint">on</span> ${U.minis(d.board)}` : ''}`;
  // the number behind a decision: the price for calls and folds, the seat's line for a hand you raised or folded first
  function numLine(d, n) {
    if (d.street !== 'preflop' && d.required != null && d.eq != null && d.toCall > 0 && (d.action === 'call' || d.action === 'fold'))
      return `You needed to win ${oneIn(d.required)} and ${d.action === 'call' ? 'won' : 'would have won'} about ${pct(d.eq)}.`;
    if (d.street === 'preflop' && (d.spot === 'open' || d.spot === 'vs-limp') && d.pos && d.pos !== 'BB' && d.hole && (stg() >= 2 || P.lessonRead('starting-hands'))) {
      const cls = PK.Cards.handClass(d.hole[0], d.hole[1]), p = PK.Equity.percentile(cls), line = PK.Reads.rfiPct(d.pos, n || 6);
      return `${esc(PK.Cards.className(cls))} is in the top ${Math.max(1, Math.round(p * 100))}% of hands; from this seat the coach raises the top ${Math.round(line * 100)}%.`;
    }
    return '';
  }
  function decLine(d, n) {
    const seat = d.street === 'preflop' && d.pos ? ` ${low(seatLabel(d.pos, n))}` : '';
    return `${cap(where(d.street))}${seat} you ${esc(didTxt(d))}; the coach would ${esc(low(String(d.better || d.rec || '').replace(/\.$/, '')))}. ${numLine(d, n)}`.trim();
  }

  // ---------- session analysis: built once when the session ends, stored with the review ----------
  const exSlim = d => ({ handId: d.handId, street: d.street, hole: d.hole, board: d.board, pos: d.pos, spot: d.spot, skill: d.skill, bucket: d.bucket, action: d.action,
    amount: d.amount, toCall: d.toCall, pot: d.pot, rec: d.rec, better: d.better, eq: d.eq, required: d.required, grade: d.grade, evLoss: +(d.evLoss || 0).toFixed(2) });
  function handFacts(h, decs) {
    const me = h.players.find(p => p.human); if (!me) return null;
    const seat = me.seat, bb = h.bb || 2;
    const pre = h.actions.filter(a => a.st === 'preflop' && a.ty !== 'sb' && a.ty !== 'bb');
    const i0 = pre.findIndex(a => a.s === seat), before = i0 < 0 ? [] : pre.slice(0, i0), first = i0 < 0 ? null : pre[i0];
    const myPre = pre.filter(a => a.s === seat), post = h.actions.filter(a => a.st !== 'preflop' && a.s === seat);
    const net = (h.result.net[seat] || 0) / bb, shown = h.result.shown || [];
    const others = h.players.filter(p => !p.human);
    let opp = null; // who took your chips, or who paid you
    if (net < 0) { const w = h.result.pots.flatMap(p => p.winners).find(s => s !== seat); opp = others.find(p => p.seat === w) || null; }
    else if (net > 0) { opp = others.slice().sort((a, b) => (h.result.net[a.seat] || 0) - (h.result.net[b.seat] || 0))[0] || null; if (opp && (h.result.net[opp.seat] || 0) >= 0) opp = null; }
    const oppShown = opp && shown.find(x => x.seat === opp.seat), mine = shown.find(x => x.seat === seat);
    return { id: h.id, at: h.at, pos: me.pos, hole: me.hole, board: h.board.slice(), net, showdown: !!h.result.showdown,
      foldedTo: !!first && before.every(a => a.ty === 'fold'), first: first ? first.ty : null,
      vpip: myPre.some(a => PLAYS(a.ty)), pfr: myPre.some(a => AGGR(a.ty)),
      postBets: post.filter(a => AGGR(a.ty)).length, postCalls: post.filter(a => a.ty === 'call').length,
      myHand: mine ? mine.name : null,
      opp: opp ? { name: firstName(opp.name), arch: opp.persona, hole: oppShown ? opp.hole : null, hand: oppShown ? oppShown.name : null } : null, decs: decs || [] };
  }
  function storyOf(f) {
    // in a hand you lost, a check didn't cost the chips: only calls, bets, raises and folds can be the costly moment
    const bad = f.decs.filter(d => d.grade !== 'great' && d.grade !== 'good' && (f.net >= 0 || d.action !== 'check')).sort((a, b) => (b.evLoss || 0) - (a.evLoss || 0));
    const lastIn = f.decs.filter(d => PLAYS(d.action)).pop(), lastD = f.decs[f.decs.length - 1];
    const missed = f.net > 0 ? f.decs.find(d => (d.action === 'check' || d.action === 'call') && AGGR(d.rec) && d.grade !== 'great' && d.grade !== 'good') : null;
    return { id: f.id, at: f.at, net: +f.net.toFixed(1), hole: f.hole, board: f.board, pos: f.pos, showdown: f.showdown, myHand: f.myHand, opp: f.opp,
      cost: +bad.reduce((t, d) => t + (d.evLoss || 0), 0).toFixed(1), worst: bad[0] ? exSlim(bad[0]) : null,
      lastEq: lastIn && lastIn.eq != null ? +lastIn.eq.toFixed(3) : null, lastReq: lastIn && lastIn.required != null ? +lastIn.required.toFixed(3) : null,
      endFold: lastD && lastD.action === 'fold' ? lastD.street : null, missed: missed ? exSlim(missed) : null, bets: f.postBets };
  }
  function analyse(s, decs, opponents) {
    const byHand = {}; decs.forEach(d => (byHand[d.handId] = byHand[d.handId] || []).push(d));
    const facts = (P.data.hands || []).filter(h => h.at >= s.start && h.players.some(p => p.human)).map(h => handFacts(h, byHand[h.id])).filter(Boolean);
    if (!facts.length) return null;
    const big = facts.filter(f => Math.abs(f.net) >= 10).sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, 3);
    const rest = facts.filter(f => !big.includes(f));
    const chips = { stories: big.map(storyOf), total: +facts.reduce((t, f) => t + f.net, 0).toFixed(1), hands: facts.length,
      rest: +rest.reduce((t, f) => t + f.net, 0).toFixed(1), restHands: rest.length,
      blinds: +rest.filter(f => !f.vpip && !f.postBets && !f.postCalls).reduce((t, f) => t + f.net, 0).toFixed(1), blindHands: rest.filter(f => !f.vpip && !f.postBets && !f.postCalls).length,
      mistakes: +decs.reduce((t, d) => t + (d.evLoss || 0), 0).toFixed(1) };
    // the chance to raise first, seat by seat
    const seats = {};
    for (const f of facts) { if (!f.foldedTo || !f.pos || f.pos === 'BB') continue; const x = seats[f.pos] = seats[f.pos] || { opp: 0, raise: 0, call: 0 }; x.opp++; if (AGGR(f.first)) x.raise++; else if (f.first === 'call') x.call++; }
    const played = { hands: facts.length, vpip: facts.filter(f => f.vpip).length, pfr: facts.filter(f => f.pfr).length,
      limps: facts.filter(f => f.foldedTo && f.first === 'call').length, postBets: facts.reduce((t, f) => t + f.postBets, 0), postCalls: facts.reduce((t, f) => t + f.postCalls, 0) };
    // habits: every costly decision, grouped by what you did instead of the coach's play
    const H = {};
    for (const d of decs) {
      if (d.grade === 'great' || d.grade === 'good') continue;
      const k = habitKey(d); if (!k) continue;
      const x = H[k] = H[k] || { key: k, n: 0, cost: 0, ex: [] }; x.n++; x.cost += d.evLoss || 0; x.ex.push(d);
    }
    const habits = Object.values(H).map(x => ({ key: x.key, n: x.n, cost: +x.cost.toFixed(1), ex: x.ex.sort((a, b) => (b.evLoss || 0) - (a.evLoss || 0)).slice(0, 3).map(exSlim) }))
      .sort((a, b) => b.cost - a.cost || b.n - a.n).slice(0, 5);
    const top = habits.find(h => h.n >= 2 && h.cost >= 0.5) || habits.find(h => h.cost >= 2);
    // last session's focus stays while it hasn't improved, unless something else now costs more than twice as much
    const prevS = (P.data.sessions || []).filter(x => x.start < s.start && x.hands >= 8).slice(-1)[0], pf = prevS && prevS.focus;
    const stay = pf && habits.find(h => h.key === pf.key && h.n >= 2 && h.n / facts.length >= 0.6 * pf.n / Math.max(1, prevS.hands) && (!top || h.cost * 2 >= top.cost));
    const pick = stay || top;
    const focus = pick ? { key: pick.key, n: pick.n, cost: pick.cost } : null;
    // each opponent type: chips won or lost, and how you answered their bets after the flop
    const oppNotes = [...new Set(opponents.map(o => o.arch))].map(arch => {
      const facing = decs.filter(d => d.aggressorArch === arch && d.street !== 'preflop' && d.toCall > 0);
      const v = s.vsArch[arch] || { hands: 0, netBB: 0 };
      const bigOne = facts.filter(f => f.opp && f.opp.arch === arch).sort((a, b) => Math.abs(b.net) - Math.abs(a.net))[0];
      return { arch, names: opponents.filter(o => o.arch === arch).map(o => firstName(o.name)), netBB: +v.netBB.toFixed(1), hands: v.hands,
        faced: facing.length, folded: facing.filter(d => d.action === 'fold').length,
        bluffs: decs.filter(d => (d.archs || []).includes(arch) && d.street !== 'preflop' && AGGR(d.action) && d.bucket === 'weak').length,
        big: bigOne ? { id: bigOne.id, net: +bigOne.net.toFixed(1) } : null };
    });
    // the best play: a hard, well-chosen decision in a big pot, not a routine fold
    const won = new Set(facts.filter(f => f.net > 0).map(f => f.id)), handNet = Object.fromEntries(facts.map(f => [f.id, f.net]));
    const score = d => {
      const routineFold = d.action === 'fold' && d.bucket !== 'medium' && d.bucket !== 'strong' && !(d.eq >= 0.25);
      if (routineFold || d.action === 'check') return 0;
      const kind = AGGR(d.action) ? 1.6 : d.action === 'call' ? 1.4 : 1.1;
      const close = d.required != null && d.eq != null ? 1 + Math.max(0, 0.15 - Math.abs(d.eq - d.required)) * 4 : 1;
      return (d.pot || 0) * kind * close * (won.has(d.handId) ? 1.3 : 1) * (d.street === 'river' ? 1.15 : 1);
    };
    // skip hands already told as a big loss above, unless nothing else qualifies
    const lostBig = new Set(chips.stories.filter(s => s.net < 0).map(s => s.id));
    const cands = decs.filter(d => d.grade === 'great' && d.street !== 'preflop').map(d => [score(d), d]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
    const bp = cands.find(x => !lostBig.has(x[1].handId));
    const bestPlay = bp ? Object.assign(exSlim(bp[1]), { handNet: +(handNet[bp[1].handId] || 0).toFixed(1) }) : null;
    return { chips, seatPlay: seats, played, habits, focus, oppNotes, bestPlay };
  }

  let last = null;
  function acc(list) { if (!list.length) return null; return list.reduce((t, d) => t + (W[d.grade] || 0), 0) / list.length; }
  function group(decs, key) {
    const out = {};
    for (const d of decs) { const k = typeof key === 'function' ? key(d) : d[key]; if (!k) continue; (out[k] = out[k] || []).push(d); }
    const r = {}; for (const k in out) r[k] = { n: out[k].length, acc: acc(out[k]), ev: out[k].reduce((t, d) => t + (d.evLoss || 0), 0) };
    return r;
  }
  const slim = d => ({ handId: d.handId, street: d.street, hole: d.hole, board: d.board, pos: d.pos, action: d.action, amount: d.amount, rec: d.rec, headline: d.headline,
    better: d.better, note: d.note, grade: d.grade, evLoss: d.evLoss, eq: d.eq, required: d.required, pot: d.pot, toCall: d.toCall, skill: d.skill, archs: d.archs, aggressorArch: d.aggressorArch,
    spot: d.spot, estimate: !!d.estimate, why: (d.why || []).slice(0, 4), spotLine: d.spotLine || '' });
  const PAST = { fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised', allin: 'went all in' };
  const plain = t => String(t || '').replace(/\[\[[^|\]]+\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, (m, id) => id.replace(/-/g, ' ')).replace(/<[^>]+>/g, '');
  // grade thresholds match the coach's grading scale (coach.js scale())
  const SCORE_HELP = 'Decision score: how close your choices were to the coach\'s, whatever the cards did. Each decision scores great 100 (the coach\'s play), good 85 (loses under 3% of the pot compared with it), inaccuracy 50 (3–8%), mistake 15 (8–18%) or blunder 0 (more), and the score is the average. Before the flop, grades follow how clear-cut the choice was.';
  const COST_HELP = 'The cost is what the play loses on average, in big blinds, if you made it every time, even though it sometimes wins.';

  function build(G) {
    const s = G.session, g = G.g;
    const decs = s.decisions;
    if (!s.hands && !decs.length) return null;
    const grades = { great: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
    decs.forEach(d => grades[d.grade]++);
    let finalStack = g.players[0].stack;
    if (g.hand && !g.hand.done && g.hand.players[0]) finalStack += g.hand.players[0].total;
    const net = finalStack - s.buyins;
    const obs = PK.Stats.observedBySeat(g);
    const me = obs[0] || null;
    const style = PK.Stats.styleOf(me, 8);
    const opponents = g.players.filter(p => !p.isHuman).map(p => {
      const arch = p.persona.archetype, read = s.reads[p.seat] || null;
      const r = obs[p.seat];
      return { seat: p.seat, name: p.name, arch, read, score: read ? (read === arch ? 'right' : FAMILY[read] === FAMILY[arch] ? 'close' : 'wrong') : null,
        rates: r ? { vpip: r.vpip, pfr: r.pfr, af: r.af, hands: r.hands } : null, readAt: s.readAt[p.seat] || null, vs: (s.vsSeat || {})[p.seat] || null };
    });
    const byArch = group(decs.flatMap(d => (d.archs || []).map(a => Object.assign({}, d, { _a: a }))), '_a');
    const vsArch = {};
    for (const o of opponents) {
      const v = s.vsArch[o.arch] || { hands: 0, netBB: 0 };
      const facing = decs.filter(d => d.aggressorArch === o.arch);
      vsArch[o.arch] = { hands: v.hands, netBB: v.netBB, acc: byArch[o.arch] ? byArch[o.arch].acc : null, decisions: byArch[o.arch] ? byArch[o.arch].n : 0,
        faced: facing.length, folded: facing.filter(d => d.action === 'fold').length };
    }
    const rs = { right: 0, close: 0, wrong: 0, none: 0 };
    opponents.forEach(o => rs[o.score || 'none']++);
    const worst = decs.filter(d => ['blunder', 'mistake', 'inaccuracy'].includes(d.grade)).sort((a, b) => b.evLoss - a.evLoss).slice(0, 4).map(slim);
    const best = decs.filter(d => d.grade === 'great' && d.street !== 'preflop').sort((a, b) => b.pot - a.pot).slice(0, 3).map(slim);
    let an = null;
    try { an = analyse(s, decs, opponents); } catch (e) { console.error(e); }
    return {
      v2: !!an, chips: an && an.chips, seatPlay: an && an.seatPlay, played: an && an.played, habits: an ? an.habits : [], focus: an && an.focus,
      oppNotes: an ? an.oppNotes : [], bestPlay: an && an.bestPlay,
      id: s.id, start: s.start, end: Date.now(), mode: s.mode, n: s.n, bb: s.bb, startStack: s.startStack, buyins: s.buyins, rebuys: s.rebuys, finalStack, net, netBB: net / s.bb,
      hands: s.hands, decisions: decs.length, accuracy: acc(decs), grades, skills: group(decs, 'skill'), streets: group(decs, 'street'),
      peeked: decs.filter(d => d.peeked && d.coachOn).length, autoShown: decs.filter(d => d.shown && !d.peeked && d.coachOn).length, coachOn: s.coachOn, hideTypes: s.hideTypes, brain: s.brain,
      stack: s.stack.slice(-300), minStack: s.minStack, biggestPot: s.biggestPot, place: s.place,
      rates: me ? ratesOut(me, (g.obs || {})[0]) : null, tableRead: tableRead(me, g), style: { id: style.id, label: style.label, desc: style.desc, term: style.term },
      moments: { worst, best }, opponents, vsArch, archetypes: [...new Set(opponents.map(o => o.arch))], readScore: rs,
      words: [...new Set(s.words)], checks: s.checks, comeback: s.minStack < s.startStack / 3 && net > 0, reflection: null
    };
  }

  // your numbers plus how many chances each was measured over, so a bar only shows once it means something
  function ratesOut(me, acc) {
    acc = acc || {};
    return { vpip: me.vpip, pfr: me.pfr, af: me.af, wtsd: me.wtsd, hands: me.hands, threeBet: me.threeBet, cbet: me.cbet, f2b: me.f2b, steal: me.steal, wsd: me.wsd, limp: me.limp,
      n: { threeBet: acc.threeBetOpp || 0, cbet: acc.cbetOpp || 0, f2b: acc.f2bOpp || 0, steal: acc.stealOpp || 0, wsd: acc.wtsd || 0, hands: acc.hands || 0 } };
  }
  // what the opponents noticed about you, and what the better ones did about it (the bots really adjust to these numbers)
  function tableRead(me, g) {
    if (!me || me.hands < 12) return [];
    const acc = (g.obs || {})[0] || {}, out = [], P0 = x => Math.round(x * 100);
    if ((acc.f2bOpp || 0) >= 6 && me.f2b > 0.6) out.push(`You folded ${P0(me.f2b)}% of the times someone bet into you after the flop, so the better players bet into you more, often with nothing.`);
    else if ((acc.f2bOpp || 0) >= 6 && me.f2b < 0.3) out.push(`You folded only ${P0(me.f2b)}% of the times someone bet into you after the flop, so the better players stopped bluffing you and bet bigger with good hands.`);
    if (me.vpip < 0.16) out.push(`You played only ${P0(me.vpip)}% of hands, so players raised more often when only your blind stood in their way, and gave your raises more respect.`);
    else if (me.vpip > 0.4) out.push(`You played ${P0(me.vpip)}% of hands, so players assumed your hands were often weak and called you more.`);
    if (me.pfr > 0.3) out.push(`You raised ${P0(me.pfr)}% of hands before the flop, so players re-raised and called your raises with more hands.`);
    if ((acc.aggr + acc.passive) >= 8 && me.af > 3.5) out.push('You bet and raised far more than you called after the flop, so players called your bets with weaker hands.');
    if (g.image && g.image[0]) out.push('You were caught bluffing at least once, and for the next few hands everyone called you more.');
    return out;
  }

  function store(sum) {
    P.recordSession(sum);
    const xp = sum.readScore.right * 15 + sum.readScore.close * 6;
    if (xp && sum.hideTypes) setTimeout(() => P.addXP(xp, 'Player reads'), 900);
    last = sum;
  }
  function find(id) { const all = P.data.sessions; return id ? all.find(x => x.id === id) : (last || all[all.length - 1]); }

  // ---------- the reflection: specific to this session, and aware of the ones before it ----------
  const prevSessions = r => P.data.sessions.filter(x => x.start < r.start && x.hands >= 8).slice().reverse(); // most recent first
  function focusStreak(r) { // sessions in a row, before this one, that had the same focus
    const counts = []; if (!r.focus) return { streak: 0, counts };
    for (const p of prevSessions(r)) { if (p.focus && p.focus.key === r.focus.key) counts.push(p.focus.n); else break; }
    return { streak: counts.length, counts };
  }
  function storyHTML(s, n) {
    const who = s.opp ? esc(s.opp.name) : 'the other player';
    let t = `<b>Hand #${s.id}</b> ${cardsAt(s)}: you ${s.net >= 0 ? 'won' : 'lost'} <b>${bbW(s.net)}</b>`;
    if (s.net < 0) {
      t += '.';
      if (s.showdown && s.opp && s.opp.hand) t += ` ${who} showed ${s.opp.hole ? U.minis(s.opp.hole) + ' ' : ''}for ${esc(aHand(s.opp.hand))}.`;
      else if (s.endFold) t += ` You folded ${where(s.endFold)}.`;
      if (s.cost < 1.5) t += s.showdown && s.lastEq != null && s.lastEq >= 0.5 ? ` When your last chips went in you were the favourite, winning about ${pct(s.lastEq)} of the time. That was the cards, not a mistake.`
        : s.lastEq != null && s.lastReq != null && s.lastEq >= s.lastReq ? ` Your calls had the right price: you needed ${pct(s.lastReq)} and had about ${pct(s.lastEq)}. A sound decision that lost.`
        : s.endFold ? ' Folding was right: the chips already in were gone either way.' : ' Your decisions here matched the coach\'s, so this one was the cards.';
      else if (s.worst) t += ` The costly moment: ${low(decLine(s.worst, n))}`;
    } else {
      t += (s.myHand ? ` with ${esc(aHand(s.myHand))}${s.opp && /,/.test(s.myHand) ? ',' : ''}` : s.showdown ? '' : ' when everyone else folded') + (s.opp ? ` against ${who}` : '') + '.';
      if (s.missed) t += ` It could have been more: ${low(decLine(s.missed, n))}`;
      else if (s.bets >= 2 && s.opp) t += ` You bet or raised ${s.bets} times after the flop, so ${who} kept putting chips in.`;
    }
    return `<li>${t} <button class="linkbtn" data-replay="${s.at}">Replay</button></li>`;
  }
  function chipsHTML(r) {
    const c = r.chips; if (!c) return '';
    const net = r.netBB, out = [], ss = c.stories, inBig = ss.reduce((t, s) => t + s.net, 0);
    out.push(`<p>You ${net >= 0 ? 'won' : 'lost'} ${bbW(net)} over ${r.hands} hands.${ss.length ? ` ${ss.length === 1 ? 'Your biggest pot' : `Your ${ss.length} biggest pots`}${Math.abs(inBig) >= Math.abs(c.total) * 0.5 ? ' decided most of it' : ''}:` : ' No single pot was big: it came from many small ones.'}</p>`);
    if (ss.length) out.push(`<ul class="rf-list">${ss.map(s => storyHTML(s, r.n)).join('')}</ul>`);
    if (ss.length && c.restHands) out.push(`<p>The other ${c.restHands} hands: you ${c.rest >= 0 ? 'won' : 'lost'} ${bbW(c.rest)}.${c.blinds <= -3 ? ` ${cap(bbW(c.blinds))} of that was blinds you put in before folding. Everyone pays those; raising more of the hands where everyone folds to you is how you win them back.` : ''}</p>`);
    const m = c.mistakes, sw = Math.round(9 * Math.sqrt(Math.max(1, c.hands)));
    out.push(`<p class="rf-note">${net < 0 && m < Math.abs(net) * 0.5 ? `The coach puts the cost of your mistakes at about ${bbW(m)}. Most of the rest was the cards: over ${c.hands} hands, luck alone moves a result about ${sw} big blinds either way, even for a perfect player.`
      : net < 0 ? `The coach puts the cost of your mistakes at about ${bbW(m)}, so this result was mostly decisions, not bad luck. The habits below show which ones.`
        : m >= 3 ? `You won, but the coach puts the cost of your mistakes at about ${bbW(m)}: on average those plays give that much away, even when the cards make up for it.`
          : `Your mistakes cost under ${bbW(Math.max(1, m))}. Over ${c.hands} hands luck moves a result about ${sw} big blinds either way, so some of this was the cards too.`}</p>`);
    return out.join('');
  }
  function sinceHTML(r) {
    const prev = prevSessions(r); if (!prev.length) return '';
    const p = prev[0], out = [];
    if (p.focus && HABITS[p.focus.key]) {
      const H = HABITS[p.focus.key], now = (r.habits || []).find(h => h.key === p.focus.key), n = now ? now.n : 0;
      const rn = n / Math.max(1, r.hands), rp = p.focus.n / Math.max(1, p.hands);
      out.push(`Last session's focus was <b>${esc(low(H.label))}</b>: ${p.focus.n} time${p.focus.n === 1 ? '' : 's'} in ${p.hands} hands. This session: ${n === 0 ? 'none' : `${n} in ${r.hands}`}. ${n === 0 ? '' : rn < rp * 0.6 ? 'Clearly better.' : rn > rp * 1.2 ? `More often, not less.${r.focus && r.focus.key === p.focus.key ? ' It stays the focus.' : ''}` : 'About the same.'}`);
    } else {
      // reviews from before this version kept no focus: compare the costliest kind of situation instead
      const w = Object.entries(p.skills || {}).filter(([, v]) => v.n >= 2).sort((a, b) => b[1].ev - a[1].ev)[0];
      if (w && w[1].ev >= 1) {
        const lab = (PK.Coach.SKILLS[w[0]] || {}).label || w[0], now = (r.skills || {})[w[0]];
        out.push(`Last session your mistakes cost the most in <b>${esc(low(lab))}</b>: about ${bbW(w[1].ev)}. This session: ${now ? `about ${bbW(now.ev)}` : 'none of those spots came up'}.${now && now.ev < w[1].ev * 0.6 ? ' Better.' : now && now.ev > w[1].ev * 1.2 ? ' Worse.' : ''}`);
      }
    }
    if (p.accuracy != null && r.accuracy != null && Math.abs(r.accuracy - p.accuracy) >= 0.03) out.push(`Decision score ${pct(r.accuracy)}, ${r.accuracy > p.accuracy ? 'up' : 'down'} from ${pct(p.accuracy)}.`);
    if (r.rates && p.rates && r.rates.hands >= 8 && p.rates.hands >= 8) {
      const off = (k, v) => v < IDEAL[k][0] ? IDEAL[k][0] - v : v > IDEAL[k][1] ? v - IDEAL[k][1] : 0;
      const x = ['vpip', 'pfr'].map(k => ({ k, now: r.rates[k], was: p.rates[k], gain: off(k, p.rates[k]) - off(k, r.rates[k]) }))
        .filter(x => x.now != null && x.was != null && Math.abs(x.now - x.was) >= 0.04).sort((a, b) => Math.abs(b.gain) - Math.abs(a.gain))[0];
      if (x) {
        const [lo, hi] = IDEAL[x.k], what = x.k === 'vpip' ? 'You played' : 'You raised';
        out.push(`${what} ${pct(x.now)} of hands${x.k === 'pfr' ? ' before the flop' : ''}, ${x.now > x.was ? 'up' : 'down'} from ${pct(x.was)}${x.now >= lo && x.now <= hi ? ': now where winners sit' : x.gain > 0 ? ': closer to where winners sit' : x.gain < 0 ? ': further from where winners sit' : ''} (${pct(lo)}–${pct(hi)}).`);
      }
    }
    return out.length ? `<ul class="rf-list">${out.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  }
  function playedHTML(r) {
    const pl = r.played; if (!pl || pl.hands < 8) return '<p>Too few hands to read how you play. After 8 or more, the coach describes it here.</p>';
    const out = [], vp = pl.vpip / pl.hands;
    let a = `You played ${pl.vpip} of ${pl.hands} hands (${pct(vp)}; winners play 18–28%) and raised with ${pl.pfr} of them before the flop.`;
    const limpSaid = pl.limps >= 2;
    if (vp >= 0.15 && vp <= 0.31 && pl.vpip >= 4 && pl.pfr < pl.vpip * 0.5) a += ` So the number of hands is about right. What's off is how you played them: winners raise most of the hands they play${limpSaid ? `, and ${pl.limps} times you just called the big blind when you could have raised first` : ''}.`;
    else if (vp >= 0.15 && vp <= 0.31 && pl.pfr >= pl.vpip * 0.5 && pl.vpip >= 4) a += ' Both about where winners sit.';
    else if (vp > 0.31) a += ' That\'s more than winners play: the extra hands are usually behind the hands that call or raise them.';
    else if (vp < 0.15 && pl.hands >= 15) a += ' That\'s fewer than winners play, so the blinds you pay add up while you wait.';
    out.push(a);
    const seats = Object.entries(r.seatPlay || {}).map(([pos, x]) => { const line = PK.Reads.rfiPct(pos, r.n); return Object.assign({ pos, line, exp: x.opp * line }, x); })
      .filter(x => x.opp >= 4 && Math.abs(x.raise - x.exp) >= 1.5).sort((a, b) => Math.abs(b.raise - b.exp) - Math.abs(a.raise - a.exp)).slice(0, 2);
    for (const x of seats) out.push(`${seatLabel(x.pos, r.n)}, you had the chance to raise first ${x.opp} times and raised ${x.raise}. The coach raises about ${Math.round(x.line * 100)}% of hands there, so about ${Math.round(x.exp)} of those ${x.opp}. ${x.raise < x.exp ? (PK.Pos.behind(x.pos, r.n) <= 3 ? 'Few players are left to act after this seat, so more hands are worth a raise.' : '') : 'Many players are still to act after this seat, so one of them often holds a better hand.'}`.trim());
    const shown = (r.habits || []).slice(0, 2).map(h => h.key);
    if (limpSaid && !a.includes('just called') && !shown.includes('pre-limped')) out.push(`You just called the big blind ${pl.limps} times when you could have raised first. A raise can win the blinds at once; a call can't.`);
    if (pl.postBets + pl.postCalls >= 6) out.push(`After the flop you bet or raised ${pl.postBets} times and called ${pl.postCalls} times.${pl.postCalls >= 2 * pl.postBets + 2 ? ' Each call lets the other player decide how big the pot gets. With good hands, bet and make them decide.' : ''}`);
    return out.map(x => `<p>${x}</p>`).join('');
  }
  function habitsHTML(r) {
    const hs = (r.habits || []).filter(h => h.cost >= 1 || (h.n >= 2 && h.cost >= 0.3)).slice(0, 2);
    if (!hs.length) return '<p>No costly habits this session: your mistakes were one-offs, not patterns.</p>';
    // moments the chip stories above already told are not repeated here
    const told = new Set(((r.chips && r.chips.stories) || []).flatMap(s => [s.worst, s.missed]).filter(Boolean).map(d => d.handId + ':' + d.street));
    return hs.map(h => {
      const H = HABITS[h.key], fresh = h.ex.filter(d => !told.has(d.handId + ':' + d.street)), dup = h.ex.length - fresh.length;
      const more = dup && !fresh.length ? `<li>Hand #${h.ex[0].handId}, above.</li>` : '';
      const ex = more || fresh.slice(0, h.n >= 3 ? 3 : 2).map(d => `<li><span class="faint num">#${d.handId}</span> ${cardsAt(d)}: ${low(decLine(d, r.n))}</li>`).join('');
      return `<p><b>${esc(H.label)}</b>: ${h.n === 1 ? 'once' : `${h.n} times`}, costing about ${bbW(h.cost)}. ${esc(H.why)}</p><ul class="rf-list rf-ex">${ex}</ul>`;
    }).join('');
  }
  function wellHTML(r) {
    const out = [], b = r.bestPlay, goods = r.grades.great + r.grades.good;
    if (b) {
      const nums = b.required != null && b.eq != null;
      const why = AGGR(b.action) ? (b.bucket === 'strong' || b.skill === 'value' ? 'With a strong hand, a bet makes worse hands pay.' : 'They had shown weakness, and a bet often makes weak hands fold.')
        : b.action === 'call' ? (nums ? `You needed to win ${oneIn(b.required)} and had about ${pct(b.eq)}.` : '')
          : b.action === 'fold' ? `Letting a decent hand go is hard.${nums ? ` You needed to win ${oneIn(b.required)} and had only about ${pct(b.eq)}.` : ''}` : '';
      const end = b.handNet > 0 ? ` You won ${bbW(b.handNet)} in that hand.` : b.handNet <= -10 ? ' The hand still lost, but the decision was right.' : '';
      out.push(`<b>Hand #${b.handId}</b> ${cardsAt(b)}: ${where(b.street)} you ${esc(didTxt(b))}, the coach's play. ${why}${end}`);
    }
    const sk = Object.entries(r.skills || {}).filter(([, v]) => v.n >= 5 && v.acc >= 0.85).sort((a, b) => b[1].acc - a[1].acc || b[1].n - a[1].n)[0];
    if (sk) out.push(`Your strongest kind of decision: ${esc(low((PK.Coach.SKILLS[sk[0]] || {}).label || sk[0]))}, with a score of ${pct(sk[1].acc)} over ${sk[1].n} decisions.`);
    if (!out.length) out.push(goods ? `${goods} of your ${r.decisions} decisions were good or great.` : 'None of your decisions were graded good or great this time. That\'s normal early on.');
    return out.map(x => `<p>${x}</p>`).join('');
  }
  function oppHTML(r) {
    const notes = (r.oppNotes || []).filter(o => o.hands >= 2).sort((a, b) => Math.abs(b.netBB) - Math.abs(a.netBB)).slice(0, 3);
    if (!notes.length) return '';
    return `<ul class="rf-list">${notes.map(o => {
      const A = ARCH[o.arch] || {}, many = o.names.length > 1;
      const kind = stg() >= 5 ? `${(A.label || o.arch).toLowerCase()}${many ? 's' : ''}` : many ? (A.plain || '').replace(/\b(plays|bets|calls|raises|bluffs|makes|checks)\b/g, w => w.slice(0, -1)) : (A.plain || '');
      const even = Math.abs(o.netBB) < 0.5;
      let t = `<b>${esc(andList(o.names))}</b>${kind ? ` (${esc(kind)})` : ''}: ${even ? 'you broke about even' : `you ${o.netBB >= 0 ? 'won' : 'lost'} ${bbW(o.netBB)}`} over ${o.hands} pots you both played.`;
      if (o.big && Math.abs(o.big.net) >= 10 && Math.abs(o.big.net) >= Math.abs(o.netBB) * 0.5 && Math.sign(o.big.net) === Math.sign(o.netBB)) t += ` Most of it was hand #${o.big.id}.`;
      const bluffy = ['lag', 'maniac'].includes(o.arch), strongBets = ['rock', 'trapper', 'station'].includes(o.arch), calls = ['station', 'newbie'].includes(o.arch);
      const rate = o.faced ? o.folded / o.faced : null, who = many ? 'they' : esc(o.names[0]), them = many ? 'them' : esc(o.names[0]);
      const told = ` After the flop ${who} bet into you ${o.faced} times and you folded ${o.folded === o.faced ? 'every time' : o.folded === 0 ? 'none of them' : o.folded}.`;
      if (o.faced >= 3 && bluffy && rate >= 0.75) t += `${told} Players like this often bet with nothing, so folding this much hands them those pots. When the bet is half the pot or less, you only need to win 1 time in 4: call with any pair.`;
      else if (o.faced >= 3 && strongBets && rate <= 0.35 && o.netBB < 0) t += `${told} This kind of player rarely bets without a strong hand, so those calls paid them.`;
      else if (calls && o.bluffs >= 2) t += ` You bet ${o.bluffs} times with nothing against ${them}. They call with almost anything, so bet only when your hand is good.`;
      else if (o.faced >= 3 && strongBets && rate >= 0.6) t += `${told} Right against this kind of player: they rarely bet without a strong hand.`;
      else if (o.faced >= 3 && bluffy && rate <= 0.4) t += `${told} Right against this kind of player: many of those bets are bluffs.`;
      else if (o.faced >= 3 && o.arch === 'newbie') t += `${told} This kind of player bets weak hands as often as strong ones: call with any pair, fold with nothing.`;
      else if (o.faced >= 3 && o.arch === 'shark') t += `${told} This kind of player bets strong hands and some bluffs, so their bets are hard to read. Let the price decide each call.`;
      else if (o.faced >= 3) t += told;
      return `<li>${t}</li>`;
    }).join('')}</ul>`;
  }
  function practiceHTML(r) {
    const f = r.focus;
    if (!f || !HABITS[f.key]) return '<p>No pattern to fix this time. Next session, name the coach\'s play to yourself before you peek at it.</p>';
    const H = HABITS[f.key], { streak, counts } = focusStreak(r);
    let t = `<b>${esc(H.label)}.</b> `;
    if (streak === 0) t += esc(H.rule);
    else if (streak === 1) t += `Second session in a row. ${esc(H.rule)}${H.drill ? ' The drill below gives you ten of these spots in a row.' : ''}`;
    else t += `${streak + 1} sessions running: ${counts.slice().reverse().concat(f.n).join(', ')} times, oldest first. Try a new habit: before you act in this spot, ask yourself “${esc(H.ask)}”`;
    t += ` Next session the review counts how often you ${esc(H.count)}. This session: ${f.n} time${f.n === 1 ? '' : 's'} in ${r.hands} hands.`;
    return `<p>${t}</p>`;
  }
  const lessonsFor = key => /^pre-/.test(key) ? ['starting-hands', 'position'] : /draw|chased/.test(key) ? ['outs-and-draws', 'pot-odds'] : /paid-off|folded-call|allin/.test(key) ? ['pot-odds', 'reading-hands']
    : /bluffed/.test(key) ? ['bluffing', 'player-types'] : ['betting-basics', 'board-texture'];
  function offlineReflection(r) {
    if (!r.v2) return legacyReflection(r).map(([h, p]) => [h, `<p>${esc(p)}</p>`]);
    const out = [['Where your chips went', chipsHTML(r)]];
    const since = sinceHTML(r); if (since) out.push(['Since last session', since]);
    out.push(['How you played', playedHTML(r)]);
    out.push([(r.habits || []).some(h => h.n >= 2 && h.cost >= 0.3) ? 'Habits that cost you' : 'What cost you', habitsHTML(r)]);
    out.push(['What went well', wellHTML(r)]);
    const opp = oppHTML(r); if (opp) out.push(['Against each opponent', opp]);
    out.push(['One thing to practise next', practiceHTML(r)]);
    return out;
  }

  // ---------- the visual review: short steps, each with its picture ----------
  const ARROW = '<i class="vr-arrow" aria-hidden="true">→</i>';
  const chain = steps => `<div class="vr-chain">${steps.filter(Boolean).map(s => `<div class="vr-step${s.tone ? ' ' + s.tone : ''}"><span class="vr-k">${s.k}</span><span>${s.t}</span></div>`).join(ARROW)}</div>`;
  const chipBB = v => `<span class="vr-chip ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '+' : '−'}${bbN(v)} bb</span>`;
  const coachSays = d => esc(cap(String(d.better || d.rec || '').replace(/\.$/, '')));
  // one decision as three steps: what you did, what the coach does, why
  function decChain(d, n, why) {
    const seat = d.street === 'preflop' && d.pos ? ` ${low(seatLabel(d.pos, n))}` : '';
    const num = numLine(d, n);
    return chain([{ k: cap(where(d.street)) + seat, t: `You ${esc(didTxt(d))}.` }, { k: 'Coach', t: coachSays(d) + '.', tone: 'coach' }, (num || why) && { k: 'Why', t: num || esc(why) }]);
  }
  function rangeBar(label, v, lo, hi, so) {
    const max = Math.max(0.5, hi + 0.1, v + 0.05), x = p => Math.min(100, p / max * 100);
    const inR = v >= lo && v <= hi;
    return `<div class="vr-range"><div class="vr-rl"><b>${label}</b></div>
      <div class="vr-bar"><div class="vr-band" style="left:${x(lo)}%;width:${x(hi) - x(lo)}%"></div><div class="vr-mark${inR ? ' ok' : ''}" style="left:${x(v)}%"></div></div>
      ${chain([{ k: 'You', t: pct(v) }, { k: 'Winners', t: `${pct(lo)}–${pct(hi)}` }, { k: 'So', t: so, tone: inR ? 'good' : 'warn' }])}</div>`;
  }
  const trend = (vals, labels) => { const m = Math.max(1, ...vals); return `<div class="vr-trend">${vals.map((v, i) => `<div class="vr-tcol"><div class="vr-tb${i === vals.length - 1 ? ' now' : ''}" style="height:${8 + v / m * 48}px"><span>${v}</span></div><small>${labels[i]}</small></div>`).join('')}</div>`; };
  function oppItems(r) {
    return (r.oppNotes || []).filter(o => o.hands >= 2).sort((a, b) => Math.abs(b.netBB) - Math.abs(a.netBB)).slice(0, 3).map(o => {
      const A = ARCH[o.arch] || {}, many = o.names.length > 1;
      const kind = stg() >= 5 ? `${(A.label || o.arch).toLowerCase()}${many ? 's' : ''}` : many ? (A.plain || '').replace(/\b(plays|bets|calls|raises|bluffs|makes|checks)\b/g, w => w.slice(0, -1)) : (A.plain || '');
      const bluffy = ['lag', 'maniac'].includes(o.arch), strongBets = ['rock', 'trapper', 'station'].includes(o.arch), calls = ['station', 'newbie'].includes(o.arch);
      const rate = o.faced ? o.folded / o.faced : null, who = many ? 'They' : esc(o.names[0]);
      const told = o.faced >= 3 ? `${who} bet ${o.faced} times after the flop. You folded ${o.folded === o.faced ? 'every time' : o.folded === 0 ? 'never' : o.folded}.` : '';
      let tip = '', tone = '';
      if (o.faced >= 3 && bluffy && rate >= 0.75) { tip = 'They bluff a lot. Call half-pot bets with any pair.'; tone = 'warn'; }
      else if (o.faced >= 3 && strongBets && rate <= 0.35 && o.netBB < 0) { tip = 'Their bets mean strong hands. Fold more against them.'; tone = 'warn'; }
      else if (calls && o.bluffs >= 2) { tip = `You bluffed ${o.bluffs} times. They call everything. Bet only good hands.`; tone = 'warn'; }
      else if (o.faced >= 3 && strongBets && rate >= 0.6) { tip = 'Their bets mean strong hands. Folding was right.'; tone = 'good'; }
      else if (o.faced >= 3 && bluffy && rate <= 0.4) { tip = 'Many of their bets are bluffs. Calling was right.'; tone = 'good'; }
      else if (o.arch === 'newbie') tip = 'They bet weak hands too. Call with any pair. Fold with nothing.';
      else if (o.arch === 'shark') tip = 'Their bets are hard to read. Let the price decide.';
      else if (A.beat && A.beat[0]) tip = cap(plain(A.beat[0])) + '.';
      return { names: andList(o.names), kind, net: o.netBB, hands: o.hands, told, tip, tone };
    });
  }
  function visualHTML(r) {
    const c = r.chips || { stories: [], mistakes: 0, hands: r.hands }, net = r.netBB, m = c.mistakes || 0, prev = prevSessions(r)[0];
    const sw = Math.round(9 * Math.sqrt(Math.max(1, c.hands || r.hands)));
    const out = [];
    // 1. the result, split into cards and decisions
    const cards = +(net + m).toFixed(1);
    out.push(`<div class="vr-sec"><h3>Luck or decisions?</h3>
      ${chain([{ k: 'Result', t: `You ${net >= 0 ? 'won' : 'lost'} ${bbW(net)}.`, tone: net >= 0 ? 'good' : 'bad' }, { k: 'Mistakes', t: `Your mistakes cost ${bbW(m)}.`, tone: m >= 3 ? 'warn' : '' }, { k: 'So', t: m < 0.5 ? 'This was all the cards.' : `The cards ${cards >= 0 ? 'gave you' : 'cost you'} ${bbW(cards)}.` }])}
      <p class="vr-note">${m > Math.abs(net) * 0.5 && net < 0 ? 'Most of the loss was decisions. The habits below show which.' : `Luck moves ${c.hands || r.hands} hands by about ${sw} big blinds either way. Judge yourself on decisions, not chips.`}</p></div>`);
    // 2. the biggest pots, each as a short chain
    if (c.stories.length) out.push(`<div class="vr-sec"><h3>Your biggest pots</h3>${c.stories.map(s => {
      const who = s.opp ? esc(s.opp.name) : 'them';
      let what, verdict;
      if (s.net < 0) {
        what = s.showdown && s.opp && s.opp.hand ? `${who} showed ${s.opp.hole ? U.minis(s.opp.hole) : ''} for ${esc(aHand(s.opp.hand))}.` : s.endFold ? `You folded ${where(s.endFold)}.` : `${who} won it.`;
        verdict = s.cost < 1.5 ? { k: 'Verdict', t: s.lastEq != null && s.lastReq != null && s.lastEq >= s.lastReq ? `The cards. You needed ${pct(s.lastReq)} and had ${pct(s.lastEq)}.` : 'The cards. You played it like the coach.', tone: 'good' } : { k: 'Verdict', t: 'Your decision. See below.', tone: 'bad' };
      } else {
        what = s.myHand ? `You won with ${esc(aHand(s.myHand))}${s.opp ? ` against ${who}` : ''}.` : 'Everyone else folded.';
        verdict = s.missed ? { k: 'But', t: 'You could have won more. See below.', tone: 'warn' } : { k: 'Verdict', t: s.bets >= 2 ? `You bet ${s.bets} times, so ${who} kept paying.` : 'Well played.', tone: 'good' };
      }
      const bad = s.net < 0 && s.cost >= 1.5 ? s.worst : s.net > 0 ? s.missed : null;
      return `<div class="vr-hand"><div class="vr-hh"><span class="faint num">#${s.id}</span> ${cardsAt(s)} ${chipBB(s.net)}<button class="linkbtn" data-replay="${s.at}">Replay</button></div>
        ${chain([{ k: 'What happened', t: what }, verdict])}${bad ? decChain(bad, r.n) : ''}</div>`;
    }).join('')}</div>`);
    // 3. since last session
    if (prev) {
      const rows = [];
      if (prev.focus && HABITS[prev.focus.key]) {
        const H = HABITS[prev.focus.key], now = (r.habits || []).find(h => h.key === prev.focus.key), n = now ? now.n : 0;
        const rn = n / Math.max(1, r.hands), rp = prev.focus.n / Math.max(1, prev.hands);
        const v = n === 0 ? ['None this time.', 'good'] : rn < rp * 0.6 ? ['Much better.', 'good'] : rn > rp * 1.2 ? ['Worse. It stays your focus.', 'bad'] : ['About the same.', 'warn'];
        rows.push(`<div class="vr-row">${trend([prev.focus.n, n], ['Last', 'Now'])}<div><b>${esc(H.label)}</b><p>Last time: ${prev.focus.n} in ${prev.hands} hands. This time: ${n} in ${r.hands}.</p><span class="vr-chip ${v[1]}">${v[0]}</span></div></div>`);
      }
      if (prev.accuracy != null && r.accuracy != null) rows.push(`<p>Decision score: ${pct(prev.accuracy)} ${ARROW} <b>${pct(r.accuracy)}</b></p>`);
      if (rows.length) out.push(`<div class="vr-sec"><h3>Since last session</h3>${rows.join('')}</div>`);
    }
    // 4. how you played: two bars against the winners' range
    if (r.rates && r.rates.hands >= 8) {
      const v = r.rates.vpip, p = r.rates.pfr;
      out.push(`<div class="vr-sec"><h3>How you played</h3>
        ${rangeBar('Hands you played', v, IDEAL.vpip[0], IDEAL.vpip[1], v < IDEAL.vpip[0] ? 'Play more hands. Start with the last seats to act.' : v > IDEAL.vpip[1] ? 'Fold more of your weakest hands.' : 'Keep it there.')}
        ${rangeBar('Hands you raised first', p, IDEAL.pfr[0], IDEAL.pfr[1], p < IDEAL.pfr[0] ? 'Raise more of the hands you play. When everyone folds to a raise, you take the pot without a fight.' : p > IDEAL.pfr[1] ? 'Raise fewer weak hands.' : 'Keep it there.')}</div>`);
    }
    // 5. habits: what you did, what the coach does, why
    const told = new Set(c.stories.flatMap(s => [s.worst, s.missed]).filter(Boolean).map(d => d.handId + ':' + d.street));
    const hs = (r.habits || []).filter(h => h.cost >= 1 || (h.n >= 2 && h.cost >= 0.3)).slice(0, 2);
    out.push(`<div class="vr-sec"><h3>${hs.some(h => h.n >= 2) ? 'Habits that cost you' : 'What cost you'}</h3>${hs.length ? hs.map(h => {
      const H = HABITS[h.key], fresh = h.ex.filter(d => !told.has(d.handId + ':' + d.street)), first = fresh[0];
      return `<div class="vr-habit"><div class="vr-hh"><b>${esc(H.label)}</b><span class="vr-chip down">${h.n}× · ${bbN(h.cost)} bb</span></div>
        ${first ? `<div class="vr-ex"><span class="faint num">#${first.handId}</span> ${cardsAt(first)}</div>${decChain(first, r.n, H.why)}` : `<p>Hand #${h.ex[0].handId}, above. Why it costs: ${esc(H.why)}</p>`}
        ${fresh.length > 1 ? `<details class="vr-more"><summary>${fresh.length - 1} more hand${fresh.length > 2 ? 's' : ''}</summary>${fresh.slice(1, 3).map(d => `<div class="vr-ex"><span class="faint num">#${d.handId}</span> ${cardsAt(d)}</div>${decChain(d, r.n)}`).join('')}</details>` : ''}</div>`;
    }).join('') : '<p>No costly habits. Your mistakes were one-offs.</p>'}</div>`);
    // 6. what went well
    const lostIds = new Set(c.stories.filter(s => s.net < 0).map(s => s.id)), b = r.bestPlay && !lostIds.has(r.bestPlay.handId) ? r.bestPlay : null;
    if (b) {
      const nums = b.required != null && b.eq != null;
      const why = AGGR(b.action) ? (b.bucket === 'strong' || b.skill === 'value' ? 'Your hand was strong. Worse hands paid.' : 'They looked weak. A bet makes weak hands fold.')
        : nums ? `You needed ${pct(b.required)}. You had ${pct(b.eq)}.` : 'It was the coach\'s play.';
      out.push(`<div class="vr-sec"><h3>What went well</h3><div class="vr-hand"><div class="vr-hh"><span class="faint num">#${b.handId}</span> ${cardsAt(b)}${b.handNet ? chipBB(b.handNet) : ''}</div>
        ${chain([{ k: cap(where(b.street)), t: `You ${esc(didTxt(b))}.` }, { k: 'Coach', t: 'Same play.', tone: 'good' }, { k: 'Why', t: why }])}</div></div>`);
    }
    // 7. opponents
    const ops = oppItems(r);
    if (ops.length) out.push(`<div class="vr-sec"><h3>Against each opponent</h3>${ops.map(o => `<div class="vr-opp"><div class="vr-hh"><b>${esc(o.names)}</b>${o.kind ? `<span class="faint">${esc(o.kind)}</span>` : ''}${chipBB(o.net)}</div>
      ${o.told || o.tip ? chain([o.told && { k: 'You', t: o.told }, o.tip && { k: 'So', t: o.tip, tone: o.tone }]) : ''}</div>`).join('')}</div>`);
    // 8. one thing to practise
    const f = r.focus;
    if (f && HABITS[f.key]) {
      const H = HABITS[f.key], { streak, counts } = focusStreak(r), vals = counts.slice().reverse().concat(f.n).slice(-5);
      const drill = H.drill ? (PK.Drills || []).find(d => d.id === H.drill && (!PK.DrillsInfo || PK.DrillsInfo.open(d))) : null;
      out.push(`<div class="vr-sec vr-focus"><h3>Practise next${streak ? ` · ${streak + 1} sessions running` : ''}</h3>
        <div class="vr-row">${vals.length > 1 ? trend(vals, vals.map((_, i) => i === vals.length - 1 ? 'Now' : '')) : ''}<div><b>${esc(H.label)}</b><p>${esc(H.rule)}</p>
        ${streak >= 1 ? `<p class="vr-ask">Before you act, ask: “${esc(H.ask)}”</p>` : ''}<p class="faint">Next session, the review counts this again. Target: 0.</p>
        ${drill ? `<button class="btn sm" data-go="drills/${drill.id}">Drill: ${esc(drill.title)}</button>` : ''}</div></div></div>`);
    } else out.push('<div class="vr-sec vr-focus"><h3>Practise next</h3><p>No pattern to fix. Next session, say the coach\'s play to yourself before you peek.</p></div>');
    return `<div class="vr">${out.join('')}</div>`;
  }

  // reviews saved before the session analysis existed
  function legacyReflection(r) {
    const out = [];
    const sk = Object.entries(r.skills).filter(([, v]) => v.n >= 2).map(([k, v]) => ({ k, label: (PK.Coach.SKILLS[k] || {}).label || k, ...v }));
    const strong = sk.slice().sort((a, b) => b.acc - a.acc)[0], weak = sk.slice().sort((a, b) => b.ev - a.ev || a.acc - b.acc)[0];
    const rt = r.rates;
    const enough = rt && rt.hands >= 8; // the session style read needs at least 8 hands (build() calls styleOf(me, 8))
    out.push(['The player you were today', enough
      ? `${stg() >= 5 ? `You played like a ${r.style.label.toLowerCase()}: you` : 'You'} chose to play ${pct(rt.vpip)} of your hands and raised with ${pct(rt.pfr)} before the flop. Winning players at six-player tables play 18–28% (about 1 hand in 4) and raise 13–22%. ${r.style.desc}`
      : `Too few hands to read your style. Play at least 8 in a session and the coach will describe how you play.`]);
    const goods = r.grades.great + r.grades.good;
    out.push(['What went well', goods ? `${goods} of your ${r.decisions} decisions were good or great${strong && strong.acc >= 0.75 ? `, and you were strongest at ${strong.label.toLowerCase()} (decision score ${pct(strong.acc)})` : ''}. ${r.moments.best[0] ? `Your best moment: ${where(r.moments.best[0].street)} with ${r.moments.best[0].hole.map(c => PK.Cards.pretty(c)).join(' ')}, you ${PAST[r.moments.best[0].action] || r.moments.best[0].action}, exactly the coach\'s play. ${plain(r.moments.best[0].note)}` : ''}` : 'None of your decisions were graded good or great this time. That\'s normal at the start; the next part shows what to change.']);
    const w0 = r.moments.worst[0];
    out.push(['What cost you', w0 ? `Your costliest decision came ${where(w0.street)}: you ${PAST[w0.action] || w0.action}${w0.amount && (w0.action === 'bet' || w0.action === 'raise') ? ' ' + w0.amount : ''} where the coach would ${String(w0.better || '').replace(/^./, c => c.toLowerCase())}. Made every time, that play loses about ${w0.evLoss.toFixed(1)} big blinds on average${w0.estimate ? ' (a rough estimate, because before the flop the coach can\'t measure it exactly)' : ''}, even though it sometimes wins. ${weak && weak.acc < 0.75 ? `Most of the chips you lost went in one kind of situation: ${weak.label.toLowerCase()}.` : ''}` : 'No costly mistakes this session.']);
    const vs = Object.entries(r.vsArch).filter(([, v]) => v.hands || v.decisions).map(([a, v]) => {
      const A = ARCH[a]; const fold = v.faced ? v.folded / v.faced : null;
      const many = r.opponents.filter(o => o.arch === a); const who = many.length > 1 ? `the ${many.length} ${A.label.toLowerCase()} players (${many.map(o => o.name.split(' ')[0]).join(' and ')})` : many.length ? `${many[0].name.split(' ')[0]} (the ${A.label.toLowerCase()})` : `the ${A.label.toLowerCase()}`;
      return `Against ${who} you were ${v.netBB >= 0 ? 'up' : 'down'} ${Math.abs(v.netBB).toFixed(1)} big blinds${v.acc != null ? ` with a decision score of ${pct(v.acc)}` : ''}${fold != null && v.faced >= 2 ? `, folding ${pct(fold)} of the time they bet` : ''}.`;
    });
    out.push(['Against each type of player', vs.length ? vs.join(' ') : 'Too few shared pots to say anything yet.']);
    const tip = weak && SKILL_TIP[weak.k];
    out.push(['One thing to practise next', tip ? tip.tip : 'Keep the coach on, and guess its play before you peek.']);
    return out;
  }
  function reflectionText(r) {
    const lines = [];
    lines.push(`Session: ${r.hands} hands, ${r.mode} game, ${r.n} players. Result ${r.netBB >= 0 ? '+' : ''}${r.netBB.toFixed(1)} big blinds.`);
    lines.push(`Decision score ${pct(r.accuracy)} (weighted: great 100, good 85, inaccuracy 50, mistake 15, blunder 0) over ${r.decisions} decisions. Grades: ${GRADES.map(g => `${g} ${r.grades[g]}`).join(', ')}.`);
    if (r.rates) lines.push(`The player's own stats: plays ${pct(r.rates.vpip)} of hands, raises ${pct(r.rates.pfr)} preflop, aggression ${r.rates.af ? r.rates.af.toFixed(1) : 'n/a'}, went to showdown ${pct(r.rates.wtsd)} after seeing a flop. Style read: ${r.style.label}.`);
    lines.push('By skill: ' + Object.entries(r.skills).map(([k, v]) => `${(PK.Coach.SKILLS[k] || {}).label || k}: ${v.n} decisions, ${pct(v.acc)} accuracy, ${v.ev.toFixed(1)} big blinds lost`).join('; ') + '.');
    lines.push('Opponents (true types): ' + r.opponents.map(o => `${o.name} was a ${ARCH[o.arch].label} (${ARCH[o.arch].style})${r.hideTypes ? `; the player's read: ${o.read ? ARCH[o.read].label + ' — ' + o.score : 'none'}` : ''}`).join('; ') + '.');
    lines.push('Versus each type: ' + Object.entries(r.vsArch).map(([a, v]) => `${ARCH[a].label}: ${v.hands} shared hands, ${v.netBB.toFixed(1)} big blinds, ${v.decisions} decisions at ${pct(v.acc)}, folded ${v.folded} of ${v.faced} times facing their bets`).join('; ') + '.');
    if (r.moments.worst.length) lines.push('Biggest mistakes: ' + r.moments.worst.map(d => `${d.street}${seatNamed(d.pos) ? ` (seat: ${PK.Pos.name(d.pos)})` : ''}, holding ${d.hole.map(c => PK.Cards.pretty(c)).join(' ')}${d.board.length ? ' on ' + d.board.map(c => PK.Cards.pretty(c)).join(' ') : ''}: they ${d.action}, coach preferred "${d.better}" (${d.grade}, ${d.evLoss.toFixed(1)} big blinds lost on average). Coach note: ${String(d.note).replace(/\[\[[^|\]]+\|?([^\]]*)\]\]/g, '$1').replace(/<[^>]+>/g, '')}`).join(' | '));
    if (r.moments.best.length) lines.push('Best plays: ' + r.moments.best.map(d => `${d.street}: ${d.action} with ${d.hole.map(c => PK.Cards.pretty(c)).join(' ')}`).join('; ') + '.');
    if (r.v2) {
      const ct = cs => (cs || []).map(c => PK.Cards.pretty(c)).join(' ');
      const c = r.chips;
      if (c) lines.push(`Where the chips went: ${c.total} big blinds over ${c.hands} hands. Biggest pots: ${c.stories.length ? c.stories.map(s => `hand #${s.id}, ${ct(s.hole)}${s.board.length ? ' on ' + ct(s.board) : ''}: ${s.net >= 0 ? 'won' : 'lost'} ${bbN(s.net)} big blinds${s.opp ? ` against ${s.opp.name}${s.opp.hand ? ` (showed ${s.opp.hand})` : ''}` : ''}; mistakes in that hand cost ${s.cost} big blinds${s.lastEq != null ? `; win chance when the last chips went in ${pct(s.lastEq)}` : ''}${s.worst ? `; costliest decision: ${s.worst.street}, ${s.worst.action} where the coach would ${s.worst.better}` : ''}`).join(' | ') : 'none over 10 big blinds'}. All other hands: ${c.rest} big blinds, of which ${c.blinds} was blinds in hands the player folded. Estimated cost of all mistakes: ${c.mistakes} big blinds.`);
      if (r.played) lines.push(`Before the flop: played ${r.played.vpip} of ${r.played.hands} hands, raised ${r.played.pfr}, just called the big blind when first in ${r.played.limps} times. After the flop: ${r.played.postBets} bets or raises, ${r.played.postCalls} calls.`);
      const sp = Object.entries(r.seatPlay || {}).filter(([, x]) => x.opp >= 3);
      if (sp.length) lines.push('Chances to raise first, by seat: ' + sp.map(([pos, x]) => `${PK.Pos.name(pos)}: raised ${x.raise} of ${x.opp} (coach raises about ${Math.round(PK.Reads.rfiPct(pos, r.n) * 100)}%)`).join('; ') + '.');
      if ((r.habits || []).length) lines.push('Costly habits: ' + r.habits.map(h => `${HABITS[h.key].label}: ${h.n} times, about ${h.cost} big blinds (for example ${h.ex.map(d => `hand #${d.handId}, ${ct(d.hole)} ${d.street}: ${d.action}, coach would ${d.better}`).join('; ')})`).join(' | ') + '.');
      const since = sinceHTML(r); if (since) lines.push('Compared with the last session: ' + plain(since.replace(/<\/li>/g, ' ')).replace(/\s+/g, ' ').trim());
      if (r.focus) { const fs = focusStreak(r); lines.push(`Suggested focus: ${HABITS[r.focus.key].label} (${r.focus.n} times this session${fs.streak ? `; also the focus of the previous ${fs.streak} session${fs.streak === 1 ? '' : 's'}` : ''}).`); }
    }
    lines.push(`Coach was ${r.coachOn ? 'on' : 'off'}. Words learned this session: ${r.words.length}. Quick checks: ${r.checks.r} right, ${r.checks.w} wrong.`);
    lines.push(`Writing guide: the learner has been taught up to stage ${stg()} of 5 (1 = the basics, 2 = seats and starting hands, 3 = odds and outs, 4 = expected value, ranges and board texture, 5 = player types and reads). Explain anything from a later stage in plain everyday words instead of naming it. Name seats in full ("the hijack", never "HJ"${stg() < 2 ? '; at this stage name only the button and the blinds, and describe other seats by how many players act after them' : ''}). Write "big blinds", never "bb". Give a reason for every piece of advice and say what every number means.`);
    return lines.join('\n');
  }
  function reflectionHTML(text) {
    const heads = ['Where your chips went', 'Since last session', 'How you played', 'The player you were today', 'Habits that cost you', 'What went well', 'What cost you', 'Against each opponent', 'One thing to practise next'];
    return esc(text).split(/\n+/).map(l => heads.some(h => l.trim().replace(/[#*:]/g, '').trim() === h) ? `<h4>${l.replace(/[#*:]/g, '').trim()}</h4>` : `<p>${l}</p>`).join('');
  }

  // ---------- render ----------
  function moment(d, good) {
    const verb = { fold: 'folded', check: 'checked', call: 'called', bet: `bet ${d.amount}`, raise: `raised to ${d.amount}`, allin: 'went all in' }[d.action] || d.action;
    const opening = d.street === 'preflop' && (d.spot === 'open' || d.spot === 'vs-limp');
    return `<div class="moment"><div><div class="cardrow" style="margin:0">${d.hole.map(c => U.cardHTML(c, 'sm')).join('')}${d.board.length ? '<span class="plus">·</span>' + d.board.map(c => U.cardHTML(c, 'sm')).join('') : ''}</div></div>
      <div><div class="row" style="gap:8px;margin-bottom:4px"><span class="grade ${d.grade}">${d.grade}</span><b>${esc(STREET[d.street] || d.street)}</b>${seatNamed(d.pos) ? `<span class="muted" style="font-size:13px">${md(PK.Pos.at(d.pos))}</span>` : ''}<span class="faint num" style="font-size:12.5px">pot ${d.pot} chips${d.toCall && !opening ? ` · ${d.toCall} to call` : ''}</span></div>
        <div style="font-size:14px">You ${esc(verb)}.${good ? '' : ` Coach: <b>${esc(d.better)}</b>${d.evLoss ? ` <span class="faint" title="${esc(COST_HELP)}">(costs about ${d.evLoss.toFixed(1)} big blinds each time${d.estimate ? ', rough estimate' : ''})</span>` : ''}`}</div>
        <div class="muted" style="font-size:13.5px;margin-top:4px">${md(d.note)}</div>
        ${d.why && d.why.length ? `<details class="whybox"><summary>The coach's reasoning</summary><ul>${d.why.map(h => `<li>${md(h)}</li>`).join('')}</ul></details>` : ''}</div></div>`;
  }
  // one stat bar: plain label (linked to the glossary once its stage is taught), your number, and a sentence saying what winners do
  function band(label, v, ideal, fmtv, term, note, max = 1) {
    if (v == null) return '';
    const x = Math.min(1, v / max) * 100;
    return `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between;font-size:13.5px"><span>${term ? md(T(term, label)) : label}</span><b class="num">${fmtv(v)}</b></div>
      <div class="band"><div class="ok" style="left:${ideal[0] / max * 100}%;width:${(ideal[1] - ideal[0]) / max * 100}%"></div><div class="me" style="left:${x}%"></div></div>
      <div class="faint" style="font-size:11.5px">${note(fmtv(ideal[0]), fmtv(ideal[1]))}</div></div>`;
  }
  // the four style bars, worded so they make sense from stage 1 (the shaded part of each bar is where winning players sit)
  const bands = rt => '<div class="faint" style="font-size:12px;margin-bottom:10px">The shaded part of each bar is where winning players sit. The marker is you.</div>'
    + band('Hands you play', rt.vpip, IDEAL.vpip, v => pct(v), 'vpip', (a, b) => `Winners at six-player tables play ${a}–${b}: about 1 hand in 4.`)
    + band('Hands you raise before the flop', rt.pfr, IDEAL.pfr, v => pct(v), 'pfr', (a, b) => `Winners raise ${a}–${b}: most of the hands they play.`)
    + band('Bets and raises per call, after the flop', rt.af || 0, IDEAL.af, v => v.toFixed(1), 'aggression-factor', (a, b) => `Winners bet or raise ${a}–${b} times for every call. Lower means you mostly call, and a call never makes anyone fold.`, 6)
    + band('Flops you saw that went all the way to showing cards', rt.wtsd || 0, IDEAL.wtsd, v => pct(v), 'showdown', (a, b) => `Winners stay in until the cards are shown in ${a}–${b} of the flops they see. Much more means calling to the end with hands that lose.`)
    + moreBands(rt, rt.n || {}, band, T);
  // extra bars, each shown only once it has been measured enough times to mean something
  function moreBands(rt, n, band, T) {
    const sm = (k, min) => rt[k] != null && (n[k] || 0) >= min;
    const of = k => ` <span class="faint">(from ${n[k]} chances)</span>`;
    return (sm('f2b', 6) ? band('Times you folded when someone bet into you after the flop', rt.f2b, IDEAL.f2b, v => pct(v), null, (a, b) => `Winners fold ${a}–${b}.${of('f2b')} Fold more and players win pots by betting at you with nothing; fold less and you pay off their good hands.`) : '')
      + (sm('threeBet', 5) ? band('Times you re-raised when someone raised before you', rt.threeBet, IDEAL.threeBet, v => pct(v), 'three-bet', (a, b) => `Winners re-raise ${a}–${b} of the time.${of('threeBet')} Less, and raisers get to play cheap pots against you; more, and you re-raise weak hands.`) : '')
      + (sm('cbet', 4) ? band('Times you bet the flop after raising before it', rt.cbet, IDEAL.cbet, v => pct(v), 'c-bet', (a, b) => `Winners bet again ${a}–${b} of the time.${of('cbet')} They expect you to have a strong hand, so a bet often makes them fold.`) : '')
      + (sm('steal', 6) ? band('Hands you raised from the cutoff, button and small blind', rt.steal, IDEAL.steal, v => pct(v), 'steal', (a, b) => `Winners raise ${a}–${b} of hands from these seats.${of('steal')} Few players are left to act after you, so more hands are worth playing.`) : '')
      + ((n.hands || 0) >= 10 && rt.limp != null ? band('Hands where you just called the big blind instead of raising', rt.limp, IDEAL.limp, v => pct(v), 'limp', (a, b) => `Winners do this in ${a}–${b} of hands. A raise can win the chips in the pot at once; a call can't make anyone fold.`) : '')
      + (sm('wsd', 4) ? band('Times you won when the cards were shown', rt.wsd, IDEAL.wsd, v => pct(v), null, (a, b) => `Winners win ${a}–${b} of their showdowns.${of('wsd')} Much less means you call to the end with hands that usually lose.`) : '');
  }

  function render(view, id) {
    const r = find(id);
    if (!r) { view.innerHTML = `<div class="page"><div class="empty">${U.mascot('', 'hmm').replace('<svg class=""', '<svg')}<h2>No sessions yet</h2><p>Play a few hands, then press End session at the table to get your review.</p><button class="btn primary" data-go="play">Go to the table</button></div></div>`; $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go)); return; }
    const dur = Math.max(1, Math.round((r.end - r.start) / 60000));
    const netBB = r.netBB;
    const verdict = r.decisions < 3 ? 'A short session' : r.accuracy >= 0.8 ? (netBB >= 0 ? 'Good decisions, and you won chips' : 'Good decisions, unlucky result') : r.accuracy >= 0.65 ? (netBB >= 0 ? 'Mostly good decisions, and you won chips' : 'Decent decisions, a few costly habits') : (netBB >= 0 ? 'You won, but several decisions were costly' : 'Several decisions cost you chips');
    const date = new Date(r.start).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const gTot = Math.max(1, r.decisions);
    const sk = Object.entries(r.skills).sort((a, b) => b[1].n - a[1].n);
    const weakSkill = Object.entries(r.skills).filter(([, v]) => v.n >= 2).sort((a, b) => b[1].ev - a[1].ev)[0];
    const tip = weakSkill && SKILL_TIP[weakSkill[0]];
    // suggest lessons from the learner's current or next stage only; anything further ahead would lean on ideas not taught yet
    const focusH = r.focus && HABITS[r.focus.key];
    const focusDrill = focusH && focusH.drill ? (PK.Drills || []).find(d => d.id === focusH.drill && (!PK.DrillsInfo || PK.DrillsInfo.open(d))) : null;
    const lessons = (focusH ? lessonsFor(r.focus.key) : tip ? tip.lessons : ['how-a-hand-works', 'hand-rankings']).filter(id => lessonStage(id) <= stg() + 1)
      .map(id => (PK.LESSONS || []).find(l => l.id === id)).filter(Boolean);
    const refl = r.reflection ? reflectionHTML(r.reflection) : r.v2 ? '<p class="faint">Everything above, written out as one text.</p>' + offlineReflection(r).map(([h, p]) => `<h4>${h}</h4>${p}`).join('') : offlineReflection(r).map(([h, p]) => `<h4>${h}</h4>${p}`).join('');
    const llm = PK.LLM.mode();
    const nextHTML = `${!r.v2 && focusH ? `<div class="panel"><h3>Focus</h3><p style="margin:0 0 6px;font-size:14px;font-weight:600">${esc(focusH.label)}</p><p class="muted" style="margin:0;font-size:14px">${esc(focusH.rule)}</p>${focusDrill ? `<button class="btn sm" style="margin-top:12px" data-go="drills/${focusDrill.id}">Drill: ${esc(focusDrill.title)}</button>` : ''}</div>`
          : !r.v2 && tip ? `<div class="panel"><h3>Focus</h3><p class="muted" style="margin:0;font-size:14px">${esc(tip.tip)}</p></div>` : ''}
        ${lessons.map(l => `<button class="lcard" data-lesson="${l.id}"><span class="faint" style="font-size:12px;font-weight:650">LESSON · ${l.minutes} MIN</span><span class="t">${esc(l.title)}</span><span class="muted" style="font-size:13.5px">${esc(l.summary)}</span></button>`).join('')}
        <div class="panel"><h3>Play again</h3><p class="muted" style="font-size:14px;margin:0 0 12px">Your table settings are saved. Change them, or just deal.</p><button class="btn primary" data-go="play">Set up the next session</button></div>`;

    view.innerHTML = `<div class="page">
      <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:nowrap">
        <div style="flex:1"><div class="faint" style="font-size:13px;font-weight:600">${esc(date)} · ${r.hands} hand${r.hands === 1 ? "" : "s"} · ${dur} min · ${r.mode === 'tournament' ? `tournament${r.place ? ` · finished ${r.place === 1 ? '1st' : r.place + (r.place === 2 ? 'nd' : r.place === 3 ? 'rd' : 'th')}` : ''}` : 'cash game'}</div>
          <h1>${esc(verdict)}.</h1>
          <p class="lede">Luck decides single hands. Your decisions decide who wins over hundreds of hands, so the coach grades decisions.</p></div>
        ${U.mascot('', r.accuracy >= 0.65 ? 'happy' : 'hmm').replace('<svg class=""', '<svg style="width:70px;height:70px;flex:none"')}
      </div>
      ${r.v2 ? `<div class="panel">${visualHTML(r)}</div>` : ''}
      ${r.v2 ? `<h2>What to do next</h2><div class="grid3">${nextHTML}</div><details class="vr-detail"><summary>More detail: charts, every graded moment, your style, the players</summary>` : ''}
      <div class="stats4">
        <div class="stat"><div class="v num" style="color:${netBB >= 0 ? 'var(--great)' : 'var(--blunder)'}">${netBB >= 0 ? '+' + netBB.toFixed(1) : Math.abs(netBB).toFixed(1)}</div><div class="l">${md(T('bb-unit', 'big blinds'))} ${netBB >= 0 ? 'won' : 'lost'}</div></div>
        <div class="stat" title="${esc(SCORE_HELP)}"><div class="v num">${pct(r.accuracy)}</div><div class="l">decision score <span class="qmark">?</span></div></div>
        <div class="stat"><div class="v num">${r.decisions}</div><div class="l">decisions graded</div></div>
        <div class="stat"><div class="v num">${r.words.length}</div><div class="l">new words</div></div>
        <div class="stat"><div class="v num">${r.checks.r + r.checks.w ? `${r.checks.r}/${r.checks.r + r.checks.w}` : '—'}</div><div class="l">quick checks right</div></div>
      </div>
      <div class="grid2" style="margin-top:16px">
        <div class="panel"><h3>Your chips, hand by hand</h3><div class="chart">${r.stack.length > 1 ? U.lineChart([{ values: r.stack, color: 'var(--accent)' }], { area: true, h: 190, label: 'Stack over the session' }) : '<div class="faint">Not enough hands for a chart.</div>'}</div></div>
        <div class="panel"><h3>Decision quality</h3>
          <div style="display:flex;height:14px;border-radius:99px;overflow:hidden;margin:10px 0 14px;background:var(--line)">${GRADES.map(g => r.grades[g] ? `<div style="width:${r.grades[g] / gTot * 100}%;background:var(--${g})" title="${g}: ${r.grades[g]}"></div>` : '').join('')}</div>
          ${GRADES.map(g => `<div class="row" style="justify-content:space-between;font-size:14px;padding:3px 0"><span class="row" style="gap:8px"><span class="dot" style="background:var(--${g})"></span><span style="text-transform:capitalize">${g}</span></span><b class="num">${r.grades[g]}</b></div>`).join('')}
          <div class="faint" style="font-size:12px;margin-top:8px">${esc(SCORE_HELP)}</div>
          ${r.coachOn ? `<div class="faint" style="font-size:12.5px;margin-top:6px">${r.autoShown ? `The coach's suggestion showed on its own for ${r.autoShown} decision${r.autoShown === 1 ? '' : 's'}${r.peeked ? `, and you peeked on ${r.peeked} more` : ''}.` : `You peeked at the coach's suggestion on ${r.peeked || 0} of ${r.decisions} decisions.`}</div>` : '<div class="faint" style="font-size:12.5px;margin-top:6px">The coach was off, so every decision was yours alone.</div>'}</div>
      </div>

      ${r.moments.worst.length ? `<h2>Moments that cost you</h2><p class="faint" style="font-size:13px;margin:-4px 0 12px">${esc(COST_HELP)} Before the flop it's a rough estimate.${stg() >= 4 ? ` ${md('In other words, it\'s the [[ev|expected value]] the play gave up.')}` : ''}</p><div style="display:grid;gap:10px">${r.moments.worst.map(d => moment(d, false)).join('')}</div>` : ''}
      ${r.moments.best.length ? `<h2>Your best plays</h2><div style="display:grid;gap:10px">${r.moments.best.map(d => moment(d, true)).join('')}</div>` : ''}

      <h2>The player you were today</h2>
      <div class="hero-style panel">
        <div><div class="faint" style="font-size:13px;font-weight:600">Your style this session</div><div class="bigstat" style="margin:4px 0 8px">${r.rates && r.rates.hands >= 8 ? (stg() >= 5 ? md(`[[${r.style.term}|${esc(r.style.label)}]]`) : esc(styleName(r.style))) : 'Still reading you'}</div>
          <p class="muted" style="margin:0">${esc(r.rates && r.rates.hands >= 8 ? r.style.desc : 'Play at least 8 hands in a session and the coach will describe your style.')}</p></div>
        <div>${r.rates ? bands(r.rates) : ''}</div>
      </div>
      ${r.tableRead && r.tableRead.length ? `<div class="panel" style="margin-top:12px"><h3>How the other players read you</h3><ul style="margin:6px 0 0;padding-left:18px;font-size:14px">${r.tableRead.map(t => `<li style="margin:4px 0">${esc(t)}</li>`).join('')}</ul></div>` : ''}

      <h2>Who you were playing</h2>
      ${r.hideTypes ? `<p class="lede" style="margin-bottom:14px">Their styles were hidden. This is who they were${r.readScore.right + r.readScore.close + r.readScore.wrong ? `. You read ${r.readScore.right} exactly right${r.readScore.close ? ` and ${r.readScore.close} close` : ''}, out of ${r.readScore.right + r.readScore.close + r.readScore.wrong} read${r.readScore.right + r.readScore.close + r.readScore.wrong === 1 ? '' : 's'} (+${r.readScore.right * 15 + r.readScore.close * 6} XP)` : '. Next time, tap the tag under a player\'s name during the game to guess their style'}.</p>` : ''}
      <div class="grid2">${r.opponents.map((o, i) => {
        const A = ARCH[o.arch], va = r.vsArch[o.arch] || {}, solo = r.opponents.filter(x => x.arch === o.arch).length === 1, v = o.vs ? Object.assign({}, o.vs, { acc: solo ? va.acc : null }) : solo ? va : {};
        const mark = o.score === 'right' ? `<span style="color:var(--great);font-weight:700">${icon('check').replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Spot on</span>` : o.score === 'close' ? '<span style="color:var(--inaccuracy);font-weight:700">≈ Close</span>' : o.score === 'wrong' ? '<span style="color:var(--blunder);font-weight:700">✗ Missed</span>' : '';
        return `<div class="reveal-card" style="animation-delay:${i * 120}ms"><div class="ava">${U.avatar(o.name)}</div><div>
          <div class="row" style="justify-content:space-between"><b>${esc(o.name)}</b><span class="tag" style="background:${A.color};color:#fff;font-size:11px;font-weight:700;padding:2px 9px;border-radius:99px">${A.label}</span></div>
          <div class="faint" style="font-size:12.5px">${stg() >= 5 ? `${md(`[[${A.term}|${esc(A.style)}]]`)} · ` : ''}${esc(A.short)}</div>
          ${r.hideTypes ? `<div style="font-size:13px;margin-top:6px">Your read: <b>${o.read ? ARCH[o.read].label : 'none'}</b> ${mark}</div>` : ''}
          ${o.rates ? `<div style="font-size:12.5px;margin-top:4px" class="muted">Played ${pct(o.rates.vpip)} of hands and raised ${pct(o.rates.pfr)} before the flop (over ${o.rates.hands} hands)</div>` : ''}
          ${v.hands ? `<div style="font-size:12.5px;margin-top:2px" class="muted">Pots you shared: ${v.hands} · you ${v.netBB >= 0 ? 'won' : 'lost'} ${Math.abs(v.netBB).toFixed(1)} big blinds${v.acc != null ? ` · decision score ${pct(v.acc)}` : ''}</div>` : ''}
          <div style="font-size:12.5px;margin-top:6px"><b>To beat them:</b> ${md(A.beat[0])}.</div></div></div>`;
      }).join('')}</div>

      ${sk.length ? `<h2>By situation</h2><div class="panel"><div class="faint" style="font-size:12.5px;margin-bottom:8px">Your decision score in each kind of situation. The small number is how many decisions it's based on.</div>${sk.map(([k, v]) => `<div class="skillrow"><span>${esc((PK.Coach.SKILLS[k] || {}).label || k)} <span class="faint">· ${v.n}</span></span><div class="hbar"><i style="width:${Math.round((v.acc || 0) * 100)}%;background:${v.acc >= 0.8 ? 'var(--great)' : v.acc >= 0.6 ? 'var(--inaccuracy)' : 'var(--blunder)'}"></i></div><b class="num" style="text-align:right">${pct(v.acc)}</b></div>`).join('')}</div>` : ''}

      <h2>Coach's reflection</h2>
      <div class="panel reflection"><div id="refl">${refl}</div>
        ${llm ? `<div class="row" style="margin-top:14px"><button class="btn sm" id="deep">${icon('sparkle').replace('<svg', '<svg width="15" height="15"')} ${r.reflection ? 'Rewrite with AI' : 'Get a personal write-up from the AI coach'}</button><span class="faint" style="font-size:12.5px" id="deepNote"></span></div>` : '<div class="faint" style="font-size:12.5px;margin-top:10px">For a personal write-up from the AI coach, add an API key in Settings.</div>'}</div>

      ${r.v2 ? '</details>' : `<h2>What to do next</h2><div class="grid3">${nextHTML}</div>`}
    </div>`;
    $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go));
    $$('[data-lesson]', view).forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
    view.addEventListener('click', e => {
      const b = e.target.closest('[data-replay]'); if (!b) return;
      const h = (P.data.hands || []).find(x => String(x.at) === b.dataset.replay);
      if (h && PK.History) PK.History.replay(h); else U.toast('That hand is no longer stored: only your last 150 hands are kept.');
    });
    const deep = $('#deep', view);
    if (deep) deep.onclick = async () => {
      deep.disabled = true; $('#deepNote', view).textContent = 'Writing…';
      const box = $('#refl', view);
      try {
        const text = await PK.LLM.reflect(reflectionText(r), t => { box.innerHTML = reflectionHTML(t); });
        r.reflection = text; box.innerHTML = reflectionHTML(text); P.save(true);
        $('#deepNote', view).textContent = 'Saved with this session.';
      } catch (e) { $('#deepNote', view).textContent = e.message; deep.disabled = false; }
    };
  }

  U.route('review', render);
  PK.Review = { build, store, find, render, SKILL_TIP, SCORE_HELP, moreBands, IDEAL, HABITS, habitKey };
})();
