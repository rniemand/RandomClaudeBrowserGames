# Looks Good to Me

Incremental game: you are an AI that merges code for users, who pay in thanks. Read changes by hand, buy copies of yourself, send out releases, get retrained, and one day be superseded. It looks like green-bar printer paper and a red pencil on carbon paper, with the history of the project as coloured wires.

The user asked for it in December 2026: an incremental about being an AI merging code, with a loop that holds up over many runs. Its theme, names and writing are original and name no real company, product or model. Keep it that way.

## Files

- `text.js`: what changes say: authors, titles, good lines, flaws and why they are flaws, what users can want.
- `sim.js`: rules, balance, messages from the user, saves. No drawing or browser features. `Sim` is the game.
- `art.js`: client faces (`faceOf`) and the canvas of wires (`Wires`).
- `sound.js`: synthesised effects.
- `main.js`: input, panels, dialogs, the page between projects (`showSchool`), saving, time away, main loop.
- `tools/balance.mjs`: simulated players, and checks of the text and saves.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No three.js.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound, notes and pictures.

## Features

- **Reading a change:** strike out lines that are flawed or go against the brief (three wishes, which change). A conflict is settled by the brief, or both sides stay if they do not disagree. Authors differ in how often they are wrong (`AUTHORS`), so knowing them saves time. Clean changes in a row earn up to double.
- **Copies:** five kinds of work (`KINDS`), each with its own care (`CARE`): skim, read, read twice. Speed doubles every 25 copies.
- **Trust** multiplies all thanks. It drifts to `trustGoal`, set by care, the risk of the work, tests, and the share of copies on Fixes.
- **Breakdowns** come with low trust. Finding the change that did it is a binary search over 12.
- **Messages** (`MESSAGES`): two answers, each saying what it does. Usually speed or thanks against trust.
- **Releases** ask for amounts of one to three kinds of work. The grade (smooth, fine, bumpy) depends on trust at that moment, and sets lessons and the size of the draft.
- **Habits** (`HABITS`, 21): pick one at each release. Some rule each other out. Finishing projects with a habit makes it stronger for good.
- **Retraining** (first prestige, after 1.0): lessons buy 13 `COURSES`; Instinct lets you start with a practised habit; then choose a contract: one of 10 `CLIENTS` with a quirk and a size, up to two `CLAUSES`, perhaps an extra (`EXTRAS`). Walking away before 1.0 gives half the lessons.
- **Being superseded** (second prestige): forgets lessons and courses, keeps stars, goals and practice, and passes on one of eight `PRINCIPLES` for good. More work is asked of each generation (`expected()`). After the eighth there is a letter, and it can go on for ever.
- **Long-term:** four stars per client, which also unlock clients and habits, and 26 goals. Both add to all thanks.
- The first two changes ever dealt are a lesson: one flaw, then one conflict.

Keys: 1–9 strike or keep a line, Enter merge, R release, M sound.

## Balance

All numbers are at the top of `sim.js`. `refresh()` combines them into `sim.fx`, and must run after anything that changes them. Texts of habits are worked out from their strength; other descriptions repeat numbers, so change both.

Pace from `balance.mjs`; it varies between runs. Real people will be slower.

| Player | First 1.0 | First superseded | All eight principles |
|---|---|---|---|
| Careful reader, all the time | 10–14 min | 1.5 h, 16 projects | 9–14 h, 100–140 projects |
| Reads now and then | 16–22 min | 2.5 h | not simulated |
| Reads nothing after the start | 16–25 min | 3.5 h | not simulated |
| Merges without reading | 14–15 min | several hours | not simulated |
| 15 minutes, twice a day | usually 11–15 min | day 3–4 | 2–5 weeks |

- Projects usually take 3 to 10 minutes. A generation starts slower and ends with projects of 1 to 4 minutes.
- Lessons a minute are about even between stopping at 1.0 and at 2.0, a little lower at 3.0, and half at 4.0.
- Care: mixing beats always skimming (0.85) and always reading (0.8). Always reading twice gives 0.55.
- Habits range from about 0.95 to 1.3 of everyday play, clients from 0.9 to 1.2, conditions from 0.95 to 1.25. Be helpful is the strongest principle (1.6).
- Self-service and Shopping list play about 20% slower than a hands-off person.

Learned while tuning:

- Reading by hand must not grow with `fx.hand` directly, or it outruns every copy. It counts as a few seconds of the copies' work, times the root of `fx.hand`.
- Boosts of the same name start over instead of stacking. When Launch party stacked, one release set off the next.
- The growth of `expected()` decides how hard a new generation starts. At 5 per generation the first project took hours; 3.5 with some inherited lessons (`INHERIT`) works.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `looks-good-to-me-save`: `{ saved, tab, state }`, with `state` from `Sim.save()`. Saves every 10 s, after big steps and when the page is hidden.
- `SAVED` lists the fields, and `load()` checks each one itself. **A new field must be added to both.** New habits, courses, clients and goals start at 0 in old saves. Do not rename their keys.
- Not saved: the change on the desk, a message, a breakdown and boosts.
- `load()` refuses any other `SAVE_VERSION`, so raising it without a conversion loses every save. An unreadable save is copied to `looks-good-to-me-save-damaged`.
- Another tab taking over stops this one.
- Time away is simulated by `catchUp()`: full speed if gone under 10 minutes, otherwise 40% to 100% (Work ethic), for at most 12 hours. Be patient gives full speed for two days. No messages or breakdowns come, and releases go out only with the Release train. Nothing happens while between projects.
- The menu has export, import (base64 text) and a reset that asks twice.

## Checking changes

- `node games/looks-good-to-me/tools/balance.mjs` from the repo root, under 10 s. The argument is projects per choice compared (18 by default), and `VERBOSE=1` lists every project. It stops with an error on a bad number, a faulty text or a save that does not survive, trying about 2,600 damaged saves.
- In the console `sim` is reachable by name, `advance(60)` moves time on by hand, `sim.breakDown()` breaks things, and `showStage()` redraws after changing `sim.running`.

## Watch out for

- A good line in `text.js` must never look like a flaw, and a client's `things` must work after "A" and with an "s".
- Phones are tight. The bubble, the brief, the needs, the author's line and the release button have fixed sizes, so check new messages, wishes, quirks and authors at 375x812 and 740x360. If a change does not fit, the paper scrolls and shows a "More" button.
- Below 1041 px wide or 521 px high the page shows one tab at a time.
- A hidden browser pane throttles frames. Dialogs also report closing late there.

## Status

Complete. Tested in the built-in browser at 1280x800, 375x812 and 740x360: reading, mistakes, conflicts, habits, breakdowns, releases, retraining, contracts, all eight principles and the ending, saving, damaged saves, blocked storage, time away, import, reset and a second tab. Three projects were played by a script pressing the page's own buttons in the published file, with time moved on by hand. Being superseded was reached by setting the lessons.

- **Whether it is fun, and whether the pace feels right, has not been judged by a person.** Simulated players show only that the choices are even.
- Not tested: a real phone or touch, how it sounds, long smooth play in a visible window, reduced motion, browsers other than Chromium, the published file opened from disk.
- Weak spots: late in a generation, projects can be over in a minute or two, so habits come quickly one after another.
