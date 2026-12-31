// The ten buildings of Rubble and Squeak, piece by piece. No page or drawing code. Load it after random.js and before sim.js.
//
// A plan is a list of slots: which kind of piece goes where, and which slots must be filled before it. Everything is measured in U,
// the height of a brick, and turned into metres at the end. The front of a building is its +z side.

const U = 0.3;

// Width, height and depth in U, how much of your arms it takes up, and what it is called.
// `ghostly` pieces do not stop anybody: one walks through a door and past a sign.
const SHAPES = {
  brick: { size: [2, 1, 1], load: 1, name: 'brick' },
  half: { size: [1, 1, 1], load: 1, name: 'half brick' },
  beam: { size: [5, 1, 1], load: 2, name: 'beam' },
  longbeam: { size: [6, 1, 1], load: 2, name: 'long beam' },
  tile: { size: [2, 0.35, 2.5], load: 1, name: 'roof tile' },
  ridge: { size: [2, 0.7, 1.3], load: 1, name: 'ridge tile' },
  stick: { size: [2, 0.4, 10], load: 2, name: 'lolly stick' },
  window: { size: [3, 3, 1], load: 2, name: 'window' },
  door: { size: [3, 4, 1], load: 3, name: 'door', ghostly: true },
  rounddoor: { size: [4, 5, 1.3], load: 3, name: 'round door', ghostly: true },
  thimble: { size: [2, 2.4, 2], load: 2, name: 'thimble' },
  acorn: { size: [9, 4, 9], load: 4, name: 'acorn cap' },
  smallacorn: { size: [8.4, 3.8, 8.4], load: 4, name: 'acorn cap' },
  feather: { size: [2.4, 9, 0.4], load: 2, name: 'feather', ghostly: true },
  button: { size: [2.6, 2.6, 0.5], load: 2, name: 'button', ghostly: true },
  stamp: { size: [3.2, 3.8, 0.2], load: 2, name: 'postage stamp', ghostly: true },
  reel: { size: [3, 3.4, 3], load: 3, name: 'cotton reel' },
  bell: { size: [2.2, 2.4, 2.2], load: 2, name: 'jingle bell' },
  watch: { size: [4, 4, 1], load: 3, name: 'lost watch' },
  umbrella: { size: [19, 9, 19], load: 4, name: 'paper umbrella', ghostly: true },
  shoe: { size: [3.4, 3.6, 0.5], load: 2, name: 'lucky charm', ghostly: true },
  flag: { size: [3.4, 7, 0.3], load: 2, name: 'cocktail flag', ghostly: true },
};

class Plan {
  constructor() {
    this.kinds = [];
    this.slots = [];
    this.stage = 0;
  }
  kind(shape, role) {
    let k = this.kinds.findIndex(q => q.shape === shape && q.role === role);
    if (k < 0) k = this.kinds.push({ shape, role, size: SHAPES[shape].size.map(v => v * U), load: SHAPES[shape].load }) - 1;
    return k;
  }
  // x, z: the middle. y: the underside. `needs` names slots that come first. Without it, the slots right underneath do.
  add(shape, role, x, y, z, { ry = 0, rx = 0, needs = null, middle = false } = {}) {
    const k = this.kind(shape, role), h = SHAPES[shape].size[1];
    return this.slots.push({ k, x: x * U, y: (middle ? y : y + h / 2) * U, z: z * U, ry, rx, stage: this.stage, needs, under: !needs }) - 1;
  }
  // Everything so far must stand before what comes next.
  next() { this.stage++; }

  // Four walls in running bond. `colour(x, y, z)` gives the role of a cell, or null for none.
  // An opening is { side: 'f' | 'b' | 'l' | 'r', at, y, w, h, shape, role, top }, `at` counting cells along the wall. `top` is the beam over it.
  walls({ W, D, H, y0 = 0, colour = () => 'main', openings = [] }) {
    const runs = { f: [W, i => [i, D - 1]], b: [W, i => [i, 0]], l: [D, i => [0, i]], r: [D, i => [W - 1, i]] };
    for (let y = 0; y < H; y++) for (const side of ['f', 'b', 'l', 'r']) {
      const [n, cell] = runs[side], along = side === 'f' || side === 'b', inset = along === (y % 2 === 0) ? 0 : 1;
      const place = (from, w, shape, role, up = 0) => {
        const [x, z] = cell(from), mid = (w - 1) / 2;
        return this.add(shape, role, x + 0.5 - W / 2 + (along ? mid : 0), y0 + y + up, z + 0.5 - D / 2 + (along ? 0 : mid), { ry: { f: 0, b: Math.PI, l: -Math.PI / 2, r: Math.PI / 2 }[side] });
      };
      const at = (i, h) => { const [x, z] = cell(i); return [x, h, z]; }, taken = new Set();
      // Two beams in one place, or one round a corner, is a mistake in a plan.
      const claim = i => { if (taken.has(i) || i < inset || i >= n - inset) throw new Error(`Openings clash on side ${side} at ${i}, ${y}`); taken.add(i); mine[i] = null; };
      const mine = Array.from({ length: n }, (_, i) => i < inset || i >= n - inset ? null : colour(...at(i, y)));
      for (const o of openings) {
        if (o.side !== side) continue;
        if (y >= o.y && y < o.y + o.h) {
          for (let i = o.at; i < o.at + o.w; i++) claim(i);
          if (y === o.y && o.shape) place(o.at, o.w, o.shape, o.role);
        }
        if (y === o.y + o.h && o.top) {
          const w = o.w + 2;
          for (let i = o.at - 1; i < o.at + o.w + 1; i++) claim(i);
          place(o.at - 1, w, w === 5 ? 'beam' : 'longbeam', o.top);
        }
      }
      for (let i = 0; i < n;) {
        const role = mine[i];
        if (!role) { i++; continue; }
        const two = (i - inset) % 2 === 0 && mine[i + 1] === role;
        place(i, two ? 2 : 1, two ? 'brick' : 'half', role);
        i += two ? 2 : 1;
      }
    }
  }
  // Stepped triangles on the left and right walls, up to the ridge.
  gables({ W, D, H, role = 'main', skip = () => false }) {
    for (let i = 0; i < D / 2; i++) for (const x of [0.5 - W / 2, W / 2 - 0.5]) {
      const ry = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      for (let z = i; z < D - i;) {
        // Every other course starts with a half, so the joints do not line up.
        const w = i % 2 && z === i || D - i - z === 1 ? 1 : 2;
        if (!skip(x + W / 2 - 0.5, z) && !skip(x + W / 2 - 0.5, z + w - 1)) this.add(w === 2 ? 'brick' : 'half', role, x, H + i, z + w / 2 - D / 2, { ry });
        z += w;
      }
    }
  }
  // Tiles from the eaves up, on both sides, then the ridge.
  roof({ W, D, H }) {
    const out = 1.1, long = (D / 2 + out) * Math.SQRT2, rows = Math.round(long / 2.2), step = long / rows, across = W / 2 + 1, last = [];
    for (const side of [1, -1]) for (let i = 0; i < across; i++) {
      let below = null;
      for (let r = 0; r < rows; r++) {
        const s = (r + 0.5) * step / Math.SQRT2, z = D / 2 + out - s, y = H + 1 - out + s, lift = 0.3 / Math.SQRT2;
        below = this.add('tile', 'roof', (i * 2 + 1 - across) * side, y + lift, (z + lift) * side, { ry: side < 0 ? Math.PI : 0, rx: Math.PI / 4 - 0.07, middle: true, needs: below === null ? [] : [below] });
      }
      last.push(below);
    }
    for (let i = 0; i < across; i++) this.add('ridge', 'roof', i * 2 + 1 - across, H + D / 2 + 1.05, 0, { needs: [last[i], last[across + (across - 1 - i)]] });
  }
  // One round course of `n` bricks.
  ring({ n, y, x = 0, z = 0, role = 'main', gap = false, turn = 0 }) {
    const a = Math.PI * 2 / n, r = Plan.radius(n);
    const at = (angle, shape) => this.add(shape, role, x + Math.sin(angle) * r, y, z + Math.cos(angle) * r, { ry: angle });
    for (let i = 0; i < n; i++) {
      const angle = (i + (y % 2 ? 0.5 : 0)) * a + turn, off = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
      // The doorway is two bricks wide, with halves beside it on every other course.
      if (gap && off < a * 1.2) { if (off > a * 0.8) at(Math.sign(Math.sin(angle)) * a * 1.25, 'half'); } else at(angle, 'brick');
    }
  }
  static radius(n) { return n * 2.03 / (Math.PI * 2); }
  // Lolly sticks laid across, for a flat roof. They are 10 long, so the building is 10 deep.
  deck({ W, y }) {
    for (let i = 0; i < W / 2; i++) this.add('stick', 'stick', i * 2 + 1 - W / 2, y, 0, { needs: [] });
  }

  // Works out what lies under what, in metres.
  finish(meta) {
    const boxes = this.slots.map(s => ({ s, size: this.kinds[s.k].size })), bottoms = new Map(), key = v => Math.round(v * 100);
    boxes.forEach((b, i) => { const t = key(b.s.y + b.size[1] / 2); (bottoms.get(t) ?? bottoms.set(t, []).get(t)).push(i); });
    for (const { s, size } of boxes) {
      if (!s.under) { delete s.under; continue; }
      delete s.under;
      s.needs = [];
      const low = key(s.y - size[1] / 2);
      if (low <= 1) continue;
      for (const near of [low - 1, low, low + 1]) for (const i of bottoms.get(near) ?? []) {
        const o = boxes[i], c = Math.cos(o.s.ry), n = Math.sin(o.s.ry), sc = Math.cos(s.ry), sn = Math.sin(s.ry);
        if (o.s === s || Math.hypot(o.s.x - s.x, o.s.z - s.z) > (size[0] + o.size[0] + size[2] + o.size[2]) / 2) continue;
        let over = false;
        for (let a = -4; a <= 4 && !over; a++) for (let b = -1; b <= 1; b++) {
          const lx = a / 4.4 * size[0] / 2, lz = b / 1.3 * size[2] / 2, dx = s.x + lx * sc + lz * sn - o.s.x, dz = s.z - lx * sn + lz * sc - o.s.z;
          if (Math.abs(dx * c - dz * n) < o.size[0] / 2 && Math.abs(dx * n + dz * c) < o.size[2] / 2) { over = true; break; }
        }
        if (over) s.needs.push(i);
      }
    }
    this.stages = this.stage + 1;
    return Object.assign(this, meta);
  }
}

const corners = (W, D, every = 2) => (x, y, z) => ((x < 2 || x >= W - 2) && (z === 0 || z === D - 1) || (z < 2 || z >= D - 2) && (x === 0 || x === W - 1)) && Math.floor(y / every) % 2 === 0;

const PLANS = {
  well() {
    const p = new Plan();
    for (let y = 0; y < 4; y++) p.ring({ n: 12, y, role: y === 3 ? 'trim' : 'main' });
    p.next();
    for (const side of [1, -1]) for (let i = 0; i < 4; i++) {
      const low = p.add('tile', 'roof', (i * 2 - 3) * side, 9.2, 2.7 * side, { ry: side < 0 ? Math.PI : 0, rx: 0.62, middle: true, needs: [] });
      p.add('tile', 'roof', (i * 2 - 3) * side, 10.6, 0.78 * side, { ry: side < 0 ? Math.PI : 0, rx: 0.62, middle: true, needs: [low] });
    }
    p.next();
    p.add('thimble', 'metal', 0, 5.2, 0, { needs: [] });
    return p.finish({ frame: 'well' });
  },
  cottage() {
    const p = new Plan(), W = 16, D = 10, H = 8, edge = corners(W, D);
    p.walls({ W, D, H, colour: (x, y, z) => edge(x, y, z) ? 'trim' : 'main', openings: [
      { side: 'f', at: 7, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'trim' }, { side: 'f', at: 2, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'f', at: 11, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' }, { side: 'b', at: 6, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
    ] });
    p.next();
    p.gables({ W, D, H });
    p.next();
    p.roof({ W, D, H });
    p.next();
    p.add('thimble', 'metal', 5, H + D / 2 + 1.3, 0, { needs: [] });
    return p.finish({ frame: 'gable', W, D, H });
  },
  stables() {
    const p = new Plan(), W = 20, D = 10, H = 6;
    p.walls({ W, D, H, colour: (x, y, z) => y === 0 ? 'trim' : z === D - 1 && x % 6 === 0 ? 'trim' : 'main', openings: [
      ...[2, 8, 14].map(at => ({ side: 'f', at, y: 0, w: 4, h: 4, top: 'trim' })), { side: 'l', at: 3, y: 1, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'r', at: 4, y: 1, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
    ] });
    p.next();
    p.gables({ W, D, H, role: 'trim' });
    p.next();
    p.roof({ W, D, H });
    p.next();
    p.add('shoe', 'metal', 0, H + 1.2, D / 2 + 1.9, { needs: [] });
    return p.finish({ frame: 'gable', W, D, H });
  },
  dairy() {
    const p = new Plan(), W = 14, D = 12, H = 9;
    // Its narrow side is the front, see `turn`.
    p.walls({ W, D, H, colour: (x, y) => y % 3 === 2 ? 'band' : 'main', openings: [
      { side: 'r', at: 7, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'trim' }, { side: 'r', at: 2, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'f', at: 3, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' }, { side: 'f', at: 9, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'b', at: 6, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
    ] });
    p.next();
    p.gables({ W, D, H, role: 'band' });
    p.next();
    p.roof({ W, D, H });
    p.next();
    p.add('button', 'sign', W / 2 + 0.3, H, 0, { ry: Math.PI / 2, needs: [] });
    p.add('thimble', 'metal', -4, H + D / 2 + 1.3, 0, { needs: [] });
    return p.finish({ frame: 'gable', W, D, H, turn: -Math.PI / 2 });
  },
  windmill() {
    const p = new Plan(), counts = [16, 16, 16, 16, 16, 16, 16, 15, 15, 14, 14, 14, 13, 13, 13, 13];
    p.add('rounddoor', 'door', 0, 0, Plan.radius(16));
    counts.forEach((n, y) => p.ring({ n, y, gap: y < 5, role: y === 0 || y === 8 || y === 15 ? 'band' : 'main' }));
    p.next();
    const cap = p.add('acorn', 'cap', 0, 16, 0, { needs: [] });
    p.next();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      p.add('feather', 'sail', Math.sin(a) * 5.2, 14.6 + Math.cos(a) * 5.2, 5.6, { needs: [cap], middle: true });
      p.slots.at(-1).spin = a;
    }
    return p.finish({ frame: 'round', R: Plan.radius(13) - 1, H: 16, hub: [0, 14.6 * U, 5.6 * U] });
  },
  post() {
    const p = new Plan(), W = 14, D = 10, H = 14;
    p.walls({ W, D, H, colour: (x, y) => y === 7 || y === 0 ? 'trim' : 'main', openings: [
      { side: 'f', at: 9, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'trim' }, { side: 'f', at: 3, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      ...[2, 9].map(at => ({ side: 'f', at, y: 9, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' })),
      { side: 'l', at: 4, y: 9, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' }, { side: 'r', at: 3, y: 9, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
    ] });
    p.next();
    p.deck({ W, y: H });
    p.next();
    p.walls({ W, D, H: 1, y0: H + 0.4, colour: () => 'trim' });
    p.walls({ W, D, H: 1, y0: H + 1.4, colour: (x, y, z) => (x + z) % 3 ? null : 'main' });
    p.next();
    p.add('stamp', 'stamp', 0.2, 8.6, D / 2 + 0.2, { needs: [] });
    return p.finish({ frame: 'flat', W, D, H });
  },
  school() {
    const p = new Plan(), W = 24, D = 10, H = 8, edge = corners(W, D, 1);
    p.walls({ W, D, H, colour: (x, y, z) => y === 1 || edge(x, y, z) ? 'trim' : 'main', openings: [
      { side: 'f', at: 10, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'band' }, ...[2, 6, 15, 19].map(at => ({ side: 'f', at, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: at === 6 || at === 15 ? null : 'band' })),
      { side: 'l', at: 3, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'band' }, { side: 'r', at: 4, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'band' },
      ...[4, 14].map(at => ({ side: 'b', at, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'band' })),
    ] });
    p.next();
    p.gables({ W, D, H });
    p.next();
    p.roof({ W, D, H });
    p.next();
    const reel = p.add('reel', 'reel', 0, H + D / 2 + 1.4, 0, { needs: [] });
    p.add('bell', 'gold', 0, H + D / 2 + 4.8, 0, { needs: [reel] });
    return p.finish({ frame: 'gable', W, D, H });
  },
  bandstand() {
    const p = new Plan(), n = 24, r = Plan.radius(n) - 0.2;
    p.ring({ n, y: 0, role: 'main' });
    p.ring({ n, y: 1, role: 'band' });
    p.next();
    for (let i = 0; i < 8; i++) for (let y = 0; y < 8; y++) {
      const a = (i + 0.5) * Math.PI / 4;
      p.add('half', y % 2 ? 'main' : 'trim', Math.sin(a) * r, 2 + y, Math.cos(a) * r, { ry: a });
    }
    p.next();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, c = r * Math.cos(Math.PI / 8);
      p.add('longbeam', 'trim', Math.sin(a) * c, 10, Math.cos(a) * c, { ry: a, needs: [] });
    }
    p.next();
    p.add('umbrella', 'paper', 0, 10.4, 0, { needs: [] });
    return p.finish({ frame: 'none', H: 11, R: r });
  },
  clock() {
    const p = new Plan(), W = 10, D = 10, H = 26, edge = corners(W, D, 2);
    p.walls({ W, D, H, colour: (x, y, z) => y % 9 === 8 ? 'band' : edge(x, y, z) ? 'trim' : 'main', openings: [
      { side: 'f', at: 3, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'trim' }, { side: 'f', at: 3, y: 10, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'f', at: 3, y: 19, w: 4, h: 4, shape: 'watch', role: 'watch', top: 'trim' },
      ...['l', 'r', 'b'].map(side => ({ side, at: 3, y: 19, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' })),
    ] });
    p.next();
    p.deck({ W, y: H });
    p.next();
    for (let i = 0; i < 4; i++) {
      p.walls({ W: W - 2 * i - 2, D: D - 2 * i - 2, H: 1, y0: H + 0.4 + i, colour: () => i % 2 ? 'band' : 'trim' });
      p.next();
    }
    p.add('bell', 'gold', 0, H + 4.4, 0, { needs: [] });
    return p.finish({ frame: 'flat', W, D, H });
  },
  hall() {
    const p = new Plan(), W = 24, D = 14, H = 10, n = 12, tx = W / 2 - 0.5, tz = D / 2 - 0.5, clear = Plan.radius(n) + 0.35;
    const inTower = (x, z) => z > D / 2 && Math.hypot(Math.abs(x + 0.5 - W / 2) - tx, z + 0.5 - D / 2 - tz) < clear;
    for (const s of [-1, 1]) for (let y = 0; y < 14; y++) p.ring({ n, y, x: s * tx, z: tz, role: y === 6 || y === 13 ? 'band' : 'tower' });
    p.walls({ W, D, H, colour: (x, y, z) => inTower(x, z) ? null : y === 6 || y === 0 ? 'band' : 'main', openings: [
      { side: 'f', at: 10, y: 0, w: 3, h: 4, shape: 'door', role: 'door', top: 'trim' }, { side: 'f', at: 5, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
      { side: 'f', at: 15, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' }, ...[4, 10, 16].map(at => ({ side: 'b', at, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' })),
      { side: 'l', at: 4, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' }, { side: 'r', at: 4, y: 2, w: 3, h: 3, shape: 'window', role: 'glass', top: 'trim' },
    ] });
    p.next();
    p.gables({ W, D, H, skip: inTower });
    p.next();
    p.roof({ W: W - 2, D, H });
    p.next();
    for (const s of [-1, 1]) p.add('smallacorn', 'cap', s * tx, 14, tz, { needs: [] });
    p.next();
    p.add('flag', 'flag', 0, H + D / 2 + 1.4, 0, { needs: [] });
    return p.finish({ frame: 'gable', W, D, H });
  },
};
