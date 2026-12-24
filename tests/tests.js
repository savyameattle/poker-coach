/* Tests for the game logic: hand ranking, pot splitting, the betting engine, the coach and the computer players.
   Runs in a browser (tests/index.html) or in a terminal on macOS (see tests/run.sh). Expects the app's
   game-logic files to be loaded first, and reports through `report(name, error)`, which each runner defines. */
(function () {
  const PK = (typeof window !== 'undefined' ? window : globalThis).PK;
  const C = PK.Cards, E = PK.Engine;
  const tests = [];
  const test = (name, fn) => tests.push({ name, fn });
  function assert(cond, msg) { if (!cond) throw new Error(msg); }
  function equal(actual, expected, msg) { if (actual !== expected) throw new Error(`${msg}: expected ${expected}, got ${actual}`); }

  // Seeded random numbers (mulberry32), so every run deals the same cards and the bots make the same choices.
  function seed(s) {
    Math.random = function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const score = s => C.evaluate(s.split(' ').map(C.parse));

  // ---------- hand ranking ----------
  test('hand categories rank in the standard order', () => {
    const ladder = [
      'As Kd 9h 7c 4s 3d 2c',  // high card
      'As Ad 9h 7c 4s 3d 2c',  // pair
      'As Ad 9h 9c 4s 3d 2c',  // two pair
      'As Ad Ah 7c 4s 3d 2c',  // three of a kind
      '6s 5d 4h 3c 2s Kd Jc',  // straight
      'As Js 9s 7s 4s 3d 2c',  // flush
      'As Ad Ah 7c 7s 3d 2c',  // full house
      'As Ad Ah Ac 4s 3d 2c',  // four of a kind
      '9s 8s 7s 6s 5s Ad Kc',  // straight flush
    ];
    for (let i = 1; i < ladder.length; i++) assert(score(ladder[i]) > score(ladder[i - 1]), `${ladder[i]} should beat ${ladder[i - 1]}`);
  });
  test('the wheel (A-2-3-4-5) is the lowest straight', () => {
    assert(score('As 2d 3h 4c 5s Kd Qc') < score('2s 3d 4h 5c 6s Kd Qc'), 'six-high straight beats the wheel');
    assert(score('As 2d 3h 4c 5s Kd Qc') > score('As Ad Ah Kc Qs 9d 2c'), 'the wheel still beats three of a kind');
  });
  test('kickers break ties, and only the best five cards count', () => {
    assert(score('As Ad Kh 7c 4s 3d 2c') > score('Ac Ah Qh 7d 4c 3s 2h'), 'ace pair with king kicker wins');
    equal(score('As Ad Kh Qc Js 3d 2c'), score('Ac Ah Kd Qs Jc 4h 2d'), 'the sixth and seventh cards do not matter');
  });

  // ---------- pot splitting ----------
  test('side pots: a short all-in can only win what each player matched', () => {
    const h = { players: [
      { seat: 0, total: 50, folded: false },   // all in for 50
      { seat: 1, total: 200, folded: false },
      { seat: 2, total: 200, folded: false },
      { seat: 3, total: 30, folded: true },     // folded after putting in 30: dead money
    ] };
    const pots = E.computePots(h);
    equal(pots.length, 2, 'number of pots');
    equal(pots[0].amount, 50 * 3 + 30, 'main pot');
    equal(pots[0].eligible.join(), '0,1,2', 'main pot players');
    equal(pots[1].amount, 150 * 2, 'side pot');
    equal(pots[1].eligible.join(), '1,2', 'side pot players');
  });

  // ---------- table selection ----------
  test('every table seats only the player types its skill level allows', () => {
    seed(3);
    const allowed = { home: null, regulars: null, pros: ['shark', 'lag', 'trapper'] };
    for (const skill of Object.keys(allowed)) for (let aggro = 1; aggro <= 5; aggro++) for (const n of [1, 5, 8]) {
      for (let i = 0; i < 20; i++) {
        const table = PK.Personas.pickTable(n, 'mix', aggro, skill);
        equal(table.length, n, `${skill} table size`);
        equal(new Set(table.map(c => c.name)).size, n, 'each character sits once');
        if (allowed[skill]) for (const c of table) assert(allowed[skill].includes(c.archetype), `${skill} table at temperament ${aggro} seated a ${c.archetype}`);
      }
    }
  });

  // ---------- whole games ----------
  // Plays `hands` hands with computer players in every seat but seat 0, which follows `hero`.
  // Checks after every hand that no chips appeared or vanished, apart from rebuys.
  function play({ n, hands, mode, hero, aggro = 3, skill = 'regulars', check }) {
    const chars = PK.Personas.pickTable(n - 1, 'mix', aggro, skill);
    const players = [{ name: 'You', isHuman: true }].concat(chars.map(c => ({ name: c.name, persona: c })));
    const g = E.createGame({ players, sb: 1, bb: 2, startStack: 200, mode, botRebuy: true, blindUpEvery: mode === 'tournament' ? 10 : 0, aggro, skill });
    let played = 0;
    for (let i = 0; i < hands; i++) {
      if (mode === 'cash' && g.players[0].stack <= 0) g.players[0].stack = 200;
      const before = g.players.reduce((t, p) => t + p.stack, 0);
      const r = E.startHand(g);
      if (r.gameOver) break;
      const rebuys = r.events.filter(e => e.t === 'rebuy').reduce((t, e) => t + e.amount, 0);
      let steps = 0;
      while (g.hand && !g.hand.done) {
        assert(++steps < 200, `hand ${g.handNo} did not finish`);
        const seat = g.hand.toAct, L = E.legal(g);
        const d = seat === 0 ? hero(g, seat, L) : PK.Bots.decide(g, seat);
        assert(d && ['fold', 'check', 'call', 'bet', 'raise', 'allin'].includes(d.type), `seat ${seat} returned ${JSON.stringify(d)}`);
        if (check) check(g, seat, L, d);
        E.act(g, d);
      }
      const after = g.players.reduce((t, p) => t + p.stack, 0);
      // a stack topped up between hands happens before `before` is measured, so only rebuys from startHand count here
      equal(after, before + rebuys, `chips after hand ${g.handNo}`);
      played++;
    }
    return played;
  }
  const coachHero = (g, seat) => { const a = PK.Coach.analyze(g, seat); return a.rec; };
  const legalRec = (g, seat, L, d) => {
    if (seat !== 0) return;
    if (d.type === 'check') assert(L.canCheck, 'coach said check when there is a bet to call');
    if (d.type === 'call') assert(L.canCall, 'coach said call with nothing to call');
    if (d.type === 'bet' || d.type === 'raise') {
      assert(L.canRaise, 'coach said raise when raising is not allowed');
      assert(d.to >= L.minTo && d.to <= L.maxTo, `coach raise to ${d.to} is outside ${L.minTo}..${L.maxTo}`);
    }
  };

  for (const n of [2, 6, 9]) {
    test(`${n} players, cash: the coach's advice is always legal and chips add up`, () => {
      seed(n * 101);
      assert(play({ n, hands: 120, mode: 'cash', hero: coachHero, check: legalRec }) === 120, 'every hand was played');
    });
  }
  test('tournament with rising blinds runs until it ends or the hand limit', () => {
    seed(7);
    assert(play({ n: 6, hands: 300, mode: 'tournament', hero: coachHero, check: legalRec }) > 0, 'some hands were played');
  });
  test('the hardest table (Pros) with a hero who always goes all in', () => {
    seed(11);
    play({ n: 6, hands: 120, mode: 'cash', aggro: 3, skill: 'pros', hero: () => ({ type: 'allin' }) });
  });
  test('a hero who never folds, at a loose table', () => {
    seed(13);
    play({ n: 9, hands: 120, mode: 'cash', aggro: 5, hero: (g, s, L) => ({ type: L.canCheck ? 'check' : 'call' }) });
  });

  // ---------- run ----------
  for (const t of tests) {
    let err = null;
    try { t.fn(); } catch (e) { err = e; }
    report(t.name, err);
  }
})();
