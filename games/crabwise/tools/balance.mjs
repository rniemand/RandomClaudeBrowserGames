// Plays many runs with simple bots and prints how far they get. Use it after changing numbers in sim.js.
// Usage: node games/crabwise/tools/balance.mjs [runs]
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Run, HARBOUR } = vm.runInThisContext(`(() => {${code}; return { Run, HARBOUR }; })()`);

const worth = o => {
  if (o.kind === 'crew') return o.value * { hand: 1, harpooner: 1.4, stoker: 1.5, gunner: 2 }[o.unit];
  return { dmg: 4, rate: 4, rush: 3, town: 3 }[o.kind];
};

// Each bot returns the x it wants to stand at.
const BOTS = {
  idle: () => 0,
  casual(run) {
    // Picks the better gate late, otherwise drifts towards the nearest foe.
    const gate = run.gates[0];
    if (gate && gate.z > -22) return worth(gate.offers[0]) > worth(gate.offers[1]) ? -3 : 3;
    let near = null;
    for (const f of run.foes) if (f.z < -1 && (!near || f.z > near.z)) near = f;
    return near ? near.x : 0;
  },
  keen(run) {
    for (const h of run.hazards) {
      const reach = (h.w || h.r) + run.half;
      if (Math.abs(run.x - h.x) < reach) return h.x > 0 ? h.x - reach - 0.3 : h.x + reach + 0.3;
    }
    const wreck = run.wrecks.find(w => w.z > -14);
    if (wreck && Math.abs(run.x - wreck.x) < wreck.r + run.half) return wreck.x > 0 ? wreck.x - 5 : wreck.x + 5;
    const gate = run.gates[0];
    if (gate && gate.z > -44) return worth(gate.offers[0]) > worth(gate.offers[1]) ? -3 : 3;
    return BOTS.casual(run);
  },
};

function play(name, seed, harbour) {
  const run = new Run({ seed, harbour });
  let peak = 0;
  let want = 0;
  for (let i = 0; i < 60 * 60 * 40 && !run.over; i++) {
    if (run.choices) {
      const order = ['powder', 'drill', 'keen', 'casing', 'barbs', 'boiler', 'buckshot', 'recruit'];
      run.choose(order.find(id => run.choices.includes(id)) || run.choices[0]);
    }
    // Bots react a few times a second, not every frame.
    if (i % 12 === 0) want = BOTS[name](run);
    run.steer = Math.abs(want - run.x) < 0.25 ? 0 : Math.sign(want - run.x);
    if (name !== 'idle' && run.horn >= 100 && run.foes.filter(f => f.z > -18).length > 8) run.soundHorn();
    run.step(1 / 60);
    run.events.length = 0;
    peak = Math.max(peak, run.crew.length);
  }
  return {
    wave: run.wave,
    time: run.time,
    why: run.over,
    pearls: run.pearls,
    peak,
    level: run.level,
    foes: run.foes.length,
  };
}

const full = Object.fromEntries(Object.entries(HARBOUR).map(([id, h]) => [id, h.max]));
const HARBOURS = { 'new harbour': {}, 'full harbour': full };

function report(all) {
  const at = (key, q) => all.map(r => r[key]).sort((a, b) => a - b)[Math.floor((all.length - 1) * q)];
  const by = why => all.filter(r => r.why === why).length;
  return (
    `wave ${at('wave', 0.1)} / ${at('wave', 0.5)} / ${at('wave', 0.9)} (10%, median, 90%)` +
    `  ${(at('time', 0.5) / 60).toFixed(1)} min  crew peak ${at('peak', 0.5)}  level ${at('level', 0.5)}` +
    `  pearls ${at('pearls', 0.5).toFixed(0)}  ended: crew ${by('crew')}, town ${by('town')}, none ${by(null)}`
  );
}

if (isMainThread) {
  // Runs do not depend on each other, so each worker takes a share of the seeds.
  const runs = Number(process.argv[2]) || 40;
  const jobs = [];
  for (const label of Object.keys(HARBOURS))
    for (const bot of Object.keys(BOTS))
      for (let i = 0; i < runs; i += 5) jobs.push({ label, bot, from: i, to: Math.min(runs, i + 5) });
  const results = {};
  const next = async () => {
    for (let job; (job = jobs.shift());) {
      const found = await new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: job });
        worker.once('message', resolve).once('error', reject);
      });
      (results[`${job.label}, ${job.bot}`] ||= []).push(...found);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, next));
  for (const label of Object.keys(HARBOURS))
    for (const bot of Object.keys(BOTS))
      console.log(`${`${label}, ${bot}`.padEnd(21)} ${report(results[`${label}, ${bot}`])}`);
} else {
  const { label, bot, from, to } = workerData;
  const found = [];
  for (let i = from; i < to; i++) found.push(play(bot, 1000 + i, HARBOURS[label]));
  parentPort.postMessage(found);
}
