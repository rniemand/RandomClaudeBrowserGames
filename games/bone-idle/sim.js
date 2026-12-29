// Rules, balance and saves. No drawing or browser features. `Sim` is the game. Needs text.js.

const SAVE_VERSION = 1;

// ---------------------------------------------------------------- building a beast by hand

const REST = 0.3; // seconds between bones
const MOST_BONES = 12;
const WOW = 2; // for every bone...
const WOW_NEW = 2; // ...more for the first of an animal that is not on the beast yet...
const WOW_ODD = 1; // ...more for things that were never alive...
const WOW_AGAIN = 1.5; // ...more for every head or tail already there...
const WOW_CRAZE = 2; // ...times this if it is what people want
const WOW_WHOLE = 1.5; // all of it, once there is a head, a limb and a tail
// Doubt is the chance, in percent, that a bone is one too many.
const DOUBT = 1;
const DOUBT_NEW = 2;
const DOUBT_ODD = 1;
const DOUBT_AGAIN = 2; // for every head or tail already there
const PLASTER = 0.12; // the chance that a card is plaster, which halves the doubt
const WRECK = 0.25; // the share of the wow that is left when it falls apart
const SPECIES = 1.5; // wow for a kind of beast nobody has seen before...
const SPECIES_PAY = 0.01; // ...which also pays for good, and so does every objection
const RUSH = 0.25; // a beast on show brings in this many seconds of pay for each wow...
const RUSH_BASE = 1; // ...and this
const PAPER = 0.3; // a beast in the journal is worth this many seconds of digging for each wow...
const PAPER_BASE = 0.8; // ...and this
const CRAZE_TIME = 30;

// ---------------------------------------------------------------- the museum

const PLINTHS = 3;
const PLINTH = { name: 'Plinth', cost: 40, grow: 2.4, most: 17, text: 'One more beast on show' };
const HELPER = { name: 'Apprentice', cost: 400, grow: 2.6, most: 12, from: 1, text: 'Builds beasts all day. Unsupervised' };
const HELPER_TIME = 40; // seconds for one of them to build a beast...
const HELPER_WOW = 7; // ...with this much wow
const GRADE = 2.1; // a bone from one layer further down draws this much better
const TICKET = 1.45; // and makes tickets this much dearer
const PRICE = 0.05; // pounds a second for each visitor
const GROW = 1.18;

// `from` is the layer that unlocks it, `n` what it adds.
const ROOMS = {
  cupboard: { name: 'Broom cupboard', n: 12, cost: 15, from: 0, text: 'Cosy. Mind the brooms' },
  corridor: { name: 'Corridor', n: 70, cost: 350, from: 1, text: 'You have to leave the way you came in' },
  hall: { name: 'Hall with an echo', n: 420, cost: 9000, from: 2, text: 'An echo' },
  tent: { name: 'Tent in the car park', n: 2600, cost: 2.6e5, from: 4, text: 'Weather permitting' },
  palace: { name: 'Borrowed palace', n: 24000, cost: 1.4e7, from: 6, text: 'They are away until Thursday' },
  street: { name: 'Next door, and next door’s next door', n: 2.6e5, cost: 9e8, from: 8, text: 'They were very nice about it' },
  county: { name: 'The county', n: 3e6, cost: 6e10, from: 10, text: 'Please do not touch the hills' },
};
// Keeps people from asking.
const TRUST = {
  coat: { name: 'White coat', n: 25, cost: 25, from: 0, text: 'Nobody argues with a white coat' },
  latin: { name: 'Label in Latin', n: 160, cost: 700, from: 1, text: 'It says “please wipe your feet”' },
  footnote: { name: 'Footnotes', n: 1000, cost: 2e4, from: 2, text: 'They only refer to each other' },
  expert: { name: 'Sleeping expert', n: 7000, cost: 7e5, from: 4, text: 'He nods off, which counts as a nod' },
  school: { name: 'University, by post', n: 7e4, cost: 4.5e7, from: 6, text: 'Founded on Tuesday' },
  book: { name: 'Encyclopaedia, own edition', n: 8e5, cost: 3e9, from: 8, text: 'A to M so far. You are under G, for genius' },
  law: { name: 'Law of nature', n: 1e7, cost: 2.4e11, from: 10, text: 'Passed by three votes to two' },
};
const DIGGERS = {
  nephew: { name: 'Nephew with a spoon', n: 1, cost: 30, from: 0, text: 'He was told there would be treasure' },
  dog: { name: 'Dog', n: 6, cost: 500, from: 1, text: 'Finds bones. Loses bones' },
  mole: { name: 'Trained moles', n: 40, cost: 1.2e4, from: 2, text: 'They dig in a straight line, for a mole' },
  pirate: { name: 'Retired pirate', n: 260, cost: 3e5, from: 3, text: 'Marks everything with an X' },
  shovel: { name: 'Steam shovel', n: 2200, cost: 1e7, from: 5, text: 'Runs on tea' },
  worm: { name: 'Enormous worm', n: 2.2e4, cost: 4.5e8, from: 7, text: 'Do not show it the dog' },
  volcano: { name: 'Second-hand volcano', n: 2.6e5, cost: 2.4e10, from: 9, text: 'Digs from the other side' },
};

// How boldly the signs are worded. `load` is how much trust each visitor then needs.
const CLAIMS = [
  { name: 'Honest', pay: 0.6, load: 0, sign: 'A pile of bones, mostly.' },
  { name: 'Modest', pay: 1, load: 1, sign: 'Quite an old animal.' },
  { name: 'Generous', pay: 1.5, load: 3, sign: 'It was as long as two buses.' },
  { name: 'Bold', pay: 2.2, load: 9, sign: 'It invented the bus.' },
  { name: 'Shameless', pay: 3.2, load: 27, sign: 'It is asleep. Do not wake it.' },
];
const TRUST_BASE = 40;
// The Professor calls. If the signs claim more than he can believe, there is a scandal.
const CALL_TIME = 150;
const CALL_WARN = 14; // on the steps from here...
const CALL_IN = 6; // ...and inside from here
const GRANT = 25; // seconds of pay if he likes it
const CLOSED = 45; // seconds without visitors if he does not

// ---------------------------------------------------------------- layers

const LAYERS = [
  { name: 'Topsoil', says: 'Worms, a sock, and rather a lot of duck.' },
  { name: 'Somebody’s Picnic', need: 300, says: 'The sandwiches are still good. The somebody is not mentioned.' },
  { name: 'Lost Property', need: 4000, says: 'Eleven umbrellas and a wooden leg. Nobody has claimed the leg.' },
  { name: 'Romans, Again', need: 5e4, says: 'It is always Romans. You put them back.' },
  { name: 'The Car Park Before This One', need: 7e5, says: 'Your ticket ran out in the year 900.' },
  { name: 'Mammoth Party', need: 9e6, says: 'It got out of hand. There are paper hats.' },
  { name: 'Ice', need: 1.1e8, says: 'Something in there is waving. You wave back.' },
  { name: 'Swamp', need: 1.2e9, says: 'You lose a boot. It comes back with a note.' },
  { name: 'Rather Old', need: 1.5e10, says: 'The rocks here grumble about the rocks above.' },
  { name: 'Older Than That', need: 1.8e11, says: 'All the bones are left ones.' },
  { name: 'Before Bones', need: 1.8e12, says: 'Everybody here was soft and very polite.' },
  { name: 'Before Tuesday', need: 1.3e13, says: 'There are no days yet. It feels like a Sunday.' },
  { name: 'The Bottom', need: 8e13, says: 'There is a door.' },
];
const LAST = LAYERS.length - 1;

// Bought once in every town.
const IDEAS = {
  biscuit: { name: 'Biscuits at the workbench', cost: 120, from: 0, hand: 2, text: 'Beasts you build pay and dig double' },
  poster: { name: 'Poster with teeth on it', cost: 900, from: 1, draw: 1.5, text: 'Draws ×1.5 visitors' },
  shop: { name: 'Exit through the gift shop', cost: 2500, from: 1, pay: 1.5, text: 'Pay ×1.5' },
  gloves: { name: 'Glue that dries clear', cost: 7000, from: 1, skill: 1.5, text: 'Apprentices’ beasts ×1.5' },
  lamp: { name: 'Dig at night too', cost: 3e4, from: 2, dig: 1.6, text: 'Digging ×1.6' },
  scones: { name: 'A café with one scone', cost: 5e4, from: 2, pay: 1.5, text: 'Pay ×1.5 The scone is an exhibit' },
  beard: { name: 'Bigger beard', cost: 2e5, from: 3, trust: 1.8, text: 'Trust ×1.8' },
  roar: { name: 'Somebody behind it, roaring', cost: 5e5, from: 3, draw: 1.6, text: 'Draws ×1.6 visitors' },
  shop2: { name: 'Enter through the gift shop', cost: 2e6, from: 4, pay: 1.6, text: 'Pay ×1.6' },
  steps: { name: 'Everyone breathe in', cost: 4e6, from: 4, room: 1.8, text: 'Room ×1.8' },
  crane: { name: 'A crane for the big heads', cost: 1.5e7, from: 5, hand: 2, text: 'Beasts you build pay and dig double' },
  map: { name: 'Turn the map the right way up', cost: 4e7, from: 5, dig: 2, text: 'Digging ×2' },
  cast: { name: 'Sell the plaster casts', cost: 1.8e8, from: 6, pay: 1.7, text: 'Pay ×1.7' },
  tale: { name: 'Bedtime stories for apprentices', cost: 4e8, from: 6, skill: 2, text: 'Apprentices’ beasts ×2' },
  film: { name: 'The beast is in a film', cost: 2e9, from: 7, draw: 1.8, text: 'Draws ×1.8 visitors' },
  oath: { name: 'Guides swear on a biscuit', cost: 6e9, from: 7, trust: 2.5, text: 'Trust ×2.5' },
  queue: { name: 'Charge for the queue', cost: 4e10, from: 8, pay: 2, text: 'Pay ×2 It is a very good queue' },
  gravity: { name: 'Dig downhill', cost: 1e11, from: 8, dig: 2.5, text: 'Digging ×2.5' },
  shop3: { name: 'The gift shop has a gift shop', cost: 1.5e12, from: 9, pay: 2, text: 'Pay ×2' },
  shrink: { name: 'Children’s tickets, adults’ prices', cost: 2e13, from: 10, pay: 2, text: 'Pay ×2' },
  echo: { name: 'Shout “sorry” down the hole', cost: 3e14, from: 11, dig: 3, text: 'Digging ×3' },
};

// ---------------------------------------------------------------- what lasts

const LEAVE_FROM = 6; // the layer needed before you can leave town
const LETTERS = 14; // letters after your name for that...
const LETTERS_GROW = 2; // ...and this much more for every layer below it
const STALE = 0.25; // the share left when it is no deeper than last time
// Bought with letters and kept for good.
const TITLES = {
  fame: { name: 'Doctor of Tickets', short: 'DTick', cost: 2, grow: 1.6, most: 40, text: 'All pay ×1.6' },
  crate: { name: 'Bachelor of Crates', short: 'BCrate', cost: 3, grow: 1, most: 1, text: 'A fourth bone to choose from' },
  lookout: { name: 'Fellow of the Window', short: 'FWin', cost: 4, grow: 1, most: 1, text: 'Somebody turns the signs down when the Professor calls, and up again after' },
  glue: { name: 'Master of Glue', short: 'MGlue', cost: 4, grow: 2.4, most: 5, text: 'Every bone raises 12% less doubt' },
  purse: { name: 'Heir to a Biscuit Tin', short: 'HBisc', cost: 1, grow: 2.4, most: 10, text: 'Start with money: £2,000, then ×20' },
  spade: { name: 'Knight of the Spade', short: 'KSpade', cost: 3, grow: 1.8, most: 20, text: 'Digging ×1.5' },
  brick: { name: 'Licensed Builder, Lapsed', short: 'LBL', cost: 3, grow: 1.9, most: 12, text: 'Rooms, plinths and trust cost 25% less' },
  school: { name: 'Headmaster', short: 'HM', cost: 3, grow: 1.8, most: 12, text: 'Draws ×1.4 visitors. Start with one more apprentice' },
  trunk: { name: 'Keeper of the Trunk', short: 'KTrunk', cost: 2, grow: 2.2, most: 5, text: 'Take your best beast with you, then two, then three' },
  night: { name: 'Warden of the Night', short: 'WNight', cost: 4, grow: 2, most: 5, text: 'Earn more while away, and for 4 hours longer' },
};
// Leaving a town earns a star. `open` is how many towns you must have left before it is offered.
const STAR_PAY = 0.35;
const TOWNS = {
  mudge: { name: 'Upper Mudge', open: 0, text: 'Nothing special. The ducks are friendly.' },
  gullible: { name: 'Port Gullible', open: 1, doubt: 0.6, pay: 0.6, text: 'Bones raise 40% less doubt. Pay ×0.6.' },
  bog: { name: 'Bogwallow', open: 1, dig: 2, room: 0.5, text: 'Digging ×2. Room ×0.5.' },
  footnote: { name: 'Great Footnote', open: 2, call: 0.5, grant: 5, text: 'The Professor lives here: he calls twice as often, and gives five times as much.' },
  sands: { name: 'Sandy Bottom', open: 3, craze: 2, draw: 0.7, text: 'What people are mad about counts double. Draws ×0.7 visitors.' },
  capital: { name: 'The Capital', open: 4, pay: 2.5, build: 3, dig: 1.6, text: 'Pay ×2.5. Digging ×1.6. Rooms, plinths and trust cost 3 times as much.' },
};
const AWAY_RATE = 0.5;
const AWAY_HOURS = 8;

const KINDS = { rooms: ROOMS, trust: TRUST, diggers: DIGGERS, ideas: IDEAS, titles: TITLES };
const HIRED = ['rooms', 'trust', 'diggers'];
const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const zeros = of => Object.fromEntries(Object.keys(of).map(k => [k, 0]));
const kindsKnown = layer => Object.keys(KINDS_OF_BONE).slice(0, Math.min(8, 4 + layer));
const isBone = b => typeof b === 'string' && Object.hasOwn(OBJECTIONS, b);
const partOf = b => b.split(' ')[1];
const kindOf = b => b.split(' ')[0];

class Sim {
  constructor(saved) {
    this.chance = Math.random;
    this.events = [];
    this.titles = zeros(TITLES);
    this.stars = [];
    this.species = {}; // 'duck cow': the first head and the first tail
    this.objections = {}; // by bone
    this.moves = 0;
    this.letters = 0;
    this.top = 0; // deepest layer ever
    this.sold = 0; // deepest layer in a town already left
    this.ended = false;
    this.stats = { time: 0, beasts: 0, wrecks: 0, best: 0, earned: 0, visits: 0, scandals: 0 };
    this.settings = { sound: true };
    this.settle('mudge');
    if (saved) this.load(saved);
  }

  // A new town.
  settle(town, kept = []) {
    this.town = town;
    this.money = this.titles.purse ? 2000 * 20 ** (this.titles.purse - 1) : 0;
    this.earned = 0; // in this town
    this.age = 0;
    this.plinths = PLINTHS;
    this.show = kept; // beasts: { bones, wow, layer }
    this.helpers = this.titles.school;
    this.helping = 0;
    for (const kind of HIRED) this[kind] = zeros(KINDS[kind]);
    this.ideas = zeros(IDEAS);
    this.layer = 0;
    this.dug = 0;
    this.claim = 1;
    this.wish = 1; // the claim the lookout goes back to
    this.call = CALL_TIME;
    this.closed = 0;
    this.rest = 0;
    this.craze = null;
    this.crazeLeft = 0;
    this.clearBench();
    this.refresh();
    this.hand = [];
    this.deal();
  }
  clearBench() {
    this.bones = [];
    this.wow = 0;
    this.doubt = 0;
  }

  // Everything that multiplies something, in one place. Run it after any change.
  refresh() {
    const town = TOWNS[this.town];
    const t = this.titles;
    const fx = { pay: 1, draw: 1, room: 1, trust: 1, dig: 1, hand: 1, skill: 1, build: 1, doubt: 1, craze: 1, call: 1, grant: 1 };
    for (const k in fx) fx[k] *= town[k] ?? 1;
    for (const k in IDEAS) if (this.ideas[k]) for (const f in fx) fx[f] *= IDEAS[k][f] ?? 1;
    this.known = Object.keys(this.species).length + Object.keys(this.objections).length;
    const stars = 1 + STAR_PAY * this.stars.length;
    fx.pay *= 1.6 ** t.fame * (1 + SPECIES_PAY * this.known) * stars * TICKET ** this.layer;
    fx.dig *= 1.5 ** t.spade * stars;
    fx.build *= 0.75 ** t.brick;
    fx.doubt *= 0.88 ** t.glue;
    fx.draw *= 1.4 ** t.school;
    fx.away = Math.min(1, AWAY_RATE + 0.1 * t.night);
    fx.awayTime = (AWAY_HOURS + 4 * t.night) * 3600;
    this.fx = fx;
    this.show.sort((a, b) => this.power(b) - this.power(a));
    this.now = this.museum();
  }
  power(beast) {
    return beast.wow * GRADE ** beast.layer;
  }
  // What comes of all there is.
  museum() {
    const { fx } = this;
    const sum = kind => Object.keys(KINDS[kind]).reduce((n, k) => n + this[kind][k] * KINDS[kind][k].n, 0);
    const draw = (4 + this.show.reduce((n, b) => n + this.power(b), 0)) * fx.draw;
    const room = (20 + sum('rooms')) * fx.room;
    const visitors = Math.min(draw, room);
    const trust = (TRUST_BASE + sum('trust')) * fx.trust;
    const dig = sum('diggers') * fx.dig;
    let safe = 0; // the boldest claim the Professor would believe
    CLAIMS.forEach((c, i) => {
      if (c.load * visitors <= trust) safe = i;
    });
    const base = visitors * PRICE * fx.pay;
    return { draw, room, visitors, trust, dig, safe, base, load: CLAIMS[this.claim].load * visitors, income: base * CLAIMS[this.claim].pay };
  }
  // The money coming in each second right now.
  get income() {
    return this.closed > 0 ? 0 : this.now.income;
  }

  // ---------------------------------------------------------------- the workbench

  deal() {
    const size = this.titles.crate ? 4 : 3;
    for (let i = 0; i < size; i++) {
      for (let tries = 0; !this.hand[i]; tries++) {
        const card = this.random();
        if (!this.hand.includes(card) || tries > 40) this.hand[i] = card;
      }
    }
  }
  pick(list) {
    return list[Math.floor(this.chance() * list.length)];
  }
  random() {
    return this.chance() < PLASTER ? 'plaster' : `${this.pick(kindsKnown(this.layer))} ${this.pick(Object.keys(PARTS))}`;
  }
  newCraze() {
    const list = [...kindsKnown(this.layer), ...Object.keys(PARTS)].filter(k => k !== this.craze);
    this.craze = this.pick(list);
    this.crazeLeft = CRAZE_TIME;
    this.events.push({ type: 'craze' });
  }
  // What a bone would do if it were added now.
  worth(card) {
    if (card === 'plaster') return { wow: this.wow, doubt: this.doubt / 2 };
    const [kind, part] = card.split(' ');
    const fresh = !this.bones.some(b => kindOf(b) === kind);
    const again = part === 'limb' ? 0 : this.bones.filter(b => partOf(b) === part).length;
    const craze = this.craze === kind || this.craze === part;
    const whole = !this.whole && Object.keys(PARTS).every(p => p === part || this.bones.some(b => partOf(b) === p));
    let more = WOW;
    let doubt = DOUBT;
    if (this.bones.length && fresh) {
      more += WOW_NEW;
      doubt += DOUBT_NEW;
    }
    if (KINDS_OF_BONE[kind].odd) {
      more += WOW_ODD;
      doubt += DOUBT_ODD;
    }
    more += WOW_AGAIN * again;
    doubt += DOUBT_AGAIN * again;
    if (craze) more *= WOW_CRAZE * this.fx.craze;
    return { wow: (this.wow + more) * (whole ? WOW_WHOLE : 1), doubt: Math.min(95, this.doubt + doubt * this.fx.doubt), craze, whole };
  }
  get whole() {
    return Object.keys(PARTS).every(p => this.bones.some(b => partOf(b) === p));
  }
  add(i) {
    const card = this.hand[i];
    if (!card || this.rest > 0 || (this.bones.length >= MOST_BONES && card !== 'plaster')) return false;
    const w = this.worth(card);
    this.rest = REST;
    this.hand[i] = null;
    this.deal();
    this.wow = w.wow;
    this.doubt = w.doubt;
    if (card !== 'plaster') {
      this.bones.push(card);
      // Nobody can object to a single bone.
      if (this.bones.length > 1 && this.chance() * 100 < this.doubt) {
        this.collapse(card);
        return true;
      }
    }
    this.events.push({ type: 'bone', card, ...w });
    return true;
  }
  // One bone too many. What is left is sold as modern art.
  collapse(card) {
    const { bones } = this;
    const fresh = !this.objections[card];
    this.objections[card] = 1;
    const pay = this.rush(this.wow * WRECK);
    this.earn(pay);
    this.stats.wrecks++;
    this.clearBench();
    this.refresh();
    this.events.push({ type: 'wreck', card, bones, pay, fresh });
  }
  rush(wow) {
    return (RUSH_BASE + RUSH * this.now.base) * this.fx.hand * wow;
  }
  paper(wow) {
    return this.layer < LAST ? (PAPER_BASE + PAPER * this.now.dig) * this.fx.hand * wow : 0;
  }
  get speciesNow() {
    const first = part => this.bones.find(b => partOf(b) === part);
    return this.whole ? `${kindOf(first('head'))} ${kindOf(first('tail'))}` : '';
  }
  get isNew() {
    return !!this.speciesNow && !this.species[this.speciesNow];
  }
  // What the beast on the bench is worth, finished as it is.
  get finished() {
    return this.wow * (this.isNew ? SPECIES : 1);
  }
  // Would it get a plinth?
  fits(beast) {
    return this.show.length < this.plinths || this.power(beast) > this.power(this.show[this.show.length - 1]);
  }
  place(beast) {
    if (!this.fits(beast)) return false;
    if (this.show.length >= this.plinths) this.show.pop();
    this.show.push(beast);
    this.refresh();
    return true;
  }
  // Finishes the beast. `where` is 'show' for money and a plinth, or 'paper' for the journal, which pays in digging.
  finish(where) {
    if (!this.bones.length || (where === 'paper' && this.layer === LAST)) return false;
    const beast = { bones: this.bones, wow: this.finished, layer: this.layer };
    const fresh = this.isNew;
    const { speciesNow } = this;
    if (fresh) this.species[speciesNow] = 1;
    this.stats.beasts++;
    this.stats.best = Math.max(this.stats.best, beast.wow);
    const e = { type: 'beast', where, beast, fresh, species: speciesNow };
    this.clearBench();
    if (where === 'show') {
      e.pay = this.rush(beast.wow);
      this.earn(e.pay);
      e.placed = this.place(beast);
    } else e.dug = this.paper(beast.wow);
    this.refresh();
    this.events.push(e);
    if (e.dug) this.learn(e.dug);
    return true;
  }
  // `n` beasts by the apprentices. Good ones get a plinth, the rest go to the journal.
  helped(n) {
    const parts = Object.keys(PARTS);
    for (; n > 0; n--) {
      const bones = parts.map(p => `${this.pick(kindsKnown(this.layer))} ${p}`);
      while (this.chance() < 0.4 && bones.length < 6) bones.push(`${this.pick(kindsKnown(this.layer))} ${this.pick(parts)}`);
      const beast = { bones, wow: HELPER_WOW * this.fx.skill * (0.7 + 0.6 * this.chance()), layer: this.layer };
      if (this.place(beast)) this.events.push({ type: 'helped', beast });
      else this.learn(this.paper(beast.wow) / this.fx.hand);
    }
  }

  // ---------------------------------------------------------------- buying

  thing(kind, id) {
    return kind === 'plinths' ? PLINTH : kind === 'helpers' ? HELPER : KINDS[kind][id];
  }
  unlocked(kind, id) {
    return this.layer >= (this.thing(kind, id).from ?? 0);
  }
  owned(kind, id) {
    return kind === 'plinths' ? this.plinths - PLINTHS : kind === 'helpers' ? this.helpers - this.titles.school : this[kind][id];
  }
  // How many of `most` can be had, and at what cost. With too little money it is the price of one.
  quote(kind, id, most = 1) {
    if (!this.unlocked(kind, id)) return { n: 0, cost: 0 };
    const what = this.thing(kind, id);
    const has = this.owned(kind, id);
    const grow = what.grow ?? GROW;
    const room = (kind === 'ideas' ? 1 : (what.most ?? 1000)) - has;
    const purse = kind === 'titles' ? this.letters : this.money;
    let price = what.cost * grow ** has * (['plinths', 'rooms', 'trust'].includes(kind) ? this.fx.build : 1);
    let n = 0;
    let cost = 0;
    while (n < Math.min(most, room)) {
      const next = kind === 'titles' ? Math.ceil(price) : price;
      if (most === Infinity && n && cost + next > purse) break;
      cost += next;
      price *= grow;
      n++;
    }
    return { n, cost };
  }
  put(kind, id, n) {
    if (id) this[kind][id] += n;
    else this[kind] += n;
  }
  buy(kind, id, most = 1) {
    const { n, cost } = this.quote(kind, id, most);
    const purse = kind === 'titles' ? 'letters' : 'money';
    if (!n || cost > this[purse]) return false;
    this[purse] -= cost;
    this.put(kind, id, n);
    if (kind === 'titles' && id === 'school') this.helpers += n;
    this.refresh();
    if (id === 'crate') this.deal();
    return true;
  }
  // The museum as it would be after buying it.
  after(kind, id, n) {
    this.put(kind, id, n);
    const then = this.museum();
    this.put(kind, id, -n);
    return then;
  }
  setClaim(n) {
    this.claim = this.wish = limit(Math.round(n), 0, CLAIMS.length - 1);
    this.refresh();
  }

  // ---------------------------------------------------------------- time

  earn(n) {
    this.money += n;
    this.earned += n;
    this.stats.earned += n;
  }
  get need() {
    return LAYERS[this.layer + 1]?.need ?? Infinity;
  }
  learn(amount) {
    if (this.layer === LAST) return;
    this.dug += amount;
    while (this.dug >= this.need) {
      this.dug -= this.need;
      this.layer++;
      this.top = Math.max(this.top, this.layer);
      const end = this.layer === LAST && !this.ended;
      if (end) this.ended = true;
      if (this.layer === LAST) this.dug = 0;
      this.refresh();
      this.events.push({ type: 'layer', layer: this.layer, end });
    }
  }
  step(dt) {
    this.stats.time += dt;
    this.age += dt;
    this.earn(this.income * dt);
    this.learn(this.now.dig * dt);
    this.rest = Math.max(0, this.rest - dt);
    this.closed = Math.max(0, this.closed - dt);
    if ((this.crazeLeft -= dt) <= 0) this.newCraze();
    this.help(dt);
    this.professor(dt);
  }
  help(dt) {
    this.helping += (dt * this.helpers) / HELPER_TIME;
    const n = Math.floor(this.helping);
    this.helping -= n;
    if (n) this.helped(n);
  }
  professor(dt) {
    // Word gets round faster when the signs promise too much.
    const speed = this.call > CALL_WARN ? limit(this.now.load / this.now.trust, 0.6, 3) / this.fx.call : 1;
    const was = this.call;
    this.call -= dt * speed;
    if (was > CALL_WARN && this.call <= CALL_WARN) this.events.push({ type: 'steps' });
    if (was > CALL_IN && this.call <= CALL_IN && this.titles.lookout) {
      const { wish } = this;
      this.setClaim(Math.min(wish, this.now.safe));
      this.wish = wish;
    }
    if (this.call > CALL_IN) return;
    if (this.now.load > this.now.trust) {
      this.call = CALL_TIME;
      this.closed = CLOSED;
      this.stats.scandals++;
      this.setClaim(this.now.safe);
      this.events.push({ type: 'scandal' });
    } else if (this.call <= 0) {
      this.call = CALL_TIME;
      this.stats.visits++;
      const pay = this.now.income * GRANT * this.fx.grant;
      this.earn(pay);
      if (this.titles.lookout) this.setClaim(this.wish);
      this.events.push({ type: 'praise', pay });
    }
  }
  // The museum goes on while nobody is looking, only slower. The Professor waits, and the signs claim what he would believe.
  catchUp(seconds) {
    const time = limit(seconds, 0, this.fx.awayTime);
    const was = this.earned;
    const { layer } = this;
    const steps = Math.ceil(limit(time / 10, 1, 500));
    for (let i = 0; i < steps; i++) {
      const dt = (time / steps) * (time < 60 ? 1 : this.fx.away);
      this.earn(this.now.base * CLAIMS[Math.min(this.claim, this.now.safe)].pay * dt);
      this.learn(this.now.dig * dt);
      this.help(dt);
    }
    return { time, money: this.earned - was, layers: this.layer - layer };
  }

  // ---------------------------------------------------------------- leaving town

  // The layer that is worth leaving for. Each town has to go deeper than the one before.
  get goal() {
    return limit(this.sold + 1, LEAVE_FROM, LAST);
  }
  get gain() {
    return this.layer < LEAVE_FROM ? 0 : Math.ceil((this.layer < this.goal ? STALE : 1) * LETTERS * LETTERS_GROW ** (this.layer - LEAVE_FROM + (this.layer < LAST ? this.dug / this.need : 0)));
  }
  townOpen(id) {
    return this.moves + 1 >= TOWNS[id].open;
  }
  leave(town) {
    const n = this.gain;
    if (!n || !Object.hasOwn(TOWNS, town) || !this.townOpen(town)) return false;
    this.letters += n;
    this.moves++;
    this.sold = Math.max(this.sold, this.layer);
    if (!this.stars.includes(this.town)) this.stars.push(this.town);
    this.settle(town, this.show.slice(0, this.titles.trunk));
    return true;
  }

  // ---------------------------------------------------------------- saving

  save() {
    const { town, money, earned, age, plinths, helpers, helping, layer, dug, claim, wish, call, closed, wow, doubt, moves, letters, top, sold, ended } = this;
    return {
      version: SAVE_VERSION, town, money, earned, age, plinths, helpers, helping, layer, dug, claim, wish, call, closed, wow, doubt, moves, letters, top, sold, ended,
      bones: [...this.bones], hand: [...this.hand], show: this.show.map(b => ({ ...b, bones: [...b.bones] })),
      rooms: { ...this.rooms }, trust: { ...this.trust }, diggers: { ...this.diggers }, ideas: { ...this.ideas }, titles: { ...this.titles },
      stars: [...this.stars], species: Object.keys(this.species), objections: Object.keys(this.objections), stats: { ...this.stats }, settings: { ...this.settings },
    };
  }
  // Every value is checked, because saves can be damaged or pasted in. Throws if it is not a save at all.
  load(d) {
    if (!d || typeof d !== 'object' || d.version !== SAVE_VERSION) throw new Error('Not a save');
    const amount = (v, most = 1e100) => (Number.isFinite(v) && v > 0 ? Math.min(v, most) : 0);
    const whole = (v, most) => Math.floor(amount(v, most));
    const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
    const list = v => (Array.isArray(v) ? v : []);
    const bones = v => list(v).filter(isBone).slice(0, MOST_BONES);
    for (const k in TITLES) this.titles[k] = whole(own(d.titles, k), TITLES[k].most);
    this.moves = whole(d.moves, 1e6);
    this.letters = whole(d.letters, 1e12);
    this.stars = Object.keys(TOWNS).filter(k => list(d.stars).includes(k));
    const kinds = Object.keys(KINDS_OF_BONE);
    for (const a of kinds) for (const b of kinds) if (list(d.species).includes(`${a} ${b}`)) this.species[`${a} ${b}`] = 1;
    for (const k in OBJECTIONS) if (list(d.objections).includes(k)) this.objections[k] = 1;
    this.settle(typeof d.town === 'string' && Object.hasOwn(TOWNS, d.town) ? d.town : 'mudge');
    this.layer = whole(d.layer, LAST);
    this.sold = whole(d.sold, LAST);
    this.top = Math.max(this.layer, this.sold, whole(d.top, LAST));
    this.ended = d.ended === true;
    this.plinths = limit(whole(d.plinths, 1000), PLINTHS, PLINTHS + PLINTH.most);
    this.helpers = limit(whole(d.helpers, 1000), this.titles.school, this.titles.school + HELPER.most);
    this.helping = amount(d.helping, 0.99);
    this.show = list(d.show).map(b => ({ bones: bones(own(b, 'bones')), wow: amount(own(b, 'wow'), 1e4), layer: whole(own(b, 'layer'), LAST) })).filter(b => b.bones.length && b.wow).slice(0, this.plinths);
    for (const kind of HIRED) for (const k in KINDS[kind]) this[kind][k] = whole(own(d[kind], k), 1000);
    for (const k in IDEAS) this.ideas[k] = own(d.ideas, k) === 1 ? 1 : 0;
    this.money = amount(d.money);
    this.earned = amount(d.earned);
    this.age = amount(d.age, 1e10);
    this.dug = Math.min(amount(d.dug), this.layer < LAST ? this.need * 0.999 : 0);
    this.bones = bones(d.bones);
    if (this.bones.length) {
      this.wow = limit(amount(d.wow, 1000), 1, 1000);
      this.doubt = amount(d.doubt, 95);
    }
    for (const k in this.stats) this.stats[k] = amount(own(d.stats, k));
    this.settings.sound = own(d.settings, 'sound') !== false;
    this.claim = whole(d.claim, CLAIMS.length - 1);
    this.wish = whole(d.wish, CLAIMS.length - 1);
    this.call = amount(d.call, CALL_TIME) || CALL_TIME;
    this.closed = amount(d.closed, CLOSED);
    this.refresh();
    // The same cards as before, so that a reload is no way to get better ones.
    this.hand = list(d.hand).filter(c => c === 'plaster' || (isBone(c) && kindsKnown(this.layer).includes(kindOf(c)))).slice(0, this.titles.crate ? 4 : 3);
    this.deal();
  }
}
