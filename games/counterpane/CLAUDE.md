# Counterpane

Tower defense on a patchwork quilt. Bad dreams march from the foot of the bed to the pillow, and the player sets out bedside things to stop them. Each of the 24 waves is 20 minutes of the night, and holding out until 6 am wins. A run takes about 12 minutes at normal speed, plus building time.

The request was for a game with the mechanics of classic tower defense games. The theme, names and art here are original; keep it that way.

## Files

- `sim.js`: rules and balance, no drawing or browser features. `Game` is one night on one quilt.
- `models.js`: `THINGS` (what the player builds), `DREAMS` (what comes along the path), the sleeper, cat and book, from the library, and the colours of each kind. Models stand on y = 0, are a little under one patch wide and face +x.
- `world.js`: everything 3D (`World`): the quilt's printed cloth, camera, crowds, effects, `pick()` for the patch under a pointer, and `pictures()`, which renders the images used on buttons. Reads a `Game` and never changes it.
- `sound.js`: synthesised effects.
- `main.js`: input, dock, dialogs, saving, main loop.
- `tools/balance.mjs`: simulated players.

These are classic scripts sharing globals, so top-level names must not clash. `game.step()` pushes to `game.events`, and `hear()` in `main.js` turns them into visuals and sound.

The code says tower, foe and wave. The player reads "thing", "dream" and "wave", with "winks" for lives and "buttons" for money.

## Features

- **Things** (`FORMS`, `SHOP`): Pincushion (pins, no element), Night-light (beam), Music box (slows everything near) and Teapot (splashes). Each has a second level, then a choice of finished forms, then an Heirloom version of that form. `next` holds the upgrade tree.
- **Elements** (`ELEMENTS`): Light beats Gloom, Warmth beats Chill, Hush beats Din, for double damage. Each does half to one other kind.
- **Blends:** Candelabra, Star mobile and Cocoa mug have two elements, so they are strong against two kinds and weak against the third. One can only be made while something else on the quilt has the added element (`missing()`).
- **Dreams** (`FOES`): What-ifs break into smaller ones twice, Shivers cannot be slowed, Moths fly straight to the pillow, and Knots take a fixed amount off every hit. Three bosses: one sheds Frets, one hurries others along, one changes its kind.
- **Quilts** (`QUILTS`): three, each opened by winning the one before. Nine Patch (`drip`) hands out the four things one at a time.
- **Money:** pay per dream and per wave, interest on unspent buttons, and a bonus for starting a wave early. New things can be returned for their full price until the next wave starts.
- **Sleep in:** after a win, waves go on without end for a record (`waveGroups()` past `LAST_WAVE`).
- Before a wave with a dream the player has not met, a card explains it. Tapping a picture in the preview shows it again.

Controls: pick a thing then a patch, or a patch then a thing. With a finger, slide to the right patch and lift. Keys: 1–4, arrows and Enter, Space (start), F (speed), T (aim), X (sell), P (menu), M (sound), Esc; hold Shift to place several.

## Rules and balance

- All numbers are in `sim.js`. Health grows by `HP_GROWTH` a wave, armour more slowly, and each quilt has a `tough` factor.
- The help dialog in `index.html` repeats some numbers (winks, waves, interest), and so do some `text` fields in `sim.js`. Change them together.
- Results from `balance.mjs 20`, as the share of games won:

| Player | Nine Patch | Log Cabin | Flying Geese |
|---|---|---|---|
| Careless: ignores elements, any spot | 60% | 30% | 25% |
| Casual: looks one wave ahead | 95% | 40% | 50% |
| Keen: looks four waves ahead, best spots | 100% | 100% | 70% |
| Only one kind of thing, any of the four | 0% | 0% | 0% |

- Leaving out any one blend still wins 90% or more on the first two quilts for a keen player, so none is required.
- The Night Mare in the last wave takes all 30 winks if it gets through. That is on purpose: with a smaller loss, players using a single thing could win by leaking it.
- Median results are close to all winks or none, so few simulated games end in between.

## Controls

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `random.js` and `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/bad-dreams`, `scenery/bedstead`, `things/bedside-things`, with the kit `counterpane`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `counterpane-save`: `{ version, sound, speed, stars, best, seen, run }`. `run` comes from `Game.save()` and is null when no night is in progress.
- A night is stored only between waves. Leaving during a wave goes back to before it started. Losing or giving up clears `run`; stars and records stay.
- `Game.load()` returns null for an impossible night, including a thing on the path or off the quilt; less important fields fall back to defaults. **Renaming a form or quilt, or changing a quilt's `routes` or `blocked` patches, can therefore drop a saved night.**
- An unreadable save, or one with a bad `run`, is copied to `counterpane-save-damaged`.
- `store()` first merges stars and records written by other tabs. The night in progress is simply the last one written.
- There is no export, import or full reset.

## Checking changes

- `node games/counterpane/tools/balance.mjs` from the repo root, about 10 s. The argument is games per player and quilt (20 by default). `VERBOSE=1` adds what was built and where winks were lost. It fails on bad numbers, a wave that never ends or a save that does not load again.
- With 20 games a result can move by 10 points or more. Use 40, about 20 s, before trusting a small difference.
- In the browser console, top-level `game`, `world` and `save` are reachable by name, and `tick(1 / 30)` advances the game by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.** The published file is 646 KB.
- A new form needs an entry in `THINGS`, and a new dream one in `DREAMS`. Heirloom forms are generated (id ending in `+`) and reuse the model named by `look`.
- The game always steps by `TICK`, as the balance check does. `draw()` smooths between steps with `alpha`.
- On tall screens the camera turns so the pillow is at the top (`world.tall`), and the arrow keys turn with it.
- The dock is redrawn only when the list of values in `drawDock()` changes. Anything new it shows must be added there.
- `update()` skips a value it has already written, so do not change those elements in any other way.
- A hidden browser pane throttles frames, so do not judge speed from one.

## Status

Complete. Its building session tested it in the built-in browser at desktop size, phone size and a phone on its side. A script calling the game's own control functions won the first quilt, then slept in until it lost. The other two quilts ran to a win only with unlimited money. Quilt difficulty was retuned slightly after the first of these. Damaged saves and the published file, from a local server, were also checked.

- Not tested: a real phone, a full run by hand, the browser's own reduced-motion setting (only its flag in the code), how it sounds, the published file opened from disk.
- Weak spot: patches are about 38 pixels wide on a small phone.
