/* Your progress, saved locally in this browser (localStorage): XP, levels, streaks, words, decisions, player profile. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const KEY = 'pokercoach.progress.v1';
  const CU = PK.Curriculum;
  const DAY = 86400000;
  const listeners = [];

  function today(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function blankGrades() { return { n: 0, great: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, ev: 0 }; }
  function fresh() {
    return {
      v: 1, created: Date.now(), xp: 0, streak: { count: 0, best: 0, last: null }, daily: null,
      terms: {}, lessons: {}, checks: {}, drills: {}, skills: {}, streets: {}, spots: {}, posGroups: {}, handBuckets: {},
      vsArch: {}, life: PK.Stats.blank(), recent: [], hands: [], sessions: [], ach: {},
      stageHands: {}, counters: { hands: 0, potsWon: 0, showdownsWon: 0, drillsRight: 0, reviews: 0, lessonsDone: 0, great: 0, checksRight: 0 },
      seenTips: {}
    };
  }
  let D = fresh();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        D = Object.assign(fresh(), saved);
        if (!saved.stageHands) D.stageHands = { [CU.stageFor(level())]: D.counters.hands }; // older saves: credit past hands to the current stage
      }
    } catch (e) { /* private mode etc. */ }
    ensureDaily();
    return D;
  }
  let saveTimer = null;
  function save(now) {
    const doit = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { trim(true); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e2) { } } };
    clearTimeout(saveTimer);
    if (now) doit(); else saveTimer = setTimeout(doit, 400);
  }
  function trim(hard) {
    D.hands = D.hands.slice(hard ? -60 : -150);
    D.recent = D.recent.slice(hard ? -120 : -300);
    D.sessions = D.sessions.slice(hard ? -30 : -60);
  }
  function on(fn) { listeners.push(fn); }
  function emit(type, data) { for (const f of listeners) try { f(type, data); } catch (e) { console.error(e); } }

  // ---------- XP / levels ----------
  function level() { return CU.levelFor(D.xp); }
  function stage() {
    const s = PK.Settings ? PK.Settings.get('coachDepth') : 'auto';
    if (s === 'full') return 5;
    if (s === 'simple') return 1;
    return CU.learnedStage(level(), id => !!(D.lessons[id] && D.lessons[id].done));
  }
  const lessonRead = id => !!(D.lessons[id] && D.lessons[id].done);
  function learned() { return CU.learnedStage(level(), lessonRead); }
  function addXP(n, reason) {
    if (!n) return;
    const before = level(), stBefore = CU.stageFor(before), lBefore = learned();
    D.xp += n;
    const after = level();
    emit('xp', { n, reason, xp: D.xp });
    if (after > before) {
      emit('level', { level: after, rank: CU.RANKS[after - 1] });
      const stAfter = CU.stageFor(after);
      if (stAfter > stBefore) emit(learned() > lBefore ? 'stage-on' : 'stage', CU.STAGES[stAfter - 1]);
      const theme = CU.THEMES.find(t => t.level === after);
      if (theme) emit('theme', theme);
      if (after >= 5) unlock('level-5');
      if (after >= 10) unlock('level-10');
    }
    touchStreak();
    save();
  }

  function touchStreak() {
    const t = today();
    if (D.streak.last === t) return;
    const y = today(new Date(Date.now() - DAY));
    D.streak.count = D.streak.last === y ? D.streak.count + 1 : 1;
    D.streak.last = t;
    D.streak.best = Math.max(D.streak.best, D.streak.count);
    emit('streak', D.streak);
    if (D.streak.count >= 3) unlock('streak-3');
    if (D.streak.count >= 7) unlock('streak-7');
  }
  function streakAlive() { return D.streak.last === today() || D.streak.last === today(new Date(Date.now() - DAY)); }

  function ensureDaily() {
    const t = today();
    if (D.daily && D.daily.day === t) return D.daily;
    const pool = CU.GOAL_POOL.slice().sort(() => Math.random() - 0.5);
    const picks = [pool.find(g => g.id === 'hands')].concat(pool.filter(g => g.id !== 'hands').slice(0, 2));
    D.daily = { day: t, goals: picks.map(g => { const n = g.n[Math.floor(Math.random() * g.n.length)]; return { id: g.id, n, label: g.label(n), have: 0, done: false }; }) };
    save();
    return D.daily;
  }
  function bumpGoal(id, k = 1) {
    ensureDaily();
    for (const g of D.daily.goals) {
      if (g.id !== id || g.done) continue;
      g.have = Math.min(g.n, g.have + k);
      if (g.have >= g.n) { g.done = true; emit('goal', g); addXP(CU.XP.goal, 'Daily goal'); }
    }
    emit('goals', D.daily);
  }

  function unlock(id) {
    if (D.ach[id]) return false;
    D.ach[id] = Date.now();
    const a = CU.ACHIEVEMENTS.find(x => x.id === id);
    if (a) emit('achievement', a);
    save();
    return true;
  }

  // ---------- words (spaced repetition) ----------
  const INTERVALS = [0, 10 * 60000, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 40 * DAY];
  function termKnown(id) { return !!D.terms[id]; }
  function introduce(id) {
    if (D.terms[id]) { D.terms[id].seen++; return false; }
    D.terms[id] = { intro: Date.now(), box: 1, due: Date.now() + INTERVALS[1], seen: 1, right: 0, wrong: 0 };
    addXP(CU.XP.newWord, 'New word');
    const n = Object.keys(D.terms).length;
    if (n >= 10) unlock('words-10');
    if (n >= 50) unlock('words-50');
    emit('word', id);
    save();
    return true;
  }
  function dueTerms(limit = 20) {
    const now = Date.now();
    return Object.entries(D.terms).filter(([, t]) => t.due <= now && t.box < 6).sort((a, b) => a[1].due - b[1].due).slice(0, limit).map(([id]) => id);
  }
  function review(id, correct) {
    const t = D.terms[id]; if (!t) return;
    if (correct) { t.right++; t.box = Math.min(6, t.box + 1); t.due = Date.now() + INTERVALS[t.box]; addXP(CU.XP.review, 'Word review'); }
    else { t.wrong++; t.box = 1; t.due = Date.now() + 5 * 60000; }
    D.counters.reviews++;
    bumpGoal('review');
    const mastered = Object.values(D.terms).filter(x => x.box >= 5).length;
    if (mastered >= 25) unlock('words-mastered-25');
    save();
  }
  function wordStats() {
    const all = Object.values(D.terms);
    return { learned: all.length, mastered: all.filter(t => t.box >= 5).length, due: dueTerms(999).length,
      shaky: Object.entries(D.terms).filter(([, t]) => t.wrong > t.right).map(([id]) => id) };
  }

  // ---------- decisions & hands ----------
  const W = { great: 1, good: 0.85, inaccuracy: 0.5, mistake: 0.15, blunder: 0 };
  function bump(map, key, grade, ev) {
    if (!key) return;
    const g = map[key] = map[key] || blankGrades();
    g.n++; g[grade]++; g.ev += ev || 0;
  }
  function accuracy(g) { if (!g || !g.n) return null; return (g.great * W.great + g.good * W.good + g.inaccuracy * W.inaccuracy + g.mistake * W.mistake) / g.n; }

  function recordDecision(dec) {
    // dec: {handId, street, spot, skill, posGroup, inPos, nOpp, bucket, archs, aggressorArch, action, rec, grade, evLoss, eq, required, hole, board, pot, toCall, note}
    bump(D.skills, dec.skill, dec.grade, dec.evLoss);
    if (dec.action === 'fold' && dec.grade === 'great' && dec.toCall > dec.pot * 0.6) unlock('hero-fold');
    bump(D.streets, dec.street, dec.grade, dec.evLoss);
    bump(D.spots, dec.spot, dec.grade, dec.evLoss);
    bump(D.posGroups, dec.inPos ? 'in position' : 'out of position', dec.grade, dec.evLoss);
    bump(D.handBuckets, dec.bucket || (dec.street === 'preflop' ? 'preflop' : 'other'), dec.grade, dec.evLoss);
    const archs = new Set(dec.archs || []);
    for (const a of archs) {
      const v = vs(a);
      v.dec.n++; v.dec[dec.grade]++; v.dec.ev += dec.evLoss || 0;
    }
    if (dec.aggressorArch) {
      const v = vs(dec.aggressorArch);
      v.faced++;
      if (dec.action === 'fold') v.foldedToAggr++; else if (dec.action === 'call') v.calledAggr++; else if (dec.action === 'raise' || dec.action === 'allin') v.raisedAggr++;
    }
    if ((dec.action === 'bet' || dec.action === 'raise') && dec.eq < 0.3) for (const a of archs) vs(a).bluffs++;
    D.recent.push(dec);
    if (dec.grade === 'great') { D.counters.great++; bumpGoal('great'); }
    addXP(CU.XP[dec.grade] || 0, dec.grade === 'great' ? 'Great decision' : dec.grade === 'good' ? 'Good decision' : 'Decision');
    trim(false);
    save();
  }
  function vs(a) {
    return D.vsArch[a] = D.vsArch[a] || { hands: 0, netBB: 0, dec: blankGrades(), faced: 0, foldedToAggr: 0, calledAggr: 0, raisedAggr: 0, bluffs: 0, bluffWins: 0, sessions: 0, sessionsUp: 0 };
  }

  function recordHand(rec, humanSeat, hs, archsAtTable, decisions) {
    const st = hs[humanSeat];
    PK.Stats.addHand(D.life, st, rec.bb);
    D.counters.hands++;
    D.stageHands = D.stageHands || {}; { const s = learned(); D.stageHands[s] = (D.stageHands[s] || 0) + 1; }
    if (D.counters.hands === 1) unlock('first-hand');
    if (D.counters.hands >= 100) unlock('hands-100');
    if (D.counters.hands >= 500) unlock('hands-500');
    const net = rec.result.net[humanSeat] || 0;
    const winners = new Set(rec.result.pots.flatMap(p => p.winners));
    if (winners.has(humanSeat)) {
      D.counters.potsWon++; unlock('first-pot');
      const potBB = rec.result.pots.reduce((t, p) => t + (p.winners.includes(humanSeat) ? p.amount : 0), 0) / rec.bb;
      if (potBB >= 50) unlock('big-pot');
      if (rec.result.showdown) {
        D.counters.showdownsWon++; unlock('showdown-win');
        const mine = rec.result.shown.find(x => x.seat === humanSeat);
        if (mine && /Flush|Full house|Four|Straight flush|Royal/.test(mine.name)) unlock('flush-win');
      } else if (decisions && decisions.some(d => (d.action === 'bet' || d.action === 'raise') && d.eq < 0.35)) {
        unlock('bluff-win');
        for (const a of new Set(archsAtTable)) vs(a).bluffWins++;
      }
      const valueStreets = (decisions || []).filter(d => d.street !== 'preflop' && (d.action === 'bet' || d.action === 'raise') && d.bucket === 'strong').length;
      if (valueStreets >= 3) unlock('value-town');
    }
    for (const a of new Set(archsAtTable)) { const v = vs(a); v.hands++; v.netBB += net / rec.bb; }
    const compact = Object.assign({}, rec, { decisions: (decisions || []).map(d => ({ st: d.street, g: d.grade, a: d.action, r: d.rec, ev: d.evLoss, eq: d.eq, note: d.note })) });
    D.hands.push(compact);
    addXP(CU.XP.hand, 'Hand played');
    bumpGoal('hands');
    trim(false);
    save();
  }

  function recordCheck(type, correct) {
    const c = D.checks[type] = D.checks[type] || { r: 0, w: 0 };
    correct ? c.r++ : c.w++;
    if (correct) { D.counters.checksRight++; bumpGoal('checks'); addXP(CU.XP.check, 'Quick check'); }
    save();
  }
  function weakChecks() { return Object.entries(D.checks).filter(([, c]) => c.w >= c.r && c.w > 0).map(([t]) => t); }
  function recordDrill(type, correct) {
    const c = D.drills[type] = D.drills[type] || { r: 0, w: 0 };
    correct ? c.r++ : c.w++;
    if (correct) { D.counters.drillsRight++; bumpGoal('drill'); addXP(CU.XP.drill, 'Drill'); if (D.counters.drillsRight >= 50) unlock('drills-50'); }
    save();
  }
  function lessonDone(id) {
    if (D.lessons[id] && D.lessons[id].done) return false;
    const lBefore = learned();
    D.lessons[id] = { done: Date.now() };
    D.counters.lessonsDone = Object.values(D.lessons).filter(l => l.done).length;
    const lAfter = learned(); // read before the XP below, so a level-up in the same moment doesn't announce twice
    if (lAfter > lBefore) emit('stage-on', CU.STAGES[lAfter - 1]);
    addXP(CU.XP.lesson, 'Lesson complete');
    bumpGoal('lesson');
    if (D.counters.lessonsDone >= 5) unlock('lesson-5');
    if (PK.LESSONS && D.counters.lessonsDone >= PK.LESSONS.length) unlock('lesson-all');
    save();
    return true;
  }

  function recordSession(s) {
    D.sessions.push(s);
    for (const a in (s.vsArch || {})) { const v = vs(a); v.sessions++; if (s.vsArch[a].netBB > 0) v.sessionsUp++; }
    if (s.hands >= 20 && s.accuracy >= 0.8) unlock('accuracy-80');
    if (s.hands >= 30 && !s.grades.blunder) unlock('no-blunder-30');
    if (s.netBB > 0 && s.archetypes.includes('maniac')) unlock('beat-maniac');
    if (s.netBB > 0 && s.archetypes.includes('shark')) unlock('beat-shark');
    if (s.comeback) unlock('comeback');
    trim(false);
    save(true);
  }

  // ---------- profile & insights ----------
  const IDEAL_FOLD_TO_AGGR = { shark: [0.4, 0.6], rock: [0.5, 0.75], station: [0.5, 0.75], maniac: [0.2, 0.42], lag: [0.3, 0.5], newbie: [0.35, 0.6], trapper: [0.4, 0.6] };
  function profile() {
    const r = PK.Stats.rates(D.life);
    const style = PK.Stats.styleOf(r);
    const skills = Object.entries(D.skills).map(([k, g]) => ({ id: k, label: (PK.Coach.SKILLS[k] || { label: k }).label, n: g.n, acc: accuracy(g), ev: g.ev, g }))
      .sort((a, b) => (b.acc ?? 0) - (a.acc ?? 0));
    const strengths = skills.filter(s => s.n >= 5 && s.acc >= 0.8);
    const weaknesses = skills.filter(s => s.n >= 5 && s.acc < 0.65).sort((a, b) => a.acc - b.acc);
    const tendencies = [];
    // link a glossary word only once its stage has been taught; before that the plain words carry the meaning
    const st = stage(), T = (id, label) => ((CU.TERM_STAGE[id] || 1) <= st ? `[[${id}|${label}]]` : label);
    const P0 = x => Math.round(x * 100);
    const WIN = 'winning players at six-player tables play 18–28% (about 1 hand in 4)';
    if (r.hands >= 20) {
      if (r.vpip > 0.32) tendencies.push({ bad: true, text: `You play ${P0(r.vpip)}% of hands; ${WIN}. Fold more weak hands before the flop: they run into better hands too often to pay off.`, term: 'vpip' });
      else if (r.vpip < 0.15) tendencies.push({ bad: true, text: `You play only ${P0(r.vpip)}% of hands; ${WIN}. Play more from the last seats before the blinds (${st >= 2 ? `the ${T('cutoff', 'cutoff')} (CO) and the ${T('button', 'button')} (BTN)` : `the ${T('button', 'button')} and the seat just before it`}): with fewer players still to act after you, it\'s less likely one of them holds something better.`, term: 'vpip' });
      else tendencies.push({ bad: false, text: `You play ${P0(r.vpip)}% of hands, close to the 18–28% (about 1 hand in 4) that winning players at six-player tables play.`, term: 'vpip' });
      if (r.vpip > 0 && r.pfr / r.vpip < 0.5) tendencies.push({ bad: true, text: `You play ${P0(r.vpip)}% of hands but raise only ${P0(r.pfr)}% before the flop. Raise at least half the hands you play: if everyone folds to your raise, you take the chips already in the pot at once. A call never makes anyone fold, so it wins only if your cards end up best.`, term: 'pfr' });
      if (r.af && r.af < 1.2) tendencies.push({ bad: true, text: `After the flop you mostly call: about ${r.af.toFixed(1)} bets or raises for every call, where winning players make 1.5–3.5. If everyone folds to a bet, you win the pot right away; a call never makes anyone fold, so it wins only if you show the best hand at the end.`, term: 'aggression-factor' });
      if (r.af > 4) tendencies.push({ bad: true, text: `After the flop you bet or raise about ${r.af.toFixed(1)} times for every call, where winning players make 1.5–3.5. Before each bluff, check you\'d bet the same way with a strong hand; if not, players who notice will call your bluffs.`, term: 'aggression-factor' });
      if (D.life.f2cbOpp >= 6 && r.f2cb > 0.65) tendencies.push({ bad: true, text: `When the player who raised before the flop bets again on the flop (a ${T('c-bet', 'continuation bet')}), you fold ${P0(r.f2cb)}% of the time. That makes you easy to bluff: a half-pot bluff profits if you fold just 1 time in 3.`, term: 'c-bet' });
      if ((D.life.f2bOpp || 0) >= 10 && r.f2b > 0.62) tendencies.push({ bad: true, text: `When someone bets into you after the flop, you fold ${P0(r.f2b)}% of the time; winning players fold 35–55%. The better bots track this and bet into you more, often with nothing. Call or raise more with any pair or a hand one card from a flush or straight.`, term: 'fold-equity' });
      else if ((D.life.f2bOpp || 0) >= 10 && r.f2b < 0.3) tendencies.push({ bad: true, text: `When someone bets into you after the flop, you fold only ${P0(r.f2b)}% of the time; winning players fold 35–55%. Players notice, stop bluffing you, and bet their good hands bigger. Fold more of your weak pairs and missed draws.` });
      if (D.life.threeBetOpp >= 10 && r.threeBet < 0.04) tendencies.push({ bad: true, text: `When someone raises before you, you re-raise only ${P0(r.threeBet)}% of the time; winning players re-raise 6–11%. With A-A, K-K, Q-Q, A-K and similar, re-raise: a call lets them see the flop cheaply with weaker hands.`, term: 'three-bet' });
      if (D.life.stealOpp >= 15 && r.steal < 0.18) tendencies.push({ bad: true, text: `From the cutoff, button and small blind you raise only ${P0(r.steal)}% of hands; winning players raise 25–40%. With only the blinds left to act, they usually fold, and the chips in the pot are yours.`, term: 'steal' });
      if (r.limp > 0.1) tendencies.push({ bad: true, text: `In ${P0(r.limp)}% of hands you just call the big blind when nobody has raised; winning players almost never do. Raise or fold: a raise can win the pot at once, a call can't make anyone fold.`, term: 'limp' });
      if (D.life.wtsd >= 10 && r.wsd < 0.42) tendencies.push({ bad: true, text: `You win only ${P0(r.wsd)}% of the hands that go to showdown; winning players win about half. You are calling to the end with hands that usually lose: fold more on the river when they bet big.`, term: 'showdown' });
      if (D.life.sawFlop >= 15 && r.wtsd > 0.38) tendencies.push({ bad: true, text: `In ${P0(r.wtsd)}% of the hands where you see the flop, you stay in until the cards are shown (${T('showdown', 'showdown')}); winning players do that in 24–33%. That usually means calling to the end with hands that lose.`, term: 'showdown' });
    }
    const vsList = Object.entries(D.vsArch).map(([a, v]) => {
      const A = PK.Personas.ARCHETYPES[a];
      const fold = v.faced ? v.foldedToAggr / v.faced : null;
      const ideal = IDEAL_FOLD_TO_AGGR[a];
      const who = A ? A.label + (/aggressive$/i.test(A.label) ? ' player' : '') : a;
      let insight = '';
      if (fold != null && v.faced >= 4 && ideal) {
        const target = `about ${P0(ideal[0])}–${P0(ideal[1])}% works against this type`;
        if (fold > ideal[1]) insight = `You fold ${P0(fold)}% of the time when a ${who} bets; ${target}. ${a === 'maniac' || a === 'lag' ? `They bet weak hands a lot, so your medium hands (like ${st >= 2 ? `a ${T('middle-pair', 'middle pair')}` : 'a pair with the board\'s middle card'}) win more often than usual: keep calling with them.${readsOff() ? ' Right now the table coach plays the same way against everyone and ignores player habits, so it may have graded these folds as right.' : ''}` : 'Call or raise a little more often instead of folding.'}`;
        else if (fold < ideal[0]) insight = `You fold only ${P0(fold)}% of the time when a ${who} bets; ${target}. ${a === 'rock' || a === 'station' ? 'Their bets usually mean a strong hand, so fold more often.' : 'Fold more of your weak hands when they bet.'}`;
        else insight = `You fold ${P0(fold)}% of the time when a ${who} bets, inside the ${P0(ideal[0])}–${P0(ideal[1])}% that works against them.`;
      }
      if (a === 'station' && v.bluffs >= 2) insight += ` You've bluffed Calling Stations ${v.bluffs} times. They almost never fold, so those bluffs mostly lose chips.`;
      return { id: a, label: A ? A.label : a, color: A && A.color, hands: v.hands, bb100: v.hands ? v.netBB / v.hands * 100 : 0, netBB: v.netBB,
        acc: accuracy(v.dec), decisions: v.dec.n, fold, insight, bluffs: v.bluffs, bluffWins: v.bluffWins };
    }).sort((a, b) => b.hands - a.hands);
    // worst recurring situation (street x skill)
    const cells = {};
    const worstOf = {};
    for (const d of D.recent) { const k = `${d.street}|${d.skill}`; const c = cells[k] = cells[k] || blankGrades(); c.n++; c[d.grade]++; c.ev += d.evLoss || 0; if (d.evLoss && (!worstOf[k] || d.evLoss > worstOf[k].evLoss)) worstOf[k] = d; }
    const leaks = Object.entries(cells).filter(([, c]) => c.n >= 4 && c.ev >= 0.5).map(([k, c]) => {
      const [street, skill] = k.split('|'); const sl = (PK.Coach.SKILLS[skill] || {}).label || skill;
      const where = street === 'preflop' ? (/before the flop|starting/i.test(sl) ? '' : ' before the flop') : ' on the ' + street;
      const tip = PK.Review && PK.Review.SKILL_TIP[skill];
      return { street, skill, label: sl + where, acc: accuracy(c), ev: c.ev, n: c.n, bad: c.n - c.great - c.good, example: worstOf[k] || null, tip: tip ? tip.tip : '' }; })
      .sort((a, b) => b.ev - a.ev).slice(0, 4);
    const trend = D.sessions.slice(-12).map(s => ({ at: s.start, acc: s.accuracy, netBB: s.netBB, hands: s.hands }));
    const overall = blankGrades();
    for (const g of Object.values(D.skills)) for (const k in overall) overall[k] += g[k];
    return { rates: r, style, skills, strengths, weaknesses, tendencies, vs: vsList, leaks, trend, overall, accuracy: accuracy(overall),
      streets: D.streets, spots: D.spots, words: wordStats(), counters: D.counters, level: level(), xp: D.xp };
  }

  // A backup file could come from anyone, so treat it as untrusted: keep only the simple markup the app itself
  // writes (bold text, glossary buttons, mini cards) and neutralise everything else before it can reach the page.
  const SAFE_TAG = /^(b|i|em|strong|u|small|br|span|p|h4|button)$/;
  function safeStr(s) {
    const keep = [];
    s = s.replace(/\u0000/g, '').replace(/<(\/?)([a-zA-Z0-9]+)([^<>]*)>/g, (m, close, tag, attrs) => {
      tag = tag.toLowerCase();
      if (!SAFE_TAG.test(tag)) return '';
      let a = '';
      if (!close) {
        const cls = attrs.match(/\bclass="([\w -]*)"/); if (cls) a += ` class="${cls[1]}"`;
        const term = attrs.match(/\bdata-term="([a-z0-9-]*)"/); if (term) a += ` data-term="${term[1]}"`;
        if (tag === 'button') a += ' type="button"';
      }
      keep.push(`<${close}${tag}${a}>`);
      return `\u0000${keep.length - 1}\u0000`;
    });
    return s.replace(/[<>"]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
  }
  function clean(v, depth) {
    if (depth > 12) return null;
    if (typeof v === 'string') return safeStr(v);
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.map(x => clean(x, depth + 1));
    if (typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v)) if (/^[\w .:|+#-]{1,80}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k)) o[k] = clean(v[k], depth + 1);
      return o;
    }
    return null;
  }

  function exportJSON() { return JSON.stringify(D, null, 1); }
  function readsOff() { const style = PK.Settings ? PK.Settings.get('coachStyle') : 'auto'; return style === 'fundamentals' || (style !== 'exploit' && stage() < 5); }
  function importJSON(txt) { let raw; try { raw = JSON.parse(txt); } catch (e) { raw = null; } const o = raw && clean(raw, 0); if (!o || o.v !== 1) throw new Error('That file isn\'t a Poker Coach backup. Choose one made with Export backup.'); D = Object.assign(fresh(), o); save(true); emit('reset'); }
  function reset() { D = fresh(); ensureDaily(); save(true); emit('reset'); }

  PK.Progress = { load, save, on, get data() { return D; }, level, stage, learned, lessonRead, addXP, touchStreak, streakAlive, ensureDaily, bumpGoal, unlock,
    termKnown, introduce, dueTerms, review, wordStats, recordDecision, recordHand, recordCheck, weakChecks, recordDrill, lessonDone,
    recordSession, profile, accuracy, exportJSON, importJSON, reset, today, W };
})();
