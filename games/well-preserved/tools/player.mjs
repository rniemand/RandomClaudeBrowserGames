// A simulated player for balance.mjs: builds farms, belts, pans and towers, lights the way to the nest and attacks it.
import { loadRules } from '../../../shared/tools/rules.mjs';

export const R = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js');
const { Sim, THINGS, ITEMS, PESTS, dice, hash, DAY, NIGHT } = R;

// every: seconds between looks. safe: how much more defence than needed they want. choosy: how well they pick spots.
// sit: they never attack. raw, plain: they never build pans or blenders.
export const PLAYERS = {
  dabbler: { every: 24, safe: 0.9, choosy: 0.35, acts: 3 },
  casual: { every: 14, safe: 0.75, choosy: 0.7, acts: 5 },
  keen: { every: 6, safe: 0.6, choosy: 1, acts: 9 },
  rawOnly: { every: 6, safe: 0.6, choosy: 1, acts: 9, raw: true },
  noBlends: { every: 6, safe: 0.6, choosy: 1, acts: 9, plain: true },
  sitter: { every: 6, safe: 0.6, choosy: 1, acts: 9, sit: true },
  slingers: { every: 6, safe: 0.6, choosy: 1, acts: 9, only: ['slinger'] },
  sleeper: { every: 1e9, safe: 0, choosy: 1, acts: 0 },
};

export class Player {
  constructor(sim, name) {
    Object.assign(this, { sim, name, ...PLAYERS[name], wait: 0 });
    this.chance = dice(hash(`${name} ${sim.seed}`));
  }
  xy(i) { return [i % this.sim.w, Math.floor(i / this.sim.w)]; }
  far(i, j) { const [a, b] = this.xy(i), [c, d] = this.xy(j); return Math.hypot(a - c, b - d); }

  // Where goods flow: for each belt cell, how much of each item a second.
  flow() {
    const s = this.sim, on = new Map();
    const send = (i, d, k, n, steps) => {
      if (i < 0 || n < 0.01 || steps > 90) return;
      const b = s.at[i];
      if (b) {
        if (b.k === 'pan' || b.k === 'blender') { const got = into.get(b) ?? {}; got[k] = (got[k] ?? 0) + n; into.set(b, got); }
        return;
      }
      const lane = s.laneFor(i, d);
      if (!lane) return;
      const here = on.get(i) ?? {};
      here[k] = (here[k] ?? 0) + n;
      on.set(i, here);
      for (const o of lane.outs) send(s.next(i, o), o, k, n / lane.outs.length, steps + 1);
    };
    let into = new Map();
    const put = (b, k, n) => { for (const t of b.to) send(t.i, t.d, k, n / b.to.length, 0); };
    for (const b of s.things) if (b.k === 'picker') put(b, b.fruit, 1 / s.making(b));
    for (let round = 0; round < 4 && into.size; round++) {
      const now = into;
      into = new Map();
      for (const [b, got] of now) {
        const work = 1 / s.making(b), all = Object.values(got).reduce((a, n) => a + n, 0);
        if (b.k === 'pan') {
          const raw = Object.keys(got).filter(k => ITEMS[k].step === 0), sum = raw.reduce((a, k) => a + got[k], 0);
          b.busy = sum / (2 * work);
          const part = Math.min(1, b.busy ? 1 / b.busy : 1);
          for (const k in got) put(b, ITEMS[k].step ? k : k.toUpperCase(), ITEMS[k].step ? got[k] : (got[k] * part) / 2);
        } else {
          const jams = Object.keys(got).filter(k => ITEMS[k].step === 1).sort((p, q) => got[q] - got[p]);
          b.busy = all / (2 * work);
          if (jams.length > 1) {
            const n = Math.min(got[jams[1]], work);
            put(b, R.blendOf(jams[0], jams[1]), n);
            got[jams[0]] -= n;
            got[jams[1]] -= n;
          }
          for (const k in got) put(b, k, got[k]);
        }
      }
    }
    return on;
  }
  value(goods) {
    let n = 0;
    for (const k in goods) n += goods[k] * ITEMS[k].power * ITEMS[k].shots;
    return n;
  }
  roadIn(i, range) {
    const [x, y] = this.xy(i);
    let n = 0;
    for (const road of this.sim.roads) for (const [a, b] of road) if (!this.sim.hidden[a + b * this.sim.w] && Math.hypot(a - x, b - y) <= range) n++;
    return n;
  }

  // ---- farms ----
  // The nearest bush without a picker gets one, joined to a belt or the stall.
  farm() {
    const s = this.sim, home = s.home.x + s.home.y * s.w;
    const jammed = this.on.size > 4;
    let list = [];
    for (let i = 0; i < s.size; i++) if (s.bush[i] && !s.refuse('picker', i)) list.push(i);
    if (!list.length) return false;
    // Another kind of fruit is worth a longer way once there are pans.
    const have = new Set(s.things.filter(b => b.k === 'picker').map(b => b.fruit));
    const near = i => this.far(i, home) - (jammed && !have.has(s.bush[i]) ? 6 : 0) - (this.beside(i) ? 3 : 0);
    list = list.sort((a, b) => near(a) - near(b)).slice(0, 3);
    const i = this.chance.fraction() < this.choosy ? list[0] : this.chance.pick(list);
    if (this.beside(i)) return !!s.place('picker', i);
    const targets = [...s.square(s.home)];
    for (let j = 0; j < s.size; j++) if (s.belts[j]?.length === 1 && this.far(i, j) < 7) targets.push(j);
    const best = this.cheapest([i], targets, n => (this.nearRoad(n) ? -4 : 0) + (s.bush[n] ? 25 : 0));
    if (!best || s.coins < s.cost('picker') + best.length) return false;
    if (!s.place('picker', i)) return false;
    return s.lay([i, ...best]);
  }
  free() {
    for (let i = 0; i < this.sim.size; i++) if (this.sim.bush[i] && !this.sim.refuse('picker', i) && this.beside(i)) return i;
    return -1;
  }
  beside(i) {
    if (i < 0) return false;
    for (let d = 0; d < 4; d++) { const n = this.sim.next(i, d); if (n >= 0 && this.sim.laneFor(n, d)) return true; }
    return false;
  }
  nearRoad(i) {
    this.near ??= this.sim.ground.map((_, j) => this.sim.roads.some(r => r.some(([x, y]) => this.far(j, x + y * this.sim.w) <= 2.3)));
    return this.near[i] && this.sim.ground[i] !== 'road';
  }
  cheapest(trail, targets, weight) {
    let best = null;
    for (const t of targets.sort((a, b) => this.far(a, trail[0]) - this.far(b, trail[0])).slice(0, 9)) {
      const way = this.sim.route(trail, t, weight);
      if (!way) continue;
      const full = [...trail, ...way];
      if (this.sim.quote(full).why) continue;
      if (!best || way.length < best.length) best = way;
    }
    return best;
  }
  pan() {
    const s = this.sim;
    let best = null, most = 0.6;
    for (const [i, goods] of this.on) {
      if (s.refuse('pan', i) || !s.belts[i] || s.belts[i][0].outs.length > 1) continue;
      let raw = 0;
      for (const k in goods) if (!ITEMS[k].step) raw += goods[k];
      // As far up the line as all the fruit is on it, so towers after it get jam.
      const score = Math.min(raw, 1.3) - this.far(i, s.home.x + s.home.y * s.w) * -0.02;
      if (raw > 0.6 && score > most) { most = score; best = i; }
    }
    return best !== null && !!s.place('pan', best);
  }
  blender() {
    const s = this.sim;
    let best = null, most = 0.12;
    for (const [i, goods] of this.on) {
      if (s.refuse('blender', i) || !s.belts[i] || s.belts[i][0].outs.length > 1) continue;
      const jams = Object.keys(goods).filter(k => ITEMS[k].step === 1).map(k => goods[k]).sort((a, b) => b - a);
      const score = (jams[1] ?? 0) + this.far(i, s.home.x + s.home.y * s.w) * 0.01;
      if (jams[1] > 0.12 && score > most) { most = score; best = i; }
    }
    return best !== null && !!s.place('blender', best);
  }

  // ---- defence ----
  strength() {
    const s = this.sim;
    let sum = 0, food = 0;
    for (const goods of this.on.values()) food = Math.max(food, this.value(goods));
    for (const b of s.things) {
      if (!THINGS[b.k].tower) continue;
      let item = 'r';
      for (const { i } of b.beside) for (const k in this.on.get(i) ?? {}) if (ITEMS[k].step > ITEMS[item].step) item = k;
      sum += s.power(b, item) * s.rate(b) * (THINGS[b.k].splash || THINGS[b.k].all ? 1.7 : 1) * this.roadIn(b.x + b.y * s.w, s.range(b)) / 0.75;
    }
    return sum * 0.62;
  }
  threat(night) {
    let sum = 0;
    for (const { k, n } of this.sim.wave(night)) sum += n * this.sim.hpOf(k, night) * (PESTS[k].armour ? 1.5 : 1) * (k === 'earwig' ? 1.5 : 1);
    return sum / Math.max(1, this.sim.roads.length * 0.6);
  }
  towerFor(night) {
    const s = this.sim, can = (this.only ?? ['slinger', 'ladle', 'sprinkler']).filter(k => s.garden.can.includes(k));
    const wave = s.wave(night), flies = wave.some(g => PESTS[g.k].fly) || s.garden.pests.wasp <= night + 1;
    const count = k => s.things.filter(b => b.k === k).length;
    if (count('slinger') < 2 + (flies ? count('ladle') : count('ladle') * 0.5) || !can.includes('ladle')) return 'slinger';
    if (can.includes('sprinkler') && count('sprinkler') < count('ladle') * 0.6) return 'sprinkler';
    return 'ladle';
  }
  tower(only = null) {
    const s = this.sim, kind = this.towerFor(s.night + (s.dark ? 1 : 0));
    const range = THINGS[kind].range, spots = [];
    for (let i = 0; i < s.size; i++) {
      if (s.refuse(kind, i) || s.bush[i] || (only && !only(i))) continue;
      let goods = 0;
      for (let d = 0; d < 4; d++) { const n = s.next(i, d); if (n >= 0 && this.on.has(n)) goods = Math.max(goods, this.value(this.on.get(n))); }
      if (goods < 3) continue;
      let road = this.roadIn(i, range);
      if (road < 3) continue;
      for (const b of s.things) if (THINGS[b.k].tower && this.far(i, b.x + b.y * s.w) < 2) road *= 0.93;
      if (s.roads.length > 1) road *= this.uncovered(i, range);
      spots.push([road + Math.min(goods, 40) * 0.08, i]);
    }
    if (!spots.length) return false;
    spots.sort((a, b) => b[0] - a[0]);
    const pick = this.chance.fraction() < this.choosy ? spots[0] : this.chance.pick(spots.slice(0, 12));
    return !!s.place(kind, pick[1]);
  }
  // Prefers the road with fewer towers.
  uncovered(i, range) {
    const s = this.sim, [x, y] = this.xy(i);
    const guards = s.roads.map(road => s.things.filter(b => THINGS[b.k].tower && road.some(([a, c]) => Math.hypot(a - b.x, c - b.y) <= s.range(b))).length);
    const mine = s.roads.map(road => road.filter(([a, c]) => Math.hypot(a - x, c - y) <= range).length);
    const least = Math.min(...guards);
    return mine.some((n, r) => n > 2 && guards[r] === least) ? 1.8 : 0.6;
  }
  // Leads a belt to a road that will be used and has no towers.
  guard(night) {
    const s = this.sim;
    for (const r of s.roadsOn(night + 1)) {
      const road = s.roads[r], n = s.things.filter(b => THINGS[b.k].tower && road.filter(([a, c]) => Math.hypot(a - b.x, c - b.y) <= s.range(b)).length > 2).length;
      if (n > 1) continue;
      const low = i => { const [x, y] = this.xy(i); return Math.min(...road.map(([a, c]) => (s.hidden[a + c * s.w] ? 99 : Math.hypot(a - x, c - y)))); };
      if (s.coins < s.cost('slinger') + 12) return false;
      if (this.tower(i => low(i) < 2.4)) return true;
      const seen = `${r} ${s.night}`;
      if (this.tried === seen) continue;
      this.tried = seen;
      if (this.branch(i => (low(i) <= 2.3 && low(i) > 1 ? 1 : 99), 5)) return true;
    }
    return false;
  }
  // When no spot beside a belt sees the road, a branch goes towards it.
  branch(goal, reach) {
    const s = this.sim;
    // After a failure it takes a different layout or a while before trying again.
    const now = `${s.layout} ${reach}`;
    if (this.failed === now) return false;
    this.failed = now;
    const starts = [...this.on.entries()].filter(([i, g]) => s.belts[i].length === 1 && this.value(g) > 3).map(([i]) => i);
    if (!starts.length) return false;
    const ends = [];
    for (let i = 0; i < s.size; i++) if (s.open(i) && !s.belts[i] && s.ground[i] !== 'road' && !s.bush[i] && goal(i) <= reach) ends.push(i);
    if (!ends.length) return false;
    const pairs = [];
    for (const a of starts) for (const b of ends) pairs.push([this.far(a, b) + goal(b) * 0.3, a, b]);
    pairs.sort((p, q) => p[0] - q[0]);
    const tries = new Map();
    for (const [, a, b] of pairs) {
      if (tries.size > 45) break;
      const n = tries.get(a) ?? 0;
      if (n > 0) continue;
      tries.set(a, n + 1);
      const way = s.route([a], b, n => (s.bush[n] ? 25 : 0));
      if (!way || way.length < 1) continue;
      if (s.coins < way.length + 20) return false;
      if (s.lay([a, ...way])) { this.failed = null; return true; }
    }
    return false;
  }

  // ---- the attack ----
  nest() { return this.sim.hives.filter(h => h.hp > 0).sort((a, b) => this.nestFar(a) - this.nestFar(b))[0]; }
  nestFar(h) { return this.far(h.x + h.y * this.sim.w, this.sim.home.x + this.sim.home.y * this.sim.w); }
  lantern() {
    const s = this.sim, nest = this.nest();
    // Without a free bush in sight, the next patch is worth more than the nest.
    let goal = nest && s.hidden[nest.x + nest.y * s.w] ? nest.x + nest.y * s.w : -1;
    if (!s.bush.some((b, i) => b && !s.refuse('picker', i))) {
      const home = s.home.x + s.home.y * s.w, more = s.bush.map((b, i) => (b && s.hidden[i] ? i : -1)).filter(i => i >= 0).sort((a, b) => this.far(a, home) - this.far(b, home));
      if (more.length) goal = more[0];
    }
    if (goal < 0) return false;
    let best = null, least = 1e9;
    for (let i = 0; i < s.size; i++) {
      if (s.refuse('lantern', i) || s.bush[i]) continue;
      const d = this.far(i, goal) + (this.nearRoad(i) ? 0.6 : 0);
      if (d < least) { least = d; best = i; }
    }
    return best !== null && !!s.place('lantern', best);
  }
  attack() {
    const s = this.sim, nest = this.nest();
    if (!nest || s.hidden[nest.x + nest.y * s.w]) return false;
    const near = i => { const [x, y] = this.xy(i); return Math.hypot(x - nest.x - 0.5, y - nest.y - 0.5); };
    const can = (this.only ?? ['ladle', 'slinger']).filter(k => s.garden.can.includes(k));
    // The queen flies in some gardens.
    const here = k => s.things.filter(b => b.k === k && near(b.x + b.y * s.w) <= s.range(b) + 0.7).length;
    const kind = can.length > 1 && here('ladle') > here('slinger') ? 'slinger' : can[0];
    const reach = THINGS[kind].range + 0.6;
    let best = null, most = 0;
    for (let i = 0; i < s.size; i++) {
      if (near(i) > reach || s.at[i] || s.belts[i] || s.solid(i) || s.ground[i] === 'road' || s.hidden[i]) continue;
      let goods = 0;
      for (let d = 0; d < 4; d++) { const n = s.next(i, d); if (n >= 0 && this.on.has(n)) goods = Math.max(goods, this.value(this.on.get(n))); }
      if (goods > 2 && goods + near(i) > most) { most = goods + near(i); best = i; }
    }
    if (best !== null) return !!s.place(kind, best);
    return this.branch(near, 4);
  }

  improve() {
    const s = this.sim, busy = s.things.filter(b => (b.k === 'pan' || b.k === 'blender') && b.busy > 1.1);
    const towers = s.things.filter(b => THINGS[b.k].tower), list = busy.length ? busy : towers;
    const b = list.filter(b => s.upCost(b) !== null).sort((a, b) => a.level - b.level || s.upCost(a) - s.upCost(b))[0];
    return !!b && s.coins >= s.upCost(b) && s.upgrade(b);
  }

  // One thing to do, most pressing first. False when there is nothing more to do now.
  act() {
    const s = this.sim;
    this.on = this.flow();
    const pickers = s.things.filter(b => b.k === 'picker').length, night = s.night + (s.dark ? 1 : 0);
    const towers = s.things.filter(b => THINGS[b.k].tower).length;
    const pans = s.things.filter(b => b.k === 'pan').length;
    if (pickers < 3) return this.farm();
    // Early on, a farm is worth more than a perfect defence.
    if (towers > 0 && pickers < 5 && this.beside(this.free()) && this.farm()) return true;
    if (towers > 1 && !pans && !this.raw) {
      if (this.pan()) return true;
      if (s.coins < s.cost('pan') + 5 && s.night < 3) return false;
    }
    if (towers > 2 && pickers < 4 + s.night && this.chance.upTo(2) && (this.farm() || this.lantern())) return true;
    const need = this.threat(night) * this.safe, have = this.strength();
    if (towers < 1 || have < need) {
      if (this.tower()) return true;
      if (towers >= 3 && this.improve()) return true;
      if (s.coins >= s.cost('slinger') + 25 && this.branch(i => (this.nearRoad(i) ? 1 : 99), 5)) return true;
      if (s.coins < 220) return false;
    }
    if (s.roads.length > 1 && towers > 1 && this.guard(night)) return true;
    if (!this.raw && this.pan()) return true;
    if (!this.raw && !this.plain && s.garden.can.includes('blender') && s.coins > s.cost('blender') + 20 && this.blender()) return true;
    if (pickers < (this.raw ? 14 : pans * 4 + 4) && this.farm()) return true;
    if (this.sit) return this.improve() || this.tower();
    // Look for the nest once the farm stands, and go for it with a cushion of coins.
    if (s.coins > s.cost('lantern') + 30 && this.lantern()) return true;
    if (s.coins > 110 && (have > need || s.coins > 400) && this.attack()) return true;
    if (s.coins > 170) return this.improve() || this.tower() || this.farm() || (s.coins > 400 && this.branch(i => (this.nearRoad(i) ? 1 : 99), 5));
    return false;
  }
  step(dt) {
    const s = this.sim;
    if (s.offer) {
      const good = ['market', 'boil', 'fingers', 'heavy', 'arm', 'measure', 'purist', 'showoff', 'grudge', 'hot', 'fizz', 'pockets', 'sticky'];
      const rank = id => { const n = good.indexOf(id); return n < 0 ? 99 : n; };
      s.choose(this.chance.fraction() < this.choosy ? [...s.offer].sort((a, b) => rank(a) - rank(b))[0] : this.chance.pick(s.offer));
    }
    if ((this.wait -= dt) > 0) return;
    this.wait = this.every;
    for (let n = 0; n < this.acts && this.act(); n++);
  }
}

// Plays one season and tells how it went.
export function play({ player, garden, seed, spice = 0, nights = 18, watch = null }) {
  const sim = new Sim({ garden, seed, spice });
  const p = new Player(sim, player), dt = 1 / 30, log = [];
  let night = 1, most = { pests: 0, items: 0 };
  while (!sim.over && sim.night <= nights) {
    p.step(dt);
    sim.step(dt);
    if (watch) for (const e of sim.events) watch(e, sim);
    sim.events.length = 0;
    if (!Number.isFinite(sim.coins) || sim.coins < -0.01) throw new Error(`Bad coins ${sim.coins}`);
    most.pests = Math.max(most.pests, sim.pests.length);
    if (sim.night !== night) {
      night = sim.night;
      const n = k => sim.things.filter(b => b.k === k).length;
      most.items = Math.max(most.items, sim.lanes.reduce((a, [, l]) => a + l.items.length, 0));
      log.push(`n${night} coins ${Math.round(sim.coins)} shelf ${sim.shelf} pick ${n('picker')} pan ${n('pan')} bl ${n('blender')} sl ${n('slinger')} la ${n('ladle')} sp ${n('sprinkler')} lan ${n('lantern')} earned ${Math.round(sim.tally.earned)} nests ${sim.hives.map(h => Math.round(h.hp))}`);
    }
  }
  return { player, garden, seed, spice, over: sim.over ?? 'long', night: sim.night, shelf: sim.shelf, ribbons: sim.ribbons, minutes: ((sim.night - 1) * (DAY + NIGHT) + sim.time) / 60, earned: Math.round(sim.tally.earned), log, most };
}
