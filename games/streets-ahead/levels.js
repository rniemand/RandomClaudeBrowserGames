// The towns of the season, and the maker of towns for each day and for the tour.
//
// A map is 9 wide and 7 high:
//   .  open ground      c  open ground with a crowd      #  house      T  tree
//   ^ > v <  town hall, by the side the parade leaves    N E S W  bandstand, by its open side
//   - | +  streets and a crossing    L F 7 J  bends      = H  town square, across or down
//   u d l r  one-way street up, down, left or right
// goal: streets the parade must walk. gates: rows and columns whose two ends are joined.
// On the clock: lead is the head start in seconds, secs the seconds for each street.
// Relaxed: start is the head start in pieces, per the pieces for each street.
// oneWay: how many of every 14 pieces are one-way.
// Never change an id: saves use it. Changing a map or an id changes the pieces or what fits, so run the check.

const PARTS = ['The Village', 'Old Town', 'Market Day', 'The Walled City', 'One-Way System', 'Festival Week'];

const LEVELS = [
  { id: 'first-steps', name: 'First Steps', goal: 8, lead: 25, secs: 8, start: 9, per: 3,
    tip: 'Lay the next street anywhere you like. Join them up so the parade can walk on from the town hall.',
    map: ['.........', '.........', '.........', '.>.......', '.........', '.........', '.........'] },
  { id: 'round-the-green', name: 'Round the Green', goal: 11, lead: 22, secs: 7.5, start: 9, per: 3,
    tip: 'A piece that does not fit now may fit later. Build ahead with it, away from the parade.',
    map: ['.........', '.v.......', '.........', '....T....', '.........', '.........', '.........'] },
  { id: 'three-cheers', name: 'Three Cheers', goal: 12, lead: 22, secs: 7, start: 8, per: 3,
    tip: 'Crowds are waiting. Lead the parade past them for 200 points each.',
    map: ['.........', '..c...c..', '.........', '>........', '.........', '....c....', '.........'] },
  { id: 'crossed-paths', name: 'Crossed Paths', goal: 15, lead: 20, secs: 7, start: 8, per: 3,
    tip: 'Take the parade over a crossing both ways for 300 points.',
    map: ['.........', '.........', '....c....', '....^....', '.........', '.c.....c.', '.........'] },

  { id: 'chimney-pots', name: 'Chimney Pots', goal: 13, lead: 20, secs: 7, start: 9, per: 3,
    tip: 'Houses stay where they are. Go round them.',
    map: ['.........', '..#...#..', '.........', '.>..#..c.', '.........', '..#...#..', '.........'] },
  { id: 'narrow-lanes', name: 'Narrow Lanes', goal: 15, lead: 20, secs: 6.5, start: 8, per: 3,
    map: ['...##....', '.........', '.##...#..', '......#c.', '.c.......', '...##....', '^......#.'] },
  { id: 'the-orchard', name: 'The Orchard', goal: 17, lead: 18, secs: 6.5, start: 8, per: 3,
    map: ['T.......T', '...T.....', '.c.....c.', '.....T...', '.T.......', '...c...T.', 'T...^...T'] },
  { id: 'church-street', name: 'Church Street', goal: 18, lead: 18, secs: 6, start: 8, per: 3,
    map: ['.........', '.##...##.', '.c.....c.', '...##>...', '.........', '.##.c.##.', '.........'] },

  { id: 'fountain-square', name: 'Fountain Square', goal: 14, lead: 18, secs: 6, start: 8, per: 3,
    tip: 'The parade goes round and round a square. That gives you time, and 100 points more.',
    map: ['.........', '.........', '....=....', '>........', '.........', '..H...H..', '.........'] },
  { id: 'old-cobbles', name: 'Old Cobbles', goal: 16, lead: 18, secs: 6, start: 8, per: 3,
    tip: 'Streets with grey cobbles were here before you. They cannot be dug up, but the parade can use them.',
    map: ['.........', '..F...7..', '.........', 'v...+....', '.........', '..L...J..', '.........'] },
  { id: 'fish-market', name: 'The Fish Market', goal: 18, lead: 17, secs: 5.5, start: 8, per: 3,
    map: ['....#....', '.c.....=.', '....|....', '.........', '.H..#..c.', '.........', '>...#....'] },
  { id: 'four-squares', name: 'Four Squares', goal: 20, lead: 16, secs: 5.5, start: 7, per: 3,
    map: ['.........', '..H...=..', '.........', '.c..^..c.', '.........', '..=...H..', '....#....'] },

  { id: 'through-the-gate', name: 'Through the Gate', goal: 15, lead: 18, secs: 6, start: 8, per: 3, gates: { rows: [3] },
    tip: 'Gates with the same letter are joined. Out of one, in at the other.',
    map: ['....#....', '....#....', '....#....', '..>.#....', '....#....', '....#....', '....#....'] },
  { id: 'back-gate', name: 'The Back Gate', goal: 17, lead: 17, secs: 5.5, start: 8, per: 3, gates: { cols: [2, 6] },
    map: ['.........', '....c....', '.........', '#.##.##.#', '.........', '.c.....c.', '....>....'] },
  { id: 'four-gates', name: 'Four Gates', goal: 20, lead: 16, secs: 5.5, start: 8, per: 3, gates: { rows: [1, 5], cols: [4] },
    map: ['..#...#..', '.........', '#...c...#', '..<...c..', '#.......#', '....c....', '..#...#..'] },
  { id: 'ring-of-walls', name: 'Ring of Walls', goal: 22, lead: 16, secs: 5, start: 8, per: 3, gates: { rows: [3], cols: [1, 7] },
    map: ['.........', '..H...c..', '....#....', '...#v#...', '.........', '..c...=..', '.........'] },

  { id: 'no-entry', name: 'No Entry', goal: 14, lead: 18, secs: 6, start: 8, per: 3, oneWay: 3,
    tip: 'One-way streets only work the way the arrow points. Each is worth 50 points more.',
    map: ['.........', '.........', '.........', '.>.......', '.........', '....c....', '.........'] },
  { id: 'this-way-please', name: 'This Way Please', goal: 17, lead: 17, secs: 5.5, start: 8, per: 3, oneWay: 3,
    map: ['.........', '..r...d..', '.........', '....#....', '.........', '..u...l..', '....>....'] },
  { id: 'wrong-way-round', name: 'Wrong Way Round', goal: 19, lead: 16, secs: 5.5, start: 8, per: 3, oneWay: 4, gates: { rows: [2] },
    map: ['...#.....', '.c.....c.', '.........', '..#...#..', '....<....', '.........', '.c..=..#.'] },
  { id: 'rush-hour', name: 'Rush Hour', goal: 21, lead: 16, secs: 5, start: 8, per: 3, oneWay: 4,
    map: ['.........', '.#..c..#.', '...H.....', '>........', '.....H...', '.#..c..#.', '.........'] },

  { id: 'the-bandstand', name: 'The Bandstand', goal: 13, lead: 20, secs: 6, start: 9, per: 3,
    tip: 'The parade must finish at the bandstand, but only after enough streets. Take the long way.',
    map: ['.........', '.>.......', '.........', '.........', '.........', '.......N.', '.........'] },
  { id: 'park-concert', name: 'Park Concert', goal: 17, lead: 18, secs: 5.5, start: 9, per: 3,
    map: ['T...c...T', '.........', '..T...T..', '....S....', '.........', '.T..c..T.', '>........'] },
  { id: 'last-rehearsal', name: 'Last Rehearsal', goal: 20, lead: 17, secs: 5, start: 9, per: 3, gates: { rows: [3] }, oneWay: 2,
    map: ['.........', '.c..#..W.', '....#....', '....#....', '....#....', '.>..#..c.', '.........'] },
  { id: 'the-grand-parade', name: 'The Grand Parade', goal: 25, lead: 17, secs: 5, start: 9, per: 3, gates: { cols: [4] }, oneWay: 2,
    map: ['.........', '.c.H.....', '.....#.c.', '>........', '.c.#.....', '.....=..N', '.........'] },
].map((level, i) => ({ ...level, part: Math.floor(i / 4), number: i + 1 }));

// ---------------------------------------------------------------- towns made up

// How a made-up town grows harder. Each step adds something, then the last one goes on.
const STEPS = [
  { goal: 12, lead: 22, secs: 7, start: 9, houses: 3, crowds: 2 },
  { goal: 14, lead: 20, secs: 6.5, start: 9, houses: 5, crowds: 3 },
  { goal: 15, lead: 20, secs: 6.5, start: 9, houses: 4, crowds: 2, squares: 2 },
  { goal: 16, lead: 18, secs: 6, start: 8, houses: 5, crowds: 3, gates: 1 },
  { goal: 17, lead: 18, secs: 6, start: 8, houses: 4, crowds: 3, squares: 1, oneWay: 3 },
  { goal: 18, lead: 18, secs: 5.5, start: 9, houses: 4, crowds: 3, squares: 1, end: true },
  { goal: 20, lead: 17, secs: 5.5, start: 8, houses: 6, crowds: 3, squares: 2, gates: 2, oneWay: 2 },
  { goal: 21, lead: 17, secs: 5, start: 9, houses: 4, crowds: 4, squares: 1, gates: 1, oneWay: 2, end: true },
];
// Monday is the easiest day, Sunday the hardest.
const WEEK = [7, 0, 1, 2, 3, 4, 5];

function stepFor(id) {
  const [kind, a, b] = id.split(' ');
  if (kind === 'day') {
    const [y, m, d] = a.split('-').map(Number);
    return STEPS[WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]];
  }
  const town = Number(b);
  if (town <= STEPS.length) return STEPS[town - 1];
  const more = town - STEPS.length;
  const step = STEPS[4 + (more - 1) % 4];
  return { ...step, goal: Math.min(28, step.goal + Math.ceil(more / 2)), secs: Math.max(3.5, step.secs - more * 0.25), lead: Math.max(12, step.lead - more) };
}

// 'day 2026-12-31' or 'tour <seed> <town>'
const isTownId = id => typeof id === 'string' && (/^day \d{4}-\d\d-\d\d$/.test(id) || /^tour \d{1,10} [1-9]\d{0,2}$/.test(id));

const TOWN_START = ['Upper', 'Lower', 'Little', 'Great', 'Much', 'Nether', 'Old', 'New', 'West', 'East', 'Long', 'Market'];
const TOWN_MIDDLE = ['Trum', 'Drum', 'Fan', 'Tuba', 'Bugle', 'Clap', 'Cheer', 'Baton', 'Flag', 'Whistle', 'Plume', 'Tootle'];
const TOWN_END = ['ton', 'ham', 'bury', 'ford', 'wick', 'by', 'stead', 'ley'];

const made = new Map();
// The same id gives the same town on every device. Simulated players must have won it at both paces.
function makeTown(id) {
  if (made.has(id)) return made.get(id);
  const step = stepFor(id);
  for (let turn = 0; ; turn++) {
    const level = sketch(`${id}/${turn}`, step);
    if (!level) continue;
    const wins = PACES.every(pace => ['a', 'b'].some(seed => new Player(new Game(level, pace), PLAYERS.good, seed).play().state === 'won'));
    if (!wins && turn < 200) continue;
    // The pieces still follow from the sketch that was won, not from the id alone.
    Object.assign(level, { deal: level.id, id, day: id.startsWith('day'), town: id.startsWith('tour') ? Number(id.split(' ')[2]) : 0 });
    made.set(id, level);
    return level;
  }
}

function sketch(id, step) {
  const chance = dice(hash(`streets-ahead town ${id}`));
  const cells = Array(CELLS).fill('.');
  const at = (x, y) => y * WIDE + x;
  const name = `${chance.pick(TOWN_START)} ${chance.pick(TOWN_MIDDLE)}${chance.pick(TOWN_END)}`;
  const level = { id, name, goal: step.goal, lead: step.lead, secs: step.secs, start: step.start, per: 3, oneWay: step.oneWay ?? 0 };
  const gates = { rows: [], cols: [] };
  for (let i = 0; i < (step.gates ?? 0); i++) {
    if ((i + chance.upTo(2)) % 2) gates.rows.push(chance.between(1, 5));
    else gates.cols.push(chance.between(1, 7));
  }
  gates.rows = [...new Set(gates.rows)];
  gates.cols = [...new Set(gates.cols)];
  level.gates = gates;
  // The ends of a gate stay free, and so does the cell in front of every open side.
  const free = new Set();
  for (const y of gates.rows) free.add(at(0, y)).add(at(8, y));
  for (const x of gates.cols) free.add(at(x, 0)).add(at(x, 6));
  const put = (mark, sides, inside) => {
    for (let i = 0; i < 40; i++) {
      const x = inside ? chance.between(1, 7) : chance.upTo(9), y = inside ? chance.between(1, 5) : chance.upTo(7);
      const cell = at(x, y);
      const doors = sides.map(side => beside(level, cell, side));
      if (cells[cell] !== '.' || free.has(cell) || doors.some(d => d < 0 || cells[d] !== '.')) continue;
      cells[cell] = mark;
      for (const d of doors) free.add(d);
      return cell;
    }
    return -1;
  };
  const side = chance.upTo(4);
  const hall = put('^>v<'[side], [side], false);
  if (hall < 0) return null;
  if (step.end) {
    const open = chance.upTo(4);
    const end = put('NESW'[open], [open], false);
    const apart = Math.abs(end % WIDE - hall % WIDE) + Math.abs(Math.floor(end / WIDE) - Math.floor(hall / WIDE));
    if (end < 0 || apart < 4) return null;
  }
  for (let i = 0; i < (step.squares ?? 0); i++) {
    if (chance.upTo(2)) put('=', [1, 3], true);
    else put('H', [0, 2], true);
  }
  for (let i = 0; i < step.houses; i++) put(chance.upTo(3) ? '#' : 'T', [], false);
  for (let i = 0; i < step.crowds; i++) put('c', [], true);
  level.map = Array.from({ length: HIGH }, (_, y) => cells.slice(y * WIDE, (y + 1) * WIDE).join(''));
  return level;
}
