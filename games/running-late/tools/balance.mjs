// Checks the rules and saves of Running Late, then plays it with simulated players.
// Usage: node games/running-late/tools/balance.mjs [journeys per kind of player and delay, 24 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, ROOMS, ENGINES, EVENTS, EVENT, PLANTS, PLANT, REGIONS, LINES, STOPS, TRADES, NOTCHES, LEGS, COLS, FLOORS, NIGHT, DELAYS, FITTINGS, BASICS, makeMap, revive, dice, hash } = R;
const DT = 0.2;

// eye: the share of salvage they mark. think: seconds between looks at the train. wit: how often they pick the best move over any move.
// care: how late they let it get before hurrying.
const PLAYERS = {
  first: { eye: 0.45, think: 18, wit: 0.55, care: -9 },
  usual: { eye: 0.7, think: 9, wit: 0.75, care: -6 },
  keen: { eye: 0.95, think: 4, wit: 1, care: -3 },
  sunny: { eye: 0.95, think: 4, wit: 1, care: 9 }, // As keen, but runs early and lives on solar panels.
  dusky: { eye: 0.95, think: 4, wit: 1, care: -12 }, // As keen, but runs late on purpose.
};

// Every place where `id` could be built.
function places(sim, id) {
  const out = [];
  sim.s.cars.forEach((car, c) => {
    for (let f = 0; f < FLOORS; f++) for (let k = 0; k < COLS; k++) if (!sim.room(c, f, k) && !sim.wrong(id, c, f, k)) out.push([c, f, k]);
  });
  return out;
}
function rate(sim, id, [c, f, k]) {
  const def = ROOMS[id], cl = sim.climate(c, f, k), near = sim.beside(c, f, k);
  let n = def.roof ? f * 2 - (f === 0 ? 5 : 0) : -f * 0.2;
  if (!def.hardy) n += cl.warm + (def.warm ?? 0) === 1 ? 2 : cl.warm + (def.warm ?? 0) >= 2 ? 1 : 0;
  if (id === 'thermopile') n += 3 * (Math.max(0, ...near.map(r => ROOMS[r.id].warm ?? 0)) - Math.min(0, ...near.map(r => ROOMS[r.id].warm ?? 0)));
  if (id === 'mirror') n += 4 * near.filter(r => r.id === 'solar').length;
  if (id === 'solar') n += 3 * near.filter(r => r.id === 'mirror').length;
  if (id === 'digester') n += 4 * near.filter(r => r.id === 'planter').length;
  if (id === 'parlour') n += 4 * near.filter(r => ROOMS[r.id].hands).length;
  if (def.warm > 0) n += near.filter(r => !ROOMS[r.id].hardy).length;
  return n;
}
function place(sim, id, wit, chance) {
  const spots = places(sim, id);
  if (!spots.length) return null;
  if (chance() > wit) return spots[Math.floor(chance() * spots.length)];
  return spots.sort((a, b) => rate(sim, id, b) - rate(sim, id, a))[0];
}
// What the train needs most, in order.
function wants(sim, sunny) {
  const { s, list, cap } = sim, knows = id => s.known.includes(id), n = id => list.filter(l => l.room.id === id).length;
  const out = [];
  const first = ids => ids.filter(knows);
  const grade = REGIONS[Math.min(4, sim.region + (s.leg % 5 > 2 ? 1 : 0))].grade / REGIONS[sim.region].grade;
  const line = { climb: 1.35, descent: 0.6, gale: 1.15 }[sim.here.line] ?? 1;
  const need = sim.drag / line * grade * 1.5 + sim.flow.use.power; // Enough to go brisk now and then.
  const have = 5 * sim.gift('pile') + list.reduce((sum, l) => sum + ({ solar: 5.5 * sim.gift('solar') * (sunny ? 1.4 : 0.9), wind: 3.5, boiler: 17 * sim.gift('boiler') }[l.room.id] ?? l.power ?? 0), 0);
  const hands = list.filter(l => l.def.hands).length;
  const beans = list.filter(l => l.room.id === 'planter' && !l.room.plant).length * 3.5 * sim.gift('grow');
  const eats = sim.flow.use.food;
  if (beans < eats - 0.6) out.push('planter');
  const makes = sim.flow.make.water, drinks = sim.flow.use.water;
  if (s.water < 18 && drinks > makes + 3) out.push(...first(['condenser', 'dewnet']));
  if (hands >= s.people.length && s.people.length >= sim.beds) out.push('bunks');
  if (have < need && sunny) out.push(...(n('solar') > 1 && n('mirror') < n('solar') / 2 ? first(['mirror']) : []), 'solar');
  if (have < need) out.push(...(hands < s.people.length && s.fuel > 12 ? ['boiler'] : []), ...first(['thermopile', 'wind', 'solar', 'boiler']).filter(id => id !== 'boiler' || hands < s.people.length));
  if (s.water < cap.water * 0.5 && drinks > makes + 6) out.push(...first(['condenser', 'dewnet']));
  if (s.people.length >= sim.beds && s.people.length < 9) out.push('bunks');
  if (n('tank') < 1 + sim.region) out.push('tank');
  if (n('battery') < sim.region) out.push('battery');
  if (n('store') < 1 && s.scrap > cap.scrap * 0.7) out.push('store');
  if (hands < s.people.length) out.push(...first(['kitchen', 'workshop', 'grabber']).filter(id => !n(id)));
  if (n('flywheel') < 4) out.push(...first(['flywheel']));
  if (!n('lookout')) out.push(...first(['lookout']));
  if (n('planter') && !n('digester')) out.push(...first(['digester']));
  if (n('solar') > 1 && !n('mirror')) out.push(...first(['mirror']));
  return out;
}
function manage(sim, wit, chance, used, sunny) {
  const { s } = sim;
  for (const l of sim.list) if (l.room.broken && s.scrap >= 3) sim.mend(l.car, l.floor, l.col);
  // Rare plants go where they thrive, in a new garden if need be.
  for (const id of [...s.pots]) {
    const suits = ([c, f, k]) => PLANT[id].wants.every(w => sim.suits(w, sim.climate(c, f, k)));
    if (chance() > wit) continue;
    const beds = sim.list.filter(l => l.room.id === 'planter' && !l.room.plant), spare = beds.length * 3.5 - 3.5 > sim.flow.use.food;
    const bed = spare && beds.find(l => suits([l.car, l.floor, l.col]));
    if (bed) sim.plant(id, bed.car, bed.floor, bed.col);
    else {
      const spot = places(sim, 'planter').find(suits);
      if (spot && s.scrap >= sim.cost('planter').scrap + 8 && sim.build('planter', ...spot)) sim.plant(id, ...spot);
    }
  }
  if (s.fittings.arm < 1 && s.parts >= 4) sim.buyFitting('arm');
  if (s.parts > 5 && s.scrap > 30) sim.buyFitting(['motor', 'arm', 'plough'].filter(f => sim.fittingCost(f)).sort((a, b) => sim.fittingCost(a).parts - sim.fittingCost(b).parts)[0] ?? 'motor');
  let list = wants(sim, sunny);
  if (chance() > wit && list.length) list = [s.known[Math.floor(chance() * s.known.length)]];
  for (const id of list.slice(0, 3)) {
    const spot = place(sim, id, wit, chance);
    if (!spot) {
      if (sim.carCost && s.scrap >= sim.carCost.scrap) sim.buyCar();
      break;
    }
    if (sim.build(id, ...spot)) used[id] = (used[id] ?? 0) + 1;
    break; // Saves up for the first wish rather than buying the second.
  }
  if (sim.carCost && places(sim, 'bunks').length < 2 && sim.has(sim.carCost)) sim.buyCar();
}
function steer(sim, care) {
  const { s } = sim, charge = s.power / sim.cap.power;
  const { make, use } = sim.flow;
  const fits = n => make.power - use.power >= sim.drag * (NOTCHES[n].v / 10) ** 1.4;
  let n = 2;
  if (s.eve < care) n = charge > 0.25 || fits(3) ? 3 : 2;
  if (s.eve < care - 7) n = charge > 0.15 ? 4 : 3;
  if (s.eve > Math.max(5, care + 2)) n = 2;
  if (s.eve > 12) n = 1;
  if (s.eve >= care && s.eve < Math.max(5, care + 2) && (charge > 0.8 || fits(3))) n = 3;
  const rock = s.items.find(i => i.kind === 'rock' && !i.taken && sim.ahead(i) > 0 && sim.ahead(i) < sim.rockReach);
  if (rock && care > -8 && sim.ahead(rock) / Math.max(1, s.speed) < rock.hp * sim.armTime * 1.1 + 1) n = 1;
  sim.setNotch(n);
}
// How much a gift from a stop is worth right now.
function worth(sim, option) {
  const { s, cap } = sim, each = { scrap: 1, parts: 3, fuel: s.fuel < 15 ? 1.6 : 0.6, water: s.water < 20 ? 1.4 : 0.3, food: s.food < 12 ? 1.6 : 0.4, power: 0.3, page: 1, person: 24, plant: 16, print: 24 };
  const sum = give => Object.entries(give ?? {}).reduce((n, [k, v]) => n + each[k] * (k in cap ? Math.min(v, cap[k] - s[k]) : v), 0);
  const odds = option.odds ?? 0;
  const late = -s.eve + sim.minutes(option);
  return sum(option.give) * (1 - odds) + (option.lose ? sum(option.lose.give) * odds - (option.lose.hurt ? 6 * odds : 0) : 0) - sum(option.pay) - sim.minutes(option) * (late > 22 ? 40 : late > 14 ? 6 : 1.5);
}
function journey({ kind, seed, engine = 'plain', delay = 0, without = null, trace = false, until = 99 }) {
  const { eye, think, wit, care } = PLAYERS[kind];
  const chance = dice(hash(`${seed} ${kind} player`)).fraction;
  const sim = new Sim({ seed, engine, delay });
  const { s } = sim, used = {}, looked = new Set(), eves = [], offers = [];
  if (without) s.known = s.known.filter(id => id !== without);
  let wait = 0, steps = 0, short = 0;
  let leg = -1;
  while (!s.over && steps++ < 1e5) {
    if (s.leg >= until && s.dist > 200) return s;
    if (trace && s.leg !== leg) {
      leg = s.leg;
      const { make, use, drive } = sim.flow, n = v => String(Math.round(v)).padStart(3);
      console.log(`leg ${n(leg)} ${sim.here.line.padEnd(8)} eve ${n(s.eve)} | ${Object.keys(sim.cap).map(k => `${k} ${n(s[k])}/${n(sim.cap[k])}`).join(' ')} | power +${n(make.power)} -${n(use.power)} drive ${n(drive)} | water ${n(sim.net('water'))} food ${n(sim.net('food'))} | people ${s.people.length} | ${Object.entries(Object.groupBy(sim.list, l => l.room.id)).map(([k, l]) => `${k}${l.length}`).join(' ')} | ${Object.values(s.fittings).join('')}`);
    }
    if (s.stop) {
      if (!s.stop.done) {
        const { options } = EVENT[s.stop.id];
        const open = options.map((o, i) => [i, sim.blocked(o) ? -1e9 : worth(sim, o)]).sort((a, b) => b[1] - a[1]);
        const [i, value] = chance() < wit ? open[0] : open[Math.floor(chance() * open.length)];
        eves.push(Math.round(s.eve));
        if (!sim.choose(value > 0 ? i : -1)) sim.choose(-1);
        continue;
      }
      if (s.choice) {
        let i = Math.floor(chance() * s.choice.list.length);
        if (s.choice.kind === 'print') {
          offers.push(...s.choice.list);
          const like = ['thermopile', 'condenser', 'workshop', 'flywheel', 'lookout', 'grabber', 'kitchen', 'wind', 'digester', 'dewnet', 'icebox', 'mirror', 'parlour'];
          if (chance() < wit) i = s.choice.list.map((id, j) => [like.indexOf(id), j]).sort((a, b) => a[0] - b[0])[0][1];
        }
        sim.take(i);
        if (without) s.known = s.known.filter(id => id !== without);
        continue;
      }
      // The points for the next leg.
      const row = sim.map[s.leg + 1];
      const open = sim.next.map((k, i) => [i, row[k]]).filter(([, n]) => sim.canEnter(n));
      const like = n => ({ works: 5, garden: 3, halt: s.people.length < sim.beds ? 5 : 1, depot: 3, market: 2, signal: 2, odd: 3 }[n.stop] ?? 0) + ({ rich: 2, descent: 2, low: 3, climb: -2, dust: -1, gale: -1, tunnel: -2, snap: -1, rocks: -1 }[n.line] ?? 0);
      if (chance() < wit) open.sort((a, b) => like(b[1]) - like(a[1]));
      sim.setPoints(open[0][0]);
      sim.leave();
      continue;
    }
    // Marks things as they come into view, and leaves what there is no room for.
    for (const i of s.items) {
      if (looked.has(i.n) || sim.ahead(i) > (i.kind === 'rock' ? 70 : 30)) continue;
      looked.add(i.n);
      const store = { ice: 'water' }[i.kind] ?? i.kind;
      const queue = s.items.filter(j => j.marked && !j.taken).length;
      if (chance() < (i.kind === 'rock' ? Math.max(0.75, eye) : eye) && (i.kind === 'rock' || (s[store] < sim.cap[store] - 1 && queue < 5))) sim.mark(i.n, true);
    }
    if ((wait -= DT) <= 0) {
      wait = think;
      manage(sim, wit, chance, used, kind === 'sunny');
    }
    if (steps % 5 === 0) steer(sim, care);
    if (sim.short) short += DT;
    sim.step(DT);
    sim.events.length = 0;
    check(Object.keys(sim.cap).every(k => Number.isFinite(s[k]) && s[k] >= 0) && Number.isFinite(s.eve), 'A stock broke');
  }
  check(s.over, 'A journey never ended');
  return { kind, engine, delay, seed, over: s.over, leg: s.leg, minutes: s.time / 60, score: sim.score, people: s.people.length, rooms: sim.list.length, cars: s.cars.length, grabs: s.tally.grabs, rocks: s.tally.rocks, short: short / s.time, eves, used, offers, height: sim.height, fittings: s.fittings, known: s.known.length };
}

function checks() {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Maps: every stop can be reached, every way leads on, and a low bridge is never the only way.
  for (let i = 0; i < 400; i++) {
    const map = makeMap(`map ${i}`);
    check(map.length === LEGS && map.at(-1)[0].stop === 'end', 'A line of the wrong length');
    map.forEach((row, leg) => {
      const reached = new Set(row.flatMap(n => n.to));
      if (map[leg + 1]) check(map[leg + 1].every((_, k) => reached.has(k)), 'A stop cannot be reached');
      for (const n of row) {
        check(LINES[n.line] && STOPS[n.stop], 'An unknown line or stop');
        if (map[leg + 1]) check(n.to.some(k => map[leg + 1][k].line !== 'low'), 'Only a low bridge leads on');
      }
      if (leg % 5 === 2) check(row.some(n => n.stop === 'works'), 'A region without a works');
    });
  }
  check(same(makeMap('x'), makeMap('x')), 'A map is not always the same');
  // Texts: everything an option gives exists, and every kind of stop has some.
  const kinds = new Set(['scrap', 'parts', 'fuel', 'water', 'food', 'power', 'person', 'plant', 'print', 'page']);
  for (const e of EVENTS) for (const o of e.options) {
    for (const side of [o, o.lose ?? { then: 'x' }]) check(side.then && Object.keys(side.give ?? {}).every(k => kinds.has(k)), `A mistake in ${e.id}`);
    check(!o.odds === !o.lose && Number.isFinite(o.min), `Odds without a loss in ${e.id}`);
  }
  for (const id of Object.keys(STOPS)) if (id !== 'end') check(EVENTS.filter(e => e.kind === id).length >= 4, `Too few texts for ${id}`);
  check(new Set(EVENTS.map(e => e.id)).size === EVENTS.length && new Set(PLANTS.map(p => p.id)).size === PLANTS.length, 'An id is used twice');
  // Every rare plant can thrive in a car made of nothing but the first rooms.
  for (const p of PLANTS) {
    const sim = new Sim({ seed: 'garden' }), car = sim.s.cars[0], put = (f, k, id) => { car[f][k] = id ? sim.newRoom(id, 0) : null; };
    for (const f of [0, 1, 2]) for (const k of [0, 1, 2]) put(f, k, null);
    put(0, 1, 'battery');
    put(1, 1, 'planter');
    const wants = new Set(p.wants);
    if (wants.has('warm')) { put(0, 0, 'battery'); put(1, 0, 'stove'); }
    if (wants.has('cold')) { put(0, 0, 'battery'); put(1, 0, 'icebox'); }
    if (wants.has('damp')) put(0, 1, 'tank');
    if (wants.has('dark')) put(2, 1, 'battery');
    sim.s.pots = [p.id];
    check(sim.sound(0) && sim.plant(p.id, 0, 1, 1) && sim.list.find(l => l.room.plant)?.happy, `${p.name} cannot thrive`);
    check(BASICS.includes('icebox') && BASICS.includes('stove'), 'A climate room must be found first');
  }
  // Building.
  const b = new Sim({ seed: 'build' });
  Object.assign(b.s, { scrap: 70, parts: 20 });
  check(!b.build('bunks', 1, 1, 1) && !b.build('bunks', 1, 1, 2) && b.build('battery', 1, 0, 2) && !b.build('battery', 1, 0, 2), 'A room stands where it cannot');
  check(b.move([1, 0, 1], [0, 0, 0]) && !b.build('lamp', 0, 1, 0), 'Something stands on a solar panel');
  check(!b.canRemove(0, 0, 1) || b.remove(0, 0, 1), 'A room cannot be taken out');
  check(!b.build('nothing', 0, 0, 0) && !b.build('thermopile', 1, 1, 2), 'Built an unknown room');
  // A saved journey goes on exactly as it would have.
  for (const [seed, until] of [['check 3', 2], ['check 4', 9], ['check 5', 16]]) {
    const s = journey({ kind: 'usual', seed, until });
    if (s.over) continue;
    const text = JSON.stringify(s), a = revive(JSON.parse(text)), c = revive(JSON.parse(text));
    check(a && c, 'A good save was refused');
    check(same(a.s, JSON.parse(text)), 'A save changes when it is loaded');
    for (let i = 0; i < 3000 && !a.s.over; i++) {
      for (const sim of [a, c]) {
        if (sim.s.choice) sim.take(0);
        else if (sim.s.stop?.done) sim.leave();
        else if (sim.s.stop) sim.choose(sim.blocked(EVENT[sim.s.stop.id].options[0]) ? -1 : 0);
        else sim.step(DT);
        sim.events.length = 0;
      }
    }
    check(same(a.s, c.s), 'The same save went two ways');
    // Damaged saves are refused or harmless, and never break anything.
    const { fraction, pick } = dice(hash(seed));
    const junk = [null, -1, 1e9, 'x', [], {}, true, 0.5];
    for (let i = 0; i < 1500; i++) {
      const bad = JSON.parse(text);
      let at = bad, key;
      do {
        key = pick(Object.keys(at));
        if (at[key] && typeof at[key] === 'object' && Object.keys(at[key]).length && fraction() < 0.8) at = at[key];
        else break;
      } while (true);
      at[key] = pick(junk);
      const sim = revive(bad);
      if (!sim) continue;
      for (let k = 0; k < 40; k++) sim.step(DT);
      if (sim.s.stop && !sim.s.stop.done) sim.choose(0);
      check(Object.keys(sim.cap).every(k => Number.isFinite(sim.s[k]) && sim.s[k] >= 0) && Number.isFinite(sim.s.eve), `A damaged save broke the game: ${key} ${JSON.stringify(at[key])}`);
    }
  }
  for (const bad of [undefined, null, 5, {}, { v: 1 }, { v: 1, engine: 'plain' }, { over: true }]) check(revive(bad) === null, 'Nonsense was taken for a save');
  console.log('Maps, texts, plants, building and saves are fine.');
}

// `node balance.mjs trace keen 3 0` prints one journey, leg by leg: the player, a number for the seed, the delay.
if (process.argv[2] === 'trace') journey({ kind: process.argv[3], seed: `check ${process.argv[4]}`, delay: Number(process.argv[5]) || 0, trace: true });
// `node balance.mjs save keen 3 0 17` prints the journey as saved on the 17th leg, to look at in the game.
else if (process.argv[2] === 'save') console.log(JSON.stringify(journey({ kind: process.argv[3], seed: `check ${process.argv[4]}`, delay: Number(process.argv[5]) || 0, until: Number(process.argv[6]) })));
else if (worker) worker(jobs => jobs.map(journey));
else {
  const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const run = async jobs => {
    const packs = [];
    for (let i = 0; i < jobs.length; i += 10) packs.push(jobs.slice(i, i + 10));
    return (await spread(import.meta.url, packs)).flat();
  };
  const row = list => {
    const home = list.filter(r => r.over === 'home');
    const at = [0, 1, 2, 3, 4].map(g => list.filter(r => r.over !== 'home' && Math.floor(r.leg / 5) === g).length);
    return `${String(Math.round(home.length / list.length * 100)).padStart(3)}% arrive | lost per region ${at.join(' ')} | day ${list.filter(r => r.over === 'day').length} | ${mean(home.map(r => r.minutes)).toFixed(0)} min | rooms ${mean(home.map(r => r.rooms)).toFixed(0)} cars ${mean(home.map(r => r.cars)).toFixed(1)} people ${mean(home.map(r => r.people)).toFixed(1)} plants ${mean(home.map(r => r.score.plants)).toFixed(1)} (${mean(home.map(r => r.score.happy)).toFixed(1)} happy) score ${mean(home.map(r => r.score.total)).toFixed(0)} | grabs ${mean(list.map(r => r.grabs / (r.leg + 1))).toFixed(0)}/leg | short of power ${(mean(list.map(r => r.short)) * 100).toFixed(0)}%`;
  };
  checks();
  const N = Number(process.argv[2]) || 24;
  const seeds = Array.from({ length: N }, (_, i) => `check ${i}`);
  const jobs = [];
  for (const kind of Object.keys(PLAYERS)) for (const seed of seeds) jobs.push({ kind, seed });
  for (const delay of [2, 4, 6, 8]) for (const seed of seeds) jobs.push({ kind: 'keen', seed, delay });
  for (const engine of Object.keys(ENGINES).slice(1)) for (const seed of seeds) jobs.push({ kind: 'keen', seed, engine });
  const all = await run(jobs);
  for (const kind of Object.keys(PLAYERS)) console.log(kind.padEnd(8), row(all.filter(r => r.kind === kind && !r.delay && r.engine === 'plain')));
  for (const delay of [2, 4, 6, 8]) console.log(`delay ${delay} `, row(all.filter(r => r.delay === delay)));
  for (const engine of Object.keys(ENGINES).slice(1)) console.log(engine.padEnd(8), row(all.filter(r => r.engine === engine)));
  if (N >= 20) {
    const share = kind => { const l = all.filter(r => r.kind === kind && !r.delay && r.engine === 'plain'); return l.filter(r => r.over === 'home').length / l.length; };
    check(share('keen') > 0.75 && share('sunny') > 0.6 && share('dusky') > 0.6, 'A careful player should nearly always arrive, early or late');
    check(share('usual') > 0.3 && share('usual') < 0.85, 'A usual player should arrive about half the time');
    check(share('first') < 0.35, 'It is too easy');
    const hard = all.filter(r => r.delay === 8);
    check(hard.some(r => r.over === 'home') && hard.filter(r => r.over === 'home').length / hard.length < 0.7, 'Eight delays should be hard, but possible');
  }
}
