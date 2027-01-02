# Can Do

A first-person 3D incremental for children. A mountain of a billion cans stands behind a scrapyard. Grab cans, crush them with a hand press, sell them flat to Maggie the magpie, and buy bigger bags, bigger presses and heavier machines.

Built in December 2026 on request, for the owner's children: full screen in a browser and on an iPad.

**The number is real.** The goal is exactly 1,000,000,000 cans, each of them counted. The mountain has as much in it as there are cans to go.

## Files

- `sim.js`: walking, working, the press, the shop, helpers, finds, golden cans, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`.
- `materials.js`: what things are made of (worn paint, steel, rust, timber, zinc, gravel), the sky, and the noise they are all worked out from.
- `models.js`: the heap's pictures, `HELPER_SPOTS`, which says where helpers stand, and the models the game takes from the library.
- `world.js`: `World` draws a `Sim` and never changes it, except for turning the player to the machine at the end. `pictures()` makes the shop's pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/can-helpers`, `scenery/scrapyard`, `things/can-finds`, `things/can-presses`, `things/scrapyard`, `vehicles/can-carriers`, with the kit `can-do`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Rules for a children's game

- Nobody loses, nothing runs out, no timers that punish, no ads or links, nothing sent anywhere.
- **One button plays the whole game.** `sim.next()` decides the next useful thing. The big button shows it, walks there and does it. The check fails if it ever leads nowhere.
- Holding goes on crushing, so nobody has to tap fast. Tapping is no quicker.

## How it plays

- **Round:** heap, press, truck. Raw cans and flat ones have room of their own. Flat ones take a fifth of the room.
- **Shop:** `UPS` (press, carry, speed, shoes, shine, lucky, chute, motor, belt) and `HELPERS`. Things stay hidden until they are nearly affordable. The conveyor, motor and slide do away with the walking later on.
- **Helpers** (machines, to the player) crush and sell by themselves. Every ten of a kind make that kind half as fast again. Up to three of a kind are drawn, from 1, 10 and 25.
- **Fizz:** pulling the lever oneself fills the big button. Then eight seconds of double cans and faster pulls.
- **Golden can:** rolls through the yard about every 90 seconds. Pressing it or walking into it pays. When it is out of view, a button at the edge turns the player towards it.
- **Finds** (`FINDS`): ten things that sound like cans but are not. They only turn up when the player pulls the lever, stand on a shelf, and add a tenth to the pay each.
- **Parties** come at every power of ten from 100. The bar under the counter shows how far the next one is.
- **The last can** waits for the player: at 999,999,999 all machines stop (`sim.last`).
- **The end:** under the mountain was a drinks machine with a stuck button. It can be seen from about 700 million. After that another billion falls, and so on for ever.

## Balance

Simulated children, minutes for the billion: dreamy 230, usual 195, keen 170. One who plays ten minutes and then only shops needs 365. Real ones will be slower. The usual child crushes about 44% with their own press. The longest wait for something to buy is about 2 minutes. The first helper comes after 3 minutes.

Sales carry the odd cents over (`change`). Never round each sale: helpers sell many times a second, and the pay would depend on the frame rate.

The player's press must stay worth using: if helpers do much more than half, make them dearer (`DEARER`).

## Controls

- **Touch:** the big button; press a thing to walk to it and use it; drag to look; the ring at the bottom left walks.
- **Mouse and keys:** the same with the mouse. WASD or the up and down arrows walk, left and right arrows turn, hold Space or E to work, B opens the shop.
- Holding a button in the shop goes on buying.
- Messages queue up, so that two at once can both be read. Answers to a press jump the queue (`now`).
- The full screen button is hidden where a browser has no such thing, and in the installed app.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `can-do-1` to `can-do-3`, one per player, through `SaveSlot`: every ten seconds, after buying, and when the page is left. `can-do` holds the sound setting.
- `ups` and `helpers` are stored by id: never rename one. `finds` is how many were found: never reorder `FINDS`.
- `at` is when it was saved. Helpers go on at half speed for up to an hour after that (`away`), but never take the last can.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

**The look is realistic, not cartoon.** The owner asked for that after the first version, which had flat colours, ball-shaped animals with big eyes and toy buttons. So: no faces, no bright flat colours, no outlines. The helper ids (`raccoon`, `elephant`, `dinosaur`, `robot`) are left from that version and stay because saves use them. They are now an air stamper, a hydraulic press, an excavator and a drop tower. The Moon on a rope is the one joke left, drawn as the real Moon.

- Every picture is worked out in code at the start (about a second). Nothing is loaded.
- Take a material from `materials.js`: `worn()` is chipped paint, then `steel()`, `chrome()`, `rusty()`, `timber()`, `zinc()`, `stone()`, `rubber()`, `plain()`, `lamp()`, `glass()`. They are shared: never change one, clone it.
- `sky()` is the background, the light in the shade and what metal mirrors.
- `fix()` is `put()` with soft edges and pictures that keep their size in metres. Use it for boxes and rods.
- `bake()` joins what shares a material in each group, so detail costs little. Whatever moves by itself needs a group of its own.
- Cans are drawn by `CanField`, whole ones and crumpled ones. One picture holds four prints as channels, and the shader adds the ink of the brand (`INKS`). The brand travels in the red of the instance's colour.
- The mountain is one mesh. Its picture and its bumps are photographed from a square of real can models at the start (`heapMaps()`).
- What has wheels is pushed by the handle: `hold` in `carryModel()` is the height, depth and half width of the grip.
- `world.live` is filled anew every frame with all loose cans: on the press, in tubs and bags, in the air, under helpers.
- Upright screens get a wider view and hold things lower.
- `pace()` lowers the sharpness, then turns shadows off, on a slow machine. A full yard is about a million triangles and 500 draw calls, shadows included.
- In a hidden page browsers draw about two frames a second. That is not the game being slow.

## Checks

- `node games/can-do/tools/balance.mjs` from the root (a few seconds): the first cans, the last can, pay at different frame rates, saves, damaged saves, walls, and four kinds of player.
- `npm run publish:can-do`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, by script and with real and simulated presses: the first round, the late game, the ending and the next billion. After the change to a realistic look (December 2026): every machine, several presses and carriers, the shelf, the shop, a first round and the ending. A second pass (December 2026) added puddles, wheel tracks, far trees, finer leaves, light and dark on the mountain, and hands that push what has wheels.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a whole game by hand, and the game with a child.
