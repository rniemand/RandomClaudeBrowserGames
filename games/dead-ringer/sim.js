// Dead Ringer: the rules. No page, drawing or sound. Needs shared/random.js, data.js, maps.js and items.js.
// `Sim` holds one hero and the floors they have been to. The page calls step(dt) and reads `events`.
// Distances are in cells. An angle `a` points along (cos a, sin a).

const LEVEL_MAX = 60, BAG = 35, STASH = 56, TOLL_LEVELS = 16, TOLL_MAX = 9, FLASKS = 3, SIGHT = 9.5, PULL = 1.7;
const TAU = Math.PI * 2;
const foeLife = l => 18 * 1.19 ** Math.min(l - 1, 14) * 1.16 ** Math.max(0, l - 15);
// The last floors of the First Toll bite a little harder, when heroes have found their feet.
const foeHurt = l => 7.5 * 1.112 ** (l - 1) * (1 + 0.055 * Math.min(8, Math.max(0, l - 7)));
const foeXp = l => 10 * 1.15 ** (l - 1);
const needXp = l => Math.round(foeXp(l) * (12 + l * 2.6));
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const between = (a, b) => { const x = a.x - b.x, y = a.y - b.y; return Math.sqrt(x * x + y * y); }; // Much faster than Math.hypot.
const turnOf = (a, b) => Math.abs(((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI);

function newHero(cls, chance = Math.random) {
  const hero = {
    v: 2, cls, lvl: 1, xp: 0, gold: 0, ranks: {}, twist: {}, gear: {}, bag: [], right: 1, toll: 1, top: 1, deep: 0, downed: 0, beaten: 0,
    kills: 0, deaths: 0, time: 0, luck: 0, found: [], stock: null,
    melted: [], lit: [], night: 0, saved: [], brew: 'strong', jobs: [], mate: null, mates: {}, day: null, mode: 'normal', heard: [],
  };
  for (const slot of SLOT_IDS) hero.gear[slot] = null;
  hero.gear.weapon = makeItem({ level: 1, cls, chance, slot: 'weapon' });
  hero.gear.chest = makeItem({ level: 1, cls, chance, slot: 'chest' });
  return hero;
}

// Checks a stored item or hero, and returns it or null. Unknown fields are left out.
const wholeIn = (v, low, high, or) => (Number.isInteger(v) && v >= low && v <= high ? v : or);
function reviveItem(d, cls) {
  if (!d || typeof d !== 'object' || !SLOTS[d.slot]) return null;
  const kind = d.slot === 'weapon' ? d.kind : d.slot;
  if (!BASES[kind] || (d.slot === 'weapon' && !WEAPONS[kind]) || (cls && d.slot === 'weapon' && !CLASSES[cls].weapons.includes(kind)) || !Array.isArray(d.mods)) return null;
  if (d.legend !== undefined && LEGENDS[d.legend]?.slot !== d.slot) return null;
  const item = { slot: d.slot, kind, tier: wholeIn(d.tier, 0, TIERS.length - 1, 0), level: wholeIn(d.level, 1, 200, 1), rarity: wholeIn(d.rarity, 0, 3, 0), up: wholeIn(d.up, 0, UP_MAX, 0) };
  item.mods = d.mods.filter(m => m && MODS[m.k] && Number.isFinite(m.v) && m.v > 0 && (m.k !== 'skill' || wholeIn(m.s, 0, 5, -1) >= 0)).slice(0, 6).map(m => (m.k === 'skill' ? { k: m.k, s: m.s, v: m.v } : { k: m.k, v: m.v }));
  if (d.slot === 'weapon') item.hit = Number.isFinite(d.hit) && d.hit > 0 ? d.hit : 8;
  else if (Number.isFinite(d.armour) && d.armour > 0) item.armour = d.armour;
  if (d.legend) item.legend = d.legend;
  if (typeof d.gem === 'string' && Object.hasOwn(GEMS, d.gem)) item.gem = d.gem;
  item.base = BASES[kind][item.tier];
  item.name = d.legend ? LEGENDS[d.legend].name : typeof d.name === 'string' ? d.name.slice(0, 60) : item.base;
  return item;
}
function reviveHero(d) {
  if (!d || typeof d !== 'object' || !Object.hasOwn(CLASSES, d.cls)) return null;
  const hero = newHero(d.cls), cls = CLASSES[d.cls];
  hero.lvl = wholeIn(d.lvl, 1, LEVEL_MAX, 1);
  hero.xp = Number.isFinite(d.xp) && d.xp >= 0 ? d.xp : 0;
  for (const k of ['gold', 'kills', 'deaths', 'beaten']) hero[k] = wholeIn(d[k], 0, Number.MAX_SAFE_INTEGER, 0);
  for (const k of ['time', 'luck']) hero[k] = Number.isFinite(d[k]) && d[k] >= 0 ? d[k] : 0;
  hero.top = wholeIn(d.top, 1, TOLL_MAX, 1);
  hero.toll = wholeIn(d.toll, 1, hero.top, 1);
  hero.downed = wholeIn(d.downed, 0, FLOORS.length, 0);
  hero.deep = wholeIn(d.deep, 0, LAST, 0);
  // Before version 2 there were five floors. The Foundry was the fourth and the Belfry the fifth.
  if (d.v !== 2) {
    hero.downed = [0, 1, 2, 3, 5, 8][hero.downed] ?? 0;
    hero.deep = [0, 1, 2, 4, 7][hero.deep] ?? 0;
  }
  hero.right = wholeIn(d.right, 1, 5, 1);
  let spent = 0;
  for (const t of [...cls.skills, ...cls.traits]) {
    const n = wholeIn(d.ranks?.[t.id], 0, RANK_MAX, 0);
    if (n && spent + n <= hero.lvl - 1) { hero.ranks[t.id] = n; spent += n; }
  }
  for (const s of cls.skills) if (d.twist?.[s.id] === 0 || d.twist?.[s.id] === 1) hero.twist[s.id] = d.twist[s.id];
  for (const slot of SLOT_IDS) { const item = reviveItem(d.gear?.[slot], d.cls); hero.gear[slot] = item?.slot === slot ? item : null; }
  if (Array.isArray(d.bag)) hero.bag = d.bag.map(i => reviveItem(i)).filter(Boolean).slice(0, BAG);
  if (Array.isArray(d.found)) hero.found = [...new Set(d.found.filter(id => Object.hasOwn(LEGENDS, id)))];
  const ids = (list, fit) => (Array.isArray(list) ? [...new Set(list.filter(id => typeof id === 'string' && fit(id)))] : []);
  hero.melted = ids(d.melted, id => Object.hasOwn(LEGENDS, id) && !LEGENDS[id].set && (LEGENDS[id].for ?? d.cls) === d.cls);
  hero.lit = ids(d.lit, id => hero.melted.includes(id)).slice(0, POT);
  hero.saved = ids(d.saved, id => Object.hasOwn(LOST, id));
  hero.night = wholeIn(d.night, 0, 999, 0);
  if (typeof d.brew === 'string' && Object.hasOwn(BREWS, d.brew)) hero.brew = d.brew;
  if (Array.isArray(d.jobs)) hero.jobs = d.jobs.filter(j => j && Object.hasOwn(JOBS, j.k) && wholeIn(j.n, 1, 99, 0) && (j.k !== 'kill' || (Object.hasOwn(FOES, j.foe) && !FOES[j.foe].boss))).slice(0, 3).map(j => ({ k: j.k, n: j.n, got: wholeIn(j.got, 0, j.n, 0), ...(j.k === 'kill' ? { foe: j.foe } : {}) }));
  for (const [id, { kit }] of Object.entries(COMPANIONS)) for (const slot of kit) { const item = reviveItem(d.mates?.[id]?.[slot]); if (item?.slot === slot) (hero.mates[id] ??= {})[slot] = item; }
  if (typeof d.mate === 'string' && Object.hasOwn(COMPANIONS, d.mate) && canCome(hero, d.mate)) hero.mate = d.mate;
  if (d.day && /^\d{4}-\d\d-\d\d$/.test(d.day.d)) hero.day = { d: d.day.d, best: wholeIn(d.day.best, 0, 999, 0), paid: d.day.paid === true };
  if (typeof d.mode === 'string' && Object.hasOwn(MODES, d.mode)) hero.mode = d.mode;
  // Heroes from before there was news know the village already.
  hero.heard = Array.isArray(d.heard) ? ids(d.heard, id => NEWS.some(n => n.id === id)) : NEWS.filter(n => !n.fresh && n.when(hero)).map(n => n.id);
  return hero;
}

class Sim {
  // stash: whether there is something in the chest all heroes share, so that it must be there from the start.
  constructor(hero, seed = (Math.random() * 2 ** 31) | 0, { stash = false } = {}) {
    this.hero = hero;
    this.stash = stash;
    this.seed = seed;
    const chance = dice(seed);
    this.chance = () => chance.fraction();
    this.events = [];
    this.floors = {};
    this.portal = null;
    this.clock = 0;
    this.me = { x: 0, y: 0, r: 0.32, face: 1, life: 1, fuel: 0, flask: FLASKS, sip: 0, waits: [0, 0, 0, 0, 0, 0], act: null, dead: false };
    this.calm();
    this.recount();
    this.me.life = this.s.maxLife;
    this.me.fuel = this.cls.regen ? 100 : 0;
    this.enter(-1);
  }
  get cls() { return CLASSES[this.hero.cls]; }
  get mode() { return MODES[this.hero.mode]; }
  // What somebody in the village has to tell, and hearing it.
  news(who) { return NEWS.filter(n => n.who === who && !this.hero.heard.includes(n.id) && n.when(this.hero)); }
  hear(who) { const list = this.news(who); this.hero.heard.push(...list.map(n => n.id)); return list.map(n => n.text); }
  waiting(t) { return this.news(t.id ?? t.type).length > 0 || (t.id === 'ida' && this.hero.jobs.some(j => j.got >= j.n)); }
  get village() { return this.here.map.floor < 0; }
  happen(what, more) { this.events.push({ what, ...more }); }
  calm() {
    Object.assign(this.me, { act: null, hue: 0, sharp: 0, safe: 0, slow: 0, rush: 0, shrine: null, shrineLeft: 0, axes: null, storm: null, recall: 0, swings: 0, hits: 0 });
    this.pets = [];
    this.traps = [];
    this.want = null;
    this.push = null;
    this.timers = { wick: 0, trail: 0, ribs: 0, bell: 0, borrowed: this.timers?.borrowed ?? 0, wire: 3 };
  }
  recount() {
    const part = this.s ? this.me.life / this.s.maxLife : 1;
    this.s = addUp(this.hero);
    this.me.life = Math.max(this.me.dead ? 0 : 1, Math.min(this.s.maxLife, part * this.s.maxLife));
    this.fitMate();
  }
  get flasks() { return FLASKS + (this.s.legends.spare ? 2 : 0) + (this.hero.saved.includes('wat') ? 1 : 0); }
  // Whether a twist of the Night Round is on here.
  has(twist) { return !!this.here.night?.twists.includes(twist); }
  get eyes() { return this.has('dark') ? 6.5 : SIGHT; }
  levelOf(f) { return FLOORS[f].level + (this.hero.toll - 1) * TOLL_LEVELS; }

  // Every fall on a floor makes the next try there a little kinder, until its boss is beaten.
  get mercy() { return this.here.beaten ? 0 : Math.min(0.5, this.here.falls * 0.08); }

  // ---- places ----
  enter(f, at) {
    // Someone who leaves a boss half beaten finds it whole again.
    for (const foe of this.here?.foes ?? []) if (foe.boss) { foe.life = foe.max; foe.awake = false; foe.act = null; foe.angry = false; foe.x = foe.home.x; foe.y = foe.home.y; }
    if (!this.floors[f]) this.floors[f] = this.furnish(f);
    this.here = this.floors[f];
    this.streak = null;
    if (f < 0) {
      const { map } = this.here, all = map.all ??= map.things;
      // Whoever was saved since has moved in, and others turn up as the story goes on.
      for (const id of this.hero.saved) if (!all.some(t => t.id === id)) all.push({ type: 'person', id, x: LOST[id].x, y: LOST[id].y });
      map.things = all.filter(t => { const when = ARRIVE[t.id ?? t.type]; return !when || when(this.hero) || (t.type === 'stash' && this.stash); });
    }
    this.here.shots = [];
    this.here.zones = [];
    this.calm();
    const { map } = this.here;
    let to = at ?? map.start;
    if (at === 'way') { const w = map.things.find(t => t.type === 'way'); to = w ? this.nearFloor(w.x + 0.9, w.y + 0.9) : map.start; }
    this.me.x = to.x;
    this.me.y = to.y;
    this.me.path = null;
    this.bringMate();
    if (f < 0) {
      this.me.life = this.s.maxLife;
      this.me.flask = this.flasks;
      this.me.sip = 0;
      map.things = map.things.filter(t => t.type !== 'portal');
      if (this.portal) map.things.push({ type: 'portal', x: 17.4, y: 15.2 });
      this.restock();
    } else if (!this.here.night) this.hero.deep = Math.max(this.hero.deep, f);
    this.flowCell = -1;
    this.look();
    this.happen('enter', { floor: map.floor });
  }
  // The Night Round. There is one round at a time, and it ends with a fall.
  // With a `day`, such as '2026-12-31', it is that day's round: the same for everyone, but for the level of the foes.
  startNight(depth, day = null, base = this.hero.lvl - DAY.below) { this.nightAt = { depth, day, base }; delete this.floors.night; this.portal = null; this.enter('night'); }
  // What the floor at this depth is like: whose hall, who lives there, and with what twist.
  planNight({ depth, day, base }) {
    const of = day ? `day ${day}` : `night ${this.seed}`, c = dice(hash(`${of} ${depth}`)), all = [...new Set(FLOORS.flatMap(f => f.foes))];
    // The halls take turns, in an order of this round's own.
    const floor = dice(hash(of)).shuffle(FLOORS.map((_, i) => i))[(depth - 1) % FLOORS.length];
    const first = c.pick(all.filter(id => (FOES[id].pack ?? 1) >= 1)), foes = [first, ...c.shuffle(all.filter(id => id !== first)).slice(0, 3)];
    const twists = c.shuffle(Object.keys(TWISTS)).slice(0, 1 + NIGHT.more.filter(n => depth >= n).length);
    // Every tenth floor belongs to the Ringer.
    return { day, base, seed: day ? hash(of) % 1e6 : this.seed, level: Math.max(1, Math.min(190, (day ? base : NIGHT.level) + NIGHT.step * depth)), depth, floor, foes, twists, boss: depth % 10 ? FLOORS[c.upTo(LAST)].boss : FLOORS[LAST].boss };
  }
  furnish(f) {
    const night = f === 'night' ? this.planNight(this.nightAt) : null, key = f;
    if (night) f = night.floor;
    const map = f < 0 ? makeVillage(this.hero.saved) : makeFloor(f, night ? night.seed + 7001 + night.depth * 37 : this.seed + this.hero.toll * 101);
    const here = { map, foes: [], drops: [], shots: [], zones: [], seen: new Uint8Array(map.grid.cells.length), lit: new Uint8Array(map.grid.cells.length), beaten: false, falls: 0 };
    Object.assign(here, { key, night, level: f < 0 ? 1 : night ? night.level : this.levelOf(f), kinds: night?.foes ?? FLOORS[f]?.foes });
    if (f < 0) return here;
    this.here = here;
    const { rooms } = map, c = map.chance, { kinds } = here, more = this.has('crowned') ? 2 : 1;
    const far = r => Math.hypot(r.cx - map.start.x, r.cy - map.start.y);
    let pack = 0;
    const packs = [];
    for (const r of rooms) if (far(r) > 9) packs.push(r);
    while (packs.length < 15) packs.push(c.pick(rooms.filter(r => far(r) > 9)));
    c.shuffle(packs).splice(night ? 12 : 17);
    packs.forEach((r, i) => {
      const id = kinds[c.fraction() < 0.42 ? 0 : 1 + c.upTo(kinds.length - 1)], def = FOES[id];
      const rank = i < 2 * more ? 2 : i < 4 * more ? 1 : 0, spot = map.free(r) ?? map.free(r);
      if (!spot) return;
      pack++;
      const traits = c.shuffle(Object.keys(TRAITS));
      const place = more => {
        for (let t = 0; t < 12; t++) {
          const p = { x: spot.x + (c.fraction() - 0.5) * 3.4, y: spot.y + (c.fraction() - 0.5) * 3.4 };
          if (this.free(p.x, p.y, 0.4)) return this.addFoe(more.id, p, { pack, ...more });
        }
        return this.addFoe(more.id, spot, { pack, ...more });
      };
      if (rank === 1) for (let n = 0; n < 3; n++) place({ id, rank: 1, traits: traits.slice(0, 1) });
      else {
        const n = Math.max(1, Math.round((3 + c.upTo(3)) * (def.pack ?? 1)));
        if (rank === 2) place({ id, rank: 2, traits: traits.slice(0, 2), name: LEADERS.map(l => c.pick(l)).join(' ') });
        for (let k = 0; k < n; k++) place({ id });
        // Slow heavy ones bring company.
        if ((def.pack ?? 1) < 1) for (let k = 0; k < 3; k++) place({ id: kinds[0] });
      }
    });
    // Now and then somebody else is down here for the same reason.
    if (c.fraction() < 0.5 || this.has('gilded')) { const spot = map.free(c.pick(rooms.filter(r => far(r) > 12))); if (spot) this.addFoe('robber', spot, { pack: -2 }); }
    this.addFoe(night?.boss ?? FLOORS[f].boss, map.end, { pack: -1 });
    const id = night ? null : Object.keys(LOST).find(k => LOST[k].floor === f && !this.hero.saved.includes(k));
    if (id) this.hide(id, here);
    return here;
  }
  // Somebody lost, well away from the way in and from the boss, with what their task needs.
  hide(id, here) {
    const { map } = here, { task } = LOST[id], c = map.chance, taken = [map.start, map.end, ...map.things];
    const place = (from, apart) => {
      for (const r of c.shuffle([...map.rooms])) for (let t = 0; t < 6; t++) {
        const p = map.free(r);
        if (p && this.free(p.x, p.y, 0.45) && between(p, map.start) > from && between(p, map.end) > 10 && taken.every(o => between(o, p) > apart)) { taken.push(p); return p; }
      }
      return null;
    };
    const at = place(14, 2.2) ?? place(9, 1.6);
    if (!at) return;
    here.lost = { id, task, x: at.x, y: at.y, state: 'waits' };
    map.things.push({ type: 'lost', id, task, x: at.x, y: at.y });
    if (task === 'cage') {
      const { kinds } = here, near = () => { for (let t = 0; t < 20; t++) { const a = c.fraction() * TAU, p = { x: at.x + Math.cos(a) * 1.7, y: at.y + Math.sin(a) * 1.7 }; if (this.free(p.x, p.y, 0.4)) return p; } return at; };
      const lead = this.addFoe(kinds[1], near(), { pack: -4, rank: 2, traits: c.shuffle(Object.keys(TRAITS)).slice(0, 2), name: 'The Gaoler' });
      here.lost.guards = [lead, ...[0, 1, 2, 3].map(() => this.addFoe(kinds[0], near(), { pack: -4 }))];
    } else if (task === 'lamps') for (let i = 0; i < 3; i++) { const p = place(7, 7) ?? place(4, 3); if (p) { map.things.push({ type: 'lamp', x: p.x, y: p.y }); here.lost.lamps = (here.lost.lamps ?? 0) + 1; } }
  }
  // One more floor of today's round is done. The third brings a prize, once a day.
  keepDay(foe) {
    const { hero } = this, { day, depth } = this.here.night;
    if (hero.day?.d !== day) hero.day = { d: day, best: 0, paid: false };
    hero.day.best = Math.max(hero.day.best, depth);
    if (hero.day.paid || depth < DAY.prize) return;
    hero.day.paid = true;
    this.dropItem(foe, foe.level, 1, 3);
  }

  // ---- the companion ----
  bringMate() {
    const { hero, me } = this, id = hero.mate;
    this.mate = null;
    if (this.village || !id) return;
    const at = this.nearFloor(me.x + 0.9, me.y + 0.5);
    this.mate = { id, def: COMPANIONS[id], x: at.x, y: at.y, r: 0.3, face: me.face, life: 1, max: 1, cool: 0.5, act: null, down: 0, blows: 0, mend: 4, moved: 0, flash: 0 };
    this.fitMate();
  }
  fitMate() {
    const m = this.mate;
    if (!m) return;
    const s = addUpMate(this.hero, m.id), part = m.life / m.max;
    m.max = s.life; m.life = part * s.life; m.hit = s.hit;
  }
  setMate(id) {
    if (id && !canCome(this.hero, id)) return false;
    this.hero.mate = id;
    this.bringMate();
    return true;
  }
  // Something from the bag for whoever comes along, and back again.
  give(i) {
    const { hero } = this, item = hero.bag[i];
    if (!item || !hero.mate || !COMPANIONS[hero.mate].kit.includes(item.slot)) return false;
    const kit = hero.mates[hero.mate] ??= {}, old = kit[item.slot];
    kit[item.slot] = item;
    if (old) hero.bag[i] = old; else hero.bag.splice(i, 1);
    this.fitMate();
    return true;
  }
  takeBack(slot) {
    const { hero } = this, item = hero.mates[hero.mate]?.[slot];
    if (!item || hero.bag.length >= BAG) return false;
    hero.bag.push(item);
    delete hero.mates[hero.mate][slot];
    this.fitMate();
    return true;
  }
  get mateUp() { return this.mate && !(this.mate.down > 0) ? this.mate : null; }
  hurtMate(n, type) {
    const m = this.mateUp;
    if (!m || (m.def.dodge && this.chance() < m.def.dodge)) return;
    m.life -= n * this.mode.hurt * (type ? 1.1 : 1) * (1 - this.mercy);
    m.flash = 0.12;
    if (m.life > 0) return;
    Object.assign(m, { life: 0, down: MATE_DOWN, act: null, moved: 0 });
    this.happen('matedown', { x: m.x, y: m.y, id: m.id });
  }
  // A blow that is not the hero's own: none of their lines or powers count.
  nick(foe, n, type) {
    if (foe.dead || foe.life <= 0) return;
    n *= (0.88 + this.chance() * 0.24) * this.mode.deal;
    foe.life -= n;
    foe.flash = 0.12;
    if (!foe.awake) this.wake(foe);
    this.happen('hit', { x: foe.x, y: foe.y, n, type, foe, mate: true });
    if (foe.life <= 0) this.slay(foe);
  }
  moveMate(dt) {
    const m = this.mate, { me } = this;
    if (!m) return;
    const { def } = m, x = m.x, y = m.y, home = () => { const at = this.nearFloor(me.x + 0.6, me.y + 0.4); m.x = at.x; m.y = at.y; m.freed = null; };
    m.flash = Math.max(0, m.flash - dt);
    if (m.down > 0) {
      if ((m.down -= dt) > 0) return;
      m.life = m.max / 2;
      if (between(m, me) > 6) home();
      this.happen('mateup', { x: m.x, y: m.y, id: m.id });
    }
    m.cool -= dt;
    m.mend -= dt;
    const busy = this.here.foes.some(f => f.awake && !f.dead);
    m.life = Math.min(m.max, m.life + m.max * (busy ? 0.006 : 0.08) * dt);
    if (between(m, me) > 12) home();
    if (m.id === 'maud' && m.mend <= 0 && me.life < this.s.maxLife * 0.65 && between(m, me) < 9) { m.mend = 9; this.heal(this.s.maxLife * 0.12); this.happen('mend', { x: me.x, y: me.y }); }
    if (m.act) {
      m.act.t += dt;
      if (m.act.t >= m.act.at && !m.act.done) { m.act.done = true; m.act.go(); }
      if (m.act.t >= m.act.dur) m.act = null;
      m.moved = 0;
      return;
    }
    const f = this.nearest(m, 8, e => e.awake && between(me, e) < 9.5), far = def.pace * dt * (between(m, me) > 5 ? 1.35 : 1);
    const reach = f && (def.far ? between(m, f) < def.far && this.clear(m, f) : between(m, f) < f.r + 0.75);
    if (reach) {
      m.face = angleTo(m, f);
      if (m.cool <= 0) { m.cool = def.wait; const quick = m.id === 'cat'; m.act = { t: 0, at: quick ? 0.08 : 0.25, dur: quick ? 0.2 : 0.55, kind: quick ? 'run' : def.far ? 'cast' : 'swing', go: () => this.mateBlow(m, f) }; }
    } else if (f && this.walkable(m, f, 0.25)) { m.face = angleTo(m, f); this.shift(m, Math.cos(m.face) * far, Math.sin(m.face) * far); }
    else if (between(m, me) > (f ? 2.5 : 1.6)) this.follow(m, this.flow, me, far);
    m.moved = Math.hypot(m.x - x, m.y - y) / dt;
  }
  mateBlow(m, f) {
    if (m.def.far) {
      const a = angleTo(m, f), from = { x: m.x + Math.cos(a) * 0.4, y: m.y + Math.sin(a) * 0.4 };
      this.here.shots.push({ ...from, a, speed: 9, r: 0.16, left: 0.95, own: m.hit, past: [], ...(m.id === 'wat' ? { blast: 1.4, type: 'fire', look: 'fire' } : { look: 'spark', seek: 2 }) });
      this.happen(m.id === 'wat' ? 'loose' : 'spark', { x: m.x, y: m.y });
    } else if (m.id === 'hobb') {
      const big = ++m.blows % 4 === 0;
      this.around(big ? m : f, big ? 2.2 : 0.8, e => { this.nick(e, m.hit * (big || e === f ? 1 : 0.5)); if (big && !e.dead) this.hold(e, 1.2); });
      if (big) this.happen('blast', { x: m.x, y: m.y, r: 2.2, look: 'quake' });
    } else if (between(m, f) < f.r + 1.1) this.nick(f, m.hit);
  }
  // Whom a foe goes for: the hero, or whoever came along and stands closer.
  preyOf(f) {
    const m = this.mateUp, { me } = this;
    if (!m || f.boss || f.def.ai === 'flee') return me;
    const d = between(f, m);
    return d < 6 && d / m.def.draw < between(f, me) && this.clear(f, m) ? m : me;
  }
  strikeAt(o, n, type, foe) { if (o === this.me) this.harm(n, type, foe); else this.hurtMate(n, type); }
  // Pressing somebody who is lost.
  help(t) {
    const { lost } = this.here, say = words => this.happen('lost', { id: lost.id, say: words });
    if (!lost || lost.state === 'saved') return;
    const { wait } = LOST[lost.id];
    if (lost.task === 'cage') { if (lost.guards.some(g => !g.dead)) say(wait); else this.save(); }
    else if (lost.task === 'lamps') { if (this.here.map.things.some(o => o.type === 'lamp' && !o.used)) say(wait); else this.save(); }
    else if (lost.task === 'thaw') {
      if (lost.state === 'melts' || this.here.vigil) { say(wait); return; }
      lost.state = 'melts';
      this.here.vigil = { x: t.x, y: t.y, wave: 0, wait: 1, foes: [], lost: true };
      say(wait);
    } else {
      lost.state = 'walks';
      this.here.map.things = this.here.map.things.filter(o => o !== t);
      this.here.guest = { id: lost.id, x: t.x, y: t.y, r: 0.3, face: 0, moved: 0, walked: 0 };
      say(wait);
    }
  }
  save() {
    const { lost, map, level } = this.here, at = this.here.guest ?? lost;
    lost.state = 'saved';
    this.here.guest = null;
    map.things = map.things.filter(t => t.type !== 'lost');
    if (!this.hero.saved.includes(lost.id)) this.hero.saved.push(lost.id);
    this.dropItem(at, level, 1, 2);
    for (let i = 0; i < 4; i++) this.dropGold(at, level, 1.6);
    this.learnFrom(foeXp(level) * 12);
    this.happen('saved', { id: lost.id, x: at.x, y: at.y });
    if (lost.id === 'wat') this.me.flask++;
    if (lost.id === 'ida') this.postJobs();
  }
  // Whoever is lost calls out once, and whoever is being led keeps up.
  leadOn(dt) {
    const { here, me } = this, { lost, guest: g } = here;
    if (lost?.state === 'waits' && !lost.heard && between(lost, me) < 9 && this.litAt(lost)) { lost.heard = true; this.happen('lost', { id: lost.id, say: LOST[lost.id].cry }); }
    if (!g) return;
    const x = g.x, y = g.y;
    if (between(g, me) > 1.4) this.follow(g, this.flow, me, 5.4 * dt);
    g.moved = Math.hypot(g.x - x, g.y - y) / dt;
    if (g.moved > 1) {
      const was = g.walked;
      g.walked += dt;
      if (AMBUSH.some(s => was < s && g.walked >= s)) { this.raise(g, 5); this.happen('ambush'); }
    }
    const up = here.map.things.find(t => t.type === 'up');
    if (up && between(g, up) < 1.8) this.save();
  }
  // So many of this floor's foes out of the ground around a spot.
  raise(at, n, turn = 0, last = false) {
    const kinds = this.here.kinds.filter(id => (FOES[id].pack ?? 1) >= 1);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU + turn, far = 3.2 + this.chance(), p = { x: at.x + Math.cos(a) * far, y: at.y + Math.sin(a) * far }, spot = this.free(p.x, p.y, 0.4) && this.sight(at, p) ? p : { x: at.x, y: at.y };
      const foe = this.addFoe(kinds[Math.floor(this.chance() * kinds.length)], spot, { awake: true, child: true, pack: -3, ...(last && !i ? { rank: 1, traits: [Object.keys(TRAITS)[Math.floor(this.chance() * 7)]] } : {}) });
      foe.cool = 0.9;
      this.happen('rise', spot);
      return foe;
    });
  }
  addFoe(id, at, { rank = 0, traits = [], pack = 0, name, awake = false, child = false } = {}) {
    const def = FOES[id], level = this.here.level;
    const life = foeLife(level) * def.life * [1, 2.2, 3.8][rank] * (traits.includes('stout') ? 1.6 : 1);
    const foe = {
      id, def, rank, traits, pack, level, child, awake, boss: !!def.boss, name: name ?? def.name, x: at.x, y: at.y, home: { x: at.x, y: at.y }, r: def.r * [1, 1.12, 1.3][rank],
      life, max: life, hurt: foeHurt(level) * def.hurt * [1, 1.2, 1.35][rank], pace: def.speed * (this.has('swift') ? 1.25 : 1) * (traits.includes('swift') ? 1.35 : 1) * (0.92 + this.chance() * 0.16),
      face: this.chance() * TAU, cool: 0.4 + this.chance(), act: null, stun: 0, slow: 0, burn: 0, burnLeft: 0, held: 0, flash: 0, kx: 0, ky: 0, tick: this.chance() * 3, move: 0, step: 0,
    };
    this.here.foes.push(foe);
    return foe;
  }

  // ---- ground ----
  free(x, y, r) {
    const g = this.here.map.grid, d = r * 0.75;
    return g.at(x, y) === FLOOR && g.at(x - r, y) === FLOOR && g.at(x + r, y) === FLOOR && g.at(x, y - r) === FLOOR && g.at(x, y + r) === FLOOR
      && g.at(x - d, y - d) === FLOOR && g.at(x + d, y - d) === FLOOR && g.at(x - d, y + d) === FLOOR && g.at(x + d, y + d) === FLOOR;
  }
  shift(o, dx, dy) {
    const r = Math.min(o.r, 0.42);
    // Whoever is stuck may always move.
    if (this.free(o.x + dx, o.y + dy, r) || !this.free(o.x, o.y, r * 0.5)) { if (this.here.map.grid.at(o.x + dx, o.y + dy) === FLOOR) { o.x += dx; o.y += dy; return true; } }
    if (Math.abs(dx) > 1e-5 && this.free(o.x + dx, o.y, r)) { o.x += dx; return true; }
    if (Math.abs(dy) > 1e-5 && this.free(o.x, o.y + dy, r)) { o.y += dy; return true; }
    return false;
  }
  // Whether nothing but air (or water) is in between.
  sight(a, b) {
    const d = between(a, b), n = Math.ceil(d / 0.13), g = this.here.map.grid;
    for (let i = 1; i < n; i++) if (g.at(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n) === ROCK) return false;
    return true;
  }
  // Whether something as wide as an arrow gets there too.
  clear(a, b) {
    const d = between(a, b) || 1, x = (-(b.y - a.y) / d) * 0.16, y = ((b.x - a.x) / d) * 0.16;
    return this.sight(a, b) && this.sight({ x: a.x + x, y: a.y + y }, { x: b.x + x, y: b.y + y }) && this.sight({ x: a.x - x, y: a.y - y }, { x: b.x - x, y: b.y - y });
  }
  walkable(a, b, r) {
    const d = between(a, b), n = Math.ceil(d / 0.12);
    for (let i = 1; i <= n; i++) if (!this.free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, r)) return false;
    return true;
  }
  nearFloor(x, y) {
    const g = this.here.map.grid;
    if (g.at(x, y) === FLOOR) return { x, y };
    let best = null;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      if (g.at(x + i, y + j) !== FLOOR) continue;
      const p = { x: Math.floor(x + i) + 0.5, y: Math.floor(y + j) + 0.5 }, d = Math.hypot(p.x - x, p.y - y);
      if (!best || d < best.d) best = { ...p, d };
    }
    return best;
  }
  // One step towards a goal, given the steps from every cell to it.
  follow(o, field, goal, far) {
    const r = Math.min(o.r, 0.42);
    // Caught on a corner a moment ago: from middle to middle there is always room.
    if (o.freed) {
      const [spot] = o.freed, d = between(o, spot);
      if (d > 1.6) o.freed = null;
      else if (d < 0.02) { o.freed.shift(); if (!o.freed.length) o.freed = null; }
      else { const a = angleTo(o, spot), k = Math.min(far, d); o.face = a; if (this.shift(o, Math.cos(a) * k, Math.sin(a) * k)) return true; o.freed = null; }
    }
    let to = goal;
    if (!(between(o, goal) < 9 && this.walkable(o, goal, r))) {
      const g = this.here.map.grid, w = g.w;
      let c = Math.floor(o.y) * w + Math.floor(o.x);
      if (field[c] < 0) for (const n of [c - 1, c + 1, c - w, c + w]) if (field[n] >= 0) { c = n; break; }
      if (field[c] < 0) return false;
      to = null;
      for (let i = 0; i < 9 && field[c] > 0; i++) {
        let next = c;
        for (const n of [c - 1, c + 1, c - w, c + w]) if (field[n] >= 0 && field[n] < field[next]) next = n;
        if (next === c) break;
        c = next;
        const spot = { x: (c % w) + 0.5, y: Math.floor(c / w) + 0.5 };
        if (to && !this.walkable(o, spot, r)) break;
        to = spot;
      }
      if (!to) return false;
    }
    const a = angleTo(o, to), d = Math.min(far, between(o, to));
    o.face = a;
    if (this.shift(o, Math.cos(a) * d, Math.sin(a) * d)) return true;
    const { w } = this.here.map.grid, c = Math.floor(o.y) * w + Math.floor(o.x), middle = n => ({ x: (n % w) + 0.5, y: Math.floor(n / w) + 0.5 });
    if (!(field[c] >= 0)) return false;
    const next = [c - 1, c + 1, c - w, c + w].find(n => field[n] >= 0 && field[n] < field[c]);
    o.freed = next === undefined ? [middle(c)] : [middle(c), middle(next)];
    return true;
  }
  look() {
    const { seen, lit, map } = this.here, g = map.grid;
    if (map.floor < 0) { seen.fill(1); lit.fill(1); return; }
    lit.fill(0);
    for (let i = 0; i < 160; i++) {
      const dx = Math.cos((i / 160) * TAU) * 0.35, dy = Math.sin((i / 160) * TAU) * 0.35;
      let { x, y } = this.me;
      for (let d = 0; d < this.eyes; d += 0.35) {
        const c = Math.floor(y) * g.w + Math.floor(x);
        lit[c] = seen[c] = 1;
        if (g.cells[c] === ROCK) break;
        x += dx; y += dy;
      }
    }
  }
  litAt(o) { return this.here.lit[Math.floor(o.y) * this.here.map.grid.w + Math.floor(o.x)] === 1; }
  nearest(o, far, test) {
    let best = null, d = far;
    for (const f of this.here.foes) {
      const e = between(o, f) - f.r;
      if (e < d && !f.dead && (!test || test(f))) { d = e; best = f; }
    }
    return best;
  }

  // ---- the hero ----
  rank(i) { return 1 + (this.hero.ranks[this.cls.skills[i].id] ?? 0) + this.s.skill[i]; }
  // Which change to a skill is on: 0, 1 or -1 for neither.
  twist(i) {
    const id = this.cls.skills[i].id;
    return (this.hero.ranks[id] ?? 0) >= TWIST_AT ? this.hero.twist[id] ?? -1 : -1;
  }
  mult(i) { return this.cls.skills[i].mult * (1 + RANK_UP * (this.rank(i) - 1)) * (1 + this.s.more[i]); }
  cost(i) { return (this.cls.skills[i].cost ?? 0) * (this.has('heavy') ? 1.5 : 1) * (i === 2 && this.s.legends.gavel ? 1.33 : 1); }
  waitOf(i) {
    const { legends } = this.s;
    let w = (this.cls.skills[i].wait ?? 0) * (1 - this.s.wait / 100);
    if (this.hero.cls === 'reeve' && i === 2 && legends.gavel) w = 0.4;
    if (this.hero.cls === 'witch' && i === 3 && legends.elsewhere) w /= 2;
    return w;
  }
  knows(i) { return this.hero.lvl >= UNLOCK[i]; }
  get points() { return this.hero.lvl - 1 - Object.values(this.hero.ranks).reduce((a, b) => a + b, 0); }
  learn(id) {
    const i = this.cls.skills.findIndex(s => s.id === id);
    if (this.points < 1 || (this.hero.ranks[id] ?? 0) >= RANK_MAX || (i >= 0 && !this.knows(i))) return false;
    if (i < 0 && !this.cls.traits.some(t => t.id === id)) return false;
    this.hero.ranks[id] = (this.hero.ranks[id] ?? 0) + 1;
    if (i >= 0 && this.hero.ranks[id] === TWIST_AT) this.hero.twist[id] ??= 0;
    this.recount();
    return true;
  }
  unlearn() { this.hero.ranks = {}; this.recount(); }
  gainFuel(n) { this.me.fuel = Math.min(100, this.me.fuel + n * (1 + this.s.fuel / 100)); }
  heal(n) { if (!this.me.dead) this.me.life = Math.min(this.s.maxLife, this.me.life + n); }
  drink() {
    const { me } = this;
    if (me.dead || !me.flask || me.life >= this.s.maxLife || me.sip > 0) return false;
    if (this.has('dry')) { this.happen('dry'); return false; }
    const brew = this.hero.saved.includes('wat') ? this.hero.brew : '';
    me.flask--;
    me.sip = 0.8;
    this.heal(this.s.maxLife * (brew === 'strong' ? 0.67 : 0.5));
    this.happen('drink');
    if (brew === 'quick') me.quick = 5;
    if (brew === 'hot' && !this.village) { this.around(me, 3.5, f => { this.strike(f, 0.8, { type: 'fire', plain: true }); this.scorch(f, 1.6, 4); }); this.happen('blast', { x: me.x, y: me.y, r: 3.5, look: 'fire' }); }
    if (this.s.legends.tide && !this.village) this.freeze(4);
    return true;
  }
  // Returns why not: 'busy', 'wait', 'fuel', 'locked', 'village'. Nothing if it worked. `aim` is a spot on the ground.
  cast(i, aim) {
    const { me } = this, skill = this.cls.skills[i];
    if (me.dead) return 'busy';
    if (!this.knows(i)) return 'locked';
    if (this.village) return 'village';
    if (me.act?.dash) return 'busy';
    if (me.waits[i] > 0) return 'wait';
    if (me.fuel < this.cost(i)) return 'fuel';
    const a = between(me, aim) > 0.05 ? angleTo(me, aim) : me.face;
    me.fuel -= this.cost(i);
    me.waits[i] = this.waitOf(i);
    me.face = a;
    me.recall = 0;
    me.act = { cast: i, t: 0, dur: 0.28, a };
    this.happen('cast', { i, id: skill.id, x: me.x, y: me.y, a });
    this[skill.id](i, a, aim);
    return undefined;
  }
  // A ring of cold round the hero.
  freeze(r) {
    const { me } = this;
    this.around(me, r, f => { this.strike(f, 0.6, { type: 'cold', plain: true }); this.hold(f, 1.6); });
    this.happen('nova', { x: me.x, y: me.y, r, look: 'frost' });
  }
  // The spot aimed at, but no further away than `far` and in view.
  within(aim, far) {
    const { me } = this, d = Math.min(far, between(me, aim)), a = angleTo(me, aim);
    let spot = { x: me.x, y: me.y };
    for (let e = 0; e <= d; e += 0.25) {
      const p = { x: me.x + Math.cos(a) * e, y: me.y + Math.sin(a) * e };
      if (this.here.map.grid.at(p.x, p.y) === ROCK) break;
      spot = p;
    }
    return spot;
  }
  shoot(a, mult, more) {
    const { me } = this;
    this.here.shots.push({ x: me.x + Math.cos(a) * 0.4, y: me.y + Math.sin(a) * 0.4, a, speed: this.cls.shot ?? 11, r: 0.14, left: 0.95, mult, past: [], look: this.hero.cls === 'witch' ? 'spark' : 'arrow', ...more });
  }
  around(o, r, act) {
    for (const f of [...this.here.foes]) if (!f.dead && between(o, f) < r + f.r) act(f);
    this.smash(o, r);
  }
  smash(o, r) {
    for (const t of [...this.here.map.things]) if (t.type === 'urn' && !t.used && between(o, t) < r + 0.3) this.open(t);
  }
  zone(x, y, r, more) {
    const z = { x, y, r, fuse: 0, left: 0, every: 0.5, next: 0, t: 0, ...more };
    z.warn = z.fuse;
    this.here.zones.push(z);
    return z;
  }
  dash(a, far, speed, more) {
    this.me.act = { dash: true, a, speed, t: 0, dur: far / speed, past: [], ...more };
    this.me.safe = Math.max(this.me.safe, far / speed + 0.05);
    this.want = null;
  }

  // Reeve
  hew(i, a) {
    const { me } = this, wide = this.twist(0) === 1, big = this.twist(0) === 0 && ++me.swings % 3 === 0;
    let n = 0;
    this.around(me, this.cls.reach + (wide ? 0.6 : 0) - 0.35, f => {
      if (turnOf(angleTo(me, f), a) > 1.15 && between(me, f) > f.r + 0.4) return;
      this.strike(f, this.mult(0) * (big ? 2 : 1), { push: wide ? 5 : 1.5 });
      n++;
    });
    if (n) this.gainFuel(this.cls.gain + 3 * (n - 1));
    this.happen('swing', { x: me.x, y: me.y, a, r: this.cls.reach + (wide ? 0.6 : 0), hit: n, big });
    if (this.s.legends.quarter && (me.quarter = ((me.quarter ?? 0) + 1) % 4) === 0) this.thump(2, a);
  }
  reap(i) {
    const { me } = this, r = this.cls.skills[i].r, tw = this.twist(i);
    const cut = () => {
      if (tw === 0) this.around(me, r + 2.2, f => { const b = angleTo(f, me), d = Math.max(0, between(f, me) - 1.1); if (!f.boss) this.shift(f, Math.cos(b) * d, Math.sin(b) * d); });
      this.around(me, r, f => { this.strike(f, this.mult(i)); if (tw === 1) this.scorch(f, this.mult(i) * 0.5, 3); });
      this.happen('spin', { x: me.x, y: me.y, r });
    };
    cut();
    if (this.s.legends.harvest) this.later(0.35, cut);
  }
  thump(i, a) {
    const { me } = this, tw = this.twist(i), from = { x: me.x, y: me.y };
    const run = wait => {
      for (const side of tw === 1 ? [-0.5, 0, 0.5] : [0]) for (let k = 0; k < 5; k++) {
        const d = 1 + k * 1.05, b = a + side, x = from.x + Math.cos(b) * d, y = from.y + Math.sin(b) * d;
        if (!this.sight(from, { x, y })) break;
        this.zone(x, y, 0.95, { fuse: wait + 0.05 + k * 0.07, mult: this.mult(i), stun: 1.3, look: 'quake', group: `${this.clock}${wait}` });
      }
    };
    run(0);
    if (tw === 0) run(0.7);
  }
  barge(i, a, aim) {
    this.dash(a, Math.max(2.5, Math.min(this.cls.skills[i].dash, between(this.me, aim))), 15, { mult: this.mult(i), i, trail: this.twist(i) === 1 });
  }
  hue(i) {
    this.me.hue = (8 + this.rank(i) - 1) * (this.s.legends.warrant ? 2 : 1);
    if (this.twist(i) === 0) this.heal(this.s.maxLife / 3);
    if (this.twist(i) === 1) this.around(this.me, 5, f => this.hold(f, 2));
    this.happen('nova', { x: this.me.x, y: this.me.y, r: 5, look: 'shout' });
  }
  longarm(i) {
    const tw = this.twist(i);
    this.me.axes = { left: this.s.legends.gallowglass ? Infinity : tw === 1 ? 12 : 8, n: tw === 0 ? 2 : 1, r: tw === 1 ? 2.6 : 1.9, a: 0, mult: this.mult(i) };
  }
  // Poacher
  loose(i, a) {
    const more = this.s.legends.squire ? { blast: 1.3 } : {};
    this.shoot(a, this.mult(0), { pierce: this.twist(0) === 0 ? 1 : 0, ...more });
    if (this.twist(0) === 1 && this.chance() < 0.34) this.shoot(a + 0.09, this.mult(0), more);
    this.gainFuel(this.cls.gain);
    this.happen('loose', { x: this.me.x, y: this.me.y });
  }
  fan(i, a) {
    const n = this.s.legends.compass ? 14 : 5, gap = this.s.legends.compass ? TAU / 14 : 0.17;
    for (let k = 0; k < n; k++) this.shoot(a + (k - (n - 1) / 2) * gap, this.mult(i), { pierce: this.twist(i) === 1 ? 99 : 0, seek: this.twist(i) === 0 ? 5 : 0, left: 0.75 });
    this.happen('loose', { x: this.me.x, y: this.me.y });
  }
  snare(i, a, aim) {
    const at = this.within(aim, 5), tw = this.twist(i);
    const lay = (x, y, part) => { const p = this.nearFloor(x, y); if (p) this.traps.push({ x: p.x, y: p.y, r: this.cls.skills[i].r, mult: this.mult(i) * part, left: 25, arm: 0.25, springs: this.s.legends.fingers ? 2 : 1, foul: tw === 1 }); };
    if (tw === 0) for (let k = 0; k < 3; k++) lay(at.x + Math.cos(a + k * 2.09) * 1.1, at.y + Math.sin(a + k * 2.09) * 1.1, 0.6);
    else lay(at.x, at.y, 1);
    if (this.traps.length > 9) this.traps.splice(0, this.traps.length - 9);
  }
  tumble(i, a) {
    if (this.twist(i) === 1) this.traps.push({ x: this.me.x, y: this.me.y, r: 1.8, mult: this.mult(2) * 0.8, left: 25, arm: 0.2, springs: 1 });
    this.dash(a, this.cls.skills[i].dash, 13, { roll: true });
    if (this.twist(i) === 0) this.me.sharp = 2.3;
  }
  hounds(i) {
    const n = this.twist(i) === 0 ? 3 : 2;
    this.pets = [];
    for (let k = 0; k < n; k++) this.pets.push({ x: this.me.x, y: this.me.y, r: 0.28, face: 0, cool: k * 0.2, left: this.s.legends.kennel ? Infinity : 16, mult: this.mult(i) * (this.s.legends.kennel ? 1.5 : 1), slow: this.twist(i) === 1, k, step: 0 });
  }
  volley(i, a, aim) {
    const at = this.within(aim, 8), tw = this.twist(i);
    this.zone(at.x, at.y, this.cls.skills[i].r, { left: 4, every: 0.4, mult: this.mult(i), look: 'volley', slow: tw === 0 ? 1.5 : 0, drift: tw === 1 ? 2.6 : 0 });
  }
  // Witch
  spark(i, a) {
    this.shoot(a, this.mult(0), { jump: (this.twist(0) === 0 ? 3 : 1) + (this.s.legends.needle ? 3 : 0), stun: this.twist(0) === 1 ? 0.12 : 0, seek: 1.5, type: 'storm' });
    this.gainFuel(this.cls.gain);
    this.happen('spark', { x: this.me.x, y: this.me.y });
  }
  brand(i, a) {
    const tw = this.twist(i), three = tw === 1;
    for (const b of three ? [-0.24, 0, 0.24] : [0]) this.shoot(a + b, this.mult(i) * (three ? 0.6 : 1), { look: 'fire', blast: this.cls.skills[i].r * (three ? 0.85 : 1), type: 'fire', speed: 9.5, r: 0.2, ground: tw === 0, again: this.s.legends.ember });
  }
  hoar(i) {
    const long = this.twist(i) === 1, r = this.cls.skills[i].r + (long ? 1.2 : 0);
    this.around(this.me, r, f => { this.strike(f, this.mult(i), { type: 'cold' }); this.hold(f, long ? 3 : 2); if (this.twist(i) === 0) f.brittle = 2.5; });
    this.happen('nova', { x: this.me.x, y: this.me.y, r, look: 'frost' });
  }
  aside(i, a, aim) {
    const { me } = this, from = { x: me.x, y: me.y }, far = Math.max(2, Math.min(this.cls.skills[i].dash, between(me, aim)));
    for (let d = far; d > 0.4; d -= 0.25) {
      const to = { x: from.x + Math.cos(a) * d, y: from.y + Math.sin(a) * d };
      if (this.free(to.x, to.y, me.r) && this.sight(from, to)) { me.x = to.x; me.y = to.y; break; }
    }
    me.safe = 0.4;
    this.want = null;
    if (this.twist(i) === 0) { this.around(from, 2.2, f => this.strike(f, 2.2 * (1 + RANK_UP * (this.rank(i) - 1)), { type: 'fire', push: 5 })); this.happen('blast', { x: from.x, y: from.y, r: 2.2, look: 'fire' }); }
    if (this.twist(i) === 1) this.heal(this.s.maxLife / 6);
    this.happen('blink', { x: from.x, y: from.y, tx: me.x, ty: me.y });
    this.look();
    if (this.s.legends.kettle && this.knows(2)) this.hoar(2);
  }
  bramble(i, a, aim) {
    const own = this.s.legends.hedge, at = own ? this.me : this.within(aim, 8);
    this.zone(at.x, at.y, this.cls.skills[i].r * (this.twist(i) === 1 ? 1.45 : 1), { left: 6, every: 0.5, mult: this.mult(i), slow: 0.8, type: 'poison', look: 'bramble', leech: this.twist(i) === 0, follow: own ? this.me : null });
  }
  thunder(i) { this.me.storm = { left: 9, next: 0, every: this.twist(i) === 0 ? 0.36 : 0.54, burst: this.twist(i) === 1, mult: this.mult(i) }; }

  later(wait, act) { this.soon ??= []; this.soon.push({ wait, act, here: this.here }); }

  // ---- hurting ----
  boost() { const { me } = this; return (me.hue > 0 ? 1.35 : 1) * (me.rush > 0 ? 1.3 : 1) * (me.shrine === 'fury' ? 1.5 : 1) * (1 + this.mercy) * this.mode.deal; }
  strike(foe, mult, { type, push = 0, stun = 0, slow = 0, from = this.me, plain = false } = {}) {
    if (foe.dead || foe.life <= 0) return;
    const { s, me } = this;
    let n = s.hit * mult * (0.88 + this.chance() * 0.24) * this.boost();
    if (foe.slow > 0 || foe.stun > 0) n *= 1 + s.cruel / 100;
    if (foe.brittle > 0) n *= 1.4;
    if (s.legends.purse) n *= 1 + Math.min(0.25, this.hero.gold / 40000);
    if (s.legends.lantern) n *= 1 + Math.min(0.3, between(me, foe) * 0.045);
    if (s.legends.lastword && foe.life < foe.max / 4) n *= 1.75;
    const crit = me.sharp > 0 || this.chance() * 100 < s.crit;
    if (crit) n *= 1 + s.critDmg / 100;
    foe.life -= n;
    foe.flash = 0.12;
    if (!foe.awake) this.wake(foe);
    if (s.leech) this.heal(s.leech * Math.min(1, mult));
    if (s.burn && !plain) this.scorch(foe, (mult * s.burn) / 100, 3);
    if (s.chill && this.chance() * 100 < s.chill) foe.slow = Math.max(foe.slow, 2);
    if (stun) this.hold(foe, stun);
    if (slow) foe.slow = Math.max(foe.slow, slow);
    if (push && !foe.boss) { const a = angleTo(from, foe), k = push / (foe.rank ? 2 : 1) / Math.max(0.6, foe.def.life); foe.kx += Math.cos(a) * k; foe.ky += Math.sin(a) * k; }
    if (foe.traits.includes('stormy') && !plain && this.chance() < 0.22) this.foeShot(foe, this.chance() * TAU, { speed: 4.5, look: 'storm', type: 'storm', part: 0.5 });
    this.happen('hit', { x: foe.x, y: foe.y, n, crit, type, foe });
    if (s.legends.thumb && !plain && ++me.hits % 5 === 0) {
      let k = 0;
      for (const f of this.here.foes) if (k < 3 && !f.dead && between(me, f) < 6 && this.sight(me, f)) { k++; this.happen('bolt', { x: me.x, y: me.y, tx: f.x, ty: f.y }); this.strike(f, 0.9, { type: 'storm', plain: true }); }
    }
    if (foe.def.ai === 'flee' && foe.life > 0 && this.chance() < 0.3) this.dropGold(foe, foe.level);
    if (foe.life <= 0) this.slay(foe);
  }
  // Burning, bleeding and poison: `mult` hits' worth, spread over some seconds.
  scorch(foe, mult, seconds) {
    const rate = (this.s.hit * mult * this.boost()) / seconds;
    if (rate * seconds > foe.burn * foe.burnLeft) { foe.burn = rate; foe.burnLeft = seconds; }
  }
  hold(foe, seconds) {
    if (foe.boss) { foe.slow = Math.max(foe.slow, seconds * 0.6); return; }
    foe.stun = Math.max(foe.stun, seconds * (foe.rank ? 0.6 : 1));
    if (foe.act && !foe.act.sure) foe.act = null;
  }
  wake(foe) {
    for (const f of this.here.foes) if (!f.awake && (f === foe || (f.pack === foe.pack && f.pack))) {
      f.awake = true;
      if (f.boss) this.happen('boss', { foe: f });
      if (f.def.ai === 'flee') this.happen('robber', { foe: f });
    }
  }
  slay(foe) {
    if (foe.dead) return;
    const { hero, me, s, here } = this;
    foe.dead = true;
    hero.kills++;
    const worth = foe.child ? 0.15 : foe.boss ? 14 : foe.def.life * 0.6 + 0.4;
    // Foes far below the hero teach little.
    const over = Math.max(0, hero.lvl - foe.level - 1);
    const xp = foeXp(foe.level) * worth * [1, 2, 4][foe.rank] * 0.72 ** over;
    this.learnFrom(xp);
    // One kill soon after another makes a streak.
    const st = (this.streak ??= { n: 0, xp: 0, left: 0 });
    st.n++;
    st.xp += foe.boss ? 0 : xp;
    st.left = STREAK.gap;
    this.happen('slain', { foe, x: foe.x, y: foe.y });
    if (s.killHeal) this.heal((s.maxLife * s.killHeal) / 100);
    if (s.legends.gone) me.waits[3] = 0;
    if (s.knell && (me.knell = ((me.knell ?? 0) + 1) % 10) === 0) this.later(0.1, () => { this.around(me, 5, f => this.strike(f, 2, { type: 'storm', plain: true })); this.happen('toll', { x: me.x, y: me.y }); });
    if (s.legends.due && !foe.child) { const at = { x: foe.x, y: foe.y }; this.later(0.12, () => { this.around(at, 1.9, f => this.strike(f, 0.9, { type: 'fire', plain: true })); this.happen('blast', { ...at, r: 1.9, look: 'bone' }); }); }
    me.sip = Math.max(0, me.sip);
    if (me.flask < this.flasks && !foe.child && (this.toFlask = (this.toFlask ?? 0) + (foe.rank ? 4 : 1)) >= 13) { this.toFlask = 0; me.flask++; this.happen('flask'); }
    if (foe.rank === 2) this.count('lead');
    this.count('kill', foe.id);
    if (!foe.boss && this.has('burst')) this.mark(foe, foe.x, foe.y, 1.5, 0.8, { stays: true, hurt: foe.hurt * 0.8, type: 'poison', look: 'gas' });
    if (!foe.boss && !foe.child && !foe.rank && foe.def.ai !== 'flee' && this.has('restless') && this.chance() < 0.25) { const at = { x: foe.x, y: foe.y }; this.later(1.4, () => { this.addFoe(foe.id, at, { awake: true, child: true }); this.happen('rise', at); }); }
    if (!foe.child) this.loot(foe);
    if (foe.boss) {
      here.beaten = true;
      const f = here.map.floor;
      if (here.night?.day) this.keepDay(foe);
      else if (here.night) hero.night = Math.max(hero.night, here.night.depth);
      else { hero.downed = Math.max(hero.downed, f + 1); hero.deep = Math.max(hero.deep, Math.min(LAST, f + 1)); }
      for (const o of here.foes) if (o.pack === -1 && o !== foe) this.slay(o);
      here.shots = here.shots.filter(b => !b.foe);
      here.zones = here.zones.filter(z => !z.foe);
      if (here.night || f < LAST) here.map.things.push({ type: 'down', x: here.map.end.x, y: here.map.end.y });
      else {
        hero.beaten = Math.max(hero.beaten, hero.toll);
        hero.top = Math.max(hero.top, Math.min(TOLL_MAX, hero.toll + 1));
        here.map.things.push({ type: 'up', x: here.map.end.x, y: here.map.end.y });
      }
      this.happen('beaten', { foe, floor: f, night: here.night?.depth, day: here.night?.day });
    }
  }
  // A long enough streak is paid for when it ends.
  endStreak() {
    const st = this.streak;
    this.streak = null;
    if (!st || st.n < STREAK.least) return;
    const more = this.hero.lvl < LEVEL_MAX ? Math.max(1, Math.round(st.xp * Math.min(STREAK.most, st.n * STREAK.each))) : 0;
    this.learnFrom(more);
    this.happen('streak', { n: st.n, xp: more });
  }
  learnFrom(n) {
    const { hero } = this;
    if (hero.lvl >= LEVEL_MAX) return;
    hero.xp += n;
    while (hero.lvl < LEVEL_MAX && hero.xp >= needXp(hero.lvl)) {
      hero.xp -= needXp(hero.lvl);
      hero.lvl++;
      this.recount();
      this.me.life = this.s.maxLife;
      this.happen('level', { lvl: hero.lvl, skill: UNLOCK.indexOf(hero.lvl) });
    }
    if (hero.lvl >= LEVEL_MAX) hero.xp = 0;
  }
  rollRarity(best = 0) {
    if (this.has('gifted')) best += 0.6;
    best += this.mode.luck;
    const { hero } = this, luck = this.chance();
    hero.luck += 1 + best * 2;
    // Every find without a legendary makes the next one a little more likely.
    if (luck < 0.006 + best * 0.025 + hero.luck * 0.0006) { hero.luck = 0; return 3; }
    const r = this.chance();
    return r < 0.06 + best * 0.24 ? 2 : r < 0.42 + best * 0.4 ? 1 : 0;
  }
  drop(at, what) {
    const a = this.chance() * TAU, d = 0.3 + this.chance() * 0.9;
    let x = at.x + Math.cos(a) * d, y = at.y + Math.sin(a) * d;
    if (this.here.map.grid.at(x, y) !== FLOOR) ({ x, y } = this.nearFloor(at.x, at.y) ?? at);
    const drop = { x, y, fx: at.x, fy: at.y, t: 0, ...what };
    this.here.drops.push(drop);
    if (what.item) this.happen('drop', { drop });
    return drop;
  }
  dropItem(at, level, best, floorRarity = 0) {
    const rarity = Math.max(floorRarity, this.rollRarity(best));
    this.drop(at, { item: makeItem({ level: Math.max(1, level), cls: this.hero.cls, chance: this.chance, rarity, found: this.hero.found }) });
  }
  dropGold(at, level, part = 1) {
    if (this.has('gilded')) part *= 3;
    part *= this.mode.gold;
    this.drop(at, { gold: Math.max(1, Math.round((3 + this.chance() * 5) * 1.085 ** (level - 1) * part * (1 + this.s.gold / 100))) }); }
  loot(foe) {
    const { level } = foe, c = this.chance;
    if (foe.def.ai === 'flee') {
      this.dropItem(foe, level, 2, 2);
      for (let i = 0; i < 2; i++) this.dropItem(foe, level, 1, 1);
      for (let i = 0; i < 9; i++) this.dropGold(foe, level, 2.5);
      return;
    }
    if (foe.boss) {
      this.dropItem(foe, level + 1, 3, 2);
      for (let i = 0; i < 3; i++) this.dropItem(foe, level + 1, 1, 1);
      // The first time the bell stops, there is something to show for it.
      if (foe.id === 'ringer' && (this.here.night || this.hero.beaten < this.hero.toll)) this.dropItem(foe, level + 1, 0, 3);
      for (let i = 0; i < 6; i++) this.dropGold(foe, level, 2.5);
      for (let i = 0; i < 3; i++) this.drop(foe, { orb: true });
      return;
    }
    if (foe.rank === 2) { this.dropItem(foe, level, 2, 1); this.dropItem(foe, level, 0.5); this.dropGold(foe, level, 3); this.drop(foe, { orb: true }); return; }
    if (foe.rank === 1) { if (c() < 0.6) this.dropItem(foe, level, 1, 1); this.dropGold(foe, level, 1.5); if (c() < 0.4) this.drop(foe, { orb: true }); return; }
    const small = Math.min(1, foe.def.life);
    if (c() < 0.12 * small) this.dropItem(foe, level, 0);
    else if (c() < 0.4 * small) this.dropGold(foe, level);
    if (c() < (this.has('dry') ? 0.2 : 0.07) * this.mode.orbs) this.drop(foe, { orb: true });
  }
  // `foe` may be dead by now: it is still to blame, but gains nothing. `ground` is for what lies about, which hurts only
  // so often however much of it there is.
  harm(n, type, foe, ground = false) {
    const { me, s } = this;
    if (me.dead || me.safe > 0) return;
    if (ground) { if (this.clock < (me.scald ?? 0)) return; me.scald = this.clock + 0.45; }
    if (s.dodge && this.chance() * 100 < s.dodge) { this.happen('dodge'); return; }
    if (s.legends.ribs && this.timers.ribs <= 0) { this.timers.ribs = 7; this.happen('ribs'); return; }
    n *= type ? 1 - s.ward / 100 : 1 - s.block;
    n *= (1 - this.mercy) * this.mode.hurt;
    if (me.hue > 0) n *= 0.7;
    if (s.legends.patience && me.still > 1) n *= 0.6;
    if (me.shrine === 'mercy') n /= 3;
    me.life -= n;
    me.hurt = 0.2;
    if (me.recall > 0) { me.recall = 0; this.happen('norecall'); }
    if (foe && !foe.dead) {
      if (s.thorns && !type) { foe.life -= s.thorns; foe.flash = 0.1; if (foe.life <= 0) this.slay(foe); }
      if (foe.traits.includes('thirsty')) foe.life = Math.min(foe.max, foe.life + foe.max * 0.05);
      if (foe.traits.includes('frosted') || (foe.def.chills && !ground)) me.slow = Math.max(me.slow, 1.6);
    }
    if (s.legends.rime && me.waits[2] <= 0 && this.knows(2)) { me.waits[2] = this.waitOf(2); this.hoar(2); }
    this.happen('ouch', { n });
    if (me.life > 0) return;
    if (s.legends.borrowed && this.timers.borrowed <= 0) {
      this.timers.borrowed = 90;
      me.life = s.maxLife / 2;
      me.safe = 1.5;
      this.happen('borrowed');
      return;
    }
    me.life = 0;
    me.dead = true;
    me.act = null;
    this.want = null;
    this.hero.deaths++;
    this.here.falls++;
    this.happen('died', { by: foe?.name });
  }
  // Back to the village after dying. A tenth of the gold stays below.
  rise() {
    const lost = Math.floor(this.hero.gold * this.mode.toll);
    this.hero.gold -= lost;
    this.me.dead = false;
    this.portal = null;
    this.me.waits.fill(0);
    if (this.here.night) delete this.floors.night;
    this.enter(-1);
    return lost;
  }

  // ---- things ----
  // Once a small bell is rung: wave after wave out of the ground round it, then what lay under it.
  keepVigil(dt) {
    const v = this.here.vigil, { me } = this;
    if (!v || v.foes.some(f => !f.dead) || between(v, me) > 16 || (v.wait -= dt) > 0) return;
    const { level } = this.here, n = VIGIL.waves[v.wave];
    if (n === undefined) {
      this.here.vigil = null;
      if (v.lost) { this.save(); return; }
      this.count('bell');
      this.dropItem(v, level, 1, 2);
      this.dropItem(v, level, 1, 1);
      for (let i = 0; i < 5; i++) this.dropGold(v, level, 1.6);
      this.happen('kept', { x: v.x, y: v.y });
      return;
    }
    v.foes = this.raise(v, n, v.wave, v.wave === VIGIL.waves.length - 1);
    this.happen('vigil', { wave: v.wave, lost: v.lost, x: v.x, y: v.y });
    v.wave++;
    v.wait = 0.9;
  }
  open(t) {
    const f = this.here.map.floor, { level } = this.here;
    if (t.used) return;
    if (t.type === 'gong' && this.here.vigil) { this.happen('busy'); return; }
    if (t.type === 'urn') {
      t.used = true;
      this.here.map.things = this.here.map.things.filter(o => o !== t);
      this.happen('smash', { x: t.x, y: t.y });
      const c = this.chance();
      if (c < 0.3) this.dropGold(t, level, 0.7); else if (c < 0.4) this.drop(t, { orb: true }); else if (c < 0.44) this.dropItem(t, level, 0);
    } else if (t.type === 'chest') {
      t.used = true;
      this.happen('chest', { x: t.x, y: t.y });
      this.count('chest');
      this.dropItem(t, level, 1, 1);
      this.dropItem(t, level, 0.5);
      this.dropGold(t, level, 3);
    } else if (t.type === 'shrine') {
      t.used = true;
      this.me.shrine = t.shrine;
      this.me.shrineLeft = 40;
      this.happen('shrine', { shrine: t.shrine });
    } else if (t.type === 'gong') {
      t.used = true;
      this.here.vigil = { x: t.x, y: t.y, wave: 0, wait: 0.8, foes: [] };
      this.happen('rung', { x: t.x, y: t.y });
    } else if (t.type === 'lamp') {
      t.used = true;
      this.happen('lamp', { x: t.x, y: t.y, left: this.here.map.things.filter(o => o.type === 'lamp' && !o.used).length });
    } else if (t.type === 'fire') this.happen('fireside');
    else if (t.type === 'lost') this.help(t);
    else if (t.type === 'down') this.happen('go', { floor: this.here.night ? 'next' : f < 0 ? 0 : f + 1 });
    else if (t.type === 'up') this.happen('go', { floor: -1 });
    else if (t.type === 'portal') this.happen('portal');
    else if (t.type === 'way') this.happen('way');
    else if (t.type === 'person') this.happen('talk', { id: t.id });
    else if (t.type === 'stash') this.happen('stash');
  }
  next() { const { depth, day, base } = this.here.night; this.startNight(depth + 1, day, base); }
  back() {
    const p = this.portal;
    if (!p) return;
    this.portal = null;
    this.enter(p.floor, p);
  }
  take(d) {
    if (!d.item || d.gone) return false;
    if (this.hero.bag.length >= BAG) { this.happen('full'); return false; }
    d.gone = true;
    this.hero.bag.push(d.item);
    if (d.item.legend && !this.hero.found.includes(d.item.legend)) this.hero.found.push(d.item.legend);
    this.happen('taken', { item: d.item });
    return true;
  }
  recall() {
    if (this.village || this.me.dead) return false;
    this.me.recall = this.me.recall > 0 ? 0 : 1.6;
    this.want = null;
    return true;
  }
  wear(i) {
    const { hero } = this, item = hero.bag[i];
    if (!item || !wields(hero.cls, item)) return false;
    const old = hero.gear[item.slot];
    hero.gear[item.slot] = item;
    if (old) hero.bag[i] = old; else hero.bag.splice(i, 1);
    if (item.legend !== old?.legend) { this.me.axes = null; this.pets = []; }
    this.recount();
    return true;
  }
  doff(slot) {
    const { hero } = this;
    if (!hero.gear[slot] || hero.bag.length >= BAG) return false;
    hero.bag.push(hero.gear[slot]);
    hero.gear[slot] = null;
    this.me.axes = null;
    this.pets = [];
    this.recount();
    return true;
  }
  sell(i) {
    const [item] = this.hero.bag.splice(i, 1);
    if (item) { this.hero.gold += worthOf(item); this.sold = [item, ...(this.sold ?? [])].slice(0, 7); }
    return item;
  }
  // Sold by mistake: for what was paid, until the game is closed.
  regret(i) {
    const { hero } = this, item = this.sold?.[i];
    if (!item || hero.bag.length >= BAG || hero.gold < worthOf(item)) return null;
    hero.gold -= worthOf(item);
    this.sold.splice(i, 1);
    hero.bag.push(item);
    return item;
  }
  sortBag() { this.hero.bag.sort((a, b) => b.rarity - a.rarity || SLOT_IDS.indexOf(a.slot) - SLOT_IDS.indexOf(b.slot) || b.level - a.level); }
  discard(i) {
    const [item] = this.hero.bag.splice(i, 1);
    if (item) this.drop(this.me, { item });
  }
  temper(item) {
    const cost = upCost(item);
    if (item.up >= UP_MAX || this.hero.gold < cost) return false;
    this.hero.gold -= cost;
    item.up++;
    this.recount();
    return true;
  }
  // ---- what those who were saved offer, and the pot ----
  // Melts a legendary item from the bag. Its power stays, for this hero.
  melt(i) {
    const { hero } = this, item = hero.bag[i];
    if (!item || !meltable(hero, item) || hero.gold < meltCost(item)) return false;
    hero.gold -= meltCost(item);
    hero.bag.splice(i, 1);
    hero.melted.push(item.legend);
    if (hero.lit.length < POT) this.light(item.legend);
    return true;
  }
  // Turns a melted power on or off.
  light(id) {
    const { hero } = this;
    if (!hero.melted.includes(id)) return false;
    if (hero.lit.includes(id)) hero.lit = hero.lit.filter(o => o !== id);
    else if (hero.lit.length >= POT) return false;
    else hero.lit.push(id);
    this.me.axes = null;
    this.pets = [];
    this.recount();
    return true;
  }
  setGem(item, gem) {
    if (this.hero.gold < gemCost(item) || item.gem === gem) return false;
    this.hero.gold -= gemCost(item);
    item.gem = gem;
    this.recount();
    return true;
  }
  // Two legendary items from the bag for one, new if there is any left to find.
  swap(a, b) {
    const { hero } = this;
    if (a === b || !a?.legend || !b?.legend || !hero.bag.includes(a) || !hero.bag.includes(b)) return null;
    hero.bag = hero.bag.filter(i => i !== a && i !== b);
    const fit = Object.keys(LEGENDS).filter(id => (LEGENDS[id].for ?? hero.cls) === hero.cls && id !== a.legend && id !== b.legend), fresh = fit.filter(id => !hero.found.includes(id));
    const item = makeItem({ level: Math.max(a.level, b.level, this.shopLevel), cls: hero.cls, chance: this.chance, legend: pickOf(fresh.length ? fresh : fit, this.chance) });
    hero.bag.push(item);
    if (!hero.found.includes(item.legend)) hero.found.push(item.legend);
    return item;
  }
  job() {
    const have = this.hero.jobs.map(j => j.k + (j.foe ?? '')), foes = [...new Set(FLOORS.slice(0, this.hero.deep + 1).flatMap(f => f.foes))];
    for (;;) {
      const k = this.chance() < 0.5 ? 'kill' : pickOf(Object.keys(JOBS), this.chance), { n: [low, high] } = JOBS[k], foe = k === 'kill' ? pickOf(foes, this.chance) : undefined;
      if (have.includes(k + (foe ?? ''))) continue;
      return { k, n: Math.max(1, Math.round((low + Math.floor(this.chance() * (high - low + 1))) * (foe ? Math.min(1, FOES[foe].pack ?? 1) : 1))), got: 0, ...(foe ? { foe } : {}) };
    }
  }
  postJobs() { while (this.hero.jobs.length < 3) this.hero.jobs.push(this.job()); }
  // Another job instead of this one, for nothing.
  otherJob(i) { if (this.hero.jobs[i]) this.hero.jobs[i] = this.job(); }
  count(k, foe) {
    if (!this.hero.saved.includes('ida')) return;
    for (const j of this.hero.jobs) if (j.k === k && j.got < j.n && (k !== 'kill' || j.foe === foe) && ++j.got === j.n) this.happen('job', { job: j });
  }
  payOf(j) { return this.parcelCost() * JOBS[j.k].pay; }
  // Pays for a job that is done: gold, and something rare.
  claim(i) {
    const { hero } = this, j = hero.jobs[i];
    if (!j || j.got < j.n || hero.bag.length >= BAG) return null;
    hero.gold += this.payOf(j);
    const item = makeItem({ level: this.shopLevel, cls: hero.cls, chance: this.chance, rarity: Math.max(2, this.rollRarity(2)), found: hero.found });
    hero.bag.push(item);
    if (item.legend && !hero.found.includes(item.legend)) hero.found.push(item.legend);
    hero.jobs[i] = this.job();
    return item;
  }
  // Swaps one line on an item for another.
  reforge(item, i) {
    const cost = reforgeCost(item);
    if (!item.mods[i] || this.hero.gold < cost) return false;
    const mod = rollMod(item.slot, item.level, this.hero.cls, this.chance, item.mods.map(m => m.k));
    if (!mod) return false;
    this.hero.gold -= cost;
    item.mods[i] = mod;
    this.recount();
    return true;
  }
  get shopLevel() { return Math.max(1, Math.min(this.hero.lvl, Math.max(this.levelOf(this.hero.deep), this.hero.night ? NIGHT.level + NIGHT.step * this.hero.night : 0) + 1)); }
  parcelCost() { return Math.round(32 * 1.085 ** (this.shopLevel - 1)); }
  priceOf(item) { return worthOf(item) * 5; }
  restock() {
    const roll = () => makeItem({ level: this.shopLevel, cls: this.hero.cls, chance: this.chance, rarity: this.chance() < 0.25 ? 2 : 1 });
    this.hero.stock = Array.from({ length: 6 }, roll);
  }
  buy(i) {
    const { hero } = this, item = hero.stock?.[i];
    if (!item || hero.bag.length >= BAG || hero.gold < this.priceOf(item)) return null;
    hero.gold -= this.priceOf(item);
    hero.stock.splice(i, 1);
    hero.bag.push(item);
    return item;
  }
  // A parcel: something for that slot, and nobody knows what.
  parcel(slot) {
    const { hero } = this;
    if (hero.bag.length >= BAG || hero.gold < this.parcelCost()) return null;
    hero.gold -= this.parcelCost();
    const item = makeItem({ level: this.shopLevel, cls: hero.cls, chance: this.chance, slot, rarity: Math.max(1, this.rollRarity(0.6)), found: hero.found });
    hero.bag.push(item);
    if (item.legend && !hero.found.includes(item.legend)) hero.found.push(item.legend);
    return item;
  }
  // Starts the floors afresh, at a toll that has been reached.
  setToll(n) {
    if (n < 1 || n > this.hero.top) return;
    Object.assign(this.hero, { toll: n, deep: 0, downed: 0 });
    this.floors = { [-1]: this.floors[-1] };
    this.portal = null;
    this.seed = (this.chance() * 2 ** 31) | 0;
    this.enter(-1);
  }

  // ---- time ----
  step(dt) {
    const { me, hero, s } = this;
    this.clock += dt;
    if (me.dead) { this.moveFoes(dt); this.moveShots(dt); return; }
    hero.time += dt;
    for (let i = 0; i < 6; i++) me.waits[i] = Math.max(0, me.waits[i] - dt);
    for (const k of ['hue', 'sharp', 'safe', 'slow', 'rush', 'sip', 'hurt', 'quick']) me[k] = Math.max(0, (me[k] ?? 0) - dt);
    if ((me.shrineLeft -= dt) <= 0) me.shrine = null;
    if (this.streak && (this.streak.left -= dt) <= 0) this.endStreak();
    this.gainFuel(this.cls.regen * dt);
    if (!this.cls.regen && !this.here.foes.some(f => f.awake && !f.dead)) me.fuel = Math.max(0, me.fuel - 3 * dt);
    this.heal((s.regen + s.maxLife * 0.004) * dt);
    if (me.recall > 0 && (me.recall -= dt) <= 0) {
      this.portal = { floor: this.here.key, x: me.x, y: me.y };
      this.enter(-1);
      return;
    }
    if (this.soon) {
      const now = this.soon.filter(l => (l.wait -= dt) <= 0);
      this.soon = this.soon.filter(l => l.wait > 0);
      for (const l of now) if (l.here === this.here) l.act();
    }
    const x = me.x, y = me.y;
    this.moveHero(dt);
    me.moved = Math.hypot(me.x - x, me.y - y) / dt;
    me.still = me.moved > 0.3 ? 0 : (me.still ?? 0) + dt;
    const g = this.here.map.grid, cell = Math.floor(me.y) * g.w + Math.floor(me.x);
    if (cell !== this.flowCell) {
      this.flowCell = cell;
      this.flow = this.village ? null : g.steps(me.x, me.y, 45);
      this.look();
    }
    this.powers(dt);
    this.moveMate(dt);
    this.moveFoes(dt);
    this.keepVigil(dt);
    this.leadOn(dt);
    if (this.has('hail') && !this.here.beaten && (this.hailIn = (this.hailIn ?? 5) - dt) <= 0) {
      this.hailIn = 7;
      const sky = { dead: true, name: 'The falling sky', def: {}, hurt: foeHurt(this.here.level) };
      for (let i = 0; i < 5; i++) { const a = this.chance() * TAU, d = i ? 1 + this.chance() * 3.5 : 0; this.mark(sky, me.x + Math.cos(a) * d, me.y + Math.sin(a) * d, 1.2, 1.1 + i * 0.12, { lob: { x: me.x, y: me.y } }); }
    }
    this.moveShots(dt);
    this.moveZones(dt);
    this.moveDrops(dt);
    this.here.foes = this.here.foes.filter(f => !f.dead);
  }
  moveHero(dt) {
    const { me, s } = this, { act } = me;
    if (act) {
      act.t += dt;
      if (act.dash) {
        const step = act.speed * dt, gone = this.shift(me, Math.cos(act.a) * step, Math.sin(act.a) * step);
        if (act.mult) this.around(me, 0.9, f => {
          if (act.past.includes(f)) return;
          act.past.push(f);
          this.strike(f, act.mult, { push: 7, stun: 0.5 });
          if (this.twist(act.i) === 0) this.gainFuel(12);
          if (s.legends.bailiff) me.waits[act.i] = Math.max(0, me.waits[act.i] - 1);
        });
        if (act.trail && (act.lay = (act.lay ?? 0) - dt) <= 0) { act.lay = 0.06; this.zone(me.x, me.y, 0.7, { left: 3, every: 0.5, mult: 0.4, type: 'fire', look: 'fire' }); }
        if (act.t >= act.dur || !gone) me.act = null;
        return;
      }
      if (act.swing && !act.done && act.t >= act.at) { act.done = true; this[this.cls.skills[0].id](0, act.a); }
      if (act.t >= act.dur) me.act = null;
    }
    const pace = s.pace * (me.quick > 0 ? 1.25 : 1) * (me.slow > 0 ? 0.6 : 1) * (me.shrine === 'haste' ? 1.25 : 1) * (this.village ? 1.25 : 1);
    if (this.push) {
      const n = Math.hypot(this.push.x, this.push.y);
      if (n > 0.1) {
        me.recall = 0;
        const v = pace * Math.min(1, n) * (me.act ? 0.45 : 1) * dt;
        if (!me.act) me.face = Math.atan2(this.push.y, this.push.x);
        this.shift(me, (this.push.x / n) * v, (this.push.y / n) * v);
        if (this.want?.kind !== 'stand') this.want = null;
      }
    }
    const w = this.want;
    if (!w || me.act) return;
    me.recall = 0;
    if (w.kind === 'stand') this.swing(w.aim);
    else if (w.kind === 'foe') {
      if (w.foe.dead) { this.want = null; return; }
      const reach = this.cls.reach > 3 ? this.cls.reach : this.cls.reach - 0.45 + w.foe.r;
      if (between(me, w.foe) <= reach && this.clear(me, w.foe)) {
        this.swing(w.foe);
        if (!w.hold) this.want = null;
      } else this.goTo(w.foe, pace * dt);
    } else if (w.kind === 'use') {
      const t = w.thing;
      if (between(me, t) < 1.15) { this.want = null; if (t.item) this.take(t); else this.open(t); } else if (!this.goTo(t, pace * dt)) this.want = null;
    } else if (between(me, w) < 0.12 || !this.goTo(w, pace * dt)) this.want = null;
  }
  goTo(goal, far) {
    const { me } = this, g = this.here.map.grid, spot = this.nearFloor(goal.x, goal.y);
    if (!spot) return false;
    const cell = Math.floor(spot.y) * g.w + Math.floor(spot.x);
    if (me.path?.cell !== cell || me.path.here !== this.here) me.path = { cell, here: this.here, field: g.steps(spot.x, spot.y) };
    return this.follow(me, me.path.field, spot, far);
  }
  swing(aim) {
    const { me } = this;
    if (me.act || this.village) return;
    const dur = 1 / (this.s.speed * (me.quick > 0 ? 1.25 : 1) * (me.shrine === 'haste' ? 1.25 : 1));
    me.face = between(me, aim) > 0.05 ? angleTo(me, aim) : me.face;
    me.act = { swing: true, t: 0, dur, at: dur * 0.38, a: me.face };
    this.happen('windup');
  }
  // What goes on by itself: legendary powers, the axe, the storm, dogs and snares.
  powers(dt) {
    const { me, s, timers, here } = this, { legends } = s;
    if (this.village) return;
    for (const k of Object.keys(timers)) timers[k] = Math.max(0, timers[k] - dt);
    if (legends.wick && timers.wick <= 0) { timers.wick = 0.5; for (const f of here.foes) if (f.awake && between(me, f) < 3 + f.r) this.scorch(f, 0.9, 2); }
    if (legends.hotfoot && me.moved > 1 && timers.trail <= 0) { timers.trail = 0.18; this.zone(me.x, me.y, 0.6, { left: 2.5, every: 0.5, mult: 0.35, type: 'fire', look: 'fire' }); }
    if (legends.frostbell && timers.bell <= 0 && this.nearest(me, 4)) {
      timers.bell = 10;
      this.freeze(4.5);
    }
    if (legends.wire && timers.wire <= 0 && this.nearest(me, 7, f => f.awake)) { timers.wire = 6; this.traps.push({ x: me.x, y: me.y, r: 1.8, mult: this.mult(2) * 0.8, left: 25, arm: 0.25, springs: 1 }); if (this.traps.length > 9) this.traps.shift(); }
    if (me.axes) {
      const o = me.axes;
      o.a += dt * 5.2;
      if ((o.left -= dt) <= 0) me.axes = null;
      else for (let k = 0; k < o.n; k++) {
        // It cuts all along its arm, or a wide circle would miss whoever stands close.
        const b = o.a + (k * TAU) / o.n;
        for (const far of [o.r, o.r - 1.1]) this.around({ x: me.x + Math.cos(b) * far, y: me.y + Math.sin(b) * far }, 0.65, f => { if (!(f.axed > this.clock)) { f.axed = this.clock + 0.4; this.strike(f, o.mult); } });
      }
    }
    if (me.storm) {
      const o = me.storm;
      if ((o.left -= dt) <= 0) me.storm = null;
      else if ((o.next -= dt) <= 0) {
        const near = here.foes.filter(f => f.awake && !f.dead && between(me, f) < 7 && this.sight(me, f));
        o.next = near.length ? o.every : 0.1;
        if (near.length) {
          const f = pickOf(near, this.chance);
          this.happen('bolt', { x: f.x, y: f.y, tx: f.x, ty: f.y, sky: true });
          if (o.burst) this.around(f, 1.3, e => { if (e !== f) this.strike(e, o.mult * 0.5, { type: 'storm', plain: true }); });
          this.strike(f, o.mult, { type: 'storm' });
        }
      }
    }
    for (const p of this.pets) {
      p.left -= dt;
      p.cool -= dt;
      const f = this.nearest(p, 7, e => e.awake && between(me, e) < 9);
      const x = p.x, y = p.y;
      if (f) {
        if (between(p, f) < f.r + 0.55) { p.face = angleTo(p, f); if (p.cool <= 0) { p.cool = 0.6; p.bite = 0.2; this.strike(f, p.mult, { slow: p.slow ? 1.5 : 0, from: p }); } }
        else if (this.walkable(p, f, 0.2)) { p.face = angleTo(p, f); this.shift(p, Math.cos(p.face) * 6.5 * dt, Math.sin(p.face) * 6.5 * dt); }
        else this.follow(p, this.flow, me, 6.5 * dt);
      } else if (between(p, me) > 1.3 + p.k * 0.5) this.follow(p, this.flow, me, 6 * dt);
      if (between(p, me) > 12) { p.x = me.x; p.y = me.y; }
      p.bite = Math.max(0, (p.bite ?? 0) - dt);
      p.moved = Math.hypot(p.x - x, p.y - y) / dt;
    }
    this.pets = this.pets.filter(p => p.left > 0);
    for (const t of this.traps) {
      t.left -= dt;
      if ((t.arm -= dt) > 0 || !here.foes.some(f => !f.dead && between(t, f) < 0.75 + f.r)) continue;
      this.around(t, t.r, f => this.strike(f, t.mult, { stun: 2 }));
      if (t.foul) this.zone(t.x, t.y, t.r + 0.4, { left: 5, every: 0.5, mult: 0.45, type: 'poison', look: 'gas' });
      this.happen('snap', { x: t.x, y: t.y, r: t.r });
      t.arm = 2.2;
      if (--t.springs <= 0) t.left = 0;
    }
    this.traps = this.traps.filter(t => t.left > 0);
  }

  // ---- foes ----
  foeShot(foe, a, { speed = 5, look = foe.def.type ?? 'bone', type = foe.def.type, part = 1, r = 0.17, salvo } = {}) {
    if (this.here.shots.length > 240) return;
    this.here.shots.push({ foe, x: foe.x + Math.cos(a) * foe.r, y: foe.y + Math.sin(a) * foe.r, a, speed, r, left: 13 / speed, hurt: foe.hurt * part, type, look, salvo, past: [] });
  }
  mark(foe, x, y, r, fuse, more) { return this.zone(x, y, r, { foe, fuse, hurt: foe.hurt, type: foe.def.type, look: foe.def.type ?? 'slam', ...more }); }
  moveFoes(dt) {
    const { me, here } = this;
    for (const f of here.foes) {
      if (f.dead) continue;
      const x = f.x, y = f.y;
      f.flash = Math.max(0, f.flash - dt);
      f.brittle = Math.max(0, (f.brittle ?? 0) - dt);
      if (f.burnLeft > 0) {
        f.burnLeft -= dt;
        f.life -= f.burn * dt;
        if (!f.awake) this.wake(f);
        if (f.life <= 0) { this.slay(f); continue; }
      }
      if (f.kx || f.ky) {
        this.shift(f, f.kx * dt, f.ky * dt);
        const k = Math.exp(-7 * dt);
        f.kx = Math.abs(f.kx) < 0.05 ? 0 : f.kx * k;
        f.ky = Math.abs(f.ky) < 0.05 ? 0 : f.ky * k;
      }
      f.slow = Math.max(0, f.slow - dt);
      if (f.stun > 0) f.stun -= dt;
      else if (!f.awake) {
        if (!me.dead && between(f, me) < (f.boss ? 7.5 : 8.5) && this.litAt(f) && this.sight(f, me)) this.wake(f);
      } else if (!me.dead) this.think(f, dt * (f.slow > 0 ? 0.55 : 1) * (f.traits.includes('swift') ? 1.2 : 1));
      f.moved = Math.hypot(f.x - x, f.y - y) / dt;
    }
    // Nobody stands on anybody.
    const near = here.foes.filter(f => f.awake && !f.dead);
    for (let i = 0; i < near.length; i++) {
      const a = near[i];
      for (let j = i + 1; j < near.length; j++) {
        const b = near[j], dx = b.x - a.x, dy = b.y - a.y, gap = (a.r + b.r) * 0.95, d2 = dx * dx + dy * dy;
        if (d2 >= gap * gap) continue;
        const d = Math.sqrt(d2) || 0.01, k = ((gap - d) / d) * 0.5 * Math.min(1, dt * 14), wa = a.boss ? 0 : 1, wb = b.boss ? 0 : 1;
        this.shift(a, -dx * k * wa, -dy * k * wa);
        this.shift(b, dx * k * wb, dy * k * wb);
      }
      const d = between(a, me), gap = a.r + me.r;
      if (d < gap && d > 0.01 && !me.act?.dash) this.shift(a, ((a.x - me.x) / d) * (gap - d) * 0.5, ((a.y - me.y) / d) * (gap - d) * 0.5);
    }
  }
  near(f, o = this.me) { return between(f, o) < f.r + o.r + 0.42; }
  walk(f, dt, to = this.me) { return this.follow(f, this.flow, to, f.pace * dt); }
  think(f, dt) {
    const me = this.preyOf(f), { def } = f, d = between(f, me);
    f.cool -= dt;
    f.tick -= dt;
    if (f.traits.length && !f.act) {
      if (f.traits.includes('burning') && f.tick <= 0 && !f.traits.includes('blinking')) { f.tick = 0.7; this.zone(f.x, f.y, 0.7, { foe: f, fuse: 0.35, left: 3, every: 0.5, hurt: f.hurt * 0.3, type: 'fire', look: 'fire' }); }
      if (f.traits.includes('blinking') && f.tick <= 0 && d > 3) { f.tick = 6; this.hop(f, me, 1.6); }
    }
    if (f.act) { this.carryOn(f, dt); return; }
    if (f.boss) { this.bossMoves(f, dt, d); return; }
    if (def.ai === 'flee') { this.flee(f, dt); return; }
    const sees = d < 11 && this.clear(f, me), face = () => { f.face = angleTo(f, me); };
    const melee = () => { if (f.cool <= 0) { face(); f.act = { kind: 'bite', t: 0, at: 0.32, dur: 0.6 }; f.cool = def.wait; } };
    // Nobody chases for ever.
    if (d > 26 && !f.rank) { f.awake = false; return; }
    if (def.ai === 'walk') { if (this.near(f, me)) { face(); melee(); } else this.walk(f, dt, me); return; }
    if (def.ai === 'charge') {
      if (this.near(f, me)) { face(); melee(); }
      else if (f.cool <= 0 && sees && d > 2.2 && d < 6.5 && this.walkable(f, me, 0.25)) { face(); f.act = { kind: 'run', t: 0, at: 0.55, dur: 0.55 + Math.min(1, (d + 1.6) / 9), a: f.face }; f.cool = def.wait; this.happen('growl', { x: f.x, y: f.y }); }
      else this.walk(f, dt, me);
      return;
    }
    if (def.ai === 'slam') {
      if (d < f.r + 1.6 && f.cool <= 0 && sees) { face(); f.cool = def.wait; f.act = { kind: 'slam', t: 0, at: 0.85, dur: 1.3 }; this.mark(f, f.x + Math.cos(f.face) * 1.1, f.y + Math.sin(f.face) * 1.1, 1.6 * (f.rank ? 1.2 : 1), 0.85); }
      else if (!this.near(f, me)) this.walk(f, dt, me); else face();
      return;
    }
    if (def.ai === 'burst') {
      if (d < 1.25) { f.act = { kind: 'burst', t: 0, at: 0.6, dur: 0.6 }; this.mark(f, f.x, f.y, 1.7, 0.6, { stays: true }); } else this.walk(f, dt, me);
      return;
    }
    // The rest keep their distance.
    if (!sees || d > def.far) { this.walk(f, dt, me); return; }
    if (def.ai === 'blink' && f.tick <= 0 && d < 3.5) { f.tick = 5; this.hop(f, me, 5.5); return; }
    if (d < 2.6 && def.ai !== 'blink') { const a = angleTo(me, f); this.shift(f, Math.cos(a) * f.pace * 0.7 * dt, Math.sin(a) * f.pace * 0.7 * dt); }
    face();
    if (f.cool > 0) return;
    f.cool = def.wait * (0.85 + this.chance() * 0.3);
    if (def.ai === 'summon') {
      f.act = { kind: 'call', t: 0, at: 0.6, dur: 0.9 };
    } else f.act = { kind: def.ai === 'lob' ? 'lob' : 'shoot', t: 0, at: 0.4, dur: 0.7 };
  }
  // Runs from the hero, uphill in steps, and is gone for good after a while.
  flee(f, dt) {
    f.left = (f.left ?? 17) - dt;
    if (f.left <= 0) { f.dead = true; this.happen('fled', { x: f.x, y: f.y, foe: f }); return; }
    const w = this.here.map.grid.w, at = Math.floor(f.y) * w + Math.floor(f.x);
    if (!f.to || between(f, f.to) < 0.2 || (f.rethink = (f.rethink ?? 0) - dt) <= 0) {
      let best = -1, c = at;
      for (const n of [at - 1, at + 1, at - w, at + w, at - w - 1, at - w + 1, at + w - 1, at + w + 1]) {
        const spot = { x: (n % w) + 0.5, y: Math.floor(n / w) + 0.5 };
        const score = this.flow[n] + this.chance() * 0.8;
        if (this.flow[n] >= 0 && score > best && this.walkable(f, spot, 0.3)) { best = score; c = n; }
      }
      f.to = { x: (c % w) + 0.5, y: Math.floor(c / w) + 0.5 };
      f.rethink = 0.5;
    }
    f.face = angleTo(f, f.to);
    this.shift(f, Math.cos(f.face) * f.pace * dt, Math.sin(f.face) * f.pace * dt);
  }
  hop(f, around, far) {
    for (let i = 0; i < 14; i++) {
      const a = this.chance() * TAU, p = { x: around.x + Math.cos(a) * far, y: around.y + Math.sin(a) * far };
      if (!this.free(p.x, p.y, Math.min(0.42, f.r)) || !this.sight(around, p)) continue;
      this.happen('blink', { x: f.x, y: f.y, tx: p.x, ty: p.y, foe: true });
      f.x = p.x; f.y = p.y;
      return;
    }
  }
  callUp(f, id, n) {
    for (let i = 0; i < n && this.here.foes.filter(o => o.child && !o.dead).length < 7; i++) {
      const a = (i / n) * TAU + f.face, p = { x: f.x + Math.cos(a) * 1.3, y: f.y + Math.sin(a) * 1.3 };
      const at = this.free(p.x, p.y, 0.3) ? p : { x: f.x, y: f.y };
      this.addFoe(id, at, { awake: true, child: true, pack: f.pack });
      this.happen('rise', at);
    }
  }
  carryOn(f, dt) {
    const me = this.preyOf(f), { act } = f;
    act.t += dt;
    if (act.t >= act.at && !act.done) {
      act.done = act.kind !== 'run';
      const a = angleTo(f, me);
      // A boss brings its own deed along. The pose is only for show.
      if (act.go) act.go();
      else if (act.kind === 'bite') { if (between(f, me) < f.r + me.r + 0.75) this.strikeAt(me, f.hurt, f.def.type === 'fire' ? 'fire' : undefined, f); this.happen('bite', { x: f.x, y: f.y }); }
      else if (act.kind === 'shoot') { f.face = a; const n = f.def.spread ?? 1, salvo = n > 1 ? `${f.id} ${this.clock}` : undefined; for (let i = 0; i < n; i++) this.foeShot(f, a + (i - (n - 1) / 2) * 0.24, { speed: f.def.shot, salvo }); if (f.rank) for (const b of [-0.3, 0.3]) this.foeShot(f, a + b, { speed: f.def.shot }); this.happen('foeshot', { x: f.x, y: f.y, type: f.def.type }); }
      else if (act.kind === 'lob') { this.mark(f, me.x, me.y, 1.25, 1, { left: 2.5, every: 0.5, after: 0.25, lob: { x: f.x, y: f.y } }); this.happen('foeshot', { x: f.x, y: f.y, type: 'poison' }); }
      else if (act.kind === 'call') { this.callUp(f, f.def.calls, 2); this.mark(f, me.x, me.y, 1.1, 1, { lob: { x: f.x, y: f.y } }); }
      else if (act.kind === 'burst') { this.happen('blast', { x: f.x, y: f.y, r: 1.7, look: 'gas' }); f.burstAt = true; f.dead = true; this.happen('slain', { foe: f, x: f.x, y: f.y }); this.learnFrom(foeXp(f.level) * 0.3); return; }
    }
    if (act.kind === 'run' && act.t >= act.at) {
      const v = 9 * dt;
      const gone = this.shift(f, Math.cos(act.a) * v, Math.sin(act.a) * v);
      if (!act.hit && between(f, me) < f.r + me.r + 0.15) { act.hit = true; this.strikeAt(me, f.hurt * 1.3, undefined, f); }
      if (!gone) act.t = act.dur;
    }
    if (act.t >= act.dur) f.act = null;
  }
  bossMoves(f, dt, d) {
    const { me } = this, { def } = f;
    if (d > 15 && !this.sight(f, me)) { f.life = Math.min(f.max, f.life + f.max * 0.05 * dt); }
    if (!f.angry && f.life < f.max / 2) {
      f.angry = true;
      this.happen('angry', { foe: f });
      if (def.calls) this.callUp(f, def.calls, 3);
      // The Ringer shows you what a lookalike can do.
      if (f.id === 'ringer') { this.hop(f, me, 4); f.cool = 0.8; return; }
    }
    if (f.cool > 0 || !this.sight(f, me)) {
      if (this.near(f)) { f.face = angleTo(f, me); if (f.cool > 0.5 && f.bit !== f.move) { f.bit = f.move; f.act = { kind: 'bite', t: 0, at: 0.35, dur: 0.6 }; } } else this.walk(f, dt);
      return;
    }
    const kind = def.moves[f.move++ % def.moves.length], haste = f.angry ? 0.72 : 1, a = angleTo(f, me);
    f.cool = def.wait * haste;
    f.face = a;
    // Shots let go together share a `salvo`, and only one of them hurts. Standing close to a ring would mean several at once.
    const salvo = `${f.id} ${f.move}`;
    const act = (at, dur, go, pose = 'call') => { f.act = { kind: pose, t: 0, at, dur, go, sure: true, a }; };
    if (kind === 'slam') {
      if (d > 4) { f.cool = 0; f.move--; f.lost = (f.lost ?? 0) + dt; if (f.lost > 1.6) { f.lost = 0; f.move++; } this.walk(f, dt); return; }
      f.lost = 0;
      f.act = { kind: 'slam', t: 0, at: 0.95, dur: 1.35, sure: true };
      this.mark(f, f.x + Math.cos(a) * 1.5, f.y + Math.sin(a) * 1.5, 2.3, 0.95, { hurt: f.hurt * 1.6 });
    } else if (kind === 'charge') {
      f.act = { kind: 'run', t: 0, at: 0.6, dur: 0.6 + Math.min(1.1, (d + 2) / 9), a, sure: true };
    } else if (kind === 'call') act(0.6, 1, () => this.callUp(f, def.calls, f.angry ? 4 : 3));
    else if (kind === 'fan') act(0.55, 0.95, () => { const n = f.angry ? 9 : 7; for (let i = 0; i < n; i++) this.foeShot(f, angleTo(f, me) + (i - (n - 1) / 2) * 0.2, { speed: 5.5, part: 0.8, r: 0.2, salvo }); this.happen('foeshot', { x: f.x, y: f.y, type: def.type }); }, 'shoot');
    else if (kind === 'mirror') this.mirror(f, a, act, salvo);
    else if (kind === 'ring') act(0.8, 1.2, () => {
      // A toll of the bell: a ring of sound with gaps to stand in.
      const n = 30, gap = Math.floor(this.chance() * 10);
      for (let i = 0; i < n; i++) if ((i + gap) % 10 > 2) this.foeShot(f, (i / n) * TAU, { speed: 4, part: 0.9, r: 0.2, salvo });
      this.happen('toll', { x: f.x, y: f.y });
    });
    else if (kind === 'drift') act(0.5, 1.5, () => {
      // Ring after ring runs outwards. One way through, which bends.
      const gap = this.chance() * TAU, bend = this.chance() < 0.5 ? 0.3 : -0.3;
      for (let k = 0; k < 4; k++) {
        const far = 2 + k * 2, n = Math.round((TAU * far) / 2.1);
        for (let i = 0; i < n; i++) {
          const b = (i / n) * TAU, x = f.x + Math.cos(b) * far, y = f.y + Math.sin(b) * far;
          if (turnOf(b, gap + bend * k) > 1.9 / far && this.sight(f, { x, y })) this.mark(f, x, y, 1.15, 0.75 + k * (f.angry ? 0.24 : 0.32), { salvo: `${salvo} ${k}` });
        }
      }
    }, 'slam');
    else if (kind === 'cross') act(0.4, 1.1, () => {
      // Struck out: lines straight across the page, through where the hero stands.
      for (const off of f.angry ? [0, 3.4, -3.4] : [0]) for (let k = -4; k <= 4; k++) for (const flat of [true, false]) {
        const x = me.x + (flat ? k * 1.7 : off), y = me.y + (flat ? off : k * 1.7);
        if ((k || !off || flat) && this.sight(f, { x, y })) this.mark(f, x, y, 0.95, 0.9 + Math.abs(k) * 0.05, { salvo });
      }
    });
    else if (kind === 'hands') {
      // The hands of a clock sweep round. Walk with them, or stand close behind.
      act(0.4, 2.7, () => {
        const from = a + 1.1, way = this.chance() < 0.5 ? 0.24 : -0.24;
        for (let t = 0; t < 14; t++) this.later(t * 0.16, () => {
          if (f.dead) return;
          for (const hand of f.angry ? [0, Math.PI] : [0]) for (let k = 0; k < 4; k++) {
            const b = from + hand + t * way, x = f.x + Math.cos(b) * (1.7 + k * 1.6), y = f.y + Math.sin(b) * (1.7 + k * 1.6);
            if (this.sight(f, { x, y })) this.mark(f, x, y, 0.85, 0.6, { salvo: `${salvo} ${t >> 2}` });
          }
        });
      });
      f.cool += 1.2;
    } else if (kind === 'rain') act(0.4, 0.9, () => {
      for (let i = 0; i < (f.angry ? 9 : 6); i++) {
        const b = this.chance() * TAU, far = i ? 0.8 + this.chance() * 3.4 : 0;
        this.mark(f, me.x + Math.cos(b) * far, me.y + Math.sin(b) * far, 1.25, 0.9 + i * 0.12, { lob: { x: f.x, y: f.y } });
      }
    });
    else if (kind === 'lines') act(0.4, 1, () => {
      for (const side of f.angry ? [-0.7, 0, 0.7] : [-0.4, 0.4]) for (let k = 0; k < 8; k++) {
        const b = a + side * (1 - k * 0.04), x = f.x + Math.cos(b) * (1.4 + k * 1.2), y = f.y + Math.sin(b) * (1.4 + k * 1.2);
        if (this.sight(f, { x, y })) this.mark(f, x, y, 0.85, 0.7 + k * 0.07);
      }
    }, 'slam');
    else if (kind === 'pools') act(0.4, 0.9, () => {
      for (let i = 0; i < 4; i++) { const b = this.chance() * TAU, far = i * 1.3; this.mark(f, me.x + Math.cos(b) * far, me.y + Math.sin(b) * far, 1.4, 1, { left: 5, every: 0.5, after: 0.3, lob: { x: f.x, y: f.y } }); }
    });
  }

  // The Ringer fights with what the hero's own class can do.
  mirror(f, a, act, salvo) {
    const { me } = this, { cls } = this.hero;
    if (cls === 'reeve') {
      // Thump towards the hero, and Reap for whoever stands close.
      act(0.75, 1.3, () => this.happen('spin', { x: f.x, y: f.y, r: 2.7 }), 'slam');
      this.mark(f, f.x, f.y, 2.7, 0.75, { hurt: f.hurt * 1.05 });
      for (const side of f.angry ? [-0.5, 0, 0.5] : [0]) for (let k = 0; k < 6; k++) {
        const x = f.x + Math.cos(a + side) * (3 + k * 1.05), y = f.y + Math.sin(a + side) * (3 + k * 1.05);
        if (!this.sight(f, { x, y })) break;
        this.mark(f, x, y, 0.95, 0.85 + k * 0.08);
      }
    } else if (cls === 'poacher') {
      // Snares round the hero's feet, and arrows between them.
      const turn = this.chance() * TAU, n = f.angry ? 6 : 4;
      for (let i = 0; i < n; i++) this.mark(f, me.x + Math.cos(turn + (i / n) * TAU) * 2, me.y + Math.sin(turn + (i / n) * TAU) * 2, 1, 1.2, { lob: { x: f.x, y: f.y } });
      const loose = part => { if (f.dead) return; for (let i = -2; i <= 2; i++) this.foeShot(f, angleTo(f, me) + i * 0.16, { speed: 7.5, look: 'arrow', type: null, part: 0.7, salvo: salvo + part }); this.happen('loose', { x: f.x, y: f.y }); };
      act(0.55, 1.3, () => { loose('a'); this.later(0.45, () => loose('b')); }, 'shoot');
    } else {
      // Somewhere else, brambles where the hero stands, and fire.
      this.hop(f, me, 5);
      this.mark(f, me.x, me.y, f.angry ? 2.3 : 1.8, 0.95, { left: 4, every: 0.5, after: 0.3, type: 'poison', look: 'bramble', lob: { x: f.x, y: f.y } });
      act(0.6, 1.1, () => { for (const i of f.angry ? [-2, -1, 0, 1, 2] : [-1, 0, 1]) this.foeShot(f, angleTo(f, me) + i * 0.3, { speed: 5.5, look: 'fire', type: 'fire', part: 0.9, r: 0.24 }); this.happen('foeshot', { x: f.x, y: f.y, type: 'fire' }); }, 'cast');
    }
  }

  // ---- what flies and what lies ----
  moveShots(dt) {
    const { me, here } = this, g = here.map.grid;
    for (const b of [...here.shots]) {
      b.left -= dt;
      if (b.seek) {
        const f = this.nearest(b, 4.5, e => !b.past.includes(e) && this.sight(b, e)); // Not one behind a wall, or it would curve into the stone.
        if (f) { let t = ((angleTo(b, f) - b.a + Math.PI) % TAU + TAU) % TAU - Math.PI; t = Math.max(-b.seek * dt, Math.min(b.seek * dt, t)); b.a += t; }
      }
      b.x += Math.cos(b.a) * b.speed * dt;
      b.y += Math.sin(b.a) * b.speed * dt;
      if (g.at(b.x, b.y) === ROCK) { b.left = 0; if (b.blast) this.burst(b); this.happen('spent', { x: b.x, y: b.y, look: b.look }); continue; }
      if (b.foe) {
        if (!me.dead && between(b, me) < b.r + me.r && !(me.safe > 0)) { b.left = 0; if (!b.salvo || b.salvo !== me.salvo) this.harm(b.hurt, b.type, b.foe); me.salvo = b.salvo; this.happen('spent', { x: b.x, y: b.y, look: b.look }); }
        else if (this.mateUp && between(b, this.mate) < b.r + this.mate.r) { b.left = 0; if (!b.salvo || b.salvo !== this.mate.salvo) this.hurtMate(b.hurt, b.type); this.mate.salvo = b.salvo; this.happen('spent', { x: b.x, y: b.y, look: b.look }); }
        continue;
      }
      this.smash(b, 0.2);
      for (const f of here.foes) {
        if (f.dead || b.past.includes(f) || between(b, f) > b.r + f.r + 0.08) continue;
        b.past.push(f);
        if (b.blast) { b.left = 0; this.burst(b); break; }
        if (b.own) { this.nick(f, b.own, b.type); b.left = 0; break; }
        this.strike(f, b.mult, { type: b.type, push: 1.2, from: { x: b.x - Math.cos(b.a), y: b.y - Math.sin(b.a) }, stun: b.stun && this.chance() < b.stun ? 1 : 0 });
        if (b.jump) this.jump(f, b);
        if (!b.pierce) { b.left = 0; break; }
        b.pierce--;
      }
      if (b.left <= 0 && b.blast && !b.burst) this.burst(b);
    }
    here.shots = here.shots.filter(b => b.left > 0);
  }
  jump(from, b) {
    let at = from;
    const past = [from];
    for (let i = 0; i < b.jump; i++) {
      const next = this.nearest(at, 2.8, e => !past.includes(e) && e.awake);
      if (!next) return;
      this.happen('bolt', { x: at.x, y: at.y, tx: next.x, ty: next.y });
      past.push(next);
      this.strike(next, b.mult * 0.55, { type: 'storm' });
      at = next;
    }
  }
  burst(b) {
    b.burst = true;
    const at = { x: b.x, y: b.y };
    const go = part => { this.around(at, b.blast, f => (b.own ? this.nick(f, b.own * part, b.type) : this.strike(f, b.mult * part, { type: b.type, push: 2, from: at }))); this.happen('blast', { ...at, r: b.blast, look: b.look }); };
    go(1);
    if (b.ground) this.zone(at.x, at.y, b.blast * 0.9, { left: 3, every: 0.5, mult: b.mult * 0.17, type: 'fire', look: 'fire' });
    if (b.again) this.later(0.45, () => go(0.7));
  }
  moveZones(dt) {
    const { me, here } = this;
    for (const z of [...here.zones]) {
      z.t += dt;
      if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; }
      if (z.drift) { const f = this.nearest(z, 6); if (f && between(z, f) > 0.2) { const a = angleTo(z, f); z.x += Math.cos(a) * z.drift * dt; z.y += Math.sin(a) * z.drift * dt; } }
      const hit = part => {
        if (z.foe) {
          // Those who come along do not step aside, so what is marked hurts them less.
          if (this.mateUp && between(z, this.mate) < z.r && !(z.salvo && z.salvo === this.mate.salvo)) { this.mate.salvo = z.salvo; this.hurtMate(z.hurt * part * 0.55, z.type); }
          if (!me.dead && between(z, me) < z.r + me.r * 0.5 && !(z.salvo && z.salvo === me.salvo)) { if (z.salvo && !(me.safe > 0)) me.salvo = z.salvo; this.harm(z.hurt * part, z.type, z.foe, z.fuse <= 0 && z.t > z.warn + 0.05); }
          return;
        }
        this.around(z, z.r, f => {
          if (z.group) { if (f.group === z.group) return; f.group = z.group; }
          this.strike(f, z.mult * part, { type: z.type, stun: z.stun, slow: z.slow, plain: !!z.left });
          if (z.leech) this.heal(this.s.maxLife * 0.006);
        });
      };
      if (z.fuse > 0) {
        // A blow that is on its way stops if its owner dies, unless it has left their hands.
        if (z.foe?.dead && !z.lob && !z.stays && !z.left) { z.over = true; continue; }
        if ((z.fuse -= dt) > 0) continue;
        z.fuse = 0;
        z.next = z.every;
        if (z.warn && !(z.foe && z.look === 'fire' && z.left && !z.lob)) { hit(1); this.happen('blast', { x: z.x, y: z.y, r: z.r, look: z.look }); }
        if (!z.left) z.over = true;
        continue;
      }
      z.left -= dt;
      if ((z.next -= dt) <= 0) { z.next += z.every; hit(z.foe ? z.after ?? 1 : 1); }
      if (z.left <= 0) z.over = true;
    }
    here.zones = here.zones.filter(z => !z.over);
  }
  moveDrops(dt) {
    const { me, here } = this;
    for (const d of here.drops) {
      d.t += dt;
      if (d.item || d.t < 0.4) continue;
      const far = between(d, me);
      if (d.orb && me.life >= this.s.maxLife * 0.98) continue;
      const pull = this.mateUp?.id === 'cat' && far > PULL && far < 8 && this.sight(d, me) ? 8 : PULL;
      if (far < pull) { const a = angleTo(d, me); d.x += Math.cos(a) * 9 * dt; d.y += Math.sin(a) * 9 * dt; }
      if (far > 0.45) continue;
      d.gone = true;
      if (d.gold) { this.hero.gold += d.gold; if (this.s.legends.magpie) me.rush = 6; this.happen('gold', { n: d.gold }); }
      if (d.orb) { this.heal(this.s.maxLife * 0.2); this.happen('orb'); }
    }
    here.drops = here.drops.filter(d => !d.gone);
  }
}
