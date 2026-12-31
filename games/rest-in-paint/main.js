// The page of Rest in Paint: fingers, mouse and keys, the shop, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`rest-in-paint-${n}`));
const settingsSlot = new SaveSlot('rest-in-paint');
const stored = settingsSlot.read() ?? {}, coarse = matchMedia('(pointer: coarse)').matches;
const settings = { sound: stored.sound !== false, auto: typeof stored.auto === 'boolean' ? stored.auto : coarse, turn: stored.turn >= 0.4 && stored.turn <= 2 ? stored.turn : 1 };
const sound = new Sound();
sound.on = settings.sound;
sound.listen();

let sim = new Sim(), slot = null, stopped = false, world = null, fingers = coarse, later = 0, then = null, sinceSave = 0;

const LETTERS = ['', 'k', 'm', 'bn', 'tn', 'qd'];
const short = n => {
  if (n < 10000) return Math.floor(n).toLocaleString('en');
  const step = Math.min(Math.floor(Math.log10(n) / 3), LETTERS.length - 1), v = n / 1000 ** step;
  return `${v >= 100 ? Math.floor(v).toLocaleString('en') : (Math.floor(v * 10) / 10)}${LETTERS[step]}`;
};
const playing = () => slot && !stopped && !dialogOpen() && sim.phase === 'fight';

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write(sim.save());
};
const saveSettings = () => settingsSlot.write(settings);
addEventListener('storage', e => {
  if (!slot || stopped || e.key !== slot.key) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  document.exitPointerLock?.();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
$('elsewhere').addEventListener('cancel', e => e.preventDefault());
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  save();
  pause();
});

// ---- messages ----
let toastFor = 0;
const waiting = [];
// `html` is only ever text from this game.
function toast(html, seconds = 2.6) {
  if (toastFor > 0.4) { waiting.push([html, seconds]); toastFor = Math.min(toastFor, 1.8); return; }
  $('toast').innerHTML = html;
  $('toast').classList.add('on');
  toastFor = seconds;
}
const quiet = () => { waiting.length = 0; toastFor = 0; $('toast').classList.remove('on'); };
function pop(e) {
  const at = world.onScreen(e.x, e.y + 0.3, e.z);
  if (!at) return;
  const b = element('b', { textContent: `+${short(e.pay)}`, className: e.head ? 'head' : '' });
  b.style.left = `${at[0] * 100}%`;
  b.style.top = `${at[1] * 100}%`;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  // A hidden page never ends an animation.
  while ($('pops').children.length > 10) $('pops').firstChild.remove();
}
const FRESH = {
  jogger: 'Joggers! They are quick, but thin on paint.', bucket: 'Bucket heads! Aim lower, or knock the bucket off.', gardener: 'Gardeners! They throw turnips. Step aside, or shoot them down.', builder: 'Builders! Big, slow, and they take a lot of paint.',
};
const mark = head => {
  const b = $('cross').lastElementChild;
  b.className = '';
  void b.offsetWidth;
  b.className = head ? 'on head' : 'on';
};
function happen(e) {
  world.happen(e, sim);
  if (e.type === 'fire') sound.play('fire', e.gun);
  if (e.type === 'hit') {
    sound.play(e.clang ? 'clang' : e.head ? 'head' : 'hit');
    if (e.mine) mark(e.head && !e.clang);
  }
  if (['splat', 'throw', 'loaded', 'swap', 'bubble'].includes(e.type)) sound.play(e.type);
  if (e.type === 'swat' || e.type === 'mush') sound.play('splat');
  if (e.type === 'hat') sound.play('clang');
  if (e.type === 'reload') sound.play('reload', e.length);
  if (e.type === 'splosh') { sound.play('splosh', e.bomb ? 1 : 0); if (!e.bomb) mark(false); }
  if (e.type === 'heal') sound.play('heal');
  if (e.type === 'rest') {
    sound.play('rest', e.combo - 1);
    pop(e);
    if (e.combo >= 3) write('combo', `${e.combo} in a row!`);
  }
  if (e.type === 'warn') sound.play('warn');
  if (e.type === 'hug') {
    sound.play('hug');
    $('hurt').classList.add('on');
    setTimeout(() => $('hurt').classList.remove('on'), 120);
  }
  if (e.type === 'pick') {
    sound.play(e.kind === 'rainbow' ? 'rainbow' : 'coin');
    if (e.kind === 'rainbow') toast('<b>Rainbow paint!</b>It never runs out. Go!', 1.6);
    if (e.kind === 'purse') toast(`<b>+${short(e.pay)}</b>Found some coins`, 1.3);
  }
  if (e.type === 'wave') {
    sound.play('wave');
    toast(`<b>Wave ${e.wave}</b>${FRESH[e.fresh] ?? (e.wave === 1 ? 'Here they come, down the street.' : '')}`, e.fresh ? 4 : 2.4);
    if (e.wave === 1) toast(fingers ? 'Left thumb walks, right thumb looks around.' : 'WASD walks. Aim with the mouse and hold the button.', 4);
  }
  if (e.type === 'boss') { sound.play('boss'); toast(`<b>${e.boss.name}</b>is up as well`, 2.6); }
  if (e.type === 'medal') { sound.play('medal'); toast(`<b>${e.medal.name}</b>Medal won: +${plural(e.medal.suns, 'sun')}`, 2.6); }
  if (e.type === 'clear') {
    sound.play('clear');
    toast(`<b>Wave ${e.wave} is asleep!</b>+${short(e.bonus)} coins${e.clean ? '. Not one hug!' : ''}`, 2.4);
    save();
    later = 2.6;
    then = () => { if (e.grand) { $('won').showModal(); $('won').onclose = afterWave; } else afterWave(); };
  }
  if (e.type === 'lost') {
    sound.play('lost');
    toast('<b>Hugged to bits!</b>Sit down for a moment.', 2);
    save();
    later = 2.2;
    then = () => openCamp(`Wave ${e.wave} got you`, 'You keep your coins. Spend them and have another go.');
  }
}

// ---- between waves ----
const afterWave = () => {
  if (sim.gift) openGift();
  else openCamp(sim.wave > 1 ? `Wave ${sim.wave - 1} is asleep` : 'The night begins', sim.wave % 5 === 0 ? 'Somebody big is coming next.' : 'Time to spend some coins.');
};
function openGift() {
  document.exitPointerLock?.();
  $('gifts').replaceChildren(...sim.gift.map(id => {
    const b = element('button', {}, element('b', { textContent: PERKS[id].name }), PERKS[id].text + (sim.perks[id] ? ` (you have ${sim.perks[id]})` : ''));
    b.onclick = () => { sim.choose(id); sound.play('buy'); save(); $('gift').close(); afterWave(); };
    return b;
  }));
  $('gift').showModal();
}
$('gift').addEventListener('cancel', e => e.preventDefault());

let tab = 'Shop';
const cards = {}, pics = {};
const card = (id, name, text, pic) => {
  const b = element('button', { className: pic ? 'pic' : '' });
  if (pic) b.append(element('img', { alt: '', src: pic }));
  b.cost = element('span', { className: 'cost' });
  b.note = element('small', { textContent: text });
  b.title2 = element('b', { textContent: name });
  b.append(b.title2, b.cost, b.note);
  return (cards[id] = b);
};
function buildCamp() {
  $('guns').replaceChildren(...GUNS.map(g => {
    const b = card(g.id, g.name, g.text, pics[g.id]);
    b.onclick = () => { if (sim.guns.includes(g.id)) { sim.take(g.id); sound.play('swap'); } else if (sim.buy(g.id)) sound.play('buy'); done(); };
    return b;
  }));
  $('ups').replaceChildren(...Object.entries(UPS).map(([id, u]) => {
    const b = card(id, u.name, u.text);
    b.onclick = () => { if (sim.buy(id)) sound.play('buy'); done(); };
    return b;
  }));
  $('evers').replaceChildren(...Object.entries(SUNS).map(([id, u]) => {
    const b = card(id, u.name, u.text);
    b.onclick = () => { if (sim.buySun(id)) sound.play('buy'); done(); };
    return b;
  }));
}
const done = () => { flushQuietly(); save(); showCamp(); };
// Medals won in the shop are told there, not in the street.
const flushQuietly = () => {
  for (const e of sim.events) if (e.type === 'medal') { sound.play('medal'); write('campText', `Medal won: ${e.medal.name}. +${plural(e.medal.suns, 'sun')}`); }
  sim.events.length = 0;
};
function showCamp() {
  write('campCoins', short(sim.coins));
  write('campSuns', short(sim.suns));
  write('campMedals', `${sim.medals.length}/${MEDALS.length}`);
  for (const t of ['Shop', 'Suns', 'Medals']) {
    $(`tab${t}`).setAttribute('aria-selected', t === tab);
    $(t.toLowerCase()).hidden = t !== tab;
  }
  const { cost } = { cost: (b, price, kind, can) => { b.cost.className = `cost ${kind}`; b.cost.textContent = price === Infinity ? 'Full' : short(price); if (price === Infinity) b.cost.className = 'cost'; b.disabled = !can; } };
  for (const g of GUNS) {
    const b = cards[g.id], own = sim.guns.includes(g.id);
    if (own) { b.cost.className = 'cost'; b.cost.textContent = sim.gun === g.id ? 'In hand' : 'Yours'; b.disabled = false; } else cost(b, g.cost, 'coin', sim.canBuy(g.id));
    b.classList.toggle('on', sim.gun === g.id);
  }
  for (const id in UPS) { cost(cards[id], sim.cost(id), 'coin', sim.canBuy(id)); cards[id].title2.textContent = UPS[id].name + (sim.ups[id] ? ` ${sim.ups[id]}` : ''); }
  for (const id in SUNS) { cost(cards[id], sim.sunCost(id), 'sun', sim.sunCost(id) <= sim.suns); cards[id].title2.textContent = SUNS[id].name + (sim.ever[id] ? ` ${sim.ever[id]}` : ''); }
  const have = Object.keys(PERKS).filter(id => sim.perks[id]);
  $('perksTitle').hidden = $('perks').hidden = !have.length;
  write('perks', have.map(id => PERKS[id].name + (sim.perks[id] > 1 ? ` ×${sim.perks[id]}` : '')).join(', '));
  const suns = sim.dawnSuns, next = SEASONS[(sim.dawns + 1) % SEASONS.length].name.toLowerCase();
  write('dawnText', suns ? `Everybody goes home, and you get ${plural(suns, 'sun')}. You start over from ${sim.ever.early ? `wave ${1 + 3 * sim.ever.early}` : 'the first wave'}, on a ${next}. Going further first brings more.` : `Clear wave ${DAWN_WAVE} and you can start over with suns, which make you stronger for ever.`);
  write('dawn', suns ? `+${plural(suns, 'sun')}` : `Wave ${sim.top} of ${DAWN_WAVE + 1}`);
  $('dawn').disabled = !suns;
  const cheap = Object.keys(SUNS).some(id => sim.sunCost(id) <= sim.suns);
  $('tabSuns').classList.toggle('new', cheap || (suns > 0 && sim.tired > 1));
  write('next', `${sim.tired ? 'Try' : 'Start'} wave ${sim.wave}`);
  $('medalList').replaceChildren(...MEDALS.map(m => {
    const got = sim.medals.includes(m.id), [n, need] = m.of(sim);
    return element('li', { className: got ? 'got' : '' }, element('b', { textContent: m.name }), ` ${got ? '✓' : ''}`, element('small', { textContent: `${m.text}. ${got ? 'Won' : `${short(Math.min(n, need))} of ${short(need)}`}, ${plural(m.suns, 'sun')}` }));
  }));
}
function openCamp(title, text) {
  document.exitPointerLock?.();
  release();
  if (sim.tired > 1 && sim.dawnSuns) text = 'Stuck? Have a look at Sunrise.';
  write('campTitle', title);
  write('campText', text);
  $('dawnSure').hidden = true;
  tab = 'Shop';
  showCamp();
  if (!$('camp').open) $('camp').showModal();
  document.querySelector('#camp .scroll').scrollTop = 0;
}
for (const t of ['Shop', 'Suns', 'Medals']) $(`tab${t}`).onclick = () => { tab = t; showCamp(); };
$('camp').addEventListener('cancel', e => e.preventDefault());
$('next').onclick = () => {
  $('camp').close();
  quiet();
  sim.start();
  world.lost = 0;
  lock();
  save();
};
$('dawn').onclick = () => { $('dawnSure').hidden = false; $('dawnYes').focus(); };
$('dawnNo').onclick = () => { $('dawnSure').hidden = true; };
$('dawnYes').onclick = () => {
  const got = sim.dawn();
  if (!got) return;
  sound.play('dawn');
  world.reset(sim);
  $('dawnSure').hidden = true;
  write('campTitle', 'Good morning!');
  write('campText', `${plural(got, 'sun')} for you. It is a ${SEASONS[sim.dawns % SEASONS.length].name.toLowerCase()} now.`);
  tab = 'Suns';
  sim.events.length = 0;
  save();
  showCamp();
};

// ---- the start ----
function open(which) {
  slot = which;
  sim = new Sim(slot.read() ?? {});
  world.reset(sim);
  quiet();
  later = 0;
  $('start').close();
  if (sim.wave === 1 && !sim.stats.kills && !sim.coins) { sim.start(); lock(); } else afterWave();
  save();
}
function showStart() {
  save();
  slot = null;
  document.exitPointerLock?.();
  sim = new Sim();
  world.reset(sim);
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const d = s.read(), b = element('button', {}, `Game ${i + 1}`);
    if (d) { const was = new Sim(d); b.append(element('small', { textContent: `Wave ${was.wave}, best ${was.best}. ${plural(was.stats.kills, 'zombie')} asleep${was.dawns ? `, ${plural(was.dawns, 'sunrise')}` : ''}` })); } else b.append(element('small', { textContent: 'New game' }));
    b.onclick = () => open(s);
    return b;
  }));
  $('start').showModal();
}
$('start').addEventListener('cancel', e => e.preventDefault());

// ---- the menu ----
function pause() {
  if (!playing()) return;
  release();
  openMenu();
}
function openMenu() {
  document.exitPointerLock?.();
  $('sure').hidden = true;
  showMenu();
  $('menu').showModal();
}
function showMenu() {
  write('sound', `Sound: ${settings.sound ? 'on' : 'off'}`);
  write('auto', `Fire by itself: ${settings.auto ? 'on' : 'off'}`);
  $('turn').value = settings.turn;
  $('moods').replaceChildren(...Object.entries(MOODS).map(([id, m]) => {
    const b = element('button', {}, m.name, element('small', { textContent: m.text }));
    b.setAttribute('aria-pressed', sim.mood === id);
    b.onclick = () => { sim.mood = id; save(); showMenu(); };
    return b;
  }));
  const s = sim.stats;
  write('stats', `${plural(s.kills, 'zombie')} asleep, ${s.heads.toLocaleString()} by a hit on the head. Best wave ${sim.best}. ${plural(sim.dawns, 'sunrise')}. ${plural(Math.floor(s.time / 60), 'minute')} of painting.`);
}
$('menuButton').onclick = () => { if (!dialogOpen()) { release(); openMenu(); } };
$('sound').onclick = () => { settings.sound = !settings.sound; sound.setOn(settings.sound); saveSettings(); showMenu(); };
$('auto').onclick = () => { settings.auto = !settings.auto; saveSettings(); showMenu(); };
$('turn').oninput = () => { settings.turn = Number($('turn').value); saveSettings(); };
$('toStart').onclick = () => { $('menu').close(); later = 0; showStart(); };
$('reset').onclick = () => { $('sure').hidden = false; $('no').focus(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => {
  const { mood } = sim;
  slot.write(new Sim({ mood }).save());
  $('menu').close();
  open(slot);
};
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();
$('menu').addEventListener('close', () => { if (playing()) lock(); });
const goFull = document.documentElement.requestFullscreen ?? document.documentElement.webkitRequestFullscreen;
$('full').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('full').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(document.documentElement);
};

// ---- mouse ----
const canvas = $('scene'), pad = $('pad');
let locked = false, free = false, mouseFire = false, autoFire = false, buttonFire = false;
// Some places do not let a page take the mouse. Then the bare pointer turns the view.
const unlocked = () => { free = true; };
function lock() {
  if (fingers || locked) return;
  try { pad.requestPointerLock()?.catch?.(unlocked); } catch { unlocked(); }
}
document.addEventListener('pointerlockerror', unlocked);
document.addEventListener('pointerlockchange', () => {
  const had = locked;
  locked = document.pointerLockElement === pad;
  if (locked) free = false;
  if (had && !locked) { mouseFire = false; pause(); }
});
const usesFingers = on => {
  if (fingers === on) return;
  fingers = on;
  document.body.classList.toggle('fingers', on);
};
const turnBy = (dx, dy, by) => {
  // A little slower on a target helps to stay on it.
  const hold = fingers && playing() && sim.aim(0.05) ? 0.6 : 1, k = by * settings.turn * hold * (world.zoomed ?? 1);
  sim.look(dx * k, dy * k);
};
addEventListener('mousemove', e => {
  if (!playing() || fingers || !(locked || free)) return;
  // Browsers sometimes report one huge jump.
  if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
  turnBy(e.movementX, e.movementY, 0.0022);
});
// Mouse events, because pointer events say nothing of a second button while the first is down.
let touched = -Infinity;
pad.addEventListener('mousedown', e => {
  // A finger can also send these, after it lifts.
  if (performance.now() - touched < 1500) return;
  usesFingers(false);
  if (!playing()) return;
  // Straight after Escape a browser refuses, so every press asks again. The first one does not fire.
  const ready = locked || free;
  if (!locked) lock();
  if (!ready) return;
  if (e.button === 0) mouseFire = true;
  if (e.button === 2) sim.bomb();
});
addEventListener('mouseup', e => { if (e.button === 0) mouseFire = false; });
pad.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (playing()) sim.cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
$('resume').onclick = lock;

// ---- fingers ----
let walkId = null, lookId = null, walkFrom = [0, 0], lookAt = [0, 0], stick = [0, 0];
const showStick = (x, y) => { $('stick').firstElementChild.style.transform = `translate(${x * 36}px, ${y * 36}px)`; };
pad.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  touched = performance.now();
  usesFingers(true);
  pad.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * 0.45 && walkId === null) {
    walkId = e.pointerId;
    walkFrom = [e.clientX, e.clientY];
    // The ring comes to the thumb.
    const r = $('stick'), half = r.offsetWidth / 2;
    r.style.left = `${Math.max(4, e.clientX - half)}px`;
    r.style.bottom = `${Math.max(4, innerHeight - e.clientY - half)}px`;
  } else if (lookId === null) { lookId = e.pointerId; lookAt = [e.clientX, e.clientY]; }
});
const slide = e => {
  if (e.pointerId === walkId) {
    const dx = (e.clientX - walkFrom[0]) / 48, dy = (e.clientY - walkFrom[1]) / 48, l = Math.max(1, Math.hypot(dx, dy));
    stick = Math.hypot(dx, dy) < 0.15 ? [0, 0] : [dx / l, dy / l];
    showStick(...stick);
  } else if (e.pointerId === lookId) {
    if (playing()) turnBy(e.clientX - lookAt[0], e.clientY - lookAt[1], 0.0052);
    lookAt = [e.clientX, e.clientY];
  }
};
const lift = e => {
  if (e.pointerType !== 'mouse') touched = performance.now();
  if (e.pointerId === walkId) {
    walkId = null;
    stick = [0, 0];
    showStick(0, 0);
    $('stick').style.left = $('stick').style.bottom = '';
  }
  if (e.pointerId === lookId) lookId = null;
};
pad.addEventListener('pointermove', slide);
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, lift);
// Buttons that work while a thumb holds them. The one that fires also looks around.
const press = (id, down, up) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.pointerType !== 'mouse') { usesFingers(true); b.setPointerCapture(e.pointerId); }
    b.classList.add('held');
    if (playing()) down(e);
  });
  for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, e => { b.classList.remove('held'); up?.(e); });
  // For a keyboard or a screen reader, which click without a pointer.
  b.addEventListener('click', e => { if (e.detail === 0 && playing()) { down(e); up?.(e); } });
};
press('fire', e => { buttonFire = true; if (lookId === null) { lookId = e.pointerId; lookAt = [e.clientX, e.clientY]; } }, e => { buttonFire = false; lift(e); });
$('fire').addEventListener('pointermove', slide);
press('bomb', () => sim.bomb());
press('fill', () => sim.reload());
press('hop', () => sim.jump());
press('gun', () => sim.cycle(1));

// ---- keys ----
const held = new Set();
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!playing()) return;
  held.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); sim.jump(); }
  if (e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'KeyR') sim.reload();
  if (e.code === 'KeyQ' || e.code === 'KeyG') sim.bomb();
  if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pause(); }
  if (/^Digit[1-6]$/.test(e.code)) sim.take(GUNS[e.code[5] - 1].id);
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());
function release() {
  held.clear();
  mouseFire = autoFire = buttonFire = false;
  walkId = lookId = null;
  stick = [0, 0];
  showStick(0, 0);
  $('stick').style.left = $('stick').style.bottom = '';
}
function steer(dt) {
  const on = (...codes) => codes.some(c => held.has(c));
  sim.input.forward = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - stick[1];
  sim.input.side = on('KeyD') - on('KeyA') + stick[0];
  const turn = on('ArrowRight') - on('ArrowLeft');
  if (turn) sim.look(turn * dt * 2.4 * settings.turn, 0);
  // Fingers get more help than a mouse.
  sim.assist = fingers ? 0.05 : 0.014;
  const target = sim.aim(sim.assist);
  autoFire = settings.auto && !!target && target.far < 36;
  $('cross').classList.toggle('aim', !!target);
  sim.input.fire = mouseFire || buttonFire || autoFire || held.has('KeyF') || held.has('ControlRight');
}

// ---- what is shown over the street ----
const shown = {};
const changed = (key, value) => shown[key] !== value && ((shown[key] = value), true);
function hud() {
  const { me } = sim, fight = sim.phase === 'fight';
  if (changed('away', !fight && sim.phase !== 'clear')) document.body.classList.toggle('away', shown.away);
  if (changed('hearts', [me.hearts, sim.maxHearts, sim.bubbles].join())) {
    $('hearts').replaceChildren(...Array.from({ length: sim.maxHearts }, (_, i) => element('i', { className: i < me.hearts ? '' : 'off' })), ...Array.from({ length: fight ? sim.bubbles : 0 }, () => element('i', { className: 'wrap' })));
    $('hearts').setAttribute('aria-label', `${me.hearts} of ${sim.maxHearts} hearts`);
  }
  write('coins', short(sim.coins));
  write('waveText', `Wave ${sim.phase === 'clear' ? sim.wave - 1 : sim.wave}`);
  const left = sim.left;
  write('leftText', fight ? `${left} still up` : '');
  if (changed('bar', fight ? Math.round(100 - left / Math.max(sim.total, left) * 100) : 100)) $('bar').firstElementChild.style.width = `${shown.bar}%`;
  const { boss } = sim;
  if (changed('boss', boss ? boss.boss.name : '')) { $('boss').hidden = !boss; $('boss').firstElementChild.textContent = shown.boss; }
  if (boss && changed('bossHp', Math.ceil(boss.hp / boss.max * 200))) $('boss').lastElementChild.firstElementChild.style.width = `${shown.bossHp / 2}%`;
  const g = sim.blaster, ammo = sim.ammo[g.id];
  write('gunName', g.name);
  write('ammo', sim.rainbow > 0 ? '∞' : sim.reloading > 0 ? 'Refill' : `${ammo}/${sim.mag}`);
  if (changed('low', sim.rainbow <= 0 && ammo <= sim.mag * 0.25)) $('gun').classList.toggle('low', shown.low);
  write('bombs', String(sim.bombs));
  if (changed('bombIn', sim.bombs >= sim.maxBombs ? 1 : Math.round((1 - sim.bombIn / sim.bombWait) * 40) / 40)) $('bomb').style.setProperty('--full', shown.bombIn);
  if (changed('noBomb', !sim.bombs)) $('bomb').classList.toggle('none', shown.noBomb);
  if (changed('glow', sim.rainbow > 0)) $('glow').classList.toggle('on', shown.glow);
  if (changed('combo', sim.combo >= 3)) $('combo').classList.toggle('on', shown.combo);
  if (changed('open', Math.round(4 + g.spread * 160 + world.kick * 7))) $('cross').style.setProperty('--open', `${shown.open}px`);
  $('resume').hidden = !(playing() && !fingers && !locked && !free);
  // Arrows for whoever comes close out of sight.
  const near = !fight ? [] : sim.zombies.filter(q => q.state !== 'down' && Math.hypot(q.x - me.x, q.z - me.z) < 8).map(q => {
    const a = Math.atan2(q.x - me.x, -(q.z - me.z)) + me.yaw;
    return [Math.atan2(Math.sin(a), Math.cos(a)), Math.hypot(q.x - me.x, q.z - me.z)];
  }).filter(([a]) => Math.abs(a) > (world.tall ? 0.4 : 0.7)).sort((a, b) => a[1] - b[1]);
  [...$('near').children].forEach((el, i) => {
    el.style.opacity = near[i] ? 1 - near[i][1] / 10 : 0;
    if (near[i]) el.style.transform = `rotate(${near[i][0]}rad) translateY(-${Math.min(innerWidth, innerHeight) * 0.27}px)`;
  });
}

// ---- the loop ----
function tick(dt) {
  if (stopped) return;
  if (slot && !dialogOpen()) {
    if (sim.phase === 'fight') steer(dt);
    sim.step(dt);
    if (sim.phase === 'fight' && sound.on && Math.random() < dt * 0.25 && sim.zombies.length) sound.play('groan');
    if ((sinceSave += dt) > 15) { sinceSave = 0; save(); }
    const events = sim.events;
    sim.events = [];
    for (const e of events) happen(e);
    if (later > 0 && (later -= dt) <= 0) then();
  }
  if (toastFor > 0 && (toastFor -= dt) <= 0) {
    $('toast').classList.remove('on');
    if (waiting.length) toast(...waiting.shift());
  }
  hud();
  world.draw(sim, dt);
}

// Pictures of the blasters for the shop, made from the same models.
function takePictures() {
  const c = element('canvas', { width: 252, height: 156 }), r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 252 / 156, 0.1, 10), light = new THREE.DirectionalLight(0xffffff, 4), sky = skyPicture(SEASONS[2]);
  light.position.set(-2, 3, 1);
  scene.environment = sky;
  scene.add(light);
  for (const g of GUNS) {
    const m = buildBlaster(g.id);
    m.children.at(-1).visible = false; // Without the hands.
    scene.add(m);
    const mid = g.id === 'longshot' ? -0.21 : g.id === 'spreader' ? -0.1 : g.id === 'dabber' ? -0.07 : g.id === 'rainbow' ? -0.18 : -0.07, far = { dabber: 0.72, longshot: 1.72, spreader: 1.3, rattler: 1.3, lobber: 1.12, rainbow: 1.05 }[g.id];
    cam.position.set(-far, far * 0.22, mid - far * 0.25);
    cam.lookAt(0, 0.02, mid);
    r.render(scene, cam);
    pics[g.id] = c.toDataURL();
    scene.remove(m);
  }
  sky.dispose();
  r.dispose();
  r.forceContextLoss();
}

document.body.classList.toggle('fingers', fingers);
try {
  world = new World(canvas);
} catch (error) {
  console.error(error);
  $('noScene').hidden = false;
}
if (world) {
  takePictures();
  buildCamp();
  showStart();
  runLoop(dt => { world.pace(dt); tick(dt); });
}
