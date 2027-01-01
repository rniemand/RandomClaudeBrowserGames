// Every Crumb: input, panels, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'every-crumb-save';
const narrow = matchMedia('(max-width: 860px) and (min-height: 481px)');
const TAB = Math.random().toString(36).slice(2); // tells this tab's saves from another tab's

const sound = new Sound();
const world = new World($('view'));
let sim = new Sim();
let tab = '';
let selected = -1; // chamber or patch of soil picked in the nest
let facing = -1; // guard whose card is open
let next = 'garden'; // kind of ant the next queen will be
let stopped = false; // another tab has taken over
let lastSeen = Date.now();
let toastUntil = 0;
let tagged = { i: -1, until: 0 };

// ---------------------------------------------------------------- numbers and words

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n, small = false) {
  if (!(n > 0)) return '0';
  if (n < 1000) return small && n < 100 && n % 1 ? n.toFixed(n < 10 ? 1 : 0).replace(/\.0$/, '') : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (e >= UNITS.length) return n.toExponential(2).replace('+', '');
  const v = n / 1000 ** e;
  return (v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : Math.floor(v)) + UNITS[e];
}
const up = n => fmt(n < 1000 ? Math.ceil(n) : n * 1.0001);
const pct = v => `${Math.round(v * 100)}%`;
function tiny(share) {
  const p = share * 100;
  if (p <= 0) return '0%';
  if (p >= 99.99) return '100%';
  if (p >= 1) return `${p < 10 ? p.toFixed(1) : Math.floor(p)}%`;
  return `${p.toFixed(Math.min(16, 1 - Math.floor(Math.log10(p))))}%`;
}
function span(seconds) {
  const m = Math.floor(seconds / 60);
  if (m < 1) return `${Math.floor(seconds)} s`;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} h ${m % 60} min` : `${Math.floor(h / 24)} days`;
}
const count = (n, one, more = `${one}s`) => `${fmt(n)} ${n === 1 ? one : more}`;
const the = name => name.replace(/^The /, 'the ');
const foodOf = o => PLACES[sim.place].foods[o.kind];
const taste = s => (s >= 0.8 ? 'sugar' : s >= 0.6 ? 'mostly sugar' : s > 0.4 ? 'half and half' : s > 0.2 ? 'mostly protein' : 'protein');

const CHAMBER_TEXT = {
  gallery: { does: 'Room for more ants', where: 'Better the deeper it lies: +25% for each row down.' },
  nursery: { does: 'Brood hatches faster', where: '+100% beside the queen, +25% for each larder beside it.' },
  larder: { does: 'More sugar and protein from all food', where: '+15% for each different kind of chamber beside it.' },
  garden: { does: 'Grows food at home, near or far', where: '+35% for each garden beside it.' },
  barracks: { does: 'Soldiers fight harder', where: '+60% in the top row.' },
  gland: { does: 'Scent works better and lasts longer', where: '+30% for each gallery beside it.' },
};
const LEVEL_TEXT = {
  gallery: () => `Room for ${fmt(sim.fx.room)} in all`,
  nursery: () => `Hatching at ×${fmt(sim.fx.hatch, true)}`,
  larder: () => `Food counts ×${sim.fx.larder.toFixed(2)}`,
  garden: () => `${fmt(sim.ants * sim.fx.garden * sim.fx.carry ** 0.8 * sim.fx.food, true)} food a second`,
  barracks: () => `Each soldier fights like ${fmt(sim.fx.power, true)}`,
  gland: () => `Scented trails ×${(1 + MARK.boost * sim.fx.scent).toFixed(1)} speed, ${Math.round(sim.fx.scentLife)} s`,
};
const BODY_TEXT = {
  jaws: 'Carry 30% more. New ants cost 25% more to raise.',
  legs: 'Walk 11% faster. New ants cost 5% more.',
  armour: 'Fight 40% harder. New ants cost 10% more.',
};
const TRAIT_TEXT = {
  stock: () => 'Ants carry 30% more',
  fertile: () => 'Brood hatches 30% faster',
  burrow: () => 'Room for 30% more ants',
  blood: () => 'Soldiers fight 40% harder',
  party: () => 'The queen starts with 2.4 times the ants',
  nest: () => 'Two more chambers of the old nest come ready dug',
  paths: () => 'Carry 60% more in places a colony of yours has already eaten',
  night: () => `The colony works ${pct(Math.min(1, sim.awayPace))} of the time you are away. 15% more each`,
  scent: () => 'Scent is 15% stronger, and every second level allows one more trail',
  instinct: () => 'The colony spends spare stores on improvements by itself',
  brood: () => 'New queens earn 20% more wings',
};

// ---------------------------------------------------------------- building the panels

function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}
const set = (e, text) => {
  if (e.textContent !== text) e.textContent = text;
};
// A row with a name, a line of text and a button that buys it.
function offer(list, name, act) {
  const text = el('span', { className: 'what' });
  const level = el('i');
  const price = el('b');
  const button = el('button', { onclick: () => done(act()) }, price);
  list.append(el('li', {}, el('div', {}, el('strong', {}, name, ' ', level), text), button));
  return { text, level, price, button };
}
function done(ok) {
  sound.wake();
  sound.play(ok ? 'buy' : 'no');
  refresh();
}

const jobs = {};
for (const k in JOBS) {
  const input = el('input', { type: 'range', min: 0, max: 100, step: 1, id: `job-${k}` });
  const text = el('span', { className: 'what' });
  const number = el('b');
  input.oninput = () => {
    sim.setJob(k, input.value / 100);
    refresh();
  };
  $('jobs').append(el('li', { className: k }, el('label', { htmlFor: input.id }, el('strong', {}, JOBS[k].name), number), input, text));
  jobs[k] = { input, text, number };
}
const bodies = {};
for (const k in BODIES) bodies[k] = offer($('bodies'), BODIES[k].name, () => sim.grow(k));
const levels = {};
for (const k in CHAMBERS) levels[k] = offer($('levels'), CHAMBERS[k].name, () => sim.level(k));
const traits = {};
for (const k in TRAITS) traits[k] = offer($('traits'), TRAITS[k].name, () => sim.learn(k));
const species = {};
for (const k in SPECIES) {
  const input = el('input', { type: 'radio', name: 'species', value: k });
  input.onchange = () => {
    next = k;
    refresh();
  };
  const note = el('span', { className: 'what' });
  $('species').append(el('label', {}, input, el('div', {}, el('strong', {}, SPECIES[k].name), note)));
  species[k] = { input, note };
}
const goals = GOALS.map(goal => {
  const bar = el('i');
  const e = el('li', {}, el('span', {}, goal.text), el('span', { className: 'bar' }, bar));
  $('goalList').append(e);
  return { goal, e, bar };
});
PLACES.forEach(p => $('ladder').append(el('li', { title: p.name }, el('span', {}, p.short))));

function openTab(name) {
  // On a phone the nest's chambers are small, so face them while that tab is open.
  if (narrow.matches && name !== tab) {
    if (name === 'nest') Object.assign(world.aim, { turn: 0, tilt: -0.4, zoom: 1.17, x: 0, y: -2.6 });
    else if (tab === 'nest') world.home();
  }
  tab = name;
  for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const p of $('pages').children) p.hidden = p.dataset.page !== name;
  $('pages').scrollTop = 0;
  refresh();
}
for (const b of $('tabs').children) b.onclick = () => openTab(b.dataset.tab);
$('goalStrip').onclick = () => openTab('goals');

// The card for the chamber or soil picked in the nest. Built again only when something about it changes.
let cellKey = '';
function drawCell() {
  const kind = sim.nest[selected];
  const queued = sim.queue.find(q => q.cell === selected);
  const can = selected >= 0 && sim.canDig(selected);
  const cost = kind ? sim.rebuildCost : sim.digCost;
  const key = [selected, kind, !!queued, can, sim.dug, sim.queue.length, sim.species, selected >= 0 && neighbours(selected).map(i => sim.nest[i])].join();
  if (key !== cellKey) {
    cellKey = key;
    const box = $('cell');
    box.replaceChildren();
    const say = (title, text) => box.append(el('h2', {}, title), el('p', { className: 'note' }, text));
    if (selected < 0) say('The nest', 'Pick a dashed patch of soil to dig a chamber there. Where a chamber lies matters, so read what each kind likes.');
    else if (kind === 'queen') say("The queen's chamber", 'She lays every egg in the colony. Nurseries beside her work twice as well.');
    else if (kind === 'gate') say('The gate', 'The way in and out. Everything the colony eats comes through here.');
    else if (queued) say(`Digging a ${CHAMBERS[queued.kind].name.toLowerCase()}`, '');
    else if (!kind && !can) {
      if (row(selected) >= sim.rows) say('Hard ground', `The colony can dig this deep once it reaches ${the(PLACES[ROWS_AT.findIndex(r => r > row(selected))].name)}.`);
      else say('Out of reach', 'Dig next to a chamber you already have.');
    } else {
      if (kind) say(CHAMBERS[kind].name, `${CHAMBER_TEXT[kind].does}. ${CHAMBER_TEXT[kind].where}`);
      box.append(el('h2', { id: 'cellAsk' }));
      const list = el('div', { className: 'kinds' });
      for (const k in CHAMBERS) {
        if (k === kind) continue;
        const bonus = Math.round((sim.worth(selected, k) / (SPECIES[sim.species].chamber || 1) - 1) * 100);
        const b = el('button', { className: k }, el('strong', {}, CHAMBERS[k].name, ' ', el('i', {}, bonus > 0 ? `+${bonus}% here` : '')), el('span', {}, `${CHAMBER_TEXT[k].does}. ${CHAMBER_TEXT[k].where}`));
        b.onclick = () => {
          const ok = kind ? sim.rebuild(selected, k) : sim.dig(selected, k);
          sound.wake();
          if (!ok) sound.play('no');
          refresh();
        };
        list.append(b);
      }
      box.append(list);
    }
  }
  if ($('cellAsk')) {
    const full = !kind && sim.queue.length >= DIG.queue;
    set($('cellAsk'), full ? 'Three digs are already waiting' : kind ? `Turn it into something else for ${up(cost)} sugar` : `Dig here for ${up(cost)} sugar`);
    for (const b of $('cell').querySelectorAll('.kinds button')) b.disabled = full || sim.sugar < cost;
  }
  if (queued) set($('cell').querySelector('p'), sim.queue[0] === queued ? `${pct(1 - queued.left / queued.work)} done, ${span(queued.left / sim.digRate)} to go at this pace. More diggers would help.` : 'Waiting for the diggers to finish elsewhere.');
}

// ---------------------------------------------------------------- keeping the panels up to date

function drawOffer(o, level, cost, have, text, ok = true) {
  set(o.level, level ? String(level) : '');
  set(o.text, text);
  set(o.price, cost);
  o.button.disabled = !have || !ok;
}
function refresh() {
  const { fx } = sim;
  set($('ants'), fmt(sim.ants));
  set($('antsMore'), `room for ${fmt(fx.room)}`);
  set($('sugar'), fmt(sim.sugar));
  set($('sugarMore'), `+${fmt(sim.income.sugar, true)}/s`);
  set($('protein'), fmt(sim.protein));
  set($('proteinMore'), `+${fmt(sim.income.protein, true)}/s`);
  const eaten = 1 - sim.left / sim.total0;
  set($('placeName'), PLACES[sim.place].name);
  set($('placeEaten'), `${sim.placeDone ? 100 : Math.min(99, Math.floor(eaten * 100))}% eaten`);
  $('placeBar').style.width = `${eaten * 100}%`;
  set($('placeText'), `${tiny(sim.worldShare)} of the world`);
  [...$('ladder').children].forEach((li, i) => {
    li.className = i < sim.place || (i === sim.place && sim.placeDone) ? 'done' : i === sim.place ? 'now' : '';
  });

  const goal = goals.find(g => !sim.goals.includes(g.goal.id));
  set($('goalText'), goal ? goal.goal.text : 'Every goal met');
  $('goalBar').style.width = goal ? `${progress(goal.goal) * 100}%` : '100%';
  const flash = { nest: sim.queue.length === 0 && sim.sugar >= sim.digCost && sim.nest.some((k, i) => !k && sim.canDig(i)), queens: Object.keys(TRAITS).some(k => sim.traits[k] < TRAITS[k].max && sim.wings >= sim.traitCost(k)) };
  for (const b of $('tabs').children) b.classList.toggle('dot', !!flash[b.dataset.tab] && tab !== b.dataset.tab);

  if (tab === 'colony') drawColony();
  if (tab === 'nest') {
    drawCell();
    for (const k in CHAMBERS) drawOffer(levels[k], sim.levels[k], `${up(sim.levelCost(k))}`, sim.sugar >= sim.levelCost(k), sim.nest.includes(k) ? LEVEL_TEXT[k]() : 'Dig one first', sim.nest.includes(k));
  }
  if (tab === 'queens') drawQueens();
  if (tab === 'goals') {
    set($('goalNote'), `${sim.goals.length} of ${GOALS.length} met. Each one adds ${pct(GOAL_BONUS)} to all food, for good.`);
    for (const g of goals) {
      const met = sim.goals.includes(g.goal.id);
      g.e.className = met ? 'met' : '';
      g.bar.style.width = `${met ? 100 : progress(g.goal) * 100}%`;
    }
  }
  if (tab === 'more') drawMore();
  drawStage();
}
const progress = g => clamp(g.of(sim) / g.at, 0, 1);

function drawColony() {
  const n = k => sim.ants * sim.share[k];
  for (const k in JOBS) {
    if (document.activeElement !== jobs[k].input || !jobs[k].input.matches(':active')) jobs[k].input.value = Math.round(sim.want[k] * 100);
    jobs[k].input.style.setProperty('--fill', `${sim.want[k] * 100}%`);
    set(jobs[k].number, `${Math.round(sim.want[k] * 100)}% · ${fmt(n(k))}`);
  }
  const spare = 'Until then they help carry.';
  set(jobs.forage.text, `Bringing in ${fmt(sim.income.sugar + sim.income.protein, true)} food a second`);
  set(jobs.nurse.text, sim.stuck === 'room' ? `The nest is full. Dig or improve galleries. ${spare}` : sim.stuck === 'protein' ? `Short of protein: each ant costs ${fmt(sim.fx.antCost, true)}` : `Raising ${fmt(sim.brood, true)} ants a second at ${fmt(sim.fx.antCost, true)} protein each`);
  set(jobs.dig.text, sim.queue.length ? `${CHAMBERS[sim.queue[0].kind].name} ready in ${span(sim.queue.reduce((a, q, i) => (i ? a : q.left), 0) / sim.digRate)}` : `Nothing to dig. Pick a spot in the nest. ${spare}`);
  const guards = sim.items.filter(o => o.guard && o.guard.hp > 0).sort((a, b) => a.guard.full - b.guard.full);
  set(jobs.guard.text, guards.length ? `Strength ${fmt(sim.strength)}. ${guards[0].guard.name}: ${fmt(guards[0].guard.full)}` : 'No guards left here, so they help carry.');
  $('autoAttack').checked = sim.settings.attack;
  for (const k in BODIES) drawOffer(bodies[k], sim.bodies[k], up(sim.bodyCost(k)), sim.protein >= sim.bodyCost(k), BODY_TEXT[k]);
}
function drawQueens() {
  const gain = sim.wingsNow;
  const over = sim.placeDone && sim.lastPlace;
  set($('flyText'), sim.canFly
    ? `A new queen can leave now and take ${count(gain, 'wing')} with her. ${over ? 'This world is finished. She will look for another, with far more to eat.' : 'She starts again at the doorstep. Wings buy lasting gifts for all her daughters, and the further this colony eats, the more she takes.'}`
    : `Eat all of the picnic, and a young queen can fly off to found a colony of her own. Hers starts small, but better bred.`);
  $('fly').disabled = !sim.canFly;
  for (const k in SPECIES) {
    const open = sim.unlocked(k);
    species[k].input.disabled = !open;
    species[k].input.checked = next === k;
    const best = sim.mastery[k];
    set(species[k].note, open ? `${SPECIES[k].text}${best ? ` Furthest: ${PLACES[best - 1].short}, for ${pct(best * MASTERY_BONUS)} more food.` : ''}` : `Eat ${the(PLACES[SPECIES[k].at - 1].name)} to attract this kind.`);
  }
  set($('wings'), `${fmt(sim.wings)} wings`);
  for (const k in TRAITS) {
    const full = sim.traits[k] >= TRAITS[k].max;
    drawOffer(traits[k], sim.traits[k], full ? 'Full' : fmt(sim.traitCost(k)), sim.wings >= sim.traitCost(k), TRAIT_TEXT[k](), !full);
  }
}
function drawMore() {
  const t = sim.total;
  const rows = [
    ['Kind of ant', SPECIES[sim.species].name],
    ['This colony has lasted', span(sim.life)],
    ['Queens before this one', fmt(sim.flights)],
    ['Worlds eaten', fmt(sim.worlds)],
    ['Most ants at once', fmt(t.ants)],
    ['Cravings satisfied', fmt(t.cravings)],
    ['Guards beaten', fmt(t.guards)],
    ['Visitors caught', fmt(t.guests)],
    ['Time in all', span(t.time)],
  ];
  fill($('stats'), rows);
  set($('sound'), sim.settings.sound ? 'Sound is on' : 'Sound is off');
  $('instinct').hidden = !sim.traits.instinct;
  set($('instinct'), sim.settings.instinct ? 'Instinct is on' : 'Instinct is off');
}
function fill(dl, rows) {
  const key = rows.join('|');
  if (dl.dataset.key === key) return;
  dl.dataset.key = key;
  dl.replaceChildren(...rows.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
}

// What floats over the picture: cravings, the guard's card, hints.
function drawStage() {
  const { craving, fight } = sim;
  $('craving').hidden = !craving;
  if (craving) {
    set($('craveName'), PLACES[sim.place].foods[craving.kind].name);
    $('craveBar').style.width = `${clamp(craving.got / craving.need, 0, 1) * 100}%`;
    $('craving').style.setProperty('--time', craving.time / CRAVE.life);
  }
  if (fight) facing = fight.i;
  const o = sim.items[facing];
  if (facing >= 0 && !(o?.guard?.hp > 0)) facing = -1;
  $('guard').hidden = facing < 0 || sim.placeDone;
  if (facing >= 0) {
    const g = o.guard;
    const [mine, theirs] = [sim.strength, g.hp];
    set($('guardName'), g.name);
    $('guardBar').style.width = `${(g.hp / g.full) * 100}%`;
    $('guardHealth').hidden = !fight;
    set(
      $('guardText'),
      fight
        ? `Tap ${/^The /.test(g.name) ? the(g.name) : `the ${g.name.toLowerCase()}`} to help! ${fmt(sim.ants * sim.share.guard)} soldiers left`
        : `Guarding: ${foodOf(o).name.toLowerCase()}. Its strength is ${up(theirs)}, yours ${fmt(mine)}. ${mine <= 0 ? 'You have no soldiers.' : mine > theirs ? `You would win and lose about ${fmt((mine - Math.sqrt(mine * mine - theirs * theirs)) / sim.fx.power)} ants.` : mine > theirs * 0.8 ? 'You would lose, unless you join in by tapping.' : 'You would lose every soldier.'}`,
    );
    set($('attack'), fight ? 'Fall back' : 'Attack');
    $('attack').disabled = !fight && mine <= 0;
    $('guardClose').hidden = !!fight;
  }
  $('cleared').hidden = !sim.placeDone || !!world.travel;
  if (sim.placeDone) {
    set($('clearedText'), sim.lastPlace ? 'Nothing left. Not one crumb.' : `Nothing left of ${the(PLACES[sim.place].name)}`);
    set($('move'), sim.lastPlace ? 'Look for another world' : `On to ${the(PLACES[sim.place + 1].name)}`);
  }
  const hint = hintNow();
  $('hint').hidden = !hint || sim.placeDone || facing >= 0 || Date.now() < toastUntil;
  if (hint) set($('hint'), hint);
  const v = world.aim;
  $('home').hidden = Math.abs(v.turn) + Math.abs(v.tilt) + Math.abs(v.zoom - 1) < 0.15;
}
function hintNow() {
  if (sim.flights) return '';
  if (!sim.total.marks) return 'Tap a crumb. Your foragers will follow the scent.';
  if (!sim.dug && !sim.queue.length) return sim.sugar >= sim.digCost ? 'Enough sugar to dig! Tap a dashed patch of soil in the nest.' : 'Scent fades, so keep laying it. Sugar digs the nest, protein raises ants.';
  if (!sim.total.guards && sim.left < sim.total0 * 0.62 && sim.share.guard < 0.1) return 'A woodlouse guards the biscuit. Make some ants soldiers in the Colony tab.';
  if (sim.stuck === 'room' && sim.dug < 3 && sim.sugar >= sim.digCost) return 'The nest is full. Dig another gallery.';
  return '';
}
function toast(text, seconds = 3) {
  $('toast').textContent = text;
  $('toast').classList.remove('on');
  void $('toast').offsetWidth;
  $('toast').classList.add('on');
  $('toast').style.animationDuration = `${seconds}s`;
  toastUntil = Date.now() + seconds * 1000;
}
function float(x, y, text, kind = '') {
  if ($('floats').childElementCount > 24) return;
  const e = el('span', { className: kind, textContent: text });
  e.style.left = `${clamp(x, 50, world.w - 50)}px`;
  e.style.top = `${y}px`;
  e.onanimationend = () => e.remove();
  $('floats').append(e);
}
// The label over the food last touched or pointed at.
function drawTag() {
  const i = tagged.until > performance.now() ? tagged.i : world.hover;
  const o = sim.items[i];
  const show = o && o.left > 0 && !world.travel && i !== facing;
  $('tag').hidden = !show;
  if (!show) return;
  const at = world.screenOf(i);
  $('tag').style.transform = `translate(${clamp(at.x, 80, world.w - 80)}px, ${Math.max(70, at.y - 8)}px) translate(-50%, -100%)`;
  const locked = o.guard && o.guard.hp > 0;
  set($('tag'), locked ? `${foodOf(o).name}, guarded` : `${foodOf(o).name}: ${taste(o.sugar)}${o.scent > 0 ? `, scent ${Math.ceil(o.scent * sim.fx.scentLife)} s` : ''}`);
}

// ---------------------------------------------------------------- playing

function touch(px, py) {
  sound.wake();
  const hit = world.pick(px, py);
  if (sim.fight && hit?.type !== 'cell' && hit?.type !== 'guest') {
    const g = world.guards.find(g => g.i === sim.fight.i);
    const at = world.screen(g.at.x, world.height(g.at.x, g.at.z) + 1, g.at.z);
    if (hit?.i === sim.fight.i || Math.hypot(at.x - px, at.y - py) < 90) {
      if (performance.now() - (touch.last || 0) < 90) return;
      touch.last = performance.now();
      const damage = sim.hit();
      g.hurt = 1;
      world.burst(g.at.x, g.at.z, '#fff1c9', 4, 0.8);
      float(px, py - 20, `-${fmt(damage, true)}`, 'hit');
      sound.play('hit');
      return;
    }
  }
  if (!hit) {
    facing = -1;
    return refresh();
  }
  if (hit.type === 'guest') {
    const { x, z } = sim.guest;
    world.guestSpin = 1;
    world.burst(x, z, '#fff1c9', 5);
    sound.play('hit');
    sim.tapGuest();
  } else if (hit.type === 'guard') {
    facing = hit.i;
    sound.play('mark');
  } else if (hit.type === 'food') {
    facing = -1;
    if (sim.mark(hit.i)) sound.play('mark');
    tagged = { i: hit.i, until: performance.now() + 2500 };
  } else {
    selected = hit.i;
    world.selected = hit.i;
    openTab('nest');
    sound.play('mark');
  }
  refresh();
}

const fingers = new Map();
let drag = 0;
let pinch = 0;
const canvas = $('view');
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY, button: e.button });
  if (fingers.size === 1) drag = 0;
  else drag = 99;
  pinch = 0;
};
canvas.onpointermove = e => {
  const f = fingers.get(e.pointerId);
  if (!f) {
    const hit = world.pick(e.offsetX, e.offsetY);
    world.hover = hit && hit.i >= 0 && hit.type !== 'cell' ? hit.i : -1;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    return;
  }
  const [dx, dy] = [e.offsetX - f.x, e.offsetY - f.y];
  if (fingers.size === 1) {
    drag += Math.abs(dx) + Math.abs(dy);
    if (drag > 9) {
      if (f.button === 2 || world.aim.zoom > 1.25) world.panBy(dx, dy);
      else world.turnBy(dx, dy);
    }
  }
  [f.x, f.y] = [e.offsetX, e.offsetY];
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()];
    const gap = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) world.zoomBy(gap / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinch = gap;
    world.panBy(dx / 2, dy / 2);
  }
};
canvas.onpointerup = e => {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  pinch = 0;
  if (f && drag <= 9 && f.button === 0) touch(e.offsetX, e.offsetY);
  if (e.pointerType !== 'mouse') world.hover = -1;
};
canvas.onpointercancel = e => fingers.delete(e.pointerId);
canvas.onpointerleave = () => (world.hover = -1);
canvas.oncontextmenu = e => e.preventDefault();
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  world.zoomBy(Math.exp(-e.deltaY * 0.0012), e.offsetX, e.offsetY);
}, { passive: false });

$('home').onclick = () => world.home();
$('craving').onclick = () => {
  // Lay scent on the nearest of what she wants.
  const i = sim.items.findIndex(o => o.kind === sim.craving?.kind && o.left > 0 && o.scent < 0.6);
  if (i >= 0 && sim.mark(i)) {
    sound.wake();
    sound.play('mark');
    tagged = { i, until: performance.now() + 2500 };
  }
  refresh();
};
$('attack').onclick = () => {
  sound.wake();
  if (sim.fight) sim.retreat();
  else sim.attack(facing);
  refresh();
};
$('guardClose').onclick = () => {
  facing = -1;
  refresh();
};
$('move').onclick = () => {
  sound.wake();
  if (sim.lastPlace) return openTab('queens');
  sim.move();
};
$('autoAttack').onchange = e => (sim.settings.attack = e.target.checked);
$('fly').onclick = () => {
  set($('flyAsk'), `She will be a ${SPECIES[next].name.toLowerCase()} and take ${count(sim.wingsNow, 'wing')}. This colony, its nest and its stores stay behind. Wings, gifts and goals are kept.`);
  $('flyBox').returnValue = '';
  $('flyBox').showModal();
};
$('flyBox').onclose = () => {
  if ($('flyBox').returnValue !== 'yes' || !sim.fly(next)) return;
  save();
  openTab('queens');
  $('wings').scrollIntoView();
};
$('endBox').onclose = () => $('endBox').returnValue === 'fly' && openTab('queens');

// ---------------------------------------------------------------- what the game reports

function hear(e) {
  const at = o => [o.x, o.z];
  const o = sim.items[e.i];
  if (e.type === 'arrive') {
    world.show(sim, sim.place > 0);
    facing = world.hover = -1;
    if (sim.place > 0) {
      sound.play('travel');
      toast(PLACES[sim.place].name, 4);
    }
  } else if (e.type === 'founded') {
    selected = world.selected = -1;
    world.home();
    sound.play('fly');
    toast(`A new colony. ${fmt(e.gain)} wings to spend.`, 5);
  } else if (e.type === 'gone') {
    world.burst(...at(o), FOOD_COLORS[foodOf(o).id], 10 + o.size * 4);
    world.routes = world.routes.map((r, i) => (sim.items[i].left <= 0 ? r : undefined));
    sound.play('gone');
  } else if (e.type === 'digging') sound.play('dig');
  else if (e.type === 'dug') {
    sound.play('dug');
    cellKey = '';
  } else if (e.type === 'fight') {
    sound.play('fight');
    toast(`Attack!`, 1.5);
  } else if (e.type === 'won') {
    sound.play('won');
    world.burst(...at(o), '#ffe08a', 40, 1.4);
    toast(`${o.guard.name} beaten. ${e.lost >= 1 ? `${count(Math.floor(e.lost), 'ant')} lost.` : 'Nobody lost.'}`);
  } else if (e.type === 'lost') {
    sound.play('lost');
    toast(e.fled ? 'Your soldiers fell back.' : `${o.guard.name} won. Raise more soldiers and try again.`);
  } else if (e.type === 'craving') sound.play('craving');
  else if (e.type === 'pleased' || e.type === 'caught') {
    sound.play('pleased');
    const p = e.type === 'caught' ? world.screen(e.x, 2, e.z) : { x: world.w / 2, y: world.h * 0.3 };
    if (e.type === 'caught') world.burst(e.x, e.z, '#ffe08a', 26, 1.3);
    float(p.x, p.y, `+${fmt(e.gain.sugar)} sugar`, 'sugar');
    float(p.x, p.y + 26, `+${fmt(e.gain.protein)} protein`, 'protein');
    toast(e.type === 'caught' ? `${PLACES[sim.place].guest} caught!` : 'The queen is delighted');
  } else if (e.type === 'cleared') {
    sound.play('cleared');
    for (let i = 0; i < 9; i++) world.burst(-11 + i * 2.8, -4 + (i % 3) * 3, ['#e5352b', '#ffd23f', '#1f8f52'][i % 3], 14, 1.6);
    if (sim.lastPlace) end();
    save();
  } else if (e.type === 'goal') {
    sound.play('goal');
    toast(`Goal met: ${e.goal.text}`, 4);
  }
}
function end() {
  set($('endText'), `It started with a breadcrumb. Now the planet is bare, and ${fmt(sim.ants)} ants are standing on it, looking hungry.`);
  fill($('endList'), [['This colony took', span(sim.life)], ['Time in all', span(sim.total.time)], ['Queens', fmt(sim.flights + 1)], ['Goals met', `${sim.goals.length} of ${GOALS.length}`]]);
  $('endBox').returnValue = '';
  if (!$('endBox').open) $('endBox').showModal();
}

// ---------------------------------------------------------------- saving and time away

function pack() {
  return { game: 'every-crumb', saved: Date.now(), tab: TAB, next, state: sim.save() };
}
function save() {
  if (stopped) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(pack()));
  } catch {
    // Private windows can refuse. The game still plays.
  }
}
const encode = data => btoa(unescape(encodeURIComponent(JSON.stringify(data))));
const decode = text => JSON.parse(decodeURIComponent(escape(atob(text.replace(/\s/g, '')))));
function start(data) {
  sim = new Sim(data?.state);
  sim.events.length = 0;
  next = SPECIES[data?.next] ? data.next : sim.species;
  selected = world.selected = facing = -1;
  sound.on = sim.settings.sound;
  cellKey = '';
  world.travel = null;
  if (data) passTime((Date.now() - data.saved) / 1000);
  world.show(sim, false);
  lastSeen = Date.now();
}
// Catches up on time the page was shut or asleep. A clock that went backwards counts as no time at all.
function passTime(seconds) {
  if (!(seconds > 1)) return;
  const r = sim.catchUp(seconds);
  sim.events.length = 0;
  if (seconds >= AWAY_FREE) showAway(r);
  return r;
}
function showAway(r) {
  const rows = [['Food carried home', fmt(r.eaten)]];
  if (r.ants >= 1) rows.push(['New ants', fmt(r.ants)]);
  if (r.sugar > 0) rows.push(['Sugar', `+${fmt(r.sugar)}`]);
  if (r.protein > 0) rows.push(['Protein', `+${fmt(r.protein)}`]);
  if (r.dug) rows.push(['Chambers dug', fmt(r.dug)]);
  if (r.guards) rows.push(['Guards beaten', fmt(r.guards)]);
  set($('awayText'), `You were gone ${span(r.time)}. ${sim.place > r.from ? `The colony finished ${the(PLACES[r.from].name)} and moved on to ${the(PLACES[sim.place].name)}.` : `The colony kept at ${the(PLACES[sim.place].name)}, now ${Math.floor(100 - (100 * sim.left) / sim.total0)}% eaten.`}`);
  fill($('awayList'), rows);
  const night = sim.awayPace < 1 ? `Nobody lays scent while you are gone, and the ants rest: they work ${pct(sim.awayPace)} of the time. Night foragers, bred in by later queens, raise that.` : 'Your night foragers never rest.';
  const held = !sim.placeDone && !sim.items.some(o => o.left > 0 && !(o.guard && o.guard.hp > 0));
  set($('awayNote'), `${held ? 'Only guarded food is left here, so raise more soldiers. ' : ''}${sim.stuck === 'room' ? 'The nest is full, so no more ants can hatch until you dig or improve galleries. ' : ''}${night}`);
  if (!$('awayBox').open) $('awayBox').showModal();
}

$('saves').onclick = () => {
  $('saveText').value = encode(pack());
  set($('saveNote'), '');
  $('saveBox').showModal();
};
$('copy').onclick = async () => {
  $('saveText').select();
  try {
    await navigator.clipboard.writeText($('saveText').value);
    set($('saveNote'), 'Copied.');
  } catch {
    set($('saveNote'), 'Select the text and copy it yourself: the browser would not allow it.');
  }
};
$('import').onclick = () => {
  try {
    const data = decode($('saveText').value);
    if (data.game !== 'every-crumb') throw new Error();
    new Sim(data.state); // throws if it cannot be read, before anything is lost
    $('saveBox').close();
    start(data);
    save();
    openTab('colony');
    toast('Save imported');
  } catch {
    set($('saveNote'), 'That is not a complete Every Crumb save. Nothing was changed.');
  }
};
$('saveClose').onclick = () => $('saveBox').close();
$('sound').onclick = () => {
  sim.settings.sound = sound.on = !sim.settings.sound;
  sound.wake();
  sound.play('buy');
  refresh();
};
$('instinct').onclick = () => {
  sim.settings.instinct = !sim.settings.instinct;
  refresh();
};
$('reset').onclick = () => {
  $('resetBox').returnValue = '';
  $('resetBox').showModal();
};
$('resetBox').onclose = () => {
  if ($('resetBox').returnValue !== 'yes') return;
  localStorage.removeItem(SAVE_KEY);
  start();
  save();
  world.home();
  openTab('colony');
};
// Two tabs would overwrite each other's saves, so the older one stops.
addEventListener('storage', e => {
  if (e.key !== SAVE_KEY || !e.newValue || stopped) return;
  if (JSON.parse(e.newValue).tab === TAB) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('otherBox').showModal();
});
$('otherBox').onclose = () => {
  stopped = false;
  start(read());
  save();
};
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (data?.state) return data;
  } catch {
    // Start fresh below.
  }
  return undefined;
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// ---------------------------------------------------------------- the loop

let then = performance.now();
let panelIn = 0;
let saveIn = 10;
let slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped earlier than the script that asked for it.
  const real = Math.max(0, (now - then) / 1000);
  then = now;
  if (stopped) return;
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) {
    const place = sim.place;
    passTime(gap);
    if (sim.place !== place) world.show(sim, false);
  }
  const dt = Math.min(real, 0.1);
  // On a slow machine, or in a throttled tab, the colony still keeps real time.
  if (!world.travel) for (let left = Math.min(real, 5); left > 0; left -= 0.1) sim.step(Math.min(left, 0.1));
  if (sim.items.some(o => o.scent > 0) && Math.random() < dt * 7) sound.play('munch');
  for (let i = 0; i < sim.events.length; i++) hear(sim.events[i]);
  sim.events.length = 0;
  world.draw(dt);
  drawTag();
  // Fewer ants on machines that cannot keep up.
  slow = slow * 0.98 + (real > 0.03 && real < 0.12 ? 0.02 : 0);
  if (slow > 0.6 && world.quality > 0.25) {
    world.quality *= 0.7;
    slow = 0;
  }
  if ((panelIn -= real) <= 0) {
    panelIn = 0.2;
    refresh();
  }
  if ((saveIn -= real) <= 0) {
    saveIn = 10;
    save();
  }
}

try {
  start(read());
} catch {
  // A damaged save: keep a copy out of the way and begin again.
  localStorage.setItem(`${SAVE_KEY}-damaged`, localStorage.getItem(SAVE_KEY));
  start();
}
openTab('colony');
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  right: ['scroll', 'Closer or further'],
  lb: ['last #tabs [data-tab]', 'Tab before'],
  rb: ['next #tabs [data-tab]', 'Next tab'],
  b: null,
  start: ['#tabs [data-tab=more]', 'More'],
});
