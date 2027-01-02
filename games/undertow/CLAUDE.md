# Undertow

A roguelike dice battler in a small submarine. Each die is a member of the crew. Every turn they roll, and the player puts them to work at the boat's stations to attack, brace or make air. A dive is three zones of five stops, the last stop of each being a boss, and takes roughly 15 to 25 minutes (an estimate).

It came from `IDEAS.md`: something turn-based, to balance a collection full of incrementals. Its theme, names and art are original; keep it that way.

## Files

- `sim.js`: rules and balance, no drawing or browser features. `Game.s` is a whole dive as plain data. `describe()` gives the words for anything that can be chosen.
- `models.js`: `buildBoat()` and `buildMonster()`, from the library. `chain()` there makes anything that bends.
- `world.js`: everything 3D (`World`): waters, scenery for each zone, bubbles, shots, and `project()` for placing HTML over the scene. Never changes the game.
- `sound.js`: synthesised effects.
- `main.js`: input, the panel, playing events back, saving, main loop.
- `tools/balance.mjs`: simulated players.

These are classic scripts sharing globals, so top-level names must not clash.

The code and the player use the same words, except: `breach` is "bleed", `daze` is weakening from the Shock coil, `flood` is "leak", `charms` are "keepsakes", `foul` is "tangled".

## Features

- **Crew** (`CREW`): 8 kinds of die with their own faces. Two have a `perk` that works when the die is used. At most 7 crew.
- **Stations** (`STATIONS`): 21, each with numbers before (`base`) and after (`up`) an overhaul. A boat holds 7; taking an eighth means swapping one out. Tools hand the die back.
- **Keepsakes** (`CHARMS`): 16, from rough fights, wrecks and bosses. Each is checked by name with `has()` where it applies.
- **Creatures** (`FOES`): 12 and 3 bosses. `turns` is a fixed routine, always shown before it happens. `shell` takes a little off each hit, `sting` hurts the boat when hit.
- **Air** is the clock: every turn uses `breath`, more in deeper zones. An empty tank costs hull. It is what stops a player hiding behind brace.
- **Ways down** (`chart()`): one fight is always offered, or an air pocket at the stop before the boss.
- **Boats** (`BOATS`): three. The second opens after the first boss, the third after the second.
- **Ranks** (`RANKS`): 0 to 5, adding up. Winning opens the next for that boat only.

Controls: tap a die then a station, or drag it there. Keys: 1–9 (die or choice), Q W E T Y U I (stations), R (reroll), Enter (end turn), A (aim), M (sound), Esc.

## How a turn is shown

The rules settle a whole turn at once and push `events`, each with a `now` copy of the numbers. `perform()` queues them, and `pump()` shows them one at a time with the gaps in `PAUSE`. The dive is stored before playback starts, so closing the page mid-turn loses nothing.

`hurry()` shows everything still queued. A tap while creatures are moving only does that, so that a hasty second tap cannot end the next turn.

## Rules and balance

- The help dialog repeats some rules (one reroll, five stops, three zones). Station texts are built from the numbers, so they follow by themselves.
- Results from `balance.mjs 200`, as the share of dives won:

| Player | Boat | Rank | Won |
|---|---|---|---|
| Careless: ignores what is coming, chooses at random | Dogfish | 0 | 1% |
| Casual: a few ideas a turn, chooses at random | Dogfish | 0 | 22% |
| Keen: weighs up 70 ways to play each turn | Dogfish | 0 | 75% |
| Keen | Cuttle | 0 | 72% |
| Keen | Marigold | 0 | 88% |
| Keen | Dogfish | 3 | 37% |
| Keen | Dogfish | 5 | 25% |

- Marigold is the easiest for a keen player, but her thin hull is less forgiving of mistakes.
- With `VERBOSE=1`, a station seen in many wins is not always strong: rare ones are often picked by players already doing well.

## Controls

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Chance stays in `sim.js`, because where it has got to is part of the save.

Its models are in the library, `shared/assets/`: `actors/deep-monsters`, `nature/sea-bed`, `vehicles/submarines`, with the kit `undertow`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `undertow-save`: `{ version, sound, boat, rank, ranks, reached, deepest, dives, wins, helped, run }`. `run` is `Game.s` and is null when no dive is in progress. It includes the random seed, so reloading cannot change a roll.
- `Game.load()` returns null for an impossible dive. **Renaming or removing a station, crew, keepsake, boat or creature, or shortening a creature's `turns`, can drop a dive in progress.** Records stay.
- An unreadable save, or one with a bad `run`, is copied to `undertow-save-damaged`.
- `store()` first merges records written by other tabs. The dive in progress is simply the last one written.

## Checking changes

- `node games/undertow/tools/balance.mjs` from the repo root, about 10 s. The argument is dives per player (100 by default). `VERBOSE=1` adds results by station, keepsake and fight. It fails on bad numbers, a dive that never ends or a save that does not load again.
- With 100 dives a result can move by about 10 points. Use 200 before trusting a small difference.
- In the browser console, top-level `game`, `world` and `save` are reachable by name, and `tick(1 / 30)` advances the game by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.** The published file is 640 KB.
- A new creature needs an entry in `FOES`, one in `MONSTERS` and a place in `FIGHTS`. A new intent needs handling in `act()`, `planChips()` and `planWords()`.
- On phones every station card has the same fixed height, and a die's result replaces its text, so nothing moves under a finger. Keep station texts to about 55 characters.
- A die's `v` can differ from its rolled face after a tool, so `turnDie()` redraws the front face.
- A hidden browser pane throttles frames, so do not judge speed from one.

## Status

Complete. Tested in the built-in browser at desktop, phone and landscape phone sizes. A script pressing the real buttons played four dives: one ordinary loss, and one win with each boat, with the hull topped up so that it reached the end. Reloading mid-fight, a damaged save and the published file from a local server were also checked.

- Not tested: a real phone, a full dive by hand, how it sounds, the reduced-motion setting, the published file opened from disk.
- Weak spot: with seven stations on a phone on its side, the panel has to be scrolled to reach the dice.
