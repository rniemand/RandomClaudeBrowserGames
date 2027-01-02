# RandomClaudeBrowserGames

A collection of small browser games. The source runs as static files with no build step. npm packages are only needed for publishing.

## Games

Work on any game from the repo root. Find it here by its title or its folder, read `games/<slug>/CLAUDE.md` first, then change only that folder unless the task says otherwise.

| Title | Folder | What it is | Rules and balance | Check after changing the rules (from the root) |
|---|---|---|---|---|
| A Million Candles | `games/a-million-candles` | 3D incremental for children: pull a million candles off a dragon's birthday cakes, for one or two on one screen | `sim.js` | `node games/a-million-candles/tools/balance.mjs` |
| AI Slop Incremental | `games/ai-slop-incremental` | Incremental data centre that fills feeds with AI pictures | `sim.js`, `text.js` | `node games/ai-slop-incremental/tools/balance.mjs` |
| All Ships | `games/all-ships` | Pinball table around a lighthouse | `sim.js` | `node games/all-ships/tools/balance.mjs` |
| Aloft | `games/aloft` | Incremental city builder on a floating island | `sim.js` | None yet |
| Angle of Repose | `games/angle-of-repose` | Incremental sandpile | `game.js` | None yet |
| As Advertised | `games/as-advertised` | Crowd shooter like the adverts: collect +99 signs, shoot barriers and a horde of skeletons | `sim.js` | `node games/as-advertised/tools/balance.mjs` |
| Attractive Nuisance | `games/attractive-nuisance` | Incremental magnet fishing in canals | `sim.js`, `things.js` | `node games/attractive-nuisance/tools/balance.mjs` |
| Bee Line | `games/bee-line` | Swarm shooter in a giant garden: change shape, dodge, pick upgrades, three bosses | `sim.js` | `node games/bee-line/tools/balance.mjs` |
| Bone Idle | `games/bone-idle` | Incremental museum of fake beasts, built bone by bone | `sim.js`, `text.js` | `node games/bone-idle/tools/balance.mjs` |
| Branch Line | `games/branch-line` | Railway control: points and signals | `sim.js`, `valleys.js` | `node games/branch-line/tools/balance.mjs` |
| Embermarch | `games/browser-wars` | Real-time strategy with two campaigns | `src/data.js`, `src/sim.js` | `npm test --prefix games/browser-wars` |
| Can Do | `games/can-do` | First-person 3D incremental for children: crush exactly a billion cans with a hand press | `sim.js` | `node games/can-do/tools/balance.mjs` |
| Clearfell | `games/clearfell` | Incremental tree cutting | `sim.js` | `node games/clearfell/tools/balance.mjs 4` |
| Counterpane | `games/counterpane` | Tower defense on a patchwork quilt | `sim.js` | `node games/counterpane/tools/balance.mjs` |
| Crabwise | `games/crabwise` | Endless shooter and runner | `sim.js` | `node games/crabwise/tools/balance.mjs 10` |
| Dead Ringer | `games/dead-ringer` | Action role-playing game: three classes, eight random floors, bosses, loot, companions, and an endless and a daily round | `sim.js`, `items.js`, `data.js`, `maps.js` | `node games/dead-ringer/tools/balance.mjs` |
| Deadweight | `games/deadweight` | Physics stacking on a rocking ship | `sim.js`, `physics.js` | `node games/deadweight/tools/balance.mjs` |
| Do As I Say | `games/do-as-i-say` | Coding puzzles for ages 8 to 12: program a robot butler with blocks | `sim.js`, `levels.js` | `node games/do-as-i-say/tools/check.mjs` |
| Drystone | `games/drystone` | First-person block building on an island | `sim.js` | `node games/drystone/tools/check.mjs` |
| Dust Bunnies | `games/dust-bunnies` | 3D incremental for children: sweep moons clean and see what is underneath, for one or two on one screen | `sim.js` | `node games/dust-bunnies/tools/balance.mjs` |
| Every Crumb | `games/every-crumb` | Incremental ant colony | `sim.js` | `node games/every-crumb/tools/balance.mjs` |
| Face the Music | `games/face-the-music` | Incremental in the manner of Clicker Heroes: a marching band drums the quiet out of town, on the beat, with bosses, skills and farewell tours | `sim.js`, `data.js` | `node games/face-the-music/tools/balance.mjs` |
| Fare Fight | `games/fare-fight` | Action roguelike: a bus driver keeps living lost property off the school bus, with weapons to combine, a shop, bosses and nine drivers | `sim.js` | `node games/fare-fight/tools/balance.mjs` |
| Fright Switch | `games/fright-switch` | Electric circuit puzzles in a haunted house, for ages 8 to 12 | `sim.js`, `rooms.js` | `node games/fright-switch/tools/check.mjs` |
| Fussy Eaters | `games/fussy-eaters` | Number game for ages 8 to 11: feed monsters exactly enough | `sim.js`, `text.js` | `node games/fussy-eaters/tools/check.mjs` |
| Goat Boat | `games/goat-boat` | Spelling game for ages 8 to 12: change one letter and the thing changes too | `sim.js`, `words.js` | `node games/goat-boat/tools/check.mjs` |
| Hearsay | `games/hearsay` | Deduction puzzles about who is lying | `sim.js` | `node games/hearsay/tools/balance.mjs` |
| Hexwright | `games/hexwright` | Turn-based tactics: witches defend a village on hexes | `sim.js`, `solver.js` | `node games/hexwright/tools/balance.mjs` |
| High and Dry | `games/high-and-dry` | 3D incremental about raising a drowned city out of the sea | `sim.js`, `text.js` | `node games/high-and-dry/tools/balance.mjs` |
| Kettle's On | `games/kettles-on` | Time management: a tea room for ghosts, each with an order and an unfinished story | `sim.js`, `text.js` | `node games/kettles-on/tools/balance.mjs` |
| Kitted Out | `games/kitted-out` | Incremental for ages 8 to 12: bop piñatas and dress an avatar in legendary skins | `sim.js`, `text.js` | `node games/kitted-out/tools/check.mjs` |
| Knight Mail | `games/knight-mail` | Endless runner with close combat: jump, slide and strike, choose roads, wear kit | `sim.js` | `node games/knight-mail/tools/balance.mjs` |
| Knock Knock | `games/knock-knock` | First-person 3D incremental for children: punch through twelve walls to a garden party, with a joke behind each | `sim.js` | `node games/knock-knock/tools/balance.mjs` |
| Lamplighter | `games/lamplighter` | Daily light puzzle with mirrors and prisms | `sim.js` | `node games/lamplighter/tools/balance.mjs 25` |
| Last One Spinning | `games/last-one-spinning` | Incremental about battling spinning tops | `sim.js` | `node games/last-one-spinning/tools/balance.mjs` |
| Little Faith | `games/little-faith` | Deck-building card game: a very small god wins followers from rival gods, in nine villages of five days | `sim.js`, `cards.js` | `node games/little-faith/tools/balance.mjs` |
| Loaf and Order | `games/loaf-and-order` | Incremental tower defense for children: kitchen tools on the rim of a tin bake crowds of runaway buns | `sim.js`, `data.js` | `node games/loaf-and-order/tools/balance.mjs` |
| Long Haul | `games/long-haul` | Trading by airship between floating towns, before winter comes | `sim.js`, `text.js` | `node games/long-haul/tools/balance.mjs` |
| Looks Good to Me | `games/looks-good-to-me` | Incremental about an AI that merges code for users | `sim.js`, `text.js` | `node games/looks-good-to-me/tools/balance.mjs` |
| Marginalia | `games/marginalia` | Word game: spelled words come alive in the margin of a manuscript; a book without end and a page a day | `sim.js`, `words.js`, `pages.js` | `node games/marginalia/tools/balance.mjs` |
| Mulch Ado | `games/mulch-ado` | Incremental horde shredder: thump undead vegetables flat, sweep them into the blades, breed them, hold the gate | `sim.js` | `node games/mulch-ado/tools/balance.mjs` |
| Murmuration | `games/murmuration` | Music and flow: steer a flock of starlings at dusk, and the flight becomes the song. Nothing to lose | `sim.js`, `tune.js` | `node games/murmuration/tools/balance.mjs` |
| Nightshift | `games/nightshift` | Stealth as a cat burglar in a museum | `sim.js`, `floors.js` | `node games/nightshift/tools/balance.mjs` |
| On a Roll | `games/on-a-roll` | 3D incremental for children: roll up the ground as a carpet for the Moon, from a back garden to the whole planet | `sim.js` | `node games/on-a-roll/tools/balance.mjs` |
| Rest in Paint | `games/rest-in-paint` | First-person shooter for children: paint a sleepy zombie horde, with upgrades, presents and an ascension | `sim.js` | `node games/rest-in-paint/tools/balance.mjs` |
| Rubble and Squeak | `games/rubble-and-squeak` | First-person building for children: a mouse sorts heaps of bricks and puts a town back up, with helpers, tools and seasons | `sim.js`, `plans.js` | `node games/rubble-and-squeak/tools/balance.mjs` |
| Running Late | `games/running-late` | Survival builder: a train that is a home keeps up with a moving evening | `sim.js`, `text.js` | `node games/running-late/tools/balance.mjs` |
| Snow Problem | `games/snow-problem` | 3D incremental for children: shovel snow off front walks, then streets, highways and an airport, with bigger machines and friends who help | `sim.js` | `node games/snow-problem/tools/balance.mjs` |
| Streets Ahead | `games/streets-ahead` | Lay the streets in front of a marching band, piece by piece: season, daily town and tour, on the clock or not | `sim.js`, `levels.js`, `player.js` | `node games/streets-ahead/tools/balance.mjs` |
| Switchback | `games/switchback` | Weekly downhill racer in a soapbox cart | `sim.js` | `node games/switchback/tools/balance.mjs` |
| Syzygy | `games/syzygy` | Rhythm-flavoured incremental orbits | `sim.js` | None yet |
| The Last Straw | `games/last-straw` | First-person 3D incremental for children: dig through haystacks that slide, for eight ever sillier needles | `sim.js` | `node games/last-straw/tools/balance.mjs` |
| Twofold | `games/twofold` | Classic 2048 with folded paper tiles | `sim.js` | `node games/twofold/tools/check.mjs` |
| Undergrowth | `games/undergrowth` | Exploration for children: a beetle in a garden after a storm learns to climb, glide and dig, and finds thirty ladybirds and the sun | `sim.js`, `map.js` | `node games/undergrowth/tools/check.mjs` |
| Undertow | `games/undertow` | Roguelike dice battler in a submarine | `sim.js` | `node games/undertow/tools/balance.mjs` |
| Well Preserved | `games/well-preserved` | Jam factory and tower defense: belts of fruit and jam feed the towers and the stall | `sim.js` | `node games/well-preserved/tools/balance.mjs` |

**Need a 3D model? Look in the library first: `npm run assets -- find <word>`.** See "3D models" below.

**Making a new game? Read `NEW-GAME.md` first.** It has the order of work, a start to copy and what earlier games taught us.

Games still to build are described in `IDEAS.md`, with a status for each. Update the status when a game is started and when it is built.

- If a request does not say which game it means and the context does not settle it, ask.
- Players keep long-running saves in these games. Before changing what a game stores, read the Saving section of its notes.
- Build one game with `npm run publish:<slug>`, or all of them with `npm run publish:all`. `build.ps1` installs packages, builds all and runs the site check. Run `npm install` first on a fresh clone.
- Shared files are `index.html` and `icons/` (landing page), `tools/publish.mjs` (used by every game's build), `package.json`, `manifest.json`, `sw.js`, `app/` (home screen icons), `tools/assets.mjs` and `shared/` (see below). After changing `tools/publish.mjs`, build every game.

## The site

This folder is served as it stands at https://games.richardn.ca, so `index.html` must stay in the root. Its tiles open `dist/<slug>/`, the published files, which are in git. **Never link to an address starting with `games/`**: the server does not find those (see Hosting in `README.md`).

- **After changing a game, or a file in `shared/` that it uses, publish it (`npm run publish:<slug>`) and include `dist/` in the same change.** Otherwise players keep the old version.
- Then run `npm run check` (a few seconds). It fails if a published file is out of date, or a game lacks a tile, an icon, a row in the table above, notes or a publish script.
- The site can be installed on an iPad and played offline: `manifest.json`, `sw.js`, `app/` and the end of `index.html`. A new game is saved offline by itself through its tile. **A published game must not need any other file.** See Offline in `LANDING.md`.
- **Read `LANDING.md` before changing the landing page, a tile or an icon.**
- Every file here can be read by anyone: never put passwords, keys or private notes in one.
- `time-clicker/` is TimeClicker, built in a separate private repo and served from the root. Git tracks only its updater script. **Do not edit it, delete it or add the rest to git**: it holds a personal photo and this repo is public.

## 3D models

**`shared/assets/` holds every 3D model of every game**: people, animals, vehicles, buildings, plants, food, things. Read `shared/assets/README.md` before using, adding or changing one. The dev server shows them all at `/shared/assets/`.

- **Look there before making a model:** `npm run assets -- find <word>`, or read `shared/assets/CATALOG.md`.
- **Every new model goes there, not into the game**, also one that only one game uses for now. Then run `npm run assets -- catalog`.
- A game takes one with `Assets.object('moon-bunny')`. `npm run assets -- link <slug>` then puts the right scripts and three.js classes into its `index.html`.
- `npm run assets` builds every model (about 20 seconds). `npm run check` fails if a game does not load what it uses.
- Only the ground, the sky, markers, effects and shapes that come from a game's rules stay in the game.
- A game that draws on a 2D canvas uses the same models with `Assets.sprite()` and `shared/sprites.js`, as Embermarch does. Do not write another renderer.

## Shared helpers

`shared/` holds code that several games had each copied. **Use it in new games instead of copying from an older one.** The header of each file says how, and `shared/README.md` lists them by what you want to do. Every game uses them, the oldest ones included since January 2027. Embermarch is made of ES modules, and its rules also run in Node as modules, so only its page uses them.

| File | What it offers |
|---|---|
| `shared/basics.js` | `clamp()`, `mix()`, `ease()`, `smooth()`, `approach()`, `pacer()`, checks on what a save holds (`own()`, `isWhole()`, `whole()` and more), `once()`, `keep()`, `any()`. Needs no page, so rules may use it |
| `shared/random.js` | `hash()` and `dice()`: seeded chance that is the same in every browser |
| `shared/save.js` | `SaveSlot`: reads and writes a save, keeps a copy of a damaged one, merges with other tabs, copes with blocked storage |
| `shared/sound.js` | `Synth`: synthesised tones and noise, started by the first press. A game's `Sound` extends it |
| `shared/page.js` | `$`, `write()`, `element()`, `plural()`, `calm`, `coarse`, `grab()`, `replay()`, `differs()`, opening and closing dialogs, `runLoop()` |
| `shared/players.js` | Three players with a save each, or one game that goes on while nobody is there. Saving when the page is left, stopping when another tab takes over, and asking before starting over |
| `shared/messages.js` | `toast()` news that waits its turn, `notice()` lines in a list, and `popUp()` words |
| `shared/numbers.js` | `short()`, `tiny()`, `letters()`, `compact()`, `span()`, `clock()`: numbers and times as words |
| `shared/textures.js` | three.js textures and seamless noise |
| `shared/full-screen.js` | Makes any `<button data-full-screen hidden>` work |
| `shared/pad.js` | `usePad()`: a game controller, in the game and in its menus. See `CONTROLLER.md` |
| `shared/scene.js` | three.js: `paint()`, `put()`, `part()`, `fitView()`, `onScreen()`, `drawMany()`, `lathe()` and basic shapes |
| `shared/assets/library.js` | `Assets`: the library of 3D models, see above |
| `shared/sprites.js` | `Sprites`: 3D models as pictures for a 2D canvas, without three.js |
| `shared/portraits.js` | three.js: `studio()` and `portraits()`, small pictures of models for buttons |
| `shared/tools/rules.mjs` | For a game's check script in Node: `loadRules()`, `check()`, `same()`, `mean()`, `median()`, `spread()` over threads |

- Load only the files a game needs, before its own scripts: `<script defer src="../../shared/random.js"></script>`. Publishing puts them in the single file.
- They share globals with the game. Their names are declared with `const` or `class`, so a game that declares one of them again fails at once with a console error.
- `scene.js` lists the three.js classes it uses. Name them in both lists in the game's `index.html`.
- A game's notes should list the shared files it uses.
- **Changing a helper means checking every game that uses it.** Find them with `git grep "shared/" -- games`. Run `node shared/tools/check.mjs` (under a second, needs `npm install`), then each game's own check, then play each one.
- **Changing `random.js` changes the generated puzzles and levels of every game that uses it, past ones included.** The check pins its results.
- Add to `shared/` only what several games need in nearly the same form. If it would need many options to suit them, leave it in the games.
- Some games keep a version of their own where it really differs, such as a loop that makes up for missed frames. Their notes say so. Do not force those into the shared one: players have long-running saves, and daily puzzles must not change.

## Conventions

- Each game lives in `games/<slug>/` (kebab-case) with its own `index.html`. Games never use each other's files. New games may use the helpers in `shared/`.
- Every game has a tile on the landing page and an icon in `icons/<slug>.svg`. See `LANDING.md`.
- Every game has its own `CLAUDE.md` covering its files, features, balance, saving, checks and status. Read it before changing the game, and update it in the same change. Write one for every new game, and add the game to the table above.
- Default to plain HTML, CSS and JavaScript. Never commit a library: load it from jsdelivr in `index.html` with an import map pinned to an exact version, and add the same version to `devDependencies` so publishing can bundle it.
- Kids play these on an iPad. Hints on screen must not mention clicking or keys to a touch player: say "press", and give text about keys or the mouse the class `keys`, which `@media (pointer: coarse)` hides (`by-key` in Crabwise). Check layouts at 744x1133 as well as on a phone.
- Use relative paths only, so games work from any base URL.
- Use classic scripts rather than local ES modules. Mark them `defer` when they need a library, so they run after the inline module that sets its global (see `games/syzygy/index.html`).
- Exception: `games/browser-wars` (Embermarch) uses ES modules, so its source needs a web server. Run `npm test` there after changing it.
- Every game has a `publish.mjs` that builds `dist/<slug>/index.html` in the root, one self-contained file. Commit it whenever the game changes.
- Every game has a `<button data-full-screen hidden>` in its menus and a controller map, `usePad()`, at the end of its main script. `npm run check` looks for both.
- Never use the browser's `confirm()` or `prompt()` in a new game: a controller cannot answer them.
- Each game links back to the landing page (`../../index.html`). Give that link the `data-all-games` attribute, which shows it in the published file only at its place on the site, `dist/<slug>/`, and not in a copy elsewhere. On a home screen, and with a controller, it is the only way out of a game. So every game needs it in its menus, where a controller can get to it.

## Running

`python -m http.server 8080` from the repo root, or the `games` entry in `.claude/launch.json`.
Play a game in the browser and check the console for errors before calling it done.
