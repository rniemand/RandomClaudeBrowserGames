# Running Late

A survival game about a train that is also a home. The world has nearly stopped turning, and only the moving evening between the frozen night and the burning day can be lived in. The train keeps up with it, while the player builds rooms onto it, grabs salvage, sets the points and grows rare plants, until the pole, where the evening stands still.

Built in December 2026 on request, for an adult to play until Railborn (Steam, planned for 2027) comes out. From that game's concept it takes: a train built room by room and floor by floor, branching tracks, survival on power and water, and gardens on board that recreate a climate. Name, setting, rules, art and text here are original. Keep it that way.

## Files

- `text.js`: all writing, with the small numbers that belong to it: regions, kinds of line, stops, plants, trades, the texts at stops, pages, endings.
- `sim.js`: the rules (`Sim`) and `revive()`, which checks a saved journey. No page, drawing or sound. Rooms, engines, delays and prices are at the top.
- `models.js`: the rooms, plants, train, salvage and country that the game takes from the library. `world.js`: `World` draws a `Sim` and never changes it.
- `sound.js`: the sounds. `main.js`: fingers, keys, drawer, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/passengers`, `buildings/railway-works`, `buildings/train-rooms`, `nature/train-plants`, `scenery/railside`, `vehicles/evening-train`, with the kit `running-late`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `Sim` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures, words and sound.

## How it plays

- **The evening** (`s.eve`): minutes early (above 0) or late. The train must do `pace` to stay level, 10 at first and 12 at the end. At 30 minutes either way the journey is over. Nothing else ends it: hunger, breakage and flat batteries only slow the train down.
- **Early or late is a choice.** Early gives more sun but costs more water, and warm rooms overheat. Late fills dew nets, but rooms that nothing warms freeze.
- **Salvage:** press lumps to mark them. The arm fetches what is marked and within reach. Slower trains reach more. Rocks on the line break rooms if hit.
- **Rooms** stand in cars of three columns and three floors. `climate()` adds up what the neighbours do: warm or cold, damp or dry, light or dark.
- **Rare plants** each want two of those. Where they thrive, their gift works for the whole train.
- **People** give a gift by trade and work one room each. They need a bed, food and water.
- **The line:** 25 legs in five regions. The map is made from the seed. Each stop is a short text with choices that cost minutes. Time stands still at a stop.
- **Low bridges** let only lower trains through, so height is a choice too.
- **Lasting:** five engines, up to eight delays (harder rules), 20 plants and 16 pages for the book.

## Balance

Simulated players, 24 journeys each, share that arrives: careless 13%, usual 46%, careful 100%. Careful with 2, 4, 6 and 8 delays: 96%, 63%, 42%, 33%. Living early and living late both work. The Glasshouse is the hardest engine (67% for careful players).

A whole journey is 32 minutes of driving at 1×. With building and reading, 45 to 60 is a guess, not a measurement.

The careful player is near perfect at marking salvage, so real players should do worse than it.

## Controls

- **Mouse or touch:** press or drag over lumps to mark them, press a room to open it. While building, drag to look along the train, wheel or pinch to zoom.
- **Keys:** 1 to 5 or W and S for speed, Space pause, F faster time, B build, M map, A and D points, E marks the next lump, Esc.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `running-late-journey` holds the journey (`sim.s`, plain data), every five seconds, at stops and when the page is left. `running-late` holds settings and what lasts.
- The map comes from the seed, not from the save. **Changing `makeMap()`, or the lists it draws from, changes the way ahead in journeys under way.**
- A damaged save is copied to `<key>-damaged`.
- Rooms, plants, trades, engines and texts are stored by id. Never rename one.
- Adding to `s` needs a default in `Sim` and a check in `revive()` that also accepts older saves without it.
- If another tab opens the journey, this one stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- `node games/running-late/tools/balance.mjs` from the root (about 15 seconds): maps, texts, that every plant can thrive with the first rooms, building, saves, damaged saves, then simulated journeys, with limits on how many arrive.
- `... trace keen 3 0` prints one journey leg by leg. `... save keen 3 0 17` prints a journey as saved on leg 17, to `revive()` in the browser.
- `npm run publish:running-late`, then play at 1280x800, 1024x768, 744x1133 and 375x812.
- In the console `sim`, `world`, `meta` and `tick(dt)` are reachable by name.

## Watch out for

- `compute()` runs every step for every room. Keep it cheap.
- Scenery on the viewer's side must stay low, or it hides the train while building.
- `pace()` in `world.js` lowers the sharpness on a slow machine.

## Status

Complete. Played in the app's built-in browser (Chromium) at the four sizes above, partly by hand and partly by a script pressing the page's own buttons.

Not tested: a whole journey by hand, sound by ear, frame rate on a real screen, a real touch screen, Safari and Firefox.
