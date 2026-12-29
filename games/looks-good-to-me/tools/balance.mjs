// Plays the game with simulated players: how long projects take, when each prestige comes, and whether any choice is far
// better or worse than the others. Also checks the text, the numbers and the saves. Use it after changing sim.js or text.js.
// Usage: node games/looks-good-to-me/tools/balance.mjs [projects for each choice compared]   (VERBOSE=1 lists every project)
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, KINDS, KIND_KEYS, ASKS, HABITS, CLIENTS, CLAUSES, COURSES, PRINCIPLES, STARS, WISHES, GOOD, FLAWS, MESSAGES, SHIP, releaseName, levelOf } = R;

// card: seconds to read a change, or 0 to leave them all alone. sharp: chance to see each mistake and settle each conflict.
// look: seconds between looks at everything else. visit and away: seconds played, then seconds away.
const PLAYERS = {
  careful: { name: 'Careful reader, plays all the time', card: 8, sharp: 0.96, look: 2 },
  relaxed: { name: 'Reads a change now and then', card: 30, sharp: 0.9, look: 10 },
  reckless: { name: 'Merges without reading', card: 2, sharp: 0, look: 2 },
  handsoff: { name: 'Reads nothing after the first minutes', card: 0, sharp: 0.9, look: 5 },
  visits: { name: '15 minutes, twice a day', card: 9, sharp: 0.93, look: 3, visit: 900, away: 11.7 * 3600 },
};

const clock = t => (t < 5400 ? `${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}` : t < 172800 ? `${(t / 3600).toFixed(1)}h` : `${(t / 86400).toFixed(1)}d`);
const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

class Player {
  constructor(sim, skill, options = {}) {
    Object.assign(this, { sim, skill, options, luck: Math.random, nextCard: 5, nextLook: 0, peak: 0 });
  }
  act(t) {
    const { sim, skill } = this;
    if (sim.draft) this.draft();
    if (sim.broken && skill.look <= 10) sim.test(Math.floor((sim.broken.good + sim.broken.bad) / 2));
    // Everybody has to read a few changes, until the first copies are at work.
    const pace = skill.card || (sim.copies.words < 5 ? 8 : 0);
    if (pace && t >= this.nextCard) {
      this.nextCard = t + pace;
      this.read();
    }
    if (t < this.nextLook) return;
    this.nextLook = t + skill.look;
    this.spend();
    this.careful();
    if (sim.message) sim.answer(sim.trust < 0.6 ? 1 : this.luck() < 0.6 ? 0 : 1);
  }
  read() {
    const { sim, skill } = this;
    const struck = [];
    let pick;
    sim.card.rows.forEach((r, i) => {
      const sees = this.luck() < skill.sharp;
      if (r.clash) pick = sees ? r.answer : undefined;
      else if (r.bad && sees) struck.push(i);
    });
    sim.merge(struck, pick);
  }
  draft() {
    const { sim, options } = this;
    // Prefers the habit under test, never takes one that is banned, and otherwise picks at random.
    const open = sim.draft.filter(h => h !== options.ban);
    sim.take(open.includes(options.want) ? options.want : (open.length ? open : sim.draft)[Math.floor(this.luck() * (open.length || 1))]);
  }
  spend() {
    const { sim } = this;
    for (let i = 0; i < 60; i++) {
      const income = KIND_KEYS.reduce((a, k) => a + sim.rate(k, true) * sim.payOf(k), 0) + 0.3;
      let best = null;
      let score = 0;
      const offer = (cost, gain, buy) => {
        const s = gain / cost;
        if (s > score && cost < sim.thanks + income * 15) [best, score] = [{ cost, buy }, s];
      };
      for (const k of KIND_KEYS) {
        if (!sim.shown(k)) continue;
        const n = sim.copies[k];
        const lacks = k in sim.need && sim.done[k] < sim.needOf(k);
        const each = (KINDS[k].pay * sim.fx.earn[k] * sim.fx.speed[k] * sim.fx.all * sim.fx.pay * 2 ** Math.floor(n / sim.fx.milestone)) / KINDS[k].time;
        // Close to a doubling, the way there is worth more.
        const near = sim.fx.milestone - (n % sim.fx.milestone);
        offer(sim.copyCost(k), each * (lacks ? 5 : 1) * (near <= 8 ? 3 : 1) + (k === 'fixes' && n < 6 ? income * 0.04 : 0), () => sim.copy(k));
      }
      for (const a in ASKS) {
        if (a === 'keyboard' && !this.skill.card) continue;
        offer(sim.askCost(a), income * { memory: 0.4, manners: 0.3, keyboard: 0.12, tests: 0.06, undo: 0.03 }[a], () => sim.ask(a));
      }
      if (!best || best.cost > sim.thanks) break;
      best.buy();
    }
  }
  // Reads as carelessly as pays best, then slows down to make the release a smooth one.
  careful() {
    const { sim } = this;
    if (this.options.care !== undefined) {
      for (const k of KIND_KEYS) if (!sim.setCare(k, this.options.care)) sim.setCare(k, 1);
      if (sim.canRelease) sim.ship();
      return;
    }
    const kinds = KIND_KEYS.filter(k => sim.copies[k]);
    const waiting = Object.keys(sim.need).reduce((a, k) => Math.max(a, (sim.needOf(k) - sim.done[k]) / (sim.rate(k, true) + 0.02)), 0);
    const settle = waiting < 25;
    for (const k of kinds) {
      let best = 1;
      let top = -1;
      for (const level of [0, 1, 2]) {
        if (!sim.setCare(k, level)) continue;
        const income = kinds.reduce((a, x) => a + sim.rate(x, true) * sim.payOf(x), 0) * sim.trustGoal;
        const lacking = Object.keys(sim.need).reduce((a, x) => Math.min(a, sim.done[x] >= sim.needOf(x) ? 1e300 : sim.rate(x, true) / sim.needOf(x)), 1e300);
        const s = settle ? sim.trustGoal : income ** 0.6 * (lacking < 1e300 && lacking > 0 ? lacking ** 0.4 : 1);
        if (s > top) [best, top] = [level, s];
      }
      sim.setCare(k, best);
    }
    if (!sim.canRelease) {
      this.held = 0;
      return;
    }
    this.held += this.skill.look;
    if (sim.grade === 'smooth' || sim.trustGoal < sim.fx.smooth || this.held > 45) sim.ship();
  }
  // Moves on once the project teaches clearly less a minute than it did at its best.
  get bored() {
    const { sim } = this;
    if (!sim.canRetrain || sim.draft) return false;
    if (this.options.until) return sim.release > this.options.until;
    const pace = sim.gathered / (sim.time + 60);
    this.peak = Math.max(this.peak, pace);
    return pace < this.peak * 0.85;
  }
  study() {
    const { sim } = this;
    for (let i = 0; i < 100; i++) {
      const weight = { fluency: 1, charm: 1, head: 1.2, pencil: 0.8, calm: 0.8, slots: 1.5, taste: 1, sleep: 0.6, board: 0.5, buyer: 1, watch: 0.6, asker: 1.2, train: 1.2 };
      const open = Object.keys(COURSES).filter(c => sim.courseCost(c) < Infinity).sort((a, b) => sim.courseCost(a) / weight[a] - sim.courseCost(b) / weight[b]);
      if (!sim.study(open[0])) break;
    }
    const known = Object.keys(HABITS).filter(h => sim.practice[h] >= 1).sort((a, b) => sim.practice[b] - sim.practice[a]);
    for (const h of known) sim.instinct(sim.instincts.includes(h) ? '' : h);
  }
}

const sound = sim => {
  for (const k of ['thanks', 'income', 'trust', 'trustGoal', 'gathered', 'lessons', 'now', 'progress']) check(Number.isFinite(sim[k]) && sim[k] >= 0, `${k} is ${sim[k]}`);
  for (const k of KIND_KEYS) check(Number.isFinite(sim.copyCost(k)) && Number.isFinite(sim.rate(k)), `Bad numbers for ${k}`);
};

// From the very first change until superseded `generations` times.
function campaign({ who, hours, generations, seed }) {
  const skill = PLAYERS[who];
  const sim = new Sim(undefined, seed);
  let player = new Player(sim, skill);
  const log = [];
  const marks = [];
  let t = 0;
  let wall = 0;
  let began = 0;
  let last = 0;
  const dt = 0.25;
  while (t < hours * 3600 && sim.generation < generations) {
    t += dt;
    wall += dt;
    sim.step(dt);
    for (const e of sim.events) {
      if (e.type !== 'release') continue;
      if (sim.total.projects === 0) marks.push(`${e.name} ${clock(wall)}${e.grade === 'smooth' ? '' : ` (${e.grade})`}`);
    }
    sim.events.length = 0;
    player.act(t);
    if (t % 5 < dt) sound(sim);
    if (skill.visit && t % skill.visit < dt) {
      sim.catchUp(skill.away);
      wall += skill.away;
    }
    if (!player.bored) continue;
    const client = sim.offer.client;
    const clauses = sim.offer.clauses.length;
    sim.retrain();
    log.push({ client, clauses, length: t - last, at: wall, reached: releaseName(sim.last.release), gained: sim.last.gained, generation: sim.generation, stars: sim.starCount });
    last = t;
    if (sim.canSupersede) {
      const n = Object.keys(PRINCIPLES).filter(p => !sim.principles.includes(p));
      sim.supersede(n[Math.floor(Math.random() * n.length)]);
      const own = log.slice(began).map(l => l.length);
      marks.push(`superseded ${sim.generation} at ${clock(wall)}, after ${own.length} projects: first ${clock(own[0])}, middle ${clock(middle(own))}, last ${clock(own.at(-1))}`);
      began = log.length;
    }
    player.study();
    // Takes the contract that promises most, without being picky.
    const worth = o => o.clauses.length * 0.3 + (o.extra !== 'none' ? 0.3 : 0) + (4 - (sim.stars[o.client]?.length ?? 0)) * 0.25 + Math.random() * 0.5 - (sim.courses.fluency < 6 ? Math.log10(CLIENTS[o.client].size) : 0);
    sim.accept(sim.offers.map((o, i) => [worth(o), i]).sort((a, b) => b[0] - a[0])[0][1]);
    player = new Player(sim, skill);
    player.nextCard = player.nextLook = t;
  }
  return { who, marks, log, end: `${clock(t)} played, ${log.length} projects, ${sim.starCount} stars, ${sim.goals.length} goals, superseded ${sim.generation} times, ${sim.total.lessons} lessons` };
}

// A player in the middle of the game takes one contract, with one thing changed.
function compare({ who = 'careful', count, want, ban, client, clause, care, principle, until, level = 5, seed = 1 }) {
  const ships = [];
  const paces = [];
  const reached = [];
  let took = 0;
  const all = Object.keys(CLIENTS).filter(c => c !== 'you');
  for (let i = 0; i < count; i++) {
    const sim = new Sim(undefined, seed + i);
    sim.total.projects = 5;
    for (const c in CLIENTS) sim.stars[c] = ['ship', 'smooth'];
    Object.assign(sim.courses, { fluency: level, charm: level, head: Math.min(8, Math.floor(level / 2)), taste: 1, slots: 0 });
    if (principle) sim.principles.push(principle);
    sim.running = false;
    sim.offers = [{ client: client ?? all[i % all.length], clauses: clause ? [clause] : [], extra: 'none' }];
    sim.accept(0);
    if (want) sim.habits.push(want);
    sim.refresh();
    const player = new Player(sim, PLAYERS[who], { want, ban, care, until });
    let shipped = 0;
    while (sim.time < 5400 && !player.bored) {
      sim.step(0.25);
      sim.events.length = 0;
      player.act(sim.time);
      if (!shipped && sim.release > SHIP) shipped = sim.time;
    }
    sound(sim);
    if (!want || sim.habits.includes(want)) took++;
    ships.push(shipped || 5400);
    paces.push((sim.lessonsNow / (sim.time + 60)) * 600);
    reached.push(sim.release - 1);
  }
  return { ship: middle(ships), pace: mean(paces), reached: mean(reached), took };
}

function texts() {
  const sim = new Sim(undefined, 5);
  const longest = {};
  for (const c in CLIENTS) {
    sim.start({ client: c, clauses: [], extra: 'none' });
    for (const k of KIND_KEYS) {
      sim.need = { [k]: 1e9 };
      sim.done = { [k]: 0 };
      for (let i = 0; i < 400; i++) {
        sim.deal();
        const { rows, title } = sim.card;
        const lines = rows.flatMap(r => (r.clash ? [r.ours, r.theirs] : [r.text]));
        check(new Set(lines).size === lines.length, `The same line twice: ${lines}`);
        check(!lines.some(l => /[{]\w[}]/.test(l)), `Unfilled text in ${lines}`);
        for (const r of rows.filter(r => !r.bad && !r.clash)) for (const [w, want] of sim.brief) for (const v of WISHES[w].values) check(v === want || r.text !== WISHES[w].line(v), `A good line goes against the brief: ${r.text}`);
        for (const l of lines) longest.line = l.length > (longest.line?.length ?? 0) ? l : longest.line;
        longest.title = title.length > (longest.title?.length ?? 0) ? title : longest.title;
        longest.rows = Math.max(longest.rows ?? 0, rows.length);
        const pick = rows.find(r => r.clash)?.answer;
        const result = sim.merge(rows.flatMap((r, i) => (r.bad ? [i] : [])), pick);
        check(result.clean, 'A perfect review was not clean');
      }
    }
  }
  for (const list of Object.values(GOOD)) for (const line of list) check(!FLAWS.some(f => f[0] === line), `Both good and bad: ${line}`);
  for (const m of MESSAGES) for (const i of [0, 1]) {
    sim.message = { id: m.id, left: 9 };
    check(sim.answer(i), `Cannot answer ${m.id}`);
    sim.step(1);
    sound(sim);
  }
  return `longest line "${longest.line}" (${longest.line.length}), longest title "${longest.title}" (${longest.title.length}), most rows ${longest.rows}`;
}

function saves() {
  const sim = new Sim(undefined, 9);
  const player = new Player(sim, PLAYERS.careful);
  for (let t = 0; t < 1500; t += 0.25) {
    sim.step(0.25);
    player.act(t);
  }
  const text = JSON.stringify(sim.save());
  const same = (s, what) => {
    const [before, after] = [JSON.parse(s), new Sim(JSON.parse(s)).save()];
    for (const k in before) check(JSON.stringify(before[k]) === JSON.stringify(after[k]), `${what}: ${k} was ${JSON.stringify(before[k])} and loads as ${JSON.stringify(after[k])}`);
  };
  same(text, 'During a project');
  sim.retrain();
  sim.lessons = 500;
  player.study();
  const school = JSON.stringify(sim.save());
  same(school, 'Between projects');
  // Every value in turn is replaced by nonsense. The game must refuse the save or still work.
  let refused = 0;
  let tried = 0;
  for (const base of [text, school]) {
    const paths = [];
    const walk = (o, path) => {
      for (const k in o) {
        paths.push([...path, k]);
        if (o[k] && typeof o[k] === 'object') walk(o[k], [...path, k]);
      }
    };
    walk(JSON.parse(base), []);
    for (const path of paths) for (const junk of [null, -1, 'x', [], {}, 1e300, [null], undefined]) {
      const data = JSON.parse(base);
      path.slice(0, -1).reduce((o, k) => o[k], data)[path.at(-1)] = junk;
      tried++;
      let loaded;
      try {
        loaded = new Sim(data);
      } catch (e) {
        check(e.message.startsWith('This is not'), `${path.join('.')} = ${JSON.stringify(junk)}: ${e.stack}`);
        refused++;
        continue;
      }
      try {
        loaded.step(0.5);
        if (junk !== 1e300) sound(loaded);
        loaded.merge([]);
        loaded.retrain();
        loaded.accept(0);
        loaded.step(1);
      } catch (e) {
        throw new Error(`${path.join('.')} = ${JSON.stringify(junk)}: ${e.stack}`);
      }
    }
  }
  return `${tried} damaged saves tried, ${refused} refused, the rest playable`;
}

const JOBS = { campaign, compare, texts, saves };
const run = job => JOBS[job.do](job);
if (worker) worker(run);
else {
  const count = Number(process.argv[2]) || 18;
  const began = Date.now();
  const jobs = [];
  const add = job => jobs.push(job) - 1;
  const ask = {
    texts: add({ do: 'texts' }),
    saves: add({ do: 'saves' }),
    campaigns: Object.keys(PLAYERS).map(who => add({ do: 'campaign', who, hours: { careful: 40, visits: 60 }[who] ?? 14, generations: { careful: 13, visits: 8 }[who] ?? 1, seed: 11 })),
  };
  const groups = {
    'Everyday play': [['mixed care', {}], ['always skims', { care: 0 }], ['always reads', { care: 1 }], ['always reads twice', { care: 2 }], ['reads now and then', { who: 'relaxed' }], ['merges without reading', { who: 'reckless' }], ['no hands', { who: 'handsoff' }], ['always stops at 1.0', { until: SHIP }], ['always stops at 2.0', { until: SHIP + 1 }], ['always stops at 3.0', { until: SHIP + 2 }], ['always stops at 4.0', { until: SHIP + 3 }]],
    'With each habit from the start': Object.keys(HABITS).map(h => [HABITS[h].name, { want: h }]),
    'For each client': Object.keys(CLIENTS).map(c => [CLIENTS[c].name, { client: c }]),
    'With each condition': Object.keys(CLAUSES).map(c => [CLAUSES[c].name, { clause: c }]),
    'With each principle': Object.keys(PRINCIPLES).map(p => [PRINCIPLES[p].name, { principle: p }]),
  };
  const rows = Object.entries(groups).map(([title, list]) => [title, list.map(([name, job]) => [name, add({ do: 'compare', count, ...job })])]);
  const results = await spread(import.meta.url, jobs);
  console.log(`Text: ${results[ask.texts]}`);
  console.log(`Saves: ${results[ask.saves]}`);
  for (const i of ask.campaigns) {
    const r = results[i];
    console.log(`\n${PLAYERS[r.who].name}: ${r.end}`);
    console.log(`  first project: ${r.marks.filter(m => !m.startsWith('sup')).join(', ')}`);
    for (const m of r.marks.filter(m => m.startsWith('sup'))) console.log(`  ${m}`);
    const lengths = r.log.map(l => l.length);
    console.log(`  projects: ${lengths.slice(0, 10).map(clock).join(' ')} … middle ${clock(middle(lengths) ?? 0)}, longest ${clock(Math.max(0, ...lengths))}`);
    console.log(`  reached: ${r.log.slice(0, 14).map(l => l.reached).join(' ')} … ${r.log.at(-1)?.reached}; lessons: ${r.log.slice(0, 14).map(l => l.gained).join(' ')} … ${r.log.at(-1)?.gained}`);
    if (process.env.VERBOSE) for (const l of r.log) console.log(`    ${clock(l.at)} ${l.client} +${l.clauses}: ${clock(l.length)}, ${l.reached}, ${l.gained} lessons, ${l.stars} stars, generation ${l.generation}`);
  }
  const usual = results[rows[0][1][0][1]];
  for (const [title, list] of rows) {
    console.log(`\n${title} (${count} projects each; lessons in 10 minutes against everyday play, middle time to 1.0, mean release)`);
    for (const [name, i] of list) {
      const r = results[i];
      console.log(`  ${name.padEnd(24)} ${(r.pace / usual.pace).toFixed(2).padStart(5)}  ${clock(r.ship).padStart(7)}  ${r.reached.toFixed(1)}`);
    }
  }
  console.log(`\nTook ${((Date.now() - began) / 1000).toFixed(0)} s`);
}
