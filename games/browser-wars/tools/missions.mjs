// Scripted playthrough of every mission on every difficulty, in parallel. node tools/missions.mjs [missionId ...]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { MISSIONS, DIFFS } from '../src/campaign.js';
import { playMission } from '../test/helpers.js';
if (!isMainThread) {
  const [i, d] = workerData,
    { w, ...r } = playMission(MISSIONS[i], DIFFS[d]);
  parentPort.postMessage(r);
} else {
  const jobs = [],
    out = {};
  MISSIONS.forEach((m, i) => {
    if (process.argv.length < 3 || process.argv.slice(2).includes(m.id))
      for (let d = 0; d < 3; d++) jobs.push([i, d]);
  });
  await Promise.all(
    Array.from(
      { length: +process.env.LANES || Math.max(1, Math.min(8, Math.floor(os.availableParallelism() / 2))) },
      async () => {
        while (jobs.length) {
          const j = jobs.shift();
          out[j] = await new Promise((ok, no) => {
            const w = new Worker(fileURLToPath(import.meta.url), {
              workerData: j,
              argv: process.argv.slice(2),
            });
            w.once('message', ok);
            w.once('error', no);
          });
        }
      },
    ),
  );
  for (const k of Object.keys(out).sort()) {
    const [i, d] = k.split(','),
      r = out[k];
    console.log(
      MISSIONS[i].id.padEnd(7),
      DIFFS[d].name.padEnd(7),
      r.win === true ? 'WIN ' : r.win === false ? 'LOSS' : '----',
      `${(r.t / 60).toFixed(1)}m army ${r.army} lost ${r.lost} kills ${r.kills} leg ${r.leg}`,
      r.why || '',
    );
  }
}
