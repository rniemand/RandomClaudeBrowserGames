// Counterpane: rules and balance. No drawing, sound or browser features, so Node can play it too.
// One patch of the quilt is one unit. Patch (c, r) covers x from c to c + 1 and z from r to r + 1.

const COLS = 12;
const ROWS = 8;
const TICK = 1 / 30; // the length of every step, in the game and in tools/balance.mjs

const WINKS = 30; // lives
const START_BUTTONS = 220; // money
const LAST_WAVE = 24;
const NIGHT_START = 22 * 60; // 10 pm. Each wave is 20 minutes of the night, so the last one ends at 6 am.
const WAVE_MINUTES = 20;

const HP_GROWTH = 1.13; // per wave, multiplied
const ENDLESS_GROWTH = 1.2; // per wave after the last one
const ARMOUR_POWER = 0.8; // armour grows as (health growth) to this power
const CLEAR_PAY = wave => 25 + wave * 5; // for clearing a wave
const INTEREST = { rate: 0.06, most: 40 }; // on unspent buttons, paid with each cleared wave
const EARLY_PAY = wave => 6 + wave; // for starting a wave while the last one is still out
const SELL_BACK = 0.7;
const STARS = [1, 18, 28]; // winks left for one, two and three stars

// ---------------------------------------------------------------- elements

// Each element does double to one kind of dream and half to another. Dreams of no kind take plain damage.
const ELEMENTS = {
  light: { name: 'Light', beats: 'gloom', poor: 'din' },
  warmth: { name: 'Warmth', beats: 'chill', poor: 'gloom' },
  hush: { name: 'Hush', beats: 'din', poor: 'chill' },
};
const KINDS = { gloom: { name: 'Gloom' }, chill: { name: 'Chill' }, din: { name: 'Din' } };
for (const [id, e] of Object.entries(ELEMENTS)) {
  KINDS[e.beats].weakTo = id;
  KINDS[e.poor].resists = id;
}
const STRONG = 2;
const POOR = 0.5;

// Something with two elements is strong against two kinds and poor against the third.
function matchup(elements, kind) {
  if (elements.some(id => ELEMENTS[id].beats === kind)) return STRONG;
  return elements.some(id => ELEMENTS[id].poor === kind) ? POOR : 1;
}

// ---------------------------------------------------------------- the player's things

// Every form a thing can take. `next` lists the upgrades and `cost` is the price of reaching this form.
// attack: pin (straight, can miss), beam (instant), lob (lands on an area), pulse (all in range), star (follows its target)
const FORMS = {
  pin1: { name: 'Pincushion', cost: 60, elements: [], attack: 'pin', dmg: 7, rate: 1.5, range: 2.3, pierce: 1, shots: 1, next: ['pin2'], text: 'Quick pins. No element, so nothing resists it but armour.' },
  pin2: { name: 'Stuffed pincushion', cost: 70, elements: [], attack: 'pin', dmg: 11, rate: 2, range: 2.5, pierce: 2, shots: 1, next: ['needle', 'volley'], text: 'More and sharper pins. Each goes through two.' },
  needle: { name: 'Darning needle', cost: 200, elements: [], attack: 'pin', dmg: 40, rate: 0.8, range: 3.8, pierce: 4, shots: 1, pointed: true, text: 'Long reach. Goes through four and ignores armour.' },
  volley: { name: 'Pin volley', cost: 200, elements: [], attack: 'pin', dmg: 11, rate: 1.6, range: 2.6, pierce: 2, shots: 4, text: 'Four pins at once. Poor against armour.' },

  lamp1: { name: 'Night-light', cost: 90, elements: ['light'], attack: 'beam', dmg: 15, rate: 1.05, range: 2.7, next: ['lamp2'], text: 'A steady beam at one dream. Never misses.' },
  lamp2: { name: 'Bright night-light', cost: 100, elements: ['light'], attack: 'beam', dmg: 28, rate: 1.25, range: 2.9, next: ['lighthouse', 'candelabra', 'mobile'], text: 'A stronger beam with a little more reach.' },
  lighthouse: { name: 'Lighthouse', cost: 240, elements: ['light'], attack: 'beam', dmg: 64, rate: 1, range: 4.2, text: 'Heavy beams that reach half the bed.' },

  tea1: { name: 'Teapot', cost: 110, elements: ['warmth'], attack: 'lob', dmg: 15, rate: 0.6, range: 2.5, splash: 0.9, next: ['tea2'], text: 'Lobs hot tea that splashes a whole group.' },
  tea2: { name: 'Family teapot', cost: 120, elements: ['warmth'], attack: 'lob', dmg: 27, rate: 0.7, range: 2.7, splash: 1, next: ['samovar', 'candelabra', 'cocoa'], text: 'Bigger, hotter splashes.' },
  samovar: { name: 'Samovar', cost: 260, elements: ['warmth'], attack: 'lob', dmg: 58, rate: 0.85, range: 3, splash: 1.25, burn: 0.5, text: 'Huge splashes that go on scalding.' },

  box1: { name: 'Music box', cost: 100, elements: ['hush'], attack: 'pulse', dmg: 7, rate: 0.75, range: 1.8, slow: 0.3, next: ['box2'], text: 'Soothes and slows everything close by.' },
  box2: { name: 'Fine music box', cost: 110, elements: ['hush'], attack: 'pulse', dmg: 14, rate: 0.85, range: 2, slow: 0.35, next: ['gramophone', 'mobile', 'cocoa'], text: 'A louder tune that slows more.' },
  gramophone: { name: 'Gramophone', cost: 250, elements: ['hush'], attack: 'pulse', dmg: 29, rate: 1, range: 2.4, slow: 0.42, napEvery: 5, nap: 1, text: 'Every fifth bar sends dreams to sleep for a second.' },

  candelabra: { name: 'Candelabra', cost: 260, elements: ['light', 'warmth'], attack: 'beam', dmg: 12, rate: 5, range: 2.7, ramp: 0.12, rampMost: 4, text: 'Burns hotter the longer it stays on one dream.' },
  mobile: { name: 'Star mobile', cost: 260, elements: ['light', 'hush'], attack: 'star', dmg: 34, rate: 0.9, range: 3.1, shots: 4, text: 'Four stars at a time, and each chases its own dream.' },
  cocoa: { name: 'Cocoa mug', cost: 260, elements: ['warmth', 'hush'], attack: 'lob', dmg: 22, rate: 0.5, range: 2.7, splash: 1.1, puddle: { dps: 26, last: 3.2, slow: 0.45 }, text: 'Leaves sticky puddles that slow and scald.' },
};
// Every finished form can be improved once more.
const FINEST = { cost: 1.7, dmg: 1.75, range: 0.25 };
for (const [id, f] of Object.entries(FORMS)) {
  if (f.next) continue;
  f.next = [`${id}+`];
  FORMS[`${id}+`] = {
    ...f,
    name: `Heirloom ${f.name.toLowerCase()}`,
    cost: Math.round((f.cost * FINEST.cost) / 10) * 10,
    dmg: f.dmg * FINEST.dmg,
    range: f.range + FINEST.range,
    puddle: f.puddle && { ...f.puddle, dps: f.puddle.dps * FINEST.dmg },
    next: [],
    look: id,
    text: 'Three quarters more damage and a longer reach.',
  };
}
for (const [id, f] of Object.entries(FORMS)) {
  f.id = id;
  f.look ||= id;
}
// What can be placed on an empty patch. On a quilt with `drip` set, each arrives before wave `from`.
const SHOP = [
  { form: 'pin1', from: 1 },
  { form: 'lamp1', from: 3 },
  { form: 'box1', from: 5 },
  { form: 'tea1', from: 7 },
];
const AIMS = { first: 'First', last: 'Last', strong: 'Toughest', match: 'Best match' };

// ---------------------------------------------------------------- bad dreams

const FOES = {
  fret: { name: 'Fret', hp: 17, speed: 1.1, pay: 4, harm: 1, size: 0.24, text: 'Small everyday worries. They come in crowds.' },
  bogle: { name: 'Bogle', kind: 'gloom', hp: 42, speed: 0.95, pay: 7, harm: 1, size: 0.28, text: 'A shape in the dark.' },
  whatif: { name: 'What-if', hp: 40, speed: 0.85, pay: 5, harm: 4, size: 0.36, breaks: ['whatif2', 2], text: 'Pop one and two smaller ones climb out. Twice.' },
  whatif2: { name: 'Smaller what-if', hp: 20, speed: 1.1, pay: 2, harm: 2, size: 0.27, breaks: ['whatif3', 2] },
  whatif3: { name: 'Smallest what-if', hp: 9, speed: 1.4, pay: 1, harm: 1, size: 0.19 },
  racket: { name: 'Racket', kind: 'din', hp: 32, speed: 1.75, pay: 6, harm: 1, size: 0.27, text: 'Loud and very quick.' },
  shiver: { name: 'Shiver', kind: 'chill', hp: 92, speed: 0.68, pay: 10, harm: 2, size: 0.34, steady: true, text: 'Slow but tough. Too cold already to be slowed.' },
  moth: { name: 'Moth', hp: 40, speed: 0.8, pay: 7, harm: 1, size: 0.3, flies: true, text: 'Ignores the path and flies straight for the pillow.' },
  knot: { name: 'Knot', hp: 78, speed: 0.75, pay: 11, harm: 2, size: 0.32, armour: 7, text: 'Armoured: every hit loses the same amount, so hit it hard, not often.' },
  under: { name: 'The Thing Under the Bed', kind: 'gloom', boss: true, hp: 520, speed: 0.5, pay: 90, harm: 8, size: 0.62, brood: ['fret', 2.4], text: 'Frets keep crawling out from beneath it.' },
  draught: { name: 'The Draught', kind: 'chill', boss: true, hp: 900, speed: 0.55, pay: 140, harm: 10, size: 0.6, steady: true, hurry: { reach: 2.2, by: 1.4 }, text: 'Blows along everything near it, and cannot be slowed.' },
  mare: { name: 'The Night Mare', kind: 'gloom', boss: true, hp: 1150, speed: 0.55, pay: 300, harm: 30, size: 0.7, shifts: ['gloom', 'chill', 'din'], shiftEvery: 5, gallop: 1.5, text: 'Changes its kind every few seconds and gallops when hurt.' },
};
for (const [id, f] of Object.entries(FOES)) f.id = id;

// Each wave is a list of [dream, how many, seconds between them, seconds before the first].
const WAVES = [
  [['fret', 8, 1.3, 0]],
  [['fret', 16, 0.8, 0]],
  [['bogle', 6, 1.7, 0], ['fret', 8, 0.8, 5]],
  [['whatif', 4, 2.6, 0], ['fret', 8, 0.7, 6]],
  [['racket', 9, 1.2, 0], ['fret', 6, 0.7, 5]],
  [['bogle', 9, 1.2, 0], ['racket', 6, 1, 6]],
  [['shiver', 6, 2.1, 0], ['fret', 12, 0.6, 5]],
  [['under', 1, 1, 0], ['bogle', 7, 1.4, 5]],
  [['whatif', 8, 1.7, 0], ['racket', 9, 1, 6]],
  [['moth', 9, 1.4, 0], ['shiver', 6, 1.8, 3]],
  [['shiver', 8, 1.6, 0], ['racket', 12, 0.8, 6]],
  [['knot', 6, 1.9, 0], ['fret', 24, 0.45, 5]],
  [['bogle', 14, 0.9, 0], ['whatif', 8, 1.5, 4]],
  [['racket', 16, 0.7, 0], ['moth', 12, 1, 4]],
  [['knot', 9, 1.4, 0], ['shiver', 9, 1.5, 3]],
  [['draught', 1, 1, 2], ['shiver', 6, 1.6, 0], ['racket', 14, 0.7, 7]],
  [['fret', 55, 0.24, 0], ['knot', 8, 1.5, 4]],
  [['bogle', 24, 0.65, 0], ['moth', 13, 0.9, 5]],
  [['whatif', 18, 0.95, 0], ['shiver', 9, 1.5, 4]],
  [['racket', 32, 0.42, 0], ['knot', 11, 1.2, 4]],
  [['shiver', 18, 0.9, 0], ['moth', 18, 0.8, 5]],
  [['under', 2, 7, 0], ['bogle', 18, 0.8, 3], ['racket', 14, 0.7, 9]],
  [['knot', 9, 1.2, 0], ['whatif', 8, 1.4, 3], ['shiver', 8, 1.3, 6], ['racket', 14, 0.7, 9]],
  [['mare', 1, 1, 3], ['fret', 30, 0.5, 0], ['bogle', 8, 1.2, 9], ['shiver', 6, 1.6, 9], ['racket', 10, 0.9, 12]],
];

// After the last wave the night goes on: two or three groups each time, and a boss every fourth wave.
function waveGroups(n) {
  if (n <= LAST_WAVE) return WAVES[n - 1];
  const mix = ['bogle', 'racket', 'shiver', 'knot', 'whatif', 'moth'];
  const counts = { bogle: 24, racket: 28, shiver: 17, knot: 14, whatif: 15, moth: 18 };
  const extra = n - LAST_WAVE;
  const pick = i => mix[(extra * 5 + i * (1 + (extra % 3))) % mix.length];
  const groups = [0, 1].map(i => [pick(i), counts[pick(i)], 14 / counts[pick(i)], i * 4]);
  if (extra % 4 === 0) groups.push([['under', 'draught', 'mare'][(extra / 4) % 3], 1 + Math.floor(extra / 12), 6, 2]);
  return groups;
}
const waveScale = n => HP_GROWTH ** (Math.min(n, LAST_WAVE) - 1) * ENDLESS_GROWTH ** Math.max(0, n - LAST_WAVE);

// ---------------------------------------------------------------- quilts

// Named after traditional quilt blocks. Routes run from patch to patch, from the foot of the bed (c = -1)
// to the pillow (c = 12). `blocked` patches cannot be built on.
const QUILTS = [
  {
    id: 'nine-patch', name: 'Nine Patch', text: 'One long path. New things arrive one at a time.', drip: true, tough: 0.89,
    routes: [[[-1, 1], [9, 1], [9, 4], [2, 4], [2, 6], [12, 6]]],
    blocked: [[11, 2, 'book']],
  },
  {
    id: 'log-cabin', name: 'Log Cabin', text: 'The path crosses itself, and the cat is asleep in the best spot.', tough: 1.26,
    routes: [[[-1, 3], [8, 3], [8, 6], [3, 6], [3, 1], [10, 1], [10, 4], [12, 4]]],
    blocked: [[5, 4, 'cat'], [6, 4, 'cat2'], [0, 6, 'book']],
  },
  {
    id: 'flying-geese', name: 'Flying Geese', text: 'Two ways in, one short way to the pillow.', tough: 0.98,
    routes: [
      [[-1, 1], [5, 1], [5, 4], [8, 4], [8, 1], [10, 1], [10, 6], [12, 6]],
      [[-1, 6], [5, 6], [5, 4], [8, 4], [8, 1], [10, 1], [10, 6], [12, 6]],
    ],
    blocked: [[2, 3, 'cat'], [3, 3, 'cat2'], [9, 3, 'book']],
  },
];

class Route {
  constructor(corners) {
    this.points = corners.map(([c, r]) => [c + 0.5, r + 0.5]);
    this.at = [0];
    for (let i = 1; i < this.points.length; i++) {
      const [a, b] = [this.points[i - 1], this.points[i]];
      this.at.push(this.at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.length = this.at[this.at.length - 1];
  }
  // Where a dream `d` along the route is, keeping `lane` to one side. Fills and returns `out`.
  place(d, lane, out) {
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < d) i++;
    const [a, b] = [this.points[i - 1], this.points[i]];
    const span = this.at[i] - this.at[i - 1];
    const k = (d - this.at[i - 1]) / span;
    out.dx = (b[0] - a[0]) / span;
    out.dz = (b[1] - a[1]) / span;
    out.x = a[0] + (b[0] - a[0]) * k - out.dz * lane;
    out.z = a[1] + (b[1] - a[1]) * k + out.dx * lane;
    return out;
  }
}
for (const q of QUILTS) {
  q.paths = q.routes.map(corners => new Route(corners));
  q.flights = q.routes.map(corners => new Route([corners[0], corners[corners.length - 1]]));
  q.path = new Set(); // patches under the path, as c + r * COLS
  for (const corners of q.routes)
    for (let i = 1; i < corners.length; i++) {
      let [c, r] = corners[i - 1];
      const [toC, toR] = corners[i];
      for (;;) {
        if (c >= 0 && c < COLS) q.path.add(c + r * COLS);
        if (c === toC && r === toR) break;
        c += Math.sign(toC - c);
        r += Math.sign(toR - r);
      }
    }
  q.shut = new Set(q.blocked.map(([c, r]) => c + r * COLS));
}

// ---------------------------------------------------------------- the game

const spot = {}; // scratch space for Route.place()

class Game {
  constructor(quilt = 0) {
    this.quilt = quilt;
    this.map = QUILTS[quilt];
    this.time = 0;
    this.wave = 0; // the last wave started
    this.winks = WINKS;
    this.buttons = START_BUTTONS;
    this.towers = [];
    this.foes = [];
    this.winds = []; // dreams that hurry others along
    this.shots = [];
    this.puddles = [];
    this.out = []; // waves in progress: { n, queue, alive }
    this.over = null; // 'won' or 'lost'
    this.endless = false;
    this.popped = 0;
    this.ids = 0;
    this.events = [];
  }
  tell(type, more) {
    this.events.push({ type, ...more });
  }

  // ---- building

  get building() {
    return !this.out.length && !this.over;
  }
  available(form) {
    const item = SHOP.find(s => s.form === form);
    return !!item && (!this.map.drip || this.wave + 1 >= item.from);
  }
  towerAt(c, r) {
    return this.towers.find(t => t.c === c && t.r === r);
  }
  open(c, r) {
    const key = c + r * COLS;
    return c >= 0 && r >= 0 && c < COLS && r < ROWS && !this.map.path.has(key) && !this.map.shut.has(key) && !this.towerAt(c, r);
  }
  place(form, c, r) {
    if (this.over || !this.available(form) || !this.open(c, r) || this.buttons < FORMS[form].cost) return null;
    this.buttons -= FORMS[form].cost;
    const t = this.addTower(form, c, r);
    t.spent = FORMS[form].cost;
    // Until the next wave starts, a new thing can be handed back for its full price.
    t.fresh = true;
    this.tell('place', { tower: t });
    return t;
  }
  addTower(form, c, r) {
    const t = { id: ++this.ids, form, c, r, x: c + 0.5, z: r + 0.5, spent: 0, aim: 'first', wait: 0, bars: 0, target: null, held: 0, dealt: 0, popped: 0, fresh: false };
    this.towers.push(t);
    return t;
  }
  // A blend can only be made while something else on the quilt has the element that is added.
  // Returns the missing element, or null.
  missing(t, form) {
    const added = FORMS[form].elements.find(id => !FORMS[t.form].elements.includes(id));
    return added && !this.towers.some(o => o !== t && FORMS[o.form].elements.includes(added)) ? added : null;
  }
  upgrade(t, form) {
    const next = FORMS[form];
    if (this.over || this.missing(t, form) || !FORMS[t.form].next.includes(form) || this.buttons < next.cost) return false;
    this.buttons -= next.cost;
    t.spent += next.cost;
    t.form = form;
    t.held = 0;
    this.tell('upgrade', { tower: t });
    return true;
  }
  sellPrice(t) {
    return t.fresh ? t.spent : Math.floor(t.spent * SELL_BACK);
  }
  sell(t) {
    const i = this.towers.indexOf(t);
    if (i < 0 || this.over) return false;
    this.buttons += this.sellPrice(t);
    this.towers.splice(i, 1);
    this.tell('sell', { tower: t });
    return true;
  }

  // ---- waves

  // The next wave can start once every dream of the last one has set out.
  get canStart() {
    if (this.over || (!this.endless && this.wave >= LAST_WAVE)) return false;
    return this.out.every(w => !w.queue.length);
  }
  startWave() {
    if (!this.canStart) return false;
    if (this.out.length) {
      const pay = EARLY_PAY(this.wave);
      this.buttons += pay;
      this.tell('early', { pay });
    }
    const n = ++this.wave;
    for (const t of this.towers) t.fresh = false;
    const queue = [];
    for (const [type, count, gap, delay] of waveGroups(n)) for (let i = 0; i < count; i++) queue.push({ type, at: this.time + delay + i * gap });
    queue.sort((a, b) => b.at - a.at); // the next one is last, so it can be popped
    this.out.push({ n, queue, alive: 0 });
    this.tell('wave', { n });
    return true;
  }
  spawn(type, wave, { d = 0, route = null, brood = false } = {}) {
    const f = FOES[type];
    const id = ++this.ids;
    const way = route ? null : f.boss ? 0 : id % this.map.paths.length;
    const scale = waveScale(wave.n) * this.map.tough;
    const foe = {
      id, type, wave, d, was: d,
      route: route || (f.flies ? this.map.flights : this.map.paths)[way],
      lane: f.boss ? 0 : (((id * 7) % 5) - 2) * 0.09,
      hp: f.hp * scale, maxHp: f.hp * scale,
      armour: (f.armour || 0) * scale ** ARMOUR_POWER,
      kind: f.kind, size: f.size, brood,
      slow: 0, slowFor: 0, nap: 0, burn: 0, burnFor: 0, next: f.brood?.[1] ?? f.shiftEvery ?? 0,
      hurtAt: -9, x: 0, z: 0, dx: 1, dz: 0,
    };
    foe.route.place(d, foe.lane, foe);
    wave.alive++;
    this.foes.push(foe);
    if (f.boss) this.tell('boss', { foe });
    return foe;
  }
  clearWave(wave) {
    this.out.splice(this.out.indexOf(wave), 1);
    const pay = CLEAR_PAY(wave.n);
    const interest = Math.min(INTEREST.most, Math.floor(this.buttons * INTEREST.rate));
    this.buttons += pay + interest;
    this.tell('cleared', { n: wave.n, pay, interest });
    if (wave.n >= LAST_WAVE && !this.endless && !this.out.length) {
      this.over = 'won';
      this.tell('won');
    }
  }
  get stars() {
    return STARS.filter(winks => this.winks >= winks).length;
  }
  // Carries on after a win. The waves keep coming until the sleeper wakes.
  sleepIn() {
    if (this.over !== 'won') return;
    this.over = null;
    this.endless = true;
  }

  // ---- one step

  step(dt = TICK) {
    if (this.over) return;
    this.time += dt;
    for (const wave of this.out) while (wave.queue.length && wave.queue[wave.queue.length - 1].at <= this.time) this.spawn(wave.queue.pop().type, wave);
    this.movePuddles(dt);
    this.moveFoes(dt);
    if (this.over) return;
    for (const t of this.towers) this.runTower(t, dt);
    this.moveShots(dt);
    this.foes = this.foes.filter(f => !f.gone);
    for (const wave of [...this.out]) if (!wave.queue.length && !wave.alive) this.clearWave(wave);
  }

  speedOf(f) {
    const type = FOES[f.type];
    if (f.nap > 0) return 0;
    let speed = type.speed;
    if (f.slowFor > 0) speed *= 1 - f.slow;
    if (type.gallop && f.hp < f.maxHp / 2) speed *= type.gallop;
    if (!type.boss)
      for (const b of this.winds) {
        const hurry = FOES[b.type].hurry;
        if (!b.gone && Math.hypot(b.x - f.x, b.z - f.z) < hurry.reach) return speed * hurry.by;
      }
    return speed;
  }
  moveFoes(dt) {
    this.winds = this.foes.filter(f => FOES[f.type].hurry);
    for (const f of [...this.foes]) {
      if (f.gone) continue;
      const type = FOES[f.type];
      f.was = f.d;
      f.d += this.speedOf(f) * dt;
      f.slowFor -= dt;
      f.nap -= dt;
      if (f.burnFor > 0) {
        f.burnFor -= dt;
        this.hurt(f, f.burn * dt, ['warmth'], f.burner, true);
        if (f.gone) continue;
      }
      if (type.brood || type.shifts) {
        f.next -= dt;
        if (f.next <= 0) {
          if (type.brood) {
            f.next += type.brood[1];
            this.spawn(type.brood[0], f.wave, { d: Math.max(0, f.d - 0.3), route: f.route, brood: true });
          } else {
            f.next += type.shiftEvery;
            f.kind = type.shifts[(type.shifts.indexOf(f.kind) + 1) % type.shifts.length];
            this.tell('shift', { foe: f });
          }
        }
      }
      f.route.place(f.d, f.lane, f);
      if (f.d >= f.route.length) this.leak(f);
    }
  }
  leak(f) {
    f.gone = true;
    f.wave.alive--;
    if (this.over) return;
    this.winks = Math.max(0, this.winks - FOES[f.type].harm);
    this.tell('leak', { foe: f, harm: FOES[f.type].harm });
    if (!this.winks) {
      this.over = 'lost';
      this.tell('lost');
    }
  }

  // Damage after element and armour. `soft` damage, such as scalding, is not reduced by armour.
  hurt(f, dmg, elements, tower, soft = false) {
    if (f.gone) return;
    let amount = dmg * matchup(elements, f.kind);
    if (f.armour && !soft) amount = Math.max(amount * 0.1, amount - f.armour);
    if (tower) tower.dealt += Math.min(amount, f.hp);
    f.hp -= amount;
    if (!soft) f.hurtAt = this.time;
    if (f.hp > 0) return;
    f.gone = true;
    f.wave.alive--;
    this.popped++;
    if (tower) tower.popped++;
    const type = FOES[f.type];
    const pay = f.brood ? 1 : type.pay;
    this.buttons += pay;
    this.tell('pop', { foe: f, pay });
    if (type.breaks) {
      const [into, n] = type.breaks;
      for (let i = 0; i < n; i++) this.spawn(into, f.wave, { d: Math.max(0, f.d - i * 0.28), route: f.route });
    }
  }
  slow(f, by, time) {
    const type = FOES[f.type];
    if (type.steady) return;
    if (type.boss) by /= 2;
    if (f.slowFor <= 0 || by >= f.slow) {
      f.slow = by;
      f.slowFor = time;
    }
  }

  // Everything a tower can reach, in the order it wants to shoot.
  targets(t, form) {
    const reach = form.range;
    const found = [];
    for (const f of this.foes) {
      if (f.gone || f.d < 0.4) continue;
      const [x, z] = [f.x - t.x, f.z - t.z];
      if (x * x + z * z < reach * reach) found.push(f);
    }
    if (found.length < 2) return found;
    const ahead = (a, b) => a.route.length - a.d - (b.route.length - b.d);
    const orders = {
      first: ahead,
      last: (a, b) => -ahead(a, b),
      strong: (a, b) => b.hp - a.hp || ahead(a, b),
      match: (a, b) => matchup(form.elements, b.kind) - matchup(form.elements, a.kind) || ahead(a, b),
    };
    return found.sort(orders[t.aim]);
  }
  // Where a dream will be after `wait` seconds at its current pace.
  ahead(f, wait) {
    return f.route.place(Math.min(f.route.length, f.d + this.speedOf(f) * wait), f.lane, spot);
  }
  runTower(t, dt) {
    t.wait -= dt;
    if (t.wait > 0) return;
    const form = FORMS[t.form];
    const found = this.targets(t, form);
    if (!found.length) {
      t.wait = 0;
      t.held = 0;
      t.target = null;
      return;
    }
    t.wait += 1 / form.rate;
    if (t.wait < 0) t.wait = 0;
    let target = found[0];
    t.lookX = target.x - t.x;
    t.lookZ = target.z - t.z;
    if (form.attack === 'beam') {
      if (form.ramp) {
        // It stays with its target for as long as it can.
        if (t.target && found.includes(t.target)) target = t.target;
        else t.held = 0;
        t.target = target;
        t.lookX = target.x - t.x;
        t.lookZ = target.z - t.z;
      }
      const heat = Math.min(form.rampMost || 1, 1 + (form.ramp || 0) * t.held++);
      this.tell('beam', { tower: t, foe: target, heat, x: target.x, z: target.z });
      this.hurt(target, form.dmg * heat, form.elements, t);
    } else if (form.attack === 'pulse') {
      const nap = form.napEvery && ++t.bars % form.napEvery === 0;
      this.tell('pulse', { tower: t, nap });
      for (const f of found) {
        this.slow(f, form.slow, 1.4 / form.rate);
        if (nap && !FOES[f.type].boss) f.nap = Math.max(f.nap, form.nap);
        this.hurt(f, form.dmg, form.elements, t);
      }
    } else if (form.attack === 'lob') {
      const flight = 0.55;
      const to = this.ahead(target, flight);
      this.shots.push({ id: ++this.ids, kind: 'lob', tower: t, form, x: t.x, z: t.z, fromX: t.x, fromZ: t.z, toX: to.x, toZ: to.z, age: 0, flight });
      this.tell('shot', { tower: t });
    } else {
      for (let i = 0; i < form.shots; i++) {
        const f = found[i % found.length];
        if (form.attack === 'star') {
          const a = (i / form.shots) * Math.PI * 2;
          this.shots.push({ id: ++this.ids, kind: 'star', tower: t, form, x: t.x + Math.cos(a) * 0.3, z: t.z + Math.sin(a) * 0.3, foe: f, age: -i * 0.07, speed: 6 });
        } else {
          const speed = 10;
          const to = this.ahead(f, Math.hypot(f.x - t.x, f.z - t.z) / speed);
          const away = Math.hypot(to.x - t.x, to.z - t.z) || 1;
          // Several pins at one dream spread out a little.
          const turn = found.length < form.shots ? (i - (form.shots - 1) / 2) * 0.1 : 0;
          const [ux, uz] = [(to.x - t.x) / away, (to.z - t.z) / away];
          this.shots.push({
            id: ++this.ids, kind: 'pin', tower: t, form, x: t.x, z: t.z, age: 0, left: form.pierce, hit: [],
            vx: (ux * Math.cos(turn) - uz * Math.sin(turn)) * speed, vz: (ux * Math.sin(turn) + uz * Math.cos(turn)) * speed,
            life: (form.range + 0.5) / speed,
          });
        }
      }
      this.tell('shot', { tower: t });
    }
  }
  moveShots(dt) {
    for (const s of this.shots) {
      s.wasX = s.x;
      s.wasZ = s.z;
      s.age += dt;
      if (s.kind === 'pin') this.movePin(s, dt);
      else if (s.kind === 'star') this.moveStar(s, dt);
      else {
        const k = Math.min(1, s.age / s.flight);
        s.x = s.fromX + (s.toX - s.fromX) * k;
        s.z = s.fromZ + (s.toZ - s.fromZ) * k;
        if (k === 1) this.land(s);
      }
    }
    this.shots = this.shots.filter(s => !s.gone);
  }
  movePin(s, dt) {
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    for (const f of this.foes) {
      if (f.gone || s.hit.includes(f.id)) continue;
      // Distance from the dream to the stretch covered in this step.
      const [mx, mz] = [s.x - s.wasX, s.z - s.wasZ];
      const k = Math.max(0, Math.min(1, ((f.x - s.wasX) * mx + (f.z - s.wasZ) * mz) / (mx * mx + mz * mz)));
      if (Math.hypot(s.wasX + mx * k - f.x, s.wasZ + mz * k - f.z) > f.size + 0.08) continue;
      s.hit.push(f.id);
      this.hurt(f, s.form.dmg, s.form.elements, s.tower, s.form.pointed);
      if (!--s.left) {
        s.gone = true;
        return;
      }
    }
    if (s.age > s.life) s.gone = true;
  }
  moveStar(s, dt) {
    if (s.age < 0) return;
    if (s.foe.gone) {
      // Its dream is gone, so it looks for the nearest other one.
      let near = null;
      let best = 2.5;
      for (const f of this.foes) {
        const away = Math.hypot(f.x - s.x, f.z - s.z);
        if (!f.gone && away < best) [near, best] = [f, away];
      }
      if (!near) {
        s.gone = true;
        return;
      }
      s.foe = near;
    }
    const [x, z] = [s.foe.x - s.x, s.foe.z - s.z];
    const away = Math.hypot(x, z);
    const go = s.speed * dt;
    if (away <= go + 0.1) {
      s.gone = true;
      this.hurt(s.foe, s.form.dmg, s.form.elements, s.tower);
      this.tell('spark', { x: s.foe.x, z: s.foe.z });
    } else {
      s.x += (x / away) * go;
      s.z += (z / away) * go;
    }
  }
  land(s) {
    s.gone = true;
    const { form } = s;
    this.tell('splash', { x: s.toX, z: s.toZ, r: form.splash, puddle: !!form.puddle });
    for (const f of this.foes) {
      if (f.gone || Math.hypot(f.x - s.toX, f.z - s.toZ) > form.splash + f.size * 0.5) continue;
      if (form.burn) {
        f.burn = form.dmg * form.burn;
        f.burnFor = 1.5;
        f.burner = s.tower;
      }
      this.hurt(f, form.dmg, form.elements, s.tower);
    }
    if (form.puddle) this.puddles.push({ id: ++this.ids, x: s.toX, z: s.toZ, r: form.splash, left: form.puddle.last, last: form.puddle.last, form, tower: s.tower });
  }
  movePuddles(dt) {
    // Puddles do not add up: each dream feels only the strongest one it stands in.
    const worst = new Map();
    for (const p of this.puddles) {
      p.left -= dt;
      for (const f of this.foes) {
        if (f.gone || FOES[f.type].flies || Math.hypot(f.x - p.x, f.z - p.z) > p.r) continue;
        if (!worst.has(f) || worst.get(f).form.puddle.dps < p.form.puddle.dps) worst.set(f, p);
      }
    }
    for (const [f, p] of worst) {
      this.slow(f, p.form.puddle.slow, 0.2);
      this.hurt(f, p.form.puddle.dps * dt, p.form.elements, p.tower, true);
    }
    this.puddles = this.puddles.filter(p => p.left > 0);
  }

  // ---- saving. Only possible between waves, so nothing on the move is stored.

  save() {
    return {
      quilt: this.map.id, wave: this.wave, winks: this.winks, buttons: this.buttons, popped: this.popped, endless: this.endless,
      towers: this.towers.map(t => ({ form: t.form, c: t.c, r: t.r, spent: t.spent, aim: t.aim, dealt: Math.round(t.dealt), popped: t.popped, fresh: t.fresh })),
    };
  }
  // Returns null for anything that does not make sense.
  static load(data) {
    const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
    const quilt = QUILTS.findIndex(q => q.id === data?.quilt);
    if (quilt < 0 || !whole(data.wave, 0, 1e4) || !whole(data.winks, 1, WINKS) || !whole(data.buttons, 0, 1e9) || !Array.isArray(data.towers)) return null;
    if (data.wave >= LAST_WAVE && data.endless !== true) return null;
    const game = new Game(quilt);
    game.wave = data.wave;
    game.winks = data.winks;
    game.buttons = data.buttons;
    game.popped = whole(data.popped, 0, 1e9) ? data.popped : 0;
    game.endless = data.endless === true;
    for (const saved of data.towers) {
      if (!Object.hasOwn(FORMS, saved?.form) || !whole(saved.c, 0, COLS - 1) || !whole(saved.r, 0, ROWS - 1) || !game.open(saved.c, saved.r)) return null;
      const t = game.addTower(saved.form, saved.c, saved.r);
      t.spent = whole(saved.spent, 0, 1e6) ? saved.spent : FORMS[saved.form].cost;
      if (Object.hasOwn(AIMS, saved.aim)) t.aim = saved.aim;
      t.dealt = whole(saved.dealt, 0, 1e12) ? saved.dealt : 0;
      t.popped = whole(saved.popped, 0, 1e9) ? saved.popped : 0;
      t.fresh = saved.fresh === true;
    }
    return game;
  }
}
