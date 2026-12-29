// Deadweight: rigid bodies in a flat plane. No drawing, no browser features, and nothing about ships or cargo.
//
// Metres, seconds and tonnes; y is up and angles grow anticlockwise. A body is made of convex parts, which are
// either a list of corners [[x, y], ...] in anticlockwise order, or a disc { x, y, r }.
//
// Each step finds the contacts once, then solves them in several short substeps with slightly springy contacts
// ("soft step", as in Box2D 3). That is what keeps a tall stack still. Always step by TICK, never by a frame's time.

const TICK = 1 / 60;
const SUBSTEPS = 20;
const HERTZ = 192; // how stiff contacts are. Raising it, or lowering SUBSTEPS, makes tall stacks fall
const GRAVITY = 10;
const NEAR = 0.02; // contacts are made this far ahead of touching
const PUSH_OUT = 3; // the fastest that bodies pushed into each other are parted, in m/s
const BOUNCE_FROM = 1; // slower knocks than this do not bounce

const partOf = shape => {
  if (!Array.isArray(shape)) return { r: shape.r, points: [[shape.x ?? 0, shape.y ?? 0]] };
  return { r: 0, points: shape.map(p => [...p]) };
};
// Area, middle and resistance to turning of one part, about the origin.
const measure = part => {
  if (part.r) {
    const [[x, y]] = part.points, area = Math.PI * part.r ** 2;
    return { area, x, y, turn: area * (part.r ** 2 / 2 + x * x + y * y) };
  }
  let area = 0, x = 0, y = 0, turn = 0;
  part.points.forEach(([ax, ay], i) => {
    const [bx, by] = part.points[(i + 1) % part.points.length];
    const c = ax * by - bx * ay;
    area += c / 2;
    x += (c * (ax + bx)) / 6;
    y += (c * (ay + by)) / 6;
    turn += (c * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by)) / 12;
  });
  return { area, x: x / area, y: y / area, turn };
};

class Body {
  constructor(shapes, { density = 1, grip = 0.6, bounce = 0, x = 0, y = 0, a = 0, mass, inertia, middle } = {}) {
    this.parts = shapes.map(partOf);
    const all = this.parts.map(measure);
    const area = all.reduce((n, p) => n + p.area, 0);
    // The point of the shape that the body turns about, in the coordinates it was drawn in.
    this.middle = middle ?? { x: all.reduce((n, p) => n + p.area * p.x, 0) / area, y: all.reduce((n, p) => n + p.area * p.y, 0) / area };
    const { x: mx, y: my } = this.middle;
    this.mass = mass ?? area * density;
    this.inertia = inertia ?? (all.reduce((n, p) => n + p.turn, 0) - area * (mx * mx + my * my)) * density;
    this.im = 1 / this.mass;
    this.ii = 1 / this.inertia;
    this.radius = 0;
    for (const p of this.parts) {
      for (const q of p.points) { q[0] -= mx; q[1] -= my; this.radius = Math.max(this.radius, Math.hypot(q[0], q[1]) + p.r); }
      p.normals = p.r ? [] : p.points.map(([ax, ay], i) => {
        const [bx, by] = p.points[(i + 1) % p.points.length], long = Math.hypot(bx - ax, by - ay);
        return [(by - ay) / long, (ax - bx) / long];
      });
      p.wp = p.points.map(() => [0, 0]);
      p.wn = p.normals.map(() => [0, 0]);
      p.box = [0, 0, 0, 0];
    }
    Object.assign(this, { grip, bounce, x, y, a, vx: 0, vy: 0, w: 0, fx: 0, fy: 0, torque: 0, dx: 0, dy: 0, da: 0, dc: 1, ds: 0 });
    this.place();
  }
  // Works out where the corners are now, relative to the world.
  place() {
    const c = Math.cos(this.a), s = Math.sin(this.a);
    this.c = c;
    this.s = s;
    for (const p of this.parts) {
      let l = Infinity, b = Infinity, r = -Infinity, t = -Infinity;
      p.points.forEach(([x, y], i) => {
        const wx = this.x + c * x - s * y, wy = this.y + s * x + c * y;
        p.wp[i][0] = wx;
        p.wp[i][1] = wy;
        l = Math.min(l, wx); r = Math.max(r, wx); b = Math.min(b, wy); t = Math.max(t, wy);
      });
      p.normals.forEach(([x, y], i) => { p.wn[i][0] = c * x - s * y; p.wn[i][1] = s * x + c * y; });
      p.box[0] = l - p.r; p.box[1] = b - p.r; p.box[2] = r + p.r; p.box[3] = t + p.r;
    }
  }
  get left() { return Math.min(...this.parts.map(p => p.box[0])); }
  get right() { return Math.max(...this.parts.map(p => p.box[2])); }
  get bottom() { return Math.min(...this.parts.map(p => p.box[1])); }
  get top() { return Math.max(...this.parts.map(p => p.box[3])); }
  // A point fixed to the world, as this body sees it, and the other way round.
  toLocal(x, y) { const dx = x - this.x, dy = y - this.y; return [this.c * dx + this.s * dy, this.c * dy - this.s * dx]; }
  toWorld(x, y) { return [this.x + this.c * x - this.s * y, this.y + this.s * x + this.c * y]; }
}

// The side of `a` that is furthest from `b`, and how far.
const furthest = (a, b) => {
  let best = -Infinity, side = 0;
  for (let i = 0; i < a.wn.length; i++) {
    const [nx, ny] = a.wn[i], [px, py] = a.wp[i];
    let low = Infinity;
    for (const [x, y] of b.wp) { const d = (x - px) * nx + (y - py) * ny; if (d < low) low = d; }
    if (low > best) { best = low; side = i; }
  }
  return [best, side];
};

// Each of these gives { nx, ny, at: [[x, y, gap, id], ...] } with the normal pointing from `a` to `b`, or null.
const discs = (a, b) => {
  const [[ax, ay]] = a.wp, [[bx, by]] = b.wp;
  const far = Math.hypot(bx - ax, by - ay), gap = far - a.r - b.r;
  if (gap > NEAR) return null;
  const nx = far > 1e-9 ? (bx - ax) / far : 0, ny = far > 1e-9 ? (by - ay) / far : 1;
  return { nx, ny, at: [[ax + nx * (a.r + gap / 2), ay + ny * (a.r + gap / 2), gap, 0]] };
};
const cornersAndDisc = (a, b) => {
  const [gap, side] = furthest(a, b);
  if (gap - b.r > NEAR) return null;
  const [[x, y]] = b.wp, p = a.wp[side], q = a.wp[(side + 1) % a.wp.length];
  const along = ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2);
  let [nx, ny] = a.wn[side], away = gap;
  if (gap > 1e-9 && (along < 0 || along > 1)) {
    const c = along < 0 ? p : q;
    away = Math.hypot(x - c[0], y - c[1]);
    if (away - b.r > NEAR) return null;
    nx = (x - c[0]) / away;
    ny = (y - c[1]) / away;
  }
  const between = (away + b.r) / 2; // halfway between the two surfaces
  return { nx, ny, at: [[x - nx * between, y - ny * between, away - b.r, 0]] };
};
const corners = (a, b) => {
  const [ga, sa] = furthest(a, b);
  if (ga > NEAR) return null;
  const [gb, sb] = furthest(b, a);
  if (gb > NEAR) return null;
  // Prefer the same body's side from step to step, or resting boxes would flicker between the two.
  const flip = gb > ga + 0.002;
  const [f, g, side] = flip ? [b, a, sb] : [a, b, sa];
  const [nx, ny] = f.wn[side], p = f.wp[side], q = f.wp[(side + 1) % f.wp.length];
  let other = 0, least = Infinity;
  g.wn.forEach(([x, y], i) => { const d = x * nx + y * ny; if (d < least) { least = d; other = i; } });
  const tx = -ny, ty = nx; // along the side, from p to q
  const low = p[0] * tx + p[1] * ty, high = q[0] * tx + q[1] * ty;
  const next = (other + 1) % g.wp.length;
  let ends = [[...g.wp[other], other], [...g.wp[next], next]];
  let [u, v] = ends.map(([x, y]) => x * tx + y * ty); // u is the higher one, as the sides run opposite ways
  if (v > high || u < low) return null;
  const cut = (at, id) => { const k = (at - u) / (v - u || 1); return [ends[0][0] + (ends[1][0] - ends[0][0]) * k, ends[0][1] + (ends[1][1] - ends[0][1]) * k, id]; };
  const first = u > high ? cut(high, 100) : ends[0], second = v < low ? cut(low, 101) : ends[1];
  const at = [];
  for (const [x, y, id] of [first, second]) {
    const gap = (x - p[0]) * nx + (y - p[1]) * ny;
    if (gap <= NEAR) at.push([x - (nx * gap) / 2, y - (ny * gap) / 2, gap, (flip ? 1e6 : 0) + side * 1000 + id]);
  }
  return at.length ? { nx: flip ? -nx : nx, ny: flip ? -ny : ny, at } : null;
};
const meet = (a, b) => {
  if (a.r && b.r) return discs(a, b);
  if (b.r) return cornersAndDisc(a, b);
  if (a.r) { const m = cornersAndDisc(b, a); if (m) { m.nx = -m.nx; m.ny = -m.ny; } return m; }
  return corners(a, b);
};

// How springy contacts are. They settle at `hertz` and are heavily damped, so nothing rings.
const spring = (hertz, h) => {
  const o = 2 * Math.PI * hertz, a = 20 + h * o, b = h * o * a, c = 1 / (1 + b);
  return { rate: o / a, hard: b * c, give: c };
};

class Space {
  constructor() {
    this.bodies = [];
    this.contacts = new Map();
    this.knocks = []; // { a, b, x, y, hard } for bodies that have just met
  }
  add(body) {
    body.key = this.last = (this.last ?? 0) + 1;
    this.bodies.push(body);
    return body;
  }
  remove(body) {
    this.bodies.splice(this.bodies.indexOf(body), 1);
    for (const [key, c] of this.contacts) if (c.a === body || c.b === body) this.contacts.delete(key);
  }
  touching(body) {
    return [...this.contacts.values()].filter(c => (c.a === body || c.b === body) && c.points.some(p => p.push > 0)).map(c => (c.a === body ? c.b : c.a));
  }
  find() {
    const { bodies } = this, old = this.contacts;
    this.contacts = new Map();
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      const reach = a.radius + b.radius + NEAR;
      if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > reach * reach) continue;
      for (let m = 0; m < a.parts.length; m++) for (let n = 0; n < b.parts.length; n++) {
        const p = a.parts[m], q = b.parts[n];
        if (p.box[0] > q.box[2] + NEAR || q.box[0] > p.box[2] + NEAR || p.box[1] > q.box[3] + NEAR || q.box[1] > p.box[3] + NEAR) continue;
        const hit = meet(p, q);
        if (!hit) continue;
        const key = `${a.key}.${m}:${b.key}.${n}`;
        const { nx, ny } = hit, was = old.get(key);
        const points = hit.at.map(([x, y, gap, id]) => {
          const ax = x - a.x, ay = y - a.y, bx = x - b.x, by = y - b.y;
          const an = ax * ny - ay * nx, bn = bx * ny - by * nx, at = ax * nx + ay * ny, bt = bx * nx + by * ny;
          const same = was?.points.find(o => o.id === id);
          const closing = (b.vx - b.w * by - a.vx + a.w * ay) * nx + (b.vy + b.w * bx - a.vy - a.w * ax) * ny;
          return { id, x, y, ax, ay, bx, by, gap, base: gap - (bx - ax) * nx - (by - ay) * ny, closing, push: same?.push ?? 0, rub: same?.rub ?? 0, most: 0,
            mn: 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn), mt: 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt) };
        });
        const cross = p => [p.ax * ny - p.ay * nx, p.bx * ny - p.by * nx];
        let k = 0;
        if (points[1]) { const [a1, b1] = cross(points[0]), [a2, b2] = cross(points[1]); k = a.im + b.im + a.ii * a1 * a2 + b.ii * b1 * b2; }
        this.contacts.set(key, { a, b, k, nx, ny, points, fresh: !was, grip: Math.sqrt(a.grip * b.grip), bounce: Math.max(a.bounce, b.bounce), rolls: p.r || q.r ? 0.012 : 0, roll: was?.roll ?? 0, mr: 1 / (a.ii + b.ii) });
      }
    }
  }
  step() {
    const h = TICK / SUBSTEPS;
    const soft = spring(HERTZ, h);
    const { bodies } = this;
    this.find();
    const contacts = [...this.contacts.values()];
    for (const b of bodies) b.dx = b.dy = b.da = b.ds = 0, b.dc = 1;
    for (let n = 0; n < SUBSTEPS; n++) {
      for (const b of bodies) {
        b.vx += h * b.fx * b.im;
        if (b.im) b.vy += h * (b.fy * b.im - GRAVITY);
        b.w += h * b.torque * b.ii;
      }
      for (const c of contacts) this.warm(c);
      this.pass(contacts, n, h, soft);
      for (const b of bodies) {
        b.dx += h * b.vx;
        b.dy += h * b.vy;
        b.da += h * b.w;
        b.dc = Math.cos(b.da);
        b.ds = Math.sin(b.da);
      }
      this.pass(contacts, n, h, null);
    }
    for (const c of contacts) this.rebound(c);
    this.knocks = [];
    for (const c of contacts) if (c.fresh) {
      const p = c.points.reduce((m, q) => (q.most > m.most ? q : m));
      if (p.most > 0 && p.closing < -0.4) this.knocks.push({ a: c.a, b: c.b, x: p.x, y: p.y, hard: -p.closing });
    }
    for (const b of bodies) {
      b.x += b.dx;
      b.y += b.dy;
      b.a += b.da;
      b.fx = b.fy = b.torque = 0;
      b.place();
    }
  }
  // Contacts are solved one after another, so whatever comes first pulls a little harder. Turning the order round every
  // time evens that out. Without it a straight tower slowly leans and falls.
  pass(contacts, n, h, soft) {
    if (n % 2) for (let i = contacts.length - 1; i >= 0; i--) this.solve(contacts[i], h, soft);
    else for (let i = 0; i < contacts.length; i++) this.solve(contacts[i], h, soft);
  }
  push(c, p, x, y) {
    const { a, b } = c;
    a.vx -= x * a.im; a.vy -= y * a.im; a.w -= (p.ax * y - p.ay * x) * a.ii;
    b.vx += x * b.im; b.vy += y * b.im; b.w += (p.bx * y - p.by * x) * b.ii;
  }
  set(c, p, to) {
    const d = to - p.push;
    p.push = to;
    if (to > p.most) p.most = to;
    this.push(c, p, d * c.nx, d * c.ny);
  }
  warm(c) {
    for (const p of c.points) this.push(c, p, p.push * c.nx - p.rub * c.ny, p.push * c.ny + p.rub * c.nx);
    c.a.w -= c.roll * c.a.ii;
    c.b.w += c.roll * c.b.ii;
  }
  solve(c, h, soft) {
    const { a, b, nx, ny } = c;
    const dx = b.dx - a.dx, dy = b.dy - a.dy;
    for (const p of c.points) {
      const gap = p.base + (dx + b.dc * p.bx - b.ds * p.by - a.dc * p.ax + a.ds * p.ay) * nx + (dy + b.ds * p.bx + b.dc * p.by - a.ds * p.ax - a.dc * p.ay) * ny;
      p.bias = p.give = 0;
      if (gap > 0) p.bias = gap / h;
      else if (soft) { p.bias = Math.max(soft.rate * gap, -PUSH_OUT); p.give = soft.give / (soft.hard * p.mn); }
      p.v = (b.vx - b.w * p.by - a.vx + a.w * p.ay) * nx + (b.vy + b.w * p.bx - a.vy - a.w * p.ax) * ny;
    }
    const [p, q] = c.points;
    if (!q) this.set(c, p, Math.max(0, p.push - (p.v + p.bias + p.give * p.push) / (1 / p.mn + p.give)));
    else {
      // Both ends of a flat contact at once: find pushes that are not negative and leave neither end closing.
      const k = c.k, k1 = 1 / p.mn + p.give, k2 = 1 / q.mn + q.give;
      const r1 = p.v + p.bias - p.push / p.mn - k * q.push, r2 = q.v + q.bias - q.push / q.mn - k * p.push;
      const det = k1 * k2 - k * k;
      let x = (k * r2 - k2 * r1) / det, y = (k * r1 - k1 * r2) / det;
      if (!(x >= 0 && y >= 0) || det < 1e-9 * k1 * k2) {
        x = Math.max(0, -r1 / k1);
        y = 0;
        if (k * x + r2 < 0) {
          y = Math.max(0, -r2 / k2);
          x = 0;
          if (k * y + r1 < 0) { x = -r1 / (k1 + k); y = -r2 / (k2 + k); } // only by rounding
          x = Math.max(0, x);
          y = Math.max(0, y);
        }
      }
      this.set(c, p, x);
      this.set(c, q, y);
    }
    if (c.rolls) {
      const most = c.rolls * c.points[0].push, to = Math.max(-most, Math.min(most, c.roll - c.mr * (b.w - a.w)));
      a.w -= (to - c.roll) * a.ii;
      b.w += (to - c.roll) * b.ii;
      c.roll = to;
    }
    for (const p of c.points) {
      const v = (b.vy + b.w * p.bx - a.vy - a.w * p.ax) * nx - (b.vx - b.w * p.by - a.vx + a.w * p.ay) * ny;
      const most = c.grip * p.push, to = Math.max(-most, Math.min(most, p.rub - p.mt * v));
      const d = to - p.rub;
      p.rub = to;
      this.push(c, p, -d * ny, d * nx);
    }
  }
  rebound(c) {
    if (!c.bounce) return;
    const { a, b, nx, ny } = c;
    for (const p of c.points) {
      if (p.closing > -BOUNCE_FROM || !p.most) continue;
      const v = (b.vx - b.w * p.by - a.vx + a.w * p.ay) * nx + (b.vy + b.w * p.bx - a.vy - a.w * p.ax) * ny;
      const to = Math.max(0, p.push - p.mn * (v + c.bounce * p.closing)), d = to - p.push;
      p.push = to;
      this.push(c, p, d * nx, d * ny);
    }
  }
}
