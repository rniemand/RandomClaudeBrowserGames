# Kitted Out

An idle game for children of about 8 to 12. Your avatar bops piñatas, parcels fall out with patches for skins, and the goal is to dress from top to toe in legendary.

Built in December 2026 on request ("an idle\incremental game about collecting skins for your avatar", for two children).

## Files

- `text.js`: names of skins, worlds and rarities, and who wants a photo. No rules.
- `sim.js`: piñatas, parcels, upgrades, photo jobs, time away and checking saves. No page or browser features.
- `art.js`: every drawing, as SVG text. `PIECES` has the 36 skins. `shades()` colours one drawing for all five rarities.
- `sound.js`: the sounds.
- `main.js`: the page, dialogs, input and saving.
- `style.css`: the looks, movements and layouts.
- `tools/check.mjs`: the check.

From `shared/` it uses `basics.js`, `save.js`, `sound.js`, `page.js`, `full-screen.js` and `pad.js`, and only in the check `random.js` and `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash.

## Rules for a children's game

- No links to other sites, accounts, names, tracking or anything sent anywhere.
- **Parcels are never for sale**, not even for the game's own coins. They come from playing. The odds are in the menu, every 10th parcel is Rare or better, and no parcel is wasted: every patch counts towards the next rarity.
- Nothing runs out, nobody loses, and there are no streaks or daily rewards that punish staying away.
- Rarity is shown by stars and words, not by colour alone.

## How it plays

- **Skins:** six worlds × six places (hat, face, body, feet, back, pal). Common is cardboard, Uncommon faded, Rare the real thing, Epic glows, Legendary has gold trim. `PATCHES` says how many patches each needs: 1, 4, 15, 60, 300.
- **Upgrading** takes a press, for the fun of it. It goes to the best rarity the patches allow, and puts the skin on.
- **Strength comes from everything owned, worn or not.** So children can wear what they like.
- **Bopping:** the avatar hits by itself. Pressing or holding adds hits, shortens the walk and fills the party bar. A party doubles strength and counts each pop twice for the parcel.
- **Worlds:** after enough pops a giant piñata comes. Popping it opens the next world. Now and then a golden one holds a Rare parcel or better.
- **Wish:** 40% of the parcels in a skin's own world are then for that skin. It is also always one of the photo rewards.
- **Photo jobs:** `makeShoot()` dresses up at random from what is owned and asks for things that are true of that, so every job can be done. "Dress me" puts that outfit on. The reward is a choice of three parcels.
- **Endings:** six legendary skins worn at once (`legend`), then all 36 (`complete`). Play goes on after both.
- **Three players** can each have a game on one device.

## Balance

The check plays with simulated children. All six legendary takes about 70 minutes of steady play and 2 hours without a single press. All 36 takes about 3 and 5 hours. Real children will be slower. The last world opens after 50 to 95 minutes.

Time away counts at a quarter of the speed, for up to 8 hours and 20 parcels.

## Controls

- **Mouse and touch:** press or hold the stage. Press a skin to wear it, take it off, or upgrade it when it is yellow.
- **Keys:** Space or Enter, held, bops while no button has the focus.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `kitted-out-1` to `kitted-out-3` in localStorage, one for each player, through `SaveSlot`. Saved every ten seconds, after important presses and when the page is left.
- The constructor of `Sim` checks every field. A skin is owned once it has a patch, and its rarity can never be better than its patches allow. So raising `PATCHES` would take rarities away from players.
- `take()` merges what can only grow with what another tab stored.
- World, slot and upgrade ids are stored, so never rename them.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- After changing the rules or words: `node games/kitted-out/tools/check.mjs` from the root (a few seconds). It tries 3,000 photo jobs, the odds, damaged saves and five kinds of player.
- `npm run publish:kitted-out` builds `dist/kitted-out/index.html` in the repo root.
- Then play it at 1280×800, 375×812, 740×360 and 744×1133 and look for console errors.

## Status

Complete. Played in the app's built-in browser (Chromium) at those four sizes, partly with scripted presses and skins.

Not tested: a real phone or iPad, other browsers, a screen reader, reduced motion, how the sounds sound, a whole game by hand, and the game with a child.
