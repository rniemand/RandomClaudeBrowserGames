// Input, panels, dialogs, saving and the main loop.

const slot = new SaveSlot('long-haul-save');
const sound = new Sound();
const chart = new Chart($('map'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const DAY = 0.5; // seconds that a day in the air takes

let save;
let run;
let picked = -1;
let tab = 'market';
let amount = '1';
let flight = null; // { days, from, day, at }: the ship on its way. The run itself is already there.

// ---------------------------------------------------------------- saving

// { version, sound, helped, chapters: { who: n }, ships: { id: { level, wins, runs, best } }, run }
const whole = (n, most = 1e6) => Number.isInteger(n) && n >= 0 && n <= most;
function fresh() {
  return {
    version: 1, sound: true, helped: false, run: null,
    chapters: Object.fromEntries(Object.keys(CAST).map(k => [k, 0])),
    ships: Object.fromEntries(SHIP_IDS.map(k => [k, { level: 0, wins: 0, runs: 0, best: 0 }])),
  };
}
// Lasting results from stored data, each checked, keeping whichever got further.
function takeResults(data) {
  for (const k in CAST) if (whole(data.chapters?.[k], 4)) save.chapters[k] = Math.max(save.chapters[k], data.chapters[k]);
  for (const k of SHIP_IDS) {
    const s = data.ships?.[k];
    if (s && whole(s.level, 99) && whole(s.wins) && whole(s.runs) && whole(s.best, DAYS) && s.runs > save.ships[k].runs)
      save.ships[k] = { level: s.level, wins: s.wins, runs: s.runs, best: s.best };
  }
}
function store() {
  save.run = run.over ? null : run.save();
  slot.write(save, takeResults);
}
function start() {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  const stored = slot.read();
  save = fresh();
  let next = null;
  if (stored) {
    save.sound = stored.sound !== false;
    save.helped = stored.helped === true;
    takeResults(stored);
    try {
      if (stored.run) next = Run.load(stored.run);
    } catch {
      slot.keepDamaged(stored);
      setTimeout(() => note('Your voyage could not be opened', 'A copy of the save was kept. Your ships and passengers are safe.'));
    }
  }
  sound.on = save.sound;
  showSound();
  // Without a voyage there is still a map to look at behind the yard.
  use(next ?? new Run({ seed: 1, ship: 'margaret', level: 0, chapters: { ...save.chapters } }));
  if (!next) yard();
}
function use(next) {
  run = next;
  picked = -1;
  flight = null;
  tab = 'market';
  refresh();
}
// Another tab has moved the voyage on, so follow it.
addEventListener('storage', e => {
  if (e.key === slot.key) start();
});

// ---------------------------------------------------------------- words

const crowns = n => plural(n, 'crown');
const list = goods => goods.map(g => GOODS[g].name.toLowerCase()).join(' and ');
function note(title, text = '') {
  const li = element('li', {}, element('b', {}, title), text);
  $('news').append(li);
  while ($('news').children.length > 3) $('news').firstChild.remove();
  setTimeout(() => li.remove(), 6500);
}
function rumourText(e) {
  const good = GOODS[e.good].name;
  const how = `${e.kind === 'short' ? 'dear' : 'cheap'} in ${run.towns[e.town].name}`;
  return run.day >= e.from ? `${good} ${e.good === 'clocks' ? 'are' : 'is'} ${how} until day ${e.to}` : `${good} will be ${how}, day ${e.from} to ${e.to}`;
}
const source = e => (e.sure ? 'The harbour master' : 'Somebody in the bar');

// ---------------------------------------------------------------- moves

const busy = () => !!flight || !!run.over || dialogOpen();
// Everything the player does to a run. Saves, and shows what came of it.
function act(...move) {
  if (busy()) return false;
  if (!run.do(...move)) {
    sound.play('no');
    return false;
  }
  store();
  return true;
}
const howMany = () => (amount === 'Most' ? 999 : Number(amount));
function trade(kind, good) {
  if (busy()) return;
  const { count } = run.quote(kind, good, howMany());
  if (!count) return sound.play('no');
  act(kind, good, count);
  sound.play(kind);
  refresh();
}
function take(id) {
  if (!act('take', id)) return;
  sound.play('fare');
  tellNews();
  refresh();
}
function patch() {
  if (act('patch')) sound.play('patch');
  refresh();
}
function wait() {
  if (!act('wait')) return;
  sound.play('day');
  arrive();
}
function pay() {
  if (act('pay')) finish();
}
function castOff() {
  if (busy()) return;
  if (picked < 0) {
    sound.play('no');
    write('tip', coarse.matches ? 'Tap a town on the map first' : 'Choose a town first, with the arrow keys or the mouse');
    return;
  }
  const { days } = run.route(picked);
  const from = { x: run.here.x, y: run.here.y };
  const { day, money: before } = run;
  if (!act('go', picked)) return;
  picked = -1;
  sound.play('go');
  if (still.matches) return arrive();
  flight = { days, from, day, at: 0, money: before };
  // The rest of the page keeps showing the day of departure until the ship arrives.
  $('side').inert = true;
  write('tip', '');
  refreshTrip();
  refreshTop(day, before);
}
function arrive() {
  flight = null;
  if (run.over) return finish();
  if (run.news.some(n => n.type === 'landed')) sound.play('fare');
  else sound.play('dock');
  const told = run.news.filter(n => n.type === 'landed' && n.who.who);
  tellNews();
  refresh();
  if (told.length) story(told);
}
function tellNews() {
  const { news } = run;
  run.news = [];
  for (const n of news) {
    if (n.type === 'overboard') note('The storm took part of the cargo', n.lost ? `${plural(n.lost, 'crate')} went overboard.` : 'Luckily there was none.');
    else if (n.type === 'landed') {
      note(`${n.who.name} paid ${crowns(n.paid)}`, n.late ? 'Half fare, because you were late.' : '');
      if (n.who.who) save.chapters[n.who.who] = Math.max(save.chapters[n.who.who], n.who.chapter + 1);
    }
  }
  const heard = news.filter(n => n.type === 'rumour').map(n => n.event);
  if (heard.length === 1) note(`${source(heard[0])} says`, `${rumourText(heard[0])}: ${heard[0].reason}.`);
  else if (heard.length) note(`${heard.length} new rumours`, `About ${[...new Set(heard.map(e => run.towns[e.town].name))].join(' and ')}.`);
  if (news.length) store();
}
function finish() {
  tellNews();
  const { ship, level } = run.setup;
  const s = save.ships[ship];
  const won = run.over === 'won';
  const spare = DAYS - run.day;
  const record = won && s.wins && spare > s.best;
  const first = won && !s.wins && SHIPS[SHIP_IDS[SHIP_IDS.indexOf(ship) + 1]];
  s.runs++;
  if (won) {
    s.wins++;
    s.best = Math.max(s.best, spare);
  }
  s.level = Math.max(0, Math.min(99, level + (won ? 1 : -1)));
  store();
  refresh();
  sound.play(won ? 'won' : 'lost');
  const name = SHIPS[ship].name;
  write('endTitle', won ? `The ${name} is yours` : 'Winter');
  write('endText', won
    ? `You paid the last of it on day ${run.day}, with ${plural(spare, 'day')} to spare${record ? ', your best yet' : ''}. The man from the bank shakes your hand, and then the ship’s wheel.`
    : `${run.day > DAYS ? 'Ice comes down the rigging' : 'You hand back the keys'}, and the bank takes the ${name}. You owed ${crowns(run.debt)} and had ${run.money.toLocaleString()}.`);
  write('endMore', first ? `The yard will now let you have the ${first.name} too.` : s.level > level ? 'Word gets round: the next one like her will cost more.' : s.level < level ? 'The bank will ask a little less for her next time.' : '');
  $('endBox').showModal();
}
$('endBox').onclose = () => yard();

let stories = [];
function story(told) {
  stories = told;
  const { who } = stories.shift();
  const c = CAST[who.who];
  write('storyTitle', c.name);
  write('storyText', c.chapters[who.chapter]);
  write('storyGift', who.chapter === 3 ? `${c.gift}. ${c.does}, from your next ship on.` : '');
  $('storyBox').showModal();
}
$('storyBox').onclose = () => stories.length && story(stories);

// ---------------------------------------------------------------- the market

const rows = {};
// Rows are made once and never really disabled, so they keep the keyboard focus.
$('market').append(element('div', { className: 'head' }, element('span', {}, 'In the hold'), element('span', {}, 'Here'), element('span', { id: 'thereHead' }, 'There'), element('span', { id: 'manyHead' })));
GOOD_IDS.forEach((g, i) => {
  const r = { row: element('div', { className: 'row' }), held: element('small'), here: element('span'), hereSays: element('small'), there: element('span'), thereSays: element('small'), buyFor: element('small'), sellFor: element('small') };
  r.buy = element('button', { onclick: () => trade('buy', g) }, 'Buy', r.buyFor);
  r.sell = element('button', { onclick: () => trade('sell', g) }, 'Sell', r.sellFor);
  r.row.append(
    element('div', { className: 'pic' }, element('img', { src: pictures[g].toDataURL(), alt: '' }), element('kbd', {}, String(i + 1))),
    element('div', {}, element('b', {}, GOODS[g].name), r.held),
    element('div', { className: 'num' }, r.here, r.hereSays), element('div', { className: 'num' }, r.there, r.thereSays), r.buy, r.sell);
  $('market').append(r.row);
  rows[g] = r;
});
const put2 = (el, text, className = '') => {
  if (el.textContent !== text) el.textContent = text;
  if (el.className !== className) el.className = className;
};
const sign = (town, g) => (town.makes.includes(g) ? ['▼ made', 'down'] : town.wants.includes(g) ? ['▲ wanted', 'up'] : ['', '']);
function refreshMarket() {
  const there = run.towns[picked];
  const seen = run.seen[picked];
  write('manyHead', amount === 'Most' ? 'As many as fit' : plural(Number(amount), 'crate'));
  for (const g of GOOD_IDS) {
    const r = rows[g];
    const n = run.cargo[g];
    r.row.classList.toggle('has', n > 0);
    put2(r.held, n ? `${n}, paid ${Math.round(run.paid[g] / n)} each` : '');
    const price = run.buyPrice(g);
    const usual = price / GOODS[g].price;
    put2(r.here, String(price));
    put2(r.hereSays, ...(usual < 0.82 ? ['cheap', 'down'] : usual > 1.22 ? ['dear', 'up'] : ['', '']));
    put2(r.there, there ? (seen ? String(seen.prices[g]) : '?') : '');
    put2(r.thereSays, ...(there ? sign(there, g) : ['', '']));
    for (const kind of ['buy', 'sell']) {
      const q = run.quote(kind, g, howMany());
      r[kind].setAttribute('aria-disabled', !q.count);
      r[kind].setAttribute('aria-label', `${kind === 'buy' ? 'Buy' : 'Sell'} ${GOODS[g].name}${q.count ? `, ${q.count} for ${crowns(q.total)}` : ''}`);
      put2(r[`${kind}For`], q.count ? (amount === '1' ? String(q.total) : `${q.count}: ${q.total}`) : '–');
    }
  }
}

// ---------------------------------------------------------------- people and rumours

// Replaces what is in a pane, and puts the keyboard focus back on the same button, or on the first if that has gone.
function fill(pane, ...inside) {
  const had = pane.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
  const top = pane.scrollTop;
  pane.replaceChildren(...inside);
  pane.scrollTop = top;
  if (had !== undefined) (pane.querySelector(`[data-key="${had}"]`) ?? pane.querySelector('button') ?? document.querySelector(`[data-open=${pane.id}]`)).focus();
}
function person(p, more, ...end) {
  const about = p.who ? CAST[p.who].what : ODD[p.odd].text;
  return element('div', { className: p.who ? 'person star' : 'person' }, element('div', {}, element('b', {}, p.name), element('span', {}, more), ...(about ? [element('span', {}, about)] : [])), element('span', { className: 'fare' }, String(p.fare)), ...end);
}
function refreshPeople() {
  const { waiting, aboard } = run;
  write('peopleCount', waiting.length ? String(waiting.length) : '');
  const free = run.ship.berths - aboard.length;
  const inside = [element('h3', {}, `Waiting here (${free ? `${plural(free, 'berth')} free` : 'no berth free'})`)];
  waiting.forEach((p, i) => {
    const b = element('button', { onclick: () => take(p.id) }, 'Take ', element('kbd', {}, String(i + 1)));
    b.dataset.key = p.id;
    b.setAttribute('aria-label', `Take ${p.name} to ${run.towns[p.to].name}`);
    b.setAttribute('aria-disabled', !free || run.room < (ODD[p.odd].crates ?? 0));
    inside.push(person(p, `To ${run.towns[p.to].name}${p.who ? ', whenever you like' : ` in ${plural(p.within, 'day')}`}`, b));
  });
  if (!waiting.length) inside.push(element('p', {}, 'Nobody today.'));
  inside.push(element('h3', {}, 'Aboard'));
  for (const p of aboard) inside.push(person(p, `To ${run.towns[p.to].name}${p.who ? '' : run.day > p.by ? ', and late' : ` by day ${p.by}`}`));
  if (!aboard.length) inside.push(element('p', {}, 'Nobody. Passengers pay when they get there.'));
  const starred = run.offers.filter(o => o.who && o.town !== run.at && run.day >= o.from && run.day <= o.until && !run.taken.has(o.id));
  for (const o of starred) inside.push(element('p', {}, `★ ${o.name} is waiting in ${run.towns[o.town].name} until day ${o.until}.`));
  fill($('people'), ...inside);
}
function refreshNotes() {
  const { rumours } = run;
  write('notesCount', rumours.length ? String(rumours.length) : '');
  fill($('notes'), element('h3', {}, 'What you have heard'), ...rumours.map(e =>
    element('div', { className: 'person' }, element('div', {}, element('b', {}, rumourText(e)),
      element('span', {}, `${source(e)}: ${e.reason}.${run.gifts.ada && !e.sure ? (e.real ? ' Ada’s almanac agrees.' : ' Ada’s almanac says no.') : ''}`)))),
  ...(rumours.length ? [] : [element('p', {}, 'Nothing yet. You hear things in every town.')]),
  element('p', {}, 'The harbour master is always right. The bar is right about half the time.'));
}

// ---------------------------------------------------------------- the rest of the page

function refreshTrip() {
  const t = run.towns[picked];
  $('go').setAttribute('aria-disabled', !t);
  if (!t) {
    write('tripName', flight ? 'In the air' : `In ${run.here.name}`);
    write('tripDays', '');
    write('tripGoods', flight ? '' : 'Where to next?');
    $('tripRumours').textContent = '';
    return;
  }
  const { days, storms, arrives } = run.route(picked);
  write('tripName', t.name);
  $('tripDays').replaceChildren(`${plural(days.length, 'day')}, arrives ${arrives > DAYS ? 'after winter comes' : `day ${arrives}`}`,
    ...(storms ? [element('span', { className: 'bad' }, `${plural(storms, 'day')} of storm, and the hull can take ${run.hull}`)] : []));
  const seen = run.seen[picked];
  $('tripGoods').replaceChildren(element('b', { className: 'down' }, '▼ Makes '), `${list(t.makes)}. `, element('b', { className: 'up' }, '▲ Wants '), `${list(t.wants)}.${seen ? ` Prices from ${plural(run.day - seen.day, 'day')} ago.` : ''}`);
  const about = run.rumours.filter(e => e.town === picked && e.to >= arrives);
  write('tripRumours', about.map(e => `${e.sure ? 'Harbour master' : 'Bar talk'}: ${GOODS[e.good].name.toLowerCase()} ${e.kind === 'short' ? 'dear' : 'cheap'}, day ${e.from} to ${e.to}.`).join(' '));
}
function refreshTop(day = run.day, money = run.money) {
  write('money', money.toLocaleString());
  write('owedText', run.debt ? `You owe ${run.debt.toLocaleString()}` : 'Paid off');
  $('owedBar').style.width = `${run.debt ? Math.min(100, (100 * money) / run.debt) : 100}%`;
  write('dayText', `Day ${Math.min(day, DAYS)} of ${DAYS}`);
  $('dayBar').style.width = `${Math.min(100, (100 * day) / DAYS)}%`;
}
function tipText() {
  const first = Object.values(save.ships).every(s => !s.runs);
  if (flight || !first || run.over) return '';
  const touch = coarse.matches;
  const trips = run.moves.filter(m => m[0] === 'go').length;
  if (!run.used && run.money > 60 && trips < 2) return touch ? 'Buy what is cheap here' : 'Buy what is cheap here: press 1 to 8';
  if (picked < 0 && trips < 2) return touch ? 'Tap a town that wants what you have ▲' : 'Choose a town that wants what you have ▲';
  if (picked >= 0 && trips < 1) return touch ? 'Cast off when you are ready' : 'Press Space to cast off';
  return run.money >= run.debt ? 'You can pay off the ship!' : '';
}
function refresh() {
  refreshTop();
  refreshMarket();
  refreshPeople();
  refreshNotes();
  refreshTrip();
  write('hold', `Hold ${run.used} of ${run.ship.hold}`);
  write('hull', `Hull ${'●'.repeat(run.hull)}${'○'.repeat(run.maxHull - run.hull)}`);
  $('hull').setAttribute('aria-label', `Hull ${run.hull} of ${run.maxHull}`);
  write('patchText', run.hull < run.maxHull ? `Patch hull, ${PATCH}` : 'Hull is sound');
  $('patch').setAttribute('aria-disabled', run.hull >= run.maxHull || run.money < PATCH);
  $('pay').setAttribute('aria-disabled', run.money < run.debt);
  const now = run.windOn(Math.min(DAYS, run.day));
  const say = w => (w.force ? `${w.force > 1 ? 'strong ' : ''}wind to the ${COMPASS[w.dir][2]}` : 'no wind');
  const next = run.winds.find(w => w.day > now.day && say(w) !== say(now));
  const text = `${say(now)}${next ? `, from day ${next.day} ${say(next)}` : ''}`;
  write('wind', text[0].toUpperCase() + text.slice(1));
  write('tip', tipText());
  $('side').dataset.tab = tab;
  for (const b of document.querySelectorAll('[data-open]')) b.setAttribute('aria-pressed', b.dataset.open === tab);
  for (const b of document.querySelectorAll('[data-amount]')) b.setAttribute('aria-pressed', b.dataset.amount === amount);
  $('side').inert = false;
}
function show(name) {
  tab = name;
  refresh();
}
function pick(i) {
  if (busy()) return;
  picked = i === run.at ? -1 : i;
  sound.play('pick');
  refresh();
}
// Left and right go to the next town that way across the map, up and down to the next up or down it. So every town can be reached.
function step(axis, by) {
  const order = run.towns.map((_, i) => i).sort((a, b) => run.towns[a][axis] - run.towns[b][axis]).filter(i => i !== run.at || picked < 0);
  const at = order.indexOf(picked < 0 ? run.at : picked);
  pick(order[(at + by + order.length) % order.length]);
}

$('map').addEventListener('click', e => {
  if (flight) return void (flight.at = Infinity); // enough of the view
  const i = chart.townAt(run, e.clientX, e.clientY);
  if (i >= 0) pick(i);
});
$('go').onclick = castOff;
$('patch').onclick = patch;
$('wait').onclick = wait;
$('pay').onclick = pay;
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => show(b.dataset.open);
const setAmount = a => {
  amount = a;
  refresh();
};
const AMOUNTS = ['1', '5', 'Most'];
for (const b of document.querySelectorAll('[data-amount]')) b.onclick = () => setAmount(b.dataset.amount);

const ARROWS = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1] };
const LETTERS = { q: () => show('market'), e: () => show('people'), r: () => show('notes'), b: () => setAmount(AMOUNTS[(AMOUNTS.indexOf(amount) + 1) % 3]), f: patch, t: wait, p: pay, m: () => setSound(!sound.on) };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const digit = Number(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(e.key) ? e.key : 0));
  if ($('yardBox').open) {
    if (digit) $('ships').children[digit - 1]?.click();
    return;
  }
  if (dialogOpen()) return;
  const free = !document.activeElement || document.activeElement === document.body;
  if (flight) {
    if (e.key === ' ' && !e.repeat) flight.at = Infinity;
    if (ARROWS[e.key] || e.key === ' ') e.preventDefault();
  } else if (ARROWS[e.key]) {
    e.preventDefault();
    document.activeElement?.blur(); // so that Space casts off
    step(...ARROWS[e.key]);
  } else if (e.key === ' ' && free) {
    e.preventDefault();
    if (!e.repeat) castOff();
  } else if (digit && tab === 'people') {
    if (!e.repeat && run.waiting[digit - 1]) take(run.waiting[digit - 1].id);
  } else if (digit && GOOD_IDS[digit - 1]) {
    if (tab !== 'market') show('market');
    trade(e.shiftKey ? 'sell' : 'buy', GOOD_IDS[digit - 1]);
  } else if (!e.repeat) LETTERS[e.key.toLowerCase()]?.();
});
// A button pressed with the mouse gives the focus back, so that Space casts off.
document.addEventListener('click', e => {
  if (e.detail && !dialogOpen()) document.activeElement?.blur();
});

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
function yard() {
  $('ships').replaceChildren(...SHIP_IDS.map((id, i) => {
    const s = SHIPS[id];
    const mine = save.ships[id];
    const before = SHIP_IDS[i - 1];
    const locked = before && !save.ships[before].wins;
    const b = element('button', { className: 'ship' }, element('kbd', {}, String(i + 1)), element('b', {}, s.name), element('strong', {}, priceOf(id, mine.level).toLocaleString()),
      element('span', {}, locked ? `Pay off the ${SHIPS[before].name} first` : `${s.text}. Hold ${s.hold}, speed ${s.speed}, ${plural(s.berths, 'berth')}, hull ${s.hull}.`));
    if (mine.runs) b.append(element('span', {}, mine.wins ? `Paid off ${mine.wins} of ${plural(mine.runs, 'time')}. Best: ${plural(mine.best, 'day')} to spare.` : `Not paid off yet, in ${plural(mine.runs, 'try', 'tries')}.`));
    b.setAttribute('aria-disabled', !!locked);
    b.onclick = () => {
      if (locked) return sound.play('no');
      const seed = Math.floor(Math.random() * 4294967296);
      use(new Run({ seed, ship: id, level: mine.level, chapters: { ...save.chapters } }));
      $('yardBox').close();
      tellNews();
      store();
      refresh();
      if (!save.helped) {
        save.helped = true;
        store();
        $('helpBox').showModal();
      }
    };
    return b;
  }));
  $('yardBox').showModal();
}
$('yardBox').oncancel = e => e.preventDefault();
// Browsers may close a dialog at the second Escape whatever oncancel says.
$('yardBox').onclose = () => {
  if (run.over || !save.run) setTimeout(() => (run.over || !save.run) && !dialogOpen() && yard());
};
let sure = false;
$('menu').onclick = () => {
  if (busy()) return;
  sure = false;
  write('quit', 'Give the ship back');
  $('menuBox').showModal();
};
$('helpOpen').onclick = () => {
  $('menuBox').close();
  $('helpBox').showModal();
};
$('bookOpen').onclick = () => {
  $('menuBox').close();
  $('book').replaceChildren(...Object.entries(CAST).map(([k, c]) => {
    const n = save.chapters[k];
    return element('section', {}, element('b', {}, n ? c.name : 'Somebody you have not met'), ...c.chapters.slice(0, n).map(t => element('p', {}, t)), ...(n > 3 ? [element('span', {}, `${c.gift}. ${c.does}.`)] : []));
  }));
  $('bookBox').showModal();
};
$('quit').onclick = () => {
  if (!sure) {
    sure = true;
    write('quit', 'Really end this voyage?');
    return;
  }
  $('menuBox').close();
  run.over = 'lost';
  finish();
};
const showSound = () => write('sound', sound.on ? 'Sound is on' : 'Sound is off');
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  showSound();
  store();
}
$('sound').onclick = () => setSound(!sound.on);

// ---------------------------------------------------------------- the loop

function tick(dt) {
  let ship = { ...run.here, left: false };
  let day = run.day;
  if (flight) {
    const before = Math.floor(flight.at);
    flight.at += dt / DAY;
    const n = Math.floor(flight.at);
    if (flight.at >= flight.days.length) arrive();
    else {
      if (n > before) {
        sound.play(flight.days[n].storm ? 'storm' : 'day');
        refreshTop(flight.day + n, Math.max(0, flight.money - n * UPKEEP));
      }
      const a = flight.days[n - 1] ?? flight.from;
      const b = flight.days[n];
      const part = flight.at - n;
      ship = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, left: b.x < a.x };
      day = flight.day + flight.at;
    }
  }
  chart.draw(run, { ship, day, picked, route: picked >= 0 && !flight ? run.route(picked) : null, flying: !!flight, dt, calm: still.matches });
}
sound.listen();
start();
runLoop(tick);

// ---- controller ----
usePad({
  x: ['Space', 'Cast off'],
  y: ['KeyT', 'Wait a day'],
  lb: ['last #tabs [data-open]', 'Tab before'],
  rb: ['next #tabs [data-open]', 'Next tab'],
  b: null,
  start: ['#menu', 'Menu'],
});
