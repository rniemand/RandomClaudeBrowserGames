// Plays Bone Idle with simulated players, and checks the rules and saves.
// Usage: node games/bone-idle/tools/balance.mjs [hours of play, 10 by default]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, KINDS, HIRED, IDEAS, TITLES, TOWNS, LAYERS, CLAIMS, LAST, LEAVE_FROM, BONES, OBJECTIONS, KINDS_OF_BONE, PARTS, MOST_BONES, PLASTER, dice } = R;
const DT = 0.25;

// builds: 'plan' weighs wow against doubt, 'timid' stops at 8%, 'greedy' goes on to 45%, 'random' takes any bone and stops at 20%, 'none' leaves it after three minutes.
// shop: 'smart' buys whatever pays back soonest, 'top' always the dearest thing it can afford, 'cheap' always the cheapest thing.
// signs: 'safe' claims what the Professor believes, 'flip' claims one more and turns it down when he comes, 'loud' always claims the most.
// ban: something never bought or used. pace: seconds for each bone. every: seconds between looks at the shop. where: 'both', or only 'show' or 'paper'.
class Player {
  constructor({ seed = 1, builds = 'plan', shop = 'smart', signs = 'safe', where = 'both', ban = '', every = 2, pace = 1 }) {
    this.sim = new Sim();
    this.sim.chance = dice(seed).fraction;
    Object.assign(this, { builds, shop, signs, where, ban, every, pace, next: 0, hand: 0, log: [], layers: [], bought: 0, longest: 0, first: {}, picks: {}, sizes: [], better: 0, was: 0, wrecks: 0, wows: [] });
  }
  play(seconds) {
    const { sim } = this;
    const end = sim.stats.time + seconds;
    while (sim.stats.time < end) {
      if ((this.hand -= DT) <= 0 && (this.builds !== 'none' || sim.stats.time < 180)) {
        this.hand = this.pace;
        this.build();
      }
      sim.step(DT);
      sim.events.length = 0;
      if (sim.layer > this.was) {
        this.layers.push(Math.round(sim.age));
        this.first[sim.layer] ??= sim.stats.time;
        this.better = sim.stats.time;
      }
      this.was = sim.layer;
      if ((this.next -= DT) <= 0) {
        this.next = this.every;
        this.manage();
        this.maybeLeave();
      }
      if (this.signs === 'flip' && !sim.titles.lookout) {
        const want = sim.call < 11 ? sim.now.safe : Math.min(sim.now.safe + 1, 4);
        if (want !== sim.claim) sim.setClaim(want);
      }
      check(sim.money >= 0 && Number.isFinite(sim.money), 'Money broke');
    }
  }
  build() {
    const { sim } = this;
    if (sim.rest) return;
    const odds = sim.hand.map((c, i) => ({ i, c, ...sim.worth(c) }));
    const { bones } = sim;
    let go;
    if (this.builds === 'random') go = sim.doubt < 20 ? odds[Math.floor(sim.chance() * odds.length)] : null;
    else {
      const most = this.builds === 'timid' ? 8 : this.builds === 'greedy' ? 45 : 100;
      const value = o => (o.c === 'plaster' ? sim.wow + Math.max(0, sim.doubt - 5) / 4 : o.wow * (1 - (bones.length ? (o.doubt / 100) * (this.builds === 'greedy' ? 0.7 : 1.3) : 0)));
      go = odds.filter(o => o.doubt <= most || o.c === 'plaster').sort((a, b) => value(b) - value(a))[0];
      if (go && value(go) <= sim.wow) go = null;
    }
    if (go && bones.length >= MOST_BONES && go.c !== 'plaster') go = null;
    if (go) {
      const { wrecks } = sim.stats;
      sim.add(go.i);
      this.wrecks += sim.stats.wrecks - wrecks;
      return;
    }
    this.sizes.push(bones.length);
    this.wows.push(sim.finished);
    const beast = { wow: sim.finished, layer: sim.layer };
    // Money while there are no diggers to speak of and something for sale is close, otherwise digging.
    const where = this.where !== 'both' ? this.where : sim.fits(beast) || sim.layer === LAST ? 'show' : 'paper';
    if (!sim.finish(where)) sim.finish('show');
  }
  options() {
    const { sim, ban } = this;
    const list = [];
    const add = (kind, id) => {
      if (ban === kind || ban === id || !sim.unlocked(kind, id)) return;
      const q = sim.quote(kind, id);
      if (q.n) list.push({ kind, id, ...q });
    };
    add('plinths');
    add('helpers');
    for (const kind of [...HIRED, 'ideas']) for (const id in KINDS[kind]) add(kind, id);
    return list;
  }
  gainOf(o) {
    const { sim } = this;
    const { now } = sim;
    if (o.kind === 'ideas') {
      const i = IDEAS[o.id];
      return (i.pay ?? 1) * (i.draw ?? 1) ** (now.draw < now.room ? 1 : 0.3) * (i.room ?? 1) ** (now.room < now.draw ? 1 : 0.3) * (i.trust ?? 1) ** 0.4 * (i.dig ?? 1) * (i.hand ?? 1) ** 0.6 * (i.skill ?? 1) ** 0.2 - 1;
    }
    if (o.kind === 'helpers') return 0.15 / (1 + sim.helpers * 0.3);
    if (o.kind === 'plinths') return sim.show.length ? (sim.power(sim.show[sim.show.length - 1]) * sim.fx.draw) / now.draw * (now.draw < now.room ? 1 : 0.3) : 0;
    const then = sim.after(o.kind, o.id, o.n);
    if (o.kind === 'rooms') return (then.visitors / now.visitors - 1) || (now.room < now.draw * 1.1 ? 1e-3 : 0);
    if (o.kind === 'trust') return now.safe === CLAIMS.length - 1 ? 0 : (then.trust / now.trust) ** 0.37 - 1;
    return Math.min(3, then.dig / Math.max(now.dig, 1) - (now.dig ? 1 : 0));
  }
  manage() {
    const { sim } = this;
    for (let i = 0; i < 60; i++) {
      let list = this.options();
      let o;
      if (this.shop === 'smart') {
        // Soonest paid back, counting the wait.
        const income = Math.max(sim.now.income, 0.5);
        for (const x of list) x.gain = this.gainOf(x);
        list = list.filter(x => x.gain > 1e-7);
        for (const x of list) x.time = Math.max(0, x.cost - sim.money) / income + x.cost / income / x.gain;
        o = list.sort((a, b) => a.time - b.time)[0];
        // Nobody waits long with something useful in reach.
        if (o && o.cost > sim.money + income * 30) o = list.find(x => x.cost <= sim.money && x.time < o.time * 3) ?? o;
      } else if (this.shop === 'top') o = list.filter(x => x.cost <= sim.money).sort((a, b) => b.cost - a.cost)[0];
      else o = list.sort((a, b) => a.cost - b.cost)[0];
      if (!o || !sim.buy(o.kind, o.id)) break;
      this.picks[o.id ?? o.kind] = (this.picks[o.id ?? o.kind] ?? 0) + 1;
      this.longest = Math.max(this.longest, sim.stats.time - this.bought);
      this.bought = sim.stats.time;
    }
    if (this.ban === 'signs') return;
    if (this.signs === 'loud') sim.setClaim(4);
    else if (this.signs === 'safe' && sim.claim !== sim.now.safe) sim.setClaim(sim.now.safe);
    else if (this.signs === 'flip' && sim.titles.lookout && sim.wish !== 4) sim.setClaim(4);
  }
  maybeLeave() {
    const { sim } = this;
    if (!sim.gain || this.ban === 'leave') return;
    // Leave once the goal is met and the next layer is far off, or if the goal is hopeless.
    const spent = sim.stats.time - this.better;
    const speed = sim.layer < LAST ? (sim.dug || 1) / Math.max(spent, 1) : 1;
    const left = (sim.need - sim.dug) / speed;
    if (sim.layer === LAST ? spent < 600 : spent < 60 || left < (sim.layer < sim.goal ? 3 * 3600 : 900)) return;
    this.log.push({ layer: sim.layer, minutes: Math.round(sim.age / 60), town: sim.town });
    const open = Object.keys(TOWNS).filter(s => sim.townOpen(s));
    sim.leave(open.find(s => s !== sim.town && !sim.stars.includes(s)) ?? 'mudge');
    this.layers = [];
    this.was = 0;
    const wish = ['crate', 'lookout', 'purse', 'fame', 'spade', 'glue', 'brick', 'school', 'trunk'];
    for (let go = true; go; ) {
      const next = wish.filter(k => k !== this.ban && sim.quote('titles', k).n).sort((a, b) => sim.quote('titles', a).cost - sim.quote('titles', b).cost)[0];
      go = !!next && sim.buy('titles', next);
    }
  }
}

const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
function run(job) {
  const p = new Player(job);
  const firstRun = [];
  for (let m = 0; m < job.hours * 60; m++) {
    p.play(60);
    if (!p.sim.moves) firstRun.splice(0, Infinity, ...p.layers);
    if (p.sim.ended && !p.ended) {
      p.ended = p.sim.stats.time / 3600;
      if (job.stop) break;
    }
  }
  const { stats, stars, species, objections, moves, top } = p.sim;
  return { log: p.log, firstRun, first: p.first, ended: p.ended ?? null, top, longest: p.longest, picks: p.picks, stars: stars.length, species: Object.keys(species).length, objections: Object.keys(objections).length, moves, stats, size: mean(p.sizes), wow: mean(p.wows), wrecked: p.wrecks / (p.wrecks + p.sizes.length) };
}

const brief = log => log.slice(0, 16).map(l => `${l.town} ${l.layer} in ${l.minutes}m`).join(' | ');
const minutes = s => (s / 60).toFixed(1);
function checks() {
  // Texts that repeat a number.
  for (const id in IDEAS) for (const f of ['pay', 'draw', 'dig', 'trust', 'room', 'skill']) if (IDEAS[id][f]) check(IDEAS[id].text.includes(`×${IDEAS[id][f]}`), `${id}: the text gives another number`);
  for (const kind of [...HIRED, 'ideas']) check(Object.values(KINDS[kind]).every((v, i, a) => !i || v.from >= a[i - 1].from), `${kind} do not unlock in order`);
  for (let m = 1; m <= LAST; m++) check(m >= 11 || Object.values(KINDS).some(kind => Object.values(kind).some(v => v.from === m)), `Layer ${m} unlocks nothing`);
  // Every bone has a name and an objection.
  for (const k in KINDS_OF_BONE) for (const p in PARTS) check(BONES[k][p] && OBJECTIONS[`${k} ${p}`], `${k} ${p} has no words`);

  // The cards promise what they do.
  const bench = new Sim();
  bench.chance = dice(5).fraction;
  let wrecks = 0;
  let expected = 0;
  for (let i = 0; i < 40000; i++) {
    bench.rest = 0;
    bench.money = 0;
    if (bench.bones.length >= 8) check(bench.finish(i % 2 ? 'show' : 'paper'), 'Could not finish a beast');
    const w = bench.worth(bench.hand[0]);
    const { wrecks: had } = bench.stats;
    const first = !bench.bones.length;
    const plaster = bench.hand[0] === 'plaster';
    check(bench.add(0), 'Could not add a bone');
    if (bench.stats.wrecks === had) check(bench.wow === w.wow && bench.doubt === w.doubt, 'A bone did something else than its card said');
    else {
      wrecks++;
      check(!plaster && !first && !bench.bones.length && bench.wow === 0, 'It fell apart for no reason');
    }
    if (!first && !plaster) expected += w.doubt / 100;
  }
  check(Math.abs(wrecks / expected - 1) < 0.05, `${wrecks} beasts fell apart, ${Math.round(expected)} should have`);

  // Buying never takes more than there is, "most" is really most, and trying something out changes nothing.
  const rich = new Sim();
  rich.layer = LAST;
  rich.refresh();
  for (const money of [0, 11, 500, 1e6, 1e13, 1e40]) for (const [kind, id] of [['plinths'], ['helpers'], ['rooms', 'cupboard'], ['rooms', 'county'], ['trust', 'coat'], ['trust', 'law'], ['diggers', 'nephew'], ['diggers', 'volcano']]) {
    rich.money = money;
    const was = JSON.stringify(rich.save());
    const q = rich.quote(kind, id, Infinity);
    if (q.n) rich.after(kind, id, q.n);
    check(JSON.stringify(rich.save()) === was, `${id ?? kind}: trying it out changed the game`);
    const bought = rich.buy(kind, id, Infinity);
    check(rich.money >= 0 && Number.isFinite(rich.money), `${id ?? kind}: spent more than there was`);
    const next = rich.quote(kind, id);
    if (bought && next.n) check(next.cost > rich.money * (1 - 1e-9), `${id ?? kind}: could have bought more with ${money}`);
  }

  // The plinths hold the best beasts, and a worse one never takes the place of a better one.
  const hall = new Sim();
  for (const wow of [5, 1, 9, 3, 2, 7]) hall.place({ bones: ['duck head'], wow, layer: 0 });
  check(hall.show.map(b => b.wow).join() === '9,7,5', 'The wrong beasts are on show');

  // The Professor: a scandal only if the signs claim too much, and it always ends.
  for (const claim of [0, 1, 4]) {
    const s = new Sim();
    s.chance = dice(1).fraction;
    s.show = [{ bones: ['duck head'], wow: 16, layer: 0 }];
    s.setClaim(claim);
    let shut = 0;
    for (let t = 0; t < 1200; t++) {
      if (s.claim !== claim && !s.closed) s.setClaim(claim);
      s.step(0.25);
      shut += s.closed > 0;
    }
    check(claim === 4 ? s.stats.scandals && shut < 800 : s.stats.visits && !s.stats.scandals, `Claim ${claim}: ${s.stats.scandals} scandals, ${s.stats.visits} good visits`);
  }

  // No dead ends: broke, with nothing at all and the boldest signs, it still earns without a click.
  for (const town in TOWNS) {
    const s = new Sim();
    s.settle(town);
    s.setClaim(4);
    for (let t = 0; t < 1200; t++) s.step(1);
    check(s.money > 100, `${town}: stuck, only ${s.money}`);
    check(s.buy('rooms', 'cupboard') && s.buy('diggers', 'nephew'), `${town}: cannot start`);
  }

  // Leaving keeps what lasts and drops the rest. A layer no deeper than the last one pays far less.
  const p = new Player({ seed: 3, ban: 'leave' });
  p.play(5400);
  const { sim } = p;
  check(sim.layer >= LEAVE_FROM && sim.gain > 0, `An hour and a half only got to layer ${sim.layer}`);
  const text = JSON.stringify(sim.save());
  const sorted = s => JSON.stringify({ ...s, species: s.species.sort(), objections: s.objections.sort() });
  check(sorted(new Sim(JSON.parse(text)).save()) === sorted(JSON.parse(text)), 'A save changed');
  const { gain, known, layer, show } = sim;
  sim.titles.trunk = 1;
  check(!sim.leave('capital') && !sim.leave('__proto__') && sim.leave('bog'), 'Moved to the wrong place');
  check(sim.letters === gain && sim.known === known && sim.layer === 0 && !sim.rooms.cupboard && sim.show.length === 1 && sim.show[0] === show[0] && sim.stars.includes('mudge') && !sim.gain, 'Leaving lost or kept the wrong things');
  sim.layer = layer;
  check(sim.goal === Math.min(LAST, layer + 1) && (layer === LAST || sim.gain < gain / 2), 'The same layer again pays in full');

  // Time away: no better than being there, and no harm in being away for ever.
  const away = new Sim(JSON.parse(text));
  const there = new Sim(JSON.parse(text));
  away.chance = dice(1).fraction;
  there.chance = dice(1).fraction;
  const got = away.catchUp(1800);
  for (let i = 0; i < 1800; i++) there.step(1);
  check(got.money > 0 && away.earned <= there.earned * 1.001, 'Being away pays better than being there');
  check(new Sim(JSON.parse(text)).catchUp(1e12).time <= 8 * 3600 && new Sim(JSON.parse(text)).catchUp(-5).money === 0, 'Time away has no limit');

  // Damaged saves never leave a broken game.
  const bad = [null, -1, 1e308, 'x', {}, [], true, 0.5, '__proto__', [null], { a: 1 }, 'constructor head'];
  let tried = 0;
  sim.leave('mudge');
  const root = JSON.parse(text);
  root.show.length = 2;
  root.bones = ['duck head', 'cow limb'];
  const spoil = node => {
    for (const k in node) {
      const was = node[k];
      for (const b of bad) {
        node[k] = b;
        let s = null;
        try {
          s = new Sim(JSON.parse(JSON.stringify(root)));
        } catch (e) {
          check(e.message === 'Not a save', `Damaged ${k}: ${e.stack}`);
        }
        tried++;
        if (!s) continue;
        s.chance = dice(tried).fraction;
        s.add(0);
        s.step(1);
        s.finish('show');
        s.buy('rooms', 'cupboard');
        for (let i = 0; i < 40; i++) s.step(1);
        check(Number.isFinite(s.money) && s.earned > 0 && s.now.visitors > 0 && Number.isFinite(s.now.income) && Number.isFinite(s.dug) && s.show.length <= s.plinths && s.hand.every(c => c === 'plaster' || OBJECTIONS[c]) && LAYERS[s.layer], `Damaged ${k} (${JSON.stringify(b)}) broke the game`);
      }
      node[k] = was;
      if (was && typeof was === 'object') spoil(was);
    }
  };
  spoil(root);
  console.log(`Rules and saves are sound. ${tried} damaged saves tried.`);
}

async function report() {
  const hours = Number(process.argv[2]) || 10;
  checks();
  const players = {
    'Weighs wow against doubt': {}, 'Turns the signs up and down': { signs: 'flip' }, 'Timid builder': { builds: 'timid' }, 'Greedy builder': { builds: 'greedy' }, 'Any bone, slowly': { builds: 'random', pace: 2, every: 8 },
    'Stops building after three minutes': { builds: 'none', hours: hours * 1.6 }, 'Dearest thing it can afford': { shop: 'top' }, 'Cheapest thing every time': { shop: 'cheap' }, 'Always shameless': { signs: 'loud' },
    'Only shows': { where: 'show' }, 'Only publishes': { where: 'paper' },
  };
  const jobs = Object.entries(players).flatMap(([name, p]) => [1, 2].map(seed => ({ name, seed, hours, stop: true, ...p })));
  const bans = ['plinths', 'helpers', 'rooms', 'trust', 'diggers', 'ideas', 'signs', 'leave', ...HIRED.flatMap(k => Object.keys(KINDS[k]))].map(ban => ({ ban, seed: 1, hours: 2.5 }));
  const titles = Object.keys(TITLES).filter(k => k !== 'night').map(ban => ({ ban, seed: 1, hours, stop: true }));
  const results = await spread(import.meta.url, [...jobs, ...bans, ...titles]);
  jobs.forEach((j, i) => {
    const r = results[i];
    if (j.seed === 1) console.log(`\n${j.name}`);
    console.log(`  first town, minutes to each layer: ${r.firstRun.map(minutes).join(' ')}`);
    console.log(`  ${brief(r.log)}`);
    console.log(`  end ${r.ended ? `${r.ended.toFixed(1)} h` : `not reached, best ${LAYERS[r.top].name}`}, longest wait to buy ${minutes(r.longest)} min, ${r.moves} moves, ${r.stars} stars, ${r.species} species, ${r.objections} objections, ${r.stats.visits}/${r.stats.scandals} visits/scandals; beasts: ${r.stats.beasts}, ${r.size.toFixed(1)} bones, wow ${r.wow.toFixed(0)}, best ${r.stats.best.toFixed(0)}, ${Math.round(r.wrecked * 100)}% wrecked`);
    if (j.seed === 1 && process.env.VERBOSE) console.log('  ', JSON.stringify(r.picks));
  });
  console.log(`\nDeepest layer and minutes to ${LAYERS[5].name} without one thing (2.5 h)`);
  bans.forEach((j, i) => { const r = results[jobs.length + i]; console.log(`  ${j.ban.padEnd(9)} ${String(r.top).padStart(2)} ${r.first[5] ? minutes(r.first[5]) : '-'}`); });
  console.log(`\nHours to the end without one title: ${titles.map((j, i) => `${j.ban} ${results[jobs.length + bans.length + i].ended?.toFixed(1) ?? 'never'}`).join(', ')}`);

  const of = name => results.filter((_, i) => jobs[i]?.name === name);
  if (hours >= 10) check(jobs.every((_, i) => results[i].ended), 'A player did not get to the end');
  check(jobs.every((j, i) => j.builds === 'none' || j.builds === 'timid' || j.where === 'paper' || results[i].longest < 300), 'Somebody waited over five minutes for something to buy');
  check(of('Weighs wow against doubt').every(r => r.firstRun[0] < 180 && r.firstRun[4] < 1800), 'The start is too slow');
  const without = ban => results[jobs.length + bans.findIndex(b => b.ban === ban)];
  check(['plinths', 'rooms', 'diggers', 'ideas'].every(n => without(n).top < without('county').top - 1), 'One of the main things to buy can be left out');
  // The thing done by hand has to matter to the end.
  check(of('Stops building after three minutes').every((r, i) => r.ended > 1.4 * of('Weighs wow against doubt')[i].ended), 'Building beasts by hand hardly matters');
}
if (worker) worker(run);
else await report();
