// Deadweight: rules, balance and simulated players. No drawing or browser features.
// Needs shared/random.js and physics.js. Everything happens in a flat plane: x is right, y is up, water is at y = 0.
// Ships and cargo are drawn in their own metres: a ship's deck is at y = 0, and cargo stands on y = 0.

const limit = (n, low, high) => Math.min(high, Math.max(low, n));
const toward = (from, to, most) => from + limit(to - from, -most, most);
const DEGREE = Math.PI / 180;
const slab = (left, bottom, right, top) => [[left, bottom], [right, bottom], [right, top], [left, top]];

// ---------------------------------------------------------------- cargo

// `from` is how much must have been delivered before it turns up. `density` is in tonnes per square metre of outline.
const CARGO = [
  { id: 'chest', name: 'Tea chest', worth: 20, from: 0, density: 0.6, shapes: [slab(-0.7, 0, 0.7, 1.3)], about: 'Square, steady, and full of spoons.' },
  { id: 'mattress', name: 'Feather mattress', worth: 20, from: 0, density: 0.3, grip: 1, bounce: 0.2, shapes: [slab(-1.4, 0, 1.4, 0.5)], about: 'Grips whatever is put on it.' },
  { id: 'wardrobe', name: 'Wardrobe', worth: 35, from: 0, density: 0.45, shapes: [slab(-0.65, 0, 0.65, 2.4)], about: 'Better lying down.' },
  { id: 'table', name: 'Kitchen table', worth: 35, from: 0, density: 0.6, shapes: [slab(-1.5, 1, 1.5, 1.28), slab(-1.4, 0, -1.08, 1), slab(1.08, 0, 1.4, 1)], about: 'A shelf. Upside down, a tray.' },
  { id: 'cheese', name: 'Prize cheese', worth: 50, from: 0, density: 0.6, shapes: [{ x: 0, y: 0.7, r: 0.7 }], about: 'It rolls. Give it somewhere to sit.' },
  { id: 'bath', name: 'Bathtub', worth: 45, from: 600, density: 0.9, shapes: [slab(-1.3, 0, 1.3, 0.3), slab(-1.3, 0.3, -1, 1), slab(1, 0.3, 1.3, 1)], about: 'Holds a cheese very nicely.' },
  { id: 'piano', name: 'Upright piano', worth: 65, from: 1400, density: 0.9, shapes: [slab(-0.8, 0, 0.1, 1.8), slab(0.1, 0, 0.9, 0.95)], about: 'Heavy, and out of tune.' },
  { id: 'postbox', name: 'Postbox', worth: 60, from: 2600, density: 1.3, shapes: [slab(-0.45, 0, 0.45, 2)], about: 'Dense. Nobody has emptied it.' },
  { id: 'canoe', name: 'Canoe', worth: 55, from: 4000, density: 0.4, shapes: [slab(-1.5, 0, 1.5, 0.38), [[1.5, 0], [2.4, 0.85], [2, 0.85], [1.5, 0.38]], [[-1.5, 0], [-1.5, 0.38], [-2, 0.85], [-2.4, 0.85]]], about: 'Long, and cannot see why it needs a ship.' },
  { id: 'bell', name: 'Church bell', worth: 95, from: 5500, density: 1.6, shapes: [[[-1, 0], [1, 0], [0.55, 1.5], [-0.55, 1.5]]], about: 'The heaviest thing in the parish.' },
  { id: 'ice', name: 'Block of ice', worth: 80, from: 7500, density: 0.9, grip: 0.06, shapes: [slab(-0.9, 0, 0.9, 1.1)], about: 'Wedge it in, or say goodbye.' },
  { id: 'goose', name: 'Crated goose', worth: 100, from: 9500, density: 0.6, hops: true, shapes: [slab(-0.65, 0, 0.65, 1.15)], about: 'It does not want to go.' },
  { id: 'clock', name: 'Grandfather clock', worth: 80, from: 12000, density: 0.7, shapes: [slab(-0.45, 0, 0.45, 2.3), [[-0.6, 2.3], [0.6, 2.3], [0, 2.75]]], about: 'Pointed at one end.' },
  { id: 'roof', name: 'Bandstand roof', worth: 95, from: 15000, density: 0.5, shapes: [[[-1.7, 0], [1.7, 0], [0, 1.2]]], about: 'Nothing sits on it, unless it is upside down.' },
  { id: 'anchor', name: 'Old anchor', worth: 110, from: 19000, density: 2.4, shapes: [slab(-0.17, 0.35, 0.17, 2.3), slab(-0.7, 1.8, 0.7, 2.05), [[0, 0], [1, 0.75], [0.8, 0.95], [0, 0.4]], [[0, 0], [0, 0.4], [-0.8, 0.95], [-1, 0.75]]], about: 'Has never once been any help.' },
  { id: 'founder', name: 'Statue of the Founder', worth: 130, from: 24000, density: 1.4, shapes: [slab(-0.75, 0, 0.75, 0.7), slab(-0.35, 0.7, 0.35, 2.4), slab(0.35, 1.7, 1.2, 1.98)], about: 'Pointing at the wrong island.' },
  { id: 'hall', name: 'The Town Hall', worth: 260, from: 32000, density: 0.55, once: true, shapes: [slab(-1.9, 0, 1.9, 1.7), [[-2.1, 1.7], [2.1, 1.7], [0, 2.7]]], about: 'All of it. They would not leave without it.' },
];
const kindOf = id => CARGO.find(c => c.id === id);
const bodyOf = kind => new Body(kind.shapes, { density: kind.density, grip: kind.grip ?? 0.6, bounce: kind.bounce ?? 0.04 });

// ---------------------------------------------------------------- ships

// stiff: how hard she rights herself. steady: how fast rolling dies away. Both are for an empty ship: cargo high up
// makes her tender, because its weight leans with her. storm: the size of her waves, in degrees.
// marks: the scores for the winter, summer and tropical load lines.
const SHIPS = [
  { id: 'patience', name: 'Patience', from: 0, mass: 60, inertia: 900, stiff: 1800, steady: 1000, storm: 11, half: 5.6, marks: [500, 1000, 1700],
    about: 'A flat, forgiving coal barge.', parts: [slab(-5.6, -0.7, 5.6, 0), slab(-5.8, -0.7, -5.6, 0.22), slab(5.6, -0.7, 5.8, 0.22)] },
  { id: 'tureen', name: 'Soup Tureen', from: 2000, mass: 60, inertia: 800, stiff: 1500, steady: 680, storm: 11.5, half: 5.2, marks: [450, 900, 1500],
    about: 'A round old tub with a deep hold. She rolls.', parts: [slab(-2.7, -2.1, 2.7, -1.7), slab(-3.1, -2.1, -2.7, 0), slab(2.7, -2.1, 3.1, 0), slab(-5.2, -0.6, -3.1, 0), slab(3.1, -0.6, 5.2, 0)] },
  { id: 'sisters', name: 'Two Sisters', from: 6000, mass: 70, inertia: 1200, stiff: 2250, steady: 1000, storm: 13, half: 6.2, marks: [500, 1000, 1700],
    about: 'Two hulls that agree on nothing, with a gap between.', parts: [slab(-6.2, -0.7, -0.95, 0), slab(0.95, -0.7, 6.2, 0), slab(-6.4, -0.7, -6.2, 0.22), slab(6.2, -0.7, 6.4, 0.22)] },
  { id: 'landing', name: 'Half Landing', from: 13000, mass: 65, inertia: 1000, stiff: 1900, steady: 900, storm: 12, half: 5.4, marks: [500, 1000, 1600],
    about: 'One deck up, one deck down. Built by two brothers.', parts: [slab(-5.4, -0.7, 0, 0), slab(0, -0.7, 5.4, 1.3), slab(-5.6, -0.7, -5.4, 0.22), slab(5.4, 0, 5.6, 1.52)] },
  { id: 'agatha', name: 'Aunt Agatha', from: 22000, mass: 60, inertia: 850, stiff: 1700, steady: 800, storm: 11, half: 4.9, marks: [400, 800, 1400],
    about: 'A narrow steamer with her funnel in the way.', parts: [slab(-4.9, -0.7, 4.9, 0), slab(-0.6, 0, 0.6, 2.4), slab(-5.1, -0.7, -4.9, 0.22), slab(4.9, -0.7, 5.1, 0.22)] },
];
const shipOf = id => SHIPS.find(s => s.id === id);
const MARKS = [{ id: 'winter', name: 'Winter', short: 'W' }, { id: 'summer', name: 'Summer', short: 'S' }, { id: 'tropical', name: 'Tropical', short: 'T' }];
const marksFor = (ship, score) => ship.marks.filter(m => score >= m).length;

const FREEBOARD = 1.7; // how far an empty ship's deck is above the water
const KEEL = 1.5; // how far her middle is below the deck
const FLOAT = 700; // how much weight sinks her by a metre, in kilonewtons
const TURTLE = 40 * DEGREE; // past this she has no wish to come back
const LOST = 38 * DEGREE; // ... and here the voyage is over
const BALLAST = 4.5 * DEGREE; // how far shifting all the ballast leans an empty ship

const PIECES = 18; // in one voyage
const TIDE = 170; // seconds of loading, from the first drop
const CRANE = { reach: 8.6, quick: 8, pull: 13, rope: 4.2, sway: 0.65, still: 1, gap: 0.9, hoist: 9, wait: 0.75 };
const STORM = { calm: 3.5, waves: 8, every: 3.3, warn: 1.7, long: 2.9, after: 3.2, gust: 0.75 };
STORM.length = STORM.calm + STORM.waves * STORM.every + STORM.after;
const SALVAGE = 0.1; // the share of a lost cargo that washes up, towards new cargo and ships only

const heightBonus = height => 1 + Math.max(0, height) / 5;

// ---------------------------------------------------------------- what is loaded, and the weather

// A day's voyage is the same for everyone: `hash('deadweight 2026-12-31')` as the seed, and everything unlocked.
const FIRST_DAY = '2026-12-01';
const isDay = id => {
  if (typeof id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(id)) return false;
  const time = Date.parse(`${id}T12:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === id && id >= FIRST_DAY;
};
const dayNumber = id => Math.round((Date.parse(`${id}T12:00:00Z`) - Date.parse(`${FIRST_DAY}T12:00:00Z`)) / 86400000);
const daily = id => ({ day: id, ship: SHIPS[dayNumber(id) % SHIPS.length].id, seed: hash(`deadweight ${id}`), delivered: Infinity });

// The order in which things are swung out. Whole-number chance only, so it is the same in every browser.
function makeManifest(chance, delivered) {
  const open = CARGO.filter(c => c.from <= delivered);
  const newest = open.length > 5 && delivered !== Infinity ? open.at(-1) : null;
  const list = [];
  // Two easy things to begin with, then shuffled handfuls so that nothing goes missing for long.
  list.push('chest', chance.pick(['mattress', 'table', 'chest']));
  let bag = [];
  while (list.length < PIECES) {
    if (!bag.length) {
      bag = chance.shuffle(open.map(c => c.id));
      // What has just been unlocked should be seen at once.
      if (newest && list.length < 3) { bag.splice(bag.indexOf(newest.id), 1); bag.unshift(newest.id); }
    }
    const id = bag.shift();
    if (id === list.at(-1) || (kindOf(id).once && list.includes(id))) { if (open.length > 1) continue; }
    list.push(id);
  }
  return list;
}
function makeStorm(chance, ship) {
  let last = 0, run = 0;
  return Array.from({ length: STORM.waves }, (_, i) => {
    let side = chance.upTo(2) ? 1 : -1;
    if (side === last && ++run > 1) side = -side; // never three from the same side
    if (side !== last) run = 0;
    last = side;
    // They build to the last but one, which is the worst.
    const build = i === STORM.waves - 2 ? 1 : 0.42 + (0.45 * i) / STORM.waves;
    const size = ship.storm * DEGREE * build * (0.9 + chance.upTo(21) / 100);
    return { at: STORM.calm + i * STORM.every + chance.upTo(50) / 100, side, size };
  });
}

// ---------------------------------------------------------------- one voyage

class Voyage {
  // voyage: { ship, seed, delivered, day }
  constructor({ ship, seed, delivered = 0, day = null }) {
    this.ship = shipOf(ship);
    this.seed = seed;
    this.day = day;
    const chance = dice(seed);
    this.manifest = makeManifest(chance, delivered);
    this.waves = makeStorm(chance, this.ship);
    this.mood = dice(seed ^ 0x5bd1e995); // geese
    this.space = new Space();
    this.hull = this.space.add(new Body(this.ship.parts, { mass: this.ship.mass, inertia: this.ship.inertia, middle: { x: 0, y: -KEEL }, grip: 0.62, y: FREEBOARD - KEEL }));
    this.cargo = []; // { kind, body, hop }
    this.phase = 'load'; // then 'sail', then 'over'
    this.steps = 0;
    this.tide = TIDE;
    this.ran = 0; // how long the tide has been running
    this.sailed = 0; // seconds at sea
    this.lost = 0;
    this.events = [];
    this.aim = this.x = -5; // where the trolley is wanted, and where it is
    this.v = 0;
    this.swing = 0;
    this.sway = 0;
    this.helm = 0;
    this.ballast = 0;
    this.hook = 14; // how high the rope's end is
    this.wait = 0;
    this.next = 0;
    this.held = null;
    this.ending = 0;
    this.take();
  }
  // ------------------------------------------------ the crane
  get left() { return this.manifest.length - this.next; } // still on the quay, not counting what hangs
  take() {
    const id = this.manifest[this.next++];
    this.held = id ? this.lift(id) : null;
    if (this.held) this.hook = Math.max(this.hook, this.room() + 5);
  }
  lift(id) {
    const kind = kindOf(id);
    return { kind, body: bodyOf(kind), turns: 0, turned: 0 };
  }
  turn(way = 1) {
    if (this.phase !== 'load' || !this.held) return false;
    this.held.turns += way;
    this.events.push({ type: 'turn' });
    return true;
  }
  swap() {
    if (this.phase !== 'load' || !this.held || this.next >= this.manifest.length) return false;
    const { manifest, next } = this;
    [manifest[next - 1], manifest[next]] = [manifest[next], manifest[next - 1]];
    this.held = this.lift(manifest[next - 1]);
    this.hang();
    this.hook = Math.max(this.hook, this.room());
    this.events.push({ type: 'swap' });
    return true;
  }
  drop() {
    if (this.phase !== 'load' || !this.held) return false;
    const { held } = this, { body } = held;
    // Never let go inside something else.
    if (this.hook < this.room() - CRANE.gap + 0.05) return false;
    const far = CRANE.rope;
    body.vx = this.v + far * this.sway * Math.cos(this.swing);
    body.vy = far * this.sway * Math.sin(this.swing);
    body.w = this.sway * CRANE.sway * 0.5;
    this.space.add(body);
    this.cargo.push({ kind: held.kind, body, hop: 2 + this.mood.upTo(30) / 10 });
    this.held = null;
    this.wait = CRANE.wait;
    this.events.push({ type: 'drop', kind: held.kind });
    return true;
  }
  castOff() {
    if (this.phase !== 'load' || !this.cargo.length) return false;
    this.phase = 'sail';
    this.held = null;
    this.events.push({ type: 'sail' });
    return true;
  }
  // The highest point at `x` of everything aboard, or -Infinity over open water.
  topAt(x) {
    let top = -Infinity;
    for (const body of this.space.bodies) for (const p of body.parts) {
      if (x < p.box[0] || x > p.box[2] || p.box[3] <= top) continue;
      if (p.r) { top = Math.max(top, p.wp[0][1] + Math.sqrt(Math.max(0, p.r ** 2 - (x - p.wp[0][0]) ** 2))); continue; }
      for (let i = 0; i < p.wp.length; i++) {
        const [ax, ay] = p.wp[i], [bx, by] = p.wp[(i + 1) % p.wp.length];
        if (x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue;
        top = Math.max(top, bx === ax ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
      }
    }
    return top;
  }
  // How far below its middle a body reaches at `x` metres from it, or null.
  under(body, x) {
    let low = null;
    for (const p of body.parts) {
      const from = p.box[0] - body.x, to = p.box[2] - body.x;
      if (x < from || x > to) continue;
      if (p.r) { low = Math.min(low ?? Infinity, p.wp[0][1] - body.y - Math.sqrt(Math.max(0, p.r ** 2 - (x - p.wp[0][0] + body.x) ** 2))); continue; }
      for (let i = 0; i < p.wp.length; i++) {
        const ax = p.wp[i][0] - body.x, ay = p.wp[i][1] - body.y, [cx, cy] = p.wp[(i + 1) % p.wp.length], bx = cx - body.x, by = cy - body.y;
        if (x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue;
        low = Math.min(low ?? Infinity, bx === ax ? Math.min(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
      }
    }
    return low;
  }
  // How high the middle of `body` comes to rest if let straight down at `x`. `wide` looks further to each side.
  rest(body, x, wide = 0) {
    const l = body.left - body.x, r = body.right - body.x;
    let high = -Infinity;
    const n = Math.ceil((r - l + 2 * wide) / 0.12);
    for (let i = 0; i <= n; i++) {
      const at = l - wide + ((r - l + 2 * wide) * i) / n;
      const low = this.under(body, limit(at, l + 1e-6, r - 1e-6));
      const top = this.topAt(x + at);
      if (low !== null && top - low > high) high = top - low;
    }
    return Math.max(high, 0.5);
  }
  // How high the hook must be for what hangs from it to clear everything below, looking a little ahead.
  room() {
    if (!this.held) return this.hook;
    const { body } = this.held;
    return Math.max(this.rest(body, body.x, 0.45), Math.abs(this.v) > 1 ? this.rest(body, body.x + this.v * 0.35, 0.3) : 0) + CRANE.gap;
  }
  hang() {
    const { held } = this;
    if (!held) return;
    held.body.x = this.x + CRANE.rope * Math.sin(this.swing);
    held.body.y = this.hook + CRANE.rope * (1 - Math.cos(this.swing));
    held.body.a = held.turned * (Math.PI / 2) + this.swing * 0.5;
    held.body.place();
  }
  crane() {
    const v = limit((this.aim - this.x) * 5, -CRANE.quick, CRANE.quick), was = this.v;
    this.v = toward(this.v, v, CRANE.pull * TICK);
    this.x = limit(this.x + this.v * TICK, -CRANE.reach, CRANE.reach);
    const pull = (this.v - was) / TICK;
    const breeze = 0.35 * Math.min(1, this.ran / TIDE) * Math.sin(this.steps * TICK * 0.8);
    this.sway += (-(GRAVITY * Math.sin(this.swing)) - pull * CRANE.sway * Math.cos(this.swing) + breeze) / CRANE.rope * TICK - this.sway * CRANE.still * TICK;
    this.swing = limit(this.swing + this.sway * TICK, -1, 1);
    if (this.held) {
      this.held.turned = toward(this.held.turned, this.held.turns, 5 * TICK);
      this.hang();
      const room = this.room();
      // Up smartly, down gently.
      this.hook += limit((room - this.hook) * 6, -CRANE.hoist * 0.6, CRANE.hoist) * TICK;
      this.hang();
    } else if (this.phase === 'load' && this.next < this.manifest.length && (this.wait -= TICK) <= 0) {
      this.take();
      this.events.push({ type: 'next' });
    }
  }
  // ------------------------------------------------ the sea
  // How far the water under her leans, in radians. Positive lifts the right-hand side.
  lean() {
    const t = this.steps * TICK;
    const swell = Math.sin(t * 0.9) * 0.65 + Math.sin(t * 1.43 + 1) * 0.35;
    let lean = swell * DEGREE * (0.5 + 1.3 * Math.min(1, this.ran / TIDE));
    if (this.phase !== 'load') for (const w of this.waves) {
      const u = (this.sailed - w.at) / STORM.long;
      if (u > 0 && u < 1) lean -= w.side * w.size * Math.sin(Math.PI * u) ** 2;
    }
    return lean;
  }
  // Wind on the cargo, in metres per second squared, with the waves.
  wind() {
    let push = 0;
    for (const w of this.waves) {
      const u = (this.sailed - w.at) / STORM.long;
      if (u > 0 && u < 1) push += w.side * (w.size / (this.ship.storm * DEGREE)) * Math.sin(Math.PI * u);
    }
    return push * STORM.gust;
  }
  // The wave that is about to hit, or hitting: { side, size, soon } with `soon` in seconds, or null.
  coming() {
    if (this.phase !== 'sail') return null;
    const w = this.waves.find(w => this.sailed > w.at - STORM.warn && this.sailed < w.at + STORM.long * 0.6);
    return w ? { wave: w, side: w.side, size: w.size / (this.ship.storm * DEGREE), soon: Math.max(0, w.at - this.sailed) } : null;
  }
  sea() {
    const { hull, ship } = this;
    const heave = this.phase === 'sail' ? 0.45 * Math.sin(this.steps * TICK * 1.3) * Math.min(1, this.sailed / 3) : 0.12 * Math.sin(this.steps * TICK * 0.8);
    const list = hull.a - this.lean();
    const share = list / TURTLE;
    hull.fx = -160 * hull.x - 140 * hull.vx;
    hull.fy = hull.mass * GRAVITY + FLOAT * (FREEBOARD - KEEL + heave - hull.y) - 420 * hull.vy;
    if (this.phase === 'over' && this.sunk) hull.fy -= 260;
    // The righting pull grows with the list, then fades, and past TURTLE it turns against her.
    hull.torque = -ship.stiff * list * Math.max(-0.6, 1 - share * share) - ship.steady * hull.w - this.ballast * BALLAST * ship.stiff;
  }
  // ------------------------------------------------ time
  step() {
    this.steps++;
    if (this.phase === 'load') {
      if (this.cargo.length || this.lost) { this.tide -= TICK; this.ran += TICK; }
      this.crane();
      if (!this.held && this.next >= this.manifest.length && (this.ending += TICK) > 2.5) this.castOff();
      else if (this.tide <= 0 && !this.castOff()) this.finish(false);
    } else if (this.phase === 'sail') {
      this.sailed += TICK;
      const now = this.coming();
      // The next wave can be on its way before the last has passed.
      if (now && now.wave !== this.warned) { this.warned = now.wave; this.events.push({ type: 'warn', side: now.side, size: now.size }); }
      this.ballast = toward(this.ballast, limit(this.helm, -1, 1), 2.2 * TICK);
      const wind = this.wind();
      for (const { body } of this.cargo) body.fx += wind * body.mass * limit(0.4 + body.y / 9, 0.4, 1.2);
      if (this.sailed >= STORM.length) this.finish(true);
    } else this.ballast = toward(this.ballast, 0, TICK);
    this.sea();
    for (const c of this.cargo) {
      if (!c.kind.hops || (c.hop -= TICK) > 0) continue;
      c.hop = 3 + this.mood.upTo(40) / 10;
      if (!this.space.touching(c.body).length) continue;
      c.body.vy += 1.3;
      c.body.w += (this.mood.upTo(11) - 5) / 12;
      this.events.push({ type: 'honk', body: c.body });
    }
    this.space.step();
    for (const k of this.space.knocks) this.events.push({ type: 'knock', x: k.x, y: k.y, hard: k.hard, weight: Math.min(k.a.mass, k.b.mass) });
    for (const c of [...this.cargo]) if (c.body.top < -0.4) {
      this.space.remove(c.body);
      this.cargo.splice(this.cargo.indexOf(c), 1);
      this.lost++;
      this.events.push({ type: 'splash', x: c.body.x, kind: c.kind });
    }
    if (this.phase !== 'over') {
      if (Math.abs(this.hull.a) > LOST) { this.sunk = true; this.finish(false); }
      else if (this.lost && !this.cargo.length && this.phase === 'sail') this.finish(false);
    }
  }
  // Metres from the deck to the highest thing standing on it.
  get height() {
    let high = 0;
    for (const { body } of this.cargo) {
      if (this.phase === 'load' && body.vy < -1.5) continue; // still falling
      for (const p of body.parts) for (const [x, y] of p.wp) high = Math.max(high, this.hull.toLocal(x, y)[1] - KEEL + p.r);
    }
    return high;
  }
  // How much of her stiffness is left: 1 when empty, and at 0 or less she falls over. High and heavy cargo eats it up.
  get steadiness() {
    let top = 0;
    for (const { body } of this.cargo) if (body.vy > -1.5) top += body.mass * GRAVITY * this.hull.toLocal(body.x, body.y)[1];
    return 1 - top / this.ship.stiff;
  }
  get worth() { return this.cargo.reduce((n, c) => n + c.kind.worth, 0); }
  get score() { return Math.round(this.worth * heightBonus(this.height)); }
  finish(safe) {
    const { worth, height, score } = this;
    this.phase = 'over';
    this.held = null;
    this.result = { safe, sunk: !!this.sunk, worth, height, score: safe ? score : 0, salvage: safe ? 0 : Math.round(score * SALVAGE), aboard: this.cargo.length, lost: this.lost };
    this.events.push({ type: 'over', safe });
  }
}

// ---------------------------------------------------------------- records

const newSave = () => ({ version: 1, sound: true, ship: 'patience', delivered: 0, voyages: 0, best: {}, days: {} });
const wholeUpTo = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
const MOST = 1e5; // no voyage can score this much
const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o);

// Takes lasting results from stored data into `save`, checking each and keeping the better one.
function takeResults(save, data) {
  if (wholeUpTo(data.delivered, 1e9)) save.delivered = Math.max(save.delivered, data.delivered);
  if (wholeUpTo(data.voyages, 1e7)) save.voyages = Math.max(save.voyages, data.voyages);
  const better = (into, from, known) => {
    if (!isObject(from)) return;
    for (const [id, r] of Object.entries(from)) {
      if (!known(id) || !isObject(r) || !wholeUpTo(r.score, MOST) || !r.score || !(r.height >= 0 && r.height < 100)) continue;
      if (!Object.hasOwn(into, id) || into[id].score < r.score) into[id] = { score: r.score, height: r.height };
    }
  };
  better(save.best, data.best, shipOf);
  better(save.days, data.days, isDay);
}
// Everything from stored data, with anything missing or senseless left as it is for a new player.
function loadSave(data) {
  const save = newSave();
  if (!isObject(data)) return save;
  save.sound = data.sound !== false;
  takeResults(save, data);
  if (shipOf(data.ship) && shipOf(data.ship).from <= save.delivered) save.ship = data.ship;
  return save;
}
// Adds a finished voyage to the records. Says what is new.
function settle(save, voyage) {
  const { result, ship, day } = voyage;
  const records = day ? save.days : save.best, id = day ?? ship.id;
  const old = Object.hasOwn(records, id) ? records[id].score : 0, before = save.delivered;
  const gained = result.safe ? result.score : result.salvage;
  save.delivered += gained;
  save.voyages++;
  if (result.score > old) records[id] = { score: result.score, height: Math.round(result.height * 10) / 10 };
  const fresh = list => list.filter(c => c.from > before && c.from <= save.delivered);
  return { old, best: result.score > old, gained, marks: marksFor(ship, result.score), cargo: fresh(CARGO), ships: fresh(SHIPS) };
}

// ---------------------------------------------------------------- simulated players

// How well a player would do. shaky: metres of error. looks: whether it plans at all. balance: how much it minds a list.
// pieces: when it sails. hasty: lets go while the load still swings. helm: how it meets waves (0 not at all, 1 well).
// caution: it also sails once her steadiness is below this.
class Player {
  constructor(voyage, style, seed = 1) {
    Object.assign(this, { voyage, style, chance: dice(seed), plan: null, since: 0 });
  }
  think() {
    const { voyage: v, style } = this, { held } = v;
    const near = () => (this.chance.fraction() + this.chance.fraction() - 1) * style.shaky * 2;
    if (!style.looks) return { x: near() + (style.wide ? (this.chance.fraction() * 2 - 1) * style.wide : 0), turns: 0 };
    // Try places and ways up. Prefer low, level, supported on both sides, and against the present list.
    const moment = v.cargo.reduce((n, c) => n + c.body.mass * c.body.x, 0);
    const half = v.ship.half;
    let best = null;
    for (let turns = 0; turns < (held.kind.shapes[0].r ? 1 : 4); turns++) {
      const body = bodyOf(held.kind);
      body.a = (turns * Math.PI) / 2;
      body.place();
      const l = body.left - body.x, r = body.right - body.x;
      for (let x = -half - l; x <= half - r; x += 0.25) {
        const y = v.rest(body, x);
        // How much of its underside is held up, on each side of its middle.
        let held1 = 0, held2 = 0, n1 = 0, n2 = 0;
        for (let at = l + 0.05; at < r; at += 0.15) {
          const low = v.under(body, at), gap = y + low - v.topAt(x + at);
          if (at < 0) { n1++; held1 += gap < 0.12; } else { n2++; held2 += gap < 0.12; }
        }
        const firm = Math.min(held1 / n1, held2 / n2);
        const top = y + (body.top - body.y);
        const list = Math.abs(moment + body.mass * x) * style.balance;
        const cost = top * style.low + list * 0.05 + (firm > 0.3 ? 0 : 3.5) - firm + Math.abs(x) * 0.08;
        if (!best || cost < best.cost) best = { cost, x, turns, tall: top };
      }
    }
    best.x += near();
    return best;
  }
  act() {
    const { voyage: v, style } = this;
    if (v.phase === 'sail') {
      const w = v.coming();
      // Lean against the wave, and otherwise against the list.
      v.helm = style.helm ? limit((v.hull.a * 5 + v.hull.w * 3 - (w ? w.side * w.size * (w.soon < 0.5 ? 0.7 : 0) : 0)) * style.helm, -1, 1) : 0;
      return;
    }
    if (v.phase !== 'load') return;
    if (v.cargo.length >= style.pieces || (style.caution && v.steadiness < style.caution)) { if (++this.done > 90) v.castOff(); return; }
    this.done = 0;
    if (!v.held) { this.plan = null; return; }
    if (!this.plan || this.plan.held !== v.held) {
      this.plan = { ...this.think(), held: v.held };
      this.since = 0;
      v.held.turns = this.plan.turns;
    }
    v.aim = limit(this.plan.x, -CRANE.reach, CRANE.reach);
    this.since += TICK;
    const there = Math.abs(v.x - this.plan.x) < 0.06 && Math.abs(v.v) < 0.1 && v.held.turned === v.held.turns && v.hook - v.room() < 0.25;
    const calm = Math.abs(v.swing) < style.calm && Math.abs(v.sway) < style.calm;
    if ((there && calm) || this.since > 9) v.drop();
  }
}
const PLAYERS = {
  expert: { looks: true, shaky: 0.04, balance: 1, low: 0.6, calm: 0.04, pieces: 18, helm: 1, caution: 0.42 },
  steady: { looks: true, shaky: 0.15, balance: 0.8, low: 0.6, calm: 0.08, pieces: 14, helm: 0.6, caution: 0.3 },
  learner: { looks: true, shaky: 0.4, balance: 0.4, low: 0.5, calm: 0.2, pieces: 11, helm: 0.25 },
  careless: { looks: false, shaky: 0.5, wide: 3.5, balance: 0, low: 0, calm: 1, pieces: 18, helm: 0 },
};
function simulate(options, style, seed = 1) {
  const voyage = new Voyage(options), player = new Player(voyage, style, seed);
  const most = (TIDE + STORM.length + 60) / TICK;
  while (voyage.phase !== 'over' && voyage.steps < most) { player.act(); voyage.step(); voyage.events.length = 0; }
  return voyage;
}
