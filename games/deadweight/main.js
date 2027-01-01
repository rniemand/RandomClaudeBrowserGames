// Deadweight: input, menus, lessons, saving and the main loop. Uses shared/save.js, sound.js and page.js.

const slot = new SaveSlot('deadweight-save');
const save = loadSave(slot.read());
const catchUp = stored => takeResults(save, stored);
const store = () => slot.write(save, catchUp);

const world = new World($('view'));
const sound = new Sound();
sound.on = save.sound;
sound.listen();

const number = n => n.toLocaleString('en-US');
const metresText = n => `${n.toFixed(1)} m`;
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const dayText = id => new Date(`${id}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

let screen = 'title'; // or 'play' or 'done'
let shownShip = shipOf(save.ship); // the one on the title screen, which may still be locked
let voyage = null;
let spare = 0; // time not yet simulated
let ended = 0; // seconds since the voyage ended
let settled = null;
let reached = 0; // load lines passed on this voyage
let flashFor = 0;
let sure = 0; // how long the second press on Cast off is still awaited
let slowDraw = 0;

const loading = () => screen === 'play' && voyage.phase === 'load' && !dialogOpen();
const sailing = () => screen === 'play' && voyage.phase === 'sail' && !dialogOpen();

// ---------------------------------------------------------------- pictures

// The outline of a piece of cargo, from the same shapes that the physics uses.
function icon(kind) {
  const xs = [], ys = [];
  const d = kind.shapes.map(s => {
    if (!Array.isArray(s)) { xs.push(s.x - s.r, s.x + s.r); ys.push(s.y - s.r, s.y + s.r); return `M${s.x - s.r} ${-s.y}a${s.r} ${s.r} 0 1 0 ${2 * s.r} 0a${s.r} ${s.r} 0 1 0 ${-2 * s.r} 0Z`; }
    for (const [x, y] of s) { xs.push(x); ys.push(y); }
    return `M${s.map(([x, y]) => `${x} ${-y}`).join('L')}Z`;
  }).join('');
  const l = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - b;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  // No bigger than life: a tea chest looks smaller than a canoe.
  const size = Math.max(w, h, 2.2);
  svg.setAttribute('viewBox', `${l + w / 2 - size / 2} ${-b - h / 2 - size / 2} ${size} ${size}`);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}
function drawMarks(id, ship, score) {
  $(id).replaceChildren(...MARKS.map((m, i) => element('li', { className: score >= ship.marks[i] ? 'won' : '' }, element('b', { textContent: number(ship.marks[i]) }), m.name)));
}

// ---------------------------------------------------------------- title

function setScreen(name) {
  screen = name;
  document.body.dataset.screen = name;
  $('title').hidden = name !== 'title';
  $('done').hidden = name !== 'done';
  $('panel').scrollTop = 0;
  arrange();
}
// Behind the title she lies at the quay with a little cargo aboard. Nothing is at stake.
function idle(ship) {
  const v = new Voyage({ ship: ship.id, seed: 5 });
  v.demo = true;
  v.held = null;
  v.x = v.aim = -7;
  for (const [id, x] of [['chest', -3.9], ['bath', 3.6], ['wardrobe', -1.9], ['cheese', 3.6], ['mattress', -3.4]]) {
    const kind = kindOf(id), body = bodyOf(kind);
    if (id === 'wardrobe') { body.a = Math.PI / 2; body.place(); }
    body.y = v.rest(body, x) + 0.02;
    body.x = x;
    body.place();
    v.space.add(body);
    v.cargo.push({ kind, body, hop: 0 });
  }
  return v;
}
function show(v) {
  voyage = v;
  spare = 0;
  world.begin(v);
}
function toTitle() {
  letGo();
  document.body.dataset.phase = 'load';
  show(idle(shownShip));
  drawTitle();
  setScreen('title');
}
function drawTitle() {
  const ship = shownShip, open = ship.from <= save.delivered;
  write('shipName', ship.name);
  write('shipAbout', ship.about);
  const best = save.best[ship.id];
  drawMarks('shipMarks', ship, best?.score ?? 0);
  write('shipBest', best ? `Best ${number(best.score)}, ${metresText(best.height)} high` : open ? 'Not sailed yet' : `Locked until ${number(ship.from)} is delivered`);
  write('go', open ? 'Load her up' : 'Not yours yet');
  $('go').disabled = !open;
  const day = today();
  $('today').hidden = !isDay(day);
  if (isDay(day)) write('today', `Today’s voyage: ${shipOf(daily(day).ship).name}${save.days[day] ? `, best ${number(save.days[day].score)}` : ''}`);
  const next = [...CARGO, ...SHIPS].filter(c => c.from > save.delivered).sort((a, b) => a.from - b.from)[0];
  write('ahead', next ? `Delivered so far: ${number(save.delivered)}. ${SHIPS.includes(next) ? 'A new ship' : 'New cargo'} at ${number(next.from)}.` : `The whole island has moved: ${number(save.delivered)} delivered.`);
  drawSound();
}
function browse(way) {
  shownShip = SHIPS[(SHIPS.indexOf(shownShip) + way + SHIPS.length) % SHIPS.length];
  if (shownShip.from <= save.delivered) { save.ship = shownShip.id; store(); }
  show(idle(shownShip));
  drawTitle();
}
function drawSound() {
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
}
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  drawSound();
  store();
}
function drawBook() {
  const open = CARGO.filter(c => c.from <= save.delivered).length;
  write('bookText', `${open} of ${CARGO.length} kinds unlocked. Every voyage counts towards the next, even a wet one. Today’s voyage uses them all.`);
  $('bookList').replaceChildren(...CARGO.map(c => {
    const has = c.from <= save.delivered;
    return element('li', { className: has ? '' : 'shut' }, icon(c), element('div', {}, element('b', { textContent: has ? c.name : 'Still on the island' }), element('small', { textContent: has ? c.about : `Comes at ${number(c.from)} delivered` })), element('b', { textContent: has ? c.worth : '' }));
  }));
}

// ---------------------------------------------------------------- a voyage

let options = null; // of the voyage being played, so that it can be started again
function begin(o) {
  options = o;
  letGo();
  show(new Voyage(o));
  ended = reached = sure = flashFor = 0;
  settled = null;
  $('flash').classList.remove('on');
  document.body.dataset.phase = 'load';
  setScreen('play');
  drawNext();
  drawHud();
}
const randomSeed = () => Math.floor(Math.random() * 4294967296);
const loadUp = () => begin({ ship: shownShip.id, seed: randomSeed(), delivered: save.delivered });
const sailToday = () => begin(daily(today()));
const again = () => (options.day ? begin(options) : begin({ ...options, seed: randomSeed(), delivered: save.delivered }));

function flash(text, seconds = 1.8) {
  write('flash', text);
  $('flash').classList.add('on');
  flashFor = seconds;
}
function drawNext() {
  const id = voyage.manifest[voyage.next];
  $('nextIcon').replaceChildren(...(id ? [icon(kindOf(id))] : []));
  $('swap').setAttribute('aria-label', id ? `Swap with what is next: ${kindOf(id).name}` : 'Nothing left to swap with');
}
const STATES = [[0.72, 'steady', 'Steady'], [0.48, 'tender', 'Tender'], [-Infinity, 'crank', 'Crank!']];
function drawHud() {
  const v = voyage, score = v.phase === 'over' ? v.result.score : v.score;
  write('score', number(score));
  write('sum', v.phase === 'over' ? '' : `${number(v.worth)} × ${heightBonus(v.height).toFixed(1)} for ${metresText(v.height)}`);
  const next = v.ship.marks.findIndex(m => score < m);
  write('mark', next < 0 ? 'All marks passed' : `${MARKS[next].name} at ${number(v.ship.marks[next])}`);
  $('needle').style.transform = `rotate(${limit((v.hull.a / DEGREE) * 1.5, -44, 44).toFixed(1)}deg)`;
  const [, state, word] = Math.abs(v.hull.a) > 20 * DEGREE ? STATES.at(-1) : STATES.find(([from]) => v.steadiness > from);
  $('gauge').dataset.state = state;
  write('tender', word);
  const left = Math.max(0, Math.ceil(v.tide));
  write('tideText', v.ran ? `Storm in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · ${v.left} left` : `${v.left} left on the quay`);
  $('tideBar').style.transform = `scaleX(${Math.max(0, v.tide / TIDE).toFixed(3)})`;
  $('tide').classList.toggle('low', left <= 20);
  $('drop').disabled = $('turn').disabled = !v.held;
  $('swap').disabled = !v.held || !v.left;
  $('sail').disabled = !v.cargo.length;
  $('sail').classList.toggle('sure', sure > 0);
  write('sailText', sure > 0 ? 'Sure?' : 'Cast off');
  if (v.phase === 'sail') {
    $('ballast').style.transform = `translateX(${(v.ballast * 44).toFixed(0)}px)`;
    const wave = v.coming();
    $('leanLeft').classList.toggle('wanted', wave?.side > 0);
    $('leanRight').classList.toggle('wanted', wave?.side < 0);
    $('leanLeft').classList.toggle('down', v.helm < -0.2);
    $('leanRight').classList.toggle('down', v.helm > 0.2);
  }
}
// The first voyage explains itself as it goes.
function lesson() {
  const v = voyage;
  if (screen !== 'play' || v.phase === 'over') return '';
  const touch = document.body.classList.contains('touch');
  if (v.phase === 'sail') return save.voyages < 3 && v.sailed < STORM.calm ? (touch ? 'Hold the left or right side to shift the ballast. Lean into each wave.' : 'Hold ← or → to shift the ballast. Lean into each wave.') : '';
  if (save.voyages) return '';
  const n = v.cargo.length;
  if (!n) {
    if (Math.abs(v.x) > 5) return touch ? 'Drag to move the crane over the ship.' : 'Move the crane over the ship, with the mouse or ← →.';
    return Math.abs(v.swing) > 0.07 ? 'Let it stop swinging. The outline shows where it will land.' : touch ? 'Now tap, or press Drop.' : 'Now click, or press Space, to drop it.';
  }
  if (n < 3) return touch ? 'Turn things to make them lie flat, or swap with what is next.' : 'Turn things (↑) to make them lie flat, or swap (S) with what is next.';
  if (n < 5) return 'She leans towards the heavy side. Keep the dial in the middle.';
  if (n < 8) return 'Height multiplies the score, but it makes her tender.';
  return 'Cast off when you dare. Only what stays aboard through the storm counts.';
}
function castOff() {
  if (!loading() || !voyage.cargo.length) return;
  if (sure > 0) voyage.castOff();
  else sure = 3;
}
function dropIt() {
  if (loading() && voyage.held && !voyage.drop()) sound.play('no');
}

function handle(e) {
  world.happen(e);
  if (e.type === 'knock') sound.play('knock', e.hard * Math.min(2, Math.sqrt(e.weight)));
  else if (e.type === 'next' || e.type === 'swap') drawNext();
  else if (e.type === 'sail') { document.body.dataset.phase = 'sail'; letGo(); flash(voyage.tide <= 0 ? 'The tide has turned. Cast off!' : 'Cast off!'); }
  else if (e.type === 'warn') {
    flash(`${e.size > 0.95 ? 'The big one' : 'Wave'} from the ${e.side > 0 ? 'left' : 'right'}!`, 1.3);
    if (e.size > 0.7) { world.flash = 1; sound.play('thunder'); }
  } else if (e.type === 'splash' && screen === 'play' && voyage.phase !== 'over' && !voyage.coming()) flash(`${e.kind.name} overboard`, 1.4);
  else if (e.type === 'over') finished();
  if (e.type !== 'knock' && e.type !== 'over') sound.play(e.type);
}
function finished() {
  letGo();
  sure = 0;
  // Another tab may have delivered something since. Take that first, as this adds to it.
  const stored = slot.read();
  if (stored) catchUp(stored);
  settled = settle(save, voyage);
  store();
  const { safe, sunk } = voyage.result;
  flash(safe ? 'Through the storm!' : sunk ? 'She’s gone over!' : 'Nothing left aboard', 2.4);
  sound.play(safe ? 'safe' : 'sunk');
}
function drawDone() {
  const { result, ship, day } = voyage, { old, best, gained, cargo, ships } = settled;
  write('doneWhat', `${day ? `Voyage of ${dayText(day)}. ` : ''}${result.safe ? `${ship.name} is safe in port` : result.sunk ? `${ship.name} went over` : `${ship.name} arrived empty`}`);
  write('doneScore', number(result.score));
  write('doneSum', result.safe ? `${plural(result.aboard, 'piece')} worth ${number(result.worth)}, times ${heightBonus(result.height).toFixed(1)} for ${metresText(result.height)}.${result.lost ? ` ${plural(result.lost, 'piece')} lost overboard.` : ''}` : result.salvage ? `Cargo worth ${number(result.worth)} went down. ${number(gained)} of it washed up, and counts as delivered.` : 'It all went over the side.');
  drawMarks('doneMarks', ship, result.score);
  write('doneBest', best ? (old ? `New best, up from ${number(old)}` : 'Your first score to beat') : old ? `Your best is ${number(old)}` : '');
  $('doneNew').replaceChildren(
    ...ships.map(s => element('p', { className: 'fresh' }, element('b', { textContent: '⚑' }), element('span', {}, element('b', { textContent: `New ship: ${s.name}. ` }), s.about))),
    ...cargo.map(c => element('p', { className: 'fresh' }, icon(c), element('span', {}, element('b', { textContent: `New cargo: ${c.name}. ` }), c.about))),
  );
  write('again', day ? 'Try today’s again' : 'Load another');
  setScreen('done');
}
async function copyResult() {
  const { result, ship, day } = voyage;
  const text = `Deadweight${day ? `, voyage of ${dayText(day)}` : ''}: ${ship.name}\n${result.safe ? `${number(result.score)} ⚓ ${plural(result.aboard, 'piece')}, ${metresText(result.height)} high` : result.sunk ? 'Capsized 🌊' : 'Arrived empty 🌊'}`;
  try { await navigator.clipboard.writeText(text); write('copy', 'Copied'); setTimeout(() => write('copy', 'Copy result'), 1500); } catch { $('copyText').value = text; $('copyBox').showModal(); $('copyText').select(); }
}

// ---------------------------------------------------------------- input

const LEFT = ['arrowleft', 'a'], RIGHT = ['arrowright', 'd'];
const held = new Set(); // keys
const leaning = new Map(); // finger or mouse to -1 or 1
let finger = null; // the one that drags the crane
let steered = false; // whether the keys moved the crane last
function letGo() {
  held.clear();
  leaning.clear();
  finger = null;
  steered = false;
}
function readInput() {
  const way = RIGHT.some(k => held.has(k)) - LEFT.some(k => held.has(k));
  if (voyage.phase === 'sail') {
    voyage.helm = way || limit([...leaning.values()].reduce((a, b) => a + b, 0), -1, 1);
    return;
  }
  if (way) { voyage.aim = voyage.x + way * 1.7; steered = true; }
  // Letting go brakes the crane, and it stops where it can.
  else if (steered) { voyage.aim = voyage.x + (voyage.v * Math.abs(voyage.v)) / (2 * CRANE.pull) + voyage.v * 0.05; steered = false; }
}
// The finger may already be gone, and then there is nothing to hold on to.
const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* It still works while the finger stays on it. */ } };
const point = e => { voyage.aim = limit(world.metres(e.clientX, e.clientY).x, -CRANE.reach, CRANE.reach); };
$('view').onpointerdown = e => {
  if (sailing()) {
    grab($('view'), e.pointerId);
    leaning.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1);
  } else if (loading()) {
    if (e.pointerType === 'mouse') { point(e); if (e.button === 0) dropIt(); else if (e.button === 2) voyage.turn(); return; }
    if (finger) return;
    grab($('view'), e.pointerId);
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, since: performance.now(), moved: false };
  }
};
$('view').onpointermove = e => {
  if (!loading()) return;
  if (e.pointerType === 'mouse') { point(e); return; }
  if (finger?.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 9) finger.moved = true;
  if (finger.moved) voyage.aim = limit(voyage.aim + (e.clientX - finger.last) * world.perPixel * 1.3, -CRANE.reach, CRANE.reach);
  finger.last = e.clientX;
};
const lifted = e => {
  leaning.delete(e.pointerId);
  if (finger?.id !== e.pointerId) return;
  const tap = e.type === 'pointerup' && !finger.moved && performance.now() - finger.since < 350;
  finger = null;
  if (tap) dropIt();
};
$('view').onpointerup = $('view').onpointercancel = lifted;
for (const [id, way] of [['leanLeft', -1], ['leanRight', 1]]) {
  $(id).onpointerdown = e => { if (sailing()) { grab($(id), e.pointerId); leaning.set(e.pointerId, way); } };
  $(id).onpointerup = $(id).onpointercancel = lifted;
}
$('stage').oncontextmenu = e => { if (screen === 'play') e.preventDefault(); };
// These answer at the press, not at its end.
const press = (id, what) => { $(id).onpointerdown = e => { if (!e.button && !$(id).disabled) what(); }; };
press('drop', dropIt);
press('turn', () => { if (loading()) voyage.turn(); });
press('swap', () => { if (loading() && !voyage.swap()) sound.play('no'); });
press('sail', castOff);
const isTouch = on => document.body.classList.toggle('touch', on);
addEventListener('pointerdown', e => { if (e.pointerType !== 'pen') isTouch(e.pointerType === 'touch'); }, true);
isTouch(matchMedia('(pointer: coarse)').matches);

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === 'm' && !e.repeat) { setSound(!save.sound); return; }
  if (dialogOpen()) return;
  if (screen === 'play') {
    if ([...LEFT, ...RIGHT].includes(key)) { held.add(key); isTouch(false); }
    else if (e.repeat && key !== 'tab') { e.preventDefault(); return; }
    else if (key === ' ' || key === 'arrowdown') dropIt();
    else if (key === 'arrowup' || key === 'w' || key === 'r') { if (loading()) voyage.turn(); }
    else if (key === 's') { if (loading()) voyage.swap(); }
    else if (key === 'c') castOff();
    else if (key === 'escape' || key === 'p') pause();
    else return;
    e.preventDefault();
  } else if (!e.repeat && key === 'enter' && !e.target.closest?.('button, a')) { e.preventDefault(); if (screen === 'done') again(); else if (!$('go').disabled) loadUp(); }
  else if (screen === 'title' && !e.repeat && LEFT.includes(key)) browse(-1);
  else if (screen === 'title' && !e.repeat && RIGHT.includes(key)) browse(1);
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
function pause() {
  if (screen !== 'play' || voyage.phase === 'over' || dialogOpen()) return;
  letGo();
  $('menuBox').showModal();
}
addEventListener('blur', () => { letGo(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (screen === 'title') drawTitle(); });

$('go').onclick = loadUp;
$('today').onclick = sailToday;
$('again').onclick = again;
$('home').onclick = toTitle;
$('prev').onclick = () => browse(-1);
$('following').onclick = () => browse(1);
$('pause').onclick = pause;
$('resume').onclick = () => $('menuBox').close();
$('restart').onclick = () => { $('menuBox').close(); again(); };
$('quit').onclick = () => { $('menuBox').close(); toTitle(); };
$('bookOpen').onclick = () => { drawBook(); $('bookBox').showModal(); };
$('copy').onclick = copyResult;
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);

// ---------------------------------------------------------------- main loop

function arrange() {
  const stage = $('stage').getBoundingClientRect(), box = $('panel').getBoundingClientRect();
  if (screen === 'play') world.inset = stage.height <= 480 ? { left: 0, right: 0, top: 8, bottom: save.voyages ? 8 : 64 } : { left: 0, right: 0, top: stage.width < 640 ? 130 : 20, bottom: 104 };
  else if (box.width > stage.width * 0.9) world.inset = { left: 0, right: 0, top: 0, bottom: box.height };
  else world.inset = { left: box.right, right: 0, top: 0, bottom: 0 };
  world.resize();
}
new ResizeObserver(arrange).observe($('stage'));
new ResizeObserver(arrange).observe($('panel'));

function advance() {
  for (const b of voyage.held ? [...voyage.space.bodies, voyage.held.body] : voyage.space.bodies) b.was = { x: b.x, y: b.y, a: b.a };
  if (voyage.demo) { voyage.steps++; voyage.sea(); voyage.space.step(); return; }
  if (screen === 'play' && voyage.phase !== 'over') readInput();
  voyage.step();
  for (const e of voyage.events.splice(0)) handle(e);
}
function tick(dt) {
  const still = dialogOpen() && screen === 'play';
  if (still) dt = 0;
  spare += dt;
  while (spare >= TICK) { spare -= TICK; advance(); }
  if (flashFor > 0 && (flashFor -= dt) <= 0) $('flash').classList.remove('on');
  if (sure > 0) sure -= dt;
  if (screen === 'play') {
    // Scores need the whole pile measured, so not in every frame.
    if ((slowDraw -= dt) <= 0) {
      slowDraw = 0.08;
      const now = voyage.phase === 'load' ? marksFor(voyage.ship, voyage.score) : 0;
      if (now > reached) { reached = now; flash(`${MARKS[now - 1].name} mark, if you bring it home`); sound.play('mark'); }
    }
    drawHud();
    write('tip', lesson());
    if (voyage.phase === 'over' && (ended += dt) > 2.6) drawDone();
  }
  world.draw(dt, voyage, spare / TICK, screen);
  $('gale').style.opacity = world.gale.toFixed(3);
  sound.wind(screen === 'title' || still ? 0 : 0.06 + world.gale * 0.6);
}

toTitle();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => screen === 'play' && !dialogOpen(),
  left: ['sides', 'Move, or shift the ballast'],
  right: null,
  a: ['Space', 'Drop'],
  x: ['KeyW', 'Turn it'],
  y: ['KeyS', 'Swap it'],
  b: ['KeyC', 'Cast off'],
  start: ['KeyP', 'Menu'],
});
