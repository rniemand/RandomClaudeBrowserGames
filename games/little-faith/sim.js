// The rules of Little Faith. No page, drawing or sound. Needs shared/basics.js, shared/random.js and cards.js.
//
// Contest   one village: nine people in a street, five days. `s` is all of it, as plain data
// Run       the whole journey of nine villages, with the deck. `s` too
// Book      what lasts: gods met, wins, and the choices of the player
//
// A card in a deck is its id, with a + behind it when it is gilded.

const SPOTS = 9, DAYS = 5, HAND = 10, DRAW = 5, PRAYERS = 3, DEVOUT = 3, STAGES = 9;
// What is added to every rival's day, by act: [people, people pulled 1 harder], for the small gods and the great one.
const MIGHT = [[[1, 1], [1, 2]], [[2, 1], [2, 2]], [[2, 3], [3, 4]]];

const cardOf = id => CARDS[id.replace('+', '')];
const gilded = id => id.endsWith('+');
const level = (v, id) => (Array.isArray(v) ? v[gilded(id) ? 1 : 0] : v);
const costOf = id => level(cardOf(id).cost, id);
const textOf = id => { const d = cardOf(id); return (gilded(id) && d.gilt || d.text).replaceAll('#', level(d.n, id)); };
const nameOf = id => cardOf(id).name + (gilded(id) ? '+' : '');

class Contest {
  constructor(s) {
    this.s = s;
    this.events = [];
    this.quiet = false; // true for simulated players, who need no pictures
  }
  static start({ rival, god, deck, offerings = [], rank = 0, seed = 1, last = false }) {
    const s = { rival, god, rank, seed, n: 0, last, offerings: [...offerings], day: 1, prayers: 0, played: 0, gone: 0, turned: 0, over: '', how: '', habits: {}, gloom: 0, once: {},
      deck: [...deck], hand: [], used: [], lost: [], people: [], doors: Array(SPOTS).fill(0), wet: Array(SPOTS).fill(0), acts: [] };
    const c = new Contest(s), r = RIVALS[rival], start = [...r.start];
    if (rank >= 1) start[0] = Math.min(3, start[0] + 1);
    if (rank >= 4 && r.great) start.push(1);
    s.people = c.shuffle(Array.from({ length: SPOTS }, (_, i) => ({ id: i, b: -(start[i] ?? 0), c: 0, k: 0, d: 0 })));
    c.shuffle(s.deck);
    if (rank >= 5) s.deck.splice(c.upTo(s.deck.length), 0, 'earworm');
    // What offerings do before the first day.
    if (c.has('aunt')) { const [k] = c.some(1, k => c.free(k)); s.people[k].b = DEVOUT; }
    if (c.has('doorstep')) for (const k of c.some(2)) s.doors[k] = 1;
    if (c.has('bucket')) for (const k of c.some(3)) s.wet[k] = 1;
    if (c.has('pamphlet')) for (const k of c.some(3, k => !c.mine(k))) s.people[k].d = 1;
    c.dawn();
    return c;
  }
  // ---- chance, which is part of the save ----
  upTo(n) { return dice(this.s.seed + Math.imul(++this.s.n, 0x9e3779b1)).upTo(n); }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) { const j = this.upTo(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  // ---- looking ----
  has(id) { return this.s.offerings.includes(id); }
  mine(i) { return this.s.people[i].b > 0; }
  theirs(i) { return this.s.people[i].b < 0; }
  free(i) { return this.s.people[i].b === 0; }
  all(test) { const list = []; for (let i = 0; i < SPOTS; i++) if (!test || test(i)) list.push(i); return list; }
  some(n, test) { return this.shuffle(this.all(test)).slice(0, n); }
  beside(i) { return [i - 1, i + 1].filter(k => k >= 0 && k < SPOTS); }
  near(i) { return [i - 1, i, i + 1].filter(k => k >= 0 && k < SPOTS); }
  row(i) {
    let a = i, b = i;
    while (a > 0 && this.mine(a - 1)) a--;
    while (b < SPOTS - 1 && this.mine(b + 1)) b++;
    return Array.from({ length: b - a + 1 }, (_, k) => a + k);
  }
  longest() { let best = 0, now = 0; for (const p of this.s.people) best = Math.max(best, now = p.b > 0 ? now + 1 : 0); return best; }
  count() { return this.s.people.filter(p => p.b > 0).length; }
  rivals() { return this.s.people.filter(p => p.b < 0).length; }
  aimed(i) { return this.s.acts.some(a => a.at === i && (a.do === 'sway' || a.do === 'sly')); }
  cost(id) { const n = costOf(id); return n >= 2 && this.has('incense') && !this.s.once.incense ? n - 1 : n; }
  playable(h) {
    const id = this.s.hand[h];
    return !this.s.over && !!id && this.cost(id) <= this.s.prayers && (!cardOf(id).only || this.targets(h).length > 0);
  }
  targets(h) { const d = cardOf(this.s.hand[h]); return d.aim ? this.all(i => !d.only || !!d.only(this, i)) : []; }
  // ---- what cards do ----
  tell(type, more) { if (!this.quiet) this.events.push({ type, ...more, now: JSON.parse(JSON.stringify(this.s)) }); }
  sway(i, n, from = 'card') {
    const s = this.s, p = s.people[i];
    if (n <= 0 || s.over) return;
    if (from === 'card') this.hit?.add(i);
    if (p.d) { p.d--; n *= 2; }
    const held = Math.min(p.k, n), before = p.b;
    p.k -= held;
    p.b = Math.min(DEVOUT, p.b + n - held);
    this.tell('sway', { i, n: p.b - before, held, from });
    if (before < 0 && p.b >= 0) {
      s.turned++;
      if (s.habits.coats) for (const k of this.beside(i)) this.sway(k, s.habits.coats, 'habit');
    }
    if (before <= 0 && p.b > 0 && this.has('ledger') && !s.once.ledger && !this.night) { s.once.ledger = 1; this.draw(1); }
    this.settle();
  }
  flip(i) {
    const s = this.s, p = s.people[i];
    p.b = -p.b;
    p.k = 0;
    s.turned++;
    this.hit?.add(i);
    this.tell('sway', { i, n: p.b * 2, held: 0, from: 'card' });
    if (s.habits.coats) for (const k of this.beside(i)) this.sway(k, s.habits.coats, 'habit');
    this.settle();
  }
  charm(i, n) { this.s.people[i].c += n; this.tell('charm', { i, n }); }
  doubt(i, n) { this.s.people[i].d += n; this.tell('doubt', { i, n }); }
  door(i) {
    if (this.s.doors[i]) return;
    this.s.doors[i] = 1;
    this.tell('door', { i });
    this.settle();
    if (this.s.habits.hinge) this.sway(i, this.s.habits.hinge, 'habit');
  }
  undoor(i) { this.s.doors[i] = 0; this.tell('slam', { i }); }
  wet(i, n) { this.s.wet[i] = Math.min(5, this.s.wet[i] + n); this.tell('wet', { i, n }); this.settle(); }
  dry(i) { this.s.wet[i] = Math.max(0, this.s.wet[i] - 1); }
  pray(n) { this.s.prayers += n; this.tell('pray', { n }); }
  habit(id, n) { this.s.habits[id] = (this.s.habits[id] ?? 0) + n; this.tell('habit', { id }); }
  swap(i, j) { const p = this.s.people; [p[i], p[j]] = [p[j], p[i]]; this.tell('swap', { i, j }); this.settle(); }
  sort() { const rank = p => (p.b > 0 ? 0 : p.b < 0 ? 2 : 1); this.s.people = this.s.people.map((p, i) => [p, i]).sort(([a, x], [b, y]) => rank(a) - rank(b) || x - y).map(([p]) => p); this.tell('swap', {}); this.settle(); }
  draw(n) {
    const s = this.s;
    for (; n > 0 && s.hand.length < HAND; n--) {
      if (!s.deck.length) { if (!s.used.length) break; s.deck = this.shuffle(s.used); s.used = []; }
      s.hand.push(s.deck.pop());
    }
    this.tell('draw');
  }
  crumb(n) { for (; n > 0 && this.s.hand.length < HAND; n--) this.s.hand.push('crumb'); this.tell('crumb'); }
  lose(id) {
    const s = this.s;
    s.lost.push(id);
    s.gone++;
    this.tell('lose', { id });
    if (s.habits.finders) for (const k of this.some(1, k => !this.mine(k))) this.sway(k, s.habits.finders, 'habit');
    if (this.has('button') && !s.once.button && !this.night) { s.once.button = 1; this.draw(1); }
    this.settle();
  }
  // Loses cards from the top of the deck, and says what they cost together.
  mislay(n) {
    const s = this.s;
    let cost = 0;
    for (; n > 0; n--) {
      if (!s.deck.length) { if (!s.used.length) break; s.deck = this.shuffle(s.used); s.used = []; }
      const id = s.deck.pop();
      cost += costOf(id);
      this.lose(id);
    }
    return cost;
  }
  loseHand() { for (const id of this.s.hand.splice(0)) this.lose(id); }
  find(n) {
    const s = this.s;
    for (; n > 0 && s.hand.length < HAND; n--) {
      const real = s.lost.map((id, i) => i).filter(i => !cardOf(s.lost[i]).made && cardOf(s.lost[i]) !== CARDS.sofa);
      if (!real.length) break;
      s.hand.push(...s.lost.splice(real[this.upTo(real.length)], 1));
    }
    this.tell('draw');
  }
  // ---- winning ----
  settle() {
    const s = this.s;
    if (s.over) return;
    const god = GODS[s.god];
    if (god.far(this) >= god.goal) this.end('won', 'way');
    else if (this.count() === SPOTS) this.end('won', 'all');
    else if (this.rivals() === SPOTS) this.end('lost', 'all');
  }
  end(over, how) { this.s.over = over; this.s.how = how; this.tell('over', { over, how }); }
  // ---- playing ----
  play(h, i, j) {
    const s = this.s, id = s.hand[h];
    if (!this.playable(h)) return false;
    const d = cardOf(id);
    if (d.aim && !this.targets(h).includes(i)) return false;
    if (d.aim === 'two' && (!isWhole(j, 0, SPOTS - 1) || j === i)) return false;
    const cost = this.cost(id);
    if (cost < costOf(id)) s.once.incense = 1;
    s.prayers -= cost;
    s.hand.splice(h, 1);
    this.tell('play', { id, i });
    this.hit = new Set();
    d.play(this, i, level(d.n, id), j);
    // Doors: a sway at one is felt at all the others.
    if ([...this.hit].some(k => s.doors[k])) for (const k of this.all(k => s.doors[k] && !this.hit.has(k))) this.sway(k, 1, 'door');
    this.hit = null;
    s.played++;
    if (s.played % 4 === 0 && this.has('goose')) for (const k of this.some(1, k => !this.mine(k))) this.sway(k, 1, 'habit');
    if (d.habit) this.tell('kept', { id });
    else if (d.lost) this.lose(id);
    else s.used.push(id);
    this.settle();
    return true;
  }
  dawn() {
    const s = this.s, h = s.habits, first = s.day === 1, last = s.day === DAYS;
    s.played = 0;
    s.once = {};
    s.prayers = Math.max(1, PRAYERS - s.gloom + (first && this.has('handbell') ? 1 : 0) + (last && this.has('ladle') ? 2 : 0));
    s.gloom = 0;
    this.plan();
    this.tell('dawn', { day: s.day });
    this.draw(DRAW + (first && this.has('sandals') ? 2 : 0));
    if (first && this.has('crustbag')) this.crumb(2);
    if (h.leftovers) this.crumb(h.leftovers);
    if (h.drain) for (const k of this.some(h.drain, k => !s.wet[k])) this.wet(k, 1);
    if (h.nag) for (const k of this.some(h.nag, k => !this.mine(k))) this.doubt(k, 1);
    if (h.saint) for (const k of this.some(h.saint, k => !this.mine(k))) this.sway(k, 1, 'habit');
  }
  // What the rival will do this evening. It aims at places, not people.
  plan() {
    const s = this.s, r = RIVALS[s.rival], today = r.days[(s.day - 1) % r.days.length], taken = new Set();
    s.acts = [];
    // How many more people it pulls than its routine says, and how much harder it pulls the first of them.
    const might = MIGHT[r.act][r.great ? 1 : 0];
    let extra = might[0] + (s.rank >= 2 ? 1 : 0), hard = might[1];
    for (const [what, whom, many, n] of today) {
      if (what === 'worm' || what === 'gloom' || what === 'mix') { s.acts.push({ do: what, at: -1, n }); continue; }
      const pull = what === 'sway' || what === 'sly', wanted = many + (pull && whom !== 'own' ? extra : 0);
      if (pull && whom !== 'own') extra = 0;
      for (const at of this.choose(whom, wanted, pull ? taken : new Set())) {
        const more = pull && whom !== 'own' && hard > 0 ? 1 : 0;
        hard -= more;
        if (pull) taken.add(at);
        s.acts.push({ do: what, at, n: n + more });
      }
    }
  }
  choose(whom, many, taken) {
    const ok = k => !taken.has(k), bond = k => !this.theirs(k) && this.beside(k).some(j => this.theirs(j));
    if (whom === 'row') { many = Math.min(many, SPOTS); const a = this.upTo(SPOTS - many + 1); return Array.from({ length: many }, (_, k) => a + k); }
    const test = { mine: k => this.mine(k), free: k => this.free(k), own: k => this.theirs(k), bond, any: k => !this.theirs(k) || this.s.people[k].b > -DEVOUT }[whom];
    const list = this.some(many, k => ok(k) && test(k));
    // If there are too few of those, it takes others, but never more of its own.
    if (list.length < many && whom !== 'own') list.push(...this.some(many - list.length, k => ok(k) && !list.includes(k) && !this.theirs(k)));
    return list;
  }
  pull(i, n, sly) {
    const s = this.s, p = s.people[i], held = sly ? 0 : Math.min(p.c, n), before = p.b;
    p.c -= held;
    p.b = Math.max(-DEVOUT, p.b - n + held);
    this.tell('pull', { i, n: before - p.b, held, sly });
    this.settle();
  }
  // The day ends: first what the player has in the street, then the rival.
  dusk() {
    const s = this.s, h = s.habits;
    if (s.over) return;
    this.night = true;
    this.tell('dusk');
    if (this.has('stool')) for (; s.prayers > 0; s.prayers--) for (const k of this.some(1, k => this.mine(k))) this.charm(k, 2);
    for (const k of this.all(k => s.wet[k])) { this.sway(k, 1, 'puddle'); this.dry(k); }
    if (h.between) for (const k of this.some(h.between, k => !this.mine(k) && this.beside(k).some(j => this.mine(j)))) this.sway(k, 1, 'habit');
    if (h.mat) for (const k of this.all(k => s.doors[k])) this.charm(k, h.mat);
    let parasol = this.has('parasol');
    for (const a of s.acts) {
      if (s.over) break;
      if (a.do === 'sway' || a.do === 'sly') { this.pull(a.at, a.n - (parasol ? 1 : 0), a.do === 'sly'); parasol = false; }
      else if (a.do === 'stubborn') { if (this.theirs(a.at)) { s.people[a.at].k += a.n; this.tell('stubborn', { i: a.at }); } }
      else if (a.do === 'worm') { for (let k = 0; k < a.n; k++) s.used.push('earworm'); this.tell('worm'); }
      else if (a.do === 'gloom') { s.gloom += a.n; this.tell('gloom'); }
      else if (a.do === 'blow') { s.people[a.at].c = 0; s.doors[a.at] = 0; s.wet[a.at] = 0; this.tell('blow', { i: a.at }); }
      else if (a.do === 'mix') { this.shuffle(s.people); this.tell('swap', {}); this.settle(); }
    }
    s.acts = [];
    this.night = false;
    if (s.over) return;
    s.used.push(...s.hand.filter(id => id !== 'crumb'));
    s.hand = s.hand.filter(id => id === 'crumb');
    if (s.day === DAYS) return this.end(this.score() >= this.rivals() ? 'won' : 'lost', 'count');
    s.day++;
    this.dawn();
  }
  score() { return this.count() + (this.has('scales') ? 1 : 0); }
}

// ---- the journey ----
class Run {
  constructor(s) { this.s = s; }
  static start(god, rank = 0, seed = 1) {
    const s = { god, rank, seed, n: 0, stage: 0, candles: rank >= 3 ? 2 : 3, deck: [...GODS[god].deck], offerings: [], phase: 'road', roads: [], met: [], places: [], picks: [], choices: [], gift: '', road: null, c: null, won: 0, ways: 0, over: '' };
    const run = new Run(s);
    run.toRoad();
    return run;
  }
  get dice() { return dice(this.s.seed + Math.imul(++this.s.n, 0x85ebca6b)); }
  get act() { return Math.floor(this.s.stage / 3); }
  get most() { return this.s.rank >= 3 ? 2 : 3; }
  get contest() { return this.s.c && (this.live?.s === this.s.c ? this.live : (this.live = new Contest(this.s.c))); }
  toRoad() {
    const s = this.s, act = this.act, chance = this.dice, great = s.stage % 3 === 2;
    const who = chance.shuffle(Object.keys(RIVALS).filter(id => RIVALS[id].act === act && !!RIVALS[id].great === great && !s.met.includes(id)));
    const where = chance.shuffle(PLACES[act].filter(p => !s.places.includes(p)));
    const gifts = chance.shuffle(Object.keys(GIFTS).filter(id => id !== 'candle' || s.candles < this.most));
    s.roads = (great ? who.slice(0, 1) : who.slice(0, 2)).map((rival, i) => ({ rival, place: where[i], gift: great ? 'offering' : gifts[i] }));
    s.phase = 'road';
  }
  go(i) {
    const s = this.s, road = s.roads[i];
    if (s.phase !== 'road' || !road) return false;
    s.road = road;
    s.met.push(road.rival);
    s.places.push(road.place);
    this.meet();
    return true;
  }
  meet() {
    const s = this.s;
    s.c = Contest.start({ rival: s.road.rival, god: s.god, deck: s.deck, offerings: s.offerings, rank: s.rank, seed: this.dice.next(), last: s.stage === STAGES - 1 }).s;
    s.phase = 'contest';
  }
  // After a village. Losing costs a candle, and the journey goes on. The last great god has to be beaten.
  leave() {
    const s = this.s;
    if (s.phase !== 'contest' || !s.c?.over) return false;
    const won = s.c.over === 'won';
    if (won) { s.won++; if (s.c.how === 'way') s.ways++; } else s.candles--;
    s.c = null;
    s.gift = won ? s.road.gift : '';
    if (s.candles <= 0) { s.over = 'lost'; s.phase = 'end'; return true; }
    if (s.stage === STAGES - 1) { if (won) { s.over = 'won'; s.phase = 'end'; } else this.meet(); return true; }
    if (won && RIVALS[s.road.rival].great) s.candles = Math.min(this.most, s.candles + 1);
    s.picks = this.offer(s.offerings.includes('quill') ? 4 : 3);
    s.phase = 'draft';
    return true;
  }
  // Half of what is offered is from the god's own domain. Rare ones come more often later.
  offer(n) {
    const s = this.s, chance = this.dice, own = GODS[s.god].domain, list = [];
    const ids = Object.keys(CARDS).filter(id => !CARDS[id].made && !['sign', 'charm'].includes(id));
    while (list.length < n) {
      const roll = chance.upTo(100), rare = chance.upTo(100) < 8 + this.act * 8, mine = roll < 50;
      const pool = ids.filter(id => !list.includes(id) && !!CARDS[id].rare === rare && (mine ? CARDS[id].of === own : roll < 75 ? CARDS[id].of === 'any' : CARDS[id].of !== own && CARDS[id].of !== 'any'));
      if (pool.length) list.push(chance.pick(pool));
    }
    return list.map(id => (chance.upTo(100) < this.act * 15 ? `${id}+` : id));
  }
  // A card from the draft, or -1 for none.
  take(i) {
    const s = this.s;
    if (s.phase !== 'draft' || (i !== -1 && !s.picks[i])) return false;
    if (i >= 0) s.deck.push(s.picks[i]);
    s.picks = [];
    this.openGift();
    return true;
  }
  openGift() {
    const s = this.s;
    if (s.gift === 'candle') { s.candles = Math.min(this.most, s.candles + 1); s.gift = ''; }
    if (s.gift === 'offering') {
      s.choices = this.dice.shuffle(Object.keys(OFFERINGS).filter(id => !s.offerings.includes(id))).slice(0, RIVALS[s.road.rival].great ? 3 : 2);
      if (!s.choices.length) s.gift = '';
    }
    if (s.gift === 'gild' && !s.deck.some(id => !gilded(id))) s.gift = '';
    if (s.gift) s.phase = 'gift';
    else this.next();
  }
  canPick(i) { const id = this.s.deck[i]; return !!id && (this.s.gift !== 'gild' || !gilded(id)) && (this.s.gift !== 'drop' || this.s.deck.length > 5); }
  // The card in the deck, or the offering, that the gift is for. -1 for none.
  receive(i) {
    const s = this.s;
    if (s.phase !== 'gift') return false;
    if (i !== -1) {
      if (s.gift === 'offering') { if (!s.choices[i]) return false; s.offerings.push(s.choices[i]); }
      else if (!this.canPick(i)) return false;
      else if (s.gift === 'gild') s.deck[i] += '+';
      else if (s.gift === 'drop') s.deck.splice(i, 1);
      else if (s.gift === 'copy') s.deck.push(s.deck[i]);
    }
    s.choices = [];
    s.gift = '';
    this.next();
    return true;
  }
  next() { this.s.stage++; this.toRoad(); }

  // A stored run, or null if anything in it makes no sense.
  static read(d) {
    try {
      const cards = list => Array.isArray(list) && list.length < 200 && list.every(id => typeof id === 'string' && /^[a-z]+\+?$/.test(id) && own(CARDS, id.replace('+', '')) && !(CARDS[id.replace('+', '')].made && gilded(id)));
      const ids = (list, table) => Array.isArray(list) && list.every(id => own(table, id)) && new Set(list).size === list.length;
      const road = r => isObject(r) && own(RIVALS, r.rival) && typeof r.place === 'string' && r.place.length < 40 && own(GIFTS, r.gift);
      const ok = isObject(d) && own(GODS, d.god) && isWhole(d.rank, 0, RANKS.length - 1) && isWhole(d.seed) && isWhole(d.n) && isWhole(d.stage, 0, STAGES - 1) && isWhole(d.candles, 1, 3) && isWhole(d.won, 0, STAGES) && isWhole(d.ways, 0, STAGES)
        && cards(d.deck) && d.deck.length > 0 && !d.over && ids(d.offerings, OFFERINGS) && ids(d.met, RIVALS) && Array.isArray(d.places) && d.places.every(p => typeof p === 'string') && Array.isArray(d.roads) && d.roads.every(road) && (d.gift === '' || own(GIFTS, d.gift)) && cards(d.picks) && ids(d.choices, OFFERINGS);
      if (!ok) return null;
      const sound = { road: () => d.roads.length > 0, draft: () => road(d.road) && d.picks.length > 0, gift: () => road(d.road) && !!d.gift && d.gift !== 'candle' && (d.gift !== 'offering' || d.choices.length > 0), contest: () => road(d.road) && Run.sound(d.c, d, cards, ids) };
      if (!own(sound, d.phase) || !sound[d.phase]()) return null;
      return new Run({ god: d.god, rank: d.rank, seed: d.seed, n: d.n, stage: d.stage, candles: d.candles, deck: [...d.deck], offerings: [...d.offerings], phase: d.phase, roads: d.roads, met: d.met, places: d.places, picks: d.picks, choices: d.choices, gift: d.gift, road: d.road, c: d.phase === 'contest' ? d.c : null, won: d.won, ways: d.ways, over: '' });
    } catch { return null; }
  }
  static sound(c, d, cards, ids) {
    const row = (list, most) => Array.isArray(list) && list.length === SPOTS && list.every(v => isWhole(v, 0, most));
    return isObject(c) && c.god === d.god && own(RIVALS, c.rival) && c.rank === d.rank && isWhole(c.seed) && isWhole(c.n) && isWhole(c.day, 1, DAYS) && ['prayers', 'played', 'gone', 'turned', 'gloom'].every(k => isWhole(c[k], 0, 999))
      && ['', 'won', 'lost'].includes(c.over) && ['', 'way', 'all', 'count'].includes(c.how) && isObject(c.once) && isObject(c.habits) && Object.entries(c.habits).every(([k, v]) => own(CARDS, k) && isWhole(v, 0, 999))
      && ids(c.offerings, OFFERINGS) && cards(c.deck) && cards(c.hand) && c.hand.length <= HAND && cards(c.used) && cards(c.lost) && row(c.doors, 1) && row(c.wet, 5)
      && Array.isArray(c.people) && c.people.length === SPOTS && new Set(c.people.map(p => p.id)).size === SPOTS && c.people.every(p => isWhole(p.id, 0, SPOTS - 1) && isWhole(p.b, -DEVOUT, DEVOUT) && ['c', 'k', 'd'].every(k => isWhole(p[k], 0, 999)))
      && Array.isArray(c.acts) && c.acts.length < 40 && c.acts.every(a => isObject(a) && ['sway', 'sly', 'stubborn', 'worm', 'gloom', 'blow', 'mix'].includes(a.do) && isWhole(a.n, 0, 9) && (['worm', 'gloom', 'mix'].includes(a.do) ? a.at === -1 : isWhole(a.at, 0, SPOTS - 1)));
  }
}

// ---- what lasts ----
class Book {
  constructor(d = {}) {
    this.villages = whole(d.villages, 1e6);
    this.runs = whole(d.runs, 1e6);
    this.wins = zeros(GODS);
    this.ranks = zeros(GODS);
    for (const id in GODS) {
      this.wins[id] = whole(isObject(d.wins) ? d.wins[id] : 0, 1e6);
      this.ranks[id] = wholeOr(isObject(d.ranks) ? d.ranks[id] : 0, 0, RANKS.length - 1);
    }
    this.seen = Array.isArray(d.seen) ? [...new Set(d.seen.filter(id => own(CARDS, id)))] : [];
    this.taught = d.taught === true;
    this.sound = d.sound !== false;
    this.music = d.music !== false;
    this.run = isObject(d.run) ? Run.read(d.run) : null;
  }
  open(id) { return this.villages >= GODS[id].from; }
  see(ids) { for (const id of ids) { const k = id.replace('+', ''); if (!this.seen.includes(k)) this.seen.push(k); } }
  // A journey is over. Winning at the hardest step open opens the next one, for that god.
  finish(run) {
    const { god, rank, over } = run.s;
    this.runs++;
    if (over === 'won') { this.wins[god]++; if (rank === this.ranks[god]) this.ranks[god] = Math.min(RANKS.length - 1, rank + 1); }
    this.run = null;
  }
  save() { const { villages, runs, wins, ranks, seen, taught, sound, music, run } = this; return { version: 1, villages, runs, wins, ranks, seen, taught, sound, music, run: run ? run.s : null }; }
}
