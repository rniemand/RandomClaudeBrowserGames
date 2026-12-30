// Dead Ringer: draws the floors and the village from a seed. No page. Needs shared/random.js.
// A cell is ROCK (blocks everything), FLOOR or POOL (nobody can cross it, but anything can be seen and shot over it).

const ROCK = 0, FLOOR = 1, POOL = 2;
const SIZE = 64;

class Grid {
  constructor(w = SIZE, h = SIZE) {
    this.w = w;
    this.h = h;
    this.cells = new Uint8Array(w * h);
  }
  at(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? ROCK : this.cells[(y | 0) * this.w + (x | 0)];
  }
  set(x, y, v) {
    if (x > 0 && y > 0 && x < this.w - 1 && y < this.h - 1) this.cells[y * this.w + x] = v;
  }
  rect(x0, y0, w, h, v = FLOOR) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, v);
  }
  disc(cx, cy, r, v = FLOOR) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.set(x, y, v);
  }
  // Steps on foot from a spot to every cell. -1 where nobody can walk.
  steps(x, y, limit = Infinity) {
    const far = new Int16Array(this.w * this.h).fill(-1), queue = [Math.floor(y) * this.w + Math.floor(x)];
    far[queue[0]] = 0;
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i], d = far[c] + 1;
      if (d > limit) break;
      for (let k = 0; k < 4; k++) {
        const n = k === 0 ? c - 1 : k === 1 ? c + 1 : k === 2 ? c - this.w : c + this.w;
        if (this.cells[n] === FLOOR && far[n] < 0) { far[n] = d; queue.push(n); }
      }
    }
    return far;
  }
}

// Two cells wide, so that a crowd can follow.
function corridor(grid, a, b, chance) {
  let { x, y } = a;
  const flat = chance.upTo(2);
  const walk = (tx, ty) => {
    while (x !== tx || y !== ty) {
      x += Math.sign(tx - x);
      y += Math.sign(ty - y);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (grid.at(x + i, y + j) === ROCK) grid.set(x + i, y + j, FLOOR);
    }
  };
  if (flat) { walk(b.x, y); walk(b.x, b.y); } else { walk(x, b.y); walk(b.x, b.y); }
}

function roomsPlan(grid, chance, pools, stacks) {
  const rooms = [];
  const big = 15, corner = chance.upTo(4);
  const end = { w: big, h: big, x: corner % 2 ? SIZE - big - 3 : 3, y: corner > 1 ? SIZE - big - 3 : 3 };
  rooms.push(end);
  for (let tries = 0; tries < 400 && rooms.length < 14; tries++) {
    const w = chance.between(7, 12), h = chance.between(7, 12), r = { w, h, x: chance.between(2, SIZE - w - 3), y: chance.between(2, SIZE - h - 3) };
    if (rooms.every(o => r.x > o.x + o.w + 2 || o.x > r.x + r.w + 2 || r.y > o.y + o.h + 2 || o.y > r.y + r.h + 2)) rooms.push(r);
  }
  for (const r of rooms) {
    r.cx = r.x + (r.w >> 1);
    r.cy = r.y + (r.h >> 1);
    grid.rect(r.x, r.y, r.w, r.h);
  }
  // Join each room to the nearest one already joined. The last room gets only one way in.
  const gap = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
  const link = (a, b) => corridor(grid, { x: a.cx, y: a.cy }, { x: b.cx, y: b.cy }, chance);
  const joined = [rooms[1]], left = rooms.slice(2);
  while (left.length) {
    let best = null;
    for (const a of joined) for (const b of left) if (!best || gap(a, b) < best.d) best = { a, b, d: gap(a, b) };
    link(best.a, best.b);
    joined.push(best.b);
    left.splice(left.indexOf(best.b), 1);
  }
  for (let i = 0; i < 4; i++) {
    const a = chance.pick(joined), b = joined.filter(o => o !== a).sort((p, q) => gap(a, p) - gap(a, q))[chance.upTo(3)];
    link(a, b);
  }
  link(joined.slice().sort((p, q) => gap(end, p) - gap(end, q))[0], end);
  for (const r of rooms.slice(1)) {
    const kind = chance.upTo(4);
    if (pools && r.w >= 8 && r.h >= 8 && kind) {
      grid.rect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, POOL);
      // A walk across the middle, one way or both.
      if (kind !== 1) grid.rect(r.x + 2, r.cy, r.w - 4, 2);
      if (kind !== 2) grid.rect(r.cx, r.y + 2, 2, r.h - 4);
    } else if (stacks && r.w >= 8) {
      // Shelves in rows, with a way through the middle and round both ends.
      for (let y = r.y + 2; y < r.y + r.h - 2; y += 3) for (let x = r.x + 2; x < r.x + r.w - 2; x++) if (x !== r.cx && x !== r.cx + 1) grid.set(x, y, ROCK);
    } else if (r.w >= 9 && r.h >= 9) {
      for (const x of [r.x + 2, r.x + r.w - 3]) for (const y of [r.y + 2, r.y + r.h - 3]) grid.set(x, y, ROCK);
    }
  }
  for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) grid.set(end.x + x, end.y + y, ROCK);
  return { rooms, end: { x: end.cx + 0.5, y: end.cy + 0.5, r: 7 } };
}

function cavePlan(grid, chance) {
  const w = grid.w;
  for (let y = 2; y < SIZE - 2; y++) for (let x = 2; x < SIZE - 2; x++) if (chance.fraction() < 0.49) grid.set(x, y, FLOOR);
  for (let pass = 0; pass < 5; pass++) {
    const old = grid.cells.slice();
    for (let y = 2; y < SIZE - 2; y++) for (let x = 2; x < SIZE - 2; x++) {
      let n = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (old[(y + j) * w + x + i] === FLOOR) n++;
      grid.set(x, y, n >= 5 ? FLOOR : ROCK);
    }
  }
  const corner = chance.upTo(4), end = { x: corner % 2 ? SIZE - 12 : 12, y: corner > 1 ? SIZE - 12 : 12, r: 7 };
  grid.disc(end.x, end.y, 8.4);
  corridor(grid, { x: end.x, y: end.y }, { x: SIZE / 2, y: SIZE / 2 }, chance);
  // Clearings on a loose lattice, each joined to the next, so that the cave has no cut-off parts.
  const rooms = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const cx = 8 + i * 15 + chance.upTo(5), cy = 8 + j * 15 + chance.upTo(5);
    if (Math.hypot(cx - end.x, cy - end.y) < 13) continue;
    grid.disc(cx, cy, 3.2 + chance.fraction() * 1.6);
    if (rooms.length) corridor(grid, rooms.at(-1), { x: cx, y: cy }, chance);
    rooms.push({ x: cx, y: cy, cx, cy, w: 7, h: 7 });
  }
  corridor(grid, rooms[rooms.length >> 1], { x: SIZE / 2, y: SIZE / 2 }, chance);
  return { rooms: [{ x: end.x - 7, y: end.y - 7, w: 14, h: 14, cx: end.x, cy: end.y }, ...rooms], end };
}

// A round hall, a ring about it, and chapels outside. The hall opens on the side away from the way in.
function ringPlan(grid, chance) {
  const c = SIZE / 2, rooms = [{ cx: c, cy: c, x: c - 8, y: c - 8, w: 16, h: 16 }];
  grid.disc(c, c, 21);
  grid.disc(c, c, 16.5, ROCK);
  grid.disc(c, c, 9);
  const turn = chance.upTo(4), quarter = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const [ex, ey] = quarter[turn];
  for (let d = 7; d < 18; d++) grid.rect(c + ex * d - 1, c + ey * d - 1, 3, 3);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26, cx = Math.round(c + Math.cos(a) * 26), cy = Math.round(c + Math.sin(a) * 26);
    const size = chance.between(5, 7);
    const r = { cx, cy, x: cx - (size >> 1), y: cy - (size >> 1), w: size, h: size };
    grid.rect(r.x, r.y, size, size);
    corridor(grid, { x: cx, y: cy }, { x: Math.round(c + Math.cos(a) * 19), y: Math.round(c + Math.sin(a) * 19) }, chance);
    rooms.push(r);
    rooms.push({ cx: Math.round(c + Math.cos(a) * 18.5), cy: Math.round(c + Math.sin(a) * 18.5), x: Math.round(c + Math.cos(a) * 18.5) - 2, y: Math.round(c + Math.sin(a) * 18.5) - 2, w: 5, h: 5 });
  }
  return { rooms, end: { x: c + 0.5, y: c + 0.5, r: 8 } };
}

// Platforms over a drop, four by four, joined by bridges. One corner is the boss's, with a single way in.
function bridgesPlan(grid, chance) {
  grid.rect(1, 1, SIZE - 2, SIZE - 2, POOL);
  const corner = chance.pick([0, 3, 12, 15]), rooms = [];
  for (let k = 0; k < 16; k++) {
    const size = k === corner ? 14 : 9 + chance.upTo(2), x = 2 + (k % 4) * 15, y = 2 + (k >> 2) * 15;
    rooms.push({ k, x, y, w: size, h: size, cx: x + (k === corner ? 7 : 5), cy: y + (k === corner ? 7 : 5) });
  }
  const beside = k => [k % 4 ? k - 1 : -1, k % 4 < 3 ? k + 1 : -1, k > 3 ? k - 4 : -1, k < 12 ? k + 4 : -1].filter(n => n >= 0);
  const bridge = (a, b) => {
    const flat = Math.abs(a - b) === 1, p = rooms[Math.min(a, b)], q = rooms[Math.max(a, b)], at = 4 + chance.upTo(2);
    if (flat) grid.rect(p.x + p.w - 1, p.y + at, q.x - p.x - p.w + 2, 3); else grid.rect(p.x + at, p.y + p.h - 1, 3, q.y - p.y - p.h + 2);
  };
  for (const r of rooms) grid.rect(r.x, r.y, r.w, r.h);
  // First a way to every platform, then a few more.
  const joined = [rooms.find(r => r.k !== corner).k], pairs = new Set();
  const join = (a, b) => { const id = `${Math.min(a, b)} ${Math.max(a, b)}`; if (!pairs.has(id)) { pairs.add(id); bridge(a, b); } };
  while (joined.length < 15) {
    const a = chance.pick(joined), next = beside(a).filter(n => n !== corner && !joined.includes(n));
    if (!next.length) continue;
    const b = chance.pick(next);
    join(a, b);
    joined.push(b);
  }
  for (let i = 0; i < 7; i++) { const a = chance.pick(joined); join(a, chance.pick(beside(a).filter(n => n !== corner))); }
  join(corner, chance.pick(beside(corner)));
  const end = rooms[corner];
  for (const r of rooms) if (r !== end) for (const [x, y] of [[1, 1], [r.w - 2, 1], [1, r.h - 2]]) if (chance.fraction() < 0.8) grid.set(r.x + x, r.y + y, ROCK);
  for (const [x, y] of [[11, 2], [2, 11], [11, 11]]) grid.set(end.x + x, end.y + y, ROCK);
  return { rooms: [end, ...rooms.filter(r => r !== end)], end: { x: end.cx + 0.5, y: end.cy + 0.5, r: 7 } };
}

function makeFloor(f, seed) {
  const chance = dice(hash(`dead-ringer ${seed} ${f}`)), grid = new Grid();
  const plan = FLOORS[f].plan;
  const { rooms, end } = plan === 'cave' ? cavePlan(grid, chance) : plan === 'ring' ? ringPlan(grid, chance) : plan === 'bridges' ? bridgesPlan(grid, chance) : roomsPlan(grid, chance, plan === 'pools', plan === 'stacks');
  // Something large stands at the far side of the boss's hall, where it hides nothing from the viewer.
  const relic = { x: Math.floor(end.x) - 4.5, y: Math.floor(end.y) - 4.5 };
  grid.rect(relic.x - 1.5, relic.y - 1.5, 3, 3, ROCK);
  let far = grid.steps(end.x, end.y);
  // Nothing may be left that cannot be reached.
  for (let i = 0; i < grid.cells.length; i++) if (grid.cells[i] === FLOOR && far[i] < 0) grid.cells[i] = ROCK;
  const reach = r => far[r.cy * grid.w + r.cx];
  const free = (r, tries = 40) => {
    for (; tries--;) {
      const x = r.x + chance.upTo(r.w), y = r.y + chance.upTo(r.h);
      if (grid.at(x, y) === FLOOR && far[y * grid.w + x] >= 0) return { x: x + 0.5, y: y + 0.5 };
    }
    return null;
  };
  const others = rooms.slice(1).filter(r => reach(r) >= 0 || free(r));
  others.sort((a, b) => reach(b) - reach(a));
  const first = others[0];
  let start = { x: first.cx + 0.5, y: first.cy + 0.5 };
  if (grid.at(start.x, start.y) !== FLOOR) start = free(first, 400);
  const things = [], taken = [start, end];
  const add = (type, spot, more) => {
    if (!spot || taken.some(t => Math.hypot(t.x - spot.x, t.y - spot.y) < 1.3)) return;
    taken.push(spot);
    things.push({ type, x: spot.x, y: spot.y, ...more });
  };
  const beside = () => {
    for (let i = 0; i < 200; i++) {
      const x = Math.floor(start.x) + chance.between(-3, 3), y = Math.floor(start.y) + chance.between(-3, 3);
      const d = Math.hypot(x + 0.5 - start.x, y + 0.5 - start.y);
      if (d >= 2 && grid.at(x, y) === FLOOR && far[y * grid.w + x] >= 0 && taken.every(t => Math.hypot(t.x - x - 0.5, t.y - y - 0.5) >= 2)) return { x: x + 0.5, y: y + 0.5 };
    }
    return null;
  };
  add('way', beside());
  add('up', beside());
  const keep = others.slice(1);
  const shrines = Object.keys(SHRINES);
  for (const r of chance.shuffle([...keep]).slice(0, 2)) add('shrine', free(r), { shrine: chance.pick(shrines) });
  for (const r of chance.shuffle([...keep]).slice(0, 3)) add('chest', free(r));
  // A small bell, not close to the way in.
  for (const r of chance.shuffle(keep.filter(r => Math.hypot(r.cx - start.x, r.cy - start.y) > 12))) { if (things.some(t => t.type === 'gong')) break; add('gong', free(r)); }
  for (const r of keep) for (let i = chance.upTo(5); i > 0; i--) add('urn', free(r));
  // Torches hang on the rock behind the floor, seen from the viewer: to the north or west of it.
  const torches = [];
  for (const y of chance.shuffle([...Array(grid.h).keys()])) for (const x of chance.shuffle([...Array(grid.w).keys()])) {
    if (grid.at(x, y) !== FLOOR || torches.length > 45) continue;
    const north = grid.at(x, y - 1) === ROCK, west = grid.at(x - 1, y) === ROCK;
    if ((north || west) && torches.every(t => Math.hypot(t.x - x, t.y - y) > 6.5)) torches.push(north ? { x: x + 0.5, y: y + 0.12, a: 0 } : { x: x + 0.12, y: y + 0.5, a: Math.PI / 2 });
  }
  return { grid, relic, rooms: keep, start, end, things, torches, chance, free, floor: f, seed };
}

// Low Tolling: always the same.
// `saved` are the ids of people brought back from below.
function makeVillage(saved = []) {
  const grid = new Grid(30, 30);
  grid.disc(15, 15, 11.5);
  const houses = [{ x: 6, y: 8, w: 4, h: 4, kind: 'smithy' }, { x: 19, y: 7, w: 4, h: 4, kind: 'house' }, { x: 21, y: 15, w: 3, h: 4, kind: 'house' }, { x: 5, y: 16, w: 3, h: 4, kind: 'house' }];
  for (const h of houses) grid.rect(h.x, h.y, h.w, h.h, ROCK);
  grid.rect(11, 3, 8, 2, ROCK);
  const props = [{ kind: 'well', x: 9, y: 14, w: 2, h: 2 }, { kind: 'cart', x: 21, y: 12.5, w: 2, h: 1 }];
  for (const p of props) grid.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, ROCK);
  const things = [
    { type: 'person', id: 'hobb', x: 10.8, y: 11.4 }, { type: 'person', id: 'nell', x: 18.7, y: 11.9 }, { type: 'person', id: 'maud', x: 12.4, y: 6.8 },
    { type: 'down', x: 15, y: 6.4 }, { type: 'way', x: 19.5, y: 17.5 }, { type: 'stash', x: 11.5, y: 17.4 }, { type: 'fire', x: 15, y: 13.5 },
    ...saved.map(id => ({ type: 'person', id, x: LOST[id].x, y: LOST[id].y })),
  ];
  return { grid, houses, props, start: { x: 15, y: 16.5 }, end: null, things, torches: [], floor: -1, seed: 0 };
}
