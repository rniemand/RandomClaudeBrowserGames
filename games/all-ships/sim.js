// The table, the physics and the rules. No drawing and no browser features, so it also runs in Node.
// Units: the table is 540 wide and 960 high, y points down, times are in seconds.

const TABLE = { w: 540, h: 960 };
const BALL = 11; // radius
const STEP = 1 / 600; // short enough that a ball never moves a third of its width in one step
const GRAVITY = 900;
const MAX_SPEED = 1900;
const MID = 252; // the middle between the flippers
const BALLS = 3;
const SAVE_TIME = 12; // seconds after a launch in which a lost ball comes back
const TILT_AT = 3;
const LANE_X = 506; // the launch lane
const EXTRA_AT = 3; // ships home for an extra ball
const LAMP_EVERY = 4; // ships home for All Ships

// `wants` are the shots that count, `need` how many. `each` asks for every one of them once.
const SHIPS = {
  trawler: { name: 'Second Helping', what: 'Trawler', ask: 'Ring the bell buoys', wants: ['buoy'], need: 10, time: 70 },
  ferry: { name: 'Half Past Nine', what: 'Ferry', ask: 'Take the stairs or the slipway', wants: ['stairs', 'slipway'], need: 2, time: 75 },
  collier: { name: 'Sooty Margaret', what: 'Collier', ask: 'Knock down the rocks', wants: ['rock'], need: 3, time: 75 },
  mail: { name: 'Sorry We Missed You', what: 'Mail boat', ask: 'Go round the outside, left or right', wants: ['west', 'east'], need: 2, time: 75 },
  yacht: { name: 'Overdraft', what: 'Yacht', ask: 'Sound the HORN targets', wants: ['horn'], need: 3, time: 75 },
  tug: { name: 'Little Shove', what: 'Tug', ask: 'Spin the weathervane', wants: ['spin'], need: 15, time: 75 },
  pilot: { name: 'Follow Me', what: 'Pilot cutter', ask: 'Hit the arrow that is lit. It moves', wants: ['west', 'stairs', 'door', 'slipway', 'east'], need: 2, time: 80, roams: 9 },
  liner: { name: 'Duchess of Leith', what: 'Liner', ask: 'Hit all four long shots', wants: ['west', 'stairs', 'slipway', 'east'], need: 4, time: 100, each: true },
};
const SHIP_IDS = Object.keys(SHIPS);
const SHOTS = ['west', 'stairs', 'door', 'slipway', 'east'];

const POINTS = { buoy: 100, sling: 50, rock: 500, rocks: 3000, horn: 300, horns: 3000, lane: 500, lanes: 3000, inlane: 200, spin: 100, west: 1500, east: 1500, stairs: 2500, slipway: 2500, door: 1000, skill: 7500, home: 20000, homeMore: 5000, jackpot: 10000, all: 15000 };

// ---------------------------------------------------------------- the table

// Right-hand parts are the left-hand ones mirrored about the middle.
const flip = ([x, y]) => [2 * MID - x, y];
const chain = (points, more) => points.slice(1).map((b, i) => ({ a: points[i], b, r: 3, bounce: 0.4, ...more }));
const arch = Array.from({ length: 41 }, (_, i) => {
  const a = Math.PI - (Math.PI * i) / 40;
  return [270 + 254 * Math.cos(a), 250 - 234 * Math.sin(a)];
});
const GUIDE_L = [[66, 470], [66, 270], [84, 200], [118, 152]];
const GUIDE_R = [[438, 470], [438, 290], [424, 215], [390, 152]];
const ROOF = [[66, 352], [124, 392], [124, 456]]; // above the mouth of the stairs
const INLANE = [[49, 692], [49, 773], [162, 828]];
const SLING = [[92, 672], [92, 744], [146, 776]];
const LANES = [0, 1, 2, 3].map(i => ({ x: 192 + i * 44, y: 135 }));
const LANE_POSTS = [0, 1, 2, 3, 4].map(i => 170 + i * 44);
const BUOYS = [{ x: 198, y: 222, r: 24 }, { x: 318, y: 222, r: 24 }, { x: 258, y: 292, r: 24 }];
const LAMP = { x: MID, y: 366, r: 17 };
const TOWER = [[235, 372], [224, 472], [232, 474]];
const DOOR = { x: MID, y: 455 };
const ROCKS = [0, 1, 2].map(i => ({ x: 143 + i * 31, y: 418 }));
const HORNS = [[16, 545], [16, 595], [488, 545], [488, 595]].map(([x, y]) => ({ x, y }));
const SPINNER = { x: 463, y: 385 };

const WALLS = [
  ...chain([[16, 990], [16, 250]]),
  ...chain(arch),
  ...chain([[524, 250], [524, 925]]),
  ...chain([[488, 990], [488, 300]]),
  ...chain([[488, 918], [524, 918]], { bounce: 0.1 }),
  // Lets a launched ball out of its lane, and nothing back in.
  ...chain([[488, 300], [524, 268]], { bounce: 0.3, way: [-0.664, -0.747] }),
  ...[GUIDE_L, GUIDE_R, ROOF, ROOF.map(flip), INLANE, INLANE.map(flip), TOWER, TOWER.map(flip)].flatMap(p => chain(p)),
  ...LANE_POSTS.flatMap(x => chain([[x, 112], [x, 158]], { r: 4 })),
  ...[SLING, SLING.map(flip)].flatMap(([top, low, tip]) => [
    ...chain([top, low, tip], { r: 5 }),
    { a: top, b: tip, r: 5, bounce: 0.4, sling: top[0] < MID ? 'west' : 'east' },
  ]),
  ...HORNS.map((h, i) => ({ a: [h.x, h.y - 17], b: [h.x, h.y + 17], r: 7, bounce: 0.5, horn: i })),
  // A rock stops a ball from below. From above it lets one through, or balls would get stuck behind it.
  ...ROCKS.map((k, i) => ({ a: [k.x - 14, k.y], b: [k.x + 14, k.y], r: 5, bounce: 0.4, rock: i, way: [0, 1] })),
];

// Wire rails. A ball on one moves along the line, and rolls back down if it was too slow.
function railOf(points) {
  const at = (p, q, r, s, t, k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3);
  const line = [];
  for (let i = 0; i < points.length - 1; i++) {
    const four = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    for (let j = 0; j < 12; j++) line.push({ x: at(...four, j / 12, 0), y: at(...four, j / 12, 1) });
  }
  const last = points[points.length - 1];
  line.push({ x: last[0], y: last[1] });
  let s = 0;
  line.forEach((p, i) => (p.s = s += i ? Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y) : 0));
  return { line, length: s };
}
const CLIMB = [[95, 428], [98, 375], [140, 336], [215, 372], [290, 420], [352, 462], [408, 530], [432, 610], [432, 700]];
const RAILS = { stairs: railOf(CLIMB), slipway: railOf(CLIMB.map(flip)) };

const FLIPPER = { length: 70, base: 10, tip: 6, down: 0.49, up: -0.52, start: 12, push: 160, fall: 10 };
const newFlipper = side => ({ side, x: MID - side * 82, y: 838, lift: 0, rate: 0, speed: 0, held: false });
// Where a flipper points, for one on the left. The right one is its mirror.
const flipperAngle = f => FLIPPER.down + (FLIPPER.up - FLIPPER.down) * f.lift;
const flipperTip = f => ({ x: f.x + f.side * FLIPPER.length * Math.cos(flipperAngle(f)), y: f.y + FLIPPER.length * Math.sin(flipperAngle(f)) });

// ---------------------------------------------------------------- the game

class Game {
  constructor(seed) {
    this.chance = dice(seed);
    this.events = [];
    this.score = 0;
    this.ball = 1; // which ball is being played
    this.extra = 0;
    this.over = false;
    this.balls = [];
    this.queue = 1; // balls waiting to go into the launch lane
    this.auto = false; // whether the machine launches the next one itself
    this.flippers = [newFlipper(1), newFlipper(-1)];
    this.charge = null; // how far the plunger is pulled, 0 to 1, or null
    this.saver = 0;
    this.pause = 0;
    this.home = []; // ships brought home since the lamp was last full
    this.ships = 0; // and in the whole game, as ids
    this.brought = [];
    this.pick = this.chance.upTo(SHIP_IDS.length);
    this.task = null; // { id, left, time, got, roam, lit }
    this.rocks = [true, true, true];
    this.boat = false; // the lifeboat waits at the door
    this.lampReady = false;
    this.multi = null; // 'boat', 'all' or null
    this.horns = [false, false, false, false];
    this.lanes = [false, false, false, false];
    this.skill = this.chance.upTo(4);
    this.times = 1; // the bonus multiplier
    this.bonus = 0;
    this.walls = [true, true]; // breakwaters: they throw a ball back out of the outer lanes
    this.tilt = 0;
    this.tilted = false;
    this.combo = 0;
    this.comboLeft = 0;
    this.spin = 0; // how fast the weathervane turns
    this.vane = 0;
    this.time = 0;
    this.owed = 0;
    this.start(SHIP_IDS[this.pick]); // the first ship calls at once, so there is always something to aim for
  }
  emit(type, more) {
    this.events.push({ type, ...more });
  }
  add(points) {
    if (!this.tilted) this.score += points;
  }

  // -------------------------------------------------------------- the player

  hold(i, on) {
    const f = this.flippers[i];
    if (f.held === on) return;
    f.held = on;
    if (!on || this.tilted || this.over) return;
    this.emit('flip', { i });
    // Flippers also move the lit lanes along.
    if (i === 0) this.lanes.push(this.lanes.shift());
    else this.lanes.unshift(this.lanes.pop());
  }
  get waiting() {
    return this.balls.find(b => b.x > 488 && b.y > 880 && Math.hypot(b.vx, b.vy) < 60 && !b.on);
  }
  pull() {
    if (this.waiting && !this.auto && this.charge === null) this.charge = 0;
  }
  release() {
    if (this.charge !== null) this.launch(this.charge);
    this.charge = null;
  }
  launch(power) {
    const b = this.waiting;
    if (!b) return;
    b.vy = -(1255 + 110 * power);
    this.emit('launch', { power });
    if (!this.multi) this.saver = Math.max(this.saver, SAVE_TIME);
  }
  nudge() {
    if (this.tilted || this.over || !this.balls.some(b => b.x < 488)) return;
    for (const b of this.balls) if (!b.on && b.x < 488) {
      b.vy -= 150;
      b.vx += b.x < MID ? 90 : -90;
    }
    this.tilt += 1;
    this.emit('nudge');
    if (this.tilt > TILT_AT) {
      this.tilted = true;
      this.saver = 0;
      this.emit('tilt');
    }
  }

  // -------------------------------------------------------------- rules

  // Every shot and target comes through here. `points` are for it alone.
  hit(shot, more = {}) {
    if (this.tilted) return;
    let points = POINTS[shot];
    this.bonus += 50;
    const long = SHOTS.includes(shot) && shot !== 'door';
    if (long) {
      this.combo = this.comboLeft > 0 ? this.combo + 1 : 1;
      this.comboLeft = 5;
      points *= Math.min(5, this.combo);
      if (this.multi === 'all') points += POINTS.all;
      else if (this.multi && (shot === 'stairs' || shot === 'slipway')) points += POINTS.jackpot;
      if (this.multi) this.emit('jackpot', { shot, points });
      else if (this.combo > 1) this.emit('combo', { n: this.combo, points });
    }
    this.add(points);
    this.emit(shot, more);
    const t = this.task;
    if (!t || !this.wants(shot)) return;
    if (SHIPS[t.id].each) t.got.push(shot);
    t.left -= 1;
    if (SHIPS[t.id].roams) this.roam();
    if (t.left <= 0) this.bringHome();
    else this.emit('closer', { left: t.left });
  }
  // Whether the ship being helped still needs this shot.
  wants(shot) {
    const t = this.task;
    if (!t) return false;
    const ship = SHIPS[t.id];
    if (ship.roams) return t.lit === shot;
    return ship.wants.includes(shot) && !t.got.includes(shot);
  }
  roam() {
    const t = this.task;
    const others = SHOTS.filter(s => s !== t.lit);
    t.lit = this.chance.pick(others);
    t.roam = SHIPS[t.id].roams;
  }
  start(id) {
    const ship = SHIPS[id];
    this.task = { id, left: ship.need, time: ship.time, got: [], lit: null, roam: 0 };
    if (ship.roams) this.roam();
    this.emit('task', { id });
  }
  bringHome() {
    const { id } = this.task;
    this.task = null;
    const points = POINTS.home + POINTS.homeMore * this.brought.length;
    this.add(points);
    this.home.push(id);
    this.brought.push(id);
    this.emit('home', { id, points });
    if (this.brought.length % LAMP_EVERY === 0) {
      this.lampReady = true;
      this.emit('lampReady');
    }
    if (this.brought.length === EXTRA_AT) {
      this.extra += 1;
      this.emit('extra');
    }
    if (this.home.length === SHIP_IDS.length) this.home = [];
    this.nextShip();
  }
  nextShip() {
    do this.pick = (this.pick + 1) % SHIP_IDS.length;
    while (this.home.includes(SHIP_IDS[this.pick]));
  }
  enterDoor(b) {
    b.on = { door: 1 };
    b.vx = b.vy = 0;
    this.hit('door');
    if (this.tilted) return;
    if (this.lampReady && !this.multi) {
      this.lampReady = false;
      this.multiball('all', 2);
    } else if (this.boat && !this.multi) {
      this.boat = false;
      this.multiball('boat', 1);
    } else if (!this.task) this.start(SHIP_IDS[this.pick]);
  }
  multiball(kind, more) {
    this.multi = kind;
    this.queue += more;
    this.auto = true;
    this.saver = kind === 'all' ? 25 : 15;
    this.emit('multi', { kind });
  }
  rock(i) {
    this.rocks[i] = false;
    this.hit('rock', { i });
    if (this.rocks.some(Boolean)) return;
    this.add(POINTS.rocks);
    this.rocksBack = 6;
    this.emit('rocks');
    if (!this.boat && !this.multi) {
      this.boat = true;
      this.emit('boat');
    }
  }
  horn(i) {
    const fresh = !this.horns[i];
    this.horns[i] = true;
    this.hit('horn', { i, fresh });
    if (!this.horns.every(Boolean)) return;
    this.horns.fill(false);
    this.walls = [true, true];
    this.add(POINTS.horns);
    this.emit('horns');
  }
  lane(i) {
    if (this.skill !== null && this.skill === i) {
      this.add(POINTS.skill);
      this.emit('skill');
    }
    this.skill = null;
    this.lanes[i] = true;
    this.hit('lane', { i });
    if (!this.lanes.every(Boolean)) return;
    this.lanes.fill(false);
    this.times = Math.min(6, this.times + 1);
    this.add(POINTS.lanes);
    this.emit('lanes', { times: this.times });
  }

  // -------------------------------------------------------------- time

  advance(seconds) {
    this.owed += seconds;
    while (this.owed >= STEP) {
      this.owed -= STEP;
      this.step(STEP);
    }
  }
  step(dt) {
    if (this.over) return;
    this.time += dt;
    for (const f of this.flippers) {
      const to = f.held && !this.tilted ? 1 : 0;
      const before = f.lift;
      const range = FLIPPER.down - FLIPPER.up;
      // Speeding up on the way keeps the ball on the flipper for a while, so when it was hit decides where it goes.
      f.rate = to ? Math.max(FLIPPER.start, f.rate) + FLIPPER.push * dt : -FLIPPER.fall;
      f.lift = Math.max(0, Math.min(1, f.lift + (f.rate / range) * dt));
      if (f.lift === 0 || f.lift === 1) f.rate = 0;
      f.speed = ((f.lift - before) * -range) / dt;
    }
    if (this.pause > 0) {
      if ((this.pause -= dt) <= 0) this.nextBall();
      return;
    }
    if (this.charge !== null) this.charge = Math.min(1, this.charge + dt / 1.2);
    if (this.queue && !this.balls.some(b => b.x > 488 && b.y > 300)) {
      this.queue -= 1;
      this.balls.push({ x: LANE_X, y: 896, vx: 0, vy: 0, on: null, still: 0, sx: 0, sy: 0 });
      this.ready = 0.5;
    }
    if (this.auto && this.waiting && (this.ready -= dt) <= 0) {
      this.launch(0.75);
      if (!this.queue) this.auto = false;
    }
    this.clocks(dt);
    for (const b of this.balls) this.move(b, dt);
    this.knock();
    for (const b of this.balls) if (b.y > 975) b.gone = true;
    if (this.balls.some(b => b.gone)) this.drained();
  }
  // Whether a ball is really being played, and not waiting to be launched or held in the tower.
  get live() {
    return this.balls.some(b => b.x < 488 && !b.on?.door);
  }
  clocks(dt) {
    if (this.live) {
      this.saver = Math.max(0, this.saver - dt);
      const t = this.task;
      if (t) {
        t.time -= dt;
        if (t.lit && (t.roam -= dt) <= 0) this.roam();
        if (t.time <= 0) {
          this.task = null;
          this.nextShip();
          this.emit('lost', { id: t.id });
        }
      }
    }
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    this.tilt = Math.max(0, this.tilt - dt * 0.4);
    if (this.rocksBack > 0 && (this.rocksBack -= dt) <= 0) {
      this.rocks = [true, true, true];
      this.emit('rocksUp');
    }
    if (this.spin > 0) {
      const before = Math.floor(this.vane);
      this.vane += this.spin * dt;
      this.spin = Math.max(0, this.spin - (4 + this.spin * 0.9) * dt);
      if (Math.floor(this.vane) > before) this.hit('spin');
    }
  }
  drained() {
    for (const b of this.balls) if (b.gone) this.emit('drain', { x: b.x });
    const gone = this.balls.filter(b => b.gone).length;
    this.balls = this.balls.filter(b => !b.gone);
    if (this.saver > 0) {
      this.queue += gone;
      this.auto = true;
      this.emit('saved');
      if (!this.multi) this.saver = 0;
      return;
    }
    const left = this.balls.length + this.queue;
    if (left === 1 && this.multi) {
      this.multi = null;
      this.emit('multiOver');
    }
    if (left) return;
    const bonus = this.tilted ? 0 : this.bonus * this.times;
    this.score += bonus;
    this.pause = 2.4;
    this.multi = null;
    this.emit('ballOver', { bonus, times: this.times, tilted: this.tilted });
  }
  nextBall() {
    this.bonus = 0;
    this.times = 1;
    this.tilt = 0;
    this.tilted = false;
    this.combo = 0;
    if (this.extra) this.extra -= 1;
    else this.ball += 1;
    if (this.ball > BALLS) {
      this.ball = BALLS;
      this.over = true;
      this.emit('over');
      return;
    }
    this.skill = this.chance.upTo(4);
    this.walls = [true, true];
    this.auto = false;
    this.queue = 1;
    this.emit('ball');
  }

  // -------------------------------------------------------------- physics

  move(b, dt) {
    if (b.on?.door !== undefined) {
      if ((b.on.door -= dt) > 0) return;
      // Towards one flipper, never straight down between them.
      b.on = null;
      b.x = DOOR.x;
      b.y = 482;
      b.vx = (this.chance.upTo(2) ? 1 : -1) * (78 + 16 * this.chance.fraction());
      b.vy = 200;
      this.emit('out');
      return;
    }
    if (b.on) return this.ride(b, dt);
    b.vy += GRAVITY * dt;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > MAX_SPEED) {
      b.vx *= MAX_SPEED / speed;
      b.vy *= MAX_SPEED / speed;
    }
    const drag = 1 - 0.06 * dt;
    b.vx *= drag;
    b.vy *= drag;
    const fromY = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const w of WALLS) this.wall(b, w);
    for (const [i, u] of BUOYS.entries()) this.buoy(b, u, i);
    this.round(b, LAMP.x, LAMP.y, LAMP.r, 0.5);
    for (const f of this.flippers) this.flipper(b, f);
    this.sensors(b, fromY);
    this.unstick(b, dt);
  }
  // Pushes a ball out of something, and bounces it. Returns how hard it hit, or 0.
  push(b, nx, ny, depth, bounce, sx = 0, sy = 0) {
    b.x += nx * depth;
    b.y += ny * depth;
    const into = (b.vx - sx) * nx + (b.vy - sy) * ny;
    if (into >= 0) return 0;
    // Nothing balances on the tip of a post.
    if (Math.abs(nx) < 0.02 && ny < 0 && b.x < 488) b.vx += this.chance.upTo(2) ? 9 : -9;
    // A slow ball settles instead of trembling.
    const e = into > -40 ? 0 : bounce;
    b.vx -= (1 + e) * into * nx;
    b.vy -= (1 + e) * into * ny;
    return -into;
  }
  round(b, x, y, r, bounce) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy) || 0.001;
    return d < r + BALL ? this.push(b, dx / d, dy / d, r + BALL - d, bounce) : 0;
  }
  wall(b, w) {
    const far = BALL + w.r;
    if (b.x < Math.min(w.a[0], w.b[0]) - far || b.x > Math.max(w.a[0], w.b[0]) + far || b.y < Math.min(w.a[1], w.b[1]) - far || b.y > Math.max(w.a[1], w.b[1]) + far) return;
    if (w.rock !== undefined && !this.rocks[w.rock]) return;
    const ux = w.b[0] - w.a[0];
    const uy = w.b[1] - w.a[1];
    const t = Math.max(0, Math.min(1, ((b.x - w.a[0]) * ux + (b.y - w.a[1]) * uy) / (ux * ux + uy * uy)));
    const dx = b.x - w.a[0] - ux * t;
    const dy = b.y - w.a[1] - uy * t;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d >= far) return;
    if (w.way && (dx * w.way[0] + dy * w.way[1] <= 0 || b.vx * w.way[0] + b.vy * w.way[1] >= 0)) return;
    const hard = this.push(b, dx / d, dy / d, far - d, w.bounce);
    if (hard < 60) return;
    if (w.sling && dx / d * (w.sling === 'west' ? 1 : -1) > 0.5 && t > 0.05 && t < 0.95) {
      const kick = this.tilted ? 0 : 380;
      b.vx += (dx / d) * kick;
      b.vy += (dy / d) * kick;
      this.add(POINTS.sling);
      if (!this.task) this.nextShip();
      this.emit('sling', { side: w.sling });
    } else if (w.rock !== undefined && !this.tilted) this.rock(w.rock);
    else if (w.horn !== undefined && !this.tilted) this.horn(w.horn);
    else if (hard > 160) this.emit('wall', { hard, x: b.x, y: b.y });
  }
  buoy(b, u, i) {
    if (!this.round(b, u.x, u.y, u.r, 0.6) || this.tilted) return;
    const dx = b.x - u.x;
    const dy = b.y - u.y;
    const d = Math.hypot(dx, dy);
    b.vx += (dx / d) * 330 + (this.chance.fraction() - 0.5) * 60;
    b.vy += (dy / d) * 330;
    this.hit('buoy', { i });
  }
  flipper(b, f) {
    if (b.y < 760 || Math.abs(b.x - f.x) > 95) return;
    const tip = flipperTip(f);
    const ux = tip.x - f.x;
    const uy = tip.y - f.y;
    const t = Math.max(0, Math.min(1, ((b.x - f.x) * ux + (b.y - f.y) * uy) / (ux * ux + uy * uy)));
    const px = f.x + ux * t;
    const py = f.y + uy * t;
    const d = Math.hypot(b.x - px, b.y - py) || 0.001;
    const far = BALL + FLIPPER.base + (FLIPPER.tip - FLIPPER.base) * t;
    if (d >= far) return;
    const turn = f.speed * f.side;
    this.push(b, (b.x - px) / d, (b.y - py) / d, far - d, f.speed < 0 ? 0 : 0.28, -turn * (py - f.y), turn * (px - f.x));
  }
  sensors(b, fromY) {
    const up = y => fromY >= y && b.y < y;
    if (b.x < 66 && up(330)) this.hit('west');
    if (b.x > 438 && b.x < 488) {
      if (up(330)) this.hit('east');
      if (fromY !== b.y && (fromY - SPINNER.y) * (b.y - SPINNER.y) <= 0) this.spin = Math.max(this.spin, Math.abs(b.vy) / 75);
    }
    if (up(428) && b.vy < 0) {
      const rail = b.x > 66 && b.x < 124 ? 'stairs' : b.x > 380 && b.x < 438 ? 'slipway' : null;
      if (rail) b.on = { rail, s: 0, v: Math.hypot(b.vx, b.vy) };
    }
    if (Math.abs(b.x - DOOR.x) < 20 && b.y < 466 && b.y > 430) this.enterDoor(b);
    if (b.y > 112 && b.y < 158) {
      const i = LANES.findIndex(l => Math.abs(b.x - l.x) < 18);
      if (i >= 0 && (fromY - LANES[i].y) * (b.y - LANES[i].y) <= 0 && fromY !== b.y) this.lane(i);
    }
    const down = y => fromY < y && b.y >= y;
    if (down(740) && ((b.x > 49 && b.x < 92) || (b.x > 412 && b.x < 455))) {
      this.hit('inlane');
      if (!this.task) this.nextShip();
    }
    const outer = b.x < 49 ? 0 : b.x > 455 && b.x < 488 ? 1 : -1;
    if (outer >= 0 && down(850) && this.walls[outer] && !this.tilted) {
      this.walls[outer] = false;
      b.vy = -1500;
      b.vx = 0;
      this.emit('wave', { i: outer });
    }
  }
  ride(b, dt) {
    const { on } = b;
    const { line, length } = RAILS[on.rail];
    on.s += on.v * dt;
    if (on.s <= 0) {
      b.on = null;
      b.vx = 0;
      b.vy = 60;
      b.y = line[0].y + 1;
      return;
    }
    let i = 1;
    while (i < line.length - 1 && line[i].s < on.s) i++;
    const p = line[i - 1];
    const q = line[i];
    const part = (on.s - p.s) / (q.s - p.s);
    b.x = p.x + (q.x - p.x) * part;
    b.y = p.y + (q.y - p.y) * part;
    on.v += (GRAVITY * (q.y - p.y) * dt) / (q.s - p.s);
    on.v *= 1 - 0.7 * dt;
    if (!on.told && on.v > 0 && on.s > length * 0.4) {
      on.told = true;
      this.hit(on.rail);
    }
    if (on.s >= length) {
      b.on = null;
      b.vx = 0;
      b.vy = Math.min(200, on.v);
    }
  }
  // Two balls that touch.
  knock() {
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
      const a = this.balls[i];
      const b = this.balls[j];
      if (a.on || b.on) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (d >= BALL * 2) continue;
      const nx = dx / d;
      const ny = dy / d;
      const half = (BALL * 2 - d) / 2;
      a.x -= nx * half;
      a.y -= ny * half;
      b.x += nx * half;
      b.y += ny * half;
      const into = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (into >= 0) continue;
      const k = into * 0.95;
      a.vx += k * nx;
      a.vy += k * ny;
      b.vx -= k * nx;
      b.vy -= k * ny;
    }
  }
  // A ball that has come to rest anywhere but on a raised flipper gets a push after a few seconds.
  unstick(b, dt) {
    if (Math.hypot(b.x - b.sx, b.y - b.sy) > 14 || b.x > 488 || (this.flippers.some(f => f.held) && b.y > 760)) {
      b.sx = b.x;
      b.sy = b.y;
      b.still = 0;
    } else if ((b.still += dt) > 4) {
      b.still = 0;
      b.vx = (this.chance.fraction() - 0.5) * 500;
      b.vy = -350;
      this.emit('unstuck', { x: b.x, y: b.y });
    }
  }
}
