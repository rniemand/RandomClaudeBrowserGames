// The page of Loaf and Order: fingers, mouse and keys, dialogs, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`loaf-and-order-${n}`));
const settingsSlot = new SaveSlot('loaf-and-order');
const stored = settingsSlot.read() ?? {};
const settings = { sound: stored.sound !== false, speed: [1, 2, 3].includes(stored.speed) ? stored.speed : 1 };
const sound = new Sound();
sound.on = settings.sound;
sound.listen();

let world = null, bakery = new Bakery(), shift = null, slot = null, stopped = false;
let night = false;                // overtime is chosen
let hold = {};                    // { type, spot, tool } in hand, or { tool } chosen, or { special, ring }
let press = null, last = null;    // the finger on the tin, and where the pointer was seen last
let notes = 0, notesFor = 0, later = 0, then = null;

const LETTERS = ['', 'k', 'm', 'bn', 'tn', 'qd'];
const short = n => {
  if (n < 10000) return Math.floor(n).toLocaleString('en');
  const step = Math.min(Math.floor(Math.log10(n) / 3), LETTERS.length - 1), v = n / 1000 ** step;
  return `${v >= 100 ? Math.floor(v).toLocaleString('en') : Math.floor(v * 10) / 10}${LETTERS[step]}`;
};
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stageName = (stage, over) => `${TINS[Math.floor(stage / STAGES)].name} ${over ? 'overtime' : stage % STAGES + 1}`;

const GLYPHS = {
  power: 'M13 2 4 14h6l-1 8 10-13h-6z', multi: 'M4 4h10v10H4zM10 10h10v10H10z', wide: 'M12 3l4 4h-3v4h4V8l4 4-4 4v-3h-4v4h3l-4 4-4-4h3v-4H7v3l-4-4 4-4v3h4V7H8z',
  heat: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', fast: 'M3 5l8 7-8 7zM12 5l9 7-9 7z', badge: 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z',
  crit: 'M12 1l2.5 7 7-2-4.500 6 4.500 6-7-2-2.500 7-2.500-7-7 2 4.500-6-4.500-6 7 2z', coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 4v1.500h3v2h-5v1h5v5h-3V18h-2v-1.500H8v-2h6v-1H8v-5h3V7z', crowd: 'M7 5a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm10 0a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm-5 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  goldbun: 'M12 7c6 0 10 3 10 8 0 3-2 4-4 4H6c-2 0-4-1-4-4 0-5 4-8 10-8zM11 1h2v4h-2zM4 3l2-1 2 3-2 1zM18 2l2 1-2 3-2-1z', find: 'M10 3a7 7 0 1 1-4 12.700L3 21l-1.500-1.500L5 14A7 7 0 0 1 10 3zm0 2.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z', clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 4h2v6l4 2-1 2-5-3z',
  order: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4z', mend: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z', board: 'M3 20L17 4h4L9 20zM13 20h8v-2h-6z', poke: 'M9 2a2 2 0 0 1 4 0v8l6 2c2 1 2 2 1.500 4L19 22h-9l-5-7c-1-2 1-3 2.500-2L9 14z',
  flour: 'M8 2h8l-1 4c3 2 5 6 5 10 0 4-3 6-8 6s-8-2-8-6c0-4 2-8 5-10zm1 10v5h2v-2h2v-1h-2v-1h3v-1z', cold: 'M11 2h2v5l3-3 1.500 1.500L13 10v1h1l4.500-4.500L20 8l-3 3h5v2h-5l3 3-1.500 1.500L14 13h-1v1l4.500 4.500L16 20l-3-3v5h-2v-5l-3 3-1.500-1.500L11 14v-1h-1l-4.500 4.500L4 16l3-3H2v-2h5L4 8l1.500-1.500L10 11h1v-1L6.500 5.500 8 4l3 3z',
  roller: 'M5 9h14v6H5zM1 11h3v2H1zM20 11h3v2h-3z',
};
// Only ever text from this game.
const glyph = id => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${GLYPHS[id]}"/></svg>`;
const picture = (id, size = '') => element('img', { src: world.pics[id], alt: '', draggable: false, className: size });

// ---- saving ----
const save = () => { if (slot && !stopped) slot.write(bakery.save()); };
const saveSettings = () => settingsSlot.write(settings);
addEventListener('storage', e => {
  if (!slot || stopped || e.key !== slot.key) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (shift?.phase === 'bake' && !dialogOpen()) openMenu(); } });
for (const id of ['start', 'kitchen', 'end', 'won', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());

// ---- messages ----
let toastFor = 0;
const waiting = [];
function toast(title, text = '', pic = null, seconds = 2.4) {
  if (toastFor > 0.3) { if (waiting.length < 4) waiting.push([title, text, pic, seconds]); return; }
  $('toast').replaceChildren(...(pic ? [picture(pic)] : []), element('b', {}, title), text);
  $('toast').classList.add('on');
  toastFor = seconds;
}
let goldPay = 0, goldFor = 0;
const quiet = () => { goldPay = 0; waiting.length = 0; toastFor = 0; $('toast').classList.remove('on'); };
function pop(text, x, y, z, kind = '') {
  while ($('pops').children.length > 12) $('pops').firstChild.remove();
  const [px, py] = world.onPage(x, y, z), b = element('b', { className: kind }, text);
  b.style.left = `${px}px`;
  b.style.top = `${py}px`;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
}
function happen(e) {
  world.happen(e, shift);
  if (e.type === 'baked') {
    notes = notesFor > 0 ? notes + 1 : 0;
    notesFor = 0.35;
    sound.play(e.gold ? 'gold' : 'baked', notes);
    // Many golden buns at once share one number, or the numbers would hide the tin.
    if (e.gold) { goldPay += e.pay; if (goldFor <= 0) { pop(`+${short(goldPay)}`, e.x, 0, e.z); goldPay = 0; goldFor = 0.4; } }
  } else if (e.type === 'fire') { if (e.tool.type !== 'torch') sound.play(e.tool.type); } else if (e.type === 'splat') sound.play('splat');
  else if (e.type === 'poke') sound.play('poke', e.n);
  else if (e.type === 'special') sound.play(e.id);
  else if (e.type === 'out') {
    sound.play(e.saved ? 'saved' : 'out');
    if (!e.saved) { pop(`−${BUNS[e.kind].cost * shift.mood.cost}`, e.x, 1, e.z, 'out'); const o = $('order'); o.classList.remove('hit'); void o.offsetWidth; o.classList.add('hit'); }
  } else if (e.type === 'boss') { sound.play('boss'); toast(e.boss.name, `A ringleader! It ${e.boss.text}.`, `bun-boss${shift.tin}`, 3); } else if (e.type === 'trick') sound.play('trick');
  else if (e.type === 'bossDown') { sound.play('bossDown'); toast('Case closed!', `${e.boss.name} is baked.`); } else if (e.type === 'find') { sound.play('find'); toast(e.find.name, `Lost in the dough! ${e.find.text}.`, `find-${e.find.id}`, 3); } else if (e.type === 'start') sound.play('start');
  else if (e.type === 'end') { sound.play(e.won ? 'won' : 'lost'); save(); hold = {}; later = e.won ? 1.3 : 0.9; then = showEnd; }
}

// ---- a shift ----
function enter(stage, over = false) {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  quiet();
  night = over;
  if (!over) bakery.stage = stage;
  shift = new Shift(bakery, stage, { overtime: over });
  hold = {};
  press = null;
  later = 0;
  world.clear();
  buildTray();
  fit();
  world.setTin(shift.tin);
  showReady();
  const fresh = !over && MIX.find(m => m[1] === stage && stage), sort = fresh && BUNS[BUN[fresh[0]]];
  if (sort && !bakery.stages[stage]) toast(`New: ${sort.name}`, sort.text, `bun-${sort.id}`, 4);
  save();
}
const spares = () => Object.keys(TOOLS).filter(id => shift.spare(id) > 0 && shift.tray.spots.some(s => shift.fits(s)));
function hint() {
  if (shift.phase === 'won' || shift.phase === 'lost') return '';
  if (hold.type) return hold.tool ? 'Now press its new place on the rim.' : `Press a place on the rim for the ${TOOLS[hold.type].name.toLowerCase()}.`;
  if (hold.special) return SPECIALS[hold.special].text;
  if (shift.phase === 'ready') return spares().length ? 'You have tools to put down. Press one, then the rim.' : bakery.stats.shifts ? '' : 'Your two toasters are ready on the rim. Keep the dough in the bowl!';
  if (!bakery.stats.shifts && shift.time < 14) return 'Help out: press the buns!';
  return '';
}
function showReady() {
  const ready = shift.phase === 'ready';
  $('ready').hidden = !ready || !!hold.type || !!hold.tool;
  if (ready) { const some = spares().length > 0; $('setUp').hidden = !some; }
  const t = !hold.type && hold.tool;
  $('toolCard').hidden = !t;
  if (t) { $('toolCard').children[0].textContent = TOOLS[t.type].name; $('toolCard').children[1].textContent = 'Press the rim to move it.'; }
  showTray();
}
function start() {
  if (shift?.phase !== 'ready' || dialogOpen()) return;
  hold = {};
  shift.start();
  showReady();
  save();
}
$('begin').onclick = start;
$('setUp').onclick = () => { shift.setUp(); sound.play('place'); world.moved = true; showReady(); save(); };
$('lift').onclick = () => { shift.lift(hold.tool); hold = {}; sound.play('pick'); world.moved = true; showReady(); save(); };

const trayButtons = {}, specialButtons = {};
function buildTray() {
  const owned = Object.keys(TOOLS).filter(id => bakery.sums.tools[id].n);
  for (const id in trayButtons) delete trayButtons[id];
  for (const id in specialButtons) delete specialButtons[id];
  $('tray').replaceChildren(...owned.map(id => {
    const b = trayButtons[id] = element('button', { title: TOOLS[id].name }, picture(id), element('b'));
    b.setAttribute('aria-label', TOOLS[id].name);
    b.style.setProperty('--tint', `#${TOOLS[id].tint.toString(16).padStart(6, '0')}`);
    // Press and then press the rim, or drag straight on to it.
    b.onpointerdown = e => {
      if (e.button) return;
      e.preventDefault();
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
      if (!shift.spare(id) || (shift.phase !== 'ready' && shift.phase !== 'bake')) { sound.play('no'); return; }
      const again = hold.type === id && !hold.tool;
      hold = { type: id };
      press = { id: e.pointerId, card: true, again, x: e.clientX, y: e.clientY };
      sound.play('pick');
      showReady();
    };
    b.onkeydown = e => { if (e.key === 'Enter' && shift.spare(id)) { hold = { type: id }; showReady(); } };
    return b;
  }));
  $('specials').replaceChildren(...bakery.sums.specials.map((id, i) => {
    const b = specialButtons[id] = element('button', { title: SPECIALS[id].name, innerHTML: glyph({ flour: 'flour', rush: 'fast', glaze: 'goldbun', bigpin: 'roller' }[id]) });
    b.setAttribute('aria-label', SPECIALS[id].name);
    b.append(element('small', { className: 'keys' }, String(i + 1)));
    b.onpointerdown = e => { if (!e.button) { e.preventDefault(); special(id); } };
    b.onkeydown = e => { if (e.key === 'Enter') special(id); };
    return b;
  }));
}
function showTray() {
  for (const id in trayButtons) {
    const b = trayButtons[id], n = shift.spare(id);
    b.lastChild.textContent = n;
    b.classList.toggle('none', n <= 0);
    b.classList.toggle('on', hold.type === id);
    b.classList.toggle('spare', n > 0 && shift.phase === 'ready' && !hold.type);
  }
}
function special(id, here) {
  if (!shift || shift.phase !== 'bake' || dialogOpen()) return;
  if (shift.waits[id] > 0) { sound.play('no'); return; }
  if (!SPECIALS[id].at) { shift.use(id); return; }
  if (here) { const [x, z] = world.at(here.x, here.y, -DEPTH); shift.use(id, x, z); hold = {}; showReady(); return; }
  hold = hold.special === id ? {} : { special: id };
  showReady();
}

// ---- fingers and mouse ----
const pad = $('pad');
const toolAt = (x, y) => {
  let best = null, d = matchMedia('(pointer: coarse)').matches ? 34 : 28;
  for (const t of shift.tools) { const [px, py] = world.onPage(t.x, 0.7, t.z), e = len(px - x, py - y); if (e < d) { d = e; best = t; } }
  return best;
};
// During a shift a press on a bun is meant for the bun, also right beside a tool.
const onBun = (x, y) => {
  if (shift.phase !== 'bake') return false;
  const [wx, wz] = world.at(x, y, -DEPTH + 0.4);
  if (shift.tray.tin.shape(wx, wz) > -0.3) return false;
  for (let i = 0; i < shift.high; i++) if (shift.live[i] && len(shift.x[i] - wx, shift.z[i] - wz) < 1.1) return true;
  return false;
};
const canPlay = () => shift && !stopped && !dialogOpen() && (shift.phase === 'ready' || shift.phase === 'bake');
const aimSpot = (x, y) => { const [wx, wz] = world.at(x, y, 0.3); return shift.spotNear(wx, wz, hold.tool, 4); };
const aimRing = (x, y) => { const [wx, wz] = world.at(x, y, -DEPTH); hold.ring = [wx, wz, 3.4]; };
pad.addEventListener('pointerdown', e => {
  e.preventDefault();
  last = { x: e.clientX, y: e.clientY };
  if (e.button || !canPlay() || (press && press.id !== e.pointerId && !press.stale)) return;
  const { clientX: x, clientY: y } = e;
  press = { id: e.pointerId, x, y };
  try { pad.setPointerCapture(e.pointerId); } catch { /* A made-up press in a test has no pointer to hold on to. */ }
  if (hold.type) { hold.spot = aimSpot(x, y); press.place = true; return; }
  if (hold.special) { aimRing(x, y); press.special = true; return; }
  const t = onBun(x, y) ? null : toolAt(x, y);
  if (t) { press.tool = t; press.was = hold.tool === t; hold = { tool: t }; sound.play('pick'); showReady(); return; }
  if (hold.tool) {
    const [wx, wz] = world.at(x, y, 0.3), spot = shift.spotNear(wx, wz, hold.tool, 1.7);
    if (spot) { press.move = true; hold = { type: hold.tool.type, tool: hold.tool, spot }; return; }
    hold = {};
    showReady();
  }
  press.poke = true;
  poke(x, y);
});
const poke = (x, y) => { if (shift.phase === 'bake' && shift.canPoke()) { const [wx, wz] = world.at(x, y, -DEPTH + 0.4); if (shift.tray.tin.shape(wx, wz) < 1) shift.poke(wx, wz); } };
addEventListener('pointermove', e => {
  last = { x: e.clientX, y: e.clientY };
  if (!canPlay()) return;
  const { clientX: x, clientY: y } = e;
  if (!press) {
    // A mouse shows where things would go before it is pressed.
    if (e.pointerType === 'mouse') { if (hold.type) hold.spot = aimSpot(x, y); if (hold.special) aimRing(x, y); }
    return;
  }
  if (press.id !== e.pointerId) return;
  const far = len(x - press.x, y - press.y) > 12;
  press.nowX = x; press.nowY = y;
  if (press.card) { if (far) { press.dragged = true; hold.spot = aimSpot(x, y); } } else if (press.place || press.move) hold.spot = aimSpot(x, y);
  else if (press.special) aimRing(x, y);
  else if (press.tool && far) { press.move = true; hold = { type: press.tool.type, tool: press.tool, spot: null }; hold.spot = aimSpot(x, y); showReady(); } else if (press.poke) { press.x = x; press.y = y; }
});
const release = (e, gone) => {
  if (!press || press.id !== e.pointerId) return;
  const p = press;
  press = null;
  if (!shift || stopped) return;
  if (gone || !canPlay()) { hold = {}; showReady(); return; }
  if (p.card) {
    if (p.dragged) { putDown(); if (hold.type) hold = {}; } else if (p.again) hold = {};
  } else if (p.place || p.move) putDown();
  else if (p.special) { shift.use(hold.special, hold.ring[0], hold.ring[1]); hold = {}; } else if (p.tool && p.was) hold = {};
  showReady();
};
function putDown() {
  const { type, tool, spot } = hold;
  if (!spot) { hold = {}; sound.play('no'); return; }
  if (tool) shift.move(tool, spot); else shift.place(type, spot);
  sound.play('place');
  world.moved = true;
  // Goes on with the same tool while there are more.
  hold = !tool && shift.spare(type) > 0 ? { type } : {};
  save();
}
addEventListener('pointerup', e => release(e, false));
addEventListener('pointercancel', e => release(e, true));
for (const type of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(type, e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (dialogOpen()) { if (e.key.toLowerCase() === 'p' && $('menu').open) $('menu').close(); return; }
  if (!shift) return;
  if (e.key === 'Escape' && (hold.type || hold.tool || hold.special)) { hold = {}; showReady(); } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') openMenu();
  else if (e.key === ' ') { e.preventDefault(); start(); } else if (e.key.toLowerCase() === 'f') nextSpeed();
  else if ('1234'.includes(e.key)) { const id = bakery.sums.specials[e.key - 1]; if (id) special(id, last); }
});
const nextSpeed = () => { settings.speed = settings.speed % 3 + 1; saveSettings(); };
$('speed').onclick = nextSpeed;

// ---- what is on the screen during a shift ----
function showHud() {
  const s = shift, o = $('order'), part = s.order / s.maxOrder;
  o.className = `${part < 0.25 ? 'bad' : part < 0.55 ? 'low' : ''}${o.classList.contains('hit') ? ' hit' : ''}`;
  o.firstElementChild.style.transform = `scaleX(${Math.max(0, part)})`;
  const text = `Order ${Math.max(0, Math.ceil(s.order))}${s.guard ? ` + ${s.guard}` : ''}`;
  if (o.lastElementChild.textContent !== text) o.lastElementChild.textContent = text;
  $('game').classList.toggle('idle', !slot);
  write('coins', short(bakery.coins + (s.phase === 'bake' ? s.coins : 0)));
  write('where', stageName(s.stage, s.overtime) + (s.overtime ? ` ${clock(s.time)}` : ''));
  write('speed', `${settings.speed}×`);
  write('hint', hint());
  const gone = s.overtime ? (s.time % 22) / 22 : 1 - (s.total - s.sent + s.alive) / Math.max(1, s.total);
  $('shiftBar').firstElementChild.style.transform = `scaleX(${clamp(gone, 0, 1)})`;
  const alive = s.bossAlive();
  $('boss').hidden = !alive;
  if (alive) { $('boss').firstElementChild.textContent = BOSSES[s.tin].name; $('boss').lastElementChild.firstElementChild.style.transform = `scaleX(${clamp(s.hp[s.boss] / s.top[s.boss], 0, 1)})`; }
  for (const id in specialButtons) {
    const b = specialButtons[id], wait = s.waits[id] / s.sums.waits[id];
    b.style.setProperty('--wait', s.phase === 'bake' ? 1 - wait : 0);
    b.classList.toggle('ready', s.phase === 'bake' && wait <= 0);
    b.classList.toggle('going', s.going[id] > 0);
    b.classList.toggle('on', hold.special === id);
  }
}
// Leaves the tin all the room that the buttons do not need.
function fit() {
  const w = innerWidth, h = innerHeight, game = $('game');
  game.className = w > h ? 'wide' : 'tall';
  const box = id => $(id).getBoundingClientRect(), top = $('top').getBoundingClientRect().bottom, tray = box('tray'), cards = [...$('tray').children].map(b => b.getBoundingClientRect());
  if (w > h) {
    const left = Math.min(w, ...cards.map(c => c.left)), some = bakery.sums.specials.length > 0;
    $('bottom').style.bottom = '';
    world.safe = { top: top + (h < 480 ? -22 : 0), right: w - left + 4, bottom: h < 480 ? 6 : 58, left: some ? box('specials').right + 4 : 14 };
  } else {
    const high = Math.min(tray.top, ...cards.map(c => c.top)), some = bakery.sums.specials.length > 0;
    $('specials').style.bottom = `${h - high + 9}px`;
    const above = some ? box('specials').top : high;
    $('bottom').style.bottom = `${h - above + 12}px`;
    world.safe = { top: top + 6, right: 6, bottom: h - above + 64, left: 6 };
  }
  if (w > h) $('specials').style.bottom = '';
  world.fit();
}
addEventListener('resize', () => { if (world) { fit(); centreTree(); } });

// ---- after a shift ----
function showEnd() {
  const s = shift, won = s.phase === 'won', left = !won && s.order > 0, grand = s.first && s.stage === LAST_STAGE;
  write('endTitle', won ? (s.out ? 'Shift done!' : 'Not one got out!') : left ? 'Shop closed early' : s.overtime ? 'What a night!' : 'Out of order!');
  write('endText', s.overtime ? `You lasted ${clock(s.time)} and baked ${plural(s.baked, 'bun')}.${s.record ? ' A new record!' : ` Your best is ${clock(bakery.overtime[s.tin])}.`}` : `${plural(s.baked, 'bun')} baked, ${s.out.toLocaleString('en')} got out.${won || left ? '' : ' You keep every coin, and next time the dough is a little softer.'}`);
  write('endPay', `+${short(s.pay)}`);
  const news = [];
  if (s.extra) news.push(element('li', {}, `${short(s.extra)} of that for finishing`));
  if (s.stars - s.medals.length > 0) news.push(element('li', { className: 'star' }, plural(s.stars - s.medals.length, 'new star')));
  for (const id of s.found) { const f = FINDS.find(q => q.id === id); news.push(element('li', {}, picture(`find-${id}`), ` ${f.name}: ${f.text.toLowerCase()}`)); }
  for (const m of s.medals) news.push(element('li', { className: 'star' }, `Medal: ${m.name}`));
  if (s.first && s.stage % STAGES === STAGES - 1 && !grand) news.push(element('li', {}, `The ${TINS[s.tin + 1].name.toLowerCase()} is open, and overtime in the ${TINS[s.tin].name.toLowerCase()}.`));
  $('endNews').replaceChildren(...news);
  $('softer').hidden = won || left || s.overtime || bakery.mood === 'gentle' || bakery.losses[s.stage] < 2;
  const can = Object.keys(RECIPES).some(id => bakery.canBuy(id)), on = won && !s.overtime && s.stage < LAST_STAGE;
  write('endKitchen', can ? 'Spend coins' : 'The kitchen');
  write('endAgain', on ? 'Next stage' : 'Once more');
  $('endKitchen').className = can ? 'main' : '';
  $('endAgain').className = can ? '' : 'main';
  $('endAgain').onclick = () => (on ? enter(s.stage + 1) : enter(s.stage, s.overtime));
  quiet();
  if (grand) { write('wonText', `${plural(bakery.stats.baked, 'bun')} baked so far. There is overtime in every tin, things are still lost in the dough, and a million buns is a fine thing to aim for.`); $('won').showModal(); $('wonOn').onclick = () => { $('won').close(); $('end').showModal(); }; } else $('end').showModal();
  $(can ? 'endKitchen' : 'endAgain').focus({ preventScroll: true });
}
$('softer').onclick = () => { bakery.mood = 'gentle'; save(); $('softer').hidden = true; write('endText', 'Gentle it is: softer, slower buns, and getting out costs half.'); };
$('endKitchen').onclick = () => { $('end').close(); openKitchen('Recipes'); };

// ---- the kitchen ----
let tab = 'Recipes', chosen = 'toaster';
const nodes = {}, UNIT = [90, 86], EDGE = 56;
const spot = ([x, y]) => [(x + 5) * UNIT[0] + EDGE, (y + 6) * UNIT[1] + EDGE];
function buildTree() {
  const b = $('branches'), W = 11 * UNIT[0] + 2 * EDGE, H = 12 * UNIT[1] + 2 * EDGE;
  b.style.width = `${W}px`;
  b.style.height = `${H}px`;
  b.innerHTML = `<svg class="lines" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${Object.entries(RECIPES).filter(([, r]) => r.from).map(([id, r]) => { const [x, y] = spot(r.at), [u, v] = spot(RECIPES[r.from].at); return `<path data-id="${id}" d="M${u} ${v}L${x} ${y}"/>`; }).join('')}</svg>`;
  for (const [id, r] of Object.entries(RECIPES)) {
    const n = nodes[id] = element('button', { className: 'node' }), [x, y] = spot(r.at);
    n.style.left = `${x}px`;
    n.style.top = `${y}px`;
    n.face = TOOLS[r.icon] ? () => picture(r.icon) : () => { const s = element('span', { innerHTML: glyph(r.icon) }); s.style.display = 'grid'; return s; };
    n.note = element('small');
    n.onclick = () => { if (dragged) return; if (chosen === id && bakery.canBuy(id)) buy(id); else { chosen = id; sound.play('pick'); showTree(); } };
    b.append(n);
  }
}
// A mouse can pull the tree about. Fingers scroll it by themselves.
let pull = null, dragged = false;
$('tree').addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse' && !e.button) pull = { x: e.clientX, y: e.clientY, left: $('tree').scrollLeft, top: $('tree').scrollTop }; });
addEventListener('pointermove', e => { if (!pull) return; const dx = e.clientX - pull.x, dy = e.clientY - pull.y; if (len(dx, dy) > 6) dragged = true; if (dragged) { $('tree').scrollLeft = pull.left - dx; $('tree').scrollTop = pull.top - dy; } });
addEventListener('pointerup', () => { pull = null; });
function centreTree() { const t = $('tree'), [x, y] = spot(RECIPES[chosen].at); t.scrollLeft = x - t.clientWidth / 2; t.scrollTop = y - t.clientHeight / 2; }
function buy(id) {
  if (!bakery.buy(id)) { sound.play('no'); return; }
  sound.play('buy');
  const won = bakery.checkMedals();
  save();
  showKitchen();
  if (won.length) write('next', `Medal won: ${won[0].name}!`);
}
function showTree() {
  for (const id in RECIPES) {
    const r = RECIPES[id], n = nodes[id], seen = bakery.seen(id), have = bakery.recipes[id] ?? 0, can = bakery.canBuy(id), full = have >= r.max, line = $('branches').querySelector(`path[data-id="${id}"]`);
    n.hidden = seen === 'hidden';
    if (line) { line.style.display = seen === 'hidden' ? 'none' : ''; line.classList.toggle('own', have > 0); }
    if (n.hidden) continue;
    const near = seen === 'near';
    n.className = `node ${seen}${full ? ' full' : ''}${can ? ' can' : ''}${chosen === id ? ' on' : ''}${r.max === 1 && (r.count || r.special || id === 'toaster') ? ' tool' : ''}`;
    if (near !== n.near) { n.near = near; n.replaceChildren(near ? '?' : n.face()); if (!near) n.append(n.note); }
    n.setAttribute('aria-label', near ? 'Not open yet' : r.name);
    n.note.textContent = full ? (r.max === 1 ? '✓' : 'Full') : short(bakery.cost(id));
  }
  showDetail();
}
function showDetail() {
  const id = chosen, r = RECIPES[id], have = bakery.recipes[id] ?? 0, seen = bakery.seen(id), tool = r.count ?? (id === 'toaster' ? 'toaster' : null), box = $('detail');
  if (seen === 'near' || seen === 'hidden') { box.replaceChildren(element('div', {}, element('b', {}, 'Something new'), element('p', {}, `Opens after: ${seen === 'near' ? RECIPES[r.from].name : '?'}`))); return; }
  const parts = [element('div', {}, element('b', {}, `${r.name}${r.max > 1 ? ` ${have}/${r.max}` : ''}`), element('p', {}, `${r.text}${/[.!?]$/.test(r.text) ? '' : '.'}`))];
  if (tool && bakery.sums.tools[tool].n) {
    const own = bakery.masters[tool];
    parts.push(element('div', { className: 'master' }, ...MASTERS[tool].map(m => {
      const b = element('button', {}, m.name, element('small', {}, m.text), ...(own ? [] : [element('span', { className: 'star' }, String(MASTER_COST))]));
      b.setAttribute('aria-pressed', own === m.id);
      b.disabled = !own && bakery.starsLeft < MASTER_COST;
      b.onclick = () => { if (bakery.master(tool, m.id)) { sound.play('buy'); save(); showKitchen(); } };
      return b;
    })));
  }
  if (have < r.max) { const b = element('button', { className: 'main coin', disabled: !bakery.canBuy(id) }, `${short(bakery.cost(id))}`); b.setAttribute('aria-label', `Buy for ${bakery.cost(id)} coins`); b.onclick = () => buy(id); parts.push(b); }
  box.replaceChildren(...parts);
}
function showTins() {
  $('tins').replaceChildren(...TINS.map((t, i) => {
    const first = i * STAGES, shut = bakery.open < first, pips = element('div', { className: 'row' }, ...[0, 1, 2, 3, 4].map(k => {
      const stage = first + k, done = bakery.stages[stage], b = element('button', { className: 'pip', disabled: stage > bakery.open }, String(k + 1), element('small', {}, '★'.repeat(done) + (done ? '☆'.repeat(2 - done) : '')));
      b.setAttribute('aria-label', `${t.name} ${k + 1}`);
      b.setAttribute('aria-pressed', !night && bakery.stage === stage);
      b.onclick = () => { night = false; bakery.stage = stage; sound.play('pick'); showKitchen(); };
      return b;
    }));
    const over = element('button', { className: 'night', disabled: !bakery.overtimeOpen(i) }, bakery.overtimeOpen(i) ? `Overtime${bakery.overtime[i] ? `: best ${clock(bakery.overtime[i])}` : ': how long can you last?'}` : 'Overtime: after stage 5');
    over.setAttribute('aria-pressed', night && Math.floor(bakery.stage / STAGES) === i);
    over.onclick = () => { night = true; bakery.stage = first + STAGES - 1; sound.play('pick'); showKitchen(); };
    const box = element('div', { className: `tin${shut ? ' shut' : ''}` }, element('h3', {}, shut ? '???' : t.name), element('p', {}, shut ? 'Finish the tin before it.' : t.text), pips, over);
    return box;
  }));
}
function showFinds() {
  const parts = [element('p', {}, 'People drop the oddest things into dough. Each tin has four of its own, and the rare one is with the ringleader. They help you for ever.')];
  TINS.forEach((t, i) => {
    const shut = bakery.open < i * STAGES;
    parts.push(element('h3', {}, shut ? '???' : t.name), element('div', { className: 'cards' }, ...FINDS.filter(f => f.tin === i).map(f => (bakery.finds.includes(f.id) ? element('div', { className: `card${f.rare ? ' rare' : ''}` }, picture(`find-${f.id}`), element('b', {}, f.name), f.text) : element('div', { className: `card not${f.rare ? ' rare' : ''}` }, element('div', { className: 'q' }, '?'), f.rare ? 'With the ringleader' : 'Still lost')))));
  });
  $('finds').replaceChildren(...parts);
}
function showMedals() {
  $('medals').replaceChildren(element('p', {}, 'Every medal brings a star.'), element('ul', {}, ...MEDALS.map(m => {
    const got = bakery.medals.includes(m.id), [n, need] = m.of(bakery);
    return element('li', { className: got ? 'got' : '' }, element('b', {}, `${m.name}${got ? ' ✓' : ''}`), element('small', {}, `${m.text}${got ? '' : `: ${short(Math.min(n, need))} of ${short(need)}`}`));
  })));
}
function showKitchen() {
  write('purse', short(bakery.coins));
  write('stars', String(bakery.starsLeft));
  write('findCount', `${bakery.finds.length}/${FINDS.length}`);
  write('medalCount', `${bakery.medals.length}/${MEDALS.length}`);
  for (const t of ['Recipes', 'Tins', 'Finds', 'Medals']) { $(`tab${t}`).setAttribute('aria-selected', t === tab); $(t.toLowerCase()).hidden = t !== tab; }
  $('tabRecipes').classList.toggle('new', tab !== 'Recipes' && Object.keys(RECIPES).some(id => bakery.canBuy(id)));
  write('next', stageName(bakery.stage, night));
  ({ Recipes: showTree, Tins: showTins, Finds: showFinds, Medals: showMedals })[tab]();
}
function openKitchen(which = tab) {
  tab = which;
  if (!night) bakery.stage = Math.min(bakery.stage, bakery.open);
  showKitchen();
  if (!$('kitchen').open) $('kitchen').showModal();
  if (tab === 'Recipes') centreTree();
}
for (const t of ['Recipes', 'Tins', 'Finds', 'Medals']) $(`tab${t}`).onclick = () => { tab = t; showKitchen(); if (t === 'Recipes') centreTree(); else $(t.toLowerCase()).scrollTop = 0; };
$('bake').onclick = () => enter(bakery.stage, night);

// ---- the start and the menu ----
function open(which) {
  slot = which;
  bakery = new Bakery(slot.read() ?? {});
  night = false;
  chosen = 'toaster';
  $('start').close();
  if (!bakery.stats.shifts) enter(0);
  else { shift = new Shift(bakery, bakery.stage); world.clear(); buildTray(); fit(); openKitchen('Recipes'); }
}
function showStart() {
  save();
  slot = null;
  bakery = new Bakery();
  shift = new Shift(bakery, 0, { seed: 3 });
  buildTray();
  fit();
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const d = s.read(), was = d && new Bakery(d), b = element('button', {}, `Baker ${i + 1}`, element('small', {}, was ? `${stageName(was.open)}, ${short(was.stats.baked)} buns, ${plural(was.starsEver, 'star')}` : 'New game'));
    b.onclick = () => open(s);
    return b;
  }));
  $('start').showModal();
}
function openMenu() {
  if ($('menu').open) return;
  press = null;
  hold = {};
  if (shift && !$('kitchen').open) showReady();
  $('sure').hidden = true;
  showMenu();
  $('menu').showModal();
  document.querySelector('#menu .scroll').scrollTop = 0;
}
function showMenu() {
  write('sound', `Sound: ${settings.sound ? 'on' : 'off'}`);
  $('leave').hidden = shift?.phase !== 'bake' && shift?.phase !== 'ready' || $('kitchen').open;
  write('leave', shift?.phase === 'bake' ? 'Close the shop early' : 'To the kitchen');
  $('moods').replaceChildren(...Object.entries(MOODS).map(([id, m]) => {
    const b = element('button', {}, m.name, element('small', {}, m.text));
    b.setAttribute('aria-pressed', bakery.mood === id);
    b.onclick = () => { bakery.mood = id; if (shift?.phase === 'ready') shift.mood = MOODS[id]; save(); showMenu(); };
    return b;
  }));
  const met = BUNS.filter(b => b.id === 'hole' ? bakery.open >= 11 : b.big ? bakery.open >= 4 : bakery.open >= MIX.find(m => m[0] === b.id)[1]);
  $('who').replaceChildren(...met.map(b => element('div', {}, picture(b.big ? 'bun-boss0' : `bun-${b.id}`), element('span', {}, element('b', {}, b.name), b.text))));
  const s = bakery.stats;
  write('tally', `${s.baked.toLocaleString('en')} of a million buns baked, ${s.poked.toLocaleString('en')} of them by hand. ${plural(s.shifts, 'shift')}, ${plural(Math.floor(s.time / 60), 'minute')} of baking.`);
}
$('menuButton').onclick = () => { if (!dialogOpen()) openMenu(); };
$('kitchenMenu').onclick = openMenu;
$('closeMenu').onclick = () => $('menu').close();
$('sound').onclick = () => { settings.sound = !settings.sound; sound.setOn(settings.sound); saveSettings(); showMenu(); };
$('leave').onclick = () => { $('menu').close(); if (shift.phase === 'bake') shift.end(false); else openKitchen(); };
$('toStart').onclick = () => { $('menu').close(); if ($('kitchen').open) $('kitchen').close(); later = 0; quiet(); showStart(); };
$('wipe').onclick = () => { $('sure').hidden = false; $('wipeNo').focus(); };
$('wipeNo').onclick = () => { $('sure').hidden = true; };
$('wipeYes').onclick = () => { slot.write(new Bakery({ mood: bakery.mood }).save()); $('menu').close(); if ($('kitchen').open) $('kitchen').close(); later = 0; open(slot); };
const goFull = document.documentElement.requestFullscreen ?? document.documentElement.webkitRequestFullscreen;
$('full').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('full').onclick = () => { if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); else goFull.call(document.documentElement); };

// ---- the loop ----
// Tests call this by hand, with any dt.
function tick(dt) {
  if (!shift || stopped) return;
  const still = dialogOpen();
  if (!still) {
    notesFor -= dt; goldFor -= dt;
    if (toastFor > 0) { toastFor -= dt; if (toastFor <= 0) { $('toast').classList.remove('on'); if (waiting.length) toast(...waiting.shift()); } }
    if (press?.poke) poke(press.nowX ?? press.x, press.nowY ?? press.y);
    const time = dt * settings.speed, steps = Math.max(1, Math.ceil(time * 30 - 0.01));
    for (let i = 0; i < steps; i++) shift.step(time / steps);
    if (shift.tools.some(t => t.on)) sound.play('torch');
    for (const e of shift.events) happen(e);
    shift.events.length = 0;
    if (later > 0) { later -= dt; if (later <= 0) then(); }
  }
  showHud();
  world.draw(shift, still ? 0 : dt, hold);
}
try { world = new World($('scene')); } catch (e) { console.error(e); $('game').hidden = true; $('noScene').hidden = false; }
if (world) { buildTree(); showStart(); runLoop(dt => { tick(dt); if (!dialogOpen()) world.pace(dt); }); }
