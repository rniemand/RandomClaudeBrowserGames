// Plays AI Slop Incremental with simulated players, and checks the rules and saves.
// Usage: node games/ai-slop-incremental/tools/balance.mjs [hours of play, 10 by default]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, CHIPS, POWER, COOL, IDEAS, WORDS, SITES, MODELS, WHO, WHAT, LAST, KINDS, POP_FROM, SLOTS, dice } = R;
const DT = 0.25;

// posts: 'plan' looks for the best card, 'any' takes any, 'none' leaves it alone.
// shop: 'smart' buys whatever pays back soonest, 'top' always the dearest thing it can afford, 'cheap' always the cheapest thing.
// ban: something never bought, used or trained. every: seconds between looks at the shop.
class Player {
  constructor({ seed = 1, posts = 'plan', shop = 'smart', ban = '', every = 2, away = 0, start = 0, share = 50 }) {
    this.sim = new Sim();
    this.sim.chance = dice(seed).fraction;
    Object.assign(this, { posts, shop, ban, every, away, start, share, next: 0, log: [], models: [], wait: 0, bought: 0, longest: 0, first: {}, picks: {} });
  }
  play(seconds) {
    const { sim } = this;
    const end = sim.stats.time + seconds;
    while (sim.stats.time < end) {
      if (this.posts !== 'none' && !sim.rest) this.post();
      const was = sim.model;
      sim.step(DT);
      sim.events.length = 0;
      if (sim.model > was) {
        this.models.push(Math.round(sim.age));
        this.first[sim.model] ??= sim.stats.time;
        this.better = sim.stats.time;
      }
      if ((this.next -= DT) <= 0) {
        this.next = this.every;
        this.manage();
        this.maybePop();
      }
      check(sim.money >= 0 && Number.isFinite(sim.money), 'Money broke');
    }
  }
  post() {
    const { sim } = this;
    if (this.posts === 'any') return sim.post(Math.floor(sim.chance() * sim.hand.length));
    let best = 0;
    let most = -1;
    sim.hand.forEach((c, i) => {
      const w = sim.worth(c);
      const v = w.times * (sim.links(c) ? 2 : 1);
      if (v > most) [best, most] = [i, v];
    });
    sim.post(best);
  }
  options() {
    const { sim, ban } = this;
    const list = [];
    const add = (kind, id) => {
      if (ban === kind || ban === id || !sim.unlocked(kind, id)) return;
      const q = sim.quote(kind, id);
      if (q.n) list.push({ kind, id, ...q });
    };
    add('racks');
    add('cloud');
    for (const kind of ['chips', 'power', 'cool', 'ideas']) for (const id in KINDS[kind]) add(kind, id);
    return list;
  }
  value(m) {
    return this.ban === 'clock' ? m.compute * (1 - m.smoke) : m.peak;
  }
  gainOf(o) {
    const { sim } = this;
    const base = this.value(sim.now);
    if (o.kind === 'ideas') {
      const i = IDEAS[o.id];
      return (i.pay ?? 1) * (i.chip ?? 1) * (i.power ?? 1) ** 0.5 * (i.train ?? 1) ** 0.5 * (i.cool ?? 1) ** 0.1 * (i.hand ?? 1) ** (this.posts === 'none' ? 0 : 0.4) * (i.smoke ? 1.05 : 1) - 1;
    }
    if (o.kind === 'racks') {
      if (sim.now.used < sim.now.slots) return 0;
      // A rack is worth the chips that go in it.
      let best = 0;
      for (const id in CHIPS) {
        if (!sim.unlocked('chips', id) || this.ban === id) continue;
        let cost = o.cost;
        for (let i = 0; i < SLOTS; i++) cost += sim.chipPrice(id, sim.chips[id] + i);
        sim.racks++;
        const g = this.value(sim.after('chips', id, SLOTS, {})) / base - 1;
        sim.racks--;
        best = Math.max(best, (g * o.cost) / cost);
      }
      return best;
    }
    return this.value(sim.after(o.kind, o.id, o.n, o.out)) / base - 1;
  }
  manage() {
    const { sim } = this;
    for (let i = 0; i < 60; i++) {
      let list = this.options();
      let o;
      if (this.shop === 'smart') {
        // Soonest paid back, counting the wait.
        const income = Math.max(sim.now.full * (1 - this.share / 100), 0.5);
        for (const x of list) x.gain = this.gainOf(x);
        list = list.filter(x => x.gain > 1e-7);
        for (const x of list) x.time = Math.max(0, x.cost - sim.money) / income + x.cost / income / x.gain;
        o = list.sort((a, b) => a.time - b.time)[0];
        // Nobody waits long with something useful in reach.
        if (o && o.cost > sim.money + income * 30) o = list.find(x => x.cost <= sim.money) ?? o;
      } else if (this.shop === 'top') o = list.filter(x => x.cost <= sim.money).sort((a, b) => b.cost - a.cost)[0];
      else o = list.sort((a, b) => a.cost - b.cost)[0];
      if (!o || !sim.buy(o.kind, o.id)) break;
      this.picks[o.id ?? o.kind] = (this.picks[o.id ?? o.kind] ?? 0) + 1;
      if (this.ban !== 'clock') sim.setClock(sim.now.best);
      this.clocks = [(this.clocks?.[0] ?? 0) + (sim.now.best >= 200), (this.clocks?.[1] ?? 0) + 1];
      this.longest = Math.max(this.longest, sim.stats.time - this.bought);
      this.bought = sim.stats.time;
    }
    if (this.ban !== 'train') sim.setTrain(sim.age < 60 ? 0 : this.share);
  }
  maybePop() {
    const { sim } = this;
    if (!sim.gain || this.ban === 'pop') return;
    // Pop once the goal is met and the next model is far off, or if the goal is hopeless.
    const left = (sim.need - sim.learned) / (sim.lessons || 1);
    if (sim.model === LAST ? sim.stats.time - this.better < 600 : left < (sim.model < sim.goal ? 3 * 3600 : 900)) return;
    this.log.push({ model: sim.model, minutes: Math.round(sim.age / 60), site: sim.site });
    const open = Object.keys(SITES).filter(s => sim.siteOpen(s));
    sim.pop(open.find(s => s !== sim.site && !sim.stars.includes(s)) ?? 'garage');
    this.models = [];
    const wish = ['smart', 'runway', 'synergy', 'agile', 'green', 'lean', 'deep', 'bandwidth'];
    for (let go = true; go; ) {
      const next = wish.filter(k => k !== this.ban && sim.quote('words', k).n).sort((a, b) => sim.quote('words', a).cost - sim.quote('words', b).cost)[0];
      go = !!next && sim.buy('words', next);
    }
  }
}

function run(job) {
  const p = new Player(job);
  const firstRun = [];
  for (let m = 0; m < job.hours * 60; m++) {
    p.play(60);
    if (!p.sim.pops) firstRun.splice(0, Infinity, ...p.models);
    if (p.sim.ended && !p.ended) {
      p.ended = p.sim.stats.time / 3600;
      if (job.stop) break;
    }
  }
  return { fast: Math.round((100 * p.clocks[0]) / p.clocks[1]), log: p.log, firstRun, first: p.first, ended: p.ended ?? null, top: p.sim.top, longest: p.longest, picks: p.picks, stars: p.sim.stars.length, album: p.sim.albumSize, virals: p.sim.stats.virals, posts: p.sim.stats.posts, earned: p.sim.stats.earned, pops: p.sim.pops };
}

const brief = log => log.slice(0, 16).map(l => `${l.site} ${l.model} in ${l.minutes}m`).join(' | ');
const minutes = s => (s / 60).toFixed(1);
function checks() {
  // Texts that repeat a number.
  for (const id in IDEAS) for (const f of ['pay', 'chip', 'train', 'power', 'cool']) if (IDEAS[id][f]) check(IDEAS[id].text.includes(`×${IDEAS[id][f]}`), `${id}: the text gives another number`);
  for (const kind of ['chips', 'power', 'cool', 'ideas']) check(Object.values(KINDS[kind]).every((v, i, a) => !i || v.from >= a[i - 1].from), `${kind} do not unlock in order`);
  // A new thing with nearly every model.
  for (let m = 1; m <= LAST; m++) check(m >= 11 || Object.values(KINDS).some(kind => Object.values(kind).some(v => v.from === m)), `Model ${m} unlocks nothing`);

  // Buying never takes more than there is, "most" is really most, and trying something out changes nothing.
  const rich = new Sim();
  rich.model = LAST;
  rich.refresh();
  for (const money of [0, 11, 500, 1e6, 1e13, 1e40]) for (const [kind, id] of [['racks'], ['cloud'], ['chips', 'laptop'], ['chips', 'slab'], ['chips', 'jar'], ['power', 'lead'], ['power', 'sun'], ['cool', 'fan']]) {
    rich.money = money;
    const was = JSON.stringify(rich.save());
    const q = rich.quote(kind, id, Infinity);
    if (q.n) rich.after(kind, id, q.n, q.out);
    check(JSON.stringify(rich.save()) === was, `${id ?? kind}: trying it out changed the game`);
    const bought = rich.buy(kind, id, Infinity);
    check(rich.money >= 0 && Number.isFinite(rich.money), `${id ?? kind}: spent more than there was`);
    check(rich.now.used <= rich.now.slots, 'More chips than room');
    const next = rich.quote(kind, id);
    if (bought && q.n < 900 && next.n) check(next.cost > rich.money * (1 - 1e-9), `${id ?? kind}: could have bought more with ${money}`);
  }
  // Swapping chips back and forth never makes money.
  for (const id in CHIPS) {
    const s = new Sim();
    s.model = LAST;
    s.refresh();
    s.money = 1e30;
    while (s.now.used < s.now.slots) s.buy('chips', 'laptop');
    check(s.quote('chips', id).n === 0 || s.quote('chips', id).cost > 0, `${id} is free`);
  }

  // No dead ends: broke, browned out as badly as possible and training as much as possible, it still earns without a click.
  for (const site in SITES) {
    const s = new Sim();
    s.found(site);
    s.model = LAST - 1;
    s.racks = 40;
    s.chips.furnace = 240;
    s.refresh();
    s.setTrain(75);
    s.setClock(200);
    check(s.now.run < 0.01 && s.money === 0, 'That was no brown-out');
    s.step(60);
    check(s.money > 0, `${site}: stuck without power`);
    s.setClock(0);
    const slow = s.now.compute;
    s.setClock(200);
    check(slow > s.now.compute, 'Slowing down does not help in a brown-out');
    for (let i = 0; i < 1200 && !s.power.lead; i++) {
      s.step(1);
      s.buy('power', 'lead');
    }
    check(s.power.lead, `${site}: cannot buy its way out of a brown-out`);
  }

  // Popping keeps what lasts and drops the rest. A model no better than the last one pays far less.
  const p = new Player({ seed: 3, ban: 'pop' });
  p.play(3600);
  const { sim } = p;
  check(sim.model >= POP_FROM && sim.gain > 0, `An hour only made model ${sim.model}`);
  const text = JSON.stringify(sim.save());
  const sorted = s => JSON.stringify({ ...s, album: s.album.sort() });
  check(sorted(new Sim(JSON.parse(text)).save()) === sorted(JSON.parse(text)), 'A save changed');
  const { gain, albumSize, model } = sim;
  check(!sim.pop('moon') && !sim.pop('__proto__') && sim.pop('mall'), 'Moved to the wrong place');
  check(sim.buzz === gain && sim.albumSize === albumSize && sim.model === 0 && sim.chips.laptop === 1 && !sim.power.lead && sim.stars.includes('garage') && !sim.gain, 'Popping lost or kept the wrong things');
  sim.model = model;
  check(sim.goal === model + 1 && sim.gain < gain / 2, 'The same model again pays in full');

  // Time away: never more than being there, and no harm in being away for ever.
  const away = new Sim(JSON.parse(text));
  const there = new Sim(JSON.parse(text));
  const got = away.catchUp(1800);
  for (let i = 0; i < 1800; i++) there.step(1);
  check(got.money > 0 && away.earned <= there.earned * 1.001, 'Being away pays better than being there');
  check(new Sim(JSON.parse(text)).catchUp(1e12).time <= 8 * 3600 && new Sim(JSON.parse(text)).catchUp(-5).money === 0, 'Time away has no limit');

  // Damaged saves never leave a broken game.
  const bad = [null, -1, 1e308, 'x', {}, [], true, 0.5, '__proto__', [null], { a: 1 }];
  let tried = 0;
  const root = JSON.parse(text);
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
        s.post(0);
        s.step(1);
        s.buy('chips', 'laptop');
        check(Number.isFinite(s.money) && s.money > 0 && s.now.compute > 0 && Number.isFinite(s.learned) && s.now.used <= s.now.slots && s.hand.every(c => WHO[c.who] && WHAT[c.what]) && MODELS[s.model], `Damaged ${k} (${JSON.stringify(b)}) broke the game`);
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
    'Plans posts, shops well': {}, 'Posts anything, shops well': { posts: 'any', every: 8 }, 'Never posts after the start': { posts: 'none' },
    'Dearest thing it can afford': { shop: 'top' }, 'Cheapest thing every time': { shop: 'cheap' },
  };
  const jobs = Object.entries(players).flatMap(([name, p]) => [1, 2].map(seed => ({ name, seed, hours, stop: true, ...p })));
  for (const share of [25, 75]) jobs.push({ name: `Trains with ${share}%`, seed: 1, hours, stop: true, share });
  const bans = ['racks', 'cloud', 'power', 'cool', 'ideas', 'train', 'clock', 'pop', ...Object.keys(CHIPS), ...Object.keys(POWER), ...Object.keys(COOL)].map(ban => ({ ban, seed: 1, hours: 2.5 }));
  const words = Object.keys(WORDS).filter(k => k !== 'always').map(ban => ({ ban, seed: 1, hours, stop: true }));
  const all = [...jobs, ...bans, ...words];
  const results = await spread(import.meta.url, all);
  jobs.forEach((j, i) => {
    const r = results[i];
    if (j.seed === 1) console.log(`\n${j.name}`);
    console.log(`  first company, minutes to each model: ${r.firstRun.map(minutes).join(' ')}`);
    console.log(`  ${brief(r.log)}`);
    console.log(`  end ${r.ended ? `${r.ended.toFixed(1)} h` : `not reached, best ${MODELS[r.top].name}`}, longest wait to buy ${minutes(r.longest)} min, ${r.pops} pops, ${r.stars} stars, album ${r.album}, went viral ${r.virals} times in ${r.posts} posts, clock at its limit ${r.fast}%`);
    if (j.seed === 1 && process.env.VERBOSE) console.log('  ', JSON.stringify(r.picks));
  });
  console.log('\nBest model and minutes to Heartfelt without one thing (2.5 h)');
  bans.forEach((j, i) => { const r = results[jobs.length + i]; console.log(`  ${j.ban.padEnd(8)} ${String(r.top).padStart(2)} ${r.first[5] ? minutes(r.first[5]) : '-'}  earned ${r.earned.toExponential(1)}`); });
  console.log(`\nHours to the end without one buzzword: ${words.map((j, i) => `${j.ban} ${results[jobs.length + bans.length + i].ended?.toFixed(1) ?? 'never'}`).join(', ')}`);

  const of = name => results.filter((_, i) => jobs[i]?.name === name);
  if (hours >= 10) check(jobs.every((_, i) => results[i].ended), 'A player did not get to the end');
  check(jobs.every((_, i) => results[i].longest < 180), 'Somebody waited over three minutes for something to buy');
  check(of('Plans posts, shops well').every(r => r.firstRun[0] < 150 && r.firstRun[4] < 1800), 'The start is too slow');
  const need = ['racks', 'power', 'ideas', 'train', 'clock'];
  check(need.every(n => results[jobs.length + bans.findIndex(b => b.ban === n)].top < 6), 'One of the main things to balance can be left out');
}
if (worker) worker(run);
else await report();
