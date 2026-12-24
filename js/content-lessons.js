/* Lessons for the No-Limit Texas Hold'em trainer.
   Each lesson: {id, title, level, minutes, summary, sections:[...]}
   Lessons are listed in teaching order (the stages in curriculum.js PATH); `level` is the stage number.
   Inline markup: [[glossary-id]] or [[glossary-id|shown text]], cards as {As} {Kd} {Th} {9c}.
   `summary` is shown as plain text, so it must not use markup or jargon.
   Section types: p, h, list, cards, tip, math, table, quiz, widget.
   Opening percentages quoted here match js/reads.js rfiPct (six players, 100 big blinds). */
window.PK = window.PK || {};
PK.LESSONS = [

  /* ======================= STAGE 1 · The basics ======================= */
  {
    id: "how-a-hand-works",
    title: "How a hand works",
    level: 1,
    minutes: 6,
    summary: "The forced bets, the four betting rounds, who acts when, your options, and how a pot is won.",
    sections: [
      { t: "p", html: "In [[hold-em|Texas Hold'em]] you get two private cards and share five face-up cards with everyone. You win the [[pot]] (all the chips bet) with the best five-card hand, or by being the last player in after everyone else folds." },
      { t: "h", text: "Blinds and hole cards" },
      { t: "p", html: "Before any cards are dealt, two players must bet, so there's always something to win. The player just left of the [[button|dealer button]] (a disc marking the dealer) puts in the [[small-blind|small blind]]; the next player puts in the [[big-blind|big blind]], twice as much. These forced bets, the [[blinds]], are usually 1 and 2 chips, written <b>1/2</b>." },
      { t: "p", html: "Then everyone gets two face-down [[hole-cards|hole cards]]." },
      { t: "widget", name: "flow" },
      { t: "h", text: "The four betting rounds" },
      { t: "p", html: "A hand has up to four [[betting-round|betting rounds]] (also called [[street|streets]]). In each round, every player still in gets a turn to act. Between rounds, the dealer turns up shared cards that everyone can use: the [[community-cards|community cards]], or the [[board|board]]." },
      { t: "list", items: [
        "<b>[[preflop|Preflop]]</b>: you have only your two cards. The first round of betting.",
        "<b>[[flop|Flop]]</b>: three shared cards at once, then a round of betting.",
        "<b>[[turn|Turn]]</b>: a fourth card, then a round of betting.",
        "<b>[[river|River]]</b>: the fifth card, then the last round of betting."
      ] },
      { t: "cards", hole: ["Ah", "Qh"], board: ["Kh", "7h", "2c", "Js", "9h"], caption: "You use your best five of seven cards: here {Ah} {Kh} {Qh} {9h} {7h}, an ace-high [[flush]] (five of one suit)." },
      { t: "h", text: "Who acts first" },
      { t: "p", html: "Turns pass <b>[[clockwise|clockwise]]</b> (to the left). The button moves one seat left each hand, so everyone takes turns paying the blinds. Who starts each round depends on whether there's a bet to answer:" },
      { t: "list", items: [
        "<b>Before the flop</b>, the two blinds count as the first bets, so the turn starts with the next player: the one just left of the big blind, called [[utg|under the gun (UTG)]]. It goes round the table and ends with the big blind.",
        "<b>On the flop, turn and river</b>, there are no forced bets, so the turn simply starts with the first player still in on the button's left and ends with the button."
      ] },
      { t: "widget", name: "seats" },
      { t: "tip", html: "Acting last means you see what everyone did before you decide: a bet usually means they like their hand, a check that they don't. The button acts last on the flop, turn and river, which makes it the best seat." },
      { t: "h", text: "Your options" },
      { t: "table", head: ["If…", "You can"], rows: [
        ["Nobody has bet this round", "[[check|Check]] (pass) or [[bet]] (put chips in)"],
        ["Someone has bet", "[[fold|Fold]] (give up the hand), [[call]] (match the bet) or [[raise]] (bet more)"],
        ["You can't cover the bet", "Call with all your chips: you're [[all-in]]"]
      ] },
      { t: "p", html: "A [[betting-round|betting round]] ends when everyone still in has acted and put in the same amount (or is all-in). If anyone raises, the turns go round again until everyone has called the raise or folded. Before the flop, if everyone just calls, the big blind still gets a turn. Their blind already matches what the others called, so they can check (add nothing) or raise." },
      { t: "h", text: "What no-limit means" },
      { t: "p", html: "In [[no-limit]] Hold'em you can bet anything from one big blind up to all your chips. The one rule is the [[min-raise|minimum raise]]: a raise must add at least as much as the last bet or raise that round." },
      { t: "math", title: "Minimum raises at blinds 1/2", lines: [
        "Preflop, the big blind of 2 is the bet to beat: smallest raise is to 4 (2 + 2)",
        "A raises to 6, adding 4: smallest re-raise (a raise on a raise) is to 10 (6 + 4)",
        "On the flop B bets 10: smallest raise is to 20 (10 + 10)"
      ], result: "'Raise to 10' means your total bet this round becomes 10, not 10 more on top." },
      { t: "h", text: "Showdown, all-in and side pots" },
      { t: "p", html: "Most hands end when everyone but one player folds. If two or more are left after the river, there's a [[showdown]]: everyone left shows their cards, the best hand wins, and exact ties [[split-pot|split the pot]]." },
      { t: "p", html: "A bet you can't afford never forces you out ([[table-stakes]]): you go all-in for what you have. You can then win from each player only as much as you put in. Their extra chips go into a [[side-pot|side pot]] that only the others can win." },
      { t: "math", title: "Side pot example", lines: [
        "Flop: A is all-in for 30. B raises to 100 and C calls.",
        "Main pot: 30 each from A, B and C = 90",
        "Side pot: 70 more each from B and C = 140"
      ], result: "A can win only the [[main-pot|main pot]] (plus chips from earlier rounds). B and C play for both." },
      { t: "quiz", q: "Blinds 1/2. A player raises to 8. What's the smallest legal re-raise?", options: ["Raise to 10", "Raise to 14", "Raise to 16"], answer: 1, explain: "The raise added 6 (from 2 to 8), so a re-raise must add at least 6: 8 + 6 = 14." },
      { t: "quiz", q: "Nobody has bet on the turn. Which can you <b>not</b> do?", options: ["Check", "Bet", "Call"], answer: 2, explain: "Calling means matching someone's bet, and nobody has bet. So your choices are to check (pass) or bet." },
      { t: "quiz", q: "Before the flop, the small blind folds and everyone else calls. Who acts first on the flop?", options: ["Under the gun", "The big blind", "The button"], answer: 1, explain: "The big blind. After the flop the turn starts with the first player still in on the [[button]]'s left. The small blind sits there but has folded, so it passes to the big blind, the next seat along. Under the gun goes first only [[preflop|before the flop]], when the blinds count as the first bets." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "hand-rankings",
    title: "Hand rankings",
    level: 1,
    minutes: 5,
    summary: "The ten kinds of hand, how to pick your best five of seven cards, and how ties are broken.",
    sections: [
      { t: "p", html: "At showdown, everyone makes their best five-card hand from their two [[hole-cards|hole cards]] and the five [[community-cards|community cards]]. Rarer hands rank higher. Every later lesson uses these [[hand-rankings|rankings]], so learn them first." },
      { t: "widget", name: "rankings" },
      { t: "table", head: ["Hand (best first)", "What it is", "Example", "Chance by river"], rows: [
        ["[[royal-flush|Royal flush]]", "A-K-Q-J-T, one suit", "{As} {Ks} {Qs} {Js} {Ts}", "0.003%"],
        ["[[straight-flush|Straight flush]]", "Five in a row, one suit", "{9h} {8h} {7h} {6h} {5h}", "0.03%"],
        ["[[quads|Four of a kind]]", "Four of one rank", "{Qs} {Qh} {Qd} {Qc} {7s}", "0.17%"],
        ["[[full-house|Full house]]", "Three of a kind plus a pair", "{Jc} {Jd} {Js} {4h} {4c}", "2.6%"],
        ["[[flush|Flush]]", "Five of one suit", "{Ad} {Jd} {8d} {6d} {2d}", "3.0%"],
        ["[[straight|Straight]]", "Five in a row", "{Ts} {9d} {8c} {7h} {6s}", "4.6%"],
        ["[[trips|Three of a kind]]", "Three of one rank", "{7s} {7h} {7d} {Kc} {2s}", "4.8%"],
        ["[[two-pair|Two pair]]", "Two different pairs", "{Ah} {Ac} {8s} {8d} {Qh}", "23.5%"],
        ["[[pair|One pair]]", "Two of one rank", "{Kh} {Ks} {9c} {6d} {3h}", "43.8%"],
        ["[[high-card|High card]]", "None of the above", "{Ad} {Qs} {9h} {5c} {3d}", "17.4%"]
      ] },
      { t: "tip", html: "The last column is how often you end with that hand after all seven cards. Rankings come from how rare each hand is with five cards. With seven cards, two pair turns up more often than high card, but it still ranks higher." },
      { t: "h", text: "Best five of seven" },
      { t: "p", html: "You always play exactly five cards, using both your hole cards, one, or none. Cards outside your best five don't count, not even for ties." },
      { t: "cards", hole: ["Kd", "Qc"], board: ["Kh", "Ks", "9d", "9c", "4s"], caption: "Your best five: {Kd} {Kh} {Ks} {9d} {9c}, kings full of nines. The {Qc} doesn't play." },
      { t: "h", text: "Kickers and ties" },
      { t: "p", html: "If two players have the same kind of hand, the higher pair wins, then the higher side cards, called [[kicker|kickers]]. If all five match, the pot is [[split-pot|split]]. <b>Suits never break ties.</b>" },
      { t: "cards", board: ["Ah", "Td", "7c", "4s", "2h"], caption: "{Ac} {Kd} against {As} {Qd}: both have a pair of aces, but the king [[kicker]] beats the queen." },
      { t: "h", text: "When the board plays" },
      { t: "p", html: "If your best five cards are all on the board, you're [[playing-the-board|playing the board]]. Everyone still in has those five too, so the best you can do is split the pot." },
      { t: "cards", board: ["Qs", "Jd", "Tc", "9h", "8s"], caption: "The board is a [[straight]]. {3c} {2d} plays the board and ties; {Kh} {4c} makes a higher straight and wins." },
      { t: "h", text: "Tricky spots" },
      { t: "list", items: [
        "An ace is high or low: A-K-Q-J-T ([[broadway]]) and 5-4-3-2-A (the [[wheel]]) count; Q-K-A-2-3 doesn't.",
        "A flush beats any straight, because five cards of one suit are rarer than five in a row.",
        "Full houses compare the three of a kind first: 8-8-8-2-2 beats 7-7-7-A-A.",
        "Two pair compares the higher pair, then the lower pair, then the fifth card.",
        "[[trips|Trips]] and a [[set]] are both three of a kind: trips use a pair on the board, a set uses a [[pocket-pair|pocket pair]] (a pair in your hand)."
      ] },
      { t: "quiz", q: "Board: {Th} {9h} {8c} {2h} {Kd}. You hold {Jc} {7d}; your opponent holds {Ah} {3h}. Who wins?", options: ["You, with a straight", "Your opponent, with a flush", "Split pot"], answer: 1, explain: "You have J-T-9-8-7, a [[straight]]. They have five hearts, {Ah} {Th} {9h} {3h} {2h}, a [[flush]]. A flush beats any straight because it's rarer, so their small hearts still win." },
      { t: "quiz", q: "Board: {Kc} {Kd} {8s} {5h} {2c}. Player A holds {As} {Jd}; Player B holds {Qh} {Jh}. Who wins?", options: ["Player A", "Player B", "Split pot"], answer: 0, explain: "Both have the board's kings, so kickers decide: A's ace beats B's queen." },
      { t: "quiz", q: "Board: {9s} {9d} {6c} {6h} {Ad}. Player A holds {Kc} {Qc}; Player B holds {Jh} {Td}. Who wins?", options: ["Player A", "Player B", "Split pot"], answer: 2, explain: "Neither hand improves the board's 9-9-6-6-A, so both [[playing-the-board|play the board]] and split." },
      { t: "quiz", q: "You hold {Ah} {5h}. The board is {Kh} {9h} {3h} {Kd} {9c}. Your opponent holds {9d} {2s}. Who wins?", options: ["You, with the ace-high flush", "Your opponent, with a full house", "Split pot"], answer: 1, explain: "They have 9-9-9-K-K, a [[full-house|full house]], which beats your [[flush]]. A paired board makes full houses possible." }
    ]
  },

  /* ============== STAGE 2 · Position & starting hands ============== */
  {
    id: "position",
    title: "Position: why your seat matters",
    level: 2,
    minutes: 5,
    summary: "Acting last is a big advantage, so your seat should change which hands you play.",
    sections: [
      { t: "p", html: "Your [[position]] is your seat compared with the [[button]]. It sets when you act, and acting last means seeing what everyone else did first." },
      { t: "h", text: "The six seats" },
      { t: "p", html: "Lessons and drills use six players, a [[six-max|6-max]] table. Each seat is named by where it sits from the button, so when the button moves, the names move with it." },
      { t: "widget", name: "seats" },
      { t: "h", text: "Seat names at six players" },
      { t: "table", head: ["Seat", "Name", "Acts before the flop", "Still to act after you (before the flop)"], rows: [
        ["[[utg|UTG]]", "Under the gun", "1st", "5"],
        ["[[hijack|HJ]]", "Hijack (some say MP, for middle position)", "2nd", "4"],
        ["[[cutoff|CO]]", "Cutoff", "3rd", "3"],
        ["[[btn|BTN]]", "Button", "4th; last after the flop", "2"],
        ["[[sb|SB]]", "Small blind", "5th; first after the flop", "1"],
        ["[[bb|BB]]", "Big blind", "6th (last); second after the flop", "0"]
      ] },
      { t: "p", html: "Players <b>behind you</b> are the ones still to act after you in this round. The count changes between rounds: the button has 2 behind before the flop (the two blinds), but none on the flop, turn and river, where it acts last." },
      { t: "h", text: "'Folded to you'" },
      { t: "p", html: "<b>[[folded-to|Folded to you]]</b> means everyone before you folded, so you're first to put chips in by choice (the blinds don't count). Raising then is called <b>opening</b> (an [[open-raise|open-raise]]). The seat advice in these lessons is about which hands to open in this spot." },
      { t: "h", text: "Why acting last wins money" },
      { t: "list", items: [
        "<b>You see what they do first.</b> A check often means weakness; a bet often means strength.",
        "<b>You can keep the pot small.</b> If they check, you can check too, and the next card comes without anyone paying more ([[pot-control|pot control]]).",
        "<b>Bluffs (bets with weak hands) work more often.</b> A player who checks to you is often weak, so they often fold to your bet and you take the pot.",
        "<b>Strong hands win bigger pots.</b> If they bet, you can raise to build the pot; if they check, you can bet an amount you think they'll call."
      ] },
      { t: "p", html: "Acting after your opponent on the flop, turn and river is being [[in-position|in position]]; acting before is [[out-of-position|out of position]]. The [[btn|button]] acts last after the flop, the best seat; the blinds act first, the worst." },
      { t: "h", text: "Why earlier seats play fewer hands" },
      { t: "math", title: "How likely is a big hand among the players still to act?", lines: [
        "Call a 'big hand' one of the best 10 hands in every 100 (big pairs, A-K, A-Q and the like). Each player is dealt one about 1 time in 10.",
        "Each player misses 9 times in 10, so the chance at least one of k players has one: 1 − 0.9<sup>k</sup>",
        "Under the gun, 5 still to act: 41%, about 2 in 5",
        "Hijack, 4 still to act: 34%, about 1 in 3",
        "Cutoff, 3: 27%   ·   Button, 2: 19%   ·   Small blind, 1: 10%"
      ], result: "It works like a raffle: the more tickets still to be drawn, the likelier one of them wins. So the more players still to act, the likelier one holds a big hand that beats yours, and early seats need stronger hands. Most of those players will also act after you on the flop, turn and river." },
      { t: "h", text: "At a full 9-player table" },
      { t: "p", html: "A [[full-ring|full ring]] table of 9 adds three seats at the front: [[utg|UTG]], [[utg1|UTG+1]], UTG+2, [[lojack|lojack]], [[hijack|hijack]], [[cutoff|cutoff]], button, small blind, big blind. The groups are [[early-position|early position]] (UTG to UTG+2), [[middle-position|middle position]] (lojack, hijack), [[late-position|late position]] (cutoff, button) and the blinds." },
      { t: "widget", name: "positions" },
      { t: "p", html: "You play every seat once per [[orbit]] (one trip of the button round the table)." },
      { t: "cards", hole: ["Qc", "Td"], caption: "{Qc} {Td}: fold it [[utg|under the gun]], where five players still act after you and there's about a 2 in 5 chance one holds a big hand like A-Q or K-Q that beats it. Raise it from the [[cutoff]] (three players left) or the [[btn|button]] (two left, and last to act on the flop)." },
      { t: "quiz", q: "Nine players; you're in the [[lojack]]. How many players act after you before the flop?", options: ["3", "5", "6"], answer: 1, explain: "5: the hijack, cutoff, button, small blind and big blind. The two blinds still count as players behind you before the flop: their forced bets are the first bets, so they act last in that round." },
      { t: "quiz", q: "Six players. The button folds before the flop; the cutoff, small blind and big blind see the flop. Who acts last on the flop?", options: ["The big blind", "The cutoff", "The small blind"], answer: 1, explain: "The cutoff. After the flop the turn starts with the first player still in on the button's left and goes round the table: small blind, big blind, cutoff. The button would normally go last, but it folded, so the last turn falls to the cutoff, the seat just before it." },
      { t: "quiz", q: "The button raises, the small blind folds, and you call from the big blind. After the flop, who acts first?", options: ["You", "The button", "Whoever raised before the flop, always"], answer: 0, explain: "With the small blind gone, you're the first player still in on the button's left, so you act first on every round after the flop: [[out-of-position|out of position]]. The button sees what you do each time before deciding." },
      { t: "quiz", q: "Nine players; you're UTG+1, with seven players still to act. About how likely is it that at least one of them holds a big hand?", options: ["About 1 in 5", "About 1 in 3", "About 1 in 2"], answer: 2, explain: "Each player misses a big hand 9 times in 10, so all seven miss about 48% of the time (0.9 multiplied by itself seven times). At least one has one the other 52%, about 1 in 2. That's why full tables open even fewer hands from the [[early-position|early seats]]." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "starting-hands",
    title: "Starting hands",
    level: 2,
    minutes: 8,
    summary: "Which two-card hands are worth playing from each seat, and why.",
    sections: [
      { t: "p", html: "Choosing [[starting-hand|starting hands]] (your two hole cards) is the first skill to learn. Good players fold about three hands in four before the flop. Folding costs nothing, while a weak hand that keeps playing is often second best when the chips go in, and those losses add up." },
      { t: "h", text: "What makes a hand good?" },
      { t: "list", items: [
        "<b>High cards</b> make high pairs, which beat lower pairs. Aces and kings are worth most.",
        "<b>Pairs</b>: a [[pocket-pair|pocket pair]] (two of a rank) is already a pair, and 1 flop in 8.5 makes it three of a kind, a [[set]].",
        "<b>[[suited|Suited]] cards</b> can make a [[flush]]. That adds only a few wins in every 100, but gives you more ways to keep playing after the flop.",
        "<b>Connected cards</b> ([[connectors]]) like {9s} {8s} make straights in several ways."
      ] },
      { t: "h", text: "Hand shorthand" },
      { t: "p", html: "There are 169 starting hands: 13 pairs, 78 suited and 78 [[offsuit]] (different suits). 'AKs' is suited, 'AKo' offsuit, 'AK' either, and T is ten. <b>+</b> means 'and better': '77+' is sevens up to aces, 'AJs+' is AJs, AQs and AKs." },
      { t: "table", head: ["Being dealt…", "Chance", "About"], rows: [
        ["Any pocket pair", "5.88%", "1 in 17"],
        ["A specific pair, e.g. AA", "0.45%", "1 in 221"],
        ["AA or KK", "0.90%", "1 in 111"],
        ["A-K, suited or offsuit", "1.21%", "1 in 83"],
        ["Any two suited cards", "23.5%", "About 1 in 4"],
        ["A [[premium-hand|premium hand]] (JJ+, AK)", "3.0%", "1 in 33"]
      ] },
      { t: "math", title: "Where 1 in 17 comes from", lines: [
        "Two-card hands: 52 × 51 ÷ 2 = 1,326",
        "Pairs: 13 ranks × 6 suit pairings = 78",
        "78 ÷ 1,326 = 5.88%, about 1 in 17"
      ], result: "One specific pair, like aces: 6 ÷ 1,326, or 1 in 221." },
      { t: "h", text: "Dominated hands" },
      { t: "p", html: "A hand is [[dominated]] when a better hand shares one of its cards. {Ac} {Jd} against {As} {Kh}: an ace pairs you both, the king [[kicker]] wins, and A-J wins only about 1 time in 4. That's why A-J, K-J and Q-J offsuit are folds or close calls from early seats: when a player still to act calls or re-raises, they often hold A-K, A-Q or K-Q." },
      { t: "cards", hole: ["Ac", "Jd"], caption: "{Ac} {Jd} looks strong, but a player who raised from an early seat often holds A-K or A-Q, which [[dominated|dominate]] it." },
      { t: "h", text: "What 'top X%' means" },
      { t: "p", html: "Line up every hand you could be dealt, best to worst (by how often it wins, with a small bonus for pairs, suited and connected cards). The <b>[[top-percent|top 21%]]</b> is the best 21 in every 100, about 1 hand in 5. 'Open the top 21% from the hijack' means raise only those there." },
      { t: "h", text: "Hands weaker than they look" },
      { t: "list", items: [
        "<b>Suited</b>: two cards of one suit make a flush only about 1 time in 16. {Th} {4h} is still only top 47%: a fold from every seat but a close call on the button.",
        "<b>Any ace</b>: if you and an opponent both pair the ace, the bigger second card wins. {As} {4c} often loses to A-J or A-K.",
        "<b>Connected</b>: cards like 9-8 make a straight only about 1 time in 11.",
        "<b>Small pairs</b>: 2-2 usually needs to flop three of a kind (about 1 flop in 8.5). Otherwise the board almost always shows a card higher than your pair, and anyone who pairs that card beats you."
      ] },
      { t: "p", html: "Hands just above or below a seat's limit, like a top-23% hand where the limit is the top 21%, are close calls: raising them wins about as much as folding, so either is fine. The chart shades them lighter." },
      { t: "h", text: "Why the percentage grows seat by seat" },
      { t: "p", html: "Each seat further round the table has fewer players still to act, so less chance one of them holds a big hand: about 2 in 5 [[utg|under the gun (UTG)]], with five still to act, but 1 in 5 on the [[btn|button (BTN)]], with two. A weaker hand is fine when it's less likely to run into a better one. Later seats also act after more players on the flop, turn and river, so each seat can open more hands than the one before." },
      { t: "widget", name: "handChart" },
      { t: "h", text: "What to open from each seat (six players)" },
      { t: "p", html: "These are the lines the coach and drills use: six players, each starting with 100 big blinds of chips. When it's [[folded-to|folded to you]], raise the hands the chart lights up for your seat and fold the rest. The lists below show each seat's main hands; the chart shows every one." },
      { t: "list", items: [
        "<b>[[utg|Under the gun]] (UTG)</b>, 5 still to act: <b>top 15%</b>, about 1 hand in 7. 55+, AK, AQ, KQ, ATs+, KTs+, QTs+, JTs. Close calls: 44, AJo, KJo, QJo, A9s, A5s.",
        "<b>[[hijack|Hijack]] (HJ)</b>, 4 still to act: <b>top 21%</b>, about 1 in 5. One fewer player who might hold a big hand, so add 44, A9s, K9s, T9s, AJo, KJo, QJo. Close calls: 33, ATo, JTo, QTo.",
        "<b>[[cutoff|Cutoff]] (CO)</b>, 3 still to act: <b>top 28%</b>, just over 1 in 4. Add 33, all suited aces, K8s, 98s, ATo, KTo, QTo, JTo. Close calls: 22, 87s, T9o, A9o.",
        "<b>[[btn|Button]] (BTN)</b>, 2 still to act, and last on the flop, turn and river: <b>top 45%</b>, nearly half. All pairs and suited kings, [[suited-connectors|suited connectors]] like 76s, 65s, 54s, plus A7o, K9o, Q9o, J9o, T9o. Close calls: A5o, K8o, A4o, 64s.",
        "<b>[[sb|Small blind]] (SB)</b>, 1 still to act: <b>top 38%</b>, about 2 in 5, tighter than the button because you act first after the flop. All pairs, suited aces and kings, 76s, A9o, A8o, Q9o, J9o, T9o. Close calls: K9o, 65s, A7o.",
        "<b>[[bb|Big blind]] (BB)</b>, facing a raise: you've already paid 1 big blind, so calling is cheap. Call small raises with many hands, especially suited and connected ones ([[blind-defense|defending your blind]]). At 1/2, if the button raises to 5 and the small blind folds, you call 3 more for a shot at the 8 already in, so you need to win only a little over 1 time in 4 to break even.",
        "<b>After someone raises</b>: re-raise (a [[three-bet|3-bet]]) with about the best 5%: 99+, AK, AQs, KQs. Call with the next few, such as 66-88, AQo, AJs and KJs, and a few more when you'll act after the raiser or they raised from a late seat; fold the rest, including small pairs when you'd act first. A raiser usually holds a good hand, so it takes a better one to play back; the betting lesson explains more."
      ] },
      { t: "p", html: "<i>Full tables play tighter.</i> With seven or more players, under the gun has six or more players still to act, about an even chance one holds a big hand. So this app opens only the top 11% there (about 1 hand in 9), and the next few early seats open only 13–17%." },
      { t: "tip", html: "When it's folded to you, raise or fold; don't just call the big blind ([[limp|limping]]). If everyone folds to your raise, the hand ends and you take the blinds' chips. If someone calls, your raise has told them you're strong, so a bet on the flop often makes them fold." },
      { t: "quiz", q: "Six players. A hand ranks top 35%. It's folded to you. In which seat does it first become a clear raise?", options: ["The cutoff", "The button", "The small blind"], answer: 1, explain: "The button. Top 35% means about 35 in 100 hands are this good or better, roughly 1 in 3. The cutoff opens only the best 28, so this hand is too weak there; the button opens the best 45, so it's comfortably in. A smaller number means a stronger hand." },
      { t: "quiz", q: "Which hands does 'KTs+' include?", options: ["KTs, KJs and KQs", "KTs and every suited king below it", "Any king with a ten or better, suited or not"], answer: 0, explain: "The + raises the second card one step at a time (T, then J, then Q) until it's just below the king, and the s keeps them all suited." },
      { t: "quiz", q: "All-in against one random hand, about how much more often does {Kh} {Jh} win than {Kc} {Jd}?", options: ["About 2 or 3 more times in 100", "About 15 more times in 100", "About twice as often"], answer: 0, explain: "About 2 or 3 more times in 100 (63% against 60%). Two [[suited]] cards make a flush only about 1 time in 16, and some of those hands would have won anyway. It helps, but being suited doesn't make a weak hand worth playing." },
      { t: "quiz", q: "You play 120 hands. About how many times should you expect a pocket pair?", options: ["About 2", "About 7", "About 20"], answer: 1, explain: "A pair comes about 1 hand in 17 (78 of the 1,326 possible two-card hands), and 120 ÷ 17 ≈ 7. Pocket aces alone come only 1 hand in 221, so you may not see them at all." },
      { t: "quiz", q: "Six players; you're under the gun. Which hand do you fold?", options: ["{7s} {7d}", "{Js} {Ts}", "{Qh} {Tc}"], answer: 2, explain: "Fold Q-T offsuit. It's about the top 21%, roughly 1 hand in 5, but under the gun you open only the best 1 in 7, because five players still act after you. When one of them plays back, they often hold A-Q, K-Q or Q-J, which [[dominated|dominate]] it. 7-7 and J-T suited are both on the under-the-gun list." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "betting-basics",
    title: "Betting basics: why and how much",
    level: 2,
    minutes: 7,
    summary: "The three reasons to bet, and how much to bet when you raise first, re-raise, or bet again on the flop.",
    sections: [
      { t: "p", html: "Before you bet, know what you want to happen. There are three good reasons:" },
      { t: "list", items: [
        "<b>Value</b>: you think you have the best hand and want worse hands to call, so you win more chips. That's a [[value-bet|value bet]].",
        "<b>Bluff</b>: you probably have the worse hand and want better hands to fold. That's a [[bluff]]. With a [[draw|draw]] (a hand one card from strong, like four cards of one suit), it's a [[semi-bluff]]: if they call, you can still win by hitting your card.",
        "<b>[[protection|Protection]]</b>: you probably have the best hand, but many cards still to come could give someone a better hand. A bet makes players hoping for those cards pay, or fold. So protection is an extra reason to bet a good hand, never a reason on its own to bet a weak one."
      ] },
      { t: "tip", html: "If none of the three fits, check or fold. 'Betting to see where I'm at' tells you nothing: worse hands fold, and only better hands call." },
      { t: "h", text: "Opening the pot" },
      { t: "p", html: "When it's [[folded-to|folded to you]], [[open-raise|open with a raise]] to 2.5–3 [[bb-unit|big blinds (bb)]], 5–6 chips at 1/2: enough to stop the blinds calling cheaply with weak hands, yet small enough that you lose little if someone re-raises and you fold." },
      { t: "p", html: "After [[limp|limpers]] (players who just called the big blind), add 1 bb for each. Don't limp yourself: it lets the blinds in cheaply, and a call can't make anyone fold, so you can't take the pot before the flop." },
      { t: "math", title: "Open sizes at blinds 1/2", lines: [
        "Folded to you: raise to 5–6",
        "One limper: raise to 8 (3 bb + 1)",
        "Two limpers: raise to 10 (3 bb + 2)"
      ], result: "Each limper has already put in 1 bb, so a small raise would give them a cheap price to call. Adding 1 bb each keeps calling expensive, and fewer callers means fewer chances someone beats you." },
      { t: "h", text: "Re-raises (3-bets)" },
      { t: "p", html: "A re-raise before the flop is a [[three-bet|3-bet]]: the big blind is bet 1, the open bet 2, the re-raise bet 3. Re-raise that and it's a [[four-bet|4-bet]]." },
      { t: "p", html: "3-bet to about 3 times the open [[in-position|in position]] (acting after the raiser later), and 4 times [[out-of-position|out of position]] (acting first, as from the blinds). Acting first on every later round makes a hand harder to play, so you charge more: the raiser pays more for the better seat, or folds and leaves you the pot." },
      { t: "math", title: "3-bet sizing", lines: [
        "They open to 6.",
        "On the button (BTN), last after the flop: 3 × 6 = 3-bet to 18",
        "In the big blind (BB), first after the flop: 4 × 6 = 3-bet to 24"
      ], result: "If you just call, pick hands that can turn into big hands on the flop, like pairs and suited cards." },
      { t: "h", text: "Which hands to re-raise, and which to call" },
      { t: "p", html: "To start: 3-bet QQ+ and A-K, call with smaller pairs and strong suited high cards, and fold the rest. QQ+ and A-K beat most hands a raiser holds, so get chips in now. A small pair usually wins big only by flopping a [[set]] (1 time in 8.5), so see the flop cheaply; when it does, opponents rarely suspect it, so they pay you." },
      { t: "h", text: "Continuation bets" },
      { t: "p", html: "Raised before the flop? You'll often bet the flop too: a [[c-bet|continuation bet]] (c-bet). Two unpaired cards fail to pair the flop about 2 times in 3, your opponent's included, and your raise said 'strong', so they often fold to a bet. Sizes run from ⅓ to ¾ of the pot." },
      { t: "p", html: "Bet small (⅓ pot) on [[dry-board|dry boards]]: ranks far apart and mixed suits, so the caller rarely paired or got close to a straight or flush. Bet bigger (⅔–¾ pot) on [[wet-board|wet boards]]: close ranks or shared suits, so many hands are one card from a straight or flush; make them pay to see the next card." },
      { t: "cards", board: ["Ks", "7d", "2c"], caption: "Dry: far apart, three suits. It rarely helps the caller, so bet small." },
      { t: "cards", board: ["Jh", "Th", "8c"], caption: "Wet: straight and flush draws everywhere, so the caller often has a piece of it. Bet bigger with strong hands; check more weak ones." },
      { t: "h", text: "How much to bet with a strong hand" },
      { t: "p", html: "Bet the most that a worse hand will still call. Against a [[calling-station|calling station]] (who calls far too often), that's big; against a cautious player, smaller. Bigger bets also mean the caller must win more often to make calling pay ([[bet-sizing|bet sizing]])." },
      { t: "table", head: ["Bet size", "In a 30-chip pot", "Caller needs to win"], rows: [
        ["⅓ pot", "10", "20%"],
        ["½ pot", "15", "25%"],
        ["⅔ pot", "20", "29%"],
        ["Pot", "30", "33%"]
      ] },
      { t: "math", title: "Where 'caller needs to win' comes from", lines: [
        "½ pot, 15 into 30: the caller risks 15 to win 45.",
        "One win (+45) covers three losing calls (3 × 15), so they need 1 win in 4: 25%.",
        "As a formula: bet ÷ (pot + 2 × bet) = 15 ÷ 60"
      ], result: "Win more often than that and calling makes money. Stage 3 (pot odds) makes this a habit." },
      { t: "quiz", q: "Blinds 1/2, three limpers. You raise with {Ad} {Qd}. What size?", options: ["Raise to 6", "Raise to 12", "Raise to 30"], answer: 1, explain: "Start at 3 big blinds (6) and add 1 big blind (2) for each limper: 6 + 6 = 12. Each limper has already put in 2, so a raise to 6 would let them all call cheaply." },
      { t: "quiz", q: "You're in the big blind (BB); the button (BTN) opens to 5. Which 3-bet size fits?", options: ["To 10", "To 20", "To 50"], answer: 1, explain: "From the big blind you'll act first on every round after the flop, so make it about 4 times the open: 4 × 5 = 20. The bigger price makes the button pay more for acting last, or fold." },
      { t: "quiz", q: "You raised with {Ac} {Kd} and the big blind called. The flop is {Qs} {7d} {2c} and they check. What do you do?", options: ["Bet about ⅓ of the pot", "Bet the whole pot", "Check and give up"], answer: 0, explain: "Bet small. Their two cards miss this flop about 2 times in 3 as well, and your raise said 'strong', so they'll often fold and leave you the pot. On a dry board few hands can call even a small bet, so betting the whole pot risks more without making many more hands fold." }
    ]
  },

  /* ======================= STAGE 3 · Odds & outs ======================= */
  {
    id: "outs-and-draws",
    title: "Outs and draws",
    level: 3,
    minutes: 5,
    summary: "Count the cards that win you the hand, and turn that count into a percentage in your head.",
    sections: [
      { t: "p", html: "A [[draw]] needs one more good card. Your [[outs]] are the unseen cards that would give you the likely best hand: count the cards that complete it (each suit has 13, each rank 4) and take away those you can see. On the flop 47 cards are unseen (52 minus your 2 and the board's 3); on the turn, 46." },
      { t: "cards", hole: ["Ah", "9h"], board: ["Kh", "7h", "2c"], caption: "[[flush-draw|Flush draw]]: 13 hearts minus the 4 you see = <b>9 outs</b>." },
      { t: "cards", hole: ["9c", "8d"], board: ["7s", "6h", "2d"], caption: "[[open-ended|Open-ended straight draw]] (open at both ends): any ten or five, 4 + 4 = <b>8 outs</b>." },
      { t: "cards", hole: ["9c", "8d"], board: ["Qs", "Th", "3d"], caption: "[[gutshot|Gutshot]] (a straight missing a middle card): only a jack fills it, <b>4 outs</b>." },
      { t: "cards", hole: ["Ah", "Kc"], board: ["9s", "6d", "2c"], caption: "Two [[overcards]] (both higher than the board): any of three aces or three kings makes [[top-pair|top pair]] (pairing the highest board card). <b>6 outs</b>, though top pair can still lose." },
      { t: "table", head: ["Draw (outs)", "Hit on the next card", "Hit by the river"], rows: [
        ["Gutshot (4)", "8.5%", "16.5%"],
        ["Two overcards (6)", "12.8%", "24.1%"],
        ["Open-ended straight (8)", "17.0%", "31.5%"],
        ["Flush draw (9)", "19.1%", "35.0%"],
        ["Flush draw + gutshot (12)", "25.5%", "45.0%"],
        ["Flush draw + open-ender (15)", "31.9%", "54.1%"]
      ] },
      { t: "p", html: "These are from the flop. From the turn, with one card left, divide outs by 46: a flush draw is 9 ÷ 46 = 19.6%, about 1 in 5." },
      { t: "h", text: "Combo draws" },
      { t: "p", html: "A [[combo-draw|combo draw]] is two draws at once. A card that completes both counts once." },
      { t: "cards", hole: ["8h", "7h"], board: ["9h", "6h", "2c"], caption: "9 hearts, plus the 6 tens and fives that aren't hearts = <b>15 outs</b>: about 54% with two cards to come, so you win more often than not, even against a pair." },
      { t: "h", text: "Discounting outs" },
      { t: "p", html: "[[dirty-outs|Dirty outs]] complete your hand but may give someone a better one: a straight card that's also a third heart, or one that pairs the board when a [[full-house|full house]] is possible. Count them as half an out or none. [[overcards|Overcard]] outs are shaky too, since top pair doesn't always win." },
      { t: "h", text: "The rule of 2 and 4" },
      { t: "p", html: "No need to memorize the table. With one card to come, outs × 2 is roughly your chance; with two to come (seeing both turn and river), outs × 4. That's the [[rule-of-2-and-4|rule of 2 and 4]]." },
      { t: "math", title: "Why it works", lines: [
        "Each out is 1 of about 47 unseen cards: about a 2% chance per card.",
        "One card to come: outs × 2%. Two cards: two tries, roughly double, outs × 4%."
      ], result: "The two tries overlap (sometimes both cards are outs, but you need only one), so × 4 runs high with lots of outs." },
      { t: "math", title: "Rule of 2 and 4 vs the exact numbers", lines: [
        "Flush draw (9): 9 × 4 = 36% (exact 35%); next card 9 × 2 = 18% (exact 19–20%)",
        "Open-ender (8): 8 × 4 = 32% (exact 31.5%)",
        "Gutshot (4): 4 × 4 = 16% (exact 16.5%)"
      ], result: "Close enough to decide with. Above 8 outs, subtract (outs − 8) from the × 4 figure: 15 outs is 60 − 7 = 53% (exact 54%)." },
      { t: "tip", html: "Use × 4 only when you'll surely see both cards, as when you're all-in on the flop. Facing a bet on each card, use × 2: you pay one card at a time." },
      { t: "widget", name: "outs" },
      { t: "quiz", q: "{Qs} {Js} on a {Ks} {7s} {2d} flop. How many flush outs?", options: ["8", "9", "13"], answer: 1, explain: "13 spades minus the 4 you can see (your two and the two on the board) = 9." },
      { t: "quiz", q: "On the turn you have an open-ended straight draw. Roughly how often do you hit on the river?", options: ["About 8%", "About 17%", "About 32%"], answer: 1, explain: "8 outs × 2 ≈ 16% (exactly 8 ÷ 46 = 17%). 32% is from the flop, with two cards to come." },
      { t: "quiz", q: "{Th} {9h} on a {Jh} {8c} {2h} flop. How many outs to a straight or flush?", options: ["12", "15", "17"], answer: 1, explain: "9 hearts plus 8 queens and sevens, minus the {Qh} and {7h} already counted: 9 + 6 = 15." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "pot-odds",
    title: "Pot odds",
    level: 3,
    minutes: 5,
    summary: "Compare the price of a call with what you can win, and turn it into the win percentage you need.",
    sections: [
      { t: "p", html: "[[pot-odds|Pot odds]] tell you whether a call is worth it, by comparing what you pay with what you can win." },
      { t: "h", text: "Pot odds as a ratio" },
      { t: "p", html: "Compare the whole [[pot]], their [[bet]] included, with your [[call]]. Pot 60 and they bet 20: the pot is now 80, and you call 20. You're getting 80 to 20, or 4 to 1." },
      { t: "h", text: "Pot odds as a percentage" },
      { t: "p", html: "Percentages are easier, because you can compare them directly with how often your hand wins. Your [[equity]] is how often you'd win if all the cards were dealt out. Your [[required-equity|required equity]] is how often you must win to break even: your call ÷ the whole pot after you call. (See [[odds-vs-percent|odds vs. percentages]].)" },
      { t: "math", title: "The formula", lines: [
        "Required equity = your call ÷ (pot including their bet + your call)"
      ], result: "If your equity is higher than this, calling makes money in the long run." },
      { t: "math", title: "Why the formula works", lines: [
        "Pot 60. They bet 30 and you call 30: the final pot is 120.",
        "Make this call 4 times and it costs 4 × 30 = 120.",
        "Win once and you collect 120: exactly what the four calls cost."
      ], result: "So 1 win in 4 breaks even: 30 ÷ 120 = 25%, your call ÷ the final pot." },
      { t: "math", title: "Example 1: a ⅓-pot bet", lines: [
        "Pot 60, they bet 20: call 20 to win 80. 20 ÷ (80 + 20) = 20%"
      ], result: "You need <b>20%</b>, 1 time in 5." },
      { t: "math", title: "Example 2: a pot-size bet", lines: [
        "Pot 40, they bet 40: call 40 to win 80. 40 ÷ (80 + 40) = 33%"
      ], result: "You need <b>33%</b>, 1 time in 3." },
      { t: "math", title: "Example 3: a bet of twice the pot", lines: [
        "Pot 50, they bet 100: call 100 to win 150. 100 ÷ (150 + 100) = 40%"
      ], result: "An [[overbet]] (bigger than the pot) of 2× pot needs <b>40%</b>, 2 times in 5." },
      { t: "table", head: ["Bet size", "Pot odds", "Required equity"], rows: [
        ["¼ pot", "5 to 1", "17%"],
        ["⅓ pot", "4 to 1", "20%"],
        ["½ pot", "3 to 1", "25%"],
        ["⅔ pot", "2.5 to 1", "29%"],
        ["¾ pot", "2.33 to 1", "30%"],
        ["Pot", "2 to 1", "33%"],
        ["2× pot", "1.5 to 1", "40%"]
      ] },
      { t: "h", text: "Comparing with your equity" },
      { t: "math", title: "Example 4: call with a flush draw?", lines: [
        "Turn. Pot 100, they bet 50. You have a [[flush-draw|flush draw]].",
        "You need 50 ÷ 200 = 25%. You have 9 ÷ 46 = 19.6%."
      ], result: "Fold, unless you'll win enough extra chips on later bets when you hit ([[implied-odds|implied odds]])." },
      { t: "math", title: "Example 5: the same draw against a small bet", lines: [
        "Turn. Pot 100, they bet 25.",
        "You need 25 ÷ 150 = 17%. You have 19.6%."
      ], result: "<b>Call</b>: a small bet makes calling with a draw cheap enough." },
      { t: "tip", html: "Three numbers cover most bets: half pot needs 25%, pot-size 33%, twice the pot 40%. Compare them with your [[outs]] × 2, or × 4 when all-in on the flop." },
      { t: "widget", name: "potOdds" },
      { t: "quiz", q: "Pot 45; they bet 30. What equity do you need to call?", options: ["20%", "29%", "40%"], answer: 1, explain: "Calling 30 lets you win the 75 in the middle (the 45 pot plus their 30). 30 ÷ (75 + 30) = 29%, so you must win about 2 times in 7." },
      { t: "quiz", q: "Turn: pot 80, they bet 80. Your open-ended draw hits about 17%. What do you do?", options: ["Call: 17% is enough against this bet", "Fold: you need 33%", "Fold: you need 50%"], answer: 1, explain: "You call 80 to win 160 (the 80 pot plus their 80): 80 ÷ (160 + 80) = 33%. Your draw hits about half that often, so fold. The 50% guess forgets that a win also collects the 80 that was in the pot before the bet." },
      { t: "quiz", q: "River: pot 90, they bet 30. You think you win 1 time in 4. What do you do?", options: ["Call: 25% is more than the 20% you need", "Fold: 25% is less than 50%", "Fold: you need 33%"], answer: 0, explain: "Calling 30 wins the 120 in the middle: 30 ÷ (120 + 30) = 20%. Winning 1 time in 4 is 25%, more than you need, so the call makes money over time." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "probability-cheatsheet",
    title: "Probability cheat sheet",
    level: 3,
    minutes: 5,
    summary: "The main Hold'em numbers in one place: starting hands, flops, draws, all-in matchups and bet sizes.",
    sections: [
      { t: "p", html: "Come back to these as you play. Each chance is shown as a percentage and as [[odds-vs-percent|odds]]: '3 to 1 against' means it misses 3 times for every 1 time it hits (25%)." },
      { t: "h", text: "Starting hands" },
      { t: "table", head: ["Being dealt…", "Chance", "Odds"], rows: [
        ["Any [[pocket-pair|pocket pair]]", "5.88%", "16 to 1 against"],
        ["One specific pair, e.g. AA", "0.45%", "220 to 1 against"],
        ["AA or KK", "0.90%", "110 to 1 against"],
        ["A-K, suited or offsuit", "1.21%", "82 to 1 against"],
        ["Any two [[suited]] cards", "23.5%", "3.25 to 1 against"],
        ["A [[premium-hand|premium hand]] (JJ+, AK)", "3.0%", "32 to 1 against"]
      ] },
      { t: "h", text: "On the flop" },
      { t: "table", head: ["Event", "Chance", "Odds"], rows: [
        ["Pocket pair flops a [[set]] or better", "11.8%", "7.5 to 1 against"],
        ["Suited cards flop a flush", "0.84%", "118 to 1 against"],
        ["Suited cards flop a [[flush-draw|flush draw]]", "10.9%", "8.1 to 1 against"],
        ["Suited cards flop a [[backdoor-draw|backdoor flush draw]] (needs both turn and river)", "41.6%", "about 2 in 5"],
        ["A-K flops no pair", "67.6%", "about 2 flops in 3"],
        ["Unpaired cards flop two pair using both", "2.0%", "48.5 to 1 against"],
        ["[[connectors|Connectors]] like J-T flop a straight", "1.3%", "75.6 to 1 against"],
        ["Holding KK, an ace flops", "22.6%", "3.4 to 1 against"]
      ] },
      { t: "h", text: "Draws from the flop" },
      { t: "table", head: ["Draw (outs)", "Hit on the turn", "Hit by the river"], rows: [
        ["Flush draw (9)", "19.1%", "35.0%"],
        ["Open-ended straight draw (8)", "17.0%", "31.5%"],
        ["Gutshot (4)", "8.5%", "16.5%"],
        ["Two overcards to a pair (6)", "12.8%", "24.1%"],
        ["Flush draw + open-ender (15)", "31.9%", "54.1%"],
        ["Set improving to a full house or better", "14.9%", "33.4%"],
        ["Backdoor flush (needs the suit on both turn and river)", "–", "4.2%"]
      ] },
      { t: "p", html: "A set has 7 outs on the turn (three for each of the other two board cards, plus the last card of your rank) and 10 on the river if the turn misses. From the turn, divide [[outs]] by 46: flush draw 19.6%, open-ender 17.4%, gutshot 8.7%." },
      { t: "h", text: "Preflop all-in matchups" },
      { t: "table", head: ["Matchup", "Example", "Equity"], rows: [
        ["Higher pair vs lower pair", "{Ks} {Kh} vs {7d} {7c}", "80% / 20%"],
        ["Aces vs kings", "{As} {Ah} vs {Kd} {Kc}", "81% / 19%"],
        ["Pair vs two overcards (offsuit)", "{Qs} {Qh} vs {Ad} {Kc}", "57% / 43%"],
        ["Pair vs two overcards (suited)", "{Qs} {Qh} vs {Ad} {Kd}", "54% / 46%"],
        ["Small pair vs two overcards", "{2s} {2h} vs {Ad} {Kc}", "53% / 47%"],
        ["[[dominated|Dominated]]: shared ace", "{As} {Kh} vs {Ad} {Qc}", "74% / 26%"],
        ["Dominated: shared king", "{As} {Kh} vs {Kd} {Qc}", "74% / 26%"],
        ["Two high cards vs two lower cards", "{As} {Kd} vs {Jh} {Th}", "59% / 41%"]
      ] },
      { t: "tip", html: "Rules of thumb: higher pair against lower pair is about 80/20, or 4 to 1. A pair against two higher cards is close to a [[coin-flip|coin flip]], about 55/45 for the pair. A dominated hand wins about 1 time in 4." },
      { t: "h", text: "Bets and bluffs" },
      { t: "p", html: "The columns differ because the risks differ. Against a half-pot bet (15 into 30), a <b>caller</b> risks 15 to win 45, so needs 1 win in 4. A <b>bluff</b> risks 15 to win only the 30 already there, so must work 1 time in 3." },
      { t: "table", head: ["Bet size", "Caller needs equity", "Bluff must work"], rows: [
        ["⅓ pot", "20%", "25%"],
        ["½ pot", "25%", "33%"],
        ["⅔ pot", "29%", "40%"],
        ["¾ pot", "30%", "43%"],
        ["Pot", "33%", "50%"],
        ["2× pot", "40%", "67%"]
      ] },
      { t: "h", text: "Your final hand by the river" },
      { t: "table", head: ["Best hand using all 7 cards", "Chance"], rows: [
        ["Royal flush", "0.003%"],
        ["Straight flush (not royal)", "0.03%"],
        ["Four of a kind", "0.17%"],
        ["Full house", "2.60%"],
        ["Flush", "3.03%"],
        ["Straight", "4.62%"],
        ["Three of a kind", "4.83%"],
        ["Two pair", "23.5%"],
        ["One pair", "43.8%"],
        ["High card", "17.4%"]
      ] },
      { t: "quiz", q: "You call 6 with {4c} {4d}, planning to fold unless you flop a set. On average, how much must you win each time you do flop one for these calls to pay?", options: ["About 12", "About 45", "About 200"], answer: 1, explain: "A set comes about 1 flop in 8.5, so for every hit you miss about 7.5 times and lose 6 each time: 7.5 × 6 = 45. That's why small pairs need [[implied-odds|implied odds]]: you and the raiser both need plenty of chips left for a hit to win that much." },
      { t: "quiz", q: "You hold {Jh} {Jd}, all-in before the flop against {Ac} {Qs}. About how often do you win?", options: ["About 80%", "About 57%", "About 30%"], answer: 1, explain: "Both their cards are higher than your jacks, so it's a pair against two overcards: close to a [[coin-flip|coin flip]], about 57% for you. They win when an ace or queen comes and you don't improve." },
      { t: "quiz", q: "You hold A-K. How often does the flop give you at least a pair?", options: ["About 1 in 3", "About 2 in 3", "About 9 in 10"], answer: 0, explain: "A-K misses 67.6% of flops, so it pairs about 1 time in 3. The other 2 flops in 3 you have only ace high and must decide whether to bet anyway." }
    ]
  },

  /* =================== STAGE 4 · Thinking like a pro =================== */
  {
    id: "expected-value",
    title: "Expected value",
    level: 4,
    minutes: 5,
    summary: "Measure every decision by its long-run average, including chips you win later and the chance they fold.",
    sections: [
      { t: "p", html: "[[ev|Expected value (EV)]] is a decision's average result if you made it thousands of times. Good players lose plenty of hands; they aim for decisions that win chips on average (+EV)." },
      { t: "math", title: "The EV formula", lines: [
        "EV = (chance to win × amount won) − (chance to lose × amount lost)"
      ], result: "Positive EV (+EV) makes money on average; negative EV (−EV) loses it." },
      { t: "math", title: "Worked example: a flush draw facing a small bet", lines: [
        "Turn. Pot 100, they bet 25. [[flush-draw|Flush draw]]: 9 [[outs]], 19.6% [[equity]].",
        "Hit (19.6%): you win the 125 in the middle. Miss (80.4%): you lose your 25.",
        "EV = 0.196 × 125 − 0.804 × 25 = 24.46 − 20.11 ≈ <b>+4.3 chips</b>"
      ], result: "You lose 4 times in 5, yet each call earns about 4.3 chips on average. (This ignores any betting on the river.)" },
      { t: "math", title: "The same draw facing a bigger bet", lines: [
        "Turn. Pot 100, they bet 100.",
        "EV = 0.196 × 200 − 0.804 × 100 = <b>−41.2 chips</b>"
      ], result: "Same draw, worse price: a clear fold." },
      { t: "h", text: "Implied odds" },
      { t: "p", html: "[[pot-odds|Pot odds]] count only chips in the pot now. [[implied-odds|Implied odds]] add the chips you'll win <i>later</i> when you hit: biggest when your hand is hard to spot, you both have plenty of chips left, and your opponent calls your bets." },
      { t: "math", title: "How much extra do you need to win?", lines: [
        "Turn. Pot 100, they bet 50. Flush draw: you have 19.6% and need 25%.",
        "Per call, misses cost 0.804 × 50 ≈ 40 and hits win 0.196 × 150 ≈ 29: you're 11 short.",
        "Hits must make up the 11: 11 ÷ 0.196 ≈ 55 extra chips each time you hit"
      ], result: "If you'll win about 55 more on average when you hit, the call breaks even; any more, and it's +EV." },
      { t: "cards", hole: ["5s", "5d"], board: ["Ah", "Kd", "5c"], caption: "Small pairs are the classic implied-odds hand: a [[set]] comes only 1 flop in 8.5, so calling pays only if you can win a big pot when it does, like here against A-K." },
      { t: "h", text: "Reverse implied odds" },
      { t: "p", html: "[[reverse-implied-odds|Reverse implied odds]] are chips you lose later when you improve but are still second best: a low flush, or top pair with a weak [[kicker]] against a player who raises only strong hands. Such hands win small pots and lose big ones." },
      { t: "h", text: "Fold equity" },
      { t: "p", html: "A bet can also win because they fold: that chance is [[fold-equity|fold equity]]. A [[semi-bluff]] adds it to the chance of hitting your draw." },
      { t: "math", title: "A semi-bluff all-in on the turn", lines: [
        "Pot 100. You go all-in for 100 with a flush draw (20% if called).",
        "They fold 40% of the time: you win 100.",
        "They call 60%: you win 200 one time in 5 and lose 100 otherwise, so 40 − 80 = −40.",
        "Total EV = 0.4 × 100 + 0.6 × (−40) = 40 − 24 = <b>+16</b>"
      ], result: "Neither the draw nor the bluff pays alone; together they do. With no draw, the same all-in is 40 − 60 = −20." },
      { t: "h", text: "Judge decisions, not results" },
      { t: "p", html: "Any single hand is mostly luck ([[variance]]): +EV calls lose and −EV calls win. Over thousands of hands, EV wins out. So avoid [[results-oriented|results-oriented thinking]]: ask 'was it right with what I knew?', not 'did I win?'" },
      { t: "tip", html: "The session review grades your decisions, not your results: a call the odds supported scores well even if you lost the hand." },
      { t: "quiz", q: "You call 20 to win 100 with 25% equity. What's the EV?", options: ["−5 chips", "+10 chips", "+25 chips"], answer: 1, explain: "0.25 × 100 − 0.75 × 20 = 25 − 15 = +10 chips." },
      { t: "quiz", q: "River: you call a big bet with a hand that wins 1 time in 5, when the price needed 1 time in 3. You win the pot. How do you judge the call?", options: ["Good: you won the pot", "A mistake: made often, it loses chips", "Fine: wins and losses even out"], answer: 1, explain: "A mistake. You needed to win 1 time in 3 and win only 1 time in 5, so over many tries this call loses chips. Winning this once was luck ([[variance]]) and doesn't make the next call like it any better." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "board-texture",
    title: "Reading the board",
    level: 4,
    minutes: 4,
    summary: "How the shared cards fit together, and how that changes who's ahead and how much to bet.",
    sections: [
      { t: "p", html: "[[board-texture|Board texture]] is how the community cards fit together: close ranks, shared suits, a pair. It tells you how many strong hands and draws are out there." },
      { t: "h", text: "Dry boards" },
      { t: "cards", board: ["Ks", "7d", "2c"], caption: "[[dry-board|Dry]] and [[rainbow]] (three suits): no flush draws and few straights. Whoever has the best hand now usually still has it at the river." },
      { t: "p", html: "The preflop raiser can [[c-bet]] small (⅓ pot) and often: the caller probably didn't pair. With few draws around, a good hand like [[top-pair|top pair]] has less to fear from later cards ([[protection]] matters less)." },
      { t: "h", text: "Wet boards" },
      { t: "cards", board: ["Jh", "Th", "8c"], caption: "[[wet-board|Wet]] and [[two-tone]] (two of a suit): made straights (Q-9, 9-7), [[open-ended|open-ended]] draws, [[gutshot|gutshots]] and flush draws are all possible." },
      { t: "p", html: "The best hand can change with every card. Bet bigger (⅔ pot or more) with strong hands to make the draws pay, and go carefully with one pair: {As} {Jd} has top pair here, but many turn cards, like any heart, nine or queen, could give someone a better hand." },
      { t: "h", text: "Paired boards" },
      { t: "cards", board: ["Qd", "Qc", "5s"], caption: "[[paired-board|Paired]]: only a queen makes [[trips]] (three of a kind), and just two are left. Most hands miss this board, so a small bet often makes them fold." },
      { t: "p", html: "A paired board has only two different ranks, so fewer hands <i>connect</i> with it (make a pair, a draw or better). When the turn or river pairs the board, straights and flushes weaken, because a [[full-house|full house]] is now possible." },
      { t: "h", text: "Monotone boards" },
      { t: "cards", board: ["Ah", "8h", "3h"], caption: "[[monotone|Monotone]] (all one suit): any two hearts already make a [[flush]]." },
      { t: "p", html: "Even top pair is shaky here. One high heart, like the {Kh}, gives you a strong draw and makes your bets believable; without one, keep the pot small." },
      { t: "table", head: ["Texture", "Example", "Typical approach"], rows: [
        ["Dry, rainbow", "{Ks} {7d} {2c}", "Small, frequent c-bets"],
        ["Wet, two-tone", "{Jh} {Th} {8c}", "Bigger bets with strong hands; check more weak ones"],
        ["Paired", "{Qd} {Qc} {5s}", "Small bets; few hands connect"],
        ["Monotone", "{Ah} {8h} {3h}", "Careful; a high card of the suit matters a lot"]
      ] },
      { t: "h", text: "Who does the board favor?" },
      { t: "p", html: "High boards like {Ad} {Ks} {4c} favor the preflop raiser, who holds more A-A, K-K and A-K (a caller would usually have re-raised those). That's a [[range-advantage|range advantage]]: of all the hands each player could have, the raiser's list has more strong ones here." },
      { t: "p", html: "Low, connected boards like {7s} {6s} {5d} suit the caller's small pairs and [[suited-connectors|suited connectors]], while the raiser's high cards mostly miss. Bet more often when the board favors you, since your opponent will more often have missed it." },
      { t: "quiz", q: "Which flop is the driest?", options: ["{Qh} {Jd} {4c}", "{Ks} {8d} {3c}", "{7h} {6h} {2c}"], answer: 1, explain: "K-8-3 in three suits. The ranks are too far apart for any hand to have a straight draw, and three suits mean no flush draw. Q-J-4 gives K-T and T-9 [[open-ended|open-ended]] straight draws; 7-6-2 with two hearts gives flush draws and straight draws like 9-8 or 5-4." },
      { t: "quiz", q: "You raised before the flop and the big blind called. The flop is {Ad} {7c} {2h} and they check. What size continuation bet fits?", options: ["About ⅓ pot", "About ¾ pot", "About 2× pot"], answer: 0, explain: "About ⅓ pot. Three suits and ranks far apart leave few draws to charge, and you hold an ace more often than they do, because they'd usually have re-raised their best aces. A small bet makes most of their hands fold and costs little when it doesn't." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "reading-hands",
    title: "Reading hands",
    level: 4,
    minutes: 4,
    summary: "Think about every hand an opponent could hold, not one guess, and narrow the list as they act.",
    sections: [
      { t: "p", html: "Beginners guess one hand: 'he has A-K'. Strong players list every hand the opponent could have, a [[range]], and cross hands off as the opponent acts. That's [[hand-reading|hand reading]]." },
      { t: "h", text: "Why list every hand" },
      { t: "p", html: "Every action rules hands out. A player who [[open-raise|raised first]] from an early seat rarely holds 7-2; one who calls a big [[re-raise]] rarely holds the weakest hands. Listing what's left lets you count how often you're ahead." },
      { t: "h", text: "Counting combinations" },
      { t: "p", html: "Each card comes in 4 suits, so an unpaired hand like A-K can be dealt 4 × 4 = 16 ways (4 suited, 12 offsuit). A pair like K-K uses two of the four kings, which can be picked 6 ways. Each way is a [[combos|combo]], and a card you can see can't be in their hand, so it removes combos." },
      { t: "table", head: ["Hand", "Combos", "With one of its cards on the board"], rows: [
        ["A pair, e.g. KK", "6", "3"],
        ["Unpaired, e.g. AK", "16", "12"],
        ["Suited only, e.g. AKs", "4", "3"]
      ] },
      { t: "h", text: "Example: narrowing a range" },
      { t: "p", html: "<b>Preflop</b>: a cautious player (one who plays only strong hands) raises [[utg|under the gun (UTG)]] at a 9-player table, and you call on the button (BTN). Their range: 77+, AJs+, KQs, AQo+. That's 88 combos, about 7 hands in 100." },
      { t: "cards", board: ["Kh", "8d", "3c"], caption: "<b>Flop</b>: a ⅓-pot [[c-bet]]. Raisers like this bet most hands on dry boards, so the bet crosses almost nothing off." },
      { t: "cards", board: ["Kh", "8d", "3c", "2s"], caption: "<b>Turn</b> {2s}: another bet, ⅔ pot. 77, 99, TT and A-Q have little reason to keep betting: with a king out, they're likely behind. What's left leans to [[top-pair|top pair]] (A-K, K-Q), [[set|sets]] (K-K, 8-8) and A-A, the only [[overpair]] (a pocket pair above every board card) here. Q-Q and J-J are below the king, so they'd usually check too." },
      { t: "cards", board: ["Kh", "8d", "3c", "2s", "2d"], caption: "<b>River</b> {2d}: a pot-size bet. Cautious players rarely [[bluff]] the flop, turn and river in a row (a triple [[barrel]]), and would usually check Q-Q or J-J." },
      { t: "math", title: "Counting their river betting range", lines: [
        "K-K: 3 combos (the {Kh} is on the board)",
        "8-8: 3 combos (the {8d} is on the board)",
        "A-A: 6 combos",
        "A-K: 4 aces × 3 kings = 12 combos",
        "K-Q suited: 3 combos",
        "Total: 27 combos, all strong"
      ], result: "With {Jc} {Js} you lose to all 27. Unless they bluff more than 1 time in 3 (the [[pot-odds|pot odds]] for calling a pot-size bet), fold." },
      { t: "h", text: "Capped ranges" },
      { t: "p", html: "Some actions rule out the strongest hands, leaving a [[capped-range|capped]] range. Just calling before the flop removes most A-A and K-K, which would re-raise. [[check-behind|Checking behind]] on the flop (checking when last, so the next card is free) removes sets, which would bet." },
      { t: "p", html: "Capped ranges are good targets for big bets: they lack the hands that happily call one." },
      { t: "tip", html: "Each betting round, ask which hands would act this way, and cross off the rest." },
      { t: "quiz", q: "The board is {Kh} {8d} {3c} and you hold {As} {Qd}. How many A-K combos can your opponent have?", options: ["16", "12", "9"], answer: 2, explain: "Your ace of spades and the board's king of hearts can't be in their hand. That leaves 3 aces and 3 kings: 3 × 3 = 9 [[combos]]." },
      { t: "quiz", q: "Before the flop, a solid player just calls your raise. Which hand are they least likely to hold?", options: ["{Ah} {Ad}", "{8s} {8c}", "{Kh} {Qh}"], answer: 0, explain: "A-A. Most players re-raise with aces to get more chips in, so a call mostly rules them out. Their range is [[capped-range|capped]]: medium pairs and suited high cards like 8-8 and K-Q, rarely the very best hands." }
    ]
  },

  /* ==================== STAGE 5 · Reading players ==================== */
  {
    id: "player-types",
    title: "Player types",
    level: 5,
    minutes: 4,
    summary: "Sort opponents by how many hands they play and how often they bet and raise, then adjust to each type.",
    sections: [
      { t: "p", html: "Two things sort most players: how many hands they play, few ([[tight|tight]]) or many ([[loose]]), and how they play them, mostly checking and calling ([[passive]]) or betting and raising ([[aggressive]])." },
      { t: "h", text: "The stats" },
      { t: "list", items: [
        "<b>[[vpip|VPIP]]</b>: the % of hands they choose to play before the flop (blinds don't count). High means loose.",
        "<b>[[pfr|PFR]]</b>: the % of hands they raise before the flop. Close to VPIP means they raise most hands they play (aggressive); far below means they mostly call (passive).",
        "<b>[[aggression-factor|Aggression factor]]</b>: (bets + raises) ÷ calls after the flop. Under 2 is passive; winning regulars land between 2 and 4."
      ] },
      { t: "tip", html: "Stats need a [[sample-size|sample]]: 20 hands say little, 100 start to mean something. When cards are shown at the end, you see exactly what someone plays." },
      { t: "h", text: "The main types" },
      { t: "table", head: ["Type", "Typical VPIP / PFR", "Style"], rows: [
        ["[[nit|Nit]] / [[rock]]", "under 18% / under 12%", "Plays fewer than 1 hand in 5, so when they bet, they usually have it."],
        ["[[tag|TAG]]", "18-24% / 15-22%", "Plays about 1 hand in 5 and usually raises with them. Hard to push around."],
        ["[[lag|LAG]]", "25-35% / 20-30%", "Plays 1 hand in 4 to 1 in 3 and bets often, so many of their bets are weaker than they look."],
        ["[[calling-station|Calling station]]", "35%+ / under 15%", "Plays more than 1 hand in 3 and calls far more often than they raise or fold."],
        ["[[maniac|Maniac]]", "35%+ (often 50%+) / close to VPIP", "Plays more than 1 hand in 3, often half or more, and raises most of them, often with nothing."]
      ] },
      { t: "p", html: "These are six-player numbers; full tables run a few points tighter." },
      { t: "h", text: "How to adjust" },
      { t: "table", head: ["Against a…", "Do this", "Avoid this"], rows: [
        ["Nit / rock", "When they're in the blinds and it's folded to you, raise: they usually fold, leaving you the chips they posted ([[steal|a steal]]). Fold to their big bets: they hold strong hands", "Calling their big bets with medium hands"],
        ["TAG", "Stick to the app's opening lines; if they fold their blinds a lot, raise more often to pick up the chips they posted", "Fancy bluffs: they fold and call about right, so tricks rarely pay"],
        ["LAG", "Call their bets with somewhat weaker hands than usual, since many of their bets are weak; 3-bet strong hands; play pots where you act after them", "Folding every time they bet: they'll take every pot"],
        ["Calling station", "Value bet more often and bigger, even [[thin-value|thin value]] (hands just better than what calls)", "Bluffing: they call anyway"],
        ["Maniac", "Tighten up and call down with good hands: they'll do the betting for you", "Trying to out-bluff them: they re-raise"]
      ] },
      { t: "h", text: "Fish and sharks" },
      { t: "p", html: "A [[fish]] is a weak player who makes frequent mistakes, often a calling station: play more pots against them, ideally [[in-position|in position]]. A [[shark]] is a strong player: avoid big pots against them without a strong hand." },
      { t: "p", html: "Start as a [[tag|TAG]] yourself: few hands, played with bets and raises. It's the simplest winning style, and your mistakes cost less." },
      { t: "h", text: "Example: same hand, different opponents" },
      { t: "p", html: "You hold {Ks} {Qd} on a river board of {Kh} {9c} {5d} {3s} {2h}. A [[calling-station|calling station]] will call ⅔ pot with any king, nine or five, so bet. A [[nit]] who suddenly raises you almost always has two pair or better, so fold." },
      { t: "tip", html: "Every AI opponent here has a [[player-type|player type]]. Watch how often they play and raise, and what they show down." },
      { t: "quiz", q: "A player has a VPIP of 48% and a PFR of 5%. What type are they?", options: ["Nit", "Calling station", "Maniac"], answer: 1, explain: "They play half their hands but rarely raise: loose and passive. Value bet them; don't bluff." },
      { t: "quiz", q: "A nit who's played one hand in an hour 3-bets you. You hold {Ad} {Jc}. Best play?", options: ["Re-raise again (a 4-bet) as a bluff", "Fold", "Call and see a flop"], answer: 1, explain: "A nit's 3-bet usually means QQ+ or A-K. A-J loses to all of them: A-K and A-Q [[dominated|dominate]] it, and the pairs already beat it. A nit won't fold them to a [[four-bet|4-bet]]." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "bluffing",
    title: "Bluffing",
    level: 5,
    minutes: 4,
    summary: "When to bluff, who not to bluff, and how often a bluff has to work to make money.",
    sections: [
      { t: "p", html: "If you bet only with strong hands, opponents learn to fold whenever you bet. If you bluff sometimes, they can't safely fold to every bet. Pick your [[bluff|bluffs]], though: a bluff into a player who calls just loses your bet." },
      { t: "h", text: "Pure bluffs vs semi-bluffs" },
      { t: "list", items: [
        "<b>Pure bluff</b>: you can't win if called, so you need a fold. Most common on the river.",
        "<b>[[semi-bluff|Semi-bluff]]</b>: you probably have the worse hand now, but one card could make it the best. You win if they fold <i>or</i> if that card comes. The safest bluff for beginners."
      ] },
      { t: "cards", hole: ["Qh", "Jh"], board: ["Kh", "9h", "3c"], caption: "A classic semi-bluff: a [[flush-draw|flush draw]] plus a [[gutshot]] (any ten). 12 outs is about 45% by the river, so even if called you often win." },
      { t: "h", text: "The math of a bluff" },
      { t: "p", html: "A bluff risks your bet to win the pot. Its [[break-even|break-even]] point is risk ÷ (risk + reward)." },
      { t: "math", title: "A half-pot bluff", lines: [
        "Pot 60. You bluff 30: risk 30 to win 60.",
        "Break-even = 30 ÷ (30 + 60) = 33%"
      ], result: "One success (+60) pays for two failures (2 × 30), so it must work more than <b>1 time in 3</b>." },
      { t: "table", head: ["Bluff size", "Must work at least"], rows: [
        ["⅓ pot", "25%"],
        ["½ pot", "33%"],
        ["¾ pot", "43%"],
        ["Pot", "50%"],
        ["2× pot", "67%"]
      ] },
      { t: "p", html: "Smaller bluffs need fewer folds but get called more often. Pick the size this opponent is likely to fold to, and check that your [[fold-equity|fold equity]] (how often they fold) beats the number in the table." },
      { t: "h", text: "Good spots to bluff" },
      { t: "list", items: [
        "<b>One opponent.</b> Each extra player is another chance of a call.",
        "<b>A believable story.</b> You raised before the flop and an ace comes: they'll believe you have one.",
        "<b>[[scare-card|Scare cards]]</b>: an [[overcards|overcard]] (higher than the board) or a card completing a draw you could have.",
        "<b>Shown weakness.</b> A player who checks twice rarely has a strong hand.",
        "<b>A [[blocker]]</b>: a card that makes their strong hands less likely. With the {As} and three spades out, they can't hold the [[nut-flush|nut flush]] (the best flush).",
        "<b>No [[showdown-value|showdown value]]</b> (no chance if you both check to the end). If checking might win, don't bluff: the hands that fold are the ones you already beat."
      ] },
      { t: "h", text: "Who not to bluff" },
      { t: "p", html: "Never a [[calling-station|calling station]]: they call with any pair. Rarely a [[maniac]], who re-raises. The best targets are [[nit|nits]], [[rock|rocks]] and solid [[tag|TAGs]], who can fold good hands." },
      { t: "tip", html: "Bluff less than you want to, and semi-bluff more than you pure bluff. At low stakes players call too often, so most profit comes from [[value-bet|value bets]]." },
      { t: "quiz", q: "You bluff 40 into a pot of 60. How often must they fold to break even?", options: ["25%", "40%", "67%"], answer: 1, explain: "You risk 40 to win the 60 already in the pot: 40 ÷ (40 + 60) = 40%. So they must fold at least 2 times in 5." },
      { t: "quiz", q: "River: you missed your draw and can't win if you check. Which spot is best for a bluff?", options: ["Three opponents, who all checked", "One tight player, who checked the turn and river", "One calling station, who checked"], answer: 1, explain: "The tight player. Checking twice suggests a weak hand, and tight players fold weak hands. Each extra opponent is another chance someone calls, and a [[calling-station|calling station]] calls with any pair." },
      { t: "quiz", q: "Flop {Kh} {9h} {3c}. Your opponent checks. Which hand makes the best semi-bluff?", options: ["{Qh} {Jh}", "{7c} {6d}", "{Ad} {Kc}"], answer: 0, explain: "Q-J of hearts has a flush draw and a gutshot, 12 outs and about 45% by the river, so it wins if they fold and often when they call. 7-6 has no draw, so if called it's a pure bluff with little chance. A-K has top pair: betting it is a value bet, not a bluff." }
    ]
  },

  /* ------------------------------------------------------------------ */
  {
    id: "mindset-and-bankroll",
    title: "Mindset and bankroll",
    level: 5,
    minutes: 4,
    summary: "Ride out the swings of luck, keep poker money separate, stay calm after losses, and judge decisions, not results.",
    sections: [
      { t: "p", html: "In one hand luck decides; over thousands, skill does. So expect long losing runs even when you play well." },
      { t: "h", text: "Variance" },
      { t: "p", html: "[[variance|Variance]] is short-term randomness in results. Over a small [[sample-size|sample]], a great player can lose for weeks. Even aces against kings [[all-in]] before the flop lose almost 1 time in 5, with no mistake by anyone." },
      { t: "math", title: "How often favorites lose", lines: [
        "{As} {Ah} vs {Kd} {Kc} all-in before the flop: the aces win about 81%.",
        "In 10 such all-ins, expect to lose about 2.",
        "Chance of losing 4 or more of the 10: about 10%"
      ], result: "Favorites have losing streaks too. Your job is to keep putting your chips in when you're the favorite." },
      { t: "h", text: "Bankroll basics" },
      { t: "p", html: "Your [[bankroll]] is money set aside only for poker, big enough to survive a normal losing streak. For cash games keep at least 20 [[buy-in|buy-ins]] (a buy-in is the chips you sit down with, usually 100 big blinds), or 30 to be safer." },
      { t: "math", title: "Bankroll for a 1/2 game", lines: [
        "One buy-in = 100 big blinds = 200 chips",
        "20 buy-ins = 4,000   ·   30 buy-ins = 6,000"
      ], result: "Below about 20 buy-ins, move down a level. Move up only when you're comfortably above it." },
      { t: "list", items: [
        "Never play with money you need for bills.",
        "Tournaments swing more, because most players finish with nothing: keep 50 to 100 buy-ins for them.",
        "Practice for free here first."
      ] },
      { t: "h", text: "Tilt" },
      { t: "p", html: "[[tilt|Tilt]] is playing worse because of emotion, usually after a [[bad-beat|bad beat]] (losing as a big favorite) or a [[cooler]] (a big hand losing to a bigger one). Signs: playing more hands, calling 'just to see', chasing losses, betting bigger." },
      { t: "list", items: [
        "After every big pot, check yourself for the signs above.",
        "Take a short break after a big loss.",
        "Set a stop-loss (a loss at which you quit), such as 3 buy-ins a session.",
        "A bad beat means you got your money in as the favorite: good EV."
      ] },
      { t: "h", text: "Results-oriented thinking" },
      { t: "p", html: "Judging by results is the commonest mental mistake: a bad call that wins teaches more bad calls, and a good fold that would have won makes you doubt good play. To avoid [[results-oriented|results-oriented thinking]], review your [[hand-history|hand histories]] and ask if each decision was +[[ev|EV]] with what you knew." },
      { t: "tip", html: "Measure yourself by decisions, not sessions. The session review grades your choices, whatever the cards did." },
      { t: "quiz", q: "You want to play 2/4, where a buy-in is 100 big blinds. What's the minimum bankroll under the 20 buy-in guide?", options: ["800", "4,000", "8,000"], answer: 2, explain: "One buy-in is 100 × 4 = 400 chips, and 20 buy-ins × 400 = 8,000. Less than that, and a normal losing streak could wipe you out." },
      { t: "quiz", q: "You fold a flush draw to a big bet: the price was wrong. The river is a heart. Was folding a mistake?", options: ["Yes, you would have won", "No, it was right given the odds", "Only if it was the best possible flush"], answer: 1, explain: "It was right with what you knew. At that price, calling loses more than it wins over many tries, and one heart arriving doesn't change that. Judging the fold by this river is [[results-oriented|results-oriented thinking]]." },
      { t: "quiz", q: "You've lost 3 buy-ins tonight, your stop-loss, and you feel you're due to win. What do you do?", options: ["Keep playing: luck evens out", "Stop for the night", "Move up a level to win it back faster"], answer: 1, explain: "Stop. Cards have no memory, so a losing run doesn't make the next hand any likelier to win. Wanting to win it back is how [[tilt]] starts, and a stop-loss is there to end the session before it does." }
    ]
  }
];
