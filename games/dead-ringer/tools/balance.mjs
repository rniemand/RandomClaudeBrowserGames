// Checks the floors, items and saves of Dead Ringer, then plays it with simulated players.
// Usage, from the root: node games/dead-ringer/tools/balance.mjs [games per class and player, 6 if left out]
//        node games/dead-ringer/tools/balance.mjs trace reeve usual 3 2      prints one game floor by floor (class, player, seed, tolls)
import { isDeepStrictEqual } from 'node:util';
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';
import { PLAYERS, playToll } from './player.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../data.js', '../maps.js', '../items.js', '../sim.js');
const { Sound } = loadRules(import.meta.url, '../../../shared/sound.js', '../sound.js');
const { between, Sim, makeVillage, newHero, reviveHero, makeFloor, makeItem, FLOORS, FOES, CLASSES, LEGENDS, MODS, SLOTS, FLOOR, dice, compare, addUp } = R;

if (worker) worker(job => playToll(R, job));
else if (process.argv[2] === 'trace') playToll(R, { cls: process.argv[3] ?? 'reeve', kind: process.argv[4] ?? 'usual', seed: Number(process.argv[5] ?? 1), tolls: Number(process.argv[6] ?? 1), trace: true });
else {
  // Floors: everything can be reached, and there is room for all of it.
  for (let f = 0; f < FLOORS.length; f++) for (let seed = 0; seed < 150; seed++) {
    const m = makeFloor(f, seed), far = m.grid.steps(m.start.x, m.start.y), at = o => far[Math.floor(o.y) * m.grid.w + Math.floor(o.x)], where = `floor ${f}, seed ${seed}`;
    check(at(m.end) > 25, `The boss is too near or cut off: ${at(m.end)} steps, ${where}`);
    check(m.things.some(t => t.type === 'way') && m.things.some(t => t.type === 'up'), `No waystone or way up, ${where}`);
    for (const t of m.things) check(at(t) >= 0, `Cannot reach the ${t.type}, ${where}`);
    const open = m.grid.cells.filter(c => c === FLOOR).length;
    check(open > 650 && open < 2600, `${open} open cells, ${where}`);
    check(m.grid.at(m.relic.x, m.relic.y) !== FLOOR && at(m.relic) < 0, `The hall is not dressed, ${where}`);
    check(m.things.filter(t => t.type === 'gong').length === 1, `Not one small bell, ${where}`);
    check(m.torches.length > 8, `Dark, ${where}`);
  }
  const v = makeVillage(), walk = v.grid.steps(v.start.x, v.start.y);
  for (const t of v.things) if (t.type !== 'fire') check(walk[Math.floor(t.y) * v.grid.w + Math.floor(t.x)] >= 0, `Nobody can reach ${t.id ?? t.type} in the village`);
  // The music never stumbles, however the floor and the mood change.
  const band = new Sound();
  let sour = 0;
  band.count = 0;
  band.note = (t, freq, o) => { if (!(freq > 20 && freq < 4000 && o.volume > 0 && o.length > 0)) sour++; };
  for (let k = 0, mood = 0; k < 20000; k++) {
    if (k % 7 === 0) { band.floor = (k / 7) % (FLOORS.length + 1) - 1; mood = Math.floor(Math.random() * 3); }
    const step = band.beat(0, mood);
    if (!(step > 0.1 && step < 1)) sour++;
  }
  check(!sour, `${sour} wrong notes`);
  let roam;
  // Nobody gets caught on a corner, wherever they set out from.
  for (let k = 0; k < 400; k++) {
    const f = k % FLOORS.length;
    if (f === 0) roam = new Sim(newHero('witch'), 60 + k);
    roam.enter(f);
    const { here, me } = roam, { map } = here, { w } = map.grid, far = map.grid.steps(map.end.x, map.end.y);
    here.foes = [];
    let x, y;
    do { x = 1 + Math.random() * (w - 2); y = 1 + Math.random() * (w - 2); } while (!roam.free(x, y, 0.32) || far[Math.floor(y) * w + Math.floor(x)] < 0);
    Object.assign(me, { x, y, path: null, freed: null });
    for (let t = 0; t < 3000 && between(me, map.end) > 0.3; t++) roam.goTo(map.end, 0.15);
    check(between(me, map.end) <= 0.3, `Floor ${f}: caught at ${me.x}, ${me.y} on the way from ${x}, ${y}`);
  }
  // Every move of every boss does what it is named for: so many shots, marks or helpers at the least.
  const least = { slam: [0, 1, 0], charge: [0, 0, 0], call: [0, 0, 2], fan: [7, 0, 0], ring: [15, 0, 0], rain: [0, 6, 0], lines: [0, 8, 0], pools: [0, 4, 0], drift: [0, 15, 0], cross: [0, 8, 0], hands: [0, 10, 0], mirror: { reeve: [0, 5, 0], poacher: [10, 4, 0], witch: [3, 1, 0] } };
  FLOORS.forEach((d, f) => {
    for (const cls of Object.keys(CLASSES)) for (const [i, move] of FOES[d.boss].moves.entries()) {
      const s = new Sim(newHero(cls), 5 + i);
      s.enter(f);
      const b = s.here.foes.find(o => o.boss), shots = new Set(), marks = new Set(), foes = new Set();
      s.here.foes = [b];
      Object.assign(b, { awake: true, cool: 0, move: i });
      const spot = s.nearFloor(b.x + 2.5, b.y + 1.5);
      Object.assign(s.me, { x: spot.x, y: spot.y });
      for (let t = 0; t < 110; t++) { s.me.life = s.s.maxLife; s.step(1 / 60); s.here.shots.forEach(o => shots.add(o)); s.here.zones.forEach(o => marks.add(o)); s.here.foes.forEach(o => o.child && foes.add(o)); if (b.move > i + 1) break; }
      const want = least[move][cls] ?? least[move], got = [shots.size, marks.size, foes.size];
      check(want.every((n, k) => got[k] >= n), `${FOES[d.boss].name}, ${move}, against a ${cls}: ${got.join(', ')} shots, marks and helpers`);
    }
  });
  // Items and classes.
  const c = dice(5), chance = () => c.fraction();
  for (const cls of Object.keys(CLASSES)) {
    for (let i = 0; i < 1500; i++) {
      const item = makeItem({ level: 1 + (i % 60), cls, chance, rarity: i % 4 });
      check(item.name && !item.name.includes('undefined') && SLOTS[item.slot], `Bad item ${JSON.stringify(item)}`);
      check(item.mods.every(m => m.v > 0 && MODS[m.k].on.split(' ').includes(item.slot)), `Bad lines ${JSON.stringify(item)}`);
      check(JSON.stringify(R.reviveItem(JSON.parse(JSON.stringify(item)), cls)) !== 'null', 'An item does not survive saving');
      const hero = newHero(cls, chance), d = compare(hero, item);
      check(Number.isFinite(d.damage) && Number.isFinite(d.tough), 'Cannot compare');
    }
    // Every skill with both changes, and every legendary item, on every floor's foes.
    for (const twist of [0, 1]) for (const legend of [null, ...Object.keys(LEGENDS).filter(id => !LEGENDS[id].for || LEGENDS[id].for === cls)]) {
      const hero = newHero(cls, chance);
      hero.lvl = 40;
      for (const s of CLASSES[cls].skills) { hero.ranks[s.id] = 5; hero.twist[s.id] = twist; }
      if (legend) hero.gear[LEGENDS[legend].slot] = makeItem({ level: 13, cls, chance, legend });
      const sim = new Sim(hero, 7 + twist);
      sim.enter(legend ? 7 : 2);
      const at = sim.here.map.start;
      for (let i = 0; i < 6; i++) sim.addFoe('shambler', { x: at.x + 0.5, y: at.y + 0.4 }, { awake: true });
      const before = sim.here.foes.reduce((n, f) => n + f.life, 0);
      for (let i = 0; i < 6; i++) { sim.me.fuel = 100; sim.me.act = null; sim.me.waits.fill(0); if (i) check(sim.cast(i, { x: at.x + 1.5, y: at.y + 1 }) === undefined, `${cls} cannot use skill ${i}`); else sim.swing({ x: at.x + 1, y: at.y + 1 }); for (let k = 0; k < 20; k++) sim.step(1 / 30); }
      check(sim.here.foes.reduce((n, f) => n + f.life, 0) < before, `${cls} hurts nobody`);
      check(Number.isFinite(sim.me.life) && Number.isFinite(sim.me.x), `${cls} with ${legend} comes out as NaN`);
    }
  }
  // Saves, good and bad.
  const hero = newHero('witch', chance);
  Object.assign(hero, { lvl: 9, gold: 120, ranks: { brand: 3, sapwood: 2 }, twist: { brand: 1 } });
  hero.bag.push(makeItem({ level: 5, cls: 'witch', chance, rarity: 3 }));
  const again = reviveHero(JSON.parse(JSON.stringify(hero)));
  // The order of fields does not matter.
  for (const k of ['lvl', 'gold', 'ranks', 'twist', 'gear', 'bag']) check(isDeepStrictEqual(again[k], hero[k]), `Saving changes ${k}`);
  // Heroes from when there were five floors keep every floor they had reached, and gain the ones in between.
  const bySay = f => FLOORS[f].id, old = more => { const h = JSON.parse(JSON.stringify(newHero('reeve', chance))); delete h.v; delete h.gear.waist; return reviveHero(Object.assign(h, more)); };
  check(bySay(old({ deep: 3, downed: 3 }).deep) === 'foundry' && old({ deep: 3, downed: 3 }).downed === 3, 'An old hero at the Foundry loses their way');
  const done = old({ deep: 4, downed: 5, beaten: 2, top: 3, toll: 2 });
  check(bySay(done.deep) === 'belfry' && done.downed === FLOORS.length && done.top === 3 && done.gear.waist === null && done.gear.weapon, 'An old hero who beat the Ringer is not one any more');
  check(isDeepStrictEqual(reviveHero(JSON.parse(JSON.stringify(done))), done), 'An old hero changes again at the second loading');
  // A whole set on, and none of it breaks.
  for (const [id, set] of Object.entries(R.SETS)) {
    const h = newHero(set.for ?? 'witch', chance);
    for (const slot of Object.keys(set.pieces)) h.gear[slot] = makeItem({ level: 9, cls: h.cls, chance, legend: `${id}_${slot}` });
    const s = addUp(reviveHero(JSON.parse(JSON.stringify(h))));
    check(s.sets[id] === Object.keys(set.pieces).length && Object.values(s).every(v => typeof v !== 'number' || Number.isFinite(v)), `${set.name} does not add up`);
    check(set.all.more ? s.more.some(v => v > 0) : s.knell, `${set.name} gives nothing for all pieces`);
  }
  for (const bad of [null, {}, { cls: 'toString' }, { cls: 'witch', lvl: 'x', gear: 4, bag: [1, null, { slot: 'head' }], ranks: { brand: 99 }, gold: -3 }, { cls: 'reeve', gear: { weapon: hero.gear.weapon } }]) { const h = reviveHero(bad); if (h) { const s = addUp(h); check(Number.isFinite(s.damage), 'A damaged save breaks the game'); new Sim(h, 1).step(0.1); } }
  for (const f of FLOORS) for (const id of [...f.foes, f.boss]) check(FOES[id], `No foe ${id}`);
  console.log('Floors, items, skills and saves are sound.\n');

  const n = Number(process.argv[2] ?? 6), jobs = [];
  for (const cls of Object.keys(CLASSES)) for (const kind of Object.keys(PLAYERS)) for (let seed = 1; seed <= n; seed++) jobs.push({ cls, kind, seed, tolls: kind === 'careful' ? 3 : kind === 'usual' ? 2 : 1 });
  const results = await spread(import.meta.url, jobs);
  const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  console.log('class     player    toll  minutes  deaths by floor                          level  boss s  legends  stuck');
  const table = {};
  for (const cls of Object.keys(CLASSES)) for (const kind of Object.keys(PLAYERS)) for (let toll = 1; toll <= 3; toll++) {
    const games = results.filter((_, i) => jobs[i].cls === cls && jobs[i].kind === kind).map(g => g.filter(r => r.toll === toll)).filter(g => g.length);
    if (!games.length) continue;
    const floors = FLOORS.map((_, f) => f).map(f => games.map(g => g[f]).filter(Boolean));
    const t = { minutes: mean(games.map(g => g.reduce((a, r) => a + r.time, 0))) / 60, deaths: floors.map(rows => mean(rows.map(r => r.deaths))), level: mean(floors.at(-1).map(r => r.lvl)), boss: mean(games.flat().map(r => r.boss)), legends: mean(floors.at(-1).map(r => r.legends)), stuck: games.flat().filter(r => r.stuck).length };
    table[`${cls} ${kind} ${toll}`] = t;
    console.log(cls.padEnd(10) + kind.padEnd(10) + String(toll).padEnd(6) + t.minutes.toFixed(1).padEnd(9) + t.deaths.map(d => d.toFixed(1)).join('  ').padEnd(41) + t.level.toFixed(1).padEnd(7) + t.boss.toFixed(0).padEnd(8) + t.legends.toFixed(1).padEnd(9) + t.stuck);
  }
  const total = key => table[key].deaths.reduce((a, b) => a + b, 0);
  for (const cls of Object.keys(CLASSES)) {
    for (const kind of Object.keys(PLAYERS)) check(!table[`${cls} ${kind} 1`].stuck, `${cls}, ${kind}: somebody never finished the First Toll`);
    check(total(`${cls} careful 1`) <= 4, `${cls}: too hard for careful players`);
    check(total(`${cls} careless 1`) >= 1, `${cls}: nobody is in any danger`);
  }
}
