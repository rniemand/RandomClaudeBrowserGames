# AI Slop Incremental

Incremental game about a data centre that fills feeds with AI pictures nobody asked for. Post pictures by hand, spend the money on chips, racks, power and cooling, train better models, pop the bubble and start again somewhere odder.

The user asked for it in December 2026: a game with this title about building a data centre ("buying chips, racks, compute, power, etc."), with a core loop that is fun. The title is theirs. **Name no real company, product, model or person.** Looks Good to Me is also about AI but is played *as* the AI: keep the two apart in look, jokes and rules.

## Files

- `text.js`: words of the pictures (`WHO`, `WHAT`, short `TAGS`), comments under posts, company names.
- `sim.js`: rules, balance, saves. No drawing or browser features. `Sim` is the game.
- `art.js`: draws every picture from its two words (`pictureOf`), and the hall with racks, fans and smoke (`Hall`).
- `sound.js`: synthesised effects.
- `main.js`: input, shop, dialogs, tips, saving, time away, main loop.
- `tools/balance.mjs`: simulated players, and checks of the rules and saves.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No three.js.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound, notes and pictures.

## Features

- **Posting:** pick one of four prompts, once a second. Sharing a word with the last post builds a chain; the eighth goes viral (all pay ×2 for 20 s). A post that does not link halves the chain. Each trending word pays ×3, a picture never made before ×4. All 64 pictures go in an album that adds 1% pay each, for good.
- **Chips** need a slot in a rack. When racks are full, the weakest chip makes way and part of its price comes back. `hot` chips are cheap and greedy, `cool` ones the other way round.
- **Power and heat:** chips draw power, and getting rid of their heat draws up to four times as much again. Cooling lowers that. Too little power is a brown-out: everything slows. Dirty power is cheap, but smoke costs up to half the pay.
- **Clock:** compute grows with the speed, power with its cube.
- **Training** takes 0 to 75% of the compute away from earning. Each of the 12 models pays ×1.6 and brings new hardware or words for pictures.
- **Rented compute** needs no rack or power. **Ideas** (21) last as long as the company.
- **Popping the bubble** (prestige, from model 6) pays buzzwords for nine lasting upgrades (`WORDS`), then a choice of six `SITES` with their own rules. The first pop at a site gives a star: 35% more pay and training. Model 12 is the ending; play can go on after it.

Keys: A S D F (G) post, 1–9 and 0 buy the row with that number, B amount, Q W E R tabs, C V clock, Z X training, P pop, M sound, Esc menu.

## Balance

All numbers are at the top of `sim.js`. `refresh()` combines them into `sim.fx` and `sim.now`, and must run after anything that changes them. Many descriptions repeat numbers, so change both.

Pace from `balance.mjs`. Real people will be slower.

| Player | Models 1 to 5 (min) | First pop | Ending |
|---|---|---|---|
| Plans posts, shops well | 1.4, 3.3, 6, 11, 19 | 36 min | 4.6 h |
| Posts anything | 1.7, 4, 8, 14, 23 | 41 min | 4.9 h |
| Never posts after the start | 2.5, 8, 18, 30, 47 | 75 min | 6.7 h |
| Always buys the dearest | 1.4, 3.6, 9, 15, 22 | 32 min | 4.9 h |
| Always buys the cheapest | 1.4, 3.5, 9, 16, 22 | 33 min | 4.6 h |

- The ending comes in the seventh or eighth company. Later companies take 23 to 52 minutes each.
- The longest wait before something can be bought is under 2 minutes.
- Training with 25% ends at 5.5 h, with 75% at 4.2 h.
- Without racks, power, ideas, training or changing the clock, nobody gets past model 5 in 2.5 hours. Without cooling or rented compute they get to 7 and 6.
- Deep is the one buzzword the ending needs. Without any one of the others it still comes in 4.2 to 5.6 h.

Learned while tuning:

- Without `goal`, the best play was over a hundred three-minute companies. Now a pop pays in full only for a better model than any sold before, and otherwise a quarter (`STALE`).
- Training uses the cube root of its share of the compute, so that a small share is already worth having.
- Judge a purchase at the best clock speed (`peak`), not at the present one. In steps of 10% many useful things seemed to add nothing, so `peak` uses finer steps. The shop shows the same figure.
- Being a little short of power at the best speed is normal. The brown-out warning shows only below 97% and off the best speed.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `ai-slop-incremental-save`: `{ saved, tab, state }`, with `state` from `Sim.save()`. Saves every 10 s, after a new model, a pop or a buzzword, and when the page is hidden.
- `load()` checks every value itself. **A new field must go in both `save()` and `load()`.** New chips, ideas, buzzwords and so on start at 0 in old saves. Do not rename their ids, nor those in `WHO` and `WHAT`, which the album uses.
- Not saved: the prompts on offer, trends and a viral spell.
- `load()` refuses any other `SAVE_VERSION`, so raising it without a conversion loses every save. An unreadable save is copied to `ai-slop-incremental-save-damaged`.
- Another tab taking over stops this one.
- Time away (`catchUp()`): full speed for under a minute, otherwise 50% for at most 8 hours. Always-on raises both. Training goes on too.
- The menu has export, import (base64 text) and a reset that asks twice.

## Checking changes

- `node games/ai-slop-incremental/tools/balance.mjs` from the repo root, about 10 s. The argument is the most hours to play (10 by default). It stops with an error if swapping chips makes a profit, a brown-out cannot be recovered from, or a save does not survive, trying about 1,600 damaged saves.
- In the console `sim` is reachable by name, and `advance(1)` moves time on by hand.

## Watch out for

- Shop rows are never rebuilt or really disabled (`aria-disabled` instead), so they keep the keyboard focus. Their number keys must stay fixed: hidden rows keep their number.
- Below 701 px wide, or 521 px high, prompts show the short `TAGS`. Check new words there: 375x812 and 740x360.
- Notes in the hall sit on the left so they do not cover the last post.

## Status

Complete. Tested in the built-in browser at 1280x800, 375x812 and 740x360. A script pressing the page's keys, with time moved on by hand, played the source version from a new game through all six sites to the ending. In the published file: posting, buying by keyboard, time away, damaged saves, import, reset, a second tab and a save that fails.

- **Whether it is fun, and whether the pace feels right, has not been judged by a person.**
- Not tested: a real phone or touch, how it sounds, reduced motion, storage blocked from the start, browsers other than the built-in one, the published file opened from disk.
