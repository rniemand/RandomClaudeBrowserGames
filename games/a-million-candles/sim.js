// The rules of A Million Candles: cakes, candles, helpers, upgrades, checking saves. No page, drawing or sound.
// x goes right and z goes down the screen. A cake is a grid of cells, with at most one candle in each.

// ---- cakes ----
// The first ten hold exactly a million candles together. `gap` is the space between candles.
// `icing` is the top, `sponge` the inside, `trim` the piped writing.
const CAKES = [
  { name: 'Cupcake', shape: 'round', count: 250, gap: 0.76, icing: 0xffb3d1, sponge: 0xc98544, trim: 0xffffff, words: ['HI!'] },
  { name: 'Jam Sponge', shape: 'square', count: 1250, gap: 0.68, icing: 0xfff0d2, sponge: 0xe9b45c, trim: 0xe0314f, words: ['HAPPY', 'BIRTHDAY'] },
  { name: 'Doughnut', shape: 'ring', count: 4000, gap: 0.6, icing: 0xff7fae, sponge: 0xdf9d4c, trim: 0xffffff, words: [] },
  { name: 'Strawberry Heart', shape: 'heart', count: 9500, gap: 0.54, icing: 0xff5c74, sponge: 0xffd9c2, trim: 0xffffff, words: ['YOU ARE', 'OLD'] },
  { name: 'Chocolate Bear', shape: 'bear', count: 20000, gap: 0.5, icing: 0x8f5231, sponge: 0x5c3018, trim: 0xffe3b0, words: ['REALLY', 'OLD'] },
  { name: 'Lemon Star', shape: 'star', count: 40000, gap: 0.46, icing: 0xffe15c, sponge: 0xfff3c4, trim: 0xff7a2f, words: ['DO NOT', 'LICK'] },
  { name: 'Mint Flower', shape: 'flower', count: 75000, gap: 0.43, icing: 0x8fe8c0, sponge: 0x6b3b22, trim: 0x1d7a5c, words: ['WHO', 'LICKED', 'THIS?'] },
  { name: 'Blueberry Cloud', shape: 'cloud', count: 130000, gap: 0.41, icing: 0x86a8ff, sponge: 0xf5dca0, trim: 0xffffff, words: ['STILL', 'MORE', 'CAKE'] },
  { name: 'Toffee Cog', shape: 'cog', count: 220000, gap: 0.39, icing: 0xeda24a, sponge: 0x9a5a28, trim: 0x5b2a10, words: ['HALF', 'WAY!'] },
  { name: 'The Big One', shape: 'frill', count: 500000, gap: 0.37, icing: 0xfff2f5, sponge: 0xff9fbe, trim: 0xe6376b, words: ['ONE', 'MILLION', 'YEARS'] },
  { name: 'Next Year’s Cake', shape: 'round', count: 1, gap: 0.76, icing: 0xbfe3ff, sponge: 0xe9b45c, trim: 0xe0314f, words: ['', '+1'] },
];
const MILLION = 10; // How many cakes make up the million.
// After those, others bring their cakes, for ever.
const FRIENDS = ['The troll next door', 'Auntie Scales', 'The oldest tortoise', 'A very wise rock', 'The sea monster', 'Granny Yeti', 'The moon', 'A grumpy volcano'];
const FLAVOURS = [[0xffb3d1, 0xc98544, 0xffffff], [0x8fe8c0, 0x6b3b22, 0x1d7a5c], [0xffe15c, 0xfff3c4, 0xff7a2f], [0x86a8ff, 0xf5dca0, 0xffffff], [0xc99bff, 0xffd9c2, 0x5a2a86], [0x8f5231, 0x5c3018, 0xffe3b0]];
const cakeAt = index => {
  if (index < CAKES.length) return CAKES[index];
  const chance = dice(hash(`candles ${index}`));
  const friend = FRIENDS[(index - CAKES.length) % FRIENDS.length], count = chance.between(60000, 190000);
  const [icing, sponge, trim] = chance.pick(FLAVOURS);
  return { name: `${friend}’s cake`, friend, shape: chance.pick(Object.keys(SHAPES).filter(s => s !== 'square')), count, gap: 0.41, icing, sponge, trim, words: chance.pick([['YUM'], ['MIND THE', 'CANDLES'], ['WOW'], ['HAPPY', 'BIRTHDAY'], ['NO', 'DRAGONS']]) };
};
const before = index => { let n = 0; for (let i = 0; i < index; i++) n += cakeAt(i).count; return n; };

// How far the edge is in each direction. The angle 0 points up the screen, and a quarter turn points right.
const TURN = Math.PI * 2;
const wave = a => Math.abs(((a / TURN) % 1 + 1) % 1 * 2 - 1); // 1 at angle 0, 0 opposite
const heart = (() => {
  const steps = 1440, at = new Array(steps).fill(0);
  for (let i = 0; i < 40000; i++) {
    const t = (i / 40000) * TURN, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5;
    const k = Math.floor(((Math.atan2(x, y) / TURN + 1) % 1) * steps);
    at[k] = Math.max(at[k], Math.hypot(x, y) / 13);
  }
  for (let i = 0; i < steps; i++) if (!at[i]) at[i] = at[(i + steps - 1) % steps] || at[(i + 1) % steps];
  return a => at[Math.floor(((a / TURN) % 1 + 1) % 1 * steps) % steps];
})();
const SHAPES = {
  round: () => 1,
  ring: () => 1,
  square: a => (Math.abs(Math.cos(a)) ** 7 + Math.abs(Math.sin(a)) ** 7) ** (-1 / 7),
  heart,
  bear: a => 1 + 0.42 * (Math.exp(-(((Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - 0.8) / 0.27) ** 4))),
  star: a => 0.6 + 0.62 * wave(a * 5) ** 1.35,
  flower: a => 0.86 + 0.24 * Math.abs(Math.cos(a * 3)) ** 0.8,
  cloud: a => 0.9 + 0.16 * Math.abs(Math.sin(a * 4)) ** 0.7,
  cog: a => 0.96 + 0.09 * Math.tanh(4 * Math.cos(a * 10)),
  frill: a => 0.97 + 0.04 * Math.cos(a * 24),
};
const HOLE = 0.36;

// ---- candles ----
// The number in a cell: 0 none, then these.
const PLAIN = 1, STRIPY = 2, GOLD = 3, FIZZER = 4;
const WORTH = [0, 1, 3, 25, 5];
const TUG = [0, 1, 2.5, 2, 1];
const PATCH = 8; // Cells along the side of a patch. Patches make it quick to find what is left.
const DONE = 0.02; // When this share is left, Gramps blows the rest away.

class Cake {
  constructor(index) {
    this.index = index;
    this.def = cakeAt(index);
    const { count, gap, shape } = this.def;
    this.count = count;
    this.gap = gap;
    this.edge = SHAPES[shape];
    this.hole = shape === 'ring' ? HOLE : 0;
    const chance = dice(hash(`candles cake ${index}`));
    let area = 0;
    for (let i = 0; i < 720; i++) area += (this.edge((i / 720) * TURN) ** 2 * TURN) / 1440;
    area -= Math.PI * this.hole ** 2;
    this.r = Math.max(6, Math.sqrt((count * gap * gap) / area) * 1.005);
    const free = this.count > 1;
    this.numbers = [];
    this.guests = [];
    this.carts = [];
    for (;; this.r *= 1.01) {
      this.furnish(dice(hash(`candles things ${index}`)), free);
      if (this.plant(chance, free)) break;
    }
    this.left = count;
    this.version = 0; // Goes up whenever a candle goes.
    this.dirty = new Set(); // Patches that changed, for the picture.
  }
  // Is a place on the cake, and at least `margin` from the edge?
  inside(x, z, margin = 0) {
    const d = Math.hypot(x, z);
    if (d < this.hole * this.r + (this.hole ? margin : 0)) return false;
    return d <= this.edge(Math.atan2(x, -z)) * this.r - margin;
  }
  // The nearest place that is on the cake, looking from the middle.
  keep(x, z, margin) {
    const d = Math.hypot(x, z) || 1e-6, most = this.edge(Math.atan2(x, -z)) * this.r - margin, least = this.hole ? this.hole * this.r + margin : 0;
    const k = Math.min(Math.max(d, least), most) / d;
    return [x * k, z * k];
  }
  furnish(chance, free) {
    const { r } = this, things = [];
    const [sx, sz] = this.keep(0, r * 0.62, 2);
    this.start = [sx, sz];
    const place = (space, margin) => {
      let best = [sx, sz], far = -1;
      for (let i = 0; i < 40; i++) {
        const x = (chance.fraction() * 2 - 1) * r * 1.3, z = (chance.fraction() * 2 - 1) * r * 1.3;
        if (!this.inside(x, z, margin)) continue;
        const d = Math.min(...things.map(t => Math.hypot(t.x - x, t.z - z) - t.space));
        if (d > far) [best, far] = [[x, z], d];
        if (d > space * 6) break;
      }
      const t = { x: best[0], z: best[1], space };
      things.push(t);
      return t;
    };
    // The first cart is beside the start, where it hides nobody.
    const [cx, cz] = this.keep(sx - 3, sz + 0.4, 1.8), cart = { x: cx, z: cz, space: 1.7 };
    things.push(cart);
    this.carts = [cart];
    if (!free) { this.numbers = []; this.guests = []; return; }
    const area = this.count * this.gap ** 2, more = Math.round(area / 3300);
    // Carts are spread evenly: each new one goes far from the others.
    for (let i = 0; i < more; i++) {
      let best = null, far = 0;
      for (let k = 0; k < 60; k++) {
        const x = (chance.fraction() * 2 - 1) * r * 1.2, z = (chance.fraction() * 2 - 1) * r * 1.2;
        if (!this.inside(x, z, 4)) continue;
        const d = Math.min(...this.carts.map(c => Math.hypot(c.x - x, c.z - z)));
        if (d > far) [best, far] = [{ x, z, space: 1.7 }, d];
      }
      if (best) { this.carts.push(best); things.push(best); }
    }
    this.numbers = Array.from({ length: Math.min(12, 1 + this.index) }, () => ({ ...place(0.75, 1.3), digit: chance.upTo(10), tug: 0, out: false }));
    this.guests = this.index < MILLION ? [0, 1].map(k => ({ ...place(0.7, 1.3), who: 1 + this.index * 2 + k, found: false })) : [];
    this.things = things;
  }
  // Puts exactly `count` candles on. False if they do not fit.
  plant(chance, free) {
    const { gap, count, r } = this;
    let wide = 0;
    for (let i = 0; i < 360; i++) wide = Math.max(wide, this.edge((i / 360) * TURN));
    const n = Math.ceil((wide * r * 2) / gap / PATCH + 1) * PATCH;
    this.n = n;
    this.half = (n * gap) / 2;
    this.cells = new Uint8Array(n * n);
    if (!free) {
      const i = this.cellAt(0, 0);
      this.cells[i] = PLAIN;
      this.order = new Uint32Array([i]);
    } else {
      const can = [], near = new Uint8Array(n * n);
      for (const t of this.things) this.disc(t.x, t.z, t.space, i => { near[i] = 1; }, true);
      for (let i = 0; i < n * n; i++) if (!near[i] && this.inside(this.x(i), this.z(i), 0.22)) can.push(i);
      if (can.length < count) return false;
      this.order = new Uint32Array(count);
      const stripes = Math.min(0.3, 0.04 * this.index), fizz = this.index < 1 ? 0 : 0.0011 + 0.002 / this.index;
      // Leaves out just enough of them, anywhere.
      let need = count, k = 0;
      for (let c = 0; c < can.length; c++) {
        if (chance.fraction() * (can.length - c) >= need) continue;
        need--;
        const roll = chance.fraction();
        this.cells[can[c]] = roll < fizz ? FIZZER : roll < fizz + 0.004 ? GOLD : roll < fizz + 0.004 + stripes ? STRIPY : PLAIN;
        this.order[k++] = can[c];
      }
    }
    this.pn = n / PATCH;
    this.patches = new Uint8Array(this.pn * this.pn);
    for (const i of this.order) this.patches[this.patch(i)]++;
    this.full = Uint8Array.from(this.patches);
    return true;
  }
  patch(i) { return Math.floor(Math.floor(i / this.n) / PATCH) * this.pn + Math.floor((i % this.n) / PATCH); }
  // Candles stand a little off the middle of their cell, always by the same amount.
  x(i) { return ((i % this.n) + 0.5 + ((Math.imul(i + 1, 0x9e3779b1) >>> 16) / 65536 - 0.5) * 0.6) * this.gap - this.half; }
  z(i) { return (Math.floor(i / this.n) + 0.5 + ((Math.imul(i + 7, 0x85ebca6b) >>> 16) / 65536 - 0.5) * 0.6) * this.gap - this.half; }
  cellAt(x, z) {
    const c = Math.floor((x + this.half) / this.gap), r = Math.floor((z + this.half) / this.gap);
    return c < 0 || r < 0 || c >= this.n || r >= this.n ? -1 : r * this.n + c;
  }
  // Calls fn(cell, distance squared) for the candles within `r` of a place.
  disc(x, z, r, fn, empty = false) {
    const { n, gap, half, cells } = this, clamp = v => Math.max(0, Math.min(n - 1, v));
    const c0 = clamp(Math.floor((x - r + half) / gap) - 1), c1 = clamp(Math.floor((x + r + half) / gap) + 1);
    const r0 = clamp(Math.floor((z - r + half) / gap) - 1), r1 = clamp(Math.floor((z + r + half) / gap) + 1);
    for (let row = r0; row <= r1; row++) {
      for (let i = row * n + c0, end = row * n + c1; i <= end; i++) {
        if (!cells[i] && !empty) continue;
        const d = (this.x(i) - x) ** 2 + (this.z(i) - z) ** 2;
        if (d <= r * r) fn(i, d);
      }
    }
  }
  take(i) {
    const kind = this.cells[i];
    if (!kind) return 0;
    this.cells[i] = 0;
    const p = this.patch(i);
    this.patches[p]--;
    this.dirty.add(p);
    this.left--;
    this.version++;
    return kind;
  }
  // The nearest candle, more or less. It prefers places where many are left. (fx, fz) is a direction to prefer.
  near(x, z, fx = 0, fz = 0) {
    const { pn, patches, half } = this, size = PATCH * this.gap;
    let best = -1, low = Infinity;
    for (let p = 0; p < patches.length; p++) {
      if (!patches[p]) continue;
      const dx = ((p % pn) + 0.5) * size - half - x, dz = (Math.floor(p / pn) + 0.5) * size - half - z, d = Math.hypot(dx, dz);
      const score = d + 3 * (1 - patches[p] / this.full[p]) - 0.35 * (dx * fx + dz * fz);
      if (score < low) [best, low] = [p, score];
    }
    if (best < 0) return null;
    const start = Math.floor(best / pn) * PATCH * this.n + (best % pn) * PATCH;
    let cell = -1;
    low = Infinity;
    for (let r = 0; r < PATCH; r++) for (let c = 0; c < PATCH; c++) {
      const i = start + r * this.n + c;
      if (!this.cells[i]) continue;
      const d = (this.x(i) - x) ** 2 + (this.z(i) - z) ** 2;
      if (d < low) [cell, low] = [i, d];
    }
    return { x: this.x(cell), z: this.z(cell) };
  }
  // Which candles still stand, six to a character.
  pack() {
    let text = '';
    for (let k = 0; k < this.order.length; k += 6) {
      let v = 0;
      for (let b = 0; b < 6; b++) if (k + b < this.order.length && this.cells[this.order[k + b]]) v |= 1 << b;
      text += String.fromCharCode(v + 48);
    }
    return text;
  }
  unpack(text) {
    if (typeof text !== 'string' || text.length !== Math.ceil(this.order.length / 6)) return;
    for (let k = 0; k < this.order.length; k++) {
      const v = text.charCodeAt(Math.floor(k / 6)) - 48;
      if (v < 0 || v > 63) return;
      if (!(v & (1 << k % 6))) this.take(this.order[k]);
    }
  }
}

// ---- upgrades ----
// `wide` is how far a tool reaches, `pull` how many plain candles it pulls in a second.
const TOOLS = [
  { name: 'Bare hands', wide: 0.8, pull: 4.5 },
  { name: 'Sugar tongs', wide: 0.9, pull: 10 },
  { name: 'Giant fork', wide: 1.05, pull: 20 },
  { name: 'Garden rake', wide: 1.25, pull: 42 },
  { name: 'Whizzy whisk', wide: 1.5, pull: 85 },
  { name: 'Candle hoover', wide: 1.85, pull: 170 },
  { name: 'Lawnmower', wide: 2.3, pull: 340 },
  { name: 'Tractor', wide: 2.9, pull: 680 },
  { name: 'Hover scoop', wide: 3.7, pull: 1400 },
  { name: 'Flying saucer', wide: 5, pull: 5000 },
];
// `from` is the cake on which it appears in the shop. The price of a level is cost × grow ^ level.
const UPS = {
  tool: { name: 'Tool', about: 'Pulls more candles', max: TOOLS.length - 1, cost: 60, grow: 3.6, from: 0 },
  wagon: { name: 'Longer train', about: 'Carries more candles', max: 10, cost: 30, grow: 3.4, from: 0 },
  skates: { name: 'Fast skates', about: 'You go faster', max: 8, cost: 90, grow: 3.8, from: 0 },
  wax: { name: 'Posh wax', about: 'Candles pay more', max: 10, cost: 160, grow: 3.4, from: 1 },
  pie: { name: 'Custard pies', about: 'Throw them. SPLAT!', max: 9, cost: 200, grow: 3.6, from: 1 },
  jelly: { name: 'Helper jelly', about: 'Hops about and helps', max: 10, cost: 700, grow: 3.05, from: 2 },
  beans: { name: 'Jelly beans', about: 'Jellies get bigger', max: 8, cost: 3000, grow: 3.3, from: 3 },
  pepper: { name: 'Pepper', about: 'Makes Gramps sneeze', max: 8, cost: 6000, grow: 3, from: 4 },
  post: { name: 'Rocket post', about: 'Your train empties itself', max: 5, cost: 35000, grow: 3.4, from: 5 },
};
// After each cake Gramps gives one of three presents. Each works for the rest of the game.
const GIFTS = [
  { id: 'arms', name: 'Bendy arms', about: 'Your tool reaches 15% wider' },
  { id: 'fizz', name: 'Extra fizz', about: 'Rocket candles make bangs 50% bigger' },
  { id: 'speed', name: 'Lemonade', about: 'You go 15% faster' },
  { id: 'pies', name: 'Three pies', about: 'Throw three pies at once' },
  { id: 'coins', name: 'Lucky penny', about: 'All candles pay 25% more' },
  { id: 'gold', name: 'Gold polish', about: 'Gold candles pay four times as much' },
  { id: 'room', name: 'Shoehorn', about: 'Your train carries 50% more' },
  { id: 'bounce', name: 'Trampoline', about: 'Jellies hop 40% faster' },
  { id: 'jellies', name: 'Two more jellies', about: 'For ever, and for free' },
  { id: 'stripes', name: 'Stripy socks', about: 'Stripy candles pay double' },
  { id: 'sneeze', name: 'Feather', about: 'Gramps sneezes 50% wider' },
  { id: 'numbers', name: 'Abacus', about: 'Number candles pay three times as much' },
];
// The first and the last are here from the start. Two of the others are lost on each of the first ten cakes, in this order.
const GUESTS = [
  { id: 'penguin', name: 'Pudding the penguin', line: '' },
  { id: 'frog', name: 'Gulp the frog', line: 'I came for the flies.' },
  { id: 'ghost', name: 'Boo the ghost', line: 'You could see me? Bother.' },
  { id: 'cactus', name: 'Spike the cactus', line: 'Nobody would dance with me.' },
  { id: 'robot', name: 'Beep the robot', line: 'I counted the candles. Twice.' },
  { id: 'snowman', name: 'Drip the snowman', line: 'It is quite warm in here.' },
  { id: 'cow', name: 'Doris the cow', line: 'I brought the milk.' },
  { id: 'octopus', name: 'Inky the octopus', line: 'I can hold eight slices.' },
  { id: 'toast', name: 'Crispin the toast', line: 'I am here to make a toast.' },
  { id: 'pickle', name: 'Vinnie the pickle', line: 'I was in a bit of a pickle.' },
  { id: 'alien', name: 'Zorp the alien', line: 'Your planet tastes nice.' },
  { id: 'teapot', name: 'Dame Spout', line: 'I have been steaming with worry.' },
  { id: 'lion', name: 'Curly the lion', line: 'Do you like my hair?' },
  { id: 'astronaut', name: 'Major Tim', line: 'I needed more space.' },
  { id: 'banana', name: 'Split the banana', line: 'Mind you do not slip on me.' },
  { id: 'bat', name: 'Fang the bat', line: 'I was only hanging around.' },
  { id: 'sheep', name: 'Baabara the sheep', line: 'I counted myself to sleep.' },
  { id: 'parrot', name: 'Polly the pirate', line: 'X marks the cake.' },
  { id: 'knight', name: 'Sir Clank', line: 'I came to fight a dragon. He gave me cake.' },
  { id: 'mushroom', name: 'Morel the mushroom', line: 'I am a fun guy.' },
  { id: 'baby', name: 'Sizzle the baby dragon', line: 'Is Gramps really a MILLION?' },
  { id: 'duck', name: 'Custard the duck', line: '' },
];
const STARTERS = [0, GUESTS.length - 1];

// Whole numbers from a save, within limits.
const whole = (v, low, high, other = low) => (Number.isInteger(v) && v >= low && v <= high ? v : other);
const amount = v => (Number.isFinite(v) && v >= 0 ? v : 0);

class Sim {
  constructor(stored = {}, chance = Math.random) {
    this.chance = chance;
    const s = stored && typeof stored === 'object' ? stored : {};
    this.coins = amount(s.coins);
    this.time = amount(s.time);
    this.ups = {};
    for (const id in UPS) this.ups[id] = whole(s.ups?.[id], 0, UPS[id].max);
    const list = (v, good) => (Array.isArray(v) ? [...new Set(v.filter(good))] : []);
    this.gifts = list(s.gifts, id => GIFTS.some(g => g.id === id));
    this.guests = [...STARTERS, ...list(s.guests, g => Number.isInteger(g) && g > 0 && g < GUESTS.length - 1)];
    this.looks = STARTERS.map((own, i) => (this.guests.includes(s.looks?.[i]) ? s.looks[i] : own));
    this.events = [];
    this.players = [];
    this.setCake(whole(s.cake, 0, 1e5), s);
    this.paid = s.paid === 1; // The bonus for this cake has been given.
    this.setPlayers(1);
    // What was on the trains is sold, so nothing is lost.
    this.coins += amount(s.load);
  }
  setCake(index, s = {}) {
    this.cake = new Cake(index);
    this.cake.unpack(s.cells);
    this.cake.numbers.forEach((n, i) => { n.out = s.numbers?.[i] === 1; });
    // A guest already at the party cannot be lost again.
    for (const g of this.cake.guests) g.found = this.guests.includes(g.who);
    this.cake.dirty.clear();
    this.pies = [];
    this.bangs = [];
    this.sneeze = null;
    this.sneezeIn = 20;
    this.jellies = [];
    this.blow = 0; // Above 0 while Gramps blows away the last ones.
    this.finished = false;
    this.paid = false;
    this.offer = null;
    this.players.forEach((p, i) => this.home(p, i));
  }
  home(p, i) {
    const [x, z] = this.cake.keep(this.cake.start[0] + (i ? 1.4 : this.players.length > 1 ? -1.4 : 0), this.cake.start[1] - 1.2, 0.6);
    Object.assign(p, { x, z, fx: 0, fz: -1, ix: 0, iz: 0, go: 0, load: 0, worth: 0, budget: 0, full: false, pie: 0, posting: 0, busy: 0, combo: 0 });
  }
  setPlayers(n) {
    for (const p of this.players) this.coins += p.worth;
    this.players = Array.from({ length: n }, () => ({}));
    this.players.forEach((p, i) => this.home(p, i));
  }
  save() {
    const { cake } = this;
    return {
      version: 1, coins: Math.floor(this.coins), time: Math.round(this.time), cake: cake.index, cells: cake.pack(), paid: this.paid ? 1 : 0, numbers: cake.numbers.map(n => (n.out ? 1 : 0)),
      load: Math.floor(this.players.reduce((n, p) => n + p.worth, 0)), ups: { ...this.ups }, gifts: [...this.gifts], guests: this.guests.slice(STARTERS.length), looks: [...this.looks],
    };
  }

  // ---- numbers that the upgrades change ----
  has(gift) { return this.gifts.includes(gift); }
  // For the cake with one candle everything stays at home, or the candle would be gone before anybody saw it.
  get one() { return this.cake.count === 1; }
  get level() { return this.one ? 0 : this.ups.tool; }
  get tool() { return TOOLS[this.level]; }
  get wide() { return this.tool.wide * (this.has('arms') ? 1.15 : 1); }
  get speed() { return this.one ? 4 : (4 + this.ups.skates * 0.85) * (this.has('speed') ? 1.15 : 1); }
  get room() { return Math.round(40 * 1.9 ** this.ups.wagon * (this.has('room') ? 1.5 : 1)); }
  get wagons() { return this.one ? 1 : 1 + this.ups.wagon; }
  get pay() { return 1.3 ** this.ups.wax * (this.has('coins') ? 1.25 : 1); }
  get pieWide() { return 1.5 + this.ups.pie * 0.6; }
  get pieWait() { return 7 - this.ups.pie * 0.4; }
  get jellyCount() { return this.one ? 0 : this.ups.jelly + (this.has('jellies') ? 2 : 0); }
  get jellyWide() { return 0.65 + this.ups.beans * 0.2; }
  get sneezeWait() { return 60 * 0.87 ** (this.ups.pepper - 1); }
  get sneezeWide() { return (4 + this.ups.pepper * 1.5) * (this.has('sneeze') ? 1.5 : 1); }
  get fizzWide() { return (1.7 + Math.min(this.cake.index, 9) * 0.22) * (this.has('fizz') ? 1.5 : 1); }
  get pulled() { return before(this.cake.index) + this.cake.count - this.cake.left; }
  worthOf(kind) { return WORTH[kind] * this.pay * (kind === GOLD && this.has('gold') ? 4 : kind === STRIPY && this.has('stripes') ? 2 : 1); }
  numberPay() { return Math.ceil(this.cake.count * 0.012 * this.pay * (this.has('numbers') ? 3 : 1)) + 10; }

  // ---- shop ----
  open(id) { return this.cake.index >= UPS[id].from || this.ups[id] > 0; }
  cost(id) {
    const { cost, grow, max } = UPS[id], level = this.ups[id];
    if (level >= max) return null;
    const c = cost * grow ** level, round = 10 ** Math.max(0, Math.floor(Math.log10(c)) - 1);
    return Math.round(c / round) * round;
  }
  canBuy(id) { return this.open(id) && this.cost(id) !== null && this.coins >= this.cost(id); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.coins -= this.cost(id);
    this.ups[id]++;
    return true;
  }

  // ---- players ----
  // y points up the screen.
  steer(i, x, y) {
    const p = this.players[i];
    if (!p) return;
    const l = Math.hypot(x, y);
    p.go = Math.min(1, l);
    p.ix = l ? x / l : 0;
    p.iz = l ? -y / l : 0;
  }
  throwPie(i) {
    const p = this.players[i];
    if (!p || !this.ups.pie || this.one || p.pie > 0 || this.blow || this.finished) return false;
    p.pie = this.pieWait;
    const far = 2.2 + this.wide + this.pieWide * 0.8;
    for (const turn of this.has('pies') ? [0, -0.75, 0.75] : [0]) {
      const c = Math.cos(turn), s = Math.sin(turn), dx = p.fx * c - p.fz * s, dz = p.fx * s + p.fz * c;
      const [x, z] = this.cake.keep(p.x + dx * far, p.z + dz * far, 0.4);
      this.pies.push({ x0: p.x, z0: p.z, x, z, t: 0, i });
    }
    this.events.push({ type: 'throw', i });
    return true;
  }
  // Sells one candle at once. Tools put candles on the train instead.
  sell(cell) {
    const x = this.cake.x(cell), z = this.cake.z(cell), kind = this.cake.take(cell);
    if (!kind) return 0;
    if (kind === FIZZER) this.light(x, z);
    const coins = this.worthOf(kind);
    this.coins += coins;
    return coins;
  }
  light(x, z) {
    this.bangs.push({ x, z, t: 0.45 });
    this.events.push({ type: 'fuse', x, z });
  }
  // Clears a circle and sells it.
  clear(x, z, r) {
    let n = 0, coins = 0;
    this.cake.disc(x, z, r, i => { coins += this.sell(i); n++; });
    return { n, coins };
  }
  work(p, i, dt) {
    const { cake, wide } = this, { pull } = this.tool;
    p.busy *= 0.9;
    p.budget = Math.min(p.budget + pull * dt, Math.max(3, pull * dt * 2));
    if (p.full) return;
    const cx = p.x + p.fx * wide * 0.55, cz = p.z + p.fz * wide * 0.55, found = [];
    cake.disc(cx, cz, wide, (c, d) => found.push([d, c]));
    if (!found.length) return;
    if (found.length > p.budget) found.sort((a, b) => a[0] - b[0]);
    const cells = [];
    for (const [, c] of found) {
      const kind = cake.cells[c];
      if (p.budget < TUG[kind]) break;
      if (p.load >= this.room) break;
      p.budget -= TUG[kind];
      const x = cake.x(c), z = cake.z(c);
      cake.take(c);
      p.load++;
      p.worth += this.worthOf(kind);
      if (kind === FIZZER) this.light(x, z);
      if (kind === GOLD) this.events.push({ type: 'gold', i, x, z, coins: Math.round(this.worthOf(GOLD)) });
      cells.push(c);
    }
    if (cells.length) {
      p.busy += cells.length;
      this.events.push({ type: 'pull', i, cells });
    }
    if (p.load >= this.room) {
      p.full = true;
      this.events.push({ type: 'full', i });
    }
  }
  deliver(p, i, part = 1) {
    const n = Math.ceil(p.load * part), coins = part === 1 ? p.worth : p.worth * (n / p.load);
    this.coins += coins;
    p.load -= n;
    p.worth = p.load ? p.worth - coins : 0;
    p.full = false;
    return { n, coins: Math.round(coins) };
  }
  walk(p, i, dt) {
    const { cake } = this;
    if (p.go > 0) {
      const turn = Math.min(1, dt * 11);
      let fx = p.fx + (p.ix - p.fx) * turn, fz = p.fz + (p.iz - p.fz) * turn;
      if (Math.hypot(fx, fz) < 0.05) { fx = p.iz; fz = -p.ix; } // Turning right round.
      const l = Math.hypot(fx, fz);
      p.fx = fx / l;
      p.fz = fz / l;
      // Candles at your feet are in the way, unless you cannot take them anyway.
      let feet = 0;
      if (!p.full) cake.disc(p.x + p.fx * 0.3, p.z + p.fz * 0.3, 0.55, () => { feet++; });
      const slow = 1 - 0.5 * Math.min(1, (feet * cake.gap ** 2) / 0.5);
      const v = this.speed * p.go * slow * dt;
      [p.x, p.z] = cake.keep(p.x + p.ix * v, p.z + p.iz * v, 0.45);
    }
    p.pie = Math.max(0, p.pie - dt);
    this.work(p, i, dt);
    if (p.load && cake.carts.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 2.3 + this.wide * 0.3)) this.events.push({ type: 'sold', i, ...this.deliver(p, i) });
    if (this.ups.post && p.load) {
      // Rockets take a wagon at a time.
      p.posting += dt * [0, 0.35, 0.6, 1, 1.7, 3][this.ups.post];
      if (p.posting >= 1) {
        p.posting = 0;
        if (p.load >= this.room / this.wagons) this.events.push({ type: 'post', i, ...this.deliver(p, i, Math.min(1, this.room / this.wagons / p.load)) });
      }
    }
    for (const n of cake.numbers) {
      if (n.out || n.tug || Math.hypot(n.x - p.x, n.z - p.z) > 1.2 + this.wide * 0.5) continue;
      n.tug = 1e-6;
      n.by = i;
      this.events.push({ type: 'tug', x: n.x, z: n.z });
    }
    for (const g of cake.guests) if (!g.found && Math.hypot(g.x - p.x, g.z - p.z) < 1.2 + this.wide * 0.4) this.meet(g, i);
  }
  meet(g, i) {
    g.found = true;
    if (!this.guests.includes(g.who)) this.guests.push(g.who);
    this.events.push({ type: 'guest', i, x: g.x, z: g.z, who: g.who });
  }
  hop(j, dt) {
    const { cake } = this;
    j.t += dt / (this.has('bounce') ? 0.6 : 0.85);
    if (j.t < 1) return;
    j.t = 0;
    j.x0 = j.x = j.x1;
    j.z0 = j.z = j.z1;
    const { n, coins } = this.clear(j.x, j.z, this.jellyWide);
    if (n) this.events.push({ type: 'plop', x: j.x, z: j.z, n, coins });
    const p = this.players[j.k % this.players.length], lost = Math.hypot(p.x - j.x, p.z - j.z) > 26;
    // Every second jelly stays near somebody, so that there is always one to be seen. The others go where they like.
    const a = this.chance() * TURN, to = j.k % 2 === 0 && lost ? { x: p.x + Math.sin(a) * 6, z: p.z + Math.cos(a) * 6 } : cake.near(j.x + Math.sin(a) * 4, j.z + Math.cos(a) * 4);
    if (!to) return;
    const dx = to.x - j.x, dz = to.z - j.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, lost && j.k % 2 === 0 ? 9 : 2.6 + this.jellyWide);
    [j.x1, j.z1] = cake.keep(j.x + (dx / d) * step, j.z + (dz / d) * step, 0.4);
  }
  sneezes(dt) {
    const { cake } = this;
    if (!this.sneeze) {
      if (!this.ups.pepper || this.one || (this.sneezeIn -= dt) > 0) return;
      const p = this.players[Math.floor(this.chance() * this.players.length)], half = 16 + this.ups.pepper * 3;
      this.sneeze = { wait: 1.7, x: p.x, z: p.z - half, end: p.z + half, n: 0, coins: 0 };
      this.sneezeIn = this.sneezeWait;
      this.events.push({ type: 'tickle' });
      return;
    }
    const s = this.sneeze;
    if (s.wait > 0) {
      if ((s.wait -= dt) <= 0) this.events.push({ type: 'sneeze', x: s.x, z: s.z, end: s.end, wide: this.sneezeWide });
      return;
    }
    const to = Math.min(s.end, s.z + 48 * dt), row = z => Math.max(0, Math.min(cake.n, Math.floor((z + cake.half) / cake.gap)));
    for (let r = row(s.z); r < row(to); r++) {
      const c0 = Math.max(0, Math.floor((s.x - this.sneezeWide / 2 + cake.half) / cake.gap)), c1 = Math.min(cake.n - 1, Math.floor((s.x + this.sneezeWide / 2 + cake.half) / cake.gap));
      for (let c = c0; c <= c1; c++) if (cake.cells[r * cake.n + c]) { s.coins += this.sell(r * cake.n + c); s.n++; }
    }
    s.z = to;
    if (s.z >= s.end) {
      this.events.push({ type: 'sneezed', n: s.n, coins: Math.round(s.coins) });
      this.sneeze = null;
    }
  }
  // Where the arrow of player i points, or null.
  guide(i) {
    const { cake } = this, p = this.players[i], by = (a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);
    if (this.blow || this.finished) return null;
    if (p.full) { const c = [...cake.carts].sort(by)[0]; return { kind: 'cart', x: c.x, z: c.z }; }
    if (cake.left > cake.count * 0.5 && cake.count > 1) return null;
    // A lost guest is worth a walk, once there is less to hide behind.
    const g = cake.guests.filter(o => !o.found).sort(by)[0];
    if (g && cake.left < cake.count * 0.3) return { kind: 'guest', x: g.x, z: g.z };
    const c = cake.near(p.x, p.z, p.fx, p.fz);
    return c && { kind: 'candle', ...c };
  }

  step(dt) {
    const { cake } = this;
    if (this.finished) return;
    this.time += dt;
    if (this.blow) return this.blowing(dt);
    this.players.forEach((p, i) => this.walk(p, i, dt));
    for (const n of cake.numbers) {
      // Once touched, it wobbles and then comes out by itself.
      if (n.out || !n.tug || (n.tug += dt / 1.2) < 1) continue;
      n.out = true;
      const coins = this.numberPay();
      this.coins += coins;
      this.events.push({ type: 'number', i: n.by ?? 0, x: n.x, z: n.z, digit: n.digit, coins });
    }
    for (const p of this.pies) {
      if ((p.t += dt / 0.6) < 1) continue;
      this.events.push({ type: 'splat', i: p.i, x: p.x, z: p.z, r: this.pieWide, ...this.clear(p.x, p.z, this.pieWide) });
    }
    this.pies = this.pies.filter(p => p.t < 1);
    for (const b of [...this.bangs]) {
      if ((b.t -= dt) > 0) continue;
      this.events.push({ type: 'bang', x: b.x, z: b.z, r: this.fizzWide, ...this.clear(b.x, b.z, this.fizzWide) });
    }
    this.bangs = this.bangs.filter(b => b.t > 0);
    while (this.jellies.length < this.jellyCount) {
      const k = this.jellies.length, p = this.players[k % this.players.length];
      const [x, z] = cake.keep(p.x + this.chance() * 3 - 1.5, p.z + 1.5, 0.5);
      this.jellies.push({ k, x, z, x0: x, z0: z, x1: x, z1: z, t: this.chance() });
    }
    for (const j of this.jellies) this.hop(j, dt);
    this.sneezes(dt);
    if (cake.left <= cake.count * DONE) {
      if (cake.left) {
        this.blow = 1e-6;
        this.events.push({ type: 'blow' });
      } else this.finish();
    }
  }
  // Gramps blows from the top of the screen down.
  blowing(dt) {
    const { cake } = this, was = this.blow;
    this.blow += dt / 1.8;
    const from = Math.floor(Math.min(1, was) * cake.n) * cake.n, to = Math.floor(Math.min(1, this.blow) * cake.n) * cake.n;
    const cells = [];
    for (let i = from; i < to; i++) {
      if (!cake.cells[i]) continue;
      this.coins += this.worthOf(cake.take(i));
      cells.push(i);
    }
    if (cells.length) this.events.push({ type: 'blown', cells });
    if (this.blow >= 1) this.finish();
  }
  finish() {
    const { cake } = this;
    for (const g of cake.guests) if (!g.found) this.meet(g, 0);
    for (const n of cake.numbers) if (!n.out) { n.out = true; this.coins += this.numberPay(); }
    for (const p of this.players) if (p.load) this.deliver(p);
    this.bonus = Math.ceil(cake.count * 0.08 * this.pay) + 20;
    if (!this.paid) this.coins += this.bonus;
    this.paid = true;
    this.pies = [];
    this.bangs = [];
    this.sneeze = null;
    this.finished = true;
    this.offers();
    this.events.push({ type: 'done' });
  }
  // Three presents to choose from. The same three if the page is loaded again.
  offers() {
    const left = GIFTS.filter(g => !this.has(g.id) && !(g.id === 'jellies' && this.cake.index < 1) && !(['sneeze', 'bounce'].includes(g.id) && this.cake.index < 4));
    this.offer = this.cake.count > 1 ? dice(hash(`gifts ${this.cake.index} ${this.gifts.length}`)).shuffle([...left]).slice(0, 3).map(g => g.id) : [];
  }
  // On to the next cake, with one of the presents offered, if there are any.
  next(gift) {
    if (!this.finished || (this.offer.length && !this.offer.includes(gift))) return false;
    if (gift) this.gifts.push(gift);
    this.setCake(this.cake.index + 1);
    return true;
  }
}
