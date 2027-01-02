# Rest in Paint

A first-person shooter for children. The whole churchyard is up, cannot sleep and wants a hug. Paint zombies until they nod off, wave after wave, buy better gear, and let the sun rise to start over stronger.

Built in December 2026 on request: a first-person zombie horde game for PC and iPad with upgrades, rewards and ascension, "a little bit realistic, but not too scary for the kids".

## Files

- `sim.js`: walking, shooting, zombies, waves, shop, presents, dawn, medals, checking saves. No page, drawing or sound. Everything to balance is in the tables at the top or the getters of `Sim`. `SOLIDS` is the map: both the walls of the rules and what `models.js` draws.
- `models.js`: surfaces, the town as `SOLIDS` lays it out, the seasons and sky. Zombies, blasters and the parts of the town come from the library.
- `world.js`: `Crowd` poses and draws zombies, `World` draws a `Sim` and never changes it.
- `sound.js`: the sounds. `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `textures.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/sleepy-zombies`, `food/throwables`, `things/paint-blasters`, with the kit `rest-in-paint`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `sim` pushes to `sim.events`, and `happen()` in `main.js` turns them into pictures and sound.

## Keeping it friendly

- No blood, and **no red paint** (`PAINTS`): on a pale face it looks like blood.
- Zombies fall asleep, snore, sink away and leave a flower. They hug, they do not bite.
- They have heavy eyelids and odd teeth, and wear ordinary clothes. They stop about a metre away, so that no face fills the screen.
- The street is a place people like: lit windows, strings of lights, market stall.
- Losing costs nothing: coins stay, and the same wave can be tried again. Each loss makes it a little easier (`tired`, up to six times).

## How it plays

- **Wave:** packs come through the church gate, from wave 4 also from two alleys. `flow` says how far each square metre is from the player, and zombies walk downhill on it.
- **Zombies** (`KINDS`): walker, jogger from wave 3, bucket head from 4 (paint on the head does nothing until the bucket is off), gardener from 6 (throws turnips, which can be shot), builder from 7. A boss every fifth wave (`BOSSES`): the Mayor calls others, the Cook throws pies, the Removal Man charges. After wave 15 each knows two tricks.
- **Blasters** (`GUNS`): six. **Paint bombs** come back by themselves.
- **Drops:** rainbow tin (paint without end), hearts, coins.
- **Presents** (`PERKS`): one of three after waves ending in 3, 5, 8 and 0. They last until dawn.
- **Dawn** (ascension): from wave 11. Coins, gear, presents and most blasters go. Suns come, more the further one got (`dawnSuns`). Suns buy things for ever (`SUNS`), and the street gets its next season (`SEASONS`, four).
- **Medals** (`MEDALS`): 16, once each, for suns.
- Wave 50 is the end, with a message. The waves go on.

## Balance

Simulated players, with 15 seconds for each visit to the shop: first dawn after about 20 to 75 minutes at wave 20 to 39, then one about every 40 minutes. Waves last 25 to 50 seconds. After 200 minutes the usual and keen ones reach waves 43 to 48. None cleared wave 50 in that time.

Zombies grow by 1.32 a wave and coins by 1.115. If nobody gets stuck, dawn has no use: raise the first number.

## Controls

- **Touch:** left thumb walks, right thumb looks, and the big button fires and looks as well. "Fire by itself" is on for touch at first. Aim is helped more for fingers (`sim.assist`).
- **Mouse and keys:** the mouse is taken while playing (pointer lock). Where a page may not do that, the bare pointer turns the view (`free`). WASD, Space, R, Q or right button for a bomb, 1 to 6 or the wheel for blasters, P for the menu.
- Letting the mouse go (Escape) opens the menu.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root. While the right stick is used the aim is helped as much as for fingers (`padAt`).
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `rest-in-paint-1` to `-3`, one per player, through `SaveSlot`: every 15 seconds, after a wave, after buying, and when the page is left. `rest-in-paint` holds sound, turning speed and firing by itself.
- A wave under way is not kept, but its coins are. An unopened present is kept (`gift`).
- Everything is stored by id: never rename one in `GUNS`, `UPS`, `PERKS`, `SUNS`, `MEDALS` or `MOODS`.
- `Sim` checks every value. If the same game opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- Zombies are 25 kinds of part, each drawn many at a time. One set of joints is posed for each zombie in turn. Paint on them is a pattern in the shader of `painted()`: `aPaint` holds the colour, and in `w` the zombie's own number (whole part) and how much paint (fraction).
- `Kit` joins what shares a material. Boxes made with `box()` keep their pictures in metres.
- `snowy()` lays snow on whatever faces up.
- What the player holds is a scene of its own, drawn last, so that it never pokes into a wall.
- `pace()` lowers the sharpness on a slow machine, then turns shadows off.

## Checks

- `node games/rest-in-paint/tools/balance.mjs` from the root (a few seconds): ways through the map, aim, buckets, bombs, every blaster and boss, sprinklers, dawn, saves, damaged saves, walls, and three kinds of player.
- `npm run publish:rest-in-paint`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console `sim`, `world` and `tick(dt)` are reachable by name.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, by script and with simulated touches: all kinds of zombie, all blasters, all seasons, presents, dawn, medals, losing a wave and loading a save.

Not tested: a real iPad (touch feel, frame rate, sound), Safari, the feel of a real mouse, a whole game by hand, and the game with a child.
