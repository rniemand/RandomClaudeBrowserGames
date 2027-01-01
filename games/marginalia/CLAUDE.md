# Marginalia

A word game. The words you spell come alive in the margin of a manuscript: FOX eats HEN, RAIN puts out FIRE. Each page asks for something to happen there. For anybody who can spell, so there is one save and no players to choose from.

Built in January 2027 from `IDEAS.md`.

## Files

- `words.js`: all words. `WORD_LINES` has the 312 things with size, kinds and diet, `DEEDS` what they do to each other, `CHANGES` the 24 words that change the last thing, `PLAIN` the real words that nobody can draw.
- `pages.js`: the 30 written pages, and lines for the pages without end.
- `sim.js`: the rules, the solver, the page maker, `Page` (a game on one page), loading of saves, and the word book's descriptions, which are worked out from the rules.
- `art.js`: `picture(word, tint)`, an SVG for every thing. Beasts, birds, people and so on are one shape each with options.
- `main.js`, `sound.js`, `style.css`, `index.html`: the page.
- `tools/balance.mjs`: the check. `tools/trays.mjs`: finds letters for written pages that have none.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`. No library. These are classic scripts sharing globals, so top-level names must not clash (`mix()` is a shared one).

## Rules

- The margin is a list, oldest first, of at most 7 things. One of each word can be written.
- **After each word the newest thing acts first, on the oldest thing it can, until nobody can do anything more** (`settle()`). So a knight who arrives slays the dragon, and a dragon who arrives eats the knight.
- The first fitting line of `DEEDS` counts, and eating comes after all of them.
- Living things eat only what is smaller. Who has eaten is full, and eats no more until a bell, horn or drum wakes them. BIG and SMALL change a size by 3.
- Some leave something when fed: a hen an egg, a cow milk.
- Adjectives change the last thing in the margin, which the hand points at.
- **A word that does nothing must cost nothing.** Unknown and plain words are free. Never say that an unknown word does not exist: the list is not a dictionary.
- Every thing that is made goes into the word book too.

Two deeds that undo each other would go on for ever. Give one of them `once` or `spent`. The check finds such pairs by scribbling at random, and `settle()` throws after 60 steps.

## Pages

- Goals are short texts: `have FOX`, `gone FIRE`, `full CAT`, `PINK PIG`, `BIG RAT`, `3 bird`. See `isMet()` and `goalText()`.
- **To add a written page,** put a line in `PAGES` with empty letters, run `tools/trays.mjs`, then the check. Saves and seals go by number, so add only at the end. That moves the pages without end along by one, which changes what their numbers mean: avoid it.
- After those, `makePage()` plays forward from a random start and asks for what came of it. The solver then makes sure that there is no shorter way. Two or three words long.
- The page of the day is three words, and four on Sundays. Everybody gets the same one, by their own date.
- **Any change to `words.js` or `makePage()` changes the pages without end and today's page.** Seals stay. A saved game on such a page keeps the words that still fit.
- Gold seal: in as few words as possible without being told a word. Red seal: any other way. Taking words back is free.
- Help first says what sort of word, then the word itself.
- The loose scrap, with all letters and no goal, opens after ten leaves.

## Controls

Press letters, or type. Enter writes, Backspace takes a letter out. The controller map is at the end of `main.js`.

## Saving

Key `marginalia`, through `SaveSlot`: `{ version, sound, page, seals, found, plain, words, helped, day, days, goldDays }`. `page` is the newest leaf, and `words` what was written on it: a game is saved as its words and played again on loading. `seals` is 1 for red and 2 for gold, by leaf. `loadSave()` checks everything. When testing, remove only the keys `marginalia` and `marginalia-damaged`.

## Checks

`node games/marginalia/tools/balance.mjs` (about two seconds): the word tables, sample deeds, every written page, 400 days and 400 pages without end (done in exactly as many words as they say), damaged saves, and 18,000 random margins.

Then `npm run publish:marginalia`, and play it at the sizes in `NEW-GAME.md`.

## Status

Complete. Played in the app's built-in browser (Chromium) at 1280x800, 1024x768, 744x1133, 375x812 and 740x360: keys, scripted presses, taking back a word while the margin plays, both steps of help, reloading in the middle of a page, the page of the day, the loose scrap, the word book, and a made-up controller.

Not tested: a real iPad or phone, a finger, a real controller, browsers other than Chromium, a screen reader, two tabs at once, how the sounds sound, and how hard people find it. The list of plain words was written from memory, so some common words are missing.
