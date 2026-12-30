// Plays Dead Ringer by itself, for balance.mjs.
// eye: how often they dodge what is marked. hands: how often they use a skill that is ready. pick: whether they compare items well.
export const PLAYERS = {
  careless: { eye: 0.15, hands: 0.35, pick: 0.6, shop: false },
  usual: { eye: 0.55, hands: 0.7, pick: 1, shop: true },
  careful: { eye: 0.92, hands: 1, pick: 1, shop: true },
};
const DT = 1 / 30;

export function playToll(R, { cls, kind, seed, tolls = 1, nights = 0, mate = null, mode = 'normal', trace }) {
  const { Sim, newHero, dice, compare, CLASSES, FLOORS, COMPANIONS, mateHelp, meltable, meltCost, FLOOR, angleTo, worthOf, upCost } = R, p = PLAYERS[kind], chance = dice(seed * 7919 + 3);
  const sim = new Sim(newHero(cls, () => chance.fraction()), seed), { me, hero } = sim;
  hero.mode = mode;
  const log = [];
  let quiet = 0, moves = 0;

  const outfit = () => {
    for (let i = hero.bag.length - 1; i >= 0; i--) {
      const item = hero.bag[i], c = compare(hero, item), gain = c.damage + c.tough * 0.8 + (item.legend && !hero.gear[item.slot]?.legend ? 15 : 0);
      if (gain > 1 && chance.fraction() < p.pick) sim.wear(i);
    }
    const order = CLASSES[cls].skills.slice(1).concat(CLASSES[cls].traits, CLASSES[cls].skills[0]);
    for (let k = 0; k < 60 && sim.points > 0; k++) if (!sim.learn(chance.pick(order).id) && k > 50) break;
    for (const s of CLASSES[cls].skills) if (hero.twist[s.id] !== undefined) hero.twist[s.id] = seed % 2;
  };
  const shop = () => {
    // Into the pot with what has a power worth keeping.
    if (p.shop) for (let i = hero.bag.length - 1; i >= 0; i--) if (hero.lit.length < 2 && meltable(hero, hero.bag[i]) && hero.gold >= meltCost(hero.bag[i])) sim.melt(i);
    if (hero.mate) for (let i = hero.bag.length - 1; i >= 0; i--) { const item = hero.bag[i], own = hero.mates[mate]?.[item.slot]; if (COMPANIONS[mate].kit.includes(item.slot) && (!own || mateHelp(item, hero.lvl) > mateHelp(own, hero.lvl))) sim.give(i); }
    while (hero.bag.length) sim.sell(0);
    if (!p.shop) return;
    for (let k = 0; k < 8; k++) {
      const worn = Object.values(hero.gear).filter(i => i && i.up < 3 && i.level > hero.lvl - 5).sort((a, b) => upCost(a) - upCost(b))[0];
      if (!worn || hero.gold < upCost(worn) * 2 || !sim.temper(worn)) break;
    }
  };

  for (let toll = 1; toll <= tolls; toll++) {
    if (toll > 1) { outfit(); shop(); sim.setToll(toll); }
    // After the last floor of the last toll they go round at night until they fall.
    const plan = [...FLOORS.keys(), ...(toll === tolls ? Array.from({ length: nights }, (_, i) => `n${i + 1}`) : [])];
    for (const f of plan) {
      const night = typeof f === 'string';
      // Everybody can come from the second floor on, to compare them.
      if (mate && f === 1) hero.mate = mate;
      if (night) sim.startNight(Number(f.slice(1))); else sim.enter(f);
      const row = { toll, f, time: 0, deaths: 0, lvl: 0, drinks: 0, kills: hero.kills, finds: 0, boss: 0, downs: 0 };
      let bossAt = null, react = 0, dodge = null, goal = null, after = null;
      while (row.time < 2400) {
        sim.step(DT);
        row.time += DT;
        for (const e of sim.events) {
          if (e.what === 'taken') row.finds++;
          if (e.what === 'boss') bossAt = row.time;
          if (e.what === 'beaten') row.boss = row.time - bossAt;
          if (e.what === 'level') outfit();
          if (e.what === 'matedown') row.downs++;
        }
        sim.events.length = 0;
        if (me.dead) {
          row.deaths++;
          if (night) { log.push({ ...row, lvl: hero.lvl, fell: true }); return log; }
          sim.rise();
          outfit(); shop();
          row.time += 25;
          sim.enter(f);
          bossAt = null;
          continue;
        }
        if (hero.bag.length > 20) { outfit(); shop(); }
        const { foes, zones, drops, map, beaten } = sim.here;
        if (me.life < sim.s.maxLife * 0.4 && chance.fraction() < 0.2 && sim.drink()) row.drinks++;
        react -= DT;
        if (dodge && (dodge.t -= DT) <= 0) { dodge = null; sim.push = null; }
        if (!dodge && react <= 0) {
          react = 0.2;
          const bad = zones.find(z => z.foe && Math.hypot(z.x - me.x, z.y - me.y) < z.r + 0.4) ?? sim.here.shots.find(b => b.foe && Math.hypot(b.x - me.x, b.y - me.y) < 2.2 && Math.abs(Math.sin(angleTo(b, me) - b.a)) * Math.hypot(b.x - me.x, b.y - me.y) < 0.55);
          if (bad && chance.fraction() < p.eye) {
            const away = bad.speed ? bad.a + Math.PI / 2 : angleTo(bad, me);
            let best = null;
            for (const t of [0, 0.7, -0.7, 1.4, -1.4]) if (!best && sim.walkable(me, { x: me.x + Math.cos(away + t) * 1.2, y: me.y + Math.sin(away + t) * 1.2 }, 0.3)) best = away + t;
            if (best !== null) { dodge = { t: 0.35 }; sim.want = null; sim.push = { x: Math.cos(best), y: Math.sin(best) }; }
          }
        }
        if (dodge) continue;
        // One across a drop, a long walk away, is no business of somebody with an axe.
        const near = e => e.awake && (cls !== 'reeve' || sim.flow[Math.floor(e.y) * map.grid.w + Math.floor(e.x)] >= 0);
        const seen = sim.nearest(me, 9, e => near(e) && sim.sight(me, e)) ?? sim.nearest(me, 8, near);
        // They stay after one that has just gone out of sight, or they would dither at a corner for ever.
        if (seen) after = { foe: seen, t: 3 }; else if (after && ((after.t -= DT) <= 0 || after.foe.dead || !foes.includes(after.foe))) after = null;
        const foe = seen ?? after?.foe;
        if (foe) {
          goal = null;
          if (react <= 0.1 && chance.fraction() < p.hands * 0.12) {
            const i = 1 + chance.upTo(5), d = Math.hypot(foe.x - me.x, foe.y - me.y), melee = cls === 'reeve', near = foes.filter(e => Math.hypot(e.x - me.x, e.y - me.y) < 2.6).length;
            const away = { x: me.x * 2 - foe.x, y: me.y * 2 - foe.y };
            const fit = melee ? (i === 1 ? near > 0 && d < 2 : i === 2 ? d < 3.5 : i === 3 ? d > 2 : foe.rank || foe.boss || near > 3) : i === 3 ? d < 2 : i === 2 ? d < 4 : i === 1 ? d < 6 : foe.rank || foe.boss || near > 2 || foes.filter(e => e.awake).length > 4;
            if (fit) sim.cast(i, !melee && i === 3 ? away : foe);
          }
          // Those who shoot step back from what comes close, some of the time.
          if (cls !== 'reeve' && Math.hypot(foe.x - me.x, foe.y - me.y) < 2 && chance.fraction() < p.eye * 0.05 && sim.walkable(me, { x: me.x + (me.x - foe.x), y: me.y + (me.y - foe.y) }, 0.3)) { dodge = { t: 0.5 }; sim.want = null; sim.push = { x: me.x - foe.x, y: me.y - foe.y }; continue; }
          if (sim.want?.foe !== foe) sim.want = { kind: 'foe', foe, hold: true };
          continue;
        }
        sim.push = null;
        const item = drops.find(d => d.item && d.t > 0.5 && !d.skip);
        if (item && hero.bag.length < 35) { if (sim.want?.thing !== item) { item.tries = (item.tries ?? 0) + 1; if (item.tries > 40) item.skip = true; sim.want = { kind: 'use', thing: item }; } continue; }
        // All but the careless ring the small bell when they are well.
        const gong = kind !== 'careless' && me.life > sim.s.maxLife * 0.8 && map.things.find(t => t.type === 'gong' && !t.used && sim.here.seen[Math.floor(t.y) * map.grid.w + Math.floor(t.x)]);
        if (gong) { if (sim.want?.thing !== gong) sim.want = { kind: 'use', thing: gong }; row.rung = true; continue; }
        if (beaten) break;
        // Look for the nearest place not seen yet, then for the boss.
        if (!goal || !sim.want || (moves += DT) > 6) {
          moves = 0;
          const far = map.grid.steps(me.x, me.y), { w } = map.grid;
          let best = -1;
          for (let c = 0; c < far.length; c++) if (far[c] > 0 && !sim.here.seen[c] && (best < 0 || far[c] < far[best])) best = c;
          goal = best < 0 ? map.end : { x: (best % w) + 0.5, y: Math.floor(best / w) + 0.5 };
          if (best < 0 && Math.hypot(me.x - goal.x, me.y - goal.y) < 0.6) { if ((quiet += 1) > 500) throw new Error(`Nothing left to do on floor ${f}, seed ${seed}`); }
          sim.want = { kind: 'go', ...goal };
        }
      }
      if (!sim.here.beaten) { row.stuck = true; if (trace) console.log('stuck', { x: me.x, y: me.y, act: me.act, want: sim.want?.kind, at: [sim.want?.foe ?? sim.want].map(o => o && [o.id, o.x, o.y, o.r, o.life, o.stun]), end: sim.here.map.end, foes: sim.here.foes.length, awake: sim.here.foes.filter(f => f.awake).map(f => [f.id, f.x, f.y]) }); }
      outfit(); shop();
      Object.assign(row, { lvl: hero.lvl, kills: hero.kills - row.kills, damage: Math.round(sim.s.damage), life: sim.s.maxLife, block: +(sim.s.block * 100).toFixed(0), legends: Object.keys(sim.s.legends).length });
      log.push(row);
      if (trace) console.log(JSON.stringify(row));
      if (row.stuck) return log;
    }
  }
  return log;
}
