// Checks every floor and the saves. Usage: node games/nightshift/tools/balance.mjs (from the repo root)
import { check, spread, worker } from '../../../shared/tools/rules.mjs';
import { blunder, route, rules, walk } from './route.mjs';

const { FLOORS, TILES, Night, CRASH, GUARD, COATS, badgeCount, loadSave, newSave, opened, settle, takeResults } = rules;
const STARTS = [0, 3, 7, 12, 18]; // seconds after the guards begin their rounds
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const end = n => ({ phase: n.phase, seen: n.seen, broken: n.broken, clock: n.clock });

function play({ i }) {
  const floor = FLOORS[i], routes = STARTS.map(s => route(floor, s));
  // The same way in the real game, by someone a little late.
  const walks = routes.flatMap(r => (r.path ? [0, 0.15, 0.3].map(late => end(walk(floor, r.path, late))) : []));
  // Straight there and back without a look at the guards, from 20 different moments: how often is it clean?
  const blunders = [true, false].map(dash => Array.from({ length: 20 }, (_, n) => blunder(floor, dash, n * 1.3)).filter(n => n.phase === 'away' && !n.seen).length);

  // Two minutes at the window: nobody may see a cat who only waits.
  const wait = new Night(floor);
  for (let n = 0; n < 7200; n++) wait.step();

  // Every vase must be heard by someone, at some point of the rounds.
  const vases = floor.map.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'v' ? [{ x: x + 0.5, y: y + 0.5, ears: 0 }] : [])));
  const round = new Night(floor);
  for (let n = 0; n < 3600; n++) { round.step(); for (const v of vases) if (round.guards.some(g => Math.hypot(g.x - v.x, g.y - v.y) <= CRASH)) v.ears++; }
  const deaf = vases.filter(v => v.ears < 360).map(v => `${v.x - 0.5},${v.y - 0.5}`);

  // Random buttons, to look for a cat in a wall or a guard who gets stuck.
  let bad = '', caught = 0;
  for (let k = 0; k < 25; k++) {
    let seed = i * 1000 + k + 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const night = new Night(floor);
    let want = night.want;
    for (let n = 0; n < 3600 && night.phase === 'play'; n++) {
      if (n % 25 === 0) { const a = random() * 6.3; want = random() < 0.15 ? { x: 0, y: 0, dash: false } : { x: Math.cos(a), y: Math.sin(a), dash: random() < 0.4 }; if (random() < 0.3) night.swipe(); }
      night.want = want;
      night.step();
      if (!night.tile(night.cat.x, night.cat.y).cat) bad = `the cat got into a wall with seed ${k}`;
      if (night.guards.some(g => !night.tile(g.x, g.y).guard)) bad = `a guard walked through something with seed ${k}`;
      if (![night.cat.x, night.cat.y, ...night.guards.flatMap(g => [g.x, g.y, g.a])].every(Number.isFinite)) bad = 'a number broke';
    }
    if (night.phase === 'caught') caught++;
    else {
      // Left alone, everyone must go back to their rounds, or to sleep.
      night.moveCat = () => {}; night.cat.hidden = true; night.phase = 'play'; night.cat.x = night.cat.y = -50; night.has = false;
      for (let n = 0; n < 3600; n++) night.step();
      if (night.guards.some(g => g.mode !== 'patrol' || (g.sleeps && !g.asleep))) bad = `a guard never calmed down with seed ${k}`;
    }
  }
  return { times: routes.map(r => r.time ?? r.stuck), walks, blunders, seen: wait.seen, notice: Math.max(...wait.guards.map(g => g.notice)), deaf, bad, caught };
}

if (worker) worker(play);
else {
  const started = performance.now(), problems = [];
  const need = (ok, what) => { if (!ok) problems.push(what); };

  for (const f of FLOORS) {
    const all = f.map.join(''), w = f.map[0].length, h = f.map.length;
    check(f.map.every(r => r.length === w), `${f.name} has rows of different lengths`);
    check([...all].every(c => TILES[c]), `${f.name} has an unknown tile`);
    check([...all].filter(c => c === 'E').length === 1 && [...all].filter(c => c === '*').length === 1, `${f.name} needs one window and one exhibit`);
    check(f.map.every((r, y) => (y && y < h - 1) ? r[0] === '#' && r[w - 1] === '#' : /^#+$/.test(r)), `${f.name} has a hole in its outer wall`);
    check(f.tips.length === 2 && f.par > 0 && f.loot && f.about, `${f.name} is unfinished`);
    const night = new Night(f);
    for (const g of night.guards) g.stops.forEach((stop, i) => {
      check(night.tile(stop.x, stop.y).guard, `${f.name} sends a guard into something at ${stop.x - 0.5}, ${stop.y - 0.5}`);
      const to = g.stops[(i + 1) % g.stops.length], way = night.way(stop, to), last = way.at(-1) ?? stop;
      check(last.x === to.x && last.y === to.y, `${f.name} has a guard who cannot reach ${to.x - 0.5}, ${to.y - 0.5}`);
    });
    for (const c of f.cams ?? []) check(f.map[c.at[1]][c.at[0]] === '#', `${f.name} has a camera in mid-air`);
  }
  check(new Set(FLOORS.map(f => f.id)).size === FLOORS.length, 'Two floors share an id');

  // Senses.
  const lab = { id: 'lab', par: 1, map: ['##########', '#E.......#', '#...C....#', '#.v.t...*#', '##########'], guards: [{ route: [[8, 1, 0, 180]] }] };
  const at = (x, y, change = () => {}) => { const n = new Night(lab); n.cat.x = x; n.cat.y = y; change(n); n.guard(n.guards[0]); return n.guards[0].sight; };
  check(at(5.5, 1.5) && !at(2.5, 1.5) && !at(8.5, 3.5) && !at(4.5, 3.5, n => { n.cat.hidden = true; }) && at(8.5, 2.2), 'Guards see what they should not, or miss what they should see');
  const loud = new Night(lab);
  loud.cat.x = 3.3; loud.cat.y = 3.5;
  check(loud.target()?.x === 2 && loud.swipe() && !loud.swipe(), 'A vase cannot be swiped, or can be twice');
  for (let n = 0; n < 60; n++) loud.step();
  check(loud.broken === 1 && loud.guards[0].mode !== 'patrol', 'Nobody heard the vase');
  check(rules.CAT.walk > GUARD.walk && rules.CAT.dash > GUARD.run, 'The cat is slower than a guard');

  // The lesson of the second floor: break the vase in the passage, run round, and slip in by the cat flap while he looks at it.
  const trick = new Night(FLOORS[1]);
  const go = (x, y) => { for (let n = 0; n < 600 && trick.phase === 'play' && Math.hypot(x - trick.cat.x, y - trick.cat.y) > 0.12; n++) { const far = Math.hypot(x - trick.cat.x, y - trick.cat.y); trick.want = { x: (x - trick.cat.x) / far, y: (y - trick.cat.y) / far, dash: Math.hypot(trick.guards[0].x - trick.cat.x, trick.guards[0].y - trick.cat.y) > 4.5 }; trick.step(); } trick.want = { x: 0, y: 0, dash: false }; };
  go(4.5, 4.5);
  go(4.5, 7.5);
  go(5.4, 8.5);
  check(trick.swipe(), 'The vase on the second floor is out of reach');
  for (const [x, y] of [[4.5, 7.5], [4.5, 5.5], [6.5, 3.5], [8.5, 3.5], [15.5, 3.5], [8.5, 3.5], [6.5, 3.5], [1.5, 1.5]]) go(x, y);
  console.log(`The vase trick: ${trick.phase} after ${trick.clock.toFixed(1)} s, seen ${trick.seen}.`);
  check(trick.phase === 'away', 'The vase trick does not work on the second floor');

  // Saves.
  const save = newSave(), [one, two] = FLOORS;
  const first = settle(save, one, { time: 12.5, seen: 0, broken: 2 });
  check(first.best && !first.ghost && same(first.fresh, ['swift', 'unseen']) && first.opened && opened(save) === 2 && save.broken === 2, 'A night is not recorded');
  const second = settle(save, one, { time: 99, seen: 3, broken: 0 });
  check(!second.best && same(second.fresh, ['tidy']) && save.floors.shop.time === 12.5 && !save.floors.shop.ghost && badgeCount(save) === 3, 'A slower night is recorded wrongly');
  check(same(settle(save, two, { time: 10, seen: 0, broken: 0 }).coats.map(c => c.id), ['marmalade']) && save.floors.spoons.ghost, 'A coat is not won');
  save.coat = 'marmalade';
  check(same(loadSave(JSON.parse(JSON.stringify(save))), save), 'A save does not load again');
  for (const bad of [null, 5, 'x', [], {}, { floors: [], coat: 'fog', broken: -1 }, { floors: { shop: null, attic: { time: 5 }, spoons: { time: 'x' }, busts: { time: -1 }, maps: { time: null } }, coat: 5, broken: 1.5 }, JSON.parse('{"floors":{"__proto__":{"time":5},"constructor":{"time":5}},"coat":"constructor"}')]) check(same(loadSave(bad), newSave()), `A damaged save was believed: ${JSON.stringify(bad)}`);
  const tab = loadSave({ floors: { shop: { time: 9, swift: true } }, broken: 1 });
  takeResults(tab, save);
  check(tab.floors.shop.time === 9 && tab.floors.shop.tidy && tab.floors.spoons && tab.broken === 2, 'Two tabs do not merge');
  check(COATS.at(-1).need === FLOORS.length * 3, 'The last coat should need every badge');
  console.log('Floors, senses and saves: all fine.\n');

  const results = await spread(import.meta.url, FLOORS.map((_, i) => ({ i })));
  console.log(`${'floor'.padEnd(24)}swift  best clean route from each start      clean if run or walked blindly   random: caught`);
  results.forEach((r, i) => {
    const f = FLOORS[i], times = r.times.filter(Number.isFinite), best = Math.min(...times);
    console.log(f.name.padEnd(24) + String(f.par).padEnd(7) + r.times.map(t => (Number.isFinite(t) ? t.toFixed(1) : 'none').padStart(6)).join(' ').padEnd(41) + `${r.blunders[0]}/20, ${r.blunders[1]}/20`.padEnd(33) + `${r.caught}/25`);
    need(times.length === STARTS.length, `${f.name} cannot always be done clean`);
    need(r.walks.filter(w => w.phase === 'away' && !w.seen && !w.broken).length >= r.walks.length * 0.75, `The routes on ${f.name} fail when walked`);
    need(f.par >= best * 1.3, `Swift is too tight on ${f.name}`);
    need(i === 0 || Math.max(...r.blunders) <= (i < 4 ? 12 : 5), `${f.name} can be done without looking`);
    need(!r.seen && r.notice < GUARD.doubt, `The window on ${f.name} is not safe`);
    need(!r.deaf.length, `Nobody hears the vase at ${r.deaf.join(' and ')} on ${f.name}`);
    need(!r.bad, `${f.name}: ${r.bad}`);
  });
  console.log(`\nThe checks took ${((performance.now() - started) / 1000).toFixed(0)} s.`);
  check(!problems.length, problems.join('. '));
  console.log('All checks passed.');
}
