// Shared: small helpers for the page and the main loop. Load it before main.js.
//
//   $('go')                                    the element with that id
//   write('score', '12')                       sets an element's text, only if it changed
//   element('li', { className: 'x' }, 'Hi')    a new element, with its properties and what goes inside
//   plural(2, 'move')                          '2 moves'. A third argument gives an odd plural: plural(2, 'die', 'dice')
//   dialogOpen()                               true while any <dialog> is open, which usually means the game is paused
//   runLoop(tick)                              calls tick(dt) every frame. `dt` is in seconds, from 0 to 0.1
//
// Make `tick` a function of its own, so that tests can call tick(1 / 60) by hand.

const $ = id => document.getElementById(id);
const write = (id, text) => {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
};
const element = (tag, props = {}, ...inside) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...inside);
  return el;
};
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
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
