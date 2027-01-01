// Hexwright: input, menus, saving and the main loop. Uses shared/save.js, sound.js and page.js.

const slot = new SaveSlot('hexwright-save');
const loaded = loadSave(slot.read());
const { save } = loaded;
if (loaded.dropped) slot.keepDamaged(slot.read());
const store = () => slot.write(save, stored => takeResults(save, stored));

const world = new World($('view'), $('marks'));
const sound = new Sound();
sound.on = save.sound;
sound.listen();

let screen = 'title'; // or 'fight', 'pick' or 'over'
let run = null;
let queue = []; // events still to be shown
let gap = 0; // seconds until the next one
let fast = false; // a tap hurries playback
let work = null; // the generator that is thinking, with what to do with its answer
let after = null; // what to do when everything has been shown
let chosen = null; // id of the chosen witch
let armed = -1; // the spell chosen for her, or -1
let cursor = -1; // the hex chosen with the arrow keys
let shownCandles = 0;
let flashFor = 0;
let about = ''; // words about something that was pressed
let news = [];

const css = c => `#${c.toString(16).padStart(6, '0')}`;
const hatSvg = (id, color = css(HAT[id]), band = '#1d1433') => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 23L17 3l7 5-4 2 4 13z" fill="${color}"/><ellipse cx="16" cy="24" rx="14" ry="4" fill="${color}"/><path d="M9.6 19h13l.9 4h-16z" fill="${band}"/></svg>`;
// Dark letters on the light hats, white on the dark ones.
const inkOn = id => (['damson', 'bryony'].includes(id) ? '#fff' : '#1d1433');
const tint = (el, id) => { el.style.setProperty('--own', id ? css(HAT[id]) : '#ffb32e'); if (id) el.style.setProperty('--ink', inkOn(id)); return el; };
const busy = () => queue.length > 0 || !!work || !!after;
const canPlay = () => screen === 'fight' && !busy() && !dialogOpen();
const witch = () => (run?.board && chosen !== null ? unitOf(run.board, chosen) : null);

// ---------------------------------------------------------------- screens

function setScreen(name) {
  screen = name;
  document.body.dataset.screen = name;
  for (const id of ['title', 'fight', 'pick', 'over']) $(id).hidden = id !== name;
  $('dock').scrollTop = 0;
  if (name !== 'fight') { world.light([], 'fly'); world.showGhosts([]); world.chosen = null; $('dock').style.setProperty('--hat', css(name === 'pick' ? 0xffb32e : 0xf08a24)); }
  arrange();
}
function toTitle() {
  queue = [];
  work = after = null;
  run = null;
  chosen = null;
  // A quiet village behind the title.
  const scene = layOut(newRun({ seed: 5, trio: save.trio }));
  world.sync(scene, { fresh: true });
  world.showAims(null);
  $('marks').hidden = true;
  world.hourGoal = 0;
  drawTitle();
  setScreen('title');
}
function drawTitle() {
  $('trio').replaceChildren(...Object.entries(WITCHES).map(([id, w]) => {
    const open = opened(save, id), b = tint(element('button', { className: 'pick-witch', disabled: !open, onclick: () => chooseWitch(id) }), id);
    b.innerHTML = hatSvg(id);
    b.append(element('small', { textContent: open ? w.name : w.need > 7 ? 'Win once' : `Night ${w.need}` }));
    b.setAttribute('aria-pressed', save.trio.includes(id));
    b.setAttribute('aria-label', open ? `${w.name}, ${SPELLS[w.spell].name}` : `Locked: ${w.need > 7 ? 'win once' : `reach night ${w.need}`}`);
    return b;
  }));
  write('trioText', about || 'Press a witch to read about her and swap her in.');
  $('moons').hidden = !save.moons;
  write('moonName', MOONS[save.moon].name);
  write('moonText', MOONS[save.moon].text);
  $('moonLess').disabled = save.moon <= 0;
  $('moonMore').disabled = save.moon >= save.moons;
  $('resume').hidden = !save.run;
  if (save.run) write('resume', `Carry on: night ${save.run.night}`);
  $('begin').className = save.run ? 'plain' : 'go';
  $('begin').style.width = '100%';
  $('begin').disabled = save.trio.length !== 3;
  write('begin', save.trio.length !== 3 ? 'Choose one more witch' : giveUp ? 'Really give up the saved run?' : save.run ? 'New run' : 'Dusk falls: begin');
  const best = save.best[save.moon] ?? 0;
  write('record', save.runs ? `${plural(save.runs, 'run')}, ${plural(save.wins, 'win')}. ${best ? `Best here: ${best >= NIGHTS.length ? 'all seven nights' : plural(best, 'night')}.` : ''}` : 'About 20 minutes from dusk to the last dawn. You can stop at any time.');
  drawSettings();
}
let giveUp = false;
function chooseWitch(id) {
  const { trio } = save, w = WITCHES[id];
  about = `${w.name}, ${w.craft.toLowerCase()}: ${FORMS[w.spell][0].text}`;
  // A fourth takes the place of the one chosen longest ago.
  if (!trio.includes(id)) { trio.shift(); trio.push(id); }
  sound.play('pick');
  store();
  drawTitle();
  $('trio').children[Object.keys(WITCHES).indexOf(id)].focus({ preventScroll: true });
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
function flash(text, time = 1.8) {
  write('flash', text);
  $('flash').classList.add('on');
  flashFor = time;
}

// ---------------------------------------------------------------- a night

function begin() {
  if (save.run && !giveUp) { giveUp = true; drawTitle(); return; }
  if (save.run) settleRun(save, save.run); // counts as it stands
  giveUp = false;
  run = newRun({ seed: Math.floor(Math.random() * 2 ** 32), trio: save.trio, moon: save.moon });
  save.run = run;
  dusk();
  if (!save.helped) { save.helped = true; $('helpBox').showModal(); }
  store();
}
function carryOn() {
  run = save.run;
  giveUp = false;
  about = '';
  $('marks').hidden = false;
  if (run.phase === 'pick') { morning(); return; }
  if (!run.board) { dusk(); return; }
  shownCandles = candlesLeft(run);
  setScreen('fight');
  world.sync(run.board, { fresh: true });
  freshTurn();
}
// A new night starts.
function dusk() {
  about = '';
  $('marks').hidden = false;
  for (const [id, w] of Object.entries(WITCHES)) if (w.need === run.night && save.reached < run.night) news.push(`${WITCHES[id].name} will join your next coven.`);
  save.reached = Math.max(save.reached, run.night);
  shownCandles = run.candles;
  chosen = null;
  setScreen('fight');
  think(run, null, () => {
    world.sync(run.board, { fresh: true });
    world.hour = 0;
    sound.play('bell');
    flash(`Night ${run.night}${NIGHTS[run.night - 1].boss ? `: ${FOES[NIGHTS[run.night - 1].boss].name}` : ''}`, 2);
    freshTurn();
    store();
  });
}
// The creatures plan a little in each frame, while what came before is still being shown.
function think(state, ev, then) {
  work = { gen: plan(state, ev), then };
}
function freshTurn() {
  chosen = run.board.units.find(u => u.side === WITCH && u.hp > 0 && !u.done)?.id ?? null;
  armed = -1;
  about = '';
  refresh();
}
// Draws everything as it stands.
function refresh() {
  const b = run.board;
  cursor = -1;
  world.sync(b);
  world.hourGoal = Math.min(3, (b.turn - 1) / Math.max(1, b.last - 1) * 3);
  world.chosen = chosen;
  drawFight();
}
function drawHud() {
  if (!run) return;
  write('night', `Night ${run.night} of ${NIGHTS.length}`);
  const most = mostCandles(run.moon);
  if ($('candles').children.length !== most) $('candles').replaceChildren(...Array.from({ length: most }, () => element('i')));
  [...$('candles').children].forEach((el, i) => el.classList.toggle('out', i >= shownCandles));
  $('candles').setAttribute('aria-label', `${shownCandles} of ${most} candles burning`);
  if (!run.board) return;
  const { turn, last, tally } = run.board, left = last - turn + 1, wish = WISHES[run.wish], done = wishDone(run.wish, tally);
  write('dawn', left === 1 ? 'Dawn after this turn' : `Dawn in ${left} turns`);
  write('wish', `Wish: ${wishText(run.wish).replace(/^./, c => c.toLowerCase())}${wish.count ? ` (${Math.min(wish.goal, tally[wish.count])}/${wish.goal})` : ''}`);
  $('wish').className = wish.keep ? (done ? '' : 'failed') : done ? 'done' : '';
}
const words = u => {
  if (u.side === HOUSE) return 'A cottage. If it falls, a candle goes out.';
  if (u.side === WITCH) return `${WITCHES[u.type].name}: ${u.hp} of ${u.max} life, flies ${u.move}.`;
  const f = FOES[u.type];
  return `${f.name}: ${f.text}${u.ice ? ' Frozen for now.' : u.ward ? ' Warded: the next harm does nothing.' : ''}`;
};
function drawFight() {
  const b = run.board, u = witch(), still = canPlayBoard();
  const tab = (w, i) => {
    const el = tint(element('button', { className: `witch-tab${w.done ? ' spent' : ''}`, disabled: w.hp <= 0, onclick: () => choose(w.id) }), w.type);
    el.innerHTML = w.id === chosen ? hatSvg(w.type, inkOn(w.type), css(HAT[w.type])) : hatSvg(w.type);
    el.append(element('span', { className: 'name', textContent: WITCHES[w.type].name }), element('small', { textContent: w.hp <= 0 ? 'Till morning' : w.done ? 'Done' : w.flown ? 'Can cast' : 'Fly, cast' }));
    el.setAttribute('aria-pressed', w.id === chosen);
    el.title = `Key ${i + 1}`;
    return el;
  };
  $('coven').replaceChildren(...b.units.filter(w => w.side === WITCH).map(tab));
  // Room for the witch with the most spells, so that nothing moves when another is chosen.
  const rows = Math.max(...run.coven.map(w => w.spells.length));
  const cards = u ? u.spells.map((s, i) => {
    const form = formOf(s), left = usesLeft(u, i), none = left <= 0 || u.done;
    const el = element('button', { className: 'spell', disabled: none || !still, onclick: () => arm(i) }, element('b', { textContent: form.name + (left <= 0 ? ' (used up)' : '') }), element('span', { textContent: form.text }));
    el.setAttribute('aria-pressed', armed === i);
    el.title = `Key ${'QWE'[i]}`;
    return el;
  }) : [];
  while (cards.length < rows) cards.push(element('div'));
  $('spells').replaceChildren(...cards);
  $('dock').style.setProperty('--hat', u ? css(HAT[u.type]) : css(0xf08a24));
  light();
  $('undo').disabled = !run.undo.length || !still;
  $('crow').disabled = !run.crow || !still;
  write('crow', run.crow ? 'Ask the crow' : 'Crow has flown');
  $('end').disabled = !still;
  showForecast(b);
  drawHud();
  drawHint();
}
const canPlayBoard = () => screen === 'fight' && !busy() && !!run.board;
function light() {
  const u = witch();
  world.lit.clear();
  if (!u || !canPlayBoard()) return;
  if (armed >= 0) world.light(targets(run.board, u, armed), 'spell');
  else world.light(flights(run.board, u), 'fly');
}
const inDanger = (b, then) => then.tally.lost - b.tally.lost;
function showForecast(b, more = '') {
  const then = forecast(b), lost = inDanger(run.board, then);
  world.drawMarks(run.board, then);
  const out = run.board.units.filter(u => u.side === WITCH && u.hp > 0 && unitOf(then, u.id).hp <= 0).length;
  write('risk', `${lost ? `${plural(lost, 'house')} will fall` : out ? `${plural(out, 'witch', 'witches')} will fall` : 'Every house is safe'}${more}`);
  $('end').classList.toggle('risky', lost + out > 0);
}
function drawHint() {
  const u = witch();
  let text = about;
  if (!text && busy()) text = work?.crow ? 'The crow is thinking.' : 'The wood is moving.';
  if (!text) {
    if (!u) text = 'Every witch has done her part. End the turn, or take something back.';
    else if (u.done) text = `${WITCHES[u.type].name} is done for this turn.`;
    else if (armed >= 0) text = world.lit.size ? 'Press a yellow hex to cast.' : `Nothing to cast this at from here.${u.flown ? '' : ' Fly somewhere else first.'}`;
    else if (u.flown) text = `Choose a spell for ${WITCHES[u.type].name}.`;
    else text = `Fly ${WITCHES[u.type].name} to a white hex, or cast from where she is.`;
  }
  write('hint', text);
}

// ---------------------------------------------------------------- playing a turn

function choose(id) {
  if (!canPlay()) return;
  const u = unitOf(run.board, id);
  if (!u || u.hp <= 0) return;
  chosen = id;
  about = '';
  armed = u.flown && !u.done ? only(u) : -1;
  sound.play('pick');
  refresh();
}
// The one spell that can be cast now, or -1 if there is a choice.
const only = u => {
  const able = u.spells.map((_, i) => i).filter(i => targets(run.board, u, i).length);
  return able.length === 1 ? able[0] : -1;
};
function arm(i) {
  const u = witch();
  if (!canPlay() || !u || u.done || i >= u.spells.length || usesLeft(u, i) <= 0) return;
  armed = armed === i ? -1 : i;
  about = '';
  sound.play('pick');
  refresh();
}
const remember = () => { run.undo.push(copyBoard(run.board)); if (run.undo.length > 12) run.undo.shift(); };
function press(at) {
  if (at < 0) return;
  const b = run.board, u = witch(), v = unitAt(b, at);
  if (u && world.lit.has(at)) {
    remember();
    const ev = [];
    about = '';
    if (armed < 0) { fly(b, u, at, ev); armed = only(u); }
    else {
      cast(b, u, armed, at, ev);
      armed = -1;
      chosen = b.units.find(w => w.side === WITCH && w.hp > 0 && !w.done)?.id ?? null;
    }
    world.lit.clear();
    world.showGhosts([]);
    showMine(ev, () => { refresh(); store(); });
    return;
  }
  if (v?.side === WITCH && v.id !== chosen) { choose(v.id); return; }
  const mound = b.mounds.find(m => m.at === at);
  about = v ? words(v) : b.ground[at] === WELL ? 'A well. Whatever is shoved in is gone, unless it flies.' : b.ground[at] === HEDGE ? 'A hedge. Shoving something into it does 2 harm.' : mound ? `A burrow. ${FOES[mound.type].name.replace(/^(?!The)/, 'A ')} comes out when the turn ends, unless something stands on it.` : '';
  if (!about && armed >= 0) armed = -1;
  if (v || about) sound.play('pick');
  drawFight();
}
function undo(all = false) {
  if (!canPlay() || !run.undo.length) return;
  run.board = all ? run.undo[0] : run.undo.pop();
  if (all) run.undo = [];
  if (!witch() || witch().done) chosen = run.board.units.find(u => u.side === WITCH && u.hp > 0 && !u.done)?.id ?? null;
  armed = -1;
  about = '';
  shownCandles = candlesLeft(run);
  sound.play('back');
  refresh();
  store();
}
function askCrow() {
  if (!canPlay() || !run.crow) return;
  // It starts again from the beginning of the turn, where there is always a way.
  if (run.undo.length) undo(true);
  about = '';
  work = {
    crow: true,
    gen: solve(run.board, { best: true, width: 8 }),
    then: way => {
      run.crow = false;
      sound.play('crow');
      const ev = [];
      for (const d of way.deeds) { remember(); perform(run.board, d, ev); }
      chosen = null;
      armed = -1;
      showMine(ev, () => { refresh(); about = 'That is one way. End the turn, or take it back and find your own.'; drawHint(); store(); });
    },
  };
  drawFight();
}
function finishTurn() {
  if (!canPlay()) return;
  // Works on a copy, so that closing the page half way through leaves the turn as it was before.
  const next = structuredClone(run), blows = [], moves = [];
  endTurn(next, blows);
  chosen = null;
  armed = -1;
  about = '';
  world.chosen = null;
  world.showGhosts([]);
  world.showAims(null);
  if (next.phase === 'fight') {
    think(next, moves, () => show(moves, () => { run = save.run = next; store(); shownCandles = candlesLeft(run); freshTurn(); }));
    show(blows);
  } else {
    // The night is over, and nothing is left to plan. What came of it is stored before it is shown.
    run = next;
    if (run.phase === 'pick') { save.run = run; store(); show(blows, morning); } else { const lines = settle(); show(blows, () => finishRun(lines)); }
  }
  drawFight0();
}
// While things are moving, only the buttons change: the board belongs to the events being shown.
function drawFight0() {
  world.lit.clear();
  for (const b of $('fight').querySelectorAll('button')) b.disabled = true;
  write('risk', 'The wood is moving');
  $('end').classList.remove('risky');
  drawHint();
}
function show(ev, then) {
  queue.push(...ev);
  after = then ?? after;
  fast = false;
  if (screen === 'fight') drawFight0();
}
// What the player does is quick, so the panel stays as it is meanwhile.
function showMine(ev, then) {
  queue.push(...ev);
  after = then;
  fast = false;
}
function showEvent(e) {
  const m = e.id === undefined ? null : world.units.get(e.id);
  if (e.t === 'gone') {
    sound.play(m?.side === HOUSE ? 'house' : m?.side === WITCH ? 'witch' : e.how);
    if (m?.side === HOUSE) { shownCandles = Math.max(0, shownCandles - 1); drawHud(); }
  } else if (e.t === 'move') sound.play('move');
  else if (e.t === 'warded') sound.play('ward');
  else if (e.t === 'thaw') sound.play('ice');
  else if (e.t === 'stopped') sound.play('bump');
  else sound.play(e.t);
  return world.play(e);
}

// ---------------------------------------------------------------- mornings and endings

function morning() {
  if (!world.units.size) world.sync(layOut(run), { fresh: true });
  world.showAims(null);
  world.hourGoal = 4;
  $('marks').hidden = true;
  const wished = run.picks > 1 ? 'The village got its wish, so choose two.' : 'Choose one thing for the nights ahead.';
  write('pickTitle', `Dawn after night ${run.night}`);
  write('pickText', [`${plural(run.candles, 'candle')} still burning. ${wished}`, ...news].join(' '));
  $('cards').replaceChildren(...run.offers.map((c, i) => {
    const d = describeOffer(run, c);
    return tint(element('button', { className: 'card', onclick: () => takeCard(i) }, ...(d.tag ? [element('small', { textContent: d.tag })] : []), element('b', { textContent: d.title }), element('span', { textContent: d.text })), d.who);
  }));
  setScreen('pick');
}
function takeCard(i) {
  if (screen !== 'pick') return;
  takeOffer(run, i);
  sound.play('ward');
  if (run.phase === 'pick') { store(); morning(); write('pickText', 'And one more.'); return; }
  news = [];
  store();
  dusk();
}
// Counts a run that has just ended. Returns the news about it.
function settle() {
  const before = Object.keys(WITCHES).filter(id => opened(save, id)), got = settleRun(save, run);
  const lines = [...news, ...Object.keys(WITCHES).filter(id => opened(save, id) && !before.includes(id)).map(id => `${WITCHES[id].name} will join your next coven.`)];
  if (got.moon !== null) lines.push(`A harder moon is open: ${MOONS[got.moon].name}. ${MOONS[got.moon].text}`);
  news = [];
  store();
  return lines;
}
function finishRun(lines) {
  const won = run.phase === 'won';
  world.hourGoal = won ? 4 : 1.4;
  sound.play(won ? 'won' : 'lost');
  write('overTitle', won ? 'The last dawn' : 'The last candle is out');
  write('overText', won ? 'Seven nights, and the village is still there. The wood has gone quiet, for now.' : `The village was lost on night ${run.night}. It will be rebuilt: it always is.`);
  const row = (what, n) => element('div', {}, element('dt', { textContent: what }), element('dd', { textContent: n }));
  $('overList').replaceChildren(row('Nights held', won ? 7 : run.night - 1), row('Creatures seen off', run.felled), row('Wishes granted', run.granted));
  $('overNew').replaceChildren(...lines.map(textContent => element('p', { textContent })));
  $('marks').hidden = true;
  setScreen('over');
}

// ---------------------------------------------------------------- input

const spotOf = e => { const box = $('view').getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
const wanted = at => world.lit.has(at) || !!(run?.board && unitAt(run.board, at)?.side === WITCH);
$('view').onpointerdown = e => {
  if (e.button || screen !== 'fight' || dialogOpen()) return;
  if (busy()) { fast = true; return; }
  world.over = -1;
  press(world.hexAt(...spotOf(e), wanted));
};
let hovered = -1;
function hover(at) {
  if (at === hovered) return;
  hovered = at;
  world.over = world.lit.has(at) ? at : -1;
  $('view').style.cursor = at >= 0 && (world.lit.has(at) || unitAt(run.board, at)) ? 'pointer' : '';
  world.showGhosts([]);
  const u = witch();
  if (!u || !world.lit.has(at)) { showForecast(run.board); return; }
  // What would happen: the marks show it, and rings show where things end up.
  const b = copyBoard(run.board), me = unitOf(b, u.id);
  if (armed < 0) fly(b, me, at); else cast(b, me, armed, at);
  showForecast(b, ' then');
  if (armed >= 0) world.showGhosts(b.units.filter(v => v.hp > 0 && unitOf(run.board, v.id)?.at !== v.at).map(v => v.at));
}
$('view').onpointermove = e => { if (e.pointerType === 'mouse' && canPlay()) hover(world.hexAt(...spotOf(e), wanted)); };
$('view').onpointerleave = () => { if (canPlay()) hover(-1); };

// The arrows go to the nearest lit hex that way.
function steer(dx, dz) {
  const lit = [...world.lit.keys()];
  if (!lit.length) return;
  const from = place(cursor >= 0 && world.lit.has(cursor) ? cursor : witch().at);
  let best = -1, least = Infinity;
  for (const at of lit) {
    if (at === cursor) continue;
    const p = place(at), x = p.x - from.x, z = p.z - from.z, along = x * dx + z * dz, off = Math.abs(x * dz - z * dx);
    if (along > 0.3 && along + off * 1.6 < least) { least = along + off * 1.6; best = at; }
  }
  if (best < 0 && cursor < 0) best = lit[0];
  if (best >= 0) { cursor = best; hovered = -1; hover(best); }
}
const ARROWS = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
document.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (key === 'm' && !e.repeat) { setSound(!save.sound); return; }
  if (screen !== 'fight' || dialogOpen()) return;
  if (key === 'escape') { if (!e.repeat) { e.preventDefault(); $('menuBox').showModal(); } return; }
  if (busy()) { if (!e.repeat) fast = true; return; }
  const onButton = !!e.target.closest?.('button, a');
  if (ARROWS[key]) steer(...ARROWS[key]);
  else if (key === ' ' && (cursor >= 0 || !onButton)) { if (cursor >= 0) press(cursor); }
  else if (e.repeat) return;
  else if (/^[123]$/.test(key)) choose(run.board.units.filter(u => u.side === WITCH)[key - 1].id);
  else if ('qwe'.includes(key)) arm('qwe'.indexOf(key));
  else if (key === 'z') undo();
  else if (key === 'c') askCrow();
  else if (key === 'enter' && !onButton) finishTurn();
  else return;
  e.preventDefault();
});

$('begin').onclick = begin;
$('resume').onclick = carryOn;
$('moonLess').onclick = () => { save.moon--; store(); drawTitle(); };
$('moonMore').onclick = () => { save.moon++; store(); drawTitle(); };
$('undo').onclick = () => undo();
$('crow').onclick = askCrow;
$('end').onclick = finishTurn;
$('again').onclick = toTitle;
$('menu').onclick = () => $('menuBox').showModal();
$('carryOn').onclick = () => $('menuBox').close();
$('quit').onclick = () => { $('menuBox').close(); about = ''; toTitle(); };
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);

// ---------------------------------------------------------------- main loop

function arrange() {
  const phone = $('stage').clientWidth < 520, fighting = screen === 'fight';
  world.inset = { left: 6, right: 6, top: fighting ? (phone ? 44 : 30) : 10, bottom: fighting && phone ? 14 : 12 };
  world.resize();
}
new ResizeObserver(arrange).observe($('stage'));

function ponder() {
  const until = performance.now() + 9;
  while (work && performance.now() < until) {
    const { done, value } = work.gen.next();
    if (!done) continue;
    const { then } = work;
    work = null;
    // The answer waits until everything before it has been shown.
    if (queue.length || gap > 0) after = () => then(value); else then(value);
  }
}
function tick(dt) {
  if (work) ponder();
  const pace = fast ? 4 : 1;
  gap -= dt * pace;
  while (gap <= 0 && queue.length) {
    gap = Math.max(gap, -0.05) + showEvent(queue.shift());
    if (!queue.length) gap += 0.12;
  }
  if (gap <= 0 && !queue.length) {
    gap = 0;
    if (after) { const go = after; after = null; go(); }
  }
  document.body.classList.toggle('playing', busy());
  if (flashFor > 0 && (flashFor -= dt) <= 0) $('flash').classList.remove('on');
  world.draw(dt * pace);
}

toTitle();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => screen === 'fight' && !dialogOpen(),
  x: ['Enter', 'End the turn'],
  y: ['KeyC', 'Ask the crow'],
  b: ['KeyZ', 'Take back'],
  start: ['Escape', 'Menu'],
});
