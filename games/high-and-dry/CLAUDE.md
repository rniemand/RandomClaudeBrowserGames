# High and Dry

3D incremental game about a city that sank a thousand years ago. Heave it out of the sea one street (one level) at a time, choose what stands on each, and find out at the last level what it stands on: a giant turtle that took a nap.

The user asked for it in December 2026: "an epic 3d idle/incremental game where it is as visually pleasing to play just as it is fun to level up in". The theme, title and rules were left to us. Both halves of that sentence count: **every level must change the city in a way that can be seen**. The turtle is a surprise: keep it out of the tile, the icon and the help.

## Files

- `text.js`: names of the 48 levels, and the six carvings, which hint at the turtle.
- `sim.js`: rules, balance, saves. No drawing or browser features. `Sim` is the game.
- `models.js`: shape of the hill, and where every house stands. Houses, quarters, wonders, citadel and turtle come from the library.
- `world.js`: scene, light and colours of the six seas (`LOOKS`), water and sky shaders, camera, effects, quality levels, small pictures for the cards.
- `sound.js`: synthesised effects and the wash of the sea.
- `main.js`: input, cards, shop, dialogs, saving, time away, main loop.
- `tools/balance.mjs`: simulated players, and checks of the rules and saves.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. three.js comes from jsdelivr, with bloom from its addons.

Its models are in the library, `shared/assets/`: `actors/sea-turtle`, `buildings/sea-city`, `buildings/sea-wonders`, `nature/high-sea`, with the kit `high-and-dry`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `hear()` in `main.js` turns them into sound, effects and notes.

## Features

- **Heaving:** hold Space, the bar or the sea, and let go inside the gold mark. A press under 180 ms starts a breath that lasts until the next press, for those who cannot hold. A perfect heave pays 3 seconds of gold and lift, others less. Every perfect one adds 5% to the **swell**, and the tenth starts a **great wave**: everything ×2 for 20 s.
- **Levels:** lift raises the city. Each of the 48 levels brings up one plot and a choice of three quarters. A quarter counts half as much again for each neighbour it likes, plots lower down count for more, grand ones count double. The figures on a card include all of that.
- **Shop:** gold raises the level of a kind. Every 20 levels it doubles. Harbours come at level 6, libraries at 13, observatories at 21.
- **Terraces:** six. Each one finished brings a carving and a choice of **wonder** (nine exist), all of which are models in the scene.
- **Mantas** bring gold, lift or a doubling when called.
- **Diving** (prestige, from level 20) pays pearls for ten lasting `GIFTS`, then a choice of six `SEAS` with their own light and rules. The first dive from each sea gives 35% more gold and lift, any other 12%. A dive pays in full only 4 levels further than the last, and 40% before that.
- **Level 48** is the ending. Play can go on after it.

Keys: Space heave, A S D (F) choose a card, 1–9 and 0 buy the row with that number, B amount, C manta, Q W tabs, X dive, arrows turn and zoom, M sound, Esc menu.

## Balance

All numbers are at the top of `sim.js`, and `needOf` sets the lift for each level. `rates()` works out everything from scratch. Many descriptions repeat numbers, so change both.

Pace from `balance.mjs`. Real people will be slower.

| Player | Levels 1, 5, 12, 20 (min) | Dives | Ending |
|---|---|---|---|
| Heaves well, shops well | 0.2, 2.6, 11, 26 | 7 | 2.4 h |
| Misses half | 0.3, 3.4, 15, 36 | 9 | 3.7 h |
| Takes any card | 0.2, 4.9, 36, 56 | 14 | 7.2 h |
| Heaves now and then | 0.6, 6.3, 25, 62 | 15 | 8.1 h |
| Never heaves after 2 minutes | 0.2, 4.3, 39, 109 | 30 | 12.5 h |
| Takes homes whenever offered | 0.2, 4.9, 25, 90 | 20 | 13.9 h |

- Good play waits at most 1 minute for something to buy and 10 for a level.
- Who never dives gets stuck around level 36. That is meant, and the game says from level 20 that the city can dive.

Learned while tuning:

- **The last factor in `needOf` sets the length of the game.** From 3.7 to 3.85 took a good player from 1.9 to 3.8 h, and left the one who only takes homes unfinished after 24.
- Income ran away whenever two things that multiply grew with the level. Hence the exponent below 1 on markets, and doublings every 20 levels rather than 10.

## Drawing

- **The hill stands still and the sea sinks** (`world.sea`), with the camera following. So nothing on the hill has to move as the city rises.
- Houses are instanced, one mesh for each piece, so draw calls hardly grow: 31 at the start, 65 at level 47 (460,000 triangles). `born` makes new ones pop up in the vertex shader.
- Quality has four steps: sharpness, bloom, then shadows. `keepPace()` goes down when frames are slow, and back to full for good if the lowest is hardly faster, because then something else sets the limit (such as a browser that saves power at 30 a second).
- Measured at 1280x800 on an RTX 5070 Ti: 1 to 2.3 ms a frame at full quality for all stages, 3 ms at 4K.
- Reduced motion stops the camera from turning by itself and from shaking.
- `world.covered` moves the city up, out from under the cards.

## Controls

- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `high-and-dry-save`: `{ saved, tab, state }`, with `state` from `Sim.save()`. Saves every 10 s, after a level, a gift or a dive, and when the page is hidden.
- `load()` checks every value itself. **A new field must go in both `save()` and `load()`.** Do not rename ids in `KINDS`, `WONDERS`, `GIFTS` or `SEAS`, and keep `RINGS`: plots are stored by position.
- Cards are not saved. They follow from the seed, so a reload shows the same ones.
- `load()` refuses any other `SAVE_VERSION`, so raising it without a conversion loses every save. An unreadable save is copied to `high-and-dry-save-damaged`.
- Another tab taking over stops this one.
- Time away (`catchUp()`): half speed for at most 8 hours, or full speed for 16 with the Night Watch. Plots wait to be chosen, unless there is a City Council.
- The menu has export, import (base64 text) and a reset that asks twice.

## Checking changes

- `node games/high-and-dry/tools/balance.mjs` from the repo root, about 10 s. The arguments are the most hours to play (24 by default) and part of a player's name. It stops with an error if a card does not do what it says, a player who dives does not reach the end, or a save does not survive, trying about 1,000 damaged saves.
- In the console `sim` and `world` are reachable by name, and `advance(1)` moves time on by hand.
- Look at the city early, halfway and complete, and in more than one sea: colours that work at dawn can fail at night.

## Watch out for

- Shop rows are never rebuilt or really disabled (`aria-disabled` instead), so they keep the keyboard focus. Their number keys must stay fixed: hidden rows keep their number.
- Time stands still while a dialog is open.
- With four cards (the Old Map) they get narrow on phones: "Observatories" just fits.
- New points in the spray need a time of birth long ago, or they show as one black ball.
- Every `font` shorthand resets the figures to old-style ones in this typeface, hence the `!important` at the top of `style.css`.

## Status

Complete. The source version was tested in the built-in browser at 1280x800, 375x812 and 740x360. A script pressing the page's keys played it to level 11; later stages, the dive and the ending were set up from the console. Time away, damaged saves, import, reset, a second tab, reduced motion and missing WebGL were tried too.

- **Whether it is fun, and whether the pace feels right, has not been judged by a person.**
- Not tested: a real phone or touch, a slow computer, how it sounds, browsers other than the built-in one.
