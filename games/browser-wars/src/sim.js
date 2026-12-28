import { UNITS, BUILDINGS, UPGRADES, ABILITIES, TPS, MAX_SUPPLY, CARRY, rng, clamp } from './data.js';
import { T, TREE_WOOD } from './map.js';
import { Nav } from './nav.js';

const S = s => Math.round(s * TPS);
export const NEUTRAL = -1;

export class World {
  // players: [{faction:'m'|'c', team, gold, wood, allowed?:Set<role>, gather?:number, color}]
  constructor({ map, seed = 1, players }) {
    this.map = map;
    this.n = map.n;
    this.rng = rng(seed);
    this.tick = 0;
    this.nextId = 1;
    this.ents = new Map();
    this.units = [];
    this.blds = [];
    this.shots = [];
    this.strikes = [];
    this.occ = new Int32Array(this.n * this.n);
    this.events = [];
    this.nav = new Nav(this.n, i => !map.free(i));
    this.players = players.map((p, id) => ({
      id,
      faction: p.faction,
      team: p.team ?? id,
      gold: p.gold ?? 400,
      wood: p.wood ?? 250,
      gather: p.gather ?? 1,
      color: p.color ?? id,
      allowed: p.allowed ? new Set(p.allowed) : null,
      passive: !!p.passive,
      hero: p.hero || null,
      sup: 0,
      cap: 0,
      up: { weapon: 0, armor: 0, tools: 0, range: 0 },
      st: { trained: 0, lost: 0, kills: 0, razed: 0, gold: 0, wood: 0, built: 0 },
      ai: null,
    }));
    this.vis = new Uint8Array(this.n * this.n);
    this.exp = new Uint8Array(this.n * this.n);
    this.fog = true;
    this.visVer = 0;
    this.ghosts = [];
    this.objectives = [];
    this.over = null;
    this.script = null;
    this.countdown = null;
    for (const m of map.mines) this.addBuilding('mine', NEUTRAL, m.x, m.y).gold = m.gold;
  }
  get time() {
    return this.tick / TPS;
  }
  emit(t, o = {}) {
    if (this.events.length < 600) this.events.push({ t, ...o });
  }
  hostile(a, b) {
    const p = this.players[a],
      q = this.players[b];
    return !!p && !!q && p.team !== q.team && !p.passive && !q.passive;
  }
  allied(a, b) {
    const p = this.players[a],
      q = this.players[b];
    return !!p && !!q && p.team === q.team;
  }
  get(id) {
    return this.ents.get(id);
  }

  // ---------- creation ----------
  addUnit(type, owner, x, y, face = 0) {
    const d = UNITS[type],
      i = this.nav.free(x, y) ? -1 : this.nav.nearest(x, y);
    if (i >= 0) {
      x = (i % this.n) + 0.5;
      y = Math.floor(i / this.n) + 0.5;
    }
    const u = {
      id: this.nextId++,
      u: 1,
      type,
      def: d,
      owner,
      x,
      y,
      px: x,
      py: y,
      face,
      hp: d.hp,
      maxhp: d.hp,
      mana: d.mana ? 60 : 0,
      order: null,
      queue: [],
      cd: 0,
      atk: null,
      tgt: 0,
      home: null,
      carry: null,
      kills: 0,
      rank: 0,
      rally: 0,
      slow: 0,
      acd: {},
      walk: 0,
      moving: false,
      working: 0,
      nav: null,
      navT: 0,
      stuck: 0,
      seenT: -99,
    };
    this.units.push(u);
    this.ents.set(u.id, u);
    return u;
  }
  cells(tx, ty, s) {
    const r = [];
    for (let y = ty; y < ty + s; y++) for (let x = tx; x < tx + s; x++) r.push(y * this.n + x);
    return r;
  }
  addBuilding(type, owner, tx, ty, done = true) {
    const d = BUILDINGS[type],
      s = d.size;
    const b = {
      id: this.nextId++,
      b: 1,
      type,
      def: d,
      owner,
      tx,
      ty,
      size: s,
      x: tx + s / 2,
      y: ty + s / 2,
      hp: done ? d.hp : d.hp * 0.1,
      maxhp: d.hp,
      done,
      prog: done ? 1 : 0,
      queue: [],
      rally: null,
      cd: 0,
      tgt: 0,
      seen: false,
      builders: 0,
      r: s / 2,
    };
    const cs = this.cells(tx, ty, s);
    for (const i of cs) {
      this.occ[i] = b.id;
      this.map.tree[i] = 0;
    }
    this.nav.set(cs, true);
    this.blds.push(b);
    this.ents.set(b.id, b);
    for (const u of this.units) if (!this.nav.free(u.x, u.y)) this.unstick(u, true);
    this.supply();
    return b;
  }
  supply() {
    for (const p of this.players) {
      p.sup = 0;
      p.cap = 0;
    }
    for (const u of this.units) if (this.players[u.owner] && !u.temp) this.players[u.owner].sup += u.def.sup;
    for (const b of this.blds) {
      const p = this.players[b.owner];
      if (!p) continue;
      if (b.done && b.def.sup) p.cap += b.def.sup;
      const q = b.queue[0];
      if (q && q.k === 'u' && q.on) p.sup += UNITS[q.id].sup;
    }
    for (const p of this.players) p.cap = Math.min(MAX_SUPPLY, p.cap + (p.bonusCap || 0));
  }

  // ---------- queries ----------
  type(p, role) {
    if (role === 'hero' && this.players[p].hero) return this.players[p].hero;
    return this.players[p].faction + '_' + role;
  }
  count(p, role) {
    let c = 0;
    for (const b of this.blds) if (b.owner === p && b.def.role === role && b.done) c++;
    return c;
  }
  reqOk(p, def) {
    return (def.req || []).every(r => this.count(p, r) > 0);
  }
  allowedOk(p, role) {
    const a = this.players[p].allowed;
    return !a || a.has(role);
  }
  afford(p, d) {
    const q = this.players[p];
    return q.gold >= d.gold && q.wood >= d.wood;
  }
  pay(p, d, k = 1) {
    const q = this.players[p];
    q.gold -= d.gold * k;
    q.wood -= d.wood * k;
  }
  upCost(p, id) {
    const u = UPGRADES[id],
      l = this.players[p].up[id] + 1;
    return { gold: u.gold * l, wood: u.wood * l };
  }
  canPlace(type, tx, ty, owner) {
    const s = BUILDINGS[type].size,
      n = this.n;
    if (tx < 1 || ty < 1 || tx + s > n - 1 || ty + s > n - 1) return false;
    for (let y = ty; y < ty + s; y++)
      for (let x = tx; x < tx + s; x++) {
        const i = y * n + x;
        if (this.nav.block[i] || this.occ[i]) return false;
        if (owner === 0 && this.fog && !this.exp[i]) return false;
      }
    if (BUILDINGS[type].role === 'hall')
      for (const b of this.blds)
        if (
          b.type === 'mine' &&
          tx < b.tx + b.size + 2 &&
          b.tx < tx + s + 2 &&
          ty < b.ty + b.size + 2 &&
          b.ty < ty + s + 2
        )
          return false;
    for (const u of this.units)
      if (
        this.hostile(owner, u.owner) &&
        u.x > tx - 0.3 &&
        u.x < tx + s + 0.3 &&
        u.y > ty - 0.3 &&
        u.y < ty + s + 0.3
      )
        return false;
    return true;
  }
  // Distance from a unit's edge to a target's edge.
  dist(u, t) {
    if (t.b) {
      const dx = Math.max(t.tx - u.x, 0, u.x - t.tx - t.size),
        dy = Math.max(t.ty - u.y, 0, u.y - t.ty - t.size);
      return Math.max(0, Math.hypot(dx, dy) - (u.def.r || 0));
    }
    return Math.max(0, Math.hypot(t.x - u.x, t.y - u.y) - t.def.r - (u.b ? 0 : u.def.r));
  }
  range(e) {
    const d = e.def;
    return (
      d.range +
      (d.range > 2 && d.cls !== 'siege' && this.players[e.owner] ? this.players[e.owner].up.range * 0.8 : 0)
    );
  }
  canSee(owner, t) {
    return owner !== 0 || !this.fog || this.vis[this.nav.cell(t.x, t.y)] > 0;
  }
  nearestEnemy(e, r, bldToo = true) {
    let best = null,
      bs = 1e9;
    const min = e.def.minRange || 0;
    for (const t of this.units) {
      if (!this.hostile(e.owner, t.owner)) continue;
      const dx = t.x - e.x,
        dy = t.y - e.y;
      if (dx > r + 1 || dx < -r - 1 || dy > r + 1 || dy < -r - 1) continue;
      let d = this.dist(e, t);
      if (d > r || d < min || !this.canSee(e.owner, t)) continue;
      if (t.def.role === 'worker') d += 2;
      if (t.def.civil) d += 1;
      d -= ((e.def.bonus?.[t.def.cls] || 1) - 1) * 2;
      if (d < bs) {
        bs = d;
        best = t;
      }
    }
    if (e.def.cls === 'siege' && best) {
      bs += 1;
    } else if (best) return best;
    if (bldToo)
      for (const t of this.blds) {
        if (!this.hostile(e.owner, t.owner)) continue;
        let d = this.dist(e, t);
        if (d > r || d < min || (!this.canSee(e.owner, t) && !t.seen)) continue;
        if (!t.def.dmg) d += 1.5;
        if (d < bs) {
          bs = d;
          best = t;
        }
      }
    return best;
  }

  // ---------- commands ----------
  order(ids, o, queue = false) {
    const us = ids.map(i => this.get(i)).filter(u => u && u.u);
    if (!us.length) return;
    if (o.t === 'move' || o.t === 'amove' || o.t === 'patrol') {
      const sl = this.slots(us, o.x, o.y);
      us.forEach((u, k) =>
        this.give(u, { ...o, gx: o.x, gy: o.y, x: sl[k][0], y: sl[k][1], ox: u.x, oy: u.y }, queue),
      );
    } else
      for (const u of us) {
        if (
          (o.t === 'gather' || o.t === 'build' || o.t === 'repair' || o.t === 'return') &&
          u.def.role !== 'worker'
        )
          continue;
        if (o.t === 'cast' && (!u.def.abil || !u.def.abil.includes(o.ab))) continue;
        if (o.t === 'attack' && o.id === u.id) continue;
        this.give(u, { ...o }, queue);
      }
  }
  give(u, o, queue) {
    if (queue && (u.order || u.queue.length)) {
      u.queue.push(o);
      return;
    }
    u.queue = [];
    this.begin(u, o);
  }
  begin(u, o) {
    if (o && o.t === 'stop') o = null;
    u.order = o;
    u.tgt = 0;
    u.nav = null;
    u.stuck = 0;
    u.working = 0;
    u.home = o ? null : { x: u.x, y: u.y };
    if (u.atk && u.atk.t > 0 && o) u.atk = null;
    if (o && o.t === 'gather') u.lastGather = { ...o };
  }
  next(u) {
    if (u.order && u.order.t !== 'stop' && u.queue.length) this.begin(u, u.queue.shift());
    else if (u.queue.length) this.begin(u, u.queue.shift());
    else this.begin(u, null);
  }
  slots(us, x, y) {
    let ci = this.nav.cell(clamp(x, 0, this.n - 0.01), clamp(y, 0, this.n - 0.01));
    const comp0 = this.nav.comp[this.nav.cell(us[0].x, us[0].y)];
    if (this.nav.block[ci] || (comp0 >= 0 && this.nav.comp[ci] !== comp0)) {
      ci = this.nav.nearest(x, y, comp0);
      if (ci < 0) return us.map(u => [u.x, u.y]);
      x = (ci % this.n) + 0.5;
      y = Math.floor(ci / this.n) + 0.5;
    }
    if (us.length === 1) return [[x, y]];
    const comp = this.nav.comp[ci],
      big = us.some(u => u.def.r > 0.4),
      sp = big ? 1 : 0.8,
      cand = [];
    for (let r = 0; r < 14 && cand.length < us.length * 1.25 + 2; r++)
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
          const X = x + (i + (j & 1) * 0.5) * sp,
            Y = y + j * sp * 0.9,
            c = this.nav.cell(X, Y);
          if (c < 0 || this.nav.block[c] || this.nav.comp[c] !== comp) continue;
          if (r > 1 && !this.nav.los(x, y, X, Y, 20)) continue;
          cand.push([X, Y]);
        }
    while (cand.length < us.length) cand.push([x, y]);
    let mx = 0,
      my = 0;
    for (const u of us) {
      mx += u.x;
      my += u.y;
    }
    mx /= us.length;
    my /= us.length;
    let dx = x - mx,
      dy = y - my;
    const L = Math.hypot(dx, dy) || 1;
    dx /= L;
    dy /= L;
    const rank = {
        melee: 1.2,
        hero: 0.8,
        cav: 0.6,
        ranged: -0.6,
        caster: -1.2,
        siege: -1.6,
        worker: -1,
        cart: -1,
      },
      out = new Array(us.length);
    const spread = Math.min(1, 3 / (1 + us.length * 0.1));
    const idx = us.map((u, k) => k).sort((a, b) => rank[us[b].def.role] - rank[us[a].def.role]);
    for (const k of idx) {
      const u = us[k],
        rk = rank[u.def.role] * 1.2,
        wx = x + clamp((u.x - mx) * spread, -4, 4) + dx * rk,
        wy = y + clamp((u.y - my) * spread, -4, 4) + dy * rk;
      let b = 0,
        bd = 1e9;
      cand.forEach((c, i) => {
        if (!c) return;
        const d = (c[0] - wx) ** 2 + (c[1] - wy) ** 2;
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      out[k] = cand[b];
      cand[b] = null;
      if (!out[k]) out[k] = [x, y];
    }
    return out;
  }
  // Context command, shared by right-click and rally points.
  smart(ids, x, y, id, queue = false) {
    const t = id ? this.get(id) : null,
      us = ids.map(i => this.get(i)).filter(u => u && u.u);
    if (!us.length) return null;
    const own = us[0].owner,
      workers = us.filter(u => u.def.role === 'worker'),
      rest = us.filter(u => u.def.role !== 'worker');
    const go = (l, o) =>
      l.length &&
      this.order(
        l.map(u => u.id),
        o,
        queue,
      );
    if (t && this.hostile(own, t.owner)) {
      go(us, { t: 'attack', id });
      return 'attack';
    }
    if (t && t.type === 'mine') {
      go(workers, { t: 'gather', res: 'gold', id });
      go(rest, { t: 'move', x, y });
      return workers.length ? 'gather' : 'move';
    }
    if (t && t.b && t.owner === own) {
      const drop = t.done && t.def.drop,
        a = [],
        b = [],
        c = [...rest];
      for (const w of workers)
        if (drop && w.carry) a.push(w);
        else if (!t.done || t.hp < t.maxhp) b.push(w);
        else c.push(w);
      go(a, { t: 'return', id });
      go(b, { t: 'repair', id });
      go(c, { t: 'move', x, y });
      return b.length ? 'build' : 'move';
    }
    const ci = this.nav.cell(x, y);
    if (!t && ci >= 0 && this.map.tree[ci] && workers.length) {
      go(workers, { t: 'gather', res: 'wood', i: ci });
      go(rest, { t: 'move', x, y });
      return 'gather';
    }
    go(us, { t: 'move', x, y });
    return 'move';
  }
  train(bid, uid) {
    const b = this.get(bid),
      d = UNITS[uid];
    if (!b || !b.done || !d) return 'invalid';
    const p = b.owner;
    if (!(b.def.trains || []).includes(d.role) || !this.allowedOk(p, d.role)) return 'invalid';
    if (!this.reqOk(p, d)) return 'req';
    if (b.queue.length >= 5) return 'full';
    if (d.unique && this.hasUnique(p, uid)) return 'unique';
    if (!this.afford(p, d)) return this.players[p].gold < d.gold ? 'gold' : 'wood';
    this.pay(p, d);
    b.queue.push({ k: 'u', id: uid, t: 0, T: S(d.time), on: false });
    return null;
  }
  hasUnique(p, uid) {
    return (
      this.units.some(u => u.owner === p && u.type === uid) ||
      this.blds.some(b => b.owner === p && b.queue.some(q => q.id === uid))
    );
  }
  research(bid, id) {
    const b = this.get(bid);
    if (!b || !b.done || !(b.def.ups || []).includes(id) || !this.allowedOk(b.owner, id)) return 'invalid';
    const p = this.players[b.owner];
    if (
      p.up[id] >= UPGRADES[id].max ||
      this.blds.some(o => o.owner === b.owner && o.queue.some(q => q.id === id))
    )
      return 'busy';
    if (b.queue.length >= 5) return 'full';
    const c = this.upCost(b.owner, id);
    if (!this.afford(b.owner, c)) return p.gold < c.gold ? 'gold' : 'wood';
    this.pay(b.owner, c);
    b.queue.push({ k: 'r', id, t: 0, T: S(UPGRADES[id].time), cost: c, on: true });
    return null;
  }
  cancel(bid, k) {
    const b = this.get(bid);
    if (!b) return;
    if (!b.done) {
      this.pay(b.owner, b.def, -0.75);
      this.removeBuilding(b);
      this.emit('cancel', { x: b.x, y: b.y });
      return;
    }
    const q = b.queue[k ?? b.queue.length - 1];
    if (!q) return;
    b.queue.splice(k ?? b.queue.length - 1, 1);
    this.pay(b.owner, q.k === 'u' ? UNITS[q.id] : q.cost, -1);
    this.supply();
  }

  // ---------- movement ----------
  isFree(x, y) {
    const r = 0.2,
      v = this.nav;
    return v.free(x - r, y - r) && v.free(x + r, y - r) && v.free(x - r, y + r) && v.free(x + r, y + r);
  }
  shift(u, dx, dy) {
    const nx = u.x + dx,
      ny = u.y + dy;
    if (this.isFree(nx, ny)) {
      u.x = nx;
      u.y = ny;
      return true;
    }
    const cur = this.isFree(u.x, u.y);
    if (!cur && this.nav.free(nx, ny)) {
      // Squeezed against a corner: ease back to the cell centre.
      u.x = nx + (Math.floor(nx) + 0.5 - nx) * 0.15;
      u.y = ny + (Math.floor(ny) + 0.5 - ny) * 0.15;
      return true;
    }
    if (Math.abs(dx) > 1e-4 && this.isFree(nx, u.y)) {
      u.x = nx;
      return true;
    }
    if (Math.abs(dy) > 1e-4 && this.isFree(u.x, ny)) {
      u.y = ny;
      return true;
    }
    if (!cur && this.nav.free(u.x, u.y)) {
      u.x += (Math.floor(u.x) + 0.5 - u.x) * 0.2;
      u.y += (Math.floor(u.y) + 0.5 - u.y) * 0.2;
    }
    return false;
  }
  unstick(u, snap) {
    const i = this.nav.nearest(u.x, u.y);
    if (i < 0) return;
    const x = (i % this.n) + 0.5,
      y = Math.floor(i / this.n) + 0.5;
    if (snap && Math.hypot(x - u.x, y - u.y) < 1.2) {
      u.x = x;
      u.y = y;
    } else {
      const d = Math.hypot(x - u.x, y - u.y) || 1,
        s = Math.min(d, 0.25);
      u.x += ((x - u.x) / d) * s;
      u.y += ((y - u.y) / d) * s;
    }
    u.nav = null;
  }
  speed(u) {
    return (u.def.speed / TPS) * (u.rally > 0 ? 1.25 : 1) * (u.slow > 0 ? 0.55 : 1) * (u.carry ? 0.92 : 1);
  }
  // Walk toward (gx,gy); rect is the goal area for the shared field. True when it cannot get any closer.
  walk(u, gx, gy, rect) {
    if (!this.nav.free(u.x, u.y)) {
      this.unstick(u);
      u.moving = true;
      return false;
    }
    if (--u.navT <= 0 || !u.nav || Math.hypot(u.nav[0] - u.x, u.nav[1] - u.y) < 0.25) {
      u.navT = 7 + (u.id % 5);
      u.end = false;
      if (this.nav.los(u.x, u.y, gx, gy)) u.nav = [gx, gy];
      else {
        const f = this.nav.field(rect, this.nav.comp[this.nav.cell(u.x, u.y)]);
        u.nav = this.nav.follow(f, u.x, u.y);
        if (!u.nav) {
          // Goal cell reached: settle on its centre, which is always within working range.
          const cx = Math.floor(u.x) + 0.5,
            cy = Math.floor(u.y) + 0.5;
          if (Math.hypot(cx - u.x, cy - u.y) > 0.08) u.nav = [cx, cy];
          else {
            u.end = true;
            u.navT = 12;
          }
        }
      }
    }
    if (u.end || !u.nav) {
      u.moving = false;
      return true;
    }
    const dx = u.nav[0] - u.x,
      dy = u.nav[1] - u.y,
      d = Math.hypot(dx, dy),
      s = this.speed(u);
    if (d < 1e-3) return false;
    const m = Math.min(s, d);
    this.turn(u, Math.atan2(dy, dx));
    const ox = u.x,
      oy = u.y;
    this.shift(u, (dx / d) * m, (dy / d) * m);
    const mv = Math.hypot(u.x - ox, u.y - oy);
    u.walk += mv;
    u.moving = true;
    if (mv < m * 0.3) u.nav = null;
    return false;
  }
  turn(u, a) {
    let d = a - u.face;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    u.face += clamp(d, -0.45, 0.45);
  }
  walkTo(u, t, jit = 0) {
    // toward an entity or tree rect
    let gx, gy, rect;
    if (t.b || t.size) {
      const e = 0.3,
        jx = jit ? (((u.id * 7) % 11) / 5 - 1) * jit : 0,
        jy = jit ? (((u.id * 5) % 11) / 5 - 1) * jit : 0;
      gx = clamp(u.x + jx, t.tx - e, t.tx + t.size + e);
      gy = clamp(u.y + jy, t.ty - e, t.ty + t.size + e);
      rect = [t.tx, t.ty, t.tx + t.size, t.ty + t.size];
    } else {
      gx = t.x;
      gy = t.y;
      const cx = Math.floor(gx),
        cy = Math.floor(gy);
      rect = [cx, cy, cx + 1, cy + 1];
    }
    return this.walk(u, gx, gy, rect);
  }
  moveOrder(u, o) {
    // true on arrival
    const d = Math.hypot(o.x - u.x, o.y - u.y);
    if (d < 0.12) return true;
    const near = Math.hypot(o.gx - u.x, o.gy - u.y) < 3,
      tx = near ? o.x : o.gx,
      ty = near ? o.y : o.gy,
      cx = Math.floor(tx),
      cy = Math.floor(ty);
    const end = this.walk(u, o.x, o.y, [cx, cy, cx + 1, cy + 1]);
    if (end && d < 1.6) return true;
    if (end) {
      o.fail = (o.fail || 0) + 1;
      if (o.fail > 40) return true;
    }
    // Give up politely when blocked near the goal.
    if (this.tick % 10 === u.id % 10) {
      const m = Math.hypot(u.x - (o.lx ?? -9), u.y - (o.ly ?? -9));
      o.lx = u.x;
      o.ly = u.y;
      if (m < this.speed(u) * 2.5) o.jam = (o.jam || 0) + 1;
      else o.jam = 0;
      if ((o.jam > 2 && d < 2.5) || o.jam > 24) return true;
    }
    return false;
  }
  separate() {
    const us = this.units,
      n = us.length;
    for (let i = 0; i < n; i++) {
      const a = us[i],
        ga = a.order && (a.order.t === 'gather' || a.order.t === 'return');
      for (let j = i + 1; j < n; j++) {
        const b = us[j];
        let dx = b.x - a.x;
        if (dx > 1 || dx < -1) continue;
        let dy = b.y - a.y;
        if (dy > 1 || dy < -1) continue;
        if (ga || (b.order && (b.order.t === 'gather' || b.order.t === 'return'))) continue;
        const min = (a.def.r + b.def.r) * 0.95;
        let d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.01) {
          dx = (((a.id * 13) % 7) - 3) / 10 + 0.05;
          dy = (((b.id * 11) % 7) - 3) / 10;
          d = Math.hypot(dx, dy);
        }
        const wa = this.mass(a),
          wb = this.mass(b),
          p = ((min - d) * 0.45) / d / (wa + wb),
          sx = a.moving && b.moving ? 0.12 * (min - d) : 0;
        this.shift(a, -dx * p * wb + (dy / d) * sx, -dy * p * wb - (dx / d) * sx);
        this.shift(b, dx * p * wa - (dy / d) * sx, dy * p * wa + (dx / d) * sx);
      }
    }
  }
  mass(u) {
    return (u.atk || (u.order && u.order.t === 'hold') || u.working ? 5 : 1) * (u.def.r * 3);
  }

  // ---------- combat ----------
  power(e) {
    const p = this.players[e.owner];
    return (
      e.def.dmg * (1 + (p ? p.up.weapon * 0.15 : 0)) * (e.rally > 0 ? 1.35 : 1) * (1 + (e.rank || 0) * 0.12)
    );
  }
  damage(t, amt, src, def) {
    if (!this.ents.has(t.id) || t.type === 'mine') return;
    const p = this.players[t.owner],
      ar = def.magic ? 0 : (t.def.armor || 0) + (p && t.u ? p.up.armor : 0);
    const v = Math.max(1, amt * (def.bonus?.[t.def.cls] || 1) - ar) * (p?.takes ?? 1);
    t.hp -= v;
    t.hitT = this.tick;
    if (def.slow && t.u) t.slow = S(def.slow);
    const o = src && this.ents.get(src.id);
    if (t.owner === 0) this.emit('attacked', { x: t.x, y: t.y, b: t.b });
    if (t.hp <= 0) {
      const sp = src && this.players[src.owner];
      if (t.u) {
        if (sp && sp !== p) sp.st.kills++;
        if (o && o.u && t.def.role !== 'worker') {
          o.kills++;
          if (o.rank < 2 && o.kills >= [3, 8][o.rank]) {
            o.rank++;
            const h = o.def.hp * 0.15;
            o.maxhp += h;
            o.hp += h;
            this.emit('rank', { x: o.x, y: o.y, owner: o.owner });
          }
        }
        this.killUnit(t);
      } else {
        if (sp) sp.st.razed++;
        this.emit('collapse', { x: t.x, y: t.y, size: t.size, owner: t.owner, type: t.type });
        this.removeBuilding(t);
      }
      return;
    }
    if (o && this.hostile(t.owner, o.owner)) {
      if (t.u) this.alert(t, o);
      if (this.tick % 5 === 0)
        for (const u of this.units)
          if (
            u !== t &&
            this.allied(u.owner, t.owner) &&
            !u.order &&
            !u.tgt &&
            Math.abs(u.x - t.x) < 6.5 &&
            Math.abs(u.y - t.y) < 6.5
          )
            this.alert(u, o);
    }
  }
  alert(u, o) {
    if (
      !u.tgt &&
      (!u.order || u.order.t === 'amove') &&
      u.def.role !== 'worker' &&
      !u.def.civil &&
      !u.def.heal &&
      this.canSee(u.owner, o)
    ) {
      u.tgt = o.id;
      u.nav = null;
    }
  }
  killUnit(u) {
    this.ents.delete(u.id);
    u.dead = true;
    this.units.splice(this.units.indexOf(u), 1);
    const p = this.players[u.owner];
    if (p) p.st.lost++;
    this.emit('die', { x: u.x, y: u.y, type: u.type, face: u.face, owner: u.owner });
    this.supply();
  }
  removeBuilding(b) {
    this.ents.delete(b.id);
    b.dead = true;
    this.blds.splice(this.blds.indexOf(b), 1);
    const cs = this.cells(b.tx, b.ty, b.size);
    for (const i of cs) this.occ[i] = 0;
    this.nav.set(
      cs.filter(i => this.map.free(i)),
      false,
    );
    if (b.owner !== 0 && b.seen && this.fog && !this.vis[this.nav.cell(b.x, b.y)])
      this.ghosts.push({ type: b.type, owner: b.owner, x: b.x, y: b.y, size: b.size, tx: b.tx, ty: b.ty });
    this.supply();
  }
  fire(e, t) {
    const d = e.def,
      amt = this.power(e);
    if (d.heal) {
      t.hp = Math.min(t.maxhp, t.hp + 11 * (1 + e.rank * 0.12));
      this.emit('heal', { x: t.x, y: t.y });
      return;
    }
    if (!d.proj) {
      this.emit('hit', { x: t.x, y: t.y, cls: t.def.cls, role: d.role });
      this.damage(t, amt, e, d);
      return;
    }
    const lob = d.proj === 'rock' || d.proj === 'magma',
      L = Math.hypot(t.x - e.x, t.y - e.y),
      sp = lob ? 8.5 : d.proj === 'hex' ? 9 : 14;
    let tx = t.x,
      ty = t.y;
    if (lob && t.moving) {
      const k = (L / sp) * 0.5 * TPS * this.speed(t);
      tx += Math.cos(t.face) * k;
      ty += Math.sin(t.face) * k;
    }
    this.shots.push({
      id: this.nextId++,
      kind: d.proj,
      x0: e.x,
      y0: e.y,
      z0: e.b ? 1.9 : e.def.role === 'siege' ? 0.9 : 0.6,
      tx,
      ty,
      tid: lob ? 0 : t.id,
      t: 0,
      T: Math.max(2, Math.round((L / sp) * TPS)),
      amt,
      src: { id: e.id, owner: e.owner },
      def: d,
      arc: lob ? L * 0.35 : d.proj === 'arrow' ? L * 0.1 : L * 0.06,
    });
    this.emit('shoot', { x: e.x, y: e.y, kind: d.proj });
  }
  updateShots() {
    for (let k = this.shots.length - 1; k >= 0; k--) {
      const s = this.shots[k],
        t = s.tid && this.get(s.tid);
      if (t) {
        s.tx = t.x;
        s.ty = t.y;
      }
      if (++s.t < s.T) continue;
      this.shots.splice(k, 1);
      this.emit('impact', { x: s.tx, y: s.ty, kind: s.kind, splash: s.def.splash || 0 });
      if (s.def.splash) this.area(s.tx, s.ty, s.def.splash, s.amt, s.src, s.def);
      else if (t) this.damage(t, s.amt, s.src, s.def);
    }
  }
  area(x, y, r, amt, src, def) {
    const hit = [];
    for (const u of this.units)
      if (this.hostile(src.owner, u.owner)) {
        const d = Math.max(0, Math.hypot(u.x - x, u.y - y) - u.def.r);
        if (d < r) hit.push([u, amt * (1 - (0.45 * d) / r)]);
      }
    for (const b of this.blds)
      if (this.hostile(src.owner, b.owner) && this.dist({ x, y, def: {} }, b) < r * 0.6) hit.push([b, amt]);
    for (const [t, a] of hit) this.damage(t, a, src, def);
  }
  cast(u, o) {
    const A = ABILITIES[o.ab];
    u.mana -= A.mana;
    u.acd[o.ab] = S(A.cd);
    if (o.ab === 'rally') {
      for (const v of this.units)
        if (this.allied(u.owner, v.owner) && Math.hypot(v.x - u.x, v.y - u.y) < A.radius) v.rally = S(10);
      this.emit('rally', { x: u.x, y: u.y, f: this.players[u.owner].faction });
    } else if (o.ab === 'kindle') {
      for (let k = 0; k < A.count; k++) {
        const a = u.face + (k - (A.count - 1) / 2) * 0.9,
          h = this.addUnit('c_cav', u.owner, u.x + Math.cos(a) * 1.1, u.y + Math.sin(a) * 1.1, u.face);
        h.temp = true;
        h.life = S(A.life);
        this.emit('kindle', { x: h.x, y: h.y });
      }
    } else {
      this.strikes.push({ x: o.x, y: o.y, t: S(0.65), src: { id: u.id, owner: u.owner } });
      this.emit('lance', { x: o.x, y: o.y, f: this.players[u.owner].faction });
    }
  }
  // A telegraphed area strike that belongs to a player rather than a hero.
  callStrike(x, y, owner, delay, amt) {
    this.strikes.push({ x, y, t: S(delay), amt, src: { id: 0, owner } });
    this.emit('lance', { x, y, f: this.players[owner].faction, T: delay });
  }
  castOk(u, ab) {
    return u.def.abil.includes(ab) && u.mana >= ABILITIES[ab].mana && !(u.acd[ab] > 0);
  }

  // Fight whatever is appropriate. Returns true if busy.
  fight(u, leash, chase = true) {
    const d = u.def;
    let t = u.tgt ? this.get(u.tgt) : null;
    if (d.heal) {
      if (t && (t.hp >= t.maxhp || this.dist(u, t) > 9)) t = null;
      if (!t && (this.tick + u.id) % 6 === 0) {
        let b = 0.97;
        for (const v of this.units)
          if (
            v !== u &&
            this.allied(u.owner, v.owner) &&
            v.def.cls !== 'siege' &&
            v.hp / v.maxhp < b &&
            this.dist(u, v) < 7.5
          ) {
            b = v.hp / v.maxhp;
            t = v;
          }
      }
    } else {
      if (t && (!this.hostile(u.owner, t.owner) || (!this.canSee(u.owner, t) && t.u))) t = null;
      if (t && leash && Math.hypot(u.x - leash.x, u.y - leash.y) > 9) {
        t = null;
        u.calm = this.tick + 40;
      }
      if (
        !(u.calm > this.tick) &&
        (this.tick + u.id) % 6 === 0 &&
        (!t || (t.b && !t.def.dmg) || this.dist(u, t) > this.range(u))
      ) {
        const c = this.nearestEnemy(u, chase ? Math.max(this.range(u), 6.5) : this.range(u));
        if (c && (!t || !(c.b && !c.def.dmg))) t = c;
      }
    }
    u.tgt = t ? t.id : 0;
    if (!t) return false;
    return this.engage(u, t, chase);
  }
  engage(u, t, chase = true) {
    const r = this.range(u),
      d = this.dist(u, t);
    if (d <= r + (u.close === t.id ? 0.25 : 0)) {
      u.close = t.id;
      u.moving = false;
      u.nav = null;
      this.turn(u, Math.atan2(t.y - u.y, t.x - u.x));
      if (u.def.minRange && d < u.def.minRange) return false;
      if (u.cd <= 0) {
        const w = u.def.role === 'siege' ? 12 : 6;
        u.atk = { t: w, T: w, id: t.id };
        u.cd = S(u.def.cd) + ((u.id + this.tick) % 3) - 1;
      }
      return true;
    }
    u.close = 0;
    if (!chase) return false;
    if (this.walkTo(u, t, t.b ? 0.8 : 0) && (u.fail = (u.fail || 0) + 1) > 20) {
      u.fail = 0;
      u.tgt = 0;
      u.calm = this.tick + 30;
      return false;
    }
    return true;
  }

  // ---------- workers ----------
  nearTree(u, i, r = 14) {
    const n = this.n,
      cx = i % n,
      cy = (i / n) | 0,
      comp = this.nav.comp[this.nav.cell(u.x, u.y)];
    let best = -1,
      bd = 1e9;
    for (let k = 0; k <= r; k++) {
      if (k > bd + 1) break;
      for (let y = Math.max(0, cy - k); y <= Math.min(n - 1, cy + k); y++)
        for (let x = Math.max(0, cx - k); x <= Math.min(n - 1, cx + k); x++) {
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== k) continue;
          const j = y * n + x;
          if (!this.map.tree[j]) continue;
          const d = Math.hypot(x - cx, y - cy) + Math.hypot(x + 0.5 - u.x, y + 0.5 - u.y) * 0.3;
          if (d >= bd) continue;
          if (
            (x > 0 && this.nav.comp[j - 1] === comp) ||
            (x < n - 1 && this.nav.comp[j + 1] === comp) ||
            (y > 0 && this.nav.comp[j - n] === comp) ||
            (y < n - 1 && this.nav.comp[j + n] === comp)
          ) {
            bd = d;
            best = j;
          }
        }
    }
    return best;
  }
  nearMine(u, r = 18) {
    let b = null,
      bd = r;
    for (const m of this.blds)
      if (m.type === 'mine') {
        const d = this.dist(u, m);
        if (d < bd) {
          bd = d;
          b = m;
        }
      }
    return b;
  }
  dropFor(u, res) {
    let b = null,
      bd = 1e9;
    for (const h of this.blds)
      if (h.owner === u.owner && h.done && (h.def.drop === 'all' || h.def.drop === res)) {
        const d = this.dist(u, h);
        if (d < bd) {
          bd = d;
          b = h;
        }
      }
    return b;
  }
  gather(u, o) {
    const p = this.players[u.owner],
      rate = p.gather * (1 + p.up.tools * 0.2);
    if ((u.carry && (u.carry.n >= CARRY || u.carry.res !== o.res)) || o.back) {
      if (!u.carry) {
        o.back = false;
        return;
      }
      const h = this.dropFor(u, u.carry.res);
      if (!h) {
        u.moving = false;
        return;
      }
      o.back = true;
      if (this.dist(u, h) < 0.35) {
        this.deposit(u);
        o.back = false;
        u.nav = null;
        if (u.queue.length) this.next(u);
      } else this.walkTo(u, h, 1);
      return;
    }
    if (o.res === 'gold') {
      let m = this.get(o.id);
      if (!m) {
        m = this.nearMine(u);
        if (!m) return this.next(u);
        o.id = m.id;
        u.lastGather = { ...o };
      }
      if (this.dist(u, m) > 0.35) {
        o.w = 0;
        if (this.walkTo(u, m, 1.4)) {
          o.fail = (o.fail || 0) + 1;
          if (o.fail > 60) this.next(u);
        }
        return;
      }
      u.moving = false;
      this.turn(u, Math.atan2(m.y - u.y, m.x - u.x));
      if (!o.w) {
        if ((m.slots || 0) >= 8) return;
        o.w = S(4.2 / rate);
      }
      m.slotN = (m.slotN || 0) + 1;
      u.working = 1;
      if (--o.w <= 0) {
        o.w = 0;
        u.working = 0;
        const g = Math.min(CARRY, m.gold);
        m.gold -= g;
        u.carry = { res: 'gold', n: g };
        o.back = true;
        if (m.gold <= 0) {
          this.emit('dry', { x: m.x, y: m.y });
          this.removeBuilding(m);
        }
      }
      return;
    }
    if (!this.map.tree[o.i]) {
      const j = this.nearTree(u, o.i);
      if (j < 0) return this.next(u);
      o.i = j;
      o.w = 0;
      u.nav = null;
      u.lastGather = { ...o };
    }
    const tr = { tx: o.i % this.n, ty: (o.i / this.n) | 0, size: 1, b: 1 };
    if (this.dist(u, tr) > 0.4) {
      o.w = 0;
      if (this.walkTo(u, tr)) {
        const j = this.nearTree(u, o.i);
        if (j >= 0 && j !== o.i) {
          o.i = j;
          u.nav = null;
        } else if ((o.fail = (o.fail || 0) + 1) > 60) this.next(u);
      }
      return;
    }
    u.moving = false;
    this.turn(u, Math.atan2(tr.ty + 0.5 - u.y, tr.tx + 0.5 - u.x));
    u.working = 1;
    if (!o.w) o.w = S(5.4 / rate);
    if (--o.w <= 0) {
      o.w = 0;
      u.working = 0;
      const g = Math.min(CARRY, this.map.tree[o.i]);
      this.map.tree[o.i] -= g;
      u.carry = { res: 'wood', n: g };
      o.back = true;
      if (!this.map.tree[o.i]) {
        this.nav.set([o.i], false);
        this.emit('timber', { x: tr.tx + 0.5, y: tr.ty + 0.5 });
      }
    }
  }
  deposit(u) {
    const p = this.players[u.owner],
      c = u.carry;
    p[c.res] += c.n;
    p.st[c.res] += c.n;
    u.carry = null;
    if (u.owner === 0) this.emit('deposit', { x: u.x, y: u.y, res: c.res, n: c.n });
  }
  doBuild(u, o) {
    const d = BUILDINGS[o.type],
      r = { tx: o.x, ty: o.y, size: d.size, b: 1 };
    if (this.dist(u, r) > 0.6) {
      if (this.walkTo(u, r) && (o.fail = (o.fail || 0) + 1) > 40) {
        if (u.owner === 0) this.emit('err', { m: 'Builder cannot reach that spot.' });
        this.next(u);
      }
      return;
    }
    // Another worker already started this one: join in.
    const ex = this.get(this.occ[o.y * this.n + o.x]);
    if (ex && ex.owner === u.owner && ex.type === o.type && !ex.done) {
      u.order = { t: 'repair', id: ex.id };
      return;
    }
    if (!this.canPlace(o.type, o.x, o.y, u.owner)) {
      if (u.owner === 0) this.emit('err', { m: 'Cannot build there.' });
      return this.resume(u);
    }
    if (!this.afford(u.owner, d)) {
      if (u.owner === 0)
        this.emit('err', {
          m: `Not enough ${this.players[u.owner].gold < d.gold ? 'gold' : 'wood'} for ${d.name}.`,
        });
      return this.resume(u);
    }
    this.pay(u.owner, d);
    const b = this.addBuilding(o.type, u.owner, o.x, o.y, false);
    this.emit('place', { x: b.x, y: b.y, owner: u.owner });
    u.order = { t: 'repair', id: b.id, site: 1 };
    u.nav = null;
  }
  resume(u) {
    if (u.queue.length) return this.next(u);
    if (u.lastGather)
      this.begin(u, { t: 'gather', res: u.lastGather.res, id: u.lastGather.id, i: u.lastGather.i });
    else this.begin(u, null);
  }
  doRepair(u, o) {
    const b = this.get(o.id);
    if (!b || (b.done && b.hp >= b.maxhp)) {
      if (b && o.site && b.def.drop) {
        const res = b.def.drop === 'wood' ? 'wood' : null;
        if (res && !u.queue.length) {
          const j = this.nearTree(u, this.nav.cell(b.x, b.y), 10);
          if (j >= 0) return this.begin(u, { t: 'gather', res, i: j });
        }
      }
      return this.resume(u);
    }
    if (this.dist(u, b) > 0.5) {
      if (this.walkTo(u, b, 1.2) && (o.fail = (o.fail || 0) + 1) > 60) this.next(u);
      return;
    }
    u.moving = false;
    u.working = 2;
    this.turn(u, Math.atan2(b.y - u.y, b.x - u.x));
    if (!b.done) {
      const k = (b.builders++ ? 0.5 : 1) / S(b.def.time);
      b.prog += k;
      b.hp = Math.min(b.maxhp, b.hp + b.maxhp * 0.9 * k);
      o.site = 1;
      if (b.prog >= 1) {
        b.prog = 1;
        b.done = true;
        const p = this.players[b.owner];
        if (p) p.st.built++;
        this.supply();
        this.emit('built', { x: b.x, y: b.y, owner: b.owner, type: b.type });
      }
    } else {
      const p = this.players[u.owner];
      if (p.wood <= 0) return;
      p.wood = Math.max(0, p.wood - 0.06);
      b.hp = Math.min(b.maxhp, b.hp + b.maxhp / S(38));
    }
  }

  // ---------- per-entity update ----------
  updateUnit(u) {
    if (u.cd > 0) u.cd--;
    if (u.rally > 0) u.rally--;
    if (u.slow > 0) u.slow--;
    for (const k in u.acd) if (u.acd[k] > 0) u.acd[k]--;
    if (u.def.mana) {
      u.mana = Math.min(u.def.mana, u.mana + u.def.regen / TPS);
      if (this.tick - (u.hitT || 0) > 100) u.hp = Math.min(u.maxhp, u.hp + 3 / TPS);
    }
    if (u.life && --u.life <= 0) {
      this.emit('fade', { x: u.x, y: u.y });
      this.ents.delete(u.id);
      u.dead = true;
      this.units.splice(this.units.indexOf(u), 1);
      return;
    }
    u.moving = false;
    u.working = 0;
    if (!this.nav.free(u.x, u.y)) {
      this.unstick(u);
      u.moving = true;
      return;
    }
    if (this.players[u.owner]?.passive) return;
    if (u.atk) {
      const a = u.atk;
      a.t--;
      const t = this.get(a.id);
      if (a.t === 0 && t && (u.def.proj || this.dist(u, t) < this.range(u) + 0.7)) this.fire(u, t);
      if (a.t > 0) return;
      if (a.t < -4) u.atk = null;
      else if (u.order?.t !== 'move') return;
    }
    if (u.def.abil && this.players[u.owner].ai && this.tick % 10 === 0) this.autocast(u);
    const o = u.order,
      worker = u.def.role === 'worker' || !!u.def.civil;
    if (!o) {
      if (!u.home) u.home = { x: u.x, y: u.y };
      if (worker) return;
      if (this.fight(u, u.home)) return;
      const h = u.home;
      if (u.tgtLast || Math.hypot(h.x - u.x, h.y - u.y) > 2.2) {
        if (Math.hypot(h.x - u.x, h.y - u.y) > 1.2) {
          const cx = Math.floor(h.x),
            cy = Math.floor(h.y);
          u.tgtLast = !this.walk(u, h.x, h.y, [cx, cy, cx + 1, cy + 1]);
        } else u.tgtLast = false;
      }
      return;
    }
    switch (o.t) {
      case 'move':
        if (this.moveOrder(u, o)) this.next(u);
        break;
      case 'amove':
        if (!worker && this.fight(u)) break;
        if (this.moveOrder(u, o)) this.next(u);
        break;
      case 'patrol':
        if (!worker && this.fight(u)) break;
        if (this.moveOrder(u, o)) {
          const ox = o.ox,
            oy = o.oy;
          o.ox = o.x;
          o.oy = o.y;
          o.x = o.gx = ox;
          o.y = o.gy = oy;
          o.jam = 0;
          o.fail = 0;
          u.nav = null;
        }
        break;
      case 'hold':
        if (!worker) this.fight(u, null, false);
        break;
      case 'attack': {
        const t = this.get(o.id);
        if (!t || !this.hostile(u.owner, t.owner) || u.def.heal || (t.u && !this.canSee(u.owner, t))) {
          this.next(u);
          break;
        }
        u.tgt = t.id;
        if (!this.engage(u, t) && !u.tgt) this.next(u);
        break;
      }
      case 'gather':
        this.gather(u, o);
        break;
      case 'return': {
        if (!u.carry) {
          this.resume(u);
          break;
        }
        const h = this.get(o.id) || this.dropFor(u, u.carry.res);
        if (!h || (h.def.drop !== 'all' && h.def.drop !== u.carry.res)) {
          this.next(u);
          break;
        }
        if (this.dist(u, h) < 0.35) {
          const res = u.carry.res;
          this.deposit(u);
          if (!u.lastGather || u.lastGather.res !== res) u.lastGather = null;
          this.resume(u);
        } else this.walkTo(u, h, 1);
        break;
      }
      case 'build':
        this.doBuild(u, o);
        break;
      case 'repair':
        this.doRepair(u, o);
        break;
      case 'cast': {
        const A = ABILITIES[o.ab];
        if (!this.castOk(u, o.ab)) {
          this.next(u);
          break;
        }
        if (!A.target || Math.hypot(o.x - u.x, o.y - u.y) <= A.range) {
          if (A.target) u.face = Math.atan2(o.y - u.y, o.x - u.x);
          this.cast(u, o);
          this.next(u);
        } else {
          const cx = Math.floor(o.x),
            cy = Math.floor(o.y);
          if (this.walk(u, o.x, o.y, [cx, cy, cx + 1, cy + 1])) this.next(u);
        }
        break;
      }
      default:
        this.next(u);
    }
  }
  autocast(u) {
    let near = 0,
      best = null,
      bc = 0;
    const es = this.units.filter(t => this.hostile(u.owner, t.owner) && Math.hypot(t.x - u.x, t.y - u.y) < 8);
    for (const e of es) {
      near++;
      let c = 0;
      for (const f of es) if (Math.hypot(e.x - f.x, e.y - f.y) < 2) c++;
      if (c > bc && Math.hypot(e.x - u.x, e.y - u.y) < 7) {
        bc = c;
        best = e;
      }
    }
    if (near >= 3 && this.castOk(u, 'kindle')) this.cast(u, { ab: 'kindle' });
    else if (bc >= 3 && this.castOk(u, 'lance')) this.cast(u, { ab: 'lance', x: best.x, y: best.y });
    else if (near >= 4 && this.castOk(u, 'rally')) this.cast(u, { ab: 'rally' });
  }
  updateBuilding(b) {
    b.builders = 0;
    if (b.type === 'mine') {
      b.slots = b.slotN || 0;
      b.slotN = 0;
      return;
    }
    if (!b.done) return;
    const d = b.def,
      p = this.players[b.owner];
    if (d.dmg && p && !p.passive) {
      if (b.cd > 0) b.cd--;
      else if ((this.tick + b.id) % 4 === 0) {
        let t = this.get(b.tgt);
        if (!t || this.dist(b, t) > this.bRange(b) || !this.canSee(b.owner, t)) t = this.towerTarget(b);
        b.tgt = t ? t.id : 0;
        if (t) {
          this.fire(b, t);
          b.cd = S(d.cd);
        }
      }
    }
    const q = b.queue[0];
    if (!q) return;
    if (q.k === 'u' && !q.on) {
      const need = UNITS[q.id].sup;
      if (p.sup + need > p.cap) {
        if (b.owner === 0 && this.tick % 200 === 0)
          this.emit('err', { m: 'Not enough supply. Build more farms.', s: 'supply' });
        return;
      }
      q.on = true;
      this.supply();
    }
    if (++q.t < q.T) return;
    b.queue.shift();
    if (q.k === 'r') {
      p.up[q.id]++;
      this.emit('upgrade', { owner: b.owner, id: q.id, x: b.x, y: b.y });
      return;
    }
    this.spawnFrom(b, q.id);
  }
  bRange(b) {
    return this.range(b) + b.size / 2;
  }
  towerTarget(b) {
    let best = null,
      bd = 1e9;
    const r = this.bRange(b);
    for (const t of this.units)
      if (this.hostile(b.owner, t.owner)) {
        const d = Math.hypot(t.x - b.x, t.y - b.y) - t.def.r;
        if (d < r && d < bd && this.canSee(b.owner, t)) {
          bd = d;
          best = t;
        }
      }
    return best;
  }
  spawnFrom(b, uid) {
    const r = b.rally,
      tx = r ? r.x : b.x + 1,
      ty = r ? r.y : b.ty + b.size + 1;
    let bi = -1,
      bd = 1e9;
    for (let y = b.ty - 1; y <= b.ty + b.size; y++)
      for (let x = b.tx - 1; x <= b.tx + b.size; x++) {
        if (x >= b.tx && x < b.tx + b.size && y >= b.ty && y < b.ty + b.size) continue;
        if (!this.nav.free(x, y)) continue;
        const d = Math.hypot(x + 0.5 - tx, y + 0.5 - ty);
        if (d < bd) {
          bd = d;
          bi = y * this.n + x;
        }
      }
    if (bi < 0) bi = this.nav.nearest(b.x, b.y);
    const u = this.addUnit(uid, b.owner, (bi % this.n) + 0.5, Math.floor(bi / this.n) + 0.5, Math.PI / 4);
    this.players[b.owner].st.trained++;
    this.supply();
    this.emit('trained', { owner: b.owner, type: uid, x: u.x, y: u.y, id: u.id });
    if (r) this.smart([u.id], r.x, r.y, r.id);
    return u;
  }
  updateFog() {
    if (!this.fog) return;
    const { vis, exp, n } = this;
    vis.fill(0);
    const team = this.players[0].team;
    const mark = (x, y, r) => {
      const r2 = r * r,
        y0 = Math.max(0, Math.ceil(y - r - 0.5)),
        y1 = Math.min(n - 1, Math.floor(y + r));
      for (let yy = y0; yy <= y1; yy++) {
        const dy = yy + 0.5 - y,
          w = Math.sqrt(Math.max(0, r2 - dy * dy)),
          x0 = Math.max(0, Math.ceil(x - w - 0.5)),
          x1 = Math.min(n - 1, Math.floor(x + w - 0.5));
        for (let xx = x0; xx <= x1; xx++) {
          vis[yy * n + xx] = 1;
          exp[yy * n + xx] = 1;
        }
      }
    };
    for (const u of this.units) if (this.players[u.owner].team === team) mark(u.x, u.y, u.def.sight);
    for (const b of this.blds)
      if (this.players[b.owner]?.team === team) mark(b.x, b.y, b.done ? b.def.sight + b.size / 2 : 3);
    for (const b of this.blds)
      if (!b.seen)
        for (const i of this.cells(b.tx, b.ty, b.size))
          if (vis[i]) {
            b.seen = true;
            break;
          }
    this.ghosts = this.ghosts.filter(g => !this.cells(g.tx, g.ty, g.size).some(i => vis[i]));
    this.visVer++;
  }
  reveal(x, y, r) {
    this.map.each(x, y, r, i => {
      this.exp[i] = 1;
    });
  }

  step() {
    if (this.over) return;
    this.tick++;
    this.nav.time = this.time;
    for (const u of this.units) {
      u.px = u.x;
      u.py = u.y;
    }
    for (const u of this.units.slice()) if (!u.dead) this.updateUnit(u);
    this.separate();
    this.separate();
    this.updateShots();
    for (let k = this.strikes.length - 1; k >= 0; k--) {
      const s = this.strikes[k];
      if (--s.t <= 0) {
        this.strikes.splice(k, 1);
        const A = ABILITIES.lance;
        this.emit('lancehit', { x: s.x, y: s.y });
        this.area(s.x, s.y, A.radius, s.amt || A.dmg, s.src, { bonus: { fort: 0.5 } });
      }
    }
    for (const b of this.blds.slice()) if (!b.dead) this.updateBuilding(b);
    if (this.tick % 5 === 1) this.updateFog();
    for (const p of this.players) if (p.ai && this.tick % TPS === (p.id * 7) % TPS) p.ai.step();
    if (this.script && this.tick % 10 === 0) this.script(this);
  }
  finish(win, reason) {
    if (!this.over) {
      this.over = { win, reason, time: this.time };
      this.emit('over', this.over);
    }
  }
}
export { TREE_WOOD, T };
