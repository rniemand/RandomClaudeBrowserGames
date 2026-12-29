// The rules: a 4x4 grid held as 16 numbers, row by row, 0 for empty. No page or browser features.

const SIZE = 4;
const GOAL = 2048;

// For each direction, the i-th cell of a line, counted from the wall the tiles slide towards.
const CELL = {
  left: (line, i) => line * SIZE + i,
  right: (line, i) => line * SIZE + SIZE - 1 - i,
  up: (line, i) => i * SIZE + line,
  down: (line, i) => (SIZE - 1 - i) * SIZE + line,
};

// Where every tile goes. `moves` holds [from, to] for each tile, `merged` the cells where two became one.
function slide(cells, dir) {
  const next = Array(SIZE * SIZE).fill(0);
  const moves = [];
  const merged = [];
  let gained = 0;
  for (let line = 0; line < SIZE; line++) {
    let count = 0;
    let open = false; // Whether the last tile placed may still merge.
    for (let i = 0; i < SIZE; i++) {
      const from = CELL[dir](line, i);
      if (!cells[from]) continue;
      const merges = open && next[CELL[dir](line, count - 1)] === cells[from];
      if (!merges) count++;
      const to = CELL[dir](line, count - 1);
      next[to] += cells[from];
      open = !merges;
      moves.push([from, to]);
      if (merges) {
        merged.push(to);
        gained += next[to];
      }
    }
  }
  return { cells: next, moves, merged, gained, moved: moves.some(([from, to]) => from !== to) };
}

const hasWon = cells => cells.some(v => v >= GOAL);
const isOver = cells => Object.keys(CELL).every(dir => !slide(cells, dir).moved);

// Puts a 2, or one time in ten a 4, in a random empty cell. Returns the cell.
function addTile(cells, random) {
  const empty = [...cells.keys()].filter(i => !cells[i]);
  const at = empty[Math.floor(random() * empty.length)];
  cells[at] = random() < 0.9 ? 2 : 4;
  return at;
}

function newGame(random = Math.random) {
  const game = { cells: Array(SIZE * SIZE).fill(0), score: 0 };
  addTile(game.cells, random);
  addTile(game.cells, random);
  return game;
}

// Makes a move. Returns what happened, or null if nothing could move that way.
function makeMove(game, dir, random = Math.random) {
  const result = slide(game.cells, dir);
  if (!result.moved) return null;
  const won = !hasWon(game.cells) && hasWon(result.cells);
  game.cells = result.cells;
  game.score += result.gained;
  return { ...result, won, added: addTile(game.cells, random) };
}

// A game from stored data, or null if it could not have come from play.
function loadGame(data) {
  const cells = data?.cells;
  if (!Array.isArray(cells) || cells.length !== SIZE * SIZE) return null;
  // 131072 is the highest tile that fits on the board.
  if (!cells.every(v => v === 0 || (Number.isInteger(v) && v >= 2 && v <= 131072 && (v & (v - 1)) === 0))) return null;
  const tiles = cells.filter(v => v);
  if (tiles.length < 2) return null;
  // A tile of 2 to the power n earned (n - 1) times its value if built from 2s, and (n - 2) times if built from 4s.
  const earned = less => tiles.reduce((sum, v) => sum + v * Math.max(0, 31 - Math.clz32(v) - less), 0);
  if (!Number.isInteger(data.score) || data.score < earned(2) || data.score > earned(1)) return null;
  return { cells: [...cells], score: data.score };
}
