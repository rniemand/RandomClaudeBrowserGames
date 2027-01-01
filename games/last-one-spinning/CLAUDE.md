# Last One Spinning

Incremental game about battling spinning tops. Two sides launch tops into a bowl, and the last one spinning wins the marbles. Marbles buy parts, champions give up their tops, and every so often the whole collection is handed down to somebody new, 25 years on. The bowls grow from Gran's saucer to a crater on the moon. It looks like a box of tin toys: raspberry, butter yellow, navy and pale blue.

Built in December 2026, when the user asked for an incremental about battling Beyblades and left the design open. Beyblade is a trademark and the site is public, so the title, tops, names and art are original. **Keep brand names and catchphrases out of the game and its tile.**

## Files

- `sim.js`: rules, balance, saves. No drawing or browser features. `Sim` is the game.
- `art.js`: `drawTop()`, `picture()` for the shelf, `Arena` for the canvas: scenery, bowls, sparks, words. Reads the state, and adds only what it needs for drawing to a top (`angle`, `flash`, `gone`, `fallen`).
- `sound.js`: synthesised effects.
- `main.js`: input, panels, dialogs, saving, time away, main loop. `advance(seconds)` moves the game on by hand, for tests.
- `tools/balance.mjs`: simulated players, and checks of the rules and saves.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No three.js or other library.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound, light and notes.

## Features

- **One button:** launch while the cord is right out (a perfect launch has more spin), then lunge at the nearest top. Lunging while steering away dodges. Without a hand the top launches after 2.6 seconds and steers itself, 25% weaker. Only the very first launch waits.
- **Spin is health.** It runs down, faster after 25 seconds, and hits knock it off. A top knocked hard enough at the edge goes over the rim. Other tops show a red ring and a `!` before they lunge.
- **Rounds:** ten to a bowl, the last against its champion. Who waits in a round is the same for everybody (`lineup()`, seeded). After a loss it goes back one round, wins twice there, then climbs again. "Climb" off stays in a round.
- **Bowls** (`BOWLS`, 8), each with a trait. After round 80 they start again, and `LATE_GROWTH` makes the rounds harder still.
- **Tops** (`TOPS`, 9): win one from each champion, for good. Each fights in its own way and also earns marbles on the shelf once wound up, doubling every 25 winds.
- **Parts** (`PARTS`, 6) are lost when handing down.
- **Handing down** (prestige) from round 20: rounds won make stories, which buy `HEIRLOOMS` (9) for good. Rounds skipped by "Knowing the way" (`sim.from`) make none, or handing down at once would pay every time.
- **Loose marbles** roll through the bowl and pay 18% of the purse.
- Beating the moon the first time shows an ending, and the game goes on.

Keys: Space launches and lunges, arrows or WASD steer and take over from a mouse resting on the bowl. Q, E and R open the tabs, 1 to 9 buy the row with that number, which never changes, B changes how many, Shift with a number picks the top that fights. `,` and `.` change the round, C climb, H hand down, M sound. Space alone is enough to play.

Rows in the shop are made once and use `aria-disabled` rather than `disabled`, because a button that is really disabled swallows key presses while it has the focus.

A mouse that lies still for 2.5 seconds stops steering. A finger steers while held, and a tap lunges.

## Balance

Most numbers are at the top of `sim.js`. `refresh()` combines them into `sim.fx`, and must run after anything that changes them. Some descriptions repeat numbers, so change both. The round being fought is `sim.fightRound`; `sim.round` moves on as soon as a fight ends.

From `balance.mjs`, 10 hours each. Real people will be slower.

| Player | First champion | Fourth | First hand-down | Moon beaten |
|---|---|---|---|---|
| By hand | 18–19 min | 58–100 min | after 64–90 min, round 29–41 | 2.6–2.8 h, 3rd or 4th generation |
| Shopping only | 39–58 min | about 3.7 h | after about 2.2 h, round 29–30 | 4.3–4.4 h |

- A player that pressed only keys in the browser won round 14 after 25 minutes and 24 after 65.
- By hand 86% of fights are won, by shopping alone 84–86%.
- At even strength champions are won 0–88% of the time by hand and 0–8% without. The moon is the hardest.
- Without the ring, cord or weight no simulated player gets past round 39 in 6 hours. Muscle memory, deep pockets and the shelf make little difference to a player by hand.

Learned while tuning:

- Money ran away whenever a weak top could shove a strong one over the rim. The power of `shove()` is steep (0.7) for that reason.
- The purse must grow more slowly than the parts needed for the next round, or there is never a reason to hand down.
- Lunges aim where the other top will be. Aimed at where it is, they miss everything that circles.
- Later champions fall in a row, a few minutes apart, once a hand-down breaks the wall before them. Players then stop at rounds 79 and 159, before the moon.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `last-one-spinning-save` in localStorage, through `SaveSlot`: `{ saved, tab, state }`. `state` is `sim.save()`, with `version: 1` (`SAVE_VERSION`). Saved every 10 seconds, after winning a top, handing down or buying an heirloom, when the page is hidden and when it is left.
- `sim.load()` checks every value and throws if it is not a save. A damaged one is copied to `last-one-spinning-save-damaged` and a new game starts.
- A fight in progress is not saved.
- Saves use the ids in `TOPS`, `PARTS` and `HEIRLOOMS`. **Do not rename them:** unknown ids are dropped without a word. Shine is `polish`.
- `load()` accepts only the current version, so raising `SAVE_VERSION` needs code that converts older saves.
- **Away:** only the shelf earns, in full for a minute, then 60%, for 8 hours or more with deep pockets.
- **Two tabs:** when another tab saves, this one stops and offers to take over.

When testing in a browser, remove only this game's two keys. All games at the same address share localStorage, so `localStorage.clear()` erases the others' saves.

## Checks

- After changing the rules: `node games/last-one-spinning/tools/balance.mjs` from the root (under 10 seconds). It tries about 600 damaged saves first. A number sets the hours of play.
- `npm run publish:last-one-spinning` builds `dist/last-one-spinning/index.html` in the repo root.
- Then play it at 1280×800, 375×812 and 740×360 and look for console errors.

## Status

Complete. Checked in the app's built-in browser (Chromium), partly by script and with screenshots: all three sizes, all eight bowls, 65 minutes of play by keys alone, mouse and simulated touch, buying, handing down, the ending, reloading, time away, import, a damaged save, a second tab, and the published file.

Not tested:

- Whether a person finds it fun, and long sessions by hand
- How it sounds
- A real phone, and browsers other than Chromium
- Reduced motion, and full or blocked storage
- The published file opened from disk
