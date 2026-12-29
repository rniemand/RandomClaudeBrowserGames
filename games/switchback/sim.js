// Switchback: rules, roads, the cart's handling and the simulated drivers. No drawing and no browser features.
// Every browser must make the same road and the same medal times, so only + - * / and Math.sqrt decide anything here.
// Math.sin, Math.pow, Math.hypot and Math.random may differ between browsers: use sine() and cosine() instead.

const STEP = 1 / 120; // seconds in one step of the simulation
const GAP = 2; // metres between two samples of a road
const HZ = 10; // ghost positions a second

// ---------------------------------------------------------------- balance

const CART = {
  pull: 34, // m/s² for a slope of 1, so a slope of 0.13 gives about 4.4
  roll: 0.35, // rolling resistance, m/s²
  air: 0.0036, // air resistance, per metre
  grip: 13.5, // the most the tyres can push sideways when rolling, m/s²
  slideGrip: 24, // and with the brake on
  scrub: 0.5, // how much of that push slows a neat slide down. A wide one feels all of it
  widest: 0.64, // the tail stops swinging out here, as the sine of the angle
  tight: 7, // smallest turning circle when rolling slowly, metres
  yaw: 1.7, // fastest turn when rolling, radians a second
  slideYaw: 2.6, // and with the brake on
  settle: 2.6, // how strongly a rolling cart swings back into line
  brake: 9, // braking in a straight line, m/s²
  slideBrake: 1.5, // and when fully sideways, on top of what the tyres scrub off
  wheel: 6.5, // how fast the steering moves, full locks a second
  fall: 21, // gravity while in the air, m/s²
  half: 0.8, // half the cart's width, metres
};
// Sliding neatly round a bend winds the spring. Letting go of the brake turns it into a kick forwards.
const SPRING = {
  least: 0.17, most: 0.8, // how far sideways counts as neat, as the sine of the angle
  speed: 7, // slowest speed that winds it
  time: 0.95, // seconds to wind it fully
  steps: [{ at: 0.4, kick: 3.5 }, { at: 1, kick: 7 }],
  spread: 0.4, // seconds a kick lasts
};
const VERGE = { wide: 2.2, drag: 5, grip: 0.8 };
const LEAVES = { grip: 0.55 };
const WALL = { bounce: 0.3, scrape: 0.05, worst: 0.4, rub: 9 };
const MEDALS = [
  { id: 'gold', name: 'Gold', heat: 'Oven-hot', pace: 1.04 },
  { id: 'silver', name: 'Silver', heat: 'Hot', pace: 1.13 },
  { id: 'bronze', name: 'Bronze', heat: 'Warm', pace: 1.28 },
];

// ---------------------------------------------------------------- exact arithmetic

const PI = 3.141592653589793;
const limit = (n, low, high) => (n < low ? low : n > high ? high : n);
const size = n => (n < 0 ? -n : n);
const blend = (a, b, t) => a + (b - a) * t;
function sine(x) {
  // Brought to within a quarter turn, where the series is good to about 1e-9.
  let r = x - Math.floor(x / (2 * PI) + 0.5) * 2 * PI;
  if (r > PI / 2) r = PI - r;
  else if (r < -PI / 2) r = -PI - r;
  const q = r * r;
  return r * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - q / 156))))));
}
const cosine = x => sine(x + PI / 2);

// Seeded whole-number chance.
function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const upTo = n => next() % n;
  return { upTo, between: (low, high) => low + upTo(high - low + 1), pick: list => list[upTo(list.length)] };
}
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---------------------------------------------------------------- which roads there are

// A weekly road's id is the date of its Monday. Changing anything that makes roads changes every road, past ones too.
const FIRST_WEEK = '2026-11-30';
const DAY = 86400000;
const isWeek = id => {
  if (typeof id !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(id) || id < FIRST_WEEK) return false;
  const t = Date.parse(`${id}T00:00:00Z`);
  return t > 0 && new Date(t).toISOString().slice(0, 10) === id && new Date(t).getUTCDay() === 1;
};
const addWeeks = (id, n) => new Date(Date.parse(`${id}T00:00:00Z`) + n * 7 * DAY).toISOString().slice(0, 10);
// The Monday on or before a day written as 2026-12-31.
function weekOf(day) {
  const t = Date.parse(`${day}T00:00:00Z`);
  const monday = new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
  return monday < FIRST_WEEK ? FIRST_WEEK : monday;
}

// What a road is made of. `mix` is how often each piece comes up; `slope` is in thousandths; `wide` is half the road in tenths of a metre.
const KINDS = {
  ladder: { mix: { hairpin: 6, sweep: 1, esses: 1, dash: 1 }, slope: [118, 142], wide: [52, 58], leaves: 3 },
  ribbon: { mix: { hairpin: 2, sweep: 5, esses: 1, dash: 2 }, slope: [112, 136], wide: [48, 54], leaves: 3 },
  tangle: { mix: { hairpin: 3, sweep: 1, esses: 5, dash: 1 }, slope: [115, 138], wide: [50, 56], leaves: 3 },
  medley: { mix: { hairpin: 3, sweep: 3, esses: 3, dash: 2 }, slope: [115, 140], wide: [49, 56], leaves: 4 },
};
// Roads that are always there, easiest first. `light` picks the time of day, for drawing only.
const OLD_ROADS = [
  { id: 'proving', name: 'Proving Road', kind: 'lesson', seed: 7, light: 0, about: 'Short and gentle. Learn to slide here.' },
  { id: 'old-1', name: 'The Long Rise', kind: 'ribbon', seed: 11, light: 3, about: 'Wide, fast bends.' },
  { id: 'old-2', name: 'Bannock Stair', kind: 'ladder', seed: 21, light: 1, about: 'Hairpin after hairpin.' },
  { id: 'old-3', name: 'The Plait', kind: 'tangle', seed: 31, light: 2, about: 'Left, right and left again.' },
  { id: 'old-4', name: 'Burnt Bottom', kind: 'medley', seed: 41, light: 0, about: 'A bit of everything, in a hurry.' },
];
const isRoad = id => OLD_ROADS.some(r => r.id === id) || isWeek(id);
const NAMES = [
  ['Buttermilk', 'Treacle', 'Barley', 'Poppyseed', 'Sourdough', 'Honeycomb', 'Rye', 'Malt', 'Caraway', 'Oatcake', 'Molasses', 'Semolina', 'Pretzel', 'Farthing', 'Rolling Pin', 'Cold Butter', 'Goatherd’s', 'Flour Sack'],
  ['Pass', 'Stair', 'Ladder', 'Drop', 'Scramble', 'Tumble', 'Corkscrew', 'Hill', 'Descent', 'Gap', 'Slip', 'Bends'],
];

// ---------------------------------------------------------------- making a road

// Lays out pieces as { turn (tenths of a degree, right is positive), long, wide, hump, what }, in whole numbers.
// The road's direction stays within 82 degrees of straight down the mountain, so it can never cross itself.
const STEEPEST = 820;
function sketchRoad(kind, chance) {
  const pieces = [];
  let facing = 0;
  const arc = (to, radius, what, wide = 0) => {
    const turn = limit(to, -STEEPEST, STEEPEST) - facing;
    pieces.push({ turn, long: Math.max(8, Math.round((radius * size(turn) * PI) / 1800)), what, wide });
    facing += turn;
  };
  const straight = (long, hump = 0) => pieces.push({ turn: 0, long, what: hump ? 'hump' : 'straight', wide: 0, hump });
  const side = () => (facing > 0 ? -1 : facing < 0 ? 1 : chance.pick([-1, 1])); // the way that turns back downhill
  const add = {
    hairpin: () => {
      if (size(facing) < 450) { arc(-side() * chance.between(560, 760), chance.between(26, 40), 'sweep'); straight(chance.between(20, 45)); }
      arc(side() * chance.between(580, 800), chance.between(13, 18), 'hairpin', 10);
      straight(chance.between(30, 75));
    },
    sweep: () => {
      arc(side() * chance.between(200, 640), chance.between(38, 70), 'sweep');
      straight(chance.between(12, 40));
    },
    esses: () => {
      let way = side();
      if (size(facing) > 500) { arc(way * chance.between(150, 300), chance.between(22, 30), 'bend'); way = -way; }
      for (let n = chance.between(3, 4); n > 0; n--) { arc(way * chance.between(260, 420), chance.between(18, 26), 'bend'); way = -way; }
      straight(chance.between(20, 40));
    },
    dash: () => {
      if (size(facing) > 450) arc(side() * chance.between(50, 300), chance.between(30, 45), 'sweep');
      straight(chance.between(25, 40));
      straight(chance.between(24, 30), chance.between(10, 15));
      straight(chance.between(35, 60));
    },
  };
  straight(50);
  if (kind === 'lesson') {
    arc(500, 60, 'sweep'); straight(40); arc(-550, 50, 'sweep'); straight(45);
    arc(650, 17, 'hairpin', 15); straight(70); arc(-680, 16, 'hairpin', 15); straight(75);
    arc(100, 40, 'sweep'); straight(40); straight(28, 12); straight(50); arc(600, 45, 'sweep'); straight(35); arc(-600, 16, 'hairpin', 12); straight(70);
    arc(0, 40, 'sweep');
  } else {
    const { mix } = KINDS[kind];
    const bag = Object.keys(mix).flatMap(name => Array(mix[name]).fill(name));
    const total = () => pieces.reduce((sum, p) => sum + p.long, 0);
    let last = '', runs = 0;
    while (total() < 1780) {
      const what = chance.pick(bag);
      if (what === last && (runs >= 3 || what === 'dash')) continue;
      runs = what === last ? runs + 1 : 1;
      last = what;
      add[what]();
    }
    arc(0, 40, 'sweep');
  }
  straight(40);
  return pieces;
}
const RUN_OUT = 90; // metres of road after the finish

// Averages each value with those up to `reach` samples either side. This keeps the total, so a bend still turns as far.
function smooth(list, reach) {
  return list.map((_, i) => {
    let sum = 0;
    for (let j = i - reach; j <= i + reach; j++) sum += list[limit(j, 0, list.length - 1)];
    return sum / (reach * 2 + 1);
  });
}
function layRoad(pieces, spec, chance) {
  let bend = [], drop = [], wide = [];
  const hump = [], marks = [];
  const base = chance.between(...spec.wide) / 10;
  for (const p of [...pieces, { turn: 0, long: RUN_OUT, what: 'runout', wide: 0 }]) {
    const n = Math.max(1, Math.round(p.long / GAP));
    const slope = p.what === 'runout' ? 0.02 : chance.between(...spec.slope) / 1000 - (p.what === 'hairpin' ? 0.025 : 0);
    const from = bend.length;
    for (let i = 0; i < n; i++) {
      bend.push((p.turn * PI) / 1800 / (n * GAP));
      drop.push(slope);
      wide.push(base + p.wide / 10);
      const x = (i + 0.5) / n;
      hump.push(p.hump ? ((1 - cosine(2 * PI * x)) * p.hump) / 20 : 0);
    }
    marks.push({ what: p.what, from: from * GAP, to: (from + n) * GAP, turn: p.turn });
  }
  bend = smooth(bend, 3);
  drop = smooth(drop, 10);
  wide = smooth(wide, 6);
  const n = bend.length;
  const road = { n, x: [0], y: [0], z: [0], a: [0], bend, drop, wide, marks };
  let fall = 0;
  for (let i = 1; i < n; i++) {
    road.a.push(road.a[i - 1] + bend[i - 1] * GAP);
    const middle = road.a[i - 1] + (bend[i - 1] * GAP) / 2;
    road.x.push(road.x[i - 1] + sine(middle) * GAP);
    road.z.push(road.z[i - 1] - cosine(middle) * GAP);
    fall += drop[i - 1] * GAP;
    road.y.push(hump[i] - fall);
  }
  // The slope of the finished surface, humps included.
  road.drop = road.y.map((y, i) => (road.y[limit(i - 1, 0, n - 1)] - road.y[limit(i + 1, 0, n - 1)]) / (GAP * 2));
  road.fx = road.a.map(sine);
  road.fz = road.a.map(a => -cosine(a));
  road.start = 14;
  road.finish = (n - 1) * GAP - RUN_OUT;
  road.splits = [0.25, 0.5, 0.75, 1].map(k => blend(road.start, road.finish, k));
  // Wet leaves, on one half of the road or the other.
  road.leaves = [];
  for (const m of marks) {
    if (m.what === 'runout' || m.from < 90 || !spec.leaves || chance.upTo(12) >= spec.leaves) continue;
    const from = chance.between(m.from, Math.max(m.from, m.to - 12)), left = chance.upTo(2) === 0;
    if (from > road.finish - 30) continue;
    road.leaves.push({ from, to: from + chance.between(10, 18), low: left ? -base : 0.6, high: left ? -0.6 : base });
  }
  return road;
}
// The shortest distance between two parts of the road that are not neighbours.
function clearance(road, apart = 60) {
  let best = Infinity;
  for (let i = 0; i < road.n; i += 2) for (let j = i + apart / GAP; j < road.n; j += 2) {
    const dx = road.x[i] - road.x[j], dz = road.z[i] - road.z[j];
    best = Math.min(best, dx * dx + dz * dz);
  }
  return Math.sqrt(best);
}
const CLEAR = 24;
function plan(id) {
  const old = OLD_ROADS.find(r => r.id === id);
  const seed = old ? old.seed : hash(`switchback ${id}`);
  const chance = dice(seed);
  if (old) return { seed, chance, kind: old.kind, name: old.name, light: old.light };
  // Kinds, light and names take turns, so that one week is unlike the last. Names repeat after 216 weeks.
  const n = Math.round((Date.parse(`${id}T00:00:00Z`) - Date.parse(`${FIRST_WEEK}T00:00:00Z`)) / DAY / 7), four = Math.floor(n / 4);
  const kinds = Object.keys(KINDS);
  return {
    seed, chance, kind: kinds[(n + four) % kinds.length], light: (n * 3 + four * 2) % 4,
    name: `${NAMES[0][(n * 7 + 3) % NAMES[0].length]} ${NAMES[1][(n * 5 + Math.floor(n / 36)) % NAMES[1].length]}`,
  };
}
const nameOf = id => plan(id).name;
function layout(id) {
  const { seed, chance, kind, name, light } = plan(id);
  const spec = kind === 'lesson' ? { slope: [100, 112], wide: [58, 58], leaves: 0 } : KINDS[kind];
  for (let tries = 1; ; tries++) {
    const road = layRoad(sketchRoad(kind, chance), spec, chance);
    if (kind !== 'lesson' && tries < 50 && clearance(road) < CLEAR) continue;
    return Object.assign(road, { id, name, kind, light, seed, tries });
  }
}
// A road with its medal times, which come from the baker's own run.
function makeRoad(id) {
  const road = layout(id);
  road.mark = hash([road.x, road.y, road.z, road.wide].map(l => l.filter((_, i) => i % 8 === 0).map(v => Math.round(v * 100)).join()).join('|') + JSON.stringify([road.leaves, CART, SPRING, VERGE, WALL])).toString(36);
  // The baker tries a few ways down and keeps the best, counting a knock as a second lost.
  road.baker = BAKERS.map(style => simulate(road, style)).reduce((a, b) => (b.time + b.hits < a.time + a.hits ? b : a));
  road.medals = MEDALS.map(m => Math.ceil(road.baker.time * m.pace * 10) / 10);
  return road;
}
// 0 for gold, 1 silver, 2 bronze, 3 for none.
const medalFor = (road, time) => { const i = road.medals.findIndex(t => time <= t); return i < 0 ? MEDALS.length : i; };

// The straightest way down within the road, as how far right of the middle to be at each sample. The simulated drivers follow it.
function bestLine(road) {
  const every = 3, room = 1.3;
  const at = [];
  for (let i = 0; i < road.n; i += every) at.push(i);
  const off = at.map(() => 0);
  const x = k => road.x[at[k]] - road.fz[at[k]] * off[k], z = k => road.z[at[k]] + road.fx[at[k]] * off[k];
  for (let round = 0; round < 260; round++) for (let k = 2; k < at.length - 2; k++) {
    // Where this point would have to be for its neighbours to bend least, moved only straight across the road.
    const i = at[k];
    const px = (4 * (x(k - 1) + x(k + 1)) - x(k - 2) - x(k + 2)) / 6, pz = (4 * (z(k - 1) + z(k + 1)) - z(k - 2) - z(k + 2)) / 6;
    const want = (px - road.x[i]) * -road.fz[i] + (pz - road.z[i]) * road.fx[i];
    off[k] = limit(off[k] + (want - off[k]) * 0.9, room - road.wide[i], road.wide[i] - room);
  }
  // How sharply the line itself bends, from the turn between one stretch of it and the next.
  const bend = at.map((_, k) => {
    if (k < 1 || k > at.length - 2) return 0;
    const ax = x(k) - x(k - 1), az = z(k) - z(k - 1), bx = x(k + 1) - x(k), bz = z(k + 1) - z(k);
    const a = Math.sqrt(ax * ax + az * az), b = Math.sqrt(bx * bx + bz * bz);
    return ((ax * bz - az * bx) / (a * b) / (a + b)) * 2;
  });
  const fill = list => road.x.map((_, i) => { const k = Math.min(Math.floor(i / every), at.length - 2); return blend(list[k], list[k + 1], Math.min(1, i / every - k)); });
  return { off: fill(off), bend: fill(bend) };
}

// ---------------------------------------------------------------- one run

class Run {
  constructor(road) {
    this.road = road;
    this.i = 0;
    this.k = 0;
    this.s = road.start;
    this.place(road.start);
    this.a = this.angle;
    this.x = this.cx;
    this.z = this.cz;
    this.y = this.ground;
    this.vx = this.vz = this.vy = 0;
    this.turn = 0; // radians a second
    this.wheel = 0; // -1 full left to 1 full right
    this.steer = 0;
    this.brake = false;
    this.slip = 0; // sine of the angle between where it points and where it goes, positive when the tail hangs out left
    this.spring = 0;
    this.kick = 0; // seconds of kick left
    this.push = 0; // m/s² while it lasts
    this.steps = 0;
    this.time = 0;
    this.done = false;
    this.air = 0; // seconds in the air
    this.verge = this.leafy = false;
    this.next = 0; // the next split
    this.times = [];
    this.hits = this.kicks = 0;
    this.sinceHit = 9;
    this.trail = [];
    this.events = [];
    this.note();
  }
  get speed() { return Math.sqrt(this.vx * this.vx + this.vz * this.vz); }
  // Works out everything about the road at a distance along it.
  place(s) {
    const { road } = this;
    const at = limit(s / GAP, 0, road.n - 1.001);
    this.i = Math.floor(at);
    this.k = at - this.i;
    this.look();
  }
  look() {
    const { road, i, k } = this;
    this.s = (i + k) * GAP;
    this.cx = blend(road.x[i], road.x[i + 1], k);
    this.cz = blend(road.z[i], road.z[i + 1], k);
    this.ground = blend(road.y[i], road.y[i + 1], k);
    this.angle = blend(road.a[i], road.a[i + 1], k);
    this.tx = blend(road.fx[i], road.fx[i + 1], k);
    this.tz = blend(road.fz[i], road.fz[i + 1], k);
    const long = Math.sqrt(this.tx * this.tx + this.tz * this.tz);
    this.tx /= long;
    this.tz /= long;
    this.drop = blend(road.drop[i], road.drop[i + 1], k);
    this.half = blend(road.wide[i], road.wide[i + 1], k);
  }
  // Finds the cart's place on the road, starting from where it last was. `d` is how far right of the middle it is.
  find() {
    const { road } = this;
    for (let tries = 0; tries < 12; tries++) {
      const { i } = this;
      const dx = road.x[i + 1] - road.x[i], dz = road.z[i + 1] - road.z[i];
      this.k = ((this.x - road.x[i]) * dx + (this.z - road.z[i]) * dz) / (dx * dx + dz * dz);
      if (this.k >= 1 && i < road.n - 2) this.i++;
      else if (this.k < 0 && i > 0) this.i--;
      else break;
    }
    this.k = limit(this.k, 0, 0.9999);
    this.look();
    this.d = (this.x - this.cx) * -this.tz + (this.z - this.cz) * this.tx;
  }
  note() {
    this.trail.push([Math.round(this.x * 50), Math.round(this.y * 50), Math.round(this.z * 50), Math.round(this.a * 200)]);
  }
  step() {
    const { road } = this;
    const dt = STEP;
    this.sinceHit += dt;
    const want = limit(this.steer, -1, 1);
    this.wheel += limit(want - this.wheel, -CART.wheel * dt, CART.wheel * dt);
    let fx = sine(this.a), fz = -cosine(this.a); // forwards
    const speed = this.speed;
    const along = this.vx * fx + this.vz * fz;
    const across = this.vx * -fz + this.vz * fx; // towards the cart's right
    this.slip = speed > 0.5 ? -across / speed : 0;
    const out = size(this.slip);
    const flying = this.air > 0;
    const grounded = flying ? 0 : 1;
    const grip = (this.brake ? CART.slideGrip : CART.grip) * (this.verge ? VERGE.grip : 1) * (this.leafy ? LEAVES.grip : 1);

    // Turning. Rolling, the cart answers only as sharply as its tyres can follow. Braking, the tail swings round.
    let turn;
    if (this.brake) {
      const more = this.wheel * this.slip > 0; // already hanging out this way
      turn = this.wheel * Math.min(CART.slideYaw, speed / 4) * (more ? limit((CART.widest - out) / 0.3, 0, 1) : 1);
    } else {
      turn = this.wheel * Math.min(CART.yaw, speed / CART.tight, (CART.grip * 1.08) / Math.max(speed, 1)) - this.slip * CART.settle;
    }
    if (flying) turn *= 0.35;
    // A cart that has almost stopped is walked round to face down the road.
    if (speed < 5) {
      const off = fx * this.tz - fz * this.tx;
      const backwards = fx * this.tx + fz * this.tz < 0;
      turn += (backwards ? (off < 0 ? -1 : 1) : off) * (5 - speed) * 0.8;
    }
    this.turn += (turn - this.turn) * Math.min(1, dt * 11);
    this.a += this.turn * dt;

    // Pushes, all in m/s².
    let ax = 0, az = 0;
    if (!flying) {
      const pull = CART.pull * this.drop;
      ax += this.tx * pull;
      az += this.tz * pull;
      // The tyres stop it going sideways, as far as they can. This is what scrubs off speed in a slide.
      const side = limit(-across / dt, -grip, grip);
      let px = -fz * side, pz = fx * side;
      if (this.brake && speed > 1) {
        const against = ((px * this.vx + pz * this.vz) / speed) * (1 - blend(CART.scrub, 1, limit((out - 0.55) / 0.3, 0, 1)));
        px -= (against * this.vx) / speed;
        pz -= (against * this.vz) / speed;
      }
      ax += px;
      az += pz;
      let slow = CART.roll + (this.verge ? VERGE.drag * Math.min(1, speed / 6) : 0);
      if (this.brake) slow += Math.min(1, speed / 6) * blend(CART.brake, CART.slideBrake, Math.min(1, out / 0.35));
      const back = limit(-along / dt, -slow, slow);
      ax += fx * back;
      az += fz * back;
      // Nobody is ever stuck: a hoof pushes off when it is slow.
      if (speed < 5 && !this.brake) { ax += this.tx * 4; az += this.tz * 4; }
    }
    ax -= this.vx * speed * CART.air;
    az -= this.vz * speed * CART.air;
    if (this.kick > 0) {
      this.kick -= dt;
      ax += fx * this.push;
      az += fz * this.push;
    }

    // The spring.
    if (this.brake && grounded && !this.verge && speed > SPRING.speed && out > SPRING.least && out < SPRING.most && this.slip * this.turn > -0.3) {
      const before = this.level;
      this.spring = Math.min(1, this.spring + dt / SPRING.time);
      if (this.level > before) this.events.push({ type: 'wound', level: this.level });
    } else if (this.brake && grounded) this.spring = Math.max(0, this.spring - dt * (out >= SPRING.most ? 2 : 0.5));
    else if (!this.brake) {
      if (this.level) {
        this.kick = SPRING.spread;
        this.push = SPRING.steps[this.level - 1].kick / SPRING.spread;
        this.kicks++;
        this.events.push({ type: 'kick', level: this.level });
      }
      this.spring = 0;
    }

    this.vx += ax * dt;
    this.vz += az * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const before = this.s;
    this.find();

    // The wall.
    const edge = this.half + VERGE.wide - CART.half;
    if (size(this.d) > edge) {
      const way = this.d > 0 ? 1 : -1;
      const nx = -this.tz * way, nz = this.tx * way; // towards the wall
      const over = size(this.d) - edge;
      this.x -= nx * over;
      this.z -= nz * over;
      this.d = way * edge;
      const into = this.vx * nx + this.vz * nz;
      if (into > 0) {
        // A knock costs more the squarer it is, and leaning on the wall costs speed all the while.
        const keep = Math.max(WALL.worst, 1 - into * WALL.scrape) * (1 - (WALL.rub * dt) / Math.max(speed, 10));
        this.vx = (this.vx - nx * into) * keep - nx * into * WALL.bounce;
        this.vz = (this.vz - nz * into) * keep - nz * into * WALL.bounce;
        // It is knocked round to follow the wall.
        this.a += limit((fx * this.tz - fz * this.tx) * 0.5, -0.03 * into, 0.03 * into);
        if (into > 1.5) {
          if (this.sinceHit > 0.3) { this.hits++; this.events.push({ type: 'hit', force: into, side: way }); }
          this.sinceHit = 0;
          this.spring = this.kick = 0;
        }
      }
    }
    this.verge = size(this.d) > this.half - 0.3;
    this.leafy = road.leaves.some(l => this.s > l.from && this.s < l.to && this.d > l.low && this.d < l.high);

    // Up and down. It leaves the ground when the road falls away faster than it can.
    this.vy -= CART.fall * dt;
    const y = this.y + this.vy * dt;
    if (y <= this.ground + 0.02) {
      if (this.air > 0.25) this.events.push({ type: 'land', force: this.air });
      this.air = 0;
      this.y = this.ground;
      this.vy = -this.drop * (this.vx * this.tx + this.vz * this.tz);
    } else {
      this.y = y;
      this.air += dt;
    }

    this.steps++;
    if (!this.done) {
      this.time = this.steps * dt;
      while (this.next < road.splits.length && this.s >= road.splits[this.next]) {
        // Part of a step, so that the clock is finer than the steps are.
        const part = this.s > before ? limit((road.splits[this.next] - before) / (this.s - before), 0, 1) : 1;
        this.times.push(Math.round((this.steps - 1 + part) * dt * 1000) / 1000);
        this.next++;
        this.events.push({ type: 'split', n: this.next });
      }
      if (this.next === road.splits.length) {
        this.done = true;
        this.time = this.times[this.next - 1];
        this.events.push({ type: 'finish' });
      }
      if (this.done || this.steps % Math.round(1 / STEP / HZ) === 0) this.note();
    }
  }
  // How far the spring is wound: 0, 1 or 2.
  get level() { return SPRING.steps.filter(l => this.spring >= l.at).length; }
}

// ---------------------------------------------------------------- simulated drivers

// `aim` is how far ahead a driver looks, in seconds, `cut` how much of the road it uses, `keen` how sharply it steers and
// `trust` how much grip it counts on. `early` (metres) and `slow` (m/s²) decide when it brakes. A driver with `hold` keeps
// sliding until the cart points where the road goes next, give or take `ease`. The numbers came from a random search.
const BAKERS = [
  { hold: true, early: 4.6, slow: 5.9, aim: 0.64, cut: 1, keen: 5, trust: 1.07, ease: 0.26 },
  { hold: true, early: 7.4, slow: 7, aim: 0.58, cut: 0.79, keen: 6.5, trust: 1.12, ease: 0.28 },
  { hold: true, early: 5, slow: 7.9, aim: 0.3, cut: 0.55, keen: 6.5, trust: 1.04, ease: 0.45 },
  { early: 0.4, slow: 6.8, aim: 0.42, cut: 0.75, keen: 6.4, trust: 0.92 },
];
class Driver {
  constructor(style) {
    this.style = style;
    this.sliding = false;
    this.queue = [];
    this.wait = 0;
  }
  drive(run) {
    if (this.wait-- > 0) return;
    const { style } = this;
    this.wait = (style.react ?? 4) - 1;
    const { road } = run;
    const line = (road.line ??= bestLine(road));
    const speed = run.speed;
    const at = s => limit(Math.round(s / GAP), 0, road.n - 1);
    const ahead = 5 + speed * style.aim;
    // Steer for a point ahead on the best line.
    const j = at(run.s + ahead);
    const across = line.off[j] * style.cut;
    const px = road.x[j] - road.fz[j] * across - run.x, pz = road.z[j] + road.fx[j] * across - run.z;
    const long = Math.sqrt(px * px + pz * pz) || 1;
    const fx = sine(run.a), fz = -cosine(run.a);
    const off = (fx * pz - fz * px) / long; // sine of the angle to turn through, right positive
    let steer = limit(off * style.keen, -1, 1);
    if (style.keys) steer = steer > 0.4 ? 1 : steer < -0.4 ? -1 : 0;
    // How much too fast is it for what is coming?
    let over = -99;
    for (let q = at(run.s); q <= at(run.s + 6 + speed * 1.7); q++) {
      const b = size(blend(road.bend[q], line.bend[q], style.cut));
      if (b < 0.008) continue;
      const most = (CART.grip * style.trust) / b;
      const room = Math.max(0, q * GAP - run.s - (style.early ?? 2));
      over = Math.max(over, speed - Math.sqrt(most + 2 * room * (style.slow ?? 8)));
    }
    let brake = over > 0;
    if (style.top && speed > style.top) brake = true;
    if (style.hold) {
      // Once sideways, hold it until the cart points where the road goes next.
      if (brake && size(steer) > 0.35) this.sliding = true;
      if (this.sliding) {
        const g = at(run.s + 4 + speed * 0.4);
        const left = fx * road.fz[g] - fz * road.fx[g];
        if (left * run.turn <= style.ease * size(run.turn) || speed < 8) this.sliding = false;
        else brake = true;
      }
    }
    if (style.plain && brake) steer *= 0.2; // brakes without letting the tail go
    if (style.wild) brake = size(steer) > 0.12 && speed > 7;
    if (style.never) brake = false;
    if (style.snake && !brake && speed > 12 && size(road.bend[j]) < 0.01) {
      // Weaves down the straights to wind the spring for nothing.
      const beat = run.steps % 300;
      steer = beat < 150 ? 1 : -1;
      brake = beat % 150 < 130;
    }
    // People act on what they saw a moment ago.
    this.queue.push([steer, brake]);
    if (this.queue.length > (style.late ?? 0)) [run.steer, run.brake] = this.queue.shift();
  }
}
const SLOWEST = 400; // seconds after which a simulated run is given up
function simulate(road, style) {
  const run = new Run(road);
  const driver = new Driver(style);
  while (!run.done && run.time < SLOWEST) { driver.drive(run); run.step(); run.events.length = 0; }
  return { time: run.done ? run.time : Infinity, times: run.times, trail: run.trail, hits: run.hits, kicks: run.kicks };
}

// ---------------------------------------------------------------- ghosts

// A ghost is where the cart was, HZ times a second, stored as the change from one position to the next.
const packTrail = trail => trail.map((p, i) => p.map((n, j) => n - (i ? trail[i - 1][j] : 0)).join(' ')).join(',');
// Returns null if the text is damaged or does not go from this road's start to its finish.
function unpackTrail(text, road, time) {
  if (typeof text !== 'string' || text.length > 100000 || !/^-?\d+( -?\d+){3}(,-?\d+( -?\d+){3})+$/.test(text)) return null;
  const now = [0, 0, 0, 0];
  const trail = text.split(',').map(part => { part.split(' ').forEach((n, j) => { now[j] += Number(n); }); return [...now]; });
  if (size(trail.length - (time * HZ + 1.5)) > 1.6) return null;
  const near = (p, s) => { const i = Math.round(s / GAP); const dx = p[0] / 50 - road.x[i], dz = p[2] / 50 - road.z[i]; return dx * dx + dz * dz < 150; };
  return near(trail[0], road.start) && near(trail[trail.length - 1], road.finish) ? trail : null;
}
// Where a ghost is at a moment, on a smooth line through its positions. For drawing only.
function ghostAt(trail, time) {
  const last = trail.length - 1;
  const at = limit(time * HZ, 0, last);
  const i = Math.min(Math.floor(at), last - 1), t = at - i;
  const [p, q, r, s] = [trail[Math.max(0, i - 1)], trail[i], trail[i + 1], trail[Math.min(last, i + 2)]];
  const [x, y, z, a] = q.map((n, j) => {
    if (j === 3) return blend(n, r[j], t);
    return n + 0.5 * t * (r[j] - p[j] + t * (2 * p[j] - 5 * n + 4 * r[j] - s[j] + t * (3 * (n - r[j]) + s[j] - p[j])));
  });
  return { x: x / 50, y: y / 50, z: z / 50, a: a / 200, done: at >= last };
}
