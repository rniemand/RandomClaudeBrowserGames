// Rules and balance. No drawing or browser features. Needs shared/random.js and text.js.
//
// A run is fixed by its `setup` (seed, ship, level, chapters) and the list of moves made in it. So a save is just
// those two, and loading plays the moves again: a move that is not allowed means that the save is not valid.
// Only + - * / and sqrt are used, because every browser must replay a run to the same result.

const RULES = 1; // raise it after any change that alters a run, or a stored run plays out differently
const DAYS = 90; // winter comes at the end of the last one
const WIDE = 100;
const HIGH = 62;
const TOWNS = 8;
const PURSE = 150;
const UPKEEP = 4; // crowns a day
const PATCH = 25; // to mend one point of the hull
const SLIDE = 0.03; // how far one crate moves a price
const CALM = 0.965; // how much of that is left a day later
const CUT = 0.95; // what a town pays, as a share of its price
const WIND = 3.6; // how far a wind of force 1 carries a ship in a day
const NOTICE = 10; // days before it happens that a rumour starts
const LEVEL = 0.15; // how much dearer a ship gets each time it is paid off

const GOODS = {
  water: { name: 'Rainwater', price: 8 },
  flour: { name: 'Flour', price: 14 },
  wool: { name: 'Wool', price: 22 },
  oil: { name: 'Lamp oil', price: 34 },
  tea: { name: 'Tea', price: 50 },
  glass: { name: 'Glass', price: 72 },
  clocks: { name: 'Clocks', price: 100 },
  spark: { name: 'Bottled lightning', price: 140 },
};
const GOOD_IDS = Object.keys(GOODS);

const SHIPS = {
  margaret: { name: 'Patient Margaret', text: 'Does everything well enough', hold: 24, speed: 14, berths: 2, hull: 4, fare: 1, debt: 4000 },
  thoughts: { name: 'Second Thoughts', text: 'Fast and flimsy, with a small hold', hold: 17, speed: 19, berths: 2, hull: 3, fare: 1, debt: 5600 },
  talk: { name: 'Small Talk', text: 'Five berths, and passengers pay half as much again', hold: 12, speed: 14, berths: 5, hull: 4, fare: 1.5, debt: 5800 },
  piano: { name: 'Grand Piano', text: 'An enormous hold, and in no hurry at all', hold: 44, speed: 12, berths: 1, hull: 5, fare: 1, debt: 4700 },
};
const SHIP_IDS = Object.keys(SHIPS);
const priceOf = (ship, level) => Math.round((SHIPS[ship].debt * (1 + LEVEL * level)) / 50) * 50;

// What makes some passengers odd. `fare` multiplies what they pay.
const ODD = {
  plain: { fare: 1, text: '' },
  hurry: { fare: 1.6, text: 'In a great hurry' },
  nervous: { fare: 1.3, text: 'Pays half if you fly through a storm' },
  stormy: { fare: 0.9, text: 'Pays three times as much if you fly through a storm' },
  luggage: { fare: 1.7, text: 'Has luggage: five crates of it', crates: 5 },
  gossip: { fare: 0.8, text: 'Knows something, and will tell you on the way' },
};

const R2 = Math.sqrt(0.5);
const COMPASS = [[0, -1, 'north'], [R2, -R2, 'north-east'], [1, 0, 'east'], [R2, R2, 'south-east'], [0, 1, 'south'], [-R2, R2, 'south-west'], [-1, 0, 'west'], [-R2, -R2, 'north-west']];
const apart = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

// Everything about a run that does not depend on the player.
function makeWorld({ seed, ship, chapters }) {
  const chance = dice(seed);
  const some = (low, high) => low + chance.fraction() * (high - low);

  const towns = [];
  const names = chance.shuffle([...TOWN_NAMES]);
  for (let tries = 0; towns.length < TOWNS; tries++) {
    const at = { x: some(9, WIDE - 9), y: some(11, HIGH - 10) };
    const gap = 24 - tries * 0.02;
    if (towns.every(t => apart(t, at) > gap && Math.abs(t.y - at.y) + Math.abs(t.x - at.x) / 3 > 8)) towns.push({ name: names[towns.length], ...at });
  }
  // Every good is made in two towns and wanted in two others.
  let deal;
  do deal = [0, 1, 2, 3].map(() => chance.shuffle([...GOOD_IDS]));
  while (towns.some((_, i) => new Set(deal.map(d => d[i])).size < 4));
  towns.forEach((t, i) => {
    t.makes = [deal[0][i], deal[1][i]];
    t.wants = [deal[2][i], deal[3][i]];
    t.level = {};
    t.sway = {};
    for (const g of GOOD_IDS) {
      t.level[g] = t.makes.includes(g) ? some(0.62, 0.74) : t.wants.includes(g) ? some(1.28, 1.5) : some(0.88, 1.14);
      t.sway[g] = Array.from({ length: DAYS / 10 + 2 }, () => some(0.88, 1.12));
    }
  });

  const winds = [];
  for (let day = 0; day <= DAYS; day += chance.between(4, 9)) winds.push({ day, dir: chance.upTo(8), force: chance.pick([0, 1, 1, 2]) });

  // Storms come more often towards winter.
  const storms = [];
  for (let day = 5; day < DAYS; day += chance.between(4, 9) - (day > 45 ? 2 : 0))
    storms.push({ from: day, to: day + chance.between(7, 13), x: some(15, WIDE - 15), y: some(12, HIGH - 12), dx: some(-2, 2), dy: some(-1, 1), r: some(9, 14) });

  // Shortages and gluts. Some of what is said in bars never happens.
  const events = [];
  for (let day = 4; day < DAYS - 6; day += chance.between(2, 5)) {
    const town = chance.upTo(TOWNS);
    const kind = chance.upTo(3) ? 'short' : 'glut';
    const sure = chance.upTo(5) < 3;
    events.push({
      id: events.length, town, kind, sure, good: chance.pick(GOOD_IDS), from: day, to: day + chance.between(10, 16),
      real: sure || chance.upTo(2) === 0, reason: chance.pick(REASONS[kind]),
      heard: chance.shuffle(towns.map((_, i) => i).filter(i => i !== town)).slice(0, 3),
    });
  }

  const offers = [];
  const offer = (town, day, wait, more) => {
    const to = (town + chance.between(1, TOWNS - 1)) % TOWNS;
    const odd = more.who ? 'plain' : chance.pick(['plain', 'plain', ...Object.keys(ODD)]);
    const far = apart(towns[town], towns[to]);
    const gifts = giftsOf(chapters);
    const fare = Math.round((35 + far * 1.6) * ODD[odd].fare * SHIPS[ship].fare * (gifts.crake ? 1.25 : 1) * (more.who ? 1.5 : 1));
    offers.push({ id: offers.length, town, to, from: day, until: day + wait, odd, fare, within: Math.ceil(far / SHIPS[ship].speed) + (odd === 'hurry' ? 1 : 6), ...more });
  };
  towns.forEach((_, i) => {
    for (let day = chance.between(-5, 5); day < DAYS - 5; day += chance.between(5, 10)) offer(i, day, 9, { name: chance.pick(TRAVELLERS) });
  });
  const cast = chance.shuffle(Object.keys(CAST).filter(k => chapters[k] < 4)).slice(0, 3);
  cast.forEach((who, i) => offer(chance.upTo(TOWNS), 3 + i * 17 + chance.between(0, 9), 30, { who, chapter: chapters[who], name: CAST[who].name }));

  return { towns, winds, storms, events, offers };
}
const giftsOf = chapters => Object.fromEntries(Object.keys(CAST).map(k => [k, chapters[k] >= 4]));

class Run {
  constructor(setup) {
    const { seed, ship, level, chapters } = setup;
    if (!Number.isInteger(seed) || seed < 0 || !Object.hasOwn(SHIPS, ship) || !Number.isInteger(level) || level < 0 || level > 99) throw new Error('Not a run');
    for (const k in CAST) if (!Number.isInteger(chapters?.[k]) || chapters[k] < 0 || chapters[k] > 4) throw new Error('Not a run');
    this.setup = setup;
    this.moves = [];
    Object.assign(this, makeWorld(setup));
    this.gifts = giftsOf(chapters);
    this.ship = SHIPS[ship];
    this.maxHull = this.ship.hull + (this.gifts.pell ? 1 : 0);
    this.hull = this.maxHull;
    this.debt = priceOf(ship, level);
    this.money = PURSE + (this.gifts.colonel ? 80 : 0);
    this.day = 1;
    this.at = 0;
    this.over = null; // 'won' or 'lost'
    this.cargo = Object.fromEntries(GOOD_IDS.map(g => [g, 0]));
    this.paid = { ...this.cargo }; // what the crates in the hold cost in all, by good
    this.aboard = []; // offers taken: { ...offer, by, storm }
    this.taken = new Set();
    this.pushed = this.towns.map(() => ({})); // [town][good]: how many crates a price has been moved by, and when
    this.seen = this.towns.map(() => null); // the prices on the last visit
    this.notes = new Set(); // ids of the rumours heard
    this.news = []; // what happened, for the page to show
    this.visit();
  }
  // Plays a stored run again. Throws if it was not made by these rules.
  static load(data) {
    if (data?.rules !== RULES || !Array.isArray(data.moves) || data.moves.length > 20000) throw new Error('Not a run');
    const run = new Run(data.setup);
    for (const move of data.moves) if (!Array.isArray(move) || !run.do(...move)) throw new Error('Not a run');
    run.news = [];
    return run;
  }
  save() {
    return { rules: RULES, setup: this.setup, moves: this.moves };
  }

  get here() {
    return this.towns[this.at];
  }
  get used() {
    return GOOD_IDS.reduce((sum, g) => sum + this.cargo[g], 0) + this.aboard.reduce((sum, p) => sum + (ODD[p.odd].crates ?? 0), 0);
  }
  get room() {
    return this.ship.hold - this.used;
  }

  // ---------------------------------------------------------------- prices

  pushOf(town, good) {
    const p = this.pushed[town][good];
    if (!p) return 0;
    let n = p.n;
    for (let d = p.day; d < this.day; d++) n *= CALM;
    return n;
  }
  // The price before anybody's crates have moved it.
  worth(town, good) {
    const t = this.towns[town];
    const i = Math.floor(this.day / 10);
    const part = this.day / 10 - i;
    let w = GOODS[good].price * t.level[good] * (t.sway[good][i] * (1 - part) + t.sway[good][i + 1] * part);
    for (const e of this.events) if (e.real && e.town === town && e.good === good && this.day >= e.from && this.day <= e.to) w *= e.kind === 'short' ? 1.75 : 0.5;
    return w;
  }
  // What the next crate costs, and what one more would fetch. Buying and selling again always loses a little.
  buyPrice(good, push = this.pushOf(this.at, good)) {
    return Math.max(1, Math.ceil(this.worth(this.at, good) * Math.max(0.15, 1 + SLIDE * push)));
  }
  sellPrice(good, push = this.pushOf(this.at, good)) {
    return Math.floor(CUT * this.worth(this.at, good) * Math.max(0.15, 1 + SLIDE * (push - 1)));
  }
  // How many of `n` crates could be traded now, and for how much.
  quote(kind, good, n) {
    let push = this.pushOf(this.at, good);
    let count = 0;
    let total = 0;
    const most = Math.min(n, kind === 'buy' ? this.room : this.cargo[good]);
    while (count < most) {
      const price = kind === 'buy' ? this.buyPrice(good, push) : this.sellPrice(good, push);
      if (kind === 'buy' && total + price > this.money) break;
      total += price;
      push += kind === 'buy' ? 1 : -1;
      count++;
    }
    return { count, total, push };
  }

  // ---------------------------------------------------------------- weather

  windOn(day) {
    return this.winds.findLast(w => w.day <= day);
  }
  stormsOn(day) {
    return this.storms.filter(s => day >= s.from && day <= s.to).map(s => ({ ...s, x: s.x + s.dx * (day - s.from), y: s.y + s.dy * (day - s.from) }));
  }
  // The way to a town if the ship leaves now: where it is after each day, and whether that day had a storm in it.
  route(to) {
    const end = this.towns[to];
    let { x, y } = this.here;
    let left = apart(this.here, end);
    const ux = (end.x - x) / left;
    const uy = (end.y - y) / left;
    const days = [];
    while (left > 0) {
      const day = this.day + days.length;
      const wind = this.windOn(day);
      let push = wind.force * WIND * (COMPASS[wind.dir][0] * ux + COMPASS[wind.dir][1] * uy);
      if (push < 0 && this.gifts.wren) push /= 2;
      const step = Math.min(left, this.ship.speed + push);
      const middle = { x: x + (ux * step) / 2, y: y + (uy * step) / 2 };
      x += ux * step;
      y += uy * step;
      left = left - step < 0.01 ? 0 : left - step;
      days.push({ x, y, storm: this.stormsOn(day).some(s => apart(s, middle) < s.r) });
    }
    return { days, storms: days.filter(d => d.storm).length, arrives: this.day + days.length };
  }

  // ---------------------------------------------------------------- moves

  // Every change to a run goes through here. Returns false, and changes nothing, if the move is not allowed.
  do(kind, a, b) {
    if (this.over || !['buy', 'sell', 'go', 'wait', 'take', 'patch', 'pay'].includes(kind)) return false;
    if (!this[kind](a, b)) return false;
    this.moves.push([kind, a, b].filter(v => v !== undefined));
    return true;
  }
  trade(kind, good, n) {
    if (!Object.hasOwn(GOODS, good) || !Number.isInteger(n) || n < 1 || n > 999) return false;
    const { count, total, push } = this.quote(kind, good, n);
    if (count < n) return false;
    this.money += kind === 'buy' ? -total : total;
    this.paid[good] = kind === 'buy' ? this.paid[good] + total : this.paid[good] * (1 - n / this.cargo[good]);
    this.cargo[good] += kind === 'buy' ? n : -n;
    this.pushed[this.at][good] = { n: push, day: this.day };
    this.look();
    return true;
  }
  buy(good, n) {
    return this.trade('buy', good, n);
  }
  sell(good, n) {
    return this.trade('sell', good, n);
  }
  // Passengers who are waiting in this town.
  get waiting() {
    return this.offers.filter(o => o.town === this.at && this.day >= o.from && this.day <= o.until && !this.taken.has(o.id));
  }
  take(id) {
    const offer = this.waiting.find(o => o.id === id);
    if (!offer || this.aboard.length >= this.ship.berths || this.room < (ODD[offer.odd].crates ?? 0)) return false;
    this.taken.add(id);
    this.aboard.push({ ...offer, by: this.day + offer.within, storm: false });
    if (offer.odd === 'gossip') {
      const e = this.events.find(e => e.real && !this.notes.has(e.id) && e.to > this.day + 6);
      if (e) this.hear(e);
    }
    return true;
  }
  patch() {
    if (this.hull >= this.maxHull || this.money < PATCH) return false;
    this.money -= PATCH;
    this.hull++;
    return true;
  }
  pay() {
    if (this.money < this.debt) return false;
    this.money -= this.debt;
    this.debt = 0;
    this.over = 'won';
    return true;
  }
  wait() {
    this.pass(false);
    this.visit();
    return true;
  }
  go(to) {
    if (!Number.isInteger(to) || !this.towns[to] || to === this.at) return false;
    for (const { storm } of this.route(to).days) this.pass(storm);
    this.at = to;
    this.visit();
    return true;
  }
  // One day goes by.
  pass(storm) {
    this.day++;
    this.money -= UPKEEP;
    if (this.money < 0) {
      this.debt -= this.money;
      this.money = 0;
    }
    if (!storm) return;
    for (const p of this.aboard) p.storm = true;
    if (this.hull > 0) this.hull--;
    else {
      let lost = 0;
      for (const g of GOOD_IDS) {
        const gone = Math.ceil(this.cargo[g] / 4);
        if (gone) this.paid[g] *= 1 - gone / this.cargo[g];
        this.cargo[g] -= gone;
        lost += gone;
      }
      this.news.push({ type: 'overboard', lost });
    }
  }
  visit() {
    if (this.day > DAYS) {
      this.over = 'lost';
      return;
    }
    this.look();
    for (const p of this.aboard.filter(p => p.to === this.at)) {
      const late = !p.who && this.day > p.by;
      const paid = Math.round(p.fare * (late ? 0.5 : 1) * (p.storm && p.odd === 'nervous' ? 0.5 : 1) * (p.storm && p.odd === 'stormy' ? 3 : 1));
      this.money += paid;
      this.news.push({ type: 'landed', who: p, paid, late });
    }
    this.aboard = this.aboard.filter(p => p.to !== this.at);
    for (const e of this.events) if (e.heard.includes(this.at) && this.day >= e.from - NOTICE && this.day < e.to && !this.notes.has(e.id)) this.hear(e);
  }
  look() {
    this.seen[this.at] = { day: this.day, prices: Object.fromEntries(GOOD_IDS.map(g => [g, this.sellPrice(g)])) };
  }
  hear(event) {
    this.notes.add(event.id);
    this.news.push({ type: 'rumour', event });
  }
  // Rumours heard that are not over yet.
  get rumours() {
    return this.events.filter(e => this.notes.has(e.id) && e.to >= this.day);
  }
}
