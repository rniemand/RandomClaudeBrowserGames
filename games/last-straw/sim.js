// The rules of The Last Straw: the hay, what is buried in it, walking, digging, sneezing, animals, the shop, checking saves.
// No page, drawing or sound. Everything to balance is in the tables here or the getters of Sim.

// ---- tables ----
// Never reorder STACKS or their finds: saves hold them by place. `R` and `H` are metres. `straws` is how many there really are.
const STACKS = [
  {
    name: 'The mending heap', who: 'goose', from: 'Granny Goose', place: 'barn', R: 2.4, H: 1.5, straws: 10000, helper: 'pig',
    needle: 'The sewing needle', text: 'Six centimetres long. Granny found it again straight away, by sitting on it.',
    ask: 'I was mending the scarecrow, dear, and I dropped my needle. In there. Somewhere.',
    thanks: 'Oh, well done! The scarecrow can have his trousers back.',
    finds: [['sock', 'The other sock', 'So this is where they all go.'], ['penny', 'A lucky penny', 'Not that lucky. It was in a haystack.'], ['button', 'The scarecrow’s eye', 'He has been winking at everybody for years.']],
  },
  {
    name: 'The woolly pile', who: 'sheep', from: 'Baabara', place: 'barn', R: 3.6, H: 2.2, straws: 50000, helper: 'hens',
    needle: 'The knitting needle', text: 'The other one is still holding half a sleeve.',
    ask: 'I am knitting myself a jumper. They took my last one. Now one of my needles has rolled away.',
    thanks: 'Lovely! Four sleeves to go.',
    finds: [['remote', 'The TV remote', 'The telly has been showing the snail channel since March.'], ['yarn', 'A ball of wool', 'Baabara says it is a photo of her mother.'], ['biscuit', 'Half a biscuit', 'It was a whole one when you found it.']],
  },
  {
    name: 'The dance floor', who: 'rooster', from: 'DJ Cock-a-Doodle', place: 'yard', R: 5.5, H: 3.2, straws: 250000, helper: 'goat',
    needle: 'The record needle', text: 'Without it, the barn dance was just a barn.',
    ask: 'Big party tonight! But my record player has no needle, and I only know one song. It starts at five in the morning.',
    thanks: 'Turn it up! Nobody is sleeping in tomorrow. Nobody ever does.',
    finds: [['bell', 'More cowbell', 'The song needed exactly this.'], ['disco', 'A disco ball', 'The hens would like to lay one.'], ['banana', 'A banana', 'Do not answer it. It is not a phone.']],
  },
  {
    name: 'Shipwreck stack', who: 'duck', from: 'Captain Quack', place: 'yard', R: 8, H: 4.6, straws: 1000000, helper: 'mole',
    needle: 'The compass needle', text: 'It points north. The Captain points everywhere else.',
    ask: 'My compass has lost its needle! I have been sailing round this pond since Tuesday.',
    thanks: 'North is THAT way! And there is the shore. It was three metres off.',
    finds: [['bottle', 'A message in a bottle', 'It says: “Please send another bottle.”'], ['rubberduck', 'A rubber duck', 'The Captain salutes it. They served together.'], ['map', 'A treasure map', 'X marks this exact spot. You are standing on it.']],
  },
  {
    name: 'The bald patch', who: 'tree', from: 'Douglas the fir tree', place: 'field', R: 12, H: 6.5, straws: 5000000, helper: 'donkey',
    needle: 'The pine needle', text: 'He had 94,001. Then he had 94,000. He noticed at once.',
    ask: 'I have lost a needle. Yes, I have others. That is not the point. Well, it is ONE of the points.',
    thanks: 'That is the one! Put it back, please. Left a bit. Perfect.',
    finds: [['bauble', 'A glass ball', 'Douglas says he only wore it once.'], ['cane', 'A candy cane', 'For very small sheep who limp.'], ['cone', 'A pine cone', 'An ice cream for squirrels.']],
  },
  {
    name: 'Prickle mountain', who: 'hedgehog', from: 'Mr Spike', place: 'field', R: 18, H: 9.5, straws: 20000000, helper: 'cow',
    needle: 'The hedgehog’s needle', text: 'It fits between number 4,211 and number 4,212.',
    ask: 'One of my spines is missing. There is a draught, and I know it is coming from the back.',
    thanks: 'Ahh. Warm again! Come here, let me hug you. No? Nobody ever wants to.',
    finds: [['balloon', 'A balloon', 'Mr Spike asks you to hold it. Far away.'], ['apple', 'An apple', 'It keeps the doctor away, if you throw it well.'], ['umbrella', 'An umbrella', 'It was raining cats and dogs. They all landed in the hay.']],
  },
  {
    name: 'Mission control', who: 'hamster', from: 'Commander Crumb', place: 'dusk', R: 26, H: 13, straws: 100000000, helper: 'elephant',
    needle: 'The rocket’s needle', text: 'It goes in the fuel gauge. It was pointing at “nearly”.',
    ask: 'The needle fell off our fuel gauge! The tank may be full. Or it may not. We take off in ten minutes. Or we may not.',
    thanks: 'The tank is full! Of hamster food. Who did that? It was me. Three, two, one...',
    finds: [['helmet', 'A space helmet', 'Size: hamster. Also fits one tomato.'], ['moonrock', 'A bit of the Moon', 'It is not cheese. Somebody has checked. Twice.'], ['alien', 'A green doll', 'It was not here yesterday. It says it is a doll.']],
  },
  {
    name: 'The very big one', who: 'cat', from: 'Cleocatra', place: 'dusk', R: 38, H: 25.5, straws: 500000000, helper: 'mouse',
    needle: 'Cleopatra’s Needle', text: 'Cut from one stone, as tall as a house of seven floors. “I only put it down for a second.”',
    ask: 'You there. I have mislaid my needle. It is 21 metres tall, made of stone, and weighs as much as thirty elephants. You cannot miss it.',
    thanks: 'Purrfect. Now carry it home for me. Mind the stairs.',
    finds: [['bandage', 'A very long bandage', 'A mummy would like it back. He is feeling the cold.'], ['scarab', 'A golden beetle', 'It rolled something in here. Best not to ask what.'], ['pyramid', 'A tiny pyramid', 'Flat-packed. There are three stones left over.']],
  },
];
// `power` is straws a second. `beat` is how long one pull takes. `r` is how wide it grabs, in metres.
const TOOLS = [
  { name: 'Bare hands', text: 'You have two. That is plenty.', power: 55, beat: 0.45, r: 0.5, cost: 0 },
  { name: 'A rake', text: 'Do not step on it. Somebody always steps on it.', power: 130, beat: 0.5, r: 0.75, cost: 350 },
  { name: 'A pitchfork', text: 'Like dinner, but bigger.', power: 380, beat: 0.5, r: 1.05, cost: 3500 },
  { name: 'A leaf blower', text: 'For leaves, it says. Hay has not read it.', power: 750, beat: 0.1, r: 1.5, cost: 20000 },
  { name: 'A vacuum cleaner', text: 'The bag is going to be a problem.', power: 2200, beat: 0.1, r: 2.2, cost: 95000 },
  { name: 'A jet engine', text: 'The plane has another one.', power: 6500, beat: 0.1, r: 3.4, cost: 450000 },
  { name: 'A tornado in a jar', text: 'Shake well. Open once.', power: 20000, beat: 0.1, r: 5, cost: 2200000 },
  { name: 'A tractor beam', text: 'It came off a very shiny tractor. From space.', power: 65000, beat: 0.1, r: 7.5, cost: 10000000 },
];
const UPS = {
  grease: { name: 'Elbow grease', text: 'Digs more at every pull', cost: 60, more: 1.6, most: 60 },
  wide: { name: 'Long arms', text: 'Digs wider', cost: 120, more: 2.6, most: 10 },
  baler: { name: 'A better baler', text: 'Every straw pays more', cost: 200, more: 2, most: 24 },
  boots: { name: 'Bouncy boots', text: 'Run faster, jump higher', cost: 90, more: 3, most: 8 },
  pepper: { name: 'Pepper', text: 'Much bigger sneezes', cost: 400, more: 2.4, most: 14 },
  nose: { name: 'A nose warmer', text: 'Hamlet sniffs again sooner', cost: 700, more: 4, most: 6, needs: 'pig' },
};
// Found asleep in the hay. `power` is straws a second for each level. A level costs `cost` times a bit more each time.
const HELPERS = {
  pig: { name: 'Hamlet', kind: 'a pig', wakes: 'To sniff, or not to sniff? He can smell a needle through hay. Press his button!' },
  hens: { name: 'The hens', kind: 'three hens', wakes: 'They were looking for the same needle. Now they scratch for you.', power: 30, cost: 600 },
  goat: { name: 'Billy', kind: 'a goat', wakes: 'He has eaten half the haystack already, and would like the rest.', power: 100, cost: 3000 },
  mole: { name: 'Moley', kind: 'a mole', wakes: 'He thought he was in Australia. He digs from below.', power: 250, cost: 13000 },
  donkey: { name: 'Hodge', kind: 'a donkey', wakes: 'He was told to wait here. That was in spring. He carries a lot.', power: 800, cost: 60000 },
  cow: { name: 'Moo-riel', kind: 'a cow', wakes: 'This was her bed AND her breakfast.', power: 2200, cost: 260000 },
  elephant: { name: 'Tiny', kind: 'an elephant', wakes: 'Nobody has ever won a game of hide and seek against Tiny before.', power: 7000, cost: 1200000 },
  mouse: { name: 'The boss', kind: 'a mouse', wakes: 'She has a whistle and a very small hat. All the animals work twice as hard.' },
};
const GRID = 96, STEEP = 1.05, EYE = 1.35, LAST = 0.03, EGGS = 6, FEVER = 40;
const COUNT = (n, most, or = 0) => (Number.isInteger(n) && n >= 0 && n <= most ? n : or);
const AMOUNT = (n, or = 0) => (Number.isFinite(n) && n >= 0 ? n : or);

// ---- the hay: how high it lies in each square of a grid, around the middle of the heap ----
class Hay {
  constructor(n, seed) {
    const { R, H, straws } = STACKS[n], chance = dice(seed), a = chance.fraction() * 6, b = chance.fraction() * 6;
    Object.assign(this, { n, R, H, cell: R * 2.7 / (GRID - 1), h: new Float32Array(GRID * GRID), x0: 0, x1: -1, z0: 0, z1: -1, turn: 0 });
    this.half = this.cell * (GRID - 1) / 2;
    this.crumb = H * 0.012;
    let sum = 0;
    for (let j = 0, i = 0; j < GRID; j++) for (let k = 0; k < GRID; k++, i++) {
      const x = (k * this.cell - this.half) / R, z = (j * this.cell - this.half) / R, turn = Math.atan2(z, x);
      const edge = 1 + Math.sin(turn * 3 + a) * 0.05 + Math.sin(turn * 5 + b) * 0.03, far = Math.hypot(x, z) / edge;
      const lumps = 1 + Math.sin(x * 5 + a) * Math.sin(z * 6 + b) * 0.07 + Math.sin(x * 11 + b) * Math.sin(z * 9 + a) * 0.03;
      this.h[i] = far < 1 ? H * (1 - far ** 2.3) * lumps : 0;
      sum += this.h[i];
    }
    // Let it settle first, or the whole heap would slide at the first touch.
    this.wake(1, GRID - 2, 1, GRID - 2);
    for (let i = 0; i < 300 && this.slump(); i++);
    sum = this.h.reduce((a, b) => a + b, 0);
    // Straws to one cubic metre, so that the heap holds exactly as many as it says.
    this.dense = straws / (sum * this.cell ** 2);
    this.left = straws;
  }
  // The square of a place, held inside the grid.
  at(v) { return Math.max(0, Math.min(GRID - 1.001, (v + this.half) / this.cell)); }
  high(x, z) {
    if (Math.abs(x) >= this.half || Math.abs(z) >= this.half) return 0;
    const u = this.at(x), v = this.at(z), k = Math.floor(u), j = Math.floor(v), s = u - k, t = v - j, i = j * GRID + k, { h } = this;
    return (h[i] * (1 - s) + h[i + 1] * s) * (1 - t) + (h[i + GRID] * (1 - s) + h[i + GRID + 1] * s) * t;
  }
  wake(k0, k1, j0, j1) {
    if (this.x1 < this.x0) Object.assign(this, { x0: k0, x1: k1, z0: j0, z1: j1 });
    else Object.assign(this, { x0: Math.min(this.x0, k0), x1: Math.max(this.x1, k1), z0: Math.min(this.z0, j0), z1: Math.max(this.z1, j1) });
  }
  // Takes up to `straws` around a place. Returns how many it got.
  dig(x, z, r, straws) {
    const { h, cell, half, crumb } = this, wide = Math.max(r, cell * 1.3), area = cell * cell, bit = n => Math.max(1, Math.min(GRID - 2, n));
    const k0 = bit(Math.ceil((x - wide + half) / cell)), k1 = bit(Math.floor((x + wide + half) / cell)), j0 = bit(Math.ceil((z - wide + half) / cell)), j1 = bit(Math.floor((z + wide + half) / cell));
    let want = straws / this.dense / area, got = 0;
    for (let pass = 0; pass < 3 && want > 1e-9; pass++) {
      let sum = 0;
      const weigh = (j, k) => Math.max(0, 1 - ((k * cell - half - x) ** 2 + (j * cell - half - z) ** 2) / wide ** 2);
      for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) if (h[j * GRID + k] > 0) sum += weigh(j, k);
      if (!sum) break;
      const each = want / sum;
      for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
        const i = j * GRID + k, w = weigh(j, k);
        if (h[i] <= 0 || !w) continue;
        let take = Math.min(h[i], each * w);
        if (h[i] - take < crumb) take = h[i];
        h[i] -= take;
        want -= take;
        got += take;
      }
    }
    if (got) this.wake(k0, k1, j0, j1);
    this.changed ||= got > 0;
    const count = Math.min(this.left, got * area * this.dense);
    this.left -= count;
    return count;
  }
  // Hay slides into holes until no side is too steep. Only looks where something moved.
  slump() {
    if (this.x1 < this.x0) return false;
    const { h, cell } = this, k0 = Math.max(1, this.x0 - 1), k1 = Math.min(GRID - 3, this.x1 + 1), j0 = Math.max(1, this.z0 - 1), j1 = Math.min(GRID - 3, this.z1 + 1), m = STEEP * cell;
    this.x1 = this.x0 - 1;
    this.changed = true;
    const slide = (i, o, most, share, k, j) => {
      const d = h[i] - h[o];
      if (d > most || d < -most) {
        const go = (d > 0 ? d - most : d + most) * share;
        h[i] -= go;
        h[o] += go;
        // Crumbling goes on for ever in ever smaller bits. Those do not count.
        if (go > cell * 0.002 || go < -cell * 0.002) this.wake(k - 1, k + 1, j, j + 1);
      }
    };
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const i = j * GRID + k;
      slide(i, i + 1, m, 0.2, k, j);
      slide(i, i + GRID, m, 0.2, k, j);
      slide(i, i + GRID + 1, m * 1.414, 0.1, k, j);
      slide(i, i + GRID - 1, m * 1.414, 0.1, k, j);
    }
    return true;
  }
  clear() {
    this.h.fill(0);
    this.left = 0;
    this.wake(1, GRID - 2, 1, GRID - 2);
  }
  pack() {
    const top = this.H * 1.3;
    let text = '';
    for (const v of this.h) text += String.fromCharCode(Math.min(255, Math.ceil(v / top * 255)));
    return btoa(text);
  }
  unpack(text) {
    let bytes;
    try { bytes = atob(text); } catch { return false; }
    if (bytes.length !== this.h.length) return false;
    let sum = 0;
    for (let i = 0; i < bytes.length; i++) sum += this.h[i] = bytes.charCodeAt(i) / 255 * this.H * 1.3;
    this.left = Math.min(STACKS[this.n].straws, sum * this.cell ** 2 * this.dense);
    return true;
  }
}

// ---- the game ----
class Sim {
  constructor(data = {}) {
    const list = (v, n) => Array.from({ length: n }, (_, i) => Array.isArray(v) && v[i] === true);
    this.events = [];
    this.money = AMOUNT(data.money);
    this.time = AMOUNT(data.time);
    this.dug = AMOUNT(data.dug);
    this.sneezes = COUNT(data.sneezes, 1e9);
    this.round = COUNT(data.round, 1e6);
    this.tool = COUNT(data.tool, TOOLS.length - 1);
    this.needles = list(data.needles, STACKS.length);
    this.clears = list(data.clears, STACKS.length);
    this.finds = list(data.finds, STACKS.length * 3);
    this.ups = Object.fromEntries(Object.entries(UPS).map(([id, u]) => [id, COUNT(data.ups?.[id], u.most)]));
    this.helpers = Object.fromEntries(Object.keys(HELPERS).map(id => [id, COUNT(data.helpers?.[id], 999)]));
    this.fever = Math.min(1, AMOUNT(data.fever));
    this.n = COUNT(data.n, STACKS.length - 1);
    if (!this.open(this.n)) this.n = 0;
    this.begin(this.n, COUNT(data.seed, 4294967295, null), data);
  }
  save() {
    const { money, time, dug, sneezes, round, tool, needles, clears, finds, ups, helpers, fever, n, seed, ring, sniffs } = this;
    return { version: 1, money, time, dug, sneezes, round, tool, needles, clears, finds, ups, helpers, fever, n, seed, ring, sniffs, hay: this.hay.pack(), taken: this.items.map(i => i.taken), over: this.over, last: this.last, cleared: this.cleared };
  }
  // A heap opens when the needle in the one before is found.
  open(n) { return n === 0 || !!this.needles[n - 1] || !!this.needles[n]; }
  get next() {
    const i = this.needles.indexOf(false);
    return i < 0 ? STACKS.length - 1 : i;
  }
  begin(n, seed = null, data = null) {
    if (!this.open(n)) return false;
    this.n = n;
    this.seed = seed ?? Math.floor(Math.random() * 4294967296);
    this.hay = new Hay(n, this.seed);
    this.place = STACKS[n];
    this.bury();
    this.ring = null;
    this.sniffs = 0;
    this.over = this.last = this.cleared = false;
    if (data && typeof data.hay === 'string' && Array.isArray(data.taken) && this.hay.unpack(data.hay)) {
      this.items.forEach((item, i) => { item.taken = data.taken[i] === true; });
      this.over = data.over === true;
      this.cleared = data.cleared === true;
      this.last = data.last === true && !this.cleared;
      this.sniffs = COUNT(data.sniffs, 1000);
      const { ring } = data;
      if (ring && [ring.x, ring.z, ring.r].every(Number.isFinite) && ring.r > 0) this.ring = { x: ring.x, z: ring.z, r: ring.r };
      if (this.over) this.needle.taken = true;
    }
    Object.assign(this, { x: 0, z: this.place.R * 1.15 + 3.8, y: 0, up: 0, yaw: 0, pitch: Math.min(0.2, this.place.R * 0.012 - 0.15), pull: 0, sniffIn: 0, checkIn: 0, aim: null, seek: null, seekIn: 0, air: false });
    this.crew = Object.keys(HELPERS).filter(id => this.helpers[id] && HELPERS[id].power).map(id => this.worker(id));
    return true;
  }
  worker(id, x = null, z = null) {
    const a = Math.random() * 6.3;
    return { id, x: x ?? Math.cos(a) * this.place.R * 1.15, z: z ?? Math.sin(a) * this.place.R * 1.15, tx: 0, tz: 0, goIn: 0, workIn: Math.random(), yaw: 0, busy: false };
  }
  // Where things lie. Same seed, same places.
  bury() {
    const chance = dice(this.seed ^ 0x51ab), { R } = this.place, lie = (type, near, far, low, high, more) => {
      const a = chance.fraction() * Math.PI * 2, r = R * (near + (far - near) * chance.fraction()), x = Math.cos(a) * r, z = Math.sin(a) * r, top = this.hay.high(x, z);
      return { type, x, z, top, y: top * (low + (high - low) * chance.fraction()), taken: false, seen: false, ...more };
    };
    const big = this.n === STACKS.length - 1;
    // Cleopatra's Needle stands up, so it shows long before it is free.
    this.needle = big ? lie('needle', 0.22, 0.3, 0.42, 0.42) : lie('needle', 0.25, 0.62, 0.05, 0.22);
    this.items = [this.needle, lie('helper', 0.1, 0.55, 0.45, 0.65, { id: this.place.helper })];
    this.place.finds.forEach(([id], i) => this.items.push(lie('find', 0.15, 0.75, 0.15, 0.7, { id, i: this.n * 3 + i })));
    for (let i = 0; i < EGGS; i++) this.items.push(lie('egg', 0.1, 0.8, i < 2 ? 0.75 : 0.2, i < 2 ? 0.9 : 0.8));
    // Who is awake already is not asleep in there.
    if (this.helpers[this.place.helper]) this.items[1].taken = true;
    for (const item of this.items) if (item.type === 'find' && this.finds[item.i]) item.taken = true;
  }

  // ---- what there is to balance ----
  get gear() { return TOOLS[this.tool]; }
  get power() { return this.gear.power * 1.1 ** this.ups.grease; }
  get wide() { return this.gear.r * (1 + this.ups.wide * 0.07); }
  get reach() { return Math.max(3.2, this.wide * 3.2); }
  get speed() { return (2.6 + this.place.R * 0.13) * (1 + this.ups.boots * 0.1); }
  get found() { return this.finds.filter(Boolean).length; }
  get pay() { return 0.1 * 1.06 ** this.ups.baler * (1 + this.found * 0.05) * (this.round + 1); }
  // What the whole heap is worth, for prizes.
  get worth() { return this.place.straws * 0.1 * (this.round + 1); }
  get prize() { return Math.round(this.worth * 0.15); }
  get egg() { return Math.round(this.worth * 0.015); }
  get sniffWait() { return 30 * 0.82 ** this.ups.nose; }
  get sneeze() { return this.power * 10 * 1.22 ** this.ups.pepper; }
  work(id) {
    const l = this.helpers[id], { power } = HELPERS[id];
    return power && l ? power * l * 1.5 ** Math.floor(l / 5) * (this.helpers.mouse ? 2 : 1) : 0;
  }
  get left() { return this.last ? 1 : this.cleared ? 0 : Math.max(this.over ? 0 : 1, Math.round(this.hay.left)); }
  get done() { return 1 - this.hay.left / this.place.straws; }

  // ---- the shop ----
  cost(id) {
    if (id === 'tool') return TOOLS[this.tool + 1]?.cost ?? null;
    if (HELPERS[id]) return HELPERS[id].cost && this.helpers[id] ? Math.round(HELPERS[id].cost * 1.42 ** (this.helpers[id] - 1)) : null;
    const u = UPS[id], l = this.ups[id];
    return l >= u.most ? null : Math.round(u.cost * u.more ** l);
  }
  // Nothing is shown before it is nearly affordable, so the first look at the shop is not a wall of text.
  shown(id) {
    if (id === 'tool') return true;
    if (HELPERS[id]) return !!this.helpers[id] && !!HELPERS[id].cost;
    const u = UPS[id];
    if (u.needs && !this.helpers[u.needs]) return false;
    return !!this.ups[id] || this.money >= u.cost * 0.4 || this.n > 1;
  }
  canBuy(id) { const c = this.cost(id); return c !== null && this.shown(id) && this.money >= c; }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    if (id === 'tool') this.tool++;
    else if (HELPERS[id]) this.helpers[id]++;
    else this.ups[id]++;
    this.events.push({ type: 'buy', id });
    return true;
  }

  // ---- digging ----
  earn(amount) { this.money += amount; }
  take(x, z, r, straws, who) {
    const got = this.hay.dig(x, z, r, straws);
    if (!got) return 0;
    this.dug += got;
    this.earn(got * this.pay);
    this.events.push({ type: 'dig', who, x, z, y: this.hay.high(x, z), r, got });
    return got;
  }
  // Follows a line from the eye to the hay or the floor. Returns null if it goes into the sky.
  ray([dx, dy, dz], most = 200) {
    const ex = this.x, ey = this.y + EYE, ez = this.z;
    let far = 0.25;
    const under = d => ey + dy * d <= this.hay.high(ex + dx * d, ez + dz * d);
    for (let step = 0.12; far < most; far += step, step *= 1.04) {
      if (!under(far)) continue;
      let a = Math.max(0, far - step), b = far;
      for (let i = 0; i < 6; i++) { const mid = (a + b) / 2; if (under(mid)) b = mid; else a = mid; }
      return { x: ex + dx * b, y: ey + dy * b, z: ez + dz * b, far: b };
    }
    return null;
  }
  get ahead() {
    const c = Math.cos(this.pitch);
    return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c];
  }
  // Where a player who just holds the button should go: the needle, the hay inside the sniffed ring, or the nearest hay.
  target() {
    const { needle, ring, hay } = this;
    if (this.last) return { x: 0, z: 0 };
    if (needle.seen && !needle.taken) return needle;
    let best = null, least = Infinity;
    for (let j = 1; j < GRID - 1; j++) for (let k = 1; k < GRID - 1; k++) {
      if (hay.h[j * GRID + k] <= hay.crumb) continue;
      const x = k * hay.cell - hay.half, z = j * hay.cell - hay.half, outside = ring && !this.over ? Math.max(0, Math.hypot(x - ring.x, z - ring.z) - ring.r * 0.8) : 0;
      const d = Math.hypot(x - this.x, z - this.z) + outside * 20;
      if (d < least) { least = d; best = { x, z }; }
    }
    return best;
  }
  // Turns and walks there by itself. True when it can be reached.
  approach(to, dt, turn, near = this.reach * 0.55) {
    const dx = to.x - this.x, dz = to.z - this.z, flat = Math.hypot(dx, dz), y = this.hay.high(to.x, to.z);
    if (turn) {
      const by = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - this.yaw), Math.cos(Math.atan2(-dx, -dz) - this.yaw)), down = Math.atan2(y - this.y - EYE, Math.max(0.3, flat));
      if (flat > 0.2) this.yaw += Math.max(-3.5 * dt, Math.min(3.5 * dt, by));
      this.pitch += Math.max(-2 * dt, Math.min(2 * dt, Math.max(-1.3, down) - this.pitch));
    }
    if (flat < near) return true;
    this.walk(dx / flat, dz / flat, dt);
    return false;
  }
  walk(x, z, dt) {
    this.x += x * this.speed * dt;
    this.z += z * this.speed * dt;
    const most = this.edge, far = Math.hypot(this.x, this.z);
    if (far > most) { this.x *= most / far; this.z *= most / far; }
  }
  get edge() { return this.place.place === 'barn' ? 8.5 : this.place.R * 1.45 + 6; }
  jump() {
    if (this.air) return;
    this.air = true;
    this.up = 4.2 + this.ups.boots * 0.6 + Math.sqrt(this.place.R) * 0.35;
    this.events.push({ type: 'jump' });
  }

  // `input`: x and z from -1 to 1 to walk, `dig` while the button is held, `line` a direction if a finger points
  // somewhere else than the middle, and `looking` while the player turns the view, which the game must then leave alone.
  step(dt, input = {}) {
    this.time += dt;
    const { x = 0, z = 0 } = input;
    if (x || z) {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), len = Math.max(1, Math.hypot(x, z));
      this.walk((x * c + z * s) / len, (z * c - x * s) / len, dt);
    }
    this.pull = Math.max(0, this.pull - dt);
    this.sniffIn = Math.max(0, this.sniffIn - dt);
    const line = input.line ?? this.ahead;
    this.aim = this.ray(line, this.reach);
    this.busy = false;
    if (input.dig) this.labour(dt, line, input);
    this.animals(dt);
    this.hay.slump();
    this.fall(dt);
    this.checkIn -= dt;
    if (this.checkIn <= 0) {
      this.checkIn = 0.1;
      this.uncover();
    }
  }
  labour(dt, line, input) {
    const { needle } = this, hit = this.aim, near = (o, r) => Math.hypot(o.x - (hit?.x ?? 1e9), o.z - (hit?.z ?? 1e9)) < r || Math.hypot(o.x - this.x, o.z - this.z) < r;
    const grab = Math.max(1.2, this.place.R * 0.06);
    if (needle.seen && !needle.taken && near(needle, grab)) return this.pick();
    if (this.last) {
      if (near({ x: 0, z: 0 }, 1.5)) return this.finish();
      return void this.approach({ x: 0, z: 0 }, dt, !input.looking, 1);
    }
    // It is out there shining: the button goes straight to it.
    if (needle.seen && !needle.taken && !input.line) return void this.approach(needle, dt, !input.looking, grab * 0.7);
    if (hit && this.pile(hit.x, hit.z) > 0) {
      return this.grab(hit);
    }
    // Too far or nothing there: go to it.
    const far = this.ray(line, this.place.R * 4);
    if (far && this.hay.high(far.x, far.z) > this.hay.crumb) {
      // Right below, on a steep side, it can be out of reach with nowhere to walk. Dig it all the same.
      if (this.approach(far, dt, false)) this.grab(far);
      return;
    }
    // A finger on the bare floor: walk there.
    if (input.line) return void (far && this.approach(far, dt, false, 0.8));
    this.seekIn -= dt;
    if (!this.seek || this.seekIn <= 0) {
      this.seekIn = 0.4;
      this.seek = this.target();
    }
    // Close by, but not quite in view: take it anyway, or a last wisp at one's feet would hold up everything.
    if (this.seek && this.approach(this.seek, dt, !input.looking)) this.grab(this.seek);
  }
  grab({ x, z }) {
    this.busy = true;
    if (this.pull > 0) return;
    this.pull = this.gear.beat;
    if (this.take(x, z, this.wide, this.power * this.gear.beat, 'you')) this.itch(this.gear.beat);
  }
  // Whether any hay lies within half a grab.
  pile(x, z) {
    const r = Math.max(this.wide * 0.6, this.hay.cell);
    let most = 0;
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) most = Math.max(most, this.hay.high(x + a, z + b));
    return most > this.hay.crumb ? most : 0;
  }
  itch(seconds) {
    if (this.fever >= 1) return;
    this.fever = Math.min(1, this.fever + seconds / FEVER);
    if (this.fever === 1) this.events.push({ type: 'itch' });
  }
  achoo() {
    if (this.fever < 1 || this.last) return false;
    // A sneeze at the sky still hits the heap.
    const at = this.aim && this.pile(this.aim.x, this.aim.z) ? this.aim : this.target();
    if (!at) return false;
    this.fever = 0;
    this.sneezes++;
    this.events.push({ type: 'sneeze', x: at.x, z: at.z });
    this.take(at.x, at.z, this.wide * 2.6, this.sneeze, 'sneeze');
    return true;
  }
  // Hamlet draws a ring on the hay. The needle is in it, and each ring is smaller.
  sniff() {
    if (!this.helpers.pig || this.sniffIn > 0 || this.over || this.needle.seen) return false;
    const { R } = this.place, r = Math.max(R * 0.16, R * 0.62 * 0.72 ** this.sniffs), { x, z } = this.needle;
    this.ring = { x, z, r };
    // Anywhere, as long as the needle is inside and most of the ring lies on the heap.
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * 6.3, off = Math.random() * r * 0.8, at = { x: x + Math.cos(a) * off, z: z + Math.sin(a) * off, r };
      if (Math.hypot(at.x, at.z) > Math.max(R * 0.5, R - r)) continue;
      this.ring = at;
      break;
    }
    this.sniffs++;
    this.sniffIn = this.sniffWait;
    this.seek = null;
    this.events.push({ type: 'sniff', ...this.ring });
    return true;
  }
  animals(dt) {
    const { R } = this.place;
    for (const a of this.crew) {
      a.goIn -= dt;
      a.workIn -= dt;
      if (a.goIn <= 0) {
        a.goIn = 4 + Math.random() * 5;
        // A few tries to find hay. They do not know where the needle is.
        for (let i = 0; i < 12; i++) {
          const t = Math.random() * 6.3, r = Math.sqrt(Math.random()) * R * 1.05;
          a.tx = Math.cos(t) * r;
          a.tz = Math.sin(t) * r;
          if (this.hay.high(a.tx, a.tz) > this.hay.crumb * 3) break;
        }
      }
      const dx = a.tx - a.x, dz = a.tz - a.z, far = Math.hypot(dx, dz), go = (1 + R * 0.16) * dt;
      a.busy = far < go + 0.1;
      if (!a.busy) { a.x += dx / far * go; a.z += dz / far * go; a.yaw = Math.atan2(dx, dz); }
      if (a.workIn <= 0 && !this.last) {
        a.workIn += 0.5;
        if (a.workIn < 0) a.workIn = 0.5;
        if (!this.take(a.x, a.z, 0.4 + R * 0.07, this.work(a.id) * 0.5, a.id)) a.goIn = Math.min(a.goIn, 0.5);
      }
    }
  }
  fall(dt) {
    const floor = Math.max(0, this.hay.high(this.x, this.z) - 0.12);
    if (this.air) {
      this.up -= 11 * dt;
      this.y += this.up * dt;
      if (this.y > floor || this.up > 0) return;
      this.air = false;
      this.y = floor;
      this.events.push({ type: 'land', soft: floor > 0 });
    } else this.y += (floor - this.y) * Math.min(1, dt * 9);
  }
  uncover() {
    for (const item of this.items) {
      if (item.taken || item.seen || this.hay.high(item.x, item.z) > item.y + 0.005) continue;
      if (item.type === 'needle') {
        item.seen = true;
        this.events.push({ type: 'glint', x: item.x, z: item.z });
      } else this.gain(item);
    }
    if (!this.last && !this.cleared && this.hay.left > 0 && this.hay.left < this.place.straws * LAST) {
      // Nobody has to hunt for crumbs. What is left blows away, all but one.
      for (const item of this.items) if (!item.taken && item.type !== 'needle') this.gain(item);
      this.earn(this.hay.left * this.pay);
      this.dug += this.hay.left;
      this.hay.clear();
      this.uncover();
    }
    // The needle comes first, then the last straw.
    if (!this.last && !this.cleared && this.over && !this.hay.left) {
      this.last = true;
      this.events.push({ type: 'last' });
    }
  }
  gain(item) {
    item.taken = true;
    const { x, z, y } = item;
    if (item.type === 'egg') {
      this.earn(this.egg);
      this.events.push({ type: 'egg', x, y, z, pay: this.egg });
    } else if (item.type === 'find') {
      this.finds[item.i] = true;
      this.events.push({ type: 'find', x, y, z, id: item.id, i: item.i });
    } else if (!this.helpers[item.id]) {
      this.helpers[item.id] = 1;
      if (HELPERS[item.id].power) this.crew.push(this.worker(item.id, x, z));
      this.events.push({ type: 'wake', x, y, z, id: item.id });
    }
  }
  pick() {
    if (this.over || !this.needle.seen) return;
    const first = !this.needles[this.n];
    this.needle.taken = this.over = true;
    this.needles[this.n] = true;
    this.ring = null;
    const pay = this.prize;
    this.earn(pay);
    // All the cheering wakes whoever is still asleep, so nobody can miss a helper.
    if (!this.items[1].taken) this.gain(this.items[1]);
    this.events.push({ type: 'needle', n: this.n, pay, first, end: first && this.n === STACKS.length - 1 });
  }
  finish() {
    this.last = false;
    this.cleared = true;
    const first = !this.clears[this.n], pay = Math.round(this.worth * 0.15);
    this.clears[this.n] = true;
    this.dug++;
    this.earn(pay);
    this.events.push({ type: 'cleared', first, pay });
  }
  // The harvest comes in again: same customers, as careless as ever, and every straw pays more.
  harvest() {
    if (!this.needles.every(Boolean)) return false;
    this.round++;
    this.needles.fill(false);
    return this.begin(0);
  }
}
