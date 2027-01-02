# Nightshift

A stealth game. Pocket, a cat burglar who is a cat, robs the Pemberton Museum one floor at a time: in by the window, take the exhibit, out by the window. Guards carry torches, vases are there to be knocked over. A floor takes 10 to 60 seconds.

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `floors.js`: the ten floors as text maps, with guards' rounds, cameras, tips and target times. Its header explains every tile.
- `sim.js`: one night on a floor (`Night`), badges, coats and saves. No drawing or browser features.
- `models.js`: the building of each floor (`FLOORING`). Cat, guards and exhibits come from the library.
- `world.js`: everything 3D, and the signs over heads (`World`). Never changes the night.
- `sound.js`: synthesised effects.
- `main.js`: input, menus, tips, saving, main loop.
- `tools/route.mjs`: finds the quickest clean way through a floor, and walks it in the real game.
- `tools/balance.mjs`: checks floors, senses and saves.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/museum-night`, `things/museum-things`, with the kit `nightshift`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, so top-level names must not clash. A tile is one metre. `x` is right and `y` is down the map (`z` when drawn). Angles are from `atan2(y, x)`, so 90 degrees is down.

## Features

- **Light is what a guard sees, exactly.** The drawn beam and the guards' sight both use `ray()`. Keep it so: fairness rests on it.
- **Notice**: light has to stay on the cat for 0.35 s (close) to 1.15 s (far) before a guard is sure. The meter over their head shows it. Part of the way they stop and stare, then go to look.
- **Guards** (`mode`): `patrol`, `stare`, `heard`, `check`, `chase`, `search`, then back to their rounds. Dots on the floor show the rounds. Some sleep until they hear something.
- **Noise**: a ring shows exactly who hears. Running 4 tiles, squeaky board 3.5, vase 8, bell 8, camera alarm 12. Walking is silent. Walls do not stop sound.
- **Hiding**: under tables, or sitting still on an empty plinth. Neither works against a chasing guard within 2.4 tiles.
- **Cat flaps** let the cat through but no guard and no light. Tables and plinths stop guards, but not light.
- **Badges** per floor: Swift (within `par`), Unseen, Tidy (nothing broken). They may be won on different nights. All three in one night turns the floor's button gold (`ghost`).
- **Coats** (`COATS`) are unlocked by the number of badges.
- Finishing a floor opens the next. Being caught starts the floor again after a moment. The clock starts at the first move, so a player can watch first.

Controls: arrows or WASD, Shift to run, Space to swipe, R to start again, Esc, M. Mouse: hold to walk towards the pointer, right-click to swipe. Touch: drag anywhere to walk, with Run and Swipe buttons that can move to the left (pause menu).

## Balance

`balance.mjs` looks for a clean route (unseen, nothing broken) from five moments of the guards' rounds, then walks it in the real game up to 0.3 s late. "Blind" is how often walking straight there and back works from 20 different moments.

| Floor | Swift | Clean routes | Blind |
|---|---|---|---|
| Gift Shop | 19 s | 8–16 s | 9/20 |
| Hall of Spoons | 21 s | 13–16 s | 0/20 |
| Gallery of Busts | 28 s | 15–23 s | 9/20 |
| Clock Room | 28 s | 16–19 s | 9/20 |
| Map Library | 36 s | 20–35 s | 3/20 |
| Museum Kitchen | 36 s | 18–33 s | 2/20 |
| Under the Whale | 34 s | 17–23 s | 1/20 |
| Costume Store | 36 s | 14–25 s | 1/20 |
| Arms and Armour | 42 s | 24–34 s | 1/20 |
| The Director's Office | 46 s | 23–38 s | 1/20 |

The route finder keeps a margin from the light but reacts perfectly, so its times are not a person's. It never breaks a vase, hides on a plinth or fools a guard, so a floor that it cannot solve may still be possible; the check insists anyway.

**Adding a floor:** draw it in `floors.js`, add its exhibit to `LOOT` and its colours to `FLOORING` in `models.js`, then run the check. It also makes sure that nobody can see a cat waiting at the window. The last coat needs every badge, so raise its `need` by 3.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `nightshift-save`: `{ version, sound, swap, coat, broken, floors }`. `floors` maps a floor's `id` to `{ time, swift, unseen, tidy, ghost }`.
- `loadSave()` and `takeResults()` in `sim.js` check every value. An unreadable save is copied to `nightshift-save-damaged`.
- **Never change a floor's `id`.** Which floors are open is counted from the first one, so a floor put in the middle would lock the ones after it for players who had passed them. Add new floors at the end.
- `broken` only grows. What other tabs stored is read before adding to it.
- Nothing is saved during a night.

## Checking changes

- `node games/nightshift/tools/balance.mjs` from the repo root, under 10 s.
- In the console, `night`, `world` and `save` are reachable by name, `begin(FLOORS[8])` starts any floor, and `tick(1 / 60)` advances by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.**
- `World.begin()` throws away what the last floor made (`own`). Shapes and paints from `shared/scene.js` are shared and must not be in that list.
- The camera shows the whole floor if its tiles stay big enough, or else follows the cat.
- The game pauses when the window loses focus, which also happens during automated checks.
- A hidden browser pane throttles frames, so do not judge speed or feel from one.

## Status

Complete. Tested in the built-in browser at desktop, phone and landscape phone sizes, partly with scripted input and time advanced by hand: a whole floor, a vase, being caught and starting again, pausing, coats, a damaged save, and the published file from a local server. Every floor was solved by the route finder and loaded in the browser.

- **No person has played it.** How hard the later floors are, and how steering feels, is unknown.
- The check insists that a guard can hear every vase, and that the vase trick taught on the second floor works. Both vases there were once out of earshot.
- Not tested: a real phone, slow devices, how it sounds, reduced motion, browsers other than Chromium, the published file opened from disk.
