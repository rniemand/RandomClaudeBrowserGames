// Checks many roads and drives simulated players down them.
// Usage: node games/switchback/tools/balance.mjs [weekly roads, 60 by default]
// It fails if a road cannot be finished or comes too close to itself, if medal times are out of reach or out of order,
// if clean driving is not the quickest, if the same inputs give a different run, or if a ghost does not load again.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const names = 'Run, Driver, BAKERS, KINDS, MEDALS, OLD_ROADS, FIRST_WEEK, CLEAR, STEP, GAP, addWeeks, weekOf, isWeek, isRoad, makeRoad, simulate, clearance, medalFor, packTrail, unpackTrail, ghostAt, sine, cosine, dice';
const { Run, Driver, BAKERS, KINDS, MEDALS, OLD_ROADS, FIRST_WEEK, CLEAR, STEP, GAP, addWeeks, weekOf, isWeek, isRoad, makeRoad, simulate, clearance, medalFor, packTrail, unpackTrail, ghostAt, sine, cosine, dice } =
  vm.runInThisContext(`(() => {${code}; return { ${names} }; })()`);
const check = (ok, what) => { if (!ok) throw new Error(what); };
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const weeks = Number(process.argv[2]) || 60;

// Nothing that may differ between browsers.
const plain = code.replace(/\/\/.*/g, '');
check(!/Math\.(sin|cos|tan|a?tan2?|pow|exp|log\w*|hypot|cbrt|random)\b|\*\*/.test(plain), 'sim.js uses arithmetic that can differ between browsers');
for (let x = -20; x < 20; x += 0.01) check(Math.abs(sine(x) - Math.sin(x)) < 1e-7 && Math.abs(cosine(x) - Math.cos(x)) < 1e-7, `sine is wrong at ${x}`);

// Weeks.
check(weekOf('2026-12-28') === '2026-12-28' && weekOf('2027-01-03') === '2026-12-28' && weekOf('2027-01-04') === '2027-01-04', 'Weeks start on the wrong day');
check(weekOf('2020-01-01') === FIRST_WEEK && !isWeek('2026-12-29') && !isWeek('2026-02-31') && isRoad('proving') && !isRoad('constructor'), 'Bad road ids are let through');

// Drivers `on keys` steer all or nothing and react late, which is roughly how people drive.
const STYLES = {
  'learner on keys': { keys: true, react: 6, late: 5, hold: true, early: 3, slow: 4.2, aim: 0.7, cut: 0.6, keen: 2.5, trust: 0.75, ease: 0.6 },
  'steady on keys': { keys: true, react: 6, late: 3, hold: true, early: 1, slow: 4.7, aim: 0.69, cut: 0.97, keen: 2.5, trust: 0.8, ease: 0.56 },
  'never slides': { plain: true, early: 8.4, slow: 7, aim: 0.54, cut: 0.69, keen: 5.3, trust: 0.98 },
  'never brakes': { never: true, aim: 0.4, cut: 0.6, keen: 6, trust: 1 },
  'brakes everywhere': { top: 13, aim: 0.45, cut: 0, keen: 3, trust: 0.7 },
  'slides everywhere': { wild: true, aim: 0.45, cut: 0.3, keen: 3.2, trust: 1 },
  'weaves on straights': { ...BAKERS[0], snake: true },
};
const roads = [];
const slowest = { made: 0 };
const results = Object.fromEntries(Object.keys(STYLES).map(k => [k, { ratio: [], hits: [], medals: [0, 0, 0, 0] }]));
const ids = [...OLD_ROADS.map(r => r.id), ...Array.from({ length: weeks }, (_, i) => addWeeks(FIRST_WEEK, i))];
for (const id of ids) {
  const since = performance.now();
  const road = makeRoad(id);
  slowest.made = Math.max(slowest.made, performance.now() - since);
  const lesson = id === 'proving';
  const near = clearance(road);
  check(near >= CLEAR, `${id} comes within ${near.toFixed(1)} m of itself`);
  for (let i = 1; i < road.n; i++) check(road.z[i] < road.z[i - 1], `${id} turns back up the mountain at ${i * GAP} m`);
  check(Math.max(...road.bend.map(Math.abs)) < 1 / 12, `${id} has a bend that is too tight`);
  check(road.baker.time > (lesson ? 35 : 65) && road.baker.time < 110, `${id} takes the baker ${road.baker.time} s`);
  check(road.baker.time < road.medals[0] && road.medals[0] < road.medals[1] && road.medals[1] < road.medals[2], `${id} has medals out of order`);
  check(road.baker.hits <= 3, `The baker hits ${road.baker.hits} walls on ${id}`);
  check(medalFor(road, road.baker.time) === 0 && medalFor(road, 999) === 3, `${id} gives the wrong medal`);
  check(makeRoad.length === 1 && (roads.length % 8 || JSON.stringify(makeRoad(id)) === JSON.stringify(road)), `${id} is different the second time`);
  for (const [name, style] of Object.entries(STYLES)) {
    const got = simulate(road, style);
    check(Number.isFinite(got.time), `${name}: could not finish ${id}`);
    const r = results[name];
    if (lesson) continue;
    r.ratio.push(got.time / road.baker.time);
    r.hits.push(got.hits);
    r.medals[medalFor(road, got.time)]++;
  }
  // The ghost must survive being stored, and stay close to the run it came from.
  const text = packTrail(road.baker.trail);
  const back = unpackTrail(text, road, road.baker.time);
  check(back && JSON.stringify(back) === JSON.stringify(road.baker.trail), `The ghost of ${id} does not load again`);
  check(!unpackTrail(text.slice(0, -40), road, road.baker.time) && !unpackTrail(text.replace(/\d/, 'x'), road, road.baker.time) && !unpackTrail(text, road, road.baker.time + 5), 'A damaged ghost was accepted');
  slowest.ghost = Math.max(slowest.ghost ?? 0, text.length);
  roads.push(road);
}
check(new Set(roads.map(r => r.mark)).size === roads.length, 'Two roads are the same');
check(new Set(roads.map(r => r.name)).size === roads.length || weeks > 200, 'Two roads share a name');
roads.slice(OLD_ROADS.length + 1).forEach((r, i) => { const last = roads[OLD_ROADS.length + i]; check(r.kind !== last.kind && r.light !== last.light, `${r.id} is too much like the week before`); });

// Any inputs at all: the same ones give the same run, and nobody ends up off the mountain or stuck.
const chance = dice(99);
for (let n = 0; n < 24; n++) {
  const road = roads[n % roads.length];
  const inputs = Array.from({ length: 1200 }, () => [chance.between(-1, 1), chance.upTo(4) === 0]);
  const play = () => {
    const run = new Run(road);
    let furthest = 0, since = 0;
    for (let i = 0; !run.done && i < 900 / STEP; i++) {
      const [steer, brake] = inputs[Math.floor(i / 24) % inputs.length];
      run.steer = steer;
      run.brake = brake;
      run.step();
      check([run.x, run.y, run.z, run.a, run.vx, run.vz].every(Number.isFinite), `Random driving broke the cart on ${road.id}`);
      check(Math.abs(run.d) < run.half + 2.3 && run.speed < 60, `Random driving left the road on ${road.id}`);
      if (run.s > furthest + 1) { furthest = run.s; since = i; }
      check(i - since < 12 / STEP, `Random driving got stuck on ${road.id} at ${run.s.toFixed(0)} m`);
    }
    check(run.done, `Random driving did not finish ${road.id}`);
    return run;
  };
  const [a, b] = [play(), play()];
  check(a.time === b.time && JSON.stringify(a.trail) === JSON.stringify(b.trail), 'The same inputs gave a different run');
  const ghost = unpackTrail(packTrail(a.trail), road, a.time);
  check(ghost, 'A real ghost was refused');
  const half = ghostAt(ghost, 5), then = ghost[50];
  check(Math.hypot(half.x - then[0] / 50, half.z - then[2] / 50) < 0.01, 'The ghost is in the wrong place');
}
// Facing the wrong way with the brake held is the worst way to stop. Letting go must always free it.
for (const turn of [0, 1.6, 3.1, -1.6]) {
  const run = new Run(roads[2]);
  run.a += turn;
  run.brake = true;
  for (let i = 0; i < 600; i++) run.step();
  run.brake = false;
  for (let i = 0; i < 1200; i++) run.step();
  check(run.s > roads[2].start + 25, `A cart left facing ${turn} does not get going`);
}

const at = name => middle(results[name].ratio);
check(at('never slides') > 1.01, 'Sliding is not worth it');
for (const name of ['never brakes', 'brakes everywhere', 'slides everywhere', 'weaves on straights']) check(at(name) > at('never slides') + 0.03, `${name} is too quick`);
check(results['steady on keys'].medals[3] <= weeks * 0.1, 'Medals are out of reach on keys');

for (const kind of ['lesson', ...Object.keys(KINDS)]) {
  const some = roads.filter(r => r.kind === kind);
  if (!some.length) continue;
  const of = f => middle(some.map(f));
  console.log(`${kind.padEnd(8)}${String(some.length).padStart(3)} roads  ${of(r => r.finish)} m  ${of(r => r.marks.filter(m => m.what === 'hairpin').length)} hairpins  baker ${of(r => r.baker.time).toFixed(1)} s, ${of(r => r.baker.kicks)} kicks  medals ${[0, 1, 2].map(i => of(r => r.medals[i]).toFixed(1)).join(' / ')}`);
}
console.log(`\n${'driver'.padEnd(21)}time against the baker   walls  gold/silver/bronze/none`);
for (const [name, r] of Object.entries(results)) console.log(`${name.padEnd(21)}${at(name).toFixed(2)} (${Math.min(...r.ratio).toFixed(2)} to ${Math.max(...r.ratio).toFixed(2)})`.padEnd(46), String(middle(r.hits)).padStart(4), ` ${r.medals.join(' / ')}`);
console.log(`\nClosest a road comes to itself: ${Math.min(...roads.map(r => clearance(r))).toFixed(0)} m. Slowest road to make: ${slowest.made.toFixed(0)} ms. Largest ghost: ${(slowest.ghost / 1024).toFixed(1)} KB.`);
console.log('All checks passed.');
