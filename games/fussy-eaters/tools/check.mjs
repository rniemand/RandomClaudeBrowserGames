// Checks problems, judging, difficulty and saves. Usage: node games/fussy-eaters/tools/check.mjs
import { check, loadRules } from '../../../shared/tools/rules.mjs';

const { KINDS, GUESTS, SHOP, STOPS, TOP, SHIFT, SLICES, START, dice, makeProblem, nextProblem, judge, readNumber, show, learn, planShift, burpPower, coins, freshSave, loadSave, takeResults } =
  loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../text.js', '../sim.js');
const EACH = 1500; // Problems of every kind at every level.

// The most any number in a problem may be, by level: [answer or target].
const MOST = {
  add: [15, 35, 100, 100, 600, 250, 6000, 1200],
  tray: [50, 100, 100, 100, 144, 144, 144, 180],
  room: [20, 50, 100, 200, 1000, 999, 9999, 20],
  share: [50, 100, 100, 100, 144, 360, 155, 120],
  pizza: [1, 1, 1, 1, 1, 1, 3, 3],
  soup: [99, 999, 999, 9999, 9900, 19, 19, 99], // The last three are numbers of scoops.
  juice: [1, 2, 10, 5, 2, 5, 10, 10],
};

// ---------------------------------------------------------------- a second opinion, worked out from the words and numbers a child sees

// A number as shown, as an exact fraction.
const read = text => {
  const mixed = text.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
  if (mixed) return [BigInt(mixed[1] ?? 0) * BigInt(mixed[3]) + BigInt(mixed[2]), BigInt(mixed[3])];
  check(/^\d+(\.\d+)?$/.test(text), `Not a number a child can read: ${text}`);
  const [ones, part = ''] = text.split('.');
  return [BigInt(ones + part), 10n ** BigInt(part.length)];
};
const add = ([a, b], [c, d]) => [a * d + c * b, b * d];
const equal = ([a, b], [c, d]) => a * d === c * b;
const NUMBER = String.raw`(\d+(?: \d+\/\d+|\/\d+|\.\d+)?)`;
const SUM = new RegExp(`(${NUMBER.replace('(', '(?:')}(?: [+×−] ${NUMBER.replace('(', '(?:')})+) = ${NUMBER}`, 'g');
const numbers = text => [...text.matchAll(new RegExp(NUMBER, 'g'))].map(m => m[1]);

// What the guest's words ask for, without looking at the problem's own answer.
function fits(p, answer) {
  const rule = p.rule && { type: p.rule.type, n: p.rule.n };
  if (rule) check(p.say.includes(String(rule.n || '')), `The rule is not said: ${p.say}`);
  const ok = v => ({ even: v % 2 === 0, odd: v % 2 !== 0, table: v % rule?.n === 0, factor: Number.isInteger(rule?.n / v), avoid: v !== rule?.n, evenSides: v % 2 === 0 })[rule?.type] ?? true;
  if (p.type === 'pick') {
    const items = answer.map(i => p.tiles[i].text);
    if (rule && rule.type !== 'bites' && !items.every(t => ok(Number(t)))) return false;
    if (rule?.type === 'bites' && items.length !== rule.n) return false;
    return equal(items.map(read).reduce(add, [0n, 1n]), read(numbers(p.say)[0]));
  }
  const [rows, cols] = answer;
  return rows * cols === Number(numbers(p.say)[0]) && ok(rows) && ok(cols) && (rule?.type !== 'square' || rows === cols);
}
function typedAnswer(p) {
  const n = numbers(p.say);
  const v = n.map(Number);
  const round = x => String(Math.round(x * 100) / 100);
  if (p.kind === 'room') return round(v[0] - v[1]);
  if (p.kind === 'share' && p.part) return String((v[0] / Number(n[1].split('/')[1])) * Number(n[1].split('/')[0]));
  if (p.kind === 'share') return String(p.over ? v[1] % v[0] : v[1] / v[0]);
  if (p.size) return round(v[0] / v[1]);
  let total = 0;
  for (const m of p.say.matchAll(/(\d+) scoops? of (\d+(?:\.\d+)?)/g)) total += m[1] * m[2];
  return round(total);
}

// ---------------------------------------------------------------- every kind at every level

let made = 0;
let answers = 0;
const seen = { rules: new Set(), equal: 0, traps: 0 };
for (const kind of Object.keys(KINDS)) for (let level = 1; level <= TOP; level++) {
  const chance = dice(level * 1000 + kind.length * 7 + kind.charCodeAt(0));
  for (let i = 0; i < EACH; i++) {
    const p = makeProblem(kind, level, chance);
    const name = `${kind} ${level}: ${p.say} ${p.tiles?.map(t => t.text) ?? ''}`;
    made++;
    check(p.level === level && p.kind === kind, `${name}: labelled wrongly`);
    check(!/undefined|NaN|null|Infinity|-\d|\.\d{3}/.test([p.say, p.task, ...p.hints].join(' ')), `${name}: broken words. ${p.hints}`);
    check(p.hints.length === 3 && p.hints.every(h => h.length < 170) && p.say.length < 190, `${name}: words too long`);
    if (p.rule) seen.rules.add(`${p.type} ${p.rule.type}`);
    // Every sum in the hints is true.
    for (const h of p.hints) for (const [, left, right] of h.matchAll(SUM)) {
      const op = left.match(/[+×−]/)[0];
      const parts = left.split(op).map(x => read(x.trim()));
      const value = op === '+' ? parts.reduce(add) : op === '−' ? add(parts[0], [-parts[1][0], parts[1][1]]) : [parts[0][0] * parts[1][0], parts[0][1] * parts[1][1]];
      check(equal(value, read(right)), `${name}: the hint "${h}" is wrong`);
    }

    if (p.type === 'pick') {
      check(read(show(p.target, p.whole)) && Number(p.target / p.whole) <= MOST[kind][level - 1], `${name}: too big`);
      check(p.tiles.every(t => equal(read(t.text), [BigInt(t.value), BigInt(p.whole)])), `${name}: a tile says one thing and counts as another`);
      check(judge(p, p.answer).ok, `${name}: its own answer is refused`);
      check(judge(p, []).empty, `${name}: an empty plate counts`);
      const sums = new Set();
      for (let bits = 1; bits < 1 << p.tiles.length; bits++) {
        const picked = p.tiles.map((_, j) => j).filter(j => bits & (1 << j));
        const result = judge(p, picked);
        check(!!result.ok === fits(p, picked), `${name}: ${picked.map(j => p.tiles[j].text)} is judged wrongly`);
        check(result.ok || result.why.length > 8, `${name}: no reason given`);
        if (result.ok) sums.add(picked.map(j => p.tiles[j].text).sort().join());
        else if (result.why.includes('is right!')) seen.traps++;
        answers++;
      }
      check(![...sums].some(s => !s.includes(',')), `${name}: one thing alone is enough`);
      if (kind === 'pizza' && sums.size > 1) seen.equal++;
    } else if (p.type === 'tray') {
      check(p.target <= MOST.tray[level - 1], `${name}: too big`);
      check(!p.rows || p.task.includes(`${p.rows} rows`), `${name}: the ready-made rows are not said`);
      check(p.answer[0] <= p.maxRows && p.answer[1] <= p.maxCols && judge(p, p.answer).ok, `${name}: cannot be made`);
      for (let r = p.rows || 1; r <= (p.rows || p.maxRows); r++) for (let c = 1; c <= p.maxCols; c++) {
        const result = judge(p, [r, c]);
        check(!!result.ok === fits(p, [r, c]), `${name}: ${r} by ${c} is judged wrongly`);
        const line = result.why?.match(/That is (\d+) rows?\.$/);
        if (line) check(Math.abs(r * c - p.target) === line[1] * c, `${name}: ${result.why}`);
        answers++;
      }
    } else {
      const right = typedAnswer(p);
      check(Number(right) > 0 && p.answer === Math.round(right * 100), `${name}: the answer is ${right}, not ${p.answer / 100}`);
      check(Math.max(...numbers(p.say).filter(t => !t.includes('/')).map(Number), Number(right)) <= MOST[kind][level - 1], `${name}: too big`);
      if (!p.part) check(level > 5 || Number.isInteger(Number(right)), `${name}: decimals too early`);
      check(p.hints[2].includes(right), `${name}: the last hint does not say ${right}`);
      check(right.length <= 7, `${name}: too long to type`);
      const same = [right, `0${right}`, `${right}${right.includes('.') ? '0' : '.0'}`, ` ${right}`, right.replace(/^0\./, '.')];
      if (right.includes('.')) same.push(right.replace('.', ','));
      else if (right.length > 3) same.push(right.replace(/(\d{3})$/, ',$1'));
      for (const text of same) check(judge(p, text).ok, `${name}: "${text}" is refused`);
      const said = judge(p, right).sum;
      const [left, end] = said.replace(/^(\d+)\/(\d+) of (\d+)/, '$1 * $3 / $2').replaceAll('×', '*').replaceAll('÷', '/').split(' = ');
      check(/^[\d.+*/ ]+$/.test(left) && Math.abs(new Function(`return ${left}`)() - Number(end)) < 1e-9, `${name}: ${said}`);
      for (const text of ['', '.', ',', 'x']) check(judge(p, text).empty, `${name}: "${text}" counts`);
      for (const wrong of [Number(right) + 1, Number(right) - 1, Number(right) * 10, Number(right) / 10, Number(right) + 0.01, 0]) {
        if (wrong < 0) continue;
        const result = judge(p, String(Math.round(wrong * 1000) / 1000));
        check(!result.ok && result.why.length > 8 && !/NaN|undefined|e[+-]/.test(result.why), `${name}: ${wrong} is judged wrongly: ${result.why}`);
        answers++;
      }
    }
  }
}
for (const r of ['pick even', 'pick odd', 'pick table', 'pick factor', 'pick bites', 'tray avoid', 'tray square', 'tray evenSides']) check(seen.rules.has(r), `The rule "${r}" never comes`);
check(seen.equal > 100, 'Pizza hardly ever has two ways to make it');
check(seen.traps > 100, 'Counting the things never matters');
check(readNumber('0,5', true) === 50 && readNumber('1,200', false) === 120000 && readNumber('1.2.3', true) === null, 'Typed numbers are read wrongly');

// ---------------------------------------------------------------- players of different strength

const HARD = ['6x7', '7x8', '6x8'];

// `skill` is the level at which someone is right first go about 70% of the time.
function play(start, skill, shifts, seed, weak = false) {
  const chance = dice(seed);
  const save = freshSave();
  for (const k in save.levels) save.levels[k] = START[start];
  let recent = [];
  const late = { first: 0, all: 0 };
  const facts = { asked: 0, weak: 0 };
  for (let s = 0; s < shifts; s++) {
    const shift = planShift(save, chance);
    const kinds = shift.line.map(x => x.kind);
    check(shift.line.length === SHIFT && kinds.every(k => KINDS[k].from <= s), 'A kind comes too early');
    for (const [k, v] of Object.entries(KINDS)) if (v.from === s) check(kinds.includes(k), `${k} does not turn up in its first shift`);
    if (s < STOPS.length) check(GUESTS.filter(g => g.stop === s).every(g => shift.line.some(x => x.id === g.id)), 'A new guest is missing');
    check(shift.line.every((x, i) => !i || x.id !== shift.line[i - 1].id), 'The same guest comes twice in a row');
    for (const [i, { id, kind }] of shift.line.entries()) {
      const stretch = i === SHIFT - 1;
      const before = save.levels[kind];
      const p = nextProblem(save, kind, stretch, recent, chance);
      const key = p.fact?.join('x');
      check(!(p.again && recent.includes(key)), 'A fact comes back too soon');
      recent = key ? [...recent, key].slice(-3) : recent;
      const isHard = HARD.includes(key);
      if (p.fact) { facts.asked++; facts.weak += isHard; }
      const right = 1 / (1 + Math.exp(-(skill - p.level + 0.7) * 1.2)) * (weak && isHard ? 0.3 : 1);
      let slips = 0;
      while (slips < 3 && chance.fraction() > right) slips++;
      learn(save, p, slips, stretch);
      if (stretch) check(save.levels[kind] >= before, 'The extra hungry guest made it easier');
      if (s >= shifts / 2 && !stretch) { late.all++; late.first += !slips; }
      save.earned += burpPower(slips, stretch);
      save.met[id] = (save.met[id] ?? 0) + 1;
    }
    save.shifts++;
    check(JSON.stringify(loadSave(JSON.parse(JSON.stringify(save))).levels) === JSON.stringify(save.levels), 'Levels do not survive saving');
  }
  const levels = Object.values(save.levels);
  return { level: levels.reduce((a, b) => a + b) / levels.length, first: late.first / late.all, earned: save.earned, met: Object.keys(save.met).length, weak: facts.weak / facts.asked };
}
const mean = (list, key) => list.reduce((a, b) => a + b[key], 0) / list.length;
console.log('Player (level they can do)   start    level after 30 shifts   right first go   coins after 8');
const reached = {};
for (const skill of [1, 3, 5, 7]) for (const start of Object.keys(START)) {
  const runs = Array.from({ length: 60 }, (_, i) => play(start, skill, 30, i * 97 + skill));
  const short = Array.from({ length: 60 }, (_, i) => play(start, skill, 8, i * 31 + skill));
  reached[`${skill} ${start}`] = mean(runs, 'level');
  console.log(`${String(skill).padEnd(28)} ${start.padEnd(8)} ${mean(runs, 'level').toFixed(1).padEnd(23)} ${`${(mean(runs, 'first') * 100).toFixed(0)}%`.padEnd(16)} ${mean(short, 'earned').toFixed(0)}`);
  check(Math.abs(mean(runs, 'level') - skill) < 1.6, `Someone at level ${skill} who starts ${start} ends far from it`);
  check(mean(runs, 'first') > 0.55 && mean(runs, 'first') < 0.93, `Someone at level ${skill} finds it too hard or too easy`);
  check(short.every(r => r.met === GUESTS.length), 'Not everyone has visited after one trip round');
}
for (const start of Object.keys(START)) check(reached[`1 ${start}`] < reached[`3 ${start}`] && reached[`3 ${start}`] < reached[`5 ${start}`] && reached[`5 ${start}`] < reached[`7 ${start}`], 'Stronger players do not get harder problems');

// Facts someone finds hard must come back more often than for someone who finds them easy.
const often = weak => mean(Array.from({ length: 200 }, (_, i) => play('middle', 5, 20, i, weak)), 'weak');
const withWeak = often(true);
const usual = often(false);
console.log(`Hard facts are ${(withWeak * 100).toFixed(0)}% of the times tables asked. For someone who knows them, they are ${(usual * 100).toFixed(0)}%.`);
check(withWeak > usual * 1.25, 'Hard facts do not come back');

// ---------------------------------------------------------------- the words and the shop

check(GUESTS.length === STOPS.length * 3 && new Set(GUESTS.map(g => g.id)).size === GUESTS.length && new Set(GUESTS.map(g => g.name)).size === GUESTS.length, 'Guests are missing or double');
check(STOPS.every((_, i) => GUESTS.filter(g => g.stop === i).length === 3), 'A stop does not have three guests');
check(GUESTS.every(g => g.about && g.secret && g.food), 'A guest has no words');

// ---------------------------------------------------------------- saves

const good = { ...freshSave(), started: true, sound: false, shifts: 9, fed: 54, earned: 150, best: 19, met: { mudge: 4, zorp: 1 }, owned: ['flag', 'duck'], off: ['juice'], facts: { '6x7': 2 }, shift: planShift({ ...freshSave(), shifts: 9 }, dice(3)) };
good.levels.tray = 4.5;
good.shift.at = 2;
good.shift.power = 5;
check(JSON.stringify(loadSave(JSON.parse(JSON.stringify(good)))) === JSON.stringify(good), 'A good save changes when loaded');
const usable = (data, what) => {
  const save = loadSave(data);
  const text = `${what}: ${JSON.stringify(data)?.slice(0, 200)}`;
  check(['shifts', 'fed', 'earned', 'best'].every(k => Number.isSafeInteger(save[k]) && save[k] >= 0), `${text}: bad numbers`);
  check(Object.values(save.levels).every(v => v >= 1 && v < TOP + 1) && Object.keys(save.levels).length === Object.keys(KINDS).length, `${text}: bad levels`);
  check(coins(save) >= 0 && save.owned.every(id => SHOP.some(s => s.id === id)), `${text}: bad shop`);
  const chance = dice(1);
  const shift = save.shift ?? planShift(save, chance);
  for (const { id, kind } of shift.line.slice(shift.at)) {
    check(GUESTS.some(g => g.id === id), `${text}: unknown guest`);
    const p = nextProblem(save, kind, false, [], chance);
    check(judge(p, p.type === 'type' ? String(p.answer / 100) : p.answer).ok, `${text}: cannot be played`);
    learn(save, p, 1, false);
  }
};
const junk = [undefined, null, 7, -3, 1.5, 'x', '', true, [], [1, 'a', null], {}, { a: 1 }, 1e300, { constructor: 1, __proto__: null }];
for (const bad of junk) {
  usable(bad, 'A damaged save');
  for (const key of Object.keys(good)) usable({ ...good, [key]: bad }, `Damaged ${key}`);
  for (const key of ['at', 'power', 'line']) usable({ ...good, shift: { ...good.shift, [key]: bad } }, `Damaged shift.${key}`);
  for (const k of Object.keys(KINDS)) usable({ ...good, levels: { ...good.levels, [k]: bad } }, `Damaged level`);
  usable({ ...good, facts: { '6x7': bad, '99x2': 1, '7x6': 1, x: 2 } }, 'Damaged facts');
  usable({ ...good, met: { mudge: bad, nobody: 3 } }, 'Damaged guests');
  usable({ ...good, shift: { ...good.shift, line: good.shift.line.with(1, bad) } }, 'Damaged line');
}
usable({ ...good, off: Object.keys(KINDS) }, 'Everything turned off');
check(loadSave({ ...good, earned: 0 }).owned.length === 0, 'Things in the shop are owned without coins');
// Text cut short is dealt with by SaveSlot, so here it is enough that each half that still parses can be played.
// Another tab that got further wins, and one that is behind loses nothing.
const here = loadSave(good);
takeResults(here, { ...good, shifts: 12, earned: 10, met: { mudge: 1, nib: 2 } });
check(here.shifts === 12 && here.earned === 150 && here.met.mudge === 4 && here.met.nib === 2, 'Two tabs are merged wrongly');

console.log(`${made} problems and ${answers} answers are right. ${seen.equal} pizzas can be made in more than one way. Damaged saves load.`);
