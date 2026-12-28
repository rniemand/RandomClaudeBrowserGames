// Clearfell: rules and balance numbers. No drawing and no browser features, so tools/balance.mjs can play it.
// Positions are unit vectors on the globe. Distances are in units of roughly one tree's width.

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- balance numbers

// Each world has one trait that changes how it plays. After the last one they come round again, tougher.
const WORLDS = [
  { name: 'Thimble', tree: 'pine', count: 420, trait: 'A small world of soft pine. A good place to learn.' },
  { name: 'Rustmoor', tree: 'maple', count: 800, topple: 0.2, trait: 'Top-heavy maples: trees topple into each other far more often.' },
  { name: 'Dunmere', tree: 'palm', count: 1200, walk: 0.7, price: 1.4, trait: 'Soft sand: the crew walks slowly, but palm sells for 40% more.' },
  { name: 'Hoarwick', tree: 'fir', count: 1700, crit: 3, trait: 'Frozen through: clean cuts do three times their usual extra damage.' },
  { name: 'Cinderlea', tree: 'char', count: 2800, hp: 0.5, price: 0.7, trait: 'Hollow, burnt trunks: twice as many trees, half as tough.' },
  { name: 'Mirecap', tree: 'cap', count: 2400, wide: 1, trait: 'Springy caps: every topple knocks one more tree than usual.' },
  { name: 'Vitrine', tree: 'glass', count: 3000, hp: 1.8, price: 2, trait: 'Glass trees: hard to cut, and worth double.' },
  { name: 'Old Mother', tree: 'giant', count: 650, hp: 14, price: 9, size: 2.1, trait: 'A few hundred giants. Each one is a job for the whole crew.' },
];
const HP = 4; // toughness of a tree on the first world
const HP_GROWTH = 14; // per world
const PRICE_GROWTH = 3.5;

// Bought with coins, lost when the forest regrows.
const GOODS = {
  edge: { name: 'Axe edge', cost: 7, growth: 1.25, max: 400 },
  crew: { name: 'Woodcutter', cost: 10, growth: 1.26, max: 60 },
  swing: { name: 'Axe handle', cost: 18, growth: 1.34, max: 30 },
  reach: { name: 'Axe head', cost: 30, growth: 2.1, max: 14 },
  boots: { name: 'Boots', cost: 25, growth: 1.34, max: 30 },
  sling: { name: 'Log sling', cost: 60, growth: 1.75, max: 14 },
  mill: { name: 'Sawmill', cost: 90, growth: 3.4, max: 9 },
  topple: { name: 'Wedge', cost: 70, growth: 1.9, max: 12 },
  crit: { name: 'Whetstone', cost: 120, growth: 1.8, max: 12 },
};
// Bought with acorns, kept for good.
const GROVE = {
  heft: { name: 'Heft', cost: 2, growth: 1.6, max: 60 },
  name: { name: 'Good name', cost: 3, growth: 1.6, max: 60 },
  friends: { name: 'Old friends', cost: 3, growth: 1.7, max: 10 },
  gale: { name: 'Gale', cost: 5, growth: 2.1, max: 10 },
  foreman: { name: 'Foreman', cost: 8, growth: 1, max: 1 },
  night: { name: 'Night shift', cost: 5, growth: 1.9, max: 5 },
  thrift: { name: 'Thrift', cost: 6, growth: 2, max: 10 },
  sweep: { name: 'Wide swing', cost: 14, growth: 3.2, max: 4 },
  camp: { name: 'Travelling camp', cost: 25, growth: 1, max: 1 },
  airlift: { name: 'Airlift', cost: 30, growth: 1, max: 1 },
  flume: { name: 'Log flume', cost: 20, growth: 2.6, max: 5 },
  mast: { name: 'Mast year', cost: 16, growth: 2.3, max: 20 },
  domino: { name: 'Long fall', cost: 60, growth: 1, max: 1 },
};

const BASE = { swing: 0.95, handSwing: 0.34, walk: 1.7, reach: 1.35 };
const TOPPLE = { chance: 0.05, step: 0.05, depth: 2 };
const CRIT_POWER = 4;
const FRENZY = 12; // seconds of double speed after an amber tree
const AMBER = { every: 50, spread: 40, life: 30, trees: 25, seconds: 20 };
const OFFCUTS = 0.35; // share of normal income while standing about on a bare world
const ACORNS = { first: 8, growth: 1.8, clear: 0.5 };
const AWAY_FREE = 300; // seconds away that are not counted as away
const GOAL_BONUS = 0.05;
const SAVE_VERSION = 1;

// Goals are listed in the order most players meet them. Each adds to the price of timber for good.
const GOALS = [
  { id: 'cut10', text: 'Fell 10 trees by hand', at: 10, of: s => s.total.hand },
  { id: 'hire1', text: 'Hire a woodcutter', at: 1, of: s => s.goods.crew },
  { id: 'cut100', text: 'Fell 100 trees', at: 100, of: s => s.total.trees },
  { id: 'hire6', text: 'Hire 6 woodcutters', at: 6, of: s => s.goods.crew },
  { id: 'mill2', text: 'Set down a second sawmill', at: 2, of: s => s.mills.length },
  { id: 'amber1', text: 'Fell an amber tree by hand', at: 1, of: s => s.total.amber },
  { id: 'world1', text: 'Clear Thimble', at: 1, of: s => s.best },
  { id: 'chain4', text: 'Topple 4 trees in one chain', at: 4, of: s => s.total.chain },
  { id: 'season1', text: 'Let the forest regrow', at: 1, of: s => s.seasons },
  { id: 'world2', text: 'Clear Rustmoor', at: 2, of: s => s.best },
  { id: 'quick', text: 'Clear a world in under 4 minutes', at: 1, of: s => s.total.quick },
  { id: 'cut5k', text: 'Fell 5,000 trees', at: 5e3, of: s => s.total.trees },
  { id: 'world3', text: 'Clear Dunmere', at: 3, of: s => s.best },
  { id: 'onemill', text: 'Clear Rustmoor or beyond with one sawmill', at: 1, of: s => s.total.onemill },
  { id: 'hire30', text: 'Hire 30 woodcutters in one season', at: 30, of: s => s.goods.crew },
  { id: 'world4', text: 'Clear Hoarwick', at: 4, of: s => s.best },
  { id: 'gale100', text: 'Fell 100 trees with one gale', at: 100, of: s => s.total.gale },
  { id: 'nohand', text: 'Clear Rustmoor or beyond without swinging yourself', at: 1, of: s => s.total.nohand },
  { id: 'world5', text: 'Clear Cinderlea', at: 5, of: s => s.best },
  { id: 'cut50k', text: 'Fell 50,000 trees', at: 5e4, of: s => s.total.trees },
  { id: 'amber20', text: 'Fell 20 amber trees', at: 20, of: s => s.total.amber },
  { id: 'world6', text: 'Clear Mirecap', at: 6, of: s => s.best },
  { id: 'chain10', text: 'Topple 10 trees in one chain', at: 10, of: s => s.total.chain },
  { id: 'world7', text: 'Clear Vitrine', at: 7, of: s => s.best },
  { id: 'minute', text: 'Clear a world in under a minute', at: 1, of: s => s.total.minute },
  { id: 'world8', text: 'Clear Old Mother', at: 8, of: s => s.best },
  { id: 'cut500k', text: 'Fell 500,000 trees', at: 5e5, of: s => s.total.trees },
  { id: 'season20', text: 'See 20 seasons', at: 20, of: s => s.seasons },
  { id: 'world12', text: 'Clear 12 worlds in one season', at: 12, of: s => s.best },
  { id: 'world16', text: 'Clear 16 worlds in one season', at: 16, of: s => s.best },
  { id: 'cut5m', text: 'Fell 5 million trees', at: 5e6, of: s => s.total.trees },
  { id: 'world24', text: 'Clear 24 worlds in one season', at: 24, of: s => s.best },
];

// ---------------------------------------------------------------- helpers

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// Direction along the ground at a that leads away from b.
function awayFrom(a, b) {
  const d = dot(a, b);
  const v = [a[0] * d - b[0], a[1] * d - b[1], a[2] * d - b[2]];
  if (Math.hypot(v[0], v[1], v[2]) > 1e-6) return unit(v);
  return unit(Math.abs(a[1]) < 0.9 ? [a[2], 0, -a[0]] : [0, a[2], -a[1]]);
}
function between(a, b, t) {
  const angle = Math.acos(clamp(dot(a, b), -1, 1));
  if (angle < 1e-5) return b;
  const s = Math.sin(angle);
  // Opposite points have no single shortest path. Any path will do.
  if (s < 1e-4) return unit([a[0] + (b[0] - a[0]) * t + 1e-3, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  const u = Math.sin((1 - t) * angle) / s;
  const v = Math.sin(t * angle) / s;
  return [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v];
}

const worldType = n => WORLDS[n % WORLDS.length];
const toughness = n => HP * HP_GROWTH ** n * (worldType(n).hp || 1);
const NUMERALS = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
function worldName(n) {
  const lap = Math.floor(n / WORLDS.length);
  return worldType(n).name + (NUMERALS[lap] ?? ` ${lap + 1}`);
}

// ---------------------------------------------------------------- the ground and its trees

class Globe {
  constructor(index, seed) {
    this.index = index;
    this.type = worldType(index);
    this.size = this.type.size || 1;
    const rnd = random(seed);
    this.R = Math.sqrt((this.type.count * 1.28) / (2 * TAU)) * this.size;
    this.waves = Array.from({ length: 9 }, (_, i) => {
      const f = i < 4 ? 2.2 : i < 7 ? 4.5 : 9;
      return { d: unit([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]).map(c => c * f), p: rnd() * TAU, a: i < 4 ? 1 : i < 7 ? 0.45 : 0.16 };
    });
    // Take the lowest ground as water and the highest as rock, whatever the noise happens to give.
    const samples = [];
    for (let i = 0; i < 700; i++) samples.push(this.height(this.spot(i, 700)));
    samples.sort((a, b) => a - b);
    this.sea = samples[Math.floor(700 * 0.1)];
    this.rock = samples[Math.floor(700 * 0.94)];

    const middle = samples[350];
    this.start = [0, 0, 1];
    let nearest = Infinity;
    for (let i = 0; i < 60; i++) {
      const p = this.spot(Math.floor(rnd() * 700), 700);
      const miss = Math.abs(this.height(p) - middle);
      if (miss < nearest) [nearest, this.start] = [miss, p];
    }

    const spots = Math.round(this.type.count * 1.25);
    const pos = [];
    const clearing = Math.cos((2.3 * this.size) / this.R);
    for (let i = 0; i < spots; i++) {
      const p = this.spot(i + 0.5, spots);
      const jitter = (0.62 * this.size) / this.R;
      const q = unit(p.map(c => c + (rnd() - 0.5) * jitter));
      const h = this.height(q);
      if (h < this.sea + 0.05 || h > this.rock || dot(q, this.start) > clearing) continue;
      pos.push(q);
    }
    this.trees = pos;
    this.count = pos.length;
    this.link();
  }
  // Evenly spread points: the i-th of n on a spiral from pole to pole.
  spot(i, n) {
    const y = 1 - (2 * (i + 0.5)) / (n + 1);
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * 2.399963229728653;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }
  height(p) {
    let h = 0;
    for (const w of this.waves) h += w.a * Math.sin(p[0] * w.d[0] + p[1] * w.d[1] + p[2] * w.d[2] + w.p);
    return h;
  }
  isLand(p) {
    const h = this.height(p);
    return h > this.sea + 0.02 && h < this.rock;
  }
  distance(a, b) {
    return Math.acos(clamp(dot(a, b), -1, 1)) * this.R;
  }
  // Water and rock take three times as long to cross.
  walk(a, b) {
    let slow = 0;
    for (let i = 1; i < 7; i++) if (!this.isLand(between(a, b, i / 7))) slow++;
    return this.distance(a, b) * (1 + slow / 3);
  }
  // For each tree, the trees standing next to it, nearest first.
  link() {
    const cell = 1.9 * this.size;
    const key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
    const grid = new Map();
    const cells = this.trees.map(p => p.map(c => Math.floor((c * this.R) / cell)));
    cells.forEach((c, i) => {
      const k = key(...c);
      if (grid.has(k)) grid.get(k).push(i);
      else grid.set(k, [i]);
    });
    this.near = this.trees.map((p, i) => {
      const found = [];
      const [x, y, z] = cells[i];
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (let c = -1; c < 2; c++)
            for (const j of grid.get(key(x + a, y + b, z + c)) || []) {
              if (j === i) continue;
              const d = dot(p, this.trees[j]);
              found.push([d, j]);
            }
      return found
        .sort((a, b) => b[0] - a[0])
        .slice(0, 8)
        .map(f => f[1]);
    });
  }
}

// ---------------------------------------------------------------- the game

class Sim {
  constructor(save) {
    this.events = [];
    this.quiet = false; // true while catching up, when nobody is watching
    this.view = null; // where the player is looking, so amber trees appear in sight
    this.random = random((Math.random() * 2 ** 32) >>> 0);
    this.time = 0;
    this.frenzy = 0;
    this.income = 0; // coins a second, smoothed
    this.earnedNow = 0;
    this.reset();
    if (save) this.load(save);
  }
  reset() {
    this.coins = 0;
    this.acorns = 0;
    this.seasons = 0;
    this.best = 0; // most worlds cleared in one season
    this.grove = Object.fromEntries(Object.keys(GROVE).map(k => [k, 0]));
    this.goals = [];
    this.total = { trees: 0, hand: 0, amber: 0, chain: 0, gale: 0, quick: 0, minute: 0, onemill: 0, nohand: 0, coins: 0, acorns: 0, time: 0 };
    this.settings = { foreman: true, camp: true, sound: true };
    this.seed = (this.random() * 2 ** 31) >>> 0;
    this.newSeason();
  }
  newSeason() {
    this.coins = 0;
    this.goods = Object.fromEntries(Object.keys(GOODS).map(k => [k, 0]));
    this.charge = 0;
    this.income = this.lastIncome = this.earnedNow = 0;
    this.seasonTime = 0;
    this.pending = 0; // acorns from worlds already cleared this season
    this.refresh();
    this.enter(0);
  }
  enter(index, cut) {
    this.world = index;
    this.globe = new Globe(index, (this.seed + this.seasons * 7919 + index * 104729) >>> 0);
    const n = this.globe.count;
    const { price = 1 } = this.globe.type;
    this.treeHp = toughness(index);
    this.treePrice = PRICE_GROWTH ** index * price;
    this.hp = new Float64Array(n).fill(this.treeHp);
    this.standing = n;
    if (cut) for (let i = 0; i < n; i++) if (cut[i]) (this.hp[i] = 0), this.standing--;
    this.claimed = new Uint8Array(n);
    this.mills = [];
    this.amber = null;
    this.amberIn = AMBER.every * 0.6;
    this.worldTime = 0;
    this.worldHand = 0;
    this.worldMills = 1;
    this.crew = [];
    this.addMill(this.globe.start);
    this.staff();
    this.refresh();
    this.emit({ type: 'world' });
  }
  emit(event) {
    if (!this.quiet) this.events.push(event);
  }

  // ---- what upgrades add up to
  refresh() {
    const { goods: g, grove: v } = this;
    const type = worldType(this.world || 0);
    const fx = (this.fx = {});
    fx.damage = (1 + 0.5 * g.edge) * 2 ** Math.floor(g.edge / 10) * 1.35 ** v.heft;
    fx.crewSize = 0 + g.crew + 2 * v.friends;
    fx.handDamage = fx.damage * (1.5 + 0.25 * fx.crewSize);
    const speed = 1 + 0.09 * g.swing;
    fx.swing = BASE.swing / speed;
    fx.handSwing = BASE.handSwing / (1 + 0.04 * g.swing);
    fx.walk = BASE.walk * (1 + 0.12 * g.boots) * (type.walk || 1);
    fx.reach = (BASE.reach + 0.24 * g.reach) * (type.size || 1);
    fx.load = 1 + g.sling;
    fx.kits = 1 + g.mill;
    fx.topple = Math.min(0.85, (g.topple ? TOPPLE.chance : 0) + TOPPLE.step * g.topple + (type.topple || 0));
    fx.depth = TOPPLE.depth + g.topple;
    fx.fan = 1 + (type.wide || 0) + v.domino;
    fx.crit = 0.03 * g.crit;
    fx.critPower = CRIT_POWER * (type.crit || 1);
    fx.sweep = v.sweep;
    fx.flume = 0.2 * v.flume;
    fx.price = 1.3 ** v.name * (1 + GOAL_BONUS * this.goals.length);
    fx.thrift = 0.9 ** v.thrift;
    fx.acorns = 1.15 ** v.mast;
    fx.galeReach = (3.2 + 0.55 * v.gale) * (type.size || 1);
    fx.awayShare = 0.5 + 0.1 * v.night;
    fx.awayHours = 8 + 4 * v.night;
  }
  get value() {
    return this.treePrice * this.fx.price;
  }
  get cleared() {
    return this.standing === 0;
  }
  get kitsLeft() {
    return this.fx.kits - this.mills.length;
  }
  get galeNeeds() {
    return Math.round(this.globe.count * 0.09 * 0.94 ** (this.grove.gale - 1)) + 15;
  }
  worldAcorns(index) {
    return ACORNS.first * ACORNS.growth ** index;
  }
  // What a regrowth would pay now.
  get harvest() {
    const part = this.cleared ? 0 : this.worldAcorns(this.world) * (1 - this.standing / this.globe.count);
    return Math.floor((this.pending + part) * this.fx.acorns + 1e-9);
  }

  // ---- buying
  price(key) {
    const g = GOODS[key];
    return Math.ceil(g.cost * g.growth ** this.goods[key] * this.fx.thrift);
  }
  // How many can be bought, up to `want`, and what they cost together.
  quote(key, want = 1) {
    const g = GOODS[key];
    let cost = 0;
    let n = 0;
    while (n < want && this.goods[key] + n < g.max) {
      const next = Math.ceil(g.cost * g.growth ** (this.goods[key] + n) * this.fx.thrift);
      if (n && cost + next > this.coins) break;
      cost += next;
      n++;
    }
    return { n, cost, ok: n > 0 && cost <= this.coins };
  }
  buy(key, want = 1) {
    const q = this.quote(key, want);
    if (!q.ok) return 0;
    this.coins -= q.cost;
    this.goods[key] += q.n;
    this.refresh();
    if (key === 'crew') this.staff();
    this.checkGoals();
    return q.n;
  }
  grovePrice(key) {
    return Math.ceil(GROVE[key].cost * GROVE[key].growth ** this.grove[key]);
  }
  plant(key) {
    const cost = this.grovePrice(key);
    if (this.grove[key] >= GROVE[key].max || this.acorns < cost) return false;
    this.acorns -= cost;
    this.grove[key]++;
    this.refresh();
    if (key === 'friends') this.staff();
    return true;
  }
  regrow() {
    const gain = this.harvest;
    if (gain < 1) return 0;
    this.acorns += gain;
    this.total.acorns += gain;
    this.seasons++;
    this.newSeason();
    this.checkGoals();
    return gain;
  }
  moveOn() {
    if (!this.cleared) return false;
    for (const w of this.crew) if (w.load) this.earn(w.load * this.value);
    this.enter(this.world + 1);
    return true;
  }

  // ---- sawmills
  addMill(p) {
    const { globe } = this;
    const cost = new Float32Array(globe.count);
    const order = [];
    for (let i = 0; i < globe.count; i++) {
      if (this.hp[i] <= 0) continue;
      cost[i] = globe.walk(p, globe.trees[i]);
      order.push(i);
    }
    order.sort((a, b) => cost[a] - cost[b]);
    this.mills.push({ p, cost, order, next: 0 });
    this.worldMills = Math.max(this.worldMills, this.mills.length);
  }
  canPlace(p) {
    const { globe } = this;
    const near = Math.cos((1.1 * globe.size) / globe.R);
    if (!globe.isLand(p)) return 'Not on water or rock';
    if (this.mills.some(m => globe.distance(m.p, p) < 2.4)) return 'Too close to another sawmill';
    if (!this.grove.airlift && globe.trees.some((t, i) => this.hp[i] > 0 && dot(t, p) > near)) return 'Needs cleared ground';
    return '';
  }
  place(p) {
    if (this.kitsLeft < 1 || this.canPlace(p)) return false;
    const { globe } = this;
    const near = Math.cos((1.5 * globe.size) / globe.R);
    globe.trees.forEach((t, i) => {
      if (this.hp[i] > 0 && dot(t, p) > near) this.fell(i, awayFrom(t, p), 'gale', 99);
    });
    this.addMill(p);
    this.emit({ type: 'mill', p });
    this.checkGoals();
    return true;
  }
  // Finds the spot that saves the most walking. Returns null if no spot saves a useful amount.
  bestSpot() {
    const { globe } = this;
    const trees = [];
    for (let k = 0; k < 160; k++) {
      const i = Math.floor(this.random() * globe.count);
      if (this.hp[i] > 0) trees.push([globe.trees[i], Math.min(...this.mills.map(m => globe.distance(m.p, globe.trees[i])))]);
    }
    if (!trees.length) return null;
    let best = null;
    let most = trees.reduce((sum, t) => sum + t[1], 0) * 0.06;
    for (let k = 0; k < 90; k++) {
      const i = Math.floor(this.random() * globe.count);
      if (this.hp[i] > 0 && !this.grove.airlift) continue;
      const p = globe.trees[i];
      let saved = 0;
      for (const [t, d] of trees) saved += Math.max(0, d - globe.distance(p, t));
      if (saved > most && !this.canPlace(p)) [most, best] = [saved, p];
    }
    return best;
  }
  // Packs up the sawmill that is furthest from any standing tree, to be set down elsewhere.
  recall() {
    if (this.mills.length < 2 || this.cleared) return false;
    let worst = 0;
    let far = -1;
    this.mills.forEach((m, k) => {
      const i = this.nextFrom(m);
      const d = i < 0 ? Infinity : m.cost[i];
      if (d > far) [far, worst] = [d, k];
    });
    this.mills.splice(worst, 1);
    this.emit({ type: 'recall' });
    return true;
  }

  // ---- cutting
  earn(coins) {
    this.coins += coins;
    this.total.coins += coins;
    this.earnedNow += coins;
  }
  hit(i, damage, dir, by) {
    if (this.hp[i] <= 0) return false;
    const crit = this.random() < this.fx.crit;
    this.hp[i] -= crit ? damage * this.fx.critPower : damage;
    if (this.hp[i] > 0) {
      this.emit({ type: 'hit', i, by, crit, dir });
      return false;
    }
    this.fell(i, dir, by, 0, crit);
    return true;
  }
  // depth counts trees toppled by other trees. Returns how many came down in all.
  fell(i, dir, by, depth, crit) {
    this.hp[i] = 0;
    this.standing--;
    this.total.trees++;
    if (by === 'hand') this.total.hand++;
    if (by !== 'crew' || depth > 0) this.earn(this.value);
    if (this.grove.gale) this.charge = Math.min(this.galeNeeds, this.charge + (by === 'gale' ? 0 : 1));
    this.emit({ type: 'fell', i, dir, by, depth, crit });
    if (this.amber?.i === i) {
      this.amber = null;
      if (by !== 'crew') {
        this.total.amber++;
        const coins = this.value * AMBER.trees + this.income * AMBER.seconds;
        this.earn(coins);
        this.frenzy = FRENZY;
        this.emit({ type: 'amber', i, coins });
      }
    }
    let fallen = 1;
    if (depth < this.fx.depth && this.random() < this.fx.topple) {
      let hits = 0;
      const p = this.globe.trees[i];
      for (const j of this.globe.near[i]) {
        if (this.hp[j] <= 0) continue;
        const to = awayFrom(this.globe.trees[j], p);
        if (dot(to, dir) < 0.35) continue;
        fallen += this.fell(j, to, by, depth + 1);
        if (++hits >= this.fx.fan) break;
      }
    }
    if (depth === 0) {
      this.total.chain = Math.max(this.total.chain, fallen);
      if (fallen > 3) this.emit({ type: 'chain', i, n: fallen, by });
    }
    if (!this.standing && !this.done) this.finish();
    return fallen;
  }
  // The player's own swing: everything within reach of p.
  chop(p) {
    const { globe, fx } = this;
    const near = Math.cos(fx.reach / globe.R);
    let hits = 0;
    this.worldHand++;
    for (let i = 0; i < globe.count; i++) {
      if (this.hp[i] <= 0) continue;
      const t = globe.trees[i];
      if (dot(t, p) < near) continue;
      this.hit(i, fx.handDamage, awayFrom(t, p), 'hand');
      hits++;
    }
    return hits;
  }
  get handWait() {
    return this.fx.handSwing / (this.frenzy > 0 ? 2 : 1);
  }
  gale(p) {
    if (!this.grove.gale || this.charge < this.galeNeeds || this.cleared) return 0;
    this.charge = 0;
    const { globe, fx } = this;
    const near = Math.cos(Math.min(3, fx.galeReach / globe.R));
    const before = this.standing;
    this.emit({ type: 'gale', p, reach: fx.galeReach });
    for (let i = 0; i < globe.count; i++) {
      const t = globe.trees[i];
      if (this.hp[i] > 0 && dot(t, p) > near) this.hit(i, fx.handDamage * 30, awayFrom(t, p), 'gale');
    }
    const n = before - this.standing;
    this.total.gale = Math.max(this.total.gale, n);
    this.checkGoals();
    return n;
  }
  finish() {
    this.done = this.world;
    const pay = this.worldAcorns(this.world) * (1 + ACORNS.clear);
    this.pending += pay;
    this.best = Math.max(this.best, this.world + 1);
    if (this.worldTime < 240) this.total.quick++;
    if (this.worldTime < 60) this.total.minute++;
    if (this.world > 0 && this.worldMills === 1) this.total.onemill++;
    if (this.world > 0 && !this.worldHand) this.total.nohand++;
    this.checkGoals();
    this.emit({ type: 'cleared', acorns: pay * this.fx.acorns });
    this.done = undefined;
  }

  // ---- the crew. Each woodcutter has one task at a time, with a start and an end time.
  staff() {
    while (this.crew.length < this.fx.crewSize) {
      const p = this.mills[0].p;
      // Hired hands set off one after another rather than as one clump.
      const wait = this.time + this.crew.length * 0.12;
      this.crew.push({ task: 'wait', from: p, to: p, t0: wait, t1: wait, tree: -1, load: 0 });
    }
  }
  nextFrom(mill, shared) {
    const { order } = mill;
    while (mill.next < order.length && this.hp[order[mill.next]] <= 0) mill.next++;
    for (let k = mill.next; k < order.length; k++) {
      const i = order[k];
      if (this.hp[i] > 0 && (shared || !this.claimed[i])) return i;
    }
    return -1;
  }
  pickTree(w) {
    let best = -1;
    for (const shared of [false, true]) {
      let least = Infinity;
      for (const m of this.mills) {
        const i = this.nextFrom(m, shared);
        if (i < 0) continue;
        const d = m.cost[i] + this.globe.distance(w.to, this.globe.trees[i]);
        if (d < least) [least, best] = [d, i];
      }
      if (best >= 0) break;
    }
    return best;
  }
  send(w, task, to, distance) {
    w.task = task;
    w.from = w.to;
    w.to = to;
    w.t0 = w.t1;
    w.t1 = w.t0 + Math.max(0.05, distance / this.fx.walk);
  }
  goTo(w, i) {
    w.tree = i;
    if (this.claimed[i] < 255) this.claimed[i]++;
    this.send(w, 'out', this.globe.trees[i], this.globe.walk(w.to, this.globe.trees[i]));
  }
  release(w) {
    if (w.tree >= 0 && this.claimed[w.tree]) this.claimed[w.tree]--;
    w.tree = -1;
  }
  goHome(w) {
    let mill = this.mills[0];
    let least = Infinity;
    for (const m of this.mills) {
      const d = this.globe.distance(m.p, w.to);
      if (d < least) [least, mill] = [d, m];
    }
    this.send(w, 'home', mill.p, this.globe.walk(w.to, mill.p));
  }
  // Called when a woodcutter's task ends. Decides the next one.
  act(w) {
    const { fx, globe } = this;
    if (w.task === 'home' && w.load) {
      this.earn(w.load * this.value);
      this.emit({ type: 'pay', p: w.to, coins: w.load * this.value });
      w.load = 0;
    }
    if (w.task === 'chop' && this.hp[w.tree] > 0) {
      const p = globe.trees[w.tree];
      const from = w.from === w.to ? globe.start : w.from;
      const damage = fx.damage * (w.swings || 1);
      const felled = this.hit(w.tree, damage, awayFrom(p, from), 'crew');
      if (felled) this.carry(w);
      let more = fx.sweep;
      for (const j of globe.near[w.tree]) {
        if (more <= 0) break;
        if (this.hp[j] <= 0) continue;
        more--;
        if (this.hit(j, damage, awayFrom(globe.trees[j], from), 'crew')) this.carry(w);
      }
    }
    if (w.tree >= 0 && this.hp[w.tree] > 0 && (w.task === 'out' || w.task === 'chop')) {
      w.task = 'chop';
      w.t0 = w.t1;
      // With nobody watching, a tough tree takes one long step instead of many short ones.
      const usual = fx.damage * (1 + fx.crit * (fx.critPower - 1));
      w.swings = this.quiet ? clamp(Math.ceil(this.hp[w.tree] / usual), 1, Math.ceil(6 / fx.swing)) : 1;
      w.t1 += (w.swings * fx.swing) / (this.frenzy > 0 ? 2 : 1);
      return;
    }
    const last = w.tree;
    this.release(w);
    if (w.load >= fx.load) return this.goHome(w);
    if (w.load && last >= 0) {
      const j = globe.near[last].find(j => this.hp[j] > 0 && !this.claimed[j]);
      return j === undefined ? this.goHome(w) : this.goTo(w, j);
    }
    const i = this.pickTree(w);
    if (i >= 0) return this.goTo(w, i);
    w.task = 'wait';
    w.from = w.to;
    w.t0 = w.t1;
    w.t1 += 1;
  }
  carry(w) {
    if (this.fx.flume && this.random() < this.fx.flume) this.earn(this.value);
    else w.load++;
  }

  step(dt) {
    this.time += dt;
    this.total.time += dt;
    this.seasonTime += dt;
    this.frenzy = Math.max(0, this.frenzy - dt);
    if (this.cleared) {
      this.earn(this.offcuts * dt);
      if (this.grove.camp && this.settings.camp) {
        this.restIn = (this.restIn ?? 3) - dt;
        if (this.restIn <= 0) {
          this.restIn = undefined;
          this.moveOn();
        }
      }
    } else {
      this.worldTime += dt;
      const { globe } = this;
      for (const w of this.crew) {
        while (w.t1 <= this.time && !this.cleared) this.act(w);
        if (this.globe !== globe) break;
      }
      this.growAmber(dt);
      this.lastIncome = this.income;
    }
    const k = 1 - Math.exp(-dt / 12);
    this.income += (this.earnedNow / dt - this.income) * k;
    this.earnedNow = 0;
    this.thinkIn = (this.thinkIn || 0) - dt;
    if (this.thinkIn <= 0) {
      this.thinkIn = 1;
      this.checkGoals();
      if (this.grove.foreman && this.settings.foreman) this.manage();
    }
  }
  // On a bare world the crew saws up what is left lying about.
  get offcuts() {
    return this.fx.crewSize ? OFFCUTS * Math.min(this.lastIncome || 0, 3 * this.fx.crewSize * this.value) : 0;
  }
  growAmber(dt) {
    if (this.quiet) return;
    if (this.amber && (this.amber.left -= dt) <= 0) this.amber = null;
    if (this.amber || (this.amberIn -= dt) > 0) return;
    this.amberIn = AMBER.every + this.random() * AMBER.spread;
    for (let k = 0; k < 80; k++) {
      const i = Math.floor(this.random() * this.globe.count);
      if (this.hp[i] <= 0 || (this.view && dot(this.view, this.globe.trees[i]) < 0.4)) continue;
      this.amber = { i, left: AMBER.life };
      this.emit({ type: 'amberUp', i });
      return;
    }
  }
  // The foreman buys whatever costs least, and sets sawmills down.
  manage() {
    if (this.kitsLeft > 0 && !this.cleared) {
      const p = this.bestSpot();
      if (p) this.place(p);
    }
    for (let k = 0; k < 40; k++) {
      let key = null;
      let least = this.coins;
      for (const g in GOODS) {
        if (this.goods[g] >= GOODS[g].max) continue;
        const cost = this.price(g);
        if (cost <= least) [key, least] = [g, cost];
      }
      if (!key) return;
      this.buy(key);
    }
  }
  checkGoals() {
    for (const goal of GOALS) {
      if (this.goals.includes(goal.id) || goal.of(this) < goal.at) continue;
      this.goals.push(goal.id);
      this.refresh();
      this.emit({ type: 'goal', goal });
    }
  }

  // ---- saving
  save() {
    const cut = [];
    for (let i = 0; i < this.globe.count; i += 6) {
      let bits = 0;
      for (let b = 0; b < 6; b++) if (this.hp[i + b] <= 0) bits |= 1 << b;
      cut.push(String.fromCharCode(48 + bits));
    }
    return {
      game: 'clearfell',
      version: SAVE_VERSION,
      coins: this.coins,
      acorns: this.acorns,
      seasons: this.seasons,
      best: this.best,
      seed: this.seed,
      world: this.world,
      pending: this.pending,
      charge: this.charge,
      seasonTime: this.seasonTime,
      worldTime: this.worldTime,
      worldHand: this.worldHand,
      worldMills: this.worldMills,
      income: this.income,
      lastIncome: this.lastIncome || 0,
      goods: { ...this.goods },
      grove: { ...this.grove },
      total: { ...this.total },
      settings: { ...this.settings },
      goals: [...this.goals],
      mills: this.mills.map(m => m.p.map(c => Math.round(c * 1e5) / 1e5)),
      cut: cut.join(''),
    };
  }
  // Every value is checked, since a save can come from a text box.
  load(s) {
    if (!s || s.game !== 'clearfell' || !(s.version <= SAVE_VERSION)) throw new Error('Not a Clearfell save');
    const num = (v, max = 1e300) => (Number.isFinite(v) ? clamp(v, 0, max) : 0);
    const int = (v, max) => Math.floor(num(v, max));
    this.acorns = int(s.acorns);
    this.seasons = int(s.seasons, 1e6);
    this.best = int(s.best, 400);
    this.seed = int(s.seed, 2 ** 32);
    for (const k in GROVE) this.grove[k] = int(s.grove?.[k], GROVE[k].max);
    for (const k in GOODS) this.goods[k] = int(s.goods?.[k], GOODS[k].max);
    for (const k in this.total) this.total[k] = num(s.total?.[k]);
    for (const k in this.settings) this.settings[k] = s.settings?.[k] !== false;
    this.goals = GOALS.map(g => g.id).filter(id => Array.isArray(s.goals) && s.goals.includes(id));
    this.pending = num(s.pending);
    this.charge = num(s.charge, 1e6);
    this.coins = num(s.coins);
    this.refresh();
    const text = typeof s.cut === 'string' ? s.cut : '';
    const cut = { get: i => (text.charCodeAt(Math.floor(i / 6)) - 48) & (1 << (i % 6)) };
    const flags = [];
    for (let i = 0; i < text.length * 6; i++) flags.push(cut.get(i) ? 1 : 0);
    this.enter(int(s.world, 400), flags);
    const mills = Array.isArray(s.mills) ? s.mills : [];
    const spots = mills.filter(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && Math.hypot(...p) > 0.5);
    if (spots.length) {
      this.mills = [];
      for (const p of spots.slice(0, this.fx.kits)) this.addMill(unit(p));
      this.crew = [];
      this.staff();
    }
    this.seasonTime = num(s.seasonTime);
    this.worldTime = num(s.worldTime);
    this.worldHand = num(s.worldHand);
    this.worldMills = Math.max(1, int(s.worldMills, 99));
    this.income = num(s.income);
    this.lastIncome = num(s.lastIncome);
    this.events.length = 0;
  }
  // Seconds of work to credit for time spent away. A clock that went backwards counts as no time.
  awayWork(seconds) {
    if (!(seconds > 0)) return 0;
    // The first few minutes count in full, so looking at another tab costs nothing.
    const full = Math.min(seconds, AWAY_FREE);
    return full + (Math.min(seconds, this.fx.awayHours * 3600) - full) * this.fx.awayShare;
  }
}
