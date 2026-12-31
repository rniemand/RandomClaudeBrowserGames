// The page of Rubble and Squeak: fingers, mouse and keys, the plan, the toolbox, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`rubble-and-squeak-${n}`));
const settingsSlot = new SaveSlot('rubble-and-squeak');
const stored = settingsSlot.read() ?? {}, coarse = matchMedia('(pointer: coarse)').matches;
const settings = { sound: stored.sound !== false, turn: stored.turn >= 0.4 && stored.turn <= 2 ? stored.turn : 1 };
const sound = new Sound();
sound.on = settings.sound;
sound.listen();

let sim = new Sim(), slot = null, stopped = false, world = null, fingers = coarse, sinceSave = 0, later = 0, then = null, aim = null;
const number = n => Math.floor(n).toLocaleString('en');
const playing = () => !!slot && !stopped && !dialogOpen();

// ---- saving ----
const save = () => { if (slot && !stopped) slot.write(sim.save()); sinceSave = 0; };
const saveSettings = () => settingsSlot.write(settings);
addEventListener('storage', e => {
  if (!slot || stopped || e.key !== slot.key) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  document.exitPointerLock?.();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pause(); } });

// ---- messages ----
let toastFor = 0;
const waiting = [];
// `html` is only ever text from this game.
function toast(html, seconds = 2.4) {
  if (toastFor > 0.4) { if (waiting.length < 4) waiting.push([html, seconds]); toastFor = Math.min(toastFor, 1.6); return; }
  $('toast').innerHTML = html;
  $('toast').classList.add('on');
  toastFor = seconds;
}
const quiet = () => { waiting.length = 0; toastFor = 0; $('toast').classList.remove('on'); };
let paid = 0, paidAt = null, paidFor = 0;
// Crumbs are added up for a moment, so that fast laying does not fill the screen with numbers.
function pop() {
  const at = paidAt && world.onScreen(...paidAt);
  if (at && paid >= 1) {
    const b = element('b', { textContent: `+${number(paid)}` });
    b.style.left = `${at[0] * 100}%`;
    b.style.top = `${at[1] * 100}%`;
    b.onanimationend = () => b.remove();
    $('pops').append(b);
    // A hidden page never ends an animation.
    while ($('pops').children.length > 6) $('pops').firstChild.remove();
  }
  paid = 0;
  paidAt = null;
}
let grumble = 0;
function why(e) {
  if (grumble > 0) return;
  grumble = 2.5;
  const s = sim.sites[e.s], n = sim.needsFirst(s);
  sound.play('no');
  if (e.locked) toast(`<b>${s.def.name}</b>Finish ${plural(n, 'more building')} first.`, 2.2);
  else if (e.what === 'heap') { if (e.far) toast('A bit closer!', 1.2); } else if (e.empty) toast('Fetch some bricks from the heap first.', 2);
  else if (e.far) toast('A bit closer!', 1.2);
  else toast('No room for these yet. The pictures at the top show what is wanted.', 2.6);
}
function happen(e) {
  world.happen(e, sim);
  if (e.type === 'grab') {
    if (e.by === 'me') {
      sound.play('grab', e.n);
      const s = sim.sites[e.s];
      if (e.n === 1 && !s.wants[e.k] && grumble <= 0) { grumble = 6; toast(`<b>${s.kindName(e.k)}</b>That kind is for later. The glowing ones are wanted now.`, 2.6); }
    } else if (e.by !== 'ants' && near(e)) sound.play('squeak');
  }
  if (e.type === 'lay') {
    if (e.by === 'me') { sound.play('lay', e.streak); paid += e.pay; paidAt = [e.x, e.y, e.z]; if (!paidFor) paidFor = 0.35; } else if (near(e)) sound.play('thud');
  }
  if (['back', 'jump', 'puff', 'land', 'whistle', 'chime', 'stage'].includes(e.type)) sound.play(e.type);
  if (e.type === 'full') { sound.play('full'); if (sim.stats.laid > 12 && sim.stats.laid < 400) toast('Your arms are full.', 1.1); }
  if (e.type === 'nothing') why(e);
  if (e.type === 'chime') toast('<b>Cheese o’clock!</b>Everybody works twice as fast.', 2.4);
  if (e.type === 'stage') toast('Well done! Now the next bit.', 1.5);
  if (e.type === 'lost') { sound.play('lost'); toast(`<b>${e.name}</b>You found something lost! +${number(e.pay)} crumbs`, 2.6); save(); }
  if (e.type === 'rosette') { sound.play('rosette'); toast(`<b>${e.name}</b>A rosette! ${e.text}.`, 2.4); }
  if (e.type === 'done') {
    sound.play('done');
    release();
    save();
    later = 2.6;
    then = () => { quiet(); openDone(e); };
  }
}
const near = e => { const s = sim.sites[e.s]; return Math.hypot(s.x - sim.me.x, s.z - sim.me.z) < 16; };

// ---- dialogs ----
function openDone(e) {
  const s = sim.sites[e.s];
  document.exitPointerLock?.();
  write('doneTitle', `${s.def.name} is finished!`);
  $('donePic').src = Studio.building(s);
  write('doneGift', e.fresh ? s.def.gift : 'Its mice have moved back in.');
  const next = sim.sites.filter(q => !q.done && sim.unlocked(q)).map(q => q.def.name);
  write('doneText', `+${number(e.bonus)} crumbs. ${next.length ? `You can build next: ${next.join(' or ')}.` : ''}`);
  $('done').showModal();
  $('done').onclose = () => { if (e.town) openWon(); else resume(); };
}
function openWon() {
  const n = sim.season % 4, next = SEASONS[(sim.season + 1) % 4].toLowerCase(), all = sim.towns === 3;
  write('wonTitle', all ? 'A whole year of building!' : 'Little Crumbling is back!');
  write('wonText', `${all ? 'Spring, summer, autumn and winter: the town has stood in all of them, thanks to you. The mice name the green after you. ' : ''}All ten buildings stand in the ${SEASONS[n].toLowerCase()} sun. But footballs do come back... When you are ready, the ball bounces through again and it is ${next}: other colours, other lost things, and you keep your tools, your helpers and your crumbs.`);
  write('again', `Here comes the ball: ${next}!`);
  $('won').showModal();
  $('won').onclose = resume;
}
$('again').onclick = () => {
  if (!sim.nextSeason()) return;
  $('won').close();
  world.reset(sim);
  quiet();
  save();
  toast(`<b>${SEASONS[sim.season % 4]}</b>Bricks everywhere again!`, 3);
};
function openPlan() {
  const s = sim.current;
  if (!s || dialogOpen()) return;
  release();
  document.exitPointerLock?.();
  write('planTitle', s.def.name);
  $('planPic').src = Studio.building(s);
  write('planText', `${number(s.count)} of ${number(s.slots.length)} pieces are in place.`);
  $('parts').replaceChildren(...s.kinds.map((_, k) => {
    const all = s.slots.filter(o => o.k === k).length, left = s.togo[k];
    return element('div', { className: left ? '' : 'full' }, element('img', { alt: '', src: Studio.kind(s, k) }), element('span', {}, element('b', { textContent: s.kindName(k) }), element('small', { textContent: left ? `${all - left} of ${all}${s.wants[k] ? ', wanted now' : ''}` : 'All there' })));
  }));
  $('plan').showModal();
}
let tab = 'Tools';
const cards = {};
$('cards').append(...Object.entries(TOOLS).map(([id, t]) => {
  const b = element('button');
  b.cost = element('span', { className: 'cost' });
  b.dots = element('span', { className: 'dots' }, ...Array.from({ length: t.max }, () => element('i')));
  b.note = element('small', { textContent: t.text });
  b.append(element('b', { textContent: t.name }), b.cost, b.note, b.dots);
  b.onclick = () => { if (sim.buy(id)) { sound.play('buy'); save(); showBox(); } };
  return (cards[id] = b);
}));
function showBox() {
  const well = sim.gifts.has('well');
  write('boxText', well ? 'Crumbs come from laying bricks.' : 'Finish the Wishing Well, then you can buy tools here.');
  write('boxCrumbs', number(sim.crumbs));
  $('boxCrumbs').className = 'crumb';
  write('boxFinds', `${sim.finds.size}/40`);
  write('boxMedals', `${sim.rosettes.length}/${ROSETTES.length}`);
  for (const t of ['Tools', 'Finds', 'Medals']) { $(`tab${t}`).setAttribute('aria-selected', t === tab); $(`${t.toLowerCase()}Page`).hidden = t !== tab; }
  for (const id in TOOLS) {
    const b = cards[id], price = sim.cost(id), offered = sim.offered(id);
    b.disabled = !sim.canBuy(id);
    b.cost.className = `cost${price < Infinity && offered ? ' crumb' : ''}`;
    b.cost.textContent = !offered ? 'Later' : price === Infinity ? 'Full' : number(price);
    b.note.textContent = offered ? TOOLS[id].text : `After ${SITES.find(s => s.id === TOOLS[id].after).name}`;
    [...b.dots.children].forEach((d, i) => d.classList.toggle('on', i < sim.tools[id]));
  }
  $('finds').replaceChildren(...SEASONS.flatMap((name, y) => [element('h3', { textContent: name }), ...SITES.map((s, i) => element('li', { className: sim.finds.has(y * 10 + i) ? 'got' : '', textContent: sim.finds.has(y * 10 + i) ? lostName(y, i) : `In the heap of ${s.name}` }))]));
  $('medals').replaceChildren(...ROSETTES.map(r => { const got = sim.rosettes.includes(r.id), [n, need] = r.of(sim); return element('li', { className: got ? 'got' : '' }, `${r.name}${got ? ' ✓' : ''}`, element('small', { textContent: `${r.text}${got ? '' : ` (${number(Math.min(n, need))} of ${number(need)})`}` })); }));
}
function openBox() {
  if (dialogOpen()) return;
  release();
  document.exitPointerLock?.();
  tab = 'Tools';
  showBox();
  $('box').showModal();
  document.querySelector('#box .scroll').scrollTop = 0;
}
for (const t of ['Tools', 'Finds', 'Medals']) $(`tab${t}`).onclick = () => { tab = t; showBox(); document.querySelector('#box .scroll').scrollTop = 0; };

function pause() { if (playing()) openMenu(); }
function openMenu() {
  if (dialogOpen()) return;
  release();
  document.exitPointerLock?.();
  $('sure').hidden = true;
  showMenu();
  $('menu').showModal();
}
function showMenu() {
  write('sound', `Sound: ${settings.sound ? 'on' : 'off'}`);
  $('turn').value = settings.turn;
  $('ballBack').hidden = sim.done < SITES.length;
  const s = sim.stats;
  write('stats', `${SEASONS[sim.season % 4]}: ${sim.done} of ${SITES.length} buildings, ${number(sim.town)} of ${number(PIECES)} pieces. ${plural(s.laid, 'piece')} laid in all, ${number(s.helped)} by helpers. ${plural(sim.towns, 'town')} finished before. ${plural(Math.floor(s.time / 60), 'minute')} of building.`);
}
$('sound').onclick = () => { settings.sound = !settings.sound; sound.setOn(settings.sound); saveSettings(); showMenu(); };
$('turn').oninput = () => { settings.turn = Number($('turn').value); saveSettings(); };
$('home').onclick = () => { sim.goHome(); $('menu').close(); };
$('ballBack').onclick = () => { $('menu').close(); openWon(); };
$('toStart').onclick = () => { $('menu').close(); showStart(); };
$('reset').onclick = () => { $('sure').hidden = false; $('no').focus(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => { slot.write(new Sim().save()); $('menu').close(); open(slot); };
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();
for (const id of ['menu', 'box', 'plan']) $(id).addEventListener('close', resume);
for (const id of ['start', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());
$('job').onclick = openPlan;
$('shopButton').onclick = openBox;
$('menuButton').onclick = openMenu;
const goFull = document.documentElement.requestFullscreen ?? document.documentElement.webkitRequestFullscreen;
$('full').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('full').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(document.documentElement);
};

// ---- the start ----
function open(which) {
  slot = which;
  sim = new Sim(slot.read() ?? {});
  world.reset(sim);
  quiet();
  later = 0;
  shown = '';
  $('start').close();
  save();
  resume();
}
function showStart() {
  save();
  slot = null;
  later = 0;
  document.exitPointerLock?.();
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const d = s.read(), b = element('button', {}, `Builder ${i + 1}`);
    if (d) { const was = new Sim(d); b.append(element('small', { textContent: `${SEASONS[was.season % 4]}, ${was.done} of ${SITES.length} buildings, ${plural(was.stats.laid, 'piece')} laid` })); } else b.append(element('small', { textContent: 'New game' }));
    b.onclick = () => open(s);
    return b;
  }));
  $('start').showModal();
}

// ---- working: a press, and going on while it is held ----
// `work.ray()` gives the direction again and again, because the view or the finger moves.
let work = null;
const middle = () => sim.ahead();
function begin(ray, spread, wide) {
  if (!playing()) return;
  work = { ray, wide };
  sim.press(ray(), spread);
}
function release() {
  work = null;
  sim.release();
}
const drop = () => { if (playing() && !sim.putBack()) sound.play('no'); };
const whistle = () => { if (playing() && !sim.blow()) { sound.play('no'); if (sim.whistle <= 0 && grumble <= 0) { grumble = 2.5; toast(sim.stacks.length ? 'No room for more. Lay some first.' : 'The ants have nothing to fetch.', 1.8); } } };
$('drop').onclick = drop;

// ---- mouse ----
const pad = $('pad');
let locked = false, free = false;
// Some places do not let a page take the mouse. Then the bare pointer turns the view.
const unlocked = () => { free = true; };
function lock() {
  if (fingers || locked) return;
  try { pad.requestPointerLock()?.catch?.(unlocked); } catch { unlocked(); }
}
function resume() { if (playing()) lock(); }
document.addEventListener('pointerlockerror', unlocked);
document.addEventListener('pointerlockchange', () => {
  const had = locked;
  locked = document.pointerLockElement === pad;
  if (locked) free = false;
  if (had && !locked) { release(); pause(); }
});
const usesFingers = on => {
  if (fingers === on) return;
  fingers = on;
  document.body.classList.toggle('fingers', on);
};
document.body.classList.toggle('fingers', fingers);
const turnBy = (dx, dy, by) => sim.look(dx * by * settings.turn, dy * by * settings.turn);
addEventListener('mousemove', e => {
  if (!playing() || fingers || !(locked || free)) return;
  // Browsers sometimes report one huge jump.
  if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
  turnBy(e.movementX, e.movementY, 0.0022);
});
let touched = -Infinity;
pad.addEventListener('mousedown', e => {
  // A finger can also send these, after it lifts.
  if (performance.now() - touched < 1500) return;
  usesFingers(false);
  if (!playing()) return;
  // Straight after Escape a browser refuses, so every press asks again. The first one only takes the mouse.
  const ready = locked || free;
  if (!locked) lock();
  if (ready && e.button === 0) begin(middle, 0.12, 0.34);
  if (ready && e.button === 2) drop();
});
addEventListener('mouseup', e => { if (e.button === 0 && !fingers) release(); });
pad.addEventListener('contextmenu', e => e.preventDefault());
// Safari zooms on a double tap or a pinch whatever the page says.
for (const type of ['gesturestart', 'dblclick']) document.addEventListener(type, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest?.('.scroll, dialog')) e.preventDefault(); }, { passive: false });
$('resume').onclick = lock;

// ---- fingers ----
// On the left a finger walks, elsewhere it looks. A tap works on what is under it, wherever it is.
// A finger that stays put works too, and goes on working on whatever it is moved to.
let walkId = null, walkFrom = [0, 0], stick = [0, 0], look = null;
const STILL = 11, SOON = 0.2;
const showStick = (x, y) => { $('stick').firstElementChild.style.transform = `translate(${x * 36}px, ${y * 36}px)`; };
const under = (x, y) => () => world.ray(x, y);
let walkSince = 0, walkMoved = false;
pad.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  touched = performance.now();
  usesFingers(true);
  try { pad.setPointerCapture(e.pointerId); } catch { /* Made up by a test. */ }
  if (e.clientX < innerWidth * 0.4 && e.clientY > innerHeight * 0.4 && walkId === null) {
    walkId = e.pointerId;
    walkFrom = [e.clientX, e.clientY];
    walkSince = performance.now();
    walkMoved = false;
    // The ring comes to the thumb.
    const r = $('stick'), half = r.offsetWidth / 2;
    r.style.left = `${Math.max(4, e.clientX - half)}px`;
    r.style.bottom = `${Math.max(4, innerHeight - e.clientY - half)}px`;
  } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, held: 0, mode: null };
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId === walkId) {
    const dx = (e.clientX - walkFrom[0]) / 48, dy = (e.clientY - walkFrom[1]) / 48, far = Math.hypot(dx, dy), l = Math.max(1, far);
    if (far * 48 > STILL) walkMoved = true;
    stick = far < 0.18 ? [0, 0] : [dx / l, dy / l];
    showStick(...stick);
  } else if (e.pointerId === look?.id) {
    if (!look.mode && Math.hypot(e.clientX - look.x0, e.clientY - look.y0) > STILL) look.mode = 'look';
    if (look.mode === 'look' && playing()) turnBy(e.clientX - look.x, e.clientY - look.y, 0.0052);
    look.x = e.clientX;
    look.y = e.clientY;
  }
});
const tapAt = (x, y) => { begin(under(x, y), 0.17, 0.3); release(); };
const lift = e => {
  if (e.pointerType !== 'mouse') touched = performance.now();
  const real = e.type === 'pointerup';
  if (e.pointerId === walkId) {
    walkId = null;
    stick = [0, 0];
    showStick(0, 0);
    $('stick').style.left = $('stick').style.bottom = '';
    if (real && !walkMoved && performance.now() - walkSince < 350) tapAt(e.clientX, e.clientY);
  }
  if (e.pointerId === look?.id) {
    if (look.mode === 'work') release();
    else if (real && !look.mode) tapAt(e.clientX, e.clientY);
    look = null;
  }
};
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, lift);
// A finger that rests starts to work, and near the edge of the screen it turns the view along.
function fingerTick(dt) {
  if (!look) return;
  look.held += dt;
  if (!look.mode && look.held > SOON) { look.mode = 'work'; begin(() => world.ray(look?.x ?? innerWidth / 2, look?.y ?? innerHeight / 2), 0.17, 0.22); }
  if (look.mode === 'work') {
    const u = look.x / innerWidth * 2 - 1, v = look.y / innerHeight * 2 - 1, past = (t, from) => Math.sign(t) * Math.max(0, Math.abs(t) - from) / (1 - from);
    sim.look(past(u, 0.72) * dt * 1.7, past(v, 0.72) * dt * 1.2);
  }
}
// Buttons that work while a thumb holds them.
const press = (id, down, up) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.pointerType !== 'mouse') { usesFingers(true); touched = performance.now(); try { b.setPointerCapture(e.pointerId); } catch { /* Made up by a test. */ } }
    b.classList.add('held');
    b.from = [e.clientX, e.clientY];
    if (playing()) down();
  });
  for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, () => { b.classList.remove('held'); up?.(); });
  // For a keyboard or a screen reader, which click without a pointer.
  b.addEventListener('click', e => { if (e.detail === 0 && playing()) { down(); up?.(); } });
};
let hopping = false;
press('work', () => begin(middle, 0.22, 0.42), release);
press('hop', () => { sim.jump(); hopping = true; }, () => { hopping = false; });
press('whistle', whistle);
$('work').addEventListener('pointermove', e => {
  const b = $('work');
  if (!b.classList.contains('held') || !playing()) return;
  turnBy(e.clientX - b.from[0], e.clientY - b.from[1], 0.0052);
  b.from = [e.clientX, e.clientY];
});

// ---- keys ----
const keys = new Set();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (!e.repeat && dialogOpen() && (key === 't' && $('box').open || key === 'b' && $('plan').open || key === 'p' && $('menu').open)) { document.querySelector('dialog[open]').close(); return; }
  if (!playing()) return;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (key === ' ') sim.jump();
  if (key === 'q') drop();
  if (key === 'r') whistle();
  if (key === 't') openBox();
  if (key === 'b') openPlan();
  if (key === 'p') openMenu();
  if (key === 'e') begin(middle, 0.16, 0.34);
  if (key >= '1' && key <= '6') $('wants').children[key - 1]?.click();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyE') release(); });
addEventListener('blur', () => { keys.clear(); release(); });
const down = (...codes) => codes.some(c => keys.has(c));

// ---- what the page shows ----
let shown = '', hint = '';
function show() {
  const s = sim.current;
  $('job').hidden = $('wants').hidden = !s;
  write('crumbs', number(sim.crumbs));
  $('shopButton').classList.toggle('new', sim.gifts.has('well') && Object.keys(TOOLS).some(id => sim.canBuy(id)));
  if (s) {
    write('jobName', s.def.name);
    write('jobLeft', `${number(s.count)}/${number(s.slots.length)}`);
    $('bar').firstElementChild.style.width = `${s.count / s.slots.length * 100}%`;
    const list = sim.wanted(s).slice(0, 6), lit = sim.lit, key = JSON.stringify([s.i, sim.season, list, lit]);
    if (key !== shown) {
      shown = key;
      const row = $('wants');
      while (row.children.length > list.length) row.lastChild.remove();
      list.forEach((w, n) => {
        let b = row.children[n];
        if (!b) {
          b = element('button', {}, element('img', { alt: '' }), element('b'));
          b.onclick = () => { sim.want = { s: b.site, k: b.kind }; sound.play('buy'); toast(b.name, 1); };
          row.append(b);
        }
        Object.assign(b, { site: s.i, kind: w.k, name: s.kindName(w.k) });
        b.setAttribute('aria-label', `${b.name}, ${w.open} wanted now`);
        const pic = Studio.kind(s, w.k);
        if (b.firstChild.src !== pic) b.firstChild.src = pic;
        b.lastChild.textContent = w.open;
        b.className = `${lit?.k === w.k ? 'lit ' : ''}${w.held >= w.open ? 'got' : ''}`;
      });
    }
  }
  const q = sim.stacks[0];
  $('hands').hidden = !q;
  if (q) {
    const site = sim.sites[q.s], pic = Studio.kind(site, q.k);
    if ($('heldPic').src !== pic) $('heldPic').src = pic;
    write('heldName', site.kindName(q.k));
    write('heldCount', `${sim.stacks.length > 1 ? `${q.list.length}, and ${plural(sim.stacks.length - 1, 'other kind')} · ` : ''}${sim.load} of ${sim.holds}`);
  }
  $('whistle').hidden = !sim.gifts.has('post');
  $('whistle').classList.toggle('rest', sim.whistle > 0);
  $('whistle').style.setProperty('--full', sim.whistle > 0 ? 1 - sim.whistle / sim.antRest : 1);
  $('resume').hidden = !slot || fingers || locked || free || dialogOpen();
  document.body.classList.toggle('away', !slot);
  write('hint', slot && !dialogOpen() && later <= 0 ? teach() : '');
}
// The first few minutes, one step at a time.
function teach() {
  const s = sim.sites[0], { laid, walked } = sim.stats;
  if (sim.towns || laid > 30) {
    if (sim.done === 1 && sim.gifts.has('well') && sim.town < 90 && !Object.values(sim.tools).some(Boolean) && sim.canBuy('arms')) return 'You have crumbs to spend. Press the cheese at the top right.';
    return '';
  }
  const q = sim.stacks[0], far = Math.hypot(s.heap.x - sim.me.x, s.heap.z - sim.me.z) > s.heap.r + sim.grabReach - 0.4;
  if (!q && far && walked < 30) return fingers ? 'Walk to the heap: slide your left thumb. Slide your right thumb to look around.' : 'Walk to the heap with W, A, S and D. Look around with the mouse.';
  if (!q) return laid ? 'Fetch some more. The glowing ones are wanted.' : fingers ? 'Tap a glowing brick. Keep your finger down to pick up more.' : 'Press on a glowing brick. Hold the button to pick up more.';
  if (!sim.sites[q.s].wants[q.k]) return 'These are for later. Press a glowing one instead, and you swap.';
  if (sim.load < sim.holds && !laid && sim.holding !== 'lay') return 'You can carry a few. Take some more of the same.';
  return fingers ? 'Now look at the well. Tap the shining outlines, or keep your finger on them.' : 'Now look at the well. Press on the shining outlines, or hold the button.';
}

// ---- the loop ----
let strides = 0;
function tick(dt) {
  if (slot && !stopped) {
    if (playing()) {
      const ahead = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0) - stick[1], side = (down('KeyD') ? 1 : 0) - (down('KeyA') ? 1 : 0) + stick[0];
      const spin = (down('ArrowLeft') ? 1 : 0) - (down('ArrowRight') ? 1 : 0);
      if (spin) sim.look(-spin * dt * 2.2, 0);
      fingerTick(dt);
      sim.tick(dt, { ahead, side, hold: hopping || down('Space') });
      // Eyes first: a ray through a finger starts from where one stands now.
      world.eyes(sim, 0);
      if (work) sim.hold(work.ray(), dt, work.wide);
      strides += sim.me.ground ? (sim.me.went ?? 0) * dt : 0;
      if (strides > 1.5) { strides = 0; sound.play('step'); }
      const ray = look?.mode === 'work' && work ? work.ray() : middle();
      aim = sim.target(ray, work ? work.wide : 0.12, sim.holding);
      sinceSave += dt;
      if (sinceSave > 12) save();
      if (later > 0 && (later -= dt) <= 0) { const f = then; then = null; f?.(); }
    }
    for (const e of sim.events.splice(0)) happen(e);
    if (paidFor > 0 && (paidFor -= dt) <= 0) { paidFor = 0; pop(); }
    grumble = Math.max(0, grumble - dt);
  }
  if (toastFor > 0 && (toastFor -= dt) <= 0) { $('toast').classList.remove('on'); if (waiting.length) { toastFor = 0; toast(...waiting.shift()); } }
  $('cross').classList.toggle('on', !!aim && playing());
  world.draw(sim, dt, { aim: playing() ? aim : null, active: !!slot });
  show();
}

try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  document.body.append(element('p', { id: 'noScene', textContent: 'This game needs 3D graphics (WebGL), which this browser does not offer.' }));
}
if (world) {
  world.reset(sim);
  showStart();
  let warm = 0;
  runLoop(dt => {
    tick(dt);
    if (!document.hidden && playing() && (warm += dt) > 3) world.pace(dt);
  });
}
