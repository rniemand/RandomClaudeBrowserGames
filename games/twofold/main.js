// The page: drawing, keys, swipes and drags, saving.

const SLIDE_MS = 110; // As long as the transition of .tile in style.css.
const SWIPE = 24; // How far to drag, in pixels, before the tiles move.
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};

const slot = new SaveSlot('twofold-save');
const save = { version: 1, best: 0, game: null };
let tiles = []; // The element on each cell.
let pending = null; // What to do once the tiles have slid.
let timer = 0;

// ---------------------------------------------------------------- saving

function takeResults(data) {
  if (Number.isSafeInteger(data.best)) save.best = Math.max(save.best, data.best);
}
function store() {
  save.best = Math.max(save.best, save.game.score);
  slot.write(save, takeResults);
}
function load() {
  const stored = slot.read();
  if (stored) takeResults(stored);
  const game = loadGame(stored?.game);
  if (stored && !game) slot.keepDamaged(stored);
  if (!game) return begin();
  save.game = game;
  save.best = Math.max(save.best, game.score);
  show();
}

// ---------------------------------------------------------------- drawing

const place = (el, cell) => {
  el.style.setProperty('--x', cell % SIZE);
  el.style.setProperty('--y', Math.floor(cell / SIZE));
  return el;
};
function draw(added = [], merged = []) {
  const { cells, score } = save.game;
  for (const el of tiles) el?.remove();
  tiles = cells.map((v, i) => {
    if (!v) return null;
    const kind = [v >= GOAL ? 'big' : `v${v}`, v > 99999 ? 'longer' : v > 999 ? 'long' : '', added.includes(i) ? 'new' : '', merged.includes(i) ? 'merged' : ''];
    return place(element('div', { className: `tile ${kind.join(' ')}` }, element('b', {}, String(v))), i);
  });
  $('board').append(...tiles.filter(Boolean));
  const rows = [0, 1, 2, 3].map(y => cells.slice(y * SIZE, (y + 1) * SIZE).map(v => v || 'empty').join(', '));
  $('board').setAttribute('aria-label', `The board, row by row: ${rows.join('; ')}`);
  write('score', score.toLocaleString());
  write('best', save.best.toLocaleString());
}
// Draws a game that did not come from a move.
function show(added) {
  clearTimeout(timer);
  pending = null;
  if ($('box').open) $('box').close();
  draw(added);
  if (isOver(save.game.cells)) sayOver();
}
function settle() {
  clearTimeout(timer);
  const now = pending;
  pending = null;
  now?.();
}

// ---------------------------------------------------------------- playing

function begin() {
  save.game = newGame();
  store();
  show([...save.game.cells.keys()]);
}
function move(dir) {
  settle(); // A quick player need not wait for the last move.
  if (dialogOpen()) return;
  const result = makeMove(save.game, dir);
  if (!result) {
    if (isOver(save.game.cells)) sayOver();
    return;
  }
  store();
  void $('board').offsetWidth; // Tiles drawn just now would otherwise jump instead of slide.
  for (const [from, to] of result.moves) place(tiles[from], to);
  pending = () => {
    draw([result.added], result.merged);
    write('news', `${dir}, ${result.gained ? `${result.gained} points, ` : ''}new ${save.game.cells[result.added]} in row ${Math.floor(result.added / SIZE) + 1}, column ${(result.added % SIZE) + 1}`);
    if (isOver(save.game.cells)) sayOver();
    else if (result.won) ask('You made 2048', 'You can stop here, or see how far the paper folds.', ['Keep going'], ['New game', begin]);
  };
  timer = setTimeout(settle, SLIDE_MS);
}

// ---------------------------------------------------------------- the dialog

// The first button has the focus. Each is [label, what it does], and one without an action only closes the dialog.
function ask(title, text, main, other) {
  write('boxTitle', title);
  write('boxText', text);
  for (const [id, [label, act]] of [['boxMain', main], ['boxOther', other]]) {
    write(id, label);
    $(id).onclick = () => {
      $('box').close();
      act?.();
    };
  }
  $('box').showModal();
}
function sayOver() {
  const { score, cells } = save.game;
  const best = score === save.best ? ', your best so far' : '';
  ask('No moves left', `You scored ${score.toLocaleString()}${best}. Your highest tile was ${Math.max(...cells)}.`, ['New game', begin], ['Look at the board']);
}
function askAgain() {
  settle();
  if (dialogOpen()) return;
  if (!save.game.score || isOver(save.game.cells)) return begin();
  ask('Start again?', 'The board you are playing will be lost. Your best score stays.', ['Keep playing'], ['New game', begin]);
}

// ---------------------------------------------------------------- input

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const dir = KEYS[e.code];
  if (dir) e.preventDefault(); // Arrow keys would scroll the page.
  if (e.repeat) return;
  if (dir) move(dir);
  else if (e.code === 'KeyN') askAgain();
});

// One move for each press, as soon as it has gone far enough. A mouse that is not pressed does nothing.
let press = null;
addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || e.target.closest('button, a, dialog')) return;
  press = { x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (!press || !e.isPrimary) return;
  if (!e.buttons) return void (press = null); // Let go outside the window.
  const dx = e.clientX - press.x;
  const dy = e.clientY - press.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
  press = null;
  move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => (press = null));

$('again').addEventListener('click', askAgain);
// Another tab saved: carry on from there.
addEventListener('storage', e => e.key === slot.key && e.newValue && load());

for (let i = 0; i < SIZE * SIZE; i++) $('board').append(place(element('div', { className: 'spot' }), i));
load();

// ---- controller ----
usePad({
  left: ['arrows', 'Fold'],
  right: ['cursor', 'Move the cursor'],
  dpad: 'arrows',
  a: ['press', 'Press what is under it'],
  y: ['KeyN', 'New game'],
  b: null,
  start: null,
});
