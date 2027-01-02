// The rules of Kettle's On. No page, drawing or sound. Needs shared/basics.js and shared/random.js.
// `Evening` is one evening behind the counter. `Book` is everything that lasts: stars, glimmers, gear and stories.

// ---- what there is ---- `from` is the evening that brings it. Ids are stored: never rename one.
const LEAVES = {
  ember: { name: 'Ember', color: '#e0632c', from: 1 }, mint: { name: 'Mint', color: '#3fa565', from: 1 }, moon: { name: 'Moonflower', short: 'Moon', color: '#5b8fe0', from: 2 },
  rose: { name: 'Rose', color: '#e0568c', from: 7 }, fog: { name: 'Fog', color: '#8c7fae', from: 13 }, star: { name: 'Starlight', short: 'Star', color: '#e3ad1e', from: 19 },
};
const EXTRAS = { milk: { name: 'milk', from: 3 }, honey: { name: 'honey', from: 4 }, lemon: { name: 'lemon', from: 10 }, web: { name: 'cobweb', from: 16 } };
const BLEND_FROM = 8, BUN_FROM = 14;

const SEATS = 4, TRAY = 3, POURS = 4, BOIL = 5, TOAST = 6;
const BREW = [3, 6.5, 10.5];     // seconds until the first, second and third light. A pot never spoils: it stays at three
const SIT = 1.1, SIP = 3.2, LEAVE = 1.2;
const SECOND = 0.8, HELLO = 0.3; // the second heart lasts this much of the first, and a hello gives this much back

const GEAR = {
  pot3: { name: 'A third teapot', about: 'Three pots on the go', cost: 60, from: 2 },
  tray: { name: 'A wider tray', about: 'Room for one more thing', cost: 35, from: 2 },
  kettle: { name: 'A bigger kettle', about: 'Seven pours, not four', cost: 45, from: 3 },
  flame: { name: 'A brisker flame', about: 'The kettle boils twice as fast', cost: 60, from: 5 },
  cushions: { name: 'Plump cushions', about: 'Guests are happy to wait longer', cost: 95, from: 7 },
  grill2: { name: 'A second toasting fork', about: 'Two crumpets at once', cost: 110, from: 14 },
  pot4: { name: 'A fourth teapot', about: 'Four pots on the go', cost: 170, from: 13 },
  cat: { name: 'A cat', about: 'Does nothing at all, beautifully', cost: 50, from: 4, pretty: true },
  lights: { name: 'Fairy lights', about: 'Only to look at', cost: 70, from: 6, pretty: true },
  ferns: { name: 'Two hanging ferns', about: 'Only to look at', cost: 60, from: 8, pretty: true },
  china: { name: 'The good china', about: 'Gold rims on every cup', cost: 140, from: 12, pretty: true },
};

const ROOMS = [
  { id: 'front', name: 'The Front Room', from: 1 }, { id: 'glass', name: 'The Glasshouse', from: 7 },
  { id: 'attic', name: 'The Attic', from: 13 }, { id: 'roof', name: 'The Roof', from: 19 },
];
const roomOf = n => ROOMS.findLast(r => r.from <= n);

// Each evening: an id (stored), its name, guests, seconds between them, seconds of patience for the first heart, and how the
// orders are made: `strong` is the most lights, and the others are how often, from 0 to 1. `bunch` brings guests in groups.
// `fresh` is what is new, `craze` a leaf that everybody wants, and `row` what each one wants, by hand.
const EVENINGS = [
  ['first', 'The Lamp in the Window', 6, 11, 60, { strong: 1, row: ['ember', 'mint', 'ember', 'mint', 'ember', 'mint'] }],
  ['lights', 'Two Lights, Three Lights', 7, 11, 52, { strong: 3 }, 'moon'],
  ['milk', 'A Jug of Milk', 8, 10.5, 50, { strong: 3, extra: 0.5 }, 'milk'],
  ['honey', 'Something Sweet', 9, 10, 48, { strong: 3, extra: 0.6 }, 'honey'],
  ['draught', 'A Draught Under the Door', 10, 9, 40, { strong: 3, extra: 0.6, craze: 'ember' }],
  ['full', 'Every Chair Taken', 11, 16.5, 41, { strong: 3, extra: 0.6, bunch: 2 }],
  ['rose', 'Roses in the Rain', 10, 9, 37, { strong: 3, extra: 0.5 }, 'rose'],
  ['blend', 'Two in One Pot', 10, 9.5, 38, { strong: 3, extra: 0.35, blend: 0.5 }, 'blend'],
  ['drip', 'Drip, Drip, Drip', 11, 9, 37, { strong: 3, extra: 0.5, blend: 0.4, craze: 'mint' }],
  ['lemon', 'The Lemon Tree', 11, 9, 37, { strong: 3, extra: 0.6, blend: 0.4 }, 'lemon'],
  ['two', 'Milk and Honey', 11, 9, 37, { strong: 3, extra: 0.8, second: 0.5, blend: 0.3 }],
  ['storm', 'Everyone In, It Is Pouring', 12, 17, 38, { strong: 3, extra: 0.6, second: 0.3, blend: 0.4, bunch: 2 }],
  ['fog', 'Fog on the Stairs', 11, 8, 33, { strong: 3, extra: 0.6, second: 0.2, blend: 0.4 }, 'fog'],
  ['crumpet', 'Crumpets!', 11, 9, 36, { strong: 3, extra: 0.5, second: 0.2, blend: 0.3, bun: 0.5 }, 'bun'],
  ['books', 'The Reading Circle', 12, 25, 39, { strong: 3, extra: 0.5, second: 0.2, blend: 0.3, bun: 0.3, bunch: 3 }],
  ['web', 'A Pinch of Cobweb', 12, 8, 33, { strong: 3, extra: 0.7, second: 0.3, blend: 0.4, bun: 0.3 }, 'web'],
  ['creak', 'Creaks', 13, 7.5, 32, { strong: 3, extra: 0.6, second: 0.3, blend: 0.4, bun: 0.35, craze: 'fog' }],
  ['trunk', 'Up From the Trunks', 13, 15.5, 35, { strong: 3, extra: 0.6, second: 0.3, blend: 0.4, bun: 0.4, bunch: 2 }],
  ['star', 'Starlight', 12, 7.5, 31, { strong: 3, extra: 0.6, second: 0.3, blend: 0.4, bun: 0.3 }, 'star'],
  ['moths', 'Moths Round the Lamp', 13, 7.5, 31, { strong: 3, extra: 0.6, second: 0.3, blend: 0.5, bun: 0.3, craze: 'moon' }],
  ['chimneys', 'Down All the Chimneys', 14, 23, 35, { strong: 3, extra: 0.6, second: 0.3, blend: 0.4, bun: 0.3, bunch: 3 }],
  ['owls', 'The Hour of Owls', 14, 7, 31, { strong: 3, extra: 0.7, second: 0.4, blend: 0.5, bun: 0.4 }],
  ['comet', 'The Comet', 14, 14, 32, { strong: 3, extra: 0.6, second: 0.4, blend: 0.5, bun: 0.4, bunch: 2, craze: 'star' }],
  ['last', 'One More Chair', 12, 7.5, 31, { strong: 3, extra: 0.6, second: 0.3, blend: 0.5, bun: 0.3 }],
].map(([id, name, guests, gap, patience, mix, fresh], i) => ({ id, n: i + 1, name, guests, gap, patience, mix, fresh }));
const LAST = EVENINGS.length;

// The regulars. Each chapter has the evening from which it can be told, and what they order then. `needs` is somebody
// else's chapter that comes first. Order: leaves, lights, extras, and 'bun' for a crumpet.
const REGULARS = {
  ferris: { name: 'Ferris Oddy', chapters: [[1, 'ember', 1], [3, 'ember', 2, 'milk'], [5, 'ember', 3, 'milk honey']] },
  nan: { name: 'Nan Tuckwell', chapters: [[2, 'moon', 2], [4, 'moon', 3, 'honey'], [6, 'moon', 3, 'milk honey']] },
  pip: { name: 'Pip', chapters: [[3, 'mint', 1, 'milk'], [5, 'mint', 1, 'honey'], [22, 'mint star', 1, 'honey', 'bun']], needs: [, , ['dot', 2]] },
  marrow: { name: 'Captain Marrow', chapters: [[7, 'ember', 3], [9, 'ember rose', 3], [11, 'ember', 3, 'lemon']] },
  violetta: { name: 'Violetta Crumb', chapters: [[8, 'rose', 1, 'honey'], [10, 'rose', 2, 'lemon'], [12, 'rose moon', 2, 'honey lemon']] },
  moss: { name: 'Mr. Loam', chapters: [[9, 'mint', 2], [11, 'mint rose', 2], [12, 'mint rose', 2, 'honey']] },
  quill: { name: 'Professor Quill', chapters: [[13, 'fog', 3], [15, 'fog ember', 3, '', 'bun'], [17, 'fog ember', 2, 'web']] },
  clank: { name: 'Sir Clank', chapters: [[14, 'ember', 3, '', 'bun'], [16, 'fog', 3, 'web'], [18, 'moon', 1, 'honey', 'bun']] },
  ottoline: { name: 'Ottoline Vane', chapters: [[15, 'moon fog', 2], [17, 'moon fog', 2, 'lemon'], [18, 'moon ember', 2, 'milk']], needs: [, , ['ferris', 3]] },
  dot: { name: 'Dot', chapters: [[19, 'star', 2, 'milk'], [21, 'star mint', 2, 'milk'], [23, 'star mint', 1, 'honey', 'bun']], needs: [, , ['pip', 3]] },
  halley: { name: 'Halley Finch', chapters: [[19, 'star moon', 3], [21, 'star moon', 3, 'lemon'], [22, 'star', 3, 'honey web']] },
  wren: { name: 'Nobody', chapters: [[20, 'fog', 1], [22, 'fog rose', 2], [23, 'rose star', 3, 'honey', 'bun']] },
  pell: { name: 'Mrs. Pell', chapters: [[24, 'ember rose', 2, 'milk', 'bun']] },
};
const makeOrder = (leaves, strength, extras = '', bun) => ({ leaves: leaves.split(' '), strength, extras: extras ? extras.split(' ') : [], bun: !!bun });
const chapterOrder = (id, i) => makeOrder(...REGULARS[id].chapters[i].slice(1));

// ---- who comes, and for what ----
const HATS = ['none', 'none', 'bowler', 'bonnet', 'beret', 'topper', 'bow', 'nightcap', 'flower'], FACES = 5, TINTS = 6;

// A stranger's order. `must` is what is new this evening: then it has to be in it.
function strangerOrder(chance, n, mix, must) {
  const often = p => chance.fraction() < (p ?? 0), leaves = Object.keys(LEAVES).filter(id => LEAVES[id].from <= n), extras = Object.keys(EXTRAS).filter(id => EXTRAS[id].from <= n);
  let first = mix.craze && often(0.6) ? mix.craze : chance.pick(leaves);
  if (own(LEAVES, must)) first = must;
  const order = { leaves: [first], strength: chance.between(1, mix.strong), extras: [], bun: n >= BUN_FROM && (must === 'bun' || often(mix.bun)) };
  if (n >= BLEND_FROM && (must === 'blend' || often(mix.blend))) order.leaves.push(chance.pick(leaves.filter(id => id !== first)));
  if (extras.length && (own(EXTRAS, must) || often(mix.extra))) {
    order.extras.push(own(EXTRAS, must) ? must : chance.pick(extras));
    if (extras.length > 1 && often(mix.second)) order.extras.push(chance.pick(extras.filter(id => id !== order.extras[0])));
  }
  return order;
}
// Everybody who comes on evening `n`, in order. `seed` is text, and `callers` the regulars who come.
function guestList(n, seed, callers = [], { mix, guests, gap, fresh } = EVENINGS[n - 1]) {
  const chance = dice(hash(`kettles-on ${seed}`)), list = [], bunch = mix.bunch ?? 1;
  for (let i = 0; i < guests; i++) {
    // What is new comes first, and then every third time.
    const must = mix.row?.[i] ?? (fresh && (i === 0 || i % 3 === 1) ? fresh : null);
    list.push({ who: null, order: strangerOrder(chance, n, mix, must), look: { tint: chance.upTo(TINTS), hat: chance.pick(HATS), face: chance.upTo(FACES) } });
  }
  callers.forEach(({ id, chapter }, k) => {
    const at = id === 'pell' ? guests - 1 : Math.min(guests - 1, Math.floor((k + 0.5) * guests / callers.length));
    list[at] = { who: id, chapter, order: chapterOrder(id, chapter), look: null };
  });
  list.forEach((g, i) => { g.at = 1 + Math.floor(i / bunch) * gap + (i % bunch) * 1.4; });
  return list;
}

// ---- one evening ----
const sameSet = (a, b) => a.length === b.length && a.every(v => b.includes(v));
// Is this cup or crumpet what was ordered? The lights do not matter here: they only cost a heart.
const fits = (thing, g) => (thing.kind === 'bun' ? g.order.bun && !g.got.bun : !g.got.tea && sameSet(thing.leaves, g.order.leaves) && sameSet(thing.extras, g.order.extras));

class Evening {
  constructor({ n, guests, patience, gear = [], gentle = false }) {
    const has = id => gear.includes(id);
    Object.assign(this, { n, time: 0, events: [], streak: 0, best: 0, hearts: 0, glimmers: 0, done: false, held: -1, guard: 0, gentle });
    this.patience = patience * (has('cushions') ? 1.25 : 1) * (gentle ? 2 : 1);
    this.boilTime = has('flame') ? BOIL / 2 : BOIL;
    this.room = TRAY + has('tray');
    this.pours = this.most = has('kettle') ? 7 : POURS;
    this.boiling = 0;
    this.pots = Array.from({ length: 2 + has('pot3') + has('pot4') }, () => ({ leaves: [], wet: false, t: 0 }));
    this.grills = n >= BUN_FROM ? Array.from({ length: 1 + has('grill2') }, () => null) : [];
    this.tray = [];
    this.guests = guests.map(g => ({ ...g, state: 'out', seat: -1, t: 0, waited: 0, got: { tea: false, bun: false }, off: 0, hello: false, hearts: 0 }));
    this.next = 0;
    this.seats = Array(SEATS).fill(null);
    this.blends = n >= BLEND_FROM;
  }
  say(type, more) { this.events.push({ type, ...more }); }
  no(at, why, more) { this.say('no', { at, why, ...more }); return false; }
  heartsLeft(g) { return g.waited < this.patience ? 3 : g.waited < this.patience * (1 + SECOND) ? 2 : 1; }
  // How much of the heart that is going now is left, from 0 to 1. The last one never goes.
  heartPart(g) { const p = g.waited / this.patience; return p < 1 ? 1 - p : p < 1 + SECOND ? 1 - (p - 1) / SECOND : 1; }
  lights(pot) { return pot.wet ? BREW.filter(t => pot.t >= t).length : 0; }
  get toCome() { return this.guests.length - this.next; }

  step(dt) {
    if (this.done) return;
    this.time += dt;
    this.guard -= dt;
    if (this.boiling > 0 && (this.boiling -= dt) <= 0) { this.boiling = 0; this.pours = this.most; this.say('boiled'); }
    this.pots.forEach((p, i) => { if (!p.wet) return; const was = this.lights(p); p.t += dt; const now = this.lights(p); if (now > was) this.say('light', { pot: i, lights: now }); });
    this.grills.forEach((t, i) => { if (t !== null && t < TOAST) { this.grills[i] = t + dt; if (t + dt >= TOAST) this.say('toasted', { grill: i }); } });
    for (const g of this.guests) {
      if (g.seat < 0) continue;
      g.t += dt;
      if (g.state === 'in' && g.t >= SIT) { g.state = 'wait'; g.t = 0; this.say('order', { seat: g.seat }); }
      else if (g.state === 'wait') { const was = this.heartsLeft(g); g.waited += dt; if (this.heartsLeft(g) < was) this.say('fade', { seat: g.seat }); }
      else if (g.state === 'sip' && g.t >= SIP) { g.state = 'go'; g.t = 0; this.say('leave', { seat: g.seat }); }
      else if (g.state === 'go' && g.t >= LEAVE) { this.seats[g.seat] = null; g.seat = -1; g.state = 'gone'; }
    }
    this.arrive();
    if (this.next === this.guests.length && this.seats.every(s => s === null)) { this.done = true; this.say('closed'); }
  }
  arrive() {
    const g = this.guests[this.next];
    if (!g) return;
    // Nobody has to look at an empty room: then whoever is next comes early, and all the others too.
    const early = g.at - this.time;
    if (early > 1.2 && this.seats.every(s => s === null || this.guests[s].state === 'go')) for (const later of this.guests.slice(this.next)) later.at -= early - 1.2;
    if (g.at > this.time) return;
    // The middle chairs first.
    const seat = [1, 2, 0, 3].find(i => this.seats[i] === null);
    if (seat === undefined) return;
    this.seats[seat] = this.next++;
    Object.assign(g, { seat, state: 'in', t: 0 });
    this.say('arrive', { seat });
  }
  guestAt(seat) { return this.seats[seat] === null ? null : this.guests[this.seats[seat]]; }

  // ---- what the player does ---- Each returns true if it did something.
  // Leaves go into the pot that has some already, but no water yet. Otherwise into the first empty one.
  leaf(id) {
    let i = this.pots.findIndex(p => p.leaves.length && !p.wet);
    if (i < 0) i = this.pots.findIndex(p => !p.leaves.length);
    if (i < 0) return this.no('pots', 'busy');
    const p = this.pots[i];
    if (p.leaves.includes(id)) return this.no(`pot${i}`, 'water');
    if (!this.blends) p.leaves = [id];
    else if (p.leaves.length > 1) return this.no(`pot${i}`, 'water');
    else p.leaves.push(id);
    this.say('leaf', { pot: i, id });
    return true;
  }
  // Water for the pot with dry leaves. With none, the kettle is filled and put on again.
  kettle() {
    if (this.boiling > 0) return this.no('kettle', 'boiling');
    const i = this.pots.findIndex(p => p.leaves.length && !p.wet);
    if (i >= 0 && this.pours > 0) {
      Object.assign(this.pots[i], { wet: true, t: 0 });
      this.pours--;
      this.guard = 0.7;
      this.say('fill', { pot: i, left: this.pours });
      return true;
    }
    if (this.pours === this.most) return this.no('kettle', 'full');
    // A second press by mistake must not put a kettle with water in it back on the fire.
    if (this.guard > 0 && this.pours > 0) return false;
    this.boiling = this.boilTime;
    this.say('boil');
    return true;
  }
  pot(i) {
    const p = this.pots[i];
    if (!p?.leaves.length) return this.no(`pot${i}`, 'empty');
    if (!p.wet) { p.leaves = []; this.say('tipped', { pot: i }); return true; }
    const strength = this.lights(p);
    if (!strength) return this.no(`pot${i}`, 'early');
    if (this.tray.length >= this.room) return this.no('tray', 'tray');
    this.tray.push({ kind: 'tea', leaves: p.leaves, strength, extras: [] });
    this.held = this.tray.length - 1;
    Object.assign(p, { leaves: [], wet: false, t: 0 });
    this.say('pour', { pot: i, slot: this.held });
    return true;
  }
  extra(id) {
    // With a crumpet in hand, it goes into the newest cup.
    if (this.tray[this.held]?.kind !== 'tea') this.held = this.tray.findLastIndex(c => c.kind === 'tea');
    const cup = this.tray[this.held];
    if (!cup) return this.no('tray', 'nocup');
    if (cup.extras.includes(id)) return this.no(`slot${this.held}`, 'has');
    cup.extras.push(id);
    this.say('extra', { id, slot: this.held });
    return true;
  }
  grill(i) {
    if (!(i in this.grills)) return false;
    if (this.grills[i] === null) { this.grills[i] = 0; this.say('toast', { grill: i }); return true; }
    if (this.grills[i] < TOAST) return this.no(`grill${i}`, 'early');
    if (this.tray.length >= this.room) return this.no('tray', 'tray');
    this.grills[i] = null;
    this.tray.push({ kind: 'bun' });
    if (this.held < 0) this.held = 0;
    this.say('bun', { slot: this.tray.length - 1 });
    return true;
  }
  hold(i) {
    if (!this.tray[i] || this.held === i) return false;
    this.held = i;
    this.say('hold', { slot: i });
    return true;
  }
  sink() {
    if (!this.tray[this.held]) return this.no('sink', 'nothing');
    this.tray.splice(this.held, 1);
    this.held = this.tray.length - 1;
    this.say('sink');
    return true;
  }
  // The thing on the tray that suits this guest: what is in hand if that will do, and the right number of lights before others.
  suits(g, kind) {
    let best = -1, most = -1;
    this.tray.forEach((c, i) => {
      if (c.kind !== kind || !fits(c, g)) return;
      const good = (c.strength === g.order.strength ? 2 : 0) + (i === this.held ? 1 : 0);
      if (good > most) [best, most] = [i, good];
    });
    return best;
  }
  serve(seat) {
    const g = this.guestAt(seat);
    if (!g || g.state !== 'wait') return false;
    let gave = false;
    for (const kind of ['tea', 'bun']) {
      const i = this.suits(g, kind);
      if (i < 0) continue;
      const [thing] = this.tray.splice(i, 1);
      if (this.held >= i) this.held--;
      if (this.held < 0) this.held = this.tray.length - 1;
      g.got[kind] = true;
      if (kind === 'tea') g.off = thing.strength - g.order.strength;
      gave = true;
      this.say('give', { seat, kind });
    }
    if (!gave) return this.greet(g, seat);
    if (!g.got.tea || (g.order.bun && !g.got.bun)) return true;
    g.hearts = Math.max(1, this.heartsLeft(g) - (g.off ? 1 : 0));
    this.streak = g.hearts === 3 ? this.streak + 1 : 0;
    this.best = Math.max(this.best, this.streak);
    const paid = g.hearts + (this.streak >= 3 ? 1 : 0);
    this.hearts += g.hearts;
    this.glimmers += paid;
    Object.assign(g, { state: 'sip', t: 0 });
    this.say('served', { seat, hearts: g.hearts, paid, off: g.off, streak: this.streak });
    return true;
  }
  // Nothing fits. That costs nothing, and the first time a kind word makes up for some of the wait.
  greet(g, seat) {
    const cup = this.tray[this.held], lacks = [];
    if (cup?.kind === 'tea' && !g.got.tea) {
      if (!sameSet(cup.leaves, g.order.leaves)) lacks.push('leaf');
      else for (const id of g.order.extras) if (!cup.extras.includes(id)) lacks.push(id);
      if (!lacks.length) lacks.push('less');
    }
    const hello = !g.hello;
    if (hello) { g.hello = true; g.waited = Math.max(0, g.waited - this.patience * HELLO); }
    this.say('hello', { seat, hello, lacks });
    return hello;
  }
  // What the evening was worth: one star for closing time, two and three for hearts.
  get share() { return this.hearts / (this.guests.length * 3); }
  get stars() { return starsFor(this.share); }
}
const starsFor = share => (share >= 0.9 ? 3 : share >= 0.68 ? 2 : 1);

// ---- what lasts ----
class Book {
  constructor(data = {}) {
    const d = isObject(data) ? data : {}, table = v => (isObject(v) ? v : {});
    this.stars = {};
    for (const e of EVENINGS) { const s = table(d.stars)[e.id]; if (isWhole(s, 1, 3)) this.stars[e.id] = s; else break; }
    this.glimmers = whole(d.glimmers, 1e6);
    this.gear = [...new Set(Array.isArray(d.gear) ? d.gear : [])].filter(id => own(GEAR, id));
    this.told = {};
    for (const [id, r] of Object.entries(REGULARS)) this.told[id] = wholeIn(table(d.told)[id], 0, r.chapters.length);
    this.served = whole(d.served);
    this.gentle = d.gentle === true;
    const full = table(d.full);
    this.full = { day: typeof full.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(full.day) ? full.day : '', best: wholeIn(full.best, 0, 1000), nights: whole(full.nights, 1e6) };
  }
  save() { return { version: 1, stars: { ...this.stars }, glimmers: this.glimmers, gear: [...this.gear], told: { ...this.told }, served: this.served, gentle: this.gentle, full: { ...this.full } }; }
  // How many evenings are behind us, and the newest that is open.
  get closed() { return Object.keys(this.stars).length; }
  get open() { return Math.min(LAST, this.closed + 1); }
  get allStars() { return Object.values(this.stars).reduce((a, b) => a + b, 0); }
  get fullOpen() { return this.closed >= 6; }
  moved(id) { return this.told[id] >= REGULARS[id].chapters.length; }
  // The regulars with something left to tell who can come on evening `n`: three at most, whoever is furthest behind first.
  callers(n) {
    const list = [];
    for (const [id, r] of Object.entries(REGULARS)) {
      const chapter = this.told[id], needs = r.needs?.[chapter];
      if (this.moved(id) || r.chapters[chapter][0] > n || (needs && this.told[needs[0]] < needs[1])) continue;
      list.push({ id, chapter, late: n - r.chapters[chapter][0] });
    }
    list.sort((a, b) => (b.id === 'pell') - (a.id === 'pell') || b.late - a.late);
    return list.slice(0, 3).sort((a, b) => (a.id === 'pell') - (b.id === 'pell')).map(({ id, chapter }) => ({ id, chapter }));
  }
  evening(n) {
    const e = EVENINGS[n - 1];
    return new Evening({ n, guests: guestList(n, e.id, this.callers(n)), patience: e.patience, gear: this.gear, gentle: this.gentle });
  }
  // A full house: the same for everybody who has come as far, and new every day.
  fullHouse(day) {
    const n = this.closed, e = { guests: 16, gap: 7.5, fresh: null, mix: { ...EVENINGS[n - 1].mix, craze: null, bunch: 1 } };
    return new Evening({ n, guests: guestList(n, `full ${day}`, this.callers(n), e), patience: 36, gear: this.gear, gentle: this.gentle });
  }
  // Closing time. Returns what is new: the stars, and the chapters that are told tonight.
  close(evening, day = '') {
    const told = [], quiet = [];
    for (const g of evening.guests) {
      if (!g.who || this.told[g.who] !== g.chapter) continue;
      if (g.hearts >= 2 || g.who === 'pell') { this.told[g.who]++; told.push({ id: g.who, chapter: g.chapter }); }
      else quiet.push(g.who);
    }
    this.glimmers = Math.min(1e6, this.glimmers + evening.glimmers);
    this.served += evening.guests.length;
    const result = { told, quiet, stars: evening.stars, hearts: evening.hearts, most: evening.guests.length * 3, glimmers: evening.glimmers, streak: evening.best, better: false };
    if (day) {
      if (this.full.day !== day) this.full = { day, best: 0, nights: this.full.nights + 1 };
      result.better = evening.hearts > this.full.best;
      this.full.best = Math.max(this.full.best, evening.hearts);
    } else {
      const { id } = EVENINGS[evening.n - 1], old = this.stars[id] ?? 0;
      result.better = evening.stars > old;
      this.stars[id] = Math.max(old, evening.stars);
    }
    return result;
  }
  canBuy(id) { return !this.gear.includes(id) && this.open >= GEAR[id].from && this.glimmers >= GEAR[id].cost; }
  buy(id) {
    if (!own(GEAR, id) || !this.canBuy(id)) return false;
    this.glimmers -= GEAR[id].cost;
    this.gear.push(id);
    return true;
  }
}
