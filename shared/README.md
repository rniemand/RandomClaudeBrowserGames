# Shared helpers

Code that several games need. Use it instead of copying from an older game. **The header of each file tells how to use it.**

| I want | File |
|---|---|
| Small sums, checks on what a save holds, things made once | `basics.js`: `clamp()`, `mix()`, `ease()`, `smooth()`, `approach()`, `pacer()`, `isObject()`, `own()`, `isWhole()`, `whole()`, `wholeIn()`, `wholeOr()`, `zeros()`, `once()`, `keep()`, `any()`, `capital()` |
| Chance that is the same everywhere | `random.js`: `hash()`, `dice()` |
| To keep a game's progress | `save.js`: `SaveSlot` |
| Three players with a game each, saving at the right moments, "start again" | `players.js`: `slot`, `stopped`, `saveSlots()`, `guardSave()`, `showPlayers()`, `askFirst()`, `keepOpen()`, `closeButtons()` |
| A row of buttons to change player | `players.js`: `lastPlayer()`, `rememberPlayer()`, `playerButtons()` |
| One game that goes on while nobody is there, in one tab at a time | `players.js`: `keepGame()`, `loadGame()`, `guardGame()`, `thisTab` |
| Sounds | `sound.js`: `Synth` |
| Small things on the page, and the loop | `page.js`: `$`, `write()`, `setText()`, `element()`, `plural()`, `starText()`, `differs()`, `replay()`, `grab()`, `calm`, `coarse`, `openDialog()`, `swapDialog()`, `closeAll()`, `dialogOpen()`, `runLoop()` |
| News at the top, a list of notices, words that float up | `messages.js`: `toast()`, `sayOnce()`, `notice()`, `popUp()`, `messageTick()`, `quiet()`, `forget()` |
| Big numbers and times as words | `numbers.js`: `short()`, `tiny()`, `letters()`, `compact()`, `span()`, `clock()` |
| A full screen button | `full-screen.js`: `<button data-full-screen hidden>` |
| A game controller | `pad.js`: `usePad()`. See [CONTROLLER.md](../CONTROLLER.md) |
| A 3D model that is there already: people, animals, vehicles, houses, food, things | `assets/`: `Assets.object()`. See [its README](assets/README.md). **Look there first, and add new ones there** |
| 3D models on a 2D canvas, without three.js | `sprites.js`: `Sprites`, or `Assets.sprite()` |
| 3D models from simple shapes | `scene.js`: `paint()`, `put()`, `part()`, `fitView()`, `onScreen()`, `drawMany()`, `lathe()`, `BOX`, `BALL`, `ROD`, `SPIKE` |
| Little pictures of 3D models, for buttons | `portraits.js`: `studio()`, `portraits()` |
| Textures and noise, worked out in the browser | `textures.js`: `canvasTexture()`, `grainOf()`, `standard()` |
| To run the rules in Node | `tools/rules.mjs`: `loadRules()`, `check()`, `same()`, `mean()`, `median()`, `spread()` |

## Order

Load only what the game uses, all with `defer`, before the game's own scripts:

```html
<script defer src="../../shared/basics.js"></script>
<script defer src="../../shared/random.js"></script>
<script defer src="../../shared/save.js"></script>
<script defer src="../../shared/sound.js"></script>
<script defer src="../../shared/page.js"></script>
<script defer src="../../shared/players.js"></script>
<script defer src="../../shared/messages.js"></script>
<script defer src="../../shared/numbers.js"></script>
<script defer src="../../shared/textures.js"></script>
<script defer src="../../shared/scene.js"></script>
<script defer src="../../shared/portraits.js"></script>
<script defer src="../../shared/full-screen.js"></script>
<script defer src="../../shared/pad.js"></script>
```

`npm run assets -- link <slug>` adds the files of `assets/` after these, and `sprites.js` if a model needs it.

`players.js` needs `save.js` and `page.js`. `messages.js` and `numbers.js` need `page.js`. `textures.js` needs `basics.js` and `random.js`. `textures.js`, `scene.js` and `portraits.js` need three.js, and the classes named in their headers.

## Names

These files share globals with the game, so a game that declares one of their names again fails at once with a console error. Load a file or use the name, not both.

A check script gets its names from everything it loads. If a game's own function is renamed to make room for a shared one, rename it in the check and in `tools/` too: under the old name they would quietly get the shared one.

## Changing one

1. Find who uses it: `git grep "shared/pad.js" -- games`. The landing page uses `pad.js` too, straight from here, so a change to it reaches players at once.
2. Run `node shared/tools/check.mjs`.
3. Run each of those games' own checks, and play them.
4. Publish them, then `npm run check`.

**What `random.js` and `cloudy()` give must never change:** levels, puzzles and looks rest on it.

To be sure that a change to many games changes nothing for players, compare the output of each check before and after. Where a game uses `Math.random()`, give both runs a seeded one with `node --import`.

## Adding one

Move code here when a third game needs it in nearly the same form. If it would need many options to suit them, leave it in the games. A new file needs a header with an example, a row above and in the root `CLAUDE.md`, and a check in `tools/check.mjs` if it can run without a browser.

Still copied in several games, because each differs: the thumb stick, the camera that follows, what `World.pace()` gives up first, skies, shop cards, and the messages of Every Crumb, Counterpane, Mulch Ado, Kitted Out and Face the Music.
