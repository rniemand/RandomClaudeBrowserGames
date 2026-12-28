// Undertow: rules and balance. No drawing and no browser features, so Node can play it too.
// A dive is plain data in `Game.s`, which is also what gets saved.

const ZONES = [
  { name: 'The Shelf', from: 0, to: 200, breath: 2, text: 'Green water, and light enough to read by.' },
  { name: 'The Drop', from: 200, to: 1000, breath: 3, text: 'The seabed ends here. The last of the daylight goes with it.' },
  { name: 'The Trench', from: 1000, to: 6000, breath: 4, text: 'Nothing down here has ever seen the sun. Something is ringing.' },
];
const STOPS = 5; // to a zone, the last being its boss
const CREW_MAX = 7;
const BERTHS = 7; // most stations a boat can hold
const DICE_MAX = 10; // most dice on the table at once, counting copies

// Each crew member is a die. `perk` is what happens when that die is put to work.
const CREW = {
  deckhand: { name: 'Deckhand', faces: [1, 2, 3, 4, 5, 6], text: 'Rolls anything from 1 to 6.' },
  boy: { name: 'Cabin boy', faces: [1, 1, 2, 2, 3, 3], text: 'Rolls 1 to 3.' },
  stoker: { name: 'Stoker', faces: [3, 3, 4, 4, 5, 5], text: 'Rolls 3 to 5, never worse.' },
  gunner: { name: 'Gunner', faces: [1, 1, 5, 6, 6, 6], text: 'Rolls 5 or 6 mostly, and sometimes 1.' },
  purser: { name: 'Purser', faces: [2, 2, 4, 4, 6, 6], text: 'Always rolls even.' },
  bosun: { name: 'Bosun', faces: [1, 3, 3, 5, 5, 5], text: 'Always rolls odd.' },
  diver: { name: 'Diver', faces: [1, 1, 2, 2, 3, 3], perk: 'air', text: 'Rolls 1 to 3. Gives 2 air when put to work.' },
  welder: { name: 'Welder', faces: [1, 2, 3, 4, 5, 6], perk: 'block', text: 'Rolls 1 to 6. Braces 2 when put to work.' },
};
const TRAINED = ['stoker', 'gunner', 'purser', 'bosun', 'diver', 'welder'];

// Stations. `base` and `up` hold the numbers before and after an overhaul.
// `need` limits which dice fit. `does(g, v, p)` runs it. `says(v, p)` is the result for a die, shown before it is placed.
const damage = (v, p) => `${v * (p.times ?? 1) + (p.add ?? 0)} damage`;
const STATIONS = {
  harpoon: {
    name: 'Harpoon', kind: 'weapon', base: { uses: 2, add: 0 }, up: { uses: 2, add: 3 },
    text: p => `Damage equal to the die${p.add ? `, plus ${p.add}` : ''}.`,
    says: damage, does: (g, v, p) => g.hit(v + p.add),
  },
  torpedo: {
    name: 'Torpedo', kind: 'weapon', base: { uses: 1, min: 5, add: 9 }, up: { uses: 1, min: 4, add: 13 },
    text: p => `Damage equal to the die, plus ${p.add}.`,
    says: damage, does: (g, v, p) => g.hit(v + p.add),
  },
  charges: {
    name: 'Depth charge', kind: 'weapon', base: { uses: 1, add: 3 }, up: { uses: 1, add: 7 },
    text: p => `Damage to everything, equal to the die plus ${p.add}.`,
    says: (v, p) => `${v + p.add} to all`, does: (g, v, p) => g.hitAll(v + p.add),
  },
  drill: {
    name: 'Drill', kind: 'weapon', base: { uses: 1, max: 3, times: 2, breach: 2 }, up: { uses: 2, max: 3, times: 2, breach: 2 },
    text: p => `Damage of twice the die, and ${p.breach} bleed.`,
    says: damage, does: (g, v, p) => g.hit(v * p.times, { breach: p.breach }),
  },
  rivets: {
    name: 'Rivet gun', kind: 'weapon', base: { uses: 3, max: 2, flat: 5 }, up: { uses: 3, max: 3, flat: 7 },
    text: p => `${p.flat} damage, whatever the die.`,
    says: (v, p) => `${p.flat} damage`, does: (g, v, p) => g.hit(p.flat),
  },
  twin: {
    name: 'Twin tubes', kind: 'weapon', base: { uses: 1, pair: true, add: 8 }, up: { uses: 1, pair: true, add: 16 },
    text: p => `Damage equal to both dice, plus ${p.add}.`,
    says: (v, p) => `${v * 2 + p.add} damage`, does: (g, v, p) => g.hit(v * 2 + p.add),
  },
  coil: {
    name: 'Shock coil', kind: 'weapon', base: { uses: 1, even: true, add: 0, daze: 3 }, up: { uses: 1, even: true, add: 4, daze: 6 },
    text: p => `Damage equal to the die${p.add ? ` plus ${p.add}` : ''}. Its next attack is ${p.daze} weaker.`,
    says: damage, does: (g, v, p) => g.hit(v + p.add, { daze: p.daze }),
  },
  cannon: {
    name: 'Steam cannon', kind: 'weapon', base: { uses: 3, fill: 12, flat: 24 }, up: { uses: 3, fill: 10, flat: 32 },
    text: p => `Adds up dice, even between turns. At ${p.fill}, fires for ${p.flat}.`,
    says: (v, p, g, m) => (m.sum + v >= p.fill ? `${p.flat} damage` : `${m.sum + v} of ${p.fill}`),
    does: (g, v, p, m) => {
      m.sum += v;
      if (m.sum < p.fill) return;
      m.sum = 0;
      g.hit(p.flat);
    },
  },
  valve: {
    name: 'Blast valve', kind: 'weapon', base: { uses: 1, add: 4, cost: 3 }, up: { uses: 2, add: 5, cost: 3 },
    text: p => `Uses ${p.cost} air. Damage equal to the die, plus ${p.add}.`,
    says: damage, does: (g, v, p) => { g.breathe(-p.cost); g.hit(v + p.add); },
  },
  hooks: {
    name: 'Trawl hooks', kind: 'weapon', base: { uses: 1, odd: true, add: 2 }, up: { uses: 1, odd: true, add: 5 },
    text: p => `Bleed equal to the die plus ${p.add}. It ignores shells and guards.`,
    says: (v, p) => `${v + p.add} bleed`, does: (g, v, p) => g.bleed(v + p.add),
  },
  plating: {
    name: 'Plating', kind: 'guard', base: { uses: 2, add: 0 }, up: { uses: 2, add: 2 },
    text: p => `Brace equal to the die${p.add ? `, plus ${p.add}` : ''}.`,
    says: (v, p) => `${v + p.add} brace`, does: (g, v, p) => g.brace(v + p.add),
  },
  bulkhead: {
    name: 'Bulkhead', kind: 'guard', base: { uses: 1, min: 4, add: 5 }, up: { uses: 1, min: 3, add: 9 },
    text: p => `Brace equal to the die, plus ${p.add}.`,
    says: (v, p) => `${v + p.add} brace`, does: (g, v, p) => g.brace(v + p.add),
  },
  spikes: {
    name: 'Spiked hull', kind: 'guard', base: { uses: 1, add: 1, thorns: 3 }, up: { uses: 1, add: 4, thorns: 5 },
    text: p => `Brace equal to the die plus ${p.add}. Attackers take ${p.thorns} a hit.`,
    says: (v, p) => `${v + p.add} brace`, does: (g, v, p) => { g.brace(v + p.add); g.s.fight.thorns += p.thorns; },
  },
  decoy: {
    name: 'Decoy', kind: 'guard', base: { uses: 1, max: 2, n: 1 }, up: { uses: 1, max: 4, n: 1 },
    text: () => 'The next hit on the boat misses.',
    says: () => '1 miss', does: (g, v, p) => { g.s.fight.decoys += p.n; g.tell('decoy'); },
  },
  welding: {
    name: 'Welding kit', kind: 'guard', base: { uses: 1, min: 5, mend: 3 }, up: { uses: 1, min: 4, mend: 6 },
    text: p => `Mend ${p.mend} hull and stop all leaks.`,
    says: (v, p) => `Mend ${p.mend}`, does: (g, v, p) => { g.s.fight.flood = 0; g.mend(p.mend); },
  },
  pump: {
    name: 'Air pump', kind: 'air', base: { uses: 1, add: 1 }, up: { uses: 1, add: 4 },
    text: p => `Air equal to the die, plus ${p.add}.`,
    says: (v, p) => `${v + p.add} air`, does: (g, v, p) => g.breathe(v + p.add),
  },
  scrubber: {
    name: 'Scrubber', kind: 'air', base: { uses: 1, max: 2, flat: 5, block: 3 }, up: { uses: 2, max: 2, flat: 5, block: 4 },
    text: p => `${p.flat} air and ${p.block} brace, whatever the die.`,
    says: (v, p) => `${p.flat} air`, does: (g, v, p) => { g.breathe(p.flat); g.brace(p.block); },
  },
  gearbox: {
    name: 'Gearbox', kind: 'tool', base: { uses: 1 }, up: { uses: 3 },
    text: () => 'Turns a die over, so a 1 becomes a 6. You keep the die.',
    says: v => `Becomes ${7 - v}`, does: (g, v, p, m, die) => { die.v = 7 - v; die.st = 'ready'; },
  },
  winch: {
    name: 'Winch', kind: 'tool', base: { uses: 2, max: 5 }, up: { uses: 4, max: 5 },
    text: () => 'Adds 1 to a die. You keep the die.',
    says: v => `Becomes ${v + 1}`, does: (g, v, p, m, die) => { die.v = v + 1; die.st = 'ready'; },
  },
  saw: {
    name: 'Hacksaw', kind: 'tool', base: { uses: 1, min: 2, add: 0 }, up: { uses: 1, min: 2, add: 1 },
    text: p => `Cuts a die into two that add up to it${p.add ? ', plus 1 each' : ''}.`,
    says: (v, p) => `${Math.ceil(v / 2) + p.add} and ${Math.floor(v / 2) + p.add}`,
    does: (g, v, p, m, die) => {
      die.v = Math.ceil(v / 2) + p.add;
      die.st = 'ready';
      g.copyDie(die, Math.floor(v / 2) + p.add);
    },
  },
  echo: {
    name: 'Echo sounder', kind: 'tool', base: { uses: 1, max: 3 }, up: { uses: 1, max: 5 },
    text: () => 'Copies a die for this turn. You keep both.',
    says: v => `Another ${v}`, does: (g, v, p, m, die) => { die.st = 'ready'; g.copyDie(die, v); },
  },
};

const CHARMS = {
  whistle: { name: 'Brass whistle', text: 'One more reroll every turn.' },
  canary: { name: 'Canary', text: 'The crew uses 1 less air every turn.' },
  flask: { name: 'Tea flask', text: 'An extra Deckhand die on the first turn of every fight.' },
  tar: { name: 'Pot of tar', text: 'Mend 3 hull after every fight.' },
  bung: { name: 'Rubber bung', text: 'Leaks stop at the end of the turn they start.' },
  fenders: { name: 'Rope fenders', text: 'Start every fight with 8 brace.' },
  lamp: { name: 'Signal lamp', text: 'Your first hit in every fight does 8 more damage.' },
  chart: { name: 'Old chart', text: 'One more thing to choose from after every fight.' },
  sixpence: { name: 'Bent sixpence', text: 'A die that rolls 1 counts as 2.' },
  cork: { name: 'Cork vest', text: 'Once in a dive, survive what would have sunk you with 10 hull.' },
  tank: { name: 'Spare tank', text: '10 more air capacity, filled at once.' },
  knife: { name: 'Gutting knife', text: 'Everything you meet starts with 4 bleed.' },
  cat: { name: "Ship's cat", text: 'Each die left idle at the end of a turn braces 3.' },
  ballast: { name: 'Ballast stones', text: 'Up to 6 unused brace is kept for the next turn.' },
  gramophone: { name: 'Gramophone', text: 'An extra Deckhand die on every third turn.' },
  whetstone: { name: 'Whetstone', text: 'Every hit does 1 more damage.' },
};

// What a creature will do: each entry of `turns` is one turn, repeated in order.
// hit n (x times), guard n, foul n dice, leak n, choke n air, heal n, rage n more damage a hit, ink n fewer rerolls
const FOES = {
  gaper: { name: 'Gaper', zone: 0, hp: 35, turns: [{ hit: 5 }, { hit: 14 }] },
  needle: { name: 'Needlefish', zone: 0, hp: 13, turns: [{ hit: 4 }, { hit: 5 }, { hit: 3, x: 2 }] },
  weed: { name: 'Weed puppet', zone: 0, hp: 30, turns: [{ foul: 1, hit: 4 }, { hit: 9 }] },
  parson: { name: 'Parson crab', zone: 0, hp: 26, shell: 1, turns: [{ guard: 6, hit: 4 }, { hit: 10 }] },
  boilerback: { name: 'Boilerback', zone: 0, boss: true, hp: 81, shell: 1, turns: [{ hit: 9 }, { guard: 9, hit: 5 }, { hit: 6, x: 2, leak: 1 }, { hit: 16 }] },
  lantern: { name: 'Lantern jack', zone: 1, hp: 68, turns: [{ choke: 3, hit: 7 }, { hit: 20 }] },
  vesper: { name: 'Vesper squid', zone: 1, hp: 55, turns: [{ ink: 1, hit: 10 }, { hit: 6, x: 3 }] },
  jelly: { name: 'Bell jelly', zone: 1, hp: 27, sting: 1, turns: [{ hit: 5, choke: 1 }, { hit: 7 }] },
  gulper: { name: 'Gulper', zone: 1, hp: 60, turns: [{ hit: 11 }, { hit: 10, heal: 8 }, { rage: 2, hit: 8 }] },
  widow: { name: 'The Widow of Wires', zone: 1, boss: true, hp: 166, turns: [{ foul: 2, hit: 11 }, { hit: 5, x: 4 }, { guard: 14, choke: 3, hit: 7 }, { hit: 25 }] },
  glass: { name: 'Glass shark', zone: 2, hp: 106, turns: [{ hit: 15 }, { hit: 14, x: 2 }, { rage: 3, hit: 13 }] },
  choir: { name: 'Choir worm', zone: 2, hp: 44, turns: [{ rage: 1, hit: 6 }, { hit: 10 }, { heal: 8, hit: 8 }] },
  suit: { name: 'Empty suit', zone: 2, hp: 83, shell: 2, turns: [{ leak: 3, hit: 10 }, { foul: 1, hit: 17 }, { hit: 26 }] },
  isopod: { name: 'Grave louse', zone: 2, hp: 51, shell: 3, turns: [{ guard: 10, hit: 8 }, { hit: 14 }] },
  toller: { name: 'The Toller', zone: 2, boss: true, hp: 276, turns: [{ hit: 17 }, { ink: 1, foul: 1, hit: 6, x: 3 }, { choke: 5, guard: 18, hit: 11 }, { leak: 3, hit: 10, x: 2 }, { rage: 3, hit: 32 }] },
};
const FIGHTS = [
  { easy: [['gaper'], ['needle', 'needle'], ['weed'], ['parson']], hard: [['needle', 'needle', 'needle'], ['parson', 'needle'], ['weed', 'needle']] },
  { easy: [['lantern'], ['vesper'], ['jelly', 'jelly'], ['gulper']], hard: [['jelly', 'vesper'], ['jelly', 'jelly', 'jelly'], ['gulper', 'jelly']] },
  { easy: [['glass'], ['choir', 'choir'], ['suit'], ['isopod', 'isopod']], hard: [['choir', 'choir', 'choir'], ['suit', 'choir'], ['isopod', 'glass']] },
];
const BOSSES = ['boilerback', 'widow', 'toller'];

const BOATS = {
  dogfish: { name: 'Dogfish', hull: 48, air: 26, crew: ['deckhand', 'deckhand', 'deckhand', 'deckhand'], stations: ['harpoon', 'plating', 'pump'], text: 'Four Deckhands and a harpoon. Honest, and hard to sink.' },
  cuttle: { name: 'Cuttle', hull: 38, air: 24, crew: ['boy', 'boy', 'boy', 'deckhand', 'deckhand'], stations: ['drill', 'rivets', 'plating', 'pump'], unlock: 0, text: 'Five small crew, three of them Cabin boys. Her tools like low numbers.' },
  marigold: { name: 'Marigold', hull: 30, air: 28, crew: ['purser', 'deckhand', 'deckhand', 'deckhand'], stations: ['valve', 'coil', 'plating', 'pump'], unlock: 1, text: 'Big tanks and a thin hull. She burns her own air to fight.' },
};
// Each rank keeps the ones before it.
const RANKS = [
  'The plain dive.',
  'Creatures have 10% more health.',
  'Air pockets and beaten bosses mend less.',
  'Creatures hit 10% harder.',
  'The crew uses 1 more air a turn from the Drop down.',
  'Bosses have 20% more health.',
];

const own = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
const stationNumbers = m => STATIONS[m.id][m.up ? 'up' : 'base'];
// What dice a station takes, in words.
function needText(p) {
  if (p.pair) return 'Two the same';
  if (p.even) return 'Even';
  if (p.odd) return 'Odd';
  if (p.min) return p.min === 6 ? 'Only 6' : `${p.min} or more`;
  if (p.max) return `${p.max} or less`;
  return 'Any die';
}
function fits(p, v) {
  return !(p.min > v || p.max < v || (p.even && v % 2) || (p.odd && v % 2 === 0));
}

class Game {
  constructor(state) {
    this.s = state;
    this.events = [];
  }
  static start(boat = 'dogfish', rank = 0, seed = Math.floor(Math.random() * 2 ** 32)) {
    const b = BOATS[boat];
    const game = new Game({
      version: 1, boat, rank, rng: seed | 0, zone: 0, stop: 0, phase: 'choose',
      hull: b.hull, maxHull: b.hull, air: b.air, maxAir: b.air,
      crew: [...b.crew], stations: b.stations.map(id => ({ id, up: false })), charms: [], corked: false,
      ways: [], offers: [], fight: null, last: [],
      stats: { fights: 0, turns: 0, damage: 0, best: 0 },
    });
    game.chart();
    return game;
  }

  // ---------------------------------------------------------------- chance

  random() {
    this.s.rng = (this.s.rng + 0x6d2b79f5) | 0;
    let t = this.s.rng;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }
  // Takes one out of a list.
  draw(list) {
    return list.splice(Math.floor(this.random() * list.length), 1)[0];
  }
  has(charm) {
    return this.s.charms.includes(charm);
  }
  // Every event carries the numbers as they stood, so the screen can play a turn back step by step.
  tell(type, more) {
    const { hull, maxHull, air, maxAir, fight } = this.s;
    this.events.push({
      type, ...more,
      now: {
        hull, maxHull, air, maxAir,
        block: fight?.block ?? 0, flood: fight?.flood ?? 0, decoys: fight?.decoys ?? 0,
        foes: fight ? fight.foes.map(({ hp, block, breach, daze, pow }) => ({ hp, block, breach, daze, pow })) : [],
      },
    });
  }

  // ---------------------------------------------------------------- the way down

  get depth() {
    const { zone, stop } = this.s;
    const { from, to } = ZONES[zone];
    return Math.round((from + ((to - from) * Math.min(stop + 1, STOPS)) / STOPS) / 10) * 10;
  }
  // Air used each turn.
  get breath() {
    const { zone, rank } = this.s;
    return Math.max(1, ZONES[zone].breath + (rank >= 4 && zone ? 1 : 0) - (this.has('canary') ? 1 : 0));
  }
  // Two ways on from here. The last stop of a zone is always its boss, and the one before always has an air pocket.
  chart() {
    const { zone, stop } = this.s;
    this.s.phase = 'choose';
    if (stop === STOPS - 1) {
      this.s.ways = [{ k: 'boss', foes: [BOSSES[zone]] }];
      return;
    }
    // Nothing met on the last stop is offered straight away again.
    const easy = FIGHTS[zone].easy.filter(f => f.join() !== this.s.last.join());
    const fight = () => ({ k: 'fight', foes: this.draw(easy) });
    const hard = () => ({ k: 'hard', foes: this.pick(FIGHTS[zone].hard) });
    if (stop === 0) this.s.ways = [fight(), fight()];
    else if (stop === STOPS - 2) this.s.ways = [{ k: 'pocket' }, this.random() < 0.6 ? hard() : fight()];
    else this.s.ways = [fight(), this.random() < 0.55 ? hard() : { k: 'wreck', cost: this.wreckCost }];
  }
  get wreckCost() {
    return 6 + this.s.zone * 2;
  }
  go(i) {
    const way = this.s.ways[i];
    if (this.s.phase !== 'choose' || !way) return false;
    this.s.ways = [];
    if (way.foes) this.startFight(way);
    else if (way.k === 'pocket') {
      this.s.air = this.s.maxAir;
      const items = [{ k: 'mend', n: this.mendAt(0.4) }, ...this.overhauls(2)];
      while (items.length < 3) items.push(items.length === 1 ? { k: 'hull', n: 8 } : { k: 'tank', n: 5 });
      this.offer('An air pocket', 'The tanks are full again. There is time for one job.', items);
      this.tell('pocket');
    } else {
      this.s.air = Math.max(0, this.s.air - way.cost);
      this.offer('A wreck', 'There is room in the pockets for one thing.', this.charms(3));
      this.tell('wreck');
    }
    return true;
  }
  mendAt(share) {
    return Math.round(this.s.maxHull * share * (this.s.rank >= 2 ? 0.7 : 1));
  }
  offer(title, text, items) {
    this.s.offers.push({ title, text, items });
    this.s.phase = 'offer';
  }
  onward() {
    this.s.fight = null;
    if (this.s.stop === STOPS - 1) {
      this.s.zone++;
      this.s.stop = 0;
      this.s.last = [];
      this.tell('zone');
    } else this.s.stop++;
    this.chart();
  }

  // ---------------------------------------------------------------- things to choose

  overhauls(n) {
    const left = this.s.stations.filter(m => !m.up).map(m => ({ k: 'overhaul', id: m.id }));
    const items = [];
    while (items.length < n && left.length) items.push(this.draw(left));
    return items;
  }
  charms(n) {
    const left = Object.keys(CHARMS).filter(id => !this.has(id));
    const items = [];
    while (items.length < n && left.length) items.push({ k: 'charm', id: this.draw(left) });
    return items;
  }
  training() {
    // The plainest hands are trained first.
    const from = ['boy', 'deckhand'].find(id => this.s.crew.includes(id));
    return from ? { k: 'train', from, id: this.pick(TRAINED) } : null;
  }
  finds() {
    const items = [];
    const fresh = Object.keys(STATIONS).filter(id => !this.s.stations.some(m => m.id === id));
    const add = item => { if (item && !items.some(o => o.k === item.k && o.id === item.id)) items.push(item); };
    add({ k: 'station', id: this.draw(fresh) });
    add((this.random() < 0.65 && this.overhauls(1)[0]) || this.training() || { k: 'hull', n: 6 });
    const wanted = 3 + (this.has('chart') ? 1 : 0);
    for (let tries = 0; items.length < wanted && tries < 40; tries++) {
      const roll = this.random();
      if (roll < 0.35 && fresh.length) add({ k: 'station', id: this.draw(fresh) });
      else if (roll < 0.55) add(this.overhauls(1)[0]);
      else if (roll < 0.72) add(this.training());
      else if (roll < 0.8) add(this.s.crew.length < CREW_MAX && { k: 'join', id: 'deckhand' });
      else if (roll < 0.91) add({ k: 'hull', n: 6 });
      else add({ k: 'tank', n: 6 });
    }
    return items;
  }
  // `swap` is the station to take out when every berth is full.
  take(i, swap) {
    const offer = this.s.offers[0];
    const item = offer?.items[i];
    if (this.s.phase !== 'offer' || !item) return false;
    const { stations, crew, charms } = this.s;
    if (item.k === 'station') {
      const fresh = { id: item.id, up: false };
      if (stations.length < BERTHS) stations.push(fresh);
      else {
        const at = stations.findIndex(m => m.id === swap);
        if (at < 0) return false;
        stations[at] = fresh;
      }
    } else if (item.k === 'overhaul') stations.find(m => m.id === item.id).up = true;
    else if (item.k === 'train') crew[crew.indexOf(item.from)] = item.id;
    else if (item.k === 'join') crew.push(item.id);
    else if (item.k === 'mend') this.mend(item.n);
    else if (item.k === 'hull') { this.s.maxHull += item.n; this.mend(item.n); }
    else if (item.k === 'tank') { this.s.maxAir += item.n; this.breathe(item.n); }
    else if (item.k === 'charm') {
      charms.push(item.id);
      if (item.id === 'tank') { this.s.maxAir += 10; this.breathe(10); }
    }
    this.tell('took', { item });
    this.closeOffer();
    return true;
  }
  skip() {
    if (this.s.phase !== 'offer') return false;
    this.closeOffer();
    return true;
  }
  closeOffer() {
    this.s.offers.shift();
    if (!this.s.offers.length) this.onward();
  }

  // ---------------------------------------------------------------- fighting

  startFight(way) {
    const { zone, stop, rank, stations } = this.s;
    const grow = (1 + stop * 0.05) * (rank >= 1 ? 1.1 : 1);
    this.s.last = way.foes;
    this.s.phase = 'fight';
    this.s.stats.fights++;
    this.s.fight = {
      k: way.k, turn: 0, block: 0, flood: 0, decoys: 0, thorns: 0, fouls: 0, ink: 0, rerolls: 0, struck: false, target: 0, dice: [],
      foes: way.foes.map((id, i) => {
        const hp = Math.round(FOES[id].hp * (way.k === 'boss' ? (rank >= 1 ? 1.1 : 1) * (rank >= 5 ? 1.2 : 1) : grow));
        // Creatures of the same kind start at different points in their routine.
        return { id, hp, max: hp, block: 0, breach: this.has('knife') ? 4 : 0, daze: 0, pow: 0, step: i % FOES[id].turns.length };
      }),
    };
    for (const m of stations) m.sum = 0;
    this.tell('fight');
    this.startTurn();
    if (this.has('fenders')) this.brace(8);
  }
  startTurn() {
    const { fight: f, crew, stations } = this.s;
    f.turn++;
    this.s.stats.turns++;
    f.block = this.has('ballast') ? Math.min(6, f.block) : 0;
    f.thorns = 0;
    f.rerolls = Math.max(0, 1 + (this.has('whistle') ? 1 : 0) - f.ink);
    f.ink = 0;
    for (const m of stations) { m.left = stationNumbers(m).uses; m.held = null; m.sum ??= 0; }
    const hands = [...crew];
    if (this.has('flask') && f.turn === 1) hands.push('deckhand');
    if (this.has('gramophone') && f.turn % 3 === 0) hands.push('deckhand');
    f.dice = hands.map(t => ({ t, face: 0, v: 1, st: 'ready' }));
    for (const die of f.dice) this.roll(die);
    const free = f.dice.map((_, i) => i);
    for (; f.fouls > 0 && free.length > 1; f.fouls--) f.dice[this.draw(free)].st = 'foul';
    f.fouls = 0;
    this.tell('turn', { turn: f.turn });
  }
  roll(die) {
    die.face = Math.floor(this.random() * 6);
    die.v = CREW[die.t].faces[die.face];
    if (die.v === 1 && this.has('sixpence')) die.v = 2;
  }
  // Rolls every die not yet used, and cuts loose any that are tangled.
  canReroll() {
    const f = this.s.fight;
    return this.s.phase === 'fight' && f.rerolls > 0 && f.dice.some(d => d.st === 'ready' || d.st === 'foul');
  }
  reroll() {
    if (!this.canReroll()) return false;
    const f = this.s.fight;
    f.rerolls--;
    for (const die of f.dice) if (die.st === 'ready' || die.st === 'foul') { die.st = 'ready'; this.roll(die); }
    this.tell('reroll');
    return true;
  }
  copyDie(die, v) {
    const { dice } = this.s.fight;
    if (v > 0 && dice.length < DICE_MAX) dice.push({ t: die.t, face: die.face, v, st: 'ready', extra: true });
  }
  canPlace(d, m) {
    if (this.s.phase !== 'fight') return false;
    const die = this.s.fight.dice[d];
    const station = this.s.stations[m];
    if (!die || !station || die.st !== 'ready' || station.left < 1) return false;
    const p = stationNumbers(station);
    if (station.held !== null) return this.s.fight.dice[station.held].v === die.v;
    if ((station.id === 'saw' || station.id === 'echo') && this.s.fight.dice.length >= DICE_MAX) return false;
    return fits(p, die.v);
  }
  place(d, m) {
    if (!this.canPlace(d, m)) return false;
    const { dice } = this.s.fight;
    const die = dice[d];
    const station = this.s.stations[m];
    const p = stationNumbers(station);
    if (p.pair && station.held === null) {
      station.held = d;
      die.st = 'held';
      this.tell('held', { station: m });
      return true;
    }
    die.st = 'used';
    const hands = [die];
    if (p.pair) { dice[station.held].st = 'used'; hands.push(dice[station.held]); station.held = null; }
    station.left--;
    this.tell('station', { station: m, id: station.id });
    STATIONS[station.id].does(this, die.v, p, station, die);
    // Tools hand the die back, so nobody has been put to work yet.
    for (const hand of hands) {
      if (hand.st !== 'used' || this.s.phase !== 'fight') continue;
      if (CREW[hand.t].perk === 'air') this.breathe(2);
      if (CREW[hand.t].perk === 'block') this.brace(2);
    }
    return true;
  }
  // Takes back the first of a pair.
  release(m) {
    const station = this.s.stations[m];
    if (this.s.phase !== 'fight' || !station || station.held === null) return false;
    this.s.fight.dice[station.held].st = 'ready';
    station.held = null;
    return true;
  }
  aim(i) {
    const f = this.s.fight;
    if (this.s.phase !== 'fight' || !(f.foes[i]?.hp > 0)) return false;
    f.target = i;
    return true;
  }

  hit(n, more) {
    this.strike(this.s.fight.target, n, more);
    this.settle();
  }
  hitAll(n) {
    this.s.fight.foes.forEach((foe, i) => { if (foe.hp > 0) this.strike(i, n); });
    this.settle();
  }
  strike(i, n, { breach = 0, daze = 0 } = {}) {
    const f = this.s.fight;
    const foe = f.foes[i];
    const kind = FOES[foe.id];
    if (!f.struck && this.has('lamp')) n += 8;
    f.struck = true;
    if (this.has('whetstone')) n++;
    n = Math.max(0, n - (kind.shell ?? 0));
    const stopped = Math.min(foe.block, n);
    foe.block -= stopped;
    const done = Math.min(foe.hp, n - stopped);
    foe.hp -= done;
    foe.breach += breach;
    foe.daze += daze;
    this.count(n - stopped, done);
    this.tell('hit', { foe: i, n: n - stopped, stopped });
    if (kind.sting && this.s.phase === 'fight') this.hurt(kind.sting, { from: i, soft: true });
    if (foe.hp <= 0) this.tell('dead', { foe: i });
  }
  count(best, done) {
    this.s.stats.damage += done;
    this.s.stats.best = Math.max(this.s.stats.best, best);
  }
  bleed(n) {
    const f = this.s.fight;
    f.foes[f.target].breach += n;
    this.tell('bleed', { foe: f.target, n });
  }
  // After damage: moves the aim off anything dead, and ends the fight if nothing is left.
  settle() {
    const f = this.s.fight;
    if (this.s.phase !== 'fight') return;
    if (f.foes[f.target].hp > 0) return;
    const next = f.foes.findIndex(foe => foe.hp > 0);
    if (next >= 0) f.target = next;
    else this.winFight();
  }
  brace(n) {
    this.s.fight.block += n;
    this.tell('brace', { n });
  }
  mend(n) {
    const before = this.s.hull;
    this.s.hull = Math.min(this.s.maxHull, before + n);
    this.tell('mend', { n: this.s.hull - before });
  }
  breathe(n) {
    const before = this.s.air;
    this.s.air = Math.max(0, Math.min(this.s.maxAir, before + n));
    this.tell('air', { n: this.s.air - before });
  }
  // `soft` harm goes round the brace: leaks, stings and empty tanks.
  hurt(n, { from = -1, soft = false, why = 'hit' } = {}) {
    const f = this.s.fight;
    let stopped = 0;
    if (!soft) {
      if (f.decoys > 0) {
        f.decoys--;
        this.tell('miss', { from });
        return;
      }
      stopped = Math.min(f.block, n);
      f.block -= stopped;
    }
    this.s.hull = Math.max(0, this.s.hull - (n - stopped));
    this.tell('hurt', { n: n - stopped, stopped, from, soft, why });
    if (this.s.hull > 0) return;
    if (this.has('cork') && !this.s.corked) {
      this.s.corked = true;
      this.s.hull = 10;
      this.tell('cork');
      return;
    }
    this.s.phase = 'lost';
    this.tell('lost', { why });
  }

  // What a creature is about to do, with rage, rank and shock counted in.
  intent(foe) {
    const plan = FOES[foe.id].turns[foe.step];
    const harder = this.s.rank >= 3 ? 1.1 : 1;
    const hits = [];
    let daze = foe.daze;
    for (let i = 0; plan.hit && i < (plan.x ?? 1); i++) {
      const full = Math.round(plan.hit * harder) + foe.pow;
      const less = Math.min(full, daze);
      daze -= less;
      hits.push(full - less);
    }
    return { ...plan, hits };
  }
  // Hull that would be lost if the turn ended now.
  incoming() {
    const f = this.s.fight;
    let { block, decoys } = f;
    let lost = 0;
    for (const foe of f.foes) {
      if (foe.hp <= 0 || foe.breach >= foe.hp) continue;
      for (const n of this.intent(foe).hits) {
        if (n && decoys > 0) { decoys--; continue; }
        const stopped = Math.min(block, n);
        block -= stopped;
        lost += n - stopped;
      }
      const { leak = 0 } = this.intent(foe);
      if (leak) lost += leak;
    }
    return lost + f.flood + (this.s.air < this.breath ? this.choking : 0);
  }
  // Hull lost each turn the tanks cannot supply.
  get choking() {
    return 4 + this.s.zone * 3;
  }

  endTurn() {
    if (this.s.phase !== 'fight') return false;
    const f = this.s.fight;
    for (let m = 0; m < this.s.stations.length; m++) this.release(m);
    const idle = f.dice.filter(d => d.st === 'ready' || d.st === 'foul').length;
    if (idle && this.has('cat')) this.brace(idle * 3);
    this.tell('theirs');
    f.foes.forEach((foe, i) => {
      if (foe.hp <= 0 || this.s.phase !== 'fight') return;
      foe.block = 0;
      if (foe.breach > 0) {
        const n = Math.min(foe.breach, foe.hp);
        foe.hp -= n;
        foe.breach--;
        this.count(n, n);
        this.tell('bled', { foe: i, n });
        if (foe.hp <= 0) { this.tell('dead', { foe: i }); return; }
      }
      this.act(foe, i);
    });
    this.settle();
    if (this.s.phase !== 'fight') return true;
    if (f.flood > 0) {
      this.hurt(f.flood, { soft: true, why: 'leak' });
      f.flood = this.has('bung') ? 0 : f.flood - 1;
      if (this.s.phase !== 'fight') return true;
    }
    if (this.s.air < this.breath) {
      this.s.air = 0;
      this.hurt(this.choking, { soft: true, why: 'air' });
      if (this.s.phase !== 'fight') return true;
    } else this.breathe(-this.breath);
    this.startTurn();
    return true;
  }
  act(foe, i) {
    const f = this.s.fight;
    const plan = this.intent(foe);
    this.tell('act', { foe: i });
    if (plan.hits.length) foe.daze = 0;
    if (plan.guard) foe.block += plan.guard;
    if (plan.heal) foe.hp = Math.min(foe.max, foe.hp + plan.heal);
    if (plan.rage) foe.pow += plan.rage;
    if (plan.foul) f.fouls += plan.foul;
    if (plan.ink) f.ink += plan.ink;
    if (plan.leak) f.flood += plan.leak;
    for (const k of ['guard', 'heal', 'rage', 'foul', 'ink', 'leak']) if (plan[k]) this.tell(k, { foe: i, n: plan[k] });
    if (plan.choke) this.breathe(-plan.choke);
    for (const n of plan.hits) {
      if (!n) continue;
      this.hurt(n, { from: i });
      if (this.s.phase !== 'fight') return;
      if (f.thorns) {
        const back = Math.min(foe.hp, f.thorns);
        foe.hp -= back;
        this.count(back, back);
        this.tell('hit', { foe: i, n: back, stopped: 0 });
        if (foe.hp <= 0) { this.tell('dead', { foe: i }); return; }
      }
    }
    foe.step = (foe.step + 1) % FOES[foe.id].turns.length;
  }

  winFight() {
    const { fight: f, zone } = this.s;
    this.s.phase = 'offer';
    f.block = f.flood = f.decoys = 0;
    this.tell('won');
    if (f.k === 'boss' && zone === ZONES.length - 1) {
      this.s.phase = 'home';
      this.tell('home');
      return;
    }
    if (this.has('tar')) this.mend(3);
    if (f.k === 'boss') {
      this.mend(this.mendAt(0.5));
      this.breathe(this.s.maxAir);
      if (this.s.crew.length < CREW_MAX) this.s.crew.push('deckhand');
    } else this.breathe(3 + zone);
    const joined = f.k === 'boss' ? ' A Deckhand has joined the crew, the hull is patched and the tanks are full.' : '';
    this.offer(f.k === 'boss' ? `${FOES[f.foes[0].id].name} is beaten` : 'Clear water', `Take one thing aboard.${joined}`, this.finds());
    if (f.k !== 'fight') this.offer('Something in its belly', 'Keep one.', this.charms(3));
  }

  // ---------------------------------------------------------------- saving

  save() {
    return JSON.parse(JSON.stringify(this.s));
  }
  // Returns null for anything that could not have come from a real dive.
  static load(data) {
    try {
      const s = JSON.parse(JSON.stringify(data));
      const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
      const need = ok => { if (!ok) throw new Error('bad save'); };
      need(s.version === 1 && own(BOATS, s.boat) && whole(s.rank, 0, RANKS.length - 1) && Number.isInteger(s.rng));
      need(whole(s.zone, 0, ZONES.length - 1) && whole(s.stop, 0, STOPS - 1) && ['choose', 'offer', 'fight'].includes(s.phase));
      need(whole(s.maxHull, 1, 999) && whole(s.hull, 1, s.maxHull) && whole(s.maxAir, 1, 999) && whole(s.air, 0, s.maxAir));
      need(s.crew.length && s.crew.length <= CREW_MAX && s.crew.every(id => own(CREW, id)));
      need(s.stations.length && s.stations.length <= BERTHS && s.stations.every(m => own(STATIONS, m.id) && typeof m.up === 'boolean'));
      need(new Set(s.stations.map(m => m.id)).size === s.stations.length);
      need(Array.isArray(s.charms) && s.charms.every(id => own(CHARMS, id)) && Array.isArray(s.last));
      need(['fights', 'turns', 'damage', 'best'].every(k => whole(s.stats[k], 0, 1e9)));
      const foes = list => Array.isArray(list) && list.length > 0 && list.length <= 3 && list.every(id => own(FOES, id));
      if (s.phase === 'choose') need(s.ways.length && s.ways.every(w => (w.foes ? foes(w.foes) : w.k === 'pocket' || (w.k === 'wreck' && whole(w.cost, 0, 99)))));
      if (s.phase === 'offer') need(s.offers.length && s.offers.every(o => Array.isArray(o.items) && o.items.every(item => describe(item) && (item.k !== 'overhaul' || s.stations.some(m => m.id === item.id)) && (item.k !== 'train' || s.crew.includes(item.from)))));
      if (s.phase === 'fight') {
        const f = s.fight;
        need(foes(f.foes.map(foe => foe.id)) && f.foes.some(foe => foe.hp > 0) && f.foes[f.target]?.hp > 0);
        for (const foe of f.foes) need(whole(foe.step, 0, FOES[foe.id].turns.length - 1) && ['hp', 'max', 'block', 'breach', 'daze', 'pow'].every(k => whole(foe[k], 0, 99999)));
        need(['turn', 'block', 'flood', 'decoys', 'thorns', 'fouls', 'ink', 'rerolls'].every(k => whole(f[k], 0, 99999)));
        need(f.dice.length && f.dice.length <= DICE_MAX && f.dice.every(d => own(CREW, d.t) && whole(d.face, 0, 5) && whole(d.v, 1, 6) && ['ready', 'used', 'held', 'foul'].includes(d.st)));
        need(s.stations.every(m => whole(m.left, 0, 9) && whole(m.sum, 0, 99) && (m.held === null || f.dice[m.held]?.st === 'held')));
      }
      return new Game(s);
    } catch {
      return null;
    }
  }
}

// The name, kind and explanation of something that can be chosen.
function describe(item) {
  const { k, id, n } = item;
  if (k === 'station') return { tag: 'New station', name: STATIONS[id].name, need: needText(STATIONS[id].base), text: STATIONS[id].text(STATIONS[id].base) };
  if (k === 'overhaul') {
    const { base, up } = STATIONS[id];
    const more = [];
    if (up.uses !== base.uses) more.push(`${up.uses} uses a turn, up from ${base.uses}.`);
    if (needText(up) !== needText(base)) more.push(`Takes ${needText(up).toLowerCase()}, was ${needText(base).toLowerCase()}.`);
    return { tag: 'Overhaul', name: `${STATIONS[id].name} +`, text: [STATIONS[id].text(up), ...more].join(' ') };
  }
  if (k === 'train') return { tag: 'Training', name: `${CREW[item.from].name} to ${CREW[id].name}`, text: CREW[id].text };
  if (k === 'join') return { tag: 'New crew', name: CREW[id].name, text: 'One more die to roll every turn.' };
  if (k === 'mend') return { tag: 'Repairs', name: `Mend ${n} hull`, text: 'Patch, caulk and paint over it.' };
  if (k === 'hull') return { tag: 'Refit', name: 'Thicker hull', text: `${n} more hull, now and for good.` };
  if (k === 'tank') return { tag: 'Refit', name: 'Bigger tanks', text: `${n} more air, now and for good.` };
  if (k === 'charm') return { tag: 'Keepsake', name: CHARMS[id].name, text: CHARMS[id].text };
  return null;
}
