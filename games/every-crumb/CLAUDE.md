# Every Crumb

Incremental game: run an ant colony from a crumb on the doorstep until the whole world is eaten. It looks like a toy ant farm, with food on top and the nest cut open below. New queens restart the colony as another kind of ant, with permanent gifts.

## Files

- `sim.js`: rules and balance, no drawing or browser features. `Sim` is the game.
- `models.js`: `model(key)`, every food, guard and visitor, and `antModel`, from the library. Models stand on y = 0, are about one unit across and face +x.
- `world.js`: everything 3D (`World`), the camera, and `pick()` for what lies under a pointer. Reads the state and never changes it.
- `sound.js`: synthesised effects.
- `main.js`: input, panels, dialogs, saving, time away, main loop.
- `tools/balance.mjs`: simulated players.

These are classic scripts sharing globals, so top-level names must not clash. `sim.step(dt)` pushes to `sim.events`, and `hear()` in `main.js` turns them into visuals and sound.

## Features

- **Jobs** (`JOBS`): the player splits the ants between foraging, nursing, digging and soldiering. Ants with nothing to do help carry (`SPARE`).
- **Food:** sugar pays for digging, rebuilding and chamber levels. Protein pays for new ants and better bodies (`BODIES`).
- **Nest:** a `COLS` by `ROWS` grid with six kinds of chamber (`CHAMBERS`). Where each one goes matters: `ADJACENT` holds the position bonuses and `Sim.worth()` applies them. Later places open deeper rows (`ROWS_AT`).
- **Scent:** tapping food draws foragers to it and speeds them up. It fades, and only a few foods can be marked at once.
- **Guards:** the best food is locked until soldiers beat its guard. Tapping the guard during a fight helps. Fights can start by themselves when a win is safe (`settings.attack`).
- **Cravings and visitors:** rewards for active play. Neither appears during time away.
- **Places** (`PLACES`): seven, from doorstep to planet. Once the world is eaten, the next one is `WORLD_GROWTH` times bigger.
- **New queen (prestige):** possible once `FLY_AT` places are cleared. She founds one of six `SPECIES`, each with its own rules, and brings wings for 11 permanent `TRAITS`, including Instinct, which buys upgrades automatically.
- **Lasting bonuses:** 34 `GOALS`, and mastery for each place cleared with each species. Both add to all food for good.

Controls: tap food, guards, visitors or chambers; drag to turn; wheel or pinch to zoom; drag while zoomed in, or with the right button, to pan.

## Rules and balance

- All numbers are at the top of `sim.js`, and `refresh()` combines them into `sim.fx`. Descriptions of effects are in `CHAMBER_TEXT`, `LEVEL_TEXT`, `BODY_TEXT` and similar tables in `main.js`; some repeat numbers from `sim.js`, so change both.
- Upgrade effects multiply. Added up over the upgrades, ln(`each`) / ln(`growth`) must stay well below 1, or growth runs away.
- In a fight each side wears down the other by its own strength, so the stronger wins with about √(mine² − theirs²) left.
- Wings are `WINGS.first` × (food eaten ÷ mass of the picnic) ^ `WINGS.growth`, times the Winged brood trait.

Pace from `balance.mjs`; results vary a little between runs:

| Player | First new queen | World eaten |
|---|---|---|
| Active, one sitting | 1.2 h | 3.6 h |
| Looks in every 3 minutes | about 4 h | about 8 h |
| 10 minutes, twice a day | day 4.5 | day 5 |
| 4 minutes, once a day | day 10 | day 11 |

When the game was built, the same active player needed 23.5 hours without ever sending out a queen. Real people will be slower than all of these.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. It keeps a loop of its own, `frame()`, because it makes up for frames that were missed.

Its models are in the library, `shared/assets/`: `actors/ants`, `food/crumbs`, `nature/ant-hill`, with the kit `every-crumb`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `every-crumb-save`, holding `{ game, saved, tab, next, state }`; `state` comes from `Sim.save()`. Saves every 10 s and when the page is hidden.
- `SAVED` lists the plain fields. `load()` restores each one itself and checks it, so a new field must be added to both. New upgrades, traits and totals start at 0 in old saves.
- `load()` rejects any other `SAVE_VERSION`, so raising it without a conversion loses every save.
- Food is saved as the fraction left, in the order `scatter()` makes from the seed. **Changing a place's `foods` or `scatter()` mismatches the current place in existing saves.**
- An unreadable save is copied to `every-crumb-save-damaged`.
- Another tab taking over stops this one (`storage` event and the `tab` id).
- Time away is really simulated by `catchUp()`, at 40% of the usual pace (`AWAY_PACE`), improved by Night foragers, for up to 7 days. The colony moves to the next place by itself. A clock that went backwards counts as none.
- More has export, import (base64 text) and a confirmed reset.

## Checking changes

- `node games/every-crumb/tools/balance.mjs` from the repo root, about 2 s. The argument is the most hours to play, and `VERBOSE=1` lists every place cleared. It exits with an error if a number goes bad.
- Top-level `sim` and `world` are reachable by name from the browser console. To see a place, run `sim.arrive(6); world.show(sim, false)`. The game then saves that, so export first if the save matters.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.** This keeps the published file at 679 KB, against about 815 KB for Crabwise and Clearfell.
- `LOOKS` in `world.js` matches `PLACES` by position. A new food needs a model `crumb-<key>` in the library and an entry in `FOOD_COLORS`; a new guard needs such a model.
- The last place is a sphere cut open at `FRONT`. Use `height()` and `normal()` rather than assuming flat ground.
- Founding party and Inherited nest take effect as soon as they are bought (`learn()`), not with the next queen.
- `World` draws at most `MAX_ANTS` ants however big the colony is, and fewer when frames are slow (`world.quality`).
- The first animation frame can carry a negative time step; `frame()` limits it to zero.
- A hidden browser pane throttles frames, so do not judge speed from one.

## Status

Complete (`cf33e10`), with an ending. Its building session tested it in the built-in browser at desktop and phone size, including saving, time away, import, reset and a second tab. Later places were set up from the console, not played through to. About 2 ms a frame with 3,650 ants on an RTX 5060.

- Not tested: a real phone or touch, slower graphics cards, long smooth play in a visible window, how the sound comes across, a full run by hand, the published file opened from disk.
- Weak spots: the ant farm itself cannot be played from the keyboard, and nest cells are small on phones (the Nest tab tips the view to help).
