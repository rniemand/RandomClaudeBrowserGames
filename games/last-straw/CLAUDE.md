# The Last Straw

A first-person 3D incremental for children about finding needles in haystacks. Eight customers have each lost a needle, and each needle is sillier than the one before: sewing, knitting, record player, compass, pine, hedgehog, rocket fuel gauge, and at last Cleopatra's Needle, 21 metres tall, under 500 million straws.

Built in January 2027 on request, for the owner's children, for iPad and web browsers. Inspired by the kind of play of three Steam games with "Needle in a Haystack" in their names: dig, find valuables, buy ever sillier tools. Only that. Title, story, art and text are our own.

## Files

- `sim.js`: the hay, what is buried, walking, digging, sneezing, animals, the shop, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`. Names and jokes of heaps, tools and animals are in the tables too.
- `materials.js`: noise, surfaces, skies, and the two hay shaders (`hayPaint` for the sheet, `strawPaint` for the loose straws on it).
- `models.js`: the animals, needles, finds, tools and buildings that the game takes from the library.
- `world.js`: `World` draws a `Sim` and never changes it. `pictures()` makes the small pictures from the same models.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/farm-animals`, `buildings/farm`, `nature/farm-woods`, `things/barn-things`, `things/hay-finds`, `things/hay-tools`, `things/needles`, `vehicles/farm-vehicles`, with the kit `last-straw`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Rules for a children's game

- Nobody loses, nothing runs out, no timers, no ads or links, nothing sent anywhere.
- **Holding the one big button plays the whole game.** With no hay in reach it turns and walks to the next useful place (`labour`, `target`). The check fails if that ever gets stuck.
- Holding digs, tapping is no quicker.

## How it plays

- **The hay is real.** `Hay` is a grid of heights holding exactly as many straws as the heap says. It slides into holes (`slump`), so getting deep means digging wide. Everything buried lies at a real place, and is free once the hay there is below it.
- **Pay** comes with every straw. Sixty bales in a wall behind the heap show how far it is.
- **In every heap:** the needle, one sleeping animal, three lost things (24 in all, each adds a twentieth to the pay) and six golden eggs.
- **Animals** dig by themselves once awake (`HELPERS`). Hamlet the pig digs nothing, but sniffs out a ring that holds the needle. Every ring is smaller. The mouse doubles the others. Finding the needle wakes an animal that is still asleep, so nobody can miss one.
- **Sneezing:** digging oneself fills the big button. Then a sneeze blows a crater.
- **After the needle** the player goes on, or stays. At 3% left the rest blows away but for one golden straw: the last straw, which gives a ribbon.
- **New harvest** after the eighth needle: same heaps, other places for the needles, pays more, keeps everything.

## Balance

Simulated players who never stop to look about need, for all eight needles: dreamy about 50 to 55 minutes, usual 45, keen 38. One who clears every heap to the last straw needs 43, so staying is never a waste of time. A real child will need a good deal longer. The longest wait for news is about a minute.

- A tool should come about once in every heap. If one comes much sooner, the heaps after it fall too fast: change `power` before `cost`.
- The player's own share of the digging should stay above half.

## Controls

- **Touch:** the big button digs in the middle of the view and can be dragged to look. A finger held on the hay digs there and can be led along. On the floor it walks there. A slide looks. The ring at the lower left walks.
- **Mouse and keys:** the mouse is taken while playing (pointer lock). Where a page may not do that, the pointer digs where it is and turns the view near the edges (`mouse.free`). WASD or arrows, Space jumps, E digs, F sneezes, Q sniffs, B shop, N next haystack, P or Escape menu.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `last-straw-1` to `-3`, one per player, through `SaveSlot`: every ten seconds, after buying, after a needle, and when the page is left. `last-straw` holds the sound setting.
- The hay is saved as one byte for each square (`Hay.pack`), about 12 KB. What is buried is not saved, only the `seed` it comes from and what was taken. **So changing `bury()`, the shape of a heap or `shared/random.js` moves things in a half-dug heap.** `GRID` must not change: hay of another size is thrown away and the heap starts over.
- `needles`, `clears` and `finds` are lists by place: never reorder `STACKS` or their finds. Upgrades and animals are stored by id: never rename one.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- The hay is one sheet with a point for each square, moved by hand (`lay`) when something changed. Where it is thin the shader leaves it out.
- The loose straws are a few thousand instances that go along with the player and read the height of the hay from a picture (`heights`). Big heaps have a second, coarser layer that stays away from the camera.
- `Hay` settles when it is made. Without that the whole heap would slide at the first touch.
- Cleopatra's Needle must stay hidden at first: heap 8 is 25.5 metres high for that reason.
- `World.pace()` lowers the sharpness, then turns off the shadows, when frames take too long.

## Checks

- `node games/last-straw/tools/balance.mjs` from the root, a few seconds. Give a kind of player (`usual`) to play only that one.
- Then play in the browser. A hidden browser pane draws only a frame or two a second: call `tick(dt)` yourself there. Tool effects only show while `sim.busy`.

## Status

Finished. Looked at in Chromium at 1280x800, 1024x768, 744x1133, 375x812 and 740x360, with simulated touches.

Not tested: the taken mouse (the preview pane refuses it, so only the fallback was played), a real iPad, Safari, how it sounds, and a child playing it.
