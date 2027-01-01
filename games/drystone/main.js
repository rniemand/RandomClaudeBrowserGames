// Drystone: input, the hotbar, the menu, saving and the main loop.

const SAVE_KEY = 'drystone-save';
const HOLD = 0.24; // seconds between blocks while a button is held
const $ = id => document.getElementById(id);
const canvas = $('view');

let world, player, view;
let slot = 0;
let playing = false;
let locked = false; // the mouse is captured, so moving it turns the head
let touch = matchMedia('(pointer: coarse)').matches;
let elsewhere = false; // another tab has saved since, so this one must not
let written = ''; // the save as last stored or loaded
let unsaved = 0; // seconds since the last save
const keys = new Set();
const held = { dig: false, build: false, jump: false, wait: 0 };
const stick = { id: null, x: 0, y: 0 };

// ---------------------------------------------------------------- saving

function store() {
  if (elsewhere || !world) return;
  unsaved = 0;
  const text = packSave(world, player, slot);
  if (text === written) return;
  try {
    localStorage.setItem(SAVE_KEY, text);
    written = text;
  } catch {
    note('This browser will not keep the world. It will be gone when you leave.');
  }
}

function begin(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  world = new World(seed);
  player = new Player(world);
  slot = 0;
}

function load() {
  let text = null, warning = '';
  try { text = localStorage.getItem(SAVE_KEY); } catch { warning = 'This browser will not keep the world between visits.'; }
  const found = text && readSave(text);
  if (text && !found?.whole) {
    try { localStorage.setItem(`${SAVE_KEY}-damaged`, text); } catch { /* Nothing more to try. */ }
    warning = found ? 'Part of the saved world could not be read, so some of your building is missing.' : 'The saved world could not be read, so this is a new one.';
  }
  if (found) {
    ({ world, player, slot } = found);
    written = text;
  } else begin();
  $('play').textContent = found ? 'Carry on building' : 'Start building';
  $('fresh').hidden = !found;
  $('warning').textContent = warning;
}

// ---------------------------------------------------------------- hotbar and messages

let noteTimer = 0;
function note(text, seconds = 2.2) {
  $('note').textContent = text;
  $('note').classList.add('on');
  noteTimer = seconds;
}

function choose(i, quiet) {
  slot = (i + HOTBAR.length) % HOTBAR.length;
  [...$('hotbar').children].forEach((button, k) => button.setAttribute('aria-pressed', k === slot));
  if (!quiet) note(BLOCKS[HOTBAR[slot]].name, 1.2);
}

HOTBAR.forEach((b, i) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label', BLOCKS[b].name);
  button.title = `${BLOCKS[b].name} (${i + 1})`;
  const icon = document.createElement('canvas');
  icon.width = icon.height = 96;
  drawBlock(icon, b);
  button.append(icon);
  button.addEventListener('pointerdown', () => choose(i));
  button.addEventListener('click', () => choose(i));
  button.addEventListener('mousedown', e => e.preventDefault()); // Keeps Space for jumping.
  $('hotbar').append(button);
});

// ---------------------------------------------------------------- playing and pausing

function release() {
  keys.clear();
  Object.assign(held, { dig: false, build: false, jump: false });
  Object.assign(stick, { id: null, x: 0, y: 0 });
  $('knob').style.translate = '';
  looks.clear();
  drag = null;
}

async function capture(again = true) {
  try {
    // Older browsers return nothing here and only fire events.
    await canvas.requestPointerLock();
  } catch {
    // Chrome refuses for a second after Escape, so it is worth asking once more. Dragging works until then.
    if (again) setTimeout(() => { if (playing && !locked && !touch) capture(false); }, 1400);
    else if (playing && !locked) note('Drag to look round. Click to dig, right-click to build.', 5);
  }
}

function setPlaying(on) {
  playing = on;
  release();
  document.body.classList.toggle('playing', on);
  $('menu').inert = on;
  $('hud').inert = !on;
  if (on) {
    canvas.focus({ preventScroll: true });
    if (!touch) capture();
    else note('Point the cross at a block, then dig or build.', 4);
  } else {
    if (document.pointerLockElement) document.exitPointerLock();
    $('play').textContent = 'Carry on building';
    $('fresh').hidden = false;
    $('warning').textContent = '';
    store();
    $('play').focus({ preventScroll: true });
  }
}
const pause = () => { if (playing) setPlaying(false); };

function setTouch(on) {
  touch = on;
  document.body.classList.toggle('touch', on);
}

$('play').addEventListener('pointerdown', e => setTouch(e.pointerType !== 'mouse'));
$('play').addEventListener('click', () => (elsewhere ? location.reload() : setPlaying(true)));
$('pause').addEventListener('click', pause);
$('fresh').addEventListener('click', () => $('freshBox').showModal());
$('freshBox').addEventListener('close', () => {
  if ($('freshBox').returnValue !== 'yes') return;
  $('freshBox').returnValue = '';
  begin();
  choose(0, true);
  view.show(world);
  store();
  setPlaying(true);
});

// ---------------------------------------------------------------- digging and building

const FAR = 'Nothing in reach.';
function act(what) {
  held.wait = HOLD;
  if (what === 'dig') {
    if (!player.target()) note(FAR);
    else if (player.dig()) soon();
    else note('Bedrock will not shift.');
    return;
  }
  const said = player.build(HOTBAR[slot]);
  if (said === 'ok') soon();
  else if (said === 'self') note('You are standing there.');
  else note(said === 'far' ? FAR : 'That is the edge of the world.');
}
const soon = () => { unsaved = Math.max(unsaved, 9); }; // Save within a second of the last change.
function hold(what, on) {
  if (on && playing && !held[what]) act(what);
  held[what] = on && playing;
}

function turn(dx, dy, rate) {
  player.yaw = (player.yaw - dx * rate) % (Math.PI * 2);
  player.pitch = clamp(player.pitch - dy * rate, -1.55, 1.55);
}

// ---------------------------------------------------------------- mouse

let drag = null; // looking round by dragging, when the mouse cannot be captured
document.addEventListener('pointerlockchange', () => {
  const was = locked;
  locked = document.pointerLockElement === canvas;
  drag = null;
  document.body.classList.toggle('locked', locked);
  if (locked && !playing) document.exitPointerLock();
  if (was && !locked) pause();
});
canvas.addEventListener('mousedown', e => {
  if (!playing) return;
  e.preventDefault();
  canvas.focus({ preventScroll: true });
  if (e.button === 2) hold('build', true);
  else if (e.button === 0 && locked) hold('dig', true);
  else if (e.button === 0) drag = { x: e.clientX, y: e.clientY, moved: 0 };
});
addEventListener('mousemove', e => {
  if (!playing) return;
  // Some browsers now and then report one absurd jump.
  if (locked) { if (Math.hypot(e.movementX, e.movementY) < 500) turn(e.movementX, e.movementY, 0.0023); return; }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.hypot(dx, dy);
  if (drag.moved > 4) turn(dx, dy, 0.005);
  Object.assign(drag, { x: e.clientX, y: e.clientY });
});
addEventListener('mouseup', e => {
  if (e.button === 2) hold('build', false);
  if (e.button !== 0) return;
  if (drag && drag.moved <= 4 && playing) act('dig');
  drag = null;
  hold('dig', false);
});
addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
let rolled = 0;
addEventListener('wheel', e => {
  if (!playing) return;
  // Trackpads send many small steps for what a mouse wheel sends as one.
  rolled += e.deltaMode ? e.deltaY * 40 : e.deltaY;
  if (Math.abs(rolled) < 50) return;
  choose(slot + Math.sign(rolled));
  rolled = 0;
}, { passive: true });

// ---------------------------------------------------------------- touch

const looks = new Map(); // fingers that turn the head
function lookWith(element) {
  element.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !playing) return;
    e.preventDefault(); // Stops the browser sending mouse clicks for the same touch.
    setTouch(true);
    element.setPointerCapture(e.pointerId);
    looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  element.addEventListener('pointermove', e => {
    const from = looks.get(e.pointerId);
    if (!from) return;
    turn(e.clientX - from.x, e.clientY - from.y, 0.0062);
    Object.assign(from, { x: e.clientX, y: e.clientY });
  });
  for (const type of ['pointerup', 'pointercancel']) element.addEventListener(type, e => looks.delete(e.pointerId));
}
lookWith(canvas);

// The buttons also turn the head if the finger slides, so digging along a wall takes one thumb.
for (const what of ['dig', 'build', 'jump']) {
  const button = $(what);
  lookWith(button);
  const press = on => (what === 'jump' ? (held.jump = on && playing) : hold(what, on));
  button.addEventListener('pointerdown', () => press(true));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => press(false));
}

function push(e) {
  const box = $('stick').getBoundingClientRect(), r = box.width / 2;
  let x = (e.clientX - box.left - r) / (r * 0.7), y = (e.clientY - box.top - r) / (r * 0.7);
  const far = Math.max(1, Math.hypot(x, y));
  [x, y] = [x / far, y / far];
  Object.assign(stick, Math.hypot(x, y) < 0.15 ? { x: 0, y: 0 } : { x, y });
  $('knob').style.translate = `${x * r * 0.6}px ${y * r * 0.6}px`;
}
$('stick').addEventListener('pointerdown', e => {
  if (!playing || stick.id !== null) return;
  e.preventDefault();
  $('stick').setPointerCapture(e.pointerId);
  stick.id = e.pointerId;
  push(e);
});
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) push(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stick').addEventListener(type, e => {
  if (e.pointerId !== stick.id) return;
  Object.assign(stick, { id: null, x: 0, y: 0 });
  $('knob').style.translate = '';
});

// ---------------------------------------------------------------- keys

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
addEventListener('keydown', e => {
  if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(); return; }
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (digit) { choose(digit[1] - 1); return; }
  if (!GAME_KEYS.has(e.code)) return;
  e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyQ') hold('dig', true);
  if (e.code === 'KeyE') hold('build', true);
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if (e.code === 'KeyQ') hold('dig', false);
  if (e.code === 'KeyE') hold('build', false);
});

// ---------------------------------------------------------------- the main loop

const pair = (more, less) => Number(keys.has(more)) - Number(keys.has(less));

// Moves the game on by this many seconds and draws it. Also handy from the console.
function tick(dt) {
  if (playing) {
    turn(pair('ArrowRight', 'ArrowLeft') * dt, pair('ArrowDown', 'ArrowUp') * dt, 2);
    const input = {
      ahead: pair('KeyW', 'KeyS') - stick.y,
      right: pair('KeyD', 'KeyA') + stick.x,
      jump: keys.has('Space') || held.jump,
      hop: touch,
    };
    for (let left = dt; left > 1e-6; left -= 1 / 60) player.step(Math.min(left, 1 / 60), input);
    held.wait -= dt;
    if (held.wait <= 0 && (held.dig || held.build)) act(held.dig ? 'dig' : 'build');
    unsaved += dt;
    if (unsaved > 10) store();
  }
  if (noteTimer > 0 && (noteTimer -= dt) <= 0) $('note').classList.remove('on');
  view.render(player, playing ? player.target() : null, dt);
}

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  tick(Math.min(0.1, (now - last) / 1000));
  last = now;
}

addEventListener('blur', release);
addEventListener('resize', () => view?.resize());
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); store(); } });
addEventListener('storage', e => {
  if (e.key !== SAVE_KEY || elsewhere || e.newValue === written) return;
  pause();
  elsewhere = true;
  $('play').textContent = 'Load the latest';
  $('fresh').hidden = true;
  $('warning').textContent = 'This world has been changed in another tab.';
});

load();
setTouch(touch);
choose(slot, true);
$('hud').inert = true;
try {
  view = new View(canvas);
} catch (error) {
  console.error(error);
  $('warning').textContent = 'This browser could not start 3D graphics, which the game needs.';
  $('play').disabled = true;
}
if (view) {
  view.show(world);
  view.resize();
  requestAnimationFrame(now => { last = now; loop(now); });
}

// ---- controller ----
usePad({
  play: () => playing,
  left: ['wasd', 'Walk'],
  right: [(x, y, dt) => turn(x * dt, y * dt, 2.6), 'Look around'],
  a: ['Space', 'Jump'],
  lt: ['KeyQ', 'Dig'],
  rt: ['KeyE', 'Build'],
  lb: [on => on && choose((slot + $('hotbar').children.length - 1) % $('hotbar').children.length), 'Block before'],
  rb: [on => on && choose((slot + 1) % $('hotbar').children.length), 'Next block'],
  b: null,
  start: ['Escape', 'Menu'],
});
