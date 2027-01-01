// Nightshift: input, menus, saving and the main loop. Uses shared/save.js, sound.js and page.js.

const slot = new SaveSlot('nightshift-save');
const save = loadSave(slot.read());
const catchUp = stored => takeResults(save, stored);
const store = () => slot.write(save, catchUp);

const world = new World($('view'), $('marks'));
const sound = new Sound();
sound.on = save.sound;
sound.listen();

const seconds = n => `${n.toFixed(1)} s`;
const coatOf = id => COATS.find(c => c.id === id);
const SIGNS = { swift: '⏱', unseen: '◉', tidy: '⚱' };

let screen = 'title'; // or 'play' or 'done'
let shown = FLOORS[Math.min(opened(save), FLOORS.length) - 1]; // the floor on the title screen
let night = null;
let spare = 0; // time not yet simulated
let ended = 0; // seconds since the night ended
let settled = null;
let flashFor = 0;
let tries = 0;
let gotAt = null; // when the exhibit was taken

const playing = () => screen === 'play' && night.phase === 'play' && !dialogOpen();

// ---------------------------------------------------------------- screens

function setScreen(name) {
  screen = name;
  document.body.dataset.screen = name;
  $('title').hidden = name !== 'title';
  $('done').hidden = name !== 'done';
  $('panel').scrollTop = 0;
  arrange();
}
// Behind the title the guards walk their rounds and nobody is about.
function idle(floor) {
  const n = new Night(floor);
  n.moveCat = () => {};
  n.cat.hidden = true;
  n.demo = true;
  return n;
}
function show(n) {
  night = n;
  spare = 0;
  world.begin(n, coatOf(save.coat));
}
function badge(id, won, text) {
  return element('li', { className: won ? 'won' : '' }, element('span', { textContent: SIGNS[id], ariaHidden: 'true' }), element('b', { textContent: BADGES.find(b => b.id === id).name }), element('small', { textContent: text }));
}
function toTitle() {
  letGo();
  show(idle(shown));
  drawTitle();
  setScreen('title');
}
function drawTitle() {
  const open = opened(save);
  $('floors').replaceChildren(...FLOORS.map((f, i) => {
    const r = save.floors[f.id], shut = i >= open;
    const b = element('button', { className: `floor${f === shown ? ' chosen' : ''}${r?.ghost ? ' ghost' : ''}`, disabled: shut, onclick: () => choose(f) },
      element('b', { textContent: i + 1 }), element('span', { className: 'pips', ariaHidden: 'true' }, ...BADGES.map(({ id }) => element('i', { className: r?.[id] ? 'won' : '' }))));
    b.setAttribute('aria-label', shut ? `Floor ${i + 1}, locked` : `Floor ${i + 1}, ${f.name}, ${r ? BADGES.filter(b => r[b.id]).length : 0} of 3 badges`);
    b.setAttribute('aria-pressed', f === shown);
    return b;
  }));
  const r = save.floors[shown.id];
  write('floorName', shown.name);
  write('floorLoot', shown.loot);
  write('floorAbout', shown.about);
  $('floorBadges').replaceChildren(badge('swift', r?.swift, `within ${shown.par} s`), badge('unseen', r?.unseen, 'never spotted'), badge('tidy', r?.tidy, 'nothing broken'));
  write('floorBest', r ? `Best time ${seconds(r.time)}${r.ghost ? '. All three in one night!' : ''}` : 'Not robbed yet');
  const n = badgeCount(save), next = COATS.find(c => c.need > n);
  write('ahead', next ? `${plural(n, 'badge')} so far. A new coat at ${next.need}.` : 'Every badge, every coat. Good cat.');
  drawSettings();
}
function choose(f) {
  shown = f;
  show(idle(f));
  drawTitle();
  $('floors').children[FLOORS.indexOf(f)].focus({ preventScroll: true });
}
function drawSettings() {
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
  for (const b of document.querySelectorAll('[data-swap]')) b.textContent = `Touch buttons: ${save.swap ? 'left' : 'right'}`;
  document.body.classList.toggle('swapped', save.swap);
}
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  drawSettings();
  store();
}
function drawCoats() {
  const n = badgeCount(save), css = c => `#${c.toString(16).padStart(6, '0')}`;
  $('coatList').replaceChildren(...COATS.map(c => {
    const swatch = element('i', { className: 'swatch' });
    swatch.style.background = `linear-gradient(${css(c.coat)} 58%, ${css(c.collar)} 58% 70%, ${css(c.belly)} 70%)`;
    const b = element('button', { className: 'coat', disabled: c.need > n, onclick: () => { save.coat = c.id; store(); drawCoats(); } }, swatch, element('b', { textContent: c.name }), element('small', { textContent: c.need > n ? `${c.need} badges` : c.id === save.coat ? 'Wearing' : 'Wear' }));
    b.setAttribute('aria-pressed', c.id === save.coat);
    return element('li', {}, b);
  }));
  write('coatText', `You have ${plural(n, 'badge')} of ${FLOORS.length * 3}. Vases broken in total: ${save.broken.toLocaleString()}.`);
}

// ---------------------------------------------------------------- a night

function begin(floor) {
  if (floor !== shown || screen !== 'play') tries = 0;
  tries++;
  shown = floor;
  letGo();
  show(new Night(floor));
  ended = flashFor = 0;
  settled = gotAt = null;
  $('flash').classList.remove('on');
  setScreen('play');
  drawHud();
}
function flash(text, time = 1.5) {
  write('flash', text);
  $('flash').classList.add('on');
  flashFor = time;
}
function drawHud() {
  const { floor } = night;
  write('clock', seconds(night.clock));
  write('job', night.has ? 'Back to the window' : `${FLOORS.indexOf(floor) + 1}. ${floor.name}`);
  const now = badgesFor(floor, { time: night.clock, seen: night.seen, broken: night.broken });
  for (const { id } of BADGES) $(`has-${id}`).classList.toggle('lost', !now[id]);
  const ready = !!night.target();
  $('swipe').disabled = !ready;
}
function tip() {
  if (screen !== 'play' || night.phase !== 'play') return '';
  const { floor } = night, touch = document.body.classList.contains('touch');
  if (floor === FLOORS[0] && !night.begun) return touch ? 'Drag anywhere to walk. Walking is silent. Hold Run to go faster, but guards can hear it.' : 'Walk with the arrow keys or WASD. Walking is silent. Hold Shift to run, but guards can hear it.';
  if (floor.id === 'spoons' && night.target()) return touch ? 'Press Swipe. You know you want to.' : 'Press Space. You know you want to.';
  if (save.floors[floor.id]) return '';
  if (tries > 2 && !night.begun) return 'Nothing starts until you move. Watch their rounds first: the dots show where they walk.';
  // Not for long, as it can cover the floor on a small screen.
  if (night.has && gotAt === null) gotAt = night.clock;
  if (night.clock - (gotAt ?? 0) > 8) return '';
  return floor.tips[night.has ? 1 : 0];
}
function swipe() {
  if (playing() && !night.swipe()) sound.play('no');
}
function handle(e) {
  world.happen(e);
  if (e.type === 'noise') { if (e.what !== 'crash' && e.what !== 'alarm') sound.play(e.what); return; }
  sound.play(e.type);
  if (e.type === 'spotted') flash('Spotted! Run, or hide', 1.2);
  else if (e.type === 'alarm') flash('The camera saw you!', 1.2);
  else if (e.type === 'grab') flash(night.floor.loot, 1.6);
  else if (e.type === 'caught') { letGo(); flash('Caught, and put out for the night', 2); }
  else if (e.type === 'away') {
    letGo();
    const stored = slot.read(); // another tab may have broken something since
    if (stored) catchUp(stored);
    settled = settle(save, night.floor, night.result);
    store();
    flash('Away over the rooftops', 1.4);
  }
}
function drawDone() {
  const { floor, result } = night, { now, ghost, old, best, coats, fresh } = settled;
  write('doneWhat', floor.name);
  write('doneLoot', floor.loot);
  write('doneTime', seconds(result.time));
  write('doneBest', best ? (old ? `New best, down from ${seconds(old.time)}` : 'Your first time to beat') : `Your best is ${seconds(old.time)}`);
  $('doneBadges').replaceChildren(badge('swift', now.swift, `within ${floor.par} s`), badge('unseen', now.unseen, result.seen ? `spotted ${plural(result.seen, 'time')}` : 'never spotted'), badge('tidy', now.tidy, result.broken ? `${result.broken} broken` : 'nothing broken'));
  const news = [];
  if (ghost && !old?.ghost) news.push('All three badges in one night. They will never know.');
  else if (fresh.length) news.push(`New: ${fresh.map(id => BADGES.find(b => b.id === id).name).join(' and ')}.`);
  for (const c of coats) news.push(`New coat: ${c.name}. Try it on from the title screen.`);
  const next = FLOORS[FLOORS.indexOf(floor) + 1];
  if (!next && !old) news.push('That was the last floor. The museum has asked for a dog.');
  $('doneNew').replaceChildren(...news.map(textContent => element('p', { textContent })));
  $('next').hidden = !next;
  if (next) write('next', `Next: ${next.name}`);
  $('again').className = next ? 'plain' : 'go';
  setScreen('done');
}

// ---------------------------------------------------------------- input

const WAYS = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
const held = new Set(); // keys
const taps = new Set(); // keys pressed since the last step, so that a quick tap is not lost
let stick = null; // the finger or mouse that steers: { id, x, y, nx, ny, mouse }
let runner = null; // the finger on Run
const STICK = 52; // pixels to full speed
function letGo() {
  held.clear();
  taps.clear();
  stick = runner = null;
  $('stick').hidden = true;
  $('run').classList.remove('down');
}
function readInput() {
  let x = 0, y = 0;
  for (const k of new Set([...held, ...taps])) if (WAYS[k]) { x += WAYS[k][0]; y += WAYS[k][1]; }
  taps.clear();
  const dash = held.has('shift') || runner !== null;
  if (!x && !y && stick) {
    if (stick.mouse) {
      const at = world.spot(night.cat.x, night.cat.y, 0.2);
      x = (stick.nx - at.x) / 40;
      y = (stick.ny - at.y) / 40;
      if (Math.hypot(x, y) < 0.3) x = y = 0;
    } else {
      x = (stick.nx - stick.x) / STICK;
      y = (stick.ny - stick.y) / STICK;
      if (Math.hypot(x, y) < 0.2) x = y = 0;
    }
  }
  const far = Math.hypot(x, y);
  if (far > 1) { x /= far; y /= far; }
  night.want = { x, y, dash };
}
// The finger may already be gone, and then there is nothing to hold on to.
const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* It still works while the finger stays on it. */ } };
$('view').onpointerdown = e => {
  if (!playing()) return;
  const mouse = e.pointerType === 'mouse';
  if (mouse && e.button === 2) { swipe(); return; }
  if (stick || e.button) return;
  grab($('view'), e.pointerId);
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, mouse };
  if (!mouse) { $('stick').hidden = false; drawStick(); }
};
$('view').onpointermove = e => {
  if (stick?.id !== e.pointerId) return;
  stick.nx = e.clientX;
  stick.ny = e.clientY;
  if (stick.mouse) return;
  // The stick comes along when the finger goes past its edge, so turning back is quick.
  const dx = stick.nx - stick.x, dy = stick.ny - stick.y, far = Math.hypot(dx, dy);
  if (far > STICK) { stick.x += dx * (1 - STICK / far); stick.y += dy * (1 - STICK / far); }
  drawStick();
};
function drawStick() {
  $('stick').style.transform = `translate(${stick.x}px, ${stick.y}px)`;
  $('knob').style.transform = `translate(${stick.nx - stick.x}px, ${stick.ny - stick.y}px)`;
}
$('view').onpointerup = $('view').onpointercancel = e => {
  if (stick?.id !== e.pointerId) return;
  stick = null;
  $('stick').hidden = true;
};
$('run').onpointerdown = e => { grab($('run'), e.pointerId); runner = e.pointerId; $('run').classList.add('down'); };
$('run').onpointerup = $('run').onpointercancel = e => { if (runner === e.pointerId) { runner = null; $('run').classList.remove('down'); } };
$('swipe').onpointerdown = e => { if (!e.button) swipe(); };
$('stage').oncontextmenu = e => { if (screen === 'play') e.preventDefault(); };
const isTouch = on => {
  if (document.body.classList.contains('touch') === on) return;
  document.body.classList.toggle('touch', on);
  arrange();
};
addEventListener('pointerdown', e => { if (e.pointerType !== 'pen') isTouch(e.pointerType === 'touch'); }, true);
isTouch(matchMedia('(pointer: coarse)').matches);

document.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (key === 'm' && !e.repeat) { setSound(!save.sound); return; }
  if (dialogOpen()) return;
  if (screen === 'play') {
    if (WAYS[key] || key === 'shift') { held.add(key); taps.add(key); isTouch(false); }
    else if (key === ' ' || key === 'e') { if (!e.repeat) swipe(); }
    else if (key === 'r') { if (!e.repeat) begin(shown); }
    else if (key === 'escape' || key === 'p') { if (!e.repeat) pause(); }
    else return;
    e.preventDefault();
  } else if (key === 'enter' && !e.repeat && !e.target.closest?.('button, a')) {
    e.preventDefault();
    if (screen === 'title') begin(shown); else if (!$('next').hidden) goOn(); else begin(shown);
  } else if (key === 'r' && screen === 'done' && !e.repeat) begin(shown);
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
function pause() {
  if (screen !== 'play' || night.phase !== 'play' || dialogOpen()) return;
  letGo();
  $('menuBox').showModal();
}
addEventListener('blur', () => { letGo(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

const goOn = () => begin(FLOORS[FLOORS.indexOf(shown) + 1]);
$('go').onclick = () => begin(shown);
$('next').onclick = goOn;
$('again').onclick = () => begin(shown);
$('home').onclick = () => { shown = FLOORS[Math.min(opened(save) - 1, FLOORS.indexOf(shown) + (settled?.opened ? 1 : 0))]; toTitle(); };
$('pause').onclick = pause;
$('resume').onclick = () => $('menuBox').close();
$('restart').onclick = () => { $('menuBox').close(); begin(shown); };
$('quit').onclick = () => { $('menuBox').close(); toTitle(); };
$('coatOpen').onclick = () => { drawCoats(); $('coatBox').showModal(); };
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);
for (const b of document.querySelectorAll('[data-swap]')) b.onclick = () => { save.swap = !save.swap; drawSettings(); arrange(); store(); };

// ---------------------------------------------------------------- main loop

function arrange() {
  const stage = $('stage').getBoundingClientRect(), box = $('panel').getBoundingClientRect();
  if (screen === 'play') world.inset = stage.height <= 480 ? { left: 0, right: 0, top: 50, bottom: 4, [save.swap ? 'left' : 'right']: document.body.classList.contains('touch') ? 200 : 0 } : { left: 0, right: 0, top: 76, bottom: stage.width < 640 ? 120 : 60 };
  else if (box.width > stage.width * 0.9) world.inset = { left: 0, right: 0, top: 0, bottom: box.height };
  else world.inset = { left: box.right, right: 0, top: 0, bottom: 0 };
  world.resize();
}
new ResizeObserver(arrange).observe($('stage'));
new ResizeObserver(arrange).observe($('panel'));

function advance() {
  for (const o of [night.cat, ...night.guards, ...night.cams]) o.was = { x: o.x, y: o.y, a: o.a };
  if (screen === 'play' && night.phase === 'play') readInput();
  night.step();
  const events = night.events.splice(0);
  if (!night.demo) for (const e of events) handle(e);
}
function tick(dt) {
  if (dialogOpen() && screen === 'play') dt = 0;
  spare += dt;
  while (spare >= TICK) { spare -= TICK; advance(); }
  if (flashFor > 0 && (flashFor -= dt) <= 0) $('flash').classList.remove('on');
  if (screen === 'play') {
    drawHud();
    write('tip', tip());
    if (night.phase !== 'play' && (ended += dt) > (night.phase === 'away' ? 1.3 : 1.6)) { if (night.phase === 'away') drawDone(); else begin(shown); }
  }
  world.draw(dt, spare / TICK, !night.demo, screen === 'play');
}

toTitle();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => screen === 'play' && !dialogOpen(),
  left: ['wasd', 'Walk'],
  right: null,
  a: ['Space', 'Swipe'],
  rt: ['ShiftLeft', 'Run'],
  b: 'ShiftLeft',
  start: ['KeyP', 'Menu'],
});
