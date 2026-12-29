// Makes many cases of each level, checks that each has one solution that can be reasoned out, and reports difficulty.
// Usage: node games/hearsay/tools/balance.mjs [cases per level]
// SHOW=1 also prints one case of each level with its reasoning.
// It fails if a case is unfair, the wording and the rules disagree, or a save does not load again.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { CAST, TRAITS, LEVELS, YEAR, HONEST, LIAR, Game, making, makeCase, open, reason, answersOf, words, explain, hash, dice, levelOf, firstsOf } = vm.runInThisContext(
  `(() => {${code}; return { CAST, TRAITS, LEVELS, YEAR, HONEST, LIAR, Game, making, makeCase, open, reason, answersOf, words, explain, hash, dice, levelOf, firstsOf }; })()`,
);
const check = (ok, what) => { if (!ok) throw new Error(what); };
const run = work => { for (;;) { const { value, done } = work.next(); if (done) return value; } };

// ---- An independent brute force. It shares nothing with the game: it reads the English sentence that the player reads,
// with the village as arrays, and tries every set of liars. So it also proves that the wording means what the rules say.
const COUNT = { one: 1, two: 2, three: 3, four: 4 };
function meaning(text, speaker, village) {
  const { names, wears, liarsAt } = village;
  const at = name => { const i = names.indexOf(name); check(i >= 0, `Who is ${name}? "${text}"`); return i; };
  const house = i => ({ side: i % 2 ? 'Mill side' : 'Chapel side', row: Math.floor(i / 2) });
  const neighbours = (i, j) => house(i).side === house(j).side && Math.abs(house(i).row - house(j).row) === 1;
  // "wears a hat", "does not live next door to me" and so on, as a test of one person.
  const group = words => {
    let m;
    if ((m = /^(?:wears?) (a |no )?(hat|spectacles|scarf)$/.exec(words))) return i => wears[i].includes(m[2]) === (m[1] !== 'no ');
    if ((m = /^(does not )?lives? on the (.+ side)$/.exec(words))) return i => (house(i).side === m[2]) === !m[1];
    if ((m = /^(does not )?lives? next door to (\w+)$/.exec(words))) { const to = m[2] === 'me' ? speaker : at(m[2]); return i => neighbours(i, to) === !m[1]; }
    throw new Error(`Cannot read "${words}" in "${text}"`);
  };
  const lying = name => liarsAt()[at(name)];
  const liars = () => names.map((_, i) => i).filter(i => liarsAt()[i]);
  let m;
  const read = pattern => (m = pattern.exec(text));
  if (read(/^(\w+) is lying\.$/)) { const [, a] = m; return () => lying(a); }
  if (read(/^(\w+) is telling the truth\.$/)) { const [, a] = m; return () => !lying(a); }
  if (read(/^The liar is (\w+) or (\w+)\.$/) || read(/^At least one of (\w+) and (\w+) is lying\.$/)) { const [, a, b] = m; return () => lying(a) || lying(b); }
  if (read(/^(\w+) and (\w+) are both honest\.$/)) { const [, a, b] = m; return () => !lying(a) && !lying(b); }
  if (read(/^Exactly one of (\w+) and (\w+) is lying\.$/)) { const [, a, b] = m; return () => lying(a) !== lying(b); }
  if (read(/^(\w+) and (\w+) are both honest or both lying\.$/)) { const [, a, b] = m; return () => lying(a) === lying(b); }
  if (read(/^If (\w+) is lying, so is (\w+)\.$/)) { const [, a, b] = m; return () => !(lying(a) && !lying(b)); }
  if (read(/^Two liars live next door to each other\.$/)) return () => liars().some(i => liars().some(j => neighbours(i, j)));
  if (read(/^No two liars live next door to each other\.$/)) return () => !liars().some(i => liars().some(j => neighbours(i, j)));
  if (read(/^More liars live on the (.+ side) than on the (.+ side)\.$/)) { const [, a, b] = m; check(a !== b, text); return () => liars().filter(i => house(i).side === a).length > liars().filter(i => house(i).side === b).length; }
  if (read(/^There (?:is|are) exactly (\w+) liars?\.$/)) { const n = COUNT[m[1]]; check(n, text); return () => liars().length === n; }
  if (read(/^No liar (.+)\.$/)) { const g = group(m[1]); return () => !liars().some(g); }
  if (read(/^Every liar (.+)\.$/)) { const g = group(m[1]); return () => liars().every(g); }
  if (read(/^Exactly (\w+) liars? (.+)\.$/)) { const n = COUNT[m[1]], g = group(m[2]); check(n, text); return () => liars().filter(g).length === n; }
  if (read(/^(?:The|At least one) liar (.+)\.$/)) { const g = group(m[1]); return () => liars().some(g); }
  throw new Error(`Cannot read "${text}"`);
}
function bruteForce(c) {
  let now = [];
  const village = { names: c.who.map(w => CAST[w].name), wears: c.traits.map(t => t.map(k => TRAITS[k].label)), liarsAt: () => now };
  const tests = c.who.map((_, i) => meaning(words(c, i), i, village));
  const found = [];
  for (let n = 0; n < 2 ** c.people; n++) {
    now = c.who.map((_, i) => Math.floor(n / 2 ** i) % 2 === 1);
    const liars = now.filter(Boolean).length;
    if (liars >= c.liars[0] && liars <= c.liars[1] && tests.every((t, i) => t() === !now[i])) found.push(n);
  }
  return found;
}
// Follows the reasoning again, checking each step against every set of liars rather than trusting the solver.
function checkSteps(c, o, steps) {
  let left = o.sets;
  for (const s of steps) {
    // Only the words the step names may be used, with what earlier steps settled.
    const used = s.chain ? [...s.chain.map(x => x.i), s.end] : [s.i];
    const could = left.filter(set => used.every(i => i < 0 || o.fit[i].includes(set)));
    check(could.length && could.every(set => (set & s.honest) === 0 && (set & s.liars) === s.liars), `Case ${c.id}: a step does not follow: ${explain(c, s).join(' ')}`);
    left = left.filter(set => (set & s.honest) === 0 && (set & s.liars) === s.liars);
    check(!explain(c, s).join(' ').includes('undefined'), 'An explanation has a gap in it');
  }
  check(left.length === 1 && left[0] === c.answer, `Case ${c.id}: the reasoning ends in the wrong place`);
}
function verify(c, spec) {
  const found = bruteForce(c);
  check(found.length === 1 && found[0] === c.answer, `Case ${c.id ?? spec.word}: brute force finds ${found.length} solutions`);
  const o = open(c);
  check(answersOf(o).length === 1, 'The game disagrees with brute force');
  const r = reason(o, spec.deep);
  check(r.solved && r.deep <= spec.deep && r.liars === c.answer, `Case ${c.id ?? spec.word} cannot be reasoned out`);
  checkSteps(c, o, r.steps);
  return r;
}

const count = Number(process.argv[2]) || 60;
const started = performance.now();
const mid = (list, q = 0.5) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
const f = (n, w, d = 0) => n.toFixed(d).padStart(w);
console.log('                              rating         supposing      longest    people    guess     ms to make   outside');
console.log('level      people liars   low  mid high     mid  most       chain     heard    1 in       mid  most   the range');
const kinds = {};
LEVELS.forEach((spec, level) => {
  const ms = [], cases = [], rated = [];
  for (let n = 0; n < count; n++) {
    const from = performance.now();
    const c = run(making(hash(`check ${level} ${n}`), spec));
    ms.push(performance.now() - from);
    cases.push(c);
    rated.push(verify(c, spec));
    check(c.liars === spec.liars && c.who.length === spec.people && new Set(c.who).size === spec.people, `${spec.word}: wrong people`);
    for (const s of c.says) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
  }
  const work = rated.map(r => r.work);
  console.log(spec.word.padEnd(10), f(spec.people, 5), spec.liars.join('-').padStart(6), f(Math.min(...work), 6), f(mid(work), 4), f(Math.max(...work), 4),
    f(mid(rated.map(r => r.supposed)), 7), f(Math.max(...rated.map(r => r.supposed)), 5), f(Math.max(...rated.map(r => r.deep)), 11),
    f(mid(rated.map(r => r.used.size)), 9), f(open(cases[0]).sets.length, 7), f(mid(ms), 9), f(Math.max(...ms), 5), f(cases.filter(c => c.off > 0).length, 11));
  if (process.env.SHOW) {
    const c = cases[0];
    c.who.forEach((w, i) => console.log(`    ${CAST[w].name.padEnd(8)} ${i % 2 ? 'mill  ' : 'chapel'} ${c.traits[i].join(', ').padEnd(18)} ${words(c, i)}`));
    for (const s of rated[0].steps) console.log(`    - ${explain(c, s).join(' ')}`);
  }
});
console.log(`\nEvery case has one solution by brute force and can be reasoned out. Kinds: ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')}.`);

// The real cases: two years of them, a second go at some, and each played through marks, supposing, saves and hints.
let played = 0;
for (let n = 1; n <= YEAR.length * 2; n++) for (const go of n % 4 ? [0] : [0, 1]) {
  const c = makeCase(n, go);
  check(makeCase(n, go).mark === c.mark, `Case ${n} came out differently the second time`);
  verify(c, LEVELS[levelOf(n)]);
  for (const k of firstsOf(n)) check(c.says.some(s => s.kind === k || s.group?.by === k), `Case ${n} should have shown "${k}"`);
  let game = new Game(c);
  const { upTo, pick } = dice(hash(`play ${n} ${go}`));
  for (let k = 0; k < 40; k++) {
    [() => game.cycle(upTo(c.people)), () => game.mark(upTo(c.people), pick([HONEST, LIAR, 0])), () => game.suppose(), () => game.settle(upTo(2)), () => game.undo()][upTo(5)]();
    game.clashes();
    const again = Game.load(c, JSON.parse(JSON.stringify(game.s)));
    check(again && JSON.stringify(again.s) === JSON.stringify(game.s), `Case ${n}: the save does not load`);
    // Undo is not saved, so go on with the loaded game only sometimes.
    if (upTo(4) === 0) game = again;
  }
  for (let set = 0; set < 3; set++) {
    const named = pick(game.o.sets);
    if (named === c.answer) continue;
    game.s.pencil = null;
    game.s.marks = c.who.map((_, i) => (named >> i & 1 ? LIAR : 0));
    check(game.canAccuse(), 'A fair accusation was refused');
    const before = game.s.wrong;
    const shows = game.accuse();
    check(shows >= 0 && !game.s.done && game.s.wrong === before + 1, `Case ${n}: a wrong accusation was not explained`);
  }
  let hints = 0;
  for (let hint; (hint = game.hint());) { check(++hints <= c.people * 2, `Case ${n}: hints go round in circles`); game.take(hint); }
  check(game.named() === c.answer && game.canAccuse() && game.accuse() === null && game.s.done, `Case ${n}: hints do not lead to the solution`);
  check(Game.load(c, JSON.parse(JSON.stringify(game.s)))?.s.done, `Case ${n}: a solved game does not load`);
  check(!Game.load(makeCase(n, go + 7), game.s), 'A save loaded into the wrong case');
  played++;
}
const c = makeCase(9, 0), good = new Game(c).s;
for (const bad of [null, 5, 'x', [], {}, { ...good, marks: [1] }, { ...good, marks: c.who.map(() => 2) }, { ...good, pencil: 3 }, { ...good, wrong: -1 }, { ...good, done: true }, { ...good, hints: '1' }])
  check(Game.load(c, bad) === null, `A damaged save was accepted: ${JSON.stringify(bad)}`);
console.log(`Played ${played} real cases through marks, supposing, wrong accusations, saves and hints. Took ${((performance.now() - started) / 1000).toFixed(0)} s.`);
