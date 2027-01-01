# Face the Music

An incremental about a marching band. You beat a bass drum at creatures that want the whole world quiet, hire musicians who play by themselves, and move from street to street. Every fifth street has a boss, to be beaten before the song ends.

Built in December 2026 on request: a game that plays like Clicker Heroes, with real choices. Title, theme, names, art, texts and sounds are original. **Keep it that way.**

## Files

- `data.js`: musicians, skills, duets, rumours, reputations, bosses, places, with their texts and their own numbers. Some texts repeat numbers from `sim.js`: change both.
- `sim.js`: every rule, big numbers as text (`bigNumber()`), time away and checking saves. No page, drawing or sound.
- `art.js`: every drawing, as SVG text: `musician()`, `beast()`, `scenery()`, `mark()` for a section.
- `sound.js`: effects, and the music. Everybody hired adds a part to it.
- `main.js`: the page, input, hints, dialogs, saving, loop. `style.css`.
- `tools/balance.mjs`: the check.

From `shared/` it uses `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. No library.

These are classic scripts sharing globals, so top-level names must not clash. `sim` pushes to `sim.events`, and `HEARD` in `main.js` turns them into sound and pictures.

## How it plays

- **The beat:** a ring closes every 0.6 seconds. The first press within 0.13 seconds of it does five times the damage and adds a step of groove (+10% for every press). Fast pressing is worth less than twice as much as keeping time, so nobody needs to wear out a hand. Holding gives a steady plain press.
- **The band** (`PLAYERS`, 12 and you): three times as loud every 25 levels, lessons at 10, 25 and 100, and at 50 a style for this tour: "Show-off" for themselves or "Team player" for the section's own bonus.
- **Front row** (3 places, up to 5): three times as loud, and each musician does something of their own there. Six pairs make a duet. It cannot change while a boss listens.
- **Sore spot:** one section does double damage, changing every five streets (`SORE`).
- **Bosses** (`BOSSES`, 5 in turn, `HUSH` at street 150): each has a trait that asks for something else. After a loss the band goes back one street, beats 25 monsters and tries again by itself.
- **Skills** (6) are learned when somebody reaches level 25, and kept for good. They multiply each other. Dead stop is silent for three seconds first, so it has to be timed.
- **Farewell** (prestige) from street 35: roses, each 2% louder for good, and spent on `RUMOURS`. The player also picks what the band is known for (`FAMES`): thumpers (pressing), sleepwalkers (not pressing) or show-stoppers (skills). Until street 6 all roses can be taken back, to try another way.
- Streets up to 70% of the furthest ever reached have only 4 monsters, so later tours start fast. A later tour starts with Pip, so it works without a press.
- Street 150 ends the story. Streets go on to 1000 (`LAST_STREET`), which keeps every number below `MAX` (1e300).

## Balance

`HEALTH`, `STEP`, `COINS` and `loud` of the musicians set the pace. A musician's `loud` follows about `cost` to the power 0.72, so older ones stay worth levelling. `refresh()` must run after any change to levels, lessons, styles, the front row, rumours or fame.

From `balance.mjs`. Real people have not been measured and will be slower.

| Player | First farewell | Street 100 | The Hush beaten |
|---|---|---|---|
| Keeps the beat, times skills (thumper) | 53–55 min | about 1.8 h | 3.5–4 h |
| Half the beats, looks now and then | 65–77 min | 2.2 h | 4.5–4.9 h |
| Never presses, looks once a minute (sleepwalker) | 57–140 min | 2.5–3.6 h | 4–6 h |
| Show-stopper with timed skills | 53–55 min | 1.9 h | 4.3–5.3 h |
| Keeps the beat, never uses a skill | 80–90 min | 5.6–6.9 h | 10 h or more |

- The first 50 streets go by in 10 to 20 minutes, with a new musician every minute or two. The first wall is around street 70.

- Using skills as soon as they are ready loses several times as many bosses as timing them.
- Without a farewell nobody gets much past street 100 in 14 hours.
- Learned while tuning: the drum's damage must stay small for each level, or its low price makes the band pointless.

## Controls

- **Touch and mouse:** press the street. Everything else is a button.
- **Keys:** Space or Enter drums, 1 to 6 skills, left and right streets, S stay or go on, B how many levels, Q W E tabs, Esc menu. A button pressed by hand loses the focus, so that Space drums again.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `localStorage` key `face-the-music`, through `SaveSlot`: `sim.save()` with `version: 1`, `page` (settings and hints) and `tab`. Saved every ten seconds, after a boss, a farewell or a rumour, and on leaving. A boss fight, skills at work and groove are not saved.
- `load()` checks every field. A save that cannot be read is copied to `face-the-music-damaged`.
- All ids in `data.js` are stored: **never rename them**. Rumours worth more roses than were ever thrown are given back, so raising a price can take rumours away from players.
- **Time away:** the band earns half its rate, for up to 8 hours, from one minute on. Once the clock has gone back by five minutes or more, nothing is paid until an hour has been played (`distrust`), so moving the clock back and forth does not pay.
- **Two tabs:** when another tab saves, this one stops and offers to take over.

When testing in a browser, remove only this game's two keys. All games at the same address share localStorage.

## Checks

- After changing the rules: `node games/face-the-music/tools/balance.mjs` from the root (under 10 seconds). It tries prices, big numbers, a lost boss, the beat, a moved clock, farewells and about 1,000 damaged saves, then plays with nine kinds of player. A number sets the hours.
- `npm run publish:face-the-music`, then play at 375×812, 744×1133, 740×360 and desktop size.
- In the console, `sim`, `drum()` and `tick(dt)` are reachable by name. Dialogs stop the game, so close them first.

## Status

Complete. Played in the app's built-in browser (Chromium), mostly by script, with screenshots at the four sizes: bosses won and lost, a farewell, rumours, time away, a moved clock, the ending, a second tab, a damaged save and starting again.

Not tested: a real phone or iPad, Safari, how it sounds, how the beat feels at full speed (the pane showed only a few frames a second), a screen reader, reduced motion, and a whole game by a person.
