// The rules of Dust Bunnies: moons, dust, bunnies, helpers, upgrades and saves. No drawing, page or sound.
// Points are [x, y, z] arrays. A place on a moon is a direction of length 1 from its middle.
// step() adds to `events`, which main.js turns into pictures and sound.

// tough: how hard the dust is to sweep. pay: coins for one unit of dust. look: which surface world.js paints underneath.
const MOONS = [
  { id: 'cookie', name: 'Cookie', r: 7, gap: 0.27, tough: 1, pay: 1, bins: 1, look: 0, colors: [0xe0a458, 0x4a2512, 0xf2c987] },
  { id: 'cheese', name: 'Cheese', r: 9, gap: 0.28, tough: 1.5, pay: 1.9, bins: 1, look: 1, colors: [0xffc72e, 0xd98a00, 0xffe48a] },
  { id: 'melon', name: 'Watermelon', r: 11, gap: 0.3, tough: 2.2, pay: 3.6, bins: 2, look: 2, colors: [0x2f9e44, 0x0f5c2e, 0x9be36b] },
  { id: 'ball', name: 'Beach ball', r: 13, gap: 0.32, tough: 3.2, pay: 6.8, bins: 2, look: 3, colors: [0xff4d5e, 0xffffff, 0x2aa9f2] },
  { id: 'crystal', name: 'Crystal', r: 15, gap: 0.33, tough: 4.6, pay: 12.5, bins: 3, look: 4, colors: [0x9a4dff, 0x35e0e0, 0xff8ae2] },
  { id: 'egg', name: 'Easter egg', r: 17, gap: 0.35, tough: 6.6, pay: 23, bins: 3, look: 5, colors: [0xff8fc0, 0xfff04d, 0x59d8a1] },
  { id: 'disco', name: 'Disco ball', r: 19, gap: 0.36, tough: 9.5, pay: 42, bins: 4, look: 6, colors: [0xbfd0ff, 0xff5ad1, 0x4df0ff] },
];
// After the last moon these come round and round.
const MORE = [
  { id: 'mint', name: 'Mint cookie', look: 0, colors: [0x8fe3b8, 0x3b2417, 0xc9f7dd] },
  { id: 'blue', name: 'Blue cheese', look: 1, colors: [0xcfe2ff, 0x3f6fd1, 0xffffff] },
  { id: 'lava', name: 'Lava melon', look: 2, colors: [0x5a1a1a, 0xff5a1f, 0xffc23d] },
  { id: 'mintball', name: 'Peppermint', look: 3, colors: [0xffffff, 0xe8354a, 0xffffff] },
  { id: 'ruby', name: 'Ruby', look: 4, colors: [0xe0244f, 0xff9a3d, 0xffb3c7] },
  { id: 'choc', name: 'Chocolate egg', look: 5, colors: [0x7a4322, 0xffd9a0, 0xc97a3d] },
  { id: 'gold', name: 'Golden disco ball', look: 6, colors: [0xffd257, 0xff8a1f, 0xfff3b0] },
];
const moonAt = i => (i < MOONS.length ? MOONS[i] : { ...MOONS[MOONS.length - 1], r: 15, gap: 0.33, bins: 3, ...MORE[(i - MOONS.length) % MORE.length] });

// Two are buried on each of the first seven moons, in this order. Ids are stored, so never rename them.
const HATS = [
  { id: 'chef', name: 'Chef hat' }, { id: 'bow', name: 'Big bow' },
  { id: 'cap', name: 'Propeller cap' }, { id: 'mouse', name: 'Mouse friend' },
  { id: 'straw', name: 'Sun hat' }, { id: 'pineapple', name: 'Pineapple' },
  { id: 'snorkel', name: 'Snorkel' }, { id: 'duck', name: 'Rubber duck' },
  { id: 'wizard', name: 'Wizard hat' }, { id: 'unicorn', name: 'Unicorn horn' },
  { id: 'chick', name: 'Hatching chick' }, { id: 'flowers', name: 'Flower crown' },
  { id: 'party', name: 'Party hat' }, { id: 'crown', name: 'Moon crown' },
];
const FURS = [0xffffff, 0xf4b183, 0x9b6b4a, 0x5d6476, 0xff9ecb, 0x8fd3ff, 0xb79bff, 0x9be36b];

// wide: how far the brush reaches to each side. power: dust a second at tough 1.
const TOOLS = [
  { name: 'Feather duster', wide: 0.55, power: 4 },
  { name: 'Dustpan brush', wide: 0.66, power: 5 },
  { name: 'Broom', wide: 0.78, power: 6.5 },
  { name: 'Mega broom', wide: 0.9, power: 8.5 },
  { name: 'Vacuum cleaner', wide: 1.03, power: 11 },
  { name: 'Turbo vacuum', wide: 1.17, power: 14 },
  { name: 'Sweeper scooter', wide: 1.32, power: 18 },
  { name: 'Dust tractor', wide: 1.5, power: 23 },
  { name: 'Moon muncher', wide: 1.7, power: 30 },
  { name: 'Whopper chopper', wide: 1.95, power: 40 },
];
const UPS = {
  tool: { name: 'Tool', costs: [40, 180, 750, 2600, 8000, 24000, 68000, 140000, 300000] },
  boots: { name: 'Boots', about: 'Run faster and stomp wider', costs: [30, 140, 560, 2000, 6500, 20000, 56000, 150000] },
  bag: { name: 'Bag', about: 'Carry more dust', costs: [20, 90, 350, 1300, 4200, 13000, 38000, 100000] },
  kits: { name: 'Little helpers', about: 'Another baby bunny sweeps with you', costs: [120, 900, 6000, 32000, 130000] },
  treats: { name: 'Carrots', about: 'Helpers sweep faster and wider', costs: [300, 2200, 13000, 60000, 200000] },
  stars: { name: 'Star catcher', about: 'More shooting stars, and longer zoomies', costs: [400, 7000, 90000] },
};
const DONE = 0.95; // Sweep this much and the rest blows away by itself.
const HOP = { up: 5.4, fall: 9 };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, m, b, n) => [a[0] * m + b[0] * n, a[1] * m + b[1] * n, a[2] * m + b[2] * n];
const unit = a => mix(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1), a, 0);
// The part of `a` that lies along the ground at `p`, of length 1.
const along = (a, p) => {
  const t = mix(a, 1, p, -dot(a, p));
  if (Math.hypot(t[0], t[1], t[2]) > 1e-6) return unit(t);
  return unit(cross(p, Math.abs(p[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
};
const anywhere = chance => {
  const y = chance() * 2 - 1, a = chance() * Math.PI * 2, s = Math.sqrt(1 - y * y);
  return [Math.cos(a) * s, y, Math.sin(a) * s];
};

// A ball of triangles whose corners hold the dust. The same moon always comes out the same, as saves depend on it.
class Moon {
  constructor(index) {
    this.index = index;
    Object.assign(this, moonAt(index));
    const chance = dice(hash(`dust-bunnies ${index}`)).fraction;
    this.build();
    this.start = [0, 1, 0];
    this.binAt = [unit([0.35, 1, -0.2 - 1 / this.r])];
    // Each next bin is the best of some tries, far from the others.
    while (this.binAt.length < this.bins) {
      let best = null, score = 9;
      for (let i = 0; i < 40; i++) {
        const d = anywhere(chance), s = Math.max(...this.binAt.map(b => dot(b, d)));
        if (s < score) [best, score] = [d, s];
      }
      this.binAt.push(best);
    }
    this.craters = [];
    for (let i = 0; i < 400 && this.craters.length < this.r * 1.5; i++) {
      const c = { at: anywhere(chance), wide: 1.3 + chance() * this.r * 0.2 };
      c.deep = c.wide * 0.2;
      const free = (d, wide) => this.apart(d, c.at) > c.wide * 1.35 + wide;
      if (free(this.start, 1) && this.binAt.every(b => free(b, 2)) && this.craters.every(o => free(o.at, o.wide * 1.35))) this.craters.push(c);
    }
    this.chests = [];
    while (this.chests.length < 2) {
      const d = anywhere(chance);
      if ([this.start, ...this.binAt, ...this.chests].every(o => this.apart(d, o) > this.r * 0.75)) this.chests.push(d);
    }
    const n = this.count;
    this.ground = new Float32Array(n);
    this.dust = new Float32Array(n);
    const waves = Array.from({ length: 5 }, () => ({ d: anywhere(chance), f: (0.7 + chance()) * this.r * 0.45, o: chance() * 6 }));
    for (let i = 0; i < n; i++) {
      const p = this.cell(i);
      this.ground[i] = this.height(p);
      let w = 0;
      for (const { d, f, o } of waves) w += Math.sin(dot(p, d) * f + o);
      const near = Math.min(...this.binAt.map(b => this.apart(p, b)));
      this.dust[i] = near < 1.7 ? 0 : 1 + w * 0.07 + Math.min(0.35, Math.max(0, -this.ground[i]) * 0.5);
    }
    this.area = (4 * Math.PI * this.r * this.r) / n;
    this.full = this.left = this.dust.reduce((a, b) => a + b, 0);
    this.fresh = true; // The dust changed since it was last drawn.
  }
  build() {
    const t = (1 + Math.sqrt(5)) / 2;
    const corners = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
    const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const k = Math.round((1.1 * this.r) / this.gap);
    const list = [], index = [], known = new Map();
    const corner = p => {
      const key = p.map(v => Math.round(v * 1e4)).join();
      if (!known.has(key)) {
        known.set(key, list.length / 3);
        list.push(...p);
      }
      return known.get(key);
    };
    for (const [a, b, c] of faces) {
      const rows = [];
      for (let i = 0; i <= k; i++) {
        rows.push([]);
        for (let j = 0; j <= i; j++) {
          const p = [0, 1, 2].map(x => (corners[a][x] * (k - i) + corners[b][x] * (i - j) + corners[c][x] * j) / k);
          rows[i].push(corner(unit(p)));
        }
      }
      for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) {
        index.push(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]);
        if (j < i) index.push(rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]);
      }
    }
    this.points = new Float32Array(list);
    this.index3 = index;
    this.count = list.length / 3;
    // Boxes, to find the cells near a place quickly.
    this.box = 1.2 / this.r;
    this.side = Math.ceil(2 / this.box) + 1;
    const where = i => this.boxOf(this.points[i * 3]) + this.side * (this.boxOf(this.points[i * 3 + 1]) + this.side * this.boxOf(this.points[i * 3 + 2]));
    this.first = new Uint32Array(this.side ** 3 + 1);
    for (let i = 0; i < this.count; i++) this.first[where(i) + 1]++;
    for (let i = 1; i < this.first.length; i++) this.first[i] += this.first[i - 1];
    const next = this.first.slice();
    this.inBox = new Uint32Array(this.count);
    for (let i = 0; i < this.count; i++) this.inBox[next[where(i)]++] = i;
  }
  boxOf(v) { return Math.min(this.side - 1, Math.max(0, Math.floor((v + 1) / this.box))); }
  cell(i) { return [this.points[i * 3], this.points[i * 3 + 1], this.points[i * 3 + 2]]; }
  apart(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * this.r; }
  get swept() { return 1 - this.left / this.full; }
  height(p) {
    let h = 0;
    for (const { at, wide, deep } of this.craters) {
      const x = this.apart(p, at) / wide;
      if (x < 1) h -= deep * (1 - x * x) - deep * 0.35 * x ** 6;
      else if (x < 1.35) h += deep * 0.35 * (1 - (x - 1) / 0.35) ** 2;
    }
    return h;
  }
  // Calls each(i) for the cells within `wide` of a place.
  near(p, wide, each) {
    const reach = wide / this.r, r2 = reach * reach, { points } = this;
    const [x0, y0, z0] = p.map(v => this.boxOf(v - reach)), [x1, y1, z1] = p.map(v => this.boxOf(v + reach));
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const b = x + this.side * (y + this.side * z);
      for (let n = this.first[b]; n < this.first[b + 1]; n++) {
        const i = this.inBox[n];
        if ((points[i * 3] - p[0]) ** 2 + (points[i * 3 + 1] - p[1]) ** 2 + (points[i * 3 + 2] - p[2]) ** 2 <= r2) each(i);
      }
    }
  }
  // Takes up to `depth` of dust from every cell near `p`, and at most `room` in all. Returns how much came off.
  sweep(p, wide, depth, room = Infinity) {
    let got = 0;
    const most = room / this.area;
    this.near(p, wide, i => {
      const had = this.dust[i];
      if (!had || got >= most) return;
      let off = Math.min(had, depth, most - got);
      if (had - off < 0.06) off = had;
      this.dust[i] = had - off;
      got += off;
    });
    if (got) {
      this.left = Math.max(0, this.left - got);
      this.fresh = true;
    }
    return got * this.area;
  }
  // How deep the dust is around a place.
  depth(p, wide = 0.7) {
    let sum = 0, n = 0;
    this.near(p, wide, i => { sum += this.dust[i]; n++; });
    return n ? sum / n : 0;
  }
  // The nearest dusty place, rather ahead than behind. `loose` above 0 makes the choice less exact.
  nextDust(p, ahead = null, loose = 0, chance = Math.random) {
    let best = -1, score = -9;
    const { points, dust } = this, step = loose ? 1 + Math.floor(chance() * 5) : 1;
    const [ax, ay, az] = ahead ? mix(p, 1, ahead, 1.2 / this.r) : p;
    for (let i = loose ? Math.floor(chance() * step) : 0; i < this.count; i += step) {
      if (dust[i] < 0.12) continue;
      const s = points[i * 3] * ax + points[i * 3 + 1] * ay + points[i * 3 + 2] * az;
      if (s > score) [best, score] = [i, s];
    }
    return best < 0 ? (loose ? this.nextDust(p) : null) : this.cell(best);
  }
}

const whole = (v, low, high, other = low) => (Number.isInteger(v) && v >= low && v <= high ? v : other);

class Sim {
  // `stored` is a save, which may be old, damaged or empty: every value is checked.
  constructor(stored = {}, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.coins = Number.isFinite(stored.coins) && stored.coins >= 0 ? stored.coins : 0;
    this.time = Number.isFinite(stored.time) && stored.time >= 0 ? stored.time : 0;
    this.ups = {};
    for (const id in UPS) this.ups[id] = whole(stored.ups?.[id], 0, UPS[id].costs.length);
    this.hats = HATS.map(h => h.id).filter(id => Array.isArray(stored.hats) && stored.hats.includes(id));
    this.looks = [0, 1].map(i => {
      const l = Array.isArray(stored.looks) ? stored.looks[i] : null;
      return { fur: whole(l?.fur, 0, FURS.length - 1, i * 4), hat: this.hats.includes(l?.hat) ? l.hat : null };
    });
    this.fluffs = whole(stored.fluffs, 0, 1e9);
    this.stars = whole(stored.stars, 0, 1e9);
    this.land(whole(stored.moon, 0, 1e6), stored);
    this.setPlayers(1);
  }
  save() {
    const { coins, time, ups, hats, looks, fluffs, stars, moon } = this;
    let dust = '';
    for (const d of moon.dust) dust += Math.min(15, Math.ceil(d * 9 - 1e-4)).toString(16);
    return { version: 1, coins, time, ups, hats, looks, fluffs, stars, moon: moon.index, chests: this.chests.map(c => c.found), dust };
  }
  land(index, stored = {}) {
    const moon = this.moon = new Moon(index);
    if (typeof stored.dust === 'string' && stored.dust.length === moon.count && /^[0-9a-f]+$/.test(stored.dust)) {
      moon.left = 0;
      for (let i = 0; i < moon.count; i++) {
        moon.dust[i] = Math.min(moon.dust[i], parseInt(stored.dust[i], 16) / 9);
        moon.left += moon.dust[i];
      }
    }
    this.chests = moon.chests.map((at, i) => ({ at, i, found: Array.isArray(stored.chests) && stored.chests[i] === true, seen: false }));
    this.blow = null; // While the last dust blows away: from where, and how far it is.
    this.finished = false;
    this.star = null;
    this.starIn = 25;
    this.zoom = 0;
    this.kits = [];
    this.balls = [];
    this.ballIn = 6;
    this.addKits();
    if (this.players) this.setPlayers(this.players.length);
  }
  setPlayers(n) {
    this.players = Array.from({ length: n }, (_, i) => {
      const at = unit(mix(this.moon.start, 1, [1, 0, 0], ((i * 2 - (n - 1)) * 0.8) / this.moon.r));
      const f = along([0, 0, -1], at);
      return { i, at, f, cam: f, x: 0, y: 0, go: 0, z: 0, vz: 0, bag: 0, wasFull: false, sweeping: 0, dropping: false };
    });
  }
  addKits() {
    while (this.kits.length < this.ups.kits) {
      const at = this.moon.binAt[this.kits.length % this.moon.bins];
      this.kits.push({ at, f: along(anywhere(this.chance), at), to: null, look: 0, bag: 0, sweeping: 0 });
    }
  }

  // ---- numbers ----
  get tool() { return TOOLS[this.ups.tool]; }
  get zooming() { return this.zoom > 0; }
  get wide() { return this.tool.wide * (this.zooming ? 1.5 : 1); }
  get speed() { return (3.4 + this.ups.boots * 0.29) * (this.zooming ? 1.45 : 1); }
  get room() { return Math.round(30 * 1.45 ** this.ups.bag); }
  get stomp() { return 1.25 + this.ups.boots * 0.17 + this.ups.tool * 0.06; }
  get zoomTime() { return 9 + this.ups.stars * 2; }
  get starGap() { return 85 - this.ups.stars * 12; }
  get kit() { return { wide: 0.45 + this.ups.treats * 0.09, power: 3 * 1.5 ** this.ups.treats, speed: 1.8 + this.ups.treats * 0.25 }; }
  get ballPay() { return this.moon.full * this.moon.area * this.moon.pay * 0.012; }
  get bonus() { return Math.round(this.moon.full * this.moon.area * this.moon.pay * 0.12); }
  cost(id) { return UPS[id].costs[this.ups[id]] ?? null; }
  canBuy(id) { return this.cost(id) !== null && Math.floor(this.coins) >= this.cost(id); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.coins = Math.max(0, this.coins - this.cost(id));
    this.ups[id]++;
    this.addKits();
    return true;
  }
  earn(coins) { this.coins += coins; }

  // ---- moving ----
  // Moves a walker along `d`, which lies along the ground. Its other directions bend with the ground.
  walk(w, d, far) {
    const a = far / this.moon.r, c = Math.cos(a), s = Math.sin(a), from = w.at;
    w.at = unit(mix(from, c, d, s));
    const turn = v => {
      const k = dot(v, d);
      return along(mix(v, 1, mix(d, k * (c - 1), from, -k * s), 1), w.at);
    };
    w.f = turn(w.f);
    if (w.cam) w.cam = turn(w.cam);
  }
  face(w, d, amount) { w.f = along(mix(w.f, 1 - amount, d, amount), w.at); }
  brush(w, reach) { return unit(mix(w.at, 1, w.f, reach / this.moon.r)); }
  // The stick: x to the right and y up the screen, with a length up to 1.
  steer(i, x, y) {
    const p = this.players[i];
    if (!p) return;
    const l = Math.max(1, Math.hypot(x, y));
    p.x = x / l;
    p.y = y / l;
  }
  hop(i) {
    const p = this.players[i];
    if (!p || p.z > 0 || this.finished) return false;
    p.vz = HOP.up;
    p.z = 0.001;
    this.events.push({ type: 'hop', i });
    return true;
  }

  step(dt) {
    if (this.finished) return;
    this.time += dt;
    this.zoom = Math.max(0, this.zoom - dt);
    for (const p of this.players) this.stepPlayer(p, dt);
    for (const k of this.kits) this.stepKit(k, dt);
    this.stepBalls(dt);
    this.stepStar(dt);
    this.stepChests();
    if (this.blow) this.stepBlow(dt);
    else if (this.moon.swept >= DONE) {
      this.blow = { at: this.players[0].at, far: 0 };
      this.events.push({ type: 'blow' });
    }
  }
  // Sweeps for a player. What does not fit in the bag stays on the ground, unless the zoomies sell it at once.
  gather(p, at, wide, depth) {
    const { moon } = this;
    const room = this.zooming ? Infinity : this.room - p.bag;
    if (room <= 0) return 0;
    const got = moon.sweep(at, wide, depth / moon.tough, room);
    if (this.zooming) this.earn(got * moon.pay);
    else p.bag = Math.min(this.room, p.bag + got);
    return got;
  }
  stepPlayer(p, dt) {
    const { moon } = this, push = Math.hypot(p.x, p.y);
    p.go = push > 0.08 ? push : 0;
    if (p.go) {
      const right = cross(p.cam, p.at);
      const d = along(mix(p.cam, p.y, right, p.x), p.at);
      this.face(p, d, Math.min(1, dt * 12));
      this.walk(p, d, this.speed * Math.min(1, 0.25 + push * 0.85) * dt);
    }
    // Nobody can stand inside a rocket or a bin.
    for (const b of moon.binAt) if (moon.apart(b, p.at) < 1) {
      p.at = unit(mix(b, 1, along(mix(p.at, 1, b, -1), b), 1 / moon.r));
      p.f = along(p.f, p.at);
      p.cam = along(p.cam, p.at);
    }
    p.sweeping = 0;
    if (p.z > 0) {
      p.vz -= HOP.fall * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = p.vz = 0;
        const got = this.gather(p, p.at, this.stomp, this.tool.power * 0.22);
        this.events.push({ type: 'stomp', i: p.i, got });
      }
    } else p.sweeping = this.gather(p, this.brush(p, this.tool.wide * 0.75), this.wide, this.tool.power * (this.zooming ? 1.6 : 1) * dt) / dt;

    const full = p.bag >= this.room - 1e-6;
    if (full && !p.wasFull) this.events.push({ type: 'full', i: p.i });
    p.wasFull = full;

    const home = moon.binAt.some(b => moon.apart(b, p.at) < 2.1);
    if (home && p.bag > 0) {
      if (!p.dropping) this.events.push({ type: 'drop', i: p.i, coins: Math.max(1, Math.round(p.bag * moon.pay)) });
      p.dropping = true;
      const off = Math.min(p.bag, (this.room * 1.6 + 5) * dt);
      p.bag -= off;
      this.earn(off * moon.pay);
    } else p.dropping = false;
  }
  stepKit(k, dt) {
    const { moon, kit } = this;
    k.look -= dt;
    if (k.look <= 0) {
      k.look = 1.2 + this.chance();
      k.to = moon.nextDust(k.at, k.f, 1, this.chance);
    }
    if (k.to) {
      const d = along(mix(k.to, 1, k.at, -1), k.at);
      if (moon.apart(k.to, k.at) < 0.5) k.look = Math.min(k.look, 0.15);
      this.face(k, d, Math.min(1, dt * 5));
      this.walk(k, k.f, kit.speed * dt);
    }
    const got = moon.sweep(this.brush(k, 0.4), kit.wide, (kit.power / moon.tough) * dt);
    k.sweeping = got / dt;
    this.earn(got * moon.pay);
  }
  // Fluffballs: they run from bunnies, a little slower than a bunny runs.
  stepBalls(dt) {
    const { moon } = this;
    this.ballIn -= dt;
    if (this.ballIn <= 0 && !this.blow) {
      this.ballIn = 16 + this.chance() * 10;
      if (this.balls.length < 3) {
        const p = this.players[Math.floor(this.chance() * this.players.length)];
        for (let i = 0; i < 30; i++) {
          const at = anywhere(this.chance);
          if (moon.apart(at, p.at) < 5 || moon.depth(at) < 0.4) continue;
          this.balls.push({ at, f: along(anywhere(this.chance), at), turn: 0, scared: false });
          break;
        }
      }
    }
    this.balls = this.balls.filter(b => {
      let near = null, far = 4;
      for (const p of this.players) {
        const a = moon.apart(p.at, b.at);
        if (a < far) [near, far] = [p, a];
      }
      if (near && far < 0.85 + this.tool.wide * 0.35 && near.z < 1.2) {
        const coins = Math.max(1, Math.round(this.ballPay));
        this.earn(coins);
        this.fluffs++;
        this.events.push({ type: 'fluff', at: b.at, i: near.i, coins });
        return false;
      }
      if (near && !b.scared) this.events.push({ type: 'squeak' });
      b.scared = !!near;
      b.turn = Math.max(-2, Math.min(2, b.turn + (this.chance() - 0.5) * 12 * dt));
      this.face(b, along(mix(b.f, 1, cross(b.at, b.f), b.turn * dt), b.at), 1);
      if (near) this.face(b, along(mix(b.at, 1, near.at, -1), b.at), Math.min(1, dt * 3));
      this.walk(b, b.f, (near ? this.speed / (this.zooming ? 1.45 : 1) * 0.6 : 0.8) * dt);
      return true;
    });
  }
  stepStar(dt) {
    const { moon } = this;
    if (this.star) {
      const s = this.star;
      if (s.fall > 0) {
        s.fall -= dt;
        if (s.fall <= 0) this.events.push({ type: 'landed', at: s.at });
        return;
      }
      s.left -= dt;
      const p = this.players.find(w => moon.apart(w.at, s.at) < 1.3 + this.tool.wide * 0.3);
      if (p) {
        this.zoom = this.zoomTime;
        this.stars++;
        this.events.push({ type: 'zoom', i: p.i, at: s.at });
      }
      if (p || s.left <= 0) this.star = null;
    } else if ((this.starIn -= dt) <= 0 && !this.blow) {
      this.starIn = this.starGap;
      const p = this.players[Math.floor(this.chance() * this.players.length)];
      const d = along(mix(p.cam, 1, anywhere(this.chance), 0.7), p.at);
      this.star = { at: unit(mix(p.at, 1, d, 5 / moon.r)), fall: 1.4, left: 25 };
      this.events.push({ type: 'star', at: this.star.at });
    }
  }
  stepChests() {
    for (const c of this.chests) {
      if (c.found) continue;
      if (!c.seen && this.moon.depth(c.at) < 0.45) {
        c.seen = true;
        this.events.push({ type: 'chest', at: c.at });
      }
      const p = c.seen && this.players.find(w => this.moon.apart(w.at, c.at) < 1.2);
      if (p) this.open(c, p.i);
    }
  }
  // A hat, or coins once the moon's own hats are found.
  open(c, i) {
    c.found = true;
    const hat = HATS[this.moon.index * 2 + c.i];
    if (hat && !this.hats.includes(hat.id)) {
      this.hats.push(hat.id);
      this.looks[i].hat = hat.id;
      this.events.push({ type: 'hat', at: c.at, i, hat });
    } else {
      const coins = Math.round(this.ballPay * 4);
      this.earn(coins);
      this.events.push({ type: 'gold', at: c.at, i, coins });
    }
  }
  // The last dust blows away in a growing ring, and is paid for.
  stepBlow(dt) {
    const { moon, blow } = this;
    blow.far += dt * 0.9;
    const edge = Math.cos(Math.min(Math.PI, blow.far));
    let got = 0;
    for (let i = 0; i < moon.count; i++) {
      if (moon.dust[i] && moon.points[i * 3] * blow.at[0] + moon.points[i * 3 + 1] * blow.at[1] + moon.points[i * 3 + 2] * blow.at[2] >= edge) {
        got += moon.dust[i];
        moon.dust[i] = 0;
      }
    }
    if (got) {
      moon.left = Math.max(0, moon.left - got);
      moon.fresh = true;
      this.earn(got * moon.area * moon.pay);
    }
    if (blow.far >= Math.PI) {
      for (const p of this.players) {
        this.earn(p.bag * moon.pay);
        p.bag = 0;
      }
      for (const c of this.chests) if (!c.found) this.open(c, 0);
      moon.left = 0;
      this.finished = true;
      this.events.push({ type: 'done' });
    }
  }
  // On to the next moon, once this one is finished.
  fly() {
    if (!this.finished) return false;
    this.earn(this.bonus);
    this.land(this.moon.index + 1);
    return true;
  }
  // Where a player's arrow points: the bin when the bag is full, or the last bits of dust.
  guide(i) {
    const { moon } = this, p = this.players[i];
    if (this.blow || this.finished) return null;
    if (p.bag >= this.room * 0.98 && !this.zooming) {
      const at = moon.binAt.reduce((a, b) => (dot(b, p.at) > dot(a, p.at) ? b : a));
      return { at, kind: 'bin' };
    }
    if (this.star && this.star.fall <= 0) return { at: this.star.at, kind: 'star' };
    const chest = this.chests.find(c => c.seen && !c.found);
    if (chest) return { at: chest.at, kind: 'chest' };
    if (moon.swept < 0.6) return null;
    const at = moon.nextDust(p.at);
    return at && moon.apart(at, p.at) > 2.5 + this.wide ? { at, kind: 'dust' } : null;
  }
}
