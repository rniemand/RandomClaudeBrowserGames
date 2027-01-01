# All Ships

One pinball table: a lighthouse in a gale. Ships call the light, each needs certain shots before it can come home, and the sky turns from storm to dawn as they do. Fog-grey page, storm-blue table, red, white and signal yellow.

Built in December 2026. The user picked pinball from a short list and left the design open.

## Files

- `sim.js`: the table (`WALLS`, `BUOYS`, `RAILS` and so on), the physics and the rules. No drawing or browser features. `Game` is one game of three balls.
- `art.js`: `Art` draws it all on the canvas. Scenery and wire rails are drawn once to layers of their own, again when the size or the number of ships home changes. `drawShip()` is also used for the list at the side.
- `sound.js`: synthesised effects.
- `main.js`: input, the board, dialogs, saving, main loop. `advance(seconds)` moves the game on by hand, for tests.
- `tools/balance.mjs`: checks the table and the rules, then simulated players.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash. The game pushes to `game.events`, and `hear()` in `main.js` turns them into sound, light and news.

## Features

- **Ships** (`SHIPS`, 8): one calls at a time and wants its shots before its time runs out. What it wants is lit yellow. A ship that runs out of time can call again. The first calls by itself, later ones when the ball enters the door. The clock stops while no ball is in play, and a task carries over to the next ball.
- **Lifeboat:** clear the three rocks, then the door sends out a second ball. The rails pay jackpots until one ball is left.
- **All Ships:** after every fourth ship the door starts three balls, and every long shot pays.
- **Long shots:** round the outside (`west`, `east`) and the two wire rails (`stairs`, `slipway`). Within 5 seconds of each other they make a combo, up to ×5.
- **LAMP** lanes raise the end-of-ball bonus, up to ×6. Flippers move the lit letters. The flashing one is the skill shot, and how long the launch was held decides which lane the ball reaches.
- **HORN** targets light both breakwaters, which throw a ball back out of the outer lanes once each. Both are lit at the start of a ball.
- Ball saver for 12 seconds after a launch, longer with more balls. Extra ball at the third ship. The fourth nudge within a few seconds tilts.

## Controls

| | Keys | Mouse | Touch |
|---|---|---|---|
| Flippers | ← → or A D (also Z and /) | Left and right button, anywhere | Left and right half of the screen |
| Launch | Hold Space, ↓ or Enter | Hold a button | Hold anywhere |
| Nudge | Space, ↑ or W | Wheel | Tap the top third of the table |

Esc or P pauses, M is sound. The mouse's position never matters, so it cannot work against the keys. Shift is left out on purpose: pressing it five times opens Sticky Keys on Windows. Losing the window's focus lets go of everything, and hiding the page pauses.

In a low window (740×360) the table is drawn larger than fits and follows the lowest ball.

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Physics

- 600 steps a second, so a ball at top speed moves less than a third of its radius a step and cannot pass through a wall.
- A flipper speeds up during its stroke. The ball stays on it for a while, so where it was hit decides where it goes: near the pivot for the door, further out for the rails, near the tip for the outside. With a flipper at full speed at once, all shots go nearly the same way.
- `way` on a wall makes it one-way: the gate of the launch lane, and the rocks, which let a ball through from above.
- Balls on a wire rail move along a line in one dimension, and roll back if too slow.
- A ball that rests anywhere but on a raised flipper for 4 seconds gets a push (`unstick()`). Hardly any ball needs it.
- **Moving a wall by a few units can close a gap** (a ball is 22 wide) or make a shot impossible. Run the check after any change to the table.

## Balance

From `balance.mjs`, 160 games each. The players only flip at a ball that comes near; they never catch it or nudge.

| Player | Middle score | Game | Ships a game |
|---|---|---|---|
| Beginner | 70,000 | 2.2 min | 0.7 |
| Regular | 131,000 | 3.2 min | 1.6 |
| Keeper | 356,000 | 5.2 min | 4.6 |

## Saving

- Key `all-ships-save` in localStorage, through `SaveSlot`: `{ version, sound, scores, home }`. `scores` holds the best five as `{ score, ships, at }`, `home` how often each ship was brought home, by id. Saved when a ship comes home, a game ends or the sound is changed.
- `takeResults()` checks every value and drops bad ones. It also merges what another tab stored: scores are joined, tallies take the higher number.
- **Do not rename the ids in `SHIPS`.** Unknown ids are dropped.
- **A game in progress is not saved.** Reloading loses it.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing the rules or the table: `node games/all-ships/tools/balance.mjs` from the root (under 40 seconds). It lets go of 1,500 balls to find places where they get stuck, launches at every strength, lists which shots each flipper can make, and fails if one is impossible or a good player never brings some ship home. A number sets the games per player.
- `npm run publish:all-ships` builds `dist/all-ships/index.html` in the repo root.
- Then play it at 1280×800, 375×812 and 740×360 and look for console errors.

## Status

Complete. Checked in the app's built-in browser (Chromium), partly by script and with screenshots: all three sizes, a whole game by scripted key presses, mouse buttons and wheel, simulated touch with two fingers, both kinds of multiball, tilt, pausing, the end of a game, bad values in a save, and the published file.

Not tested:

- Whether a person finds it fun, and how hard it is by hand
- How it sounds
- A real phone, and browsers other than Chromium
- Reduced motion, two tabs, and full or blocked storage
