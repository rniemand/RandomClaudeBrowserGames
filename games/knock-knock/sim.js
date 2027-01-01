// The rules of Knock Knock. No page, drawing or sound. Everything to balance is in the tables below and the getters of Sim.
// Metres. The wall fills z from 0 (its front) to -DEEP * CELL. The player stands at +z and looks towards -z.

const WIDE = 30, HIGH = 18, DEEP = 5, CELL = 0.21;
const SIZE = WIDE * HIGH * DEEP;
const WALL_W = WIDE * CELL, WALL_H = HIGH * CELL, WALL_D = DEEP * CELL;

// What each wall is made of, in order, and how many plain hits a block takes. Behind it lies the room with the next number. `likes` is the tool that breaks it best.
const WALLS = [
  { id: 'boxes', hp: 8, name: 'Cardboard boxes', likes: 'fists', bits: [0xb98a56, 0xa87a48] },
  { id: 'plaster', hp: 87, name: 'Plaster', likes: 'mallet', bits: [0xe3ddd0, 0xcfc6b6] },
  { id: 'brick', hp: 530, name: 'Bricks', likes: 'mallet', bits: [0x9a4a36, 0x85402f] },
  { id: 'cheese', hp: 1400, name: 'Cheese', likes: 'fists', bits: [0xe8b53c, 0xdba42c] },
  { id: 'wood', hp: 4800, name: 'Oak panels', likes: 'drill', bits: [0x8a5a33, 0x6f4526] },
  { id: 'toys', hp: 13000, name: 'Toy bricks', likes: 'fists', bits: [0xc9302c, 0x2b62b4, 0xe2b11f, 0x2f8f4e] },
  { id: 'tiles', hp: 32000, name: 'Swimming pool tiles', likes: 'horn', bits: [0x4aa3b5, 0xdfeaea] },
  { id: 'ice', hp: 190000, name: 'Ice', likes: 'horn', bits: [0xbfe3f2, 0x9fd0e6] },
  { id: 'stone', hp: 410000, name: 'Castle stone', likes: 'ball', bits: [0x8b8a84, 0x75736c] },
  { id: 'chocolate', hp: 1100000, name: 'Chocolate', likes: 'mallet', bits: [0x5a3320, 0x472616] },
  { id: 'steel', hp: 2700000, name: 'Vault steel', likes: 'drill', bits: [0x9aa3aa, 0x7f888f] },
  { id: 'gold', hp: 18000000, name: 'Solid gold', likes: 'ball', bits: [0xe0ab3a, 0xc58f25] },
];
const ROOMS = ['The cellar', 'The laundry', 'The boiler room', 'The pantry', 'The library', 'The playroom', 'The swimming pool', 'The ice room', 'The knights’ hall', 'The sweet kitchen', 'The vault', 'The treasure room', 'The garden party'];

// What one hits with. `rate` is hits a second, `hit` how hard, `r` how wide in blocks.
// `through` reaches that many blocks straight in, `flat` hits only what is at the surface, `fly` is seconds until it lands.
const TOOLS = [
  { id: 'fists', name: 'Boxing gloves', cost: 0, rate: 3.4, hit: 1, r: 1.9, text: 'Quick. Good on soft things.' },
  { id: 'mallet', name: 'Big mallet', cost: 700, rate: 1.7, hit: 2.2, r: 2.4, text: 'Slow and heavy. Likes plaster, bricks and chocolate.' },
  { id: 'drill', name: 'Drill', cost: 24000, rate: 9, hit: 0.8, r: 1.6, through: 3, text: 'Goes straight in. Likes wood and steel.' },
  { id: 'horn', name: 'Trombone', cost: 190000, rate: 1.3, hit: 2.4, r: 4.6, flat: true, text: 'So loud that tiles and ice fall off.' },
  { id: 'ball', name: 'Bowling ball', cost: 1.5e6, rate: 1.05, hit: 5, r: 3.1, fly: 0.28, text: 'Strike! Likes stone and gold.' },
];
const LIKED = 2.8;

// `most` is the highest level, if there is one. Ids are stored in saves: never rename one.
const ladder = (first, times) => level => Math.round(first * times ** level);
const UPS = {
  power: { name: 'Stronger arms', cost: ladder(30, 1.4), text: () => 'Every hit is a quarter harder' },
  speed: { name: 'Quicker', most: 12, cost: ladder(60, 3.5), text: () => 'Hit faster' },
  reach: { name: 'Bigger hits', most: 8, cost: ladder(150, 4), text: () => 'Every hit breaks a wider hole' },
  price: { name: 'Bit collector', most: 20, cost: ladder(90, 2.6), text: () => 'Every bit is worth 15% more' },
  scoop: { name: 'Wider scoop', most: 6, cost: ladder(50, 3.4), text: () => 'Pick up more bits at once' },
  spot: { name: 'Sharp eyes', most: 6, cost: ladder(400, 4.5), text: () => 'Weak spots turn up sooner and burst bigger' },
  wallop: { name: 'Mega wallop', most: 8, cost: ladder(600, 3.8), text: () => 'The wallop is bigger and ready sooner' },
  vacuum: { name: 'Robot vacuum', most: 5, cost: ladder(350, 6), text: l => (l ? 'It sweeps faster' : 'Picks up bits by itself') },
  pecker: { name: 'Woodpecker', most: 10, cost: ladder(900, 3.4), text: l => (l ? 'It pecks harder' : 'Pecks at the wall all day long') },
};

// Lost in the walls, one in each. Each adds a twentieth to what bits are worth, for ever. Stored by number: never reorder.
const FINDS = [
  { id: 'duck', name: 'Rubber duck', text: 'It was posted here by mistake.' },
  { id: 'sock', name: 'Odd sock', text: 'So this is where they all go.' },
  { id: 'spanner', name: 'Spanner', text: 'The plumber looked everywhere.' },
  { id: 'trap', name: 'Mouse’s front door', text: 'Please knock first next time.' },
  { id: 'glasses', name: 'Reading glasses', text: 'Nobody could find them without them.' },
  { id: 'yoyo', name: 'Yo-yo', text: 'It had its ups and downs.' },
  { id: 'whistle', name: 'Lifeguard’s whistle', text: 'No running! No punching either.' },
  { id: 'lolly', name: 'Ice lolly', text: 'Best before 1987. Still cold.' },
  { id: 'shoe', name: 'Horseshoe', text: 'Lucky you. Less lucky horse.' },
  { id: 'spoon', name: 'Wooden spoon', text: 'Licked clean.' },
  { id: 'key', name: 'Key to the vault', text: 'That would have been quicker.' },
  { id: 'crown', name: 'Spare crown', text: 'For when the good one is in the wash.' },
];

// A voice from behind every wall: who it is, and who that is in full. The first twelve fit the rooms.
const JOKES = [
  ['Doris', 'Doris locked. That is why you need the wall!'],
  ['Boiler', 'Boiler egg for me, would you? Four minutes, please.'],
  ['Lettuce', 'Lettuce know before you punch the next one!'],
  ['Shhh', 'Shhh! This is a library.'],
  ['Teddy', 'Teddy is the day you get out of here!'],
  ['Water', 'Water you doing in my swimming pool?'],
  ['Icy', 'Icy you through that hole!'],
  ['Knight', 'Knight-knight. Sleep tight!'],
  ['Candy', 'Candy next wall be made of cake?'],
  ['Cash', 'No thank you, I like peanuts better.'],
  ['Goldie', 'Goldie way to the end, you are nearly there!'],
  ['Justin', 'Justin time for cake!'],
  ['Annie', 'Annie body want to fix this wall?'],
  ['Luke', 'Luke through the hole and find out!'],
  ['Nobel', 'Nobel, so I knocked.'],
  ['Tank', 'You’re welcome!'],
  ['Harry', 'Harry up, the cake is waiting!'],
  ['Boo', 'Don’t cry, it is only a wall.'],
  ['Alpaca', 'Alpaca the bags, you break the wall.'],
  ['Dishes', 'Dishes a very loud way to visit.'],
  ['Noah', 'Noah quieter way to open a door?'],
  ['Olive', 'Olive next door. Well, I used to.'],
  ['Wanda', 'Wanda help me sweep this up?'],
  ['Ears', 'Ears another wall for you!'],
];

const OPEN = 0.3; // This share of the wall must be open from front to back to climb through.
const GOLD_WORTH = 14, FALLEN = 1.5, WHOLE = 0.3;
const BITS = 260; // At most this many lie about. More only make the others worth more.
const WALLOP = 42; // Hits that fill the wallop.
const SPOT_LASTS = 7;
const LATER = 2.5; // Every wall of a later round is this much harder than the one before.
const HARDEST = 34; // Walls after this one are no harder, so that numbers stay whole.
const RICH = 9e14;
const GRAVITY = 11;
const EMPTY = 0, BLOCK = 1, GOLD = 2, FIND = 3;

const whole = (v, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
const NEXT_TO = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const at = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= WIDE || j >= HIGH || k >= DEEP ? -1 : (k * HIGH + j) * WIDE + i);
const across = n => n % WIDE, up = n => Math.floor(n / WIDE) % HIGH, into = n => Math.floor(n / (WIDE * HIGH));
const spotX = n => (across(n) + 0.5) * CELL - WALL_W / 2, spotY = n => (up(n) + 0.5) * CELL, spotZ = n => -(into(n) + 0.5) * CELL;

class Sim {
  // `data` is a save, in which nothing is trusted.
  constructor(data = {}, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.money = whole(data.money, RICH);
    this.wall = whole(data.wall, 9999); // How many walls are behind the player.
    this.most = Math.max(this.money, whole(data.most, RICH));
    this.broken = whole(data.broken);
    this.time = Number.isFinite(data.time) && data.time > 0 ? data.time : 0;
    this.found = FINDS.map((_, n) => data.found?.[n] === true);
    this.ups = Object.fromEntries(Object.entries(UPS).map(([id, u]) => [id, whole(data.ups?.[id], u.most ?? 400)]));
    this.tools = Math.max(1, whole(data.tools, TOOLS.length)); // How many of them one has, in order.
    this.tool = whole(data.tool, this.tools - 1);
    this.charge = Number.isFinite(data.charge) ? Math.max(0, Math.min(1, data.charge)) : 0;
    this.change = 0;
    this.held = false;
    this.ray = null; // { from: [x, y, z], to: a direction }
    this.build();
    // The wall as it was: a hexadecimal digit for every four blocks.
    if (typeof data.blocks === 'string' && data.blocks.length === SIZE / 4 && /^[0-9a-f]+$/.test(data.blocks)) {
      for (let n = 0; n < SIZE; n++) if (!(parseInt(data.blocks[n >> 2], 16) >> (n & 3) & 1)) this.blocks[n] = EMPTY;
      this.drop();
      this.bits = [];
      this.events = [];
      this.measure();
      this.wasOpen = this.open;
      this.paidWhole = data.paidWhole === true;
    }
  }
  save() {
    const { money, wall, most, broken, time, found, ups, tools, tool, charge, paidWhole } = this;
    let blocks = '';
    for (let n = 0; n < SIZE; n += 4) blocks += [0, 1, 2, 3].reduce((v, b) => v | (this.blocks[n + b] ? 1 << b : 0), 0).toString(16);
    // Bits on the floor are paid for, so that nothing is lost.
    const all = Math.min(RICH, money + Math.floor(this.bits.reduce((s, b) => s + b.worth, 0)));
    return { version: 1, money: all, wall, most: Math.max(most, all), broken, time, found, ups, tools, tool, charge, paidWhole, blocks };
  }
  // The same wall always hides the same things in the same places.
  build() {
    const { fraction } = dice(hash(`knock-knock ${this.wall}`));
    this.blocks = new Uint8Array(SIZE).fill(BLOCK);
    this.hurt = new Float32Array(SIZE); // From 0 to 1.
    for (let i = 0; i < 34; i++) this.blocks[at(Math.floor(fraction() * WIDE), Math.floor(fraction() * HIGH), 1 + Math.floor(fraction() * (DEEP - 1)))] = GOLD;
    // Cheese has holes.
    if (this.kind.id === 'cheese') for (let i = 0; i < 16; i++) {
      const x = fraction() * WIDE, y = fraction() * HIGH, z = fraction() * DEEP, r = 1 + fraction() * 1.3;
      for (let n = 0; n < SIZE; n++) if (Math.hypot(across(n) - x, up(n) - y, into(n) - z) < r) this.blocks[n] = EMPTY;
    }
    if (!this.found[this.wall % WALLS.length]) this.blocks[at(6 + Math.floor(fraction() * (WIDE - 12)), 4 + Math.floor(fraction() * 9), 2)] = FIND;
    this.bits = [];
    this.spot = null;
    this.spotIn = 5;
    this.chain = 0;
    this.cool = 0;
    this.flying = [];
    this.peckIn = 1;
    this.vacuum = { x: 1.6, z: 1.4, yaw: 0 };
    this.paidWhole = this.wasOpen = false;
    this.moved = true;
    this.measure();
  }

  // ---- how good everything is ----
  get kind() { return WALLS[this.wall % WALLS.length]; }
  get round() { return Math.floor(this.wall / WALLS.length); }
  get hp() {
    // In later rounds every tool is there, so only what the best one likes makes a difference.
    return this.round ? WALLS.at(-1).hp / 3 * ({ drill: 1.15, horn: 1.7, ball: 3 }[this.kind.likes] ?? 1) * LATER ** (Math.min(HARDEST, this.wall) - WALLS.length + 1) : this.kind.hp;
  }
  get bitWorth() { return 2.4 ** Math.min(HARDEST, this.wall) * 1.15 ** this.ups.price * (1 + 0.05 * this.found.filter(Boolean).length); }
  get power() { return 1.25 ** this.ups.power; }
  get gear() { return TOOLS[this.tool]; }
  get rate() { return this.gear.rate * 1.07 ** this.ups.speed; }
  get wide() { return 1 + 0.06 * this.ups.reach; }
  get scoopR() { return 0.42 * 1.22 ** this.ups.scoop; }
  get spotGap() { return 5.5 * 0.86 ** this.ups.spot; }
  get wallopReady() { return this.charge >= 1; }
  // What share of the needed hole is there, from 0 to 1.
  get progress() { return Math.min(1, this.through / (WIDE * HIGH * OPEN)); }
  get open() { return this.progress >= 1; }

  // ---- the shop ----
  cost(id) {
    if (id === 'tool') return TOOLS[this.tools]?.cost ?? null;
    const u = UPS[id];
    return this.ups[id] < (u.most ?? Infinity) ? u.cost(this.ups[id]) : null;
  }
  canBuy(id) {
    const cost = this.cost(id);
    return cost !== null && cost <= this.money;
  }
  // A thing stays hidden until it is nearly affordable, so the shop starts small.
  shown(id) { return id === 'tool' ? this.cost('tool') !== null && this.cost('tool') <= Math.max(700, this.most * 4) : this.ups[id] > 0 || UPS[id].cost(0) <= Math.max(60, this.most * 2); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    if (id === 'tool') this.tool = this.tools++;
    else this.ups[id]++;
    this.events.push({ type: 'buy', id });
    return true;
  }
  take(tool) {
    if (!(tool >= 0 && tool < this.tools) || tool === this.tool) return false;
    this.tool = tool;
    this.cool = Math.max(this.cool, 0.15);
    return true;
  }

  // ---- pointing ----
  // What a line of sight meets first: { block } or { floor: [x, z] } or null.
  cast([x, y, z], [dx, dy, dz]) {
    let floor = null;
    if (dy < -1e-6) {
      const t = -y / dy, fx = x + dx * t, fz = z + dz * t;
      if (fz > 0) floor = [fx, fz];
    }
    if (floor || dz > -1e-6) return floor && { floor };
    // Small steps through the wall are quick enough and never miss a block's middle.
    const start = -z / dz, end = (-WALL_D - z) / dz;
    for (let t = start + 0.001; t < end; t += CELL * 0.2) {
      const n = at(Math.floor((x + dx * t + WALL_W / 2) / CELL), Math.floor((y + dy * t) / CELL), Math.floor(-(z + dz * t) / CELL));
      if (n >= 0 && this.blocks[n]) return { block: n };
    }
    // Close to the edge of a hole counts as well: fingers are wide.
    const px = (x + dx * start + WALL_W / 2) / CELL - 0.5, py = (y + dy * start) / CELL - 0.5;
    let best = null, near = 3.2;
    for (let n = 0; n < SIZE; n++) {
      if (!this.blocks[n]) continue;
      const d = Math.hypot(across(n) - px, up(n) - py) + into(n) * 0.1;
      if (d < near) { near = d; best = n; }
    }
    return best === null ? null : { block: best };
  }
  aim(from, to) { this.ray = { from, to }; }
  hold(on) { this.held = on; }

  // ---- breaking ----
  // Hurts everything around a block. Returns how many broke.
  blast(n, hit, r, { through = 0, flat = false, liked = true } = {}) {
    const ci = across(n), cj = up(n), ck = into(n), R = Math.ceil(r), force = hit * this.power * (liked && this.kind.likes === this.gear.id ? LIKED : 1) / this.hp;
    let broke = 0, hurt = false;
    for (let k = Math.max(0, ck - R); k <= Math.min(DEEP - 1, ck + R + through); k++) for (let j = Math.max(0, cj - R); j <= Math.min(HIGH - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(WIDE - 1, ci + R); i++) {
      const m = at(i, j, k);
      if (!this.blocks[m]) continue;
      const dk = k > ck ? Math.max(0, k - ck - through) : k - ck, d = Math.hypot(i - ci, j - cj, flat ? 0 : dk) / r;
      if (d >= 1 || (flat && k && this.blocks[at(i, j, k - 1)])) continue;
      this.hurt[m] += force * (1 - 0.65 * d);
      hurt = true;
      if (this.hurt[m] >= 1) { this.crumble(m, n); broke++; }
    }
    if (hurt) this.moved = true;
    if (broke) this.drop();
    return broke;
  }
  // A block comes off and becomes a bit. `from` is where it was hit.
  crumble(n, from = n, fallen = false) {
    const what = this.blocks[n];
    this.blocks[n] = EMPTY;
    this.hurt[n] = 0;
    this.broken++;
    this.moved = true;
    const x = spotX(n), y = spotY(n), z = spotZ(n);
    if (what === FIND) {
      const f = this.wall % FINDS.length;
      if (!this.found[f]) {
        this.found[f] = true;
        this.events.push({ type: 'find', find: FINDS[f], x, y, z });
      }
    }
    const worth = this.bitWorth * (what === GOLD ? GOLD_WORTH : 1) * (fallen ? FALLEN : 1);
    if (what === GOLD) this.events.push({ type: 'gold', x, y, z });
    if (this.bits.length >= BITS && what !== GOLD) {
      this.bits[Math.floor(this.chance() * this.bits.length)].worth += worth;
      return;
    }
    const r = () => this.chance() - 0.5, { bits } = this.kind;
    this.bits.push({
      x, y, z, worth, gold: what === GOLD, color: bits[Math.floor(this.chance() * bits.length)], rest: false, age: 0, spin: this.chance() * 6, size: 0.5 + this.chance() * 0.5,
      vx: fallen ? r() * 0.8 : (x - spotX(from)) * 3 + r() * 1.6, vy: fallen ? 0 : 1 + this.chance() * 2, vz: fallen ? 0.7 + this.chance() : 1 + this.chance() * 1.8 - z * 1.4,
    });
  }
  // Whatever no longer hangs on to the floor, the ceiling or the sides comes down.
  drop() {
    const held = new Uint8Array(SIZE), queue = [];
    for (let n = 0; n < SIZE; n++) {
      const i = across(n), j = up(n);
      if (this.blocks[n] && (i === 0 || j === 0 || i === WIDE - 1 || j === HIGH - 1)) { held[n] = 1; queue.push(n); }
    }
    for (let q = 0; q < queue.length; q++) {
      const i = across(queue[q]), j = up(queue[q]), k = into(queue[q]);
      for (const [di, dj, dk] of NEXT_TO) {
        const m = at(i + di, j + dj, k + dk);
        if (m >= 0 && this.blocks[m] && !held[m]) { held[m] = 1; queue.push(m); }
      }
    }
    let fell = 0, x = 0, y = 0;
    for (let n = 0; n < SIZE; n++) if (this.blocks[n] && !held[n]) { fell++; x += spotX(n); y += spotY(n); this.crumble(n, n, true); }
    if (fell >= 8) this.events.push({ type: 'fell', n: fell, x: x / fell, y: y / fell });
  }
  measure() {
    this.version = (this.version ?? 0) + 1;
    this.through = 0;
    this.left = 0;
    for (let c = 0; c < WIDE * HIGH; c++) {
      let any = 0;
      for (let k = 0; k < DEEP; k++) if (this.blocks[c + k * WIDE * HIGH]) any++;
      this.left += any;
      if (!any) this.through++;
    }
  }

  strike(n) {
    const { gear } = this, hit = { type: 'hit', tool: gear.id, n, x: spotX(n), y: spotY(n), z: spotZ(n) + CELL / 2 };
    if (gear.fly) {
      this.flying.push({ ...hit, t: gear.fly });
      this.events.push({ ...hit, type: 'throw', time: gear.fly });
    } else this.land(hit);
  }
  land(hit) {
    const { gear } = this, tool = TOOLS.find(t => t.id === hit.tool), { spot } = this;
    let broke = 0;
    if (spot && Math.hypot(hit.x - spot.x, hit.y - spot.y) < (tool.r * this.wide * 0.5 + 0.9) * CELL) {
      // A weak spot bursts, and more so for every one in a row.
      this.chain = Math.min(5, this.chain + 1);
      this.spot = null;
      this.spotIn = this.spotGap * 0.35;
      this.events.push({ type: 'burst', x: spot.x, y: spot.y, z: spot.z, chain: this.chain });
      broke += this.blast(spot.n, (4 + this.chain) * Math.max(1, gear.hit * 0.6), 2.5 + this.chain * 0.22 + this.ups.spot * 0.15, { liked: false });
    }
    broke += this.blast(hit.n, tool.hit, tool.r * this.wide, tool);
    this.events.push({ ...hit, broke, liked: this.kind.likes === tool.id });
    this.charge = Math.min(1, this.charge + (1 + 0.08 * this.ups.wallop) / WALLOP / tool.rate * 3);
  }
  // The big one, where the player points, or in the middle of what is left.
  wallop() {
    if (!this.wallopReady) return false;
    let n = this.ray && this.cast(this.ray.from, this.ray.to)?.block;
    if (!(n >= 0)) {
      const all = [...this.blocks.keys()].filter(b => this.blocks[b]);
      if (!all.length) return false;
      n = all.reduce((a, b) => (Math.hypot(spotX(b), spotY(b) - 1.5) < Math.hypot(spotX(a), spotY(a) - 1.5) ? b : a));
    }
    this.charge = 0;
    this.events.push({ type: 'wallop', n, x: spotX(n), y: spotY(n), z: spotZ(n) });
    this.blast(n, (26 + this.ups.wallop * 4) * Math.max(1, this.gear.hit * 0.7), 4 + this.ups.wallop * 0.22, { liked: false });
    return true;
  }

  // ---- bits ----
  // Picks up what lies around a place on the floor.
  scoop(x, z, r = this.scoopR, by = 'hand') {
    let got = 0;
    const from = [];
    this.bits = this.bits.filter(b => {
      if (!b.rest || Math.hypot(b.x - x, b.z - z) > r) return true;
      got += b.worth;
      from.push([b.x, b.y, b.z, b.gold ? 0xe0ab3a : b.color]);
      return false;
    });
    if (from.length) this.events.push({ type: 'scoop', by, pay: this.earn(got), from });
    return from.length;
  }
  earn(worth) {
    const all = worth + this.change, pay = Math.floor(all + 1e-9);
    this.change = Math.max(0, all - pay);
    this.money = Math.min(RICH, this.money + pay);
    this.most = Math.max(this.most, this.money);
    return pay;
  }

  // ---- time passes ----
  step(dt) {
    this.time += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.held && this.ray) {
      const to = this.cast(this.ray.from, this.ray.to);
      if (to?.floor) this.scoop(...to.floor);
      else if (to && !this.cool) {
        this.cool = 1 / this.rate;
        this.strike(to.block);
      }
    }
    this.flying = this.flying.filter(f => {
      if ((f.t -= dt) > 0) return true;
      this.land(f);
      return false;
    });
    this.weak(dt);
    this.helpers(dt);
    this.fall(dt);
    if (!this.moved) return;
    this.moved = false;
    this.measure();
    if (this.open && !this.wasOpen) {
      this.wasOpen = true;
      this.events.push({ type: 'open' });
    }
    if (!this.left && !this.paidWhole) {
      this.paidWhole = true;
      this.events.push({ type: 'whole', pay: this.earn(SIZE * this.bitWorth * WHOLE) });
    }
  }
  weak(dt) {
    const { spot } = this;
    if (spot) {
      if (!this.blocks[spot.n]) { this.spot = null; this.spotIn = Math.min(1, this.spotGap); }
      else if ((spot.t += dt) > SPOT_LASTS) { this.spot = null; this.spotIn = this.spotGap; this.chain = 0; }
      return;
    }
    if ((this.spotIn -= dt) > 0 || !this.left) return;
    this.spotIn = this.spotGap;
    for (let tries = 0; tries < 30; tries++) {
      const i = 2 + Math.floor(this.chance() * (WIDE - 4)), j = 2 + Math.floor(this.chance() * (HIGH - 4));
      for (let k = 0; k < DEEP; k++) {
        const n = at(i, j, k);
        if (!this.blocks[n]) continue;
        this.spot = { n, x: spotX(n), y: spotY(n), z: -k * CELL, t: 0 };
        return;
      }
    }
  }
  helpers(dt) {
    const { pecker, vacuum } = this.ups;
    if (pecker && (this.peckIn -= dt) <= 0 && this.left) {
      this.peckIn = 0.9;
      // It goes on where it was for a while.
      if (!(this.peckAt >= 0) || !this.blocks[this.peckAt] || this.chance() < 0.1) {
        const from = Math.floor(this.chance() * WIDE * HIGH);
        this.peckAt = -1;
        for (let c = 0; c < WIDE * HIGH && this.peckAt < 0; c++) for (let k = 0; k < DEEP; k++) {
          const n = (from + c) % (WIDE * HIGH) + k * WIDE * HIGH;
          if (this.blocks[n]) { this.peckAt = n; break; }
        }
      }
      const n = this.peckAt;
      if (n >= 0) {
        this.events.push({ type: 'peck', x: spotX(n), y: spotY(n), z: spotZ(n) });
        this.blast(n, 0.9 + pecker * 0.45, 1.6, { liked: false });
      }
    }
    if (vacuum) {
      const v = this.vacuum, bit = this.bits.reduce((best, b) => (b.rest && b.z > 0.1 && (!best || Math.hypot(b.x - v.x, b.z - v.z) < Math.hypot(best.x - v.x, best.z - v.z)) ? b : best), null);
      if (bit) {
        const dx = bit.x - v.x, dz = bit.z - v.z, far = Math.hypot(dx, dz), go = Math.min(far, (0.4 + 0.2 * vacuum) * dt);
        if (far > 0.02) { v.x += dx / far * go; v.z += dz / far * go; v.yaw = Math.atan2(dx, dz); }
        this.scoop(v.x, v.z, 0.26, 'vacuum');
      }
    }
  }
  fall(dt) {
    for (const b of this.bits) {
      b.age += dt;
      if (b.rest) continue;
      b.vy -= GRAVITY * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.spin += dt * 7;
      const side = WALL_W / 2 - 0.1;
      if (Math.abs(b.x) > side) { b.x = Math.sign(b.x) * side; b.vx *= -0.4; }
      if (b.z > 2.1) { b.z = 2.1; b.vz *= -0.3; }
      // Nothing comes to rest inside the wall.
      if (b.z < 0.12 && b.y < 0.5) b.vz = Math.max(b.vz, 1.2);
      if (b.y < 0.07) {
        b.y = 0.07;
        if (b.vy < -1.3) { b.vy *= -0.32; b.vx *= 0.6; b.vz *= 0.6; }
        else if (b.z >= 0.12) { b.rest = true; }
        else b.vy = 0;
      }
    }
  }
  // Through the hole, into the next room. Everything on the floor comes along.
  climb() {
    if (!this.open) return false;
    const pay = this.earn(this.bits.reduce((s, b) => s + b.worth, 0)), joke = JOKES[this.wall % JOKES.length], from = this.wall;
    // The lost thing is never left behind.
    const f = from % FINDS.length, missed = !this.found[f];
    this.found[f] = true;
    this.wall++;
    this.build();
    this.events.push({ type: 'climb', pay, joke, from, find: missed ? FINDS[f] : null, won: this.wall % WALLS.length === 0 });
    return true;
  }
}
