// The rules of Rubble and Squeak: walking, heaps of bricks, carrying, laying, helpers, tools, finds, seasons, checking saves.
// No page, drawing or sound. What happens is pushed to `sim.events`. Everything to balance is in the tables below.

// Buildings in the order of the first town. `at` is the place on the ring round the green (0 is north), the well stands in the middle.
// `gift` is what the finished building gives. `colours` names one colour a season for each role.
const SITES = [
  { id: 'well', name: 'Wishing Well', gift: 'The toolbox is open. Spend your crumbs there!', at: null, colours: { main: ['Grey', 'Honey', 'Rust', 'Blue'], trim: ['Honey', 'Grey', 'Cream', 'White'], roof: ['Moss', 'Rust', 'Plum', 'Slate'] } },
  { id: 'cottage', name: 'Nettle Cottage', gift: 'Squeak moves in, and helps you build from now on.', at: 1, colours: { main: ['Red', 'Honey', 'Blue', 'Moss'], trim: ['Cream', 'White', 'Honey', 'Grey'], roof: ['Slate', 'Rust', 'Moss', 'Plum'] } },
  { id: 'stables', name: 'Snail Stables', gift: 'Sheldon the snail follows you with a basket. Now you can carry several kinds at once.', at: 2, colours: { main: ['Honey', 'Red', 'Moss', 'Rust'], trim: ['Grey', 'Cream', 'Honey', 'White'], roof: ['Rust', 'Slate', 'Red', 'Blue'] } },
  { id: 'dairy', name: 'The Big Cheese', gift: 'Fresh cheese! Every brick brings half as many crumbs again.', at: 3, colours: { main: ['Yellow', 'White', 'Pink', 'Honey'], band: ['White', 'Blue', 'Cream', 'Red'], trim: ['Slate', 'Yellow', 'Plum', 'Cream'], roof: ['Red', 'Moss', 'Slate', 'Rust'] } },
  { id: 'windmill', name: 'Dandelion Mill', gift: 'A dandelion clock for you. Jump again in the air, and hold on to float.', at: 4, colours: { main: ['White', 'Pink', 'Honey', 'Grey'], band: ['Blue', 'Plum', 'Rust', 'Red'] } },
  { id: 'post', name: 'Ant Mail', gift: 'The ants deliver! Blow the whistle and they bring you a load of bricks.', at: 5, colours: { main: ['Rust', 'Blue', 'Red', 'Plum'], trim: ['Cream', 'White', 'Yellow', 'Grey'] } },
  { id: 'school', name: 'Little Tails School', gift: 'School is out: Bubble comes to help Squeak.', at: 6, colours: { main: ['Moss', 'Red', 'Yellow', 'Blue'], trim: ['White', 'Honey', 'Grey', 'Cream'], band: ['Honey', 'White', 'Red', 'Yellow'], roof: ['Plum', 'Slate', 'Rust', 'Moss'] } },
  { id: 'bandstand', name: 'Umbrella Bandstand', gift: 'Music! Lay brick after brick without a pause, and each brings more crumbs.', at: 7, colours: { main: ['Pink', 'Yellow', 'Plum', 'White'], band: ['Slate', 'Moss', 'Blue', 'Rust'], trim: ['White', 'Cream', 'Honey', 'Grey'] } },
  { id: 'clock', name: 'Wristwatch Tower', gift: 'Cheese o’clock! Every three minutes the bell rings, and everybody works twice as fast.', at: 8, colours: { main: ['Blue', 'Rust', 'Grey', 'Pink'], trim: ['Cream', 'Yellow', 'White', 'Honey'], band: ['Red', 'Slate', 'Moss', 'Plum'] } },
  { id: 'hall', name: 'Town Hall', gift: 'The whole town is back on its feet!', at: 0, colours: { main: ['Cream', 'Grey', 'White', 'Honey'], band: ['Red', 'Blue', 'Plum', 'Moss'], trim: ['Grey', 'Cream', 'Slate', 'Red'], tower: ['Honey', 'Pink', 'Rust', 'Blue'], roof: ['Blue', 'Plum', 'Moss', 'Rust'] } },
];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

// What crumbs buy. `cost(n)` is the price of the next step when you have n of them. `after` names the building it needs.
const TOOLS = {
  arms: { name: 'Strong arms', text: 'Carry more at once', max: 8, cost: n => Math.round(40 * 2.15 ** n) },
  paws: { name: 'Quick paws', text: 'Pick up and lay faster', max: 8, cost: n => Math.round(45 * 2.15 ** n) },
  scoop: { name: 'Big scoop', text: 'Pick up more bricks in one go', max: 5, cost: n => Math.round(260 * 3.1 ** n) },
  trowel: { name: 'Wide trowel', text: 'Lay more bricks in one go', max: 5, cost: n => Math.round(320 * 3.1 ** n) },
  reach: { name: 'Long reach', text: 'Pick up and lay from further away', max: 6, cost: n => Math.round(70 * 2.3 ** n) },
  feet: { name: 'Fast feet', text: 'Walk faster', max: 5, cost: n => Math.round(80 * 2.3 ** n) },
  helperArms: { name: 'Helpers’ backpacks', text: 'Your helpers carry more', max: 6, after: 'cottage', cost: n => Math.round(150 * 2.3 ** n) },
  helperFeet: { name: 'Helpers’ clogs', text: 'Your helpers work faster', max: 6, after: 'cottage', cost: n => Math.round(130 * 2.3 ** n) },
  helpers: { name: 'One more helper', text: 'Another mouse joins in', max: 4, after: 'cottage', cost: n => Math.round(500 * 2.9 ** n) },
  basket: { name: 'Bigger basket', text: 'Sheldon the snail carries more', max: 6, after: 'stables', cost: n => Math.round(180 * 2.2 ** n) },
  ants: { name: 'More ants', text: 'The whistle brings more, more often', max: 6, after: 'post', cost: n => Math.round(320 * 2.3 ** n) },
};

// Lost things in the heaps: one in each heap, others each season.
const LOST = {
  button: ['Blue button', 'Red button', 'Wooden button', 'Pearl button'], marble: ['Green marble', 'Tiger marble', 'Sea marble', 'Moon marble'],
  key: ['Diary key', 'Garden key', 'Music box key', 'Very old key'], coin: ['Lucky penny', 'Pirate coin', 'Chocolate coin', 'Silver sixpence'],
  bead: ['Amber bead', 'Glass bead', 'Striped bead', 'Star bead'], die: ['Red die', 'White die', 'Green die', 'Black die'],
  ring: ['Curtain ring', 'Ruby ring', 'Toy ring', 'Friendship ring'], shell: ['Snail shell', 'Pink shell', 'Beach shell', 'Spiral shell'],
  block: ['Letter A', 'Letter B', 'Letter C', 'Letter D'], clip: ['Red paper clip', 'Gold paper clip', 'Blue paper clip', 'Bent paper clip'],
};
const lostName = (season, i) => Object.values(LOST)[(i + season * 3) % 10][season];
const lostShape = (season, i) => Object.keys(LOST)[(i + season * 3) % 10];

const ROSETTES = [
  { id: 'first', name: 'First brick', text: 'Lay a brick', of: s => [s.stats.laid, 1] },
  { id: 'hundred', name: 'Getting the hang of it', text: 'Lay 100 pieces', of: s => [s.stats.laid, 100] },
  { id: 'thousand', name: 'Bricklayer', text: 'Lay 1,000 pieces', of: s => [s.stats.laid, 1000] },
  { id: 'five', name: 'Master builder', text: 'Lay 5,000 pieces', of: s => [s.stats.laid, 5000] },
  { id: 'streak', name: 'No pause', text: 'Lay 40 in a row without a pause', of: s => [s.stats.streak, 40] },
  { id: 'long', name: 'On a roll', text: 'Lay 200 in a row without a pause', of: s => [s.stats.streak, 200] },
  { id: 'finds', name: 'Finders keepers', text: 'Find 5 lost things', of: s => [s.finds.size, 5] },
  { id: 'magpie', name: 'Better than a magpie', text: 'Find 20 lost things', of: s => [s.finds.size, 20] },
  { id: 'roof', name: 'Up on the roof', text: 'Stand higher than 3 metres', of: s => [Math.floor(s.stats.high), 3] },
  { id: 'help', name: 'Many paws', text: 'Let helpers lay 500 pieces', of: s => [s.stats.helped, 500] },
  { id: 'ants', name: 'Ant and deck', text: 'Whistle for the ants 10 times', of: s => [s.stats.whistles, 10] },
  { id: 'walk', name: 'Sore feet', text: 'Walk 3 kilometres', of: s => [Math.floor(s.stats.walked), 3000] },
  { id: 'town', name: 'Home again', text: 'Finish a whole town', of: s => [s.towns + (s.done === SITES.length ? 1 : 0), 1] },
  { id: 'year', name: 'All year round', text: 'Finish the town in all four seasons', of: s => [s.towns + (s.done === SITES.length ? 1 : 0), 4] },
];

const EYE = 0.92, TALL = 1.02, WIDE = 0.26, STEP = 0.46, EDGE = 31;
const CHIME_EVERY = 180, CHIME_LONG = 25;
// Big things at the edge that nobody can walk through: middle, radius.
const LANDMARKS = [{ id: 'ball', x: -15, z: -29, r: 6 }, { id: 'boot', x: 27.5, z: -14, r: 4 }, { id: 'pot', x: -29, z: 4, r: 4.6 }, { id: 'can', x: 24, z: 21, r: 4.6 }];
const CELL = 0.25;

// A site is worked out once: slots and heap places in metres, the same for everybody.
const layOut = (def, i) => {
  const plan = PLANS[def.id](), a = def.at === null ? 0 : def.at * Math.PI * 2 / 9, far = def.at === null ? 0 : def.id === 'hall' ? 23 : 20.5;
  const x = Math.sin(a) * far, z = -Math.cos(a) * far, yaw = -a + (plan.turn ?? 0), c = Math.cos(yaw), s = Math.sin(yaw), n = plan.slots.length;
  const slots = plan.slots.map(o => ({ ...o, x: x + o.x * c + o.z * s, z: z - o.x * s + o.z * c, ry: o.ry + yaw, size: plan.kinds[o.k].size, dents: [] }));
  slots.forEach((o, j) => { for (const m of o.needs) slots[m].dents.push(j); });
  const b = def.at === null ? 0 : a + Math.PI / 9, heap = def.at === null ? { x: 4.6, z: 2.4 } : { x: Math.sin(b) * 13.6, z: -Math.cos(b) * 13.6 };
  heap.r = Math.min(4.4, 1.3 + Math.sqrt(n) * 0.115);
  // What is needed first tends to lie on top, so the pieces go in from the last to the first, well shaken.
  const chance = dice(hash(`rubble ${def.id}`)), order = slots.map((o, j) => ({ k: o.k, key: j + (chance.fraction() - 0.5) * n * 0.7 })).sort((p, q) => q.key - p.key);
  const bricks = order.map(({ k }) => {
    // Denser in the middle, which makes a mound.
    const d = heap.r * chance.fraction() ** 0.72, t = chance.fraction() * Math.PI * 2, lean = chance.fraction() * 0.75 - 0.1;
    return { k, x: heap.x + Math.cos(t) * d, z: heap.z + Math.sin(t) * d, ry: chance.fraction() * Math.PI * 2, rx: lean, rz: chance.fraction() * 0.7 - 0.35 };
  });
  const t = chance.fraction() * Math.PI * 2, lost = { x: heap.x + Math.cos(t) * heap.r * 0.4, z: heap.z + Math.sin(t) * heap.r * 0.4, under: Math.floor(n * 0.3) };
  return { i, def, plan, x, z, yaw, slots, bricks, heap, lost, kinds: plan.kinds, reachOut: Math.max(plan.W ?? 0, plan.D ?? 0, (plan.R ?? 0) * 2) * U / 2 };
};
const LAID_OUT = SITES.map(layOut);
const PIECES = LAID_OUT.reduce((n, s) => n + s.slots.length, 0);
// How flat a piece can lie in the heap, and how wide.
const lies = size => ({ thick: Math.min(...size), wide: (size[0] + size[1] + size[2] - Math.min(...size) - Math.max(...size)) });

// One building and its heap in a running game.
class Site {
  constructor(base, season) {
    Object.assign(this, base);
    this.season = season;
    this.laid = new Uint8Array(this.slots.length);
    // For each piece: 0 in the heap, 1 carried, 2 laid.
    this.state = new Uint8Array(this.bricks.length);
    this.y = new Float32Array(this.bricks.length);
    this.covered = new Uint8Array(this.bricks.length);
    this.found = false;
    this.version = 0;
    this.settle();
    this.refresh();
  }
  get left() { return this.slots.length - this.count; }
  get done() { return this.count === this.slots.length; }
  colour(k) { return this.def.colours[this.kinds[k].role]?.[this.season % 4] ?? null; }
  kindName(k) {
    const c = this.colour(k), name = SHAPES[this.kinds[k].shape].name;
    return c ? `${c} ${name}` : name[0].toUpperCase() + name.slice(1);
  }
  // Which slots can be filled now, and what they want.
  refresh() {
    this.count = 0;
    const left = Array(this.plan.stages).fill(0);
    this.slots.forEach((s, i) => { if (this.laid[i]) this.count++; else left[s.stage]++; });
    this.stage = left.findIndex(n => n > 0);
    this.open = [];
    this.wants = this.kinds.map(() => 0);
    this.togo = this.kinds.map(() => 0);
    this.loose = this.kinds.map(() => 0);
    this.slots.forEach((s, i) => {
      if (this.laid[i]) return;
      this.togo[s.k]++;
      if (s.stage === this.stage && s.needs.every(n => this.laid[n])) { this.open.push(i); this.wants[s.k]++; }
    });
    for (let i = 0; i < this.state.length; i++) if (!this.state[i]) this.loose[this.bricks[i].k]++;
  }
  // Lets the heap come to rest: every piece on whatever lies under it.
  settle() {
    const { heap } = this, n = Math.ceil((heap.r + 1.6) / CELL) * 2, high = this.high ??= new Float32Array(n * n);
    this.side = n;
    high.fill(0);
    const cell = (x, z) => [Math.floor((x - heap.x) / CELL + n / 2), Math.floor((z - heap.z) / CELL + n / 2)];
    const each = (b, wide, use) => {
      const [cx, cz] = cell(b.x, b.z), r = Math.max(1, Math.round(wide / 2 / CELL));
      for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && z >= 0 && x < n && z < n && (x - cx) ** 2 + (z - cz) ** 2 <= r * r + 0.5) use(z * n + x);
    };
    this.bricks.forEach((b, i) => {
      if (this.state[i]) return;
      const { thick, wide } = lies(this.kinds[b.k].size);
      let sum = 0, cells = 0;
      each(b, wide, c => { sum += high[c]; cells++; });
      const rest = sum / cells;
      this.y[i] = rest + thick * 0.55;
      each(b, wide, c => { high[c] = Math.max(high[c], rest + thick * 0.8); });
    });
    this.bricks.forEach((b, i) => { const [x, z] = cell(b.x, b.z); this.covered[i] = high[z * n + x] > this.y[i] + 0.42 ? 1 : 0; });
    this.version++;
  }
  // How high one stands on the heap here.
  mound(x, z) {
    const n = this.side, u = (x - this.heap.x) / CELL + n / 2 - 0.5, v = (z - this.heap.z) / CELL + n / 2 - 0.5;
    if (u < 1 || v < 1 || u >= n - 2 || v >= n - 2) return 0;
    const x0 = Math.floor(u), z0 = Math.floor(v);
    let sum = 0;
    for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) sum += this.high[(z0 + b) * n + x0 + a];
    return sum / 16;
  }
  get lostSeen() {
    if (this.found) return false;
    let gone = 0;
    for (let i = 0; i < this.state.length; i++) if (this.state[i]) gone++;
    return gone >= this.lost.under;
  }
}

const whole = (v, max = Infinity) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const size = (v, max = 1e12) => (Number.isFinite(v) && v > 0 ? Math.min(max, v) : 0);
const pack = bits => {
  let out = '';
  for (let i = 0; i < bits.length; i += 4) out += ((bits[i] ? 1 : 0) + (bits[i + 1] ? 2 : 0) + (bits[i + 2] ? 4 : 0) + (bits[i + 3] ? 8 : 0)).toString(16);
  return out;
};
const unpack = (text, n) => {
  const out = new Uint8Array(n);
  if (typeof text !== 'string') return out;
  for (let i = 0; i < n; i++) out[i] = (parseInt(text[i >> 2], 16) || 0) >> (i % 4) & 1;
  return out;
};
const HOME = { x: 1.2, z: 6.4, yaw: 0, pitch: -0.12 };

class Sim {
  constructor(data = {}) {
    this.events = [];
    this.season = whole(data.season, 1e6);
    this.towns = whole(data.towns, 1e6);
    this.crumbs = size(data.crumbs);
    this.tools = {};
    for (const id in TOOLS) this.tools[id] = whole(data.tools?.[id], TOOLS[id].max);
    this.gifts = new Set(Array.isArray(data.gifts) ? SITES.map(s => s.id).filter(id => data.gifts.includes(id)) : []);
    this.finds = new Set(Array.isArray(data.finds) ? data.finds.filter(f => Number.isInteger(f) && f >= 0 && f < 40) : []);
    this.rosettes = Array.isArray(data.rosettes) ? ROSETTES.map(r => r.id).filter(id => data.rosettes.includes(id)) : [];
    const st = data.stats ?? {};
    this.stats = { laid: whole(st.laid, 1e12), helped: whole(st.helped, 1e12), streak: whole(st.streak, 1e9), high: size(st.high, 100), whistles: whole(st.whistles, 1e9), walked: size(st.walked), time: size(st.time) };
    this.sites = LAID_OUT.map((base, i) => {
      const s = new Site(base, this.season), was = data.sites?.[i];
      if (was && typeof was === 'object') this.restore(s, was);
      if (s.done) this.gifts.add(s.def.id);
      return s;
    });
    this.town = this.sites.reduce((n, s) => n + s.count, 0);
    this.me = { ...HOME, y: 0, vy: 0, ground: true, puffs: 0, floating: false };
    if (Number.isFinite(data.x) && Number.isFinite(data.z) && Math.hypot(data.x, data.z) < EDGE) Object.assign(this.me, { x: data.x, z: data.z });
    if (Number.isFinite(data.yaw)) this.me.yaw = data.yaw % (Math.PI * 2);
    this.stacks = [];
    this.cool = 0;
    this.holding = null;
    this.streak = 0;
    this.sinceLaid = 9;
    this.whistle = 0;
    this.chime = CHIME_EVERY * 0.6;
    this.time = 0;
    this.want = null;
    this.focus = null;
    this.helpers = [];
    this.solids = new Map();
    this.sites.forEach(s => s.slots.forEach((o, i) => { if (s.laid[i]) this.wall(s, i); }));
    this.free();
    this.hire();
  }
  // A save is trusted only as far as it makes sense: no slot without what holds it up, and as many pieces gone from the heap as are laid.
  restore(s, was) {
    const laid = unpack(was.laid, s.slots.length), gone = unpack(was.gone, s.bricks.length);
    for (let stage = 0; stage < s.plan.stages; stage++) {
      const mine = s.slots.map((o, i) => i).filter(i => s.slots[i].stage === stage);
      for (let more = true; more;) {
        more = false;
        for (const i of mine) if (laid[i] && !s.laid[i] && s.slots[i].needs.every(n => s.laid[n])) { s.laid[i] = 1; more = true; }
      }
      if (mine.some(i => !s.laid[i])) break;
    }
    s.kinds.forEach((_, k) => {
      let n = 0;
      s.slots.forEach((o, i) => { if (o.k === k && s.laid[i]) n++; });
      const take = want => s.bricks.forEach((b, i) => { if (n && b.k === k && !s.state[i] && (!want || gone[i])) { s.state[i] = 2; n--; } });
      take(true);
      take(false);
    });
    s.found = was.found === true;
    s.settle();
    s.refresh();
  }
  save() {
    const { season, towns, crumbs, tools, rosettes, stats, me } = this;
    return {
      version: 1, season, towns, crumbs, tools, gifts: [...this.gifts], finds: [...this.finds], rosettes, stats, x: me.x, z: me.z, yaw: me.yaw,
      sites: this.sites.map(s => ({ laid: pack(s.laid), gone: pack(s.state.map(v => (v === 2 ? 1 : 0))), found: s.found })),
    };
  }

  // ---- what you are able to do ----
  get done() { return this.sites.filter(s => s.done).length; }
  get armsHold() { return [4, 5, 7, 9, 12, 15, 19, 24, 30][this.tools.arms]; }
  get basketHolds() { return this.gifts.has('stables') ? [6, 9, 13, 18, 24, 32, 42][this.tools.basket] : 0; }
  get holds() { return this.armsHold + this.basketHolds; }
  get fast() { return this.golden ? 2 : 1; }
  get golden() { return this.gifts.has('clock') && this.chime < 0; }
  get pace() { return 0.32 / 1.17 ** this.tools.paws / this.fast; }
  get grabReach() { return 3.6 + this.tools.reach * 0.75; }
  get layReach() { return 5.5 + this.tools.reach * 1.1; }
  get speed() { return 4 * (1 + this.tools.feet * 0.13) * (this.golden ? 1.25 : 1); }
  get helperCount() { return (this.gifts.has('cottage') ? 1 : 0) + (this.gifts.has('school') ? 1 : 0) + (this.gifts.has('cottage') ? this.tools.helpers : 0); }
  get antLoad() { return 10 + this.tools.ants * 7; }
  get antRest() { return 40 - this.tools.ants * 4; }
  get worth() { return (this.gifts.has('dairy') ? 1.5 : 1) * (this.gifts.has('bandstand') ? 1 + Math.min(50, this.streak) / 50 : 1); }
  get load() { return this.stacks.reduce((n, s) => n + s.list.length * this.sites[s.s].kinds[s.k].load, 0); }
  // Two places to choose from at any time, the town hall last.
  unlocked(s) { return s.i === SITES.length - 1 ? this.done >= SITES.length - 2 : s.i < this.done + 2 && (s.i < 2 || this.sites[0].done); }
  needsFirst(s) { return s.i === SITES.length - 1 ? SITES.length - 2 - this.done : Math.max(1, s.i - this.done - 1); }
  cost(id) { return this.tools[id] >= TOOLS[id].max ? Infinity : TOOLS[id].cost(this.tools[id]); }
  offered(id) { return !TOOLS[id].after || this.gifts.has(TOOLS[id].after); }
  canBuy(id) { return this.gifts.has('well') && this.offered(id) && this.crumbs >= this.cost(id); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.crumbs -= this.cost(id);
    this.tools[id]++;
    this.hire();
    return true;
  }
  hire() {
    while (this.helpers.length < this.helperCount) {
      const n = this.helpers.length;
      this.helpers.push({ n, x: -1.5 - n * 0.7, z: 4 - n * 0.4, yaw: 0, walk: 0, job: null, wait: 0.5 + n * 0.4 });
    }
  }

  // ---- walking ----
  wall(s, i) {
    const o = s.slots[i];
    if (SHAPES[s.kinds[o.k].shape].ghostly) return;
    const r = Math.hypot(o.size[0], o.size[2]) / 2 + WIDE;
    for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) for (let z = Math.floor(o.z - r); z <= Math.floor(o.z + r); z++) {
      const key = x * 1000 + z;
      if (!this.solids.has(key)) this.solids.set(key, []);
      this.solids.get(key).push(o);
    }
  }
  // What one of this height at x, z would stand on, and whether something is in the way.
  feel(x, z, y) {
    let floor = 0, blocked = false;
    // Nobody gets stuck at a heap: one can always climb over it.
    for (const s of this.sites) if (!s.done && Math.hypot(x - s.heap.x, z - s.heap.z) < s.heap.r + 1.6) floor = Math.max(floor, s.mound(x, z));
    for (const o of this.solids.get(Math.floor(x) * 1000 + Math.floor(z)) ?? []) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      const lean = Math.abs(o.rx) > 0.1, hx = o.size[0] / 2, hz = lean ? o.size[2] / 2 * Math.cos(o.rx) : o.size[2] / 2;
      const px = Math.max(-hx, Math.min(hx, lx)), pz = Math.max(-hz, Math.min(hz, lz));
      if ((lx - px) ** 2 + (lz - pz) ** 2 > WIDE * WIDE) continue;
      const mid = o.y - (lean ? Math.tan(o.rx) * pz : 0), top = mid + o.size[1] / 2, low = mid - o.size[1] / 2;
      if (top <= y + STEP) floor = Math.max(floor, top);
      else if (low < y + TALL) blocked = true;
    }
    for (const l of LANDMARKS) if (Math.hypot(x - l.x, z - l.z) < l.r + WIDE) blocked = true;
    if (Math.hypot(x, z) > EDGE) blocked = true;
    return { floor, blocked };
  }
  // Puts you somewhere you can stand, if you are inside something.
  free() {
    const m = this.me;
    if (Math.hypot(m.x, m.z) > EDGE - 0.1 || LANDMARKS.some(l => Math.hypot(m.x - l.x, m.z - l.z) < l.r + WIDE)) Object.assign(m, HOME);
    for (let y = m.y; y < 14; y += 0.1) {
      const f = this.feel(m.x, m.z, y);
      if (!f.blocked) { m.y = Math.max(y, f.floor); break; }
    }
  }
  goHome() { Object.assign(this.me, HOME, { y: 0, vy: 0 }); this.free(); }
  look(dx, dy) {
    this.me.yaw -= dx;
    this.me.pitch = Math.max(-1.35, Math.min(1.3, this.me.pitch - dy));
  }
  // `ahead` and `side` from -1 to 1.
  walk(dt, ahead, side) {
    const m = this.me, l = Math.max(1, Math.hypot(ahead, side)), by = this.speed * dt / l;
    const dx = (-Math.sin(m.yaw) * ahead + Math.cos(m.yaw) * side) * by, dz = (-Math.cos(m.yaw) * ahead - Math.sin(m.yaw) * side) * by;
    // Small steps, so that nobody passes through a wall. Along one axis if both do not work.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12)), x0 = m.x, z0 = m.z;
    for (let i = 0; i < steps; i++) {
      for (const [ax, az] of [[dx, dz], [dx, 0], [0, dz]]) {
        if (!ax && !az) continue;
        const x = m.x + ax / steps, z = m.z + az / steps;
        if (this.feel(x, z, m.y).blocked) continue;
        m.x = x;
        m.z = z;
        break;
      }
    }
    const went = Math.hypot(m.x - x0, m.z - z0);
    this.stats.walked += went;
    m.went = went / Math.max(dt, 1e-6);
  }
  jump() {
    const m = this.me;
    if (m.ground) { m.vy = 4.6; m.ground = false; m.puffs = 0; this.events.push({ type: 'jump' }); } else if (this.gifts.has('windmill') && m.puffs < 2) { m.vy = 5.4; m.puffs++; this.events.push({ type: 'puff' }); }
  }
  fall(dt, hold) {
    const m = this.me, f = this.feel(m.x, m.z, m.y);
    m.vy -= 12 * dt;
    m.floating = hold && !m.ground && m.vy < -0.9 && this.gifts.has('windmill');
    if (m.floating) m.vy = -0.9;
    // A step up is smooth, and so is a step down.
    if (m.y < f.floor) { m.y = Math.min(f.floor, m.y + dt * 5); m.vy = Math.max(0, m.vy); m.ground = true; }
    const next = m.y + m.vy * dt;
    if (m.vy > 0 && this.feel(m.x, m.z, next).blocked) { m.vy = 0; return; }
    if (next <= f.floor + (m.ground ? 0.3 : 0) && m.vy <= 0) {
      if (!m.ground && m.vy < -3) this.events.push({ type: 'land' });
      m.y = m.ground ? Math.max(f.floor, m.y - dt * 5) : f.floor;
      m.vy = 0;
      m.ground = true;
    } else { m.y = next; if (m.vy <= 0 || !m.ground) m.ground = false; }
    if (m.ground) this.stats.high = Math.max(this.stats.high, m.y);
  }

  // ---- aiming. A ray is { x, y, z } from the eye, one long. ----
  get eye() { return { x: this.me.x, y: this.me.y + EYE, z: this.me.z }; }
  ahead() { const m = this.me, c = Math.cos(m.pitch); return { x: -Math.sin(m.yaw) * c, y: Math.sin(m.pitch), z: -Math.cos(m.yaw) * c }; }
  // The best thing near the ray. `spread` is how far off it may be, in radians. `only` is 'grab' or 'lay' while a press goes on.
  target(ray, spread = 0.12, only = null) {
    const e = this.eye, held = this.stacks[0];
    let best = null, least = Infinity;
    const off = (x, y, z, r) => {
      const dx = x - e.x, dy = y - e.y, dz = z - e.z, d = Math.hypot(dx, dy, dz) || 0.01, along = (dx * ray.x + dy * ray.y + dz * ray.z) / d;
      return [Math.max(0, Math.acos(Math.max(-1, Math.min(1, along))) - r / d), d];
    };
    const seen = s => this.unlocked(s) && !s.done, lit = only === 'lay' ? null : this.lit;
    if (only !== 'lay') for (const s of this.sites) {
      if (s.done && s.found || !this.unlocked(s) || Math.hypot(s.heap.x - e.x, s.heap.z - e.z) > this.grabReach + s.heap.r + 1) continue;
      if (only !== 'grab' && s.lostSeen) {
        const [a, d] = off(s.lost.x, s.mound(s.lost.x, s.lost.z) + 0.3, s.lost.z, 0.45);
        if (d < this.grabReach + 1 && a < 0.12 && a < least) { least = a - 0.4; best = { type: 'lost', s: s.i, x: s.lost.x, y: s.mound(s.lost.x, s.lost.z) + 0.3, z: s.lost.z }; }
      }
      const same = only === 'grab' && held?.s === s.i ? held.k : null, full = held && this.load >= this.holds ? 0.12 : 0;
      if (only === 'grab' && held && held.s !== s.i) continue;
      for (let i = 0; i < s.bricks.length; i++) {
        const b = s.bricks[i];
        if (s.state[i] || same !== null && b.k !== same) continue;
        const [a, d] = off(b.x, s.y[i], b.z, 0.17);
        if (d > this.grabReach || a > spread) continue;
        // Something of the kind you hold is what you most likely mean.
        // The kind that lights up wriggles out from under the others, or a buried one could never be reached with bare arms.
        const glows = lit?.s === s.i && lit.k === b.k, score = a + d * 0.012 + (s.covered[i] ? (glows ? 0.02 : 0.22) : 0) - (held?.s === s.i && held.k === b.k ? 0.05 : 0) - (glows ? 0.08 : 0) + (s.wants[b.k] ? 0 : 0.05) + full;
        if (score < least) { least = score; best = { type: 'brick', s: s.i, i, k: b.k, x: b.x, y: s.y[i], z: b.z }; }
      }
    }
    if (only !== 'grab') for (const s of this.sites) {
      if (!seen(s) || Math.hypot(s.x - e.x, s.z - e.z) > this.layReach + s.reachOut + 2) continue;
      const kinds = this.stacks.filter(q => q.s === s.i).map(q => q.k);
      if (!kinds.length) continue;
      for (const i of s.open) {
        const o = s.slots[i];
        if (!kinds.includes(o.k) || Math.hypot(o.x - e.x, o.z - e.z) > this.layReach) continue;
        const [a, d] = off(o.x, o.y, o.z, Math.max(o.size[0], o.size[1]) * 0.45);
        if (a > spread * 1.5) continue;
        const score = a + d * 0.012 - (o.k === kinds[0] ? 0.05 : 0.02);
        if (score < least) { least = score; best = { type: 'slot', s: s.i, i, k: o.k, x: o.x, y: o.y, z: o.z }; }
      }
    }
    return best;
  }
  // A press. Go on with hold() until release(). Returns what was done, or null.
  press(ray, spread = 0.12) {
    this.release();
    const t = this.target(ray, spread);
    if (!t) return this.nothing(ray);
    if (t.type === 'lost') { this.find(this.sites[t.s]); return 'lost'; }
    this.holding = t.type === 'brick' ? 'grab' : 'lay';
    if (t.type === 'brick') this.makeRoom(t);
    this.cool = 0;
    this.act(t);
    return this.holding;
  }
  // Why a press did nothing, so that the page can explain.
  nothing(ray) {
    const e = this.eye;
    let best = null, least = 0.3;
    for (const s of this.sites) if (!s.done) for (const [what, x, y, z, r] of [['heap', s.heap.x, 0.5, s.heap.z, s.heap.r], ['site', s.x, 1.4, s.z, s.reachOut + 0.5]]) {
      const dx = x - e.x, dy = y - e.y, dz = z - e.z, d = Math.hypot(dx, dy, dz), a = Math.acos(Math.max(-1, Math.min(1, (dx * ray.x + dy * ray.y + dz * ray.z) / d))) - Math.atan(r / d);
      if (a < least && d < 16) { least = a; best = { type: 'nothing', what, s: s.i, locked: !this.unlocked(s), empty: !this.stacks.length, far: d - r > (what === 'heap' ? this.grabReach : this.layReach) }; }
    }
    if (best) this.events.push(best);
    return null;
  }
  hold(ray, dt, spread = 0.34) {
    this.cool -= dt;
    if (!this.holding || this.cool > 0) return false;
    const t = this.target(ray, spread, this.holding);
    if (!t) { this.cool = 0; return false; }
    return this.act(t);
  }
  release() { this.holding = null; this.saidFull = false; }
  act(t) {
    const s = this.sites[t.s];
    this.focus = s.i;
    if (this.cool < -0.1) this.cool = 0;
    this.cool += this.pace;
    if (t.type === 'brick') {
      if (!this.room(t.s, t.k)) {
        if (!this.saidFull) this.events.push({ type: 'full' });
        this.saidFull = true;
        return false;
      }
      this.take(s, t.i, 'me');
      for (let n = 0; n < this.tools.scoop && this.room(t.s, t.k); n++) {
        const i = this.nearest(s, t.k, t.x, t.z, 1.6 + this.tools.scoop * 0.3);
        if (i < 0) break;
        this.take(s, i, 'me');
      }
      s.settle();
      s.refresh();
    } else {
      this.layFrom(s, t.k, t.i);
      for (let n = 0; n < this.tools.trowel; n++) {
        if (!this.stacks.some(q => q.s === s.i && q.k === t.k)) break;
        // Neighbours, nearest first.
        let best = -1, least = 2.2 + this.tools.trowel * 0.4;
        for (const i of s.open) { const o = s.slots[i], d = Math.hypot(o.x - t.x, (o.y - t.y) * 1.5, o.z - t.z); if (o.k === t.k && d < least) { least = d; best = i; } }
        if (best < 0) break;
        this.layFrom(s, t.k, best);
      }
    }
    return true;
  }
  nearest(s, k, x, z, far = Infinity) {
    let best = -1, least = far;
    s.bricks.forEach((b, i) => {
      if (s.state[i] || b.k !== k) return;
      const d = Math.hypot(b.x - x, b.z - z) + (s.covered[i] ? 0.8 : 0);
      if (d < least) { least = d; best = i; }
    });
    return best;
  }
  // Is there room for one more? Without the snail you hold one kind at a time.
  room(si, k) {
    const load = this.sites[si].kinds[k].load;
    if (!this.stacks.length) return true;
    if (!this.basketHolds && !this.stacks.some(q => q.s === si && q.k === k)) return false;
    return this.load + load <= this.holds;
  }
  // Pressing another kind means you want that one now: what does not fit goes back.
  makeRoom(t) {
    const at = this.stacks.findIndex(q => q.s === t.s && q.k === t.k);
    if (at > 0) this.stacks.unshift(...this.stacks.splice(at, 1));
    if (at >= 0 || this.room(t.s, t.k)) return;
    if (!this.basketHolds) { this.putBack(); return; }
    // The snail gives up what no slot is waiting for first, then whatever there is least of.
    const list = [...this.stacks].sort((a, b) => (this.sites[a.s].wants[a.k] > 0) - (this.sites[b.s].wants[b.k] > 0) || a.list.length - b.list.length);
    while (list.length && !this.room(t.s, t.k)) this.putBack(list.shift());
  }
  take(s, i, by) {
    s.state[i] = 1;
    const { k } = s.bricks[i];
    let q = this.stacks.find(o => o.s === s.i && o.k === k);
    if (!q) this.stacks.unshift(q = { s: s.i, k, list: [] });
    q.list.push(i);
    this.events.push({ type: 'grab', s: s.i, i, k, by, n: q.list.length });
  }
  putBack(only = null) {
    const back = this.stacks.filter(q => !only || q === only), sites = new Set();
    for (const q of back) for (const i of q.list) { this.sites[q.s].state[i] = 0; sites.add(this.sites[q.s]); this.events.push({ type: 'back', s: q.s, i, k: q.k }); }
    this.stacks = this.stacks.filter(q => !back.includes(q));
    for (const s of sites) { s.settle(); s.refresh(); }
    return back.length > 0;
  }
  layFrom(s, k, slot) {
    const at = this.stacks.findIndex(q => q.s === s.i && q.k === k), q = this.stacks[at];
    if (at > 0) this.stacks.unshift(...this.stacks.splice(at, 1));
    const i = q.list.pop();
    if (!q.list.length) this.stacks.splice(this.stacks.indexOf(q), 1);
    this.streak = this.sinceLaid < 2.5 ? this.streak + 1 : 1;
    this.sinceLaid = 0;
    this.stats.streak = Math.max(this.stats.streak, this.streak);
    this.lay(s, slot, i, 'me');
  }
  lay(s, slot, i, by) {
    const o = s.slots[slot], pay = s.kinds[o.k].load * this.worth * (1 + s.i * 0.12);
    s.laid[slot] = 1;
    s.state[i] = 2;
    this.wall(s, slot);
    this.crumbs += pay;
    this.town++;
    this.stats.laid++;
    if (by !== 'me') this.stats.helped++;
    this.events.push({ type: 'lay', s: s.i, i, slot, k: o.k, by, streak: this.streak, pay, x: o.x, y: o.y, z: o.z });
    const was = s.stage;
    s.refresh();
    if (s.done) this.finish(s);
    else if (s.stage !== was) this.events.push({ type: 'stage', s: s.i });
    if (this.want && this.want.s === s.i && !s.togo[this.want.k]) this.want = null;
    // Nobody gets walled in.
    if (Math.hypot(o.x - this.me.x, o.z - this.me.z) < 3) this.free();
    this.award();
  }
  finish(s) {
    const bonus = Math.round(s.slots.length * 0.6 * (1 + s.i * 0.12)), fresh = !this.gifts.has(s.def.id), open = this.sites.filter(q => this.unlocked(q)).length;
    this.crumbs += bonus;
    this.gifts.add(s.def.id);
    this.hire();
    for (const h of this.helpers) if (h.job?.s === s.i) h.job = null;
    this.focus = null;
    this.events.push({ type: 'done', s: s.i, bonus, fresh, town: this.done === SITES.length, open });
  }
  find(s) {
    s.found = true;
    const id = (this.season % 4) * 10 + s.i, fresh = !this.finds.has(id), pay = (40 + 25 * s.i) * (fresh ? 1 : 0.5);
    this.finds.add(id);
    this.crumbs += pay;
    this.events.push({ type: 'lost', s: s.i, id, name: lostName(this.season % 4, s.i), pay, fresh });
    this.award();
  }
  award() {
    for (const r of ROSETTES) {
      if (this.rosettes.includes(r.id)) continue;
      const [n, need] = r.of(this);
      if (n < need) continue;
      this.rosettes.push(r.id);
      this.crumbs += 50;
      this.events.push({ type: 'rosette', name: r.name, text: r.text });
    }
  }

  // ---- what to do next ----
  // The place you are busy with, or else the nearest that is open.
  get current() {
    if (this.stacks.length && !this.sites[this.stacks[0].s].done) return this.sites[this.stacks[0].s];
    if (this.focus !== null && !this.sites[this.focus].done) return this.sites[this.focus];
    const { x, z } = this.me;
    return this.sites.filter(s => !s.done && this.unlocked(s)).sort((a, b) => Math.hypot(a.heap.x - x, a.heap.z - z) - Math.hypot(b.heap.x - x, b.heap.z - z))[0] ?? null;
  }
  // The kinds that can be laid now on a site, the most wanted first, without what you carry already.
  wanted(s) {
    return s.kinds.map((_, k) => ({ k, open: s.wants[k], left: s.togo[k], held: this.stacks.find(q => q.s === s.i && q.k === k)?.list.length ?? 0 }))
      .filter(w => w.open > 0).sort((a, b) => b.open - a.open || a.k - b.k);
  }
  // The kind that lights up in the heap.
  get lit() {
    const s = this.current;
    if (!s) return null;
    if (this.want && this.want.s === s.i && s.loose[this.want.k]) return this.want;
    const held = this.stacks[0];
    if (held && held.s === s.i && s.loose[held.k] && this.load < this.holds && s.togo[held.k] > held.list.length) return { s: s.i, k: held.k };
    const w = this.wanted(s).find(q => q.held < q.open && s.loose[q.k]);
    return w ? { s: s.i, k: w.k } : null;
  }

  // ---- the ants ----
  get canWhistle() { return this.gifts.has('post') && this.whistle <= 0 && !!this.antJob(); }
  antJob() {
    const s = this.current, t = this.lit;
    if (!s || !t) return null;
    return this.room(s.i, t.k) ? { s, k: t.k } : null;
  }
  blow() {
    if (!this.canWhistle) return false;
    const { s, k } = this.antJob();
    let n = 0;
    for (; n < this.antLoad && this.room(s.i, k); n++) {
      const i = this.nearest(s, k, this.me.x, this.me.z);
      if (i < 0) break;
      this.take(s, i, 'ants');
    }
    s.settle();
    s.refresh();
    this.focus = s.i;
    this.whistle = this.antRest;
    this.stats.whistles++;
    this.events.push({ type: 'whistle', n });
    this.award();
    return true;
  }

  // ---- helpers ----
  get helperHolds() { return [1, 2, 3, 5, 7, 10, 14][this.tools.helperArms]; }
  get helperSpeed() { return 1.9 * 1.22 ** this.tools.helperFeet * this.fast; }
  help(h, dt) {
    h.walk = 0;
    if (h.wait > 0) { h.wait -= dt * this.fast * 1.15 ** this.tools.helperFeet; return; }
    if (!h.job) {
      const s = this.current ?? null;
      if (!s) { this.stroll(h, dt); return; }
      // Something nobody else is fetching.
      const busy = k => this.helpers.reduce((n, o) => n + (o.job?.s === s.i && o.job.k === k ? o.job.want : 0), 0);
      const kinds = this.wanted(s).map(w => ({ k: w.k, n: Math.min(w.open - w.held - busy(w.k), s.loose[w.k]) })).filter(w => w.n > 0);
      if (!kinds.length) { this.stroll(h, dt); return; }
      const pick = kinds[h.n % Math.min(2, kinds.length)];
      h.job = { s: s.i, k: pick.k, want: Math.min(pick.n, Math.max(1, Math.floor(this.helperHolds / s.kinds[pick.k].load))), list: [], go: 'heap' };
    }
    const j = h.job, s = this.sites[j.s];
    if (j.go === 'heap') {
      const a = Math.atan2(s.x - s.heap.x, s.z - s.heap.z) + (h.n - 1) * 0.45;
      if (!this.step(h, s.heap.x + Math.sin(a) * s.heap.r * 0.85, s.heap.z + Math.cos(a) * s.heap.r * 0.85, dt)) return;
      while (j.list.length < j.want) {
        const i = this.nearest(s, j.k, h.x, h.z);
        if (i < 0) break;
        s.state[i] = 1;
        j.list.push(i);
        this.events.push({ type: 'grab', s: s.i, i, k: j.k, by: h.n, n: j.list.length });
      }
      if (!j.list.length) { h.job = null; h.wait = 0.4; return; }
      s.settle();
      s.refresh();
      j.go = 'site';
      h.wait = 0.5;
      return;
    }
    const dx = s.heap.x - s.x, dz = s.heap.z - s.z, d = Math.hypot(dx, dz), out = s.reachOut + 1.3, turn = (h.n - 1) * 0.35;
    const ux = dx / d, uz = dz / d;
    if (!this.step(h, s.x + (ux * Math.cos(turn) - uz * Math.sin(turn)) * out, s.z + (uz * Math.cos(turn) + ux * Math.sin(turn)) * out, dt)) return;
    // Nearest to the middle of the heap's side.
    let best = -1, least = Infinity;
    for (const i of s.open) { const o = s.slots[i], far = Math.hypot(o.x - h.x, o.z - h.z) + o.y * 0.5; if (o.k === j.k && far < least) { least = far; best = i; } }
    if (best < 0) {
      for (const i of j.list) { s.state[i] = 0; this.events.push({ type: 'back', s: s.i, i, k: j.k }); }
      s.settle();
      s.refresh();
      h.job = null;
      h.wait = 0.6;
      return;
    }
    const i = j.list.pop();
    h.wait = 0.55;
    if (!j.list.length) h.job = null;
    this.lay(s, best, i, h.n);
  }
  step(h, x, z, dt) {
    const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), by = this.helperSpeed * dt;
    if (d < 0.12) return true;
    h.yaw = Math.atan2(dx, dz);
    h.walk = 1;
    const k = Math.min(1, by / d);
    h.x += dx * k;
    h.z += dz * k;
    return d <= by;
  }
  stroll(h, dt) {
    const a = this.time * 0.12 + h.n * 1.7;
    this.step(h, Math.sin(a) * 5, Math.cos(a) * 5, dt * 0.5);
  }

  // `move` is { ahead, side, hold }.
  tick(dt, move = { ahead: 0, side: 0, hold: false }) {
    this.time += dt;
    this.stats.time += dt;
    this.sinceLaid += dt;
    if (this.sinceLaid > 2.5) this.streak = 0;
    if (this.whistle > 0) { this.whistle -= dt; if (this.whistle <= 0) this.events.push({ type: 'rested' }); }
    if (this.gifts.has('clock') && this.done < SITES.length) {
      const was = this.chime;
      this.chime -= dt;
      if (was > 0 && this.chime <= 0) this.events.push({ type: 'chime' });
      if (this.chime < -CHIME_LONG) this.chime = CHIME_EVERY;
    }
    this.walk(dt, move.ahead, move.side);
    this.fall(dt, move.hold);
    for (const h of this.helpers) this.help(h, dt);
  }
  // The town is finished and the ball comes back: another season, other colours. Everything you own stays.
  nextSeason() {
    if (this.done < SITES.length) return false;
    const next = new Sim({ ...this.save(), season: this.season + 1, towns: this.towns + 1, sites: null, x: null, z: null });
    for (const key of Object.keys(next)) if (key !== 'events') this[key] = next[key];
    this.award();
    return true;
  }
}
