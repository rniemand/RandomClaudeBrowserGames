// Clearfell: input, panels, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'clearfell-save';
const TAB = Math.random().toString(36).slice(2); // tells this tab's saves from another tab's
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const sound = new Sound();
const world = new World($('view'));
let sim = new Sim();
let many = 1;
let tab = '';
let mode = ''; // '', 'mill' or 'gale': what the next press on the globe does
let stopped = false; // another tab has taken over
let away = null; // set while catching up on time away
let lastSeen = Date.now();
let idle = 0;

// ---------------------------------------------------------------- numbers and words

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n, small = false) {
  if (n < 1000) return small && n < 100 && n % 1 ? n.toFixed(n < 10 ? 2 : 1).replace(/\.?0+$/, '') : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (e >= UNITS.length) return n.toExponential(2).replace('+', '');
  const v = n / 1000 ** e;
  return (v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : Math.floor(v)) + UNITS[e];
}
const pct = v => `${Math.round(v * 100)}%`;
function span(seconds) {
  const m = Math.floor(seconds / 60);
  if (m < 1) return 'under a minute';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} h ${m % 60} min` : `${Math.floor(h / 24)} days`;
}
const count = (n, one, more = `${one}s`) => `${fmt(n)} ${n === 1 ? one : more}`;

// Each gives the line under an upgrade's name, from the effects now and after buying one more.
const GOODS_TEXT = {
  edge: (a, b) => `Damage ${fmt(a.damage, true)} → ${fmt(b.damage, true)}`,
  crew: (a, b) => `Crew of ${a.crewSize} → ${b.crewSize}`,
  swing: (a, b) => `Swings a second ${fmt(1 / a.swing, true)} → ${fmt(1 / b.swing, true)}`,
  reach: (a, b) => `Your own swing reaches ${fmt(a.reach, true)} → ${fmt(b.reach, true)}`,
  boots: (a, b) => `Walking speed ${fmt(a.walk, true)} → ${fmt(b.walk, true)}`,
  sling: (a, b) => `Logs a trip ${a.load} → ${b.load}`,
  mill: () => 'Shorter walks. You pick the spot.',
  topple: (a, b) => `Topple chance ${pct(a.topple)} → ${pct(b.topple)}`,
  crit: (a, b) => `Clean cut, ${a.critPower}× damage ${pct(a.crit)} → ${pct(b.crit)}`,
};
const GROVE_TEXT = {
  heft: () => 'All damage up 35%',
  name: () => 'All timber sells for 30% more',
  friends: () => 'Start each season with 2 more woodcutters',
  gale: (a, b, n) => (n ? `Wider and quicker to charge` : 'A wind you aim, charged by felling'),
  foreman: () => 'Buys supplies and places mills by itself, even while you are away',
  night: (a, b) => `Away pay ${pct(a.awayShare)} → ${pct(b.awayShare)}, for up to ${b.awayHours} h`,
  thrift: () => 'All supplies cost 10% less',
  sweep: () => 'Every crew swing also cuts 1 more tree',
  camp: () => 'The crew moves on by itself when a world is clear',
  airlift: () => 'Drop sawmills anywhere, even deep in the forest',
  flume: (a, b) => `${pct(b.flume)} of logs reach the mill without a walk`,
  mast: () => 'Every regrowth gives 15% more acorns',
  domino: () => 'Each toppling tree can take 1 more with it',
};

const drawn = new Map(); // last value written to each element, so unchanged ones are left alone
function write(el, value, apply = (e, v) => (e.textContent = v)) {
  if (typeof el === 'string') el = $(el);
  let seen = drawn.get(el);
  if (!seen) drawn.set(el, (seen = new Map()));
  const key = apply.name || apply.toString();
  if (seen.get(key) === value) return;
  seen.set(key, value);
  apply(el, value);
}
const fill = (el, v) => (el.style.transform = `scaleX(${v})`);
const hide = (el, v) => (el.hidden = v);
const step = v => Math.round(clamp(v, 0, 1) * 250) / 250;

// ---------------------------------------------------------------- panels

const rows = {};
function buildShop(list, items, press) {
  for (const key in items) {
    const li = document.createElement('li');
    li.innerHTML = `<button data-key="${key}"><span class="log"><b></b></span><span><strong>${items[key].name}</strong><small></small></span><span class="cost"></span></button>`;
    const button = li.firstChild;
    button.addEventListener('click', () => press(key));
    list.append(li);
    rows[key] = { button, log: li.querySelector('.log'), level: li.querySelector('b'), text: li.querySelector('small'), cost: li.querySelector('.cost') };
  }
}
buildShop($('goods'), GOODS, key => {
  if (away || stopped) return;
  if (sim.buy(key, many)) sound.react({ type: 'buy' });
  if (key === 'mill' && sim.kitsLeft > 0 && !sim.cleared) mode = 'mill';
  drawPanels();
});
buildShop($('groveList'), GROVE, key => {
  if (away || stopped) return;
  if (sim.plant(key)) {
    sound.react({ type: 'buy' });
    save();
  } else if (sim.grove[key] && key in sim.settings) sim.settings[key] = !sim.settings[key];
  drawPanels();
});

function peek(set, key) {
  set[key]++;
  sim.refresh();
  const fx = sim.fx;
  set[key]--;
  sim.refresh();
  return fx;
}
let peeked = '';
function drawRow(key, set, def, text, cost, can) {
  const r = rows[key];
  const level = set[key];
  const full = level >= def.max;
  write(r.level, String(level));
  write(r.log, Math.min(level, 7), (e, v) => e.style.setProperty('--rings', v));
  write(r.cost, full ? (key in sim.settings ? (sim.settings[key] ? 'On' : 'Off') : 'Full') : cost);
  write(r.button, `${can ? 'can' : ''}${full ? ' full' : ''}`, (e, v) => (e.className = v));
  if (text !== null) write(r.text, text);
}
function drawPanels() {
  const { fx } = sim;
  write('coins', fmt(sim.coins));
  write('income', `${fmt(sim.income * 60)} a minute`);
  write('worldName', worldName(sim.world));
  write('left', sim.cleared ? 'clear' : `${sim.standing.toLocaleString()} left`);
  write('bar', step(1 - sim.standing / sim.globe.count), fill);
  write('trait', sim.globe.type.trait);
  write('acorns', sim.acorns || sim.seasons ? fmt(sim.acorns) : '');

  const next = GOALS.find(g => !sim.goals.includes(g.id));
  if (next) {
    const now = Math.min(next.at, next.of(sim));
    write('goalText', `Next: ${next.text}${next.at > 1 ? ` (${fmt(now)} of ${fmt(next.at)})` : ''}`);
    write('goalBar', step(now / next.at), fill);
  } else {
    write('goalText', 'Every goal met. The forest is in awe.');
    write('goalBar', 1, fill);
  }

  // The before-and-after text only changes when something is bought.
  const state = JSON.stringify([sim.goods, sim.grove, sim.goals.length, sim.world]);
  const fresh = state !== peeked;
  peeked = state;
  if (tab === 'supplies')
    for (const key in GOODS) {
      const q = sim.quote(key, many);
      const full = sim.goods[key] >= GOODS[key].max;
      const text = fresh || !rows[key].text.textContent ? (full ? 'As good as it gets' : GOODS_TEXT[key](fx, peek(sim.goods, key))) : null;
      drawRow(key, sim.goods, GOODS[key], text, `${q.n > 1 ? `${q.n} for ` : ''}${fmt(q.cost)}`, q.ok);
    }
  write('recall', sim.mills.length < 2 || sim.kitsLeft > 0 || sim.cleared, hide);
  if (tab === 'grove') {
    const gain = sim.harvest;
    write(
      'regrowText',
      gain
        ? `Let the forest grow back and this season's felling is worth ${count(gain, 'acorn')}. You start again on Thimble. Acorns and what you buy with them stay.`
        : 'Fell more of this world to earn acorns. They buy upgrades that last for good.',
    );
    write('regrow', gain < 1, (e, v) => (e.disabled = v));
    write('regrow', gain ? `Regrow for ${fmt(gain)}` : 'Nothing to gather yet');
    for (const key in GROVE) {
      const cost = sim.grovePrice(key);
      const level = sim.grove[key];
      const text = fresh || !rows[key].text.textContent ? (level >= GROVE[key].max && !(key in sim.settings) ? 'Fully grown' : GROVE_TEXT[key](fx, peek(sim.grove, key), level)) : null;
      drawRow(key, sim.grove, GROVE[key], text, fmt(cost), level < GROVE[key].max && sim.acorns >= cost);
    }
  }
  if (tab === 'goals') {
    write('goalNote', `${sim.goals.length} of ${GOALS.length} met. Each adds ${pct(GOAL_BONUS)} to the price of timber for good.`);
    const left = GOALS.filter(g => !sim.goals.includes(g.id));
    const met = GOALS.filter(g => sim.goals.includes(g.id));
    write(
      'goalList',
      [
        ...left.map(g => {
          const now = Math.min(g.at, g.of(sim));
          return `<li><span>${g.text}</span><span>${g.at > 1 ? `${fmt(now)} of ${fmt(g.at)}` : ''}</span><div class="bar"><i style="transform:scaleX(${step(now / g.at)})"></i></div></li>`;
        }),
        ...met.map(g => `<li class="met"><span>${g.text}</span><span>Met</span></li>`),
      ].join(''),
      html,
    );
  }
  if (tab === 'more') {
    const t = sim.total;
    write('stats', list({ 'Trees felled': fmt(t.trees), 'By your own hand': fmt(t.hand), 'Amber trees': fmt(t.amber), 'Longest topple': fmt(t.chain), 'Most worlds in a season': fmt(sim.best), Season: fmt(sim.seasons + 1), 'Time worked': span(t.time) }), html);
    write('sound', sim.settings.sound ? 'Sound is on' : 'Sound is off');
  }
  drawStage();
}
const html = (e, v) => (e.innerHTML = v);
const list = o => Object.entries(o).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

// Messages and buttons that lie over the globe.
let bannerKind = '';
function drawStage() {
  if (mode === 'mill' && (sim.kitsLeft < 1 || sim.cleared)) mode = '';
  if (mode === 'gale' && sim.charge < sim.galeNeeds) mode = '';
  let kind = '';
  if (sim.cleared) kind = 'cleared';
  else if (mode === 'mill') kind = 'placing';
  else if (sim.kitsLeft > 0 && !(sim.grove.foreman && sim.settings.foreman)) kind = 'kits';
  const text = {
    cleared: () => `${worldName(sim.world)} is clear. Next is ${worldName(sim.world + 1)}, where trees are ${fmt(toughness(sim.world + 1) / sim.treeHp)} times tougher and pay far better.`,
    placing: () => `Press ${sim.grove.airlift ? 'any land' : 'cleared ground'} near the trees.`,
    kits: () => `${count(sim.kitsLeft, 'sawmill')} ready to set down.`,
  }[kind];
  write('banner', !kind, hide);
  if (kind) write('bannerText', text());
  if (kind !== bannerKind) {
    bannerKind = kind;
    const buttons = { cleared: [['Move on', moveOn, 'go']], placing: [['Place for me', autoPlace, 'plain'], ['Later', () => (mode = ''), 'plain']], kits: [['Pick a spot', () => (mode = 'mill'), 'go'], ['Place for me', autoPlace, 'plain']] }[kind] || [];
    $('bannerButtons').replaceChildren(
      ...buttons.map(([label, act, look]) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.className = look;
        b.addEventListener('click', () => {
          act();
          drawPanels();
        });
        return b;
      }),
    );
  }
  write('gale', !sim.grove.gale || sim.cleared, hide);
  if (sim.grove.gale) {
    const share = sim.charge / sim.galeNeeds;
    write('galeFill', step(share), fill);
    write('gale', `${share >= 1 ? 'ready' : ''} ${mode === 'gale' ? 'armed' : ''}`, (e, v) => (e.className = v));
    write('galeText', mode === 'gale' ? 'Now press the forest' : share >= 1 ? 'Gale is ready' : `Gale ${Math.floor(share * 100)}%`);
  }
  let hint = '';
  if (sim.total.hand < 3 && !sim.seasons) hint = 'Hold down on the trees to swing your axe';
  else if (sim.frenzy > 0) hint = `Amber rush: everyone swings twice as fast, ${Math.ceil(sim.frenzy)} s`;
  else if (sim.amber && !sim.total.amber) hint = 'An amber tree! Cut it down yourself before it fades';
  write('hint', !hint || !!kind, hide);
  if (hint) write('hint', hint);
}
function moveOn() {
  if (!sim.moveOn()) return;
  save();
}
function autoPlace() {
  const p = sim.bestSpot();
  if (p && sim.place(p)) world.face(p, 0.5);
  else toast('No spot would help yet. Clear more ground first.');
  mode = '';
}

$('recall').addEventListener('click', () => {
  if (sim.recall()) mode = 'mill';
  drawPanels();
});

function openTab(name) {
  const shut = name === tab && !$('panel').classList.contains('shut');
  $('panel').classList.toggle('shut', shut);
  tab = name;
  for (const b of $('tabs').children) b.setAttribute('aria-selected', !shut && b.dataset.tab === name);
  for (const p of $('pages').children) p.hidden = p.dataset.page !== name;
  peeked = '';
  drawPanels();
  resize();
}
for (const b of $('tabs').children) b.addEventListener('click', () => openTab(b.dataset.tab));
$('goalStrip').addEventListener('click', () => (tab === 'goals' ? null : openTab('goals')));
function setMany(n) {
  many = n;
  for (const b of document.querySelectorAll('[data-many]')) b.setAttribute('aria-pressed', Number(b.dataset.many) === n);
  drawPanels();
}
for (const b of document.querySelectorAll('[data-many]')) b.addEventListener('click', () => setMany(Number(b.dataset.many)));

let toastLeft = 0;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  toastLeft = 3.5;
}

// ---------------------------------------------------------------- numbers floating over the globe

const floats = Array.from({ length: 24 }, () => {
  const el = document.createElement('span');
  el.hidden = true;
  $('floats').append(el);
  return { el, t: 9, x: 0, y: 0 };
});
function float(p, text, big) {
  const at = world.project(p, 1.8);
  const f = floats.find(f => f.t > 1) || (big && floats[0]);
  if (!at || !f) return;
  Object.assign(f, { t: 0, x: at[0], y: at[1] - 14 });
  f.el.textContent = text;
  f.el.className = big ? 'big' : '';
  f.el.hidden = false;
}
function drawFloats(dt) {
  for (const f of floats) {
    if (f.t > 1) continue;
    f.t += dt / (f.el.className ? 1.6 : 0.9);
    f.el.hidden = f.t > 1;
    f.el.style.transform = `translate(${f.x}px, ${f.y - f.t * 42}px) translateX(-50%)`;
    f.el.style.opacity = Math.min(1, 2.4 - f.t * 2.4);
  }
}

// ---------------------------------------------------------------- pointing, cutting and turning

const pointers = new Map();
const held = new Set();
let hover = null; // last known pointer position, for the ring
let cutting = false;
let tap = null; // where a press began, until it has had its swing
let turning = false;
let pinch = 0;
let swingIn = 0;

const view = $('view');
view.addEventListener('contextmenu', e => e.preventDefault());
view.addEventListener('pointerdown', e => {
  if (away || stopped) return;
  sound.start();
  view.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  hover = [e.clientX, e.clientY];
  idle = 0;
  if (pointers.size > 1) {
    cutting = false;
    tap = null;
    turning = true;
    pinch = 0;
    return;
  }
  const p = world.pick(e.clientX, e.clientY);
  if (e.button || !p) turning = true;
  else if (mode === 'mill') {
    const problem = sim.canPlace(p);
    if (problem) toast(problem);
    else {
      sim.place(p);
      if (sim.kitsLeft < 1) mode = '';
    }
    drawPanels();
  } else if (mode === 'gale') {
    sim.gale(p);
    mode = '';
    drawPanels();
  } else {
    cutting = true;
    tap = hover;
  }
});
view.addEventListener('pointermove', e => {
  hover = [e.clientX, e.clientY];
  const was = pointers.get(e.pointerId);
  if (!was) return;
  idle = 0;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (!turning) return;
  const n = pointers.size;
  world.rotate((e.clientX - was[0]) / world.radius / n, (e.clientY - was[1]) / world.radius / n);
  if (n > 1) {
    const [a, b] = [...pointers.values()];
    const apart = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(apart / pinch);
    pinch = apart;
  }
});
function lift(e) {
  pointers.delete(e.pointerId);
  pinch = 0;
  if (!pointers.size) cutting = turning = false;
  if (e.pointerType !== 'mouse') hover = null;
}
view.addEventListener('pointerup', lift);
view.addEventListener('pointercancel', lift);
view.addEventListener('pointerleave', () => {
  if (!pointers.size) hover = null;
});
const zoom = k => (world.zoom = clamp(world.zoom * k, 0.7, 5));
view.addEventListener('wheel', e => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0012));
}, { passive: false });

addEventListener('keydown', e => {
  if (e.target.closest('dialog, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') {
    mode = '';
    drawPanels();
  }
  if (/^(Arrow|Key[WASD])/.test(e.code)) {
    held.add(e.code);
    idle = 0;
    e.preventDefault();
  }
  if (e.code === 'KeyG') pressGale();
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => {
  held.clear();
  pointers.clear();
  cutting = turning = false;
});
function pressGale() {
  if (away || stopped || !sim.grove.gale) return;
  mode = mode === 'gale' || sim.charge < sim.galeNeeds ? '' : 'gale';
  drawPanels();
}
$('gale').addEventListener('click', pressGale);

function control(dt) {
  const key = (...codes) => codes.some(c => held.has(c));
  const x = key('ArrowLeft', 'KeyA') - key('ArrowRight', 'KeyD');
  const y = key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS');
  if (x || y) world.rotate(x * dt * 1.3, y * dt * 1.3);
  swingIn -= dt;
  const at = cutting && hover ? hover : tap;
  if (at) {
    // Holding near the rim turns the globe, so one finger can cut all the way round.
    const dx = (at[0] - world.center[0]) / world.radius;
    const dy = (at[1] - world.center[1]) / world.radius;
    const out = Math.hypot(dx, dy) * Math.min(1, world.zoom);
    const push = clamp((out - 0.5) * 2, 0, 1) * 1.1 * dt;
    if (push) world.rotate((-dx / out) * push, (-dy / out) * push);
    const p = world.pick(...at);
    if (!p || sim.cleared) tap = null;
    if (p && swingIn <= 0 && !sim.cleared) {
      swingIn = sim.handWait;
      tap = null;
      world.swing = 0;
      const before = sim.earnedNow;
      if (sim.chop(p)) sound.react({ type: 'chop' });
      const got = sim.earnedNow - before;
      if (got > 0) float(p, `+${fmt(got, true)}`);
    }
  }
  idle += dt;
  if (idle > 25 && !mode && !calm.matches) world.rotate(dt * 0.035, 0);
}
function pointerLook() {
  if (!hover || turning) return null;
  const p = world.pick(...hover);
  if (!p) return null;
  if (mode === 'mill') return { p, reach: 1.5, color: sim.canPlace(p) ? '#a3220f' : '#ffffff' };
  if (mode === 'gale') return { p, reach: sim.fx.galeReach, color: '#ffffff' };
  return { p, reach: sim.fx.reach, axe: !sim.cleared };
}

// ---------------------------------------------------------------- what the game reports

function handleEvents() {
  // Whatever happened to trees before a change of world is about trees that are gone.
  const fresh = sim.events.findLastIndex(e => e.type === 'world');
  if (fresh > 0) sim.events = sim.events.filter((e, i) => i >= fresh || e.type === 'goal');
  let sparks = 24;
  for (const e of sim.events) {
    sound.react(e);
    const at = sim.globe.trees[e.i];
    switch (e.type) {
      case 'world':
        world.show(sim);
        world.face(sim.globe.start);
        world.zoom = 1;
        toast(`${worldName(sim.world)}: ${sim.standing.toLocaleString()} trees`);
        break;
      case 'fell':
        world.fell(e);
        if (e.by !== 'crew' && sparks-- > 0) world.spray(at, 3, world.look.stump);
        break;
      case 'hit':
        if (e.by !== 'crew' || sparks-- > 0) world.hit(e);
        if (e.by === 'hand' && sparks-- > 0) world.spray(at, e.crit ? 5 : 2, e.crit ? '#ffd34d' : world.look.stump);
        break;
      case 'pay': {
        const mill = world.mills.find(m => m.of.p === e.p);
        if (mill) mill.bump = 1;
        float(e.p, `+${fmt(e.coins, true)}`);
        break;
      }
      case 'mill':
      case 'recall':
        world.syncMills();
        break;
      case 'chain':
        // The crew does this all the time, so only its best are worth a mention.
        if (e.by !== 'crew' || e.n > 7) float(at, `${e.n} in one fall`, true);
        break;
      case 'amber':
        float(at, `+${fmt(e.coins)}`, true);
        break;
      case 'gale':
        world.blow(e);
        break;
      case 'goal':
        toast(`Goal met: ${e.goal.text}`);
        break;
      case 'cleared':
        save();
        break;
    }
  }
  sim.events.length = 0;
}

// ---------------------------------------------------------------- saving

let sinceSave = 0;
function save() {
  // While catching up, the save on disk still holds the moment the player left.
  if (stopped || away) return;
  sinceSave = 0;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...sim.save(), at: Date.now(), tab: TAB }));
  } catch {
    if (!save.warned) toast('This browser is not keeping saves. Use Export to keep your progress.');
    save.warned = true;
  }
}
function readSave() {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null; // storage is blocked
  }
}
function adopt(data) {
  // Built apart first, so a broken save cannot spoil the game in progress.
  const next = new Sim(data);
  next.view = sim.view;
  sim = next;
  sound.setOn(sim.settings.sound);
  mode = '';
  peeked = '';
  world.show(sim);
  world.face(sim.globe.start);
  world.zoom = 1;
  sim.events.length = 0;
  drawPanels();
}
addEventListener('storage', e => {
  if (e.key !== SAVE_KEY || !e.newValue || stopped) return;
  try {
    if (JSON.parse(e.newValue).tab === TAB) return;
  } catch {
    return;
  }
  stopped = true;
  away = null;
  $('otherBox').showModal();
});
$('otherBox').addEventListener('close', () => {
  stopped = false;
  try {
    adopt(JSON.parse(readSave()));
  } catch {} // nothing usable there, so carry on with this tab's game
  lastSeen = Date.now();
  save();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});
addEventListener('pagehide', save);

const pack = data => btoa(JSON.stringify(data));
$('saves').addEventListener('click', () => {
  $('saveText').value = pack({ ...sim.save(), at: Date.now() });
  $('saveNote').textContent = '';
  $('saveBox').showModal();
});
$('copy').addEventListener('click', async () => {
  $('saveText').select();
  let done = false;
  try {
    await navigator.clipboard.writeText($('saveText').value);
    done = true;
  } catch {
    done = document.execCommand('copy');
  }
  $('saveNote').textContent = done ? 'Copied.' : 'Could not copy. Select the text and copy it yourself.';
});
$('import').addEventListener('click', () => {
  try {
    const data = JSON.parse(atob($('saveText').value.trim()));
    adopt(data);
    save();
    $('saveBox').close();
    toast('Save imported');
  } catch {
    $('saveNote').textContent = 'That is not a Clearfell save. Nothing was changed.';
  }
});
$('saveClose').addEventListener('click', () => $('saveBox').close());

function ask(box, yes) {
  box.showModal();
  box.querySelector('form').onsubmit = e => e.submitter?.value === 'yes' && yes();
}
$('reset').addEventListener('click', () =>
  ask($('resetBox'), () => {
    const { sound: on } = sim.settings;
    sim = new Sim();
    sim.settings.sound = on;
    mode = '';
    tab = '';
    openTab('supplies');
    handleEvents();
    save();
    toast('A fresh start');
  }),
);
$('regrow').addEventListener('click', () => {
  $('regrowAsk').textContent = `You gather ${count(sim.harvest, 'acorn')}. Coins, supplies and crew are lost and you start again on Thimble. Your acorn upgrades and goals stay.`;
  ask($('regrowBox'), () => {
    const gain = sim.regrow();
    mode = '';
    save();
    drawPanels();
    if (gain) toast(`The forest is back. You have ${count(sim.acorns, 'acorn')} to plant.`);
  });
});
$('sound').addEventListener('click', () => {
  sim.settings.sound = !sim.settings.sound;
  sound.setOn(sim.settings.sound);
  sound.start();
  drawPanels();
});

// ---------------------------------------------------------------- time away

function leaveFor(seconds) {
  const work = sim.awayWork(seconds);
  if (!work) return;
  sim.quiet = true;
  sim.amber = null;
  away = { seconds, left: work, work, coins: sim.total.coins, trees: sim.total.trees, world: sim.world, bought: Object.values(sim.goods).reduce((a, b) => a + b, 0) };
}
// Plays the missed time in small bites so the page stays responsive.
function catchUp() {
  const until = performance.now() + 28;
  while (away.left > 0 && performance.now() < until) {
    sim.step(Math.min(1, away.left));
    away.left -= 1;
  }
  if (away.left > 0) {
    if (away.work > 900) {
      $('toast').textContent = `Counting the logs, ${Math.floor(100 * (1 - away.left / away.work))}%`;
      $('toast').classList.add('on');
      toastLeft = 0.3;
    }
    return;
  }
  const a = away;
  away = null;
  sim.quiet = false;
  sim.events.length = 0;
  world.show(sim);
  if (a.world !== sim.world) world.face(sim.globe.start);
  drawPanels();
  save();
  if (a.seconds < AWAY_FREE) return;
  const { fx } = sim;
  const trees = sim.total.trees - a.trees;
  const cap = fx.awayHours * 3600;
  $('awayText').textContent = sim.fx.crewSize ? `You were gone for ${span(a.seconds)}. The crew kept working.` : `You were gone for ${span(a.seconds)}. Hire a woodcutter and the work goes on without you.`;
  const found = { 'Trees felled': fmt(trees), 'Coins earned': fmt(sim.total.coins - a.coins) };
  if (sim.world > a.world) found['Moved on to'] = worldName(sim.world);
  const bought = Object.values(sim.goods).reduce((x, y) => x + y, 0) - a.bought;
  if (bought) found['Supplies bought'] = fmt(bought);
  if (sim.cleared) found[worldName(sim.world)] = 'Clear';
  $('awayList').innerHTML = list(found);
  $('awayNote').textContent = `${a.seconds > cap ? `The crew works for up to ${fx.awayHours} h without you. ` : ''}Away work runs at ${pct(fx.awayShare)} of the usual pace.${sim.grove.night < GROVE.night.max ? ' Night shift, bought with acorns, improves both.' : ''}`;
  if (!$('awayBox').open) $('awayBox').showModal();
}

// ---------------------------------------------------------------- main loop

function resize() {
  const narrow = innerWidth <= 820;
  const panel = $('panel').getBoundingClientRect();
  const shut = $('panel').classList.contains('shut');
  if (narrow) document.body.style.setProperty('--panel', `${innerHeight - panel.top}px`);
  const top = narrow ? $('top').offsetHeight : 0;
  world.resize(narrow ? { x: 0, y: top, w: innerWidth, h: panel.top - top } : { x: 0, y: 0, w: innerWidth - (shut ? 0 : panel.width), h: innerHeight });
}
addEventListener('resize', resize);

let lastTime = performance.now();
let sinceDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = clamp((now - lastTime) / 1000, 0, 0.1);
  lastTime = now;
  if (stopped) return;
  // A hidden tab gets no frames, so a long gap means the player was elsewhere.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 3 && !away) leaveFor(gap);
  if (away) catchUp();
  else if (dt > 0) {
    sim.view = world.view;
    control(dt);
    sim.step(dt);
  }
  if (!away) handleEvents();
  drawFloats(dt);
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $('toast').classList.remove('on');
  if (!away) world.render(dt, pointerLook());
  sinceDraw += dt;
  if (sinceDraw > 0.15 && !away) {
    sinceDraw = 0;
    drawPanels();
  }
  sinceSave += dt;
  if (sinceSave > 10) save();
}

const text = readSave();
let lost = false;
if (text) {
  try {
    const saved = JSON.parse(text);
    adopt(saved);
    // A clock that has gone backwards gives a negative time, which counts as none.
    leaveFor((Date.now() - saved.at) / 1000);
  } catch {
    // Keep the unreadable save under another name rather than writing over it.
    lost = true;
    localStorage.setItem(`${SAVE_KEY}-unreadable`, text);
  }
}
handleEvents();
if (lost) toast('Your save could not be read, so this is a new game.');
if (!world.g) world.show(sim);
openTab('supplies');
setMany(1);
resize();
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  right: ['wasd', 'Move the view'],
  lt: [on => on && zoom(0.8), 'Further away'],
  rt: [on => on && zoom(1.25), 'Closer'],
  y: ['KeyG', 'Gale'],
  lb: ['last #tabs [data-tab]', 'Tab before'],
  rb: ['next #tabs [data-tab]', 'Next tab'],
  start: ['#tabs [data-tab=more]', 'More'],
});
