# Word Drift

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalbeladaz/word-drift/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalbeladaz/word-drift/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Drift** — a word game people want to play. Letters drift down the river and float away: catch the ones you need before they are gone, build a word from your rack, and spell it to score. Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The twist

Most word games hand you the letters. Here the letters come to you — and leave without you. A river of letter tiles flows past in three lanes; every tile you don't catch is gone for good. So every word is a small race: spot the letters, scoop them, spell before the river takes them.

## How to play

- **Catch** — click a drifting letter to scoop it into your rack (8 slots).
- **Build** — click rack letters or type on the keyboard to lay out a word (3–8 letters).
- **Spell** — press **Enter** or the SPELL button. Real words score: letter values + a length bonus, and quick words in a row build a **combo** (up to ×3).
- **Golden letters** drift by now and then and are worth **5×**.
- **Target word** — each round hides one (RIVER, then STREAM, then CURRENT). Spell it for a big bonus.
- **TOSS** drops your last caught letter back into the river when your rack is full of dead letters.
- **Backspace** undoes one letter, **CLEAR** empties the tray, **Esc** pauses.

Three rounds of 60 seconds each; the river runs faster every round. Your best score is kept in the browser.

## Play it

No install, no network — serve `game/` with any static server and open `game/index.html`, or run `node serve.ts` and open http://localhost:8080.

## Layout

- `game/index.html` + `game/style.css` — the page and its look
- `game/src/config.js` — tuning, rounds, letter values, palette
- `game/src/words.js` — the dictionary (2,891 everyday words, offline)
- `game/src/world.js` — the rules: river, rack, tray, scoring, combos, rounds
- `game/src/render.js` — drawing: the stage, river tiles, rack, panels
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the screenshot scenes (`?shot=start|play|end`)
- `game/src/random.js` — seeded random, so a seed always replays the same river
- `main.ts` — hands the game in: copies `game/` and `screenshots/`, writes `dossier.json`
- `screenshots/` — 3 screenshots of the real game: the rules, a round in progress, the end of a game

## License

MIT — see [LICENSE](LICENSE).
