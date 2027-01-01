// Counterpane: input, panels, dialogs, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'counterpane-save';
const SPEEDS = [1, 2, 3];
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

// Each element has a shape as well as a colour.
const ICON = {
  light: '<path d="M12 1l2.6 7L22 9l-5.6 4.8L18.2 21 12 17l-6.2 4 1.8-7.2L2 9l7.4-1z" fill="#f2b21c" stroke="#7a5200" stroke-width="1.2" stroke-linejoin="round"/>',
  warmth: '<path d="M12 1c1 5 7 7 7 13.5a7 7 0 0 1-14 0C5 11 7.5 10 8 6.5c2 1 2.5 2.5 2.8 4C12.5 8 12.5 4.5 12 1z" fill="#ff7d45" stroke="#8a2f0c" stroke-width="1.2" stroke-linejoin="round"/>',
  hush: '<path d="M9 4l11-2.5v14a3.3 3.3 0 1 1-2.5-3.2V6.8L11.5 8.2v9.8A3.3 3.3 0 1 1 9 14.8z" fill="#3fb89b" stroke="#0f5545" stroke-width="1.2" stroke-linejoin="round"/>',
};
const icon = id => `<svg class="icon" viewBox="0 0 24 24" role="img" aria-label="${ELEMENTS[id].name}">${ICON[id]}</svg>`;
const kindName = id => `<span class="kind ${id}">${KINDS[id].name}</span>`;

// ---------------------------------------------------------------- saving

const save = { version: 1, sound: true, speed: 1, stars: {}, best: {}, seen: [], run: null };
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
// Takes the lasting results from stored data, checking each and keeping the better one.
function takeResults(data) {
  for (const { id } of QUILTS) {
    const [stars, best] = [data?.stars?.[id], data?.best?.[id]];
    if (Number.isInteger(stars) && stars >= 1 && stars <= 3) save.stars[id] = Math.max(stars, save.stars[id] || 0);
    if (Number.isInteger(best) && best >= 1) save.best[id] = Math.max(best, save.best[id] || 0);
  }
}
function loadSave() {
  const data = readSave();
  if (!data || typeof data !== 'object') return;
  save.sound = data.sound !== false;
  if (SPEEDS.includes(data.speed)) save.speed = data.speed;
  if (Array.isArray(data.seen)) save.seen = data.seen.filter(id => Object.hasOwn(FOES, id));
  takeResults(data);
  if (data.run) {
    if (Game.load(data.run)) save.run = data.run;
    else try { localStorage.setItem(`${SAVE_KEY}-damaged`, JSON.stringify(data)); } catch { /* As above. */ }
  }
}
function store() {
  // Another tab may have won something since.
  takeResults(readSave());
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be full or blocked; the game still plays.
  }
}
// The night in play is kept as it stood between waves.
function keepRun() {
  if (screen !== 'play' || !game.building) return;
  save.run = game.save();
  store();
}
loadSave();

// ---------------------------------------------------------------- state

const world = new World($('view'));
const pictures = world.pictures();
const sound = new Sound();
sound.on = save.sound;
let screen = 'title';
let game = demo(0);
let armed = null; // a form from the shop, waiting for a patch
let chosen = null; // the tower whose panel is open
let spotAt = null; // an empty patch picked before the thing to put on it
let hover = null; // the patch under the pointer or the arrow keys
let card = null; // the dream described on the card
let panel = ''; // what the dock was last drawn from

const paused = () => !!document.querySelector('dialog[open]');

// Behind the title the quilt defends itself.
function demo(quilt) {
  const g = new Game(quilt);
  g.wave = 8;
  g.buttons = 1e6;
  const wants = [['tea1', 'tea2'], ['lamp1', 'lamp2'], ['box1', 'box2'], ['pin1', 'pin2', 'volley'], ['lamp1', 'lamp2', 'mobile'], ['tea1', 'tea2', 'candelabra'], ['pin1', 'pin2', 'needle'], ['box1', 'box2', 'cocoa'], ['lamp1', 'lamp2', 'lighthouse']];
  const at = {};
  for (const [i, [first, ...rest]] of wants.entries()) {
    // The open patch nearest to an evenly spaced point on the path.
    g.map.paths[i % g.map.paths.length].place(2 + (i / wants.length) * (g.map.paths[0].length - 3), 0, at);
    let [best, near] = [null, 9];
    for (let c = 0; c < COLS; c++)
      for (let r = 0; r < ROWS; r++) {
        const away = Math.hypot(c + 0.5 - at.x, r + 0.5 - at.z);
        if (g.open(c, r) && away < near) [best, near] = [[c, r], away];
      }
    const t = g.place(first, ...best);
    for (const form of rest) g.upgrade(t, form);
  }
  g.events.length = 0;
  return g;
}

function show(next) {
  screen = next;
  document.body.dataset.screen = next;
  for (const box of document.querySelectorAll('dialog[open]')) box.close();
  armed = chosen = spotAt = hover = null;
  panel = '';
  $('boss').hidden = true;
  setCard(null);
  toast('');
  world.show(game.quilt);
  world.morning = game.over === 'won' ? 3 : (Math.min(game.wave, LAST_WAVE) / LAST_WAVE) * 2;
  world.resize();
}
function begin(quilt) {
  sound.start();
  game = new Game(quilt);
  show('play');
  keepRun();
  introduce();
  $('view').focus({ preventScroll: true });
}
function carryOn() {
  const loaded = save.run && Game.load(save.run);
  if (!loaded) return toTitle();
  sound.start();
  game = loaded;
  show('play');
  introduce();
  $('view').focus({ preventScroll: true });
}
function toTitle() {
  game = demo(Math.max(0, save.run ? QUILTS.findIndex(q => q.id === save.run.quilt) : 0));
  show('title');
  drawTitle();
}

// ---------------------------------------------------------------- choosing and building

function no(why) {
  sound.react({ type: 'no' });
  if (why) toast(why);
}
function arm(form) {
  if (!game.available(form)) return no();
  const { cost } = FORMS[form];
  if (spotAt) {
    // The patch was picked first.
    if (game.buttons < cost) return no(`That costs ${plural(cost, 'button')}.`);
    game.place(form, spotAt.c, spotAt.r);
    spotAt = null;
    return afterChange();
  }
  chosen = null;
  armed = armed === form ? null : form;
  if (armed && game.buttons < cost) toast(`You need ${plural(cost - game.buttons, 'more button', 'more buttons')} for that.`);
}
function tap(patch, several = false) {
  if (!patch || screen !== 'play') return letGo();
  const { c, r } = patch;
  const there = game.towerAt(c, r);
  if (there) {
    chosen = chosen === there ? null : there;
    armed = spotAt = null;
  } else if (armed) {
    if (!game.open(c, r)) return no(game.map.path.has(c + r * COLS) ? 'Not on the path. Pick a patch beside it.' : 'Something is already lying there.');
    if (!game.place(armed, c, r)) return no(`You need ${plural(FORMS[armed].cost - game.buttons, 'more button', 'more buttons')} for that.`);
    if (!several || game.buttons < FORMS[armed].cost) armed = null;
    afterChange();
  } else {
    chosen = null;
    const same = spotAt && spotAt.c === c && spotAt.r === r;
    spotAt = game.open(c, r) && !same ? { c, r } : null;
  }
}
function letGo() {
  armed = chosen = spotAt = null;
}
function upgrade(form) {
  if (!chosen) return;
  const lacks = game.missing(chosen, form);
  if (lacks) return no(`Something else on the quilt must have ${ELEMENTS[lacks].name} first.`);
  if (!game.upgrade(chosen, form)) return no(`You need ${plural(FORMS[form].cost - game.buttons, 'more button', 'more buttons')} for that.`);
  afterChange();
}
function sell() {
  if (!chosen || !game.sell(chosen)) return;
  chosen = null;
  afterChange();
}
function nextAim() {
  if (!chosen) return;
  const ids = aimsOf(chosen);
  chosen.aim = ids[(ids.indexOf(chosen.aim) + 1) % ids.length];
  keepRun();
}
// Things without an element have no best match, and pulses hit everything.
function aimsOf(t) {
  const form = FORMS[t.form];
  return form.attack === 'pulse' ? [] : Object.keys(AIMS).filter(id => id !== 'match' || form.elements.length);
}
function afterChange() {
  hear();
  keepRun();
}
function start() {
  sound.start();
  if (!game.startWave()) return no();
  setCard(null);
  spotAt = null;
  hear();
}
function changeSpeed() {
  save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % SPEEDS.length];
  store();
}

// ---------------------------------------------------------------- pointer and keys

const view = $('view');
let press = null;
view.addEventListener('pointerdown', e => {
  if (screen !== 'play' || e.button) return;
  press = e.pointerId;
  view.setPointerCapture(e.pointerId);
  hover = world.pick(e.clientX, e.clientY, game, !armed);
});
view.addEventListener('pointermove', e => {
  if (screen === 'play' && (e.pointerType === 'mouse' || press === e.pointerId)) hover = world.pick(e.clientX, e.clientY, game, !armed);
});
view.addEventListener('pointerup', e => {
  if (press !== e.pointerId) return;
  press = null;
  sound.start();
  const box = view.getBoundingClientRect();
  const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
  // With a finger, slide to the right patch and lift to choose it. Lifting outside the quilt cancels.
  if (inside) tap(world.pick(e.clientX, e.clientY, game, !armed), e.shiftKey);
  if (e.pointerType !== 'mouse') hover = null;
});
view.addEventListener('pointercancel', () => (press = hover = null));
view.addEventListener('pointerleave', () => press === null && (hover = null));
view.addEventListener('contextmenu', e => {
  e.preventDefault();
  letGo();
});

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', e => {
  if (screen !== 'play' || paused() || e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target.closest?.('button, a');
  if (e.key in ARROWS) {
    e.preventDefault();
    let [x, y] = ARROWS[e.key];
    // On a tall screen the pillow is at the top, so the directions turn with it.
    if (world.tall) [x, y] = [-y, x];
    const from = hover || spotAt || { c: 5, r: 3 };
    hover = { c: limit(from.c + x, 0, COLS - 1), r: limit(from.r + y, 0, ROWS - 1) };
    view.focus({ preventScroll: true });
  } else if (e.key === 'Enter' && !onButton) tap(hover, e.shiftKey);
  else if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) start();
  } else if (/^Digit[1-4]$|^Numpad[1-4]$/.test(e.code)) {
    const i = e.code.slice(-1) - 1;
    if (chosen) {
      const form = FORMS[chosen.form].next[i];
      if (form) upgrade(form);
    } else if (SHOP[i]) arm(SHOP[i].form);
  } else if (e.key === 'Escape') letGo();
  else if (e.repeat) return;
  else if (e.code === 'KeyF') changeSpeed();
  else if (e.code === 'KeyT') nextAim();
  else if (e.code === 'KeyX') sell();
  else if (e.code === 'KeyM') toggleSound();
  else if (e.code === 'KeyP') openMenu();
});
// Space also "clicks" a focused button when released, but in play it only starts waves.
addEventListener('keyup', e => {
  if (e.key === ' ' && screen === 'play' && !paused()) e.preventDefault();
});

$('shop').onclick = e => {
  const button = e.target.closest('[data-form]');
  if (button) arm(button.dataset.form);
};
$('upgrades').onclick = e => {
  const button = e.target.closest('[data-form]');
  if (button) upgrade(button.dataset.form);
};
$('aim').onclick = nextAim;
$('sell').onclick = sell;
$('done').onclick = letGo;
$('start').onclick = start;
$('speed').onclick = changeSpeed;
$('chips').onclick = e => {
  const id = e.target.closest('[data-foe]')?.dataset.foe;
  if (id) setCard(card === id ? null : id);
};
$('cardClose').onclick = () => setCard(null);

// ---------------------------------------------------------------- title and dialogs

// A small drawing of each quilt block.
const BLOCKS = {
  'nine-patch': '<path fill="#345c7c" d="M0 0h60v60H0z"/><path fill="#b4513f" d="M0 0h20v20H0zM40 0h20v20H40zM0 40h20v20H0zM40 40h20v20H40z"/><path fill="#cdbf9f" d="M20 20h20v20H20z"/>',
  'log-cabin': '<path fill="#355c46" d="M0 0h60v60H0z"/><path fill="#a9643a" d="M10 10h50v50H10z"/><path fill="#c9c19c" d="M10 10h40v40H10z"/><path fill="#3f6b52" d="M10 10h30v30H10z"/><path fill="#c39a4a" d="M20 20h20v20H20z"/>',
  'flying-geese': '<path fill="#583e69" d="M0 0h60v60H0z"/><path fill="#cbbdb4" d="M0 20L30 0l30 20z"/><path fill="#3f8286" d="M0 40l30-20 30 20z"/><path fill="#c77a6a" d="M0 60l30-20 30 20z"/>',
};
const isOpen = i => i === 0 || !!save.stars[QUILTS[i - 1].id];
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const hourOf = wave => {
  const minutes = (NIGHT_START + wave * WAVE_MINUTES) % 1440;
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
};
function drawTitle() {
  const run = save.run;
  $('carryOn').hidden = !run;
  if (run) $('carryOn').textContent = `Carry on: ${QUILTS.find(q => q.id === run.quilt).name}, ${run.wave ? `after wave ${run.wave}` : 'before the first wave'}`;
  $('quilts').innerHTML = QUILTS.map((q, i) => {
    const stars = save.stars[q.id] || 0;
    const best = save.best[q.id];
    const text = !isOpen(i) ? `Win ${QUILTS[i - 1].name} to unfold this one.` : best > LAST_WAVE ? `${q.text} Record: wave ${best}.` : q.text;
    return `<li><button data-quilt="${i}" ${isOpen(i) ? '' : 'disabled'}><svg class="block" viewBox="0 0 60 60" aria-hidden="true">${BLOCKS[q.id]}</svg>
      <b>${q.name}${isOpen(i) ? `<span class="stars" role="img" aria-label="${plural(stars, 'star')} of 3">${starText(stars)}</span>` : ''}</b><span class="text">${text}</span></button></li>`;
  }).join('');
}
async function ask(title, text, yes) {
  $('askTitle').textContent = title;
  $('askText').textContent = text;
  $('askYes').textContent = yes;
  $('askBox').returnValue = 'no';
  $('askBox').showModal();
  await new Promise(done => $('askBox').addEventListener('close', done, { once: true }));
  return $('askBox').returnValue === 'yes';
}
$('quilts').onclick = async e => {
  const button = e.target.closest('[data-quilt]');
  if (!button) return;
  if (save.run?.wave && !(await ask('Start a new night?', `Your night on ${QUILTS.find(q => q.id === save.run.quilt).name} is at wave ${save.run.wave}. Starting again gives it up.`, 'Start a new night'))) return;
  begin(Number(button.dataset.quilt));
};
$('carryOn').onclick = carryOn;
$('openHelp').onclick = $('menuHelp').onclick = () => $('helpBox').showModal();
$('elements').innerHTML = Object.entries(ELEMENTS).map(([id, e]) => `<li>${icon(id)}<span><b>${e.name}</b> does double to ${kindName(e.beats)} and half to ${kindName(e.poor)}.</span></li>`).join('');

function openMenu() {
  if (paused() || game.over) return;
  $('menuText').textContent = game.out.length ? 'The night is saved between waves, so leaving now goes back to the start of this one.' : 'This night is saved. You can leave and carry on later.';
  $('menuBox').showModal();
}
$('menu').onclick = openMenu;
$('resume').onclick = () => $('menuBox').close();
$('toTitle').onclick = toTitle;
$('giveUp').onclick = async () => {
  if (!(await ask('Give up this night?', 'Everything on this quilt goes back in the toy box. Stars and records stay.', 'Give up'))) return;
  save.run = null;
  store();
  toTitle();
};
function toggleSound() {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  sound.start();
  store();
  drawSound();
}
function drawSound() {
  for (const button of document.querySelectorAll('[data-sound]')) button.textContent = save.sound ? 'Sound on' : 'Sound off';
}
for (const button of document.querySelectorAll('[data-sound]')) button.onclick = toggleSound;

function finish() {
  const won = game.over === 'won';
  const { id, name } = game.map;
  const record = game.endless && game.wave > (save.best[id] || LAST_WAVE);
  save.best[id] = Math.max(save.best[id] || 0, game.wave);
  if (won) save.stars[id] = Math.max(save.stars[id] || 0, game.stars);
  save.run = null;
  store();
  letGo();
  $('endStars').hidden = !won;
  $('endStars').textContent = starText(won ? game.stars : 0);
  $('endStars').setAttribute('aria-label', `${plural(game.stars, 'star')} of 3`);
  $('endTitle').textContent = won ? 'Good morning' : 'Wide awake';
  const after = QUILTS[game.quilt + 1];
  $('endText').textContent = won
    ? `The sleeper made it to 6 am on ${name}.${game.stars < 3 ? ` Keep ${STARS[game.stars]} winks for the next star.` : ''}`
    : game.endless
      ? `The lie-in ended at wave ${game.wave}.${record ? ' That is your record.' : ''}`
      : `The dreams got through at ${hourOf(game.wave - 1)}, in wave ${game.wave} of ${LAST_WAVE}.`;
  $('endList').innerHTML = [['Winks left', game.winks], ['Dreams popped', game.popped.toLocaleString()], ['Things out', game.towers.length]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('endNext').hidden = !won || !after;
  if (after) $('endNext').textContent = `Next quilt: ${after.name}`;
  $('endMore').hidden = !won;
  $('endAgain').className = won && after ? 'plain' : 'go';
  const ended = game;
  setTimeout(() => game === ended && screen === 'play' && !$('endBox').open && $('endBox').showModal(), world.still ? 300 : 1800);
}
$('endBox').addEventListener('cancel', e => e.preventDefault()); // it needs an answer
$('endNext').onclick = () => begin(game.quilt + 1);
$('endAgain').onclick = () => begin(game.quilt);
$('endTitleButton').onclick = toTitle;
$('endMore').onclick = () => {
  $('endBox').close();
  game.sleepIn();
  keepRun();
};

// ---------------------------------------------------------------- messages

let toastTimer = 0;
function toast(text, time = 2600) {
  clearTimeout(toastTimer);
  if (text) $('toast').textContent = text;
  $('toast').classList.toggle('on', !!text);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), time);
}
function setCard(id) {
  card = id;
  $('card').hidden = !id;
  if (!id) return;
  const foe = FOES[id];
  $('cardPic').src = pictures[`foe ${id}`];
  $('cardName').textContent = foe.name;
  const kind = foe.shifts ? '' : foe.kind ? `${kindName(foe.kind)}: ${icon(KINDS[foe.kind].weakTo)} ${ELEMENTS[KINDS[foe.kind].weakTo].name} does double, ${ELEMENTS[KINDS[foe.kind].resists].name} only half. ` : '';
  $('cardText').innerHTML = kind + foe.text;
}
// Before a wave, shows the first dream in it that this player has not met.
function introduce() {
  if (!game.canStart) return;
  const fresh = waveGroups(game.wave + 1).map(([id]) => id).find(id => !save.seen.includes(id));
  if (fresh) setCard(fresh);
}

function hear() {
  const live = screen === 'play';
  for (const e of game.events) {
    world.react(e);
    if (!live) continue;
    sound.react(e);
    if (e.type === 'wave') {
      for (const [id] of waveGroups(e.n)) if (!save.seen.includes(id)) save.seen.push(id);
      if (e.n === LAST_WAVE) toast('The last wave. Hold on until morning.', 3500);
    }
    if (e.type === 'early') toast(`Early start: ${plural(e.pay, 'button')} extra.`);
    if (e.type === 'cleared' && !game.over) {
      toast(`Wave ${e.n} cleared: ${plural(e.pay, 'button')}${e.interest ? ` and ${e.interest} interest` : ''}.`);
      const arrived = game.map.drip && SHOP.find(s => s.from > 1 && s.from === e.n + 1);
      if (arrived) toast(`New in the toy box: ${FORMS[arrived.form].name}.`, 5000);
      if (!game.out.length) {
        keepRun();
        introduce();
      }
    }
    if (e.type === 'won' || e.type === 'lost') finish();
  }
  game.events.length = 0;
}

// ---------------------------------------------------------------- the bar and the dock

const drawn = {}; // last value written to each element, so unchanged ones are left alone
function write(id, value, apply = (el, v) => (el.textContent = v)) {
  if (drawn[id] === value) return;
  drawn[id] = value;
  apply($(id), value);
}
const html = (el, v) => (el.innerHTML = v);
const cost = form => `<span class="cost">${FORMS[form].elements.map(icon).join('')}${FORMS[form].cost}</span>`;

function drawBar() {
  write('winks', String(game.winks));
  $('winksBox').classList.toggle('hurt', game.winks <= 10);
  write('buttons', game.buttons.toLocaleString());
  write('hour', game.endless ? 'Sleeping in' : hourOf(Math.max(0, game.wave - (game.out.length ? 1 : 0))));
  write('wave', game.endless ? `Wave ${game.wave}` : game.wave ? `Wave ${game.wave} of ${LAST_WAVE}` : `${LAST_WAVE} waves until morning`);
  const boss = game.foes.filter(f => FOES[f.type].boss).sort((a, b) => b.d - a.d)[0];
  write('boss', !boss, (el, v) => (el.hidden = v));
  if (boss) {
    write('bossName', FOES[boss.type].name);
    write('bossKind', `${kindName(boss.kind)}, weak to ${icon(KINDS[boss.kind].weakTo)} ${ELEMENTS[KINDS[boss.kind].weakTo].name}`, html);
    write('bossBar', Math.round((boss.hp / boss.maxHp) * 200) / 200, (el, v) => (el.style.transform = `scaleX(${v})`));
  }
}
function describe(form) {
  const f = FORMS[form];
  const element = f.elements[0];
  return `<b>${f.name}.</b> ${f.text}${element ? ` ${icon(element)} Double to ${KINDS[ELEMENTS[element].beats].name}, half to ${KINDS[ELEMENTS[element].poor].name}.` : ''}`;
}
function drawDock() {
  // Redrawn only when something in it has changed, so that presses and focus are not lost.
  const can = form => (game.buttons >= FORMS[form].cost ? 1 : 0);
  const now = [
    game.wave, game.canStart, game.out.length, armed, spotAt?.c, spotAt?.r, chosen?.id, chosen?.form, chosen?.aim, chosen?.fresh, save.speed, game.over, game.towers.length,
    chosen && Math.floor(game.time), ...SHOP.map(s => can(s.form)), ...(chosen ? FORMS[chosen.form].next.map(can) : []),
  ].join();
  if (now === panel) return;
  panel = now;

  const next = game.wave + 1;
  const more = game.endless || next <= LAST_WAVE;
  write('nextTitle', more ? `Next: wave ${next}` : 'No more waves tonight');
  write('chips', !more ? '' : waveGroups(next).map(([id, n]) => {
    const { kind, name } = FOES[id];
    return `<li><button data-foe="${id}" title="${name}${kind ? `, weak to ${ELEMENTS[KINDS[kind].weakTo].name}` : ''}"><img src="${pictures[`foe ${id}`]}" alt="${name}">${n}${kind && id !== 'mare' ? icon(KINDS[kind].weakTo) : ''}</button></li>`;
  }).join(''), html);

  $('shopBox').hidden = !!chosen;
  $('thing').hidden = !chosen;
  if (chosen) drawThing();
  else {
    let info = 'Tap something on the quilt to improve or sell it.';
    if (armed) info = describe(armed);
    else if (spotAt) info = 'Now pick what to put on that patch.';
    else if (!game.towers.length) info = '<b>Pick a Pincushion</b>, then a patch beside the path.';
    else if (!game.wave) info = 'Add another if you like, then start the first wave.';
    write('info', `<span>${info}</span>`, html);
    write('shop', SHOP.map(({ form, from }) => {
      if (!game.available(form)) return `<button class="thing-card" disabled><img src="${pictures[form]}" alt=""><b>${FORMS[form].name}</b><span class="cost">Wave ${from}</span></button>`;
      return `<button class="thing-card ${armed === form ? 'on' : can(form) ? '' : 'poor'}" data-form="${form}" aria-pressed="${armed === form}"><img src="${pictures[form]}" alt=""><b>${FORMS[form].name}</b>${cost(form)}</button>`;
    }).join(''), keepFocus);
  }
  const early = game.out.length > 0;
  write('start', !more ? 'Hold on until morning' : !game.canStart ? 'Wave on its way' : `Start wave ${next}${early ? `<small>+${EARLY_PAY(game.wave)} for starting early</small>` : ''}`, html);
  $('start').disabled = !game.canStart;
  write('speed', `Speed ${save.speed}×`);
}
// Replaces a row of buttons without dropping the keyboard focus.
function keepFocus(el, v) {
  const form = el.contains(document.activeElement) && document.activeElement.dataset.form;
  el.innerHTML = v;
  if (form) el.querySelector(`[data-form="${form}"]`)?.focus();
}
function drawThing() {
  const form = FORMS[chosen.form];
  write('thingName', form.name);
  const damage = Math.round(chosen.dealt);
  write('thingStats', `${form.elements.map(id => icon(id)).join('')} ${form.puddle ? `${Math.round(form.puddle.dps)} a second in puddles` : `${Math.round(form.dmg)} damage${form.shots > 1 ? ` × ${form.shots}` : ''}`}<span class="more">, reach ${form.range.toFixed(1)}. ${plural(chosen.popped, 'dream')} popped, ${damage.toLocaleString()} done.</span>`, html);
  write('upgrades', form.next.map(id => {
    const f = FORMS[id];
    const lacks = game.missing(chosen, id);
    const off = lacks || game.buttons < f.cost;
    return `<button class="thing-card ${off ? 'poor' : ''}" data-form="${id}"><img src="${pictures[f.look]}" alt=""><b>${f.name}</b><small>${lacks ? `Needs ${ELEMENTS[lacks].name} from something else on the quilt.` : f.text}</small>${cost(id)}</button>`;
  }).join('') || '<p>Nothing left to improve. It will be handed down for generations.</p>', keepFocus);
  const aims = aimsOf(chosen);
  $('aim').hidden = !aims.length;
  write('aim', `Aim: ${AIMS[chosen.aim]}`);
  write('sell', `${chosen.fresh ? 'Return' : 'Sell'} for ${game.sellPrice(chosen)}`);
}

// ---------------------------------------------------------------- main loop

let lastTime = performance.now();
let owed = 0; // game time not yet stepped
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = limit((now - lastTime) / 1000, 0, 0.1);
  lastTime = now;
  tick(dt);
}
function tick(dt) {
  const live = screen === 'play';
  const moving = live ? !paused() && !game.over : !world.still;
  if (moving) {
    owed += dt * (live ? save.speed : 1);
    for (; owed >= TICK; owed -= TICK) game.step();
    if (!live) {
      game.winks = WINKS;
      if (game.over || game.wave > 18) game = demo(game.quilt);
      if (!game.out.length) game.startWave();
    }
  }
  hear();
  const marks = {};
  if (live && !game.over) {
    if (chosen) marks.tower = chosen;
    else if (armed) {
      marks.form = armed;
      marks.patch = hover;
      marks.bad = !!hover && (!game.open(hover.c, hover.r) || game.buttons < FORMS[armed].cost);
    } else marks.patch = spotAt || (hover && (game.open(hover.c, hover.r) || game.towerAt(hover.c, hover.r)) ? hover : null);
  }
  world.draw(game, moving ? owed / TICK : 1, paused() ? 0 : dt, marks);
  if (live) {
    drawBar();
    drawDock();
  }
}
new ResizeObserver(() => world.resize()).observe($('stage'));

drawSound();
toTitle();
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  play: () => screen === 'play' && !paused(),
  x: ['Space', 'Start the wave'],
  y: ['KeyF', 'Speed'],
  lb: ['KeyT', 'What it aims at'],
  rb: ['KeyX', 'Give it back'],
  b: ['Escape', 'Put down'],
  start: ['KeyP', 'Menu'],
});
