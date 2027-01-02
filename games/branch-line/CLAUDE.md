# Branch Line

Railway control. The player runs the signal box in eight small valleys: sets points, holds signals, and gets each train to the station whose sign it carries. Trains drive themselves. A day takes 2 to 4 minutes; overtime goes on until the line is closed.

It came from `IDEAS.md`. Its theme, names and art are original; keep it that way.

## Files

- `valleys.js`: the eight valleys: track, signals, timetable, tips and colours. Its header explains the format.
- `sim.js`: the track (`Line`), the timetable, a shift (`Shift`), stars, engines and saves. No drawing or browser features.
- `models.js`: the land, the track, points and signals, which follow the valley. Halls, trains and the station signs (`SIGNS`) come from the library.
- `world.js`: everything 3D and the signs over it (`World`). Never changes the shift.
- `sound.js`: synthesised effects.
- `main.js`: input, menus, tips, saving, main loop.
- `tools/signaller.mjs`: a simulated signaller at several skills.
- `tools/balance.mjs`: checks layouts, tips, warnings, saves and difficulty.
- `tools/draw.mjs`: draws all the track plans as one page, for designing a layout.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`.

Its models are in the library, `shared/assets/`: `buildings/branch-line-stations`, `vehicles/branch-line-trains`, with the kit `branch-line`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, so top-level names must not clash. A map is 28 by 15 units. `x` is right and `y` is down (`z` when drawn). On an upright screen the camera turns, so the map lies on its side.

## Features

- **Points** have a lever only where a train can meet them from the single end. The rest just join tracks. Points under a train wait until it has gone.
- **Signals** stay as they are set. A train too close to stop passes. A signal named after a place stands at the station's mouth, and its trains wait indoors.
- **Drivers** queue behind trains going the same way, take turns where tracks join, and wait for the end of a train that is turning off. They do **not** stop for a train coming the other way or crossing. That is the player's job.
- **Stationmasters** (`mayLeave()`) let nothing out while a train is close on its way in, or when there is no room to stand at the next signal. This prevents gridlock. Do not loosen it without running the check.
- **Warnings** (`danger()`): an exclamation mark on trains that will meet as things stand, judged by time.
- **Complaints**: a bump, a wrong station, or a very late train (2.2 times its allowance, and again later). The third closes the line.
- **Stars**: 1 for keeping the line open, 2 for 65% on time, 3 for 85% on time with no complaint. A star opens the next valley and overtime. Stars unlock engines (`ENGINES`).
- **Overtime** has a new timetable each time, busier and busier. Leaving it early still counts.

Controls: press a lever, or its key (`1` to `9`, `0`, `-`, `=`, from left to right on the map). F or the 2× button for double speed, R to start again, Esc, M. A press goes to the nearest lever, so fingers need not be exact.

## Balance

Average trains on time over 10 days for each skill, from the check:

| Valley | Trains | Points only | Novice | Steady | Sharp |
|---|---|---|---|---|---|
| Nettlecombe | 16 | 16 | 15 | 16 | 16 |
| Long Sallow | 16 | closed | 14.5 | 15.8 | 16 |
| Cuckoo Fork | 18 | closed | 15 | 17.9 | 18 |
| Harrowgap | 20 | closed | 13.2 | 18.9 | 20 |
| Slatehollow | 20 | closed | 17.2 | 20 | 20 |
| Saltmarsh Cross | 24 | closed | 20.6 | 22.2 | 24 |
| Ringmere (no signals) | 26 | 24 | 21.8 | 24.1 | 24 |
| Tidewater | 26 | 22 | 17.2 | 22.4 | 24 |

A novice works a lever every 2.2 s and overlooks a quarter of what matters, a sharp one every 0.5 s. They never overtake.

**Adding or changing a valley:** look at it with `tools/draw.mjs`, then run the check. Every signal needs standing room for the longest train that comes there, levers must be 2 units apart for fingers, and there can be at most 12. `day` picks one of many timetables; try a few until the check is happy.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `branch-line-save`: `{ version, sound, engine, trains, valleys }`. `valleys` maps a valley's `id` to `{ stars, onTime, overtime }`.
- `loadSave()` and `takeResults()` in `sim.js` check every value. An unreadable save is copied to `branch-line-save-damaged`.
- **Never change a valley's `id`.** Which valleys are open is counted from the first one, so add new ones at the end.
- `trains` only grows. What other tabs stored is read before adding to it.
- A day is saved when it ends, overtime also when the player leaves it.

## Checking changes

- `node games/branch-line/tools/balance.mjs` from the repo root, about 10 s.
- In the console, `shift`, `world` and `save` are reachable by name, `begin(VALLEYS[7])` starts any valley (`begin(VALLEYS[7], true)` for overtime), and `tick(1 / 60)` advances by hand.

## Watch out for

- `index.html` names every three.js class it imports, twice, so that publishing leaves out the rest. **A new class must be added to both lists.**
- Changing `shared/random.js`, or a valley's `trains`, `gap`, `services` or `day`, changes its timetable.
- `World.begin()` throws away what the last valley made (`own`). Shapes and paints from `shared/scene.js` are shared and must not be in that list.
- Two trains that each think the other goes first wait for ever. The comparisons in `limit()` leave room for rounding for that reason.
- The game pauses when the window loses focus, which also happens during automated checks. A hidden browser pane throttles frames, so do not judge speed or feel from one.

## Status

Complete. The simulated signaller played all eight valleys in the built-in browser at desktop, phone and landscape phone sizes, through mouse, touch and key events with time advanced by hand. A crash, a closed line, overtime, pausing, engines and a damaged save were tried too.

- **No person has played it.** How it feels, and whether the pace is right for people, is unknown.
- About 5% of bumps in the check come with less than 1.5 s of warning.
- Not tested: a real phone, slow devices, how it sounds, reduced motion, browsers other than Chromium, the published file opened from disk.
