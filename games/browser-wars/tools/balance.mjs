// AI-vs-AI outcomes, run on worker threads. node tools/balance.mjs [seeds=4] [maxGameSeconds=1500]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { skirmish } from '../test/helpers.js';
if (!isMainThread) {
  const [m, a, b, s, max] = workerData,
    r = skirmish(m, s, 'normal', 'normal', a, b, max);
  parentPort.postMessage({
    m,
    a,
    b,
    win: r.win < 0 ? '-' : [a, b][r.win],
    t: Math.round(r.t),
    p: r.w.players.map(p => ({ ...p.st, up: Object.values(p.up).join('') })),
  });
} else {
  const seeds = +process.argv[2] || 4,
    max = +process.argv[3] || 1500,
    jobs = [],
    out = [];
  for (const m of ['fords', 'pine', 'basin'])
    for (const [a, b] of ['mc', 'cm']) for (let s = 1; s <= seeds; s++) jobs.push([m, a, b, s, max]);
  // Leave some cores free for the rest of the machine.
  const lanes = +process.env.LANES || Math.max(1, Math.min(8, Math.floor(os.availableParallelism() / 2)));
  await Promise.all(
    Array.from({ length: lanes }, async () => {
      while (jobs.length) {
        const j = jobs.shift();
        out.push(
          await new Promise((ok, no) => {
            const w = new Worker(fileURLToPath(import.meta.url), { workerData: j });
            w.once('message', ok);
            w.once('error', no);
          }),
        );
      }
    }),
  );
  for (const m of ['fords', 'pine', 'basin'])
    console.log(
      m,
      out
        .filter(o => o.m === m)
        .map(o => `${o.a}${o.b}:${o.win}@${(o.t / 60).toFixed(0)}m`)
        .join(' '),
    );
  console.log(
    'wins',
    out.reduce((c, o) => ((c[o.win] = (c[o.win] || 0) + 1), c), {}),
    'lanes',
    lanes,
  );
  console.log(JSON.stringify(out[0].p));
}
