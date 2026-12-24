/* Opponent archetypes, characters and table talk. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;

  // params: vpip/pfr/threeBet are target fractions of hands; aggr, bluff, callDown, slowplay, cr (check-raise), cbet in 0..1
  const ARCHETYPES = {
    shark: {
      id: 'shark', label: 'Shark', style: 'Tight-aggressive', plain: 'plays few hands, bets them hard', term: 'tag', color: '#5a74e6',
      short: 'Plays few hands, but bets and raises with them.',
      tells: ['Raises instead of just calling the big blind', 'Usually has a real hand when they bet', 'Folds when they think they\'re beaten'],
      beat: ['Bluff them rarely: they fold weak hands early, so when they\'re still in, they usually hold something worth calling with', 'Respect their raises, especially when they raise first with many players still to act after them: they need a strong hand for that', 'Play the same way: few hands, played with bets and raises. Get into pots with them when you act after them, so you see their move first'],
      params: { vpip: 0.22, pfr: 0.18, threeBet: 0.07, aggr: 0.84, bluff: 0.32, callDown: 0.42, slowplay: 0.12, cr: 0.18, cbet: 0.65, noise: 0.5, limps: false, talk: 0.25, openSize: 2.5 }
    },
    rock: {
      id: 'rock', label: 'Rock', style: 'Tight-passive', plain: 'plays few hands, rarely bets', term: 'rock', color: '#7f8898',
      short: 'Plays few hands and rarely bets, waiting all night for big ones. When they bet big, believe them.',
      tells: ['Folds most hands before the flop', 'Rarely bluffs', 'A sudden raise usually means a very strong hand'],
      beat: ['When everyone folds to you and they\'re in the blinds, raise more hands: they usually fold, and you take the chips they were forced to put in', 'Fold medium hands when they bet or raise: they almost always have a strong hand', 'With a good hand, bet small: they won\'t call a big bet without a big hand'],
      params: { vpip: 0.13, pfr: 0.08, threeBet: 0.03, aggr: 0.38, bluff: 0.05, callDown: 0.25, slowplay: 0.2, cr: 0.05, cbet: 0.45, noise: 0.35, limps: true, talk: 0.15, openSize: 3 }
    },
    station: {
      id: 'station', label: 'Calling Station', style: 'Loose-passive', plain: 'plays many hands, calls a lot', term: 'calling-station', color: '#d18a35',
      short: 'Calls with almost anything and hates folding. Rarely raises.',
      tells: ['Just calls the big blind instead of raising, and calls bets a lot', 'Calls bets with weak pairs and hands that still need a card', 'Rarely raises, so a raise means a strong hand'],
      beat: ['Never bet a weak hand hoping they fold: they call', 'Bet bigger with good hands: they call too often with worse ones', 'Fold when they suddenly raise: they call almost everything, so a raise from them means a very strong hand'],
      params: { vpip: 0.52, pfr: 0.06, threeBet: 0.02, aggr: 0.2, bluff: 0.08, callDown: 0.9, slowplay: 0.25, cr: 0.03, cbet: 0.35, noise: 0.8, limps: true, talk: 0.35, openSize: 2 }
    },
    maniac: {
      id: 'maniac', label: 'Maniac', style: 'Hyper-aggressive', plain: 'raises and bluffs constantly', term: 'maniac', color: '#d9534f',
      short: 'Raises, re-raises and bluffs constantly.',
      tells: ['Raises a huge share of hands', 'Bets and raises with nothing', 'Big, wild bet sizes'],
      beat: ['Let them bluff: keep calling with medium hands, because they bet with nothing so often', 'Don\'t bluff back: they rarely fold. With a strong hand, just check or call and let them keep putting chips in', 'Play fewer hands: they raise most pots, so weak hands get expensive. Expect to win and lose some big pots'],
      params: { vpip: 0.62, pfr: 0.46, threeBet: 0.2, aggr: 0.9, bluff: 0.58, callDown: 0.6, slowplay: 0.02, cr: 0.15, cbet: 0.9, noise: 0.9, limps: false, talk: 0.45, openSize: 4 }
    },
    lag: {
      id: 'lag', label: 'Loose-Aggressive', style: 'Loose-aggressive', plain: 'plays many hands, bets them hard', term: 'lag', color: '#9a6ad0',
      short: 'Plays lots of hands aggressively, with real skill behind it.',
      tells: ['Raises first with lots of hands, especially from the last seats to act', 'Bets when a new card could have finished a straight or flush, even without one', 'Re-raises a lot'],
      beat: ['When they raise, fold less: they raise plenty of weak hands, so call or re-raise your decent ones', 'With strong hands, just check or call: they bet so often that they put the chips in for you', 'Play more pots when you act after them, fewer when you act before them: acting after, you see what they do before you decide'],
      params: { vpip: 0.33, pfr: 0.26, threeBet: 0.11, aggr: 0.78, bluff: 0.42, callDown: 0.5, slowplay: 0.1, cr: 0.24, cbet: 0.66, noise: 0.6, limps: false, talk: 0.35, openSize: 2.5 }
    },
    newbie: {
      id: 'newbie', label: 'Newcomer', style: 'Loose-passive, unpredictable', plain: 'plays many hands, makes mistakes', term: 'fish', color: '#3aa877',
      short: 'Learning, like you. Plays too many hands; sometimes folds too easily, sometimes never folds.',
      tells: ['Just calls the big blind and calls bets with random hands', 'Bets only with strong hands', 'Sometimes folds too easily, sometimes never'],
      beat: ['Bet your good hands: they call too often with worse ones', 'Avoid fancy bluffs: they don\'t think about what your bets mean', 'When they bet big, believe them: they rarely bluff, so a big bet usually means a strong hand'],
      params: { vpip: 0.45, pfr: 0.1, threeBet: 0.03, aggr: 0.3, bluff: 0.12, callDown: 0.62, slowplay: 0.15, cr: 0.04, cbet: 0.4, noise: 1.0, limps: true, talk: 0.4, openSize: 3 }
    },
    trapper: {
      id: 'trapper', label: 'Trapper', style: 'Tricky: hides strong hands', plain: 'checks strong hands, then raises', term: 'slowplay', color: '#2a9e9b',
      short: 'Hides strength: checks strong hands, then raises after you bet.',
      tells: ['Checks a lot, then suddenly raises', 'Calls on the flop, then bets or raises on the turn', 'Checks and calls with very strong hands, waiting to raise'],
      beat: ['Don\'t bet every time they check: they often check a strong hand, hoping you bet so they can raise', 'Respect it when they check and then raise your bet: it usually means a strong hand', 'If they check, you can check too and see the next card for free'],
      params: { vpip: 0.27, pfr: 0.17, threeBet: 0.06, aggr: 0.52, bluff: 0.28, callDown: 0.5, slowplay: 0.55, cr: 0.4, cbet: 0.5, noise: 0.6, limps: false, talk: 0.3, openSize: 2.5 }
    }
  };

  const CHARACTERS = [
    { name: 'Mara Voss', archetype: 'shark', bio: 'Former options trader. Quiet, precise, always counting.', voice: 'cool, terse, a little dry' },
    { name: 'Theo Lindqvist', archetype: 'shark', bio: 'Swedish player who plays online for a living and live for fun.', voice: 'polite, understated, analytical' },
    { name: 'Ingrid Halvorsen', archetype: 'shark', bio: 'Statistician who reviews every session in a spreadsheet.', voice: 'measured, dry, exact' },
    { name: 'Kenji Mori', archetype: 'shark', bio: 'Former tournament champion. Says little, misses nothing.', voice: 'quiet, courteous, brief' },
    { name: 'Harold Pemberton', archetype: 'rock', bio: 'Retired accountant. Has folded 40 hands in a row and is happy about it.', voice: 'fussy, cautious, old-fashioned' },
    { name: 'Agnes Wu', archetype: 'rock', bio: 'Librarian who plays every Thursday and never gets rattled.', voice: 'calm, quiet, precise' },
    { name: 'Benny Russo', archetype: 'station', bio: 'Runs a deli. Came to see cards and have a good time.', voice: 'warm, chatty, jokey' },
    { name: 'Dottie Fairweather', archetype: 'station', bio: 'Plays bingo on Mondays and poker on Fridays. Always wants to see the last card.', voice: 'cheerful, folksy, optimistic' },
    { name: 'Rex Calloway', archetype: 'maniac', bio: 'Crypto day-trader. Says "send it" a lot.', voice: 'loud, brash, trash-talking but good-natured' },
    { name: 'Jazz Okafor', archetype: 'maniac', bio: 'DJ who treats every hand like a drop.', voice: 'hype, playful, fast' },
    { name: 'Nico Valente', archetype: 'lag', bio: 'Charming tournament pro who loves a big, scary bet.', voice: 'confident, smooth, teasing' },
    { name: 'Priya Sandhu', archetype: 'lag', bio: 'Chess master turned poker player. Thinks three moves ahead.', voice: 'sharp, witty, competitive' },
    { name: 'Dario Esposito', archetype: 'lag', bio: 'High-stakes regular who loves putting people to a decision.', voice: 'relaxed, playful, needling' },
    { name: 'Amara Nwosu', archetype: 'lag', bio: 'Software engineer who plays a fast, fearless game.', voice: 'upbeat, precise, cheeky' },
    { name: 'Toby Marsh', archetype: 'newbie', bio: 'Watched one poker movie last week. Very excited.', voice: 'nervous, enthusiastic, asks questions' },
    { name: 'Lena Park', archetype: 'newbie', bio: 'Grad student learning the game with friends.', voice: 'friendly, unsure, self-deprecating' },
    { name: 'Silas Crane', archetype: 'trapper', bio: 'Magician by trade. Loves misdirection.', voice: 'mysterious, theatrical, sly' },
    { name: 'Odette Moreau', archetype: 'trapper', bio: 'Patient sommelier who lets hands breathe.', voice: 'elegant, wry, unhurried' },
    // more of the common types, so a Home game or a 9-seat table can seat them without running out of characters
    { name: 'Gus Abernathy', archetype: 'station', bio: 'Retired bus driver. Calls because folding feels like giving up.', voice: 'easygoing, talkative, stubborn' },
    { name: 'Rosa Delgado', archetype: 'station', bio: 'Nurse on her night off. Hates being bluffed, so she calls everything.', voice: 'friendly, suspicious, teasing' },
    { name: 'Marty Feld', archetype: 'station', bio: 'Car salesman who always wants to see what you had.', voice: 'chummy, curious, upbeat' },
    { name: 'Chloe Bennett', archetype: 'newbie', bio: 'Learned the rules on the drive over.', voice: 'eager, chatty, apologetic' },
    { name: 'Sam Adeyemi', archetype: 'newbie', bio: 'Plays online for fun. First time at a real table.', voice: 'polite, nervous, curious' },
    { name: 'Ravi Menon', archetype: 'newbie', bio: 'Engineer at his first home game. Still checks the hand-rankings card.', voice: 'earnest, careful, chatty' },
    { name: 'Margaret Ellis', archetype: 'rock', bio: 'Retired judge. Waits for a strong hand and doesn\'t apologize for it.', voice: 'dry, formal, unflappable' },
    { name: 'Doug Brenner', archetype: 'rock', bio: 'Dentist who treats his chips like his savings.', voice: 'mild, careful, dry humour' },
    { name: 'Yusuf Kaya', archetype: 'trapper', bio: 'Chess club regular. Checks his best hands and waits for you to bet.', voice: 'quiet, patient, faintly amused' }
  ];

  const TALK = {
    _: {
      win: ['Nice pot.', 'I\'ll take it.', 'Thank you kindly.'],
      lose: ['Well played.', 'Nice hand.', 'Ugh. Next one.'],
      bigBet: ['Let\'s make it interesting.', 'Your move.'],
      fold: ['Not this time.', 'I\'m out.'],
      allin: ['All in.', 'Everything in the middle.']
    },
    shark: {
      win: ['As expected.', 'Good result.', 'As planned.'], lose: ['Luck goes both ways.', 'Fair enough.', 'Well played.'],
      bigBet: ['Raise.', 'Let\'s see if you\'re serious.'], fold: ['Fold.', 'Not worth it.'], allin: ['I\'m all in.'],
      greet: ['Good luck, everyone.', 'Let\'s play.']
    },
    rock: {
      win: ['Patience pays.', 'Finally, good cards.', 'Told you I had it.'], lose: ['Oh dear.', 'That was unfortunate.', 'Back to waiting.'],
      bigBet: ['I\'ll... raise. Yes.', 'I have a hand this time.'], fold: ['Fold. Again.', 'Too expensive for me.', 'I\'ll wait for a better one.'],
      allin: ['I don\'t do this often. All in.'], greet: ['Evening. Don\'t mind me.']
    },
    station: {
      win: ['See? Gotta be in it to win it!', 'That last card loves me!', 'Knew I had to call!'], lose: ['Had to see it!', 'Worth a look.', 'Next time, baby.'],
      bigBet: ['I call. I always call.', 'Can\'t fold now!'], fold: ['Fine, fine, I fold. This time.'], allin: ['Why not? All in!'],
      greet: ['Deal \'em up! Who\'s hungry?']
    },
    maniac: {
      win: ['SEND IT!', 'Easy money!', 'Who wants some more?'], lose: ['Whatever, I\'ll win it back.', 'Lucky. Super lucky.', 'Time to buy more chips!'],
      bigBet: ['Raise! Obviously.', 'I bet the whole pot. Let\'s go.', 'You scared?'], fold: ['Ugh, boring. Fold.'], allin: ['ALL IN, baby!', 'Every chip in!'],
      greet: ['Let\'s go!']
    },
    lag: {
      win: ['Big bets work.', 'Thanks for the chips.', 'Smooth.'], lose: ['You got me there.', 'Nice call.', 'Respect.'],
      bigBet: ['Let\'s turn it up.', 'Raise. You sure about that hand?'], fold: ['I\'ll let you have that one.'], allin: ['All in. Think it over.'],
      greet: ['May the best guesser win.']
    },
    newbie: {
      win: ['Wait, I won? Awesome!', 'Is that good? It\'s good!', 'Beginner\'s luck!'], lose: ['Oh no.', 'I should have folded, huh?', 'Still learning!'],
      bigBet: ['I think I\'ll raise? Yes. Raise.', 'Is this a good hand? Raising!'], fold: ['I fold. I think that\'s right.'], allin: ['All in! Is that allowed? It is!'],
      greet: ['Hi! First time at a real table.']
    },
    trapper: {
      win: ['Gotcha.', 'Patience is a weapon.', 'Didn\'t see that coming, did you?'], lose: ['Clever.', 'The trick was on me.', 'Touché.'],
      bigBet: ['Raise.', 'Ah, now it gets interesting.'], fold: ['Another time.'], allin: ['All in. Your move.'],
      greet: ['Good evening. Shall we?']
    }
  };

  function talk(archetype, kind) {
    const a = TALK[archetype] || {}, list = (a[kind] && a[kind].length ? a[kind] : TALK._[kind]) || [];
    return list.length ? list[Math.floor(Math.random() * list.length)] : '';
  }

  // seeded random for stable avatars
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; }

  // Table temperament: one dial for the whole table. f scales each bot's raising, betting and bluffing;
  // g (gamble) scales bet sizes, all-in shoves and how lightly they call big bets;
  // w weights which kinds of players get seated when the table is a random mix.
  const AGGRO = [
    { id: 1, label: 'Gentle', f: 0.6, g: 0.85, desc: 'Lots of checking and calling, small raises, few bluffs, no wild players.',
      llm: 'Tonight the table is gentle and friendly: lean toward checking and calling, keep raises small, raise only with genuinely strong hands, and rarely bluff.',
      w: { station: 3, newbie: 3, rock: 2, trapper: 1, shark: 1, lag: 0, maniac: 0 } },
    { id: 2, label: 'Relaxed', f: 0.8, g: 0.92, desc: 'A little calmer than usual: fewer raises and bluffs.',
      llm: 'Tonight the table is relaxed: play a little less aggressively than you normally would.',
      w: { station: 2, newbie: 2, rock: 1.5, trapper: 1, shark: 1, lag: 0.4, maniac: 0.2 } },
    { id: 3, label: 'Normal', f: 1, g: 1, desc: 'Everyone plays their own style, with no push either way. A good default.',
      llm: '',
      w: { station: 1, newbie: 1, rock: 1, trapper: 1, shark: 1, lag: 1, maniac: 1 } },
    { id: 4, label: 'Tough', f: 1.2, g: 1.1, desc: 'Everyone raises and bets more often, with bigger bets, so you face big bets a lot.',
      llm: 'Tonight the table is tough: play more aggressively than you normally would — raise and bet more often, with slightly bigger bets.',
      w: { station: 0.5, newbie: 0.5, rock: 0.7, trapper: 1, shark: 1.5, lag: 1.5, maniac: 1 } },
    { id: 5, label: 'Wild', f: 1.4, g: 1.7, desc: 'Constant raises, bluffs and all-ins. Players go broke and buy back in often, and someone usually builds a huge stack.',
      llm: 'Tonight the table is wild: play far more aggressively than you normally would — raise and re-raise often, bet big (pot-sized or more), bluff more, go all in readily, and call big bets with weaker hands. You can rebuy if you bust, so you do not mind risking your stack.',
      w: { station: 0.3, newbie: 0.3, rock: 0.2, trapper: 0.8, shark: 1, lag: 2, maniac: 2 } }
  ];
  const aggro = lv => AGGRO[Math.max(1, Math.min(5, Math.round(lv || 3))) - 1];

  // How good the table is: who sits down, and at Pros, how well everyone plays.
  // Regulars is weighted like a real low-stakes casino game: mostly careful players and loose callers, a few strong ones, rarely a wild one.
  const SKILL = [
    { id: 'home', label: 'Home game', desc: 'Friends who call a lot and play too many hands. Bet your good hands and rarely bluff: they call too often for bluffs to work.',
      w: { station: 3, newbie: 3, rock: 1.5, trapper: 0.6, shark: 0.3, lag: 0.2, maniac: 0.3 } },
    { id: 'regulars', label: 'Casino regulars', desc: 'Like a real casino game: careful players, some loose callers, a few strong players, rarely a wild one.',
      w: { rock: 2, shark: 1.6, station: 1.4, newbie: 1.2, trapper: 0.8, lag: 0.7, maniac: 0.25 } },
    { id: 'pros', label: 'Pros', desc: 'The hardest table: only skilled players. They adapt to you, bluff in sensible amounts, call often enough that bluffing them rarely works, and give little away, though each has one small habit you can learn to spot. Breaking even here over many hands is a real achievement. The "How aggressive is the table?" setting moves pros less than other players: they stay close to their best play.',
      w: { shark: 1.3, lag: 1, trapper: 0.4 }, pro: true,
      llm: 'Everyone at this table is a strong professional, you included. Play at that level: hard to read, bluff in sensible amounts, call often enough that you cannot be bluffed off every hand, and adjust to how the others play.' }
  ];
  const skill = id => SKILL.find(s => s.id === id) || SKILL[1];

  function weighted(list, w) {
    const wt = c => (w && w[c.archetype] != null ? w[c.archetype] : 1);
    const tot = list.reduce((a, c) => a + wt(c), 0);
    if (tot <= 0) return list[Math.floor(Math.random() * list.length)];
    let r = Math.random() * tot;
    for (const c of list) { r -= wt(c); if (r < 0) return c; }
    return list[list.length - 1];
  }

  function pickTable(n, choice, level, skillId, tries) {
    // choice: array of archetype ids or 'mix'; level: table temperament 1..5; skillId: who sits down
    const A = aggro(level).w, K = skill(skillId).w, W = {};
    for (const k in ARCHETYPES) W[k] = (K[k] || 0) * (A[k] != null ? A[k] : 1); // a type the skill level leaves out never sits
    const out = [], used = new Set();
    for (let i = 0; i < n; i++) {
      let want = Array.isArray(choice) ? choice[i % choice.length] : null;
      if (want === 'random') want = null;
      const free = CHARACTERS.filter(p => !used.has(p.name));
      const same = want ? free.filter(p => p.archetype === want) : [];
      // once the characters this temperament favors are all seated, fill from any type the skill level allows
      const pool = free.filter(p => W[p.archetype] > 0), ok = free.filter(p => (K[p.archetype] || 0) > 0);
      const c = same.length ? same[Math.floor(Math.random() * same.length)] : pool.length ? weighted(pool, W) : ok.length ? ok[Math.floor(Math.random() * ok.length)] : weighted(free, W);
      used.add(c.name);
      out.push(c);
    }
    if (!Array.isArray(choice) && (tries || 0) < 20) { // ensure a mix of the types this table can seat
      const types = new Set(out.map(c => c.archetype)), avail = Object.keys(W).filter(k => W[k] > 0).length;
      if (types.size < Math.min(n, 3, avail)) return pickTable(n, choice, level, skillId, (tries || 0) + 1);
    }
    return out;
  }

  PK.Personas = { ARCHETYPES, CHARACTERS, TALK, AGGRO, aggro, SKILL, skill, talk, hash, seeded, pickTable };
})();
