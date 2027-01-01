// For a browser's console, to play through the page's own buttons and fingers without waiting. Load it with:
//   for (const f of ['pilot', 'try']) await new Promise(done => document.head.append(Object.assign(document.createElement('script'), { src: `tools/${f}.js`, onload: done })));
//
//   touch(x, y, toX, toY)     a finger that presses at one place on the page and lifts at another
//   run(seconds)              plays on by hand with simulated presses on the buns (`run(s, false)` only watches)
//   rich(stage, share)        opens everything up to a stage, with that share of every recipe. Changes the player's save
const firePointer = (type, x, y, on = document.elementFromPoint(x, y) ?? document.body, pointerType = 'touch') => on.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType, isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
const touch = (x, y, toX = x, toY = y) => {
  const on = document.elementFromPoint(x, y);
  firePointer('pointerdown', x, y, on);
  for (let k = 1; k <= 5 && (toX !== x || toY !== y); k++) { firePointer('pointermove', x + (toX - x) * k / 5, y + (toY - y) * k / 5, on); tick(1 / 60); }
  firePointer('pointerup', toX, toY, on);
  if (on.closest('button')) on.closest('button').click();
  return on.id || on.parentElement?.id || on.tagName;
};
const run = (seconds, poke = true, fps = 30) => {
  let wait = 0;
  for (let t = 0; t < seconds && !dialogOpen(); t += 1 / fps) {
    wait -= 1 / fps;
    if (poke && wait <= 0 && shift.phase === 'bake') {
      let first = -1, d = Infinity;
      for (let i = 0; i < shift.high; i++) if (shift.live[i] && shift.board[i] < 0) { const g = shift.togo(i); if (g < d) { d = g; first = i; } }
      if (first >= 0) { const [x, y] = world.onPage(shift.x[first], -DEPTH + 0.4, shift.z[first]); if (document.elementFromPoint(x, y) === pad) touch(x, y); wait = 0.5; }
    }
    tick(1 / fps);
  }
  return { phase: shift.phase, time: Math.round(shift.time), alive: shift.alive, baked: shift.baked, out: shift.out, order: Math.round(shift.order), coins: Math.round(shift.coins) };
};
const rich = (stage, share = 1) => {
  for (let s = 0; s < stage; s++) bakery.stages[s] = Math.max(1, bakery.stages[s]);
  for (const id in RECIPES) bakery.recipes[id] = Math.max(1, Math.round(Math.min(RECIPES[id].max, 14) * share));
  bakery.stats.shifts ||= 1;
  bakery.sum();
  enter(stage);
};
// Plays by itself for so many minutes of game time and carries on from there, as a real player would stand.
const earned = (minutes, seed = 2) => { const r = playGame('usual', seed, minutes / 60, 'usual', 20000); bakery = new Bakery(r.save); slot.write(bakery.save()); enter(bakery.open); return [r.stage, r.minutes]; };
// Middle of a button, and a place on the rim, both on the page.
const mid = b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const rim = i => { const s = shift.tray.spots[i % shift.tray.spots.length]; return world.onPage(s.x, 0.3, s.z); };
// Puts down, drags, chooses, moves and lifts tools and throws a flour bomb, all with a finger. Returns what went wrong.
const handle = () => {
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); };
  shift.tools = []; hold = {}; press = null; showReady(); tick(0.03);
  touch(...mid(trayButtons.toaster)); ok(hold.type === 'toaster', 'choose in the tray');
  touch(...rim(10)); ok(shift.count('toaster') === 1 && hold.type === 'toaster', 'put down');
  touch(...rim(60)); ok(shift.count('toaster') === 2, 'put down a second');
  touch(...mid(trayButtons.toaster)); ok(!hold.type, 'let go');
  touch(...mid(trayButtons.butter), ...rim(100)); ok(shift.count('butter') === 1 && !hold.type, 'drag from the tray');
  const t = shift.tools[0], on = () => world.onPage(t.x, 0.7, t.z);
  touch(...on()); ok(hold.tool === t && !$('toolCard').hidden, 'choose on the rim');
  touch(...rim(30)); ok(len(t.x - shift.tray.spots[30].x, t.z - shift.tray.spots[30].z) < 1.7 && !hold.tool, 'move by pressing');
  touch(...on(), ...rim(150)); ok(len(t.x - shift.tray.spots[150].x, t.z - shift.tray.spots[150].z) < 1.7 && !hold.tool, 'move by dragging');
  touch(...on()); touch(...mid($('lift'))); ok(shift.count('toaster') === 1, 'lift');
  touch(...mid($('setUp'))); touch(...mid($('begin'))); ok(shift.phase === 'bake', 'start');
  run(16);
  touch(...mid(specialButtons.flour)); ok(hold.special === 'flour', 'choose flour');
  const c = world.onPage(...[shift.tray.path[20][0], -DEPTH, shift.tray.path[20][1]]);
  touch(...c, c[0] + 20, c[1] + 8); ok(shift.waits.flour > 0 && !hold.special, 'throw flour');
  touch(...mid(specialButtons.rush)); ok(shift.going.rush > 0, 'rush');
  const small = [...document.querySelectorAll('#game button')].filter(b => b.offsetParent && Math.min(b.offsetWidth, b.offsetHeight) < 44).map(b => b.id || b.title);
  ok(!small.length, `small: ${small}`);
  ok(document.documentElement.scrollWidth <= innerWidth, 'page is too wide');
  for (const b of document.querySelectorAll('#game button')) if (b.offsetParent) { const r = b.getBoundingClientRect(); ok(r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, `off the page: ${b.id || b.title}`); }
  return wrong;
};
