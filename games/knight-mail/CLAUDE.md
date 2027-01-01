# Knight Mail

A side-view endless runner with close combat. A knight carries the post along a road at night: jump, slide and strike, choose roads at signposts, duel Sir Render, and buy kit between runs.

Built in December 2026 on request: "a simple endless runner with some basic combat elements and an upgrade system". Names, art, texts and sounds are original. It should stay different from Crabwise: one runner, timing and close combat, no crowd and no shooting.

## Files

- `sim.js`: rules, patterns, roads, the duel, kit, and `Pilot`, which plays by itself (behind the title, and in the check). No page, drawing or sound. Every number to balance is in it.
- `world.js`: `World` draws a `Run` on a flat canvas, all from simple shapes. It never changes the run.
- `sound.js`: the sounds and a small tune. `main.js`: input, hints, dialogs, shop, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals. `run.step()` pushes to `run.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **Colour tells the answer.** Everything dangerous has the colour of the move that beats it, and so do the buttons (`by` in `THINGS`, `HUE` in `world.js`): blue jump, yellow slide, red strike. Keep to this for anything new, with a shape of its own too.
- **Four foes, four answers** (`THINGS`): footpad (strike), shield bearer (strikes bounce off; dive on his head, or jump over), ogre (slide between his legs), archer (strike the arrow back at him).
- **Slide in the air is a dive.** Landing on a foe bounces the knight up again, so shields can be chained.
- **First Class:** a strike, dive or slide at the last moment. Double stamps, and twice the streak. This is the skill to master.
- **Streak:** raises what stamps are worth (`timesAt`), and gives a heart back every 20. Getting hurt ends it.
- **Letterboxes** are optional and never hurt.
- **Signposts:** the lower road is easier, the upper one needs a jump and pays more (`ROADS`).
- **Sir Render** comes at the end of the second road and every third one after it (`DUEL`). From the third duel on he sometimes changes his stroke halfway.
- **Kit** (`KIT`) changes how a run plays. Two pieces can be worn at once, three with the third pocket. `EXTRAS` are always on.
- **Hints:** the first time something new comes, the game slows down until something is pressed (`HINTS` in `main.js`).

## Patterns

`PATTERNS` are written in seconds, not metres, so they stay equally fair as the knight speeds up. The check proves that every pattern followed by every other can be passed unhurt, without kit, at three speeds and with the shortest gap (`MIN_GAP`). It presses at most once every 0.1 s, in time with a fixed beat, so it finds only ways that leave some room. **Run it after changing any number in `MOVE`, `THINGS`, `ARROW` or `PATTERNS`.**

## Balance

Median run of simulated players without kit: beginner about 100 m, casual 250 m (45 s), good 700 m, expert 1,900 m. A casual one buys everything in about 45 runs and 45 minutes. They only imitate people by mistiming and missing moves; real people have not been measured.

- The buckler helps most. Return to sender helps good players.
- The simulated players hardly use the heels, feather, boots and hourglass, so the check shows that these work, not what they are worth.
- Greased greaves must not work on shields: with that, sliding answered nearly everything and experts got three times as far.

## Controls

- **Touch:** three buttons, or swipe up, swipe down and tap. One finger can swipe up and then down.
- **Mouse:** click strikes, right-click jumps, scrolling down slides. The buttons work too.
- **Keys:** arrow up, W or Space; arrow down or S; arrow right, D or X; Esc or P pauses.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `knight-mail`: sound, `earned` (all stamps ever earned), best distance, runs, what is owned and worn, and the hints already seen.

- **What is left to spend is `earned` minus the current prices of what is owned.** So changing a price changes every player's purse. It never goes below zero.
- Kit is stored by id: do not rename one.
- Stamps are stored at the end of a run, and when the page is hidden or closed during one. The run itself is not saved.
- Every value is checked when read.

When testing in a browser, remove only this game's key. All games at the same address share localStorage. The page saves as it closes, so remove the key from another page.

## Checks

- `node games/knight-mail/tools/balance.mjs` from the root (about 3 s): the patterns, every piece of kit, and kinds of player. A number after it sets the runs for each.
- `npm run publish:knight-mail`, then play at 375×812, 744×1133, 740×360 and desktop size.
- In the console `run`, `save`, `world` and `tick(dt)` are reachable by name. `new Run({ course: ['shield', 'ogre'] })` makes a run of chosen patterns.
- Measured: about 0.4 ms of script a frame at 1280×720.

## Status

Complete. Played in the app's built-in browser (Chromium) at the four sizes above, mostly by script.

Not tested: a real phone or iPad (touch feel, frame rate, sound), Safari, how the sound and tune come across, and how hard it is for real people.
