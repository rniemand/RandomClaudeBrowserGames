// The page: fingers, dialogs, saving and the main loop.

const SLOTS = ['dust-bunnies-1', 'dust-bunnies-2', 'dust-bunnies-3'];
const settingsSlot = new SaveSlot('dust-bunnies');
const settings = { sound: true, players: 1 };
{
  const stored = settingsSlot.read();
  if (stored) {
    settings.sound = stored.sound !== false;
    settings.players = stored.players === 2 ? 2 : 1;
  }
}
const sound = new Sound();
sound.on = settings.sound;
sound.listen();

let sim = new Sim();
let slot = null; // The save in use. Nothing is stored before a game is picked.
let playing = false;
let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.warn(error);
  $('noScene').hidden = false;
  $('game').hidden = true;
}
const two = () => sim.players.length === 2;
const store = () => { if (slot && playing) slot.write(sim.save()); };

// ---- fingers ----
// A finger anywhere steers: the stick appears under it, and comes along if the finger goes far.
// A quick tap, a second finger or the Hop button hops.
const REACH = 58;
const pads = [...document.querySelectorAll('.pad')].map((el, i) => {
  el.innerHTML = '<div class="stick rest"><i></i></div><div class="pops"></div><p class="say"></p><div class="bag"><i></i><span></span></div><button class="hop">Hop!</button>';
  const find = name => el.querySelector(`.${name}`);
  const pad = { el, i, stick: find('stick'), pops: find('pops'), say: find('say'), bag: find('bag'), hop: find('hop'), id: null, x: 0, y: 0, keys: { x: 0, y: 0 }, quiet: 0 };
  const knob = pad.stick.firstChild;
  const show = (x, y, dx, dy) => {
    pad.stick.style.transform = `translate(${x}px, ${y}px)`;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  pad.rest = () => {
    pad.id = null;
    pad.stick.classList.add('rest');
    show(96, el.clientHeight - 100, 0, 0);
    sim.steer(i, pad.keys.x, pad.keys.y);
  };
  const point = e => {
    const box = el.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  el.addEventListener('pointerdown', e => {
    if (!playing || (e.pointerType === 'mouse' && e.button)) return;
    if (pad.id !== null) return void sim.hop(i);
    [pad.x, pad.y] = point(e);
    Object.assign(pad, { id: e.pointerId, at: performance.now(), far: 0 });
    el.setPointerCapture(e.pointerId);
    pad.stick.classList.remove('rest');
    show(pad.x, pad.y, 0, 0);
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== pad.id) return;
    const [x, y] = point(e);
    let dx = x - pad.x, dy = y - pad.y;
    const l = Math.hypot(dx, dy);
    pad.far = Math.max(pad.far, l);
    if (l > REACH) {
      pad.x += dx * (1 - REACH / l);
      pad.y += dy * (1 - REACH / l);
      dx *= REACH / l;
      dy *= REACH / l;
    }
    show(pad.x, pad.y, dx, dy);
    // The first few pixels do nothing, so a resting finger does not wander.
    const steer = l < 7 ? 0 : 1 / REACH;
    sim.steer(i, dx * steer, -dy * steer);
  });
  const lift = e => {
    if (e.pointerId !== pad.id) return;
    if (e.type === 'pointerup' && pad.far < 14 && performance.now() - pad.at < 260) sim.hop(i);
    pad.rest();
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  pad.hop.addEventListener('pointerdown', e => {
    e.stopPropagation();
    pad.hop.classList.add('down');
    if (playing) sim.hop(i);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) pad.hop.addEventListener(type, () => pad.hop.classList.remove('down'));
  // For a press that does not come from a pointer, such as a screen reader's.
  pad.hop.addEventListener('click', e => { if (!e.detail && playing) sim.hop(i); });
  // Keeps an iPad from zooming, selecting or showing its magnifier.
  el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  return pad;
});
for (const type of ['gesturestart', 'contextmenu']) document.addEventListener(type, e => e.preventDefault());

const held = new Set();
const steerByKeys = () => {
  const on = (...codes) => codes.some(c => held.has(c));
  const wasd = [on('KeyD') - on('KeyA'), on('KeyW') - on('KeyS')], arrows = [on('ArrowRight') - on('ArrowLeft'), on('ArrowUp') - on('ArrowDown')];
  const ways = two() ? [wasd, arrows] : [[wasd[0] || arrows[0], wasd[1] || arrows[1]], [0, 0]];
  pads.forEach((pad, i) => {
    [pad.keys.x, pad.keys.y] = ways[i];
    if (pad.id === null) sim.steer(i, ...ways[i]);
  });
};
addEventListener('keydown', e => {
  if (!playing || dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  const hop = e.code === 'Space' ? 0 : e.code === 'Enter' ? (two() ? 1 : 0) : -1;
  if (hop >= 0 && document.activeElement?.closest?.('#hud')) return;
  if (hop >= 0 || e.code.startsWith('Arrow')) e.preventDefault();
  if (hop >= 0 && !e.repeat) sim.hop(hop);
  held.add(e.code);
  steerByKeys();
});
addEventListener('keyup', e => {
  held.delete(e.code);
  steerByKeys();
});
const letGo = () => {
  held.clear();
  for (const pad of pads) {
    pad.keys.x = pad.keys.y = 0;
    pad.rest();
  }
};
addEventListener('blur', letGo);

// ---- what happens on the moon ----
const say = (i, text, seconds = 3.5) => {
  const pad = pads[i];
  pad.say.textContent = text;
  pad.say.classList.add('on');
  pad.quiet = seconds;
};
const pop = (i, text) => {
  const b = element('b', {}, text);
  pads[i].pops.replaceChildren(b); // A newer one takes the place of an older one.
  setTimeout(() => b.remove(), 1300);
};
let toastLeft = 0;
const toast = (image, text) => {
  $('toast').querySelector('img').src = image;
  $('toast').querySelector('p').textContent = text;
  $('toast').classList.add('on');
  toastLeft = 4;
};
const bump = () => {
  $('coins').classList.remove('bump');
  void $('coins').offsetWidth;
  $('coins').classList.add('bump');
};
const binName = () => (sim.moon.bins > 1 ? 'nearest bin' : 'rocket');
// Tips for somebody new, one at a time.
let tipped = 0, fullBefore = false;

function happen(e) {
  const { moon } = sim;
  sound.play(e.type);
  if (e.type === 'stomp') world.puff(world.spot(moon, sim.players[e.i].at, 0.2), e.got > 0.3 ? 22 : 8, { speed: 3.2, up: 1.4, size: 0.2, spread: sim.stomp * 0.6 });
  else if (e.type === 'full') say(e.i, `Bag full! Follow the yellow arrow to the ${binName()}.`, fullBefore ? 3 : 7);
  else if (e.type === 'drop') {
    pop(e.i, `+${e.coins.toLocaleString()}`);
    bump();
    world.puff(world.spot(moon, sim.players[e.i].at, 1.4), 16, { color: 0xffd23f, speed: 2, up: 4, size: 0.13, life: 0.9 });
    fullBefore = true;
  } else if (e.type === 'fluff') {
    pop(e.i, `Poof! +${e.coins.toLocaleString()}`);
    bump();
    world.puff(world.spot(moon, e.at, 0.5), 30, { speed: 4, up: 2, size: 0.24, life: 0.8 });
  } else if (e.type === 'star') sim.players.forEach((_, i) => say(i, 'A shooting star! Catch it!'));
  else if (e.type === 'landed') world.puff(world.spot(moon, e.at, 0.4), 24, { color: 0xffe27a, speed: 4, up: 3, size: 0.2, life: 0.9 });
  else if (e.type === 'zoom') {
    sim.players.forEach((_, i) => { pop(i, 'ZOOMIES!'); pads[i].quiet = 0; });
    world.puff(world.spot(moon, e.at, 1), 40, { color: 0xff8ae2, speed: 5, up: 3, size: 0.2, life: 1 });
  } else if (e.type === 'chest') sim.players.forEach((_, i) => say(i, 'You found a buried present!'));
  else if (e.type === 'hat') {
    toast(hatPicture(e.hat.id), `You found: ${e.hat.name}!`);
    world.puff(world.spot(moon, e.at, 0.7), 40, { color: 0xff8fb3, speed: 4, up: 4, size: 0.18, life: 1.1 });
    world.dress(sim);
    store();
  } else if (e.type === 'gold') {
    pop(e.i, `+${e.coins.toLocaleString()}`);
    bump();
    world.puff(world.spot(moon, e.at, 0.7), 40, { color: 0xffd23f, speed: 4, up: 4, size: 0.18, life: 1.1 });
  } else if (e.type === 'blow') sim.players.forEach((_, i) => say(i, 'Nearly clean. Here comes the rest!', 4));
  else if (e.type === 'done') showDone();
}

function showDone() {
  document.body.classList.add('finished');
  store();
  letGo();
  const { moon } = sim, last = moon.index === MOONS.length - 1;
  $('doneIntro').textContent = `All clean! It was ${/^[AEIOU]/.test(moon.name) ? 'an' : 'a'}`;
  $('doneTitle').textContent = `${moon.name}!`;
  $('doneText').textContent = `${last ? 'You dusted all seven moons! There is always more dust, though. ' : ''}Bonus: ${sim.bonus.toLocaleString()} coins.`;
  $('done').showModal();
}
$('fly').onclick = () => {
  $('done').close();
  if (!sim.fly()) return;
  enter();
  bump();
  sound.play('zoom');
  store();
};
// Shows the moon the bunnies are on now.
function enter() {
  document.body.classList.remove('finished');
  world.setMoon(sim);
  world.dress(sim);
  sim.players.forEach((_, i) => say(i, sim.moon.index ? 'A new moon! What could this one be?' : 'Drag your finger to sweep!', 6));
}

// ---- dialogs ----
const purse = () => Math.floor(sim.coins).toLocaleString();
function showShop() {
  document.querySelector('.purse b').textContent = purse();
  if (!$('cards').children.length) {
    for (const id in UPS) {
      const card = element('button', { id: `buy-${id}` });
      card.innerHTML = '<img alt="" width="96" height="96"><b></b><small></small><span class="price"><i aria-hidden="true"></i><span></span></span>';
      card.onclick = () => {
        if (!sim.buy(id)) return sound.play('squeak');
        sound.play('buy');
        card.classList.remove('bought');
        void card.offsetWidth;
        card.classList.add('bought');
        store();
        showShop();
      };
      $('cards').append(card);
    }
  }
  for (const id in UPS) {
    const card = $(`buy-${id}`), cost = sim.cost(id), level = sim.ups[id], can = sim.canBuy(id);
    const set = (what, text) => { card.querySelector(what).textContent = text; };
    card.querySelector('img').src = id === 'tool' ? toolPicture(Math.min(level + 1, TOOLS.length - 1)) : picture(`shop ${id}`, shopModel[id]);
    set('b', id === 'tool' ? TOOLS[Math.min(level + 1, TOOLS.length - 1)].name : UPS[id].name);
    set('small', cost === null ? 'You have the best one!' : id === 'tool' ? 'Your next tool: wider and stronger' : UPS[id].about);
    set('.price span', cost === null ? 'Full' : cost.toLocaleString());
    card.querySelector('.price i').hidden = cost === null;
    card.classList.toggle('can', can);
    card.setAttribute('aria-disabled', !can);
  }
}
$('shopButton').onclick = () => {
  sound.play('tap');
  letGo();
  showShop();
  $('shop').showModal();
};

let who = 0;
function showWardrobe() {
  if (!two()) who = 0;
  $('who').hidden = !two();
  for (const b of $('who').children) b.setAttribute('aria-pressed', Number(b.dataset.who) === who);
  const look = sim.looks[who];
  const change = props => {
    Object.assign(look, props);
    sound.play('tap');
    world.dress(sim);
    store();
    showWardrobe();
  };
  $('mirror').src = bunnyPicture(who, look);
  $('furs').replaceChildren(...FURS.map((c, i) => {
    const b = element('button', { onclick: () => change({ fur: i }) });
    b.style.background = `#${c.toString(16).padStart(6, '0')}`;
    b.setAttribute('aria-label', `Fur ${i + 1}`);
    b.setAttribute('aria-pressed', look.fur === i);
    return b;
  }));
  $('hatsTitle').textContent = `Hats: ${sim.hats.length} of ${HATS.length} found`;
  const none = element('button', { onclick: () => change({ hat: null }) }, 'No');
  none.style.fontSize = '18px';
  none.setAttribute('aria-label', 'No hat');
  none.setAttribute('aria-pressed', look.hat === null);
  $('hats').replaceChildren(none, ...HATS.map(h => {
    if (!sim.hats.includes(h.id)) return element('span', { ariaLabel: 'Not found yet' }, '?');
    const b = element('button', { onclick: () => change({ hat: h.id }) }, element('img', { src: hatPicture(h.id), alt: h.name }));
    b.setAttribute('aria-pressed', look.hat === h.id);
    return b;
  }));
}
for (const b of $('who').children) b.onclick = () => { who = Number(b.dataset.who); showWardrobe(); };
$('toWardrobe').onclick = () => { showWardrobe(); $('wardrobe').showModal(); };

function showMenu() {
  $('sound').textContent = settings.sound ? 'Sound: on' : 'Sound: off';
  $('sure').hidden = true;
  $('moons').replaceChildren(...MOONS.map((m, i) => {
    const li = element('li');
    if (i < sim.moon.index) li.append(element('img', { src: moonPicture(i), alt: '' }), m.name);
    else li.append(element('span', { ariaHidden: 'true' }, '?'), i === sim.moon.index ? 'You are here' : 'Not yet');
    return li;
  }));
}
$('menuButton').onclick = () => { sound.play('tap'); letGo(); showMenu(); $('menu').showModal(); };
$('sound').onclick = () => {
  settings.sound = !settings.sound;
  sound.setOn(settings.sound);
  settingsSlot.write(settings);
  $('sound').textContent = settings.sound ? 'Sound: on' : 'Sound: off';
};
$('toStart').onclick = () => { store(); $('menu').close(); showStart(); };
$('reset').onclick = () => { $('sure').hidden = false; $('sure').scrollIntoView(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => { $('menu').close(); begin(slot, {}); };
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();
// These two must be answered, so Escape does not close them.
for (const id of ['start', 'done', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());

function showStart() {
  playing = false;
  for (const b of $('count').children) b.setAttribute('aria-pressed', Number(b.dataset.count) === settings.players);
  $('slots').replaceChildren(...SLOTS.map((key, i) => {
    const s = new SaveSlot(key), stored = s.read();
    const look = { fur: whole(stored?.looks?.[0]?.fur, 0, FURS.length - 1, [0, 5, 4][i]), hat: HATS.find(h => h.id === stored?.looks?.[0]?.hat)?.id ?? null };
    const b = element('button', {}, element('img', { src: bunnyPicture(0, look), alt: '' }), `Game ${i + 1}`, element('small', {}, stored ? `Moon ${whole(stored.moon, 0, 1e6) + 1}` : 'New'));
    b.onclick = () => {
      $('start').close();
      begin(s, stored ?? { looks: [{ fur: look.fur }, { fur: (look.fur + 4) % FURS.length }] });
    };
    return b;
  }));
  $('start').showModal();
}
for (const b of $('count').children) b.onclick = () => {
  settings.players = Number(b.dataset.count);
  settingsSlot.write(settings);
  for (const o of $('count').children) o.setAttribute('aria-pressed', o === b);
};
function begin(s, stored) {
  slot = s;
  sim = new Sim(stored);
  sim.setPlayers(settings.players);
  document.body.classList.toggle('two', two());
  pads[1].el.hidden = !two();
  playing = true;
  fullBefore = sim.moon.index > 0 || sim.coins > 0;
  tipped = sim.moon.index > 0 ? 2 : 0;
  known = null;
  resize();
  enter();
  store();
}

// Two tabs with the same game would undo each other's progress, so the older one stops.
addEventListener('storage', e => {
  if (!playing || e.key !== slot?.key) return;
  playing = false;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  letGo();
  store();
});

// ---- the loop ----
let shown = 0, saveIn = 10, known = null;
function hud(dt) {
  // Coins count up rather than jump.
  const coins = Math.floor(sim.coins);
  shown = Math.abs(coins - shown) < 2 ? coins : shown + (coins - shown) * Math.min(1, dt * 10);
  write('coinText', Math.floor(shown).toLocaleString());
  const { index, swept } = sim.moon, part = Math.min(1, swept / DONE);
  write('moonText', `Moon ${index + 1}: ${Math.floor(part * 100)}% clean`);
  $('bar').firstElementChild.style.transform = `scaleX(${part})`;
  $('bar').setAttribute('aria-valuenow', Math.floor(part * 100));
  const can = Object.keys(UPS).filter(id => sim.canBuy(id)), key = can.join();
  if (key !== known) {
    if (known !== null && can.length && !known) sim.players.forEach((_, i) => say(i, 'You can buy something in the shop!'));
    known = key;
    $('ready').hidden = !can.length;
    write('ready', String(can.length));
    $('shopButton').classList.toggle('hot', can.length > 0);
  }
  const tool = toolPicture(sim.ups.tool), img = $('shopButton').firstElementChild;
  if (img.getAttribute('src') !== tool) img.src = tool;
  sim.players.forEach((p, i) => {
    const pad = pads[i], full = p.wasFull && !sim.zooming;
    const fill = sim.zooming ? sim.zoom / sim.zoomTime : p.bag / sim.room;
    pad.bag.firstChild.style.transform = `scaleX(${fill})`;
    pad.bag.classList.toggle('full', full);
    pad.bag.classList.toggle('zoom', sim.zooming);
    const text = sim.zooming ? 'Zoomies!' : full ? 'Bag full!' : 'Bag';
    if (pad.bag.lastChild.textContent !== text) pad.bag.lastChild.textContent = text;
    if (pad.quiet > 0 && (pad.quiet -= dt) <= 0) pad.say.classList.remove('on');
  });
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $('toast').classList.remove('on');
}
function tick(dt) {
  if (!world) return;
  const live = playing && !dialogOpen();
  if (live) {
    for (let left = dt; left > 1e-6; left -= 1 / 60) sim.step(Math.min(left, 1 / 60));
    const events = sim.events.splice(0);
    for (const e of events) happen(e);
    const busy = Math.max(...sim.players.map(p => p.sweeping));
    if (busy > 0.5) sound.brush(busy);
    if (!tipped && sim.time > 12) { tipped = 1; say(0, 'Now tap to hop! Landing stomps the dust away.', 5); }
    if ((saveIn -= dt) <= 0) {
      saveIn = 10;
      store();
    }
    hud(dt);
    world.pace(dt);
  }
  world.update(sim, live || !playing || sim.finished ? dt : 0);
  world.draw(sim, dt);
}
function resize() {
  const box = $('game');
  world?.resize(box.clientWidth || 1, box.clientHeight || 1, two());
  for (const pad of pads) if (pad.id === null) pad.rest();
}
new ResizeObserver(resize).observe($('game'));
if (world) {
  // A half-swept moon turns behind the title.
  sim.steer(0, 0.3, 1);
  for (let i = 0; i < 900; i++) sim.step(1 / 30);
  sim.steer(0, 0, 0);
  sim.events.length = 0;
  resize();
  world.setMoon(sim);
  world.dress(sim);
  hud(1);
  showStart();
  runLoop(tick);
}

// ---- controller ----
// Two controllers play the two of them, and one plays the first.
const padFor = i => ({
  play: () => playing && !dialogOpen(),
  left: [(x, y) => sim?.steer(two() ? i : 0, x, -y), 'Roll'],
  a: [on => on && sim.hop(two() ? i : 0), 'Hop'],
  x: ['#shopButton', 'Shop'],
  start: ['#menuButton', 'Menu'],
  b: null,
  right: null,
});
usePad(padFor(0), padFor(1));
