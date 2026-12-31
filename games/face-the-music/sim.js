// The rules of Face the Music: no page, drawing or sound. Things that happen go to `sim.events`.

const VERSION = 1;
const MAX = 1e300; // Numbers stop here, well before they would become Infinity.
const MOST_ROSES = 1e60;
const LAST_STREET = 1000;
const END_STREET = 150; // Where The Hush waits.
const TOP_LEVEL = 8000;

const BEAT = 0.6; // Seconds.
const WINDOW = 0.13; // How far from the beat still counts as on it.
const ON_BEAT = 5; // Times the damage, for one press in each beat.
const GROOVE_MAX = 10;
const GROOVE_LASTS = 2.4;
const FASTEST = 0.045; // Seconds between two presses.

const HEALTH = 1.6; // Times as much in each next street.
const DEARER = 1.07; // Times the price for each next level.
const STEP = 3; // Times as loud every 25 levels.
const COINS = 1 / 25; // Coins for each point of health.
const BOSS_HEALTH = 9;
const SONG = 30;
const CROWD = 10; // Monsters in a street.
const WALK = 0.4; // Seconds until the next monster.
const RETRY = 25; // Monsters before the band tries a lost boss again.

const FAREWELL = 35; // The street that makes a farewell worth it.
const FAME = 0.02; // Louder for each rose ever thrown.
const AWAY = { least: 60, hours: 8, rate: 0.5 };
const DISTRUST = 3600; // Seconds of play before time away counts again after the clock ran backwards.
const QUIET = 5; // Seconds without a press before you count as resting.

// 1234567 as 1.23M, or 1.23e6. Always three figures, so that 999,999 becomes 1.00M and not 1000K.
const NAMES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const bigNumber = (n, plain = false) => {
  if (n < 999.5) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.round(n));
  const [mantissa, exponent] = n.toExponential(2).split('e').map(Number);
  const name = NAMES[Math.floor(exponent / 3)];
  if (plain || !name) return `${mantissa.toFixed(2)}e${exponent}`;
  return (mantissa * 10 ** (exponent % 3)).toFixed(2 - (exponent % 3)) + name;
};

const cap = n => Math.min(n, MAX);
const isBoss = street => street % 5 === 0;
const placeOf = street => Math.floor((street - 1) / 5);
const soreAt = street => SORE[placeOf(street) % SORE.length];
const bossAt = street => (street === END_STREET ? HUSH : BOSSES[placeOf(street) % BOSSES.length]);
const healthAt = street => 10 * (street - 1 + HEALTH ** (street - 1));
const rosesAt = street => (street < FAREWELL ? 0 : Math.floor(5 * 1.06 ** (street - FAREWELL) + (street - FAREWELL) / 4));
const priceOf = (id, level, n = 1) => cap(PLAYER[id].cost * DEARER ** level * (DEARER ** n - 1) / (DEARER - 1));
const lessonPrice = (id, i) => cap(PLAYER[id].cost * DEARER ** LESSON_AT[i] * [4, 6, 8][i]);

class Sim {
  constructor(saved, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.fresh();
    this.roses = 0;
    this.rosesEver = 0;
    this.bestEver = 1;
    this.tours = 0;
    this.known = {}; // Skills learned, for good.
    this.met = {}; // Bosses beaten.
    this.rumours = Object.fromEntries(RUMOURS.map(r => [r.id, 0]));
    this.fame = null;
    this.ended = false;
    this.played = 0;
    this.downs = 0;
    this.distrust = 0;
    this.seen = 0; // When the game was last saved, by the clock.
    if (saved) this.load(saved);
    this.refresh();
    this.spawn();
  }
  // What a farewell takes away.
  fresh() {
    this.coins = 0;
    this.levels = Object.fromEntries(PLAYERS.map(p => [p.id, 0]));
    this.lessons = Object.fromEntries(PLAYERS.map(p => [p.id, 0]));
    this.style = Object.fromEntries(PLAYERS.map(p => [p.id, null])); // 'solo' or 'team', from level 50.
    this.front = [];
    this.street = 1;
    this.best = 1; // The furthest street reached on this tour.
    this.down = 0; // Monsters beaten in this street.
    this.climb = true;
    this.retry = 0;
    this.tourTime = 0;
    this.wait = Object.fromEntries(SKILLS.map(s => [s.id, 0])); // Seconds until each skill is back.
    this.on = {}; // Seconds left of each skill.
    this.lastSkill = null;
    this.clock = 0;
    this.groove = 0;
    this.grooveAt = -Infinity; // When a press was last on the beat.
    this.grooveBeat = -1;
    this.pressed = -Infinity;
  }

  // ---- what things add up to ----

  has(id) { return this.front.includes(id); }
  duet(id) { return DUETS.find(d => d.id === id).pair.every(p => this.has(p)); }
  get places() { return 3 + this.rumours.row; }
  teams(section) { return PLAYERS.filter(p => p.section === section && this.style[p.id] === 'team').length; }
  // Damage a second of one musician, or of one press of your drum, before everything that comes and goes.
  voice(id) {
    const n = this.levels[id];
    if (!n) return id === 'you' ? 1 : 0;
    const lessons = [1, 2, 4, 12][this.lessons[id]];
    return cap((id === 'you' ? 1 + 0.2 * n : 0) + PLAYER[id].loud * n * STEP ** Math.floor(n / 25) * lessons * (this.style[id] === 'solo' ? 3 : 1) * (this.has(id) ? 3 : 1));
  }
  // Call after every change to levels, lessons, styles, the front row, rumours or fame.
  refresh() {
    const r = this.rumours;
    const all = (1 + FAME * this.rosesEver) * (this.fame === 'thump' ? 0.75 : 1) * 1.25 ** this.teams('strings') * (this.has('idris') ? 1.8 : 1);
    const brass = this.front.filter(id => PLAYER[id].section === 'brass').length;
    const section = {
      drums: 1,
      brass: (this.has('olga') ? 1 + 0.4 * brass : 1) * (this.duet('low') ? 2 : 1),
      strings: this.duet('tied') ? 2 : 1,
      wind: this.duet('gale') ? 2 : 1,
    };
    this.loud = Object.fromEntries(Object.keys(SECTIONS).map(s => [s, { front: 0, back: 0 }]));
    for (const { id, section: s } of PLAYERS) {
      const part = this.loud[s];
      const side = this.has(id) ? 'front' : 'back';
      if (id !== 'you') part[side] = cap(part[side] + this.voice(id) * section[s] * all);
    }
    this.toBoss = 1.4 ** this.teams('brass') * (this.has('otto') ? 2 : 1);
    this.pay = COINS * 1.3 ** r.hat * 1.4 ** this.teams('wind') * (this.has('wim') ? 1.8 : 1) * (this.duet('bins') ? 1.8 : 1) * (this.fame === 'show' ? 0.8 : 1);
    this.thump = cap(this.voice('you') * (1 + FAME * this.rosesEver) * 1.4 ** r.arms * 1.6 ** this.teams('drums') * (this.fame === 'thump' ? 4 : 1) * (this.has('idris') ? 0.5 : 1));
    this.ham = 1.25 ** r.ham;
    this.recharge = (this.has('nell') ? 1.4 : 1) * (this.fame === 'show' ? 2 : this.fame === 'doze' ? 2 / 3 : 1);
    this.longer = (this.has('mo') ? 1.5 : 1) * (this.duet('gale') ? 1.25 : 1);
    this.grooveMax = GROOVE_MAX + 5 * r.pulse;
  }
  sore(section, front) {
    return section === soreAt(this.street) || (front && this.has('kit')) ? 2 : 1;
  }
  get resting() { return this.clock - this.pressed >= QUIET; }
  // What the boss does to everything that hits it.
  get guard() {
    const m = this.monster;
    if (!m?.covers) return 1;
    return m.state === 'covered' ? 0.2 : m.state === 'open' ? 2 : 1;
  }
  // Damage a second of the band right now. steady: without skills, bosses or anything else that passes.
  band(steady = false) {
    const m = this.monster;
    let total = 0;
    for (const s in this.loud) {
      if (!steady && m?.hushed === s) continue;
      const { front, back } = this.loud[s];
      total += front * this.sore(s, true) * (!steady && this.on.spot > 0 ? 1 + 3 * this.ham : 1) + back * this.sore(s, false);
    }
    const quiet = steady ? 600 : this.clock - this.pressed;
    if (quiet >= QUIET) total *= 1.3 ** this.rumours.sleep * (this.fame === 'doze' ? 2 : 1);
    if (this.has('fenn')) total *= 1 + Math.min(1, quiet / 10);
    if (steady) return cap(total);
    if (this.has('rosa')) total *= 1 + 0.05 * this.groove;
    if (this.on.swell > 0) total *= 1 + 5 * this.ham * (1 - this.on.swell / (SKILL.swell.last * this.longer));
    if (this.on.stop > 0) total *= this.on.stop > 4 * this.longer ? 0 : 1 + 5 * this.ham;
    if (m?.boss) total *= this.toBoss;
    return cap(total * this.guard);
  }
  strike(onBeat) {
    const m = this.monster;
    let d = this.thump * (1 + 0.1 * this.groove) * (this.sore('drums', false));
    if (onBeat) d *= ON_BEAT * (this.has('pip') ? 2 : 1);
    if (m?.hushed === 'drums') d *= 0.25;
    if (m?.kind.id === 'cushion') d *= 0.5;
    return cap(d * this.guard);
  }

  // ---- the street ----

  get crowd() {
    // Where the band is known already, few dare to come.
    return Math.max(2, this.street <= this.bestEver * 0.7 ? 4 : CROWD - this.rumours.short);
  }
  spawn() {
    const { street } = this;
    const boss = isBoss(street);
    const golden = !boss && street > 3 && this.chance() < 0.04;
    const kind = boss ? bossAt(street) : golden ? TOURIST : MONSTERS[(placeOf(street) + Math.floor(this.chance() * 3)) % MONSTERS.length];
    const full = cap(healthAt(street) * (boss ? BOSS_HEALTH * kind.health : 1));
    this.monster = { kind, boss, golden, full, hp: full * (this.has('baz') ? 0.75 : 1), age: 0 };
    if (boss) {
      this.monster.time = this.monster.song = (SONG + 2 * this.rumours.long) * kind.time;
      this.monster.covers = kind.id === 'lugs' || kind.id === 'hush';
      this.monster.shushes = kind.id === 'librarian' || kind.id === 'hush';
      if (this.rumours.under) for (const s of SKILLS) this.use(s.id);
    }
    this.gap = 0;
    this.events.push({ type: 'spawn' });
  }
  // Coins for the monster in front.
  get worth() {
    const m = this.monster;
    return cap(Math.ceil(m.full * this.pay * (m.golden ? 10 : 1) * (this.on.hat > 0 ? 3 : 1)));
  }
  hurt(amount) {
    const m = this.monster;
    if (this.gap > 0 || !(amount > 0)) return false;
    m.hp -= amount;
    if (m.hp > 0) return false;
    const coins = this.worth;
    this.coins = cap(this.coins + coins);
    this.downs++;
    this.gap = WALK;
    this.events.push({ type: 'down', coins, boss: m.boss, golden: m.golden });
    if (m.boss) this.won(m);
    else {
      this.down++;
      if (this.retry > 0) this.retry--;
      if (this.climb && !this.retry && this.down >= this.crowd) this.enter(this.street + 1);
    }
    return true;
  }
  won(m) {
    const first = !this.met[m.kind.id];
    this.met[m.kind.id] = true;
    this.retry = 0;
    for (const id in this.wait) this.wait[id] = Math.max(0, this.wait[id] - 15 * this.rumours.finish);
    this.events.push({ type: 'won', street: this.street, kind: m.kind, first });
    if (this.street === END_STREET && !this.ended) {
      this.ended = true;
      this.events.push({ type: 'end' });
    }
    if (this.street < LAST_STREET) this.enter(this.climb ? this.street + 1 : this.street);
  }
  enter(street) {
    if (street > LAST_STREET) return;
    this.street = street;
    this.down = 0;
    if (street > this.best) this.best = street;
    if (street > this.bestEver) this.bestEver = street;
    this.gap = Math.max(this.gap, WALK);
    this.events.push({ type: 'street' });
  }
  // Goes to a street already reached. Going to the furthest one means going on from there.
  travel(street) {
    if (!Number.isInteger(street) || street < 1 || street > this.best || street === this.street) return false;
    this.retry = 0;
    this.climb = street === this.best;
    this.enter(street);
    this.spawn();
    return true;
  }
  setClimb(on) {
    this.climb = on;
    this.retry = 0;
    if (on && !isBoss(this.street) && this.down >= this.crowd && this.street < LAST_STREET) {
      this.enter(this.street + 1);
      this.spawn();
    }
  }
  lose() {
    this.events.push({ type: 'lost', kind: this.monster.kind, left: this.monster.hp / this.monster.full });
    this.enter(this.street - 1);
    this.down = this.crowd;
    this.retry = RETRY;
    this.monster = { ...this.monster, hp: 0 };
  }

  // ---- your part ----

  get offBeat() {
    const phase = this.clock % BEAT;
    return Math.min(phase, BEAT - phase);
  }
  press(late = 0) {
    if (this.clock - this.pressed < FASTEST) return null;
    this.pressed = this.clock;
    const at = Math.max(0, this.clock - late);
    const beat = Math.round(at / BEAT);
    const fresh = beat !== this.grooveBeat;
    const onBeat = !!this.rumours.jazz || (fresh && Math.abs(at - beat * BEAT) <= WINDOW);
    if (onBeat) {
      if (fresh) this.groove = Math.min(this.grooveMax, this.groove + 1);
      this.grooveBeat = beat;
      this.grooveAt = this.clock;
    }
    return this.thumpNow(onBeat, true);
  }
  // A steady press for whoever holds. It never builds groove.
  steady() {
    this.pressed = this.clock;
    return this.thumpNow(false, true);
  }
  thumpNow(onBeat, byHand) {
    if (this.gap > 0) return { amount: 0, onBeat };
    const amount = this.strike(onBeat);
    this.events.push({ type: 'hit', amount, onBeat, byHand });
    this.hurt(amount);
    return { amount, onBeat };
  }
  waitFor(id) { return SKILL[id].wait * 0.9 ** this.rumours.quick; }
  canUse(id) {
    return !!this.known[id] && !(this.wait[id] > 0) && (id !== 'encore' || !!this.lastSkill);
  }
  use(id) {
    if (!Object.hasOwn(SKILL, id) || !this.canUse(id)) return false;
    this.wait[id] = this.waitFor(id);
    const does = id === 'encore' ? this.lastSkill : id;
    this.on[does] = SKILL[does].last * this.longer;
    if (id !== 'encore') this.lastSkill = id;
    if (this.duet('reply')) for (const other in this.wait) if (other !== id) this.wait[other] = Math.max(0, this.wait[other] - 6);
    this.events.push({ type: 'skill', id, does });
    return true;
  }

  // ---- time ----

  step(dt) {
    for (let left = dt; left > 1e-9; left -= 0.05) this.tick(Math.min(0.05, left));
  }
  tick(dt) {
    const before = Math.floor(this.clock / BEAT * 2);
    this.clock += dt;
    this.played += dt;
    this.tourTime += dt;
    this.distrust = Math.max(0, this.distrust - dt);
    const after = Math.floor(this.clock / BEAT * 2);
    for (const id in this.wait) this.wait[id] = Math.max(0, this.wait[id] - dt * this.recharge);
    if (this.groove && this.clock - this.grooveAt > GROOVE_LASTS) {
      this.groove--;
      this.grooveAt += this.has('pip') ? 0.6 : 0.3;
    }
    if (after !== before) this.half(after);
    if (this.gap > 0) {
      if ((this.gap -= dt) <= 0) this.spawn();
    } else this.fight(dt);
    for (const id in this.on) this.on[id] = Math.max(0, this.on[id] - dt);
  }
  // Every half beat.
  half(n) {
    this.events.push({ type: 'beat', half: n });
    if (n % 2 || this.gap > 0) return;
    if (this.rumours.robot) this.thumpNow(true, false);
    if (this.gap > 0) return;
    if (this.has('agnes') && (n / 2) % (this.duet('big') ? 4 : 8) === 0) {
      const amount = 5 * this.band();
      if (amount) this.events.push({ type: 'gong', amount });
      this.hurt(amount);
    }
  }
  fight(dt) {
    const m = this.monster;
    m.age += dt;
    if (this.on.roll > 0) {
      m.roll = (m.roll ?? 0) + dt * 8;
      while (m.roll >= 1 && this.gap <= 0) {
        m.roll--;
        const amount = cap(this.strike(true) * this.ham);
        this.events.push({ type: 'hit', amount, onBeat: true, byHand: false });
        this.hurt(amount);
      }
      if (this.gap > 0) return;
    }
    if (m.boss) {
      if (m.covers) {
        const t = m.age % 10;
        const state = t < 4 ? 'plain' : t < 7 ? 'covered' : 'open';
        if (state !== (m.state ?? 'plain')) this.events.push({ type: 'ears', state });
        m.state = state;
      }
      if (m.shushes) {
        const t = m.age % 6;
        const section = Object.keys(SECTIONS)[Math.floor(m.age / 6) % 4];
        const hushed = t >= 2 ? section : null;
        m.next = section;
        if (hushed && hushed !== m.hushed) this.events.push({ type: 'shush', section });
        m.hushed = hushed;
      }
      if (m.kind.id === 'giant') m.hp = Math.min(m.full, m.hp + m.full * 0.012 * dt);
    }
    if (this.hurt(this.band() * dt) || !m.boss) return;
    m.time -= dt;
    if (m.time <= 0) this.lose();
  }
  // Pays for time away, in seconds. Only the band earns, in the street where it was. Null if there is nothing to say.
  away(seconds) {
    if (!(seconds >= AWAY.least) || this.distrust > 0) return null;
    const time = Math.min(seconds, (AWAY.hours + 4 * this.rumours.nap) * 3600);
    const street = isBoss(this.street) ? this.street - 1 : this.street;
    const was = this.street;
    this.street = street;
    const loud = this.band(true);
    this.street = was;
    if (!loud) return null;
    const health = healthAt(street);
    const each = health * (this.has('baz') ? 0.75 : 1) / loud + WALK;
    const coins = Math.floor(cap(time / each * Math.ceil(health * this.pay) * (AWAY.rate + 0.25 * this.rumours.nap)));
    if (!(coins > 0)) return null;
    this.coins = cap(this.coins + coins);
    for (const id in this.wait) this.wait[id] = 0;
    return { coins, time };
  }
  // The clock says it is `now`. Moving it back and forth must not pay twice.
  returned(now) {
    const gone = (now - this.seen) / 1000;
    const first = !this.seen;
    this.mark(now);
    return first ? null : this.away(gone);
  }
  // Notes the time while playing.
  mark(now) {
    if (now < this.seen - 3e5) this.distrust = DISTRUST;
    this.seen = now;
  }

  // ---- the band ----

  // How many levels a way of buying means: a number, 'star' for the next 25, or 'max'.
  amount(id, how) {
    const level = this.levels[id];
    const room = TOP_LEVEL - level;
    if (how === 'star') return Math.min(room, 25 - (level % 25));
    if (how !== 'max') return Math.min(room, how);
    let n = Math.floor(Math.log(this.coins * (DEARER - 1) / priceOf(id, level) + 1) / Math.log(DEARER));
    while (n > 0 && priceOf(id, level, n) > this.coins) n--;
    return Math.max(1, Math.min(room, n));
  }
  buy(id, how = 1) {
    if (!Object.hasOwn(this.levels, id)) return false;
    const n = this.amount(id, how);
    const price = priceOf(id, this.levels[id], n);
    if (n < 1 || price > this.coins) return false;
    const before = this.levels[id];
    this.coins -= price;
    this.levels[id] += n;
    if (!before && id !== 'you' && this.front.length < this.places) this.front.push(id);
    const { teaches } = PLAYER[id];
    if (teaches && this.levels[id] >= 25 && !this.known[teaches]) {
      this.known[teaches] = true;
      this.events.push({ type: 'learn', id: teaches, from: id });
    }
    this.refresh();
    this.events.push({ type: 'bought', id, star: Math.floor(before / 25) !== Math.floor(this.levels[id] / 25), joined: !before });
    return true;
  }
  lessonReady(id) {
    const i = this.lessons[id];
    return i < LESSON_AT.length && this.levels[id] >= LESSON_AT[i];
  }
  learn(id) {
    if (!Object.hasOwn(this.levels, id) || !this.lessonReady(id)) return false;
    const price = lessonPrice(id, this.lessons[id]);
    if (price > this.coins) return false;
    this.coins -= price;
    this.lessons[id]++;
    this.refresh();
    this.events.push({ type: 'lesson', id });
    return true;
  }
  styleReady(id) { return this.levels[id] >= 50 && !this.style[id]; }
  setStyle(id, style) {
    if (!Object.hasOwn(this.levels, id) || !this.styleReady(id) || (style !== 'solo' && style !== 'team')) return false;
    this.style[id] = style;
    this.refresh();
    return true;
  }
  // Puts somebody in the front row, or takes them out. Not while a boss listens.
  toggleFront(id) {
    if (id === 'you' || !this.levels[id] || (this.monster.boss && this.gap <= 0)) return false;
    if (this.has(id)) this.front = this.front.filter(f => f !== id);
    else if (this.front.length >= this.places) return false;
    else this.front.push(id);
    this.refresh();
    return true;
  }

  // ---- farewell ----

  get rosesNow() { return rosesAt(this.best); }
  farewell(fame) {
    const roses = this.rosesNow;
    if (!roses || !FAMES.some(f => f.id === fame)) return false;
    this.roses = Math.min(MOST_ROSES, this.roses + roses);
    this.rosesEver = Math.min(MOST_ROSES, this.rosesEver + roses);
    this.tours++;
    this.fame = fame;
    this.fresh();
    // Pip never went home, so a band that nobody drums for can still start.
    this.levels.pip = 1;
    this.front = ['pip'];
    this.refresh();
    this.spawn();
    this.events.push({ type: 'tour', roses });
    return true;
  }
  rumourPrice(id) {
    const r = RUMOUR[id];
    return this.rumours[id] >= r.max ? null : Math.round(r.cost * r.grow ** this.rumours[id]);
  }
  spread(id) {
    if (!Object.hasOwn(this.rumours, id)) return false;
    const price = this.rumourPrice(id);
    if (price === null || price > this.roses) return false;
    this.roses -= price;
    this.rumours[id]++;
    this.refresh();
    return true;
  }
  // At the start of a tour the roses can be taken back, to try another way of playing.
  get canForget() { return this.best <= 5 && RUMOURS.some(r => this.rumours[r.id] > 0); }
  forget() {
    if (!this.canForget) return false;
    this.roses = this.rosesEver;
    for (const id in this.rumours) this.rumours[id] = 0;
    this.front = this.front.slice(0, this.places);
    this.refresh();
    return true;
  }

  // ---- saving ----

  save() {
    const { coins, levels, lessons, style, front, street, best, down, climb, tourTime, wait, lastSkill, roses, rosesEver, bestEver, tours, known, met, rumours, fame, ended, played, downs, distrust, seen } = this;
    return structuredClone({ version: VERSION, coins, levels, lessons, style, front, street, best, down, climb, tourTime, wait, lastSkill, roses, rosesEver, bestEver, tours, known, met, rumours, fame, ended, played, downs, distrust, seen });
  }
  // Takes over what makes sense and leaves the rest as in a new game.
  load(data) {
    const num = (v, low, high, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : or);
    const int = (v, low, high, or) => Math.floor(num(v, low, high, or));
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    this.coins = num(data.coins, 0, MAX, 0);
    this.bestEver = int(data.bestEver, 1, LAST_STREET, 1);
    this.best = int(data.best, 1, LAST_STREET, 1);
    this.bestEver = Math.max(this.bestEver, this.best);
    this.street = int(data.street, 1, this.best, 1);
    this.down = int(data.down, 0, 1e6, 0);
    this.climb = data.climb !== false;
    this.tourTime = num(data.tourTime, 0, 1e12, 0);
    this.played = num(data.played, 0, 1e12, 0);
    this.downs = int(data.downs, 0, MAX, 0);
    this.distrust = num(data.distrust, 0, DISTRUST, 0);
    this.seen = num(data.seen, 0, 1e15, 0);
    this.tours = int(data.tours, 0, 1e9, 0);
    this.rosesEver = int(data.rosesEver, 0, MOST_ROSES, 0);
    this.ended = data.ended === true;
    this.fame = this.tours && FAMES.some(f => f.id === data.fame) ? data.fame : null;
    let spent = 0;
    for (const r of RUMOURS) {
      this.rumours[r.id] = int(own(data.rumours, r.id), 0, r.max, 0);
      for (let i = 0; i < this.rumours[r.id]; i++) spent += Math.round(r.cost * r.grow ** i);
    }
    // Rumours worth more roses than were ever thrown are given back.
    this.roses = Math.min(int(data.roses, 0, MOST_ROSES, 0), Math.max(0, this.rosesEver - spent));
    if (spent > this.rosesEver) {
      for (const id in this.rumours) this.rumours[id] = 0;
      this.roses = this.rosesEver;
    }
    for (const { id } of PLAYERS) {
      this.levels[id] = int(own(data.levels, id), 0, TOP_LEVEL, 0);
      const most = LESSON_AT.filter(l => this.levels[id] >= l).length;
      this.lessons[id] = int(own(data.lessons, id), 0, most, 0);
      const style = own(data.style, id);
      this.style[id] = this.levels[id] >= 50 && (style === 'solo' || style === 'team') ? style : null;
    }
    this.front = Array.isArray(data.front) ? [...new Set(data.front)].filter(id => typeof id === 'string' && id !== 'you' && Object.hasOwn(this.levels, id) && this.levels[id] > 0).slice(0, this.places) : [];
    for (const { id } of SKILLS) {
      if (own(data.known, id) === true) this.known[id] = true;
      this.wait[id] = num(own(data.wait, id), 0, SKILL[id].wait, 0);
    }
    for (const { id } of [...BOSSES, HUSH]) if (own(data.met, id) === true) this.met[id] = true;
    this.lastSkill = SKILLS.some(s => s.id === data.lastSkill && s.id !== 'encore') ? data.lastSkill : null;
  }
}
