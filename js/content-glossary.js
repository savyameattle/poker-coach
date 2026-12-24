/* Poker glossary for the trainer. No-Limit Texas Hold'em only.
   Each entry: {id, term, cat, short, long, example, related}
   cat: basics | actions | positions | hands | math | strategy | players
   Money in examples is in chips; blinds are 1/2 unless stated. */
window.PK = window.PK || {};
PK.GLOSSARY = [

  /* ============================ BASICS ============================ */
  {
    id: "hold-em", term: "Texas Hold'em", cat: "basics",
    short: "The most popular poker game: two private cards each, five shared, best five-card hand wins.",
    long: "The five shared cards come in three stages, with betting before and after each. You win with the best five-card hand at showdown, or by betting until everyone else folds.",
    example: "You hold A♠ K♦ and the board ends A♥ 9♣ 7♦ 4♠ 2♥: your best five, A-A-K-9-7, is a pair of aces with a king kicker.",
    related: ["no-limit", "hole-cards", "community-cards", "showdown", "hand-rankings"]
  },
  {
    id: "no-limit", term: "No-Limit", cat: "basics",
    short: "You may bet any amount, from one big blind up to all your chips.",
    long: "Any bet can be all-in, so one mistake can cost all your chips. A raise must add at least as much as the last bet or raise in that round.",
    example: "Blinds 1/2 and you have 200 chips: on the flop you can bet anything from 2 to 200.",
    related: ["hold-em", "min-raise", "all-in", "table-stakes"]
  },
  {
    id: "hole-cards", term: "Hole cards", cat: "basics",
    short: "Your two private cards, dealt face down at the start of a hand.",
    long: "Only you see them. You can use both, one or neither in your best five-card hand.",
    example: "You are dealt Q♥ J♥. Those are your hole cards; nobody else can see them.",
    related: ["community-cards", "preflop", "starting-hand"]
  },
  {
    id: "community-cards", term: "Community cards", cat: "basics",
    short: "The five face-up cards in the middle that every player shares.",
    long: "Everyone uses the same five, so the question is who combines them best with their own two. Three come on the flop, one on the turn, one on the river.",
    example: "The board is K♠ 9♠ 5♦ 2♣ J♥. K♦ Q♣ has a pair of kings; 9♥ 9♣ has three nines.",
    related: ["board", "flop", "turn", "river", "hole-cards"]
  },
  {
    id: "board", term: "Board", cat: "basics",
    short: "Another name for the community cards showing in the middle.",
    long: "Reading the board fast, including which straights and flushes it allows, is one of the first skills to build. The board can turn a strong-looking hand into a loser: with four hearts showing, anyone holding one heart has a flush that beats your pair.",
    example: "On a board of 8♥ 7♥ 6♣, any player holding T-9, 9-5 or 5-4 already has a straight.",
    related: ["community-cards", "board-texture", "nuts"]
  },
  {
    id: "preflop", term: "Preflop", cat: "basics",
    short: "The first betting round, after the hole cards and before any community cards.",
    long: "You know only your two cards and how others acted. Choosing which hands to play here, and from which seat, matters most for a beginner: a weak hand you fold now can't cost you chips on later rounds.",
    example: "You are dealt 7♣ 2♦ and are first to act. Folding preflop costs you nothing, because you haven't put any chips in.",
    related: ["street", "utg", "open-raise", "flop"]
  },
  {
    id: "flop", term: "Flop", cat: "basics",
    short: "The first three community cards, dealt face up together, then the second betting round.",
    long: "After the flop you've seen 5 of your 7 cards, so it shapes most of what your hand becomes. From here on, the first player still in on the button's left acts first.",
    example: "You hold J♠ T♠ and the flop comes Q♠ 9♦ 2♠: any king or eight would give you a straight, and any spade a flush.",
    related: ["preflop", "turn", "postflop", "board-texture"]
  },
  {
    id: "turn", term: "Turn", cat: "basics",
    short: "The fourth community card, followed by the third betting round.",
    long: "Bets usually get bigger here, because the pot has grown. A hand waiting for one card (a draw) now has about half the chance it had on the flop, because only the river is left to come.",
    example: "The board is K♥ 8♣ 3♦ and the turn is the 8♦, pairing the board.",
    related: ["flop", "river", "street", "rule-of-2-and-4"]
  },
  {
    id: "river", term: "River", cat: "basics",
    short: "The fifth and final community card, followed by the last betting round.",
    long: "No more cards are coming, so every hand is final. On the river you choose between betting to get called by worse hands, bluffing, and calling; if two or more players remain, there's a showdown.",
    example: "You had a flush draw with A♣ 5♣. The river is the 2♦: you missed and have only ace high.",
    related: ["turn", "showdown", "value-bet", "bluff"]
  },
  {
    id: "postflop", term: "Postflop", cat: "basics",
    short: "Everything after the flop is dealt: the flop, turn and river betting.",
    long: "Skill shows most here, because you can use the board, your seat and your opponent's actions. Acting last helps most here: the order stays the same on the flop, turn and river, so the last player sees what everyone else does on every round before deciding.",
    example: "You raised preflop with A♠ Q♠ and the button called. On a K♦ 7♣ 2♠ flop you're playing postflop and act before the button on every round.",
    related: ["preflop", "flop", "position", "c-bet"]
  },
  {
    id: "street", term: "Street", cat: "basics",
    short: "Another word for a betting round; a hand has four: preflop, flop, turn, river.",
    long: "Players describe hands round by round. Betting several rounds in a row is called barrelling.",
    example: "'He bet three streets' means he bet the flop, the turn and the river.",
    related: ["betting-round", "preflop", "barrel"]
  },
  {
    id: "betting-round", term: "Betting round", cat: "basics",
    short: "One cycle of betting, ending when everyone left has put in the same amount.",
    long: "A round ends once every player still in has acted and matched the biggest bet, or is all-in. If nobody bets, everyone checks and it ends at once.",
    example: "On the flop A bets 10, B calls and C folds. Everyone left has put in 10, so the turn is dealt.",
    related: ["street", "check", "call", "all-in"]
  },
  {
    id: "showdown", term: "Showdown", cat: "basics",
    short: "Players still in show their cards after the final bet; the best hand wins.",
    long: "It happens when two or more players remain after the river betting, or are all-in earlier. A beaten player may throw their cards away without showing them (muck). Each showdown also shows you which hands that player bets and calls with.",
    example: "River betting ends with a call. You show K♠ K♣: three kings, using the king on the board. Your opponent shows A♦ K♦: one pair of kings. You win.",
    related: ["river", "muck", "showdown-value", "hand-rankings"]
  },
  {
    id: "pot", term: "Pot", cat: "basics",
    short: "All the chips bet in the current hand, waiting in the middle to be won.",
    long: "The winner takes it all. Bets are sized against it ('half pot'), so the math works at any stake.",
    example: "Blinds 1/2. A player raises to 6, you call on the button and the blinds fold: the pot is 6 + 6 + 1 + 2 = 15.",
    related: ["main-pot", "side-pot", "pot-odds", "bet-sizing"]
  },
  {
    id: "main-pot", term: "Main pot", cat: "basics",
    short: "The pot every player still in can win, including one who is all-in for less.",
    long: "When someone is all-in for less, the main pot holds only that amount from each player. Bets beyond it go to a side pot the all-in player can't win.",
    example: "A is all-in for 50; B and C both call and still have chips left. The main pot is 150 (50 each), plus anything already in the pot.",
    related: ["side-pot", "all-in", "pot", "table-stakes"]
  },
  {
    id: "side-pot", term: "Side pot", cat: "basics",
    short: "A separate pot of extra bets an all-in player couldn't match, so can't win.",
    long: "You can only win from each opponent as much as you put in. Several all-ins can make several side pots; each goes to the best hand among the players in it.",
    example: "A is all-in for 50. B bets 150 and C calls. Main pot: 150 (50 each). Side pot: 200 (100 more each from B and C), which only B or C can win.",
    related: ["main-pot", "all-in", "effective-stack", "table-stakes"]
  },
  {
    id: "blinds", term: "Blinds", cat: "basics",
    short: "Two forced bets posted before the deal, so there's always something to win.",
    long: "Without them, everyone could wait for aces and nobody would bet. They move round every hand, so everyone pays the same over time. Stakes are named by the blinds, as in '1/2'.",
    example: "At 1/2, the small blind posts 1 chip and the big blind 2 before any cards are dealt.",
    related: ["small-blind", "big-blind", "button", "orbit", "steal"]
  },
  {
    id: "small-blind", term: "Small blind", cat: "basics",
    short: "The smaller forced bet, usually half the big blind, put in by the player just left of the button.",
    long: "You've already put in half a bet, but you'll act first on every round after the flop, so you must decide before seeing what anyone else does. That handicap makes most hands lose money from here, so folding often is normal.",
    example: "Blinds 1/2. The small blind posts 1 and must add 1 more just to call.",
    related: ["blinds", "big-blind", "sb", "out-of-position"]
  },
  {
    id: "big-blind", term: "Big blind", cat: "basics",
    short: "The larger forced bet, put in by the player two seats left of the button.",
    long: "The blind counts as a bet everyone must answer, so the big blind acts last before the flop: if everyone just calls, they can still check or raise. Chips already in make calling a raise cheaper, so they call raises with more hands. Players also measure stacks and bets in big blinds.",
    example: "Blinds 1/2. Everyone calls 2. In the big blind, you may check or raise.",
    related: ["blinds", "small-blind", "bb", "bb-unit", "blind-defense"]
  },
  {
    id: "ante", term: "Ante", cat: "basics",
    short: "A small forced bet from every player before the deal, used mostly in tournaments.",
    long: "Antes make the starting pot bigger, so a raise that makes everyone fold picks up more chips, which rewards playing more hands. Many tournaments have the big blind pay one ante for the whole table. Cash games, including this app's, don't use them.",
    example: "Blinds 100/200 with a 25-chip ante at 9 players: the pot starts at 100 + 200 + 225 = 525 chips.",
    related: ["blinds", "pot", "steal"]
  },
  {
    id: "button", term: "Dealer button", cat: "basics",
    short: "A disc marking the dealer seat; it moves one seat left after every hand.",
    long: "Its seat acts last on the flop, turn and river: the best seat at the table. The blinds sit just to its left, and every seat is named from it.",
    example: "You're on the button. The two players on your left post the blinds, and you'll act last after the flop.",
    related: ["btn", "position", "blinds", "orbit"]
  },
  {
    id: "clockwise", term: "Clockwise (direction of play)", cat: "basics",
    short: "The direction play moves round the table: the turn always passes to your left.",
    long: "The button also moves one seat left each hand. Before the flop, the blinds are bets everyone must answer, so the player left of the big blind (under the gun) acts first and the big blind last. From the flop on there's no bet to answer, so the first player still in on the button's left acts first and the button last.",
    example: "Six players, you're on the button. Before the flop, the player on the big blind's left acts first, and the action reaches you fourth.",
    related: ["button", "position", "utg", "preflop"]
  },
  {
    id: "orbit", term: "Orbit", cat: "basics",
    short: "One full trip of the button round the table; every player pays each blind once.",
    long: "It shows what waiting costs: at 1/2, each orbit costs you 3 chips in blinds whether you play or not. With fewer players the blinds come round faster, so you must play more hands to pay for them.",
    example: "Six players, blinds 1/2: one orbit is 6 hands and costs you 3 chips (1 + 2).",
    related: ["blinds", "button", "short-handed"]
  },
  {
    id: "stack", term: "Stack", cat: "basics",
    short: "The chips a player has in front of them on the table.",
    long: "Your stack caps what you can win from someone and what you can lose. With lots of chips (a deep stack) there's room for several bets after the flop, which rewards skill; with few, many decisions are just all-in or fold.",
    example: "With blinds 1/2 and 200 chips in front of you, your stack is 100 big blinds.",
    related: ["bb-unit", "effective-stack", "buy-in", "spr"]
  },
  {
    id: "bb-unit", term: "Big blinds (bb) as a unit", cat: "basics",
    short: "Counting chips in big blinds, so advice works at any stake.",
    long: "'Open to 3 bb' means the same at any stake. Most advice assumes stacks of about 100 bb; win rates are often given in bb per 100 hands.",
    example: "Blinds 1/2: a raise to 6 chips is 3 bb, and a 150-chip stack is 75 bb.",
    related: ["big-blind", "stack", "open-raise"]
  },
  {
    id: "effective-stack", term: "Effective stack", cat: "basics",
    short: "The smaller of two stacks: the most either player can win or lose.",
    long: "If you have 300 and your opponent 80, only 80 can change hands, because nobody can win more from someone than that player has. Plan big decisions, like going all-in, around this number, worked out against each opponent separately.",
    example: "You have 250 chips and your opponent has 120. The effective stack is 120 chips, which is 60 bb at 1/2.",
    related: ["stack", "spr", "all-in", "side-pot"]
  },
  {
    id: "buy-in", term: "Buy-in", cat: "basics",
    short: "The chips you sit down with; the standard is 100 big blinds.",
    long: "Most strategy advice assumes 100 bb, and bankroll guides (how much money to set aside for poker) count in buy-ins: 'have 20 or more'. Buying in shorter makes play simpler but caps what you can win in a hand.",
    example: "At a 1/2 game, a 100 bb buy-in is 200 chips.",
    related: ["stack", "bankroll", "bb-unit"]
  },
  {
    id: "muck", term: "Muck", cat: "basics",
    short: "To throw your cards away face down, or the pile of discarded cards.",
    long: "Folded cards go into the muck. At showdown you can muck a losing hand instead of showing it, giving away less about how you play. A mucked hand can't win.",
    example: "Your opponent shows a flush on the river. You have one pair, so you muck without showing.",
    related: ["fold", "showdown", "burn-card"]
  },
  {
    id: "kicker", term: "Kicker", cat: "basics",
    short: "A side card that breaks ties, like between two equal pairs.",
    long: "Kickers decide many pots: if two players pair the same card, the higher side card wins. A kicker counts only if it's in the best five cards, so when the best five are all on the board, kickers don't matter.",
    example: "Board K♠ 8♦ 4♣ 3♥ 2♠. Your K♥ Q♣ and their K♦ J♦ both make a pair of kings, but your queen kicker beats the jack.",
    related: ["top-kicker", "split-pot", "dominated", "playing-the-board"]
  },
  {
    id: "split-pot", term: "Split pot", cat: "basics",
    short: "A tie with exactly the same best five cards: the players share the pot.",
    long: "Ties happen most when the five board cards are everyone's best hand, as when the board makes a straight. Suits never break ties in Hold'em.",
    example: "Board A♠ K♦ Q♣ J♥ T♦. Everyone still in has the ace-high straight on the board, so they all split the pot.",
    related: ["kicker", "playing-the-board", "showdown"]
  },
  {
    id: "nuts", term: "The nuts", cat: "basics",
    short: "The best hand anyone could hold with the board as it stands.",
    long: "Holding the nuts, nobody can beat you right now, though later cards can change what the nuts are. Finding the nuts on every board tells you how close your hand is to the best possible.",
    example: "Board K♥ Q♥ 7♥ 4♠ 2♦. A♥ with any other heart is the ace-high flush, which is the nuts here.",
    related: ["nut-flush", "board", "hand-strength"]
  },
  {
    id: "heads-up", term: "Heads-up", cat: "basics",
    short: "A hand or game with only two players.",
    long: "With one opponent, they're less likely to hold a strong hand and you pay a blind every hand, so play gets aggressive and any pair or ace is often strong. In a two-player game, the button posts the small blind, acts first before the flop and last after it.",
    example: "Everyone folds to the small blind, who raises, and the big blind calls. The hand is now heads-up.",
    related: ["multiway", "short-handed", "button"]
  },
  {
    id: "multiway", term: "Multiway pot", cat: "basics",
    short: "A pot with three or more players involved.",
    long: "More opponents means someone is likelier to be strong: you need a stronger hand to bet hoping a worse one calls, and bluffs work less often. One pair gets weaker fast; draws to the best possible hand get better, because more players can pay you when you hit.",
    example: "Four players see 9♠ 8♠ 7♦. Your A♣ 9♦ is top pair, but someone may well have a straight, two pair or a big draw.",
    related: ["heads-up", "bluff", "protection"]
  },
  {
    id: "short-handed", term: "Short-handed", cat: "basics",
    short: "A game with six or fewer players at the table.",
    long: "The blinds come round faster, so you must play more hands: some you'd fold at a full table become raises. Six-max is the most common short-handed format.",
    example: "At six players, opening K♠ J♣ from the cutoff is standard; from an early seat at a 9-player table it's often a fold.",
    related: ["six-max", "full-ring", "orbit"]
  },
  {
    id: "six-max", term: "Six-max (6-max)", cat: "basics",
    short: "A table of at most six players, the most common online cash game.",
    long: "Six-max is more aggressive than full ring for two reasons. With fewer players still to act after you, it's less likely one of them holds a strong hand, and the blinds come round more often, so waiting costs more. The seats are under the gun, hijack, cutoff, button, small blind and big blind.",
    example: "Under the gun at six players has five players still to act, not eight, so this app raises the top 15% of hands there (about 1 in 7) instead of 11% (about 1 in 9).",
    related: ["short-handed", "full-ring", "position"]
  },
  {
    id: "full-ring", term: "Full ring", cat: "basics",
    short: "A table with 9 or 10 players.",
    long: "With more players still to act after you, one of them is likelier to hold a strong hand, so play is tighter, especially from early seats. Folding more hands pays off, which suits beginners.",
    example: "At nine players this app raises the top 11% under the gun (about 1 hand in 9), against 15% at six. Very cautious players raise even less: sevens or better, A-J suited or better, K-Q suited, and A-Q or A-K (about 7%, 1 hand in 15).",
    related: ["six-max", "short-handed", "early-position"]
  },
  {
    id: "hand-history", term: "Hand history", cat: "basics",
    short: "A written record of everything in a hand: cards, actions and bet sizes.",
    long: "Reviewing them lets you study, calmly, decisions you made in a hurry. Ask what you knew at the time, not just what happened. This app's after-session review is built from them.",
    example: "Hand 12: You (BTN) A♥ J♥ raise to 6, BB calls. Flop J♣ 7♦ 3♠: BB checks, you bet 6, BB folds.",
    related: ["results-oriented", "hand-reading"]
  },
  {
    id: "burn-card", term: "Burn card", cat: "basics",
    short: "A card the dealer discards face down before the flop, turn and river.",
    long: "Burning guards against cheating, like a glimpsed or marked top card. It doesn't change your odds: the burned card is unknown, like any other unseen card.",
    example: "Before the turn, the dealer slides the top card face down into the discards, then turns over the next one.",
    related: ["muck", "outs"]
  },
  {
    id: "rake", term: "Rake", cat: "basics",
    short: "The house's fee from each pot, usually a small percentage up to a cap.",
    long: "Rake turns many break-even players into losing ones. Because of the cap, small pots pay the full percentage while big pots pay less of theirs, and players who play many hands play the most small pots. This app's games have no rake.",
    example: "A card room takes 5% of each pot up to 5 chips: from a 60-chip pot, 3 chips.",
    related: ["pot", "bankroll"]
  },
  {
    id: "table-stakes", term: "Table stakes", cat: "basics",
    short: "You can bet only the chips on the table at the start of a hand.",
    long: "That's why all-in exists: you can never be forced out because you can't afford a bet. Call for less and you're all-in; side pots handle the rest. Add chips only between hands.",
    example: "You have 80 chips and face a 200-chip bet. You can call all-in for 80, but you can't reach into your wallet for more.",
    related: ["all-in", "side-pot", "no-limit"]
  },
  {
    id: "string-bet", term: "String bet", cat: "basics",
    short: "An illegal bet made in several motions without announcing the amount first.",
    long: "The rule stops players watching reactions as they slide chips forward, then adding more. Live, say your action out loud ('raise to 30'). Online and here it can't happen: you enter one amount.",
    example: "A player puts in 10 to call, then reaches back for 20 more. The dealer rules it a call, because no raise was announced.",
    related: ["raise", "bet"]
  },

  /* ============================ ACTIONS ============================ */
  {
    id: "fold", term: "Fold", cat: "actions",
    short: "Give up your hand and any chips you've already put in.",
    long: "Folding costs nothing extra. Most two-card hands lose more chips than they win, so most should be folded before the flop. Once you fold, you can't win the pot.",
    example: "You hold 9♦ 3♣ and someone raises before you. You fold and lose nothing.",
    related: ["check", "call", "muck"]
  },
  {
    id: "check", term: "Check", cat: "actions",
    short: "Pass without betting; allowed only when nobody has bet yet this round.",
    long: "Checking keeps the pot small and lets you see what others do. If everyone checks, the next card comes free. Preflop, the big blind can check if nobody raised.",
    example: "On the flop the first player checks, and so do you. The turn comes without anyone putting in chips.",
    related: ["bet", "check-behind", "check-raise", "check-call"]
  },
  {
    id: "check-behind", term: "Check behind", cat: "actions",
    short: "Checking when you're last to act, which ends the betting round.",
    long: "Players check behind with medium hands to keep the pot small, or with weak hands they don't want to bluff. It usually means no very strong hand, since most players bet those. Also called 'checking back'.",
    example: "The big blind checks the flop to you on the button. You check behind, and the turn comes with no more chips in.",
    related: ["check", "pot-control", "capped-range", "in-position"]
  },
  {
    id: "call", term: "Call", cat: "actions",
    short: "Match the current bet to stay in the hand.",
    long: "Calling keeps you in without raising the price. It's right when your hand is good enough to stay but raising gains little. Calling too often with weak hands is the most common beginner mistake: a call wins only if you hold the best hand at the end, while a bet or raise can also win by making others fold.",
    example: "Your opponent bets 10 into 20. You call 10, and the pot is now 40.",
    related: ["pot-odds", "cold-call", "calling-station", "raise"]
  },
  {
    id: "bet", term: "Bet", cat: "actions",
    short: "Put chips in when nobody has bet yet in the current round.",
    long: "Bets win pots two ways: everyone folds, or worse hands call. Every bet needs a reason: to get called by worse hands, to make better hands fold (a bluff), or to make players waiting for a card pay to see it. The minimum bet is one big blind.",
    example: "Flop Q♠ 7♦ 2♣ and you hold A♣ Q♥. Your opponent checks, and you bet 8 into 12.",
    related: ["value-bet", "bluff", "bet-sizing", "raise"]
  },
  {
    id: "raise", term: "Raise", cat: "actions",
    short: "Increase the current bet, so others must put in more to stay in.",
    long: "If everyone folds to your raise, you win the pot right there. A raise must add at least as much as the last bet or raise. 'Raise to 30' means your total bet is 30, not 30 more.",
    example: "Your opponent bets 10. You raise to 30, so they must add 20 more to call.",
    related: ["min-raise", "re-raise", "open-raise", "three-bet"]
  },
  {
    id: "min-raise", term: "Minimum raise", cat: "actions",
    short: "The smallest legal raise: adding at least as much as the last bet or raise.",
    long: "You can't raise by just 1 chip. Before the flop the big blind counts as the first bet, so the smallest open is to 2 bb. Avoid them: a raise that small gives everyone after you a cheap price to call, so it rarely makes anyone fold.",
    example: "Blinds 1/2: the smallest open is to 4. If someone raises to 6 (4 more than the big blind), the next smallest raise is to 10.",
    related: ["raise", "re-raise", "no-limit", "big-blind"]
  },
  {
    id: "re-raise", term: "Re-raise", cat: "actions",
    short: "A raise after someone else has already raised in the same round.",
    long: "A re-raise usually means a strong hand, especially from a cautious player. Before the flop, the first re-raise is called a 3-bet. Each extra raise risks more chips, so it usually means an even stronger hand.",
    example: "On the flop, A bets 10, B raises to 30, and C re-raises to 80.",
    related: ["raise", "three-bet", "four-bet", "min-raise"]
  },
  {
    id: "all-in", term: "All-in", cat: "actions",
    short: "Betting every chip you have on the table.",
    long: "Once all-in you don't act again; the remaining cards are just dealt. You can win from each opponent only as much as you put in, and extra bets go to a side pot. It leaves opponents a pure call-or-fold choice.",
    example: "You have 46 chips left and face a 20-chip bet. You move all-in for 46.",
    related: ["shove", "side-pot", "table-stakes", "pot-committed"]
  },
  {
    id: "shove", term: "Shove", cat: "actions",
    short: "Slang for going all-in, usually as a big, forceful bet.",
    long: "A shove leaves opponents only call or fold, and you can't be bluffed later in the hand. With a short stack, a normal raise already uses a big share of your chips, so players often shove before the flop instead. Make sure your hand, or the chance they fold, justifies risking everything.",
    example: "With 15 bb in a tournament, you shove A♦ 9♦ from the cutoff.",
    related: ["all-in", "fold-equity", "effective-stack"]
  },
  {
    id: "limp", term: "Limp", cat: "actions",
    short: "Just calling the big blind preflop instead of raising.",
    long: "Limping lets the blinds see a flop cheaply, and a call can't make anyone fold. Strong players almost always raise when first in. A limp also hints that your hand is mediocre.",
    example: "Blinds 1/2. The first player to act calls 2: that's a limp.",
    related: ["open-raise", "iso-raise", "initiative"]
  },
  {
    id: "open-raise", term: "Open-raise", cat: "actions",
    short: "Raising when everyone before you folded, so you're first in by choice.",
    long: "If everyone folds, you take the blinds' chips; if someone calls, you go into the flop as the player who showed strength. A standard open is 2.5–3 bb. At six players this app opens more hands the later the seat, because fewer players are left who could hold a better hand: the top 15% under the gun (about 1 hand in 7), 21% from the hijack, 28% from the cutoff, 45% on the button (nearly half) and 38% from the small blind.",
    example: "Folded to you in the cutoff with A♠ J♠, you open to 6 at 1/2 (3 bb).",
    related: ["raise", "limp", "steal", "position"]
  },
  {
    id: "three-bet", term: "3-bet", cat: "actions",
    short: "The first re-raise before the flop (the big blind counts as bet 1, the first raise as bet 2).",
    long: "3-bets are mostly very strong hands, plus some bluffs with hands that can still make something, like A-5 suited. Size them about 3 times the open when you'll act after the raiser later, and 4 times when you'll act first: acting first after the flop is a handicap, so you want them to fold more or pay more to play on. Facing one, you need a stronger hand to keep playing, because a 3-bet is usually a strong hand.",
    example: "Blinds 1/2. Under the gun raises to 6, and you 3-bet to 18 on the button with Q♥ Q♣.",
    related: ["re-raise", "four-bet", "squeeze", "open-raise"]
  },
  {
    id: "four-bet", term: "4-bet", cat: "actions",
    short: "A re-raise of a 3-bet preflop.",
    long: "4-bets are very strong: at low stakes, usually A-A, K-K, Q-Q or A-K. A common size is 2.2–2.5 times the 3-bet; with 100 bb stacks, the next raise is often all-in.",
    example: "Under the gun raises to 6, you 3-bet to 18, and they 4-bet to 42.",
    related: ["three-bet", "re-raise", "premium-hand"]
  },
  {
    id: "c-bet", term: "Continuation bet (c-bet)", cat: "actions",
    short: "The preflop raiser bets again on the flop, carrying on the show of strength.",
    long: "The raiser usually holds more strong hands, since players with the best hands raise while callers mostly hold medium ones, so they can bet the flop even when it missed them. C-bets work best on boards with few draws, and on boards with aces and kings, which the raiser holds more often. Typical size: ⅓ to ¾ pot.",
    example: "You raised with A♣ K♣. The flop 8♦ 5♠ 2♥ misses you, but you bet 5 into 13 and the big blind folds.",
    related: ["initiative", "delayed-c-bet", "barrel", "range-advantage"]
  },
  {
    id: "delayed-c-bet", term: "Delayed c-bet", cat: "actions",
    short: "Checking the flop as the preflop raiser, then betting the turn.",
    long: "Useful when the flop suits your opponent, or when you want to keep the pot small with a medium hand. It can look strong, as if you set a trap on the flop.",
    example: "You raised with A♥ T♥. The flop 9♣ 8♣ 6♦ is bad for you, so you check. The turn is the 2♠; they check, and you bet.",
    related: ["c-bet", "probe-bet", "pot-control"]
  },
  {
    id: "barrel", term: "Barrel", cat: "actions",
    short: "Betting again on a later round after betting the one before.",
    long: "Two rounds in a row is a double barrel; three, a triple. Good cards to bet again on could have made you a strong hand, or give you a draw. Bluffing all three rounds against a player who never folds is a classic way to lose a big pot.",
    example: "You c-bet K♦ 7♠ 3♣, then bet again when the turn is the A♥: a double barrel.",
    related: ["c-bet", "scare-card", "bluff", "street"]
  },
  {
    id: "donk-bet", term: "Donk bet", cat: "actions",
    short: "Betting first into the player who raised before the flop, instead of checking.",
    long: "The name began as an insult, since weak players often do it without a plan. It can be right on boards that suit the caller far better, like low connected cards, which the raiser holds less often. Beginners should usually check: the raiser bets most flops, so checking lets you see their bet before you decide.",
    example: "The button raises and you call from the big blind. On 7♠ 6♠ 5♦ you bet before the button can act: a donk bet.",
    related: ["c-bet", "probe-bet", "initiative"]
  },
  {
    id: "check-raise", term: "Check-raise", cat: "actions",
    short: "Checking, then raising after an opponent bets in the same round.",
    long: "It builds a big pot with a strong hand, or piles on pressure as a semi-bluff (a bet with a hand that could improve). It works best when you act first against a player who bets often.",
    example: "You hold 9♣ 9♠ on K♠ 9♥ 4♦ (a set of nines). You check, they bet 10, and you raise to 35.",
    related: ["check", "raise", "semi-bluff", "out-of-position"]
  },
  {
    id: "check-call", term: "Check-call", cat: "actions",
    short: "Checking, then calling after an opponent bets.",
    long: "It keeps the pot smaller than raising would with medium hands and lets aggressive players keep bluffing. Common when acting first. Doing it with no plan for later rounds is a frequent mistake.",
    example: "You check top pair with a weak kicker, your opponent bets half the pot, and you call.",
    related: ["check", "call", "pot-control", "check-fold"]
  },
  {
    id: "check-fold", term: "Check-fold", cat: "actions",
    short: "Checking, then folding if an opponent bets.",
    long: "With nothing and no wish to bluff, it loses the least. Do it too often, though, and opponents can bet any hand and win, so pick some hands to fight back with.",
    example: "You called with 6♠ 6♥ and the flop is A♦ K♣ Q♥. You check, they bet, and you fold.",
    related: ["check", "fold", "check-call", "mdf"]
  },
  {
    id: "overbet", term: "Overbet", cat: "actions",
    short: "A bet larger than the current pot.",
    long: "Overbets usually mean the best possible hand or a bluff, rarely a medium hand. They put medium hands in a bind: too good to fold, too weak to call happily. Use them when you can have the strongest hands and your opponent can't.",
    example: "The river pot is 60. You bet 90 (one and a half times the pot) with the nut flush.",
    related: ["polarized", "bet-sizing", "capped-range"]
  },
  {
    id: "value-bet", term: "Value bet", cat: "actions",
    short: "A bet made hoping to be called by a worse hand.",
    long: "Most poker profit comes from worse hands calling your bets when you hold the best hand. If worse hands can call your bet, bet. Beginners often check strong hands and miss chips they could have won.",
    example: "River Q♦ 9♣ 5♠ 4♥ 2♦. With A♠ Q♠ (a pair of queens with an ace) you bet 20 into 40, and Q♣ J♣ calls.",
    related: ["thin-value", "bluff", "bet-sizing", "merged-range"]
  },
  {
    id: "bluff", term: "Bluff", cat: "actions",
    short: "Betting or raising with a weak hand, hoping to make a better hand fold.",
    long: "If you only bet good hands, opponents just fold whenever you bet. A bluff only has to work often enough to pay for what you risk. Bluff less against players who call too much, since they rarely fold.",
    example: "River A♦ K♠ 8♠ 5♠ 2♣. With Q♥ J♥ (no pair) you bet 30 into 40, hoping a pair of kings or eights folds. Risking 30 to win 40, it pays if they fold more than 3 times in 7.",
    related: ["semi-bluff", "break-even", "fold-equity", "value-bet"]
  },
  {
    id: "semi-bluff", term: "Semi-bluff", cat: "actions",
    short: "Betting with a hand that's probably the worse one now but one card could make the best.",
    long: "It wins two ways: they fold now, or you hit your draw when called. That makes it better than a pure bluff. Flush draws and open-ended straight draws are classic semi-bluffs.",
    example: "Flop K♥ 8♥ 3♣ with Q♥ J♥ (a flush draw). You bet 10 into 15; if called, you make the flush by the river about 35% of the time.",
    related: ["bluff", "draw", "fold-equity", "combo-draw"]
  },
  {
    id: "slowplay", term: "Slowplay", cat: "actions",
    short: "Playing a very strong hand passively (checking or calling) to trap opponents.",
    long: "It can win more against aggressive players, or when few cards can hurt you. But it's overused: on boards with many draws, it lets opponents see the next card without paying, and that card can beat you. Usually, bet strong hands.",
    example: "Flop K♠ K♦ 4♣ with K♥ 4♥ (kings full of fours). You check: almost nothing can call a bet, and little can hurt you.",
    related: ["value-bet", "check-raise", "protection"]
  },
  {
    id: "float", term: "Float", cat: "actions",
    short: "Calling a bet with a weak hand, acting after your opponent, planning to bluff later.",
    long: "Floating targets players who bet the flop after raising, then check the turn when they missed: that check shows weakness, and your bet takes the pot. Against players who keep betting, it mostly wastes chips.",
    example: "Under the gun raises and you call on the button. They c-bet 2♠ 5♦ 9♣ and you call with A♥ T♥. They check the turn, and you bet to take it.",
    related: ["in-position", "c-bet", "bluff"]
  },
  {
    id: "iso-raise", term: "Isolation raise", cat: "actions",
    short: "Raising after a limper to play the weak player alone, ideally acting after them.",
    long: "Limpers often hold weak hands, so a raise lets you play a bigger pot against them as the one who showed strength. Size it 3–4 bb plus 1 bb per limper. It works best when the players still to act after you play few hands.",
    example: "Blinds 1/2. A weak player limps for 2. On the button with A♦ J♣ you raise to 10 to play them alone.",
    related: ["limp", "initiative", "fish"]
  },
  {
    id: "squeeze", term: "Squeeze", cat: "actions",
    short: "A 3-bet made after one player has raised and one or more others have called.",
    long: "The raiser is squeezed between you and the caller, who usually wasn't strong enough to 3-bet. If both fold, you take every chip already in: the raise, the call and both blinds. Size it bigger than a normal 3-bet: add about one open per caller.",
    example: "Under the gun raises to 6 and the cutoff calls. On the button you squeeze to 24 with A♠ K♠ (a normal 18 plus 6 for the caller).",
    related: ["three-bet", "cold-call", "capped-range"]
  },
  {
    id: "cold-call", term: "Cold call", cat: "actions",
    short: "Calling a raise when you haven't put any chips in the pot yet this round.",
    long: "Easy to overdo: you face a hand that's already strong, and players still to act can squeeze (re-raise you both). Good players often 3-bet or fold instead, except with pairs and suited high cards on the button.",
    example: "Under the gun raises to 6. You call 6 from the hijack with nothing in yet: a cold call.",
    related: ["call", "three-bet", "squeeze"]
  },
  {
    id: "probe-bet", term: "Probe bet", cat: "actions",
    short: "Betting the turn first after the preflop raiser, acting last, checked the flop.",
    long: "A raiser who skips the c-bet often has a weak or medium hand. A probe bet lets the player acting first win the pot when the raiser has little.",
    example: "The button raises and you call from the big blind. Flop 9♣ 6♦ 4♠: you both check. Turn 2♥: you bet 8 into 13.",
    related: ["delayed-c-bet", "donk-bet", "check-behind", "capped-range"]
  },
  {
    id: "blocking-bet", term: "Blocking bet", cat: "actions",
    short: "A small bet made when you act first, to set a cheap price instead of facing a big bet.",
    long: "With a medium hand on the river, a small bet first may get called by worse and stop a big bet you'd hate to call. Good players may raise it, so use it mainly against passive ones.",
    example: "The river pot is 50. With middle pair you bet 12, instead of checking and facing a 40-chip bet.",
    related: ["pot-control", "out-of-position", "bet-sizing"]
  },

  /* =========================== POSITIONS =========================== */
  {
    id: "position", term: "Position", cat: "positions",
    short: "Where you sit compared with the button, which sets when you act.",
    long: "Acting after opponents means you see what they do before you decide, so you can keep the pot small or bluff when they look weak. Play more hands from late seats, fewer from early ones.",
    example: "On the button, you watch both blinds check the flop before deciding whether to bet.",
    related: ["in-position", "out-of-position", "button", "late-position", "early-position"]
  },
  {
    id: "in-position", term: "In position (IP)", cat: "positions",
    short: "Acting after your opponent on the flop, turn and river.",
    long: "You see what they do first on every round, and if they check, you can check too and see the next card without paying. Good hands earn more and weak ones lose less, which is why calling on the button beats calling from the blinds.",
    example: "You call a raise on the button. The raiser acts first on every round after the flop, so you're in position.",
    related: ["position", "out-of-position", "btn", "float"]
  },
  {
    id: "out-of-position", term: "Out of position (OOP)", cat: "positions",
    short: "Acting before your opponent on every round after the flop.",
    long: "You must act without knowing what they'll do, so every round is harder, especially the turn and river. Play tighter when you know you'll be out of position.",
    example: "You call a button raise from the big blind. On every round after the flop, you act first.",
    related: ["position", "in-position", "sb", "check-raise"]
  },
  {
    id: "folded-to", term: "Folded to you", cat: "positions",
    short: "Everyone before you folded, so you're first to put chips in by choice.",
    long: "The blinds' forced chips don't count. You can fold, just call the big blind (limp) or raise; raising here is opening, an open-raise. Most opening advice, including this app's 'top X%' lines, is about this moment.",
    example: "Six players. Under the gun and the hijack fold, so it's folded to you in the cutoff. With A♠ T♠ you raise to 6 at 1/2.",
    related: ["open-raise", "limp", "position", "top-percent"]
  },
  {
    id: "utg", term: "Under the gun (UTG)", cat: "positions",
    short: "The first seat to act before the flop, just left of the big blind.",
    long: "Five players still act after you (at six players), so there's about a 2 in 5 chance one of them holds a big hand. Most of them also act after you on the flop, turn and river. So under the gun plays the fewest hands.",
    example: "At six players this app opens about the top 15% here, about 1 hand in 7 (fives or better, A-K, A-Q, K-Q suited and so on); at nine players, 11%. Q♣ T♦ is about the top 21%, well outside the line, so fold.",
    related: ["early-position", "utg1", "position", "top-percent"]
  },
  {
    id: "utg1", term: "UTG+1", cat: "positions",
    short: "The seat just left of under the gun; second to act before the flop.",
    long: "Still an early seat with many players still to act, so play only slightly more hands than under the gun: about the top 13% at nine players, about 1 hand in 8. At six players the seat after under the gun is the hijack (some call it MP, middle position).",
    example: "Nine players, you're UTG+1 with A♠ T♦: fold. With seven players still to act, one of them often holds a better ace.",
    related: ["utg", "early-position", "middle-position"]
  },
  {
    id: "middle-position", term: "Middle position (MP)", cat: "positions",
    short: "The seats between early position and the cutoff, such as the lojack and hijack.",
    long: "Fewer players are still to act after you than in early position, so it's less likely one holds a better hand and you can open more. Several still act after you, though. Medium pairs and suited high cards become playable. Naming varies: some call UTG+2 'MP' at a full table.",
    example: "At nine players, the lojack and hijack are the middle seats. With 8♥ 8♣ you can usually open there.",
    related: ["lojack", "hijack", "early-position", "late-position"]
  },
  {
    id: "lojack", term: "Lojack (LJ)", cat: "positions",
    short: "Three seats right of the button, just before the hijack.",
    long: "A middle seat at a full table, with five players still to act: hijack, cutoff, button and both blinds. It opens a little wider than the early seats, about the top 17% (1 hand in 6), because fewer players are left who could hold a better hand. Six-player tables have no separate lojack: this app calls that first seat under the gun (some charts label it LJ).",
    example: "At a 9-player table the order is UTG, UTG+1, UTG+2, lojack, hijack, cutoff, button, small blind, big blind.",
    related: ["hijack", "middle-position", "cutoff"]
  },
  {
    id: "hijack", term: "Hijack (HJ)", cat: "positions",
    short: "The seat just before the cutoff; at six players, four players act after it.",
    long: "Four players still to act means about a 1 in 3 chance one holds a big hand, against 2 in 5 under the gun, so you can open more: about the top 21%, 1 hand in 5. The name comes from raising before the cutoff and button get the chance.",
    example: "Folded to you in the hijack with K♠ T♠: a standard open.",
    related: ["cutoff", "lojack", "middle-position", "steal"]
  },
  {
    id: "cutoff", term: "Cutoff (CO)", cat: "positions",
    short: "The seat just right of the button; three players act after it.",
    long: "The second-best seat: only the button and blinds act after you, and if the button folds you act last all hand. Open about the top 28% at six players, just over 1 hand in 4.",
    example: "Folded to you in the cutoff with 5♦ 5♣ or A♥ 7♥: both are good opens.",
    related: ["btn", "late-position", "hijack", "steal"]
  },
  {
    id: "btn", term: "Button (BTN)", cat: "positions",
    short: "The dealer seat: last to act on the flop, turn and river, the best seat.",
    long: "You act last on the flop, turn and river, so you can play the most hands profitably: about the top 45% when it's folded to you, nearly half. Raising here and taking the blinds' chips when both fold is where much of your profit comes from. Because the button raises so many hands, the blinds know your hand is often weak, so expect them to call or re-raise more often than against an early raise.",
    example: "Everyone before you folds, you're on the button with Q♦ 9♦: raise to 2.5 big blinds. If both blinds fold, you take the chips they were forced to put in.",
    related: ["button", "late-position", "in-position", "steal"]
  },
  {
    id: "sb", term: "Small blind (SB) seat", cat: "positions",
    short: "Just left of the button: posts the small blind, acts first after the flop.",
    long: "The toughest seat: you act first against everyone after the flop. Folded to you, raise (about the top 38%, roughly 2 hands in 5) or fold; a limp invites the big blind to raise or see a cheap flop. Against a raise, play fewer hands than from the big blind and re-raise more of the ones you keep, because calling leaves you acting first with the big blind still to act.",
    example: "Folded to you in the small blind with A♦ 8♣: raise to about 3 bb.",
    related: ["small-blind", "bb", "out-of-position", "steal"]
  },
  {
    id: "bb", term: "Big blind (BB) seat", cat: "positions",
    short: "Two left of the button: posts the big blind, acts last before the flop.",
    long: "With 1 bb already in, calling a raise is cheap, and nobody acts after you before the flop, so the big blind calls small raises with many hands. After the flop, though, you'll usually act first.",
    example: "The button opens to 2.5 bb and the small blind folds. You call 1.5 bb more to win the 4 bb already in, so you need to win only 1.5 ÷ 5.5, about 27%: just over 1 time in 4.",
    related: ["big-blind", "blind-defense", "sb", "pot-odds"]
  },
  {
    id: "early-position", term: "Early position (EP)", cat: "positions",
    short: "The first seats to act before the flop, starting with under the gun.",
    long: "With many players still to act, you need strong hands: big pairs, strong aces and the best suited high cards. Playing too many hands from here is a classic mistake: one of the many players after you often holds a better hand, and you'll play most pots acting first.",
    example: "Under the gun with Q♣ T♦: fold. It looks pretty, but players still to act often hold A-Q, K-Q or Q-J, which share a card with it and have a better other card.",
    related: ["utg", "utg1", "late-position", "dominated"]
  },
  {
    id: "late-position", term: "Late position (LP)", cat: "positions",
    short: "The cutoff and the button: the last seats to act before the blinds.",
    long: "Most money is made here: you'll often act last after the flop, and when everyone before you folds, a raise often makes the blinds fold too, so you take their chips. Open many more hands.",
    example: "On the button, A♣ 4♣, K♥ T♦ and 7♠ 6♠ are fine opens when it's folded to you.",
    related: ["cutoff", "btn", "steal", "in-position"]
  },

  /* ============================= HANDS ============================= */
  {
    id: "hand-rankings", term: "Hand rankings", cat: "hands",
    short: "The fixed order of five-card hands, from high card up to royal flush.",
    long: "Every pot is decided by them, so learn them first; rarer hands rank higher. Low to high: high card, pair, two pair, three of a kind, straight, flush, full house, four of a kind, straight flush, royal flush.",
    example: "A flush (five cards of one suit) beats a straight (five in a row), and a full house beats a flush.",
    related: ["high-card", "pair", "flush", "royal-flush", "kicker"]
  },
  {
    id: "starting-hand", term: "Starting hand", cat: "hands",
    short: "Your two hole cards, judged before the flop; there are 169 different types.",
    long: "Choosing which to play is the first big decision in every hand. There are 13 pairs, 78 suited and 78 offsuit types (1,326 exact combinations). Good ones have high cards, a pair, or suited and connected cards.",
    example: "A♠ K♠ (written AKs) is one of the best starting hands; 7♣ 2♦ (72o) is the worst.",
    related: ["hole-cards", "premium-hand", "suited", "offsuit", "top-percent"]
  },
  {
    id: "top-percent", term: "Top X% of hands", cat: "hands",
    short: "The best X in every 100 hands you could be dealt.",
    long: "Line up every starting hand from best to worst (by how often it wins, with a small bonus for pairs, suited and connected cards), counting how often each is dealt: a pair 6 ways, a suited hand 4, an offsuit hand 12. The top 21% is the best 21 in every 100, about 1 hand in 5. Hands near the line are close calls.",
    example: "At six players this app opens the top 15% under the gun, 21% from the hijack, 28% from the cutoff, 45% on the button and 38% from the small blind. Q♥ T♣ sits near the top 21%: fold under the gun, close call in the hijack, raise from the cutoff.",
    related: ["starting-hand", "open-raise", "folded-to", "position"]
  },
  {
    id: "high-card", term: "High card", cat: "hands",
    short: "No pair or better; ranked by the highest card, then the next, and so on.",
    long: "The weakest hand, but it still wins when everyone has missed. Ace high can win heads-up, rarely in pots with several players.",
    example: "Board K♠ 9♦ 6♣ 4♥ 2♠ and you hold A♦ J♣: ace high (A-K-J-9-6).",
    related: ["pair", "hand-rankings", "kicker"]
  },
  {
    id: "pair", term: "One pair", cat: "hands",
    short: "Two cards of the same rank.",
    long: "The most common final hand: about 44% of the time by the river. Its strength depends on how high it is compared with the board, and on your kicker. Good against one opponent, weaker in big pots or against several.",
    example: "You hold Q♣ 8♣ and the board is Q♥ 7♦ 3♠: a pair of queens (top pair).",
    related: ["top-pair", "middle-pair", "pocket-pair", "two-pair", "kicker"]
  },
  {
    id: "two-pair", term: "Two pair", cat: "hands",
    short: "Two different pairs.",
    long: "Usually strong, but careful when both pairs are on the board: everyone shares them. Two pair using both your hole cards is much stronger. Equal two pairs are decided by the fifth card.",
    example: "You hold K♦ 9♦ on a K♣ 9♠ 4♥ flop: kings and nines (top two pair).",
    related: ["pair", "trips", "counterfeit", "hand-rankings"]
  },
  {
    id: "trips", term: "Trips", cat: "hands",
    short: "Three of a kind using one hole card plus a pair on the board.",
    long: "Strong, but with kicker trouble: another player with the same card may have a better kicker. Made with a pocket pair instead, it's called a set, and it's better hidden.",
    example: "You hold A♠ 7♣ on a 7♥ 7♦ 2♠ board: trip sevens with an ace kicker.",
    related: ["set", "kicker", "paired-board", "hand-rankings"]
  },
  {
    id: "set", term: "Set", cat: "hands",
    short: "Three of a kind from a pocket pair plus one matching board card.",
    long: "One of the best hands for winning big pots, because it's hidden: the board shows only one of your three. A pocket pair flops a set or better about 1 time in 8.5, which is why small pairs are worth a call when players have lots of chips left to win.",
    example: "You hold 5♣ 5♦ and the flop is K♠ 9♥ 5♠: a set of fives.",
    related: ["trips", "pocket-pair", "implied-odds", "full-house"]
  },
  {
    id: "straight", term: "Straight", cat: "hands",
    short: "Five cards in a row, not all of the same suit.",
    long: "The ace can be high (A-K-Q-J-T) or low (5-4-3-2-A), but straights don't wrap: Q-K-A-2-3 isn't one. Between two straights, the higher top card wins.",
    example: "You hold 8♦ 7♣ on a 6♠ 5♥ 4♦ board: an eight-high straight (8-7-6-5-4).",
    related: ["wheel", "broadway", "open-ended", "gutshot", "flush"]
  },
  {
    id: "flush", term: "Flush", cat: "hands",
    short: "Any five cards of the same suit.",
    long: "Flushes compare the highest card first, then the next. The ace-high flush beats every other flush, and it's the best hand possible unless the board allows a full house or straight flush. With four of a suit on the board, one card of that suit makes a flush.",
    example: "You hold A♥ 6♥ and the board is K♥ 9♥ 2♥ J♣ 4♠: an ace-high flush.",
    related: ["nut-flush", "flush-draw", "straight", "monotone"]
  },
  {
    id: "full-house", term: "Full house", cat: "hands",
    short: "Three of a kind plus a pair, ranked by the three of a kind first.",
    long: "Usually huge, but on paired boards a bigger full house may exist. It's named 'X full of Y', X being the three of a kind. It needs a pair on the board.",
    example: "You hold J♠ J♦ on a J♣ 6♥ 6♠ board: jacks full of sixes.",
    related: ["set", "quads", "paired-board", "flush"]
  },
  {
    id: "quads", term: "Four of a kind (quads)", cat: "hands",
    short: "All four cards of one rank.",
    long: "Only a straight flush beats it. It's so strong that you usually want weaker hands to stay in, sometimes by betting small. You finish with quads less than 0.2% of the time.",
    example: "You hold 9♠ 9♥ and the board shows 9♦ 9♣ K♠: four nines.",
    related: ["full-house", "straight-flush", "slowplay"]
  },
  {
    id: "straight-flush", term: "Straight flush", cat: "hands",
    short: "Five cards in a row, all of the same suit.",
    long: "The second-best hand; between two, the higher top card wins. Extremely rare: about 0.03% of seven-card hands.",
    example: "You hold 8♣ 7♣ and the board is 6♣ 5♣ 4♣ K♦ 2♥: an eight-high straight flush.",
    related: ["royal-flush", "straight", "flush", "quads"]
  },
  {
    id: "royal-flush", term: "Royal flush", cat: "hands",
    short: "A-K-Q-J-T all of the same suit: the highest possible hand.",
    long: "The best straight flush, about once in 31,000 seven-card hands. It can only be tied, and only if it's all on the board.",
    example: "You hold A♠ K♠ and the board is Q♠ J♠ T♠ 3♦ 7♥: a royal flush.",
    related: ["straight-flush", "broadway", "hand-rankings"]
  },
  {
    id: "pocket-pair", term: "Pocket pair", cat: "hands",
    short: "Two hole cards of the same rank, like 7♥ 7♣.",
    long: "You're dealt one about 1 time in 17; a specific pair, like aces, 1 in 221. Big pairs are premium hands; small pairs mostly hope to flop a set.",
    example: "You are dealt 7♥ 7♣: pocket sevens, written 77.",
    related: ["set", "overpair", "underpair", "premium-hand"]
  },
  {
    id: "overpair", term: "Overpair", cat: "hands",
    short: "A pocket pair higher than every card on the board.",
    long: "It beats every one-pair hand. Strong, but on boards with many straight and flush chances it can lose to two pair, sets and straights. Be wary of putting your whole stack in with one pair against several players: the more of them, the likelier one has made something better.",
    example: "You hold Q♠ Q♥ and the flop is J♦ 7♣ 3♠: an overpair.",
    related: ["pocket-pair", "top-pair", "underpair", "protection"]
  },
  {
    id: "top-pair", term: "Top pair", cat: "hands",
    short: "Pairing the highest board card with one of your hole cards.",
    long: "Often the best hand, especially against one opponent, and usually worth betting so worse hands call. Its strength depends a lot on your kicker: when the pot gets big, the player putting chips in often holds the same pair with a better kicker.",
    example: "You hold A♦ K♣ and the flop is K♥ 8♠ 4♦: top pair, top kicker.",
    related: ["top-kicker", "middle-pair", "overpair", "kicker"]
  },
  {
    id: "middle-pair", term: "Middle pair", cat: "hands",
    short: "Pairing the middle card of the flop with one of your hole cards.",
    long: "It can win if nobody bets much, but it loses to any top pair and to higher cards that pair someone later. Usually check with it; against one opponent it can often call a small bet.",
    example: "You hold 8♦ 7♦ and the flop is K♣ 8♠ 3♥: middle pair.",
    related: ["top-pair", "bottom-pair", "showdown-value", "pot-control"]
  },
  {
    id: "bottom-pair", term: "Bottom pair", cat: "hands",
    short: "Pairing the lowest card on the board with one of your hole cards.",
    long: "Weak: it beats only bluffs and high cards. It sometimes wins if nobody bets, but rarely put many chips in with it.",
    example: "You hold A♠ 3♠ and the flop is Q♦ 9♣ 3♥: bottom pair with an ace kicker.",
    related: ["middle-pair", "top-pair", "showdown-value"]
  },
  {
    id: "underpair", term: "Underpair", cat: "hands",
    short: "A pocket pair lower than every card on the board.",
    long: "It loses to anyone who paired a board card, so it's weak against bets, though it beats bluffs and ace high. Small pairs that miss the set usually end up here and should often be let go.",
    example: "You hold 6♣ 6♦ and the flop is Q♠ 9♥ 8♣: an underpair.",
    related: ["overpair", "pocket-pair", "showdown-value"]
  },
  {
    id: "overcards", term: "Overcards", cat: "hands",
    short: "Cards higher than every card on the board: your hole cards, or a new card.",
    long: "Two overcards in your hand give six outs to top pair (three of each rank), but no pair yet. A higher card on the turn or river can give someone a bigger pair than yours, which makes it a classic scare card. Holding K-K, at least one ace flops about 23% of the time, nearly 1 flop in 4.",
    example: "A♥ K♣ on 9♠ 6♦ 2♣: two overcards. With 9♣ 8♣ instead, a queen on the turn would be an overcard to your top pair.",
    related: ["outs", "top-pair", "overpair", "scare-card"]
  },
  {
    id: "suited", term: "Suited", cat: "hands",
    short: "Hole cards of the same suit, written with an 's': A♠ K♠ is AKs.",
    long: "Suited cards can make a flush, but only about 1 time in 16, so suiting adds just a few percent of wins over the same cards offsuit. That's often enough to make a decent hand playable, never enough to make a weak one good. About 1 deal in 4 is suited.",
    example: "J♥ T♥ is written JTs: a strong open from a late seat. T♥ 4♥ is still weak: about the top 47%, so about half of all hands are as good. It's a fold everywhere except a close call on the button.",
    related: ["offsuit", "suited-connectors", "flush-draw", "suited-ace"]
  },
  {
    id: "offsuit", term: "Offsuit", cat: "hands",
    short: "Hole cards of different suits, written with an 'o': A♠ K♦ is AKo.",
    long: "They can't make a flush with both cards, so they rely on pairs and straights. Each unpaired hand can be dealt 12 ways offsuit but only 4 ways suited. Weak ones like K♣ 6♦ are folds from most seats.",
    example: "Q♦ 8♣ is written Q8o.",
    related: ["suited", "combos", "starting-hand"]
  },
  {
    id: "connectors", term: "Connectors", cat: "hands",
    short: "Two hole cards of consecutive rank, like 9-8 or J-T.",
    long: "They make straights in more ways than unconnected cards: 8-7 can make four different straights using both cards. They rarely complete a straight, so they need to win a big pot when they do: they do best when you act after your opponents and everyone has lots of chips left.",
    example: "9♣ 8♦ are connectors. A 7♠ 6♥ 2♦ flop gives them an open-ended straight draw.",
    related: ["suited-connectors", "gapper", "straight", "open-ended"]
  },
  {
    id: "suited-connectors", term: "Suited connectors", cat: "hands",
    short: "Connected hole cards of the same suit, like 7♥ 6♥.",
    long: "They can make straights, flushes and combo draws (a straight draw and flush draw at once), so they win big pots when they hit. They miss most flops, so they need a late seat and lots of chips left to win.",
    example: "7♥ 6♥ on 8♥ 5♣ 2♥: any four or nine makes a straight and any heart a flush: 15 cards help you.",
    related: ["connectors", "suited", "combo-draw", "implied-odds"]
  },
  {
    id: "gapper", term: "Gapper", cat: "hands",
    short: "Two hole cards with a gap in rank, like J-9 (one gap) or 9-6 (two).",
    long: "Fewer straights contain both cards, so gappers make straights less often than connectors. Suited one-gappers are fair opens from late seats; the bigger the gap, the weaker the hand.",
    example: "J♠ 9♠ is a suited one-gapper. It needs a ten to fill the gap.",
    related: ["connectors", "suited-connectors", "gutshot"]
  },
  {
    id: "broadway", term: "Broadway", cat: "hands",
    short: "The cards ten to ace, and also the ace-high straight A-K-Q-J-T.",
    long: "Broadway cards make high pairs and the top straight, so K-Q and Q-J are popular. They often run into a bigger hand sharing a card, like Q-J against K-Q: if a queen comes, both pair and the king beats the jack.",
    example: "Q♣ J♦ is a broadway hand. A♠ K♥ T♦ on the board gives it Broadway, the ace-high straight.",
    related: ["straight", "dominated", "royal-flush"]
  },
  {
    id: "wheel", term: "Wheel", cat: "hands",
    short: "The lowest straight: 5-4-3-2-A, with the ace counting low.",
    long: "The only time the ace counts low. It loses to any higher straight. Small suited aces can make wheels, which adds to their value.",
    example: "You hold A♦ 2♣ and the board is 5♠ 4♥ 3♣ K♦ 9♠: a wheel.",
    related: ["straight", "suited-ace", "broadway"]
  },
  {
    id: "draw", term: "Draw", cat: "hands",
    short: "A hand that isn't strong yet but could be if the right card comes.",
    long: "Draws are measured in outs, the cards that would complete them. Draws with many outs hit often enough to bet and raise; ones with few need a cheap price to be worth a call. A call pays only if what you win when you hit covers what you lose when you miss.",
    example: "You hold K♠ Q♠ on a J♠ 6♠ 2♦ flop: you are drawing to a flush.",
    related: ["outs", "flush-draw", "open-ended", "gutshot", "made-hand"]
  },
  {
    id: "flush-draw", term: "Flush draw", cat: "hands",
    short: "Four cards to a flush, needing one more card of that suit.",
    long: "9 outs: 13 of the suit minus the 4 you see. From the flop it hits by the river about 35% of the time, roughly 1 in 3; from the turn, about 20%, 1 in 5. Good hands to semi-bluff with.",
    example: "A♥ 9♥ on K♥ 7♥ 2♣: any of the 9 remaining hearts gives you the nut flush.",
    related: ["outs", "nut-flush", "semi-bluff", "combo-draw", "backdoor-draw"]
  },
  {
    id: "open-ended", term: "Open-ended straight draw (OESD)", cat: "hands",
    short: "Four in a row, so a card at either end makes a straight.",
    long: "8 outs, four at each end. From the flop it hits by the river about 31.5% of the time, nearly 1 in 3, and about 17% on the next card. Worth less when one end also makes someone a flush.",
    example: "9♣ 8♦ on 7♠ 6♥ 2♦: any ten or five makes your straight, 8 outs.",
    related: ["gutshot", "double-gutshot", "outs", "connectors"]
  },
  {
    id: "gutshot", term: "Gutshot", cat: "hands",
    short: "A straight draw missing one middle card, so only one rank fills it.",
    long: "Just 4 outs: about 8.5% on the next card, 16.5% from flop to river. Alone it rarely justifies calling big bets; it's best as a cheap semi-bluff or alongside another draw.",
    example: "9♣ 8♦ on Q♠ T♥ 3♦: only a jack makes your straight (Q-J-T-9-8), 4 outs.",
    related: ["open-ended", "double-gutshot", "outs", "draw"]
  },
  {
    id: "double-gutshot", term: "Double gutshot", cat: "hands",
    short: "A straight draw with two separate inside gaps: 8 outs, like an open-ender.",
    long: "Also called a double belly-buster. As strong as an open-ended draw, but harder for opponents to spot.",
    example: "J♦ 9♣ on K♠ T♥ 7♦: a queen (K-Q-J-T-9) or an eight (J-T-9-8-7) completes it, 8 outs.",
    related: ["gutshot", "open-ended", "outs"]
  },
  {
    id: "backdoor-draw", term: "Backdoor draw", cat: "hands",
    short: "A draw that needs the right card on both the turn and the river.",
    long: "A backdoor flush draw (three of a suit after the flop) gets there only about 4.2% of the time. It adds a little to your chance of winning and makes it easier to keep betting if the turn improves it. Never call big bets for it alone.",
    example: "A♠ T♠ on K♠ 8♦ 4♣: you need a spade on the turn and another on the river.",
    related: ["flush-draw", "draw", "equity"]
  },
  {
    id: "combo-draw", term: "Combo draw", cat: "hands",
    short: "Two draws at once, usually a flush draw plus a straight draw.",
    long: "12 to 15 outs can make you more likely to win than lose, even against a pair: 15 outs hits by the river about 54% of the time. Good hands to bet and raise as semi-bluffs, even all-in on the flop.",
    example: "8♥ 7♥ on 9♥ 6♥ 2♣: a flush draw (9 outs) plus an open-ender (6 more tens and fives that aren't hearts) = 15 outs.",
    related: ["flush-draw", "open-ended", "semi-bluff", "outs"]
  },
  {
    id: "made-hand", term: "Made hand", cat: "hands",
    short: "A hand that already has value, like a pair or better, not a draw.",
    long: "Made hands can win without improving; draws must improve. Some hands are both, like top pair with a flush draw.",
    example: "On Q♦ 8♣ 4♦, Q♠ J♥ (top pair) is a made hand; A♦ 5♦ (a flush draw) is a drawing hand.",
    related: ["draw", "showdown-value", "hand-strength"]
  },
  {
    id: "nut-flush", term: "Nut flush", cat: "hands",
    short: "The highest possible flush, usually the one with the ace of that suit.",
    long: "No other flush beats it, so you can bet and raise confidently unless a full house or straight flush is possible. Drawing to it is much better than drawing to a small flush, which can lose to a bigger one.",
    example: "Board K♣ 9♣ 4♣: A♣ 5♣ is the nut flush. Q♣ J♣ is a flush too, but loses to it.",
    related: ["flush", "nuts", "flush-draw", "suited-ace"]
  },
  {
    id: "counterfeit", term: "Counterfeit", cat: "hands",
    short: "When the board copies part of your hand, so one hole card stops helping.",
    long: "It usually hits two pair: a higher pair on the board makes your lower pair useless. It's one reason two small pairs are weaker than they look.",
    example: "6♠ 5♠ on 6♥ 5♦ 2♣ is two pair. Then Q♣ and Q♦ come: your best five is Q-Q-6-6-5, so any pair above sixes, like 8♥ 8♣, beats you. Your fives were counterfeited.",
    related: ["two-pair", "playing-the-board", "paired-board"]
  },
  {
    id: "dominated", term: "Dominated hand", cat: "hands",
    short: "A hand sharing a card with a better hand: when that card pairs, the better hand's other card wins.",
    long: "It's why A-Q can be a trap against A-K: if an ace flops, you both pair and their kicker wins. A dominated hand wins only about 1 time in 4. That's the main reason to fold weak aces and kings from early seats, where one of the many players after you often holds a bigger one.",
    example: "A♠ Q♣ against A♦ K♥: the A-Q wins only about 26% before the flop.",
    related: ["kicker", "reverse-implied-odds", "early-position", "top-kicker"]
  },
  {
    id: "premium-hand", term: "Premium hand", cat: "hands",
    short: "The very best starting hands: AA, KK, QQ, JJ and AK.",
    long: "The hands you happily build big pots with before the flop. Rare: 40 of the 1,326 combinations, about 1 hand in 33. Raise and re-raise with them.",
    example: "K♥ K♠ under the gun: open-raise, and re-raise if someone raises you.",
    related: ["starting-hand", "pocket-pair", "four-bet", "three-bet"]
  },
  {
    id: "coin-flip", term: "Coin flip", cat: "hands",
    short: "A roughly 50–50 all-in, like a small pair against two higher cards.",
    long: "The pair is usually a slight favorite, about 50–57% depending on the pair and suits. You can't avoid flips forever, but don't risk your whole stack on one when you could wait for a spot where you're a bigger favorite.",
    example: "2♣ 2♦ against A♠ K♥ all-in before the flop: the pair wins about 53%.",
    related: ["equity", "variance", "pocket-pair", "overcards"]
  },
  {
    id: "playing-the-board", term: "Playing the board", cat: "hands",
    short: "Your best five cards are all on the board; your own cards don't help.",
    long: "The best you can do is split. It happens when the board holds a straight, flush, full house, or two pair plus a high fifth card. Spot it fast so you don't bet as if you were strong.",
    example: "Board 9♠ 8♥ 7♣ 6♦ 5♠ (a straight). With K♦ 2♣ you play the board and can only split, and anyone with a ten beats you.",
    related: ["split-pot", "kicker", "counterfeit"]
  },
  {
    id: "top-kicker", term: "Top kicker", cat: "hands",
    short: "The best kicker your pair can have: usually an ace.",
    long: "Top pair, top kicker beats every other top pair, so you can often bet it for two or three rounds against weaker players. It's still one pair: be careful facing big raises. If you pair the ace, the top kicker is a king.",
    example: "Flop J♦ 8♠ 3♣ and you hold A♥ J♣: top pair, top kicker.",
    related: ["kicker", "top-pair", "dominated"]
  },
  {
    id: "hand-strength", term: "Hand strength", cat: "hands",
    short: "How good your hand is against the hands your opponents could hold now.",
    long: "It's relative: top pair is great against one opponent on a board with few draws, weak against three players on a board with four cards of one suit. Think in tiers: nuts, strong, medium, weak, drawing. The coach labels yours every round.",
    example: "K♠ K♦ on 2♥ 7♣ Q♦ is strong. On A♥ J♥ T♥, the same kings are only a medium hand.",
    related: ["made-hand", "nuts", "board-texture", "range"]
  },
  {
    id: "suited-ace", term: "Suited ace", cat: "hands",
    short: "An ace with a smaller card of the same suit, like A♣ 5♣.",
    long: "It can make the nut flush, and A-5 down to A-2 can also make wheels. Good late-seat opens and 3-bet bluffs, since holding an ace makes it less likely they hold A-A or A-K. Weak offsuit aces are much worse: they often lose to a bigger ace.",
    example: "A♦ 4♦ on the button: a good hand to open.",
    related: ["suited", "nut-flush", "wheel", "blocker"]
  },

  /* ============================== MATH ============================== */
  {
    id: "outs", term: "Outs", cat: "math",
    short: "The unseen cards that would make your hand the likely winner.",
    long: "Count only cards that give you the best hand, and discount any that also help your opponent. Then the rule of 2 and 4 (outs × 2 for one card, × 4 for two) turns outs into a quick chance.",
    example: "A♥ K♥ on Q♥ J♣ 4♥: 9 hearts make a flush and 3 more tens make Broadway, 12 outs.",
    related: ["rule-of-2-and-4", "dirty-outs", "draw", "equity"]
  },
  {
    id: "dirty-outs", term: "Dirty outs", cat: "math",
    short: "Outs that improve your hand but may give an opponent a better one.",
    long: "A card that completes your straight but puts a third card of one suit on the board could give someone a flush. Discount these so you don't overrate your chances.",
    example: "9♠ 8♠ on J♥ T♥ 2♣ against a likely flush draw: the Q♥ and 7♥ make your straight but also their flush, so count 6 clean outs, not 8.",
    related: ["outs", "reverse-implied-odds", "open-ended"]
  },
  {
    id: "equity", term: "Equity", cat: "math",
    short: "Your share of the pot: how often you'd win if all the cards were dealt.",
    long: "40% equity in a 100-chip pot is worth 40 chips on average. Compare it with the price you're offered (pot odds) to see whether a call makes money. It changes with every card.",
    example: "Before the flop, A♠ A♥ against K♣ K♦ has about 81% equity.",
    related: ["pot-odds", "required-equity", "equity-realization", "ev"]
  },
  {
    id: "equity-realization", term: "Equity realization", cat: "math",
    short: "How much of your equity you actually win, given your seat and hand.",
    long: "Raw equity assumes all the cards are dealt with no more betting, but real hands have folds and bluffs. Hands played in position, or that make strong pairs or nut draws, realize more; weak offsuit hands out of position realize less, because they often have to fold.",
    example: "8♦ 4♣ may have about 30% equity against a raiser, but out of position it often folds on the flop, so it wins far less than 30% of the pot over time.",
    related: ["equity", "position", "in-position"]
  },
  {
    id: "pot-odds", term: "Pot odds", cat: "math",
    short: "The pot compared with your call; it sets how often you must win.",
    long: "If the pot offers 3 chips for every 1 you put in, you need to win more than 1 time in 4 (25%). Call when your equity is higher.",
    example: "Pot 60, they bet 20, so the pot is 80. You call 20 to win 80, 4 to 1: you need 20 ÷ 100 = 20%.",
    related: ["required-equity", "equity", "implied-odds", "odds-vs-percent"]
  },
  {
    id: "required-equity", term: "Required equity", cat: "math",
    short: "How often a call must win to break even: call ÷ pot after calling.",
    long: "It turns pot odds into a percentage you can compare with your equity. Half-pot bets need 25%, ⅔-pot bets 29%, pot-size bets 33%.",
    example: "Pot 100, they bet 50. You call 50 to win 150: 50 ÷ (150 + 50) = 25%.",
    related: ["pot-odds", "equity", "break-even"]
  },
  {
    id: "implied-odds", term: "Implied odds", cat: "math",
    short: "Extra chips you expect to win later in the hand when you hit.",
    long: "When pot odds alone aren't enough, you may still win more later when you hit, especially with hidden hands like sets. They're better when players have lots of chips left and call big bets, worse when your hand is obvious.",
    example: "You call 6 before the flop with 4♠ 4♦. You flop a set only about 1 time in 8.5, but when you do you might win 100 or more from an overpair.",
    related: ["pot-odds", "reverse-implied-odds", "set", "effective-stack"]
  },
  {
    id: "reverse-implied-odds", term: "Reverse implied odds", cat: "math",
    short: "Chips you stand to lose later when your hand improves but is still second best.",
    long: "Weak made hands and draws to non-nut hands carry them: when you hit, you may still be beaten and pay off big bets. Think of a low flush, or top pair with a weak kicker.",
    example: "K♣ 7♦ on K♥ 8♠ 3♦ facing a tight player's bet: if you call all the way, you'll often lose a big pot to A-K or K-Q.",
    related: ["implied-odds", "dominated", "dirty-outs"]
  },
  {
    id: "ev", term: "Expected value (EV)", cat: "math",
    short: "The average amount a decision wins or loses if you could repeat it many times.",
    long: "Aim for decisions that win on average (+EV), even though you'll still lose many hands. EV = (chance of winning × amount won) − (chance of losing × amount lost). A good call can lose this time and still be right.",
    example: "Call 20 to win 100 with 25% equity: EV = 0.25 × 100 − 0.75 × 20 = 25 − 15 = +10 chips.",
    related: ["equity", "pot-odds", "results-oriented", "variance"]
  },
  {
    id: "rule-of-2-and-4", term: "Rule of 2 and 4", cat: "math",
    short: "Outs × 2 ≈ your % on the next card; outs × 4 ≈ your % from flop to river.",
    long: "Each unseen card is about 2% of the deck, so each out is worth about 2% per card to come. Use × 4 only when you'll surely see both turn and river, such as all-in on the flop; facing a bet on each card, use × 2. With more than 8 outs, subtract (outs − 8) from the × 4 figure.",
    example: "Flush draw on the flop: 9 × 4 = 36, minus 1 (9 − 8) = 35%, spot on. On the turn: 9 × 2 = 18% (exact 19.6%).",
    related: ["outs", "equity", "pot-odds"]
  },
  {
    id: "spr", term: "Stack-to-pot ratio (SPR)", cat: "math",
    short: "Effective stack ÷ pot on the flop: how committed you are to the pot.",
    long: "Low SPR (under about 4): the pot is already big next to what's left, so top pair is often good enough to go all-in. High SPR (over about 10): there's room for several big bets, so you want very strong hands, like sets, before putting everything in.",
    example: "Pot 20 on the flop, effective stack 180: SPR = 180 ÷ 20 = 9.",
    related: ["effective-stack", "pot-committed", "stack"]
  },
  {
    id: "fold-equity", term: "Fold equity", cat: "math",
    short: "The extra value from the chance your bet makes an opponent fold.",
    long: "It's why betting can beat checking even with a weak hand. Highest against cautious players, near zero against calling stations (players who call almost anything). Semi-bluffs combine it with real equity.",
    example: "If they fold half the time to your 30-chip bet into 40, folds alone win you 40 chips half the time.",
    related: ["semi-bluff", "bluff", "break-even", "shove"]
  },
  {
    id: "break-even", term: "Break-even point", cat: "math",
    short: "The win rate (or fold rate) at which a play neither makes nor loses money.",
    long: "For a call, it's the required equity; for a bluff, how often they must fold: risk ÷ (risk + reward). Anything above it is profitable.",
    example: "Bluff 50 into 100: break-even = 50 ÷ (50 + 100) = 33%. If they fold more than 1 time in 3, you profit.",
    related: ["required-equity", "bluff", "mdf"]
  },
  {
    id: "odds-vs-percent", term: "Odds vs. percentages", cat: "math",
    short: "Two ways to write a chance: 3 to 1 against = 1 win in 4 = 25%.",
    long: "Odds compare losses to wins; percentages compare wins to the total. To turn X to 1 into a percentage, work out 1 ÷ (X + 1). This app mostly uses percentages.",
    example: "A turn flush draw hits with 9 of 46 cards and misses with 37: 37 to 9, about 4.1 to 1 against, which is 9 ÷ 46 = 19.6%.",
    related: ["pot-odds", "equity", "required-equity"]
  },
  {
    id: "variance", term: "Variance", cat: "math",
    short: "The natural ups and downs in results caused by short-term luck.",
    long: "Even perfect play loses often over hundreds of hands. It's why you need a bankroll (money set aside for poker) and should judge decisions, not results. Over many thousands of hands, skill wins out.",
    example: "All-in before the flop with A♦ A♣ against K♠ K♥ (about 81% to win), you lose. That's variance, not a mistake.",
    related: ["bankroll", "results-oriented", "sample-size", "ev"]
  },
  {
    id: "sample-size", term: "Sample size", cat: "math",
    short: "How many hands or results you have seen; small samples are mostly noise.",
    long: "A few sessions say almost nothing about your true win rate. Player stats like VPIP (how often a player puts chips in before the flop) need at least dozens of hands to mean much; win rates need tens of thousands. Don't overhaul your game after a few bad results.",
    example: "After 20 hands, a VPIP of 60% might just mean good cards. After 200, it's a reliable read.",
    related: ["variance", "vpip", "results-oriented"]
  },
  {
    id: "combos", term: "Combinations (combos)", cat: "math",
    short: "Ways a hand can be dealt: 6 per pair, 16 per unpaired hand (4 suited).",
    long: "Combos tell you how likely each hand is among the hands an opponent could hold (their range). Cards you can see remove them: with an ace on the board, A-A has only 3 left. There are 1,326 in all.",
    example: "A-K can be dealt 4 suited + 12 offsuit = 16 ways. If you hold an ace yourself, only 3 × 4 = 12 remain.",
    related: ["range", "blocker", "hand-reading", "starting-hand"]
  },
  {
    id: "mdf", term: "Minimum defense frequency (MDF)", cat: "math",
    short: "How often you must not fold, so bluffs can't profit: pot ÷ (pot + bet).",
    long: "Fold more often than this and a bluff of that size wins more than it risks, so opponents can bluff with any hand at a profit. It's a guide from theory: against players who rarely bluff, fold more. Against a half-pot bet it's about 67%.",
    example: "Pot 100, they bet 100: MDF = 100 ÷ 200 = 50%, so in theory call or raise with at least half the hands you could hold here.",
    related: ["break-even", "gto", "exploit", "check-fold"]
  },
  {
    id: "gto", term: "GTO (game theory optimal)", cat: "math",
    short: "A balanced strategy that can't be exploited, worked out by computer solvers.",
    long: "It mixes value bets and bluffs in ratios opponents can't profit from. A good starting point, but against weak players, exploiting their mistakes wins more. Learn the basics first.",
    example: "A GTO strategy might bet a hand 60% of the time and check it 40%, to stay balanced.",
    related: ["exploit", "balance", "mdf"]
  },
  {
    id: "exploit", term: "Exploitative play", cat: "math",
    short: "Changing your strategy to profit from an opponent's specific mistakes.",
    long: "Someone folds too much: bluff them more. Someone calls too much: value bet more and bluff less. It's how most money is won at low stakes.",
    example: "A player has folded to every c-bet tonight, so you c-bet every flop against them, even with nothing.",
    related: ["gto", "player-type", "calling-station", "nit"]
  },
  {
    id: "range", term: "Range", cat: "math",
    short: "All the hands a player could have in a spot, given their actions so far.",
    long: "Strong players list every possible hand instead of guessing one, and narrow the list as the hand goes on. Ranges are written like '77+, AJs+, KQs, AQo+', where + means 'and better of that type'.",
    example: "A tight UTG range of 77+, AJs+, KQs, AQo+ is 88 combos, about 6.6% of all hands.",
    related: ["hand-reading", "combos", "capped-range", "polarized"]
  },

  /* ============================ STRATEGY ============================ */
  {
    id: "hand-reading", term: "Hand reading", cat: "strategy",
    short: "Using an opponent's actions to narrow down what they might hold.",
    long: "Start with the hands they'd play before the flop, then cross off any that wouldn't have acted as they did. Every bet, check and bet size is a clue.",
    example: "A tight player raises, bets K♠ 7♦ 2♣, then bets big on a 3♥ turn. What's left is mostly strong kings, sets and overpairs.",
    related: ["range", "combos", "tell", "capped-range"]
  },
  {
    id: "board-texture", term: "Board texture", cat: "strategy",
    short: "How connected, suited and paired the community cards are.",
    long: "Texture tells you how many strong hands and draws exist. On dry boards (few draws) whoever has the best hand usually keeps it; on wet boards (many draws) the best hand changes fast. It also guides how much to bet.",
    example: "K♠ 7♦ 2♣ is dry; J♥ T♥ 9♣ is wet.",
    related: ["dry-board", "wet-board", "paired-board", "monotone", "bet-sizing"]
  },
  {
    id: "dry-board", term: "Dry board", cat: "strategy",
    short: "A board with few possible draws: unconnected cards, mostly of different suits.",
    long: "Hands rarely change from card to card. Small c-bets work because the board probably missed your opponent, and a good hand is less at risk.",
    example: "K♠ 7♦ 2♣: no flush draw and very few straight draws.",
    related: ["board-texture", "wet-board", "rainbow", "c-bet"]
  },
  {
    id: "wet-board", term: "Wet board", cat: "strategy",
    short: "A board with many possible draws: connected cards or two or more of a suit.",
    long: "Many hands have strong draws or have already made straights. Bet bigger to make the draws pay, and be careful with one pair: the best hand on the flop often isn't by the river.",
    example: "J♥ T♥ 8♣: straight draws, flush draws and made straights (Q-9 or 9-7) are all possible.",
    related: ["board-texture", "dry-board", "protection", "two-tone"]
  },
  {
    id: "paired-board", term: "Paired board", cat: "strategy",
    short: "A board containing two cards of the same rank.",
    long: "It makes trips and full houses possible but gives most hands nothing, so small c-bets work well. When the board pairs later, straights and flushes become vulnerable to full houses.",
    example: "Q♦ Q♣ 5♠: anyone with a queen has trips, but most hands missed completely.",
    related: ["board-texture", "trips", "full-house", "counterfeit"]
  },
  {
    id: "monotone", term: "Monotone board", cat: "strategy",
    short: "A flop where all three cards are the same suit.",
    long: "Anyone with two of the suit already has a flush. One high card of the suit gives a strong draw and makes your bets believable; without one, play carefully.",
    example: "A♥ 8♥ 3♥: anyone holding two hearts has a flush.",
    related: ["board-texture", "flush", "two-tone", "rainbow"]
  },
  {
    id: "rainbow", term: "Rainbow board", cat: "strategy",
    short: "A flop with three different suits, so no one can have a flush draw yet.",
    long: "Safer for made hands: a flush needs both the turn and river to match a suit. With unconnected ranks, rainbow boards are usually dry.",
    example: "K♠ 7♦ 2♣ is a rainbow flop.",
    related: ["board-texture", "two-tone", "monotone", "backdoor-draw"]
  },
  {
    id: "two-tone", term: "Two-tone board", cat: "strategy",
    short: "A flop with two cards of the same suit, so flush draws are possible.",
    long: "Common, and it gives players flush draws, so bet bigger with strong hands to make those draws pay to see the next card. Watch the turn: a third card of the suit makes flushes possible.",
    example: "K♠ 9♠ 4♦ is two-tone, with two spades.",
    related: ["board-texture", "flush-draw", "wet-board", "rainbow"]
  },
  {
    id: "thin-value", term: "Thin value", cat: "strategy",
    short: "A value bet with a hand only slightly ahead of the hands that will call.",
    long: "Thin bets earn chips cautious players miss. They work best against players who call too much; against tough players, only better hands may call.",
    example: "River K♦ 9♣ 6♠ 4♥ 2♣. You bet 15 into 50 with K♠ 8♠ against a calling station (a player who calls almost anything) who'll call with any pair.",
    related: ["value-bet", "calling-station", "merged-range"]
  },
  {
    id: "pot-control", term: "Pot control", cat: "strategy",
    short: "Keeping the pot small with a medium hand, to avoid losing a big one.",
    long: "Medium hands like middle pair, or top pair with a weak kicker, don't want a huge pot. Checking when you act last is the easiest way. Build a big pot only when your hand can take it.",
    example: "Turn, Q♣ T♣ on Q♦ 8♠ 5♥ 2♣ against a tough opponent: you check behind to keep the pot small.",
    related: ["middle-pair", "showdown-value", "in-position", "check-call"]
  },
  {
    id: "protection", term: "Protection", cat: "strategy",
    short: "Betting so draws and weaker hands must pay to see more cards, or fold.",
    long: "When your hand is best now but a later card could beat it, a bet stops opponents seeing that card for free. Bet for protection only with a hand you'd also bet for value; it matters most on wet boards and in multiway pots.",
    example: "Q♠ Q♥ on J♥ 8♥ 3♣: betting makes flush and straight draws pay instead of seeing the turn free.",
    related: ["value-bet", "wet-board", "overpair", "slowplay"]
  },
  {
    id: "polarized", term: "Polarized range", cat: "strategy",
    short: "A range made of very strong hands and bluffs, with few medium hands.",
    long: "Big bets and overbets usually come from polarized ranges, because medium hands prefer to check or bet small. Facing one, your call depends on how often that player bluffs.",
    example: "A river overbet from a good player is often the best possible hand or a missed draw, rarely just top pair.",
    related: ["merged-range", "overbet", "range", "balance"]
  },
  {
    id: "merged-range", term: "Merged range", cat: "strategy",
    short: "A betting range of mostly strong and medium hands with few bluffs; also called linear.",
    long: "It goes with smaller bets aimed at getting called by medium hands. Against players who call a lot it's very profitable; many low-stakes players bet this way without knowing it.",
    example: "Betting one-third pot on the river with top pair, two pair and sets, while almost never bluffing.",
    related: ["polarized", "thin-value", "value-bet"]
  },
  {
    id: "showdown-value", term: "Showdown value", cat: "strategy",
    short: "When a hand has a fair chance of winning at showdown without betting.",
    long: "Hands with it, like middle pair, often prefer to check and reach showdown cheaply. Bluffing with them throws that value away; hands with none make better bluffs.",
    example: "River K♣ 9♦ 5♠ 3♥ 2♣: 9♥ 8♥ (second pair) has showdown value; Q♥ J♥ (queen high) doesn't.",
    related: ["middle-pair", "pot-control", "bluff", "made-hand"]
  },
  {
    id: "blocker", term: "Blocker", cat: "strategy",
    short: "A card you hold that makes certain opponent hands less likely.",
    long: "Holding the A♠ with three spades on the board means they can't have the ace-high flush, which makes it a good bluffing card. Blockers also cut combos when you count a range. Use them to settle close decisions only.",
    example: "Board K♠ 8♠ 4♠ 2♦ 7♣. You bluff with A♠ 3♥: holding the A♠, you know they can't have the nut flush.",
    related: ["combos", "bluff", "suited-ace", "nut-flush"]
  },
  {
    id: "range-advantage", term: "Range advantage", cat: "strategy",
    short: "Having more strong hands in your range than your opponent has on a given board.",
    long: "The preflop raiser usually has it on high boards like A-K-4, holding more A-A, K-K and A-K. It supports small, frequent c-bets. On low, connected boards the caller often has it instead.",
    example: "Under the gun raises and the big blind calls. On A♦ K♠ 4♣, the raiser has a big range advantage.",
    related: ["range", "c-bet", "initiative", "board-texture"]
  },
  {
    id: "balance", term: "Balance", cat: "strategy",
    short: "Taking the same actions with strong hands and bluffs, so opponents can't tell which.",
    long: "If you bet big only with the nuts, observant players fold every time. Against weak players, balance matters less than exploiting their mistakes.",
    example: "You bet two-thirds pot on the river both with strong hands and with some missed draws.",
    related: ["gto", "polarized", "table-image"]
  },
  {
    id: "tilt", term: "Tilt", cat: "strategy",
    short: "Playing worse because of frustration, anger or excitement, often after a bad beat.",
    long: "Tilt costs more than almost any strategy mistake. Signs: playing too many hands, chasing losses, wild calls. When you notice it, take a break.",
    example: "After losing with aces, you call three bets with 9♣ 4♦ to 'win it back'. That's tilt.",
    related: ["bad-beat", "variance", "results-oriented", "bankroll"]
  },
  {
    id: "table-image", term: "Table image", cat: "strategy",
    short: "How the other players see your style, based on what you've shown them.",
    long: "After you're caught bluffing, you get called more, so value bet more. After a tight spell, your bluffs get more respect. Your image shifts through the session.",
    example: "You've folded for an hour. When you finally raise, everyone folds to your tight image.",
    related: ["tell", "balance", "player-type"]
  },
  {
    id: "tell", term: "Tell", cat: "strategy",
    short: "A habit or betting pattern that gives away information about a player's hand.",
    long: "Live tells include shaking hands or sudden chattiness; online and here, tells are betting patterns, timing and bet sizes, which are far more reliable. Never rely on one tell alone.",
    example: "An opponent always bets small with draws and big with made hands. Their bet size is a tell.",
    related: ["hand-reading", "table-image", "player-type"]
  },
  {
    id: "bankroll", term: "Bankroll", cat: "strategy",
    short: "Money set aside only for poker, big enough to survive normal losing streaks.",
    long: "Even winning players lose for long stretches. A common cash-game guide is at least 20 buy-ins for your stake, 30 or more to be safer. Never play with money you need to live on.",
    example: "To play 1/2 with 200-chip buy-ins, a careful bankroll is 20 × 200 = 4,000 chips or more.",
    related: ["variance", "buy-in", "tilt"]
  },
  {
    id: "steal", term: "Steal", cat: "strategy",
    short: "Raising from a late seat mainly to make the blinds fold, so you take the chips they were forced to put in.",
    long: "Stealing is how good players pay for their own blinds. The cutoff, button and small blind are the main stealing seats. Steal more against tight blinds, less against aggressive ones.",
    example: "Folded to you on the button with K♣ 9♦. You raise to 2.5 bb, and both blinds fold.",
    related: ["blind-defense", "late-position", "open-raise", "nit"]
  },
  {
    id: "blind-defense", term: "Blind defense", cat: "strategy",
    short: "Calling or re-raising from the blinds against a likely steal.",
    long: "Chips already in give the big blind a discount, so it can defend many hands against small raises. Fold too often and opponents can raise every time and take your blind; call too often when you'll act first after the flop and you slowly lose chips. Defend more against late-seat opens than early ones.",
    example: "The button opens to 2.5 bb. From the big blind you call with Q♥ 9♥, paying 1.5 bb more to see a flop.",
    related: ["steal", "bb", "pot-odds", "three-bet"]
  },
  {
    id: "initiative", term: "Initiative", cat: "strategy",
    short: "Being the last player to bet or raise, usually the preflop raiser.",
    long: "The player with it can bet the flop and look strong, often winning when the flop helps neither player; the other player usually checks to them. It's a big reason raising beats limping.",
    example: "You raised and your opponent called. On the flop you have the initiative, and they check to you.",
    related: ["c-bet", "limp", "range-advantage"]
  },
  {
    id: "bet-sizing", term: "Bet sizing", cat: "strategy",
    short: "Choosing how much to bet, usually as a fraction of the pot.",
    long: "Size sets the price you offer and which hands can call. Common sizes: ⅓ pot (small, often on dry boards), ½ to ⅔ pot (standard), pot or more (often on wet boards). Pick a size for your goal, not just your hand.",
    example: "In a 30-chip pot, ⅓ pot is 10, ½ pot is 15 and a pot-size bet is 30.",
    related: ["board-texture", "overbet", "pot-odds", "value-bet"]
  },
  {
    id: "pot-committed", term: "Pot-committed", cat: "strategy",
    short: "So much of your stack is already in that folding is rarely right.",
    long: "Once a big share of your stack is in, the price on the rest is usually good enough. Plan ahead so you don't commit with a weak hand by accident.",
    example: "You have 30 left and the pot is 200. Calling all-in needs only 30 ÷ 230 = 13%.",
    related: ["spr", "all-in", "pot-odds"]
  },
  {
    id: "capped-range", term: "Capped range", cat: "strategy",
    short: "A range that can't hold the strongest hands, because of how the player acted.",
    long: "A player who only called before the flop rarely has A-A; one who checked behind on the flop rarely has a very strong hand. Capped ranges are good targets for big bets: they lack the hands that happily call.",
    example: "A player cold-calls before the flop, then checks back K♦ 8♠ 3♣. Their range is capped: they'd usually bet a set or two pair.",
    related: ["range", "overbet", "probe-bet", "squeeze"]
  },
  {
    id: "scare-card", term: "Scare card", cat: "strategy",
    short: "A turn or river card that makes stronger hands possible, changing who is likely ahead.",
    long: "Overcards and cards that complete flushes or straights are typical. They're good cards to keep bluffing on if they could have made the hand your bets have been claiming, and a signal to slow down with medium hands.",
    example: "J♣ J♦ on T♠ 7♥ 3♦. The turn A♠ is a scare card: it could give your opponent a pair of aces.",
    related: ["barrel", "board-texture", "bluff"]
  },
  {
    id: "bad-beat", term: "Bad beat", cat: "strategy",
    short: "Losing as a big favorite because a late card went against you.",
    long: "At 80% to win, you still lose 1 time in 5. Getting your money in ahead is the goal; review the decision, not the outcome.",
    example: "A♠ A♥ against Q♦ J♦ on A♣ 8♣ 3♦. The turn T♥ and river K♠ give them a straight.",
    related: ["cooler", "suckout", "variance", "tilt"]
  },
  {
    id: "cooler", term: "Cooler", cat: "strategy",
    short: "Two very strong hands meet and the loss is almost impossible to avoid.",
    long: "Unlike a bad beat, the loser wasn't a big favorite; they ran into a bigger hand. Kings against aces before the flop is the classic cooler. Nobody misplayed it.",
    example: "7♠ 7♦ on K♣ 8♥ 7♣: you lose all your chips to 8♣ 8♦, three eights against your three sevens.",
    related: ["bad-beat", "variance", "set"]
  },
  {
    id: "suckout", term: "Suckout", cat: "strategy",
    short: "Winning a hand as a big underdog because a lucky card arrived.",
    long: "The other side of a bad beat. Even when it wins, calling with poor odds was a long-run mistake. Treat suckouts and bad beats alike: as variance.",
    example: "Board K♦ 9♣ 3♠ 2♥. You call an all-in with 6♠ 6♥ against K♠ Q♥ (2 outs, about 4.5%), and the river is the 6♦.",
    related: ["bad-beat", "variance", "results-oriented"]
  },
  {
    id: "results-oriented", term: "Results-oriented thinking", cat: "strategy",
    short: "Judging a decision by how it turned out, not by whether it was right.",
    long: "A great call can lose and a terrible one can win, so judging by results teaches the wrong lessons. Ask instead whether it would win on average (+EV) given what you knew at the time.",
    example: "You fold a flush draw to a big bet without the right price, and the river would have made your flush. Folding was still right.",
    related: ["ev", "variance", "tilt", "hand-history"]
  },

  /* ============================ PLAYERS ============================ */
  {
    id: "vpip", term: "VPIP", cat: "players",
    short: "Voluntarily Put money In Pot: % of hands played (called or raised) before the flop.",
    long: "It shows how loose a player is; posting blinds doesn't count. About 20–28% is typical for winning six-max regulars; 40% or more is very loose. Check it first.",
    example: "A player who called or raised before the flop in 30 of 100 hands has a VPIP of 30%.",
    related: ["pfr", "aggression-factor", "player-type", "loose"]
  },
  {
    id: "pfr", term: "PFR", cat: "players",
    short: "Pre-Flop Raise: the % of hands a player raises before the flop.",
    long: "Compare it with VPIP: a small gap means an aggressive player who raises most hands they play; a big gap, a passive one who calls a lot.",
    example: "VPIP 24% and PFR 20%: tight-aggressive. VPIP 45% and PFR 6%: loose-passive.",
    related: ["vpip", "aggression-factor", "tag", "calling-station"]
  },
  {
    id: "aggression-factor", term: "Aggression factor (AF)", cat: "players",
    short: "(Bets + raises) ÷ calls after the flop: how aggressive a player is.",
    long: "Under 2 is passive (under 1 means more calls than bets and raises), winning regulars usually land between 2 and 4, and above 4 is very aggressive. When a passive player bets, it usually means a strong hand.",
    example: "30 bets and raises and 15 calls after the flop: AF = 30 ÷ 15 = 2.",
    related: ["vpip", "pfr", "aggressive", "passive"]
  },
  {
    id: "tight", term: "Tight", cat: "players",
    short: "Playing relatively few hands, only strong ones.",
    long: "Best for beginners: fewer, stronger hands mean easier decisions. Too tight, though, and the blinds slowly drain your stack, and opponents learn to fold when you bet. Tight or loose is which hands; aggressive or passive is how.",
    example: "A tight player folds K♦ 9♣ and Q♠ 7♠ before the flop from most seats.",
    related: ["loose", "nit", "tag", "vpip"]
  },
  {
    id: "loose", term: "Loose", cat: "players",
    short: "Playing many hands.",
    long: "Loose players see lots of flops with weak hands, which costs money unless they play very well after. Against them, value bet more and play stronger hands. Loose doesn't mean aggressive.",
    example: "A loose player calls before the flop with J♣ 5♦ and 8♠ 3♠.",
    related: ["tight", "lag", "calling-station", "vpip"]
  },
  {
    id: "passive", term: "Passive", cat: "players",
    short: "Tending to check and call rather than bet and raise.",
    long: "Passive players let others control the pot and rarely win without a showdown. When one suddenly bets or raises, they usually have a strong hand. Against them, bet for value and respect their aggression.",
    example: "A passive player checks and calls on all three streets, then shows top pair.",
    related: ["aggressive", "calling-station", "rock", "aggression-factor"]
  },
  {
    id: "aggressive", term: "Aggressive", cat: "players",
    short: "Tending to bet and raise rather than check and call.",
    long: "Aggression wins pots without showdowns and builds big pots with strong hands. Too much becomes predictable and gets trapped: against aggressive players, let them bet into your strong hands.",
    example: "An aggressive player raises before the flop, bets the flop and bets again on the turn.",
    related: ["passive", "lag", "maniac", "aggression-factor"]
  },
  {
    id: "nit", term: "Nit", cat: "players",
    short: "An extremely tight player: fewer than 1 hand in 5 (VPIP under 18%), rarely a bluff.",
    long: "When a nit bets big, believe it. Raise often when they're in the blinds (they fold, and you take their chips), fold medium hands when they bet or raise, and don't call their big bets.",
    example: "A nit with a 10% VPIP finally 3-bets you. Fold all but your very best hands.",
    related: ["rock", "tight", "steal", "player-type"]
  },
  {
    id: "rock", term: "Rock", cat: "players",
    short: "A very tight, passive player who almost never bets without a strong hand.",
    long: "Even more predictable than a nit: checks and calls with medium hands, raises only with very strong hands. Raise often when they're in the blinds, since they fold and leave you their chips. Bet medium-strong hands, because they call with weaker ones, but fold when they raise.",
    example: "A rock check-raises the river. Unless you have a very strong hand, fold.",
    related: ["nit", "passive", "tight", "player-type"]
  },
  {
    id: "tag", term: "TAG (tight-aggressive)", cat: "players",
    short: "Plays few hands, but bets and raises with them.",
    long: "The style to start with: you play only good hands, and your bets and raises make opponents fold. Against a TAG, avoid close decisions, and raise into their blinds if they fold a lot.",
    example: "A TAG with VPIP 22% and PFR 18% enters most pots with a raise.",
    related: ["lag", "tight", "aggressive", "player-type"]
  },
  {
    id: "lag", term: "LAG (loose-aggressive)", cat: "players",
    short: "Plays many hands and plays them aggressively.",
    long: "A skilled LAG is hard to face, because you keep facing bets with medium hands. Unskilled ones lose chips bluffing too much. Against LAGs, call with slightly weaker hands than usual and re-raise your strong ones.",
    example: "A LAG opens 35% of hands and 3-bets often. On K♦ 8♣ 3♠ you call their bet with 8♠ 7♠ (middle pair) more readily than against a nit.",
    related: ["tag", "loose", "aggressive", "maniac"]
  },
  {
    id: "calling-station", term: "Calling station", cat: "players",
    short: "A player who calls far too often and rarely folds or raises.",
    long: "The easiest players to beat: don't bluff them, just bet when you have a hand, bigger than usual and even with hands only slightly better than theirs, and give up when you don't.",
    example: "A calling station calls three bets with 7♦ 5♦ (bottom pair) on K♣ Q♥ 5♠.",
    related: ["fish", "passive", "thin-value", "loose"]
  },
  {
    id: "maniac", term: "Maniac", cat: "players",
    short: "A wildly aggressive player who bets and raises with almost anything.",
    long: "Maniacs make huge pots and big swings. Tighten up, let them bluff into your strong hands, and call to the river with weaker hands than usual; don't try to out-bluff them.",
    example: "A maniac re-raises almost every hand. You wait for hands like A♥ Q♥ and T♣ T♦, then call or re-raise.",
    related: ["lag", "aggressive", "player-type"]
  },
  {
    id: "fish", term: "Fish", cat: "players",
    short: "A weak, usually recreational player who makes frequent mistakes.",
    long: "Most of the profit at any table comes from them. Play more pots against fish, especially when you act after them, and value bet a lot. Be friendly: they're there for fun.",
    example: "A fish limps, calls big raises with weak hands, and chases every draw whatever the price.",
    related: ["calling-station", "shark", "iso-raise"]
  },
  {
    id: "shark", term: "Shark", cat: "players",
    short: "A strong, skilled player.",
    long: "Avoid big pots against sharks without a strong hand. They spot patterns, so be less predictable, or find a table with fewer of them.",
    example: "The shark opens from the button and 3-bets you lightly when you open from the cutoff.",
    related: ["fish", "reg", "tag"]
  },
  {
    id: "reg", term: "Reg (regular)", cat: "players",
    short: "A player who plays often and seriously, usually with a solid, standard style.",
    long: "Regs know standard strategy, so there's little profit against them; look for specific habits, like folding too much to 3-bets. Recreational players, not regs, are the main source of profit.",
    example: "A reg at 23/19 (VPIP/PFR) plays a solid, standard game.",
    related: ["shark", "tag", "vpip"]
  },
  {
    id: "player-type", term: "Player type", cat: "players",
    short: "A label for an opponent's style, based on how loose and how aggressive they are.",
    long: "Most players fit roughly in four boxes: tight-passive, tight-aggressive, loose-passive, loose-aggressive. Spot the type fast and adjust. Every AI opponent here has a type and a personality.",
    example: "VPIP 45% and PFR 5%: loose-passive, a calling station.",
    related: ["vpip", "pfr", "nit", "tag", "lag", "calling-station"]
  }
];
