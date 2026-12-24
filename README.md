# Poker Coach

A free app for learning No-Limit Texas Hold'em from scratch. A coach explains every decision in plain words and numbers.

It runs in your browser. There's no install, account or server, and no real money.

## Play

1. Download the project (**Code → Download ZIP**) and unzip it.
2. Open `index.html` in any modern browser.

Progress is saved in that browser. To move it, use **Settings → Export backup**, then **Import backup** in the other browser.

## Features

- **A five-stage path:** the basics, seats and starting hands, counting your chances, thinking ahead, and reading players.
- **1–8 computer opponents,** each with a playing style. They notice how you play and adjust.
- **A live coach** that suggests a play and explains why, for your exact hand.
- **A grade for every decision,** with a warning before costly mistakes.
- **Lessons, drills and a glossary,** with spaced review.
- **A review after each session:** your costliest moments, and your numbers compared with winning players.

## Optional AI opponents and coach

Add an Anthropic API key in **Settings** and an AI plays each opponent as a character, answers questions at the table and writes a session review. Without a key, everything works offline.

- The key stays in your browser and is sent only to `api.anthropic.com`. It is never saved in this project or in exported backups.
- API use is pay-as-you-go. Set a low monthly spend limit in your Anthropic console.
- Other local HTML files opened in the same browser can read the same storage. On a shared computer, remove the key when you're done.

## Privacy

No accounts, analytics, ads or tracking. The app only connects to Google Fonts (for fonts) and, if you add a key, `api.anthropic.com`.

## Not gambling

This is a free learning tool:

- Chips are imaginary. They can't be bought, won or cashed out.
- There are no payments, prizes or rewards of any kind.
- It isn't affiliated with any casino, poker site or gaming company.

If you fork it, don't add real money, paid entry or prizes without legal advice where you live.

## How it's built

Plain HTML, CSS and JavaScript. No build step, no dependencies. `index.html` loads the files in `js/`:

| Files | Purpose |
| --- | --- |
| `cards.js`, `equity.js`, `engine.js`, `preflop-data.js` | Cards, hand ranking, win-chance simulation, game rules |
| `bots.js`, `personas.js`, `reads.js`, `stats.js` | Computer opponents and player statistics |
| `coach.js` | Coach analysis, explanations and grades |
| `llm.js` | Optional AI connection |
| `progress.js`, `settings.js`, `curriculum.js` | Saved progress, settings, learning path |
| `content-glossary.js`, `content-lessons.js` | Glossary and lessons |
| `ui-*.js`, `app.js` | Screens |

`COPY-STYLE.md` is the writing guide for all text in the app.

## Where the numbers come from

The strongest computer players (the **Pros** table) and the coach use published solver results rather than guesses, so their habits match real strong play. Used directly in the code, and cited next to it in `js/reads.js` and `js/bots.js`:

- How often the big blind defends against each seat, and the small blind's mix of raising and calling: [Simple GTO](https://simplegto.com/learn/preflop-statistics), six players, 100 big blinds, cash.
- How often the big blind raises when only the small blind limped (about 40%): GTO Preflop's [blind vs blind](https://gtopreflop.com/posts/blind-vs-blind-strategy) results.

Used as benchmarks: long simulated sessions were checked against these, and the players were tuned until they fell inside them.

- How often each seat raises first: Simple GTO (the opening ranges are set close to these).
- How often a raiser folds to a re-raise, and how often each seat re-raises: BeyondGTO's preflop statistics.
- Small blind raise-or-fold play and big blind folding rates: Pokalab.
- The usual statistics of winning players (hands played, raises, aggression, how often they reach and win showdowns), which the session review also compares you with.

Some of these benchmarks are still missed: in long simulations the Pros bet and raise after the flop a little less often than winning players do (an aggression factor of about 2 rather than 2.5 to 3).

## Tests

`tests/` checks the game logic: hand ranking, side pots, chip totals after every hand at 2, 6 and 9 players, and that the coach's advice is always a legal move, including against unusual play (always all in, never folding). Random numbers are seeded, so every run deals the same cards.

- In a browser: open `tests/index.html`.
- On macOS, in a terminal: `sh tests/run.sh` (uses JavaScriptCore, which ships with macOS).

Other checks, in `scripts/`:

- `check-copy.js` flags text that breaks `COPY-STYLE.md` (`jsc scripts/check-copy.js` on macOS). `pre-commit` runs it, plus a syntax check, before each commit.
- `walk-lessons.js` steps through every lesson screen in the browser and reports layout problems. Instructions are at the top of the file.

## License

[MIT](LICENSE)
