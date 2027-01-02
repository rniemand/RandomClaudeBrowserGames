# Well Preserved

A jam factory with tower defense. Pick fruit, boil it, and run it past the towers on belts. The towers fling what they take, and the stall sells the rest. By night garden pests come out of the mist. Break the nest they come from, then see off the big one.

Built in December 2026 on request: a game inspired by Tower Factory (Steam), for the owner, with touch first. Setting, name, art, things and text here are original. Keep it that way.

## The idea to keep

**The ammunition is also the income, on the same belt.** What a tower takes is not sold. What it is fed decides what it does. Change the rest as you like, but not that.

Players of the original like the belts, the exploring and the look. They dislike hurry, seasons that must be lost to progress, and limits on towers. So here time stands still when the player wants, everything goes back at full price by day, and nothing carries over between seasons but ribbons and opened gardens.

## Files

- `sim.js`: every rule and number, the land, belts, waves, cards, saves. No page, drawing or sound.
- `models.js`: looks of fruit, jars and bosses, and the shapes the game takes from the library, merged and with colours per corner. `world.js`: `World` draws a `Sim` and never changes it; `picture()` makes the button pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, keys, dock, panel, dialogs, tips, saving, loop. `style.css`: layout.
- `tools/player.mjs`: simulated players. `tools/balance.mjs`: the check. `tools/demo.js`: jumps to a late stage in the browser (see Checks).

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `messages.js`, `textures.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/jam-pests`, `nature/jam-garden`, `things/jam-machines`, with the kit `well-preserved`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, `shared/` included. `sim.step()` pushes to `sim.events`, and `hear()` in `main.js` turns them into pictures and sound.

## How it plays

- **A season** is one garden (`GARDENS`, five), made from a seed. A day is 55 seconds and a night 40. Twenty jars stand on the shelf; pests that get through take some. None left is a loss.
- **Belts** hold one or two lanes per cell, each `{ outs, taps, items, turn }`. Two lanes are a bridge. Several `outs` share in turn, and a full one is skipped.
- **Pickers** stand on bushes. **Pans** make one jar from two of a fruit. **Blenders** make one from two different jams. They can be dropped on a belt, and let through what they cannot use. Machines that touch hand things over without a belt.
- **Fruit:** raspberry slows, lemon strips armour, chilli burns, elderflower bursts over those nearby. A blend does both. Each step doubles what the fruit fetches: four fruit sell for 4, as two jams for 8, as a blend for 16.
- **Towers:** slinger (one pest, flyers too), ladle (far, splashes, ground only), sprinkler (everything close by). They take from any belt right beside them, and can be told to take one thing only.
- **Lanterns** drive back the mist for more fruit, recipe tins and the way to the nest. Each costs more than the last.
- **The nest** gets hit by towers in reach when no pest is about. It answers with extra pests as it is worn down. The last nest to fall brings out the boss of the garden. Nights grow by 30%, so waiting loses.
- **Recipe cards** (`CARDS`): one of three every morning and for each tin.
- **To come back for:** three ribbons a garden (win, 15 jars left, by a certain night), four levels of spice (each opened by winning the one before), and a garden of the day.

## Controls

There are no modes to get stuck in, and nothing ever needs turning.

- **Touch:** drag from a picker, pan, blender or belt to lay a belt. From the middle of a belt it branches, straight across another it makes a bridge, and dragging back shortens it. Dragging grass moves the view. Two fingers always move and zoom, and call off a belt that was begun. A thing in the dock can be pressed and then placed, or dragged straight out. While placing, a bubble shows above the finger and the view slides at the edge. Pressing a thing opens its panel.
- **Mouse and keys:** the same, with the wheel to zoom and the right button to move the view. 1 to 7, X, Z, Space, F, arrows or WASD, + and −, Esc.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Balance

Simulated players over 32 seasons a garden, share won: careless about 100, 78, 72, 53 and 41%. Average 88, 84, 78, 63 and 34%. Never boiling anything: 63, 31, 38, 3 and 0%. Never attacking: 56, 34, 25, 0 and 0%. A won season usually takes 11 minutes of running time, from 5 to 28, and building while time stands still comes on top.

The simulated players are clumsy builders. They seldom make blends and do as well without, so **the check says nothing about what blends are worth**. That was set by the doubling rule above. Many of their losses in the last gardens come from never reaching the nest. None of them won the last two gardens on Hot, and Volcanic was not tried.

## Saving

- One key, `well-preserved-save`, through `SaveSlot`: the season under way, wins by garden `id` and spice, best nights, the last daily garden won, and settings. Saved every 15 seconds, every morning, and when the page is left.
- **The land is made again from the seed**, so changing anything random in `makeLand` or `tryLand`, or the numbers of a garden, breaks seasons under way. Wins are kept.
- Never rename the ids of gardens, cards or things, or reorder `SPICE`.
- `Sim.load()` checks every value and gives null for a season that cannot be mended.

When testing in a browser, remove only this game's key. All games at the same address share localStorage.

## Checks

- `node games/well-preserved/tools/balance.mjs` from the root (about 20 seconds): belts, bridges, branches, blending, undo, 300 gardens, saves, damaged saves, and simulated players. A number sets the seasons per garden, 12 if left out. Chance moves a result by two or three wins, so use 32 before judging a change.
- `npm run publish:well-preserved`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 812×375.
- In the console `sim`, `world`, `tick(dt)` and `save` are reachable by name. `tools/demo.js` adds `go(garden, seed, night, second)`, which has a simulated player build up to that moment. It replaces the season under way.

## Watch out for

- Night clears the undo list, because things then go back at half price.
- `rewire()` must run after any change to belts or machines.
- The ending waits for open dialogs to close (`ending()`), or a season would never end.
- Pests and things on belts are drawn as instances: about 45 draw calls however full the garden is. Keep it so. `pace()` lowers the sharpness on a slow machine.

## Status

Complete. Played in the app's built-in browser (Chromium) at the five sizes above: the first days by simulated touch, later stages built by the simulated player.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, sound by ear, and a whole season by hand.
