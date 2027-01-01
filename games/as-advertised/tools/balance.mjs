// Checks the rules, then lets simulated players play from level 1 and spend their coins as they go.
// Usage, from the repo root: node games/as-advertised/tools/balance.mjs         the check
//                            node games/as-advertised/tools/balance.mjs tune    works out TOUGH for sim.js
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Run, Pilot, LEVELS, TOUGH, UPS, upCost, noUps, rewardAt, levelAt, MAX_FOES } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const DT = 1 / 60, TRIES = 12;

function play(number, ups, seed, style, tough) {
  const run = new Run(number, ups, seed, tough);
  const pilot = style === 'idle' ? null : new Pilot(run, style === 'keen' ? 0.12 : 0.4);
  while (!run.over && run.time < 400) {
    pilot?.step(DT);
    run.step(DT);
    run.events.length = 0;
    check(run.n <= MAX_FOES && run.count >= 0 && Number.isFinite(run.x), `Level ${number} broke`);
  }
  return run;
}
function buy(save) {
  for (;;) {
    const next = UPS.filter(u => save.ups[u.id] < u.max).sort((a, b) => upCost(a, save.ups[a.id]) - upCost(b, save.ups[b.id]))[0];
    if (!next || upCost(next, save.ups[next.id]) > save.coins) return;
    save.coins -= upCost(next, save.ups[next.id]);
    save.ups[next.id]++;
  }
}
// How tough the horde may be for both kinds of player to win most tries, with what they own by then.
function tune({ number, ups }) {
  const seeds = 8, allowed = number < 4 ? 0 : 2;
  const fair = tough => ['usual', 'keen'].every(style => {
    let lost = 0;
    // Stops as soon as the answer is known.
    for (let seed = 1; seed <= seeds && lost <= allowed; seed++) lost += play(number, ups, seed, style, tough).over !== 'won';
    return lost <= allowed;
  });
  let low = 0.05, high = 400;
  for (let i = 0; i < 9; i++) {
    const tough = Math.sqrt(low * high);
    if (fair(tough)) low = tough;
    else high = tough;
  }
  return Number((low * (number === 1 ? 0.6 : number < 4 ? 0.75 : 0.85)).toPrecision(2));
}
function job({ number, ups, style, career, levels, tuning }) {
  if (tuning) return tune({ number, ups });

  const save = { coins: 0, ups: noUps() }, rows = [];
  for (let level = 1; level <= levels; level++) for (let tries = 1; ; tries++) {
    const run = play(level, save.ups, career * 1000 + level * 50 + tries, style);
    save.coins += run.coins();
    buy(save);
    if (run.over !== 'won' && tries < TRIES) continue;
    rows.push({ level, tries, time: run.time, most: run.most, left: run.count, won: run.over === 'won' });
    break;
  }
  return rows;
}

if (worker) worker(job);
else if (process.argv[2] === 'tune') {
  // What a player owns at a level does not depend on TOUGH, so all levels can be worked out at once.
  const save = { coins: 0, ups: noUps() }, jobs = [];
  for (let number = 1; number <= LEVELS.length; number++) {
    jobs.push({ tuning: true, number, ups: { ...save.ups } });
    save.coins += rewardAt(number) * 1.4;
    buy(save);
  }
  console.log(`const TOUGH = [${(await spread(import.meta.url, jobs)).join(', ')}];`);
} else {
  for (let n = 1; n < 200; n++) {
    const level = levelAt(n);
    check(level.tough > 0 && level.horde.every(([, c]) => c > 0) && !(level.left.door > 1500 && level.right.door), `Level ${n} is wrong`);
    check(JSON.stringify(level) === JSON.stringify(levelAt(n)), `Level ${n} is not the same twice`);
  }
  check(TOUGH.length === LEVELS.length, 'TOUGH needs a number for every level');
  const idle = play(1, noUps(), 1, 'idle');
  check(idle.over === 'lost', 'Doing nothing wins level 1');
  const levels = 26, hard = [];
  const jobs = ['keen', 'usual'].flatMap(style => [1, 2, 3, 4, 5].map(career => ({ career, style, levels })));
  const all = await spread(import.meta.url, jobs);
  const middle = list => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
  for (const style of ['keen', 'usual']) {
    const mine = all.filter((_, i) => jobs[i].style === style);
    console.log(`\n${style}\nlevel  tries (each)          seconds  biggest squad  left at the end`);
    for (let i = 0; i < levels; i++) {
      const rows = mine.map(r => r[i]);
      const mid = key => String(Math.round(middle(rows.map(r => r[key]))));
      console.log(`${String(i + 1).padStart(5)}  ${rows.map(r => r.tries).join(' ').padEnd(20)}  ${mid('time').padStart(7)}  ${mid('most').padStart(13)}  ${mid('left').padStart(15)}`);
    }
    // All rows are shown before anything stops the script.
    const stuck = mine.flat().filter(r => !r.won).map(r => r.level);
    if (stuck.length) hard.push(`${style}: level ${[...new Set(stuck)].join(', ')}`);
    check(middle(mine.map(r => r[0].tries)) <= 2, 'Level 1 is too hard');
  }
  check(!hard.length, `Cannot be won in ${TRIES} tries. ${hard.join('; ')}`);
}
