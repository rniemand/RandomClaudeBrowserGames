// Rules, balance and saves. No drawing or browser features, so Node can play it (tools/balance.mjs).
// `Sim` is the game. It pushes to `sim.events`, which main.js turns into sound and pictures.
//
// Distances are in units of about a hand's width. x runs along the canal, y runs down from the water's surface at 0.

// ---------------------------------------------------------------- numbers

const WEIGHT = tier => 0.2 * 3 ** tier;
const VALUE = tier => 3.1 ** tier;
const SIZE = [2.7, 3.1, 3.7, 4.6, 5.6, 6.6, 7.8, 9.4, 12];

const MAGNET = 4.2; // half the width of the magnet
const LIFT = 1.2; // kg, before upgrades
const REACH = 6.5;
const SPEED = 62;
const OVER = 1.5; // a line can be loaded to this many times its lift, for a moment
const PER_THING = 0.06; // each thing in a haul after the first adds this to its worth
const REUNION_PAY = 0.6; // and each reunion this
const REUNION_BONUS = 0.05; // for good, on all money, for each reunion found
const FIND_BONUS = 0.01; // the same for each kind of thing found
const SHINY = 10;
const CROWD = 0.07; // each thing landed also pays this many seconds of what the helpers earn, so that hauling never stops mattering
const DOG_WAITS = 5; // seconds without a hand on the line
const MUD_TIME = 14;
const FRIDGE_COLUMNS = 3;
const FRIDGE_MOST = 12;

// The canal, in order. One place from each step is chosen each time round.
const PLACES = {
  basin: { name: 'Tanner’s Basin', step: 0, width: 170, depth: 100, trait: 'Calm', text: 'Quiet water, and a hundred years of rubbish.' },
  station: { name: 'Station Cut', step: 1, width: 175, depth: 102, trait: 'Trains', text: 'Every 40 seconds a train crosses the bridge and shakes things loose.' },
  market: { name: 'Market Lock', step: 1, width: 175, depth: 98, trait: 'Current', text: 'When the lock opens, the current sweeps everything into a heap by the gate.' },
  gasworks: { name: 'Gasworks Bend', step: 2, width: 170, depth: 106, trait: 'Dark and live', text: 'Pitch dark but for your lamp. The water is electric: the coil charges three times as fast, and wakes by itself.' },
  cathedral: { name: 'Cathedral Reach', step: 2, width: 180, depth: 108, trait: 'Echo', text: 'It echoes. A haul worth more than the one before pays half as much again.' },
  harbour: { name: 'Harbour Mouth', step: 3, width: 185, depth: 108, trait: 'Tide', text: 'The tide goes in and out. Low water makes short trips, and it uncovers old bombs.' },
  moat: { name: 'Castle Moat', step: 3, width: 175, depth: 104, trait: 'Pike', text: 'A very old pike lives here. It knocks things off your line, but it also stirs up the bed.' },
  sea: { name: 'The Sea', step: 4, width: 200, depth: 130, trait: 'Deep', text: 'Nobody knew that it had a plug. Shiny things are three times as common.' },
};
const STEPS = 5;
const PLUGS = [50, 500, 5000, 35000, 150000]; // kg, the first time round
const PLUG_GROW = 1.8; // and each one after those is this many times heavier than the last
const LOOSENS = 0.955; // a minute here leaves the plug with this much of its hold
const LOOSENS_AWAY = 0.08; // a minute away counts as this much of one
const WORD = 0.25; // each canal drained adds this to all money, for good
const LAP_COST = 3; // and everything costs this many times more

// Bought with money, and left behind when the canal drains.
const GEAR = {
  lift: { name: 'Stronger magnet', text: 'Lifts 20% more', cost: 8, grow: 1.55, max: 200 },
  reach: { name: 'Wider pull', text: 'Things come from further away', cost: 15, grow: 1.6, max: 25 },
  winch: { name: 'Oiled winch', text: 'The magnet moves faster, above all when loaded', cost: 12, grow: 1.8, max: 15 },
  rake: { name: 'Long rake', text: 'Turns up older, heavier, dearer things', cost: 40, grow: 3.4, max: 24 },
  stir: { name: 'Stir the silt', text: 'More things on the bed, and new ones sooner', cost: 30, grow: 1.85, max: 25 },
  price: { name: 'Wire brush', text: 'Clean things sell for 12% more', cost: 60, grow: 1.7, max: 200 },
  dog: { name: 'Rusty the dog', text: 'Takes the line when you let go of it', cost: 150, grow: 4, max: 10 },
  coil: { name: 'Coil', text: 'Hauls charge it. Set it off for a huge pull', cost: 600, grow: 5, max: 8 },
};
// People and machines that earn by themselves. `side` is what each one also does.
const HANDS = {
  nipper: { name: 'Nippers', one: 'nipper', text: 'Kids with a magnet on a string', side: 'They also throw things in: 1% more turns up for each', cost: 25, earns: 0.4 },
  angler: { name: 'Old hands', one: 'old hand', text: 'They have the hat, the flask and the patience', side: 'They know people: notices pay 1% more for each', cost: 400, earns: 2.6 },
  barge: { name: 'Barges', one: 'barge', text: 'A narrowboat with a grapple on the front', side: 'Things fall off them: 3% more from passing boats for each', cost: 7000, earns: 20 },
  crane: { name: 'Cranes', one: 'crane', text: 'From a man who did not want to be asked', side: 'It holds your line: 2% more lift for each', cost: 130000, earns: 160 },
};
const HAND_GROW = 1.15;
const HAND_STEP = 25; // a kind earns double for every 25 of it

// Magnets for the fridge door. `text` gets the strength, which is 1 for a new one without neighbours that matter.
const pc = n => `${Math.round(n * 100)}%`;
const CHARMS = {
  horseshoe: { name: 'Horseshoe', text: p => `Lifts ${pc(0.6 * p)} more` },
  banana: { name: 'Banana', text: p => `All money +${pc(0.6 * p)}` },
  octopus: { name: 'Octopus', text: p => `Pulls from ${pc(0.6 * p)} further away` },
  rocket: { name: 'Rocket', text: p => `The magnet moves ${pc(0.6 * p)} faster` },
  bee: { name: 'Bee', text: p => `Helpers earn ${pc(0.8 * p)} more` },
  boat: { name: 'Little boat', text: p => `Boats pass ${pc(1.5 * p)} more often` },
  rainbow: { name: 'Rainbow', text: p => `Each different kind of thing in a haul adds ${pc(0.05 * p)}` },
  grapes: { name: 'Grapes', text: p => `Each thing in a haul adds ${pc(0.7 * p)} more than usual` },
  heart: { name: 'Heart', text: p => `Reunions add ${pc(1.5 * p)} more` },
  sun: { name: 'Sun', text: p => `Shiny things turn up ${pc(2 * p)} more often` },
  letter: { name: 'Letter A', text: p => `Start with ${Math.round(2 * p)} levels of the magnet, the rake, the silt and the brush` },
  bone: { name: 'Bone', text: p => `Rusty comes free and works ${pc(0.6 * p)} faster` },
  bolt: { name: 'Lightning', text: p => `The coil comes free and charges ${pc(1.5 * p)} faster. The haul it helps with pays ${pc(0.6 * p)} more` },
  tulip: { name: 'Tulip', text: p => `${pc(0.35 * p)} more turns up on the bed` },
  timer: { name: 'Egg timer', text: p => `An overloaded line holds ${pc(p)} longer, and overloaded hauls pay ${pc(0.4 * p)} more` },
  postcard: { name: 'Postcard', text: p => `Notices pay ${pc(1.5 * p)} more` },
  bus: { name: 'Red bus', text: p => `Helpers and gear cost ${pc(1 - 1 / (1 + 0.22 * p))} less` },
  moon: { name: 'Moon', text: p => `Helpers work ${Math.round(8 * p)} hours longer while you are away, and earn ${pc(0.8 * p)} more then` },
  skull: { name: 'Skull', text: p => `Bombs are ${pc(1.5 * p)} more common, and a blast throws up ${Math.round(12 * p)} more things` },
  frame: { name: 'Photo of you all', text: p => `Magnets next to it are ${pc(0.35 * p)} stronger`, near: true },
  arrow: { name: 'Arrow', text: p => `The magnet to its right is ${pc(0.9 * p)} stronger`, near: true },
  menu: { name: 'Takeaway menu', text: p => `All money +${pc(0.25 * p)} for each magnet next to it`, near: true },
};
// One for each time the sea is drained. They have a shelf of their own.
const GOLDS = {
  pot: { name: 'Gold teapot', text: 'Helpers earn four times as much' },
  whale: { name: 'Gold whale', text: 'Hauls are worth twice as much' },
  compass: { name: 'Gold compass', text: 'Pick from five fridge magnets instead of three' },
  fish: { name: 'Gold herring', text: 'Every magnet on the door is 40% stronger' },
  hand: { name: 'Gold hand', text: 'Lifts three times as much' },
};

// ---------------------------------------------------------------- small helpers

const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const around = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
for (const k in THINGS) {
  const t = THINGS[k];
  t.id = k;
  t.kg = WEIGHT(t.tier) * (0.85 + 0.05 * (k.length % 7));
  t.value = VALUE(t.tier) * (t.worth ?? 1);
  t.r = SIZE[t.tier];
}
const reunionsIn = counts => Object.keys(REUNIONS).filter(r => Object.entries(REUNIONS[r].needs).every(([k, n]) => (counts[k] ?? 0) >= n));
const countOf = list => {
  const counts = {};
  for (const it of list) counts[it.kind] = (counts[it.kind] ?? 0) + 1;
  return counts;
};
const isFinitePositive = v => Number.isFinite(v) && v >= 0;

const SAVE_VERSION = 1;

class Sim {
  constructor(saved) {
    this.chance = Math.random;
    this.events = [];
    this.place = 'basin';
    this.lap = 0;
    this.drained = 0; // plugs pulled in all
    this.fridge = []; // { id, level, slot }
    this.golds = [];
    this.polish = 0;
    this.finds = {}; // kind: how many were landed
    this.reunions = {};
    this.stats = { things: 0, best: 0, bestMoney: 0, snaps: 0, notices: 0, blasts: 0, time: 0 };
    this.settings = { sound: true };
    this.phase = 'play'; // play, drain, mud, or between
    this.gifts = [];
    this.routes = [];
    this.begin();
    if (saved) this.load(saved);
    this.refresh();
    this.fill();
  }

  // ---------------------------------------------------------------- one stretch of canal

  begin() {
    this.money = 0;
    this.earned = 0;
    this.gear = Object.fromEntries(Object.keys(GEAR).map(k => [k, 0]));
    this.hands = Object.fromEntries(Object.keys(HANDS).map(k => [k, 0]));
    this.time = 0;
    this.loosened = 0;
    this.phase = 'play';
    this.items = [];
    this.stuck = [];
    this.magnet = { x: PLACES[this.place].width / 2, y: -8, vx: 0, vy: 0, swing: 0, spin: 0 };
    this.target = { x: this.magnet.x, y: -8 };
    this.held = false;
    this.idle = 0;
    this.strain = 0;
    this.charge = 0;
    this.pulse = 0;
    this.pulsed = false;
    this.notice = null;
    this.noticeIn = 25;
    this.boatIn = 50;
    this.traitIn = 20;
    this.current = 0;
    this.lastHaul = 0;
    this.pike = { x: 0, y: 60, way: 1, rest: 0 };
    this.plug = { x: Math.round(PLACES[this.place].width * 0.72), held: 0 };
    this.haulPay = 0;
    this.pilotGoal = null;
    this.refresh();
    const free = this.fx.start;
    for (const k of ['lift', 'rake', 'stir', 'price']) this.gear[k] = free;
    if (this.fx.freeDog) this.gear.dog = 1;
    if (this.fx.freeCoil || this.place === 'gasworks') this.gear.coil = 1;
    this.refresh();
  }
  get where() {
    return PLACES[this.place];
  }
  get plugKg() {
    const n = this.where.step + this.lap * STEPS;
    const full = n < STEPS ? PLUGS[n] : PLUGS[STEPS - 1] * PLUG_GROW ** (n - STEPS + 1);
    return full * Math.max(1e-6, LOOSENS ** (this.loosened / 60));
  }
  bed(x) {
    const w = this.where;
    const seed = this.where.name.length;
    return w.depth - 3 * Math.sin(x / 17 + seed) - 2 * Math.sin(x / 7.3 + seed * 2) - 9 * Math.max(0, 1 - x / 16) - 9 * Math.max(0, 1 - (w.width - x) / 16);
  }
  // The height of the water, which only the tide moves.
  get surface() {
    return this.place === 'harbour' ? 17 - 17 * Math.cos(this.time / 11) : 0;
  }

  // ---------------------------------------------------------------- what everything adds up to

  powerOf(charm) {
    let p = 1 + 0.25 * (charm.level - 1);
    if (this.golds.includes('fish')) p *= 1.4;
    return p;
  }
  // How strong each magnet on the door is, neighbours included. Neighbours do not boost each other's boosts.
  powers() {
    const at = {};
    const door = this.fridge.filter(c => c.slot >= 0);
    for (const c of door) at[c.slot] = c;
    const beside = s => [s % FRIDGE_COLUMNS ? s - 1 : -1, s % FRIDGE_COLUMNS < FRIDGE_COLUMNS - 1 ? s + 1 : -1, s - FRIDGE_COLUMNS, s + FRIDGE_COLUMNS].map(n => at[n]).filter(Boolean);
    const powers = {};
    for (const c of door) {
      let more = 1;
      if (!['frame', 'arrow'].includes(c.id)) {
        for (const n of beside(c.slot)) {
          if (n.id === 'frame') more += 0.35 * this.powerOf(n);
          if (n.id === 'arrow' && n.slot === c.slot - 1) more += 0.9 * this.powerOf(n);
        }
      }
      powers[c.id] = this.powerOf(c) * more;
    }
    const menu = door.find(c => c.id === 'menu');
    return { ...powers, besideMenu: menu ? beside(menu.slot).length : 0 };
  }
  refresh() {
    const p = this.powers();
    const has = id => p[id] ?? 0;
    const gold = id => this.golds.includes(id);
    const g = this.gear;
    const h = this.hands;
    const w = this.where;
    const extra = 1 + 0.01 * h.nipper;
    const fx = (this.fx = {});
    fx.start = Math.round(2 * has('letter'));
    fx.freeDog = has('bone') > 0;
    fx.freeCoil = has('bolt') > 0;
    fx.lift = LIFT * 1.2 ** g.lift * (1 + 0.6 * has('horseshoe')) * (1 + 0.02 * h.crane) * (gold('hand') ? 3 : 1);
    fx.reach = REACH * (1 + 0.1 * g.reach) * (1 + 0.6 * has('octopus'));
    fx.speed = SPEED * (1 + 0.08 * g.winch) * (1 + 0.6 * has('rocket'));
    fx.drag = 0.42 / (1 + 0.15 * g.winch);
    // Past the heaviest tier of a place the rake only makes things dearer, or one kind would crowd out the rest.
    const top = Math.max(...Object.values(THINGS).filter(t => !t.place || t.place === this.place).map(t => t.tier)) - 1.2;
    const deep = 0.35 + 0.42 * g.rake;
    fx.rake = Math.min(top, deep);
    fx.old = 1.35 ** Math.max(0, deep - top);
    fx.most = Math.min(110, Math.round((28 + 3 * g.stir) * (1 + 0.35 * has('tulip'))));
    fx.refill = (1.4 + 0.28 * g.stir) * (1 + 0.35 * has('tulip')) * extra;
    fx.known = (1 + WORD * this.drained) * (1 + REUNION_BONUS * Object.keys(this.reunions).length + FIND_BONUS * Object.keys(this.finds).length);
    fx.money = 1.12 ** g.price * fx.known * (1 + 0.6 * has('banana')) * (1 + 0.25 * has('menu') * p.besideMenu);
    fx.haul = gold('whale') ? 2 : 1;
    fx.perThing = PER_THING * (1 + 0.7 * has('grapes'));
    fx.perKind = 0.05 * has('rainbow');
    fx.reunion = REUNION_PAY * (1 + 1.5 * has('heart'));
    fx.shiny = 0.012 * (1 + 2 * has('sun')) * (this.place === 'sea' ? 3 : 1);
    fx.dog = g.dog ? Math.min(1, 0.4 + 0.07 * g.dog) * (1 + 0.6 * has('bone')) : 0;
    fx.coilNeeds = 26 / (1 + 0.15 * (g.coil - 1)) / (1 + 1.5 * has('bolt')) / (this.place === 'gasworks' ? 3 : 1);
    fx.coilReach = 3 + 0.3 * g.coil;
    fx.pulsePay = 1 + 0.6 * has('bolt');
    fx.hold = 1 + has('timer');
    fx.overPay = 1 + 0.4 * has('timer');
    fx.cards = 1 + 1.5 * has('postcard');
    fx.notice = fx.cards * (1 + 0.01 * h.angler);
    fx.boats = 1 + 1.5 * has('boat');
    fx.boatLoad = 1 + 0.03 * h.barge;
    fx.bombs = (1 + 1.5 * has('skull')) * (this.place === 'harbour' ? 2.5 : 1);
    fx.blast = 8 + Math.round(12 * has('skull'));
    fx.cheap = LAP_COST ** this.lap / (1 + 0.22 * has('bus'));
    fx.helpers = (1 + 0.8 * has('bee')) * (gold('pot') ? 4 : 1);
    fx.awayHours = 10 + 8 * has('moon');
    fx.awayPay = 1 + 0.8 * has('moon');
    let earns = 0;
    fx.each = {};
    for (const k in HANDS) {
      fx.each[k] = HANDS[k].earns * 2 ** Math.floor(h[k] / HAND_STEP) * fx.money * fx.helpers;
      earns += fx.each[k] * h[k];
    }
    fx.earns = earns;
    // The odds of each kind of thing turning up. Tiers near the rake's own are the most common.
    fx.odds = [];
    let sum = 0;
    for (const k in THINGS) {
      const t = THINGS[k];
      if (t.place && t.place !== this.place) continue;
      let odds = (t.often ?? 1) * (t.place ? 1.5 : 1) * (t.fuse ? fx.bombs : 1) * Math.exp(-((t.tier - fx.rake) ** 2) / (t.tier < fx.rake ? 6 : 1.6));
      if (t.soft) odds *= 0.8;
      sum += odds;
      fx.odds.push([k, sum]);
    }
    fx.oddsSum = sum;
    fx.dear = fx.odds.reduce((a, [k, s], i) => a + (THINGS[k].value * fx.old * (s - (fx.odds[i - 1]?.[1] ?? 0))) / sum, 0);
    if (w.step > 0 || this.lap) fx.step = w.step + this.lap * STEPS;
    if (this.phase === 'mud') {
      fx.lift = Infinity;
      fx.reach = Math.max(12, fx.reach);
      fx.speed = Math.max(110, fx.speed);
    }
  }

  // ---------------------------------------------------------------- things in the water

  pickKind(more = 0) {
    if (more) {
      // A dearer lot: the best of a few tries.
      let best = this.pickKind();
      for (let i = 0; i < more; i++) {
        const k = this.pickKind();
        if (THINGS[k].tier > THINGS[best].tier) best = k;
      }
      return best;
    }
    const at = this.chance() * this.fx.oddsSum;
    let low = 0;
    let high = this.fx.odds.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (this.fx.odds[mid][1] < at) low = mid + 1;
      else high = mid;
    }
    return this.fx.odds[low][0];
  }
  add(kind, x, y, state = 'fall') {
    const t = THINGS[kind];
    const it = {
      kind, t, r: t.r, x: limit(x, 4 + t.r, this.where.width - 4 - t.r), y: 0, state, loose: 0, vx: 0, vy: 0,
      tilt: (this.chance() - 0.5) * 2.4, born: this.time, shiny: this.chance() < this.fx.shiny, depth: 0, shake: 0, fuse: t.fuse ?? 0, carried: 0,
      rest: t.r * (0.35 + 0.6 * this.chance()),
    };
    it.y = state === 'lie' ? this.bed(it.x) - it.rest : y;
    this.items.push(it);
    return it;
  }
  fill() {
    while (this.items.length < this.fx.most * 0.8) this.add(this.pickKind(), this.chance() * this.where.width, 0, 'lie');
  }
  // Things rain into the water from somewhere above.
  tip(count, x, spread, more = 0, kinds) {
    for (let i = 0; i < count && this.items.length < 150; i++) {
      const kind = kinds ? kinds[Math.floor(this.chance() * kinds.length)] : this.pickKind(more);
      this.add(kind, x + (this.chance() - 0.5) * spread, this.surface - 4 - i * 5 * this.chance());
    }
  }

  // ---------------------------------------------------------------- time

  step(dt) {
    this.stats.time += dt;
    if (this.phase === 'between') return;
    this.time += dt;
    if (this.phase === 'play') this.loosened += dt;
    if (this.phase === 'drain') {
      if ((this.phaseLeft -= dt) <= 0) this.startMud();
    } else if (this.phase === 'mud') {
      // Nothing left to sweep.
      if (this.phaseLeft > 1.3 && !this.items.some(it => !it.t.soft)) this.phaseLeft = 1.3;
      if ((this.phaseLeft -= dt) <= 0) return this.endMud();
    } else {
      this.earn(this.fx.earns * dt);
      this.turnUp(dt);
      this.passing(dt);
      this.traits(dt);
    }
    this.moveMagnet(dt);
    this.moveItems(dt);
    this.fuses(dt);
  }
  earn(money) {
    this.money += money;
    this.earned += money;
  }
  turnUp(dt) {
    this.owed = (this.owed ?? 0) + this.fx.refill * dt;
    while (this.owed >= 1) {
      this.owed--;
      // On a full bed the oldest thing that the magnet cannot pick up sinks into the silt, or such things would fill it for good.
      if (this.items.length >= this.fx.most) {
        const old = this.items.findIndex(it => it.state === 'lie' && (it.t.soft || it.t.fuse || it.t.kg > this.fx.lift * OVER));
        if (old >= 0) this.items.splice(old, 1);
      }
      if (this.items.length < this.fx.most) this.add(this.pickKind(), 5 + this.chance() * (this.where.width - 10), 0, 'lie');
    }
  }
  passing(dt) {
    if ((this.boatIn -= dt * this.fx.boats) <= 0) {
      this.boatIn = 70 + 50 * this.chance();
      const small = Object.keys(THINGS).filter(k => THINGS[k].soft && (!THINGS[k].place || THINGS[k].place === this.place));
      const boats = [
        { name: 'A scrap boat', says: 'It was overloaded.', more: 0, count: 16 },
        { name: 'A museum boat', says: 'Something old went over the side.', more: 4, count: 7 },
        { name: 'A wedding party', says: 'There has been a disagreement.', more: 0, count: 14, kinds: ['ring', 'spoon', 'fork', 'bucket', 'teeth', 'boot'] },
        { name: 'A house clearance', says: 'They did not fancy the stairs.', more: 2, count: 10 },
        { name: 'A toy boat', says: 'Soft things need a bucket to carry them.', more: 0, count: 12, kinds: [...small, 'bucket', 'bucket'] },
      ];
      const boat = boats[Math.floor(this.chance() * boats.length)];
      this.boat = { ...boat, x: -40, to: this.where.width * (0.3 + 0.4 * this.chance()), done: false };
      this.events.push({ type: 'boat', boat });
    }
    if (this.boat) {
      this.boat.x += 26 * dt;
      if (!this.boat.done && this.boat.x > this.boat.to) {
        this.boat.done = true;
        this.tip(Math.round(this.boat.count * this.fx.boatLoad), this.boat.x, 50, this.boat.more, this.boat.kinds);
        this.events.push({ type: 'tip', x: this.boat.x });
      }
      if (this.boat.x > this.where.width + 45) this.boat = null;
    }
    if (this.notice) this.notice.age += dt;
    else if ((this.noticeIn -= dt) <= 0) this.newNotice();
  }
  traits(dt) {
    this.traitIn -= dt;
    if (this.place === 'station' && this.traitIn <= 0) {
      this.traitIn = 40;
      this.events.push({ type: 'train' });
      this.tip(12, this.where.width / 2, this.where.width * 0.8, 1);
    } else if (this.place === 'market') {
      if (this.traitIn <= 0) {
        this.traitIn = 36;
        this.current = 9;
        this.events.push({ type: 'current' });
      }
      this.current = Math.max(0, this.current - dt);
    } else if (this.place === 'moat') {
      const p = this.pike;
      p.x += p.way * 24 * dt;
      p.y = 62 + 26 * Math.sin(this.time / 3.1);
      if (p.x > this.where.width + 25) p.way = -1;
      if (p.x < -25) p.way = 1;
      p.rest -= dt;
      if (p.rest <= 0 && this.stuck.length && this.stuck.some(it => Math.hypot(it.x - p.x, it.y - p.y) < it.r + 7)) {
        p.rest = 5;
        this.drop(Math.max(1, Math.ceil(this.stuck.length * 0.25)));
        this.tip(3, p.x, 30, 1);
        this.events.push({ type: 'pike', x: p.x, y: p.y });
      }
    }
  }

  // ---------------------------------------------------------------- the magnet

  get weight() {
    let kg = 0;
    for (const it of this.stuck) kg += it.t.kg;
    return kg;
  }
  // Where the player wants the magnet. Letting go winds it in.
  aim(x, y) {
    this.held = true;
    this.idle = 0;
    this.target.x = x;
    this.target.y = y;
  }
  release() {
    if (!this.held) return;
    this.held = false;
    this.target.x = this.magnet.x;
    this.target.y = -20;
  }
  moveMagnet(dt) {
    const m = this.magnet;
    const { fx } = this;
    this.idle += dt;
    this.dogWorks = fx.dog > 0 && this.idle > (this.held ? 3 * DOG_WAITS : DOG_WAITS) && !this.plug.held && this.phase === 'play';
    if (this.dogWorks) this.pilot(dt);
    const load = this.weight;
    const heavy = fx.lift === Infinity ? 0 : load / fx.lift;
    let most = fx.speed * (this.dogWorks ? fx.dog : 1);
    // A load slows the way up more than the way down.
    const up = this.target.y < m.y;
    most *= 1 - fx.drag * Math.min(1, heavy) * (up ? 1 : 0.4);
    if (heavy > 1) most *= 0.8;
    let dx = limit(this.target.x, 6, this.where.width - 6) - m.x;
    const floor = this.bed(m.x) - MAGNET + 1;
    let dy = limit(this.target.y, this.surface - 9, floor) - m.y;
    const far = Math.hypot(dx, dy);
    const want = Math.min(most, far * 9);
    if (far > 0.01) {
      dx *= want / far;
      dy *= want / far;
    }
    const ease = 1 - Math.exp(-dt * 11);
    const before = m.vx;
    m.vx += (dx - m.vx) * ease;
    m.vy += (dy - m.vy) * ease;
    if (this.plug.held && this.phase === 'play') {
      // On the plug: the chain gives only as fast as the lift allows.
      this.pullPlug(dt);
    } else {
      m.x += m.vx * dt + (this.current > 0 && m.y > this.surface ? 5 * dt : 0);
      m.y = Math.min(m.y + m.vy * dt, this.bed(m.x) - MAGNET + 1);
    }
    // The clump swings behind the magnet.
    m.spin += (-m.swing * 26 - m.spin * 3.4 + ((m.vx - before) / Math.max(dt, 1e-3)) * 0.012) * dt;
    m.swing = limit(m.swing + m.spin * dt, -0.6, 0.6);
    this.place3(m);

    if (heavy > 1) {
      this.strain += (dt * (0.16 + 0.75 * (heavy - 1))) / fx.hold;
      if (this.strain >= 1) {
        let n = 0;
        let left = load;
        while (left > fx.lift && n < this.stuck.length) left -= this.stuck[this.stuck.length - 1 - n++].t.kg;
        this.drop(n);
        this.strain = 0;
        this.stats.snaps++;
        this.events.push({ type: 'snap', count: n });
      }
    } else this.strain = Math.max(0, this.strain - dt * 1.5);
    if (this.pulse > 0) this.pulse -= dt;
    if (this.gear.coil && this.place === 'gasworks') this.addCharge(dt * 0.4);

    if (m.y < this.surface - 3 && this.stuck.length && this.phase === 'play') this.land();
    this.tryPlug();
  }
  // Puts everything on the clump where the clump has got to.
  place3(m) {
    const cos = Math.cos(m.swing);
    const sin = Math.sin(m.swing);
    for (const it of this.stuck) {
      it.x = m.x + it.ox * cos - it.oy * sin;
      it.y = m.y + it.ox * sin + it.oy * cos;
    }
  }
  drop(count) {
    for (const it of this.stuck.splice(Math.max(0, this.stuck.length - count))) {
      it.state = 'fall';
      it.loose = 0;
      it.vx = (this.chance() - 0.5) * 30;
      it.vy = 5 * this.chance();
      it.dazed = 1.2; // not pulled straight back
      it.fuse = it.t.fuse ?? 0;
      this.items.push(it);
    }
  }
  letGo() {
    if (this.stuck.length) this.events.push({ type: 'letgo' });
    this.drop(this.stuck.length);
  }
  addCharge(n) {
    if (!this.gear.coil || this.charge >= 1) return;
    this.charge = Math.min(1, this.charge + n / this.fx.coilNeeds);
    if (this.charge === 1) this.events.push({ type: 'charged' });
  }
  firePulse() {
    if (this.charge < 1 || this.phase !== 'play') return false;
    this.charge = 0;
    this.pulse = 1.7;
    this.pulsed = true;
    this.events.push({ type: 'pulse', x: this.magnet.x, y: this.magnet.y });
    return true;
  }

  // ---------------------------------------------------------------- things on the move

  moveItems(dt) {
    const { fx, stuck } = this;
    const m = this.magnet;
    const pulsing = this.pulse > 0;
    const reach = fx.reach * (pulsing ? fx.coilReach : 1);
    let load = this.weight;
    // Nothing further than this from the magnet can feel it.
    let span = MAGNET;
    for (const it of stuck) span = Math.max(span, Math.hypot(it.ox, it.oy) + it.r);
    const active = m.y > this.surface - 2 && !this.plug.held;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      const { t } = it;
      it.shake = Math.max(0, it.shake - dt * 4);
      if (it.dazed > 0) it.dazed -= dt;
      let node = null;
      let gap = Infinity;
      if (active && !(it.dazed > 0) && Math.hypot(it.x - m.x, it.y - m.y) < span + reach + it.r) {
        if (t.soft) {
          for (const s of stuck) {
            if (!s.t.holds || s.carried >= s.t.holds) continue;
            const d = around(it, s) - it.r - s.r;
            if (d < 7 && d < gap) {
              gap = d;
              node = s;
            }
          }
        } else {
          gap = Math.hypot(it.x - m.x, it.y - m.y) - it.r - MAGNET;
          if (gap < reach) node = m;
          let felt = gap / reach;
          for (const s of stuck) {
            if (s.t.soft) continue;
            const far = reach * Math.max(0.3, 0.8 ** s.depth);
            const d = around(it, s) - it.r - s.r;
            if (d < far && d / far < felt) {
              felt = d / far;
              gap = d;
              node = s;
            }
          }
        }
      }
      if (node && load + t.kg > fx.lift * OVER) {
        if (gap < 3) {
          it.shake = 0.5;
          if (t.kg > fx.lift * OVER && !it.told) {
            it.told = true;
            this.events.push({ type: 'heavy', it });
          }
        }
        node = null;
      }
      if (node) {
        if (it.state === 'lie') {
          // Heavy things have to be worked loose first.
          it.shake = 1;
          it.loose += dt / ((0.05 + (fx.lift === Infinity ? 0 : 0.7 * (t.kg / fx.lift))) / (pulsing ? 4 : 1));
          if (it.loose >= 1) {
            it.state = 'fly';
            this.events.push({ type: 'loose', it });
          }
          continue;
        }
        it.state = 'fly';
        const far = around(it, node) || 1;
        const pull = 45 + fx.speed * 0.9 + (reach - gap) * 2;
        const ease = 1 - Math.exp(-dt * 14);
        it.vx += (((node.x - it.x) / far) * pull - it.vx) * ease;
        it.vy += (((node.y - it.y) / far) * pull - it.vy) * ease;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.tilt += dt * 5 * Math.sign(it.vx || 1);
        const close = around(it, node) - it.r - (node === m ? MAGNET : node.r);
        if (close <= 0) {
          this.stick(it, node);
          this.items.splice(i, 1);
          load += t.kg;
          span = Math.max(span, Math.hypot(it.ox, it.oy) + it.r);
        }
        continue;
      }
      if (it.state === 'fly') it.state = 'fall';
      if (it.state === 'lie') {
        it.loose = Math.max(0, it.loose - dt);
        if (this.current > 0 && it.x < this.where.width - 12 - it.r) {
          it.x += (13 * dt * (2.6 + (i % 5) * 0.3)) / Math.sqrt(it.r);
          it.y = this.bed(it.x) - it.rest;
        }
      } else {
        const sinks = it.y < this.surface ? 60 : 20 + t.tier * 3;
        it.vy += (sinks - it.vy) * (1 - Math.exp(-dt * 4));
        it.vx *= Math.exp(-dt * 2);
        const wet = it.y < this.surface;
        it.x = limit(it.x + it.vx * dt, 4 + it.r, this.where.width - 4 - it.r);
        it.y += it.vy * dt;
        if (wet && it.y >= this.surface) this.events.push({ type: 'splash', x: it.x });
        const rest = this.bed(it.x) - it.rest;
        if (it.y >= rest) {
          it.y = rest;
          it.state = 'lie';
          it.loose = 0;
          this.events.push({ type: 'settle', x: it.x, y: it.y });
        }
      }
    }
  }
  stick(it, node) {
    const m = this.magnet;
    const r = node === m ? MAGNET : node.r;
    const dx = it.x - node.x;
    const dy = it.y - node.y;
    const far = Math.hypot(dx, dy) || 1;
    // Soft things sit inside whatever carries them.
    const at = it.t.soft ? 0.45 * r : r + it.r * 0.82;
    let x = node.x + (dx / far) * at;
    let y = node.y + (dy / far) * at;
    if (it.t.soft) {
      node.carried++;
      x = node.x + (node.carried - 1.5 - node.t.holds / 4) * node.r * 0.4;
      y = node.y - node.r * 0.55;
    }
    const cos = Math.cos(-m.swing);
    const sin = Math.sin(-m.swing);
    it.ox = (x - m.x) * cos - (y - m.y) * sin;
    it.oy = Math.max(-1.5 - 0.2 * Math.abs((x - m.x) * cos), (x - m.x) * sin + (y - m.y) * cos);
    if (it.oy < 0 && Math.abs(it.ox) < MAGNET + it.r * 0.7) it.ox = Math.sign(it.ox || 1) * (MAGNET + it.r * 0.7);
    it.depth = node === m ? 1 : node.depth + 1;
    it.state = 'stuck';
    it.stuckAt = this.time;
    it.carried = 0;
    m.spin += limit((-dx * it.t.kg) / Math.max(this.fx.lift, 1) / 14, -0.6, 0.6);
    this.stuck.push(it);
    this.events.push({ type: 'stick', it, count: this.stuck.length });
  }
  fuses(dt) {
    const bomb = this.stuck.find(it => it.fuse > 0 && this.phase !== 'mud' && (it.fuse -= dt) <= 0);
    if (!bomb) return;
    const { x, y } = bomb;
    this.stuck.splice(this.stuck.indexOf(bomb), 1);
    this.drop(this.stuck.length);
    for (const it of this.items) {
      const far = Math.hypot(it.x - x, it.y - y);
      if (far < 45) {
        it.state = 'fall';
        it.vx += ((it.x - x) / (far || 1)) * 50;
        it.vy -= 45;
      }
    }
    // It blows a hole in the silt, and older things come up.
    for (let i = 0; i < this.fx.blast; i++) {
      const it = this.add(this.pickKind(3), x + (this.chance() - 0.5) * 40, 0, 'lie');
      it.state = 'fall';
      it.y = Math.min(it.y, y + 5);
      it.vx = (this.chance() - 0.5) * 60;
      it.vy = -50 * this.chance();
    }
    this.stats.blasts++;
    this.events.push({ type: 'blast', x, y });
  }

  // ---------------------------------------------------------------- hauling out

  // What the clump would pay if it were landed now.
  worth(list = this.stuck) {
    const { fx } = this;
    let sum = 0;
    const crowd = (CROWD * fx.earns) / fx.money;
    for (const it of list) sum += (it.t.value * fx.old + crowd) * (it.shiny ? SHINY : 1);
    const counts = countOf(list);
    const met = reunionsIn(counts);
    let times = 1 + fx.perThing * Math.max(0, list.length - 1) + fx.perKind * Object.keys(counts).length;
    times *= 1 + fx.reunion * met.length;
    const over = list.reduce((a, it) => a + it.t.kg, 0) > fx.lift;
    if (over) times *= fx.overPay;
    if (this.pulsed) times *= fx.pulsePay;
    let pay = sum * times * fx.money * fx.haul;
    const echo = this.place === 'cathedral' && pay > this.lastHaul && this.lastHaul > 0;
    if (echo) pay *= 1.5;
    return { pay, sum, times: times * (echo ? 1.5 : 1), met, echo, counts };
  }
  land() {
    const list = this.stuck;
    const { pay, times, met, echo, counts } = this.worth();
    this.stuck = [];
    this.strain = 0;
    this.pulsed = false;
    this.lastHaul = echo ? pay / 1.5 : pay;
    this.earn(pay);
    this.haulPay += pay;
    this.stats.things += list.length;
    this.stats.best = Math.max(this.stats.best, list.length);
    this.stats.bestMoney = Math.max(this.stats.bestMoney, pay);
    this.addCharge(list.length);
    const news = this.learn(counts);
    const fresh = met.filter(r => !this.reunions[r]);
    for (const r of met) this.reunions[r] = (this.reunions[r] ?? 0) + 1;
    let bonus = 0;
    if (fresh.length) {
      bonus = fresh.length * Math.max(8 * this.fx.dear * this.fx.money, 30 * this.fx.earns);
      this.earn(bonus);
    }
    this.events.push({ type: 'land', list, pay, times, met, fresh, echo, news, bonus, dog: this.dogWorks });
    if (news.length || fresh.length) this.refresh();
    if (this.notice && Object.entries(this.notice.needs).every(([k, n]) => (counts[k] ?? 0) >= n)) this.answerNotice();
  }
  learn(counts) {
    const news = [];
    for (const k in counts) {
      if (!this.finds[k]) news.push(k);
      this.finds[k] = (this.finds[k] ?? 0) + counts[k];
    }
    return news;
  }

  // ---------------------------------------------------------------- notices

  newNotice() {
    const { fx } = this;
    const here = new Set(fx.odds.map(o => o[0]));
    const share = k => {
      const i = fx.odds.findIndex(o => o[0] === k);
      return (fx.odds[i][1] - (fx.odds[i - 1]?.[1] ?? 0)) / fx.oddsSum;
    };
    const fits = needs => {
      let kg = 0;
      for (const k in needs) {
        if (!here.has(k) || share(k) < 0.012) return false;
        kg += THINGS[k].kg * needs[k];
      }
      return kg < fx.lift * 0.9;
    };
    let needs = null;
    let reunion = null;
    const unknown = Object.keys(REUNIONS).filter(r => !this.reunions[r] && fits(REUNIONS[r].needs) && !Object.keys(REUNIONS[r].needs).some(k => THINGS[k].soft && this.fx.rake < 1.5));
    if (unknown.length && this.chance() < 0.6) {
      reunion = unknown[Math.floor(this.chance() * unknown.length)];
      needs = REUNIONS[reunion].needs;
    } else {
      for (let i = 0; i < 40; i++) {
        const k = this.pickKind();
        if (THINGS[k].soft || THINGS[k].fuse) continue;
        const n = share(k) > 0.1 ? 3 + Math.floor(this.chance() * 2) : 2;
        if (fits({ [k]: n })) {
          needs = { [k]: n };
          break;
        }
      }
    }
    this.noticeIn = 8;
    if (!needs) return;
    const roll = this.chance();
    const owned = Object.keys(HANDS).filter(k => this.hands[k]);
    const reward = roll < 0.5 || (roll > 0.75 && !owned.length) ? { type: 'cash' } : roll < 0.75 ? { type: 'load' } : { type: 'hand', hand: owned[owned.length - 1] };
    this.notice = { who: PEOPLE[Math.floor(this.chance() * PEOPLE.length)], needs, reunion, reward, age: 0 };
    this.events.push({ type: 'notice' });
  }
  get noticePay() {
    const n = this.notice;
    if (!n) return 0;
    let sum = 0;
    for (const k in n.needs) sum += THINGS[k].value * this.fx.old * n.needs[k];
    return this.fx.notice * Math.max(6 * sum * this.fx.money, 40 * this.fx.earns, 10 * this.fx.dear * this.fx.money);
  }
  get noticeHands() {
    const n = this.notice?.reward.hand;
    return n ? Math.max(1, Math.round((1 + Math.min(4, this.hands[n] * 0.05)) * this.fx.cards)) : 0;
  }
  get noticeLoad() {
    return Math.round(12 * Math.sqrt(this.fx.cards));
  }
  answerNotice() {
    const { reward } = this.notice;
    let pay = 0;
    if (reward.type === 'cash') this.earn((pay = this.noticePay));
    else if (reward.type === 'load') this.tip(this.noticeLoad, this.where.width / 2, this.where.width * 0.7, 3);
    else this.hands[reward.hand] += this.noticeHands;
    this.stats.notices++;
    this.events.push({ type: 'answered', notice: this.notice, pay });
    this.notice = null;
    this.noticeIn = 12;
    this.refresh();
  }
  skipNotice() {
    if (!this.notice || this.notice.age < 10) return false;
    this.notice = null;
    this.noticeIn = 5;
    return true;
  }

  // ---------------------------------------------------------------- spending

  gearCost(k) {
    const g = GEAR[k];
    return this.gear[k] >= g.max ? Infinity : g.cost * g.grow ** (this.gear[k] - (this.isFree(k) ? this.fx.start : 0)) * this.fx.cheap;
  }
  isFree(k) {
    return ['lift', 'rake', 'stir', 'price'].includes(k);
  }
  buyGear(k) {
    const cost = this.gearCost(k);
    if (this.phase !== 'play' || !(cost <= this.money)) return false;
    this.money -= cost;
    this.gear[k]++;
    this.refresh();
    return true;
  }
  handCost(k, n = 1) {
    return (HANDS[k].cost * HAND_GROW ** this.hands[k] * (HAND_GROW ** n - 1)) / (HAND_GROW - 1) * this.fx.cheap;
  }
  handsFor(k, money = this.money) {
    return Math.max(0, Math.floor(Math.log((money * (HAND_GROW - 1)) / (HANDS[k].cost * HAND_GROW ** this.hands[k] * this.fx.cheap) + 1) / Math.log(HAND_GROW) + 1e-9));
  }
  buyHands(k, n = 1) {
    const cost = this.handCost(k, n);
    if (this.phase !== 'play' || n < 1 || !(cost <= this.money * (1 + 1e-9))) return false;
    this.money = Math.max(0, this.money - cost);
    this.hands[k] += n;
    this.refresh();
    return true;
  }

  // ---------------------------------------------------------------- the plug

  get canPull() {
    return this.phase === 'play' && this.fx.lift >= this.plugKg;
  }
  get plugY() {
    return this.bed(this.plug.x) - 5;
  }
  // When the magnet itself touches the ring it takes hold, whatever else is on it.
  tryPlug() {
    if (!this.canPull || this.plug.held || this.plug.rest > this.time || this.dogWorks) return;
    const m = this.magnet;
    if (Math.hypot(m.x - this.plug.x, m.y - this.plugY) < MAGNET + 4) {
      this.plug.held = 0.01;
      m.x = this.plug.x;
      m.y = this.plugY - MAGNET;
      this.events.push({ type: 'grab' });
    }
  }
  pullPlug(dt) {
    const m = this.magnet;
    const up = this.held ? limit((this.plugY - this.target.y) / 30, -0.5, 1) : 0.6;
    // Pulling well to one side lets go.
    if (this.held && Math.abs(this.target.x - this.plug.x) > 40) {
      this.plug.held = 0;
      this.plug.rest = this.time + 1.5;
      return;
    }
    this.plug.held = limit(this.plug.held + up * dt * 0.42, 0.01, 1);
    m.x = this.plug.x + Math.sin(this.time * 34) * 0.7 * this.plug.held;
    m.y = this.plugY - MAGNET - 7 * this.plug.held;
    if (this.plug.held >= 1) this.unplug();
  }
  unplug() {
    this.drained++;
    this.phase = 'drain';
    this.phaseLeft = 3.6;
    this.plug.held = 0;
    this.boat = null;
    this.current = 0;
    this.notice = null;
    this.pulse = 0;
    this.gain = this.polishNow;
    this.mudCount = 0;
    this.events.push({ type: 'unplug' });
  }
  // What pulling the plug pays, before the mud. Staying longer pays a little more.
  get polishNow() {
    const step = this.where.step + this.lap * STEPS;
    const past = Math.max(0, Math.log10(Math.max(1, this.fx.lift / this.plugKg)));
    return Math.round((3 + 4 * step) * (1 + Math.min(1.5, 1.2 * past)));
  }
  startMud() {
    this.phase = 'mud';
    this.phaseLeft = MUD_TIME;
    this.refresh();
    while (this.items.length < Math.min(170, 105 + 12 * this.where.step + 10 * this.lap)) this.add(this.pickKind(1), 6 + this.chance() * (this.where.width - 12), 0, 'lie');
    this.events.push({ type: 'mud' });
  }
  endMud() {
    const list = this.stuck;
    this.learn(countOf(list));
    this.stats.things += list.length;
    this.stats.best = Math.max(this.stats.best, list.length);
    this.mudCount = list.length;
    for (const r of reunionsIn(countOf(list))) this.reunions[r] = (this.reunions[r] ?? 0) + 1;
    this.stuck = [];
    this.finish();
  }
  get mudPolish() {
    return Math.floor((this.stuck.length || this.mudCount) / 10);
  }
  finish() {
    const pay = this.gain + Math.floor(this.mudCount / 10);
    this.polish += pay;
    this.last = { place: this.place, time: this.time, polish: pay, mud: this.mudCount, lap: this.lap };
    this.phase = 'between';
    this.gifts = this.newGifts();
    this.goldGift = this.where.step === STEPS - 1 && this.golds.length < Object.keys(GOLDS).length;
    const next = (this.where.step + 1) % STEPS;
    this.nextLap = this.lap + (next === 0 ? 1 : 0);
    this.routes = Object.keys(PLACES).filter(k => PLACES[k].step === next);
    this.refresh();
    this.events.push({ type: 'between' });
  }

  // ---------------------------------------------------------------- the fridge

  get slots() {
    return Math.min(FRIDGE_MOST, 3 + Math.floor(this.drained / 2));
  }
  newGifts() {
    const want = this.golds.includes('compass') ? 5 : 3;
    const pool = Object.keys(CHARMS).filter(k => !(CHARMS[k].near && this.fridge.length < 2));
    const gifts = [];
    while (gifts.length < want) {
      const k = pool.splice(Math.floor(this.chance() * pool.length), 1)[0];
      // Magnets already owned come up less often.
      if (this.fridge.some(c => c.id === k) && this.chance() < 0.5 && pool.length > want) continue;
      gifts.push(k);
    }
    return gifts;
  }
  // A second one of the same makes the first a level stronger.
  takeGift(id) {
    if (!this.gifts.includes(id)) return false;
    const own = this.fridge.find(c => c.id === id);
    if (own) own.level++;
    else this.fridge.push({ id, level: 1, slot: this.freeSlot() });
    this.gifts = [];
    this.refresh();
    return true;
  }
  takeGold(id) {
    if (!this.goldGift || !GOLDS[id] || this.golds.includes(id)) return false;
    this.golds.push(id);
    this.goldGift = false;
    this.refresh();
    return true;
  }
  // The first free place on the door, or -1 for the drawer.
  freeSlot() {
    for (let s = 0; s < this.slots; s++) if (!this.fridge.some(c => c.slot === s)) return s;
    return -1;
  }
  // Moves a magnet to a place on the door, swapping with whatever is there. -1 is the drawer.
  move(id, slot) {
    const c = this.fridge.find(f => f.id === id);
    if (!c || this.phase !== 'between' || slot >= this.slots || slot < -1) return false;
    const there = slot >= 0 && this.fridge.find(f => f.slot === slot);
    if (there) there.slot = c.slot;
    c.slot = slot;
    this.refresh();
    return true;
  }
  polishCost(id) {
    const c = this.fridge.find(f => f.id === id);
    return Math.round(5 * 1.55 ** (c.level - 1));
  }
  shine(id) {
    const c = this.fridge.find(f => f.id === id);
    if (!c || this.phase !== 'between' || this.polishCost(id) > this.polish) return false;
    this.polish -= this.polishCost(id);
    c.level++;
    this.refresh();
    return true;
  }
  get canLeave() {
    return this.phase === 'between' && !this.gifts.length && !this.goldGift;
  }
  goTo(place) {
    if (!this.canLeave || !this.routes.includes(place)) return false;
    this.place = place;
    this.lap = this.nextLap;
    this.begin();
    this.fill();
    this.events.push({ type: 'arrive' });
    return true;
  }

  // ---------------------------------------------------------------- the dog, who also plays for the balance script

  // Works the magnet: goes for the best thing in reach, and comes up when the line is nearly full.
  // `skill` is what a player has over the dog: they fill the line further and set off the coil.
  pilot(dt, skill = 0) {
    const m = this.magnet;
    const { fx } = this;
    const load = this.weight;
    const full = skill ? 1.05 : 0.85;
    const goal = this.pilotGoal;
    if (goal) goal.left -= dt;
    if (this.stuck.length && (load > fx.lift * full || this.strain > 0.25 || this.stuck.length > 45 || this.stuck.some(it => it.fuse > 0 && it.fuse < 4) || (goal && goal.up))) {
      this.pilotGoal = { up: true, left: 9 };
      this.target.x = m.x;
      this.target.y = this.surface - 12;
      return;
    }
    if (goal && !goal.up && goal.left > 0 && goal.it.state !== 'stuck' && this.items.includes(goal.it)) {
      this.target.x = goal.it.x;
      this.target.y = goal.it.y - goal.it.r - 2;
      return;
    }
    let best = null;
    let score = 0;
    for (const it of this.items) {
      if (it.t.soft || it.dazed > 0 || (it.t.fuse && !skill) || load + it.t.kg > fx.lift * (skill ? OVER * 0.93 : 1)) continue;
      const far = Math.hypot(it.x - m.x, (it.y - m.y) * 0.6) + 12;
      const s = (it.t.value * (it.shiny ? SHINY : 1)) ** 0.7 / far;
      if (s > score) {
        score = s;
        best = it;
      }
    }
    if (best) {
      this.pilotGoal = { it: best, left: 4 };
      this.target.x = best.x;
      this.target.y = best.y - best.r - 2;
    } else if (this.stuck.length) this.pilotGoal = { up: true, left: 9 };
    else this.pilotGoal = null;
  }

  // ---------------------------------------------------------------- time away

  // Helpers go on earning. Things pile up on the bed too, so that there is something to come back to.
  catchUp(seconds) {
    if (this.phase !== 'play' || !(seconds > 0)) return { time: 0, money: 0 };
    const full = Math.min(seconds, 600);
    const slow = Math.min(seconds, this.fx.awayHours * 3600) - full;
    const money = this.fx.earns * (full + Math.max(0, slow) * 0.6 * this.fx.awayPay);
    this.earn(money);
    this.loosened += Math.min(seconds, this.fx.awayHours * 3600) * LOOSENS_AWAY;
    this.release();
    const extra = Math.min(40, Math.floor(seconds / 60));
    for (let i = 0; i < extra && this.items.length < 140; i++) this.add(this.pickKind(1), 6 + this.chance() * (this.where.width - 12), 0, 'lie');
    if (seconds > 120) this.charge = this.gear.coil ? 1 : 0;
    return { time: seconds, money, extra, most: this.fx.awayHours };
  }

  // ---------------------------------------------------------------- saves

  save() {
    const mid = this.phase === 'drain' || this.phase === 'mud';
    return {
      version: SAVE_VERSION, place: this.place, lap: this.lap, drained: this.drained, polish: this.polish, golds: [...this.golds],
      fridge: this.fridge.map(c => ({ ...c })), finds: { ...this.finds }, reunions: { ...this.reunions }, stats: { ...this.stats }, settings: { ...this.settings },
      money: this.money, earned: this.earned, gear: { ...this.gear }, hands: { ...this.hands }, time: this.time, loosened: this.loosened, charge: this.charge,
      // A canal that is draining counts as drained, without the rest of the mud.
      phase: mid ? 'between' : this.phase, half: mid ? this.gain : 0,
      gifts: [...this.gifts], goldGift: !!this.goldGift, last: this.last ? { ...this.last } : null,
    };
  }
  // Every value is checked, because saves can be damaged or pasted in. Throws if it is not a save at all.
  load(d) {
    if (!d || typeof d !== 'object' || d.version !== SAVE_VERSION) throw new Error('Not a save');
    const whole = (v, most = 1e6) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
    const amount = v => (isFinitePositive(v) ? Math.min(v, 1e200) : 0);
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    this.place = Object.hasOwn(PLACES, d.place) ? d.place : 'basin';
    this.lap = whole(d.lap, 60);
    this.drained = whole(d.drained);
    this.polish = whole(d.polish, 1e9);
    this.golds = Array.isArray(d.golds) ? Object.keys(GOLDS).filter(k => d.golds.includes(k)) : [];
    this.fridge = [];
    const slots = this.slots;
    for (const c of Array.isArray(d.fridge) ? d.fridge : []) {
      if (!c || !Object.hasOwn(CHARMS, c.id) || this.fridge.some(f => f.id === c.id)) continue;
      const taken = this.fridge.some(f => f.slot === c.slot);
      this.fridge.push({ id: c.id, level: Math.max(1, whole(c.level, 200)), slot: Number.isInteger(c.slot) && c.slot >= 0 && c.slot < slots && !taken ? c.slot : -1 });
    }
    this.finds = {};
    for (const k in THINGS) if (whole(own(d.finds, k))) this.finds[k] = whole(d.finds[k], 1e12);
    this.reunions = {};
    for (const k in REUNIONS) if (whole(own(d.reunions, k))) this.reunions[k] = whole(d.reunions[k], 1e12);
    for (const k in this.stats) this.stats[k] = amount(own(d.stats, k));
    this.settings.sound = own(d.settings, 'sound') !== false;
    this.begin();
    this.money = amount(d.money);
    this.earned = Math.max(this.money, amount(d.earned));
    for (const k in GEAR) this.gear[k] = whole(own(d.gear, k), GEAR[k].max);
    for (const k in HANDS) this.hands[k] = whole(own(d.hands, k), 5000);
    this.time = amount(d.time) % 1e7;
    this.loosened = Math.min(1e6, amount(d.loosened));
    this.charge = limit(amount(d.charge), 0, 1);
    this.refresh();
    const l = d.last;
    this.last = l && Object.hasOwn(PLACES, l.place) ? { place: l.place, time: amount(l.time), polish: whole(l.polish), mud: whole(l.mud), lap: whole(l.lap, 60) } : null;
    if (d.phase !== 'between') return;
    this.gain = whole(d.half, 1e6);
    this.mudCount = 0;
    if (this.gain) this.finish();
    else {
      const { polish, last } = this;
      this.gain = 0;
      this.finish();
      this.polish = polish;
      this.last = last ?? this.last;
      this.gifts = Array.isArray(d.gifts) ? Object.keys(CHARMS).filter(k => d.gifts.includes(k)).slice(0, 5) : [];
      this.goldGift = d.goldGift === true && this.golds.length < Object.keys(GOLDS).length && this.where.step === STEPS - 1;
    }
    this.events = [];
  }
}
