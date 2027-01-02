# As Advertised

A 3D crowd shooter: the game that viral adverts show, for real. A squad shoots by itself at a horde of skeletons in the middle of the street. Signs come down a lane on each side: walk into +1 and +99, shoot barriers open, stay away from ÷3. A boss walks behind the horde.

Built in December 2026 on request, from screenshots of an advert. The idea is a common genre. The title, code, models, texts and sounds here are original: keep it that way, with no names or artwork from a real advert. The captions make fun of adverts in general.

## Files

- `sim.js`: rules, levels, shop, and `Pilot`, which plays by itself (behind the title, and in the check). No page, drawing or sound. Every number to balance is in it.
- `models.js`: the soldiers, skeletons, signs and the boss that the game takes from the library.
- `world.js`: `World` draws a `Run` and never changes it. `THEMES` holds five streets, four levels each.
- `sound.js`: the sounds. `main.js`: input, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check, and the tuning.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/advert-crowd`, `scenery/advert-gate`, `scenery/dungeon-wall`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `run.step()` pushes to `run.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **The trade-off is the game:** bullets fly straight ahead, so while the squad collects signs at the side, nobody shoots the horde.
- **Horde:** up to about 3,300 skeletons, all of them real. They walk in rows between the rails, and run at the squad after `MOUTH`. One that touches the squad takes `bite` soldiers along. The whole horde hurries when its front is far away.
- **Signs:** `add`, `less`, `times`, `over`, `gun` and `grow`. `grow` signs have a target, stop bullets and count up when shot. No sign takes the last soldier.
- **Barriers:** the signs behind one stand still until its number is shot away.
- **Guns** (`GUNS`) last for one level.
- **Bullets:** many soldiers share at most 75 bullets a second, each worth more. One bullet can pass through several skeletons, up to `many`.
- **Boss:** cannot be hurt until it leaves the rails. Drops skulls on red circles, two at once from level 6. Killing it wins the level, even with skeletons left.
- **Levels:** 20 made by hand, then endless ones put together from their lanes (`levelAt`), the same for everybody.
- **Shop** (`UPS`): five upgrades that last for ever. Losing also pays, by how far it went.

## Balance

`TOUGH` multiplies the health of the horde and the boss, one number per level. It builds up along the horde, so the first skeletons are always weak. **After changing a level, a gun, the shop or the coins, run `tune` and put the line it prints into `sim.js`.** It aims at levels both kinds of simulated player win about three times in four, and at easy first levels.

Simulated players win most levels in one or two tries, and a level takes 20 to 75 seconds. Squads either grow a lot or die early: that is how these games work.

## Controls

Drag anywhere, or A and D, or the arrows. Esc or P pauses.

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `as-advertised`: coins, highest level, upgrades, biggest squad left per level, and sound. Saved after each level and each purchase. Nothing is saved during a level. `adopt()` checks every value. Another tab takes over what was stored. Upgrades are stored by id: never rename one.

When testing in a browser, remove only this game's key. All games at the same address share localStorage.

## Drawing the horde

Crowds are instanced meshes whose matrices `place()` writes by hand. Skeletons further off than z = -38 use a simpler shape. There are no shadows, only a dark disc in each shape. Measured: about 100,000 to 270,000 triangles, 100 to 180 draw calls, and under a millisecond of script a frame.

## Checks

- `node games/as-advertised/tools/balance.mjs` from the root (about 15 s): levels, doing nothing loses, and ten simulated players over 26 levels. With `tune` (about 45 s) it works out `TOUGH`.
- `npm run publish:as-advertised`, then play at 375×812, 744×1133 and 740×360.
- In the console `run`, `save`, `world` and `tick(dt)` are reachable by name. `begin(8)` starts level 8.

## Status

Complete. Played in the app's built-in browser (Chromium) at the three sizes above, mostly by script.

Not tested: a real phone or iPad (touch feel, frame rate, sound), Safari, and how hard the levels are for real people.
