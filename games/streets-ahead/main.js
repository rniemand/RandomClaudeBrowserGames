// The page: the first screen, a town being played, dialogs and saving.

const GAP = 0.34;            // between two of the band, in cells
const MOVES = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const PIECE_NAMES = { ns: 'street down', ew: 'street across', ne: 'bend up and right', es: 'bend right and down', sw: 'bend down and left', nw: 'bend up and left', x: 'crossing' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const pad2 = n => String(n).padStart(2, '0');
const dayText = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
const today = () => dayText(new Date());

// ---------------------------------------------------------------- saving

const slot = new SaveSlot('streets-ahead-save');
const save = { version: 1, sound: true, music: true, pace: 'clock', best: {}, days: {}, tour: {}, run: {}, open: null };
const isScore = n => Number.isInteger(n) && n >= 0 && n < 1e6;
const isPlain = o => !!o && typeof o === 'object' && !Array.isArray(o);

// Takes the better of each lasting result.
function takeResults(data) {
  const better = (into, from) => {
    for (const pace of PACES) if (isScore(from?.[pace])) into[pace] = Math.max(into[pace] ?? 0, from[pace]);
  };
  for (const { id } of LEVELS) if (isPlain(data.best) && isPlain(data.best[id])) better(save.best[id] ??= {}, data.best[id]);
  if (isPlain(data.days)) for (const [day, result] of Object.entries(data.days)) {
    if (/^\d{4}-\d\d-\d\d$/.test(day) && isPlain(result)) better(save.days[day] ??= {}, result);
  }
  for (const pace of PACES) {
    const tour = isPlain(data.tour) && data.tour[pace];
    if (isPlain(tour) && isScore(tour.score) && isScore(tour.towns) && tour.score > (save.tour[pace]?.score ?? 0)) save.tour[pace] = { score: tour.score, towns: tour.towns };
  }
}
const isRun = run => isPlain(run) && isTownId(`tour ${run.seed} ${run.town}`) && isScore(run.total);

function loadSave() {
  const data = slot.read();
  if (!data) return;
  save.sound = data.sound !== false;
  save.music = data.music !== false;
  if (PACES.includes(data.pace)) save.pace = data.pace;
  takeResults(data);
  for (const pace of PACES) if (isPlain(data.run) && isRun(data.run[pace])) save.run[pace] = { seed: data.run[pace].seed, town: data.run[pace].town, total: data.run[pace].total };
  if (isPlain(data.open)) save.open = data.open;
}
const store = () => slot.write(save, takeResults);

const bestOf = id => { const b = save.best[id]; return b ? Math.max(b.clock ?? -1, b.turns ?? -1) : -1; };
const starsOf = level => { const best = bestOf(level.id); return best < 0 ? 0 : 1 + starMarks(level).filter(m => best >= m).length; };
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
// The first two towns not yet won are open, so nobody is stuck at one.
const openTowns = () => {
  const left = LEVELS.filter(l => bestOf(l.id) < 0);
  return new Set([...LEVELS.filter(l => bestOf(l.id) >= 0), ...left.slice(0, 2)]);
};
const levelOf = id => LEVELS.find(l => l.id === id) ?? (isTownId(id) ? makeTown(id) : null);

function streak() {
  const day = new Date();
  day.setHours(12);
  if (!save.days[dayText(day)]) day.setDate(day.getDate() - 1);
  let n = 0;
  for (; save.days[dayText(day)]; n++) day.setDate(day.getDate() - 1);
  return n;
}

// ---------------------------------------------------------------- state

loadSave();
const band = new Band();
band.on = save.sound;
band.music = save.music;
band.listen();

const view = new View();
const troupe = new Troupe();
const canvas = $('board'), ctx = canvas.getContext('2d');
let game = null;
let left = 0;               // time not yet played, in seconds
let size = 50, margin = 0;  // of a cell in pixels, and the edge of the board in cells
let point = -1;             // the cell under the mouse or finger
let cursor = -1;            // the cell chosen by keys
let holding = false;        // a press that has not been let go
let waiting = -1;           // a cell pressed while the diggers were busy
let clock = 0;              // for things that move by themselves
let pops = [], paper = [], cheers = new Map();
let ending = 0;             // seconds until the result is shown
let wasLow = false;
let sure = false;           // quick march was pressed once while the way is too short

// ---------------------------------------------------------------- the first screen

function showHome() {
  keepOpen();
  game = null;
  $('home').hidden = false;
  $('game').hidden = true;
  drawHome();
}

function drawHome() {
  for (const b of document.querySelectorAll('[data-pace]')) {
    const on = b.dataset.pace === save.pace;
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1;
  }
  for (const b of document.querySelectorAll('.sound')) b.setAttribute('aria-pressed', save.sound);
  for (const b of document.querySelectorAll('.music')) b.setAttribute('aria-pressed', save.music);
  const open = openTowns();
  const next = LEVELS.find(l => bestOf(l.id) < 0);
  const underWay = save.open && resumeOpen();
  const say = (id, title, text) => { const b = $(id); b.children[0].textContent = title; b.children[1].textContent = text; };
  if (underWay) say('season', 'Go on', `${underWay.level.name}, ${underWay.length} of ${underWay.level.goal} streets walked`);
  else if (next) say('season', next.number === 1 ? 'Start the season' : 'Next town', `${next.number}. ${next.name}`);
  else say('season', 'Season complete', 'Play any town again for more stars');
  const done = save.days[today()]?.[save.pace], days = streak();
  say('today', "Today's parade", `${done === undefined ? 'The same town for everybody' : `Best today ${done.toLocaleString()}`}${days > 1 ? `. ${days} days in a row` : ''}`);
  const run = save.run[save.pace], best = save.tour[save.pace];
  say('tour', 'On tour', run ? `Town ${run.town}, ${run.total.toLocaleString()} points so far` : best ? `Best ${best.score.toLocaleString()}, ${plural(best.towns, 'town')}` : 'Town after town until one goes wrong');
  $('towns').replaceChildren(...PARTS.map((part, p) => element('div', {}, element('h3', {}, part), element('ul', {}, ...LEVELS.filter(l => l.part === p).map(level => {
    const stars = starsOf(level), can = open.has(level);
    const b = element('button', { disabled: !can, className: level === next ? 'next' : '', title: level.name, onclick: () => visit(level) }, String(level.number), element('span', {}, can ? starText(stars) : 'Locked'));
    b.setAttribute('aria-label', `Town ${level.number}, ${level.name}, ${can ? plural(stars, 'star') : 'locked'}`);
    return element('li', {}, b);
  })))));
}

// The band marches along the top.
function drawBand() {
  const strip = $('band'), dpr = Math.min(3, devicePixelRatio || 1);
  const w = strip.clientWidth, h = strip.clientHeight;
  if (strip.width !== Math.round(w * dpr) || strip.height !== Math.round(h * dpr)) { strip.width = Math.round(w * dpr); strip.height = Math.round(h * dpr); }
  const c = strip.getContext('2d'), s = 104 * dpr;
  c.fillStyle = '#7fcb66';
  c.fillRect(0, 0, strip.width, strip.height);
  c.fillStyle = COLORS.kerb;
  c.fillRect(0, 34 * dpr, strip.width, 58 * dpr);
  c.fillStyle = COLORS.walked;
  c.fillRect(0, 40 * dpr, strip.width, 46 * dpr);
  const many = Math.ceil(w / 38) + 2, shift = calm.matches ? 0 : clock * 22 % (38 * 3);
  for (let i = many + 3; i >= 0; i--) troupe.draw(c, i + 1, (w - i * 38 + shift) * dpr, 80 * dpr, s, calm.matches ? 0 : clock * 4);
}

// ---------------------------------------------------------------- a town

function begin(level) {
  start(new Game(level, save.pace));
}
// Goes on with a town that was left half way, or begins it.
function visit(level) {
  const made = save.open?.id === level.id && save.open.pace === save.pace && resumeOpen();
  if (!made) return begin(level);
  start(made);
  if (made.pace === 'clock') pause();
}
function beginTour() {
  const run = save.run[save.pace] ??= { seed: Math.floor(Math.random() * 1e9), town: 1, total: 0 };
  visit(levelOf(`tour ${run.seed} ${run.town}`));
}
function resumeOpen() {
  const o = save.open;
  const made = resume(levelOf(o.id), o.pace, o.log, o.ticks);
  // A town of a tour that is over, or one stored by an older version of the game.
  const run = save.run[o.pace];
  if (made?.level.town && !(run && made.level.id === `tour ${run.seed} ${run.town}`)) return save.open = null;
  if (!made) save.open = null;
  return made;
}

function start(made) {
  game = made;
  save.open = null;
  left = ending = 0;
  point = cursor = waiting = -1;
  holding = wasLow = sure = false;
  pops = [];
  paper = [];
  cheers = new Map();
  $('home').hidden = true;
  $('game').hidden = false;
  const { level } = game;
  write('name', level.day ? "Today's parade" : level.town ? `Town ${level.town}: ${level.name}` : `${level.number}. ${level.name}`);
  fit();
  drawRow();
  drawStats();
  canvas.focus({ preventScroll: true });
  write('news', `${level.name}. Walk ${level.goal} streets. ${level.tip ?? ''}`);
}

// Keeps a game under way in the save.
function keepOpen() {
  if (game && game.state === 'play' && game.log.length) save.open = { id: game.level.id, pace: game.pace, log: game.log, ticks: game.ticks };
  if (game) store();
}

function fit() {
  if (!game) return;
  const was = view.side;
  view.side = innerHeight > innerWidth;
  if (was !== view.side) point = -1;
  // The row first, since it takes room from the board.
  const tall = view.side, big = tall ? Math.min(78, innerWidth * 0.18) : Math.min(104, innerHeight * 0.19);
  const small = big * 0.78;
  $('row').replaceChildren(...Array.from({ length: SEEN }, (_, i) => {
    const c = element('canvas');
    const s = i ? small : big;
    c.style.width = c.style.height = `${s}px`;
    c.width = c.height = Math.round(s * Math.min(3, devicePixelRatio || 1));
    return element('li', {}, c);
  }));
  const { gates } = game.level;
  margin = gates && (gates.rows?.length || gates.cols?.length) ? 0.32 : 0.06;
  const place = $('place').getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  size = Math.max(20, Math.floor(Math.min(place.width / (view.cols + 2 * margin), place.height / (view.rows + 2 * margin), 110)));
  const w = Math.round(size * (view.cols + 2 * margin)), h = Math.round(size * (view.rows + 2 * margin));
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  drawRow();
}

const kindName = kind => {
  if (!isOneWay(kind)) return PIECE_NAMES[kind];
  const words = ['up', 'right', 'down', 'left'];
  return `one-way street from ${words[view.turn(SIDES.indexOf(kind[0]))]} to ${words[view.turn(SIDES.indexOf(kind[2]))]}`;
};
const nameInView = kind => {
  if (!view.side || kind === 'x' || isOneWay(kind)) return kindName(kind);
  const turned = LINKS[kind][0].map(view.turn);
  return PIECE_NAMES[PLAIN.find(k => k !== 'x' && turned.every(s => LINKS[k][0].includes(s)))];
};

function drawRow() {
  [...$('row').children].forEach((li, i) => {
    const kind = game.next(i), c = li.firstChild.getContext('2d'), s = li.firstChild.width;
    c.setTransform(s, 0, 0, s, s / 2, s / 2);
    drawGround(c, i, 0);
    drawStreet(c, kind, view.turn, false);
    li.setAttribute('aria-label', nameInView(kind));
  });
}

const DEAD_ENDS = { wall: 'The street leads out of town.', blocked: 'The street leads into a house or tree.', turned: 'The next street does not join up.' };

function drawStats() {
  const { level, length } = game;
  const front = game.ahead(), ready = front.streets.length;
  write('length', `${length} / ${level.goal}`);
  $('bar').firstElementChild.style.width = `${Math.min(100, length * 100 / level.goal)}%`;
  write('ready', String(ready));
  write('score', game.score.toLocaleString());
  const low = game.log.length > 0 && game.walking && !game.quick && ready < 2 && front.why !== 'end' && game.state === 'play';
  $('ahead').classList.toggle('low', low);
  if (low && !wasLow) band.play('low');
  wasLow = low;
  $('quick').classList.toggle('main', enough(front));
  $('quick').disabled = !game.log.length || game.quick || game.state !== 'play';
  let text;
  if (game.state !== 'play') text = '';
  else if (sure) text = 'Too short to win yet, and there is no way back. Press again to go anyway.';
  else if (game.quick) text = `Quick march! ${POINTS.quick} points more for every street.`;
  else if (!game.log.length) text = level.tip ?? (level.day ? `${level.name}. Lay a street to begin.` : 'Lay a street to begin.');
  else if (game.busy) text = 'Digging up the old street.';
  else if (front.why && front.why !== 'end') text = `${DEAD_ENDS[front.why]} ${front.streets.some(s => game.can(s.cell)) || game.can(front.wrong) ? 'Dig up a street that is still empty.' : ''}`;
  else if (game.lead) text = game.pace === 'clock' ? `The parade leaves in ${Math.ceil(game.lead / TICKS)} s.` : `The parade leaves after ${plural(game.lead, 'more street')}.`;
  else if (game.hasEnd) text = length + ready >= level.goal ? 'Far enough. Now lead them to the bandstand.' : `${plural(level.goal - length - ready, 'more street')} before the bandstand.`;
  else if (length + ready >= level.goal) text = 'Far enough! Every further street is worth more points.';
  else text = `${plural(level.goal - length - ready, 'more street')} to lay in line.`;
  write('line', text);
}

// ---------------------------------------------------------------- playing

function press(cell) {
  if (!game || game.state !== 'play' || cell < 0) return;
  if (game.busy) {
    waiting = game.can(cell) ? cell : -1;
    return;
  }
  const kind = game.next(), how = game.lay(cell);
  if (!how) {
    if (game.state === 'play') band.play('no');
    return;
  }
  sure = false;
  band.play(how);
  if (how === 'dig') pop(cell, String(POINTS.dig));
  write('news', `Laid ${nameInView(kind)}. Next: ${nameInView(game.next())}.`);
  drawRow();
  drawStats();
  keepOpen();
}

// Whether the streets that are ready win the town.
const enough = front => game.length + front.streets.length >= game.level.goal && (!game.hasEnd || front.why === 'end');

function quickMarch() {
  if (!game || game.quick || !game.log.length || game.state !== 'play') return;
  if (!sure && !enough(game.ahead())) {
    sure = true;
    drawStats();
    return;
  }
  sure = false;
  if (!game.quickMarch()) return;
  band.play('quick');
  drawStats();
  keepOpen();
}

const pop = (cell, text) => pops.push({ cell, text, age: 0 });
function confetti(cell, many) {
  if (calm.matches) return;
  const [x, y] = view.xy(cell);
  for (let i = 0; i < many; i++) {
    const a = Math.random() * 6.3, v = 0.6 + Math.random() * 2.2;
    paper.push({ x: x + 0.5, y: y + 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, spin: Math.random() * 6, life: 0.9 + Math.random() * 0.9, color: ['#e2342d', '#ffd23f', '#1f4fa3', '#fffbea', '#b35bb0'][i % 5] });
  }
}

function readEvents() {
  const points = new Map();
  for (const e of game.events) {
    if (e.points) points.set(e.cell, (points.get(e.cell) ?? 0) + e.points);
    if (e.what === 'street') band.play('step', game.length);
    else if (e.what === 'crowd') { band.play('crowd'); cheers.set(e.cell, 2.5); confetti(e.cell, 24); }
    else if (e.what === 'crossing') { band.play('crossing'); confetti(e.cell, 24); }
    else if (e.what === 'goal') { band.play('goal'); confetti(e.cell, 50); write('news', 'Far enough!'); }
    else if (e.what === 'won' || e.what === 'lost') {
      band.play(e.what);
      if (e.what === 'won') for (const t of game.trail) if (Math.random() < 0.4) confetti(t.cell, 10);
      ending = e.what === 'won' ? 1.8 : 1.3;
    }
  }
  for (const [cell, n] of points) pop(cell, `+${n}`);
  if (game.events.length) drawStats();
  game.events = [];
}

function tick(dt) {
  clock += dt;
  if (!game) {
    if (!dialogOpen()) drawBand();
    return;
  }
  if (dialogOpen()) return;
  if (game.state === 'play') {
    left += dt;
    const lead = Math.ceil(game.lead / TICKS), busy = game.busy;
    while (left >= 1 / TICKS && game.state === 'play') {
      left -= 1 / TICKS;
      game.step();
    }
    if (busy && !game.busy) {
      const cell = waiting;
      waiting = -1;
      if (cell >= 0) press(cell);
      drawStats();
    }
    if (lead !== Math.ceil(game.lead / TICKS)) drawStats();
    if (game.log.length && game.walking && (game.pace === 'clock' || game.quick || game.owed)) band.march(dt, { quick: game.quick, length: game.length, goal: game.level.goal });
  }
  readEvents();
  for (const p of pops) p.age += dt;
  pops = pops.filter(p => p.age < 1.1);
  for (const p of paper) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4 * dt; p.vx *= 1 - dt; p.life -= dt; p.spin += dt * 7; }
  paper = paper.filter(p => p.life > 0);
  for (const [cell, t] of cheers) if (t > dt) cheers.set(cell, t - dt); else cheers.delete(cell);
  drawBoard();
  if (ending && game.state !== 'play') {
    ending -= dt;
    if (ending <= 0) { ending = 0; finish(); }
  }
}

// ---------------------------------------------------------------- drawing the board

function drawBoard() {
  const dpr = canvas.width / parseFloat(canvas.style.width), s = size * dpr;
  const edge = margin * s;
  const at = cell => { const [x, y] = view.xy(cell); return [edge + (x + 0.5) * s, edge + (y + 0.5) * s]; };
  const on = cell => { const [x, y] = at(cell); ctx.setTransform(s, 0, 0, s, x, y); };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0f2c5c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { pieces, ground, level } = game;

  // How much of each street is walked.
  const walked = new Map();
  for (const t of game.trail) {
    if (t.from < 0) continue;
    const parts = walked.get(t.cell) ?? walked.set(t.cell, []).get(t.cell);
    parts[t.link] = { from: view.turn(t.from), part: t.done / t.cost };
  }
  for (let cell = 0; cell < CELLS; cell++) {
    on(cell);
    drawGround(ctx, ...view.xy(cell));
    const piece = pieces[cell];
    if (ground[cell] === 'house') drawHouse(ctx, cell);
    else if (ground[cell] === 'tree') drawTree(ctx, cell);
    if (ground[cell] === 'crowd') drawCrowd(ctx, cell, cheers.get(cell));
    if (piece?.kind.startsWith('start:')) drawHall(ctx, view.turn(sideOf(piece.kind)));
    else if (piece && isEnd(piece.kind)) drawStand(ctx, view.turn(sideOf(piece.kind)), calm.matches ? 0 : Math.sin(clock * 4) * 0.01);
    else if (piece) drawStreet(ctx, piece.kind, view.turn, piece.fixed, walked.get(cell));
  }
  // Gates
  const letters = 'ABCD';
  let n = 0;
  const gate = (cell, side) => { on(cell); drawGate(ctx, view.turn(side), letters[n], margin); };
  for (const y of level.gates?.rows ?? []) { gate(y * WIDE, 3); gate(y * WIDE + WIDE - 1, 1); n++; }
  for (const x of level.gates?.cols ?? []) { gate(x, 0); gate((HIGH - 1) * WIDE + x, 2); n++; }

  // The way ahead: small arrows, and the place where the next street belongs.
  const front = game.ahead();
  if (game.state === 'play') {
    ctx.strokeStyle = COLORS.red;
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const { cell, from, out } of front.streets) {
      if (isOneWay(pieces[cell].kind)) continue;
      on(cell);
      const a = view.turn(from), b = view.turn(out), square = isSquare(pieces[cell].kind);
      for (const t of square ? [0.02] : pieces[cell].kind === 'x' ? [0.2] : [0.5]) {
        const [x, y] = spot(a, b, t), [p, q] = spot(a, b, t + 0.02);
        const l = Math.hypot(p - x, q - y), dx = (p - x) / l * 0.08, dy = (q - y) / l * 0.08;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(x - dx - dy, y - dy + dx);
        ctx.lineTo(x + dx, y + dy);
        ctx.lineTo(x - dx + dy, y - dy - dx);
        ctx.stroke();
      }
    }
    const beat = calm.matches ? 0 : Math.sin(clock * 5) * 0.02;
    if (front.cell >= 0) {
      on(front.cell);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 0.05;
      ctx.setLineDash([0.16, 0.1]);
      ctx.strokeRect(-0.42 - beat, -0.42 - beat, 0.84 + 2 * beat, 0.84 + 2 * beat);
      ctx.setLineDash([]);
      const [x, y] = STEP[view.turn(front.from)];
      ctx.fillStyle = COLORS.ink;
      ctx.beginPath();
      ctx.moveTo(x * 0.12, y * 0.12);
      ctx.lineTo(x * 0.36 + y * 0.17, y * 0.36 + x * 0.17);
      ctx.lineTo(x * 0.36 - y * 0.17, y * 0.36 - x * 0.17);
      ctx.fill();
    } else if (front.why !== 'end') {
      on(front.last);
      const [x, y] = STEP[view.turn(front.out)];
      disc(ctx, x * 0.42, y * 0.42, 0.17, COLORS.white);
      ctx.strokeStyle = COLORS.red;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      for (const k of [-1, 1]) { ctx.moveTo(x * 0.42 - 0.08, y * 0.42 - 0.08 * k); ctx.lineTo(x * 0.42 + 0.08, y * 0.42 + 0.08 * k); }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  drawParade(at, s);

  // The town hall counts down.
  if (game.state === 'play' && game.lead && !game.quick) {
    on(game.trail[0].cell);
    ctx.fillStyle = COLORS.white;
    ctx.font = '700 .44px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.pace === 'clock' ? Math.ceil(game.lead / TICKS) : game.lead, -0.01, 0.02);
  }

  // The next piece where it would go.
  const aim = point >= 0 ? point : cursor;
  if (aim >= 0 && game.state === 'play') {
    on(aim);
    const can = game.can(aim);
    if (can) {
      ctx.globalAlpha = can === 'dig' ? 0.85 : 0.7;
      if (can === 'dig') drawGround(ctx, 0, 0);
      drawStreet(ctx, game.next(), view.turn, false);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = can ? COLORS.white : COLORS.red;
    ctx.lineWidth = 0.07;
    ctx.strokeRect(-0.47, -0.47, 0.94, 0.94);
    if (can === 'dig') label(0, -0.34, String(POINTS.dig), 0.26);
  }

  for (const p of pops) {
    on(p.cell);
    ctx.globalAlpha = Math.min(1, (1.1 - p.age) * 3);
    label(0, -0.25 - (calm.matches ? 0 : p.age * 0.4), p.text, 0.34);
    ctx.globalAlpha = 1;
  }
  for (const p of paper) {
    ctx.setTransform(s, 0, 0, s, edge + p.x * s, edge + p.y * s);
    ctx.rotate(p.spin);
    ctx.fillStyle = p.color;
    ctx.fillRect(-0.04, -0.025, 0.08, 0.05);
  }
}

function label(x, y, text, high) {
  ctx.font = `700 ${high}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = high * 0.3;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = COLORS.white;
  ctx.fillText(text, x, y);
}

// The whole parade, from its leader back to the town hall.
function drawParade(at, s) {
  if (!game.walking || !game.log.length) return;
  const folk = [], { trail } = game;
  let i = 0, back = 0;        // back: how far the next of the band is behind the front of this street
  const beat = calm.matches ? 0 : clock * (game.quick ? 9 : 4);
  for (let k = trail.length - 1; k > 0; k--) {
    const t = trail[k], long = t.cost / TILE;
    const front = t.done / TILE;
    const square = isSquare(game.pieces[t.cell].kind);
    for (; back < front; back += GAP, i++) {
      const [x, y] = spot(view.turn(t.from), view.turn(t.out), (front - back) / long, square);
      const [cx, cy] = at(t.cell);
      folk.push([cx + x * s, cy + y * s, i]);
    }
    back -= front;
  }
  folk.sort((a, b) => a[1] - b[1]);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const moving = game.state === 'play' && (game.pace === 'clock' || game.quick || game.owed);
  for (const [x, y, n] of folk) troupe.draw(ctx, n, x, y + s * 0.12, s, moving || game.state === 'won' ? beat : 0);
}

// ---------------------------------------------------------------- dialogs

let onEscape = null;
// acts: [text, what it does], the first is the main one.
function ask(title, body, acts, { hide = false, escape = acts[0][1] } = {}) {
  write('boxTitle', title);
  $('boxBody').replaceChildren(...body);
  $('boxActs').replaceChildren(...acts.map(([text, act], i) => element('button', { className: i ? '' : 'main', autofocus: !i, onclick: () => { $('box').close(); act(); } }, text)));
  $('box').classList.toggle('hide', hide);
  onEscape = escape;
  if (!$('box').open) $('box').showModal();
  $('boxActs').firstChild.focus();
}
const text = (words, className = '') => element('p', { className }, words);

function pause() {
  if (!game || game.state !== 'play' || dialogOpen()) return;
  keepOpen();
  const { level } = game;
  const again = () => (level.town ? loseTour() : begin(level));
  ask(game.log.length ? 'Paused' : level.name, [text(`Walk ${level.goal} streets${game.hasEnd ? ' and finish at the bandstand' : ''}. ${level.town ? '' : `${starMarks(level).map(n => n.toLocaleString()).join(' points for two stars, ')} for three.`}`)], [
    ['Go on', () => canvas.focus()],
    [level.town ? 'End the tour' : 'Start again', again],
    ['Leave', showHome],
    [save.sound ? 'Sound off' : 'Sound on', () => { toggleSound(); pause(); }],
    [save.music ? 'Music off' : 'Music on', () => { toggleMusic(); pause(); }],
  ], { hide: game.pace === 'clock' && game.log.length > 0 });
}

const WHY = {
  gap: 'There was no street to walk on.', wall: 'The street led out of town.', blocked: 'The street led into a house or tree.',
  turned: 'The next street did not join up.', oneWay: 'The next street was one-way, the wrong way.', end: 'They reached the bandstand.',
};
const ROWS = [['street', 'Streets walked'], ['quick', 'In quick march'], ['crossing', 'Crossed both ways'], ['crowd', 'Crowds passed'], ['square', 'Squares'], ['oneWay', 'One-way streets'], ['dig', 'Dug up'], ['unused', 'Streets left over']];

function table() {
  return element('table', {}, element('tbody', {}, ...ROWS.filter(([key]) => game.points[key]).map(([key, name]) =>
    element('tr', {}, element('td', {}, name), element('td', {}, game.points[key].toLocaleString()))),
  element('tr', {}, element('td', {}, 'Score'), element('td', {}, game.score.toLocaleString()))));
}

function loseTour() {
  const run = save.run[save.pace === game.pace ? save.pace : game.pace];
  const pace = game.pace, total = run.total + (game.state === 'play' ? 0 : game.score), towns = run.town - 1;
  const best = total > (save.tour[pace]?.score ?? 0);
  if (best) save.tour[pace] = { score: total, towns };
  delete save.run[pace];
  save.open = null;
  store();
  const detail = game.state === 'play' ? [] : [text(`${WHY[game.why]} ${game.length} of ${game.level.goal} streets.`), table()];
  game.state = 'lost';
  ask('The tour is over', [...detail, text(`${plural(towns, 'town')} done, ${total.toLocaleString()} points.${best && total ? ' Your best tour yet!' : ''}`)], [['New tour', beginTour], ['All towns', showHome]], { escape: showHome });
}

function finish() {
  const { level, pace, score, state } = game;
  save.open = null;
  const won = state === 'won';
  const missing = level.goal - game.length;
  const short = missing > 0 ? `They walked ${game.length} of ${level.goal} streets.` : 'They walked far enough, but did not finish at the bandstand.';
  if (level.town) {
    if (!won) return loseTour();
    const run = save.run[pace];
    run.total += score;
    run.town++;
    store();
    return ask(`${level.name} loved it`, [table(), text(`${run.total.toLocaleString()} points on this tour.`)], [[`On to town ${run.town}`, beginTour], ['Leave', showHome]], { escape: showHome });
  }
  if (!won) {
    store();
    return ask('The parade is stuck', [text(`${WHY[game.why]} ${short}`), text('The same pieces come again next time.')], [['Try again', () => begin(level)], ['All towns', showHome]], { escape: showHome });
  }
  const results = level.day ? save.days[level.id.slice(4)] ??= {} : save.best[level.id] ??= {};
  const before = results[pace];
  results[pace] = Math.max(before ?? 0, score);
  store();
  const marks = starMarks(level), stars = game.stars;
  const more = stars < 3 ? `${stars + 1} stars at ${marks[stars - 1].toLocaleString()} points.` : '';
  const body = [text(starText(stars), 'stars'), table(), text(`${before !== undefined && score > before ? `Beats your best of ${before.toLocaleString()}. ` : ''}${more}`)];
  body[0].setAttribute('role', 'img');
  body[0].setAttribute('aria-label', plural(stars, 'star'));
  const next = level.number && LEVELS[level.number];
  const acts = [['Play again', () => begin(level)], ['All towns', showHome]];
  if (level.day) acts.unshift(['Copy result', () => copyResult(level, stars)]);
  if (next) acts.unshift(['Next town', () => begin(next)]);
  ask(level.number === LEVELS.length ? 'The season is over. Bravo!' : 'What a parade!', body, acts, { escape: showHome });
}

async function copyResult(level, stars) {
  const words = `Streets Ahead ${level.id.slice(4)} (${game.pace === 'clock' ? 'on the clock' : 'taking my time'})\n${starText(stars)} ${game.score.toLocaleString()} points, ${plural(game.length, 'street')}, ${plural(game.crossings, 'crossing')}`;
  let done = false;
  try { await navigator.clipboard.writeText(words); done = true; } catch { /* Not allowed here: show it instead. */ }
  ask(done ? 'Copied' : 'Your result', [text(words)], [['Play again', () => begin(level)], ['All towns', showHome]], { escape: showHome });
}

function help() {
  const list = items => element('ul', {}, ...items.map(i => element('li', {}, i)));
  ask('How to play', [
    list([
      'Press a cell to lay the next street from the row. They come in a fixed order, and you see five.',
      'Join them up from the town hall. The parade leaves after a short wait, and stops for good where the street ends.',
      'Walk the number of streets the town asks for to win.',
      `Laying on an empty street digs it up. That costs ${-POINTS.dig} points and some time.`,
      'Quick march sends the parade off at a run. It cannot be stopped, but every street it still has to walk is worth 50 points more. So press it while many streets lie ahead.',
    ]),
    element('table', {}, element('tbody', {}, ...[['Street', POINTS.street], ['Crossing, the second way', POINTS.crossing], ['Crowd', POINTS.crowd], ['Square', POINTS.square], ['One-way street', POINTS.oneWay], ['Street never walked', POINTS.unused]].map(([a, b]) => element('tr', {}, element('td', {}, a), element('td', {}, String(b)))))),
    element('p', { className: 'keys' }, 'Keys: arrows and Enter lay a street, Q is quick march, P pauses, R starts again, M turns sound off.'),
  ], [['Got it', () => {}]]);
}

// ---------------------------------------------------------------- input

function toggleSound() { save.sound = !save.sound; band.setOn(save.sound); store(); drawHome(); }
function toggleMusic() { save.music = band.music = !save.music; store(); drawHome(); }

const cellOf = e => {
  const r = canvas.getBoundingClientRect();
  return view.cellAt(Math.floor((e.clientX - r.left) / size - margin), Math.floor((e.clientY - r.top) / size - margin));
};
// A piece is laid when the press ends, so a finger can slide to the right cell first, or off the board to change its mind.
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return;
  holding = true;
  cursor = -1;
  point = cellOf(e);
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A made-up press in a test has no pointer. */ }
});
canvas.addEventListener('pointermove', e => { if (e.isPrimary && (holding || e.pointerType === 'mouse')) { point = cellOf(e); if (point >= 0) cursor = -1; } });
canvas.addEventListener('pointerup', e => {
  if (!e.isPrimary || !holding) return;
  holding = false;
  const cell = cellOf(e);
  point = e.pointerType === 'mouse' ? cell : -1;
  press(cell);
});
for (const type of ['pointercancel', 'pointerleave']) canvas.addEventListener(type, () => { if (type === 'pointercancel') holding = false; if (!holding) point = -1; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  if (!game) {
    if (e.code === 'KeyM') toggleSound();
    return;
  }
  const move = MOVES[e.code];
  if (move) {
    e.preventDefault();
    const now = cursor >= 0 ? cursor : point >= 0 ? point : game.ahead().cell;
    point = -1;
    if (cursor < 0 && now === game.ahead().cell) { cursor = now; if (now >= 0) return; }
    const [x, y] = view.xy(Math.max(0, now));
    cursor = view.cellAt((x + move[0] + view.cols) % view.cols, (y + move[1] + view.rows) % view.rows);
    return;
  }
  if (e.repeat) return;
  if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.target.closest('button')) {
    e.preventDefault();
    if (cursor < 0) cursor = game.ahead().cell;
    else press(cursor);
  } else if (e.code === 'KeyQ') quickMarch();
  else if (e.code === 'KeyP' || e.code === 'Escape') pause();
  else if (e.code === 'KeyR' && !game.level.town && game.state === 'play') begin(game.level);
  else if (e.code === 'KeyM') toggleSound();
});

$('box').addEventListener('cancel', e => { e.preventDefault(); $('box').close(); onEscape?.(); });
$('menu').onclick = pause;
$('quick').onclick = () => { quickMarch(); canvas.focus(); };
$('help').onclick = help;
$('season').onclick = () => {
  const made = save.open && resumeOpen();
  if (made) {
    save.pace = made.pace;
    return visit(made.level);
  }
  const next = LEVELS.find(l => bestOf(l.id) < 0);
  if (next) begin(next);
  else $('towns').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
};
$('today').onclick = () => visit(levelOf(`day ${today()}`));
$('tour').onclick = beginTour;
for (const b of document.querySelectorAll('.sound')) b.onclick = toggleSound;
for (const b of document.querySelectorAll('.music')) b.onclick = toggleMusic;
for (const b of document.querySelectorAll('[data-pace]')) b.onclick = () => { save.pace = b.dataset.pace; store(); drawHome(); };
$('pace').addEventListener('keydown', e => {
  if (!/^Arrow/.test(e.code)) return;
  e.preventDefault();
  save.pace = PACES[1 - PACES.indexOf(save.pace)];
  store();
  drawHome();
  document.querySelector(`[data-pace=${save.pace}]`).focus();
});

addEventListener('resize', fit);
addEventListener('pagehide', keepOpen);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (game?.pace === 'clock' && game.log.length) pause();
  else keepOpen();
});

showHome();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => !!game && !dialogOpen(),
  left: ['arrows', 'Choose a place'],
  right: null,
  a: ['Enter', 'Lay the piece'],
  y: ['KeyQ', 'Quick march'],
  b: null,
  start: ['KeyP', 'Menu'],
});
