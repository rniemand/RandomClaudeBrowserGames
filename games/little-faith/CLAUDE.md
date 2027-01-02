# Little Faith

A deck-building card game. You are the god of something very small, such as doorknobs, and win followers from rival gods. A journey is nine villages of five days each, with a great god in every third one.

For anybody who can read, adults first. Built in January 2027 from `IDEAS.md`, where it was called Small Gods. That is the title of a well-known novel, so it was changed. Names, rivals, art and text are our own; keep them that way.

## Files

- `cards.js`: all tables, with their texts: `CARDS`, `WORDS`, `GODS`, `RIVALS`, `OFFERINGS`, `GIFTS`, `RANKS`, `PLACES`. Its header says how a card is written.
- `sim.js`: the rules. `Contest` is one village, `Run` a journey, `Book` what lasts. `s` of the first two is plain data.
- `art.js`: every picture, as SVG text. `sound.js`: effects and a harmonium. `main.js`: page, keys, controller, dialogs, loop.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js` (only `popUp()`), `full-screen.js` and `pad.js`, and in the check `tools/rules.mjs`. No library.

It is drawn flat, not in 3D: nine people, their marks and ten cards have to be read at a glance on a phone. So it uses no models from `shared/assets/`.

These are classic scripts sharing globals.

## Rules

- **Belief** goes from -3 (devout to the rival) over 0 to 3 (devout to you). There is no health: after the fifth evening whoever has more followers wins, and a draw goes to the player.
- **A day:** three prayers, five cards. The rival's evening is planned at dawn and always shown. It aims at **places, not people**, so changing places is a way to dodge.
- **The evening**, in this order: Milking Stool, puddles, Peer Pressure, Welcome Mat, then the rival's acts.
- **Doors and puddles belong to the place.** Charms, Stubborn and Doubt go with the person.
- **Doors:** when a card sways somebody at a Door, everybody at another Door whom the card did not touch is swayed 1. Once for a card, and only for cards, not for habits or puddles.
- **Winning at once:** all nine, or the god's own way (`goal`, `far()`), at any moment. Only the god who is played has that way, but any god can draft any card.
- **After a village:** a card out of three (half of them from the god's own domain), then the gift that was shown on the road. Losing costs a candle and the gift, and the journey goes on. The last great god has to be beaten, again and again while there are candles.
- **Gods** open by villages won in all journeys (`from`), so losing journeys counts too. **Ranks** (`RANKS`) add up, and winning at the highest one opens the next, for that god only.

## Rules not to break

- Whose people are whose must never rest on colour alone: the marks below them are round or square, and yours smile. `apart()` gives a rival another colour when it is too near the god's.
- Everything that will happen in the evening is shown, apart from who stands where after "mix".
- Chance is part of the save (`seed` and `n`), so a loaded village goes on the same.
- A card's text must fit on it: 150x210 with a picture of 84. About 90 letters.

## Balance

Simulated players look one card ahead and know the rival's evening. A person plans further but overlooks more; how the two compare has not been tested.

| God | Usual | Takes no cards | Hardest rank |
|---|---|---|---|
| Nobb | 66% | 22% | 24% |
| Plish | 77% | 1% | 28% |
| Mumm | 68% | 5% | 18% |
| Odwin | 69% | 1% | 31% |
| Hesper | 64% | 18% | 30% |
| Tarry | 69% | 13% | 26% |

These are shares of 200 journeys won (100 for the last two columns), so a few points either way mean nothing.

- `MIGHT` in `sim.js` is the lever for how hard the rivals are, by act. Small changes matter: one more person pulled a day in the second act costs about ten points.
- The check fails outside 40 to 97% for a usual player, or if a god wins under 4% or over 75% of its villages in the second way. Tarry is near the top with 71%.
- `cards` prints what each card and offering is worth, from random drafts. All cards were within 1.5 of the mean at the last look. The top was Peer Pressure, the bottom Moth Holes, which has been made stronger since.

## Showing it

The rules settle at once and push `events`, each with `now`, the village just after it. `main.js` shows them one by one (`PAUSE`), with `shown` in place of `contest.s`. Any press calls `hurry()`, which shows the rest at once. The save is written before the showing starts.

`#step` is the one dialog for everything between villages. `showPhase()` opens what `run.s.phase` asks for.

## Controls

- **Touch or mouse:** press a card, then a person, or drag it there. Cards without a target have a button, or are pressed twice. Pressing a person, a habit or the sign at the top explains it.
- **Keys:** arrows move a ring, Enter presses, 1 to 0 cards, E end of day, V deck, Esc back or menu.
- **The ring (`here`, `ring`) is kept apart from the focus**, because `shared/pad.js` takes the focus away before it sends a key.
- **Controller:** the map is at the end of `main.js`.

## Saving

One player, `localStorage` key `little-faith`, written after every card, evening and choice. Cards are stored by id, with `+` when gilded. **Never rename an id** of a card, god, rival, offering or gift, and never move a rank. `Run.read()` checks everything and drops a journey that makes no sense; `Book` keeps the rest.

When testing in a browser, remove only this key.

## Checks

- `node games/little-faith/tools/balance.mjs` from the root (about 5 seconds): every card with every god, the rules, 2,500 damaged saves, and journeys by simulated players. Add a number for more journeys, `cards` for the worth of each card (`60 cards` takes about 20 seconds), `loose` to see numbers without failing.
- `npm run publish:little-faith` after any change. Then play at 375x812, 744x1133, 740x360, 1024x768 and 1280x800.
- In a hidden browser pane a made controller seems dead, because `pad.js` sees too few frames. Replace `requestAnimationFrame` with a timer there.

## Status

Complete. Played in the app's built-in browser (Chromium), mostly by script, with some real clicks, a drag and keys, at the sizes above. A made controller played from the title page into the second day.

Not tested: a whole journey by a person, so how hard it feels is a guess; a real iPad or phone, Safari, a real controller. Nobody has listened to the sound yet.
