// The rules of Running Late. No page, drawing or sound. Needs shared/random.js and text.js.
// `Sim` is one journey. Everything it must remember is in `sim.s`, which is plain data and is what gets saved.
// Rates are per minute, times in seconds, and `s.eve` is minutes early (above 0) or late (below 0).

const COLS = 3, FLOORS = 3, CARS = 7;
const LEGS = 25, PER_REGION = 5, LEG = 1000; // A leg is LEG long: 100 seconds at 10.
const NOTCHES = [
  { name: 'Halt', v: 0 }, { name: 'Crawl', v: 6 }, { name: 'Steady', v: 10 }, { name: 'Brisk', v: 14 }, { name: 'Flat out', v: 18 },
];
const NIGHT = 30, COMFORT = 15; // The night or the day takes the train at NIGHT minutes. Frost and heat start at COMFORT.
const DRIVE = 0.42; // Power per minute for each unit of weight at speed 10.
const REACH = [-16, 12]; // Where along the line the arm can grab, from the front of the engine.
const GOODS = ['scrap', 'parts', 'fuel', 'water', 'food', 'power'];
const EACH = 1.5; // Food and water per person and minute.
const LUMP = { scrap: 3, parts: 1, fuel: 5, ice: 6, food: 3 };

// roof: nothing can stand on it. hands: needs somebody to work it. warm and damp: what it does to the rooms next to it.
// hardy: does not freeze or overheat. Costs are scrap and parts.
const ROOMS = {
  bunks: { name: 'Bunks', cost: [8, 0], weight: 1, says: 'Beds for two. Everybody needs a bed, eats, drinks, and can work one room.' },
  solar: { name: 'Solar panel', cost: [10, 1], weight: 1, roof: true, hardy: true, says: '5 power on time and up to 11 when early. Nothing at all in the dark.' },
  boiler: { name: 'Boiler', cost: [14, 1], weight: 3, hands: true, hardy: true, warm: 2, damp: 1, says: 'Burns 10 fuel and 3 water for 17 power. Warms and dampens the rooms around it.' },
  battery: { name: 'Battery', cost: [9, 1], weight: 2, hardy: true, says: 'Holds 45 more power.' },
  tank: { name: 'Water tank', cost: [7, 0], weight: 2, hardy: true, damp: 1, says: 'Holds 40 more water. Dampens the rooms around it.' },
  planter: { name: 'Garden', cost: [8, 0], weight: 2, says: 'Beans: 3.5 food for 1.5 water. Or home to a rare plant, if the rooms around it suit the plant.' },
  stove: { name: 'Stove', cost: [6, 0], weight: 1, hardy: true, warm: 2, says: 'Uses 1 power. Warms the rooms around it.' },
  lamp: { name: 'Lamp', cost: [5, 0], weight: 1, hardy: true, light: 1, says: 'Uses 1 power. Lights the rooms around it.' },
  store: { name: 'Storeroom', cost: [7, 0], weight: 1, hardy: true, says: 'Holds 30 more scrap and fuel, 20 more food and 10 more parts.' },
  condenser: { name: 'Condenser', cost: [10, 1], weight: 1, damp: -1, says: 'Uses 2.5 power to take 4.5 water from the air. Dries the rooms around it.' },
  icebox: { name: 'Icebox', cost: [7, 1], weight: 1, hardy: true, warm: -2, says: 'Uses 1 power. Cools the rooms around it, and holds 25 more food.' },
  workshop: { name: 'Workshop', cost: [12, 1], weight: 2, hands: true, says: 'Turns 2.5 scrap into 1 part, and mends broken rooms for nothing.' },
  wind: { name: 'Wind rotor', cost: [9, 1], weight: 1, roof: true, hardy: true, says: 'About 3 power at 10 speed. More when faster, and more on a higher floor.' },
  kitchen: { name: 'Kitchen', cost: [9, 0], weight: 1, hands: true, warm: 1, says: 'Everybody eats 40% less. Warms the rooms around it a little.' },
  grabber: { name: 'Second arm', cost: [12, 3], weight: 2, hands: true, says: 'Picks up whatever you leave, by itself, a lump every 5 seconds.' },
  dewnet: { name: 'Dew net', cost: [7, 0], weight: 1, roof: true, hardy: true, says: 'Catches 1 water, and up to 5 when you run late.' },
  thermopile: { name: 'Thermopile', cost: [12, 2], weight: 2, hardy: true, says: 'Makes power from difference: 3.5 for every step between the warmest and the coldest thing beside it.' },
  digester: { name: 'Digester', cost: [10, 1], weight: 2, warm: 1, says: 'Makes 3 fuel for every garden beside it, whatever grows there.' },
  parlour: { name: 'Parlour', cost: [10, 0], weight: 1, says: 'People in the rooms beside it get half as much again done.' },
  mirror: { name: 'Mirror', cost: [7, 1], weight: 1, roof: true, hardy: true, light: 1, says: 'Solar panels beside it make 60% more. Lights the rooms around it.' },
  flywheel: { name: 'Flywheel', cost: [11, 3], weight: 1, hardy: true, says: 'Driving costs 10% less.' },
  lookout: { name: 'Lookout', cost: [10, 1], weight: 1, roof: true, says: 'Every stop costs 1 minute less, and rocks are seen from twice as far.' },
};
const BASICS = ['bunks', 'solar', 'boiler', 'battery', 'tank', 'planter', 'stove', 'lamp', 'store', 'condenser', 'icebox'];

const FITTINGS = {
  motor: { name: 'Motor', says: 'Driving costs 10% less', cost: [[10, 4], [20, 7], [35, 11]] },
  arm: { name: 'Arm', says: 'The arm works 25% faster', cost: [[8, 3], [18, 6], [32, 10]] },
  plough: { name: 'Plough', says: 'Rocks break one room fewer', cost: [[8, 2], [16, 4], [28, 7]] },
};

const ENGINES = {
  plain: { name: 'Plain Jane', about: 'Goes. Stops. Goes again.', gift: {}, start: { scrap: 24, parts: 3, fuel: 22, water: 40, food: 18, power: 35 }, rooms: [['bunks', 'boiler', 'tank'], ['planter', 'solar', null]], unlock: '' },
  smoky: { name: 'Old Smoky', about: 'Boilers make 30% more. Her own supply is small, and solar panels are sooty: 40% less.', gift: { boiler: 1.3, solar: 0.6, pile: 0.5 }, start: { scrap: 24, parts: 3, fuel: 36, water: 40, food: 18, power: 35 }, rooms: [['boiler', 'bunks', 'store'], ['planter', 'tank', null]], unlock: 'Reach The Chimneys' },
  glass: { name: 'The Glasshouse', about: 'Starts with a rare plant and two gardens. Plants from stops come with two more to choose from. The arm is 15% slower.', gift: { arm: 0.85 }, start: { scrap: 22, parts: 2, fuel: 20, water: 40, food: 24, power: 35 }, rooms: [['planter', 'boiler', 'planter'], ['bunks', 'tank', 'solar']], plants: 2, unlock: 'Have 8 kinds of plant in the book' },
  magpie: { name: 'The Magpie', about: 'The arm is 40% faster, and she starts with more scrap and parts. Rooms cost 15% more, since nothing matches.', gift: { arm: 1.4, price: 1.15 }, start: { scrap: 34, parts: 5, fuel: 20, water: 40, food: 16, power: 30 }, rooms: [['bunks', 'store', 'tank'], ['planter', 'boiler', null]], unlock: 'Reach Standstill' },
  late: { name: 'The Late Extra', about: 'Frost comes 7 minutes later, and the night 10. Solar panels make half. Knows the dew net and the thermopile.', gift: { frost: 7, solar: 0.5 }, dark: 10, start: { scrap: 24, parts: 4, fuel: 26, water: 40, food: 18, power: 35 }, rooms: [['stove', 'thermopile', 'boiler'], ['planter', 'bunks', 'tank']], knows: ['dewnet', 'thermopile'], unlock: 'Reach Standstill with 2 delays' },
};

// Each delay is added to those before it.
const DELAYS = [
  '', 'The evening moves 4% faster', 'A tenth less salvage', 'Driving costs 10% more', 'Everybody eats and drinks 25% more',
  'Stops cost 1 minute more', 'Rocks are common, and tougher', 'Rooms cost 15% more', 'The evening moves another 4% faster',
];

const much = (kind, n) => `${n} ${kind === 'parts' && n === 1 ? 'part' : kind}`;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const ADDS = new Set(['frost', 'heat', 'stop', 'mend', 'tough']); // These gifts add up. The others multiply.
const PLANT = Object.fromEntries(PLANTS.map(p => [p.id, p]));
const EVENT = Object.fromEntries(EVENTS.map(e => [e.id, e]));

const makeMap = seed => {
  const { pick, upTo, fraction, shuffle } = dice(hash(`${seed} map`));
  const map = [];
  for (let i = 0; i < LEGS; i++) {
    const region = Math.floor(i / PER_REGION), last = i % PER_REGION === PER_REGION - 1;
    if (last || i === 0) {
      map.push([{ line: i ? (region === 4 ? 'climb' : 'plain') : 'rich', stop: i === LEGS - 1 ? 'end' : last ? 'town' : 'depot', to: [] }]);
      continue;
    }
    const lines = shuffle([['plain', 'rich', 'gale', 'dust', 'flare'], ['plain', 'rich', 'dust', 'flare', 'descent', 'low'], ['rich', 'rocks', 'dust', 'low', 'tunnel', 'climb'], ['plain', 'gale', 'gale', 'snap', 'flare', 'low'], ['climb', 'snap', 'rocks', 'tunnel', 'descent', 'gale']][region]).slice(0, 3);
    const stops = shuffle(['depot', 'halt', 'garden', 'works', pick(['market', 'signal']), pick(['odd', 'depot', 'halt', 'garden'])]);
    map.push([0, 1, 2].map(k => ({ line: lines[k], stop: stops[k], to: [] })));
  }
  // On every way there must be a room-giving stop now and then, so plans are not only luck: the third row of a region always has a works.
  for (let r = 0; r < 5; r++) {
    const row = map[r * PER_REGION + 2];
    if (!row.some(n => n.stop === 'works')) row[upTo(3)].stop = 'works';
  }
  map.forEach((row, i) => {
    const next = map[i + 1];
    if (!next) return;
    row.forEach((n, k) => {
      if (row.length === 1 || next.length === 1) n.to = next.map((_, j) => j);
      else n.to = k === 0 ? [0, 1] : k === 2 ? [1, 2] : fraction() < 0.34 ? [0, 1, 2] : fraction() < 0.5 ? [0, 1] : [1, 2];
    });
  });
  return map;
};

class Sim {
  constructor({ seed = 'first', engine = 'plain', delay = 0 } = {}, saved = null) {
    this.events = []; // For the page: what just happened, as { type, ... }.
    this.flow = {};
    if (saved) this.s = saved;
    else {
      const e = ENGINES[engine];
      this.s = {
        v: 1, seed: String(seed), engine, delay, time: 0, rolls: 0, leg: 0, node: 0, points: 0, path: [], dist: 0, speed: 0, notch: 2, eve: 0,
        ...e.start, cars: [], people: [], pots: [], known: [...BASICS, ...(e.knows ?? [])], fittings: { motor: 0, arm: 0, plough: 0 },
        items: [], serial: 0, arm: null, second: 0, strain: 0, seen: [], stop: null, choice: null, pages: 0, met: [], over: null,
        tally: { grabs: 0, built: 0, rocks: 0, stops: 0 },
      };
      const { s } = this;
      for (const row of e.rooms) {
        this.addCar();
        row.forEach((id, k) => { if (id) s.cars.at(-1)[0][k] = this.newRoom(id, 0); });
      }
      const people = dice(hash(`${seed} crew`));
      for (let i = 0; i < 2; i++) s.people.push(this.newPerson(people, i ? ['cook', 'gardener', 'plumber'] : ['stoker', 'navvy', 'driver']));
      if (engine === 'glass') s.pots.push(people.pick(PLANTS).id);
      for (const id of s.pots) s.met.push(id);
    }
    this.map = makeMap(this.s.seed);
    if (!saved) this.enter(0, 0);
    this.events.length = 0;
    this.compute(0);
  }

  // ---- chance ----
  // A fresh die for every roll, so that a saved journey goes on exactly as it would have.
  die(what) {
    return dice(hash(`${this.s.seed} ${what} ${this.s.rolls++}`));
  }
  newPerson(die, trades = Object.keys(TRADES)) {
    const taken = new Set(this.s.people.map(p => p.name));
    const free = NAMES.filter(n => !taken.has(n));
    return { name: die.pick(free.length ? free : NAMES), trade: die.pick(trades) };
  }

  // ---- where we are ----
  get engine() { return ENGINES[this.s.engine]; }
  get region() { return Math.floor(this.s.leg / PER_REGION); }
  get here() { return this.map[this.s.leg][this.s.node]; }
  get length() { return LEG * (this.here.line === 'tunnel' || this.here.line === 'low' ? 0.65 : 1); }
  get pace() { return REGIONS[Math.min(4, this.region)].pace * (1 + (this.s.delay >= 1 ? 0.04 : 0) + (this.s.delay >= 8 ? 0.04 : 0)); }
  get nightAt() { return -NIGHT - (this.engine.dark ?? 0); }
  get frostAt() { return -(this.here.line === 'snap' ? 5 : COMFORT) - this.gift('frost'); }
  get heatAt() { return (this.here.line === 'flare' ? 5 : COMFORT) + this.gift('heat'); }
  get next() { return this.here.to; }
  get height() { return Math.max(1, ...this.s.cars.flatMap(car => car.map((row, f) => (row.some(Boolean) ? f + 1 : 0)))); }
  canEnter(node) { return node.line !== 'low' || this.height <= 2; }

  // ---- gifts of plants, people and engines ----
  gift(kind) {
    return this.gifts?.[kind] ?? (ADDS.has(kind) ? 0 : 1);
  }
  gather() {
    const gifts = {};
    const add = ([kind, by]) => { gifts[kind] = ADDS.has(kind) ? (gifts[kind] ?? 0) + by : (gifts[kind] ?? 1) * by; };
    Object.entries(this.engine.gift).forEach(add);
    for (const p of this.s.people) add(TRADES[p.trade].gift);
    for (const r of this.list) if (r.happy) add(PLANT[r.room.plant].gift);
    this.gifts = gifts;
  }

  // ---- rooms ----
  newRoom(id, fit = 4) { return { id, plant: null, on: true, broken: false, fit }; }
  room(car, floor, col) { return this.s.cars[car]?.[floor]?.[col] ?? null; }
  addCar() { this.s.cars.push(Array.from({ length: FLOORS }, () => Array(COLS).fill(null))); }
  get price() { return this.gift('price') * (this.s.delay >= 7 ? 1.15 : 1) * (1 + 0.045 * Math.max(0, this.list.length - 5)); }
  cost(id) {
    const [scrap, parts] = ROOMS[id].cost;
    return { scrap: Math.round(scrap * this.price), parts };
  }
  get carCost() {
    const n = this.s.cars.length;
    return n >= CARS ? null : { scrap: 6 + n * 6, parts: n - 1 };
  }
  fittingCost(id) {
    const cost = FITTINGS[id].cost[this.s.fittings[id]];
    return cost ? { scrap: cost[0], parts: cost[1] } : null;
  }
  has(cost) { return !!cost && Object.entries(cost).every(([k, n]) => this.s[k] >= n); }
  pay(cost) { for (const [k, n] of Object.entries(cost)) this.s[k] -= n; }
  // Why something cannot stand there, or '' if it can. `from` is a room about to leave its place.
  wrong(id, car, floor, col) {
    if (!this.s.cars[car] || !(floor >= 0 && floor < FLOORS) || !(col >= 0 && col < COLS)) return 'There is no room there.';
    const below = floor ? this.room(car, floor - 1, col) : true;
    if (!below) return 'It needs a room underneath.';
    if (below !== true && ROOMS[below.id].roof) return `Nothing can stand on a ${ROOMS[below.id].name.toLowerCase()}.`;
    if (ROOMS[id].roof && this.room(car, floor + 1, col)) return 'It needs open sky.';
    if (floor === 2 && this.here.line === 'low' && !this.room(car, floor, col)) return 'The bridges here are too low for a third floor.';
    return '';
  }
  build(id, car, floor, col) {
    const { s } = this;
    if (s.over || !s.known.includes(id) || this.room(car, floor, col) || this.wrong(id, car, floor, col) || !this.has(this.cost(id))) return false;
    this.pay(this.cost(id));
    s.cars[car][floor][col] = this.newRoom(id);
    s.tally.built++;
    this.events.push({ type: 'built', car, floor, col });
    this.compute(0);
    return true;
  }
  canRemove(car, floor, col) {
    const r = this.room(car, floor, col);
    return !!r && !this.room(car, floor + 1, col) && !(r.id === 'bunks' && this.beds - 2 < this.s.people.length);
  }
  remove(car, floor, col) {
    const { s } = this, r = this.room(car, floor, col);
    if (s.over || !this.canRemove(car, floor, col)) return false;
    if (r.plant) s.pots.push(r.plant);
    s.cars[car][floor][col] = null;
    this.earn('scrap', Math.floor(ROOMS[r.id].cost[0] / 2));
    this.events.push({ type: 'removed', car, floor, col });
    this.compute(0);
    return true;
  }
  // Carries a room to another place, or swaps two. Costs nothing but the time to fit it again.
  move(a, b) {
    const { s } = this, from = this.room(...a), to = this.room(...b);
    if (s.over || !from || a.join() === b.join() || !s.cars[b[0]]) return false;
    const set = ([c, f, k], r) => { s.cars[c][f][k] = r; };
    if (!(b[1] >= 0 && b[1] < FLOORS && b[2] >= 0 && b[2] < COLS)) return false;
    set(a, to);
    set(b, from);
    if (!this.sound(a[0]) || !this.sound(b[0]) || (b[1] === 2 && !to && this.here.line === 'low')) {
      set(a, from);
      set(b, to);
      return false;
    }
    from.fit = Math.max(from.fit, 4);
    if (to) to.fit = Math.max(to.fit, 4);
    this.events.push({ type: 'built', car: b[0], floor: b[1], col: b[2] });
    this.compute(0);
    return true;
  }
  // Every room of a car stands on something that can carry it.
  sound(car) {
    return this.s.cars[car].every((row, f) => row.every((r, k) => {
      if (!r || !f) return true;
      const below = this.room(car, f - 1, k);
      return below && !ROOMS[below.id].roof;
    }));
  }
  buyCar() {
    if (this.s.over || !this.has(this.carCost)) return false;
    this.pay(this.carCost);
    this.addCar();
    this.events.push({ type: 'car' });
    this.compute(0);
    return true;
  }
  buyFitting(id) {
    if (this.s.over || !this.has(this.fittingCost(id))) return false;
    this.pay(this.fittingCost(id));
    this.s.fittings[id]++;
    this.events.push({ type: 'fitting', id });
    this.compute(0);
    return true;
  }
  toggle(car, floor, col) {
    const r = this.room(car, floor, col);
    if (r) r.on = !r.on;
    this.compute(0);
  }
  get mendCost() { return { scrap: 3 }; }
  mend(car, floor, col) {
    const r = this.room(car, floor, col);
    if (!r?.broken || !this.has(this.mendCost)) return false;
    this.pay(this.mendCost);
    r.broken = false;
    r.fit = 3;
    this.events.push({ type: 'mended', car, floor, col });
    this.compute(0);
    return true;
  }
  plant(id, car, floor, col) {
    const { s } = this, r = this.room(car, floor, col), i = s.pots.indexOf(id);
    if (r?.id !== 'planter' || i < 0) return false;
    s.pots.splice(i, 1);
    if (r.plant) s.pots.push(r.plant);
    r.plant = id;
    this.compute(0);
    this.events.push({ type: 'planted', id, happy: this.list.find(l => l.room === r).happy });
    return true;
  }
  unplant(car, floor, col) {
    const r = this.room(car, floor, col);
    if (!r?.plant) return false;
    this.s.pots.push(r.plant);
    r.plant = null;
    this.compute(0);
    return true;
  }
  break(n) {
    const all = this.list.filter(l => !l.room.broken);
    const die = this.die('break');
    for (let i = 0; i < n && all.length; i++) {
      const [l] = all.splice(die.upTo(all.length), 1);
      l.room.broken = true;
      this.events.push({ type: 'broken', car: l.car, floor: l.floor, col: l.col, id: l.room.id });
    }
  }

  // ---- climate ----
  beside(car, floor, col) {
    return [[0, -1], [0, 1], [1, 0], [-1, 0]].map(([f, k]) => this.room(car, floor + f, col + k)).filter(Boolean);
  }
  // What the rooms beside a place, and the open sky, do to it.
  climate(car, floor, col) {
    const c = { warm: 0, damp: 0, light: this.room(car, floor + 1, col) ? 0 : 1 };
    for (const r of this.beside(car, floor, col)) {
      if (r.broken || !r.on) continue;
      const def = ROOMS[r.id];
      c.warm += def.warm ?? 0;
      c.damp += def.damp ?? 0;
      c.light += def.light ?? 0;
    }
    return c;
  }
  suits(want, c) {
    return { warm: c.warm >= 1, cold: c.warm <= -1, damp: c.damp >= 1, dry: c.damp <= 0, light: c.light >= 1, dark: c.light <= 0 }[want];
  }

  // ---- what everything does, per minute ----
  // Fills this.list (every room, with how hard it works and why not), this.flow and this.cap, and moves the stocks on by `dt`.
  compute(dt) {
    const { s } = this, line = this.here?.line ?? 'plain';
    this.list = [];
    s.cars.forEach((floors, car) => floors.forEach((row, floor) => row.forEach((room, col) => {
      if (room) this.list.push({ room, car, floor, col, def: ROOMS[room.id], work: 0, why: '', happy: false });
    })));
    const list = this.list;
    this.gather();
    const frost = this.here ? s.eve < this.frostAt : false, heat = this.here ? s.eve > this.heatAt : false;
    for (const l of list) {
      const { room, def } = l;
      l.climate = this.climate(l.car, l.floor, l.col);
      const warm = l.climate.warm + (def.warm ?? 0);
      if (room.fit > 0) room.fit = Math.max(0, room.fit - dt);
      l.why = room.fit > 0 ? 'fitting' : room.broken ? 'broken' : !room.on ? 'off'
        : !def.hardy && frost && warm <= 0 ? 'frozen' : !def.hardy && heat && warm >= 2 ? 'hot' : '';
      l.happy = !l.why && !!room.plant && s.water > 0 && PLANT[room.plant].wants.every(w => this.suits(w, l.climate));
    }
    this.gather();
    const count = id => list.filter(l => l.room.id === id && !['fitting', 'broken'].includes(l.why)).length;
this.beds = list.filter(l => l.room.id === 'bunks').length * 2;
    const fixed = count('store');
    this.cap = {
      power: (45 + 45 * count('battery')) * this.gift('charge'), water: 45 + 40 * count('tank'), fuel: 45 + 30 * fixed,
      food: 35 + 20 * fixed + 25 * count('icebox'), scrap: 70 + 30 * fixed, parts: 20 + 10 * fixed,
    };
    const spare = (kind, soft) => clamp((this.cap[kind] - s[kind]) / soft, 0, 1); // Eases off as a stock fills up.

    // Hands. Cold or hungry people do not work.
    const cold = list.filter(l => l.room.id === 'bunks' && ['frozen', 'hot'].includes(l.why)).length * 2;
    this.hands = s.strain > 20 ? 0 : Math.max(0, s.people.length - Math.max(0, cold - Math.max(0, this.beds - s.people.length)));
    let free = this.hands;
    for (const l of list) {
      if (l.why) continue;
      const id = l.room.id;
      if (id === 'boiler' && s.fuel <= 0) l.why = 'fuel';
      else if (['boiler', 'planter'].includes(id) && s.water <= 0) l.why = 'water';
      else if (l.def.hands) {
        if (free > 0) free--;
        else l.why = 'hands';
      }
      if (l.why) continue;
      l.work = 1;
      if (l.def.hands && this.beside(l.car, l.floor, l.col).some(r => r.id === 'parlour' && r.on && !r.broken && r.fit <= 0)) l.work = 1.5;
    }
    this.free = free;

    const make = { power: 5 * this.gift('pile'), water: 0, food: 0, fuel: 0, parts: 0 };
    const use = { power: 0, water: 0, food: 0, fuel: 0, scrap: 0 };
    const sun = line === 'tunnel' ? 0 : clamp(1 + s.eve / 17, 0, 2.1) * ({ dust: 0.33, flare: 1.5 }[line] ?? 1);
    this.sun = sun;
    let kitchen = 1;
    for (const l of list) {
      if (!l.work) continue;
      const { room: { id, plant }, work } = l;
      const near = what => this.beside(l.car, l.floor, l.col).filter(r => r.id === what && r.on && !r.broken && r.fit <= 0).length;
      l.power = 0;
      if (id === 'solar') {
        l.power = 5.5 * sun * this.gift('solar') * (1 + 0.6 * near('mirror'));
        if (l.power < 0.05) l.why = 'dark';
      } else if (id === 'wind') {
        l.power = line === 'tunnel' ? 0 : 3 * (0.25 + 0.75 * s.speed / 10) * (1 + 0.3 * l.floor) * (line === 'gale' ? 2 : 1) * this.gift('wind');
      } else if (id === 'boiler') {
        const r = l.work = work * spare('power', 12);
        l.power = 17 * r * this.gift('boiler');
        use.fuel += 10 * r;
        use.water += 3 * r;
        if (r < 0.05) l.why = 'full';
      } else if (id === 'thermopile') {
        const sides = this.beside(l.car, l.floor, l.col).map(r => (r.on && !r.broken && r.fit <= 0 ? ROOMS[r.id].warm ?? 0 : 0));
        l.power = 3.5 * (Math.max(0, ...sides) - Math.min(0, ...sides));
      } else if (id === 'planter') {
        const r = plant ? 1 : spare('food', 3);
        use.water += plant ? 0.7 : 1.5 * r;
        if (!plant) make.food += 3.5 * r * this.gift('grow');
        if (r < 0.05) l.why = 'full';
      } else if (id === 'condenser') {
        const r = spare('water', 5);
        use.power += 2.5 * r;
        make.water += 4.5 * r * this.gift('water');
        if (r < 0.05) l.why = 'full';
      } else if (id === 'dewnet') {
        if (line !== 'tunnel') make.water += (1 + 4 * clamp(-s.eve / 15, 0, 1)) * this.gift('water');
      } else if (id === 'digester') {
        make.fuel += 3 * near('planter') * spare('fuel', 3);
      } else if (id === 'workshop') {
        const r = work * (s.scrap > 1 ? 1 : 0) * spare('parts', 1);
        use.scrap += 2.5 * r;
        make.parts += r;
        if (!r) l.why = s.scrap > 1 ? 'full' : 'scrap';
      } else if (id === 'kitchen') kitchen = Math.min(kitchen, work > 1 ? 0.45 : 0.6);
      else if (['stove', 'lamp', 'icebox'].includes(id)) use.power += 1;
      make.power += l.power;
    }
    const greedy = EACH * (s.delay >= 4 ? 1.25 : 1);
    use.food += s.people.length * this.gift('eat') * kitchen * greedy;
    use.water += s.people.length * this.gift('drink') * greedy * (s.eve > COMFORT ? 2 : 1);

    // Driving. When the batteries are flat the train goes as fast as what is being made allows.
    this.weight = 12 + s.cars.length * 3 + list.reduce((n, l) => n + l.def.weight, 0);
    this.drag = DRIVE * this.weight * REGIONS[Math.min(4, this.region)].grade * ({ climb: 1.35, descent: 0.6, gale: 1.15 }[line] ?? 1)
      * 0.9 ** (s.fittings.motor + count('flywheel')) * this.gift('traction') * (s.delay >= 3 ? 1.1 : 1);
    const wish = NOTCHES[s.notch].v;
    let drive = this.drag * (wish / 10) ** 1.4;
    this.short = false;
    let to = wish;
    if (s.power <= 0.01 && make.power < use.power + drive) {
      this.short = true;
      drive = Math.max(0, make.power - use.power);
      to = 10 * (drive / this.drag) ** (1 / 1.4);
    }
    this.target = Math.max(to, wish ? 1.5 : 0);
    this.flow = { make, use, drive };

    if (dt) {
      const m = dt / 60;
      for (const kind of GOODS) {
        const gain = (make[kind] ?? 0) - (use[kind] ?? 0) - (kind === 'power' ? drive : 0);
        // A stock above its limit (after losing a tank, say) is not thrown away, but does not grow.
        s[kind] = clamp(s[kind] + gain * m, 0, Math.max(this.cap[kind], s[kind]));
      }
    }
    return this.flow;
  }
  // The change of a stock per minute.
  net(kind) {
    const { make, use, drive } = this.flow;
    return (make[kind] ?? 0) - (use[kind] ?? 0) - (kind === 'power' ? drive : 0);
  }
  earn(kind, n) {
    const { s } = this, room = Math.max(0, this.cap[kind] - s[kind]);
    s[kind] += Math.min(room, n);
    return Math.min(room, n);
  }

  // ---- the line ----
  enter(leg, node) {
    const { s } = this;
    if (leg) s.path.push(s.node);
    s.leg = leg;
    s.node = node;
    s.dist = 0;
    s.points = Math.max(0, this.next.findIndex(k => this.canEnter(this.map[leg + 1][k])));
    s.items = [];
    this.compute(0);
    const { line } = this.here, die = dice(hash(`${s.seed} items ${leg} ${node}`));
    if (line !== 'tunnel') {
      const { loot } = REGIONS[this.region], kinds = Object.entries(loot), total = kinds.reduce((n, [, w]) => n + w, 0);
      const gap = 42 / ({ rich: 1.5, low: 1.6, rocks: 1.3 }[line] ?? 1) / (s.delay >= 2 ? 0.9 : 1);
      for (let x = 26; x < this.length - 12; x += gap * (0.6 + die.fraction() * 0.8)) {
        let at = die.fraction() * total;
        const kind = kinds.find(([, w]) => (at -= w) <= 0)?.[0] ?? 'scrap';
        s.items.push({ n: s.serial++, kind, x, z: 1 + die.upTo(3), look: die.upTo(3), marked: false, big: die.fraction() < 0.12 });
      }
    }
    // Rocks lie on the line itself. None on the first leg.
    const hard = s.delay >= 6 ? 1 : 0;
    const rocks = leg === 0 || line === 'tunnel' ? 0 : line === 'rocks' ? 3 + hard : (die.fraction() < 0.25 + this.region * 0.1 + hard * 0.3 ? 1 : 0);
    for (let i = 0; i < rocks; i++) s.items.push({ n: s.serial++, kind: 'rock', x: this.length * ((i + 0.55 + die.fraction() * 0.35) / rocks), z: 0, look: i % 3, marked: false, hp: 2 + hard });
    s.items.sort((a, b) => a.x - b.x);
    this.events.push({ type: 'leg' });
  }
  setPoints(i) {
    const { s } = this;
    if (s.over || !this.next[i] && this.next[i] !== 0) return false;
    if (!this.canEnter(this.map[s.leg + 1][this.next[i]])) return false;
    s.points = i;
    this.events.push({ type: 'points' });
    return true;
  }
  setNotch(n) {
    this.s.notch = clamp(n, 0, NOTCHES.length - 1);
    this.compute(0);
  }

  // ---- the arm ----
  get armTime() { return 2.1 / this.gift('arm') / 1.25 ** this.s.fittings.arm; }
  get rockReach() { return this.list.some(l => l.room.id === 'lookout' && !l.why) ? 150 : 75; }
  ahead(item) { return item.x - this.s.dist; }
  inReach(item) {
    const a = this.ahead(item);
    return item.kind === 'rock' ? a > 1 && a < this.rockReach : a > REACH[0] && a < REACH[1];
  }
  mark(n, on) {
    const item = this.s.items.find(i => i.n === n);
    if (!item || item.taken) return false;
    item.marked = on ?? !item.marked;
    return true;
  }
  grab(item, second) {
    const { s } = this;
    if (item.kind === 'rock' && --item.hp > 0) {
      this.events.push({ type: 'chip', item });
      return;
    }
    item.taken = true;
    s.tally.grabs++;
    const kind = item.kind === 'ice' ? 'water' : item.kind === 'rock' ? 'scrap' : item.kind;
    const n = (LUMP[item.kind] ?? 2) * (item.big ? 2 : 1) * (1 + 0.12 * this.region) * this.gift(item.kind === 'rock' ? 'scrap' : item.kind);
    const got = this.earn(kind, n);
    this.events.push({ type: 'grab', item, kind, got, full: got < n * 0.5, second });
  }
  work(dt) {
    const { s } = this;
    if (s.arm) {
      const item = s.items.find(i => i.n === s.arm.n);
      if (!item || item.taken || this.ahead(item) < REACH[0] - 8) s.arm = null;
      else if ((s.arm.left -= dt) <= 0) {
        this.grab(item, false);
        s.arm = null;
      }
    }
    if (!s.arm) {
      // Rocks first, then whatever will be out of reach soonest.
      const wanted = s.items.filter(i => i.marked && !i.taken && this.inReach(i)).sort((a, b) => (b.kind === 'rock') - (a.kind === 'rock') || a.x - b.x)[0];
      if (wanted) {
        const time = this.armTime * (wanted.kind === 'rock' ? 1.1 : 0.85 + wanted.z * 0.15);
        s.arm = { n: wanted.n, left: time, time };
      }
    }
    const grabber = this.list.filter(l => l.room.id === 'grabber' && l.work && !l.why);
    if (grabber.length && (s.second -= dt * grabber.reduce((n, l) => n + l.work, 0)) <= 0) {
      const left = s.items.find(i => !i.taken && i.kind !== 'rock' && i.n !== s.arm?.n && this.ahead(i) < -4 && this.ahead(i) > -34);
      if (left) {
        this.grab(left, true);
        s.second = 5;
      }
    }
  }

  // ---- time ----
  step(dt) {
    const { s } = this;
    if (s.over || s.stop || s.choice) return;
    s.time += dt;
    this.compute(dt);
    s.speed += clamp(this.target - s.speed, -4 * dt, 1.6 * dt);
    s.dist += s.speed * dt;
    const before = s.eve;
    s.eve += (s.speed - this.pace) / 50 * dt;
    for (const [at, type] of [[this.frostAt, 'frost'], [-22, 'dark'], [this.nightAt + 4, 'last']]) if (before >= at && s.eve < at) this.events.push({ type });
    for (const [at, type] of [[this.heatAt, 'heat'], [23, 'noon']]) if (before <= at && s.eve > at) this.events.push({ type });
    this.work(dt);
    // Whatever was missed is dropped far behind the train.
    while (s.items.length && this.ahead(s.items[0]) < -90) s.items.shift();
    for (const i of s.items) {
      if (i.kind === 'rock' && !i.taken && this.ahead(i) <= 0) this.crash(i);
    }

    // Hunger and thirst.
    const lack = s.people.length > 0 && (s.food <= 0 || s.water <= 0);
    const was = s.strain;
    s.strain = lack ? s.strain + dt : Math.max(0, s.strain - dt * 2);
    if (was <= 20 && s.strain > 20) this.events.push({ type: 'hungry', what: s.food <= 0 ? 'food' : 'water' });
    if (s.strain > 100) {
      const gone = s.people.pop();
      s.strain = 45;
      this.events.push({ type: 'left', name: gone.name });
    }
    // The workshop, or mendleaf, mends.
    const shop = this.list.some(l => l.room.id === 'workshop' && l.work) ? 1 : 0, rate = shop * 6 + this.gift('mend') * 3;
    if (rate) {
      const hurt = this.list.find(l => l.room.broken);
      if (!hurt) s.mending = 0;
      else if ((s.mending = (s.mending ?? 0) + rate * dt) >= 60) {
        s.mending = 0;
        hurt.room.broken = false;
        this.events.push({ type: 'mended', car: hurt.car, floor: hurt.floor, col: hurt.col });
      }
    }
    if (s.eve <= this.nightAt) return this.finish('night');
    if (s.eve >= NIGHT) return this.finish('day');
    if (s.dist >= this.length) this.arrive();
  }
  crash(rock) {
    const { s } = this;
    rock.taken = true;
    s.tally.rocks++;
    s.speed *= 0.3;
    s.eve -= 1.5;
    this.events.push({ type: 'crash' });
    this.break(Math.max(0, 1 + Math.ceil(this.region / 2) - s.fittings.plough - this.gift('tough')));
  }

  // ---- stops ----
  arrive() {
    const { s } = this, { stop } = this.here;
    s.dist = this.length;
    s.arm = null;
    if (stop === 'end') return this.finish('home');
    const die = this.die('stop');
    let pool = EVENTS.filter(e => e.kind === stop);
    if (stop === 'town') pool = [EVENT[`town${this.region}`]];
    const fresh = pool.filter(e => !s.seen.includes(e.id));
    const event = die.pick(fresh.length ? fresh : pool);
    s.seen.push(event.id);
    s.stop = { id: event.id, done: null };
    this.events.push({ type: 'stop' });
  }
  minutes(option) { return option.min ? Math.max(0.5, option.min + (this.s.delay >= 5 ? 1 : 0) - this.gift('stop') - (this.list.some(l => l.room.id === 'lookout' && !l.why) ? 1 : 0)) : 0; }
  amount(kind, n) { return kind === 'parts' ? Math.round(n * (1 + 0.1 * this.region)) : Math.round(n * (1 + 0.18 * this.region)); }
  // Why an option cannot be chosen, or ''.
  blocked(option) {
    if (option.pay && !this.has(option.pay)) return `You need ${Object.entries(option.pay).map(([k, n]) => much(k, n)).join(' and ')}`;
    if (option.give?.person && this.s.people.length >= this.beds) return 'No free bed';
    return '';
  }
  // Picks option `i` of the stop. -1 runs through without stopping.
  choose(i) {
    const { s } = this, event = EVENT[s.stop?.id];
    if (!event || s.stop.done || s.over) return false;
    if (i < 0) {
      this.leave();
      return true;
    }
    const option = event.options[i];
    if (!option || this.blocked(option)) return false;
    if (option.pay) this.pay(option.pay);
    const bad = option.odds && this.die('odds').fraction() < option.odds;
    const out = bad ? option.lose : option, gave = {};
    s.tally.stops++;
    s.eve -= this.minutes(option) + (out.late ?? 0);
    s.speed = 0;
    s.choice = { person: 0, plant: 0, print: 0, list: null, kind: null };
    for (const [kind, n] of Object.entries(out.give ?? {})) {
      if (kind in s.choice) s.choice[kind] += n;
      else if (kind === 'page') {
        s.pages += n;
        this.events.push({ type: 'page' });
      } else gave[kind] = Math.round(this.earn(kind, this.amount(kind, n)));
    }
    if (out.hurt) this.break(out.hurt);
    s.stop.done = { then: out.then, gave };
    this.deal();
    this.compute(0);
    if (s.eve <= this.nightAt) this.finish('night');
    return true;
  }
  // Lays out the next thing to pick from, if any.
  deal() {
    const { s } = this, c = s.choice;
    if (!c) return;
    const die = this.die('deal');
    if (c.print > 0) {
      const list = die.shuffle(Object.keys(ROOMS).filter(id => !s.known.includes(id))).slice(0, 3);
      if (list.length) return void Object.assign(c, { kind: 'print', list });
      this.earn('parts', 4 * c.print);
      c.print = 0;
    }
    if (c.plant > 0) {
      const mine = new Set([...s.pots, ...this.list.map(l => l.room.plant)]);
      const list = die.shuffle(PLANTS.map(p => p.id).filter(id => !mine.has(id))).slice(0, 2 + (this.engine.plants ?? 0));
      if (list.length) return void Object.assign(c, { kind: 'plant', list });
      c.plant = 0;
    }
    if (c.person > 0 && s.people.length < this.beds) {
      const list = [];
      while (list.length < 2) {
        const p = this.newPerson(die);
        if (!list.some(q => q.trade === p.trade || q.name === p.name)) list.push(p);
      }
      return void Object.assign(c, { kind: 'person', list });
    }
    s.choice = null;
  }
  take(i) {
    const { s } = this, c = s.choice, what = c?.list?.[i];
    if (!what) return false;
    if (c.kind === 'print') s.known.push(what);
    else if (c.kind === 'plant') {
      s.pots.push(what);
      if (!s.met.includes(what)) s.met.push(what);
    } else s.people.push(what);
    this.events.push({ type: 'took', kind: c.kind, what });
    c[c.kind]--;
    this.deal();
    this.compute(0);
    return true;
  }
  leave() {
    const { s } = this;
    if (!s.stop || s.choice || s.over) return false;
    s.stop = null;
    // A train that has grown a third floor since the points were set cannot take a low bridge.
    const row = this.map[s.leg + 1];
    if (!this.canEnter(row[this.next[s.points]])) s.points = this.next.findIndex(k => this.canEnter(row[k]));
    this.enter(s.leg + 1, this.next[s.points]);
    return true;
  }
  finish(how) {
    this.s.over = how;
    this.s.stop = this.s.choice = null;
    this.events.push({ type: 'over', how });
  }
  get score() {
    const { s } = this;
    const happy = this.list.filter(l => l.happy).length, plants = happy + this.list.filter(l => l.room.plant).length - happy + s.pots.length;
    return { people: s.people.length, plants, happy, rooms: this.list.length, total: s.people.length * 12 + plants * 5 + happy * 8 + this.list.length * 2 + s.delay * 5 };
  }
}

// ---- saved journeys ----
// Returns a Sim, or null if the data makes no sense. Everything in it is checked, as it may come from another version or be damaged.
function revive(data) {
  try {
    if (data?.v !== 1 || !ENGINES[data.engine] || data.over) return null;
    const s = JSON.parse(JSON.stringify(data));
    const int = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
    const num = (v, low, high) => Number.isFinite(v) && v >= low && v <= high;
    const all = (list, ok, most = 400) => Array.isArray(list) && list.length <= most && list.every(ok);
    const room = r => r === null || (!!ROOMS[r.id] && (r.plant === null || (r.id === 'planter' && !!PLANT[r.plant])) && typeof r.on === 'boolean' && typeof r.broken === 'boolean' && num(r.fit, 0, 60));
    const person = p => typeof p?.name === 'string' && p.name.length < 30 && !!TRADES[p.trade];
    const kinds = new Set([...Object.keys(LUMP), 'rock']);
    const fine = typeof s.seed === 'string' && s.seed.length < 60 && int(s.delay, 0, DELAYS.length - 1) && num(s.time, 0, 1e7) && int(s.rolls, 0, 1e6)
      && int(s.leg, 0, LEGS - 1) && int(s.node, 0, 2) && int(s.points, 0, 2) && num(s.dist, 0, LEG) && num(s.speed, 0, 40) && int(s.notch, 0, NOTCHES.length - 1)
      && num(s.eve, -NIGHT - 10, NIGHT) && GOODS.every(k => num(s[k], 0, 1e4))
      && all(s.cars, car => Array.isArray(car) && car.length === FLOORS && car.every(row => Array.isArray(row) && row.length === COLS && row.every(room)), CARS) && s.cars.length > 0
      && all(s.path, k => int(k, 0, 2), LEGS) && s.path.length === s.leg && all(s.people, person) && all(s.pots, id => !!PLANT[id]) && all(s.met, id => !!PLANT[id]) && all(s.known, id => !!ROOMS[id]) && all(s.seen, id => !!EVENT[id])
      && Object.keys(FITTINGS).every(k => int(s.fittings?.[k], 0, FITTINGS[k].cost.length)) && int(s.pages, 0, 1000) && int(s.serial, 0, 1e6)
      && all(s.items, i => int(i.n, 0, 1e6) && kinds.has(i.kind) && num(i.x, 0, LEG) && int(i.z, 0, 3) && int(i.look, 0, 2) && (i.kind !== 'rock' || int(i.hp, 0, 9)))
      && num(s.second, -1e4, 60) && num(s.strain, 0, 200) && (s.mending === undefined || num(s.mending, 0, 100))
      && ['grabs', 'built', 'rocks', 'stops'].every(k => int(s.tally?.[k], 0, 1e6))
      && (s.arm === null || (int(s.arm.n, 0, 1e6) && num(s.arm.left, -1, 60) && num(s.arm.time, 0, 60)))
      && (s.stop === null || (!!EVENT[s.stop?.id] && (s.stop.done === null || (typeof s.stop.done.then === 'string' && typeof s.stop.done.gave === 'object'))))
      && (s.choice === null || (!!s.stop && ['person', 'plant', 'print'].every(k => int(s.choice[k], 0, 9)) && { print: id => !!ROOMS[id], plant: id => !!PLANT[id], person }[s.choice.kind] && all(s.choice.list, { print: id => !!ROOMS[id], plant: id => !!PLANT[id], person }[s.choice.kind], 6)));
    const map = fine && makeMap(s.seed);
    if (!fine || !map[s.leg][s.node]) return null;
    const sim = new Sim({}, s);
    if (!s.cars.every((_, c) => sim.sound(c)) || !(s.points < Math.max(1, sim.next.length))) return null;
    return sim;
  } catch {
    return null;
  }
}
