# Long Haul

Trading and travel. You fly an airship, bought on credit, between eight floating towns: buy low, sell high, and pay it off before winter, which comes after day 90. Prices, wind, storms, rumours and odd passengers change every route. It looks like a painted autumn sky over a cream ledger, and the sky turns colder as winter nears.

Built in December 2026 from `IDEAS.md`.

## Files

- `text.js`: town names, travellers, reasons for rumours, and `CAST`: five passengers with four chapters each.
- `sim.js`: rules, balance, saves. No drawing or browser features. `makeWorld()` makes everything that does not depend on the player, `Run` is a voyage.
- `art.js`: `Chart` draws the map on a 2D canvas, `pictures` holds the goods.
- `sound.js`: synthesised effects.
- `main.js`: input, panels, dialogs, saving, the flight animation. `tick(seconds)` moves it on by hand, for tests.
- `tools/balance.mjs`: checks of the rules and saves, and simulated players.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `messages.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No three.js or other library.

These are classic scripts sharing globals, so top-level names must not clash.

## Features

- **Prices:** every good is made (cheap) in two towns and wanted (dear) in two others. Each crate traded moves the price by 3% (`SLIDE`), and that takes weeks to wear off (`CALM`). The market shows prices here, and those last seen in the chosen town.
- **Wind** speeds a ship up or slows it down. **Storms** drift over the map: each day in one costs a point of hull, and with none left a quarter of the cargo. The route shown before leaving is exact, storms included.
- **Rumours** of shortages and gluts start 10 days ahead. The harbour master is always right, the bar about half the time.
- **Passengers** pay on arrival, half if late. `ODD` lists their quirks.
- **The five in `CAST`** carry on between voyages: at most one chapter each per voyage, three of them per voyage. The fourth chapter leaves a gift that works in every later voyage. A chapter counts as soon as it is read, even if the voyage is lost.
- **Ships** (`SHIPS`, 4): each opens when the one before is paid off. Paying one off makes the next like it 15% dearer (`LEVEL`), and losing it makes it cheaper again, so the game settles at the player's own level.
- Every day costs 4 crowns. What cannot be paid is added to the debt.

Keys: arrows choose a town (left and right in order across the map, up and down in order down it), Space casts off or skips a flight. 1 to 8 buy, Shift with the number sells, B changes how many. Q, E and R open the panels, and in People the numbers take passengers. F patches, T waits, P pays off, M sound.

Market rows are made once and use `aria-disabled`, so they keep the keyboard focus. `fill()` rebuilds the other panels and puts the focus back.

## Balance

Most numbers are at the top of `sim.js`. Some descriptions and the help repeat them, so change both. From `balance.mjs`, 200 voyages each in the first ship at its first price:

| Player | Pays it off | Middle day |
|---|---|---|
| Careful | 100% | 40 |
| Careful, ignores rumours | 100% | 46 |
| Careful, takes no passengers | 97% | 52 |
| Ordinary: any of the three best ideas | 99% | 53 |
| Careful, ignores weather | 75% | 42 |
| Newcomer: underrates how prices slide | 44% | 69 |
| Passengers only, one route, or signs on the map only | 0% | – |

A careful player at the first price of the other ships: Second Thoughts 100% by day 50, Small Talk 100% by day 46, Grand Piano 96% by day 61. After four rises: 91% in the Patient Margaret, 52%, 92% and 17%.

The simulated players use only what the game shows, but they work out loads crate by crate, so real people will be slower. The script fails if the first ship is too hard or too easy, if one route again and again pays, or if passengers alone pay for a ship.

Learned while tuning:

- Prices that slid 2% a crate and recovered faster let a good player finish by day 25. The slide is what makes a mixed cargo and a changing route worthwhile.
- Filling the hold with one good is the main way to lose.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `long-haul-save` in localStorage, through `SaveSlot`: `{ version, sound, helped, chapters, ships, run }`. Saved after every move.
- `ships` holds `{ level, wins, runs, best }` by id, `best` in days to spare. `chapters` holds how many chapters of each passenger were read.
- `run` is `{ rules, setup, moves }`. **Loading makes the world from the seed and plays every move again.** One that is not allowed means a bad save: the voyage is dropped, a copy goes to `long-haul-save-damaged`, and ships and chapters stay.
- **So any change to `makeWorld()`, prices, `TOWN_NAMES`, `TRAVELLERS`, `REASONS` or the order of anything there changes voyages in progress. Raise `RULES` in the same change:** those voyages then end, with a message, instead of loading as something else. The check has the current number in `good()`.
- `sim.js` uses no `Math.pow`, `Math.sin` and the like, because every browser must replay a voyage alike.
- Do not rename the ids in `SHIPS`, `CAST` and `GOODS`.
- When another tab saves, this one loads what it saved.

When testing in a browser, remove only this game's two keys. All games at the same address share localStorage.

## Checks

- After changing the rules: `node games/long-haul/tools/balance.mjs` from the root (a few seconds). A number sets the voyages per player.
- `npm run publish:long-haul` builds `dist/long-haul/index.html` in the repo root.
- Then play it at 1280×800, 375×812 and 740×360 and look for console errors.

## Status

Complete. Checked in the app's built-in browser (Chromium), partly by script and with screenshots: all three sizes, 14 whole voyages by scripted key presses in all four ships, won and lost, stories, a flight through a storm, choosing towns by click, keyboard focus, reloading in mid-voyage and damaged saves.

Not tested:

- Whether a person finds it fun, and how long a voyage takes by hand
- How it sounds
- A real phone, and browsers other than Chromium
- Two tabs at once, reduced motion, and full or blocked storage
