# Bee Line

A 3D swarm shooter in a garden where everything is far bigger than a bee. Fly the swarm, change its shape, dodge, and pick upgrades between stages.

Built in December 2026 on request: a variant of As Advertised with more to do for the player, in a design of our own choice. Names, art, texts and sounds are original.

## Files

- `sim.js`: rules, stages, bosses, upgrades, and `Pilot`, which plays by itself (behind the title, and in the check). No page, drawing or sound. Every number to balance is in it.
- `models.js`: the bees, insects, flowers, bosses and what stands beside the path (`PROPS`), from the library.
- `world.js`: `World` draws a `Flight` and never changes its rules. It keeps a few fields of its own on bees (`was`, `lean`, `size`).
- `sound.js`: the sounds and a small tune. `main.js`: input, hints, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/garden-insects`, `nature/giant-garden`, `scenery/garden-web`, with the kit `bee-line`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `flight.step()` pushes to `flight.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **Every bee is real.** Only bees that touch something are changed by it. At most `MAX_BEES`; more become score.
- **Two shapes are the heart of the game.** The cloud is wide: it reaches blossoms and stops wide rows of ants. The line is thin: it fits gaps, gets every bee through a hoop, and its pollen goes through armour. Keep both needed.
- **The line follows like a snake**, at the speed of the garden, so each bee passes a hedge exactly where the first one did.
- **Changing shape** keeps the swarm safe for a moment (`safe`), with a pause before it does so again (`rest`).
- **Honey:** what gets past the bees eats it. Without this, a line that let half the ants through was always best.
- **On the path** (`PIECES`): blossoms, hoops (each bee through brings a friend, up to the number), hedges, webs, buds, ants, beetles, wasps, snails. `FROM` says from which stage.
- **A journey** is nine stages in three parts of the garden, with a boss after each third: toad, hornet, lawnmower. It can go on after that, harder and harder.
- **Upgrades** (`PERKS`): one of three after each stage, for that journey.
- **Seasons** (`SEASONS`) are the difficulties. `tries` is how often a lost stage can be flown again. 99 is endless.

## Balance

Simulated players without second tries, journeys won: usual about 100% in spring, 90% in summer and half in autumn. A journey takes about 7 minutes of flying. Never leaving the cloud fails. Never leaving the line does worse than changing shape. The samples are small, so expect differences of 15 points between runs. Real people have not been measured.

## Controls

- **Touch:** drag anywhere to fly in all directions. A tap, a second finger or the round button changes shape.
- **Mouse:** the swarm follows it, and a click changes shape.
- **Keys:** arrows or WASD, Space, and Esc or P to pause.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `bee-line`: sound, best results per season, the hints already seen, and the journey, saved between stages with the upgrades on offer. Nothing is saved during a stage. `checkJourney()` checks every value. Upgrades and seasons are stored by id, but a journey holds the position of its season: do not reorder `SEASONS`, or rename a perk. `next()` and `checkJourney()` must agree on the fields.

The garden comes from the journey's `seed` and the stage, so changing `PIECES` changes a stage someone may be on. That does no harm.

When testing in a browser, remove only this game's key. All games at the same address share localStorage.

## Checks

- `node games/bee-line/tools/balance.mjs` from the root (about 10 s): stages, the way through every hedge, and kinds of player in all seasons. A number after it sets the journeys for each.
- `npm run publish:bee-line`, then play at 375×812, 744×1133 and 740×360.
- In the console `flight`, `save`, `world` and `tick(dt)` are reachable by name. `begin({ stage: 9, bees: 100 })` starts any stage.
- Measured: about 70,000 to 170,000 triangles, 25 to 40 draw calls, and well under a millisecond of script a frame.

## Status

Complete. Played in the app's built-in browser (Chromium) at the three sizes above, mostly by script.

Not tested: a real phone or iPad (touch feel, frame rate, sound), Safari, and how hard it is for real people.
