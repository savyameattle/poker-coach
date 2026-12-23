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
    return {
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

  // ---------- offline reflection ----------
  function offlineReflection(r) {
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
    const why0 = w0 && w0.why && w0.why.length ? plain(w0.why[w0.why.length - 1]) : '';
    out.push(['What cost you', w0 ? `Your costliest decision came ${where(w0.street)}: you ${PAST[w0.action] || w0.action}${w0.amount && (w0.action === 'bet' || w0.action === 'raise') ? ' ' + w0.amount : ''} where the coach would ${String(w0.better || '').replace(/^./, c => c.toLowerCase())}. Made every time, that play loses about ${w0.evLoss.toFixed(1)} big blinds on average${w0.estimate ? ' (a rough estimate, because before the flop the coach can\'t measure it exactly)' : ''}, even though it sometimes wins. ${why0 ? 'Why: ' + why0 + ' ' : ''}${weak && weak.acc < 0.75 ? `Most of the chips you lost went in one kind of situation: ${weak.label.toLowerCase()}.` : ''}` : 'No costly mistakes this session.']);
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
    lines.push(`Coach was ${r.coachOn ? 'on' : 'off'}. Words learned this session: ${r.words.length}. Quick checks: ${r.checks.r} right, ${r.checks.w} wrong.`);
    lines.push(`Writing guide: the learner has been taught up to stage ${stg()} of 5 (1 = the basics, 2 = seats and starting hands, 3 = odds and outs, 4 = expected value, ranges and board texture, 5 = player types and reads). Explain anything from a later stage in plain everyday words instead of naming it. Name seats in full ("the hijack", never "HJ"${stg() < 2 ? '; at this stage name only the button and the blinds, and describe other seats by how many players act after them' : ''}). Write "big blinds", never "bb". Give a reason for every piece of advice and say what every number means.`);
    return lines.join('\n');
  }
  function reflectionHTML(text) {
    const heads = ['The player you were today', 'What went well', 'What cost you', 'Against each opponent', 'One thing to practise next'];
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
    const lessons = (tip ? tip.lessons : ['how-a-hand-works', 'hand-rankings']).filter(id => lessonStage(id) <= stg() + 1)
      .map(id => (PK.LESSONS || []).find(l => l.id === id)).filter(Boolean);
    const refl = r.reflection ? reflectionHTML(r.reflection) : offlineReflection(r).map(([h, p]) => `<h4>${h}</h4><p>${esc(p)}</p>`).join('');
    const llm = PK.LLM.mode();

    view.innerHTML = `<div class="page">
      <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:nowrap">
        <div style="flex:1"><div class="faint" style="font-size:13px;font-weight:600">${esc(date)} · ${r.hands} hands · ${dur} min · ${r.mode === 'tournament' ? `tournament${r.place ? ` · finished ${r.place === 1 ? '1st' : r.place + (r.place === 2 ? 'nd' : r.place === 3 ? 'rd' : 'th')}` : ''}` : 'cash game'}</div>
          <h1>${esc(verdict)}.</h1>
          <p class="lede">Luck decides single hands. Your decisions decide who wins over hundreds of hands, so the coach grades decisions.</p></div>
        ${U.mascot('', r.accuracy >= 0.65 ? 'happy' : 'hmm').replace('<svg class=""', '<svg style="width:70px;height:70px;flex:none"')}
      </div>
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

      <h2>What to do next</h2>
      <div class="grid3">
        ${tip ? `<div class="panel"><h3>Focus</h3><p class="muted" style="margin:0;font-size:14px">${esc(tip.tip)}</p></div>` : ''}
        ${lessons.map(l => `<button class="lcard" data-lesson="${l.id}"><span class="faint" style="font-size:12px;font-weight:650">LESSON · ${l.minutes} MIN</span><span class="t">${esc(l.title)}</span><span class="muted" style="font-size:13.5px">${esc(l.summary)}</span></button>`).join('')}
        <div class="panel"><h3>Play again</h3><p class="muted" style="font-size:14px;margin:0 0 12px">Your last table settings are kept; change them or just deal.</p><button class="btn primary" data-go="play">Set up the next session</button></div>
      </div>
    </div>`;
    $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go));
    $$('[data-lesson]', view).forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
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
  PK.Review = { build, store, find, render, SKILL_TIP, SCORE_HELP, moreBands, IDEAL };
})();
