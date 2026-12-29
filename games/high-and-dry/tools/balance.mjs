// Plays High and Dry with simulated players, and checks the rules and saves.
// Usage: node games/high-and-dry/tools/balance.mjs [hours of play, 24 by default] [part of a player's name, to try only those]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/random.js', '../text.js', '../sim.js');
const { Sim, KINDS, KIND_IDS, WONDERS, GIFTS, SEAS, LAST, DIVE_FROM, RINGS, NEAR, PLACES, CARVINGS, GRADES, doubled, dice } = R;
const DT = 0.25;

// hand: chance of a perfect heave, or 0 to never heave after the first two minutes. pace: seconds for each heave.
// shop: 'smart' buys what helps most for its price, 'cheap' always the cheapest, 'top' the dearest it can afford.
// cards: 'best', 'random', or one kind that is always taken when offered. ban: a kind, wonder or gift never taken.
class Player {
  constructor({ seed = 1, hand = 0.6, pace = 2.2, shop = 'smart', cards = 'best', ban = '', mantas = true, first = DIVE_FROM }) {
    this.sim = new Sim();
    this.sim.chance = dice(seed).fraction;
    this.sim.surface('dawn');
    Object.assign(this, { hand, pace, shop, cards, ban, mantas, first, nextHeave: 0, nextLook: 0, was: 0, better: 0, bought: 0, longest: 0, slowest: 0, times: {}, log: [], picks: {} });
  }
  play(hours) {
    const { sim } = this;
    while (sim.stats.time < hours * 3600 && !sim.ended) {
      if ((this.nextHeave -= DT) <= 0 && (this.hand || sim.age < 120)) {
        this.nextHeave = this.pace;
        const x = sim.chance();
        sim.heave(x < (this.hand || 0.5) ? 'perfect' : x < 0.95 ? 'good' : 'weak');
      }
      sim.step(DT);
      sim.events.length = 0;
      if (sim.level > this.was) {
        for (let n = this.was + 1; n <= sim.level; n++) this.times[n] ??= sim.stats.time;
        if (sim.level < LAST) this.slowest = Math.max(this.slowest, sim.stats.time - this.better);
        this.better = sim.stats.time;
        this.was = sim.level;
      }
      if ((this.nextLook -= DT) > 0) continue;
      this.nextLook = 2;
      if (this.mantas) sim.call();
      this.choose();
      this.shopping();
      this.maybeDive();
      check(sim.gold >= 0 && Number.isFinite(sim.gold) && Number.isFinite(sim.lift), 'Numbers broke');
    }
  }
  choose() {
    const { sim, ban, cards } = this;
    for (let offer; (offer = sim.offer); ) {
      let n = sim.best();
      if (cards === 'random') n = Math.floor(sim.chance() * offer.cards.length);
      else if (cards !== 'best') n = Math.max(0, offer.cards.findIndex(c => c.id === cards));
      if (offer.cards[n].id === ban && offer.cards.length > 1) n = (n + 1) % offer.cards.length;
      this.picks[offer.cards[n].id] = (this.picks[offer.cards[n].id] ?? 0) + 1;
      check(sim.choose(n), 'A card could not be taken');
    }
  }
  gainOf(id) {
    const { sim } = this;
    const a = sim.now;
    const b = sim.rates({ levels: { ...sim.levels, [id]: sim.levels[id] + 1 } });
    const more = k => Math.log((b[k] + 0.01) / (a[k] + 0.01));
    return more('gold') + 1.2 * more('lift') + (this.hand ? 0.5 : 0) * more('hand') - 0.8 * more('cheap');
  }
  shopping() {
    const { sim } = this;
    for (let i = 0; i < 200; i++) {
      let list = KIND_IDS.filter(k => k !== this.ban).map(id => ({ id, ...sim.quote('levels', id) })).filter(o => o.n);
      if (this.shop === 'smart') list = list.map(o => ({ ...o, gain: this.gainOf(o.id) })).filter(o => o.gain > 1e-9).sort((a, b) => b.gain / b.cost - a.gain / a.cost);
      else if (this.shop === 'cheap') list.sort((a, b) => a.cost - b.cost);
      else list = list.filter(o => o.cost <= sim.gold).sort((a, b) => b.cost - a.cost);
      if (!list.length || !sim.buy('levels', list[0].id)) break;
      if (sim.stats.time > 60) this.longest = Math.max(this.longest, sim.stats.time - this.bought);
      this.bought = sim.stats.time;
    }
  }
  maybeDive() {
    const { sim } = this;
    if (!sim.gain || sim.level === LAST || this.ban === 'dive') return;
    if (!sim.dives && sim.level < this.first) return;
    // Dive once the goal is met and the next level is far off, or after ten minutes without one.
    const spent = sim.stats.time - this.better;
    const wait = (sim.need - sim.lift) / (sim.now.lift * (this.hand ? 2.5 : 1));
    if (sim.level < sim.goal ? spent < 600 : spent < 45 || wait < 120) return;
    const { goal, level } = sim;
    this.log.push({ level, goal, minutes: Math.round(sim.age / 60), sea: sim.sea, gain: sim.gain });
    const open = Object.keys(SEAS).filter(s => sim.seaOpen(s));
    check(sim.dive(open.find(s => s !== sim.sea && !sim.stars.includes(s)) ?? 'amber'), 'Could not dive');
    this.was = 0;
    this.better = sim.stats.time;
    for (let go = true; go; ) {
      const next = Object.keys(GIFTS).filter(k => k !== this.ban && k !== 'council' && k !== 'watch' && sim.quote('gifts', k).n).sort((a, b) => sim.quote('gifts', a).cost - sim.quote('gifts', b).cost)[0];
      go = !!next && sim.buy('gifts', next);
    }
  }
}

const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
function run(job) {
  const p = new Player(job);
  p.play(job.hours);
  const { times, log, longest, slowest, picks, sim } = p;
  return { times, log, longest, slowest, picks, ended: sim.ended, end: sim.stats.time, level: sim.level, gold: sim.now.gold, dives: sim.dives };
}

function checkRules() {
  check(PLACES.length === LAST && new Set(PLACES).size === LAST, 'Each level needs a name of its own');
  check(CARVINGS.length === RINGS.length, 'Each terrace needs a carving');
  NEAR.forEach((near, i) => near.forEach(j => check(NEAR[j].has(i) && i !== j, `Plots ${i} and ${j} are not both neighbours`)));
  for (const k of KIND_IDS) check(KINDS[k].likes.every(x => KINDS[x] && x !== k), `${k} likes something odd`);
  // Heaving: a press let go on the mark is perfect, and one held on to is weak.
  const s = new Sim();
  s.press();
  while (s.breath < s.mark) s.step(0.01);
  check(s.release() === 'perfect' && s.swell === 1, 'On the mark is not perfect');
  check(!s.press(), 'There is no rest between heaves');
  s.step(1);
  s.press();
  for (let i = 0; i < 300; i++) s.step(0.01);
  check(s.breath === null && s.swell === 0, 'Holding on too long is not weak');
  // Many small steps and few large ones come to the same.
  const [a, b] = [1, 100].map(parts => {
    const x = new Sim();
    x.seed = 5;
    x.level = 4;
    while (x.offer) x.choose(0);
    for (let i = 0; i < parts; i++) x.step(2 / parts);
    return x.gold;
  });
  check(Math.abs(a / b - 1) < 1e-9, 'Income depends on the frame rate');
  // The numbers on the cards are what happens, a reload changes no card, and nothing is offered twice at once.
  for (let seed = 0; seed < 300; seed++) {
    const x = new Sim();
    const chance = dice(seed);
    x.seed = seed;
    x.level = chance.upTo(LAST + 1);
    while (x.offer) {
      const { type, cards } = x.offer;
      check(new Set(cards.map(c => c.id)).size === cards.length && cards.length, 'Cards repeat or are missing');
      check(JSON.stringify(new Sim(JSON.parse(JSON.stringify(x.save()))).offer) === JSON.stringify(x.offer), 'A reload changes the cards');
      const n = chance.upTo(cards.length);
      const then = x.with(cards[n], type);
      x.choose(n);
      check(Math.abs(then.gold - x.now.gold) < 1e-9 * (1 + then.gold), 'A card lies about gold');
    }
    check(x.plots.length === x.level && x.now.gold > 0 === x.level > 0, 'A city makes nothing');
    if (x.level && !x.now.lift && x.level < LAST) {
      x.level++;
      check(x.offer.type === 'wonder' || x.offer.cards.some(c => c.id === 'belfry'), 'A city without belfries is not offered one');
    }
  }
  // Time away, with and without a council.
  const away = new Sim();
  away.level = 12;
  away.catchUp(9 * 3600);
  check(away.plots.length === 0, 'Somebody chose while nobody was there');
  while (away.offer) away.choose(away.best());
  const { gold } = away.now;
  const got = away.catchUp(1e9);
  check(got.time === 8 * 3600 && got.gold >= gold * 4 * 3600 * 0.99, 'Time away pays wrongly');
  check(away.catchUp(-50).gold === 0 && away.catchUp(NaN || 0).gold === 0, 'Going back in time pays');
}

function checkSaves() {
  const p = new Player({ seed: 3 });
  p.play(1.2);
  const good = JSON.stringify(p.sim.save());
  check(JSON.stringify(new Sim(JSON.parse(good)).save()) === good, 'A save does not survive');
  const odd = [null, -1, 1e999, NaN, 'x', {}, [], true, 1e300, 0.5, '__proto__', undefined];
  let tried = 0;
  const damage = path => {
    const target = () => {
      const d = JSON.parse(good);
      return [d, path.slice(0, -1).reduce((o, k) => o[k], d), path.at(-1)];
    };
    const [, holder, key] = target();
    for (const v of odd) {
      const [d, o, k] = target();
      o[k] = v;
      if (path[0] === 'version') continue;
      const s = new Sim(d);
      s.step(1);
      s.catchUp(100);
      while (s.offer) s.choose(0);
      const text = JSON.stringify(s.save());
      check(Number.isFinite(s.gold) && Number.isFinite(s.lift) && JSON.stringify(new Sim(JSON.parse(text)).save()) === text, `Damage to ${path.join('.')} gets through`);
      tried++;
    }
    if (holder[key] && typeof holder[key] === 'object') for (const k of Object.keys(holder[key]).slice(0, 12)) damage([...path, k]);
  };
  for (const k of Object.keys(JSON.parse(good))) damage([k]);
  for (const bad of [null, 5, 'x', [], {}, { version: 99 }]) {
    let threw = false;
    try {
      new Sim(bad || { version: 0 });
    } catch {
      threw = true;
    }
    check(threw, 'Took something that is not a save');
  }
  return tried;
}

if (worker) worker(run);
else {
  checkRules();
  const tried = checkSaves();
  const hours = Number(process.argv[2]) || 24;
  const PLAYERS = {
    'Heaves well, shops well': {},
    'Heaves now and then': { hand: 0.4, pace: 8 },
    'Misses half': { hand: 0.45, pace: 3 },
    'Never heaves after 2 min': { hand: 0, mantas: false },
    'Always buys the cheapest': { shop: 'cheap' },
    'Always buys the dearest': { shop: 'top' },
    'Takes any card': { cards: 'random' },
    'Homes whenever offered': { cards: 'home' },
    'Dives first at level 26': { first: 26 },
    'Never dives': { ban: 'dive' },
    ...Object.fromEntries([...KIND_IDS.filter(k => k !== 'home' && k !== 'belfry'), ...Object.keys(WONDERS), ...Object.keys(GIFTS)].map(k => [`Without ${k}`, { ban: k }])),
  };
  const names = Object.keys(PLAYERS).filter(name => name.includes(process.argv[3] ?? ''));
  const SEEDS = [1, 2, 3];
  const jobs = names.flatMap(name => SEEDS.map(seed => ({ ...PLAYERS[name], seed, hours })));
  const results = await spread(import.meta.url, jobs);
  const min = s => (s === undefined ? '-' : (s / 60).toFixed(s < 600 ? 1 : 0));
  console.log('player'.padEnd(27), 'minutes to level 1, 5, 12, 20, 29, 39 | dives | end (h) | longest wait to buy, to level (min)');
  names.forEach((name, i) => {
    const r = results.slice(i * SEEDS.length, (i + 1) * SEEDS.length);
    const at = n => min(r.every(x => x.times[n]) ? mean(r.map(x => x.times[n])) : undefined);
    const ends = r.filter(x => x.ended).map(x => x.end / 3600);
    console.log(name.padEnd(27), [1, 5, 12, 20, 29, 39].map(n => at(n).padStart(5)).join(''), '|', mean(r.map(x => x.dives)).toFixed(1).padStart(4), '|', (ends.length === r.length ? mean(ends).toFixed(1) : `stuck at ${r.map(x => x.level)}`).padStart(5), '|', min(Math.max(...r.map(x => x.longest))), min(Math.max(...r.map(x => x.slowest))));
    // No dead ends: everybody who dives gets there, whatever they leave out.
    if (hours >= 24 && name !== 'Never dives') check(ends.length === r.length, `${name}: no ending in ${hours} hours`);
  });
  const [r] = results;
  console.log('\nOne game:', r.log.slice(0, 14).map(l => `${l.sea} to ${l.level} in ${l.minutes} min for ${l.gain}`).join('; '), '\nCards taken:', JSON.stringify(r.picks), '\nLevels (min):', Object.entries(r.times).filter(([n]) => n <= 20).map(([n, t]) => `${n}:${min(t)}`).join(' '));
  console.log(`Rules hold. ${tried} damaged saves handled.`);
}
