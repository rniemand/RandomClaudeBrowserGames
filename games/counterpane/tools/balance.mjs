// Plays every quilt with simulated players and prints how they do. Use it after changing numbers in sim.js.
// Usage: node games/counterpane/tools/balance.mjs [games per player and quilt]
// VERBOSE=1 also lists what each kind of player ended up with and the winks lost by wave.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Game, FORMS, FOES, SHOP, QUILTS, COLS, ROWS, LAST_WAVE, WINKS, WAVES, waveGroups, waveScale, matchup, ARMOUR_POWER } = vm.runInThisContext(
  `(() => {${code}; return { Game, FORMS, FOES, SHOP, QUILTS, COLS, ROWS, LAST_WAVE, WINKS, WAVES, waveGroups, waveScale, matchup, ARMOUR_POWER }; })()`,
);

// One family is everything that can grow from one thing in the shop.
const family = root => {
  const found = new Set([root]);
  for (const id of found) for (const next of FORMS[id].next) found.add(next);
  return found;
};
// Players differ in how well they judge things, how far they look ahead, and what they allow themselves.
const PLAYERS = {
  careless: { sees: 0, noise: 1, spots: 1, spends: 0.75 }, // buys anything, puts it anywhere beside the path
  casual: { sees: 1, noise: 0.6, spots: 0.4, spends: 1 }, // knows the next wave, guesses the rest
  keen: { sees: 4, noise: 0.15, spots: 0.1, spends: 1, plans: true }, // weighs up four waves, every spot and where each step leads
};
for (const { form } of SHOP) PLAYERS[`only ${FORMS[form].name}`] = { ...PLAYERS.keen, only: [...family(form)] };
for (const id of ['candelabra', 'mobile', 'cocoa']) PLAYERS[`no ${FORMS[id].name}`] = { ...PLAYERS.keen, never: [id] };

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How much of the path a thing at (c, r) with this range covers, in patches.
const covers = new Map();
function cover(quilt, c, r, range) {
  const key = `${quilt},${c},${r},${range}`;
  if (covers.has(key)) return covers.get(key);
  const { paths } = QUILTS[quilt];
  let sum = 0;
  const at = {};
  for (const path of paths)
    for (let d = 0.5; d < path.length; d += 0.25) {
      path.place(d, 0, at);
      if (Math.hypot(at.x - c - 0.5, at.z - r - 0.5) < range) sum += 0.25 / paths.length;
    }
  covers.set(key, sum);
  return sum;
}
// The dreams in the waves a player has in view: how much health each brings, and how bunched up it comes.
const views = new Map();
function view(wave, sees) {
  const key = `${wave},${sees}`;
  if (views.has(key)) return views.get(key);
  const seen = [];
  for (let n = wave + 1; n <= wave + Math.max(1, sees); n++)
    for (const [type, count, gap] of waveGroups(n)) {
      const foe = FOES[type];
      seen.push({
        foe, key: `${type}${n}`, armour: (foe.armour || 0) * waveScale(n) ** ARMOUR_POWER,
        mass: foe.hp * count * (foe.breaks ? 2.2 : 1) * (foe.boss ? 2 : 1) * waveScale(n),
        crowd: Math.min(count, 1 + 1.4 / Math.max(0.2, gap * foe.speed)),
      });
    }
  const all = seen.reduce((sum, s) => sum + s.mass, 0);
  for (const s of seen) s.mass /= all;
  views.set(key, seen);
  return seen;
}
// Rough damage a second of one thing against one of those dreams. Careless players do not know about elements.
function power(id, { foe, armour, crowd }, sees) {
  const f = FORMS[id];
  const fit = !sees ? 1 : foe.shifts ? 1.2 : matchup(f.elements, foe.kind);
  let hit = f.dmg * fit * (!f.ramp ? 1 : foe.boss ? 3 : foe.hp > 60 ? 1.6 : 1.1);
  if (armour && sees && !f.pointed) hit = Math.max(hit * 0.1, hit - armour);
  let dps = hit * f.rate * (f.shots || 1);
  if (f.splash) dps *= Math.min(crowd, 1.2 + f.splash);
  if (f.attack === 'pulse') dps *= Math.min(crowd, 3);
  if (f.pierce) dps *= Math.min(f.pierce, 1 + (crowd - 1) * 0.4);
  if (f.puddle) dps += f.puddle.dps * Math.min(crowd, 2.4) * fit;
  if (f.burn) dps *= 1.4;
  return dps * (1 + (foe.steady ? 0 : f.slow || f.puddle?.slow || 0));
}

function shop(game, who, chance) {
  const seen = view(game.wave, who.sees);
  const strength = (id, c, r) => {
    const reach = cover(game.quilt, c, r, FORMS[id].range);
    return seen.map(s => reach * power(id, s, who.sees));
  };
  for (let tries = 0; tries < 60; tries++) {
    if (chance() > who.spends) return;
    const have = seen.map(() => 20);
    for (const t of game.towers) strength(t.form, t.c, t.r).forEach((n, i) => (have[i] += n));
    // More of what is already covered is worth less than closing a gap.
    const worth = gain => seen.reduce((sum, s, i) => sum + s.mass * Math.log(1 + Math.max(0, gain[i]) / have[i]), 0);
    const allowed = id => (!who.only || who.only.includes(id)) && !(who.never || []).some(n => id.startsWith(n));
    const jitter = () => 1 - who.noise * chance();
    const offers = [];
    // Value for money. Planners also count what a step makes possible later on.
    const rate = (id, c, r, now, tower, paid = 0) => {
      const cost = paid + FORMS[id].cost;
      let best = worth(strength(id, c, r).map((n, i) => n - now[i])) / cost;
      if (who.plans) for (const next of FORMS[id].next) if (allowed(next) && !(tower && game.missing(tower, next))) best = Math.max(best, 0.95 * rate(next, c, r, now, tower, cost));
      return best;
    };
    for (const { form } of SHOP) {
      if (!game.available(form) || !allowed(form)) continue;
      const spots = [];
      for (let c = 0; c < COLS; c++)
        for (let r = 0; r < ROWS; r++) if (game.open(c, r)) spots.push([cover(game.quilt, c, r, FORMS[form].range), c, r]);
      const near = spots.filter(s => s[0] > 1.5).sort((a, b) => b[0] - a[0]);
      if (!near.length) continue;
      const [, c, r] = near[Math.floor(chance() * near.length * who.spots)];
      offers.push({ cost: FORMS[form].cost, value: rate(form, c, r, seen.map(() => 0)) * jitter(), go: () => game.place(form, c, r) });
    }
    for (const t of game.towers) {
      const now = strength(t.form, t.c, t.r);
      for (const id of FORMS[t.form].next) {
        if (!allowed(id) || game.missing(t, id)) continue;
        offers.push({ cost: FORMS[id].cost, value: rate(id, t.c, t.r, now, t) * jitter(), go: () => game.upgrade(t, id) && who.plans && (t.aim = FORMS[id].ramp ? 'strong' : 'first') });
      }
    }
    offers.sort((a, b) => b.value - a.value);
    const best = offers[0];
    if (!best) return;
    if (best.cost <= game.buttons) best.go();
    else {
      // Saves up for it, unless something nearly as good can be had now.
      const now = offers.find(o => o.cost <= game.buttons);
      if (!now || now.value < best.value * 0.6) return;
      now.go();
    }
  }
}

function play(name, quilt, seed) {
  const who = PLAYERS[name];
  const chance = random(seed * 7919 + quilt);
  const game = new Game(quilt);
  const lost = {};
  // Somebody who sticks to one thing has it from the start, or they would only be testing the wait for it.
  if (who.only) game.available = form => SHOP.some(s => s.form === form);
  while (!game.over) {
    shop(game, who, chance);
    game.startWave();
    let steps = 0;
    while (game.out.length && !game.over) {
      game.step();
      // They also spend what comes in during a wave, now and then.
      if (++steps % 300 === 0) shop(game, who, chance);
      if (steps > 30 * 60 * 10) throw new Error(`Wave ${game.wave} never ends`);
      for (const e of game.events) if (e.type === 'leak') lost[game.wave] = (lost[game.wave] || 0) + e.harm;
      game.events.length = 0;
    }
    if (!Number.isFinite(game.buttons) || game.buttons < 0) throw new Error(`Bad number of buttons: ${game.buttons}`);
    const copy = Game.load(JSON.parse(JSON.stringify(game.save())));
    if (!game.over && copy?.towers.length !== game.towers.length) throw new Error('A save did not load again');
  }
  const forms = {};
  for (const t of game.towers) forms[t.form] = (forms[t.form] || 0) + 1;
  return { won: game.over === 'won', wave: game.wave, winks: game.winks, stars: game.over === 'won' ? game.stars : 0, time: game.time, forms, lost };
}

if (isMainThread) {
  const games = Number(process.argv[2]) || 20;
  const began = Date.now();
  const jobs = [];
  for (const name of Object.keys(PLAYERS))
    for (let quilt = 0; quilt < QUILTS.length; quilt++)
      for (let from = 0; from < games; from += 5) jobs.push({ name, quilt, from, to: Math.min(games, from + 5) });
  const results = {};
  const next = async () => {
    for (let job; (job = jobs.shift()); ) {
      const found = await new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: job });
        worker.once('message', resolve).once('error', reject);
      });
      (results[`${job.name}/${job.quilt}`] ||= []).push(...found);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, next));
  const middle = (all, key) => all.map(r => r[key]).sort((a, b) => a - b)[Math.floor((all.length - 1) / 2)];
  console.log(`${games} games each. Won, median wave reached of ${LAST_WAVE}, median winks left of ${WINKS}, median stars, time at normal speed\n`);
  for (const name of Object.keys(PLAYERS)) {
    const cells = QUILTS.map((q, i) => {
      const all = results[`${name}/${i}`];
      const won = Math.round((all.filter(r => r.won).length / all.length) * 100);
      return `${`${won}%`.padStart(4)}  w${String(middle(all, 'wave')).padEnd(2)} ${String(middle(all, 'winks')).padStart(2)}  ${'*'.repeat(middle(all, 'stars')).padEnd(3)} ${(middle(all, 'time') / 60).toFixed(0).padStart(2)} min`;
    });
    console.log(`${name.padEnd(18)} ${cells.map((c, i) => `${QUILTS[i].name}: ${c}`).join('   ')}`);
    if (!process.env.VERBOSE) continue;
    for (let i = 0; i < QUILTS.length; i++) {
      const total = key => {
        const sum = {};
        for (const r of results[`${name}/${i}`]) for (const [k, n] of Object.entries(r[key])) sum[k] = (sum[k] || 0) + n / games;
        return Object.entries(sum);
      };
      console.log(`    ${QUILTS[i].name}: ${total('forms').sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(', ')}`);
      console.log(`      winks lost by wave: ${total('lost').map(([k, n]) => `${k}:${n.toFixed(1)}`).join(' ')}`);
    }
  }
  console.log(`\n${((Date.now() - began) / 1000).toFixed(0)} s`);
} else {
  const { name, quilt, from, to } = workerData;
  const found = [];
  for (let i = from; i < to; i++) found.push(play(name, quilt, i + 1));
  parentPort.postMessage(found);
}
