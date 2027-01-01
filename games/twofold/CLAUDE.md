# Twofold

Classic 2048: slide all tiles on a 4×4 grid, equal ones merge, make 2048. The tiles are folded coloured paper on a green cutting mat.

Built in December 2026 on request. The rules are deliberately the well-known ones, with no extra modes.

## Files

- `sim.js`: rules and loading of saves. No page or browser features.
- `main.js`: drawing, keys, swipes and drags, dialogs, saving.
- `style.css`: all the looks, including the slide, the colours (`.v2` to `.v1024`, `.big` from 2048 on) and the layouts.
- `tools/check.mjs`: checks of the rules and saves.

From `shared/` it uses `save.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `random.js` and `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Features

- A tile merges at most once per move, and the pair nearest the wall goes first. A move that changes nothing adds no tile.
- New tiles are 2, or 4 one time in ten.
- Making 2048 asks once whether to keep going. The game ends when no move is left.
- **Keys:** arrows or WASD (by position, so they work on other keyboard layouts), N for a new game. Holding a key makes one move only.
- **Swipe or drag** anywhere outside the buttons: one move per press, as soon as it has gone 24 pixels.
- A new game asks first if there is something to lose. The safe answer has the focus.

`draw()` rebuilds all tiles after every move. Before that, `move()` slides the old ones for `SLIDE_MS`, which must match the transition in `style.css`. The next move does not wait: it finishes the last one at once.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `twofold-save` in localStorage, through `SaveSlot`: `{ version, best, game: { cells, score } }`. `cells` is 16 numbers row by row, 0 for empty. Saved at every move.
- `loadGame()` checks everything, also that the score is possible for those tiles. A bad game is copied to `twofold-save-damaged` and a new one starts. The best score stays if it is a whole number.
- Whether 2048 was reached is not stored: the board shows it.
- When another tab saves, this one loads what it saved.

When testing in a browser, remove only this game's two keys. All games at the same address share localStorage.

## Checks

- After changing the rules: `node games/twofold/tools/check.mjs` from the root (under a second).
- `npm run publish:twofold` builds `dist/twofold/index.html` in the repo root.
- Then play it at 1280×800, 375×812 and 740×360 and look for console errors.

## Status

Complete. Checked in the app's built-in browser (Chromium) at all three sizes: keys, mouse drag, scripted touch swipes, winning and playing on, losing, reloading and a damaged save.

Not tested: a real phone, browsers other than Chromium, a screen reader, two tabs at once, reduced motion, and full or blocked storage.
