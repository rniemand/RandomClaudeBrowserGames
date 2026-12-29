// The rules: making problems, judging answers, choosing how hard, and checking saves. No page or browser features.
// Needs text.js. Every amount is a whole number of tiny parts, so sums are exact: `whole` parts make 1.

const TOP = 8; // The highest level of every kind.
const SHIFT = 6; // Guests in a shift. The last one is extra hungry.
const HUNDREDTHS = 100;
const SLICES = 120; // Halves, thirds, quarters, fifths, sixths, eighths, tenths and twelfths all fit.

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const sum = list => list.reduce((a, b) => a + b, 0);

// An amount as a child would write it: 42, 0.75 or 1 3/4.
function show(value, whole = 1) {
  if (whole !== SLICES) return String(value / whole);
  const n = value % SLICES;
  const ones = Math.floor(value / SLICES);
  if (!n) return String(ones);
  const d = gcd(n, SLICES);
  return `${ones ? `${ones} ` : ''}${n / d}/${SLICES / d}`;
}

// ---------------------------------------------------------------- fussy rules

// `test` says whether one number (or one side of a tray) is allowed.
const RULES = {
  even: { test: v => v % 2 === 0, say: () => 'Only even numbers, please.', why: v => `${v} is odd. I only eat even numbers.` },
  odd: { test: v => v % 2 === 1, say: () => 'Only odd numbers, please.', why: v => `${v} is even. I only eat odd numbers.` },
  table: { test: (v, n) => v % n === 0, say: n => `Only numbers in the ${n} times table, please.`, why: (v, n) => `${v} is not in the ${n} times table.` },
  factor: { test: (v, n) => n % v === 0, say: n => `Only numbers that divide into ${n} with none left over, please.`, why: (v, n) => `${v} does not divide into ${n}. Some would be left over.` },
  bites: { test: () => true, say: n => `Exactly ${n} things on the plate, please.` },
  avoid: { test: (v, n) => v !== n, say: n => `No ${n} rows, and no ${n} in a row. I am scared of ${n}.`, why: v => `Eek, a ${v}! Find another way.` },
  square: { test: () => true, say: () => 'As many rows as there are in each row, please.' },
  evenSides: { test: v => v % 2 === 0, say: () => 'An even number of rows, and an even number in each row, please.', why: v => `${v} is odd. I want both numbers to be even.` },
};
const allowed = (rule, v) => !rule || RULES[rule.type].test(v, rule.n);

// ---------------------------------------------------------------- picking things that add up: add, pizza, juice

// Each level: numbers from `low` to `high` in steps, how many make the answer, how many to choose from, and the most they may add up to.
const ADD = [
  { low: 1, high: 9, count: [2, 2], tiles: 5, most: 15 },
  { low: 3, high: 20, count: [2, 2], tiles: 5, most: 35 },
  { low: 6, high: 50, count: [2, 3], tiles: 6, most: 100 },
  { low: 5, high: 40, count: [2, 3], tiles: 6, most: 100, rules: ['even', 'odd', 'table', 'bites'], tables: [3, 4, 5] },
  { low: 25, high: 250, count: [2, 3], tiles: 6, most: 600 },
  { low: 2, high: 100, count: [2, 3], tiles: 6, most: 250, rules: ['table', 'factor', 'bites'], tables: [6, 7, 8, 9] },
  { low: 120, high: 2500, count: [3, 3], tiles: 6, most: 6000 },
  { low: 12, high: 400, count: [3, 4], tiles: 7, most: 1200, rules: ['even', 'odd', 'table', 'bites'], tables: [6, 7, 8, 9, 11, 12] },
];
const PIZZA = [
  { dens: [2, 4], count: [2, 2], tiles: 5, most: 1 },
  { dens: [2, 4, 8], count: [2, 2], tiles: 5, most: 1 },
  { dens: [3, 6], count: [2, 2], tiles: 5, most: 1 },
  { dens: [2, 3, 6], count: [2, 3], tiles: 6, most: 1 },
  { dens: [2, 5, 10], count: [2, 3], tiles: 6, most: 1 },
  { dens: [2, 3, 4, 6, 12], count: [2, 3], tiles: 6, most: 1 },
  { dens: [2, 4, 8, 3, 6], count: [3, 3], tiles: 6, least: 1, most: 3 },
  { dens: [2, 3, 4, 6, 12], count: [3, 4], tiles: 7, least: 1, most: 3, rules: ['bites'] },
];
// In hundredths.
const JUICE = [
  { low: 10, high: 60, step: 10, count: [2, 2], tiles: 5, most: 100 },
  { low: 10, high: 150, step: 10, count: [2, 2], tiles: 5, most: 200 },
  { low: 20, high: 500, step: 10, count: [2, 3], tiles: 6, most: 1000 },
  { low: 25, high: 250, step: 25, count: [2, 3], tiles: 6, most: 500 },
  { low: 5, high: 100, step: 5, count: [2, 2], tiles: 6, most: 200 },
  { low: 5, high: 250, step: 1, count: [2, 2], tiles: 6, most: 500 },
  { low: 5, high: 400, step: 1, count: [3, 3], tiles: 6, most: 1000 },
  { low: 5, high: 400, step: 1, count: [3, 4], tiles: 7, most: 1000, rules: ['bites'] },
];

function makePick(kind, level, chance) {
  const spec = { add: ADD, pizza: PIZZA, juice: JUICE }[kind][level - 1];
  const whole = { add: 1, pizza: SLICES, juice: HUNDREDTHS }[kind];
  const size = value => ({ value, text: show(value, whole) });
  const cut = (n, d) => ({ value: (n * SLICES) / d, text: `${n}/${d}`, n, d });
  // A bad draw is simply drawn again: a missing number, an answer that is too big, one bag that is enough alone.
  for (;;) {
    const type = spec.rules && chance.pick(spec.rules);
    const count = chance.between(...spec.count);
    const rule = type ? { type, n: type === 'table' ? chance.pick(spec.tables) : type === 'factor' ? chance.pick([24, 30, 36, 40, 48, 60]) : type === 'bites' ? count : 0 } : null;
    const high = rule?.type === 'table' ? Math.min(spec.high, rule.n * 12) : rule?.type === 'factor' ? rule.n : spec.high;
    const step = spec.step ?? 1;
    const draw = () => {
      if (kind !== 'pizza') return size(chance.between(Math.ceil(spec.low / step), Math.floor(high / step)) * step);
      const d = chance.pick(spec.dens);
      return cut(chance.between(1, d - 1), d);
    };
    const drawGood = () => {
      for (;;) {
        const tile = draw();
        if (allowed(rule, tile.value)) return tile;
      }
    };
    const used = Array.from({ length: count }, drawGood);
    const target = sum(used.map(t => t.value));
    if (target > spec.most * (kind === 'pizza' ? SLICES : 1) || target <= (spec.least ?? 0) * SLICES) continue;
    if (kind === 'pizza' && SLICES / gcd(target, SLICES) > 12) continue;
    const others = [];
    // A trap: the same amount in one thing more. Only right for a guest who does not count the things.
    if (type === 'bites') {
      const big = chance.pick(used);
      if (kind === 'pizza') {
        if (big.n < 2) continue;
        const n = chance.between(1, big.n - 1);
        others.push(cut(n, big.d), cut(big.n - n, big.d));
      } else {
        const part = chance.between(1, Math.floor(big.value / step) - 1) * step;
        if (!(part > 0)) continue;
        others.push(size(part), size(big.value - part));
      }
    }
    while (used.length + others.length < spec.tiles) {
      const near = chance.pick(used);
      const close = kind === 'add' && chance.upTo(2) ? size(near.value + chance.pick([-10, -2, -1, 1, 2, 10])) : draw();
      // At least two things a fussy guest would refuse.
      if (rule && type !== 'bites' && others.length < 2 && allowed(rule, close.value)) continue;
      if (close.value > 0) others.push(close);
    }
    const tiles = [...used, ...others];
    if (tiles.some(t => t.value === target || t.value <= 0)) continue;
    // The same pizza piece may come twice. Bags and cups are all different.
    if (tiles.some(t => tiles.filter(other => other.text === t.text).length > (kind === 'pizza' ? 2 : 1))) continue;
    const order = chance.shuffle(tiles.map((_, i) => i));
    const p = { kind, level, type: 'pick', whole, target, rule, tiles: order.map(i => tiles[i]), answer: used.map((_, i) => order.indexOf(i)) };
    p.answer.sort((a, b) => p.tiles[b].value - p.tiles[a].value);
    return p;
  }
}

function pickWords(p) {
  const goal = show(p.target, p.whole);
  const items = p.answer.map(i => p.tiles[i]);
  const last = p.kind === 'add' ? (p.target % 10) : 0;
  p.say = {
    add: `I want exactly ${goal} {food}!`,
    pizza: `I want exactly ${goal} ${p.target > SLICES ? 'pizzas' : p.target === SLICES ? 'whole pizza' : 'of a pizza'}!`,
    juice: `I want exactly ${goal} ${p.target === HUNDREDTHS ? 'jug' : 'jugs'} of juice!`,
  }[p.kind];
  p.task = { add: 'Put bags on the plate.', pizza: 'Put pieces of pizza on the plate.', juice: 'Put cups of juice on the plate.' }[p.kind];
  const den = items.reduce((d, t) => lcm(d, t.d ?? 1), SLICES / gcd(p.target, SLICES));
  const tenths = [...items.map(t => t.value), p.target].every(v => v % 10 === 0);
  const start = {
    add: p.rule && !['bites'].includes(p.rule.type) ? 'First find the bags I will not eat. Leave those out.'
      : p.level <= 2 ? 'Pick one bag. Then work out how many more you need.'
      : `Look at the last digits. Together they must end in ${last}.`,
    pizza: `Think in small pieces of 1/${den}. You need ${(p.target * den) / SLICES} of them.`,
    juice: tenths ? `Think in tenths. ${goal} is ${p.target / 10} tenths.` : `Think in hundredths. ${goal} is ${p.target} hundredths.`,
  }[p.kind];
  p.hints = [
    start,
    `Start with ${items[0].text}. Then you need ${show(p.target - items[0].value, p.whole)} more.`,
    `${items.map(t => t.text).join(' + ')} = ${goal}. Put those on the plate.`,
  ];
  return p;
}

function judgePick(p, picked) {
  const items = picked.map(i => p.tiles[i]);
  if (!items.length) return { empty: true, why: 'The plate is empty. Put something on it first.' };
  const bad = items.find(t => !allowed(p.rule, t.value));
  if (bad) return { why: RULES[p.rule.type].why(bad.text, p.rule.n) };
  const total = sum(items.map(t => t.value));
  const made = items.length > 1 ? `${items.map(t => t.text).join(' + ')} = ${show(total, p.whole)}. ` : `That is ${items[0].text}. `;
  if (total > p.target) return { why: `${made}That is ${show(total - p.target, p.whole)} too ${p.kind === 'add' ? 'many' : 'much'}.` };
  if (total < p.target) return { why: `${made}I need ${show(p.target - total, p.whole)} more.` };
  if (p.rule?.type === 'bites' && items.length !== p.rule.n) return { why: `${show(total, p.whole)} is right! But that is ${items.length} things, and I want ${p.rule.n}.` };
  return { ok: true, sum: `${items.map(t => t.text).join(' + ')} = ${show(total, p.whole)}` };
}

// ---------------------------------------------------------------- trays: rows times columns

const TRAY = [
  { a: [2, 5, 10], b: [2, 5] },
  { a: [2, 3, 4, 5, 10], b: [2, 10] },
  { a: [2, 3, 4, 5, 6], b: [3, 10] },
  { a: [3, 4, 5, 6, 7, 8], b: [3, 10] },
  { a: [6, 7, 8, 9], b: [6, 9] },
  { a: [6, 7, 8, 9, 11, 12], b: [6, 12] },
  { rules: ['avoid', 'square', 'evenSides'] },
  { a: [4, 5, 6, 7, 8, 9], b: [13, 20] },
];
const factorPairs = (target, rows, cols) => {
  const list = [];
  for (let r = 1; r <= rows; r++) if (target % r === 0 && target / r <= cols) list.push([r, target / r]);
  return list;
};

function makeTray(level, chance, fact) {
  const spec = TRAY[level - 1];
  const p = { kind: 'tray', level, type: 'tray', maxRows: 12, maxCols: level === 8 && !fact ? 20 : 12, rule: null, rows: 0 };
  let a;
  let b;
  if (fact) {
    [a, b] = chance.shuffle([...fact]);
    p.rows = a; // Ready-made rows, so that this very fact is needed.
  } else if (spec.rules) {
    const type = chance.pick(spec.rules);
    for (;;) {
      a = chance.between(2, 12);
      b = type === 'square' ? a : chance.between(2, 12);
      p.rule = { type, n: 0 };
      if (type === 'square' && a < 4) continue;
      if (type === 'evenSides' && (a % 2 || b % 2 || a * b < 24)) continue;
      const pairs = factorPairs(a * b, 12, 12);
      if (type === 'avoid') {
        // Scared of a number that would have been an answer.
        const scary = [...new Set(pairs.flat())].filter(v => v > 1 && v !== a && v !== b);
        if (!scary.length) continue;
        p.rule.n = chance.pick(scary);
      }
      break;
    }
  } else {
    a = chance.pick(spec.a);
    b = chance.between(...spec.b);
    if (level < 8 && chance.upTo(2)) [a, b] = [b, a];
    if (level > 1 && chance.fraction() < 0.4) p.rows = a;
  }
  p.answer = [a, b];
  p.target = a * b;
  if (a <= 12 && b <= 12) p.fact = [Math.min(a, b), Math.max(a, b)];
  p.say = `I want exactly ${p.target} {food} on a tray!`;
  p.task = p.rows ? `This tray has ${p.rows} rows. How many go in each row?` : 'Choose the rows, and how many in each.';
  const near = stepDown(b);
  p.hints = [
    `${p.rows ? '' : `Try ${a} rows. `}Count up in ${a}s: ${countUp(a, p.target)}… Stop at ${p.target}.`,
    `${a} rows of ${near} is ${a * near}. You need ${p.target - a * near} more.`,
    `${a} rows of ${b} is ${p.target}. Make that tray.`,
  ];
  return p;
}
const countUp = (a, total) => [a, a * 2, a * 3].filter(v => v < total).join(', ');
// An easier number just below, for "I know 6 × 5, so…".
const stepDown = b => (b > 10 ? 10 : b > 5 ? 5 : b > 2 ? 2 : 1);

function judgeTray(p, [rows, cols]) {
  const bad = [rows, cols].find(v => !allowed(p.rule, v));
  if (bad !== undefined) return { why: RULES[p.rule.type].why(bad, p.rule.n) };
  const total = rows * cols;
  const made = `${rows} ${rows === 1 ? 'row' : 'rows'} of ${cols} is ${total}. `;
  const off = Math.abs(total - p.target);
  // Only when it helps: a gap of whole rows is easy to see on the tray.
  const lines = !p.rows && off % cols === 0 ? ` That is ${off / cols} ${off === cols ? 'row' : 'rows'}.` : '';
  if (total > p.target) return { why: `${made}That is ${off} too many.${lines}` };
  if (total < p.target) return { why: `${made}I need ${off} more.${lines}` };
  if (p.rule?.type === 'square' && rows !== cols) return { why: `${made}Good sum! But I want as many rows as there are in each row.` };
  return { ok: true, sum: `${rows} × ${cols} = ${total}` };
}

// ---------------------------------------------------------------- typed answers, all in hundredths: room, share, soup

const typed = (kind, level, rest) => ({ kind, level, type: 'type', whole: HUNDREDTHS, ...rest });
const H = HUNDREDTHS;
const amount = v => show(v, H);

function makeRoom(level, chance) {
  const [full, eaten] = [
    () => { const f = chance.between(10, 20); return [f, chance.between(3, f - 2)]; },
    () => { const f = chance.between(20, 50); return [f, chance.between(5, f - 3)]; },
    () => { const f = chance.between(40, 100); return [f, chance.between(11, f - 5)]; },
    () => { const f = chance.between(10, 20) * 10; return [f, chance.between(15, f - 5)]; },
    () => { const f = chance.between(3, 10) * 100; return [f, chance.between(101, f - 15)]; },
    () => { const f = chance.between(200, 999); return [f, chance.between(101, f - 15)]; },
    () => { const f = chance.between(1000, 9999); return [f, chance.between(505, f - 25)]; },
    () => { const f = chance.between(3, 20); return [f, chance.between(101, f * 100 - 20) / 100]; },
  ][level - 1]().map(v => Math.round(v * H));
  const left = full - eaten;
  // The next round number on the way up, the biggest that fits.
  const steps = [100000, 10000, 1000, 100, 10];
  const between = v => v > eaten && v < full;
  const stop = steps.map(s => Math.ceil(eaten / s) * s).find(between) ?? steps.map(s => Math.floor(full / s) * s).find(between);
  const unit = [100000, 10000, 1000, 100, 10, 1].find(u => eaten % u === 0 && full % u === 0);
  const hints = stop
    ? [`Count up from ${amount(eaten)}. First jump to ${amount(stop)}. How big is that jump?`, `${amount(eaten)} to ${amount(stop)} is ${amount(stop - eaten)}. ${amount(stop)} to ${amount(full)} is ${amount(full - stop)}.`]
    : [`Count up in ${unit === H ? 'one' : amount(unit)}s from ${amount(eaten)} to ${amount(full)}.`, `Start like this: ${[1, 2, 3].map(i => eaten + i * unit).filter(v => v <= full).map(amount).join(', ')}… Each step is ${amount(unit)}. How many steps to ${amount(full)}?`];
  const drink = level === 8;
  return typed('room', level, {
    full, eaten, answer: left,
    say: drink ? `My tummy holds ${amount(full)} jugs. I have had ${amount(eaten)}. How much more can I drink?` : `My tummy holds ${amount(full)} {food}. I have had ${amount(eaten)}. How many more can I eat?`,
    task: `${amount(eaten)} + ? = ${amount(full)}`,
    hints: [...hints, `${stop ? `${amount(stop - eaten)} + ${amount(full - stop)} = ${amount(left)}. ` : ''}${amount(full)} − ${amount(eaten)} = ${amount(left)}. The answer is ${amount(left)}.`],
  });
}

const SHARE = [
  { a: [2, 5, 10], b: [2, 5] },
  { a: [2, 3, 4, 5, 10], b: [2, 10] },
  { a: [2, 3, 4, 5, 6], b: [3, 10] },
  { a: [3, 4, 6, 7, 8, 9], b: [3, 10] },
  { a: [6, 7, 8, 9, 11, 12], b: [6, 12] },
  { a: [3, 4, 5, 6, 7, 8, 9], b: [12, 40] },
];
function makeShare(level, chance, fact) {
  if (level === 8 && !fact) {
    const d = chance.pick([3, 4, 5, 6, 8, 10]);
    const n = chance.pick([2, 3, 4, 5, 7, 9].filter(v => v < d && gcd(v, d) === 1));
    const pile = chance.between(3, 12);
    return typed('share', level, {
      part: [n, d], total: d * pile, answer: n * pile * H,
      say: `There are ${d * pile} {food}. I want ${n}/${d} of them. How many is that?`,
      task: `${n}/${d} of ${d * pile} = ?`,
      hints: [`First share ${d * pile} into ${d} piles, all the same.`, `Each pile has ${pile}. You need ${n} piles.`, `${n} × ${pile} = ${n * pile}. The answer is ${n * pile}.`],
    });
  }
  if (level === 7 && !fact) {
    const a = chance.between(3, 12);
    const each = chance.between(3, 12);
    const left = chance.between(1, a - 1);
    const total = a * each + left;
    return typed('share', level, {
      plates: a, total, over: true, answer: left * H,
      say: `${a} of us share ${total} {food} equally. How many are left over?`,
      task: `${total} ÷ ${a}, with how many left over?`,
      hints: [`Count up in ${a}s. Stop just before you go past ${total}.`, `${a} × ${each} = ${a * each}. The next one, ${a * (each + 1)}, is too many.`, `${total} − ${a * each} = ${left}. The answer is ${left}.`],
    });
  }
  const spec = SHARE[level - 1];
  let [a, b] = fact ? chance.shuffle([...fact]) : [chance.pick(spec.a), chance.between(...spec.b)];
  const total = a * b;
  const near = b > 10 ? Math.floor((b - 1) / 10) * 10 : stepDown(b);
  return typed('share', level, {
    plates: a, total, answer: b * H, fact: a <= 12 && b <= 12 ? [Math.min(a, b), Math.max(a, b)] : undefined,
    say: `${a} of us share ${total} {food} equally. How many each?`,
    task: `${total} ÷ ${a} = ?`,
    hints: [`${a} times what makes ${total}? Count up in ${a}s: ${countUp(a, total)}…`, `${a} × ${near} = ${a * near}. That leaves ${total - a * near} still to share.`, `${a} × ${b} = ${total}. The answer is ${b}.`],
  });
}

const scoops = (n, size) => `${n} ${n === 1 ? 'scoop' : 'scoops'} of ${amount(size)}`;
function makeSoup(level, chance) {
  const n = (low, high) => chance.between(low, high);
  if (level === 5 || level === 8) {
    const size = level === 5 ? chance.pick([10, 100]) * H : chance.pick([10, 1]);
    const count = n(12, 99);
    const total = count * size;
    const ten = Math.floor(count / 10) * 10;
    return typed('soup', level, {
      size, total, answer: count * H,
      say: `I want ${amount(total)} ${level === 5 ? 'beans' : 'jugs of soup'}. One scoop holds ${amount(size)}. How many scoops?`,
      task: `How many scoops of ${amount(size)} make ${amount(total)}?`,
      hints: [`10 scoops of ${amount(size)} make ${amount(size * 10)}.`, `${ten} scoops make ${amount(ten * size)}. ${count > ten ? `Then you need ${amount(total - ten * size)} more.` : ''}`.trim(), `${count} scoops of ${amount(size)} make ${amount(total)}. The answer is ${count}.`],
    });
  }
  let parts;
  do {
    parts = [
      () => [[n(2, 9), 1000], [n(1, 9), 100]],
      () => [[n(1, 9), 10000], [n(0, 9), 1000], [n(0, 9), 100]],
      () => [[n(1, 8), 10000], [n(11, 19), 1000], [n(0, 9), 100]],
      () => [[n(1, 8), 100000], [n(0, 12), 10000], [n(0, 9), 1000], [n(0, 9), 100]],
      null,
      () => [[n(1, 9), 100], [n(1, 19), 10]],
      () => [[n(1, 9), 100], [n(0, 9), 10], [n(1, 19), 1]],
    ][level - 1]().filter(([count]) => count);
  } while (parts.length < 2);
  const totals = parts.map(([count, size]) => count * size);
  const total = sum(totals);
  const [first, ...rest] = parts;
  const list = `${parts.slice(0, -1).map(x => scoops(...x)).join(', ')} and ${scoops(...parts.at(-1))}`;
  const beans = level <= 4;
  return typed('soup', level, {
    parts, answer: total,
    say: `Put ${list} in my pot!`,
    task: beans ? 'How many beans go in the pot?' : 'How many jugs of soup go in the pot?',
    hints: [
      `Do one size at a time. ${scoops(...first)} ${first[0] === 1 ? 'is' : 'are'} ${amount(totals[0])}.`,
      `${rest.map((x, i) => `${scoops(...x)} ${x[0] === 1 ? 'is' : 'are'} ${amount(totals[i + 1])}`).join('. ')}.`,
      `${totals.map(amount).join(' + ')} = ${amount(total)}. The answer is ${amount(total)}.`,
    ],
  });
}

// What was typed, in hundredths, or null if it is no number. 0.5, .5, 0.50 and 0,5 are all the same.
// In a problem with whole numbers only, a comma can only be a gap between thousands.
function readNumber(text, decimals) {
  const plain = decimals ? text.replace(',', '.') : text.replaceAll(',', '');
  if (!/^\s*(\d+\.?\d*|\.\d+)\s*$/.test(plain)) return null;
  const value = Number(plain) * H;
  return Math.abs(value - Math.round(value)) < 1e-6 ? Math.round(value) : value;
}
const hasDecimals = p => (p.kind === 'room' || p.kind === 'soup') && [p.answer, p.full, p.eaten, p.size, p.total, ...(p.parts ?? []).map(x => x[1])].some(v => v !== undefined && v % H !== 0);

function judgeType(p, text) {
  const v = readNumber(text, hasDecimals(p));
  if (v === null) return { empty: true, why: 'Put in a number first.' };
  if (v === p.answer) {
    const n = amount(v);
    if (p.kind === 'room') return { ok: true, sum: `${amount(p.eaten)} + ${n} = ${amount(p.full)}` };
    if (p.kind === 'share') return { ok: true, sum: p.part ? `${p.part.join('/')} of ${p.total} = ${n}` : p.over ? `${p.plates} × ${Math.floor(p.total / p.plates)} + ${n} = ${p.total}` : `${p.total} ÷ ${p.plates} = ${n}` };
    return { ok: true, sum: p.size ? `${n} × ${amount(p.size)} = ${amount(p.total)}` : `${p.parts.map(([count, size]) => amount(count * size)).join(' + ')} = ${n}` };
  }
  const big = v > p.answer;
  const said = String(v / H);
  const shown = value => String(Math.round(value * 1e6) / 1e6);
  if (p.kind === 'room') return { why: `${amount(p.eaten)} + ${said} = ${shown((p.eaten + v) / H)}. My tummy holds ${amount(p.full)}.` };
  if (p.kind === 'share' && p.part) return { why: `${said} is too ${big ? 'many' : 'few'}. 1/${p.part[1]} of ${p.total} is one pile.` };
  if (p.kind === 'share' && p.over) return { why: v >= p.plates * H ? `If ${said} were left over, we could all have one more.` : `Not ${said}. Find the biggest number in the ${p.plates} times table that fits in ${p.total}.` };
  if (p.kind === 'share') return { why: `${p.plates} × ${said} = ${shown((p.plates * v) / H)}. That is too ${big ? 'many' : 'few'}. There are ${p.total}.` };
  if (p.size) return { why: `${said} scoops of ${amount(p.size)} make ${shown((v * p.size) / H / H)}. That is too ${big ? 'much' : 'little'}.` };
  return { why: `${said} is too ${big ? 'much' : 'little'}. Work out each size of scoop, then add them.` };
}

// ---------------------------------------------------------------- one problem

function makeProblem(kind, level, chance, fact) {
  const p = kind === 'tray' ? makeTray(level, chance, fact)
    : kind === 'share' ? makeShare(level, chance, fact)
    : kind === 'room' ? makeRoom(level, chance)
    : kind === 'soup' ? makeSoup(level, chance)
    : pickWords(makePick(kind, level, chance));
  if (p.rule) p.say += ` ${RULES[p.rule.type].say(p.rule.n)}`;
  return p;
}
// `answer` is a list of tiles, [rows, columns] or the text typed. Gives { ok, sum }, or { why } in the guest's words.
// `empty` means nothing was tried yet.
const judge = (p, answer) => (p.type === 'pick' ? judgePick : p.type === 'tray' ? judgeTray : judgeType)(p, answer);

// ---------------------------------------------------------------- how hard, and what comes back

const START = { gentle: 1, middle: 3, tricky: 5 };
const levelOf = (save, kind) => Math.min(TOP, Math.floor(save.levels[kind]));
const kindsOpen = save => Object.keys(KINDS).filter(k => KINDS[k].from <= save.shifts);
const factKey = ([a, b]) => `${a}x${b}`;

// The problem for a guest. `recent` lists the facts asked lately, which are left alone for now.
function nextProblem(save, kind, stretch, recent, chance) {
  const base = levelOf(save, kind);
  if (stretch) return makeProblem(kind, Math.min(TOP, base + 1), chance);
  const due = kind === 'tray' || kind === 'share' ? Object.keys(save.facts).filter(k => !recent.includes(k)) : [];
  if (due.length && chance.fraction() < 0.7) return { ...makeProblem(kind, base, chance, chance.pick(due).split('x').map(Number)), again: true };
  // Now and then an easier one.
  return makeProblem(kind, chance.fraction() < 0.2 ? Math.max(1, base - 1) : base, chance);
}

// Learns from a guest who has been fed. `slips` counts wrong answers and helps. The extra hungry guest never makes it easier.
function learn(save, p, slips, stretch) {
  const { kind } = p;
  if (slips === 0) {
    save.streaks[kind] = (save.streaks[kind] ?? 0) + 1;
    const gain = p.level < levelOf(save, kind) ? 0.12 : save.streaks[kind] >= 3 ? 0.5 : 0.25;
    save.levels[kind] = Math.min(TOP + 0.9, save.levels[kind] + gain);
  } else {
    save.streaks[kind] = 0;
    if (!stretch) save.levels[kind] = Math.max(1, save.levels[kind] - (slips === 1 ? 0.45 : 0.9));
  }
  if (p.fact) {
    const key = factKey(p.fact);
    if (slips) save.facts[key] = 2;
    else if (p.again && --save.facts[key] <= 0) delete save.facts[key];
  }
}

// ---------------------------------------------------------------- a shift

// Six guests: whoever lives here and is new comes first, then those seen least. A new kind of order always turns up.
function planShift(save, chance) {
  const stop = save.shifts % STOPS.length;
  const seen = g => save.met[g.id] ?? 0;
  const locals = GUESTS.filter(g => g.stop === stop);
  const others = chance.shuffle(GUESTS.filter(g => g.stop !== stop && seen(g))).sort((a, b) => seen(a) - seen(b));
  const who = [...locals, ...others, locals[2], locals[0], locals[1]].slice(0, SHIFT);
  // Newcomers are spread out, so that each is a small event.
  const line = [who[0], who[3], who[1], who[4], who[2], who[5]];
  const open = kindsOpen(save).filter(k => !save.off.includes(k));
  const fresh = open.filter(k => KINDS[k].from === save.shifts);
  const kinds = fresh.length ? [...fresh, ...fresh] : [];
  let bag = [];
  while (kinds.length < SHIFT) {
    if (!bag.length) bag = chance.shuffle([...open]);
    kinds.push(bag.pop());
  }
  // The new kind starts the shift, and the same kind seldom comes twice in a row.
  const rest = chance.shuffle(kinds.slice(1));
  const order = [kinds[0]];
  while (rest.length) {
    const i = rest.findIndex(k => k !== order.at(-1));
    order.push(rest.splice(Math.max(0, i), 1)[0]);
  }
  return { at: 0, power: 0, line: line.map((g, i) => ({ id: g.id, kind: order[i] })) };
}
// Burp power, which is also the coins earned. First go is worth more, but every guest helps.
const burpPower = (slips, stretch) => (slips ? 2 : 3) * (stretch ? 2 : 1);
const coins = save => save.earned - sum(SHOP.filter(s => save.owned.includes(s.id)).map(s => s.cost));

// ---------------------------------------------------------------- saves

const freshSave = () => ({
  version: 1, sound: true, started: false, shifts: 0, fed: 0, earned: 0, best: 0, met: {}, owned: [], off: [], facts: {}, streaks: {},
  levels: Object.fromEntries(Object.keys(KINDS).map(k => [k, 1])), shift: null,
});
const count = v => (Number.isSafeInteger(v) && v > 0 ? Math.min(v, 1e9) : 0);
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

// Takes what can only grow, from a stored save or from another tab.
function takeResults(save, data) {
  for (const key of ['shifts', 'fed', 'earned', 'best']) save[key] = Math.max(save[key], count(data[key]));
  if (isObject(data.met)) for (const g of GUESTS) if (count(data.met[g.id])) save.met[g.id] = Math.max(save.met[g.id] ?? 0, count(data.met[g.id]));
  if (Array.isArray(data.owned)) for (const { id, cost } of SHOP) if (data.owned.includes(id) && !save.owned.includes(id) && coins(save) >= cost) save.owned.push(id);
}
// A save that can be trusted, whatever was stored.
function loadSave(data) {
  const save = freshSave();
  if (!isObject(data)) return save;
  takeResults(save, data);
  save.sound = data.sound !== false;
  save.started = data.started === true;
  for (const k of Object.keys(KINDS)) {
    const level = isObject(data.levels) ? data.levels[k] : 1;
    if (Number.isFinite(level)) save.levels[k] = Math.min(TOP + 0.9, Math.max(1, level));
  }
  const off = Array.isArray(data.off) ? Object.keys(KINDS).filter(k => data.off.includes(k)) : [];
  if (kindsOpen(save).some(k => !off.includes(k))) save.off = off;
  if (isObject(data.facts)) {
    for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) {
      const key = factKey([a, b]);
      if (Object.hasOwn(data.facts, key) && count(data.facts[key])) save.facts[key] = Math.min(2, data.facts[key]);
    }
  }
  const s = data.shift;
  if (isObject(s) && Number.isInteger(s.at) && s.at >= 0 && s.at < SHIFT && Array.isArray(s.line) && s.line.length === SHIFT
    && s.line.every(x => isObject(x) && GUESTS.some(g => g.id === x.id) && Object.hasOwn(KINDS, x.kind)))
    save.shift = { at: s.at, power: Math.min(count(s.power), s.at * 3), line: s.line.map(({ id, kind }) => ({ id, kind })) };
  return save;
}
