// Checks the rules and saves. Usage: node games/twofold/tools/check.mjs
import { check, loadRules } from '../../../shared/tools/rules.mjs';

const { slide, addTile, newGame, makeMove, hasWon, isOver, loadGame, dice } = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js');
const same = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
const pad = row => [...row, ...Array(12).fill(0)];

// ---------------------------------------------------------------- slide and merge

for (const [row, left, gained] of [
  [[2, 2, 2, 2], [4, 4, 0, 0], 8],
  [[2, 2, 4, 0], [4, 4, 0, 0], 4],
  [[4, 2, 2, 0], [4, 4, 0, 0], 4],
  [[2, 2, 2, 0], [4, 2, 0, 0], 4],
  [[2, 0, 0, 2], [4, 0, 0, 0], 4],
  [[2, 4, 2, 0], [2, 4, 2, 0], 0],
  [[0, 0, 2, 4], [2, 4, 0, 0], 0],
  [[8, 8, 16, 32], [16, 16, 32, 0], 16],
]) {
  const result = slide(pad(row), 'left');
  same(result.cells, pad(left), `${row} to the left`);
  check(result.gained === gained, `${row} to the left gains ${result.gained}`);
  check(result.moved === (String(row) !== String(left)), `${row} to the left: moved is wrong`);
}
// The pair nearest the wall merges first.
same(slide(pad([2, 2, 2, 0]), 'right').cells, pad([0, 0, 2, 4]), '2 2 2 to the right');
same(slide(pad([2, 2, 2, 2]), 'right').cells, pad([0, 0, 4, 4]), '2 2 2 2 to the right');
const column = [2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0];
same(slide(column, 'up').cells, [4, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'A column up');
same(slide(column, 'down').cells, [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0], 'A column down');
same(slide(pad([2, 2, 0, 4]), 'left').moves, [[0, 0], [1, 0], [3, 1]], 'Where tiles go');

// ---------------------------------------------------------------- moves

const never = () => { throw new Error('A move that changed nothing added a tile'); };
const still = { cells: pad([2, 4, 2, 0]), score: 0 };
check(makeMove(still, 'left', never) === null, 'A move that changed nothing counted');
same(still, { cells: pad([2, 4, 2, 0]), score: 0 }, 'A move that changed nothing');

const one = { cells: pad([2, 2, 0, 0]), score: 10 };
const { added } = makeMove(one, 'left', () => 0);
same(one, { cells: pad([4, 2, 0, 0]), score: 14 }, 'A move');
check(added === 1, 'The new tile is in the wrong place');
const rare = pad([0, 0, 0, 0]);
addTile(rare, () => 0.95);
check(rare.includes(4), 'A new tile is never a 4');

// ---------------------------------------------------------------- winning and losing

const near = { cells: pad([1024, 1024, 0, 0]), score: 20000 };
check(!hasWon(near.cells) && makeMove(near, 'left').won, '1024 and 1024 did not win');
check(hasWon(near.cells) && makeMove(near, 'right')?.won === false, 'Playing on after 2048 wins again, or is not possible');

const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
check(isOver(full), 'A stuck board is not over');
check(!isOver(full.with(15, 4)), 'A full board with a pair is over');
check(!isOver(full.with(5, 0)), 'A board with a gap is over');

// ---------------------------------------------------------------- saves

for (const bad of [
  null, undefined, 7, 'x', [], {}, { cells: 'x', score: 0 },
  { cells: [2, 2], score: 0 }, { cells: pad([0, 0, 0, 0]), score: 0 }, { cells: pad([2, 0, 0, 0]), score: 0 },
  { cells: pad([2, 3, 0, 0]), score: 0 }, { cells: pad([2, 1, 0, 0]), score: 0 }, { cells: pad([2, -2, 0, 0]), score: 0 },
  { cells: pad([2, '2', 0, 0]), score: 0 }, { cells: pad([2, null, 0, 0]), score: 0 }, { cells: pad([2, 262144, 0, 0]), score: 4e6 },
  { cells: pad([2, 2, 0, 0]) }, { cells: pad([2, 2, 0, 0]), score: 4 }, { cells: pad([2, 2, 0, 0]), score: -4 },
  { cells: pad([8, 2, 0, 0]), score: 4 }, { cells: pad([8, 2, 0, 0]), score: '16' }, { cells: pad([8, 2, 0, 0]), score: null },
]) check(loadGame(bad) === null, `A damaged save loads: ${JSON.stringify(bad)}`);

// Whole games at random: every position must survive saving, and every game must end.
let moves = 0;
for (let seed = 0; seed < 200; seed++) {
  const chance = dice(seed);
  const game = newGame(chance.fraction);
  check(game.cells.filter(v => v).length === 2, 'A new game does not have two tiles');
  while (!isOver(game.cells)) {
    const sum = game.cells.reduce((a, b) => a + b);
    const result = makeMove(game, chance.pick(['left', 'right', 'up', 'down']), chance.fraction);
    if (!result) continue;
    moves++;
    check(game.cells.reduce((a, b) => a + b) === sum + game.cells[result.added], 'Tiles were lost or made');
    same(loadGame(JSON.parse(JSON.stringify(game))), game, 'A saved game');
  }
}
console.log(`Rules and saves are right. 200 random games, ${moves} moves.`);
