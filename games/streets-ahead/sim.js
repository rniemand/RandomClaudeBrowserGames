// The rules of Streets Ahead: pieces of street, the parade that walks them, points and the log of a game.
// No drawing and no browser features. Needs shared/random.js.
//
// The board is always 9 wide and 7 high here. The page turns it on its side for a tall screen.
// Sides are numbers: 0 north, 1 east, 2 south, 3 west.

const WIDE = 9, HIGH = 7, CELLS = WIDE * HIGH;
const TICKS = 60;          // steps of the game in a second
const TILE = 1200;         // how far the parade walks to cross one street
const SEEN = 5;            // pieces the player can see
const QUICK_STEP = 60;     // TILE / QUICK_STEP ticks a street in quick march
const STROLL_STEP = 40;    // the same, for catching up after a piece is laid in the relaxed pace
const DIG_TICKS = 72;      // how long digging up a street keeps the player from laying the next
const PACES = ['clock', 'turns'];

const POINTS = { street: 100, quick: 50, crossing: 300, crowd: 200, square: 100, oneWay: 50, dig: -50, unused: -20 };

const across = side => (side + 2) % 4;

// ---------------------------------------------------------------- pieces
// 'ns' joins two sides, 'n>s' only lets the parade walk from the first to the second, 'x' is a crossing.
// '@ew' is a town square, 'start:e' the town hall and 'end:w' the bandstand, each with its open side.

const SIDES = 'nesw';
const PLAIN = ['ns', 'ew', 'ne', 'es', 'sw', 'nw', 'x'];
const LINKS = {};
for (const kind of PLAIN) if (kind !== 'x') LINKS[kind] = [[SIDES.indexOf(kind[0]), SIDES.indexOf(kind[1])]];
LINKS.x = [[0, 2], [1, 3]];
LINKS['@ns'] = LINKS.ns;
LINKS['@ew'] = LINKS.ew;
for (const a of SIDES) for (const b of SIDES) if (a !== b) LINKS[`${a}>${b}`] = [[SIDES.indexOf(a), SIDES.indexOf(b)]];
for (const a of SIDES) LINKS[`start:${a}`] = LINKS[`end:${a}`] = [];

const isOneWay = kind => kind[1] === '>';
const isSquare = kind => kind[0] === '@';
const isEnd = kind => kind.startsWith('end:');
const sideOf = kind => SIDES.indexOf(kind.at(-1));
const costOf = kind => (isSquare(kind) ? 3 : 1);

// Where a parade that comes in at a side goes out, and by which link of the piece. Null if it cannot come in.
function route(kind, from) {
  const links = LINKS[kind];
  for (let link = 0; link < links.length; link++) {
    const [a, b] = links[link];
    if (a === from) return { out: b, link };
    if (b === from && !isOneWay(kind)) return { out: a, link };
  }
  return null;
}

// ---------------------------------------------------------------- maps

const MARKS = {
  '^': 'start:n', '>': 'start:e', v: 'start:s', '<': 'start:w',
  N: 'end:n', E: 'end:e', S: 'end:s', W: 'end:w',
  '-': 'ew', '|': 'ns', '+': 'x', L: 'ne', F: 'es', 7: 'sw', J: 'nw',
  '=': '@ew', H: '@ns', u: 's>n', d: 'n>s', l: 'e>w', r: 'w>e',
};

// Turns seven lines of text into ground ('open', 'house', 'tree' or 'crowd') and the pieces that are there from the start.
function readMap(map) {
  const ground = [], pieces = [];
  for (const mark of map.join('')) {
    ground.push(mark === '#' ? 'house' : mark === 'T' ? 'tree' : mark === 'c' ? 'crowd' : 'open');
    pieces.push(MARKS[mark] ? { kind: MARKS[mark], fixed: true, used: 0 } : null);
  }
  return { ground, pieces };
}

// The cell next to another, through a gate if there is one, or -1 at a wall.
function beside(level, cell, side) {
  let x = cell % WIDE, y = (cell - x) / WIDE;
  if (side === 0) y--;
  else if (side === 1) x++;
  else if (side === 2) y++;
  else x--;
  if (x < 0 || x >= WIDE) {
    if (!level.gates?.rows?.includes(y)) return -1;
    x = (x + WIDE) % WIDE;
  }
  if (y < 0 || y >= HIGH) {
    if (!level.gates?.cols?.includes(x)) return -1;
    y = (y + HIGH) % HIGH;
  }
  return y * WIDE + x;
}

// Points for the second and the third star. The first is for getting the parade far enough.
const starMarks = level => [level.goal * 100 + 1000, level.goal * 100 + 2400];

// ---------------------------------------------------------------- the pieces that come

// An endless row of pieces: every 14 hold each kind twice, so none stays away for long.
// `oneWay` of every 14 can only be walked in one direction.
function dealer(level) {
  const chance = dice(hash(`streets-ahead deal ${level.deal ?? level.id}`));
  const row = [];
  return i => {
    while (row.length <= i) {
      const bag = chance.shuffle([...PLAIN, ...PLAIN]);
      let turn = level.oneWay ?? 0;
      for (let j = 0; j < bag.length && turn; j++) {
        if (bag[j] === 'x') continue;
        const [a, b] = bag[j];
        bag[j] = chance.upTo(2) ? `${a}>${b}` : `${b}>${a}`;
        turn--;
      }
      row.push(...chance.shuffle(bag));
    }
    return row[i];
  };
}

// ---------------------------------------------------------------- a game

class Game {
  constructor(level, pace) {
    this.level = level;
    this.pace = pace;
    const { ground, pieces } = readMap(level.map);
    this.ground = ground;
    this.pieces = pieces;
    this.dealt = dealer(level);
    this.laid = 0;          // pieces laid so far
    this.dug = 0;
    this.ticks = 0;
    this.log = [];          // [tick, cell], or [tick, -1] for quick march. Enough to play the game again.
    this.lead = pace === 'clock' ? level.lead * TICKS : level.start;   // ticks or pieces until the parade leaves
    this.owed = 0;          // relaxed pace: how far the parade may still walk
    this.busy = 0;          // ticks until the next piece can be laid
    this.quick = false;
    this.state = 'play';    // then 'won' or 'lost'
    this.why = '';
    this.length = 0;
    this.crossings = 0;
    this.points = { street: 0, quick: 0, crossing: 0, crowd: 0, square: 0, oneWay: 0, dig: 0, unused: 0 };
    this.events = [];       // for the page: what happened since it last looked
    const start = pieces.findIndex(p => p?.kind.startsWith('start:'));
    this.hasEnd = pieces.some(p => p && isEnd(p.kind));
    this.at = { cell: start, from: -1, out: sideOf(pieces[start].kind), done: 0, cost: TILE };
    this.trail = [this.at];
  }

  get score() {
    return Math.max(0, Object.values(this.points).reduce((a, b) => a + b, 0));
  }
  get stars() {
    return this.state !== 'won' ? 0 : 1 + starMarks(this.level).filter(mark => this.score >= mark).length;
  }
  get walking() {
    return this.quick || this.lead === 0;
  }
  next(i = 0) {
    return this.dealt(this.laid + i);
  }

  // Whether the next piece can go somewhere: 'lay' on open ground, 'dig' in place of another piece, or ''.
  can(cell) {
    if (this.state !== 'play' || !(cell >= 0 && cell < CELLS)) return '';
    const piece = this.pieces[cell];
    if (piece) return piece.fixed || piece.used ? '' : 'dig';
    return this.ground[cell] === 'open' || this.ground[cell] === 'crowd' ? 'lay' : '';
  }

  // In the relaxed pace the parade finishes what it owes before every move, so hurrying gains nothing.
  settle() {
    if (this.pace === 'turns' && !this.quick) this.walk(this.owed);
  }

  lay(cell) {
    if (this.busy) return '';
    this.settle();
    const how = this.can(cell);
    if (!how) return '';
    this.log.push([this.ticks, cell]);
    this.pieces[cell] = { kind: this.next(), fixed: false, used: 0 };
    this.laid++;
    if (how === 'dig') {
      this.dug++;
      this.points.dig += POINTS.dig;
      if (this.pace === 'clock') this.busy = DIG_TICKS;
    }
    if (this.pace === 'turns') {
      for (let turns = how === 'dig' ? 2 : 1; turns; turns--) {
        if (this.lead) this.lead--;
        else this.owed += TILE / this.level.per;
      }
    }
    return how;
  }

  // No way back: the parade hurries on to the end, and every street from here on is worth more.
  quickMarch() {
    if (this.state !== 'play' || this.quick || !this.log.length) return false;
    this.settle();
    if (this.state !== 'play') return false;
    this.log.push([this.ticks, -1]);
    this.quick = true;
    this.lead = 0;
    return true;
  }

  // One tick. Nothing happens before the first piece is laid, or in the relaxed pace while nothing is owed.
  step() {
    if (this.state !== 'play' || !this.log.length || (this.pace === 'turns' && !this.quick && !this.owed)) return;
    this.ticks++;
    if (this.busy) this.busy--;
    if (this.quick) this.walk(QUICK_STEP);
    else if (this.pace === 'turns') this.walk(Math.min(this.owed, STROLL_STEP));
    else if (this.lead) this.lead--;
    else this.walk(Math.round(TILE / (this.level.secs * TICKS)));
  }

  walk(far) {
    if (this.pace === 'turns' && !this.quick) this.owed -= far;
    while (far > 0 && this.state === 'play') {
      const left = this.at.cost - this.at.done;
      if (far < left) {
        this.at.done += far;
        return;
      }
      far -= left;
      this.at.done = this.at.cost;
      this.arrive();
    }
  }

  award(what, cell) {
    this.points[what] += POINTS[what];
    this.events.push({ what, cell, points: POINTS[what] });
  }

  // The parade has walked to the far side of a piece.
  arrive() {
    const { cell, from, out } = this.at;
    const piece = this.pieces[cell];
    if (from >= 0) {
      this.length++;
      this.award('street', cell);
      if (this.quick) this.award('quick', cell);
      if (isSquare(piece.kind)) this.award('square', cell);
      if (isOneWay(piece.kind)) this.award('oneWay', cell);
      if (piece.kind === 'x' && piece.used === 3 && this.at.second) {
        this.crossings++;
        this.award('crossing', cell);
      }
      if (this.ground[cell] === 'crowd' && !this.at.second) this.award('crowd', cell);
      if (this.length === this.level.goal) this.events.push({ what: 'goal', cell });
    }
    const next = beside(this.level, cell, out);
    if (next < 0) return this.finish('wall');
    const ahead = this.pieces[next];
    if (!ahead) return this.finish(this.ground[next] === 'house' || this.ground[next] === 'tree' ? 'blocked' : 'gap');
    if (ahead.kind === `end:${SIDES[across(out)]}`) return this.finish('end');
    const way = route(ahead.kind, across(out));
    if (!way) return this.finish(isOneWay(ahead.kind) && LINKS[ahead.kind][0].includes(across(out)) ? 'oneWay' : 'turned');
    const second = ahead.used !== 0;
    ahead.used |= 1 << way.link;
    this.at = { cell: next, from: across(out), out: way.out, link: way.link, second, done: 0, cost: TILE * costOf(ahead.kind) };
    this.trail.push(this.at);
  }

  // `why` says what the parade met: 'end' for the bandstand, else what stopped it.
  finish(why) {
    this.why = why;
    const unused = this.pieces.filter(p => p && !p.fixed && !p.used).length;
    this.unused = unused;
    this.points.unused = unused * POINTS.unused;
    this.state = this.length >= this.level.goal && (!this.hasEnd || why === 'end') ? 'won' : 'lost';
    this.events.push({ what: this.state, cell: this.at.cell });
  }

  // The streets that are ready in front of the parade, and what comes after them:
  // the open cell where the next piece belongs and the side it is entered by, or the reason why there is none.
  ahead() {
    const streets = [], seen = new Set();
    let { cell, out } = this.at;
    for (;;) {
      const next = beside(this.level, cell, out), from = across(out);
      if (next < 0) return { streets, cell: -1, from, why: 'wall', last: cell, out };
      const piece = this.pieces[next];
      if (!piece) {
        const open = this.ground[next] === 'open' || this.ground[next] === 'crowd';
        return { streets, cell: open ? next : -1, from, why: open ? '' : 'blocked', last: cell, out };
      }
      if (isEnd(piece.kind) && sideOf(piece.kind) === from) return { streets, cell: -1, from, why: 'end', last: cell, out };
      const way = route(piece.kind, from);
      const key = next * 4 + from;
      if (!way || seen.has(key)) return { streets, cell: -1, from, why: 'turned', last: cell, out, wrong: next };
      seen.add(key);
      streets.push({ cell: next, from, out: way.out });
      cell = next;
      out = way.out;
    }
  }
}

// Plays a stored game again. Null unless it is still under way and every move in it was possible.
function resume(level, pace, log, ticks) {
  if (!level || !PACES.includes(pace) || !Array.isArray(log) || !log.length || log.length > 500) return null;
  if (!Number.isInteger(ticks) || ticks < 0 || ticks > TICKS * 3600 * 3) return null;
  const game = new Game(level, pace);
  for (const move of log) {
    if (!Array.isArray(move) || !Number.isInteger(move[0]) || move[0] > ticks || move[0] < game.ticks) return null;
    if (!stepTo(game, move[0])) return null;
    if (!(move[1] === -1 ? game.quickMarch() : game.lay(move[1]))) return null;
  }
  if (!stepTo(game, ticks)) return null;
  game.events = [];
  return game;
}
function stepTo(game, ticks) {
  while (game.ticks < ticks) {
    const before = game.ticks;
    game.step();
    if (game.ticks === before) return false;
  }
  return game.state === 'play';
}
