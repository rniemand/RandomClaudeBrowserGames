// The page of Can Do: fingers, mouse and keys, the shop, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`can-do-${n}`));
const settings = new SaveSlot('can-do');
const sound = new Sound();
sound.on = settings.read()?.sound !== false;
sound.listen();

let sim = new Sim(), slot = null, saveIn = 10, stopped = false, hiddenAt = 0, world = null, pics = {};

// ---- numbers ----
const WORDS = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
const short = n => {
  for (const [size, word] of WORDS) if (n >= size) return `${(Math.floor(n / size * 100) / 100).toLocaleString('en', { maximumFractionDigits: n >= size * 100 ? 0 : n >= size * 10 ? 1 : 2 })} ${word}`;
  return Math.floor(n).toLocaleString('en');
};
// Narrow places get a letter: $1.25m.
const tiny = n => short(n).replace(/ (\w)\w+$/, (_, letter) => ({ q: 'qd', t: 'tn', b: 'bn', m: 'm' })[letter]);
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write({ ...sim.save(), at: Date.now() });
};
const welcome = seconds => {
  const got = sim.away(seconds);
  if (got?.crushed) toast(`<b>Welcome back!</b>Your machines crushed ${short(got.crushed)} cans and made $${short(got.money)}.`, pics.raccoon, 6);
};
function open(which) {
  slot = which;
  const data = slot.read() ?? {};
  sim = new Sim(data);
  world.reset(sim);
  party = 0;
  shown.clear();
  quiet();
  $('start').close();
  if (data.at > 0) welcome((Date.now() - data.at) / 1000);
  if (sim.last) lastCan();
  else if (!sim.crushed) toast('<b>Let’s get crushing!</b>The big red button does the next useful thing.', null, 7);
  save();
}
function showStart() {
  save();
  slot = null;
  // Leaving during the finale must not bring its message up here.
  party = 0;
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const data = s.read(), button = element('button', {}, `Player ${i + 1}`, element('small', {}, data ? `${short(new Sim(data).crushed)} cans crushed` : 'New game'));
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
    save();
    letGo();
    hiddenAt = Date.now();
  } else if (hiddenAt && slot && !stopped) {
    welcome((Date.now() - hiddenAt) / 1000);
    hiddenAt = 0;
  }
});

// ---- messages ----
let toastFor = 0, party = 0, waiting = [];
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
function pop(text, gold = false) {
  const b = element('b', { textContent: text, className: gold ? 'gold' : '' });
  b.style.left = `${50 + (Math.random() - 0.5) * 12}%`;
  b.style.top = `${gold ? 38 : 48}%`;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  // A hidden page never ends an animation.
  while ($('pops').children.length > 6) $('pops').firstChild.remove();
}
const quiet = () => {
  waiting = [];
  toastFor = 0;
  $('toast').classList.remove('on');
};
const lastCan = () => {
  quiet();
  toast('<b>One can left!</b>Every machine has stopped. This one is yours.', pics.shine, 12);
};
function happen(e) {
  world.happen(e, sim);
  if (e.type === 'crush') sound.play('crush', sim.ups.press / 11);
  if (['grab', 'tip', 'roll', 'fizz', 'find', 'buy'].includes(e.type)) sound.play(e.type);
  if (e.type === 'take') sound.play('grab');
  if (e.type === 'sell') {
    sound.play('sell');
    pop(`+$${short(e.pay)}`);
  }
  if (e.type === 'gold') {
    sound.play('gold');
    pop(`+$${short(e.pay)}`, true);
  }
  if (e.type === 'roll' && sim.crushed < 5000) toast('<b>A golden can!</b>Press it before it rolls away.', pics.lucky, 5);
  if (e.type === 'fizz') toast('<b>Fizz time!</b>Twice the cans, and faster. Keep crushing!', null, 3);
  if (e.type === 'find') toast(`<b>That is not a can!</b>${e.find.name}. ${e.find.text}`, pics[e.find.id], 6);
  if (e.type === 'nothing') toast(e.at === 'truck' ? 'Maggie only buys flat cans. Crush some first!' : 'The press is empty. Fetch some cans from the heap!', null, 3, true);
  if (e.type === 'milestone') {
    sound.play('party');
    toast(`<b>${short(e.at)} cans crushed!</b>${{ 100: 'Your arm is warming up.', 1000: 'That is a whole garage full.', 10000: 'The neighbours are asking about the noise.', 100000: 'Stacked up, they would reach space… nearly!', 1e6: 'A real million. Nine hundred and ninety-nine to go.', 1e7: 'Look, the mountain is not even dented.', 1e8: 'Is something sticking out of that mountain?' }[e.at]}`, pics.shine, 6);
  }
  if (e.type === 'last') {
    sound.play('hush');
    lastCan();
  }
  if (e.type === 'again') {
    sound.play('party');
    toast(`<b>${plural(e.times, 'billion', 'billion')} cans!</b>The machine coughs, and drops another mountain.`, pics.shine, 6);
  }
  if (e.type === 'won') {
    sound.play('party');
    save();
    $('wonStats').textContent = `It took ${span(sim.time)}. You crushed ${short(sim.byHand)} with your own press, and your machines did the rest.`;
    // The yard stands still at exactly a billion while the player looks up at the machine.
    quiet();
    party = 5;
  }
}

// ---- the shop ----
const shown = new Map();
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
  // Holding goes on buying. The click that ends a hold does nothing.
  let timer = 0, held = false;
  const again = () => {
    held = true;
    timer = buy() ? setTimeout(again, 120) : 0;
  };
  const end = () => {
    clearTimeout(timer);
    timer = 0;
    if (held) save();
  };
  button.onpointerdown = () => {
    held = false;
    clearTimeout(timer);
    timer = setTimeout(again, 500);
  };
  button.onpointerup = button.onpointercancel = button.onpointerleave = end;
  button.onclick = e => {
    // A key press has no pointer before it.
    if (held && e.detail) return;
    if (buy()) save();
    else sound.play('no');
  };
  return button;
}
function showShop() {
  document.querySelector('.purse').textContent = `$${short(sim.money)}`;
  for (const [box, table] of [['ups', UPS], ['helpers', HELPERS]]) for (const id in table) {
    if (!sim.shown(id)) continue;
    let c = shown.get(id);
    if (!c) {
      c = card(id);
      shown.set(id, c);
      // In the order of the table.
      const after = Object.keys(table).slice(0, Object.keys(table).indexOf(id)).reverse().find(o => shown.has(o));
      if (after) shown.get(after).after(c);
      else $(box).prepend(c);
    }
    const cost = sim.cost(id), level = sim.ups[id] ?? sim.helpers[id], can = sim.canBuy(id);
    const state = `${level} ${can}`;
    if (c.dataset.state === state) continue;
    c.dataset.state = state;
    const [img, name, text, price] = c.children, up = UPS[id];
    const picture = pics[id] ?? pics[`${id}${Math.min(up.most, level + 1)}`];
    if (img.src !== picture) img.src = picture;
    name.textContent = up ? `${table[id].name}${level && !['press', 'carry'].includes(id) && up.most > 1 ? ` ${level}` : ''}` : `${table[id].name}${level ? ` × ${level}` : ''}`;
    if (up) text.textContent = cost === null ? 'As good as it gets' : up.text(level);
    else {
      const each = Math.max(1, level) * HELPERS[id].rate * 1.5 ** Math.floor(level / TEAM);
      text.textContent = level ? `${each < 10 ? each.toFixed(1) : short(each)} cans a second. ${TEAM - level % TEAM} more to speed up` : HELPERS[id].text;
    }
    price.textContent = cost === null ? 'Full' : `$${tiny(cost)}`;
    c.classList.toggle('max', cost === null);
    c.setAttribute('aria-disabled', !can);
  }
  $('helpersTitle').hidden = !$('helpers').children.length;
}
const openShop = () => {
  letGo();
  $('ups').replaceChildren();
  $('helpers').replaceChildren();
  shown.clear();
  showShop();
  $('shop').showModal();
  $('shop').scrollTop = 0;
};
$('shopButton').onclick = openShop;

// ---- the menu ----
const soundText = () => { $('sound').textContent = sound.on ? 'Sound is on' : 'Sound is off'; };
$('sound').onclick = () => {
  sound.setOn(!sound.on);
  settings.write({ sound: sound.on });
  soundText();
};
function openMenu(finds = false) {
  letGo();
  soundText();
  $('sure').hidden = true;
  $('findsTitle').textContent = `Not cans: ${sim.finds} of ${FINDS.length}`;
  $('finds').replaceChildren(...FINDS.map((f, i) => {
    const got = i < sim.finds, li = element('li', { className: got ? '' : 'no' }, element('img', { src: pics[f.id], alt: '' }), element('b', {}, got ? f.name : '?'), element('span', {}, got ? f.text : i === sim.finds ? `After ${short(f.at)} cans` : 'Later'));
    return li;
  }));
  $('stats').textContent = `${sim.crushed.toLocaleString('en')} cans crushed, ${sim.byHand.toLocaleString('en')} of them with your own press, in ${span(sim.time)}.`;
  $('menu').showModal();
  $('menu').scrollTop = 0;
  if (finds) $('findsTitle').scrollIntoView({ block: 'center' });
}
$('menuButton').onclick = () => openMenu();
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
$('start').addEventListener('cancel', e => e.preventDefault());
$('elsewhere').addEventListener('cancel', e => e.preventDefault());

// ---- full screen ----
// An installed app and an iPhone have no such thing.
const root = document.documentElement, goFull = root.requestFullscreen ?? root.webkitRequestFullscreen;
$('fullButton').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('fullButton').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(root)?.catch?.(() => {});
};

// ---- fingers and the mouse ----
const pad = $('pad'), act = $('act'), pointers = new Map(), keys = new Set();
function letGo() {
  pointers.clear();
  keys.clear();
  sim.release();
  sim.walk(0, 0);
  act.classList.remove('on');
  pad.classList.remove('turning');
  $('stick').firstChild.style.translate = '';
}
const aim = e => {
  const box = pad.getBoundingClientRect();
  return world.hit((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2, sim);
};
pad.addEventListener('pointerdown', e => {
  if (e.button || !slot) return;
  pad.setPointerCapture(e.pointerId);
  const ring = $('stick').getBoundingClientRect();
  const mid = [ring.left + ring.width / 2, ring.top + ring.height / 2];
  if (ring.width && ![...pointers.values()].some(p => p.stick) && Math.hypot(e.clientX - mid[0], e.clientY - mid[1]) < ring.width * 0.85) {
    pointers.set(e.pointerId, { stick: true, mid, r: ring.width / 2 });
    return steer(e);
  }
  const at = aim(e), p = { x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY, at, moved: false, holds: false };
  pointers.set(e.pointerId, p);
  // At the press, holding a finger on it crushes at once.
  if (at === 'press' && sim.near('press')) {
    p.holds = true;
    sim.use('press', true);
  } else if (at === 'gold') sim.catchGold();
});
function steer(e) {
  const p = pointers.get(e.pointerId);
  let x = (e.clientX - p.mid[0]) / p.r, y = (e.clientY - p.mid[1]) / p.r;
  const far = Math.hypot(x, y);
  if (far > 1) [x, y] = [x / far, y / far];
  $('stick').firstChild.style.translate = `${x * p.r * 0.7}px ${y * p.r * 0.7}px`;
  if (far > 0.18) sim.walk(x, y);
  else sim.walk(0, 0);
}
pad.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId);
  if (!p && e.pointerType === 'mouse') pad.classList.toggle('over', !!slot && !!aim(e));
  if (!p) return;
  if (p.stick) return steer(e);
  if (!p.moved && Math.hypot(e.clientX - p.fromX, e.clientY - p.fromY) > 12) {
    p.moved = true;
    if (p.holds) sim.release();
    if (sim.goal) sim.goal = sim.task = null;
    pad.classList.add('turning');
  }
  if (p.moved) {
    const k = 3.2 / Math.max(700, Math.min(innerWidth, 1400));
    sim.look(-(e.clientX - p.x) * k, -(e.clientY - p.y) * k);
  }
  p.x = e.clientX;
  p.y = e.clientY;
});
const lift = e => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  pad.classList.remove('turning');
  if (p.stick) {
    sim.walk(0, 0);
    $('stick').firstChild.style.translate = '';
  } else if (p.holds) sim.release();
  else if (!p.moved && e.type === 'pointerup') {
    if (PLACES[p.at]) sim.use(p.at);
    else if (p.at === 'shelf') openMenu(true);
    else if (HELPERS[p.at]) {
      for (const h of world.helpers.get(p.at)) h.hop = 0.8;
      toast(`<b>${HELPERS[p.at].name}</b>${HELPERS[p.at].text}`, pics[p.at], 3, true);
    }
  }
};
pad.addEventListener('pointerup', lift);
pad.addEventListener('pointercancel', lift);
for (const type of ['contextmenu', 'gesturestart']) document.addEventListener(type, e => e.preventDefault());

act.addEventListener('pointerdown', e => {
  if (e.button || !slot) return;
  act.setPointerCapture(e.pointerId);
  act.classList.add('on');
  sim.press();
});
for (const type of ['pointerup', 'pointercancel']) act.addEventListener(type, () => {
  act.classList.remove('on');
  sim.release();
});

// ---- keys ----
const WALK = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const walkKeys = () => {
  let x = 0, z = 0;
  for (const k of keys) if (WALK[k]) [x, z] = [x + WALK[k][0], z + WALK[k][1]];
  sim.walk(x, z);
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !slot) return;
  if (e.code === 'KeyB' && !e.repeat) {
    if ($('shop').open) return $('shop').close();
    if (!dialogOpen()) return openShop();
  }
  if (dialogOpen()) return;
  // Space and Enter on another button belong to that button.
  const other = document.activeElement?.closest?.('button') && document.activeElement !== act;
  if ((e.code === 'Space' && !other) || e.code === 'KeyE' || (e.code === 'Enter' && document.activeElement === act)) {
    e.preventDefault();
    if (!e.repeat) sim.press(), act.classList.add('on');
  } else if (WALK[e.code] || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    keys.add(e.code);
    if (WALK[e.code] && !e.repeat) walkKeys();
  }
});
addEventListener('keyup', e => {
  if (keys.delete(e.code) && WALK[e.code]) walkKeys();
  if (['Space', 'KeyE', 'Enter'].includes(e.code)) sim.release(), act.classList.remove('on');
});
addEventListener('blur', letGo);
// So that Space goes on crushing after the shop was opened with the mouse.
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur?.());

// ---- turning towards a golden can ----
let turning = false;
$('spot').onclick = () => {
  turning = true;
  sim.goal = sim.task = null;
};

// ---- the loop ----
const LABEL = { grab: 'Grab cans', tip: 'Tip them in', crush: 'Crush!', take: 'Take the flat ones', sell: 'Sell!' };
const GO = { pile: 'Fetch cans', press: 'To the press', truck: 'To the truck' };
let digits = '', next = null;
function hud(dt) {
  write('moneyText', `$${short(sim.money)}`);
  const { rate } = sim;
  write('rateText', rate ? `+${rate < 10 ? rate.toFixed(1) : short(rate)} a second` : '');
  const text = String(sim.crushed).padStart(10, '0');
  if (text !== digits) {
    const zeros = text.length - String(sim.crushed).length, box = $('digits');
    if (box.children.length !== text.length) box.replaceChildren(...[...text].map(() => element('i')));
    [...text].forEach((d, i) => {
      const el = box.children[i], name = `${i && (text.length - i) % 3 === 0 ? 'gap' : ''} ${i < zeros && i < text.length - 1 ? 'zero' : ''}`;
      if (el.textContent !== d) el.textContent = d;
      if (el.className !== name) el.className = name;
    });
    digits = text;
    box.setAttribute('aria-label', `${sim.crushed.toLocaleString('en')} cans crushed`);
  }
  write('goal', sim.won ? 'cans crushed, and counting' : 'of 1,000,000,000 cans crushed');
  const goal = [100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, BILLION].find(n => sim.crushed < n) ?? (Math.floor(sim.crushed / BILLION) + 1) * BILLION;
  const line = `Next party at ${short(goal)}`, bar = $('party');
  if (bar.lastChild.textContent !== line) bar.lastChild.textContent = line;
  bar.firstChild.style.transform = `scaleX(${((sim.crushed % BILLION) / Math.min(BILLION, goal)).toFixed(3)})`;
  const turn = sim.gold ? world.turnTo(sim.gold.x, sim.gold.z, sim) : 0;
  $('spot').hidden = !turn;
  $('spot').className = turn > 0 ? 'left' : 'right';
  next = sim.next();
  // While it is held down the button keeps the word it was pressed with.
  const near = sim.near(next.id);
  write('actText', sim.last && next.what === 'crush' ? 'The very last can!' : near ? LABEL[next.what] : GO[next.id]);
  write('actMore', next.what === 'crush' && near ? `${tiny(sim.hopper)} in the press` : next.what === 'sell' ? `${tiny(sim.flats)} flat ${sim.flats === 1 ? 'can' : 'cans'}` : next.what === 'tip' ? `${tiny(sim.raw)} ${sim.raw === 1 ? 'can' : 'cans'}` : '');
  act.classList.toggle('fizzing', sim.fizzing > 0);
  $('fizz').style.transform = `scaleX(${(sim.fizzing > 0 ? sim.fizzing / FIZZ_LAST : sim.fizz).toFixed(3)})`;
  const ready = [...Object.keys(UPS), ...Object.keys(HELPERS)].filter(id => sim.shown(id) && sim.canBuy(id)).length;
  $('ready').hidden = !ready;
  write('ready', String(ready));
  if ((toastFor -= dt) <= 0) {
    const [news] = waiting.splice(0, 1);
    if (news) toast(...news);
    else $('toast').classList.remove('on');
  }
}
function tick(dt) {
  const paused = !slot || stopped || party > 0 || $('won').open;
  if (!paused) {
    if (keys.has('ArrowLeft')) sim.look(dt * 1.9, 0);
    if (keys.has('ArrowRight')) sim.look(-dt * 1.9, 0);
    if (turning) {
      const turn = sim.gold ? world.turnTo(sim.gold.x, sim.gold.z, sim) : 0;
      if (turn) sim.look(Math.sign(turn) * dt * 4, 0);
      else turning = false;
    }
    // Time goes on while shopping.
    sim.step(dt);
    for (const e of sim.events.splice(0)) happen(e);
    hud(dt);
    if ($('shop').open) showShop();
    if ((saveIn -= dt) <= 0) {
      saveIn = 10;
      save();
    }
  }
  if (party > 0 && (party -= dt) <= 0) $('won').showModal();
  world.draw(sim, dt);
}

try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('noScene').hidden = false;
}
if (world) {
  const makers = { ...Object.fromEntries(Object.keys(HELPERS).map(id => [id, () => HELPER_MODELS[id]().group])), ...Object.fromEntries(FINDS.map(f => [f.id, () => findModel(f.id)])) };
  for (const [id, make] of Object.entries(PICTURES)) {
    if (id === 'press' || id === 'carry') for (let l = 1; l <= UPS[id].most; l++) makers[id + l] = () => make(l);
    else makers[id] = make;
  }
  pics = pictures(makers);
  world.landed = id => { if (slot && ['elephant', 'dinosaur', 'robot'].includes(id)) sound.play('thud', id === 'robot' ? 1 : 0.4); };
  world.reset(sim);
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
