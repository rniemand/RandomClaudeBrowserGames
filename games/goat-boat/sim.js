// The rules: what one letter can do, the shortest way, stars and saves. No page or browser features.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const known = word => Object.hasOwn(WORDS, word);
// One spell. `at` is a letter, or for adding the place before that letter.
const cast = (word, { kind, at, letter = '' }) => word.slice(0, at) + letter + word.slice(at + (kind === 'add' ? 0 : 1));

// Every word one spell away, with the spell. All of them are in WORDS.
function spells(word, can) {
  const found = [];
  const add = spell => {
    const next = cast(word, spell);
    if (next !== word && known(next) && !found.some(f => f.word === next)) found.push({ ...spell, word: next });
  };
  for (const kind of can) {
    for (let at = 0; at < word.length + (kind === 'add' ? 1 : 0); at++) {
      if (kind === 'cut') add({ kind, at });
      else for (const letter of LETTERS) add({ kind, at, letter });
    }
  }
  return found;
}
const accepts = (job, word) => job.ok.some(o => (o[0] === '#' ? WORDS[word].tags.includes(o.slice(1)) : o === word));
// The spells of the shortest way to a word that will do. Null if there is none.
function way(from, can, done) {
  const seen = new Map([[from, null]]);
  const line = [from];
  for (const word of line) {
    if (done(word)) {
      const steps = [];
      for (let s = seen.get(word); s; s = seen.get(s.before)) steps.unshift(s);
      return steps;
    }
    for (const s of spells(word, can)) {
      if (seen.has(s.word)) continue;
      seen.set(s.word, { ...s, before: word });
      line.push(s.word);
    }
  }
  return null;
}
const canOf = i => CHAPTERS[Math.floor(i / 6)].can;
const parOf = i => way(JOBS[i].from, canOf(i), w => accepts(JOBS[i], w)).length;
// Three stars for the shortest way, two with a few steps more. Being shown a step costs one.
const starsFor = (moves, par, shown) => Math.max(1, (moves <= par ? 3 : moves <= par + 3 ? 2 : 1) - (shown ? 1 : 0));
const withArticle = word => ({ OWL: 'an owl', SUN: 'the sun', RAIN: 'the rain', FOG: 'the fog' })[word] ?? `a ${word.toLowerCase()}`;
const capital = text => text[0].toUpperCase() + text.slice(1);
const answerTo = (job, word) => {
  const text = job.yes.replace('{thing}', word.toLowerCase());
  // A line written for one word does not suit another.
  return job.yes.includes('{thing}') || word === job.ok[0] || job.ok[0][0] === '#' ? text : `${capital(withArticle(word))}! That will do very nicely.`;
};

const loadSave = data => {
  const d = data && typeof data === 'object' ? data : {};
  const stars = {};
  for (const { id } of JOBS) {
    const n = Object.hasOwn(Object(d.stars), id) ? d.stars[id] : 0;
    if (Number.isInteger(n) && n > 0) stars[id] = Math.min(3, n);
  }
  const found = [...new Set(Array.isArray(d.found) ? d.found : [])].filter(w => typeof w === 'string' && known(w));
  return { version: 1, stars, found, sound: d.sound !== false, voice: d.voice !== false };
};
const takeSave = (save, other) => {
  const { stars, found } = loadSave(other);
  for (const [id, n] of Object.entries(stars)) save.stars[id] = Math.max(save.stars[id] ?? 0, n);
  save.found = [...new Set([...save.found, ...found])];
};
// The first two unfinished jobs are open, so that nobody is stuck at one.
const isOpen = (save, i) => JOBS.slice(0, i).filter(j => !save.stars[j.id]).length < 2;
