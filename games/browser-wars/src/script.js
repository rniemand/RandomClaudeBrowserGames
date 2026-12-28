// Helpers shared by the mission scripts.
import { World } from './sim.js';

export const obj = (w, id, text, opt = false) => {
  w.objectives.push({ id, text, done: false, opt });
  w.emit('objective', { text });
};
export const O = (w, id) => w.objectives.find(o => o.id === id);
export const done = (w, id) => {
  const o = O(w, id);
  if (o && !o.done) {
    o.done = true;
    w.emit('objdone', { text: o.text });
    return true;
  }
  return false;
};
export const say = (w, who, text) => w.emit('say', { who, text });
export const ping = (w, x, y) => w.emit('ping', { x, y });
export const own = (w, p, f = () => true) => w.units.filter(u => u.owner === p && f(u));
export const has = (w, p, role) => w.blds.filter(b => b.owner === p && b.def.role === role && b.done).length;
export const base = (w, p, x, y, workers, extra = []) => {
  const h = w.addBuilding(w.type(p, 'hall'), p, x - 2, y - 2);
  for (let i = 0; i < workers; i++) w.addUnit(w.type(p, 'worker'), p, x - 2 + (i % 6), y + 3 + ((i / 6) | 0));
  for (const [r, dx, dy] of extra) w.addBuilding(w.type(p, r), p, x + dx, y + dy);
  return h;
};
export const squad = (w, p, x, y, list, face = 0) => {
  const out = [];
  let k = 0;
  for (const [role, n] of Object.entries(list))
    for (let i = 0; i < Math.round(n); i++) {
      const a = k * 2.4,
        r = 0.55 * Math.sqrt(k);
      out.push(w.addUnit(w.type(p, role), p, x + Math.cos(a) * r, y + Math.sin(a) * r, face));
      k++;
    }
  w.supply();
  return out;
};
export const raid = (w, p, x, y, list, tx, ty) => {
  const u = squad(w, p, x, y, list);
  w.order(
    u.map(q => q.id),
    { t: 'amove', x: tx, y: ty },
  );
  return u;
};
export const scale = (l, k) =>
  Object.fromEntries(Object.entries(l).map(([r, n]) => [r, n >= 1 ? Math.max(1, Math.round(n * k)) : 0]));
export const lostAll = w => !w.blds.some(b => b.owner === 0);
export const convert = (w, us) => {
  for (const u of us) {
    u.owner = 0;
    u.home = null;
  }
  w.supply();
};
export const mkWorld = (map, seed, p0, p1, d, p2 = {}, extra = []) => {
  const w = new World({
    map,
    seed,
    players: [
      { faction: 'm', team: 0, color: 0, ...p0 },
      { faction: 'c', team: 1, color: 1, ...p1 },
      { faction: 'm', team: 0, color: 3, passive: true, ...p2 },
      ...extra,
    ],
  });
  w.players[0].takes = d.takes;
  w.decor = [];
  return w;
};
export const at = (w, t) => w.time >= t;

export const EARLY = ['worker', 'melee', 'ranged', 'hall', 'farm', 'barracks', 'camp', 'tools'];
export const MID = [...EARLY, 'smithy', 'tower', 'weapon', 'armor'];
