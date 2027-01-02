# Loaf and Order

Every night the dough rises, gets up and makes a run for it. Put kitchen tools on the rim of the baking tin, bake the buns before they climb the breadboards, and spend the coins on a tree of recipes. Short shifts, bigger and bigger crowds.

Built in December 2026 on request, for an iPad and a browser. The owner asked for something like MAR: Millions Are Rising, a game on Steam. Only the kind of play is alike (a pit seen from above, a climbing crowd, tools on the rim, short rounds, a growing tree). Title, theme, art, names, text and numbers are our own. Keep it that way.

## Files

- `data.js`: tins, buns, ringleaders, tools, master recipes, specials, the recipe tree, finds, medals, moods. Most of what there is to balance.
- `sim.js`: the rules. `Tray` works out a tin from its shape, `Bakery` is a player, `Shift` is one round. No page, drawing or sound. Growth per stage is at the top.
- `models.js`: the models the game takes from the library, the pictures made from them (`takePictures()`) and the table around each tin (`PLACES`).
- `world.js`: `World` draws a `Shift` and never changes it. `sound.js`: the sounds.
- `main.js`: fingers, mouse, keys, dialogs, saving, loop. `style.css`: layout.
- `tools/balance.mjs`: the check. `tools/pilot.js`: the simulated players. `tools/try.js`: helpers for a browser's console.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `players.js`, `messages.js`, `numbers.js`, `scene.js`, `full-screen.js` and `pad.js`, and only in the check `tools/rules.mjs`. Library: three.js. A new three.js class must be named in both lists in `index.html`.

Its models are in the library, `shared/assets/`: `actors/runaway-buns`, `things/kitchen-towers`, `things/lost-in-dough`, with the kit `loaf-and-order`. Change a model there, and **add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `shift.step()` pushes to `shift.events`, and `happen()` in `main.js` and `world.js` turns them into sound and pictures.

## How it plays

- **A shift** is half a minute to about two minutes. Buns come out of bubbles in the floor and run for the boards. Each one that gets out costs order. With no order left the shift is over, but every coin is kept.
- **Tools** stand on the rim, at least `GAP` apart, and work by themselves. They can be moved at any time, also during a shift. "Set up for me" puts the spare ones in good places. Each tin remembers its own layout.
- **Poking:** press the buns to bake them by hand. Keep the finger down to go on.
- **Specials:** flour bomb (aimed), rush hour, golden glaze and the big pin.
- **Recipes** cost coins. Each one shows what grows out of it.
- **Stars:** one for finishing a stage, another if no bun got out, one for each medal. Five buy a master recipe, two to choose from for each tool. Swapping between the two is free.
- **Six tins** with five stages each. The fifth has a ringleader. A finished tin opens its overtime, which goes on as long as you last.
- **Finds:** four in each tin. The fourth is with the ringleader, and certain the first time it is beaten.
- After the last tin, overtime and the road to a million buns are left.

## Kind to beginners

- Losing keeps the coins, and makes the next try at that stage 9% softer, up to six times (`LOSS_HELP`).
- Gentle, Usual and Brisk (`MOODS`) can be changed at any time. After some losses the end screen offers Gentle.
- There are no adverts, no waiting, no real money, and nothing is sent anywhere.

## Balance

Simulated players, minutes of play when each tin was finished (not counting time in the kitchen):

| Player | Bowl | Loaf | Ring | Heart | Gingerbread | Star |
|---|---|---|---|---|---|---|
| Only watches, Usual | 7 | 18 | 31 | 39 | 53 | more than 70 |
| Beginner, Gentle | 5 | 11 | 19 | 28 | 40 | more than 58 |
| Beginner, Usual | 5 | 15 | 27 | 38 | 52 | more than 70 |
| Usual | 5 | 14 | 22 | 31 | 42 | about 60 |
| Keen, Usual | 4 | 10 | 17 | 24 | 34 | about 48 |

"More than" means that the check's time limit stopped the game there.

- The worst stage takes two to six tries. All but the one who only watches win the whole first tin at the first try.
- A million buns takes several times as long as the last tin. Baker's dozen helps, because it makes each bun count for more.
- Cold and steam can hold a crowd for ever. `RESTLESS` stops that: after 22 seconds in a tin they do less and less to a bun. Without it shifts do not end.
- Health grows faster than any one recipe. Stone oven (`heat3`) compounds, so that there is always an answer.

## Controls

- **Touch:** press a tool and then the rim, or drag it there. Press a tool on the rim to move it or take it off.
- **Mouse** the same. **Keys:** Space starts, 1 to 4 are the specials (the flour bomb lands where the mouse is), F changes the speed, P or Esc opens the menu.
- During a shift a press on a bun counts for the bun, even close to a tool (`onBun`). Without that, a finger on a phone keeps picking tools up.
- **Controller:** the map is at the end of `main.js`. See `CONTROLLER.md` in the root.
- **Full screen:** a button in the menus, hidden where the browser cannot do it.

## Saving

- Keys `loaf-and-order-1` to `loaf-and-order-3`, one per player, through `SaveSlot`: after every shift and purchase, when tools move, and when the page is left or hidden. `loaf-and-order` holds sound and speed.
- **A shift under way is not saved.** Closing the page in the middle loses its coins.
- Recipes, finds, medals and masters are stored by id: never rename one. Stages and tins are stored by number: add new tins at the end.
- `layouts` stores tools by the number of a place on the rim. **Changing a tin's shape moves them.**
- `Bakery` checks every value, and leaves out recipes that cannot be reached. If the same player opens in another tab, the older tab stops.

When testing in a browser, remove only this game's keys. All games at the same address share localStorage.

## Drawing

- Everything that comes in numbers is instanced (`Stamps`). At most `ROOM` (1,400) buns are in the tin. The others wait below.
- Buns live in typed arrays with fixed places, and look for each other in a grid. They follow a map of ways out, worked out once for each tin.
- `LIMIT` in `world.js` caps every effect. With more than 14 tools, steam and cold make fewer clouds, or they would hide the crowd.
- Shadows of the tin and tools are drawn again only when a tool moves.
- `pace()` lowers sharpness on a slow machine, then shadows and effects.
- On a tall screen the tin turns a quarter, so it fills the width.
- In a hidden page browsers draw about one frame a second. That is not the game being slow.

## Checks

- `node games/loaf-and-order/tools/balance.mjs` from the root (about 20 seconds, and on its own: it stops by the clock, so beside other heavy work a player seems to get stuck): rules, saves, damaged saves, that every bun finds its way out of every tin, that every ringleader can be beaten, and twelve simulated games. Add `x` to see every stage.
- `npm run publish:loaf-and-order`, then play at 1280×800, 1024×768, 744×1133, 375×812 and 740×360.
- In the console, load `tools/try.js` as its first lines say. `earned(40)` goes to where a usual player stands after 40 minutes. It **replaces the player's save**. `handle()` then tries placing, moving and lifting tools and two specials, and returns what went wrong.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above with simulated touches, and the published file at 1024×768. The mouse and every key were tried too. Winning, losing, overtime, the change to Gentle and a reloaded save were all seen to work. Whole games were played only by the simulated players.

Not tested: a real iPad (touch feel, frame rate), Safari, the sound by ear, a whole game by hand, and the game with a child.
