# Fussy Eaters

A number game for children of about 8 to 11. You run a flying café for monsters, who only eat exactly the right amount. Their burps lift the café and carry it round the world.

Built in December 2026 on request ("a fun math game for kids between the ages 8-11"). It is the first game here made for children.

## Files

- `text.js`: stops, guests, kinds of order, shop things and lines. No rules.
- `sim.js`: makes problems, judges answers, chooses the level, plans shifts and checks saves. No page or browser features.
- `art.js`: every drawing, as SVG text: food, pizzas, cups, guests, places and the café.
- `sound.js`: the sounds.
- `main.js`: the page, the three ways to answer (`TOOLS`), the dialogs, keys and saving.
- `style.css`: the looks and layouts.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules for a children's game

- No links to other sites, accounts, names, tracking or anything sent anywhere.
- No clock. A wrong answer costs nothing but the bonus coin. The guest says what was wrong ("3 + 7 = 10. That is 2 too many.") and the child tries again.
- Help has three steps: how to think, the first step, the whole answer. After a second mistake the next step comes by itself, so nobody gets stuck.
- Short, plain sentences. Avoid words that differ between countries: amounts are "jugs", not litres, and the page never says "maths" or "math".
- Nothing relies on colour alone: chosen food has a tick, and messages say what happened.

## How it plays

A shift has six guests. The last one is extra hungry: one level harder, double coins, and it never lowers the level. Then the café flies to the next of eight stops, and round again. There is no end.

| Kind | Practises | From shift | Answer |
|---|---|---|---|
| Bags (`add`) | Adding, with rules such as even, times tables, factors or "exactly 3 things" | 1 | Pick |
| Trays (`tray`) | Times tables and factors, as rows and columns | 1 | Tray |
| Room left (`room`) | Taking away, to 9999 and with decimals | 2 | Type |
| Sharing (`share`) | Dividing, what is left over, a fraction of an amount | 3 | Type |
| Pizza (`pizza`) | Adding fractions with different denominators | 4 | Pick |
| Bean pot (`soup`) | Place value, more than nine of a size, scoops of 0.1 | 5 | Type |
| Juice (`juice`) | Adding tenths and hundredths | 6 | Pick |

- **Any right answer counts.** 24 can be 3 × 8, 6 × 4 or 2 × 12. Pizza accepts equal fractions.
- **Guests:** 24, three at each stop. After three visits each tells a secret, shown in the guest book.
- **Coins** buy ten things that show on the café. They change nothing else.

## Difficulty

- Every kind has its own level from 1 to 8, stored as a number with a fraction. The tables (`ADD`, `PIZZA`, `JUICE`, `TRAY`, `SHARE`, and the lists in `makeRoom()` and `makeSoup()`) say what each level contains.
- Right first go: +0.25, or +0.5 from the third in a row. One slip (a wrong answer or a help): −0.45. More: −0.9. This settles where a child is right first go about two times in three. One order in five is a level easier.
- The start (Gentle, Middle or Tricky) sets levels 1, 3 or 5. Settings can change or turn off each kind already reached.
- **Hard facts:** a times table that went wrong is kept in `save.facts` and comes back in Trays or Sharing, not within the next three facts. It goes after being right first go twice. On a tray the rows are then ready-made, so that this very fact is needed.
- Low levels show the running total (1 and 2, or only 1 for trays). Higher levels show it only after a slip or a help.
- Amounts are whole numbers of small parts (`whole`: 1, 100 for decimals, 120 for fractions), so sums are exact. Every denominator used must divide 120.

## Controls

- **Keys:** arrows choose food or change the tray, Space puts food on the plate, digits type, Enter serves and goes on, H helps. A held Enter does nothing more.
- After Serve or Help the focus goes back to the food or to Serve, so that keys do what the hint says.
- **Mouse and touch:** press food, drag on the tray or press − and +, press the number pad. A mouse that only rests on something does nothing.
- Typed numbers may use a comma as the decimal point. In whole-number problems a comma is ignored.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Key `fussy-eaters-save` in localStorage, through `SaveSlot`. Saved after every guest. `loadSave()` in `sim.js` lists and checks every field.
- `shift` holds the guests, how many are done and the burp power. The problem itself is not stored: after a reload the same guest asks something new.
- `takeResults()` merges what can only grow with what another tab stored. Levels and settings come from the tab that saved last.
- "Start again" in Settings clears only this game's save.
- Guest, kind and shop ids are stored, so never rename them.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing the rules or words: `node games/fussy-eaters/tools/check.mjs` from the root (about ten seconds). It makes 84,000 problems, works each one out again from the words on screen, and tries every plate and every tray. It also plays weaker and stronger children and loads damaged saves.
- `npm run publish:fussy-eaters` builds `dist/fussy-eaters/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors.

## Status

Complete. Played in the app's built-in browser (Chromium) at the first three sizes, mostly with scripted keys, and every kind and level fits all four. A damaged save was tried too.

Not tested: a real phone or iPad, other browsers, a screen reader, two tabs at once, reduced motion, how the sounds sound, and the game with a child.
