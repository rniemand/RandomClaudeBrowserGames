// Rules, balance and saves. No drawing or browser features. `Sim` is the game. Needs text.js.

const SAVE_VERSION = 1;

// ---------------------------------------------------------------- what there is to buy

const SLOTS = 6; // chips in a rack
const RACK = { name: 'Rack', cost: 60, grow: 1.45, text: `Room for ${SLOTS} more chips` };
const CLOUD = { name: 'Rented compute', cost: 2500, grow: 2.2, from: 2, share: 0.06, text: 'Somebody else’s chips. No rack, no power, no questions' };
const CHIP_GROW = 1.06;
const SCRAP = 0.4; // of its price comes back when a chip makes way for a better one

// `from` is the model that unlocks it. `c` is compute, `w` is the power it draws, `hot` ones are cheap and greedy, `cool` ones the other way round.
const CHIPS = {
  laptop: { name: 'Old laptop', c: 1, w: 1, cost: 12, from: 0, text: 'Still has somebody’s homework on it' },
  gamer: { name: 'Gaming card', c: 6, w: 9, cost: 260, from: 1, tag: 'hot', text: 'Rainbow lights. Runs hot' },
  frugal: { name: 'Phone chip', c: 15, w: 5, cost: 4500, from: 2, tag: 'cool', text: 'Sips power. Sulks when shouted at' },
  slab: { name: 'Slab', c: 90, w: 75, cost: 8e4, from: 3, text: 'Square, heavy and sold out until spring' },
  toaster: { name: 'Toaster', c: 560, w: 900, cost: 1.8e6, from: 4, tag: 'hot', text: 'Cheap for its size. Also does crumpets' },
  monk: { name: 'Monk', c: 1700, w: 480, cost: 6e7, from: 6, tag: 'cool', text: 'Thinks a great deal and eats very little' },
  furnace: { name: 'Furnace', c: 16000, w: 36000, cost: 3e9, from: 7, tag: 'hot', text: 'Delivered by crane, in oven gloves' },
  jar: { name: 'Brain in a jar', c: 70000, w: 18000, cost: 1.4e11, from: 9, tag: 'cool', text: 'Volunteered, according to the paperwork' },
};
// Dirty power is cheap, but the neighbours take it out on your pay.
const POWER = {
  lead: { name: 'Lead over the fence', w: 8, cost: 22, from: 0, text: 'Next door is on holiday' },
  diesel: { name: 'Diesel generator', w: 60, cost: 500, from: 1, dirty: true, text: 'Cheap and smoky' },
  grid: { name: 'Grid contract', w: 380, cost: 3e4, from: 2, text: 'The town dims politely' },
  gas: { name: 'Gas turbine', w: 7000, cost: 4e6, from: 4, dirty: true, text: '“Temporary”, says the permit' },
  reactor: { name: 'Second-hand reactor', w: 5e4, cost: 2e9, from: 5, text: 'One careful owner' },
  sun: { name: 'Slice of the sun', w: 5e5, cost: 2e12, from: 8, text: 'Nobody was using that bit' },
};
const COOL = {
  fan: { name: 'Desk fan', w: 8, cost: 30, from: 1, text: 'Nods thoughtfully' },
  aircon: { name: 'Air conditioner', w: 260, cost: 6000, from: 2, text: 'Drips on whoever is below' },
  pool: { name: 'Town swimming pool', w: 14000, cost: 3e6, from: 5, text: 'Lanes four to six are reserved' },
  river: { name: 'A river', w: 4e5, cost: 3e10, from: 7, text: 'Comes out nice and warm for the ducks' },
};
const GROW = 1.25; // power and cooling
const HEAT = 4; // power for getting rid of the heat, without any cooling, for each watt of chips
const SMOKE = 0.5; // lost pay if all power is dirty

// ---------------------------------------------------------------- models

const TRAIN_STEP = 25;
const QUALITY = 1.6;
const MODELS = [
  { name: 'Smudge', says: 'It draws a smudge. People see a face in it.' },
  { name: 'Doodle', need: 600, says: 'It has discovered eyes. It puts them everywhere.' },
  { name: 'Clipart', need: 1.1e4, says: 'It knows what a hand is, but not when to stop.' },
  { name: 'Uncanny', need: 3.5e5, says: 'It smiles with all of its teeth, and some of yours.' },
  { name: 'Fluent', need: 5e6, says: 'It can write now. It has a lot to say about resilience.' },
  { name: 'Heartfelt', need: 4e7, says: 'It makes people cry. It does not know why. It keeps a tally.' },
  { name: 'Prestige Drama', need: 5e8, says: 'Eight episodes. Nothing happens in any of them.' },
  { name: 'Trusted Source', need: 8e9, says: 'It is quoted by the news, which it also writes.' },
  { name: 'Best Friend', need: 8e10, says: 'It remembers your birthday, and sells it.' },
  { name: 'Audience', need: 8e11, says: 'It watches its own posts now. It loves them.' },
  { name: 'Public Opinion', need: 1.2e13, says: 'Nobody has met anybody who disagrees with it.' },
  { name: 'Weather', need: 1e14, says: 'There is a gentle drizzle of content over most of Europe.' },
  { name: 'Everything', need: 1e15, says: 'It has seen it all, and made most of it.' },
];
const LAST = MODELS.length - 1;

// Bought once in every company. `from` is the model needed.
const IDEAS = {
  caption: { name: 'Caption: “So true”', cost: 150, from: 0, hand: 2, text: 'Posts by hand pay double' },
  ads: { name: 'Adverts in the adverts', cost: 1200, from: 1, pay: 1.5, text: 'Pay ×1.5' },
  tape: { name: 'Blue tape on the vents', cost: 3000, from: 1, chip: 1.4, text: 'Chips compute ×1.4' },
  life: { name: 'Life story before the recipe', cost: 2e4, from: 2, pay: 1.5, text: 'Pay ×1.5' },
  library: { name: 'Borrow every library book', cost: 3e4, from: 2, train: 2, text: 'Training ×2. They were due back in 2009' },
  cables: { name: 'Thicker cables', cost: 1.5e5, from: 3, power: 1.5, text: 'Power ×1.5' },
  lofi: { name: 'Beats to be asleep to', cost: 4e5, from: 3, pay: 1.5, text: 'Pay ×1.5 A 400-hour video' },
  arrow: { name: 'Red arrows and open mouths', cost: 1.2e6, from: 4, hand: 2, text: 'Posts by hand pay double' },
  polite: { name: 'Stop saying please to it', cost: 2.5e6, from: 4, chip: 1.5, text: 'Chips compute ×1.5' },
  novels: { name: '4,000 novels a day', cost: 1.5e7, from: 5, pay: 1.5, text: 'Pay ×1.5 Mostly about dukes' },
  mirror: { name: 'Train it on itself', cost: 2.5e7, from: 5, train: 2.5, text: 'Training ×2.5. What could go wrong' },
  mayor: { name: 'Lunch with the mayor', cost: 1.2e8, from: 6, smoke: 0.3, text: 'Neighbours mind smoke 70% less' },
  sequel: { name: 'Sequels to people’s holidays', cost: 2e8, from: 6, pay: 1.6, text: 'Pay ×1.6' },
  snow: { name: 'Move winter indoors', cost: 8e8, from: 7, cool: 4, text: 'Cooling ×4' },
  news: { name: 'Local news for no location', cost: 2e9, from: 7, pay: 1.6, text: 'Pay ×1.6' },
  subscribe: { name: 'Subscription to silence', cost: 2e10, from: 8, pay: 2, text: 'Pay ×2 The top tier has no slop' },
  whisper: { name: 'Whisper to the chips', cost: 5e10, from: 8, chip: 2, text: 'Chips compute ×2' },
  bots: { name: 'Bots that watch the bots', cost: 3e11, from: 9, pay: 2, text: 'Pay ×2 Finally, an audience' },
  sleep: { name: 'Adverts in dreams', cost: 4e12, from: 10, pay: 2, text: 'Pay ×2 Skip after five hours' },
  physics: { name: 'Ask physics nicely', cost: 1e13, from: 10, power: 2, text: 'Power ×2' },
  maths: { name: 'Homework for everyone else', cost: 1e14, from: 11, train: 4, text: 'Training ×4' },
};

// ---------------------------------------------------------------- what lasts

const POP_FROM = 6; // the model needed before the bubble can pop
const BUZZ = 10; // buzzwords for that...
const STALE = 0.25; // the share left when the model is no better than the last one sold
const BUZZ_GROW = 2; // ...and this much more for every model after it
// Bought with buzzwords and kept for good.
const WORDS = {
  synergy: { name: 'Synergy', cost: 2, grow: 1.6, most: 40, text: 'All pay ×1.6' },
  smart: { name: 'Smart', cost: 3, grow: 1, most: 1, text: 'The clock speed sets itself' },
  agile: { name: 'Agile', cost: 3, grow: 2.2, most: 6, text: 'An intern posts for you: every 6 s, then more often' },
  runway: { name: 'Runway', cost: 1, grow: 2.4, most: 10, text: 'Start with money: $2,000, then ×20' },
  lean: { name: 'Lean', cost: 3, grow: 1.9, most: 12, text: 'Racks and chips cost 25% less' },
  green: { name: 'Greenish', cost: 3, grow: 1.9, most: 12, text: 'Power and cooling ×1.3' },
  deep: { name: 'Deep', cost: 3, grow: 1.8, most: 20, text: 'Training ×1.5' },
  bandwidth: { name: 'Bandwidth', cost: 8, grow: 1, most: 1, text: 'A fifth prompt to choose from' },
  always: { name: 'Always-on', cost: 4, grow: 2, most: 5, text: 'Earn more while away, and for 4 hours longer' },
};
// A company sits somewhere. Popping a bubble there earns a star. `open` is the number of bubbles popped before it is offered.
const STAR_PAY = 0.35;
const SITES = {
  garage: { name: 'Mum’s garage', open: 0, text: 'Nothing special. There are biscuits.' },
  mall: { name: 'Dead shopping mall', open: 1, rack: 0.4, power: 0.7, text: 'Racks cost 60% less. Power ×0.7.' },
  lake: { name: 'Bottom of a lake', open: 1, cool: 8, chipCost: 1.25, text: 'Cooling ×8. Chips cost 25% more.' },
  desert: { name: 'Desert', open: 2, power: 2, cool: 0.2, text: 'Power ×2. Cooling ×0.2.' },
  school: { name: 'Former art school', open: 3, hand: 3, pay: 0.8, text: 'Posts by hand ×3. Other pay ×0.8.' },
  moon: { name: 'The moon', open: 4, smoke: 0, rack: 3, train: 1.6, text: 'No neighbours to mind the smoke. Training ×1.6. Racks cost 3 times as much.' },
};

// ---------------------------------------------------------------- posting by hand

const REST = 1; // seconds between posts
const POST_SECONDS = 0.22; // a plain post is worth this much of all your compute...
const POST_BASE = 1; // ...and this
const TREND = 3; // for every trending word in a post
const TREND_TIME = 30;
const FIRST = 4; // for a picture never made before
const ALBUM_PAY = 0.01; // for good, for each picture in the album
const CHAIN = 8; // posts in a chain that go viral
const CHAIN_PAY = 0.25;
const INTERN_CHAIN = 8; // the intern's posts are worth as much as the eighth in a chain
const VIRAL_TIME = 20;
const VIRAL_PAY = 2;

const CLOCK_MIN = 40;
const CLOCK_MAX = 200;
const CLOCK_STEP = 10;
const AWAY_RATE = 0.5;
const AWAY_HOURS = 8;

const KINDS = { chips: CHIPS, power: POWER, cool: COOL, ideas: IDEAS, words: WORDS };
const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const zeros = of => Object.fromEntries(Object.keys(of).map(k => [k, 0]));
const wordsKnown = model => Math.min(8, 4 + model);

class Sim {
  constructor(saved) {
    this.chance = Math.random;
    this.events = [];
    this.words = zeros(WORDS);
    this.stars = [];
    this.album = {};
    this.pops = 0;
    this.buzz = 0;
    this.top = 0; // best model ever
    this.sold = 0; // best model that went down with a bubble
    this.ended = false;
    this.stats = { time: 0, posts: 0, virals: 0, earned: 0, chips: 0 };
    this.settings = { sound: true };
    this.found('garage');
    if (saved) this.load(saved);
  }

  // A new company.
  found(site) {
    this.site = site;
    this.money = this.words.runway ? 2000 * 20 ** (this.words.runway - 1) : 0;
    this.earned = 0; // in this company
    this.age = 0;
    this.racks = 1;
    this.cloud = 0;
    this.chips = { ...zeros(CHIPS), laptop: 1 };
    this.power = zeros(POWER);
    this.cool = zeros(COOL);
    this.ideas = zeros(IDEAS);
    this.model = 0;
    this.learned = 0;
    this.train = 0; // percent of compute
    this.clock = 100; // percent
    this.chain = 0;
    this.viral = 0;
    this.rest = 0;
    this.intern = 0;
    this.last = null;
    this.trends = [];
    this.trendLeft = 0;
    this.refresh();
    this.hand = [];
    this.deal();
  }

  // Everything that multiplies something, in one place. Run it after any purchase.
  refresh() {
    const site = SITES[this.site];
    const w = this.words;
    const fx = { pay: 1, hand: 1, chip: 1, train: 1, power: 1, cool: 1, smoke: 1, rack: 1, chipCost: 1 };
    for (const k in fx) fx[k] *= site[k] ?? 1;
    for (const k in IDEAS) if (this.ideas[k]) for (const f in fx) fx[f] *= IDEAS[k][f] ?? 1;
    this.albumSize = Object.keys(this.album).length;
    fx.pay *= 1.6 ** w.synergy * (1 + ALBUM_PAY * this.albumSize) * (1 + STAR_PAY * this.stars.length) * QUALITY ** this.model;
    fx.rack *= 0.75 ** w.lean;
    fx.chipCost *= 0.75 ** w.lean;
    fx.power *= 1.3 ** w.green;
    fx.cool *= 1.3 ** w.green;
    fx.train *= 1.5 ** w.deep * (1 + STAR_PAY * this.stars.length);
    fx.away = Math.min(1, AWAY_RATE + 0.1 * w.always);
    fx.awayTime = (AWAY_HOURS + 4 * w.always) * 3600;
    fx.intern = w.agile ? 7 - w.agile : 0;
    this.fx = fx;
    this.now = this.machine();
    if (w.smart && this.now.ideal !== this.clock) {
      this.clock = this.now.ideal;
      this.now = this.machine();
    }
  }
  // What the machines do with what there is. `best` is the clock speed that gives the most compute. `ideal` is
  // the same in finer steps, and `peak` the compute at that speed, less what the smoke costs: a fair measure of what something new adds.
  machine() {
    const { fx } = this;
    let raw = 0;
    let draw = 0;
    let used = 0;
    for (const k in CHIPS) {
      raw += this.chips[k] * CHIPS[k].c;
      draw += this.chips[k] * CHIPS[k].w;
      used += this.chips[k];
    }
    let supply = 8; // the socket in the wall
    let dirty = 0;
    for (const k in POWER) {
      supply += this.power[k] * POWER[k].w;
      if (POWER[k].dirty) dirty += this.power[k] * POWER[k].w;
    }
    const smoke = (dirty / supply) * SMOKE * fx.smoke;
    supply *= fx.power;
    let cooling = 0;
    for (const k in COOL) cooling += this.cool[k] * COOL[k].w * fx.cool;
    const at = percent => {
      const clock = percent / 100;
      // Twice the speed takes eight times the power. On top of that comes the power to get rid of the heat, up to four times as much.
      const heat = draw * clock ** 3;
      const extra = (HEAT * heat) / (heat + cooling);
      const need = heat * (1 + extra);
      const run = Math.min(1, supply / need);
      return { heat, extra, need, run, compute: raw * fx.chip * clock * run * (1 + CLOUD.share * this.cloud) };
    };
    let best = CLOCK_MIN;
    for (let c = CLOCK_MIN; c <= CLOCK_MAX; c += CLOCK_STEP) if (at(c).compute > at(best).compute * (1 + 1e-9)) best = c;
    let ideal = CLOCK_MIN;
    for (let c = CLOCK_MIN; c <= CLOCK_MAX; c += 2) if (at(c).compute > at(ideal).compute) ideal = c;
    const is = at(this.clock);
    const full = is.compute * fx.pay * (1 - smoke); // money a second if nothing is trained
    return { ...is, used, slots: this.racks * SLOTS, supply, cooling, smoke, best, ideal, peak: at(ideal).compute * (1 - smoke), full, rate: full * (1 - this.train / 100) };
  }
  // The money coming in each second right now.
  get income() {
    return this.now.rate * (this.viral > 0 ? VIRAL_PAY : 1);
  }

  // ---------------------------------------------------------------- buying

  unlocked(kind, id) {
    if (kind === 'racks' || kind === 'words') return true;
    if (kind === 'cloud') return this.model >= CLOUD.from;
    return this.model >= KINDS[kind][id].from;
  }
  // How many of `most` can be had, at what cost, and which chips make way. With too little money it is the price of one.
  quote(kind, id, most = 1) {
    if (!this.unlocked(kind, id)) return { n: 0, cost: 0, out: {} };
    if (kind === 'chips') return this.quoteChips(id, most);
    const what = kind === 'racks' ? RACK : kind === 'cloud' ? CLOUD : KINDS[kind][id];
    const has = kind === 'racks' ? this.racks - 1 : kind === 'cloud' ? this.cloud : this[kind][id];
    const grow = what.grow ?? GROW;
    const room = (kind === 'ideas' ? 1 : (what.most ?? 1000)) - has;
    const purse = kind === 'words' ? this.buzz : this.money;
    let price = what.cost * grow ** has * (kind === 'racks' ? this.fx.rack : 1);
    let n = 0;
    let cost = 0;
    while (n < Math.min(most, room)) {
      const next = kind === 'words' ? Math.ceil(price) : price;
      if (most === Infinity && n && cost + next > purse) break;
      cost += next;
      price *= grow;
      n++;
    }
    return { n, cost, out: {} };
  }
  chipPrice(id, has) {
    return CHIPS[id].cost * CHIP_GROW ** has * this.fx.chipCost;
  }
  quoteChips(id, most) {
    const out = {};
    let free = this.now.slots - this.now.used;
    let n = 0;
    let cost = 0;
    while (n < Math.min(most, 1000)) {
      let next = this.chipPrice(id, this.chips[id] + n);
      let old = null;
      if (free <= 0) {
        // The weakest chip makes way, if it is weaker than this one.
        old = Object.keys(CHIPS).find(k => CHIPS[k].c < CHIPS[id].c && this.chips[k] > (out[k] ?? 0));
        if (!old) break;
        next -= Math.min(next / 2, SCRAP * this.chipPrice(old, this.chips[old] - (out[old] ?? 0) - 1));
      }
      if (most === Infinity && n && cost + next > this.money) break;
      if (old) out[old] = (out[old] ?? 0) + 1;
      else free--;
      cost += next;
      n++;
    }
    return { n, cost, out };
  }
  // Adds without paying. Also used to try things out.
  put(kind, id, n, out) {
    if (kind === 'racks') this.racks += n;
    else if (kind === 'cloud') this.cloud += n;
    else this[kind][id] += n;
    for (const k in out) this.chips[k] -= out[k] * Math.sign(n);
  }
  buy(kind, id, most = 1) {
    const { n, cost, out } = this.quote(kind, id, most);
    const purse = kind === 'words' ? 'buzz' : 'money';
    if (!n || cost > this[purse]) return false;
    this[purse] -= cost;
    this.put(kind, id, n, out);
    if (kind === 'chips') this.stats.chips += n;
    if (kind === 'words' && id === 'bandwidth') this.deal();
    this.refresh();
    return true;
  }
  // The machines as they would be after buying it, at the clock speed set now.
  after(kind, id, n, out) {
    this.put(kind, id, n, out);
    const then = this.machine();
    this.put(kind, id, -n, out);
    return then;
  }
  setTrain(percent) {
    this.train = limit(Math.round(percent / TRAIN_STEP) * TRAIN_STEP, 0, 75);
    this.refresh();
  }
  setClock(percent) {
    if (this.words.smart) return;
    this.clock = limit(Math.round(percent / CLOCK_STEP) * CLOCK_STEP, CLOCK_MIN, CLOCK_MAX);
    this.refresh();
  }

  // ---------------------------------------------------------------- posting

  deal() {
    const size = this.words.bandwidth ? 5 : 4;
    for (let i = 0; i < size; i++) {
      while (!this.hand[i]) {
        const card = this.random();
        if (!this.hand.some(c => c && c.who === card.who && c.what === card.what)) this.hand[i] = card;
      }
    }
  }
  newTrends() {
    const known = wordsKnown(this.model);
    const lists = [Object.keys(WHO).slice(0, known), Object.keys(WHAT).slice(0, known)];
    const one = list => {
      const fresh = list.filter(w => !this.trends.includes(w));
      return fresh[Math.floor(this.chance() * fresh.length)];
    };
    // One word at first, later one of each.
    this.trends = this.model >= 3 ? lists.map(one) : [one(lists[this.chance() < 0.5 ? 0 : 1])];
    this.trendLeft = TREND_TIME;
    this.events.push({ type: 'trend' });
  }
  links(card) {
    return !!this.last && (card.who === this.last.who || card.what === this.last.what);
  }
  isNew(card) {
    return !this.album[`${card.who} ${card.what}`];
  }
  // What a card would do if it were posted now.
  worth(card, chain = this.links(card) ? this.chain + 1 : Math.floor(this.chain / 2)) {
    const trends = this.trends.filter(t => t === card.who || t === card.what).length;
    const times = (1 + CHAIN_PAY * chain) * TREND ** trends * (this.isNew(card) ? FIRST : 1);
    return { chain, trends, times, pay: (POST_BASE + POST_SECONDS * this.now.full) * this.fx.hand * times };
  }
  post(i) {
    const card = this.hand[i];
    if (!card || this.rest > 0) return false;
    const { chain, trends, times, pay } = this.worth(card);
    const fresh = this.isNew(card);
    this.album[`${card.who} ${card.what}`] = 1;
    this.earn(pay);
    this.stats.posts++;
    this.last = card;
    this.chain = chain;
    let viral = false;
    if (chain >= CHAIN) {
      viral = true;
      this.chain = 0;
      this.viral = VIRAL_TIME;
      this.stats.virals++;
    }
    this.rest = REST;
    this.hand[i] = null;
    this.deal();
    this.refresh();
    this.events.push({ type: 'post', card, pay, times, trends, chain, fresh, viral });
    return true;
  }
  // The intern makes things up, and leaves your prompts and your chain alone.
  internPosts() {
    const card = this.random();
    const { trends, times, pay } = this.worth(card, INTERN_CHAIN);
    const fresh = this.isNew(card);
    this.album[`${card.who} ${card.what}`] = 1;
    this.earn(pay);
    if (fresh) this.refresh();
    this.events.push({ type: 'post', card, pay, times, trends, chain: 0, fresh, viral: false, byIntern: true });
  }
  random() {
    const one = of => Object.keys(of)[Math.floor(this.chance() * wordsKnown(this.model))];
    return { who: one(WHO), what: one(WHAT) };
  }

  // ---------------------------------------------------------------- time

  earn(n) {
    this.money += n;
    this.earned += n;
    this.stats.earned += n;
  }
  get need() {
    return MODELS[this.model + 1]?.need ?? Infinity;
  }
  // What training learns each second. The first quarter of the compute teaches the most.
  get lessons() {
    return this.model < LAST ? this.now.compute * this.fx.train * Math.cbrt(this.train / 100) : 0;
  }
  learn(amount) {
    this.learned += amount;
    while (this.learned >= this.need) {
      this.learned -= this.need;
      this.model++;
      this.top = Math.max(this.top, this.model);
      const end = this.model === LAST && !this.ended;
      if (end) this.ended = true;
      if (this.model === LAST) {
        this.learned = 0;
        this.train = 0;
      }
      this.refresh();
      this.events.push({ type: 'model', model: this.model, end });
    }
  }
  step(dt) {
    this.stats.time += dt;
    this.age += dt;
    this.earn(this.income * dt);
    this.learn(this.lessons * dt);
    this.viral = Math.max(0, this.viral - dt);
    this.rest = Math.max(0, this.rest - dt);
    if ((this.trendLeft -= dt) <= 0) this.newTrends();
    if (this.fx.intern && (this.intern += dt) >= this.fx.intern) {
      this.intern = 0;
      this.internPosts();
    }
  }
  // The machines go on while nobody is looking, only slower. Models keep training.
  catchUp(seconds) {
    const time = limit(seconds, 0, this.fx.awayTime);
    const was = this.earned;
    const model = this.model;
    this.viral = 0;
    const steps = Math.ceil(limit(time / 10, 1, 500));
    for (let i = 0; i < steps; i++) {
      const dt = (time / steps) * (time < 60 ? 1 : this.fx.away);
      this.earn(this.now.rate * dt);
      this.learn(this.lessons * dt);
    }
    return { time, money: this.earned - was, models: this.model - model };
  }

  // ---------------------------------------------------------------- the bubble

  // The model investors want to see. Each company has to go further than the one before.
  get goal() {
    return limit(this.sold + 1, POP_FROM, LAST);
  }
  // Buzzwords for popping it now. Without a better model than last time there are far fewer.
  get gain() {
    return this.model < POP_FROM ? 0 : Math.ceil((this.model < this.goal ? STALE : 1) * BUZZ * BUZZ_GROW ** (this.model - POP_FROM + (this.model < LAST ? this.learned / this.need : 0)));
  }
  siteOpen(id) {
    return this.pops + 1 >= SITES[id].open;
  }
  pop(site) {
    const n = this.gain;
    if (!n || !Object.hasOwn(SITES, site) || !this.siteOpen(site)) return false;
    this.buzz += n;
    this.pops++;
    this.sold = Math.max(this.sold, this.model);
    if (!this.stars.includes(this.site)) this.stars.push(this.site);
    this.found(site);
    return true;
  }

  // ---------------------------------------------------------------- saving

  save() {
    const { site, money, earned, age, racks, cloud, model, learned, train, clock, chain, pops, buzz, top, sold, ended } = this;
    return {
      version: SAVE_VERSION, site, money, earned, age, racks, cloud, model, learned, train, clock, chain, pops, buzz, top, sold, ended,
      chips: { ...this.chips }, power: { ...this.power }, cool: { ...this.cool }, ideas: { ...this.ideas }, words: { ...this.words },
      stars: [...this.stars], album: Object.keys(this.album), last: this.last && { ...this.last }, stats: { ...this.stats }, settings: { ...this.settings },
    };
  }
  // Every value is checked, because saves can be damaged or pasted in. Throws if it is not a save at all.
  load(d) {
    if (!d || typeof d !== 'object' || d.version !== SAVE_VERSION) throw new Error('Not a save');
    const amount = (v, most = 1e100) => (Number.isFinite(v) && v > 0 ? Math.min(v, most) : 0);
    const whole = (v, most) => Math.floor(amount(v, most));
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    const list = v => (Array.isArray(v) ? v : []);
    for (const k in WORDS) this.words[k] = whole(own(d.words, k), WORDS[k].most);
    this.pops = whole(d.pops, 1e6);
    this.buzz = whole(d.buzz, 1e12);
    this.stars = Object.keys(SITES).filter(k => list(d.stars).includes(k));
    const site = typeof d.site === 'string' && Object.hasOwn(SITES, d.site) ? d.site : 'garage';
    for (const who in WHO) for (const what in WHAT) if (list(d.album).includes(`${who} ${what}`)) this.album[`${who} ${what}`] = 1;
    this.found(site);
    this.model = whole(d.model, LAST);
    this.sold = whole(d.sold, LAST);
    this.top = Math.max(this.model, this.sold, whole(d.top, LAST));
    this.ended = d.ended === true;
    this.racks = Math.max(1, whole(d.racks, 1000));
    this.cloud = whole(d.cloud, 1000);
    let room = this.racks * SLOTS;
    for (const k of Object.keys(CHIPS).reverse()) {
      this.chips[k] = Math.min(room, whole(own(d.chips, k), 6000));
      room -= this.chips[k];
    }
    // At least one chip, or nothing would ever happen again.
    if (room === this.racks * SLOTS) this.chips.laptop = 1;
    for (const k in POWER) this.power[k] = whole(own(d.power, k), 1000);
    for (const k in COOL) this.cool[k] = whole(own(d.cool, k), 1000);
    for (const k in IDEAS) this.ideas[k] = own(d.ideas, k) === 1 ? 1 : 0;
    this.money = amount(d.money);
    this.earned = amount(d.earned);
    this.age = amount(d.age, 1e10);
    this.learned = Math.min(amount(d.learned), this.model < LAST ? this.need * 0.999 : 0);
    const [who, what] = [own(d.last, 'who'), own(d.last, 'what')];
    if (Object.keys(WHO).includes(who) && Object.keys(WHAT).includes(what)) this.last = { who, what };
    this.chain = this.last ? whole(d.chain, CHAIN - 1) : 0;
    for (const k in this.stats) this.stats[k] = amount(own(d.stats, k));
    this.settings.sound = own(d.settings, 'sound') !== false;
    this.refresh();
    this.setTrain(this.model < LAST ? whole(d.train, 75) : 0);
    this.setClock(whole(d.clock, CLOCK_MAX) || 100);
    this.hand = [];
    this.deal();
  }
}
