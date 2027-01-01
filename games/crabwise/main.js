// Crabwise: input, menus, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'crabwise';
const CREW_COLOR = { hand: '#f7b71d', harpooner: '#f4f1e6', stoker: '#2f8f86', gunner: '#6d8fd0' };

// ---------------------------------------------------------------- saving

const save = { pearls: 0, best: 0, bestWave: 0, harbour: {}, sound: true };
try {
  Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)));
} catch {
  // Storage can be blocked or damaged; the game still plays.
}
function store() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // As above.
  }
}

// ---------------------------------------------------------------- state

const world = new World($('view'));
const sound = new Sound();
sound.on = save.sound;
let run = demoRun();
let screen = 'title'; // or 'run'
let paused = false;
const held = new Set();

// Behind the title, a small crew walks on its own.
function demoRun() {
  return new Run({ harbour: { muster: 8 } });
}
function show(next) {
  screen = next;
  document.body.dataset.screen = next;
  resize();
}
function setOut() {
  for (const box of document.querySelectorAll('dialog[open]')) box.close();
  sound.start();
  world.clearRun();
  run = new Run({ harbour: save.harbour });
  paused = false;
  held.clear();
  drag = null;
  show('run');
  call('Wave 1', 'Shoot a sign to raise its number');
}
function toTitle() {
  for (const box of document.querySelectorAll('dialog[open]')) box.close();
  world.clearRun();
  run = demoRun();
  paused = false;
  show('title');
  drawTitle();
}
function pause() {
  if (screen !== 'run' || paused || run.over || run.choices) return;
  paused = true;
  const taken = Object.entries(run.ups).map(([id, n]) => `<li>${UPGRADES[id].name}${n > 1 ? ` ×${n}` : ''}</li>`);
  $('taken').innerHTML = taken.join('') || '<li>No upgrades yet.</li>';
  $('pauseBox').showModal();
}

// ---------------------------------------------------------------- input

let drag = null;
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const dialog = document.querySelector('dialog[open]');
  if (dialog?.id === 'levelBox' && /^(Digit|Numpad)[1-3]$/.test(e.code))
    return choose(run.choices?.[e.code.slice(-1) - 1]);
  if (dialog || screen !== 'run') return;
  if (LEFT.includes(e.code) || RIGHT.includes(e.code)) {
    held.add(e.code);
    e.preventDefault();
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) blowHorn();
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    pause();
  }
});
addEventListener('keyup', e => {
  held.delete(e.code);
  // Space also "clicks" a focused button on release; during a run it only means the horn.
  if (e.code === 'Space' && screen === 'run' && !document.querySelector('dialog[open]')) e.preventDefault();
});
addEventListener('blur', () => {
  held.clear();
  pause();
});
document.addEventListener('visibilitychange', () => document.hidden && pause());

$('view').addEventListener('pointerdown', e => {
  if (screen !== 'run') return;
  drag = { id: e.pointerId, from: world.pointAt(e.clientX, innerHeight * 0.8), x: run.x };
  $('view').setPointerCapture(e.pointerId);
});
$('view').addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  run.aimX = drag.x + (world.pointAt(e.clientX, innerHeight * 0.8) - drag.from) * 1.25;
});
for (const type of ['pointerup', 'pointercancel'])
  $('view').addEventListener(type, e => drag?.id === e.pointerId && (drag = null));

function blowHorn() {
  if (!paused && run.soundHorn()) handleEvents();
}
$('horn').onclick = () => {
  $('horn').blur();
  blowHorn();
};
$('play').onclick = $('again').onclick = setOut;
$('toTitle').onclick = toTitle;
$('pause').onclick = pause;
$('resume').onclick = () => $('pauseBox').close();
$('pauseBox').addEventListener('close', () => {
  paused = false;
  held.clear();
});
$('quit').onclick = () => {
  $('pauseBox').close();
  run.finish('quit');
  handleEvents();
};
$('openHarbour').onclick = $('toHarbour').onclick = () => {
  drawHarbour();
  $('harbourBox').showModal();
};
$('leave').onclick = () => $('harbourBox').close();
$('harbourBox').addEventListener('close', drawTitle);
// These two need an answer, so Escape does not dismiss them.
for (const id of ['levelBox', 'overBox']) $(id).addEventListener('cancel', e => e.preventDefault());
for (const button of document.querySelectorAll('[data-sound]')) {
  button.onclick = () => {
    save.sound = !save.sound;
    sound.start();
    sound.setOn(save.sound);
    store();
    drawSound();
  };
}

// ---------------------------------------------------------------- menus

function drawSound() {
  for (const button of document.querySelectorAll('[data-sound]'))
    button.textContent = save.sound ? 'Sound on' : 'Sound off';
}
function drawTitle() {
  $('best').textContent = save.best ? `Best so far: ${save.best.toLocaleString()} m, wave ${save.bestWave}` : '';
  $('purse').textContent = save.pearls ? `(${save.pearls} pearls)` : '';
}
function drawHarbour() {
  $('pearls').textContent = `${save.pearls} ${save.pearls === 1 ? 'pearl' : 'pearls'}`;
  $('shop').innerHTML = Object.entries(HARBOUR)
    .map(([id, h]) => {
      const level = save.harbour[id] || 0;
      const cost = harbourCost(id, level);
      const full = level >= h.max;
      return `<li><b>${h.name} ${level}/${h.max}</b><span>${h.text}</span>
        <button class="plate" data-buy="${id}" ${full || cost > save.pearls ? 'disabled' : ''}>${full ? 'Complete' : `${cost} pearls`}</button></li>`;
    })
    .join('');
}
$('shop').onclick = e => {
  const id = e.target.dataset.buy;
  if (!id) return;
  const level = save.harbour[id] || 0;
  const cost = harbourCost(id, level);
  if (level >= HARBOUR[id].max || cost > save.pearls) return;
  save.pearls -= cost;
  save.harbour[id] = level + 1;
  store();
  drawHarbour();
  ($('shop').querySelector(`[data-buy="${id}"]:enabled`) || $('leave')).focus();
};

function offerUpgrades() {
  $('levelTitle').textContent = `Level ${run.level}: choose one`;
  $('cards').innerHTML = run.choices
    .map((id, i) => {
      const u = UPGRADES[id];
      const have = run.rank(id);
      const note =
        u.max < 99 ? `Taken ${have} of ${u.max}` : have ? `Taken ${have} times`.replace('1 times', 'once') : '';
      return `<button class="card" data-up="${id}"><b>${u.name}</b><span>${u.text}</span><small>${note} <kbd>${i + 1}</kbd></small></button>`;
    })
    .join('');
  held.clear();
  $('levelBox').showModal();
  offeredAt = performance.now();
}
let offeredAt = 0;
function choose(id) {
  // The box can open mid-drag or mid-tap, so ignore the first moment.
  if (!id || performance.now() - offeredAt < 350 || !run.choose(id)) return;
  $('levelBox').close();
}
$('cards').onclick = e => choose(e.target.closest('[data-up]')?.dataset.up);

function endRun(why) {
  const metres = Math.floor(run.distance);
  const pearls = Math.round(run.pearls);
  const record = metres > save.best;
  save.pearls += pearls;
  save.best = Math.max(save.best, metres);
  save.bestWave = Math.max(save.bestWave, run.wave);
  store();
  $('overTitle').textContent = { crew: 'The crew is lost', town: 'The town has fallen', quit: 'You turned back' }[why];
  $('overText').textContent = record ? 'Your longest walk yet.' : `Your best is ${save.best.toLocaleString()} m.`;
  const rows = [
    ['Distance', `${metres.toLocaleString()} m`],
    ['Wave', run.wave],
    ['Crabs', run.kills.toLocaleString()],
    ['Crew lost', run.lost],
    ['Pearls', `+${pearls}`],
  ];
  $('score').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const ended = run;
  setTimeout(() => screen === 'run' && run === ended && $('overBox').showModal(), why === 'quit' ? 0 : 1100);
}

// ---------------------------------------------------------------- during a run

let callTimer = 0;
function call(text, small = '') {
  $('call').innerHTML = `${text}${small && `<small>${small}</small>`}`;
  $('call').classList.add('on');
  clearTimeout(callTimer);
  callTimer = setTimeout(() => $('call').classList.remove('on'), small ? 2600 : 1500);
}
const NEWCOMERS = {
  2: 'Ghost crabs: pale and fast',
  3: 'Hermits: their shells shrug off half of a Deckhand’s shot',
  4: 'Urchins: they burst. Pop them while they are far away',
  6: 'Lobsters: they stop and spit. Leave the red circles',
};
let hurt = 0;

function handleEvents() {
  const live = screen === 'run';
  for (const event of run.events) {
    world.react(event);
    if (!live) continue;
    sound.react(event);
    if (event.type === 'wave' && event.wave > 1 && !event.boss) call(`Wave ${event.wave}`, NEWCOMERS[event.wave]);
    if (event.type === 'boss') call(event.name, 'Leave the red lanes before the claw lands');
    if (event.type === 'rage') call(`${event.name} charges!`);
    if (event.type === 'bossDown') call(`${event.name} is beaten`, 'Four castaways join, and the town wall is mended');
    if (event.type === 'wreck')
      call({ pearls: 'Pearls!', crew: 'Castaways join', rush: 'Double fire!', horn: 'Foghorn charged' }[event.loot]);
    if (event.type === 'level') offerUpgrades();
    if (event.type === 'lost') hurt = Math.min(0.55, hurt + 0.14);
    if (event.type === 'breach') hurt = Math.min(0.6, hurt + 0.05 * event.n);
    if (event.type === 'over') endRun(event.why);
  }
  run.events.length = 0;
}

const drawn = {}; // last value written to each element, so unchanged ones are left alone
function write(id, value, apply = (el, v) => (el.textContent = v)) {
  if (drawn[id] === value) return;
  drawn[id] = value;
  apply($(id), value);
}
const fill = (el, v) => (el.style.transform = `scaleX(${v})`);
const share = (a, b) => Math.round(clamp(a / b, 0, 1) * 200) / 200;

function drawHud() {
  write('distance', `${Math.floor(run.distance).toLocaleString()} m`);
  write('wave', `Wave ${run.wave}${run.rush > 0 ? `, double fire ${Math.ceil(run.rush)} s` : ''}`);
  write('xpBar', share(run.xp, levelCost(run.level)), fill);
  write('town', String(Math.ceil(run.town)));
  write('townBar', share(run.town, run.townMax), (el, v) => {
    fill(el, v);
    el.closest('.town').classList.toggle('low', v < 0.35);
  });
  write('hornFill', share(run.horn, 100), (el, v) => {
    fill(el, v);
    $('horn').classList.toggle('ready', v >= 1);
  });
  const crew = RANKS.map(type => [type, run.count(type)]).filter(([, n]) => n);
  write(
    'crew',
    crew
      .map(
        ([type, n]) =>
          `<li style="--c:${CREW_COLOR[type]}"><b>${n}</b>${n === 1 ? CREW[type].name : CREW[type].plural}</li>`,
      )
      .join(''),
    (el, v) => (el.innerHTML = v),
  );
  write('boss', !run.boss, (el, v) => (el.hidden = v));
  if (run.boss) {
    write('bossName', run.boss.name + (run.boss.shut > 0 ? ' has shut its shell' : ''));
    write('bossBar', share(run.boss.hp, run.boss.maxHp), fill);
  }
}

// ---------------------------------------------------------------- main loop

let lastTime = performance.now();
let lastShots = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  tick(dt);
}
function tick(dt) {
  const live = screen === 'run';
  if (live) {
    run.steer = RIGHT.some(k => held.has(k)) - LEFT.some(k => held.has(k));
  } else {
    run.aimX = Math.sin(run.time * 0.5) * 4;
    if (run.choices) run.choose(run.choices[0]);
    if (run.over || run.wave > 12) {
      world.clearRun();
      run = demoRun();
    }
  }
  const moving = !paused && !run.over && !run.choices;
  if (moving) {
    // Steps stay at 1/60 s or less so that fast shots cannot skip past a crab.
    const steps = Math.max(1, Math.ceil(dt * 60 - 0.1));
    for (let i = 0; i < steps; i++) run.step(dt / steps);
    if (live && run.shots.length > lastShots) sound.shot();
    lastShots = run.shots.length;
  }
  handleEvents();
  world.render(run, paused || run.choices ? 0 : dt, moving);
  sound.music(live && moving, !!run.boss);
  if (live) drawHud();
  hurt = Math.max(0, hurt - dt * 1.3);
  write('hurt', Math.round(hurt * 50) / 50, (el, v) => (el.style.opacity = v));
}
function resize() {
  world.inset = screen === 'title' ? $('title').offsetWidth : 0;
  world.resize();
}
addEventListener('resize', resize);

// ---------------------------------------------------------------- signal flags for the title

function drawHoist() {
  const [W, B, R, Y, K] = ['#f7f4ea', '#1f5fae', '#d8302b', '#ffcf2e', '#17191f'];
  const all = c => `<rect width="40" height="36" fill="${c}"/>`;
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const tail = (x, c) => `<path d="M${x} 0H40L31 18L40 36H${x}Z" fill="${c}"/>`;
  const flags = {
    C: all(B) + rect(0, 7.2, 40, 21.6, W) + rect(0, 14.4, 40, 7.2, R),
    R: all(R) + rect(16, 0, 8, 36, Y) + rect(0, 14, 40, 8, Y),
    A: rect(0, 0, 18, 36, W) + tail(18, B),
    B: tail(0, R),
    W: all(B) + rect(7, 7, 26, 22, W) + rect(14, 13, 12, 10, R),
    I: all(Y) + `<circle cx="20" cy="18" r="9" fill="${K}"/>`,
    S: all(W) + rect(11, 9, 18, 18, B),
    E: all(B) + rect(0, 18, 40, 18, R),
  };
  $('hoist').setAttribute('viewBox', '0 0 372 58');
  $('hoist').innerHTML =
    `<path d="M0 4Q186 26 372 4" fill="none" stroke="#c9d8e6" stroke-width="2"/>` +
    [...'CRABWISE']
      .map((letter, i) => {
        const x = 5 + i * 46;
        const k = (x + 20) / 372;
        return `<g transform="translate(${x} ${(4 + 44 * k * (1 - k)).toFixed(1)})">${flags[letter]}</g>`;
      })
      .join('');
}

drawHoist();
drawTitle();
drawSound();
resize();
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  play: () => screen === 'run' && !document.querySelector('dialog[open]'),
  left: ['sides', 'Scuttle'],
  right: null,
  a: ['Space', 'Foghorn'],
  b: null,
  start: ['KeyP', 'Menu'],
});
