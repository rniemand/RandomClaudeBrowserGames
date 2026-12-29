// Checks the physics, plays simulated voyages and tests saves.
// Usage: node games/deadweight/tools/balance.mjs [voyages per ship and player, 8 by default]
// It fails if a stack that should stand creeps, sinks in or falls, if skill does not pay, if anything becomes a bad
// number, if a voyage never ends, if a day differs from itself, or if a save does not survive.
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/random.js', '../physics.js', '../sim.js');
const { Body, Space, Voyage, TICK, CARGO, SHIPS, PLAYERS, MARKS, PIECES, TIDE, STORM, CRANE, DEGREE, GRAVITY, dice, slab, kindOf, bodyOf, daily, isDay, makeManifest, simulate, newSave, loadSave, takeResults, settle, marksFor } = rules;
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const voyages = Math.max(4, Number(process.argv[2]) || 8);

// ---------------------------------------------------------------- stacks on a tilting deck

// `share` is how far the deck tilts, as a share of the tilt at which the stack would fall over on paper.
// A rocking deck also flings the top sideways, which that limit takes into account.
const STACKS = [
  { name: '20 boxes, level', wide: 1, n: 20, share: 0, period: 0, creep: 0.5 },
  { name: '20 boxes, tilted', wide: 1, n: 20, share: 0.7, period: 0, creep: 40 },
  { name: '20 boxes, rocking', wide: 1, n: 20, share: 0.7, period: 6, creep: 5 },
  { name: '20 wide boxes, rocking', wide: 2, n: 20, share: 0.7, period: 6, creep: 2 },
  { name: '20 of mixed weight, rocking', wide: 1.6, n: 20, share: 0.7, period: 6, creep: 10, weights: [1, 0.4, 2, 0.7, 3] },
  { name: '10 boxes, near the limit', wide: 1.5, n: 10, share: 0.85, period: 5, creep: 1 },
  { name: '10 of mixed weight, near it', wide: 1.5, n: 10, share: 0.85, period: 5, creep: 1, weights: [1, 0.3, 2.5] },
  { name: '10 boxes, past the limit', wide: 1.5, n: 10, share: 1.25, period: 5, falls: true },
];
function stack({ wide, n, share, period, weights = [1] }) {
  const turn = period ? (2 * Math.PI) / period : 0;
  let holds = 0, tips = 0;
  for (let i = 0; i < n; i++) {
    const m = weights[i % weights.length], up = i + 0.5, r = i + 1;
    holds += (m * GRAVITY * wide) / 2;
    tips += m * (GRAVITY * up + turn * turn * r * up);
  }
  const most = (holds / tips) * share;
  const tilt = t => most * (period ? Math.sin(t * turn) * Math.min(1, t / period) : Math.min(1, t / 4));
  const space = new Space();
  const deck = space.add(new Body([slab(-15, -0.5, 15, 0.5)], { mass: Infinity, inertia: Infinity }));
  const boxes = Array.from({ length: n }, (_, i) => space.add(new Body([slab(-wide / 2, -0.5, wide / 2, 0.5)], { y: 1 + i, density: weights[i % weights.length] })));
  let creep = 0, sink = 0, shake = 0, spent = 0, from = null, last = null, before = null;
  const steps = 90 / TICK, every = (period || 5) / TICK;
  for (let i = 0; i < steps; i++) {
    const t = i * TICK;
    deck.a = tilt(t);
    deck.w = (tilt(t + TICK) - deck.a) / TICK;
    deck.place();
    const since = performance.now();
    space.step();
    spent += performance.now() - since;
    const now = boxes.map(b => deck.toLocal(b.x, b.y));
    if (now.at(-1)[1] < n - 1.5) return { fell: t, spent: spent / i };
    if (t < 30) continue;
    for (const c of space.contacts.values()) for (const p of c.points) sink = Math.max(sink, -p.gap);
    // Creep is measured from one swing to the next, at the same moment of each. On a still deck, any movement is shaking.
    if (i % every === 0) { from ??= now; now.forEach(([x, y], k) => { creep = Math.max(creep, Math.hypot(x - from[k][0], y - from[k][1])); }); }
    if (last && before) now.forEach(([x, y], k) => { shake = Math.max(shake, Math.hypot(x - 2 * last[k][0] + before[k][0], y - 2 * last[k][1] + before[k][1])); });
    before = last;
    last = now;
  }
  return { creep: creep * 1000, sink: sink * 1000, shake: shake * 1000, spent: spent / steps };
}

// ---------------------------------------------------------------- jobs, each in a thread of its own

const fine = v => [v.x, v.v, v.swing, v.sway, v.hook, v.ballast, v.hull.x, v.hull.y, v.hull.a, v.hull.w, ...v.cargo.flatMap(({ body: b }) => [b.x, b.y, b.a, b.vx, b.vy, b.w])].every(Number.isFinite);
// Every button at random, wild aims included. The same presses must give the same voyage.
function monkey(seed) {
  const play = () => {
    const v = new Voyage({ ship: SHIPS[seed % SHIPS.length].id, seed, delivered: Infinity }), chance = dice(seed + 7);
    let fastest = 0;
    while (v.phase !== 'over') {
      if (v.steps % 7 === 0) {
        const n = chance.upTo(40);
        if (n < 8) v.aim = chance.between(-20, 20);
        else if (n < 11) v.turn(n === 8 ? -1 : 1);
        else if (n === 11) v.swap();
        else if (n < 15) v.drop();
        else if (n === 15 && v.cargo.length > 9 && seed % 3 === 0) v.castOff();
        else if (n === 16) v.helm = chance.between(-9, 9);
      }
      v.step();
      check(fine(v), `Voyage ${seed} has a bad number after ${v.steps} steps`);
      check(v.score >= 0 && v.score < 1e5 && v.space.bodies.length === v.cargo.length + 1, `Voyage ${seed} has lost count`);
      check(Math.abs(v.x) <= CRANE.reach, 'The crane left its rails');
      for (const { body: b } of v.cargo) fastest = Math.max(fastest, Math.hypot(b.vx, b.vy));
      check(v.steps * TICK < TIDE + STORM.length + 60, `Voyage ${seed} never ends`);
    }
    for (let i = 0; i < 300; i++) v.step(); // the page goes on drawing afterwards
    check(fine(v) && v.events.filter(e => e.type === 'over').length === 1, 'A voyage ended twice');
    return { result: v.result, fastest };
  };
  const a = play();
  if (seed % 4 === 0) check(same(a, play()), `Voyage ${seed} is different the second time`);
  return a;
}
function job({ kind, spec, ship, player, from, n }) {
  if (kind === 'stack') return stack(spec);
  if (kind === 'monkey') return Array.from({ length: n }, (_, i) => monkey(from + i));
  const style = { ...PLAYERS.expert, ...PLAYERS[player] };
  if (player === 'no helm') style.helm = 0;
  if (player === 'early') style.pieces = 6;
  return Array.from({ length: n }, (_, i) => {
    const since = performance.now();
    const v = simulate({ ship, seed: 1000 + from + i, delivered: player === 'newcomer' ? 0 : Infinity }, player === 'newcomer' ? PLAYERS.learner : style, from + i + 1);
    check(v.result, `${player} never ended voyage ${from + i} on ${ship}`);
    check(fine(v), `${player} got a bad number`);
    return { ...v.result, secs: v.steps * TICK, storm: v.sailed > 0, spent: performance.now() - since };
  });
}

if (worker) worker(job);
else {
  const started = performance.now();

  // Cargo and ships.
  for (const kind of CARGO) {
    const body = bodyOf(kind);
    check(body.mass > 0.1 && body.mass < 12 && body.inertia > 0 && body.right - body.left < 5.2, `${kind.name} has an odd weight or size`);
    check(Math.abs(body.bottom + body.middle.y) < 1e-9, `${kind.name} does not stand on the ground`);
    for (const part of body.parts) part.normals.forEach(([x, y], i) => part.points.forEach(([px, py]) => check((px - part.points[i][0]) * x + (py - part.points[i][1]) * y < 1e-9, `${kind.name} has a part that is hollow or drawn clockwise`)));
  }
  for (const list of [CARGO, SHIPS]) check(list[0].from === 0 && list.every((c, i) => !i || c.from >= list[i - 1].from) && new Set(list.map(c => c.id)).size === list.length, 'A list is out of order');

  // Manifests and days.
  for (let seed = 0; seed < 400; seed++) for (const delivered of [0, 600, 5500, Infinity]) {
    const list = makeManifest(dice(seed), delivered);
    check(list.length === PIECES && list.every(id => kindOf(id)?.from <= delivered) && list.filter(id => id === 'hall').length < 2, `Manifest ${seed} is wrong`);
    check(list.slice(2).every((id, i) => id !== list[i + 1]), `Manifest ${seed} repeats itself`);
    if (delivered === 5500) check(list.slice(0, 4).includes('bell'), 'New cargo is not shown soon');
  }
  check(isDay('2026-12-31') && isDay('2028-02-29') && ![null, 5, 'x', '2027-02-29', '2027-13-01', '2026-11-30', '2026-12-1'].some(isDay), 'Bad days are let through');
  check(same(new Voyage(daily('2026-12-31')).manifest, new Voyage(daily('2026-12-31')).manifest) && !same(new Voyage(daily('2026-12-31')).manifest, new Voyage(daily('2027-01-05')).manifest), 'A day is not the same for everyone, or all are');
  for (let seed = 0; seed < 60; seed++) {
    // Every wave must be announced, from the right side, before it is felt.
    const v = new Voyage({ ship: SHIPS[seed % 5].id, seed });
    v.space.step = () => {}; // nothing needs to move for this
    for (let i = 0; i < 200; i++) v.step();
    v.drop();
    v.castOff();
    const heard = [];
    while (v.phase === 'sail') { v.step(); for (const e of v.events.splice(0)) if (e.type === 'warn') heard.push([e.side, v.sailed]); }
    check(same(heard.map(h => h[0]), v.waves.map(w => w.side)) && heard.every(([, at], i) => at < v.waves[i].at - 0.5), `Storm ${seed} has a wave that comes without warning`);
  }
  // If this line changes, so has every past day.
  const pin = new Voyage(daily('2026-12-31'));
  console.log(`Daily voyage for 2026-12-31: ${pin.ship.id}, ${pin.manifest.slice(0, 5).join(', ')}, first wave ${pin.waves[0].side < 0 ? 'left' : 'right'}.`);

  // Saves.
  const save = newSave();
  const over = (ship, score, height, day) => ({ ship: SHIPS.find(s => s.id === ship), day, result: { safe: score > 0, score, height, salvage: 40 } });
  const first = settle(save, over('patience', 640, 5.2));
  check(first.best && first.old === 0 && first.gained === 640 && first.marks === 1 && same(first.cargo.map(c => c.id), ['bath']) && save.best.patience.score === 640, 'A voyage is not recorded');
  check(!settle(save, over('patience', 300, 9)).best && save.best.patience.score === 640 && save.delivered === 940, 'A worse voyage replaced a better one');
  check(!settle(save, over('patience', 0, 9)).best && save.delivered === 980 && save.voyages === 3, 'Salvage is not counted');
  check(settle(save, over('agatha', 1500, 6, '2026-12-31')).best && !save.best.agatha && save.days['2026-12-31'].score === 1500, 'A daily voyage goes in the wrong place');
  check(same(loadSave(JSON.parse(JSON.stringify(save))), save), 'A save does not load again');
  const strange = [null, 5, 'x', [], {}, { delivered: 'x', voyages: -1, best: 5, days: [] }, { delivered: NaN, best: { patience: null, ghost: { score: 5, height: 1 }, tureen: { score: 1e9, height: 1 }, agatha: { score: 5.5, height: 1 }, sisters: { score: 5 } }, days: { 'today': { score: 5, height: 1 }, '2027-02-30': { score: 5, height: 1 } }, ship: 'agatha' }, JSON.parse('{"best":{"__proto__":{"score":5,"height":1},"constructor":{"score":5,"height":1}},"ship":"constructor"}')];
  for (const bad of strange) check(same(loadSave(bad), newSave()), `A damaged save was believed: ${JSON.stringify(bad)}`);
  const tab = loadSave({ delivered: 500, best: { patience: { score: 700, height: 4 } }, sound: false });
  takeResults(tab, save);
  check(tab.best.patience.score === 700 && tab.delivered === save.delivered && tab.days['2026-12-31'].score === 1500 && tab.sound === false, 'Two tabs do not merge');
  console.log('Cargo, days and saves: all fine.');

  // Everything slow, side by side.
  const jobs = STACKS.map(spec => ({ kind: 'stack', spec }));
  for (let from = 0; from < 60; from += 6) jobs.push({ kind: 'monkey', from, n: 6 });
  const names = ['expert', 'steady', 'learner', 'careless', 'no helm', 'early'];
  for (const { id } of SHIPS) for (const player of names) for (let from = 0; from < voyages; from += 4) jobs.push({ kind: 'play', ship: id, player, from, n: Math.min(4, voyages - from) });
  for (let from = 0; from < voyages; from += 4) jobs.push({ kind: 'play', ship: 'patience', player: 'newcomer', from, n: 4 });
  const results = await spread(import.meta.url, jobs);
  const of = want => results.filter((_, i) => Object.entries(want).every(([k, v]) => jobs[i][k] === v)).flat();

  console.log(`\n${'stack'.padEnd(30)}creep, 60 s   overlap    shaking     per step`);
  const problems = [];
  STACKS.forEach((spec, i) => {
    const r = results[i];
    console.log(spec.name.padEnd(30) + (r.fell ? `fell after ${r.fell.toFixed(0)} s`.padEnd(36) : `${r.creep.toFixed(2)} mm`.padEnd(14) + `${r.sink.toFixed(2)} mm`.padEnd(11) + `${r.shake.toFixed(4)} mm`.padEnd(12)) + `${r.spent.toFixed(2)} ms`);
    if (spec.falls ? !r.fell : r.fell || r.creep > spec.creep || r.sink > 5 || r.shake > 0.5) problems.push(`The stack test failed: ${spec.name}`);
  });

  const wild = of({ kind: 'monkey' });
  console.log(`\n${wild.length} voyages with random buttons: ${wild.filter(r => r.result.safe).length} came home, ${wild.filter(r => r.result.sunk).length} capsized. Fastest cargo ${Math.max(...wild.map(r => r.fastest)).toFixed(0)} m/s.`);

  const row = (name, list) => console.log(`  ${name.padEnd(10)}${String(Math.round(mean(list.map(r => r.score)))).padStart(5)}${String(middle(list.map(r => r.score))).padStart(8)}${String(Math.max(...list.map(r => r.score))).padStart(8)}   ${`${list.filter(r => r.safe).length}/${list.length}`.padEnd(8)}${middle(list.map(r => r.aboard))} aboard, ${middle(list.map(r => r.lost))} lost, ${middle(list.map(r => r.height)).toFixed(1)} m   ${middle(list.map(r => r.secs)).toFixed(0)} s   marks ${[0, 1, 2].map(n => list.filter(r => marksFor(SHIPS.find(s => s.id === list.ship), r.score) > n).length).join('/')}`);
  console.log(`\n${''.padEnd(12)} mean  middle    best   home`);
  for (const { id, name } of SHIPS) {
    console.log(name);
    for (const player of id === 'patience' ? [...names, 'newcomer'] : names) row(player, Object.assign(of({ kind: 'play', ship: id, player }), { ship: id }));
  }
  const all = Object.fromEntries(names.map(player => [player, mean(of({ kind: 'play', player }).map(r => r.score))]));
  console.log(`\nAll ships: ${names.map(n => `${n} ${Math.round(all[n])}`).join(', ')}`);
  const order = ['expert', 'steady', 'learner', 'careless'];
  order.slice(1).forEach((name, i) => { if (all[name] >= all[order[i]]) problems.push(`${name} beats ${order[i]}`); });
  if (all['no helm'] > all.expert * 0.75) problems.push('The helm hardly matters');
  if (all.early > all.expert * 0.75) problems.push('Sailing early pays too well');
  for (const { id, marks } of SHIPS) {
    const best = of({ kind: 'play', ship: id }).map(r => r.score);
    if (!best.some(s => s >= marks[2])) problems.push(`Nobody reaches the ${MARKS[2].name} mark on ${id}`);
    if (best.filter(s => s >= marks[0]).length < best.length * 0.4) problems.push(`The ${MARKS[0].name} mark is out of reach on ${id}`);
  }
  console.log(`Slowest voyage to simulate: ${(Math.max(...of({ kind: 'play' }).map(r => r.spent)) / 1000).toFixed(1)} s. The checks took ${((performance.now() - started) / 1000).toFixed(0)} s.`);
  check(!problems.length, problems.join('. '));
  console.log('All checks passed.');
}
