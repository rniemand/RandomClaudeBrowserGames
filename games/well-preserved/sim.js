// Well Preserved: the rules. No page, drawing or sound. Needs shared/random.js.
//
// The garden is a grid. x is right, y is down, and cell number i = x + y * w. Directions: 0 right, 1 down, 2 left, 3 up.
// `Sim` is one season in one garden. Its step() pushes to `events`, which main.js turns into pictures and sound.

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const back = d => (d + 2) % 4;

// ---------------------------------------------------------------- numbers to balance

const DAY = 55, NIGHT = 40; // seconds
const BELT_SPEED = 1.9; // cells a second
const GAP = 0.42; // the least distance between two things on a belt, in cells
const BELT_PRICE = 1;
const SHELF = 20; // jars on the stall's shelf: the player's lives
const HOME_LIGHT = 5.2; // how far the mist is clear at the start
const NIGHT_REFUND = 0.5; // by day everything is returned at full price
const HP_GROWTH = 0.12; // more health per night

const FRUIT = {
  r: { name: 'Raspberry', color: 0xe0315c, does: 'sticky: slows pests down' },
  l: { name: 'Lemon', color: 0xf7cf2e, does: 'sour: eats through shells' },
  c: { name: 'Chilli', color: 0xf26419, does: 'hot: keeps burning' },
  e: { name: 'Elderflower', color: 0xcfe8a9, does: 'fizzy: bursts over those nearby' },
};
// Everything a belt can carry. `power` is damage a shot, `shots` how many one makes, `price` what the stall gets for it.
const ITEMS = {};
for (const f in FRUIT) ITEMS[f] = { id: f, name: f === 'l' ? 'Lemons' : f === 'r' ? 'Raspberries' : f === 'c' ? 'Chillies' : 'Elderflowers', of: [f], step: 0, power: 5, shots: 2, price: 1 };
for (const f in FRUIT) ITEMS[f.toUpperCase()] = { id: f.toUpperCase(), name: `${FRUIT[f].name} ${f === 'l' ? 'curd' : f === 'e' ? 'jelly' : 'jam'}`, of: [f], step: 1, power: 11, shots: 4, price: 4 };
const BLENDS = { RL: 'Pink marmalade', RC: 'Hot lips', RE: 'Raspberry fizz', LC: 'Firecracker curd', LE: 'Sherbet', CE: 'Dragon jelly' };
for (const id in BLENDS) ITEMS[id] = { id, name: BLENDS[id], of: [...id.toLowerCase()], step: 2, power: 28, shots: 5, price: 16 };
const blendOf = (a, b) => (ITEMS[a + b] ? a + b : ITEMS[b + a] ? b + a : null);

// What can be built. `ups` are the prices of levels two and three.
const THINGS = {
  picker: { name: 'Picker', cost: 14, ups: [22, 45], make: 2, about: 'Picks fruit. Goes on a bush.' },
  pan: { name: 'Jam pan', cost: 30, ups: [35, 70], make: 1.9, about: 'Boils two fruit into one jar of jam.' },
  blender: { name: 'Blender', cost: 65, ups: [70, 130], make: 1.9, about: 'Turns two different jams into one jar of something fierce.' },
  slinger: { name: 'Slinger', cost: 40, ups: [45, 90], tower: true, range: 2.9, rate: 1.1, power: 1, air: true, about: 'Quick, one pest at a time. Hits flyers.' },
  ladle: { name: 'Ladle', cost: 75, ups: [75, 140], tower: true, range: 4.2, rate: 0.5, power: 1.9, splash: 1.05, air: false, about: 'Lobs far, and splashes. Cannot hit flyers.' },
  sprinkler: { name: 'Sprinkler', cost: 60, ups: [60, 115], tower: true, range: 1.75, rate: 0.9, power: 0.6, all: true, air: true, about: 'Sprays everything close by, flyers too.' },
  lantern: { name: 'Lantern', cost: 25, light: 4.1, about: 'Drives back the mist. Stays for good.' },
};
const LANTERN_STEP = 8; // each lantern costs this much more than the one before
const CAP = 20; // shots a tower holds
const LEVEL = { make: [1, 1.5, 2.1], power: [1, 1.45, 2], range: [0, 0.3, 0.6], cap: [1, 1.4, 1.8] };

// `cost` is what one takes out of a night's budget, `bite` the jars it takes off the shelf.
const PESTS = {
  slug: { name: 'Slug', hp: 30, speed: 0.55, armour: 0, bite: 1, cost: 10, about: 'Slow and simple.' },
  earwig: { name: 'Earwig', hp: 22, speed: 1.15, armour: 0, bite: 1, cost: 11, about: 'Fast. Sticky raspberry slows it.' },
  snail: { name: 'Snail', hp: 42, speed: 0.42, armour: 6, bite: 1, cost: 18, about: 'Its shell stops weak shots. Sour lemon eats through it.' },
  wasp: { name: 'Wasp', hp: 26, speed: 0.75, armour: 0, bite: 1, cost: 15, fly: true, about: 'Flies straight to the stall. Ladles cannot hit it.' },
  aphid: { name: 'Aphids', hp: 9, speed: 0.7, armour: 0, bite: 1, cost: 3.4, group: true, about: 'Come in crowds. Splashes and fizz are best.' },
  caterpillar: { name: 'Caterpillar', hp: 85, speed: 0.5, armour: 0, bite: 2, cost: 30, heal: 0.06, about: 'Heals itself, unless it burns.' },
  beetle: { name: 'Stag beetle', hp: 190, speed: 0.38, armour: 5, bite: 4, cost: 75, heavy: true, about: 'Huge and armoured, and hard to slow.' },
  // The one that comes out when the nests are gone.
  bigSlug: { name: 'The Duchess', hp: 620, speed: 0.36, armour: 0, bite: 8, boss: true, heavy: true, about: 'A slug the size of a sofa.' },
  bigWasp: { name: 'Queen Vespa', hp: 560, speed: 0.42, armour: 0, bite: 8, boss: true, fly: true, heavy: true, about: 'Flies. Slingers and sprinklers only.' },
  bigAphid: { name: 'Old Mother Greenfly', hp: 900, speed: 0.36, armour: 0, bite: 8, boss: true, heavy: true, sheds: 'aphid', about: 'Leaves a trail of children.' },
  bigSnail: { name: 'The Brigadier', hp: 1100, speed: 0.32, armour: 14, bite: 8, boss: true, heavy: true, about: 'The thickest shell in the county.' },
  bigBeetle: { name: 'Lord Antler', hp: 2300, speed: 0.34, armour: 8, bite: 8, boss: true, heavy: true, heal: 0.004, about: 'Has never been told no.' },
};

// fruit: [kind, bushes, nearest and farthest distance from the stall]. pests: the night each kind first comes.
const GARDENS = [
  {
    id: 'kitchen', name: 'The Kitchen Garden', w: 18, h: 12, coins: 130, roads: 1, nests: 1, nest: 2200, boss: 'bigSlug', par: 8, budget: 40, growth: 1.3,
    fruit: [['r', 5, 2.5, 4.6], ['l', 4, 4.5, 8], ['r', 4, 7, 12]], rocks: 7, ponds: 0, tins: 2, pests: { slug: 1, earwig: 2, snail: 3 },
    can: ['picker', 'pan', 'slinger', 'ladle', 'lantern'], look: 'summer', about: 'Raspberries and lemons. A good place to learn the trade.',
  },
  {
    id: 'walled', name: 'The Walled Garden', w: 20, h: 13, coins: 140, roads: 1, nests: 1, nest: 3400, boss: 'bigWasp', par: 9, budget: 50, growth: 1.3,
    fruit: [['r', 5, 2.5, 4.6], ['c', 4, 4.5, 8], ['l', 4, 6, 11], ['r', 4, 8, 13]], rocks: 8, ponds: 1, tins: 2, pests: { slug: 1, wasp: 2, earwig: 3, snail: 4, caterpillar: 6 },
    can: ['picker', 'pan', 'blender', 'slinger', 'ladle', 'sprinkler', 'lantern'], look: 'brick', about: 'Adds chillies and the blender. Wasps do not use the path.',
  },
  {
    id: 'water', name: 'The Water Garden', w: 21, h: 14, coins: 150, roads: 2, nests: 1, nest: 4600, boss: 'bigAphid', par: 10, budget: 56, growth: 1.3,
    fruit: [['e', 5, 2.5, 4.8], ['r', 4, 4.5, 8], ['c', 4, 7, 12], ['e', 4, 8, 14]], rocks: 5, ponds: 4, tins: 3, pests: { slug: 1, aphid: 2, wasp: 3, earwig: 4, caterpillar: 5, beetle: 8 },
    can: ['picker', 'pan', 'blender', 'slinger', 'ladle', 'sprinkler', 'lantern'], look: 'water', about: 'Fizzy elderflower, ponds in the way, and two paths to watch.',
  },
  {
    id: 'orchard', name: 'The Old Orchard', w: 23, h: 15, coins: 160, roads: 2, nests: 2, nest: 3600, boss: 'bigSnail', par: 11, budget: 58, growth: 1.3,
    fruit: [['l', 5, 2.5, 4.8], ['e', 4, 4.5, 8], ['c', 4, 6, 11], ['l', 4, 8, 14], ['r', 4, 9, 15]], rocks: 14, ponds: 1, tins: 3, pests: { slug: 1, snail: 2, aphid: 3, earwig: 4, wasp: 5, beetle: 7 },
    can: ['picker', 'pan', 'blender', 'slinger', 'ladle', 'sprinkler', 'lantern'], look: 'autumn', about: 'Two nests, each with a path of its own. All four fruits.',
  },
  {
    id: 'frost', name: 'The Winter Garden', w: 25, h: 16, coins: 170, roads: 2, nests: 2, nest: 5000, boss: 'bigBeetle', par: 12, budget: 64, growth: 1.3,
    fruit: [['c', 5, 2.5, 4.8], ['r', 4, 4.5, 8], ['l', 4, 6, 11], ['e', 4, 8, 13], ['c', 4, 9, 16]], rocks: 12, ponds: 2, tins: 4, pests: { earwig: 1, slug: 1, snail: 3, wasp: 3, caterpillar: 4, aphid: 5, beetle: 6 },
    can: ['picker', 'pan', 'blender', 'slinger', 'ladle', 'sprinkler', 'lantern'], look: 'frost', about: 'Late in the year, and everything is hungry.',
  },
];
// Harder versions of a garden, opened by winning it.
const SPICE = [
  { name: 'Mild', hp: 1, budget: 1 },
  { name: 'Medium', hp: 1.22, budget: 1.12 },
  { name: 'Hot', hp: 1.5, budget: 1.25 },
  { name: 'Volcanic', hp: 1.9, budget: 1.4 },
];

// Recipe cards: one of three every morning, and one of three for every tin found in the mist.
const CARDS = {
  fingers: { name: 'Quick fingers', text: 'Pickers work 20% faster', max: 3 },
  boil: { name: 'Rolling boil', text: 'Pans and blenders work 30% faster', max: 3 },
  market: { name: 'Market day', text: 'The stall gets 20% more for everything', max: 3 },
  oil: { name: 'Well oiled', text: 'Belts run 30% faster', max: 2 },
  nightshift: { name: 'Night shift', text: 'Pickers, pans and blenders work 40% faster at night', max: 2 },
  sticky: { name: 'Sweet tooth', text: 'Raspberry slows pests much more', max: 2, needs: 'r' },
  sour: { name: 'Extra sour', text: 'Lemon eats twice as much shell, and stings by itself', max: 2, needs: 'l' },
  hot: { name: 'Ghost pepper', text: 'Chilli burns 50% hotter', max: 3, needs: 'c' },
  fizz: { name: 'Big bubbles', text: 'Elderflower bursts 35% wider and harder', max: 2, needs: 'e' },
  arm: { name: 'Long arm', text: 'Slingers reach half a step further and hit 15% harder', max: 3 },
  heavy: { name: 'Heavy ladle', text: 'Ladles hit 30% harder', max: 3 },
  spin: { name: 'Spring clean', text: 'Sprinklers spray 35% faster', max: 3, needs: 'sprinkler' },
  pockets: { name: 'Deep pockets', text: 'Towers hold 50% more shots', max: 2 },
  measure: { name: 'Full measure', text: 'Every fruit and jar makes one more shot', max: 2 },
  thrift: { name: 'Make do and mend', text: 'Everything costs 15% less', max: 2 },
  shelf: { name: 'Spare shelf', text: 'Puts six jars back on the shelf, even past 20', max: 9 },
  purse: { name: 'Biscuit tin', text: 'Coins now: 50, and 15 more for every night so far', max: 9 },
  windfall: { name: 'Windfall', text: 'Fruit straight off the bush hits twice as hard', max: 2 },
  purist: { name: 'Purist', text: 'Plain jam hits 30% harder', max: 3 },
  showoff: { name: 'Show-off', text: 'Blends hit 25% harder', max: 3, needs: 'blender' },
  glow: { name: 'Bright wicks', text: 'New lanterns shine one step further', max: 2 },
  grudge: { name: 'An old grudge', text: 'Nests and their queens take 35% more damage', max: 3 },
  compost: { name: 'Compost', text: 'Every pest leaves two coins', max: 3 },
};

// ---------------------------------------------------------------- the garden

// Makes the land: roads, bushes, rocks, ponds and tins. The same garden and seed always give the same land.
function makeLand(garden, seed) {
  for (let go = 0; go < 400; go++) {
    const land = tryLand(garden, dice(hash(`${garden.id} ${seed} ${go}`)));
    if (land) return land;
  }
  throw new Error(`No land for ${garden.id} ${seed}`);
}
function tryLand(garden, chance) {
  const { w, h } = garden, at = (x, y) => x + y * w;
  const ground = Array(w * h).fill('grass'), bush = Array(w * h).fill(null);
  const mirror = chance.upTo(2) === 1; // The stall is on the left while building the land.
  const stall = { x: 1, y: chance.between(Math.floor(h / 2) - 2, Math.floor(h / 2)) };
  const nests = [];
  if (garden.nests === 2) nests.push({ x: w - 3, y: chance.between(1, 2) }, { x: w - 3, y: h - 1 - chance.between(2, 3) });
  else nests.push({ x: w - 3, y: garden.roads === 2 ? Math.floor(h / 2) - chance.upTo(2) : chance.between(1, h - 3) });

  const roads = [];
  for (let r = 0; r < garden.roads; r++) {
    const nest = nests[Math.min(r, nests.length - 1)];
    // Two roads keep to their own half.
    const mid = Math.floor(h / 2), low = garden.roads === 1 ? 1 : r ? mid + 1 : 1, high = garden.roads === 1 ? h - 2 : r ? h - 2 : mid - 2;
    let x = nest.x - 1, y = nest.y + (garden.roads === 2 && garden.nests === 1 ? r : chance.upTo(2));
    const cells = [[x, y]], go = (dx, dy) => { x += dx; y += dy; cells.push([x, y]); };
    const door = stall.y + (garden.roads === 2 ? r : chance.upTo(2));
    for (;;) {
      const run = chance.between(3, 4);
      if (x - run < 6) break;
      for (let i = 0; i < run; i++) go(-1, 0);
      const spots = [];
      for (let to = low; to <= high; to++) if (Math.abs(to - y) >= 3) spots.push(to);
      if (!spots.length) continue;
      const to = chance.pick(spots);
      while (y !== to) go(0, Math.sign(to - y));
    }
    while (x > 5) go(-1, 0);
    while (y !== door) go(0, Math.sign(door - y));
    while (x > stall.x + 2) go(-1, 0);
    if (garden.roads === 1 && (cells.length < w * 1.45 || cells.length > w * 2.3)) return null;
    roads.push(cells);
  }
  for (const road of roads) for (const [x, y] of road) ground[at(x, y)] = 'road';
  const put = ({ x, y }, what) => { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ground[at(x + i, y + j)] = what; };
  put(stall, 'stall');
  for (const nest of nests) put(nest, 'nest');

  const far = (x, y) => Math.hypot(x - stall.x - 0.5, y - stall.y - 0.5);
  const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && ground[at(x, y)] === 'grass' && !bush[at(x, y)];
  // A patch of cells that hang together.
  const patch = (size, near, most, taken) => {
    for (let go = 0; go < 60; go++) {
      const x = chance.upTo(w), y = chance.upTo(h);
      if (!free(x, y) || far(x, y) < near || far(x, y) > most) continue;
      const cells = [[x, y]];
      for (let grow = 0; grow < 60 && cells.length < size; grow++) {
        const [cx, cy] = chance.pick(cells), [dx, dy] = chance.pick(DIRS), nx = cx + dx, ny = cy + dy;
        if (free(nx, ny) && far(nx, ny) >= near && far(nx, ny) <= most + 0.6 && !cells.some(c => c[0] === nx && c[1] === ny)) cells.push([nx, ny]);
      }
      if (cells.length === size) {
        for (const [cx, cy] of cells) taken(at(cx, cy));
        return true;
      }
    }
    return false;
  };
  for (const [kind, size, near, most] of garden.fruit) if (!patch(size, near, most, i => { bush[i] = kind; })) return null;
  for (let n = 0; n < garden.ponds; n++) if (!patch(chance.between(4, 7), 4, 99, i => { ground[i] = 'water'; })) return null;
  for (let n = 0; n < garden.rocks; n++) if (!patch(1, 3, 99, i => { ground[i] = chance.upTo(3) ? 'tree' : 'rock'; })) return null;
  const tins = [];
  for (let n = 0; n < garden.tins; n++) if (!patch(1, 7.5, 99, i => { tins.push(i); ground[i] = 'tin'; })) return null;
  for (const i of tins) ground[i] = 'grass';

  // A belt must be able to reach every bush.
  const seen = new Set(), queue = [];
  for (let i = 0; i < w * h; i++) if (ground[i] === 'stall') { seen.add(i); queue.push(i); }
  while (queue.length) {
    const i = queue.pop(), x = i % w, y = (i - x) / w;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, n = at(nx, ny);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(n) || (ground[n] !== 'grass' && ground[n] !== 'road')) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  for (let i = 0; i < w * h; i++) if (bush[i] && !seen.has(i)) return null;

  if (mirror) {
    const flip = i => w - 1 - (i % w) + (i - (i % w));
    const turn = list => list.map((_, i) => list[flip(i)]);
    for (const road of roads) for (const c of road) c[0] = w - 1 - c[0];
    for (const box of [stall, ...nests]) box.x = w - 2 - box.x;
    return { w, h, ground: turn(ground), bush: turn(bush), roads, stall, nests, tins: tins.map(flip) };
  }
  return { w, h, ground, bush, roads, stall, nests, tins };
}

// ---------------------------------------------------------------- a season

const inside = (value, low, high, other) => (Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : other);

class Sim {
  constructor({ garden = 0, seed = 1, spice = 0, daily = null } = {}) {
    Object.assign(this, { index: garden, garden: GARDENS[garden], seed, spice, daily });
    const land = makeLand(this.garden, seed);
    Object.assign(this, land);
    this.size = this.w * this.h;
    this.events = [];
    this.time = 0; // seconds into this day and night
    this.night = 1;
    this.coins = this.garden.coins;
    this.shelf = SHELF;
    this.cards = {};
    this.drafts = 0; // cards still to be picked
    this.dealt = 0;
    this.offer = null;
    this.hidden = Array(this.size).fill(true);
    this.things = []; // what the player built
    this.at = Array(this.size).fill(null); // the thing on each cell, the stall and nests included
    this.belts = Array(this.size).fill(null);
    this.lanterns = 0;
    this.pests = [];
    this.shots = [];
    this.queue = [];
    this.over = null; // 'won' or 'lost'
    this.boss = false; // the last one has come out
    this.undos = [];
    this.tally = { sold: 0, fired: 0, pests: 0, earned: 0 };
    this.known = new Set(); // things that have been on a belt
    this.home = { k: 'stall', x: land.stall.x, y: land.stall.y };
    this.hives = land.nests.map((n, i) => ({ k: 'nest', x: n.x, y: n.y, i, hp: this.nestHp, max: this.nestHp, sent: 0 }));
    for (const b of [this.home, ...this.hives]) for (const i of this.square(b)) this.at[i] = b;
    // Roads run through cell middles, from the nest to the stall's edge.
    this.flights = this.hives.map(n => {
      const from = [n.x + 0.5, n.y + 0.5], to = [this.home.x + 0.5, this.home.y + 0.5];
      return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) - 1 };
    });
    this.light(this.home.x + 0.5, this.home.y + 0.5, HOME_LIGHT);
    this.events.length = 0;
    this.rewire();
  }

  // ---- numbers after cards ----
  has(card) { return this.cards[card] ?? 0; }
  get heat() { return SPICE[this.spice]; }
  get nestHp() { return Math.round(this.garden.nest * SPICE[this.spice].hp); }
  get dark() { return this.time >= DAY; }
  get beltSpeed() { return BELT_SPEED * (1 + 0.3 * this.has('oil')); }
  get beltPrice() { return BELT_PRICE; }
  cost(k) {
    const base = THINGS[k].cost + (k === 'lantern' ? LANTERN_STEP * this.lanterns : 0);
    return Math.round(base * (1 - 0.15 * this.has('thrift')));
  }
  upCost(b) {
    const up = THINGS[b.k]?.ups?.[b.level];
    return up === undefined ? null : Math.round(up * (1 - 0.15 * this.has('thrift')));
  }
  worth(b) { return Math.floor(b.paid * (this.dark ? NIGHT_REFUND : 1)); }
  price(item) { return ITEMS[item].price * (1 + 0.2 * this.has('market')); }
  range(b) { return THINGS[b.k].range + LEVEL.range[b.level] + (b.k === 'slinger' ? 0.5 * this.has('arm') : 0); }
  rate(b) { return THINGS[b.k].rate * (b.k === 'sprinkler' ? 1 + 0.35 * this.has('spin') : 1); }
  cap(b) { return Math.round(CAP * LEVEL.cap[b.level] * (1 + 0.5 * this.has('pockets'))); }
  shotsOf(item) { return ITEMS[item].shots + this.has('measure'); }
  power(b, item) {
    const { step, power } = ITEMS[item];
    const extra = step === 0 ? 1 + this.has('windfall') : step === 1 ? 1 + 0.3 * this.has('purist') : 1 + 0.25 * this.has('showoff');
    const own = b.k === 'slinger' ? 1 + 0.15 * this.has('arm') : b.k === 'ladle' ? 1 + 0.3 * this.has('heavy') : 1;
    return power * extra * own * THINGS[b.k].power * LEVEL.power[b.level];
  }
  // How long one piece of work takes.
  making(b) {
    const cards = b.k === 'picker' ? 1 + 0.2 * this.has('fingers') : 1 + 0.3 * this.has('boil');
    return THINGS[b.k].make / (LEVEL.make[b.level] * cards * (this.dark ? 1 + 0.4 * this.has('nightshift') : 1));
  }

  // ---- the grid ----
  square(b) { return b.k === 'stall' || b.k === 'nest' ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => b.x + i + (b.y + j) * this.w) : [b.x + b.y * this.w]; }
  next(i, d) {
    const x = (i % this.w) + DIRS[d][0], y = Math.floor(i / this.w) + DIRS[d][1];
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : x + y * this.w;
  }
  way(a, b) {
    for (let d = 0; d < 4; d++) if (this.next(a, d) === b) return d;
    return -1;
  }
  solid(i) { return this.ground[i] === 'rock' || this.ground[i] === 'tree' || this.ground[i] === 'water'; }
  light(x, y, reach) {
    const cells = [];
    for (let i = 0; i < this.size; i++) {
      if (!this.hidden[i] || Math.hypot((i % this.w) - x, Math.floor(i / this.w) - y) > reach) continue;
      this.hidden[i] = false;
      cells.push(i);
      const tin = this.tins.indexOf(i);
      if (tin >= 0) {
        this.tins.splice(tin, 1);
        this.drafts++;
        this.events.push({ type: 'tin', i });
      }
    }
    // A nest or the whole stall shows up as soon as part of it does.
    for (const n of this.hives ?? []) if (this.square(n).some(i => !this.hidden[i])) for (const i of this.square(n)) if (this.hidden[i]) { this.hidden[i] = false; cells.push(i); }
    if (cells.length) this.events.push({ type: 'light', cells, x, y });
  }

  // ---- building ----
  // Why something cannot go there, or null if it can.
  refuse(k, i) {
    if (i < 0) return 'Out of the garden';
    if (this.hidden[i]) return 'Too misty. Put a lantern nearby';
    if (this.at[i]) return 'Something is there already';
    if (this.solid(i)) return this.ground[i] === 'water' ? 'That is a pond' : 'Something is in the way';
    if (this.ground[i] === 'road') return 'The path must stay clear. Belts can cross it';
    if (k === 'picker' && !this.bush[i]) return 'Pickers go on a bush';
    // A pan or blender may be dropped on a belt, and joins the line.
    if (this.belts[i] && !((k === 'pan' || k === 'blender') && this.belts[i].length === 1)) return 'A belt runs here';
    if (this.coins < this.cost(k)) return 'Not enough coins';
    return null;
  }
  place(k, i) {
    if (!this.garden.can.includes(k) || this.refuse(k, i)) return null;
    const paid = this.cost(k);
    this.coins -= paid;
    const b = this.build(k, i % this.w, Math.floor(i / this.w));
    b.paid = paid;
    if (this.belts[i]) {
      const [lane] = this.belts[i];
      b.under = { outs: lane.outs, taps: lane.taps };
      this.belts[i] = null;
      // The belts that went on from here now start at the machine.
      for (const d of lane.outs) {
        const n = this.next(i, d), to = n < 0 ? null : this.laneFor(n, d);
        if (to && !to.taps.includes(d)) to.taps.push(d);
      }
    }
    if (k === 'lantern') {
      this.lanterns++;
      this.light(b.x, b.y, THINGS.lantern.light + this.has('glow'));
    } else this.remember({ placed: b, paid });
    this.rewire();
    this.events.push({ type: 'build', b });
    return b;
  }
  build(k, x, y) {
    const b = { k, x, y, level: 0, paid: 0, turn: 0 };
    if (k === 'picker') Object.assign(b, { fruit: this.bush[x + y * this.w], work: 0, out: [] });
    else if (k === 'pan' || k === 'blender') Object.assign(b, { stock: {}, work: 0, doing: null, out: [] });
    else if (THINGS[k].tower) Object.assign(b, { load: [], wait: 0, look: 0, aim: 0, only: null });
    this.things.push(b);
    this.at[x + y * this.w] = b;
    return b;
  }
  upgrade(b) {
    const cost = this.upCost(b);
    if (cost === null || this.coins < cost) return false;
    this.coins -= cost;
    b.paid += cost;
    b.level++;
    this.events.push({ type: 'upgrade', b });
    return true;
  }
  remove(b, quiet) {
    const n = this.things.indexOf(b);
    if (n < 0 || b.k === 'lantern') return false;
    const back = this.worth(b);
    this.coins += back;
    this.things.splice(n, 1);
    const i = b.x + b.y * this.w;
    this.at[i] = null;
    if (b.under) this.belts[i] = [{ ...b.under, items: [], turn: 0 }];
    if (!quiet) this.undos.length = 0;
    this.rewire();
    this.events.push({ type: 'remove', x: b.x, y: b.y, back });
    return true;
  }

  // ---- belts ----
  // A cell has one lane, or two that cross. A lane goes out one way or more, and takes turns between them.
  // `taps` are the directions in which a machine beside it puts things on.
  // The lane that something moving in direction d would get onto, or null.
  laneFor(i, d) {
    const b = this.belts[i];
    if (!b) return null;
    if (b.length === 2) return b.find(l => l.outs[0] === d) ?? null;
    return b[0].outs.includes(back(d)) ? null : b[0];
  }
  // The directions in which things come onto a cell.
  feeds(i) {
    const list = [];
    for (let d = 0; d < 4; d++) {
      const n = this.next(i, back(d));
      if (n < 0) continue;
      if (this.belts[n]?.some(l => l.outs.includes(d))) list.push(d);
      else if (this.at[n]?.to?.some(t => t.i === i)) list.push(d);
    }
    return list;
  }
  // May a new belt cross the one on cell i, going in direction d?
  crosses(i, d) {
    const b = this.belts[i];
    return b?.length === 1 && b[0].outs.length === 1 && b[0].outs[0] % 2 !== d % 2 && !b[0].taps.some(t => t % 2 === d % 2) && !this.feeds(i).some(f => f % 2 === d % 2);
  }
  takesBelt(b) { return !!b && b.k !== 'picker' && b.k !== 'nest' && b.k !== 'lantern'; }
  canStart(i) {
    if (i < 0 || this.hidden[i]) return false;
    const b = this.at[i];
    return b ? b.k === 'picker' || b.k === 'pan' || b.k === 'blender' : this.belts[i]?.length === 1;
  }
  open(i) { return !this.hidden[i] && !this.at[i] && !this.solid(i); }
  // The cheapest way to lead a belt that ends with `trail` on to cell `to`. Returns the cells after the trail, or null.
  // `weight` can make some cells dearer or cheaper, which only the simulated players use.
  route(trail, to, weight = null) {
    if (this.hidden[to]) return null;
    const used = new Set(trail), start = trail.at(-1);
    const came = trail.length > 1 ? this.way(trail.at(-2), start) : -1;
    const best = new Map(), heap = [[0, start, came, null]];
    const straight = trail.length > 1 && !!this.belts[start];
    while (heap.length) {
      let least = 0;
      for (let n = 1; n < heap.length; n++) if (heap[n][0] < heap[least][0]) least = n;
      const state = heap[least];
      heap[least] = heap.at(-1);
      heap.pop();
      const [cost, i, came] = state;
      if (i === to) {
        const cells = [];
        for (let s = state; s[3]; s = s[3]) cells.unshift(s[1]);
        return cells;
      }
      for (let d = 0; d < 4; d++) {
        // A belt that crosses another goes straight on.
        if (came >= 0 && (d === back(came) || (d !== came && (i !== start || straight) && this.belts[i]))) continue;
        const n = this.next(i, d);
        if (n < 0 || used.has(n) || this.hidden[n]) continue;
        let extra = 0;
        if (n === to) {
          if (this.at[n] ? !this.takesBelt(this.at[n]) : this.belts[n] ? !this.laneFor(n, d) && !this.crosses(n, d) : this.solid(n)) continue;
        } else {
          if (!this.open(n)) continue;
          if (this.belts[n]) {
            if (!this.crosses(n, d)) continue;
            extra = 6;
          }
        }
        const total = cost + 10 + extra + (came >= 0 && d !== came ? 1 : 0) + (weight ? weight(n) : 0), key = n * 4 + d;
        if (total >= (best.get(key) ?? 1e9) || total > 2000) continue;
        best.set(key, total);
        heap.push([total, n, d, state]);
      }
    }
    return null;
  }
  // Follows a finger: returns the trail led on to cell `to`, or cut back if it is on the trail already.
  extend(trail, to) {
    const seen = trail.indexOf(to);
    if (seen >= 0) return trail.slice(0, seen + 1);
    if (to < 0) return trail;
    let from = trail;
    // Past a machine or a belt that was joined, the way there is thought over again.
    const last = trail.at(-1), end = trail.length > 1 && (this.at[last] || (this.belts[last] && !(this.crosses(last, this.way(trail.at(-2), last)) && this.next(last, this.way(trail.at(-2), last)) === to)));
    if (end) from = trail.slice(0, -1);
    const more = this.route(from, to);
    const x = i => i % this.w, y = i => Math.floor(i / this.w), a = from.at(-1);
    if (!more || more.length > (Math.abs(x(a) - x(to)) + Math.abs(y(a) - y(to))) * 2 + 8) return trail;
    return [...from, ...more];
  }
  // What a trail would cost, and what is wrong with it if it cannot be laid.
  quote(trail) {
    const n = trail.length;
    if (n < 2) return { cost: 0, why: '' };
    let lanes = 0;
    for (let j = 1; j < n; j++) {
      const i = trail[j], d = this.way(trail[j - 1], i);
      if (this.at[i]) continue;
      if (!this.belts[i]) lanes++;
      else if (j < n - 1) lanes++;
      else if (!this.laneFor(i, d)) return { cost: lanes, why: 'That belt runs the other way' };
    }
    if (n === 2 && this.at[trail[0]] && this.at[trail[1]]) return { cost: 0, why: 'Side by side, they need no belt' };
    const cost = lanes * this.beltPrice;
    return { cost, why: this.coins < cost ? 'Not enough coins' : '' };
  }
  lay(trail) {
    if (trail.length < 2 || !this.canStart(trail[0])) return false;
    const { cost, why } = this.quote(trail);
    if (why) return false;
    const before = trail.map(i => this.spec(i));
    this.coins -= cost;
    for (let j = 0; j < trail.length; j++) {
      const i = trail[j], d = j < trail.length - 1 ? this.way(i, trail[j + 1]) : this.way(trail[j - 1], i);
      const came = j ? this.way(trail[j - 1], i) : -1, first = j === 1 && !!this.at[trail[0]];
      if (this.at[i]) continue;
      if (j === 0) {
        const [lane] = this.belts[i];
        if (lane.outs.includes(d)) continue;
        // A belt that led nowhere turns. Any other gets a branch.
        const lost = lane.outs.length === 1 && !this.leads(i, lane.outs[0]);
        if (lost) {
          lane.outs = [d];
          for (const item of lane.items) if (item.to !== null) item.to = d;
        } else lane.outs = [...lane.outs, d];
        continue;
      }
      let lane;
      if (!this.belts[i]) this.belts[i] = [lane = { outs: [d], taps: [], items: [], turn: 0 }];
      else if (j < trail.length - 1) this.belts[i].push(lane = { outs: [d], taps: [], items: [], turn: 0 });
      else lane = this.laneFor(i, came);
      if (first && !lane.taps.includes(came)) lane.taps = [...lane.taps, came];
    }
    this.remember({ cells: trail.map((i, n) => [i, before[n], this.spec(i)]).filter(c => c[1] !== c[2]), paid: cost });
    this.rewire();
    this.events.push({ type: 'belt', trail });
    return true;
  }
  leads(i, d) {
    const n = this.next(i, d);
    return n >= 0 && (this.takesBelt(this.at[n]) || !!this.laneFor(n, d));
  }
  // The layout of a belt cell as text, without what lies on it.
  spec(i) { return this.belts[i] ? JSON.stringify(this.belts[i].map(l => [l.outs, l.taps])) : ''; }
  setSpec(i, spec) {
    const old = this.belts[i];
    this.belts[i] = spec ? JSON.parse(spec).map(([outs, taps], n) => ({ outs, taps, items: (old?.[n]?.items ?? []).filter(t => t.to === null || outs.includes(t.to)), turn: 0 })) : null;
  }
  // Takes up the belt on one cell.
  rub(i) {
    if (!this.belts[i]) return false;
    const before = this.spec(i), paid = this.belts[i].length * this.beltPrice, cells = [[i, before, '']];
    this.belts[i] = null;
    // Branches that led here are cut off.
    for (let d = 0; d < 4; d++) {
      const n = this.next(i, back(d));
      const lane = n < 0 ? null : this.belts[n]?.find(l => l.outs.includes(d));
      if (!lane || lane.outs.length < 2) continue;
      const was = this.spec(n);
      lane.outs = lane.outs.filter(o => o !== d);
      for (const item of lane.items) if (item.to === d) item.to = lane.outs[0];
      cells.push([n, was, this.spec(n)]);
    }
    this.coins += paid;
    this.remember({ cells, paid: -paid });
    this.rewire();
    this.events.push({ type: 'rub', i });
    return true;
  }
  remember(op) {
    this.undos.push(op);
    if (this.undos.length > 40) this.undos.shift();
  }
  get canUndo() { return this.undos.length > 0; }
  undo() {
    const op = this.undos.pop();
    if (!op) return false;
    if (op.placed) return this.remove(op.placed, true);
    if (op.cells.some(([i, , after]) => this.spec(i) !== after || (this.at[i] && !after)) || this.coins + op.paid < 0) {
      this.undos.length = 0;
      return false;
    }
    for (const [i, before] of op.cells) this.setSpec(i, before);
    this.coins += op.paid;
    this.rewire();
    this.events.push({ type: 'rub', i: op.cells[0]?.[0] ?? 0 });
    return true;
  }
  // Works out where each machine puts what it makes, after any change to the layout.
  rewire() {
    for (const b of this.things) {
      if (!b.out) continue;
      const i = b.x + b.y * this.w, tapped = [], passing = [];
      for (let d = 0; d < 4; d++) {
        const n = this.next(i, d), lane = n < 0 ? null : this.laneFor(n, d);
        if (!lane) continue;
        if (lane.taps.includes(d)) tapped.push({ i: n, d });
        else if (b.k === 'picker' || !this.reaches(n, lane, b)) passing.push({ i: n, d });
      }
      b.to = tapped.length ? tapped : passing;
      if (b.to.length) continue;
      // Without a belt, it hands things to what stands right beside it.
      for (let d = 0; d < 4; d++) {
        const n = this.next(i, d), by = n < 0 ? null : this.at[n];
        if (by && (by.k === 'stall' || THINGS[by.k]?.tower || (b.k === 'picker' && by.k === 'pan') || (b.k === 'pan' && by.k === 'blender') || (b.under?.outs.includes(d) && this.takesBelt(by)))) b.to.push({ i: n, d, by });
      }
    }
    this.lanes = [];
    for (let i = 0; i < this.size; i++) for (const lane of this.belts[i] ?? []) this.lanes.push([i, lane]);
    for (const b of this.things) {
      if (!THINGS[b.k].tower) continue;
      b.beside = [];
      const i = b.x + b.y * this.w;
      for (let d = 0; d < 4; d++) {
        const n = this.next(i, d);
        for (const lane of (n < 0 ? null : this.belts[n]) ?? []) b.beside.push({ lane, i: n, ends: lane.outs.includes(back(d)) });
      }
    }
    this.layout = (this.layout ?? 0) + 1;
  }
  // Does this lane lead back into machine b?
  reaches(i, lane, b, seen = new Set()) {
    if (seen.has(lane)) return false;
    seen.add(lane);
    return lane.outs.some(d => {
      const n = this.next(i, d);
      if (n < 0) return false;
      if (this.at[n]) return this.at[n] === b;
      const on = this.laneFor(n, d);
      return !!on && this.reaches(n, on, b, seen);
    });
  }

  // ---- moving things along ----
  room(lane) { return !lane.items.length || lane.items.at(-1).t >= GAP; }
  put(lane, k, d) {
    lane.items.push({ k, t: 0, from: d, to: lane.outs.length === 1 ? lane.outs[0] : null });
    this.known.add(k);
  }
  // Would cell n take item k coming in direction d?
  accepts(n, d, k) {
    if (n < 0) return false;
    const b = this.at[n];
    if (b) return this.takes(b, k);
    const lane = this.laneFor(n, d);
    return !!lane && this.room(lane);
  }
  takes(b, k) {
    if (b.k === 'stall') return true;
    if (b.k === 'pan') return ITEMS[k].step === 0 ? (b.stock[k] ?? 0) < 4 : b.out.length < 2;
    if (b.k === 'blender') return ITEMS[k].step === 1 && (b.stock[k] ?? 0) < 3 ? true : b.out.length < 2;
    return THINGS[b.k]?.tower ? this.wants(b, k) : false;
  }
  give(b, k) {
    if (b.k === 'stall') {
      const got = this.price(k);
      this.coins += got;
      this.tally.sold++;
      this.tally.earned += got;
      this.events.push({ type: 'sold', k, got });
    } else if (b.k === 'pan' && ITEMS[k].step === 0) b.stock[k] = (b.stock[k] ?? 0) + 1;
    else if (b.k === 'blender' && ITEMS[k].step === 1 && (b.stock[k] ?? 0) < 3) b.stock[k] = (b.stock[k] ?? 0) + 1;
    else if (b.out) b.out.push(k); // What a machine has no use for goes straight through.
    else this.fill(b, k);
  }
  wants(b, k) { return (!b.only || b.only === k) && this.loaded(b) + this.shotsOf(k) <= this.cap(b); }
  loaded(b) {
    let n = 0;
    for (const l of b.load) n += l.n;
    return n;
  }
  fill(b, k) {
    const last = b.load.at(-1);
    if (last?.k === k) last.n += this.shotsOf(k);
    else b.load.push({ k, n: this.shotsOf(k) });
    this.events.push({ type: 'fill', b, k });
  }
  moveBelts(dt) {
    const go = this.beltSpeed * dt;
    for (const [i, lane] of this.lanes) {
      const { items } = lane;
      let most = 1;
      for (let n = 0; n < items.length; n++) {
        const item = items[n];
        let t = Math.min(most, item.t + go);
        if (item.to === null && t >= 0.5) {
          // At a branch: the next way out that has room.
          item.to = this.branch(i, lane, item.k);
          if (item.to === null) t = Math.max(item.t, Math.min(t, 0.5));
        }
        if (t >= 1 && n === 0) {
          const to = this.next(i, item.to);
          if (this.accepts(to, item.to, item.k)) {
            if (this.at[to]) this.give(this.at[to], item.k);
            else this.put(this.laneFor(to, item.to), item.k, item.to);
            items.shift();
            n--;
            continue;
          }
          if (lane.outs.length > 1) item.to = this.branch(i, lane, item.k) ?? item.to;
        }
        item.t = Math.max(item.t, t);
        most = item.t - GAP;
      }
    }
  }
  branch(i, lane, k) {
    for (let n = 0; n < lane.outs.length; n++) {
      const d = lane.outs[(lane.turn + n) % lane.outs.length];
      if (!this.accepts(this.next(i, d), d, k)) continue;
      lane.turn = (lane.turn + n + 1) % lane.outs.length;
      return d;
    }
    return null;
  }
  runMachines(dt) {
    for (const b of this.things) {
      if (!b.out) continue;
      if (b.k === 'picker') {
        if (b.out.length < 2 && (b.work += dt / this.making(b)) >= 1) {
          b.work = 0;
          b.out.push(b.fruit);
        }
      } else if (b.doing) {
        if ((b.work += dt / this.making(b)) >= 1 && b.out.length < 2) {
          b.out.push(b.doing);
          b.doing = null;
          b.work = 0;
          this.events.push({ type: 'made', b });
        }
      } else {
        const ready = Object.keys(b.stock).filter(k => b.stock[k] >= (b.k === 'pan' ? 2 : 1)).sort((p, q) => b.stock[q] - b.stock[p]);
        if (b.k === 'pan' && ready.length) {
          b.stock[ready[0]] -= 2;
          b.doing = ready[0].toUpperCase();
        } else if (ready.length > 1) {
          b.stock[ready[0]]--;
          b.stock[ready[1]]--;
          b.doing = blendOf(ready[0], ready[1]);
        }
      }
      for (let n = 0; b.out.length && n < b.to.length; n++) {
        const { i, d, by } = b.to[(b.turn + n) % b.to.length], lane = by ? null : this.laneFor(i, d);
        if (by ? !this.takes(by, b.out[0]) : !lane || !this.room(lane)) continue;
        if (by) {
          this.known.add(b.out[0]);
          this.give(by, b.out.shift());
        } else this.put(lane, b.out.shift(), d);
        b.turn = (b.turn + n + 1) % b.to.length;
        break;
      }
    }
  }

  // ---- pests ----
  // What a night brings, the same each time it is asked. A list of { k, n }.
  wave(night) {
    const { pests, budget, growth, id } = this.garden, chance = dice(hash(`${id} ${this.seed} night ${night}`));
    let left = budget * growth ** (night - 1) * this.heat.budget;
    const kinds = Object.keys(pests).filter(k => pests[k] <= night);
    const fresh = kinds.filter(k => pests[k] === night && night > 1);
    const groups = [], count = night < 3 ? Math.min(2, kinds.length) : Math.min(3, kinds.length);
    const picks = [...fresh, ...chance.shuffle(kinds.filter(k => !fresh.includes(k)))].slice(0, count);
    if (night === 1) picks.splice(0, 9, kinds[0]);
    picks.forEach((k, n) => {
      const share = n === picks.length - 1 ? left : left * (0.35 + chance.upTo(3) * 0.1);
      const size = Math.max(PESTS[k].group ? 5 : 1, Math.round(share / PESTS[k].cost));
      left = Math.max(0, left - size * PESTS[k].cost);
      groups.push({ k, n: size });
    });
    return groups;
  }
  hpOf(k, night) { return PESTS[k].hp * (1 + HP_GROWTH * (night - 1)) * this.heat.hp; }
  startNight() {
    this.events.push({ type: 'dusk' });
    const live = this.hives.filter(h => h.hp > 0);
    if (!live.length) return;
    const chance = dice(hash(`${this.garden.id} ${this.seed} order ${this.night}`));
    const roads = this.roadsOn(this.night);
    let turn = chance.upTo(roads.length);
    this.wave(this.night).forEach(({ k, n }, g) => {
      const span = PESTS[k].group ? 8 : Math.min(20, 3 + n * 1.5);
      for (let j = 0; j < n; j++) {
        // Crowds keep to one road, others spread out.
        const road = roads[(PESTS[k].group ? turn + g + Math.floor(j / 12) : turn++) % roads.length];
        this.queue.push({ at: DAY + 0.5 + g * 7 + (n > 1 ? (j / (n - 1)) * span : 0), k, road });
      }
    });
    this.queue.sort((a, b) => a.at - b.at);
  }
  // The roads in use on a night. The second one opens on night three.
  roadsOn(night) {
    if (this.roads.length < 2) return [0];
    return (night > 2 ? [0, 1] : [this.seed % 2]).filter((r, _, all) => this.hiveOf(r).hp > 0 || all.length < 2);
  }
  // The nest at the start of a road.
  hiveOf(road) { return this.hives[Math.min(road, this.hives.length - 1)]; }
  spawn(k, road, d = 0) {
    // The pests of a fallen nest take the other road.
    if (this.hiveOf(road).hp <= 0 && !PESTS[k].boss) {
      road = this.roads.findIndex((_, r) => this.hiveOf(r).hp > 0);
      if (road < 0) return null;
    }
    const hp = this.hpOf(k, this.night), { armour, fly } = PESTS[k];
    const p = { k, hp, max: hp, d, road, x: 0, y: 0, a: 0, armour, slow: 0, slowT: 0, burn: 0, burnT: 0, zest: 0, shed: 3, side: ((this.pests.length * 7) % 5 - 2) * 0.09, fly: !!fly };
    this.locate(p);
    this.pests.push(p);
    return p;
  }
  length(p) { return p.fly ? this.flights[this.hiveOf(p.road).i].length : this.roads[p.road].length; }
  locate(p) {
    if (p.fly) {
      const { from, to, length } = this.flights[this.hiveOf(p.road).i], k = p.d / (length + 1);
      p.a = Math.atan2(to[1] - from[1], to[0] - from[0]);
      p.x = from[0] + (to[0] - from[0]) * k;
      p.y = from[1] + (to[1] - from[1]) * k;
      return;
    }
    const road = this.roads[p.road], n = Math.min(road.length - 1, Math.floor(p.d)), part = p.d - n;
    const [x, y] = road[n], nest = this.hiveOf(p.road), last = n === road.length - 1;
    const [nx, ny] = last ? [x + Math.sign(this.home.x + 0.5 - x), y] : road[n + 1];
    p.x = x + (nx - x) * part;
    p.y = y + (ny - y) * part;
    p.a = Math.atan2(ny - y, nx - x);
    p.x -= Math.sin(p.a) * p.side;
    p.y += Math.cos(p.a) * p.side;
  }
  hurt(p, amount, { of = [], step = 0, pierce = false } = {}) {
    if (p.hp <= 0) return 0;
    if (p.zest > 0) amount *= 1.15;
    if (PESTS[p.k].boss) amount *= 1 + 0.35 * this.has('grudge');
    const real = pierce ? amount : Math.max(amount * 0.15, amount - Math.max(0, p.armour));
    p.hp -= real;
    if (step) {
      const k = step === 2 ? 1.35 : 1, heavy = PESTS[p.k].heavy ? 0.45 : 1;
      if (of.includes('r')) {
        p.slow = Math.max(p.slowT > 0 ? p.slow : 0, Math.min(0.75, (0.32 + 0.14 * this.has('sticky')) * k) * heavy);
        p.slowT = 2.2;
      }
      if (of.includes('l')) {
        p.armour = Math.max(0, p.armour - 2.2 * k * (1 + this.has('sour')));
        p.zest = 3;
        p.hp -= 5 * this.has('sour');
      }
      if (of.includes('c')) {
        p.burn = Math.max(p.burnT > 0 ? p.burn : 0, 6 * k * k * (1 + 0.5 * this.has('hot')));
        p.burnT = 3;
      }
    }
    if (p.hp <= 0) this.kill(p);
    return real;
  }
  kill(p) {
    this.tally.pests++;
    this.coins += 2 * this.has('compost');
    this.events.push({ type: 'dead', p });
    if (PESTS[p.k].boss && !this.pests.some(o => o !== p && o.hp > 0 && PESTS[o.k].boss)) this.finish('won');
  }
  movePests(dt) {
    for (const p of this.pests) {
      if (p.hp <= 0) continue;
      const kind = PESTS[p.k];
      if (p.burnT > 0) {
        p.burnT -= dt;
        this.hurt(p, p.burn * dt, { pierce: true });
        if (p.hp <= 0) continue;
      } else if (kind.heal) p.hp = Math.min(p.max, p.hp + p.max * kind.heal * dt);
      if (p.zest > 0) p.zest -= dt;
      const slow = p.slowT > 0 ? p.slow : 0;
      if (p.slowT > 0) p.slowT -= dt;
      p.d += kind.speed * (1 - slow) * dt;
      if (kind.sheds && (p.shed -= dt) <= 0) {
        p.shed = 2.6;
        this.spawn(kind.sheds, p.road, Math.max(0, p.d - 0.4));
      }
      if (p.d >= this.length(p)) {
        this.shelf = Math.max(0, this.shelf - kind.bite);
        this.events.push({ type: 'bite', p, n: kind.bite });
        if (this.shelf <= 0) return this.finish('lost');
        // The last one goes round again. All others leave with their jar.
        if (kind.boss) p.d = 0;
        else p.hp = 0;
      }
      this.locate(p);
    }
    this.pests = this.pests.filter(p => p.hp > 0);
  }

  // ---- towers ----
  runTowers(dt) {
    for (const b of this.things) {
      const kind = THINGS[b.k];
      if (!kind.tower) continue;
      if ((b.look -= dt) <= 0) {
        // It helps itself from the belts beside it.
        b.look = 0.12;
        for (const { lane, ends } of b.beside) {
          const n = lane.items.findIndex(item => item.t >= 0.12 && (ends || item.t <= 0.88) && this.wants(b, item.k));
          if (n < 0) continue;
          const [item] = lane.items.splice(n, 1);
          this.fill(b, item.k);
          break;
        }
      }
      if (b.wait > 0) b.wait -= dt;
      if (b.wait > 0 || !b.load.length) continue;
      const range = this.range(b);
      let best = null, some = [];
      for (const p of this.pests) {
        if (p.hp <= 0 || (p.fly && !kind.air) || Math.hypot(p.x - b.x, p.y - b.y) > range) continue;
        some.push(p);
        if (!best || this.length(p) - p.d < this.length(best) - best.d) best = p;
      }
      let nest = null;
      if (!best) nest = this.hives.find(h => h.hp > 0 && Math.hypot(h.x + 0.5 - b.x, h.y + 0.5 - b.y) <= range + 0.7);
      if (!best && !nest) continue;
      const load = b.load[0], item = load.k, power = this.power(b, item);
      if (--load.n <= 0) b.load.shift();
      b.wait += 1 / this.rate(b);
      if (b.wait < 0) b.wait = 0;
      this.tally.fired++;
      const tx = best ? best.x : nest.x + 0.5, ty = best ? best.y : nest.y + 0.5;
      b.aim = Math.atan2(ty - b.y, tx - b.x);
      this.events.push({ type: 'fire', b, item });
      if (kind.all) {
        for (const p of some) this.land(p.x, p.y, p, null, power, item, 0);
        if (nest) this.land(tx, ty, null, nest, power, item, 0);
      } else {
        const far = Math.hypot(tx - b.x, ty - b.y);
        this.shots.push({ x: b.x, y: b.y, tx, ty, p: best, nest, item, power, splash: kind.splash ?? 0, t: 0, length: Math.max(0.1, far / (kind.splash ? 5 : 9)), lob: !!kind.splash });
      }
    }
  }
  moveShots(dt) {
    for (const s of this.shots) {
      s.t += dt;
      if (s.p?.hp > 0) { s.tx = s.p.x; s.ty = s.p.y; }
      if (s.t >= s.length) this.land(s.tx, s.ty, s.p, s.nest, s.power, s.item, s.splash);
    }
    this.shots = this.shots.filter(s => s.t < s.length);
  }
  land(x, y, p, nest, power, item, splash) {
    const it = ITEMS[item];
    this.events.push({ type: 'hit', x, y, item, splash });
    if (nest) this.hitNest(nest, power * (1 + (it.of.includes('c') && it.step ? 0.4 : 0)));
    if (splash) {
      for (const o of this.pests) if (o.hp > 0 && !o.fly && Math.hypot(o.x - x, o.y - y) <= splash) this.hurt(o, power, it);
    } else if (p) this.hurt(p, power, it);
    if (it.step && it.of.includes('e')) {
      const big = 1 + 0.35 * this.has('fizz'), reach = 0.95 * (it.step === 2 ? 1.2 : 1) * Math.sqrt(big);
      for (const o of this.pests) if (o.hp > 0 && o !== p && Math.hypot(o.x - x, o.y - y) <= reach) this.hurt(o, power * 0.5 * big, it);
      this.events.push({ type: 'fizz', x, y, reach });
    }
  }
  hitNest(n, power) {
    if (n.hp <= 0) return;
    n.hp -= power * (1 + 0.35 * this.has('grudge'));
    this.events.push({ type: 'knock', n });
    // Every quarter, more come out to see who is knocking.
    const quarter = Math.min(3, Math.floor((1 - Math.max(0, n.hp) / n.max) * 4));
    while (n.sent < quarter) {
      n.sent++;
      const road = this.roads.findIndex((_, r) => this.hiveOf(r) === n), [{ k, n: size }] = this.wave(this.night);
      const many = Math.max(1, Math.round(size * 0.4));
      for (let j = 0; j < many; j++) this.queue.push({ at: this.time + 0.4 + j * (PESTS[k].group ? 0.35 : 0.9), k, road });
      this.queue.sort((a, b) => a.at - b.at);
      this.events.push({ type: 'stir', n });
    }
    if (n.hp > 0) return;
    n.hp = 0;
    this.events.push({ type: 'nestDown', n });
    if (this.hives.some(h => h.hp > 0) || this.boss) return;
    this.boss = true;
    this.queue.length = 0;
    this.spawn(this.garden.boss, this.roads.findIndex((_, r) => this.hiveOf(r) === n));
    this.events.push({ type: 'boss', k: this.garden.boss });
  }

  // ---- cards ----
  deal() {
    const chance = dice(hash(`${this.garden.id} ${this.seed} card ${this.dealt++}`)), { can, fruit } = this.garden;
    const list = Object.keys(CARDS).filter(id => {
      const { needs, max } = CARDS[id];
      return this.has(id) < max && (!needs || can.includes(needs) || fruit.some(f => f[0] === needs));
    });
    this.offer = chance.shuffle(list).slice(0, 3);
  }
  choose(id) {
    if (!this.offer?.includes(id)) return false;
    this.offer = null;
    this.drafts--;
    this.cards[id] = this.has(id) + 1;
    if (id === 'shelf') this.shelf += 6;
    if (id === 'purse') this.coins += 50 + 15 * (this.night - 1);
    this.events.push({ type: 'card', id });
    return true;
  }

  // ---- time ----
  // Stands still while a card must be picked and after the end.
  step(dt) {
    if (this.over) return;
    if (this.drafts > 0) {
      if (!this.offer) this.deal();
      return;
    }
    const wasDark = this.dark;
    this.time += dt;
    if (!wasDark && this.dark) {
      if (!this.boss) this.startNight();
      this.undos.length = 0; // Prices for returned things change at night.
    }
    while (this.queue.length && this.queue[0].at <= this.time) {
      const { k, road } = this.queue.shift();
      this.spawn(k, road);
    }
    this.runMachines(dt);
    this.moveBelts(dt);
    this.runTowers(dt);
    this.moveShots(dt);
    this.movePests(dt);
    if (this.over || this.time < DAY + NIGHT) return;
    this.time -= DAY + NIGHT;
    for (const q of this.queue) q.at -= DAY + NIGHT;
    this.night++;
    this.drafts++;
    this.undos.length = 0;
    this.events.push({ type: 'dawn' });
  }
  finish(how) {
    if (this.over) return;
    this.over = how;
    this.events.push({ type: how });
  }
  // One ribbon for winning, one for a full shelf, one for being quick.
  get ribbons() { return this.over === 'won' ? [true, this.shelf >= 15, this.night <= this.garden.par] : [false, false, false]; }

  // ---- saving ----
  save() {
    const round = n => Math.round(n * 1000) / 1000;
    return {
      garden: this.garden.id, seed: this.seed, spice: this.spice, daily: this.daily, time: round(this.time), night: this.night, coins: round(this.coins),
      shelf: this.shelf, cards: this.cards, drafts: this.drafts, dealt: this.offer ? this.dealt - 1 : this.dealt, boss: this.boss, tally: this.tally,
      hidden: this.hidden.map(Number).join(''), known: [...this.known], hives: this.hives.map(n => [round(n.hp), n.sent]), queue: this.queue,
      things: this.things.map(({ k, x, y, level, paid, under, stock, out, load, only, doing }) => ({ k, x, y, level, paid, under, stock, out, load, only, doing })),
      belts: this.belts.flatMap((b, i) => (b ? [[i, b.map(l => [l.outs, l.taps, l.items.map(t => [t.k, round(t.t), t.from, t.to])])]] : [])),
      pests: this.pests.map(({ k, hp, d, road, armour, side }) => [k, round(hp), round(d), road, round(armour), side]),
    };
  }
  // A season from stored data, or null if it makes no sense.
  static load(data) {
    try {
      const garden = GARDENS.findIndex(g => g.id === data.garden);
      if (garden < 0 || !Number.isInteger(data.seed) || !SPICE[data.spice]) return null;
      const s = new Sim({ garden, seed: data.seed, spice: data.spice, daily: typeof data.daily === 'string' ? data.daily : null });
      const whole = (n, low, high) => { if (!Number.isInteger(n) || n < low || n > high) throw new Error('Bad number'); return n; };
      const item = k => { if (!ITEMS[k]) throw new Error('Bad item'); return k; };
      const dir = d => whole(d, 0, 3);
      s.night = whole(data.night, 1, 999);
      s.time = inside(data.time, 0, DAY + NIGHT - 0.01, 0);
      s.coins = inside(data.coins, 0, 1e7, 0);
      s.shelf = whole(data.shelf, 1, 999);
      for (const id in data.cards) if (CARDS[id]) s.cards[id] = whole(data.cards[id], 0, CARDS[id].max);
      s.drafts = whole(data.drafts, 0, 20);
      s.dealt = whole(data.dealt, 0, 999);
      s.boss = data.boss === true;
      for (const key in s.tally) s.tally[key] = inside(data.tally?.[key], 0, 1e9, 0);
      if (typeof data.hidden !== 'string' || data.hidden.length !== s.size) return null;
      s.hidden = s.hidden.map((was, i) => was && data.hidden[i] === '1');
      s.tins = s.tins.filter(i => s.hidden[i]);
      for (const k of data.known) s.known.add(item(k));
      s.hives.forEach((h, i) => { h.hp = inside(data.hives[i][0], 0, h.max, h.max); h.sent = whole(data.hives[i][1], 0, 3); });
      const lane = ([outs, taps, items]) => {
        if (!outs.length) throw new Error('Bad belt');
        return { outs: outs.map(dir), taps: taps.map(dir), turn: 0, items: items.map(([k, t, from, to]) => ({ k: item(k), t: inside(t, 0, 1, 0), from: dir(from), to: to === null ? null : dir(to) })) };
      };
      for (const [i, lanes] of data.belts) {
        whole(i, 0, s.size - 1);
        if (!s.open(i) || lanes.length < 1 || lanes.length > 2) return null;
        s.belts[i] = lanes.map(lane);
      }
      for (const t of data.things) {
        const i = whole(t.x, 0, s.w - 1) + whole(t.y, 0, s.h - 1) * s.w;
        if (!s.garden.can.includes(t.k) || !s.open(i) || s.belts[i] || s.ground[i] === 'road' || (t.k === 'picker' && !s.bush[i])) return null;
        const b = s.build(t.k, t.x, t.y);
        b.level = whole(t.level, 0, 2);
        b.paid = inside(t.paid, 0, 1e5, 0);
        if (t.k === 'lantern') s.lanterns++;
        if (t.under) b.under = { outs: t.under.outs.map(dir), taps: t.under.taps.map(dir) };
        if (b.out) b.out = t.out.slice(0, 2).map(item);
        if (b.stock) for (const k in t.stock) b.stock[item(k)] = whole(t.stock[k], 0, 4);
        if (b.stock && t.doing) b.doing = item(t.doing);
        if (b.load) {
          b.load = t.load.map(l => ({ k: item(l.k), n: whole(l.n, 1, 999) }));
          b.only = t.only ? item(t.only) : null;
        }
      }
      for (const q of data.queue) if (PESTS[q.k]) s.queue.push({ at: inside(q.at, 0, 999, 0), k: q.k, road: whole(q.road, 0, s.roads.length - 1) });
      for (const [k, hp, d, road, armour, side] of data.pests) {
        if (!PESTS[k]) return null;
        whole(road, 0, s.roads.length - 1);
        const p = s.spawn(k, road);
        if (!p) continue;
        p.hp = inside(hp, 0.1, p.max, p.max);
        p.d = inside(d, 0, s.length(p), 0);
        p.armour = inside(armour, 0, 99, 0);
        p.side = inside(side, -0.3, 0.3, 0);
        s.locate(p);
      }
      if (s.boss && !s.pests.some(p => PESTS[p.k].boss)) s.spawn(s.garden.boss, 0);
      s.rewire();
      s.events.length = 0;
      return s;
    } catch {
      return null;
    }
  }
}
