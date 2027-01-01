// The page: the stage, the wardrobe, shop and worlds, the dialogs, input and saving.

const PLAYERS = 3;
const slotFor = n => new SaveSlot(`kitted-out-${n}`);
const sound = new Sounds();
sound.listen();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let sim = null; // Null until a player is chosen.
let player = 0;
let slot = null;
let tab = 'wardrobe';
let chosen = null; // The skin shown under the wardrobe.
let holding = false;
let holdIn = 0;
let walked = 0;
let saveIn = 0;
let queue = []; // Dialogs waiting for the one before to close.
let drawn = {}; // What was last drawn, so that nothing is drawn twice.

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const fmt = n => (n < 10000 ? Math.floor(n).toLocaleString('en') : short.format(n));
const who = extra => ({ look: sim.look, worn: sim.worn, tiers: sim.tier, ...extra });
const pips = tier => `<span class="pips t${tier}" aria-hidden="true">${'★'.repeat(tier + 1)}</span>`;
const changed = (key, value) => drawn[key] !== value && ((drawn[key] = value), true);

// ---------------------------------------------------------------- saving

function load(n) {
  const data = slotFor(n).read();
  if (!data) return null;
  if (data.version === 1) return new Sim(data);
  slotFor(n).keepDamaged(data);
  return null;
}
function store() {
  if (!sim) return;
  const other = slot.read();
  if (other?.version === 1) sim.take(other);
  sim.seen = Date.now();
  slot.write(sim.save());
}
function comeBack() {
  if (!sim?.seen) return;
  const got = sim.catchUp((Date.now() - sim.seen) / 1000);
  sim.seen = Date.now();
  if (!got || !got.coins) return;
  const names = got.parcels.filter(e => e.type === 'parcel');
  const fresh = names.filter(e => e.fresh).length;
  const best = Math.max(-1, ...names.map(e => e.tier));
  queue.push(() => reveal({
    art: portrait(who()),
    title: 'Welcome back!',
    text: `You earned ${fmt(got.coins)} coins${names.length ? `, and ${plural(names.length, 'parcel')} waited on the doorstep. The best was ${TIERS[best]}${fresh ? `, and ${plural(fresh, 'skin')} ${fresh === 1 ? 'is' : 'are'} new` : ''}` : ''}.`,
    tier: best,
  }));
  for (const e of got.parcels) if (e.type !== 'parcel') onEvent(e);
}

// ---------------------------------------------------------------- choosing a player

function showStart() {
  store();
  sim = null;
  holding = false;
  queue = [];
  $('players').replaceChildren(...Array.from({ length: PLAYERS }, (_, i) => {
    const n = i + 1;
    const s = load(n);
    const button = element('button', { className: 'player' });
    button.innerHTML = s ? portrait({ look: s.look, worn: s.worn, tiers: s.tier }) : `<svg viewBox="-40 -22 320 316" class="shadow" aria-hidden="true">${avatar({ look: { skin: 0, hair: 0, colour: 0 }, worn: {}, tiers: {} })}</svg>`;
    button.append(element('b', {}, `Player ${n}`), element('span', {}, s ? `${s.legends} of ${SKINS.length} legendary` : 'New game'));
    button.onclick = () => begin(n, s);
    return button;
  }));
  if (!$('start').open) $('start').showModal();
}
function begin(n, saved) {
  player = n;
  slot = slotFor(n);
  sim = saved ?? new Sim();
  drawn = {};
  chosen = null;
  tab = 'wardrobe';
  sound.on = sim.sound;
  sound.setOn(sim.sound);
  $('start').close();
  $('toasts').replaceChildren();
  if (saved) comeBack();
  else queue.push(showMirror);
  // The parcels of a photo that was taken just before leaving.
  if (sim.offer.length) queue.push(showOffer);
  store();
  sim.events.push({ type: 'next' });
  showTab(tab);
}
$('start').addEventListener('cancel', e => e.preventDefault());

// ---------------------------------------------------------------- dialogs

function showMirror() {
  const draw = () => { $('mirrorMe').innerHTML = portrait(who()); };
  const kinds = [['skin', 'Skin', SKIN_TONES], ['hair', 'Hair', null], ['colour', 'Hair colour', HAIR_TONES]];
  $('choices').replaceChildren(...kinds.map(([key, name, tones]) => {
    const set = element('div', { className: 'swatches' });
    set.role = 'group';
    set.ariaLabel = name;
    for (let i = 0; i < LOOKS[key]; i++) {
      const b = element('button', {});
      b.ariaLabel = `${name} ${i + 1}`;
      b.ariaPressed = sim.look[key] === i;
      if (tones) b.style.background = tones[i];
      else b.innerHTML = `<svg viewBox="24 8 192 172" aria-hidden="true">${avatar({ look: { ...sim.look, hair: i }, worn: {}, tiers: {} })}</svg>`;
      b.onclick = () => {
        sim.look[key] = i;
        [...set.children].forEach((c, j) => { c.ariaPressed = i === j; });
        sound.play('wear');
        draw();
        store();
      };
      set.append(b);
    }
    return element('div', {}, element('h3', {}, name), set);
  }));
  draw();
  $('mirror').showModal();
}
function reveal({ art, title, text, tier = 2, go = 'Nice!', big = false }) {
  $('revealArt').innerHTML = art;
  write('revealTitle', title);
  write('revealText', text);
  write('revealGo', go);
  $('reveal').className = `t${tier}${big ? ' grand' : ''}`;
  $('reveal').showModal();
  confetti($('revealArt'), big ? 60 : 12 + tier * 8, $('reveal'));
}
function showUpgrade(id) {
  const tier = sim.tier[id];
  sound.play('upgrade', tier);
  reveal({ art: icon(id, tier), title: `${TIERS[tier]} ${SKIN[id].name}`, text: `${MADE_OF[tier]} ${tier === TOP ? 'You did it!' : ''}`, tier });
}
function showOffer() {
  write('offerTitle', sim.chance() < 0.5 ? CHEERS[0] : CHEERS[1 + Math.floor(sim.chance() * (CHEERS.length - 1))]);
  $('polaroid').innerHTML = portrait(who());
  $('offers').replaceChildren(...sim.offer.map(({ id, tier }, i) => {
    const b = element('button', { className: `card t${tier}` });
    b.innerHTML = `${icon(id, tier)}<b>${SKIN[id].name}</b>${pips(tier)}<span>${TIERS[tier]}</span><span>${sim.tier[id] < 0 ? 'New!' : `+${PATCHES[tier]} patches`}</span>`;
    b.onclick = () => {
      if (!sim.choose(i)) return;
      $('offer').close();
      store();
    };
    return b;
  }));
  $('offer').showModal();
}
$('offer').addEventListener('cancel', e => e.preventDefault());
document.querySelectorAll('dialog .close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });

$('menuButton').onclick = () => {
  write('sound', sim.sound ? 'Sound is on' : 'Sound is off');
  $('odds').textContent = `Now: ${sim.odds.map((o, i) => `${TIERS[i]} ${(o * 100).toFixed(o < 0.02 ? 1 : 0)}%`).join(', ')}. Lucky socks make this better, and every 10th parcel is Rare or better.`;
  $('sure').hidden = true;
  $('menu').showModal();
};
$('toMirror').onclick = () => { $('menu').close(); showMirror(); };
$('toPlayers').onclick = () => { $('menu').close(); showStart(); };
$('sound').onclick = () => {
  sim.sound = !sim.sound;
  sound.setOn(sim.sound);
  write('sound', sim.sound ? 'Sound is on' : 'Sound is off');
  store();
};
$('reset').onclick = () => { $('sure').hidden = false; $('no').focus(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => {
  const { look, sound: on } = sim;
  const next = new Sim({ look, sound: on });
  slot.write(next.save()); // Not store(), which would bring the old skins back.
  $('menu').close();
  begin(player, next);
};

// ---------------------------------------------------------------- the panel

function showTab(name) {
  tab = name;
  for (const b of $('tabs').children) b.ariaPressed = b.dataset.tab === name;
  for (const s of ['wardrobe', 'shop', 'worlds']) $(s).hidden = s !== name;
  $('panel').scrollTop = 0;
  showPanel();
}
for (const b of $('tabs').children) b.onclick = () => showTab(b.dataset.tab);

const cells = Object.fromEntries(SKINS.map(s => {
  const b = element('button', { className: 'cell' });
  b.onclick = () => {
    chosen = s.id;
    if (sim.ready(s.id)) upgrade(s.id);
    else if (sim.wear(s.id)) sound.play('wear');
    showPanel();
  };
  return [s.id, b];
}));
$('grid').append(...Object.values(cells));

function upgrade(id) {
  if (!sim.upgrade(id)) return;
  chosen = id;
  // The look of a skin you just improved deserves to be seen.
  sim.worn[SKIN[id].slot] = id;
  sim.goals();
  store();
  showUpgrade(id);
}
$('upgrade').onclick = () => {
  const next = SKINS.find(s => sim.ready(s.id));
  if (next) upgrade(next.id);
  showPanel();
};
const readyOnes = () => SKINS.filter(s => sim.ready(s.id)).length;
const share = id => {
  const tier = Math.max(0, sim.tier[id]);
  return tier === TOP ? 1 : Math.min(1, sim.patches[id] / PATCHES[tier + 1]);
};

function showPanel() {
  if (!sim) return;
  const ready = readyOnes();
  const canBuy = Object.keys(UPS).some(k => sim.cost(k) !== null && sim.cost(k) <= sim.coins);
  if (changed('badges', [ready, canBuy, sim.shootReady, sim.open, sim.world].join())) {
    const [w, s, m] = $('tabs').children;
    w.classList.toggle('badge', ready > 0 || !!sim.shootReady);
    s.classList.toggle('badge', canBuy);
    m.classList.toggle('badge', sim.world < sim.open - 1);
  }
  if (tab === 'wardrobe') showWardrobe(ready);
  else if (tab === 'shop') showShop();
  else showWorlds();
}
function showWardrobe(ready) {
  $('upgrade').hidden = !ready;
  write('upgrade', `Upgrade a skin! ${ready > 1 ? `(${ready} ready)` : ''}`);
  for (const s of SKINS) {
    const { id } = s;
    const tier = sim.tier[id];
    const on = sim.worn[s.slot] === id;
    const locked = s.world >= sim.open;
    if (!changed(id, [tier, sim.patches[id], on, locked, sim.wish === id, chosen === id].join())) continue;
    const b = cells[id];
    b.className = `cell t${tier}${on ? ' on' : ''}${locked ? ' locked' : ''}${sim.ready(id) ? ' ready' : ''}${chosen === id ? ' chosen' : ''}`;
    b.innerHTML = `${icon(id, tier)}${sim.wish === id ? '<em>Wish</em>' : ''}${tier >= 0 ? `<i style="--share:${share(id)}"></i>` : ''}`;
    b.ariaLabel = `${s.name}, ${tier < 0 ? 'not found yet' : TIERS[tier]}${on ? ', wearing it' : ''}${sim.ready(id) ? ', ready to upgrade' : ''}`;
  }
  showDetail();
  showJob();
}
function showDetail() {
  const id = chosen;
  if (!changed('detail', id && [id, sim.tier[id], sim.patches[id], sim.wish, sim.open, Object.values(sim.worn)].join())) return;
  if (!id) {
    $('detail').replaceChildren(element('p', {}, 'Press a skin to wear it or take it off. Press a shadow to see where to find it.'));
    return;
  }
  const s = SKIN[id];
  const tier = sim.tier[id];
  const words = element('div', {}, element('b', {}, tier < 0 ? `${s.name}?` : `${TIERS[tier]} ${s.name}`));
  words.append(element('span', {}, tier === TOP ? MADE_OF[TOP] : tier < 0 ? `Hidden in ${NAMES[WORLDS[s.world].id].place}.${s.world < sim.open ? '' : ' You cannot go there yet.'}` : `${sim.patches[id]} of ${PATCHES[tier + 1]} patches for ${TIERS[tier + 1]}`));
  $('detail').replaceChildren(words);
  if (sim.patches[id] < PATCHES[TOP] && s.world < sim.open) {
    const wish = element('button', {}, sim.wish === id ? 'Stop wishing' : 'Wish for it');
    wish.onclick = () => {
      sim.setWish(id);
      sound.play('wear');
      store();
      showPanel();
    };
    $('detail').append(wish);
  }
}
function wishText(w) {
  if (w.kind === 'theme') return `${w.n} ${NAMES[WORLDS[w.world].id].theme} ${w.n === 1 ? 'thing' : 'things'}`;
  if (w.kind === 'skin') return SKIN[w.id].name;
  if (w.kind === 'bare') return BARE[w.slot];
  if (w.kind === 'mix') return `Things from ${w.n} worlds`;
  return w.tier === TOP ? 'Something Legendary' : `Something ${TIERS[w.tier]} or better`;
}
function showJob() {
  const { shoot } = sim;
  if (!shoot) {
    const wait = Math.ceil(sim.shootIn);
    const text = sim.owned().length < 3 ? 'Find 3 skins to get your first photo job.' : !sim.unfinished().length ? 'No more photo jobs. You are a legend.' : `Next photo job in ${wait} seconds.`;
    if (changed('job', text)) $('job').replaceChildren(element('p', { className: 'quiet' }, text));
    return;
  }
  if (!changed('job', JSON.stringify([shoot, sim.worn, sim.tier]))) return;
  const list = element('ul', {}, ...shoot.wishes.map(w => {
    const ok = sim.meets(w);
    return element('li', { className: ok ? 'ok' : '' }, `${ok ? '✓' : '○'} ${wishText(w)}`);
  }));
  const go = element('button', { className: 'main' }, 'Take photo');
  go.disabled = !sim.shootReady;
  go.onclick = photo;
  const help = element('button', {}, 'Dress me');
  help.hidden = sim.shootReady;
  help.onclick = () => {
    sim.worn = { ...shoot.like };
    sim.goals();
    sound.play('wear');
    showPanel();
  };
  $('job').replaceChildren(element('b', {}, `Photo job: ${CLIENTS[shoot.who]}`), list, element('div', { className: 'row' }, go, help));
}
function photo() {
  if (!sim.takePhoto()) return;
  sound.play('photo');
  store();
  showPanel();
  queue.push(showOffer);
}

function effect(k) {
  const l = sim.ups[k];
  if (k === 'bop') return `Strength ${fmt(sim.strength)}`;
  if (k === 'purse') return `${fmt(sim.pay)} coins each here`;
  if (k === 'snips') return `A parcel every ${sim.perParcel} pops`;
  if (k === 'luck') return `Rare or better: ${(sim.odds.slice(2).reduce((a, b) => a + b) * 100).toFixed(1)}%`;
  return `Level ${l} of ${UPS[k].max}`;
}
const goods = Object.fromEntries(Object.keys(UPS).map(k => {
  const now = element('span');
  const button = element('button', { className: 'main' });
  button.onclick = () => {
    if (!sim.buy(k)) return;
    sound.play('buy');
    showPanel();
  };
  $('shop').append(element('div', { className: 'good' }, element('div', {}, element('b', {}, UPS[k].name), element('span', {}, UPS[k].text), now), button));
  return [k, { now, button }];
}));
function showShop() {
  for (const k in goods) {
    const cost = sim.cost(k);
    const { now, button } = goods[k];
    const poor = cost === null || cost > sim.coins;
    if (!changed(`shop ${k}`, [effect(k), cost, poor].join())) continue;
    now.textContent = effect(k);
    button.textContent = cost === null ? 'Best!' : `${fmt(cost)} coins`;
    button.ariaLabel = `${UPS[k].name}, ${button.textContent}`;
    button.setAttribute('aria-disabled', poor);
  }
}
function showWorlds() {
  if (!changed('worlds', [sim.world, sim.open, sim.pops, Object.values(sim.tier)].join())) return;
  $('worlds').replaceChildren(...WORLDS.map((w, i) => {
    const open = i < sim.open;
    const n = SKINS.filter(s => s.world === i && sim.tier[s.id] === TOP).length;
    const art = element('div', { className: 'art' });
    art.innerHTML = pinata(i);
    const left = Math.max(0, (w.giant ?? 0) - sim.pops[i]);
    const text = !open ? `Beat the giant piñata of ${NAMES[WORLDS[i - 1].id].place} to get here.`
      : i === sim.open - 1 && w.giant ? (left ? `The giant piñata comes in ${plural(left, 'pop')}.` : 'The giant piñata is here!') : `${w.coins} coins a piñata, before extras.`;
    const row = element('div', { className: `world${open ? '' : ' closed'}` }, art, element('div', {}, element('b', {}, NAMES[w.id].place), element('span', {}, open ? `${NAMES[w.id].theme} skins: ${n} of 6 legendary` : `${NAMES[w.id].theme} skins`), element('span', {}, text)));
    if (open) {
      const go = element('button', { className: i === sim.world ? '' : 'main' }, i === sim.world ? 'Here' : 'Go');
      go.ariaLabel = `${go.textContent}: ${NAMES[w.id].place}`;
      go.disabled = i === sim.world;
      go.onclick = () => {
        sim.travel(i);
        sound.play('wear');
        store();
        showPanel();
      };
      row.append(go);
    }
    return row;
  }));
}

// ---------------------------------------------------------------- the stage

const play = (el, frames, options) => !calm.matches && el?.animate(frames, options);
function confetti(from, many, inside = $('sparks')) {
  if (calm.matches) return;
  const box = from.getBoundingClientRect();
  const home = inside === $('sparks') ? $('stage').getBoundingClientRect() : inside.getBoundingClientRect();
  const x = box.left + box.width / 2 - home.left;
  const y = box.top + box.height / 2 - home.top;
  for (let i = 0; i < many; i++) {
    const bit = element('i', { className: 'bit' });
    bit.style.background = ['#ff5b6e', '#ffd23f', '#35d3c4', '#7a52e0', '#57c26a'][i % 5];
    inside.append(bit);
    const a = Math.random() * 6.28;
    const far = 60 + Math.random() * 130;
    bit.animate([
      { transform: `translate(${x}px, ${y}px) rotate(0)`, opacity: 1 },
      { transform: `translate(${x + Math.cos(a) * far}px, ${y + Math.sin(a) * far - 30}px) rotate(300deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
      { transform: `translate(${x + Math.cos(a) * far * 1.4}px, ${y + Math.sin(a) * far + 170}px) rotate(700deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => bit.remove();
  }
}
function shout(text, good = false) {
  $('shout').textContent = text;
  $('shout').className = '';
  void $('shout').offsetWidth;
  $('shout').className = good ? 'go good' : 'go';
}
function toast({ id, tier, fresh }) {
  const li = element('li', { className: `t${tier}` });
  li.innerHTML = `${icon(id, tier)}<div><b>${fresh ? 'New! ' : ''}${SKIN[id].name}</b>${pips(tier)} ${TIERS[tier]} +${PATCHES[tier]}</div>`;
  $('toasts').prepend(li);
  while ($('toasts').children.length > 2) $('toasts').lastChild.remove();
  setTimeout(() => li.remove(), 3200);
}

function onEvent(e) {
  if (e.type === 'next') {
    $('pinata').innerHTML = pinata(sim.world, sim);
    $('target').className = sim.giant ? 'giant' : '';
    if (sim.giant) shout('Giant piñata!');
  } else if (e.type === 'hit') {
    sound.play('bop');
    play($('me').querySelector('.arm'), [{ transform: 'rotate(-28deg)' }, { transform: 'rotate(62deg)', offset: 0.4 }, { transform: 'none' }], { duration: 210 });
    play($('pinata').firstChild, [{ transform: 'rotate(0)' }, { transform: 'rotate(-13deg) scale(.96)', offset: 0.3 }, { transform: 'rotate(6deg)', offset: 0.7 }, { transform: 'none' }], { duration: 260 });
  } else if (e.type === 'pop') {
    sound.play('pop');
    confetti($('pinata'), e.giant ? 40 : 10);
    shout(`+${fmt(e.coins)}`, true);
  } else if (e.type === 'parcel') {
    sound.play('parcel', e.tier);
    toast(e);
    if (e.fresh && e.tier === TOP) queue.push(() => showUpgrade(e.id));
  } else if (e.type === 'party') {
    sound.play('party');
    shout('Party time!');
  } else if (e.type === 'open') {
    const w = WORLDS[e.world].id;
    queue.push(() => {
      sound.play('upgrade', 3);
      reveal({ art: pinata(e.world), title: `You can go to ${NAMES[w].place}!`, text: `Find ${NAMES[w].theme} skins there. The piñatas are tougher, so visit the shop first if they take long. Press Worlds to go.`, tier: 3 });
      showTab('worlds');
    });
    store();
  } else if (e.type === 'shoot') shout('New photo job!');
  else if (e.type === 'legend') {
    queue.push(() => {
      sound.play('win');
      reveal({ art: portrait(who()), title: 'You are fully legendary!', text: `Legendary from top to toe. Everybody is staring. Can you make all ${SKINS.length} skins legendary?`, tier: TOP, go: 'I know!', big: true });
    });
    store();
  } else if (e.type === 'complete') {
    queue.push(() => {
      sound.play('win');
      reveal({ art: portrait(who()), title: 'The whole wardrobe is legendary!', text: `All ${SKINS.length} skins. There is nothing left to find. You can keep playing and dress up however you like.`, tier: TOP, go: 'Take a bow', big: true });
    });
    store();
  }
}

function showStage(dt) {
  if (changed('scene', sim.world)) {
    const s = scene(sim.world);
    $('stage').style.background = s.sky;
    $('far').style.backgroundImage = s.far;
    $('near').style.backgroundImage = s.near;
    $('near').style.backgroundColor = s.ground;
  }
  if (changed('me', JSON.stringify([sim.look, sim.worn, SLOTS.map(s => sim.tier[sim.worn[s]])]))) {
    $('me').innerHTML = portrait(who({ hammer: true }));
    $('goal').innerHTML = `${SLOTS.map(s => `<i class="${sim.tier[sim.worn[s]] === TOP ? 'got' : ''}">★</i>`).join('')}<span>${sim.wornLegends} of 6 legendary</span>`;
  }
  const walking = sim.wait > 0;
  if (walking) walked += dt * 260;
  if (!calm.matches) {
    const tile = $('near').clientHeight * 8;
    $('near').style.transform = `translateX(${-(walked % tile)}px)`;
    const back = $('far').clientHeight * (800 / 300);
    $('far').style.transform = `translateX(${-((walked * 0.25) % back)}px)`;
  }
  $('me').classList.toggle('walk', walking);
  $('target').style.transform = `translateX(${walking ? Math.max(0, sim.wait / sim.gap) * 75 : 0}cqw)`;
  $('hp').firstChild.style.transform = `scaleX(${Math.max(0, sim.hp / sim.full)})`;
  $('stage').classList.toggle('party', sim.party > 0);
  write('coins', `${fmt(sim.coins)} coins`);
  const left = Math.max(1, sim.perParcel - sim.toParcel);
  write('parcelText', sim.unfinished().length ? `Parcel in ${plural(left, 'pop')}` : 'No parcels left!');
  $('parcelMeter').firstChild.style.transform = `scaleX(${Math.min(1, sim.toParcel / sim.perParcel)})`;
  write('partyText', sim.party ? 'Double everything!' : 'Bop to start a party');
  $('partyMeter').firstChild.style.transform = `scaleX(${sim.party ? sim.party / PARTY : sim.fever / PARTY_AT})`;
}

let panelIn = 0;
function tick(dt) {
  if (!sim) return;
  if (!dialogOpen() && queue.length) queue.shift()();
  // Dialogs stop your hand, not the game.
  if (dialogOpen()) holding = false;
  sim.step(dt);
  if (holding && (holdIn -= dt) <= 0) {
    holdIn = HOLD;
    bop();
  }
  for (const e of sim.events.splice(0)) onEvent(e);
  showStage(dt);
  if ((panelIn -= dt) <= 0) {
    panelIn = 0.2;
    showPanel();
  }
  if ((saveIn += dt) > 10) {
    saveIn = 0;
    store();
  }
}

// ---------------------------------------------------------------- input

function bop() {
  $('hint').hidden = true;
  sim.bop();
}
function hold() {
  if (!sim || dialogOpen()) return;
  holding = true;
  holdIn = HOLD;
  bop();
}
const letGo = () => { holding = false; };
$('stage').addEventListener('pointerdown', e => { if (e.button === 0) hold(); });
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, letGo);
$('stage').addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  if (document.activeElement !== document.body && document.activeElement !== $('stage')) return;
  e.preventDefault();
  if (!e.repeat) hold();
});
document.addEventListener('keyup', letGo);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo();
    store();
  } else comeBack();
});
window.addEventListener('pagehide', store);

showStart();
runLoop(tick);

// ---- controller ----
usePad({
  x: ['Space', 'Bop'],
  lb: ['last #tabs [data-tab]', 'Tab before'],
  rb: ['next #tabs [data-tab]', 'Next tab'],
  b: null,
  start: ['#menuButton', 'Menu'],
});
