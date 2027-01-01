// Branch Line: input, menus, saving and the main loop. Uses shared/save.js, sound.js and page.js.

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']; // one for each lever, from left to right

const slot = new SaveSlot('branch-line-save');
const save = loadSave(slot.read());
const store = () => slot.write(save, stored => takeResults(save, stored));

const world = new World($('view'), $('marks'));
const sound = new Sound();
sound.on = save.sound;
sound.listen();

let screen = 'title'; // or 'play' or 'done'
let shown = VALLEYS[opened(save) - 1]; // the valley on the title screen
let shift = null;
let spare = 0; // time not yet simulated
let ended = 0; // seconds since the shift ended
let settled = null;
let flashFor = 0;
let fast = false;
let warned = 0;

const playing = () => screen === 'play' && shift.phase === 'play' && !dialogOpen();
const engineOf = id => ENGINES.find(e => e.id === id);
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------------------------------------------------------------- screens

function setScreen(name) {
  screen = name;
  document.body.dataset.screen = name;
  $('title').hidden = name !== 'title';
  $('done').hidden = name !== 'done';
  $('panel').scrollTop = 0;
  arrange();
}
function show(s) {
  shift = s;
  spare = 0;
  world.begin(s, engineOf(save.engine));
}
// Behind the title one train at a time finds its own way.
function idle(valley) {
  const s = new Shift(valley, { overtime: true, seed: hash(`${valley.id} title`) });
  const { table } = s;
  s.demo = true;
  s.coming = null;
  s.guide = () => {
    if (!s.trains.length && !s.yard.length) {
      s.coming = { ...table.next(), due: s.time };
      s.announce();
      s.coming = null;
    }
    for (const t of s.trains) {
      const { edge, dir } = t.trail[t.trail.length - 1], steps = t.arrived ? [] : s.line.route(edge, dir, t.to)?.steps ?? [];
      steps.slice(1).forEach((step, i) => {
        const ways = s.line.ways(steps[i].edge, steps[i].dir), { node } = s.line.end(steps[i].edge, steps[i].dir);
        if (ways.length > 1 && node.control && !s.blocked(node)) node.set = ways.findIndex(w => w.edge === step.edge);
      });
    }
  };
  return s;
}
function toTitle() {
  leave();
  show(idle(shown));
  drawTitle();
  setScreen('title');
}
function drawTitle() {
  const open = opened(save);
  $('valleys').replaceChildren(...VALLEYS.map((v, i) => {
    const stars = save.valleys[v.id]?.stars ?? 0, shut = i >= open;
    const b = element('button', { className: `valley${v === shown ? ' chosen' : ''}`, disabled: shut, onclick: () => choose(v) }, element('b', { textContent: i + 1 }), element('span', { textContent: shut ? '· · ·' : starText(stars), ariaHidden: 'true' }));
    b.setAttribute('aria-label', shut ? `Valley ${i + 1}, not open yet` : `Valley ${i + 1}, ${v.name}, ${stars} of 3 stars`);
    b.setAttribute('aria-pressed', v === shown);
    return b;
  }));
  const r = save.valleys[shown.id];
  write('valleyName', shown.name);
  write('valleyAbout', shown.about);
  write('valleyBest', r ? `Best day: ${r.onTime} of ${shown.trains} on time` : `${shown.trains} trains today`);
  write('late', r ? (r.overtime ? `Overtime (best: ${plural(r.overtime, 'train')})` : 'Overtime') : 'Overtime opens after one good day');
  $('late').disabled = !r;
  const n = starCount(save), next = ENGINES.find(e => e.need > n);
  write('ahead', next ? `${plural(n, 'star')} so far. A new engine at ${next.need}.` : 'Every star, every engine. The company is speechless.');
  drawSettings();
}
function choose(v) {
  if (v !== shown) { shown = v; show(idle(v)); }
  drawTitle();
  arrange();
  $('valleys').children[VALLEYS.indexOf(v)].focus({ preventScroll: true });
}
function drawSettings() {
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
}
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  drawSettings();
  store();
}
function drawEngines() {
  const n = starCount(save), css = c => `#${c.toString(16).padStart(6, '0')}`;
  $('engineList').replaceChildren(...ENGINES.map(e => {
    const swatch = element('i', { className: 'swatch' });
    swatch.style.background = `linear-gradient(${css(e.trim)} 24%, ${css(e.body)} 24% 80%, #23252b 80%)`;
    const pick = () => { save.engine = e.id; store(); drawEngines(); world.engine = e; $('engineList').children[ENGINES.indexOf(e)].firstChild.focus(); };
    const b = element('button', { className: 'engine', disabled: e.need > n, onclick: pick }, swatch, element('b', { textContent: e.name }), element('small', { textContent: e.need > n ? plural(e.need, 'star') : e.id === save.engine ? 'In service' : 'Use' }));
    b.setAttribute('aria-pressed', e.id === save.engine);
    return element('li', {}, b);
  }));
  write('engineText', `You have ${plural(n, 'star')} of ${VALLEYS.length * 3}. Trains brought home in total: ${save.trains.toLocaleString()}.`);
}

// ---------------------------------------------------------------- a shift

function begin(valley, overtime = false) {
  leave();
  shown = valley;
  show(new Shift(valley, overtime ? { overtime, seed: Math.floor(Math.random() * 2 ** 32) } : {}));
  ended = flashFor = warned = 0;
  settled = null;
  setFast(false);
  $('flash').classList.remove('on');
  setScreen('play');
  drawHud();
  if (overtime) flash('Overtime. How long can you keep it open?', 2.6);
}
function setFast(on) {
  fast = on;
  $('fast').setAttribute('aria-pressed', on);
}
function flash(text, time = 1.8) {
  write('flash', text);
  $('flash').classList.add('on');
  flashFor = time;
}
function drawHud() {
  write('count', shift.overtime ? plural(shift.home, 'train') : `${shift.home} / ${shift.valley.trains}`);
  write('prompt', shift.overtime ? `best ${Math.max(save.valleys[shift.valley.id]?.overtime ?? 0, shift.home)}` : `${shift.onTime} on time`);
  [...$('cross').querySelectorAll('i')].forEach((el, i) => el.classList.toggle('on', i < shift.complaints));
}
function tip() {
  if (screen !== 'play' || shift.phase !== 'play' || shift.overtime || save.valleys[shift.valley.id]) return '';
  // One after the other, then out of the way.
  return shift.valley.tips[Math.floor(shift.time / 14)] ?? '';
}
function work(lever) {
  if (playing()) shift.work(lever.control);
}
function handle(e) {
  world.happen(e);
  const name = id => shift.valley.places[id].name;
  if (e.type === 'signal') sound.play(e.control.red ? 'stop' : 'go');
  else if (e.type === 'home') sound.play(e.prompt ? 'home' : 'late');
  else if (e.type === 'fed') { sound.play('wrong'); flash(`The passengers for ${name(e.train.to)} are writing letters`); }
  else sound.play(e.type);
  if (e.type === 'bump') flash('Bump! Nobody hurt, several hats lost');
  else if (e.type === 'wrong') flash(`That one was for ${name(e.train.to)}`);
  else if (e.type === 'closed') flash('Third complaint: the line is closed', 2.2);
  else if (e.type === 'done') flash('Everyone is home', 2);
  if (e.type === 'done' || e.type === 'closed') finish();
}
function finish() {
  const stored = slot.read(); // another tab may have got further since
  if (stored) takeResults(save, stored);
  settled = settle(save, shift);
  store();
}
// Overtime counts even if the player walks out of it.
function leave() {
  if (screen === 'play' && shift.overtime && shift.phase === 'play' && shift.home) finish();
}
function drawDone() {
  const { valley, overtime } = shift, { stars, best, old, engines, opened: more } = settled, won = shift.phase === 'done';
  write('doneWhat', `${valley.name}${overtime ? ', overtime' : ''}`);
  write('doneTitle', overtime ? `${plural(shift.home, 'train')} home` : won ? ['', 'The line stayed open', 'A good day', 'A perfect timetable'][stars] : 'Line closed');
  $('doneStars').hidden = !won;
  write('doneStars', starText(stars));
  $('doneStars').setAttribute('aria-label', `${stars} of 3 stars`);
  const text = overtime ? (best ? (old.overtime ? `A new best, up from ${old.overtime}.` : 'Your first number to beat.') : `Your best is ${save.valleys[valley.id]?.overtime ?? 0}.`)
    : !won ? 'Three complaints in one day is the limit. Tomorrow has exactly the same timetable.'
    : stars === 3 ? 'Not one complaint. Somebody at head office has checked twice.'
    : shift.complaints ? `Three stars need ${Math.ceil(valley.trains * 0.85)} on time and no complaints.` : `${stars === 1 ? `Two stars need ${Math.ceil(valley.trains * 0.65)} on time, three` : 'Three stars'} need ${Math.ceil(valley.trains * 0.85)}.`;
  write('doneText', text);
  const row = (what, n) => element('div', {}, element('dt', { textContent: what }), element('dd', { textContent: n }));
  $('doneList').replaceChildren(row('Home', overtime ? shift.home : `${shift.home} / ${valley.trains}`), row('On time', shift.onTime), row('Complaints', shift.complaints), row('Bumps', shift.bumps));
  const news = engines.map(e => `New engine: ${e.name}. It is in the shed on the title screen.`);
  if (more) news.unshift(`${VALLEYS[opened(save) - 1].name} needs you next.`);
  if (won && !old && valley === VALLEYS[VALLEYS.length - 1]) news.unshift('That was the last valley. The kettle is all yours.');
  $('doneNew').replaceChildren(...news.map(textContent => element('p', { textContent })));
  const next = won && VALLEYS[VALLEYS.indexOf(valley) + 1];
  $('next').hidden = !next;
  if (next) write('next', `Next: ${next.name}`);
  write('again', overtime ? 'Another go' : won ? 'Same day again' : 'Try the day again');
  $('again').className = next ? 'plain' : 'go';
  setScreen('done');
}

// ---------------------------------------------------------------- input

const touch = on => document.body.classList.toggle('touch', on);
touch(matchMedia('(pointer: coarse)').matches);
$('view').onpointerdown = e => {
  if (e.button || !playing()) return;
  touch(e.pointerType === 'touch');
  const lever = world.leverAt(e.clientX, e.clientY);
  if (lever) work(lever);
};
$('view').onpointermove = e => {
  if (e.pointerType === 'mouse') $('view').style.cursor = playing() && world.leverAt(e.clientX, e.clientY) ? 'pointer' : '';
};
$('stage').oncontextmenu = e => { if (screen === 'play') e.preventDefault(); };

document.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (key === 'm') { setSound(!save.sound); return; }
  if (dialogOpen()) return;
  if (screen === 'play') {
    // The place of the key counts too, as some keyboards need Shift for digits.
    const place = /^(Digit|Numpad)\d$/.test(e.code) ? e.code.slice(-1) : key;
    const lever = world.levers[KEYS.indexOf(place)];
    if (lever) { touch(false); work(lever); }
    else if (key === 'f') setFast(!fast);
    else if (key === 'r') begin(shown, shift.overtime);
    else if (key === 'escape' || key === 'p') pause();
    else return;
    e.preventDefault();
  } else if (key === 'enter' && !e.target.closest?.('button, a')) {
    e.preventDefault();
    if (screen === 'title') begin(shown); else if (!$('next').hidden) goOn(); else begin(shown, shift.overtime);
  } else if (key === 'r' && screen === 'done') begin(shown, shift.overtime);
});
function pause() {
  if (playing()) $('menuBox').showModal();
}
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

const goOn = () => begin(VALLEYS[VALLEYS.indexOf(shown) + 1]);
$('go').onclick = () => begin(shown);
$('late').onclick = () => begin(shown, true);
$('next').onclick = goOn;
$('again').onclick = () => begin(shown, shift.overtime);
$('home').onclick = () => { if (settled.opened) shown = VALLEYS[opened(save) - 1]; toTitle(); };
$('fast').onclick = () => setFast(!fast);
$('pause').onclick = pause;
$('resume').onclick = () => $('menuBox').close();
$('restart').onclick = () => { $('menuBox').close(); begin(shown, shift.overtime); };
$('quit').onclick = () => { $('menuBox').close(); toTitle(); };
$('engineOpen').onclick = () => { drawEngines(); $('engineBox').showModal(); };
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);

// ---------------------------------------------------------------- main loop

function arrange() {
  const stage = $('stage').getBoundingClientRect(), box = $('panel').getBoundingClientRect();
  if (screen === 'play') world.inset = stage.height <= 480 ? { left: 8, right: 8, top: 40, bottom: 4 } : { left: 8, right: 8, top: 72, bottom: stage.width < 640 ? 84 : 56 };
  else if (box.width > stage.width * 0.9) world.inset = { left: 0, right: 0, top: 0, bottom: box.height };
  else world.inset = { left: box.right, right: 0, top: 0, bottom: 0 };
  world.resize();
}
new ResizeObserver(arrange).observe($('stage'));
new ResizeObserver(arrange).observe($('panel'));

function advance() {
  shift.guide?.();
  shift.step();
  const events = shift.events.splice(0);
  if (!shift.demo) for (const e of events) handle(e);
}
function tick(dt) {
  if (dialogOpen() && screen === 'play') dt = 0;
  const pace = screen === 'play' && fast && shift.phase === 'play' ? 2 : 1;
  spare += dt * pace;
  while (spare >= TICK) { spare -= TICK; advance(); }
  if (flashFor > 0 && (flashFor -= dt) <= 0) $('flash').classList.remove('on');
  if (screen === 'play') {
    drawHud();
    write('tip', tip());
    if (shift.phase !== 'play' && (ended += dt) > 2) drawDone();
  }
  const danger = world.draw(dt * pace, spare / TICK, !shift.demo);
  if (screen === 'play' && danger > warned) sound.play('warn');
  warned = danger;
}

toTitle();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => screen === 'play' && !dialogOpen(),
  x: ['KeyF', 'Faster'],
  b: null,
  start: ['KeyP', 'Menu'],
});
