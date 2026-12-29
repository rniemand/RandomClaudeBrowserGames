// Hearsay: villagers, statements, case making and reasoning. No drawing or browser features.

// The rule of every case: a liar's statement is always false, and everyone else's is always true.
// People are numbered by the house they stand at. Even houses are on the Chapel side of the stream and odd ones on the
// Mill side, so next door is two away. A set of people is a bitmask over those numbers.
const CAST = [
  { name: 'Agnes', trade: 'baker' }, { name: 'Bartle', trade: 'miller' }, { name: 'Cissy', trade: 'goose keeper' },
  { name: 'Dorcas', trade: 'bell-ringer' }, { name: 'Enoch', trade: 'gravedigger' }, { name: 'Fenn', trade: 'eel catcher' },
  { name: 'Gwil', trade: 'blacksmith' }, { name: 'Hester', trade: 'candle maker' }, { name: 'Ivo', trade: 'fiddler' },
  { name: 'Jessamy', trade: 'beekeeper' }, { name: 'Kit', trade: 'carter' }, { name: 'Lorna', trade: 'apothecary' },
];
const TRAITS = {
  hat: { has: 'wears a hat', not: 'wears no hat', label: 'hat' },
  specs: { has: 'wears spectacles', not: 'wears no spectacles', label: 'spectacles' },
  scarf: { has: 'wears a scarf', not: 'wears no scarf', label: 'scarf' },
};
const SIDES = ['Chapel side', 'Mill side'];
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five'];
const HONEST = 1, LIAR = -1;

// `liars` is the fewest and most there can be, and the player is told it. `kinds` and `groups` are what statements may
// be made of. `work` is the range the rating must fall in, `deep` the longest chain of supposing allowed.
const ONE = 'lies true some none', MANY = `${ONE} or nor differ`;
const LEVELS = [
  { word: 'Plain', people: 5, liars: [1, 1], kinds: 'lies true', groups: 'hat', work: [3, 9], deep: 0 },
  { word: 'Simple', people: 6, liars: [1, 1], kinds: ONE, groups: 'hat specs', work: [4, 9], deep: 0 },
  { word: 'Gentle', people: 8, liars: [1, 1], kinds: `${ONE} or nor`, groups: 'hat specs scarf', work: [5, 10], deep: 0 },
  { word: 'Easy', people: 8, liars: [1, 1], kinds: `${ONE} or nor`, groups: 'hat specs scarf side near', work: [6, 12], deep: 0 },
  { word: 'Steady', people: 10, liars: [1, 1], kinds: `${ONE} or nor`, groups: 'hat specs scarf side near', work: [7, 14], deep: 0 },
  { word: 'Fair', people: 8, liars: [2, 2], kinds: MANY, groups: 'hat specs scarf', work: [11, 17], deep: 3 },
  { word: 'Tangled', people: 9, liars: [2, 2], kinds: `${MANY} same`, groups: 'hat specs scarf side near', work: [15, 23], deep: 4 },
  { word: 'Tricky', people: 10, liars: [2, 2], kinds: `${MANY} same all count`, groups: 'hat specs scarf side near', work: [18, 28], deep: 4 },
  { word: 'Knotty', people: 9, liars: [3, 3], kinds: `${MANY} same all count`, groups: 'hat specs scarf side near', work: [20, 30], deep: 5 },
  { word: 'Thorny', people: 10, liars: [3, 3], kinds: `${MANY} same all count if`, groups: 'hat specs scarf side near', work: [22, 33], deep: 5 },
  { word: 'Hard', people: 11, liars: [3, 3], kinds: `${MANY} same all count if pair apart more`, groups: 'hat specs scarf side near', work: [25, 36], deep: 5 },
  { word: 'Murky', people: 10, liars: [1, 3], kinds: `${MANY} same all count if pair apart more total`, groups: 'hat specs scarf side near', work: [25, 36], deep: 5 },
  { word: 'Wicked', people: 12, liars: [3, 3], kinds: `${MANY} same all count if pair apart more`, groups: 'hat specs scarf side near', work: [28, 42], deep: 6 },
  { word: 'Fiendish', people: 12, liars: [2, 4], kinds: `${MANY} same all count if pair apart more total`, groups: 'hat specs scarf side near', work: [33, 50], deep: 6 },
];
// A year in the village: four seasons of eight cases. After it, `LATER` goes round and round.
const YEAR = [0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 6, 7, 8, 7, 8, 9, 8, 9, 10, 9, 10, 11, 10, 11, 12, 10, 11, 12, 12, 13];
const LATER = [7, 9, 10, 11, 9, 12, 11, 13];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const TRIES = 3000;

// ---------------------------------------------------------------- chance

// Whole numbers only, so that every browser makes the same case.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const upTo = n => next() % n;
  return { upTo, pick: list => list[upTo(list.length)], shuffle: list => {
    for (let i = list.length - 1; i > 0; i--) { const j = upTo(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  } };
}

// ---------------------------------------------------------------- statements

const size = set => { let n = 0; for (; set; set &= set - 1) n++; return n; };
const members = set => { const out = []; for (let i = 0; set >> i; i++) if (set >> i & 1) out.push(i); return out; };
const everyone = people => (1 << people) - 1;
const sideOf = i => i % 2;
const nextDoor = (people, i) => (i > 1 ? 1 << (i - 2) : 0) | (i + 2 < people ? 1 << (i + 2) : 0);

// A group is { by, at?, not? }: `at` is a side, or the person whose neighbours are meant.
function groupSet({ people, traits }, { by, at, not }) {
  let set = 0;
  if (by === 'near') set = nextDoor(people, at);
  else for (let i = 0; i < people; i++) if (by === 'side' ? sideOf(i) === at : traits[i].includes(by)) set |= 1 << i;
  return not ? everyone(people) & ~set : set;
}
// Whether a statement is true when `liars` is the set of liars. Kinds needing two people use `a` and `b`.
const TRUTH = {
  lies: (s, liars) => (liars >> s.a & 1) === 1,
  true: (s, liars) => (liars >> s.a & 1) === 0,
  or: (s, liars) => ((liars >> s.a | liars >> s.b) & 1) === 1,
  nor: (s, liars) => ((liars >> s.a | liars >> s.b) & 1) === 0,
  differ: (s, liars) => ((liars >> s.a ^ liars >> s.b) & 1) === 1,
  same: (s, liars) => ((liars >> s.a ^ liars >> s.b) & 1) === 0,
  if: (s, liars) => (liars >> s.a & 1) === 0 || (liars >> s.b & 1) === 1,
  some: (s, liars) => (liars & s.set) !== 0,
  none: (s, liars) => (liars & s.set) === 0,
  all: (s, liars) => (liars & ~s.set) === 0,
  count: (s, liars) => size(liars & s.set) === s.n,
  pair: (s, liars) => (liars & liars >> 2) !== 0,
  apart: (s, liars) => (liars & liars >> 2) === 0,
  more: (s, liars) => size(liars & s.set) > size(liars & ~s.set),
  total: (s, liars) => size(liars) === s.n,
};
const nameAt = (c, i) => CAST[c.who[i]].name;
function groupWords(c, speaker, { by, at, not }) {
  if (by === 'near') return `lives next door to ${at === speaker ? 'me' : nameAt(c, at)}`;
  if (by === 'side') return `lives on the ${SIDES[at]}`;
  return TRAITS[by][not ? 'not' : 'has'];
}
function words(c, i) {
  const s = c.says[i];
  const a = s.a === undefined ? '' : nameAt(c, s.a), b = s.b === undefined ? '' : nameAt(c, s.b);
  const group = s.group && groupWords(c, i, s.group);
  const one = c.liars[1] === 1;
  switch (s.kind) {
    case 'lies': return `${a} is lying.`;
    case 'true': return `${a} is telling the truth.`;
    case 'or': return one ? `The liar is ${a} or ${b}.` : `At least one of ${a} and ${b} is lying.`;
    case 'nor': return `${a} and ${b} are both honest.`;
    case 'differ': return `Exactly one of ${a} and ${b} is lying.`;
    case 'same': return `${a} and ${b} are both honest or both lying.`;
    case 'if': return `If ${a} is lying, so is ${b}.`;
    case 'some': return one ? `The liar ${group}.` : `At least one liar ${group}.`;
    case 'none': return one ? `The liar ${group.replace('wears a ', 'wears no ').replace('wears sp', 'wears no sp').replace('lives', 'does not live')}.` : `No liar ${group}.`;
    case 'all': return `Every liar ${group}.`;
    case 'count': return `Exactly ${NUMBERS[s.n]} ${s.n === 1 ? 'liar' : 'liars'} ${s.n === 1 ? group : group.replace('wears', 'wear').replace('lives', 'live')}.`;
    case 'pair': return 'Two liars live next door to each other.';
    case 'apart': return 'No two liars live next door to each other.';
    case 'more': return `More liars live on the ${SIDES[s.group.at]} than on the ${SIDES[1 - s.group.at]}.`;
    case 'total': return `There ${s.n === 1 ? 'is' : 'are'} exactly ${NUMBERS[s.n]} ${s.n === 1 ? 'liar' : 'liars'}.`;
  }
}
// Who a statement is about, to point them out.
function about(c, i) {
  const s = c.says[i];
  if (s.set !== undefined) return s.set;
  return (s.a === undefined ? 0 : 1 << s.a) | (s.b === undefined ? 0 : 1 << s.b);
}

// Every set of liars there could be, before anyone has spoken.
function allSets(people, [least, most]) {
  const out = [];
  for (let set = 0; set <= everyone(people); set++) { const n = size(set); if (n >= least && n <= most) out.push(set); }
  return out;
}
// A speaker's words fit a set of liars if they are true and the speaker is honest, or false and the speaker is not.
const fits = (s, i, liars) => TRUTH[s.kind](s, liars) !== ((liars >> i & 1) === 1);
// What the reasoning below works from.
function open(c) {
  const sets = allSets(c.people, c.liars);
  return { ...c, sets, fit: c.says.map((s, i) => sets.filter(set => fits(s, i, set))) };
}
const answersOf = o => o.sets.filter(set => o.says.every((s, i) => fits(s, i, set)));

// ---------------------------------------------------------------- reasoning

// Solves a case the way a person can, and never by trying everything. `h` and `l` are the sets known to be honest and
// lying. There are two moves:
// 1. Take one person's words with what is known, and see who they settle. RULE stands for the number of liars.
// 2. Suppose somebody is honest or lying, follow it with move 1, and find that somebody's words can no longer fit.
const RULE = -1;
function settle(o, i, h, l) {
  let every = everyone(o.people), any = 0, some = false;
  for (const set of i === RULE ? o.sets : o.fit[i]) if ((set & h) === 0 && (set & l) === l) { every &= set; any |= set; some = true; }
  if (!some) return { clash: true, honest: 0, liars: 0 };
  return { clash: false, honest: everyone(o.people) & ~any & ~h, liars: every & ~l };
}
// Drops every known fact that a conclusion does not need. `newest` lists facts to try dropping first.
function prune(o, i, h, l, still, newest) {
  for (const p of [...newest, ...members(h | l).filter(p => !newest.includes(p))]) {
    const bit = 1 << p;
    if (still(settle(o, i, h & ~bit, l & ~bit))) { h &= ~bit; l &= ~bit; }
  }
  return { h, l };
}
function plainStep(o, i, h, l, found) {
  const holds = r => !r.clash && (r.honest & found.honest) === found.honest && (r.liars & found.liars) === found.liars;
  // Facts concluded here cannot also be reasons, so they were not known before.
  return { i, honest: found.honest, liars: found.liars, need: prune(o, i, h, l, holds, []) };
}
// Follows a supposition. Null if it leads nowhere within `limit` rounds.
function suppose(o, h, l, x, lying, limit) {
  const start = { h: h | (lying ? 0 : 1 << x), l: l | (lying ? 1 << x : 0) };
  const why = new Map(); // person -> { i, lying, round }
  const rounds = [start];
  for (let round = 0; round <= limit; round++) {
    const now = rounds[round];
    const next = { ...now };
    for (let i = RULE; i < o.people; i++) {
      const r = settle(o, i, now.h, now.l);
      if (r.clash) return trace(i, round);
      for (const p of members((r.honest | r.liars) & ~(next.h | next.l))) {
        const liar = (r.liars >> p & 1) === 1;
        why.set(p, { i, lying: liar, round });
        if (liar) next.l |= 1 << p; else next.h |= 1 << p;
      }
    }
    if (next.h === now.h && next.l === now.l) return null;
    rounds.push(next);
  }
  return null;
  function trace(end, last) {
    const newest = [...why.keys()].reverse();
    const chain = [];
    const done = new Set([x]);
    const back = need => {
      for (const p of members(need.h | need.l)) {
        if (done.has(p) || !why.has(p)) continue;
        done.add(p);
        const { i, lying: liar, round } = why.get(p);
        const from = rounds[round];
        back(prune(o, i, from.h, from.l, r => !r.clash && ((liar ? r.liars : r.honest) >> p & 1) === 1, newest.filter(q => ((from.h | from.l) >> q & 1) === 1)));
        const same = chain.find(s => s.i === i && s.round === round);
        if (same) same[liar ? 'liars' : 'honest'] |= 1 << p;
        else chain.push({ i, round, honest: liar ? 0 : 1 << p, liars: liar ? 1 << p : 0 });
      }
    };
    back(prune(o, end, rounds[last].h, rounds[last].l, r => r.clash, newest));
    chain.sort((a, b) => a.round - b.round);
    return { x, lying, chain, end, honest: lying ? 1 << x : 0, liars: lying ? 0 : 1 << x };
  }
}
// The easiest next step from what is known, or null.
function nextStep(o, h, l, deepest = 9) {
  let best = null, cost = Infinity;
  for (let i = RULE; i < o.people; i++) {
    const found = settle(o, i, h, l);
    if (found.clash) return null;
    if (!found.honest && !found.liars) continue;
    // Words are easier to use once it is known whether to believe them.
    const c = i === RULE ? 0.5 : (h | l) >> i & 1 ? 1 : 2;
    if (c < cost) { cost = c; best = [i, found]; }
  }
  if (best) return { ...plainStep(o, best[0], h, l, best[1]), cost };
  for (let x = 0; x < o.people; x++) {
    if ((h | l) >> x & 1) continue;
    for (const lying of [true, false]) {
      const s = suppose(o, h, l, x, lying, deepest);
      if (s && s.chain.length <= deepest && 3 + s.chain.length * 1.5 < cost) { cost = 3 + s.chain.length * 1.5; best = { ...s, cost }; }
    }
  }
  return best;
}
// The whole of the reasoning. `solved` is false if it ran out of steps. `work` rates the case.
function reason(o, deepest = 9) {
  let h = 0, l = 0, work = 0, deep = 0, supposed = 0;
  const steps = [];
  const used = new Set();
  while ((h | l) !== everyone(o.people)) {
    const step = nextStep(o, h, l, deepest);
    if (!step) return { solved: false, steps, work, deep, supposed, used };
    h |= step.honest;
    l |= step.liars;
    work += step.cost;
    used.add(step.i ?? step.end);
    if (step.chain) { supposed++; deep = Math.max(deep, step.chain.length); for (const s of step.chain) used.add(s.i); }
    steps.push(step);
  }
  used.delete(RULE);
  return { solved: true, steps, work, deep, supposed, used, liars: l };
}

const listOf = (names, last = 'and') => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`);
const owner = name => `${name}’s`;
// Puts a step into words: a list of short paragraphs.
function explain(c, step) {
  const people = (set, last) => listOf(members(set).map(i => nameAt(c, i)), last);
  const are = set => (size(set) === 1 ? 'is' : 'are');
  const verdict = s => [s.liars && `${people(s.liars)} ${are(s.liars)} lying`, s.honest && `${people(s.honest)} ${are(s.honest)} honest`].filter(Boolean).join(', and ');
  const quote = i => `${nameAt(c, i)} says “${words(c, i)}”`;
  const most = c.liars[1];
  if (step.chain) {
    const lines = [`Suppose ${nameAt(c, step.x)} is ${step.lying ? 'lying' : 'honest'}.`];
    for (const s of step.chain) lines.push(s.i === RULE ? `Then, going by the number of liars, ${verdict(s)}.` : `${quote(s.i)} So ${verdict(s)}.`);
    lines.push(step.end === RULE ? 'But then the number of liars is wrong.' : `But ${quote(step.end)} That no longer fits, whether ${nameAt(c, step.end)} is honest or lying.`);
    lines.push(`So the supposition is wrong, and ${verdict(step)}.`);
    return lines;
  }
  const { i, need } = step;
  const known = [need.l && `${people(need.l)} ${are(need.l)} lying`, need.h && `${people(need.h)} ${are(need.h)} honest`].filter(Boolean).join(' and ');
  if (i === RULE) return size(need.l) === most
    ? [`${most === 1 ? 'The liar is' : `All ${NUMBERS[most]} liars are`} found: ${people(need.l)}.`, `So ${verdict(step)}.`]
    : [`You already know that ${known}.`, `Going by the number of liars, ${verdict(step)}.`];
  const lines = [quote(i)];
  const self = 1 << i;
  const others = { h: need.h & ~self, l: need.l & ~self };
  const rest = [others.l && `${people(others.l)} ${are(others.l)} lying`, others.h && `${people(others.h)} ${are(others.h)} honest`].filter(Boolean).join(' and ');
  if (need.h & self) lines.push(`${nameAt(c, i)} is honest, so that is true${rest ? `, and you know that ${rest}` : ''}.`);
  else if (need.l & self) lines.push(`${nameAt(c, i)} is lying, so that is false${rest ? `, and you know that ${rest}` : ''}.`);
  else {
    if (rest) lines.push(`You already know that ${rest}.`);
    if (step.honest & self) lines.push(`If ${nameAt(c, i)} were lying, those words would have to be false, and they cannot be.`);
    else if (step.liars & self) lines.push(`If ${nameAt(c, i)} were honest, those words would have to be true, and they cannot be.`);
    const wrong = [step.honest & ~self && `${people(step.honest & ~self, 'or')} were ${size(step.honest & ~self) > 1 && most === 1 ? 'the liar' : 'lying'}`, step.liars & ~self && `${people(step.liars & ~self, 'or')} were honest`].filter(Boolean).join(', or if ');
    if (wrong) lines.push(`If ${wrong}, the words would not fit whether ${nameAt(c, i)} is honest or lying.`);
  }
  lines.push(`So ${verdict(step)}.`);
  return lines;
}

// ---------------------------------------------------------------- making cases

function sayAnything(spec, c, i, { upTo, pick }) {
  const kind = pick(spec.kinds.split(' '));
  const others = c.who.map((_, p) => p).filter(p => p !== i);
  const s = { kind };
  if (['lies', 'true', 'or', 'nor', 'differ', 'same', 'if'].includes(kind)) {
    s.a = pick(others);
    if (!['lies', 'true'].includes(kind)) {
      s.b = pick(others.filter(p => p !== s.a));
      if (kind !== 'if' && s.a > s.b) [s.a, s.b] = [s.b, s.a];
    }
  } else if (['some', 'none', 'all', 'count'].includes(kind)) {
    const by = pick(spec.groups.split(' '));
    s.group = { by };
    if (by === 'side') s.group.at = upTo(2);
    else if (by === 'near') s.group.at = upTo(2) ? i : pick(others);
    // "No liar wears no hat" is needlessly hard to read.
    else if (kind === 'some' && c.liars[1] > 1 && upTo(3) === 0) s.group.not = true;
    if (kind === 'count') s.n = 1 + upTo(Math.max(1, c.liars[1] - 1));
  } else if (kind === 'more') s.group = { by: 'side', at: upTo(2) };
  else if (kind === 'total') s.n = c.liars[0] + upTo(c.liars[1] - c.liars[0] + 1);
  if (s.group) s.set = groupSet(c, s.group);
  return s;
}
// One attempt at a case around a chosen set of liars. Null if it does not come out.
function sketch(spec, chance, sets, must) {
  const { upTo, pick, shuffle } = chance;
  const { people, liars } = spec;
  const who = shuffle(CAST.map((_, i) => i)).slice(0, people);
  const traits = who.map(() => []);
  for (const t of Object.keys(TRAITS)) for (const i of shuffle(who.map((_, i) => i)).slice(0, Math.floor(people / 2) - upTo(2))) traits[i].push(t);
  const c = { people, liars, who, traits, says: [] };
  // The number of liars is chosen first, or the larger numbers would nearly always win.
  const n = liars[0] + upTo(liars[1] - liars[0] + 1);
  const answer = pick(sets.filter(set => size(set) === n));
  const said = new Set(), counts = {};
  let left = sets;
  const cap = Math.max(2, Math.ceil(people / 4));
  for (let i = 0; i < people; i++) {
    let good = null;
    for (let k = 0; k < 60 && !good; k++) {
      const s = sayAnything(spec, c, i, chance);
      if (!fits(s, i, answer) || (counts[s.kind] ?? 0) >= (spec.kinds.split(' ').length < 5 ? people : cap)) continue;
      const key = JSON.stringify(s);
      if (said.has(key)) continue;
      // The words must be news, and must not give their own speaker away as a liar.
      const truths = sets.filter(set => TRUTH[s.kind](s, set)).length;
      if (truths === 0 || truths === sets.length) continue;
      const fit = sets.filter(set => fits(s, i, set));
      if (fit.every(set => set >> i & 1)) continue;
      said.add(key);
      counts[s.kind] = (counts[s.kind] ?? 0) + 1;
      good = s;
    }
    if (!good) return null;
    c.says.push(good);
    left = left.filter(set => fits(good, i, set));
  }
  // Somebody must be called a liar, or nobody is contradicting anybody.
  if (left.length !== 1 || !counts.lies || !must.every(m => counts[m] || c.says.some(s => s.group?.by === m))) return null;
  return { ...c, answer };
}
// Makes one case, pausing now and then so that a page can stay responsive.
function* making(seed, spec, must = []) {
  const chance = dice(seed);
  const sets = allSets(spec.people, spec.liars);
  let spare = null;
  for (let n = 1; n <= TRIES || !spare; n++) {
    const c = sketch(spec, chance, sets, must);
    if (!c) { if (n % 16 === 0) yield n; continue; }
    const { solved, work, deep, supposed } = reason(open(c), spec.deep);
    yield n;
    if (!solved) continue;
    const off = Math.max(spec.work[0] - work, work - spec.work[1], 0);
    if (!spare || off < spare.off) spare = { ...c, work, deep, supposed, off, n };
    if (off === 0) return spare;
  }
  return spare;
}

// ---------------------------------------------------------------- which case

const MAX_CASE = 99999;
const yearOf = n => Math.ceil(n / YEAR.length);
const seasonOf = n => Math.floor(((n - 1) % YEAR.length) / 8);
const levelOf = n => YEAR[n - 1] ?? LATER[(n - YEAR.length - 1) % LATER.length];
// Kinds and groups that a case is the first to allow, and so must have. No more than two at a time.
function firstsOf(n) {
  if (n > YEAR.length) return [];
  const parts = k => [...LEVELS[YEAR[k]].kinds.split(' '), ...LEVELS[YEAR[k]].groups.split(' ')];
  const before = new Set(YEAR.slice(0, n - 1).flatMap((_, k) => parts(k)));
  return parts(n - 1).filter(p => !before.has(p)).slice(0, 2);
}
// `go` counts fresh starts: each gives another case of the same difficulty.
function* makingCase(n, go = 0) {
  const spec = LEVELS[levelOf(n)];
  const { off, n: tried, ...made } = yield* making(hash(`hearsay ${n} ${go}`), spec, firstsOf(n));
  const c = { id: n, go, word: spec.word, ...made };
  // `mark` tells whether a saved game still belongs to this case.
  return { ...c, mark: hash(JSON.stringify([c.who, c.traits, c.says, c.liars])) };
}
function makeCase(n, go) {
  const work = makingCase(n, go);
  for (;;) { const { value, done } = work.next(); if (done) return value; }
}

// ---------------------------------------------------------------- playing

// One case being played. `s` is plain data: `marks` has HONEST, LIAR or 0 for each person, and `pencil` is the same
// while supposing, else null. `hints` and `wrong` count against a clean verdict.
class Game {
  constructor(c, s) {
    this.c = c;
    this.o = open(c);
    this.s = s ?? { mark: c.mark, marks: c.who.map(() => 0), pencil: null, hints: 0, wrong: 0, done: false };
    this.past = [];
  }
  // Null if the data does not belong to this case.
  static load(c, s) {
    const marks = m => Array.isArray(m) && m.length === c.people && m.every(v => v === 0 || v === HONEST || v === LIAR);
    const whole = n => Number.isInteger(n) && n >= 0;
    if (!s || typeof s !== 'object' || s.mark !== c.mark || !marks(s.marks) || !(s.pencil === null || marks(s.pencil))) return null;
    if (!whole(s.hints) || !whole(s.wrong) || typeof s.done !== 'boolean') return null;
    const { mark, hints, wrong, done } = s;
    const game = new Game(c, { mark, marks: [...s.marks], pencil: s.pencil && [...s.pencil], hints, wrong, done });
    if (done && game.named() !== c.answer) return null;
    return game;
  }
  get supposing() { return this.s.pencil !== null; }
  markOf(i) { return this.s.marks[i] || this.s.pencil?.[i] || 0; }
  isPencil(i) { return !this.s.marks[i] && !!this.s.pencil?.[i]; }
  named() { return this.s.marks.reduce((set, m, i) => (m === LIAR ? set | 1 << i : set), 0); }
  keep() { this.past.push({ marks: [...this.s.marks], pencil: this.s.pencil && [...this.s.pencil] }); }
  // Marks one person, in pencil while supposing. Ink cannot be written over in pencil.
  mark(i, value) {
    const on = this.s.pencil ?? this.s.marks;
    if (this.s.done || (this.supposing && this.s.marks[i]) || on[i] === value) return false;
    this.keep();
    on[i] = value;
    return true;
  }
  cycle(i) { return this.mark(i, { 0: HONEST, [HONEST]: LIAR, [LIAR]: 0 }[(this.s.pencil ?? this.s.marks)[i]]); }
  suppose() {
    if (this.s.done || this.supposing) return false;
    this.keep();
    this.s.pencil = this.s.marks.map(() => 0);
    return true;
  }
  // Ends supposing. The pencil marks are rubbed out, or gone over in ink.
  settle(ink) {
    if (!this.supposing) return false;
    this.keep();
    if (ink) this.s.marks = this.s.marks.map((m, i) => m || this.s.pencil[i]);
    this.s.pencil = null;
    return true;
  }
  undo() {
    if (this.s.done || !this.past.length) return false;
    Object.assign(this.s, this.past.pop());
    return true;
  }
  // People whose words cannot fit the marks as they stand.
  clashes() {
    let h = 0, l = 0;
    for (let i = 0; i < this.c.people; i++) { const m = this.markOf(i); if (m === HONEST) h |= 1 << i; if (m === LIAR) l |= 1 << i; }
    return this.c.who.map((_, i) => i).filter(i => (h | l) >> i & 1 && settle(this.o, i, h, l).clash);
  }
  // The next step from the player's own marks: { wrong: person } or { step }. Leaves supposing. `free` hints do not count.
  hint(free = false) {
    if (this.s.done) return null;
    const { answer, people } = this.c;
    const wrong = this.s.marks.findIndex((m, i) => m && (m === LIAR) !== ((answer >> i & 1) === 1));
    let result;
    if (wrong >= 0) result = { wrong };
    else {
      const l = this.named();
      const h = this.s.marks.reduce((set, m, i) => (m === HONEST ? set | 1 << i : set), 0);
      if ((h | l) === everyone(people)) return null;
      const step = nextStep(this.o, h, l);
      if (!step) return null;
      result = { step };
    }
    if (!free) this.s.hints++;
    return result;
  }
  // Does what a hint said.
  take({ wrong, step }) {
    this.keep();
    this.s.pencil = null;
    if (step) for (let i = 0; i < this.c.people; i++) { if (step.honest >> i & 1) this.s.marks[i] = HONEST; if (step.liars >> i & 1) this.s.marks[i] = LIAR; }
    else this.s.marks[wrong] = 0;
  }
  canAccuse() {
    const n = size(this.named());
    return !this.s.done && !this.supposing && n >= this.c.liars[0] && n <= this.c.liars[1];
  }
  // Names everyone marked as a liar. If that is wrong, returns somebody whose words show it, else null.
  accuse() {
    const named = this.named();
    if (named === this.c.answer) {
      this.keep();
      this.s.marks = this.s.marks.map((_, i) => (named >> i & 1 ? LIAR : HONEST));
      this.s.done = true;
      return null;
    }
    this.s.wrong++;
    return this.c.says.findIndex((s, i) => !fits(s, i, named));
  }
}
