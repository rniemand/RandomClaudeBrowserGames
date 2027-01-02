# Undergrowth

A beetle in a garden after a storm. One connected, hand-made map to explore from the side. Three neighbours each give a skill (climb, glide, dig), and each opens more of it. The story ends when the beetle climbs the sunflower and finds the sun. After that, whoever is still lost is shown on the map. Nobody can lose.

Made for children, but not only for them. Built in January 2027 from `IDEAS.md`.

## Files

- `map.js`: the garden. Tiles (`fill`, `room`, `leaf`, `draft`, `dew`), and who and what is where: `AREAS`, `LOST` (30 ladybirds), `LAMPS` (12), `FOLK`, `THINGS` (three lost things), `DEW` (210 drops), `START`, `SUMMIT`.
- `sim.js`: `move()`, one step of the beetle, and `Sim`: what it finds, skills, shells, hats, saving.
- `text.js`: everything anybody says. `models.js`: which models it uses and where the scenery stands. `world.js`: `World` draws a `Sim` and never changes it. `sound.js`: effects and a quiet tune for each area. `main.js`: input, dialogs, map, hints, loop.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `textures.js`, `scene.js`, `portraits.js`, `full-screen.js` and `pad.js`, and in the check `tools/rules.mjs`. Library: three.js.

Its models are in the library: `actors/garden-neighbours`, `scenery/storm-garden` and `clothes/beetle-hats` were made for it, and it borrows from `actors/garden-insects`, `actors/roll-helpers` and `nature/giant-garden`. **Add every new one there**, not here: see [its README](../../shared/assets/README.md). The link tool finds a model only by its id written out, so name new scenery in the comment in `models.js` too.

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures, words and sound.

## The map

- 220 x 104 tiles, each as wide as the beetle. **y counts up.** The letters are explained at the top of `map.js`.
- **The look is part of the rules.** What can be climbed (earth, wood, stalks) looks rough. What cannot (wet bark and stalks, brick, glass, the glazed pot) shines. Soft soil is crumbly with pale bits.
- The order is climb (the spider, in the roots), glide (the moth, on the stump), dig (the mole, at the end of the greenhouse), sun (up through the pot).
- **After any change to the map or to `MOVE`, run the check.** A ledge one tile higher can lock half the garden or open it too early. `node games/undergrowth/tools/check.mjs map` draws the map as text.
- The check tries walks, jumps, climbs, flights and digging from every place the beetle can rest, with the real `move()`. It does not find everything a clever player can do, so "needs glide" means that the check found no way without it.

## Movement

`move()` runs at exactly 60 steps a second and uses no chance, so the check and the game agree. It forgives: a jump counts just after leaving an edge (`late`) and just before landing (`early`). A short press makes a low jump. Holding jump in the air glides, and in warm air (`DRAFTS`) rises.

Water and thorns only bring the beetle back to where it last stood.

## Balance

Found by the check:

| Skills | Ladybirds | Dew |
|---|---|---|
| None | 7 | 55 |
| Climb | 14 | 96 |
| Climb, glide | 21 | 145 |
| All | 30 | 210 |

Played perfectly, by a program that knows the way, the four parts take 12, 25, 32 and 42 seconds. That is a lower limit, not a guess at how long people take. Nobody has been timed.

Shells are earned with ladybirds or dew, hats by bringing the lost things back and by finding the sun.

## Controls

- **Touch:** the left part of the screen is a stick where the thumb lands. The right part, or the Jump button, jumps.
- **Keys:** arrows or WASD, Space, Enter or Z to jump (Up jumps too, from the ground), M for the map, Esc or P for the menu.
- **Controller:** the map is at the end of `main.js`.
- Pulling down on a leaf drops through it. Pressing a lamp on the map travels there.

## Saving

Three players: `localStorage` keys `undergrowth-1` to `-3`, and `undergrowth` for sound and music. It saves every ten seconds of play, at the things that matter and when the page is left. A game goes on from the last lamp.

Stored are ids: of ladybirds, lamps, things, shells, hats, hints, and for a drop of dew its place (`x * 1000 + y`). **Never rename one.** Moving a drop that somebody has found makes it a new one. `seen` is the map uncovered so far, and depends on `W` and `H`. `Sim` checks all of it and drops what it does not know.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- `node games/undergrowth/tools/check.mjs` from the root (about 5 s, on several threads): everything reachable, no skill skipped, a whole game from start to sun, what the map says to do next, broken saves, water.
- With `route` it also writes `tools/route.json`, that whole game as key presses, to play it back in a browser. Do not commit that file.
- `npm run assets` after changing a model, and `npm run publish:undergrowth` after any change. Then play at 375x812, 744x1133, 740x360 and 1280x800.
- In the console `sim`, `world`, `save` and `tick(dt)` are reachable by name.
- Measured: about 300,000 triangles and 400 draw calls.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, mostly by script: the check's whole game played back on the real page, made touches and a made controller.

Not tested: a real iPad or phone (how the stick feels, frame rate, sound), Safari, a real controller, and real children, so neither how hard it is nor how long it lasts is known. Nobody has listened to the sound yet.
