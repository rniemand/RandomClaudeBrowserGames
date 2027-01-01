// Input, cards, shop, dialogs, saving, time away and the main loop.

const TAB = Math.random().toString(36).slice(2);
const OPENED = Date.now();
const slot = new SaveSlot('high-and-dry-save');
const sound = new Sound();
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
let sim = null;
let world = null;
let stopped = false;

// ---------------------------------------------------------------- words and numbers

const UNITS = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc', 'no', 'dc'];
function short(n) {
  if (n < 1000) return n > 0.05 && n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (e >= UNITS.length) return n.toExponential(1).replace('e+', 'e');
  const v = n / 1000 ** e;
  return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)}${UNITS[e]}`;
}
// Costs are rounded up, so that a price is never shown as affordable when it is not.
const price = n => short(n < 1000 ? Math.ceil(n) : n);
const duration = s => (s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : s < 360000 ? `${(s / 3600).toFixed(1).replace('.0', '')} h` : 'ages');
const percent = g => (Math.abs(g) < 0.0005 ? '+0%' : `${g < 0 ? '−' : '+'}${Math.abs(g) >= 9.995 ? short(Math.abs(g) * 100) : Math.abs(g * 100).toFixed(Math.abs(g) < 0.0995 ? 1 : 0)}%`);
const lower = ids => ids.map(k => KINDS[k].name.toLowerCase());
const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};

function note(title, text = '', seconds = 6) {
  const li = element('li', {}, element('b', {}, title), text);
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), seconds * 1000);
}
let bannerLeft = 0;
function banner(small, big, text = '', seconds = 2.6) {
  write('bannerSmall', small);
  write('bannerBig', big);
  write('bannerText', text);
  $('banner').classList.remove('new');
  void $('banner').offsetWidth; // starts the animation again
  $('banner').classList.add('new');
  bannerLeft = seconds;
}
function float(text, grade) {
  const el = element('span', { className: `float ${grade}` }, text);
  $('bottom').append(el);
  setTimeout(() => el.remove(), 1100);
}
const open = id => {
  letGoOfAll();
  if (!$(id).open) $(id).showModal();
};

// ---------------------------------------------------------------- what happened

function hear() {
  const { events } = sim;
  sim.events = [];
  for (const e of events) {
    if (e.type === 'heave') {
      hold.on = hold.latched = false;
      world.heaved(e.grade, e.wave);
      sound.play(e.wave ? 'wave' : e.grade, sim.swell);
      float(e.wave ? 'Great wave! Everything ×2' : `${{ perfect: 'Perfect', good: 'Good', weak: 'Too ' + (e.early ? 'soon' : 'late') }[e.grade]} +${short(Math.max(1, e.gold))}`, e.wave ? 'wave' : e.grade);
    } else if (e.type === 'level') {
      world.rose(e.terrace);
      if (e.level === LAST) world.meet = 14;
      const place = PLACES[e.level - 1];
      if (e.terrace) banner(e.level === LAST ? 'The whole city' : `Terrace ${e.terrace} is dry`, place, CARVINGS[e.terrace - 1], 8);
      else banner(`Level ${e.level}`, place);
      sound.play(e.end ? 'end' : e.terrace ? 'terrace' : 'level', e.level);
      const fresh = KIND_IDS.find(k => KINDS[k].from === e.level - 1 && e.level > 1);
      if (fresh && !sim.dives) note(`New: ${KINDS[fresh].name.toLowerCase()}`, KINDS[fresh].text, 8);
      if (e.end) setTimeout(() => open('endBox'), 9000);
      save();
    } else if (e.type === 'chosen') {
      world.build(sim);
      world.placed(e.what, e.at, sim.wonders.length);
      sound.play(e.what === 'wonder' ? 'wonder' : 'build');
      if (e.what === 'wonder') banner('A wonder', WONDERS[e.card.id].name, WONDERS[e.card.id].text, 4);
    } else if (e.type === 'mile') {
      sound.play('mile');
      if (!sim.dives) note(`${KINDS[e.id].name} level ${e.level}`, 'They count double from now on.', 4);
    } else if (e.type === 'visit') sound.play('manta');
    else if (e.type === 'manta') {
      sound.play('gift');
      const { x, y, z } = world.mantaAt;
      world.sparks(70, [x, y, z], 3, [0.6, 2, 2.6]);
      note('The manta sings', e.gift === 'gold' ? `${short(e.amount)} gold floats up` : e.gift === 'lift' ? `The city lifts by ${short(e.amount)}` : `Everything ×2 for ${e.amount} seconds`, 5);
    }
  }
}

// ---------------------------------------------------------------- heaving

// A press shorter than TAP starts a breath that lasts until the next press, for those who cannot hold.
const TAP = 180;
const hold = { on: false, latched: false, wanted: false, at: 0 };
function letGoOfAll() {
  Object.assign(hold, { on: false, latched: false, wanted: false });
  sim?.cancel();
}
function heaveDown() {
  if (hold.latched) {
    hold.latched = false;
    letGo();
    return;
  }
  hold.wanted = false;
  if (sim.press()) {
    hold.on = true;
    hold.at = performance.now();
  } else hold.wanted = true; // still resting: starts as soon as it can
}
function heaveUp() {
  hold.wanted = false;
  if (!hold.on) return;
  hold.on = false;
  if (performance.now() - hold.at < TAP) hold.latched = true;
  else letGo();
}
function letGo() {
  const early = sim.breath !== null && sim.breath < sim.mark;
  sim.release();
  const e = sim.events.findLast(x => x.type === 'heave');
  if (e) e.early = early;
  hear();
  refresh();
}

// ---------------------------------------------------------------- the cards

let pictures = {};
const cards = ['A', 'S', 'D', 'F'].map((key, i) => {
  const b = element('button', { className: 'card' });
  const img = element('img', { alt: '' });
  const name = element('b');
  const gain = element('span', { className: 'gain' });
  const more = element('span', { className: 'more' });
  b.append(img, name, gain, more, element('kbd', {}, key));
  b.onclick = () => choose(i);
  $('cards').append(b);
  return { b, img, name, gain, more };
});
function choose(i) {
  if (!sim.offer?.cards[i]) return;
  sim.choose(i);
  hear();
  refresh();
  // The cards may be gone now, and the focus should not go with them.
  if ($('offer').hidden && document.activeElement === document.body) $('heave').focus({ preventScroll: true });
}
let offerShown = '';
function refreshOffer() {
  const { offer } = sim;
  if ($('offer').hidden !== !offer) $('offer').hidden = !offer;
  if (!offer) {
    offerShown = '';
    return;
  }
  const key = JSON.stringify([offer, sim.levels, sim.wonders, sim.plotsDue]);
  if (key === offerShown) return;
  offerShown = key;
  const { type, at } = offer;
  const more = type === 'plot' ? sim.plotsDue - 1 : 0;
  write('offerText', type === 'wonder' ? 'Choose a wonder' : `What stands on ${PLACES[at].replace(/^The /, 'the ')}?${more ? ` ${more} more to choose` : ''}`);
  cards.forEach(({ b, img, name, gain, more }, i) => {
    const card = offer.cards[i];
    b.hidden = !card;
    if (!card) return;
    const what = (type === 'wonder' ? WONDERS : KINDS)[card.id];
    img.src = pictures[card.id] ?? '';
    b.classList.toggle('grand', !!card.grand);
    b.classList.toggle('wonder', type === 'wonder');
    set(name, `${card.grand ? 'Grand ' : ''}${card.grand ? what.name.toLowerCase() : what.name}`);
    if (type === 'wonder') {
      set(gain, what.text);
      set(more, '');
      return;
    }
    const then = sim.with(card, type);
    const { now } = sim;
    const gains = [['gold', 'Gold'], ['lift', 'Lift'], ['hand', 'Heaves'], ['cheap', 'Prices']].map(([k, label]) => [label, then[k] / (now[k] || Infinity) - 1, now[k]]).filter(([, g, was]) => !was || Math.abs(g) > 0.0005);
    // From nothing there is no percentage.
    set(gain, gains.map(([label, g, was]) => (was ? `${label} ${percent(g)}` : `Starts earning ${label.toLowerCase()}`)).join(', ') || what.text);
    const liked = new Set([...NEAR[at]].map(j => sim.plots[j]?.kind).filter(k => what.likes.includes(k)));
    const wants = new Set([...NEAR[at]].map(j => sim.plots[j]?.kind).filter(k => k && KINDS[k].likes.includes(card.id)));
    set(more, liked.size ? `Likes the ${lower([...liked]).join(' and ')} next door` : wants.size ? `The ${lower([...wants])[0]} next door like it` : `Likes ${lower(what.likes).join(' and ')}`);
    more.classList.toggle('yes', liked.size + wants.size > 0);
  });
}

// ---------------------------------------------------------------- the shop

const AMOUNTS = ['1', '10', 'Most'];
let tab = 'city';
let amount = '1';
const howMany = kind => (kind === 'gifts' ? 1 : amount === 'Most' ? Infinity : Number(amount));
// A row is never rebuilt or really disabled, so it keeps the keyboard focus. Rows are in the order of the number keys.
const rows = { city: [], deep: [] };
function row(pane, kind, id) {
  const b = element('button', { className: 'buy' });
  const count = element('small');
  const text = element('span', { className: 'what' });
  const cost = element('div');
  const extra = element('small');
  const mile = element('i', { className: 'mile' });
  const what = kind === 'gifts' ? GIFTS[id] : KINDS[id];
  const img = element('img', { alt: '' });
  const r = { kind, id, what, b, count, text, cost, extra, mile, img };
  b.append(element('span', { className: 'key' }, String((rows[pane].length + 1) % 10)));
  if (kind === 'levels') b.append(img);
  b.append(element('div', {}, element('b', {}, what.name, count), text), element('div', { className: 'cost' }, cost, extra));
  if (kind === 'levels') b.append(mile);
  b.onclick = () => buy(r);
  rows[pane].push(r);
  $(pane).append(b);
}
function buy(r) {
  if (!r || r.b.hidden) return;
  if (!sim.buy(r.kind, r.id, howMany(r.kind))) return sound.play('no');
  sound.play('buy');
  hear();
  queueMicrotask(refresh);
  if (r.kind === 'gifts') save();
}
KIND_IDS.forEach(k => row('city', 'levels', k));
const cityHint = element('p', { className: 'hint' });
$('city').append(cityHint);
const diveGo = element('button', { className: 'go' }, 'Dive ', element('kbd', {}, 'X'));
const diveTitle = element('b');
const diveSays = element('p');
diveGo.onclick = askDive;
const pearlHint = element('p', { className: 'hint' });
$('deep').append(element('div', { id: 'dive' }, diveTitle, diveSays, diveGo), pearlHint);
Object.keys(GIFTS).forEach(k => row('deep', 'gifts', k));

// What some levels of a kind give, in the figure that matters to it.
function gives(id, n) {
  const then = sim.rates({ levels: { ...sim.levels, [id]: sim.levels[id] + n } });
  const { now } = sim;
  const key = { home: 'gold', market: 'gold', belfry: 'lift', observatory: 'lift', harbour: 'hand', library: 'cheap', garden: 'gold' }[id];
  const label = { gold: 'gold', lift: 'lift', hand: 'heaves', cheap: 'prices' }[key];
  return `${percent(then[key] / now[key] - 1)} ${id === 'garden' ? 'both' : label}`;
}
function refreshShop() {
  let can = false;
  for (const r of rows.city) {
    const q = sim.quote('levels', r.id, howMany('levels'));
    const has = sim.plots.some(p => p.kind === r.id);
    r.b.hidden = !has;
    if (!has) continue;
    const level = sim.levels[r.id];
    r.b.setAttribute('aria-disabled', !(q.n && q.cost <= sim.gold));
    set(r.count, `level ${level}`);
    set(r.text, r.what.text);
    set(r.cost, q.n ? price(q.cost) : 'All');
    set(r.extra, q.n ? `${q.n > 1 ? `${q.n}: ` : ''}${gives(r.id, q.n)}` : '');
    r.mile.style.transform = `scaleX(${(level % MILE) / MILE})`;
  }
  for (const r of rows.deep) {
    const q = sim.quote('gifts', r.id);
    const has = sim.gifts[r.id];
    r.b.setAttribute('aria-disabled', !(q.n && q.cost <= sim.pearls));
    set(r.count, r.what.most > 1 && has ? String(has) : '');
    set(r.text, r.what.text);
    set(r.cost, q.n ? plural(q.cost, 'pearl') : has ? 'Yours' : '');
    set(r.extra, '');
    if (q.n && q.cost <= sim.pearls) can = true;
  }
  const next = KIND_IDS.find(k => KINDS[k].from > sim.level);
  set(cityHint, sim.level < 1 ? 'A thousand years ago a city went under here. Only its lantern is still dry. Heave until the first street comes up.' : `Every ${MILE} levels a kind doubles.${next ? ` ${KINDS[next].name} come at level ${KINDS[next].from + 1}.` : ''}`);

  const { gain, goal } = sim;
  const stale = sim.level < goal;
  set(diveTitle, gain ? 'The city wants to go under' : 'Something down there is still tired');
  set(diveSays, !gain ? `Bring the city up to level ${DIVE_FROM}. Then it can dive, and come up in another sea with pearls.` : stale ? `Dive now for ${plural(gain, 'pearl')}. Level ${goal} would pay in full.` : `Dive now for ${plural(gain, 'pearl')}.${sim.level < LAST ? ' Every level further makes it more.' : ''}`);
  diveGo.setAttribute('aria-disabled', !gain);
  set(pearlHint, `${plural(sim.pearls, 'pearl')} to spend. Gifts from the deep are for good.${sim.dives ? ` Your dives make gold and lift ×${sim.past.toFixed(1)}.` : ''}`);
  if (gain && !stale) can = true;

  const deepShown = sim.dives > 0 || sim.level >= 12;
  if (!deepShown) tab = 'city';
  for (const b of document.querySelectorAll('[data-open]')) {
    const { open: name } = b.dataset;
    b.hidden = name === 'deep' && !deepShown;
    b.setAttribute('aria-pressed', name === tab);
    b.classList.toggle('can', name === 'deep' && name !== tab && can);
  }
  for (const b of document.querySelectorAll('[data-amount]')) b.setAttribute('aria-pressed', b.dataset.amount === amount);
  $('side').dataset.tab = tab;
}
function setAmount(a) {
  amount = a;
  refresh();
}
function show(name) {
  tab = name;
  refresh();
}
for (const b of document.querySelectorAll('[data-amount]')) b.onclick = () => setAmount(b.dataset.amount);
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => show(b.dataset.open);

// ---------------------------------------------------------------- the top and the bottom

for (let i = 0; i < SWELL; i++) $('pips').append(element('i'));
function refresh() {
  const { now, rush } = sim;
  write('gold', short(sim.gold));
  write('income', `+${short(now.gold * rush)} gold a second`);
  write('people', sim.people ? `${short(sim.people)} people` : SEAS[sim.sea].name);
  write('levelName', sim.level ? `Level ${sim.level}: ${PLACES[sim.level - 1]}` : 'Only the lantern is dry');
  const share = sim.level < LAST ? sim.lift / sim.need : 1;
  const wait = (sim.need - sim.lift) / (now.lift * rush);
  write('levelLeft', sim.level === LAST ? 'All of it is up' : wait > 36000 ? `${Math.floor(share * 100)}%` : `next in ${duration(wait)}`);
  $('barFill').style.transform = `scaleX(${share})`;
  $('bar').setAttribute('aria-valuenow', Math.floor(share * 100));
  $('view').classList.toggle('rush', sim.wave > 0);
  write('swellText', sim.wave > 0 ? `Great wave ×${WAVE_PAY}, ${Math.ceil(sim.wave)} s` : sim.swell ? `Swell +${Math.round(sim.swell * SWELL_PAY * 100)}%` : '');
  [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < sim.swell || sim.wave > 0));
  $('mantaCall').hidden = sim.mantaHere <= 0;
  write('tip', tipText());
  refreshOffer();
  world.covered = Math.max(0.07, ($('bottom').offsetHeight - $('progress').offsetHeight) / 2 / $('view').offsetHeight);
  refreshShop();
}
// Only in the first city, one thing at a time.
function tipText() {
  const { stats, level } = sim;
  const touch = coarse.matches;
  if (sim.dives || sim.offer) return '';
  if (stats.perfect < 3 && level < 3) return `Hold ${touch ? 'the bar or the sea' : 'Space, or press on the sea'}. Let go when the light is in the gold ring`;
  if (level >= 1 && level < 4 && sim.levels.home < 3 && sim.gold >= sim.quote('levels', 'home').cost) return `Spend gold on homes${touch ? '' : ' with 1'}`;
  if (level < 8 && level > 1 && !stats.waves) return `${SWELL - sim.swell} more perfect heaves make a great wave`;
  if (sim.gain && level < 24) return `The city can dive now${touch ? '' : ' (X)'}. It will come up stronger, in another sea`;
  return '';
}
// The bar, every frame.
function drawBar() {
  const b = sim.breath;
  const f = 1 / GASP;
  $('heaveFill').style.transform = `scaleX(${b === null ? 0 : Math.min(1, b * f)})`;
  $('heaveMark').style.left = `${(sim.mark - sim.band) * f * 100}%`;
  $('heaveMark').style.width = `${sim.band * 2 * f * 100}%`;
  const on = b !== null && Math.abs(b - sim.mark) <= sim.band;
  $('heave').classList.toggle('on', on);
  write('heaveText', b === null ? 'Hold to heave' : on ? 'Let go!' : b > sim.mark ? 'Too long' : hold.latched ? 'Tap in the gold' : 'Wait for the gold');
  sound.hold(b, on);
}

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('menu').onclick = () => open('menuBox');
const swap = (from, to) => {
  $(from).close();
  open(to);
};
$('helpOpen').onclick = () => swap('menuBox', 'helpBox');
$('wondersOpen').onclick = () => {
  $('wondersList').replaceChildren(...Object.keys(WONDERS).map(k => element('li', { className: sim.wonders.includes(k) ? 'have' : '' }, element('img', { src: pictures[k] ?? '', alt: '' }), element('div', {}, element('b', {}, WONDERS[k].name), sim.wonders.includes(k) ? ' (standing)' : '', element('br'), WONDERS[k].text))));
  let left = sim.top;
  $('carvings').replaceChildren(...CARVINGS.map((c, i) => ((left -= RINGS[i]) >= 0 ? element('li', {}, c) : element('li', { className: 'none' }, `Terrace ${i + 1} is still under water.`))));
  swap('menuBox', 'wondersBox');
};
$('statsOpen').onclick = () => {
  const s = sim.stats;
  $('statsList').replaceChildren(...[
    ['Highest city', `level ${sim.top} of ${LAST}`], ['Dives', sim.dives], ['Seas dived from', `${sim.stars.length} of ${Object.keys(SEAS).length}`], ['Heaves', s.heaves.toLocaleString()], ['Perfect ones', s.perfect.toLocaleString()],
    ['Great waves', s.waves.toLocaleString()], ['Mantas called', s.mantas.toLocaleString()], ['Gold in all', short(s.earned)], ['Time above water', duration(s.time)],
  ].map(([name, value]) => element('tr', {}, element('td', {}, name), element('td', {}, String(value)))));
  swap('menuBox', 'statsBox');
};
function askDive() {
  const { gain } = sim;
  if (!gain) return sound.play('no');
  write('diveText', `You get ${plural(gain, 'pearl')}. Gold, quarters and wonders go under. Gifts stay${sim.stars.includes(sim.sea) ? `, and gold and lift grow by ${Math.round((AGAIN - 1) * 100)}%` : `, and because it is your first dive from here, gold and lift grow by ${Math.round((STAR - 1) * 100)}%`} for good.`);
  const ids = Object.keys(SEAS);
  const best = ids.find(k => sim.seaOpen(k) && k !== sim.sea && !sim.stars.includes(k)) ?? ids.find(k => sim.seaOpen(k) && k !== sim.sea);
  $('seas').replaceChildren($('seas').firstElementChild, ...ids.map(k => {
    const can = sim.seaOpen(k);
    const input = element('input', { type: 'radio', name: 'sea', value: k, disabled: !can, checked: k === best });
    const look = LOOKS[k];
    const swatch = element('i');
    const css = c => `#${c.toString(16).padStart(6, '0')}`;
    swatch.style.background = `linear-gradient(${css(look[1].top)}, ${css(look[0].low)} 48%, ${css(look[1].shal)} 52%, ${css(look[1].deep)})`;
    const fresh = !sim.stars.includes(k) && k !== sim.sea;
    return element('label', {}, input, swatch, element('div', {}, element('b', {}, SEAS[k].name), can && fresh ? ' (new)' : '', element('span', {}, can ? SEAS[k].text : `Opens after ${plural(SEAS[k].open - 1 - sim.dives, 'more dive')}.`)));
  }));
  open('diveBox');
}
$('diveGo').onclick = () => {
  const sea = document.querySelector('[name=sea]:checked')?.value;
  $('diveBox').close();
  if (stopped || !sim.gain) return;
  sound.play('dive');
  // The water closes over the city, and opens again somewhere else.
  $('flood').classList.add('over');
  diving = performance.now() + 1500;
  divingTo = sea;
};
let diving = 0; // when it surfaces, or 0
let divingTo = '';
function surface() {
  if (!sim.dive(divingTo)) return $('flood').classList.remove('over');
  world.fresh = true;
  world.look = null;
  world.shown = '';
  world.plots = null;
  world.births = {};
  banner(`Dive ${sim.dives}`, SEAS[sim.sea].name, `${SEAS[sim.sea].text} You have pearls to spend.`, 6);
  show('deep');
  save();
  setTimeout(() => $('flood').classList.remove('over'), 250);
}
const showSettings = () => {
  write('sound', sound.on ? 'Sound is on' : 'Sound is off');
  $('council').hidden = !sim.gifts.council;
  write('council', sim.settings.council ? 'The council chooses if you wait' : 'The council never chooses');
};
$('menuBox').addEventListener('toggle', () => showSettings());
function setSound(on) {
  sim.settings.sound = on;
  sound.setOn(on);
  showSettings();
  save();
}
$('sound').onclick = () => setSound(!sound.on);
$('council').onclick = () => {
  sim.settings.council = !sim.settings.council;
  showSettings();
  save();
};
let sure = false;
$('keepOpen').onclick = () => {
  $('keepText').value = btoa(JSON.stringify(sim.save()));
  write('keepSays', '');
  sure = false;
  write('keepReset', 'Start over');
  swap('menuBox', 'keepBox');
};
$('keepText').onfocus = () => $('keepText').select();
$('keepLoad').onclick = () => {
  let next;
  try {
    next = new Sim(JSON.parse(atob($('keepText').value.trim())));
  } catch {
    write('keepSays', 'That is not a save of this game. Nothing has changed.');
    return;
  }
  use(next);
  save();
  $('keepBox').close();
  note('Loaded');
};
$('keepReset').onclick = () => {
  if (!sure) {
    sure = true;
    write('keepReset', 'Really lose everything?');
    return;
  }
  use(new Sim());
  save();
  $('keepBox').close();
};

// ---------------------------------------------------------------- keys, mouse and touch

function callManta() {
  if (!sim.call()) return;
  hear();
  refresh();
  if (document.activeElement === document.body) $('heave').focus({ preventScroll: true });
}
$('mantaCall').onclick = callManta;
const KEYS = {
  a: () => choose(0), s: () => choose(1), d: () => choose(2), f: () => choose(3), c: callManta,
  q: () => show('city'), w: () => !document.querySelector('[data-open=deep]').hidden && show('deep'),
  b: () => setAmount(AMOUNTS[(AMOUNTS.indexOf(amount) + 1) % 3]), x: askDive,
  m: () => {
    setSound(!sound.on);
    note(sound.on ? 'Sound is on' : 'Sound is off', '', 2);
  },
  escape: () => open('menuBox'),
};
const steer = {};
const isHeave = e => e.code === 'Space' || (e.key === 'Enter' && document.activeElement === $('heave'));
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen() || stopped || diving > 0) return;
  const key = e.key.toLowerCase();
  // By place on the keyboard, so that Shift and other layouts do not matter.
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
  if (isHeave(e)) {
    if (!e.repeat) heaveDown();
  } else if (digit) buy(rows[tab][(Number(digit) + 9) % 10]);
  else if (/^arrow(left|right)$/.test(key) || (/^arrow(up|down)$/.test(key) && !$('side').contains(document.activeElement))) steer[key] = true;
  else if (!Object.hasOwn(KEYS, key)) return;
  else if (!e.repeat) KEYS[key]();
  e.preventDefault();
});
document.addEventListener('keyup', e => {
  delete steer[e.key.toLowerCase()];
  if (!isHeave(e) || dialogOpen()) return;
  // Otherwise letting go would also press the button that has the focus.
  e.preventDefault();
  heaveUp();
});
addEventListener('blur', () => {
  for (const k in steer) delete steer[k];
  letGoOfAll();
});

const DRAG = 14; // pixels before a press on the sea becomes a turn of the view
let press = null;
let pinch = 0;
const touches = new Map();
$('scene').addEventListener('pointerdown', e => {
  if (stopped || diving > 0) return;
  // Not on a synthetic event, which has no pointer to hold on to.
  if (e.isTrusted) $('scene').setPointerCapture(e.pointerId);
  touches.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (touches.size > 1) {
    letGoOfAll();
    press = null;
    pinch = 0;
    return;
  }
  if (e.button === 0 && world.onManta(e.offsetX, e.offsetY)) return callManta();
  press = { x: e.offsetX, y: e.offsetY, drag: e.button !== 0 };
  if (!press.drag) heaveDown();
});
$('scene').addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  const [x, y] = touches.get(e.pointerId);
  touches.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    const wide = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoomBy(pinch / wide);
    pinch = wide;
  }
  if (!press) return;
  if (!press.drag && Math.hypot(e.offsetX - press.x, e.offsetY - press.y) > DRAG) {
    press.drag = true;
    letGoOfAll();
  }
  if (!press.drag) return;
  world.turn += (e.offsetX - x) * 0.006;
  world.tilt = limit(world.tilt + (e.offsetY - y) * 0.004, 0.04, 1.2);
});
for (const type of ['pointerup', 'pointercancel']) {
  $('scene').addEventListener(type, e => {
    touches.delete(e.pointerId);
    if (press && !press.drag) heaveUp();
    press = null;
  });
}
const zoomBy = k => (world.zoom = limit(world.zoom * k, 0.45, 1.7));
$('scene').addEventListener('wheel', e => {
  e.preventDefault();
  zoomBy(Math.exp(e.deltaY * 0.001));
}, { passive: false });
$('scene').addEventListener('contextmenu', e => e.preventDefault());
$('heave').addEventListener('pointerdown', e => {
  if (e.button || stopped || diving > 0) return;
  if (e.isTrusted) $('heave').setPointerCapture(e.pointerId);
  heaveDown();
});
for (const type of ['pointerup', 'pointercancel']) $('heave').addEventListener(type, heaveUp);
$('heave').addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- saving

let lastSeen = Date.now();
function save() {
  if (stopped || !sim) return;
  slot.write({ saved: Date.now(), tab: TAB, state: sim.save() });
}
function use(next) {
  sim = next;
  sound.on = sim.settings.sound;
  if (sound.ctx) sound.setOn(sound.on);
  showSettings();
  Object.assign(hold, { on: false, latched: false, wanted: false });
  tab = 'city';
  bannerLeft = 0;
  diving = 0;
  $('flood').classList.remove('over');
  Object.assign(world, { fresh: true, look: null, shown: '', plots: null, births: {}, meet: 0 });
  lastSeen = Date.now();
  refresh();
}
function start() {
  const stored = slot.read();
  let next;
  if (stored) {
    try {
      next = new Sim(stored.state);
    } catch {
      slot.keepDamaged(stored);
    }
  }
  if (stored && !next) setTimeout(() => note('The save was damaged. A copy of it was kept.'));
  use(next ?? new Sim());
  if (next && Number.isFinite(stored.saved)) passTime((Date.now() - stored.saved) / 1000);
}
function passTime(seconds) {
  if (seconds < 5) return;
  const r = sim.catchUp(seconds);
  // Nobody was there to see it, so only the last of it is shown.
  sim.events = sim.events.filter(e => e.end);
  hear();
  refresh();
  if (r.time < 120 || (!r.gold && !r.levels)) return;
  const due = sim.plotsDue;
  write('awayText', `You were gone for ${duration(seconds)}. The city made ${short(r.gold)} gold${r.levels ? ` and rose by ${plural(r.levels, 'level')}` : ''}.${due > 0 ? ` ${plural(due, 'plot')} ${due === 1 ? 'waits' : 'wait'} for you to choose.` : ''}${seconds > r.time + 60 ? ` The bells stopped after ${Math.round(r.time / 3600)} hours.` : ''}`);
  if (!dialogOpen()) open('awayBox');
}
addEventListener('storage', e => {
  if (e.key !== slot.key || stopped) return;
  const other = slot.read();
  // A page saves as it is left, and that can arrive here after a reload. It is not another tab.
  if (!other || other.tab === TAB || !(other.saved > OPENED)) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  open('otherBox');
});
$('otherBox').onclose = () => {
  stopped = false;
  start();
  save();
};
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// ---------------------------------------------------------------- the loop

let refreshIn = 0;
let saveIn = 10;
let clock = 0;
// Moves the game on by hand, for tests.
function advance(seconds) {
  if (hold.wanted && sim.press()) Object.assign(hold, { wanted: false, on: true, at: performance.now() });
  sim.step(seconds);
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a hidden page gets no frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) passTime(gap);
  clock += dt;
  if (diving > 0) {
    world.fall += dt * 14; // the sea comes up over it
    if (performance.now() > diving) {
      diving = 0;
      surface();
    }
  } else if (!dialogOpen()) advance(dt);
  world.calm = still.matches;
  world.spinning = (steer.arrowleft ? 1 : 0) - (steer.arrowright ? 1 : 0);
  if (steer.arrowup || steer.arrowdown) zoomBy(Math.exp((steer.arrowdown ? 1 : -1) * dt));
  world.draw(sim, dt, clock);
  drawBar();
  if (bannerLeft > 0 && (bannerLeft -= dt) <= 0) $('banner').classList.remove('new');
  if ((refreshIn -= dt) <= 0) {
    refreshIn = 0.15;
    refresh();
  }
  if ((saveIn -= dt) <= 0) {
    saveIn = 10;
    save();
  }
}

try {
  world = new World($('scene'));
} catch (error) {
  console.warn(error);
  $('noScene').hidden = false;
  $('game').hidden = true;
}
if (world) {
  pictures = takePictures();
  for (const r of rows.city) r.img.src = pictures[r.id];
  new ResizeObserver(() => world.resize()).observe($('view'));
  world.resize();
  sound.listen();
  start();
  runLoop(tick);
}

// ---- controller ----
usePad({
  right: ['arrows', 'Turn the view'],
  x: ['Space', 'Hold to heave'],
  y: ['KeyC', 'Call a manta'],
  b: ['KeyB', 'How many to buy'],
  lb: ['last #tabs [data-open]', 'Tab before'],
  rb: ['next #tabs [data-open]', 'Next tab'],
  start: ['#menu', 'Menu'],
});
