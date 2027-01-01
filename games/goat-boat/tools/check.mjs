// Checks the words, jobs and saves of Goat Boat. Usage: node games/goat-boat/tools/check.mjs
import { check, loadRules } from '../../../shared/tools/rules.mjs';

const { WORDS, JOBS, CHAPTERS, PICTURES, cast, spells, accepts, way, canOf, parOf, starsFor, answerTo, loadSave, takeSave, isOpen } = loadRules(import.meta.url, '../../../shared/basics.js', '../words.js', '../sim.js', '../art.js');
const all = CHAPTERS.at(-1).can;
const words = Object.keys(WORDS);

for (const w of words) {
  check(/^[A-Z]{3,6}$/.test(w), `${w}: odd letters`);
  check(typeof PICTURES[w] === 'string' && !/undefined|NaN/.test(PICTURES[w]), `${w}: no drawing`);
  check(WORDS[w].clue && !new RegExp(`\\b${w}S?\\b`, 'i').test(WORDS[w].clue), `${w}: the clue gives it away`);
  check(spells(w, all).length, `${w}: no other word is one spell away`);
  for (const s of spells(w, all)) {
    check(cast(w, s) === s.word && WORDS[s.word], `${w}: a spell went wrong`);
    check(spells(s.word, all).some(b => b.word === w), `${w} to ${s.word} has no way back`);
  }
}
check(Object.keys(PICTURES).every(w => WORDS[w]), 'A drawing without a word');

check(JOBS.length === CHAPTERS.length * 6 && new Set(JOBS.map(j => j.id)).size === JOBS.length, 'Wrong number of jobs');
const reached = new Set();
JOBS.forEach((job, i) => {
  const { id, who, from, ok, yes } = job;
  check(WORDS[who] && WORDS[from], `${id}: unknown word`);
  check(ok.every(o => (o[0] === '#' ? words.some(w => WORDS[w].tags.includes(o.slice(1))) : WORDS[o])), `${id}: wants something unknown`);
  check(!accepts(job, from), `${id}: solved from the start`);
  const steps = way(from, canOf(i), w => accepts(job, w));
  check(steps?.length, `${id}: cannot be solved`);
  // A new kind of spell must be needed at once.
  if (i === 12) check(steps.some(s => s.kind === 'add'), `${id}: does not need adding`);
  if (i === 18) check(steps.some(s => s.kind === 'cut'), `${id}: does not need taking away`);
  check(starsFor(steps.length, parOf(i), false) === 3 && starsFor(99, 1, true) === 1, `${id}: wrong stars`);
  check(!answerTo(job, steps.at(-1).word).includes('{'), `${id}: a gap in the answer`);
  console.log(`${String(i + 1).padStart(2)} ${id.padEnd(9)} ${[from, ...steps.map(s => s.word)].join(' > ')}`);
  way(from, all, w => { reached.add(w); return false; });
});
check(words.every(w => reached.has(w)), `Never to be found: ${words.filter(w => !reached.has(w))}`);

const s = loadSave({ stars: { river: 9, dark: 1, no: 3, bald: 'x' }, found: ['GOAT', 'GOAT', 'ZZZ', 5, '__proto__', null] });
check(JSON.stringify([s.stars, s.found]) === '[{"river":3,"dark":1},["GOAT"]]', 'A damaged save was not repaired');
takeSave(s, { stars: { dark: 3 }, found: ['BOAT'] });
check(s.stars.dark === 3 && s.found.join() === 'GOAT,BOAT', 'Another tab lost something');
for (const bad of [null, 1, 'x', [], { stars: null, found: {} }, { stars: [1], found: 'GOAT' }]) check(isOpen(loadSave(bad), 1) && !isOpen(loadSave(bad), 2) && !loadSave(bad).found.length, 'A damaged save opened too much');
console.log(`${words.length} words and ${JOBS.length} jobs are sound.`);
