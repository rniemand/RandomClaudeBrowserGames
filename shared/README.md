# Shared helpers

Code that several games need. Use it instead of copying from an older game. **The header of each file tells how to use it.**

| I want | File |
|---|---|
| Chance that is the same everywhere | `random.js`: `hash()`, `dice()` |
| To keep a game's progress | `save.js`: `SaveSlot` |
| Three players with a game each, saving at the right moments, "start again" | `players.js`: `slot`, `stopped`, `saveSlots()`, `guardSave()`, `showPlayers()`, `askFirst()`, `closeAll()`, `keepOpen()`, `closeButtons()` |
| Sounds | `sound.js`: `Synth` |
| Small things on the page, and the loop | `page.js`: `$`, `write()`, `element()`, `plural()`, `dialogOpen()`, `runLoop()` |
| News at the top, words that float up | `messages.js`: `toast()`, `sayOnce()`, `popUp()`, `messageTick()`, `quiet()`, `forget()` |
| Big numbers and times as words | `numbers.js`: `short()`, `tiny()`, `letters()`, `span()`, `clock()` |
| A full screen button | `full-screen.js`: `<button data-full-screen hidden>` |
| A game controller | `pad.js`: `usePad()`. See [CONTROLLER.md](../CONTROLLER.md) |
| 3D models from simple shapes | `scene.js`: `paint()`, `put()`, `part()`, `fitView()`, `BOX`, `BALL`, `ROD`, `SPIKE` |
| Textures and noise, worked out in the browser | `textures.js`: `canvasTexture()`, `grainOf()`, `once()`, `clamp()`, `smooth()`, `mix()` |
| To run the rules in Node | `tools/rules.mjs`: `loadRules()`, `check()`, `spread()` |

## Order

Load only what the game uses, all with `defer`, before the game's own scripts:

```html
<script defer src="../../shared/random.js"></script>
<script defer src="../../shared/save.js"></script>
<script defer src="../../shared/sound.js"></script>
<script defer src="../../shared/page.js"></script>
<script defer src="../../shared/players.js"></script>
<script defer src="../../shared/messages.js"></script>
<script defer src="../../shared/numbers.js"></script>
<script defer src="../../shared/textures.js"></script>
<script defer src="../../shared/scene.js"></script>
<script defer src="../../shared/full-screen.js"></script>
<script defer src="../../shared/pad.js"></script>
```

`players.js` needs `save.js` and `page.js`. `messages.js` and `numbers.js` need `page.js`. `textures.js` needs `random.js`. `textures.js` and `scene.js` need three.js, and the classes named in their headers.

## Names

These files share globals with the game, so a game that declares one of their names again fails at once with a console error. Load a file or use the name, not both.

## Changing one

1. Find who uses it: `git grep "shared/pad.js" -- games`. The landing page uses `pad.js` too, straight from here, so a change to it reaches players at once.
2. Run `node shared/tools/check.mjs`.
3. Run each of those games' own checks, and play them.
4. Publish them, then `npm run check`.

**What `random.js` and `cloudy()` give must never change:** levels, puzzles and looks rest on it.

## Adding one

Move code here when a third game needs it in nearly the same form. If it would need many options to suit them, leave it in the games. A new file needs a header with an example, a row above and in the root `CLAUDE.md`, and a check in `tools/check.mjs` if it can run without a browser.

Still copied in several games, because each differs: the thumb stick, the camera that follows, `World.pace()`, skies, shop cards and the messages of the older games.
