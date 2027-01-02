# Rubble and Squeak

A first-person building game for children. A football has bounced through the mouse town of Little Crumbling, at the bottom of a real garden. You are a mouse: sort the heaps of bricks and put ten buildings back up, piece by piece, with helpers that join on the way.

Built in December 2026 on request, for iPad and desktop: inspired by the kind of play and the mood of "Brick by Brick: Tidy Up the Small Town" (Steam). Only that. Title, story, buildings, text and art are our own, and **the bricks are clay bricks, never studded toy ones**.

## Files

- `plans.js`: the ten buildings as lists of slots, and the kinds of piece (`SHAPES`). A slot knows what must be laid before it (`needs`) and its `stage`. `walls()` throws if two things in a wall clash.
- `sim.js`: walking, heaps, carrying, laying, helpers, ants, tools, gifts, finds, rosettes, seasons, checking saves. No page, drawing or sound. The tables at the top and the getters of `Sim` hold what there is to balance.
- `models.js`: colours, the year, the sky and the country round the town. Bricks, mice and finds come from the library. `world.js`: `Pieces` draws bricks, `World` draws a `Sim` and never changes it, `Studio` makes the small pictures.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/garden-mice`, `nature/mouse-garden`, `scenery/giant-garden`, `things/building-pieces`, with the kit `rubble-and-squeak`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **Heap:** every building has its own heap beside it, holding exactly its pieces. A kind is a shape and a colour. Kinds that can be laid now glow, and stand at the top left with how many are wanted.
- **Carry:** one kind at a time in your arms. Once the snail follows, several.
- **Lay:** places for what you carry show as outlines. Press one, or hold and look along the wall. A piece can only go where something holds it up.
- **Never stuck:** a wanted brick can be pulled from under others, heaps do not block walking, a wrong kind can be put back, and "Back to the green" is in the menu.
- **Order:** the well first, then always two buildings to choose from. The town hall comes last.
- **Gifts:** each finished building gives something (`gift` in `SITES`): toolbox, helper, snail, more crumbs, second jump and floating, ants, second helper, streaks, cheese o'clock.
- **Crumbs** come from laying and buy tools (`TOOLS`). **Lost things:** one in each heap, others each season, 40 in all. **Rosettes** (`ROSETTES`): 14.
- **Seasons:** when the town stands, the ball comes back on request. Four seasons with other colours and finds. Tools, helpers and crumbs stay. After the fourth it goes on.
- Nothing can be lost for good and nothing is against the clock.

## Balance

Simulated players who build without a break finish the first town in 21 minutes (quick) to 38 (slow), and in 60 if they buy nothing. Later towns take about 6 to 14 minutes. A child who looks about needs a good deal longer.

## Controls

- **Touch:** the left thumb walks (lower left of the screen), a drag anywhere else looks. A tap works on whatever is under the finger. A finger held still keeps working and can be led along a wall. The big button works on the middle of the view and can be dragged to look.
- **Mouse and keys:** the mouse is taken while playing (pointer lock). Where a page may not do that, the bare pointer turns the view (`free`). Hold the button to go on, right button or Q puts back. WASD or arrows, Space, E, R for the whistle, T toolbox, B plan, P menu, 1 to 6 for the wanted kinds.
- Letting the mouse go (Escape) opens the menu.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `rubble-and-squeak-1` to `-3`, one per player, through `SaveSlot`. `rubble-and-squeak` holds the settings.
- A site is saved as two strings of bits: `laid` by slot number, `gone` by brick number. **So changing a building in `plans.js` changes what an old save means.** `restore()` keeps only what is held up and takes the right number of bricks from the heap, so nobody gets stuck, but part of that building may fall down. Leave the order of slots alone where you can.
- What you carry is not saved: it is back in the heap. Everything else is stored by id: never rename one in `SITES`, `TOOLS` or `ROSETTES`.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- The 3,377 pieces are drawn with one instanced mesh for each kind at each site. The glow is an attribute (`aGlow`).
- The snail keeps at least 3 metres away, because its basket would fill the screen.
- `pace()` lowers the sharpness on a slow machine.

## Checks

- `node games/rubble-and-squeak/tools/balance.mjs` from the root (about 2 seconds): every building can be finished and nothing hangs in the air, carrying, laying, putting back, helpers, ants, gifts, finds, seasons, saves, damaged saves, and several kinds of player who build whole towns. With two numbers (seconds of dawdling, towns) it plays one player.
- `npm run publish:rubble-and-squeak`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console `sim` and `world` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above with simulated touches and the mouse, partly by script and from prepared saves: a whole building from the first screen, the last bricks of a town, the next season, and loading a save.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a mouse taken by pointer lock, a whole town by hand, and the game with a child.
