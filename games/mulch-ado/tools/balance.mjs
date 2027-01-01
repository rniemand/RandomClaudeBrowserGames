// Checks the rules and saves, then lets simulated players play whole seasons. Under a minute.
// Usage, from the repo root: node games/mulch-ado/tools/balance.mjs [players of each kind, 3]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Sim, Pilot, TREE, NODES, STRAINS, KINDS, PERKS, FINDS, HORDES, LAST, MAX_VEG, HALF, SEASON_FROM, checkState, freshState } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const DT = 1 / 20;

// Plays until horde `until` is beaten or the time is up. `seasons` is how often to start again on the way.
function play({ skill, seed, hours, until = LAST, seasons = 0 }) {
  let sim = new Sim({}, seed), pilot = new Pilot(sim, skill), clock = 0, left = seasons;
  const at = [], tries = [], starts = [];
  let crowd = 0;
  while (clock < hours * 3600 && sim.done < until) {
    pilot.step(DT);
    sim.step(DT);
    clock += DT;
    crowd = Math.max(crowd, sim.veg.length);
    for (const e of sim.events) {
      if (e.type === 'won') at[e.n - 1] = clock / 60;
      if (e.type === 'lost') tries[e.n - 1] = (tries[e.n - 1] ?? 0) + 1;
    }
    sim.events.length = 0;
    if (!Number.isFinite(sim.mulch) || sim.mulch < 0 || sim.veg.length > MAX_VEG + 1 || sim.veg.some(v => !(Math.abs(v.x) <= HALF + 2.1 && v.z <= 0))) throw new Error('Something broke');
    if (left && sim.done >= SEASON_FROM + 2) {
      left--;
      starts.push(clock / 60);
      sim = new Sim(sim.newSeason(), seed + 99);
      pilot = new Pilot(sim, skill);
    }
  }
  return { at, tries, starts, done: sim.done, minutes: clock / 60, crowd, finds: Object.keys(sim.finds).length, seeds: sim.seeds, tree: sim.tree, crew: sim.crew };
}

if (worker) worker(play);
else {
  // The tree
  for (const n of TREE) {
    check(!n.after || NODES.has(n.after), `${n.id} hangs on nothing`);
    check((n.need ?? 0) >= (NODES.get(n.after)?.need ?? 0), `${n.id} opens before what it hangs on`);
  }
  check(new Set(TREE.map(n => n.at.join())).size === TREE.length, 'Two upgrades are in the same place');
  check(HORDES.length === LAST, 'A horde has no name');
  check(Object.keys(STRAINS).join() === Object.keys(KINDS).join(), 'A kind has no strains');

  // Sweeping
  const s = new Sim({}, 1);
  s.make('spud', { x: 0, z: -6 });
  Object.assign(s.hand, { x: 0, z: -6, toX: 0, toZ: -6, down: true });
  for (let i = 0; i < 30; i++) { s.hand.toZ += 0.2; s.step(1 / 60); }
  check(s.veg.some(v => v.z > -1), 'Sweeping does not carry a spud');
  // A horde without any defence is lost, and nothing is taken away
  const weak = new Sim({ done: 5, mulch: 500 }, 2);
  weak.ring();
  for (let i = 0; i < 4000 && weak.horde; i++) weak.step(DT);
  check(weak.events.some(e => e.type === 'lost') && weak.done === 5 && weak.mulch >= 500, 'A lost horde goes wrong');
  // Seeds buy finds until there is nothing left to find
  const digger = new Sim({ seeds: 1e6 }, 4);
  for (let i = 0; i < 100; i++) digger.buyDig();
  check(digger.digCost === null && Object.values(digger.finds).every(l => l === 5), 'Digging does not find everything');
  // Saves
  const rich = new Sim({ mulch: 1e15, seeds: 999, done: 12, rosettes: 40, finds: { hat: 2, jar: 5 }, worn: ['hat'] }, 3);
  for (const n of TREE) for (let i = 0; i < 9; i++) rich.buyNode(n.id);
  for (const k in KINDS) rich.pickStrain(k, STRAINS[k][1].id);
  for (const p of PERKS) rich.buyPerk(p.id);
  for (let i = 0; i < 20; i++) rich.hire('bees');
  check(TREE.every(n => rich.level(n.id) === Math.min(n.max, 9)), 'Some upgrades cannot be reached');
  const kept = rich.saved();
  check(JSON.stringify(checkState(JSON.parse(JSON.stringify(kept)))) === JSON.stringify(kept), 'A save does not come back the same');
  check(JSON.stringify(checkState({ mulch: 'x', tree: { thump: -1, no: 3 }, finds: [], worn: 'hat', strains: { spud: 'jacket' }, done: 1e9, dial: 5 })) === JSON.stringify(freshState()), 'A damaged save is believed');
  const next = rich.newSeason();
  check(next.finds.jar === 5 && next.mulch === 0 && next.season === 2 && !Object.keys(next.tree).length, 'A new season keeps the wrong things');
  check(Object.keys(FINDS).length === 12, 'Finds are missing');

  const many = Number(process.argv[2]) || 3, jobs = [];
  const add = job => { for (let i = 1; i <= many; i++) jobs.push({ ...job, seed: i }); };
  add({ name: 'keen', skill: 'keen', hours: 3 });
  add({ name: 'thump only', skill: 'thump', hours: 3 });
  add({ name: 'idle', skill: 'idle', hours: 3 });
  add({ name: 'keen, 2 seasons', skill: 'keen', hours: 3, seasons: 1 });
  const results = await spread(import.meta.url, jobs);
  const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];
  const groups = Map.groupBy(jobs.map((job, i) => ({ name: job.name, ...results[i] })), r => r.name);
  for (const [name, runs] of groups) {
    const times = Array.from({ length: LAST }, (_, n) => (runs.filter(r => r.at[n]).length > runs.length / 2 ? Math.round(middle(runs.map(r => r.at[n] ?? 999))) : '-'));
    const lost = Array.from({ length: LAST }, (_, n) => middle(runs.map(r => r.tries[n] ?? 0)));
    console.log(`${name.padEnd(16)} hordes beaten ${runs.map(r => r.done).join(' ')}   finds ${runs.map(r => r.finds).join(' ')}   largest crowd ${Math.max(...runs.map(r => r.crowd))}${runs[0].starts.length ? `   new season at ${runs.map(r => Math.round(r.starts[0])).join(' ')} min` : ''}`);
    console.log(`  minute of each win  ${times.join(' ')}\n  times lost before   ${lost.join(' ')}`);
  }
  if (process.argv[3]) console.log(results[0].tree, results[0].crew, results[0].seeds);
  const done = name => middle(groups.get(name).map(r => r.done)), minutes = name => middle(groups.get(name).map(r => r.minutes));
  check(done('keen') === LAST, 'The story cannot be finished in three hours');
  check(minutes('keen') < minutes('idle') * 0.8, 'Quick hands do not pay');
  check(done('idle') >= 3, 'The neighbours are no use on their own');
}
