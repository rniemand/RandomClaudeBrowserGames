// Switchback: input, menus, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'switchback-save';
const KEEP_GHOSTS = 12; // weekly roads whose ghosts are kept. The roads that are always there keep theirs
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const write = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
const clock = secs => { const n = Math.floor(secs * 100 + 1e-6); return `${Math.floor(n / 6000)}:${String(Math.floor(n / 100) % 60).padStart(2, '0')}.${String(n % 100).padStart(2, '0')}`; };
const gap = secs => `${secs < 0 ? '−' : '+'}${Math.abs(secs).toFixed(2)}`;
const dayText = (day, options) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const element = (tag, props = {}, ...inside) => { const el = Object.assign(document.createElement(tag), props); el.append(...inside); return el; };
// The player's own date, so that a new road opens at their midnight.
function thisWeek() {
  const d = new Date();
  return weekOf([d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'));
}

const PAINTS = [
  { id: 'jam', name: 'Jam', body: 0xd9482f, trim: 0xfff0cf, need: 0 },
  { id: 'butter', name: 'Butter', body: 0xf5bd3d, trim: 0x8a3b22, need: 2 },
  { id: 'teapot', name: 'Teapot', body: 0x2f7f8f, trim: 0xffe3a0, need: 5 },
  { id: 'gooseberry', name: 'Gooseberry', body: 0x7d9a3a, trim: 0xf7f0e0, need: 8 },
  { id: 'plum', name: 'Plum', body: 0x6d3f73, trim: 0xf0b7a0, need: 12 },
  { id: 'midnight', name: 'Midnight', body: 0x27345c, trim: 0xffc94d, need: 17 },
  { id: 'icing', name: 'Icing', body: 0xfbf3ee, trim: 0xf08aa8, need: 23 },
];
const RIVALS = { mine: 'my best', baker: 'the baker', none: 'nobody' };

// ---------------------------------------------------------------- saving

// `roads` maps a road's id to { mark, time, splits, medal, runs, ghost }. `mark` says which layout the time belongs to.
const save = { version: 1, sound: true, swap: false, paint: 'jam', rival: 'mine', roads: {} };
function readSave() {
  let text = null;
  try {
    text = localStorage.getItem(SAVE_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    // Blocked storage leaves no text. Anything else is damaged, so a copy is kept.
    if (text) try { localStorage.setItem(`${SAVE_KEY}-damaged`, text); } catch { /* Nothing more to try. */ }
    return null;
  }
}
// Checks one stored result. The ghost inside is checked when its road is made.
function goodResult(r) {
  if (!r || typeof r !== 'object' || typeof r.mark !== 'string') return null;
  const { mark, time, splits, medal, runs, ghost } = r;
  if (!(Number.isFinite(time) && time > 5 && time < 1e5) || !(Number.isInteger(medal) && medal >= 0 && medal <= MEDALS.length)) return null;
  if (!Array.isArray(splits) || splits.length !== 4 || splits.some((s, i) => !Number.isFinite(s) || s <= (i ? splits[i - 1] : 0)) || splits[3] !== time) return null;
  return { mark, time, splits: [...splits], medal, runs: Number.isInteger(runs) && runs > 0 ? runs : 1, ghost: typeof ghost === 'string' ? ghost : null };
}
// Takes results from stored data. For the same layout the faster time wins; otherwise what is already here does.
function takeRoads(data) {
  for (const [id, stored] of Object.entries(data?.roads ?? {})) {
    const theirs = isRoad(id) && goodResult(stored);
    if (!theirs) continue;
    const ours = own(save.roads, id) ? save.roads[id] : null;
    const medal = Math.min(theirs.medal, ours?.medal ?? MEDALS.length), runs = Math.max(theirs.runs, ours?.runs ?? 0);
    if (!ours || (ours.mark === theirs.mark && theirs.time < ours.time)) save.roads[id] = theirs;
    Object.assign(save.roads[id], { medal, runs });
  }
}
function loadSave() {
  const data = readSave();
  if (!data || typeof data !== 'object') return;
  save.sound = data.sound !== false;
  save.swap = data.swap === true;
  if (own(RIVALS, data.rival)) save.rival = data.rival;
  takeRoads(data);
  if (PAINTS.some(p => p.id === data.paint && p.need <= points())) save.paint = data.paint;
}
function store() {
  takeRoads(readSave()); // another tab may have done better since
  const weekly = Object.keys(save.roads).filter(id => isWeek(id) && save.roads[id].ghost).sort();
  for (const id of weekly.slice(0, Math.max(0, weekly.length - KEEP_GHOSTS))) if (id !== road?.id) save.roads[id].ghost = null;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {
    // Too full for ghosts, perhaps, but the times still matter. Blocked storage fails again, and the game still plays.
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save, (k, v) => (k === 'ghost' ? null : v))); } catch { /* Nothing more to try. */ }
  }
}
const points = () => Object.values(save.roads).reduce((sum, r) => sum + MEDALS.length - r.medal, 0);
// The best result on this very layout, if there is one.
const bestOn = r => { const b = own(save.roads, r.id) ? save.roads[r.id] : null; return b && b.mark === r.mark ? b : null; };

// ---------------------------------------------------------------- state

let road = null;
let run = null;
let screen = 'title'; // title, count, run, done
let wait = 0; // seconds until the start, or until the result is shown
let spare = 0; // time not yet simulated
let before = null; // where the cart was a step ago
let rival = null; // { trail, name }
let demo = 0;
let helper = null; // drives on after the finish
let result = null;
let flashFor = 0;
let warned = 0;
let week = thisWeek();
const roads = new Map();

loadSave();
const world = new World($('view'));
const sound = new Sound();
sound.on = save.sound;
const paused = () => !!document.querySelector('dialog[open]');

function setScreen(name) {
  screen = document.body.dataset.screen = name;
  $('title').hidden = name !== 'title';
  $('done').hidden = name !== 'done';
  $('panel').scrollTop = 0;
  if (name === 'title' || name === 'done') letGo();
  arrange();
}
function choose(id) {
  if (!roads.has(id)) roads.set(id, makeRoad(id));
  if (road?.id !== id) {
    road = roads.get(id);
    world.show(road);
    drawMap();
  }
  toTitle();
}
function toTitle() {
  run = null;
  demo = 0;
  world.wipe();
  setScreen('title');
  drawTitle();
}
function setOff() {
  sound.start();
  run = new Run(road);
  spare = 0;
  before = null;
  result = helper = null;
  warned = 0;
  const best = bestOn(road);
  const mine = best?.ghost ? unpackTrail(best.ghost, road, best.time) : null;
  rival = save.rival === 'none' ? null : save.rival === 'mine' && mine ? { trail: mine, name: 'your best' } : { trail: road.baker.trail, name: 'the baker' };
  world.wipe();
  document.activeElement?.blur();
  wait = 1.5;
  $('flash').className = '';
  write('tip', '');
  write('count', 'Ready');
  setScreen('count');
  sound.play('ready');
}
function finished() {
  const old = bestOn(road);
  const past = own(save.roads, road.id) ? save.roads[road.id] : null;
  const medal = medalFor(road, run.time);
  const better = !old || run.time < old.time;
  result = { time: run.time, splits: [...run.times], medal, old: old && { ...old }, better, had: points() };
  const best = better ? { mark: road.mark, time: run.time, splits: [...run.times], ghost: packTrail(run.trail) } : old;
  save.roads[road.id] = { ...best, medal: Math.min(medal, past?.medal ?? MEDALS.length), runs: (past?.runs ?? 0) + 1 };
  store();
  result.paint = PAINTS.filter(p => p.need > result.had && p.need <= points());
  helper = new Driver(BAKERS[1]);
  wait = 1.7;
  sound.play('finish');
  if (medal < MEDALS.length) sound.play('medal');
}

// ---------------------------------------------------------------- words and menus

const KIND_TEXT = { ladder: 'Mostly hairpins. Slide or lose.', ribbon: 'Long, fast bends with a few hairpins.', tangle: 'Quick left-and-right bends.', medley: 'A bit of everything.' };
const aboutRoad = r => OLD_ROADS.find(o => o.id === r.id)?.about ?? KIND_TEXT[r.kind];
function whenText(id) {
  if (!isWeek(id)) return 'Always open';
  if (id !== week) return `Week of ${dayText(id, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const now = new Date();
  const left = 7 - ((now.getDay() + 6) % 7);
  return `This week’s road · ${left === 1 ? 'last day' : `${left} days left`}`;
}
function drawTitle() {
  const best = bestOn(road);
  write('cardWhen', whenText(road.id));
  write('cardName', road.name);
  write('cardAbout', aboutRoad(road));
  $('cardMedals').replaceChildren(...MEDALS.map((m, i) => element('li', { className: `${m.id}${best && best.medal <= i ? ' won' : ''}` }, element('b', { textContent: clock(road.medals[i]).slice(0, -1) }), `${m.name}`)));
  write('cardBest', best ? `Your best: ${clock(best.time)}` : '');
  $('cardBest').hidden = !best;
  write('go', best ? 'Race again' : 'Set off');
  const learnt = own(save.roads, 'proving');
  const offer = road.id === 'proving' ? week : learnt ? (road.id === week ? null : week) : 'proving';
  $('other').hidden = !offer;
  $('other').dataset.road = offer ?? '';
  write('other', offer === 'proving' ? 'First time? Learn on Proving Road' : 'This week’s road');
}
function drawDone() {
  const { time, splits, medal, old, better, paint } = result;
  const m = MEDALS[medal];
  write('doneRoad', road.name);
  write('doneTime', clock(time));
  $('doneMedal').replaceChildren(
    element('span', { className: `badge ${m?.id ?? ''}`, textContent: m ? `${m.name}: ${m.heat.toLowerCase()} bread` : 'Stone-cold bread' }),
    ...(old ? [' ', element('span', { className: time < old.time ? 'up' : 'down', textContent: `${gap(time - old.time)} s ${better ? 'New best' : 'on your best'}` })] : []),
  );
  const next = Math.min(medal, MEDALS.length) - 1;
  const lines = [next >= 0 ? `${MEDALS[next].name} needs ${clock(road.medals[next])}, which is ${(time - road.medals[next]).toFixed(2)} s quicker.` : time < road.baker.time ? 'You beat the baker down the mountain.' : `The baker does it in ${clock(road.baker.time)}.`];
  if (paint.length) lines.push(`New paint: ${paint.map(p => p.name).join(' and ')}.`);
  write('doneNext', lines.join(' '));
  $('doneSplits').replaceChildren(...splits.map((s, i) => {
    const li = element('li', {}, clock(s));
    if (old) { const d = s - old.splits[i]; li.append(element('br'), element('span', { className: d <= 0 ? 'up' : 'down', textContent: gap(d) })); }
    return li;
  }));
}
function drawButtons() {
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
  for (const b of document.querySelectorAll('[data-rival]')) b.textContent = `Race: ${RIVALS[save.rival]}`;
  for (const b of document.querySelectorAll('[data-swap]')) b.textContent = `Brake button on the ${save.swap ? 'left' : 'right'}`;
  document.body.classList.toggle('swap', save.swap);
  const p = PAINTS.find(q => q.id === save.paint);
  world.cart.userData.repaint(p.body, p.trim);
}
function setSound(on) {
  save.sound = on;
  sound.start();
  sound.setOn(on);
  drawButtons();
  store();
}
function drawRoads() {
  const item = id => {
    const old = OLD_ROADS.find(r => r.id === id);
    const best = own(save.roads, id) ? save.roads[id] : null;
    const b = element('button', { className: 'plain road', onclick: () => { $('roadsBox').close(); choose(id); } },
      element('b', { textContent: nameOf(id) }),
      element('span', { className: `badge ${best ? MEDALS[best.medal]?.id ?? '' : 'none'}`, textContent: best ? clock(best.time) : 'Not driven' }),
      element('small', { textContent: old?.about ?? whenText(id) }));
    b.setAttribute('aria-current', String(id === road.id));
    return b;
  };
  const weeks = [];
  for (let id = week; id >= FIRST_WEEK && weeks.length < 52; id = addWeeks(id, -1)) weeks.push(id);
  $('roadList').replaceChildren(item(weeks[0]), element('h3', { textContent: 'Always open' }), ...OLD_ROADS.map(r => item(r.id)),
    ...(weeks.length > 1 ? [element('h3', { textContent: 'Earlier weeks' }), ...weeks.slice(1).map(item)] : []));
}
function drawPaints() {
  write('paintPoints', `A gold medal is worth 3 points, silver 2 and bronze 1. You have ${points()}.`);
  $('paintList').replaceChildren(...PAINTS.map(p => {
    const open = p.need <= points();
    const b = element('button', { className: 'plain swatch', disabled: !open, onclick: () => { save.paint = p.id; store(); drawButtons(); drawPaints(); } },
      element('i'), p.name, element('small', { textContent: open ? (save.paint === p.id ? 'On the cart' : 'Yours') : `${p.need} points` }));
    const css = c => `#${c.toString(16).padStart(6, '0')}`;
    b.firstChild.style.background = `linear-gradient(${css(p.body)} 70%, ${css(p.trim)} 70%)`;
    b.setAttribute('aria-pressed', String(save.paint === p.id));
    return b;
  }));
}
async function copyResult() {
  const m = MEDALS[result.medal];
  const text = `Switchback: ${road.name}${isWeek(road.id) ? ` (week of ${dayText(road.id, { day: 'numeric', month: 'short' })})` : ''}\n${clock(result.time)} ${m ? `${['🥇', '🥈', '🥉'][result.medal]} ${m.heat} bread` : '🍞 Stone-cold bread'}`;
  try { await navigator.clipboard.writeText(text); write('copy', 'Copied'); setTimeout(() => write('copy', 'Copy result'), 1500); } catch { $('copyText').value = text; $('copyBox').showModal(); $('copyText').select(); }
}

// ---------------------------------------------------------------- the display while driving

const MAP = { w: 84, h: 190 };
let mapAt = null;
function drawMap() {
  const [l, r, t, b] = [Math.min(...road.x), Math.max(...road.x), Math.min(...road.z), Math.max(...road.z)];
  const k = Math.min((MAP.w - 10) / (r - l), (MAP.h - 10) / (b - t));
  // Downhill is up the screen, so that a left bend on the map is a left bend on the road.
  mapAt = (x, z) => [MAP.w - 5 - (r - x) * k, 5 + (z - t) * k];
  $('map').setAttribute('viewBox', `0 0 ${MAP.w} ${MAP.h}`);
  $('map').setAttribute('preserveAspectRatio', 'xMaxYMin meet');
  const d = road.x.flatMap((x, i) => (i % 3 ? [] : [mapAt(x, road.z[i]).map(n => n.toFixed(1)).join(' ')]));
  for (const id of ['mapRoad', 'mapDone']) { $(id).setAttribute('d', `M${d.join('L')}`); $(id).setAttribute('pathLength', '100'); }
}
const mark = (id, at) => { const el = $(id); el.style.display = at ? '' : 'none'; if (at) { const [x, y] = mapAt(at.x, at.z); el.setAttribute('cx', x.toFixed(1)); el.setAttribute('cy', y.toFixed(1)); } };
function drawHud(ghost) {
  write('time', clock(run.time));
  const aim = road.medals.findIndex(t => run.time <= t);
  write('target', aim < 0 ? 'The bread is cold' : `${MEDALS[aim].name} ${clock(road.medals[aim])}`);
  write('speed', String(Math.round(run.speed * 3.6)));
  $('spring').dataset.level = run.level;
  $('spring').firstChild.style.transform = `scaleX(${run.spring.toFixed(3)})`;
  mark('mapCart', run);
  mark('mapGhost', ghost);
  $('mapDone').style.strokeDasharray = `${((run.s / ((road.n - 1) * GAP)) * 100).toFixed(1)} 200`;
}
function flash(text, kind = '') {
  write('flash', text);
  $('flash').className = `on ${kind}`;
  flashFor = 1.8;
}
// Lessons on the first road, each shown over a stretch of it. They change with what the player is doing.
function lesson() {
  if (road.id !== 'proving' || run.done) return '';
  const touch = document.body.classList.contains('touch');
  const brake = touch ? 'the brake' : 'Space';
  const [bend1, , tight, tight2] = road.marks.filter(m => Math.abs(m.turn) > 300);
  const s = run.s;
  if (s < bend1.from + 20) return touch ? 'The slope pulls the cart. Drag left and right to steer.' : 'The slope pulls the cart. Steer with ← and →.';
  if (s < tight.from - 60) return 'Gentle bends need only steering. Keep off the grass.';
  for (const [n, m] of [tight, tight2].entries()) {
    if (s >= m.from - 60 && s < m.from) return n ? 'Again: brake and steer together.' : `Tight bend ahead! Hold ${brake} and steer into it.`;
    if (s >= m.from && s < m.to + 25) {
      if (run.level) return `The spring is wound. Let go of ${brake} when you point down the road!`;
      if (run.brake) return 'The tail swings round, and the spring winds up.';
      if (s < (m.from + m.to) / 2) return `Hold ${brake} and steer!`;
    }
  }
  if (s > tight2.to + 25 && s < tight2.to + 90) return run.kicks ? 'That is all there is to it. Now, the bread!' : 'Slide for a moment longer next time, to wind the spring.';
  return '';
}

function handle(e) {
  world.happen(e, run);
  if (e.type === 'split' && e.n < 4) {
    const old = bestOn(road)?.splits[e.n - 1] ?? null;
    const now = run.times[e.n - 1];
    const d = old === null ? null : now - old;
    flash(d === null ? clock(now) : gap(d), d === null ? '' : d <= 0 ? 'good' : 'bad');
    sound.play('split', d !== null && d <= 0 ? 1 : 0);
  } else if (e.type === 'finish') finished();
  else if (e.type !== 'split') sound.play(e.type, e.level ?? e.force);
}

// ---------------------------------------------------------------- input

const LEFT = ['arrowleft', 'a'], RIGHT = ['arrowright', 'd'], BRAKE = [' ', 'shift', 'arrowdown', 's'];
const held = new Set();
let thumb = null; // the finger that steers: { id, x, y, now }
const brakes = new Set(); // other fingers
const driving = () => (screen === 'run' || screen === 'count') && !paused();
function letGo() {
  held.clear();
  brakes.clear();
  thumb = null;
  $('brake').classList.remove('down');
  $('stick').classList.remove('on');
}
const reach = () => limit(innerWidth * 0.14, 42, 70); // how far a thumb moves for full steering
function readInput() {
  run.steer = RIGHT.some(k => held.has(k)) - LEFT.some(k => held.has(k));
  if (thumb) run.steer = limit((thumb.now - thumb.x) / reach(), -1, 1);
  run.brake = brakes.size > 0 || BRAKE.some(k => held.has(k));
}
// The finger may already be gone, and then there is nothing to hold on to.
const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* It still works while the finger stays on the button. */ } };
$('view').onpointerdown = e => {
  if (!driving() || (e.pointerType === 'mouse' && e.button)) return;
  grab($('view'), e.pointerId);
  if (thumb) { brakes.add(e.pointerId); $('brake').classList.add('down'); return; }
  thumb = { id: e.pointerId, x: e.clientX, now: e.clientX };
  Object.assign($('stick').style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
  $('stick').firstChild.style.transform = '';
  $('stick').classList.add('on');
};
$('view').onpointermove = e => {
  if (thumb?.id !== e.pointerId) return;
  thumb.now = e.clientX;
  // Past full lock the middle follows, so that turning back answers at once.
  const far = thumb.now - thumb.x, most = reach();
  if (Math.abs(far) > most) { thumb.x = thumb.now - Math.sign(far) * most; $('stick').style.left = `${thumb.x}px`; }
  $('stick').firstChild.style.transform = `translateX(${(limit(far / most, -1, 1) * 52).toFixed(0)}px)`;
};
function lifted(e) {
  if (thumb?.id === e.pointerId) { thumb = null; $('stick').classList.remove('on'); }
  brakes.delete(e.pointerId);
  $('brake').classList.toggle('down', brakes.size > 0);
}
$('view').onpointerup = $('view').onpointercancel = lifted;
$('brake').onpointerdown = e => { if (!driving()) return; grab($('brake'), e.pointerId); brakes.add(e.pointerId); $('brake').classList.add('down'); };
$('brake').onpointerup = $('brake').onpointercancel = lifted;
$('brake').oncontextmenu = $('view').oncontextmenu = e => e.preventDefault();
addEventListener('pointerdown', e => { if (e.pointerType !== 'pen') document.body.classList.toggle('touch', e.pointerType === 'touch'); }, true);
document.body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === 'm' && !e.repeat) { setSound(!save.sound); return; }
  if (paused()) return;
  if (driving()) {
    if ([...LEFT, ...RIGHT, ...BRAKE].includes(key)) { held.add(key); document.body.classList.remove('touch'); e.preventDefault(); }
    else if ((key === 'escape' || key === 'p') && !e.repeat) { e.preventDefault(); pause(); }
    else if (key === 'r' && !e.repeat) setOff();
  } else if (!e.repeat && !e.target.closest?.('button, a') && (key === 'enter' || (key === 'r' && screen === 'done'))) { e.preventDefault(); setOff(); }
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
function pause() {
  if (!driving()) return;
  letGo();
  sound.roll(null);
  $('menuBox').showModal();
}
// Any way of closing the menu gives a moment to get ready again.
$('menuBox').onclose = () => { if (screen === 'run' && !run.done) { warned = 1; write('count', 'Ready'); } };
addEventListener('blur', () => { if (screen === 'run' && !run.done) pause(); else letGo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !run?.done) pause(); if (!document.hidden) newWeek(); });

$('go').onclick = $('again').onclick = setOff;
$('other').onclick = () => choose($('other').dataset.road);
$('home').onclick = toTitle;
$('pause').onclick = pause;
$('resume').onclick = () => $('menuBox').close();
$('restart').onclick = () => { screen = 'count'; $('menuBox').close(); setOff(); };
$('quit').onclick = () => { screen = 'title'; $('menuBox').close(); toTitle(); };
$('roadsOpen').onclick = () => { drawRoads(); $('roadsBox').showModal(); };
$('paintOpen').onclick = () => { drawPaints(); $('paintBox').showModal(); };
$('copy').onclick = copyResult;
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);
for (const b of document.querySelectorAll('[data-swap]')) b.onclick = () => { save.swap = !save.swap; store(); drawButtons(); };
for (const b of document.querySelectorAll('[data-rival]')) b.onclick = () => { const all = Object.keys(RIVALS); save.rival = all[(all.indexOf(save.rival) + 1) % all.length]; store(); drawButtons(); };

// ---------------------------------------------------------------- main loop

function newWeek() {
  if (thisWeek() === week) return;
  const last = week;
  week = thisWeek();
  if (screen === 'title') { if (road.id === last) choose(week); else drawTitle(); }
}
setInterval(newWeek, 30000);
function arrange() {
  const box = $('panel').getBoundingClientRect(), stage = $('stage').getBoundingClientRect();
  const shown = screen === 'title' || screen === 'done';
  const low = shown && box.width > stage.width * 0.9;
  world.inset = { left: shown && !low ? box.right : 0, bottom: low ? box.height : 0 };
  world.resize();
}
new ResizeObserver(arrange).observe($('stage'));
new ResizeObserver(arrange).observe($('panel'));

// The cart as drawn. Between two steps it is drawn part of the way along, so that it moves evenly at any frame rate.
function seen() {
  const k = before ? spare / STEP : 1, p = before ?? run;
  const warm = limit(1 - run.time / road.medals[2], 0.1, 1);
  return { x: blend(p.x, run.x, k), y: blend(p.y, run.y, k), z: blend(p.z, run.z, k), a: blend(p.a, run.a, k), s: run.s, speed: run.speed, vx: run.vx, vz: run.vz, slip: run.slip, turn: run.turn, wheel: run.wheel, level: run.level, brake: run.brake, air: run.air > 0.05, verge: run.verge, leafy: run.leafy, ground: run.ground, warm };
}
// Behind the title, the baker drives the road.
function shown(time) {
  const { trail } = road.baker;
  const at = ghostAt(trail, time), next = ghostAt(trail, time + 0.05);
  const vx = (next.x - at.x) / 0.05, vz = (next.z - at.z) / 0.05, speed = Math.hypot(vx, vz);
  const slip = speed > 1 ? -(vx * Math.cos(at.a) + vz * Math.sin(at.a)) / speed : 0;
  let near = 0, best = Infinity;
  for (let i = 0; i < road.n; i++) { const d = (road.x[i] - at.x) ** 2 + (road.z[i] - at.z) ** 2; if (d < best) { best = d; near = i; } }
  return { ...at, s: near * GAP, speed, vx, vz, slip, turn: (next.a - at.a) / 0.05, wheel: limit((next.a - at.a) * 8, -1, 1), level: Math.abs(slip) > 0.3 ? 1 : 0, brake: Math.abs(slip) > 0.25, air: at.y > road.y[near] + 0.6, verge: false, leafy: false, ground: road.y[near] };
}

let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  tick(dt);
}
function tick(dt) {
  if (!run) {
    demo += dt;
    if (demo > road.baker.time - 1) { demo = 0; world.wipe(); }
    world.draw(dt, shown(demo), null, 'tour');
    sound.roll(null);
    return;
  }
  const still = paused();
  if (still) dt = 0;
  if (screen === 'count' && !still) {
    const old = wait;
    wait -= dt;
    if (old > 0.75 && wait <= 0.75) { sound.play('ready'); write('count', 'Steady'); }
    if (wait <= 0) { setScreen('run'); write('count', 'Go!'); flashFor = 0; warned = -0.7; sound.play('go'); }
  } else if (warned > 0 && !still) {
    warned -= dt;
    if (warned <= 0) { warned = 0; write('count', ''); }
    dt = 0;
  } else if (!still) {
    if (warned < 0 && (warned += dt) >= 0) { warned = 0; write('count', ''); }
    spare += dt;
    while (spare >= STEP) {
      spare -= STEP;
      if (!run.done) readInput();
      else { helper.drive(run); run.brake = run.s > road.finish + 25; if (run.speed < 1.5 && run.brake) run.steer = 0; }
      before = { x: run.x, y: run.y, z: run.z, a: run.a };
      run.step();
      for (const e of run.events.splice(0)) handle(e);
    }
    if (screen === 'run' && run.done && (wait -= dt) <= 0) { drawDone(); setScreen('done'); }
  }
  if (flashFor > 0 && (flashFor -= dt) <= 0) $('flash').classList.remove('on');
  const ghost = rival && !run.done && screen !== 'done' ? ghostAt(rival.trail, Math.max(0, run.steps ? run.time + spare : 0)) : null;
  if (screen !== 'done') { drawHud(ghost); write('tip', screen === 'run' || road.id === 'proving' ? lesson() : ''); }
  // The two start in the same place, so the ghost is hidden until they part.
  const apart = ghost && !ghost.done && Math.hypot(ghost.x - run.x, ghost.z - run.z) > 0.5;
  world.draw(dt, seen(), apart ? ghost : null, screen === 'done' ? 'end' : 'chase');
  sound.roll(still || screen === 'count' ? null : run);
}

drawButtons();
// Someone new starts on the learning road.
choose(Object.keys(save.roads).length ? week : 'proving');
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  play: () => driving() && !paused(),
  left: ['sides', 'Steer'],
  right: null,
  a: ['KeyS', 'Brake'],
  lt: 'KeyS',
  y: ['KeyR', 'Start again'],
  b: null,
  start: ['KeyP', 'Menu'],
});
