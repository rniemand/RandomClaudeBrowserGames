// Input, panels, dialogs, saving, time away and the main loop.

const TAB = Math.random().toString(36).slice(2);
const OPENED = Date.now();
const slot = new SaveSlot('ai-slop-incremental-save');
const sound = new Sound();
const hall = new Hall($('hall'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
let sim = null;
let stopped = false;

// ---------------------------------------------------------------- words and numbers

const UNITS = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc', 'no', 'dc'];
function short(n) {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (e >= UNITS.length) return n.toExponential(1).replace('e+', 'e');
  const v = n / 1000 ** e;
  return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)}${UNITS[e]}`;
}
const cash = n => `$${short(n)}`;
// Costs are rounded up, so that a price is never shown as affordable when it is not.
const price = n => cash(n < 1000 ? Math.ceil(n) : n);
const watts = w => {
  const e = w < 1000 ? 0 : Math.min(6, Math.floor(Math.log10(w) / 3 + 1e-9));
  const v = w / 1000 ** e;
  return `${v < 10 ? v.toFixed(1) : Math.floor(v)} ${['', 'k', 'M', 'G', 'T', 'P', 'E'][e]}W`;
};
const duration = s => (s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : s < 360000 ? `${(s / 3600).toFixed(1).replace('.0', '')} h` : 'ages');
const sentence = card => `${WHO[card.who]} ${WHAT[card.what]}`;
const any = list => list[Math.floor(Math.random() * list.length)];

function note(title, text = '', seconds = 6) {
  const li = element('li', {}, element('b', {}, title), text);
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), seconds * 1000);
}
const open = id => {
  if (!$(id).open) $(id).showModal();
};

// ---------------------------------------------------------------- what happened

const newWith = model => ['chips', 'power', 'cool'].flatMap(kind => Object.values(KINDS[kind])).filter(x => x.from === model).map(x => x.name).concat(CLOUD.from === model ? CLOUD.name : [], WHO_IDS[3 + model] ? [`${TAGS[WHO_IDS[3 + model]].toLowerCase()} pictures`] : []);
const WHO_IDS = Object.keys(WHO);
function hear() {
  const events = sim.events;
  sim.events = [];
  for (const e of events) {
    if (e.type === 'post') showPost(e);
    else if (e.type === 'model') {
      const { name, says } = MODELS[e.model];
      const brings = newWith(e.model);
      note(`Model ${e.model}: ${name}`, `${says}${brings.length ? ` New: ${brings.join(', ')}.` : ''}`, 9);
      sound.play('model');
      if (e.end) open('endBox');
      save();
    }
  }
}
function showPost(e) {
  $('feed').hidden = false;
  $('feedPic').src = pictureOf(e.card);
  write('feedText', sentence(e.card));
  const kind = sim.model < 3 ? 'people' : sim.model < 8 ? any(['people', 'tired', 'tired']) : any(['tired', 'bots', 'bots']);
  write('feedSays', e.byIntern ? 'Posted by the intern.' : any(COMMENTS[kind]));
  $('feed').classList.remove('new');
  if (e.byIntern) return;
  void $('feed').offsetWidth; // starts the animation again
  $('feed').classList.add('new');
  sound.play('post', e.viral ? CHAIN : e.chain);
  if (e.fresh) sound.play('fresh');
  if (e.viral) sound.play('viral');
  const at = cards[lastPosted].b.getBoundingClientRect();
  const coin = element('span', { className: 'coin' }, `+${cash(e.pay)}`);
  coin.style.left = `${at.left + 14}px`;
  coin.style.top = `${at.top + 12}px`;
  document.body.append(coin);
  setTimeout(() => coin.remove(), 900);
}

// ---------------------------------------------------------------- posting

const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
let lastPosted = 0;
let queued = -1; // pressed while the last post was still going out
const cards = ['A', 'S', 'D', 'F', 'G'].map((key, i) => {
  const b = element('button', { className: 'card' });
  const img = element('img', { alt: '' });
  const says = element('span', { className: 'says' });
  const times = element('b');
  const fresh = element('span', { className: 'fresh' }, 'New');
  b.append(img, says, element('span', { className: 'foot' }, times, element('kbd', {}, key)), fresh);
  b.onclick = () => post(i);
  $('cards').append(b);
  return { b, img, says, times, fresh, shown: '' };
});
function post(i) {
  if (!sim.hand[i]) return;
  if (sim.rest > 0) {
    queued = i;
    refreshCards();
    return;
  }
  queued = -1;
  lastPosted = i;
  sim.post(i);
  hear();
  refresh();
}
function refreshCards() {
  cards.forEach((c, i) => {
    const card = sim.hand[i];
    c.b.hidden = !card;
    if (!card) return;
    const w = sim.worth(card);
    const same = k => sim.last?.[k] === card[k];
    const look = JSON.stringify([card, sim.trends, sim.last, sim.isNew(card)]);
    if (look !== c.shown) {
      c.shown = look;
      c.img.src = pictureOf(card);
      const mark = (k, text) => {
        let el = text;
        if (same(k)) el = element('em', {}, el);
        if (sim.trends.includes(card[k])) el = element('mark', {}, el);
        return el;
      };
      c.says.replaceChildren(
        element('span', { className: 'long' }, mark('who', WHO[card.who]), ' ', mark('what', WHAT[card.what])),
        element('span', { className: 'short' }, mark('who', TAGS[card.who]), element('br'), mark('what', TAGS[card.what])),
      );
      c.fresh.hidden = !sim.isNew(card);
      c.b.classList.toggle('links', sim.links(card));
      c.b.setAttribute('aria-label', [sentence(card), `${+w.times.toFixed(2)} times the pay`, sim.isNew(card) && 'new', w.trends && 'trending', sim.links(card) && 'keeps the chain'].filter(Boolean).join(', '));
    }
    set(c.times, `×${w.times < 10 ? +w.times.toFixed(2) : Math.round(w.times)}`);
    c.b.classList.toggle('next', queued === i);
  });
}
const pips = Array.from({ length: CHAIN }, () => element('i'));
$('chainPips').append(...pips);
function refreshMood() {
  const trend = sim.trends.map(t => TAGS[t]).join(' ');
  if ($('trend').dataset.now !== trend) {
    $('trend').dataset.now = trend;
    $('trend').replaceChildren('Trending ', ...sim.trends.flatMap(t => [element('b', {}, TAGS[t]), ' ']), element('span', { id: 'trendLeft' }));
  }
  if ($('trendLeft')) write('trendLeft', `${Math.ceil(sim.trendLeft)} s`);
  $('mood').classList.toggle('viral', sim.viral > 0);
  write('chainText', sim.viral > 0 ? `Viral! Pay ×${VIRAL_PAY} for ${Math.ceil(sim.viral)} s` : 'Chain');
  pips.forEach((p, i) => p.classList.toggle('on', i < sim.chain));
  $('cards').classList.toggle('resting', sim.rest > 0);
}

// ---------------------------------------------------------------- the shop

const AMOUNTS = ['1', '10', 'Most'];
let tab = 'chips';
let amount = '1';
const howMany = kind => (kind === 'ideas' || kind === 'words' ? 1 : amount === 'Most' ? Infinity : Number(amount));
// A row is never rebuilt or really disabled, so it keeps the keyboard focus. Rows in `keys` are in the order of the number keys.
const keys = { chips: [], power: [], ideas: [], words: [] };
function row(pane, kind, id) {
  const b = element('button', { className: 'buy' });
  const number = keys[pane].length + 1;
  const key = element('span', { className: 'key' }, String(number % 10));
  const name = element('span');
  const count = element('small');
  const text = element('span', { className: 'what' });
  const cost = element('div');
  const extra = element('small');
  const title = element('b', {}, name, count);
  const r = { kind, id, b, key, name, count, text, cost, extra, shown: null };
  b.append(key, element('div', {}, title, text), element('div', { className: 'cost' }, cost, extra));
  const what = KINDS[kind]?.[id];
  const tag = what?.tag ?? (what?.dirty ? 'dirty' : '');
  if (tag) title.after(element('span', { className: `tag ${tag}` }, tag));
  if (kind === 'chips') b.style.setProperty('--light', LIGHT[id]);
  b.onclick = () => buy(r);
  keys[pane].push(r);
  $(pane).append(b);
  return r;
}
function buy(r) {
  if (!r || r.b.hidden || !r.id) return;
  if (!sim.buy(r.kind, r.id, howMany(r.kind))) return sound.play('no');
  sound.play('buy');
  queueMicrotask(refresh);
  if (r.kind === 'words') save();
}
const hints = {};
const hint = (pane, id) => $(pane).append((hints[id] = element('p', { className: 'hint' })));

row('chips', 'racks', 'racks');
Object.keys(CHIPS).forEach(k => row('chips', 'chips', k));
row('chips', 'cloud', 'cloud');
hint('chips', 'chips');
$('power').append(element('h3', {}, 'Power'));
Object.keys(POWER).forEach(k => row('power', 'power', k));
const coolTitle = element('h3', {}, 'Cooling');
$('power').append(coolTitle);
Object.keys(COOL).forEach(k => row('power', 'cool', k));
hint('power', 'power');
hint('ideas', 'ideas');
for (let i = 0; i < 6; i++) row('ideas', 'ideas', '');
const popGo = element('button', { className: 'go' }, 'Pop the bubble');
const popKey = element('kbd', {}, 'P');
popGo.append(' ', popKey);
const popTitle = element('b');
const popSays = element('p');
popGo.onclick = askPop;
$('words').append(element('div', { id: 'bubble' }, popTitle, popSays, popGo));
hint('words', 'words');
Object.keys(WORDS).forEach(k => row('words', 'words', k));

const thing = r => (r.kind === 'racks' ? RACK : r.kind === 'cloud' ? CLOUD : KINDS[r.kind][r.id]);
const owned = r => (r.kind === 'racks' ? sim.racks : r.kind === 'cloud' ? sim.cloud : sim[r.kind][r.id]);
// What buying it would do for the output, at a well-set clock speed.
function change(r, q) {
  const g = sim.after(r.kind, r.id, q.n, q.out).peak / sim.now.peak - 1;
  const text = Math.abs(g) < 0.0005 ? '±0%' : `${g > 0 ? '+' : '−'}${Math.abs(g) >= 9.995 ? short(Math.abs(g) * 100) : (Math.abs(g) * 100).toFixed(Math.abs(g) < 0.0995 ? 1 : 0)}%`;
  return { text: `${text} output`, bad: g < -0.0005 };
}
// Shows a row, and says whether one of it can be bought.
function refreshRow(r) {
  const known = !!r.id && sim.unlocked(r.kind, r.id);
  // Chips that are long out of date make room for the rest of the list.
  const old = r.kind === 'chips' && !sim.chips[r.id] && CHIPS[r.id].from < sim.model - 3;
  r.b.hidden = !known || old;
  if (r.b.hidden) return false;
  const what = thing(r);
  const purse = r.kind === 'words' ? sim.buzz : sim.money;
  const q = sim.quote(r.kind, r.id, howMany(r.kind));
  r.b.setAttribute('aria-disabled', !(q.n && q.cost <= purse));
  set(r.name, what.name);
  const n = r.kind === 'ideas' ? 0 : owned(r);
  set(r.count, n ? String(n) : '');
  const facts = r.kind === 'chips' ? `${short(what.c)} compute, ${watts(what.w)}. ` : r.kind === 'power' ? `${watts(what.w * sim.fx.power)}. ` : r.kind === 'cool' ? `Cools ${watts(what.w * sim.fx.cool)}. ` : r.kind === 'cloud' ? `Compute +${Math.round(CLOUD.share * 100)}%. ` : '';
  set(r.text, `${facts}${what.text}`);
  set(r.cost, q.n ? (r.kind === 'words' ? short(q.cost) : price(q.cost)) : r.kind === 'chips' ? 'No room' : r.kind === 'words' ? 'All' : '');
  let more = q.n > 1 ? `for ${q.n}` : '';
  let bad = false;
  if (q.n && ['chips', 'power', 'cool', 'cloud'].includes(r.kind)) {
    const c = change(r, q);
    more = q.n > 1 ? `${q.n}: ${c.text}` : c.text;
    bad = c.bad;
  } else if (r.kind === 'racks') more = `+${SLOTS * q.n} chips`;
  set(r.extra, more);
  r.extra.classList.toggle('bad', bad);
  return q.n > 0 && sim.quote(r.kind, r.id).cost <= purse;
}
function refreshShop() {
  // The six cheapest ideas that are still to be had.
  const left = Object.keys(IDEAS).filter(k => !sim.ideas[k] && sim.unlocked('ideas', k)).slice(0, keys.ideas.length);
  keys.ideas.forEach((r, i) => (r.id = left[i] ?? ''));
  const can = {};
  for (const pane in keys) can[pane] = keys[pane].map(refreshRow).some(Boolean);
  // Something for sale is only news in the last two tabs: elsewhere there always is.
  can.chips = can.power = false;
  coolTitle.hidden = !sim.unlocked('cool', 'fan');
  write('room', `${sim.now.used} of ${sim.now.slots} slots used`);
  const next = sim.model < LAST ? newWith(sim.model + 1) : [];
  const soon = next.length ? `Model ${sim.model + 1} brings ${next.join(', ')}.` : '';
  set(hints.chips, soon);
  set(hints.power, `${sim.now.smoke > 0.001 ? `Smoke costs you ${Math.round(sim.now.smoke * 100)}% of your pay. ` : ''}${soon}`);
  set(hints.ideas, left.length ? 'Each lasts as long as this company does.' : 'No ideas left. The next model will have some.');
  const { gain, goal } = sim;
  set(popTitle, companyName(sim.pops));
  const stale = sim.model < goal;
  set(popSays, !gain ? `Investors want to see model ${goal}. Then you can pop the bubble: start a new company, with buzzwords that last.` : `${stale ? `Pop it now for ${plural(gain, 'buzzword')}. Investors have seen this before: model ${goal} would pay far more.` : `Pop it for ${plural(gain, 'buzzword')}. ${sim.model < LAST ? ' Training further makes more of them.' : ''}`}`);
  popGo.setAttribute('aria-disabled', !gain);
  set(hints.words, `${plural(sim.buzz, 'buzzword')} to spend. These are for good.`);
  if (gain && !stale) can.words = true;
  const shown = { chips: true, power: true, ideas: sim.pops > 0 || sim.stats.earned > 60, words: sim.pops > 0 || sim.model >= 3 };
  if (!shown[tab]) tab = 'chips';
  for (const b of document.querySelectorAll('[data-open]')) {
    const { open: name } = b.dataset;
    b.hidden = !shown[name];
    b.setAttribute('aria-pressed', name === tab);
    b.classList.toggle('can', name !== tab && !!can[name]);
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

// ---------------------------------------------------------------- the dials and the top

function turnClock(by) {
  if (sim.words.smart) return;
  sim.setClock(sim.clock + by * CLOCK_STEP);
  sound.play('dial', sim.clock);
  refresh();
}
function turnTrain(by) {
  if (sim.model >= LAST) return;
  sim.setTrain(sim.train + by * TRAIN_STEP);
  sound.play('dial', sim.train);
  refresh();
}
$('slower').onclick = () => turnClock(-1);
$('faster').onclick = () => turnClock(1);
$('less').onclick = () => turnTrain(-1);
$('more').onclick = () => turnTrain(1);

function refresh() {
  const { now } = sim;
  write('money', cash(sim.money));
  write('income', `${cash(sim.income)} a second${sim.viral > 0 ? `, ×${VIRAL_PAY}` : ''}`);
  $('purse').classList.toggle('viral', sim.viral > 0);
  write('modelName', `Model ${sim.model}: ${MODELS[sim.model].name}`);
  const share = sim.model < LAST ? sim.learned / sim.need : 1;
  write('modelLeft', sim.model === LAST ? 'The last one' : sim.train ? `next in ${duration((sim.need - sim.learned) / sim.lessons)}` : 'not training');
  $('barFill').style.transform = `scaleX(${share})`;
  $('bar').setAttribute('aria-valuenow', Math.floor(share * 100));
  write('firmName', companyName(sim.pops));
  write('firmSite', SITES[sim.site].name);

  const smart = !!sim.words.smart;
  // A little short at the best speed is as good as it gets.
  const brown = now.run < 0.97 && !smart && (sim.clock !== now.best || sim.clock === CLOCK_MIN);
  if (brown && !$('dials').classList.contains('brown')) sound.play('brown');
  $('dials').classList.toggle('brown', brown);
  write('powerNow', `${watts(now.need)} of ${watts(now.supply)}`);
  $('powerFill').style.transform = `scaleX(${Math.min(1, now.need / now.supply)})`;
  write('powerSays', brown ? `Brown-out: ${Math.max(1, Math.round(now.run * 100))}% speed` : `Heat adds ${Math.round(now.extra * 100)}%`);
  write('clockNow', `${sim.clock}%`);
  write('clockSays', smart ? 'Sets itself' : sim.clock > now.best ? 'Slow down' : sim.clock < now.best ? 'Power to spare' : 'Just right');
  $('slower').setAttribute('aria-disabled', smart || sim.clock <= CLOCK_MIN);
  $('faster').setAttribute('aria-disabled', smart || sim.clock >= CLOCK_MAX);
  write('trainNow', `${sim.train}%`);
  write('trainSays', sim.model === LAST ? 'Nothing left to learn' : `${100 - sim.train}% earns money`);
  $('less').setAttribute('aria-disabled', sim.train <= 0);
  $('more').setAttribute('aria-disabled', sim.train >= 75 || sim.model === LAST);

  write('tip', tipText());
  refreshCards();
  refreshMood();
  refreshShop();
}
// Only for the first company, one thing at a time.
function tipText() {
  const touch = coarse.matches;
  if (sim.pops) return '';
  if (sim.stats.posts < 3) return touch ? 'Tap a prompt to post it' : 'Click a prompt to post it, or press A, S, D or F';
  if ($('dials').classList.contains('brown')) return 'Brown-out: buy power, or lower the clock speed';
  if (sim.chips.laptop < 3 && !sim.model) return sim.money >= CHIPS.laptop.cost ? 'Buy a chip, and it earns by itself' : 'Post more to afford another chip';
  if (sim.stats.posts < 12) return 'Share a word with your last post to build a chain';
  if (!sim.model && !sim.train && sim.now.used >= 5) return 'Turn up training to get a better model';
  if (sim.model === 1 && sim.age < 400 && sim.now.used >= sim.now.slots) return 'Racks are full: buy one, or replace old chips with better ones';
  return '';
}

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('menu').onclick = () => open('menuBox');
const swap = (from, to) => {
  $(from).close();
  open(to);
};
$('helpOpen').onclick = () => swap('menuBox', 'helpBox');
$('albumOpen').onclick = () => {
  write('albumText', `${sim.albumSize} of 64 pictures made. Together they add ${sim.albumSize}% to all pay, for good.`);
  $('album').replaceChildren(...Object.keys(WHO).flatMap(who => Object.keys(WHAT).map(what => (sim.album[`${who} ${what}`] ? element('img', { src: pictureOf({ who, what }), alt: sentence({ who, what }), title: sentence({ who, what }) }) : element('i')))));
  swap('menuBox', 'albumBox');
};
$('statsOpen').onclick = () => {
  const s = sim.stats;
  $('statsList').replaceChildren(...[
    ['Best model', `${sim.top}, ${MODELS[sim.top].name}`], ['Bubbles popped', sim.pops], ['Places left behind', `${sim.stars.length} of ${Object.keys(SITES).length}`], ['Pictures in the album', `${sim.albumSize} of 64`],
    ['Posts by hand', s.posts.toLocaleString()], ['Went viral', s.virals.toLocaleString()], ['Chips bought', s.chips.toLocaleString()], ['Earned in all', cash(s.earned)], ['Time at work', duration(s.time)],
  ].map(([name, value]) => element('tr', {}, element('td', {}, name), element('td', {}, String(value)))));
  swap('menuBox', 'statsBox');
};
function askPop() {
  const { gain } = sim;
  if (!gain) return;
  write('popText', `${companyName(sim.pops)} is sold for ${plural(gain, 'buzzword')}. Money, machines, ideas and models go with it. The album and your buzzwords stay.`);
  const ids = Object.keys(SITES);
  const best = ids.find(k => sim.siteOpen(k) && k !== sim.site && !sim.stars.includes(k)) ?? ids.find(sim.siteOpen, sim);
  $('sites').replaceChildren($('sites').firstElementChild, ...ids.map(k => {
    const can = sim.siteOpen(k);
    const input = element('input', { type: 'radio', name: 'site', value: k, disabled: !can, checked: k === best });
    const been = sim.stars.includes(k) || k === sim.site;
    return element('label', {}, input, element('b', {}, SITES[k].name), element('span', {}, can ? `${SITES[k].text}${been ? '' : ` Popping one here adds ${Math.round(STAR_PAY * 100)}% to all pay and training.`}` : `Opens after ${plural(SITES[k].open - 1, 'more bubble')}.`));
  }));
  open('popBox');
}
$('popGo').onclick = () => {
  const site = document.querySelector('[name=site]:checked')?.value;
  $('popBox').close();
  if (!sim.pop(site)) return;
  queued = -1;
  sound.play('pop');
  note(`Welcome to ${companyName(sim.pops)}`, `${SITES[site].name}. Spend your buzzwords first.`, 8);
  show('words');
  save();
};
const showSound = () => write('sound', sound.on ? 'Sound is on' : 'Sound is off');
function setSound(on) {
  sim.settings.sound = on;
  sound.setOn(on);
  showSound();
  save();
}
$('sound').onclick = () => setSound(!sound.on);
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

// ---------------------------------------------------------------- keys

const KEYS = {
  q: () => show('chips'), w: () => show('power'), e: () => show('ideas'), r: () => show('words'),
  z: () => turnTrain(-1), x: () => turnTrain(1), c: () => turnClock(-1), v: () => turnClock(1),
  b: () => setAmount(AMOUNTS[(AMOUNTS.indexOf(amount) + 1) % 3]), p: askPop,
  m: () => {
    setSound(!sound.on);
    note(sound.on ? 'Sound is on' : 'Sound is off', '', 2);
  },
  escape: () => open('menuBox'),
};
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen() || stopped) return;
  const key = e.key.toLowerCase();
  // By place on the keyboard, so that Shift and other layouts do not matter.
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
  const card = ['a', 's', 'd', 'f', 'g'].indexOf(key);
  if (digit) buy(keys[tab][(Number(digit) + 9) % 10]);
  else if (e.repeat) return;
  else if (card >= 0) post(card);
  else if (Object.hasOwn(KEYS, key)) KEYS[key]();
  else return;
  e.preventDefault();
});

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
  showSound();
  queued = -1;
  tab = 'chips';
  $('feed').hidden = true;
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
  hear();
  refresh();
  if (r.time < 120 || !r.money) return;
  write('awayText', `You were gone for ${duration(seconds)}. The machines made ${cash(r.money)} without you${r.models ? `, and trained ${plural(r.models, 'model')}` : ''}.${seconds > sim.fx.awayTime ? ` They stopped after ${Math.round(sim.fx.awayTime / 3600)} hours, when nobody pressed “still watching”.` : ''}`);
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
  sim.step(seconds);
  if (queued >= 0 && !sim.rest) post(queued);
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a hidden page gets no frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) passTime(gap);
  clock += dt;
  advance(dt);
  hall.calm = still.matches;
  hall.draw(sim, dt, clock);
  refreshMood();
  if ((refreshIn -= dt) <= 0) {
    refreshIn = 0.15;
    refresh();
  }
  if ((saveIn -= dt) <= 0) {
    saveIn = 10;
    save();
  }
}

sound.listen();
start();
runLoop(tick);

// ---- controller ----
usePad({
  lb: ['last [data-open]', 'Tab before'],
  rb: ['next [data-open]', 'Next tab'],
  x: ['KeyB', 'How many to buy'],
  start: ['#menu', 'Menu'],
});
