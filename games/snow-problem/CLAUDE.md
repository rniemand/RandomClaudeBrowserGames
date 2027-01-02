# Snow Problem

A 3D incremental for children. A child with a little shovel clears the front walk, earns money, buys bigger machines, and ends up clearing highways, an airport and Santa's runway.

Built in December 2026 and January 2027 on request, for the owner's children: "the same style as Can Do", on an iPad and a desktop, at a medium difficulty.

## Files

- `sim.js`: the jobs, moving, pushing and throwing snow, ice, friends, upgrades, finds, stars, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`.
- `materials.js`: what things are made of, the sky, and `snowPaint`, which draws the snow.
- `models.js`: the machines, child, houses, cars, finds and pictures for the shop that the game takes from the library.
- `world.js`: `World` draws a `Sim` and never changes it. `pictures()` makes the small pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, map, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/snow-kids`, `buildings/snow-town`, `scenery/snow-street`, `things/snow-finds`, `vehicles/snow-machines`, with the kit `snow-problem`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Rules for a children's game

- Nobody loses. A slow job still pays and still opens the next one. Time only decides the stars.
- No cartoon faces, like Can Do: the look is realistic.
- No ads or links, nothing sent anywhere.

## How it plays

- **Push** until the shovel is full, then **throw** near a snowbank. A ring shows where the snow lands: green in reach, white too far. Full loads in a row pay up to half as much again. Bumping into things ends the row.
- **Jobs:** ten kinds of place (`PLACES`) with three jobs each. Each place needs its own machine (`MACHINES`), and older jobs are done with the machine of that place. A job opens when the one before has a star. Any open job can be done again.
- **Done** is at 95% clear, or 90% after twice the time for three stars, so nobody hunts for the last crumb. An arrow points at what is left.
- **Stars:** three within `par(n)`, two within `STAR_TWO` times that, otherwise one. Stars earn tips.
- **Ice** under the snow takes a few passes and pays double. **Golden snowflakes** pay when caught. **Hot chocolate** comes after a few full loads: quicker, wider, stronger.
- **Friends** shovel on their own. The springy blade throws by itself.
- **Finds** (`FINDS`): one is hidden in the second job of every place. Each adds a twentieth to the pay.
- **The town plow** leaves a ridge across some jobs (those with a `ridge`) once they are 60% clear.
- **The end** is Santa's runway. A new winter keeps machines and finds, pays more and gives a little less time.

## Balance

Simulated children, minutes for all thirty jobs: dreamy about 185, usual about 120, keen about 100. Stars out of three: dreamy mostly one or two, usual mostly two, keen two or three. All three find everything and never get stuck. They play better than a real child, who will be slower.

- The rules let the blade reach into a parked car. A blade that stopped at cars left players stuck beside them, so only the drawing pulls it back (`pull` in `world.js`).
- Snow in gaps that no blade gets into becomes snowbank when a job is made (`Ground`).
- Jobs have a fixed seed. Changing `shared/random.js`, or the area or things of a job, changes its snow and where its find is.

## Controls

- **Touch:** a thumb anywhere on the picture steers: up goes, sideways turns, straight down backs up. The big button throws.
- **Mouse and keys:** WASD or arrows, Space throws, B opens the shop, V changes the view. Dragging with the mouse steers too.
- The eye button changes between the child's own eyes and a view from behind.
- The clock stands still in dialogs. The button throws when the finger goes down.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `snow-problem-1` to `snow-problem-3`, one per player, through `SaveSlot`: every ten seconds, after buying, after a job, and when the page is left. `snow-problem` holds the sound and view settings.
- A half-done job is saved with its snow, and goes on after a reload.
- `stars` and `found` are lists by place: never reorder `PLACES`, their jobs or `FINDS`. `ups` are stored by id: never rename one.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- The snow is one sheet with a point per square. `World.fill()` writes a small picture each frame: height in red, ice in green, what belongs to the job in blue. The shader lifts the sheet by it and leaves out cleared snow.
- Everything that stands still is baked into a few meshes (`bake`).
- From behind, the camera comes closer and higher rather than stand in a building (`room`, `walls`).
- `World.pace()` lowers the sharpness, then turns off the shadows, when frames take too long.
- On the owner's laptop a frame takes 4 to 7 ms to draw.

## Checks

- `node games/snow-problem/tools/balance.mjs` from the root, about 25 seconds. `job N [kid] [seed]` plays one job.
- Then play in the browser. A hidden browser pane draws only a frame or two a second, which makes the game look slow: call `tick(dt)` yourself there.

## Status

Finished. Looked at in Chromium at 1280x800, 1024x768, 744x1133, 375x812 and 740x360, with simulated touches.

Not tested: a real iPad, Safari, how it sounds, and a child playing it.
