// Lamplighter: input, the tray, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'lamplighter-save';
const KEEP_OPEN = 12; // unfinished towns remembered at once
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const write = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
const dayText = (day, options) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const longDay = day => dayText(day, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const nameOf = id => (roadNumber(id) ? `Town ${roadNumber(id)}` : longDay(id));
function clock(secs) {
  const s = Math.floor(secs);
  const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  return (parts[0] ? parts : parts.slice(1)).map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');
}
// The player's own date, so that the new town comes at their midnight.
function todayIs() {
  const d = new Date();
  const day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  return day < FIRST_DAY ? FIRST_DAY : day;
}

// ---------------------------------------------------------------- saving

// `days` holds a result for every daily town solved, `road` the next town on the road, `open` the towns under way.
const save = { version: 1, sound: true, helped: false, met: [], road: 1, days: {}, open: {} };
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
// Takes lasting results from stored data, checking each. Results already here win.
function takeResults(data) {
  if (Number.isInteger(data?.road) && data.road > 0 && data.road < 1e6) save.road = Math.max(save.road, data.road);
  if (Array.isArray(data?.met)) save.met = [...new Set([...save.met, ...data.met.filter(m => own(LESSONS, m))])];
  if (data?.helped === true) save.helped = true;
  const whole = n => Number.isInteger(n) && n >= 0;
  for (const [day, r] of Object.entries(data?.days ?? {}))
    if (isDay(day) && !own(save.days, day) && r && whole(r.secs) && whole(r.moves) && whole(r.hints)) save.days[day] = { secs: r.secs, moves: r.moves, hints: r.hints, late: r.late === true };
}
function loadSave() {
  const data = readSave();
  if (!data || typeof data !== 'object') return;
  save.sound = data.sound !== false;
  takeResults(data);
  // What is inside is checked by Game.load() once the town has been made.
  for (const [id, s] of Object.entries(data.open ?? {})) if (isId(id) && s && typeof s === 'object') save.open[id] = s;
}
function store() {
  // Another tab may have got further since.
  const other = readSave();
  takeResults(other);
  for (const [id, s] of Object.entries(other?.open ?? {})) if (isId(id) && !own(save.open, id) && !(roadNumber(id) && roadNumber(id) < save.road)) save.open[id] = s;
  const ids = Object.keys(save.open).filter(id => id !== today);
  for (const id of ids.slice(0, Math.max(0, ids.length - KEEP_OPEN))) delete save.open[id];
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Storage can be full or blocked; the game still plays. */ }
}
function keep() {
  if (!game) return;
  // Taking it out first moves it to the end, so that the oldest is dropped when there are too many.
  delete save.open[game.town.id];
  save.open[game.town.id] = game.s;
  store();
}

// ---------------------------------------------------------------- words

const LESSONS = {
  mirror: 'Tap a square in the light to stand a mirror. Tap again to turn it, then to pick it up.',
  drag: 'You can also drag pieces, from the tray or from square to square.',
  canal: 'Light crosses the canal, but nothing can stand on it.',
  cat: 'Let sleeping cats lie: light must not fall on one.',
  prism: 'A prism splits the light, sending it both left and right.',
  bolted: 'A green mirror is bolted down. It works, but it cannot be moved.',
};
function lessonsFor(town) {
  const has = g => town.ground.includes(g);
  return ['mirror', ...(town.mirrors > 1 ? ['drag'] : []), ...(has(GROUND.water) ? ['canal'] : []), ...(has(GROUND.cat) ? ['cat'] : []), ...(town.prisms ? ['prism'] : []), ...(has('/') || has('\\') ? ['bolted'] : [])];
}
const REFUSED = {
  [GROUND.house]: 'A house is in the way there.', [GROUND.water]: 'Nothing can stand on the canal.', [GROUND.lantern]: 'That square has a lantern on it.',
  [GROUND.cat]: 'A cat is asleep there.', '/': 'That mirror is bolted down.', '\\': 'That mirror is bolted down.', fixed: 'That piece came from a hint, so it is in the right place.',
};

// ---------------------------------------------------------------- state

loadSave();
const world = new World($('view'));
const sound = new Sound();
sound.on = save.sound;

let screen = 'title';
let game = null;
let kind = 'mirror'; // which piece a tap puts down
let note = '';
let lessons = []; // things not yet explained, shown one after each change
let cursor = -1; // the square chosen with the keyboard
let drag = null;
let finished = false; // true once the end of a town has been shown
let today = todayIs();
let month = today.slice(0, 7);
let request = 0; // counts requests for a town, so that a late one is ignored
const towns = new Map();

// Makes a town a little at a time, so that the page does not freeze.
async function getTown(id) {
  if (towns.has(id)) return towns.get(id);
  const work = makingTown(id);
  for (let since = performance.now(); ;) {
    const { value, done } = work.next();
    if (done) { towns.set(id, value); return value; }
    if (performance.now() - since > 14) { await new Promise(go => setTimeout(go)); since = performance.now(); }
  }
}
async function open(id, next) {
  const mine = ++request;
  if (!towns.has(id)) { $('dock').inert = true; write('hint', 'Laying out the streets…'); }
  const town = await getTown(id);
  if (mine !== request) return;
  $('dock').inert = false;
  const stored = save.open[id];
  game = Game.load(town, stored);
  if (!game) {
    game = new Game(town);
    // Whether this was begun on its own day, which is what counts for a streak.
    game.s.onDay = id === today;
  }
  kind = 'mirror';
  cursor = -1;
  drag = null;
  note = '';
  lessons = [];
  finished = game.s.done;
  world.dark = game.s.done;
  world.show(town);
  world.update(game.s.pieces, game.light, game.s.done);
  if (game.s.done) world.arrive();
  setScreen(next);
  if (next !== 'play' || finished) return;
  lessons = lessonsFor(town).filter(l => !save.met.includes(l));
  teach();
  if (!save.helped && !roadNumber(id)) { save.helped = true; $('helpBox').showModal(); }
  keep();
  draw();
}
const toTitle = () => open(today, 'title');
function teach() {
  const next = lessons.shift();
  if (next) save.met.push(next);
  note = next ? LESSONS[next] : '';
}
function setScreen(next) {
  screen = next;
  document.body.dataset.screen = next;
  world.mark(-1);
  draw();
  layout();
}

// ---------------------------------------------------------------- playing

// Everything the player changes goes through here. `result` is a sound to play if it worked.
function changed(result) {
  if (!result) { sound.play('no'); return false; }
  sound.play(result);
  note = '';
  if (!game.s.done && !game.light.woken.size) teach();
  world.update(game.s.pieces, game.light, game.s.done);
  if (!game.left(kind)) { const other = kind === 'mirror' ? 'prism' : 'mirror'; if (game.left(other)) kind = other; }
  keep();
  draw();
  return true;
}
function tap(cell) {
  if (cell < 0 || game.s.done) return;
  const result = game.tap(cell, kind);
  if (['put', 'turned', 'took'].includes(result)) { changed(result); return; }
  sound.play('no');
  const all = kind === 'prism' ? game.town.prisms : game.town.mirrors;
  note = result === 'none' ? `${all === 1 ? `The only ${kind} is` : `All ${all} ${kind}s are`} already out. Drag one here, or tap it until you pick it up.` : REFUSED[result] ?? '';
  draw();
}
function hint() {
  const cell = game.hint();
  if (cell < 0) { sound.play('no'); return; }
  changed('put');
  note = `One ${kindOf(game.s.pieces[cell])} is now in its right place, and will stay there.`;
  draw();
  world.mark(cell);
}
function finish() {
  finished = true;
  note = '';
  const { id } = game.town;
  const { secs, moves, hinted } = game.s;
  if (roadNumber(id)) {
    save.road = Math.max(save.road, roadNumber(id) + 1);
    delete save.open[id];
    store();
    // The next town is likely to be wanted soon.
    getTown(`road-${roadNumber(id) + 1}`);
  } else {
    if (!own(save.days, id)) save.days[id] = { secs: Math.floor(secs), moves, hints: hinted.length, late: game.s.onDay !== true };
    keep();
  }
  sound.play('solved');
  world.mark(-1);
  draw();
  layout();
}
function shareText() {
  const { town, s } = game;
  const n = roadNumber(town.id);
  const rows = s.steps.filter(([lit, moves]) => lit && moves).map(([lit, moves]) => `${'🏮'.repeat(lit)}${'⚫'.repeat(town.lanterns - lit)} ${moves}`);
  const streak = n ? 0 : streakOf(save.days, today);
  const last = [plural(s.moves, 'move'), clock(s.secs), s.hinted.length ? plural(s.hinted.length, 'hint') : 'no hints', ...(streak > 1 ? [`${streak} days in a row`] : [])];
  return [`Lamplighter, ${n ? `Town ${n}` : dayText(town.id, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '')} (${town.word})`, ...rows, last.join(' · ')].join('\n');
}
async function share() {
  const text = shareText();
  try {
    await navigator.clipboard.writeText(text);
    note = 'Copied. It gives nothing away about the answer.';
    draw();
  } catch {
    $('shareText').value = text;
    $('shareBox').showModal();
    $('shareText').select();
  }
}

// ---------------------------------------------------------------- drawing

const MIRROR_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 27 27 7" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M8 26 26 8" stroke="#dcebf7" stroke-width="4" stroke-linecap="round"/></svg>';
const PRISM_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5 28 26H4z" fill="#c3ecf6" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>';
function draw() {
  if (!game) return;
  const { town, s, light } = game;
  $('hint').hidden = false;
  document.body.classList.toggle('night', screen === 'title' ? s.done : finished);
  if (screen === 'title') { drawTitle(); return; }
  write('where', nameOf(town.id));
  write('level', town.word);
  const showing = light.lit.size;
  $('pips').innerHTML = Array.from({ length: town.lanterns }, (_, i) => `<i${i < showing ? ' class="on"' : ''}></i>`).join('');
  $('pips').setAttribute('aria-label', `${showing} of ${town.lanterns} lanterns lit`);
  $('tray').hidden = finished;
  $('panel').hidden = !finished;
  if (finished) { drawEnd(); return; }
  for (const k of ['mirror', 'prism']) {
    const button = $(k);
    const left = game.left(k);
    button.hidden = k === 'prism' && !town.prisms;
    button.setAttribute('aria-pressed', kind === k);
    button.classList.toggle('empty', !left);
    button.innerHTML = `${k === 'prism' ? PRISM_ICON : MIRROR_ICON}<span>${k === 'prism' ? 'Prism' : 'Mirror'}<small>${left} left</small></span>`;
  }
  $('undo').disabled = !game.past.length;
  $('clear').disabled = Object.keys(s.pieces).every(c => game.isFixed(c));
  const cats = light.woken.size;
  write('hint', note || (s.done ? 'Every lantern is lit.' : cats ? `${cats === 1 ? 'The light has woken a cat' : `The light has woken ${cats} cats`}. Every cat must stay asleep.`
    : showing === 0 ? `Bring the light to ${town.lanterns === 2 ? 'both lanterns' : `all ${town.lanterns} lanterns`}.` : `${showing} of ${town.lanterns} lanterns lit.`));
}
function drawTitle() {
  $('tray').hidden = true;
  $('panel').hidden = false;
  const streak = streakOf(save.days, today);
  const result = save.days[today];
  const begun = own(save.open, today) && Object.keys(save.open[today].pieces ?? {}).length > 0;
  write('hint', result ? `Tonight’s town is lit.${streak > 1 ? ` That is ${streak} evenings in a row.` : ''} There is a new one tomorrow.`
    : streak ? `${plural(streak, 'evening')} in a row so far.` : save.road === 1 && !Object.keys(save.days).length ? 'New here? The road starts with the easiest towns.' : '');
  $('hint').hidden = !$('hint').textContent;
  $('panel').innerHTML = `<div class="ways">
    <button class="go" data-do="today"><b>${result ? 'See tonight’s town' : begun ? 'Carry on with tonight’s town' : 'Light tonight’s town'}</b><small>${longDay(today)}, ${game.town.word.toLowerCase()}</small></button>
    <button class="plain" data-do="road"><b>${save.road === 1 ? 'Start the road' : 'Follow the road'}</b><small>Town ${save.road.toLocaleString()}, ${specFor(`road-${save.road}`).word.toLowerCase()}</small></button>
    </div><div class="tabs"><button class="quiet" data-do="almanac">Almanac</button><button class="quiet" data-do="help">How to play</button><button class="quiet" data-sound></button><button class="quiet" data-full-screen hidden>Full screen</button><a class="quiet" href="../../index.html" data-all-games>All games</a></div>`;
  drawSound();
}
function drawEnd() {
  const { town, s } = game;
  const n = roadNumber(town.id);
  const streak = streakOf(save.days, today);
  const facts = [plural(s.moves, 'move'), clock(s.secs), s.hinted.length ? plural(s.hinted.length, 'hint') : 'no hints'];
  write('hint', note || (n ? 'Every lantern is lit, and the town can sleep.' : town.id === today && streak > 1 ? `Every lantern is lit, for ${streak} evenings in a row.` : 'Every lantern is lit, and the town can sleep.'));
  $('panel').innerHTML = `<p class="facts">${facts.map(f => `<span>${f}</span>`).join('')}</p><div class="tabs">
    ${n ? `<button class="go" data-do="road"><b>On to town ${(n + 1).toLocaleString()}</b></button>` : '<button class="go" data-do="share"><b>Copy result</b></button>'}
    ${n ? '<button class="plain" data-do="share"><b>Copy result</b></button>' : '<button class="plain" data-do="road"><b>Follow the road</b></button>'}
    <button class="plain" data-do="${n ? 'title' : 'almanac'}"><b>${n ? 'Title' : 'Almanac'}</b></button></div>`;
}
function drawSound() {
  for (const el of document.querySelectorAll('[data-sound]')) el.textContent = save.sound ? 'Sound on' : 'Sound off';
}
function drawAlmanac() {
  const first = `${month}-01`;
  write('monthName', dayText(first, { month: 'long', year: 'numeric' }));
  $('monthBack').disabled = month <= FIRST_DAY.slice(0, 7);
  $('monthOn').disabled = month >= today.slice(0, 7);
  let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<b>${d}</b>`).join('');
  html += '<span></span>'.repeat((weekday(first) + 6) % 7);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) {
    const r = save.days[day];
    const shut = day > today || day < FIRST_DAY;
    const state = r ? (r.late ? 'lit, after its day' : 'lit') : own(save.open, day) ? 'begun' : 'dark';
    html += `<button data-day="${day}" class="${r ? (r.late ? 'late' : 'lit') : ''}${day === today ? ' today' : ''}" ${shut ? 'disabled' : ''} aria-label="${longDay(day)}, ${specFor(day).word}${shut ? '' : `, ${state}`}">${Number(day.slice(8))}</button>`;
  }
  $('days').innerHTML = html;
  const all = Object.values(save.days);
  const quick = Math.min(...all.map(r => r.secs));
  $('totals').innerHTML = [['Evenings lit', all.length], ['In a row now', streakOf(save.days, today)], ['Longest row', bestStreak(save.days)], ['Quickest', all.length ? clock(quick) : 'None yet'], ['Road towns lit', save.road - 1]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v.toLocaleString()}</dd></div>`).join('');
}
// Keeps the town clear of whatever lies over the view.
function layout() {
  const box = $('stage').getBoundingClientRect();
  const wide = box.width > box.height * 1.15;
  const over = $(screen === 'title' ? 'banner' : 'top').getBoundingClientRect();
  const beside = screen === 'title' && wide;
  world.inset = { left: beside ? over.right - box.left + 10 : 12, right: 12, top: beside ? 24 : over.bottom - box.top + (screen === 'title' ? 14 : wide ? -14 : 10), bottom: 16 };
  world.resize();
}

// ---------------------------------------------------------------- input

const ACTIONS = {
  today: () => open(today, 'play'), road: () => open(`road-${save.road}`, 'play'), help: () => $('helpBox').showModal(), title: toTitle, share,
  almanac: () => { month = today.slice(0, 7); drawAlmanac(); $('almanacBox').showModal(); },
};
$('panel').onclick = e => { const what = e.target.closest('[data-do]')?.dataset.do; if (what) ACTIONS[what](); };
$('days').onclick = e => { const day = e.target.closest('[data-day]')?.dataset.day; if (day) { $('almanacBox').close(); open(day, 'play'); } };
const turnMonth = n => { month = addDays(`${month}-15`, n * 30).slice(0, 7); drawAlmanac(); };
$('monthBack').onclick = () => turnMonth(-1);
$('monthOn').onclick = () => turnMonth(1);
$('undo').onclick = () => changed(game.undo() && 'took');
$('clear').onclick = () => changed(game.clear() && 'took');
$('ask').onclick = hint;
$('menu').onclick = () => $('menuBox').showModal();
$('resume').onclick = () => $('menuBox').close();
$('menuHelp').onclick = () => { $('menuBox').close(); $('helpBox').showModal(); };
$('menuAlmanac').onclick = () => { $('menuBox').close(); ACTIONS.almanac(); };
$('toTitle').onclick = () => { $('menuBox').close(); toTitle(); };
document.addEventListener('click', e => { if (e.target.closest('[data-sound]')) setSound(!save.sound); });
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  if (on) sound.start();
  store();
  drawSound();
}
for (const type of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(type, () => sound.start(), { capture: true });

// A press becomes a drag once it has moved a little. Until then it may still be a tap.
const playing = () => screen === 'play' && game && !game.s.done && !finished;
function press(e, from, mark) {
  if (!playing() || drag || e.button > 0) return;
  drag = { id: e.pointerId, from, mark, x: e.clientX, y: e.clientY, moving: false };
  e.currentTarget.setPointerCapture(e.pointerId);
}
const overTown = e => { const box = $('view').getBoundingClientRect(); return e.clientY < box.bottom && e.clientY > box.top ? world.cellAt(e.clientX, e.clientY) : -1; };
function moved(e) {
  if (!drag) {
    if (e.pointerType === 'mouse' && playing() && e.currentTarget === $('view')) {
      const cell = world.cellAt(e.clientX, e.clientY);
      world.mark(cell >= 0 && game.canStand(cell) ? cell : -1);
      $('view').style.cursor = cell >= 0 && game.canStand(cell) ? 'pointer' : '';
    }
    return;
  }
  if (e.pointerId !== drag.id || !drag.mark) return;
  if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
  drag.moving = true;
  world.carry(drag.mark, e.clientX, e.clientY, drag.from);
  const cell = overTown(e);
  world.mark(cell >= 0 && (cell === drag.from || (game.canStand(cell) && !own(game.s.pieces, cell))) ? cell : -1);
}
function released(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { from, mark, moving } = drag;
  drag = null;
  if (!moving) {
    if (from >= 0 && e.type === 'pointerup') { const cell = world.cellAt(e.clientX, e.clientY); if (cell === from) tap(cell); }
    return;
  }
  world.carry(null);
  world.mark(-1);
  if (e.type !== 'pointerup' || !playing()) return;
  const cell = overTown(e);
  if (cell === from) return;
  if (from < 0) { if (cell >= 0) changed(game.put(cell, mark) && 'put'); }
  else changed(cell < 0 ? game.take(from) && 'took' : game.move(from, cell) && 'put');
}
$('view').onpointerdown = e => {
  if (!playing()) return;
  const cell = world.cellAt(e.clientX, e.clientY);
  cursor = -1;
  if (cell >= 0) press(e, cell, own(game.s.pieces, cell) && !game.isFixed(cell) ? game.s.pieces[cell] : null);
};
$('view').onpointerleave = () => { if (!drag) world.mark(-1); };
for (const k of ['mirror', 'prism']) {
  $(k).onclick = () => { kind = k; draw(); };
  $(k).onpointerdown = e => press(e, -1, game?.left(k) ? PIECES[k].turns[0] : null);
}
for (const el of [$('view'), $('mirror'), $('prism')]) { el.onpointermove = moved; el.onpointerup = el.onpointercancel = released; }

function describe(cell) {
  const { size, ground } = game.town;
  const mark = game.s.pieces[cell] ?? ground[cell];
  const what = { '.': 'open', '#': 'house', '~': 'canal', o: game.light.lit.has(cell) ? 'lantern, lit' : 'lantern, dark', c: game.light.woken.has(cell) ? 'cat, awake' : 'cat, asleep', '/': 'mirror leaning right', '\\': 'mirror leaning left', '^': 'prism' }[mark];
  return `Row ${Math.floor(cell / size) + 1}, column ${(cell % size) + 1}: ${what}${game.light.crossed.has(cell) ? ', in the light' : ''}.`;
}
const ARROWS = { arrowup: 0, arrowright: 1, arrowdown: 2, arrowleft: 3 };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm' && !e.repeat) { setSound(!save.sound); return; }
  if (!playing() || drag) return;
  if (own(ARROWS, key)) {
    e.preventDefault();
    const { size } = game.town;
    const next = cursor < 0 ? game.town.from.cell : beyond(size, cursor, ARROWS[key]);
    if (next >= 0) cursor = next;
    if (e.target.closest?.('button')) $('view').focus();
    world.mark(cursor);
    write('spoken', describe(cursor));
    return;
  }
  if (e.repeat) return;
  if ((key === 'enter' || key === ' ') && !e.target.closest('button, a')) { e.preventDefault(); if (cursor >= 0) { tap(cursor); write('spoken', describe(cursor)); } }
  else if ((key === 'x' || key === 'backspace' || key === 'delete') && cursor >= 0) changed(game.take(cursor) && 'took');
  else if (key === '1') $('mirror').click();
  else if (key === '2' && game.town.prisms) $('prism').click();
  else if (key === 'z') $('undo').click();
  else if (key === 'h') hint();
});

// ---------------------------------------------------------------- main loop

let lastTime = performance.now();
let sinceKept = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  tick(dt);
}
function tick(dt) {
  if (playing() && !document.querySelector('dialog[open]')) {
    game.s.secs += dt;
    // Time alone is stored only now and then.
    if ((sinceKept += dt) > 10) { sinceKept = 0; keep(); }
  }
  const news = world.draw(dt);
  if (screen === 'play' && !finished) for (const { type } of news) sound.play(type, world.lanterns.filter(l => l.lit).length);
  if (screen === 'play' && !finished && game?.s.done && world.settled) finish();
}
// At midnight the title moves on to the new town. A town being played is left alone.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (playing()) keep(); return; }
  if (todayIs() === today) return;
  today = todayIs();
  if (screen === 'title') toTitle();
});
setInterval(() => { if (screen === 'title' && !document.hidden && todayIs() !== today) { today = todayIs(); toTitle(); } }, 20000);
new ResizeObserver(layout).observe($('stage'));

drawSound();
toTitle().then(() => requestAnimationFrame(frame));

// ---- controller ----
usePad({
  play: () => playing() && !document.querySelector('dialog[open]'),
  a: ['press', 'Stand, turn and pick up'],
  x: ['Digit1', 'Mirror'],
  y: ['Digit2', 'Prism'],
  b: ['KeyZ', 'Undo'],
  lb: ['KeyH', 'Hint'],
  start: ['#menu', 'Menu'],
});
