# Hexwright

Turn-based tactics. Three witches defend a village on a board of 37 hexes for seven nights. Creatures show every blow before they strike, so the player wins by shoving them into wells, hedges and each other. A run should take about 20 minutes (an estimate).

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `sim.js`: hexes, witches, spells, creatures, nights, offers, wishes, moons and saves. No drawing or browser features.
- `solver.js`: `solve()` finds a way through a turn, and `plan()` moves the creatures and uses it. Generators, so that the page can spread the work over frames.
- `models.js`: the land, and the models the game takes from the library for what stands on it.
- `world.js`: everything 3D, and the life marks over it (`World`). Plays events back. Never changes the game.
- `sound.js`: synthesised effects.
- `main.js`: input, panel, saving, main loop.
- `tools/balance.mjs`: tests each rule, checks that every turn can be saved, and plays runs at several skills.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `actors/hedge-witches`, `buildings/hex-hamlet`, with the kit `hexwright`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, so top-level names must not clash. **Two functions with the same name do not cause an error: the later one silently wins.** The check looks for this.

## The promise

**Every turn can be saved without losing a house or a witch.** The title screen and the help say so, and the check fails if one turn breaks it.

- `plan()` tries up to 12 ways for the creatures to move. It takes the first that can be saved and needs at least two witches (one on the very first turn), or else the hardest it found.
- If none can be saved, a creature loses its nerve and does not aim: about 1 turn in 25, up to 1 in 12 at the hardest moon.
- Anything new that happens between `plan()` and the blows must be known to `forecast()`, or the promise breaks.
- The crow plays one of these ways, once a night, from the start of the turn.

## Features

- **A turn:** each witch flies once, then casts one spell. Casting ends her turn. Taking back is unlimited until the turn ends, as nothing is left to chance.
- **Blows** land in the order of the numbers over the creatures. They keep their direction when the creature is moved.
- **Shoving:** wells swallow all but fliers, hedges do 2 harm, a bump does 1 harm to both. The board's edge just stops things. Spells never harm a house directly.
- **Burrows** open after the blows. Anything standing on one takes 1 harm and keeps it shut.
- **Forecast:** marks always show the board as it will be after all blows. Hovering over a lit hex shows it for that move.
- **Nights** last four turns. Night 4 brings the Stag and night 7 the Hollow Oak. Bosses need not be beaten.
- **Candles** are the village's life: one goes out for each house lost. They last the whole run.
- **Mornings:** one of four offers (a spell, a sharper spell, flight, life or candles), or two if the night's wish was granted.
- **Witches** (`WITCHES`): six. `need` is the night to reach, where 8 means a win.
- **Moons** (`MOONS`): 0 to 5, adding up. A win opens the next.

Controls: tap or click. Keys: 1–3 witches, Q W E spells, arrows and Space for hexes, Z, C, Enter, M, Esc.

## How a turn is shown

The rules settle everything at once and push events, which `World.play()` shows one by one. `finishTurn()` works on a copy of the run and stores it only when the creatures have planned, so closing the page half way leaves the turn as it was. The end of a night or run is stored before it is shown. A tap during playback speeds it up.

## Balance

Share of 40 runs won (20 for perfect play), with the first three witches, from the check:

| Player | Moon | Won |
|---|---|---|
| Careless: looks at 6 moves for each spell | 0 | 0% |
| Casual: 25 moves | 0 | 10% |
| Steady: 120 moves | 0 | 80% |
| Keen: every move, but never plans two spells together | 0 | 98% |
| Keen | 1 / 3 / 4 / 5 | 85% / 57% / 45% / 43% |
| Perfect play | 0 and 5 | 100% |

With 40 runs a result can move by about 15 points. Other trios do about as well as the first.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `hexwright-save`: `{ version, sound, helped, moon, trio, reached, moons, runs, wins, felled, best, run }`. `best` is nights held for each moon. `run` is null when none is in progress.
- `run` holds the seed, the coven, the board and the boards to take back. Chance always comes from the seed, night and turn, so reloading changes nothing.
- `loadRun()` returns null for an impossible run. **Renaming or removing a spell, witch, creature or wish can drop a run in progress.** Records stay.
- An unreadable save, or one with a bad `run`, is copied to `hexwright-save-damaged`.
- What other tabs stored is read first. The run in progress is simply the last one written.

## Checking changes

- `node games/hexwright/tools/balance.mjs` from the repo root, just under a minute on all but two cores. The argument is runs per player (40 by default). With `12` it takes about 16 s, tests all the rules and skips the limits on difficulty. `VERBOSE=1` adds wishes and offers.
- In the console, `run`, `world` and `save` are reachable by name, and `tick(1 / 30)` advances by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.**
- `copyBoard()` lists every field by hand, for speed. A new field on a unit or board must be added there, in `makeUnit()` and in `loadRun()`.
- `ground`, `mounds`, `used` and `aim` are shared between copies of a board. Replace them, never change them in place.
- Changing `solver.js`, `layOut()` or `shared/random.js` changes how a seed plays out.
- A new spell needs an entry in `SPELLS` and handling in `cast()`, and in `minds()` if it cannot be used on everything. Keep its text to 100 letters. A new creature needs one in `FOES`, `CREATURES` and `MARK_AT`.
- Python's test server lets the browser keep old scripts. Reload without the cache after a change.
- A hidden browser pane draws a few frames a second, so do not judge speed from one.

## Status

Complete. In the built-in browser a script pressing the real controls won a whole run across phone, landscape phone and desktop sizes, with moves mostly chosen by the solver and time advanced by hand. A first turn by real mouse, a lost run, keys, taking back, reloading mid-turn, the crow and damaged saves were tried too.

- **No person has played it.** How it feels, how hard it is for people and how long a run takes are unknown.
- Not tested: a real phone, slow devices, how it sounds, reduced motion, browsers other than Chromium, the published file opened from disk.
