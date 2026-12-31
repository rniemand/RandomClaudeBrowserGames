// The rules of On a Roll. No page, drawing or sound. Everything to balance is in the tables below and the getters of Sim.

// A place is a disc of small squares. `field` says where there is still ground to roll up, `site` where the Moon has its carpet.
// Lengths are in "steps". A step is half a metre in the garden, and eight times as much in every next place.
const N = 96, CELL = 0.5, HALF = N * CELL / 2;
const EDGE = 23.4; // How far from the middle there is something to roll up, and
const SPOT = 2.9; // how big the bare spot in the middle is: the whole place before this one.
const SQUARE = CELL * CELL;

const PLACES = [
  { id: 'garden', name: 'The back garden', rich: 'clover', tough: 'gravel', machine: 'Your own two hands', things: ['daisy', 'mushroom', 'gnome'] },
  { id: 'meadow', name: 'The meadow', rich: 'wild flowers', tough: 'ponds', machine: 'Granny’s rolling pin', things: ['oak', 'sheep', 'bale'] },
  { id: 'village', name: 'The village', rich: 'vegetable plots', tough: 'cobbles', machine: 'The turf tractor', things: ['cottage', 'oak', 'church'] },
  { id: 'valley', name: 'The valley', rich: 'wheat', tough: 'rivers', machine: 'The steamroller', things: ['wood', 'barn', 'windmill'] },
  { id: 'county', name: 'The county', rich: 'lavender', tough: 'lakes', machine: 'The land crawler', things: ['town', 'wood', 'castle'] },
  { id: 'country', name: 'The country', rich: 'forest', tough: 'mountains', machine: 'The rolling factory', things: ['mountain', 'city', 'lighthouse'] },
  { id: 'continent', name: 'The continent', rich: 'jungle', tough: 'ice', machine: 'The sky tug', things: ['mountain', 'cloud', 'volcano'] },
  { id: 'world', name: 'The whole wide world', rich: 'land', tough: 'ice caps', machine: 'The very big hands', things: ['cloud', 'iceberg', 'whale'] },
];
// Who gets the carpet. After the Moon, others want one too, and the game goes on with the next planet.
const CUSTOMERS = ['the Moon', 'Mars', 'Mercury', 'Pluto', 'Ceres', 'Triton'];

// What the three kinds of ground pay for each square step, and how fast they roll up.
const PAY = [1, 3, 4], EASE = [1, 1, 0.55];
const THING = 5; // What a thing on the ground pays, in square steps.
const PERFECT = 1.5, NEAT = 0.72; // A full roll that is at least this neat pays more.
const BEAM = 3; // Ground in the sunbeam.
const BY_HAND = 1.25; // Laying it out yourself.
const CRUMBS = 0.03; // The last bit of a place comes along by itself.
const AWAY_MOST = 3600;
const COAST = 0.8; // Seconds a roll goes on after the finger has lifted.

// What people swept under the carpet. Two in every place, the same on every planet, so only the first planet has them.
const FINDS = [
  { id: 'sock', name: 'One sock', text: 'The other one is in the washing machine. Probably.' },
  { id: 'key', name: 'The spare key', text: 'So THAT is where it was.' },
  { id: 'spoon', name: 'A digging spoon', text: 'Somebody gave up quite early.' },
  { id: 'ball', name: 'A lost ball', text: 'The dog said it was gone. The dog knew.' },
  { id: 'letter', name: 'A late letter', text: 'It says: “Do not lift the grass.” Oh well.' },
  { id: 'tooth', name: 'A dinosaur tooth', text: 'The tooth fairy still owes somebody.' },
  { id: 'button', name: 'A giant’s button', text: 'His trousers have been falling down for years.' },
  { id: 'jigsaw', name: 'The last jigsaw piece', text: 'It is always under the carpet.' },
  { id: 'crown', name: 'A spare crown', text: 'For when the good one is in the wash.' },
  { id: 'teapot', name: 'A very old teapot', text: 'Still warm. Nobody can explain it.' },
  { id: 'remote', name: 'The remote control', text: 'It is the size of a castle. It changes the weather.' },
  { id: 'boot', name: 'A left boot', text: 'It fits exactly one mountain.' },
  { id: 'plug', name: 'A big plug', text: 'It says “DO NOT PULL”. The sea is quite glad you did not.' },
  { id: 'coin', name: 'A lucky penny', text: 'As wide as Wales, and still only one penny.' },
  { id: 'label', name: 'The washing label', text: 'Planet. Wash at 30. Do not tumble dry.' },
  { id: 'slipper', name: 'One slipper', text: 'So the planet does get up at night.' },
];
const FIND_PAY = 0.05;

const ladder = (first, times) => level => first * times ** level;
// The first three belong to the machine, so they start again with each place, and cost what that place is worth.
const UPS = {
  wide: { name: 'Wider rolls', most: 6, own: true, cost: ladder(22, 2.5), text: 'Each roll takes a wider strip' },
  long: { name: 'Longer rolls', most: 6, own: true, cost: ladder(16, 2.5), text: 'More ground before a roll is full' },
  fast: { name: 'Faster rolling', most: 5, own: true, cost: ladder(30, 2.8), text: 'Keeps up with a quick finger' },
  cart: { name: 'Bigger rocket', most: 8, cost: ladder(70, 9), text: 'One more roll on every trip' },
  fringe: { name: 'Fancy fringe', most: 12, cost: ladder(140, 5.6), text: 'All carpet pays 15% more' },
  moles: { name: 'Moles', most: 8, cost: ladder(220, 9), text: 'One more. Each rolls up ground and posts it by itself' },
  boots: { name: 'Mole boots', most: 7, cost: ladder(900, 11), text: 'All moles work faster', after: 'moles' },
  sun: { name: 'More sunshine', most: 5, cost: ladder(600, 20), text: 'A bigger sunbeam. Sunny ground pays three times as much' },
  hares: { name: 'Moon hares', most: 1, cost: ladder(9000, 1), text: 'They can lay a load for you. Laying it yourself pays a quarter more' },
};

// ---- the squares ----
const at = i => (i + 0.5) * CELL - HALF;
const cellAt = (x, z) => {
  const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL);
  return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
};
// Every square that counts, from the middle outwards.
const SQUARES = Array.from({ length: N * N }, (_, c) => c)
  .filter(c => { const r = Math.hypot(at(c % N), at(Math.floor(c / N))); return r > SPOT && r < EDGE; })
  .sort((a, b) => Math.hypot(at(a % N), at(Math.floor(a / N))) - Math.hypot(at(b % N), at(Math.floor(b / N))));
const INSIDE = new Uint8Array(N * N);
for (const c of SQUARES) INSIDE[c] = 1;
const TOTAL = SQUARES.length;

// ---- what a place looks like. The same number always gives the same place. ----
const clouds = seed => {
  // Smooth hills between 0 and 1, about `size` steps across.
  const { fraction } = dice(seed), M = 24, grid = Float32Array.from({ length: M * M }, fraction);
  const soft = t => t * t * (3 - 2 * t);
  return (x, z, size) => {
    const u = x / size + 100, v = z / size + 100, i = Math.floor(u), j = Math.floor(v), s = soft(u - i), t = soft(v - j);
    const g = (a, b) => grid[(b % M) * M + a % M];
    return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
  };
};
class Layout {
  constructor(place) {
    this.kind = place % PLACES.length;
    const seed = hash(`on-a-roll ${place}`), { fraction, upTo } = dice(seed);
    this.a = clouds(seed + 1);
    this.b = clouds(seed + 2);
    this.type = new Uint8Array(N * N);
    for (const c of SQUARES) this.type[c] = this.typeAt(at(c % N), at(Math.floor(c / N)));
    // Things stand apart from each other, and a find lies away from them.
    this.things = [];
    const free = (x, z, d) => this.things.every(t => Math.hypot(t.x - x, t.z - z) > d);
    // Buildings and trees keep out of the water, and whales in it.
    const wet = [1, 3, 4].includes(this.kind), fits = (kind, type) => (kind === 'whale' ? type === 0 : kind === 'iceberg' ? type !== 1 : kind === 'city' || kind === 'lighthouse' || wet ? type !== 2 : true);
    const somewhere = (d, kind) => {
      for (let i = 0; ; i++) {
        const c = SQUARES[upTo(TOTAL)], x = at(c % N), z = at(Math.floor(c / N)), r = Math.hypot(x, z);
        if (i > 300 || (r > SPOT + 1.6 && r < EDGE - 1.4 && free(x, z, d) && fits(kind, this.type[c]))) return { c, x, z };
      }
    };
    for (let i = 0; i < 44; i++) {
      const kinds = PLACES[this.kind].things, kind = kinds[i % 10 === 9 ? 2 : i % 10 > 5 ? 1 : 0];
      this.things.push({ ...somewhere(3.4, kind), kind, size: 0.85 + fraction() * 0.35, turn: fraction() * 6.28 });
    }
    this.finds = [];
    if (place < PLACES.length) for (let k = 0; k < 2; k++) this.finds.push({ ...somewhere(1.2), id: place * 2 + k });
    this.thingAt = new Map(this.things.map((t, i) => [t.c, i]));
    this.findAt = new Map(this.finds.map(f => [f.c, f.id]));
  }
  // How much of the second and the third kind of ground there is: above 0 it is that kind.
  rich(x, z) {
    return this.a(x, z, 5.5) * 0.75 + this.a(x + 50, z, 2.2) * 0.25 - (this.kind === 7 ? 0.5 : 0.62);
  }
  tough(x, z) {
    if (this.kind === 7) return Math.abs(z) / 13.5 - 1.42 + this.b(x, z, 3) * 0.2;
    // Rivers wind along a line, the others lie in patches.
    if (this.kind === 3) return 0.055 - Math.abs(this.b(x, z, 11) - 0.5);
    return this.b(x, z, 5) * 0.75 + this.b(x + 50, z, 2) * 0.25 - 0.66;
  }
  typeAt(x, z) {
    return this.tough(x, z) > 0 ? 2 : this.rich(x, z) > 0 ? 1 : 0;
  }
}

// ---- squares as text, four to a letter ----
const pack = grid => {
  let text = '';
  for (let c = 0; c < N * N; c += 4) text += (grid[c] | grid[c + 1] << 1 | grid[c + 2] << 2 | grid[c + 3] << 3).toString(16);
  return text;
};
const unpack = text => {
  if (typeof text !== 'string' || text.length !== N * N / 4 || /[^0-9a-f]/.test(text)) return null;
  const grid = new Uint8Array(N * N);
  for (let c = 0; c < N * N; c++) grid[c] = INSIDE[c] & parseInt(text[c >> 2], 16) >> (c & 3);
  return grid;
};
const whole = (v, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);

class Sim {
  // `data` is what save() returned, or anything at all: every value is checked.
  constructor(data = {}, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.place = whole(data.place, 400);
    this.money = Number.isFinite(data.money) && data.money > 0 ? Math.min(1e200, data.money) : 0;
    this.ups = {};
    for (const id in UPS) this.ups[id] = whole(data.ups?.[id], UPS[id].most);
    this.found = FINDS.map((_, i) => Array.isArray(data.found) && data.found[i] === true);
    this.time = whole(data.time);
    this.rolls = whole(data.rolls);
    this.perfects = whole(data.perfects);
    this.layout = new Layout(this.place);
    this.field = unpack(data.field) ?? INSIDE.slice();
    this.site = (data.field && unpack(data.site)) || new Uint8Array(N * N);
    // What was rolled up is on the Moon or in the rocket. If a save says otherwise, the ground is right.
    this.left = SQUARES.reduce((n, c) => n + this.field[c], 0);
    this.bare = SQUARES.reduce((n, c) => n + 1 - this.site[c], 0);
    for (let i = TOTAL - 1; i >= 0 && this.bare < this.left; i--) if (this.site[SQUARES[i]]) this.site[SQUARES[i]] = 0, this.bare++;
    const cells = this.bare - this.left, value = data.load, least = cells * SQUARE * this.scale;
    this.load = { cells, value: Number.isFinite(value) ? Math.max(least, Math.min(least * 40, value)) : least };
    this.moon = false;
    this.stroke = null;
    this.home = 0;
    this.nextBare = 0;
    this.beam = { x: 18, z: 0, r: 0, t: 0 };
    this.moles = [];
    this.hireMoles();
    if (this.left && this.left <= TOTAL * CRUMBS) this.sweep();
  }
  save() {
    return {
      version: 1, place: this.place, money: this.money, ups: { ...this.ups }, found: [...this.found], time: Math.floor(this.time), rolls: this.rolls,
      perfects: this.perfects, field: pack(this.field), site: pack(this.site), load: this.load.value,
    };
  }

  // ---- numbers ----
  get kind() { return this.place % PLACES.length; }
  get planet() { return Math.floor(this.place / PLACES.length); }
  get customer() { return CUSTOMERS[this.planet % CUSTOMERS.length]; }
  get scale() { return 8 ** Math.min(7, this.place) * 3 ** Math.max(0, this.place - 7); }
  get width() { return 1.6 + 0.32 * this.ups.wide; }
  get length() { return 5 + 1.3 * this.ups.long; }
  get speed() { return 5 + 0.8 * this.ups.fast; }
  get rollCells() { return Math.round(this.width * this.length / SQUARE); }
  get slots() { return 3 + this.ups.cart; }
  get room() { return Math.max(0, this.slots * this.rollCells - this.load.cells); }
  get full() { return this.room < this.rollCells * 0.12; }
  get laying() { return this.width * 1.6; }
  get pay() { return (1 + 0.15 * this.ups.fringe) * (1 + FIND_PAY * this.found.filter(Boolean).length); }
  get molePace() { return 0.26 + 0.045 * this.ups.boots; }
  get done() { return !this.left && !this.bare; }
  // How much of the place is on the Moon, and how much of the planet that is, with all places before it.
  get progress() { return 1 - this.bare / TOTAL; }
  get share() { return 64 ** (this.kind - 7) * (this.kind ? (1 + 63 * this.progress) / 64 : this.progress); }

  // ---- the shop ----
  cost(id) {
    const level = this.ups[id];
    return level >= UPS[id].most ? null : Math.ceil(UPS[id].cost(level) * (UPS[id].own ? this.scale * (0.75 + 0.3 * this.place) : 1));
  }
  shown(id) { return !UPS[id].after || this.ups[UPS[id].after] > 0; }
  canBuy(id) { const c = this.cost(id); return c !== null && this.shown(id) && this.money >= c; }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    this.ups[id]++;
    this.hireMoles();
    this.events.push({ type: 'buy', id });
    return true;
  }
  hireMoles() {
    while (this.moles.length < this.ups.moles) {
      const a = this.moles.length * 2.4;
      this.moles.push({ x: Math.cos(a) * 1.6, z: Math.sin(a) * 1.6, a: 0, c: -1, busy: false });
    }
  }

  // ---- rolling up and laying out: a finger goes down, moves and lifts ----
  // The nearest square of `grid` that is `want`, within `reach`, or -1.
  nearest(grid, want, x, z, reach) {
    let best = -1, least = reach * reach;
    const k = Math.ceil(reach / CELL), i0 = Math.floor((x + HALF) / CELL), j0 = Math.floor((z + HALF) / CELL);
    for (let j = Math.max(0, j0 - k); j <= Math.min(N - 1, j0 + k); j++) for (let i = Math.max(0, i0 - k); i <= Math.min(N - 1, i0 + k); i++) {
      const c = j * N + i;
      if (!INSIDE[c] || grid[c] !== want) continue;
      const d = (at(i) - x) ** 2 + (at(j) - z) ** 2;
      if (d < least) [best, least] = [c, d];
    }
    return best;
  }
  // Returns false if there is nothing to do near there.
  press(x, z) {
    this.lift(true);
    if (this.done || this.home) return false;
    const wide = this.moon ? this.laying : this.width;
    if (this.nearest(this.moon ? this.site : this.field, this.moon ? 0 : 1, x, z, wide / 2 + 1.1) < 0) return false;
    if (this.moon ? !this.load.cells : this.full) {
      this.events.push({ type: 'full' });
      return false;
    }
    this.stroke = { x, z, a: null, tx: x, tz: z, wait: 0, moved: 0, ...this.fresh() };
    return true;
  }
  fresh() { return { cells: 0, value: 0, met: new Set(), things: [] }; }
  drag(x, z) {
    if (!this.stroke) return;
    const r = Math.hypot(x, z), k = r > EDGE ? EDGE / r : 1;
    this.stroke.tx = x * k;
    this.stroke.tz = z * k;
  }
  // The roll still goes where the finger pointed, so a quick flick works too. `now` stops it at once.
  lift(now = false) {
    const s = this.stroke;
    if (!s) return;
    if (!now) {
      s.coast ??= COAST;
      return;
    }
    if (!this.moon) this.bundle();
    this.stroke = null;
  }
  // The roll in hand is finished and goes into the rocket.
  bundle() {
    const s = this.stroke;
    if (!s.cells) return;
    const whole = s.cells >= this.rollCells * 0.97, perfect = whole && s.cells >= s.met.size * NEAT;
    if (perfect) s.value *= PERFECT, this.perfects++;
    this.load.cells += s.cells;
    this.load.value += s.value;
    this.rolls++;
    this.events.push({ type: 'roll', perfect, value: s.value * this.pay * BY_HAND, cells: s.cells, x: s.x, z: s.z, a: s.a, things: s.things });
    Object.assign(s, this.fresh());
    if (this.left <= TOTAL * CRUMBS) this.sweep();
    if (this.full) {
      this.stroke = null;
      this.events.push({ type: 'loaded' });
    } else if (s.coast !== undefined) this.stroke = null;
    else s.wait = 0.16;
  }
  // The last crumbs of a place.
  sweep() {
    let n = 0;
    for (const c of SQUARES) if (this.field[c]) {
      const { value } = this.take(c);
      this.load.cells++;
      this.load.value += value;
      n++;
    }
    if (n) this.events.push({ type: 'sweep' });
    this.stroke = null;
  }
  // Takes one square off the ground. Returns what it is worth and what stood there.
  take(c) {
    this.field[c] = 0;
    this.left--;
    const x = at(c % N), z = at(Math.floor(c / N)), { beam } = this, sunny = Math.hypot(x - beam.x, z - beam.z) < beam.r;
    let value = SQUARE * PAY[this.layout.type[c]] * (sunny ? BEAM : 1);
    const thing = this.layout.thingAt.get(c), find = this.layout.findAt.get(c);
    if (thing !== undefined) {
      value += THING;
      this.events.push({ type: 'thing', i: thing, x, z });
    }
    if (find !== undefined && !this.found[find]) {
      this.found[find] = true;
      this.events.push({ type: 'find', id: find, x, z });
    }
    return { value: value * this.scale, thing, sunny };
  }
  // Calls `each` for the squares under a bar of the given width that lies across the way it goes.
  under(x, z, a, width, each) {
    const sx = Math.sin(a), cz = Math.cos(a), k = width / 2 + 0.6;
    const i0 = Math.max(0, Math.floor((x - k + HALF) / CELL)), i1 = Math.min(N - 1, Math.floor((x + k + HALF) / CELL));
    const j0 = Math.max(0, Math.floor((z - k + HALF) / CELL)), j1 = Math.min(N - 1, Math.floor((z + k + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = at(i) - x, dz = at(j) - z;
      if (Math.abs(dx * cz - dz * sx) <= width / 2 && Math.abs(dx * sx + dz * cz) <= 0.36 && INSIDE[j * N + i]) each(j * N + i);
    }
  }
  roll(dt) {
    const s = this.stroke;
    if (!s) return;
    if (s.coast !== undefined && ((s.coast -= dt) <= 0 || Math.hypot(s.tx - s.x, s.tz - s.z) < 0.2)) {
      this.lift(true);
      return;
    }
    if (s.wait > 0) {
      s.wait = Math.max(0, s.wait - dt);
      return;
    }
    const here = cellAt(s.x, s.z), ease = this.moon || here < 0 || !this.field[here] ? 1 : EASE[this.layout.type[here]];
    let go = this.speed * (this.moon ? 1.25 : ease) * dt;
    while (go > 0 && this.stroke === s && !s.wait) {
      const dx = s.tx - s.x, dz = s.tz - s.z, far = Math.hypot(dx, dz);
      if (far < 0.15) return;
      const want = Math.atan2(dx, dz);
      s.a ??= want;
      const off = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)), step = Math.min(0.2, go);
      // A roll cannot turn on the spot, but it turns quickly, and a finger that goes back takes it along.
      s.a += Math.sign(off) * Math.min(Math.abs(off), step * 0.9);
      const on = Math.min(far, step) * Math.max(0.12, Math.cos(off));
      s.x += Math.sin(s.a) * on;
      s.z += Math.cos(s.a) * on;
      s.moved += on;
      go -= step;
      if (this.moon) this.spread(s);
      else this.gather(s);
    }
  }
  gather(s) {
    const most = Math.min(this.rollCells, this.room);
    let n = 0, sunny = false;
    this.under(s.x, s.z, s.a, this.width, c => {
      if (s.cells >= most) return;
      if (this.field[c]) {
        const got = this.take(c);
        s.cells++;
        s.value += got.value;
        sunny ||= got.sunny;
        if (got.thing !== undefined) s.things.push(got.thing);
        n++;
      }
      // Every square on the way counts once, bare or not.
      if (s.cells) s.met.add(c);
    });
    if (n) this.events.push({ type: 'peel', n, sunny, x: s.x, z: s.z });
    if (s.cells >= most || this.left <= TOTAL * CRUMBS) this.bundle();
  }
  spread(s) {
    let n = 0, pay = 0;
    this.under(s.x, s.z, s.a, this.laying, c => {
      if (this.site[c] || !this.load.cells) return;
      pay += this.lay(c) * BY_HAND;
      n++;
    });
    if (n) this.earn(pay, { x: s.x, z: s.z, n });
    this.emptied();
  }
  // One square from the rocket goes down on the Moon. Returns what it pays.
  lay(c) {
    const { load } = this, value = load.value / load.cells;
    this.site[c] = 1;
    this.bare--;
    load.cells--;
    load.value = load.cells ? load.value - value : 0;
    return value * this.pay;
  }
  earn(pay, where) {
    this.money += pay;
    this.events.push({ type: 'laid', pay, ...where });
  }
  emptied() {
    // The last corners of a place come by themselves here too.
    if (this.load.cells && !this.left && this.bare <= TOTAL * CRUMBS * 1.6) this.hares(BY_HAND);
    if (this.load.cells || this.home) return;
    this.stroke = null;
    if (this.done) this.events.push({ type: 'done' });
    else this.home = 0.9;
    this.events.push({ type: 'empty' });
  }
  // The rest of the load goes down at once, from the middle outwards.
  hares(times = 1) {
    let pay = 0;
    for (const c of SQUARES) {
      if (!this.load.cells) break;
      if (!this.site[c]) pay += this.lay(c) * times;
    }
    if (pay) this.earn(pay, { x: 0, z: 0, n: 40, all: true });
  }
  // ---- the big button ----
  launch() {
    if (this.moon || this.home) return false;
    this.lift(true);
    if (!this.load.cells) return false;
    this.moon = true;
    this.events.push({ type: 'launch' });
    return true;
  }
  letHares() {
    if (!this.moon || !this.ups.hares || !this.load.cells) return false;
    this.stroke = null;
    this.hares();
    this.emptied();
    return true;
  }
  // The next place. Money and everything that is not part of the machine stay.
  next() {
    if (!this.done) return false;
    this.place++;
    for (const id in UPS) if (UPS[id].own) this.ups[id] = 0;
    this.layout = new Layout(this.place);
    this.field = INSIDE.slice();
    this.site = new Uint8Array(N * N);
    this.left = this.bare = TOTAL;
    this.load = { cells: 0, value: 0 };
    this.moon = false;
    this.home = this.nextBare = 0;
    this.moles.length = 0;
    this.hireMoles();
    this.events.push({ type: 'place' });
    return true;
  }

  // ---- time passes ----
  step(dt) {
    this.time += dt;
    this.shine(dt);
    this.roll(dt);
    this.dig(dt);
    if (this.home > 0 && (this.home -= dt) <= 0) {
      this.home = 0;
      this.moon = false;
      this.events.push({ type: 'home' });
    }
  }
  shine(dt) {
    const { beam } = this;
    // It comes out after the first few rolls, and wanders.
    if (this.rolls < 6 && !this.place) return;
    beam.t += dt * 0.11;
    beam.r = Math.min(2.6 + 0.6 * this.ups.sun, beam.r + dt * 2);
    beam.x = Math.cos(beam.t) * 14 + Math.cos(beam.t * 2.7) * 4;
    beam.z = Math.sin(beam.t * 1.3) * 13 + Math.sin(beam.t * 2.1) * 4;
  }
  dig(dt) {
    let pay = 0;
    for (const m of this.moles) {
      if (this.left && (m.c < 0 || !this.field[m.c])) {
        // The nearest of a few pieces of ground that come to mind.
        let least = Infinity;
        m.c = this.nearest(this.field, 1, m.x, m.z, 1.4);
        for (let i = 0; m.c < 0 && i < 60; i++) {
          const c = SQUARES[Math.floor(this.chance() * TOTAL)], d = Math.hypot(at(c % N) - m.x, at(Math.floor(c / N)) - m.z);
          if (this.field[c] && d < least) [m.near, least] = [c, d];
          if (i === 59 && least < Infinity) m.c = m.near;
        }
      }
      m.busy = this.left > 0 && m.c >= 0;
      if (!m.busy) continue;
      const dx = at(m.c % N) - m.x, dz = at(Math.floor(m.c / N)) - m.z, far = Math.hypot(dx, dz) || 1;
      // They hurry over bare ground.
      const go = Math.min(far, this.molePace * (far > 1.5 ? 3 : 1) * dt);
      m.a = Math.atan2(dx, dz);
      m.x += dx / far * go;
      m.z += dz / far * go;
      this.under(m.x, m.z, m.a, 1, c => {
        if (!this.field[c]) return;
        pay += this.post(this.take(c).value);
      });
    }
    if (pay) this.money += pay;
    if (this.left && this.left <= TOTAL * CRUMBS && !this.stroke) this.sweep();
  }
  // What a mole rolls up goes straight to the Moon, onto the first free square from the middle.
  post(value) {
    while (this.site[SQUARES[this.nextBare]]) this.nextBare = (this.nextBare + 1) % TOTAL;
    this.site[SQUARES[this.nextBare]] = 1;
    this.bare--;
    return value * this.pay;
  }
  // The moles after the game was closed for some time. Returns what they did, or null. They leave a tenth for the player.
  away(seconds) {
    if (!(seconds > 60) || !this.moles.length || this.left <= TOTAL * 0.1) return null;
    const want = Math.floor(Math.min(AWAY_MOST, seconds) * this.moles.length * this.molePace / SQUARE * 0.2);
    let n = Math.min(want, Math.floor(this.left - TOTAL * 0.1)), pay = 0;
    const cells = n;
    for (let i = TOTAL - 1; i >= 0 && n > 0; i--) if (this.field[SQUARES[i]] && !this.layout.findAt.has(SQUARES[i])) {
      pay += this.post(this.take(SQUARES[i]).value);
      n--;
    }
    this.money += pay;
    this.events.length = 0;
    return cells > 0 ? { cells, money: pay } : null;
  }
}
