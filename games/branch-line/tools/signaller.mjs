// A simulated signaller. It sees what a player sees and works one lever at a time.
//
//   pace    seconds between two levers
//   miss    how often it overlooks something, from 0 to 1
//   notice  seconds before it takes in a new train
//   signals false for one that only sets points
export const SKILLS = {
  idle: null,
  points: { pace: 1, miss: 0.05, notice: 0.5, signals: false },
  novice: { pace: 2.2, miss: 0.25, notice: 1.5, signals: true },
  steady: { pace: 1.2, miss: 0.08, notice: 0.8, signals: true },
  sharp: { pace: 0.5, miss: 0, notice: 0.2, signals: true },
};

const crosses = (line, e, f) => line.crossings.some(c => (c.a === e && c.b === f) || (c.a === f && c.b === e));

// What the levers should be now: a list of { control, urgent }, most urgent first.
export function advise(shift, skill) {
  const { line, time } = shift, jobs = [];
  const seen = [...shift.trains, ...shift.yard.filter(t => t.due - time < 2)].filter(t => !t.wreck && !t.arrived && time - (t.due - 2) > skill.notice);
  const plans = [];
  for (const t of seen) {
    const now = t.trail[t.trail.length - 1], route = line.route(now.edge, now.dir, t.to);
    if (!route) continue;
    // Cut the way to go into stretches from one signal to the next.
    const stretches = [[]], starter = t.at === 0 && line.nodes[t.from].starter;
    if (starter) { stretches[0].signal = starter; stretches[0].far = Math.max(0, t.due - time) * 2; stretches.push([]); }
    let start = -t.at + (t.at ? 0 : Math.max(0, t.due - time) * 2);
    route.steps.forEach((step, i) => {
      const s = step.edge.signals[step.dir], at = s ? start + s.at : 0;
      stretches.at(-1).push({ ...step, start });
      if (s && at > -0.05 && at >= t.speed ** 2 / 6 - 0.12) { stretches.at(-1).signal = s; stretches.at(-1).far = at; stretches.push([{ ...step, start }]); }
      const next = route.steps[i + 1], { node } = line.end(step.edge, step.dir);
      start += step.edge.len;
      if (next && node.control && line.ways(step.edge, step.dir).length > 1) {
        const want = line.ways(step.edge, step.dir).findIndex(w => w.edge === next.edge);
        jobs.push({ points: node, want, far: start, train: t });
      }
    });
    plans.push({ t, stretches });
  }
  const levers = [];
  // Points: the first train to reach them decides.
  const first = new Map();
  for (const j of jobs) if (!first.has(j.points) || j.far < first.get(j.points).far) first.set(j.points, j);
  for (const [node, j] of first) if (node.set !== j.want && !node.control.waiting && j.far < 14) levers.push({ control: node.control, urgent: j.far / 2 });
  if (!skill.signals) return levers.sort((a, b) => a.urgent - b.urgent);
  // Signals: trains on their way have the track up to their next signal. The nearest of the others asks first.
  const taken = [];
  const clash = (t, list) => list.some(p => taken.some(q => q.t !== t && ((p.edge === q.edge && p.dir !== q.dir) || crosses(line, p.edge, q.edge))));
  const take = (t, list) => { for (const p of list) taken.push({ t, edge: p.edge, dir: p.dir }); };
  // Behind a signal only the last stretch of its track is shared, and that is where the train waits.
  for (const p of plans) take(p.t, p.stretches[0]);
  for (const t of shift.trains) if (!t.wreck) take(t, shift.parts(t));
  const parked = shift.trains.filter(t => t.speed < 0.1 && !t.arrived && !t.wreck);
  const wants = new Map();
  for (const p of plans.filter(q => q.stretches[0].signal).sort((a, b) => a.stretches[0].far - b.stretches[0].far || a.t.due - b.t.due)) {
    const { signal, far } = p.stretches[0], next = p.stretches[1], indoors = signal.place;
    if (wants.has(signal) || far > 9) continue;
    const beyond = indoors ? next : next.slice(1); // the track after the one the signal stands on
    const full = next.signal && parked.some(u => u !== p.t && u.trail.at(-1).edge === next.at(-1).edge && u.trail.at(-1).dir === next.at(-1).dir) && far < 9;
    const wrong = !indoors && beyond.length && jobs.some(j => j.train === p.t && j.far < far + 6 && j.points.set !== j.want && j.points === line.end(next[0].edge, next[0].dir).node);
    const red = clash(p.t, beyond.filter(b => b.start - far < 14)) || !!full || wrong;
    wants.set(signal, red);
    if (!red) take(p.t, beyond);
    if (signal.red !== red) levers.push({ control: signal, urgent: red ? far / 2 : 1.5 + far / 2 });
  }
  return levers.sort((a, b) => a.urgent - b.urgent);
}

export function work(shift, skill, chance, until = Infinity) {
  let next = 0;
  while (shift.phase === 'play' && shift.time < until) {
    if (skill && shift.time >= next) {
      const lever = advise(shift, skill)[0];
      if (lever) {
        if (chance.fraction() >= skill.miss) shift.work(lever.control);
        next = shift.time + skill.pace * (0.8 + 0.4 * chance.fraction());
      }
    }
    shift.step();
    shift.events.length = 0;
  }
  return shift;
}
