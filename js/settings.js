/* Settings, saved locally. */
(function () {
  const PK = window.PK;
  const KEY = 'pokercoach.settings.v1';
  const DEFAULTS = {
    playerName: 'You',
    apiKey: '',
    oppBrain: 'builtin',            // 'builtin' | 'ai'
    oppModel: 'claude-haiku-5-5',   // fast enough for table play
    coachModel: 'claude-opus-5-5',
    coachOn: true,
    coachDepth: 'auto',             // 'auto' grows with your level | 'simple' | 'full'
    coachStyle: 'auto',             // 'auto' (fundamentals, then reads at stage 5) | 'fundamentals' | 'exploit'
    quizzes: true,
    thinkFirst: true,               // hide the suggestion until you peek (from level 2)
    quizRate: 0.35,
    confirmMistakes: false,         // training wheel, off unless chosen: "are you sure?" before a clear blunder
    autoDeal: false,                // remembered between visits: deal the next hand after a 5-second countdown
    pauseOnMistakes: false,         // training wheel, off unless chosen: hold the table after a costly decision until you've read why
    help: 'coach',                  // 'full' (coach + training wheels) | 'coach' | 'real' (no help; graded in the review)
    realSize: 0,                    // the table size you'll play in real life (6 or 9); 0 = not said
    hideTypes: true,                // realistic: opponents' styles are hidden until the review
    speed: 'normal',                // 'slow' | 'normal' | 'fast' | 'instant'
    skipFolded: true,               // once you fold, the rest of the hand plays out quickly
    fourColor: false,
    theme: 'ultramarine',
    dark: 'dark',                   // 'system' | 'light' | 'dark' — charcoal by default
    revealFolded: true,
    sound: true,
    lastSetup: null
  };
  let S = Object.assign({}, DEFAULTS);
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // settings saved before the help choice existed had the training wheels on by default: turn them off once
      if (!saved.help) { saved.confirmMistakes = false; saved.pauseOnMistakes = false; saved.help = 'coach'; }
      S = Object.assign({}, DEFAULTS, saved);
    }
  } catch (e) { }
  const subs = [];
  PK.Settings = {
    get: k => S[k],
    all: () => Object.assign({}, S),
    set(k, v) { S[k] = v; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } subs.forEach(f => f(k, v)); },
    on: f => subs.push(f),
    delay() { return { slow: 1500, normal: 850, fast: 350, instant: 140 }[S.speed] || 850; }
  };
})();
