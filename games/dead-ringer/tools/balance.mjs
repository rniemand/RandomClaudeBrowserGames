// Checks the floors, items and saves of Dead Ringer, then plays it with simulated players.
// Usage, from the root: node games/dead-ringer/tools/balance.mjs [games per class and player, 6 if left out]
//        node games/dead-ringer/tools/balance.mjs trace reeve usual 3 2      prints one game floor by floor (class, player, seed, tolls)
import { isDeepStrictEqual } from 'node:util';
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';
import { PLAYERS, playToll } from './player.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../data.js', '../maps.js', '../items.js', '../sim.js');
const { Sound } = loadRules(import.meta.url, '../../../shared/sound.js', '../sound.js');
const { MODES, NEWS, ARRIVE, COMPANIONS, canCome, addUpMate, DAY, LOST, TWISTS, GEMS, NIGHT, meltable, gemMod, hash, reviveItem, between, Sim, makeVillage, newHero, reviveHero, makeFloor, makeItem, FLOORS, FOES, CLASSES, LEGENDS, MODS, SLOTS, FLOOR, dice, compare, addUp } = R;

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
  // Everybody who is lost can be found and saved, on many floors, and then lives in the village.
  for (const [id, who] of Object.entries(LOST)) for (let seed = 0; seed < 40; seed++) {
    const s = new Sim(newHero(Object.keys(CLASSES)[seed % 3]), 900 + seed), { me } = s, go = o => { const p = s.nearFloor(o.x, o.y); me.x = p.x; me.y = p.y; me.path = null; };
    s.enter(who.floor);
    const { here } = s, { lost, map } = here, walk = map.grid.steps(map.start.x, map.start.y), fits = o => walk[Math.floor(o.y) * map.grid.w + Math.floor(o.x)] >= 0;
    check(lost?.id === id && fits(lost), `Nobody lost on floor ${who.floor}, seed ${seed}`);
    here.foes = here.foes.filter(f => lost.guards?.includes(f));
    const thing = map.things.find(t => t.type === 'lost'), up = map.things.find(t => t.type === 'up');
    go(lost);
    s.open(thing);
    if (who.task === 'cage') { check(lost.state !== 'saved', 'A guarded cage opens'); lost.guards.forEach(g => s.slay(g)); s.open(thing); }
    if (who.task === 'lamps') { const lamps = map.things.filter(t => t.type === 'lamp'); check(lamps.length === 3 && lamps.every(fits) && lost.state !== 'saved', `${lamps.length} lamps, seed ${seed}`); lamps.forEach(t => s.open(t)); s.open(thing); }
    for (let t = 0; t < 3600 && lost.state !== 'saved'; t++) {
      me.life = s.s.maxLife; me.safe = 1;
      if (who.task === 'walk') { if (between(me, here.guest) < 3) s.goTo(up, 0.12); }
      for (const f of here.foes) if (f.child) s.slay(f);
      s.step(1 / 30);
    }
    check(lost.state === 'saved' && s.hero.saved.includes(id), `${id} cannot be saved, seed ${seed}: ${lost.state}`);
    s.enter(-1);
    check(s.here.map.things.filter(t => t.id === id).length === 1, `${id} does not move in`);
    s.floors = { [-1]: s.floors[-1] };
    s.enter(who.floor);
    check(!s.here.lost, `${id} is lost twice`);
  }
  const all = makeVillage(Object.keys(LOST)), paths = all.grid.steps(all.start.x, all.start.y);
  for (const t of all.things) check(t.type === 'fire' || paths[Math.floor(t.y) * all.grid.w + Math.floor(t.x)] >= 0, `Nobody can reach ${t.id ?? t.type} in the full village`);
  for (const a of all.things) for (const b of all.things) check(a === b || between(a, b) > 1.7, `${a.id ?? a.type} stands on ${b.id ?? b.type}`);
  // The Night Round: every twist, a boss on every floor, and nothing of it left in the saved figures but the depth.
  const met = new Set();
  for (let d = 1; d <= 60; d++) {
    const s = new Sim(newHero('witch'), d);
    s.startNight(d);
    const { here, me } = s;
    here.night.twists.forEach(t => met.add(t));
    check(here.night.twists.length === (d >= 12 ? 3 : d >= 6 ? 2 : 1) && here.foes.some(f => f.boss) && Number.isFinite(here.foes[0].life) && here.level === NIGHT.level + NIGHT.step * d, `Depth ${d} is wrong`);
    check(d % 10 || here.foes.some(f => f.id === 'ringer'), `No Ringer at depth ${d}`);
    for (let t = 0; t < 400; t++) { me.life = s.s.maxLife; if (t % 40 === 0) { const f = here.foes.find(o => !o.dead && !o.boss); if (f) { const p = s.nearFloor(f.x, f.y); me.x = p.x; me.y = p.y; if (t % 80 === 0) s.slay(f); } s.drink(); } s.step(1 / 30); }
    s.slay(here.foes.find(f => f.boss));
    check(s.hero.night === d && !s.hero.deep && !s.hero.downed && !s.hero.beaten && here.map.things.some(t => t.type === 'down'), `Depth ${d} does not end well`);
    s.recall(); for (let t = 0; t < 60 && !s.village; t++) s.step(1 / 30);
    s.back();
    check(s.here === here, 'The way back into the night is lost');
    s.next();
    check(s.here.night.depth === d + 1, 'The night does not go on');
    me.life = 0; me.dead = true; s.rise();
    check(s.village && !s.floors.night, 'A fall does not end the night');
  }
  check(met.size === Object.keys(TWISTS).length, `Only these twists turn up: ${[...met]}`);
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
  // The village fills up, everything new is told once, and older heroes are not told what they know.
  {
    const h = newHero('reeve', chance), s = new Sim(h, 4), there = () => s.here.map.things.map(t => t.id ?? t.type).sort().join(' '), back = more => { Object.assign(h, more); s.enter(-1); return there(); };
    check(there() === 'down fire hobb maud', `At first there is ${there()}`);
    check(new Sim(newHero('witch'), 4, { stash: true }).here.map.things.some(t => t.type === 'stash'), 'A full stash is hidden');
    const told = [];
    const visit = () => { for (const t of s.here.map.things) if (s.waiting(t)) { check(s.hear(t.id ?? t.type).length, 'An empty mark'); told.push(t.id ?? t.type); } check(!s.here.map.things.some(t => s.news(t.id ?? t.type).length), 'Told twice'); };
    visit();
    check(told.join() === 'maud', `First news from ${told}`);
    check(back({ lvl: 4, bag: [makeItem({ level: 1, cls: 'reeve', chance })] }).includes('nell'), 'Nell does not come');
    visit();
    back({ downed: 8, deep: 7, beaten: 1, top: 2, lvl: 16, saved: Object.keys(LOST), found: ['bailiff'].filter(id => LEGENDS[id]).concat(Object.keys(LEGENDS)[0]) });
    for (const k of Object.keys(ARRIVE)) check(there().includes(k), `${k} does not come`);
    visit();
    check(new Set(h.heard).size === NEWS.length && h.heard.length === NEWS.length, `Never told: ${NEWS.filter(n => !h.heard.includes(n.id)).map(n => n.id)}`);
    const same = reviveHero(JSON.parse(JSON.stringify({ ...h, mode: 'grim' })));
    check(isDeepStrictEqual(same.heard, h.heard) && same.mode === 'grim', 'Saving changes the news or how hard it is');
    const { heard, mode, ...older } = h, known = reviveHero(JSON.parse(JSON.stringify(older)));
    check(known.mode === 'normal' && NEWS.filter(n => !known.heard.includes(n.id)).every(n => n.fresh), 'Older heroes are told what they know');
    check(reviveHero({ cls: 'witch', mode: 'toString', heard: ['x', 3] }).mode === 'normal', 'A damaged mode gets through');
  }
  // One day's round is the same for everyone, and another on another day.
  const dayOf = (cls, lvl, seed, day) => { const h = newHero(cls); h.lvl = lvl; const s = new Sim(h, seed), out = []; for (let d = 1; d <= 12; d++) { s.startNight(d, day); const { map, foes, night } = s.here; out.push([night.floor, night.twists, map.grid.cells.join(''), foes.map(f => [f.id, f.x, f.y, f.rank, f.traits]), map.things.map(t => [t.type, t.x, t.y])]); check(s.here.level === lvl - DAY.below + NIGHT.step * d, `Level of day ${d}`); } return JSON.stringify(out); };
  const one = dayOf('reeve', 9, 1, '2026-12-31');
  check(one === dayOf('witch', 44, 777, '2026-12-31'), 'A day is not the same for everyone');
  check(one !== dayOf('reeve', 9, 1, '2027-01-01'), 'Two days are the same');
  {
    const h = newHero('poacher', chance), s = new Sim(h, 5);
    h.lvl = 10;
    s.startNight(1, '2026-12-31');
    for (let d = 1; d <= 4; d++) { s.slay(s.here.foes.find(f => f.boss)); check(h.day.best === d && h.day.paid === d >= DAY.prize && !h.night, `Day after depth ${d}`); check((s.here.drops.some(o => o.item?.rarity === 3) || d !== DAY.prize), 'No prize'); s.next(); check(s.here.night.day === '2026-12-31' && s.here.level === 7 + (d + 1) * 2, 'The day does not go on'); }
    check(isDeepStrictEqual(reviveHero(JSON.parse(JSON.stringify(h))).day, h.day), 'Saving changes the day');
  }
  // Companions: when they come, that they fight, fall, get up, and keep what they are given.
  for (const id of Object.keys(COMPANIONS)) {
    const h = newHero('witch', chance), s = new Sim(h, 11), { kit } = COMPANIONS[id];
    check(!canCome(h, id) && !s.setMate(id), `${id} comes at once`);
    Object.assign(h, { downed: 4, lvl: 9, saved: ['wat', 'ida'] });
    check(s.setMate(id) && !s.mate, `${id} does not come`);
    const alone = addUpMate(h, id);
    h.bag = kit.flatMap(slot => [1, 2].map(rarity => makeItem({ level: 9, cls: 'reeve', chance, rarity, slot })));
    for (const slot of kit) { check(s.give(h.bag.findIndex(i => i.slot === slot && i.rarity === 1)) && s.give(h.bag.findIndex(i => i.slot === slot && i.rarity === 2)), `${id} takes nothing`); }
    check(h.bag.length === kit.length && addUpMate(h, id).hit > alone.hit * 1.3 && s.takeBack(kit[0]) && h.bag.length === kit.length + 1, `${id} and their things`);
    const again = reviveHero(JSON.parse(JSON.stringify(h)));
    check(again.mate === id && isDeepStrictEqual(again.mates, h.mates), `Saving changes ${id}`);
    s.enter(1);
    const { me } = s, m = s.mate;
    let dealt = 0, downs = 0, ups = 0;
    for (let t = 0; t < 2400; t++) {
      me.life = s.s.maxLife * 0.5; me.safe = 1;
      if (t % 300 === 0) for (let i = 0; i < 4; i++) s.addFoe(s.here.kinds[0], s.nearFloor(me.x + 3 * Math.cos(i), me.y + 3 * Math.sin(i)), { awake: true });
      if (t === 1200) for (let i = 0; i < 60; i++) s.hurtMate(1e9);
      s.step(1 / 30);
      for (const e of s.events.splice(0)) { if (e.mate) dealt += e.n; if (e.what === 'matedown') downs++; if (e.what === 'mateup') ups++; }
      check(s.here.map.grid.at(m.x, m.y) === FLOOR && Number.isFinite(m.life) && m.life <= m.max, `${id} is nowhere`);
    }
    check(dealt > 0 && downs && ups, `${id}: ${dealt} dealt, ${downs} downs, ${ups} ups`);
  }
  check(!reviveHero({ cls: 'witch', mate: 'hobb' }).mate && !Object.keys(reviveHero({ cls: 'witch', mate: 'toString', mates: { hobb: { weapon: makeItem({ level: 2, cls: 'witch', chance, slot: 'neck' }) } }, day: { d: 'x' } }).mates).length, 'A damaged companion gets through');
  // The pot, stones, the scales and the board, and saving them.
  for (const cls of Object.keys(CLASSES)) for (const id of Object.keys(LEGENDS)) {
    const h = newHero(cls, chance), s = new Sim(h, 3), l = LEGENDS[id], item = makeItem({ level: 12, cls, chance, legend: id });
    Object.assign(h, { gold: 1e6, lvl: 20, saved: Object.keys(LOST), deep: 7 });
    h.bag = [item];
    const fit = !l.set && (l.for ?? cls) === cls;
    check(s.melt(0) === fit && !!s.s.legends[id] === fit && h.bag.length === (fit ? 0 : 1), `${id} in the pot of a ${cls}`);
    if (fit) { s.light(id); check(!s.s.legends[id], 'A power cannot be put out'); s.light(id); h.bag = [makeItem({ level: 12, cls, chance, legend: id })]; check(!s.melt(0), `${id} melts twice`); }
    const [gem] = c.shuffle(Object.keys(GEMS)), before = s.s;
    check(s.setGem(h.gear.chest, gem) && gemMod(h.gear.chest).v > 0 && JSON.stringify(before) !== JSON.stringify(s.s), `${gem} does nothing`);
    h.bag = [0, 1].map(() => makeItem({ level: 9, cls, chance, rarity: 3 }));
    check(s.swap(h.bag[0], h.bag[0]) === null && s.swap(...h.bag)?.legend && h.bag.length === 1, 'The scales are wrong');
    s.postJobs();
    const j = h.jobs[0];
    check(h.jobs.length === 3 && s.claim(0) === null, 'A job pays before it is done');
    for (let i = 0; i < j.n; i++) s.count(j.k, j.foe);
    check(j.got === j.n && s.claim(0)?.rarity >= 2 && h.jobs[0] !== j, 'A job does not pay');
    const again = reviveHero(JSON.parse(JSON.stringify(h)));
    for (const k of ['melted', 'lit', 'saved', 'brew', 'jobs', 'night', 'gear', 'bag']) check(isDeepStrictEqual(again[k], h[k]), `Saving changes ${k}`);
  }
  check(!reviveItem({ ...makeItem({ level: 3, cls: 'witch', chance }), gem: 'constructor' }).gem, 'A stone that does not exist');
  { const h = reviveHero({ cls: 'witch', melted: ['bailiff', 'x', 4, 'guild_ring'], lit: ['x'], saved: ['toString', 'wat'], jobs: [{ k: 'kill', foe: 'ringer', n: 3 }, null, { k: '__proto__' }], brew: 'constructor', night: -4 }); check(!h.melted.length && !h.lit.length && h.saved.length === 1 && !h.jobs.length && h.brew === 'strong' && h.night === 0, 'Damaged figures get through'); }
  for (const bad of [null, {}, { cls: 'toString' }, { cls: 'witch', lvl: 'x', gear: 4, bag: [1, null, { slot: 'head' }], ranks: { brand: 99 }, gold: -3 }, { cls: 'reeve', gear: { weapon: hero.gear.weapon } }]) { const h = reviveHero(bad); if (h) { const s = addUp(h); check(Number.isFinite(s.damage), 'A damaged save breaks the game'); new Sim(h, 1).step(0.1); } }
  for (const f of FLOORS) for (const id of [...f.foes, f.boss]) check(FOES[id], `No foe ${id}`);
  console.log('Floors, items, skills and saves are sound.\n');

  const n = Number(process.argv[2] ?? 6), jobs = [];
  for (const cls of Object.keys(CLASSES)) for (const kind of Object.keys(PLAYERS)) for (let seed = 1; seed <= n; seed++) jobs.push({ cls, kind, seed, tolls: kind === 'careful' ? 3 : kind === 'usual' ? 2 : 1 });
  // Some go round at night after the First Toll.
  const byNight = jobs.length;
  for (const cls of Object.keys(CLASSES)) for (const kind of ['usual', 'careful']) for (let seed = 1; seed <= n; seed++) jobs.push({ cls, kind, seed: seed + 50, tolls: 1, nights: 20 });
  // And some take somebody along.
  const together = jobs.length;
  for (const [mode, kind] of [['gentle', 'careless'], ['gentle', 'usual'], ['grim', 'usual'], ['grim', 'careful']]) for (const cls of Object.keys(CLASSES)) for (let seed = 1; seed <= Math.ceil(n / 2); seed++) jobs.push({ cls, kind, seed, tolls: 1, mode });
  for (const mate of Object.keys(COMPANIONS)) for (const cls of Object.keys(CLASSES)) for (let seed = 1; seed <= Math.ceil(n / 2); seed++) jobs.push({ cls, kind: 'usual', seed, tolls: 1, nights: 20, mate });
  const results = await spread(import.meta.url, jobs);
  const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  console.log('class     player    toll  minutes  deaths by floor                          level  boss s  legends  stuck');
  const table = {};
  for (const cls of Object.keys(CLASSES)) for (const kind of Object.keys(PLAYERS)) for (let toll = 1; toll <= 3; toll++) {
    const games = results.filter((_, i) => i < byNight && jobs[i].cls === cls && jobs[i].kind === kind).map(g => g.filter(r => r.toll === toll)).filter(g => g.length);
    if (!games.length) continue;
    const floors = FLOORS.map((_, f) => f).map(f => games.map(g => g[f]).filter(Boolean));
    const t = { minutes: mean(games.map(g => g.reduce((a, r) => a + r.time, 0))) / 60, deaths: floors.map(rows => mean(rows.map(r => r.deaths))), level: mean(floors.at(-1).map(r => r.lvl)), boss: mean(games.flat().map(r => r.boss)), legends: mean(floors.at(-1).map(r => r.legends)), stuck: games.flat().filter(r => r.stuck).length };
    table[`${cls} ${kind} ${toll}`] = t;
    console.log(cls.padEnd(10) + kind.padEnd(10) + String(toll).padEnd(6) + t.minutes.toFixed(1).padEnd(9) + t.deaths.map(d => d.toFixed(1)).join('  ').padEnd(41) + t.level.toFixed(1).padEnd(7) + t.boss.toFixed(0).padEnd(8) + t.legends.toFixed(1).padEnd(9) + t.stuck);
  }
  console.log('\nThe Night Round after the First Toll: how deep each one fell');
  for (const cls of Object.keys(CLASSES)) for (const kind of ['usual', 'careful']) {
    const runs = results.filter((_, i) => i >= byNight && i < together && jobs[i].cls === cls && jobs[i].kind === kind).map(g => g.filter(r => typeof r.f === 'string')), deep = runs.map(r => r.length);
    console.log(cls.padEnd(10) + kind.padEnd(10) + deep.join(' ').padEnd(30) + `${(mean(runs.map(r => mean(r.map(o => o.time)))) / 60).toFixed(1)} minutes a floor`);
    check(!runs.flat().some(r => r.stuck), `${cls}, ${kind}: stuck at night`);
  }
  console.log('\nHow hard it is: a whole First Toll');
  for (const [mode, kind] of [['gentle', 'careless'], ['gentle', 'usual'], ['grim', 'usual'], ['grim', 'careful']]) {
    const all = results.filter((_, i) => jobs[i].mode === mode && jobs[i].kind === kind);
    console.log(mode.padEnd(10) + kind.padEnd(10) + `${mean(all.map(g => g.reduce((a, r) => a + r.deaths, 0))).toFixed(1)} deaths, ${(mean(all.map(g => g.reduce((a, r) => a + r.time, 0))) / 60).toFixed(1)} minutes, boss ${mean(all.flat().map(r => r.boss)).toFixed(0)} s, level ${mean(all.map(g => g.at(-1).lvl)).toFixed(1)}`);
    check(!all.flat().some(r => r.stuck), `Stuck on ${mode}`);
  }
  console.log('\nUsual players with a companion, First Toll and then the night');
  for (const mate of Object.keys(COMPANIONS)) {
    const all = results.filter((_, i) => jobs[i].mate === mate), days = all.map(g => g.filter(r => typeof r.f === 'number')), flat = days.flat();
    console.log(mate.padEnd(10) + `${mean(days.map(g => g.reduce((a, r) => a + r.deaths, 0))).toFixed(1)} deaths, ${(mean(days.map(g => g.reduce((a, r) => a + r.time, 0))) / 60).toFixed(1)} minutes, boss ${mean(flat.map(r => r.boss)).toFixed(0)} s, down ${mean(flat.filter(r => r.f).map(r => r.downs)).toFixed(1)} times a floor, nights ${all.map(g => g.filter(r => typeof r.f === 'string').length).join(' ')}`);
    check(!all.flat().some(r => r.stuck), `Stuck with ${mate}`);
  }
  const total = key => table[key].deaths.reduce((a, b) => a + b, 0);
  for (const cls of Object.keys(CLASSES)) {
    for (const kind of Object.keys(PLAYERS)) check(!table[`${cls} ${kind} 1`].stuck, `${cls}, ${kind}: somebody never finished the First Toll`);
    check(total(`${cls} careful 1`) <= 4, `${cls}: too hard for careful players`);
    check(total(`${cls} careless 1`) >= 1, `${cls}: nobody is in any danger`);
  }
}
