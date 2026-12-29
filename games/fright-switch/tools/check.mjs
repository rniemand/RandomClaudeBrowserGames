// Checks every room, the electricity and the saves of Fright Switch. Usage: node games/fright-switch/tools/check.mjs
import { check, loadRules } from '../../../shared/tools/rules.mjs';

const { Board, ROOMS, BENCH, PARTS, FLOORS, works, loadSave, takeStars, isOpen, testText } = loadRules(import.meta.url, '../rooms.js', '../sim.js');

const solved = (room, without = -1) => {
  const board = new Board(room);
  for (const [r, c] of board.spots) if (board.isMine(r, c)) board.remove(r, c);
  let i = 0;
  for (const [r, c] of board.spots) {
    const want = room.answer[r][c];
    if (want === board.at(r, c)) continue;
    if (i++ !== without) check(board.place(r, c, want), `${room.id}: the answer does not fit at ${r},${c}`);
  }
  return { board, pieces: i, ok: room.tests.every(t => board.try(t).ok), why: room.tests.map(t => board.try(t).why).find(Boolean) };
};

check(ROOMS.length === FLOORS.length * 5 && new Set(ROOMS.map(r => r.id)).size === ROOMS.length, 'Wrong number of rooms');
for (const room of ROOMS) {
  const { id, map, stock = {} } = room;
  check(map.length % 2 && map.every(row => row.length === map[0].length && row.length % 2), `${id}: crooked map`);
  map.forEach((row, r) => [...row].forEach((ch, c) => check(r % 2 || c % 2 ? (r + c) % 2 === 0 || ch === 'x' || ch === ' ' || PARTS[ch] : ch === '+', `${id}: odd sign at ${r},${c}`)));
  check(room.say && room.hint && room.learn && room.quote, `${id}: words are missing`);
  const all = [...map.join('')].concat(Object.keys(stock)).filter(ch => PARTS[ch]?.kind === 'gadget' || PARTS[ch]?.kind === 'switch');
  check(new Set(all).size === all.length, `${id}: two of the same gadget`);
  if (room.guess) {
    const on = works(room);
    check(on.length && on.length < new Board(room).gadgets().length && !new Board(room).solve().short, `${id}: nothing to guess`);
    continue;
  }
  check(!room.tests.every(t => new Board(room).try(t).ok), `${id}: solved from the start`);
  const { ok, why, pieces } = solved(room);
  check(ok, `${id}: the answer is wrong. ${why}`);
  for (let i = 0; i < pieces; i++) check(!solved(room, i).ok, `${id}: the answer has a piece too many`);
  room.tests.forEach(t => check(testText(t, all.filter(ch => PARTS[ch].kind === 'gadget')), `${id}: no words for a test`));
}

// Known circuits.
const power = (map, used) => Object.fromEntries(new Board({ map }).solve(used).parts.filter(p => p.kind === 'gadget').map(p => [p.ch, p.power]));
const same = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}`);
same(power(['+P+', '| |', '+B+']), { P: 2 }, 'One battery');
same(power(['+P+T+', '|   |', '+-+B+']), { P: 1, T: 1 }, 'Series');
same(power(['+P+-+', '|   |', '+B+B+']), { P: 3 }, 'Two batteries');
same(power(['+P+-+', '|   |', '+B+b+']), { P: 0 }, 'Batteries against each other');
same(power(['+P+', 'B |', '+B+']), { P: 0 }, 'Up and right push against each other round a corner');
same(power(['+P+', 'b |', '+B+']), { P: 3 }, 'Batteries round a corner');
same(power(['+P+', 'm |', '+B+']), { P: 0 }, 'Open mat');
same(power(['+P+', 'm |', '+B+'], ['m']), { P: 2 }, 'Closed mat');
same(power(['+P+', 'd |', '+B+'], ['d']), { P: 0 }, 'Lifted lid');
check(new Board({ map: ['+-+', '| |', '+B+'] }).solve().short && !new Board({ map: ['+-+', '| |', '+ +'] }).solve().short, 'Short circuit not seen');

// Whatever is on the board, what flows into a nail flows out of it, and numbers stay numbers.
let seed = 7;
const upTo = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 1500; i++) {
  const b = new Board(BENCH);
  for (const [r, c] of b.spots) if (upTo(10) < 6) b.place(r, c, [...'***BbPTOEmcdSW'][upTo(14)]);
  const { parts } = b.solve(['m', 'd'].slice(upTo(3)));
  const sum = {};
  for (const p of parts) {
    check(Number.isFinite(p.flow), 'A flow is not a number');
    sum[p.a] = (sum[p.a] ?? 0) - p.flow;
    sum[p.b] = (sum[p.b] ?? 0) + p.flow;
  }
  check(Object.values(sum).every(s => Math.abs(s) < 1e-4), 'Electricity got lost at a nail');
  const again = new Board(BENCH);
  again.fill(JSON.parse(JSON.stringify(b.rows())));
  check(again.rows().join() === b.rows().join(), 'The workshop changed in the save');
}

// Saves.
const s = loadSave({ stars: { loop: 2, gaps: 99, way: -1, mat: 'x', nope: 3 } });
same(s.stars, { loop: 2, gaps: 3 }, 'Stars');
takeStars(s, { stars: { loop: 1, way: 3 } });
same(s.stars, { loop: 2, gaps: 3, way: 3 }, 'Merged stars');
for (const bad of [null, 1, 'x', [], { stars: null }, { stars: 'x' }, { stars: [1] }, { bench: 5 }, { bench: [null, 5, 'zzz', '__proto__'] }]) {
  const d = loadSave(bad);
  new Board(BENCH).fill(d.bench);
  check(isOpen(d, 0) && isOpen(d, 1) && !isOpen(d, 2), 'A damaged save opened the wrong rooms');
}
console.log(`${ROOMS.length} rooms can be solved. Electricity and saves are sound.`);
