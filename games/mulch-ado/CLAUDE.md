# Mulch Ado

A 3D incremental on an allotment at dusk. Undead vegetables shuffle towards a giant shredder. Thump them flat, sweep them into the blades, spend the mulch, breed them, and ring the bell for a horde.

Built in December 2026 on request: a game like [ShredDead](https://store.steampowered.com/app/4704520/ShredDead/) (Steam), an incremental zombie shredder with a rooftop crew, a skill tree, loot, evolving zombies and a "Call the Horde" button. Its reviews like the shredder and the variety of units. They dislike upgrades that are all "more damage", a pointless prestige and never being under pressure. The design answers those. Title, theme, names, art, texts and sounds here are original. Keep it that way, and keep it free of blood: it is vegetables.

## The idea to keep

**Beaten is not paid.** A vegetable without health lies flat for a few seconds. Swept into the blades it pays in full and feeds the rush; left there it rots for about a third. Before this, pressing earned less than doing nothing. After changing the rules, check that a player who sweeps still earns clearly more than one who only watches.

## Files

- `sim.js`: every rule and number, checking saves, and `Pilot`, a player for the check. No page, drawing or sound.
- `models.js`: the vegetables, bosses, neighbours, shredder and scenery that the game takes from the library, as merged simple shapes.
- `world.js`: `World` draws a `Sim` and never changes it. `resize(inset)` keeps the field clear of the panel and the buttons.
- `panel.js`: the panel with its five tabs. `main.js`: input, hints, dialogs, flying numbers, saving, loop. `sound.js`, `style.css`.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/allotment-crew`, `actors/undead-vegetables`, `scenery/allotment`, `things/allotment-tools`, with the kit `mulch-ado`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim.step()` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## How it plays

- **One hand, two jobs** (`handWork()`): held still it thumps, moving it sweeps what is inside, up to `grip` in weight. A flick is finished after the finger lifts.
- **The blades** (`chew()`) take `maws` at a time. Who waits longer than `PATIENCE` bites the gate and cools the rush, so sweeping in too many is a mistake.
- **Rush** (`heat`): better pay, faster neighbours, more vegetables. Things swept in feed it far more than those that walk in.
- **Kinds** (`KINDS`, 6) each need something else: carrots run, onions lose one layer a hit, chillies burst, pumpkins are heavy, garlic halves the neighbours' damage.
- **Strains** (`STRAINS`): one of two for each kind, bought with seeds, swapped for free. **Plant food** (`dial`) makes the quiet field tougher and richer, as far as the player dares.
- **Neighbours** (`CREW`, 5) work by themselves. **Tricks** (`TRICKS`, 4) mostly land at the circle.
- **Hordes**: the player rings the bell. Every third has a boss. Those that glow can be stopped by thumping twice. If the gate breaks, nothing is lost. The 15th ends the story, and they go on after it.
- **Finds** (12, five levels) come from golden marrows, every third horde, or seeds. Only a few can be used at once.
- **Seasons**: from horde 6 a new season gives rosettes for `PERKS`, most of which change a rule. It is never needed to finish.

## Balance

`TOUGHER` (`LATE` from horde 14), `QUIET` and `RICHER` set the pace: health per horde beaten in hordes and in the quiet field, and pay. The check prints when simulated players win each horde. The figures differ by 20 minutes or more between runs, mostly at the last hordes. Real people have not been measured.

## Controls

- **Touch:** hold to thump, drag to sweep. **Mouse:** the same, and the circle follows the pointer.
- **Keys:** arrows or WASD, Space to press, 1 to 4 for tricks, U upgrades, B bell, Esc or P pause.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

`localStorage` key `mulch-ado`: settings, hints seen, the time, and `state`, which is `sim.saved()`. The fields are those of `freshState()`; `checkState()` checks each one. Upgrades, kinds, strains, finds and perks are stored by id: do not rename them. A horde under way is not saved.

Saved every ten seconds, soon after buying, after a horde and on leaving. If another tab has the game, the older one stops. Time away pays part of the usual rate, for four hours at most.

When testing in a browser, remove only this game's key. All games at the same address share localStorage.

## Checks

- `node games/mulch-ado/tools/balance.mjs` from the root (about 15 s): the tree, sweeping, a lost horde, saves, and kinds of player over whole seasons.
- `npm run publish:mulch-ado`, then play at 375×812, 744×1133, 740×360 and desktop size.
- In the console `play.sim`, `world`, `panel` and `tick(dt)` are reachable by name. `new Pilot(play.sim, 'keen')` plays: call its `step(dt)` before each `tick(dt)`.

## Status

Complete. Played in the app's built-in browser (Chromium) at the four sizes above, mostly by script.

Not tested: a real phone or iPad (touch feel, frame rate in a late horde, sound), Safari, and how hard and how long it is for real people.
