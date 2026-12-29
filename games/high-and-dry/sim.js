// Rules, balance and saves. No drawing or browser features. `Sim` is the game.
// Gold and lift are worked out from scratch in rates(). A level is one plot of the city out of the water.

const SAVE_VERSION = 1;
const RINGS = [5, 7, 8, 9, 10, 9]; // plots in each terrace, from the top
const LAST = RINGS.reduce((a, b) => a + b, 0);
const DIVE_FROM = 20; // the end of the third terrace
const SIZE = [1, 1.7, 2.9, 4.9, 8.3, 14]; // how much a plot counts, by terrace

const LIKE = 0.5; // for each neighbour it likes
const GRAND = 2;
const MILE = 20; // every so many levels double a kind

const KINDS = {
  home: { name: 'Homes', one: 'homes', cost: 10, grow: 1.15, from: 0, likes: ['garden', 'market'], text: 'People, who earn gold' },
  market: { name: 'Markets', one: 'a market', cost: 25, grow: 1.17, from: 0, likes: ['home', 'harbour'], text: 'More gold from everybody' },
  belfry: { name: 'Belfries', one: 'a belfry', cost: 20, grow: 1.16, from: 0, likes: ['garden', 'observatory'], text: 'Their bells lift the city' },
  garden: { name: 'Gardens', one: 'a garden', cost: 80, grow: 1.19, from: 0, likes: ['home', 'library'], text: 'More gold and more lift' },
  harbour: { name: 'Harbours', one: 'a harbour', cost: 300, grow: 1.18, from: 5, likes: ['market', 'belfry'], text: 'Stronger heaves by hand' },
  library: { name: 'Libraries', one: 'a library', cost: 2500, grow: 1.19, from: 12, likes: ['observatory', 'home'], text: 'Everything costs less' },
  observatory: { name: 'Observatories', one: 'an observatory', cost: 20000, grow: 1.17, from: 20, likes: ['belfry', 'library'], text: 'Much more lift from the bells' },
};
const KIND_IDS = Object.keys(KINDS);

const WONDERS = {
  colossus: { name: 'The Colossus', text: 'Heaves are three times as strong.' },
  dome: { name: 'The Golden Dome', text: 'Gold ×2.2.' },
  organ: { name: 'The Water Organ', text: 'Lift ×2.2.' },
  tree: { name: 'The First Tree', text: 'Gardens count four times.' },
  wheel: { name: 'The Great Wheel', text: 'Every level pays three minutes of gold.' },
  beacon: { name: 'The Beacon', text: 'The swell never falls below 6.' },
  spire: { name: 'The Glass Spire', text: 'Quarters gain twice as much from neighbours they like.' },
  orrery: { name: 'The Orrery', text: 'Gold and lift ×1.13 for each kind of quarter in the city.' },
  gate: { name: 'The Moon Gate', text: 'Mantas come twice as often and bring twice as much.' },
};

const GIFTS = {
  breath: { name: 'Deep Breath', text: 'Lift ×1.6 each', cost: 2, grow: 1.55, most: 20 },
  coins: { name: 'Old Coins', text: 'Gold ×1.8 each', cost: 2, grow: 1.55, most: 20 },
  stones: { name: 'Deep Foundations', text: 'Every kind starts 8 levels higher', cost: 3, grow: 2.2, most: 6 },
  lungs: { name: 'Steady Lungs', text: 'The gold mark is wider', cost: 3, grow: 3, most: 3 },
  chart: { name: 'The Old Map', text: 'A fourth quarter to choose from', cost: 6, grow: 1, most: 1 },
  masons: { name: 'Master Masons', text: 'Grand quarters turn up more often', cost: 5, grow: 2.5, most: 4 },
  council: { name: 'City Council', text: 'Chooses for you if you wait 20 seconds', cost: 6, grow: 1, most: 1 },
  watch: { name: 'Night Watch', text: 'Time away counts in full, for 16 hours', cost: 8, grow: 1, most: 1 },
  friend: { name: 'Friend of Mantas', text: 'Mantas bring half as much again', cost: 5, grow: 2.2, most: 4 },
  relic: { name: 'Standing Wonder', text: 'Choose a wonder as you surface', cost: 20, grow: 6, most: 2 },
};

// Each dive comes up somewhere else. `open` is the number of dives needed.
const SEAS = {
  dawn: { name: 'The Dawn Sea', text: 'Calm water and a long morning.', open: 0 },
  lagoon: { name: 'The Glass Lagoon', text: 'Heaves are twice as strong. Gold and lift by themselves −25%.', open: 1, hand: 2, gold: 0.75, lift: 0.75 },
  amber: { name: 'The Amber Sea', text: 'Gold ×3, but lift −35%.', open: 1, gold: 3, lift: 0.65 },
  ice: { name: 'The White North', text: 'Mantas come three times as often. Gold −30%.', open: 2, manta: 3, gold: 0.7 },
  rose: { name: 'The Coral Sea', text: 'Neighbours count double. Gold and lift −25%.', open: 3, like: 2, gold: 0.75, lift: 0.75 },
  night: { name: 'The Lantern Sea', text: 'Grand quarters are common, but everything costs half as much again.', open: 4, grand: 0.25, cost: 1.5 },
};
const STAR = 1.35; // gold and lift, for each sea dived from
const AGAIN = 1.12; // and for each other dive

const BREATH = 1.5; // seconds to fill
const GASP = 1.12; // where it is let go of by itself
const REST = 0.3;
const GRADES = { perfect: 1, good: 0.5, weak: 0.2 };
const HEAVE = 3; // seconds of gold and lift in a perfect heave
const SWELL = 10; // the great wave
const SWELL_PAY = 0.05;
const SWELL_FADE = 9; // seconds for each step
const WAVE = 20;
const WAVE_PAY = 2;
const MANTA_EVERY = 110;
const MANTA_STAYS = 15;

const PEARLS = 6;
const PEARLS_GROW = 1.15;
const FURTHER = 4; // levels that each city must come up beyond the best before it, to be paid in full
const STALE = 0.4;
const AWAY = 0.5;
const AWAY_TIME = 8 * 3600;

const limit = (v, low, high) => Math.min(high, Math.max(low, v));

// Where a plot is, counted in turns round the city from the top. Drawing uses this too.
const turnOf = i => {
  let ring = 0;
  while (ring < RINGS.length && i >= RINGS[ring]) i -= RINGS[ring++];
  return ring + (ring < RINGS.length ? i / RINGS[ring] : 0);
};
const ringOf = i => Math.min(RINGS.length - 1, Math.floor(turnOf(i) + 1e-9));
// Neighbours: the ones on either side, and the ones up and down the hill.
const NEAR = Array.from({ length: LAST }, () => new Set());
for (let i = 0; i < LAST; i++) {
  if (i) NEAR[i].add(i - 1);
  if (i < LAST - 1) NEAR[i].add(i + 1);
  const above = (turnOf(i) + turnOf(i + 1)) / 2 - 1;
  for (let j = 0; j < i; j++) {
    if (above >= turnOf(j) && above < turnOf(j + 1)) {
      NEAR[i].add(j);
      NEAR[j].add(i);
    }
  }
}
const needOf = level => 8 * 2.4 ** Math.min(level, 10) * 2.05 ** limit(level - 10, 0, 10) * 3.76 ** Math.max(0, level - 20);
const doubled = n => Math.floor(n / MILE);

class Sim {
  constructor(saved) {
    this.events = [];
    this.chance = Math.random;
    this.dives = 0;
    this.pearls = 0;
    this.sold = 0;
    this.top = 0;
    this.ended = false;
    this.stars = [];
    this.gifts = Object.fromEntries(Object.keys(GIFTS).map(k => [k, 0]));
    this.stats = { time: 0, heaves: 0, perfect: 0, waves: 0, mantas: 0, earned: 0 };
    this.settings = { sound: true, council: true };
    this.surface('dawn');
    if (saved) this.load(saved);
  }
  // Starts a city, all under water but for its tip.
  surface(sea) {
    this.sea = sea;
    this.seed = Math.floor(this.chance() * 2 ** 32);
    this.gold = 0;
    this.lift = 0;
    this.level = 0;
    this.age = 0;
    this.plots = [];
    this.wonders = [];
    this.levels = Object.fromEntries(KIND_IDS.map(k => [k, 1 + 8 * this.gifts.stones]));
    this.breath = null;
    this.rest = 0;
    this.swell = 0;
    this.fade = SWELL_FADE;
    this.wave = 0;
    this.manta = MANTA_EVERY * 0.6;
    this.mantaHere = 0;
    this.waited = 0;
    this.newMark();
    this.refresh();
  }

  // ---------------------------------------------------------------- what the city makes

  // How much plot `i` counts among `plots`.
  strength(plots, i, like) {
    const { kind, grand } = plots[i];
    let liked = 0;
    for (const j of NEAR[i]) if (plots[j] && KINDS[kind].likes.includes(plots[j].kind)) liked++;
    return SIZE[ringOf(i)] * (grand ? GRAND : 1) * (1 + like * liked);
  }
  // What all the dives so far add.
  get past() {
    return STAR ** this.stars.length * AGAIN ** Math.max(0, this.dives - this.stars.length);
  }
  // Everything the city makes, or would make with other plots, levels or wonders.
  rates({ plots = this.plots, levels = this.levels, wonders = this.wonders } = {}) {
    const sea = SEAS[this.sea];
    const has = k => wonders.includes(k);
    const like = LIKE * (sea.like ?? 1) * (has('spire') ? 2 : 1);
    const p = Object.fromEntries(KIND_IDS.map(k => [k, 0]));
    plots.forEach(({ kind }, i) => (p[kind] += this.strength(plots, i, like)));
    const kinds = KIND_IDS.filter(k => p[k]).length;
    for (const k of KIND_IDS) p[k] *= ((levels[k] + 9) / 10) * 2 ** doubled(levels[k]);
    if (has('tree')) p.garden *= 4;
    const both = (1 + 0.3 * p.garden) ** 0.25 * this.past * (has('orrery') ? 1.13 ** kinds : 1);
    const people = p.home;
    return {
      people,
      gold: people * (1 + 0.3 * p.market) ** 0.5 * both * (sea.gold ?? 1) * (has('dome') ? 2.2 : 1) * 1.8 ** this.gifts.coins,
      lift: (0.1 + p.belfry * 0.3) * (1 + 0.3 * p.observatory) ** 0.35 * both * (sea.lift ?? 1) * (has('organ') ? 2.2 : 1) * 1.6 ** this.gifts.breath,
      hand: (1 + 0.3 * p.harbour) ** 0.22 * (sea.hand ?? 1) * (has('colossus') ? 3 : 1),
      cheap: (1 + 0.3 * p.library) ** -0.28 * (sea.cost ?? 1),
    };
  }
  refresh() {
    this.now = this.rates();
  }
  // What the swell and the great wave add.
  get rush() {
    return (1 + SWELL_PAY * this.swell) * (this.wave > 0 ? WAVE_PAY : 1);
  }
  get people() {
    return Math.round(this.now.people * 7);
  }

  // ---------------------------------------------------------------- heaving

  get band() {
    return 0.075 + 0.02 * this.gifts.lungs;
  }
  newMark() {
    this.mark = 0.6 + 0.3 * this.chance();
  }
  press() {
    if (this.breath !== null || this.rest > 0) return false;
    this.breath = 0;
    return true;
  }
  cancel() {
    this.breath = null;
  }
  release() {
    if (this.breath === null) return null;
    const off = Math.abs(this.breath - this.mark);
    return this.heave(off <= this.band ? 'perfect' : off <= this.band + 0.13 ? 'good' : 'weak');
  }
  heave(grade) {
    this.breath = null;
    this.rest = REST;
    this.stats.heaves++;
    let wave = false;
    if (grade === 'perfect') {
      this.stats.perfect++;
      this.fade = SWELL_FADE;
      if (this.wave <= 0 && ++this.swell >= SWELL) {
        wave = true;
        this.swell = this.floor;
        this.wave = WAVE;
        this.stats.waves++;
      }
    } else if (grade === 'weak') this.swell = Math.max(this.floor, this.swell - 2);
    const { gold, lift } = this.worthOf(grade);
    this.events.push({ type: 'heave', grade, gold, lift, wave });
    this.newMark();
    this.earn(gold);
    this.raise(lift);
    return grade;
  }
  // The flat part gets the first few levels going, when nothing works by itself.
  worthOf(grade) {
    const n = GRADES[grade] * this.now.hand * this.rush;
    return { gold: n * (1 + HEAVE * this.now.gold), lift: n * (1 + HEAVE * this.now.lift) };
  }
  get floor() {
    return this.wonders.includes('beacon') ? 6 : 0;
  }

  // ---------------------------------------------------------------- mantas

  get mantaPay() {
    return (1 + 0.5 * this.gifts.friend) * (this.wonders.includes('gate') ? 2 : 1);
  }
  // Calls the manta that is here.
  call() {
    if (this.mantaHere <= 0) return false;
    this.mantaHere = 0;
    this.stats.mantas++;
    const gift = ['gold', 'lift', 'wave'][Math.floor(this.chance() * 3)];
    const e = { type: 'manta', gift, amount: 0 };
    if (gift === 'gold') this.earn((e.amount = (5 + 70 * this.now.gold) * this.mantaPay));
    else if (gift === 'wave') this.wave += e.amount = Math.round(WAVE * this.mantaPay);
    else e.amount = (3 + 45 * this.now.lift) * this.mantaPay;
    this.events.push(e);
    if (gift === 'lift') this.raise(e.amount);
    return true;
  }

  // ---------------------------------------------------------------- choosing

  // Wonders are chosen before quarters: one for each finished terrace but the last.
  get wondersDue() {
    let done = 0;
    for (let n = this.level, r = 0; r < RINGS.length - 1 && n >= RINGS[r]; n -= RINGS[r++]) done++;
    return Math.min(Object.keys(WONDERS).length, done + this.gifts.relic) - this.wonders.length;
  }
  get plotsDue() {
    return this.level - this.plots.length;
  }
  // What there is to choose from now. It follows from the seed, so a reload brings nothing better.
  get offer() {
    if (this.wondersDue > 0) {
      const chance = dice(hash(`${this.seed} wonder ${this.wonders.length}`));
      return { type: 'wonder', cards: chance.shuffle(Object.keys(WONDERS).filter(k => !this.wonders.includes(k))).slice(0, 3).map(id => ({ id })) };
    }
    if (this.plotsDue <= 0) return null;
    const at = this.plots.length;
    const known = KIND_IDS.filter(k => KINDS[k].from <= at);
    const chance = dice(hash(`${this.seed} plot ${at}`));
    const grand = () => chance.fraction() < 0.08 + 0.06 * this.gifts.masons + (SEAS[this.sea].grand ?? 0);
    // The first two are always the same, or a city could start with nobody in it.
    const forced = this.plots.some(p => p.kind === 'home') ? (this.plots.some(p => p.kind === 'belfry') ? null : 'belfry') : 'home';
    let ids = chance.shuffle([...known]);
    // A kind that is new here is always on offer.
    const fresh = known.find(k => KINDS[k].from && !this.plots.some(p => p.kind === k));
    for (const k of [fresh, forced]) if (k) ids = [k, ...ids.filter(x => x !== k)];
    ids = ids.slice(0, at < 1 ? 1 : at < 2 ? 2 : 3 + this.gifts.chart);
    return { type: 'plot', at, cards: ids.map(id => ({ id, grand: grand() })) };
  }
  // The city as it would be with that card.
  with(card, type) {
    if (type === 'wonder') return this.rates({ wonders: [...this.wonders, card.id] });
    return this.rates({ plots: [...this.plots, { kind: card.id, grand: card.grand }] });
  }
  choose(n) {
    const { offer } = this;
    const card = offer?.cards[n];
    if (!card) return false;
    this.waited = 0;
    if (offer.type === 'wonder') {
      this.wonders.push(card.id);
      this.swell = Math.max(this.swell, this.floor);
    } else this.plots.push({ kind: card.id, grand: card.grand });
    this.refresh();
    this.events.push({ type: 'chosen', what: offer.type, card, at: offer.at });
    return true;
  }
  // How good a card is, for the council and for simulated players.
  value(card, type) {
    if (type === 'wonder') {
      const flat = { colossus: 0.5, wheel: 0.5, beacon: 0.45, gate: 0.4 }[card.id];
      if (flat) return flat;
    }
    const a = this.now;
    const b = this.with(card, type);
    const more = k => Math.log((b[k] + 0.01) / (a[k] + 0.01));
    return more('gold') + 1.2 * more('lift') + 0.4 * more('hand') - 0.8 * more('cheap');
  }
  best() {
    const { offer } = this;
    if (!offer) return -1;
    const values = offer.cards.map(c => this.value(c, offer.type));
    return values.indexOf(Math.max(...values));
  }

  // ---------------------------------------------------------------- buying

  // How many of `most` levels of a kind, or of a gift, can be had, and at what cost. With too little it is the price of one.
  quote(kind, id, most = 1) {
    const gift = kind === 'gifts';
    const what = gift ? GIFTS[id] : KINDS[id];
    if (!gift && !this.plots.some(p => p.kind === id)) return { n: 0, cost: 0 };
    const has = this[kind][id];
    const bought = gift ? has : has - 1 - 8 * this.gifts.stones;
    const room = (gift ? what.most : 1000) - has;
    const purse = gift ? this.pearls : this.gold;
    let price = what.cost * what.grow ** Math.max(0, bought) * (gift ? 1 : this.now.cheap);
    let n = 0;
    let cost = 0;
    while (n < Math.min(most, room)) {
      const next = gift ? Math.round(price) : price;
      if (most === Infinity && n && cost + next > purse) break;
      cost += next;
      price *= what.grow;
      n++;
    }
    return { n, cost };
  }
  buy(kind, id, most = 1) {
    const { n, cost } = this.quote(kind, id, most);
    const purse = kind === 'gifts' ? 'pearls' : 'gold';
    if (!n || cost > this[purse]) return false;
    this[purse] -= cost;
    const was = this[kind][id];
    this[kind][id] += n;
    if (id === 'stones') for (const k of KIND_IDS) this.levels[k] += 8 * n;
    this.refresh();
    if (kind === 'levels' && doubled(this.levels[id]) > doubled(was)) this.events.push({ type: 'mile', id, level: this.levels[id] });
    return true;
  }

  // ---------------------------------------------------------------- time

  earn(n) {
    this.gold += n;
    this.stats.earned += n;
  }
  get need() {
    return this.level < LAST ? needOf(this.level) : Infinity;
  }
  raise(n) {
    if (this.level === LAST) return;
    this.lift += n;
    while (this.lift >= this.need) {
      this.lift -= this.need;
      this.level++;
      this.top = Math.max(this.top, this.level);
      if (this.wonders.includes('wheel')) this.earn(180 * this.now.gold);
      let n = this.level;
      let ring = 0;
      while (ring < RINGS.length && n >= RINGS[ring]) n -= RINGS[ring++];
      const end = this.level === LAST && !this.ended;
      if (this.level === LAST) {
        this.ended = true;
        this.lift = 0;
      }
      this.events.push({ type: 'level', level: this.level, terrace: n ? 0 : ring, end });
    }
  }
  step(dt) {
    this.stats.time += dt;
    this.age += dt;
    const { rush } = this;
    this.earn(this.now.gold * rush * dt);
    this.raise(this.now.lift * rush * dt);
    this.rest = Math.max(0, this.rest - dt);
    if (this.breath !== null && (this.breath += dt / BREATH) >= GASP) this.heave('weak');
    if (this.wave > 0) this.wave = Math.max(0, this.wave - dt);
    else if ((this.fade -= dt) <= 0) {
      this.fade = SWELL_FADE;
      this.swell = Math.max(Math.min(this.swell, this.floor), this.swell - 1);
    }
    if (this.mantaHere > 0) {
      if ((this.mantaHere -= dt) <= 0) this.events.push({ type: 'gone' });
    } else if (this.level >= 3 && (this.manta -= dt * (SEAS[this.sea].manta ?? 1) * (this.wonders.includes('gate') ? 2 : 1)) <= 0) {
      this.manta = MANTA_EVERY * (0.75 + 0.5 * this.chance());
      this.mantaHere = MANTA_STAYS;
      this.events.push({ type: 'visit' });
    }
    this.waited += dt;
    if (this.gifts.council && this.settings.council && this.waited > 20 && this.offer) {
      this.choose(this.best());
      this.waited = 18; // the next one follows soon
    }
  }
  // The city goes on while nobody is looking, only slower. Nothing is chosen, unless there is a council.
  catchUp(seconds) {
    const time = limit(seconds, 0, this.gifts.watch ? AWAY_TIME * 2 : AWAY_TIME);
    const { earned } = this.stats;
    const { level } = this;
    const steps = Math.ceil(limit(time / 10, 1, 500));
    const dt = (time / steps) * (time < 60 || this.gifts.watch ? 1 : AWAY);
    this.breath = null;
    for (let i = 0; i < steps; i++) {
      this.earn(this.now.gold * dt);
      this.raise(this.now.lift * dt);
      while (this.gifts.council && this.settings.council && this.offer) this.choose(this.best());
    }
    return { time, gold: this.stats.earned - earned, levels: this.level - level };
  }

  // ---------------------------------------------------------------- diving

  // The level worth diving at. Each city has to come up further than the ones before.
  get goal() {
    return limit(this.sold + FURTHER, DIVE_FROM, LAST);
  }
  get gain() {
    return this.level < DIVE_FROM ? 0 : Math.ceil((this.level < this.goal ? STALE : 1) * PEARLS * PEARLS_GROW ** (this.level - DIVE_FROM));
  }
  seaOpen(id) {
    return this.dives + 1 >= SEAS[id].open;
  }
  dive(sea) {
    const { gain } = this;
    if (!gain || !Object.hasOwn(SEAS, sea) || !this.seaOpen(sea)) return false;
    this.pearls += gain;
    this.dives++;
    this.sold = Math.max(this.sold, this.level);
    if (!this.stars.includes(this.sea)) this.stars.push(this.sea);
    this.surface(sea);
    return true;
  }

  // ---------------------------------------------------------------- saving

  save() {
    const { sea, seed, gold, lift, level, age, swell, dives, pearls, sold, top, ended } = this;
    return {
      version: SAVE_VERSION, sea, seed, gold, lift, level, age, swell, dives, pearls, sold, top, ended,
      plots: this.plots.map(p => ({ ...p })), wonders: [...this.wonders], levels: { ...this.levels }, gifts: { ...this.gifts },
      stars: [...this.stars], stats: { ...this.stats }, settings: { ...this.settings },
    };
  }
  // Every value is checked, because saves can be damaged or pasted in. Throws if it is not a save at all.
  load(d) {
    if (!d || typeof d !== 'object' || d.version !== SAVE_VERSION) throw new Error('Not a save');
    const amount = (v, most = 1e100) => (Number.isFinite(v) && v > 0 ? Math.min(v, most) : 0);
    const whole = (v, most) => Math.floor(amount(v, most));
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    const list = v => (Array.isArray(v) ? v : []);
    const known = (table, k) => typeof k === 'string' && Object.hasOwn(table, k);
    for (const k in GIFTS) this.gifts[k] = whole(own(d.gifts, k), GIFTS[k].most);
    this.dives = whole(d.dives, 1000);
    this.pearls = whole(d.pearls, 1e12);
    this.stars = Object.keys(SEAS).filter(k => list(d.stars).includes(k));
    this.surface(known(SEAS, d.sea) ? d.sea : 'dawn');
    this.seed = whole(d.seed, 2 ** 32 - 1);
    this.level = whole(d.level, LAST);
    this.sold = whole(d.sold, LAST);
    this.top = Math.max(this.level, this.sold, whole(d.top, LAST));
    this.ended = d.ended === true;
    this.gold = amount(d.gold);
    this.lift = Math.min(amount(d.lift), this.level < LAST ? this.need : 0);
    this.age = amount(d.age);
    // Nothing after a plot that makes no sense, or the ones behind it would move.
    for (const p of list(d.plots).slice(0, this.level)) {
      if (!known(KINDS, own(p, 'kind'))) break;
      this.plots.push({ kind: p.kind, grand: p.grand === true });
    }
    const due = this.wondersDue;
    this.wonders = [...new Set(list(d.wonders).filter(k => known(WONDERS, k)))].slice(0, due);
    for (const k of KIND_IDS) this.levels[k] = limit(whole(own(d.levels, k), 1000), 1 + 8 * this.gifts.stones, 1000);
    this.swell = limit(whole(d.swell, SWELL - 1), this.floor, SWELL - 1);
    for (const k in this.stats) this.stats[k] = amount(own(d.stats, k));
    for (const k in this.settings) this.settings[k] = own(d.settings, k) !== false;
    this.refresh();
  }
}
