// Checks Little Faith: every card does what it says, saves survive, and simulated players go on whole journeys.
// Usage, from the repo root: node games/little-faith/tools/balance.mjs [journeys per god, 60]
// Add "cards" for what every card is worth, which takes longer.
import { check, loadRules, mean, same, spread, worker } from '../../../shared/tools/rules.mjs';
const { CARDS, GODS, RIVALS, OFFERINGS, GIFTS, RANKS, PLACES, Contest, Run, Book, SPOTS, DAYS, STAGES, cardOf, costOf, textOf, dice, gilded } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../cards.js', '../sim.js');
const copy = v => JSON.parse(JSON.stringify(v));

// ---- a player who looks one card ahead ----
function twin(c) {
  const s = c.s, t = { ...s, habits: { ...s.habits }, once: { ...s.once }, deck: [...s.deck], hand: [...s.hand], used: [...s.used], lost: [...s.lost], people: s.people.map(p => ({ ...p })), doors: [...s.doors], wet: [...s.wet], acts: s.acts, n: s.n + 977 };
  const k = new Contest(t);
  k.quiet = true;
  return k;
}
const HABIT = { saint: 2, hinge: 1.5, mat: 1.5, drain: 2, pigeons: 1, butter: 1.5, leftovers: 1.5, finders: 1.5, coats: 1, nag: 1.5, between: 2.5 };
function worth(c) {
  const s = c.s, left = DAYS - s.day, god = GODS[s.god], cards = s.hand.reduce((a, id) => a + (id === 'earworm' ? 0 : id === 'crumb' ? 0.9 : 0.25 + Math.min(0.6, 0.3 * s.prayers)), 0);
  let v = Math.min(5, s.prayers) * 0.5 + cards;
  for (const k in s.habits) v += (HABIT[k] ?? 0) * s.habits[k] * left;
  const way = god.far(c);
  // The rival's evening, without the next morning.
  const day = s.day;
  s.day = DAYS;
  c.dusk();
  s.day = day;
  if (s.over === 'won' && s.how !== 'count') return 1000;
  if (s.over === 'lost' && s.how !== 'count') return -1000;
  const lead = c.score() - c.rivals();
  if (!left) return lead * 30 + (lead >= 0 ? 500 : 0) + v * 0.01;
  for (const p of s.people) v += (p.b > 0 ? 2 : p.b < 0 ? -2 : 0) + p.b * 0.9 + Math.min(3, p.c) * 0.4 - p.k * 0.4 + (p.b <= 0 ? Math.min(3, p.d) * 0.5 : p.d * 0.1);
  v += s.doors.filter(Boolean).length * 0.8 + s.wet.reduce((a, w) => a + Math.min(w, left), 0) * 0.8;
  return v + (way / god.goal) ** 2 * (s.god === 'mumm' ? 2 : 10);
}
export function playDay(c, skill, chance) {
  for (let guard = 0; guard < 60 && !c.s.over; guard++) {
    let best = worth(twin(c)) + 0.05, act = null;
    const seen = new Set();
    for (let h = 0; h < c.s.hand.length; h++) {
      if (!c.playable(h) || seen.has(c.s.hand[h])) continue;
      seen.add(c.s.hand[h]);
      const aim = cardOf(c.s.hand[h]).aim, spots = aim ? c.targets(h) : [0];
      for (const i of spots) for (let j = aim === 'two' ? i + 1 : 0; j < (aim === 'two' ? SPOTS : 1); j++) {
        const t = twin(c);
        t.play(h, i, j);
        const v = worth(t) + (skill ? chance.fraction() * skill : 0);
        if (v > best) { best = v; act = [h, i, j]; }
      }
    }
    if (!act) break;
    c.play(...act);
  }
  if (!c.s.over) c.dusk();
}
// draft: 'own' likes its own domain, 'any' takes at random, 'none' takes nothing
export function journey({ god, rank, seed, skill = 1.5, draft = 'own' }) {
  const run = Run.start(god, rank, seed), chance = dice(seed + 77), log = [];
  for (let guard = 0; guard < 200 && run.s.phase !== 'end'; guard++) {
    const s = run.s;
    if (s.phase === 'road') run.go(chance.upTo(s.roads.length));
    else if (s.phase === 'contest') {
      const c = run.contest;
      c.quiet = true;
      let days = 0;
      while (!c.s.over) { playDay(c, skill, chance); days++; }
      log.push({ stage: s.stage, rival: s.road.rival, won: c.s.over === 'won', how: c.s.how, days, deck: [...s.deck], offerings: [...s.offerings], lead: c.score() - c.rivals() });
      run.leave();
    } else if (s.phase === 'draft') {
      let i = draft === 'none' ? -1 : chance.upTo(s.picks.length);
      if (draft === 'own') { const at = s.picks.findIndex(id => cardOf(id).of === GODS[god].domain); if (at >= 0) i = at; }
      run.take(i);
    } else if (s.phase === 'gift') {
      if (s.gift === 'offering') run.receive(chance.upTo(s.choices.length));
      else {
        const list = s.deck.map((id, i) => i).filter(i => run.canPick(i) && (s.gift === 'drop' ? cardOf(s.deck[i]).of === 'any' && cardOf(s.deck[i]).start : s.gift === 'copy' ? !cardOf(s.deck[i]).start || GODS[god].deck.indexOf(s.deck[i]) > 5 : true));
        run.receive(list.length ? chance.pick(list) : -1);
      }
    }
  }
  check(run.s.phase === 'end', `${god}: a journey never ends`);
  return { god, rank, draft, won: run.s.over === 'won', stage: run.s.stage, log };
}
const play = job => Array.from({ length: job.many }, (_, i) => journey({ ...job, seed: job.seed + i }));

// ---- the rules, one by one ----
const blank = (god = 'hesper', change = {}) => {
  const c = Contest.start({ rival: 'flitter', god, deck: ['sign'], seed: 5 });
  Object.assign(c.s, { people: Array.from({ length: SPOTS }, (_, i) => ({ id: i, b: 0, c: 0, k: 0, d: 0 })), hand: [], deck: [], used: [], acts: [], prayers: 9 }, change);
  return c;
};
const beliefs = c => c.s.people.map(p => p.b).join('');
function rules() {
  for (const [id, d] of Object.entries(CARDS)) for (const kind of d.made ? [id] : [id, `${id}+`]) {
    check(!textOf(kind).includes('#') && textOf(kind).length < 150, `${kind}: its text is not right`);
    check(Number.isInteger(costOf(kind)), `${kind}: no cost`);
    if (!d.made) check(textOf(id) !== textOf(`${id}+`) || costOf(id) !== costOf(`${id}+`), `${id}: gilding changes nothing`);
    check(!/\b1 (cards|Doors|Crumbs|Puddles|prayers|people|times)\b/.test(textOf(kind)), `${kind}: "${textOf(kind)}"`);
    // It can be played in a busy street, by every god, and does something.
    for (const god in GODS) {
      const c = blank(god, { hand: [kind, 'sign', 'charm'], deck: ['sign', 'sign', 'charm', 'sign', 'sign'], lost: ['sign'], doors: [0, 1, 0, 1, 0, 0, 0, 0, 0], wet: [0, 2, 0, 1, 0, 0, 0, 0, 0] });
      c.s.people.forEach((p, i) => { p.b = [1, 1, 0, -2, -1, 0, 0, 2, 0][i]; });
      const before = JSON.stringify(c.s), i = d.aim ? c.targets(0)[0] : 0;
      check(c.play(0, i, d.aim === 'two' ? (i + 4) % SPOTS : undefined), `${kind}: cannot be played`);
      check(JSON.stringify(c.s) !== before && c.events.length > 1, `${kind}: does nothing`);
      for (const p of c.s.people) check(Math.abs(p.b) <= 3 && p.c >= 0 && p.k >= 0 && p.d >= 0, `${kind}: impossible person`);
      check(new Set(c.s.people.map(p => p.id)).size === SPOTS, `${kind}: lost a person`);
    }
  }
  let c = blank('hesper', { hand: ['sign'] }); c.play(0, 4); check(beliefs(c) === '000020000' && c.s.prayers === 8, 'Small Sign');
  c = blank('hesper', { hand: ['sign'] }); c.s.people[4].d = 1; c.s.people[4].k = 1; c.play(0, 4); check(c.s.people[4].b === 3 && !c.s.people[4].d && !c.s.people[4].k, 'Doubt and Stubborn');
  c = blank('hesper', { hand: ['sign'], doors: [1, 0, 0, 0, 1, 0, 0, 0, 1] }); c.play(0, 4); check(beliefs(c) === '100020001', 'Doors');
  c = blank('hesper', { hand: ['sign'], doors: [1, 0, 0, 0, 1, 0, 0, 0, 1] }); c.play(0, 3); check(beliefs(c) === '000200000', 'Doors, away from one');
  c = blank('hesper', { wet: [2, 0, 0, 0, 0, 0, 0, 0, 0] }); c.dusk(); check(c.s.people[0].b === 1 && c.s.wet[0] === 1, 'Puddles');
  c = blank('hesper', { acts: [{ do: 'sway', at: 2, n: 3 }, { do: 'sly', at: 3, n: 2 }] }); c.s.people[2].c = 2; c.s.people[3].c = 2; c.dusk(); check(c.s.people[2].b === -1 && c.s.people[3].b === -2 && c.s.people[3].c === 2, 'Charms and Sly');
  c = blank('hesper', { hand: ['crumb', 'sign'], deck: Array(9).fill('sign') }); c.dusk(); check(c.s.hand.includes('crumb') && c.s.used.length === 1, 'Crumbs overnight');
  c = blank('hesper', { hand: ['after'] }); c.s.people[0].b = -1; c.play(0, 0, 8); check(beliefs(c) === '100000000', 'After You');
  c = blank('hesper', { day: 5 }); c.s.people[0].b = 1; c.s.people[1].b = -1; c.dusk(); check(c.s.over === 'won' && c.s.how === 'count', 'A tie should be won');
  c = blank('hesper', { day: 5 }); c.s.people[1].b = -1; c.dusk(); check(c.s.over === 'lost', 'The count');
  c = blank('nobb', { hand: ['knob'], doors: [1, 1, 1, 1, 1, 1, 1, 0, 0] }); c.play(0, 7); check(c.s.over === 'won' && c.s.how === 'way', 'Eight doors');
  c = blank('tarry', { hand: ['sign'] }); for (const i of [0, 1, 2, 4, 5, 6]) c.s.people[i].b = 1; c.play(0, 3); check(c.s.how === 'way', 'Seven in a row');
  c = blank('odwin', { hand: ['odd'], gone: 13 }); c.play(0, 3); check(c.s.how === 'way', 'Fourteen lost');
  for (const god in GODS) { check(GODS[god].deck.every(id => CARDS[id].start), `${god}: a card that does not start`); for (let seed = 1; seed < 40; seed++) for (const rival in RIVALS) { const k = Contest.start({ rival, god, deck: GODS[god].deck, seed, rank: 5, offerings: Object.keys(OFFERINGS) }); check(!k.s.over && k.s.hand.length >= 5, 'A village that is over at once'); } }
  for (let act = 0; act < 3; act++) { const r = Object.values(RIVALS).filter(r => r.act === act); check(r.filter(r => !r.great).length === 4 && r.filter(r => r.great).length === 2 && PLACES[act].length >= 5, 'Too few rivals or places'); }
}

// ---- saves: whole ones go on the same, damaged ones never break anything ----
function saves() {
  const chance = dice(99);
  let tried = 0, kept = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const run = Run.start(Object.keys(GODS)[seed % 6], seed % 6, seed), lasting = new Book({ villages: 4, seen: ['sign'], run: run.s });
    check(lasting.run && lasting.open('mumm') && !lasting.open('odwin'), 'A book');
    for (let step = 0; step < 60 && run.s.phase !== 'end'; step++) {
      const twice = Run.read(copy(run.s));
      check(twice && same(twice.s, run.s), `A save in ${run.s.phase} is refused or changed`);
      for (const r of [run, twice]) {
        const s = r.s;
        if (s.phase === 'road') r.go(0);
        else if (s.phase === 'draft') r.take(0);
        else if (s.phase === 'gift') r.receive(s.deck.findIndex((_, i) => s.gift === 'offering' ? i === 0 : r.canPick(i)));
        else if (s.c.over) r.leave();
        else { const c = r.contest; for (let h = 0; h < c.s.hand.length; h++) if (c.playable(h)) c.play(h, c.targets(h)[0] ?? 0, SPOTS - 1); c.dusk(); }
      }
      check(same(twice.s, run.s), 'A loaded journey goes on differently');
      if (run.s.phase === 'end') break;
      // Something in it goes wrong.
      for (let k = 0; k < 12; k++) {
        const bad = copy(run.s);
        let at = bad, key = chance.pick(Object.keys(at));
        while (at[key] && typeof at[key] === 'object' && Object.keys(at[key]).length && chance.upTo(3)) { at = at[key]; key = chance.pick(Object.keys(at)); }
        at[key] = chance.pick([null, -1, 1e9, 'x', 'constructor', [], {}, 1.5, NaN, undefined, 'sign', 2]);
        tried++;
        const r = Run.read(copy(bad));
        if (!r) continue;
        kept++;
        for (let n = 0; n < 40 && r.s.phase !== 'end'; n++) {
          const s = r.s;
          if (s.phase === 'road') r.go(0);
          else if (s.phase === 'draft') r.take(-1);
          else if (s.phase === 'gift') r.receive(-1);
          else if (s.c.over) r.leave();
          else { const c = r.contest; c.quiet = true; if (c.playable(0)) c.play(0, c.targets(0)[0] ?? 0, SPOTS - 1); c.dusk(); }
        }
      }
    }
  }
  for (const d of [{}, { wins: 4, ranks: [], seen: 7, run: [] }, { ranks: { nobb: 99 }, villages: -5, seen: ['constructor', 'sign', 'sign'] }]) { const b = new Book(d); check(b.ranks.nobb === 0 && b.villages === 0 && b.seen.length < 2 && !b.run, 'A damaged book'); }
  return `${tried} damaged saves, of which ${kept} could still be played`;
}

if (worker) worker(play);
else {
  const t0 = Date.now(), many = Number(process.argv.find(a => /^\d+$/.test(a)) ?? 60), cards = process.argv.includes('cards');
  rules();
  console.log(`Rules: ${Object.keys(CARDS).length} cards, ${Object.keys(RIVALS).length} rivals, ${Object.keys(OFFERINGS).length} offerings. ${saves()}.`);
  const pc = (a, b) => `${Math.round(100 * a / (b || 1))}%`.padStart(5);
  const jobs = [], ask = (job, n) => { for (let i = 0; i < n; i += 10) jobs.push({ ...job, many: Math.min(10, n - i), seed: 1000 + i }); };
  for (const god in GODS) {
    ask({ god, rank: 0 }, many);
    ask({ god, rank: 5 }, many / 2);
    ask({ god, rank: 0, draft: 'none' }, many / 2);
    ask({ god, rank: 0, skill: 7 }, many / 2);
    if (cards) ask({ god, rank: 2, draft: 'any' }, many * 8);
  }
  const all = (await spread(import.meta.url, jobs)).flatMap((list, i) => list.map(r => ({ ...r, skill: jobs[i].skill })));
  const rate = list => pc(list.filter(r => r.won).length, list.length);
  console.log('\nGod        usual  clumsy  no cards  hardest   villages  by way  days');
  const rates = {};
  for (const god in GODS) {
    const of = all.filter(r => r.god === god), usual = of.filter(r => r.draft === 'own' && !r.rank && !r.skill), log = usual.flatMap(r => r.log);
    rates[god] = usual.filter(r => r.won).length / usual.length;
    const ways = log.filter(l => l.how === 'way').length / log.filter(l => l.won).length;
    console.log(god.padEnd(9), rate(usual), ' ', rate(of.filter(r => r.skill === 7)), '   ', rate(of.filter(r => r.draft === 'none')), '   ', rate(of.filter(r => r.rank === 5)), '     ', pc(log.filter(l => l.won).length, log.length), ' ', pc(ways, 1), ' ', mean(log.map(l => l.days)).toFixed(1));
    if (!process.argv.includes('loose')) {
      check(rates[god] > 0.4 && rates[god] < 0.97, `${god}: a usual player wins ${rates[god]} of journeys`);
      check(ways > 0.04 && ways < 0.75, `${god}: wins ${ways} of villages in the second way`);
    }
  }
  const usual = all.filter(r => r.draft === 'own' && !r.rank && !r.skill).flatMap(r => r.log);
  console.log('\nRival      won  lead'); for (const id in RIVALS) { const l = usual.filter(l => l.rival === id); console.log(id.padEnd(9), pc(l.filter(l => l.won).length, l.length), mean(l.map(l => l.lead)).toFixed(1).padStart(5)); }
  if (cards) {
    // How often a village is won with a card in the deck, against others in the same stage with the same god.
    const logs = all.filter(r => r.draft === 'any').flatMap(r => r.log.map(l => ({ ...l, god: r.god })));
    const base = {}, key = l => `${l.god} ${l.stage}`;
    for (const l of logs) (base[key(l)] ??= []).push(l.lead + (l.won ? 3 : 0) + (l.how === 'way' ? 4 : 0));
    const table = (ids, inside) => ids.map(id => { const w = logs.filter(l => l.stage && inside(l, id)); return [id, w.length ? mean(w.map(l => l.lead + (l.won ? 3 : 0) + (l.how === 'way' ? 4 : 0) - mean(base[key(l)]))) : 0, w.length]; }).sort((a, b) => b[1] - a[1]);
    const show = list => console.log(list.map(([id, v, n]) => `${id} ${v.toFixed(1)} (${n})`).join(', '));
    console.log('\nWorth of a card, 0 is the mean:'); show(table(Object.keys(CARDS).filter(id => !CARDS[id].made), (l, id) => l.deck.some(d => d.replace('+', '') === id)));
    console.log('\nWorth of an offering:'); show(table(Object.keys(OFFERINGS), (l, id) => l.offerings.includes(id)));
  }
  console.log(`\nAll good, in ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
}
