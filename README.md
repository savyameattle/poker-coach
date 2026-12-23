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

## License

[MIT](LICENSE)
