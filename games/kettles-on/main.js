// The page of Kettle's On: presses, keys, controller, dialogs, stories, saving and the loop.
const SLOTS = saveSlots('kettles-on'), settings = new SaveSlot('kettles-on'), choice = settings.read() ?? {};
const sound = new Sound();
sound.on = choice.sound !== false;
sound.music = choice.music !== false;
sound.listen();
document.body.insertAdjacentHTML('afterbegin', DEFS);
let book = new Book(), evening = null, day = '', result = null, roomNow = '';
const playing = () => !!evening && !!slot && !stopped && !dialogOpen();
const fill = (id, html) => { if (differs(id, html)) $(id).innerHTML = html; };
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

// ---- whose game ----
const save = () => { if (slot && !stopped) slot.write(book.save()); };
const keepChoice = () => settings.write({ sound: sound.on, music: sound.music });
function open(which) {
  slot = which;
  stopped = false;
  book = new Book(slot.read() ?? {});
  save();
  toHall();
}
function showStart() {
  save();
  slot = evening = null;
  closeAll();
  showRoom('front');
  showPlayers(SLOTS, { open, about(data) { const b = new Book(data); return b.closed ? [`${plural(b.closed, 'evening')}, ${b.allStars} ★`, `${Object.keys(REGULARS).filter(id => b.moved(id)).length} moved on`] : 'New tea room'; } });
}
guardSave(save, { hide: () => { if (playing()) openMenu(); }, stop: () => { evening = null; } });
keepOpen('start', 'elsewhere', 'hall', 'after', 'story');
closeButtons();
askFirst(() => { slot.write({}); $('sure').hidden = true; open(slot); });

// ---- the room and its things ----
function showRoom(id) {
  const r = ROOM_ART[id];
  if (differs('room', id)) {
    $('wall').innerHTML = `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMin slice"><defs>${SKY}</defs>${r.art()}<g id="pretty"></g></svg>`;
    $('floor').style.background = `linear-gradient(${r.floor[0]}, ${r.floor[1]})`;
    delete drawn.pretty;
  }
  roomNow = id;
  fill('pretty', ['ferns', 'lights'].filter(g => book.gear.includes(g)).map(g => PRETTY[g]()).join(''));
  fill('shelf', Object.keys(REGULARS).filter(g => book.moved(g)).map(keepsake).join(''));
  $('cat').hidden = !book.gear.includes('cat');
}
$('cat').innerHTML = catArt();
$('cat').onclick = () => { sound.happen('purr'); replay($('cat'), 'purr'); };
for (const [id, name] of [['comeSign', 'chair'], ['heartSign', 'heart'], ['glimmerSign', 'glimmer']]) $(id).innerHTML = sign(name);

// Everything on the counter that can be pressed has a name in `data-at`, and what it does is here.
const ACTS = {
  seat: i => evening.serve(+i), slot: i => evening.hold(+i), pot: i => evening.pot(+i), grill: i => evening.grill(+i), tin: id => evening.leaf(id), ex: id => evening.extra(id), kettle: () => evening.kettle(), sink: () => evening.sink(),
};
function act(at) {
  if (!playing()) return;
  const [, what, which] = at.match(/^(seat|slot|pot|grill|kettle|sink|tin|ex)-?(\w*)$/);
  ACTS[what](which);
  happenAll();
  draw();
}
const station = (at, label, key, inside = '', className = '') => `<button data-at="${at}" class="${className}" aria-label="${label}">${inside}${key ? `<kbd class="keys" aria-hidden="true">${key}</kbd>` : ''}</button>`;
function setTable() {
  const n = evening.n, here = (table, from = n) => Object.keys(table).filter(id => table[id].from <= from);
  drawAgain();
  showRoom(roomOf(n).id);
  $('seats').innerHTML = Array.from({ length: SEATS }, (_, i) => `<button class="seat" data-at="seat${i}"><span class="bubble"><span class="order"></span><span class="patience"><i></i><i></i><i></i></span></span><span class="ghost"></span><span class="table"><span class="served"></span></span><kbd class="keys" aria-hidden="true">${'ASDF'[i]}</kbd></button>`).join('');
  $('tray').innerHTML = `<div class="slots">${Array.from({ length: evening.room }, (_, i) => station(`slot${i}`, '', '', '', 'slot')).join('')}</div>${station('sink', 'Pour away what is in hand', 'B', sign('sink'), 'sink')}`;
  $('pots').innerHTML = evening.pots.map((_, i) => station(`pot${i}`, `Teapot ${i + 1}`, 'QWER'[i], '<span class="lights"><i></i><i></i><i></i></span><span class="art"></span>', 'potSpot')).join('') + station('kettle', 'Kettle', 'K', `<span class="water"></span><span class="art">${kettleArt()}</span><span class="steam"><i></i><i></i><i></i></span>`, 'kettle');
  $('extras').innerHTML = here(EXTRAS).map((id, i) => station(`ex-${id}`, capital(EXTRAS[id].name), 'ZXCV'[i], sign(id), 'extra')).join('') + evening.grills.map((_, i) => station(`grill${i}`, 'Toast a crumpet', 'GH'[i], '<span class="art"></span><span class="bar"></span>', 'grill')).join('');
  $('extras').hidden = !$('extras').innerHTML;
  $('tins').innerHTML = here(LEAVES).map((id, i) => station(`tin-${id}`, `${LEAVES[id].name} tea`, String(i + 1), `${sign(id)}<small>${LEAVES[id].short ?? LEAVES[id].name}</small>`, 'tin')).join('');
  for (const id of here(LEAVES)) spot(`tin-${id}`).style.setProperty('--c', LEAVES[id].color);
  $('bench').style.setProperty('--tins', here(LEAVES).length);
  point(null);
  last = 'tin-ember';
}
const spot = at => document.querySelector(`[data-at="${at}"]`);
$('game').addEventListener('click', e => {
  const b = e.target.closest('[data-at]');
  if (!b) return;
  // Something pressed by finger or mouse is where the arrows go on from.
  if (e.isTrusted) { point(null); last = b.dataset.at; }
  act(b.dataset.at);
});

// ---- keys ---- The arrows move a ring from thing to thing, and Enter or Space presses what it is on.
let ring = null, last = 'tin-ember';
function point(at) {
  spot(ring)?.classList.remove('at');
  ring = at;
  if (!at) return;
  last = at;
  spot(at)?.classList.add('at');
}
const canPoint = el => { const at = el.dataset.at, [what, i] = [at.slice(0, 4), at.slice(4)]; return what === 'seat' ? evening.guestAt(+i)?.state === 'wait' : what === 'slot' ? !!evening.tray[i] : true; };
function go(x, y) {
  const from = spot(last) ?? spot('kettle');
  if (!ring) return point(from.dataset.at);
  const list = [...document.querySelectorAll('#game [data-at]')].filter(el => el !== from && canPoint(el)), i = padNext(from.getBoundingClientRect(), list.map(el => el.getBoundingClientRect()), x, y);
  if (i >= 0) point(list[i].dataset.at);
}
const KEYS = { KeyK: 'kettle', KeyB: 'sink', Backspace: 'sink', KeyG: 'grill0', KeyH: 'grill1' };
[...'QWER'].forEach((k, i) => { KEYS[`Key${k}`] = `pot${i}`; });
[...'ASDF'].forEach((k, i) => { KEYS[`Key${k}`] = `seat${i}`; });
[...'ZXCV'].forEach((k, i) => { KEYS[`Key${k}`] = `ex-${Object.keys(EXTRAS)[i]}`; });
Object.keys(LEAVES).forEach((id, i) => { KEYS[`Digit${i + 1}`] = KEYS[`Numpad${i + 1}`] = `tin-${id}`; });
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, PRESS = ['Enter', 'Space', 'NumpadEnter'];
// In dialogs the arrows go from button to button, and scroll where there is none.
function goInDialog(x, y) {
  const box = [...document.querySelectorAll('dialog[open]')].findLast(d => d.contains(document.activeElement)), list = box ? [...box.querySelectorAll('button:not(:disabled), a[href]')].filter(el => el.offsetParent) : [], from = list.indexOf(document.activeElement);
  if (from < 0) return false;
  const rest = list.filter((_, i) => i !== from), i = padNext(list[from].getBoundingClientRect(), rest.map(el => el.getBoundingClientRect()), x, y);
  if (i >= 0) rest[i].focus();
  return i >= 0;
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (dialogOpen() && ARROWS[e.code] && goInDialog(...ARROWS[e.code])) e.preventDefault();
  if (!playing()) return;
  if (ARROWS[e.code]) go(...ARROWS[e.code]);
  else if (PRESS.includes(e.code)) {
    // A button reached with Tab works as any other. Otherwise it is the ring, which has to be seen first.
    const focus = document.activeElement?.closest?.('button');
    if (focus && focus.matches(':focus-visible') && !ring) return;
    if (!e.repeat) { if (ring) act(ring); else point(last); }
  } else if (e.code === 'KeyN') { if (!e.repeat && evening.tray.length) act(`slot${(evening.held + 1) % evening.tray.length}`); }
  else if (e.code === 'Escape' || e.code === 'KeyP') openMenu();
  else if (KEYS[e.code]) { if (!e.repeat && spot(KEYS[e.code])) act(KEYS[e.code]); }
  else return;
  e.preventDefault();
});
// Firefox presses a button with Space only when the key comes up.
addEventListener('keyup', e => { if (e.code === 'Space' && playing() && ring) e.preventDefault(); });

// ---- what happens ----
let hintLeft = 0;
function tell(text, seconds = 1.8) { write('hint', text); hintLeft = seconds; $('hint').classList.toggle('off', !text); }
const overSeat = seat => { const r = $('room').getBoundingClientRect(), s = spot(`seat${seat}`).getBoundingClientRect(), g = spot(`seat${seat}`).querySelector('.ghost').getBoundingClientRect(); return [`${s.left + s.width / 2 - r.left}px`, `${g.top - r.top}px`]; };
const MARKS = { milk: 'milk', honey: 'honey', lemon: 'lemon', web: 'web' };
function happen(e) {
  const at = 'seat' in e ? spot(`seat${e.seat}`) : null;
  if (!['leave', 'no', 'hello', 'closed'].includes(e.type)) sound.happen(e.type, e.hearts ?? e.lights);
  if (e.type === 'no') {
    sound.happen('no');
    const el = e.at === 'pots' ? $('pots') : e.at === 'tray' ? $('tray') : spot(e.at);
    if (el) replay(el, 'nudge');
    tell(WHY[e.why]);
  } else if (e.type === 'served') {
    const [x, y] = overSeat(e.seat);
    popUp('♥'.repeat(e.hearts), 'love', x, y);
    setTimeout(() => popUp(`+${e.paid}`, 'paid', x, y), 350);
    if (e.off) tell(e.off > 0 ? 'A little strong. That cost one heart' : 'A little pale. That cost one heart', 2.6);
  } else if (e.type === 'hello') {
    const [x, y] = overSeat(e.seat);
    sound.happen('hello');
    replay(at, 'nod');
    for (const id of e.lacks) { const m = at.querySelector(MARKS[id] ? `.order .${id}` : '.order .leaves'); if (m && id !== 'less') replay(m, 'want'); }
    popUp(e.lacks.length ? NOT_YET[e.lacks[0]] : e.hello ? any(HELLOS) : '…', 'word', x, y);
  } else if (e.type === 'pour' || e.type === 'extra') requestAnimationFrame(() => spot(`slot${e.slot}`) && replay(spot(`slot${e.slot}`), 'pop'));
  else if (e.type === 'boiled') replay(spot('kettle'), 'pop');
  else if (e.type === 'arrive') { const g = evening.guestAt(e.seat); if (g.who) toast(`<b>${nameOf(g.who)}</b>`, null, 2.2); }
  else if (e.type === 'closed') setTimeout(closing, 500);
}
const happenAll = () => { if (evening) for (const e of evening.events.splice(0)) happen(e); };
const nameOf = (id, done = book.moved(id)) => (done && NAME_LATER[id]) || REGULARS[id].name;

// ---- the first evening, step by step ---- What to press next for whoever has waited longest.
function advice() {
  const e = evening, waits = e.guests.filter(g => g.state === 'wait').sort((a, b) => b.waited - a.waited), g = waits[0];
  if (!g) return ['', e.guests.some(h => h.state === 'sip') ? 'Look at that. Much better' : 'Somebody is at the door…'];
  const ready = waits.find(w => e.suits(w, 'tea') >= 0);
  if (ready) return [`seat${ready.seat}`, 'Press the guest to hand over the cup'];
  const leaf = g.order.leaves[0], i = e.pots.findIndex(p => p.leaves[0] === leaf), dry = e.pots.findIndex(p => p.leaves.length && !p.wet);
  if (e.boiling) return ['', 'The kettle is on. Wait for the whistle'];
  if (i >= 0 && e.pots[i].wet) return e.lights(e.pots[i]) ? [`pot${i}`, 'One light is on, as they asked. Press the pot'] : ['', 'Now it brews. Wait for the first light'];
  if (i >= 0 && dry === i) return ['kettle', e.pours ? 'Press the kettle for hot water' : 'The kettle is empty. Press it to boil more'];
  return [`tin-${leaf}`, `They would like ${LEAVES[leaf].name}. Press the ${LEAVES[leaf].name} tin`];
}

// ---- drawing ---- Only what has changed.
const lightsArt = n => `<span class="lights">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const signs = (ids, name) => (ids.length ? `<span class="signs ${name}">${ids.map(id => `<span class="${id}">${sign(id)}</span>`).join('')}</span>` : '');
const orderText = o => `${o.leaves.map(l => LEAVES[l].name).join(' and ')}, ${plural(o.strength, 'light')}${o.extras.map(x => `, ${EXTRAS[x].name}`).join('')}${o.bun ? ', and a crumpet' : ''}`;
const toggle = (el, name, on) => { if (el.classList.contains(name) !== !!on) el.classList.toggle(name, !!on); };
function draw() {
  const e = evening;
  $('count').hidden = !e;
  if (!e) return;
  write('come', String(e.toCome));
  write('hearts', String(e.hearts));
  write('glimmers', String(e.glimmers));
  $('streak').hidden = e.streak < 3;
  write('streak', `${e.streak} in a row!`);
  const wanted = [];
  for (let i = 0; i < SEATS; i++) {
    const g = e.guestAt(i), el = spot(`seat${i}`), [bubble, ghost] = el.children;
    toggle(el, 'empty', !g);
    if (!g) { if (differs(`seat${i}`, '')) { ghost.innerHTML = ''; el.setAttribute('aria-label', 'An empty chair'); } for (const c of ['in', 'wait', 'sip', 'go', 'ready']) toggle(el, c, false); continue; }
    if (differs(`seat${i}`, e.seats[i])) ghost.innerHTML = ghostArt(g.who ? lookOf(g.who) : g.look);
    for (const c of ['in', 'wait', 'sip', 'go']) toggle(el, c, g.state === c);
    const left = e.heartsLeft(g), part = Math.round(e.heartPart(g) * 24) / 24, o = g.order;
    if (differs(`order${i}`, `${e.seats[i]}${g.got.tea}${g.got.bun}`)) {
      bubble.firstElementChild.innerHTML = `<span class="tea${g.got.tea ? ' got' : ''}">${signs(o.leaves, 'leaves')}${lightsArt(o.strength)}${signs(o.extras, 'small')}</span>${o.bun ? `<span class="signs small${g.got.bun ? ' got' : ''}"><span class="bun">${sign('bun')}</span></span>` : ''}`;
      el.setAttribute('aria-label', `${g.who ? nameOf(g.who) : 'A guest'} would like ${orderText(o)}`);
    }
    if (differs(`wait${i}`, `${left} ${part}`)) [...bubble.lastElementChild.children].forEach((h, k) => h.style.setProperty('--p', `${(k < left - 1 ? 1 : k === left - 1 ? part : 0) * 100}%`));
    toggle(el, 'glad', g.state === 'sip' || g.state === 'go');
    toggle(el, 'tired', g.state === 'wait' && left === 1);
    toggle(el, 'faint', g.state === 'wait' && left < 3);
    toggle(el, 'ready', g.state === 'wait' && (e.suits(g, 'tea') >= 0 || e.suits(g, 'bun') >= 0));
    if (g.state === 'wait' && !g.got.tea) wanted.push(o);
    const cup = el.querySelector('.served');
    if (differs(`served${i}`, `${g.got.tea}${g.got.bun}${e.seats[i]}`)) cup.innerHTML = (g.got.tea ? cupArt(o, book.gear.includes('china')) : '') + (g.got.bun ? sign('bun') : '');
  }
  e.tray.concat(Array(e.room - e.tray.length).fill(null)).forEach((c, i) => {
    const el = spot(`slot${i}`);
    toggle(el, 'held', i === e.held);
    toggle(el, 'empty', !c);
    if (!differs(`slot${i}`, c ? JSON.stringify(c) : '')) return;
    el.innerHTML = !c ? '' : c.kind === 'bun' ? `<span class="big">${sign('bun')}</span>` : `<span class="mug">${cupArt(c, book.gear.includes('china'))}${signs(c.leaves, 'on')}${signs(c.extras, 'in')}</span>${lightsArt(c.strength)}`;
    el.setAttribute('aria-label', !c ? 'Room on the tray' : c.kind === 'bun' ? 'A crumpet' : `A cup of ${orderText({ ...c, bun: false })}`);
  });
  e.pots.forEach((p, i) => {
    const el = spot(`pot${i}`), n = e.lights(p);
    if (differs(`pot${i}`, `${p.leaves}${p.wet}${n}`)) {
      el.querySelector('.art').innerHTML = potArt(p.leaves, p.wet, n) + (p.wet ? `<span class="chip">${p.leaves.map(sign).join('')}</span>` : '');
      [...el.firstElementChild.children].forEach((l, k) => l.classList.toggle('on', k < n));
      el.setAttribute('aria-label', `Teapot ${i + 1}: ${!p.leaves.length ? 'empty' : p.leaves.map(l => LEAVES[l].name).join(' and ') + (p.wet ? `, ${plural(n, 'light')}` : ', waiting for water')}`);
    }
    toggle(el, 'wet', p.wet);
    toggle(el, 'dry', p.leaves.length && !p.wet);
    toggle(el, 'done', n > 0);
    if (p.wet && n < 3) { const from = n ? BREW[n - 1] : 0; el.firstElementChild.children[n].style.setProperty('--p', `${Math.round((p.t - from) / (BREW[n] - from) * 20) * 5}%`); }
    toggle(el, 'right', e.gentle && n && wanted.some(o => o.strength === n && sameSet(o.leaves, p.leaves)));
  });
  const k = spot('kettle');
  toggle(k, 'boiling', e.boiling > 0);
  toggle(k, 'low', !e.boiling && !e.pours);
  toggle(k, 'hot', !e.boiling && e.pours);
  const water = e.boiling > 0 ? `b${Math.round((1 - e.boiling / e.boilTime) * 20)}` : String(e.pours);
  if (differs('water', water)) {
    const full = e.boiling > 0 ? (1 - e.boiling / e.boilTime) * e.most : e.pours;
    k.firstElementChild.innerHTML = Array.from({ length: e.most }, (_, i) => `<i class="${i < full ? 'on' : ''}"></i>`).join('');
    k.setAttribute('aria-label', e.boiling > 0 ? 'Kettle, on the boil' : e.pours ? `Kettle, ${plural(e.pours, 'pour')} left` : 'Kettle, empty. Press to boil more');
  }
  e.grills.forEach((t, i) => {
    const el = spot(`grill${i}`), done = t !== null && t >= TOAST;
    if (differs(`grill${i}`, t === null ? 'no' : done)) el.firstElementChild.innerHTML = forkArt(t === null ? null : done ? 1 : 0);
    toggle(el, 'done', done);
    if (differs(`toast${i}`, t === null ? 0 : Math.min(20, Math.round(t / TOAST * 20)))) el.children[1].style.setProperty('--p', `${t === null ? 0 : Math.min(100, t / TOAST * 100)}%`);
  });
  const [target, words] = e.n === 1 && !day && !book.stars.first ? advice() : ['', ''];
  if (differs('target', target)) { document.querySelector('.target')?.classList.remove('target'); if (target) spot(target)?.classList.add('target'); }
  if (hintLeft <= 0) { write('hint', words); toggle($('hint'), 'off', !words); }
}

// ---- the hall: what evening it is ----
function toHall() {
  evening = null;
  closeAll();
  quiet();
  const n = book.open, next = EVENINGS[n - 1], all = book.closed >= LAST, room = roomOf(n).id;
  drawAgain();
  showRoom(room);
  for (const id of ['seats', 'tray', 'pots', 'extras', 'tins']) $(id).innerHTML = '';
  tell('', 0);
  purse();
  $('tonight').firstElementChild.textContent = all ? 'Everybody knows the way here now' : `Tonight, evening ${n}`;
  $('tonight').lastElementChild.textContent = all ? SAYS_FULL : next.name;
  $('tonight').onclick = () => before(all ? 0 : n);
  $('fullButton').hidden = !book.fullOpen || all;
  const best = book.full.day === today() ? `Today's best: ${book.full.best} of 48 hearts` : 'Sixteen guests, different every day';
  $('fullButton').lastElementChild.textContent = best;
  $('rooms').replaceChildren(...ROOMS.map((r, i) => {
    const list = EVENINGS.filter(e => roomOf(e.n).id === r.id), here = r.from <= n;
    return element('section', { className: here ? '' : 'shut' }, element('h3', {}, here ? r.name : `Evening ${r.from}: another room`), ...(here ? [element('div', { className: 'evenings' }, ...list.map(e => {
      const s = book.stars[e.id] ?? 0, b = element('button', { disabled: e.n > n, onclick: () => before(e.n), title: e.n <= n ? e.name : '' }, element('b', {}, String(e.n)), element('small', {}, s ? starText(s) : e.n === n ? 'Tonight' : ''));
      b.setAttribute('aria-label', `Evening ${e.n}, ${e.n <= n ? `${e.name}, ${plural(s, 'star')}` : 'not yet'}`);
      return b;
    }))] : []));
  }));
  openDialog('hall');
  $('hall').scrollTop = 0;
}
const SAYS_FULL = 'A full house';
const purse = () => { for (const id of ['purse', 'purse2']) $(id).innerHTML = `${sign('glimmer')}<b>${book.glimmers.toLocaleString()}</b>${id === 'purse' ? `<span>★ ${book.allStars}/${LAST * 3}</span>` : ''}`; };
$('fullButton').onclick = () => before(0);

// Evening `n`, or 0 for a full house.
const NEW_THINGS = {
  first: [], lights: [['moon', 'A third tea: Moonflower'], [null, 'The lights now matter. Pour when as many are lit as they asked for']], milk: [['milk', 'Milk. Pour the tea first, then press the jug']], honey: [['honey', 'Honey, for the cup in your hand']],
  rose: [['rose', 'A new tea: Rose']], blend: [['mint', 'Blends! Two leaves in one pot, then the water'], [null, 'Wrong leaf? Press the pot to tip it out']], lemon: [['lemon', 'Lemon, for the cup in your hand']], fog: [['fog', 'A new tea: Fog']],
  crumpet: [['bun', 'Crumpets. Put one on the fork, and take it when it is brown']], web: [['web', 'Cobweb, for the cup in your hand']], star: [['star', 'The last tea: Starlight']],
};
function before(n) {
  const e = EVENINGS[n - 1], at = n || book.closed;
  write('beforeRoom', n ? `Evening ${n}, ${roomOf(n).name}` : roomOf(at).name);
  write('beforeTitle', e ? e.name : 'A full house');
  write('beforeSay', SAYS[e ? e.id : 'full_house']);
  $('pellFace').innerHTML = book.moved('pell') ? keepsake('pell') : ghostArt(LOOK.pell);
  $('news').replaceChildren(...(NEW_THINGS[e?.id] ?? []).map(([id, text]) => { const p = element('p', {}, element('i'), text); p.firstChild.innerHTML = id ? sign(id) : lightsArt(2); return p; }));
  $('openDoor').onclick = () => begin(n);
  openDialog('before');
}
function begin(n) {
  closeAll();
  day = n ? '' : today();
  evening = n ? book.evening(n) : book.fullHouse(day);
  result = null;
  quiet();
  setTable();
  draw();
}

// ---- closing time ----
function closing() {
  if (!evening?.done || result) return;
  result = book.close(evening, day);
  save();
  sound.happen('closed');
  const r = result, all = r.hearts === r.most, sum = `${r.hearts} of ${r.most} hearts, ${plural(r.glimmers, 'glimmer')}${r.streak >= 3 ? `, ${r.streak} perfect in a row` : ''}.`;
  write('afterTitle', all ? 'A perfect evening' : 'Closing time');
  $('afterStars').innerHTML = [1, 2, 3].map(i => `<i class="${i <= r.stars ? 'on' : ''}">★</i>`).join('');
  $('afterStars').setAttribute('aria-label', plural(r.stars, 'star'));
  write('afterCount', sum);
  const more = r.told.map(t => nameOf(t.id, false)), names = more.length > 1 ? `${more.slice(0, -1).join(', ')} and ${more.at(-1)}` : more[0];
  write('afterSay', [more.length ? `${names} ${more.length > 1 ? 'have' : 'has'} stayed behind, and would like to tell you something.` : day && r.better ? 'That is your best full house today.' : 'The cups are washed, and the lamp is still warm.', r.quiet.length ? `${r.quiet.map(id => nameOf(id, false)).join(' and ')} went quietly. They will be back.` : ''].join(' ').trim());
  write('afterGo', more.length ? 'Sit down with them' : 'Good night');
  $('afterGo').onclick = () => { $('after').close(); tellStories([...r.told]); };
  // Coming again would skip the story, so that goes first.
  $('afterAgain').hidden = more.length > 0;
  $('afterAgain').onclick = () => begin(day ? 0 : evening.n);
  openDialog('after');
}
// Page by page. A last chapter ends with somebody moving on.
function tellStories(list) {
  const t = list.shift();
  if (!t) return toHall();
  const { id, chapter } = t, story = STORIES[id], last = chapter === story.chapters.length - 1, pages = story.chapters[chapter].map(text => ({ text }));
  if (last) pages.push({ text: story.gone, gone: true });
  if (id === 'pell') pages.push(...ENDING.map(text => ({ text, end: true })));
  let i = 0;
  const box = $('storyArt'), show = () => {
    const p = pages[i];
    if (!i) box.innerHTML = ghostArt(lookOf(id));
    if (p.gone) { box.innerHTML = `<span class="leaving">${ghostArt(lookOf(id, true))}</span><span class="left">${keepsake(id)}</span>`; sound.happen('gone'); } else if (i) sound.happen('page');
    if (p.end) box.innerHTML = kettleArt();
    box.className = p.gone ? 'gone' : 'here';
    write('storyName', p.gone ? story.keepsake : p.end ? 'Kettle\'s On' : nameOf(id, last && i === pages.length - 1));
    write('storyText', p.text);
    replay($('storyText'), 'fresh');
    write('storyGo', i < pages.length - 1 ? 'Go on' : last ? 'Good night' : 'Until next time');
  };
  $('storyGo').onclick = () => { if (++i < pages.length) show(); else { $('story').close(); tellStories(list); } };
  show();
  openDialog('story');
}

// ---- cupboard, guest book, menu ----
const GEAR_ART = { pot3: () => potArt(['mint'], true, 2), pot4: () => potArt(['rose'], true, 2), tray: () => cupArt({ leaves: ['ember'], strength: 2, extras: [] }), kettle: kettleArt, flame: () => sign('ember'), cushions: () => sign('chair'), grill2: () => forkArt(1), cat: catArt, lights: () => sign('star'), ferns: () => sign('mint'), china: () => cupArt({ leaves: ['rose'], strength: 1, extras: [] }, true) };
function showCupboard(focus) {
  purse();
  $('gear').replaceChildren(...Object.entries(GEAR).map(([id, g]) => {
    const has = book.gear.includes(id), early = g.from > book.open, b = element('button', { disabled: !book.canBuy(id), className: has ? 'has' : '', onclick: () => { if (book.buy(id)) { sound.happen('buy'); save(); showCupboard(id); } } });
    b.innerHTML = `<i>${early ? '' : GEAR_ART[id]()}</i><span><b>${early ? 'Something at the back' : g.name}</b><small>${early ? `From evening ${g.from}` : g.about}</small></span><em>${has ? 'Yours' : early ? '' : `${sign('glimmer')}${g.cost}`}</em>`;
    return b;
  }));
  openDialog('cupboard');
  showRoom(roomNow);
  if (focus) ([...$('gear').children].find(b => !b.disabled) ?? $('cupboard').querySelector('.close')).focus();
}
$('cupboardButton').onclick = () => showCupboard();
$('cupboard').addEventListener('close', purse);
function showGuests() {
  const met = Object.keys(REGULARS).filter(id => book.told[id]);
  write('guestsText', `${plural(book.served, 'guest')} served. ${Object.keys(REGULARS).filter(id => book.moved(id)).length} of ${Object.keys(REGULARS).length} regulars have moved on.`);
  $('regulars').replaceChildren(...Object.keys(REGULARS).map(id => {
    const told = book.told[id], done = book.moved(id), b = element('button', { disabled: !told });
    b.innerHTML = `<i>${done ? keepsake(id) : told ? ghostArt(lookOf(id)) : ''}</i><span><b></b><small></small></span>`;
    b.querySelector('b').textContent = told ? nameOf(id) : 'Somebody you have not met';
    b.querySelector('small').textContent = done ? `Moved on. Left you: ${STORIES[id].keepsake}` : told ? `${STORIES[id].about}. ${told} of ${REGULARS[id].chapters.length} told` : '';
    b.onclick = () => reread(id);
    return b;
  }));
  if (!met.length) $('guestsText').textContent = 'Nobody has told you anything yet. Serve the regulars well, and they will stay behind for a chat.';
  openDialog('guests');
}
function reread(id) {
  const text = STORIES[id].chapters.slice(0, book.told[id]).flat();
  if (book.moved(id)) text.push(STORIES[id].gone);
  let i = 0;
  const show = () => {
    $('storyArt').innerHTML = ghostArt(lookOf(id, book.moved(id)));
    $('storyArt').className = 'here';
    write('storyName', nameOf(id));
    write('storyText', text[i]);
    replay($('storyText'), 'fresh');
    write('storyGo', i < text.length - 1 ? 'Go on' : 'Close');
  };
  $('storyGo').onclick = () => { sound.happen('page'); if (++i < text.length) show(); else $('story').close(); };
  show();
  openDialog('story');
}
$('guestsButton').onclick = showGuests;
function openMenu() {
  $('sure').hidden = true;
  $('leaveEvening').hidden = !evening;
  tellChoice();
  openDialog('menu');
  $('menu').scrollTop = 0;
}
$('menuButton').onclick = openMenu;
$('hallMenu').onclick = openMenu;
const tellChoice = () => { write('soundButton', sound.on ? 'Sound is on' : 'Sound is off'); write('musicButton', sound.music ? 'Music is on' : 'Music is off'); write('gentleButton', book.gentle ? 'Gentle evenings are on' : 'Gentle evenings are off'); };
$('soundButton').onclick = () => { sound.setOn(!sound.on); keepChoice(); tellChoice(); };
$('musicButton').onclick = () => { sound.music = !sound.music; keepChoice(); tellChoice(); };
$('gentleButton').onclick = () => { book.gentle = !book.gentle; save(); tellChoice(); };
$('leaveEvening').onclick = toHall;
$('toStart').onclick = showStart;

// ---- the loop ----
function tick(dt) {
  const on = playing();
  if (on) {
    // In small steps, so that a slow machine plays the same evening.
    for (let left = dt; left > 1e-6; left -= 1 / 30) evening.step(Math.min(left, 1 / 30));
    happenAll();
    hintLeft -= dt;
  }
  draw();
  messageTick(on ? dt : 0);
  sound.play(roomNow, !!slot && !document.hidden);
  document.body.classList.toggle('still', !!evening && !on);
}
$('startArt').innerHTML = ghostArt(LOOK.nan) + kettleArt() + ghostArt(LOOK.ferris);
showStart();
runLoop(tick);

// ---- controller ----
usePad({
  play: playing,
  left: ['arrows', 'Move along the counter'],
  right: null,
  a: ['Enter', 'Press'],
  b: ['KeyB', 'Pour away'],
  x: ['KeyN', 'Next cup'],
  y: ['KeyK', 'Kettle'],
  lb: 'KeyN',
  rb: 'KeyN',
  start: ['KeyP', 'Menu'],
});
