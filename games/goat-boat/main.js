// The page: the jobs, casting spells, the wordbook, input and saving.

const sound = new Sounds();
sound.listen();
const PLAYER = 'goat-boat-player';
const TOTAL = Object.keys(WORDS).length;
const ALL = CHAPTERS.at(-1).can;
const TOOLS = { swap: 'Swap a letter', add: 'Add a letter', cut: 'Take one away' };
let player = 1;
let slot;
let save;
let job = null; // The job on the screen. Null while playing freely.
let trail = []; // The words so far. The last one is on the table.
let tool = 'swap';
let at = -1; // The chosen letter, or the gap before it.
let hints = 0;
let shown = false;
let refusals = 0;

const store = () => slot.write(save, other => takeSave(save, other));
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const now = () => trail.at(-1);
const can = () => (job ? canOf(JOBS.indexOf(job)) : ALL);
const low = word => word.toLowerCase();

function choosePlayer(n) {
  player = n;
  slot = new SaveSlot(`goat-boat-${n}`);
  const data = slot.read();
  if (data && data.version !== 1) slot.keepDamaged(data);
  save = loadSave(data);
  sound.setOn(save.sound);
  try { localStorage.setItem(PLAYER, n); } catch { /* blocked: ask again next time */ }
  showHome();
}

// ---------------------------------------------------------------- the jobs

function showHome() {
  if (canSpeak) speechSynthesis.cancel();
  store();
  $('home').hidden = false;
  $('work').hidden = true;
  $('players').replaceChildren(...[1, 2, 3].map(n => {
    const b = element('button', {}, `Player ${n}`);
    b.ariaPressed = n === player;
    b.onclick = () => choosePlayer(n);
    return b;
  }));
  $('chapters').replaceChildren(...CHAPTERS.map((chapter, c) => {
    const row = element('div', { className: 'jobs' });
    JOBS.slice(c * 6, c * 6 + 6).forEach((j, k) => {
      const i = c * 6 + k;
      const n = save.stars[j.id] ?? 0;
      const open = isOpen(save, i);
      const b = element('button', { className: n ? 'done' : open ? 'open' : '' });
      b.innerHTML = `${picture(j.who)}<span>${n ? starText(n) : open ? 'Help!' : 'Later'}</span>`;
      b.ariaLabel = `Job ${i + 1}, ${low(j.who)}, ${n ? plural(n, 'star') : open ? 'open' : 'locked'}`;
      b.disabled = !open;
      b.onclick = () => startJob(j);
      row.append(b);
    });
    return element('section', {}, element('h2', {}, chapter.name, element('small', {}, ` ${chapter.about}`)), row);
  }));
  const done = Object.keys(save.stars).length;
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  write('intro', done === JOBS.length ? `Every job is done, with ${total} of ${JOBS.length * 3} stars! ${save.found.length < TOTAL ? 'Are there words left for your book?' : 'And you made every word there is. You are a real wizard.'}`
    : done ? `${done} of ${JOBS.length} jobs done, ${plural(total, 'star')}. Who needs you next?`
      : 'Change one letter, and a GOAT is a BOAT. The wizard is on holiday, you have the wand, and there is a queue at the door.');
  write('toBook', `Wordbook ${save.found.length} / ${TOTAL}`);
  showButtons();
}
function showButtons() {
  document.querySelectorAll('.soundButton').forEach(b => { b.textContent = save.sound ? 'Sound on' : 'Sound off'; });
  document.querySelectorAll('.voiceButton').forEach(b => {
    b.textContent = save.voice ? 'Voice on' : 'Voice off';
    b.hidden = !canSpeak;
  });
}

function startJob(next) {
  job = next;
  begin(job.from);
  const i = JOBS.indexOf(job);
  write('title', `Job ${i + 1}`);
  $('who').innerHTML = picture(job.who);
  // In a new chapter the new spell lies ready.
  if (i === 12 || i === 18) tool = can().at(-1);
  tell(job.ask);
  draw();
}
function startFree(word) {
  job = null;
  begin(word);
  write('title', 'Free play');
  $('who').innerHTML = picture('OWL');
  tell(quest());
  draw();
}
function begin(word) {
  trail = [word];
  tool = 'swap';
  at = -1;
  hints = refusals = 0;
  shown = false;
  collect(word);
  $('home').hidden = true;
  $('work').hidden = false;
  $('work').scrollTop = 0;
}
const missing = word => !save.found.includes(word);
// For free play: the nearest word that is not in the book yet.
function quest() {
  const steps = way(now(), ALL, missing);
  return steps ? `Make a word that is not in your book. ${steps.length > 1 ? `One is ${steps.length} spells away` : 'One is very near'}: ${WORDS[steps.at(-1).word].clue}` 
    : save.found.length < TOTAL ? 'You have every word that can be made from here. Take another word out of your book.' : 'Your book is full! Every word there is. Make what you like.';
}
function tell(text, mood = '') {
  write('say', text);
  $('talk').className = mood;
}
function collect(word) {
  if (!missing(word)) return false;
  save.found.push(word);
  store();
  return true;
}

// ---------------------------------------------------------------- the table

function draw() {
  const word = now();
  const kinds = can();
  $('art').innerHTML = picture(word, job?.id === 'king' && word === 'PIG' ? PIG_CROWN : '');
  write('clue', WORDS[word].clue);
  $('thing').ariaLabel = `${word}. ${WORDS[word].clue}`;
  $('trail').replaceChildren(...trail.slice(0, -1).map((w, i) => {
    const b = element('button', {}, w);
    b.ariaLabel = `Back to ${w}`;
    b.onclick = () => goBack(i);
    return element('li', {}, b);
  }), element('li', { className: 'here' }, word));
  $('trail').scrollLeft = 1e5;
  $('tools').hidden = kinds.length < 2;
  $('tools').replaceChildren(...kinds.map(kind => {
    const b = element('button', {}, TOOLS[kind]);
    b.ariaPressed = kind === tool;
    b.onclick = () => {
      tool = kind;
      at = -1;
      sound.play('pick');
      draw();
      $('tools').children[kinds.indexOf(kind)].focus();
    };
    return b;
  }));
  drawWord();
  $('give').hidden = !job;
  write('give', `Give ${word}!`);
}
function drawWord() {
  const focused = document.activeElement?.dataset?.at;
  const parts = [];
  [...now()].forEach((letter, i) => {
    if (tool === 'add') parts.push(gap(i), element('span', { className: 'letter still' }, letter));
    else parts.push(choice(i, element('button', { className: 'letter' }, letter), `${letter}, letter ${i + 1}`));
  });
  if (tool === 'add') parts.push(gap(now().length));
  $('word').className = tool;
  $('word').replaceChildren(...parts);
  if (focused !== undefined) $('word').querySelector(`[data-at="${focused}"]`)?.focus();
  write('how', tool === 'cut' ? 'Press the letter to take away.' : at >= 0 ? 'Now press a new letter below.' : tool === 'add' ? 'Press a gap, then a letter.' : 'Press a letter of the word, then a new letter.');
  $('keys').classList.toggle('ready', at >= 0);
  $('keys').hidden = false;
  document.querySelectorAll('#keys button').forEach(b => { b.disabled = tool === 'cut'; });
}
const gap = i => choice(i, element('button', { className: 'gap' }, '+'), i === now().length ? `Gap after ${now()[i - 1]}` : `Gap before ${now()[i]}`);
function choice(i, b, label) {
  b.dataset.at = i;
  b.ariaLabel = label;
  b.ariaPressed = at === i;
  b.onclick = () => (tool === 'cut' ? spell({ kind: 'cut', at: i }) : choose(at === i ? -1 : i));
  return b;
}
function choose(i) {
  at = i;
  sound.play('pick');
  drawWord();
}
function pressLetter(letter) {
  if (at < 0) {
    tell(tool === 'add' ? 'First press the gap where the letter goes.' : 'First press the letter that you want to change.', 'hint');
    return wobble();
  }
  spell({ kind: tool, at, letter });
}
function wobble() {
  $('word').classList.remove('wobble');
  void $('word').offsetWidth;
  $('word').classList.add('wobble');
}
function spell(s) {
  const next = cast(now(), s);
  if (next === now()) return wobble();
  if (!known(next)) {
    // Shows what it would have been, for a child to read and laugh at.
    tell(`${next ? `“${next}”? ` : ''}${FIZZ[Math.floor(Math.random() * FIZZ.length)]}`, 'no');
    sound.play('fizz');
    return wobble();
  }
  const earlier = trail.indexOf(next);
  if (earlier >= 0) return goBack(earlier);
  trail.push(next);
  become();
  if (collect(next)) {
    sound.play('new');
    tell(`${next} is new in your book! ${job ? job.ask : quest()}`, 'yes');
  } else tell(job ? job.ask : quest());
}
function goBack(i) {
  trail.length = i + 1;
  become();
  tell(job ? job.ask : quest());
  sound.play('back');
}
// The thing on the table turns into another one.
function become() {
  at = -1;
  hints = 0;
  write('help', 'Help me');
  sound.play('spell');
  draw();
  $('thing').classList.remove('poof');
  void $('thing').offsetWidth;
  $('thing').classList.add('poof');
  if (save.voice) sayAloud(low(now()));
}

$('help').onclick = () => {
  const steps = way(now(), can(), w => (job ? accepts(job, w) : missing(w)));
  if (!steps) return tell(job ? 'There is no way on from here. Press an earlier word to go back.' : quest(), 'hint');
  if (!steps.length) return tell('Look at what you have. It will do! Give it.', 'hint');
  const [s] = steps;
  if (hints++ === 0) {
    write('help', 'Show me');
    return tell(`${steps.length > 1 ? `It takes ${steps.length} spells. First make this` : 'One spell is enough. Make this'}: ${WORDS[s.word].clue}`, 'hint');
  }
  shown = true;
  tool = s.kind;
  at = s.kind === 'cut' ? -1 : s.at;
  draw();
  tell(s.kind === 'cut' ? `Take the ${now()[s.at]} away, and read what is left.` : s.kind === 'add' ? `I chose the gap for you. Put a ${s.letter} in it.` : `Change the ${now()[s.at]} into a ${s.letter}.`, 'hint');
};
$('give').onclick = () => {
  const word = now();
  if (!accepts(job, word)) {
    const text = trail.length === 1 ? `But that is what I have already! ${job.ask}` : capital(NOT_THAT[refusals++ % NOT_THAT.length].replace('{a}', withArticle(word)));
    sound.play('no');
    return tell(text, 'no');
  }
  const i = JOBS.indexOf(job);
  const n = starsFor(trail.length - 1, parOf(i), shown);
  save.stars[job.id] = Math.max(save.stars[job.id] ?? 0, n);
  store();
  sound.play('yes');
  const next = JOBS.find((j, k) => k > i && !save.stars[j.id]) ?? JOBS.find(j => !save.stars[j.id]);
  $('doneArt').innerHTML = picture(job.who) + picture(word);
  write('doneTitle', `“${answerTo(job, word)}”`);
  $('stars').textContent = starText(n);
  $('stars').ariaLabel = plural(n, 'star');
  write('doneText', `${trail.join(' → ')}${trail.length - 1 > parOf(i) ? `. It can be done in ${plural(parOf(i), 'spell')}.` : ''}`);
  $('again').hidden = n === 3;
  write('next', next ? 'Next job' : 'All done!');
  $('next').onclick = () => {
    $('done').close();
    if (next) startJob(next);
    else showHome();
  };
  $('done').showModal();
  $('next').focus();
  if (save.voice) sayAloud(answerTo(job, word));
};
$('again').onclick = () => { $('done').close(); startJob(job); };
$('toHome').onclick = () => { $('done').close(); showHome(); };
$('done').addEventListener('cancel', () => showHome());
$('thing').onclick = () => sayAloud(`${low(now())}. ${WORDS[now()].clue}`);
$('read').onclick = () => sayAloud($('say').textContent);
$('read').hidden = !canSpeak;

$('keys').replaceChildren(...[...LETTERS].map(letter => {
  const b = element('button', { className: 'AEIOU'.includes(letter) ? 'vowel' : '' }, letter);
  b.onclick = () => pressLetter(letter);
  return b;
}));
window.addEventListener('keydown', e => {
  if ($('work').hidden || dialogOpen() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const last = now().length - (tool === 'add' ? 0 : 1);
  if (/^[a-z]$/i.test(e.key)) {
    if (tool !== 'cut') pressLetter(e.key.toUpperCase());
  } else if (e.key === 'ArrowLeft') choose(at <= 0 ? last : at - 1);
  else if (e.key === 'ArrowRight') choose(at >= last ? 0 : at + 1);
  else if ((e.key === 'Backspace' || e.key === 'Delete') && at >= 0 && tool !== 'add' && can().includes('cut')) spell({ kind: 'cut', at });
  else return;
  e.preventDefault();
});

// ---------------------------------------------------------------- the rest

$('back').onclick = showHome;
$('toBook').onclick = () => {
  write('bookTitle', `Wordbook: ${save.found.length} of ${TOTAL}`);
  $('cards').replaceChildren(...Object.keys(WORDS).sort((a, b) => missing(a) - missing(b) || (a < b ? -1 : 1)).map(word => {
    if (missing(word)) return element('p', { className: 'missing' }, element('b', {}, '_ '.repeat(word.length).trim()), WORDS[word].clue);
    const b = element('button');
    b.innerHTML = `${picture(word)}<b>${word}</b>`;
    b.onclick = () => { $('book').close(); startFree(word); };
    return b;
  }));
  if (!save.found.length) $('cards').prepend(element('p', {}, 'Your book is still empty. Do a job first.'));
  $('book').showModal();
  $('cards').scrollTop = 0;
};
$('reset').onclick = () => $('sure').showModal();
$('yes').onclick = () => {
  save = loadSave({ sound: save.sound, voice: save.voice });
  slot.write(save); // Not store(), which would bring the old stars back.
  $('sure').close();
  showHome();
};
document.querySelectorAll('dialog .close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('.soundButton').forEach(b => {
  b.onclick = () => {
    save.sound = !save.sound;
    sound.setOn(save.sound);
    showButtons();
    store();
  };
});
document.querySelectorAll('.voiceButton').forEach(b => {
  b.onclick = () => {
    save.voice = !save.voice;
    if (canSpeak) speechSynthesis.cancel();
    showButtons();
    store();
  };
});

let last = 1;
try { last = Number(localStorage.getItem(PLAYER)); } catch { /* blocked */ }
choosePlayer([1, 2, 3].includes(last) ? last : 1);

// ---- controller ----
usePad({ x: ['#give', 'Hand it over'], y: ['#help', 'Help'], b: null, start: null });
