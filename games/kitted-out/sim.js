// The rules: bopping piñatas, parcels, upgrading skins, photo shoots and saves. No page or browser features.

// hp and coins are for one ordinary piñata. The giant that guards the next world comes after `giant` pops.
const WORLDS = [
  { id: 'egg', hp: 5, coins: 5, giant: 40 },
  { id: 'dino', hp: 80, coins: 20, giant: 60 },
  { id: 'pirate', hp: 1300, coins: 75, giant: 120 },
  { id: 'robot', hp: 2e4, coins: 300, giant: 200 },
  { id: 'space', hp: 3.5e5, coins: 1500, giant: 300 },
  { id: 'dragon', hp: 5e6, coins: 6500 },
];
const SKINS = WORLDS.flatMap((w, world) => SLOTS.map(slot => ({ id: `${w.id}-${slot}`, world, slot, name: NAMES[w.id][slot] })));
const SKIN = Object.fromEntries(SKINS.map(s => [s.id, s]));

// Patches needed for each rarity, and what a parcel of that rarity holds.
const PATCHES = [1, 4, 15, 60, 300];
const TOP = PATCHES.length - 1;
// What one skin of each rarity adds to your strength.
const BONUS = [0.1, 0.25, 0.6, 1.5, 4];

const UPS = {
  bop: { name: 'Bigger hammer', text: 'Hit harder.', base: 25, grow: 1.17, max: 400 },
  feet: { name: 'Quick feet', text: 'Get to the next piñata sooner.', base: 100, grow: 2.4, max: 15 },
  purse: { name: 'Bigger pockets', text: 'More coins from every piñata.', base: 150, grow: 1.75, max: 25 },
  luck: { name: 'Lucky socks', text: 'Better chance of rare parcels.', base: 400, grow: 2.1, max: 20 },
  snips: { name: 'Speedy post', text: 'Fewer pops for each parcel.', base: 1500, grow: 9, max: 6 },
};

const HIT = 0.8; // Seconds between hits you make by yourself.
const BY_HAND = 0.5; // How hard a press hits, next to one of those.
const HURRY = 0.12; // Seconds a press takes off the walk to the next piñata.
const HOLD = 0.25; // Seconds between hits while holding.
const GIANT = 25; // How much tougher a giant is.
const GOLDEN = 1 / 45;
const PARTY_AT = 60; // Hits by hand that start a party.
const PARTY = 8;
const SURE = 10; // Every so many parcels, one is Rare or better.
const SHOOT_EVERY = 100;
const WISHED = 0.4;
const AWAY = { least: 60, most: 8 * 3600, speed: 0.25, parcels: 20 };
const LOOKS = { skin: 8, hair: 6, colour: 8 };

const whole = (v, low, high, or = low) => (Number.isFinite(v) ? Math.min(high, Math.max(low, Math.floor(v))) : or);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const object = v => (v && typeof v === 'object' ? v : {});

class Sim {
  constructor(data = {}, chance = Math.random) {
    const d = object(data);
    this.chance = chance;
    this.events = [];
    this.coins = whole(d.coins, 0, 1e15);
    this.patches = {};
    this.tier = {};
    for (const { id } of SKINS) {
      this.patches[id] = whole(object(d.patches)[id], 0, PATCHES[TOP]);
      // A skin is owned as soon as it has a patch, and never better than its patches allow.
      this.tier[id] = this.patches[id] ? whole(object(d.tier)[id], 0, this.reach(id)) : -1;
    }
    this.ups = {};
    for (const k in UPS) this.ups[k] = whole(object(d.ups)[k], 0, UPS[k].max);
    this.open = whole(d.open, 1, WORLDS.length);
    this.world = whole(d.world, 0, this.open - 1);
    this.pops = WORLDS.map((_, i) => whole(object(d.pops)[i], 0, 1e12));
    this.toParcel = whole(d.toParcel, 0, 14, 10); // The very first parcel comes soon.
    this.parcels = whole(d.parcels, 0, 1e12);
    this.shoots = whole(d.shoots, 0, 1e12);
    this.worn = this.outfit(d.worn);
    this.wish = has(SKIN, d.wish) && this.tier[d.wish] < TOP ? d.wish : null;
    this.shootIn = whole(d.shootIn, 0, SHOOT_EVERY, 30);
    this.shoot = this.readShoot(d.shoot);
    this.offer = (Array.isArray(d.offer) ? d.offer : []).filter(o => has(SKIN, o?.id) && PATCHES[o.tier] && this.tier[o.id] < TOP).slice(0, 3).map(({ id, tier }) => ({ id, tier }));
    this.look = {};
    for (const k in LOOKS) this.look[k] = whole(object(d.look)[k], 0, LOOKS[k] - 1);
    this.legend = d.legend === true;
    this.complete = d.complete === true;
    this.sound = d.sound !== false;
    this.seen = whole(d.seen, 0, 1e15);
    this.fever = 0;
    this.party = 0;
    this.nextUp();
  }
  save() {
    const { coins, patches, tier, ups, open, world, pops, toParcel, parcels, shoots, worn, wish, shootIn, shoot, offer, look, legend, complete, sound, seen } = this;
    return { version: 1, coins, patches, tier, ups, open, world, pops, toParcel, parcels, shoots, worn, wish, shootIn, shoot, offer, look, legend, complete, sound, seen };
  }
  // Another tab may have got further: keep the best of every skin.
  take(data) {
    const other = new Sim(data);
    for (const { id } of SKINS) {
      this.patches[id] = Math.max(this.patches[id], other.patches[id]);
      this.tier[id] = Math.max(this.tier[id], other.tier[id]);
    }
    for (const k in UPS) this.ups[k] = Math.max(this.ups[k], other.ups[k]);
    this.open = Math.max(this.open, other.open);
    this.legend ||= other.legend;
    this.complete ||= other.complete;
  }
  outfit(worn) {
    return Object.fromEntries(SLOTS.map(slot => {
      const id = object(worn)[slot];
      return [slot, has(SKIN, id) && SKIN[id].slot === slot && this.tier[id] >= 0 ? id : null];
    }));
  }

  // ---- strength

  get strength() {
    const l = this.ups.bop;
    return (1 + l) * 1.06 ** l * this.style;
  }
  // Everything you own makes you stronger, worn or not, so children can wear what they like.
  get style() {
    return 1 + SKINS.reduce((sum, { id }) => sum + (BONUS[this.tier[id]] ?? 0), 0);
  }
  get gap() { return 1.4 - 0.06 * this.ups.feet; }
  get perParcel() { return 14 - this.ups.snips; }
  get pay() { return Math.round(WORLDS[this.world].coins * (1 + 0.2 * this.ups.purse)); }
  get odds() {
    const l = this.ups.luck;
    const weights = [70, 22 * (1 + 0.1 * l), 6 * (1 + 0.15 * l), 0.8 * (1 + 0.15 * l), 0.08 * (1 + 0.15 * l)];
    const all = weights.reduce((a, b) => a + b);
    return weights.map(w => w / all);
  }

  // ---- piñatas

  // Pops left until the giant of this world, or null if it has been beaten.
  get giantIn() {
    return this.world === this.open - 1 && this.open < WORLDS.length ? Math.max(0, WORLDS[this.world].giant - this.pops[this.world]) : null;
  }
  nextUp() {
    this.giant = this.giantIn === 0;
    this.golden = !this.giant && !!this.unfinished().length && this.chance() < GOLDEN;
    this.full = this.hp = WORLDS[this.world].hp * (this.giant ? GIANT : 1);
    this.wait = this.gap;
    this.hitIn = 0;
    this.events.push({ type: 'next' });
  }
  step(dt) {
    this.party = Math.max(0, this.party - dt);
    if (!this.shoot && !this.offer.length) {
      this.shootIn = Math.max(0, this.shootIn - dt);
      if (!this.shootIn) this.makeShoot();
    }
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.hitIn -= dt;
    if (this.hitIn <= 0) {
      this.hitIn += HIT;
      this.hit(this.strength, false);
    }
  }
  bop() {
    if (this.wait > 0) {
      this.wait -= HURRY;
      return false;
    }
    if (!this.party && ++this.fever >= PARTY_AT) {
      this.fever = 0;
      this.party = PARTY;
      this.events.push({ type: 'party' });
    }
    this.hit(this.strength * BY_HAND, true);
    return true;
  }
  hit(power, hand) {
    this.hp -= power * (this.party ? 2 : 1);
    this.events.push({ type: 'hit', hand });
    if (this.hp <= 0) this.pop();
  }
  pop() {
    const { giant, golden, world } = this;
    const coins = this.pay * (giant ? 20 : golden ? 5 : 1);
    this.coins += coins;
    this.pops[world]++;
    this.events.push({ type: 'pop', coins, giant, golden });
    if (giant) {
      this.open++;
      this.events.push({ type: 'open', world: this.open - 1 });
    }
    if (giant || golden) this.parcel(2);
    this.toParcel += this.party ? 2 : 1;
    if (this.toParcel >= this.perParcel) {
      this.toParcel -= this.perParcel;
      this.parcel();
    }
    this.nextUp();
  }
  travel(world) {
    if (!Number.isInteger(world) || world < 0 || world >= this.open || world === this.world) return false;
    this.world = world;
    this.nextUp();
    return true;
  }

  // ---- parcels and skins

  // Skins that still need patches, in one world or in every open one.
  unfinished(world = null) {
    return SKINS.filter(s => this.patches[s.id] < PATCHES[TOP] && (world === null ? s.world < this.open : s.world === world));
  }
  roll(least = 0) {
    let r = this.chance();
    const tier = this.odds.findIndex(o => (r -= o) < 0);
    return Math.max(least, tier < 0 ? 0 : tier);
  }
  pick(list) { return list[Math.floor(this.chance() * list.length)]; }
  parcel(least = 0) {
    const here = this.unfinished(this.world);
    const list = here.length ? here : this.unfinished();
    if (!list.length) return;
    this.parcels++;
    const wished = list.find(s => s.id === this.wish);
    const { id } = wished && this.chance() < WISHED ? wished : this.pick(list);
    this.give(id, this.roll(this.parcels % SURE ? least : Math.max(2, least)));
  }
  give(id, tier) {
    const fresh = this.tier[id] < 0;
    this.patches[id] = Math.min(PATCHES[TOP], this.patches[id] + PATCHES[tier]);
    if (fresh) {
      this.tier[id] = tier;
      this.worn[SKIN[id].slot] ??= id;
    }
    if (this.patches[id] === PATCHES[TOP] && this.wish === id) this.wish = null;
    this.events.push({ type: 'parcel', id, tier, fresh });
    this.goals();
  }
  // The best rarity the patches allow.
  reach(id) { return PATCHES.findLastIndex(n => this.patches[id] >= n); }
  ready(id) { return this.tier[id] >= 0 && this.reach(id) > this.tier[id]; }
  upgrade(id) {
    if (!has(SKIN, id) || !this.ready(id)) return false;
    this.tier[id] = this.reach(id);
    this.goals();
    return true;
  }
  wear(id) {
    if (!has(SKIN, id) || this.tier[id] < 0) return false;
    const { slot } = SKIN[id];
    this.worn[slot] = this.worn[slot] === id ? null : id;
    this.goals();
    return true;
  }
  setWish(id) {
    if (!has(SKIN, id) || this.patches[id] >= PATCHES[TOP]) return false;
    this.wish = this.wish === id ? null : id;
    return true;
  }
  owned(slot = null) { return SKINS.filter(s => this.tier[s.id] >= 0 && (!slot || s.slot === slot)); }
  get legends() { return SKINS.filter(s => this.tier[s.id] === TOP).length; }
  get wornLegends() { return SLOTS.filter(s => this.tier[this.worn[s]] === TOP).length; }
  goals() {
    if (!this.legend && this.wornLegends === SLOTS.length) {
      this.legend = true;
      this.events.push({ type: 'legend' });
    }
    if (!this.complete && this.legends === SKINS.length) {
      this.complete = true;
      this.events.push({ type: 'complete' });
    }
  }

  // ---- shop

  cost(k) { return this.ups[k] >= UPS[k].max ? null : Math.round(UPS[k].base * UPS[k].grow ** this.ups[k]); }
  buy(k) {
    if (!has(UPS, k)) return false;
    const cost = this.cost(k);
    if (cost === null || cost > this.coins) return false;
    this.coins -= cost;
    this.ups[k]++;
    return true;
  }

  // ---- photo shoots

  // Dresses up at random from what you own, then asks for things that are true of that. So it can always be done.
  makeShoot() {
    if (this.owned().length < 3 || !this.unfinished().length) return;
    for (let go = 0; go < 40; go++) {
      const like = Object.fromEntries(SLOTS.map(slot => {
        const all = this.owned(slot);
        return [slot, all.length && this.chance() < 0.8 ? this.pick(all).id : null];
      }));
      const on = Object.values(like).filter(Boolean);
      if (on.length < 2) continue;
      const worlds = on.map(id => SKIN[id].world);
      const w = this.pick(worlds);
      const bare = SLOTS.filter(s => !like[s] && this.owned(s).length);
      const best = Math.max(...on.map(id => this.tier[id]));
      const all = [
        { kind: 'theme', world: w, n: worlds.filter(x => x === w).length },
        { kind: 'skin', id: this.pick(on) },
        ...(bare.length ? [{ kind: 'bare', slot: this.pick(bare) }] : []),
        ...(new Set(worlds).size > 1 ? [{ kind: 'mix', n: new Set(worlds).size }] : []),
        ...(best > 0 ? [{ kind: 'tier', tier: best }] : []),
      ];
      const wishes = [];
      const many = this.owned().length < 10 ? 2 : 3;
      while (wishes.length < many && all.length) wishes.push(...all.splice(Math.floor(this.chance() * all.length), 1));
      this.shoot = { who: Math.floor(this.chance() * CLIENTS.length), like, wishes };
      // Nothing to do if you happen to wear it already, so try again.
      if (!this.shootReady) break;
    }
    if (this.shoot) this.events.push({ type: 'shoot' });
  }
  meets(wish, worn = this.worn) {
    const on = Object.values(worn).filter(Boolean);
    const { kind, n } = object(wish);
    if (kind === 'theme') return n >= 1 && Number.isInteger(n) && on.filter(id => SKIN[id].world === wish.world).length >= n;
    if (kind === 'skin') return on.includes(wish.id);
    if (kind === 'bare') return SLOTS.includes(wish.slot) && !worn[wish.slot];
    if (kind === 'mix') return n >= 1 && Number.isInteger(n) && new Set(on.map(id => SKIN[id].world)).size >= n;
    if (kind === 'tier') return wish.tier >= 1 && !!TIERS[wish.tier] && on.some(id => this.tier[id] >= wish.tier);
    return false;
  }
  get shootReady() { return !!this.shoot && this.shoot.wishes.every(w => this.meets(w)); }
  readShoot(s) {
    if (!s || !CLIENTS[s.who] || !Array.isArray(s.wishes) || !s.wishes.length || s.wishes.length > 3) return null;
    const like = this.outfit(s.like);
    return s.wishes.every(w => this.meets(w, like)) ? { who: s.who, like, wishes: s.wishes } : null;
  }
  takePhoto() {
    if (!this.shootReady) return false;
    this.shoot = null;
    this.shoots++;
    this.shootIn = SHOOT_EVERY;
    const list = this.unfinished();
    const wished = list.findIndex(s => s.id === this.wish);
    if (wished >= 0) this.offer.push({ id: list.splice(wished, 1)[0].id, tier: this.roll(1) });
    while (this.offer.length < 3 && list.length) this.offer.push({ id: list.splice(Math.floor(this.chance() * list.length), 1)[0].id, tier: this.roll(this.offer.length === 2 ? 2 : 1) });
    return true;
  }
  choose(i) {
    const o = this.offer[i];
    if (!o) return false;
    this.offer = [];
    this.give(o.id, o.tier);
    return true;
  }

  // ---- time away

  // Slower than playing, and the doorstep only holds so many parcels, so nobody wins by staying away.
  catchUp(seconds) {
    if (!(seconds >= AWAY.least)) return null;
    const time = Math.min(seconds, AWAY.most);
    const cycle = this.gap + Math.ceil(WORLDS[this.world].hp / this.strength) * HIT;
    const pops = Math.floor((time / cycle) * AWAY.speed);
    const coins = pops * this.pay;
    this.coins += coins;
    this.pops[this.world] += pops;
    const before = this.events.length;
    for (let i = Math.min(AWAY.parcels, Math.floor(pops / this.perParcel)); i > 0; i--) this.parcel();
    return { coins, parcels: this.events.splice(before) };
  }
}
