// Proves the rules, that every town can be won with the pieces it deals, and shows how simulated players do.
// Usage: node games/streets-ahead/tools/balance.mjs [games for each player and town, normally 20]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js', '../player.js', '../levels.js');
const { Game, Player, PLAYERS, PACES, LEVELS, PARTS, LINKS, PLAIN, POINTS, SIDES, TILE, CELLS, WIDE, HIGH, dice, route, beside, across, resume, makeTown, hash, starMarks, dealer, isEnd, isTownId } = rules;

const townOf = id => LEVELS.find(level => level.id === id) ?? makeTown(id);
const same = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);

// Follows the parade by a second set of rules, written apart from sim.js: it steps over a drawing of the streets
// in which every cell is 3 by 3 dots, and only knows which dots are street.
function follow(level, pieces) {
  const DOT = [[1, 0], [2, 1], [1, 2], [0, 1]];
  const lit = new Map();
  pieces.forEach((p, cell) => {
    if (!p || p.kind.startsWith('start') || p.kind.startsWith('end')) return;
    lit.set(cell, p.kind);
  });
  let cell = pieces.findIndex(p => p?.kind.startsWith('start'));
  let [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[pieces[cell].kind.at(-1)];
  const walked = [];
  for (let i = 0; i < 500; i++) {
    let x = cell % WIDE + dx, y = Math.floor(cell / WIDE) + dy;
    if (x < 0 || x >= WIDE) { if (!level.gates?.rows?.includes(y)) break; x -= dx * WIDE; }
    if (y < 0 || y >= HIGH) { if (!level.gates?.cols?.includes(x)) break; y -= dy * HIGH; }
    cell = y * WIDE + x;
    const kind = lit.get(cell);
    if (!kind) break;
    const enter = [1 - dx, 1 - dy];
    if (kind !== 'x') {
      const letters = kind.replace(/[@>]/g, '');
      const dots = [...letters].map(l => DOT['nesw'.indexOf(l)]);
      const mine = dots.findIndex(d => d[0] === enter[0] && d[1] === enter[1]);
      if (mine < 0 || (kind.includes('>') && mine !== 0)) break;
      const exit = dots[1 - mine];
      [dx, dy] = [exit[0] - 1, exit[1] - 1];
    }
    walked.push(cell);
  }
  return walked;
}

// ---------------------------------------------------------------- one job: a town, both paces, every player

const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

function job({ id, games }) {
  const level = townOf(id);
  const out = { id, name: level.name, goal: level.goal, marks: starMarks(level), paces: {} };
  for (const pace of PACES) {
    const row = out.paces[pace] = { proof: 0, players: {} };
    for (const [name, skill] of Object.entries(PLAYERS)) {
      const stars = [0, 0, 0, 0], scores = [], lengths = [];
      let crossings = 0, laid = 0, seconds = 0;
      for (let i = 0; i < games; i++) {
        const game = new Player(new Game(level, pace), skill, `${id} ${i}`).play();
        check(game.state === 'won' || game.state === 'lost', `${id}: a game does not end`);
        // The parade walked exactly the streets that a separate reading of the board gives.
        same(game.trail.slice(1).map(t => t.cell), follow(level, game.pieces), `${id}: the way of the parade`);
        check(game.length === game.trail.length - 1, `${id}: wrong length`);
        check(game.state === 'won' ? game.length >= level.goal : game.length < level.goal || game.why !== 'end' && game.hasEnd, `${id}: wrongly ${game.state}`);
        stars[game.stars]++;
        if (game.state === 'won') { scores.push(game.score); crossings += game.crossings; }
        lengths.push(game.length);
        laid += game.laid;
        seconds += game.ticks / 60;
        if (game.state === 'won' && !row.proof) {
          // The proof: these moves alone, from the start, win again.
          const again = new Game(level, pace);
          for (const [tick, cell] of game.log) {
            while (again.ticks < tick) again.step();
            check(cell < 0 ? again.quickMarch() : again.lay(cell), `${id}: a move of the proof is not possible`);
          }
          while (again.state === 'play') again.step();
          check(again.state === 'won' && again.score === game.score, `${id}: the proof does not win`);
          row.proof = game.laid;
          // And a game that is stored half way goes on just the same.
          const half = game.log.slice(0, Math.ceil(game.log.length / 2));
          const back = resume(level, pace, half, half.at(-1)[0]);
          check(back && back.log.length === half.length, `${id}: a stored game does not load`);
        }
      }
      row.players[name] = { stars: stars.map(s => Math.round(s * 100 / games)), score: median(scores.length ? scores : [0]), length: median(lengths), crossings: crossings / Math.max(1, scores.length), laid: laid / games, seconds: seconds / games };
    }
  }
  return out;
}

if (worker) worker(job);
else {
  const began = Date.now();

  // ---------------------------------------------------------------- pieces
  const ways = { ns: ['ns', 'sn'], ew: ['ew', 'we'], ne: ['ne', 'en'], es: ['es', 'se'], sw: ['sw', 'ws'], nw: ['nw', 'wn'], x: ['ns', 'sn', 'ew', 'we'], '@ns': ['ns', 'sn'], '@ew': ['ew', 'we'] };
  for (const kind of Object.keys(LINKS)) {
    const real = [];
    for (let from = 0; from < 4; from++) { const way = route(kind, from); if (way) real.push(SIDES[from] + SIDES[way.out]); }
    const wanted = ways[kind] ?? (kind[1] === '>' ? [kind[0] + kind[2]] : []);
    same(real.sort(), [...wanted].sort(), `Ways through ${kind}`);
  }

  // ---------------------------------------------------------------- the parade, on boards made by hand
  const blank = (row3, more = {}) => ({ id: 'test', goal: 3, lead: 1, secs: 1, start: 1, per: 2, map: ['.........', '.........', '.........', row3, '.........', '.........', '.........'], ...more });
  const run = (level, streets, before) => {
    const game = new Game(level, 'clock');
    for (const [cell, kind] of Object.entries(streets)) game.pieces[cell] = { kind, fixed: false, used: 0 };
    game.log.push([0, 0]);
    before?.(game);
    while (game.state === 'play') game.step();
    return game;
  };
  let g = run(blank('>........'), { 28: 'ew', 29: 'ew', 30: 'ew' });
  same([g.state, g.length, g.why, g.score], ['won', 3, 'gap', 300], 'Three streets in a row');
  g = run(blank('>........'), { 28: 'ew', 29: 'ew', 50: 'ew' });
  same([g.state, g.length, g.points.unused], ['lost', 2, -20], 'Too short, one street unused');
  g = run(blank('>........'), { 28: 'e>w' });
  same([g.length, g.why], [0, 'oneWay'], 'Against a one-way street');
  g = run(blank('>........'), { 28: 'w>e', 29: 'ns' });
  same([g.length, g.why, g.points.oneWay], [1, 'turned', 50], 'Along a one-way street, then a street that lies across');
  // Round a loop: 28 crossing, 29 west to south, 38 north to west, 37 east to north, back over 28 to the north.
  g = run(blank('>........'), { 28: 'x', 29: 'sw', 38: 'nw', 37: 'ne', 19: 'ns' });
  same([g.trail.slice(1).map(t => t.cell), g.crossings, g.points.crossing], [[28, 29, 38, 37, 28, 19], 1, 300], 'Over a crossing both ways');
  g = run(blank('........>', { gates: { rows: [3] } }), { 27: 'ew', 28: 'ew' });
  same([g.length, g.trail[1].cell], [2, 27], 'Through a gate');
  g = run(blank('........>'), { 27: 'ew' });
  same([g.length, g.why], [0, 'wall'], 'Without a gate');
  g = run(blank('>..W.....', { goal: 2 }), { 28: 'ew', 29: 'ew' });
  same([g.state, g.why, g.length], ['won', 'end', 2], 'To the bandstand');
  g = run(blank('>..W.....'), { 28: 'ew', 29: 'ew' });
  same([g.state, g.why], ['lost', 'end'], 'To the bandstand too soon');
  g = run(blank('>........'), { 28: 'ew', 29: 'ew', 30: 'ew' }, x => x.quickMarch());
  same([g.score, g.points.quick], [450, 150], 'Quick march');
  const slow = run(blank('>.=......', { goal: 1 }), { 28: 'ew' });
  same(slow.ticks - run(blank('>.-......', { goal: 1 }), { 28: 'ew' }).ticks, 120, 'A square takes two streets longer');

  // Laying, digging, and what cannot be changed.
  g = new Game(blank('>-c......'), 'clock');
  check(!g.can(27) && !g.can(28) && !g.quickMarch(), 'The town hall or an old street can be changed, or the parade leaves before the first piece');
  check(g.lay(29) === 'lay' && g.lay(29) === 'dig' && g.lay(40) === '' && g.busy === 72 && g.points.dig === -50, 'Digging up');
  g = new Game(blank('>........', { start: 2 }), 'turns');
  check(g.lay(0) === 'lay' && g.lay(1) === 'lay' && g.lead === 0 && g.owed === 0, 'Relaxed: the head start is wrong');
  g.pieces[28] = { kind: 'ew', fixed: false, used: 0 };
  g.lay(2); g.lay(3);
  check(g.owed === TILE / 2 && g.at.done === TILE / 2, 'Relaxed: two pieces are not one street');
  g.lay(3);
  check(g.dug === 1 && g.at.cell === 28 && g.owed === TILE, 'Relaxed: digging up does not cost two turns');
  check(g.lay(4) === '' && g.state === 'lost' && g.length === 1, 'Relaxed: the parade does not stop at a gap');

  // The pieces: each kind twice in every 14, the same every time.
  for (const level of LEVELS) {
    const next = dealer(level);
    for (let i = 0; i < 70; i += 14) {
      const bag = Array.from({ length: 14 }, (_, j) => next(i + j));
      check(bag.filter(k => k.includes('>')).length === (level.oneWay ?? 0), `${level.id}: wrong number of one-way streets`);
      const plain = bag.map(k => (k.includes('>') ? PLAIN.find(p => p.includes(k[0]) && p.includes(k[2])) : k));
      for (const kind of PLAIN) check(plain.filter(k => k === kind).length === 2, `${level.id}: not two of ${kind}`);
    }
  }

  // ---------------------------------------------------------------- maps
  check(new Set(LEVELS.map(l => l.id)).size === LEVELS.length && LEVELS.length === PARTS.length * 4, 'Wrong number of towns, or an id twice');
  for (const level of LEVELS) {
    check(level.map.length === HIGH && level.map.every(row => row.length === WIDE && /^[.c#T^>v<NESW\-|+LF7J=Hudlr]+$/.test(row)), `${level.id}: bad map`);
    const game = new Game(level, 'clock');
    check(game.pieces.filter(p => p?.kind.startsWith('start')).length === 1 && game.pieces.filter(p => p && isEnd(p.kind)).length <= 1, `${level.id}: not one town hall`);
    check(game.ahead().cell >= 0, `${level.id}: the town hall faces a wall`);
  }

  // ---------------------------------------------------------------- damaged saves
  const first = LEVELS[0];
  for (const bad of [[first, 'clock', null, 0], [first, 'x', [[0, 1]], 1], [null, 'clock', [[0, 1]], 1], [first, 'clock', [], 0], [first, 'clock', [[0, 28]], 5],
    [first, 'clock', [[0, 999]], 5], [first, 'clock', [[5, 1]], 5], [first, 'clock', [[0, 1], ['a', 2]], 5], [first, 'clock', [[0, 1]], 1e9], [first, 'clock', [[0, 1]], 600000], [first, 'clock', [[0, 1.5]], 5]]) {
    check(resume(...bad) === null, `A damaged game loads: ${JSON.stringify(bad.slice(1))}`);
  }
  for (const id of ['day 2026-1-1', 'tour x 1', 'tour 5 0', 'first-steps', 5, null, 'day 2026-01-01/3']) check(!isTownId(id), `${id} counts as a made-up town`);

  // Made-up towns are the same everywhere and always. If this fails, past and present daily towns have changed.
  const PINS = { 'day 2026-12-30': 3130155403, 'day 2027-01-02': 1956421121, 'day 2027-01-03': 2870627261, 'tour 7 12': 1197540670 };
  for (const [id, pin] of Object.entries(PINS)) {
    const town = makeTown(id), next = dealer(town);
    check(town.id === id, `${id}: the town is called ${town.id}`);
    const print = hash(JSON.stringify([town.name, town.map, town.gates, town.goal, Array.from({ length: 40 }, (_, i) => next(i))]));
    check(print === pin, `${id} is not the town it was: ${print}`);
  }

  // ---------------------------------------------------------------- play
  const games = Number(process.argv[2]) || 20;
  const days = Array.from({ length: 14 }, (_, i) => `day 2027-03-${String(i + 1).padStart(2, '0')}`);
  const tour = Array.from({ length: 14 }, (_, i) => `tour 7 ${i + 1}`);
  const results = await spread(import.meta.url, [...LEVELS.map(l => l.id), ...days, ...tour].map(id => ({ id, games })));
  for (const pace of PACES) {
    console.log(`\n${pace === 'clock' ? 'ON THE CLOCK' : 'RELAXED'}   wins %, then games with 3 stars %, for each player; streets walked, crossings, pieces and seconds of the good one`);
    console.log(`${''.padEnd(22)}goal ${Object.keys(PLAYERS).map(n => n.padStart(10)).join('')}   streets  cross  laid  secs   score (stars at)`);
    for (const r of results) {
      const p = r.paces[pace].players;
      console.log(`${r.name.slice(0, 21).padEnd(22)}${String(r.goal).padStart(4)} ${Object.values(p).map(x => `${100 - x.stars[0]}/${x.stars[3]}`.padStart(10)).join('')}   ${String(p.good.length).padStart(7)}  ${p.good.crossings.toFixed(1).padStart(5)}  ${p.good.laid.toFixed(0).padStart(4)}  ${p.good.seconds.toFixed(0).padStart(4)}   ${p.good.score} ${p.expert.score} (${r.marks})`);
    }
  }
  const unproven = results.flatMap(r => PACES.filter(pace => !r.paces[pace].proof).map(pace => `${r.name} (${pace})`));
  console.log(`\n${Math.round((Date.now() - began) / 1000)} s`);
  check(!unproven.length, `Not shown to be winnable: ${unproven.join(', ')}`);
  console.log(`Every one of ${results.length} towns was won at both paces with the pieces it deals.`);
}
