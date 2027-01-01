// Hearsay: the page, input, lessons, the casebook and saving.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'hearsay-save';
const FREE_HINTS = 2;   // hints cost nothing in the first cases
const UNDERLINED = 8;   // words that cannot fit are underlined up to this case
const write = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
const capital = text => text[0].toUpperCase() + text.slice(1);
const numbers = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const howMany = ([least, most]) => (least !== most ? `${numbers[least]} to ${numbers[most]} liars` : most === 1 ? 'one liar' : `${numbers[most]} liars`);
const namesIn = set => listOf(members(set).map(i => nameAt(game.c, i)));

// What each new kind of statement or detail means, shown the first time a case has it.
const LESSONS = {
  lies: 'When one villager says another is lying, exactly one of the two is a liar.',
  true: 'When one villager vouches for another, they are both honest or both lying.',
  or: '“The liar is Agnes or Bartle” may be a lie. Then it is neither of them.',
  nor: '“Both honest” is false if even one of the two is lying.',
  differ: '“Exactly one of them is lying” is false if both are lying, and also if neither is.',
  same: '“Both honest or both lying” is false if one of them is honest and the other is not.',
  all: '“Every liar” is false if even one liar does not match.',
  count: '“Exactly one” is false if there are two, and also if there are none.',
  if: '“If Agnes is lying, so is Bartle” is false only when Agnes is lying and Bartle is honest.',
  pair: '“Two liars live next door to each other” only needs one such pair, whatever any other liars do.',
  more: 'Some villagers now compare the two sides of the stream. If both sides have as many liars, neither has more.',
  total: 'The number of liars is no longer certain, and villagers may talk about it.',
  hat: 'Look at what people wear. If someone in a hat says “the liar wears a hat”, they cannot be lying, or it would be true.',
  specs: 'Some villagers wear spectacles. It is written beside their names.',
  scarf: 'Some villagers wear a scarf. It is written beside their names.',
  side: 'The stream divides the village into the Chapel side and the Mill side.',
  near: 'Next door means just above or just below, on the same side of the stream.',
};
const STANDINGS = [[0, 'Stranger'], [3, 'Lodger'], [8, 'Neighbour'], [16, 'Good neighbour'], [24, 'Trusted ear'], [32, 'Keeper of the peace'], [60, 'Conscience of the parish']];

// ---------------------------------------------------------------- saving

// `book` has the best result for each case solved, `goes` how many fresh starts each has had, `open` games under way.
const save = { version: 1, sound: true, met: [], book: {}, goes: {}, open: {} };
const isCase = k => /^[1-9]\d{0,4}$/.test(k);
const isWhole = n => Number.isInteger(n) && n >= 0;
const isResult = r => !!r && isWhole(r.wrong) && isWhole(r.hints);
const isClean = r => !!r && r.wrong + r.hints === 0;
const entries = (o, ok) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k, v]) => isCase(k) && ok(v)) : []);
const better = (a, b) => (!a || (b && b.wrong + b.hints < a.wrong + a.hints) ? b : a);
function readSave() {
  let text = null;
  try {
    text = localStorage.getItem(SAVE_KEY);
    if (!text) return null;
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Not a save');
    return data;
  } catch {
    // Blocked storage leaves no text. Anything else is damaged, so a copy is kept.
    if (text) try { localStorage.setItem(`${SAVE_KEY}-damaged`, text); } catch { /* Nothing more to try. */ }
    return null;
  }
}
// Takes in progress from storage, which another tab may have added to. The case on this page is left alone.
function merge(data, mine) {
  if (!data) return;
  for (const [n, r] of entries(data.book, isResult)) save.book[n] = better(save.book[n], { wrong: r.wrong, hints: r.hints });
  for (const [n, go] of entries(data.goes, isWhole)) save.goes[n] = Math.max(save.goes[n] ?? 0, go);
  if (Array.isArray(data.met)) save.met = [...new Set([...save.met, ...data.met.filter(k => Object.hasOwn(LESSONS, k))])];
  const kept = save.open[mine];
  save.open = Object.fromEntries(entries(data.open, v => v && typeof v === 'object').filter(([n]) => n !== String(mine)));
  if (kept) save.open[mine] = kept;
}
function store() {
  if (game) {
    if (game.s.done) delete save.open[game.c.id]; else save.open[game.c.id] = { go: game.c.go, ...game.s };
  }
  merge(readSave(), game?.c.id);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Storage is blocked or full. Play goes on. */ }
}
// The first case not yet solved.
function nextCase() { let n = 1; while (save.book[n]) n++; return Math.min(n, MAX_CASE); }

// ---------------------------------------------------------------- state

const sound = new Sound();
let game = null;
let chosen = -1;
let year = 1;
let opening = 0; // counts openings, so that a slow one can be dropped
const cards = () => [...$('cards').querySelectorAll('.card')];

// ---------------------------------------------------------------- dialogs

function show(id) { const box = $(id); if (!box.open) box.showModal(); box.scrollTop = 0; }
// The shared dialog. `body` is a list of paragraphs or elements, `buttons` of [label, action, main?].
function ask(title, body, buttons) {
  if ($('box').open) $('box').close();
  write('boxTitle', title);
  $('boxBody').replaceChildren(...body.filter(Boolean).map(b => (typeof b === 'string' ? make('p', b) : b)));
  $('boxButtons').replaceChildren(...buttons.map(([label, act, main]) => {
    const b = make('button', label);
    if (main) b.className = 'go';
    b.onclick = () => { $('box').close(); act?.(); };
    return b;
  }));
  show('box');
}
function make(tag, text = '', cls = '') {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

// ---------------------------------------------------------------- opening a case

async function openCase(n) {
  const mine = ++opening;
  if (game) store();
  const held = save.open[n];
  const go = held && isWhole(held.go) ? held.go : save.goes[n] ?? 0;
  write('play', 'Listening at doors…');
  // Making a case is quick, but a slow phone should still be able to draw.
  const work = makingCase(n, go);
  let step = work.next();
  for (let until = performance.now() + 12; !step.done; step = work.next()) if (performance.now() > until) {
    await new Promise(then => setTimeout(then));
    if (mine !== opening) return;
    until = performance.now() + 12;
  }
  const c = step.value;
  const loaded = held && Game.load(c, held);
  game = loaded || new Game(c);
  chosen = -1;
  document.body.dataset.screen = 'play';
  document.body.dataset.season = seasonOf(n);
  $('title').hidden = true;
  $('game').hidden = false;
  for (const id of ['bookBox', 'menuBox', 'helpBox', 'box']) if ($(id).open) $(id).close();
  build();
  store();
  sound.play('page');
  // Leaving before the introduction was read should not lose its lessons.
  const fresh = newsIn(c);
  if (!loaded || (fresh.length && !game.s.marks.some(Boolean))) introduce(fresh);
}
function newsIn(c) {
  const seen = c.says.flatMap(s => [s.kind === 'apart' ? 'pair' : s.kind, s.group?.by]);
  return Object.keys(LESSONS).filter(k => seen.includes(k) && !save.met.includes(k)).slice(0, 3);
}
function introduce(fresh) {
  const { c } = game;
  const story = storyOf(c.id);
  const news = make('div', '', 'news');
  if (fresh.length) news.append(make('h3', c.id === 1 ? 'Good to know' : 'New this time'), ...fresh.map(k => make('p', LESSONS[k])));
  ask(story.title, [
    make('p', `${SEASONS[seasonOf(c.id)]}, case ${c.id} · ${c.word}`, 'small'),
    story.crime,
    make('p', `There ${c.liars[1] === 1 ? 'is' : 'are'} ${howMany(c.liars)} among the ${numbers[c.people]}. Liars always lie, and everybody else always tells the truth.`, 'strong'),
    fresh.length ? news : null,
  ], [['Hear them out', () => $('cards').querySelector('.card')?.focus(), true]]);
  $('box').addEventListener('close', () => { save.met.push(...fresh.filter(k => !save.met.includes(k))); store(); }, { once: true });
}
function build() {
  const { c } = game;
  const story = storyOf(c.id);
  write('name', story.title);
  write('count', `Case ${c.id} · ${capital(howMany(c.liars))} among ${numbers[c.people]}`);
  write('crime', story.crime);
  const list = c.who.map((w, i) => {
    const card = make('button', '', 'card');
    card.dataset.i = i;
    const pic = make('span', '', 'face');
    pic.innerHTML = face(w, c.traits[i]);
    const head = make('span', '', 'head');
    head.append(make('b', CAST[w].name), make('small', c.traits[i].map(t => TRAITS[t].label).join(', ')));
    card.append(pic, head, make('span', `“${words(c, i)}”`, 'says'), make('span', '', 'badge'));
    return card;
  });
  if (c.people % 2) list.push(make('span', 'Nobody lives here', 'plot'));
  $('cards').replaceChildren(...list);
  $('cards').style.setProperty('--rows', Math.ceil(c.people / 2));
  $('board').scrollTop = 0;
  draw();
}

// ---------------------------------------------------------------- drawing

function describe(i) {
  const { c } = game;
  const wears = c.traits[i].map(t => TRAITS[t].label);
  return `${nameAt(c, i)}, ${CAST[c.who[i]].trade}. ${wears.length ? `Wears ${listOf(wears.map(w => (w.endsWith('s') ? w : `a ${w}`)))}.` : ''} Next door to ${namesIn(nextDoor(c.people, i))}.`.replace(/ {2,}/g, ' ');
}
function draw(message) {
  if (!game) return;
  const { c, s } = game;
  const clashes = c.id <= UNDERLINED && !s.done ? game.clashes() : [];
  const talk = chosen >= 0 ? about(c, chosen) : 0;
  document.body.classList.toggle('supposing', game.supposing);
  for (const card of cards()) {
    const i = Number(card.dataset.i);
    const mark = game.markOf(i), pencil = game.isPencil(i);
    card.classList.toggle('chosen', i === chosen);
    card.classList.toggle('about', i !== chosen && (talk >> i & 1) === 1);
    card.classList.toggle('honest', mark === HONEST);
    card.classList.toggle('liar', mark === LIAR);
    card.classList.toggle('pencil', pencil);
    card.classList.toggle('clash', clashes.includes(i));
    card.querySelector('.badge').textContent = mark === HONEST ? '✓' : mark === LIAR ? '✗' : '';
    card.tabIndex = i === Math.max(chosen, 0) ? 0 : -1;
    const marked = mark ? ` Marked ${mark === HONEST ? 'honest' : 'liar'}${pencil ? ' in pencil' : ''}.` : '';
    card.setAttribute('aria-label', `${describe(i)} ${SIDES[sideOf(i)]}. Says: ${words(c, i)}${marked}${clashes.includes(i) ? ' These words cannot fit your marks.' : ''}`);
  }
  const on = chosen >= 0 ? game.markOf(chosen) : 0;
  $('honest').setAttribute('aria-pressed', on === HONEST);
  $('liar').setAttribute('aria-pressed', on === LIAR);
  $('undo').disabled = !game.past.length;
  $('accuse').classList.toggle('ready', game.canAccuse());
  $('tools').hidden = s.done;
  $('after').hidden = !s.done;
  write('note', message ?? standing(clashes));
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = sound.on ? 'Sound: on' : 'Sound: off';
}
// What the note says when nothing has just happened.
function standing(clashes) {
  const { c, s } = game;
  if (s.done) return `Case closed. ${namesIn(c.answer)} lied.`;
  if (clashes.length && !clashes.includes(chosen)) return `${owner(nameAt(c, clashes[0]))} words cannot fit your marks. Something there is wrong.`;
  if (chosen >= 0) return describe(chosen);
  if (game.canAccuse() && s.marks.every(Boolean)) return 'Everybody is marked. Accuse when you are sure.';
  if (c.id === 1) return 'Tap a villager to pick them out, then tap again to mark them. Hints are free here.';
  return 'Tap a villager to pick them out.';
}

// ---------------------------------------------------------------- playing

// Picks somebody out. `bring` scrolls to them, which a tap must not do: a quick second tap would land on someone else.
function choose(i, bring, focus) {
  chosen = i;
  draw();
  if (bring) cards()[i]?.scrollIntoView({ block: 'nearest' });
  if (focus) cards()[i]?.focus({ preventScroll: true });
}
const did = value => sound.play(value === HONEST ? 'honest' : value === LIAR ? 'liar' : 'clear');
function afterMark(ok) {
  if (!ok) { if (game.supposing && game.s.marks[chosen]) draw('That one is already in ink. Rub out the pencil marks first to change it.'); return; }
  did(game.markOf(chosen));
  draw();
  store();
}
function tapCard(i) {
  if (chosen !== i || game.s.done) { sound.play('pick'); choose(i); return; }
  afterMark(game.cycle(i));
}
function setMark(value) {
  if (game.s.done) return;
  if (chosen < 0) { draw('Tap a villager first.'); return; }
  afterMark(game.mark(chosen, game.markOf(chosen) === value ? 0 : value));
}
function startSupposing() {
  if (game.suppose()) { sound.play('pick'); draw('Pencil marks now. Suppose something about one villager and follow it round.'); store(); }
}
function endSupposing(ink) {
  if (!game.settle(ink)) return;
  sound.play(ink ? 'honest' : 'clear');
  draw(ink ? 'Pencil marks gone over in ink.' : 'Pencil marks rubbed out. If they led to nonsense, the opposite is true.');
  store();
}
function undo() { if (game.undo()) { sound.play('clear'); draw(); store(); } }

function hint() {
  if (!game || game.s.done) return;
  const { c, s } = game;
  const free = c.id <= FREE_HINTS;
  const give = () => {
    const found = game.hint(free);
    if (!found) { draw('Everybody is marked, and the marks are right. Accuse the liars.'); return; }
    store();
    sound.play('hint');
    const { step, wrong } = found;
    if (step) choose(step.x ?? (step.i === RULE ? members(step.honest | step.liars)[0] : step.i), true);
    else choose(wrong, true);
    const lines = step ? explain(c, step) : [`You have marked ${nameAt(c, wrong)} as ${s.marks[wrong] === HONEST ? 'honest' : 'a liar'}. That cannot be right.`, 'Look again at what led you there.'];
    ask(step ? 'Think it through' : 'A wrong mark', lines, [
      [step ? 'Mark it for me' : 'Rub it out', () => { game.take(found); draw(); store(); }, true],
      ['I’ll do it', () => draw()],
    ]);
  };
  // Say what the first one costs before giving it.
  if (free || s.hints || s.wrong) give();
  else ask('Ask for a hint?', ['It will show the next step and the reason for it. This case will then be written up as solved with help, not as a clean verdict.'], [['Give me a hint', give, true], ['Not yet', null]]);
}
function accuse() {
  if (!game || game.s.done || game.supposing) return;
  const { c } = game;
  const named = game.named();
  if (!game.canAccuse()) {
    const n = size(named);
    draw(`Mark ${howMany(c.liars)} in ink first. You have marked ${n === 0 ? 'none' : numbers[n]}.`);
    return;
  }
  ask(`Accuse ${namesIn(named)}?`, [c.liars[0] !== c.liars[1] ? 'That must be every liar in the village.' : '', 'A wrong accusation costs you the clean verdict.'], [
    ['Accuse', () => {
      const shows = game.accuse();
      if (!game.s.done) {
        sound.play('wrong');
        choose(shows, true);
        store();
        ask('That does not hold up', [
          `If ${namesIn(named)} had lied and everybody else had told the truth, ${owner(nameAt(c, shows))} words would not fit:`,
          make('blockquote', `“${words(c, shows)}”`),
          'The case is still open.',
        ], [['Think again', null, true]]);
        return;
      }
      save.book[c.id] = better(save.book[c.id], { wrong: game.s.wrong, hints: game.s.hints });
      save.goes[c.id] = c.go + 1;
      sound.play('right');
      chosen = -1;
      draw();
      store();
      verdict();
    }, true],
    ['Not yet', null],
  ]);
}
function verdict() {
  const { c, s } = game;
  const faces = make('div', '', 'faces');
  for (const i of members(c.answer)) { const f = make('span', '', 'face'); f.innerHTML = face(c.who[i], c.traits[i]); faces.append(f); }
  const clean = isClean(s);
  const seal = make('p', '', `result ${clean ? 'clean' : ''}`);
  seal.append(make('i', clean ? '★' : '✓'), make('span', clean ? 'A clean verdict' : s.hints ? 'Solved, with help' : 'Solved, after a wrong accusation'));
  const run = streak();
  const last = c.id % YEAR.length === 0 ? 'The year is over, and the parish book is full. The village will be no better behaved next year.'
    : c.id % 8 === 0 ? `${SEASONS[seasonOf(c.id)]} is over. ${SEASONS[seasonOf(c.id + 1)]} brings harder cases.` : '';
  ask('Case closed', [faces, storyOf(c.id).truth.replace('{who}', namesIn(c.answer)), seal, clean && run > 1 ? `That is ${run} clean verdicts in a row.` : '', last],
    [[`Next: case ${nextCase()}`, () => openCase(nextCase()), true], ['Look round the village', () => $('next').focus()]]);
}
// Clean verdicts in a row, back from the latest case solved.
function streak() {
  let n = nextCase() - 1, run = 0;
  while (n > 0 && isClean(save.book[n])) { run++; n--; }
  return run;
}

// ---------------------------------------------------------------- title and casebook

function showTitle() {
  opening++;
  if (game) store();
  game = null;
  for (const box of document.querySelectorAll('dialog[open]')) box.close();
  document.body.dataset.screen = 'title';
  document.body.classList.remove('supposing');
  const n = nextCase();
  document.body.dataset.season = seasonOf(n);
  $('title').hidden = false;
  $('game').hidden = true;
  write('play', save.open[n] ? `Go on with case ${n}` : n === 1 ? 'Open the first case' : `Open case ${n}`);
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = sound.on ? 'Sound: on' : 'Sound: off';
}
function showBook() {
  year = yearOf(game?.c.id ?? nextCase());
  drawBook();
  show('bookBox');
}
function drawBook() {
  const next = nextCase();
  const results = Object.values(save.book);
  const clean = results.filter(isClean).length;
  const rank = STANDINGS.findLastIndex(([need]) => clean >= need);
  const more = STANDINGS[rank + 1];
  const rows = [['You are', STANDINGS[rank][1]], ['Cases closed', results.length], ['Clean verdicts', clean], ['Clean in a row', streak()]];
  $('totals').replaceChildren(...rows.map(([k, v]) => { const d = make('div'); d.append(make('dt', k), make('dd', String(v))); return d; }));
  if (more) $('totals').append(make('p', `${more[0] - clean} more clean ${more[0] - clean === 1 ? 'verdict' : 'verdicts'} to become “${more[1]}”.`));
  write('yearName', `Year ${year}`);
  $('yearBack').disabled = year <= 1;
  $('yearOn').disabled = year >= yearOf(next);
  $('pages').replaceChildren(...SEASONS.map((season, k) => {
    const part = make('section');
    const row = make('div', '', 'seals');
    for (let j = 1; j <= 8; j++) {
      const n = (year - 1) * YEAR.length + k * 8 + j;
      const r = save.book[n];
      const b = make('button', isClean(r) ? '★' : String(n), isClean(r) ? 'clean' : r ? 'solved' : n === next ? 'next' : '');
      b.disabled = !r && n !== next;
      b.setAttribute('aria-label', `Case ${n}, ${storyOf(n).title}: ${isClean(r) ? 'clean verdict' : r ? 'solved' : n === next ? 'next' : 'not reached'}`);
      b.title = n <= next ? `${n}. ${storyOf(n).title}` : `Case ${n}`;
      b.onclick = () => {
        if (game?.c.id === n && !game.s.done) { $('bookBox').close(); return; }
        if (!r || save.open[n]) { openCase(n); return; }
        ask(storyOf(n).title, [`You closed case ${n}${isClean(r) ? ' with a clean verdict' : ''}. Try it again with new people and new words, just as hard? Your best result is kept.`], [['Try it again', () => openCase(n), true], ['Leave it', null]]);
      };
      row.append(b);
    }
    part.append(make('h4', season), row);
    return part;
  }));
}

// ---------------------------------------------------------------- input

$('cards').onclick = e => { const card = e.target.closest('.card'); if (card) tapCard(Number(card.dataset.i)); };
$('honest').onclick = () => setMark(HONEST);
$('liar').onclick = () => setMark(LIAR);
$('suppose').onclick = () => (game.supposing ? endSupposing(false) : startSupposing());
$('rub').onclick = () => endSupposing(false);
$('keep').onclick = () => endSupposing(true);
$('undo').onclick = undo;
$('hint').onclick = hint;
$('accuse').onclick = accuse;
$('next').onclick = () => openCase(nextCase());
$('again').onclick = verdict;
$('play').onclick = () => openCase(nextCase());
$('menu').onclick = () => { write('menuStory', game.s.done ? 'This case is closed.' : `${storyOf(game.c.id).crime} Your marks are saved.`); $('wipe').disabled = game.s.done; show('menuBox'); };
$('resume').onclick = () => $('menuBox').close();
$('menuHelp').onclick = $('titleHelp').onclick = () => { if ($('menuBox').open) $('menuBox').close(); show('helpBox'); };
$('menuBook').onclick = $('titleBook').onclick = () => { if ($('menuBox').open) $('menuBox').close(); showBook(); };
$('wipe').onclick = () => {
  $('menuBox').close();
  if (game.s.marks.some(Boolean) || game.supposing) { game.keep(); game.s.marks = game.s.marks.map(() => 0); game.s.pencil = null; sound.play('clear'); }
  draw('Marks cleared. Undo brings them back.');
  store();
};
$('toTitle').onclick = showTitle;
$('yearBack').onclick = () => { year--; drawBook(); };
$('yearOn').onclick = () => { year++; drawBook(); };
function toggleSound() { sound.on = save.sound = !sound.on; sound.play('pick'); if (game) draw(); else showTitle(); store(); }
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = toggleSound;

addEventListener('pointerdown', () => sound.wake(), { capture: true });
addEventListener('keydown', e => {
  sound.wake();
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm' && !e.repeat) { toggleSound(); return; }
  if (!game) return;
  const step = { arrowup: -2, arrowdown: 2, arrowleft: -1, arrowright: 1 }[key];
  if (step) {
    e.preventDefault();
    if (chosen < 0) { choose(0, true, true); return; }
    const to = chosen + step;
    // Left and right only cross the stream.
    if (to >= 0 && to < game.c.people && (Math.abs(step) === 2 || sideOf(chosen) === (step > 0 ? 0 : 1))) choose(to, true, true);
    return;
  }
  if (e.repeat) return;
  ({ y: () => setMark(HONEST), n: () => setMark(LIAR), z: undo, h: hint, a: accuse, s: () => (game.supposing ? endSupposing(false) : startSupposing()), k: () => endSupposing(true) })[key]?.();
});
addEventListener('pagehide', () => { if (game) store(); });

const found = readSave();
merge(found);
if (found) { sound.on = save.sound = found.sound !== false; }
$('line').innerHTML = [[1, ['hat']], [0, []], [6, ['scarf']], [11, ['specs']], [4, ['hat', 'scarf']]].map(([who, traits]) => `<span class="face">${face(who, traits)}</span>`).join('');
showTitle();

// ---- controller ----
usePad({
  play: () => !!game && !document.querySelector('dialog[open]'),
  x: ['KeyS', 'Suppose'],
  y: ['KeyH', 'Hint'],
  b: ['KeyZ', 'Undo'],
  start: ['#menu', 'Menu'],
});
