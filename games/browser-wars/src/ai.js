import { UNITS, BUILDINGS, MAX_SUPPLY } from './data.js';

export const AI_LEVELS = {
  easy: {
    workers: 10,
    wave: 5,
    grow: 2,
    max: 16,
    first: 330,
    every: 150,
    gather: 0.75,
    retreat: 0.4,
    mass: 0.5,
  },
  normal: {
    workers: 15,
    wave: 7,
    grow: 3,
    max: 28,
    first: 260,
    every: 110,
    gather: 1,
    retreat: 0.3,
    mass: 0.7,
  },
  hard: {
    workers: 20,
    wave: 9,
    grow: 5,
    max: 45,
    first: 215,
    every: 80,
    gather: 1.25,
    retreat: 0.25,
    mass: 0.8,
  },
};
const PLAN = [
  'farm',
  'barracks',
  'farm',
  'camp',
  'smithy',
  'farm',
  'barracks',
  'tower',
  'sanctum',
  'workshop',
  'tower',
  'barracks',
  'tower',
];

export class AI {
  constructor(w, pid, cfg = {}) {
    this.w = w;
    this.p = w.players[pid];
    this.id = pid;
    this.c = {
      plan: PLAN,
      comp: { melee: 5, ranged: 4, cav: 2.5, caster: 1.2, siege: 1 },
      hero: true,
      attack: true,
      ...AI_LEVELS.normal,
      ...cfg,
    };
    this.p.ai = this;
    this.p.gather = this.c.gather;
    this.next = this.c.first;
    this.size = this.c.wave;
    this.waves = [];
    this.pend = [];
  }
  mine(fn) {
    return this.w.units.filter(u => u.owner === this.id && fn(u));
  }
  blds(fn) {
    return this.w.blds.filter(b => b.owner === this.id && fn(b));
  }
  step() {
    const w = this.w,
      halls = this.blds(b => b.def.role === 'hall'),
      workers = this.mine(u => u.def.role === 'worker');
    this.hall = halls.find(h => h.done) || halls[0];
    this.pos = this.hall || this.blds(() => true)[0];
    if (!this.pos) return this.lastStand();
    if (workers.length) {
      this.assign(workers);
      this.build(workers, halls);
    }
    this.produce(halls, workers);
    this.army();
  }
  lastStand() {
    const us = this.mine(u => u.def.role !== 'worker' && !u.order);
    const t = this.target({ x: this.w.n / 2, y: this.w.n / 2 });
    if (t && us.length)
      this.w.order(
        us.map(u => u.id),
        { t: 'amove', x: t.x, y: t.y },
      );
  }
  assign(ws) {
    const w = this.w;
    let gold = ws.filter(u => u.order?.t === 'gather' && u.order.res === 'gold').length,
      wood = ws.filter(u => u.order?.t === 'gather' && u.order.res === 'wood').length;
    const want = this.p.wood < 80 && this.p.gold > 150 ? 0.4 : this.p.wood > 400 ? 0.8 : 0.6;
    const send = (u, res) => {
      if (res === 'gold') {
        const m = this.bestMine(u);
        if (m) {
          w.order([u.id], { t: 'gather', res, id: m.id });
          gold++;
          return true;
        }
      }
      const j = w.nearTree(u, w.nav.cell(this.pos.x, this.pos.y), 30);
      if (j >= 0) {
        w.order([u.id], { t: 'gather', res: 'wood', i: j });
        wood++;
        return true;
      }
      return false;
    };
    for (const u of ws)
      if (!u.order) {
        const g = gold <= (gold + wood) * want;
        if (!send(u, g ? 'gold' : 'wood')) {
          const m = this.bestMine(u);
          if (m) w.order([u.id], { t: 'gather', res: 'gold', id: m.id });
        }
      }
    if (w.tick % 200 < 20 && gold + wood > 4) {
      const r = gold / (gold + wood);
      const from = r > want + 0.15 ? 'gold' : r < want - 0.15 ? 'wood' : null;
      if (from) {
        const u = ws.find(u => u.order?.t === 'gather' && u.order.res === from && !u.carry);
        if (u) send(u, from === 'gold' ? 'wood' : 'gold');
      }
    }
    for (const b of this.blds(b => !b.done || b.hp < b.maxhp * 0.6))
      if (!ws.some(u => u.order?.t === 'repair' && u.order.id === b.id)) {
        const u = this.free(ws, b);
        if (u) w.order([u.id], { t: 'repair', id: b.id });
      }
  }
  bestMine(u) {
    let b = null,
      bd = 16;
    for (const m of this.w.blds)
      if (m.type === 'mine')
        for (const h of this.blds(b => b.def.role === 'hall' && b.done)) {
          const d = Math.hypot(m.x - h.x, m.y - h.y) + (m.slots >= 8 ? 5 : 0);
          if (d < bd) {
            bd = d;
            b = m;
          }
        }
    if (!b) {
      bd = 70;
      for (const m of this.w.blds)
        if (m.type === 'mine') {
          const d = Math.hypot(m.x - this.pos.x, m.y - this.pos.y);
          if (d < bd) {
            bd = d;
            b = m;
          }
        }
    } // long haul until we can expand
    return b;
  }
  free(ws, p) {
    let b = null,
      bd = 1e9;
    for (const u of ws) {
      if (u.order && u.order.t !== 'gather') continue;
      const d = Math.hypot(u.x - p.x, u.y - p.y) + (u.carry ? 4 : 0);
      if (d < bd) {
        bd = d;
        b = u;
      }
    }
    return b;
  }
  build(ws, halls) {
    const w = this.w,
      p = this.p;
    if (ws.some(u => u.order?.t === 'build')) return;
    const all = this.blds(() => true),
      n = role => all.filter(b => b.def.role === role).length;
    let want = null;
    if (!halls.length) want = 'hall';
    else if (p.sup + 5 >= p.cap && p.cap < MAX_SUPPLY && !all.some(b => !b.done && b.def.sup)) want = 'farm';
    else {
      const need = {};
      for (const r of this.c.plan) {
        need[r] = (need[r] || 0) + 1;
        if (n(r) < need[r] && w.allowedOk(this.id, r) && w.reqOk(this.id, BUILDINGS[w.type(this.id, r)])) {
          want = r;
          break;
        }
      }
      const left = w.blds.reduce(
        (s, m) =>
          s + (m.type === 'mine' && halls.some(h => Math.hypot(h.x - m.x, h.y - m.y) < 14) ? m.gold : 0),
        0,
      );
      if (left < 1900 && w.allowedOk(this.id, 'hall') && !all.some(b => !b.done && b.def.role === 'hall'))
        want = 'hall';
    }
    this.saving = null;
    if (!want) return;
    const type = w.type(this.id, want),
      d = BUILDINGS[type];
    if (!w.afford(this.id, d)) {
      this.saving = d;
      return;
    }
    const at = this.site(type, want);
    if (!at) return;
    const u = this.free(ws, { x: at[0], y: at[1] });
    if (u) w.order([u.id], { t: 'build', type, x: at[0], y: at[1] });
  }
  site(type, role) {
    const w = this.w,
      s = BUILDINGS[type].size,
      h = this.pos;
    let c = { x: h.x, y: h.y },
      r0 = 4,
      r1 = 15;
    if (role === 'hall') {
      const m = w.blds
        .filter(
          b =>
            b.type === 'mine' &&
            b.gold > 500 &&
            !w.blds.some(o => w.hostile(this.id, o.owner) && Math.hypot(o.x - b.x, o.y - b.y) < 12),
        )
        .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
      if (!m) return null;
      c = m;
      r0 = 4;
      r1 = 9;
    }
    if (role === 'camp') {
      const j = w.nearTree({ x: h.x, y: h.y + h.size / 2 + 0.5 }, w.nav.cell(h.x, h.y), 25);
      if (j >= 0) {
        c = { x: j % w.n, y: (j / w.n) | 0 };
        r0 = 1;
        r1 = 7;
      }
    }
    if (role === 'tower') {
      const e = this.target(h) || { x: w.n / 2, y: w.n / 2 },
        L = Math.hypot(e.x - h.x, e.y - h.y) || 1;
      c = { x: h.x + ((e.x - h.x) / L) * 8, y: h.y + ((e.y - h.y) / L) * 8 };
      r0 = 0;
      r1 = 8;
    }
    const mines = w.blds.filter(b => b.type === 'mine' && Math.hypot(b.x - h.x, b.y - h.y) < 14);
    let best = null,
      bs = 1e9;
    for (let k = 0; k < 150; k++) {
      const a = w.rng() * 6.283,
        r = r0 + w.rng() * (r1 - r0),
        x = Math.round(c.x + Math.cos(a) * r - s / 2),
        y = Math.round(c.y + Math.sin(a) * r - s / 2);
      if (!w.canPlace(type, x, y, this.id)) continue;
      let ok = true;
      if (role !== 'camp')
        for (let yy = y - 1; yy <= y + s && ok; yy++)
          for (let xx = x - 1; xx <= x + s; xx++)
            if (w.nav.block[yy * w.n + xx]) {
              ok = false;
              break;
            }
      if (!ok) continue;
      const cx = x + s / 2,
        cy = y + s / 2;
      if (role !== 'hall')
        for (const m of mines) {
          const L2 = (m.x - h.x) ** 2 + (m.y - h.y) ** 2,
            t = Math.max(0, Math.min(1, ((cx - h.x) * (m.x - h.x) + (cy - h.y) * (m.y - h.y)) / L2));
          if (Math.hypot(h.x + (m.x - h.x) * t - cx, h.y + (m.y - h.y) * t - cy) < s / 2 + 2) ok = false;
        }
      if (ok && r < bs) {
        bs = r;
        best = [x, y];
      }
    }
    return best;
  }
  produce(halls, ws) {
    const w = this.w,
      id = this.id;
    let q = ws.length + halls.reduce((s, h) => s + h.queue.length, 0);
    for (const h of halls)
      if (h.done && !h.queue.length && q < this.c.workers) {
        if (!w.train(h.id, w.type(id, 'worker'))) q++;
      }
    const army = this.mine(u => u.def.role !== 'worker'),
      have = {};
    for (const u of army) have[u.def.role] = (have[u.def.role] || 0) + 1;
    const save =
      this.saving && (this.saving.role === 'hall' || army.length >= Math.min(8, this.size * 0.6))
        ? this.saving
        : { gold: 0, wood: this.saving ? Math.min(this.saving.wood, 60) : 0 };
    if (army.length < (this.c.armyCap || 99))
      for (const b of this.blds(b => b.done && b.def.trains && b.def.role !== 'hall' && b.queue.length < 1)) {
        if (this.c.hero && b.def.trains.includes('hero') && !w.train(b.id, w.type(id, 'hero'))) continue;
        let best = null,
          bs = 1e9;
        for (const r of b.def.trains) {
          if (r === 'hero' || !this.c.comp[r]) continue;
          const d = UNITS[w.type(id, r)];
          if (!w.allowedOk(id, r) || !w.reqOk(id, d)) continue;
          const s = ((have[r] || 0) + 0.5) / this.c.comp[r];
          if (s < bs) {
            bs = s;
            best = d;
          }
        }
        if (
          best &&
          this.p.gold - save.gold >= best.gold &&
          this.p.wood - save.wood >= best.wood &&
          !w.train(b.id, best.id)
        )
          have[best.role] = (have[best.role] || 0) + 1;
      }
    if (army.length > 6 && this.saving?.role !== 'hall')
      for (const b of this.blds(b => b.done && b.def.ups && !b.queue.length))
        for (const u of b.def.ups)
          if (this.p.gold > w.upCost(id, u).gold + 100 && !w.research(b.id, u)) break;
  }
  target(from) {
    let b = null,
      bd = 1e9;
    for (const t of this.w.blds)
      if (this.w.hostile(this.id, t.owner)) {
        const d = Math.hypot(t.x - from.x, t.y - from.y) - (t.def.role === 'hall' ? 4 : 0);
        if (d < bd) {
          bd = d;
          b = t;
        }
      }
    if (!b)
      for (const t of this.w.units)
        if (this.w.hostile(this.id, t.owner)) {
          const d = Math.hypot(t.x - from.x, t.y - from.y);
          if (d < bd) {
            bd = d;
            b = t;
          }
        }
    return b;
  }
  army() {
    const w = this.w,
      inWave = new Set(this.waves.flatMap(v => v.ids)),
      home = this.mine(u => u.def.role !== 'worker' && !inWave.has(u.id) && !u.guard),
      bl = this.blds(() => true);
    let threat = null;
    for (const e of w.units)
      if (w.hostile(this.id, e.owner) && bl.some(b => Math.hypot(b.x - e.x, b.y - e.y) < 9)) {
        threat = e;
        break;
      }
    if (threat) {
      const g = home.filter(u => !u.tgt && u.order?.t !== 'amove');
      if (g.length)
        w.order(
          g.map(u => u.id),
          { t: 'amove', x: threat.x, y: threat.y },
        );
    } else {
      const e = this.target(this.pos),
        L = e ? Math.hypot(e.x - this.pos.x, e.y - this.pos.y) || 1 : 1,
        rx = this.pos.x + (e ? ((e.x - this.pos.x) / L) * 7 : 3),
        ry = this.pos.y + (e ? ((e.y - this.pos.y) / L) * 7 : 3);
      const far = home.filter(u => !u.order && !u.tgt && Math.hypot(u.x - rx, u.y - ry) > 6);
      if (far.length)
        w.order(
          far.map(u => u.id),
          { t: 'amove', x: rx, y: ry },
        );
      if (
        this.c.attack &&
        w.time >= this.next &&
        (home.length >= Math.min(this.size, this.c.max) || (home.length > 3 && w.time > this.next + 150))
      ) {
        // Send the planned wave, or in skirmish a share of a larger army; the rest stay to defend.
        const n = Math.min(
            home.length,
            Math.round(Math.min(this.c.max, Math.max(this.size, home.length * this.c.mass))),
          ),
          key = new Map(home.map(u => [u, w.rng()]));
        const go = home.sort((a, b) => key.get(a) - key.get(b)).slice(0, n);
        this.waves.push({ ids: go.map(u => u.id), n });
        this.next = w.time + this.c.every;
        this.size = Math.min(this.c.max, this.size + this.c.grow);
        w.emit('wave', { owner: this.id });
      }
    }
    for (const v of this.waves) {
      const us = v.ids.map(i => w.get(i)).filter(Boolean);
      v.ids = us.map(u => u.id);
      if (!us.length) continue;
      const cx = us.reduce((s, u) => s + u.x, 0) / us.length,
        cy = us.reduce((s, u) => s + u.y, 0) / us.length;
      if (us.length < v.n * this.c.retreat) {
        w.order(v.ids, { t: 'move', x: this.pos.x + 4, y: this.pos.y + 4 });
        v.ids = [];
        continue;
      }
      if (!v.go) {
        // Gather first so the wave lands together.
        if (!v.t0) {
          v.t0 = w.time;
          w.order(v.ids, { t: 'amove', x: cx, y: cy });
        }
        if (w.time - v.t0 > 6 || us.every(u => Math.hypot(u.x - cx, u.y - cy) < 5)) v.go = true;
        else continue;
      }
      const idle = us.filter(u => !u.order && !u.tgt);
      if (idle.length) {
        const t = this.target({ x: cx, y: cy });
        if (t)
          w.order(
            idle.map(u => u.id),
            { t: 'amove', x: t.x, y: t.y },
          );
      }
    }
    this.waves = this.waves.filter(v => v.ids.length);
  }
}
