// Crabwise: the rules. Nothing here draws or makes a sound; it reports what happened through `events`.
//
// Axes: x runs across the causeway. z runs along it: the crew stands at z = 0, crabs come from
// negative z, and whatever gets past the crew (positive z) reaches the town.

// ---------------------------------------------------------------- balance

const ROAD = 7; // half the width of the causeway
const SPAWN_Z = -72;
const TOWN_Z = 8;
const SCROLL = 8; // walking speed, metres per second
const CREW_MAX = 60;
const WAVE_TIME = 24;
const BOSS_EVERY = 5;

const CREW = {
  hand: { name: 'Deckhand', plural: 'Deckhands', hp: 1, dmg: 1, rate: 2.2, range: 44, note: 'Quick, straight shots' },
  harpooner: {
    name: 'Harpooner',
    plural: 'Harpooners',
    hp: 1,
    dmg: 3.4,
    rate: 0.85,
    range: 56,
    pierce: 4,
    note: 'Goes through shells and crowds',
  },
  stoker: {
    name: 'Stoker',
    plural: 'Stokers',
    hp: 4,
    dmg: 0.8,
    rate: 5,
    range: 11,
    note: 'Tough. Scalds everything close',
  },
  gunner: {
    name: 'Gunner',
    plural: 'Gunners',
    hp: 2,
    dmg: 7,
    rate: 0.5,
    range: 48,
    radius: 2.6,
    note: 'Lobs shells into the thick of it',
  },
};
const RANKS = ['stoker', 'hand', 'harpooner', 'gunner']; // front row to back row

const FOES = {
  crab: { hp: 2, speed: 9, bite: 1, cost: 1, r: 0.55, from: 1, weight: 10 },
  ghost: { hp: 1.6, speed: 15, bite: 1, cost: 1.3, r: 0.5, from: 2, weight: 4 },
  hermit: { hp: 16, speed: 7.5, bite: 3, cost: 6, r: 0.9, from: 3, weight: 3, shell: 0.5 },
  urchin: { hp: 9, speed: 10, bite: 2, cost: 4, r: 0.75, from: 4, weight: 2, burst: 3.6 },
  lobster: { hp: 13, speed: 8, bite: 2, cost: 6, r: 0.85, from: 6, weight: 2, holdZ: -27 },
};

const BOSSES = [
  { kind: 'king', name: 'Old Pincer', moves: ['slam', 'slam', 'brood'] },
  { kind: 'queen', name: 'The Tenant', moves: ['shut', 'brood', 'slam'] },
  { kind: 'lobster', name: 'Red Admiral', moves: ['volley', 'slam', 'volley', 'brood'] },
];

// Chosen when the crew gains a level. `max` is how many times each can be taken.
const UPGRADES = {
  powder: { name: 'Dry powder', text: '+15% damage for everyone', max: 99 },
  drill: { name: 'Gun drill', text: '+12% rate of fire for everyone', max: 8 },
  buckshot: { name: 'Buckshot', text: '+12% chance for a Deckhand to fire three shots', max: 5, needs: 'hand' },
  barbs: { name: 'Long barbs', text: 'Harpoons go through 3 more, +25% damage', max: 5, needs: 'harpooner' },
  boiler: { name: 'Bigger boiler', text: 'Steam reaches 2 m further, +30% damage', max: 5, needs: 'stoker' },
  casing: { name: 'Thick casings', text: 'Shells burst 20% wider, +25% damage', max: 5, needs: 'gunner' },
  keen: { name: 'Keen eyes', text: '+8% chance to deal triple damage', max: 6 },
  oilskins: { name: 'Waxed oilskins', text: '+10% chance to shrug off a bite', max: 5 },
  rope: { name: 'Safety line', text: '+8% chance to haul a lost hand back', max: 5 },
  brass: { name: 'Polished brass', text: 'Foghorn charges 25% faster and hits harder', max: 5 },
  recruit: { name: 'Shore leave ends', text: '6 Deckhands join now', max: 99 },
  sandbags: { name: 'Sandbags', text: 'Mend 30 of the town’s wall', max: 99 },
};

// Bought with pearls between runs.
const HARBOUR = {
  muster: { name: 'Muster roll', text: 'Start with 1 more Deckhand', max: 6, cost: 12 },
  armoury: { name: 'Armoury', text: '+5% damage', max: 10, cost: 15 },
  wall: { name: 'Sea wall', text: 'Town starts with 15 more', max: 6, cost: 10 },
  horn: { name: 'Horn house', text: 'Foghorn starts 20% charged', max: 5, cost: 10 },
  divers: { name: 'Pearl divers', text: '+20% pearls', max: 5, cost: 20 },
};
const harbourCost = (id, level) => Math.round(HARBOUR[id].cost * Math.pow(1.55, level));

const foeHp = wave => Math.pow(1.2, wave - 1);
const waveBudget = wave => 12 + 10 * wave;
const levelCost = level => Math.round(16 * Math.pow(1.24, level));
const bossHp = wave => 900 * Math.pow(1.22, wave - BOSS_EVERY);

// ---------------------------------------------------------------- helpers

function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Foes are sorted into cells every step, so each shot only checks the ones near it.
const CELL = 1.6;
const COLS = 12;
const ROWS = 54;
const cellCol = x => clamp(Math.floor((x + 9.6) / CELL), 0, COLS - 1);
const cellRow = z => clamp(Math.floor((z + 74) / CELL), 0, ROWS - 1);

// ---------------------------------------------------------------- the run

class Run {
  constructor({ seed = Date.now(), harbour = {} } = {}) {
    this.random = makeRandom(seed);
    this.harbour = harbour;
    this.events = [];
    this.time = 0;
    this.distance = 0;
    this.kills = 0;
    this.lost = 0;
    this.pearls = 0;
    this.over = null; // 'crew' or 'town' once the run has ended

    this.x = 0;
    this.steer = 0; // -1, 0 or 1 from the keyboard
    this.aimX = null; // where a drag wants the crew to go
    this.crew = [];
    this.half = 0.4;

    this.foes = [];
    this.shots = [];
    this.shells = [];
    this.hazards = [];
    this.gates = [];
    this.wrecks = [];
    this.boss = null;
    this.cells = Array.from({ length: COLS * ROWS }, () => []);

    this.level = 0;
    this.xp = 0;
    this.choices = null; // upgrade ids on offer; the run waits until one is taken
    this.ups = {};
    this.drilled = 0; // recruits who arrived when the crew was already full
    this.bonus = { dmg: 1, rate: 1 }; // from gates
    this.rush = 0; // seconds of double fire left

    this.townMax = 100 + 15 * (harbour.wall || 0);
    this.town = this.townMax;
    this.horn = Math.min(100, 20 * (harbour.horn || 0));

    this.wave = 0;
    this.waveTime = 0;
    this.queue = [];
    this.nextId = 1;

    this.recruit('hand', 4 + (harbour.muster || 0));
    this.startWave();
  }

  emit(type, data) {
    this.events.push({ type, ...data });
  }
  rank(id) {
    return this.ups[id] || 0;
  }
  between(lo, hi) {
    return lo + this.random() * (hi - lo);
  }
  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  // ---- strength

  damage(type) {
    let d = CREW[type].dmg * (1 + 0.15 * this.rank('powder')) * this.bonus.dmg;
    d *= (1 + 0.05 * (this.harbour.armoury || 0)) * (1 + 0.02 * this.drilled);
    if (type === 'harpooner') d *= 1 + 0.25 * this.rank('barbs');
    if (type === 'stoker') d *= 1 + 0.3 * this.rank('boiler');
    if (type === 'gunner') d *= 1 + 0.25 * this.rank('casing');
    return d;
  }
  fireRate(type) {
    return CREW[type].rate * (1 + 0.12 * this.rank('drill')) * this.bonus.rate * (this.rush > 0 ? 2 : 1);
  }
  firepower() {
    return this.crew.reduce((sum, c) => sum + this.damage(c.type) * this.fireRate(c.type), 0);
  }
  count(type) {
    return this.crew.reduce((n, c) => n + (c.type === type), 0);
  }

  // ---- crew

  recruit(type, n) {
    for (let i = 0; i < n; i++) {
      if (this.crew.length >= CREW_MAX) {
        this.drilled++;
        continue;
      }
      this.crew.push({
        id: this.nextId++,
        type,
        hp: CREW[type].hp,
        x: this.x + this.between(-1, 1),
        z: 6,
        cd: this.random() / CREW[type].rate,
        tx: 0,
        tz: 0,
        fired: 9,
        dead: false,
      });
    }
    this.formUp();
  }
  formUp() {
    this.crew.sort((a, b) => RANKS.indexOf(a.type) - RANKS.indexOf(b.type) || a.id - b.id);
    const n = this.crew.length;
    const cols = clamp(Math.ceil(Math.sqrt(n * 1.7)), 1, 10);
    const gap = 0.78;
    this.crew.forEach((c, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      c.tx = ((i % cols) - (inRow - 1) / 2) * gap + (row % 2 ? 0.12 : -0.12);
      c.tz = row * 0.85;
    });
    this.half = ((Math.min(cols, n) - 1) * gap) / 2 + 0.4;
  }
  hurt(c, amount) {
    if (c.dead) return;
    if (this.random() < 0.1 * this.rank('oilskins')) return;
    c.hp -= amount;
    if (c.hp > 0) return;
    if (this.random() < 0.08 * this.rank('rope')) {
      c.hp = CREW[c.type].hp;
      return;
    }
    c.dead = true;
    this.lost++;
    this.emit('lost', { x: c.x, z: c.z, unit: c.type });
  }
  buryLost() {
    if (!this.crew.some(c => c.dead)) return;
    this.crew = this.crew.filter(c => !c.dead);
    if (this.crew.length) this.formUp();
    else this.finish('crew');
  }
  finish(why) {
    if (this.over) return;
    this.over = why;
    this.emit('over', { why });
  }

  // ---- waves

  get bossWave() {
    return this.wave % BOSS_EVERY === 0;
  }
  startWave() {
    this.wave++;
    this.waveTime = 0;
    this.queue = [];
    if (this.bossWave) {
      this.plan(5, () => this.spawnBoss());
      this.fillWave(waveBudget(this.wave) * 0.35, 1, 18);
      this.plan(1, () => this.spawnGates());
      this.plan(20, () => this.spawnGates());
    } else {
      this.fillWave(waveBudget(this.wave), 0, WAVE_TIME - 3);
      this.plan(this.wave === 1 ? 0 : 2, () => this.spawnGates());
      this.plan(13, () => this.spawnGates());
      if (this.wave > 1) this.plan(this.between(6, 9), () => this.spawnWreck());
      if (this.wave > 6) this.plan(this.between(17, 20), () => this.spawnWreck());
    }
    this.queue.sort((a, b) => a.at - b.at);
    this.emit('wave', { wave: this.wave, boss: this.bossWave });
  }
  plan(at, run) {
    this.queue.push({ at, run });
  }

  // Spends a budget on groups of foes, each arriving in some shape.
  fillWave(budget, start, end) {
    const open = Object.keys(FOES).filter(k => FOES[k].from <= this.wave);
    const total = open.reduce((n, k) => n + FOES[k].weight, 0);
    const groups = [];
    while (budget > 0) {
      let roll = this.random() * total;
      const type = open.find(k => (roll -= FOES[k].weight) < 0) || 'crab';
      const size = clamp(this.between(8, 14 + this.wave * 1.5), 1, budget);
      const n = Math.max(1, Math.round(size / FOES[type].cost));
      groups.push({ type, n });
      budget -= n * FOES[type].cost;
    }
    groups.forEach((g, i) => {
      const at = start + ((end - start) * (i + this.random() * 0.5)) / groups.length;
      this.plan(at, () => this.spawnGroup(g.type, g.n));
    });
  }
  spawnGroup(type, n) {
    const shape = n < 4 ? 'line' : this.pick(['swarm', 'swarm', 'column', 'wedge', 'flanks']);
    const cx = this.between(-ROAD + 2, ROAD - 2);
    for (let i = 0; i < n; i++) {
      let x = cx;
      let z = 0;
      if (shape === 'line') x = n === 1 ? cx : -ROAD + 1.5 + ((2 * ROAD - 3) * i) / (n - 1);
      if (shape === 'swarm') {
        x += this.between(-3.4, 3.4);
        z = this.between(0, n * 0.35);
      }
      if (shape === 'column') {
        x += ((i % 3) - 1) * 1.2;
        z = Math.floor(i / 3) * 1.4;
      }
      if (shape === 'wedge') {
        const row = Math.floor(Math.sqrt(i));
        x += (i - row * row - row) * 1.05;
        z = row * 1.2;
      }
      if (shape === 'flanks') {
        x = (i % 2 ? 1 : -1) * this.between(ROAD - 2.6, ROAD - 0.6);
        z = i * 0.6;
      }
      this.spawnFoe(type, x, SPAWN_Z - z);
    }
  }
  spawnFoe(type, x, z) {
    if (this.foes.length >= 480) return;
    const def = FOES[type];
    const hp = def.hp * foeHp(this.wave);
    x = clamp(x, -ROAD + 0.6, ROAD - 0.6);
    this.foes.push({
      id: this.nextId++,
      type,
      x,
      z,
      lane: x,
      hp,
      maxHp: hp,
      r: def.r,
      speed: def.speed * this.between(0.92, 1.1),
      biteCd: 0,
      stun: 0,
      hit: 9,
      spit: this.between(0.5, 2),
      spits: 0,
      dead: false,
    });
  }

  // ---- gates: two offers side by side. Shooting one improves it.

  spawnGates() {
    if (this.gates.length) return;
    const step = Math.max(4, this.firepower() * 0.85);
    const left = this.makeOffer(null);
    const right = this.makeOffer(left);
    const pair = this.random() < 0.5 ? [left, right] : [right, left];
    for (const offer of pair) Object.assign(offer, { charge: 0, step });
    this.gates.push({ id: this.nextId++, z: -62, offers: pair });
  }
  makeOffer(other) {
    const w = this.wave;
    if (!other) {
      const kinds = ['hand', 'hand'];
      if (w > 1) kinds.push('harpooner', 'stoker');
      if (w > 3) kinds.push('gunner', 'harpooner', 'stoker');
      const unit = w === 1 ? 'hand' : this.pick(kinds);
      return this.crewOffer(unit);
    }
    const roll = this.random();
    if (w > 2 && roll < 0.25)
      return { kind: 'crew', unit: 'hand', value: -this.pick([3, 4, 5, 6]), max: 14, trap: true };
    if (roll < 0.4 && this.town < this.townMax * 0.8) return { kind: 'town', value: 10, grow: 2, max: 40 };
    if (w > 1 && roll < 0.55) return { kind: 'dmg', value: 5, max: 14 };
    if (w > 1 && roll < 0.7) return { kind: 'rate', value: 4, max: 12 };
    if (w > 1 && roll < 0.8) return { kind: 'rush', value: 8, max: 20 };
    const units = w === 1 ? ['harpooner', 'stoker'] : RANKS;
    return this.crewOffer(this.pick(units.filter(u => u !== other.unit)));
  }
  crewOffer(unit) {
    const base = { hand: 3, harpooner: 2, stoker: 2, gunner: 1 }[unit];
    const value = base + Math.floor(this.wave / 6);
    return { kind: 'crew', unit, value, max: value * 2 + 1, grow: unit === 'hand' ? 1 : 0.5 };
  }
  chargeGate(offer, dmg) {
    if (offer.value >= offer.max) return;
    offer.charge += dmg * (offer.grow || 1);
    while (offer.charge >= offer.step && offer.value < offer.max) {
      offer.charge -= offer.step;
      offer.value++;
      if (offer.value === 0) offer.value = 1;
      this.emit('charge', { value: offer.value });
    }
  }
  takeGate(gate) {
    const side = this.x < 0 ? 0 : 1;
    const o = gate.offers[side];
    if (o.kind === 'crew' && o.value > 0) this.recruit(o.unit, o.value);
    if (o.kind === 'crew' && o.value < 0) {
      // A bad gate never takes the last hand.
      const leaving = this.crew.slice(1).slice(o.value);
      for (const c of leaving) {
        c.dead = true;
        this.lost++;
        this.emit('lost', { x: c.x, z: c.z, unit: c.type });
      }
      this.buryLost();
    }
    if (o.kind === 'dmg') this.bonus.dmg *= 1 + o.value / 100;
    if (o.kind === 'rate') this.bonus.rate *= 1 + o.value / 100;
    if (o.kind === 'rush') this.rush = Math.max(this.rush, o.value);
    if (o.kind === 'town') this.mend(o.value);
    this.emit('gate', { offer: { ...o }, side });
  }
  mend(n) {
    this.town = Math.min(this.townMax, this.town + n);
  }

  // ---- wrecks: break them for what is inside, or walk around

  spawnWreck() {
    const hp = Math.max(18, this.firepower() * 2.1);
    const loot = this.pick(['pearls', 'pearls', 'crew', 'rush', 'horn']);
    this.wrecks.push({
      id: this.nextId++,
      x: this.between(-ROAD + 2, ROAD - 2),
      z: SPAWN_Z,
      r: 1.5,
      hp,
      maxHp: hp,
      loot,
      hit: 9,
    });
  }
  openWreck(w) {
    w.dead = true;
    if (w.loot === 'pearls') this.addPearls(3 + Math.floor(this.wave / 3));
    if (w.loot === 'crew') this.recruit('hand', 3 + Math.floor(this.wave / 5));
    if (w.loot === 'rush') this.rush = Math.max(this.rush, 8);
    if (w.loot === 'horn') this.horn = Math.min(100, this.horn + 50);
    this.emit('wreck', { x: w.x, z: w.z, loot: w.loot });
  }
  addPearls(n) {
    this.pearls += n * (1 + 0.2 * (this.harbour.divers || 0));
  }

  // ---- bosses

  spawnBoss() {
    const index = this.wave / BOSS_EVERY - 1;
    const def = BOSSES[index % BOSSES.length];
    const hp = bossHp(this.wave);
    this.boss = {
      ...def,
      hp,
      maxHp: hp,
      x: 0,
      z: SPAWN_Z,
      r: 3.2,
      age: 0,
      hit: 9,
      stun: 0,
      next: 2.5,
      move: 0,
      shut: 0,
      arm: 0,
      armX: 0,
      toX: 0,
      rage: false,
    };
    this.emit('boss', { name: def.name });
  }
  stepBoss(dt) {
    const b = this.boss;
    b.age += dt;
    b.hit += dt;
    b.arm = Math.max(0, b.arm - dt);
    if (b.stun > 0) {
      b.stun -= dt;
      return;
    }
    if (b.z < -21) {
      b.z = Math.min(-21, b.z + 13 * dt);
      return;
    }
    // It never stops creeping closer, and after a while it charges.
    if (b.age > 45 && !b.rage) {
      b.rage = true;
      this.emit('rage', { name: b.name });
    }
    b.z += (b.rage ? 2.2 : 0.16) * dt;
    b.x += clamp(b.toX - b.x, -3 * dt, 3 * dt);
    b.shut = Math.max(0, b.shut - dt);

    if (b.z > -3.5) {
      for (const c of this.crew) if (Math.abs(c.x - b.x) < b.r && this.random() < 0.5) this.hurt(c, 99);
      this.breach(35);
      b.z = -21;
      b.age = 20;
      b.rage = false;
      return;
    }

    b.next -= dt;
    if (b.next > 0) return;
    const move = b.moves[b.move++ % b.moves.length];
    const tough = 1 + Math.floor(this.wave / 10);
    b.toX = this.between(-3, 3);
    b.next = Math.max(2.1, 3.6 - this.wave * 0.04);
    if (move === 'slam') {
      b.arm = 1.25;
      b.armX = this.x;
      this.hazards.push({ shape: 'lane', x: this.x, z: 1, w: 1.7, t: 0, T: 1.25, dmg: 1 + tough });
      if (this.wave >= 20) {
        const other = this.x > 0 ? this.x - 4.6 : this.x + 4.6;
        this.hazards.push({ shape: 'lane', x: other, z: 1, w: 1.5, t: 0, T: 1.6, dmg: 1 + tough });
      }
    } else if (move === 'volley') {
      for (let i = 0; i < 5 + tough; i++) this.spit(b.x, b.z, this.x + this.between(-4.5, 4.5), 1.3 + i * 0.13, tough);
    } else if (move === 'shut') {
      b.shut = 3;
      this.emit('shut', {});
    } else if (move === 'brood') {
      const n = 8 + Math.floor(this.wave * 0.8);
      for (let i = 0; i < n; i++)
        this.spawnFoe(i % 4 === 3 ? 'ghost' : 'crab', b.x + this.between(-5, 5), b.z - this.between(0, 5));
      this.emit('brood', {});
    }
  }
  hitBoss(dmg) {
    const b = this.boss;
    b.hp -= b.shut > 0 ? dmg * 0.15 : dmg;
    b.hit = 0;
    if (b.hp > 0) return;
    this.boss = null;
    this.hazards = [];
    this.kills++;
    this.addPearls(8 + this.wave);
    this.gainXp(20 + this.wave * 3);
    this.recruit('hand', 4);
    this.mend(15);
    this.emit('bossDown', { x: b.x, z: b.z, name: b.name });
    this.waveTime = Math.max(this.waveTime, WAVE_TIME - 3);
  }
  spit(x0, z0, x, T, dmg) {
    this.hazards.push({
      shape: 'spot',
      x: clamp(x, -ROAD, ROAD),
      z: this.between(0, 2),
      r: 1.15,
      x0,
      z0,
      t: 0,
      T,
      dmg,
    });
  }

  // ---- hits

  hitFoe(f, dmg, source) {
    if (f.dead) return;
    if (this.random() < 0.08 * this.rank('keen')) dmg *= 3;
    const shell = FOES[f.type].shell;
    if (shell && source === 'hand') dmg *= shell;
    f.hp -= dmg;
    f.hit = 0;
    if (f.hp <= 0) this.killFoe(f);
  }
  killFoe(f) {
    if (f.dead) return;
    f.dead = true;
    const def = FOES[f.type];
    this.kills++;
    this.horn = Math.min(
      100,
      this.horn + def.cost * 0.75 * (1 + 0.25 * this.rank('brass')) * Math.pow(0.95, Math.min(this.wave, 25)),
    );
    this.gainXp(def.cost);
    this.emit('kill', { x: f.x, z: f.z, foe: f.type });
    if (def.burst) {
      // Urchins burst: good news far away, bad news up close.
      this.emit('burst', { x: f.x, z: f.z, r: def.burst });
      this.blast(f.x, f.z, def.burst, f.maxHp * 0.8, 'urchin');
      for (const c of this.crew) if (Math.hypot(c.x - f.x, c.z - f.z) < 2.4) this.hurt(c, 1);
    }
  }
  blast(x, z, r, dmg, source) {
    for (const f of this.foes) if (!f.dead && Math.hypot(f.x - x, f.z - z) < r + f.r) this.hitFoe(f, dmg, source);
    const b = this.boss;
    if (b && Math.hypot(b.x - x, b.z - z) < r + b.r) this.hitBoss(dmg);
    for (const w of this.wrecks) if (!w.dead && Math.hypot(w.x - x, w.z - z) < r + w.r) this.hitWreck(w, dmg);
  }
  hitWreck(w, dmg) {
    w.hp -= dmg;
    w.hit = 0;
    if (w.hp <= 0 && !w.dead) this.openWreck(w);
  }
  breach(n) {
    this.town -= n;
    this.emit('breach', { n });
    if (this.town <= 0) {
      this.town = 0;
      this.finish('town');
    }
  }

  // ---- levels

  gainXp(n) {
    this.xp += n;
  }
  checkLevel() {
    if (this.choices || this.over || this.xp < levelCost(this.level)) return;
    this.xp -= levelCost(this.level);
    this.level++;
    const open = Object.keys(UPGRADES).filter(id => {
      const u = UPGRADES[id];
      if (this.rank(id) >= u.max) return false;
      if (u.needs && !this.count(u.needs)) return false;
      if (id === 'sandbags' && this.town > this.townMax - 20) return false;
      return true;
    });
    this.choices = [];
    while (this.choices.length < 3 && open.length) {
      this.choices.push(open.splice(Math.floor(this.random() * open.length), 1)[0]);
    }
    this.emit('level', { level: this.level });
  }
  choose(id) {
    if (!this.choices || !this.choices.includes(id)) return false;
    this.choices = null;
    this.ups[id] = this.rank(id) + 1;
    if (id === 'recruit') this.recruit('hand', 6);
    if (id === 'sandbags') this.mend(30);
    return true;
  }

  // ---- foghorn

  soundHorn() {
    if (this.horn < 100 || this.over || this.choices) return false;
    this.horn = 0;
    const dmg = 5 * foeHp(this.wave) * (1 + 0.4 * this.rank('brass'));
    for (const f of this.foes) {
      if (f.z < -48) continue;
      f.stun = 1.6;
      f.push = 16;
      this.hitFoe(f, dmg, 'horn');
    }
    if (this.boss && this.boss.z > -48) {
      this.boss.stun = 2;
      this.hitBoss(this.firepower() * 1.5);
    }
    this.hazards = [];
    this.emit('horn', {});
    return true;
  }

  // ---- one step

  step(dt) {
    if (this.over || this.choices) return;
    this.time += dt;
    this.distance += SCROLL * dt;
    this.waveTime += dt;
    this.rush = Math.max(0, this.rush - dt);

    while (this.queue.length && this.queue[0].at <= this.waveTime) this.queue.shift().run();
    const bossPending = this.bossWave && (this.boss || this.queue.length);
    if (this.waveTime >= WAVE_TIME && !bossPending) this.startWave();

    this.stepCrew(dt);
    this.sortFoes();
    this.stepShots(dt);
    this.stepShells(dt);
    this.stepFoes(dt);
    if (this.boss) this.stepBoss(dt);
    this.stepRoad(dt);
    this.stepHazards(dt);

    this.foes = this.foes.filter(f => !f.dead);
    this.buryLost();
    this.checkLevel();
  }

  stepCrew(dt) {
    const limit = Math.max(1.2, ROAD - this.half);
    if (this.steer) {
      this.aimX = null;
      this.x += this.steer * 13 * dt;
    } else if (this.aimX !== null) {
      this.x += clamp(this.aimX - this.x, -20 * dt, 20 * dt);
    }
    this.x = clamp(this.x, -limit, limit);

    const follow = 1 - Math.exp(-14 * dt);
    for (const c of this.crew) {
      c.x += (this.x + c.tx - c.x) * follow;
      c.z += (c.tz - c.z) * (1 - Math.exp(-6 * dt));
      c.fired += dt;
      c.cd -= dt;
      if (c.cd <= 0) this.fire(c);
    }
  }
  fire(c) {
    const def = CREW[c.type];
    const range = def.range + (c.type === 'stoker' ? 2 * this.rank('boiler') : 0);
    const dmg = this.damage(c.type);
    const again = 1 / this.fireRate(c.type);
    if (c.type === 'stoker') {
      let used = false;
      const reach = f => c.z - f.z > -1 && c.z - f.z < range && Math.abs(f.x - c.x) < 0.7 + (c.z - f.z) * 0.16 + f.r;
      for (const f of this.foes) {
        if (f.dead || !reach(f)) continue;
        this.hitFoe(f, dmg, 'stoker');
        used = true;
      }
      for (const w of this.wrecks) if (!w.dead && reach(w)) ((used = true), this.hitWreck(w, dmg));
      if (this.boss && reach(this.boss)) ((used = true), this.hitBoss(dmg));
      if (used) c.fired = 0;
    } else if (c.type === 'gunner') {
      const target = this.aimShell(c, range);
      if (!target) {
        c.cd = 0.2;
        return;
      }
      const T = 0.85;
      const vz = target.speed && !(FOES[target.type]?.holdZ && target.z > FOES[target.type].holdZ) ? target.speed : 0;
      this.shells.push({
        x0: c.x,
        z0: c.z,
        x: target.x,
        z: Math.min(-1, target.z + vz * T),
        t: 0,
        T,
        dmg,
        r: def.radius * (1 + 0.2 * this.rank('casing')),
      });
      c.fired = 0;
    } else {
      const spread = c.type === 'hand' ? 0.035 : 0.008;
      const n = c.type === 'hand' && this.random() < 0.12 * this.rank('buckshot') ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const angle = this.between(-spread, spread) + (i - (n - 1) / 2) * 0.09;
        this.shots.push({
          type: c.type,
          x: c.x,
          z: c.z - 0.6,
          vx: Math.sin(angle) * 46,
          vz: -46,
          dmg,
          end: c.z - range,
          left: c.type === 'harpooner' ? def.pierce + 3 * this.rank('barbs') : 1,
          seen: null,
          gate: 0,
          dead: false,
        });
      }
      c.fired = 0;
    }
    c.cd = Math.max(0, c.cd + again);
  }
  aimShell(c, range) {
    let best = this.boss && this.boss.z > -range ? this.boss : null;
    let score = best ? 6 : -Infinity;
    for (let i = 0; i < 6 && this.foes.length; i++) {
      const f = this.pick(this.foes);
      if (f.dead || f.z < -range || f.z > -6) continue;
      const s =
        this.cells[cellRow(f.z) * COLS + cellCol(f.x)].length * 2 + FOES[f.type].cost - Math.abs(f.x - c.x) * 0.3;
      if (s > score) [best, score] = [f, s];
    }
    return best;
  }

  sortFoes() {
    for (const cell of this.cells) cell.length = 0;
    for (const f of this.foes) this.cells[cellRow(f.z) * COLS + cellCol(f.x)].push(f);
  }
  stepShots(dt) {
    for (const s of this.shots) {
      const z0 = s.z;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      if (s.z < s.end || Math.abs(s.x) > ROAD + 1.5) {
        s.dead = true;
        continue;
      }
      for (const g of this.gates) {
        if (s.gate !== g.id && z0 >= g.z && s.z <= g.z + 0.2) {
          s.gate = g.id;
          this.chargeGate(g.offers[s.x < 0 ? 0 : 1], s.dmg);
        }
      }
      for (const w of this.wrecks) {
        if (w.dead || Math.abs(s.x - w.x) > w.r || Math.abs(s.z - w.z) > 1) continue;
        this.hitWreck(w, s.dmg);
        s.dead = true;
        break;
      }
      const b = this.boss;
      if (!s.dead && b && Math.abs(s.x - b.x) < b.r && Math.abs(s.z - b.z) < 1.6) {
        this.hitBoss(s.dmg);
        s.dead = true;
      }
      if (!s.dead) this.strikeNear(s);
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  strikeNear(s) {
    const col = cellCol(s.x);
    const row = cellRow(s.z);
    for (let r = Math.max(0, row - 1); r <= Math.min(ROWS - 1, row + 1); r++) {
      for (let c = Math.max(0, col - 1); c <= Math.min(COLS - 1, col + 1); c++) {
        for (const f of this.cells[r * COLS + c]) {
          if (f.dead || (s.seen && s.seen.includes(f.id))) continue;
          const dx = f.x - s.x;
          const dz = f.z - s.z;
          if (dx * dx + dz * dz > (f.r + 0.25) * (f.r + 0.25)) continue;
          this.hitFoe(f, s.dmg, s.type);
          if (--s.left <= 0) {
            s.dead = true;
            return;
          }
          (s.seen ||= []).push(f.id);
        }
      }
    }
  }
  stepShells(dt) {
    for (const s of this.shells) {
      s.t += dt;
      if (s.t < s.T) continue;
      this.blast(s.x, s.z, s.r, s.dmg, 'gunner');
      this.emit('shell', { x: s.x, z: s.z, r: s.r });
    }
    this.shells = this.shells.filter(s => s.t < s.T);
  }

  stepFoes(dt) {
    const front = this.half + 0.9;
    for (const f of this.foes) {
      if (f.dead) continue;
      const def = FOES[f.type];
      f.hit += dt;
      f.biteCd -= dt;
      if (f.push > 0) {
        f.push -= 40 * dt;
        f.z = Math.max(SPAWN_Z, f.z - 40 * dt);
      }
      if (f.stun > 0) {
        f.stun -= dt;
        continue;
      }
      if (def.holdZ && f.z > def.holdZ && f.spits < 4) {
        f.spit -= dt;
        if (f.spit <= 0) {
          f.spit = 2.6;
          f.spits++;
          this.spit(f.x, f.z, this.x + this.between(-1.5, 1.5), 1.2, 1);
        }
        continue;
      }
      f.z += f.speed * dt;
      // Crabs make for the crew only once they are close to it.
      if (f.z > -14 && f.z < 1 && Math.abs(f.x - this.x) < front) {
        const want = clamp(f.x, this.x - this.half, this.x + this.half);
        f.x += clamp(want - f.x, -3 * dt, 3 * dt);
      } else {
        f.x += Math.sin(this.time * 2 + f.id) * 0.5 * dt;
      }
      if (f.z > -2 && f.biteCd <= 0) this.bite(f, def);
      if (!f.dead && f.z > TOWN_Z) {
        f.dead = true;
        this.breach(Math.ceil(def.cost));
      }
    }
  }
  bite(f, def) {
    for (const c of this.crew) {
      if (c.dead || Math.abs(c.x - f.x) > f.r + 0.35 || Math.abs(c.z - f.z) > f.r + 0.35) continue;
      this.hurt(c, 1);
      f.biteCd = 0.25;
      this.emit('bite', { x: f.x, z: f.z });
      f.bites = (f.bites || 0) + 1;
      if (f.bites >= def.bite) this.killFoe(f);
      return;
    }
  }

  stepRoad(dt) {
    for (const g of this.gates) {
      g.z += SCROLL * dt;
      if (g.z >= 0 && !g.done) {
        g.done = true;
        this.takeGate(g);
      }
    }
    this.gates = this.gates.filter(g => !g.done);
    for (const w of this.wrecks) {
      w.hit += dt;
      if (w.dead) continue;
      w.z += SCROLL * dt;
      if (w.z > -1.2 && w.z < 4) {
        // It breaks apart on the first few people it hits, and the loot is lost.
        let struck = 0;
        const most = 3 + Math.floor(this.crew.length * 0.12);
        for (const c of this.crew) {
          if (struck >= most) break;
          if (c.dead || Math.abs(c.x - w.x) > w.r || Math.abs(c.z - w.z) > 1) continue;
          this.hurt(c, 3);
          struck++;
        }
        if (struck) {
          w.dead = true;
          this.emit('crash', { x: w.x, z: w.z });
        }
      }
      if (w.z > TOWN_Z + 6) w.dead = true;
    }
    this.wrecks = this.wrecks.filter(w => !w.dead);
  }
  stepHazards(dt) {
    for (const h of this.hazards) {
      h.t += dt;
      if (h.t < h.T) continue;
      for (const c of this.crew) {
        const inside = h.shape === 'lane' ? Math.abs(c.x - h.x) < h.w : Math.hypot(c.x - h.x, c.z - h.z) < h.r;
        if (inside) this.hurt(c, h.dmg);
      }
      this.emit(h.shape === 'lane' ? 'slam' : 'splat', { x: h.x, z: h.z });
    }
    this.hazards = this.hazards.filter(h => h.t < h.T);
  }
}
