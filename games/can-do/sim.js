// The rules of Can Do. No page, drawing or sound. Everything to balance is in the tables below and the getters of Sim.

const BILLION = 1e9;

// Where things stand in the yard, in metres. -z is towards the mountain. `r` keeps the player out, `stand` is where they work,
// and `look` is the height of what they look at there.
const PLACES = {
  pile: { x: 0, z: -9.4, r: 3.3, stand: [0, -5], look: 1.15 },
  press: { x: -3.8, z: -3.6, r: 1.15, stand: [-3.8, -1.5], look: 1.1 },
  truck: { x: 4.6, z: -4, r: 2.1, stand: [3.5, -0.7], look: 1.75 },
};
const YARD = 12.5; // How far from the middle a player can go, and
const BACK = -7.5; // how far towards the mountain, where the helpers work.

// What the cans are carried in, and how many fit. Flat cans take a fifth of the room.
const CARRY = [
  { name: 'Bare hands', room: 4 },
  { name: 'Carrier bag', room: 12 },
  { name: 'Two bags', room: 30 },
  { name: 'Lots of bags', room: 80 },
  { name: 'Wheelbarrow', room: 250 },
  { name: 'Shopping trolley', room: 800 },
  { name: 'Wheelie bin', room: 2500 },
  { name: 'Bathtub on wheels', room: 8000 },
  { name: 'Skip on wheels', room: 25000 },
  { name: 'Shrinking bag', room: 80000 },
  { name: 'Black hole in a bucket', room: 300000 },
  { name: 'Two black holes', room: 1e6 },
];
const FLAT = 5;

// The hand press, and how many cans one pull crushes.
const PRESS = [
  { name: 'Hand press', plate: 1 },
  { name: 'Two-can press', plate: 2 },
  { name: 'Five-can press', plate: 5 },
  { name: 'Dozen press', plate: 12 },
  { name: 'Party press', plate: 35 },
  { name: 'Hundred press', plate: 100 },
  { name: 'Stack press', plate: 300 },
  { name: 'Thousand press', plate: 1000 },
  { name: 'Thunder press', plate: 3000 },
  { name: 'Earthquake press', plate: 10000 },
  { name: 'Volcano press', plate: 35000 },
  { name: 'Everything press', plate: 120000 },
];

const ladder = (first, times) => level => first * times ** level;
// `most` is the highest level. Ids are stored in saves: never rename one.
const UPS = {
  press: { name: 'Bigger press', most: PRESS.length - 1, cost: ladder(12, 6), text: l => `${PRESS[l + 1].name}: ${PRESS[l + 1].plate.toLocaleString('en')} cans with every pull` },
  carry: { name: 'Carry more', most: CARRY.length - 1, cost: ladder(8, 5.8), text: l => `${CARRY[l + 1].name}: room for ${CARRY[l + 1].room.toLocaleString('en')} cans` },
  speed: { name: 'Oil the press', most: 10, cost: ladder(25, 5.8), text: () => 'Pull the lever faster' },
  shoes: { name: 'Quick shoes', most: 6, cost: ladder(20, 9), text: () => 'Walk and grab faster' },
  shine: { name: 'Shinier cans', most: 14, cost: ladder(45, 5.2), text: () => 'Every can sells for a quarter more' },
  lucky: { name: 'Lucky magnet', most: 5, cost: ladder(300, 12), text: () => 'Golden cans roll by more often' },
  chute: { name: 'Selling slide', most: 1, cost: ladder(9000, 1), text: () => 'Flat cans slide to the truck by themselves' },
  motor: { name: 'Press motor', most: 3, cost: ladder(4000, 40), text: l => (l ? 'The press pulls itself faster' : 'The press pulls itself when you do not') },
  belt: { name: 'Can conveyor', most: 5, cost: ladder(20000, 14), text: l => (l ? 'Brings cans to the press faster' : 'Brings cans to the press by itself') },
};

// They crush and sell by themselves. `rate` is cans a second for each.
const HELPERS = {
  raccoon: { name: 'Air stamper', first: 60, rate: 0.5, text: 'Hiss, stamp, hiss, stamp. All day long.' },
  hammer: { name: 'Power hammer', first: 1000, rate: 4, text: 'A blacksmith would be jealous.' },
  elephant: { name: 'Hydraulic press', first: 17000, rate: 30, text: 'Slow, quiet and very, very strong.' },
  roller: { name: 'Steamroller', first: 280000, rate: 220, text: 'Slow, but nothing stays round.' },
  dinosaur: { name: 'Excavator', first: 4.5e6, rate: 1600, text: 'Pats cans flat with its bucket.' },
  robot: { name: 'Drop tower', first: 5.5e7, rate: 11000, text: 'Forty tonnes, straight down.' },
  moon: { name: 'The Moon', first: 6e8, rate: 80000, text: 'On a very long rope.' },
};
const DEARER = 1.4; // Each next one of a kind costs this much more.
const TEAM = 10; // Every so many of a kind makes all of that kind half as fast again.

// Things that sound like cans but are not. They turn up in the press, in this order, and each adds a tenth to the pay for ever.
const FINDS = [
  { id: 'candle', at: 60, name: 'Candle', text: 'Can-dle. Still smells of vanilla.' },
  { id: 'candy', at: 600, name: 'Candy cane', text: 'Two cans in one name!' },
  { id: 'canary', at: 5000, name: 'Canary', text: 'Stuffed. Still quite proud.' },
  { id: 'cannon', at: 40000, name: 'Cannon', text: 'Do not put it back in the press.' },
  { id: 'cantaloupe', at: 300000, name: 'Cantaloupe', text: 'A melon. It got off lightly.' },
  { id: 'toucan', at: 2e6, name: 'Toucan', text: 'Three more and it is a six-pack.' },
  { id: 'canoe', at: 1.2e7, name: 'Canoe', text: 'Can you? Canoe!' },
  { id: 'pelican', at: 6e7, name: 'Pelican', text: 'If a pelican can, you can.' },
  { id: 'candelabra', at: 2.5e8, name: 'Candelabra', text: 'Very posh for a scrapyard.' },
  { id: 'cancan', at: 6e8, name: 'Can-can dancer', text: 'Kicks higher than the fence.' },
];

const FIZZ_FILL = 24; // Seconds of pulling that fill the fizz.
const FIZZ_LAST = 8;
const AWAY_MOST = 3600; // Helpers go on for this long after the game is closed, at half speed.

const whole = (v, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);

class Sim {
  // `data` is a save, in which nothing is trusted.
  constructor(data = {}, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.money = whole(data.money);
    this.won = data.won === true;
    this.crushed = whole(data.crushed, this.won ? Number.MAX_SAFE_INTEGER : BILLION - 1);
    if (this.won) this.crushed = Math.max(BILLION, this.crushed);
    this.byHand = whole(data.byHand, this.crushed);
    this.time = Number.isFinite(data.time) && data.time > 0 ? data.time : 0;
    this.finds = whole(data.finds, FINDS.length);
    this.ups = Object.fromEntries(Object.entries(UPS).map(([id, u]) => [id, whole(data.ups?.[id], u.most)]));
    this.helpers = Object.fromEntries(Object.keys(HELPERS).map(id => [id, whole(data.helpers?.[id], 500)]));
    this.raw = whole(data.raw, this.room);
    this.flats = whole(data.flats, this.room * FLAT);
    this.hopper = whole(data.hopper, this.room * 4);
    this.crate = whole(data.crate, this.room * 100);
    if (this.last) this.raw = this.flats = this.hopper = this.crate = 0;
    this.fizz = 0; // From 0 to 1.
    this.fizzing = 0; // Seconds left.
    this.part = 0; // Of a can, from the helpers.
    this.change = 0; // Of a dollar, from sales.
    this.beltPart = 0;
    this.rest = 0; // Until the motor pulls again.
    this.me = { x: 0, z: 1.5, yaw: 0, pitch: -0.05, moving: 0 };
    this.stick = { x: 0, z: 0 };
    this.goal = null;
    this.task = null;
    this.held = false;
    this.tap = false;
    this.wait = 0;
    this.stroke = null; // { t from 0 to 1, auto, n, done }
    this.gold = null;
    this.goldIn = 50;
  }
  save() {
    const { money, won, crushed, byHand, time, finds, ups, helpers, raw, flats, hopper, crate } = this;
    return { version: 1, money, won, crushed, byHand, time, finds, ups, helpers, raw, flats, hopper, crate };
  }

  // ---- how good everything is ----
  // One can is left, and it is yours. All the helpers stop to watch.
  get last() { return !this.won && this.crushed === BILLION - 1; }
  get room() { return this.last ? 1 : CARRY[this.ups.carry].room; }
  get plate() { return this.last ? 1 : PRESS[this.ups.press].plate; }
  get pullTime() { return this.last ? 2.2 : 0.95 * 0.88 ** this.ups.speed / (this.fizzing > 0 ? 1.6 : 1); }
  get grabTime() { return 0.34 * 0.9 ** this.ups.shoes; }
  get pace() { return 4.2 * 1.1 ** this.ups.shoes; }
  get pay() { return 1.25 ** this.ups.shine * (1 + this.finds / 10); }
  helperRate(id) {
    const n = this.helpers[id];
    return n * HELPERS[id].rate * 1.5 ** Math.floor(n / TEAM);
  }
  get rate() {
    if (this.last) return 0;
    let sum = 0;
    for (const id in HELPERS) sum += this.helperRate(id);
    return sum;
  }
  get beltRate() { return this.ups.belt && !this.last ? this.room / [12, 8, 5.5, 4, 3][this.ups.belt - 1] : 0; }
  get motorRest() { return [Infinity, 3, 1.5, 0.6][this.ups.motor]; }

  // ---- the shop ----
  cost(id) {
    if (UPS[id]) return this.ups[id] < UPS[id].most ? Math.round(UPS[id].cost(this.ups[id])) : null;
    return Math.round(HELPERS[id].first * DEARER ** this.helpers[id]);
  }
  canBuy(id) {
    const cost = this.cost(id);
    return cost !== null && cost <= this.money;
  }
  // A thing is a surprise until it is nearly affordable, so the shop starts small.
  shown(id) {
    if (UPS[id]) return this.ups[id] > 0 || UPS[id].cost(0) <= Math.max(30, this.most * 3);
    return this.helpers[id] > 0 || HELPERS[id].first <= Math.max(30, this.most * 3);
  }
  // Roughly the most money ever held, without storing it: what was made so far.
  get most() { return Math.max(this.money, this.crushed); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    if (UPS[id]) this.ups[id]++;
    else this.helpers[id]++;
    this.events.push({ type: 'buy', id });
    return true;
  }

  // ---- what the player does ----
  near(id) {
    const [x, z] = PLACES[id].stand;
    return Math.hypot(this.me.x - x, this.me.z - z) < 0.9;
  }
  // The sensible next thing to do. The big button shows it, does it, and walks there first if need be.
  next() {
    const flatRoom = this.room * FLAT;
    if (this.flats) return { id: 'truck', what: 'sell' };
    if (this.raw) return this.raw < this.room && this.near('pile') ? { id: 'pile', what: 'grab' } : { id: 'press', what: 'tip' };
    if (this.crate && (!this.hopper || this.crate >= flatRoom) && !this.ups.chute) return { id: 'press', what: 'take' };
    if (this.hopper) return { id: 'press', what: 'crush' };
    return { id: 'pile', what: 'grab' };
  }
  // Goes to a place and works there. Holding on goes on crushing.
  use(id, held = false) {
    this.task = id;
    this.tap = true;
    this.held = held;
    this.goal = this.near(id) && Math.abs(this.turnTo(id)) < 0.5 ? null : id;
  }
  press() { this.use(this.next().id, true); }
  release() { this.held = false; }
  walk(x, z) {
    this.stick.x = x;
    this.stick.z = z;
    if (x || z) this.goal = this.task = null;
  }
  look(dx, dy) {
    this.me.yaw += dx;
    this.me.pitch = Math.max(-1.2, Math.min(1.1, this.me.pitch + dy));
  }
  turnTo(id) {
    const p = PLACES[id], { me } = this;
    const d = Math.atan2(me.x - p.x, me.z - p.z) - me.yaw;
    return Math.atan2(Math.sin(d), Math.cos(d));
  }
  catchGold() {
    if (!this.gold) return 0;
    const { x, z } = this.gold;
    // Worth a good while of whatever pays best now.
    const pay = Math.ceil(Math.max(this.plate * 25, this.rate * 40) * this.pay);
    this.gold = null;
    this.money += pay;
    this.events.push({ type: 'gold', pay, x, z });
    return pay;
  }

  // ---- time passes ----
  step(dt) {
    this.time += dt;
    this.move(dt);
    this.work(dt);
    this.pull(dt);
    this.machines(dt);
    this.rollGold(dt);
  }
  move(dt) {
    const { me, stick, goal } = this;
    let vx = 0, vz = 0;
    if (goal) {
      const [x, z] = PLACES[goal].stand;
      const dx = x - me.x, dz = z - me.z, far = Math.hypot(dx, dz);
      const go = Math.min(1, far / (this.pace * dt || 1));
      if (far > 0.01) [vx, vz] = [dx / far * go, dz / far * go];
      const turn = this.turnTo(goal), k = 1 - Math.exp(-dt * 8);
      me.yaw += turn * k;
      const p = PLACES[goal], down = Math.atan2(p.look - 1.6, Math.hypot(me.x - p.x, me.z - p.z));
      me.pitch += (down - me.pitch) * k;
      if (far < 0.06 && Math.abs(turn) < 0.05) this.goal = null;
    } else if (stick.x || stick.z) {
      const size = Math.max(1, Math.hypot(stick.x, stick.z)), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
      vx = (stick.x * c + stick.z * s) / size;
      vz = (-stick.x * s + stick.z * c) / size;
    }
    me.moving = Math.hypot(vx, vz);
    me.x += vx * this.pace * dt;
    me.z += vz * this.pace * dt;
    for (const p of Object.values(PLACES)) {
      const dx = me.x - p.x, dz = me.z - p.z, far = Math.hypot(dx, dz) || 1;
      if (far < p.r) {
        me.x = p.x + dx / far * p.r;
        me.z = p.z + dz / far * p.r;
      }
    }
    const far = Math.hypot(me.x, me.z);
    if (far > YARD) {
      me.x *= YARD / far;
      me.z *= YARD / far;
    }
    me.z = Math.max(BACK, me.z);
    if (this.gold && Math.hypot(me.x - this.gold.x, me.z - this.gold.z) < 1.1) this.catchGold();
  }
  work(dt) {
    this.wait = Math.max(0, this.wait - dt);
    if (!this.task || this.wait || !this.near(this.task)) return;
    if (this.task === 'pile') {
      const n = Math.min(Math.ceil(this.room / 4), this.room - this.raw);
      if (n > 0) {
        this.raw += n;
        this.wait = this.grabTime;
        this.events.push({ type: 'grab', n });
      } else this.stop();
    } else if (this.task === 'truck') {
      const { flats } = this;
      this.flats = 0;
      this.stop();
      if (flats) this.sell(flats, true);
      else this.events.push({ type: 'nothing', at: 'truck' });
    } else if (this.raw) {
      this.hopper += this.raw;
      this.events.push({ type: 'tip', n: this.raw });
      this.raw = 0;
      this.wait = 0.25;
      this.tap = false;
      if (!this.held) this.stop();
    } else if (this.crate && !this.flats && !this.ups.chute && !this.stroke && (!this.hopper || this.crate >= this.room * FLAT)) {
      this.flats = Math.min(this.crate, this.room * FLAT);
      this.crate -= this.flats;
      this.events.push({ type: 'take', n: this.flats });
      this.stop();
    } else if (this.hopper) {
      if (this.stroke && !this.stroke.auto) {
        // A press during a pull counts for the next one.
        if (!this.tap && !this.held) this.stop();
      } else if (this.tap || this.held) {
        if (this.stroke) this.stroke.auto = false;
        else this.stroke = { t: 0, auto: false, n: 0, done: false };
        this.tap = false;
      } else this.stop();
    } else if (!this.stroke) {
      if (!this.crate && !this.held && !this.ups.motor) this.events.push({ type: 'nothing', at: 'press' });
      this.stop();
    }
  }
  stop() {
    this.task = null;
    this.held = this.tap = false;
  }
  pull(dt) {
    const s = this.stroke;
    this.fizzing = Math.max(0, this.fizzing - dt);
    if (!s) {
      this.rest += dt;
      if (this.ups.motor && !this.last && this.hopper && this.rest > this.pullTime * this.motorRest) this.stroke = { t: 0, auto: true, n: 0, done: false };
      return;
    }
    this.rest = 0;
    s.t += dt / this.pullTime;
    if (!s.done && s.t >= 0.5) {
      s.done = true;
      const { last } = this;
      s.n = Math.min(this.hopper, this.plate * (this.fizzing > 0 ? 2 : 1));
      this.hopper -= s.n;
      this.crate += s.n;
      this.events.push({ type: 'crush', n: s.n, auto: s.auto });
      if (last) {
        this.crate = 0;
        this.crushed = BILLION;
        this.byHand++;
        this.won = true;
        this.events.push({ type: 'won' });
      } else {
        if (!s.auto) this.byHand += s.n;
        this.count(s.n);
        if (!s.auto && !this.last) this.handy();
      }
    }
    if (s.t >= 1) this.stroke = null;
  }
  // What only pulling the lever yourself brings: fizz and finds.
  handy() {
    if (!this.fizzing && (this.fizz += this.pullTime / FIZZ_FILL) >= 1) {
      this.fizz = 0;
      this.fizzing = FIZZ_LAST;
      this.events.push({ type: 'fizz' });
    }
    const find = FINDS[this.finds];
    if (find && this.crushed >= find.at) {
      this.finds++;
      this.events.push({ type: 'find', find });
    }
  }
  count(n) {
    const before = this.crushed;
    // The last can of the billion waits for the player.
    this.crushed += this.won ? n : Math.min(n, BILLION - 1 - before);
    for (let step = 100; step < BILLION; step *= 10) if (before < step && this.crushed >= step) this.events.push({ type: 'milestone', at: step });
    if (this.won && Math.floor(before / BILLION) < Math.floor(this.crushed / BILLION)) this.events.push({ type: 'again', times: Math.floor(this.crushed / BILLION) });
    if (this.last) {
      this.sell(this.crate + this.flats);
      this.raw = this.flats = this.hopper = this.crate = 0;
      this.fizz = this.fizzing = 0;
      this.stroke = null;
      this.stop();
      this.events.push({ type: 'last' });
    }
  }
  sell(n, hand = false) {
    // Helpers sell a few cans many times a second, so rounding each sale would pay them far too much or nothing.
    const all = n * this.pay + this.change, pay = Math.floor(all + 1e-9);
    this.change = Math.max(0, all - pay);
    this.money += pay;
    if (hand) this.events.push({ type: 'sell', n, pay });
  }
  machines(dt) {
    if (this.last) return;
    this.part += this.rate * dt;
    const n = Math.floor(this.part);
    if (n) {
      this.part -= n;
      this.sell(n);
      this.count(n);
      if (this.last) return;
    }
    if (this.ups.belt && this.hopper < this.room * 3) {
      this.beltPart += this.beltRate * dt;
      const m = Math.floor(this.beltPart);
      this.beltPart -= m;
      this.hopper += m;
    }
    if (this.ups.chute && this.crate && !(this.stroke?.done)) {
      this.sell(this.crate);
      this.events.push({ type: 'slide', n: this.crate });
      this.crate = 0;
    }
  }
  rollGold(dt) {
    if (this.gold) {
      this.gold.t += dt;
      this.gold.x += this.gold.v * dt;
      if (Math.abs(this.gold.x) > 14) this.gold = null;
      return;
    }
    if (this.last || (this.goldIn -= dt) > 0) return;
    this.goldIn = (70 + this.chance() * 50) * 0.85 ** this.ups.lucky;
    const side = this.chance() < 0.5 ? -1 : 1;
    this.gold = { t: 0, x: -13.5 * side, z: -0.2 + this.chance() * 0.9, v: 1.25 * side };
    this.events.push({ type: 'roll' });
  }
  // The helpers after the game was closed for some time. Returns what they did, or null.
  away(seconds) {
    if (!(seconds > 60) || !this.rate) return null;
    const before = { money: this.money, crushed: this.crushed };
    const n = Math.floor(this.rate * Math.min(AWAY_MOST, seconds) / 2);
    const done = this.won ? n : Math.min(n, BILLION - 1 - this.crushed);
    this.sell(done);
    this.count(done);
    this.events.length = 0;
    return { money: this.money - before.money, crushed: this.crushed - before.crushed };
  }
}
