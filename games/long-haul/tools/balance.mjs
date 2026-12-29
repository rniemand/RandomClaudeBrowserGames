// Checks the rules and saves, then has simulated players fly many runs. Usage: node games/long-haul/tools/balance.mjs [runs]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Run, GOODS, GOOD_IDS, SHIPS, SHIP_IDS, CAST, ODD, DAYS, TOWNS, CUT, SLIDE } = loadRules(import.meta.url, '../../../shared/random.js', '../text.js', '../sim.js');
const nobody = Object.fromEntries(Object.keys(CAST).map(k => [k, 0]));
const everybody = Object.fromEntries(Object.keys(CAST).map(k => [k, 4]));

// ---------------------------------------------------------------- players

// What a player who has not been there lately would expect a town to pay. Uses only what the game shows.
function guess(run, town, good, how) {
  const t = run.towns[town];
  const usual = GOODS[good].price * CUT * (t.makes.includes(good) ? 0.68 : t.wants.includes(good) ? 1.39 : 1);
  const arrives = run.day + 3;
  let g = usual;
  const seen = run.seen[town];
  if (seen && how.memory) {
    const trust = Math.max(0, 1 - (run.day - seen.day) / 25);
    g = seen.prices[good] * trust + usual * (1 - trust);
  }
  if (how.rumours)
    for (const e of run.rumours)
      if (e.town === town && e.good === good && arrives >= e.from && arrives <= e.to && !(seen && seen.day >= e.from)) g *= 1 + ((e.kind === 'short' ? 1.75 : 0.5) - 1) * (e.sure ? 1 : 0.4);
  return g;
}

// The best cargo to take to a town, and what it should make.
function plan(run, to, how) {
  const route = run.route(to);
  if (route.arrives > DAYS) return null;
  const takes = [];
  let room = run.ship.hold - run.aboard.reduce((n, p) => n + (ODD[p.odd].crates ?? 0), 0);
  let berths = run.ship.berths - run.aboard.length;
  let gain = run.aboard.filter(p => p.to === to).reduce((n, p) => n + p.fare, 0);
  if (how.passengers)
    for (const p of [...run.waiting].sort((a, b) => b.fare - a.fare)) {
      const crates = ODD[p.odd].crates ?? 0;
      // Somebody who is not going there may still be worth a spare berth.
      const worth = p.to === to ? p.fare : p.fare * 0.35;
      if (!berths || crates > room || (crates && p.to !== to)) continue;
      berths--;
      room -= crates;
      gain += worth;
      takes.push(p.id);
    }
  // Crate by crate, whichever good gains most. What is already in the hold costs what it would fetch here.
  const load = {};
  let money = run.money;
  for (const g of GOOD_IDS) money += run.quote('sell', g, 999).total;
  const options = GOOD_IDS.map(g => ({ g, here: run.worth(run.at, g), push: run.pushOf(run.at, g), there: guess(run, to, g, how), n: 0 }));
  for (; room > 0; room--) {
    let best = null;
    for (const o of options) {
      const cost = o.here * (1 + SLIDE * (o.push + o.n));
      const profit = o.there * (1 - SLIDE * o.n * Number(how.slide ?? 0)) - cost;
      if (cost <= money && profit > 0 && (!best || profit > best.profit)) best = { o, cost, profit };
    }
    if (!best) break;
    best.o.n++;
    money -= best.cost;
    gain += best.profit;
  }
  for (const o of options) load[o.g] = o.n;
  if (how.weather) gain -= route.storms * (run.hull > route.storms ? 30 : 400);
  const days = how.weather ? route.days.length : Math.hypot(run.here.x - run.towns[to].x, run.here.y - run.towns[to].y) / run.ship.speed;
  return { to, load, takes, rate: gain / (days + 0.3) };
}

const PLAYERS = {
  careful: { memory: true, rumours: true, slide: true, weather: true, passengers: true },
  'no rumours': { memory: true, slide: true, weather: true, passengers: true },
  'no weather': { memory: true, rumours: true, slide: true, passengers: true },
  'no passengers': { memory: true, rumours: true, slide: true, weather: true },
  'only passengers': { memory: true, rumours: true, slide: true, weather: true, passengers: true, empty: true },
  ordinary: { memory: true, rumours: true, passengers: true, weather: true, slide: true, vague: 3 }, // any of the three best ideas
  newcomer: { memory: true, passengers: true, weather: true, slide: 0.4, vague: 3 }, // the same, but ignores rumours and expects prices to slide much less than they do
  hasty: { passengers: true }, // goes by the signs on the map only
  'one route': { memory: true, rumours: true, slide: true, weather: true, passengers: true, loop: true },
};

function fly(run, how) {
  let home = null;
  let paidOn = null;
  let landed = 0;
  let trips = 0;
  let overboard = 0;
  while (!run.over) {
    for (const n of run.news) {
      if (n.type === 'landed') landed += n.paid;
      if (n.type === 'overboard') overboard += n.lost;
    }
    run.news = [];
    // Selling up to pay comes first.
    const all = GOOD_IDS.reduce((sum, g) => sum + run.quote('sell', g, 999).total, 0);
    if (run.money + all >= run.debt) {
      for (const g of GOOD_IDS) if (run.cargo[g] && run.money < run.debt) run.do('sell', g, run.cargo[g]);
      check(run.do('pay'), 'Could not pay');
      paidOn = run.day;
      break;
    }
    let plans = run.towns.map((_, i) => (i === run.at ? null : plan(run, i, how))).filter(Boolean);
    if (how.loop && home) plans = plans.filter(p => p.to === (run.at === home[0] ? home[1] : home[0]));
    plans.sort((a, b) => b.rate - a.rate);
    const best = plans[how.vague ? (run.setup.seed * 7 + trips * 5 + run.day) % Math.min(how.vague, plans.length) : 0];
    if (!best) {
      run.do('wait');
      continue;
    }
    if (how.loop && !home) home = [run.at, best.to];
    if (how.empty) for (const g in best.load) best.load[g] = 0;
    for (const g of GOOD_IDS) if (run.cargo[g] > best.load[g]) check(run.do('sell', g, run.cargo[g] - best.load[g]), 'Could not sell');
    if (how.weather) while (run.hull < run.maxHull && run.money > 200) run.do('patch');
    for (const id of best.takes) run.do('take', id);
    for (const g of [...GOOD_IDS].reverse()) {
      const { count } = run.quote('buy', g, Math.max(0, best.load[g] - run.cargo[g]));
      if (count) check(run.do('buy', g, count), 'Could not buy');
    }
    check(run.do('go', best.to), 'Could not go');
    trips++;
  }
  return { paidOn, landed, trips, overboard, short: run.debt - run.money };
}

function play({ who, ship, level, from, runs, chapters = nobody }) {
  const all = [];
  for (let seed = from; seed < from + runs; seed++) all.push(fly(new Run({ seed, ship, level, chapters }), PLAYERS[who]));
  const wins = all.filter(r => r.paidOn).map(r => r.paidOn).sort((a, b) => a - b);
  const mean = f => all.reduce((n, r) => n + f(r), 0) / all.length;
  return { won: Math.round((100 * wins.length) / runs), day: wins[wins.length >> 1] ?? '-', trips: Math.round(mean(r => r.trips)), fares: Math.round(mean(r => r.landed)), lost: mean(r => r.overboard).toFixed(1) };
}

// ---------------------------------------------------------------- checks

function rules() {
  const chance = Math.random;
  const pick = list => list[Math.floor(chance() * list.length)];
  for (let seed = 0; seed < 300; seed++) {
    const run = new Run({ seed, ship: pick(SHIP_IDS), level: seed % 4, chapters: seed % 2 ? nobody : everybody });
    check(run.towns.length === TOWNS, 'Wrong number of towns');
    for (const g of GOOD_IDS) {
      check(run.towns.filter(t => t.makes.includes(g)).length === 2, `${g} is not made in two towns`);
      check(run.towns.filter(t => t.wants.includes(g)).length === 2, `${g} is not wanted in two towns`);
    }
    // Someone who presses buttons at random, most of them not allowed.
    for (let i = 0; i < 400 && !run.over; i++) {
      const money = run.money;
      const before = JSON.stringify([run.cargo, run.day, run.hull, run.at]);
      const kind = pick(['buy', 'buy', 'sell', 'sell', 'go', 'wait', 'take', 'patch', 'pay', 'constructor', 'load']);
      const ok = run.do(kind, kind === 'go' ? Math.floor(chance() * 10) - 1 : kind === 'take' ? pick([...run.waiting.map(o => o.id), 999]) : pick([...GOOD_IDS, 'x']), pick([1, 2, 5, 30, 0, -1, 1.5]));
      if (!ok) check(run.money === money && JSON.stringify([run.cargo, run.day, run.hull, run.at]) === before, `A refused ${kind} changed something`);
      check(Number.isInteger(run.money) && run.money >= 0 && run.debt >= 0, 'Bad money');
      check(run.room >= 0 && run.hull >= 0 && run.hull <= run.maxHull && GOOD_IDS.every(g => run.cargo[g] >= 0), 'Bad hold or hull');
      check(run.aboard.length <= run.ship.berths, 'Too many aboard');
    }
    // Buying and selling at once must never pay.
    const shop = new Run({ seed, ship: 'piano', level: 0, chapters: nobody });
    for (const g of GOOD_IDS) {
      const n = shop.quote('buy', g, 5).count;
      const money = shop.money;
      if (n) check(shop.do('buy', g, n) && shop.do('sell', g, n) && shop.money < money, `Free money from ${g}`);
    }
    // A save plays back to the same run.
    const again = Run.load(JSON.parse(JSON.stringify(run.save())));
    const state = r => JSON.stringify([r.money, r.debt, r.day, r.at, r.hull, r.cargo, r.aboard, r.over, r.seen, [...r.notes]]);
    check(state(again) === state(run), 'A loaded run is different');
  }
  const good = () => ({ rules: 1, setup: { seed: 5, ship: 'margaret', level: 0, chapters: { ...nobody } }, moves: [['wait'], ['go', 3]] });
  Run.load(good());
  const bad = [null, 7, 'x', [], {}, { ...good(), rules: 99 }, { ...good(), moves: null }, { ...good(), moves: [['go', 0]] }, { ...good(), moves: [['buy', 'spark', 900]] }, { ...good(), moves: [null] }, { ...good(), moves: [['visit']] }, { ...good(), moves: [['do', 'wait']] }];
  for (const [k, values] of Object.entries({ seed: [-1, 1.5, 'a', null], ship: ['x', 'constructor', null], level: [-1, 'a', 1e9], chapters: [null, {}, { ...nobody, ada: 9 }, { ...nobody, wren: 'a' }] }))
    for (const v of values) bad.push({ ...good(), setup: { ...good().setup, [k]: v } });
  for (const data of bad) {
    let refused = false;
    try {
      Run.load(data);
    } catch {
      refused = true;
    }
    check(refused, `A damaged save was accepted: ${JSON.stringify(data)}`);
  }
  console.log(`Rules and saves are fine (300 random runs, ${bad.length} damaged saves).\n`);
}

if (worker) worker(play);
else {
  rules();
  const runs = Number(process.argv[2]) || 200;
  const jobs = [];
  for (const who in PLAYERS) jobs.push({ who, ship: 'margaret', level: 0, from: 1000, runs });
  for (const ship of SHIP_IDS) for (const level of [0, 1, 2, 4]) jobs.push({ who: 'careful', ship, level, from: 5000, runs });
  jobs.push({ who: 'careful', ship: 'margaret', level: 4, from: 5000, runs, chapters: everybody });
  const results = await spread(import.meta.url, jobs);
  console.table(results.map((r, i) => ({ player: jobs[i].who, ship: SHIPS[jobs[i].ship].name, level: jobs[i].level, gifts: jobs[i].chapters ? 'all' : '', 'won %': r.won, 'middle day': r.day, trips: r.trips, 'from fares': r.fares, 'crates lost': r.lost })));
  const won = who => results[jobs.findIndex(j => j.who === who)].won;
  check(won('careful') >= 60, 'A careful player should usually win in the first ship');
  check(won('ordinary') >= 75 && won('newcomer') >= 10 && won('newcomer') < 60, 'The first ship is too hard or too easy');
  check(won('one route') <= won('careful') / 3, 'Flying one route again and again pays too well');
  check(won('only passengers') <= 10, 'Passengers alone should not pay for a ship');
}
