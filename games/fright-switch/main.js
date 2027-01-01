// The page: the house, a room, the show when visitors come in, input and saving.

const sound = new Sounds();
sound.listen();
const PLAYER = 'fright-switch-player';
let player = 1;
let slot;
let save;
let room = null; // The room on the screen, or null at the house.
let board;
let used = new Set(); // Switches that are being used now.
let held = '*'; // The part that a press puts on the wall.
let guess = new Set();
let misses = 0;
let hints = 0;
let shown = false;
let busy = false; // While visitors walk in.
let visit = 0; // Counts shows, so that leaving a room stops the one that runs.
let results = [];
let wasOn = '';

const store = () => slot.write(save, other => takeStars(save, other));
const wait = ms => new Promise(done => setTimeout(done, ms));
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const low = ch => PARTS[ch].name.toLowerCase();

function choosePlayer(n) {
  player = n;
  slot = new SaveSlot(`fright-switch-${n}`);
  const data = slot.read();
  if (data && data.version !== 1) slot.keepDamaged(data);
  save = loadSave(data);
  sound.setOn(save.sound);
  try { localStorage.setItem(PLAYER, n); } catch { /* blocked: ask again next time */ }
  showHome();
}

// ---------------------------------------------------------------- the house

function showHome() {
  visit++;
  busy = false;
  if (room === BENCH) save.bench = board.rows();
  store();
  room = null;
  $('home').hidden = false;
  $('work').hidden = true;
  $('players').replaceChildren(...[1, 2, 3].map(n => {
    const b = element('button', {}, `Player ${n}`);
    b.ariaPressed = n === player;
    b.onclick = () => choosePlayer(n);
    return b;
  }));
  // The hall is at the bottom, as in a house. For a keyboard it still comes first.
  $('floors').replaceChildren(...FLOORS.map((floor, f) => {
    const row = element('div', { className: 'floor' }, element('p', {}, element('b', {}, floor.name), ` ${floor.about}`));
    const rooms = element('div', { className: 'rooms' });
    ROOMS.slice(f * 5, f * 5 + 5).forEach((r, j) => {
      const i = f * 5 + j;
      const n = save.stars[r.id] ?? 0;
      const b = element('button', { className: n ? 'lit' : isOpen(save, i) ? 'open' : '' });
      b.innerHTML = `${roomArt(r, i, n)}<span>${n ? starText(n) : isOpen(save, i) ? 'Go in' : 'Locked'}</span>`;
      b.ariaLabel = `${r.name}, ${n ? plural(n, 'star') : isOpen(save, i) ? 'open' : 'locked'}`;
      b.disabled = !isOpen(save, i);
      b.onclick = () => enter(r);
      rooms.append(b);
    });
    row.append(rooms);
    return row;
  }));
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const all = Object.keys(save.stars).length === ROOMS.length;
  write('intro', all ? `The whole house is haunted again! You have ${total} of ${ROOMS.length * 3} stars.` : total ? `${plural(Object.keys(save.stars).length, 'room')} of ${ROOMS.length} haunted, ${plural(total, 'star')}. Which one is next?` : 'Great-Aunt Ohm’s haunted house has stopped haunting. Mend the wires, light it up, and scare the visitors silly.');
  showSound();
}
const showSound = () => document.querySelectorAll('.soundButton').forEach(b => { b.textContent = save.sound ? 'Sound on' : 'Sound off'; });

// ---------------------------------------------------------------- a room

function enter(next) {
  visit++;
  busy = false;
  room = next;
  board = new Board(room);
  if (room === BENCH) board.fill(save.bench);
  used = new Set();
  guess = new Set();
  results = [];
  misses = hints = 0;
  shown = false;
  wasOn = '';
  held = Object.keys(room.stock ?? {}).find(ch => board.left(ch) > 0) ?? '*';
  $('home').hidden = true;
  $('work').hidden = false;
  document.body.style.setProperty('--wall', WALLS[Math.max(0, Math.floor(ROOMS.indexOf(room) / 5))]);
  write('roomName', room.name);
  $('ohm').innerHTML = ghost;
  tell(room.say);
  write('go', room.guess ? 'Switch it on!' : 'Let them in!');
  $('go').hidden = $('help').hidden = room === BENCH;
  $('clear').hidden = !!room.guess;
  write('help', 'Help me');
  draw();
  $('side').scrollTop = 0;
}
function tell(text, mood = '') {
  write('say', text);
  $('talk').className = mood;
}

const S = 100;
const FLOOR = 130;
function draw() {
  const w = ((board.wide - 1) / 2) * S;
  const h = ((board.high - 1) / 2) * S;
  // In a room for guessing, nothing works until it is switched on.
  const dark = room.guess && !results.length;
  const { parts, short } = board.solve([...used]);
  const by = Object.fromEntries(parts.map(p => [`${p.r},${p.c}`, p]));
  const wires = [];
  const things = [];
  const hits = [];
  const live = new Set();
  for (const [r, c] of board.spots) {
    const ch = board.at(r, c);
    const x = (c / 2) * S;
    const y = (r / 2) * S;
    const across = r % 2 === 0;
    const d = across ? `M${x - 50} ${y}H${x + 50}` : `M${x} ${y - 50}V${y + 50}`;
    const mine = board.isMine(r, c);
    if (ch !== ' ') {
      for (const [a, b] of across ? [[r, c - 1], [r, c + 1]] : [[r - 1, c], [r + 1, c]]) live.add(`${a},${b}`);
      const p = by[`${r},${c}`];
      const { kind } = PARTS[ch];
      const flow = dark ? 0 : p.flow;
      // Items and switches bring their own middle, so only short ends of wire show beside them.
      const ends = across ? `M${x - 50} ${y}h14M${x + 50} ${y}h-14` : `M${x} ${y - 50}v14M${x} ${y + 50}v-14`;
      const shape = kind === 'wire' ? d : kind === 'gadget' ? (across ? `M${x - 50} ${y}h26M${x + 50} ${y}h-26` : `M${x} ${y - 50}v26M${x} ${y + 50}v-26`) : ends;
      wires.push(`<path d="${shape}" class="wire${mine ? ' mine' : ''}"/>`);
      if (Math.abs(flow) > 0.005 && kind === 'wire') wires.push(`<path d="${d}" class="flow${flow < 0 ? ' back' : ''}" style="animation-duration:${Math.min(2.5, Math.max(0.12, 0.12 / Math.abs(flow))).toFixed(2)}s"/>`);
      if (kind !== 'wire') {
        const turn = (across ? 0 : -90) + (ch === 'b' ? 180 : 0);
        const upright = across || kind === 'gadget' || kind === 'battery';
        const picked = guess.has(ch) ? `<circle cx="${x}" cy="${y}" r="50" class="picked"/>` : '';
        const drawn = partArt(ch, { power: dark ? 0 : p.power, on: p.g > 0, used: used.has(ch), turn });
        things.push(`${picked}<g transform="translate(${x} ${y})${upright ? '' : ' rotate(90)'}">${drawn}</g>${kind === 'gadget' && p.power === 3 && !dark ? `<text x="${x}" y="${y - 40}" class="pop">POP!</text>` : ''}${kind === 'battery' && short && !dark ? `<g class="smoke" transform="translate(${x} ${y - 20})">${oval(-8, 0, 12, 10, '#5a6870') + oval(8, -14, 14, 11, '#7b8a92') + oval(-4, -28, 11, 9, '#a5b2b8')}</g>` : ''}`);
      }
    } else if (!room.guess) {
      for (const [a, b] of across ? [[r, c - 1], [r, c + 1]] : [[r - 1, c], [r + 1, c]]) live.add(`${a},${b}`);
      wires.push(`<path d="${across ? `M${x - 32} ${y}h64` : `M${x} ${y - 32}v64`}" class="gap"/>`);
    }
    const useful = room.guess ? PARTS[ch]?.kind === 'gadget' : ch === ' ' || mine || PARTS[ch]?.kind === 'switch';
    if (useful) hits.push(`<rect x="${x - 34}" y="${y - 34}" width="68" height="68" rx="14" class="hit" data-r="${r}" data-c="${c}" tabindex="0" role="button" aria-label="${ch === ' ' ? `Gap, row ${r + 1}, place ${c + 1}` : PARTS[ch].name}"${guess.has(ch) ? ' aria-pressed="true"' : ''}/>`);
  }
  const nails = [];
  for (let r = 0; r < board.high; r += 2) for (let c = 0; c < board.wide; c += 2) if (live.has(`${r},${c}`)) nails.push(`<circle cx="${(c / 2) * S}" cy="${(r / 2) * S}" r="8" class="nail"/>`);
  const focus = document.activeElement?.closest?.('.hit')?.dataset;
  const bottom = room === BENCH || room.guess ? 0 : FLOOR;
  $('board').setAttribute('viewBox', `-62 -62 ${w + 124} ${h + 124 + bottom}`);
  $('board').innerHTML = `${wires.join('')}${nails.join('')}${things.join('')}${bottom ? `<g>${line(`M-400 ${h + FLOOR + 40}H${w + 400}`, INK, 6)}</g><g id="walker" transform="translate(-200 ${h + FLOOR + 36})"></g>` : ''}${hits.join('')}`;
  if (focus) $('board').querySelector(`[data-r="${focus.r}"][data-c="${focus.c}"]`)?.focus();
  const on = dark ? '' : parts.filter(p => p.power).map(p => p.ch).join('');
  if (!busy && on.length > wasOn.length) sound.play('on');
  if (short && !dark && wasOn !== 'short') sound.play('zap');
  if (!busy && !dark && short) tell('Smoke! That is a short circuit. There is a way round with nothing in it.', 'no');
  wasOn = short ? 'short' : on;
  showSide();
}
function showSide() {
  const tests = room.tests ?? [];
  $('goals').hidden = !tests.length;
  $('goals').replaceChildren(...tests.map((t, i) => {
    const r = results[i];
    return element('li', { className: r === undefined ? '' : r ? 'ok' : 'bad' }, `${r === undefined ? '○' : r ? '✓' : '✗'} ${testText(t, [...board.gadgets(), ...Object.keys(room.stock)].filter(ch => PARTS[ch].kind === 'gadget'))}`);
  }));
  const kinds = Object.keys(room.stock ?? {});
  $('stock').hidden = !kinds.length;
  $('stock').replaceChildren(...kinds.map(ch => {
    const n = board.left(ch);
    const b = element('button', { className: 'part' });
    b.innerHTML = `${partIcon(ch)}<span>${PARTS[ch].name}</span>${n === Infinity ? '' : `<b>${n}</b>`}`;
    b.ariaPressed = held === ch;
    b.ariaLabel = `${PARTS[ch].name}${n === Infinity ? '' : `, ${n} left`}`;
    b.classList.toggle('none', n < 1);
    b.onclick = () => {
      held = ch;
      sound.play('click');
      showSide();
      [...$('stock').children][kinds.indexOf(ch)].focus();
    };
    return b;
  }));
  const tries = board.switches().length ? ' Press a switch to try it. A third press takes your own switch off.' : '';
  write('how', room.guess ? 'Press the gadgets that will work.' : held === '*' ? `Draw wire from nail to nail, or press a gap. Press your own wire to take it off.${tries}` : `Press a gap to put the ${low(held)} there. Press it again to take it off.${held === 'B' ? ' A first press turns a battery round.' : ''}${tries}`);
  for (const id of ['help', 'clear', 'go']) $(id).disabled = busy;
}

// ---------------------------------------------------------------- building

let flipped = '';
function press(r, c) {
  if (busy || !board.isSpot(r, c)) return;
  const ch = board.at(r, c);
  const kind = PARTS[ch]?.kind;
  if (room.guess) {
    if (kind !== 'gadget' || results.length) return;
    if (!guess.delete(ch)) guess.add(ch);
    sound.play('click');
    return draw();
  }
  if (ch === ' ') return void put(r, c);
  if (kind === 'switch' && !(board.isMine(r, c) && flipped === `${r},${c}` && !used.has(ch))) {
    // First it opens and closes. A third press takes it off.
    if (!used.delete(ch)) used.add(ch);
    flipped = `${r},${c}`;
    sound.play('click');
  } else if (kind === 'battery' && board.isMine(r, c) && flipped !== `${r},${c}`) {
    board.flip(r, c);
    flipped = `${r},${c}`;
    sound.play('click');
  } else if (board.remove(r, c)) {
    flipped = '';
    used.delete(ch);
    sound.play('remove');
  } else return;
  changed();
}
function put(r, c) {
  if (board.left(held) < 1) {
    const other = Object.keys(room.stock).find(ch => board.left(ch) > 0);
    tell(other ? `No ${low(held)} left. Choose something else from below.` : 'You have used everything. Press a part on the wall to take it off.');
    sound.play('remove');
    return false;
  }
  if (!board.place(r, c, held)) return false;
  flipped = '';
  sound.play('place');
  changed();
  return true;
}
function changed() {
  results = [];
  if ($('talk').className) tell(room.say);
  if (room === BENCH) save.bench = board.rows();
  draw();
}

// A press on a part or gap, or a line drawn from nail to nail.
const drag = { on: false, nail: null, moved: false, at: null };
function toBoard(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('board').getScreenCTM().inverse());
  return [p.x / S, p.y / S];
}
const nearNail = ([x, y], reach) => {
  const [c, r] = [Math.round(x), Math.round(y)];
  return Math.hypot(x - c, y - r) < reach && r >= 0 && c >= 0 && r * 2 < board.high && c * 2 < board.wide ? [r * 2, c * 2] : null;
};
$('board').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const at = toBoard(e);
  Object.assign(drag, { on: true, moved: false, at, id: e.pointerId, nail: held === '*' && !room.guess ? nearNail(at, 0.5) : null });
  $('board').setPointerCapture(e.pointerId);
});
$('board').addEventListener('pointermove', e => {
  if (!drag.on || busy || e.pointerId !== drag.id) return;
  const at = toBoard(e);
  if (Math.hypot(at[0] - drag.at[0], at[1] - drag.at[1]) > 0.3) drag.moved = true;
  if (!drag.nail || !drag.moved) return;
  const to = nearNail(at, 0.36);
  if (!to) return;
  const far = Math.abs(to[0] - drag.nail[0]) + Math.abs(to[1] - drag.nail[1]);
  if (far === 2) {
    const [r, c] = [(to[0] + drag.nail[0]) / 2, (to[1] + drag.nail[1]) / 2];
    if (board.at(r, c) === ' ') put(r, c);
  }
  if (far) drag.nail = to;
});
$('board').addEventListener('pointerup', e => {
  if (!drag.on) return;
  drag.on = false;
  if (drag.moved) return;
  // The nearest place between two nails.
  const [x, y] = toBoard(e);
  const [r, c, d] = board.spots.map(([a, b]) => [a, b, Math.hypot(x - b / 2, y - a / 2)]).sort((a, b) => a[2] - b[2])[0];
  if (d < 0.42) press(r, c);
});
$('board').addEventListener('pointercancel', () => { drag.on = false; });
$('board').addEventListener('keydown', e => {
  const { r, c } = e.target.dataset;
  if (r === undefined || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  if (!e.repeat) press(+r, +c);
});

$('clear').onclick = () => {
  board = new Board(room);
  used.clear();
  sound.play('remove');
  tell(room.say);
  changed();
};
$('help').onclick = () => {
  if (hints++ === 0) {
    write('help', room.guess ? 'Help me' : 'Show me');
    return tell(room.hint, 'hint');
  }
  if (room.guess) return tell(room.hint, 'hint');
  shown = true;
  results = [];
  // One step nearer to the answer: first take off what is wrong, then add what is missing.
  const differs = ([r, c]) => board.at(r, c) !== room.answer[r][c];
  const wrong = board.spots.find(s => board.isMine(...s) && differs(s));
  const next = wrong ?? board.spots.find(differs);
  if (!next) return tell('That is it. Now let them in!', 'hint');
  if (wrong) board.remove(...next);
  else board.place(...next, room.answer[next[0]][next[1]]);
  sound.play('place');
  draw();
  tell(wrong ? 'That one was not right there, so I took it off.' : `Look, one goes here: ${low(room.answer[next[0]][next[1]])}. Can you see why?`, 'hint');
};

// ---------------------------------------------------------------- the show

$('go').onclick = async () => {
  if (busy) return;
  const mine = ++visit;
  busy = true;
  results = [];
  if (room.guess) {
    if (!guess.size) {
      busy = false;
      return tell('Press at least one gadget first. Which ones will work?', 'hint');
    }
    results = [true];
    draw();
    await wait(1100);
    if (mine !== visit) return;
    const on = works(room);
    const wrong = [...guess].find(ch => !on.includes(ch)) ?? on.find(ch => !guess.has(ch));
    if (!wrong) return finish();
    misses++;
    sound.play('no');
    tell(on.includes(wrong) ? `Look, the ${low(wrong)} works too. Trace its ring. Then try again.` : `The ${low(wrong)} did not work. Trace its ring: what stops the electricity? Then try again.`, 'no');
    await wait(2600);
    if (mine !== visit) return;
    busy = false;
    results = [];
    guess.clear();
    return draw();
  }
  const n = ROOMS.indexOf(room);
  const w = ((board.wide - 1) / 2) * S;
  const y = ((board.high - 1) / 2) * S + FLOOR + 36;
  const stop = [w * 0.15, w * 0.4, w * 0.6, w * 0.8, w];
  let x = -200;
  const walk = async (to, scared = false) => {
    const from = x;
    x = to;
    $('walker').innerHTML = visitor(n, scared);
    $('walker').classList.toggle('walking', !scared);
    const start = performance.now();
    const time = scared ? 700 : 550;
    for (let t = 0; t < 1 && mine === visit; ) {
      await new Promise(requestAnimationFrame);
      t = Math.min(1, (performance.now() - start) / time);
      $('walker').setAttribute('transform', `translate(${from + (to - from) * t} ${y - Math.abs(Math.sin(t * Math.PI * 3)) * (scared ? 40 : 7)})`);
    }
    $('walker').classList.remove('walking');
  };
  for (const [i, t] of room.tests.entries()) {
    used = new Set();
    draw();
    await walk(stop[i]);
    if (mine !== visit) return;
    used = new Set(t.press ?? []);
    sound.play('step');
    const { ok, why } = board.try(t);
    results[i] = ok;
    draw();
    $('walker').innerHTML = visitor(n);
    $('walker').setAttribute('transform', `translate(${x} ${y})`);
    tell(testText(t, board.gadgets()) + (ok ? '. Yes!' : '?'), ok ? 'yes' : 'no');
    await wait(ok ? 850 : 1200);
    if (mine !== visit) return;
    if (!ok) {
      misses++;
      busy = false;
      sound.play('no');
      showSide();
      return tell(why, 'no');
    }
    sound.play('ok');
  }
  sound.play('scream');
  tell('AAAAAAH!', 'yes');
  await walk(-260, true);
  if (mine === visit) finish();
};
function finish() {
  busy = false;
  const n = starsFor(misses, shown);
  const i = ROOMS.indexOf(room);
  save.stars[room.id] = Math.max(save.stars[room.id] ?? 0, n);
  store();
  if (room.guess) sound.play('scream');
  const next = ROOMS.find((r, j) => j > i && !save.stars[r.id]) ?? ROOMS.find(r => !save.stars[r.id]);
  $('doneArt').innerHTML = `<svg viewBox="-70 -128 140 136" aria-hidden="true">${visitor(i, true)}</svg>`;
  write('doneTitle', `“${room.quote}”`);
  $('stars').textContent = starText(n);
  $('stars').ariaLabel = plural(n, 'star');
  write('learnText', room.learn);
  write('next', next ? 'Next room' : 'The house is haunted!');
  $('next').onclick = () => {
    $('done').close();
    if (next) enter(next);
    else showHome();
  };
  showSide();
  $('done').showModal();
  $('next').focus();
}
$('toHouse').onclick = () => { $('done').close(); showHome(); };
$('done').addEventListener('cancel', () => showHome());

// ---------------------------------------------------------------- the rest

$('back').onclick = showHome;
$('toBench').onclick = () => enter(BENCH);
$('toBook').onclick = () => {
  const met = ROOMS.map((r, i) => [r, i]).filter(([r]) => save.stars[r.id]);
  $('quotes').replaceChildren(...(met.length ? met.map(([r, i]) => {
    const li = element('li');
    li.innerHTML = `<svg viewBox="-40 -126 80 130" aria-hidden="true">${visitor(i, true)}</svg>`;
    li.append(element('div', {}, element('b', {}, `“${r.quote}”`), element('span', {}, r.learn)));
    return li;
  }) : [element('li', {}, 'Nobody has been scared yet.')]));
  $('book').showModal();
};
$('reset').onclick = () => $('sure').showModal();
$('yes').onclick = () => {
  save = loadSave({ sound: save.sound });
  slot.write(save); // Not store(), which would bring the old stars back.
  $('sure').close();
  showHome();
};
document.querySelectorAll('dialog .close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('.soundButton').forEach(b => {
  b.onclick = () => {
    save.sound = !save.sound;
    sound.setOn(save.sound);
    showSound();
    store();
  };
});
window.addEventListener('pagehide', () => {
  if (room === BENCH) save.bench = board.rows();
  store();
});

let last = 1;
try { last = Number(localStorage.getItem(PLAYER)); } catch { /* blocked */ }
choosePlayer([1, 2, 3].includes(last) ? last : 1);

// ---- controller ----
usePad({ x: ['#go', 'Let them in'], y: ['#help', 'Help'], b: null, start: null });
