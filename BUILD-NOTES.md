# BUILD NOTES — RUNTUH! Bengkel Jembatan (best-physics-sandbox-game-20261129-0300)

## Concept

An Indonesian physics sandbox, built from scratch in one session on
29 Nov 2026: the player is the builder of "Runtuh! Bengkel Jembatan"
(Collapse! Bridge Workshop), spanning a river canyon with beams, ropes,
wheels and weights. The idea is deliberately local — a canyon workshop,
rupiah-free budget points, Indonesian challenge names — so the sandbox has
a look of its own instead of a generic bridge builder. All art is canvas
shapes drawn in code (`game/src/render.js`); all sound is synthesized with
WebAudio (`game/src/audio.js`). No images, no audio files, no libraries, no
network request at run time.

## How it plays

1. The player drags to place beams (wood, steel, rope) between snap points:
   cliff anchor bolts, existing joints, or a 20 px grid. Click to spawn
   wheels, iron balls and crates. Erase refunds the budget (60 total).
2. A custom verlet engine (`game/src/physics.js`) simulates points and
   distance links: beams carry load, ropes only pull, balls and wheels
   collide with beams and rest/roll on them, and a beam snaps when its
   joint folds too far from the shape it was built in (wood 18°, steel
   12°) or stretches past its limit. Snapped beams fall as visible debris.
3. Three challenges with live scores in the HUD: bridge the gap and get the
   50 kg test ball across (T), build the tallest tower, roll a wheeled
   vehicle the furthest. Wind (W), earthquake (E) and gravity toggle (G)
   stress-test any structure. Best records persist in localStorage.

## What was tested (headless Chrome 159, 29 Nov 2026)

- **Syntax:** `node --check` passes on all 10 game sources + main.ts.
- **Full playtest (`playtest.mjs`, real CDP mouse drag + clicks):** title →
  start, one wooden beam dragged from the cliff anchor, one wheel spawned,
  test ball dropped via UJI BEBAN — simulation clock advanced, 1 test ball,
  zero console errors. (A double-fire bug found here — toolbar buttons
  acting on both mousedown and mouseup — was fixed and re-tested.)
- **Physics probes (`probe.mjs`, staged scenes):** build scene 0 snaps
  (half-bridge stands), collapse scene 3 snaps (bare deck breaks under
  100 kg), vehicle scene 0 snaps (cart intact mid-flight), result scene
  0 snaps (steel truss stands). Two real engine bugs were found and fixed
  along the way: balls fell through beams (no point–beam collision — now
  added, with load transferred to the beam ends) and strain was read after
  the solver had already restored rest length (now read on the first
  relaxation pass, signed, stretch-only).
- **Screenshots:** 4 staged scenes via `?shot=build|collapse|vehicle|result`
  (`game/src/shots.js`, each a real world state built with the game's own
  functions), captured at 1280×720 JPEG in headless Chrome, visually
  inspected in several passes; layout bugs found (HUD title overlapping
  stats, truncated challenge text, toast measured with the wrong font) and
  the collapse staging (deck vanishing after snapping — fixed with falling
  debris planks) were fixed and the shots retaken.
- **Entry program:** `MAKEFUN_OUTPUT_DIR=out node main.ts` writes
  `game/`, `screenshots/` and `dossier.json`; run twice, the outputs are
  byte-identical (verified below).
- **Limits:** 4 screenshots, 65–81 KB each (cap 256 KiB), 1280×720
  (long side ≤ 1280, short side ≥ 480); `game/` is 10 files, ~57 KB
  (caps 993 files / 48 MiB); no file under `game/` references anything
  outside `game/` and no network call exists in the game.

## Deliverables

- `main.ts` (Node 22, stdlib only) — copies `game/` + `screenshots/` and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged,
  sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`)
- `game/` — `index.html` + 10 ES modules under `game/src/`
- `screenshots/` — `1-build.jpg` (cover: half-built bridge, wheel + crate,
  toolbar), `2-collapse.jpg` (deck snapping, debris falling, balls in the
  river), `3-vehicle.jpg` (cart mid-flight over the gap),
  `4-result.jpg` (steel truss standing, JEMBATAN LULUS! banner, 50 kg ball
  across)
- `LICENSE` (MIT, from the kit starter)
