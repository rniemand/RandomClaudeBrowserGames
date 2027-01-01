# Attractive Nuisance

Incremental game about magnet fishing. Sweep a magnet through a canal, let iron stick to it and to other iron, and land the clump before the line gives. Spend the money on gear and helpers until you can pull the plug, sweep the mud, put a magnet on the fridge and move on to the next canal. It is drawn in the style of painted narrowboats: green, red, cream and gold with thick dark outlines.

Built in December 2026, when the user asked for any incremental and left every choice open. The theme, names and writing are original.

## Files

- `things.js`: data only. `THINGS` (70), `REUNIONS` (37 sets of things that belong together), `PEOPLE` who post notices. The art of each thing is a short list of shapes; the header explains the format.
- `sim.js`: rules, balance, saves. No drawing or browser features. `Sim` is the game.
- `art.js`: `picture()` for small pictures, `Canal` for the canvas. Reads the state and never changes it.
- `sound.js`: synthesised effects.
- `main.js`: input, panels, dialogs, the shed between canals (`showShed`), saving, time away, main loop. `advance(seconds)` moves the game on by hand, for tests.
- `tools/balance.mjs`: simulated players, and checks of the data and saves.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `random.js` and `tools/rules.mjs`. No three.js or other library.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound and notes.

## Features

- **Hauling:** the line holds 1.5 times its lift (`OVER`) for a moment, then things drop off the end of the clump. Each thing in a haul raises what the whole haul pays, and so does each reunion.
- **Soft things** are not magnetic and need a container in the clump.
- **Reunions:** the first time a set is landed adds 5% to all money for good. Unknown ones show a hint in the notebook. Each new kind of thing adds 1%.
- **Also in the water:** notices asking for certain things, passing boats that drop things, bombs with a fuse, shiny things worth ten times as much.
- **Gear** (`GEAR`, 8), including Rusty the dog, who fishes after 5 seconds without a hand on the line, and the coil, which hauls charge for one huge pull.
- **Helpers** (`HANDS`, 4) earn all the time. Each kind has a side effect and earns double for every 25.
- **Places** (`PLACES`, 8) in 5 steps, each with a trait. Steps 2 to 4 offer a choice of two. After the sea it starts again, one lap on and dearer.
- **The plug** (prestige): with enough lift, touch the ring with the magnet and pull up. The canal drains, then there are 14 seconds to sweep the mud. Pulling the plug pays tins of polish, and so does every 10 things from the mud. Money, gear and helpers are lost.
- **The fridge:** pick one of three magnets (`CHARMS`, 22) after each canal. A second copy raises its level, and so does polish. Places on the door grow from 3 to 12, and some magnets strengthen their neighbours.
- **The sea** gives one of five `GOLDS` each time. After the fifth there is a letter, and the game goes on.

Keys: arrows or WASD move the magnet (and take over from a mouse resting on the water), Space sets off the coil, L lets go, M sound. G, H and N open the tabs, and 1 to 8 buy the row with that number, which never changes. The rest, shed included, works with Tab and Enter: `showShed(focus)` rebuilds the page, so pass it what should have the focus afterwards. On touch the magnet stays 44 px above the finger.

## Balance

Most numbers are at the top of `sim.js`. `refresh()` combines them into `sim.fx`, and must run after anything that changes them. Some descriptions repeat numbers, so change both.

Pace from `balance.mjs`, in minutes a canal. It varies between runs, and real people will be slower.

| Player | First canal | Rest of the first lap | Second lap | Canals |
|---|---|---|---|---|
| All by hand | 6–8 | 4–21 | 4–16 | 16–33 in 5 h |
| Half the time | 9–10 | 6–19 | 7–34 | 13–18 in 5 h |
| Barely touching it | 15–20 | 6–22 | | 17–24 in 5 h |
| 10 minutes, twice a day | day 1 | sea about day 2–3 | | 20–45 in 14 days |

- 25 canals are all five golds.
- Hauling brings in 63–98% of the money for a player by hand, 21–64% at half the time, 9–22% when barely touching it.
- Time for a canal with one fridge magnet, against none: 0.47 (Letter A, the strongest) to 1.02 (Rocket). Moon is 1.00 because it only helps while away.
- Time without one upgrade: no wire brush 5.2, no silt 2.9, no cranes 1.8. Without the stronger magnet the plug is out of reach in practice. Old hands, Rusty, the coil and wider pull make little difference to the time (0.95–1.03).
- The longest wait for something to buy was 1.5 to 9 minutes.

Learned while tuning:

- Helpers outgrew hauling: by lap 2 it was about 1% of income. `CROWD` fixes that by paying a few seconds of the helpers' work for each thing landed.
- Rewards of notices must not grow freely with the helpers owned, or income runs away. They are capped.
- A bed full of soft things stalled a game for days. When the bed is full, the oldest things that cannot be lifted now sink. `balance.mjs` checks this.
- The plug has to take hold with things on the magnet. On a crowded bed it is never empty.
- `fx.rake` stops at the heaviest things of a place, and the rest counts as `fx.old`. Without that, late canals were nothing but safes.
- The plug loosens a little every minute (`LOOSENS`), more slowly while away, so nobody is stuck for good.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `attractive-nuisance-save` in localStorage, through `SaveSlot`: `{ saved, tab, state }`. `state` is `sim.save()`, with `version: 1` (`SAVE_VERSION`). Saved every 10 seconds, when the page is hidden and when it is left.
- `sim.load()` checks every value and throws if it is not a save. A damaged one is copied to `attractive-nuisance-save-damaged` and a new game starts.
- What is on the bed and on the line is not saved. A canal that is draining or being swept counts as drained, without the mud.
- Saves use the ids in `THINGS`, `REUNIONS`, `PLACES`, `GEAR`, `HANDS`, `CHARMS` and `GOLDS`. **Do not rename them:** unknown ids are dropped without a word.
- `load()` accepts only the current version, so raising `SAVE_VERSION` needs code that converts older saves.
- **Away:** helpers earn in full for 10 minutes, then 60% up to 10 hours in all (Moon raises both). Things settle on the bed and the plug loosens slowly. Nothing happens in the shed.
- **Two tabs:** when another tab saves, this one stops and offers to take over. A save made before this page was opened is ignored, because a page saves as it is left.

When testing in a browser, remove only this game's two keys. All games at the same address share localStorage, so `localStorage.clear()` erases the others' saves.

## Checks

- After changing the rules: `node games/attractive-nuisance/tools/balance.mjs` from the root (15 to 40 seconds). It tries about 3,000 damaged saves first. A number sets the hours of play, `VERBOSE=1` lists every canal.
- `npm run publish:attractive-nuisance` builds `dist/attractive-nuisance/index.html` in the repo root.
- Then play it at 1280×800, 375×812 and 740×360, through a plug and the shed, and look for console errors.

## Status

Complete. Checked in the app's built-in browser (Chromium), mostly by script and with screenshots: all three sizes, hauling, buying, reunions, the plug, mud, shed and route, keyboard, reloading, time away, damaged, full and blocked storage, import, reset, a second tab, and the published file from a web server.

Not tested:

- Whether a person finds it fun, and long sessions by hand
- How it sounds
- A real phone, and browsers other than Chromium
- Reduced motion
- The published file opened from disk
- How Market Lock, Cathedral Reach and Harbour Mouth look (only simulated)
- The second tab again since saves from before the page was opened are ignored
