// Shared: playing with a game controller. Load it before main.js, and call usePad() once at the end of main.js:
//
//   usePad({
//     play: () => playing && !dialogOpen(),   when the buttons below count. Otherwise the controller works the menus.
//     left: ['wasd', 'Walk'],                 what it does, and the words for it in the list of controls
//     right: [(x, y, dt) => turn(x * dt, y * dt), 'Look around'],
//     a: ['Space', 'Jump'],
//     x: ['#shopButton', 'Shop'],
//     start: ['Escape', 'Menu'],
//   });
//
// It turns the controller into the keys and presses that the game knows already, so the rules need no change.
// The words are optional: `a: 'Space'` works too, but is not shown in the list.
//
// Buttons: a b x y (bottom, right, left, top), lb rb (shoulders), lt rt (triggers), back, start, ls rs (the sticks, pressed),
//   and dup ddown dleft dright: the arrows one by one, for games that do not use `dpad`.
//   'Space', 'KeyE'  holds that key, by its `code`. It repeats like a real one.
//   '#act'           presses that element, for as long as the button is held. Any selector with # . or [ in front.
//   'next #tabs button', 'last #tabs button'   presses the next or the one before in a row of tabs. It knows the one that is
//                    open by aria-selected, aria-pressed, aria-current or a class such as `on`.
//   'press'          presses whatever is under the cursor. 'menu press' does the same with the right mouse button.
//   a function       called with true when the button goes down, and with false when it comes up
// Sticks: left, right, and dpad.
//   'wasd', 'arrows' holds those keys. 'sides' holds only the left and right arrow.
//   'cursor'         moves a cursor over the page, for games that are played with a mouse
//   'hop'            (dpad) jumps the cursor to the next button in that direction
//   'scroll'         turns the mouse wheel at the cursor, and scrolls what is under it
//   a function       called every frame with x, y and dt. Right and down are positive, up to 1. Once with 0, 0 on letting go.
//
// What is left out: left is the cursor, right scrolls, dpad hops if a stick is the cursor and otherwise does the same as
// left, a presses if a stick is the cursor, b and start are Escape, and back shows the list of controls.
// Use null for something that should do nothing.
// With usePad(one, two), the first controller that is touched plays `one` and the next plays `two`.
//
// In menus, which is any open <dialog> or whenever `play` says no: the sticks and the arrows choose, a presses,
// b and start close the dialog as Escape does, and the right stick scrolls. The one chosen first has the attribute
// data-first, or else it is a main button: [autofocus], .main, .go or a button in #slots.
//
// Notes
//   - It takes the buttons' places from the browser's standard layout, as Xbox controllers and Steam Input give it.
//   - Made events are not trusted ones: they cannot open a <select> or lock the mouse. Selects and sliders are handled here.
//   - It also takes the focus off a button that the mouse pressed, so that Enter and Space go to the game.
//   - It does not need page.js. It declares only usePad, padStick and padNext.

// A stick with its slack taken out: nothing below `slack`, then evenly up to 1 in every direction.
const padStick = (x, y, slack = 0.2) => {
  const far = Math.hypot(x, y);
  if (far < slack) return [0, 0];
  const k = Math.min(1, (far - slack) / (0.95 - slack)) / far;
  return [x * k, y * k];
};

// Which of `boxes` (each with left, right, top, bottom) comes next from `from` in the direction x, y. -1 if none.
const padNext = (from, boxes, x, y) => {
  const mid = b => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
  const [fx, fy] = mid(from);
  let best = -1, least = Infinity;
  boxes.forEach((b, i) => {
    const [bx, by] = mid(b);
    // How far it is in this direction, and how far to the side. Boxes that overlap sideways are in line.
    const ahead = x ? (bx - fx) * x : (by - fy) * y;
    if (ahead < 4) return;
    const gap = x ? Math.max(0, b.left - from.right, from.left - b.right) : Math.max(0, b.top - from.bottom, from.top - b.bottom);
    const aside = x ? Math.max(0, b.top - from.bottom, from.top - b.bottom) : Math.max(0, b.left - from.right, from.left - b.right);
    const off = x ? Math.abs(by - fy) : Math.abs(bx - fx);
    // Something in the same row or column that it merely overlaps is not ahead.
    if (!gap && !aside && ahead < off) return;
    const far = gap + aside * 3 + off * 0.3 + ahead * 0.05;
    if (far < least) [best, least] = [i, far];
  });
  return best;
};

const usePad = (...maps) => {
  // Some controllers act as a keyboard, such as a Steam Controller on the desktop: A is Enter and Y is Space. Those would
  // press the button again that the mouse pressed last, so it does not keep the focus. This comes before the game hears of
  // the click, as a dialog gives the focus back on closing. A button pressed with a key has no `detail`, and keeps it.
  addEventListener('click', e => {
    const button = e.isTrusted && e.detail && e.target.closest?.('button, a[href], summary, [role=button]');
    if (button && button === document.activeElement) button.blur();
  }, true);
  if (!navigator.getGamepads) return;
  const BUTTONS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs', 'dup', 'ddown', 'dleft', 'dright'];
  const NAMES = { left: 'Left stick', right: 'Right stick', dpad: 'Arrows', a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', back: 'View', start: 'Menu', ls: 'Left stick, pressed', rs: 'Right stick, pressed', dup: 'Up', ddown: 'Down', dleft: 'Left', dright: 'Right' };
  const KEYS = { wasd: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], arrows: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], sides: ['ArrowLeft', 'ArrowRight'] };
  const ID = 7777; // the pointerId of the cursor. A button that presses an element has one of its own, after this.
  const WAIT = 0.45, AGAIN = 0.11; // seconds until a held key or direction repeats, and between repeats

  const clean = map => {
    const given = { left: 'cursor', right: 'scroll', b: 'Escape', start: 'Escape', back: 'list', ...map };
    const doing = {}, words = {};
    for (const [k, v] of Object.entries(given)) [doing[k], words[k]] = Array.isArray(v) ? v : [v];
    const points = doing.left === 'cursor' || doing.right === 'cursor';
    if (!('a' in given) && points) doing.a = 'press';
    if (!('dpad' in given)) doing.dpad = BUTTONS.some(k => k[0] === 'd' && k in given) ? null : points ? 'hop' : doing.left;
    return { ...doing, words };
  };
  const top = () => {
    const open = [...document.querySelectorAll('dialog[open]')];
    if (open.length < 2) return open[0] ?? null;
    // The one on top covers the middle of itself.
    return open.find(d => {
      const b = d.getBoundingClientRect();
      return document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2)?.closest('dialog') === d;
    }) ?? open.at(-1);
  };

  // ---- made keys ----
  const keyName = code => ({ Space: ' ', ShiftLeft: 'Shift', Slash: '/', Minus: '-', Equal: '=' })[code] ?? (/^Key.$/.test(code) ? code[3].toLowerCase() : /^Digit.$/.test(code) ? code[5] : code);
  const key = (type, code, repeat = false) => {
    let to = document.activeElement ?? document.body;
    // A button that has the focus would keep Space and Enter from the game.
    if (type === 'keydown' && to.matches('button, a')) {
      to.blur();
      to = document.body;
    }
    to.dispatchEvent(new KeyboardEvent(type, { code, key: keyName(code), repeat, bubbles: true, cancelable: true, composed: true }));
  };
  // A key can be held by several things at once. It comes up with the last of them.
  const keys = new Map();
  const holdKey = (code, by) => {
    const held = keys.get(code);
    if (held) return held.by.add(by);
    keys.set(code, { by: new Set([by]), next: WAIT });
    key('keydown', code);
  };
  const freeKey = (code, by) => {
    const held = keys.get(code);
    if (!held?.by.delete(by) || held.by.size) return;
    keys.delete(code);
    key('keyup', code);
  };

  // ---- made presses ----
  const at = { x: innerWidth / 2, y: innerHeight / 2 };
  const captures = new Map(); // what has captured each made pointer
  let over = null;
  // The browser refuses to capture a pointer that it does not know.
  const { setPointerCapture: real, releasePointerCapture: realFree, hasPointerCapture: realHas } = Element.prototype;
  Element.prototype.setPointerCapture = function (id) { if (id >= ID) captures.set(id, this); else real.call(this, id); };
  Element.prototype.releasePointerCapture = function (id) { if (id >= ID) captures.delete(id); else realFree.call(this, id); };
  Element.prototype.hasPointerCapture = function (id) { return id >= ID ? captures.get(id) === this : realHas.call(this, id); };
  const send = (to, type, { id = ID, x = at.x, y = at.y, ...more } = {}) => {
    const mouse = !/^(pointer|lost)/.test(type), Kind = mouse ? MouseEvent : PointerEvent, still = /enter|leave/.test(type);
    return to.dispatchEvent(new Kind(type, { view: window, bubbles: !still, cancelable: !still, composed: true, clientX: x, clientY: y, screenX: x, screenY: y, ...(mouse ? {} : { pointerId: id, pointerType: 'mouse', isPrimary: true }), ...more }));
  };
  const under = () => document.elementFromPoint(at.x, at.y) ?? document.body;
  const line = el => { const list = []; for (let e = el; e; e = e.parentElement) list.push(e); return list; };
  let down = null; // the press at the cursor
  const move = (dx = 0, dy = 0) => {
    const el = under(), buttons = down ? (down.button ? 2 : 1) : 0;
    if (el !== over) {
      const before = line(over), now = line(el);
      if (over?.isConnected) for (const kind of ['pointer', 'mouse']) {
        send(over, `${kind}out`, { relatedTarget: el, buttons });
        for (const e of before) if (!now.includes(e)) send(e, `${kind}leave`, { relatedTarget: el, buttons });
      }
      for (const kind of ['pointer', 'mouse']) {
        send(el, `${kind}over`, { relatedTarget: over, buttons });
        for (const e of now) if (!before.includes(e)) send(e, `${kind}enter`, { relatedTarget: over, buttons });
      }
      over = el;
    }
    const caught = captures.get(ID), to = caught?.isConnected ? caught : el, more = { movementX: dx, movementY: dy, buttons };
    send(to, 'pointermove', { ...more, button: -1 });
    send(to, 'mousemove', more);
  };
  // Presses `el`, and returns what release() needs. Without an `id` it is the cursor that presses.
  const press = (el, { button = 0, id = ID } = {}) => {
    const buttons = button ? 2 : 1, made = { el, button, id, x: at.x, y: at.y, quiet: false };
    if (id !== ID) [made.x, made.y] = middle(el.getBoundingClientRect());
    else {
      if (down) release(down);
      down = made;
    }
    const { x, y } = made;
    // As in a real press, there are no mouse events if the game has dealt with the pointer.
    made.quiet = !send(el, 'pointerdown', { id, x, y, button, buttons });
    if (!made.quiet && send(el, 'mousedown', { x, y, button, buttons, detail: 1 })) {
      const focus = el.closest('button, a[href], input, select, textarea, [tabindex]');
      if (focus) focus.focus({ preventScroll: true });
      else document.activeElement?.blur?.();
      if (!button) tweak(focus, 0);
    }
    if (button) send(el, 'contextmenu', { x, y, button, buttons });
    return made;
  };
  const release = made => {
    const { el, button, id } = made, own = id === ID, caught = captures.get(id);
    if (own) { if (down !== made) return; down = null; }
    const [x, y] = own ? [at.x, at.y] : [made.x, made.y], lands = own ? under() : el, end = caught?.isConnected ? caught : lands;
    send(end, 'pointerup', { id, x, y, button });
    if (!made.quiet) send(end, 'mouseup', { x, y, button, detail: 1 });
    if (captures.delete(id)) send(caught, 'lostpointercapture', { id, x, y });
    if (button || !el.isConnected) return;
    // A click goes to what both ends of the press have in common.
    const both = line(caught?.isConnected ? caught : lands).find(e => e.contains(el));
    if (both && !both.closest(':disabled') && !isSlider(both)) send(both, 'click', { x, y, detail: 1 });
  };

  // ---- sliders and lists, which a made press cannot work ----
  const isSlider = el => !!el?.matches?.('input[type=range], select');
  const tweak = (el, by) => {
    if (!isSlider(el) || el.disabled) return false;
    if (el.matches('select')) el.selectedIndex = (el.selectedIndex + (by || 1) + el.options.length) % el.options.length;
    else if (by) {
      const min = Number(el.min || 0), max = Number(el.max || 100), step = Number(el.step) || (max - min) / 20;
      el.value = Number(el.value) + by * Math.max(step, (max - min) / 20);
    } else {
      const b = el.getBoundingClientRect();
      el.value = Number(el.min || 0) + (Number(el.max || 100) - Number(el.min || 0)) * (at.x - b.left) / b.width;
    }
    for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
    return true;
  };

  // ---- finding buttons ----
  const middle = b => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
  const buttonsIn = root => [...root.querySelectorAll('button, a[href], input, select, textarea, summary, [role=button], [tabindex="0"]')].filter(el => {
    if (el.matches('canvas, :disabled, [type=hidden]') || el.closest('[inert]')) return false;
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || getComputedStyle(el).visibility !== 'visible') return false;
    const [x, y] = middle(b);
    // Out of sight is fine if it can be scrolled to, covered by something else is not.
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return !!scroller(el);
    const seen = document.elementFromPoint(x, y), box = scroller(el);
    return !seen || el.contains(seen) || seen.contains(el) || !!el.labels?.length || (!!box && !inside(box, x, y));
  });
  const inside = (el, x, y) => { const b = el.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; };
  const scroller = el => {
    for (let e = el; e; e = e.parentElement) {
      if (e === document.documentElement) return e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY !== 'hidden' ? e : null;
      const { overflowY, overflowX } = getComputedStyle(e);
      if ((e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(overflowY)) || (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(overflowX))) return e;
      if (e.matches('dialog')) return null;
    }
    return null;
  };

  // ---- menus ----
  let chosen = null, spot = null, ring = false, since = 0, lastTop = null;
  const choose = el => {
    chosen?.classList.remove('pad-ring');
    chosen = el;
    ring = !!el;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    el.classList.add('pad-ring');
    spot = el.getBoundingClientRect();
  };
  const unring = () => {
    chosen?.classList.remove('pad-ring');
    chosen = null;
    ring = false;
  };
  // What is chosen now, or something sensible if that is gone. A dialog puts the focus on its first button, often the one
  // that closes it, so the main button goes before that.
  const current = root => {
    const list = buttonsIn(root);
    if (chosen && list.includes(chosen)) return chosen;
    if (!list.length) return null;
    if (chosen && spot) {
      const [x, y] = middle(spot), far = el => { const [a, b] = middle(el.getBoundingClientRect()); return Math.hypot(a - x, b - y); };
      return list.reduce((a, b) => (far(b) < far(a) ? b : a));
    }
    return list.find(el => el.matches('[data-first]')) ?? list.find(el => el.matches('[autofocus], .main, .go, #slots button')) ?? (list.includes(document.activeElement) ? document.activeElement : list.find(el => !el.matches('[data-close], .close')) ?? list[0]);
  };
  const step = (root, x, y) => {
    const from = current(root);
    if (!from) return scrollBy(root, x * 120, y * 120);
    if (!ring || from !== chosen) return choose(from);
    if (x && tweak(from, x)) return;
    const list = buttonsIn(root).filter(el => el !== from), i = padNext(from.getBoundingClientRect(), list.map(el => el.getBoundingClientRect()), x, y);
    if (i >= 0) choose(list[i]);
    else scrollBy(from, x * 120, y * 120);
  };
  const scrollBy = (el, x, y) => (scroller(el) ?? [...el.querySelectorAll('*')].find(e => scroller(e) === e))?.scrollBy(x, y);
  const shutTop = () => {
    const dialog = top();
    // As Escape does, which a made key cannot.
    if (dialog?.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
    return !!dialog;
  };

  // ---- the cursor, and the list of controls ----
  const style = document.createElement('style');
  style.textContent = `.pad-ring { outline: 4px solid #ffd23e !important; outline-offset: 2px !important; box-shadow: 0 0 0 8px #1d1a14cc !important; }
#padCursor { position: fixed; left: 0; top: 0; z-index: 2147483647; width: 30px; height: 30px; margin: 0; pointer-events: none; }
#padList { position: fixed; inset: auto 16px 16px auto; z-index: 2147483647; width: fit-content; max-width: min(92vw, 600px); margin: 0; padding: 14px 20px; border: 2px solid #ffd23e; border-radius: 14px; background: #1d1a14f2; color: #fff; font: 600 16px/1.35 system-ui, sans-serif; text-align: left; pointer-events: none; }
#padList dl { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 6px 12px; margin: 8px 0 0; }
#padList dt, #padList dd { margin: 0; font: inherit; text-align: left; color: inherit; } #padList dt { color: #ffd23e; }`;
  const cursor = document.createElement('div'), list = document.createElement('div');
  cursor.id = 'padCursor';
  cursor.style.display = 'none';
  cursor.innerHTML = '<svg viewBox="0 0 30 30" width="30" height="30"><path d="M3 2l20 12-9 2-4 9z" fill="#ffd23e" stroke="#1d1a14" stroke-width="2.500" stroke-linejoin="round"/></svg>';
  cursor.setAttribute('aria-hidden', 'true');
  list.id = 'padList';
  list.style.display = 'none';
  list.setAttribute('role', 'status');
  // Above open dialogs too, where the browser can do that.
  if ('popover' in list) list.popover = 'manual';
  const showCursor = on => {
    cursor.style.display = on ? 'block' : 'none';
  };
  let listFor = 0;
  const showList = (map, seconds) => {
    const on = seconds > 0;
    listFor = seconds;
    if (on) {
      const dl = document.createElement('dl');
      for (const k of Object.keys(NAMES)) {
        const words = map.words[k] ?? (k === 'left' && map.left === 'cursor' ? 'Move the cursor' : k === 'a' && map.a === 'press' ? 'Press' : k === 'back' && map.back === 'list' ? 'Show this list' : '');
        if (!words || map[k] === null) continue;
        const [dt, dd] = [document.createElement('dt'), document.createElement('dd')];
        dt.textContent = NAMES[k];
        dd.textContent = words;
        dl.append(dt, dd);
      }
      list.replaceChildren('Controller', dl);
    }
    list.style.display = on ? 'block' : 'none';
    if (list.popover) try { if (on) list.showPopover(); else list.hidePopover(); } catch { /* It was so already. */ }
  };

  // ---- one player ----
  const players = maps.map((map, n) => ({ map: clean(map), n, held: {}, made: {}, ways: {}, was: {}, wait: {}, playing: false, rested: true }));
  const act = (p, name, on) => {
    const what = p.map[name], by = `${p.n}${name}`;
    if (on) p.held[name] = what;
    else delete p.held[name];
    if (!what) return;
    if (typeof what === 'function') what(on);
    else if (what === 'list') on && showList(p.map, listFor > 0 ? 0 : 8);
    else if (what === 'press' || what === 'menu press') {
      if (on) {
        showCursor(true);
        move();
        p.made[name] = press(under(), { button: what === 'press' ? 0 : 2 });
      } else if (p.made[name]) release(p.made[name]);
    } else if (/^[#.[]/.test(what)) {
      if (!on) {
        if (p.made[name]) release(p.made[name]);
        p.made[name] = null;
        return;
      }
      const el = [...document.querySelectorAll(what)].find(e => e.getClientRects().length);
      if (el && !el.disabled) p.made[name] = press(el, { id: ID + 1 + p.n * BUTTONS.length + BUTTONS.indexOf(name) });
    } else if (/^(next|last) /.test(what)) on && turnTab(what.slice(5), what[0] === 'n' ? 1 : -1);
    else if (on) holdKey(what, by);
    else freeKey(what, by);
  };
  const turnTab = (css, by) => {
    const tabs = [...document.querySelectorAll(css)].filter(e => e.getClientRects().length && !e.disabled);
    const open = tabs.findIndex(e => e.matches('[aria-selected=true], [aria-pressed=true], [aria-current]:not([aria-current=false]), .on, .open, .now, .active, .chosen, .current'));
    const el = tabs.at(((open < 0 && by < 0 ? 0 : open) + by + tabs.length) % tabs.length);
    if (el) release(press(el, { id: ID + 200 }));
  };
  const letGo = p => {
    for (const name of Object.keys(p.held)) act(p, name, false);
    for (const name of ['left', 'right', 'dpad']) {
      for (const code of KEYS[p.map[name]] ?? []) freeKey(code, `${p.n}${name}`);
      if (p.ways[name] && typeof p.map[name] === 'function') p.map[name](0, 0, 0);
      p.ways[name] = false;
    }
  };
  // Says true once when a direction begins, and again while it is held.
  const pulse = (p, name, x, y, dt) => {
    const way = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
    if (Math.hypot(x, y) < 0.5) { p.was[name] = null; return null; }
    const same = p.was[name]?.[0] === way[0] && p.was[name]?.[1] === way[1];
    p.wait[name] = same ? p.wait[name] - dt : WAIT;
    p.was[name] = way;
    if (same && p.wait[name] > 0) return null;
    if (same) p.wait[name] = AGAIN;
    return way;
  };
  const stick = (p, name, x, y, dt) => {
    const what = p.map[name], on = !!(x || y);
    if (!what) return;
    if (typeof what === 'function') {
      if (on || p.ways[name]) what(x, y, dt);
      p.ways[name] = on;
    } else if (KEYS[what]) {
      const far = Math.hypot(x, y) || 1, [l, r, u, d] = KEYS[what], go = Math.hypot(x, y) > 0.25;
      for (const [code, v] of [[l, -x], [r, x], [u, -y], [d, y]]) if (code) (go && v / far > 0.4 ? holdKey : freeKey)(code, `${p.n}${name}`);
    } else if (!on) {
      if (what === 'hop') pulse(p, name, 0, 0, dt);
    } else if (what === 'cursor') {
      // Slow near the middle, for small things.
      const speed = Math.max(innerWidth, innerHeight) * (0.15 + 0.75 * Math.hypot(x, y) ** 2) * dt;
      const [ox, oy] = [at.x, at.y];
      at.x = Math.max(1, Math.min(innerWidth - 2, at.x + x * speed));
      at.y = Math.max(1, Math.min(innerHeight - 2, at.y + y * speed));
      showCursor(true);
      move(at.x - ox, at.y - oy);
    } else if (what === 'hop') {
      const way = pulse(p, name, x, y, dt);
      if (!way) return;
      const all = buttonsIn(document), el = under().closest('button, a[href], input, select'), from = el && el.getBoundingClientRect().width ? el.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y };
      const others = all.filter(e => e !== el), i = padNext(from, others.map(e => e.getBoundingClientRect()), ...way);
      if (i < 0) return;
      others[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const [ox, oy] = [at.x, at.y];
      [at.x, at.y] = middle(others[i].getBoundingClientRect());
      showCursor(true);
      move(at.x - ox, at.y - oy);
    } else if (what === 'scroll') {
      const el = under();
      const box = scroller(el);
      if (box) return box.scrollBy(x * 900 * dt, y * 900 * dt);
      // Turned in notches, as a wheel is.
      p.turned = (p.turned ?? 0) + y * 9 * dt;
      if (Math.abs(p.turned) < 1) return;
      el.dispatchEvent(new WheelEvent('wheel', { view: window, bubbles: true, cancelable: true, composed: true, clientX: at.x, clientY: at.y, deltaY: Math.sign(p.turned) * 100 }));
      p.turned = 0;
    }
  };

  // ---- reading the controllers ----
  const seen = new Map(); // what is known about each controller, by its number
  const read = g => {
    let know = seen.get(g.index);
    if (!know || know.id !== g.id) seen.set(g.index, know = { id: g.id, rested: [], player: null });
    // An axis that has never been near its middle is a trigger, or a stick nobody has touched.
    const axis = i => {
      const v = g.axes[i] ?? 0;
      if (Math.abs(v) < 0.3) know.rested[i] = true;
      return know.rested[i] ? v : 0;
    };
    const b = i => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4);
    const on = { a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), lt: b(6), rt: b(7), back: b(8), start: b(9), ls: b(10), rs: b(11), dup: b(12), ddown: b(13), dleft: b(14), dright: b(15) };
    return { on, left: padStick(axis(0), axis(1)), right: padStick(axis(2), axis(3)), dpad: [b(15) - b(14), b(13) - b(12)], know };
  };
  const NONE = { on: {}, left: [0, 0], right: [0, 0], dpad: [0, 0] };
  const join = all => all.reduce((a, c) => {
    const far = (p, q) => (Math.hypot(...q) > Math.hypot(...p) ? q : p);
    return { on: Object.fromEntries(BUTTONS.map(k => [k, !!(a.on[k] || c.on[k])])), left: far(a.left, c.left), right: far(a.right, c.right), dpad: far(a.dpad, c.dpad) };
  }, NONE);
  const busy = s => Object.values(s.on).some(Boolean) || s.left.some(Boolean) || s.right.some(Boolean) || s.dpad.some(Boolean);

  // `byPad` is false while the player uses the mouse instead.
  let using = false, byPad = false, hadMenu = false;
  const play = (p, s, dt) => {
    const dialog = top(), playing = !dialog && (p.map.play?.() ?? true);
    if (playing !== p.playing) {
      letGo(p);
      p.playing = playing;
      p.rested = false;
      if (playing) unring();
      showCursor(playing && byPad && [p.map.left, p.map.right].includes('cursor'));
    }
    // After a change, a stick that is still pushed waits until it has been let go.
    if (!p.rested) {
      if (!s.left.some(Boolean) && !s.dpad.some(Boolean)) p.rested = true;
      else if (!playing) s = { ...s, left: [0, 0], dpad: [0, 0] };
    }
    const went = BUTTONS.filter(k => !!s.on[k] !== !!p.last?.[k]);
    p.last = { ...s.on };
    if (playing) {
      for (const k of went) if (s.on[k] || k in p.held) act(p, k, !!s.on[k]);
      for (const name of ['left', 'right', 'dpad']) stick(p, name, ...s[name], dt);
      return;
    }
    const root = dialog ?? document.body;
    for (const k of went) {
      if (!s.on[k]) { if (k === 'a' && p.made.menu) { release(p.made.menu); p.made.menu = null; } continue; }
      if (k === 'a') {
        // A present that opens while the player is pressing away should not be taken by accident.
        if (since < 0.35) continue;
        const el = current(root);
        if (!el) continue;
        if (el !== chosen) choose(el);
        if (isSlider(el)) tweak(el, 1);
        else p.made.menu = press(el, { id: ID + 100 + p.n });
      } else if (k === 'back') act(p, k, true), act(p, k, false);
      else if (k === 'b' || k === 'start') { if (!shutTop()) act(p, k, true), act(p, k, false); }
    }
    const way = pulse(p, 'menu', ...(s.dpad.some(Boolean) ? s.dpad : s.left), dt);
    if (way) step(root, ...way);
    if (s.right.some(Boolean)) scrollBy(chosen?.isConnected ? chosen : root, s.right[0] * 900 * dt, s.right[1] * 900 * dt);
  };

  let last = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const states = document.hasFocus() ? [...navigator.getGamepads()].filter(g => g?.connected).map(read) : [];
    // Steam can show one controller as two. So with one player all of them count, and with two each takes a place by being used.
    for (const s of states) if (s.know.player === null && busy(s)) {
      const twin = states.find(o => o !== s && o.know.player !== null && JSON.stringify([o.on, o.left, o.right]) === JSON.stringify([s.on, s.left, s.right]));
      s.know.player = twin?.know.player ?? Math.min(players.length - 1, new Set([...seen.values()].filter(k => k.player !== null)).size);
    }
    if (!using) {
      const first = states.find(busy);
      if (!first) return;
      using = true;
      document.head.append(style);
      document.body.append(cursor, list);
      showList(players[first.know.player].map, 7);
      // That button shows the list too, and would hide it again.
      for (const p of players) p.last = { back: first.on.back };
    }
    byPad ||= states.some(busy);
    const dialog = top(), menu = !!dialog || !(players[0].map.play?.() ?? true);
    since = menu === hadMenu && dialog === lastTop ? since + dt : 0;
    if (dialog !== lastTop) unring();
    hadMenu = menu;
    lastTop = dialog;
    if (listFor > 0 && (listFor -= dt) <= 0) showList(players[0].map, 0);
    // A menu that was drawn again keeps the place.
    // And what A would press is always shown.
    if (menu && byPad && since > 0.2 && (!ring || !chosen.isConnected)) choose(current(dialog ?? document.body));
    for (const [code, held] of keys) if ((held.next -= dt) <= 0) {
      held.next = AGAIN;
      key('keydown', code, true);
    }
    for (const p of players) play(p, join(states.filter(s => s.know.player === p.n)), dt);
    cursor.style.transform = `translate(${at.x}px, ${at.y}px)`;
  };
  requestAnimationFrame(frame);

  // Back to the mouse: the cursor goes away, and starts from there next time.
  addEventListener('pointermove', e => {
    if (!e.isTrusted || !using || (!e.movementX && !e.movementY)) return;
    if (!down) [at.x, at.y] = [e.clientX, e.clientY];
    showCursor(false);
    unring();
    byPad = false;
  }, true);
  addEventListener('blur', e => { if (e.isTrusted !== false) for (const p of players) letGo(p); });
};
