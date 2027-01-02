// The page of Murmuration: fingers, mouse, keys, dialogs, the songbook, saving and the loop.
const slot = new SaveSlot('murmuration');
const MOST_SONGS = 20;
// `met` and `guests` are who has joined so far, `bring` who plays from the start, `songs` the newest first.
const save = { version: 1, sound: true, met: [], guests: [], bring: null, evenings: 0, best: 0, tonight: {}, songs: [], seen: [] };

const HINTS = {
  steer: () => (coarse.matches ? 'Drag anywhere to steer. Fly to the light!' : 'Steer with the mouse or the arrows. Fly to the light!'),
  notes: () => 'Golden notes! Follow them, and you play the tune',
  gather: () => (coarse.matches ? 'Hold Gather a moment, then let go' : 'Hold Space or the mouse button a moment, then let go'),
  falcon: () => (coarse.matches ? 'A falcon! Hold Gather until she dives' : 'A falcon! Hold Space until she dives'),
};
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const seedOf = day => hash(`murmuration ${day}`);

// A song as it is kept, or null if it makes no sense.
function checkSong(s) {
  if (!isObject(s)) return null;
  const record = checkRecord(s.seed, s);
  if (!record || typeof s.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s.day) || !isWhole(s.birds, 1, 9999) || !isWhole(s.at, 0, 1e14)) return null;
  return { seed: s.seed, day: s.day, at: s.at, birds: s.birds, keep: s.keep === true, ...record };
}
// The newest songs, and those with a star before any other.
function trim(songs) {
  const sorted = [...songs].sort((a, b) => b.at - a.at);
  while (sorted.length > MOST_SONGS) {
    const i = sorted.findLastIndex(s => !s.keep);
    sorted.splice(i < 0 ? sorted.length - 1 : i, 1);
  }
  return sorted;
}
// Lasting results add up, whichever tab they came from.
function takeResults(data) {
  const add = (mine, theirs, table) => [...new Set([...mine, ...(Array.isArray(theirs) ? theirs.filter(id => own(table, id)) : [])])];
  save.met = add(save.met, data.met, PLAYERS);
  save.guests = add(save.guests, data.guests, GUESTS);
  save.seen = add(save.seen, data.seen, HINTS);
  save.evenings = Math.max(save.evenings, whole(data.evenings, 1e6));
  save.best = Math.max(save.best, whole(data.best, 9999));
  const { tonight } = data;
  if (isObject(tonight) && typeof tonight.day === 'string' && isWhole(tonight.birds, 1, 9999)) {
    if (tonight.day === save.tonight.day) save.tonight.birds = Math.max(save.tonight.birds, tonight.birds);
    else if (!save.tonight.day) save.tonight = { day: tonight.day.slice(0, 10), birds: tonight.birds };
  }
  if (Array.isArray(data.songs)) {
    const mine = new Set(save.songs.map(s => s.at));
    save.songs = trim([...save.songs, ...data.songs.slice(0, 60).map(checkSong).filter(s => s && !mine.has(s.at))]);
  }
}
const stored = slot.read();
if (stored) {
  save.sound = stored.sound !== false;
  takeResults(stored);
  if (own(PLAYERS, stored.bring) && save.met.includes(stored.bring)) save.bring = stored.bring;
}
const store = () => {
  if (slot.write(save, takeResults)) return;
  // No room: the songs are what takes it. If not even one fits, storage is blocked, and they may as well stay for now.
  for (let n = save.songs.length - 1; n > 0; n--) {
    const songs = save.songs.slice(0, n);
    if (!slot.put(slot.key, { ...save, songs })) continue;
    save.songs = songs;
    return;
  }
};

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
// Little pictures of the roosts and the guests.
const picture = studio({ size: 128, ground: 0xb49ab0, sun: 2.4 });
const faceOf = id => picture(id, () => Assets.toObject(ROOSTS[PLAYERS[id].place][0]()), [0.22, -0.6], 1.25);
const guestFace = id => picture(`guest ${id}`, () => makeGuest(id), [0.35, 0.75], 1.3);

// ---- one evening after the other ----
// `flying` is whether somebody steers. Otherwise the flock flies by itself, behind the menus or to a song from the book.
let flight, evening, flying = false, spare = 0, heard = [], listening = null, hint = '', hintLeft = 0;
const evenings = seed => (evening?.seed === seed ? evening : (evening = new Evening(seed)));

function begin(seed) {
  const e = evenings(seed), unmet = Object.keys(GUESTS).filter(id => !save.guests.includes(id));
  flight = new Flight(e, { bring: save.bring, guests: save.guests, guest: unmet.length ? unmet[seed % unmet.length] : null, falcon: save.evenings > 0 });
  flying = true;
  reset();
  sound.prepare(['mote', ...flight.song.band, ...e.places.map(p => p.id)]);
  toast(`<b>${e.name}</b>${capital(SEASONS[e.season])}, ${{ major: 'bright', lydian: 'dreamy', mixolydian: 'easy', dorian: 'cool', minor: 'wistful' }[e.tune.mode]}${e.tune.beats === 3 ? ', a waltz' : ''}`, null, 4, true);
}
function demo(seed) {
  flight = new Flight(evenings(seed), { guests: save.guests, falcon: false });
  flying = false;
  reset();
}
function reset() {
  spare = 0;
  heard = [];
  hint = '';
  hintLeft = 0;
  letGo();
  quiet();
  drawAgain();
  world.swing = 0;
  world.reset(flight);
  document.body.classList.toggle('demo', !flying);
  document.body.classList.toggle('listen', !!listening);
  $('band').replaceChildren(...[...new Set([...flight.song.band, ...flight.places.map(p => p.id)])].map(id => {
    const el = element('span', { id: `who-${id}`, title: PLAYERS[id].name }, element('img', { src: faceOf(id), alt: '' }));
    el.style.setProperty('--tone', `#${PLAYERS[id].color.toString(16).padStart(6, '0')}`);
    return el;
  }), ...flight.trails.map((_, i) => element('i', { id: `phrase-${i}`, textContent: '♪' })));
}

// ---- steering ---- A finger is a stick wherever it lands. A second one gathers.
const pad = $('pad'), stick = $('stick'), fingers = new Map(), keys = new Set();
const mouse = { x: 0, y: 0, on: false, moved: 0 }, held = { touch: false, mouse: false, key: false, button: false }, padStickAt = [0, 0];
const canFly = () => flying && !flight.over && !dialogOpen();
const far = () => Math.min(80, innerWidth * 0.17);
function letGo() {
  fingers.clear();
  keys.clear();
  for (const k in held) held[k] = false;
  mouse.on = false;
  mouse.moved = 0;
  padStickAt.fill(0);
  stick.hidden = true;
}
pad.addEventListener('pointerdown', e => {
  if (!canFly()) return;
  if (e.pointerType === 'mouse') {
    if (e.button === 0) held.mouse = true;
    grab(pad, e.pointerId);
    return;
  }
  grab(pad, e.pointerId);
  const steers = ![...fingers.values()].some(f => f.steers);
  fingers.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: 0, y: 0, steers });
  if (!steers) { held.touch = true; return; }
  stick.hidden = false;
  stick.style.translate = `${e.clientX}px ${e.clientY}px`;
  stick.firstElementChild.style.translate = '0 0';
});
pad.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    if (!canFly()) return;
    mouse.moved += Math.hypot(e.movementX, e.movementY);
    // Where the mouse was when the menu closed says nothing yet.
    if (mouse.moved > 30) mouse.on = true;
    mouse.x = e.clientX / innerWidth * 2 - 1;
    mouse.y = e.clientY / innerHeight * 2 - 1;
    return;
  }
  const f = fingers.get(e.pointerId);
  if (!f?.steers) return;
  const most = far();
  let dx = e.clientX - f.x0, dy = e.clientY - f.y0;
  const d = Math.hypot(dx, dy);
  if (d > most) {
    // The stick follows a finger that goes on, so that turning back is felt at once.
    f.x0 += dx * (1 - most / d);
    f.y0 += dy * (1 - most / d);
    dx *= most / d;
    dy *= most / d;
    stick.style.translate = `${f.x0}px ${f.y0}px`;
  }
  f.x = dx / most;
  f.y = dy / most;
  stick.firstElementChild.style.translate = `${dx}px ${dy}px`;
});
const lift = e => {
  if (e.pointerType === 'mouse') held.mouse = false;
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  if (f.steers) stick.hidden = true;
  else held.touch = false;
};
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, lift);
document.addEventListener('pointerleave', () => { mouse.on = false; mouse.moved = 0; });
const gather = $('gather');
gather.addEventListener('pointerdown', e => {
  e.preventDefault();
  grab(gather, e.pointerId);
  if (canFly()) held.button = true;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) gather.addEventListener(type, () => { held.button = false; });
gather.addEventListener('contextmenu', e => e.preventDefault());

const MOVES = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  if (listening) {
    if (e.code === 'Escape') { e.preventDefault(); stopSong(); }
    return;
  }
  if (MOVES[e.code]) { keys.add(e.code); mouse.on = false; mouse.moved = 0; }
  else if (e.code === 'Space' || e.code === 'Enter') held.key = true;
  else if (e.code === 'Escape' || e.code === 'KeyP') pause();
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if (e.code === 'Space' || e.code === 'Enter') held.key = false;
});
addEventListener('blur', letGo);

// A little slack in the middle, and finer near it.
const bend = v => { const a = Math.max(0, Math.abs(v) - 0.12) / 0.88; return Math.sign(v) * Math.min(1, a) ** 1.4; };
function steer() {
  let x = 0, y = 0;
  for (const code of keys) { x += MOVES[code][0]; y += MOVES[code][1]; }
  const finger = [...fingers.values()].find(f => f.steers);
  if (finger) [x, y] = [bend(finger.x), -bend(finger.y)];
  else if (padStickAt[0] || padStickAt[1]) [x, y] = [padStickAt[0], -padStickAt[1]];
  else if (!keys.size && mouse.on) [x, y] = [bend(mouse.x * 1.3), -bend(mouse.y * 1.3)];
  flight.turn = clamp(x, -1, 1);
  flight.climb = clamp(y, -1, 1);
  flight.hold = Object.values(held).some(Boolean);
}

// ---- what happens ----
const meet = (list, id) => { if (!list.includes(id)) { list.push(id); store(); return true; } return false; };
function happen(e) {
  if (e.type === 'notes') {
    heard.push(e);
    if (!flying) return;
    sound.notes(e.notes, sound.when(e.at, flight.time), flight.tune.stepTime);
    return;
  }
  world.happen(e, flight);
  if (!flying) return;
  if (['join', 'stray', 'falcon', 'scatter'].includes(e.type)) sound.play(e.type);
  if (e.type === 'join') {
    const { id } = e.place, { name, at } = PLAYERS[id], fresh = meet(save.met, id);
    toast(`<b>${name}${fresh ? ' <em>New!</em>' : ''}</b>${plural(e.n, 'starling')} from ${at}`, faceOf(id), 3.4);
  } else if (e.type === 'learn') toast(e.all ? '<b>That is the whole tune!</b>Now it is yours' : `<b>${['The first', 'The second', 'The third', 'The last'][flight.trails.filter(t => t.known).length - 1]} phrase</b>The band plays it from now on`, null, 3.2);
  else if (e.type === 'guest') {
    meet(save.guests, e.id);
    toast(`<b>${capital(GUESTS[e.id].name)}!</b>${GUESTS[e.id].tell}`, guestFace(e.id), 5);
  } else if (e.type === 'dodge') toast('<b>Too many wings!</b>The falcon gives up, and 15 more starlings join', null, 4);
  else if (e.type === 'scatter') toast(`<b>Whoosh!</b>${plural(e.n, 'bird')} fled. They will be back`, null, 3.4);
  else if (e.type === 'burst' && e.star) sayOnce('star', '<b>A star!</b>You shook it loose', null, 2.6);
  else if (e.type === 'home') toast('<b>Home to the reeds</b>The flock knows the way', null, 4);
  else if (e.type === 'over') finish();
}
// A hint comes when it is of use, and only once in a life.
function teach(dt) {
  if ((hintLeft -= dt) > 0) return;
  hint = '';
  const joined = flight.places.filter(p => p.joined).length, need = id => !save.seen.includes(id), near = t => !t.known && t.notes.some(n => Math.hypot(n.x - flight.x, n.z - flight.z) < 190);
  const id = flight.home ? null : flight.hunter?.state === 'circling' && need('falcon') ? 'falcon' : flight.time > 1.5 && need('steer') ? 'steer' : joined && need('notes') && flight.trails.some(near) ? 'notes' : joined > 1 && need('gather') ? 'gather' : null;
  if (!id) return;
  save.seen.push(id);
  hint = HINTS[id]();
  hintLeft = id === 'steer' ? 7 : 6;
}

// ---- the end of an evening ----
function finish() {
  const { song, birds } = flight, day = today(), best = birds > save.best && save.evenings > 0;
  save.evenings++;
  save.best = Math.max(save.best, birds);
  if (evening.seed === seedOf(day)) save.tonight = { day, birds: save.tonight.day === day ? Math.max(birds, save.tonight.birds) : birds };
  const mine = { seed: evening.seed, day, at: Date.now(), birds, keep: false, beats: song.beats, log: song.log };
  save.songs = trim([mine, ...save.songs]);
  store();
  const phrases = song.known.length, stars = flight.stars.length;
  write('endKind', save.evenings === 1 ? 'Your first evening' : `Evening ${save.evenings.toLocaleString()}`);
  write('endTitle', evening.name);
  write('endBirds', `${plural(birds, 'bird')} came home${best ? ', more than ever' : ''}`);
  $('endBand').replaceChildren(...song.band.map(id => element('li', {}, element('img', { src: faceOf(id), alt: '' }), PLAYERS[id].name)));
  const parts = [phrases === 4 ? 'found the whole tune' : phrases ? `found ${plural(phrases, 'phrase')} of the tune` : '', stars ? `shook ${plural(stars, 'star')} loose` : '', flight.guest?.joined ? `met ${GUESTS[flight.guest.id].name}` : ''].filter(Boolean);
  const did = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  write('endMore', `${!did ? 'The tune is still out there' : phrases ? `You ${did}` : `The tune is still out there, but you ${did}`}. The song is in your songbook.`);
  $('again').onclick = () => hear(mine, 'end');
  openDialog('end');
}
const random = () => Math.floor(Math.random() * 4294967296);
$('next').onclick = () => { closeAll(); begin(random()); };
$('toHome').onclick = () => { $('end').close(); home(); };

// ---- the songbook ----
// Somebody who came along may have been met again at home.
const bandOf = s => [...new Set(s.log.filter(([, kind]) => kind === 'j').map(([, , id]) => id))];
function songs() {
  write('songsText', save.songs.length ? `Every evening leaves a song. The newest ${MOST_SONGS} stay, and those with a star stay longest.` : 'Every evening you fly to its end leaves a song here.');
  $('songList').replaceChildren(...save.songs.map(s => {
    const { name } = new Evening(s.seed), date = new Date(`${s.day}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    const band = bandOf(s).map(id => element('img', { src: faceOf(id), alt: PLAYERS[id].name, title: PLAYERS[id].name }));
    const play = element('button', { className: 'song' }, element('b', {}, name), element('small', {}, `${date}, ${plural(s.birds, 'bird')}`), element('span', {}, ...band));
    play.onclick = () => hear(s, 'songs');
    const keep = element('button', { className: 'star', textContent: s.keep ? '★' : '☆' });
    const tell = () => { keep.setAttribute('aria-pressed', s.keep); keep.setAttribute('aria-label', `Keep ${name}`); keep.textContent = s.keep ? '★' : '☆'; };
    keep.onclick = () => { s.keep = !s.keep; tell(); store(); };
    tell();
    return element('li', {}, play, keep);
  }));
  openDialog('songs');
}
// Plays a song again while the flock flies by itself over the same land.
function hear(s, back) {
  closeAll();
  sound.start();
  listening = { replay: new Replay(s.seed, s), time: -0.4, next: 0, back };
  sound.prepare(['mote', ...bandOf(s)]);
  demo(s.seed);
  $('listening').firstElementChild.textContent = evening.name;
}
function stopSong() {
  const { back } = listening;
  listening = null;
  document.body.classList.remove('listen');
  if (back === 'end') openDialog('end');
  else { home(); songs(); }
}
$('stopSong').onclick = stopSong;
function playSong(dt) {
  const { replay } = listening, { tune } = replay;
  listening.time += dt;
  while (listening.next < tune.steps && tune.time(listening.next) < listening.time + LEAD) {
    const at = tune.time(listening.next), notes = replay.notes(listening.next++);
    if (!notes.length) continue;
    sound.notes(notes, sound.when(at, listening.time), tune.stepTime);
    world.sounded(notes);
  }
  if (listening.time > tune.length + 3) stopSong();
}

// ---- who has been met ----
function showMet() {
  write('bandText', save.met.length ? `${save.met.length} of ${Object.keys(PLAYERS).length} found. Press one to hear it, and to have it with you from the start of an evening.` : 'Nobody yet. Starlings at every roost play something else.');
  $('players').replaceChildren(...Object.entries(PLAYERS).map(([id, p]) => {
    const known = save.met.includes(id), b = element('button', { disabled: !known });
    b.append(known ? element('img', { src: faceOf(id), alt: '' }) : element('i', { textContent: '?' }), element('b', {}, known ? p.name : 'Not met yet'), element('small', {}, save.bring === id ? 'Comes with you' : known ? `from ${p.at}` : ''));
    b.setAttribute('aria-pressed', save.bring === id);
    b.onclick = () => {
      save.bring = save.bring === id ? null : id;
      store();
      sound.start();
      if (sound.ctx) [0, 1, 2, 3].forEach(i => sound.note({ v: id, p: p.role === 'beat' ? [1, 3, 2, 3][i] : { bass: 38, pad: 55, shine: 74 }[p.role] + [0, 4, 7, 12][i] || 67 + [0, 4, 7, 12][i], a: 0.8 }, sound.ctx.currentTime + 0.05 + i * (p.role === 'pad' ? 0.02 : 0.24), p.role === 'pad' ? 1.6 : 0.24));
      const at = [...$('players').children].indexOf(b);
      showMet();
      $('players').children[at].focus();
    };
    return b;
  }));
  write('guestText', save.guests.length ? 'They fly along every evening, and call in tune.' : 'Now and then a bird of another kind circles about, with a white light around it. Fly past to ask it along.');
  $('guests').replaceChildren(...Object.entries(GUESTS).map(([id, g]) => {
    const known = save.guests.includes(id), card = element('div', { className: known ? '' : 'unknown' });
    card.append(known ? element('img', { src: guestFace(id), alt: '' }) : element('i', { textContent: '?' }), element('b', {}, known ? capital(g.name) : 'Not met yet'), element('small', {}, known ? g.tell : ''));
    return card;
  }));
  openDialog('met');
}

// ---- menus ----
function home() {
  const day = today(), seed = seedOf(day), done = save.tonight.day === day;
  if (flying || evening?.seed !== seed || !flight || flight.over) demo(seed);
  const b = $('tonight');
  b.children[0].textContent = done ? 'Tonight, once more' : 'Tonight';
  b.children[1].textContent = evening.name;
  b.children[2].textContent = done ? `Your best tonight: ${plural(save.tonight.birds, 'bird')}` : save.bring ? `${PLAYERS[save.bring].name} comes along` : '';
  openDialog('home');
}
$('tonight').onclick = () => { closeAll(); begin(seedOf(today())); };
$('another').onclick = () => { closeAll(); begin(random()); };
$('songsButton').onclick = songs;
$('bandButton').onclick = showMet;
function pause() {
  const on = flying && !flight.over;
  write('menuTitle', on ? 'Paused' : 'How to play');
  $('menu').querySelector('.close').textContent = on ? 'Fly on' : 'Back';
  $('leave').hidden = !on;
  letGo();
  openDialog('menu');
}
$('pauseButton').onclick = pause;
$('menuButton').onclick = pause;
$('leave').onclick = () => { $('menu').close(); home(); };
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
const tellSound = () => { for (const b of document.querySelectorAll('.sound')) b.textContent = save.sound ? 'Sound is on' : 'Sound is off'; };
for (const b of document.querySelectorAll('.sound')) b.onclick = () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  tellSound();
};
tellSound();
// These two need an answer. Browsers let a second Escape through all the same, so they open again.
for (const id of ['home', 'end']) {
  $(id).addEventListener('cancel', e => e.preventDefault());
  $(id).addEventListener('close', () => { if ((!flying || flight.over) && !listening && !dialogOpen()) openDialog(id); });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (canFly()) pause();
  store();
});
addEventListener('pagehide', store);

// ---- the loop ----
const STEP = 1 / 60;
function tick(dt) {
  sound.tend();
  const still = flying && dialogOpen();
  if (!still) {
    if (flying) steer();
    spare = Math.min(0.1, spare + dt);
    while (spare >= STEP) {
      spare -= STEP;
      flight.step(STEP);
    }
    for (const e of flight.events.splice(0)) happen(e);
    // Notes are told a little before they sound.
    while (heard.length && heard[0].at <= flight.time) {
      const { notes } = heard.shift();
      if (listening) continue;
      world.sounded(notes);
      if (flying) for (const { v } of notes) if (own(PLAYERS, v)) hop(`who-${v}`);
    }
    if (flying) teach(dt);
    else {
      world.swing += dt * 0.07;
      if (flight.over) demo(evening.seed);
    }
    if (listening) playSong(dt);
  }
  messageTick(still ? 0 : dt);
  const loud = flying ? !still : !!listening;
  sound.flight(flying ? flight.gather : listening ? listening.replay.song.close : 0, loud ? clamp((flight.speed - 15) / 35) : 0, loud ? clamp(flight.birds / 1000) : 0);
  world.draw(flight, still ? 0 : dt);
  if (flying) show();
}
// The one who plays hops.
const hops = new Map();
function hop(id) {
  const el = $(id), now = performance.now();
  if (!el || now - (hops.get(id) ?? 0) < 140) return;
  hops.set(id, now);
  el.firstElementChild.animate?.([{ scale: 1.22 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
}
function show() {
  const { birds } = $('hud').children;
  if (differs('birds', flight.birds)) birds.children[1].textContent = flight.birds.toLocaleString();
  const k = Math.round(flight.progress * 200) / 2;
  if (differs('day', k)) {
    $('day').style.setProperty('--k', k / 100);
    $('day').setAttribute('aria-valuenow', Math.round(k));
  }
  for (const id of flight.song.band) if (differs(`who-${id}`, true)) $(`who-${id}`).classList.add('on');
  flight.trails.forEach((t, i) => { if (differs(`phrase-${i}`, t.known)) $(`phrase-${i}`).classList.toggle('on', t.known); });
  const charge = Math.round(flight.charge * 50) * 2;
  if (differs('charge', charge)) gather.style.setProperty('--charge', charge);
  if (differs('full', flight.charge === 1)) gather.classList.toggle('full', flight.charge === 1);
  if (differs('warn', flight.hunter?.state === 'circling')) gather.classList.toggle('warn', flight.hunter?.state === 'circling');
  if (differs('home', flight.home)) gather.hidden = flight.home;
  write('say', hint);
  point();
}
// An arrow at the edge to the nearest roost that cannot be seen.
function point() {
  const arrow = $('arrow'), { w, h } = world.size;
  const next = flight.home ? null : flight.places.filter(p => !p.joined).sort((a, b) => Math.hypot(a.x - flight.x, a.z - flight.z) - Math.hypot(b.x - flight.x, b.z - flight.z))[0];
  const at = next && world.spot(next.x, next.y + 30, next.z), seen = at && !at.behind && at.x > 30 && at.x < w - 30;
  arrow.hidden = !next || seen;
  if (arrow.hidden) return;
  const right = turnBetween(flight.a, Math.atan2(next.x - flight.x, flight.z - next.z)) > 0;
  arrow.style.left = right ? 'auto' : 'max(10px, env(safe-area-inset-left))';
  arrow.style.right = right ? 'max(10px, env(safe-area-inset-right))' : 'auto';
  arrow.firstElementChild.style.rotate = right ? '90deg' : '-90deg';
  if (differs('arrow', next.id)) arrow.lastElementChild.src = faceOf(next.id);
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
  left: [(x, y) => { padStickAt[0] = x; padStickAt[1] = y; }, 'Steer'],
  right: null,
  a: ['Space', 'Hold to gather, let go to burst'],
  rt: 'Space',
  b: null,
  start: ['KeyP', 'Menu'],
});
