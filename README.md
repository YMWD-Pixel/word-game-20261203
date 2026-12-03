# word-game-20261203

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YMWD-Pixel/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YMWD-Pixel/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Vowel Heist.** The Vowel Thief stole every vowel from the dictionary — steal them back, one word at a time. A word appears as its consonant skeleton with a clue; you type the missing vowels back in order. Ten rounds, three hearts, a 20-second timer per round, and words that get longer and rarer as the heist goes on.

## The twist

You never see the word — only its consonant skeleton and a clue. There is no letter grid to rearrange and no word to guess from a list: your ear for words is the whole game. Each round asks for the vowels *in order*, so every keypress is a small bet: a right vowel clicks into place, a wrong one costs a heart and breaks your streak.

## Rules

- A word appears with all its vowels stolen (A E I O U replaced by blanks), plus a clue.
- Type the missing vowels **in order** — keyboard (A E I O U) or click the vowel buttons.
- Green means the vowel fits. A wrong vowel costs one of your 3 hearts.
- 10 rounds. Round 1–3: short everyday words; 4–7: longer ones; 8–10: long, uncommon words.
- Score: 10 points per vowel, plus up to 20 time-bonus points for a fast solve, plus 5 per streak level.
- Stuck? Press H (or Hint) to reveal the next vowel — it costs up to 15 points, never below zero.
- Run out of time and the word is revealed, costing a heart. Lose all 3 hearts and the Thief escapes; solve all 10 and the case is closed.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files. Play with keyboard (A E I O U to guess, H for a hint, P to pause, Space to start) or mouse (click the vowel buttons). Best score is kept in your browser.

## Files

- `game/index.html`, `game/styles.css` — the page and its look.
- `game/src/words.js` — the 147-word dictionary with clues, in three difficulty tiers.
- `game/src/state.js` — the game rules: rounds, hearts, scoring, hints, timer.
- `game/src/render.js` — the title / play / pause / game-over screens.
- `game/src/input.js` — keyboard input. `game/src/random.js` — seeded random.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end`).
- `main.ts` — hands `game/` and `screenshots/` in with a dossier (`vendor/makefun-game.ts`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=fxcrjdqj&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
