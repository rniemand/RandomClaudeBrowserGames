import { World } from '../src/sim.js';
import { skirmishMap } from '../src/map.js';
import { AI, AI_LEVELS } from '../src/ai.js';

export function skirmish(id, seed, la, lb, fa = 'm', fb = 'c', max = 1800) {
  const { map, starts } = skirmishMap(id, seed);
  const w = new World({ map, seed, players: [{ faction: fa }, { faction: fb }] });
  w.fog = false;
  starts.forEach(([x, y], p) => {
    w.addBuilding(w.type(p, 'hall'), p, x - 2, y - 2);
    for (let i = 0; i < 5; i++) w.addUnit(w.type(p, 'worker'), p, x - 3 + i, y + 3);
  });
  new AI(w, 0, AI_LEVELS[la]);
  new AI(w, 1, AI_LEVELS[lb]);
  while (w.time < max) {
    w.step();
    w.events.length = 0;
    const a = w.blds.some(b => b.owner === 0),
      b = w.blds.some(b => b.owner === 1);
    if (!a || !b) return { win: a ? 0 : 1, t: w.time, w };
  }
  return { win: -1, t: w.time, w };
}

// Plays a mission with the standard AI, or a simple scripted commander, in place of a person.
export function playMission(m, d, max = 2400) {
  const w = m.make(d);
  w.fog = false;
  const mine = () => w.units.filter(u => u.owner === 0 && u.def.role !== 'worker');
  let leg = 0;
  const P0 = w.testPlan || {},
    pyre = f =>
      P0.pyres
        .filter(q => !q.b.dead)
        .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]?.b,
    aim = P0.target || (P0.pyres && pyre);
  const attach = () => {
    const ai = new AI(w, 0, { mass: 1, ...P0.ai }),
      t0 = ai.target.bind(ai);
    if (aim) ai.target = f => aim(f) || t0(f);
  };
  while (!w.over && w.time < max) {
    if (P0.ai && !w.players[0].ai && w.blds.some(b => b.owner === 0 && b.done)) attach();
    w.step();
    w.events.length = 0;
    if (P0.tick) P0.tick();
    if (P0.guide && w.tick % 20 === 0) {
      for (const u of mine()) if (u.def.abil) w.autocast(u);
      const p = P0.guide(),
        idle = mine().filter(u => !u.tgt && Math.hypot(u.x - p[0], u.y - p[1]) > 2.5);
      w.order(
        idle.map(u => u.id),
        { t: 'amove', x: p[0], y: p[1] },
      );
    }
    if (w.way && w.tick % 40 === 0) {
      const us = mine(),
        h = us.find(u => u.def.role === 'hero');
      if (!h) continue;
      w.autocast(h);
      if (us.some(u => u.tgt && !u.def.heal)) continue;
      const stops = [
          w.way[1],
          [39, 57],
          w.way[1],
          [26, 42],
          w.way[3],
          [5, 22],
          w.way[3],
          w.way[4],
          [30, 11],
          w.way[6],
          [50, 25],
          w.way[8],
        ],
        p = stops[Math.min(leg, stops.length - 1)];
      if (us.filter(u => Math.hypot(u.x - p[0], u.y - p[1]) < 4.5).length > us.length * 0.7) {
        const rest = [3, 8, 10].includes(leg);
        if (!rest || us.every(u => u.hp > u.maxhp * 0.9) || (w.wait = (w.wait || 0) + 1) > 20) {
          leg++;
          w.wait = 0;
        }
      } else
        w.order(
          us.filter(u => !u.order).map(u => u.id),
          { t: 'amove', x: p[0], y: p[1] },
        );
    }
  }
  const P = w.players[0];
  return {
    win: w.over?.win ?? null,
    t: Math.round(w.time),
    why: w.over?.reason,
    army: mine().length,
    lost: P.st.lost,
    kills: P.st.kills,
    leg,
    w,
  };
}
