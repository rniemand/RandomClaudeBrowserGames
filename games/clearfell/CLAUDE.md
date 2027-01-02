# Clearfell

Incremental tree-cutting game made for short visits. Hold on a small globe to swing an axe, hire a crew that hauls logs to sawmills, clear world after world, then let the forest regrow for acorns that buy permanent upgrades.

The starting point was [Deforest a Planet](https://store.steampowered.com/app/5326060/Deforest_a_Planet/). Its reviews complained of slow growth, little to do, samey planets and unrewarding idling, and the design answers those. The name, text and art are original; keep it that way.

## Files

- `sim.js`: rules and balance, no browser features. `Globe` is one world's ground and trees; `Sim` is the game.
- `world.js`: everything 3D (`World`). Reads the state and never changes it.
- `sound.js`: synthesised effects.
- `main.js`: input, panels, saving, time away, main loop.
- `tools/balance.mjs`: simulated players.

These are classic scripts sharing globals. `sim.step(dt)` pushes to `sim.events`, and `handleEvents()` in `main.js` turns them into visuals and sound.

## Features

- **Cutting:** hold to swing. Holding near the globe's edge turns it, so one finger can cut all the way round.
- **Supplies** (`GOODS`): nine upgrades bought with coins and lost on regrowth.
- **Crew:** each woodcutter walks, chops, carries and returns. Their distance to a mill matters, so the player places the sawmills.
- **Worlds** (`WORLDS`): eight, each with one trait that changes how it plays. After the last they repeat, tougher, with a numeral.
- **Toppling, amber trees and gale:** falling trees can knock others down; felling an amber tree by hand gives coins and 12 s of double speed; the gale is an aimed blast charged by felling.
- **Regrowing (prestige):** pays acorns for worlds cleared, plus part of the current one. `GROVE` holds 13 permanent upgrades, including a foreman who buys supplies and places mills, better pay while away and automatic travel.
- **Goals** (`GOALS`): 32, each adding 5% to the price of timber for good.

Turning and zooming: drag the sky, use two fingers, the right mouse button or the arrow keys; scroll or pinch to zoom.

## Rules and balance

- All numbers are at the top of `sim.js`. `refresh()` turns upgrades into effects (`sim.fx`); a new upgrade needs an entry in `GOODS` or `GROVE`, a line in `refresh()`, and its text in `GOODS_TEXT` or `GROVE_TEXT` in `main.js`.
- Tree toughness grows 14× per world and price 3.5×. Acorns per world grow 1.8×.
- Measured pace with `balance.mjs`: a keen player clears world 1 in about 2 minutes, world 4 in about 11 and world 8 in about 1.8 hours. Ten minutes twice a day clears world 1 in about 2 minutes and is on the second lap by day 1.5.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/lumberjacks`, `nature/planet-trees`, with the kit `clearfell`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `clearfell-save`, version `SAVE_VERSION`. Saves every 10 s and when the page is hidden.
- `Sim.load()` checks and limits every value, because saves can be pasted in. Missing upgrades and totals load as 0, so adding one is safe.
- Felled trees are saved by index, and the globe is rebuilt from its seed. **Changing how `Globe` places trees, or a world's `count` or `size`, scrambles the current world in existing saves.**
- An unreadable save is copied to `clearfell-save-damaged`. Before January 2027 it was `clearfell-save-unreadable`, which may still be there.
- Another tab taking over stops this one (`storage` event and the `tab` id).
- Time away is really simulated, in small bites with `sim.quiet` set: 8 hours at half pace, improved by Night shift. The first five minutes count in full, and a clock that went backwards counts as none.
- More has export, import and a confirmed reset.

## Checking changes

- `node games/clearfell/tools/balance.mjs 4` from the repo root, about 15 s. Run it after any change to numbers. The argument is hours of play.
- Top-level `sim` and `world` are reachable by name from the browser console, for example `sim.coins = 1e6`.

## Watch out for

- `sim.quiet` skips events and amber trees, and lets the crew take several swings in one step. Anything new that costs time per step also slows catching up after 8 to 28 hours away.
- Clearing a world can happen in the middle of a chain of falling trees or a crew step, so check `this.cleared` or that `this.globe` is unchanged before going on.
- The panels are written with `update()`, which skips a value it has already written. `write()` in `shared/page.js` only does plain text.

## Status

Complete (`286e553`). Tested in the built-in browser at desktop and phone size, including saving, time away, import and reset.

- Not tested: how the sound comes across, a real phone, other browsers, days of real play.
- Slow spots in simulation: a keen player in one sitting waits up to 25 minutes between purchases around hour 3, and a player who never swings or regrows spends over an hour on world 5.
- A private copy was published as a claude.ai artifact. That page needs a description tag that is not in the source, so add it to the built file again before updating it. Saving on the hosted copy was never tested.
