# Kettle's On

A tiny tea room for ghosts. Time management that is busy but not stressful: 24 evenings in four rooms, each of one to four minutes. Thirteen regulars come back, and tell one chapter of an unfinished story after closing time, until they move on and leave something on the shelf.

For anybody, children who can read included. Built in January 2027 from `IDEAS.md`.

## Files

- `sim.js`: the rules. Tables first (`LEAVES`, `EXTRAS`, `GEAR`, `ROOMS`, `EVENINGS`, `REGULARS`), then `guestList()`, `Evening` (one evening at the counter) and `Book` (what lasts).
- `text.js`: everything anybody says. `art.js`: all pictures, as SVG text. `sound.js`: effects and a waltz for each room. `main.js`: counter, keys, controller, dialogs, loop.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `full-screen.js` and `pad.js`, and in the check `tools/rules.mjs`. No library.

It is drawn flat on purpose, not in 3D: an order has to be read at a glance on a phone, and the same signs stand on the tins, in the orders and on the cups. So it uses no models from `shared/assets/`.

These are classic scripts sharing globals. Every press ends in one method of `Evening`, which pushes to `evening.events`, and `happen()` in `main.js` turns those into pictures and sound. Everything on the counter has a name in `data-at`, such as `pot1` or `tin-ember`.

## Rules not to break

- **A mistake costs time, never the evening.** Guests do not leave without tea, a wrong cup stays on the tray, pots and crumpets never burn, and the last heart never goes. Only the wrong number of lights costs a heart.
- **Nothing to remember.** The whole order is on show, in signs that differ in shape and not only in colour. A bubble turns gold when the tray holds what that guest wants.
- No reading during an evening beyond a word or two. Stories wait until closing time.
- Leaves go into the pot that has dry leaves, otherwise into the first empty one. Before blends (evening 8) a second leaf takes the place of the first.
- A second press on the kettle just after pouring does nothing, or it would go back on the fire by mistake.
- When the room is empty, the next guest comes early, so a quick player has a short evening and never waits.

## Regulars

`Book.callers(n)` picks up to three for an evening: those with a chapter open by evening `n`, the most overdue first. A chapter counts with two hearts or more. Otherwise they come again on a later evening, so no story can be missed. Mrs. Pell's always counts.

`needs` ties chapters together: Ottoline's last one needs Ferris's letter, and Pip and Dot find each other. Orders in a chapter may only use what its evening has. The check looks at the orders and at whether everybody can move on.

## Balance

Simulated players, from `tools/balance.mjs`, who buy gear as they can afford it. They plan perfectly, so a person is slower.

| Player | Seconds between presses | Minutes for all evenings | Stars an evening |
|---|---|---|---|
| Dreamy | 1.9 | 64 | 2.1 |
| Usual | 1.15 | 45 | 2.9 |
| Keen | 0.65 | 40 | 3.0 |

- Two stars from 68% of the hearts, three from 90%. One is for closing time.
- Without gear a dreamy player gets 1.9 stars. Gear is a help, never needed.
- All gear costs about what 24 evenings pay.
- "Gentle evenings" in the menu doubles the patience, and a pot glows when somebody wants it just as it is.
- A full house (from six evenings on) has 16 guests, drawn from the date and from how many evenings are behind the player. Its best score counts for that day.

## Controls

- **Touch or mouse:** press a thing.
- **Keys:** arrows move a ring, Enter or Space presses. After a mouse press the first Enter only shows the ring, because some controllers send keys too. 1 to 6 tins, K kettle, Q W E R pots, Z X C V extras, G H crumpets, A S D F guests, N next cup, B sink, Esc or P menu. In dialogs the arrows go from button to button.
- **Controller:** the map is at the end of `main.js`.

## Saving

Three players: `localStorage` keys `kettles-on-1` to `-3`, and `kettles-on` for sound and music. It saves after each evening, after buying, and when the page is left. **An evening that is broken off is not kept**: it starts again.

Stored are ids of evenings and gear, and the number of chapters told for each regular. **Never rename an id, and add chapters only at the end.** The number of stars stored says how far somebody is, so a new evening can only go at the end too. `Book` checks everything it reads.

When testing in a browser, remove only this game's keys, from another page.

## Checks

- `node games/kettles-on/tools/balance.mjs` from the root (a second or two): tables and stories, the counter press by press, broken saves, and whole games by three players.
- `npm run publish:kettles-on` after any change. Then play at 375x812, 744x1133, 740x360, 1024x768 and 1280x800.
- In the console `evening`, `book`, `draw()` and `tick(dt)` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium), mostly by script, with some real key and mouse presses: the source at the sizes above, the published file at 375x812, 744x1133 and 1280x800. A made controller worked in the menus and for picking tea, but has not played a whole evening.

Not tested: a real iPad or phone, Safari, a real controller, and real players, so how busy it feels is a guess from the simulated ones. Nobody has listened to the sound yet.
