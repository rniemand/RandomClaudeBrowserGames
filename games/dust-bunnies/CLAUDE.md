# Dust Bunnies

A 3D incremental for children. The rabbit in the moon has to dust it: drag to run, sweep dust into a bag, empty it for coins, buy bigger tools. Each moon turns out to be something silly underneath.

Built in December 2026 on request: a game like Moon Sweepers (Steam) for the owner's children on their iPads, with touch first. Name, characters, moons, tools and art here are original. Keep it that way.

## Files

- `sim.js`: moons, dust, bunnies, helpers, upgrades, checking saves. No page, drawing or sound. Every number to balance is at the top or in the getters of `Sim`.
- `models.js`: the bunnies, hats, tools, rocket and so on that the game takes from the library. They face +z and stand on y = 0.
- `world.js`: `World` draws a `Sim` and never changes it. `picture()` makes the button pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/moon-bunnies`, `clothes/moon-hats`, `things/moon-things`, `vehicles/moon-cleaners`, with the kit `dust-bunnies`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Rules for a children's game

- Nobody loses, nothing runs out, no timers that punish, no ads, links, names or anything sent anywhere.
- Finishing is never fiddly: at 95% (`DONE`) the rest blows away, and an arrow shows leftover dust from 60%.
- Hats still buried when a moon ends are given anyway.

## How it plays

- **Moons** (`MOONS`): seven, then those of `MORE` for ever. The surface is a small shader per `look`. Later moons have tougher dust that pays more.
- **Dust** sits on the corners of a ball of triangles (`Moon.dust`, about 1 is a normal layer). `sweep()` takes it off near a place.
- **Moving:** a place is a direction of length 1 from the middle. `cam` is "up the screen" for a player and bends along with the ground, so any direction works everywhere, poles included.
- **Hop:** landing stomps dust away in a ring. No sweeping in the air.
- **Bag:** when full, dust stays put until a visit to the rocket or a bin.
- **Shooting star:** the zoomies, faster and wider, and dust is sold at once.
- **Fluffballs** run away at 60% of a bunny's speed.
- **Helpers** sweep and sell by themselves.
- **Two players** share one screen, moon, purse and tools. Each has a camera, half of the screen, a bag and a look. Side by side when wide, one above the other when upright.

## Balance

Simulated children, minutes for the first seven moons: dreamy 52, usual 41, keen 35, two together 26. Real ones will be slower. The first moon takes 4 to 7 minutes. The longest wait for an upgrade is about 3 to 4 minutes, late in the game. All upgrades are bought some moons after the seventh.

Adding a player makes it quicker on purpose.

## Controls

- **Touch:** a finger anywhere on a player's half steers, with the stick appearing under it. A quick tap, a second finger or the Hop button hops.
- **Keys:** arrows or WASD, Space hops. With two players: WASD and Space, and arrows and Enter.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root. Two controllers play the two players.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `dust-bunnies-1` to `-3`, one per game, through `SaveSlot`, every ten seconds, after buying, and when the page is left. `dust-bunnies` holds sound and the number of players.
- The dust is stored as one hexadecimal digit per corner. **Changing `r`, `gap`, or anything random in `Moon` changes the moon, so a half-swept one starts dusty again.** Nothing else is lost.
- Hats and looks are stored by id or position: never rename hats or reorder `FURS`, `HATS`, `MOONS`.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- `node games/dust-bunnies/tools/balance.mjs` from the root (a few seconds): the ball of triangles, moons being the same each time, saves, damaged saves, steering across the poles, and four kinds of player over nine moons.
- `npm run publish:dust-bunnies`, then play at 1024×768, 744×1133, 375×812 and 740×360, with one and two players.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Watch out for

- `pace()` lowers the sharpness on a slow machine. The pixel count is capped too, as each clean pixel runs a costly shader.
- On Windows the console shows a shader warning about `f_under`. It is harmless.

## Status

Complete. Played in the app's built-in browser (Chromium) at the four sizes above, mostly by script and with simulated touches.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a whole game by hand, and the game with a child.
