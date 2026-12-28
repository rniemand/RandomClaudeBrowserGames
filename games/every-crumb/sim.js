// Every Crumb: rules and balance numbers. No drawing and no browser features, so tools/balance.mjs can play it.
// The surface is a flat map: x runs left to right, z towards the player. The nest is a grid seen from the front.

// ---------------------------------------------------------------- balance numbers

const COLS = 7;
const ROWS = 4;
const GATE = 3; // cell under the entrance
const QUEEN = COLS + 3; // the queen's own chamber, below the gate
const ROWS_AT = [2, 2, 3, 3, 4, 4, 4]; // rows of soil the colony can dig, by place
const HOLE = { x: 0, z: 9 }; // the way into the nest
const FIELD = { x: 13, back: -12, front: 7.6 };

// Food: n of them, size across, mass (a weight, shared out over the place), sugar (the rest is protein).
// guard: a creature that must be beaten before the food can be carried off.
const PLACES = [
  {
    name: 'The Doorstep', short: 'Doorstep', guest: 'Ladybird',
    foods: [
      { id: 'crumb', name: 'Breadcrumb', n: 20, size: 1, mass: 1, sugar: 0.6 },
      { id: 'sugar', name: 'Sugar lump', n: 6, size: 1.3, mass: 1.8, sugar: 1 },
      { id: 'seed', name: 'Sunflower seed', n: 9, size: 1.1, mass: 1.3, sugar: 0.25 },
      { id: 'fly', name: 'Dead fly', n: 6, size: 1.4, mass: 1.8, sugar: 0 },
      { id: 'raisin', name: 'Raisin', n: 5, size: 1.4, mass: 2.4, sugar: 0.9 },
      { id: 'biscuit', name: 'Half a biscuit', n: 1, size: 4.4, mass: 22, sugar: 0.6, guard: { id: 'woodlouse', name: 'Woodlouse', power: 1 } },
    ],
  },
  {
    name: 'The Picnic', short: 'Picnic', guest: 'Bumblebee',
    foods: [
      { id: 'berry', name: 'Strawberry', n: 12, size: 1.4, mass: 1, sugar: 0.95 },
      { id: 'cheese', name: 'Cheese', n: 6, size: 1.9, mass: 2, sugar: 0 },
      { id: 'egg', name: 'Boiled egg', n: 6, size: 1.7, mass: 1.7, sugar: 0.05 },
      { id: 'sandwich', name: 'Sandwich', n: 5, size: 2.5, mass: 3, sugar: 0.5 },
      { id: 'grape', name: 'Grapes', n: 5, size: 1.9, mass: 1.7, sugar: 1 },
      { id: 'pie', name: 'Pork pie', n: 1, size: 3.4, mass: 9, sugar: 0.2, guard: { id: 'wasp', name: 'Wasp', power: 0.55 } },
      { id: 'cake', name: 'Birthday cake', n: 1, size: 5, mass: 22, sugar: 0.75, guard: { id: 'spider', name: 'Spider', power: 1 } },
    ],
  },
  {
    name: 'The Garden', short: 'Garden', guest: 'Snail',
    foods: [
      { id: 'flower', name: 'Flowers', n: 14, size: 1.4, mass: 1, sugar: 0.9 },
      { id: 'cabbage', name: 'Cabbage', n: 9, size: 1.7, mass: 1.6, sugar: 0.5 },
      { id: 'bush', name: 'Hedge', n: 8, size: 2.2, mass: 2, sugar: 0.6 },
      { id: 'gnome', name: 'Gnome', n: 4, size: 1.5, mass: 2, sugar: 0.1 },
      { id: 'compost', name: 'Compost heap', n: 3, size: 2.6, mass: 3.4, sugar: 0.2 },
      { id: 'shed', name: 'Shed', n: 1, size: 4.2, mass: 12, sugar: 0.3, guard: { id: 'toad', name: 'Toad', power: 0.55 } },
      { id: 'apple', name: 'Apple tree', n: 1, size: 5, mass: 22, sugar: 0.7, guard: { id: 'hen', name: 'Hen', power: 1 } },
    ],
  },
  {
    name: 'The Street', short: 'Street', guest: 'Runaway balloon',
    foods: [
      { id: 'bin', name: 'Bin', n: 10, size: 1.1, mass: 0.8, sugar: 0.4 },
      { id: 'tree', name: 'Street tree', n: 12, size: 1.7, mass: 1.1, sugar: 0.7 },
      { id: 'car', name: 'Car', n: 9, size: 2.1, mass: 1.6, sugar: 0.1 },
      { id: 'house', name: 'House', n: 8, size: 3.2, mass: 3.4, sugar: 0.45 },
      { id: 'icecream', name: 'Ice cream van', n: 1, size: 2.8, mass: 8, sugar: 1, guard: { id: 'dog', name: 'Dog', power: 0.5 } },
      { id: 'bakery', name: 'Bakery', n: 1, size: 4.8, mass: 20, sugar: 0.65, guard: { id: 'cat', name: 'Cat', power: 1 } },
    ],
  },
  {
    name: 'The City', short: 'City', guest: 'Helicopter',
    foods: [
      { id: 'block', name: 'Flats', n: 14, size: 1.9, mass: 1.2, sugar: 0.4 },
      { id: 'tower', name: 'Office tower', n: 10, size: 1.9, mass: 2, sugar: 0.3 },
      { id: 'park', name: 'Park', n: 7, size: 2.3, mass: 1.2, sugar: 0.9 },
      { id: 'market', name: 'Supermarket', n: 5, size: 2.6, mass: 2.6, sugar: 0.6 },
      { id: 'stadium', name: 'Stadium', n: 1, size: 4.2, mass: 10, sugar: 0.35, guard: { id: 'van', name: 'Pest control', power: 0.5 } },
      { id: 'palace', name: 'Palace', n: 1, size: 5, mass: 20, sugar: 0.5, guard: { id: 'tank', name: 'The army', power: 1 } },
    ],
  },
  {
    name: 'The Country', short: 'Country', guest: 'Airship',
    foods: [
      { id: 'wood', name: 'Forest', n: 14, size: 2.1, mass: 1.2, sugar: 0.7 },
      { id: 'farm', name: 'Farm', n: 9, size: 2.1, mass: 1.5, sugar: 0.6 },
      { id: 'town', name: 'Town', n: 9, size: 2.1, mass: 1.7, sugar: 0.3 },
      { id: 'hill', name: 'Hill', n: 7, size: 2.6, mass: 2, sugar: 0.4 },
      { id: 'castle', name: 'Castle', n: 1, size: 3.6, mass: 10, sugar: 0.3, guard: { id: 'anteater', name: 'Giant anteater', power: 0.5 } },
      { id: 'peak', name: 'Highest mountain', n: 1, size: 5.6, mass: 22, sugar: 0.5, guard: { id: 'dragon', name: 'Dragon', power: 1 } },
    ],
  },
  {
    name: 'The World', short: 'World', guest: 'Satellite',
    foods: [
      { id: 'jungle', name: 'Jungle', n: 10, size: 2.2, mass: 1.2, sugar: 0.75 },
      { id: 'capital', name: 'Capital city', n: 10, size: 2.1, mass: 1.6, sugar: 0.3 },
      { id: 'range', name: 'Mountain range', n: 7, size: 2.7, mass: 2, sugar: 0.35 },
      { id: 'ice', name: 'Ice cap', n: 5, size: 2.6, mass: 1.8, sugar: 0.9 },
      { id: 'volcano', name: 'Volcano', n: 4, size: 2.4, mass: 2, sugar: 0.1 },
      { id: 'pyramid', name: 'Pyramids', n: 1, size: 3.6, mass: 9, sugar: 0.3, guard: { id: 'robot', name: 'Giant robot', power: 0.5 } },
      { id: 'lastcrumb', name: 'The last sandwich', n: 1, size: 5, mass: 24, sugar: 0.5, guard: { id: 'redqueen', name: 'The red queen', power: 1 } },
    ],
  },
];
const MASS = 700; // food on the doorstep
const MASS_GROWTH = [1, 130, 150, 200, 300, 420, 700]; // how many times more each place holds than the one before
const GUARD = [13, 700, 4.5e4, 4e6, 3e8, 3e10, 5e12]; // strength of the toughest guard in each place
const WORLD_GROWTH = 20000; // each further world, after the first has been eaten

const JOBS = {
  forage: { name: 'Foragers', start: 0.7 },
  nurse: { name: 'Nurses', start: 0.15 },
  dig: { name: 'Diggers', start: 0.15 },
  guard: { name: 'Soldiers', start: 0 },
};
const JOB_SPEED = 0.05; // share of the colony that can change jobs each second
const SPARE = 1 / 3; // ants whose job has nothing to do carry food at this pace

// base: what one chamber gives. each: multiplier per level. Levels cost sugar and apply to every chamber of that kind.
const CHAMBERS = {
  gallery: { name: 'Gallery', base: 7.5, each: 1.32, cost: 45, growth: 3.1 },
  nursery: { name: 'Nursery', base: 0.7, each: 1.28, cost: 60, growth: 2.9 },
  larder: { name: 'Larder', base: 0.32, each: 1.13, cost: 90, growth: 3.1 },
  garden: { name: 'Fungus garden', base: 0.016, each: 1.25, cost: 110, growth: 3 },
  barracks: { name: 'Barracks', base: 0.5, each: 1.3, cost: 110, growth: 2.9 },
  gland: { name: 'Scent chamber', base: 0.22, each: 1.12, cost: 140, growth: 3 },
};
const ADJACENT = { deep: 0.25, queen: 1, larder: 0.25, variety: 0.15, cluster: 0.35, top: 0.6, gallery: 0.3 };
const DIG = { cost: 14, costGrowth: 2.3, work: 10, workGrowth: 1.7, power: 0.5, queue: 3 };

// Better bodies cost protein and are lost with the colony. upkeep: how much more each new ant costs to raise.
const BODIES = {
  jaws: { name: 'Jaws', each: 1.3, cost: 30, growth: 3.1, upkeep: 1.25 },
  legs: { name: 'Legs', each: 1.11, cost: 40, growth: 3, upkeep: 1.05 },
  armour: { name: 'Armour', each: 1.4, cost: 50, growth: 2.9, upkeep: 1.1 },
};

// A new queen can found any kind that has been unlocked. at: places cleared in one life to unlock it.
const SPECIES = {
  garden: { name: 'Black garden ant', at: 0, text: 'No quirks. Good at everything, best at nothing.' },
  leaf: { name: 'Leafcutter', at: 2, garden: 4.5, carry: 0.6, text: 'Fungus gardens grow 4.5 times as much. Foragers carry 40% less.' },
  army: { name: 'Army ant', at: 2, soldierCarry: 1.4, power: 2, hatch: 1.6, room: 0.85, text: 'Every soldier carries 40% more than a forager and fights twice as hard. Brood hatches faster. The nest holds 15% fewer.' },
  honey: { name: 'Honeypot ant', at: 3, sugar: 2.6, protein: 0.75, text: 'Living larders: 2.6 times the sugar, a quarter less protein.' },
  weaver: { name: 'Weaver ant', at: 3, adjacent: 2.4, chamber: 0.8, text: 'Position bonuses in the nest count 2.4 times over. Chambers give a fifth less by themselves.' },
  trap: { name: 'Trap-jaw ant', at: 4, scent: 2.2, fade: 1.8, tap: 3, carry: 0.85, text: 'Scent and taps are far stronger, but scent fades sooner. For busy hands.' },
};

// Bought with wings, kept for good.
const TRAITS = {
  stock: { name: 'Strong stock', cost: 3, growth: 1.8, max: 40 },
  fertile: { name: 'Fertile line', cost: 3, growth: 1.8, max: 40 },
  burrow: { name: 'Deep burrows', cost: 4, growth: 1.85, max: 40 },
  blood: { name: 'Warrior blood', cost: 4, growth: 1.9, max: 30 },
  party: { name: 'Founding party', cost: 4, growth: 2.2, max: 8 },
  nest: { name: 'Inherited nest', cost: 5, growth: 1.7, max: 8 },
  paths: { name: 'Old paths', cost: 6, growth: 2.4, max: 6 },
  night: { name: 'Night foragers', cost: 6, growth: 2, max: 4 },
  scent: { name: 'Keen scent', cost: 6, growth: 2.2, max: 6 },
  instinct: { name: 'Instinct', cost: 12, growth: 1, max: 1 },
  brood: { name: 'Winged brood', cost: 15, growth: 2.2, max: 12 },
};
const WINGS = { first: 8, growth: 0.17 };
const FLY_AT = 2; // places to clear before the first flight
const GOAL_BONUS = 0.04;
const MASTERY_BONUS = 0.05; // for each place cleared with each species, counting its best life

const ANT = { room: 14, placeRoom: 1.8, protein: 1.6, speed: 3.1, carry: 1, load: 1.3, lay: 0.22, nurse: 0.022, power: 1, trickle: 0.006 };
const MARK = { max: 3, life: 50, boost: 0.8, pull: 0.92 };
const FIGHT = { pace: 9, tap: 0.022, sure: 1.25 };
const CRAVE = { first: 75, every: 55, spread: 35, life: 45, work: 7, reward: 45 };
const GUEST = { first: 110, every: 70, spread: 50, life: 24, taps: 4, reward: 45 };
const AWAY_FREE = 120; // seconds away that are not worth a summary
const AWAY_MAX = 7 * 86400;
const AWAY_PACE = 0.4; // how much of the time away the colony works, before Night foragers
const NIGHT = 0.15; // added by each level of it
const MOVE_WAIT = 20; // while away the colony moves on by itself
const SAVE_VERSION = 1;

// Goals are listed in the order most players meet them. Each adds to all food for good.
const GOALS = [
  { id: 'mark1', text: 'Lay a scent on some food', at: 1, of: s => s.total.marks },
  { id: 'dig1', text: 'Dig a chamber', at: 1, of: s => s.dug },
  { id: 'ants30', text: 'Raise a colony of 30', at: 30, of: s => s.ants },
  { id: 'queenside', text: 'Put a nursery next to the queen', at: 1, of: s => s.beside('nursery') },
  { id: 'crave1', text: 'Give the queen what she craves', at: 1, of: s => s.total.cravings },
  { id: 'guard1', text: 'Beat the woodlouse', at: 1, of: s => s.total.guards },
  { id: 'place1', text: 'Eat the doorstep', at: 1, of: s => s.best },
  { id: 'guest1', text: 'Catch a passing visitor', at: 1, of: s => s.total.guests },
  { id: 'ants500', text: 'Raise a colony of 500', at: 500, of: s => s.ants },
  { id: 'three', text: 'Grow three fungus gardens in a row', at: 3, of: s => s.longestRow('garden') },
  { id: 'place2', text: 'Eat the picnic', at: 2, of: s => s.best },
  { id: 'fly1', text: 'Send out a new queen', at: 1, of: s => s.flights },
  { id: 'brave', text: 'Beat a guard stronger than your soldiers', at: 1, of: s => s.total.brave },
  { id: 'place3', text: 'Eat the garden, shed and all', at: 3, of: s => s.best },
  { id: 'other', text: 'Eat the picnic as another kind of ant', at: 1, of: s => s.others(2) },
  { id: 'crave20', text: 'Satisfy 20 cravings', at: 20, of: s => s.total.cravings },
  { id: 'ants100k', text: 'Raise a colony of 100,000', at: 1e5, of: s => s.ants },
  { id: 'allkinds', text: 'Have every kind of chamber at once', at: 6, of: s => s.kinds },
  { id: 'quick', text: 'Eat the doorstep in under 90 seconds', at: 1, of: s => s.total.quick },
  { id: 'place4', text: 'Eat the street', at: 4, of: s => s.best },
  { id: 'small', text: 'Eat the garden with 8 chambers or fewer', at: 1, of: s => s.total.small },
  { id: 'nomark', text: 'Eat the picnic or beyond without laying scent', at: 1, of: s => s.total.nomark },
  { id: 'guests25', text: 'Catch 25 visitors', at: 25, of: s => s.total.guests },
  { id: 'full', text: 'Dig out all 26 chambers', at: 26, of: s => s.dug },
  { id: 'place5', text: 'Eat the city', at: 5, of: s => s.best },
  { id: 'ants1b', text: 'Raise a colony of a billion', at: 1e9, of: s => s.ants },
  { id: 'fourkinds', text: 'Eat the garden as four kinds of ant', at: 4, of: s => s.kindsPast(3) },
  { id: 'guards60', text: 'Beat 60 guards', at: 60, of: s => s.total.guards },
  { id: 'place6', text: 'Eat the country', at: 6, of: s => s.best },
  { id: 'allspecies', text: 'Eat the street as every kind of ant', at: 6, of: s => s.kindsPast(4) },
  { id: 'crave150', text: 'Satisfy 150 cravings', at: 150, of: s => s.total.cravings },
  { id: 'world', text: 'Eat the world', at: 1, of: s => s.worlds },
  { id: 'speedy', text: 'Eat a whole world within 90 minutes of landing', at: 1, of: s => s.total.speedy },
  { id: 'worlds3', text: 'Eat three worlds', at: 3, of: s => s.worlds },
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
const zeros = table => Object.fromEntries(Object.keys(table).map(k => [k, 0]));
const row = i => Math.floor(i / COLS);
function neighbours(i) {
  const c = i % COLS;
  const list = [];
  if (c > 0) list.push(i - 1);
  if (c < COLS - 1) list.push(i + 1);
  if (i >= COLS) list.push(i - COLS);
  if (i < COLS * (ROWS - 1)) list.push(i + COLS);
  return list;
}
const placeMass = p => MASS_GROWTH.slice(0, p + 1).reduce((m, g) => m * g, MASS);
const WORLD_MASS = PLACES.reduce((sum, _, p) => sum + placeMass(p), 0);

// Scatters a place's food, biggest first, so that nothing overlaps and guarded food lies far from the nest.
function scatter(place, seed) {
  const rnd = random(seed);
  const items = [];
  const list = PLACES[place].foods.flatMap((food, kind) => Array.from({ length: food.n }, () => ({ food, kind })));
  list.sort((a, b) => b.food.size - a.food.size);
  let weight = 0;
  let bosses = 0;
  for (const { food, kind } of list) {
    const r = food.size / 2;
    let best = null;
    let bestGap = -Infinity;
    for (let k = 0; k < 90; k++) {
      let x = (rnd() * 2 - 1) * (FIELD.x - r);
      let z = FIELD.back + r + rnd() * (FIELD.front - FIELD.back - 2 * r);
      if (food.guard) {
        x = (bosses ? -1 : 1) * (4 + rnd() * (FIELD.x - 4 - r));
        z = FIELD.back + r + rnd() * 5;
      }
      let gap = Math.hypot(x - HOLE.x, z - HOLE.z) - r - 2.4;
      for (const o of items) gap = Math.min(gap, Math.hypot(x - o.x, z - o.z) - r - o.size / 2 - (o.guard ? 0.5 : 0.1));
      if (gap > bestGap) [bestGap, best] = [gap, { x, z }];
      if (gap > 0.12) break;
    }
    if (food.guard) bosses++;
    const mass = food.mass * (food.guard ? 1 : 0.75 + rnd() * 0.5);
    weight += mass;
    items.push({ ...best, kind, size: food.size, sugar: food.sugar, mass, turn: rnd() * Math.PI * 2, scent: 0, ants: 0, guard: food.guard || null });
  }
  for (const o of items) {
    o.share = o.mass / weight;
    o.far = Math.hypot(o.x - HOLE.x, o.z - HOLE.z);
  }
  return items.sort((a, b) => a.far - b.far);
}

// ---------------------------------------------------------------- the game

class Sim {
  constructor(save) {
    this.events = [];
    this.quiet = false; // true while catching up, when nobody is watching
    this.random = random((Math.random() * 2 ** 32) >>> 0);
    this.reset();
    if (save) this.load(save);
  }
  reset() {
    this.wings = 0;
    this.flights = 0;
    this.worlds = 0; // worlds eaten whole
    this.best = 0; // most places cleared in one life
    this.traits = zeros(TRAITS);
    this.mastery = zeros(SPECIES);
    this.goals = [];
    this.plan = []; // the last nest, for daughters who inherit it
    this.total = { marks: 0, cravings: 0, guests: 0, guards: 0, brave: 0, quick: 0, small: 0, nomark: 0, speedy: 0, eaten: 0, wings: 0, time: 0, ants: 0 };
    this.settings = { sound: true, attack: true, instinct: true };
    this.species = 'garden';
    this.found();
  }
  // A new queen digs in.
  found() {
    this.sugar = 0;
    this.protein = 6;
    this.nest = new Array(COLS * ROWS).fill(null);
    this.nest[GATE] = 'gate';
    this.nest[QUEEN] = 'queen';
    this.queue = []; // chambers being dug: { cell, kind, left, work }
    this.levels = zeros(CHAMBERS);
    this.bodies = zeros(BODIES);
    this.want = Object.fromEntries(Object.entries(JOBS).map(([k, j]) => [k, j.start]));
    this.share = { ...this.want };
    this.eaten = 0; // this life
    this.life = 0;
    this.income = { sugar: 0, protein: 0 };
    this.seed = (this.random() * 2 ** 31) >>> 0;
    this.order = []; // [cell, kind] in the order dug
    this.inherited = 0;
    this.rows = ROWS_AT[0];
    this.inherit();
    this.ants = this.founders;
    this.arrive(0);
  }
  get founders() {
    return 8 * 2.4 ** this.traits.party;
  }
  // Opens as many chambers of the last nest as the gift allows.
  inherit() {
    for (const [cell, kind] of this.plan) {
      if (this.inherited >= this.traits.nest * 2) break;
      if (!this.canDig(cell)) continue;
      this.nest[cell] = kind;
      this.order.push([cell, kind]);
      this.inherited++;
      this.emit({ type: 'dug', cell, kind });
    }
  }
  arrive(place) {
    this.place = place;
    this.items = scatter(place, this.seed + place * 7919);
    this.total0 = placeMass(place) * WORLD_GROWTH ** this.worlds;
    const { foods } = PLACES[place];
    for (const o of this.items) {
      o.full = o.left = o.share * this.total0;
      if (o.guard) {
        const tough = GUARD[place] * WORLD_GROWTH ** this.worlds;
        o.guard = { ...foods[o.kind].guard, full: foods[o.kind].guard.power * tough };
        o.guard.hp = o.guard.full;
      }
    }
    this.left = this.total0;
    this.placeTime = 0;
    this.placeMarks = 0;
    this.placeDone = false;
    this.moveIn = MOVE_WAIT;
    this.fight = null;
    this.craving = null;
    this.craveIn = place || this.flights ? CRAVE.every : CRAVE.first;
    this.guest = null;
    this.guestIn = place || this.flights ? GUEST.every : GUEST.first;
    this.rows = ROWS_AT[place];
    this.refresh();
    this.emit({ type: 'arrive' });
  }
  emit(event) {
    if (!this.quiet) this.events.push(event);
  }

  // ---- what everything adds up to
  // How much one chamber is worth, given where it lies. 1 means no bonus.
  worth(cell, kind = this.nest[cell]) {
    const near = neighbours(cell).map(i => this.nest[i]);
    const count = k => near.filter(n => n === k).length;
    let bonus = 0;
    if (kind === 'gallery') bonus = ADJACENT.deep * row(cell);
    if (kind === 'nursery') bonus = ADJACENT.queen * count('queen') + ADJACENT.larder * count('larder');
    if (kind === 'larder') bonus = ADJACENT.variety * new Set(near.filter(n => n && n !== 'larder' && n !== 'gate')).size;
    if (kind === 'garden') bonus = ADJACENT.cluster * count('garden');
    if (kind === 'barracks') bonus = row(cell) === 0 ? ADJACENT.top : 0;
    if (kind === 'gland') bonus = ADJACENT.gallery * count('gallery');
    const s = SPECIES[this.species];
    return (s.chamber || 1) + bonus * (s.adjacent || 1);
  }
  refresh() {
    const { traits: t, bodies: b } = this;
    const s = SPECIES[this.species];
    const fx = (this.fx = {});
    const sum = zeros(CHAMBERS);
    const kinds = new Set();
    this.dug = 0;
    this.nest.forEach((kind, cell) => {
      if (!CHAMBERS[kind]) return;
      this.dug++;
      kinds.add(kind);
      sum[kind] += this.worth(cell, kind);
    });
    this.kinds = kinds.size;
    const of = k => CHAMBERS[k].base * sum[k] * CHAMBERS[k].each ** this.levels[k];
    const body = k => BODIES[k].each ** b[k];
    fx.room = (ANT.room + this.founders - 8 + of('gallery')) * ANT.placeRoom ** this.place * 1.3 ** t.burrow * (s.room || 1);
    fx.hatch = (1 + of('nursery')) * 1.3 ** t.fertile * (s.hatch || 1);
    fx.larder = 1 + of('larder');
    fx.garden = of('garden') * (s.garden || 1);
    fx.scent = (1 + of('gland')) * 1.15 ** t.scent * (s.scent || 1);
    fx.scentLife = (MARK.life * Math.sqrt(1 + of('gland'))) / (s.fade || 1);
    fx.marks = MARK.max + Math.floor(t.scent / 2);
    fx.power = ANT.power * body('armour') * (1 + of('barracks')) * 1.4 ** t.blood * (s.power || 1);
    fx.carry = ANT.carry * body('jaws') * 1.3 ** t.stock * (s.carry || 1);
    fx.speed = ANT.speed * body('legs');
    if (this.place < this.best) fx.carry *= 1.6 ** t.paths;
    fx.goals = 1 + GOAL_BONUS * this.goals.length;
    fx.mastery = 1 + MASTERY_BONUS * Object.values(this.mastery).reduce((a, v) => a + v, 0);
    fx.food = fx.larder * fx.goals * fx.mastery;
    fx.sugar = fx.food * (s.sugar || 1);
    fx.protein = fx.food * (s.protein || 1);
    fx.tap = s.tap || 1;
    fx.antCost = ANT.protein;
    for (const k in BODIES) fx.antCost *= BODIES[k].upkeep ** b[k];
  }
  get strength() {
    return this.ants * this.share.guard * this.fx.power;
  }
  get lastPlace() {
    return this.place === PLACES.length - 1;
  }
  // Share of the whole world eaten in this life.
  get worldShare() {
    return Math.min(1, this.eaten / (WORLD_MASS * WORLD_GROWTH ** this.worlds));
  }
  beside(kind) {
    return neighbours(QUEEN).filter(i => this.nest[i] === kind).length;
  }
  longestRow(kind) {
    let most = 0;
    for (let i = 0, run = 0; i < this.nest.length; i++) {
      if (i % COLS === 0) run = 0;
      run = this.nest[i] === kind ? run + 1 : 0;
      most = Math.max(most, run);
    }
    return most;
  }
  others(places) {
    return Object.entries(this.mastery).filter(([k, v]) => k !== 'garden' && v >= places).length;
  }
  kindsPast(places) {
    return Object.values(this.mastery).filter(v => v >= places).length;
  }

  // ---- the nest
  get digCost() {
    return DIG.cost * DIG.costGrowth ** (this.dug + this.queue.length);
  }
  get digWork() {
    return DIG.work * DIG.workGrowth ** (this.dug + this.queue.length);
  }
  get rebuildCost() {
    return 0.3 * DIG.cost * DIG.costGrowth ** Math.max(0, this.dug - 1);
  }
  // Soil can be dug where it touches a chamber, or one already on its way.
  canDig(cell) {
    if (this.nest[cell] || row(cell) >= this.rows || this.queue.some(q => q.cell === cell)) return false;
    return neighbours(cell).some(i => this.nest[i] || this.queue.some(q => q.cell === i));
  }
  dig(cell, kind) {
    const cost = this.digCost;
    if (!CHAMBERS[kind] || !this.canDig(cell) || this.queue.length >= DIG.queue || this.sugar < cost) return false;
    const work = this.digWork;
    this.sugar -= cost;
    this.queue.push({ cell, kind, left: work, work });
    this.emit({ type: 'digging', cell });
    return true;
  }
  rebuild(cell, kind) {
    const cost = this.rebuildCost;
    if (!CHAMBERS[kind] || !CHAMBERS[this.nest[cell]] || this.nest[cell] === kind || this.sugar < cost) return false;
    this.sugar -= cost;
    this.nest[cell] = kind;
    const dug = this.order.find(o => o[0] === cell);
    if (dug) dug[1] = kind;
    this.refresh();
    this.emit({ type: 'dug', cell, kind });
    return true;
  }
  levelCost(kind) {
    return CHAMBERS[kind].cost * CHAMBERS[kind].growth ** this.levels[kind];
  }
  level(kind) {
    const cost = this.levelCost(kind);
    if (this.sugar < cost || !this.nest.includes(kind)) return false;
    this.sugar -= cost;
    this.levels[kind]++;
    this.refresh();
    return true;
  }
  bodyCost(key) {
    return BODIES[key].cost * BODIES[key].growth ** this.bodies[key];
  }
  grow(key) {
    const cost = this.bodyCost(key);
    if (this.protein < cost) return false;
    this.protein -= cost;
    this.bodies[key]++;
    this.refresh();
    return true;
  }
  // Sets one job's share. The other jobs give way, or fill up, in proportion.
  setJob(job, share) {
    share = clamp(share, 0, 1);
    const others = Object.keys(JOBS).filter(k => k !== job);
    const sum = others.reduce((a, k) => a + this.want[k], 0);
    for (const k of others) this.want[k] = sum > 0 ? (this.want[k] / sum) * (1 - share) : k === 'forage' ? 1 - share : 0;
    if (job === 'forage' && sum === 0) this.want.nurse = 1 - share;
    this.want[job] = share;
  }

  // ---- things the player does on the surface
  mark(i) {
    const o = this.items[i];
    if (!o || o.left <= 0 || (o.guard && o.guard.hp > 0)) return false;
    if (o.scent <= 0) {
      const marked = this.items.filter(m => m.scent > 0);
      if (marked.length >= this.fx.marks) marked.reduce((a, m) => (m.scent < a.scent ? m : a)).scent = 0;
    }
    o.scent = 1;
    this.total.marks++;
    this.placeMarks++;
    this.emit({ type: 'mark', i });
    return true;
  }
  attack(i) {
    const o = this.items[i];
    if (!o || !o.guard || o.guard.hp <= 0 || this.fight || this.strength <= 0) return false;
    this.fight = { i, brave: this.strength < o.guard.full, lost: 0 };
    this.emit({ type: 'fight', i });
    return true;
  }
  retreat() {
    if (!this.fight) return;
    this.items[this.fight.i].guard.hp = this.items[this.fight.i].guard.full;
    this.emit({ type: 'lost', i: this.fight.i, lost: this.fight.lost, fled: true });
    this.fight = null;
  }
  // The player joins in: a tap on the guard during a fight.
  hit() {
    if (!this.fight) return 0;
    const g = this.items[this.fight.i].guard;
    const damage = this.strength * FIGHT.tap * this.fx.tap;
    g.hp -= damage;
    return damage;
  }
  tapGuest() {
    const g = this.guest;
    if (!g) return false;
    g.taps -= this.fx.tap;
    if (g.taps > 0) return true;
    this.guest = null;
    this.total.guests++;
    const gain = this.gift(GUEST.reward, 0.35);
    this.emit({ type: 'caught', gain, x: g.x, z: g.z });
    return true;
  }
  // So many seconds of what a full day's foraging brings in.
  gift(seconds, sugar) {
    const food = this.reach() * seconds;
    const gain = { sugar: food * sugar * this.fx.sugar, protein: food * (1 - sugar) * this.fx.protein };
    this.sugar += gain.sugar;
    this.protein += gain.protein;
    return gain;
  }
  // Food carried each second if every forager worked at a middling distance.
  reach() {
    const trip = (2 * 11) / this.fx.speed + ANT.load;
    return (this.ants * this.share.forage * this.fx.carry) / trip;
  }

  // ---- time
  step(dt) {
    this.life += dt;
    this.placeTime += dt;
    this.total.time += dt;
    this.shift(dt);
    const spare = this.hatch(dt) + this.digOn(dt);
    this.forage(dt, spare);
    this.battle(dt);
    this.visitors(dt);
    if (this.left <= this.total0 * 1e-9 && !this.placeDone) this.finish();
    this.total.ants = Math.max(this.total.ants, this.ants);
    this.checkIn = (this.checkIn || 0) - dt;
    if (this.checkIn <= 0) {
      this.checkIn = 0.5;
      this.check();
      if (this.traits.instinct && this.settings.instinct) this.instinct();
    }
  }
  shift(dt) {
    let off = 0;
    for (const k in JOBS) off += Math.abs(this.want[k] - this.share[k]);
    if (off < 1e-9) return;
    const part = Math.min(1, (JOB_SPEED * dt * 2) / off);
    for (const k in JOBS) this.share[k] += (this.want[k] - this.share[k]) * part;
  }
  // Raises brood. Returns the share of the colony left with nothing to do.
  hatch(dt) {
    const { fx } = this;
    const nurses = this.ants * this.share.nurse;
    const room = fx.room - this.ants;
    this.brood = 0;
    this.stuck = '';
    if (room <= 0) {
      this.stuck = 'room';
      return this.share.nurse;
    }
    const able = (ANT.lay + nurses * ANT.nurse) * fx.hatch * dt;
    const fed = this.protein / fx.antCost;
    const born = Math.max(0, Math.min(able, fed, room));
    this.ants += born;
    this.protein = Math.max(0, this.protein - born * fx.antCost);
    this.brood = born / dt;
    if (born < able * 0.999) this.stuck = born === room ? '' : 'protein';
    return able > 0 ? this.share.nurse * (1 - born / able) : 0;
  }
  digOn(dt) {
    let work = (0.3 + this.ants * this.share.dig * DIG.power) * dt;
    this.digRate = work / dt;
    while (work > 0 && this.queue.length) {
      const q = this.queue[0];
      const done = Math.min(work, q.left);
      q.left -= done;
      work -= done;
      if (q.left > 1e-9) break;
      this.queue.shift();
      this.nest[q.cell] = q.kind;
      this.order.push([q.cell, q.kind]);
      this.refresh();
      this.emit({ type: 'dug', cell: q.cell, kind: q.kind });
    }
    return this.queue.length ? 0 : this.share.dig;
  }
  forage(dt, spare) {
    const { fx, items } = this;
    const s = SPECIES[this.species];
    const soldiers = this.fight ? 0 : this.share.guard * (s.soldierCarry || SPARE);
    this.carriers = this.ants * (this.share.forage + soldiers + spare * SPARE);
    let sugar = 0;
    let protein = 0;
    for (const o of items) o.ants = 0;
    let time = dt;
    // When a food runs out, whoever was carrying it moves on within the same step.
    for (let pass = 0; pass < 12 && time > 1e-9; pass++) {
      let marks = 0;
      let near = 0;
      const open = [];
      for (const o of items) {
        if (o.left <= 0 || (o.guard && o.guard.hp > 0)) continue;
        if (o.scent > 0) marks += 0.35 + o.scent;
        else if (near >= 6) continue;
        const pull = o.scent > 0 ? 0 : 1 / ++near;
        open.push([o, pull]);
      }
      if (!open.length) break;
      let pulls = 0;
      for (const [, pull] of open) pulls += pull;
      const led = marks ? (pulls ? MARK.pull : 1) : 0;
      let until = time;
      const rates = open.map(([o, pull]) => {
        const part = pull ? ((1 - led) * pull) / pulls : (led * (0.35 + o.scent)) / marks;
        const speed = fx.speed * (1 + (o.scent > 0 ? MARK.boost * fx.scent * (0.5 + o.scent / 2) : 0));
        const rate = (this.carriers * part * fx.carry) / ((2 * o.far) / speed + ANT.load);
        if (rate > 0) until = Math.min(until, o.left / rate);
        if (!pass) o.ants = part;
        return rate;
      });
      open.forEach(([o], k) => {
        const take = Math.min(o.left, rates[k] * until);
        o.left -= take;
        if (o.left < o.full * 1e-7) o.left = 0;
        this.left -= take;
        this.eaten += take;
        this.total.eaten += take;
        sugar += take * o.sugar;
        protein += take * (1 - o.sugar);
        if (this.craving && this.craving.kind === o.kind) this.craving.got += take;
        if (o.left <= 0) {
          o.scent = 0;
          this.emit({ type: 'gone', i: items.indexOf(o) });
        }
      });
      time -= until;
    }
    if (!items.some(o => o.left > 0)) this.left = 0;
    // Aphids on the roots always give a little, so a colony can never starve for good.
    const home = this.ants * (ANT.trickle + fx.garden) * dt * fx.carry ** 0.8;
    sugar = sugar * fx.sugar + home * 0.5 * fx.sugar;
    protein = protein * fx.protein + home * 0.5 * fx.protein;
    this.sugar += sugar;
    this.protein += protein;
    const blend = Math.min(1, dt / 3);
    this.income.sugar += (sugar / dt - this.income.sugar) * blend;
    this.income.protein += (protein / dt - this.income.protein) * blend;
    for (const o of items) if (o.scent > 0) o.scent = Math.max(0, o.scent - dt / fx.scentLife);
  }
  battle(dt) {
    if (!this.fight) {
      if (!this.settings.attack) return;
      const i = this.items.findIndex(o => o.guard && o.guard.hp > 0 && this.strength > o.guard.full * FIGHT.sure);
      if (i < 0 || !this.attack(i)) return;
    }
    const o = this.items[this.fight.i];
    const g = o.guard;
    // Each side wears the other down by its own strength, so the stronger one wins with plenty to spare.
    for (let left = dt; left > 0 && this.fight; left -= 0.1) {
      const t = Math.min(0.1, left);
      const strength = this.strength;
      g.hp -= (strength * t) / FIGHT.pace;
      const lost = Math.min(this.ants * this.share.guard, (Math.max(0, g.hp) * t) / FIGHT.pace / this.fx.power);
      this.lose(lost);
      if (g.hp <= 0) {
        g.hp = 0;
        this.total.guards++;
        if (this.fight.brave) this.total.brave++;
        this.emit({ type: 'won', i: this.fight.i, lost: this.fight.lost });
        this.fight = null;
      } else if (this.strength < g.full * 0.004) {
        g.hp = g.full;
        this.emit({ type: 'lost', i: this.fight.i, lost: this.fight.lost });
        this.fight = null;
      }
    }
  }
  lose(n) {
    const soldiers = this.ants * this.share.guard - n;
    const before = this.ants;
    this.ants = Math.max(3, this.ants - n);
    this.fight.lost += n;
    for (const k in JOBS) this.share[k] = k === 'guard' ? Math.max(0, soldiers) / this.ants : (this.share[k] * before) / this.ants;
    const sum = Object.values(this.share).reduce((a, v) => a + v, 0);
    for (const k in JOBS) this.share[k] /= sum;
  }
  visitors(dt) {
    if (this.quiet || this.placeDone) return;
    if (this.craving) {
      this.craving.time -= dt;
      if (this.craving.got >= this.craving.need) {
        this.total.cravings++;
        this.emit({ type: 'pleased', gain: this.gift(CRAVE.reward, 0.5) });
        this.craving = null;
      } else if (this.craving.time <= 0) {
        this.craving = null;
        this.emit({ type: 'sulk' });
      }
    } else if ((this.craveIn -= dt) <= 0) {
      this.craveIn = CRAVE.every + this.random() * CRAVE.spread;
      const need = this.reach() * CRAVE.work;
      const stock = new Map();
      for (const o of this.items) if (o.left > 0 && !(o.guard && o.guard.hp > 0)) stock.set(o.kind, (stock.get(o.kind) || 0) + o.left);
      const kinds = [...stock].filter(([, left]) => left > need * 1.2);
      if (kinds.length) {
        const [kind] = kinds[Math.floor(this.random() * kinds.length)];
        this.craving = { kind, need, got: 0, time: CRAVE.life };
        this.emit({ type: 'craving' });
      }
    }
    if (this.guest) {
      this.guest.time -= dt;
      const t = 1 - this.guest.time / GUEST.life;
      this.guest.x = this.guest.from * (1 - 2 * t) * (FIELD.x + 1);
      this.guest.z = this.guest.lane + Math.sin(t * 9) * 1.5;
      if (this.guest.time <= 0) this.guest = null;
    } else if ((this.guestIn -= dt) <= 0) {
      this.guestIn = GUEST.every + this.random() * GUEST.spread;
      const from = this.random() < 0.5 ? -1 : 1;
      this.guest = { from, lane: -7 + this.random() * 11, time: GUEST.life, taps: GUEST.taps, x: from * (FIELD.x + 1), z: 0 };
      this.emit({ type: 'guest' });
    }
  }
  finish() {
    this.left = 0;
    this.placeDone = true;
    const cleared = this.place + 1;
    this.best = Math.max(this.best, cleared);
    this.mastery[this.species] = Math.max(this.mastery[this.species], cleared);
    if (cleared === 1 && this.placeTime < 90) this.total.quick++;
    if (cleared === 3 && this.dug <= 8) this.total.small++;
    if (cleared >= 2 && !this.placeMarks) this.total.nomark++;
    if (this.lastPlace && this.life < 5400) this.total.speedy++;
    this.craving = this.guest = null;
    this.refresh();
    this.emit({ type: 'cleared' });
  }
  move() {
    if (!this.placeDone || this.lastPlace) return false;
    this.arrive(this.place + 1);
    return true;
  }
  check() {
    for (const g of GOALS) {
      if (this.goals.includes(g.id) || g.of(this) < g.at) continue;
      this.goals.push(g.id);
      this.refresh();
      this.emit({ type: 'goal', goal: g });
    }
  }
  // Spends on whatever costs a small part of the stores, leaving room for the player's own plans.
  instinct() {
    for (const k in CHAMBERS) if (this.levelCost(k) < this.sugar * 0.3) this.level(k);
    for (const k in BODIES) if (this.bodyCost(k) < this.protein * 0.3) this.grow(k);
  }

  // ---- starting again
  get canFly() {
    return this.place >= FLY_AT || (this.placeDone && this.place >= FLY_AT - 1);
  }
  get wingsNow() {
    if (!this.canFly) return 0;
    return Math.floor(WINGS.first * (this.eaten / placeMass(1)) ** WINGS.growth * 1.2 ** this.traits.brood);
  }
  unlocked(species) {
    return this.best >= SPECIES[species].at;
  }
  fly(species) {
    if (!this.canFly || !this.unlocked(species)) return false;
    const gain = this.wingsNow;
    this.wings += gain;
    this.total.wings += gain;
    this.flights++;
    if (this.lastPlace && this.placeDone) this.worlds++;
    this.species = species;
    this.plan = this.order;
    this.found();
    this.emit({ type: 'founded', gain });
    return true;
  }
  traitCost(key) {
    return Math.floor(TRAITS[key].cost * TRAITS[key].growth ** this.traits[key]);
  }
  learn(key) {
    const cost = this.traitCost(key);
    if (this.traits[key] >= TRAITS[key].max || this.wings < cost) return false;
    this.wings -= cost;
    const founders = this.founders;
    this.traits[key]++;
    // These two are worth having at once, since wings are mostly spent just after landing.
    this.ants += this.founders - founders;
    this.inherit();
    this.refresh();
    return true;
  }

  // ---- time away
  get awayPace() {
    return AWAY_PACE + NIGHT * this.traits.night;
  }
  // Plays through the time the page was shut, in steps that grow with the gap. Returns what changed.
  catchUp(seconds) {
    const time = clamp(Number(seconds) || 0, 0, AWAY_MAX);
    const away = time < AWAY_FREE ? time : time * this.awayPace;
    const before = { ants: this.ants, sugar: this.sugar, protein: this.protein, eaten: this.eaten, place: this.place, dug: this.dug, guards: this.total.guards, share: this.worldShare };
    this.quiet = true;
    this.craving = this.guest = null;
    const dt = Math.max(1, away / 40000);
    for (let t = 0; t < away; t += dt) {
      this.step(Math.min(dt, away - t));
      if (this.placeDone && !this.lastPlace && (this.moveIn -= dt) <= 0) this.move();
    }
    this.quiet = false;
    return {
      time,
      ants: this.ants - before.ants,
      sugar: this.sugar - before.sugar,
      protein: this.protein - before.protein,
      eaten: this.eaten - before.eaten,
      from: before.place,
      dug: this.dug - before.dug,
      guards: this.total.guards - before.guards,
    };
  }

  // ---- saving
  save() {
    const keep = {};
    for (const k of SAVED) keep[k] = this[k];
    keep.items = this.items.map(o => +(o.left / o.full).toPrecision(6));
    keep.guards = this.items.map(o => (o.guard ? +(o.guard.hp > 0) : 0));
    return { version: SAVE_VERSION, ...JSON.parse(JSON.stringify(keep)) };
  }
  load(save) {
    if (!save || save.version !== SAVE_VERSION || !PLACES[save.place] || !SPECIES[save.species] || !Array.isArray(save.items)) throw new Error('This is not an Every Crumb save.');
    const number = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);
    const table = (from, into) => {
      for (const k in into) if (typeof into[k] === 'number') into[k] = number(from?.[k], into[k]);
      return into;
    };
    for (const k of ['wings', 'flights', 'worlds', 'best', 'seed', 'sugar', 'protein', 'ants', 'life', 'eaten', 'inherited']) this[k] = number(save[k], this[k]);
    this.ants = Math.max(3, this.ants);
    table(save.traits, this.traits);
    table(save.mastery, this.mastery);
    table(save.total, this.total);
    table(save.levels, this.levels);
    table(save.bodies, this.bodies);
    for (const k in this.settings) if (typeof save.settings?.[k] === 'boolean') this.settings[k] = save.settings[k];
    const sum = Object.keys(JOBS).reduce((a, k) => a + number(save.want?.[k], 0), 0);
    if (sum > 0) for (const k in JOBS) this.want[k] = number(save.want[k], 0) / sum;
    this.share = { ...this.want };
    this.goals = GOALS.filter(g => save.goals?.includes(g.id)).map(g => g.id);
    this.species = save.species;
    this.nest = this.nest.map((_, i) => (i === GATE ? 'gate' : i === QUEEN ? 'queen' : CHAMBERS[save.nest?.[i]] ? save.nest[i] : null));
    for (const k of ['plan', 'order']) this[k] = (Array.isArray(save[k]) ? save[k] : []).filter(p => CHAMBERS[p?.[1]] && p[0] >= 0 && p[0] < COLS * ROWS && p[0] !== GATE && p[0] !== QUEEN);
    this.arrive(save.place);
    this.queue = (Array.isArray(save.queue) ? save.queue : [])
      .filter(q => CHAMBERS[q?.kind] && q.cell >= 0 && q.cell < COLS * ROWS && !this.nest[q.cell])
      .map(q => ({ cell: q.cell, kind: q.kind, left: number(q.left, 1), work: number(q.work, 1) || 1 }));
    this.items.forEach((o, i) => {
      o.left = o.full * clamp(number(save.items[i], 1), 0, 1);
      if (o.guard && !save.guards?.[i]) o.guard.hp = 0;
    });
    this.left = this.items.reduce((a, o) => a + o.left, 0);
    this.placeTime = number(save.placeTime, 0);
    this.placeMarks = number(save.placeMarks, 0);
    this.placeDone = this.left <= 0;
    this.refresh();
  }
}
const SAVED = ['wings', 'flights', 'worlds', 'best', 'traits', 'mastery', 'goals', 'plan', 'order', 'inherited', 'total', 'settings', 'species', 'seed', 'sugar', 'protein', 'nest', 'queue', 'levels', 'bodies', 'want', 'ants', 'eaten', 'life', 'place', 'placeTime', 'placeMarks'];
