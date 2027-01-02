# On a Roll

A 3D incremental for children. The Moon has ordered a carpet, and the only one big enough is the ground. Drag to roll it up, fill the rocket, fly to the Moon, drag to roll it out and get paid. It starts with a back garden and ends with the whole planet.

Built in December 2026 on request, for the owner's children, on an iPad and in a browser. The owner asked for something like Peel the Earth, a game on Steam. Only the kind of play is alike: title, art, names, text and numbers are our own. Keep it that way.

## Files

- `sim.js`: rolling up, laying out, money, upgrades, moles, the sunbeam, finds, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`.
- `looks.js`: the pictures of the ground, one painter for each place, and the pictures of what is under it and of the Moon. `LOOKS` holds colours, grass and light for each place, `FACES` and `TINTS` the colours of later customers and planets.
- `models.js`: the things on the ground, eight machines, finds, rocket, mole and hare that the game takes from the library.
- `world.js`: `World` draws a `Sim` and never changes it. `pictures()` makes the shop's pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/roll-helpers`, `scenery/roll-places`, `things/roll-finds`, `vehicles/roll-machines`, with the kit `on-a-roll`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **Rolling:** press the ground and drag. The roll follows the finger at its own speed, and coasts for up to 0.8 seconds after the finger lifts, so a quick flick works too. A full roll goes to the rocket.
- **The rocket** holds a few rolls. The big button flies to the Moon, where the same drag lays the ground out. Laying it by hand pays a quarter more than leaving it to the Moon hares (an upgrade).
- **Three kinds of ground** in each place: plain, rich (pays three times as much) and tough (four times, but slow). Things standing on it pay extra.
- **Perfect rolls** are full rolls that hardly went over bare ground. They pay half as much again.
- **The sunbeam** wanders over the ground. What is rolled up in it pays three times as much.
- **Moles** roll up ground and post it to the Moon by themselves.
- **Eight places** (`PLACES`), each 64 times the area of the last. A finished place is the bare spot in the middle of the next one. Each has its own machine, so the first three upgrades start again there. The others are kept.
- **Under the whole world** the planet wears pyjamas. After that Mars wants a carpet too, then others (`CUSTOMERS`), for ever.
- **Finds** (`FINDS`): two swept under the carpet in every place of the first planet. Each adds 5% to the pay.
- The last 3% of a place comes along by itself, so nobody has to hunt for crumbs.

Nobody loses, nothing runs out, there are no timers, and nothing is sent anywhere.

## Balance

Simulated children, minutes for the first planet: dreamy 60, usual 45, keen about 40. Real ones will probably be slower. The first place takes 6 to 12 minutes, the last ones about 5. The longest wait for something to buy is under 4 minutes. 19 to 25% of the rolls are perfect.

Moles must stay helpers: if they do most of the work, there is no reason to touch the ground.

## Controls

- **Touch:** one finger rolls, two fingers look around.
- **Mouse and keys:** drag to roll. WASD or arrows look around, Space is the big button, B opens the shop.
- `lift` in `main.js` passes the last position on before it lets go. Without that, a flick shorter than a frame does nothing.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `on-a-roll-1` to `on-a-roll-3`, one per player, through `SaveSlot`: every ten seconds, after buying, and when the page is left. `on-a-roll` holds the sound setting.
- The ground and the Moon are stored square by square (`pack()`), in a grid of 96 by 96. **Changing `N`, `EDGE` or `SPOT` breaks the place a player is in.**
- What a place looks like comes from its number (`Layout`) and is not stored. Changing `Layout` or `shared/random.js` changes the ground of games that are under way.
- `ups` are stored by id: never rename one. Finds are stored by number: never reorder `FINDS`.
- `at` is when it was saved. Moles go on for up to an hour after that, slowly, and leave a tenth for the player (`away`).
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- The look is a little realistic: painted ground, real shadows, few bright colours. Every picture is worked out in code.
- The ground is one flat mesh. A small picture made from `field` or `site` says where it is cut away, and the shader draws the edge, the soil, the sunbeam and the chalk line. The shader also bends the land for the far places and the Moon. Models use the same bend through `height()`.
- Grass is instanced and reads the same picture, so it vanishes with the ground.
- `resize()` limits the picture to 2.6 million pixels. `pace()` lowers sharpness, then grass, then sharpness again, then shadows, on a slow machine.
- A frame has 200,000 to 700,000 triangles and about 25 draw calls. The garden is the heaviest, because of its grass.
- In a hidden page browsers draw about one frame a second. That is not the game being slow.

## Checks

- `node games/on-a-roll/tools/balance.mjs` from the root (a few seconds): rules, saves, damaged saves, and three kinds of player.
- `npm run publish:on-a-roll`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, with the mouse and simulated touches. A script pressing the game's buttons and sending touches played through all eight places and well into a third planet. A save reloaded in the middle of a game came back the same.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a whole game by hand, and the game with a child.
