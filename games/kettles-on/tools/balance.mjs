// Checks the rules of Kettle's On without a browser, and lets three simulated players run the tea room from the first
// evening to the last. Usage, from the root: node games/kettles-on/tools/balance.mjs
import { check, loadRules, mean, same } from '../../../shared/tools/rules.mjs';

const { Book, Evening, EVENINGS, REGULARS, LEAVES, EXTRAS, GEAR, LAST, BREW, TRAY, BUN_FROM, BLEND_FROM, guestList, chapterOrder, makeOrder, starsFor, STORIES, SAYS, dice, hash } =
  loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js', '../text.js');

// ---------------------------------------------------------------- a player
// Looks round every `slow` seconds or so and does one thing. Now and then it does something silly.
function play(evening, { slow, slips }, seed) {
  const chance = dice(hash(seed)), dt = 1 / 30;
  let wait = 1;
  while (!evening.done) {
    evening.step(dt);
    evening.events.length = 0;
    check(evening.time < 1500, `Evening ${evening.n} never ends`);
    if ((wait -= dt) > 0) continue;
    wait = slow * (0.6 + chance.fraction() * 0.8);
    if (chance.fraction() < slips) silly(evening, chance);
    else think(evening);
  }
  return evening;
}
function silly(e, chance) {
  const leaves = Object.keys(LEAVES).filter(id => LEAVES[id].from <= e.n), extras = Object.keys(EXTRAS).filter(id => EXTRAS[id].from <= e.n);
  [() => e.leaf(chance.pick(leaves)), () => extras.length && e.extra(chance.pick(extras)), () => e.serve(chance.upTo(4)), () => e.kettle(), () => e.pot(chance.upTo(e.pots.length)), () => e.sink(), () => e.grill(0)][chance.upTo(7)]();
}
const key = (o, extras = true) => [...o.leaves].sort().join() + (extras ? `/${[...o.extras].sort()}` : '');
function think(e) {
  const waiting = e.seats.map((g, seat) => ({ g: e.guests[g], seat })).filter(w => w.g?.state === 'wait').sort((a, b) => b.g.waited - a.g.waited);
  for (const { g, seat } of waiting) if (e.suits(g, 'tea') >= 0 || e.suits(g, 'bun') >= 0) return e.serve(seat);
  // Which cup or pot is for whom.
  const cups = e.tray.map((c, i) => ({ c, i })).filter(x => x.c.kind === 'tea'), pots = e.pots.map((p, i) => ({ p, i })).filter(x => x.p.leaves.length), need = [];
  for (const { g } of waiting) {
    if (g.got.tea) continue;
    const cup = cups.findIndex(({ c }) => sameLeaves(c, g.order) && c.extras.every(x => g.order.extras.includes(x)));
    if (cup >= 0) {
      const [{ c, i }] = cups.splice(cup, 1);
      if (e.held !== i) return e.hold(i);
      return e.extra(g.order.extras.find(x => !c.extras.includes(x)));
    }
    const pot = pots.findIndex(({ p }) => key(p, false) === key(g.order, false) || (!p.wet && p.leaves.every(l => g.order.leaves.includes(l))));
    if (pot >= 0) {
      const [{ p, i }] = pots.splice(pot, 1);
      need.push({ g, p, i });
    } else need.push({ g });
  }
  for (const { g, p, i } of need) if (p?.wet && e.lights(p) >= g.order.strength && e.tray.length < e.room) return e.pot(i);
  const dry = e.pots.findIndex(p => p.leaves.length && !p.wet);
  if (dry >= 0) {
    const mine = need.find(x => x.i === dry);
    if (!mine) return e.pot(dry);
    const more = mine.g.order.leaves.find(l => !mine.p.leaves.includes(l));
    return more ? e.leaf(more) : e.boiling || e.kettle();
  }
  for (const c of cups) if (e.tray.length >= e.room) { e.hold(c.i); return e.sink(); }
  for (const x of pots) if (x.p.wet && e.lights(x.p) && e.tray.length < e.room && e.pots.every(p => p.leaves.length)) return e.pot(x.i);
  if (e.grills.length) {
    const buns = waiting.filter(w => w.g.order.bun && !w.g.got.bun).length - e.tray.filter(t => t.kind === 'bun').length, on = e.grills.filter(t => t !== null).length;
    const ready = e.grills.findIndex(t => t >= 6);
    if (buns > 0 && ready >= 0 && e.tray.length < e.room) return e.grill(ready);
    if (buns > on && e.grills.includes(null)) return e.grill(e.grills.indexOf(null));
  }
  const start = need.find(x => !x.p);
  if (start && e.pots.some(p => !p.leaves.length)) return e.leaf(start.g.order.leaves[0]);
  if (!e.boiling && e.pours <= 1) return e.kettle();
  const sad = waiting.find(w => !w.g.hello && w.g.waited > e.patience * 0.7);
  if (sad) return e.serve(sad.seat);
}
const sameLeaves = (a, b) => key(a, false) === key(b, false);

// ---------------------------------------------------------------- the tables
{
  const ids = EVENINGS.map(e => e.id);
  check(new Set(ids).size === LAST && LAST === 24, 'Evenings need 24 ids of their own');
  const known = (order, n, what) => {
    for (const l of order.leaves) check(LEAVES[l]?.from <= n, `${what}: no ${l} yet on evening ${n}`);
    for (const x of order.extras) check(EXTRAS[x]?.from <= n, `${what}: no ${x} yet on evening ${n}`);
    check(order.strength >= 1 && order.strength <= 3 && new Set(order.leaves).size === order.leaves.length && new Set(order.extras).size === order.extras.length, `${what}: a strange order`);
    check(order.leaves.length === 1 || n >= BLEND_FROM, `${what}: blends come later`);
    check(!order.bun || n >= BUN_FROM, `${what}: crumpets come later`);
  };
  for (const [id, r] of Object.entries(REGULARS)) {
    r.chapters.forEach((c, i) => { known(chapterOrder(id, i), c[0], r.name); check(i === 0 || c[0] > r.chapters[i - 1][0], `${r.name} hurries`); });
    check(STORIES[id]?.chapters.length === r.chapters.length && STORIES[id].chapters.every(c => c.length && c.every(t => t.length > 20 && t.length < 330)), `${r.name} has no proper story`);
    check(STORIES[id].about && STORIES[id].keepsake, `${r.name} leaves nothing`);
  }
  for (const e of EVENINGS) {
    check(SAYS[e.id]?.length > 20, `Mrs. Pell says nothing about ${e.id}`);
    const list = guestList(e.n, e.id);
    check(same(list, guestList(e.n, e.id)), 'An evening is not the same twice');
    check(list.length === e.guests && list.every((g, i) => !i || g.at > list[i - 1].at), `Guests of ${e.id} come out of order`);
    for (const g of list) known(g.order, e.n, e.id);
    if (e.n === 1) check(list.every(g => g.order.strength === 1 && !g.order.extras.length), 'The first evening is too hard');
  }
  // Everything new is really asked for on the evening it comes.
  for (const [table, get] of [[LEAVES, o => o.leaves], [EXTRAS, o => o.extras]]) for (const [id, t] of Object.entries(table)) check(guestList(t.from, EVENINGS[t.from - 1].id).filter(g => get(g.order).includes(id)).length >= 2, `Nobody wants ${id} when it is new`);
  check(Object.keys(GEAR).every(id => GEAR[id].cost > 0), 'Gear is free');
  console.log('Evenings, orders and stories: all there, and nothing before its time.');
}

// ---------------------------------------------------------------- the counter, press by press
{
  const guest = (...o) => ({ who: null, order: makeOrder(...o), look: null, at: 0 });
  const evening = (n, list, more) => new Evening({ n, guests: list, patience: 20, ...more }), run = (e, s) => { for (let t = 0; t < s; t += 1 / 60) e.step(1 / 60); };
  let e = evening(5, [guest('ember', 2, 'milk')]);
  run(e, 2);
  const g = e.guests[0], seat = g.seat;
  check(g.state === 'wait', 'The guest does not sit down');
  check(!e.pot(0) && !e.extra('milk') && !e.sink() && !e.kettle(), 'Something happens with nothing there');
  check(e.leaf('mint') && e.leaf('ember') && e.pots[0].leaves.join() === 'ember' && !e.pots[1].leaves.length, 'Another leaf should take the place of the first before there are blends');
  check(e.kettle() && e.pours === 3 && !e.pot(0), 'Water, and not ready at once');
  check(!e.kettle() && e.boiling === 0, 'A double press must not empty the kettle');
  run(e, BREW[1]);
  check(e.lights(e.pots[0]) === 2 && e.pot(0) && e.tray[0].strength === 2, 'Two lights should give two lights');
  const waited = g.waited;
  check(e.serve(seat) && g.hello && g.waited < waited && e.tray.length === 1 && !g.got.tea, 'A wrong cup should be kept, and a hello should help');
  check(!e.serve(seat), 'A hello only counts once');
  check(e.extra('milk') && !e.extra('milk') && e.serve(seat) && g.hearts === 3 && e.tray.length === 0 && e.held === -1, 'The right cup should be taken with three hearts');
  run(e, 8);
  check(e.done && e.stars === 3, 'The evening should be over');

  // Too strong costs a heart, and waiting for ever does too, but the last heart stays.
  e = evening(5, [guest('ember', 1), guest('mint', 1)]);
  e.leaf('ember'); e.kettle(); run(e, 12); e.pot(0);
  check(e.serve(e.guests[0].seat) && e.guests[0].hearts === 2, 'Too strong should cost one heart');
  run(e, 500);
  check(e.guests[1].state === 'wait' && !e.done, 'Nobody ever leaves without tea');
  e.leaf('mint'); e.kettle(); run(e, 4); e.pot(0); e.serve(e.guests[1].seat);
  check(e.guests[1].hearts === 1, 'There is always one heart');

  // Blends in any order, crumpets, a full tray, an empty kettle.
  e = evening(14, [guest('fog rose', 1, '', 'bun')]);
  run(e, 2);
  e.leaf('rose'); e.leaf('fog');
  check(!e.leaf('mint') && e.pots[0].leaves.length === 2, 'A pot takes two leaves');
  e.kettle(); e.grill(0); run(e, 3.1); e.pot(0);
  check(!e.grill(0), 'A pale crumpet'); run(e, 3);
  const s2 = e.guests[0].seat;
  check(e.serve(s2) && e.guests[0].state === 'wait', 'Tea alone is half an order');
  check(e.grill(0) && e.serve(s2) && e.guests[0].state === 'sip', 'Tea and a crumpet make a whole order');
  e = evening(5, [guest('ember', 1)]);
  for (let i = 0; i < 4; i++) { e.leaf('ember'); check(e.kettle(), 'Four pours'); run(e, 3.1); if (i < TRAY) e.pot(0); else check(!e.pot(0), 'The tray holds three'); }
  check(e.pours === 0 && e.leaf('mint') && e.kettle() && e.boiling > 0 && !e.kettle(), 'An empty kettle should go on the fire');
  run(e, 5.1);
  check(e.pours === 4 && e.kettle() && e.pots[1].wet, 'A hot kettle should pour');
  check(e.hold(0) && e.sink() && e.tray.length === 2, 'The sink takes what is in hand');
  console.log('The counter: every press does what it should, and nothing wrong costs more than time.');
}

// ---------------------------------------------------------------- saves
{
  const b = new Book();
  check(b.open === 1 && b.closed === 0 && same(new Book(b.save()).save(), b.save()), 'A new book is not new');
  for (const bad of [null, [], 'x', 7, { stars: 5, gear: 'x', told: [], full: 3 }, { stars: { first: 9 }, glimmers: -4, gear: ['constructor', 'cat', 'cat', null, {}], told: { ferris: 99, pip: 'x', constructor: 4 }, full: { day: 'soon', best: NaN } }, { stars: { last: 3 } }, { glimmers: Infinity, served: 1e99 }]) {
    const book = new Book(bad);
    check(book.open === 1 && book.glimmers >= 0 && book.told.ferris <= 3, 'A broken save breaks the book');
    check(same(new Book(JSON.parse(JSON.stringify(book.save()))).save(), book.save()), 'A mended save does not stay the same');
    book.evening(1).step(0.1);
  }
  check(new Book({ gear: ['constructor', 'cat', 'cat'] }).gear.join() === 'cat', 'Gear that does not exist');
  console.log('Saves: broken ones are mended.');
}

// ---------------------------------------------------------------- whole games
const PLAYERS = { dreamy: { slow: 1.9, slips: 0.1 }, usual: { slow: 1.15, slips: 0.05 }, keen: { slow: 0.65, slips: 0.01 } };
const WANTS = ['pot3', 'kettle', 'tray', 'flame', 'cushions', 'pot4', 'grill2', 'cat', 'lights', 'ferns', 'china'];
const runs = 6, table = {};
for (const [name, how] of Object.entries(PLAYERS)) for (const shop of [true, false]) {
  const rows = EVENINGS.map(() => ({ stars: [], share: [], time: [] })), ends = [];
  for (let k = 0; k < runs; k++) {
    let book = new Book();
    for (let n = 1; n <= LAST; n++) {
      check(book.open === n, `${name} is stuck before evening ${n}`);
      const e = play(book.evening(n), how, `${name} ${k} ${n}`), r = book.close(e);
      rows[n - 1].stars.push(r.stars);
      rows[n - 1].share.push(e.share);
      rows[n - 1].time.push(e.time);
      if (shop) for (const id of WANTS) { if (book.canBuy(id)) book.buy(id); else if (GEAR[id].from <= book.open && !book.gear.includes(id)) break; }
      book = new Book(JSON.parse(JSON.stringify(book.save())));
    }
    check(book.moved('pell'), 'Mrs. Pell never sat down');
    // Whoever is still here comes on later evenings.
    let more = 0;
    while (Object.keys(REGULARS).some(id => !book.moved(id))) { check(more++ < 25, `${name}: somebody never moves on: ${JSON.stringify(book.told)}`); book.close(play(book.fullHouse('2027-01-01'), how, `${name} ${k} more ${more}`), '2027-01-01'); }
    ends.push({ more, glimmers: book.glimmers, gear: book.gear.length });
  }
  table[`${name}${shop ? '' : ', buys nothing'}`] = { rows, ends };
}
for (const [name, { rows, ends }] of Object.entries(table)) {
  console.log(`\n${name}: ${Math.round(mean(rows.map(r => mean(r.time))) * LAST / 60)} minutes of play, ${mean(rows.map(r => mean(r.stars))).toFixed(2)} stars an evening, ${mean(ends.map(e => e.glimmers)).toFixed(0)} glimmers left, ${mean(ends.map(e => e.gear)).toFixed(1)} things bought, ${mean(ends.map(e => e.more)).toFixed(1)} more evenings until everybody has moved on`);
  console.log(`  hearts %  ${rows.map(r => String(Math.round(mean(r.share) * 100)).padStart(3)).join(' ')}`);
  console.log(`  seconds   ${rows.map(r => String(Math.round(mean(r.time))).padStart(3)).join(' ')}`);
}
const stars = name => mean(table[name].rows.map(r => mean(r.stars)));
check(table.keen.rows.every(r => mean(r.share) > 0.9), 'A keen player with gear should get three stars on every evening');
check(stars('usual') > 2.2 && stars('usual') < 2.95, 'The usual player should get two or three stars');
check(stars('dreamy') > 1.4, 'A dreamy player gets too few stars');
check(starsFor(1) === 3 && starsFor(0.34) === 1, 'Stars are wrong');
check(table['dreamy, buys nothing'].rows.every(r => mean(r.time) < 420), 'An evening goes on for too long');
console.log('\nAll is well.');
