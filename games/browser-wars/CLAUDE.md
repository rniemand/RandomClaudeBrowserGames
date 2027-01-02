# Embermarch (`browser-wars`)

Single-player real-time strategy: gather, build, scout, fight. Two five-mission campaigns, one per side, and a skirmish against the AI. The folder kept its working title; the game is called Embermarch everywhere the player looks.

Imported from an earlier build (`8aa05e3`), reformatted but with the rules unchanged. Read [docs/SPEC.md](docs/SPEC.md) for the design, units, buildings and mission list; this file covers how to work on it.

## How it differs from the other games

- ES modules, so the source needs a web server.
- No three.js or any other library. Units and buildings are small 3D meshes that a software renderer bakes into sprites, drawn on a 2D canvas.
- Has its own `package.json` for `npm start`, `npm test` and `npm run build`.

## Files

Rules, with no DOM, so they run in Node:

- `src/data.js`: all balance (`UNITS`, `BUILDINGS`, `UPGRADES`, `ABILITIES`), `TPS`, the seeded `rng`.
- `src/sim.js`: `World`, the whole simulation. Fixed 20 steps a second. Orders go in through `order()` and `smart()`; `events` comes out.
- `src/ai.js`: `AI` and `AI_LEVELS`. Attaches itself to a player and steps once a second.
- `src/map.js`: `GameMap` (terrain painting) and the three skirmish maps.
- `src/nav.js`: shared flow fields for pathfinding.
- `src/campaign.js` (The March, `CAMPAIGNS`, `DIFFS`, `makeSkirmish`), `src/campaign2.js` (The Last Ember), `src/script.js` (helpers for mission scripts).

Browser side:

- `src/main.js`: title, menus, settings, saving, main loop.
- `src/game.js`: selection, orders, hotkeys, command card, HUD.
- `src/render.js`: drawing, effects, fog, minimap. `src/models.js`: bakes the models of the library into sprites and keeps them. The software renderer is `shared/sprites.js`.
- `src/audio.js`: synthesised effects, voices and music.

## Common changes

- **Balance:** edit `data.js`, then run the tests and both tools below.
- **New unit or building:** add it to `data.js`, give it a model in `UM` of `actors/ember-armies.js` or `BM` of `buildings/ember-towns.js` in `shared/assets/`, and its name in `MARCH` or `CINDER` in `models.js`. Check it in the gallery. `m_worker` is `march-worker` in the library, and `c_worker` is `cinder-worker`. March types start with `m_`, Cinderborn with `c_`; `world.type(player, role)` picks the right one.
- **New mission:** add an object to the campaign's list with `make(difficulty)`, which builds a map and world and sets `w.script`, called every half second. End it with `w.finish(win, reason)`. Give it a `w.testPlan` so the scripted player can play it. Missions open in list order, and progress is stored by mission `id`.

## Controls

From `shared/` it uses `save.js`, `sound.js`, `page.js`, `numbers.js`, `sprites.js`, `random.js`, `full-screen.js` and `pad.js`. They are classic scripts, which load before the modules and give them `Synth`, `SaveSlot`, `runLoop()` and `clock()` as globals. `sim.js`, `ai.js`, `map.js`, `campaign.js` and `data.js` also run in Node as modules, for the tests, so they must not use them: that is why `clamp()` and `rng()` stay in `data.js`.

Its models are in the library, `shared/assets/`: `actors/ember-armies`, `buildings/ember-towns`, `nature/ember-woods`, with the kit `embermarch`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `src/main.js`. See `CONTROLLER.md` in the root. It works the menus while a `.shade` is on the page.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `embermarch.v1`: missions won with their best difficulty, the chosen difficulty and settings. Missions cannot be saved part-way.

## Checking changes

From this folder:

- `npm test`: 49 tests, about 11 s.
- `node tools/missions.mjs [id ...]`: a scripted player on every mission and difficulty, about 12 s.
- `node tools/balance.mjs [seeds] [maxGameSeconds]`: AI against AI on every skirmish map.
- `/games/browser-wars/tools/gallery.html` on the dev server shows every sprite (`#u`, `#b` or `#t` for one group).
- Console: `embermarch` has `game`, `render`, `audio`, `begin` and `save`. `embermarch.begin({ m: 3 })` starts a mission by index. Set `window.__keepRunning = true` to stop the game pausing when its tab is hidden.

Scripted player at the time of writing: wins every mission on Easy. On Normal it loses only `pyres`. On Hard it wins `smoke`, `watch` and `hearths`. A Hard loss is therefore not a sign of a broken mission.

## Watch out for

- The simulation must stay repeatable: use `w.rng()`, never `Math.random()`, and count ticks rather than reading the clock.
- An entity's `owner` is a player index. 0 is always the person playing.

## Status

Complete. Left out on purpose: multiplayer, saving during a mission, touch controls, a map editor, walls and naval units. It needs a mouse and keyboard.
