// Input, panels, dialogs, saving, time away and the main loop.

const TAB = Math.random().toString(36).slice(2);
const OPENED = Date.now();
const slot = new SaveSlot('last-one-spinning-save');
const sound = new Sound();
const arena = new Arena($('bowl'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
let sim = null;
let stopped = false;

// ---------------------------------------------------------------- words and numbers

const UNITS = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc', 'no', 'dc'];
function short(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9));
  const v = n / 1000 ** e;
  if (v >= 1000) return n.toExponential(1).replace('e+', 'e');
  return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)}${UNITS[e]}`;
}
const duration = s => (s < 90 ? `${Math.round(s)} seconds` : s < 5400 ? `${Math.round(s / 60)} minutes` : `${(s / 3600).toFixed(1).replace('.0', '')} hours`);
const possessive = name => (name === 'you' ? 'Your' : `${name[0].toUpperCase()}${name.slice(1)}’s`);

function note(title, text = '', top = null, seconds = 6) {
  const li = element('li', {}, ...(top ? [element('img', { src: picture(top), alt: '' })] : []), element('div', {}, element('b', {}, title), text));
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), seconds * 1000);
}
const open = id => {
  letGo();
  if (!$(id).open) $(id).showModal();
};

// ---------------------------------------------------------------- what happened

let freeze = 0; // a hard hit stops time for a moment
function hear() {
  const events = sim.events;
  sim.events = [];
  for (const e of events) {
    arena.happen(e, sim);
    if (e.type === 'lunge') sound.play('lunge', e.t === sim.me);
    else if (e.type === 'won' || e.type === 'lost') {
      sound.play(e.type, e.top || isChampion(e.round));
      $('result').replaceChildren(e.type === 'won' ? 'Last one spinning!' : 'Knocked out', element('small', {}, `+${short(e.paid)} marbles`));
      if (e.top) {
        note(`You won ${TOPS[e.top].name}`, `${TOPS[e.top].text}. Wind it up on the shelf, or send it into the bowl.`, e.top, 9);
        save();
      }
      if (e.end) setTimeout(() => open('endBox'), 1200);
    } else {
      sound.play(e.type, e);
      if (e.type === 'hit' && e.hard && !still.matches) freeze = 0.05;
    }
  }
}

// ---------------------------------------------------------------- steering

let pointer = null; // where a hand points, on the page. `left` is how long a mouse that lies still counts.
const MOUSE_REST = 2.5;
const pressed = new Set();
const KEYS = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
const TABS = { q: 'parts', e: 'shelf', r: 'heirlooms' };
function letGo() {
  pointer = null;
  pressed.clear();
  if (sim) sim.push = null;
}
function steer(dt) {
  if (pressed.size) {
    pointer = null; // a mouse left lying on the bowl must not pull against the keys
    let x = 0;
    let y = 0;
    for (const k of pressed) {
      x += KEYS[k][0];
      y += KEYS[k][1];
    }
    sim.push = x || y ? { x, y } : null;
  } else if (pointer && (pointer.left -= dt) > 0) {
    const to = arena.toBowl(pointer.x, pointer.y);
    sim.push = { x: (to.x - sim.me.x) * 5, y: (to.y - sim.me.y) * 5 };
  } else sim.push = null;
}
const press = () => {
  if (dialogOpen() || stopped) return;
  sim.press();
  hear();
};
$('bowl').addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) press();
    return;
  }
  if (sim.phase === 'ready') return press();
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, left: Infinity, since: performance.now() };
  try {
    $('bowl').setPointerCapture(e.pointerId);
  } catch {
    // The finger has already gone.
  }
});
$('bowl').addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, left: MOUSE_REST };
  else if (pointer?.id === e.pointerId) Object.assign(pointer, { x: e.clientX, y: e.clientY });
});
const letUp = e => {
  if (pointer?.id !== e.pointerId) return;
  const tap = e.type === 'pointerup' && performance.now() - pointer.since < 220;
  pointer = null;
  if (tap) press();
};
$('bowl').addEventListener('pointerup', e => e.pointerType !== 'mouse' && letUp(e));
$('bowl').addEventListener('pointerleave', letUp);
$('bowl').addEventListener('pointercancel', letUp);
$('bowl').addEventListener('contextmenu', e => e.preventDefault());
$('press').onclick = press;

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const key = e.key.toLowerCase();
  const digit = /^Digit([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(key) ? key : null);
  if (KEYS[key]) {
    e.preventDefault();
    pressed.add(key);
    document.activeElement?.blur(); // so that Space launches and lunges
  } else if (key === ' ' && (!document.activeElement || document.activeElement === document.body)) {
    e.preventDefault();
    if (!e.repeat) press();
  } else if (digit && e.shiftKey) choose(TOP_IDS[digit - 1]);
  else if (digit) {
    const row = Object.values(rows[tab])[digit - 1];
    if (row && !row.line.hidden) row.buy();
  } else if (key === ',' || key === '<') turn(-1);
  else if (key === '.' || key === '>') turn(1);
  else if (e.repeat) return;
  else if (TABS[key]) show(TABS[key]);
  else if (key === 'b') setAmount(AMOUNTS[(AMOUNTS.indexOf(amount) + 1) % AMOUNTS.length]);
  else if (key === 'c') $('climb').click();
  else if (key === 'h') askHand();
  else if (key === 'm') setSound(!sound.on);
});
addEventListener('keyup', e => pressed.delete(e.key.toLowerCase()));
addEventListener('blur', letGo);
// A button pressed with the mouse gives the focus back, so that Space works the top.
document.addEventListener('click', e => {
  if (e.detail && !dialogOpen()) document.activeElement?.blur();
});

function turn(by) {
  sim.goTo(sim.round + by);
  refresh();
}
$('back').onclick = () => turn(-1);
$('on').onclick = () => turn(1);
$('climb').onclick = () => {
  sim.setClimb(!sim.climb);
  refresh();
};

// ---------------------------------------------------------------- the shop

const AMOUNTS = ['1', '10', 'Most'];
let tab = 'parts';
let amount = '1';
const rows = { parts: {}, shelf: {}, heirlooms: {} };
const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
// A row is never rebuilt or really disabled, so it keeps the keyboard focus.
function row(kind, id, number, name) {
  const b = element('button', { className: 'buy' });
  const count = element('small');
  const text = element('span', { className: 'what' });
  const price = element('div');
  const extra = element('small');
  const key = element('span', { className: 'key' });
  if (kind === 'shelf') {
    key.classList.add('pic');
    key.style.backgroundImage = `url(${picture(id)})`;
    key.append(element('small', {}, String(number)));
  } else {
    key.textContent = number;
    key.style.setProperty('--marble', ['#c9302c', '#1f6cb8', '#2b8547', '#a86a00', '#8340b0', '#c23b7d', '#0f7f86', '#a5482a', '#4a55c7'][number - 1]);
  }
  b.append(key, element('div', {}, element('b', {}, name, count), text), element('div', { className: 'cost' }, price, extra));
  const line = element('div', { className: 'line' }, b);
  const r = { line, b, count, text, price, extra };
  r.buy = () => {
    if (!sim.buy(kind, id, kind === 'heirlooms' ? 1 : howMany())) return;
    sound.play('buy');
    refresh();
    if (kind === 'heirlooms') save();
  };
  b.onclick = r.buy;
  if (kind === 'shelf') {
    r.fight = element('button', { className: 'fight' });
    r.fight.onclick = () => choose(id);
    line.append(r.fight);
  }
  rows[kind][id] = r;
  return line;
}
const howMany = () => (amount === 'Most' ? Infinity : Number(amount));
Object.keys(PARTS).forEach((k, i) => $('parts').append(row('parts', k, i + 1, PARTS[k].name)));
const partsHint = element('p', { className: 'hint' });
$('parts').append(partsHint);
const shelfHint = element('p', { className: 'hint' });
$('shelf').append(shelfHint);
TOP_IDS.forEach((k, i) => $('shelf').append(row('shelf', k, i + 1, TOPS[k].name)));
const handGo = element('button', { className: 'go' }, 'Hand them down');
const handTitle = element('b');
const handSays = element('p');
handGo.onclick = askHand;
$('heirlooms').append(element('div', { className: 'hand' }, handTitle, handSays, handGo));
const storiesHint = element('p', { className: 'hint' });
$('heirlooms').append(storiesHint);
Object.keys(HEIRLOOMS).forEach((k, i) => $('heirlooms').append(row('heirlooms', k, i + 1, HEIRLOOMS[k].name)));

function setAmount(a) {
  amount = a;
  refresh();
}
function show(name) {
  tab = name;
  refresh();
}
for (const b of document.querySelectorAll('[data-amount]')) b.onclick = () => setAmount(b.dataset.amount);
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => show(b.dataset.open);
function choose(id) {
  if (!sim.choose(id)) return;
  sound.play('buy');
  if (sim.phase !== 'ready') note(`${TOPS[id].name} is next`, 'It goes in after this fight.', id, 3);
  refresh();
}

// `now` is what a part does at its present level.
const partNow = {
  ring: () => `${short(sim.fx.atk)} a hit`,
  cord: () => `${short(sim.fx.spin)} spin`,
  weight: () => `×${short(sim.fx.guard)}`,
  grip: () => `lunges every ${sim.fx.wait.toFixed(1)} s`,
  tip: () => `${(100 * sim.fx.decay).toFixed(1)}% a second`,
  polish: () => `×${short(sim.fx.pay)} pay`,
};
function refreshRow(kind, id, count, text) {
  const r = rows[kind][id];
  const { n, cost } = sim.price(kind, id, kind === 'heirlooms' ? 1 : howMany());
  const can = n > 0 && cost <= (kind === 'heirlooms' ? sim.stories : sim.marbles);
  r.b.setAttribute('aria-disabled', !can);
  set(r.count, count ? String(count) : '');
  set(r.text, text);
  set(r.price, n ? short(Math.ceil(cost)) : 'Best');
  set(r.extra, n > 1 ? `for ${n}` : '');
  return n > 0 && sim.price(kind, id).cost <= (kind === 'heirlooms' ? sim.stories : sim.marbles);
}
function refreshShop() {
  const can = { parts: false, shelf: false, heirlooms: false };
  for (const k in PARTS) can.parts = refreshRow('parts', k, sim.parts[k], `${PARTS[k].text}. Now ${partNow[k]()}`) || can.parts;
  set(partsHint, sim.fx.shelf || sim.stats.wins > 8 ? '' : 'Marbles come from hitting other tops, and more of them from winning.');
  for (const k of TOP_IDS) {
    const r = rows.shelf[k];
    const has = sim.owned.includes(k);
    r.line.hidden = !has;
    if (!has) continue;
    const n = sim.shelf[k];
    const each = sim.fx.each[k];
    can.shelf = refreshRow('shelf', k, n, `${TOPS[k].text}. ${n ? `Earns ${short(each * n)} a second, double at ${(Math.floor(n / SHELF_DOUBLE) + 1) * SHELF_DOUBLE}` : `One wind earns ${short(each)} a second`}`) || can.shelf;
    const mine = sim.fighter === k;
    r.fight.setAttribute('aria-pressed', mine);
    r.fight.setAttribute('aria-label', mine ? `${TOPS[k].name} is in the bowl` : `Send ${TOPS[k].name} into the bowl`);
    set(r.fight, mine ? 'In the bowl' : 'Send in');
  }
  const next = TOP_IDS.find(k => !sim.owned.includes(k));
  set(shelfHint, next ? `Tops on the shelf earn marbles once wound up, also while you are away. Beat the champion in round ${TOP_IDS.indexOf(next) * ROUNDS} for another.` : 'Tops on the shelf earn marbles once wound up, also while you are away. You have them all.');
  const gain = sim.storiesFor;
  set(handTitle, `${sim.heir.name}, ${sim.heir.year}`);
  set(handSays, gain ? `Hand your tops down to somebody new, with ${plural(gain, 'story', 'stories')} to tell. Every round further makes more of them.` : `Win round ${MIN_HAND_DOWN} and you can hand your tops down to somebody new, with stories to tell. Stories buy heirlooms.`);
  handGo.setAttribute('aria-disabled', !gain);
  set(storiesHint, `${sim.stories === 1 ? 'One story' : `${short(sim.stories)} stories`} to spend. Heirlooms are kept for good.`);
  for (const k in HEIRLOOMS) can.heirlooms = refreshRow('heirlooms', k, sim.heirlooms[k], HEIRLOOMS[k].text) || can.heirlooms;
  for (const b of document.querySelectorAll('[data-open]')) {
    b.setAttribute('aria-pressed', b.dataset.open === tab);
    b.classList.toggle('can', b.dataset.open !== tab && can[b.dataset.open]);
  }
  for (const b of document.querySelectorAll('[data-amount]')) b.setAttribute('aria-pressed', b.dataset.amount === amount);
  $('side').dataset.tab = tab;
}

// ---------------------------------------------------------------- the rest of the page

const pips = Array.from({ length: ROUNDS }, () => element('i'));
$('pips').append(...pips);
function refresh() {
  write('marbles', short(sim.marbles));
  write('income', sim.fx.shelf ? `+${short(sim.fx.shelf)} a second` : 'marbles');
  // During a fight sim.round is already where the next one will be.
  const { round } = sim;
  const bowl = bowlOf(round);
  const first = Math.floor((round - 1) / ROUNDS) * ROUNDS;
  write('bowlName', bowl.name);
  write('roundText', `Round ${round}${isChampion(round) ? ', champion' : ''}`);
  pips.forEach((p, i) => (p.className = first + i + 1 === round ? 'now' : first + i + 1 <= sim.best ? 'done' : ''));
  $('back').setAttribute('aria-disabled', round <= 1);
  $('on').setAttribute('aria-disabled', round > sim.best);
  $('climb').setAttribute('aria-pressed', sim.climb);
  $('climb').title = sim.climb ? 'Goes to the next round after a win' : 'Stays in this round';
  write('cardOwner', isChampion(sim.fightRound) ? `${possessive(sim.line.owner)} ${sim.line.title}` : `${sim.line.owner}, with ${sim.line.title}`);
  write('cardWhere', isChampion(sim.fightRound) ? '' : `${sim.bowl.where}. `);
  write('cardText', isChampion(sim.fightRound) ? TOPS[sim.bowl.champion].text : sim.bowl.trait);
  refreshShop();
}
function tipText() {
  const touch = coarse.matches;
  const { fights, wins } = sim.stats;
  if (!fights) return touch ? 'Tap when the cord is pulled right out' : 'Press Space when the cord is pulled right out';
  if (sim.phase === 'fight' && fights < 4) return touch ? 'Hold a finger where it should go. Tap to lunge' : 'Space lunges. Steer with the arrow keys or the mouse';
  if (sim.phase !== 'fight' && wins < 4 && !sim.parts.ring && sim.marbles >= PARTS.ring.cost) return touch ? 'Buy a part for your top' : 'Buy a part: press 1 to 6';
  if (sim.phase === 'ready' && sim.patience) return `Trying round ${sim.best + 1} again after ${plural(sim.patience, 'win')}`;
  return '';
}
function refreshPress() {
  const ready = sim.phase === 'ready';
  const share = ready ? sim.meterAt : sim.phase === 'fight' ? 1 - sim.me.ready / Math.max(sim.me.ready, sim.me.wait, 0.8) : 0;
  $('pressFill').style.transform = `scaleX(${share})`;
  $('pressMark').hidden = !ready;
  $('press').classList.toggle('full', ready ? share >= PERFECT : share >= 1);
  write('pressText', ready ? 'Launch' : 'Lunge');
  if (sim.phase !== 'over' && $('result').firstChild) $('result').replaceChildren();
  write('tip', tipText());
}

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('menu').onclick = () => open('menuBox');
const swap = (from, to) => {
  $(from).close();
  open(to);
};
$('helpOpen').onclick = () => swap('menuBox', 'helpBox');
$('statsOpen').onclick = () => {
  const s = sim.stats;
  $('statsList').replaceChildren(...[
    ['Furthest round won', sim.record], ['Tops won', `${sim.owned.length} of ${TOP_IDS.length}`], ['Times handed down', sim.gen], ['Fights won', `${short(s.wins)} of ${short(s.fights)}`], ['Hits', short(s.hits)],
    ['Perfect launches', short(s.perfects)], ['Knocked over the rim', short(s.ringOuts)], ['Marbles won', short(s.marbles)], ['Time by the bowl', duration(s.time)],
  ].map(([name, value]) => element('tr', {}, element('td', {}, name), element('td', {}, String(value)))));
  swap('menuBox', 'statsBox');
};
function askHand() {
  const gain = sim.storiesFor;
  if (!gain) return;
  const next = { name: HEIRS[(sim.gen + 1) % HEIRS.length], year: sim.heir.year + 25 };
  write('handText', `${next.name} finds the box in the attic in ${next.year}. You tell ${plural(gain, 'story', 'stories')}. All your tops and heirlooms stay, but marbles, parts and winding are lost, and it starts again from the ${sim.heirlooms.way ? 'round you know the way to' : 'saucer'}.`);
  open('handBox');
}
$('handGo').onclick = () => {
  $('handBox').close();
  if (!sim.handDown()) return;
  arena.clear();
  hear();
  note(`${sim.heir.name}, ${sim.heir.year}`, 'Spend your stories in the attic. Then get spinning.', sim.fighter, 8);
  show('heirlooms');
  save();
};
const showSound = () => write('sound', sound.on ? 'Sound is on' : 'Sound is off');
function setSound(on) {
  sim.settings.sound = on;
  sound.setOn(on);
  showSound();
  save();
}
$('sound').onclick = () => setSound(!sound.on);
let sure = false;
$('keepOpen').onclick = () => {
  $('keepText').value = btoa(JSON.stringify(sim.save()));
  write('keepSays', '');
  sure = false;
  write('keepReset', 'Start over');
  swap('menuBox', 'keepBox');
};
$('keepText').onfocus = () => $('keepText').select();
$('keepLoad').onclick = () => {
  let next;
  try {
    next = new Sim(JSON.parse(atob($('keepText').value.trim())));
  } catch {
    write('keepSays', 'That is not a save of this game. Nothing has changed.');
    return;
  }
  use(next);
  save();
  $('keepBox').close();
  note('Loaded');
};
$('keepReset').onclick = () => {
  if (!sure) {
    sure = true;
    write('keepReset', 'Really lose everything?');
    return;
  }
  use(new Sim());
  save();
  $('keepBox').close();
};

// ---------------------------------------------------------------- saving

let lastSeen = Date.now();
function save() {
  if (stopped || !sim) return;
  slot.write({ saved: Date.now(), tab: TAB, state: sim.save() });
}
function use(next) {
  sim = next;
  sound.on = sim.settings.sound;
  if (sound.ctx) sound.setOn(sound.on);
  showSound();
  letGo();
  arena.clear();
  tab = 'parts';
  lastSeen = Date.now();
  refresh();
}
function start() {
  const stored = slot.read();
  let next;
  if (stored) {
    try {
      next = new Sim(stored.state);
    } catch {
      slot.keepDamaged(stored);
    }
  }
  if (stored && !next) setTimeout(() => note('The save was damaged. A copy of it was kept.'));
  use(next ?? new Sim());
  if (next && Number.isFinite(stored.saved)) passTime((Date.now() - stored.saved) / 1000);
}
function passTime(seconds) {
  if (seconds < 5) return;
  const r = sim.catchUp(seconds);
  if (r.time < 120 || !r.marbles) return;
  write('awayText', `You were gone for ${duration(seconds)}. The tops on the shelf earned ${short(r.marbles)} marbles.${seconds > sim.fx.away ? ` They run down after ${Math.round(sim.fx.away / 3600)} hours.` : ''}`);
  if (!dialogOpen()) open('awayBox');
}
addEventListener('storage', e => {
  if (e.key !== slot.key || stopped) return;
  const other = slot.read();
  // A page saves as it is left, and that can arrive here after a reload. It is not another tab.
  if (!other || other.tab === TAB || !(other.saved > OPENED)) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  open('otherBox');
});
$('otherBox').onclose = () => {
  stopped = false;
  start();
  save();
};
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// ---------------------------------------------------------------- the loop

const STEP = 1 / 60;
let owed = 0;
let refreshIn = 0;
let saveIn = 10;
let clock = 0;
// Moves the game on by hand, for tests.
function advance(seconds) {
  owed += seconds;
  while (owed >= STEP) {
    owed -= STEP;
    sim.step(STEP);
  }
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a hidden page gets no frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) passTime(gap);
  clock += dt;
  // Fights wait while a dialog is open.
  if (!dialogOpen()) {
    steer(dt);
    if (freeze > 0) freeze -= dt;
    else advance(dt);
  }
  arena.calm = still.matches;
  arena.draw(sim, dt, clock);
  refreshPress();
  if ((refreshIn -= dt) <= 0) {
    refreshIn = 0.12;
    refresh();
  }
  if ((saveIn -= dt) <= 0) {
    saveIn = 10;
    save();
  }
}

sound.listen();
start();
runLoop(tick);

// ---- controller ----
usePad({
  left: ['wasd', 'Steer'],
  right: ['cursor', 'Move the cursor'],
  rt: ['press', 'Press what is under it'],
  a: ['Space', 'Launch and lunge'],
  y: ['KeyC', 'Climb'],
  lb: ['last #tabs [data-open]', 'Tab before'],
  rb: ['next #tabs [data-open]', 'Next tab'],
  b: null,
  start: ['#menu', 'Menu'],
});
