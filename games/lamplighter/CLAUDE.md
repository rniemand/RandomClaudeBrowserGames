# Lamplighter

A daily light puzzle. One ray of sunset enters a small walled town, and the player stands mirrors and prisms so that it passes every lantern. There is one new town a day, the same for everyone, and an endless road of others.

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `sim.js`: rules, puzzle maker and solver, no drawing or browser features. `shine()` follows the light, `solve()` finds every answer, `makeTown(id)` makes a puzzle, `Game` is one being played.
- `models.js`: the houses, lanterns, mirrors, prisms and cats that the game takes from the library.
- `world.js`: everything 3D (`World`): the town, the light spreading, dusk and night, the camera, and which square is under a pointer. Never changes the game.
- `sound.js`: synthesised effects.
- `main.js`: input, the tray, title, almanac, sharing, saving, main loop.
- `tools/balance.mjs`: checks the solver and measures difficulty.

These are classic scripts sharing globals, so top-level names must not clash.

## Features

- **Pieces**: a mirror turns light a quarter turn and works on both sides. A prism sends it both left and right.
- **Ground** (`GROUND`): open squares, houses (stop light), canal (light crosses, nothing can stand there), lanterns (light passes through), cats (light must not touch them), and bolted mirrors, stored as `/` and `\`.
- **Daily towns**: an id is a date, taken from the player's own clock. Difficulty follows the weekday (`WEEK`), Monday easiest and Sunday hardest.
- **The road**: ids are `road-1`, `road-2` and so on. `ROAD` brings in one new thing at a time, then `ROAD_AFTER` repeats.
- **Almanac**: a calendar back to `FIRST_DAY`. Past days can be played, but only a town begun on its own day counts for the streak.
- **Hints** stand one right piece for good. **Copy result** shares progress without giving the answer away.
- Lessons (`LESSONS`) explain each thing the first time a town has it, one after each move.

Controls: tap to stand, turn, then pick up; drag to move, or off the town to put away. Keys: arrows, Enter, X, 1 and 2 (piece), Z, H, M.

## How puzzles are made

1. `sketch()` lays out a town around a random answer, with lanterns along its light.
2. `solve()` tries every layout. Only squares the light reaches can matter, so each is settled when the light first enters it.
3. Cats, then more houses, go where unwanted answers pass and the intended one does not.
4. A puzzle is kept if every answer needs every piece, it has no more than `most` answers, and its rating is within `hard`.

The rating is `log2(pieces tried / answers)`. Only whole-number chance is used, so every browser makes the same puzzle; do not use `Math.random` or trigonometry there.

**Any change to `SPECS`, `WEEK`, `ROAD`, `dice()`, `sketch()`, `solve()` or `making()` changes every puzzle, past ones and today's included.** Unfinished towns are then dropped, though results stay. Do it only on purpose.

Results from `balance.mjs 25`. "Fiddler" is a simulated player changing things at random; the number is how many changes it needed, stopping at 20,000.

| Level | Used for | Rating (middle) | Fiddler |
|---|---|---|---|
| First light | Road | 3.0 | 7 |
| Simple | Road | 4.9 | 56 |
| Gentle | Monday | 5.5 | 315 |
| Easy | Tuesday | 6.4 | 756 |
| Fair | Wednesday | 7.4 | 816 |
| Tricky | Thursday | 7.4 | 5,489 |
| Knotty | Friday | 9.1 | 7,215 |
| Hard | Saturday | 10.8 | 20,000 or more |
| Fiendish | Sunday | 12.2 | 20,000 or more |

The slowest puzzle took under half a second to make. The page makes it in slices to stay responsive.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/rooftop-cats`, `buildings/night-town`, `things/night-town`, with the kit `lamplighter`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `lamplighter-save`: `{ version, sound, helped, met, road, days, open }`. `days` maps a date to `{ secs, moves, hints, late }`. `road` is the next town. `open` maps an id to `Game.s`; about 12 are kept.
- `Game.s.mark` identifies the layout. `Game.load()` returns null if it does not match or the pieces are impossible, and the town starts afresh.
- An unreadable save is copied to `lamplighter-save-damaged`.
- `store()` first merges results from other tabs.

## Checking changes

- `node games/lamplighter/tools/balance.mjs 25` from the repo root, about 25 s. The argument is puzzles per level (40 by default). `SHOW=1` draws one of each, `SPREAD=1` ignores the wanted ratings. It compares the solver with brute force, checks every puzzle's answers, and plays 45 real puzzles through taps, saves and hints.
- In the browser console, `game`, `world` and `save` are reachable by name, `open('2026-12-06', 'play')` opens any town, and `tick(1 / 30)` advances by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.** The published file is about 610 KB.
- While playing, the message above the tray has a fixed height. If the tray changes height the town moves, and a quick second tap lands on the wrong square. Keep messages to about 85 characters.
- The rules settle at once, but the light is shown travelling. `finish()` waits for `world.settled`.
- `World` has a fixed set of six lamps, so a town can have at most six lit lanterns that cast light.
- The shadow map is redrawn only when `needsUpdate` is set.
- A hidden browser pane throttles frames, so do not judge speed or the clock from one.

## Status

Complete. Tested in the built-in browser at desktop, phone and landscape phone sizes: tapping, dragging, waking a cat, solving, hints, keys, streaks, the almanac, reloading, a damaged save, and the published file from a local server.

- Not tested: a real phone, how hard the puzzles feel to people, how it sounds, the reduced-motion setting, copying the result to the clipboard, midnight passing with the page open, the published file opened from disk.
