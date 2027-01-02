# Aloft

Incremental city builder on a hex island chained above the clouds. Buildings earn gold and insight, but everything weighs something. Get lift above weight, launch the city for stars, and start again on new ground. It ends with the last charter.

Imported from an earlier build (`1541c4c`), reformatted but with the logic unchanged.

## Files

- `sim.js`: all rules and balance, no DOM. Exposes `Sim`; also works with `require()` in Node.
- `world.js`: everything three.js (`World`). Reads the state and never changes it. Uses OrbitControls, bloom and `mergeGeometries`.
- `ui.js`: panels, input, sound, saving, main loop.

The state is one plain object `S`, saved as it is. `Sim.compute(S)` works out every rate from scratch, and `Sim.bonuses(S, tile)` returns the labelled bonuses that both the rules and the interface use, so a new bonus belongs there.

## Features

- **Buildings** (`B`): nine types. Neighbours, terrain (`TERRAIN`) and level milestones (10, 25, 50, then every 25) drive output. Workplaces slow down when people are short. A skydock only fits on a pond.
- **Research** (`RESEARCH`): 16 topics bought with insight, then a repeatable one (`S.open`, +10% gold each).
- **Bell:** strike on the beat (`BEAT` 1.1 s, `BEAT_WINDOW` ±0.17 s) to build a combo that raises gold and insight.
- **Whales:** hail one for gold, insight, ×5 income or an updraft.
- **Squalls:** announced 20 s ahead along a hex lane. They break buildings for 60 s (click to repair) but charge sails to ×2.
- **Launch (prestige):** needs lift ≥ weight and a minimum weight that grows 1.35× per launch. Heavier cities pay more stars (`dust` in the code).
- **Perks** (`PERKS`): nine, bought with stars. The foreman buys the cheapest upgrade automatically.
- **Charters** (`CHARTERS`): six optional challenge runs, each with a permanent reward. Completing all six opens the last charter, which is the ending.
- **Past cities:** the last 12 launched cities drift in the sky.
- **Goals:** 12 guided goals for the first city (`GOALS` in `ui.js`).

Controls: click to build or select, drag to turn, wheel to zoom, Space for the bell, W for the whale, U to upgrade, 1–9 for buildings, 0 for land, arrows and Enter for tiles, Esc or right-click to cancel.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `numbers.js`, `full-screen.js` and `pad.js`.

Its models are in the library, `shared/assets/`: `buildings/sky-island`, `vehicles/sky-craft`, with the kit `aloft`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `ui.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `aloft1`, plus `aloft-muted`. Saves every 10 s and when the page is hidden.
- `load()` checks only `v === 1` and `tiles`; it does not fill in missing fields. **A new field in `S` needs a default for old saves.**
- An unreadable save is copied to `aloft1-damaged`. Before January 2027 it was `aloft1-broken`, which may still be there.
- Time away pays half income for up to 8 hours, in one lump (`Sim.offline`). A tab hidden for under 15 minutes is stepped in full, without whales or squalls.
- There is no export or import.

## Checking changes

- There are no tests or balance tool here. The header of `sim.js` mentions a `test.js` that was not part of the import. `sim.js` loads in Node, so a simulated player is easy to add.
- Console: `Aloft.state` is the live state, and `Aloft.refresh()` redraws the panels.

## Watch out for

- Buttons are only rewritten when their HTML changes (`put`), so that a click never lands on a replaced button. Keep using it.
- `World` lowers its own quality when frames are slow (`pace`), so check that before blaming a change for blurry output.
- The camera is offset to centre the island beside the side panel (`resize` in `world.js`). At 800 px and below the layout changes.

## Status

Complete, with an ending. Pace has not been measured in this repo.
