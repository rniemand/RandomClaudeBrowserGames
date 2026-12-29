// Nightshift: the rules of one night on one floor, records and saves. No drawing or browser features.
// Needs floors.js. One tile is one metre; x is right and y is down the map. Angles are from Math.atan2(y, x).
// What a guard can see and what is drawn of a beam both come from `ray()`, so the light never lies.

const TICK = 1 / 60;
const DEGREE = Math.PI / 180;
const limit = (n, low, high) => Math.min(high, Math.max(low, n));
const wrap = a => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const turnTo = (from, to, most) => from + limit(wrap(to - from), -most, most);

const CAT = { r: 0.26, walk: 2.4, dash: 4.2, heard: 4, reach: 1.3, still: 0.35, squeak: 3.5 };
const GUARD = {
  range: 5.5, half: 27 * DEGREE, near: 0.85, // the beam, and how close is too close even behind them
  walk: 1.45, brisk: 2, run: 3.4, turn: 200 * DEGREE, whirl: 420 * DEGREE,
  quick: 0.35, slow: 1.15, // seconds of light until they are sure: right in front, and at the end of the beam
  forget: 0.45, doubt: 0.35, stare: 1.1, react: 0.4, search: 3.4, catch: 0.62, close: 2.4,
};
const CAMERA = { range: 6.5, half: 17 * DEGREE, slow: 0.95, quick: 0.5, call: 12, rest: 4 };
const CRASH = 8; // how far a breaking vase is heard
const BELL = 8; // ... and the bell under some exhibits

// What each kind of tile does. `guard` and `cat` say who can walk there, `solid` stops light.
const TILES = {
  '#': { solid: true }, C: { solid: true }, '.': { guard: true, cat: true }, ',': { guard: true, cat: true, squeaks: true },
  t: { cat: true, hides: true }, p: { cat: true, plinth: true }, v: { vase: true }, '=': { cat: true, solid: true, flap: true },
  '*': { cat: true, guard: true }, E: { cat: true, guard: true },
};

class Night {
  constructor(floor) {
    this.floor = floor;
    this.grid = floor.map.map(row => [...row]);
    this.h = this.grid.length;
    this.w = this.grid[0].length;
    const find = c => { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.grid[y][x] === c) return { x: x + 0.5, y: y + 0.5 }; return null; };
    this.exit = find('E');
    this.loot = find('*');
    this.cat = { x: this.exit.x, y: this.exit.y, a: Math.PI / 2, speed: 0, still: 0, hidden: false, posing: false, dash: false };
    this.guards = floor.guards.map(g => this.hire(g));
    this.cams = (floor.cams ?? []).map(c => ({ ...c, x: c.at[0] + 0.5, y: c.at[1] + 0.5, a: c.from * DEGREE, notice: 0, rest: 0 }));
    this.want = { x: 0, y: 0, dash: false };
    this.steps = 0;
    this.clock = 0; // from the first move
    this.begun = false;
    this.has = false; // the exhibit
    this.seen = 0;
    this.broken = 0;
    this.falling = []; // vases on their way down
    this.pulse = 0; // until a running cat is heard again
    this.phase = 'play'; // then 'away' or 'caught'
    this.events = [];
  }
  hire({ route, sleeps = false }) {
    const stops = route.map(([x, y, wait = 0, face = null]) => ({ x: x + 0.5, y: y + 0.5, wait, face: face === null ? null : face * DEGREE }));
    const g = { stops, sleeps, asleep: sleeps, next: stops.length > 1 ? 1 : 0, x: stops[0].x, y: stops[0].y, a: 0, mode: 'patrol', path: [], wait: 0, notice: 0, lost: 0, mark: null, t: 0, base: 0, walking: false };
    if (stops[0].face !== null) g.a = stops[0].face;
    else if (stops[1]) g.a = Math.atan2(stops[1].y - g.y, stops[1].x - g.x);
    g.base = g.a;
    if (stops.length > 1) g.path = this.way(g, stops[1]);
    return g;
  }

  // ------------------------------------------------ the building
  tile(x, y) { return TILES[this.grid[Math.floor(y)]?.[Math.floor(x)]] ?? TILES['#']; }
  // How far light gets from a point in a direction, up to `most`.
  ray(x, y, a, most) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let tx = Math.floor(x), ty = Math.floor(y);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const ix = Math.abs(1 / dx), iy = Math.abs(1 / dy);
    let nx = dx ? (dx > 0 ? tx + 1 - x : x - tx) * ix : Infinity, ny = dy ? (dy > 0 ? ty + 1 - y : y - ty) * iy : Infinity;
    for (;;) {
      const far = Math.min(nx, ny);
      if (far >= most) return most;
      if (nx < ny) { tx += sx; nx += ix; } else { ty += sy; ny += iy; }
      if ((TILES[this.grid[ty]?.[tx]] ?? TILES['#']).solid) return far;
    }
  }
  clear(ax, ay, bx, by) {
    const far = Math.hypot(bx - ax, by - ay);
    return far < 1e-6 || this.ray(ax, ay, Math.atan2(by - ay, bx - ax), far) >= far - 1e-6;
  }
  // Whether a guard fits all along a straight line.
  open(ax, ay, bx, by) {
    const far = Math.hypot(bx - ax, by - ay), n = Math.ceil(far / 0.15), side = 0.32;
    const ux = far ? ((by - ay) / far) * side : 0, uy = far ? ((ax - bx) / far) * side : 0;
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / (n || 1), y = ay + ((by - ay) * i) / (n || 1);
      if (!this.tile(x + ux, y + uy).guard || !this.tile(x - ux, y - uy).guard || !this.tile(x, y).guard) return false;
    }
    return true;
  }
  // The way for a guard from one point to another, or to the nearest place that can be reached, as a list of points.
  way(from, to) {
    const { w, h } = this, start = Math.floor(from.y) * w + Math.floor(from.x);
    const back = new Int32Array(w * h).fill(-1), list = [start];
    back[start] = start;
    let best = start, least = Infinity;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], x = c % w, y = (c - x) / w;
      const far = (x + 0.5 - to.x) ** 2 + (y + 0.5 - to.y) ** 2;
      if (far < least - 1e-9) { least = far; best = c; }
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const n = (y + dy) * w + x + dx;
        if (back[n] < 0 && this.tile(x + dx + 0.5, y + dy + 0.5).guard) { back[n] = c; list.push(n); }
      }
    }
    const path = [];
    for (let c = best; c !== start; c = back[c]) path.unshift({ x: (c % w) + 0.5, y: Math.floor(c / w) + 0.5 });
    // Straighten it out where there is room.
    const out = [];
    let at = from;
    for (let i = 0; i < path.length;) {
      let j = path.length - 1;
      while (j > i && !this.open(at.x, at.y, path[j].x, path[j].y)) j--;
      out.push(path[j]);
      at = path[j];
      i = j + 1;
    }
    return out;
  }

  // ------------------------------------------------ what is seen and heard
  // How long the light must stay on something `far` away before they are sure, or 0 if it is not in the light at all.
  sees(who, kind, x, y) {
    const far = Math.hypot(x - who.x, y - who.y);
    if (who.asleep || far > kind.range) return 0;
    if (kind.near && far < kind.near && this.clear(who.x, who.y, x, y)) return kind.quick;
    if (Math.abs(wrap(Math.atan2(y - who.y, x - who.x) - who.a)) > kind.half || !this.clear(who.x, who.y, x, y)) return 0;
    return kind.quick + (kind.slow - kind.quick) * (far / kind.range);
  }
  noise(x, y, radius, what) {
    this.events.push({ type: 'noise', x, y, radius, what });
    for (const g of this.guards) {
      if (g.mode === 'chase' || Math.hypot(g.x - x, g.y - y) > radius) continue;
      g.asleep = false;
      if (g.mode !== 'heard') this.events.push({ type: 'huh', guard: g });
      Object.assign(g, { mode: 'heard', t: GUARD.react, mark: { x, y }, walking: false });
    }
  }
  // The vase that a swipe would hit, as { x, y } of its tile, or null.
  target() {
    const { cat } = this;
    let best = null, least = CAT.reach;
    for (let y = Math.floor(cat.y) - 1; y <= cat.y + 1; y++) for (let x = Math.floor(cat.x) - 1; x <= cat.x + 1; x++) {
      if (this.grid[y]?.[x] !== 'v') continue;
      const far = Math.hypot(x + 0.5 - cat.x, y + 0.5 - cat.y);
      if (far < least) { least = far; best = { x, y }; }
    }
    return best;
  }
  swipe() {
    const at = this.phase === 'play' && this.target();
    if (!at) return false;
    this.begun = true;
    this.grid[at.y][at.x] = 'p';
    this.cat.a = Math.atan2(at.y + 0.5 - this.cat.y, at.x + 0.5 - this.cat.x);
    this.falling.push({ x: at.x + 0.5, y: at.y + 0.5, t: 0.45 });
    this.events.push({ type: 'swipe', x: at.x, y: at.y });
    return true;
  }

  // ------------------------------------------------ the cat
  moveCat() {
    const { cat, want } = this;
    const push = Math.min(1, Math.hypot(want.x, want.y));
    const moving = push > 0.1;
    cat.dash = moving && want.dash;
    const speed = moving ? (cat.dash ? CAT.dash : CAT.walk * Math.max(0.45, push)) : 0;
    cat.speed += limit(speed - cat.speed, -40 * TICK, 28 * TICK);
    if (moving) {
      this.begun = true;
      const a = Math.atan2(want.y, want.x);
      cat.a = turnTo(cat.a, a, 14 * TICK);
      cat.go = a;
    }
    const was = { x: cat.x, y: cat.y };
    if (cat.speed > 0.01) {
      cat.x += Math.cos(cat.go) * cat.speed * TICK;
      cat.y += Math.sin(cat.go) * cat.speed * TICK;
      // Out of whatever is in the way, sliding along it.
      for (let n = 0; n < 3; n++) for (let y = Math.floor(cat.y) - 1; y <= cat.y + 1; y++) for (let x = Math.floor(cat.x) - 1; x <= cat.x + 1; x++) {
        if (this.tile(x + 0.5, y + 0.5).cat) continue;
        const dx = cat.x - limit(cat.x, x, x + 1), dy = cat.y - limit(cat.y, y, y + 1), far = Math.hypot(dx, dy);
        if (far >= CAT.r) continue;
        if (far > 1e-6) { cat.x += (dx / far) * (CAT.r - far); cat.y += (dy / far) * (CAT.r - far); } else { cat.x = was.x; cat.y = was.y; }
      }
    }
    const here = this.tile(cat.x, cat.y);
    cat.still = moving || cat.speed > 0.05 ? 0 : cat.still + TICK;
    // Sitting still in the middle of a plinth, a cat is an exhibit.
    if (here.plinth && !moving) {
      cat.x += (Math.floor(cat.x) + 0.5 - cat.x) * 0.2;
      cat.y += (Math.floor(cat.y) + 0.5 - cat.y) * 0.2;
    }
    const posing = !!here.plinth && cat.still > CAT.still;
    if (posing && !cat.posing) this.events.push({ type: 'pose' });
    cat.posing = posing;
    cat.hidden = !!here.hides || posing;
    if (cat.dash && (this.pulse -= TICK) <= 0) { this.pulse = 0.34; this.noise(cat.x, cat.y, CAT.heard, 'steps'); }
    if (!cat.dash) this.pulse = Math.min(this.pulse, 0.12);
    const key = here.squeaks ? Math.floor(cat.y) * this.w + Math.floor(cat.x) : -1;
    if (key >= 0 && key !== this.board) this.noise(cat.x, cat.y, CAT.squeak, 'squeak');
    this.board = key;
  }

  // ------------------------------------------------ guards and cameras
  // Turns and walks along a path. True once at its end.
  follow(g, speed, turn) {
    g.walking = false;
    let left = speed * TICK;
    while (g.path.length) {
      const to = g.path[0], far = Math.hypot(to.x - g.x, to.y - g.y);
      if (far < 0.02) { g.path.shift(); continue; }
      const a = Math.atan2(to.y - g.y, to.x - g.x);
      g.a = turnTo(g.a, a, turn * TICK);
      if (Math.abs(wrap(a - g.a)) > 25 * DEGREE) return false;
      g.walking = true;
      const step = Math.min(left, far);
      g.x += Math.cos(a) * step;
      g.y += Math.sin(a) * step;
      left -= step;
      if (left <= 1e-9) return false;
      g.path.shift();
    }
    return true;
  }
  watch(g) {
    const { cat } = this;
    let sure = this.sees(g, GUARD, cat.x, cat.y);
    // Hiding fools anyone, except a guard who is right behind.
    const far = Math.hypot(g.x - cat.x, g.y - cat.y);
    if (cat.hidden && !(g.mode === 'chase' && far < GUARD.close)) sure = 0;
    g.sight = sure > 0;
    if (!sure) { g.notice = Math.max(0, g.notice - GUARD.forget * TICK); return; }
    g.mark = { x: cat.x, y: cat.y };
    g.lost = 0;
    if (g.mode === 'chase') return;
    g.notice = Math.min(1, g.notice + TICK / sure);
    if (g.notice >= 1) {
      g.mode = 'chase';
      g.replan = 0;
      this.seen++;
      this.events.push({ type: 'spotted', guard: g });
    } else if (g.notice >= GUARD.doubt && g.mode !== 'stare') {
      if (g.mode === 'patrol') this.events.push({ type: 'huh', guard: g });
      g.mode = 'stare';
    }
  }
  guard(g) {
    this.watch(g);
    const { mode, mark } = g;
    g.walking = false;
    if (mode === 'patrol') {
      if (g.wait > 0) {
        g.wait -= TICK;
        const stop = g.stops[g.next];
        g.a = turnTo(g.a, stop.face ?? g.a, GUARD.turn * TICK);
        if (g.wait <= 0 && g.stops.length > 1) { g.next = (g.next + 1) % g.stops.length; g.path = this.way(g, g.stops[g.next]); }
      } else if (this.follow(g, GUARD.walk, GUARD.turn)) {
        const stop = g.stops[g.next];
        if (g.sleeps) g.asleep = true;
        g.wait = Math.max(TICK, stop.wait);
        if (g.stops.length === 1 && stop.face === null) g.a = turnTo(g.a, g.base, GUARD.turn * TICK);
      }
    } else if (mode === 'stare') {
      g.a = turnTo(g.a, Math.atan2(mark.y - g.y, mark.x - g.x), GUARD.turn * TICK);
      if (!g.sight && (g.lost += TICK) > GUARD.stare) this.send(g, 'check');
    } else if (mode === 'heard') {
      g.a = turnTo(g.a, Math.atan2(mark.y - g.y, mark.x - g.x), GUARD.turn * TICK);
      if ((g.t -= TICK) <= 0) this.send(g, 'check');
    } else if (mode === 'check') {
      if (this.follow(g, GUARD.brisk, GUARD.turn)) this.look(g);
    } else if (mode === 'chase') {
      if ((g.replan -= TICK) <= 0) { g.replan = 0.15; g.path = this.way(g, mark); }
      const there = this.follow(g, GUARD.run, GUARD.whirl);
      if (g.sight) g.a = turnTo(g.a, Math.atan2(mark.y - g.y, mark.x - g.x), GUARD.whirl * TICK);
      else if (there || (g.lost += TICK) > 4) this.look(g);
      if (g.sight && Math.hypot(g.x - this.cat.x, g.y - this.cat.y) < GUARD.catch) {
        this.phase = 'caught';
        this.events.push({ type: 'caught', guard: g });
      }
    } else if (mode === 'search') {
      g.t -= TICK;
      g.a = g.base + Math.sin((1 - g.t / GUARD.search) * Math.PI * 2) * 80 * DEGREE;
      if (g.t <= 0) { g.mode = 'patrol'; g.wait = 0; g.path = this.way(g, g.stops[g.next]); this.events.push({ type: 'calm', guard: g }); }
    }
  }
  send(g, mode) { g.mode = mode; g.path = this.way(g, g.mark); }
  look(g) { Object.assign(g, { mode: 'search', t: GUARD.search, base: g.a, path: [], notice: Math.min(g.notice, 0.3) }); }
  camera(c) {
    const { cat } = this;
    if (c.rest > 0) { c.rest -= TICK; c.sight = false; return; }
    const sure = cat.hidden ? 0 : this.sees(c, CAMERA, cat.x, cat.y);
    c.sight = sure > 0;
    if (sure) {
      c.notice += TICK / sure;
      if (c.notice >= 1) {
        c.notice = 0;
        c.rest = CAMERA.rest;
        this.seen++;
        this.events.push({ type: 'alarm', camera: c });
        this.noise(cat.x, cat.y, CAMERA.call, 'alarm');
      }
      return; // it stops to look
    }
    c.notice = Math.max(0, c.notice - GUARD.forget * TICK);
    c.t = (c.t ?? 0) + TICK;
    c.a = (c.from + (c.to - c.from) * (0.5 - 0.5 * Math.cos((c.t / c.every) * Math.PI * 2))) * DEGREE;
  }

  // ------------------------------------------------ time
  step() {
    if (this.phase !== 'play') return;
    this.steps++;
    if (!this.away) this.moveCat();
    if (this.begun) this.clock += TICK;
    for (const f of [...this.falling]) if ((f.t -= TICK) <= 0) {
      this.falling.splice(this.falling.indexOf(f), 1);
      this.broken++;
      this.events.push({ type: 'crash', x: f.x, y: f.y });
      this.noise(f.x, f.y, CRASH, 'crash');
    }
    for (const g of this.guards) if (this.phase === 'play') this.guard(g);
    for (const c of this.cams) this.camera(c);
    if (this.phase !== 'play') return;
    const { cat, loot, exit } = this;
    if (!this.has && Math.hypot(cat.x - loot.x, cat.y - loot.y) < 0.6) {
      this.has = true;
      this.events.push({ type: 'grab' });
      if (this.floor.bell) this.noise(loot.x, loot.y, BELL, 'bell');
    }
    if (this.has && Math.hypot(cat.x - exit.x, cat.y - exit.y) < 0.6) {
      this.phase = 'away';
      this.result = { time: Math.round(this.clock * 100) / 100, seen: this.seen, broken: this.broken };
      this.events.push({ type: 'away' });
    }
  }
}

// ---------------------------------------------------------------- records

const BADGES = [{ id: 'swift', name: 'Swift' }, { id: 'unseen', name: 'Unseen' }, { id: 'tidy', name: 'Tidy' }];
const badgesFor = (floor, { time, seen, broken }) => ({ swift: time <= floor.par, unseen: seen === 0, tidy: broken === 0 });
// Coats for the cat, by how many badges they need.
const COATS = [
  { id: 'soot', name: 'Soot', need: 0, coat: 0x3d3a4d, belly: 0xe9e4dc, collar: 0xff6b57 },
  { id: 'marmalade', name: 'Marmalade', need: 4, coat: 0xd9803b, belly: 0xf6e2c2, collar: 0x3fa08c },
  { id: 'fog', name: 'Fog', need: 9, coat: 0x9aa4b1, belly: 0xf2f4f5, collar: 0x7d5ba6 },
  { id: 'magpie', name: 'Magpie', need: 15, coat: 0x23222b, belly: 0xffffff, collar: 0x46b7d9 },
  { id: 'custard', name: 'Custard', need: 21, coat: 0xe8cf8f, belly: 0xfffaf0, collar: 0xc3476b },
  { id: 'exhibit', name: 'Solid gold', need: 30, coat: 0xe2b23c, belly: 0xffe08a, collar: 0xffffff },
];

const newSave = () => ({ version: 1, sound: true, swap: false, coat: 'soot', broken: 0, floors: {} });
const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
const floorOf = id => FLOORS.find(f => f.id === id);
const badgeCount = save => Object.values(save.floors).reduce((n, r) => n + r.swift + r.unseen + r.tidy, 0);
const opened = save => { let n = 0; while (n < FLOORS.length && Object.hasOwn(save.floors, FLOORS[n].id)) n++; return Math.min(n + 1, FLOORS.length); };
// Takes lasting results from stored data into `save`, checking each and keeping the better one.
function takeResults(save, data) {
  if (Number.isInteger(data.broken) && data.broken >= 0 && data.broken < 1e7) save.broken = Math.max(save.broken, data.broken);
  if (!isObject(data.floors)) return;
  for (const [id, r] of Object.entries(data.floors)) {
    if (!floorOf(id) || !isObject(r) || !(r.time > 0 && r.time < 1e5)) continue;
    const old = Object.hasOwn(save.floors, id) ? save.floors[id] : { time: Infinity, swift: false, unseen: false, tidy: false, ghost: false };
    const all = { time: Math.min(old.time, r.time) };
    for (const b of ['swift', 'unseen', 'tidy', 'ghost']) all[b] = old[b] || r[b] === true;
    save.floors[id] = all;
  }
}
function loadSave(data) {
  const save = newSave();
  if (!isObject(data)) return save;
  save.sound = data.sound !== false;
  save.swap = data.swap === true;
  takeResults(save, data);
  const coat = COATS.find(c => c.id === data.coat);
  if (coat && coat.need <= badgeCount(save)) save.coat = coat.id;
  return save;
}
// Adds a finished night. `ghost` is all three badges in one night. Says what is new.
function settle(save, floor, result) {
  const old = Object.hasOwn(save.floors, floor.id) ? { ...save.floors[floor.id] } : null, before = badgeCount(save), open = opened(save);
  const now = badgesFor(floor, result), ghost = now.swift && now.unseen && now.tidy;
  takeResults(save, { floors: { [floor.id]: { time: result.time, ...now, ghost } } });
  save.broken += result.broken;
  const after = badgeCount(save);
  return { now, ghost, old, best: !old || result.time < old.time, fresh: BADGES.filter(b => now[b.id] && !old?.[b.id]).map(b => b.id), opened: opened(save) > open, coats: COATS.filter(c => c.need > before && c.need <= after) };
}
