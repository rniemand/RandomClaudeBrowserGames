// Simulated players. Loaded after sim.js, in the check and by hand in a browser's console.
// `poke` is how long they wait on top of the recharge, `miss` how far off they press in metres (Infinity never presses),
// `special` whether they use specials, `picky` whether they choose what to buy or take the cheapest.
const PLAYERS = {
  watcher: { name: 'Only watches', poke: 1, miss: Infinity, special: false, picky: false, menu: 20 },
  beginner: { name: 'Beginner', poke: 0.9, miss: 1.1, special: false, picky: false, menu: 25 },
  usual: { name: 'Usual', poke: 0.35, miss: 0.5, special: true, picky: false, menu: 20 },
  keen: { name: 'Keen', poke: 0.08, miss: 0.2, special: true, picky: true, menu: 15 },
};
const KEEN_ON = { coin: 2.5, coin2: 2.5, crowd: 2, crowd2: 2, heat: 2.5, heat2: 2.5, heat3: 2.5, quick: 1.8, quick2: 1.8, dozen: 0.3, goldP: 0.7, luck: 0.6, boss: 0.7 };

const spend = (bakery, player) => {
  for (;;) {
    let best = null, least = Infinity;
    for (const id in RECIPES) {
      if (!bakery.canBuy(id)) continue;
      const c = bakery.cost(id) / (player.picky ? KEEN_ON[id] ?? (RECIPES[id].count ? 2 : 1) : 1);
      if (c < least) { least = c; best = id; }
    }
    if (!best) break;
    bakery.buy(best);
  }
  for (const id in MASTERS) if (!bakery.masters[id] && bakery.sums.tools[id].n) bakery.master(id, MASTERS[id][0].id);
};

// One press, if the player is ready for it. Called after every step.
const act = (shift, player, dt, hand) => {
  hand.wait -= dt;
  if (shift.phase !== 'bake' || hand.wait > 0 || player.miss === Infinity) return;
  let first = -1, d = Infinity;
  for (let i = 0; i < shift.high; i++) if (shift.live[i]) { const g = shift.togo(i); if (g < d) { d = g; first = i; } }
  if (first < 0) return;
  const off = () => (hand.chance.fraction() * 2 - 1) * player.miss, x = shift.x[first] + off(), z = shift.z[first] + off();
  if (player.special && shift.alive > 25) for (const id of shift.sums.specials) if (shift.waits[id] <= 0) { shift.use(id, x, z); hand.wait = 0.5; return; }
  if (shift.poke(x, z)) hand.wait = shift.sums.pokeEvery + player.poke;
};

const playShift = (bakery, player, stage, seed, { overtime = false, dt = 1 / 15, most = 900 } = {}) => {
  const shift = new Shift(bakery, stage, { overtime, seed }), hand = { wait: 1, chance: dice(seed + 1) };
  if (player.picky) { shift.tools = []; }
  shift.setUp();
  shift.start();
  while (shift.phase === 'bake' && shift.time < most) { shift.step(dt); act(shift, player, dt, hand); shift.events.length = 0; }
  if (shift.phase === 'bake') { shift.stuck = true; shift.end(false); }
  return shift;
};

// Plays from nothing until the last stage is done or `hours` have gone by, or `ms` milliseconds of computing.
const playGame = (id, seed, hours, mood = 'usual', ms = 60000) => {
  const began = Date.now();
  const player = PLAYERS[id], bakery = new Bakery({ mood }), log = [], done = [];
  let time = 0, tries = 0, stuck = 0;
  while (time < hours * 3600 && !bakery.finished && Date.now() - began < ms) {
    const stage = bakery.open, shift = playShift(bakery, player, stage, seed * 1000 + log.length);
    if (shift.stuck) stuck++;
    time += shift.time + player.menu;
    tries++;
    log.push([stage, shift.phase, Math.round(shift.time), shift.baked, shift.out, shift.pay]);
    if (shift.phase === 'won') { done.push([stage, Math.round(time / 60), tries]); tries = 0; }
    spend(bakery, player);
  }
  return { id, mood, minutes: Math.round(time / 60), stage: bakery.open, finished: bakery.finished, shifts: log.length, done, stuck, baked: bakery.stats.baked, finds: bakery.finds.length, stars: bakery.starsEver, cpu: (Date.now() - began) / 1000, log, save: bakery.save() };
};
