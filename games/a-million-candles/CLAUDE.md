# A Million Candles

A 3D incremental for children. Gramps the dragon is a million years old, with one candle for every year. Drag to run, pull candles out of the cake, sell them at a cart, buy sillier tools. When a cake is bare, Gramps eats it.

Built in December 2026 on request: a game like Quadrillion Carrots (Steam) for the owner's children on their iPads, with touch first. Name, characters, cakes, tools and art here are original. Keep it that way.

**The number is real.** Players of the Steam game complained most that its title is not true. Here the first ten cakes hold exactly 1,000,000 candles, each of them drawn, pulled and counted. The check pins this.

## Files

- `sim.js`: cakes, candles, helpers, upgrades, presents, guests, checking saves. No page, drawing or sound. Every number to balance is in `CAKES`, `TOOLS`, `UPS`, `GIFTS` or the getters of `Sim`.
- `models.js`: the characters, Gramps, tools, wagons and so on that the game takes from the library. They face +z and stand on y = 0.
- `world.js`: `World` draws a `Sim` and never changes it, except for emptying `cake.dirty`. `picture()` makes the button pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/party-guests`, `food/party-food`, `things/party-things`, `vehicles/candle-pullers`, with the kit `a-million-candles`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Rules for a children's game

- Nobody loses, nothing runs out, no timers that punish, no ads, links, names or anything sent anywhere.
- Finishing is never fiddly: when 2% is left (`DONE`), Gramps blows the rest away. An arrow shows what is left from halfway.
- Guests still lost when a cake ends come to the party anyway.

## How it plays

- **Cakes** (`CAKES`): ten that make up the million, from 250 candles to 500,000. The eleventh has one candle, as Gramps is then a million and one. After those, friends bring cakes for ever (`cakeAt`).
- **A cake** is a grid with at most one candle in a cell. Its outline is a distance for each angle (`SHAPES`), so every point must be visible from the middle.
- **Candles:** plain, stripy (harder, pays 3), gold (pays 25), and rockets that clear a circle and set each other off. Big number candles come out by themselves once touched.
- **Train:** pulled candles go on it. When it is full, candles stay put until a visit to a cart. Rocket post empties it without a visit.
- **Pies, jellies, rockets and sneezes** sell what they clear at once, so they still work with a full train.
- **Presents** (`GIFTS`): pick one of three after each cake. Each lasts for ever.
- **Guests:** two are lost on each of the first ten cakes. All can be played as. They change nothing but looks.
- **Two players** share one screen, cake, purse and tools. Each has a camera, half of the screen, a train and a look. Side by side when wide, one above the other when upright.
- On the cake with one candle, tools and helpers stay at home (`one`), or the joke would be over before it was seen.

## Balance

Simulated children, minutes for the million: dreamy 60, usual 42, keen 35, two together 28. Real ones will be slower. Cakes take from 1 to 9 minutes. The longest wait for an upgrade is about 3 minutes, on the last big cake. The flying saucer comes near the end of the million. A few last levels are left for the friends' cakes.

Players themselves should pull more than any one helper does, or it stops being their game. The check prints the shares.

## Controls

- **Touch:** a finger anywhere on a player's half steers, with the stick appearing under it. A quick tap, a second finger or the Pie button throws a pie.
- **Keys:** arrows or WASD, Space throws. With two players: WASD and Space, and arrows and Enter.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root. Two controllers play the two players.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `a-million-candles-1` to `-3`, one per game, through `SaveSlot`, every ten seconds, after buying, and when the page is left. `a-million-candles` holds sound and the number of players.
- The candles are stored six to a character in `cells`, about 83 KB for the biggest cake, in the order of `cake.order`. **Changing `count`, `gap`, a shape, or anything random in `Cake` moves the candles.** If the number of them changes too, a half-done cake starts full again. Nothing else is lost.
- `looks` and `guests` hold positions in `GUESTS`, and gifts are stored by id: never reorder or rename them, or reorder `CAKES`. The last of `GUESTS` must stay the duck, as it is a starter.
- What is on the trains is sold when a save is loaded.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing a million candles

- Candles are drawn in squares of 32 × 32 cells (`CHUNK`), one instanced mesh each. A square is made when somebody first comes near, and refilled when a candle in it goes. Only squares near a player are drawn, except on cakes of up to 20,000.
- Colour, flicker and leaning away from players all happen in the shader.
- The warm glow on the icing is a texture that uses `cake.patches` itself.
- Measured at 1024×768: about 100,000 to 300,000 triangles and up to about 230 draw calls. Script takes about a millisecond a frame.
- `pace()` lowers the sharpness on a slow machine.

## Checks

- `node games/a-million-candles/tools/balance.mjs` from the root (a few seconds): the million, cakes being the same each time, nothing over an edge, saves, damaged saves, and four kinds of player over 13 cakes.
- `npm run publish:a-million-candles`, then play at 1024×768, 744×1133, 375×812 and 740×360, with one and two players.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium) at the four sizes above, by script and with simulated touches: all ten cakes, the cake with one candle and a friend's cake.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a whole game by hand, and the game with a child.
