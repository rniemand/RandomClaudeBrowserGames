# Dead Ringer

An action role-playing game in the manner of Diablo 2 and 3, with a smaller scope: a village and eight floors below it, each with a boss. A chapel bell that sank into the earth has begun to ring, and it wakes the dead. The one pulling the rope looks like the player.

Built in December 2026 on request. It takes the shape of the genre (classes, random floors, elites, rarities, legendary powers, a town to go back to). Names, setting, art and text are original. Keep it that way. Foes crumble; there is no blood.

## Files

- `data.js`: all content and writing: floors, foes, elite traits, classes with skills, item lines, legendary items, people. No rules.
- `maps.js`: `makeFloor(f, seed)` and `makeVillage()`. Plans: rooms (with or without pools), stacks (rows of shelves), cave, bridges (platforms over a drop), ring.
- `items.js`: rolling items, prices, and `addUp()`, which works out everything about the hero from level, ranks and gear.
- `sim.js`: the rules (`Sim`), `newHero()`, and `reviveHero()`, which checks a save. Each skill is a method named after its id.
- `models.js`: the themes of the floors, and the shapes the game takes from the library. `world.js`: `World` draws a `Sim` and never changes it. `icons.js`: small pictures for skills and slots.
- `sound.js`, `main.js` (fingers, mouse, keys, dialogs, saving, loop), `style.css`.
- `tools/balance.mjs`: the check. `tools/player.mjs`: simulated players. `tools/demo.js`: helpers for the console.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/crypt-creatures`, `actors/crypt-heroes`, `actors/crypt-villagers`, `buildings/crypt-chapel`, `buildings/crypt-village`, `scenery/crypt-relics`, `things/crypt-shots`, `things/crypt-things`, `things/crypt-weapons`, with the kit `dead-ringer`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `Sim` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures, words and sound. The page gives orders through `sim.want` (go, foe, use, stand), `sim.push` (stick or WASD) and `sim.cast()`.

## How it plays

- **Classes:** Reeve (axe or maul, Grit from hitting), Poacher (bow or crossbow, Nerve), Hedge Witch (staff or wand, Sap). Six skills each, open at levels 1, 2, 4, 7, 10 and 13, and three traits.
- **Skill points:** one a level, up to five in each. From two points (shown as rank 3) one of two changes can be chosen, and switched freely. Sister Maud gives all points back for free.
- **Floors:** Undercroft, Cisterns, Root Cellars, Ice House, Foundry, Long Library, Works, Belfry Below. `LAST` is the number of the last one. About 70 foes, two leaders with two traits, two groups of champions with one, a boss. The stairs appear when it falls.
- **Marks on the ground** fill up and then strike. All heavy blows have one.
- **Finds:** plain, magic, rare, legendary. The chance of a legendary grows until one drops (`luck`). Most of the 32 legendaries change a skill or add a rule. Ones not found yet are likelier.
- **Weapon kinds** (`WEAPONS`): damage a second is the same but for a hair. Heavy ones favour skills, the wand favours Spark and Sap. The second kind is found from level 3.
- **Sets** (`SETS`): one for each class and one for all, of three or four pieces, shown in green. Each piece is a legendary item with the id `<set>_<slot>` in `LEGENDS`, made at the end of that part of `data.js`. Two pieces give one bonus, all of them another. `addUp()` adds them; `s.more` holds what they add to skills.
- **Tiers:** seven for each kind of item, found from the levels in `TIERS`. The last two belong to the later tolls.
- **Grave robber:** on about half of the floors one runs about with a sack (`ai: 'flee'`). It never attacks, spills gold when struck, drops a rare and two magic items, and is gone after 17 seconds awake. In simulated games about one in three is caught.
- **▲** marks what is better than what is worn: `better()` in `items.js`, in the bag, on names on the ground and on the Bag button. It never suggests giving up a legendary power.
- **Small bell:** one on every floor (`gong`). Ringing it brings three waves out of the ground (`keepVigil()`, `VIGIL`), then a rare item, another find and gold. It is a choice: nothing else needs it.
- **The Ringer** fights with the hero's own class in every third move or so (`mirror()`): Thump and Reap, snares and arrows, or brambles and fire.
- **Sold by mistake:** the last seven items can be bought back for what they fetched, until the game is closed (`sim.sold`, not saved).
- **Streaks:** eight kills or more with less than 3.5 seconds between them give extra experience when the streak ends (`STREAK`, `endStreak()`).
- **Village:** Hobb sharpens items (up to +5) and swaps single lines. Nell sells and has parcels of unknown content. The stash is shared by all heroes. Selling works at both.
- **Falling** costs a tenth of the gold. Each fall on a floor gives 8% (up to 50%) more damage and less harm there until its boss is beaten (`mercy`).
- **Tolls:** after the last boss, Sister Maud offers the next of nine tolls: 16 levels higher, with better finds. Levels go up to 60.

### The Melting Pot

- Hobb melts a legendary item from the bag: the item is gone and its power is kept (`hero.melted`). Two of them can burn at once (`hero.lit`, `POT`), and changing them is free. Set pieces cannot be melted, nor items of another class.
- `addUp()` puts burning powers into `s.legends`, so a rule never needs to know where a power came from. The same power twice does nothing more.

### Lost villagers

- `LOST` in `data.js`: Wat (Cisterns, guarded cage), Ida (Root Cellars, walk her to the way up), Agnes (Ice House, three waves while the ice melts), Cuthbert (Long Library, light three lamps). Each waits on that floor until saved, once for each hero, in every toll. The waystone and the line under the floor's name say where somebody is.
- `hide()` places them, `help()` is what pressing them does, `leadOn()` runs each step, `save()` ends it. The person being led is `here.guest`. Nobody can hurt them.
- They then live in the village (`hero.saved`): Wat gives one draught more and a choice of `BREWS`, Ida has three `JOBS`, Agnes swaps two legendary items for one not found yet, Cuthbert sets one stone (`GEMS`, `item.gem`) in each item.

### The Night Round

- Sister Maud offers it once the Ringer has fallen. `startNight(depth)` makes one floor at a time, kept as `sim.floors.night` and planned by `planNight()`: the hall of any floor, four foes and a boss from anywhere, and one to three `TWISTS`. The Ringer has every tenth floor.
- Foes are of level 15 + 2 for each depth. A fall ends the round. A new round can start at every fifth floor below the deepest one beaten (`hero.night`). `meta.nights` holds the best of each class.
- **`map.floor` is only the look of a night floor.** Use `here.night`, `here.level` and `here.kinds` for rules, and `here.key` for the place itself.
- **Today's round** is a night round with a `day` (`startNight(1, '2026-12-31')`, from level 8). Everything about its floors comes from `dice(hash('day …'))`, so it is the same for everyone. Never use `sim.chance` or the hero for its layout, foes or twists. Only the level of the foes goes by the hero (`base`). The date is that of the player's own clock.
- Beating depth 3 (`DAY.prize`) drops a legendary item, once a day for each hero (`hero.day`). `meta.day` holds the day's best of each class. It does not count towards `hero.night`.
- A twist is a line in `TWISTS` and a `this.has('<id>')` where it matters.

### A gentle start

- A new hero finds only Hobb, Sister Maud, the fire and the hole. `ARRIVE` says when Nell, the stash and the waystone turn up; `enter()` leaves the others out of `map.things` (`map.all` has everybody). The stash is there from the start if something is in it. The fire can be pressed once somebody would come along.
- `NEWS` lists what each has to tell once. `sim.waiting(thing)` puts a ! over them, `sim.hear(who)` marks it as heard (`hero.heard`), and `tell()` in `main.js` shows it. **Something new in the village needs a line in `NEWS`.** Give it `fresh: true` if heroes from before must hear it too.

### How hard it is

- `MODES`: Gentle, Normal, Grim, for each hero (`hero.mode`), chosen with the class and changed in the menu at any time. The figures work on the spot (`harm()`, `boost()`, `nick()`, drops), so foes that are already there need no change.
- After three falls on one floor the fallen dialog offers Gentle.
- The best depths of nights and days do not say how hard it was.

### Companions

- Pressing the fire in the village opens the choice (`showFire()`). `COMPANIONS`: Hobb from the first boss on, the cat once Ida is saved, Wat once he is saved, Sister Maud from the fourth boss on. One at a time (`hero.mate`), and only below; in the village they are at their usual places.
- `moveMate()` moves `sim.mate`, `mateBlow()` strikes. Their blows go through `nick()`, not `strike()`: none of the hero's lines or legendary powers count.
- `preyOf(foe)` decides whom a foe goes for. Bosses and grave robbers mind only the hero. In `think()` and `carryOn()` the name `me` is therefore the prey, which may be the companion. Harm goes through `strikeAt()`.
- Knocked down, they get up after 12 seconds with half their life. They do not step out of marks, so marks hurt them about half.
- Each has two places for items (`kit`, `hero.mates`). `mateHelp()` counts how good an item is, not its lines, so spare things of any class are of use. This is done in the bag.

## Feel

- `lull` in `main.js` slows time for a moment at a critical hit on a leader or boss, and for a second when a boss falls. The view glances at a boss that wakes (`peek`).
- A boss's bar shows the last loss in a pale colour. Drums beat while it is awake, faster once it is angry. A heart beats at low life.
- What works on the hero for a while stands above the skills (`buffs()`), or under the globes on a touch screen.
- Each boss's hall has a relic (`RELICS`): angel, sluice wheel, stump, block of ice, furnace, register, clock, bell. It fills 3 by 3 cells of rock. The village's well and cart are `props`, also on rock.
- `world.portrait(hero, w, h)` takes a picture of a hero as dressed, for the title page, the class choice and the bag. It has a scene and lights of its own and borrows a corner of the big canvas.
- The big map shows as much as has been seen, with names (`spread()`, `nameMap()`). Pointing at a skill with the mouse shows what it does (`showHint()`). The line under the floor's name says what to do.
- An arrow points a new hero to the way down, and everyone to the stairs once a boss has fallen (`world.goal`, `drawGoal()`).
- `say(text, seconds, head, dread)`: floors, bosses, levels and legendary finds have a title above the words.
- Pressing an item twice wears it, or moves it to or from the stash. It never buys or sells.
- Music makes itself up from a scale for each floor (`TUNES`, `beat()`), and turns to a low running figure while a boss is awake. It was set by measured loudness, not by ear.
- Menu can turn off the music, the shaking view (off from the start for those who ask their system for less movement) and the names of plain items that are no better.
- `drawAir()` adds a little dust, drips, snow, spores or embers. The Library has books along its walls (`booksModel()`).
- Menu has Legendary finds, from `hero.found`.

## Balance

Fire, gas and brambles left on the ground hurt the hero at most once in 0.45 seconds in all, however many lie on top of each other (`harm(..., ground)`). Before that, they were the first cause of death.


Simulated players, 8 games for each class. Deaths over a whole First Toll: careless 4 to 8, usual 0 to 2, careful under 1. They reach the end at level 16 or 17 wearing one to three legendaries. Bosses take 20 to 45 seconds. The second and third tolls are about as hard; their last floor is the hardest.

The simulated players need 19 to 22 minutes for eight floors (careless 25 to 29). They never stop to read or compare, so a person needs longer. 60 to 90 minutes is a guess.

`foeHurt` rises a little faster from level 8 to 15. Without that nobody was in danger on the last three floors.

Simulated heroes who go round at night straight after the First Toll mostly fall at depth 5 to 20, at about two minutes a floor. They stop at 20. With the Ringer on every fifth floor, a third of them fell at depth 5.

With a companion from the second floor on, usual players fall about 0.8 times in a First Toll and beat bosses in 25 to 31 seconds, against 30 to 36 alone. The companion goes down about once a floor.

A whole First Toll on Gentle: about 0.3 deaths, even for careless players, and 18 minutes. On Grim: 2 to 3 deaths for usual and careful ones, and 23 to 24 minutes.

## Controls

- **Mouse:** press or hold to walk and fight, right button for one chosen skill, Shift to stand still, wheel to zoom.
- **Keys:** 1 to 5 skills, Q flask, E use or pick up, T home, I bag, K skills, M map, WASD or arrows to walk, Space to strike, Esc menu.
- **Touch:** drag anywhere to walk, tap to go to something, hold the big button to strike. Skills aim at the nearest foe. The layout follows `body.touch`, set by the first touch or a coarse pointer.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root. With it, blows go to the nearest foe as on a touch screen (`byPad`).
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- `dead-ringer-1`, `-2` and `-3` hold one hero each, every five seconds, at each door and when the page is left. `dead-ringer` holds sound, music, shaking, plain names, stash, tips already shown, the last slot the deepest night of each class (`nights`) and today's best (`day`).
- Floors are not saved. A game that is opened again starts in the village with new floors, and waystones up to the deepest floor reached (`deep`).
- Skills, traits, item lines, slots and legendaries are stored by id. Never rename one, and never reorder a class's skills: `+1 to a skill` lines store its number.
- A new field needs a default in `newHero()` and a check in `reviveHero()` that accepts older saves without it.
- **Floors are stored by number.** `v: 2` marks heroes from when there were eight. Older ones had five, and `reviveHero()` translates `deep` and `downed`: a hero keeps every floor reached and gains the new ones above it. Adding another floor needs a version 3 and the same care, for both older kinds.
- The current round of the Night Round is not saved, like all floors. The depth reached is.
- Ids of `MODES`, `NEWS`, `COMPANIONS`, `LOST`, `BREWS`, `GEMS` and `JOBS` are stored too.
- A damaged save is copied to `<key>-damaged`. If another tab saves the same hero, this one stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Checks

- `node games/dead-ringer/tools/balance.mjs` from the root (under a minute): 1,200 floors, 4,500 items, every skill with each change and each legendary, sets, 400 walks from anywhere to the boss, the music, every rescue on 40 floors, 60 night floors with every twist, one day's round for two different heroes, every companion, everybody's news, the pot, stones, swaps and jobs, saves, damaged saves and saves from the five-floor game, then simulated games, nights, games with a companion, and Gentle and Grim.
- `... balance.mjs trace reeve usual 3 2` prints one game floor by floor (class, player, seed, tolls).
- `npm run publish:dead-ringer`, then play at 1280x800, 1024x768, 744x1133 and 375x812.
- In the console `sim`, `world`, `meta` and `tick(dt)` are reachable by name. `tools/demo.js` adds `demo('witch', 12, 3)`, `crowd(6)`, `toBoss()`, `night(7)`, `lost(2)`, `village()`, `along('hobb')` and `run(2)`. It writes to the third hero slot.

## Watch out for

- A boss's move is the function in `act.go`; `act.kind` is only its pose. Until this was put right, poses named like a common foe's attack ran that attack instead, and fan, ring, rain and pools never happened. The check now counts what each move of each boss brings.
- Shots of one `salvo` hurt once between them.
- `sight()` is for eyes, `clear()` for arrows, `walkable()` for feet. Using `sight()` to decide on a shot leaves archers shooting at corners.
- On a touch screen the globes hang below the text under the floor's name, by `--low`, set in `where()`.
- Tables by floor number: `LOST` (`data.js`), `HUMS` and `TUNES` (`sound.js`), `THEMES`, `LITTER` and `RELICS` (`models.js`), `drawAir()` (`world.js`), and each person's `lines` (one more than there are floors).
- Whoever is caught on a corner goes by the middles of the next two cells (`freed` in `follow()`). Before that, a hero could be wedged beside water for good.
- Shots that seek must see their target, or they curve into walls.
- Keep the samples in `walkable()` close together. When they were wider, walkers got stuck on corners.
- `veil()` in `world.js` changes three.js shaders by replacing `#include` lines. Check it after updating three.js.
- The number of lights must stay the same, or three.js rebuilds every material in the middle of play.
- A hidden browser pane draws only a few frames a second. Measure with `run()` instead.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, mostly by a script using the page's own functions, partly with real presses.

Not tested: a whole game by hand, sound by ear, a real touch screen, frame rate on an iPad, Safari and Firefox.
