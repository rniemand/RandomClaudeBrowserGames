# Fare Fight

An action roguelike. Everything ever left behind on the school bus has come alive and wants its seat back. You are the bus driver: run, let the weapons aim and work by themselves, keep the bus going to the school.

Built in December 2026 on request: in the manner of Brotato and Vampire Survivors, friendly for ages 10 and up, about a bus driver who protects the school bus.

## Files

- `sim.js`: a trip (`Run`) and a player (`Profile`). No page, drawing or sound. Everything to balance is in the tables at the top.
- `models.js`: the people, weapons, things, lost property, bus and street that the game takes from the library, and the ground.
- `world.js`: `World` draws a `Run` and never changes it, `Marks` draws numbers, arrows and bars flat on top, `takeIcons` takes the pictures for the shop.
- `sound.js`: the sounds. `main.js`: thumb stick, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check. `tools/pilot.js`: the simulated players. `tools/try.js`: for a browser's console, its header says how.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/bus-people`, `actors/lost-property`, `scenery/school-run`, `things/bus-items`, `things/bus-weapons`, `vehicles/school-bus`, with the kit `fare-fight`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `run` pushes to `run.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Keeping it friendly

- The other side is only things: socks, shoes, umbrellas, lunch boxes. No people, no blood, no weapons that look real.
- They knock on the bus. The children inside are never in danger.
- A driver without energy sits down for some seconds. Only the bus breaking down ends a trip, and every trip earns stars.
- **Gentle** in the menu makes knocks much smaller, at any time.

## How it plays

- **Trip:** 15 stops, then overtime for as long as the bus lasts. A stop is one short fight, a boss every fifth. Then level choices, parcels and the shop.
- **The bus** is what most of the lost property heads for. In the shop, tickets mend it a quarter at a time.
- **Children** wait at bus stops. Walk up to one and lead it to the bus. Each one aboard throws paper balls for the rest of the trip, so leaving the bus to fetch them is a choice worth making.
- **Weapons** (`WEAPONS`): 20, four in each of five families (stationery, lunch, sports, road, music), six slots. Two alike of one tier become one of the next, up to tier 4. Different ones of a family give its bonus (`SETS`).
- **Things** (`ITEMS`): 44 in four grades, most with a drawback. **Levels** (`UPGRADES`): one of three.
- **Shop:** four offers, a lock on each, the first reroll free.
- **Drivers** (`DRIVERS`): 9, most unlocked by badges.
- **Routes** (`ROUTES`): 5, each opened by finishing the one before, each harder.
- **Between trips:** stars buy 11 lasting things in the workshop (`DEPOT`), and 16 badges (`BADGES`) bring stars and drivers.

## Balance

The first route (Morning Run) is for learning the game: its lost property is slower, weaker and hits less hard (`pace`, `hp`, `hurt` and `crowd` in `ROUTES`). In December 2026 it was made easier and the driver faster (`WALK`, 4.9 to 5.7 metres a second) because its owner found it hard to play. Keep the challenge in the later routes and overtime.

Simulated players on the first route, 40 trips each:

| Player | Workshop | Reach the school | Before the change | Middle last stop |
|---|---|---|---|---|
| Beginner | empty | 30% | 0% | 13 |
| Usual | empty | 78% | 13% | 15 |
| Beginner, gentle | empty | 80% | 40% | 15 |
| Usual | half | 93% | 50% | 15 |
| Usual | full | 100% | 100% | 15 |

A keen player with everything reaches the school on the later routes in 80, 60, 45 and 15% of trips. These move by 10 or more from one version to the next. A trip to the end is about 8 minutes of fighting, plus the shops.

## Controls

- **Touch:** a finger anywhere on the field makes a thumb stick there (`#pad`). One thumb is enough: never add a button that must be held as well.
- **Keys:** WASD or arrows, P or Escape for the menu.
- Hiding the page saves and opens the menu.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `fare-fight-1` to `-3`, one per player, through `SaveSlot`. `fare-fight` holds sound and numbers.
- A stop under way is not kept: the trip is saved as it stood before it (`profile.before`), and the stop starts again.
- Weapons, things, drivers, workshop and badges are stored by id: never rename one. **Routes are stored by number**: add new ones at the end.
- Loading checks the values, and `balance.mjs` tries damaged saves. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys, and do it from another page, because the game saves when it is left. All games at the same address share localStorage.

## Drawing

- Crowds, shots and tickets are `Stamps`: one shape with colours in its corners, drawn many at a time.
- The pictures in the shop are the 3D shapes themselves, drawn once at the start into one sheet (`--icons`).

## Checks

`node games/fare-fight/tools/balance.mjs` (about 15 seconds): rules, weapons, lost property, shop, saves, damaged saves, then simulated trips. A number after it sets the trips per player, `x` prints more. It prints the win rates but does not fail on them: read the table.

After changing how it looks, play it at 1280x800, 1024x768, 744x1133, 375x812 and 740x360. `trip()` in `tools/try.js` plays a whole trip through the real buttons. While it runs fast, bars and the glow of a knock lag behind.

## Status

Complete. Played in a desktop browser at those five sizes, with simulated touches. A loss, a win and overtime were played through the page's own buttons, by a scripted player at high speed.

Not tested: a real iPad or phone, Safari, the frame rate, the sounds by ear, and a child playing it.
