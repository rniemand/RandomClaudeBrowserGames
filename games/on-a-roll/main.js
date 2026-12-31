// The page of On a Roll: fingers, mouse and keys, the shop, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`on-a-roll-${n}`));
const settings = new SaveSlot('on-a-roll');
const sound = new Sound();
sound.on = settings.read()?.sound !== false;
sound.listen();

let sim = new Sim(), slot = null, saveIn = 10, stopped = false, hiddenAt = 0, world = null, pics = {};

// ---- numbers ----
const WORDS = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion'];
const SMALL = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc'];
const say = (n, words, gap) => {
  if (n < 1e5) return Math.floor(n).toLocaleString('en');
  const i = Math.floor(Math.log10(n * 1.0000001) / 3);
  if (!words[i]) return n.toExponential(2).replace('e+', ' × 10^');
  const v = n / 1000 ** i;
  return `${(Math.floor(v * 100) / 100).toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)}${gap}${words[i]}`;
};
const short = n => say(n, WORDS, ' '), tiny = n => say(n, SMALL, '');
// The first two digits that are not zero, however many zeros come before them.
const percent = share => {
  const v = share * 100;
  if (v >= 99.999) return '100%';
  return `${v > 10 ? v.toFixed(0) : v > 0 ? v.toFixed(Math.min(20, Math.max(1, Math.ceil(-Math.log10(v)) + 1))) : 0}%`;
};
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};
const small = name => name.replace(/^(The|Your)\b/, word => word.toLowerCase());
const upper = name => name[0].toUpperCase() + name.slice(1);

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write({ ...sim.save(), at: Date.now() });
};
const welcome = seconds => {
  const got = sim.away(seconds);
  if (got) toast(`<b>Welcome back!</b>Your moles rolled up another ${Math.max(1, Math.round(got.cells / TOTAL * 100))}% and made $${short(got.money)}.`, pics.moles, 6);
};
function open(which) {
  slot = which;
  const data = slot.read() ?? {};
  sim = new Sim(data);
  quiet();
  letGo();
  ending = 0;
  if (data.at > 0) welcome((Date.now() - data.at) / 1000);
  world.place(sim);
  faceKey = '';
  $('start').close();
  if (!sim.rolls) toast('<b>Roll it up!</b>Drag your finger over the grass.', null, 6);
  if (sim.done) finished();
  save();
}
function showStart() {
  save();
  slot = null;
  ending = 0;
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const data = s.read(), old = data && new Sim(data);
    const button = element('button', {}, `Player ${i + 1}`, element('small', {}, old ? `${PLACES[old.kind].name}, ${Math.floor(old.progress * 100)}%` : 'New game'));
    button.onclick = () => open(s);
    return button;
  }));
  $('start').showModal();
}
addEventListener('storage', e => {
  if (!slot || e.key !== slot.key || stopped) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo();
    save();
    hiddenAt = Date.now();
  } else if (hiddenAt && slot && !stopped) {
    welcome((Date.now() - hiddenAt) / 1000);
    hiddenAt = 0;
  }
});

// ---- messages ----
let toastFor = 0, waiting = [], ending = 0;
// `html` is only ever text from this game. News waits for the message before it. Answers to a press come `now`.
function toast(html, picture, seconds = 4, now = false) {
  if (toastFor > 0 && !now) {
    waiting.push([html, picture, seconds]);
    toastFor = Math.min(toastFor, 2.5);
    return;
  }
  const box = $('toast'), img = box.querySelector('img');
  box.querySelector('p').innerHTML = html;
  if (picture) img.src = picture;
  else img.removeAttribute('src');
  box.classList.add('on');
  toastFor = seconds;
}
const quiet = () => {
  waiting = [];
  toastFor = 0;
  $('toast').classList.remove('on');
};
function pop(text, x, z, gold = false) {
  const p = world.spot(x, z, 1.4), b = element('b', { textContent: text, className: gold ? 'gold' : '' });
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  const half = b.offsetWidth / 2 + 8, x2 = clamp(p.x, half, innerWidth - half), y2 = clamp(p.y, 110, innerHeight - 90);
  b.style.left = `${x2}px`;
  b.style.top = `${y2}px`;
  b.spot = [x2, y2, half];
  // One written over another could not be read, so the older one goes.
  for (const o of [...$('pops').children]) if (o !== b && Math.abs(o.spot[1] - y2) < 50 && Math.abs(o.spot[0] - x2) < o.spot[2] + half) o.remove();
  // A hidden page never ends an animation.
  while ($('pops').children.length > 3) $('pops').firstChild.remove();
}

let paid = 0, paidAt = [0, 0], perfectRow = 0, loadWas = 1;
function happen(e) {
  world.happen(e, sim);
  if (e.type === 'peel') sound.play('peel', Math.min(1, e.n / 14));
  if (e.type === 'thing' && !e.quiet) sound.play('thing');
  if (e.type === 'buy') sound.play('buy');
  if (e.type === 'roll') {
    sound.play(e.perfect ? 'perfect' : 'roll');
    perfectRow = e.perfect ? perfectRow + 1 : 0;
    if (e.cells > 5) pop(e.perfect ? `Perfect! $${tiny(e.value)}` : `$${tiny(e.value)}`, e.x, e.z, e.perfect);
  }
  if (e.type === 'laid') {
    sound.play('lay', 1 - sim.load.cells / loadWas);
    paid += e.pay;
    paidAt = [e.x, e.z];
  }
  if (e.type === 'loaded') {
    sound.play('loaded');
    if (sim.rolls < 12) toast(`<b>The rocket is full!</b>Fly it to ${sim.customer}.`, pics.cart, 5, true);
  }
  if (e.type === 'full') {
    sound.play('no');
    toast('The rocket is full. Press the big button!', null, 2.5, true);
  }
  if (e.type === 'launch') {
    loadWas = Math.max(1, sim.load.cells);
    sound.play('launch');
    if (!sim.money && !sim.place) toast('<b>Now roll it out!</b>Drag over the grey ground.', null, 6, true);
  }
  if (e.type === 'empty') {
    sound.play('empty');
    pop(`+$${tiny(paid)}`, ...paidAt, true);
    paid = 0;
  }
  if (e.type === 'home') save();
  if (e.type === 'find') {
    const f = FINDS[e.id];
    sound.play('find');
    toast(`<b>${f.name}!</b>${f.text}`, pics[f.id], 6);
  }
  if (e.type === 'sweep') toast('<b>All rolled up!</b>The moles fetched the last crumbs.', pics.moles, 4);
  if (e.type === 'done') {
    sound.play('done');
    save();
    ending = 2.4;
  }
}
// The scene changes behind a dark curtain.
let behind = null;
function curtain(then) {
  letGo();
  behind = { t: 0.3, then };
}

// ---- a place is finished ----
function finished() {
  letGo();
  const { kind } = sim, last = kind === PLACES.length - 1, next = PLACES[(kind + 1) % PLACES.length];
  $('doneTitle').textContent = last ? (sim.planet ? 'Another whole planet!' : 'The whole wide world!') : `${PLACES[kind].name} is rolled up!`;
  if (last) {
    $('doneText').textContent = `You rolled up an entire planet, and it turns out to have been wearing pyjamas all along. ${upper(sim.customer)} has warm feet at last. It took you ${span(sim.time)}.`;
    $('doneShare').textContent = `Now ${CUSTOMERS[(sim.planet + 1) % CUSTOMERS.length]} has seen the carpet, and would like one too. Luckily there is another planet next door.`;
    $('onward').textContent = 'To the next planet';
  } else {
    $('doneText').textContent = `That was ${percent(sim.share)} of the planet. From a bit higher up it is only a small bare dot in the middle of ${small(next.name)}, which is sixty-four times as big.`;
    $('doneShare').textContent = `You need something bigger for that. Here: ${small(next.machine)}!`;
    $('onward').textContent = 'Zoom out';
  }
  world.zoomOut();
  if (!$('done').open) $('done').showModal();
}
$('onward').onclick = () => {
  $('done').close();
  curtain(() => {
    if (!sim.next()) return;
    world.place(sim, true);
    sound.play('zoom');
    save();
    toast(`<b>${PLACES[sim.kind].name}</b>${upper(PLACES[sim.kind].machine)} ${PLACES[sim.kind].machine.endsWith('s') ? 'are' : 'is'} ready.`, pics[`machine${sim.kind}`], 5, true);
  });
};
$('done').addEventListener('cancel', e => e.preventDefault());

// ---- the shop ----
const cards = {};
function card(id) {
  const button = element('button', { className: 'card' }, element('img', { alt: '' }), element('b'), element('small'), element('span', { className: 'cost' }));
  const buy = () => {
    if (!sim.buy(id)) return false;
    // Starts the little jump again each time.
    button.classList.remove('bought');
    void button.offsetWidth;
    button.classList.add('bought');
    showShop();
    return true;
  };
  button.onclick = () => {
    if (buy()) save();
    else sound.play('no');
  };
  button.firstChild.src = pics[id];
  return button;
}
function showShop() {
  document.querySelector('.purse').textContent = `$${tiny(sim.money)}`;
  for (const id in UPS) {
    const c = cards[id], up = UPS[id], cost = sim.cost(id), can = sim.canBuy(id), state = `${sim.ups[id]} ${can} ${cost}`;
    c.hidden = !sim.shown(id);
    if (c.dataset.state === state) continue;
    c.dataset.state = state;
    const [, name, text, price] = c.children;
    name.textContent = up.most > 1 && sim.ups[id] ? `${up.name} ${sim.ups[id]}` : up.name;
    text.textContent = up.text;
    price.textContent = cost === null ? (up.most > 1 ? 'Full' : 'Here') : `$${tiny(cost)}`;
    c.classList.toggle('max', cost === null);
    c.setAttribute('aria-disabled', !can);
  }
}
function openShop() {
  letGo();
  const p = PLACES[sim.kind];
  $('machineTitle').textContent = upper(p.machine);
  $('machineNote').textContent = `Only for ${small(p.name)}. The next place needs something bigger.`;
  showShop();
  $('shop').showModal();
  $('shop').scrollTop = 0;
}
$('shopButton').onclick = openShop;

// ---- the menu ----
const soundText = () => { $('sound').textContent = sound.on ? 'Sound is on' : 'Sound is off'; };
$('sound').onclick = () => {
  sound.setOn(!sound.on);
  settings.write({ sound: sound.on });
  soundText();
};
function openMenu() {
  letGo();
  soundText();
  $('sure').hidden = true;
  const found = sim.found.filter(Boolean).length;
  $('findsTitle').textContent = `Swept under the carpet: ${found} of ${FINDS.length}`;
  $('finds').replaceChildren(...FINDS.map((f, i) => element('li', { className: sim.found[i] ? '' : 'no' }, element('img', { src: pics[f.id], alt: '' }), element('b', {}, sim.found[i] ? f.name : '?'), element('span', {}, sim.found[i] ? f.text : `Somewhere in ${small(PLACES[i >> 1].name)}`))));
  $('stats').textContent = `${percent(sim.share)} of ${sim.planet ? `planet number ${sim.planet + 1}` : 'the planet'} is on ${sim.customer}. ${plural(sim.rolls, 'roll')}, ${sim.perfects.toLocaleString('en')} of them perfect, in ${span(sim.time)}.`;
  $('places').replaceChildren(...PLACES.map((p, i) => element('li', { className: i > sim.kind ? 'no' : '' }, element('span', {}, i > sim.kind ? '?' : p.name), element('span', {}, i < sim.kind ? 'Rolled up' : i === sim.kind ? `${laid()}%` : ''))));
  document.querySelector('.customer').textContent = sim.customer;
  $('menu').showModal();
  $('menu').scrollTop = 0;
}
$('menuButton').onclick = openMenu;
$('toStart').onclick = () => {
  $('menu').close();
  showStart();
};
$('reset').onclick = () => {
  $('sure').hidden = false;
  $('sure').scrollIntoView();
};
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => {
  slot.write({});
  $('menu').close();
  open(slot);
};
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
// A press beside the shop or the menu closes it.
for (const id of ['shop', 'menu']) $(id).addEventListener('pointerdown', e => {
  if (e.target === $(id) && e.clientX < $(id).getBoundingClientRect().left) $(id).close();
});
for (const id of ['start', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());
// So that Space goes on being the big button after the shop was opened with the mouse.
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur?.());

// An installed app and an iPhone have no full screen.
const root = document.documentElement, goFull = root.requestFullscreen ?? root.webkitRequestFullscreen;
$('fullButton').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('fullButton').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(root)?.catch?.(() => {});
};

// ---- the big button ----
const act = $('act');
function press() {
  if (!slot || behind || ending || sim.home) return;
  if (sim.moon) {
    sim.letHares();
    return;
  }
  if (!sim.load.cells && !sim.stroke?.cells) return sound.play('no');
  letGo();
  curtain(() => sim.launch());
}
act.onclick = press;

// ---- fingers and the mouse ----
const pad = $('pad'), pointers = new Map(), keys = new Set();
let roller = null, panning = null, idle = 0; // The pointer that rolls, and the one that looks around.
function letGo() {
  pointers.clear();
  keys.clear();
  roller = panning = null;
  sim.lift(true);
  pad.classList.remove('busy');
}
const ground = p => world.hit(p.x / pad.clientWidth * 2 - 1, 1 - p.y / pad.clientHeight * 2);
const spotOf = e => {
  const box = pad.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
};
pad.addEventListener('pointerdown', e => {
  if (e.button || !slot || behind || ending || stopped) return;
  try { pad.setPointerCapture(e.pointerId); } catch { /* A made-up pointer in a test. */ }
  const p = spotOf(e);
  pointers.set(e.pointerId, p);
  pad.classList.add('busy');
  if (roller === null && panning === null) {
    const g = ground(p);
    if (sim.press(g.x, g.z)) {
      roller = e.pointerId;
      return;
    }
  } else if (roller !== null) {
    // A second finger looks around instead.
    sim.lift(true);
    roller = null;
  }
  panning = e.pointerId;
});
pad.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const to = spotOf(e);
  if (e.pointerId === panning) {
    const a = ground(p), b = ground(to);
    world.pan(a.x - b.x, a.z - b.z);
  }
  Object.assign(p, to);
});
const lift = e => {
  const p = pointers.get(e.pointerId);
  if (!pointers.delete(e.pointerId)) return;
  if (e.pointerId === roller) {
    // A flick can be over before the next frame has looked where the finger is.
    const g = ground(p);
    sim.drag(g.x, g.z);
    sim.lift();
    roller = null;
  }
  if (e.pointerId === panning) panning = null;
  if (!pointers.size) pad.classList.remove('busy');
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, lift);
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(type, e => e.preventDefault());
// Old iPads zoom on a double tap whatever the style says.
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
addEventListener('blur', letGo);

// ---- keys ----
const LOOK = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !slot) return;
  if (e.code === 'KeyB' && !e.repeat) {
    if ($('shop').open) return $('shop').close();
    if (!dialogOpen()) return openShop();
  }
  if (dialogOpen()) return;
  if (e.code === 'Space' && !document.activeElement?.closest?.('button')) {
    e.preventDefault();
    if (!e.repeat) press();
  } else if (LOOK[e.code]) {
    e.preventDefault();
    keys.add(e.code);
  }
});
addEventListener('keyup', e => keys.delete(e.code));

// ---- the loop ----
// The Moon on the button, with more carpet on it after every place.
let faceKey = '';
function drawFace() {
  const part8 = (sim.kind + sim.progress) / PLACES.length, key = `${sim.planet} ${Math.floor(part8 * 200)}`;
  if (key === faceKey) return;
  faceKey = key;
  const c = $('moonFace').getContext('2d'), { fraction } = dice(4);
  const [light, dark] = FACES[sim.planet % FACES.length];
  c.clearRect(0, 0, 112, 112);
  c.save();
  c.beginPath();
  c.arc(56, 56, 53, 0, 7);
  c.clip();
  c.fillStyle = light;
  c.fillRect(0, 0, 112, 112);
  const blob = (x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  for (let i = 0; i < 12; i++) blob(fraction() * 112, fraction() * 112, 3 + fraction() * 9, dark);
  const greens = ['#8fb24a', '#7b9c3e', '#a5b95a', '#94a852', '#9c8fb4', '#5f8a45', '#c9b072', '#4f86b8'], spots = Array.from({ length: 120 }, () => [fraction() * 112, fraction() * 112, 8 + fraction() * 7]);
  spots.slice(0, Math.ceil(part8 * 120)).forEach(([x, y, r], i) => blob(x, y, r, greens[Math.floor(i / 15)]));
  const shade = c.createRadialGradient(42, 40, 20, 56, 56, 58);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(20,12,4,.55)');
  c.fillStyle = shade;
  c.fillRect(0, 0, 112, 112);
  c.restore();
}
const laid = () => (sim.progress > 0 ? Math.max(1, Math.floor(sim.progress * 100)) : 0);
function hud(dt) {
  write('moneyText', `$${short(sim.money)}`);
  write('placeName', sim.moon ? `On ${sim.customer}` : PLACES[sim.kind].name);
  write('barText', `${laid()}% laid`);
  $('bar').firstChild.style.transform = `scaleX(${sim.progress.toFixed(3)})`;
  drawFace();
  // The big button.
  const cells = sim.load.cells + (sim.moon ? 0 : sim.stroke?.cells ?? 0), all = sim.slots * sim.rollCells, ready = !sim.moon && cells > 0 && (sim.full || !sim.left);
  const rolls = cells / sim.rollCells, hares = sim.moon && sim.ups.hares;
  act.classList.toggle('full', ready);
  act.classList.toggle('moon', sim.moon);
  act.classList.toggle('idle', sim.moon ? !hares : !cells);
  write('actText', sim.moon ? (hares && sim.load.cells ? 'Hares, lay it!' : sim.load.cells ? 'Roll it out!' : 'All laid!') : `To ${sim.customer}!`);
  write('actMore', sim.moon ? (hares && sim.load.cells ? 'or do it yourself for a quarter more' : sim.load.cells ? `${plural(Math.max(1, Math.ceil(rolls - 0.05)), 'roll')} left` : 'Thank you!') : ready ? 'The rocket is full' : `${(Math.floor(rolls * 10) / 10).toLocaleString('en')} of ${sim.slots} rolls`);
  $('fill').style.transform = `scaleX(${Math.min(1, sim.moon ? cells / loadWas : cells / all).toFixed(3)})`;
  const buys = Object.keys(UPS).filter(id => sim.canBuy(id)).length;
  $('ready').hidden = !buys;
  write('ready', String(buys));
  if ((toastFor -= dt) <= 0) {
    const [news] = waiting.splice(0, 1);
    if (news) toast(...news);
    else $('toast').classList.remove('on');
  }
}
// Shows how to drag, until the first roll and the first trip are done.
let showT = 0;
function showHow(dt) {
  const lesson = !sim.place && !sim.stroke && !world.zoom && !dialogOpen() && !behind && (sim.moon ? !sim.money && sim.load.cells > 0 : !sim.rolls);
  $('finger').hidden = !lesson;
  if (!lesson) return void (showT = 0);
  showT = (showT + dt * 0.55) % 1.25;
  const k = smooth(0, 1, Math.min(1, showT)), from = [-1.5, -3.6], to = [5.5, -6.5], p = world.spot(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, 0.2);
  $('finger').style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  $('finger').style.opacity = showT > 1 ? 0 : 1;
}
function tick(dt) {
  const paused = !slot || stopped || $('done').open;
  if (behind && (behind.t -= dt) <= 0) {
    const { then } = behind;
    behind = null;
    then();
  }
  $('veil').classList.toggle('on', !!behind || (sim.home > 0 && sim.home < 0.3));
  if (!paused) {
    // The finger stays where it is while the ground moves under it.
    const p = pointers.get(roller);
    if (p && sim.stroke) {
      const g = ground(p);
      sim.drag(g.x, g.z);
    }
    let x = 0, z = 0;
    for (const k of keys) [x, z] = [x + LOOK[k][0], z + LOOK[k][1]];
    if (x || z) world.pan(x * dt * 14, z * dt * 14);
    // With nothing to do in view, the view goes to what is left.
    idle = sim.stroke || panning !== null || x || z ? 0 : idle + dt;
    if (idle > 1.2 && !sim.done && !sim.home && (sim.moon ? sim.load.cells : sim.left && !sim.full)) {
      const { focus } = world, grid = sim.moon ? sim.site : sim.field, want = sim.moon ? 0 : 1;
      if (sim.nearest(grid, want, focus.x, focus.z, 6) < 0) {
        const c = sim.nearest(grid, want, focus.x, focus.z, 60);
        if (c >= 0) world.pan((at(c % N) - focus.x) * dt * 1.5, (at(Math.floor(c / N)) - focus.z) * dt * 1.5);
      }
    }
    if (!behind) sim.step(dt);
    for (const e of sim.events.splice(0)) happen(e);
    // A roll that ended by itself lets go of the finger too.
    if (roller !== null && !sim.stroke) roller = null;
    hud(dt);
    if ($('shop').open) showShop();
    if ((saveIn -= dt) <= 0) {
      saveIn = 10;
      save();
    }
    if (ending > 0 && (ending -= dt) <= 0) {
      ending = 0;
      finished();
    }
  }
  world.draw(sim, dt);
  showHow(dt);
}

try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('noScene').hidden = false;
}
if (world) {
  pics = pictures({ ...CARDS, ...Object.fromEntries(Object.keys(FOUND).map(id => [id, () => join(FOUND[id]())])), ...Object.fromEntries(MACHINES.map((make, i) => [`machine${i}`, make])) });
  for (const id in UPS) {
    cards[id] = card(id);
    $(UPS[id].own ? 'own' : 'kept').append(cards[id]);
  }
  world.place(sim);
  world.resize();
  addEventListener('resize', () => world.resize());
  hud(0);
  showStart();
  let last = 0;
  runLoop(dt => {
    tick(dt);
    const now = performance.now();
    // The real time between frames, as `dt` is capped. A page that was hidden does not count.
    if (now - last < 300) world.pace((now - last) / 1000);
    last = now;
  });
}
