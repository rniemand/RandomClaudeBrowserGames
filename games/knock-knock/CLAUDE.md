# Knock Knock

A first-person 3D incremental for children. You won hide-and-seek by hiding in a hotel cellar, and now the door is stuck. Punch through twelve walls to reach the garden party. Behind every wall somebody tells a knock-knock joke.

Built in January 2027 on request, for the owner's children on an iPad and the owner in a browser. The owner asked for something like Punch Through, a game on Steam. Only the kind of play is alike: title, art, names, text and numbers are our own. Keep it that way.

## Files

- `sim.js`: breaking, falling pieces, bits, money, tools, upgrades, weak spots, the wallop, helpers, finds, jokes, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`.
- `materials.js`: painted pictures. `FRONTS` and `INSIDE` are the outside and inside of each wall, `wallPaint` the shader that shows cracks.
- `models.js`: the rooms (`ROOM_LOOKS`), garden, tools, helpers, finds and pictures for upgrades, from the library.
- `world.js`: `WallMesh` and `World` draw a `Sim` and never change it. `pictures()` makes the shop's pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, jokes, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/house-helpers`, `scenery/house-rooms`, `things/house-finds`, `things/wall-breakers`, with the kit `knock-knock`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **Breaking:** press the wall and hold. A wall is 30 by 18 by 5 blocks. Damage is kept per block and shows as cracks.
- **Bits** fall on the floor and are money. Drag over them, or let the robot vacuum do it. Gold blocks pay 14 times as much.
- **Loose pieces:** what no longer hangs on to the floor, the ceiling or the sides falls down and pays half as much again. Cutting round a piece is the clever way.
- **Weak spots** glow. Hitting one bursts it, and each one in a row bursts bigger, up to five.
- **The wallop** fills up with hits. The round button sets it off where the player last pointed.
- **Five tools** (`TOOLS`). Each wall likes one, marked with a star: it hits 2.8 times as hard.
- **Climbing on** needs 30% of the wall open from front to back. Whoever stays and flattens all of it gets a bonus. Bits left on the floor are paid for.
- **Finds** (`FINDS`): a green block in every wall hides a lost thing. Each adds 5% to what bits are worth. One that was missed falls out while climbing, so nobody has to go back.
- **After the party** the same hotel has harder walls, for ever. Tools and upgrades are kept.

Nobody loses, nothing runs out, and nothing is sent anywhere.

## Balance

Simulated players, minutes to the party: dreamy 85, usual 55, keen 45. Real ones will probably be slower. The longest wait for something to buy is 4 minutes for the dreamy one and under 3 for the others. The vacuum picks up 45 to 64% of the money.

- `hp` in `WALLS` sets how long a wall takes. It rises unevenly on purpose, because of what the liked tool can do.
- Helpers must stay helpers: if they do most of the work, there is no reason to hit anything.

## Controls

- **Touch:** press and hold to hit, drag over the floor to pick up. The newest finger counts.
- **Mouse and keys:** the same with the mouse. Space is the wallop, 1 to 5 change tools, Enter answers the joke and climbs through, B opens the shop.
- The view leans towards the finger. On upright screens the edges of the wall can only be reached that way, so `most` in `World.draw()` must stay large enough.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `knock-knock-1` to `knock-knock-3`, one per player, through `SaveSlot`: every ten seconds, after buying and climbing, and when the page is left. `knock-knock` holds the sound setting.
- The wall is stored as a hexadecimal digit for every four blocks. **Changing `WIDE`, `HIGH` or `DEEP` gives a player a whole wall again.** Damage to single blocks is not stored. Bits on the floor are paid for.
- What hides in a wall comes from its number (`build()`) and is not stored. Changing `build()` or `shared/random.js` moves the gold and the find in walls that are under way.
- `ups` are stored by id: never rename one. Finds and tools are stored by number: never reorder `FINDS` or `TOOLS`.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- The look is a little realistic: painted materials and real shadows. Every picture is worked out in code.
- `resize()` stands further back on upright screens. `pace()` lowers sharpness, then shadows, then sharpness again on a slow machine.
- A frame has about 100,000 triangles and 90 draw calls.
- In a hidden page browsers draw about one frame a second. That is not the game being slow.

## Checks

- `node games/knock-knock/tools/balance.mjs` from the root (a few seconds): rules, saves, damaged saves, and three kinds of player.
- `npm run publish:knock-knock`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Status

Complete. Tried in the app's built-in browser (Chromium) at the sizes above, with the mouse, keys and simulated touches: hitting, picking up, the wallop, the shop, all twelve walls and rooms, climbing, jokes, the party and the start of the second round. Walls after the first were opened by a script. A save reloaded in the middle of a wall came back the same.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, a whole game by hand, and the game with a child. Nobody has listened to the sounds.
