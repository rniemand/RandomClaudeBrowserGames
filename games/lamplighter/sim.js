// Lamplighter: rules, puzzle making and solving. No drawing or browser features.

// Directions are 0 north, 1 east, 2 south, 3 west. Squares are numbered row by row from the north-west.
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const opposite = d => (d + 2) % 4;
const PIECES = {
  mirror: { name: 'mirror', turns: ['/', '\\'] },
  prism: { name: 'prism', turns: ['^'] },
};
const kindOf = mark => (mark === '^' ? 'prism' : 'mirror');
const GROUND = { open: '.', house: '#', water: '~', lantern: 'o', cat: 'c' };
// Where light travelling `d` goes after meeting a mark.
const BENDS = { '/': d => [d ^ 1], '\\': d => [3 - d], '^': d => [(d + 1) % 4, (d + 3) % 4] };

// What a puzzle is made of. `most` is how many answers it may have, `hard` the range its rating must fall in.
const SPECS = [
  { word: 'First light', size: 5, mirrors: 1, prisms: 0, lanterns: 2, cats: 0, bolted: 0, canal: 0, most: 2, hard: [0, 9] },
  { word: 'Simple', size: 6, mirrors: 2, prisms: 0, lanterns: 3, cats: 0, bolted: 0, canal: 0, most: 3, hard: [4, 9] },
  { word: 'Gentle', size: 6, mirrors: 3, prisms: 0, lanterns: 3, cats: 0, bolted: 0, canal: 1, most: 4, hard: [5, 9] },
  { word: 'Easy', size: 7, mirrors: 3, prisms: 0, lanterns: 4, cats: 1, bolted: 0, canal: 1, most: 3, hard: [5.8, 9] },
  { word: 'Fair', size: 7, mirrors: 2, prisms: 1, lanterns: 4, cats: 1, bolted: 0, canal: 1, most: 3, hard: [6.6, 10] },
  { word: 'Tricky', size: 7, mirrors: 4, prisms: 0, lanterns: 4, cats: 2, bolted: 1, canal: 1, most: 2, hard: [7, 10] },
  { word: 'Knotty', size: 7, mirrors: 3, prisms: 1, lanterns: 5, cats: 2, bolted: 1, canal: 1, most: 2, hard: [8.5, 12] },
  { word: 'Hard', size: 8, mirrors: 4, prisms: 1, lanterns: 5, cats: 3, bolted: 1, canal: 1, most: 2, hard: [10, 14] },
  { word: 'Fiendish', size: 8, mirrors: 3, prisms: 2, lanterns: 6, cats: 3, bolted: 1, canal: 1, most: 1, hard: [11.5, 16] },
];
// Which of those each day of the week uses, from Sunday.
const WEEK = [8, 2, 3, 4, 5, 6, 7];
// The road starts with one new thing at a time, then goes round and round the harder ones.
const ROAD = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7];
const ROAD_AFTER = [5, 6, 7, 6, 8];
const FIRST_DAY = '2026-12-01';
const SEARCH_LIMIT = 260000; // pieces tried before a layout is given up as too big to check
const TRIES = 400;

// ---------------------------------------------------------------- chance

// Whole numbers only, so that every browser makes the same puzzle.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const upTo = n => next() % n;
  return { upTo, pick: list => list[upTo(list.length)], shuffle: list => {
    for (let i = list.length - 1; i > 0; i--) { const j = upTo(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  } };
}

// ---------------------------------------------------------------- light

// `town` is { size, ground: [one mark per square], from: { cell, dir }, mirrors, prisms }.
function beyond(size, cell, dir) {
  const x = (cell % size) + DX[dir], y = Math.floor(cell / size) + DY[dir];
  return x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x;
}
// Follows the light. `pieces` is { square: mark }. `runs` are the straight stretches, for drawing: `at` is how far the
// light has come by the start of one, `long` how many squares it covers and `end` what stopped it.
function shine(town, pieces) {
  const { size, ground } = town;
  const seen = new Set();
  const lit = new Map(), woken = new Map(), met = new Map(), crossed = new Set();
  const runs = [];
  // The first run starts one square outside the wall.
  const waiting = [{ cell: -1, dir: town.from.dir, at: 0 }];
  while (waiting.length) {
    const run = waiting.shift();
    let { cell, dir, at } = run;
    let long = 0, end = 'loop';
    for (;;) {
      const next = cell < 0 ? town.from.cell : beyond(size, cell, dir);
      if (next < 0) { end = 'wall'; break; }
      if (ground[next] === GROUND.house) { end = 'house'; break; }
      long++;
      cell = next;
      const key = cell * 4 + dir;
      if (seen.has(key)) break;
      seen.add(key);
      crossed.add(cell);
      if (ground[cell] === GROUND.lantern && !lit.has(cell)) lit.set(cell, at + long);
      if (ground[cell] === GROUND.cat && !woken.has(cell)) woken.set(cell, at + long);
      const bend = BENDS[pieces[cell] ?? ground[cell]];
      if (bend) {
        if (!met.has(cell)) met.set(cell, at + long);
        for (const d of bend(dir)) waiting.push({ cell, dir: d, at: at + long });
        end = 'piece';
        break;
      }
    }
    runs.push({ cell: run.cell, dir, at, long, end });
  }
  return { lit, woken, met, crossed, runs };
}
const isSolved = (town, light) => light.woken.size === 0 && light.lit.size === town.lanterns;

// ---------------------------------------------------------------- solving

// Tries every layout of pieces that the light can reach. Only squares the light has got to can matter, so each is
// settled as empty or filled at the moment the light first enters it, which counts every layout once.
// Stops early, with `over` set, after `limit` pieces or when it has more than `most` answers.
function solve(town, { limit = SEARCH_LIMIT, most = 60 } = {}) {
  const { size, ground } = town;
  const settled = new Array(size * size).fill(null); // null undecided, '' empty, or a mark
  ground.forEach((g, i) => { if (g !== GROUND.open) settled[i] = BENDS[g] ? g : ''; });
  const seen = new Uint8Array(size * size * 4);
  const answers = [];
  const placed = [];
  let tried = 0, over = false;
  const enter = (heads, lit, mirrors, prisms) => {
    const undo = [];
    const free = [];
    search: while (heads.length) {
      let [cell, dir, inside] = heads.pop();
      for (;;) {
        // `inside` marks light that is already standing in the square, whose filling has just been chosen.
        if (!inside) {
          cell = cell < 0 ? town.from.cell : beyond(size, cell, dir);
          if (cell < 0 || ground[cell] === GROUND.house) break;
          if (ground[cell] === GROUND.cat) { lit = -1; break search; }
          const key = cell * 4 + dir;
          if (seen[key]) break;
          seen[key] = 1;
          undo.push(key);
          if (ground[cell] === GROUND.lantern && !free.includes(cell) && !litNow.has(cell)) { litNow.add(cell); free.push(cell); lit++; }
          if (settled[cell] === null) {
            const options = [];
            if (mirrors) options.push('/', '\\');
            if (prisms) options.push('^');
            for (const mark of options) {
              if (over) break;
              if (++tried > limit) { over = true; break; }
              settled[cell] = mark;
              placed.push([cell, mark]);
              const mirror = mark !== '^';
              enter([...heads, [cell, dir, true]], lit, mirrors - mirror, prisms - !mirror);
              placed.pop();
            }
            // Then go on with the square left empty.
            settled[cell] = '';
            undo.push(~cell);
          }
        }
        inside = false;
        const bend = BENDS[settled[cell]];
        if (bend) {
          const ways = bend(dir);
          for (let i = 1; i < ways.length; i++) heads.push([cell, ways[i], false]);
          dir = ways[0];
        }
        if (over) break search;
      }
    }
    if (!over && lit === town.lanterns) {
      answers.push(Object.fromEntries(placed));
      if (answers.length > most) over = true;
    }
    for (const key of undo) { if (key >= 0) seen[key] = 0; else settled[~key] = null; }
    for (const cell of free) litNow.delete(cell);
  };
  const litNow = new Set();
  enter([[-1, town.from.dir, false]], 0, town.mirrors, town.prisms);
  return { answers, tried, over };
}
// How hard a puzzle is: the doublings between trying things at random and finding an answer.
const rate = ({ answers, tried }) => Math.log2(Math.max(1, tried) / Math.max(1, answers.length));

// ---------------------------------------------------------------- making puzzles

// Lays out a town around an answer. Null if the light went somewhere hopeless.
function sketch(spec, { upTo, pick, shuffle }) {
  const { size } = spec;
  const all = Array.from({ length: size * size }, (_, i) => i);
  const ground = all.map(() => GROUND.open);
  const dir = upTo(4);
  const along = 1 + upTo(size - 2);
  const cell = [(size - 1) * size + along, along * size, along, along * size + size - 1][dir];
  if (spec.canal) {
    // A canal crosses the whole town, sometimes stepping sideways once.
    const upright = upTo(2), step = upTo(size), shift = upTo(3) - 1;
    const lane = 1 + upTo(size - 2);
    const other = Math.max(0, Math.min(size - 1, lane + shift));
    for (let i = 0; i < size; i++) {
      const lanes = i < step ? [lane] : i > step ? [other] : [lane, other];
      for (const l of lanes) ground[upright ? i * size + l : l * size + i] = GROUND.water;
    }
  }
  if (ground[cell] !== GROUND.open) return null;
  for (const i of shuffle(all.slice()).slice(0, Math.round(size * size * 0.1))) if (ground[i] === GROUND.open && i !== cell) ground[i] = GROUND.house;
  const town = { size, ground, from: { cell, dir }, mirrors: spec.mirrors, prisms: spec.prisms, lanterns: spec.lanterns };

  // Pieces go down one at a time, each where the light already falls, without cutting off an earlier one.
  const pieces = {};
  const order = shuffle([...Array(spec.mirrors).fill('mirror'), ...Array(spec.prisms).fill('prism'), ...Array(spec.bolted).fill('bolted')]);
  const bolted = [];
  for (const what of order) {
    const light = shine(town, pieces);
    let done = false;
    for (const at of shuffle([...light.crossed].filter(i => ground[i] === GROUND.open && !(i in pieces)))) {
      pieces[at] = what === 'prism' ? '^' : pick(PIECES.mirror.turns);
      const now = shine(town, pieces);
      if (now.met.size === Object.keys(pieces).length && now.crossed.size >= Math.min(light.crossed.size, size + 2)) { done = true; if (what === 'bolted') bolted.push(at); break; }
      delete pieces[at];
    }
    if (!done) return null;
  }
  for (const at of bolted) { ground[at] = pieces[at]; delete pieces[at]; }

  const light = shine(town, pieces);
  // Lanterns favour the far end of the light, or the last pieces would have nothing to do.
  const spots = [];
  for (const run of light.runs) {
    let at = run.cell;
    for (let i = 0; i < run.long; i++) {
      at = at < 0 ? cell : beyond(size, at, run.dir);
      if (ground[at] === GROUND.open && !(at in pieces)) spots.push([at, run.at + i + upTo(size)]);
    }
  }
  spots.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const chosen = [];
  for (const [at] of spots) {
    if (chosen.length === spec.lanterns) break;
    // Lanterns side by side look crowded and ask for less thought.
    if (!chosen.includes(at) && !chosen.some(o => [0, 1, 2, 3].some(d => beyond(size, o, d) === at))) chosen.push(at);
  }
  if (chosen.length < spec.lanterns) return null;
  for (const at of chosen) ground[at] = GROUND.lantern;
  for (const i of shuffle(all.slice())) {
    if (ground.filter(g => g === GROUND.house).length >= size * size * 0.2) break;
    if (ground[i] === GROUND.open && !light.crossed.has(i)) ground[i] = GROUND.house;
  }
  return { town, pieces };
}
// Makes one puzzle, pausing after each search so that a page can stay responsive.
// The answers must all need every piece. Cats and houses are put where the unwanted answers go.
function* making(seed, spec) {
  const chance = dice(seed);
  const need = spec.mirrors + spec.prisms;
  let spare = null;
  for (let n = 1; n <= TRIES || !spare; n++) {
    const made = sketch(spec, chance);
    if (!made) continue;
    const { town, pieces } = made;
    const ours = shine(town, pieces).crossed;
    let cats = 0, houses = 0;
    for (;;) {
      const found = solve(town);
      yield n;
      if (found.answers.length === 0) break; // too big to search
      const short = found.answers.filter(a => Object.keys(a).length < need);
      const hard = rate(found);
      if (!found.over && !short.length && found.answers.length <= spec.most && cats === spec.cats) {
        const off = Math.max(spec.hard[0] - hard, hard - spec.hard[1], 0);
        if (!spare || off < spare.off) spare = { ...town, answers: found.answers, hard, tried: found.tried, off, n };
        if (off === 0) return spare;
        break;
      }
      // Find the square that the most unwanted answers cross and ours does not.
      const count = new Map();
      for (const a of short.length ? short : found.answers) for (const i of shine(town, a).crossed)
        if (!ours.has(i) && town.ground[i] === GROUND.open) count.set(i, (count.get(i) || 0) + 1);
      let spots = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i);
      if (!spots.length && cats < spec.cats && !short.length && !found.over) spots = chance.shuffle(town.ground.map((g, i) => (g === GROUND.open && !ours.has(i) ? i : -1)).filter(i => i >= 0));
      if (!spots.length) break;
      if (cats < spec.cats) { town.ground[spots[0]] = GROUND.cat; cats++; }
      else if (houses < spec.size) { town.ground[spots[0]] = GROUND.house; houses++; }
      else break;
    }
  }
  return spare;
}

// ---------------------------------------------------------------- which puzzle

const isDay = text => {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === text;
};
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const weekday = day => new Date(`${day}T00:00:00Z`).getUTCDay();
// A puzzle's id is a date for a daily one, or "road-12".
const roadNumber = id => { const m = /^road-([1-9]\d{0,5})$/.exec(id); return m ? Number(m[1]) : 0; };
const isId = id => typeof id === 'string' && (roadNumber(id) > 0 || isDay(id));
function specFor(id) {
  const n = roadNumber(id);
  if (!n) return SPECS[WEEK[weekday(id)]];
  return SPECS[ROAD[n - 1] ?? ROAD_AFTER[(n - ROAD.length - 1) % ROAD_AFTER.length]];
}
function* makingTown(id) {
  const spec = specFor(id);
  const { size, ground, from, mirrors, prisms, lanterns, answers, hard, tried, n } = yield* making(hash(`lamplighter ${id}`), spec);
  // `mark` tells whether saved pieces still belong to this layout.
  return { id, word: spec.word, size, ground, from, mirrors, prisms, lanterns, answers, hard, tried, n, mark: hash(ground.join('') + from.cell + from.dir + mirrors + prisms) };
}
function makeTown(id) {
  const work = makingTown(id);
  for (;;) { const { value, done } = work.next(); if (done) return value; }
}

// How many days in a row, up to today or yesterday, were solved on the day itself.
function streakOf(days, today) {
  const kept = day => own(days, day) && !days[day].late;
  let day = kept(today) ? today : addDays(today, -1);
  let n = 0;
  while (kept(day)) { n++; day = addDays(day, -1); }
  return n;
}
function bestStreak(days) {
  let best = 0, run = 0, last = '';
  for (const day of Object.keys(days).filter(d => !days[d].late).sort()) {
    run = last && addDays(last, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    last = day;
  }
  return best;
}
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---------------------------------------------------------------- playing

// One puzzle being played. `s` is plain data: pieces on the ground, `hinted` squares that are fixed, `moves` made,
// `secs` spent, and `steps`, each [lanterns lit, moves] when a new best was reached.
class Game {
  constructor(town, s) {
    this.town = town;
    this.s = s ?? { mark: town.mark, pieces: {}, hinted: [], moves: 0, secs: 0, steps: [], done: false };
    this.past = [];
    this.light = shine(town, this.s.pieces);
    // A town can start with lanterns lit, which is not the player's doing.
    if (!s) this.s.steps.push([this.light.lit.size, 0]);
  }
  // Null if the data does not belong to this town.
  static load(town, s) {
    if (!s || typeof s !== 'object' || s.mark !== town.mark || !s.pieces || typeof s.pieces !== 'object' || Array.isArray(s.pieces)) return null;
    const count = { mirror: 0, prism: 0 };
    for (const [cell, mark] of Object.entries(s.pieces)) {
      if (town.ground[cell] !== GROUND.open || !['/', '\\', '^'].includes(mark)) return null;
      count[kindOf(mark)]++;
    }
    if (count.mirror > town.mirrors || count.prism > town.prisms) return null;
    const whole = n => Number.isInteger(n) && n >= 0;
    if (!whole(s.moves) || !Number.isFinite(s.secs) || s.secs < 0) return null;
    if (!Array.isArray(s.hinted) || !s.hinted.every(c => own(s.pieces, c))) return null;
    if (!Array.isArray(s.steps) || !s.steps.every(p => Array.isArray(p) && p.length === 2 && p.every(whole))) return null;
    const game = new Game(town, JSON.parse(JSON.stringify(s)));
    game.s.done = isSolved(town, game.light);
    return game;
  }
  left(kind) {
    const total = kind === 'prism' ? this.town.prisms : this.town.mirrors;
    return total - Object.values(this.s.pieces).filter(m => kindOf(m) === kind).length;
  }
  canStand(cell) { return this.town.ground[cell] === GROUND.open; }
  isFixed(cell) { return this.s.hinted.includes(Number(cell)); }
  // Every change goes through here.
  change(pieces) {
    this.past.push(this.s.pieces);
    this.s.pieces = pieces;
    this.s.moves++;
    this.look();
    return true;
  }
  look() {
    this.light = shine(this.town, this.s.pieces);
    const lit = this.light.lit.size;
    this.s.done = isSolved(this.town, this.light);
    if (lit > (this.s.steps.at(-1)?.[0] ?? -1)) this.s.steps.push([lit, this.s.moves]);
  }
  // A tap: stand a piece, then turn it, then pick it up again. Says what happened, or why nothing did.
  tap(cell, kind) {
    const { pieces } = this.s;
    if (this.s.done) return 'done';
    if (!this.canStand(cell)) return this.town.ground[cell] ?? 'off';
    if (this.isFixed(cell)) return 'fixed';
    if (!own(pieces, cell)) {
      if (!this.left(kind)) return 'none';
      this.change({ ...pieces, [cell]: PIECES[kind].turns[0] });
      return 'put';
    }
    const { turns } = PIECES[kindOf(pieces[cell])];
    const next = turns[turns.indexOf(pieces[cell]) + 1];
    if (!next) { this.take(cell); return 'took'; }
    this.change({ ...pieces, [cell]: next });
    return 'turned';
  }
  put(cell, mark) {
    if (this.s.done || !this.canStand(cell) || own(this.s.pieces, cell) || !this.left(kindOf(mark))) return false;
    return this.change({ ...this.s.pieces, [cell]: mark });
  }
  take(cell) {
    if (this.s.done || !own(this.s.pieces, cell) || this.isFixed(cell)) return false;
    const { [cell]: _, ...rest } = this.s.pieces;
    return this.change(rest);
  }
  move(from, to) {
    if (this.s.done || !own(this.s.pieces, from) || this.isFixed(from) || !this.canStand(to) || own(this.s.pieces, to)) return false;
    const { [from]: mark, ...rest } = this.s.pieces;
    return this.change({ ...rest, [to]: mark });
  }
  clear() {
    const kept = Object.fromEntries(Object.entries(this.s.pieces).filter(([c]) => this.isFixed(c)));
    if (this.s.done || Object.keys(kept).length === Object.keys(this.s.pieces).length) return false;
    return this.change(kept);
  }
  undo() {
    if (this.s.done || !this.past.length) return false;
    this.s.pieces = this.past.pop();
    this.s.moves++;
    this.look();
    return true;
  }
  // Stands one right piece for good, making room for it. Returns its square, or -1.
  hint() {
    const { pieces, hinted } = this.s;
    if (this.s.done) return -1;
    // Of the answers that agree with earlier hints, the one nearest to what the player has.
    const same = a => Object.keys(a).filter(c => pieces[c] === a[c]).length;
    const answer = this.town.answers.filter(a => hinted.every(c => a[c] === pieces[c])).sort((a, b) => same(b) - same(a))[0];
    if (!answer) return -1;
    const order = shine(this.town, answer).met;
    const open = Object.keys(answer).map(Number).filter(c => !hinted.includes(c)).sort((a, b) => order.get(a) - order.get(b));
    const cell = open.find(c => pieces[c] !== answer[c]) ?? open[0];
    if (cell === undefined) return -1;
    const next = { ...pieces };
    delete next[cell];
    const kind = kindOf(answer[cell]);
    const out = Object.keys(next).filter(c => kindOf(next[c]) === kind);
    if (out.length >= (kind === 'prism' ? this.town.prisms : this.town.mirrors)) delete next[out.find(c => answer[c] !== next[c])];
    next[cell] = answer[cell];
    this.change(next);
    // Undoing past a hint would take the piece away again.
    this.past = [];
    hinted.push(cell);
    return cell;
  }
}
