// Checks the valleys, the rules and the saves, and has simulated signallers play every valley.
// Usage: node games/branch-line/tools/balance.mjs [shifts per signaller, 10 if not given]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';
import { SKILLS, advise, work } from './signaller.mjs';

const { VALLEYS, ENGINES, KINDS, TICK, Shift, Line, starsFor, loadSave, settle, opened, starCount, lengthOf, dice } =
  loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../valleys.js', '../sim.js');
const valley = id => VALLEYS.find(v => v.id === id);
const runs = Number(process.argv[2]) || 10;

// ---------------------------------------------------------------- what one thread does

function play({ i, skill, n }) {
  const v = VALLEYS[i], days = [], over = [];
  for (let k = 0; k < n; k++) {
    if (skill === 'random') {
      // Pulls levers at random. Whatever a player does, a shift has to end, with sensible numbers.
      const s = new Shift(v), chance = dice(k + 1);
      while (s.phase === 'play' && s.time < 900) {
        if (chance.upTo(45) === 0) s.work(chance.pick(s.line.controls));
        s.step();
        s.events.length = 0;
        for (const t of s.trains) check(t.at >= 0 && t.speed >= 0 && t.speed <= 3.2, `${v.name}: a train has gone wrong at ${s.time}`);
      }
      check(s.phase !== 'play', `${v.name}: random shift ${k + 1} never ends`);
      continue;
    }
    const day = work(new Shift(v), SKILLS[skill], dice(k + 1), 900);
    check(day.phase !== 'play', `${v.name}: a day never ends for ${skill}`);
    days.push({ stars: starsFor(day), onTime: day.onTime, bumps: day.bumps, time: day.time });
    if (k < 8) over.push(work(new Shift(v, { overtime: true, seed: k + 50 }), SKILLS[skill], dice(k + 1), 900).home);
  }
  return { days, over };
}

// ---------------------------------------------------------------- layouts

function layouts() {
  check(new Set(VALLEYS.map(v => v.id)).size === VALLEYS.length, 'Two valleys share an id');
  for (const v of VALLEYS) {
    const line = new Line(v), { controls } = line;
    for (const n of Object.values(line.nodes)) check(n.x >= 0.5 && n.x <= 27.5 && n.y >= 0.5 && n.y <= 14.5, `${v.name}: ${n.id} is off the map`);
    for (const a of controls) for (const b of controls) check(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 2, `${v.name}: two levers are too close for a finger`);
    check(controls.length <= 12, `${v.name}: more levers than keys`);
    check(new Set(Object.values(v.places).map(p => p.sign)).size === line.places.length, `${v.name}: two places share a sign`);
    for (const [from, to, kind] of v.services) {
      const start = line.nodes[from].sides['+'][0], route = line.route(start.edge, start.dir, to);
      check(route, `${v.name}: no way from ${from} to ${to}`);
      for (const { edge, dir } of route.steps) {
        const s = edge.signals[dir];
        if (s) check(s.room > lengthOf(kind), `${v.name}: a ${kind} does not fit at a signal between ${from} and ${to} (${s.room.toFixed(1)})`);
      }
    }
  }
}

// ---------------------------------------------------------------- what the tips teach

// A shift with trains of our own: [from, to, kind, due].
function staged(id, list) {
  const s = new Shift(valley(id));
  const trains = list.map(([from, to, kind, due]) => ({ from, to, kind, due }));
  s.table = { count: 0, next() { this.count++; return trains.shift(); } };
  s.coming = s.table.next();
  Object.defineProperty(s, 'total', { value: list.length });
  s.lever = name => s.line.controls.find(c => (c.node?.id ?? c.place?.id ?? `${s.line.end(c.edge, -c.dir).node.id}>${s.line.end(c.edge, c.dir).node.id}`) === name);
  s.run = until => { while (s.phase === 'play' && s.time < until) s.step(); return s; };
  s.order = () => s.events.filter(e => e.type === 'home').map(e => `${e.train.kind} ${e.train.from}${e.train.to}`);
  return s;
}
function lessons() {
  // Long Sallow: let run, two trains meet head-on past the loop. Hold one there, and both get home on time.
  const two = [['W', 'E', 'local', 6], ['E', 'W', 'local', 10]];
  check(staged('long-sallow', [['W', 'E', 'local', 6], ['E', 'W', 'local', 12]]).run(120).bumps + staged('long-sallow', two).run(120).bumps > 0, 'Long Sallow: nothing goes wrong without signals');
  for (const second of [8, 10, 12, 14]) {
    const s = staged('long-sallow', [['W', 'E', 'local', 6], ['E', 'W', 'local', second]]);
    s.work(s.lever('T>R'));
    while (s.phase === 'play' && s.time < 120) {
      // Lets it go once the other one is safely in the loop.
      const other = s.trains.find(t => t.from === 'E');
      if (s.lever('T>R').red && other && other.trail.at(-1).edge === s.lever('B>L').edge) s.work(s.lever('T>R'));
      s.step();
    }
    check(s.bumps === 0 && s.onTime === 2, `Long Sallow: holding a train does not work (second train at ${second})`);
  }
  // Slatehollow: a goods train waits in the siding while the express goes past.
  const pass = staged('slatehollow', [['Q', 'C', 'goods', 6], ['W', 'D', 'express', 12]]);
  pass.work(pass.lever('G'));
  pass.work(pass.lever('Y2>H'));
  while (pass.phase === 'play' && pass.time < 120) {
    const goods = pass.trains.find(t => t.kind === 'goods'), fast = pass.trains.find(t => t.kind === 'express');
    if (goods && goods.speed === 0 && goods.at > 1 && pass.lever('G').node.set === 1 && !pass.lever('G').waiting) { pass.work(pass.lever('G')); pass.work(pass.lever('K')); }
    if (fast?.arrived && pass.lever('Y2>H').red) { pass.work(pass.lever('Y2>H')); pass.work(pass.lever('K')); }
    pass.step();
  }
  check(pass.order().join() === 'express WD,goods QC' && pass.onTime === 2 && !pass.complaints, `Slatehollow: overtaking does not work: ${pass.order()}`);
  // Saltmarsh Cross: trains on crossing tracks do bump, and a signal prevents it.
  const cross = due => [['W', 'C', 'local', 6], ['N', 'S', 'local', due]];
  const times = Array.from({ length: 24 }, (_, i) => 4 + i * 0.5).filter(t => t !== 6);
  const bad = times.filter(t => staged('saltmarsh', cross(t).sort((a, b) => a[3] - b[3])).run(120).bumps);
  check(bad.length > 2, 'Saltmarsh Cross: the crossing is no danger');
  for (const t of bad) {
    const s = staged('saltmarsh', cross(t).sort((a, b) => a[3] - b[3]));
    s.work(s.lever('O>P'));
    while (s.phase === 'play' && s.time < 120) {
      const other = s.trains.find(u => u.from === 'N');
      if (s.lever('O>P').red && (other?.arrived || (s.time > 30 && !other))) s.work(s.lever('O>P'));
      s.step();
    }
    check(s.bumps === 0 && s.home === 2, `Saltmarsh Cross: holding a train does not work at ${t}`);
  }
  // Points under a train wait until it has gone.
  const slow = staged('nettlecombe', [['W', 'A', 'local', 6]]), J = slow.lever('J');
  while (!slow.blocked(J.node)) slow.step();
  slow.work(J);
  check(J.waiting && J.node.set === 0, 'Points moved under a train');
  slow.run(60);
  check(!J.waiting && J.node.set === 1 && slow.onTime === 1, 'Points that waited never moved');
  // A train too close to a signal goes past it, and one further off stops at it.
  const late = staged('long-sallow', [['W', 'E', 'local', 6]]), T = late.lever('T>R');
  const past = () => late.trains.length && late.trains[0].trail.at(-1).edge === T.edge;
  while (!past()) late.step();
  late.work(T);
  late.run(30);
  check(late.trains[0].speed === 0 && Math.abs(late.trains[0].at - T.at) < 0.05, 'A train does not stop at a red signal');
}

// Every bump of a careless player should have been announced while there was time to do something.
function warnings() {
  let bumps = 0, told = 0, steps = 0, on = 0;
  for (const v of VALLEYS) for (let k = 0; k < 6; k++) {
    const s = new Shift(v, { overtime: true, seed: k + 1 }), since = new Map();
    let next = 0;
    while (s.phase === 'play' && s.time < 200) {
      const danger = s.danger();
      for (const t of s.trains) if (!danger.has(t)) since.delete(t); else if (!since.has(t)) since.set(t, s.time);
      if (s.time >= next) { const l = advise(s, SKILLS.points)[0]; if (l) { s.work(l.control); next = s.time + 1; } }
      s.step();
      steps++;
      if (danger.size) on++;
      for (const e of s.events.splice(0)) if (e.type === 'bump') { bumps++; if (e.trains.every(t => s.time - (since.get(t) ?? s.time) >= 1.5)) told++; }
    }
  }
  console.log(`Warnings: ${told} of ${bumps} bumps announced at least 1.5 s before, and shown ${Math.round(100 * on / steps)}% of the time`);
  check(bumps > 50 && told / bumps > 0.9, 'Bumps come without a warning');
}

// ---------------------------------------------------------------- saves

function saves() {
  const fresh = JSON.stringify(loadSave(null));
  for (const bad of [{}, { valleys: [] }, { valleys: 'x' }, { valleys: { nettlecombe: 7, constructor: { stars: 3 } } }, { trains: -4, engine: 'nope', valleys: { nettlecombe: { stars: 'three' } } }, { trains: 1.5, valleys: null }, { valleys: { nettlecombe: { overtime: 99 } } }, { engine: 'brass' }]) {
    check(JSON.stringify(loadSave(bad)) === fresh, `A bad save got through: ${JSON.stringify(bad)}`);
  }
  check(loadSave({ valleys: { nettlecombe: { stars: 99, onTime: 1e9, overtime: 12 } } }).valleys.nettlecombe.onTime === valley('nettlecombe').trains, 'Too much on time');
  const save = loadSave(null);
  const day = work(new Shift(VALLEYS[0]), SKILLS.sharp, dice(1));
  const news = settle(save, day);
  check(news.opened && opened(save) === 2 && starCount(save) === 3 && news.best && save.trains === day.home, 'A good day is not saved');
  const more = settle(save, work(new Shift(VALLEYS[0], { overtime: true, seed: 3 }), SKILLS.sharp, dice(1)));
  check(more.best && save.valleys.nettlecombe.overtime > 0 && starCount(save) === 3, 'Overtime is not saved');
  const again = loadSave(JSON.parse(JSON.stringify(save)));
  check(JSON.stringify(again) === JSON.stringify(save), 'A save changes when it is loaded');
  const lost = loadSave(null);
  settle(lost, work(new Shift(VALLEYS[0]), null, dice(1)));
  check(!lost.valleys.nettlecombe && opened(lost) === 1, 'A closed line counts as a finished day');
  const all = loadSave({ valleys: Object.fromEntries(VALLEYS.map(v => [v.id, { stars: 3 }])) });
  check(opened(all) === VALLEYS.length && ENGINES.at(-1).need <= starCount(all), 'The last engine cannot be won');
}

// ---------------------------------------------------------------- everything

if (worker) worker(play);
else {
  layouts();
  lessons();
  warnings();
  saves();
  const names = [...Object.keys(SKILLS), 'random'];
  const jobs = VALLEYS.flatMap((_, i) => names.map(skill => ({ i, skill, n: runs })));
  const results = await spread(import.meta.url, jobs);
  const mean = (list, f) => list.reduce((sum, x) => sum + f(x), 0) / list.length;
  for (const [i, v] of VALLEYS.entries()) {
    const of = skill => results[jobs.findIndex(j => j.i === i && j.skill === skill)];
    const length = Math.round(mean(of('sharp').days, d => d.time));
    console.log(`\n${v.name}: ${v.trains} trains in ${Math.floor(length / 60)}:${String(length % 60).padStart(2, '0')}, ${new Line(v).controls.length} levers`);
    for (const skill of Object.keys(SKILLS)) {
      const { days, over } = of(skill);
      console.log(`  ${skill.padEnd(7)} stars ${days.map(d => d.stars).join('')}  on time ${mean(days, d => d.onTime).toFixed(1)}  bumps ${mean(days, d => d.bumps).toFixed(1)}  overtime ${over.sort((a, b) => a - b).join(' ')}`);
    }
    check(of('idle').days.every(d => !d.stars), `${v.name}: doing nothing is enough`);
    check(of('sharp').days.every(d => d.stars === 3), `${v.name}: a sharp signaller cannot get three stars`);
    check(mean(of('steady').days, d => d.stars) >= 2, `${v.name}: too hard for a steady signaller`);
    check(of('novice').days.filter(d => d.stars).length >= runs / 2, `${v.name}: too hard for a novice`);
    if (v.signals.length) check(of('points').days.every(d => d.stars < 3), `${v.name}: the signals are not needed`);
  }
  console.log('\nAll checks passed.');
}
