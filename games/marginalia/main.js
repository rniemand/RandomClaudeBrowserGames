// The page of Marginalia: letters, the margin, dialogs and saving.

const slot = new SaveSlot('marginalia');
const sound = new Sound();
const FREE_FROM = 10; // The loose scrap opens after this many leaves.
let save = loadSave(slot.read());
let mode = 'book', leaf = save.page; // 'book', 'day' or 'free', and the number of the leaf that is open.
let game = null;
let letters = []; // The tray: { c, used }. Without a tray, all 26.
let word = []; // Places in `letters`, in the order of the word.
let helped = false, clue = 0;
let things = []; // The elements in the margin, in the order of game.things.
let run = 0; // Goes up when what is playing out in the margin is overtaken.
let drawnTo = null; // The things as the margin shows them now.

sound.on = save.sound;
sound.listen();

// ---------------------------------------------------------------- saving

// Another tab may have got further. What was found or sealed there stays.
function takeResults(data) {
  const other = loadSave(data);
  if (other.page > save.page) { save.page = other.page; save.words = other.words; save.helped = other.helped; }
  for (const [n, s] of Object.entries(other.seals)) save.seals[n] = Math.max(s, save.seals[n] ?? 0);
  Object.assign(save.found, other.found);
  save.plain = [...new Set([...save.plain, ...other.plain])];
  save.days = Math.max(save.days, other.days);
  save.goldDays = Math.max(save.goldDays, other.goldDays);
}
function store() {
  if (mode === 'book' && leaf === save.page) Object.assign(save, { words: game.words, helped });
  if (mode === 'day') Object.assign(save.day, { words: game.words, helped });
  slot.write(save, takeResults);
}

// ---------------------------------------------------------------- opening a page

function open(what, n = save.page) {
  mode = what;
  leaf = n;
  helped = false;
  if (mode === 'free') game = new Page({ title: 'A loose scrap', text: 'No page asks for anything here. Write what you like and see what becomes of it.', start: [], goals: [], way: [], tray: null, par: 0 });
  else if (mode === 'day') {
    const date = dayText(new Date());
    if (save.day?.date !== date) save.day = { date, words: [], helped: false, seal: 0 };
    helped = save.day.helped;
    game = new Page(dailyPage(date), save.day.words);
  } else {
    const newest = leaf === save.page;
    helped = newest && save.helped;
    game = new Page(bookPage(leaf), newest ? save.words : []);
  }
  closeAll();
  letters = [...(game.tray ?? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')].map(c => ({ c }));
  word = [];
  clue = 0;
  write('say', game.tray === null ? 'All letters are yours, as often as you like.' : mode === 'book' && leaf === 0 ? 'Press letters to spell a word, then write it.' : '');
  showPage();
  redraw();
}
// Starts the same page again.
function again() {
  game = new Page({ ...game, past: undefined, things: undefined });
  helped = false;
  clue = 0;
  word = [];
  write('say', '');
  store();
  redraw();
}
function showPage() {
  write('initial', game.title.replace(/^(The|A|An) /, '')[0].toUpperCase());
  write('title', game.title);
  write('text', game.text);
  $('toDay').hidden = mode === 'day';
  for (const [id, is] of [['toBook', 'book'], ['toDay', 'day']]) $(id).classList.toggle('on', mode === is);
}

// ---------------------------------------------------------------- the margin

const isThief = t => THINGS[t.word].kinds.includes('rogue') || t.word === 'MAGPIE' || t.word === 'WITCH';
function thingElement(t) {
  const el = element('div', { className: 'thing' });
  dress(el, t);
  return el;
}
function dress(el, t) {
  const living = THINGS[t.word].living;
  el.style.setProperty('--size', (living ? 0.6 + Math.min(8, THINGS[t.word].size) * 0.05 : 0.78) * (t.grow > 0 ? 1.3 : t.grow < 0 ? 0.6 : 1));
  const look = `${t.word} ${t.tint}`;
  if (el.dataset.look !== look) {
    el.dataset.look = look;
    el.innerHTML = `<div class="art">${picture(t.word, t.tint)}</div><i></i><b></b>`;
  }
  el.querySelector('b').textContent = t.word.toLowerCase();
  const mark = el.querySelector('i');
  mark.textContent = !t.full ? '' : living && !isThief(t) ? 'z z z' : '✓';
  el.classList.toggle('asleep', t.full && living && !isThief(t));
}
function place(list) {
  const box = $('things'), wide = box.clientWidth, n = list.length, cell = Math.min(box.clientHeight * 1.02, wide / Math.max(n, 3));
  const left = (wide - cell * n) / 2;
  list.forEach((el, i) => {
    el.style.width = `${cell}px`;
    el.style.setProperty('--cell', `${cell}px`);
    el.style.transform = `translateX(${left + cell * i}px)`;
    el.classList.toggle('last', i === n - 1);
  });
}
// Draws the margin as it is, without anything happening.
function redraw() {
  run++;
  drawnTo = game.things;
  things = game.things.map(thingElement);
  $('things').replaceChildren(...things);
  place(things);
  tell();
  showDesk();
}
// The goals and what a listener hears of the margin, as far as it has been played out.
function tell() {
  const now = drawnTo;
  $('things').setAttribute('aria-label', now.length ? `In the margin: ${now.map(t => [t.grow > 0 && 'big', t.grow < 0 && 'small', t.tint?.toLowerCase(), t.word.toLowerCase(), t.full && '(full)'].filter(Boolean).join(' ')).join(', ')}` : 'The margin is empty');
  $('empty').hidden = now.length > 0;
  $('goals').replaceChildren(...game.goals.map(g => element('li', { className: isMet(g, now) ? 'met' : '' }, element('span', { className: 'tick', ariaLabel: isMet(g, now) ? 'Done:' : 'To do:', role: 'img' }), goalText(g))));
  const done = game.done && now === game.things, seal = mode === 'book' ? (save.seals[leaf] ?? 0) : mode === 'day' ? save.day.seal : 0;
  $('seal').hidden = !done;
  $('seal').className = seal === 2 ? 'gold' : '';
}
const wait = ms => new Promise(done => setTimeout(done, calm.matches ? ms / 2 : ms));
const sentence = e => `The ${e.by.toLowerCase()} ${e.verb} the ${e.whom.toLowerCase()}${e.becomes ? `: ${some(e.becomes)}` : ''}.${e.adds ? ` It leaves ${some(e.adds)}.` : ''}`;

async function playOut({ first, told, changed }, from) {
  const mine = ++run;
  if (drawnTo !== from) { // The last word was still playing out.
    things = from.map(thingElement);
    $('things').replaceChildren(...things);
  }
  drawnTo = first;
  if (changed) dress(things.at(-1), first.at(-1));
  else {
    const el = thingElement(first.at(-1));
    things.push(el);
    $('things').append(el);
  }
  place(things);
  replay(things.at(-1), 'arrive');
  tell();
  const said = [];
  if (told.length) write('say', '');
  else write('say', changed ? `The ${first.at(-1).word.toLowerCase()} changes.` : `${capital(some(first.at(-1).word))}. Nothing more happens.`);
  for (const e of told) {
    await wait(said.length ? 620 : 520);
    if (mine !== run) return;
    const actor = things[e.from], target = things[e.to];
    actor.style.setProperty('--dir', Math.sign(e.to - e.from));
    replay(actor, 'act');
    sound.deed(e.verb);
    said.push(sentence(e));
    write('say', said.slice(-3).join(' '));
    await wait(260);
    if (mine !== run) return;
    const leaving = [e.gone && target, e.spent && actor].filter(Boolean);
    for (const el of leaving) {
      el.classList.add('leave');
      setTimeout(() => el.remove(), 450);
    }
    things = things.filter(el => !leaving.includes(el));
    while (things.length < e.after.length) {
      const el = thingElement(e.after[things.length]);
      things.push(el);
      $('things').append(el);
      replay(el, 'arrive');
    }
    things.forEach((el, i) => dress(el, e.after[i]));
    if (e.becomes) replay(target, 'turn');
    place(things);
    drawnTo = e.after;
    tell();
  }
  await wait(told.length ? 350 : 100);
  if (mine !== run) return;
  drawnTo = game.things;
  tell();
  if (game.done) finish();
}

// ---------------------------------------------------------------- finishing a page

function finish() {
  const seal = !helped && game.words.length <= game.par ? 2 : 1;
  if (mode === 'book') {
    save.seals[leaf] = Math.max(seal, save.seals[leaf] ?? 0);
    if (leaf === save.page) {
      save.page++;
      save.words = [];
      save.helped = false;
    }
  } else if (mode === 'day') {
    if (!save.day.seal) save.days++;
    if (seal === 2 && save.day.seal !== 2) save.goldDays++;
    save.day.seal = Math.max(seal, save.day.seal);
  }
  store();
  sound.play('seal');
  tell();
  showDesk();
  replay($('seal'), 'stamp');
  $('next').focus({ preventScroll: true });
}
function next() {
  if (mode === 'book') open('book', leaf + 1);
  else open('book');
}

// ---------------------------------------------------------------- the desk

function showDesk() {
  const over = game.done && drawnTo === game.things, free = mode === 'free';
  for (const id of ['tray', 'word', 'acts']) $(id).hidden = over;
  $('end').hidden = !over;
  if (over) {
    const n = game.words.length;
    write('endText', helped ? 'Done, with some help: a red seal.' : n <= game.par ? `Done in ${plural(n, 'word')}, and it cannot be done in fewer: a gold seal.` : `Done in ${plural(n, 'word')}: a red seal. It can be done in ${game.par}.`);
    write('next', mode === 'book' ? 'Next leaf' : 'To the book');
    write('count', mode === 'day' ? `${plural(save.days, 'daily page')} done, ${save.goldDays.toLocaleString()} in gold. A new one comes tomorrow.` : '');
    return;
  }
  const open = word.map((at, i) => {
    const el = element('button', { className: 'tile', textContent: letters[at].c, ariaLabel: `Take out ${letters[at].c}` });
    el.onclick = e => { word.splice(i, 1); sound.play('back'); showDesk(); if (!e.detail) $('word').querySelector('button')?.focus(); };
    return el;
  });
  $('word').replaceChildren(...(open.length ? open : [element('span', {}, 'Your word')]));
  $('tray').classList.toggle('all', free);
  // The buttons stay the same ones, so that the keyboard and the controller do not lose their place.
  const tray = $('tray');
  if (tray.children.length !== letters.length) tray.replaceChildren(...letters.map((_, i) => element('button', { className: 'tile', onclick: () => add(i) })));
  letters.forEach((l, i) => {
    setText(tray.children[i], l.c);
    tray.children[i].disabled = !free && word.includes(i);
  });
  $('write').disabled = word.length < 2;
  $('undo').disabled = !game.past.length;
  $('hint').hidden = free;
  $('mix').hidden = free;
  write('count', free ? '' : game.words.length ? `Written: ${game.words.join(', ').toLowerCase()}` : `It can be done in ${plural(game.par, 'word')}.`);
}
function add(i) {
  if (word.length >= 12 || (mode !== 'free' && word.includes(i))) return;
  word.push(i);
  sound.play('letter');
  showDesk();
}
const NO = {
  plain: w => `“${capital(w)}” is a good word, but nobody can draw it. It goes into the word book.`,
  unknown: w => `Nobody here knows how to draw “${w}”. It costs nothing.`,
  there: w => `There is ${some(w.toUpperCase())} already.`,
  room: () => 'The margin is full. Take a word back, or find somebody hungry.',
  nobody: () => 'That word changes the last thing in the margin, and there is nothing yet.',
  lifeless: () => `That word is for the living, and the last thing is ${some(game.things.at(-1).word)}.`,
  same: () => `The ${game.things.at(-1).word.toLowerCase()} is like that already.`,
};
function writeIt() {
  if (word.length < 2 || (game.done && mode !== 'free')) return;
  const text = word.map(i => letters[i].c).join(''), before = game.things;
  word = [];
  const result = game.write(text);
  if (result.no) {
    sound.play('no');
    write('say', NO[result.no](text.toLowerCase()));
    if (result.no === 'plain' && !save.plain.includes(text)) { save.plain.push(text); store(); }
    showDesk();
    return;
  }
  clue = 0;
  for (const w of [text, ...result.told.flatMap(e => [e.becomes, e.adds])]) if (w) save.found[w] = 1;
  store();
  sound.play('write');
  showDesk();
  playOut(result, before);
}
function undo() {
  if (!game.undo()) return;
  clue = 0;
  sound.play('back');
  write('say', 'The last word is scraped off.');
  store();
  redraw();
}
const GROUP_NAMES = { beast: 'a beast', bird: 'a bird', fish: 'something from the water', bug: 'something that creeps or buzzes', person: 'somebody', monster: 'a monster', plant: 'something that grows', food: 'something to eat', thing: 'a thing' };
// First what sort of word it is, and when pressed again the word itself.
function hint() {
  const w = game.hint();
  if (!w) return write('say', 'This leaf has gone astray. Take back a word.');
  if (!clue++) return write('say', `Think of ${CHANGES[w] ? 'a word that changes the last thing in the margin' : GROUP_NAMES[THINGS[w].group]}, in ${w.length} letters. Press Help again to be told. The seal will be red then.`);
  helped = true;
  word = [];
  for (const c of w) word.push(letters.findIndex((l, i) => l.c === c && !word.includes(i)));
  write('say', `Write “${w.toLowerCase()}”.`);
  store();
  showDesk();
}
function mixUp() {
  const chosen = word.map(i => letters[i]);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  word = chosen.map(l => letters.indexOf(l));
  sound.play('letter');
  showDesk();
}

// ---------------------------------------------------------------- dialogs

function showBook() {
  const gold = Object.values(save.seals).filter(s => s === 2).length;
  write('bookText', `${plural(Math.min(save.page, PAGES.length), 'written leaf', 'written leaves')} of ${PAGES.length} done. After those the book goes on for ever. ${plural(gold, 'gold seal')}.`);
  const list = [];
  for (let n = Math.max(0, save.page - 199); n <= save.page; n++) {
    const s = save.seals[n], el = element('button', { className: `leaf ${s === 2 ? 'gold' : s ? 'red' : 'open'}`, textContent: n + 1, ariaLabel: `Leaf ${n + 1}${n < PAGES.length ? `, ${PAGES[n][0]}` : ''}: ${s === 2 ? 'gold seal' : s ? 'red seal' : 'not done'}` });
    el.onclick = () => open('book', n);
    if (n === save.page) el.dataset.first = '';
    list.push(el);
  }
  $('leaves').replaceChildren(...list);
  openDialog('book');
  $('leaves').scrollTop = $('leaves').scrollHeight;
}
const GROUP_HEADS = { beast: 'Beasts', bird: 'Birds', fish: 'Water creatures', bug: 'Creepy-crawlies', person: 'People', monster: 'Monsters and spirits', plant: 'Plants', food: 'Food', thing: 'Things' };
function showWords() {
  const all = Object.keys(THINGS), parts = [];
  for (const [group, head] of Object.entries(GROUP_HEADS)) {
    const list = all.filter(w => THINGS[w].group === group).sort(), have = list.filter(w => save.found[w]);
    parts.push(element('h3', {}, `${head} (${have.length} of ${list.length})`), element('div', { className: 'cards' }, ...list.map(w => {
      if (!save.found[w]) return element('span', { className: 'card', ariaLabel: 'Not found yet' }, '?');
      const el = element('button', { className: 'card', innerHTML: `${picture(w)}<b>${w.toLowerCase()}</b>` });
      el.onclick = () => about(w);
      return el;
    })));
  }
  const changes = Object.keys(CHANGES), got = changes.filter(w => save.found[w]);
  parts.push(element('h3', {}, `Words that change the last thing (${got.length} of ${changes.length})`), element('p', {}, got.join(', ').toLowerCase() || 'None yet.'));
  parts.push(element('h3', {}, `Good words that nobody can draw (${save.plain.length})`), element('p', {}, [...save.plain].sort().join(', ').toLowerCase() || 'None yet.'));
  $('cards').replaceChildren(...parts);
  $('about').textContent = `${plural(all.filter(w => save.found[w]).length, 'thing')} of ${all.length} drawn. Press one to read about it.`;
  openDialog('wordbook');
}
function about(w) {
  $('about').innerHTML = `${picture(w)}<p><b>${capital(w.toLowerCase())}</b> ${describe(w)}</p>`;
}
function showMenu() {
  write('sound', save.sound ? 'Sound: on' : 'Sound: off');
  $('toFree').disabled = save.page < FREE_FROM;
  write('toFree', save.page < FREE_FROM ? `A loose scrap (after leaf ${FREE_FROM})` : 'A loose scrap');
  openDialog('menu');
}

// ---------------------------------------------------------------- input

const ACTS = { write: writeIt, undo, mix: mixUp, hint, next, again, menuButton: showMenu, toBook: () => (mode === 'book' ? showBook() : open('book')), toDay: () => open('day'), toWords: showWords, toFree: () => open('free'), reset: () => swapDialog('menu', 'sure') };
for (const [id, act] of Object.entries(ACTS)) $(id).addEventListener('click', act);
$('sound').onclick = () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  showMenu();
  write('sound', save.sound ? 'Sound: on' : 'Sound: off');
};
$('yes').onclick = () => {
  save = loadSave({ sound: save.sound });
  slot.write(save);
  open('book', 0);
};
for (const el of document.querySelectorAll('.close')) el.addEventListener('click', () => el.closest('dialog').close());

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const over = game.done && mode !== 'free';
  if (/^[a-z]$/i.test(e.key) && !over) {
    const i = letters.findIndex((l, n) => l.c === e.key.toUpperCase() && (mode === 'free' || !word.includes(n)));
    if (i >= 0) add(i);
  } else if (e.key === 'Backspace' && word.length) {
    e.preventDefault();
    word.pop();
    sound.play('back');
    showDesk();
  } else if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('button, a') && !over) writeIt();
});
// A tile that was pressed with a finger or the mouse must not take the next Enter.
document.addEventListener('click', e => { if (e.detail && e.target.closest('#desk')) document.activeElement?.blur(); });
new ResizeObserver(() => place(things)).observe($('things'));
addEventListener('pagehide', store);
// Another tab saved.
addEventListener('storage', e => { if (e.key === slot.key && e.newValue) takeResults(slot.read()); });

open('book');

// ---- controller ----
usePad({
  play: () => !dialogOpen(),
  left: ['cursor', 'Move the cursor'],
  dpad: ['hop', 'Next button'],
  a: ['press', 'Press what is under it'],
  b: ['Backspace', 'Take out a letter'],
  x: ['#write', 'Write the word'],
  y: ['#undo', 'Take a word back'],
  lb: ['#hint', 'Help'],
  rb: ['#mix', 'Mix the letters'],
  start: ['#menuButton', 'Menu'],
});
