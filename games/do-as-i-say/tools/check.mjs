// Checks the rooms, rules and saves of Do As I Say. Usage: node games/do-as-i-say/tools/check.mjs
import { check, loadRules } from '../../../shared/tools/rules.mjs';

const { LEVELS, CHAPTERS, HATS, block, parse, written, sizeOf, canOf, parOf, fits, firstBlocks, nextHint, readRoom, run, solves, starsFor, loadSave, takeSave, isOpen } = loadRules(import.meta.url, '../levels.js', '../sim.js');
const text = (map, program) => run(map, parse(program));

// Every program of up to `most` blocks without a trick, to find ways that are shorter than the answer.
function* programs(can, most) {
  yield [[], 0];
  if (!most) return;
  for (const op of can) {
    if (op === 'T') continue;
    for (const n of op === 'N' ? [2, 3, 4, 5, 6, 7, 8, 9] : [0]) {
      const b = block(op, n);
      if (!b.body) {
        for (const [rest, k] of programs(can, most - 1)) yield [[b, ...rest], k + 1];
      } else {
        for (const [body, j] of programs(can, most - 1)) if (j) for (const [rest, k] of programs(can, most - 1 - j)) yield [[{ ...b, body }, ...rest], j + k + 1];
      }
    }
  }
}

check(LEVELS.length === CHAPTERS.length * 6 && new Set(LEVELS.map(l => l.id)).size === LEVELS.length, 'Wrong number of jobs');
LEVELS.forEach((level, i) => {
  const { id, maps, room, answer } = level;
  const program = parse(answer);
  check(program && written(program) === answer, `${id}: the answer cannot be read`);
  check(maps.every(m => m.every(row => row.length === m[0].length && /^[#o.<>^vrbSCPLDKZsz]+$/.test(row)) && m.join('').match(/[<>^v]/g).length === 1), `${id}: a bad map`);
  check(fits(level, program), `${id}: the answer does not fit`);
  maps.forEach((m, k) => check(run(m, program).end === 'done', `${id}: the answer fails in room ${k + 1}: ${run(m, program).end}`));
  const par = parOf(level);
  // Without the new kind of block it must not fit.
  if (i >= 6 && i < 18) check(run(maps[0], program).steps.filter(s => s.kind !== 'look').length > room, `${id}: works without a loop or trick`);
  if (i >= 18) check(maps.length === 2, `${id}: needs two rooms`);
  for (const [list, n] of programs(canOf(level), Math.min(par - 1, 4))) if (n && solves(level, { main: list, trick: [] })) check(false, `${id}: ${written({ main: list, trick: [] })} is shorter than ${answer}`);
  // Help leads to the answer from anywhere.
  for (let p = parse('RR'), k = 0; ; k++) {
    const next = nextHint(level, p);
    if (next.complete) break;
    p = next.program;
    if (k > par) { check(false, `${id}: help never gets there`); break; }
  }
  console.log(`${String(i + 1).padStart(2)} ${id.padEnd(8)} ${String(par).padStart(2)} of ${String(room).padStart(2)}  ${answer}`);
});

check(text(['>.S'], 'FFF').end === 'bonk' && text(['>.S'], 'FF').end === 'left' && text(['>.S'], 'W(FLL)').end === 'dizzy' && text(['>.S'], 'W()').end === 'dizzy', 'A wrong end');
check(text(['>.S'], 'T|T').end === 'dizzy' && text(['>zs'], 'FA').end === 'woke' && text(['>.S'], 'T|FFA').end === 'done' && text(['>.S'], 'AFFA').end === 'done', 'A wrong end');
check(readRoom(['>sz']).things.length === 2 && firstBlocks(parse('3(FA)R'), 2).main[0].body.length === 1, 'A room or program read wrongly');
for (const bad of ['(', ')', 'F)', '3F', '1(F)', '3(F', 'F|L|R', 'N(F)', 'X', '((', 5, null, 'F'.repeat(500)]) check(parse(bad) === null, `Read a bad program: ${bad}`);
check(starsFor(3, 3, false) === 3 && starsFor(5, 3, false) === 2 && starsFor(9, 3, true) === 1, 'Wrong stars');
check(HATS.at(-1)[1] <= LEVELS.length * 3, 'A hat that nobody can get');

const s = loadSave({ stars: { sock: 9, cat: 1, no: 3 }, code: { sock: 'FFA', cat: 'T', corner: 'F'.repeat(20) }, hat: 'crown' });
check(JSON.stringify([s.stars, s.code, s.hat]) === '[{"sock":3,"cat":1},{"sock":"FFA"},"none"]', 'A damaged save was not repaired');
takeSave(s, { stars: { cat: 3 }, code: { sock: 'F', pair: 'F' } });
check(s.stars.cat === 3 && s.code.sock === 'FFA' && s.code.pair === 'F', 'Another tab lost something');
for (const bad of [null, 1, 'x', [], { stars: null, code: 3, hat: {} }]) check(isOpen(loadSave(bad), 1) && !isOpen(loadSave(bad), 2) && loadSave(bad).hat === 'none', 'A damaged save opened too much');
console.log(`${LEVELS.length} jobs can be done. Programs and saves are sound.`);
