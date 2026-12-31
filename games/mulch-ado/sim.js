// The rules of Mulch Ado. No page, drawing or sound.
// `new Sim(state)` plays on from saved data, `sim.step(dt)` moves it on, and `sim.events` says what happened.
// The field: x runs from -HALF to HALF, z from FAR (where they climb out of the ground) to 0 (the blades).

const HALF = 7;
const FAR = -24;
const MAX_VEG = 260;
const MAX_SHOTS = 220;
const LAST = 15;          // the horde that ends the story
const TOUGHER = 2.8;      // for each horde beaten, the next has this many times the health
const LATE = 2.1;         // the same from horde 14 on, when there is less left to buy
const QUIET = 2.05;       // and those of the quiet field this many times
const RICHER = 1.65;      // and are worth this many times as much
const PATIENCE = 2.5;     // seconds at the blades before one starts to bite the gate
const FLAT = 7;           // seconds a beaten one lies flat before it rots away
const MAX_FLAT = 110;
const CHEER = 0.4;        // how much faster neighbours are at a rush of ×2
const AWAY_HOURS = 4;

// ---- vegetables ----
// `weight` is for sweeping, `from` the number of hordes that must be beaten before it turns up.
const KINDS = {
  spud: { name: 'Spud', from: 0, hp: 10, speed: 1.05, weight: 1, worth: 1, bite: 1, size: 0.44, often: 10, tell: 'Slow, plain and everywhere.' },
  carrot: { name: 'Carrot', from: 1, hp: 6, speed: 2.3, weight: 0.7, worth: 1.1, bite: 0.8, size: 0.36, often: 6, tell: 'Runs. Gets to the blades before it is soft.' },
  onion: { name: 'Onion', from: 3, hp: 16, speed: 1, weight: 1.2, worth: 2.2, bite: 1.2, size: 0.46, often: 5, tell: 'Has three layers. One hit takes off one layer at most, however hard it is.' },
  chilli: { name: 'Chilli', from: 5, hp: 9, speed: 1.5, weight: 0.8, worth: 1.6, bite: 1, size: 0.38, often: 4, tell: 'Bursts when it is knocked flat, and hurts the others around it.' },
  pumpkin: { name: 'Pumpkin', from: 7, hp: 75, speed: 0.72, weight: 5, worth: 11, bite: 4, size: 0.95, often: 1.6, tell: 'Huge and heavy. Hard to sweep, and slow to shred unless it is soft.' },
  garlic: { name: 'Garlic', from: 9, hp: 26, speed: 1, weight: 1.4, worth: 4, bite: 1.4, size: 0.48, often: 2, tell: 'Its smell puts the neighbours off: everything near it takes half damage from them.' },
};
const STINK = 2.1;

// One strain can be grown of each kind.
const STRAINS = {
  spud: [{ id: 'jacket', name: 'Jacket spud', tell: 'Twice the health, pays 2.6 times as much.' }, { id: 'seedy', name: 'Seed spud', tell: 'Falls apart into two chips, each worth 60% of a spud.' }],
  carrot: [{ id: 'bunch', name: 'Bunched carrots', tell: 'Come three at a time, close together. Lovely to sweep.' }, { id: 'sprint', name: 'Baton carrot', tell: 'Half as fast again, pays twice as much.' }],
  onion: [{ id: 'pickled', name: 'Pickled onion', tell: 'Splashes vinegar when beaten, which softens everything near it by a quarter.' }, { id: 'red', name: 'Red onion', tell: 'No layers at all, and pays half as much again.' }],
  chilli: [{ id: 'ghost', name: 'Ghost chilli', tell: 'Bursts twice as wide and twice as hard.' }, { id: 'sweet', name: 'Sweet pepper', tell: 'Does not burst. Pays three times as much.' }],
  pumpkin: [{ id: 'lantern', name: 'Lantern', tell: 'Scorches the vegetables around it as it walks.' }, { id: 'giant', name: 'Prize pumpkin', tell: 'Three times the health, pays 4.5 times as much.' }],
  garlic: [{ id: 'black', name: 'Black garlic', tell: 'No smell, and pays half as much again.' }, { id: 'rich', name: 'Truffled garlic', tell: 'Everything shredded near it pays half as much again.' }],
};
const strainCost = kind => {
  const step = Object.keys(KINDS).indexOf(kind);
  return { seeds: 6 + step * 6 };
};

// ---- neighbours ----
const CREW = {
  pea: { name: 'Pea-shooter', who: 'Gran', from: 0, cost: 14, dmg: 2.2, every: 0.8, range: 17, fly: 0.22, tell: 'Quick single shots. Good against layers.' },
  hose: { name: 'Garden hose', who: 'Mr Trickle', from: 2, cost: 120, dmg: 1.6, every: 0.55, range: 9, fly: 0.25, tell: 'Soaks a small patch close by. Wet vegetables walk slower.' },
  fork: { name: 'Fork thrower', who: 'Auntie Tines', from: 4, cost: 1100, dmg: 9, every: 1.7, range: 19, fly: 0.3, tell: 'Goes straight through a whole row.' },
  mortar: { name: 'Sprout mortar', who: 'The Colonel', from: 6, cost: 9000, dmg: 13, every: 2.8, range: 24, fly: 1, tell: 'Lobs a sprout far out. It hits everything around.' },
  bees: { name: 'Beekeeper', who: 'Honey', from: 8, cost: 70000, dmg: 9, every: 1.4, range: 20, fly: 0.45, tell: 'Bees hop from one to the next, and get under the layers.' },
};
const CREW_MAX = 12;
const CREW_GROWTH = 1.65;

// ---- what the player can throw ----
const TRICKS = {
  muck: { name: 'Muck bomb', from: 1, wait: 14, tell: 'Lands at your circle.' },
  gust: { name: 'Leaf blower', from: 2, wait: 22, tell: 'Blows everything around your circle at the blades.' },
  cold: { name: 'Cold snap', from: 4, wait: 34, tell: 'All of them nearly stop, and thumps do double.' },
  turbo: { name: 'Turbo', from: 6, wait: 44, tell: 'The blades go three times as fast, and catch twice as many.' },
};

// ---- the upgrade tree ----
// `at` is [column, row] on the map. A node opens once `after` has a level, and `need` hordes are beaten.
const TREE = [
  { id: 'thump', at: [1, 0], after: null, max: 99, cost: 8, grow: 1.75, name: 'Bigger mallet', tell: 'Thumps are 32% harder.' },
  { id: 'wide', at: [2, -1], after: 'thump', max: 6, cost: 30, grow: 2.6, name: 'Longer arms', tell: 'Your circle is 9% wider.' },
  { id: 'grip', at: [2, 0], after: 'thump', max: 10, cost: 18, grow: 2.2, name: 'Better broom', tell: 'Sweep 35% more weight at once.' },
  { id: 'beat', at: [2, 1], after: 'thump', max: 6, cost: 45, grow: 2.7, name: 'Quick wrists', tell: 'Thump 12% faster.' },
  { id: 'bruise', at: [3, 0], after: 'grip', max: 5, cost: 260, grow: 3, need: 2, name: 'Rough handling', tell: 'Sweeping hurts them: a quarter of a thump for every step they are dragged.' },
  { id: 'wind', at: [3, 1], after: 'beat', max: 1, cost: 900, grow: 1, need: 3, name: 'Wind-up', tell: 'Each thump in the same place is harder than the last, up to three times as hard.' },
  { id: 'rally', at: [3, -1], after: 'wide', max: 1, cost: 500, grow: 1, need: 2, name: 'Over there!', tell: 'Neighbours aim inside your circle first, while you press.' },
  { id: 'quake', at: [4, 0], after: 'bruise', max: 4, cost: 9000, grow: 4, need: 6, name: 'Aftershock', tell: 'Thumps also shake a ring twice as wide, for 20% of the damage.' },

  { id: 'blades', at: [0, -1], after: null, max: 99, cost: 10, grow: 1.75, name: 'Sharper blades', tell: 'Blades are 32% stronger.' },
  { id: 'maws', at: [-1, -2], after: 'blades', max: 9, cost: 26, grow: 2.15, name: 'Longer rollers', tell: 'The blades take two more at the same time.' },
  { id: 'oil', at: [1, -2], after: 'blades', max: 6, cost: 40, grow: 2.6, name: 'Chain oil', tell: 'A rush can climb higher, by 0.25.' },
  { id: 'gate', at: [0, -2], after: 'blades', max: 99, cost: 30, grow: 1.7, need: 1, name: 'Thicker gate', tell: 'The gate is 32% stronger.' },
  { id: 'suck', at: [-1, -3], after: 'maws', max: 3, cost: 1500, grow: 5, need: 4, name: 'Suction', tell: 'The blades pull in whatever is two more steps away.' },
  { id: 'mend', at: [0, -3], after: 'gate', max: 5, cost: 1200, grow: 3.2, need: 4, name: 'Splinters', tell: 'Each one shredded in a horde mends 0.15% of the gate.' },
  { id: 'flywheel', at: [1, -3], after: 'oil', max: 4, cost: 700, grow: 3.4, need: 3, name: 'Flywheel', tell: 'A rush fades 18% slower.' },
  { id: 'hot', at: [0, -4], after: 'mend', max: 1, cost: 60000, grow: 1, need: 8, name: 'Red-hot rollers', tell: 'The blades get stronger with the rush: at ×2 they are twice as strong.' },

  { id: 'aim', at: [-1, 0], after: null, max: 99, cost: 24, grow: 1.75, name: 'Target practice', tell: 'All neighbours hit 32% harder.' },
  { id: 'pace', at: [-2, 0], after: 'aim', max: 8, cost: 70, grow: 2.4, name: 'Strong tea', tell: 'All neighbours are 12% faster.' },
  { id: 'slope', at: [-2, 1], after: 'aim', max: 4, cost: 900, grow: 6, need: 4, name: 'Slippery slope', tell: 'Flattened ones slide to the blades by themselves, a little faster each time.' },
  { id: 'lucky', at: [-3, 0], after: 'pace', max: 6, cost: 400, grow: 2.8, need: 2, name: 'Lucky shots', tell: '7% more chance of a shot that does four times the damage.' },
  { id: 'pods', at: [-2, -1], after: 'aim', max: 1, cost: 600, grow: 1, need: 3, name: 'Twin pods', tell: 'Pea-shooters fire two at a time.' },
  { id: 'nozzle', at: [-3, -1], after: 'pods', max: 1, cost: 2600, grow: 1, need: 4, name: 'Wider nozzle', tell: 'Hoses soak a patch half as wide again, and reach further.' },
  { id: 'prongs', at: [-3, 1], after: 'lucky', max: 1, cost: 11000, grow: 1, need: 6, name: 'Extra prongs', tell: 'Each vegetable a fork goes through makes it hit harder.' },
  { id: 'cluster', at: [-4, 0], after: 'lucky', max: 1, cost: 70000, grow: 1, need: 8, name: 'Brussels cluster', tell: 'Sprouts break into three smaller ones.' },
  { id: 'nectar', at: [-4, -1], after: 'nozzle', max: 1, cost: 400000, grow: 1, need: 10, name: 'Royal jelly', tell: 'Bees hop to twice as many.' },

  { id: 'crowd', at: [0, 1], after: null, max: 10, cost: 20, grow: 2.35, name: 'Louder radio', tell: '14% more vegetables come.' },
  { id: 'price', at: [0, 2], after: 'crowd', max: 99, cost: 45, grow: 2, name: 'Richer mulch', tell: 'Everything pays 22% more.' },
  { id: 'feed', at: [-1, 2], after: 'crowd', max: 8, cost: 200, grow: 3.6, need: 2, name: 'Plant food', tell: 'One more step on the plant food dial: tougher vegetables that pay much more. You set the dial.' },
  { id: 'gold', at: [1, 2], after: 'crowd', max: 5, cost: 220, grow: 3, need: 1, name: 'Birdsong', tell: 'Golden marrows pass by 15% more often.' },
  { id: 'sift', at: [-1, 3], after: 'price', max: 5, cost: 500, grow: 3, need: 3, name: 'Finer sieve', tell: '20% more seeds.' },
  { id: 'dustpan', at: [0, 3], after: 'price', max: 5, cost: 350, grow: 2.8, need: 2, name: 'Compost corner', tell: 'Those that rot on the field pay 8% more of what the blades would.' },
  { id: 'tricks', at: [1, 3], after: 'gold', max: 6, cost: 420, grow: 2.8, need: 2, name: 'Bag of tricks', tell: 'Tricks are ready 9% sooner.' },
  { id: 'stink', at: [2, 3], after: 'tricks', max: 1, cost: 5000, grow: 1, need: 5, name: 'Vintage muck', tell: 'The muck bomb leaves a puddle that keeps hurting.' },
  { id: 'linger', at: [-1, 1], after: 'aim', max: 3, cost: 90, grow: 4, need: 1, name: 'Knock-out', tell: 'Flattened ones lie there two seconds longer before they rot.' },
  { id: 'away', at: [0, 4], after: 'dustpan', max: 4, cost: 2500, grow: 4, need: 4, name: 'Night shift', tell: 'Earn 15% more of the usual pay while you are away.' },
  { id: 'pocket', at: [1, 4], after: 'tricks', max: 2, cost: 16000, grow: 30, need: 6, name: 'Deeper pockets', tell: 'Use one more find at the same time.' },
];
const NODES = new Map(TREE.map(n => [n.id, n]));

// ---- finds ----
const FINDS = {
  gloves: { name: "Grandad's gloves", tell: l => `Sweep ${l * 30}% more weight.` },
  watch: { name: 'Cracked watch', tell: l => `Tricks are ready ${l * 7}% sooner.` },
  shoe: { name: 'Horseshoe', tell: l => `Golden marrows pass by ${l * 15}% more often.` },
  stone: { name: 'Whetstone', tell: l => `Blades are ${l * 25}% stronger.` },
  whistle: { name: 'Tin whistle', tell: l => `Neighbours are ${l * 10}% faster.` },
  radio: { name: 'Wind-up radio', tell: l => `A rush fades ${l * 12}% slower.` },
  hat: { name: 'Straw hat', tell: l => `Your circle is ${l * 7}% wider.` },
  mallet: { name: 'Croquet mallet', tell: l => `Thumps are ${l * 35}% harder.` },
  packet: { name: 'Seed packet', tell: l => `${l * 20}% more seeds.` },
  gnome: { name: 'Stone gnome', tell: l => `The gate is ${l * 22}% stronger.` },
  jar: { name: 'Biscuit tin', tell: l => `Those that rot on the field pay ${l * 7}% more of what the blades would.` },
  book: { name: 'Prize ledger', tell: l => `Everything pays ${l * 12}% more.` },
};
const FIND_MAX = 5;

// ---- what is kept for good, bought with rosettes ----
const PERKS = [
  { id: 'fame', max: 5, cost: 2, name: 'Famous mulch', tell: 'Everything pays twice as much.' },
  { id: 'early', max: 3, cost: 3, name: 'Early riser', tell: 'A season starts with two hordes already beaten, and the neighbours who come with them.' },
  { id: 'friends', max: 1, cost: 3, name: 'Old friends', tell: 'Neighbours only cost a third as much.' },
  { id: 'twin', max: 1, cost: 4, name: 'Second shredder', tell: 'Another pair of blades crosses the middle of the field and hurts all who step over it.' },
  { id: 'echo', max: 1, cost: 4, name: 'Echo', tell: 'Every trick happens a second time, two seconds later.' },
  { id: 'cross', max: 1, cost: 5, name: 'Crossbreeding', tell: 'Each kind can have both of its strains at once.' },
  { id: 'festival', max: 1, cost: 5, name: 'Harvest festival', tell: 'Half as many vegetables again, in quiet times and in hordes.' },
];
const SEASON_FROM = 6;
const TWIN_AT = -9;

const HORDES = ['A few old spuds', 'Carrots at a run', 'Old King Edward', 'Tears before bedtime', 'The night they all ran', 'The Marrow', 'Hot stuff', 'Pumpkin time', 'The Onion Queen', 'A smell of garlic', 'Heavy going', 'Don Chilli', 'Everyone at once', 'The last supper', 'Jack himself'];
// Every third horde brings one of these, five in all.
const BOSSES = [
  { id: 'king', kind: 'spud', name: 'Old King Edward', hp: 10, tell: 'Drops chips each time he loses a fifth of his health.' },
  { id: 'marrow', kind: 'marrow', name: 'The Marrow', hp: 34, tell: 'Glows, then charges. Thump it while it glows to stop it.' },
  { id: 'queen', kind: 'onion', name: 'The Onion Queen', hp: 50, tell: 'Has twenty layers. Many small hits beat a big one.' },
  { id: 'don', kind: 'chilli', name: 'Don Chilli', hp: 80, tell: 'Throws burning chillies at the gate. Thump him while he glows to stop it.' },
  { id: 'jack', kind: 'pumpkin', name: 'Jack', hp: 52, tell: 'Glows and charges, and drops smaller lanterns as he falls apart.' },
];

const hordeHealth = done => TOUGHER ** Math.min(done, 12) * LATE ** Math.max(0, done - 12);
const freshState = () => ({
  mulch: 0, seeds: 0, tree: {}, crew: {}, strains: {}, dial: 0, done: 0, season: 1, best: 0, rosettes: 0, perks: {},
  finds: {}, worn: [], rate: 0, time: 0, shredded: 0, ended: false, dry: 0,
});

class Sim {
  constructor(state = {}, seed = Math.floor(Math.random() * 4294967296)) {
    Object.assign(this, freshState(), structuredClone(state));
    this.best = Math.max(this.best, this.done);
    this.chance = dice(seed);
    this.veg = [];
    this.shots = [];
    this.puddles = [];
    this.later = [];           // echoes
    this.events = [];
    this.waits = Object.fromEntries(Object.keys(TRICKS).map(id => [id, 0]));
    this.hand = { x: 0, z: -7, toX: 0, toZ: -7, down: false, beat: 0, row: 0 };
    this.heat = 0;
    this.turbo = this.cold = this.gust = 0;
    this.horde = null;
    this.spawn = 0;
    this.goldIn = 35;
    this.smell = 0;
    this.standing = 0;
    this.earned = 0;           // since the last look at `rate`
    this.lookIn = 10;
    this.cells = new Map();
    this.troops = [];
    this.refresh();
  }

  // ---- numbers that follow from what has been bought ----
  level(id) { return this.tree[id] ?? 0; }
  find(id) { return this.worn.includes(id) ? this.finds[id] ?? 0 : 0; }
  perk(id) { return this.perks[id] ?? 0; }
  refresh() {
    const l = id => this.level(id), f = id => this.find(id);
    this.stats = {
      thump: 4 * 1.32 ** l('thump') * (1 + 0.35 * f('mallet')),
      reach: 1.25 * (1 + 0.09 * l('wide')) * (1 + 0.07 * f('hat')),
      beat: 0.5 / 1.12 ** l('beat'),
      grip: 5 * 1.35 ** l('grip') * (1 + 0.3 * f('gloves')),
      blades: 7 * 1.32 ** l('blades') * (1 + 0.25 * f('stone')),
      maws: 4 + 2 * l('maws'),
      peak: 1 + 0.25 * l('oil'),
      fade: 2.6 * 1.18 ** l('flywheel') * (1 + 0.12 * f('radio')),
      gate: 60 * 1.32 ** l('gate') * (1 + 0.22 * f('gnome')),
      crew: 1.32 ** l('aim'),
      pace: 1.12 ** l('pace') * (1 + 0.1 * f('whistle')),
      lucky: 0.07 * l('lucky'),
      flow: 1.5 * (1 + 0.14 * l('crowd')) * (this.perk('festival') ? 1.5 : 1),
      pay: 1.22 ** l('price') * (1 + 0.12 * f('book')) * 2 ** this.perk('fame'),
      field: 0.35 + 0.08 * l('dustpan') + 0.07 * f('jar'),
      flat: FLAT + 2 * l('linger'),
      gold: 75 / 1.15 ** l('gold') / (1 + 0.15 * f('shoe')),
      seeds: (1 + 0.2 * l('sift')) * (1 + 0.2 * f('packet')),
      tricks: 1 / (1.09 ** l('tricks') * (1 + 0.07 * f('watch'))),
      away: 0.3 + 0.15 * l('away'),
      pockets: 3 + l('pocket'),
    };
    this.dial = Math.min(this.dial, l('feed'));
    // Everyone on the terrace keeps a place of their own.
    const list = Object.keys(CREW).flatMap(kind => Array.from({ length: this.crew[kind] ?? 0 }, (_, i) => `${kind}${i}`));
    this.troops = list.map(id => this.troops.find(t => t.id === id) ?? this.recruit(id));
  }
  recruit(id) {
    const kind = id.replace(/\d+/, ''), i = Number(id.replace(/\D+/, '')), row = Object.keys(CREW).indexOf(kind);
    const spread = ((i * 0.618034 + row * 0.23) % 1) * 2 - 1;
    return { id, kind, x: spread * (HALF - 0.5), z: 2.5 + (row * 0.62 + (i % 3) * 0.2) % 3.1, wait: this.chance.fraction() * CREW[kind].every, fired: 9 };
  }
  get worth() { return RICHER ** this.done * this.stats.pay; }
  has(kind, strain) { return this.strains[kind]?.includes(strain) ?? false; }
  unlocked(thing) { return this.done >= thing.from; }

  // ---- buying ----
  nodeState(node) {
    if (this.level(node.id) >= node.max) return 'full';
    if (node.after && !this.level(node.after)) return 'hidden';
    if (this.done < (node.need ?? 0)) return 'locked';
    return 'open';
  }
  nodeCost(node) { return Math.ceil(node.cost * node.grow ** this.level(node.id)); }
  buyNode(id) {
    const node = NODES.get(id), cost = this.nodeCost(node);
    if (this.nodeState(node) !== 'open' || this.mulch < cost) return false;
    this.mulch -= cost;
    this.tree[id] = this.level(id) + 1;
    if (id === 'feed') this.dial++;
    this.refresh();
    return true;
  }
  crewCost(kind) { return Math.ceil(CREW[kind].cost * CREW_GROWTH ** (this.crew[kind] ?? 0) / (this.perk('friends') ? 3 : 1)); }
  hire(kind) {
    const cost = this.crewCost(kind), had = this.crew[kind] ?? 0;
    if (!this.unlocked(CREW[kind]) || had >= CREW_MAX || this.mulch < cost) return false;
    this.mulch -= cost;
    this.crew[kind] = had + 1;
    this.refresh();
    return true;
  }
  // The first strain of a kind costs seeds. Changing to the other one later is free.
  pickStrain(kind, id) {
    const mine = this.strains[kind] ?? [];
    if (!this.unlocked(KINDS[kind])) return false;
    if (mine.includes(id)) return false;
    const both = this.perk('cross');
    if (!mine.length || both) {
      const { seeds } = strainCost(kind);
      if (this.seeds < seeds) return false;
      this.seeds -= seeds;
    }
    this.strains[kind] = both ? [...mine, id] : [id];
    return true;
  }
  wear(id) {
    if (this.worn.includes(id)) this.worn = this.worn.filter(w => w !== id);
    else if (this.finds[id] && this.worn.length < this.stats.pockets) this.worn = [...this.worn, id];
    else return false;
    this.refresh();
    return true;
  }
  setDial(n) { this.dial = Math.max(0, Math.min(this.level('feed'), n)); }

  // ---- seasons ----
  rosettesFor(done = this.done) { return done < SEASON_FROM ? 0 : done - 3 + (done >= LAST ? 3 : 0); }
  buyPerk(id) {
    const perk = PERKS.find(p => p.id === id), had = this.perk(id);
    if (had >= perk.max || this.rosettes < perk.cost) return false;
    this.rosettes -= perk.cost;
    this.perks[id] = had + 1;
    // It counts for the season that has just begun, too.
    if (id === 'early' && !this.horde) this.done = Math.max(this.done, this.perks.early * 2);
    this.best = Math.max(this.best, this.done);
    this.refresh();
    return true;
  }
  // Everything but finds, rosettes and perks goes back to the start.
  newSeason() {
    if (this.horde || !this.rosettesFor()) return null;
    const { finds, worn, perks, shredded, time, ended } = this;
    return {
      ...freshState(), finds, worn: worn.slice(0, 3), perks, shredded, time, ended, season: this.season + 1, best: Math.max(this.best, this.done),
      rosettes: this.rosettes + this.rosettesFor(), done: (perks.early ?? 0) * 2,
    };
  }
  // What came in while the page was closed.
  timeAway(seconds) {
    const s = Math.max(0, Math.min(AWAY_HOURS * 3600, seconds));
    const mulch = Math.floor(this.rate * s * this.stats.away);
    this.mulch += mulch;
    return mulch;
  }
  saved() {
    const out = {};
    for (const key of Object.keys(freshState())) out[key] = structuredClone(this[key]);
    return out;
  }

  // ---- finding what is near ----
  cell(x, z) { return Math.floor((x + 20) / 1.5) * 64 + Math.floor((z + 40) / 1.5); }
  sort() {
    this.cells.clear();
    for (const v of this.veg) {
      const c = this.cell(v.x, v.z), list = this.cells.get(c);
      if (list) list.push(v);
      else this.cells.set(c, [v]);
    }
  }
  // Those that stand, or everything.
  near(x, z, r, all = false) {
    const found = [];
    for (let i = Math.floor((x - r + 20) / 1.5); i <= Math.floor((x + r + 20) / 1.5); i++) {
      for (let j = Math.floor((z - r + 40) / 1.5); j <= Math.floor((z + r + 40) / 1.5); j++) {
        for (const v of this.cells.get(i * 64 + j) ?? []) if (!v.dead && (all || !v.flat) && (v.x - x) ** 2 + (v.z - z) ** 2 < (r + v.size * 0.5) ** 2) found.push(v);
      }
    }
    return found;
  }

  // ---- arriving ----
  // What a vegetable is like now, with its strain. In a horde the plant food does not count.
  make(kind, { x = (this.chance.fraction() * 2 - 1) * (HALF - 0.6), z = FAR + this.chance.fraction() * 2, inHorde = false, scale = 1, chip = false } = {}) {
    const k = KINDS[kind];
    let hp = k.hp, worth = k.worth, speed = k.speed;
    if (this.has(kind, 'jacket')) { hp *= 2; worth *= 2.6; }
    if (this.has(kind, 'sprint')) { speed *= 1.5; worth *= 2; }
    if (this.has(kind, 'red') || this.has(kind, 'black')) worth *= 1.5;
    if (this.has(kind, 'sweet')) worth *= 3;
    if (this.has(kind, 'giant')) { hp *= 3; worth *= 4.5; }
    if (!inHorde) { hp *= 1.5 ** this.dial; worth *= 1.62 ** this.dial; }
    hp *= (inHorde ? hordeHealth(this.done) : QUIET ** this.done) * scale;
    const v = {
      kind, x, z, hp, max: hp, speed: speed * (0.88 + this.chance.fraction() * 0.24), weight: k.weight * scale, worth: worth * scale, bite: k.bite * scale,
      size: k.size * scale ** 0.4, wet: 0, hurt: 0, wait: 0, bites: 0, wander: this.chance.fraction() * 7, inHorde, chip,
    };
    this.veg.push(v);
    return v;
  }
  arrive(kind, options = {}) {
    if (this.veg.length >= MAX_VEG) return;
    const first = this.make(kind, options);
    if (this.has(kind, 'bunch') && !options.chip) {
      for (const s of [-0.6, 0.6]) if (this.veg.length < MAX_VEG) Object.assign(this.make(kind, { ...options, x: Math.max(-HALF, Math.min(HALF, first.x + s)), z: first.z - 0.5 }), { speed: first.speed, worth: first.worth * 0.6 });
    }
  }
  pickKind() {
    const list = Object.entries(KINDS).filter(([, k]) => this.unlocked(k));
    let n = this.chance.fraction() * list.reduce((sum, [, k]) => sum + k.often, 0);
    return (list.find(([, k]) => (n -= k.often) < 0) ?? list[0])[0];
  }
  arrivals(dt) {
    const { horde } = this;
    if (horde) {
      horde.time += dt;
      while (horde.queue.length && horde.queue[0].at <= horde.time && this.veg.length < MAX_VEG - 3) {
        const next = horde.queue.shift();
        if (next.boss) this.bossArrives();
        else this.arrive(next.kind, { inHorde: true });
      }
      return;
    }
    // The noise of a rush brings more, and a cleared field fills up faster, so quick hands are paid.
    const { flow } = this.stats;
    this.spawn += dt * flow * (1 + this.heat * 0.5) * (this.standing < flow * 7 ? 1.5 : 1);
    while (this.spawn > 1) {
      this.spawn--;
      this.arrive(this.pickKind());
    }
    if ((this.goldIn -= dt) <= 0) {
      this.goldIn = this.stats.gold * (0.8 + this.chance.fraction() * 0.4);
      const side = this.chance.fraction() < 0.5 ? -1 : 1;
      this.veg.push({ kind: 'gold', gold: true, x: side * (HALF + 1.5), z: -5 - this.chance.fraction() * 8, way: -side, hp: 5, max: 5, speed: 1.9, weight: 1, worth: 0, bite: 0, size: 0.6, wet: 0, hurt: 0, wait: 0, bites: 0, wander: 0 });
      this.events.push({ type: 'gold' });
    }
  }

  // ---- hordes ----
  hordeName(n = this.done + 1) { return HORDES[n - 1] ?? `Horde ${n}`; }
  bossOf(n = this.done + 1) { return n % 3 ? null : BOSSES[(n / 3 - 1) % BOSSES.length]; }
  hordeSize(n = this.done + 1) { return Math.round(Math.min(150, 30 + n * 6) * (this.perk('festival') ? 1.5 : 1)); }
  ring() {
    if (this.horde) return false;
    const n = this.done + 1, size = this.hordeSize(n), time = 22 + Math.min(18, n), boss = this.bossOf(n);
    const queue = [];
    for (let i = 0; i < size; i++) {
      // They come in three lumps, not in an even stream.
      const lump = i % 3, at = (lump + this.chance.fraction() * 0.62) * time / 3;
      queue.push({ at, kind: this.pickKind() });
    }
    // What the horde is named after comes in numbers.
    const star = { 2: 'carrot', 4: 'onion', 5: 'carrot', 7: 'chilli', 8: 'pumpkin', 10: 'garlic', 11: 'pumpkin' }[n];
    if (star && this.unlocked(KINDS[star])) for (let i = 0; i < size; i += star === 'pumpkin' ? 7 : 2) queue[i].kind = star;
    if (boss) queue.push({ at: time * 0.45, boss: true });
    queue.sort((a, b) => a.at - b.at);
    this.horde = { n, queue, total: queue.length, time: 0, gate: this.stats.gate, max: this.stats.gate, boss: null, bitten: {} };
    // Whoever was about goes back into the ground, so that every horde meets an empty field.
    this.veg = this.veg.filter(v => v.flat);
    this.events.push({ type: 'bell', n });
    return true;
  }
  bossArrives() {
    const b = this.bossOf(this.horde.n), hp = b.hp * 10 * hordeHealth(this.done) * (1 + this.horde.n * 0.03);
    this.horde.boss = {
      kind: b.kind, boss: b.id, name: b.name, x: 0, z: FAR + 1, hp, max: hp, speed: 0.8, weight: 1e9, worth: 60, bite: 9, size: 1.7, wet: 0, hurt: 0, wait: 0, bites: 0, wander: 0,
      inHorde: true, mood: 'walk', moodFor: 5, marks: 4,
    };
    this.veg.push(this.horde.boss);
    this.events.push({ type: 'boss', name: b.name, tell: b.tell });
  }
  bossMind(v, dt) {
    v.moodFor -= dt;
    if (v.boss === 'king' || v.boss === 'jack') {
      while (v.marks > 0 && v.hp < v.max * v.marks / 5) {
        v.marks--;
        for (let i = 0; i < 5; i++) if (this.veg.length < MAX_VEG) this.make(v.boss === 'king' ? 'spud' : 'pumpkin', { x: Math.max(-HALF, Math.min(HALF, v.x + (i - 2) * 1.1)), z: Math.min(-1, v.z - 0.8), inHorde: true, scale: v.boss === 'king' ? 0.7 : 0.3, chip: true });
        this.events.push({ type: 'split', x: v.x, z: v.z });
      }
    }
    if (v.boss === 'king' || v.boss === 'queen' || v.moodFor > 0) return;
    if (v.mood === 'walk') {
      v.mood = 'glow';
      v.moodFor = 1.8;
      v.glowed = 0;
      this.events.push({ type: 'glow', x: v.x, z: v.z });
    } else if (v.mood === 'glow') {
      if (v.boss === 'don') {
        this.bitten(v, 14);
        this.events.push({ type: 'fire', x: v.x, z: v.z });
        v.mood = 'walk';
        v.moodFor = 4.5;
      } else {
        v.mood = 'charge';
        v.moodFor = 1.5;
      }
    } else {
      v.mood = 'walk';
      v.moodFor = 4;
    }
  }
  endHorde(won) {
    const { n, bitten } = this.horde, left = this.veg.filter(v => v.inHorde && !v.flat);
    this.horde = null;
    this.heat = 0;
    if (!won) {
      for (const v of left) v.dead = true;
      this.veg = this.veg.filter(v => !v.dead);
      const worst = Object.entries(bitten).sort((a, b) => b[1] - a[1])[0]?.[0];
      this.events.push({ type: 'lost', n, worst, left: left.length });
      return;
    }
    const mulch = Math.ceil(this.worth * (24 + n * 3)), seeds = 3 + Math.floor(n / 2);
    this.done = n;
    this.best = Math.max(this.best, n);
    this.mulch += mulch;
    this.seeds += seeds;
    // The quiet field gets tougher, so pay per second does too. The old rate would be too low a guess.
    const find = n % 3 === 0 ? this.dig() : null;
    const ending = n === LAST && !this.ended;
    if (n >= LAST) this.ended = true;
    this.refresh();
    this.events.push({ type: 'won', n, mulch, seeds, find, ending });
  }

  // ---- hurting ----
  bitten(v, bite) {
    this.heat *= 0.85;
    this.events.push({ type: 'bite', x: v.x, z: v.z });
    if (!this.horde) return;
    // Bites grow slower than health does, since the gate is only one of many things to buy.
    const hurt = bite * 1.4 ** (this.horde.n - 1);
    this.horde.gate -= hurt;
    this.horde.bitten[v.boss ? 'boss' : v.kind] = (this.horde.bitten[v.boss ? 'boss' : v.kind] ?? 0) + hurt;
  }
  hit(v, dmg, by) {
    if (v.dead || dmg <= 0 || (v.flat && by !== 'blades')) return;
    if (v.gold) {
      if (by !== 'you' && by !== 'blades') return;
      v.hp -= by === 'you' ? 2.5 : 9;
      if (v.hp <= 0) this.beat(v, by);
      else this.events.push({ type: 'hit', x: v.x, z: v.z, dmg: 0, by, gold: true });
      return;
    }
    if (by === 'crew' && v.stink > 0) dmg *= 0.5;
    if (by === 'you' && this.cold > 0) dmg *= 2;
    if (by === 'you' && v.mood === 'glow' && ++v.glowed >= 2) {
      v.mood = 'walk';
      v.moodFor = 6;
      dmg += v.max * 0.04;
      this.events.push({ type: 'stopped', x: v.x, z: v.z });
    }
    if (by !== 'blades' && by !== 'bees') {
      if (v.boss === 'queen') dmg = Math.min(dmg, v.max / 20);
      else if (v.kind === 'onion' && !v.boss && !this.has('onion', 'red')) dmg = Math.min(dmg, v.max / 3 + 0.001);
    }
    v.hp -= dmg;
    v.hurt = 0.14;
    if (by !== 'blades' && by !== 'scorch') this.events.push({ type: 'hit', x: v.x, z: v.z, dmg, by });
    if (v.hp <= 0) this.beat(v, by);
  }
  beat(v, by) {
    if (v.dead) return;
    v.dead = true;
    if (v.gold) {
      this.seeds += 1;
      const find = this.dig();
      this.events.push({ type: 'found', x: v.x, z: v.z, find });
      return;
    }
    if (by !== 'blades' && !v.boss) this.flatten(v);
    else this.shred(v, by === 'blades');
  }
  // Beaten, but not gone: it lies there to be swept up.
  flatten(v) {
    v.dead = false;
    v.flat = this.stats.flat;
    v.hp = v.max * 0.06;
    v.weight *= 0.4;
    v.wait = v.blown = 0;
    this.events.push({ type: 'squash', kind: v.kind, x: v.x, z: v.z, size: v.size });
    if (v.kind === 'spud' && !v.chip && this.has('spud', 'seedy')) this.chips(v);
    if (v.kind === 'chilli' && (!this.has('chilli', 'sweet') || this.has('chilli', 'ghost'))) {
      const more = this.has('chilli', 'ghost') ? 2 : 1, r = more > 1 ? 2.7 : 1.7;
      this.burst(v.x, v.z, r, v.max * 1.6 * more, 'burst');
      this.events.push({ type: 'pop', x: v.x, z: v.z, r });
    }
    if (v.kind === 'onion' && this.has('onion', 'pickled')) {
      for (const o of this.near(v.x, v.z, 2.2)) if (!o.boss) this.hit(o, o.max * 0.25, 'burst');
      this.events.push({ type: 'vinegar', x: v.x, z: v.z });
    }
  }
  pay(v, share) {
    const pay = v.worth * this.worth * share * (v.rich > 0 ? 1.5 : 1);
    this.mulch += pay;
    this.earned += pay;
    return pay;
  }
  // About one in 24 leaves a seed, and never a long dry run.
  seed(v, share) {
    this.dry += this.stats.seeds * share * (v.chip ? 0.4 : 1) * (0.5 + this.chance.fraction()) / 24;
    if (this.dry < 1) return;
    this.dry--;
    this.seeds++;
    this.events.push({ type: 'seed', x: v.x, z: v.z });
  }
  shred(v, blades) {
    const pay = this.pay(v, blades ? 1 + this.heat : 1);
    this.shredded++;
    this.seed(v, 1);
    // What is swept in feeds the rush. What walks in hardly does.
    if (blades) this.heat = Math.min(this.stats.peak, this.heat + (v.fed ? 0.2 : 0.03) / this.stats.flow * Math.min(3, v.weight * (v.flat ? 2.5 : 1)));
    if (this.horde) this.horde.gate = Math.min(this.horde.max, this.horde.gate + this.horde.max * 0.0015 * this.level('mend'));
    this.events.push({ type: 'shred', kind: v.kind, boss: v.boss, x: v.x, z: v.z, pay, size: v.size, fed: v.fed });
  }
  rot(v) {
    v.dead = true;
    this.seed(v, this.stats.field);
    this.events.push({ type: 'rot', kind: v.kind, x: v.x, z: v.z, pay: this.pay(v, this.stats.field), size: v.size });
  }
  chips(v) {
    for (const s of [-0.35, 0.35]) {
      if (this.veg.length >= MAX_VEG) return;
      const chip = this.make('spud', { x: v.x + s, z: v.z, inHorde: v.inHorde, scale: 0.6, chip: true });
      chip.hp = chip.max = v.max * 0.4;
      chip.worth = v.worth * 0.6;
    }
  }
  burst(x, z, r, dmg, by) {
    for (const v of this.near(x, z, r)) this.hit(v, dmg, by);
  }
  // A find: something new most of the time, until everything is there. Then one that can still get better.
  dig() {
    const ids = Object.keys(FINDS), fresh = ids.filter(id => !this.finds[id]), more = ids.filter(id => this.finds[id] && this.finds[id] < FIND_MAX);
    const list = fresh.length && (!more.length || this.chance.fraction() < 0.6) ? fresh : more;
    if (!list.length) {
      this.seeds += 3;
      return null;
    }
    const id = this.chance.pick(list);
    this.finds[id] = (this.finds[id] ?? 0) + 1;
    if (this.finds[id] === 1 && this.worn.length < this.stats.pockets) this.worn = [...this.worn, id];
    this.refresh();
    return { id, level: this.finds[id] };
  }

  // Seeds can be spent on a find as well. Each one makes the next dearer. Null once all are at their best.
  get digCost() {
    const sum = Object.values(this.finds).reduce((a, b) => a + b, 0);
    return sum < Object.keys(FINDS).length * FIND_MAX ? 20 + 5 * sum : null;
  }
  buyDig() {
    const cost = this.digCost;
    if (cost === null || this.seeds < cost) return null;
    this.seeds -= cost;
    return this.dig();
  }

  // ---- tricks ----
  use(id, echo = false) {
    if (!echo) {
      if (this.waits[id] > 0 || !this.unlocked(TRICKS[id])) return false;
      this.waits[id] = TRICKS[id].wait * this.stats.tricks;
      if (this.perk('echo')) this.later.push({ id, in: 2 });
    }
    const { x, z } = this.hand;
    if (id === 'muck') {
      this.burst(x, z, 3.2, this.power * 1.6, 'burst');
      if (this.level('stink')) this.puddles.push({ x, z, r: 2.8, left: 6 });
    } else if (id === 'gust') {
      for (const v of this.near(x, z, 4.6, true)) if (!v.boss) v.blown = 1.6;
    } else if (id === 'cold') this.cold = Math.max(this.cold, 5);
    else this.turbo = Math.max(this.turbo, 7);
    this.events.push({ type: 'trick', id, x, z });
    return true;
  }
  // What a trick's damage is measured by: a mix of hands and neighbours, so that it never falls behind.
  get power() {
    return this.stats.thump * 4 + this.stats.crew * (8 + this.troops.reduce((sum, t) => sum + CREW[t.kind].dmg, 0) * 0.5);
  }

  // ---- every moment ----
  step(dt) {
    this.time += dt;
    this.arrivals(dt);
    this.sort();
    this.handWork(dt);
    this.walk(dt);
    this.chew(dt);
    this.crewWork(dt);
    this.fly(dt);
    for (const p of this.puddles) {
      p.left -= dt;
      this.burstSlow(p, dt);
    }
    this.puddles = this.puddles.filter(p => p.left > 0);
    for (const e of this.later) if ((e.in -= dt) <= 0) this.use(e.id, true);
    this.later = this.later.filter(e => e.in > 0);
    for (const id in this.waits) this.waits[id] = Math.max(0, this.waits[id] - dt);
    this.heat *= Math.exp(-dt / this.stats.fade);
    this.turbo = Math.max(0, this.turbo - dt);
    this.cold = Math.max(0, this.cold - dt);
    this.veg = this.veg.filter(v => !v.dead);
    const flat = this.veg.filter(v => v.flat);
    this.standing = this.veg.length - flat.length;
    for (let i = 0; i < flat.length - MAX_FLAT; i++) flat[i].flat = Math.min(flat[i].flat, 0.2);
    if (this.horde) {
      if (this.horde.gate <= 0) this.endHorde(false);
      else if (!this.horde.queue.length && !this.veg.some(v => v.inHorde && !v.flat)) this.endHorde(true);
    } else if ((this.lookIn -= dt) <= 0) {
      this.lookIn = 10;
      this.rate += (this.earned / 10 - this.rate) * (this.rate ? 0.2 : 1);
      this.earned = 0;
    }
    if (this.horde) this.earned = 0;
  }
  burstSlow(p, dt) {
    for (const v of this.near(p.x, p.z, p.r)) this.hit(v, this.power * 0.35 * dt, 'scorch');
  }
  handWork(dt) {
    const h = this.hand, { stats } = this;
    let dx = h.toX - h.x, dz = h.toZ - h.z;
    const far = Math.hypot(dx, dz), most = 28 * dt;
    if (far > most) { dx *= most / far; dz *= most / far; }
    h.x += dx;
    h.z += dz;
    const moved = Math.hypot(dx, dz);
    // A flick is swept to its end, even though the finger has gone.
    if (h.flick > 0 && !h.down) h.flick = far > 0.15 ? h.flick - dt : 0;
    if (!h.down && !(h.flick > 0)) {
      h.beat = Math.min(h.beat, 0.08);
      h.row = 0;
      return;
    }
    // Dragging sweeps along what is inside. Holding still thumps.
    h.speed = (h.speed ?? 0) + (moved / dt - (h.speed ?? 0)) * Math.min(1, dt * 14);
    if (moved > 0.001) {
      const inside = this.near(h.x - dx, h.z - dz, stats.reach, true), load = inside.reduce((sum, v) => sum + (v.boss ? 0 : v.weight), 0), share = Math.min(1, stats.grip / Math.max(0.01, load));
      const bruise = this.level('bruise') * 0.25 * stats.thump;
      for (const v of inside) {
        if (v.boss) continue;
        const k = share * Math.min(1, stats.grip / (v.weight * 1.6));
        v.x = Math.max(-HALF, Math.min(HALF, v.x + dx * k));
        v.z = Math.max(FAR, Math.min(0, v.z + dz * k));
        v.swept = 0.4;
        if (bruise) this.hit(v, bruise * moved * k, 'scorch');
      }
    }
    if (h.speed > 2.5 || !h.down) {
      h.row = 0;
      h.beat = Math.min(h.beat, 0.1);
      return;
    }
    if ((h.beat -= dt) > 0) return;
    h.beat += stats.beat;
    h.row++;
    const dmg = stats.thump * (this.level('wind') ? Math.min(3, 0.75 + h.row * 0.25) : 1);
    const list = this.near(h.x, h.z, stats.reach);
    for (const v of list) {
      this.hit(v, dmg, 'you');
      if (!v.boss && !v.dead) v.z = Math.max(FAR, v.z - 0.12 / Math.max(1, v.weight));
    }
    const ring = this.level('quake');
    if (ring) for (const v of this.near(h.x, h.z, stats.reach * 2)) if (!list.includes(v)) this.hit(v, dmg * 0.2 * ring, 'you');
    this.events.push({ type: 'thump', x: h.x, z: h.z, n: list.length, row: h.row });
  }
  walk(dt) {
    if ((this.smell -= dt) <= 0) {
      this.smell = 0.25;
      for (const g of this.veg) {
        if (g.boss || g.flat) continue;
        if (g.kind === 'garlic') {
          if (!this.has('garlic', 'black')) for (const v of this.near(g.x, g.z, STINK)) v.stink = 0.4;
          if (this.has('garlic', 'rich')) for (const v of this.near(g.x, g.z, STINK, true)) v.rich = 0.4;
        } else if (g.kind === 'pumpkin' && this.has('pumpkin', 'lantern')) for (const v of this.near(g.x, g.z, 2)) if (v !== g && !v.gold) this.hit(v, v.max * 0.05, 'scorch');
      }
    }
    const suck = this.level('suck') * 2, slope = this.level('slope') * 0.55, twin = this.perk('twin');
    for (const v of this.veg) {
      if (v.dead) continue;
      v.hurt = Math.max(0, v.hurt - dt);
      v.wet = Math.max(0, v.wet - dt);
      if (v.stink) v.stink = Math.max(0, v.stink - dt);
      if (v.rich) v.rich = Math.max(0, v.rich - dt);
      if (v.swept) v.swept = Math.max(0, v.swept - dt);
      if (v.gold) {
        if (!v.swept) v.x += v.way * v.speed * dt;
        if (Math.abs(v.x) > HALF + 2) v.dead = true;
        if (v.z > -0.4) this.hit(v, 1, 'blades');
        continue;
      }
      if (v.flat) {
        const slide = slope + (v.blown > 0 ? 9 : 0) + (v.z > -suck ? 3 : 0);
        v.blown = Math.max(0, (v.blown ?? 0) - dt);
        if (slide) v.z = Math.min(0, v.z + slide * dt);
        if (v.z <= -0.55 && !v.swept && (v.flat -= dt) <= 0) this.rot(v);
        continue;
      }
      if (v.boss) this.bossMind(v, dt);
      if (v.dead) continue;
      let speed = v.speed * (v.wet ? 0.65 : 1) * (this.cold ? 0.15 : 1);
      if (v.mood === 'glow') speed = 0;
      else if (v.mood === 'charge') speed *= 6;
      if (v.blown > 0) {
        v.blown -= dt;
        speed = 9 / Math.max(1, v.weight * 0.5);
      } else if (suck && v.z > -suck && !v.boss) speed += 2.5;
      v.z = Math.min(0, v.z + speed * dt);
      v.x += Math.sin(v.wander + this.time * 0.7) * 0.18 * dt;
      if (twin && Math.abs(v.z - TWIN_AT) < 0.5) this.hit(v, this.stats.blades * 1.2 * dt, 'scorch');
      // Make room for each other.
      const list = this.cells.get(this.cell(v.x, v.z));
      if (list) for (let i = 0; i < list.length && i < 14; i++) {
        const o = list[i];
        if (o === v || o.dead || o.flat) continue;
        const ox = v.x - o.x, oz = v.z - o.z, want = (v.size + o.size) * 0.85, d = ox * ox + oz * oz;
        if (d >= want * want) continue;
        const gap = Math.sqrt(d) || 0.01, push = Math.min(0.12, (want - gap) * 0.25) * (o.weight >= v.weight ? 1 : 0.2);
        if (v.boss) continue;
        v.x += (ox / gap || (v.wander > 3.5 ? 1 : -1)) * push;
        v.z = Math.min(0, v.z + oz / gap * push * 0.7);
      }
      v.x = Math.max(-HALF, Math.min(HALF, v.x));
    }
  }
  chew(dt) {
    const { stats } = this;
    const at = this.veg.filter(v => !v.dead && !v.gold && v.z > -0.55).sort((a, b) => b.wait - a.wait);
    const fast = this.turbo ? 3 : 1, maws = stats.maws * (this.turbo ? 2 : 1), hot = this.level('hot') ? 1 + this.heat : 1;
    this.busy = Math.min(1, at.length / maws);
    this.waiting = Math.max(0, at.length - maws);
    at.forEach((v, i) => {
      v.wait += dt;
      v.chewed = i < maws;
      if (v.swept) v.fed = true; // swept in, not walked in
      if (v.chewed) this.hit(v, stats.blades * fast * hot * dt, 'blades');
      if (v.dead || v.flat || v.wait < PATIENCE) return;
      v.bites -= dt;
      if (v.bites > 0) return;
      v.bites = 1;
      this.bitten(v, v.bite);
    });
    for (const v of this.veg) if (v.z <= -0.55) { v.wait = 0; v.chewed = false; }
  }
  // The neighbours look at a few of the crowd and take the one that has come furthest.
  target(t, spec) {
    const { veg, hand } = this;
    const ok = v => !v.dead && !v.gold && !v.flat && v.z > -spec.range + 2 && (t.kind !== 'mortar' || v.z < -3);
    if (hand.down && this.level('rally')) {
      const inside = this.near(hand.x, hand.z, this.stats.reach * 1.2).filter(ok);
      if (inside.length) return this.chance.pick(inside);
    }
    let best = null;
    for (let i = 0; i < 7 && veg.length; i++) {
      const v = this.chance.pick(veg);
      if (ok(v) && (!best || v.z - Math.abs(v.x - t.x) * 0.4 > best.z - Math.abs(best.x - t.x) * 0.4)) best = v;
    }
    return best;
  }
  crewWork(dt) {
    // A rush cheers them on.
    const pace = this.stats.pace * (1 + this.heat * CHEER);
    for (const t of this.troops) {
      t.fired += dt;
      if ((t.wait -= dt * pace) > 0) continue;
      const spec = CREW[t.kind], wide = t.kind === 'hose' && this.level('nozzle');
      const v = this.target(t, wide ? { range: spec.range + 4 } : spec);
      if (!v || this.shots.length >= MAX_SHOTS) {
        t.wait = 0.2;
        continue;
      }
      t.wait += spec.every;
      if (t.wait < 0) t.wait = 0;
      t.fired = 0;
      t.look = Math.atan2(v.x - t.x, t.z - v.z);
      const lucky = this.chance.fraction() < this.stats.lucky;
      const shot = { kind: t.kind, x: t.x, z: t.z, toX: v.x, toZ: v.z + v.speed * spec.fly * 0.8, target: v, t: 0, last: spec.fly * (0.7 + Math.abs(t.z - v.z) / 40), dmg: spec.dmg * this.stats.crew * (lucky ? 4 : 1), lucky };
      this.shots.push(shot);
      if (t.kind === 'pea' && this.level('pods')) this.shots.push({ ...shot, t: -0.09, x: t.x + 0.2 });
      this.events.push({ type: 'shoot', kind: t.kind });
    }
  }
  fly(dt) {
    const landed = [];
    for (const s of this.shots) {
      s.t += dt;
      if (s.kind !== 'mortar' && s.kind !== 'chunk' && s.target && !s.target.dead && !s.target.flat) { s.toX = s.target.x; s.toZ = s.target.z; }
      if (s.t >= s.last) landed.push(s);
    }
    if (!landed.length) return;
    this.shots = this.shots.filter(s => s.t < s.last);
    for (const s of landed) this.land(s);
  }
  land(s) {
    if (s.kind === 'pea') {
      const v = s.target.dead || s.target.flat ? this.near(s.toX, s.toZ, 0.8)[0] : s.target;
      if (v) this.hit(v, s.dmg, 'crew');
    } else if (s.kind === 'hose') {
      for (const v of this.near(s.toX, s.toZ, this.level('nozzle') ? 1.8 : 1.2)) {
        this.hit(v, s.dmg, 'crew');
        v.wet = 1.2;
      }
    } else if (s.kind === 'fork') {
      // Along the line it flew, and a bit further.
      const dx = s.toX - s.x, dz = s.toZ - s.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      const row = [];
      for (const v of this.veg) {
        const ox = v.x - s.x, oz = v.z - s.z, on = ox * ux + oz * uz;
        if (!v.dead && !v.gold && !v.flat && on > 0 && on < len + 4 && Math.abs(ox * uz - oz * ux) < 0.35 + v.size * 0.6) row.push([on, v]);
      }
      row.sort((a, b) => a[0] - b[0]);
      row.slice(0, 6).forEach(([, v], i) => this.hit(v, s.dmg * (this.level('prongs') ? 1 + i * 0.35 : 1), 'crew'));
      this.events.push({ type: 'pierce', x: s.toX + ux * 4, z: s.toZ + uz * 4 });
    } else if (s.kind === 'mortar' || s.kind === 'chunk') {
      const r = s.kind === 'mortar' ? 2.1 : 1.3;
      this.burst(s.toX, s.toZ, r, s.dmg, 'crew');
      this.events.push({ type: 'boom', x: s.toX, z: s.toZ, r });
      if (s.kind === 'mortar' && this.level('cluster')) for (let i = 0; i < 3 && this.shots.length < MAX_SHOTS; i++) {
        const a = i * 2.09 + this.chance.fraction();
        this.shots.push({ kind: 'chunk', x: s.toX, z: s.toZ, toX: s.toX + Math.cos(a) * 2.2, toZ: Math.min(-0.5, s.toZ + Math.sin(a) * 2.2), t: 0, last: 0.4, dmg: s.dmg * 0.4 });
      }
    } else {
      let v = s.target.dead || s.target.flat ? this.near(s.toX, s.toZ, 1.5)[0] : s.target;
      const seen = [];
      for (let i = this.level('nectar') ? 8 : 4; v && i > 0; i--) {
        this.hit(v, s.dmg, 'bees');
        seen.push(v);
        this.events.push({ type: 'sting', x: v.x, z: v.z });
        v = this.near(v.x, v.z, 2.4).find(o => !seen.includes(o) && !o.gold);
      }
    }
  }
}

// ---- reading a save ----
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
const amount = v => (Number.isFinite(v) && v >= 0 ? v : 0);
const levels = (data, known) => {
  const out = {};
  for (const [id, max] of known) if (whole(data?.[id], 1, max)) out[id] = data[id];
  return out;
};
// Takes whatever makes sense, and the start of a new game for the rest.
function checkState(data) {
  const s = freshState();
  if (!data || typeof data !== 'object') return s;
  for (const key of ['mulch', 'rate', 'time', 'dry']) s[key] = amount(data[key]);
  for (const key of ['seeds', 'rosettes', 'shredded']) s[key] = Math.floor(amount(data[key]));
  s.ended = data.ended === true;
  s.done = whole(data.done, 0, 500) ? data.done : 0;
  s.best = Math.max(s.done, whole(data.best, 0, 500) ? data.best : 0);
  s.season = whole(data.season, 1, 1e6) ? data.season : 1;
  s.tree = levels(data.tree, TREE.map(n => [n.id, Math.min(n.max, 500)]));
  s.crew = levels(data.crew, Object.keys(CREW).map(id => [id, CREW_MAX]));
  s.finds = levels(data.finds, Object.keys(FINDS).map(id => [id, FIND_MAX]));
  s.perks = levels(data.perks, PERKS.map(p => [p.id, p.max]));
  s.dial = whole(data.dial, 0, s.tree.feed ?? 0) ? data.dial : 0;
  if (Array.isArray(data.worn)) s.worn = [...new Set(data.worn)].filter(id => typeof id === 'string' && s.finds[id]).slice(0, 3 + (s.tree.pocket ?? 0));
  for (const [kind, list] of Object.entries(STRAINS)) {
    const mine = Array.isArray(data.strains?.[kind]) ? list.map(x => x.id).filter(id => data.strains[kind].includes(id)) : [];
    if (mine.length) s.strains[kind] = s.perks.cross ? mine : mine.slice(0, 1);
  }
  return s;
}

// ---- a player for the check, and for the picture behind the title ----
// `skill`: 'keen' sweeps and thumps, 'thump' only holds still, 'idle' only spends.
class Pilot {
  constructor(sim, skill = 'keen', every = 0.35) {
    Object.assign(this, { sim, skill, every, wait: 0, shop: 0, drag: 0, tried: -1, lastTry: -99 });
  }
  step(dt) {
    const { sim } = this;
    if (this.skill !== 'idle') this.play(dt);
    if ((this.shop -= dt) > 0) return;
    this.shop = 2;
    this.spend();
    // Rings the bell once a few more things have been bought than at the last try.
    const might = this.might();
    if (!sim.horde && might >= this.tried && sim.time - this.lastTry > 40) {
      this.tried = might + 5;
      this.lastTry = sim.time;
      sim.ring();
    }
  }
  might() { return Object.values(this.sim.tree).reduce((a, b) => a + b, 0) + Object.values(this.sim.crew).reduce((a, b) => a + b, 0); }
  options() {
    const { sim } = this;
    return [
      ...TREE.filter(n => sim.nodeState(n) === 'open').map(n => ({ cost: sim.nodeCost(n), buy: () => sim.buyNode(n.id) })),
      ...Object.keys(CREW).filter(k => sim.unlocked(CREW[k]) && (sim.crew[k] ?? 0) < CREW_MAX).map(k => ({ cost: sim.crewCost(k), buy: () => sim.hire(k) })),
    ].sort((a, b) => a.cost - b.cost);
  }
  spend() {
    const { sim } = this;
    for (let i = 0; i < 20; i++) if (!this.options()[0]?.buy()) break;
    for (const kind in STRAINS) if (sim.unlocked(KINDS[kind]) && !sim.strains[kind]) sim.pickStrain(kind, STRAINS[kind][0].id);
    // Plant food only as far as the blades can follow.
    if (!sim.horde) sim.setDial(sim.waiting > 6 ? sim.dial - 1 : sim.waiting < 1 && sim.busy < 0.6 ? sim.dial + 1 : sim.dial);
    for (const p of PERKS) sim.buyPerk(p.id);
  }
  play(dt) {
    const { sim } = this, h = sim.hand;
    if (this.drag > 0) {
      this.drag -= dt;
      h.toZ = Math.min(0, h.toZ + 9 * dt);
      if (h.toZ < 0 && this.drag > 0) return;
      this.drag = 0;
      this.wait = 0;
    }
    if ((this.wait -= dt) > 0) return;
    this.wait = this.every;
    const gold = sim.veg.find(v => v.gold && Math.abs(v.x) < HALF);
    const boss = sim.horde?.boss;
    if (gold || (boss && !boss.dead && boss.mood === 'glow')) {
      const v = gold ?? boss;
      Object.assign(h, { toX: v.x, toZ: v.z, down: true });
      return;
    }
    // The best place: a heap to sweep up, or else a crowd to thump.
    let best = null, most = 0;
    const { maws, reach, grip } = sim.stats, danger = sim.horde && sim.waiting > 0, sweeps = this.skill === 'keen' && sim.waiting < maws && !danger;
    for (let i = 0; i < 16 && sim.veg.length; i++) {
      const c = sim.chance.pick(sim.veg);
      if (c.z > -1.2 || c.z < -15 || (c.flat && !sweeps)) continue;
      const list = sim.near(c.x, c.z, reach, true).filter(v => !!v.flat === !!c.flat && !v.boss);
      const score = list.length * (c.flat ? 1.6 : 1) + 0.1 * c.z;
      if (score > most && (!c.flat || list.reduce((sum, v) => sum + v.weight, 0) < grip * 1.6)) { most = score; best = { x: c.x, z: c.z, sweep: !!c.flat }; }
    }
    if (!best) { h.down = false; return; }
    Object.assign(h, { toX: best.x, toZ: best.z });
    if (best.sweep) {
      h.x = best.x;
      h.z = best.z;
      this.drag = -best.z / 9 + 0.1;
    }
    h.down = true;
    if (sim.horde || this.skill === 'keen') {
      if (most > 4 || sim.horde) sim.use('muck');
      if (sim.waiting < maws) sim.use('gust');
      if (sim.horde && sim.veg.length > 25) sim.use('cold');
      if (sim.waiting > 2) sim.use('turbo');
    }
  }
}
