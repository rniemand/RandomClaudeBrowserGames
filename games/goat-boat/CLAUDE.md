# Goat Boat

A spelling game for children of about 8 to 12. The player minds a wizard's shop, with a wand that changes one letter of a word. The thing changes with it: a GOAT becomes a BOAT. Customers ask for something without naming it.

Built in December 2026 on request ("1 more kids game"). Spelling was chosen because the other children's games cover numbers and electricity.

## Files

- `words.js`: the 108 words with their clues and tags, the five chapters, the 30 jobs and the short lines.
- `sim.js`: spells, the shortest way, stars and saves. No page or browser features.
- `art.js`: a drawing for every word, as SVG text.
- `sound.js`: the sounds, and the voice that reads words out.
- `main.js`: the jobs, the table, the wordbook, input and saving.
- `style.css`: the looks and layouts.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules for a children's game

- No links to other sites, accounts, names, tracking or anything sent anywhere. The voice only uses voices that are on the device.
- No clock, and a wrong try costs nothing.
- A child who cannot read a request yet can have it read out.
- Avoid words that are spelled differently or mean something else in another English-speaking country.

## How it works

- Chapters: swap a letter, swap through several words, add, take away, everything.
- A spell must end in a word of the list. Otherwise the wand fizzles, and the made-up word is shown.
- `ok` in a job lists words, or `#tags` that fit a whole kind of thing, so that a job can have several answers. The table shows a clue for every word.
- Stars: three for the shortest way, two for up to three spells more, else one. Being shown a step costs one. Going back in the row of words takes those spells off, so three stars are always possible.
- Help first gives the clue of the next word on the shortest way. The second press gives the letter.
- Spells that add or take away can lead where there is no way on, as each of chapters 3 and 4 has only one of them. Help then says to go back.
- The two first unfinished jobs are open, so nobody is stuck at one.
- **Wordbook**: every word ever made. Pressing one starts free play with it, with all spells, where the owl asks for the nearest missing word. The words form several families without a spell between them, so the owl may send the player back to the book. The check makes sure that every family holds a word from a job.
- The first pig is the king. The last job tells.

## Adding a word or a job

A word needs a clue without the word in it, a drawing in `PICTURES`, and another word one spell away. A job needs a line for `yes`: use `{thing}` in it when several words will do. The check insists on all of this and prints the shortest way of every job. Read those ways: a new word can make a job far easier.

## Controls

- **Mouse and touch:** press a letter or gap, then a letter below.
- **Keys:** the arrows choose a letter, a letter key changes it, Backspace takes the chosen one away once that is allowed. Tab and Enter work too.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `goat-boat-1` to `goat-boat-3` in localStorage, one for each player, through `SaveSlot`. `goat-boat-player` holds who played last.
- `loadSave()` checks every field: stars for each job id, the words found, sound and voice. `takeSave()` merges stars and words from another tab.
- Words and job ids are stored, so never rename them.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing words, jobs or rules: `node games/goat-boat/tools/check.mjs` from the root (a second).
- `npm run publish:goat-boat` builds `dist/goat-boat/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors.

## Status

Complete. Played in the app's built-in browser (Chromium) at those four sizes, mostly with scripted presses.

Not tested: a real phone or iPad, other browsers, a screen reader, reduced motion, how the sounds and the voice sound, and the game with a child.
