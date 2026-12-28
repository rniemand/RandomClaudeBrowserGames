// Plays whole dives with simulated players and prints how they do. Use it after changing numbers in sim.js.
// Usage: node games/undertow/tools/balance.mjs [dives per player]
// VERBOSE=1 also lists how each station, keepsake and creature fared.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Game, STATIONS, BOATS, ZONES, FOES, BERTHS } = vm.runInThisContext(
  `(() => {${code}; return { Game, STATIONS, BOATS, ZONES, FOES, BERTHS }; })()`,
);

// `tries` is how many ways of using the dice a player weighs up each turn. `blind` players ignore what is coming.
const PLAYERS = {
  careless: { tries: 3, blind: true, picks: 'any' },
  casual: { tries: 8, picks: 'any' },
  keen: { tries: 70, picks: 'best' },
};
const JOBS = [
  ['careless', 'dogfish', 0], ['casual', 'dogfish', 0],
  ['keen', 'dogfish', 0], ['keen', 'cuttle', 0], ['keen', 'marigold', 0], ['keen', 'dogfish', 3], ['keen', 'dogfish', 5],
];
const clone = game => { const g = new Game(JSON.parse(JSON.stringify(game.s))); return g; };

// How good things look at the end of the player's half of a turn.
function judge(g, blind) {
  const { s } = g;
  if (s.phase === 'lost') return -1e6;
  if (s.phase !== 'fight') return 1000 + s.hull * 3 + s.air;
  let score = 0;
  for (const foe of s.fight.foes) if (foe.hp > 0) score -= foe.hp + 6 - Math.min(foe.hp, foe.breach * 2.2);
  for (const m of s.stations) score += (m.sum || 0) * 1.3;
  if (blind) return score + Math.min(s.fight.block, 8) * 0.7 + (s.air < 8 ? s.air * 2 : s.air * 0.2);
  const lost = g.incoming();
  if (lost >= s.hull) score -= 500;
  score -= lost * (s.hull < s.maxHull * 0.4 ? 2.6 : 1.9);
  const turns = s.air / g.breath;
  return score + Math.min(turns, 4) * g.breath * 1.4 + Math.max(0, turns - 4) * g.breath * 0.35;
}
// Tries random ways of using the dice, and returns the best as a list of moves.
function plan(game, { tries, blind }, rnd) {
  let best = null;
  for (let t = 0; t < tries; t++) {
    const g = clone(game);
    const moves = [];
    const foes = g.s.fight.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter(i => i >= 0);
    const aim = foes[Math.floor(rnd() * foes.length)];
    g.aim(aim);
    moves.push(['aim', aim]);
    for (let n = 0; n < 24 && g.s.phase === 'fight'; n++) {
      const open = [];
      g.s.fight.dice.forEach((_, d) => g.s.stations.forEach((_, m) => { if (g.canPlace(d, m)) open.push([d, m]); }));
      if (!open.length) break;
      const move = open[Math.floor(rnd() * open.length)];
      g.place(...move);
      moves.push(move);
    }
    const score = judge(g, blind);
    if (!best || score > best.score) best = { score, moves };
  }
  return best.moves;
}
function perform(game, moves) {
  for (const move of moves) {
    if (game.s.phase !== 'fight') return;
    if (move[0] === 'aim') game.aim(move[1]);
    else game.place(...move);
  }
}
function playTurn(game, player, rnd) {
  // Low dice that no station prizes are worth rolling again, and so are tangled ones.
  const { s } = game;
  while (game.canReroll()) {
    const f = s.fight;
    const small = s.stations.some(m => ['drill', 'rivets', 'scrubber', 'decoy', 'gearbox'].includes(m.id));
    const poor = f.dice.filter(d => d.st === 'foul' || (d.st === 'ready' && d.v <= (small ? 1 : 2))).length;
    if (!poor) break;
    // Good dice are put to work first, so the roll only touches the rest.
    const good = plan(game, player, rnd).filter(m => m[0] === 'aim' || (f.dice[m[0]]?.v >= 4 && STATIONS[s.stations[m[1]].id].kind !== 'tool'));
    perform(game, good);
    if (s.phase !== 'fight' || !game.canReroll()) break;
    game.reroll();
  }
  if (s.phase === 'fight') perform(game, plan(game, player, rnd));
  if (s.phase === 'fight') game.endTurn();
}
const LIKES = { join: 9, charm: 8, overhaul: 6, station: 5, train: 5, hull: 3.5, tank: 3, mend: 4 };
function choose(game, player, rnd) {
  const { s } = game;
  if (s.phase === 'choose') {
    const worth = way => ({ boss: 0, fight: 2, wreck: s.air > 14 ? 4 : 0, hard: s.hull > s.maxHull * 0.7 ? 3 : 0, pocket: s.hull < s.maxHull * 0.8 || s.air < 12 ? 5 : 2.5 })[way.k];
    const order = s.ways.map((way, i) => [player.picks === 'any' ? rnd() : worth(way) + rnd() * 0.5, i]).sort((a, b) => b[0] - a[0]);
    game.go(order[0][1]);
    return;
  }
  const { items } = s.offers[0];
  if (!items.length) { game.skip(); return; }
  const worth = item => {
    let n = LIKES[item.k];
    if (item.k === 'station') n += s.stations.length < 5 ? 2 : s.stations.length >= BERTHS ? -3 : -1;
    if (item.k === 'station' && STATIONS[item.id].kind === 'weapon' && s.stations.filter(m => STATIONS[m.id].kind === 'weapon').length < 3) n += 2;
    if (item.k === 'mend' && s.hull < s.maxHull * 0.6) n += 5;
    return n + rnd() * 2;
  };
  const order = items.map((item, i) => [player.picks === 'any' ? rnd() : worth(item), i]).sort((a, b) => b[0] - a[0]);
  const swap = s.stations[Math.floor(rnd() * s.stations.length)].id;
  if (!game.take(order[0][1], swap)) throw new Error(`Could not take ${JSON.stringify(items[order[0][1]])}`);
}
function dive([who, boat, rank], n) {
  const player = PLAYERS[who];
  const rnd = (() => { let x = (n * 7919 + 17) >>> 0; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); })();
  let game = Game.start(boat, rank, n * 104729 + 1);
  const hurt = {};
  for (let steps = 0; !['home', 'lost'].includes(game.s.phase); steps++) {
    if (steps > 2000) throw new Error(`${who} never finished dive ${n}`);
    // A dive must survive being saved and loaded anywhere.
    const again = Game.load(game.save());
    if (!again || JSON.stringify(again.s) !== JSON.stringify(game.s)) throw new Error(`Save does not load: ${JSON.stringify(game.s)}`);
    game = again;
    if (game.s.phase === 'fight') {
      const key = game.s.fight.foes.map(f => f.id).join('+');
      const before = game.s.hull;
      playTurn(game, player, rnd);
      hurt[key] ??= { hull: 0, turns: 0 };
      hurt[key].hull += before - game.s.hull;
      hurt[key].turns++;
    } else choose(game, player, rnd);
    for (const k of ['hull', 'air', 'maxHull', 'maxAir']) if (!Number.isInteger(game.s[k]) || game.s[k] < 0) throw new Error(`Bad ${k}: ${game.s[k]}`);
  }
  const { s } = game;
  const last = game.events.findLast(e => e.type === 'lost');
  return { won: s.phase === 'home', zone: s.zone, stop: s.stop, hull: s.hull, turns: s.stats.turns, fights: s.stats.fights, best: s.stats.best, why: last?.why, has: [...s.stations.map(m => m.id), ...s.charms], hurt };
}

if (!isMainThread) {
  const { job, from, to } = workerData;
  const results = [];
  for (let n = from; n < to; n++) results.push(dive(job, n));
  parentPort.postMessage(results);
} else {
  const dives = Number(process.argv[2]) || 100;
  const queue = [];
  const results = JOBS.map(() => []);
  JOBS.forEach((job, j) => { for (let from = 0; from < dives; from += 25) queue.push({ j, job, from, to: Math.min(dives, from + 25) }); });
  const lane = async () => {
    for (let task; (task = queue.shift()); )
      results[task.j].push(...await new Promise((done, fail) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: task });
        worker.once('message', done);
        worker.once('error', fail);
      }));
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, availableParallelism() - 2)) }, lane));

  const pct = (n, of) => `${Math.round((100 * n) / Math.max(1, of))}%`;
  const mean = (list, f) => list.reduce((sum, x) => sum + f(x), 0) / Math.max(1, list.length);
  console.log('player    boat      rank   won   lost in each zone    turns  hull left  biggest hit  out of air');
  JOBS.forEach(([who, boat, rank], j) => {
    const all = results[j];
    const won = all.filter(r => r.won);
    const lost = all.filter(r => !r.won);
    console.log([who.padEnd(9), boat.padEnd(9), String(rank).padEnd(5), pct(won.length, all.length).padStart(4),
      ZONES.map((_, z) => pct(lost.filter(r => r.zone === z).length, all.length).padStart(4)).join(' ').padStart(17),
      mean(won, r => r.turns).toFixed(0).padStart(11), mean(won, r => r.hull).toFixed(0).padStart(9),
      mean(won, r => r.best).toFixed(0).padStart(11), pct(lost.filter(r => r.why === 'air').length, all.length).padStart(12)].join(' '));
  });
  if (process.env.VERBOSE) {
    const all = results.flatMap((r, j) => (JOBS[j][0] === 'keen' && JOBS[j][2] === 0 ? r : []));
    const base = all.filter(r => r.won).length / all.length;
    const ids = [...new Set(all.flatMap(r => r.has))];
    console.log(`\nKeen players at rank 0 won ${pct(base, 1)}. With each thing aboard at the end (dives):`);
    for (const [id, rate, n] of ids.map(id => { const with_ = all.filter(r => r.has.includes(id)); return [id, with_.filter(r => r.won).length / with_.length, with_.length]; }).sort((a, b) => b[1] - a[1])) console.log(`  ${id.padEnd(12)} ${pct(rate, 1).padStart(4)} (${n})`);
    const fights = {};
    for (const r of all) for (const [key, h] of Object.entries(r.hurt)) { const f = (fights[key] ??= { hull: 0, turns: 0, n: 0 }); f.hull += h.hull; f.turns += h.turns; f.n++; }
    console.log('\nHull lost and turns taken for each fight:');
    for (const [key, f] of Object.entries(fights).sort((a, b) => FOES[a[0].split('+')[0]].zone - FOES[b[0].split('+')[0]].zone)) console.log(`  ${key.padEnd(22)} ${(f.hull / f.n).toFixed(1).padStart(5)} hull ${(f.turns / f.n).toFixed(1).padStart(5)} turns (${f.n})`);
  }
}
