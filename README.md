# The Midnight Sleeper — Spot the Difference

![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/usb-star001/spot-the-difference-night-train/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/usb-star001/spot-the-difference-night-train/reward.svg)

A make.fun bounty entry for [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

**▶ [Play The Midnight Sleeper in your browser](https://usb-star001.github.io/spot-the-difference-night-train/)**

[![The Midnight Sleeper — Platform at Dusk, 3 of 7 differences found](screenshots/1-cover.jpg)](https://usb-star001.github.io/spot-the-difference-night-train/)

## The game in exact numbers

- **10 scenes** on one overnight train journey: Platform at Dusk, The Ticket Hall, Dining Car, Sleeper Cabin, Luggage Van, Observation Deck, Wayside Halt, The Footplate, Conductor's Brake Van, Dawn Arrival
- **7 differences per scene, 70 differences in all**
- **30 stars** to earn (up to 3 per scene), scenes unlock in journey order
- Difficulty rises across the journey: 3 Easy scenes (3:00 / 2:50), 4 Medium (2:40 / 2:30), 3 Hard (2:20 / 2:10)
- Difference kinds: colour change, missing object, added object, moved object, size change, pattern/count change, sign and clock text changes — at least 4 kinds in every scene
- **42 headless test checks pass** (`node tests/game.test.mjs`): every scene's declared differences match the applied ones, every centre click registers found, a click away registers a mistake, the counter decrements, all-found wins, timer expiry ends the scene, hints target an unfound difference, stars and unlocking update

## Features

- Two near-identical pictures side by side; click a difference on **either** picture and it is ringed on **both**
- Big **REMAINING** counter, found count, per-scene timer bar, score, streak and mistakes in the HUD
- Scoring: 100 points per find, +10 per streak step, +2 per second left; a wrong click costs 5 seconds and the streak
- **Hint** button (H) pulses golden rings around one unfound difference, −50 points, 8-second cooldown
- **Magnifier** lens (M) zooms 2× under the pointer; **pause** (P) covers the pictures
- Keyboard play: arrow keys / WASD move a dashed focus ring, Tab switches picture, Enter confirms
- Level select with live thumbnails, tier, time limit, best score and stars per scene
- Win screen with an exact score breakdown (finds, streak bonus, time bonus, hints, mistakes) and stars; time-up screen with retry
- WebAudio sound effects made in code: find chime that rises with the streak, mistake buzz, hint sparkle, win jingle, time-up tone — no audio files
- Progress saved locally; no network request, no external assets: every scene is drawn procedurally on canvas

## How the pictures stay honest

Each scene is one list of drawable elements (`game/src/scenes.js`). The right-hand picture is never drawn by hand: `applyDifferences()` derives it from the left-hand list by applying the scene's 7 declared differences, so the two pictures differ **only** where a difference says they do — correctness is structural, and the tests prove it scene by scene.

## Structure

- `game/index.html` + `game/style.css` — the desktop stage, HUD and screens
- `game/src/scenes.js` — the 10 scenes: element lists and difference lists
- `game/src/render.js` — one small painter per element kind; found rings, hint pulse, mistake flash, focus ring
- `game/src/logic.js` — pure rules: finding, scoring, timer, hints, streaks, stars, progression (no DOM, so Node tests drive the real rules)
- `game/src/main.js` — wiring: canvases, HUD, screens, magnifier, screenshot poses (`?shot=cover|hint|levels|win|timeup`)
- `game/src/input.js` — pointer-to-panel mapping and the keyboard focus ring
- `game/src/audio.js` — WebAudio sound effects
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`); `serve.ts` serves the game locally
- `tests/game.test.mjs` — the 42-check headless suite

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node tests/game.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of this code in Chrome at 1280×720: mid-game with 3 found and 4 remaining, a hint pulse in the Sleeper Cabin, the scene select with stars, and the win breakdown (700 + 210 + 128 − 50 = 988).

## License

MIT — see `LICENSE`. All art, names, scenes and sounds are original to this entry.
