// Shared: small helpers for the page and the main loop. Load it before main.js.
//
//   $('go')                                    the element with that id
//   write('score', '12')                       sets an element's text, only if it changed
//   element('li', { className: 'x' }, 'Hi')    a new element, with its properties and what goes inside
//   plural(2, 'move')                          '2 moves'. A third argument gives an odd plural: plural(2, 'die', 'dice')
//   setText(el, '12')                          the same for an element at hand
//   starText(2)                                '★★☆'
//   calm.matches, coarse.matches               true if the player asked for less motion, and if they use a finger
//   grab(el, e.pointerId)                      keeps a finger with an element when it slides off
//   replay(el, 'wobble')                       plays an animation again, by taking classes off and putting them on
//   differs('coins', 12)                       true if this is not what differs() was last told under that name, so that
//                                              only what changed is drawn. `drawn` holds it all; drawAgain() forgets it
//   openDialog(id), swapDialog(from, to)       opens a dialog, unless it is open. closeAll() closes every one
//   dialogOpen()                               true while any <dialog> is open, which usually means the game is paused
//   runLoop(tick)                              calls tick(dt) every frame. `dt` is in seconds, from 0 to 0.1
//
// Make `tick` a function of its own, so that tests can call tick(1 / 60) by hand.

const $ = id => document.getElementById(id);
const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const write = (id, text) => setText($(id), text);
const element = (tag, props = {}, ...inside) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...inside);
  return el;
};
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const starText = (n, of = 3) => '★'.repeat(n) + '☆'.repeat(of - n);

// In Node there is nobody to ask.
const [calm, coarse] = ['(prefers-reduced-motion: reduce)', '(pointer: coarse)'].map(query => globalThis.matchMedia?.(query) ?? { matches: false });
// A finger may be gone already, and a controller's or a test's never was there. All works without, while it stays on.
const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* As above. */ } };
const replay = (el, names) => {
  const list = names.trim().split(/\s+/);
  el.classList.remove(...list);
  void el.offsetWidth;
  el.classList.add(...list);
};
const drawn = {};
const differs = (key, value) => drawn[key] !== value && ((drawn[key] = value), true);
const drawAgain = () => { for (const key in drawn) delete drawn[key]; };

const openDialog = id => { if (!$(id).open) $(id).showModal(); };
const swapDialog = (from, to) => {
  $(from).close();
  openDialog(to);
};
const closeAll = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
const dialogOpen = () => !!document.querySelector('dialog[open]');

const runLoop = tick => {
  let last = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    // The first frame can be stamped slightly before the script ran, hence the lower limit.
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    tick(dt);
  };
  requestAnimationFrame(frame);
};
