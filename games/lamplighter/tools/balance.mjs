// Checks the solver, then makes many puzzles of each difficulty and reports how they come out.
// Usage: node games/lamplighter/tools/balance.mjs [puzzles per difficulty]
// SHOW=1 also draws one puzzle of each. SPREAD=1 ignores the wanted ratings, to see what a recipe gives by itself.
// It fails if the solver disagrees with brute force, a puzzle breaks its own rules, or a save does not load again.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Game, SPECS, FIRST_DAY, addDays, making, makeTown, shine, solve, isSolved, dice, hash, streakOf, bestStreak, specFor } = vm.runInThisContext(
  `(() => {${code}; return { Game, SPECS, FIRST_DAY, addDays, making, makeTown, shine, solve, isSolved, dice, hash, streakOf, bestStreak, specFor }; })()`,
);
const check = (ok, what) => { if (!ok) throw new Error(what); };
const key = pieces => JSON.stringify(Object.entries(pieces).sort((a, b) => a[0] - b[0]));
const make = (seed, spec) => { const work = making(seed, spec); for (;;) { const { value, done } = work.next(); if (done) return value; } };

// Every way of standing up to the allowed pieces, keeping those that solve it with every piece in the light.
function bruteForce(town) {
  const open = town.ground.flatMap((g, i) => (g === '.' ? [i] : []));
  const found = new Set();
  const go = (from, pieces, mirrors, prisms) => {
    const light = shine(town, pieces);
    if (isSolved(town, light) && Object.keys(pieces).every(c => light.crossed.has(Number(c)))) found.add(key(pieces));
    for (let i = from; i < open.length; i++) for (const mark of [...(mirrors ? ['/', '\\'] : []), ...(prisms ? ['^'] : [])])
      go(i + 1, { ...pieces, [open[i]]: mark }, mirrors - (mark !== '^'), prisms - (mark === '^'));
  };
  go(0, {}, town.mirrors, town.prisms);
  return found;
}
let compared = 0, answers = 0;
const chance = dice(5);
for (let n = 0; n < 250; n++) {
  const size = 4 + chance.upTo(2);
  const ground = Array.from({ length: size * size }, () => '......##~oc/\\'[chance.upTo(13)]);
  const cell = chance.upTo(size) * size;
  ground[cell] = '.';
  const town = { size, ground, from: { cell, dir: 1 }, mirrors: 1 + chance.upTo(2), prisms: chance.upTo(2), lanterns: ground.filter(g => g === 'o').length };
  const quick = solve(town, { limit: Infinity, most: Infinity });
  const slow = bruteForce(town);
  const fast = new Set(quick.answers.map(key));
  check(fast.size === quick.answers.length, 'The solver counted an answer twice');
  check(fast.size === slow.size && [...slow].every(k => fast.has(k)), `The solver found ${fast.size} answers, brute force ${slow.size}`);
  compared++;
  answers += slow.size;
}
console.log(`Solver agrees with brute force on ${compared} small towns (${answers} answers).`);

// Someone who only fiddles: changes one thing at random, and mostly keeps it if it looks no worse. Counts changes tried.
function fiddle(town, seed, limit = 60000) {
  const { upTo, pick } = dice(seed);
  let pieces = {};
  let light = shine(town, pieces);
  const worth = l => l.lit.size - l.woken.size * 1.5;
  for (let n = 1; n <= limit; n++) {
    const next = { ...pieces };
    const held = Object.keys(next);
    if (held.length && upTo(3)) delete next[pick(held)];
    const used = Object.values(next).filter(m => m === '^').length;
    const marks = [...(Object.keys(next).length - used < town.mirrors ? ['/', '\\'] : []), ...(used < town.prisms ? ['^'] : [])];
    const spots = [...shine(town, next).crossed].filter(i => town.ground[i] === '.' && !(i in next));
    if (marks.length && spots.length) next[pick(spots)] = pick(marks);
    const now = shine(town, next);
    if (isSolved(town, now)) return n;
    if (worth(now) >= worth(light) || upTo(6) === 0) { pieces = next; light = now; }
  }
  return limit;
}

const count = Number(process.argv[2]) || 40;
const mid = (list, q = 0.5) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
console.log('\n                 rating            answers  layouts made   ms to make   fiddler    outside');
console.log('difficulty    low   mid  high       (mean)   mid  most     mid  most     tries  the range');
SPECS.forEach((spec, level) => {
  const wanted = process.env.SPREAD ? { ...spec, hard: [0, 99] } : spec;
  const ms = [], towns = [];
  for (let n = 0; n < count; n++) {
    const from = performance.now();
    const town = make(hash(`check ${level} ${n}`), wanted);
    ms.push(performance.now() - from);
    towns.push(town);
    const grounds = mark => town.ground.filter(g => g === mark).length;
    check(town.answers.length >= 1 && town.answers.length <= spec.most, `${spec.word}: ${town.answers.length} answers`);
    check(grounds('o') === spec.lanterns && grounds('c') === spec.cats && grounds('/') + grounds('\\') === spec.bolted, `${spec.word}: wrong things on the ground`);
    for (const a of town.answers) {
      check(isSolved(town, shine(town, a)), `${spec.word}: an answer does not work`);
      check(Object.keys(a).length === spec.mirrors + spec.prisms, `${spec.word}: solved without every piece`);
    }
  }
  const hard = towns.map(t => t.hard);
  const tries = towns.map((t, i) => mid([1, 2, 3, 4, 5].map(k => fiddle(t, i * 10 + k, 20000))));
  const f = (n, w, d = 0) => n.toFixed(d).padStart(w);
  console.log(spec.word.padEnd(11), f(Math.min(...hard), 5, 1), f(mid(hard), 5, 1), f(Math.max(...hard), 5, 1),
    f(towns.reduce((s, t) => s + t.answers.length, 0) / count, 12, 1), f(mid(towns.map(t => t.n)), 7), f(Math.max(...towns.map(t => t.n)), 5),
    f(mid(ms), 7), f(Math.max(...ms), 5), f(mid(tries), 9), f(towns.filter(t => t.off > 0).length, 10));
  if (process.env.SHOW) for (let r = 0; r < spec.size; r++) console.log('   ', towns[0].ground.slice(r * spec.size, (r + 1) * spec.size).join(' '));
});

// Real puzzles, played through hints, undo and saving.
let played = 0;
const ids = [...Array.from({ length: 21 }, (_, i) => addDays(FIRST_DAY, i)), ...Array.from({ length: 24 }, (_, i) => `road-${i + 1}`)];
for (const id of ids) {
  const town = makeTown(id);
  check(makeTown(id).mark === town.mark, `${id} came out differently the second time`);
  check(town.word === specFor(id).word && town.off === undefined, `${id} has the wrong recipe`);
  let game = new Game(town);
  check(!game.s.done, `${id} starts solved`);
  const { upTo, pick } = dice(hash(id));
  for (let n = 0; n < 40 && !game.s.done; n++) {
    const cell = upTo(town.size ** 2);
    [() => game.tap(cell, pick(['mirror', 'prism'])), () => game.move(pick(Object.keys(game.s.pieces).concat('0')), cell), () => game.undo(), () => game.take(cell)][upTo(4)]();
    check(game.left('mirror') >= 0 && game.left('prism') >= 0, `${id}: too many pieces`);
    const again = Game.load(town, JSON.parse(JSON.stringify(game.s)));
    check(again && JSON.stringify(again.s) === JSON.stringify(game.s), `${id}: save does not load`);
    game = again;
  }
  let hints = 0;
  while (!game.s.done) { check(game.hint() >= 0 && ++hints <= town.mirrors + town.prisms, `${id}: hints do not lead to an answer`); }
  played++;
}
check(Game.load(makeTown('road-3'), new Game(makeTown('road-4')).s) === null, 'A save loaded into the wrong town');
const days = { '2026-12-01': {}, '2026-12-02': {}, '2026-12-03': {}, '2026-12-05': { late: true }, '2026-12-06': {}, '2026-12-07': {} };
check(streakOf(days, '2026-12-07') === 2 && streakOf(days, '2026-12-08') === 2 && streakOf(days, '2026-12-09') === 0 && bestStreak(days) === 3, 'Streaks are counted wrongly');
console.log(`\nPlayed ${played} real puzzles through taps, saves and hints.`);
