// Knight Mail: the rules, without page, drawing or sound. Every number to balance is in this file.
// Distances are metres, times are seconds. `x` runs along the road, `y` is height above it.

const MOVE = {
  gravity: 39, jump: 12.5, // 2 m high, 0.64 s in the air
  plunge: -24, bounce: 10.5,
  slide: 0.5, strike: 0.16, rest: 0.34, reach: 1.9,
  buffer: 0.14, // a press this much too early still counts
  safe: 1.3, // after being hurt
  float: 0.28, // Swan feather
};
const TALL = 1.6, LOW = 0.7, HALF = 0.22;
const speedAt = x => 5.6 + 3 * (1 - Math.exp(-x / 900));

// What stands on the road. `y` to `y + h` is what hurts. `by` is the move that answers it, and gives it its colour.
const THINGS = {
  pit: { by: 'jump' },
  brazier: { by: 'jump', w: 0.8, y: 0, h: 0.75 },
  beam: { by: 'slide', w: 0.5, y: 0.95, h: 3 },
  barrels: { by: 'strike', w: 0.9, y: 0, h: 3, breaks: true },
  footpad: { by: 'strike', w: 0.6, y: 0, h: 1.4, foe: true, breaks: true, stomp: true },
  shield: { by: 'jump', w: 0.8, y: 0, h: 1.45, foe: true, stomp: true },
  ogre: { by: 'slide', w: 0.7, y: 0.95, h: 3, foe: true },
  archer: { by: 'strike', w: 0.6, y: 0, h: 1.4, foe: true, breaks: true, stomp: true },
  arrow: { by: 'strike', w: 0.7, y: 0.95, h: 0.2, breaks: true },
  box: { by: 'strike', w: 0.5, y: 0.8, h: 0.6, letter: true },
  high: { by: 'jump', w: 0.5, y: 2.6, h: 0.6, letter: true },
  stamp: { w: 0.5, h: 0.4 },
};
const ARROW = { speed: 7, see: 1.35, draw: 0.35 };

// Patterns: when each thing comes, in seconds from the start, so they stay the same as the knight speeds up.
// `from` is the road number from which it appears anywhere. A road's own patterns appear on it at once.
// tools/balance.mjs proves that every pattern, and every pair of them, can be passed unhurt without any kit.
const pattern = (id, from, roads, ...parts) => ({ id, from, roads, parts });
const PATTERNS = [
  pattern('footpad', 0, 'market', [0, 'footpad']),
  pattern('brazier', 0, 'bridge', [0, 'brazier']),
  pattern('beam', 0, 'bridge wood', [0, 'beam']),
  pattern('barrels', 0, 'market', [0, 'barrels']),
  pattern('pit', 0, 'bridge', [0, 'pit', 0.34]),
  pattern('letter', 0, 'market cloister', [0, 'box']),
  pattern('high letter', 0, 'market cloister', [0, 'brazier'], [0.14, 'high']),
  pattern('shield', 1, 'wall', [0, 'shield']),
  pattern('ogre', 1, 'wood', [0, 'ogre']),
  pattern('archer', 1, 'gibbet', [0.9, 'archer']),
  pattern('two footpads', 1, 'market', [0, 'footpad'], [0.5, 'footpad']),
  pattern('hop and duck', 1, 'bridge', [0, 'brazier'], [0.85, 'beam']),
  pattern('duck and hop', 1, 'bridge wood', [0, 'beam'], [0.7, 'brazier']),
  pattern('smash and hop', 1, 'market', [0, 'barrels'], [0.6, 'brazier']),
  pattern('ambush', 1, 'market bridge', [0, 'pit', 0.34], [0.8, 'footpad']),
  pattern('two shields', 2, 'wall', [0, 'shield'], [0.52, 'shield']),
  pattern('shield and pit', 2, 'wall', [0, 'shield'], [0.6, 'pit', 0.3]),
  pattern('shield and letter', 2, 'wall', [0, 'shield'], [0.3, 'high']),
  pattern('ogre and footpad', 2, 'wood', [0, 'ogre'], [0.6, 'footpad']),
  pattern('two ogres', 2, 'wood', [0, 'ogre'], [0.75, 'ogre']),
  pattern('wide pit', 2, 'bridge', [0, 'pit', 0.46]),
  pattern('archer behind fire', 2, 'gibbet', [0, 'brazier'], [1.6, 'archer']),
  pattern('two archers', 3, 'gibbet', [0.9, 'archer'], [1.8, 'archer']),
  pattern('rough company', 3, 'market', [0, 'footpad'], [0.55, 'barrels'], [1.15, 'footpad']),
  pattern('two pits', 3, 'bridge', [0, 'pit', 0.3], [0.98, 'pit', 0.3]),
  pattern('three shields', 3, 'wall', [0, 'shield'], [0.52, 'shield'], [1.04, 'shield']),
  pattern('gatehouse', 3, 'wood wall', [0, 'beam'], [0.85, 'shield']),
];
const OPENING = ['footpad', 'brazier', 'beam', 'letter', 'barrels', 'pit']; // the first things on every run

// Roads. `pay` multiplies stamps, `gap` the time between patterns, `heal` gives hearts back at the signpost.
const ROADS = [
  { id: 'row', name: 'Post Office Row', text: 'A bit of everything', pay: 1, gap: 1.1 },
  { id: 'cloister', name: 'Quiet Cloister', text: 'Few foes, one heart back', pay: 1, gap: 1.5, heal: 1 },
  { id: 'market', name: 'Market Street', text: 'Footpads and letterboxes', pay: 2, gap: 1.1 },
  { id: 'bridge', name: 'Broken Bridge', text: 'Pits, fires and beams', pay: 2, gap: 1.05 },
  { id: 'wall', name: 'Shield Wall', text: 'Shields to stamp on', pay: 3, gap: 1 },
  { id: 'wood', name: 'Ogre Wood', text: 'Ogres to slide under', pay: 3, gap: 1 },
  { id: 'gibbet', name: 'Gibbet Hill', text: 'Archers', pay: 3, gap: 1 },
];
const ROAD_LENGTH = 150;
const MIN_GAP = 0.6;
const gapAt = (x, road) => Math.max(MIN_GAP, (0.62 + 0.6 * Math.exp(-x / 700)) * road.gap);

// Sir Render: a duel at the end of the second road, and of every third one after it. Each stroke has one answer.
const STROKES = { high: 'slide', low: 'jump', thrust: 'strike' };
const DUEL = {
  every: 3, enter: 1.2, rest: 0.45, open: 1.3, hit: 0.1, prize: 30,
  strokes: n => Math.min(8, 3 + n), wind: n => Math.max(0.56, 0.9 - 0.07 * n),
  feints: n => (n < 2 ? 0 : Math.min(0.5, 0.15 * n)),
};

const FIRST = 0.13; // a blow this close to being hit is First Class
const HEARTS = 3;
const HEAL_EVERY = 20;
const timesAt = streak => Math.min(4, 1 + Math.floor(streak / 10));

// Kit changes how a run plays. Only a few pieces can be worn at once.
const KIT = [
  { id: 'heels', name: 'Spring heels', cost: 150, text: 'Jump a second time in the air.' },
  { id: 'greaves', name: 'Greased greaves', cost: 300, text: 'Slide straight through footpads and archers.' },
  { id: 'sender', name: 'Return to sender', cost: 500, text: 'Foes you strike fly down the road and bowl over whatever is next.' },
  { id: 'buckler', name: 'Buckler', cost: 750, text: 'Takes a blow for you. Beat 8 foes to get it back.' },
  { id: 'feather', name: 'Swan feather', cost: 900, text: 'Striking in the air holds you up for a moment.' },
  { id: 'boots', name: 'Lead boots', cost: 1200, text: 'Diving to the ground flattens everything just ahead, even fires.' },
  { id: 'glass', name: 'Hourglass', cost: 1500, text: 'First Class blows slow time for a second.' },
  { id: 'cash', name: 'Cash on delivery', cost: 2000, text: 'Twice the stamps, but you run with a single heart.' },
];
// Bought once, and always on.
const EXTRAS = [
  { id: 'pocket', name: 'Third pocket', cost: 1200, text: 'Wear three pieces of kit instead of two.' },
  { id: 'heart', name: 'Stout heart', cost: 2500, text: 'Start with four hearts.' },
];
const SHOP = [...KIT, ...EXTRAS];
const pocketsWith = owned => (owned.includes('pocket') ? 3 : 2);

class Run {
  // `course` is a fixed list of patterns, for the check. Otherwise the road goes on for ever.
  constructor({ seed = 1, worn = [], owned = [], start = 0, course = null, gap = MIN_GAP } = {}) {
    this.chance = dice(seed);
    this.kit = Object.fromEntries(KIT.map(k => [k.id, worn.includes(k.id)]));
    this.maxHearts = this.kit.cash ? 1 : HEARTS + (owned.includes('heart') ? 1 : 0);
    this.hearts = this.maxHearts;
    this.start = start;
    this.x = start;
    this.time = 0;
    this.y = 0; this.vy = 0;
    this.sliding = 0; this.striking = 0; this.rest = 0; this.safe = 0; this.floating = 0; this.slow = 0;
    this.plunging = false; this.leaps = 0; this.floats = 0;
    this.want = null; this.wantFor = 0;
    this.guard = this.kit.buckler; this.guardIn = 0;
    this.streak = 0; this.bestStreak = 0; this.stamps = 0; this.beaten = 0; this.letters = 0; this.firsts = 0; this.hurts = 0;
    this.over = false; this.killer = null;
    this.things = []; this.events = [];
    this.road = ROADS[0]; this.roadNumber = 0; this.duels = 0;
    this.sign = null; this.duel = null;
    this.last = null; this.opening = [...OPENING];
    this.course = course;
    this.cursor = start + 2.6 * this.speed;
    this.roadEnd = start + ROAD_LENGTH;
    if (course) for (const id of course) this.lay(PATTERNS.find(p => p.id === id), gap);
    else this.fill();
  }
  get speed() { return speedAt(this.x); }
  get distance() { return Math.floor(this.x - this.start); }
  get ground() { return this.y <= 0 && this.vy <= 0; }
  get tall() { return this.sliding > 0 ? LOW : TALL; }
  get times() { return timesAt(this.streak); }

  // For the check, which tries many ways through the same road.
  copy() {
    const other = Object.assign(Object.create(Run.prototype), this);
    other.things = this.things.map(t => ({ ...t }));
    other.events = [];
    return other;
  }

  // --- Building the road ---
  put(kind, x, extra) {
    const { w = 0, y = 0, h = 0 } = THINGS[kind];
    this.things.push({ kind, x, w, y, h, gone: 0, ...extra });
  }
  lay(p, gap) {
    const v = speedAt(this.cursor);
    let end = 0;
    for (const [t, kind, wide = 0] of p.parts) {
      const x = this.cursor + t * v;
      if (kind === 'pit') this.put('pit', x + wide * v / 2, { w: wide * v });
      else this.put(kind, x);
      end = Math.max(end, t + wide);
      if (this.course) continue;
      const middle = x + wide * v / 2;
      if (kind === 'pit' || kind === 'brazier') for (const i of [-1, 0, 1]) this.put('stamp', middle + i * 0.13 * v, { y: i ? 1.75 : 2.15 });
      if (kind === 'beam') for (const i of [-1, 0, 1]) this.put('stamp', x + i * 0.12 * v, { y: 0.15 });
    }
    this.cursor += (end + gap) * v;
  }
  fill() {
    while (!this.sign && this.cursor < this.roadEnd && this.cursor < this.x + 45) {
      const gap = gapAt(this.cursor - this.start, this.road);
      let p;
      if (this.opening.length) p = PATTERNS.find(o => o.id === this.opening[0]), this.opening.shift();
      else {
        const list = [];
        for (const o of PATTERNS) {
          const own = o.roads.split(' ').includes(this.road.id);
          if (o.from > this.roadNumber + (own ? 1 : 0) || o.id === this.last) continue;
          if (this.road.id === 'cloister' && o.from > 1) continue;
          for (let i = own ? 5 : 1; i > 0; i--) list.push(o);
        }
        p = this.chance.pick(list);
      }
      this.last = p.id;
      this.lay(p, gap);
      // A row of stamps in the open, now and then.
      if (this.chance.upTo(3) === 0) {
        const v = speedAt(this.cursor);
        for (let i = 0; i < 4; i++) this.put('stamp', this.cursor + i * 0.1 * v, { y: 0.7 });
        this.cursor += (0.3 + gap / 2) * v;
      }
    }
  }
  placeSign() {
    // The easier road is straight on. The one that pays more needs a jump.
    const easy = this.chance.pick(ROADS.filter(r => r.pay <= 2 && r !== this.road && r.id !== 'row'));
    const hard = this.chance.pick(ROADS.filter(r => r.pay > easy.pay && r !== this.road));
    this.sign = { x: this.x + Math.max(20, 3 * this.speed), up: hard, on: easy };
    this.tell('sign', this.sign);
  }
  takeRoad(road, up) {
    this.road = road;
    this.roadNumber++;
    this.sign = null;
    this.last = null;
    this.cursor = this.x + Math.max(20, 2.4 * this.speed);
    this.roadEnd = this.cursor + ROAD_LENGTH;
    this.tell('road', { road, up });
    if (road.heal) this.heal(road.heal);
    this.fill();
  }

  // --- Moves ---
  press(move) {
    if (this.over) return;
    this.want = move;
    this.wantFor = MOVE.buffer;
    this.tryMove();
  }
  tryMove() {
    if (!this.want || !this[this.want]()) return;
    this.want = null;
  }
  jump() {
    // Just over the edge of a pit it still works.
    if (this.y <= 0 && this.vy <= 0 && this.y > -0.35) this.leaps = 0;
    else if (this.kit.heels && this.leaps < 1) this.leaps++;
    else return false;
    this.y = Math.max(0, this.y);
    this.vy = MOVE.jump;
    this.sliding = 0; this.plunging = false; this.floats = 0; this.floating = 0;
    this.tell('jump', { again: this.leaps > 0 });
    return true;
  }
  slide() {
    if (this.y < 0) return false;
    if (this.ground) {
      this.sliding = MOVE.slide;
      this.slidAt = this.time;
      this.tell('slide');
      return true;
    }
    if (this.plunging) return false;
    this.plunging = true;
    this.floating = 0;
    this.vy = MOVE.plunge;
    this.tell('plunge');
    return true;
  }
  strike() {
    if (this.rest > 0) return false;
    this.striking = MOVE.strike;
    this.rest = MOVE.rest;
    this.struckAt = this.time;
    if (this.kit.feather && this.y > 0 && !this.plunging && !this.floats) { this.floats = 1; this.floating = MOVE.float; this.vy = 0; }
    this.tell('strike');
    return true;
  }

  // --- What happens ---
  tell(type, data) { this.events.push({ type, ...data }); }
  earn(n, times = this.times) {
    const sum = n * this.road.pay * times * (this.kit.cash ? 2 : 1);
    this.stamps += sum;
    return sum;
  }
  heal(n) {
    if (this.hearts >= this.maxHearts) return;
    this.hearts = Math.min(this.maxHearts, this.hearts + n);
    this.tell('heal');
  }
  addStreak(n) {
    const before = this.streak;
    this.streak += n;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    if (Math.floor(before / HEAL_EVERY) < Math.floor(this.streak / HEAL_EVERY)) this.heal(1);
  }
  // `how` is strike, stomp, slide, thump, bowl or arrow.
  beat(t, how, first = false) {
    const type = THINGS[t.kind];
    t.gone = this.time || 1e-6;
    t.how = how;
    if (t.kind === 'arrow') {
      // Back to the archer, who is always the next one along.
      t.back = true;
      t.gone = 0;
      this.tell('return', { x: t.x, first });
      if (first) this.firstClass();
      return;
    }
    if (type.letter) this.letters++;
    if (type.foe) {
      this.beaten++;
      if (this.kit.buckler && !this.guard && --this.guardIn <= 0) { this.guard = true; this.tell('guard'); }
    }
    this.addStreak(first ? 2 : 1);
    const sum = this.earn((type.letter ? 3 : type.foe ? 2 : 1) * (first ? 2 : 1));
    this.tell('beat', { kind: t.kind, how, first, x: t.x, y: t.y, h: t.h, sum });
    if (first) this.firstClass();
    if (this.kit.sender && how === 'strike' && type.foe) t.flung = this.speed + 11;
  }
  firstClass() {
    this.firsts++;
    if (this.kit.glass) { this.slow = 1; this.tell('slow'); }
  }
  hurt(by) {
    if (this.safe > 0) return;
    this.safe = MOVE.safe;
    this.streak = 0;
    if (this.guard) {
      this.guard = false;
      this.guardIn = 8;
      this.tell('blocked', { by });
      return;
    }
    this.hurts++;
    this.hearts--;
    this.tell('hurt', { by });
    if (this.hearts > 0) return;
    this.over = true;
    this.killer = by;
    this.tell('over', { by });
  }

  step(dt) {
    if (this.over) return;
    if (this.slow > 0) { this.slow -= dt; dt *= 0.6; }
    this.time += dt;
    const v = this.speed;
    this.x += v * dt;
    for (const timer of ['striking', 'rest', 'safe', 'floating']) this[timer] = Math.max(0, this[timer] - dt);
    if (this.sliding > 0) this.sliding = Math.max(0, this.sliding - dt);
    this.fall(dt);
    if (this.want) {
      this.tryMove();
      if ((this.wantFor -= dt) <= 0) this.want = null;
    }
    for (let i = 0; i < this.things.length && !this.over; i++) this.meet(this.things[i], dt, v);
    this.things = this.things.filter(t => t.x + t.w / 2 > this.x - 7 && !(t.gone && this.time - t.gone > 1.4) && t.x < this.x + 90);
    if (this.over || this.course) return;
    if (this.duel) this.fight(dt);
    else if (this.sign) {
      if (this.x >= this.sign.x) this.takeRoad(this.y > 0.3 ? this.sign.up : this.sign.on, this.y > 0.3);
    } else {
      this.fill();
      if (this.cursor >= this.roadEnd && this.x > this.cursor) {
        if (this.roadNumber % DUEL.every === 1 && this.fought !== this.roadNumber) this.challenge();
        else this.placeSign();
      }
    }
  }
  fall(dt) {
    const pit = this.things.find(t => t.kind === 'pit' && Math.abs(t.x - this.x) < t.w / 2);
    const wasUp = this.y > 0;
    if (this.floating > 0) this.vy = 0;
    else if (this.y !== 0 || this.vy > 0 || pit) {
      this.vy -= MOVE.gravity * dt;
      this.y += this.vy * dt;
    }
    if (this.y > 0 || (pit && this.y > -1.1)) return;
    if (this.y < -0.35) {
      // Down the pit, or against its far side: out again, at a price.
      this.hurt('pit');
      this.y = 0; this.vy = MOVE.jump; this.plunging = false; this.sliding = 0; this.leaps = 0;
      this.tell('climb');
      return;
    }
    this.y = 0; this.vy = 0; this.leaps = 0; this.floats = 0;
    if (!wasUp && !this.plunging) return;
    this.tell('land', { hard: this.plunging });
    if (this.plunging && this.kit.boots) {
      this.tell('thump');
      for (const t of this.things) if (!t.gone && t.kind !== 'pit' && t.kind !== 'stamp' && t.kind !== 'beam' && !THINGS[t.kind].letter && !t.back && t.x > this.x - 0.5 && t.x - t.w / 2 < this.x + 4) this.beat(t, 'thump');
    }
    this.plunging = false;
  }
  meet(t, dt, v) {
    const type = THINGS[t.kind];
    if (t.flung) {
      t.x += t.flung * dt;
      const next = this.things.find(o => !o.gone && (THINGS[o.kind].foe || o.kind === 'barrels') && Math.abs(o.x - t.x) < 0.7);
      if (next) { this.beat(next, 'bowl'); next.flung = t.flung; t.flung = 0; }
    }
    if (t.gone || t.kind === 'pit') return;
    if (t.kind === 'stamp') {
      if (Math.abs(t.x - this.x) < 0.55 && t.y < this.y + this.tall + 0.35 && t.y + t.h > this.y - 0.35) { t.gone = -1; this.tell('stamp', { x: t.x, y: t.y, sum: this.earn(1) }); }
      return;
    }
    if (t.kind === 'archer' && !t.shot) {
      if (t.x - this.x < ARROW.see * v) t.draw = (t.draw ?? 0) + dt;
      if (t.draw >= ARROW.draw) { t.shot = true; this.put('arrow', t.x - 0.6); this.tell('shoot', { x: t.x }); }
    }
    if (t.kind === 'arrow') {
      t.x += (t.back ? v + 14 : -ARROW.speed) * dt;
      if (t.back) {
        const archer = this.things.find(o => o.kind === 'archer' && !o.gone && Math.abs(o.x - t.x) < 0.6);
        if (archer) { t.gone = -1; this.beat(archer, 'arrow'); }
        return;
      }
    }
    const near = t.x - t.w / 2 - (this.x + HALF); // how far ahead its front is
    const beside = near < 0 && t.x + t.w / 2 > this.x - HALF;
    if (this.striking > 0 && near < MOVE.reach && t.x > this.x - 0.3 && t.y < this.y + 1.9 && t.y + t.h > this.y - 0.2) {
      if (type.breaks || type.letter) {
        const closing = t.kind === 'arrow' ? v + ARROW.speed : v;
        this.beat(t, 'strike', near < FIRST * closing);
        return;
      }
      if (type.foe && !t.rang) { t.rang = true; this.tell('clang', { x: t.x, kind: t.kind }); }
    }
    if (!beside || type.letter) return;
    if (type.stomp && this.vy < 0 && this.y > t.h * 0.55 && this.y < t.h + 0.1) {
      const dive = this.plunging;
      this.vy = MOVE.bounce; this.plunging = false; this.leaps = 0; this.floats = 0;
      this.beat(t, 'stomp', dive);
      return;
    }
    if (this.sliding > 0 && type.foe) {
      if (t.kind === 'ogre' ? t.x < this.x : this.kit.greaves && t.kind !== 'shield') this.beat(t, 'slide', t.kind === 'ogre' && t.first);
      else if (t.kind === 'ogre' && t.first === undefined) t.first = this.time - this.slidAt < FIRST + 0.05;
      if (t.gone || t.kind === 'ogre') return;
    }
    if (t.y < this.y + this.tall - 0.05 && t.y + t.h > this.y + 0.1) {
      if (this.safe > 0) return;
      if (t.kind === 'arrow') t.gone = -1;
      this.hurt(t.kind);
    }
  }

  // --- Sir Render ---
  challenge() {
    this.fought = this.roadNumber;
    this.duel = { number: this.duels++, state: 'enter', left: DUEL.enter, answered: 0, need: 0, stroke: null };
    this.duel.need = DUEL.strokes(this.duel.number);
    this.tell('challenge', { number: this.duel.number });
  }
  nextStroke() {
    const d = this.duel, names = Object.keys(STROKES);
    d.state = 'wind';
    d.stroke = this.chance.pick(names);
    d.left = d.wind = DUEL.wind(d.number);
    d.feint = null;
    if (this.chance.fraction() < DUEL.feints(d.number)) {
      d.feint = this.chance.pick(names.filter(n => n !== d.stroke));
      d.left += 0.35;
    }
    this.tell('wind', { stroke: d.feint ?? d.stroke });
  }
  // What he seems to be about to do.
  get threat() {
    const d = this.duel;
    if (!d || d.state !== 'wind') return null;
    return d.feint && d.left > d.wind ? d.feint : d.stroke;
  }
  fight(dt) {
    const d = this.duel, before = d.left;
    d.left -= dt;
    if (d.state === 'open') {
      if (this.striking > 0 && this.struckAt >= d.since) {
        this.duel = null;
        this.beaten++;
        this.addStreak(3);
        const sum = this.earn(DUEL.prize + 10 * d.number, 1);
        this.tell('won', { sum, number: d.number });
        this.heal(1);
        this.placeSign();
        return;
      }
    } else if (d.state === 'wind') {
      if (d.feint && before > d.wind && d.left <= d.wind) this.tell('wind', { stroke: d.stroke, switched: true });
      if (d.left > 0 && d.left < DUEL.hit && d.stroke === 'thrust' && this.striking > 0) d.parried = true;
    }
    if (d.left > 0) return;
    if (d.state === 'enter' || d.state === 'rest') {
      if (d.answered >= d.need) { d.state = 'open'; d.left = DUEL.open; d.since = this.time; d.stroke = null; this.tell('open'); }
      else this.nextStroke();
    } else if (d.state === 'open') {
      d.need = d.answered + 2;
      d.state = 'rest'; d.left = DUEL.rest;
      this.tell('recovered');
    } else {
      const right = d.stroke === 'high' ? this.sliding > 0 : d.stroke === 'low' ? this.y > 0.4 : d.parried || (this.struckAt !== undefined && this.time - this.struckAt < 0.28);
      d.parried = false;
      this.tell('stroke', { stroke: d.stroke, right });
      if (right) { d.answered++; this.addStreak(1); }
      else this.hurt('render');
      d.state = 'rest'; d.left = DUEL.rest;
    }
  }
}

// Plays by itself, behind the title and in the check. `wobble` is how badly it times its moves (seconds),
// `slip` how often it does nothing at all, `bold` how often it takes the harder road, `eager` whether it wants every reward.
class Pilot {
  constructor(run, { wobble = 0, slip = 0, bold = 0.5, eager = true, seed = 1 } = {}) {
    Object.assign(this, { run, wobble, slip, bold, eager });
    this.chance = dice(seed);
    this.minds = new Map();
  }
  mind(key) {
    if (!this.minds.has(key)) {
      if (this.minds.size > 60) this.minds.delete(this.minds.keys().next().value);
      const f = () => this.chance.fraction();
      this.minds.set(key, { off: (f() + f() + f() - 1.5) * 1.6 * this.wobble, slips: f() < this.slip, bold: f() < this.bold });
    }
    return this.minds.get(key);
  }
  play() {
    const run = this.run, v = run.speed;
    if (run.over) return;
    if (run.duel) return this.answer(run.duel);
    if (run.sign) {
      const mind = this.mind(run.sign);
      if (mind.bold && !mind.done && run.sign.x - run.x < 0.3 * v) { mind.done = true; run.press('jump'); }
      return;
    }
    for (const t of run.things) {
      if (t.gone || t.back || t.kind === 'stamp') continue;
      const type = THINGS[t.kind], mind = this.mind(t);
      if (mind.slips || mind.done || (type.letter && !this.eager)) continue;
      const near = t.x - t.w / 2 - run.x - HALF;
      if (near + t.w < -2 * HALF) continue;
      const left = near / (t.kind === 'arrow' ? v + ARROW.speed : v) + mind.off;
      const press = move => { mind.done = true; run.press(move); };
      if (run.kit.greaves && (t.kind === 'footpad' || t.kind === 'archer')) { if (left < 0.14 && run.ground) press('slide'); }
      else if (t.kind === 'shield') {
        // Up in good time, then down on his head.
        if (!mind.up && left < 0.3) {
          mind.up = true;
          if (run.ground) run.press('jump');
        } else if (mind.up && near < 0.1 + mind.off && run.y > 1.1) press('slide');
      } else if (t.kind === 'high') { if (left < 0.12 && run.y > 0.7) press('strike'); }
      else if (type.by === 'jump') { if (left < 0.2 && (run.ground || (run.kit.heels && run.vy < 0 && left < 0.1))) press('jump'); }
      else if (type.by === 'slide') { if (left < 0.14 && run.ground) press('slide'); }
      else if (left < 0.1 + this.wobble) press('strike');
    }
  }
  answer(d) {
    const run = this.run;
    if (d.state === 'open') { if (d.left < DUEL.open - 0.35) run.press('strike'); return; }
    if (d.state !== 'wind') return;
    const mind = this.mind(`${d.number} ${run.time - (d.wind - d.left) | 0} ${d.answered} ${run.hurts}`);
    if (mind.done || mind.slips) return;
    if (d.left + mind.off < (d.stroke === 'high' ? 0.2 : d.stroke === 'low' ? 0.25 : 0.1)) { mind.done = true; run.press(STROKES[d.stroke]); }
  }
}
