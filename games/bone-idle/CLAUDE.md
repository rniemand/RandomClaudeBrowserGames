# Bone Idle

Incremental game about a museum of prehistoric beasts, run by somebody who has never seen one. Build beasts bone by bone, stop before the Professor objects, spend the money on room, trust and diggers, and leave town before anybody looks too closely.

The user asked for it in December 2026: "another game similar to ai-slop-incremental", because that one is fun. The theme, title and rules were left to us. It is a sibling, not a copy: the money comes from beasts that the player made, and making them is push-your-luck. Keep it that way. **Name no real museum, university, product or person.**

## Files

- `text.js`: names of the bones, the Professor's objection to each, names of beasts, remarks.
- `sim.js`: rules, balance, saves. No drawing or browser features. `Sim` is the game.
- `art.js`: draws every bone (`DRAW`), puts them together (`pose`), the workbench (`Bench`) and the gallery (`Gallery`).
- `sound.js`: synthesised effects. Each bone is a higher note on a xylophone.
- `main.js`: input, shop, dialogs, tips, saving, time away, main loop.
- `tools/balance.mjs`: simulated players, and checks of the rules and saves.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `random.js` and `tools/rules.mjs`. No three.js.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound, notes and letters.

## Features

- **Building:** add one of three bones. Each card shows the wow it adds and the doubt there will then be, which is the chance that this very bone makes the beast fall apart. The first bone is always safe. More wow and more doubt: another animal, a second head or tail, things that were never alive. Head, limb and tail together: ×1.5. What people are mad about: ×2. Plaster halves the doubt.
- **Finishing:** *put on show* pays at once and takes a plinth if the beast is better than the worst one there. *Publish* digs instead. This is the choice between earning now and the next layer.
- **Falling apart** sells for a quarter and brings the Professor's letter about that bone. Each of the 24 letters and each of the 64 species (first head and first tail) adds 1% pay for good.
- **Visitors** are the lesser of what the beasts draw and what there is room for.
- **Signs** claim from Honest (×0.6 pay) to Shameless (×3.2). From Modest up, each step needs three times the trust. **The Professor** calls about every 2.5 minutes, sooner if the signs overdo it. If he can believe them he gives 25 s of pay. If not, the museum closes for 45 s and the signs drop to what he believes. A doorbell gives 8 s of warning before he is inside.
- **Layers:** diggers and publishing get to the next of 12. Bones from one layer further down draw ×2.1 and tickets cost ×1.45, so every layer is a reason to refill the plinths.
- **Apprentices** build beasts by themselves. Good ones get a plinth, the rest are published. **Ideas** (21) last as long as the museum.
- **Leaving town** (prestige, from layer 6) pays letters for ten lasting `TITLES`, then a choice of six `TOWNS` with their own rules. The first time leaving each gives 35% more pay and digging. Layer 12 is the ending; play can go on after it.

Keys: A S D (F) add a bone, G show, H publish, 1–9 and 0 buy the row with that number, B amount, Q W E R T tabs, Z X signs, L leave, M sound, Esc menu.

## Balance

All numbers are at the top of `sim.js`. `refresh()` combines them into `sim.fx` and `sim.now`, and must run after anything that changes them. Many descriptions repeat numbers, so change both.

Pace from `balance.mjs`. Real people will be slower.

| Player | Layers 1 to 5 (min) | First move | Ending |
|---|---|---|---|
| Weighs wow against doubt | 1, 3, 7, 12, 23 | 36 min | 3.3 h |
| Turns the signs up and down | 1, 3, 6, 11, 21 | 31 min | 3.0 h |
| Stops at 8% doubt | 1, 3, 8, 14, 28 | 46 min | 3.5 h |
| Any bone, slowly | 2, 5, 11, 20, 37 | 56 min | 5.0 h |
| Only publishes | 1, 6, 21, 34, 51 | 83 min | 4.5 h |
| Always buys the cheapest | 1, 4, 9, 19, 41 | 93 min | 6.4 h |
| Stops building after 3 minutes | 1, 3, 13, 31, 67 | 134 min | 10 h |

- The ending usually comes in the seventh town. Towns after the second take 19 to 26 minutes each for a good player.
- The longest wait before something can be bought is about 2 minutes, or 11 for somebody who builds nothing.
- Always shameless signs are slightly worse than believable ones. Turning them down for the Professor is about 10% better.
- Knight of the Spade is the title that matters most: without it the ending comes at 8 h. Doctor of Tickets saves an hour. The others are worth little to a simulated player.

Learned while tuning:

- **Wow has to add up, not multiply.** When every bone multiplied it, the best play was to lose nine beasts out of ten for one enormous one.
- Everything in `IDEAS` and `TOWNS` with the name of a field in `fx` is multiplied into it. A field called `cost` in `fx` once multiplied all prices by the prices of the ideas. It is called `build` for that reason.
- `school` is both a title and a thing that gives trust, so check the kind as well as the id.
- If apprentices grew stronger with a title, building by hand stopped mattering. Now that title draws more visitors instead.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `bone-idle-save`: `{ saved, tab, state }`, with `state` from `Sim.save()`. Saves every 10 s, after a new layer, a move or a title, and when the page is hidden.
- `load()` checks every value itself. **A new field must go in both `save()` and `load()`.** New rooms, ideas, titles and so on start at 0 in old saves. Do not rename their ids, nor those in `KINDS_OF_BONE` and `PARTS`: beasts, species and objections are stored by them.
- The cards and the beast on the bench are saved. What people are mad about is not.
- `load()` refuses any other `SAVE_VERSION`, so raising it without a conversion loses every save. An unreadable save is copied to `bone-idle-save-damaged`.
- Another tab taking over stops this one.
- Time away (`catchUp()`): full speed for under a minute, otherwise 50% for at most 8 hours. Warden of the Night raises both. Digging and apprentices go on too. The Professor waits, and signs that he would not believe count as the boldest that he would.
- The menu has export, import (base64 text) and a reset that asks twice.

## Checking changes

- `node games/bone-idle/tools/balance.mjs` from the repo root, about 10 s. The argument is the most hours to play (10 by default). It stops with an error if a card does not do what it says, beasts fall apart more or less often than shown, a town can get stuck, or a save does not survive, trying about 2,500 damaged saves.
- In the console `sim` is reachable by name, and `advance(1)` moves time on by hand.

## Watch out for

- Shop rows are never rebuilt or really disabled (`aria-disabled` instead), so they keep the keyboard focus. Their number keys must stay fixed: hidden rows keep their number.
- Time stands still while a dialog is open, so that the Professor cannot call unseen.
- A new bone needs a drawing in `DRAW`, names in `BONES`, and an objection. `sizeOf()` guesses how much room each part takes: raise it if a drawing is cut off.
- With the fourth bone the cards get narrow. Check names there, and at 375x812, 740x360 and 744x1133 (a tablet held upright has its own card layout).
- Every `font` shorthand resets the figures to old-style ones in this typeface, hence the `!important` at the top of `style.css`.

## Status

Complete. Tested in the built-in browser at 1280x800, 375x812 and 740x360. A script pressing the page's keys, with time moved on by hand, played the source version from a new game through all six towns to the ending. Time away, damaged saves, import, reset, a second tab and a save that fails were tried in the source version too.

- **Whether it is fun, and whether the pace feels right, has not been judged by a person.**
- Not tested: a real phone or touch, how it sounds, reduced motion, storage blocked from the start, browsers other than the built-in one, the published file opened from disk.
