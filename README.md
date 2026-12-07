[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ninahamdah/dustline-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ninahamdah/dustline-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# DUSTLINE SURVEY — Make the best space exploration game

Entry for the make.fun bounty `best-space-exploration-game-20261204-1200`.

Rover MULE-9 surveys planet Varrun: drive to all six drill sites, drill them, and
bring the ledger home. A dust storm is forecast from launch — it costs time, not
power, so shelter when it hits.

- `game/` — static files, no build step, no network: open `game/index.html` in
  desktop Chrome and play with keyboard (arrows/WASD to drive, Space to drill,
  P to pause) or mouse (click a site to route the rover there).
- `game/src/` — one clear job per file: `config` (tuning, sites, arithmetic),
  `random` (seeded RNG), `world` (rules and state), `rover` (movement),
  `drill` (drilling), `storm` (the dust storm), `log` (discovery log),
  `render` (canvas drawing), `input` (keyboard and pointer), `shots`
  (the four screenshot scenes), `main` (boot and the loop).
- `screenshots/` — 4 frames of the game itself, 1280x800: cover, survey,
  storm, ledger. The first by name is the cover.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `shots.json` — how each screenshot was staged (`?shot=…&seed=1`).

## The numbers close

Credits: 0 → 260 (S1 140 + S2 120) → 420 (+S3 90 + S4 70) → 1020 (+S5 280 + S6 320).
Power: 100.0 → 72.5 → 53.8 → 28.1. Drive 7.5 + 7.5 + 3.1 + 3.1 + 6.6 + 6.6 = 34.4,
drills 6 × 6.25 = 37.5, total drain 71.9: 100.0 − 71.9 = 28.1. The storm books
0.0 power — it takes 41 seconds of sheltered time instead.
