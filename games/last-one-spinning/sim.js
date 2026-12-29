// Rules, balance and saves. No drawing or browser features. Needs shared/random.js for `dice`.
// Distances are in bowls: the middle is 0, 0 and the rim is 1 away. Times are in seconds.

const SAVE_VERSION = 1;
const ROUNDS = 10; // in one bowl, the last against its champion

const FOE_GROWTH = 1.30; // spin and bite of the other tops, for each round
const LATE_GROWTH = 1.08; // on top of that, after the last bowl
const PURSE_GROWTH = 1.29;
const PURSE = 12;
const SHELF_SHARE = 4; // a purse also holds this many seconds of what the shelf earns
const PART_STEP = 1.12; // one level of the ring, the cord or the weight
const AUTO_LAUNCH = 2.6;
const AUTO_QUALITY = 0.55;
const PERFECT = 0.92;
const SWING = 1.5; // the launch meter goes up and down in this time
const REST = 1.5; // after a fight
const LUNGE_TIME = 0.38;
const LUNGE_WAIT = 2.4;
const WINDUP = 0.42; // warning before another top lunges
const AWAY_RATE = 0.6;
const MIN_HAND_DOWN = 20;

// slope pulls to the middle, drag slows, and a top that is knocked faster than `rim` over the edge is out.
const BOWLS = [
  { id: 'saucer', name: 'Saucer', where: 'Gran’s tea table', slope: 1.7, drag: 0.5, rim: 1.55, champion: 'earl', trait: 'A gentle start' },
  { id: 'soup', name: 'Soup bowl', where: 'The school canteen', slope: 1.9, drag: 0.22, rim: 1.7, champion: 'minestrone', trait: 'Slippery: everything slides further' },
  { id: 'wok', name: 'Wok', where: 'Behind the Lucky Lantern', slope: 3.4, drag: 0.45, rim: 1.9, champion: 'flash', trait: 'Steep: everybody meets in the middle' },
  { id: 'birdbath', name: 'Birdbath', where: 'The vicar’s garden', slope: 1.9, drag: 0.4, rim: 1.6, puddle: 0.36, champion: 'magpie', trait: 'The puddle in the middle slows tops down' },
  { id: 'pool', name: 'Paddling pool', where: 'Number 42, August', slope: 1.6, drag: 0.4, rim: 1.65, wave: 5, champion: 'cannonball', trait: 'A wave rolls across every few seconds' },
  { id: 'dish', name: 'Satellite dish', where: 'The roof of the flats', slope: 2.5, drag: 0.4, rim: 1.75, quick: 1.6, champion: 'static', trait: 'Good reception: lunges recharge faster' },
  { id: 'volcano', name: 'Volcano', where: 'A school trip', slope: 2.7, drag: 0.45, rim: 1.7, blast: 6, champion: 'caldera', trait: 'It burps, and throws tops out of the middle' },
  { id: 'moon', name: 'Moon crater', where: 'The Sea of Tranquillity', slope: 1, drag: 0.15, rim: 1.35, champion: 'tranquil', trait: 'Hardly any gravity: easy to knock over the rim' },
];

// Every top can fight for you, and every top on the shelf earns marbles once it is wound up.
const TOPS = {
  penny: { name: 'Penny Plain', text: 'Lucky: one hit in eight counts three times', lucky: 0.125, owner: 'you' },
  earl: { name: 'Earl Grey', text: 'Unhurried: runs down at a third of the speed', calm: 0.33, owner: 'Gran' },
  minestrone: { name: 'Minestrone', text: 'Hungry: a quarter of the spin it knocks off becomes its own', drain: 0.25, owner: 'Big Neville' },
  flash: { name: 'Flash in the Pan', text: 'Impatient: lunges recharge twice as fast', quick: 2, owner: 'Auntie Mei' },
  magpie: { name: 'Magpie', text: 'Thieving: 70% more marbles from fights, and quick on its feet', purse: 1.7, speed: 1.25, owner: 'the vicar' },
  cannonball: { name: 'Cannonball', text: 'Heavy: takes less harm and shoves much harder', guard: 1.3, shove: 1.6, speed: 0.85, owner: 'Uncle Des' },
  static: { name: 'Static', text: 'Charged: zaps the nearest top every second and a half', zap: 1.5, owner: 'the lodger' },
  caldera: { name: 'Caldera', text: 'Short-tempered: hits up to 2.5 times as hard as it runs down', temper: 1.5, owner: 'Miss Pickering' },
  tranquil: { name: 'Tranquillity', text: 'Stubborn: falls over once in a fight, then gets up again', revive: 0.4, owner: 'somebody up there' },
};
const TOP_IDS = Object.keys(TOPS);
const shelfCost = k => 40 * PURSE_GROWTH ** (10 * TOP_IDS.indexOf(k)) * (k === 'penny' ? 1 : 1.6);
const shelfEarns = k => shelfCost(k) / 500;
const SHELF_STEP = 1.16;
const SHELF_DOUBLE = 25;

const PARTS = {
  ring: { name: 'Ring', cost: 10, grows: 1.25, most: 900, text: 'Hits harder' },
  cord: { name: 'Cord', cost: 12, grows: 1.25, most: 900, text: 'Launches with more spin' },
  weight: { name: 'Weight', cost: 15, grows: 1.25, most: 900, text: 'Loses less when hit, and is harder to shove' },
  grip: { name: 'Grip', cost: 60, grows: 2.1, most: 15, text: 'Steers faster, and lunges recharge sooner' },
  tip: { name: 'Tip', cost: 90, grows: 2.3, most: 15, text: 'Runs down more slowly' },
  polish: { name: 'Shine', cost: 120, grows: 2, most: 300, text: 'Fights pay 10% more marbles' },
};

// Bought with stories, and kept for good.
const HEIRLOOMS = {
  knack: { name: 'The knack', cost: 2, grows: 1.45, most: 200, text: 'Hits, spin and weight +20%' },
  tin: { name: 'The marble tin', cost: 2, grows: 1.5, most: 200, text: 'All marbles +40%' },
  shelf: { name: 'A stronger shelf', cost: 3, grows: 1.6, most: 200, text: 'The shelf earns 60% more' },
  way: { name: 'Knowing the way', cost: 4, grows: 1.7, most: 14, text: 'Skip 5 more rounds, up to 5 before your furthest' },
  memory: { name: 'Muscle memory', cost: 5, grows: 1.1, most: 1, text: 'Your top lunges by itself when you do not' },
  thumb: { name: 'Strong thumbs', cost: 3, grows: 2, most: 8, text: 'Every launch has 6% more spin' },
  friend: { name: 'A best friend', cost: 10, grows: 2.6, most: 6, text: 'A second top fights beside yours' },
  pockets: { name: 'Deep pockets', cost: 4, grows: 2, most: 8, text: 'The shelf earns for 3 hours longer while you are away' },
  tall: { name: 'Tall tales', cost: 8, grows: 2, most: 60, text: '15% more stories' },
};

const KIDS = ['Dot', 'Frank', 'Maureen', 'Winston', 'Bev', 'Clive', 'Priya', 'Gary', 'Niamh', 'Desmond', 'Sandra', 'Tomasz', 'Yvonne', 'Kofi', 'Jean', 'Rashid', 'Pauline', 'Ivor', 'Mei', 'Trevor', 'Olive', 'Sunil', 'Brenda', 'Hugh'];
const HEIRS = ['Dot', 'Robin', 'Sam', 'Alex', 'Kit', 'Jo', 'Billie', 'Charlie', 'Ash', 'Max', 'Frankie', 'Ellis', 'Remy', 'Nova', 'Zed'];
const TYPES = {
  biter: { name: 'Biter', spin: 0.8, atk: 1.25, guard: 1, speed: 1.2, size: 0.105, drive: 'chase', lunges: 3.2 },
  sitter: { name: 'Sitter', spin: 1.15, atk: 0.85, guard: 1.2, speed: 0.8, size: 0.13, drive: 'middle', lunges: 0 },
  stayer: { name: 'Stayer', spin: 1.2, atk: 0.8, guard: 1, speed: 1, size: 0.11, drive: 'circle', lunges: 5, calm: 0.4 },
  tiddler: { name: 'Tiddler', spin: 0.36, atk: 0.42, guard: 0.8, speed: 1.3, size: 0.075, drive: 'chase', lunges: 4 },
};
const LINEUPS = [['biter'], ['sitter'], ['stayer'], ['tiddler', 'tiddler', 'tiddler'], ['biter', 'tiddler'], ['sitter', 'tiddler'], ['tiddler', 'tiddler']];

const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const bowlOf = round => BOWLS[Math.floor((round - 1) / ROUNDS) % BOWLS.length];
const foePower = round => FOE_GROWTH ** (round - 1) * LATE_GROWTH ** Math.max(0, round - BOWLS.length * ROUNDS);
const isChampion = round => round % ROUNDS === 0;

// Who waits in a round. The same for everybody.
function lineup(round) {
  const chance = dice(round * 7919);
  if (isChampion(round)) {
    const id = bowlOf(round).champion;
    return { owner: TOPS[id].owner, title: TOPS[id].name, tops: [{ champion: id, look: 0 }] };
  }
  const types = round === 1 ? ['sitter'] : round === 2 ? ['biter'] : chance.pick(LINEUPS);
  const count = {};
  for (const t of types) count[t] = (count[t] ?? 0) + 1;
  const words = Object.entries(count).map(([t, n]) => (n > 1 ? `${n} ${TYPES[t].name.toLowerCase()}s` : `a ${TYPES[t].name.toLowerCase()}`));
  return { owner: chance.pick(KIDS), title: words.join(' and '), tops: types.map(type => ({ type, look: chance.upTo(1000) })) };
}

const blank = list => Object.fromEntries(Object.keys(list).map(k => [k, 0]));

class Sim {
  constructor(data) {
    this.chance = Math.random;
    this.events = [];
    this.settings = { sound: true };
    this.stats = { fights: 0, wins: 0, hits: 0, perfects: 0, ringOuts: 0, marbles: 0, time: 0 };
    this.owned = ['penny'];
    this.fighter = 'penny';
    this.gen = 0;
    this.stories = 0;
    this.heirlooms = blank(HEIRLOOMS);
    this.record = 0; // the furthest round ever won
    this.ended = false;
    this.begin();
    if (data !== undefined) this.load(data);
    this.toReady();
  }
  // A new pair of hands: everything that does not last.
  begin() {
    this.marbles = 0;
    this.parts = blank(PARTS);
    this.shelf = blank(TOPS);
    this.best = 0;
    this.from = 0; // rounds skipped, which make no stories
    this.round = 1;
    this.climb = true;
    this.patience = 0; // wins to collect before trying the next round again
    this.refresh();
    this.skip();
  }
  // Knowing the way: starts further on, also when it is bought early in a run.
  skip() {
    const to = Math.min(5 * this.heirlooms.way, this.record - 5);
    if (to <= this.best) return;
    this.best = this.from = to;
    this.round = to + 1;
    this.marbles = Math.max(this.marbles, this.purse(to) * 25);
  }

  // ---------------------------------------------------------------- what everything adds up to

  refresh() {
    const { parts: p, heirlooms: h } = this;
    const knack = 1.2 ** h.knack;
    const each = {};
    let shelf = 0;
    for (const k of this.owned) {
      each[k] = shelfEarns(k) * 1.4 ** h.tin * 1.6 ** h.shelf * 2 ** Math.floor(this.shelf[k] / SHELF_DOUBLE);
      shelf += each[k] * this.shelf[k];
    }
    this.fx = {
      atk: 6.5 * PART_STEP ** p.ring * knack,
      spin: 100 * PART_STEP ** p.cord * knack,
      guard: PART_STEP ** p.weight * knack,
      steer: 1 + 0.06 * p.grip,
      wait: LUNGE_WAIT / (1 + 0.08 * p.grip),
      decay: 0.02 / (1 + 0.15 * p.tip),
      pay: 1.1 ** p.polish * 1.4 ** h.tin,
      each,
      shelf,
      friend: h.friend ? 0.25 + 0.1 * h.friend : 0,
      thumb: 1 + 0.06 * h.thumb,
      away: (8 + 3 * h.pockets) * 3600,
    };
  }
  purse(round) {
    return PURSE * PURSE_GROWTH ** (round - 1) * this.fx.pay * (isChampion(round) ? 4 : 1) + this.fx.shelf * SHELF_SHARE;
  }
  earn(n) {
    this.marbles = Math.min(1e200, this.marbles + n);
    this.stats.marbles = Math.min(1e200, this.stats.marbles + n);
  }

  // ---------------------------------------------------------------- buying

  // What `n` more levels cost. Every price grows by a fixed factor.
  static sum(first, grows, n) {
    return (first * (grows ** n - 1)) / (grows - 1);
  }
  offer(kind, id) {
    if (kind === 'parts') return { ...PARTS[id], level: this.parts[id], purse: this.marbles };
    if (kind === 'shelf') return { cost: shelfCost(id), grows: SHELF_STEP, most: this.owned.includes(id) ? 2000 : 0, level: this.shelf[id], purse: this.marbles };
    return { ...HEIRLOOMS[id], level: this.heirlooms[id], purse: this.stories };
  }
  // `amount` is a number of levels, or Infinity for as many as there is money for.
  price(kind, id, amount = 1) {
    const { cost, grows, most, level, purse } = this.offer(kind, id);
    const first = cost * grows ** level;
    // Stories are whole, so their prices are too. They are bought one at a time.
    if (kind === 'heirlooms') return level < most ? { n: 1, cost: Math.ceil(first) } : { n: 0, cost: Infinity };
    let n = amount;
    if (amount === Infinity) {
      n = Math.max(1, Math.floor(Math.log(1 + (purse * (grows - 1)) / first) / Math.log(grows)));
      if (n > 1 && Sim.sum(first, grows, n) > purse) n--;
    }
    n = Math.min(n, most - level);
    return n > 0 ? { n, cost: Sim.sum(first, grows, n) } : { n: 0, cost: Infinity };
  }
  buy(kind, id, amount = 1) {
    const { n, cost } = this.price(kind, id, amount);
    if (!n || !(cost <= this.offer(kind, id).purse)) return false;
    if (kind === 'heirlooms') this.stories -= cost;
    else this.marbles -= cost;
    this[kind][id] += n;
    this.refresh();
    if (id === 'way') {
      const { round } = this;
      this.skip();
      if (this.round !== round) this.toReady();
    }
    return true;
  }
  choose(id) {
    if (!this.owned.includes(id) || this.fighter === id) return false;
    this.fighter = id;
    if (this.phase === 'ready') this.toReady();
    return true;
  }

  // ---------------------------------------------------------------- handing down

  get storiesFor() {
    const told = best => (best < MIN_HAND_DOWN ? 0 : 8 * 1.08 ** (best - MIN_HAND_DOWN));
    return Math.floor((told(this.best) - told(this.from)) * 1.15 ** this.heirlooms.tall);
  }
  handDown() {
    const gain = this.storiesFor;
    if (!gain) return false;
    this.stories += gain;
    this.gen++;
    this.begin();
    this.toReady();
    this.events.push({ type: 'handed', gain });
    return true;
  }
  get heir() {
    return { name: HEIRS[this.gen % HEIRS.length], year: 1958 + 25 * this.gen };
  }

  // ---------------------------------------------------------------- rounds

  goTo(round) {
    round = limit(round, 1, this.best + 1);
    if (round === this.round) return;
    this.climb = round > this.best;
    this.round = round;
    this.patience = 0;
    this.toReady();
  }
  setClimb(on) {
    this.climb = on;
    this.patience = 0;
  }
  toReady() {
    this.phase = 'ready';
    this.meter = 0;
    this.left = 0;
    this.push = null;
    this.fightRound = this.round;
    this.bowl = bowlOf(this.round);
    this.line = lineup(this.round);
    this.pickups = [];
    this.fightTime = 0;
    this.paid = 0;
    const { fx } = this;
    const mine = this.make({ id: this.fighter, atk: fx.atk, spin: fx.spin, guard: fx.guard, speed: fx.steer, wait: fx.wait, decay: fx.decay, team: 0, size: 0.115, drive: 'chase', lunges: this.heirlooms.memory });
    this.tops = [mine];
    this.me = mine;
    if (fx.friend) {
      const f = fx.friend;
      const id = this.owned.findLast(k => k !== this.fighter) ?? 'penny';
      this.tops.push(this.make({ id, atk: fx.atk * f, spin: fx.spin * f, guard: fx.guard, speed: 1, wait: LUNGE_WAIT, decay: fx.decay, team: 0, size: 0.09, drive: 'chase', lunges: 3 }));
    }
    const power = foePower(this.round);
    for (const { type, champion, look } of this.line.tops) {
      const t = champion ? { spin: 1.55, atk: 1.12, guard: 1, speed: 1.1, size: 0.14, drive: 'chase', lunges: 2.6 } : TYPES[type];
      this.tops.push(this.make({ id: champion, type, look, atk: 4.6 * t.atk * power, spin: 72 * t.spin * power, guard: t.guard, speed: t.speed * 0.8, wait: t.lunges, decay: 0.02 * (t.calm ?? 1), team: 1, size: t.size, drive: t.drive, lunges: t.lunges, champion: !!champion }));
    }
    // Yours starts at the front, the others along the back.
    const place = (list, from, to) => list.forEach((t, i) => {
      const a = list.length > 1 ? from + ((to - from) * i) / (list.length - 1) : (from + to) / 2;
      t.x = Math.cos(a) * 0.72;
      t.y = Math.sin(a) * 0.72;
    });
    place(this.tops.filter(t => !t.team), Math.PI * 0.5, Math.PI * 0.3);
    place(this.tops.filter(t => t.team), Math.PI * 1.25, Math.PI * 1.75);
  }
  make(o) {
    const extra = o.id ? TOPS[o.id] : {};
    return {
      ...o, extra, x: 0, y: 0, vx: 0, vy: 0, max: o.spin, spin: o.spin, guard: o.guard * (extra.guard ?? 1), speed: o.speed * (extra.speed ?? 1), decay: o.decay * (extra.calm ?? 1),
      wait: o.wait / (extra.quick ?? 1), mass: (o.size / 0.115) ** 2, ready: 0.8, lunge: 0, wind: 0, knocked: 0, zap: 1, revives: extra.revive ? 1 : 0, out: false, touch: 0,
    };
  }
  get meterAt() {
    return 0.5 - 0.5 * Math.cos((this.meter / SWING) * Math.PI * 2);
  }
  // The one button: launches, then lunges.
  press() {
    if (this.phase === 'ready' && this.meter > 0.12) this.launch(this.meterAt);
    else if (this.phase === 'fight') return this.lunge();
    return false;
  }
  launch(quality) {
    const perfect = quality >= PERFECT;
    if (perfect) this.stats.perfects++;
    this.stats.fights++;
    this.phase = 'fight';
    this.nextPickup = 3 + this.chance() * 4;
    this.nextPulse = 3;
    for (const t of this.tops) {
      const q = t.team ? 0.4 + 0.6 * this.chance() : quality;
      t.spin = t.max * (0.75 + 0.25 * q) * (t.team ? 1 : this.fx.thumb * (perfect ? 1.12 : 1));
      t.max = Math.max(t.max, t.spin);
      const turn = this.chance() < 0.5 ? 1 : -1;
      t.vx = -t.x * 0.9 - t.y * 0.7 * turn;
      t.vy = -t.y * 0.9 + t.x * 0.7 * turn;
    }
    this.events.push({ type: 'launch', quality, perfect });
  }
  nearest(t) {
    let best = null;
    let far = Infinity;
    for (const o of this.tops) {
      if (o.team === t.team || o.out) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d < far) [best, far] = [o, d];
    }
    return best && { top: best, d: far, x: (best.x - t.x) / (far || 1), y: (best.y - t.y) / (far || 1) };
  }
  // Goes for the nearest top, unless you are steering away from it: then it is a dodge.
  lunge(t = this.me) {
    if (this.phase !== 'fight' || t.out || t.ready > 0) return false;
    const foe = this.nearest(t);
    if (!foe) return false;
    // Aims where it will be, or lunges at a circling top would miss.
    let x = foe.top.x + foe.top.vx * foe.d * 0.4 - t.x;
    let y = foe.top.y + foe.top.vy * foe.d * 0.4 - t.y;
    const far = Math.hypot(x, y) || 1;
    x /= far;
    y /= far;
    const p = t === this.me && this.push;
    const size = p ? Math.hypot(p.x, p.y) : 0;
    if (size > 0.3 && (p.x * x + p.y * y) / size < 0) [x, y] = [p.x / size, p.y / size];
    t.vx = t.vx * 0.3 + x * 2.1;
    t.vy = t.vy * 0.3 + y * 2.1;
    t.lunge = LUNGE_TIME;
    t.ready = t.wait / (this.bowl.quick ?? 1);
    this.events.push({ type: 'lunge', t });
    return true;
  }

  // ---------------------------------------------------------------- time

  step(dt) {
    this.stats.time += dt;
    if (this.fx.shelf) this.earn(this.fx.shelf * dt);
    if (this.phase === 'ready') {
      this.meter += dt;
      // The very first launch waits for a hand.
      if (this.meter >= AUTO_LAUNCH && this.stats.fights) this.launch(AUTO_QUALITY);
    } else if (this.phase === 'fight') this.fight(dt);
    else {
      this.left -= dt;
      this.roll(dt);
      if (this.left <= 0) this.toReady();
    }
  }
  // Where a top wants to go when nobody steers it.
  drive(t) {
    const foe = this.nearest(t);
    if (!foe) return { x: -t.x, y: -t.y };
    if (t.drive === 'middle') return foe.d < 0.4 ? { x: foe.x * 0.6, y: foe.y * 0.6 } : { x: -t.x * 2, y: -t.y * 2 };
    if (t.drive === 'circle') {
      const r = Math.hypot(t.x, t.y) || 1;
      const pull = (0.62 - r) * 3;
      return { x: -t.y / r + (t.x / r) * pull, y: t.x / r + (t.y / r) * pull };
    }
    return foe;
  }
  // Moves everything that is still in the bowl.
  roll(dt) {
    const { slope, drag, puddle } = this.bowl;
    for (const t of this.tops) {
      if (t.out) continue;
      t.ready = Math.max(0, t.ready - dt);
      t.lunge = Math.max(0, t.lunge - dt);
      t.knocked = Math.max(0, t.knocked - dt);
      t.touch = Math.max(0, t.touch - dt);
      let ax = -t.x * slope;
      let ay = -t.y * slope;
      if (this.phase === 'fight') {
        const mine = t === this.me;
        const go = (mine && this.push) || this.drive(t);
        const size = Math.max(1, Math.hypot(go.x, go.y));
        // A top left to itself is a little slower than one that is steered.
        const force = 2.5 * t.speed * (mine && !this.push ? 0.75 : 1) * (t.wind ? 0.2 : 1);
        ax += (go.x / size) * force;
        ay += (go.y / size) * force;
        if (t.lunges && !(mine && this.push)) this.consider(t, dt);
      }
      // A spinning top drifts sideways.
      const slow = Math.exp(-(drag + (puddle && t.x * t.x + t.y * t.y < puddle * puddle ? 1.6 : 0)) * dt);
      t.vx = (t.vx + (ax - t.vy * 0.5) * dt) * slow;
      t.vy = (t.vy + (ay + t.vx * 0.5) * dt) * slow;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      this.edge(t);
    }
  }
  consider(t, dt) {
    if (t.wind) {
      t.wind = Math.max(0, t.wind - dt);
      if (!t.wind) this.lunge(t);
    } else if (!t.ready) {
      const foe = this.nearest(t);
      if (foe && foe.d < 0.75) {
        t.wind = WINDUP;
        this.events.push({ type: 'wind', t });
      }
    }
  }
  edge(t) {
    const r = Math.hypot(t.x, t.y);
    const most = 1 - t.size * 0.6;
    if (r <= most) return;
    const nx = t.x / r;
    const ny = t.y / r;
    const speed = t.vx * nx + t.vy * ny;
    if (this.phase === 'fight' && t.knocked > 0 && speed > (this.bowl.rim + 0.55) * (t.champion ? 1.35 : 1)) return this.fall(t, true);
    t.x = nx * most;
    t.y = ny * most;
    if (speed > 0) {
      t.vx -= nx * speed * 1.6;
      t.vy -= ny * speed * 1.6;
      if (speed > 0.5) this.events.push({ type: 'rim', t, speed });
    }
  }
  fall(t, over) {
    if (!over && t.revives) {
      t.revives = 0;
      t.spin = t.max * t.extra.revive;
      this.events.push({ type: 'revive', t });
      return;
    }
    if (t.team) this.payFor(t, t.spin); // what was left of it counts as knocked off
    t.spin = 0;
    t.out = true;
    t.over = !!over;
    if (over && t.team) this.stats.ringOuts++;
    this.events.push({ type: 'fall', t, over });
  }
  // Half of the purse is paid for the spin knocked off, the rest for winning.
  payFor(t, spin) {
    const all = this.tops.reduce((sum, o) => sum + (o.team ? o.max : 0), 0);
    this.collect((this.purse(this.fightRound) * 0.5 * Math.min(spin, t.spin)) / all);
  }
  collect(n) {
    n *= TOPS[this.fighter].purse ?? 1;
    this.paid += n;
    this.earn(n);
  }
  harm(t, by, amount, how) {
    if (t.out || this.phase !== 'fight') return;
    const loss = Math.min(t.spin, amount / t.guard);
    if (t.team) this.payFor(t, loss);
    if (by.extra.drain && !by.out) by.spin = Math.min(by.max, by.spin + loss * by.extra.drain);
    t.spin -= loss;
    this.events.push({ type: 'harm', t, by, loss, share: loss / t.max, how });
    if (t.spin <= t.max * 1e-6) this.fall(t, false);
  }
  fight(dt) {
    this.fightTime += dt;
    this.roll(dt);
    // Long fights tire everybody out, so none lasts for ever.
    const tired = 1 + Math.max(0, this.fightTime - 25) / 6;
    for (const t of this.tops) {
      if (t.out) continue;
      t.spin -= t.max * t.decay * tired * dt;
      if (t.spin <= 0) this.fall(t, false);
      if (t.extra.zap && !t.out && (t.zap -= dt) <= 0) {
        t.zap = t.extra.zap;
        const foe = this.nearest(t);
        if (foe) {
          this.events.push({ type: 'zap', t, to: foe.top });
          this.harm(foe.top, t, t.atk * 0.55, 'zap');
        }
      }
    }
    for (let i = 0; i < this.tops.length; i++) for (let j = i + 1; j < this.tops.length; j++) this.meet(this.tops[i], this.tops[j]);
    this.pulse(dt);
    this.roller(dt);
    const alive = [0, 0];
    for (const t of this.tops) if (!t.out) alive[t.team]++;
    // If both sides stop together, yours was the last one spinning.
    if (!alive[1]) this.finish(true);
    else if (!alive[0]) this.finish(false);
  }
  meet(a, b) {
    if (a.out || b.out) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1e-6;
    const gap = a.size + b.size - d;
    if (gap < 0) return;
    const nx = dx / d;
    const ny = dy / d;
    const ma = b.mass / (a.mass + b.mass);
    a.x -= nx * gap * ma;
    a.y -= ny * gap * ma;
    b.x += nx * gap * (1 - ma);
    b.y += ny * gap * (1 - ma);
    const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (speed <= 0) return;
    const push = 1.85 * speed;
    a.vx -= nx * push * ma;
    a.vy -= ny * push * ma;
    b.vx += nx * push * (1 - ma);
    b.vy += ny * push * (1 - ma);
    if (a.team === b.team || a.touch) return;
    a.touch = 0.1;
    this.shove(a, b, nx, ny);
    this.shove(b, a, -nx, -ny);
    this.stats.hits++;
    this.events.push({ type: 'hit', x: a.x + nx * a.size, y: a.y + ny * a.size, speed, hard: a.lunge > 0 || b.lunge > 0, clash: a.lunge > 0 && b.lunge > 0 });
    const ab = this.bite(a, b, speed);
    const ba = this.bite(b, a, speed);
    this.harm(b, a, ab.amount, ab.how);
    this.harm(a, b, ba.amount, ba.how);
  }
  // Spinning tops kick each other away, the stronger one harder.
  shove(a, b, nx, ny) {
    const strength = limit(((a.atk * 15) / (b.max * b.guard)) ** 0.7, 0.15, 1.8) * (a.extra.shove ?? 1);
    const kick = (0.44 * strength * (a.lunge > 0 ? 2.1 : 1)) / Math.sqrt(b.mass);
    b.vx += nx * kick;
    b.vy += ny * kick;
    b.knocked = 0.7;
  }
  bite(a, b, speed) {
    let amount = a.atk * (0.45 + 0.45 * Math.min(speed, 3));
    let how = '';
    if (a.lunge > 0) {
      amount *= 1.9;
      how = 'lunge';
    }
    if (b.lunge > 0) amount *= 0.5;
    if (a.extra.lucky && this.chance() < a.extra.lucky) {
      amount *= 3;
      how = 'lucky';
    }
    if (a.extra.temper) amount *= 1 + a.extra.temper * (1 - a.spin / a.max);
    return { amount, how };
  }
  // What the bowl itself does.
  pulse(dt) {
    const every = this.bowl.wave ?? this.bowl.blast;
    if (!every || (this.nextPulse -= dt) > 0) return;
    this.nextPulse = every;
    const a = this.chance() * Math.PI * 2;
    for (const t of this.tops) {
      const r = Math.hypot(t.x, t.y) || 1;
      if (this.bowl.wave) {
        t.vx += Math.cos(a) * 0.9;
        t.vy += Math.sin(a) * 0.9;
      } else if (r < 0.55) {
        t.vx += (t.x / r) * 1.5;
        t.vy += (t.y / r) * 1.5;
      }
    }
    this.events.push({ type: this.bowl.wave ? 'wave' : 'blast', angle: a });
  }
  // Loose marbles roll through the bowl. Touch one to have it.
  roller(dt) {
    if ((this.nextPickup -= dt) <= 0) {
      this.nextPickup = 5 + this.chance() * 5;
      const a = this.chance() * Math.PI * 2;
      this.pickups.push({ x: Math.cos(a) * 0.9, y: Math.sin(a) * 0.9, vx: -Math.sin(a) * 0.6, vy: Math.cos(a) * 0.6, age: 0, colour: Math.floor(this.chance() * 5) });
    }
    this.pickups = this.pickups.filter(p => {
      p.age += dt;
      p.vx -= p.x * dt * 0.9;
      p.vy -= p.y * dt * 0.9;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (this.tops.some(t => !t.team && !t.out && Math.hypot(t.x - p.x, t.y - p.y) < t.size + 0.06)) {
        const n = this.purse(this.fightRound) * 0.18;
        this.collect(n);
        this.events.push({ type: 'marble', x: p.x, y: p.y, n });
        return false;
      }
      return p.age < 7;
    });
  }
  finish(won) {
    this.phase = 'over';
    this.left = REST;
    this.won = won;
    const round = this.fightRound;
    let top = null;
    if (won) {
      this.stats.wins++;
      this.collect(this.purse(round) * 0.5);
      const first = round > this.best;
      this.best = Math.max(this.best, round);
      this.record = Math.max(this.record, round);
      if (first && isChampion(round)) {
        const id = bowlOf(round).champion;
        if (!this.owned.includes(id)) {
          this.owned.push(id);
          this.owned.sort((a, b) => TOP_IDS.indexOf(a) - TOP_IDS.indexOf(b));
          top = id;
          this.refresh();
        }
      }
      if (this.climb) {
        if (this.patience > 0) this.patience--;
        else this.round = Math.min(this.best + 1, round + 1);
      }
    } else if (this.climb && round > 1) {
      // Step back, earn a little, and try again.
      this.round = round - 1;
      this.patience = 2;
    }
    const last = BOWLS.length * ROUNDS;
    this.events.push({ type: won ? 'won' : 'lost', round, paid: this.paid, top, end: won && round === last && !this.ended });
    if (won && round === last) this.ended = true;
  }
  // Only the shelf earns while nobody is looking.
  catchUp(seconds) {
    const time = limit(seconds, 0, this.fx.away);
    const got = this.fx.shelf * (time < 60 ? time : 60 + (time - 60) * AWAY_RATE);
    this.earn(got);
    return { time, marbles: got };
  }

  // ---------------------------------------------------------------- saving

  save() {
    return {
      version: SAVE_VERSION, marbles: this.marbles, parts: { ...this.parts }, shelf: { ...this.shelf }, best: this.best, from: this.from, round: this.round, climb: this.climb,
      owned: [...this.owned], fighter: this.fighter, gen: this.gen, stories: this.stories, heirlooms: { ...this.heirlooms }, record: this.record, ended: this.ended,
      stats: { ...this.stats }, settings: { ...this.settings },
    };
  }
  // Every value is checked, because saves can be damaged or pasted in. Throws if it is not a save at all.
  load(d) {
    if (!d || typeof d !== 'object' || d.version !== SAVE_VERSION) throw new Error('Not a save');
    const amount = (v, most = 1e200) => (Number.isFinite(v) && v > 0 ? Math.min(v, most) : 0);
    const whole = (v, most) => Math.floor(amount(v, most));
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    this.owned = TOP_IDS.filter(k => k === 'penny' || (Array.isArray(d.owned) && d.owned.includes(k)));
    this.fighter = this.owned.includes(d.fighter) ? d.fighter : 'penny';
    this.gen = whole(d.gen, 1e6);
    this.stories = whole(d.stories, 1e15);
    for (const k in HEIRLOOMS) this.heirlooms[k] = whole(own(d.heirlooms, k), HEIRLOOMS[k].most);
    for (const k in PARTS) this.parts[k] = whole(own(d.parts, k), PARTS[k].most);
    for (const k in TOPS) this.shelf[k] = this.owned.includes(k) ? whole(own(d.shelf, k), 2000) : 0;
    this.marbles = amount(d.marbles);
    this.best = whole(d.best, 500);
    this.from = Math.min(this.best, whole(d.from, 500));
    this.record = Math.max(this.best, whole(d.record, 500));
    this.round = limit(whole(d.round, 501), 1, this.best + 1);
    this.climb = d.climb !== false;
    this.ended = d.ended === true;
    for (const k in this.stats) this.stats[k] = amount(own(d.stats, k));
    this.settings.sound = own(d.settings, 'sound') !== false;
    this.refresh();
  }
}
