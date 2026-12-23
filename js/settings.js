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
    confirmMistakes: true,          // "are you sure?" before a clear blunder (training wheels)
    autoDeal: false,                // remembered between visits: deal the next hand after a 5-second countdown
    pauseOnMistakes: true,          // hold the table after a decision graded below "good", until you've read why
    hideTypes: true,                // realistic: opponents' styles are hidden until the review
    speed: 'normal',                // 'slow' | 'normal' | 'fast'
    fourColor: false,
    theme: 'ultramarine',
    dark: 'dark',                   // 'system' | 'light' | 'dark' — charcoal by default
    revealFolded: true,
    sound: true,
    lastSetup: null
  };
  let S = Object.assign({}, DEFAULTS);
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign({}, DEFAULTS, JSON.parse(raw)); } catch (e) { }
  const subs = [];
  PK.Settings = {
    get: k => S[k],
    all: () => Object.assign({}, S),
    set(k, v) { S[k] = v; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } subs.forEach(f => f(k, v)); },
    on: f => subs.push(f),
    delay() { return { slow: 1500, normal: 850, fast: 350 }[S.speed] || 850; }
  };
})();
