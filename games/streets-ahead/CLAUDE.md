# Streets Ahead

A puzzle game against the clock, in the manner of the old Windows game Pipe Dream. A brass band marches out of the town hall, and the player lays the streets in front of it, one piece at a time, in the order they come.

Built in December 2026 on request ("similar to the old Windows Pipe Dream game"). Theme, title, art, maps and music are its own: keep it that way, and do not mention the old game on screen.

## Files

- `sim.js`: pieces, board, the parade, points, stored games. No page or browser features.
- `levels.js`: the 24 towns of the season, and `makeTown()` for the daily and tour towns. The top explains the maps.
- `player.js`: a simulated player. The page needs it too: a made-up town is only used if this player won it.
- `art.js`: every drawing on the canvases. `View` turns the board.
- `sound.js`: effects and the march.
- `main.js`: first screen, playing, drawing the board, dialogs, saving.
- `style.css`: looks and layouts.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules

- The next piece goes on any open cell. Five are shown. Every 14 pieces hold each of the seven kinds twice, so none stays away for long.
- **A town deals the same pieces every time**, so it can be learned, and shown to be winnable.
- Nothing moves before the first piece is laid. Then the parade waits for the head start, and walks until its street ends. Enough streets walked is a win.
- Laying on a street that nobody has walked digs it up: -50 points, and 1.2 s without laying (relaxed: two turns). A cell pressed meanwhile is laid when the digging ends.
- **Quick march** cannot be stopped. Each street walked in it gives 50 points more, so the best moment is with many streets ready. Pressed too early to win, it asks for a second press.
- Points are in `POINTS`. Three stars come from points alone (`starMarks`).
- **On the clock** the parade never stops. **Take your time** (`turns`) moves it one street for every `per` pieces laid, so there is no hurry.

| Piece | What it does |
|---|---|
| Crossing | Counts as a street each way, with 300 points for the second |
| Square | Takes as long as three streets to walk. Always there from the start |
| One-way street | Only works along its arrow |
| Cobbled street | There from the start, cannot be dug up |
| Gates | Two ends of a row or column with the same letter are joined |
| Bandstand | The parade must end there, after enough streets |
| Crowd | 200 points for passing. The cell can be built on |

**Ways to play:** the season (24 towns in 6 parts, the first two not yet won are open), today's parade (Monday easiest, Sunday hardest), and the tour (made-up towns that get harder until one is lost).

## How it works

- `Game.step()` is one tick, 60 a second. Distances are whole numbers, 1200 to a street.
- **The log of moves is the whole game.** `resume()` plays it again, which is how a stored game loads and how the check proves a win. So the rules must never use `Math.random`, the time of day or the page.
- In the relaxed pace `settle()` lets the parade finish its walk before every move. Without that, a quick player would get a different game.
- The board is always 9 by 7 in the rules. On a tall screen the page swaps across and down (`View.side`), pieces too, so that cells stay big enough for a finger: 45 pixels at 740x360, 46 at 375x812. Directions in text must go through `view.turn()`.
- The page marks where the next street belongs, the way ahead with arrows, and a dead end with a cross. Walked streets are yellow and full of people.

**Changing `sim.js`, `player.js`, `makeTown()`, `sketch()` or `STEPS` can change the daily and tour towns, past ones too.** The check pins four of them. Update the pins only on purpose.

## Balance

From `balance.mjs 20`, over the 24 towns of the season: games won in percent, as the average and the range between towns, then the average of games with three stars.

| Player | On the clock | Relaxed |
|---|---|---|
| Beginner, sees one piece, 2.8 s each | 38 (0 to 85), 0 | 70 (50 to 90), 5 |
| Casual, sees three, 1.8 s | 88 (60 to 100), 23 | 80 (60 to 100), 22 |
| Good, sees five, 1.25 s | 95 (75 to 100), 78 | 85 (50 to 100), 58 |
| Expert, sees five, 0.8 s | 96 (65 to 100), 91 | 81 (60 to 100), 70 |

The expert wants many more streets than needed, so it risks more and does not always win more. The relaxed pace helps beginners a lot, but is no easier for good players. A town takes about a minute.

These players plan better than people do. How hard it feels to people is not known.

## Controls

- **Mouse and touch:** a piece is laid when the press ends. Slide to another cell first, or off the board to change your mind.
- **Keys:** arrows or WASD and Enter or Space, Q quick march, P or Escape pause, R start again, M sound.
- Pausing on the clock hides the board, so that nobody plans while it stands still.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `streets-ahead-save` in localStorage, through `SaveSlot`: `{ version, sound, music, pace, best, days, tour, run, open }`.
- `best` maps a town id to points for each pace, only for wins. Stars are worked out from them, so changing `starMarks` changes stars already won. `days` is the same by date. `tour` is the best tour for each pace, `run` the one under way.
- `open` is the town being played, as `{ id, pace, log, ticks }`. It is stored after every piece. If its moves are no longer possible, for example after a map changed, it is dropped.
- Only one town is kept open, so a tour town left for another town starts again from its first piece.
- Never rename the ids in `levels.js`.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing rules or towns: `node games/streets-ahead/tools/balance.mjs` from the root (about 10 seconds). It compares the parade's way with a second, separate reading of the board in every game, wins every town at both paces and plays those wins again from their log, and shows how four kinds of player do.
- `npm run publish:streets-ahead` builds `dist/streets-ahead/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors. The browser pane may slow down animation, so call `tick(1 / 60)` from the console. `new Player(game, PLAYERS.good, 'x').choose()` gives a sensible next cell, or -1 for quick march.

## Status

Complete. Played in the app's built-in browser (Chromium) at those four sizes, mostly with scripted presses: winning, losing, both paces, today's parade, a tour, leaving and coming back, and damaged saves.

Not tested: a real phone or iPad, other browsers, a screen reader, reduced motion, two tabs at once, how the sounds and the march sound, copying a result, and the game with people.
