// The page: fingers, mouse and keys, dialogs, saving and the main loop.
const KEY = 'bee-line';
const slot = new SaveSlot(KEY);
const save = { version: 1, sound: true, best: {}, seen: [], journey: null };

// Lasting results: the better one counts, whichever tab it came from.
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
function takeResults(data) {
  for (const { id } of SEASONS) {
    const theirs = data.best?.[id], mine = save.best[id] ?? { stage: 0, score: 0, won: false };
    if (!theirs || typeof theirs !== 'object') continue;
    save.best[id] = {
      stage: Math.max(mine.stage, whole(theirs.stage, 0, 9999) ? theirs.stage : 0),
      score: Math.max(mine.score, whole(theirs.score, 0, 1e12) ? theirs.score : 0),
      won: mine.won || theirs.won === true,
    };
  }
  if (Array.isArray(data.seen)) save.seen = [...new Set([...save.seen, ...data.seen.filter(s => Object.hasOwn(HINTS, s))])];
}
// A journey is only taken if all of it makes sense.
function checkJourney(j) {
  if (!j || typeof j !== 'object') return null;
  const { stage, season, bees, honey, seed, score, fallen, tries, picks } = j, perks = {};
  if (!whole(stage, 1, 9999) || !whole(season, 0, 2) || !whole(bees, 1, MAX_BEES) || !(honey > 0 && honey <= JAR) || !whole(seed, 0, 4294967295)
    || !whole(score, 0, 1e12) || !whole(fallen, 0, 1e12) || !whole(tries, 0, 99)) return null;
  for (const p of PERKS) if (whole(j.perks?.[p.id], 1, p.max)) perks[p.id] = j.perks[p.id];
  return { stage, season, bees, honey, seed, score, fallen, tries, perks, picks: Array.isArray(picks) ? picks.filter(id => PERKS.some(p => p.id === id)) : [] };
}

const HINTS = {
  blossom: 'Bees sleep in the blossoms. Fly over to wake them',
  ant: 'Stay spread out! Ants that get past eat your honey',
  hedge: touchy => `${touchy ? 'Tap' : 'Click, or press Space,'} to form a line and slip through the gap`,
  hoop: 'Every bee that flies through brings a friend',
  beetle: 'Beetles wear armour. Only a line shoots through it',
  bud: 'Shoot the big buds open. Do not fly into them',
  wasp: 'A wasp takes aim before it dives. Move away!',
  web: 'Webs catch bees. Shoot them, or fly around',
  snail: 'A snail is slow and tough. Go around, or shoot it for a big hoop',
  toad: 'Move out of the red! When its throat swells, shoot',
  hornet: 'Form a line to slip through the row of stings',
  mower: 'Get to the grass that is not red!',
};
const stored = slot.read();
if (stored) {
  save.sound = stored.sound !== false;
  takeResults(stored);
  save.journey = checkJourney(stored.journey);
}
const store = () => slot.write(save, takeResults);

const sound = new Sound();
sound.on = save.sound;
sound.listen();

let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('game').hidden = true;
  $('noScene').hidden = false;
}

let flight, pilot = null, ending = 0, spare = 0, hint = '', hintLeft = 0;
const keys = new Set();

function begin(state, demo = false) {
  flight = new Flight(state);
  pilot = demo ? new Pilot(flight, 0.2) : null;
  ending = 0;
  hint = '';
  hintLeft = 0;
  eaten = 0;
  world.reset(flight);
  document.body.classList.toggle('demo', demo);
  $('pops').replaceChildren();
  if (!demo) shout(`${partOf(flight.stage) === partOf(flight.stage - 1) && flight.stage > 1 ? '' : `${PARTS[partOf(flight.stage)]}: `}Stage ${flight.stage}`);
}
const demo = () => begin({ stage: 2, bees: 40, seed: Math.floor(Math.random() * 1e9) }, true);

// ---- steering ----
const pad = $('pad');
const fingers = new Map();
const touchy = () => matchMedia('(pointer: coarse)').matches;
const canFly = () => !pilot && !flight.over && !dialogOpen();
const change = () => { if (canFly()) flight.change(); };
pad.addEventListener('pointerdown', e => {
  if (!canFly()) return;
  if (e.pointerType === 'mouse') {
    if (e.button === 0) change();
    return;
  }
  pad.setPointerCapture(e.pointerId);
  // A second finger changes shape at once.
  if (fingers.size) {
    change();
    for (const f of fingers.values()) f.far = 99; // lifting the first one is then not a tap
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 0, at: performance.now(), steers: !fingers.size });
});
pad.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    if (!canFly()) return;
    const to = world.under(e.clientX, e.clientY);
    flight.goalX = to.x;
    flight.goalZ = to.z;
    return;
  }
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX;
  f.y = e.clientY;
  f.far += Math.hypot(dx, dy);
  if (!f.steers || !canFly()) return;
  const scale = world.spot(flight.x + 1, HIGH, 0).x - world.spot(flight.x, HIGH, 0).x;
  const by = 1.45 / Math.max(8, scale);
  flight.goalX = Math.max(-EDGE, Math.min(EDGE, flight.goalX + dx * by));
  flight.goalZ = Math.max(AHEAD, Math.min(NEAR, flight.goalZ + dy * by * 1.2));
});
const lift = e => {
  const f = fingers.get(e.pointerId);
  if (!fingers.delete(e.pointerId)) return;
  if (e.type === 'pointerup' && f.steers && f.far < 12 && performance.now() - f.at < 260) change();
  if (f.steers && fingers.size) fingers.values().next().value.steers = true;
};
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, lift);
$('shape').addEventListener('pointerdown', e => {
  e.preventDefault();
  change();
});
// For keyboards and screen readers, which do not send a pointer.
$('shape').addEventListener('click', e => { if (!e.detail && !e.pointerType) change(); });

const MOVES = { a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1] };
addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  if (MOVES[key]) keys.add(key);
  else if (key === ' ') { if (!e.repeat) change(); }
  else if (key === 'escape' || key === 'p') pause();
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); fingers.clear(); });

// ---- what happens ----
function pop(text, x, z, kind = '') {
  const at = world.spot(x, 1.5, z), el = element('b', { className: kind }, text);
  el.style.left = `${at.x}px`;
  el.style.top = `${at.y}px`;
  el.addEventListener('animationend', () => el.remove());
  $('pops').append(el);
  while ($('pops').children.length > 9) $('pops').firstChild.remove();
}
function shout(text) {
  const el = element('strong', {}, text);
  el.addEventListener('animationend', () => el.remove());
  $('pops').append(el);
}
function happen(e) {
  world.happen(e, flight);
  if (pilot) return;
  sound.play(e.type, e);
  if (e.type === 'join' && e.n > 1) pop(`+${e.n}`, e.x, e.z);
  else if (e.type === 'raid') eaten += e.n;
  else if (e.type === 'boss') shout(e.name);
  else if (e.type === 'done' || e.type === 'lost') ending = flight.boss && e.type === 'done' ? 2 : 1.1;
}
// A row of ants gives one number, not one for each.
let eaten = 0, count = 0;
function tellRaid(dt) {
  count -= dt;
  if (count > 0 || !eaten) return;
  pop(`−${Math.max(1, Math.round(eaten))} honey`, 0, 3.5, 'bad');
  eaten = 0;
  count = 0.7;
}
// Something new is explained as it comes into range, once.
function teach(dt) {
  hintLeft -= dt;
  if (hintLeft > 0) return;
  hint = '';
  const near = t => t.z > -30 && t.z < -6;
  const kinds = [flight.boss?.in && flight.boss.id, ...flight.things.filter(near).map(t => t.type), ...flight.ants.filter(near).map(a => a.kind)];
  const fresh = kinds.find(k => k && !save.seen.includes(k));
  if (!fresh) return;
  save.seen.push(fresh);
  const text = HINTS[fresh];
  hint = typeof text === 'function' ? text(touchy()) : text;
  hintLeft = 4.2;
}

// ---- between stages ----
const CAUSES = { ant: 'Ants', beetle: 'Beetles', snail: 'A snail', wasp: 'Wasps', hedge: 'Hedges', web: 'Webs', bud: 'Buds', tongue: 'The toad', dive: 'The hornet', sting: 'Things that were thrown', mower: 'The lawnmower' };
const ADVICE = { ant: 'A cloud shoots wider.', beetle: 'Only a line shoots through armour.', snail: 'Fly around it.', wasp: 'Move once they stop to aim.', hedge: 'Form a line early and aim for the gap.', web: 'Shoot them, or fly around.', bud: 'Shoot them, or fly around.', tongue: 'Leave the red strip.', dive: 'Leave the red strips.', sting: 'A line fits between them.', mower: 'Go to the side that is not red.' };
function finish() {
  const { stage, season } = flight, { id, name } = SEASONS[season], won = flight.over === 'done';
  const best = save.best[id] ?? { stage: 0, score: 0, won: false }, record = flight.score > best.score;
  save.best[id] = { stage: Math.max(best.stage, won ? stage : stage - 1), score: Math.max(best.score, flight.score), won: best.won || (won && stage >= LAST) };
  if (won) {
    const old = save.journey;
    save.journey = { ...flight.next(), honey: Math.max(1, Math.min(JAR, flight.honey + 25)), tries: old.tries, picks: [] };
    save.journey.picks = offer(save.journey.perks, dice(hash(`bee-line perks ${flight.seed} ${stage}`))).map(p => p.id);
    store();
    if (stage === LAST) ended(`${name} is saved!`, `All nine stages, with ${plural(flight.bees.length, 'bee')} home. ${plural(flight.fallen, 'bee was', 'bees were')} lost on the way.`, record, 'Fly on, it gets harder', choose);
    else choose();
    return;
  }
  const { journey } = save, left = journey.tries;
  const cause = Object.entries(flight.causes).sort((a, b) => b[1] - a[1])[0];
  const why = flight.honey <= 0 ? 'Ants got past and emptied the honey jar. Spread out to stop wide rows.' : cause ? `${CAUSES[cause[0]]} took ${plural(cause[1], 'bee')}. ${ADVICE[cause[0]]}` : '';
  if (left > 0) {
    save.journey = { ...journey, tries: left >= 99 ? 99 : left - 1 };
    store();
    ended(`Lost on stage ${stage}`, why, false, left >= 99 ? 'Try this stage again' : `Try again (${left} left)`, () => begin(save.journey));
  } else {
    save.journey = null;
    store();
    ended(`The journey ends on stage ${stage}`, why, record, 'New journey', () => start(season));
  }
}
let after = null;
function ended(title, text, record, button, then) {
  write('endTitle', title);
  write('endText', text);
  write('endScore', `Score ${flight.score.toLocaleString()}${record ? ', your best so far!' : ''}`);
  write('again', button);
  after = then;
  $('end').showModal();
}
$('again').addEventListener('click', () => {
  $('end').close();
  after();
});
$('toHome').addEventListener('click', () => {
  $('end').close();
  home();
});
function choose() {
  const { journey } = save;
  if (!journey.picks.length) return begin(journey);
  write('pickTitle', `Stage ${journey.stage - 1} done!`);
  write('pickText', `${plural(journey.bees, 'bee')}, and ${Math.round(journey.honey)}% honey. Pick one to keep for this journey:`);
  $('perks').replaceChildren(...journey.picks.map(id => {
    const p = PERKS.find(q => q.id === id), had = journey.perks[id] ?? 0;
    const b = element('button', {}, element('b', {}, p.name), element('span', {}, p.tell), element('small', {}, had ? `You have ${had} of ${p.max}` : 'New'));
    b.addEventListener('click', () => {
      // A last tap from the flight is not a choice.
      if (performance.now() - shown < 500) return;
      $('pick').close();
      sound.play('pick');
      journey.perks = { ...journey.perks, [id]: had + 1 };
      journey.picks = [];
      store();
      begin(journey);
    });
    return b;
  }));
  const shown = performance.now();
  $('pick').showModal();
}
function start(season) {
  save.journey = { stage: 1, season, bees: SEASONS[season].start, honey: JAR, seed: Math.floor(Math.random() * 4294967296), score: 0, fallen: 0, perks: {}, picks: [], tries: SEASONS[season].tries };
  store();
  begin(save.journey);
}

// ---- the start ----
let wanted = 0;
function home() {
  demo();
  const { journey } = save;
  $('goOn').hidden = !journey;
  if (journey) write('goOn', `Go on: ${SEASONS[journey.season].name}, stage ${journey.stage}`);
  write('newTitle', journey ? 'Or start a new journey' : 'Pick a season');
  $('sure').hidden = true;
  $('seasons').replaceChildren(...SEASONS.map((s, i) => {
    const best = save.best[s.id];
    const b = element('button', { className: s.id }, element('b', {}, s.name), element('span', {}, s.tell), element('small', {}, best?.score ? `${best.won ? 'Saved! ' : ''}Best ${best.score.toLocaleString()}` : i ? `${plural(s.tries, 'extra try', 'extra tries')}` : 'Endless tries'));
    b.addEventListener('click', () => {
      wanted = i;
      if (!save.journey) return go();
      $('sure').hidden = false;
      $('yes').scrollIntoView({ block: 'nearest' });
    });
    return b;
  }));
  $('home').showModal();
}
const go = () => {
  $('home').close();
  start(wanted);
};
$('yes').addEventListener('click', go);
$('no').addEventListener('click', () => { $('sure').hidden = true; });
$('goOn').addEventListener('click', () => {
  $('home').close();
  choose();
});
// These need an answer. Browsers let a second Escape through all the same, so they open again.
for (const id of ['home', 'pick', 'end']) {
  $(id).addEventListener('cancel', e => e.preventDefault());
  $(id).addEventListener('close', () => { if ((pilot || flight.over) && !dialogOpen()) $(id).showModal(); });
}

function pause() {
  const flying = !pilot && !flight.over;
  write('menuTitle', flying ? 'Paused' : 'How to play');
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  $('leave').hidden = !flying;
  const mine = PERKS.filter(p => flying && flight.has(p.id));
  $('mine').replaceChildren(...(mine.length ? [element('h3', {}, 'Picked on this journey'), element('p', {}, mine.map(p => p.name + (flight.has(p.id) > 1 ? ` ×${flight.has(p.id)}` : '')).join(', '))] : []));
  if (!$('menu').open) $('menu').showModal();
}
$('pauseButton').addEventListener('click', pause);
$('menuButton').addEventListener('click', pause);
$('closeMenu').addEventListener('click', () => $('menu').close());
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
});
$('leave').addEventListener('click', () => {
  $('menu').close();
  home();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && !pilot && !flight.over && !dialogOpen()) pause(); });

// ---- the loop ----
const STEP = 1 / 60;
function tick(dt) {
  const still = dialogOpen() && !(pilot && !$('menu').open);
  if (!still) {
    if (keys.size && !pilot) {
      let x = 0, z = 0;
      for (const key of keys) { x += MOVES[key][0]; z += MOVES[key][1]; }
      flight.goalX = Math.max(-EDGE, Math.min(EDGE, flight.goalX + Math.sign(x) * 12 * dt));
      flight.goalZ = Math.max(AHEAD, Math.min(NEAR, flight.goalZ + Math.sign(z) * 8 * dt));
    }
    spare = Math.min(0.1, spare + dt);
    while (spare >= STEP) {
      spare -= STEP;
      pilot?.step(STEP);
      flight.step(STEP);
    }
    for (const e of flight.events) happen(e);
    flight.events.length = 0;
    if (!pilot && !flight.over) {
      teach(dt);
      tellRaid(dt);
      sound.tune(dt, !!flight.boss);
    }
  }
  world.draw(flight, still ? 0 : dt);
  if (!pilot) show();
  if (still || !flight.over) return;
  if (pilot) demo();
  else if (ending > 0 && (ending -= dt) <= 0) finish();
}
function show() {
  const { boss } = flight;
  $('bees').lastElementChild.textContent = flight.bees.length;
  const part = boss ? Math.max(0, boss.hp / boss.max) : flight.progress;
  const way = $('way');
  way.firstElementChild.style.transform = `scaleX(${part})`;
  way.lastElementChild.textContent = boss ? boss.name : `Stage ${flight.stage}`;
  way.classList.toggle('boss', !!boss);
  way.setAttribute('aria-valuenow', Math.round(part * 100));
  $('honey').firstElementChild.style.transform = `scaleX(${flight.honey / JAR})`;
  $('honey').setAttribute('aria-valuenow', Math.round(flight.honey));
  $('honey').classList.toggle('low', flight.honey < 30);
  const shape = $('shape');
  shape.classList.toggle('line', flight.line);
  shape.classList.toggle('ready', flight.rest <= 0);
  shape.lastElementChild.textContent = flight.line ? 'Line' : 'Cloud';
  write('say', flight.over ? '' : hint);
}
if (world) {
  addEventListener('resize', () => world.resize());
  world.resize();
  home();
  runLoop(tick);
}

// ---- controller ----
usePad({
  play: canFly,
  left: ['wasd', 'Fly'],
  right: null,
  a: ['Space', 'Change shape'],
  b: null,
  start: ['KeyP', 'Menu'],
});
