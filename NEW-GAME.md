# Making a new game

How to go from an idea to a published game. `CLAUDE.md` has the rules that hold for every change. This page has the order of work, the shape of a game, and what earlier games taught us.

Other guides: [shared/README.md](shared/README.md) for the helpers, [shared/assets/README.md](shared/assets/README.md) for the 3D models, [CONTROLLER.md](CONTROLLER.md) for controllers, [LANDING.md](LANDING.md) for the tile and icon.

## Checklist

1. **Settle what it is.** Who plays (children, ages 8 to 12, anybody), on what (usually an iPad and a desktop), how long, and the one thing that makes it fun. Look in the table in `CLAUDE.md` for something too similar. Title, story, art and text must be our own.
2. **Make `games/<slug>/`** with the files below.
3. **Write `sim.js` first**, and `tools/balance.mjs` beside it. Get the rules right in Node before drawing anything.
4. **Draw it, then sound, then menus.** For 3D, search the library of models first (`npm run assets -- find <word>`) and add every new model to it.
5. **Saving**: check every value that is read.
6. **Full screen and controller.** Both are required. `npm run check` fails without them.
7. **Play it** in a browser, at the sizes below.
8. **Write `games/<slug>/CLAUDE.md`.**
9. **Register it:** the table in the root `CLAUDE.md`, `IDEAS.md`, `package.json` (`publish:<slug>` and `publish:all`), the icon and the tile.
10. **Publish:** `npm run publish:<slug>`, then `npm run check`. Commit `dist/` with the rest.

## Files

| File | Job |
|---|---|
| `index.html` | The page, its dialogs and the list of scripts |
| `style.css` | Layout |
| `sim.js` | The rules. No page, drawing or sound. Tables for balance at the top |
| `world.js` | Drawing. Reads the sim and never changes it |
| `models.js` | Which models of `shared/assets/` the game uses. The models themselves are there, not here |
| `sound.js` | `class Sound extends Synth` |
| `main.js` | Fingers, mouse, keys, controller, dialogs, saving and the loop |
| `tools/balance.mjs` | The check |
| `publish.mjs` | Copy it from another game |

**Good ones to read:** Snow Problem (3D, for children, three players' saves), Twofold (small, no library), Bee Line (action), Loaf and Order (levels and an upgrade tree).

### How they fit together

- `sim.step(dt)` moves the rules on and pushes what happened to `sim.events`. `main.js` empties that list each frame and turns each event into pictures and sound. So the rules run in Node with no browser.
- All scripts are classic ones and share globals. Two files that declare the same name with `const` fail at once with a console error.
- All chance that matters comes from `dice(seed)`. `Math.random()` is only for decoration.
- `tick(dt)` is a function of its own, so a test can call it by hand.

## A start

`index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>My Game</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main>
  <p id="score" role="status"></p>
  <button id="act">Dig</button>
  <button id="menuButton">Menu</button>
</main>
<dialog id="menu" aria-labelledby="menuTitle">
  <h2 id="menuTitle">Menu</h2>
  <button class="close main">Play on</button>
  <button data-full-screen hidden>Full screen</button>
  <a href="../../index.html" data-all-games>All games</a>
</dialog>
<script defer src="../../shared/save.js"></script>
<script defer src="../../shared/page.js"></script>
<script defer src="../../shared/full-screen.js"></script>
<script defer src="../../shared/pad.js"></script>
<script defer src="sim.js"></script>
<script defer src="main.js"></script>
</body>
</html>
```

`sim.js`:

```js
// The rules of My Game. No page, drawing or sound.
class Sim {
  constructor(data = {}) {
    this.dug = Number.isInteger(data.dug) && data.dug > 0 ? data.dug : 0;
    this.digging = false;
    this.wait = 0;
    this.events = [];
  }
  step(dt) {
    this.wait -= dt;
    if (!this.digging || this.wait > 0) return;
    this.wait = 0.3;
    this.dug++;
    this.events.push({ type: 'dug' });
  }
  save() { return { dug: this.dug }; }
}
```

`main.js`:

```js
// The page of My Game: fingers, keys, saving and the loop.
const slot = new SaveSlot('my-game'), sim = new Sim(slot.read() ?? {});
const save = () => slot.write(sim.save());
addEventListener('pagehide', save);

const act = $('act');
act.addEventListener('pointerdown', () => { sim.digging = true; });
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) act.addEventListener(type, () => { sim.digging = false; });
$('menuButton').onclick = () => $('menu').showModal();
document.querySelector('.close').onclick = () => $('menu').close();

function tick(dt) {
  if (!dialogOpen()) sim.step(dt);
  for (const e of sim.events.splice(0)) if (e.type === 'dug') save();
  write('score', plural(sim.dug, 'hole'));
}
runLoop(tick);

// ---- controller ----
usePad({
  play: () => !dialogOpen(),
  a: ['#act', 'Dig'],
  start: ['#menuButton', 'Menu'],
});
```

For three.js, copy the `<script type="importmap">` and the module after it from a newer 3D game. A three.js class must be named in both lists there. The version must match `devDependencies`.

## What every game has

- **A way out:** a link to `../../index.html` with `data-all-games`. On a home screen, and with a controller, it is the only way out. Publishing hides it in copies that are not on the site.
- **Full screen:** `<button data-full-screen hidden>Full screen</button>` beside that link, in the style of its neighbours, and in the pause menu. `shared/full-screen.js` does the rest and keeps it hidden where there is no such thing.
- **A controller map:** one `usePad()` at the end of `main.js`.
- **Sound off:** a switch that is remembered.
- **Only relative paths**, and nothing loaded from elsewhere once it is published.

## For children

- Nobody loses for good, nothing runs out, and a mistake costs little.
- No adverts, no links out, nothing sent anywhere, nothing that costs real money.
- One finger or one button should be enough to get somewhere. Holding must do as well as tapping quickly.
- Three players' saves on one device, chosen at the start (`shared/players.js`). Starting over asks first.
- Little to read, in short words. Say "press". Text about keys or the mouse has the class `keys`, and is hidden with `@media (pointer: coarse)`.
- Something new about once a minute at first, and something silly to look forward to.

## Touch, mouse, keys and controller

- Use pointer events, and keep a finger with `grab()` from `shared/page.js`, not with `setPointerCapture`: a controller's presses are made ones, which that refuses.
- Never depend on `event.isTrusted`, and never use the browser's `confirm()` or `prompt()`: a controller cannot answer them. Use a `<dialog>`.
- Use `<button>` and `<dialog>` for menus. Then the controller and the keyboard work in them by themselves.
- Mark the main button of a dialog with `.main`, `.go` or `autofocus`. The controller starts there.
- Let go of everything on `blur`, and when a dialog opens.
- Keep buttons at least 44 px high, and the edges clear with `env(safe-area-inset-*)`.

## Saving

- The key is the slug. With several players: `<slug>-1`, `<slug>-2`, `<slug>-3`, and `<slug>` for settings.
- All games share one `localStorage`. Never clear it. When testing, remove only the keys of this game.
- Treat what is read as damaged until each value is checked. The check script should feed the rules broken saves.
- Store things by id, never by place in a list that may change. Once children play it, a save must go on working for ever.
- Save every ten seconds, after anything that matters, and on `pagehide`. iPads do not fire `unload`.

## Balance

- Let simulated players play the whole game in the check: a dreamy one, a usual one and a keen one. Print minutes, and fail when one gets stuck.
- A real child is slower than all of them.
- Aim for a check of under half a minute. Spread long ones with `spread()`. Do not run a check that stops by the clock beside other heavy work: it will look as if the game got harder.

## Drawing in 3D

- `World` draws a `Sim` and never changes it.
- **Take models from the library, and add yours to it** ([shared/assets/README.md](shared/assets/README.md)). `npm run assets -- link <slug>` then completes `index.html`. Look at them in the viewer, `/shared/assets/` on the dev server.
- People and animals from different games differ in size and style. Look at them side by side in the viewer before mixing them.
- Put everything that stands still into a few meshes (`mergeGeometries`), and crowds into `InstancedMesh`.
- Work out textures in the browser (`shared/textures.js`). Nothing is loaded.
- Lower the sharpness, then turn off shadows, when frames take too long. `World.pace()` in the newer games does this.
- Show a message when 3D cannot start (`#noScene`).

## Trying it out

- Sizes: 1280x800, 1024x768, 744x1133 (small iPad, upright), 375x812 and 740x360.
- Look for console errors, text that is cut off, and buttons under a thumb.
- A hidden browser pane draws only a frame or two a second. Call `tick(1 / 60)` yourself there.
- Reload in the middle of a game. Open it in a second tab.
- `CONTROLLER.md` tells how to try a controller without having one.

## Its notes

`games/<slug>/CLAUDE.md` is for whoever changes the game next: what it is, files and shared files, rules not to break, balance with its numbers, controls, saving, checks, and a status that says honestly what was not tested. Leave out what the code says by itself.
