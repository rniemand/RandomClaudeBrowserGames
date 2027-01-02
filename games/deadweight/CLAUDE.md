# Deadweight

A stacking game. The island of Nether Sallow is sinking, slowly and politely, and everybody's belongings must go to Upper Sallow by sea. A crane (the bird) drives a crane, swinging odd cargo onto a rocking ship. Stack it high, cast off, and keep her upright through a storm. Only what is still aboard counts. A voyage takes two to four minutes.

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `physics.js`: rigid bodies in a flat plane (`Body`, `Space`). Knows nothing about ships or cargo.
- `sim.js`: rules, cargo, ships, storms, one voyage (`Voyage`), records and saves, simulated players (`Player`, `simulate`). No drawing or browser features.
- `models.js`: cargo as the rules shape it. Ships, crane and cargo come from the library.
- `world.js`: everything 3D (`World`). Never changes the voyage.
- `sound.js`: synthesised effects and wind.
- `main.js`: input, menus, lessons, saving, main loop.
- `tools/balance.mjs`: checks the physics, plays simulated voyages, tests saves.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/harbour-birds`, `buildings/drowned-harbour`, `things/ship-cargo`, `vehicles/cargo-ships`, with the kit `deadweight`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, so top-level names must not clash. The world is flat: `x` is right, `y` is up, water is at 0, and angles grow anticlockwise. Drawing adds depth.

## Features

- **Crane** (`CRANE`): the load swings when the trolley speeds up or stops. An outline shows where it would land if let go. The hook keeps itself clear of whatever is below.
- **Turn** by quarter turns, or **swap** what hangs with what comes next.
- **Tide** (`TIDE`): 170 s from the first drop, then she sails, ready or not. There are 18 pieces (`PIECES`).
- **Ship**: she leans towards the heavy side. High cargo uses up her stiffness (`steadiness`), shown as steady, tender or crank. Past 38 degrees she is lost.
- **Storm** (`STORM`): eight waves, each announced. Holding left or right shifts ballast; lean into the wave.
- **Score**: worth of what is aboard, times 1 + height / 5. Three load lines per ship (winter, summer, tropical).
- **Delivered**: scores add up and unlock 17 kinds of cargo (`CARGO`) and 5 ships (`SHIPS`). A capsized cargo scores nothing, but a tenth counts here.
- **Today's voyage**: ship, order of cargo and storm come from the date, with everything unlocked. Best score per day is kept.
- `lesson()` in `main.js` explains things on the first voyage.

Controls: mouse to aim, click to drop, right-click to turn. On touch, drag to move, tap to drop. Keys: arrows or A and D, Space, up to turn, S to swap, C twice to cast off, Esc, M. In the storm, hold a side of the screen, a button or a key.

## Physics

Written for this game, because it was steadier than planck.js (Box2D) and 8 KB instead of 290 KB. On the same 20-box stacks planck fell over, even at almost three times the cost per step. It is flat because that is easier to aim and nothing can fall out of sight.

- `TICK` is 1/60 s with 20 substeps. Three things keep a tall stack still: many substeps, turning the solving order round each time, and solving both corners of a flat contact together. **Lowering `SUBSTEPS` or changing `HERTZ` makes tall stacks fall.**
- Never pass a frame's time to `Voyage`. The page draws part of the way between two steps.
- Cargo shapes are convex parts with their corners in anticlockwise order; the script checks this. `models.js` and the library's `things/ship-cargo` must draw the same outline.
- `Math.sin` may differ slightly between browsers, so the same drops may not give exactly the same pile. A day's cargo and storm are the same everywhere.

Results from `balance.mjs`. A stack's limit is the tilt at which it would topple on paper.

| Stack | Creep in 60 s | Overlap |
|---|---|---|
| 20 boxes, level | 0.00 mm | 0.3 mm |
| 20 boxes, tilted to 70% of the limit | 14 mm | 0.6 mm |
| 20 boxes, rocking to 70% | 0.9 mm | 0.6 mm |
| 20 of mixed weight, rocking to 70% | 2.6 mm | 1.9 mm |
| 10 boxes, rocking to 85% | 0.01 mm | 0.3 mm |

Boxes are 1 m high. A step of 20 boxes takes 0.1 ms alone, and 0.3 ms with every core busy. A 20-box stack can fall short of its limit; real voyages stack under ten.

## Balance

Mean score over all ships, from 8 voyages each, with everything unlocked:

| Player | Score |
|---|---|
| Expert | 1,653 |
| Steady, sails at 14 pieces | 1,527 |
| Learner, sails at 11 | 1,369 |
| Expert who ignores the helm | 920 |
| Careless, drops anywhere | 783 |
| Expert who sails at 6 pieces | 486 |

A learner with only the first cargo scores about 600 and always comes home, so the first voyages are gentle on purpose. The ships were first far too stiff: nothing capsized, and loading everything was always right.

**Changing `CARGO`, `PIECES`, `STORM`, `SHIPS`, `makeManifest()` or `makeStorm()` changes every daily voyage, today's included**, while old scores stay. Add new cargo knowing this.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `deadweight-save`: `{ version, sound, ship, delivered, voyages, best, days }`. `best` maps a ship, and `days` a date, to `{ score, height }`.
- `loadSave()` and `takeResults()` in `sim.js` check every value. An unreadable save is copied to `deadweight-save-damaged`.
- `delivered` only grows. `finished()` reads what other tabs stored before adding to it, or one tab would undo the other.
- Nothing is saved during a voyage.

## Checking changes

- `node games/deadweight/tools/balance.mjs` from the repo root, about 20 s. The argument is voyages per ship and player (8 by default; 4 is quicker but noisier).
- In the console, `voyage`, `world` and `save` are reachable by name, `begin({ ship: 'agatha', seed: 5, delivered: Infinity })` starts any voyage, and `tick(1 / 60)` advances by hand. `new Player(voyage, PLAYERS.expert).act()` before each `advance()` plays it.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.** The published file is about 660 KB, nearly all of it three.js.
- Warnings of two waves can overlap. `coming()` gives the earlier one until it has passed.
- The sky is the page's background behind a clear canvas; `#gale` darkens it.
- A dialog's heading takes the focus, or a long dialog would open scrolled to its button.
- The game pauses when the window loses focus, which also happens during automated checks.
- A hidden browser pane throttles frames, so do not judge speed or feel from one.

## Status

Complete. Tested in the built-in browser at desktop, phone and landscape phone sizes: whole voyages by mouse, keys and touch (partly scripted, time advanced by hand), swapping, turning, capsizing, the tide running out, today's voyage, unlocking, pausing, reloading, damaged and blocked saves, and the published file from a local server.

- **How the crane and the storm feel has not been judged by a person.** Simulated players show only that care pays.
- Not tested: a real phone, frame rate on slow devices, how it sounds, reduced motion, browsers other than Chromium, midnight passing with the page open, the published file opened from disk.
