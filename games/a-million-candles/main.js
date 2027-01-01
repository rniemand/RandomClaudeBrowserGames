// The page: fingers, dialogs, saving and the main loop.

const SLOTS = ['a-million-candles-1', 'a-million-candles-2', 'a-million-candles-3'];
const settingsSlot = new SaveSlot('a-million-candles');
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
const num = n => Math.floor(n).toLocaleString();
// Prices and purses get long, so large ones are shortened.
const money = n => (n < 1e5 ? num(n) : n < 1e6 ? `${num(n / 1e3)}k` : n < 1e9 ? `${(Math.floor(n / 1e4) / 100).toLocaleString()} million` : `${(Math.floor(n / 1e7) / 100).toLocaleString()} billion`);

// ---- fingers ----
// A finger anywhere steers: the stick appears under it, and comes along if the finger goes far.
// A quick tap, a second finger or the Pie button throws a pie.
const REACH = 58;
const throwPie = i => { if (playing && sim.throwPie(i)) pads[i].pie.classList.add('wait'); };
const pads = [...document.querySelectorAll('.pad')].map((el, i) => {
  el.innerHTML = '<div class="stick rest"><i></i></div><div class="pops"></div><p class="say"></p><div class="train"><i></i><span></span></div><button class="pie" hidden>Pie!</button>';
  const find = name => el.querySelector(`.${name}`);
  const pad = { el, i, stick: find('stick'), pops: find('pops'), say: find('say'), train: find('train'), pie: find('pie'), id: null, x: 0, y: 0, keys: { x: 0, y: 0 }, quiet: 0 };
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
    if (pad.id !== null) return void throwPie(i);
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
    if (e.type === 'pointerup' && pad.far < 14 && performance.now() - pad.at < 260) throwPie(i);
    pad.rest();
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  pad.pie.addEventListener('pointerdown', e => {
    e.stopPropagation();
    pad.pie.classList.add('down');
    throwPie(i);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) pad.pie.addEventListener(type, () => pad.pie.classList.remove('down'));
  // For a press that does not come from a pointer, such as a screen reader's.
  pad.pie.addEventListener('click', e => { if (!e.detail) throwPie(i); });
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
  const pie = e.code === 'Space' ? 0 : e.code === 'Enter' ? (two() ? 1 : 0) : -1;
  if (pie >= 0 && document.activeElement?.closest?.('#hud')) return;
  if (pie >= 0 || e.code.startsWith('Arrow')) e.preventDefault();
  if (pie >= 0 && !e.repeat) throwPie(pie);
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

// ---- what happens on the cake ----
const say = (i, text, seconds = 3.5) => {
  const pad = pads[i];
  if (!pad) return;
  pad.say.textContent = text;
  pad.say.classList.add('on');
  pad.quiet = seconds;
};
const sayAll = (text, seconds) => sim.players.forEach((_, i) => say(i, text, seconds));
const pop = (i, text) => {
  const b = element('b', {}, text);
  pads[i].pops.replaceChildren(b); // A newer one takes the place of an older one.
  setTimeout(() => b.remove(), 1300);
};
let toastLeft = 0;
const toast = (image, text, seconds = 4.5) => {
  $('toast').querySelector('img').src = image;
  $('toast').querySelector('p').textContent = text;
  $('toast').classList.add('on');
  toastLeft = seconds;
};
const gramps = (text, seconds) => toast(grampsPicture(), text, seconds);
const shout = text => {
  $('shout').textContent = text;
  $('shout').classList.remove('on');
  void $('shout').offsetWidth;
  $('shout').classList.add('on');
};
const bump = () => {
  $('coins').classList.remove('bump');
  void $('coins').offsetWidth;
  $('coins').classList.add('bump');
};
const PARTY = [0xff4d8d, 0xffd23f, 0x4db8ff, 0x8ad14a, 0xffffff];
const GOLDEN = { colors: [0xffd23f, 0xffb01f, 0xfff0a8], speed: 2.5, up: 5, size: 0.14, life: 0.9 };
const CHAT = [
  'I remember this one. Or was it that one?', 'Is it ready yet?', 'I had teeth when that candle was new.', 'It smells delicious from here.',
  'When I was a boy there were only two numbers.', 'I may have licked a corner. Sorry.', 'Do not mind me. I am only STARVING.', 'My knees are older than your planet.',
  'Is that a candle in my ear?', 'I like the crunchy bits.', 'Who put a penguin on my cake?', 'I once ate a whole Tuesday.', 'You missed one. Only joking. Or am I?',
];
let chatted = 0, wasFull = false, combo = [0, 0], since = [0, 0];

function happen(e) {
  if (e.type === 'pull') {
    combo[e.i] = since[e.i] < 0.5 ? combo[e.i] + 1 : 0;
    since[e.i] = 0;
    sound.pull(combo[e.i] / 2, e.cells.length);
    world.jump(e.cells, e.i);
    return;
  }
  if (e.type === 'blown') {
    for (let k = 0; k < e.cells.length; k += Math.ceil(e.cells.length / 6)) world.puff(sim.cake.x(e.cells[k]), 0.4, sim.cake.z(e.cells[k]), 1, { colors: PARTY, speed: 3, up: 5, size: 0.2 });
    return;
  }
  sound.play(e.type);
  if (e.type === 'full') say(e.i, 'Train full! Follow the yellow arrow to a cart.', wasFull ? 3 : 8);
  else if (e.type === 'sold') {
    if (e.n > sim.room * 0.15) pop(e.i, `+${money(e.coins)}`);
    bump();
    const p = sim.players[e.i];
    world.puff(p.x, 1.2, p.z, 18, GOLDEN);
    if (sim.ups.post === 0) wasFull = true;
  } else if (e.type === 'post') {
    const w = world.players[e.i].wagons.at(-1).group.position;
    world.rocket(w.x, w.z);
  } else if (e.type === 'gold') {
    pop(e.i, `Gold! +${money(e.coins)}`);
    world.puff(e.x, 0.6, e.z, 10, GOLDEN);
  } else if (e.type === 'splat') {
    world.splat(e.x, e.z, e.r);
    if (e.coins) { pop(e.i, `SPLAT! +${money(e.coins)}`); bump(); }
  } else if (e.type === 'bang') {
    world.rocket(e.x, e.z, true);
    world.puff(e.x, 0.6, e.z, 26, { colors: PARTY, speed: 2 + e.r * 1.6, up: 5, size: 0.17, life: 0.8, spread: e.r * 0.4 });
  } else if (e.type === 'plop') world.puff(e.x, 0.3, e.z, Math.min(5, e.n), { colors: PARTY, speed: 2.5, up: 3, size: 0.1, life: 0.5 });
  else if (e.type === 'tug') world.puff(e.x, 0.2, e.z, 10, { colors: [sim.cake.def.icing], speed: 2, up: 2, size: 0.14 });
  else if (e.type === 'number') {
    pop(e.i, `Big ${e.digit}! +${money(e.coins)}`);
    bump();
    world.puff(e.x, 1.2, e.z, 34, { ...GOLDEN, speed: 4, up: 7 });
  } else if (e.type === 'guest') {
    const g = GUESTS[e.who];
    toast(guestPicture(e.who), `You found ${g.name}! “${g.line}”`, 6);
    world.puff(e.x, 1, e.z, 40, { colors: PARTY, speed: 4, up: 6, size: 0.17, life: 1.1 });
    store();
  } else if (e.type === 'tickle') gramps('Ah... aah... AAAH...', 2);
  else if (e.type === 'sneeze') { shout('CHOO!'); gramps('Pardon me.', 2.5); }
  else if (e.type === 'sneezed') { if (e.coins) { pop(0, `+${money(e.coins)}`); bump(); } }
  else if (e.type === 'blow') gramps('Nearly done. I will blow out the rest!', 4);
  else if (e.type === 'done') {
    document.body.classList.add('finished');
    letGo();
    store();
  }
}
// What happens while Gramps eats the cake.
function meal(what) {
  if (!what) return;
  if (what === 'bite') { sound.play('bite'); shout(['CHOMP!', 'MUNCH!', 'GULP!'][Math.max(0, Math.round((world.eating - 1.7) / 1.1))]); }
  else if (what === 'burp') { sound.play('burp'); shout('BUUURP!'); }
  else showDone();
}

let gift = null;
function showDone() {
  const { cake, offer } = sim, { index } = cake, mil = index < MILLION;
  sound.play('done');
  gift = null;
  $('doneTitle').textContent = index === MILLION - 1 ? 'ONE MILLION CANDLES!' : index === MILLION ? 'A million and one!' : `Gramps ate the whole ${cake.def.friend ? 'thing' : cake.def.name}!`;
  $('doneText').textContent = `${index === MILLION - 1 ? 'You did it. Every single one! “Lovely,” says Gramps. “What is for pudding?” ' : index === MILLION ? 'That was quick. Now everybody else wants help with their cakes too. ' : cake.def.friend ? 'It was not even his cake. ' : ''}Bonus: ${money(sim.bonus)} coins.`;
  $('million').hidden = !mil;
  $('millionText').textContent = num(sim.pulled);
  const bar = $('million').querySelector('i');
  bar.style.transform = `scaleX(${before(index) / 1e6})`;
  setTimeout(() => { bar.style.transform = `scaleX(${sim.pulled / 1e6})`; }, 400);
  $('giftTitle').hidden = !offer.length;
  $('go').textContent = index === MILLION - 1 ? 'One year later...' : 'Next cake!';
  const choose = id => {
    gift = id;
    for (const b of $('gifts').children) b.setAttribute('aria-pressed', b.dataset.id === id);
    $('go').disabled = false;
  };
  $('gifts').replaceChildren(...offer.map(id => {
    const g = GIFTS.find(o => o.id === id), b = element('button', { onclick: () => { sound.play('tap'); choose(id); } }, element('b', {}, g.name), element('span', {}, g.about));
    b.dataset.id = id;
    b.setAttribute('aria-pressed', false);
    return b;
  }));
  $('go').disabled = offer.length > 0;
  $('done').showModal();
}
$('go').onclick = () => {
  if (!sim.next(gift ?? undefined)) return;
  $('done').close();
  sound.play('buy');
  enter();
  store();
};
// Shows the cake the players are on now.
function enter() {
  const { cake } = sim, { index, def } = cake;
  document.body.classList.remove('finished');
  toastLeft = 0.01;
  world.setCake(sim);
  world.dress(sim);
  chatted = Math.floor((1 - cake.left / cake.count) * 4);
  const fresh = cake.left === cake.count;
  if (index === MILLION) gramps('I am a million and ONE today. I asked for a small cake this time.', 8);
  else if (index && fresh) gramps(def.friend ? `${def.friend} is ${num(def.count)} years old. I will help with the eating.` : `Next, the ${def.name}! ${num(def.count)} candles. I can almost taste it.`, 6);
  sayAll(index || !fresh ? 'Off you go!' : 'Drag your finger to pull out candles!', index ? 3 : 7);
}

// ---- dialogs ----
function showShop() {
  document.querySelector('.purse b').textContent = money(sim.coins);
  if (!$('cards').children.length) {
    for (const id in UPS) {
      const card = element('button', { id: `buy-${id}` });
      card.innerHTML = '<img alt="" width="96" height="96"><b></b><small></small><span class="dots"></span><span class="price"><i aria-hidden="true"></i><span></span></span>';
      card.onclick = () => {
        if (!sim.buy(id)) return sound.play('no');
        sound.play('buy');
        card.classList.remove('bought');
        void card.offsetWidth;
        card.classList.add('bought');
        if (id === 'pie' && sim.ups.pie === 1) sayAll('Tap to throw a pie!', 7);
        store();
        showShop();
      };
      $('cards').append(card);
    }
  }
  for (const id in UPS) {
    const card = $(`buy-${id}`), cost = sim.cost(id), level = sim.ups[id], can = sim.canBuy(id), open = sim.open(id), next = Math.min(level + 1, TOOLS.length - 1);
    const set = (what, text) => { card.querySelector(what).textContent = text; };
    card.querySelector('img').src = id === 'tool' ? toolPicture(next) : shopPicture(id);
    set('b', !open ? '???' : id === 'tool' ? TOOLS[next].name : UPS[id].name);
    set('small', !open ? `Comes with cake ${UPS[id].from + 1}` : cost === null ? 'You have it all!' : id === 'tool' ? 'Your next tool: more candles at once' : UPS[id].about);
    set('.price span', cost === null ? 'Full' : money(cost));
    card.querySelector('.price').hidden = !open;
    card.querySelector('.price i').hidden = cost === null;
    card.querySelector('.dots').style.setProperty('--part', level / UPS[id].max);
    card.classList.toggle('can', can);
    card.classList.toggle('shut', !open);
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
function showGuests() {
  if (!two()) who = 0;
  $('who').hidden = !two();
  for (const b of $('who').children) b.setAttribute('aria-pressed', Number(b.dataset.who) === who);
  $('guestsTitle').textContent = `Who are you? ${sim.guests.length} of ${GUESTS.length} are here`;
  const me = GUESTS[sim.looks[who]];
  $('line').textContent = me.line ? `${me.name}: “${me.line}”` : `${me.name}, one of the two best waiters in town.`;
  $('faces').replaceChildren(...GUESTS.map((g, k) => {
    if (!sim.guests.includes(k)) return element('span', { ariaLabel: 'Still lost' }, '?');
    const b = element('button', { onclick: () => { sim.looks[who] = k; sound.play('tap'); world.dress(sim); store(); showGuests(); } }, element('img', { src: guestPicture(k), alt: g.name }));
    b.setAttribute('aria-pressed', sim.looks[who] === k);
    return b;
  }));
}
for (const b of $('who').children) b.onclick = () => { who = Number(b.dataset.who); showGuests(); };
$('toGuests').onclick = () => { showGuests(); $('guests').showModal(); };

const colour = c => `#${c.toString(16).padStart(6, '0')}`;
function showMenu() {
  $('sound').textContent = settings.sound ? 'Sound: on' : 'Sound: off';
  $('sure').hidden = true;
  const { index } = sim.cake;
  $('cakesTitle').textContent = `${num(sim.pulled)} candles so far`;
  $('cakes').replaceChildren(...CAKES.slice(0, MILLION).map((c, i) => {
    const dot = element('span', { ariaHidden: 'true' }, i < index ? '✓' : i === index ? '' : '?');
    if (i <= index) dot.style.cssText = `background:${colour(c.icing)};border-color:${colour(c.sponge)}`;
    return element('li', {}, dot, element('b', {}, i <= index ? c.name : 'Not yet'), element('small', {}, num(c.count)));
  }));
  $('mineTitle').hidden = !sim.gifts.length;
  $('mine').replaceChildren(...sim.gifts.map(id => { const g = GIFTS.find(o => o.id === id); return element('li', {}, element('b', {}, g.name), `: ${g.about}`); }));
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
// These must be answered, so Escape does not close them.
for (const id of ['start', 'done', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());

function showStart() {
  playing = false;
  world.title = true;
  for (const b of $('count').children) b.setAttribute('aria-pressed', Number(b.dataset.count) === settings.players);
  $('slots').replaceChildren(...SLOTS.map((key, i) => {
    const s = new SaveSlot(key), stored = s.read();
    const look = whole(stored?.looks?.[0], 0, GUESTS.length - 1), at = whole(stored?.cake, 0, 1e5);
    const b = element('button', {}, element('img', { src: guestPicture(look), alt: '' }), `Game ${i + 1}`, element('small', {}, stored ? `Cake ${at + 1}` : 'New'));
    b.onclick = () => {
      $('start').close();
      begin(s, stored ?? {});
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
  world.title = false;
  wasFull = sim.cake.index > 0 || sim.coins > 0;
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
  shown = Math.abs(sim.coins - shown) < 2 ? sim.coins : shown + (sim.coins - shown) * Math.min(1, dt * 10);
  write('coinText', money(shown));
  const { cake } = sim, part = 1 - cake.left / cake.count;
  write('leftText', `${num(cake.left)} candle${cake.left === 1 ? '' : 's'} left`);
  $('bar').firstElementChild.style.transform = `scaleX(${part})`;
  $('bar').setAttribute('aria-valuenow', Math.floor(part * 100));
  const can = Object.keys(UPS).filter(id => sim.canBuy(id)), key = can.join();
  if (key !== known) {
    if (known !== null && can.length && !known) sayAll('You can buy something in the shop!');
    known = key;
    $('ready').hidden = !can.length;
    write('ready', String(can.length));
    $('shopButton').classList.toggle('hot', can.length > 0);
  }
  const tool = toolPicture(sim.ups.tool), img = $('shopButton').firstElementChild;
  if (img.getAttribute('src') !== tool) img.src = tool;
  sim.players.forEach((p, i) => {
    const pad = pads[i];
    pad.train.firstChild.style.transform = `scaleX(${p.load / sim.room})`;
    pad.train.classList.toggle('full', p.full);
    const text = p.full ? 'Train full!' : 'Train';
    if (pad.train.lastChild.textContent !== text) pad.train.lastChild.textContent = text;
    pad.pie.hidden = !sim.ups.pie || sim.one;
    pad.pie.classList.toggle('wait', p.pie > 0);
    pad.pie.style.setProperty('--wait', p.pie / sim.pieWait);
    if (pad.quiet > 0 && (pad.quiet -= dt) <= 0) pad.say.classList.remove('on');
    since[i] += dt;
  });
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $('toast').classList.remove('on');
  // Gramps has something to say after every quarter of a cake.
  const quarter = Math.floor(part * 4);
  if (quarter > chatted && quarter < 4 && cake.count > 1) {
    chatted = quarter;
    if (toastLeft <= 0) gramps(CHAT[(cake.index * 3 + quarter - 1) % CHAT.length]);
  }
}
function tick(dt) {
  if (!world) return;
  const live = playing && !dialogOpen();
  if (live) {
    if (sim.finished) meal(world.feast(sim, dt));
    else {
      for (let left = dt; left > 1e-6; left -= 1 / 60) sim.step(Math.min(left, 1 / 60));
      const events = sim.events.splice(0);
      for (const e of events) happen(e);
      if ((saveIn -= dt) <= 0) {
        saveIn = 10;
        store();
      }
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
  // A cake with its candles turns behind the title.
  sim.setCake(2);
  world.title = true;
  resize();
  world.setCake(sim);
  world.dress(sim);
  hud(1);
  showStart();
  runLoop(tick);
}

// ---- controller ----
// Two controllers play the two of them, and one plays the first.
const padFor = i => ({
  play: () => playing && !dialogOpen(),
  left: [(x, y) => sim?.steer(two() ? i : 0, x, -y), 'Fly'],
  a: [on => on && throwPie(two() ? i : 0), 'Throw a pie'],
  x: ['#shopButton', 'Shop'],
  start: ['#menuButton', 'Menu'],
  b: null,
  right: null,
});
usePad(padFor(0), padFor(1));
