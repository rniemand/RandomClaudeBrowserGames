# Switchback

A downhill racer. A goat steers a soapbox cart of fresh bread down a mountain road. There is no engine, so speed comes only from the slope and from not wasting it. A new road opens every Monday, the same for everyone, and a run takes one to two minutes.

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `sim.js`: rules, balance, road maker, the cart (`Run`), simulated drivers (`Driver`, `simulate`) and ghosts. No drawing or browser features.
- `models.js`: the cart, goat, houses and banners that the game takes from the library.
- `world.js`: everything 3D (`World`): the mountain round a road, dust, tyre marks, camera. Never changes the run.
- `sound.js`: synthesised effects.
- `main.js`: input, menus, lessons, saving, main loop.
- `tools/balance.mjs`: checks roads, medals, ghosts and simulated drivers.

These are classic scripts sharing globals, so top-level names must not clash. A second function of the same name silently replaces the first.

Axes: `z` falls as the road goes down, `x` is right, and an angle of 0 faces -z and grows to the right. `s` is metres along the road and `d` metres right of its middle.

## Features

- **Handling** (`CART`): rolling, the cart turns only as sharply as its tyres can follow. With the brake held, the tail swings out and it turns far more sharply, at the cost of speed. Braking in a straight line only slows it.
- **The spring** (`SPRING`) winds while sliding neatly. Letting go of the brake turns it into a kick: small when yellow, large when red.
- **What costs speed**: grass (`VERGE`), walls (`WALL`), wet leaves (`LEAVES`, less grip), sliding too far.
- **Humps** throw a fast cart into the air, where it cannot brake and barely steers.
- **Medals** (`MEDALS`): gold, silver and bronze (oven-hot, hot and warm bread), as multiples of the baker's time. The baker is the best of four simulated drivers (`BAKERS`), run when a road is made.
- **Rivals**: the ghost of your best run, the baker, or nobody. The baker stands in until you have a ghost.
- **Roads**: this week's, every earlier week back to `FIRST_WEEK` (the list shows a year of them), and five that are always there (`OLD_ROADS`). Someone new starts on Proving Road, where `lesson()` explains things as they come up.
- **Paint** (`PAINTS`): seven colour schemes, earned with medals.
- Four times of day (`LOOKS`), for looks only.

Controls: arrows or A and D to steer; Space, Shift, S or down to brake; R to start again, Esc or P to pause, M for sound. On touch, drag to steer, and hold the brake button or put a second finger anywhere to brake. The button can move to the left.

## How roads are made

1. `plan()` picks the kind, light and name by counting weeks, and seeds the dice from the week's date.
2. `sketchRoad()` lays out pieces in whole numbers: hairpins, sweeps, esses and dashes (with a hump), as often as `KINDS` says.
3. `layRoad()` turns them into samples 2 m apart and smooths them. The road always faces within 82 degrees of straight down, so it cannot cross itself. One that comes within `CLEAR` metres of itself is laid out again.

**Every browser must make the same road and medals, so `sim.js` uses only `+ - * /` and `Math.sqrt`, with its own `sine()`.** `Math.sin`, `Math.pow`, `Math.hypot` and `Math.random` are not allowed there, and `balance.mjs` checks this.

**Changing the road maker changes every road, past ones and this week's included. Changing `CART`, `SPRING`, `VERGE` or `WALL` leaves the roads alone but changes the medal times.** Either way `road.mark` changes, so stored times and ghosts on those roads stop counting, though medals stay. `BAKERS`, `MEDALS` and `LEAVES.grip` also affect medal times but are not in the mark. Do it only on purpose.

## Balance

From `balance.mjs 60`. Times are the middle one of 64 roads, against the baker's.

| Driver | Time | Medals |
|---|---|---|
| Never slides, otherwise expert | 1.06 | Mostly silver |
| Steady, on keys, reacting late | 1.11 | Silver or bronze |
| Never brakes, bounces off walls | 1.20 | Mostly bronze |
| Learner on keys | 1.41 | None |
| Slides everywhere | 1.70 | None |
| Brakes everywhere | 1.76 | None |
| Weaves down straights for kicks | 1.79 | None |

The baker takes about 80 to 95 seconds on a weekly road. Two things were tuned on purpose. Full lock with the brake held settles into a steady slide (`CART.widest`), because keys have no half lock and it used to swing wide and stall. A neat slide feels only half its tyre drag (`CART.scrub`), or sliding was never worth it.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `buildings/hill-village`, `scenery/road-signs`, `vehicles/soapbox`, with the kit `switchback`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `switchback-save`: `{ version, sound, swap, paint, rival, roads }`. `roads` maps an id to `{ mark, time, splits, medal, runs, ghost }`.
- Ghosts are stored as positions, ten a second, not as inputs, so a change to the handling cannot send one off the road. `unpackTrail()` refuses a damaged one. The baker's take up to 14 KB, and only the newest 12 weekly roads keep theirs. The times are always kept.
- An unreadable save is copied to `switchback-save-damaged`.
- `store()` first merges results from other tabs. The faster time wins.
- Nothing is saved during a run.

## Checking changes

- `node games/switchback/tools/balance.mjs` from the repo root, about 5 s. The argument is how many weekly roads (60 by default).
- In the console, `run`, `road`, `world` and `save` are reachable by name, `choose('2026-12-28')` opens a road, `setOff()` starts and `tick(1 / 60)` advances by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.**
- The rules run in fixed steps of 1/120 s and are drawn part of the way between two steps. Never pass a frame's time to `Run`.
- The ground is a coarse grid, kept level with the road for `FLAT` metres so that it does not poke through. Roads closer together than `CLEAR` would break that.
- The game pauses when the window loses focus, which also happens during automated checks.
- A hidden browser pane throttles frames, so do not judge speed or feel from one.

## Status

Complete. Tested in the built-in browser at desktop, phone and landscape phone sizes: whole runs by keys and by two-finger touch (scripted events, time advanced by hand), lessons, medals, ghosts, splits, paint, pausing, reloading, damaged and out-of-date saves, and the published file from a local server.

- **How the drifting feels has not been judged by a person**, on keys or touch. Simulated drivers show only that sliding is the fastest way down.
- Not tested: a real phone, two real fingers at once, frame rate on slow devices, how it sounds, reduced motion, browsers other than Chromium, copying the result, Monday arriving with the page open, the published file opened from disk.
