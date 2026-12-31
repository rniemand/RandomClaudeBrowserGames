// As Advertised: the rules. No page, drawing or sound. One `Run` is one try at one level.
//
// `x` runs across the street and `z` along it. The squad stands at z = 0 and everything comes from negative z.
// The horde walks down the middle between two rails, and leaves them at MOUTH. Signs come down a lane on each side.

const RAIL = 2.5;          // half the width of the horde's lane
const LANE = 5.6;          // middle of the sign lanes, left and right
const REACH = 2.4;         // a sign is taken if the squad's middle is this close to the middle of its lane
const EDGE = 6.6;          // how far the squad can go to the side
const MOUTH = -14;         // where the rails end and barriers stand
const FAR = -92;           // where the horde comes into view
const RANGE = 36;          // how far bullets fly
const ROW = 0.52;          // between two rows of the horde
const MAX_FOES = 3000;
const MOST = 99999;        // soldiers

// `bite` is how many soldiers one takes along.
const FOES = [
  { id: 'bone', hp: 1, bite: 1, size: 1, color: 0xf3ead9 },
  { id: 'rust', hp: 5, bite: 3, size: 1.05, color: 0xf0a04a },
  { id: 'ember', hp: 22, bite: 8, size: 1.12, color: 0xf0554a },
  { id: 'night', hp: 90, bite: 25, size: 1.2, color: 0x8a6cf0 },
  { id: 'brute', hp: 160, bite: 30, size: 2.6, color: 0xc9e07a },
];
const KIND = Object.fromEntries(FOES.map((f, i) => [f.id, i]));

// Guns found on signs, for one run. `many` is how many skeletons one bullet can go through.
const GUNS = [
  { name: 'Pistol', power: 1, many: 8, wide: 0.28, color: 0xffb03a },
  { name: 'SMG', power: 1.8, many: 10, wide: 0.3, color: 0xffe14a },
  { name: 'Rifle', power: 3.2, many: 13, wide: 0.34, color: 0x7dff6a },
  { name: 'Minigun', power: 5.5, many: 16, wide: 0.4, color: 0x5ae6ff },
  { name: 'Plasma', power: 10, many: 22, wide: 0.55, color: 0xff7af2 },
];

// ---- signs ----
const add = n => ({ op: 'add', n });
const less = n => ({ op: 'add', n: -n });
const times = n => ({ op: 'times', n });
const over = n => ({ op: 'over', n });
const gun = { op: 'gun', n: 0 };
// Goes up by one for every `step` damage it takes, up to `most`. The only signs that stop bullets.
const grow = (n, most, step) => ({ op: 'add', n, most, step });
const rep = (count, ...signs) => Array.from({ length: count }, () => signs).flat();

const signText = s => s.op === 'gun' ? 'GUN' : s.op === 'times' ? `×${s.n}` : s.op === 'over' ? `÷${s.n}` : s.n < 0 ? `−${Math.floor(-s.n)}` : `+${Math.floor(s.n)}`;
const isGood = s => s.op === 'gun' || s.op === 'times' || (s.op === 'add' && s.n >= 0);

// ---- levels ----
// say: the caption, as in the adverts. left, right: the lanes. `door` is the barrier's health, none if open.
// horde: groups in the order they come. `tough` multiplies the health of the horde and the boss, and comes from
// `node tools/balance.mjs tune`. boss: its health before `tough`.
const LEVELS = [
  { say: 'Pick +99 gates', left: { signs: rep(60, add(1)) }, right: { door: 666, signs: rep(10, add(99)) },
    horde: [['bone', 900], ['rust', 350], ['ember', 120]], boss: 9000 },
  { say: 'Only a genius picks ×2', left: { signs: rep(50, add(2)) }, right: { door: 900, signs: rep(5, times(2)), gap: 5 },
    horde: [['bone', 800], ['rust', 450], ['ember', 200]], boss: 12000 },
  { say: 'He should have got the big gun', left: { door: 500, signs: rep(6, gun, add(20), add(20)), gap: 3.4 }, right: { signs: rep(50, add(2)) },
    horde: [['bone', 700], ['rust', 500], ['brute', 6], ['ember', 200]], boss: 15000 },
  { say: 'Do NOT touch ÷3', left: { signs: rep(16, add(5), over(3), add(9)), gap: 5 }, right: { door: 1500, signs: rep(8, add(99), over(3), times(2)), gap: 5.5 },
    horde: [['bone', 600], ['rust', 600], ['ember', 300]], boss: 18000 },
  { say: 'Shoot the red ones. Trust me', left: { signs: rep(20, add(3), grow(-9, 40, 2)), gap: 4 }, right: { signs: rep(14, grow(-40, 160, 2)), gap: 8, wait: 30 },
    horde: [['bone', 700], ['rust', 500], ['brute', 10], ['ember', 300]], boss: 22000 },
  { say: 'Why is this so satisfying?', left: { signs: rep(60, add(3)) }, right: { door: 3000, signs: rep(12, add(299)) },
    horde: [['bone', 1200], ['rust', 500], ['ember', 400]], boss: 26000 },
  { say: 'My grandma got further than this', left: { signs: rep(20, add(6), add(6), less(9)), gap: 3.8 }, right: { door: 2000, signs: rep(6, times(2), gun, over(2)), gap: 6 },
    horde: [['bone', 500], ['ember', 300], ['rust', 500], ['brute', 16]], boss: 30000 },
  { say: 'Two barriers, one brain cell', left: { door: 200, signs: rep(12, gun, add(25), add(25)), gap: 3.6 }, right: { door: 2500, signs: rep(16, add(150)), gap: 3 },
    horde: [['bone', 600], ['rust', 500], ['ember', 400], ['night', 60]], boss: 34000 },
  { say: 'POV: you are bad at maths', left: { signs: rep(12, add(20), times(2), over(3), less(30)), gap: 5 }, right: { signs: rep(12, over(2), add(40), less(60), times(2)), gap: 5 },
    horde: [['rust', 900], ['ember', 400], ['night', 100]], boss: 38000 },
  { say: 'Only 1% can beat level 10', left: { signs: rep(70, add(3)) }, right: { door: 9999, signs: rep(12, add(999)), gap: 4 },
    horde: [['bone', 900], ['rust', 500], ['brute', 20], ['ember', 500], ['night', 150]], boss: 60000 },
  { say: 'Wait for it', left: { signs: rep(16, add(5), add(5), grow(-30, 150, 2)), gap: 3.6 }, right: { door: 3000, signs: rep(8, times(2), add(50), over(2)), gap: 5 },
    horde: [['rust', 800], ['brute', 24], ['ember', 500]], boss: 45000 },
  { say: 'This is actual gameplay', left: { signs: rep(50, add(5)) }, right: { door: 4000, signs: rep(8, gun, add(99), times(2)), gap: 5 },
    horde: [['bone', 1000], ['ember', 600], ['night', 200]], boss: 50000 },
  { say: 'Everyone gets this wrong', left: { signs: rep(20, add(30), less(20)), gap: 4 }, right: { signs: rep(20, less(20), add(30)), gap: 4 },
    horde: [['rust', 800], ['ember', 500], ['brute', 24], ['night', 200]], boss: 55000 },
  { say: 'He has no idea what is coming', left: { door: 800, signs: rep(20, times(2), over(2), add(60)), gap: 4.6 }, right: { door: 800, signs: rep(20, gun, less(80), add(80)), gap: 4.6 },
    horde: [['bone', 500], ['night', 150], ['rust', 500], ['night', 250]], boss: 60000 },
  { say: 'No ads. Not even this one', left: { signs: rep(60, add(8)) }, right: { door: 6666, signs: rep(5, times(3), add(199)), gap: 7 },
    horde: [['ember', 900], ['brute', 40], ['night', 300]], boss: 90000 },
  { say: 'Your brain is 90 years old', left: { signs: rep(16, add(12), add(12), grow(-60, 400, 3)), gap: 3.8 }, right: { signs: rep(12, over(2), grow(-200, 600, 3), times(2)), gap: 7 },
    horde: [['rust', 700], ['ember', 600], ['night', 300]], boss: 75000 },
  { say: 'Can you save them? (No)', left: { door: 600, signs: rep(60, add(25)) }, right: { door: 8000, signs: rep(10, add(500), gun), gap: 4 },
    horde: [['bone', 1200], ['ember', 600], ['brute', 40], ['night', 300]], boss: 80000 },
  { say: 'I have been stuck here for 3 days', left: { signs: rep(16, times(2), over(3), add(99)), gap: 4.8 }, right: { signs: rep(16, less(150), add(120), gun), gap: 4.8 },
    horde: [['ember', 900], ['night', 500]], boss: 85000 },
  { say: 'Delete this before they see it', left: { door: 1500, signs: rep(16, grow(-300, 900, 4), add(99)), gap: 5.5 }, right: { door: 9000, signs: rep(6, times(3), over(2)), gap: 7 },
    horde: [['rust', 600], ['night', 400], ['brute', 60], ['night', 300]], boss: 95000 },
  { say: 'The whole advert, finally', left: { signs: rep(90, add(10)) }, right: { door: 66666, signs: rep(12, add(9999)), gap: 4 },
    horde: [['bone', 1200], ['rust', 700], ['ember', 700], ['brute', 60], ['night', 700]], boss: 200000 },
];
const TOUGH = [1.1, 1.2, 5.6, 32, 2.6, 4.8, 2.3, 26, 0.15, 10, 75, 330, 0.83, 1.1, 35, 11, 150, 1.8, 2.4, 38];
const TOUGH_STEP = 1.25; // for each level after the last of these

const SAYINGS = ['There is no level cap. Sorry', 'You could stop any time', 'Still not an advert', 'The number goes up', 'One more, then bed', 'They said it was fake', 'Swipe to regret', 'Level 999 is a myth'];

// Levels go on for ever. The later ones are put together by chance, but always the same for the same number.
const levelAt = number => {
  if (number <= LEVELS.length) return { ...LEVELS[number - 1], tough: TOUGH[number - 1] ?? 1 };
  const chance = dice(hash(`as-advertised ${number}`));
  const first = chance.between(5, 18), second = chance.between(5, 18), a = LEVELS[first], b = LEVELS[second];
  // No tougher than the meaner of the two levels it takes its lanes from.
  const tough = Math.min(TOUGH[first] ?? 1, TOUGH[second] ?? 1) * 1.5 * TOUGH_STEP ** (number - LEVELS.length);
  // Lanes that both have barriers leave a small squad with nothing to collect.
  const left = a.left, right = left.door > 1500 && b.right.door ? { signs: rep(60, add(10)) } : b.right;
  const horde = [['bone', chance.between(3, 8) * 100], ['rust', chance.between(3, 7) * 100], ['brute', chance.between(1, 6) * 10], ['ember', chance.between(4, 8) * 100], ['night', chance.between(2, 6) * 100]];
  return { say: chance.pick(SAYINGS), left, right, horde: [...horde.slice(0, 2), ...chance.shuffle(horde.slice(2))], boss: 90000, tough };
};
const rewardAt = number => Math.round(100 * 1.2 ** (number - 1));

// ---- the shop ----
const UPS = [
  { id: 'start', name: 'Recruits', cost: 40, max: 30, tell: n => `Start with ${1 + n} instead of 1` },
  { id: 'power', name: 'Firepower', cost: 60, max: 40, tell: n => `Bullets hit ${Math.round(n * 15)}% harder` },
  { id: 'rate', name: 'Trigger fingers', cost: 70, max: 20, tell: n => `Shoot ${n * 8}% faster` },
  { id: 'signs', name: 'Sign painter', cost: 80, max: 20, tell: n => `+ signs give ${n * 10}% more` },
  { id: 'helmet', name: 'Hard hats', cost: 70, max: 15, tell: n => `Skeletons take ${n * 4}% fewer soldiers` },
];
const upCost = (up, level) => Math.round(up.cost * 1.32 ** level / 5) * 5;
const noUps = () => Object.fromEntries(UPS.map(u => [u.id, 0]));

const GRID = 0.8, COLS = Math.ceil(20 / GRID), ROWS = Math.ceil(110 / GRID);
const cellX = x => Math.max(0, Math.min(COLS - 1, Math.floor((x + 10) / GRID)));
const cellZ = z => Math.max(0, Math.min(ROWS - 1, Math.floor((z + 100) / GRID)));

// How far the squad spreads from its middle.
const spreadOf = n => 0.12 + 3.1 * (1 - Math.exp(-0.1 * Math.sqrt(n)));

class Run {
  constructor(number, ups = noUps(), seed = 1, tough = levelAt(number).tough) {
    this.number = number;
    this.level = { ...levelAt(number), tough };
    this.ups = ups;
    this.chance = dice(seed);
    this.events = [];
    this.time = 0;
    this.over = null;             // 'won' or 'lost'
    this.x = 0;
    this.goal = 0;                // where the player wants the squad to be
    this.count = 1 + ups.start;
    this.most = this.count;
    this.loss = 0;                // part of a soldier still owed
    this.gun = 0;
    this.extra = 1;               // guns found after the best one
    this.power = 1 + ups.power * 0.15;
    this.rate = 5 * (1 + ups.rate * 0.08);
    this.bullets = [];
    this.shot = 0;
    this.lanes = [this.lane(this.level.left, -1), this.lane(this.level.right, 1)];

    // The horde. Skeletons are kept in arrays, the last one taking the place of one that goes.
    this.n = 0;
    this.fx = new Float32Array(MAX_FOES);
    this.fz = new Float32Array(MAX_FOES);
    this.hp = new Float32Array(MAX_FOES);
    this.kind = new Uint8Array(MAX_FOES);
    this.seed = new Float32Array(MAX_FOES); // for the drawing: each one walks a little differently
    this.hurt = new Float32Array(MAX_FOES); // and flashes when hit
    this.head = new Int32Array(COLS * ROWS);
    this.next = new Int32Array(MAX_FOES);
    this.queue = this.level.horde.map(([id, count]) => ({ kind: KIND[id], count }));
    this.total = this.left = this.queue.reduce((sum, g) => sum + g.count, 0);
    this.tail = -32;
    this.front = this.tail;
    this.speed = 1.25;
    this.fill();
    const hp = this.level.boss * this.level.tough * 1.7;
    this.boss = { x: 0, z: this.tail - 3, hp, max: hp, out: false, wait: 1.2, marks: [], hurt: 0 };
  }
  lane(plan, side) {
    const gap = plan.gap ?? 2.4, first = plan.door ? MOUTH - 2 : -(plan.wait ?? 9);
    return {
      side, x: side * LANE, door: plan.door ?? 0, doorMax: plan.door ?? 0, speed: Math.max(3.4, gap * 0.95),
      signs: plan.signs.map((s, i) => ({ ...s, z: first - i * gap, taken: false })),
    };
  }
  get dps() {
    return this.count * this.rate * this.power * GUNS[this.gun].power * this.extra;
  }
  get radius() {
    return spreadOf(this.count);
  }
  get progress() {
    return 0.75 * (1 - this.left / this.total) + 0.25 * (1 - Math.max(0, this.boss.hp) / this.boss.max);
  }
  fill() {
    while (this.tail > FAR && this.queue.length && this.n < MAX_FOES - 10) {
      const group = this.queue[0];
      // The first ones are as weak as on level 1, as every squad starts small. It builds up from there.
      const placed = 1 - this.queue.reduce((sum, g) => sum + g.count, 0) / this.total;
      const tough = this.level.tough ** Math.min(1, placed * 1.5);
      const big = FOES[group.kind].size > 2;
      const across = big ? 2 : 9;
      if (big) this.tail -= 0.8;
      for (let i = 0; i < across && group.count; i++, group.count--) {
        const k = this.n++;
        const middle = (i - (across - 1) / 2) * (big ? 2.4 : 0.54);
        this.fx[k] = middle + (this.chance.fraction() - 0.5) * 0.24;
        this.fz[k] = this.tail + (this.chance.fraction() - 0.5) * 0.3;
        this.kind[k] = group.kind;
        this.hp[k] = FOES[group.kind].hp * tough;
        this.seed[k] = this.chance.fraction();
        this.hurt[k] = 0;
      }
      this.tail -= big ? 1.6 : ROW;
      if (!group.count) this.queue.shift();
    }
  }
  remove(k) {
    const last = --this.n;
    for (const list of [this.fx, this.fz, this.hp, this.kind, this.seed, this.hurt]) list[k] = list[last];
    this.left--;
  }
  tell(type, data) {
    this.events.push({ type, ...data });
  }
  lose(amount) {
    this.loss += amount * (1 - this.ups.helmet * 0.04);
    const whole = Math.min(this.count, Math.floor(this.loss));
    this.loss -= Math.floor(this.loss);
    if (!whole) return;
    this.count -= whole;
    this.tell('bite', { n: whole });
    if (this.count <= 0) this.end('lost');
  }
  end(how) {
    if (this.over) return;
    this.over = how;
    this.tell(how);
  }
  // Steps of at most 1/60 s, or bullets skip over skeletons.
  step(dt) {
    if (this.over) return;
    this.time += dt;
    this.goal = Math.max(-EDGE, Math.min(EDGE, this.goal));
    const most = 17 * dt;
    this.x += Math.max(-most, Math.min(most, this.goal - this.x));
    this.moveHorde(dt);
    this.moveSigns(dt);
    this.moveBoss(dt);
    if (!this.over) this.shoot(dt);
  }
  moveHorde(dt) {
    // When the front is far away the whole horde runs, so that there is never nothing to do.
    const hurry = Math.max(0, Math.min(1, (-22 - this.front) / 10));
    this.speed = 1.25 * (1 + hurry * 5);
    this.tail += this.speed * dt;
    this.fill();
    const { fx, fz, head, next } = this;
    const R = this.radius;
    let front = -1e3;
    for (let k = this.n - 1; k >= 0; k--) {
      const f = FOES[this.kind[k]];
      if (this.hurt[k] > 0) this.hurt[k] -= dt;
      if (fz[k] < MOUTH) {
        fz[k] += this.speed * dt;
        const wall = RAIL - f.size * 0.2;
        fx[k] = Math.max(-wall, Math.min(wall, fx[k]));
      } else {
        const dx = this.x - fx[k], dz = -fz[k], d = Math.hypot(dx, dz) || 1;
        const pace = (f.size > 2 ? 1.9 : 2.5) * dt;
        fx[k] += dx / d * pace;
        fz[k] += dz / d * pace;
        if (d < R + f.size * 0.3) {
          this.tell('dead', { x: fx[k], z: fz[k], kind: this.kind[k] });
          this.remove(k);
          this.lose(f.bite);
          if (this.over) return;
          continue;
        }
      }
      if (fz[k] > front) front = fz[k];
    }
    this.front = this.n ? front : this.boss.z;

    head.fill(-1);
    for (let k = 0; k < this.n; k++) {
      const c = cellZ(fz[k]) * COLS + cellX(fx[k]);
      next[k] = head[c];
      head[c] = k;
    }
    // Skeletons near the front push each other apart, which also closes the holes shot in the horde.
    for (let k = 0; k < this.n; k++) {
      if (fz[k] < -34) continue;
      const size = FOES[this.kind[k]].size, cx = cellX(fx[k]), cz = cellZ(fz[k]);
      for (let z = Math.max(0, cz - 1); z <= Math.min(ROWS - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(COLS - 1, cx + 1); x++) {
        for (let j = head[z * COLS + x]; j >= 0; j = next[j]) {
          if (j <= k) continue;
          const other = FOES[this.kind[j]].size, need = 0.26 * (size + other);
          const dx = fx[k] - fx[j], dz = fz[k] - fz[j], dd = dx * dx + dz * dz;
          if (dd >= need * need || dd < 1e-9) continue;
          const d = Math.sqrt(dd), push = (need - d) / d * 0.25, mine = other / (size + other);
          fx[k] += dx * push * mine; fz[k] += dz * push * mine;
          fx[j] -= dx * push * (1 - mine); fz[j] -= dz * push * (1 - mine);
        }
      }
    }
  }
  moveSigns(dt) {
    for (const lane of this.lanes) {
      if (lane.door > 0) continue;
      for (const s of lane.signs) {
        const before = s.z;
        s.z += lane.speed * dt;
        if (before < 0 && s.z >= 0 && Math.abs(this.x - lane.x) < REACH) this.take(s, lane);
      }
      while (lane.signs.length && lane.signs[0].z > 9) lane.signs.shift();
    }
  }
  take(s, lane) {
    s.taken = true;
    const before = this.count;
    let text = signText(s);
    if (s.op === 'times') this.count *= s.n;
    else if (s.op === 'over') this.count = Math.ceil(this.count / s.n);
    else if (s.op === 'gun') {
      if (this.gun < GUNS.length - 1) text = GUNS[++this.gun].name;
      else {
        this.extra += 0.25;
        text = 'MORE GUN';
      }
    } else this.count += Math.floor(s.n >= 0 ? Math.floor(s.n) * (1 + this.ups.signs * 0.1) + 1e-6 : -Math.floor(-s.n));
    // A sign never takes the last soldier.
    this.count = Math.min(MOST, Math.max(1, this.count));
    this.most = Math.max(this.most, this.count);
    if (s.op === 'add' && s.n >= 0) text = `+${this.count - before}`;
    this.tell('sign', { x: lane.x, text, good: isGood(s), op: s.op, change: this.count - before });
  }
  moveBoss(dt) {
    const b = this.boss;
    if (b.hurt > 0) b.hurt -= dt;
    if (b.z < MOUTH + 1) b.z += this.speed * dt;
    else {
      if (!b.out) {
        b.out = true;
        this.tell('boss');
      }
      b.z += 0.42 * dt;
      b.x += Math.max(-1.1 * dt, Math.min(1.1 * dt, this.x - b.x));
      b.wait -= dt;
      if (b.wait <= 0) {
        b.wait = 2.7;
        b.marks.push({ x: this.x, t: 1.05 });
        // From level 6 on, a second one closes one way out.
        if (this.number > 5) b.marks.push({ x: this.x + (this.chance.fraction() < 0.5 ? -4.4 : 4.4), t: 1.05 });
      }
      if (b.z > -this.radius - 1.4) this.lose((this.count * 0.8 + 8) * dt);
    }
    for (const m of b.marks) {
      m.t -= dt;
      if (m.t > 0) continue;
      const hit = Math.abs(m.x - this.x) < 2.2;
      this.tell('slam', { x: m.x, hit });
      if (hit) this.lose(this.count * 0.22 + 2);
    }
    b.marks = b.marks.filter(m => m.t > 0);
  }
  shoot(dt) {
    // Many soldiers share few bullets, each worth more.
    const each = Math.min(this.count * this.rate, 75);
    const g = GUNS[this.gun];
    this.shot += each * dt;
    while (this.shot >= 1) {
      this.shot--;
      const a = this.chance.fraction() * Math.PI * 2, r = this.radius * Math.sqrt(this.chance.fraction());
      const power = this.dps / each;
      this.bullets.push({ x: this.x + Math.cos(a) * r, z: -0.6 + Math.sin(a) * r * 0.7, power, least: power / g.many });
      this.tell('shot');
    }
    const far = 42 * dt;
    for (const b of this.bullets) {
      b.z -= far;
      if (b.z < -RANGE) b.power = 0;
      else this.hit(b, g.wide);
    }
    this.clear();
    this.bullets = this.bullets.filter(b => b.power > 0);
    if (this.boss.hp <= 0) this.end('won');
  }
  hit(b, wide) {
    for (const lane of this.lanes) {
      if (Math.abs(b.x - lane.x) > 2.5) continue;
      if (lane.door > 0) {
        if (b.z > MOUTH) continue;
        lane.door -= b.power;
        b.power = 0;
        this.tell('clang', { x: b.x, z: MOUTH });
        if (lane.door <= 0) {
          lane.door = 0;
          this.tell('door', { x: lane.x });
        }
        return;
      }
      for (const s of lane.signs) {
        if (!s.step || s.n >= s.most || s.z > 0 || Math.abs(s.z - b.z) > 0.5) continue;
        const was = s.n;
        s.n = Math.min(s.most, s.n + b.power / s.step);
        b.power = 0;
        this.tell('clang', { x: b.x, z: s.z, sign: true, turned: was < 0 && s.n >= 0 });
        return;
      }
    }
    const { fx, fz, head, next } = this;
    const reach = wide + 0.32, big = wide + 0.85;
    const x0 = cellX(b.x - big), x1 = cellX(b.x + big), z0 = cellZ(b.z - big), z1 = cellZ(b.z + big);
    for (let z = z1; z >= z0; z--) for (let x = x0; x <= x1; x++) {
      for (let k = head[z * COLS + x]; k >= 0; k = next[k]) {
        if (this.hp[k] <= 0) continue;
        const r = this.kind[k] === KIND.brute ? big : reach;
        const dx = fx[k] - b.x, dz = fz[k] - b.z;
        if (dx * dx + dz * dz > r * r) continue;
        if (b.power >= this.hp[k]) {
          b.power -= Math.max(this.hp[k], b.least);
          this.hp[k] = 0;
          this.fallen = true;
        } else {
          this.hp[k] -= b.power;
          this.hurt[k] = 0.09;
          b.power = 0;
        }
        if (b.power <= 0) return;
      }
    }
    const boss = this.boss;
    // Only once it has left the rails, or big squads would never meet it.
    if (b.power > 0 && boss.out && Math.abs(b.x - boss.x) < 1.7 && Math.abs(b.z - boss.z) < 1) {
      boss.hp -= b.power;
      boss.hurt = 0.09;
      b.power = 0;
    }
  }
  // Skeletons that were shot go once all bullets have moved, as the grid holds their places in the arrays.
  clear() {
    if (!this.fallen) return;
    this.fallen = false;
    for (let k = this.n - 1; k >= 0; k--) {
      if (this.hp[k] > 0) continue;
      this.tell('dead', { x: this.fx[k], z: this.fz[k], kind: this.kind[k], shot: true });
      this.remove(k);
    }
  }
  coins() {
    const full = rewardAt(this.number);
    return Math.max(5, Math.round(this.over === 'won' ? full : full * 0.6 * this.progress));
  }
}

// Plays a run: behind the title, and in the check. `slow` is the time between two decisions.
class Pilot {
  constructor(run, slow = 0.25) {
    this.run = run;
    this.slow = slow;
    this.wait = 0;
  }
  // How many soldiers a lane's signs are worth in the next seconds.
  worth(lane) {
    const { run } = this;
    let count = run.count;
    for (const s of lane.signs) {
      const t = -s.z / lane.speed;
      if (t < 0.05) continue;
      if (t > 1.5) break;
      if (s.op === 'gun') count = count * 1.7 + 5;
      else if (s.op === 'times') count *= s.n;
      else if (s.op === 'over') count /= s.n;
      else count += s.step ? Math.min(s.most, s.n + run.dps * t * 0.7 / s.step) : s.n;
      if (!isGood(s) && !s.step) break;
    }
    return count - run.count;
  }
  step(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = this.slow;
    const { run } = this, boss = run.boss;
    const mark = boss.marks.find(m => Math.abs(m.x - run.x) < 2.5);
    if (mark) {
      const free = x => Math.abs(x) <= EDGE && boss.marks.every(m => Math.abs(m.x - x) > 2.4);
      const spots = [-6.4, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8, 6.4].filter(free).sort((a, b) => Math.abs(a - run.x) - Math.abs(b - run.x));
      if (spots.length) run.goal = spots[0];
      return;
    }
    const [left, right] = run.lanes.map(l => l.door ? -1e9 : this.worth(l));
    const close = -4 - run.radius - Math.min(4, run.count / 100);
    if (run.front > close && run.n) {
      // Too close: shoot what is nearest, unless a sign is worth more.
      let best = 0, z = -1e9;
      for (let k = 0; k < run.n; k++) if (run.fz[k] > z) { z = run.fz[k]; best = run.fx[k]; }
      if (Math.max(left, right) < run.count * 0.3) {
        run.goal = best;
        return;
      }
    }
    const door = run.lanes.filter(l => l.door > 0).sort((a, b) => a.door - b.door)[0];
    if (door && door.door / run.dps < 7 && run.front < close - 2) run.goal = door.x;
    else if (Math.max(left, right) > 0) run.goal = left > right ? -LANE : LANE;
    else run.goal = run.n ? 0 : boss.x;
  }
}
