# Angle of Repose

Incremental game built on a sandpile. Drop grains on a square table; a tile that holds too many slips and throws sand at its neighbours. Each slip in a slide pays more than the last, so one long slide beats many short ones. A tide resets the table for pearls.

Imported from an earlier test build (`7d6ec62`), reformatted but with the logic unchanged.

## Files

- `game.js`: all rules and balance, no DOM. Exposes `G`; also works with `require()` in Node.
- `main.js`: scene, shop, input, sound, saving, main loop.
- `README.txt`: notes for playtesters, including what still needs testing.

`G.tick(s, dt)` advances the state and pushes events onto `s.ev`. `react()` in `main.js` turns them into visuals and sound.

## Features

- **Levers** (`LEVERS`): value, automatic Trickle, hand size, momentum. The table also grows from 5×5 to 15×15 (`TABLE_COST`).
- **Monuments** (`MONUMENTS`): pillar, bell, spring, well, dam. Bought, then placed and moved for free.
- **Practices** (`UPGRADES`): eight one-off upgrades.
- **Omens:** timed requests for a particular slide (`big`, `band`, `reach`, `spare`, `spill`). Meeting one adds favour, up to 20; missing one loses it all, or 2 with Steady favour. They start once the table is wider than 5 or after a tide.
- **Brink:** tiles one grain short of slipping are red, and crumble by themselves if left too long. Pointing at one previews the slide, as far as Foresight allows.
- **Tide (prestige):** opens at `TIDE_AT` (3e9 glass in a run). Pays pearls for `PERKS`.
- **Shores** (`SHORES`): four tables with different falling patterns and pearl multipliers. A tide of `KEEP_AT` (15) pearls on a shore earns its permanent keepsake.
- **Ending:** the 600-pearl perk "Let it all go" (`sea`). Play can continue with all glass ×10.

Controls: click a tile, or arrows with Enter or Space; 1–5 choose a monument; Esc returns to the hand.

## Rules worth knowing

- `step()` is one simultaneous wave, shared by the live slide and the preview. Change it once and both follow.
- A slide only ends if sand can always reach an edge or a well. `drains()` checks this whenever a monument is placed and when a save loads. **Any new monument or shore must keep it true**, or a slide never ends.
- Trickle slides pay half. Trickle, springs and crumbling all wait while a slide runs.
- `value(s)` multiplies every bonus to glass, so put a new one there.

## Controls

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `numbers.js`, `full-screen.js` and `pad.js`.

Its models are in the library, `shared/assets/`: `things/sand-table`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root. It cannot answer the browser's own `confirm()`, which erasing and importing use.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `angle-of-repose`, plus `angle-of-repose-mute`. Saves every 10 s and when the page is hidden.
- `G.load()` lays the save over a fresh state, so new fields get defaults, then checks every value. A new saved field with an unusual type may need a rule there.
- An unreadable save is copied to `angle-of-repose-damaged`.
- Help has export and import (JSON file) and erase.
- Time away pays half of the recent automatic rate for 8 hours, or all of it for 24 with Night watch.

## Checking changes

- There are no tests or balance tool here. The header of `game.js` mentions a `test.js` that was not part of the import. `game.js` loads in Node, so a simulated player is easy to add.
- Console: `repose.s` reads or replaces the live state.

## Status

Complete, with an ending. `README.txt` lists what was still open when it was imported: how the sound comes across, how clear the first ten minutes are, how long the first tide takes, and speed on the largest tables.
