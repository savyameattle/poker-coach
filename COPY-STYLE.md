# Writing guide

The reader has never played poker. Every line should explain *why*, not just state a rule.

## Rules

1. **Intuition first, numbers second.** Write "Top 27%: about 1 hand in 4 is this good. Playable from a late seat, not against a raise." Put the working in "How the numbers were worked out".
2. **One idea per sentence.** Bullets: 25 words at most. Paragraphs: 3 sentences at most.
3. **Say it once.** Cut anything that repeats a heading, headline or another line.
4. **Be concrete.** Name the hands (A-K, Q-Q), the seat (the button), the count (4 players still to act) and the chips (call 10 to win 29).
5. **Give every number a meaning.** "Top 8%: about 1 hand in 12", not "top 8%".
6. **Say what happens to the chips.** Someone who has never played should know who puts chips in, who folds and who wins. Write "if everyone folds, you win the chips already in the pot", not "win the blinds".
7. **Never use a word before it's taught.** A reminder goes in brackets: "out of position (acting first)". Seats are written in full with the table label: "the hijack (HJ)".
8. **Plain verbs, active voice, talk to "you".**
9. **Compare with something familiar.** "One win pays for three calls."
10. **Match the verdict to the decision.** Clear spots get a flat verdict. Close calls say so.
11. **No filler or AI-writing habits.** Cut: "not X, but Y" reveals, automatic lists of three, hype words (crucial, key, powerful), dashes as dramatic pauses, praise ("Great job!"), rhetorical questions, stacked hedges, and closing lines that repeat the point.

## Lesson screens

A picture shows the idea; it never replaces the explanation. Every screen in `js/content-steps.js` has:

1. **A headline (`say`)** that states the idea as one plain, complete sentence. No compressed riddles: "Pick a seat. More players after you means fewer hands to raise" fails; "The more players still to act after you, the fewer hands you should raise" passes.
2. **An explanation (`body`), always shown,** of two or three sentences giving the reason. Lead with the intuition: the cause, or a comparison with something familiar ("like a raffle: the more people who draw after you, the likelier one draws a winner"). Then say how to read the picture if it isn't obvious.
3. **A labelled picture.** Every chart has a title (`title`) saying what it measures. Say what one square, dot or bar stands for, and give every colour a legend.
4. **Questions that make you apply the idea** to a new spot. Never ask what the headline, explanation or picture already shows. No two-option giveaways. The answer's `why` is full sentences: the answer, then the reason.

Read every screen as a first-time player: if you would ask "why?" or "what am I looking at?", the screen isn't finished. Audit all screens after any change to lessons, not only the ones someone pointed out.

## Checks

- `scripts/check-copy.js` checks the mechanical rules: explanations, chart titles, answer reasons, spelling, banned phrases. Run it with JavaScriptCore's `jsc` (the command is at the top of the file). `scripts/pre-commit` runs it and blocks the commit on errors; install it as the file says.
- `scripts/walk-lessons.js` steps through every lesson screen in the browser and flags clipped text, squashed bars and overflow. Run it at desktop width and at phone width (375px).
- Neither can tell whether an explanation makes sense. After lesson changes, have someone who doesn't know poker read every screen.

## Fixed facts

Keep these the same on every screen.

- **"Top X%"** ranks all 169 starting hands by how often they win, with a small bonus for pairs, suited and connected cards. Top X% means only X in 100 hands dealt are this good or better.
- **Raise-first lines, 6 players:** under the gun 15%, hijack 21%, cutoff 28%, button 45%, small blind 38%.
- **Raise-first lines, 9 players:** UTG 11%, UTG+1 13%, UTG+2 15%, lojack 17%, hijack 21%, cutoff 28%, button 45%, small blind 38%.
- **Why the lines change:** with more players still to act, one of them is more likely to hold a better hand (1 − 0.9^k). Later seats also act last after the flop.
- **Close call:** within 30% of the line, at least 1.5 and at most 5 points (`PK.Coach.closeBand`).
- **Grades,** by share of the pot lost compared with the coach's play: good under 3%, inaccuracy 3–8%, mistake 8–18%, blunder over 18%.
- **Pot odds:** a call breaks even when it wins your call ÷ (pot + their bet + your call). Shortcuts: ⅓ pot 20%, ½ pot 25%, ⅔ pot 29%, ¾ pot 30%, pot-size 33%.
- **Rule of 2 and 4:** outs × 2 ≈ chance on the next card. Outs × 4 ≈ chance by the river; above 8 outs, subtract (outs − 8).
- **Spelling:** American (practice, color, favorite, math, judgment).
