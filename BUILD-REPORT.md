# BUILD-REPORT — DUSTLINE SURVEY (rebuilt from scratch)

Entry for make.fun `best-space-exploration-game-20261204-1200` (closes 19:00 WIB 7 Dec 2026).
Account: nina, @calm-owl-28-7892. Built 2026-12-07 ~13:10–14:00 WIB in
`~/workspace/makefun/space-game/dustline-v2/` — a new directory, fresh code, no file
taken from any earlier dustline scaffold.

## What it is

Rover MULE-9 surveys planet Varrun: drive to six drill sites, drill them, ride out a
dust storm, close the ledger. Static files in `game/` (index.html + 11 ES modules, no
network, no build step). Keyboard (arrows/WASD, Space drill, P pause) and mouse
(click a site to route). `?seed=N` fixes the world; `?shot=start|survey|storm|ledger`
stages a screenshot scene through the real `step()` loop.

## Frames (screenshots/, 1280×800 JPEG q85, all ≤ 256 KiB)

| # | file | bytes | sha256 (first 16) | contents (verified by eye + sim) |
|---|------|-------|-------------------|----------------------------------|
| 1 | 1-cover.jpg | 70,543 | 383c24823258d905 | Title. Credits 0, power 100.0, SOL 230 00:12:02, storm chip "DUST STORM ETA 271 s" fully inside the safe margin |
| 2 | 2-survey.jpg | 62,266 | c907573890cdf455 | S1+S2 drilled. Credits 260, power 72.5, 00:14:17, "ETA 136 s". Log: S1 +140 CR ferric ore, S2 +120 CR basalt core |
| 3 | 3-storm.jpg | 58,515 | 13c07aee8ab2c028 | S1–S4 drilled, storm active. Credits 420, power 53.8, 00:16:37, chip "DUST STORM ACTIVE". Log adds storm arrival + S3 +90, S4 +70 |
| 4 | 4-ledger.jpg | 76,268 | 05815671fb1c46df | Ledger. Credits 1020, power 28.1, 00:19:30, chip "STORM PASSED". Panel: DRIVE 34.4, DRILL 37.5, TOTAL 71.9, POWER 100.0 − 71.9 = 28.1, SITES 6/6 |

## The closing arithmetic (measured from the sim, seed 1)

- Credits: 0 → 260 (S1 140 + S2 120) → 420 (+S3 90 + S4 70) → 1020 (+S5 280 + S6 320). ✓
- Power: 100.0 → 72.5 → 53.8 → 28.1. Drive legs 7.5 + 7.5 + 3.1 + 3.1 + 6.6 + 6.6 = 34.4
  (distances 150/150/62/62/132/132 px × 0.05 PWR/px); drills 6 × 6.25 = 37.5; total drain 71.9;
  100.0 − 71.9 = 28.1. ✓
- Storm: forecast ETA 273 s from launch; active at clock 273 (during the survey after the
  4th drill); shelters 41 s; costs 0.0 PWR — it takes time, not power. ✓
- Drill: 8 sim-seconds, expedition clock ×7.75 during it (62 clock-s per drill); survey 6
  clock-s after each drill; rover 40 px/s.
- Every number in every frame comes from the same `world.state` the log and ledger read,
  so frames, log and ledger cannot disagree.

## Determinism (measured)

- Each shot rendered twice in headless Chromium (seed 1): PNG bytes identical all four
  shots (sha256 match across runs).
- `main.ts` run twice into separate dirs: `dossier.json` byte-identical
  (sha256 `81b217be9619801ae97a04ccc431b40b584932b1d2849cf3afe4efdf21f5dcb2`).
- Dossier: schema `makefun/dossier/v1`, cover 0, 4 JPEG images with sha256s matching the
  files above, source outline 39,696 bytes (cap 163,840), 12 source files, 38,871 bytes.

## Fix after build — ETA rounding (13:48 WIB)

- Frame 2 showed "ETA 135 s" while the clock read 00:14:17 (137 s): 135+137=272, not
  273. Cause: `render.js:259` used `Math.round(273 - state.clock)` while the clock
  display floors. Fix: ETA now computed from the same floored clock as the display
  (`273 - Math.floor(state.clock + 1e-6)`); frame 2 re-shot twice byte-identical
  (62,266 B, sha `c9075738…`), now reads "ETA 136 s" (136+137=273); frame 1
  re-verified unchanged ("ETA 271 s"). Dossier re-run 2× byte-identical (new sha
  `81b217be…`). Credits/power/ledger numbers were exact throughout and are untouched.

## Defects found during the build — all fixed in this tree

1. **Power rounding**: booking each drill as `round1(6.25)` = 6.3 drifted power to 72.6 /
   28.4. Fixed: books keep exact floats; only display and ledger round to one decimal.
2. **Render crash**: `stars`/`motes` lived on the world object, render read them off
   `state`. Fixed: they now live in `state`.
3. **Site-name collisions**: full names at S2/S3/S4 (62 px apart) overlapped each other
   and the rover. Fixed: short labels (FERRIC / BASALT / GLASS / CRATER / EMBER / HOLLOW)
   on dark chips; full names stay in the log and ledger.
4. **Rover wheel clipped the checkmark** on the site it was parked at. Fixed: sites draw
   after the rover, so discs and checkmarks stay readable over the wheels.
5. **Clock off by one second** (00:12:01 instead of 00:12:02): float accumulation over
   120 steps of 1/60. Fixed: 1e-6 epsilon in `clockText`.

## How the frames were captured (method note)

This VM's Chromium cannot navigate to localhost: the sandboxed build has no loopback
(`--unshare-net`) and the raw binary blocks loopback navigation
(`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`). So the frames were shot with Puppeteer
against the raw Chromium binary over `file://`, loading an esbuild bundle of the same
`src/main.js` (classic script, no module CORS issue) in `/tmp/shot-page/` — capture-only,
not part of this repo. The shipped `game/` is the untouched ES-module version. The bundle
is the same code (esbuild resolves every import), the staged scenes run the real `step()`
loop, and the numbers were cross-checked in Node (`node /tmp/test-sim.mjs` logic) and by
reading the rendered frames.

## Uncertainties / open points

- The ES-module version served over HTTP was **not** screenshot-tested in a browser in
  this VM (localhost navigation is blocked here — see above). Verified instead: esbuild
  bundles all modules cleanly, the Node sim reproduces the exact chain, every game file
  serves HTTP 200 from `serve.ts`, and the rendered frames come from the same code. The
  parent should do a live-browser sanity check of the published repo if one is available.
- The SOL clock can sit up to ~0.5 s past the hand-computed nominal (arrival-step
  quantisation: the rover needs one extra 1/60 s step per leg/drill/survey when a distance
  does not divide evenly). Frame 4 reads 00:19:30; the nominal sum is ~450.6 s elapsed
  (00:19:30) and the sim lands at 450.95–451.05, so the display matches the true sim state
  — the 1-second boundary is a quantisation artifact, not an error. The checkable numbers
  (credits, power, ETA, ledger) are exact.
- No network references exist in `game/` (grep-verified); the game makes no requests at
  runtime. Fonts are system fonts only.

## Files

- `game/` — index.html + `src/` (config, random, world, rover, drill, storm, log, render,
  input, shots, main). 12 files, 38,871 bytes.
- `main.ts` — hand-in program (copies game/ + screenshots/ to `$MAKEFUN_OUTPUT_DIR`,
  writes dossier.json via vendored `vendor/makefun-game.ts`).
- `serve.ts`, `shots.json`, `LICENSE` (MIT), `README.md`, `BUILD-REPORT.md` (this file).
- Run: `node serve.ts` → http://localhost:8081. Hand in:
  `MAKEFUN_OUTPUT_DIR=out node main.ts`.
