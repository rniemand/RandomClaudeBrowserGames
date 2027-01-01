// Checks the words, the rules, the pages and saves. Usage: node games/marginalia/tools/balance.mjs
import { check, loadRules, median, same, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../words.js', '../pages.js', '../sim.js');
const { THINGS, CHANGES, PLAIN, DEEDS, PAGES, KIND_NAMES, SEL_NAMES, ROOM, Page, put, settle, writeWord, fromText, bookPage, dailyPage, makePage, canSpell, wordsIn, isMet, allMet, solve, goalText, describe, loadSave, dice } = rules;

// One page without end or of a day: playable, as long as it says, and the same every time.
function tryPage(page, name) {
  check(!settle(page.start.map(t => ({ ...t }))).length, `${name}: things happen before the first word`);
  check(page.way.every(w => canSpell(page.tray, w)), `${name}: its letters do not spell ${page.way}`);
  const game = new Page(page);
  check(!game.done, `${name}: done before it starts`);
  page.way.forEach((w, i) => {
    check(game.hint() === w, `${name}: the hint is not ${w}`);
    check(!game.write(w).no, `${name}: ${w} cannot be written`);
    check(game.done === (i === page.way.length - 1), `${name}: done after ${i + 1} words of ${page.way}`);
  });
  for (const g of page.goals) check(!/undefined|null/.test(goalText(g)), `${name}: ${goalText(g)}`);
  check(new Page(page, game.words).done, `${name}: a saved game is not done`);
}
// Anybody who writes at random must always get a margin that settles.
function scribble(seed, count) {
  const chance = dice(seed), all = [...Object.keys(THINGS), ...Object.keys(CHANGES)];
  let longest = 0;
  for (let n = 0; n < count; n++) {
    let things = [];
    for (let i = 0; i < 14; i++) {
      const result = writeWord(things, chance.pick(all));
      if (result.no) continue;
      things = result.things;
      longest = Math.max(longest, result.told.length);
      check(!settle(things.slice()).length, `Not settled: ${things.map(t => t.word)}`);
      check(things.every(t => THINGS[t.word]), 'An unknown thing');
      for (const e of result.told) check(e.after.length <= ROOM + 7, 'The margin overflows');
    }
  }
  return longest;
}

const work = ({ kind, from, to }) => {
  const times = [], words = [];
  if (kind === 'scribble') return { longest: scribble(from, to - from) };
  for (let n = from; n < to; n++) {
    const day = new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
    const began = performance.now();
    const page = kind === 'day' ? dailyPage(day) : bookPage(PAGES.length + n);
    times.push(performance.now() - began);
    tryPage(page, kind === 'day' ? day : page.title);
    words.push(wordsIn(page.tray).length);
  }
  return { times, words };
};

if (worker) worker(work);
else {
  for (const [w, t] of Object.entries(THINGS)) {
    check(/^[A-Z]{2,12}$/.test(w), `A bad word: ${w}`);
    for (const x of [t.to, t.gives].filter(Boolean)) check(THINGS[x], `${w} leads to ${x}, which is nothing`);
    check(!t.living || t.size > 0, `${w} has no size`);
    for (const x of t.diet) check(SEL_NAMES[x] || THINGS[x], `${w} eats ${x}, which is nothing`);
    check(!/undefined/.test(describe(w)), `${w}: ${describe(w)}`);
  }
  for (const d of DEEDS) {
    for (const x of [...d.who, ...d.whom]) check(THINGS[x] || SEL_NAMES[x], `A deed of ${x}, which is nothing`);
    for (const x of [...d.who, ...d.whom]) check(Object.keys(THINGS).some(w => w === x || THINGS[w].kinds.includes(x)), `Nobody is ${x}`);
    check(['gone', 'grown', 'awake', 'asleep'].includes(d.result) || THINGS[d.result], `A deed makes ${d.result}`);
  }

  const after = (start, ...words) => { const g = new Page({ start: fromText(start), goals: [], tray: null }); for (const w of words) g.write(w); return g.things.map(t => t.word + (t.full ? '*' : '')).join(' '); };
  for (const [start, words, end] of [
    ['HEN', ['FOX'], 'FOX*'], ['FOX*', ['HEN'], 'FOX* HEN'], ['KNIGHT', ['DRAGON'], 'DRAGON*'], ['DRAGON', ['KNIGHT'], 'KNIGHT'], ['HEN', ['CORN'], 'HEN* EGG'],
    ['FOX', ['CAT', 'BIG'], 'CAT*'], ['WOLF* SHEEP', ['BELL'], 'WOLF*'], ['ICE', ['FIRE'], 'PUDDLE'], ['CHEST', ['THIEF', 'KEY'], 'THIEF* KEY'],
  ]) check(after(start, ...words) === end, `${start} and ${words} gives ${after(start, ...words)}, not ${end}`);

  PAGES.forEach((_, n) => {
    const page = bookPage(n);
    tryPage(page, page.title);
    check(solve(page.start, page.goals, page.tray, page.par, 1e6)?.length === page.par, `${page.title}: there is a shorter way: ${solve(page.start, page.goals, page.tray, page.par, 1e6)}`);
  });

  // Undo, and words that cannot be written.
  const g = new Page(bookPage(0));
  check(g.write('XYZZY').no === 'unknown' && g.write('THE').no === 'plain' && g.write('FIRE').no === 'there' && g.write('constructor').no === 'unknown', 'A word that should not be written is');
  g.write('RAIN');
  check(g.undo() && !g.done && !g.undo(), 'Taking back a word goes wrong');

  for (const bad of [null, 7, 'x', [], { page: -1 }, { page: 'x' }, { seals: [3] }, { seals: { 0: 9, x: 1, 7: 2 }, page: 3 }, { found: { constructor: 1, FOX: 1 } }, { plain: ['THE', 'THE', 4] }, { words: [1, null, 'fox', 'FOX'] }, { day: { date: 'x' } }, { day: { date: '2027-01-01', words: 4, seal: 8 } }, { days: 2, goldDays: 5 }]) {
    const save = loadSave(bad);
    check(same(loadSave(JSON.parse(JSON.stringify(save))), save), `A save changes when it is read: ${JSON.stringify(bad)}`);
    new Page(bookPage(save.page), save.words);
  }
  check(same(Object.keys(loadSave({ found: { constructor: 1, FOX: 1 } }).found), ['FOX']), 'An unknown word is in the word book');
  // Pages must never change for those who are in the middle of one.
  check(same(makePage(1, 3), makePage(1, 3)), 'The same seed gives two pages');

  const jobs = [];
  for (let i = 0; i < 400; i += 40) jobs.push({ kind: 'day', from: i, to: i + 40 }, { kind: 'book', from: i, to: i + 40 });
  for (let i = 0; i < 6; i++) jobs.push({ kind: 'scribble', from: i * 1e6, to: i * 1e6 + 3000 });
  const results = await spread(import.meta.url, jobs);
  const times = results.flatMap(r => r.times ?? []), words = results.flatMap(r => r.words ?? []);
  console.log(`${Object.keys(THINGS).length} things, ${Object.keys(CHANGES).length} words that change them, ${PLAIN.size} plain words, ${DEEDS.length} deeds.`);
  console.log(`${PAGES.length} written pages, 400 days and 400 pages of the endless book can all be done in as many words as they say, and not in fewer.`);
  console.log(`Making a page: ${median(times).toFixed(0)} ms, at most ${Math.max(...times).toFixed(0)}. Words that do something in its letters: ${Math.min(...words)} to ${Math.max(...words)}, usually ${median(words)}.`);
  console.log(`18000 margins at random settle, the longest in ${Math.max(...results.map(r => r.longest ?? 0))} steps.`);
}
