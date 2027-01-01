# Do As I Say

Coding puzzles for children of about 8 to 12. Rusty, a robot butler, does exactly what the program says. The player builds the program from blocks, says go, and watches each block light up as Rusty does it.

Built in December 2026 on request ("1 more kids game same age group"). Coding was chosen because the other children's games cover numbers, electricity and spelling.

## Files

- `levels.js`: the five chapters, the 30 jobs as text maps with their answers, what Rusty says, and the hats. The top explains the format.
- `sim.js`: programs as blocks and as text, rooms, running, help, stars and saves. No page or browser features.
- `art.js`: every drawing, as SVG text, seen from above.
- `sound.js`: the sounds.
- `main.js`: the jobs, the program, the show, hats, input and saving.
- `style.css`: the looks and layouts.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules for a children's game

- No links to other sites, accounts, names, tracking or anything sent anywhere.
- No clock, and a wrong try costs nothing. Rusty's mishaps should be funny, and say what went wrong.
- Rugs differ in shape and pattern as well as colour.

## What each chapter teaches

| Chapter | Teaches |
|---|---|
| One thing at a time | Steps in order, and turning from the robot's point of view |
| Again, again | Loops, and a loop in a loop |
| New tricks | Functions |
| Until | "Repeat until there is a wall": one program that must work in two rooms |
| Only if | Conditions |

## How it works

- `run()` works out the whole run at once and gives a list of steps. The page then plays it.
- A run ends the moment that everything in the room is done, so a loop may be too long.
- Doing it where there is nothing is harmless. Doing it to a sleeping baby ends the run.
- `room` limits the blocks, so that long jobs need a loop or a trick. The check insists on that in chapters 2 and 3.
- A trick may use itself. That is a loop without a loop block, and it is allowed. After 300 blocks the run ends as "dizzy".
- Stars: three for as few blocks as the answer has, two for up to two more, else one. Being shown a block costs one. A wrong try costs none.
- Help first gives a hint. After that, each press keeps what matches the answer from the start and adds its next block.
- The two first unfinished jobs are open, so nobody is stuck at one.
- Stars bring hats.

## Adding a job

Add it to `LEVELS` and keep six to a chapter. The check runs the answer in every room and searches all programs of up to four blocks for one that is shorter than the answer. It cannot find longer shortcuts, or ones with a trick. A player who finds one gets three stars and is told so.

## Controls

- **Mouse and touch:** a press on a block below adds it at the purple mark. A press on a block in the program puts the mark behind it, or inside it if it holds others. The small arrow at the end of a loop puts the mark after the loop.
- **Keys:** arrows add forward, left, right and (down) do it. Backspace takes the last one off. Tab and Enter work too.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `do-as-i-say-1` to `do-as-i-say-3` in localStorage, one for each player, through `SaveSlot`. `do-as-i-say-player` holds who played last.
- `loadSave()` checks every field: stars and the last program for each job, the hat, sound and speed. A program that no longer fits its job is dropped. `takeSave()` merges another tab.
- Job ids, the letters of blocks and the names of hats are stored, so never rename them.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing jobs or rules: `node games/do-as-i-say/tools/check.mjs` from the root (a few seconds).
- `npm run publish:do-as-i-say` builds `dist/do-as-i-say/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors.

## Status

Complete. Played in the app's built-in browser (Chromium) at those four sizes, mostly with scripted presses.

Not tested: a real phone or iPad, other browsers, a screen reader, reduced motion, how the sounds sound, and the game with a child.
