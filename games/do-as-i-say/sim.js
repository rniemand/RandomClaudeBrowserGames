// The rules: programs, rooms, what the robot does, stars and saves. No page or browser features.
//
// A program is { main, trick }, two lists of blocks. A block is { op }, and one that holds others has a `body` too. Repeat, op N, also has `n`.

const HOLDS = 'NWrb';
const block = (op, n = 3) => (op === 'N' ? { op, n, body: [] } : HOLDS.includes(op) ? { op, body: [] } : { op });
const format = list => list.map(b => (b.body ? `${b.op === 'N' ? b.n : b.op}(${format(b.body)})` : b.op)).join('');
const written = p => format(p.main) + (p.trick.length ? `|${format(p.trick)}` : '');
// From text to a program. Null if the text is not one.
function parse(text) {
  if (typeof text !== 'string' || text.length > 200 || !/^[FLRATNWrb2-9()|]*$/.test(text)) return null;
  const parts = text.split('|');
  if (parts.length > 2) return null;
  const lists = parts.map(part => {
    const stack = [[]];
    for (let i = 0; i < part.length; i++) {
      const ch = part[i];
      if (ch === ')') {
        if (stack.length < 2) return null;
        stack.pop();
      } else if ('FLRAT'.includes(ch)) stack.at(-1).push({ op: ch });
      else {
        if (part[++i] !== '(' || ch === 'N' || ch === '(') return null;
        const b = /\d/.test(ch) ? block('N', Number(ch)) : block(ch);
        stack.at(-1).push(b);
        stack.push(b.body);
      }
    }
    return stack.length === 1 ? stack[0] : null;
  });
  return lists.includes(null) ? null : { main: lists[0], trick: lists[1] ?? [] };
}
const size = list => list.reduce((n, b) => n + 1 + (b.body ? size(b.body) : 0), 0);
const sizeOf = p => size(p.main) + size(p.trick);
const canOf = level => level.can ?? CHAPTERS[Math.floor(LEVELS.indexOf(level) / 6)].can;
const parOf = level => sizeOf(parse(level.answer));
const uses = (list, can) => list.every(b => can.includes(b.op) && (!b.body || uses(b.body, can)));
const fits = (level, p) => !!p && sizeOf(p) <= level.room && uses([...p.main, ...p.trick], canOf(level));

// The first n blocks of a program, in reading order. For showing the answer bit by bit.
function firstBlocks(p, n) {
  let left = n;
  const take = list => {
    const out = [];
    for (const b of list) {
      if (left-- <= 0) break;
      out.push(b.body ? { ...b, body: take(b.body) } : { ...b });
    }
    return out;
  };
  return { main: take(p.main), trick: take(p.trick) };
}
// The answer as far as the player has it already, and one block more.
function nextHint(level, p) {
  const answer = parse(level.answer);
  const mine = written(p);
  let n = 0;
  while (n < sizeOf(answer) && written(firstBlocks(p, n + 1)) === written(firstBlocks(answer, n + 1)) && sizeOf(p) > n) n++;
  const next = firstBlocks(answer, n + 1);
  return { program: next, complete: mine === written(answer), last: n + 1 >= sizeOf(answer) };
}

const STEPS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left
const RUGS = { r: 'r', b: 'b', s: 'r', z: 'b' };
const THINGS = 'SCPLDKZ';
function readRoom(map) {
  const room = { high: map.length, wide: map[0].length, things: [], rugs: {}, robot: null };
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    if ('^>v<'.includes(ch)) room.robot = { r, c, dir: '^>v<'.indexOf(ch) };
    if (RUGS[ch]) room.rugs[`${r},${c}`] = RUGS[ch];
    if (THINGS.includes(ch) || ch === 's' || ch === 'z') room.things.push({ r, c, what: ch.toUpperCase(), done: false });
  }));
  return room;
}
const isFloor = (map, r, c) => !'#o'.includes(map[r]?.[c] ?? '#');

// Runs a program in one room. Gives every step, for the page to show, and how it ended:
// done, bonk, woke, dizzy or left (with things still to do).
function run(map, program) {
  const room = readRoom(map);
  let { r, c, dir } = room.robot;
  let ticks = 0;
  const steps = [];
  const todo = () => room.things.filter(t => t.what !== 'Z' && !t.done).length;
  const step = (b, kind, more) => steps.push({ block: b, kind, r, c, dir, ...more });
  const free = () => isFloor(map, r + STEPS[dir][0], c + STEPS[dir][1]);
  // Gives how it ended, or nothing to go on.
  const go = list => {
    for (const b of list) {
      if (++ticks > 300) return 'dizzy';
      let end;
      if (b.op === 'F') {
        if (!free()) {
          step(b, 'bonk');
          return 'bonk';
        }
        r += STEPS[dir][0];
        c += STEPS[dir][1];
        step(b, 'move');
      } else if (b.op === 'L' || b.op === 'R') {
        dir = (dir + (b.op === 'L' ? 3 : 1)) % 4;
        step(b, 'turn');
      } else if (b.op === 'A') {
        const thing = room.things.find(t => t.r === r && t.c === c && !t.done);
        if (thing) thing.done = true;
        step(b, 'act', { thing: thing ? room.things.indexOf(thing) : -1 });
        if (thing?.what === 'Z') return 'woke';
        if (!todo()) return 'done';
      } else if (b.op === 'T') {
        step(b, 'look');
        end = go(program.trick);
      } else if (b.op === 'N') {
        for (let i = 0; i < b.n && !end; i++) {
          if (++ticks > 300) return 'dizzy';
          step(b, 'look', { count: i + 1 });
          end = go(b.body);
        }
      } else if (b.op === 'W') {
        while (!end && free()) {
          if (++ticks > 300) return 'dizzy';
          step(b, 'look');
          end = go(b.body);
        }
      } else {
        step(b, 'look');
        if (room.rugs[`${r},${c}`] === b.op) end = go(b.body);
      }
      if (end) return end;
    }
  };
  const end = go(program.main) ?? 'left';
  return { steps, end, left: todo() };
}
const solves = (level, program) => level.maps.every(map => run(map, program).end === 'done');

// Three stars for as few blocks as the answer has, two for up to two more. Being shown a block costs one.
const starsFor = (blocks, par, shown) => Math.max(1, (blocks <= par ? 3 : blocks <= par + 2 ? 2 : 1) - (shown ? 1 : 0));
const sumStars = save => Object.values(save.stars).reduce((a, b) => a + b, 0);

const loadSave = data => {
  const d = data && typeof data === 'object' ? data : {};
  const stars = {};
  const code = {};
  for (const level of LEVELS) {
    const n = Object.hasOwn(Object(d.stars), level.id) ? d.stars[level.id] : 0;
    if (Number.isInteger(n) && n > 0) stars[level.id] = Math.min(3, n);
    const text = Object.hasOwn(Object(d.code), level.id) ? d.code[level.id] : '';
    if (text && fits(level, parse(text))) code[level.id] = text;
  }
  const save = { version: 1, stars, code, hat: 'none', sound: d.sound !== false, fast: d.fast === true };
  if (HATS.some(([name, cost]) => name === d.hat && cost <= sumStars(save))) save.hat = d.hat;
  return save;
};
const takeSave = (save, other) => {
  const o = loadSave(other);
  for (const [id, n] of Object.entries(o.stars)) save.stars[id] = Math.max(save.stars[id] ?? 0, n);
  save.code = { ...o.code, ...save.code };
};
// The first two unfinished jobs are open, so that nobody is stuck at one.
const isOpen = (save, i) => LEVELS.slice(0, i).filter(l => !save.stars[l.id]).length < 2;
