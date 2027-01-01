// Input, the board, dialogs, saving and the main loop.

const slot = new SaveSlot('all-ships-save');
const KEEP = 5; // best scores kept
const save = { version: 1, sound: true, scores: [], home: Object.fromEntries(SHIP_IDS.map(id => [id, 0])) };
const count = (n, most = 1e12) => (Number.isInteger(n) && n >= 0 && n <= most ? n : null);
// Takes lasting results from stored data, checking each. Another tab may have played since.
function takeResults(data) {
  for (const s of Array.isArray(data.scores) ? data.scores.slice(0, 50) : []) {
    if (!s || !count(s.score) || count(s.ships, 1000) === null || !count(s.at, 1e14)) continue;
    if (!save.scores.some(o => o.at === s.at && o.score === s.score)) save.scores.push({ score: s.score, ships: s.ships, at: s.at });
  }
  save.scores.sort((a, b) => b.score - a.score);
  save.scores.length = Math.min(KEEP, save.scores.length);
  for (const id of SHIP_IDS) save.home[id] = Math.max(save.home[id], count(data.home?.[id], 1e9) ?? 0);
}
const stored = slot.read();
if (stored) {
  save.sound = stored.sound !== false;
  takeResults(stored);
}
const store = () => slot.write(save, takeResults);

const sound = new Sound();
sound.on = save.sound;
const art = new Art($('table'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const newGame = () => new Game((Math.random() * 2 ** 32) >>> 0);
let game = newGame();
let playing = false; // false until the first game starts, and once a game is over
let launches = 0;

// ---------------------------------------------------------------- what happened

const NEWS = {
  task: e => `This is the ${SHIPS[e.id].what.toLowerCase()} ${SHIPS[e.id].name}, calling the light.`,
  home: e => `${SHIPS[e.id].name} is home. ${e.points.toLocaleString()} points.`,
  lost: e => `${SHIPS[e.id].name} has turned back out to sea. She will call again.`,
  rocks: () => (game.boat ? 'The rocks are clear. Shoot the door to send the lifeboat.' : 'The rocks are clear.'),
  lampReady: () => 'Four more ships are home. Shoot the door for All Ships.',
  multi: e => (e.kind === 'all' ? 'All ships, all ships. Every long shot pays.' : 'The lifeboat is out. The wire rails pay jackpots.'),
  horns: () => 'Both breakwaters are up.',
  wave: () => 'A wave threw the ball back.',
  saved: () => 'The ball washed back up. Keep going.',
  extra: () => 'You have an extra ball.',
  tilt: () => 'Tilt. The table has had enough of being pushed.',
  ballOver: e => (e.tilted ? 'No bonus after a tilt.' : `Bonus of ${(e.bonus / e.times).toLocaleString()}, times ${e.times}.`),
};
function hear() {
  for (const e of game.events) {
    art.happen(e, game);
    sound.play(e.type, e);
    if (NEWS[e.type]) write('radio', NEWS[e.type](e));
    if (e.type === 'launch' && !game.auto) launches += 1;
    if (e.type === 'home') {
      save.home[e.id] += 1;
      store();
      listShips();
    } else if (e.type === 'task' || e.type === 'lost') listShips();
    else if (e.type === 'over') finish();
  }
  game.events.length = 0;
}
function finish() {
  playing = false;
  letGo();
  const mine = { score: game.score, ships: game.brought.length, at: Date.now() };
  if (mine.score) save.scores.push(mine);
  takeResults({});
  store();
  write('overScore', mine.score.toLocaleString());
  const best = save.scores[0] === mine;
  write('overText', `${mine.ships ? `You brought ${plural(mine.ships, 'ship')} home.` : 'No ships made it home this time.'}${best && save.scores.length > 1 ? ' That is your best score yet.' : ''}`);
  listScores('overScores', mine);
  // A moment to look up, and for any key still being pressed.
  setTimeout(() => !playing && $('overBox').showModal(), 900);
}

// ---------------------------------------------------------------- the board

function listScores(id, mine) {
  $(id).replaceChildren(...save.scores.map(s => element('li', { className: s === mine ? 'new' : '' }, element('b', {}, s.score.toLocaleString()), element('span', {}, plural(s.ships, 'ship')))));
}
const rows = SHIP_IDS.map(id => {
  const picture = element('canvas', { width: 156, height: 108 });
  const c = picture.getContext('2d');
  c.scale(2.4, 2.4);
  const tally = element('span', { className: 'tally' });
  const kind = element('small');
  const li = element('li', {}, picture, element('div', {}, element('b', {}, SHIPS[id].name), kind), tally);
  $('ships').append(li);
  return { id, li, c, kind, tally };
});
function listShips() {
  for (const { id, li, c, kind, tally } of rows) {
    const home = game.home.includes(id);
    const now = game.task?.id === id;
    li.className = now ? 'now' : home ? 'home' : '';
    c.clearRect(0, 0, 65, 45);
    drawShip(c, id, 32, 41, 1, home, home ? null : now ? INK : '#7f979f');
    kind.textContent = SHIPS[id].what + (now ? ', calling' : home ? ', home' : '');
    const text = save.home[id] ? `×${save.home[id].toLocaleString()}` : '';
    if (tally.textContent !== text) tally.textContent = text;
  }
  write('bestText', save.scores.length ? `Best score ${save.scores[0].score.toLocaleString()}` : '');
}
function refresh() {
  write('score', game.score.toLocaleString());
  write('ballText', `Ball ${game.ball} of ${BALLS}${game.times > 1 ? `, bonus ×${game.times}` : ''}`);
  const doorFor = game.lampReady ? 'All Ships is ready' : game.boat ? 'The lifeboat is ready' : null;
  write('extraText', game.tilted ? 'Tilt' : game.extra ? 'Extra ball' : game.live && game.saver > 0 ? 'Ball saver on' : doorFor ? `${doorFor}: door` : '');
  const t = game.task;
  if (t) {
    write('taskWho', `${SHIPS[t.id].what} ${SHIPS[t.id].name}`);
    write('taskAsk', SHIPS[t.id].ask);
  } else if (game.multi) {
    write('taskWho', game.multi === 'all' ? 'All Ships' : 'Lifeboat');
    write('taskAsk', game.multi === 'all' ? 'Every long shot pays' : 'The wire rails pay jackpots');
  } else {
    write('taskWho', doorFor ?? 'Nobody is calling');
    write('taskAsk', doorFor ? 'Shoot the door of the lighthouse' : 'Shoot the door for the next ship');
  }
  write('taskLeft', t ? `${t.left} to go, ${Math.ceil(t.time)} s` : '');
  $('taskFill').style.transform = `scaleX(${t ? t.time / SHIPS[t.id].time : 0})`;
  $('taskFill').classList.toggle('late', !!t && t.time < 15);
  const waiting = playing && !game.auto && game.waiting;
  write('tip', !waiting ? '' : launches > 2 ? '' : game.charge !== null ? 'Let go' : coarse.matches ? 'Hold anywhere, then let go' : 'Hold Space, then let go');
}

// ---------------------------------------------------------------- input

const LEFT = ['ArrowLeft', 'KeyA', 'KeyZ'];
const RIGHT = ['ArrowRight', 'KeyD', 'Slash'];
const LAUNCH = ['Space', 'ArrowDown', 'Enter'];
const NUDGE = ['Space', 'ArrowUp', 'KeyW'];
const down = new Map(); // what each key, button or finger is doing: 0 and 1 for a flipper, 'pull' for the plunger
function begin(who, what) {
  down.set(who, what);
  if (what === 'pull') game.pull();
  else game.hold(what, true);
}
function end(who) {
  const what = down.get(who);
  if (what === undefined) return;
  down.delete(who);
  if ([...down.values()].includes(what)) return;
  if (what === 'pull') game.release();
  else game.hold(what, false);
}
function letGo() {
  down.clear();
  game.charge = null;
  for (const i of [0, 1]) game.hold(i, false);
}
const ready = () => game.waiting && !game.auto;

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const { code } = e;
  // Enter and Space on a button still press it.
  if ((code === 'Enter' || code === 'Space') && document.activeElement?.tagName === 'BUTTON') return;
  if (code.startsWith('Arrow') || code === 'Space' || code === 'Slash') e.preventDefault();
  if (e.repeat) return;
  if (code === 'KeyM') return setSound(!save.sound);
  if (code === 'Escape' || code === 'KeyP') {
    e.preventDefault();
    return pause();
  }
  if (!playing) return;
  if (LEFT.includes(code)) begin(code, 0);
  else if (RIGHT.includes(code)) begin(code, 1);
  else if (LAUNCH.includes(code) && ready()) begin(code, 'pull');
  else if (NUDGE.includes(code)) game.nudge();
});
addEventListener('keyup', e => end(e.code));

const onStage = e => playing && !dialogOpen() && !e.target.closest('button');
addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || !onStage(e)) return;
  if (ready()) return begin(e.pointerId, 'pull');
  const at = art.toTable(e.clientX, e.clientY);
  if (at.share < 0.35 && at.share > 0 && at.x > 0 && at.x < TABLE.w) return game.nudge();
  begin(e.pointerId, e.clientX < innerWidth / 2 ? 0 : 1);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => e.pointerType !== 'mouse' && end(e.pointerId));
// Pointer events tell of a second mouse button only as a move, so the mouse has events of its own. A tap also makes
// mouse events, which `detail` of a touch cannot tell apart, hence the note of the last touch.
let touched = -1e9;
addEventListener('pointerdown', e => e.pointerType !== 'mouse' && (touched = performance.now()));
addEventListener('pointerup', e => e.pointerType !== 'mouse' && (touched = performance.now()));
addEventListener('mousedown', e => {
  if (performance.now() - touched < 1000 || !onStage(e) || (e.button !== 0 && e.button !== 2)) return;
  begin(`mouse${e.button}`, ready() ? 'pull' : e.button ? 1 : 0);
});
addEventListener('mouseup', e => end(`mouse${e.button}`));
addEventListener('contextmenu', e => onStage(e) && e.preventDefault());
let wheeled = 0;
addEventListener('wheel', e => {
  if (!onStage(e) || performance.now() - wheeled < 400) return;
  wheeled = performance.now();
  game.nudge();
}, { passive: true });
// A button pressed with the mouse gives the focus back, so that Space works the table.
document.addEventListener('click', e => {
  if (e.detail && !dialogOpen()) document.activeElement?.blur();
});
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => document.hidden && pause());

// ---------------------------------------------------------------- dialogs

function begins() {
  letGo();
  game = newGame();
  art.clear();
  playing = true;
  document.activeElement?.blur();
  listShips();
}
function pause() {
  if (!playing || dialogOpen()) return;
  letGo();
  $('menuBox').showModal();
}
$('menu').onclick = pause;
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
for (const b of document.querySelectorAll('[data-help]')) b.onclick = () => $('helpBox').showModal();
$('again').onclick = () => {
  begins();
  $('menuBox').close();
};
$('startBox').onclose = begins;
$('overBox').onclose = begins;
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  showSound();
  store();
}
const showSound = () => {
  for (const b of document.querySelectorAll('[data-sound]')) b.textContent = save.sound ? 'Sound is on' : 'Sound is off';
};
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => setSound(!save.sound);

// ---------------------------------------------------------------- the loop

let clock = 0;
// Moves the game on by hand, for tests.
function advance(seconds) {
  game.advance(seconds);
  hear();
}
function tick(dt) {
  clock += dt;
  if (playing && !dialogOpen()) advance(dt);
  art.calm = still.matches;
  art.draw(game, dt, clock);
  refresh();
}

sound.listen();
showSound();
listShips();
listScores('startScores');
$('startBox').showModal();
runLoop(tick);

// ---- controller ----
usePad({
  play: () => playing && !dialogOpen(),
  lb: ['KeyZ', 'Left flipper'],
  rb: ['Slash', 'Right flipper'],
  lt: 'KeyZ',
  rt: 'Slash',
  a: ['Space', 'Hold and let go to launch'],
  x: [on => on && game.nudge(), 'Nudge the table'],
  start: ['KeyP', 'Menu'],
  left: null,
  right: null,
  dpad: null,
  b: null,
});
