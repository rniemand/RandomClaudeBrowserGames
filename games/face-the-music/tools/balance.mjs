// Checks the rules and saves of Face the Music, then plays it with simulated players and prints the pace.
// Usage: node games/face-the-music/tools/balance.mjs [hours]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../data.js', '../sim.js');
const { Sim, PLAYERS, PLAYER, SKILLS, RUMOURS, BOSSES, DUETS, BEAT, FAREWELL, END_STREET, LAST_STREET, MAX, DISTRUST, dice, priceOf, lessonPrice, healthAt, rosesAt } = R;
const DT = 0.05;

// beat: share of the beats that are hit. mash: extra presses a second, at any moment. every: seconds between looks at the panel.
// skills: 'timed', 'ready' (at once) or none. fames: what the band is known for. spend: the kinds of rumour bought.
// front: how the front row is chosen, 'best' or 'first' (whoever joined first, never changed).
function play({ seed, beat = 0, mash = 0, every = 5, skills = null, fame = 'thump', spend = 'thump', front = 'best', hours = 14, leave = true, stopAt = END_STREET }) {
  const chance = dice(seed);
  const sim = new Sim(null, chance.fraction);
  const at = { bosses: {}, tours: [], end: null, lost: 0, won: 0, longest: 0, early: 0, picks: {}, rows: {} };
  let look = 0;
  let mashed = 0;
  let bought = 0;
  let gained = 0;
  let beatNow = -1;
  const row = () => sim.front.slice().sort().join('+');

  // What the band does in a second in the long run, for comparing things to buy.
  const power = (boss = false) => {
    const m = sim.monster;
    sim.monster = null;
    const resting = !beat && !mash;
    let band = sim.band(true);
    if (!resting && sim.has('fenn')) band /= 2;
    if (!resting && sim.fame === 'doze') band /= 2;
    if (!resting) band /= 1.3 ** sim.rumours.sleep;
    if (sim.has('agnes')) band *= sim.duet('big') ? 3 : 2;
    if (sim.has('rosa') && beat) band *= 1 + 0.05 * sim.grooveMax * 0.8;
    if (skills && sim.has('nell')) band *= 1.2;
    if (skills && sim.has('mo')) band *= 1.25;
    if (boss) band *= sim.toBoss;
    const was = sim.groove;
    sim.groove = beat ? sim.grooveMax * 0.8 : 0;
    const hits = beat / BEAT * sim.strike(true) + mash * sim.strike(!!sim.rumours.jazz) + (sim.rumours.robot ? sim.strike(true) / BEAT : 0);
    sim.groove = was;
    sim.monster = m;
    return (band + hits) * sim.pay ** 0.5;
  };
  const tryOut = change => {
    const undo = change();
    sim.refresh();
    const p = power();
    undo();
    sim.refresh();
    return p;
  };
  const shop = t => {
    for (let i = 0; i < 400; i++) {
      const now = power();
      let best = null;
      for (const { id } of PLAYERS) {
        const level = sim.levels[id];
        for (const n of level % 25 ? [1, 25 - (level % 25)] : [1, 25]) {
          const price = priceOf(id, level, n);
          if (price > Math.max(sim.coins * 1.5, 30)) continue;
          const gain = (tryOut(() => { sim.levels[id] += n; return () => { sim.levels[id] -= n; }; }) - now) / price;
          if (!best || gain > best.gain) best = { gain, price, go: () => sim.buy(id, n) };
        }
        if (sim.lessonReady(id)) {
          const price = lessonPrice(id, sim.lessons[id]);
          const gain = (tryOut(() => { sim.lessons[id]++; return () => { sim.lessons[id]--; }; }) - now) / price;
          if (!best || gain > best.gain) best = { gain, price, go: () => sim.learn(id) };
        }
      }
      if (!best || best.price > sim.coins) break;
      check(best.go(), 'Could not buy');
      const wait = t - bought;
      at.longest = Math.max(at.longest, wait);
      if (t < 3600) at.early = Math.max(at.early, wait);
      bought = t;
    }
    for (const { id } of PLAYERS) if (sim.styleReady(id)) {
      const solo = tryOut(() => { sim.style[id] = 'solo'; return () => { sim.style[id] = null; }; });
      const team = tryOut(() => { sim.style[id] = 'team'; return () => { sim.style[id] = null; }; });
      sim.setStyle(id, solo >= team ? 'solo' : 'team');
      at.picks[solo >= team ? 'solo' : 'team'] = (at.picks[solo >= team ? 'solo' : 'team'] ?? 0) + 1;
    }
  };
  let rowIn = 0;
  const line = () => {
    if (front !== 'best' || (sim.monster.boss && sim.gap <= 0)) return;
    const hired = PLAYERS.filter(p => p.id !== 'you' && sim.levels[p.id]).map(p => p.id);
    const was = sim.front;
    // Swaps one at a time, then a whole duet, whatever helps most.
    let best = was;
    let top = power(true);
    const test = f => {
      sim.front = f;
      sim.refresh();
      const p = power(true);
      if (p > top * 1.02) { top = p; best = f; }
    };
    for (let round = 0; round < 3; round++) {
      const from = best;
      for (const id of hired) if (!from.includes(id)) {
        if (from.length < sim.places) test([...from, id]);
        for (const out of from) test([...from.filter(f => f !== out), id]);
      }
      for (const d of DUETS) if (d.pair.every(p => hired.includes(p))) test([...d.pair, ...from.filter(f => !d.pair.includes(f))].slice(0, sim.places));
    }
    sim.front = best;
    sim.refresh();
  };
  const spreadAll = () => {
    for (let go = true; go;) {
      const wanted = RUMOURS.filter(r => r.kind === 'all' || r.kind === spend).map(r => ({ id: r.id, price: sim.rumourPrice(r.id) })).filter(r => r.price !== null).sort((a, b) => a.price - b.price);
      go = !!wanted[0] && sim.spread(wanted[0].id);
    }
  };

  let t = 0;
  for (; t < hours * 3600; t += DT) {
    sim.step(DT);
    // Even who never presses has to earn the first coins.
    if (!beat && !mash && t < 120 && Math.floor(t / 0.3) !== Math.floor((t - DT) / 0.3)) sim.press();
    if (beat) {
      const now = Math.round(sim.clock / BEAT);
      if (now !== beatNow && sim.offBeat < 0.06) {
        beatNow = now;
        if (chance.fraction() < beat) sim.press();
      }
    }
    if (mash && (mashed += DT * mash) >= 1) {
      mashed--;
      sim.press();
    }
    if (skills) {
      const m = sim.monster;
      const good = m.boss && sim.gap <= 0 && (skills === 'ready' || !m.covers || (m.age % 10 >= 4 && m.age % 10 < 4.2) || sim.on.stop > 0);
      if (skills === 'ready' || good) for (const s of SKILLS) if (sim.canUse(s.id) && (skills === 'ready' || s.id !== 'encore' || sim.lastSkill === 'stop' || sim.lastSkill === 'swell')) sim.use(s.id);
    }
    if ((look -= DT) <= 0) {
      look = every;
      shop(t);
      if ((rowIn -= every) <= 0) {
        rowIn = 30;
        line();
        for (const id of sim.front) at.rows[id] = (at.rows[id] ?? 0) + 1;
      }
      if (leave && sim.rosesNow && t - gained > Math.max(every * 3, 420) && sim.tourTime > 600) {
        at.tours.push({ t, best: sim.best, roses: sim.rosesNow, front: row() });
        check(sim.farewell(fame), 'Could not say farewell');
        spreadAll();
        gained = t;
      }
    }
    for (const e of sim.events) {
      if (e.type === 'won') {
        at.won++;
        if (!at.bosses[e.street]) at.bosses[e.street] = t;
      } else if (e.type === 'lost') at.lost++;
      else if (e.type === 'end') at.end = t;
      else if (e.type === 'street' && sim.street === sim.best && !sim.retry && sim.climb) gained = t;
    }
    sim.events.length = 0;
    if (sim.bestEver > stopAt || at.end) break;
  }
  check(Number.isFinite(sim.coins) && sim.coins >= 0, 'Coins broke');
  return { ...at, t, bestEver: sim.bestEver, levels: sim.levels, row: row(), rumours: sim.rumours };
}

function checks() {
  // Prices add up, and buying as many as possible never costs more than there is.
  const s = new Sim(null, dice(1).fraction);
  let sum = 0;
  for (let i = 0; i < 25; i++) sum += priceOf('olga', i);
  check(Math.abs(sum / priceOf('olga', 0, 25) - 1) < 1e-9, 'The price of many is not the sum of the prices');
  for (let i = 0; i < 2000; i++) {
    s.coins = 10 ** (s.chance() * 299);
    s.levels.pip = Math.floor(s.chance() * 3000);
    const had = s.coins;
    const could = priceOf('pip', s.levels.pip) <= had;
    check(s.buy('pip', 'max') === could && s.coins >= 0 && s.coins <= had, 'Buying the most went wrong');
  }

  // Big numbers can be read.
  const { bigNumber } = R;
  for (const [n, text] of [[0, '0'], [2.5, '2.5'], [999, '999'], [999.7, '1.00K'], [999999, '1.00M'], [1234, '1.23K'], [45600, '45.6K'], [1e33, '1.00Dc'], [999e33, '999Dc'], [1e36, '1.00e36'], [MAX, '1.00e300']]) check(bigNumber(n) === text, `${n} is written as ${bigNumber(n)}`);
  check(bigNumber(1234567, true) === '1.23e6', 'The other way of writing is wrong');

  // Everything stays a number at the far end.
  const f = new Sim(null, dice(2).fraction);
  f.coins = MAX;
  for (const { id } of PLAYERS) { f.levels[id] = 7990; f.lessons[id] = 3; f.style[id] = 'solo'; }
  for (const r of RUMOURS) f.rumours[r.id] = r.max;
  f.rosesEver = 1e60;
  f.best = f.bestEver = LAST_STREET;
  f.known = Object.fromEntries(SKILLS.map(k => [k.id, true]));
  f.refresh();
  for (const { id } of PLAYERS) f.toggleFront(id);
  f.travel(LAST_STREET - 1);
  for (let i = 0; i < 3000; i++) {
    f.step(0.05);
    f.press();
    for (const k of SKILLS) f.use(k.id);
    check([f.coins, f.monster.hp, f.monster.full, f.band(), f.strike(true), f.worth].every(Number.isFinite), `Not a number at street ${f.street}`);
  }
  check(f.street <= LAST_STREET && healthAt(LAST_STREET) < 1e290 && Number.isFinite(rosesAt(LAST_STREET)), 'Went past the last street');

  // A lost boss: back one street, nothing taken, and another try by itself. Without a hand it is lost.
  const b = new Sim(null, dice(3).fraction);
  b.best = b.bestEver = 5;
  b.levels.pip = 3;
  b.refresh();
  b.travel(5);
  check(b.monster.boss, 'No boss in street 5');
  b.monster.hp = b.monster.full = 1e9;
  b.step(35);
  check(b.street === 4 && b.retry > 0 && b.events.some(e => e.type === 'lost'), 'A boss was not lost');
  b.levels.pip = 200;
  b.refresh();
  b.step(60);
  check(b.best > 5, 'The boss was never tried again');
  b.setClimb(false);
  const stay = b.street;
  b.step(30);
  check(b.street === stay || isBossStreet(stay), 'Did not stay');

  // The beat: on it is better, off it builds nothing, and mashing is not twice as good as keeping time.
  const rhythm = (n, how) => {
    const g = new Sim(null, dice(9).fraction);
    g.monster.hp = g.monster.full = 1e12;
    let total = 0;
    for (let i = 0; i < 1200; i++) { g.step(DT); if (how(g, i)) total += g.press()?.amount ?? 0; }
    return { total, groove: g.groove };
  };
  const kept = rhythm(0, g => g.offBeat < 0.01);
  const off = rhythm(0, (g, i) => i % 12 === 6);
  const mashed = rhythm(0, (g, i) => i % 3 === 0);
  check(kept.total > off.total * 4 && off.groove === 0 && kept.groove >= 9, 'Keeping the beat is not worth it');
  check(mashed.total < kept.total * 1.8, `Mashing beats keeping time: ${mashed.total / kept.total}`);

  // Time away: a limit, no pay for no time, and nothing to gain by moving the clock.
  const a = new Sim(null, dice(4).fraction);
  a.levels.olga = 30;
  a.refresh();
  const hour = 36e5;
  check(a.returned(1e12) === null, 'Paid on the first day');
  const once = a.returned(1e12 + 8 * hour).coins;
  check(once > 0 && a.returned(1e12 + 1e6 * hour).coins === once, 'Time away has no limit');
  check(a.returned(1e12) === null && a.returned(1e12 + 9 * hour) === null, 'Moving the clock back pays');
  a.step(DISTRUST + 1);
  check(a.returned(1e12 + 20 * hour)?.coins > 0, 'Time away never pays again');
  check(a.away(NaN) === null && a.away(-5) === null && a.away(Infinity).time < 1e5, 'Odd times');

  // A farewell keeps what it should.
  const r = new Sim(null, dice(5).fraction);
  check(!r.farewell('thump'), 'Said farewell too soon');
  r.best = r.bestEver = FAREWELL + 20;
  r.known.roll = true;
  r.levels.olga = 60;
  check(r.farewell('doze') && r.roses === rosesAt(FAREWELL + 20) && r.levels.olga === 0 && r.known.roll && r.bestEver === FAREWELL + 20 && r.best === 1, 'A farewell went wrong');
  const thrown = r.roses;
  check(r.spread('arms') && r.roses < thrown && r.forget() && r.roses === thrown && !r.rumours.arms, 'Rumours were not taken back');
  for (const bad of ['__proto__', 'constructor', undefined]) check(!r.buy(bad) && !r.learn(bad) && !r.setStyle(bad, 'solo') && !r.spread(bad) && !r.use(bad), 'Took an odd id');

  // Every front row place does something for somebody.
  for (const { id, front } of PLAYERS) check(id === 'you' || front, `${id} does nothing in front`);

  // Saves: the same after a reload, and never broken by damage.
  const v = new Sim(null, dice(6).fraction);
  v.best = v.bestEver = 62;
  v.rosesEver = 500;
  v.roses = 500;
  v.tours = 2;
  v.fame = 'show';
  v.spread('row');
  v.coins = 1e30;
  for (const { id } of PLAYERS) { v.buy(id, 60); v.learn(id); v.setStyle(id, 'team'); }
  v.travel(58);
  v.use('roll');
  const text = JSON.stringify(v.save());
  const again = new Sim(JSON.parse(text)).save();
  for (const k of Object.keys(again)) check(JSON.stringify(again[k]) === JSON.stringify(JSON.parse(text)[k]), `A save changed: ${k}`);
  const root = JSON.parse(text);
  let tried = 0;
  const spoil = node => {
    for (const k in node) {
      const was = node[k];
      for (const bad of [null, -1, 1e308, 0.5, 'x', '__proto__', {}, [], true, [null], { a: 1 }]) {
        node[k] = bad;
        const d = new Sim(JSON.parse(JSON.stringify(root)), dice(++tried).fraction);
        for (let i = 0; i < 30; i++) { d.step(0.1); d.press(); }
        d.buy('pip', 'max');
        d.returned(2e12);
        for (const s2 of SKILLS) d.use(s2.id);
        check([d.coins, d.band(), d.strike(true), d.monster.hp, d.roses].every(Number.isFinite) && d.coins >= 0 && d.roses >= 0 && d.roses <= d.rosesEver && d.front.length <= d.places && d.street <= d.best, `Damaged ${k} (${JSON.stringify(bad)}) broke the game`);
      }
      node[k] = was;
      if (was && typeof was === 'object') spoil(was);
    }
  };
  spoil(root);
  console.log(`Rules and saves are sound. ${tried} damaged saves tried.\n`);
}
const isBossStreet = s => s % 5 === 0;

if (worker) worker(play);
else {
  checks();
  const hours = Number(process.argv[2]) || 14;
  const kinds = {
    'Keeps the beat, times skills (thumper)': { beat: 0.8, skills: 'timed' },
    'The same, but skills at once': { beat: 0.8, skills: 'ready' },
    'Beat, no skills': { beat: 0.8 },
    'Beat and timed skills, as a show-stopper': { beat: 0.8, skills: 'timed', fame: 'show', spend: 'show' },
    'Mashes, skills at once': { mash: 5, skills: 'ready' },
    'Never presses, looks once a minute (sleepwalker)': { every: 60, fame: 'doze', spend: 'doze' },
    'Rests, but uses skills (sleepwalker)': { every: 10, skills: 'timed', fame: 'doze', spend: 'doze' },
    'Beat and skills, never changes the front row': { beat: 0.8, skills: 'timed', front: 'first' },
    'Beat and skills, never says farewell': { beat: 0.8, skills: 'timed', leave: false },
    'Half the beats, looks every 40 seconds, timed skills (closest to a person)': { beat: 0.5, every: 40, skills: 'timed' },
  };
  const jobs = Object.entries(kinds).flatMap(([name, k]) => [1, 2].map(seed => ({ name, seed, hours, ...k })));
  const started = Date.now();
  const results = await spread(import.meta.url, jobs);
  const min = t => (t === undefined || t === null ? '-' : t < 36e3 ? `${Math.round(t / 60)}m` : `${(t / 3600).toFixed(1)}h`);
  jobs.forEach((j, i) => {
    const r = results[i];
    if (j.seed === 1) console.log(j.name);
    console.log(`  bosses ${[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100, 125].map(s => `${s}:${min(r.bosses[s])}`).join(' ')}. ${r.end ? `Ending after ${(r.end / 3600).toFixed(1)}h` : `Street ${r.bestEver} after ${(r.t / 3600).toFixed(1)}h`}, ${r.won} bosses won, ${r.lost} lost`);
    console.log(`  farewells ${r.tours.slice(0, 7).map(t => `${min(t.t)} at ${t.best} (${t.roses})`).join(', ') || 'none'}${r.tours.length > 7 ? ` and ${r.tours.length - 7} more` : ''}. Longest wait between buying ${min(r.longest)}, in the first hour ${min(r.early)}. Front ${r.row}. ${JSON.stringify(r.picks)}`);
  });
  const rows = {};
  for (const r of results) for (const id in r.rows) rows[id] = (rows[id] ?? 0) + r.rows[id];
  const looks = Object.values(rows).reduce((a, b) => a + b);
  console.log(`\nIn the front row: ${Object.entries(rows).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${Math.round(n / looks * 100)}%`).join(', ')}`);
  console.log(`\n${((Date.now() - started) / 1000).toFixed(0)} s`);
}
