// The rules of Rest in Paint: walking, shooting, zombies, waves, the shop, presents, dawns and saves.
// No page, drawing or sound. Metres and seconds. The player starts looking down the street, towards -z.
// What happens is pushed to `sim.events`. main.js turns it into pictures and sound, and empties it.

const EYE = 1.62, GRAVITY = 14;

// ---- the street. Everything solid is an upright box: middle x and z, width, depth, height. `kind` is what world.js draws. ----
const SOLIDS = [
  // House fronts, with an alley on each side.
  { kind: 'wall', x: -18, z: -38.5, w: 12, d: 11, h: 9 }, { kind: 'wall', x: -18, z: -8.5, w: 12, d: 41, h: 9 },
  { kind: 'wall', x: 18, z: -27.5, w: 12, d: 33, h: 9 }, { kind: 'wall', x: 18, z: 2.5, w: 12, d: 19, h: 9 },
  // Churchyard wall on both sides of the gate, the sides of the churchyard, and the end of the street.
  { kind: 'wall', x: -9, z: -44.4, w: 9, d: 0.8, h: 2 }, { kind: 'wall', x: 9, z: -44.4, w: 9, d: 0.8, h: 2 },
  { kind: 'wall', x: -16, z: -51, w: 3, d: 14, h: 2 }, { kind: 'wall', x: 16, z: -51, w: 3, d: 14, h: 2 },
  { kind: 'wall', x: 0, z: 12, w: 26, d: 2, h: 3 },
  { kind: 'fountain', x: 0, z: -18, w: 4.6, d: 4.6, h: 0.75 }, { kind: 'column', x: 0, z: -18, w: 0.7, d: 0.7, h: 2.3 },
  { kind: 'van', x: -7.6, z: -11, w: 2.1, d: 4.9, h: 2.25 }, { kind: 'car', x: 7.4, z: -27, w: 1.9, d: 4.3, h: 1.3 },
  { kind: 'stall', x: -7, z: -26, w: 3.2, d: 1.7, h: 1.05 }, { kind: 'crates', x: 7.6, z: -4.5, w: 1.9, d: 1.6, h: 1.35 },
  { kind: 'hay', x: 6.6, z: -14.6, w: 2.4, d: 1.3, h: 1.2 }, { kind: 'hay', x: -4.6, z: -34.5, w: 2.4, d: 1.3, h: 0.7 },
  { kind: 'bench', x: -10.6, z: -20, w: 0.8, d: 2, h: 0.85 }, { kind: 'bench', x: 10.7, z: -20, w: 0.8, d: 2, h: 0.85 },
  { kind: 'planter', x: 4, z: -37.5, w: 1.5, d: 1.5, h: 0.75 }, { kind: 'planter', x: -10.4, z: 1.5, w: 1.5, d: 1.5, h: 0.75 },
  { kind: 'barrels', x: -3.8, z: -3.6, w: 1.5, d: 0.9, h: 1 },
  ...[[-9.4, -5], [9.4, -11.2], [-9.4, -28], [9.4, -34], [9.4, 4]].map(([x, z]) => ({ kind: 'lamp', x, z, w: 0.3, d: 0.3, h: 4.2 })),
];
// Where helping sprinklers stand, and how high they spray from.
const SPRINKLERS = [{ x: 0, y: 2.6, z: -18 }, { x: -7.6, y: 2.75, z: -10 }, { x: 7.6, y: 1.8, z: -4.5 }];

// ---- blasters. rate: shots a second. zoom: how much the view narrows. ----
const GUNS = [
  { id: 'dabber', name: 'Dabber', text: 'Small, honest, and never lets you down.', cost: 0, dmg: 10, rate: 4.2, mag: 12, reload: 1.1, spread: 0.004, speed: 62 },
  { id: 'rattler', name: 'Rattler', text: 'Hold it down and it keeps on dabbing.', cost: 300, dmg: 7, rate: 9, mag: 34, reload: 1.6, spread: 0.018, speed: 62 },
  { id: 'spreader', name: 'Muckspreader', text: 'Nine splats at once. Best up close.', cost: 1400, dmg: 10, pellets: 9, rate: 1.4, mag: 7, reload: 1.9, spread: 0.06, speed: 48 },
  { id: 'longshot', name: 'Long Shot', text: 'Goes right through three of them. Aims far.', cost: 6000, dmg: 105, rate: 1.3, mag: 6, reload: 1.8, spread: 0, speed: 110, pierce: 2, head: 3, zoom: 0.6 },
  { id: 'lobber', name: 'Tin Lobber', text: 'Lobs whole tins of paint. They go off with a splosh.', cost: 24000, dmg: 120, rate: 1.2, mag: 6, reload: 2, spread: 0.004, speed: 30, splash: 2.8 },
  { id: 'rainbow', name: 'Whole Rainbow', text: 'Every colour there is, all at the same time.', cost: 110000, dmg: 22, rate: 14, mag: 110, reload: 2.4, spread: 0.022, speed: 66 },
];

// ---- what coins buy. cost * grow ** level ----
const UPS = {
  power: { name: 'Thicker paint', text: 'Every splat counts for 14% more', cost: 25, grow: 1.36, max: 200 },
  trigger: { name: 'Quicker trigger', text: 'Fires 5% faster', cost: 45, grow: 1.6, max: 15 },
  tank: { name: 'Bigger tank', text: '15% more paintballs before a refill', cost: 30, grow: 1.45, max: 15 },
  hands: { name: 'Nimble hands', text: 'Refills 8% faster', cost: 35, grow: 1.5, max: 12 },
  hearts: { name: 'Woolly jumper', text: 'One more heart', cost: 120, grow: 3.2, max: 5 },
  boots: { name: 'Running shoes', text: 'Walk 5% faster', cost: 60, grow: 1.8, max: 8 },
  bombs: { name: 'Fatter paint bombs', text: 'Bombs reach further, hit harder and come back sooner', cost: 80, grow: 1.6, max: 12 },
  purse: { name: 'Deep pockets', text: '5% more coins', cost: 60, grow: 1.5, max: 20 },
};

// ---- presents: one of three after some waves. They last until dawn. ----
const PERKS = {
  twin: { name: 'Twin nozzle', text: 'One shot in four fires twice', max: 3 },
  bounce: { name: 'Bouncy paint', text: 'Splats bounce on to one more zombie, at half strength', max: 3 },
  splash: { name: 'Splashy paint', text: 'Splats also catch zombies standing close', max: 3 },
  slip: { name: 'Slippery paint', text: 'Painted zombies walk a fifth slower', max: 3 },
  bull: { name: 'Bullseye', text: 'Hits on the head count for half as much again', max: 3 },
  lucky: { name: 'Lucky penny', text: 'A quarter more coins', max: 4 },
  snack: { name: 'Packed lunch', text: 'Every 20 zombies give back a heart', max: 3 },
  bubble: { name: 'Bubble wrap', text: 'The first hug of each wave does nothing', max: 2 },
  party: { name: 'Party spirit', text: 'Rainbow tins turn up twice as often, and last longer', max: 2 },
  juggler: { name: 'Juggler', text: 'Carry one more paint bomb', max: 2 },
};

// ---- what suns buy. These stay for ever. cost + step * level ----
const SUNS = {
  bright: { name: 'Brighter paint', text: 'Every splat counts for a quarter more', cost: 1, step: 1, max: 30 },
  gold: { name: 'Golden touch', text: 'A fifth more coins', cost: 1, step: 1, max: 20 },
  keep: { name: 'Toolbox', text: 'Keep one more blaster at dawn', cost: 2, step: 2, max: 5 },
  early: { name: 'Early start', text: 'Begin three waves further on, with coins to match', cost: 2, step: 2, max: 8 },
  sprinkler: { name: 'Paint sprinkler', text: 'A machine in the street that helps you', cost: 3, step: 4, max: 3 },
  heart: { name: 'Big heart', text: 'One more heart', cost: 2, step: 3, max: 3 },
  pick: { name: 'Spoilt for choice', text: 'One more present to choose from', cost: 3, step: 3, max: 2 },
  bomb: { name: 'Extra bucket', text: 'Carry one more paint bomb', cost: 3, step: 4, max: 2 },
};

// ---- zombies. hp and coins are times the usual, and speed is in metres a second. ----
const KINDS = {
  walker: { hp: 1, speed: 1.55, coins: 1, scale: 1, from: 1, often: 10 },
  jogger: { hp: 0.7, speed: 3, coins: 1.4, scale: 0.97, from: 3, often: 3 },
  bucket: { hp: 1.3, speed: 1.35, coins: 1.8, scale: 1, from: 4, often: 2.6, hat: 1.6 },
  gardener: { hp: 1.1, speed: 1.25, coins: 2, scale: 1, from: 6, often: 1.6, throws: true },
  builder: { hp: 4, speed: 1.1, coins: 4, scale: 1.28, from: 7, often: 1.5 },
  boss: { hp: 15, speed: 1.4, coins: 16, scale: 1.7, from: 1e9, often: 0 },
};
const BOSSES = [
  { id: 'mayor', name: 'The Mayor', does: ['call'] },
  { id: 'cook', name: 'The Cook', does: ['throw'] },
  { id: 'mover', name: 'The Removal Man', does: ['charge'] },
];
const MOODS = {
  gentle: { name: 'Gentle', text: 'Slower zombies', hp: 0.8, speed: 0.75, coins: 0.9 },
  usual: { name: 'Usual', text: 'As it is meant to be', hp: 1, speed: 1, coins: 1 },
  brave: { name: 'Brave', text: 'Quicker, tougher, and a third more coins', hp: 1.25, speed: 1.2, coins: 1.33 },
};
// No red: on a zombie it would look like blood.
const PAINTS = [0xff4fb4, 0xff9420, 0xffdc2e, 0x4ad84f, 0x1fc8e6, 0x4a7bff, 0xa95cf5, 0xfaf6ff];
const DAWN_WAVE = 10, GRAND_WAVE = 50, CROWD = 26;

// ---- medals. Each is won once, for ever, and is worth suns. ----
const MEDALS = [
  { id: 'k50', name: 'First coat', text: 'Paint 50 zombies', suns: 1, of: s => [s.stats.kills, 50] },
  { id: 'k500', name: 'Second coat', text: 'Paint 500 zombies', suns: 2, of: s => [s.stats.kills, 500] },
  { id: 'k5000', name: 'Whole town', text: 'Paint 5,000 zombies', suns: 5, of: s => [s.stats.kills, 5000] },
  { id: 'h100', name: 'Good hair day', text: 'Finish 100 with a hit on the head', suns: 1, of: s => [s.stats.heads, 100] },
  { id: 'h1000', name: 'Hairdresser', text: 'Finish 1,000 with a hit on the head', suns: 3, of: s => [s.stats.heads, 1000] },
  { id: 'clean', name: 'Not a smudge', text: 'Clear wave 5 or later without one hug', suns: 2, of: s => [s.stats.clean, 1] },
  { id: 'bomb', name: 'Big splosh', text: 'Finish 5 with one paint bomb', suns: 1, of: s => [s.stats.bombed, 5] },
  { id: 'combo', name: 'On a roll', text: 'Finish 15 in a row, quickly', suns: 1, of: s => [s.stats.combo, 15] },
  { id: 'bucket', name: 'Kicked the bucket', text: 'Knock off 25 buckets', suns: 1, of: s => [s.stats.buckets, 25] },
  { id: 'guns', name: 'Full toolbox', text: 'Own all six blasters', suns: 3, of: s => [s.guns.length, GUNS.length] },
  { id: 'w10', name: 'Up all night', text: 'Reach wave 10', suns: 1, of: s => [s.best, 10] },
  { id: 'w20', name: 'No sleep at all', text: 'Reach wave 20', suns: 3, of: s => [s.best, 20] },
  { id: 'w35', name: 'What is a bed?', text: 'Reach wave 35', suns: 5, of: s => [s.best, 35] },
  { id: 'dawn1', name: 'Early bird', text: 'See the sun rise', suns: 1, of: s => [s.dawns, 1] },
  { id: 'dawn5', name: 'Rise and shine', text: 'See the sun rise 5 times', suns: 4, of: s => [s.dawns, 5] },
  { id: 'grand', name: 'Rest in paint', text: 'Clear wave 50', suns: 10, of: s => [s.won ? 1 : 0, 1] },
];

// ---- finding the way: how far every square metre is from the player ----
const GRID = { x: -21, z: -59, w: 42, d: 72 };
const cellAt = (x, z) => {
  const cx = Math.floor(x - GRID.x), cz = Math.floor(z - GRID.z);
  return cx < 0 || cz < 0 || cx >= GRID.w || cz >= GRID.d ? -1 : cz * GRID.w + cx;
};
const touches = (s, x, z, r) => {
  const dx = Math.max(0, Math.abs(x - s.x) - s.w / 2), dz = Math.max(0, Math.abs(z - s.z) - s.d / 2);
  return dx * dx + dz * dz < r * r;
};
const BLOCKED = Uint8Array.from({ length: GRID.w * GRID.d }, (_, i) => {
  const x = GRID.x + i % GRID.w + 0.5, z = GRID.z + Math.floor(i / GRID.w) + 0.5;
  return z < -57.5 || SOLIDS.some(s => touches(s, x, z, 0.45)) ? 1 : 0;
});
const AROUND = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];

const within = (v, low, high) => Math.max(low, Math.min(high, v));
const whole = (v, low, high, or = low) => (Number.isFinite(v) ? Math.floor(within(v, low, high)) : or);
const turnTo = (from, to, most) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + within(d, -most, most);
};

class Sim {
  constructor(data = {}, random = Math.random) {
    this.random = random;
    this.events = [];
    this.time = 0;
    const levels = (from, table) => Object.fromEntries(Object.keys(table).map(id => [id, whole(from?.[id], 0, table[id].max)]));
    this.wave = whole(data.wave, 1, 999);
    this.top = Math.max(this.wave, whole(data.top, 1, 999)); // Furthest wave since the last dawn.
    this.best = Math.max(this.top, whole(data.best, 1, 999));
    this.coins = whole(data.coins, 0, 1e300);
    this.suns = whole(data.suns, 0, 1e6);
    this.dawns = whole(data.dawns, 0, 1e6);
    this.won = data.won === true;
    this.tired = whole(data.tired, 0, 6);
    this.ups = levels(data.ups, UPS);
    this.perks = levels(data.perks, PERKS);
    this.ever = levels(data.ever, SUNS);
    const owned = Array.isArray(data.guns) ? data.guns : [];
    this.guns = GUNS.map(g => g.id).filter((id, i) => !i || owned.includes(id));
    this.gun = this.guns.includes(data.gun) ? data.gun : 'dabber';
    this.mood = Object.hasOwn(MOODS, data.mood) ? data.mood : 'usual';
    this.medals = MEDALS.map(m => m.id).filter(id => Array.isArray(data.medals) && data.medals.includes(id));
    this.stats = Object.fromEntries(['kills', 'heads', 'clean', 'bombed', 'combo', 'buckets', 'time'].map(k => [k, whole(data.stats?.[k], 0, 1e12)]));
    const gift = Array.isArray(data.gift) ? data.gift.filter(id => Object.hasOwn(PERKS, id) && this.perks[id] < PERKS[id].max) : [];
    this.gift = gift.length ? [...new Set(gift)].slice(0, 5) : null;
    this.me = { x: 3.2, y: 0, z: -1, vx: 0, vz: 0, vy: 0, yaw: 0.1, pitch: 0, hearts: 0, safe: 0 };
    this.input = { forward: 0, side: 0, fire: false };
    this.assist = 0.014; // How far off an aim may be and still be helped, in radians.
    this.flow = new Int32Array(GRID.w * GRID.d);
    this.rest();
  }
  save() {
    const { wave, top, best, coins, suns, dawns, won, tired, ups, perks, ever, guns, gun, mood, medals, stats, gift } = this;
    return { version: 1, wave, top, best, coins, suns, dawns, won, tired, ups, perks, ever, guns, gun, mood, medals, stats: { ...stats, time: Math.floor(stats.time) }, gift };
  }

  // ---- numbers ----
  get blaster() { return GUNS.find(g => g.id === this.gun); }
  get maxHearts() { return 4 + this.ups.hearts + this.ever.heart; }
  get maxBombs() { return 1 + this.perks.juggler + this.ever.bomb; }
  get strength() { return 1.14 ** this.ups.power * 1.25 ** this.ever.bright; }
  get rate() { return this.blaster.rate * (1 + 0.05 * this.ups.trigger) * (this.rainbow > 0 ? 1.5 : 1); }
  get mag() { return Math.round(this.blaster.mag * (1 + 0.15 * this.ups.tank)); }
  get reloadTime() { return this.blaster.reload * 0.92 ** this.ups.hands; }
  get pace() { return 4.4 * (1 + 0.05 * this.ups.boots); }
  get bombReach() { return 3.6 + 0.2 * this.ups.bombs; }
  get bombWait() { return 18 * 0.95 ** this.ups.bombs; }
  get luck() { return 1.05 ** this.ups.purse * (1 + 0.25 * this.perks.lucky) * 1.2 ** this.ever.gold * MOODS[this.mood].coins; }
  zombieHp(wave = this.wave) { return 26 * 1.32 ** (wave - 1) * MOODS[this.mood].hp * (1 - 0.06 * this.tired); }
  zombieCoins(wave = this.wave) { return 3 * 1.115 ** (wave - 1); }
  crowd(wave = this.wave) { return Math.min(60, Math.round(8 + wave * 1.8)) - (wave % 5 ? 0 : 5); }

  // ---- shopping ----
  cost(id) {
    if (Object.hasOwn(UPS, id)) return this.ups[id] >= UPS[id].max ? Infinity : Math.ceil(UPS[id].cost * UPS[id].grow ** this.ups[id]);
    return this.guns.includes(id) ? Infinity : GUNS.find(g => g.id === id).cost;
  }
  canBuy(id) { return this.cost(id) <= this.coins; }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.coins -= this.cost(id);
    if (Object.hasOwn(UPS, id)) this.ups[id]++;
    else {
      this.guns = GUNS.map(g => g.id).filter(g => g === id || this.guns.includes(g));
      this.take(id);
    }
    if (this.phase !== 'fight') this.freshen();
    this.praise();
    return true;
  }
  sunCost(id) { return this.ever[id] >= SUNS[id].max ? Infinity : SUNS[id].cost + SUNS[id].step * this.ever[id]; }
  buySun(id) {
    if (this.sunCost(id) > this.suns) return false;
    this.suns -= this.sunCost(id);
    this.ever[id]++;
    if (this.phase !== 'fight') this.freshen();
    return true;
  }
  choose(id) {
    if (!this.gift?.includes(id)) return false;
    this.perks[id]++;
    this.gift = null;
    this.freshen();
    return true;
  }
  wrap() {
    const left = Object.keys(PERKS).filter(id => this.perks[id] < PERKS[id].max);
    const some = [];
    while (left.length && some.length < 3 + this.ever.pick) some.push(left.splice(Math.floor(this.random() * left.length), 1)[0]);
    this.gift = some.length ? some : null;
  }

  // ---- dawn: start over for suns ----
  get dawnSuns() { return this.top <= DAWN_WAVE ? 0 : Math.floor(((this.top - 5) / 2.6) ** 1.45); }
  dawn() {
    const got = this.dawnSuns;
    if (!got || this.phase === 'fight') return 0;
    this.suns += got;
    this.dawns++;
    this.wave = this.top = 1 + 3 * this.ever.early;
    this.coins = this.ever.early ? Math.round(this.zombieCoins() * this.luck * 90) : 0;
    this.guns = GUNS.map(g => g.id).slice(0, 1 + this.ever.keep);
    this.gun = this.guns.at(-1);
    for (const id in this.ups) this.ups[id] = 0;
    for (const id in this.perks) this.perks[id] = 0;
    this.gift = null;
    this.tired = 0;
    this.praise();
    this.rest();
    return got;
  }
  praise() {
    for (const m of MEDALS) {
      const [have, need] = m.of(this);
      if (have < need || this.medals.includes(m.id)) continue;
      this.medals.push(m.id);
      this.suns += m.suns;
      this.events.push({ type: 'medal', medal: m });
    }
  }

  // ---- waves ----
  freshen() {
    this.me.hearts = this.maxHearts;
    this.bombs = this.maxBombs;
    this.bombIn = 0;
    this.ammo = Object.fromEntries(GUNS.map(g => [g.id, Math.round(g.mag * (1 + 0.15 * this.ups.tank))]));
    this.reloading = 0;
  }
  rest() {
    this.phase = 'rest';
    this.zombies = [];
    this.shots = [];
    this.tins = [];
    this.lobs = [];
    this.drops = [];
    this.toCome = [];
    this.rainbow = this.cool = this.swap = this.combo = this.comboFor = this.snacks = 0;
    this.spray = [0, 0.2, 0.4];
    this.boss = null;
    this.freshen();
  }
  start() {
    if (this.phase === 'fight') return;
    this.rest();
    Object.assign(this.me, { x: 3.2, y: 0, z: -1, vx: 0, vy: 0, vz: 0, yaw: 0.1, pitch: 0, safe: 0 });
    this.phase = 'fight';
    this.bubbles = this.perks.bubble;
    this.hugged = false;
    this.spawnIn = 0.4;
    this.pack = 3 + Math.floor(this.wave * 0.4);
    const kinds = Object.keys(KINDS).filter(k => KINDS[k].from <= this.wave);
    const total = kinds.reduce((sum, k) => sum + KINDS[k].often, 0);
    for (let i = this.crowd(); i > 0; i--) {
      let roll = this.random() * total;
      this.toCome.push(kinds.find(k => (roll -= KINDS[k].often) < 0) ?? 'walker');
    }
    // A kind that is new this wave always turns up, and first.
    const fresh = kinds.find(k => k !== 'walker' && KINDS[k].from === this.wave);
    if (fresh) this.toCome.splice(0, 2, fresh, fresh);
    if (this.wave % 5 === 0) this.toCome.splice(4, 0, 'boss');
    this.total = this.toCome.length;
    this.chart();
    this.events.push({ type: 'wave', wave: this.wave, fresh });
  }
  get left() { return this.toCome.length + this.zombies.filter(z => z.state !== 'down').length; }
  spawn(kind, at) {
    const k = KINDS[kind], r = this.random;
    // Side alleys open up later. A boss always comes through the gate.
    const side = !at && kind !== 'boss' && this.wave >= 4 && r() < Math.min(0.4, 0.1 + this.wave * 0.02);
    let [x, z] = at ?? [(r() - 0.5) * 18, -46.5 - r() * 5];
    if (side) [x, z] = r() < 0.5 ? [-19, -31] : [19, -9];
    const hp = this.zombieHp() * k.hp;
    const zombie = {
      kind, x, z, vx: 0, vz: 0, yaw: Math.atan2(this.me.x - x, this.me.z - z), hp, max: hp, scale: k.scale * (0.96 + r() * 0.08), r: 0.34 * k.scale,
      speed: k.speed * (0.85 + r() * 0.3) * Math.min(1.5, 1 + this.wave * 0.015), state: side ? 'walk' : 'rise', t: 0, step: r() * 6, seed: r(), hurt: 0, paint: 0,
      color: PAINTS[0], hat: k.hat ? hp * k.hat : 0, wait: 2 + r() * 3, drift: r() * 6.28, charge: 0,
    };
    if (kind === 'boss') {
      zombie.boss = BOSSES[(Math.floor(this.wave / 5) - 1) % BOSSES.length];
      // Later on every boss knows a second trick.
      zombie.does = this.wave > 15 ? [...zombie.boss.does, BOSSES[Math.floor(this.wave / 5) % BOSSES.length].does[0]] : zombie.boss.does;
      zombie.turn = 0;
      zombie.wait = 2.5;
      this.boss = zombie;
      this.events.push({ type: 'boss', boss: zombie.boss });
    }
    this.zombies.push(zombie);
    return zombie;
  }
  chart() {
    const { flow, me } = this;
    flow.fill(1e9);
    const start = cellAt(me.x, me.z), queue = [start];
    this.chartIn = 0.3;
    if (start < 0) return;
    flow[start] = 0;
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q], x = c % GRID.w, z = (c - x) / GRID.w;
      for (const [dx, dz, far] of AROUND) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= GRID.w || nz >= GRID.d) continue;
        const n = nz * GRID.w + nx;
        // No cutting corners.
        if (BLOCKED[n] || (dx && dz && (BLOCKED[z * GRID.w + nx] || BLOCKED[nz * GRID.w + x]))) continue;
        if (flow[c] + far < flow[n]) { flow[n] = flow[c] + far; queue.push(n); }
      }
    }
  }
  // Nothing of at least `y` high stands between two places.
  clear(ax, az, bx, bz, y = 0.4, r = 0) {
    const far = Math.hypot(bx - ax, bz - az), n = Math.ceil(far / 0.4);
    for (let i = 1; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      for (const s of SOLIDS) if (s.h > y && touches(s, x, z, r || 0.01)) return false;
    }
    return true;
  }
  push(who, r) {
    for (const s of SOLIDS) {
      if ((who.y ?? 0) >= s.h - 0.05) continue;
      const nx = within(who.x, s.x - s.w / 2, s.x + s.w / 2), nz = within(who.z, s.z - s.d / 2, s.z + s.d / 2);
      const dx = who.x - nx, dz = who.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { who.x = nx + dx / d * r; who.z = nz + dz / d * r; }
      else {
        // Right inside: leave by the nearest side.
        const ex = s.w / 2 - Math.abs(who.x - s.x), ez = s.d / 2 - Math.abs(who.z - s.z);
        if (ex < ez) who.x = s.x + Math.sign(who.x - s.x || 1) * (s.w / 2 + r);
        else who.z = s.z + Math.sign(who.z - s.z || 1) * (s.d / 2 + r);
      }
    }
  }

  // ---- the player ----
  look(dx, dy) {
    this.me.yaw -= dx;
    this.me.pitch = within(this.me.pitch - dy, -1.35, 1.35);
  }
  jump() { if (this.phase !== 'down' && this.me.y <= this.floor() + 0.01) { this.me.vy = 5.4; this.events.push({ type: 'jump' }); } }
  // The top of whatever the player stands on.
  floor() {
    let top = 0;
    for (const s of SOLIDS) if (s.h <= this.me.y + 0.05 && touches(s, this.me.x, this.me.z, 0.25)) top = Math.max(top, s.h);
    return top;
  }
  take(id) {
    if (!this.guns.includes(id) || id === this.gun) return;
    this.gun = id;
    this.reloading = 0;
    this.swap = 0.35;
    this.events.push({ type: 'swap' });
  }
  cycle(by) { this.take(this.guns.at((this.guns.indexOf(this.gun) + by) % this.guns.length)); }
  reload() {
    if (this.reloading > 0 || this.rainbow > 0 || this.ammo[this.gun] >= this.mag) return;
    this.reloading = this.reloadTime;
    this.events.push({ type: 'reload', length: this.reloading });
  }
  get facing() {
    const { yaw, pitch } = this.me, c = Math.cos(pitch);
    return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c];
  }
  // The part of a zombie nearest to the aim: { zombie, dir, off }, or null.
  aim(limit) {
    const [fx, fy, fz] = this.facing, { x, y, z } = this.me, eye = y + EYE;
    let best = null;
    for (const q of this.zombies) {
      if (q.state === 'down' || (q.state === 'rise' && q.t < 0.8)) continue;
      const far = Math.hypot(q.x - x, q.z - z);
      if (far > 45) continue;
      const lead = far / this.blaster.speed;
      for (const up of [1.6, 1.15]) {
        const dx = q.x + q.vx * lead - x, dy = up * q.scale - eye, dz = q.z + q.vz * lead - z, d = Math.hypot(dx, dy, dz) || 1;
        // Close by, a zombie fills more of the view.
        const off = Math.max(0, Math.acos(within((dx * fx + dy * fy + dz * fz) / d, -1, 1)) - (up > 1.5 ? 0.12 : 0.26) * q.scale / d);
        if (off < limit && (!best || off < best.off - 0.002) && this.clear(x, z, q.x, q.z, Math.min(eye, up * q.scale))) best = { zombie: q, dir: [dx / d, dy / d, dz / d], off, far: d };
      }
    }
    return best;
  }
  fire() {
    const g = this.blaster, r = this.random, { me } = this;
    this.cool = 1 / this.rate;
    if (this.rainbow <= 0) this.ammo[this.gun]--;
    let dir = this.facing;
    const help = this.assist && this.aim(this.assist);
    if (help) {
      const [a, b] = [dir, help.dir];
      dir = a.map((v, i) => v + (b[i] - v) * 0.85);
    }
    // Slow paint has to be aimed a little high.
    if (g.speed < 40) dir = [dir[0], dir[1] + (help ? help.far * 6 / g.speed ** 2 : 0.03), dir[2]];
    const color = PAINTS[Math.floor(r() * PAINTS.length)];
    const twice = r() < 0.25 * this.perks.twin ? 2 : 1;
    for (let i = 0; i < (g.pellets ?? 1) * twice; i++) {
      const s = g.spread + (i && !g.pellets ? 0.02 : 0);
      const [dx, dy, dz] = dir.map(v => v + (r() + r() - 1) * s);
      this.shots.push({
        x: me.x, y: me.y + EYE, z: me.z, vx: dx * g.speed, vy: dy * g.speed, vz: dz * g.speed, dmg: g.dmg * this.strength * (this.rainbow > 0 ? 1.3 : 1), head: g.head ?? 2,
        pierce: g.pierce ?? 0, splash: g.splash ?? 0, drop: g.speed < 40 ? 12 : 2, bounce: this.perks.bounce, life: 1.6, color: g.pellets || this.rainbow > 0 || g.id === 'rainbow' ? PAINTS[Math.floor(r() * PAINTS.length)] : color, hit: [], mine: true, age: 0,
      });
    }
    this.events.push({ type: 'fire', gun: g.id });
    if (this.ammo[this.gun] <= 0) this.reload();
  }
  bomb() {
    if (this.phase !== 'fight' || this.bombs < 1) return false;
    this.bombs--;
    if (this.bombIn <= 0) this.bombIn = this.bombWait;
    const [x, y, z] = this.facing, { me } = this;
    this.tins.push({ x: me.x + x * 0.4, y: me.y + 1.4, z: me.z + z * 0.4, vx: x * 15, vy: y * 15 + 4.2, vz: z * 15, life: 2.5, color: PAINTS[Math.floor(this.random() * PAINTS.length)] });
    this.events.push({ type: 'throw' });
    return true;
  }
  walk(dt) {
    const { me, input } = this;
    const size = Math.max(1, Math.hypot(input.forward, input.side)), f = input.forward / size, s = input.side / size;
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), ease = 1 - Math.exp(-dt * 12);
    me.vx += ((-sin * f + cos * s) * this.pace - me.vx) * ease;
    me.vz += ((-cos * f - sin * s) * this.pace - me.vz) * ease;
    me.x += me.vx * dt;
    me.z += me.vz * dt;
    me.vy -= GRAVITY * dt;
    me.y += me.vy * dt;
    const floor = this.floor();
    if (me.y <= floor) { me.y = floor; me.vy = 0; }
    this.push(me, 0.38);
    // The player stays in the street.
    me.x = within(me.x, -11.6, 11.6);
    me.z = within(me.z, -43.4, 10.6);
  }
  hug(from) {
    const { me } = this;
    if (me.safe > 0 || this.phase !== 'fight') return;
    me.safe = 1.1;
    if (this.bubbles > 0) {
      this.bubbles--;
      this.events.push({ type: 'bubble' });
      return;
    }
    me.hearts--;
    this.hugged = true;
    const d = Math.hypot(me.x - from.x, me.z - from.z) || 1;
    me.vx += (me.x - from.x) / d * 9;
    me.vz += (me.z - from.z) / d * 9;
    this.events.push({ type: 'hug', x: from.x, z: from.z });
    if (me.hearts > 0) return;
    this.phase = 'down';
    this.tired = Math.min(6, this.tired + 1);
    this.input.fire = false;
    this.events.push({ type: 'lost', wave: this.wave });
  }

  // ---- paint ----
  hurt(q, dmg, { head = false, color = q.color, bomb = false } = {}) {
    if (q.state === 'down') return;
    q.hurt = 1;
    q.color = color;
    if (head && q.hat > 0) {
      q.hat -= dmg;
      if (q.hat <= 0) {
        this.stats.buckets++;
        this.events.push({ type: 'hat', x: q.x, y: 1.8 * q.scale, z: q.z, yaw: q.yaw });
      }
      return;
    }
    q.hp -= dmg;
    q.paint = within(1 - q.hp / q.max, q.paint, 1);
    if (q.hp > 0) return;
    q.state = 'down';
    q.t = 0;
    q.paint = 1;
    this.combo = this.comboFor > 0 ? this.combo + 1 : 1;
    this.comboFor = 3;
    const { stats } = this;
    stats.kills++;
    stats.combo = Math.max(stats.combo, this.combo);
    if (head) stats.heads++;
    const pay = Math.max(1, Math.round(this.zombieCoins() * KINDS[q.kind].coins * this.luck * (head ? 1.5 : 1) * (1 + Math.min(0.5, 0.03 * (this.combo - 1)))));
    this.coins += pay;
    this.events.push({ type: 'rest', x: q.x, y: 1.6 * q.scale, z: q.z, pay, head, combo: this.combo, kind: q.kind, bomb, color });
    if (this.perks.snack && ++this.snacks >= 20 / this.perks.snack) {
      this.snacks = 0;
      this.heal();
    }
    const roll = this.random(), rainbow = 0.018 * (1 + this.perks.party);
    const kind = q === this.boss || roll < rainbow ? 'rainbow' : roll < rainbow + 0.03 ? 'purse' : roll < rainbow + 0.075 && this.me.hearts < this.maxHearts ? 'heart' : null;
    if (kind) this.drops.push({ kind, x: within(q.x, -11, 11), z: within(q.z, -42, 10), life: 20 });
    if (q === this.boss) this.boss = null;
  }
  heal() {
    if (this.me.hearts >= this.maxHearts) return;
    this.me.hearts++;
    this.events.push({ type: 'heal' });
  }
  splosh(x, y, z, reach, dmg, color, bomb = false) {
    this.events.push({ type: 'splosh', x, y, z, reach, color, bomb });
    let down = 0;
    for (const q of this.zombies) {
      const d = Math.hypot(q.x - x, q.z - z) - q.r;
      if (d > reach || q.state === 'down') continue;
      // Paint from above fills a bucket, so it helps against those as well.
      if (q.hat > 0) this.hurt(q, dmg * 0.6, { head: true, color });
      this.hurt(q, dmg * (1 - 0.5 * Math.max(0, d) / reach), { color, bomb });
      if (q.state === 'down') down++;
    }
    if (bomb) this.stats.bombed = Math.max(this.stats.bombed, down);
  }
  hitTest(x, y, z, skip) {
    for (const q of this.zombies) {
      if (q.state === 'down' || skip.includes(q)) continue;
      const dx = x - q.x, dz = z - q.z, flat = dx * dx + dz * dz, s = q.scale, low = q.state === 'rise' ? -1.8 * s * (1 - Math.min(1, q.t / 1.3)) : 0;
      if (flat > 1) continue;
      const dy = y - low - 1.62 * s;
      if (flat + dy * dy < (0.23 * s) ** 2) return { q, head: true };
      if (flat < (0.33 * s) ** 2 && y - low > 0 && y - low < 1.45 * s) return { q, head: false };
    }
    return null;
  }
  fly(dt) {
    for (const s of this.shots) {
      s.life -= dt;
      s.age += dt;
      s.vy -= s.drop * dt;
      const n = Math.ceil(Math.hypot(s.vx, s.vy, s.vz) * dt / 0.22), d = dt / n;
      for (let i = 0; i < n && s.life > 0; i++) {
        s.x += s.vx * d;
        s.y += s.vy * d;
        s.z += s.vz * d;
        const hit = this.hitTest(s.x, s.y, s.z, s.hit);
        if (hit) {
          const { q, head } = hit;
          s.hit.push(q);
          if (s.splash) {
            this.splosh(s.x, s.y, s.z, s.splash, s.dmg, s.color);
            s.life = 0;
            break;
          }
          const clang = head && q.hat > 0;
          this.events.push({ type: 'hit', x: s.x, y: s.y, z: s.z, head, clang, color: s.color, mine: s.mine });
          this.hurt(q, s.dmg * (head ? s.head * (1 + 0.5 * this.perks.bull) : 1), { head, color: s.color });
          if (this.perks.splash) for (const o of this.zombies) if (o !== q && o.state !== 'down' && Math.hypot(o.x - q.x, o.z - q.z) < 1.5) this.hurt(o, s.dmg * 0.2 * this.perks.splash, { color: s.color });
          if (s.pierce-- > 0) continue;
          const next = s.bounce-- > 0 && this.zombies.filter(o => o.state === 'walk' && !s.hit.includes(o) && Math.hypot(o.x - s.x, o.z - s.z) < 6).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
          if (!next) { s.life = 0; break; }
          const dx = next.x - s.x, dy = 1.2 * next.scale - s.y, dz = next.z - s.z, far = Math.hypot(dx, dy, dz) || 1;
          s.vx = dx / far * 30; s.vy = dy / far * 30; s.vz = dz / far * 30;
          s.dmg *= 0.5;
          s.life = 0.4;
          break;
        }
        for (const l of this.lobs) {
          if (Math.hypot(l.x - s.x, l.y - s.y, l.z - s.z) > 0.4) continue;
          l.life = s.life = 0;
          this.events.push({ type: 'swat', x: l.x, y: l.y, z: l.z, color: s.color });
        }
        const wall = this.solidAt(s.x, s.y, s.z);
        if (!wall) continue;
        s.life = 0;
        if (s.splash) this.splosh(s.x, Math.max(0.05, s.y), s.z, s.splash, s.dmg, s.color);
        else this.events.push({ type: 'splat', x: s.x, y: s.y, z: s.z, n: wall, color: s.color });
      }
    }
    this.shots = this.shots.filter(s => s.life > 0);
    for (const t of this.tins) {
      t.life -= dt;
      t.vy -= GRAVITY * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.z += t.vz * dt;
      if (t.life > 0 && !this.solidAt(t.x, t.y, t.z) && !this.hitTest(t.x, t.y, t.z, [])) continue;
      t.life = 0;
      this.splosh(t.x, Math.max(0.05, t.y), t.z, this.bombReach, 75 * this.strength * 1.18 ** this.ups.bombs, t.color, true);
    }
    this.tins = this.tins.filter(t => t.life > 0);
    for (const l of this.lobs) {
      l.vy -= 9 * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.z += l.vz * dt;
      const { me } = this;
      if (Math.hypot(l.x - me.x, l.z - me.z) < 0.55 && l.y > me.y && l.y < me.y + 1.8) {
        l.life = 0;
        this.hug(l);
      } else if (l.y <= 0.05) l.life = 0;
      if (l.life <= 0) this.events.push({ type: 'mush', x: l.x, y: Math.max(0.05, l.y), z: l.z });
    }
    this.lobs = this.lobs.filter(l => l.life > 0);
  }
  // Which way the surface faces if this place is inside something, or null.
  solidAt(x, y, z) {
    if (y <= 0) return [0, 1, 0];
    for (const s of SOLIDS) {
      if (y > s.h) continue;
      const ex = s.w / 2 - Math.abs(x - s.x), ez = s.d / 2 - Math.abs(z - s.z);
      if (ex < 0 || ez < 0) continue;
      const up = s.h - y;
      if (up < ex && up < ez) return [0, 1, 0];
      return ex < ez ? [Math.sign(x - s.x) || 1, 0, 0] : [0, 0, Math.sign(z - s.z) || 1];
    }
    return null;
  }
  lob(q, spread = 0) {
    const { me } = this, r = this.random, x = q.x + Math.sin(q.yaw) * 0.4, z = q.z + Math.cos(q.yaw) * 0.4, y = 1.7 * q.scale;
    const tx = me.x + (r() - 0.5) * spread, tz = me.z + (r() - 0.5) * spread, t = within(Math.hypot(tx - x, tz - z) / 9, 0.7, 2);
    this.lobs.push({ x, y, z, vx: (tx - x) / t, vz: (tz - z) / t, vy: (1.1 - y) / t + 4.5 * t, life: 1, pie: q.kind === 'boss' });
    this.events.push({ type: 'lob', x, z });
  }

  // ---- the zombies ----
  shuffle(q, dt) {
    const { me } = this;
    q.t += dt;
    q.hurt = Math.max(0, q.hurt - dt * 4);
    if (q.state === 'down') return;
    if (q.state === 'rise') {
      if (q.t > 1.6) { q.state = 'walk'; q.t = 0; }
      return;
    }
    const dx = me.x - q.x, dz = me.z - q.z, far = Math.hypot(dx, dz) || 1, reach = 0.95 + q.r;
    const k = KINDS[q.kind], mood = MOODS[this.mood].speed * (1 - 0.03 * this.tired);
    let speed = q.speed * mood * (q.paint > 0 ? 1 - 0.18 * this.perks.slip : 1) * (1 - q.hurt * (q.kind === 'boss' ? 0.1 : 0.45));
    // A zombie does not need to reach a player who stands on something.
    if (q.state === 'swing') {
      speed = 0;
      if (q.t > 0.6 && !q.done) {
        q.done = true;
        if (far < reach + 0.45 && me.y < 1.6) this.hug(q);
      }
      if (q.t > 1.1) { q.state = 'walk'; q.t = 0; }
    } else if (q.state === 'throw') {
      speed = 0;
      if (q.t > 0.75 && !q.done) {
        q.done = true;
        if (q.kind === 'boss') for (let i = 0; i < 4; i++) this.lob(q, i * 2.2);
        else this.lob(q);
      }
      if (q.t > 1.3) { q.state = 'walk'; q.t = 0; }
    } else if (q.state === 'call') {
      speed = 0;
      if (q.t > 0.9 && !q.done) {
        q.done = true;
        for (let i = 0; i < 3 + Math.min(3, Math.floor(this.wave / 10)); i++) {
          const a = i * 1.7 + q.drift, x = q.x + Math.cos(a) * 2.6, z = q.z + Math.sin(a) * 2.6, c = cellAt(x, z);
          if (c >= 0 && !BLOCKED[c]) this.spawn('walker', [x, z]);
        }
      }
      if (q.t > 1.6) { q.state = 'walk'; q.t = 0; }
    } else if (q.state === 'charge') {
      speed = q.t < 0.9 ? 0 : 5.2 * mood;
      if (q.t > 3) { q.state = 'walk'; q.t = 0; }
      if (q.t > 0.9 && far < reach + 0.2) { this.hug(q); q.state = 'walk'; q.t = 0; }
    } else {
      q.wait -= dt;
      if (far < reach && (me.y < 1.6)) { q.state = 'swing'; q.t = 0; q.done = false; }
      else if (q.wait <= 0 && far < 24 && far > (q.does ? 2.5 : 4) && (k.throws || q.does) && this.clear(q.x, q.z, me.x, me.z, 1.5)) {
        q.state = q.does ? q.does[q.turn++ % q.does.length] : 'throw';
        if (q.state === 'call' && this.zombies.length > CROWD) q.state = 'throw';
        q.t = 0;
        q.done = false;
        q.wait = q.does ? 4.5 : 4 + this.random() * 3;
        this.events.push({ type: 'warn', what: q.state, x: q.x, z: q.z });
      }
    }
    // Straight at the player if nothing is in between, else along the chart.
    let wx = dx / far, wz = dz / far;
    if (far > 5 || !this.clear(q.x, q.z, me.x, me.z, 0.3, q.r)) {
      const c = cellAt(q.x, q.z), cx = c % GRID.w, cz = (c - cx) / GRID.w;
      let least = c < 0 ? 0 : this.flow[c], to = -1;
      if (c >= 0) for (const [ax, az] of AROUND) {
        const nx = cx + ax, nz = cz + az, n = nz * GRID.w + nx;
        if (nx < 0 || nz < 0 || nx >= GRID.w || nz >= GRID.d || BLOCKED[n] || (ax && az && (BLOCKED[cz * GRID.w + nx] || BLOCKED[nz * GRID.w + cx]))) continue;
        if (this.flow[n] < least) { least = this.flow[n]; to = n; }
      }
      if (to >= 0) {
        const tx = GRID.x + to % GRID.w + 0.5 - q.x, tz = GRID.z + Math.floor(to / GRID.w) + 0.5 - q.z, d = Math.hypot(tx, tz) || 1;
        wx = tx / d;
        wz = tz / d;
      }
      // Nobody walks in a perfectly straight line, zombies least of all.
      const sway = Math.sin(this.time * 0.7 + q.drift) * 0.35;
      [wx, wz] = [wx * Math.cos(sway) - wz * Math.sin(sway), wx * Math.sin(sway) + wz * Math.cos(sway)];
    }
    const ease = 1 - Math.exp(-dt * 5);
    q.vx += (wx * speed - q.vx) * ease;
    q.vz += (wz * speed - q.vz) * ease;
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    q.step += Math.hypot(q.vx, q.vz) * dt * 2.6 / q.scale;
    const face = far < 5 || speed === 0 ? Math.atan2(dx, dz) : Math.atan2(wx, wz);
    q.yaw = turnTo(q.yaw, face, dt * 3.5);
  }
  mingle(dt) {
    const up = this.zombies.filter(q => q.state !== 'down' && q.state !== 'rise');
    for (let i = 0; i < up.length; i++) {
      const a = up[i];
      for (let j = i + 1; j < up.length; j++) {
        const b = up[j], dx = b.x - a.x, dz = b.z - a.z, near = a.r + b.r + 0.14, d2 = dx * dx + dz * dz;
        if (d2 >= near * near) continue;
        const d = Math.sqrt(d2) || 0.01, by = (near - d) * Math.min(1, dt * 10), share = a.r > b.r * 1.2 ? 0.1 : b.r > a.r * 1.2 ? 0.9 : 0.5;
        a.x -= dx / d * by * share; a.z -= dz / d * by * share;
        b.x += dx / d * by * (1 - share); b.z += dz / d * by * (1 - share);
      }
      // They do not press their faces into the player's either.
      const dx = a.x - this.me.x, dz = a.z - this.me.z, d = Math.hypot(dx, dz) || 0.01, near = a.r + 0.75;
      if (d < near) { a.x += dx / d * (near - d); a.z += dz / d * (near - d); }
      this.push(a, Math.min(0.42, a.r));
    }
  }
  help(dt) {
    for (let i = 0; i < this.ever.sprinkler; i++) {
      if ((this.spray[i] -= dt) > 0) continue;
      this.spray[i] = 0.55;
      const from = SPRINKLERS[i];
      let q = null, near = 15;
      for (const o of this.zombies) {
        const d = Math.hypot(o.x - from.x, o.z - from.z);
        if (o.state === 'walk' && d < near) [q, near] = [o, d];
      }
      if (!q) continue;
      const dx = q.x - from.x, dy = 1.1 * q.scale - from.y, dz = q.z - from.z, d = Math.hypot(dx, dy, dz) || 1;
      // It starts a little way out, clear of what the sprinkler stands on.
      const a = Math.min(0.8, d) / d;
      this.shots.push({
        x: from.x + dx * a, y: from.y + dy * a, z: from.z + dz * a, vx: dx / d * 32, vy: dy / d * 32 + d * 0.03, vz: dz / d * 32,
        dmg: this.blaster.dmg * (this.blaster.pellets ?? 1) * Math.min(1, this.blaster.rate / 6) * 0.5 * this.strength, head: 1, pierce: 0, splash: 0, drop: 2, bounce: 0, life: 0.8, color: PAINTS[Math.floor(this.random() * PAINTS.length)], hit: [], mine: false, age: 1,
      });
    }
  }

  step(dt) {
    this.time += dt;
    if (this.phase === 'down') {
      for (const q of this.zombies) { q.t += dt; q.hurt = 0; }
      return;
    }
    this.walk(dt);
    const { me } = this;
    me.safe = Math.max(0, me.safe - dt);
    this.rainbow = Math.max(0, this.rainbow - dt);
    this.swap = Math.max(0, this.swap - dt);
    if ((this.comboFor -= dt) <= 0) this.combo = 0;
    this.cool = Math.max(0, this.cool - dt);
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) {
      this.reloading = 0;
      this.ammo[this.gun] = this.mag;
      this.events.push({ type: 'loaded' });
    }
    if (this.phase !== 'fight') return;
    this.stats.time += dt;
    if (this.bombs < this.maxBombs && (this.bombIn -= dt) <= 0) {
      this.bombs++;
      this.bombIn = this.bombWait;
      this.events.push({ type: 'bombReady' });
    }
    // Rainbow paint never runs out, not even half way through a refill.
    if (this.input.fire && this.cool <= 0 && this.swap <= 0) {
      if (this.rainbow > 0 || (this.reloading <= 0 && this.ammo[this.gun] > 0)) this.fire();
      else this.reload();
    }
    if (this.toCome.length && (this.spawnIn -= dt) <= 0 && this.zombies.filter(q => q.state !== 'down').length < CROWD) {
      this.spawn(this.toCome.shift());
      // They come in packs, with a breather in between.
      const many = this.pack-- > 0;
      if (!many) this.pack = 2 + Math.floor(this.random() * 3 + this.wave * 0.4);
      this.spawnIn = many ? 0.12 + this.random() * 0.4 : Math.max(1.6, 6.5 - this.wave * 0.2);
    }
    if ((this.chartIn -= dt) <= 0) this.chart();
    for (const q of this.zombies) this.shuffle(q, dt);
    this.mingle(dt);
    this.help(dt);
    this.fly(dt);
    this.zombies = this.zombies.filter(q => q.state !== 'down' || q.t < 3.2);
    for (const d of this.drops) {
      d.life -= dt;
      if (Math.hypot(d.x - me.x, d.z - me.z) > 1.3) continue;
      d.life = 0;
      let pay = 0;
      if (d.kind === 'heart') this.heal();
      if (d.kind === 'rainbow') { this.rainbow = 8 + 3 * this.perks.party; this.reloading = 0; this.ammo[this.gun] = this.mag; }
      if (d.kind === 'purse') this.coins += pay = Math.round(this.zombieCoins() * this.luck * 8);
      this.events.push({ type: 'pick', kind: d.kind, pay });
    }
    this.drops = this.drops.filter(d => d.life > 0);
    if (this.phase === 'fight' && !this.left) this.clearWave();
    this.praise();
  }
  clearWave() {
    const cleared = this.wave, bonus = Math.round(this.zombieCoins() * this.luck * (6 + this.total * 0.35));
    // Whatever still lies about is handed over.
    const purses = this.drops.filter(d => d.kind === 'purse').length * Math.round(this.zombieCoins() * this.luck * 8);
    this.coins += bonus + purses;
    if (!this.hugged && cleared >= 5) this.stats.clean++;
    if (cleared % 5 === 0 || cleared % 5 === 3) this.wrap();
    this.wave = Math.min(999, cleared + 1);
    this.top = Math.max(this.top, this.wave);
    this.best = Math.max(this.best, this.top);
    this.tired = 0;
    this.phase = 'clear';
    this.lobs = [];
    this.drops = [];
    const grand = cleared >= GRAND_WAVE && !this.won;
    if (grand) this.won = true;
    this.events.push({ type: 'clear', wave: cleared, bonus: bonus + purses, clean: !this.hugged, grand });
  }
}
