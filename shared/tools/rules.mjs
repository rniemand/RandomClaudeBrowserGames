// Shared: running a game's rules in Node, for the check scripts in a game's tools folder.
//
//   import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';
//   const { Game, FOES } = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js');
//   check(new Game(1).hp > 0, 'A new game starts dead');
//
// loadRules(import.meta.url, ...files)  runs classic scripts together, in order, as a page would. Take out whatever
//                                       top-level names are wanted. A name that does not exist is an error.
//                                       Paths are relative to the script that calls it.
// check(ok, what)                       stops with the message `what` unless `ok`.
// same(a, b)                            true if two lumps of plain data are alike.
// mean(list), median(list)              0 for an empty list, and the upper one of two in the middle.
//
// To play many games at once, let the script start copies of itself. Everything passed must be plain data.
//
//   const play = job => ({ job, won: true });      // whatever one job does
//   if (worker) worker(play);
//   else {
//     const results = await spread(import.meta.url, [{ seed: 1 }, { seed: 2 }]);   // in the order of the jobs
//   }
//
// Each job starts a new thread, so put many short games in one job.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

export function check(ok, what) {
  if (!ok) throw new Error(what);
}

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
export const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

export function loadRules(from, ...files) {
  const code = files.map(file => readFileSync(new URL(file, from), 'utf8')).join('\n');
  // The function at the end can see everything the scripts declare.
  const find = vm.runInThisContext(`(() => {${code}\nreturn function () { return eval(arguments[0]); }; })()`);
  return new Proxy({}, { get: (_, name) => find(name) });
}

export const worker = isMainThread ? null : play => parentPort.postMessage(play(workerData));

export async function spread(script, jobs) {
  const results = [];
  let next = 0;
  const lane = async () => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await new Promise((done, fail) => {
        const thread = new Worker(new URL(script), { workerData: jobs[i] });
        thread.once('message', done);
        thread.once('error', fail);
        thread.once('exit', () => fail(new Error(`Job ${i} ended without a result`)));
      });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, lane));
  return results;
}
