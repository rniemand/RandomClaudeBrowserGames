# Drystone

A small block-building game seen in first person. The player walks about a generated island, digs blocks up and builds with nine kinds. There is no crafting, survival, enemies or goal.

The user asked for "a simple minecraft clone with basic building mechanics". The title, blocks, pictures and look are original; keep them that way, and never use Minecraft's name, textures, sounds or characters in the game.

## Files

- `sim.js`: rules, no drawing or browser features. `makeWorld(seed)` makes the island, `World` holds blocks and light and lists the shapes to draw, `Player` moves, digs and builds, and `packSave()` and `readSave()` handle saves.
- `pictures.js`: paints the picture for each side of a block, and the hotbar icons.
- `view.js`: everything 3D (`View`): shaders, sky, sea, chunks and the outline round the aimed block. Never changes the world.
- `main.js`: mouse, touch and keys, the hotbar, menu, saving, main loop.
- `tools/check.mjs`: checks the rules.

These are classic scripts sharing globals, so top-level names must not clash.

## Features

- **World**: 128 by 128 blocks and 48 high (`WIDE`, `HIGH`), an island with sea all round and an unseen wall at the edges. Sea level is `SEA`. A ring of standing stones marks where the player starts.
- **Blocks** (`B`, `BLOCKS`): `HOTBAR` lists the nine that can be placed, without limit. Everything but bedrock and water can be dug.
- **Water** does not flow, but a block dug beside or under water fills with it. The player floats, and climbs out onto a bank one block above the water.
- **Light**: daylight comes straight down, lanterns shine all round, and both fade over 8 blocks (`FULL`). There is no night.
- **Digging and building** reach 5.5 blocks (`REACH`) and repeat while held. A block cannot be placed inside the player.
- With touch controls the player climbs single blocks without jumping (`hop`).

Controls: mouse to look, left button digs, right button builds, wheel or 1 to 9 chooses, WASD and Space move, Esc opens the menu. Arrow keys look, Q digs and E builds, so it can be played by keyboard alone. If the browser refuses to capture the mouse, dragging looks round and a click digs. Touch has a round pad, drag to look, and Dig, Build and Jump buttons.

## How drawing works

- The world is 64 upright chunks of 16 by 16 blocks. `World.mesh()` lists only the sides that touch something see-through.
- Corner shadows and light are worked out with the shapes, so the scene has no lamps or shadow map.
- `World.set()` works light out again in the 17 by 17 columns around a change, then marks as `dirty` only the chunks that look different. `View.refresh()` redraws those.
- In Node on the development computer, most changes take about 1 ms, the slowest about 4 ms, and the whole world about 100 ms.

## Controls

From `shared/` it uses `basics.js`, `save.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Its own `hash()` is not the one in `shared/random.js`, so that file must not be loaded here.

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `drystone-save`: `{ version, maker, seed, edits, at, look, slot }`. Only one world is kept.
- `edits` holds the cells that differ from the untouched world, packed by `packEdits()`. A small house takes under 1,000 characters. The most possible is about 2 million.
- **Any change to `makeWorld()`, `hash()` or `hills()` moves the ground under everyone's buildings.** `check.mjs` pins one world and fails if it changes. If it must change, raise `MAKER` and keep the old maker for old saves, because `readSave()` refuses any other number.
- Block numbers in `B` are stored, so never renumber them. Add new ones at the end.
- A save that is damaged, even in part, is copied to `drystone-save-damaged`. As much as can be read is loaded, and the menu says so.
- It saves within a second or so of a change, every 10 seconds, on pausing and on leaving.
- If another tab saves, this one pauses and stops saving until it is reloaded.

## Checking changes

- `node games/drystone/tools/check.mjs` from the repo root, about 9 s. It covers making worlds, shapes against a simple count of bare sides, light against a slow version, redrawing after 1,500 changes, collision at several frame rates, aiming, and good and damaged saves.
- In the browser console, `world`, `player` and `view` are reachable by name, and `tick(1 / 60)` advances by hand.

## Watch out for

- `index.html` names every three.js class it uses, twice, so that publishing leaves out the rest. **A new class must be added to both lists.**
- Chrome refuses to capture the mouse for about a second after Esc. `capture()` asks once more, and dragging works meanwhile.
- Mouse input uses mouse events and touch uses pointer events, because browsers do not send `pointerdown` for a second mouse button while the first is held.
- The built-in browser pane refuses to capture the mouse, and throttles frames when hidden, so do not judge speed from it.

## Status

Complete. Tested in the built-in browser: digging, building, walking, swimming, reloading, damaged saves, a new island, keys, dragging to look, the layout at phone sizes upright and sideways, and the published file from a local server.

- Simulated only: a captured mouse, touches by finger, and a save from another tab.
- Not tested: a real phone, speed on slower devices, storage that is full or blocked, a browser without 3D graphics, the published file opened from disk.
