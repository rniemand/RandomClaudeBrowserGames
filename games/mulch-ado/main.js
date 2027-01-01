// The page: fingers, mouse and keys, buttons, dialogs, hints, saving and the main loop.
const KEY = 'mulch-ado';
const slot = new SaveSlot(KEY);
const stored = slot.read();
const save = { version: 1, at: 0, sound: stored?.sound !== false, digits: stored?.digits !== false, seen: [] };
const HINTS = {
  thump: 'Press and hold on the vegetables to thump them flat',
  sweep: 'Now drag over the flat ones, and sweep them into the blades before they rot',
  shop: 'That is enough mulch for an upgrade',
  ring: 'Ready for more? Ring the bell and hold the gate',
  gold: 'A golden marrow! Thump it, or sweep it in',
  jam: 'Too many at the blades. Hold some back: sweep them up the field',
  glow: 'It glows! Thump it, quick',
};
if (Array.isArray(stored?.seen)) save.seen = stored.seen.filter(s => Object.hasOwn(HINTS, s));

const sound = new Sound();
sound.on = save.sound;
sound.listen();

const play = { sim: new Sim(checkState(stored?.state)), on: true };
if (Number.isFinite(stored?.at)) save.at = stored.at;
let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('game').hidden = true;
  $('noScene').hidden = false;
}

// Two tabs with the same game would undo each other's progress, so the older one stops.
let begun = false;
function stopHere() {
  play.on = false;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('elsewhere').showModal();
}
function store() {
  if (!play.on || !begun) return;
  const there = slot.read();
  if (there && Number.isFinite(there.at) && there.at > save.at) return stopHere();
  save.at = Math.max(Date.now(), save.at + 1);
  slot.write({ ...save, state: play.sim.saved() });
}
addEventListener('storage', e => { if (e.key === KEY && begun && play.on && e.newValue) stopHere(); });
$('reload').addEventListener('click', () => location.reload());
addEventListener('pagehide', store);

// ---- where everything goes ----
function layout() {
  const w = innerWidth, h = innerHeight, side = panel.open && w >= h, sheet = panel.open && !side;
  const right = side ? $('panel').offsetWidth : 0, bar = $('bar').offsetHeight;
  document.body.style.setProperty('--side', `${right}px`);
  document.body.style.setProperty('--under', `${bar}px`);
  world.resize({ right, bottom: sheet ? $('panel').offsetHeight : Math.max(0, bar - (h < 480 ? 40 : 80)), top: h < 480 ? 20 : 60 });
  const ratio = Math.min(devicePixelRatio, 2), canvas = $('numbers');
  canvas.width = w * ratio;
  canvas.height = h * ratio;
}
// After buying or changing something.
function changed() {
  panel.draw();
  show();
  unsaved = Math.max(unsaved, 8);
}
let unsaved = 0;

// ---- the numbers that fly up ----
// Digits are drawn once and copied, which is much quicker than writing text.
const GLYPHS = '0123456789.KMBT+!', LOOKS = { crew: ['#ffffff', 15], you: ['#ffe27a', 23], pay: ['#a8f05a', 24], soft: ['#d8b8a0', 14] };
const sheets = {};
for (const [name, [color, size]] of Object.entries(LOOKS)) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), font = `800 ${size * 2}px 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif`;
  c.font = font;
  const widths = [...GLYPHS].map(g => Math.ceil(c.measureText(g).width));
  canvas.width = widths.reduce((a, b) => a + b + 12, 0);
  canvas.height = size * 3;
  Object.assign(c, { font, lineWidth: 8, lineJoin: 'round', strokeStyle: '#2a1830', fillStyle: color, textBaseline: 'middle' });
  let x = 0;
  const at = {};
  [...GLYPHS].forEach((g, i) => {
    c.strokeText(g, x + 6, canvas.height / 2);
    c.fillText(g, x + 6, canvas.height / 2);
    at[g] = [x, widths[i] + 12, widths[i]];
    x += widths[i] + 12;
  });
  sheets[name] = { canvas, at };
}
let digits = [], income = { sum: 0, x: 0, n: 0, wait: 0 };
function number(text, x, y, z, look) {
  if (!save.digits || digits.length > 70) return;
  const at = world.spot(x, y, z);
  digits.push({ text, x: at.x + (Math.random() - 0.5) * 14, y: at.y, look, t: 0 });
}
function drawNumbers(dt) {
  const canvas = $('numbers'), c = canvas.getContext('2d'), ratio = Math.min(devicePixelRatio, 2);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  if (!digits.length) return;
  c.scale(ratio, ratio);
  for (const d of digits) {
    d.t += dt;
    const { canvas: from, at } = sheets[d.look], size = 0.5 * Math.min(1, 0.5 + d.t * 6), high = from.height * size, wide = [...d.text].reduce((sum, g) => sum + (at[g]?.[2] ?? 0), 0) * size;
    c.globalAlpha = Math.min(1, (0.75 - d.t) * 4);
    if (c.globalAlpha <= 0 || d.t >= 0.75) continue;
    let x = d.x - wide / 2 - 6 * size;
    for (const g of d.text) {
      if (!at[g]) continue;
      const [sx, sw, step] = at[g];
      c.drawImage(from, sx, 0, sw, from.height, x, d.y - 34 * d.t - high / 2, sw * size, high);
      x += step * size;
    }
  }
  digits = digits.filter(d => d.t < 0.75);
}

// ---- hands ----
const pad = $('pad'), keys = new Set();
let finger = null;
const point = e => {
  const to = world.under(e.clientX, e.clientY);
  if (to) Object.assign(play.sim.hand, { toX: to.x, toZ: to.z });
};
pad.addEventListener('pointerdown', e => {
  if (finger !== null || (e.pointerType === 'mouse' && e.button)) return;
  finger = e.pointerId;
  pad.setPointerCapture(e.pointerId);
  point(e);
  // A finger lands anywhere. It must not sweep on its way there.
  const { hand } = play.sim;
  Object.assign(hand, { x: hand.toX, z: hand.toZ, down: true, flick: 0, speed: 0, beat: Math.min(hand.beat, 0.04) });
});
pad.addEventListener('pointermove', e => { if (e.pointerId === finger || (finger === null && e.pointerType === 'mouse')) point(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, e => {
  if (e.pointerId !== finger) return;
  finger = null;
  Object.assign(play.sim.hand, { down: keys.has(' '), flick: 0.45 });
});
const MOVES = { a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1] };
addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const onButton = e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible');
  if (key === ' ' && onButton) return;
  if (MOVES[key]) keys.add(key);
  else if (key === ' ') { keys.add(' '); play.sim.hand.down = true; }
  else if (e.repeat) return;
  else if (key >= '1' && key <= '4') trick(Object.keys(TRICKS)[key - 1]);
  else if (key === 'u') panel.open ? panel.hide() : panel.show();
  else if (key === 'b') ring();
  else if (key === 'escape') panel.open ? panel.hide() : menu();
  else if (key === 'p') menu();
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => {
  const key = e.key.toLowerCase();
  keys.delete(key);
  if (key === ' ' && finger === null) play.sim.hand.down = false;
});
function letGo() {
  keys.clear();
  finger = null;
  play.sim.hand.down = false;
}
addEventListener('blur', letGo);

// ---- buttons ----
const trick = id => play.sim.use(id);
$('tricks').replaceChildren(...Object.entries(TRICKS).map(([id, t]) => {
  const b = element('button', { title: t.tell }, element('i'), element('b', {}, t.name));
  b.dataset.id = id;
  b.addEventListener('pointerdown', e => { e.preventDefault(); trick(id); });
  b.addEventListener('click', e => { if (!e.detail && !e.pointerType) trick(id); });
  return b;
}));
$('shopButton').addEventListener('click', () => (panel.open ? panel.hide() : panel.show()));
$('closePanel').addEventListener('click', () => panel.hide());
function ring() {
  if (!play.sim.ring()) return;
  learn('ring');
  if (innerWidth < innerHeight || innerHeight < 480) panel.hide();
}
$('bell').addEventListener('click', ring);

// ---- what happens ----
let toastLeft = 0, thumps = 0;
function toast(text, long = 4) {
  write('toast', text);
  toastLeft = long;
}
const levelOf = find => `${FINDS[find.id].name}${find.level > 1 ? `, now level ${find.level}` : ''}. ${FINDS[find.id].tell(find.level)}`;
function happen(e) {
  world.happen(e);
  sound.play(e.type, e.type === 'shred' ? { ...e, heat: play.sim.heat } : e);
  if (e.type === 'hit') { if (e.dmg >= 1 && digits.length < (e.by === 'you' ? 45 : 30)) number(short(e.dmg), e.x, 1.4, e.z, e.by === 'you' ? 'you' : 'crew'); }
  else if (e.type === 'shred') { income.sum += e.pay; income.x += e.x; income.n++; }
  else if (e.type === 'thump') { if (e.n && ++thumps > 5) learn('thump'); }
  else if (e.type === 'rot') number(`+${short(e.pay)}`, e.x, 0.6, e.z, 'soft');
  else if (e.type === 'found') toast(e.find ? `Found: ${levelOf(e.find)}` : 'You have every find at its best. Three seeds instead!');
  else if (e.type === 'boss') toast(`${e.name}! ${e.tell}`, 6);
  else if (e.type === 'stopped') toast('Stopped it!', 1.5);
  else if (e.type === 'won') won(e);
  else if (e.type === 'lost') lost(e);
}
// Pay at the blades is shown in one number a few times a second.
function tellPay(dt) {
  if ((income.wait -= dt) > 0 || !income.n) return;
  number(`+${short(income.sum)}`, income.x / income.n, 1.5, 0.6, 'pay');
  income = { sum: 0, x: 0, n: 0, wait: 0.22 };
}
let after = null;
function result(title, text, news, button, then = null) {
  letGo();
  write('resultTitle', title);
  write('resultText', text);
  write('onward', button);
  $('news').replaceChildren(...news.map(([name, tell]) => element('li', {}, element('b', {}, name), ` ${tell}`)));
  after = then;
  shownAt = performance.now();
  $('result').showModal();
}
let shownAt = 0;
$('onward').addEventListener('click', () => {
  // A last press from the fight is not an answer.
  if (performance.now() - shownAt < 450) return;
  $('result').close();
  after?.();
});
function won({ n, mulch, seeds, find, ending }) {
  const news = [];
  for (const k of Object.values(KINDS)) if (k.from === n) news.push([`New vegetable: ${k.name}.`, k.tell]);
  for (const c of Object.values(CREW)) if (c.from === n) news.push([`New neighbour: ${c.who}, ${c.name.toLowerCase()}.`, c.tell]);
  for (const t of Object.values(TRICKS)) if (t.from === n) news.push([`New trick: ${t.name}.`, t.tell]);
  if (find) news.push(['Found:', levelOf(find)]);
  if (n === SEASON_FROM) news.push(['Rosettes!', 'From now on you can start a new season for rosettes. See Season, under Upgrades.']);
  const more = TREE.filter(t => t.need === n).length;
  if (more) news.push([`${plural(more, 'new upgrade')}`, 'can be bought.']);
  store();
  const got = `You get ${short(mulch)} mulch and ${plural(seeds, 'seed')}.`;
  if (ending) result('The allotment is safe!', `Jack is mulch, and so are ${play.sim.shredded.toLocaleString()} others. The neighbours put the kettle on.\n${got}\nHordes go on for as long as you like, and a new season brings ${plural(play.sim.rosettesFor(), 'rosette')}.`, news, 'Carry on');
  else result(`Horde ${n} is mulch!`, got, news, 'Carry on');
}
const ADVICE = {
  spud: 'Mostly spuds got to it. Longer rollers take more of them at once.', carrot: 'The carrots were too quick. Thump close to the blades, and use a hose if you have one.',
  onion: 'Onions only lose one layer to each hit. Many quick hits work best: pea-shooters, or quicker wrists.', chilli: 'Chillies got through. Knock them flat in the middle of a crowd, and they do the work.',
  pumpkin: 'Pumpkins need to be soft before they reach the blades. Start on them early.', garlic: 'Garlic protects the others from your neighbours. Thump it yourself, first.', boss: 'The big one broke the gate. Everybody must be on it from the moment it appears.',
};
function lost({ n, worst, left }) {
  store();
  result('The gate broke', `${left} of horde ${n} got through, trampled the lettuces and went home. You keep everything.\n${ADVICE[worst] ?? ''}`, [], 'Back to work', () => { if (panel.news('tree', play.sim) || panel.news('crew', play.sim)) panel.show(panel.news('tree', play.sim) ? 'tree' : 'crew'); });
}

// ---- hints ----
let hint = '', hintLeft = 0, jam = 0;
function learn(id) {
  if (!save.seen.includes(id)) save.seen.push(id);
  if (hint === id) { hint = ''; hintLeft = 0; }
}
function teach(dt) {
  const { sim } = play, fresh = id => !save.seen.includes(id), h = sim.hand, sweeping = h.down && (h.speed ?? 0) > 4;
  if (sweeping && sim.veg.some(v => v.flat && v.swept && v.z > -2)) learn('sweep');
  if (panel.open) learn('shop');
  jam = sim.waiting > 5 ? jam + dt : 0;
  if (hint === 'gold' && !sim.veg.some(v => v.gold)) learn('gold');
  if (hint === 'glow' && sim.horde?.boss?.mood !== 'glow') hint = '';
  // These two go away by themselves. The others stay until done.
  if (hint === 'jam' && (hintLeft -= dt) <= 0) learn('jam');
  if (sim.horde?.boss?.mood === 'glow' && !sim.horde.boss.dead) { hint = 'glow'; return; }
  if (sim.horde && (hint === 'shop' || hint === 'ring')) hint = '';
  if (hint) return;
  if (fresh('thump')) hint = 'thump';
  else if (fresh('gold') && sim.veg.some(v => v.gold)) hint = 'gold';
  else if (fresh('sweep') && sim.veg.filter(v => v.flat).length > 2) hint = 'sweep';
  else if (fresh('shop') && !sim.horde && !panel.open && sim.mulch >= 10) hint = 'shop';
  else if (fresh('jam') && jam > 2) { hint = 'jam'; hintLeft = 7; }
  else if (fresh('ring') && !sim.horde && Object.keys(sim.tree).length + Object.keys(sim.crew).length > 3) hint = 'ring';
}

// ---- dialogs ----
function home(away) {
  const { sim } = play, old = sim.time > 0;
  write('homeText', old ? `${away ? `The neighbours made ${short(away)} mulch while you were away. ` : ''}${sim.done ? `${plural(sim.done, 'horde')} beaten${sim.season > 1 ? ` in season ${sim.season}` : ''}. ` : ''}The vegetables are getting up again.` : 'The vegetables have risen from their beds, and they want your lettuces. Luckily you own a very large shredder.');
  write('play', old ? 'Carry on' : 'Switch it on');
  $('home').showModal();
}
$('play').addEventListener('click', () => {
  $('home').close();
  begun = true;
  store();
});
$('home').addEventListener('cancel', e => e.preventDefault());
$('home').addEventListener('close', () => { if (!begun && !$('play').matches(':active')) queueMicrotask(() => { if (!begun && !dialogOpen()) $('home').showModal(); }); });
for (const id of ['result', 'elsewhere']) $(id).addEventListener('cancel', e => { if (id === 'elsewhere') e.preventDefault(); });
$('elsewhere').addEventListener('close', () => { if (!play.on) $('elsewhere').showModal(); });

function menu() {
  if (!play.on) return;
  letGo();
  const { sim } = play, hours = Math.floor(sim.time / 3600), minutes = Math.floor(sim.time / 60) % 60;
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  write('digits', save.digits ? 'Numbers are on' : 'Numbers are off');
  write('menuTitle', begun ? 'Paused' : 'How to play');
  write('facts', `${sim.shredded.toLocaleString()} vegetables shredded in ${hours ? `${plural(hours, 'hour')} and ` : ''}${plural(minutes, 'minute')}. Best: ${plural(sim.best, 'horde')} in a season.`);
  if (!$('menu').open) $('menu').showModal();
}
$('menuButton').addEventListener('click', menu);
document.querySelector('.how').addEventListener('click', menu);
$('closeMenu').addEventListener('click', () => $('menu').close());
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  menu();
});
$('digits').addEventListener('click', () => {
  save.digits = !save.digits;
  store();
  menu();
});
function askSeason() {
  const { sim } = play;
  if (sim.horde) return;
  letGo();
  write('sureText', `You win ${plural(sim.rosettesFor(), 'rosette')}. Mulch, seeds, upgrades, neighbours, strains and hordes start again. Finds, rosettes and what they buy stay.`);
  $('sure').showModal();
}
$('no').addEventListener('click', () => $('sure').close());
$('yes').addEventListener('click', () => {
  $('sure').close();
  const state = play.sim.newSeason();
  if (!state) return;
  play.sim = new Sim(state);
  world.clear();
  digits = [];
  panel.chosen = null;
  panel.show('season');
  store();
  toast(`Season ${state.season}. Spend your rosettes!`, 6);
});

// ---- away and back ----
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo();
    store();
    hiddenAt = Date.now();
    return;
  }
  const away = (Date.now() - hiddenAt) / 1000;
  if (!hiddenAt || !begun || !play.on || play.sim.horde || away < 60) return;
  const mulch = play.sim.timeAway(away);
  if (mulch) toast(`${short(mulch)} mulch came in while you were away`);
});

// ---- the loop ----
const STEP = 1 / 60;
let spare = 0, look = 0;
function tick(dt) {
  const { sim } = play, still = dialogOpen();
  if (!still) {
    if (keys.size && finger === null) {
      const h = sim.hand;
      let x = 0, z = 0;
      for (const key of keys) if (MOVES[key]) { x += MOVES[key][0]; z += MOVES[key][1]; }
      h.toX = Math.max(-HALF, Math.min(HALF, h.toX + x * 13 * dt));
      h.toZ = Math.max(FAR + 2, Math.min(0.3, h.toZ + z * 13 * dt));
    }
    spare = Math.min(0.1, spare + dt);
    while (spare >= STEP && !dialogOpen()) {
      spare -= STEP;
      sim.step(STEP);
      const { events } = sim;
      sim.events = [];
      for (const e of events) happen(e);
    }
    teach(dt);
    tellPay(dt);
    if ((toastLeft -= dt) <= 0) write('toast', '');
    if ((unsaved += dt) > 10) { unsaved = 0; store(); }
  }
  sound.hum(sim.heat, !still && !document.hidden);
  world.draw(play.sim, still ? 0 : dt);
  drawNumbers(still ? 0 : dt);
  if ((look -= dt) <= 0) {
    look = 0.1;
    show();
    panel.draw();
  }
}
const bar = (id, part, text) => {
  const el = $(id), p = Math.max(0, Math.min(1, part));
  el.firstElementChild.style.transform = `scaleX(${p})`;
  if (el.lastElementChild.textContent !== text) el.lastElementChild.textContent = text;
  el.setAttribute('aria-valuenow', Math.round(p * 100));
};
function show() {
  const { sim } = play, { horde } = sim;
  $('mulch').lastElementChild.textContent = short(sim.mulch);
  $('seeds').lastElementChild.textContent = sim.seeds;
  bar('rush', sim.heat / sim.stats.peak, `Rush ×${(1 + sim.heat).toFixed(1)}`);
  $('gate').hidden = !horde;
  $('boss').hidden = !horde?.boss || horde.boss.dead;
  if (horde) {
    const left = horde.queue.length + sim.veg.filter(v => v.inHorde && !v.flat).length;
    bar('gate', horde.gate / horde.max, `Gate · ${left} to go`);
    $('gate').classList.toggle('low', horde.gate < horde.max * 0.3);
    if (horde.boss) bar('boss', horde.boss.hp / horde.boss.max, horde.boss.name);
  }
  for (const b of $('tricks').children) {
    const { id } = b.dataset, wait = sim.waits[id], ready = wait <= 0;
    b.hidden = !sim.unlocked(TRICKS[id]);
    b.classList.toggle('ready', ready);
    if (!ready) b.firstElementChild.style.transform = `scaleY(${wait / (TRICKS[id].wait * sim.stats.tricks)})`;
  }
  $('bell').classList.toggle('on', !!horde);
  $('bell').firstElementChild.textContent = horde ? `Horde ${horde.n}` : 'Ring the bell';
  $('bell').lastElementChild.textContent = horde ? 'Hold the gate!' : `${sim.done + 1}: ${sim.hordeName()}`;
  const count = TREE.filter(n => sim.nodeState(n) === 'open' && sim.nodeCost(n) <= sim.mulch).length + (panel.news('crew', sim) ? 1 : 0) + (panel.news('veg', sim) ? 1 : 0);
  $('badge').hidden = !count || panel.open;
  $('badge').textContent = count;
  write('say', hint ? HINTS[hint] : '');
}
if (world) {
  const away = play.sim.time && save.at ? play.sim.timeAway((Date.now() - save.at) / 1000) : 0;
  // The field is not empty when the curtain goes up.
  const { time, mulch } = play.sim;
  for (let i = 0; i < 240; i++) play.sim.step(1 / 20);
  Object.assign(play.sim, { time, mulch, events: [] });
  addEventListener('resize', layout);
  new ResizeObserver(layout).observe($('bar')); // tricks add a row
  show();
  layout();
  home(away);
  runLoop(tick);
}

// ---- controller ----
usePad({
  left: ['wasd', 'Move the hand'],
  right: ['cursor', 'Move the cursor'],
  rt: ['press', 'Press what is under it'],
  a: ['Space', 'Thump'],
  x: ['Digit1', 'Trick 1'],
  y: ['Digit2', 'Trick 2'],
  b: ['Digit3', 'Trick 3'],
  lb: ['Digit4', 'Trick 4'],
  rb: ['KeyU', 'Upgrades'],
  start: ['KeyP', 'Menu'],
});
