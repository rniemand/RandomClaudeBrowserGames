// Bee Line: the rules. No page, drawing or sound. One `Flight` is one stage; `Flight.next()` gives what goes on to the next.
//
// The swarm hovers near z = 0 and the garden comes towards it from negative z. `x` runs across the path.
// Every bee is a real one, with a place of its own: only bees that touch something are changed by it.

const EDGE = 6;            // how far the lead bee can go to the side
const NEAR = 3, AHEAD = -6; // and back and forward
const VIEW = 58;           // how far ahead things come into being
const RANGE = 27;          // how far pollen flies
const JAR = 100;          // honey behind the swarm. What gets past the bees eats it, and an empty jar ends the journey
const MAX_BEES = 200, MAX_ANTS = 700;
const SCROLL = 5;          // the garden's speed
const BEE = 0.24;          // a bee's radius for touching

const SEASONS = [
  { id: 'spring', name: 'Spring', tell: 'A gentle flight', hard: 0.72, eats: 0.6, tries: 99, start: 18 },
  { id: 'summer', name: 'Summer', tell: 'More of everything', hard: 1, eats: 0.8, tries: 2, start: 18 },
  { id: 'autumn', name: 'Autumn', tell: 'The garden bites back', hard: 1.35, eats: 1, tries: 1, start: 18 },
];
const PARTS = ['The Flowerbed', 'The Vegetable Patch', 'The Lawn'];
const BOSSES = [
  { id: 'toad', name: 'Old Toad', hp: 620, size: 2.3 },
  { id: 'hornet', name: 'The Hornet', hp: 1900, size: 1.6 },
  { id: 'mower', name: 'The Lawnmower', hp: 4600, size: 2.7 },
];
const LAST = 9;            // the stage that ends the journey. It can go on after that
const partOf = stage => Math.floor((stage - 1) / 3) % 3;
const bossOf = stage => stage % 3 ? null : BOSSES[partOf(stage)];

// Picked between stages, one of three. `max` is how often each can be taken.
const PERKS = [
  { id: 'sting', name: 'Sharp pollen', tell: 'Pollen hits 25% harder', max: 4 },
  { id: 'quick', name: 'Busy bees', tell: 'Bees shoot 20% faster', max: 4 },
  { id: 'big', name: 'Fat pollen', tell: 'Pollen is half as wide again', max: 2 },
  { id: 'pop', name: 'Popping pollen', tell: 'Whatever falls bursts and hurts its neighbours', max: 3 },
  { id: 'glue', name: 'Sticky pollen', tell: 'Ants and beetles you hit slow down', max: 1 },
  { id: 'pierce', name: 'Long needles', tell: 'In a line, pollen goes through 3 more', max: 2 },
  { id: 'fan', name: 'Broad cloud', tell: 'In a cloud, the outer bees also shoot sideways', max: 1 },
  { id: 'shield', name: 'Honey coats', tell: 'The first 6 bees lost on each stage are not', max: 3 },
  { id: 'nursery', name: 'Nursery', tell: '10 more bees at the start of each stage', max: 3 },
  { id: 'nose', name: 'Good noses', tell: 'Blossoms drift to the swarm from further away', max: 2 },
  { id: 'party', name: 'Party hoops', tell: 'Hoops have room for 6 more friends', max: 3 },
  { id: 'ram', name: 'Battering bees', tell: 'Forming a line hits everything just ahead', max: 2 },
  { id: 'slip', name: 'Slippery', tell: 'Changing shape keeps bees safe twice as long', max: 1 },
  { id: 'guard', name: 'Bodyguards', tell: 'Two big bees circle the swarm and swat what comes close', max: 2 },
];
const offer = (perks, chance, count = 3) => chance.shuffle(PERKS.filter(p => (perks[p.id] ?? 0) < p.max)).slice(0, count);

const KINDS = {
  ant: { hp: 1, size: 0.3, speed: 1.4, bites: 1, eats: 1 },
  beetle: { hp: 9, size: 0.62, speed: 0.9, bites: 4, eats: 5, armour: 0.25 }, // `armour` is what a cloud's pollen still does
  snail: { hp: 60, size: 1.35, speed: -0.6, bites: 12, eats: 15 },
  wasp: { hp: 7, size: 0.5, speed: 0, bites: 5, eats: 0 },
};

// ---- stages ----
// Each piece puts things on the path and returns how long it is. `s.put(type, where, x, more)`.
const PIECES = {
  field(s, c) {
    const shape = c.upTo(3), n = c.between(13, 18), side = c.upTo(2) ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) * 2 - 1;
      const x = shape === 0 ? t * 4.6 : shape === 1 ? Math.sin(i * 0.9) * 3.6 : side * (1.4 + (i % 3) * 1.4);
      s.put('blossom', shape === 0 ? Math.abs(t) * 4 : i * 1.1, x);
    }
    return shape === 0 ? 7 : n * 1.1 + 2;
  },
  hoop(s, c) {
    s.put('hoop', 3, c.between(-4, 4), { room: s.room });
    return 8;
  },
  // More friends on one side, blossoms on the other.
  fork(s, c) {
    const side = c.upTo(2) ? 1 : -1;
    s.put('hoop', 4, side * 3.6, { room: Math.round(s.room * 1.3) });
    for (let i = 0; i < 12; i++) s.put('blossom', 1 + (i >> 2) * 1.6, -side * (1.6 + (i % 4) * 1.2));
    s.put('hedge', 9, 0, { gaps: [[side * 3.6, 1.5], [-side * 3.6, 1.5]] });
    return 13;
  },
  gap(s, c) {
    const x = c.between(-4, 4);
    s.put('hedge', 4, 0, { gaps: [[x, 1.25]] });
    s.put('hoop', 8, x, { room: s.room });
    return 13;
  },
  slalom(s, c) {
    let side = c.upTo(2) ? 1 : -1;
    const walls = s.stage < 4 ? 2 : 3;
    for (let i = 0; i < walls; i++, side = -side) {
      const x = side * c.between(15, 35) / 10;
      s.put('hedge', 4 + i * 8, 0, { gaps: [[x, 1.35]] });
      for (let k = -1; k < 2; k++) s.put('blossom', 4 + i * 8 + k, x);
    }
    return walls * 8 + 4;
  },
  webs(s, c) {
    const free = c.between(0, 2);
    [-4, 0, 4].forEach((x, i) => { if (i !== free) s.put('web', 4 + (i % 2) * 2, x, { hp: 14 * s.might, room: 6 }); });
    s.put('blossom', 4, [-4, 0, 4][free]);
    return 11;
  },
  buds(s, c) {
    const x = c.shuffle([-4, 0, 4]);
    for (let i = 0; i < 2; i++) s.put('bud', 3 + i * 4, x[i], { hp: 26 * s.might, gift: 7 });
    return 13;
  },
  // A wall of ants: best met by a cloud.
  front(s, c) {
    const n = Math.round(s.crowd * 0.9);
    for (let i = 0; i < n; i++) s.put('ant', (i / 12 | 0) * 0.8 + c.fraction() * 0.5, (i % 12 - 5.5) * 0.86 + c.fraction() * 0.4);
    return n / 12 * 0.8 + 12;
  },
  // The horde from the adverts: long and narrow, best met by a line.
  march(s, c) {
    const n = Math.round(s.crowd * 1.35), x = c.between(-35, 35) / 10;
    for (let i = 0; i < n; i++) s.put('ant', (i / 5 | 0) * 0.62, x + (i % 5 - 2) * 0.56 + c.fraction() * 0.2);
    return n / 5 * 0.62 + 12;
  },
  beetles(s, c) {
    const n = Math.min(7, 2 + Math.floor(s.stage / 2)), x = c.between(-2, 2);
    for (let i = 0; i < n; i++) s.put('beetle', 2 + (i % 2) * 2.4, x + (i - (n - 1) / 2) * 1.35);
    for (let i = 0; i < s.crowd / 3; i++) s.put('ant', 6 + (i / 8 | 0) * 0.8, (i % 8 - 3.5) * 1.1);
    return 17;
  },
  wasps(s, c) {
    const n = Math.min(6, 1 + Math.floor((s.stage + 1) / 2));
    for (let i = 0; i < n; i++) s.put('wasp', i * 3, c.between(-5, 5), { wait: 1.1 + i * 0.75 });
    for (let i = 0; i < 6; i++) s.put('blossom', 4 + i * 2, c.between(-5, 5));
    return 14 + n * 2;
  },
  snail(s, c) {
    const x = c.between(-3, 3);
    s.put('snail', 4, x);
    s.put('hoop', 9, x, { room: Math.round(s.room * 1.4) });
    for (let i = 0; i < s.crowd / 3; i++) s.put('ant', 1 + (i / 6 | 0) * 0.8, x + (x > 0 ? -1 : 1) * (2.2 + (i % 6) * 0.6));
    return 16;
  },
};
const FROM = { field: 1, hoop: 1, gap: 1, front: 1, march: 1, fork: 2, buds: 2, beetles: 2, slalom: 2, wasps: 3, webs: 4, snail: 4 };
const KIND_ONES = ['field', 'hoop', 'gap', 'fork', 'buds', 'slalom'];

const growth = stage => 1.27 ** (stage - 1);

class Flight {
  constructor({ stage = 1, season = 0, bees, honey = JAR, perks = {}, seed = 1, score = 0, fallen = 0 } = {}) {
    Object.assign(this, { stage, season, honey, perks, seed, score, fallen });
    const hard = SEASONS[season].hard;
    this.chance = dice(hash(`bee-line ${seed} ${stage}`));
    this.might = growth(stage) * (0.55 + 0.45 * hard);              // health of what is in the way
    this.crowd = Math.min(260, 20 + stage * 10 * hard);           // ants in a group
    this.room = 7 + stage + 6 * this.has('party');                 // friends at a hoop
    this.time = 0;
    this.way = 0;                 // how far the garden has moved
    this.scroll = SCROLL;
    this.over = null;             // 'done' or 'lost'
    this.x = this.goalX = 0;
    this.z = this.goalZ = 0;
    this.trail = [];              // where the lead bee was: a line follows it like a snake
    this.line = false;
    this.safe = 0;                // seconds for which nothing can touch the swarm
    this.rest = 0;                // until changing shape protects again
    this.coats = 6 * this.has('shield');
    this.kills = 0;
    this.causes = {};             // how many bees each thing took on this stage
    this.shot = 0;
    this.events = [];
    this.bees = [];
    this.join((bees ?? SEASONS[season].start) + 10 * this.has('nursery'), 0, 2, true);
    this.ants = [];               // everything that walks or dives, not only ants
    this.things = [];             // blossoms, hoops, hedges, webs and buds
    this.pollen = [];
    this.strips = [];             // places about to be hit: { x, wide, t }
    this.stings = [];             // what the bosses throw
    this.guards = [];
    this.boss = null;
    this.cells = new Map();
    this.plan = [];
    this.lay();
  }
  has(id) {
    return this.perks[id] ?? 0;
  }
  next() {
    return { stage: this.stage + 1, season: this.season, bees: this.bees.length, honey: Math.min(JAR, this.honey + 25), perks: this.perks, seed: this.seed, score: this.score, fallen: this.fallen };
  }
  tell(type, data) {
    this.events.push({ type, ...data });
  }

  // ---- laying out the path ----
  put(type, where, x, more) {
    this.plan.push({ type, at: this.at + where, x, ...more });
  }
  lay() {
    const c = this.chance, boss = bossOf(this.stage);
    this.at = 26;
    const pieces = [];
    if (this.stage === 1) pieces.push('field', 'front', 'gap', 'field', 'march', 'hoop', 'front', 'gap', 'march');
    else {
      const open = Object.keys(PIECES).filter(p => FROM[p] <= this.stage);
      const kind = open.filter(p => KIND_ONES.includes(p)), mean = open.filter(p => !KIND_ONES.includes(p));
      // Something nice, then something nasty, never the same one twice in a row.
      for (let i = 0, was = ''; i < (boss ? 8 : 12); i++) {
        const from = i % 2 ? mean : kind, piece = c.pick(from.filter(p => p !== was && !pieces.slice(-2).includes(p)));
        pieces.push(was = piece);
      }
    }
    for (const p of pieces) this.at += PIECES[p](this, c) + 2;
    this.length = this.at + 6;
    this.plan.sort((a, b) => a.at - b.at);
    this.pieces = pieces;
  }
  spawn(p) {
    const z = this.way - p.at;
    if (KINDS[p.type]) {
      if (this.ants.length < MAX_ANTS) this.addAnt(p.type, p.x, z, p.wait);
    } else this.things.push({ ...p, z, most: p.hp ?? p.room, used: false });
  }
  addAnt(kind, x, z, wait = 1) {
    const hp = KINDS[kind].hp * this.might;
    this.ants.push({ kind, x, z, hp, max: hp, wait, dive: 0, slow: 0, hurt: 0, seed: this.chance.fraction() });
  }

  // ---- the swarm ----
  join(n, x, z, quiet) {
    let came = 0;
    for (; came < n && this.bees.length < MAX_BEES; came++) {
      const c = this.chance;
      this.bees.push({ x: x + c.fraction() - 0.5, z: z + c.fraction() - 0.5, id: c.fraction() });
    }
    this.score += n - came; // no more room: they bring honey instead
    if (!quiet && n) this.tell('join', { n, x, z });
    return came;
  }
  // Bee number i is gone, unless something protects it.
  lose(i, by) {
    if (this.safe > 0) return false;
    if (this.coats > 0) {
      this.coats--;
      this.safe = Math.max(this.safe, 0.12);
      this.tell('coat', { x: this.bees[i].x, z: this.bees[i].z });
      return false;
    }
    const [bee] = this.bees.splice(i, 1);
    this.fallen++;
    this.causes[by] = (this.causes[by] ?? 0) + 1;
    this.tell('fall', { x: bee.x, z: bee.z });
    if (!this.bees.length) this.end('lost');
    return true;
  }
  end(how) {
    if (this.over) return;
    this.over = how;
    if (how === 'done') this.score += this.bees.length * 2 + this.stage * 25;
    this.tell(how);
  }
  change() {
    if (this.over) return;
    this.line = !this.line;
    if (this.rest <= 0) {
      this.safe = 0.32 * (1 + this.has('slip'));
      this.rest = 1.6;
    }
    this.tell('shape', { line: this.line });
    if (this.line && this.has('ram')) {
      for (const a of this.ants) if (Math.abs(a.x - this.x) < 1.7 && a.z < this.z && a.z > this.z - 9) this.hurt(a, 12 * this.has('ram') * this.might, true);
      this.tell('ram', { x: this.x, z: this.z });
    }
  }
  get width() {
    const n = this.bees.length;
    return this.line ? (this.abreast - 1) * 0.17 + 0.25 : 0.36 * Math.sqrt(n) + 0.2;
  }
  get abreast() {
    return Math.max(1, Math.ceil(Math.sqrt(this.bees.length / 9)));
  }
  moveBees(dt) {
    const most = 14 * dt, slow = 9 * dt;
    this.goalX = Math.max(-EDGE, Math.min(EDGE, this.goalX));
    this.goalZ = Math.max(AHEAD, Math.min(NEAR, this.goalZ));
    this.x += Math.max(-most, Math.min(most, this.goalX - this.x));
    this.z += Math.max(-slow, Math.min(slow, this.goalZ - this.z));
    this.trail.unshift(this.x);
    if (this.trail.length > 80) this.trail.pop();
    const n = this.bees.length, wide = this.abreast, rows = Math.ceil(n / wide), gap = Math.min(0.32, 5.5 / rows);
    const ease = 1 - Math.exp(-dt * 13);
    // At the garden's speed, each bee of a line passes a hedge exactly where the first one did.
    const pace = Math.max(this.scroll, this.boss ? 13 : 5);
    this.bees.forEach((b, i) => {
      let x, z;
      if (this.line) {
        const back = (i / wide | 0) * gap;
        x = this.trail[Math.min(this.trail.length - 1, Math.round(back / pace * 60))] + (i % wide - (wide - 1) / 2) * 0.34;
        z = this.z - 0.8 + back;
      } else {
        const r = 0.36 * Math.sqrt(i + 0.3), a = i * 2.39996;
        x = this.x + Math.cos(a) * r;
        z = this.z + Math.sin(a) * r * 0.72;
      }
      const dx = (x - b.x) * ease, dz = (z - b.z) * ease, d = Math.hypot(dx, dz), far = 24 * dt;
      const k = d > far ? far / d : 1;
      b.x += dx * k;
      b.z += dz * k;
    });
  }

  // ---- everything else ----
  // Steps of 1/60 s: the trail counts them.
  step(dt = 1 / 60) {
    if (this.over) return;
    this.time += dt;
    this.safe -= dt;
    this.rest -= dt;
    const goal = this.boss ? 0 : SCROLL;
    this.scroll += Math.max(-4 * dt, Math.min(4 * dt, goal - this.scroll));
    this.way += this.scroll * dt;
    while (this.plan.length && this.plan[0].at < this.way + VIEW) this.spawn(this.plan.shift());
    this.moveBees(dt);
    this.moveAnts(dt);
    this.moveThings(dt);
    if (this.over) return;
    this.moveBoss(dt);
    this.moveStrips(dt);
    if (this.over) return;
    this.moveGuards(dt);
    this.shoot(dt);
    if (!this.boss && !this.over && this.way > this.length) {
      const boss = bossOf(this.stage);
      if (boss) this.callBoss(boss);
      else this.end('done');
    }
  }
  moveAnts(dt) {
    const { cells } = this;
    cells.clear();
    let left = this.x, n = this.width;
    for (const a of this.ants) {
      const k = KINDS[a.kind];
      a.hurt -= dt;
      a.slow -= dt;
      if (a.kind === 'wasp') this.moveWasp(a, dt);
      else {
        a.z += (this.scroll + k.speed * (this.boss ? 2.4 : 1)) * dt * (a.slow > 0 ? 0.6 : 1);
        // Ants turn towards the swarm once they are close.
        if (a.kind === 'ant' && a.z > -9 && a.z < this.z) a.x += Math.max(-1, Math.min(1, left - a.x)) * 1.1 * dt;
      }
      const key = Math.round(a.x) * 1000 + Math.round(a.z);
      const list = cells.get(key);
      if (list) list.push(a);
      else cells.set(key, [a]);
    }
    if (this.safe > 0) return this.sweep();
    for (const a of this.ants) {
      const k = KINDS[a.kind];
      if (a.hp <= 0 || a.z < this.z - n - 3 || a.z > this.z + 8) continue;
      a.bites ??= k.bites;
      for (let i = this.bees.length - 1; i >= 0 && a.bites > 0; i--) {
        const b = this.bees[i], reach = k.size + BEE;
        if ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 > reach * reach) continue;
        a.bites--;
        this.lose(i, a.kind);
        if (this.over) return;
        // An ant falls with its bee. Bigger ones are full after a while.
        if (a.kind === 'ant') this.hurt(a, 1e9, false);
        if (this.safe > 0) break;
      }
      if (this.safe > 0) break;
    }
    this.sweep();
  }
  moveWasp(a, dt) {
    if (a.dive) {
      a.z += 17 * dt;
      return;
    }
    const stop = -11 - a.seed * 3;
    if (a.z < stop) {
      a.z = Math.min(stop, a.z + 11 * dt);
      return;
    }
    a.wait -= dt;
    if (a.wait > 0.65) a.x += Math.max(-4 * dt, Math.min(4 * dt, this.x - a.x));
    else a.aim = true; // stays where it is, so there is time to move
    if (a.wait <= 0) a.dive = 1;
  }
  sweep() {
    this.ants = this.ants.filter(a => {
      if (a.hp <= 0) return false;
      if (a.z < 9) return true;
      const eats = KINDS[a.kind].eats * SEASONS[this.season].eats;
      if (eats) {
        this.honey -= eats;
        this.tell('raid', { x: a.x, n: eats });
      }
      return false;
    });
    if (this.honey <= 0) {
      this.honey = 0;
      this.end('lost');
    }
  }
  hurt(a, power, byPollen) {
    if (a.hp <= 0) return;
    a.hp -= power;
    a.hurt = 0.09;
    if (this.has('glue') && a.kind !== 'wasp') a.slow = 1.2;
    if (a.hp > 0) return;
    this.kills++;
    this.score += a.kind === 'ant' ? 1 : a.kind === 'snail' ? 20 : 5;
    this.tell('squash', { x: a.x, z: a.z, kind: a.kind });
    if (byPollen && this.has('pop') && a.kind) {
      const r = 0.8 + 0.25 * this.has('pop');
      for (const o of this.ants) if (o.hp > 0 && Math.abs(o.x - a.x) < r && Math.abs(o.z - a.z) < r) {
        o.hp -= 0.45 * this.has('pop') * this.might ** 0.5; // does not set off another burst
        if (o.hp <= 0) {
          this.kills++;
          this.score++;
          this.tell('squash', { x: o.x, z: o.z, kind: o.kind });
        }
      }
    }
  }
  moveThings(dt) {
    const pull = 1.3 * this.has('nose'), W = this.width;
    for (const t of this.things) {
      const before = t.z;
      t.z += (this.scroll + (t.drift ?? 0)) * dt;
      if (t.used || t.z < this.z - W - 7 || t.z > this.z + 9) continue;
      if (t.type === 'blossom') {
        const reach = BEE + 0.42;
        if (pull) {
          const dx = this.x - t.x, dz = this.z - t.z, d = Math.hypot(dx, dz);
          if (d < W + 1 + pull) { t.x += dx / d * 7 * dt; t.z += dz / d * 7 * dt; }
        }
        if (this.bees.some(b => Math.abs(b.x - t.x) < reach && Math.abs(b.z - t.z) < reach)) {
          t.used = true;
          this.score++;
          this.honey = Math.min(JAR, this.honey + 0.5);
          this.join(1, t.x, t.z);
        }
      } else if (t.type === 'hoop') {
        // Counts each bee as the hoop passes it.
        let n = 0;
        for (const b of this.bees) if (b.z > before && b.z <= t.z && Math.abs(b.x - t.x) < 1.15 && !b['in']?.has(t)) {
          (b['in'] ??= new WeakSet()).add(t);
          n++;
        }
        n = Math.min(n, t.room);
        if (n) {
          t.room -= n;
          this.join(n, t.x, t.z);
          if (!t.room) {
            t.used = true;
            this.score += 10;
            this.tell('full', { x: t.x, z: t.z });
          }
        }
      } else if (t.type === 'hedge') {
        // Some always get over it.
        if (t.z > this.z - W - 1) t.catch ??= Math.ceil(this.bees.length * 0.3) + 1;
        if (t.catch > 0) this.touch(t, b => Math.abs(b.z - t.z) < 0.5 && !t.gaps.some(([x, half]) => Math.abs(b.x - x) < half), () => --t.catch <= 0);
      } else if (t.type === 'web') {
        this.touch(t, b => Math.abs(b.z - t.z) < 0.25 && Math.abs(b.x - t.x) < 1.9, () => --t.room <= 0);
        if (t.room <= 0) t.used = true;
      } else if (t.type === 'bud') this.touch(t, b => (b.x - t.x) ** 2 + (b.z - t.z) ** 2 < 0.8, () => (t.took = (t.took ?? 0) + 1) >= 5);
      if (this.over) return;
    }
    this.things = this.things.filter(t => !(t.used && t.type !== 'hoop') && t.z < 11);
  }
  touch(t, inside, enough) {
    for (let i = this.bees.length - 1; i >= 0; i--) {
      if (this.safe > 0 || (t.type === 'bud' && t.took >= 5)) return;
      if (!inside(this.bees[i])) continue;
      this.lose(i, t.type);
      if (this.over || enough?.()) return;
    }
  }
  moveGuards(dt) {
    const n = this.has('guard') * 2, r = this.width + 1.1;
    this.guards = Array.from({ length: n }, (_, i) => {
      const a = this.time * 2.6 + i * Math.PI * 2 / n;
      return { x: this.x + Math.cos(a) * r, z: this.z + Math.sin(a) * r * 0.8 };
    });
    let hit = false;
    for (const g of this.guards) for (const a of this.near(g.x, g.z)) if (a.hp > 0 && Math.hypot(a.x - g.x, a.z - g.z) < 1) {
      this.hurt(a, 14 * this.might * dt * 6);
      hit = true;
    }
    if (hit) this.sweep();
  }
  *near(x, z) {
    const cx = Math.round(x), cz = Math.round(z);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const list = this.cells.get((cx + i) * 1000 + cz + j);
      if (list) yield* list;
    }
  }

  // ---- pollen ----
  get power() {
    return 1 + 0.25 * this.has('sting');
  }
  get rate() {
    return 1.7 * (1 + 0.2 * this.has('quick'));
  }
  shoot(dt) {
    const n = this.bees.length, wanted = n * this.rate * (this.line ? 0.9 : 1.3), // a cloud leaves everyone room to shoot
       each = Math.min(wanted, 110);
    this.shot += each * dt;
    while (this.shot >= 1) {
      this.shot--;
      const b = this.bees[this.chance.upTo(n)];
      const p = { x: b.x, z: b.z - 0.3, vx: 0, power: this.power * wanted / each, through: this.line ? 2 + 3 * this.has('pierce') : 0, line: this.line, hit: null };
      // A line's pollen starts at its head, or the tail would shoot through things already behind the head.
      if (this.line) p.z = Math.min(p.z, this.z - 0.6);
      else if (this.has('fan') && Math.abs(b.x - this.x) > this.width * 0.55) p.vx = Math.sign(b.x - this.x) * 9;
      p.end = p.z - RANGE;
      this.pollen.push(p);
    }
    const wide = 0.12 + 0.08 * this.has('big');
    for (const p of this.pollen) {
      const was = p.z;
      p.z -= 30 * dt;
      p.x += p.vx * dt;
      if (p.z < p.end || Math.abs(p.x) > 10) p.power = 0;
      else this.hit(p, was, wide);
    }
    this.pollen = this.pollen.filter(p => p.power > 0);
    this.sweep();
    if (this.boss?.hp <= 0) this.endBoss();
  }
  hit(p, was, wide) {
    for (const a of this.near(p.x, p.z)) {
      const k = KINDS[a.kind], r = k.size + wide;
      if (a.hp <= 0 || (p.x - a.x) ** 2 + (p.z - a.z) ** 2 > r * r || p.hit?.includes(a)) continue;
      const blunt = k.armour && !p.line;
      this.hurt(a, p.power * (blunt ? k.armour : 1), true);
      if (blunt) this.tell('clink', { x: p.x, z: p.z });
      if (p.through-- <= 0) return void (p.power = 0);
      (p.hit ??= []).push(a);
    }
    for (const t of this.things) {
      if (t.used || t.z < p.z - 0.4 || t.z > was + 0.4) continue;
      if (t.type === 'hedge') {
        // Hedges stop pollen, but not in the gap.
        if (!t.gaps.some(([x, half]) => Math.abs(p.x - x) < half)) return void (p.power = 0);
      } else if (t.hp > 0 && Math.abs(p.x - t.x) < (t.type === 'web' ? 1.9 : 0.8) + wide) {
        t.hp -= p.power;
        t.hurt = this.time;
        p.power = 0;
        if (t.hp <= 0) {
          t.used = true;
          this.tell('open', { x: t.x, z: t.z, what: t.type });
          if (t.gift) this.join(t.gift, t.x, t.z);
        }
        return;
      }
    }
    const b = this.boss;
    if (b && b.in && Math.abs(p.x - b.x) < b.size && Math.abs(p.z - b.z) < 0.9) {
      b.hp -= p.power * (b.open > 0 ? 2 : 1);
      b.hurt = 0.09;
      p.power = 0;
    }
  }

  // ---- bosses ----
  callBoss(kind) {
    const lap = Math.floor((this.stage - 1) / 9);
    const hp = kind.hp * (0.5 + 0.5 * SEASONS[this.season].hard) * 6 ** lap;
    this.boss = { ...kind, hp, max: hp, x: 0, z: -34, in: false, wait: 1.5, turn: 0, open: 0, hurt: 0, act: '', gift: 6, goal: 0 };
    this.tell('boss', { name: kind.name });
  }
  endBoss() {
    this.score += 100 * partOf(this.stage) + 100;
    this.strips = [];
    this.stings = [];
    this.tell('bossdown', { x: this.boss.x, z: this.boss.z, id: this.boss.id });
    this.end('done');
  }
  strip(x, wide, t, more) {
    this.strips.push({ x, wide, t, most: t, ...more });
  }
  moveBoss(dt) {
    const b = this.boss, c = this.chance;
    if (!b) return;
    b.hurt -= dt;
    b.open -= dt;
    if (!b.in) {
      b.z += 13 * dt;
      if (b.z >= -14) { b.z = -14; b.in = true; }
      return;
    }
    // Help comes by during the fight.
    b.gift -= dt;
    if (b.gift <= 0) {
      b.gift = 8;
      this.things.push({ type: 'hoop', x: c.between(-4, 4), z: -26, room: this.room + 3, most: this.room + 3, drift: 4.5, used: false });
      for (let i = 0; i < 5; i++) this.things.push({ type: 'blossom', x: c.between(-5, 5), z: -30 - i, drift: 4.5, used: false });
    }
    b.wait -= dt;
    const hurry = 1 - 0.3 * (1 - b.hp / b.max);
    if (b.id === 'toad') {
      b.x += (b.goal - b.x) * Math.min(1, dt * 2.5);
      if (b.wait > 0) return;
      if (b.turn++ % 3 < 2) {
        // Its tongue: straight down the path, at where the swarm is.
        b.act = 'tongue';
        b.goal = Math.max(-4, Math.min(4, this.x));
        this.strip(this.x, 1.25, 0.95, { by: 'tongue' });
        b.wait = 1.9 * hurry;
      } else {
        // Out of breath: twice the harm, while ants come.
        b.act = 'rest';
        b.open = 2.2;
        for (let i = 0; i < 10 + this.stage * 2; i++) this.addAnt('ant', (i % 10 - 4.5) * 1.1, -22 - (i / 10 | 0));
        b.wait = 2.6 * hurry;
      }
    } else if (b.id === 'hornet') {
      b.x += Math.max(-5 * dt, Math.min(5 * dt, b.goal - b.x));
      if (b.wait > 0) return;
      const what = b.turn++ % 3;
      b.goal = c.between(-4, 4);
      if (what < 2) {
        // A row of stings with one way through.
        b.act = 'row';
        const gap = Math.max(-5, Math.min(5, this.x + c.between(-3, 3)));
        for (let x = -7; x <= 7; x += 0.7) if (Math.abs(x - gap) > 1.3) this.stings.push({ x, z: b.z + 1, vx: 0, vz: 8.5 });
        b.wait = 1.9 * hurry;
      } else {
        b.act = 'dive';
        b.open = 1.6;
        for (let i = -1; i < 2; i++) this.strip(this.x + i * 3.6, 1, 1.1 + Math.abs(i) * 0.4, { by: 'dive' });
        if (this.ants.length < 60) for (let i = 0; i < 2; i++) this.addAnt('wasp', c.between(-5, 5), -26, 1.5 + i * 0.7);
        b.wait = 2.8 * hurry;
      }
    } else {
      // The mower takes two thirds of the lawn at a time. The rest is safe.
      if (b.act === 'run') {
        b.z += 24 * dt;
        if (b.z > 14) { b.z = -30; b.act = 'back'; }
        return;
      }
      if (b.act === 'back') {
        b.z = Math.min(-14, b.z + 13 * dt);
        if (b.z === -14) { b.act = 'rest'; b.open = 2.4; b.wait = 2.4 * hurry; }
        return;
      }
      b.x += Math.max(-6 * dt, Math.min(6 * dt, b.goal - b.x));
      if (b.wait > 0) return;
      if (b.act === 'ready') { b.act = 'run'; return; }
      if (b.turn++ % 2) {
        b.act = 'ready';
        b.goal = Math.sign(this.x || 1) * 2.7;
        this.strip(b.goal, 3.9, 1.8, { by: 'mower' });
        b.wait = 1.3;
      } else {
        // Clippings fly out in a fan.
        b.act = 'spit';
        const n = 7;
        for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2 + (r % 2) * 0.5) * 0.17;
          this.stings.push({ x: b.x, z: b.z + 1 - r * 3.2, vx: Math.sin(a) * 8, vz: Math.cos(a) * 8 });
        }
        b.goal = c.between(-3, 3);
        b.wait = 2.6 * hurry;
      }
    }
  }
  moveStrips(dt) {
    for (const s of this.strips) {
      s.t -= dt;
      if (s.t > 0 || s.done) continue;
      s.done = true;
      this.tell('lash', { x: s.x, wide: s.wide, by: s.by });
      // Never the whole swarm at once.
      let most = Math.ceil(this.bees.length * 0.4) + 1;
      for (let i = this.bees.length - 1; i >= 0 && most > 0 && this.safe <= 0; i--) if (Math.abs(this.bees[i].x - s.x) < s.wide) {
        most--;
        this.lose(i, s.by);
        if (this.over) return;
      }
    }
    this.strips = this.strips.filter(s => s.t > -0.25);
    for (const s of this.stings) {
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      if (this.safe > 0) continue;
      const i = this.bees.findIndex(b => (b.x - s.x) ** 2 + (b.z - s.z) ** 2 < 0.2);
      if (i < 0) continue;
      s.z = 99;
      this.lose(i, 'sting');
      if (this.over) return;
    }
    this.stings = this.stings.filter(s => s.z < 10);
  }
  get progress() {
    return Math.min(1, this.way / this.length);
  }
}

// Plays a flight: behind the title, and in the check. It weighs places to be for the next moments, in both shapes.
class Pilot {
  constructor(flight, slow = 0.25) {
    this.flight = flight;
    this.slow = slow;
    this.wait = 0;
  }
  value(x, line) {
    const f = this.flight, n = f.bees.length;
    const W = line ? (f.abreast - 1) * 0.17 + 0.25 : 0.36 * Math.sqrt(n) + 0.2;
    const share = (at, half) => Math.max(0, Math.min(1, (Math.min(x + W, at + half) - Math.max(x - W, at - half)) / (2 * W)));
    let good = -Math.abs(x - f.x) * 0.12 - (line === f.line ? 0 : 0.6);
    const soon = (z, speed, far = 1.7) => {
      const t = (f.z - z) / Math.max(1, speed);
      return t > -0.45 && t < far && t > Math.abs(x - f.x) / 13 - 0.1 ? 1 : 0;
    };
    for (const t of f.things) {
      if (t.used || !soon(t.z, f.scroll + (t.drift ?? 0), t.type === 'hedge' ? 2.3 : 1.7)) continue;
      if (t.type === 'blossom') good += Math.abs(t.x - x) < W + 0.5 ? 1 : 0;
      else if (t.type === 'hoop') good += Math.min(t.room, n * share(t.x, 1.1));
      else if (t.type === 'hedge') {
        // One at a time: the next one waits until the head is through this one.
        if (t !== this.hedge) continue;
        good -= 1.5 * n * (1 - t.gaps.reduce((sum, [gx, half]) => sum + share(gx, half - 0.15), 0));
      }
      else if (t.type === 'web') good -= Math.min(6, n * share(t.x, 2));
      else good -= Math.min(5, n * share(t.x, 0.8));
    }
    for (const s of f.strips) good -= n * 0.8 * share(s.x, s.wide + 0.2);
    for (const s of f.stings) if (soon(s.z, s.vz)) good -= Math.abs(s.x + s.vx * Math.max(0, (f.z - s.z) / s.vz) - x) < W + 0.3 ? 1 : 0;
    let ants = 0, met = 0;
    for (const a of f.ants) {
      if (a.z > f.z + 1 || a.z < f.z - 20) continue;
      if (a.kind === 'wasp') { if (a.aim) good -= 5 * share(a.x, 0.9); continue; }
      const inside = Math.abs(a.x - x) < W;
      if (a.kind === 'ant') { ants++; if (inside) met += a.z > f.z - 14 ? 1.5 : 0.6; }
      else good += inside ? (line ? 3 : 0.4) - (a.z > f.z - 3 ? 5 : 0) : 0;
    }
    if (ants) good += met / ants * Math.min(14, ants) * (line ? 1 : 1.3);
    if (f.boss?.in) good += 5 * share(f.boss.x, f.boss.size) * (f.boss.open > 0 ? 2 : 1);
    return good;
  }
  step(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = this.slow;
    const f = this.flight;
    let best = -1e9, x = 0, line = f.line;
    this.hedge = f.things.find(t => t.type === 'hedge' && t.z < f.z - 0.2);
    // No opening up while the tail is still in a gap.
    const tail = f.things.some(t => t.type === 'hedge' && t.z >= f.z - 1.5 && t.z < f.z + 6);
    for (const shape of tail ? [f.line] : [true, false]) for (let at = -EDGE; at <= EDGE; at += 0.5) {
      const v = this.value(at, shape);
      if (v > best) { best = v; x = at; line = shape; }
    }
    // Between grid points: right at the middle of a gap or hoop.
    for (const t of f.things) for (const at of t.type === 'hoop' ? [t.x] : t.gaps?.map(g => g[0]) ?? []) if (Math.abs(at - x) < 0.5 && line) x = at;
    f.goalX = x;
    f.goalZ = 1;
    if (line !== f.line) f.change();
  }
}
