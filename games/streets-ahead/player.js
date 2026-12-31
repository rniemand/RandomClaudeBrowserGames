// A simulated player. It looks for a way through the town that suits the pieces it can see.
// The game uses it to prove that a town it made up can be won, the check to measure how hard the towns are.
// Every choice comes from seeded chance and whole numbers, so all browsers make the same towns.

// walks: ways it thinks about before each piece. see: pieces of the row it looks at. think: ticks for each piece.
// slip: how many of 100 pieces go somewhere at random. more: streets it wants beyond the goal.
const PLAYERS = {
  beginner: { walks: 3, see: 1, think: 170, slip: 12, more: 0 },
  casual: { walks: 14, see: 3, think: 110, slip: 5, more: 3 },
  good: { walks: 50, see: 5, think: 75, slip: 1, more: 8 },
  expert: { walks: 160, see: 5, think: 50, slip: 0, more: 16 },
};

// Whether a piece lets the parade go from one side to the other.
const fits = (kind, from, out) => route(kind, from)?.out === out;

class Player {
  constructor(game, skill, seed) {
    this.game = game;
    this.skill = skill;
    this.chance = dice(hash(`streets-ahead player ${seed}`));
    this.habit = new Map();
    this.toEnd = game.hasEnd ? this.distances() : null;
  }

  // How many streets each cell is from the bandstand.
  distances() {
    const { level, pieces, ground } = this.game;
    const far = Array(CELLS).fill(99);
    const end = pieces.findIndex(p => p && isEnd(p.kind));
    const door = beside(level, end, sideOf(pieces[end].kind));
    if (door < 0) return far;
    far[door] = 1;
    for (const queue = [door]; queue.length;) {
      const cell = queue.shift();
      for (let side = 0; side < 4; side++) {
        const next = beside(level, cell, side);
        if (next < 0 || far[next] < 99 || pieces[next]?.fixed || ground[next] === 'house' || ground[next] === 'tree') continue;
        far[next] = far[cell] + 1;
        queue.push(next);
      }
    }
    return far;
  }

  // One way on from the end of the streets. `keep` is how many steps of the last plan it follows.
  walk(from, want, keep) {
    const { game, chance } = this;
    const needs = [], mine = new Map();
    let { cell, from: side } = from;
    let far = 0, value = 0, ended = false;
    while (far < want + 12) {
      const piece = game.pieces[cell];
      const before = mine.get(cell);
      let out;
      if (before) {
        // Crossing its own plan: both ways must be straight on.
        out = across(side);
        if (before.kind === 'x' || before.out !== across(before.from) || before.from % 2 === side % 2) break;
        before.kind = 'x';
        value += 30;
      } else if (piece && (piece.fixed || piece.used || route(piece.kind, side))) {
        const way = !isEnd(piece.kind) && route(piece.kind, side);
        if (!way) break;
        if (piece.kind === 'x' && piece.used) value += 30;
        out = way.out;
        if (isSquare(piece.kind)) value += 15;
      } else {
        const options = [];
        for (let to = 0; to < 4; to++) {
          if (to === side) continue;
          const next = beside(game.level, cell, to);
          if (next < 0) continue;
          const there = game.pieces[next];
          if (!there && game.ground[next] !== 'open' && game.ground[next] !== 'crowd') continue;
          if (there && isEnd(there.kind)) {
            if (sideOf(there.kind) === across(to) && far + 1 >= want) options.push(to, to, to, to, to, to);
            continue;
          }
          if (there && !route(there.kind, across(to)) && (there.fixed || there.used)) continue;
          options.push(to);
          if (game.ground[next] === 'crowd') options.push(to);
          // Time to go home.
          if (this.toEnd && far + this.toEnd[cell] >= want && this.toEnd[next] < this.toEnd[cell]) options.push(to, to, to, to);
        }
        if (!options.length) break;
        out = chance.pick(options);
        const last = this.habit.get(cell * 4 + side);
        if (far < keep && options.includes(last)) out = last;
        const need = { cell, from: side, out, kind: '', dig: !!piece };
        needs.push(need);
        mine.set(cell, need);
        if (piece) value -= 25;
        if (game.ground[cell] === 'crowd') value += 20;
      }
      far++;
      const next = beside(game.level, cell, out);
      if (next < 0) break;
      const there = game.pieces[next];
      if (there && isEnd(there.kind)) {
        ended = sideOf(there.kind) === across(out);
        break;
      }
      if (!there && game.ground[next] !== 'open' && game.ground[next] !== 'crowd') break;
      cell = next;
      side = across(out);
    }
    value += Math.min(far, want) * 12;
    if (this.toEnd) value += ended && far >= want ? 150 : ended ? -200 : 0;
    // How well the pieces it can see fit.
    let first = null;
    const taken = new Set();
    for (let i = 0; i < this.skill.see; i++) {
      const kind = game.next(i);
      const at = needs.findIndex((n, j) => !taken.has(j) && (n.kind === 'x' ? kind === 'x' : fits(kind, n.from, n.out)));
      if (at < 0) continue;
      taken.add(at);
      if (i === 0) first = needs[at];
      value += (i === 0 ? 40 : 14) - Math.min(at, 12);
      if (at === 0) value += 10;
    }
    return { needs, first, value, far, ended };
  }

  // A cell for the next piece, or -1 if it is time for quick march.
  choose() {
    const { game, skill, chance } = this;
    const front = game.ahead();
    const have = game.length + front.streets.length + 1;
    if (front.why === 'end') return -1;
    if (chance.upTo(100) < skill.slip) {
      const open = [...Array(CELLS).keys()].filter(c => game.can(c) === 'lay');
      if (open.length) return chance.pick(open);
    }
    let start = front;
    if (front.cell < 0) {
      // The way is blocked. Dig up the last street that can still be changed.
      if (front.why === 'turned' && game.can(front.wrong)) start = { cell: front.wrong, from: front.from };
      else {
        const last = front.streets.findLast(s => game.can(s.cell) === 'dig');
        if (!last || have > game.level.goal && !game.hasEnd) return -1;
        start = null;
        for (const s of front.streets) if (s.cell === last.cell) start ??= { cell: s.cell, from: s.from, turn: true };
      }
    }
    const want = Math.max(1, game.level.goal + skill.more - have + 2);
    let best = null;
    for (let i = 0; i < skill.walks; i++) {
      const plan = start.turn ? this.turnOff(start, want) : this.walk(start, want, i === 0 ? 99 : i % 2 ? chance.upTo(12) : 0);
      if (plan && (!best || plan.value > best.value)) best = plan;
    }
    // Nothing more to gain.
    if (have > game.level.goal && !game.hasEnd && (!best || best.far < 2 || have > game.level.goal + skill.more)) return -1;
    if (!best) return this.spare(new Set());
    this.habit.clear();
    for (const n of best.needs) this.habit.set(n.cell * 4 + n.from, n.out);
    if (best.first) return best.first.cell;
    return this.spare(new Set(best.needs.map(n => n.cell)));
  }

  // Replaces a street that leads nowhere by one that turns another way.
  turnOff(start, want) {
    const kind = this.game.pieces[start.cell];
    this.game.pieces[start.cell] = null;
    const plan = this.walk(start, want, 0);
    this.game.pieces[start.cell] = kind;
    return plan;
  }

  // Somewhere out of the way: the open cell with the least room around it.
  spare(plan) {
    const { game, chance } = this;
    let best = -1, least = 99;
    const from = chance.upTo(CELLS);
    const front = new Set(game.ahead().streets.map(s => s.cell));
    for (let i = 0; i < CELLS; i++) {
      const cell = (from + i) % CELLS;
      const can = game.can(cell);
      if (!can || plan.has(cell) || front.has(cell)) continue;
      let room = can === 'dig' ? 20 : game.ground[cell] === 'crowd' ? 8 : 0;
      for (let side = 0; side < 4; side++) {
        const next = beside(game.level, cell, side);
        if (next < 0) continue;
        if (game.can(next) === 'lay') room++;
        if (plan.has(next)) room++;
      }
      if (room < least) [best, least] = [cell, room];
    }
    if (best >= 0) return best;
    return [...plan].find(cell => game.can(cell)) ?? -1;
  }

  // Plays to the end and returns the game.
  play() {
    const { game, skill } = this;
    while (game.state === 'play') {
      if (game.pace === 'clock' && game.log.length) {
        for (let i = 0; i < skill.think || game.busy; i++) {
          game.step();
          if (game.state !== 'play') return game;
        }
      }
      game.settle();
      if (game.state !== 'play') break;
      const cell = game.log.length > 300 ? -1 : this.choose();
      if (game.quick) game.step();
      else if (cell < 0 || !game.lay(cell)) {
        if (game.state === 'play' && !game.quickMarch()) break;
        while (game.state === 'play') game.step();
      }
    }
    return game;
  }
}
