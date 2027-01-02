// The rules of Murmuration: an evening's land, and a flight over it. No page, drawing or sound. Needs basics.js, random.js and tune.js.
//
// x runs east, z south and y up. The flock has a leader, which is all that the rules move: world.js flies the birds after it.
// A heading of 0 is north (-z), and grows to the right.

const AREA = 700;              // how far from the middle there is something to find
const SPEED = 24, TURN = 0.85; // of the leader, each second
const REACH = 58;              // how near a roost has to be passed
const LEAD = 0.18;             // notes are told this many seconds before they sound
const LOW = 15, HIGH = 112;    // how high the flock can fly above the ground, and at all
const HOME_BARS = 8;           // the last bars lead home

// Birds of other kinds, met one in an evening. They fly along on every evening after. Saves hold these ids: never rename one.
const GUESTS = {
  gull: { name: 'a gull', tell: 'It says it knows a short cut.' },
  goose: { name: 'a goose', tell: 'It lost its V.' },
  owl: { name: 'a barn owl', tell: 'It just got up.' },
  parakeet: { name: 'a parakeet', tell: 'It left the window open.' },
  swan: { name: 'a swan', tell: 'It is far too grand for this, but came anyway.' },
  flamingo: { name: 'a flamingo', tell: 'It asked for directions to the sea.' },
  toucan: { name: 'a toucan', tell: 'It is a long way from home.' },
  pelican: { name: 'a pelican', tell: 'It has packed sandwiches.' },
  hen: { name: 'a hen', tell: 'It was told that it could not fly.' },
  penguin: { name: 'a penguin', tell: 'It has three balloons and no plan.' },
};

const SKIES = ['Gold', 'Rose', 'Violet', 'Copper', 'Green', 'Pearl'];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const FIRST = ['Barley', 'Otter', 'Long', 'Crane', 'Hollow', 'Sheep', 'Willow', 'Nether', 'Candle', 'Fiddler’s', 'Lost', 'Honey', 'Bramble', 'Low', 'Thimble', 'Heron'];
const SECOND = ['Marsh', 'Mere', 'Fen', 'Down', 'Hollow', 'End', 'Water', 'Common', 'Hythe', 'Levels', 'Weir', 'Green'];

const turnBetween = (from, to) => mod(to - from + Math.PI, Math.PI * 2) - Math.PI;

// What an evening is, from a whole number: its name, sky, season, land, music and everything to find.
class Evening {
  constructor(seed) {
    this.seed = seed;
    const chance = dice(hash(`murmuration land ${seed}`)), { fraction } = chance;
    this.tune = new Tune(seed);
    this.sky = chance.upTo(SKIES.length);
    this.season = chance.upTo(SEASONS.length);
    const first = chance.pick(FIRST);
    this.name = `${SKIES[this.sky]} Sky over ${first} ${chance.pick(SECOND.filter(s => s !== first))}`;
    // Where the sun goes down.
    this.sun = fraction() * Math.PI * 2;
    this.grid = Float32Array.from({ length: 4096 }, fraction);
    this.hills = 5 + fraction() * 11;

    // One of every role, and one more.
    const ids = ROLES.map(role => chance.pick(Object.keys(PLAYERS).filter(id => PLAYERS[id].role === role)));
    ids.push(chance.pick(Object.keys(PLAYERS).filter(id => !ids.includes(id))));
    chance.shuffle(ids);
    // A round trip, so that there is always something not far ahead.
    this.places = this.trip(ids, chance);
    const start = this.places[0];
    this.start = { x: start.x - Math.sin(this.first) * 185, z: start.z + Math.cos(this.first) * 185, a: this.first };
    this.lake = this.pick(chance, 520, 150) ?? { x: 0, z: 0 };
    this.lake.r = 78;
    this.river = this.course(chance);
    for (const p of this.places) p.y = ['boat', 'reeds'].includes(p.place) ? 0 : Math.max(5, this.ground(p.x, p.z));
    this.ready = true;

    this.trails = this.tune.phrases.map((phrase, i) => this.trail(phrase, i));
    this.strays = [];
    for (let i = 0; i < 18; i++) {
      const at = this.pick(chance, AREA, 70);
      if (at) this.strays.push({ ...at, y: this.land(at.x, at.z) + 26 + fraction() * 30, n: chance.between(12, 30) });
    }
    this.guestAt = this.pick(chance, 560, 90) ?? { x: 60, z: 60 };
    // When the falcon comes: in the middle, at the start of a round of four bars.
    this.falcon = Math.round(this.tune.bars * (0.42 + fraction() * 0.2) / 4) * 4;
  }
  trip(ids, chance) {
    const { fraction } = chance;
    for (let wide = 0; ; wide += 0.02) {
      const places = [];
      let x = (fraction() - 0.5) * 800, z = (fraction() - 0.5) * 800, a = fraction() * Math.PI * 2;
      this.first = a;
      for (const id of ids) {
        for (let tries = 0; tries < 12; tries++) {
          const to = a + (places.length ? (fraction() - 0.5) * (2 + wide) : 0), far = 360 + fraction() * 150;
          const nx = x + Math.sin(to) * far, nz = z - Math.cos(to) * far;
          if (Math.hypot(nx, nz) > AREA - 30 || places.some(p => Math.hypot(p.x - nx, p.z - nz) < 290)) continue;
          places.push({ id, place: PLAYERS[id].place, x: nx, z: nz, n: chance.between(85, 150), turn: fraction() * Math.PI * 2 });
          [x, z, a] = [nx, nz, to];
          break;
        }
      }
      if (places.length === ids.length) return places;
    }
  }
  // A spot at least `gap` from every roost and from the start, within `far` of the middle.
  pick({ fraction }, far, gap) {
    for (let i = 0; i < 60; i++) {
      const a = fraction() * Math.PI * 2, r = Math.sqrt(fraction()) * far, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if ([...this.places, this.start].every(p => Math.hypot(p.x - x, p.z - z) > gap)) return { x, z };
    }
    return null;
  }
  // The river that leaves the roosts the most room.
  course({ fraction }) {
    let best = null;
    for (let i = 0; i < 24; i++) {
      const r = { a: fraction() * Math.PI * 2, off: (fraction() - 0.5) * 700, w: 40 + fraction() * 60, p: fraction() * 6, q: fraction() * 6 };
      r.room = Math.min(...this.places.map(p => Math.abs(this.across(r, p.x, p.z))));
      if (!best || r.room > best.room) best = r;
    }
    return best;
  }
  across(r, x, z) {
    const u = x * Math.cos(r.a) + z * Math.sin(r.a), v = z * Math.cos(r.a) - x * Math.sin(r.a);
    return v - r.off - r.w * Math.sin(u / 150 + r.p) - 16 * Math.sin(u / 57 + r.q);
  }
  // Smooth noise from 0 to 1.
  noise(x, z) {
    const x0 = Math.floor(x), z0 = Math.floor(z), tx = ease(x - x0), tz = ease(z - z0), at = (i, j) => this.grid[mod(i, 64) + mod(j, 64) * 64];
    return mix(mix(at(x0, z0), at(x0 + 1, z0), tx), mix(at(x0, z0 + 1), at(x0 + 1, z0 + 1), tx), tz);
  }
  ground(x, z) {
    const far = Math.hypot(x, z);
    const h = 5 + this.hills * (this.noise(x / 170, z / 170) * 1.5 - 0.2) + this.noise(x / 47 + 9, z / 47) * 2.5;
    return h + smooth(AREA + 60, AREA + 620, far) * (36 + 90 * this.noise(x / 260 + 20, z / 260 + 20));
  }
  // How high the ground is. Water stands at 0.
  land(x, z) {
    const bank = Math.abs(this.across(this.river, x, z));
    // The river lies in a wide valley, also where it comes through the hills.
    let h = mix(4.5, this.ground(x, z), 0.15 + 0.85 * smooth(20, 260, bank));
    h = mix(h, -5, 1 - smooth(13, 40, bank));
    h = mix(h, -5, 1 - smooth(this.lake.r * 0.75, this.lake.r * 1.25, Math.hypot(x - this.lake.x, z - this.lake.z)));
    for (const p of this.places) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 75) h = mix(h, p.y || -5, 1 - smooth(p.y ? 24 : 30, p.y ? 75 : 62, d));
    }
    return h;
  }
  // A phrase of the melody in the air, between two roosts of the trip: each note as high as it sounds, and as far from the one
  // before as it lasts. So a flock that follows it plays it.
  trail(phrase, i) {
    const from = this.places[[0, 2, 3, 5][i]], to = this.places[[1, 3, 4, 6][i]], a = Math.atan2(to.x - from.x, from.z - to.z);
    const each = SPEED * this.tune.stepTime, last = phrase.at(-1).at * each, gap = Math.hypot(to.x - from.x, to.z - from.z);
    const begin = Math.max(20, (gap - last) / 2), bend = (i % 2 ? 1 : -1) * 20;
    const notes = phrase.map(n => {
      const d = begin + n.at * each, side = Math.sin((n.at * each / last) * Math.PI) * bend;
      const x = from.x + Math.sin(a) * d + Math.cos(a) * side, z = from.z - Math.cos(a) * d + Math.sin(a) * side;
      return { x, z, y: n.degree, degree: n.degree, got: 0 };
    });
    const floor = Math.max(...notes.map(n => this.land(n.x, n.z))) + 24;
    for (const n of notes) n.y = floor + (n.degree - 4) * 2.3;
    return { slot: i, notes, known: false };
  }
}

// A flight through an evening. Set `turn` and `climb` from -1 to 1 and `hold`, and call step(). What happened is in `events`.
class Flight {
  // `bring` is somebody who plays from the start, `guests` fly along, `guest` is the one to meet, and `falcon` whether she comes.
  constructor(evening, { bring = null, guests = [], guest = null, falcon = true } = {}) {
    this.evening = evening;
    this.tune = evening.tune;
    this.song = new Song(this.tune);
    Object.assign(this, evening.start);
    this.y = evening.land(this.x, this.z) + 42;
    this.turn = this.climb = 0;
    this.hold = false;
    this.rate = this.rise = 0;
    this.speed = SPEED;
    this.gather = this.charge = this.boost = 0;
    this.wild = 0;
    this.idle = 9;
    this.time = 0;
    this.next = 0;
    this.birds = 45;
    this.away = 0;
    this.back = 0;
    this.places = evening.places.map(p => ({ ...p, joined: false }));
    this.trails = evening.trails.map(t => ({ ...t, notes: t.notes.map(n => ({ ...n })) }));
    this.strays = evening.strays.map(s => ({ ...s, joined: false }));
    this.guest = guest ? { id: guest, ...evening.guestAt, turn: 0, joined: false, y: evening.land(evening.guestAt.x, evening.guestAt.z) + 40 } : null;
    this.hunter = falcon ? { state: 'waiting', x: 0, y: 0, z: 0, k: 0 } : null;
    this.stars = [];
    this.landing = 0;
    this.home = false;
    this.over = false;
    this.events = [];
    if (own(PLAYERS, bring)) this.song.add(0, 'j', bring);
    for (const id of guests) if (own(GUESTS, id)) this.song.add(0, 'g', id);
  }
  get bar() { return Math.floor(this.time / this.tune.barTime); }
  get progress() { return clamp(this.time / this.tune.length); }
  say(type, more) { this.events.push({ type, ...more }); }
  // Puts something in the song from the next step that has not been told yet.
  note(kind, value) { this.song.add(this.next, kind, value); }

  step(dt) {
    if (this.over) return;
    this.time += dt;
    this.fly(dt);
    this.meet(dt);
    this.hunt(dt);
    this.play();
    if (!this.home && this.bar >= this.tune.bars - HOME_BARS) {
      this.home = true;
      this.say('home');
    }
    if (this.time > this.tune.length + 2.5) {
      this.over = true;
      this.say('over');
    }
  }

  // ---- flying ----
  // What to steer to get somewhere.
  aim(x, y, z) {
    const off = turnBetween(this.a, Math.atan2(x - this.x, this.z - z)), far = Math.hypot(x - this.x, z - this.z);
    // Too near to turn to: fly on, and come back.
    return { turn: far < (this.home ? 12 : 45) && Math.abs(off) > 1 ? 0 : clamp(off * 1.9, -1, 1), climb: clamp((y - this.y) / 11, -1, 1), off, far };
  }
  // The best thing to fly to next: { x, y, z } and what it is. `only` roosts, for a flock that nobody steers.
  goal(only = false) {
    const { lake } = this.evening, found = [];
    if (this.home) return { x: lake.x, z: lake.z, y: 30, home: true };
    const add = (x, y, z, more) => {
      const { off, far } = this.aim(x, y, z);
      found.push({ x, y, z, cost: far * (1 + Math.abs(off) * 0.35) * (more.place ? 1 : more.trail ? 0.8 : 1.4), ...more });
    };
    for (const p of this.places) if (!p.joined) add(p.x, p.y + 46, p.z, { place: p });
    if (only && found.length) return found.sort((a, b) => a.cost - b.cost)[0];
    for (const t of this.trails) {
      if (t.known) continue;
      const n = t.notes.find(m => !m.got);
      if (n) add(n.x, n.y, n.z, { trail: t });
    }
    if (this.guest && !this.guest.joined) add(this.guest.x, this.guest.y, this.guest.z, { guest: true });
    if (found.length < 3) for (const s of this.strays) if (!s.joined) add(s.x, s.y, s.z, { stray: s });
    return found.sort((a, b) => a.cost - b.cost)[0] ?? { x: lake.x, z: lake.z, y: 60 };
  }
  fly(dt) {
    let { turn, climb } = this;
    const { lake } = this.evening;
    // A flock that nobody steers drifts to the next roost by itself, without hurry. The tunes are for those who fly.
    this.idle = Math.abs(turn) + Math.abs(climb) > 0.05 || this.hold ? 0 : this.idle + dt;
    const led = this.home ? 1 : smooth(1.5, 5, this.idle) * 0.4;
    if (led) {
      const goal = this.goal(true), to = this.aim(goal.x, goal.y, goal.z);
      turn = mix(turn, to.turn, led);
      climb = mix(climb, to.climb, led);
    }
    // Small hands steer roughly, so a roost that is nearly ahead draws the flock a little.
    if (!this.home) for (const p of this.places) {
      if (p.joined) continue;
      const { off, far, turn: pull } = this.aim(p.x, p.y, p.z);
      if (far < 210 && Math.abs(off) < 1.2) turn += pull * 0.45;
    }
    // Nothing is lost beyond the hills: it turns back by itself.
    const far = Math.hypot(this.x, this.z), out = smooth(AREA, AREA + 130, far);
    if (out && !this.home) turn = mix(turn, this.aim(0, 0, 0).turn, out);

    this.hands(dt);
    this.rate = approach(this.rate, clamp(turn, -1, 1) * TURN * (1 + this.gather * 0.5) * (this.home ? 1.3 * Math.max(1, this.speed / SPEED) : 1), 3.5, dt);
    this.a = mod(this.a + this.rate * dt, Math.PI * 2);
    const ground = Math.max(0, this.evening.land(this.x, this.z)) + LOW + this.roofs(this.x, this.z);
    let low = ground, wanted = clamp(climb, -1, 1) * 17;
    let speed = SPEED * (1 - this.gather * 0.28) + this.boost * 24 - this.rise * 0.25;
    if (this.home) {
      // However far it is, it gets there as the music does.
      const left = Math.max(0.5, this.tune.length - this.tune.barTime * 2 - this.time), gone = Math.hypot(lake.x - this.x, lake.z - this.z);
      speed = clamp(gone / left, this.landing ? 10 : 15, 75);
      if (this.bar >= this.tune.bars - 3) this.landing = Math.min(1, this.landing + dt / (this.tune.barTime * 2.5));
      if (this.landing) { low = 5; wanted = -14; }
    }
    this.speed = approach(this.speed, speed, 2, dt);
    this.rise = approach(this.rise, wanted, 3, dt);
    this.x += Math.sin(this.a) * this.speed * dt;
    this.z -= Math.cos(this.a) * this.speed * dt;
    this.y += this.rise * dt;
    if (this.y < low) { this.y = approach(this.y, low, 4, dt); this.rise = Math.max(0, this.rise); }
    if (this.y > HIGH) { this.y = approach(this.y, HIGH, 4, dt); this.rise = Math.min(0, this.rise); }
    this.wild = approach(this.wild, clamp(Math.abs(this.rate) / TURN * 0.85 + Math.abs(this.rise) / 45 + this.boost * 0.6), 1.4, dt);
  }
  // Roofs are higher than fields.
  roofs(x, z) {
    let most = 0;
    for (const p of this.places) most = Math.max(most, 20 * (1 - smooth(14, 55, Math.hypot(p.x - x, p.z - z))));
    return most;
  }
  // Held, the flock draws together. Let go, it bursts open.
  hands(dt) {
    const hold = this.hold && !this.home;
    this.boost = Math.max(0, this.boost - dt / 1.8);
    this.gather = approach(this.gather, hold ? 1 : 0, hold ? 5 : 7, dt);
    if (hold) {
      const before = this.charge;
      this.charge = Math.min(1, this.charge + dt / 1.7);
      if (before < 1 && this.charge === 1) this.say('full');
    } else if (this.charge) {
      const strength = Math.round(this.charge * 10) / 10;
      this.charge = 0;
      if (strength < 0.3) return;
      this.boost = strength;
      // On the next beat.
      let n = this.tune.stepAt(this.time);
      while (n % PER_BEAT) n++;
      if (n < this.tune.steps) this.say('notes', { at: this.tune.time(n), notes: this.song.add(n, 'b', strength) });
      if (strength === 1 && this.stars.length < 40) {
        // It shakes a star loose, over where the flock is going.
        const k = this.stars.length;
        this.stars.push({ a: this.a + ((k * 0.618) % 1 - 0.5) * 0.9, e: 0.35 + ((k * 0.382) % 1) * 0.6 });
      }
      this.say('burst', { strength, star: strength === 1 });
    }
  }

  // ---- finding ----
  meet(dt) {
    if (this.home) return;
    const near = (o, wide) => Math.hypot(o.x - this.x, o.z - this.z) < wide;
    for (const p of this.places) {
      if (p.joined || !near(p, REACH)) continue;
      p.joined = true;
      this.birds += p.n;
      this.note('j', p.id);
      // Time to listen.
      this.idle = Math.min(this.idle, -14);
      this.say('join', { place: p, n: p.n });
    }
    for (const s of this.strays) {
      if (s.joined || !near(s, 32) || Math.abs(s.y - this.y) > 42) continue;
      s.joined = true;
      this.birds += s.n;
      this.say('stray', { stray: s, n: s.n });
    }
    for (const t of this.trails) if (!t.known) this.follow(t, dt);
    const g = this.guest;
    if (g && !g.joined) {
      // It flies round and round, waiting to be asked.
      g.turn += dt * 0.5;
      const { guestAt } = this.evening;
      g.x = guestAt.x + Math.sin(g.turn) * 30;
      g.z = guestAt.z - Math.cos(g.turn) * 30;
      if (near(g, 30) && Math.abs(g.y - this.y) < 45) {
        g.joined = true;
        this.birds++;
        this.note('g', g.id);
        this.say('guest', { id: g.id });
      }
    }
    if (this.away && this.time > this.back) {
      this.birds += this.away;
      this.say('return', { n: this.away });
      this.away = 0;
    }
  }
  follow(trail, dt) {
    for (const n of trail.notes) {
      if (n.got) {
        // Missed ones are to be had later, so what was caught comes back as well.
        if (this.time > n.got + 22) n.got = 0;
        continue;
      }
      const d = Math.hypot(n.x - this.x, n.z - this.z), up = n.y - this.y;
      if (d > 15 || Math.abs(up) > 17) continue;
      n.got = this.time;
      const step = this.tune.stepAt(this.time);
      if (step < this.tune.steps) this.say('notes', { at: this.tune.time(step), notes: this.song.add(step, 'p', n.degree), caught: true });
      this.say('mote', { x: n.x, y: n.y, z: n.z, slot: trail.slot });
      if (trail.notes.filter(m => m.got).length < Math.ceil(trail.notes.length * 0.6)) continue;
      trail.known = true;
      this.note('k', trail.slot);
      this.say('learn', { slot: trail.slot, all: this.trails.every(t => t.known) });
      return;
    }
  }

  // ---- the falcon ---- She circles for four bars and then stoops. Together they confuse her. Apart, some flee and soon come back.
  hunt(dt) {
    const h = this.hunter;
    if (!h || h.state === 'gone') return;
    const { barTime } = this.tune, from = this.evening.falcon * barTime, strike = from + barTime * 4, t = this.time;
    if (h.state === 'waiting') {
      if (t < from) return;
      h.state = 'circling';
      this.note('d', 1);
      this.say('falcon');
    }
    const turn = t * 1.1, k = smooth(strike - 1.5, strike, t);
    if (h.state === 'circling') {
      h.k = k;
      h.x = this.x + Math.sin(turn) * 48 * (1 - k);
      h.z = this.z + Math.cos(turn) * 48 * (1 - k);
      h.y = this.y + mix(38, 0, k * k);
      if (t < strike) return;
      h.state = 'leaving';
      h.until = t + 7;
      h.a = this.a + 1.9;
      this.note('d', 0);
      if (this.gather > 0.55) {
        this.birds += 15;
        this.say('dodge', { n: 15 });
      } else {
        this.away = Math.floor(this.birds * 0.3);
        this.birds -= this.away;
        this.back = t + 9;
        this.say('scatter', { n: this.away });
      }
      return;
    }
    h.x += Math.sin(h.a) * 42 * dt;
    h.z -= Math.cos(h.a) * 42 * dt;
    h.y += 13 * dt;
    if (t > h.until) h.state = 'gone';
  }

  // ---- music ----
  play() {
    const { tune, song } = this;
    while (this.next < tune.steps && tune.time(this.next) < this.time + LEAD) {
      if (this.next % PER_BEAT === 0) song.beat((this.y - 24) / 78, this.wild, this.gather);
      const notes = song.notes(this.next);
      if (notes.length) this.say('notes', { at: tune.time(this.next), notes });
      this.next++;
    }
  }
}
