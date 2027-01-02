# Syzygy

Rhythm-flavoured incremental game. Worlds orbit a star and pay light each time they cross a line. Worlds that cross on the same beat multiply each other, so the game is about tuning periods, striking the star on the beat and managing its heat. A supernova ends the star for ash and permanent relics.

Imported from an earlier build (`8ed9359`), reformatted but with the logic unchanged.

## Files

- `sim.js`: all rules and balance, no DOM or three.js. Exposes `Sim`; also works with `require()` in Node.
- `main.js`: scene, beat strip (the `score` canvas), panels, input, sound, saving, main loop.

The game advances in whole beats. `Sim.step(s)` plays one and returns what happened, and `onBeat` in `main.js` shows it. `Sim.strike(s, frac)` takes how far through the current beat the player struck.

## Features

- **Worlds** (`TYPES`): 17 kinds, each with one rule about when it pays more. Opening an orbit offers three to choose from. Six orbits, up to eight with relics.
- **Periods:** 2 to 16 beats, and no two worlds may share one. A retuned world goes dark until it next crosses.
- **Line-ups:** every pair adds +100% (`lineMult`), more with upgrades.
- **Strikes:** within ±0.14 s of a crossing, the star pays that beat again.
- **Heat:** strikes and holds add heat, and heat multiplies pay. At the red mark the star flares out and pays nothing for 12 beats.
- **Holding:** pushes one world back a beat for 4 heat.
- **Comets** (`COMETS`): catch one for income, ×4 pay or free strikes.
- **Workshop** (`UPGRADES`): four upgrades, lost with the star.
- **Supernova (prestige):** arm it, then strike. Each needs ten times more light than the last (`novaAt`, from 1e8). Every pair lined up on that beat adds 10% ash. All ash ever earned also raises pay by 5% each.
- **Relics** (`RELICS`): 14 permanent ones, including an apprentice that buys levels and an automaton that strikes.
- **Stars** (`STARS`): five kinds with their own law and ash multiplier, opened by number of supernovas. Each has its own colours and musical scale (`LOOK` in `main.js`).
- **Win:** the Great Syzygy, striking all eight worlds on one beat at 90 heat or more. Play continues afterwards.

Controls: click the star or Space to strike, click a world or 1–8 to hold it, C for a comet, D for the downbeat relic.

## Controls

From `shared/` it uses `save.js`, `sound.js`, `page.js`, `numbers.js`, `full-screen.js` and `pad.js`.

Its models are in the library, `shared/assets/`: `nature/poster-worlds`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `syzygy`. Saves every 10 s and when the page is hidden. The mute setting is part of the save.
- `Sim.load()` lays the save over a new game, so new top-level fields get defaults, and rejects bad numbers and unknown types. Renaming a world type or star breaks saves that use it.
- An unreadable save is copied to `syzygy-damaged`. Before January 2027 it was `syzygy.bad`, which may still be there.
- Time away pays half the idle rate for up to 8 hours, or all of it with the Long dream relic. `idleRate()` finds that rate by playing 240 beats on a copy of the state.
- There is no export or import.

## Checking changes

- There are no tests, balance tool or console hook here. `sim.js` loads in Node with `loadRules()` from `shared/tools/rules.mjs`, after `shared/page.js` and `shared/numbers.js`, and most functions that use chance accept an `rng`, so a simulated player is easy to add.

## Watch out for

- The strike window is written twice: `WINDOW` in `sim.js` and `0.14` in `drawScore` in `main.js`.
- Buttons go through the `act` table by `data-act`. Dialogs are used instead of `confirm()`, which is blocked in sandboxed frames.
- The page loads the Jost font from Google Fonts, and so does the published file. Without a connection it falls back to another font.
- A star never holds two worlds of the same type (`deal`), and rules such as `echo` rely on that.

## Status

Complete, with a win. Pace has not been measured in this repo.
