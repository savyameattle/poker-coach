/* Curriculum & game design: stages, when words unlock, XP, levels, achievements, daily goals, themes. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;

  const STAGES = [
    { n: 1, title: 'The basics', unlock: 1, blurb: 'How a hand works and what beats what.',
      shows: ['handName', 'strength', 'simpleAdvice'],
      terms: ['hole-cards', 'blinds', 'big-blind', 'small-blind', 'pot', 'fold', 'check', 'call', 'bet', 'raise', 'preflop', 'flop', 'turn', 'river', 'showdown',
        'community-cards', 'board', 'button', 'stack', 'all-in', 'high-card', 'pair', 'two-pair', 'trips', 'straight', 'flush', 'full-house', 'quads',
        'straight-flush', 'royal-flush', 'kicker', 'pocket-pair', 'suited', 'offsuit', 'split-pot', 'heads-up', 'muck', 'street', 'nuts', 'hold-em',
        'no-limit', 'postflop', 'betting-round', 'ante', 'orbit', 'buy-in', 'short-handed', 'six-max', 'full-ring', 'hand-history', 'burn-card', 'rake',
        'table-stakes', 'string-bet', 'shove', 'hand-rankings', 'starting-hand', 'clockwise', 'min-raise', 'side-pot', 'main-pot',
        'broadway', 'set', 'playing-the-board', 'wheel'] },
    { n: 2, title: 'Your seat and starting hands', unlock: 3, blurb: 'Where you sit changes which hands are worth playing.',
      shows: ['position', 'chart', 'pairType'],
      terms: ['position', 'in-position', 'out-of-position', 'early-position', 'late-position', 'utg', 'middle-position', 'lojack', 'hijack', 'cutoff', 'btn', 'sb',
        'bb', 'open-raise', 'limp', 'three-bet', 'premium-hand', 'connectors', 'suited-connectors', 'dominated', 'top-pair', 'overpair', 'middle-pair',
        'bottom-pair', 'underpair', 'overcards', 'top-kicker', 'bb-unit', 'steal', 'blind-defense', 're-raise', 'effective-stack', 'multiway', 'utg1',
        'folded-to', 'top-percent', 'cold-call', 'check-fold', 'gapper', 'suited-ace', 'tight', 'loose', 'passive', 'aggressive', 'value-bet', 'bluff',
        'semi-bluff', 'c-bet', 'bet-sizing', 'protection', 'initiative', 'dry-board', 'wet-board', 'pot-control', 'calling-station'] },
    { n: 3, title: 'Counting your chances', unlock: 5, blurb: 'Count the cards that help you, and tell whether a call costs more than it\'s likely to win.',
      shows: ['outs', 'potOdds', 'rule24'],
      terms: ['outs', 'draw', 'flush-draw', 'open-ended', 'gutshot', 'combo-draw', 'backdoor-draw', 'pot-odds', 'required-equity', 'rule-of-2-and-4', 'equity',
        'odds-vs-percent', 'check-raise', 'made-hand', 'nut-flush', 'coin-flip', 'counterfeit', 'hand-strength', 'check-call', 'delayed-c-bet', 'barrel',
        'double-gutshot', 'dirty-outs', 'break-even', 'implied-odds', 'overbet', 'showdown-value', 'blocking-bet'] },
    { n: 4, title: 'Thinking like a pro', unlock: 7, blurb: 'Picture every hand an opponent could hold, judge plays by what they win on average, and see which hands the shared cards make possible.',
      shows: ['equityRange', 'ev', 'texture', 'spr', 'implied'],
      terms: ['ev', 'reverse-implied-odds', 'fold-equity', 'spr', 'range', 'hand-reading', 'board-texture', 'paired-board', 'monotone', 'rainbow', 'two-tone',
        'polarized', 'capped-range', 'thin-value', 'slowplay', 'float', 'donk-bet', 'probe-bet', 'squeeze', 'iso-raise', 'four-bet', 'scare-card',
        'pot-committed', 'mdf', 'variance', 'combos', 'gto', 'exploit', 'equity-realization', 'merged-range', 'blocker', 'range-advantage', 'balance',
        'results-oriented', 'sample-size', 'check-behind'] },
    { n: 5, title: 'Reading players', unlock: 9, blurb: 'Work out what kind of player each opponent is, and use their habits against them.',
      shows: ['reads', 'hud'],
      terms: ['vpip', 'pfr', 'aggression-factor', 'player-type', 'tag', 'lag', 'nit', 'rock', 'maniac', 'fish', 'shark', 'tilt', 'table-image', 'tell', 'bad-beat',
        'cooler', 'suckout', 'bankroll', 'reg'] }
  ];
  // The path: each stage is a short loop of learn → play → practise. Play counts are hands played while at that stage.
  const PATH = [
    { stage: 1, outcome: 'Follow any hand from the deal until the last players show their cards, and know what beats what.',
      steps: [{ k: 'lesson', id: 'how-a-hand-works' }, { k: 'play', n: 10, why: 'See the four betting rounds for real. Chip explains every choice you face.' },
        { k: 'lesson', id: 'hand-rankings' }, { k: 'drill', id: 'name', n: 8 }, { k: 'play', n: 25, why: 'Name your hand on every board. The coach names it for you until you can.' },
        { k: 'review', why: 'It shows which decisions cost you chips, and why.' }, { k: 'words', n: 8 }] },
    { stage: 2, outcome: 'Choose which hands to play from each seat, and raise instead of just calling.',
      steps: [{ k: 'lesson', id: 'position' }, { k: 'lesson', id: 'starting-hands' }, { k: 'play', n: 15, why: 'Before each hand, ask yourself: is this hand good enough from my seat?' },
        { k: 'drill', id: 'preflop', n: 10 }, { k: 'lesson', id: 'betting-basics' }, { k: 'play', n: 40, why: 'When no one has bet yet, raise or fold; don\'t just call. Watch how often the two blinds fold and leave you their chips.' }, { k: 'words', n: 10 }] },
    { stage: 3, outcome: 'Count the cards that would win you the hand, and know in seconds whether a call is worth what it costs.',
      steps: [{ k: 'lesson', id: 'outs-and-draws' }, { k: 'drill', id: 'outs', n: 8 }, { k: 'lesson', id: 'pot-odds' }, { k: 'drill', id: 'potodds', n: 8 },
        { k: 'play', n: 40, why: 'Each time someone bets, compare what calling costs with your chance of winning before you act.' }, { k: 'lesson', id: 'probability-cheatsheet' }, { k: 'words', n: 10 }] },
    { stage: 4, outcome: 'Picture every hand an opponent could hold, judge each play by what it wins on average, and read what the board makes possible.',
      steps: [{ k: 'lesson', id: 'expected-value' }, { k: 'lesson', id: 'board-texture' }, { k: 'play', n: 20, why: 'Judge each choice by what it wins on average, not by whether you won the hand.' },
        { k: 'lesson', id: 'reading-hands' }, { k: 'play', n: 50, why: 'Guess what each opponent holds from how they bet, then check when the cards are shown.' }, { k: 'words', n: 10 }] },
    { stage: 5, outcome: 'Spot what kind of player each opponent is, and adjust to beat them.',
      steps: [{ k: 'lesson', id: 'player-types' }, { k: 'play', n: 30, why: 'With styles hidden, tap the tag under each opponent\'s name to guess their type. The review shows who you read right.' },
        { k: 'lesson', id: 'bluffing' }, { k: 'lesson', id: 'mindset-and-bankroll' }, { k: 'play', n: 60, why: 'Try the Tough and Wild tables, and stay calm through the swings.' }, { k: 'words', n: 10 }] }
  ];
  const GRADUATION = { title: 'Graduation', outcome: 'Play a whole session without the coach and keep making good decisions.', hands: 50, acc: 0.75 };

  const TERM_STAGE = {};
  STAGES.forEach(s => s.terms.forEach(t => { if (!TERM_STAGE[t]) TERM_STAGE[t] = s.n; }));

  const RANKS = ['Newcomer', 'Rookie', 'Regular', 'Grinder', 'Thinker', 'Strategist', 'Reader', 'Tactician', 'Shark in training', 'Shark', 'High roller', 'Legend'];
  const LEVEL_XP = [0, 60, 150, 280, 450, 680, 980, 1350, 1800, 2400, 3100, 4000];
  function levelFor(xp) { let l = 1; for (let i = 1; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i + 1; return l; }
  function levelProgress(xp) {
    const l = levelFor(xp);
    if (l >= LEVEL_XP.length) return { level: l, into: 1, cur: xp - LEVEL_XP[LEVEL_XP.length - 1], need: 0 };
    const lo = LEVEL_XP[l - 1], hi = LEVEL_XP[l];
    return { level: l, into: (xp - lo) / (hi - lo), cur: xp - lo, need: hi - lo };
  }
  function stageFor(level) { let s = 1; for (const st of STAGES) if (level >= st.unlock) s = st.n; return s; }
  // Levels open a stage; its lessons switch it on. The table coach, new words and drills only use a stage's ideas
  // once you've read the lessons that teach them, so nothing shows up before it has been explained.
  const STAGE_NEEDS = { 1: [], 2: ['position', 'starting-hands'], 3: ['outs-and-draws', 'pot-odds'], 4: ['expected-value', 'board-texture'], 5: ['player-types'] };
  function learnedStage(level, isDone) {
    let s = 1;
    for (const st of STAGES) { if (st.n === 1) continue; if (level >= st.unlock && STAGE_NEEDS[st.n].every(isDone)) s = st.n; else break; }
    return s;
  }

  const XP = { hand: 2, great: 6, good: 4, inaccuracy: 1, mistake: 0, blunder: 0, check: 5, newWord: 3, review: 2, lesson: 25, drill: 3, goal: 20, lessonQuiz: 4 };

  const ACHIEVEMENTS = [
    { id: 'first-hand', title: 'Shuffle up', desc: 'Play your first hand.', icon: 'cards' },
    { id: 'first-pot', title: 'First chips', desc: 'Win your first pot.', icon: 'chip' },
    { id: 'showdown-win', title: 'Cards on the table', desc: 'Win a pot by showing the best hand at the end.', icon: 'eye' },
    { id: 'bluff-win', title: 'Poker face', desc: 'Bet a weak hand and win the pot when everyone folds.', icon: 'mask' },
    { id: 'hero-fold', title: 'Disciplined', desc: 'Make a great fold against a big bet.', icon: 'shield' },
    { id: 'value-town', title: 'Value town', desc: 'Bet a strong hand on the flop, the turn and the river, and win the pot.', icon: 'stairs' },
    { id: 'big-pot', title: 'Big pot', desc: 'Win a pot of 50 big blinds or more.', icon: 'stack' },
    { id: 'flush-win', title: 'Flushed with success', desc: 'Win by showing a flush or better at the end.', icon: 'suit' },
    { id: 'hands-100', title: 'Century', desc: 'Play 100 hands in total.', icon: 'hundred' },
    { id: 'hands-500', title: 'Regular', desc: 'Play 500 hands in total.', icon: 'hundred' },
    { id: 'streak-3', title: 'Habit forming', desc: 'Keep a 3-day streak.', icon: 'flame' },
    { id: 'streak-7', title: 'Week on felt', desc: 'Keep a 7-day streak.', icon: 'flame' },
    { id: 'words-10', title: 'Speaking poker', desc: 'Learn 10 words.', icon: 'book' },
    { id: 'words-50', title: 'Fluent', desc: 'Learn 50 words.', icon: 'book' },
    { id: 'words-mastered-25', title: 'Locked in', desc: 'Master 25 words: get each one right in 4 reviews in a row.', icon: 'star' },
    { id: 'accuracy-80', title: 'Sharp session', desc: 'Finish a session of 20+ hands with a decision score of 80% or more.', icon: 'target' },
    { id: 'no-blunder-30', title: 'Clean game', desc: 'Play 30 hands in a session without a blunder.', icon: 'check' },
    { id: 'lesson-5', title: 'Student', desc: 'Complete 5 lessons.', icon: 'cap' },
    { id: 'lesson-all', title: 'Graduate', desc: 'Complete every lesson.', icon: 'cap' },
    { id: 'drills-50', title: 'Drilled', desc: 'Get 50 drill answers right.', icon: 'bolt' },
    { id: 'beat-maniac', title: 'Tamed the chaos', desc: 'End a session with more chips than you started, with a Maniac (a wild raiser and bluffer) at the table.', icon: 'crown' },
    { id: 'beat-shark', title: 'Shark hunter', desc: 'End a session with more chips than you started, with a Shark (a strong, careful player) at the table.', icon: 'crown' },
    { id: 'comeback', title: 'Comeback', desc: 'Fall below a third of your starting chips, then end the session with more than you started.', icon: 'arrow' },
    { id: 'level-5', title: 'Odds unlocked', desc: 'Reach level 5.', icon: 'star' },
    { id: 'level-10', title: 'Shark', desc: 'Reach level 10.', icon: 'crown' }
  ];

  const GOAL_POOL = [
    { id: 'hands', label: n => `Play ${n} hands`, n: [15, 20, 30] },
    { id: 'great', label: n => `Make ${n} great decisions`, n: [3, 5, 8] },
    { id: 'review', label: n => `Review ${n} words`, n: [8, 10, 15] },
    { id: 'checks', label: n => `Answer ${n} quick checks right`, n: [3, 5] },
    { id: 'drill', label: n => `Get ${n} drill answers right`, n: [8, 10] },
    { id: 'lesson', label: () => 'Finish a lesson', n: [1] }
  ];

  const THEMES = [
    // every theme is charcoal plus one accent colour; the felt takes a deep shade of it
    { id: 'ultramarine', name: 'Ultramarine', level: 1, accent: '#5a6cff', accentL: '#3043d0', felt: '#1a2150', felt2: '#0c102a' },
    { id: 'jade', name: 'Jade', level: 3, accent: '#35b88f', accentL: '#167f63', felt: '#143f35', felt2: '#0b2620' },
    { id: 'vermilion', name: 'Vermilion', level: 5, accent: '#ee6a44', accentL: '#c4461f', felt: '#4d211d', felt2: '#2e1310' },
    { id: 'slate', name: 'Slate', level: 7, accent: '#8da2c0', accentL: '#4c6283', felt: '#283140', felt2: '#171c25' },
    { id: 'brass', name: 'Brass', level: 10, accent: '#d4aa52', accentL: '#9a7218', felt: '#2b281f', felt2: '#191712' }
  ];

  PK.Curriculum = { STAGES, PATH, GRADUATION, TERM_STAGE, RANKS, LEVEL_XP, levelFor, levelProgress, stageFor, STAGE_NEEDS, learnedStage, XP, ACHIEVEMENTS, GOAL_POOL, THEMES };
})();
