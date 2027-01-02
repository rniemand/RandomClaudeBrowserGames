# Controllers

The landing page and every game work with a game controller. `shared/pad.js` turns it into the keys and presses that a game knows already.

## Playing

1. Plug in the controller and open the landing page or a game.
2. **Press any button.** Browsers do not show a controller to a page before that. A list of what each button does appears for a few seconds. The View button (Back, Select) shows it again.
3. On the landing page, the stick chooses a game, A plays it and Menu (Start) picks one at random.
4. In menus, a yellow ring shows what A will press. The stick or the arrows move it, B goes back.
5. **All games**, in the menu or on the title page of every game, goes back to the landing page.
6. Games made for a mouse show a yellow cursor, moved with a stick. A presses. The arrows jump from button to button.

With two controllers, A Million Candles and Dust Bunnies give one to each player.

A controller cannot do everything:

- **Sound and full screen** may need one press with the mouse, a key or a finger first. Browsers only trust those.
- **The search box** on the landing page needs a keyboard.
- **TimeClicker** comes from another repo and does not know controllers.
- **Angle of Repose** asks with the browser's own box before it erases or imports a save. Answer that with the mouse.

## Steam Controller

A browser sees a Steam Controller as a gamepad only when Steam passes it on as one. Otherwise Windows gets a mouse and a keyboard, and the page cannot tell it from real ones. Steam's desktop layout for the Steam Deck, which the new Steam Controller seems to share, sends these:

| Controller | What the page gets |
|---|---|
| Left stick, arrows | Arrow keys |
| Right stick, right pad | The mouse |
| A, B, Y | Enter, Escape, Space |
| X | Nothing: it opens Steam's keyboard |

So B leaves full screen, and no list of controls appears. The buttons do what those keys do in the game, not what the list says.

To get the gamepad:

1. In Steam, open **Games**, then **Add a Non-Steam Game to My Library**, and pick the browser.
2. In its controller settings, choose a **gamepad** layout.
3. Close every window of that browser, and start it from Steam. Steam only takes care of programs that it started itself. An open browser would take the new window over.
4. Open the games and press a button.

To check it, open a game and press a button. If no list of controls appears, the browser is not getting a gamepad. If one press does two things, the layout still sends mouse or keys as well: choose one that is only a gamepad.

These steps follow Steam's own help for other programs. They have not been tried here with a real Steam Controller.

With a trackpad, a layout where the right pad acts as a **joystick** works with these games.

## Giving a game its map

Call `usePad()` once, at the end of `main.js`:

```js
usePad({
  play: () => playing && !dialogOpen(),      // otherwise the controller works the menus
  left: ['wasd', 'Walk'],
  right: [(x, y, dt) => turn(x * dt, y * dt), 'Look around'],
  a: ['Space', 'Jump'],
  rt: ['#act', 'Dig'],
  x: ['#shopButton', 'Shop'],
  start: ['#menuButton', 'Menu'],
});
```

The header of `shared/pad.js` lists everything a button or stick can do. Keep to these habits, so that children find the same thing in the same place:

| Button | Use |
|---|---|
| Left stick | Walk, steer, or move the cursor |
| Right stick | Look around, or move the view |
| A | The main thing to do. Press, where there is a cursor |
| B | Back, put down, let go |
| X, Y | The second and third thing, or the shop |
| LB, RB | One before and one after: tools, tabs |
| LT, RT | Hold to aim, dig or shoot |
| Menu (Start) | The menu |
| View (Back) | The list of controls. Never use it for anything else |

- Prefer a key or an element to a function: then the controller does just what the game already does.
- Use a function where a stick gives more than keys can, such as walking slowly.
- Set a stick or button to `null` if it should do nothing. What is left out gets a default.
- When play begins in a menu whose first button is not the obvious one, give that one the attribute `data-first`.

## Trying it without a controller

Paste this in the console before the first press. Then set buttons and axes by hand:

```js
const fake = { index: 0, id: 'Fake', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
navigator.getGamepads = () => [fake];
fake.buttons[0] = { pressed: true, value: 1 };    // A. 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 12 to 15 arrows
fake.axes[0] = 1;                                 // left stick to the right
```

`node shared/tools/check.mjs` checks the slack in the sticks and the way through a menu.
