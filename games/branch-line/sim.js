// Branch Line: the rules. A valley's track (Line), one shift in its signal box (Shift), stars, engines and saves.
// No drawing or browser features. Uses shared/random.js and valleys.js.
//
// A stretch of track (edge) runs from one node to another. `dir` is 1 along it and -1 back. Distances are in map units.
// A train is a head that follows the track, with its body `length` long behind it.

const TICK = 1 / 30;
const GAP = 0.7; // between queueing trains
const CLEAR = 1.05; // how far apart two tracks must be for trains to pass
const REACH = 2.2; // how far apart two signals side by side should be, for fingers
const TOUCH = 0.62; // closer than this is a bump
const BRAKE = 3, PULL = 1.8;
const LOOK = 6; // how far ahead a driver looks
const WARN = 14; // how far ahead a head-on is announced
const NOTICE = 6; // seconds from the first sign of a train until it is due out
const COMPLAINTS = 3; // that close the line
const KINDS = {
  local: { name: 'Local', speed: 2.1, cars: 2, patience: 1 },
  goods: { name: 'Goods', speed: 1.5, cars: 5, patience: 1.2 },
  express: { name: 'Express', speed: 3.1, cars: 2, patience: 0.8 },
};
const lengthOf = kind => 1.15 + KINDS[kind].cars * 0.95;

// ---------------------------------------------------------------- track

class Line {
  constructor(valley) {
    this.valley = valley;
    this.nodes = {};
    this.edges = [];
    this.controls = []; // what the player can work: points and signals
    for (const [id, [x, y, turn]] of Object.entries(valley.nodes)) {
      const a = turn * Math.PI / 180;
      this.nodes[id] = { id, x, y, dx: Math.cos(a), dy: Math.sin(a), sides: { '+': [], '-': [] }, place: valley.places[id] ? { id, ...valley.places[id] } : null };
    }
    for (const text of valley.track) this.lay(text);
    for (const n of Object.values(this.nodes)) this.join(n);
    this.levers();
    for (const text of valley.signals) this.signal(text);
    this.controls.sort((p, q) => p.x - q.x || p.y - q.y).forEach((c, i) => { c.index = i; });
    this.places = Object.values(this.nodes).filter(n => n.place);
    this.crossings = this.findCrossings();
  }
  lay(text) {
    const [p, q] = text.split(' ').map(t => ({ node: this.nodes[t.slice(0, -1)], side: t.slice(-1) }));
    const far = Math.hypot(q.node.x - p.node.x, q.node.y - p.node.y) * 0.4;
    const handle = ({ node, side }) => { const s = side === '+' ? far : -far; return [node.x + node.dx * s, node.y + node.dy * s]; };
    const [ax, ay] = [p.node.x, p.node.y], [bx, by] = handle(p), [cx, cy] = handle(q), [ex, ey] = [q.node.x, q.node.y];
    const fine = [];
    for (let i = 0; i <= 200; i++) {
      const t = i / 200, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      fine.push([a * ax + b * bx + c * cx + d * ex, a * ay + b * by + c * cy + d * ey]);
    }
    let len = 0;
    const sums = fine.map((f, i) => (len += i ? Math.hypot(f[0] - fine[i - 1][0], f[1] - fine[i - 1][1]) : 0));
    // Evenly spaced points, so that a distance finds its place at once.
    const n = Math.ceil(len / 0.2), pts = [];
    for (let i = 0, k = 1; i <= n; i++) {
      const s = len * i / n;
      while (k < 200 && sums[k] < s) k++;
      const t = Math.min(1, Math.max(0, (s - sums[k - 1]) / (sums[k] - sums[k - 1])));
      pts.push([fine[k - 1][0] + (fine[k][0] - fine[k - 1][0]) * t, fine[k - 1][1] + (fine[k][1] - fine[k - 1][1]) * t]);
    }
    const edge = { index: this.edges.length, from: p, to: q, len, pts, signals: { 1: null, [-1]: null } };
    this.edges.push(edge);
    p.node.sides[p.side].push({ edge, dir: 1 }); // how to leave the node on that side
    q.node.sides[q.side].push({ edge, dir: -1 });
  }
  // Works out where two tracks leave a node side by side, which makes it a set of points.
  join(n) {
    for (const side of ['+', '-']) {
      if (n.sides[side].length < 2) continue;
      if (n.legs || n.sides[side].length > 2) throw new Error(`Too much track meets at ${n.id}`);
      n.legs = side;
      const [a, b] = n.sides[side], most = Math.min(a.edge.len, b.edge.len);
      const apart = gap => {
        for (let d = 0; d < most; d += 0.1) {
          const p = this.at(a.edge, a.dir, d), q = this.at(b.edge, b.dir, d);
          if (Math.hypot(p.x - q.x, p.y - q.y) >= gap) return d;
        }
        return null;
      };
      n.foul = apart(CLEAR); // nearer to the points than this, a train is in the way of the other track
      n.wide = apart(REACH) ?? n.foul;
      n.set = this.valley.fixed[n.id] ?? 0;
    }
  }
  // Gives a lever to the points that some train could meet from the single end. The rest only join tracks.
  levers() {
    const seen = new Set(), open = Object.values(this.nodes).filter(n => n.place).map(n => n.sides['+'][0]);
    while (open.length) {
      const { edge, dir } = open.pop(), key = `${edge.index} ${dir}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const { node } = this.end(edge, dir), ways = this.ways(edge, dir);
      if (ways.length < 2) open.push(...ways);
      else if (this.valley.fixed[node.id] !== undefined) open.push(ways[node.set]);
      else {
        open.push(...ways);
        if (!node.control) this.controls.push(node.control = { type: 'points', node, x: node.x, y: node.y });
      }
    }
  }
  signal(text) {
    if (!text.includes('>')) {
      // At the mouth of a station: trains wait inside.
      const n = this.nodes[text], { edge, dir } = n.sides['+'][0];
      n.starter = { type: 'signal', place: n, edge, dir, at: 0, red: false, ...this.at(edge, dir, 0) };
      this.controls.push(n.starter);
      return;
    }
    const [p, q] = text.split('>');
    const edge = this.edges.find(e => (e.from.node.id === p && e.to.node.id === q) || (e.from.node.id === q && e.to.node.id === p));
    const dir = edge.to.node.id === q ? 1 : -1, end = dir === 1 ? edge.to : edge.from;
    // Two signals at the same points stand further back, where the tracks are well apart.
    const pair = end.node.legs === end.side && end.node.sides[end.side].every(w => this.valley.signals.includes(`${this.end(w.edge, w.dir).node.id}>${end.node.id}`));
    const back = end.node.legs === end.side ? (pair ? end.node.wide : end.node.foul) + 0.15 : end.node.legs ? 0.7 : 0.1;
    const s = { type: 'signal', edge, dir, at: edge.len - back, red: false };
    Object.assign(s, this.at(edge, dir, s.at));
    // How much standing room there is behind it, clear of the last points.
    let way = { edge, dir: -dir }, start = this.end(edge, -dir);
    s.room = s.at;
    while (!start.node.legs && !start.node.place) {
      [way] = this.ways(way.edge, way.dir);
      s.room += way.edge.len;
      start = this.end(way.edge, way.dir);
    }
    s.room -= start.node.legs === start.side ? start.node.foul : 0;
    edge.signals[dir] = s;
    this.controls.push(s);
  }
  // The spot `s` along an edge when going in `dir`, and which way that faces.
  at(edge, dir, s) {
    const { pts, len } = edge, n = pts.length - 1;
    const f = Math.min(n, Math.max(0, (dir === 1 ? s : len - s) / len * n)), i = Math.min(n - 1, Math.floor(f)), t = f - i;
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], far = Math.hypot(bx - ax, by - ay) * dir;
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, dx: (bx - ax) / far, dy: (by - ay) / far };
  }
  end(edge, dir) { return dir === 1 ? edge.to : edge.from; }
  // Every way on from the end of an edge.
  ways(edge, dir) {
    const { node, side } = this.end(edge, dir);
    return node.sides[side === '+' ? '-' : '+'];
  }
  // The way on as the points lie now, or null at a place.
  next(edge, dir) {
    const { node } = this.end(edge, dir), ways = this.ways(edge, dir);
    return ways[ways.length > 1 ? node.set : 0] ?? null;
  }
  // The shortest way to a place that keeps going forwards: { steps, length }. Fixed points only lead one way.
  route(edge, dir, to) {
    const key = (e, d) => e.index * 2 + (d === 1 ? 1 : 0);
    this.known ??= new Map();
    const name = `${key(edge, dir)} ${to}`;
    if (this.known.has(name)) return this.known.get(name);
    const best = new Map([[key(edge, dir), { edge, dir, length: edge.len, last: null }]]), open = [...best.values()];
    let found = null;
    while (open.length && !found) {
      open.sort((p, q) => p.length - q.length);
      const now = open.shift();
      const { node } = this.end(now.edge, now.dir);
      if (node.id === to) { found = now; break; }
      let ways = this.ways(now.edge, now.dir);
      if (ways.length > 1 && !node.control) ways = [ways[node.set]];
      for (const w of ways) {
        const k = key(w.edge, w.dir), length = now.length + w.edge.len;
        if (best.has(k) && best.get(k).length <= length) continue;
        const step = { ...w, length, last: now };
        best.set(k, step);
        open.push(step);
      }
    }
    let result = null;
    if (found) {
      const steps = [];
      for (let s = found; s; s = s.last) steps.unshift({ edge: s.edge, dir: s.dir });
      result = { steps, length: found.length };
    }
    this.known.set(name, result);
    return result;
  }
  // Pairs of edges that cross on the level, and where: on the map, and how far along each.
  findCrossings() {
    const found = [];
    for (const a of this.edges) for (const b of this.edges) {
      if (b.index <= a.index) continue;
      if ([a.from.node, a.to.node].some(n => n === b.from.node || n === b.to.node)) continue;
      let near = null;
      a.pts.forEach((p, i) => b.pts.forEach((q, j) => {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < 0.2 && (!near || d < near.d)) near = { d, x: p[0], y: p[1], atA: a.len * i / (a.pts.length - 1), atB: b.len * j / (b.pts.length - 1) };
      }));
      if (near) found.push({ a, b, ...near });
    }
    return found;
  }
}

// ---------------------------------------------------------------- timetable

// Trains one after another, busier as the day goes on. The same seed gives the same day.
class Timetable {
  constructor(valley, seed) {
    this.valley = valley;
    this.chance = dice(seed);
    this.count = 0;
    this.time = 1.5;
    this.last = null;
  }
  next() {
    const { trains, gap, services } = this.valley, { chance } = this;
    if (this.count) {
      const part = this.count / trains;
      const base = part < 1 ? gap[0] + (gap[1] - gap[0]) * part : gap[1] * Math.max(0.4, 1 - (part - 1) * 0.22);
      this.time += base * (0.75 + chance.upTo(51) / 100);
    }
    // Goods and expresses wait until the player has found their feet.
    const open = services.filter(s => this.count >= (s[4] ?? 0) && !(this.last && s[0] === this.last[0] && s[1] === this.last[1]));
    let pick = chance.upTo(open.reduce((sum, s) => sum + s[3], 0));
    const service = open.find(s => (pick -= s[3]) < 0);
    this.last = service;
    this.count++;
    return { from: service[0], to: service[1], kind: service[2], due: Math.round((this.time + NOTICE) * 10) / 10 };
  }
}

// ---------------------------------------------------------------- a shift

class Shift {
  // `overtime` goes on until the line is closed.
  constructor(valley, { overtime = false, seed = hash(`branch-line ${valley.id} ${valley.day}`) } = {}) {
    this.valley = valley;
    this.line = new Line(valley);
    this.overtime = overtime;
    this.table = new Timetable(valley, seed);
    this.coming = this.table.next(); // the next train to be announced
    this.time = 0;
    this.trains = [];
    this.yard = []; // announced, but not out yet
    this.phase = 'play'; // or 'done' or 'closed'
    this.home = this.onTime = this.lost = this.bumps = this.complaints = this.serial = 0;
    this.events = [];
  }
  get total() { return this.overtime ? Infinity : this.valley.trains; }

  work(control) {
    if (this.phase !== 'play') return;
    if (control.type === 'signal') {
      control.red = !control.red;
      this.events.push({ type: 'signal', control });
    } else {
      control.waiting = !control.waiting;
      this.movePoints(control);
      if (control.waiting) this.events.push({ type: 'wait', control });
    }
  }
  // Points never move under a train. They wait until it has gone.
  movePoints(c) {
    if (!c.waiting || this.blocked(c.node)) return;
    c.waiting = false;
    c.node.set = 1 - c.node.set;
    this.events.push({ type: 'points', control: c });
  }
  blocked(node) {
    const legs = node.sides[node.legs], stem = node.sides[node.legs === '+' ? '-' : '+'][0];
    return this.trains.some(t => this.parts(t).some(p => {
      const on = (way, reach) => p.edge === way.edge && (way.dir === p.dir ? p.tail : p.edge.len - p.head) < reach;
      return on(stem, 0.35) || on(legs[0], 0.5) || on(legs[1], 0.5);
    }));
  }

  // The stretches a train is standing on, nearest its head first: from `tail` to `head`, measured the way it goes.
  parts(t) {
    const list = [];
    let left = t.length, head = t.at;
    for (let i = t.trail.length - 1; i >= 0 && left > 0; i--) {
      const { edge, dir } = t.trail[i];
      const tail = Math.max(0, head - left);
      if (tail < edge.len) list.push({ edge, dir, tail, head: Math.min(head, edge.len) });
      left -= head - tail;
      if (i) head = t.trail[i - 1].edge.len;
    }
    return list;
  }
  // Where the train is `back` behind its head, or null while that part is indoors.
  spot(t, back, at = t.at) {
    let s = at - back;
    for (let i = t.trail.length - 1; i >= 0; i--) {
      const { edge, dir } = t.trail[i];
      if (s > edge.len) return null;
      if (s >= 0) return this.line.at(edge, dir, s);
      if (i) s += t.trail[i - 1].edge.len;
    }
    return null;
  }
  // The track ahead of a train as the points lie: `start` is how far off each stretch begins.
  ahead(t, far) {
    const list = [];
    let way = t.trail[t.trail.length - 1], start = -t.at;
    while (way && start < far && list.length < 20) {
      list.push({ edge: way.edge, dir: way.dir, start });
      start += way.edge.len;
      way = this.line.next(way.edge, way.dir);
    }
    return list;
  }
  // How far a train goes before a signal could stop it, as { edge, dir, start } with where each stretch `stop`s.
  committed(t) {
    const list = [], brake = t.speed * t.speed / (2 * BRAKE);
    for (const part of this.ahead(t, 60)) {
      const s = part.edge.signals[part.dir];
      if (s && part.start + s.at >= brake - 0.1) {
        list.push({ ...part, stop: s.at });
        break;
      }
      list.push({ ...part, stop: part.edge.len });
    }
    return list;
  }

  // How far the train may go.
  limit(t, bodies) {
    let limit = Infinity;
    const brake = t.speed * t.speed / (2 * BRAKE);
    for (const { edge, dir, start } of this.ahead(t, LOOK)) {
      const signal = edge.signals[dir];
      if (signal?.red) {
        const far = start + signal.at;
        // Too late to stop for it: the driver carries on.
        if (far >= -0.01 && far >= brake - 0.12) limit = Math.min(limit, Math.max(0, far));
      }
      for (const [u, parts] of bodies) {
        if (u === t) continue;
        for (const p of parts) {
          if (p.edge !== edge) continue;
          const same = p.dir === dir;
          if (!same && !u.wreck) continue;
          const tail = start + (same ? p.tail : edge.len - p.head);
          if (tail > -0.3) limit = Math.min(limit, Math.max(0, tail - GAP));
        }
      }
      const { node, side } = this.line.end(edge, dir);
      if (!node.legs) continue;
      if (side === node.legs) {
        // Two tracks become one: whoever is nearer goes first.
        const mine = start + edge.len - node.foul;
        if (mine < -0.01) continue;
        const other = node.sides[side].find(w => w.edge !== edge);
        for (const [u, parts] of bodies) {
          if (u === t) continue;
          // The end of a train that has just turned off the other way is in the way too.
          if (parts.some(q => q.edge === other.edge && q.dir === other.dir && q.tail < node.foul - 0.2)) limit = Math.min(limit, Math.max(0, mine));
          const p = parts.find(q => q.edge === other.edge && q.dir === -other.dir);
          if (!p) continue;
          const theirs = p.edge.len - node.foul - p.head;
          const held = p.edge.signals[p.dir]?.red && theirs > 0;
          // With room to spare for rounding: if both thought the other was first, both would wait for ever.
          const first = Math.abs(theirs - mine) < 0.05 ? u.id < t.id : theirs < mine;
          if (theirs < -0.01 || (!held && theirs < 3 && first)) limit = Math.min(limit, Math.max(0, mine));
        }
      } else {
        // One track becomes two: let the end of a train on the other one get clear.
        const way = this.line.next(edge, dir), other = node.sides[node.legs].find(w => w !== way);
        const mine = start + edge.len - 0.4;
        if (mine < -0.01) continue;
        for (const [u, parts] of bodies) if (u !== t && parts.some(p => p.edge === other.edge && p.dir === other.dir && p.tail < node.foul)) limit = Math.min(limit, Math.max(0, mine));
      }
    }
    return limit;
  }

  // A stationmaster lets nothing out while something is on its way in, or when there is no room to stand at the next signal.
  // So trains never block each other for good while the points are set right.
  mayLeave(t) {
    if (this.line.nodes[t.from].starter?.red) return false;
    const last = u => u.trail[u.trail.length - 1];
    if (this.trains.some(u => u.arrived && this.line.end(last(u).edge, last(u).dir).node.id === t.from)) return false;
    const mine = this.committed(t), aim = p => p.edge.signals[p.dir] && p.stop < p.edge.len ? p.edge.signals[p.dir] : null;
    if (this.trains.some(u => this.parts(u).some(p => p.edge === mine[0].edge && p.tail < GAP))) return false;
    const next = aim(mine[mine.length - 1]);
    if (next) {
      const before = this.trains.filter(u => !u.wreck && !u.arrived && aim(this.committed(u).at(-1)) === next);
      if (before.length && before.reduce((sum, u) => sum + u.length + GAP, t.length) > next.room) return false;
    }
    return !this.trains.some(u => !u.wreck && !u.arrived && this.committed(u).some(p => mine.some(q => {
      if (q.edge !== p.edge || q.dir === p.dir) return false;
      if (Math.max(0, -p.start) >= p.stop || p.edge.len - p.stop >= q.stop) return false;
      // Something further off does not matter if this train will be out of its way in good time.
      const clear = q.stop < q.edge.len ? Infinity : (q.start + q.edge.len + t.length) / KINDS[t.kind].speed + 2;
      return p.start / KINDS[u.kind].speed < clear;
    })));
  }
  allowance(from, to, kind) {
    const start = this.line.nodes[from].sides['+'][0], k = KINDS[kind];
    const route = this.line.route(start.edge, start.dir, to);
    return (route.length / k.speed) * 1.3 + 11 * k.patience;
  }

  step() {
    if (this.phase !== 'play') return;
    this.time += TICK;
    while (this.coming && this.time >= this.coming.due - NOTICE) this.announce();
    const out = new Set();
    for (const t of [...this.yard]) {
      if (out.has(t.from)) continue; // one at a time, in order
      out.add(t.from);
      if (this.time < t.due || !this.mayLeave(t)) continue;
      this.yard.splice(this.yard.indexOf(t), 1);
      this.trains.push(t);
      this.events.push({ type: 'out', train: t });
    }
    const bodies = new Map(this.trains.map(t => [t, this.parts(t)]));
    for (const t of this.trains) {
      if (t.wreck) { t.wreck -= TICK; continue; }
      const limit = t.arrived ? Infinity : this.limit(t, bodies);
      const top = Math.min(KINDS[t.kind].speed, Math.sqrt(2 * BRAKE * limit));
      t.speed = top < t.speed ? Math.max(top, t.speed - BRAKE * 1.6 * TICK) : Math.min(top, t.speed + PULL * TICK);
      if (t.speed * TICK > limit) { t.at += limit; t.speed = 0; } else t.at += t.speed * TICK;
      this.follow(t);
      bodies.set(t, this.parts(t));
    }
    for (const t of [...this.yard, ...this.trains]) {
      // It goes on complaining, so a shift always ends, even if two trains are stuck for good.
      if (!t.arrived && !t.wreck && this.time - t.due > t.allowed * (2.2 + t.fed * 1.2)) {
        t.fed++;
        this.complain('fed', { train: t });
      }
    }
    this.meet();
    this.trains = this.trains.filter(t => !(t.wreck <= 0 && t.wreck !== 0) && !(t.arrived && t.at - t.length > t.trail[t.trail.length - 1].edge.len));
    for (const c of this.line.controls) if (c.waiting) this.movePoints(c);
    if (this.complaints >= COMPLAINTS) this.finish('closed');
    else if (!this.coming && !this.yard.length && this.trains.every(t => t.arrived)) this.finish('done');
  }
  finish(phase) {
    this.phase = phase;
    this.events.push({ type: phase });
  }
  announce() {
    const { from, to, kind, due } = this.coming;
    const t = { id: ++this.serial, from, to, kind, due, allowed: this.allowance(from, to, kind), length: lengthOf(kind), trail: [this.line.nodes[from].sides['+'][0]], at: 0, speed: 0, wreck: 0, arrived: false, fed: 0 };
    this.yard.push(t);
    this.events.push({ type: 'due', train: t });
    this.coming = this.table.count < this.total ? this.table.next() : null;
  }
  follow(t) {
    let { edge, dir } = t.trail[t.trail.length - 1];
    while (!t.arrived && t.at >= edge.len) {
      const { node } = this.line.end(edge, dir);
      if (node.place) { this.arrive(t, node); return; }
      const way = this.line.next(edge, dir);
      t.at -= edge.len;
      t.trail.push(way);
      ({ edge, dir } = way);
      while (t.trail.length > 12) t.trail.shift();
    }
  }
  arrive(t, node) {
    t.arrived = true;
    if (node.id !== t.to) {
      this.lost++;
      this.complain('wrong', { train: t, node });
      return;
    }
    this.home++;
    const prompt = this.time - t.due <= t.allowed;
    if (prompt) this.onTime++;
    this.events.push({ type: 'home', train: t, node, prompt });
  }
  complain(type, more) {
    this.complaints++;
    this.events.push({ type, ...more });
  }
  // Points along the bodies of trains that are out in the open.
  dots(t) {
    const list = [];
    for (let back = 0; back <= t.length; back += 0.45) {
      const p = this.spot(t, back);
      if (p) list.push(p);
    }
    return list;
  }
  meet() {
    const dots = this.trains.map(t => this.dots(t));
    for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
      const t = this.trains[i], u = this.trains[j];
      if (t.wreck && u.wreck) continue;
      const hit = dots[i].find(p => dots[j].some(q => Math.abs(p.x - q.x) < TOUCH && Math.hypot(p.x - q.x, p.y - q.y) < TOUCH));
      if (!hit) continue;
      for (const w of [t, u]) if (!w.wreck) { w.wreck = 3.5; w.speed = 0; if (!w.arrived) this.lost++; }
      this.bumps++;
      this.complain('bump', { x: hit.x, y: hit.y, trains: [t, u] });
    }
  }
  // Trains that will meet as signals and points stand now, judging by how long each will be on a stretch or a crossing.
  danger() {
    const found = new Set(), paths = [], { crossings } = this.line;
    for (const t of this.trains) {
      if (t.wreck || t.arrived) continue;
      const { speed } = KINDS[t.kind], uses = [], over = [];
      // The end of the train may still be on the stretches behind it.
      let back = -t.at;
      const parts = this.parts(t).slice(1).map(({ edge, dir }) => ({ edge, dir, start: back -= edge.len }));
      for (const p of [...parts, ...this.ahead(t, WARN)]) {
        const s = p.edge.signals[p.dir], stops = s?.red && p.start + s.at >= -0.01;
        const when = (from, to, stay) => ({ in: Math.max(0, p.start + from) / speed, out: stay ? Infinity : (p.start + to + t.length) / speed });
        uses.push({ edge: p.edge, dir: p.dir, tail: Math.max(0, -p.start), head: stops ? s.at : p.edge.len, ...when(0, p.edge.len, stops) });
        crossings.forEach((c, i) => {
          if (c.a !== p.edge && c.b !== p.edge) return;
          const along = c.a === p.edge ? c.atA : c.atB, at = p.dir === 1 ? along : p.edge.len - along;
          if (p.start + at + t.length > -0.6 && !(stops && at > s.at)) over.push({ i, ...when(at - 0.7, at + 0.7, stops && s.at - t.length < at) });
        });
        if (stops) break;
        // Points: a train joining from one track and another turning off to the other one touch if they are there together.
        const { node, side } = this.line.end(p.edge, p.dir);
        if (!node.legs) continue;
        const joins = side === node.legs, foul = node.foul - 0.3;
        if (p.start + p.edge.len + t.length + foul > 0) over.push({ i: node, joins, ...when(p.edge.len - (joins ? foul : 0), p.edge.len + (joins ? 0 : foul), false) });
      }
      paths.push({ t, uses, over });
    }
    const both = (p, q) => p.in < q.out && q.in < p.out && Math.min(p.in, q.in) < 7;
    paths.forEach((a, i) => paths.slice(i + 1).forEach(b => {
      const headOn = a.uses.some(p => b.uses.some(q => p.edge === q.edge && p.dir !== q.dir && p.tail < p.edge.len - q.tail && p.head > p.edge.len - q.head && both(p, q)));
      if (headOn || a.over.some(p => b.over.some(q => p.i === q.i && (p.joins === undefined || p.joins !== q.joins) && both(p, q)))) { found.add(a.t); found.add(b.t); }
    }));
    return found;
  }
}

// ---------------------------------------------------------------- stars, engines and saves

// What a finished day is worth: 1 for keeping the line open, more for being on time.
const starsFor = shift => {
  if (shift.phase !== 'done') return 0;
  const part = shift.onTime / shift.valley.trains;
  return part >= 0.85 && !shift.complaints ? 3 : part >= 0.65 ? 2 : 1;
};

const ENGINES = [
  { id: 'pippin', name: 'Pippin', need: 0, body: 0x2f6b4f, trim: 0xe9c46a },
  { id: 'marigold', name: 'Marigold', need: 4, body: 0xd98a1f, trim: 0x43291a },
  { id: 'magpie', name: 'Magpie', need: 8, body: 0x26282e, trim: 0xf4f1e6 },
  { id: 'damson', name: 'Damson', need: 13, body: 0x6b2f5c, trim: 0xe7b7c8 },
  { id: 'kingfisher', name: 'Kingfisher', need: 18, body: 0x127a94, trim: 0xf07f3c },
  { id: 'brass', name: 'Old Brass', need: 24, body: 0xc9a23a, trim: 0x7d2a1d },
];

const starCount = save => Object.values(save.valleys).reduce((n, v) => n + v.stars, 0);
// How many valleys are open: every one with a star opens the next.
const opened = save => {
  let n = 1;
  while (n < VALLEYS.length && save.valleys[VALLEYS[n - 1].id]?.stars) n++;
  return n;
};
const whole = (n, most) => (Number.isInteger(n) && n > 0 ? Math.min(n, most) : 0);
// Takes the better of what is saved and what is stored, checking every value.
function takeResults(save, data) {
  save.trains = Math.max(save.trains, whole(data.trains, 1e9));
  const stored = data.valleys && typeof data.valleys === 'object' ? data.valleys : {};
  for (const v of VALLEYS) {
    const was = Object.hasOwn(stored, v.id) ? stored[v.id] : null;
    if (!was || typeof was !== 'object') continue;
    const stars = whole(was.stars, 3), onTime = whole(was.onTime, v.trains), overtime = whole(was.overtime, 1e6);
    if (!stars) continue; // overtime needs a finished day
    const now = save.valleys[v.id] ??= { stars: 0, onTime: 0, overtime: 0 };
    now.stars = Math.max(now.stars, stars);
    now.onTime = Math.max(now.onTime, onTime);
    now.overtime = Math.max(now.overtime, overtime);
  }
}
function loadSave(data) {
  const save = { version: 1, sound: true, engine: 'pippin', trains: 0, valleys: {} };
  if (!data) return save;
  save.sound = data.sound !== false;
  takeResults(save, data);
  if (ENGINES.some(e => e.id === data.engine && e.need <= starCount(save))) save.engine = data.engine;
  return save;
}
// Writes a finished shift into the save. Returns what is new.
function settle(save, shift) {
  const { id } = shift.valley, old = save.valleys[id] ? { ...save.valleys[id] } : null;
  const starsBefore = starCount(save), openBefore = opened(save);
  save.trains += shift.home;
  const stars = shift.overtime ? 0 : starsFor(shift);
  let best = false;
  if (shift.overtime) {
    if (old && shift.home > old.overtime) { save.valleys[id].overtime = shift.home; best = true; }
  } else if (stars) {
    const now = save.valleys[id] ??= { stars: 0, onTime: 0, overtime: 0 };
    best = shift.onTime > now.onTime;
    now.stars = Math.max(now.stars, stars);
    now.onTime = Math.max(now.onTime, shift.onTime);
  }
  return { old, stars, best, opened: opened(save) > openBefore, engines: ENGINES.filter(e => e.need > starsBefore && e.need <= starCount(save)) };
}
