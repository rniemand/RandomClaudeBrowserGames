# Hearsay

A deduction game. Somebody in the village of Nether Mutter has done something silly, everybody has something to say about it, and one or more of them is lying. The player marks who is honest and who is not, then accuses. Cases are generated and grow harder over a year of 32, then go on without end.

It came from `IDEAS.md`. Its theme, names, stories and art are original; keep it that way. It is plain HTML, CSS and SVG: there is nothing to show in 3D, so it does not load three.js.

## Files

- `sim.js`: rules, statements, reasoning, case maker and `Game` (one case being played). No drawing or browser features.
- `stories.js`: what happened and what the truth was, one story for each case of the year.
- `faces.js`: the twelve portraits as SVG, with hat, spectacles and scarf drawn over them.
- `sound.js`: synthesised effects.
- `main.js`: the page, input, lessons (`LESSONS`), casebook and saving.
- `tools/balance.mjs`: checks every case and measures difficulty.

These are classic scripts sharing globals, so top-level names must not clash.

## Features

- **The rule**: a liar's statement is always false, and everyone else's is always true. The number of liars (or its range) is shown.
- **The village**: two columns with a stream between. Even numbers live on the Chapel side, odd ones on the Mill side, so next door is two away. The layout is the same on every screen, because statements depend on it.
- **Statements** (`TRUTH` and `words()`): lies, true, or, nor, differ, same, if, some, none, all, count, pair, apart, more, total. Some are about groups: hat, spectacles, scarf, side, next door to somebody.
- **Marks**: honest, liar or nothing. **Suppose** marks in pencil, to be rubbed out or gone over in ink.
- **Hints** (`Game.hint()`) point out a wrong mark, or give the next step from the player's own marks and explain it. They are free in the first two cases.
- In the first eight cases, words that cannot fit the marks are underlined.
- **A wrong accusation** names somebody whose words show it to be wrong. The case stays open.
- **Clean verdict**: solved with no hints and no wrong accusations. Clean verdicts raise the player's standing (`STANDINGS`). A solved case can be tried again as a new one of the same level; the best result is kept.

Controls: tap to pick out, tap again to change the mark. Keys: arrows, Enter, Y, N, S (suppose), K (ink in), Z, H, A, M.

## How cases are made

1. `sketch()` picks people, clothes and the liars, then gives each person a random statement that fits. Nobody may give themselves away as a liar, and at least one must call another a liar.
2. It is kept only if exactly one set of liars fits, out of every set there could be.
3. `reason()` solves it as a person would, with two moves: take one person's words with what is already known, or suppose something about one person and follow it until somebody's words cannot fit. It never tries combinations and never supposes twice at once.
4. A case is kept if that solves it, no chain of supposing is longer than `deep`, and the rating is within `work`.

The rating adds up the steps: 0.5 for the number of liars, 1 for the words of someone already judged, 2 for someone not yet judged, and 3 plus 1.5 per link for supposing. The solver always takes the cheapest step.

Only whole-number chance is used, so every browser makes the same case. **Any change to `CAST`, `LEVELS`, `YEAR`, `LATER`, `dice()`, `sketch()`, `sayAnything()`, `reason()` or what they use changes existing cases.** Unfinished ones are then dropped, though results stay. Do it only on purpose.

`YEAR` gives the level of each case and `firstsOf()` makes a case show what it is the first to allow. Results from `balance.mjs` (60 a level):

| Level | People | Liars | Rating (middle) | Supposing (middle) | Longest chain | Heard | Guess |
|---|---|---|---|---|---|---|---|
| Plain | 5 | 1 | 4 | 0 | 0 | 2 | 1 in 5 |
| Simple | 6 | 1 | 4 | 0 | 0 | 3 | 1 in 6 |
| Gentle | 8 | 1 | 5 | 0 | 0 | 4 | 1 in 8 |
| Easy | 8 | 1 | 6 | 0 | 0 | 5 | 1 in 8 |
| Steady | 10 | 1 | 7 | 0 | 0 | 6 | 1 in 10 |
| Fair | 8 | 2 | 13 | 1 | 3 | 6 | 1 in 28 |
| Tangled | 9 | 2 | 17 | 2 | 3 | 6 | 1 in 36 |
| Tricky | 10 | 2 | 20 | 2 | 3 | 7 | 1 in 45 |
| Knotty | 9 | 3 | 22 | 3 | 4 | 8 | 1 in 84 |
| Thorny | 10 | 3 | 24 | 3 | 4 | 8 | 1 in 120 |
| Hard | 11 | 3 | 28 | 4 | 5 | 9 | 1 in 165 |
| Murky | 10 | 1-3 | 28 | 3 | 5 | 9 | 1 in 175 |
| Wicked | 12 | 3 | 32 | 4 | 5 | 10 | 1 in 220 |
| Fiendish | 12 | 2-4 | 35 | 4 | 5 | 11 | 1 in 781 |

"Heard" is how many people's words the reasoning needed. "Guess" is the chance of guessing right. The slowest case took about 0.1 s to make on a desktop computer.

## Controls

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `hearsay-save`: `{ version, sound, met, book, goes, open }`. `book` maps a case number to its best `{ wrong, hints }`. `goes` counts fresh starts and is part of the seed. `open` maps a case number to `{ go, ...Game.s }`. `met` lists lessons seen.
- The next case is the first one missing from `book`. Standing and clean verdicts in a row are worked out from `book`.
- `Game.s.mark` identifies the case. `Game.load()` returns null if it does not match or the marks are impossible, and the case starts afresh.
- An unreadable save is copied to `hearsay-save-damaged`.
- `store()` first merges results from other tabs.

## Checking changes

- `node games/hearsay/tools/balance.mjs` from the repo root, about 5 s. The argument is cases per level (60 by default). `SHOW=1` prints one of each with its reasoning. Its brute force shares no code with the game: it reads the English sentences and tries every set of liars, so it also catches wording that does not mean what the rules say. **A new kind of statement must be added there too.** It also checks each step of the reasoning, and plays 80 real cases through marks, wrong accusations, saves and hints.
- In the browser console, `game` and `save` are reachable by name, and `openCase(31)` opens any case.

## Watch out for

- The note above the buttons has a fixed height, and a tap never scrolls the village. Otherwise a quick second tap would land on the wrong person. Keep notes to about 85 characters.
- Statements must be exact, as players reason from every word. "Exactly one", "at least one" and "every" are chosen with care.
- A story must work for one liar or several, so its `truth` uses the past tense and `{who}`.

## Status

Complete. Tested in the built-in browser at desktop, phone, small phone and landscape phone sizes: marking, supposing, hints, wrong accusations, keys, the casebook, trying a case again, reloading, a damaged save, merging saves, and 34 cases in a row in the published file from a local server.

- Not tested: a real phone, how hard the cases feel to people, how it sounds, a screen reader, two tabs open at once (merging was tested by changing the stored save), the published file opened from disk.
