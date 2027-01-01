// Checks the rules and saves of Kitted Out, then plays it with simulated children.
// Usage: node games/kitted-out/tools/check.mjs
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, SKINS, SKIN, SLOTS, WORLDS, UPS, PATCHES, TOP, AWAY, HOLD, dice } = R;
const DT = 0.05;

// hands: share of the time spent holding. photos: whether they do photo shoots. every: seconds between looks at the panel.
function play({ seed, hands, photos = true, every = 5, wishes = true, hours = 30 }) {
  const sim = new Sim({}, dice(seed).fraction);
  const at = { worlds: [0], first: null, legend: null, complete: null };
  let hold = 0;
  let look = 0;
  let bought = 0;
  let longest = 0;
  for (let t = 0; t < hours * 3600; t += DT) {
    sim.step(DT);
    if (t % 60 < hands * 60 && (hold -= DT) <= 0) {
      hold = HOLD;
      sim.bop();
    }
    if ((look -= DT) <= 0) {
      look = every;
      for (const { id } of SKINS) if (sim.upgrade(id)) bought = t;
      for (let go = true; go; ) {
        const k = Object.keys(UPS).filter(u => sim.cost(u) !== null).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        if ((go = !!k && sim.buy(k))) {
          longest = Math.max(longest, t - bought);
          bought = t;
        }
      }
      if (photos && sim.shoot && t % 60 < 30) {
        sim.worn = { ...sim.shoot.like };
        check(sim.takePhoto(), 'A photo shoot cannot be done');
      }
      if (sim.offer.length) sim.choose(sim.offer.reduce((best, o, i, all) => (o.tier > all[best].tier ? i : best), 0));
      // The newest world, until all are open. Then wherever something is left.
      const last = sim.open - 1;
      const slow = WORLDS[last].hp / sim.strength > 12;
      const target = sim.open < WORLDS.length ? (slow ? Math.max(0, last - 1) : last) : sim.unfinished()[0]?.world ?? last;
      sim.travel(target);
      const near = sim.unfinished(sim.world).sort((a, b) => sim.patches[b.id] - sim.patches[a.id])[0];
      if (wishes && near && !sim.wish) sim.setWish(near.id);
      for (const s of SLOTS) sim.worn[s] = sim.owned(s).sort((a, b) => sim.tier[b.id] - sim.tier[a.id])[0]?.id ?? null;
      sim.goals();
    }
    for (const e of sim.events) if (e.type === 'open') at.worlds.push(t);
    sim.events.length = 0;
    if (sim.legends) at.first ??= t;
    if (sim.legend) at.legend ??= t;
    if (sim.complete) {
      at.complete = t;
      break;
    }
    check(sim.coins >= 0 && Number.isFinite(sim.coins), 'Coins broke');
  }
  return { ...at, longest, parcels: sim.parcels, shoots: sim.shoots, ups: sim.ups };
}

function checks() {
  // Every shoot can be done, survives a reload, and its reward is a real choice.
  const s = new Sim({}, dice(4).fraction);
  s.open = WORLDS.length;
  for (const { id } of SKINS) if (s.chance() < 0.5) s.give(id, Math.floor(s.chance() * 5));
  for (let i = 0; i < 3000; i++) {
    s.makeShoot();
    check(s.shoot, 'No shoot was made');
    const back = new Sim(JSON.parse(JSON.stringify(s.save())));
    check(JSON.stringify(back.shoot) === JSON.stringify(s.shoot), 'A shoot changed in the save');
    s.worn = { ...s.shoot.like };
    check(s.takePhoto() && s.offer.length === 3 && new Set(s.offer.map(o => o.id)).size === 3, 'No choice of three');
    s.offer = [];
  }
  // Odds add up and match what comes.
  check(Math.abs(s.odds.reduce((a, b) => a + b) - 1) < 1e-9, 'Odds do not add up');
  s.ups.luck = 10;
  const seen = [0, 0, 0, 0, 0];
  for (let i = 0; i < 2e5; i++) seen[s.roll()]++;
  s.odds.forEach((o, i) => check(Math.abs(seen[i] / 2e5 - o) < 0.004, 'Rolls do not match the odds'));

  // A save comes back the same.
  const text = JSON.stringify(s.save());
  check(JSON.stringify(new Sim(JSON.parse(text)).save()) === text, 'A save changed');

  // Upgrades: only when ready. Finished skins never come again.
  const u = new Sim({}, dice(1).fraction);
  u.give('egg-hat', 0);
  check(u.worn.hat === 'egg-hat' && !u.upgrade('egg-hat') && !u.upgrade('dino-hat') && !u.wear('dino-hat') && !u.upgrade('__proto__'), 'Upgraded or wore the wrong thing');
  u.give('egg-hat', 2);
  check(u.upgrade('egg-hat') && u.tier['egg-hat'] === 2 && !u.ready('egg-hat'), 'Did not upgrade');
  for (const { id } of SKINS) u.give(id, TOP);
  for (const { id } of SKINS) u.upgrade(id);
  check(u.complete && !u.unfinished().length, 'All skins, and not complete');
  u.parcel();
  u.makeShoot();
  check(!u.shoot, 'A shoot with no reward');
  for (let i = 0; i < 4000; i++) { u.step(DT); u.bop(); }
  check(u.coins > 0, 'The game stops when it is complete');

  // Time away has a limit.
  const a = new Sim({}, dice(2).fraction);
  check(a.catchUp(10) === null && a.catchUp(-5) === null && a.catchUp(NaN) === null, 'Paid for no time');
  check(a.catchUp(1e12).parcels.length <= AWAY.parcels, 'Too many parcels while away');

  // Merging tabs never loses a skin.
  const m = new Sim();
  m.take(JSON.parse(text));
  check(SKINS.every(({ id }) => m.tier[id] === s.tier[id]), 'Another tab lost skins');

  // Damaged saves never leave a broken game.
  s.makeShoot();
  s.offer = [{ id: 'egg-hat', tier: 1 }];
  const root = JSON.parse(JSON.stringify(s.save()));
  let tried = 0;
  const spoil = node => {
    for (const k in node) {
      const was = node[k];
      for (const bad of [null, -1, 1e308, 0.5, 'x', '__proto__', {}, [], true, [null], { a: 1 }]) {
        node[k] = bad;
        const d = new Sim(JSON.parse(JSON.stringify(root)), dice(++tried).fraction);
        d.choose(0);
        for (let i = 0; i < 60; i++) { d.step(0.1); d.bop(); }
        d.buy('bop');
        d.catchUp(600);
        check(Number.isFinite(d.coins) && d.coins >= 0 && d.strength >= 1 && d.hp > 0 && SKIN[SKINS[0].id] && SKINS.every(({ id }) => d.tier[id] < 0 || PATCHES[d.tier[id]] <= d.patches[id]), `Damaged ${k} (${JSON.stringify(bad)}) broke the game`);
      }
      node[k] = was;
      if (was && typeof was === 'object') spoil(was);
    }
  };
  spoil(root);
  console.log(`Rules and saves are sound. ${tried} damaged saves tried.`);
}

if (worker) worker(play);
else {
  checks();
  const kinds = { 'Plays all the time': { hands: 0.7 }, 'Plays now and then': { hands: 0.2, every: 30 }, 'Never presses': { hands: 0, every: 60 }, 'Skips the photos': { hands: 0.7, photos: false }, 'Never wishes': { hands: 0.7, wishes: false } };
  const jobs = Object.entries(kinds).flatMap(([name, k]) => [1, 2, 3].map(seed => ({ name, seed, ...k })));
  const results = await spread(import.meta.url, jobs);
  const min = t => (t === null ? 'never' : Math.round(t / 60));
  jobs.forEach((j, i) => {
    const r = results[i];
    if (j.seed === 1) console.log(`\n${j.name}`);
    console.log(`  minutes: worlds ${r.worlds.map(min).join(' ')}, first legendary ${min(r.first)}, all six worn ${min(r.legend)}, all 36 ${min(r.complete)}. Longest wait ${min(r.longest)}. ${r.parcels} parcels, ${r.shoots} photos, ${Object.values(r.ups).join('/')}`);
  });
  check(results.every(r => r.complete), 'Somebody never finished');
  const keen = results.slice(0, 3);
  check(keen.every(r => r.worlds[1] < 600 && r.first < 3600), 'The start is too slow');
}
