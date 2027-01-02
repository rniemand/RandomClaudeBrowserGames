# Crabwise

Endless shooter and runner. A crew walks along a sea causeway, firing by itself, while crabs come the other way. Steer to choose gates, dodge hazards and stop crabs reaching the town behind. Runs last a few minutes; pearls buy permanent upgrades between them.

The request was for a game similar to a StarCraft-themed browser shooter. The theme, names and art here are original; keep it that way.

## Files

- `sim.js`: rules and balance, no drawing or sound. One `Run` object is one run.
- `world.js`: everything 3D (`World`). Reads a `Run` and never changes it. Crowds are instanced meshes, and legs swing through a shader patch driven by the `aStep` attribute.
- `sound.js`: synthesised effects and music (an original shanty).
- `main.js`: input, menus, saving, main loop.
- `tools/balance.mjs`: bots that play many runs.

These are classic scripts sharing globals. `run.step(dt)` pushes to `run.events`, and `handleEvents()` in `main.js` turns them into visuals and sound.

Axes: `x` runs across the causeway, `z` along it. The crew stands at `z = 0`, crabs come from negative `z`, and positive `z` is the town.

## Features

- **Crew** (`CREW`): Deckhand, Harpooner (pierces), Stoker (tough, short range), Gunner (area shells). At most 60; recruits beyond that add 2% damage each.
- **Gates:** two offers side by side. Shooting one raises its number. They give crew, damage, fire rate, double fire or town repairs, and some take crew away.
- **Wrecks:** break them for pearls, crew, double fire or horn charge. Walking into one costs a few hands and its loot.
- **Foes** (`FOES`): crab, ghost, hermit (half damage from Deckhands), urchin (bursts), lobster (stops and spits). Each joins at its `from` wave.
- **Bosses** (`BOSSES`): one every five waves, three in rotation, each a list of moves.
- **Levels** (`UPGRADES`): choose one of three. The run waits while `run.choices` is set.
- **Foghorn:** charged by kills. Stuns, pushes back and damages everything near.
- **Town:** a health bar that drops when crabs get past. The run ends when the crew or the town is gone.
- **Harbour** (`HARBOUR`): five permanent upgrades bought with pearls.
- The time of day turns as waves pass. A demo crew walks behind the title.

Controls: A and D, arrows or drag to steer; Space for the horn; 1–3 to pick an upgrade; Esc or P to pause.

## Rules and balance

All numbers and growth formulas (`foeHp`, `waveBudget`, `levelCost`, `bossHp`, `harbourCost`) are at the top of `sim.js`. Waves last 24 s.

Median wave reached, from `balance.mjs 10`:

| Bot | New harbour | Full harbour |
|---|---|---|
| idle | 5 (1.9 min) | 9 (3.3 min) |
| casual | 10 (4.2 min) | 20 (7.9 min) |
| keen | 20 (8.5 min) | 30 (11.5 min) |

Two things were tuned on purpose. Crew growth is held back by gate charging, because runaway crews made every run end on a boss. A wreck hits at most 3 people plus 12% of the crew, because one used to wipe out everybody.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/harbour-crew`, `actors/shore-creatures`, `scenery/causeway`, with the kit `crabwise`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `crabwise`: pearls, best distance, best wave, harbour levels and sound. Nothing is saved during a run, and there is no export, import or reset. Old saves are laid over the defaults, so new fields are safe, but values are not checked.

## Checking changes

- `node games/crabwise/tools/balance.mjs 10` from the repo root, about 10 s. The argument is runs per bot. Results are noisy, so use 20 or more before trusting a small difference.
- In the console, top-level `run`, `save` and `world` are reachable by name, and `tick(dt)` advances the game by hand.

## Watch out for

- Steps must stay at 1/60 s or less, or fast shots skip past crabs. `tick()` splits longer frames.
- Upgrade cards ignore the first 350 ms, so a drag or tap in progress does not choose one.
- The game pauses when the window loses focus, which also happens during automated checks.

## Status

Complete (`8164cdf`). Tested in the built-in browser at desktop and phone size. About 2 ms a frame with 391 foes and 60 crew.

Not tested: how the sound and music come across, a full run by hand, a real phone.
