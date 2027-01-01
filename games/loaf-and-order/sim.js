// The rules of Loaf and Order. No page, drawing or sound. Needs shared/random.js and data.js.
//
// Tray     the shape of a tin worked out: its rim, where buns can walk and which way is out
// Bakery   a player: coins, recipes, finds, medals. save() gives plain data, new Bakery(data) checks every value
// Shift    one round in a tin: step(dt), place(), poke(), use(). What happened is pushed to shift.events
//
// Positions are metres: x to the right, z down the screen. The rim is at height 0 and the floor at -DEPTH.

const STAGES = 5, LAST_STAGE = TINS.length * STAGES - 1;
const GROW = { hp: 1.42, bend: 1.0025, pay: 1.235, crowd: 1.105 };      // how much each stage adds. `bend` makes later stages add more
const healthAt = at => FIRST.hp * GROW.hp ** at * GROW.bend ** (at * at);
const FIRST = { crowd: 60, seconds: 32, hp: 0.42, pay: 0.6 };
const ROOM = 1400;                                     // buns in the tin at once. More wait below
const DEPTH = 2.6, BOARD = { length: 4.4, width: 3 };
const GAP = 1.65;                                      // metres between two tools
const CELL = 0.4, BIN = 0.8;
const LOSS_HELP = 0.91;                                // buns get softer after each lost try at a stage, up to 6 times
const RESTLESS = { from: 22, until: 50 };               // after so many seconds in the tin, cold and steam hold a bun back less and less
const TAU = Math.PI * 2;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// ---- the tin ----
class Tray {
  constructor(tin) {
    this.tin = tin;
    this.loops = this.trace(tin.shape).map(points => this.smooth(points)).filter(l => l.length > 8);
    this.boards = tin.boards.map(([x, z]) => {
      const p = this.nearest(x, z);
      return { x: p.x, z: p.z, nx: p.nx, nz: p.nz };
    });
    this.walk();
    this.spots = [];
    this.loops.forEach((loop, l) => loop.forEach((p, i) => {
      if (this.boards.every(b => len(p.x - b.x, p.z - b.z) > BOARD.width / 2 + 0.95)) this.spots.push({ id: l * 1000 + i, x: p.x + p.nx * 0.72, z: p.z + p.nz * 0.72, in: Math.atan2(-p.nx, -p.nz) });
    }));
    this.busy();
  }
  // Follows the line where the shape is 0, with the inside on its left.
  trace(shape) {
    const step = 0.25, W = Math.ceil((this.tin.w + 1.5) * 2 / step), H = Math.ceil((this.tin.h + 1.5) * 2 / step), X = i => i * step - W * step / 2, Z = j => j * step - H * step / 2;
    const f = [], at = (i, j) => f[j * (W + 1) + i];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) f.push(shape(X(i), Z(j)) || 1e-9);
    const next = new Map(), where = new Map();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], names = [`h${i},${j}`, `v${i + 1},${j}`, `h${i},${j + 1}`, `v${i},${j}`];
      const leaves = [], enters = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k], b = c[(k + 1) % 4], fa = at(...a), fb = at(...b);
        if (fa < 0 === fb < 0) continue;
        const t = fa / (fa - fb);
        where.set(names[k], [X(a[0]) + (X(b[0]) - X(a[0])) * t, Z(a[1]) + (Z(b[1]) - Z(a[1])) * t]);
        (fa < 0 ? leaves : enters).push(k);
      }
      for (const k of leaves) { const to = enters.reduce((m, e) => ((e - k + 4) % 4 < (m - k + 4) % 4 ? e : m), enters[0]); next.set(names[k], names[to]); }
    }
    const loops = [];
    while (next.size) {
      let key = next.keys().next().value;
      const loop = [];
      while (next.has(key)) { const to = next.get(key); next.delete(key); loop.push(where.get(key)); key = to; }
      loops.push(loop);
    }
    return loops.sort((a, b) => b.length - a.length);
  }
  // Even steps of about 0.3 m, rounded off, each with the direction away from the dough.
  smooth(points) {
    let total = 0;
    const along = points.map((p, i) => { const q = points[(i + 1) % points.length], at = total; total += len(q[0] - p[0], q[1] - p[1]); return at; });
    const n = Math.round(total / 0.3);
    let out = [], i = 0;
    for (let k = 0; k < n; k++) {
      const s = k / n * total;
      while (i < points.length - 1 && along[i + 1] <= s) i++;
      const p = points[i], q = points[(i + 1) % points.length], t = (s - along[i]) / (((along[i + 1] ?? total) - along[i]) || 1);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    for (let r = 0; r < 3; r++) out = out.map((p, k) => { const a = out[(k + n - 1) % n], b = out[(k + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    return out.map(([x, z], k) => { const a = out[(k + n - 2) % n], b = out[(k + 2) % n], l = len(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; });
  }
  nearest(x, z) {
    let best = null, d = Infinity;
    for (const loop of this.loops) for (const p of loop) { const e = len(p.x - x, p.z - z); if (e < d) { d = e; best = p; } }
    return best;
  }
  // Which cells can be walked on, how far each is from a board, and which way to go.
  walk() {
    const W = this.W = Math.ceil(this.tin.w * 2 / CELL) + 2, H = this.H = Math.ceil(this.tin.h * 2 / CELL) + 2, n = W * H;
    this.left = new Float32Array(n).fill(Infinity);
    this.fx = new Float32Array(n);
    this.fz = new Float32Array(n);
    this.open = new Uint8Array(n);
    const slow = new Float32Array(n), queue = [];
    for (let c = 0; c < n; c++) {
      const [x, z] = this.middle(c), f = this.tin.shape(x, z);
      if (f > -0.45) continue;
      let ok = true, foot = false;
      for (const b of this.boards) {
        const a = -((x - b.x) * b.nx + (z - b.z) * b.nz), s = Math.abs((x - b.x) * b.nz - (z - b.z) * b.nx);
        if (a < BOARD.length && s < BOARD.width / 2 + 0.2) ok = false;
        else if (a < BOARD.length + 0.6 && s < BOARD.width / 2 - 0.15) foot = true;
      }
      if (!ok) continue;
      this.open[c] = 1;
      slow[c] = f > -1.1 ? 1.9 : 1;
      if (foot) { this.left[c] = 0; queue.push(c); }
    }
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q];
      this.around(c, (d, l) => { const v = this.left[c] + l * slow[d]; if (v < this.left[d] - 1e-4) { this.left[d] = v; queue.push(d); } });
    }
    for (let c = 0; c < n; c++) {
      if (!this.open[c]) continue;
      // A pocket beside a board that leads nowhere is no floor.
      if (this.left[c] === Infinity) { this.open[c] = 0; continue; }
      // The steepest way down, softened by its neighbours only: where two ways part, the middle of both leads nowhere.
      let x = 0, z = 0, most = 0, ux = 0, uz = 0;
      const ways = [];
      this.around(c, (d, l, dx, dz) => { const g = (this.left[c] - this.left[d]) / l, k = CELL / l; if (g > 0) ways.push([g, dx * k, dz * k]); if (g > most) { most = g; ux = dx * k; uz = dz * k; } });
      for (const [g, dx, dz] of ways) if (dx * ux + dz * uz > 0.6) { x += dx * g; z += dz * g; }
      const [mx, mz] = this.middle(c);
      if (this.left[c] === 0) { const b = this.boardNear(mx, mz); x = b.nx; z = b.nz; }
      const l = len(x, z) || 1;
      this.fx[c] = x / l;
      this.fz[c] = z / l;
    }
  }
  around(c, each) {
    const { W } = this, i = c % W;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz || i + dx < 0 || i + dx >= W) continue;
      const d = c + dx + dz * W;
      if (!this.open[d] || (dx && dz && (!this.open[c + dx] || !this.open[c + dz * W]))) continue;
      each(d, dx && dz ? CELL * 1.4142 : CELL, dx, dz);
    }
  }
  middle(c) { return [(c % this.W + 0.5 - this.W / 2) * CELL, (Math.floor(c / this.W) + 0.5 - this.H / 2) * CELL]; }
  cell(x, z) {
    const i = Math.floor(x / CELL + this.W / 2), j = Math.floor(z / CELL + this.H / 2);
    return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i;
  }
  isOpen(x, z) { const c = this.cell(x, z); return c >= 0 && this.open[c] === 1; }
  boardNear(x, z) { return this.boards.reduce((m, b) => (len(x - b.x, z - b.z) < len(x - m.x, z - m.z) ? b : m)); }
  // Where the crowd will walk, so that "Set up for me" puts tools where they reach most of it.
  busy() {
    this.path = [];
    for (const [bx, bz] of this.tin.bubbles) for (let k = 0; k < 8; k++) {
      let x = bx + Math.cos(k / 8 * TAU) * 0.8, z = bz + Math.sin(k / 8 * TAU) * 0.8;
      for (let i = 0; i < 400; i++) {
        const c = this.cell(x, z);
        if (c < 0 || !this.open[c] || this.left[c] === 0) break;
        if (i % 2 === 0) this.path.push([x, z]);
        x += this.fx[c] * 0.25;
        z += this.fz[c] * 0.25;
      }
    }
    for (const b of this.boards) for (let k = 0; k < 10; k++) this.path.push([b.x - b.nx * k * 0.42, b.z - b.nz * k * 0.42]);
  }
}
const trays = [];
const trayOf = i => (trays[i] ??= new Tray(TINS[i]));

// ---- a player ----
const whole = (v, low, high, or) => (Number.isFinite(v) ? clamp(Math.floor(v), low, high) : or);
class Bakery {
  constructor(data = {}) {
    if (!data || typeof data !== 'object') data = {};
    const s = data.stats && typeof data.stats === 'object' ? data.stats : {}, list = v => (Array.isArray(v) ? v : []), map = v => (v && typeof v === 'object' ? v : {});
    this.coins = whole(data.coins, 0, 1e15, 0);
    this.mood = Object.hasOwn(MOODS, data.mood) ? data.mood : 'usual';
    this.stages = Array.from({ length: LAST_STAGE + 1 }, (_, i) => whole(list(data.stages)[i], 0, 2, 0));     // 0 not done, 1 done, 2 without a bun lost
    for (let i = 1, gap = !this.stages[0]; i <= LAST_STAGE; i++) { if (gap) this.stages[i] = 0; else gap = !this.stages[i]; }
    this.losses = this.stages.map((done, i) => (done ? 0 : whole(list(data.losses)[i], 0, 99, 0)));
    this.overtime = TINS.map((_, i) => whole(list(data.overtime)[i], 0, 1e6, 0));
    this.recipes = { toaster: 1 };
    // Only what can be reached counts, so go round until nothing is added.
    for (let more = true; more;) {
      more = false;
      for (const [id, r] of Object.entries(RECIPES)) {
        const n = whole(map(data.recipes)[id], 0, r.max, 0);
        if (n && !this.recipes[id] && this.recipes[r.from]) { this.recipes[id] = n; more = true; }
      }
    }
    this.finds = FINDS.map(f => f.id).filter(id => list(data.finds).includes(id));
    this.medals = MEDALS.map(m => m.id).filter(id => list(data.medals).includes(id));
    this.masters = {};
    for (const id in MASTERS) { const m = map(data.masters)[id]; if (MASTERS[id].some(k => k.id === m) && this.starsLeft >= MASTER_COST) this.masters[id] = m; }
    this.layouts = TINS.map((_, i) => list(list(data.layouts)[i]).filter(l => Array.isArray(l) && Object.hasOwn(TOOLS, l[0]) && Number.isInteger(l[1])).slice(0, 60).map(l => [l[0], l[1]]));
    this.stats = { baked: whole(s.baked, 0, 1e12, 0), poked: whole(s.poked, 0, 1e12, 0), gold: whole(s.gold, 0, 1e12, 0), burst: whole(s.burst, 0, 1e5, 0), earned: whole(s.earned, 0, 1e18, 0), time: whole(s.time, 0, 1e9, 0), shifts: whole(s.shifts, 0, 1e9, 0), bosses: TINS.map((_, i) => i).filter(i => list(s.bosses).includes(i)) };
    this.stage = whole(data.stage, 0, this.open, this.open);
    this.sum();
  }
  save() {
    const { coins, mood, stages, losses, overtime, recipes, finds, medals, masters, layouts, stats, stage } = this;
    return { version: 1, coins, mood, stages, losses, overtime, recipes, finds, medals, masters, layouts, stats: { ...stats, time: Math.floor(stats.time) }, stage };
  }
  // The furthest stage that can be played.
  get open() { const i = this.stages.indexOf(0); return i < 0 ? LAST_STAGE : i; }
  get finished() { return this.stages[LAST_STAGE] > 0; }
  get starsEver() { return this.stages.reduce((a, b) => a + b, 0) + this.medals.length; }
  get starsLeft() { return this.starsEver - MASTER_COST * Object.keys(this.masters).length; }
  overtimeOpen(tin) { return this.stages[tin * STAGES + STAGES - 1] > 0; }

  cost(id) { const r = RECIPES[id], n = this.recipes[id] ?? 0; return n >= r.max ? Infinity : Math.round(r.cost * (r.grow ?? 1) ** n); }
  // 'own', 'open' (can be bought), 'near' (the one before it is still missing) or 'hidden'
  seen(id) { const r = RECIPES[id]; return this.recipes[id] ? 'own' : this.recipes[r.from] ? 'open' : this.recipes[RECIPES[r.from].from] ? 'near' : 'hidden'; }
  canBuy(id) { return ['own', 'open'].includes(this.seen(id)) && this.cost(id) <= this.coins; }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.coins -= this.cost(id);
    this.recipes[id] = (this.recipes[id] ?? 0) + 1;
    this.sum();
    return true;
  }
  master(tool, id) {
    if (!MASTERS[tool]?.some(m => m.id === id) || !this.sums.tools[tool].n || (!this.masters[tool] && this.starsLeft < MASTER_COST)) return false;
    this.masters[tool] = id;
    this.sum();
    return true;
  }
  // Everything bought and found, added up.
  sum() {
    const s = this.sums = {
      dmg: 1, rate: 1, range: 1, coin: 1, crowd: 1, gold: 0.003, goldBy: 20, luck: 1, finish: 0.2, counts: 1, order: 20, guard: 0, mend: 0, climb: 1, crit: 0, critBy: 2, boss: 1,
      poke: 1, pokeR: 1.25, pokeEvery: 0.42, flour: 1, bigpin: 1, rush: 7, glaze: 8, waits: {}, tools: {}, specials: [],
    };
    for (const id in SPECIALS) s.waits[id] = SPECIALS[id].wait;
    for (const id in TOOLS) s.tools[id] = { ...TOOLS[id], n: id === 'toaster' ? 2 : 0, shots: 1 };
    for (const id in this.recipes) {
      const r = RECIPES[id], n = this.recipes[id];
      if (r.count) s.tools[r.count].n += n;
      if (r.special) s.specials.push(r.special);
      r.give?.(s, n);
    }
    for (const f of FINDS) if (this.finds.includes(f.id)) f.give(s);
    // A found tool only helps once there is one of its kind.
    if (!this.recipes.butter) s.tools.butter.n = 0;
    for (const id in this.masters) MASTERS[id].find(m => m.id === this.masters[id]).give(s.tools[id]);
    for (const id in TOOLS) { const t = s.tools[id]; t.range *= s.range; if (id !== 'torch') t.every /= s.rate; else t.dmg *= s.rate; t.dmg *= s.dmg; }
    s.specials = Object.keys(SPECIALS).filter(id => s.specials.includes(id));
  }
  checkMedals() {
    const won = MEDALS.filter(m => { if (this.medals.includes(m.id)) return false; const [n, need] = m.of(this); return n >= need; });
    for (const m of won) this.medals.push(m.id);
    return won;
  }
}

// ---- one shift ----
// What a stage is made of. `over` counts overtime in stages.
const stageFacts = (stage, over = 0) => {
  const tin = Math.floor(stage / STAGES), at = stage + over;
  return { tin, hp: healthAt(at) * (TINS[tin].ease ?? 1), pay: FIRST.pay * GROW.pay ** at, crowd: Math.round(FIRST.crowd * GROW.crowd ** Math.min(at, LAST_STAGE + 4)), seconds: FIRST.seconds + Math.min(stage, 20) * 1.3, boss: stage % STAGES === STAGES - 1 };
};

class Shift {
  constructor(bakery, stage, { overtime = false, seed = Math.floor(Math.random() * 4294967296) } = {}) {
    this.bakery = bakery;
    this.sums = bakery.sums;
    this.mood = MOODS[bakery.mood];
    this.stage = stage;
    this.overtime = overtime;
    this.facts = stageFacts(stage);
    this.tin = this.facts.tin;
    this.tray = trayOf(this.tin);
    this.chance = dice(seed);
    this.help = overtime ? 1 : LOSS_HELP ** Math.min(6, bakery.losses[stage]);
    this.events = [];
    this.phase = 'ready';                              // ready, bake, won, lost
    this.time = 0;
    this.maxOrder = this.order = this.sums.order;
    this.guard = this.sums.guard;
    this.coins = 0; this.baked = 0; this.out = 0; this.found = [];
    this.tools = [];
    this.shots = []; this.clouds = [];
    this.waits = {}; this.going = { rush: 0, glaze: 0 };
    for (const id of this.sums.specials) this.waits[id] = 0;
    this.pokeIn = 0;
    this.big = null;
    this.total = overtime ? Infinity : Math.round(this.facts.crowd * this.sums.crowd);
    this.sent = 0; this.owed = 0; this.recent = []; this.sinceFind = 0;
    this.bossDue = this.facts.boss && !overtime;
    this.boss = -1;
    // Buns. A slot keeps its number while its bun lives.
    const f = () => new Float32Array(ROOM);
    this.x = f(); this.z = f(); this.vx = f(); this.vz = f(); this.hp = f(); this.top = f(); this.age = f(); this.side = f(); this.slow = f(); this.chill = f(); this.ice = f(); this.burn = f(); this.burnFor = f(); this.kx = f(); this.kz = f(); this.up = f(); this.due = f(); this.flash = f();
    this.kind = new Uint8Array(ROOM); this.live = new Uint8Array(ROOM); this.gold = new Uint8Array(ROOM); this.board = new Int8Array(ROOM).fill(-1);
    this.uid = new Uint32Array(ROOM);
    this.ids = 0; this.high = 0; this.alive = 0; this.free = [];
    this.BW = Math.ceil(this.tray.tin.w * 2 / BIN) + 2;
    this.BH = Math.ceil(this.tray.tin.h * 2 / BIN) + 2;
    this.heads = new Int32Array(this.BW * this.BH).fill(-1);
    this.nexts = new Int32Array(ROOM);
    this.recall();
  }

  // ---- tools on the rim ----
  count(type) { return this.tools.reduce((n, t) => n + (t.type === type), 0); }
  spare(type) { return this.sums.tools[type].n - this.count(type); }
  fits(spot, except) { return this.tools.every(t => t === except || len(t.x - spot.x, t.z - spot.z) >= GAP); }
  // The nearest free place on the rim to a press, or null if there is none within `reach`.
  spotNear(x, z, except, reach = 3) {
    let best = null, d = reach;
    for (const s of this.tray.spots) { const e = len(s.x - x, s.z - z); if (e < d && this.fits(s, except)) { d = e; best = s; } }
    return best;
  }
  place(type, spot) {
    if (this.spare(type) <= 0 || !this.fits(spot)) return null;
    const t = { type, spot: spot.id, x: spot.x, z: spot.z, yaw: spot.in, in: spot.in, cool: 0.2 + this.chance.fraction() * 0.4, kick: 0, goal: -1, goalId: 0, look: 0 };
    this.tools.push(t);
    this.remember();
    return t;
  }
  move(tool, spot) {
    if (!this.fits(spot, tool)) return false;
    Object.assign(tool, { spot: spot.id, x: spot.x, z: spot.z, yaw: spot.in, in: spot.in, goal: -1, cool: this.phase === 'bake' ? 1.2 : 0.3 });
    this.remember();
    return true;
  }
  lift(tool) { this.tools = this.tools.filter(t => t !== tool); this.remember(); }
  remember() { this.bakery.layouts[this.tin] = this.tools.map(t => [t.type, t.spot]); }
  recall() {
    const old = this.bakery.layouts[this.tin];
    for (const [type, id] of old) { const spot = this.tray.spots.find(s => s.id === id); if (spot) this.place(type, spot); }
    if (!old.length) this.setUp();
  }
  // Puts every spare tool where it reaches most of the crowd's way.
  setUp() {
    const order = ['fridge', 'torch', 'kettle', 'pin', 'toaster', 'popcorn', 'pepper', 'butter'];
    for (let more = true; more;) {
      more = false;
      for (const type of order) {
        if (this.spare(type) <= 0) continue;
        const reach = this.sums.tools[type].range * 0.95, near = type === 'fridge' ? 0.02 : 0;
        let best = null, most = -1;
        this.tray.spots.forEach((s, i) => {
          if (i % 3 || !this.fits(s)) return;
          let n = 0;
          this.tray.path.forEach(([x, z]) => { const d = len(x - s.x, z - s.z); if (d < reach) n += 1 + near * (reach - d); });
          for (const t of this.tools) if (t.type === type && len(t.x - s.x, t.z - s.z) < 4) n *= 0.82;
          if (n > most) { most = n; best = s; }
        });
        if (best && this.place(type, best)) more = true;
      }
    }
  }
  start() { if (this.phase === 'ready') { this.phase = 'bake'; this.events.push({ type: 'start' }); } }

  // ---- fingers ----
  canPoke() { return this.phase === 'bake' && this.pokeIn <= 0; }
  poke(x, z) {
    if (!this.canPoke()) return false;
    this.pokeIn = this.sums.pokeEvery;
    this.byHand = true;
    const n = this.around(x, z, this.sums.pokeR, i => this.hurt(i, 7 * this.sums.poke * this.sums.dmg));
    this.byHand = false;
    this.events.push({ type: 'poke', x, z, r: this.sums.pokeR, n });
    return true;
  }
  use(id, x = 0, z = 0) {
    if (this.phase !== 'bake' || !(this.waits[id] <= 0)) return false;
    this.waits[id] = this.sums.waits[id];
    const s = this.sums;
    if (id === 'flour') this.around(x, z, 3.4, i => { this.hurt(i, 42 * s.flour * s.dmg); this.cold(i, 0.5, 3); });
    if (id === 'rush' || id === 'glaze') this.going[id] = s[id];
    if (id === 'bigpin') this.big = { x: -this.tray.tin.w - 2, hit: new Set() };
    this.events.push({ type: 'special', id, x, z, r: 3.4 });
    return true;
  }

  // ---- buns ----
  spawn(kind, x, z, extra = {}) {
    if (this.alive >= ROOM) return -1;
    const i = this.free.pop() ?? this.high++, b = BUNS[kind], over = this.overtime ? healthAt(this.stage + this.time / 22) / healthAt(this.stage) : 1;
    this.live[i] = 1; this.alive++;
    this.kind[i] = kind;
    this.uid[i] = ++this.ids;
    this.x[i] = x; this.z[i] = z;
    this.vx[i] = this.vz[i] = this.kx[i] = this.kz[i] = this.slow[i] = this.chill[i] = this.ice[i] = this.burn[i] = this.burnFor[i] = this.up[i] = this.due[i] = this.flash[i] = this.age[i] = 0;
    this.side[i] = this.chance.fraction() * 2 - 1;
    this.board[i] = -1;
    this.hp[i] = this.top[i] = b.hp * this.facts.hp * over * this.mood.hp * this.help;
    this.gold[i] = !b.big && this.chance.fraction() < this.sums.gold ? 1 : 0;
    if (extra.gold) this.gold[i] = 1;
    return i;
  }
  sendOne() {
    const bubbles = this.tray.tin.bubbles, [x, z] = bubbles[this.sent % bubbles.length], a = this.chance.fraction() * TAU, r = this.chance.fraction() * 1.1;
    const stage = this.stage + (this.overtime ? this.time / 22 : 0), mix = MIX.filter(m => m[1] <= stage);
    let pick = this.chance.fraction() * mix.reduce((n, m) => n + m[2], 0), kind = 'dough';
    for (const m of mix) { pick -= m[2]; if (pick <= 0) { kind = m[0]; break; } }
    if (this.spawn(BUN[kind], x + Math.cos(a) * r, z + Math.sin(a) * r) < 0) return false;
    this.sent++;
    return true;
  }
  sendBoss() {
    const [x, z] = this.tray.tin.bubbles[0], i = this.spawn(BUN.boss, x, z);
    if (i < 0) return;
    this.bossDue = false;
    this.boss = i;
    this.bossId = this.uid[i];
    this.trick = 5;
    this.dash = 0;
    this.events.push({ type: 'boss', boss: BOSSES[this.tin], x, z });
  }
  bossAlive() { return this.boss >= 0 && this.live[this.boss] && this.uid[this.boss] === this.bossId; }
  runBoss(dt) {
    const i = this.boss, does = BOSSES[this.tin].does;
    this.dash -= dt;
    this.trick -= dt;
    if (this.trick > 0) return;
    this.trick = 6.5;
    const ring = (kind, n) => { for (let k = 0; k < n; k++) { const a = k / n * TAU, x = this.x[i] + Math.cos(a) * 1.9, z = this.z[i] + Math.sin(a) * 1.9; if (this.tray.isOpen(x, z)) this.spawn(BUN[kind], x, z); } };
    if (does === 'call' || does === 'all') ring('dough', 7);
    if (does === 'dash' || does === 'all') this.dash = 1.8;
    if (does === 'drop') ring('hole', 9);
    if (does === 'cheer') this.around(this.x[i], this.z[i], 5, j => { if (j !== i) { this.slow[j] = -0.5; this.chill[j] = 2.5; } });
    if (does === 'flake') this.dash = 2.6;
    this.events.push({ type: 'trick', does, x: this.x[i], z: this.z[i] });
  }
  // Calls `each` for every bun that touches a circle. Returns how many.
  around(x, z, r, each) {
    const reach = r + 0.8, x0 = this.binX(x - reach), x1 = this.binX(x + reach), z0 = this.binZ(z - reach), z1 = this.binZ(z + reach);
    let n = 0;
    for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) for (let i = this.heads[b * this.BW + a]; i >= 0; i = this.nexts[i]) {
      if (!this.live[i]) continue;
      const q = r + BUNS[this.kind[i]].r, dx = this.x[i] - x, dz = this.z[i] - z;
      if (dx * dx + dz * dz < q * q) { n++; each(i, dx, dz); }
    }
    // A ringleader is wider than a bin.
    if (this.bossAlive() && n >= 0) { const i = this.boss, dx = this.x[i] - x, dz = this.z[i] - z, d = len(dx, dz); if (d < r + BUNS[BUN.boss].r && d >= r + 0.6) { const a = this.binX(this.x[i]), b = this.binZ(this.z[i]); if (a < x0 || a > x1 || b < z0 || b > z1) { n++; each(i, dx, dz); } } }
    return n;
  }
  binX(x) { return clamp(Math.floor(x / BIN + this.BW / 2), 0, this.BW - 1); }
  binZ(z) { return clamp(Math.floor(z / BIN + this.BH / 2), 0, this.BH - 1); }
  sortBins() {
    this.heads.fill(-1);
    for (let i = 0; i < this.high; i++) if (this.live[i]) { const b = this.binZ(this.z[i]) * this.BW + this.binX(this.x[i]); this.nexts[i] = this.heads[b]; this.heads[b] = i; }
  }
  // 1 for a fresh bun, down to 0.1. Without it, steam and cold could keep a shift going for ever.
  calm(i) { return 1 - 0.9 * clamp((this.age[i] - RESTLESS.from) / (RESTLESS.until - RESTLESS.from), 0, 1); }
  cold(i, by, time) { by *= by > 0 ? this.calm(i) : 1; if (!BUNS[this.kind[i]].warm && this.slow[i] <= by) { const k = BUNS[this.kind[i]].big ? 0.5 : 1; this.slow[i] = Math.min(0.85, by * k); this.chill[i] = time; } }
  // `heat` goes past crusts and is too steady to crackle.
  hurt(i, dmg, heat = false) {
    if (!this.live[i]) return;
    const b = BUNS[this.kind[i]], s = this.sums;
    if (b.big) { dmg *= s.boss; if (this.dash > 0 && BOSSES[this.tin].does === 'flake') dmg *= 0.35; }
    if (!heat && s.crit && this.chance.fraction() < s.crit) { dmg *= s.critBy; if (this.events.length < 300) this.events.push({ type: 'crit', x: this.x[i], z: this.z[i], up: this.up[i] }); }
    if (!heat && b.armour) dmg = Math.max(dmg * 0.25, dmg - b.armour * this.top[i]);
    this.hp[i] -= dmg;
    if (!heat) this.flash[i] = 0.1;
    if (this.hp[i] <= 0) this.bake(i);
  }
  drop(i) { this.live[i] = 0; this.alive--; this.free.push(i); }
  bake(i) {
    const b = BUNS[this.kind[i]], p = this.bakery, s = this.sums, x = this.x[i], z = this.z[i], up = this.up[i], gold = this.gold[i] === 1, board = this.board[i];       // the slot may be taken again below
    const over = this.overtime ? GROW.pay ** (this.time / 22) : 1;
    const pay = b.pay * this.facts.pay * over * s.coin * this.mood.coin * (gold ? s.goldBy : 1) * (this.going.glaze > 0 ? 3 : 1);
    this.drop(i);
    this.coins += pay;
    this.baked++;
    p.stats.baked += s.counts;
    if (gold) p.stats.gold++;
    if (this.byHand) p.stats.poked++;
    this.burstNow = (this.burstNow ?? 0) + 1;
    this.events.push({ type: 'baked', x, z, up, kind: this.kind[i], pay, gold, vx: this.vx[i], vz: this.vz[i] });
    if (b.splits) for (let k = 0; k < b.splits; k++) { const a = (k + 0.5) / b.splits * TAU, nx = x + Math.cos(a) * 0.45, nz = z + Math.sin(a) * 0.45; if (board >= 0 || this.tray.isOpen(nx, nz)) { const j = this.spawn(BUN.hole, nx, nz); if (j >= 0 && board >= 0) { this.up[j] = up; this.board[j] = board; } } }
    if (b.big) {
      const first = !p.stats.bosses.includes(this.tin);
      if (first) p.stats.bosses.push(this.tin);
      this.events.push({ type: 'bossDown', x, z, boss: BOSSES[this.tin] });
      // The first time round the rare thing is certain.
      if (first || this.chance.fraction() < 0.3 * s.luck) this.find(true, x, z);
    } else {
      this.sinceFind++;
      if (this.chance.fraction() < s.luck * (0.0011 + Math.max(0, this.sinceFind - 900) * 0.00001)) this.find(false, x, z);
    }
  }
  find(rare, x, z) {
    const p = this.bakery, left = FINDS.filter(f => f.tin === this.tin && !!f.rare === rare && !p.finds.includes(f.id));
    if (!left.length) return;
    const f = this.chance.pick(left);
    this.sinceFind = 0;
    p.finds.push(f.id);
    this.found.push(f.id);
    this.events.push({ type: 'find', find: f, x, z });
  }
  escape(i) {
    const b = BUNS[this.kind[i]], x = this.x[i], z = this.z[i];
    this.drop(i);
    this.out++;
    const saved = this.guard > 0 && !b.big;
    if (saved) this.guard--; else this.order -= b.cost * this.mood.cost;
    this.events.push({ type: 'out', x, z, kind: this.kind[i], saved });
  }

  // ---- time ----
  step(dt) {
    if (this.phase !== 'bake') return;
    this.time += dt;
    this.bakery.stats.time += dt;
    this.pokeIn -= dt;
    for (const id in this.waits) this.waits[id] = Math.max(0, this.waits[id] - dt);
    for (const id in this.going) this.going[id] = Math.max(0, this.going[id] - dt);
    if (this.order > 0) this.order = Math.min(this.maxOrder, this.order + this.sums.mend * dt);
    this.send(dt);
    if (this.bossAlive()) this.runBoss(dt);
    this.walk(dt);
    this.sortBins();
    this.runTools(dt * (this.going.rush > 0 ? 2 : 1), dt);
    this.runShots(dt);
    this.runClouds(dt);
    this.runBig(dt);
    this.recent.push([this.time, this.burstNow ?? 0]);
    this.burstNow = 0;
    while (this.recent[0][0] < this.time - 1) this.recent.shift();
    this.bakery.stats.burst = Math.max(this.bakery.stats.burst, this.recent.reduce((n, r) => n + r[1], 0));
    if (this.order <= 0) this.end(false);
    else if (!this.overtime && this.sent >= this.total && !this.bossDue && this.alive === 0) this.end(true);
  }
  // Dough comes in swells, a little faster towards the end.
  send(dt) {
    const { seconds } = this.facts, t = this.time / seconds;
    if (this.sent >= this.total) return;
    const swell = 1 + 0.6 * Math.sin(this.time * 0.8);
    const rate = this.overtime ? this.facts.crowd * this.sums.crowd / seconds * GROW.crowd ** Math.min(16, this.time / 22) : this.total / seconds * (0.65 + 0.7 * Math.min(1, t));
    this.owed = Math.min(60, this.owed + rate * swell * dt);
    while (this.owed >= 1 && this.sent < this.total) { if (!this.sendOne()) break; this.owed--; }
    if (this.bossDue && this.sent > this.total * 0.55) this.sendBoss();
  }
  walk(dt) {
    const { tray, x, z, vx, vz, live } = this, pull = Math.min(1, dt * 7), rate = this.mood.speed;
    for (let i = 0; i < this.high; i++) {
      if (!live[i]) continue;
      const b = BUNS[this.kind[i]];
      this.age[i] += dt;
      if (this.flash[i] > 0) this.flash[i] -= dt;
      if (this.chill[i] > 0) { this.chill[i] -= dt; if (this.chill[i] <= 0) this.slow[i] = 0; }
      if (this.burnFor[i] > 0) { this.burnFor[i] -= dt; this.hurt(i, this.burn[i] * dt, true); if (!live[i]) continue; }
      if (this.ice[i] > 0) { this.ice[i] -= dt; vx[i] = vz[i] = 0; continue; }
      let v = b.speed * rate * (1 - this.slow[i]) * Math.min(1, 0.25 + this.age[i] * 1.5);
      if (b.big && this.dash > 0 && BOSSES[this.tin].does !== 'flake') v *= 2.6;
      if (this.board[i] >= 0) {
        // Up the board.
        const d = tray.boards[this.board[i]];
        const blown = this.kx[i] * d.nx + this.kz[i] * d.nz;
        this.up[i] += (v * 0.8 * this.sums.climb + blown) * dt / BOARD.length;
        this.kx[i] *= 1 - 3 * dt; this.kz[i] *= 1 - 3 * dt;
        if (this.up[i] >= 1) { this.escape(i); continue; }
        if (this.up[i] < 0) { this.up[i] = 0; this.board[i] = -1; }
        const s = clamp((x[i] - d.x) * d.nz - (z[i] - d.z) * d.nx, -BOARD.width / 2 + b.r, BOARD.width / 2 - b.r), a = BOARD.length * (1 - this.up[i]) + (this.board[i] < 0 ? 0.3 : 0);
        x[i] = d.x - d.nx * a + d.nz * (b.r * 2 > BOARD.width ? 0 : s);
        z[i] = d.z - d.nz * a - d.nx * (b.r * 2 > BOARD.width ? 0 : s);
        vx[i] = d.nx * v; vz[i] = d.nz * v;
        continue;
      }
      const c = tray.cell(x[i], z[i]);
      if (c < 0 || !tray.open[c]) {
        // Blown off the floor, beside a board for example: straight to the foot of the nearest one.
        const d = tray.boardNear(x[i], z[i]), tx = d.x - d.nx * (BOARD.length + 0.3) - x[i], tz = d.z - d.nz * (BOARD.length + 0.3) - z[i], l = len(tx, tz) || 1;
        x[i] += tx / l * v * dt; z[i] += tz / l * v * dt;
        continue;
      }
      let fx = tray.fx[c] ?? 0, fz = tray.fz[c] ?? 0;
      const sway = (b.warm ? Math.sin(this.age[i] * 4) * 0.9 : this.side[i] * 0.35) * (tray.left[c] > 2 ? 1 : 0);
      const gx = fx - fz * sway, gz = fz + fx * sway;
      vx[i] += (gx * v - vx[i]) * pull;
      vz[i] += (gz * v - vz[i]) * pull;
      const nx = x[i] + (vx[i] + this.kx[i]) * dt, nz = z[i] + (vz[i] + this.kz[i]) * dt;
      this.kx[i] *= 1 - 3 * dt; this.kz[i] *= 1 - 3 * dt;
      this.slide(i, nx, nz);
      if (tray.left[tray.cell(x[i], z[i])] === 0) {
        const d = tray.boardNear(x[i], z[i]), a = -((x[i] - d.x) * d.nx + (z[i] - d.z) * d.nz);
        if (a < BOARD.length + 0.35) { this.board[i] = tray.boards.indexOf(d); this.up[i] = 0.001; }
      }
    }
    // Nobody stands in somebody else. A few neighbours each is enough, which keeps a full tin cheap.
    this.sortBins();
    const { heads, nexts, BW, BH } = this;
    for (let i = 0; i < this.high; i++) {
      if (!live[i] || this.board[i] >= 0) continue;
      const r = BUNS[this.kind[i]].r, a = this.binX(x[i]), b = this.binZ(z[i]);
      let seen = 0, px = 0, pz = 0;
      for (let q = Math.max(0, b - 1); q <= Math.min(BH - 1, b + 1) && seen < 14; q++) for (let p = Math.max(0, a - 1); p <= Math.min(BW - 1, a + 1); p++) for (let j = heads[q * BW + p]; j >= 0 && seen < 14; j = nexts[j]) {
        if (j === i || !live[j] || this.board[j] >= 0) continue;
        const o = BUNS[this.kind[j]].r, dx = x[i] - x[j], dz = z[i] - z[j], need = (r + o) * 0.92, d2 = dx * dx + dz * dz;
        if (d2 >= need * need) continue;
        seen++;
        const d = Math.sqrt(d2) || 0.01, push = (need - d) * 0.5 * (o * o * 2 / (r * r + o * o));
        px += (d2 ? dx / d : this.side[i]) * push;
        pz += (d2 ? dz / d : this.side[j]) * push;
      }
      if (seen) { const l = len(px, pz), most = 4 * dt; const k = l > most ? most / l : 1; this.slide(i, x[i] + px * k, z[i] + pz * k); }
    }
  }
  slide(i, nx, nz) {
    const { tray, x, z } = this;
    if (tray.isOpen(nx, nz)) { x[i] = nx; z[i] = nz; } else if (tray.isOpen(nx, z[i])) x[i] = nx; else if (tray.isOpen(x[i], nz)) z[i] = nz;
  }
  // How far a bun still has to go, board included.
  togo(i) { return this.board[i] >= 0 ? BOARD.length * (1 - this.up[i]) : BOARD.length + this.tray.left[this.tray.cell(this.x[i], this.z[i])]; }
  // The bun in reach that is nearest to getting out and not already as good as baked.
  target(t, range, claim = false) {
    let best = -1, d = Infinity;
    for (let i = 0; i < this.high; i++) {
      if (!this.live[i] || (claim && this.due[i] >= this.hp[i])) continue;
      const dx = this.x[i] - t.x, dz = this.z[i] - t.z, q = range + BUNS[this.kind[i]].r;
      if (dx * dx + dz * dz > q * q) continue;
      const go = this.togo(i);
      if (go < d) { d = go; best = i; }
    }
    return best;
  }
  // For what hits a group: the best of a few.
  cluster(t, range, r) {
    let best = -1, most = 0;
    const near = this.target(t, range);
    if (near < 0) return -1;
    for (let k = 0; k < 7; k++) {
      const i = k ? this.chance.upTo(this.high) : near;
      if (!this.live[i] || len(this.x[i] - t.x, this.z[i] - t.z) > range) continue;
      const n = this.around(this.x[i], this.z[i], r, () => {}) * (k ? 1 : 1.3);
      if (n > most) { most = n; best = i; }
    }
    return best;
  }
  aim(t, i) { t.yaw = Math.atan2(this.x[i] - t.x, this.z[i] - t.z); }
  inCone(t, range, arc, each) {
    const sx = Math.sin(t.yaw), cz = Math.cos(t.yaw);
    this.around(t.x + sx * range / 2, t.z + cz * range / 2, range / 2 + 0.6, (i, dx, dz) => {
      const ax = this.x[i] - t.x, az = this.z[i] - t.z, d = len(ax, az), along = ax * sx + az * cz;
      if (d < range + 0.4 && along > 0 && Math.abs(ax * cz - az * sx) < along * Math.tan(arc) + BUNS[this.kind[i]].r + 0.3) each(i, ax / (d || 1), az / (d || 1));
    });
  }
  runTools(quick, dt) {
    for (const t of this.tools) {
      const s = this.sums.tools[t.type];
      t.kick = Math.max(0, t.kick - dt * 4);
      t.cool -= quick;
      t.on = false;
      if (t.type === 'torch') { this.burnOn(t, s, quick, dt); continue; }
      if (t.cool > 0) continue;
      let fired = false;
      if (t.type === 'toaster') {
        for (let k = 0; k < s.shots; k++) {
          const i = this.target(t, s.range, true);
          if (i < 0) break;
          if (!fired) this.aim(t, i);
          this.due[i] += s.dmg;
          this.shots.push({ kind: 'toast', x: t.x, z: t.z, fromX: t.x, fromZ: t.z, goal: i, id: this.uid[i], dmg: s.dmg, splash: s.splash, t: -k * 0.07, far: Math.max(0.12, len(this.x[i] - t.x, this.z[i] - t.z) / 17), toX: this.x[i], toZ: this.z[i] });
          fired = true;
        }
      } else if (t.type === 'butter') {
        const i = this.cluster(t, s.range, s.size);
        if (i >= 0) {
          this.aim(t, i);
          const far = 0.85, lead = this.board[i] >= 0 || this.ice[i] > 0 ? 0 : far * 0.8;
          this.shots.push({ kind: 'butter', x: t.x, z: t.z, fromX: t.x, fromZ: t.z, toX: this.x[i] + this.vx[i] * lead, toZ: this.z[i] + this.vz[i] * lead, t: 0, far, dmg: s.dmg, r: s.size, slick: s.slick });
          fired = true;
        }
      } else if (t.type === 'pepper') {
        const i = this.cluster(t, s.range, s.size);
        if (i >= 0) {
          this.aim(t, i);
          this.clouds.push({ kind: 'pepper', x: this.x[i] + this.vx[i] * 0.8, z: this.z[i] + this.vz[i] * 0.8, r: s.size, left: s.lasts, life: s.lasts, dmg: s.dmg, tick: 0 });
          fired = true;
        }
      } else if (t.type === 'fridge') {
        const n = this.around(t.x, t.z, s.range, i => { this.hurt(i, s.dmg, true); this.cold(i, s.slow, s.lasts); if (s.freeze && !BUNS[this.kind[i]].warm) this.ice[i] = s.freeze * this.calm(i) ** 2 * (BUNS[this.kind[i]].big ? 0.3 : 1); });
        fired = n > 0;
      } else if (t.type === 'popcorn') {
        let i = this.target(t, s.range);
        if (i >= 0) {
          this.aim(t, i);
          const path = [[t.x, t.z, 1]], hit = new Set();
          let dmg = s.dmg;
          for (let k = 0; k <= s.jumps && i >= 0; k++) {
            hit.add(this.uid[i]);
            const x = this.x[i], z = this.z[i];
            path.push([x, z, this.up[i]]);
            this.hurt(i, dmg);
            dmg *= 0.92;
            let near = -1, d = 9;
            this.around(x, z, 2.6, (j, dx, dz) => { const e = dx * dx + dz * dz; if (e < d && !hit.has(this.uid[j])) { d = e; near = j; } });
            i = near;
          }
          this.events.push({ type: 'pop', path });
          fired = true;
        }
      } else if (t.type === 'pin') {
        const i = this.cluster(t, s.range * 0.75, 1.6);
        if (i >= 0) { this.aim(t, i); this.shots.push({ kind: 'pin', x: t.x, z: t.z, sx: Math.sin(t.yaw), sz: Math.cos(t.yaw), fromX: t.x, fromZ: t.z, t: 0, went: 0, range: s.range, dmg: s.dmg, r: s.size, back: s.back, hit: new Set() }); fired = true; }
      } else if (t.type === 'kettle') {
        const i = this.target(t, s.range);
        if (i >= 0) {
          this.aim(t, i);
          this.inCone(t, s.range, s.arc, (j, ux, uz) => {
            const c = this.tray.cell(this.x[j], this.z[j]), d = this.board[j] >= 0 ? this.tray.boards[this.board[j]] : null, k = s.push * 3 * this.calm(j) * (BUNS[this.kind[j]].big ? 0.12 : 1);
            // Blown along the way they came, and a bit away from the kettle.
            const wx = d ? d.nx : this.tray.fx[c] ?? 0, wz = d ? d.nz : this.tray.fz[c] ?? 0;
            this.kx[j] = (-wx * 0.75 + ux * 0.25) * k; this.kz[j] = (-wz * 0.75 + uz * 0.25) * k;
            this.hurt(j, s.dmg);
          });
          fired = true;
        }
      }
      if (fired) { t.cool += s.every; if (t.cool < 0) t.cool = 0; t.kick = 1; this.events.push({ type: 'fire', tool: t }); } else t.cool = 0.12;
    }
  }
  burnOn(t, s, quick, dt) {
    t.look -= dt;
    if (t.look <= 0 || t.goal < 0 || !this.live[t.goal] || this.uid[t.goal] !== t.goalId) {
      t.goal = this.target(t, s.range);
      t.goalId = t.goal >= 0 ? this.uid[t.goal] : 0;
      t.look = 0.3;
    }
    if (t.goal < 0) { t.cool = 0; return; }
    const want = Math.atan2(this.x[t.goal] - t.x, this.z[t.goal] - t.z), off = Math.atan2(Math.sin(want - t.yaw), Math.cos(want - t.yaw));
    t.yaw += clamp(off, -7 * dt, 7 * dt);
    if (Math.abs(off) > 0.5 || t.cool > 0.2) return;
    t.on = true;
    while (t.cool <= 0) {
      t.cool += s.every;
      this.inCone(t, s.range, s.arc, i => { this.hurt(i, s.dmg * s.every, true); if (s.burn && this.live[i]) { this.burn[i] = s.dmg * s.burn; this.burnFor[i] = 3; } });
    }
  }
  runShots(dt) {
    let n = 0;
    for (const p of this.shots) {
      let on = true;
      p.t += dt;
      if (p.kind === 'pin') {
        p.went += dt * 9.5;
        const way = p.back && p.went > p.range ? 2 * p.range - p.went : p.went;
        if (p.back && !p.turned && p.went > p.range) { p.turned = true; p.hit.clear(); }
        p.x = p.fromX + p.sx * way; p.z = p.fromZ + p.sz * way;
        const wx = -p.sz * p.r * 0.55, wz = p.sx * p.r * 0.55;
        for (const s of [-1, 1]) this.around(p.x + wx * s, p.z + wz * s, p.r * 0.6, i => { if (!p.hit.has(this.uid[i])) { p.hit.add(this.uid[i]); this.hurt(i, p.dmg); } });
        on = p.went < p.range * (p.back ? 2 : 1);
      } else {
        const live = p.kind === 'toast' && this.live[p.goal] && this.uid[p.goal] === p.id;
        if (live) { p.toX = this.x[p.goal]; p.toZ = this.z[p.goal]; p.up = this.up[p.goal]; }
        const k = clamp(p.t / p.far, 0, 1);
        p.x = p.fromX + (p.toX - p.fromX) * k; p.z = p.fromZ + (p.toZ - p.fromZ) * k;
        if (k >= 1) {
          on = false;
          if (p.kind === 'toast') {
            if (live) this.due[p.goal] = Math.max(0, this.due[p.goal] - p.dmg);
            if (p.splash) this.around(p.x, p.z, p.splash, i => this.hurt(i, p.dmg));
            else if (live) this.hurt(p.goal, p.dmg);
            else { let hit = false; this.around(p.x, p.z, 0.35, i => { if (!hit) { hit = true; this.hurt(i, p.dmg); } }); }
            this.events.push({ type: 'crumbs', x: p.x, z: p.z, up: p.up ?? 0, r: p.splash });
          } else {
            this.around(p.x, p.z, p.r, i => this.hurt(i, p.dmg));
            if (p.slick) this.clouds.push({ kind: 'slick', x: p.x, z: p.z, r: p.r, left: 3.5, life: 3.5, tick: 0 });
            this.events.push({ type: 'splat', x: p.x, z: p.z, r: p.r });
          }
        }
      }
      if (on) this.shots[n++] = p;
    }
    this.shots.length = n;
  }
  runClouds(dt) {
    let n = 0;
    for (const c of this.clouds) {
      c.left -= dt;
      c.tick -= dt;
      if (c.tick <= 0) {
        c.tick += 0.25;
        this.around(c.x, c.z, c.r, i => { if (c.kind === 'slick') this.cold(i, 0.45, 0.5); else this.hurt(i, c.dmg * 0.25, true); });
      }
      if (c.left > 0) this.clouds[n++] = c;
    }
    this.clouds.length = n;
  }
  runBig(dt) {
    const b = this.big;
    if (!b) return;
    b.x += dt * 11;
    const near = [];
    for (let i = 0; i < this.high; i++) if (this.live[i] && Math.abs(this.x[i] - b.x) < 1.1 && !b.hit.has(this.uid[i])) near.push(i);
    for (const i of near) { b.hit.add(this.uid[i]); this.hurt(i, 75 * this.sums.bigpin * this.sums.dmg); }
    if (b.x > this.tray.tin.w + 2) this.big = null;
  }
  // Ends the shift and pays. Also for leaving early.
  end(won) {
    if (this.phase === 'won' || this.phase === 'lost') return;
    const p = this.bakery, before = p.starsEver;
    this.phase = won ? 'won' : 'lost';
    this.order = Math.max(0, this.order);
    this.extra = won ? Math.floor(this.coins * this.sums.finish) : 0;
    this.pay = Math.floor(this.coins) + this.extra;
    p.coins += this.pay;
    p.stats.earned += this.pay;
    p.stats.shifts++;
    this.record = false;
    if (this.overtime) { this.record = this.time > p.overtime[this.tin] + 1; p.overtime[this.tin] = Math.max(p.overtime[this.tin], Math.floor(this.time)); }
    this.first = won && !p.stages[this.stage];
    if (won) { p.stages[this.stage] = Math.max(p.stages[this.stage], this.out ? 1 : 2); p.losses[this.stage] = 0; if (this.first && p.stage === this.stage) p.stage = p.open; }
    else if (!this.overtime && this.order <= 0) p.losses[this.stage]++;
    p.sum();
    this.medals = p.checkMedals();
    this.stars = p.starsEver - before;
    this.events.push({ type: 'end', won });
  }
}
