// Checks the rules, saves and damaged saves of Fare Fight, then lets simulated players play whole runs.
// Usage: node games/fare-fight/tools/balance.mjs [runs per kind of player, 16 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js', 'pilot.js');
const { Run, Profile, Pilot, WEAPONS, ITEMS, DRIVERS, UPGRADES, STATS, FOES, BADGES, DEPOT, ROUTES, STOPS, BUS, SETS, FAMILIES, busGap, wayTo, dice } = R;
const DT = 1 / 30;

function fight(run, pilot) {
  let n = 0;
  while (run.phase === 'fight' || run.phase === 'bell') {
    if ((n += DT) > 400) throw new Error(`Stop ${run.stop} never ends: ${JSON.stringify(run.foes.map(f => [f.kind, f.state, f.x.toFixed(1), f.z.toFixed(1), Math.round(f.hp)]).slice(0, 5))}`);
    pilot.steer(run, DT);
    run.step(DT);
    run.events.length = 0;
    if (!Number.isFinite(run.me.x + run.me.z + run.me.energy + run.hull + run.tickets)) throw new Error('A number broke');
  }
  return n;
}
function play({ skill, seed, driver = 'gus', weapon, route = 0, depot = {}, gentle = false, last = STOPS, profile }) {
  const { fraction } = dice(seed), pilot = new Pilot(skill, fraction);
  const p = profile ?? new Profile({ depot, gentle }, fraction);
  const run = p.begin({ driver, weapon: weapon ?? DRIVERS[driver].guns[seed % DRIVERS[driver].guns.length], route }, fraction);
  let time = 0, falls = 0;
  const hulls = [], worst = [], dealt = {}, last5 = [];
  while (run.stop <= last) {
    if (run.phase !== 'ready') pilot.shop(run);
    const stop = run.stop;
    p.depart();
    time += fight(run, pilot);
    falls += run.me.falls;
    hulls.push(Math.round(run.hull / run.busMax * 100));
    worst.push(stop);
    for (const w of run.weapons) { const d = dealt[w.id] ??= [0, 0]; d[0] += w.dealt / (WEAPONS[w.id].price * [1, 2.1, 4.2, 8][w.tier - 1]) / R.hardness(stop) * 10; d[1]++; }
    if (run.phase === 'over') break;
    p.bank();
  }
  last5.push(...run.weapons.map(w => w.id + w.tier));
  const { stars } = p.finish();
  return { stops: run.stop - 1, won: run.won, time, falls, kids: run.sums.kids, foes: run.sums.foes, level: run.level, hulls, stars, dealt, tickets: p.totals.tickets, weapons: last5 };
}

if (worker) worker(job => job.map(play));
else {
  // ---- the rules ----
  const even = () => 0.5, blank = (o = {}, chance = even) => { const r = new Run({ driver: 'gus', ...o }, chance); r.start(); r.packIn = Infinity; r.kidsIn = []; r.walletIn = Infinity; r.throwIn = Infinity; return r; };
  const run30 = (r, seconds) => { const all = []; for (let t = 0; t < seconds; t += DT) { r.step(DT); all.push(...r.events); r.events.length = 0; } return all; };

  for (const [id, item] of Object.entries(ITEMS)) { check(Object.keys(item.mods).every(m => STATS[m]), `${id} changes a stat that does not exist`); check(Object.values(item.mods).some(v => v < 0) || ['wax'].includes(id), `${id} has no drawback`); }
  for (const [id, d] of Object.entries(DRIVERS)) { check(d.guns.every(g => WEAPONS[g]) && d.guns.length === 4, `${id} starts with an unknown weapon`); check(!d.badge || BADGES.some(b => b.id === d.badge), `${id} needs an unknown badge`); check(Object.keys(d.mods).every(m => STATS[m]), `${id} has an unknown stat`); }
  for (const f of FAMILIES) check(Object.values(WEAPONS).filter(w => w.family === f).length === 4 && SETS[f].length === 3, `Family ${f} is not complete`);
  for (const id in UPGRADES) check(STATS[id] && UPGRADES[id].every((v, i, a) => !i || v > a[i - 1]), `Upgrade ${id} is wrong`);

  // Every weapon does something, at every tier, and more at a higher one.
  for (const id in WEAPONS) {
    let was = 0;
    for (let tier = 1; tier <= 4; tier++) {
      const r = blank({ weapon: id }, dice(5).fraction);
      r.s.crit = 0;
      r.weapons[0].tier = tier;
      r.me.x = 12; r.me.z = 0; r.me.safe = 99;
      const near = id === 'banana' ? 0.35 : 1;
      const dummies = [[1.7, 0], [2.3, 0.8], [2.6, -0.7], [3.2, 0.2], [0.4, 2], [-0.5, -2.1]].map(([x, z]) => { const f = r.addFoe('sock', 12 + x * near, z * near); f.hp = f.max = 1e6; f.stun = 1e6; f.home = [f.x, f.z]; return f; });
      for (let t = 0; t < 20; t += DT) { r.me.energy = 99; r.step(DT); r.events.length = 0; for (const f of dummies) { [f.x, f.z] = f.home; f.px = f.pz = 0; f.stun = 1e6; } if (r.phase !== 'fight') break; }
      const dealt = r.weapons[0].dealt || dummies.reduce((n, f) => n + f.max - f.hp, 0);
      check(dealt > was * 1.25 && dealt > 60, `${id} of tier ${tier} dealt only ${dealt.toFixed(0)} after ${was.toFixed(0)}`);
      was = dealt;
    }
  }
  // Every kind of lost property gets somewhere.
  for (const kind in FOES) {
    if (kind === 'wallet') continue;
    for (const [x, z] of [[-19, 9], [19, -9], [0, -13]]) {
      const r = blank({ weapon: 'yoyo' });
      r.me.x = 0; r.me.z = 3; r.s.power = -100; r.weapons = []; r.length = 400; r.s.dodge = 0;
      r.addFoe(kind, x, z);
      const seen = run30(r, 30);
      check(seen.some(e => ['bang', 'ouch', 'down', 'alarm'].includes(e.type)), `${kind} from ${x}, ${z} never did a thing`);
    }
  }
  // Ways round the bus never lead through it.
  { const { fraction } = dice(3);
    for (let i = 0; i < 400; i++) {
      let x = (fraction() - 0.5) * 30, z = (fraction() - 0.5) * 20; const tx = (fraction() - 0.5) * 30, tz = (fraction() - 0.5) * 20;
      if (busGap(x, z).d < 0.6 || busGap(tx, tz).d < 0.6) continue;
      let n = 0;
      for (; n < 700 && Math.hypot(tx - x, tz - z) > 0.2; n++) { const [wx, wz] = wayTo(x, z, tx, tz, 0.5), d = Math.hypot(wx - x, wz - z) || 1; x += (wx - x) / d * 0.1; z += (wz - z) / d * 0.1; const g = busGap(x, z); if (g.d < 0.4) { x += g.x * (0.4 - g.d); z += g.z * (0.4 - g.d); } }
      check(n < 700, `Stuck on the way to ${tx.toFixed(1)}, ${tz.toFixed(1)} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    } }
  // Fetching a child.
  { const r = blank(), was = r.aboard;
    r.kids.push({ x: 0, z: 9, home: [0, 9], state: 'wait', seed: 0.5, step: 0, yaw: 0 });
    r.input.z = 1; run30(r, 1.4); check(r.kids[0].state === 'follow', 'The child does not come along');
    r.input.z = -1; run30(r, 3); check(r.aboard === was + 1 && r.tickets > 0 && !r.kids.length, 'The child did not get on the bus'); }
  // Sitting down, and the bus breaking down, with cover and without.
  { const r = blank(); r.s.dodge = 0; r.hurtMe(500); check(r.me.down > 0 && r.phase === 'fight', 'Running out of energy should not end the run'); run30(r, 4); check(r.me.down === 0 && r.me.energy > 5, 'The driver never gets up');
    r.hurtBus(1e6, r.me); r.step(DT); check(r.phase === 'over', 'A broken bus should end the run');
    const c = blank({ depot: { tow: 1 } }); c.hurtBus(1e6, c.me); c.step(DT); check(c.phase === 'fight' && c.hull > 20, 'Breakdown cover does nothing'); c.hurtBus(1e6, c.me); c.step(DT); check(c.phase === 'over', 'Breakdown cover works twice'); }
  // The shop.
  { const r = new Run({}, dice(2).fraction); r.phase = 'shop'; r.tickets = 1e6; r.stop = 9; r.stock(); check(r.offers.length === 4, 'The shop is not full');
    r.lock(1); const kept = r.offers[1]; r.reroll(); check(r.offers.includes(kept), 'A locked offer was lost');
    r.weapons = [{ id: 'apple', tier: 1, dealt: 0 }, { id: 'apple', tier: 1, dealt: 0 }, { id: 'apple', tier: 2, dealt: 0 }]; check(r.combine(0) && r.weapons.length === 2 && r.combine(0) && r.weapons[0].tier === 3 && !r.combine(0), 'Combining is wrong');
    check(!r.sell(0) , 'The last weapon can be sold');
    r.weapons = Array.from({ length: 6 }, () => ({ id: 'rope', tier: 1, dealt: 0 })); r.offers = [{ type: 'weapon', id: 'rope', tier: 1, price: 5 }, { type: 'weapon', id: 'tuba', tier: 1, price: 5 }, { type: 'item', id: 'wax', price: 5 }, null];
    check(r.buy(0) && r.weapons.length === 6 && r.weapons.some(w => w.tier === 2) && !r.buy(1) && r.buy(2) && !r.buy(3), 'Buying with full hands is wrong');
    const cash = r.tickets; r.hull = 1; check(r.mend() && r.tickets < cash && r.hull > 20, 'Mending is wrong'); }
  // Saves. The order of the keys does not matter.
  { const same = v => JSON.stringify(v, (_, o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).sort()) : o));
    const { fraction } = dice(11), p = new Profile({ gentle: true, depot: { bus: 5, power: 5, haste: 5 } }, fraction), pilot = new Pilot('keen', fraction), run = p.begin({ driver: 'dot', weapon: 'rope', route: 0 }, fraction);
    p.depart(); check(JSON.parse(JSON.stringify(p.save())).run.phase === 'ready', 'A stop under way should be saved as it was before');
    fight(run, pilot); p.bank();
    for (let i = 0; i < 4; i++) {
      const text = JSON.stringify(p.save()), again = new Profile(JSON.parse(text));
      check(same(again.save()) === same(JSON.parse(text)), `A save changes when it is loaded:\n${text}\n${JSON.stringify(again.save())}`);
      pilot.shop(run); check(same(new Profile(JSON.parse(JSON.stringify(p.save()))).save()) === same(p.save()), 'A save from the shop changes when it is loaded');
      p.depart(); fight(run, pilot); if (run.phase === 'over') break; p.bank();
    }
    // Damaged ones: put nonsense in every place, one after another, and play on.
    const good = JSON.parse(JSON.stringify(p.save())), junk = [null, -5, 1e99, 'x', [], {}, NaN, true, 0.5, '__proto__'];
    let n = 0;
    const damage = (at, path) => { for (const key of Object.keys(at)) { const was = at[key]; for (const j of junk) { at[key] = j; let q; try { q = new Profile(JSON.parse(JSON.stringify(good)), fraction); if (q.run) { if (q.run.phase !== 'ready') { for (let i = 0; i < 500 && q.run.phase !== 'shop'; i++) { if (q.run.phase === 'won') q.run.goOn(); q.run.choose(0); q.run.unwrap(true); } } check(q.depart(), 'cannot go on'); q.run.step(DT); check(Number.isFinite(q.run.hull + q.run.tickets + q.run.me.energy + q.stars), 'a number broke'); } JSON.stringify(q.save()); } catch (e) { throw new Error(`Damaged save, ${path}${key} = ${JSON.stringify(j)}: ${e.message}`); } n++; } at[key] = was; if (was && typeof was === 'object') damage(was, `${path}${key}.`); } };
    damage(good, '');
    check(n > 300, 'Hardly any damage was tried');
    for (const bad of [{}, { run: {} }, { run: { driver: 'gus' } }]) check(new Profile(bad).run === null, 'Nonsense became a run'); }
  // Every badge can be won, and every driver unlocked.
  { const p = new Profile(); p.begin({ driver: 'gus', weapon: 'apple', route: 4 }); for (const id in p.run.fresh) p.run.fresh[id] = 1e5; for (const id of Object.keys(DRIVERS)) p.won[id] = 1; const news = p.bank(); check(news.length === BADGES.length && Object.keys(DRIVERS).every(d => p.has(d)), 'A badge cannot be won'); p.stars = 1e5; for (const id in DEPOT) while (p.buy(id)); check(Object.keys(DEPOT).every(id => p.depot[id] === DEPOT[id].most), 'The depot cannot be bought out'); }
  console.log('Rules, weapons, foes, shop, saves and damaged saves: fine');

  // ---- simulated players ----
  const each = Number(process.argv[2] ?? 16), full = Object.fromEntries(Object.entries(DEPOT).map(([id, d]) => [id, d.most])), half = Object.fromEntries(Object.entries(DEPOT).map(([id, d]) => [id, Math.floor(d.most / 2)]));
  const groups = [];
  const group = (name, o, n = each) => groups.push({ name, jobs: Array.from({ length: n }, (_, i) => ({ seed: i * 7919 + 13, ...o })) });
  for (const skill of ['beginner', 'usual', 'keen']) group(skill, { skill });
  group('beginner, gentle', { skill: 'beginner', gentle: true });
  group('usual, half the depot', { skill: 'usual', depot: half });
  group('usual, whole depot', { skill: 'usual', depot: full });
  for (let route = 1; route < ROUTES.length; route++) group(`keen, whole depot, ${ROUTES[route].name}`, { skill: 'keen', depot: full, route }, each / 2);
  for (const driver of Object.keys(DRIVERS)) group(`usual, half the depot, ${driver}`, { skill: 'usual', depot: half, driver }, each / 2);
  group('keen, whole depot, overtime', { skill: 'keen', depot: full, last: 60 }, each / 4);
  const jobs = groups.flatMap((g, i) => g.jobs.map(j => ({ g: i, j })));
  const batches = Array.from({ length: Math.ceil(jobs.length / 4) }, (_, i) => jobs.filter((_, n) => n % Math.ceil(jobs.length / 4) === i));
  const results = (await spread(import.meta.url, batches.map(b => b.map(x => x.j)))).flatMap((r, i) => r.map((x, n) => ({ ...x, g: batches[i][n].g })));
  const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], dealt = {};
  console.log(`\n${'player'.padEnd(44)}won  stops (low-mid-high)  min  sat down  children  level  stars  tickets`);
  groups.forEach((g, i) => {
    const r = results.filter(x => x.g === i), stops = r.map(x => x.stops).sort((a, b) => a - b);
    g.won = r.filter(x => x.won).length / r.length;
    console.log(`${g.name.padEnd(44)}${`${Math.round(g.won * 100)}%`.padEnd(5)}${`${stops[0]}-${mid(stops)}-${stops.at(-1)}`.padEnd(24)}${(mid(r.map(x => x.time)) / 60).toFixed(1).padEnd(5)}${String(mid(r.map(x => x.falls))).padEnd(10)}${String(mid(r.map(x => x.kids))).padEnd(10)}${String(mid(r.map(x => x.level))).padEnd(7)}${String(mid(r.map(x => x.stars))).padEnd(7)}${mid(r.map(x => x.tickets))}`);
    for (const x of r) for (const id in x.dealt) { const d = dealt[id] ??= [0, 0]; d[0] += x.dealt[id][0]; d[1] += x.dealt[id][1]; }
  });
  console.log(`\nWhat weapons do for their price: ${Object.entries(dealt).map(([id, [n, t]]) => [id, n / t]).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${id} ${v.toFixed(1)}`).join(', ')}`);
  if (process.argv[3]) for (const r of results.slice(0, 40)) console.log(groups[r.g].name, r.hulls.join(' '), r.weapons.join(' '));
}
