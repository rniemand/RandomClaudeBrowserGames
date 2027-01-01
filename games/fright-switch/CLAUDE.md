# Fright Switch

Circuit puzzles for children of about 8 to 12. Great-Aunt Ohm's haunted house has stopped haunting. The player mends the wiring of 25 rooms, then lets visitors in to be scared.

Built in December 2026 on request ("1 more educational game for kids", topic free). Electricity was chosen because children can try it out and see why something fails.

## Files

- `rooms.js`: the 25 rooms as text maps, with their words, tests and answers. The top explains the format.
- `sim.js`: parts, the board, the electricity, tests, stars and saves. No page or browser features.
- `art.js`: every drawing, as SVG text.
- `sound.js`: the sounds.
- `main.js`: the house, a room, building, the show, dialogs and saving.
- `style.css`: the looks and layouts.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules for a children's game

- No links to other sites, accounts, names, tracking or anything sent anywhere.
- No clock. A wrong try costs one star of three, and a room can be played again for the rest.
- **The physics must be true.** Do not bend it for a puzzle. The text calls voltage "push", and says conductor, insulator, series, parallel and short circuit where they are met.
- The house screen warns against real sockets. Keep that, and only ever use batteries.
- Lit gadgets also move or change shape, and results have a tick or cross, so nothing relies on colour alone.

## What each floor teaches

| Floor | Teaches |
|---|---|
| Hall | A circuit is a closed ring. Switches |
| Kitchen | Conductors and insulators. Where a switch goes. A switch that is closed until used |
| Library | Series, parallel, adding batteries, too much push |
| Bedroom | AND, OR, short circuits, a switch for each ring, a main switch |
| Attic | All of it together |

Four rooms have `guess`: nothing to build, the player says what will work before it is switched on.

## How it works

- **The electricity is worked out properly**: `solve()` finds the voltage at every nail. Wire has a tiny resistance, so every wire has a flow to show. A battery is 1.5 V with 0.05 ohm inside, a gadget 10 ohm.
- Power: under 0.1 of a battery is off, under 0.8 weak, under 1.35 full, above that "Pop!". More than 3 A from a battery is a short circuit.
- The wall always shows what flows now, so children can try things. **Let them in!** runs the tests of the room one after another, and says what went wrong.
- Any wiring that passes the tests counts, not only `answer`.
- Help first gives a hint. After that, each press puts one piece right, which costs a star.
- The two first unfinished rooms are open, so nobody is stuck at one.
- The Workshop has every part without limit.

## Adding a room

Add it to `ROOMS` and keep five to a floor. The check insists that the answer works and has no piece too many, that the room is not solved from the start, and that no gadget or switch occurs twice (tests name them by letter).

## Controls

- **Mouse and touch:** draw wire from nail to nail, or press a gap. A press takes your own piece off. A battery first turns round. A switch opens and closes, and comes off with the third press.
- **Keys:** Tab goes through the gaps and parts, Enter or Space presses.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `fright-switch-1` to `fright-switch-3` in localStorage, one for each player, through `SaveSlot`. `fright-switch-player` holds who played last.
- `loadSave()` checks every field: stars for each room id, the workshop as rows of text, and the sound. `takeStars()` merges stars from another tab.
- Room ids and the letters of parts are stored, so never rename them.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing rooms or rules: `node games/fright-switch/tools/check.mjs` from the root (a second). It solves every room, tries known circuits, checks on 1,500 random boards that no electricity gets lost, and loads damaged saves.
- `npm run publish:fright-switch` builds `dist/fright-switch/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors.

## Status

Complete. Played in the app's built-in browser (Chromium) at those four sizes, mostly with scripted presses.

Not tested: a real phone or iPad, other browsers, a screen reader, reduced motion, how the sounds sound, and the game with a child.
