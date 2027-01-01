// Input, panels, dialogs, saving, time away and the main loop.

const TAB = Math.random().toString(36).slice(2);
const OPENED = Date.now();
const slot = new SaveSlot('bone-idle-save');
const sound = new Sound();
const gallery = new Gallery($('gallery'));
const bench = new Bench($('bench'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
let sim = null;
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
const cash = n => `£${short(n)}`;
// Costs are rounded up, so that a price is never shown as affordable when it is not.
const price = n => cash(n < 1000 ? Math.ceil(n) : n);
const duration = s => (s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : s < 360000 ? `${(s / 3600).toFixed(1).replace('.0', '')} h` : 'ages');
const any = list => list[Math.floor(Math.random() * list.length)];
const boneName = b => (b === 'plaster' ? 'Plaster' : BONES[kindOf(b)][partOf(b)]);
const crazeName = k => (PARTS[k] ? `${PARTS[k]}s` : `${KINDS_OF_BONE[k].name.toLowerCase()} bones`);

function note(title, text = '', seconds = 6, bad = false) {
  const li = element('li', { className: bad ? 'bad' : '' }, element('b', {}, title), text);
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), seconds * 1000);
}
const open = id => {
  if (!$(id).open) $(id).showModal();
};
let letterLeft = 0;
function letter(text, small, seconds = 6) {
  $('letter').replaceChildren(text, element('small', {}, small));
  $('letter').classList.remove('new');
  void $('letter').offsetWidth; // starts the animation again
  $('letter').classList.add('new');
  letterLeft = seconds;
}
function coin(text, from) {
  const at = from.getBoundingClientRect();
  const el = element('span', { className: 'coin' }, text);
  el.style.left = `${at.left + 14}px`;
  el.style.top = `${at.top + 12}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1000);
}

// ---------------------------------------------------------------- what happened

const BONE_KINDS = Object.keys(KINDS_OF_BONE);
const newWith = layer => HIRED.flatMap(kind => Object.values(KINDS[kind])).filter(x => x.from === layer).map(x => x.name).concat(HELPER.from === layer ? HELPER.name : [], BONE_KINDS[3 + layer] ? `${BONE_KINDS[3 + layer]} bones` : []);
function hear() {
  const { events } = sim;
  sim.events = [];
  for (const e of events) {
    if (e.type === 'bone') {
      sound.play(e.card === 'plaster' ? 'plaster' : 'bone', sim.bones.length - 1);
      bench.hop = 1;
      if (sim.bones.length > 1) letterLeft = 0;
    } else if (e.type === 'wreck') {
      sound.play('wreck');
      bench.wreck(e.bones);
      letter(`“${OBJECTIONS[e.card]}”`, `The Professor, about the ${boneName(e.card).toLowerCase()}. ${e.fresh ? 'A new objection: +1% pay for good. ' : ''}Sold as modern art for ${cash(e.pay)}.`, 9);
    } else if (e.type === 'beast') {
      sound.play(e.where === 'show' ? 'show' : 'paper');
      if (e.fresh) sound.play('fresh');
      coin(e.where === 'show' ? `+${cash(e.pay)}` : `+${duration(e.dug / Math.max(sim.now.dig, 1e-9))}`, $(e.where === 'show' ? 'toShow' : 'toPaper'));
      const what = `${beastName(e.beast.bones)}, wow ${Math.round(e.beast.wow)}`;
      letter(what, `${e.where === 'paper' ? 'Published. Nobody has checked.' : e.placed ? 'It has a plinth. ' + any(VISITORS.map(v => `“${v}”`)) : 'Shown for one evening, then taken apart.'}${e.fresh ? ' A new species: +1% pay for good.' : ''}`, 4);
    } else if (e.type === 'steps') {
      sound.play('steps');
      if (sim.now.load > sim.now.trust && !sim.titles.lookout) note('The Professor is on the steps', 'He will not believe these signs. Turn them down.', 7, true);
    } else if (e.type === 'praise') {
      sound.play('praise');
      note(`The Professor donates ${cash(e.pay)}`, any(REVIEWS), 5);
    } else if (e.type === 'scandal') {
      sound.play('scandal');
      note('Scandal!', `${any(SCANDALS)} Closed for ${CLOSED} seconds, and the signs say less.`, 8, true);
    } else if (e.type === 'layer') {
      const { name, says } = LAYERS[e.layer];
      const brings = newWith(e.layer);
      note(`Layer ${e.layer}: ${name}`, `${says}${brings.length ? ` New: ${brings.join(', ')}.` : ''}`, 9);
      sound.play('layer');
      if (e.end) open('endBox');
      save();
    }
  }
}

// ---------------------------------------------------------------- the workbench

const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const level = doubt => (doubt >= 20 ? 'much' : doubt >= 10 ? 'some' : '');
let queued = -1; // pressed while the last bone was still being glued
const cards = ['A', 'S', 'D', 'F'].map((key, i) => {
  const b = element('button', { className: 'card' });
  const img = element('img', { alt: '' });
  const name = element('span', { className: 'name' });
  const wow = element('span', { className: 'wow' });
  const doubt = element('span', { className: 'doubt' });
  b.append(img, name, wow, doubt, element('kbd', {}, key));
  b.onclick = () => add(i);
  $('cards').append(b);
  return { b, img, name, wow, doubt, shown: '' };
});
function add(i) {
  if (!sim.hand[i]) return;
  if (sim.rest > 0) {
    queued = i;
    refreshCards();
    return;
  }
  queued = -1;
  if (!sim.add(i)) sound.play('no');
  hear();
  refresh();
}
function finish(where) {
  queued = -1;
  if (!sim.finish(where)) return sound.play('no');
  hear();
  refresh();
}
$('toShow').onclick = () => finish('show');
$('toPaper').onclick = () => finish('paper');

function refreshCards() {
  const full = sim.bones.length >= MOST_BONES;
  cards.forEach((c, i) => {
    const card = sim.hand[i];
    c.b.hidden = !card;
    if (!card) return;
    const look = JSON.stringify([card, sim.wow, sim.doubt, sim.bones.length, sim.craze]);
    c.b.classList.toggle('next', queued === i);
    if (look === c.shown) return;
    c.shown = look;
    const w = sim.worth(card);
    const more = Math.round(w.wow) - Math.round(sim.wow);
    const plaster = card === 'plaster';
    c.img.src = boneUrl(card);
    set(c.name, boneName(card));
    c.wow.replaceChildren(plaster ? 'No wow' : `+${more} `, element('small', {}, plaster ? '' : w.whole ? 'wow, whole!' : 'wow'));
    const risk = plaster || sim.bones.length ? w.doubt : 0;
    set(c.doubt, `${Math.round(risk)}% doubt`);
    c.b.className = `card ${level(risk)} ${w.craze ? 'craze' : ''}`;
    c.b.setAttribute('aria-disabled', full && !plaster);
    c.b.setAttribute('aria-label', plaster ? `Plaster, brings doubt down to ${Math.round(w.doubt)}%` : [boneName(card), `${more} more wow`, `${Math.round(risk)}% chance that it falls apart`, w.craze && 'in fashion', w.whole && 'completes the beast'].filter(Boolean).join(', '));
  });
}
function refreshBench() {
  const n = sim.bones.length;
  write('beastName', n ? beastName(sim.bones) : '');
  $('beastNew').hidden = !sim.isNew;
  $('doubt').style.display = n ? 'flex' : '';
  write('doubtText', `Wow ${Math.round(sim.wow)}, doubt ${Math.round(sim.doubt)}%`);
  $('doubtFill').style.transform = `scaleX(${Math.min(1, sim.doubt / 50)})`;
  $('doubtFill').style.background = { '': '#7fd48a', some: YELLOW, much: RED }[level(sim.doubt)];
  const beast = { wow: sim.finished, layer: sim.layer };
  const last = sim.layer === LAST;
  $('toShow').setAttribute('aria-disabled', !n);
  $('toPaper').setAttribute('aria-disabled', !n || last);
  write('showPay', n ? `+${cash(sim.rush(beast.wow))}` : '–');
  write('showSays', !n ? 'Nothing on the bench' : !sim.fits(beast) ? 'One evening only: no plinth' : sim.show.length < sim.plinths ? 'Gets an empty plinth' : 'Takes the worst one’s plinth');
  const dug = sim.paper(beast.wow);
  write('paperPay', !n || last ? '–' : sim.now.dig ? `+${duration(dug / sim.now.dig)}` : `+${short(dug)} dug`);
  write('paperSays', last ? 'Nothing left to dig' : !n ? 'Nothing on the bench' : sim.now.dig ? 'of digging, at once' : `of ${short(sim.need)} to the next layer`);
}
function refreshCraze() {
  if ($('craze').dataset.now !== String(sim.craze)) {
    $('craze').dataset.now = sim.craze;
    $('craze').replaceChildren(...(sim.craze ? ['People are mad about ', element('b', {}, crazeName(sim.craze)), element('span', { id: 'crazeLeft' })] : []));
  }
  if ($('crazeLeft')) write('crazeLeft', ` wow ×${WOW_CRAZE * sim.fx.craze} for ${Math.ceil(sim.crazeLeft)} s`);
}

// ---------------------------------------------------------------- the shop

const AMOUNTS = ['1', '10', 'Most'];
let tab = 'rooms';
let amount = '1';
const howMany = kind => (kind === 'ideas' || kind === 'titles' ? 1 : amount === 'Most' ? Infinity : Number(amount));
// A row is never rebuilt or really disabled, so it keeps the keyboard focus. Rows in `keys` are in the order of the number keys.
const keys = { rooms: [], trust: [], digs: [], ideas: [], town: [] };
function row(pane, kind, id) {
  const b = element('button', { className: 'buy' });
  const number = keys[pane].length + 1;
  const name = element('span');
  const count = element('small');
  const text = element('span', { className: 'what' });
  const cost = element('div');
  const extra = element('small');
  const r = { kind, id, b, name, count, text, cost, extra };
  b.append(element('span', { className: 'key' }, String(number % 10)), element('div', {}, element('b', {}, name, count), text), element('div', { className: 'cost' }, cost, extra));
  b.onclick = () => buy(r);
  keys[pane].push(r);
  $(pane).append(b);
}
function buy(r) {
  if (!r || r.b.hidden) return;
  if (!sim.buy(r.kind, r.id, howMany(r.kind))) return sound.play('no');
  sound.play('buy');
  queueMicrotask(refresh);
  if (r.kind === 'titles') save();
}
const hints = {};
const hint = pane => $(pane).append((hints[pane] = element('p', { className: 'hint' })));

row('rooms', 'plinths');
for (const [pane, kind] of [['rooms', 'rooms'], ['trust', 'trust'], ['digs', 'diggers']]) Object.keys(KINDS[kind]).forEach(k => row(pane, kind, k));
row('rooms', 'helpers');
for (let i = 0; i < 6; i++) row('ideas', 'ideas', '');
const awayGo = element('button', { className: 'go' }, 'Leave town ', element('kbd', {}, 'L'));
const awayTitle = element('b');
const awaySays = element('p');
awayGo.onclick = askLeave;
$('town').append(element('div', { id: 'away' }, awayTitle, awaySays, awayGo));
hint('town');
Object.keys(TITLES).forEach(k => row('town', 'titles', k));
for (const pane of ['rooms', 'trust', 'digs', 'ideas']) hint(pane);

const percent = g => (Math.abs(g) < 0.0005 ? '+0%' : `+${g >= 9.995 ? short(g * 100) : (g * 100).toFixed(g < 0.0995 ? 1 : 0)}%`);
// What a row gives, in the figure that matters to it.
function gives(r, q) {
  if (r.kind === 'plinths') return `+${q.n} on show`;
  if (r.kind === 'helpers') return `+${plural(Math.round((q.n * 3600) / HELPER_TIME), 'beast')} an hour`;
  const then = sim.after(r.kind, r.id, q.n);
  if (r.kind === 'rooms') return `${percent(then.visitors / sim.now.visitors - 1)} visitors`;
  if (r.kind === 'trust') return `${percent(then.trust / sim.now.trust - 1)} trust`;
  if (r.kind === 'diggers') return sim.now.dig ? `${percent(then.dig / sim.now.dig - 1)} digging` : 'starts digging';
  return '';
}
const facts = { rooms: w => `Room for ${short(w.n * sim.fx.room)}. `, trust: w => `Trust for ${short(w.n * sim.fx.trust)}. `, diggers: w => `Digs ${short(w.n * sim.fx.dig)} a second. ` };
// Shows a row, and says whether one of it can be bought.
function refreshRow(r) {
  const wanted = r.kind !== 'ideas' || r.id;
  const what = wanted && sim.thing(r.kind, r.id);
  // Things that are long out of date make room for the rest of the list.
  r.b.hidden = !wanted || !sim.unlocked(r.kind, r.id) || (HIRED.includes(r.kind) && what.from < sim.layer - 5);
  if (r.b.hidden) return false;
  const purse = r.kind === 'titles' ? sim.letters : sim.money;
  const q = sim.quote(r.kind, r.id, howMany(r.kind));
  r.b.setAttribute('aria-disabled', !(q.n && q.cost <= purse));
  set(r.name, what.name);
  const n = r.kind === 'ideas' ? 0 : r.kind === 'plinths' ? sim.plinths : r.kind === 'helpers' ? sim.helpers : sim.owned(r.kind, r.id);
  set(r.count, n ? String(n) : '');
  set(r.text, `${facts[r.kind]?.(what) ?? ''}${what.text}`);
  set(r.cost, q.n ? (r.kind === 'titles' ? plural(q.cost, 'letter') : price(q.cost)) : 'All');
  set(r.extra, q.n ? `${q.n > 1 ? `${q.n}: ` : ''}${gives(r, q)}` : '');
  return q.n > 0 && sim.quote(r.kind, r.id).cost <= purse;
}
function refreshShop() {
  // The six cheapest ideas that are still to be had.
  const left = Object.keys(IDEAS).filter(k => !sim.ideas[k] && sim.unlocked('ideas', k)).slice(0, keys.ideas.length);
  keys.ideas.forEach((r, i) => (r.id = left[i] ?? ''));
  const can = {};
  for (const pane in keys) can[pane] = keys[pane].map(refreshRow).some(Boolean);
  // Something for sale is only news in the last two tabs: elsewhere there always is.
  can.rooms = can.trust = can.digs = false;
  const { now } = sim;
  write('stock', { rooms: `Room for ${short(now.room)}`, trust: `Trust for ${short(now.trust)}`, digs: `${short(now.dig)} dug a second` }[tab] ?? '');
  const next = sim.layer < LAST ? newWith(sim.layer + 1) : [];
  const soon = next.length ? `Layer ${sim.layer + 1} brings ${next.join(', ')}.` : '';
  set(hints.rooms, `${now.draw > now.room ? 'People are turned away. ' : 'There is room to spare. '}${soon}`);
  set(hints.trust, `Now enough for ${CLAIMS[now.safe].name.toLowerCase()} signs. ${soon}`);
  set(hints.digs, soon);
  set(hints.ideas, left.length ? 'Each lasts as long as this museum does.' : 'No ideas left. The next layer will have some.');
  const { gain, goal } = sim;
  const stale = sim.layer < goal;
  set(awayTitle, `${TOWNS[sim.town].name}${gain ? ' is getting suspicious' : ''}`);
  set(awaySays, !gain ? `Dig down to layer ${goal}. Then you can leave town with letters after your name, and spend them on titles that last.` : stale ? `Leave now for ${plural(gain, 'letter')}. You have been this deep before: layer ${goal} would pay far more.` : `Leave now for ${plural(gain, 'letter')}.${sim.layer < LAST ? ' Digging further makes more of them.' : ''}`);
  awayGo.setAttribute('aria-disabled', !gain);
  set(hints.town, `${plural(sim.letters, 'letter')} to spend. Titles are for good.`);
  if (gain && !stale) can.town = true;
  const shown = { rooms: true, trust: true, digs: true, ideas: sim.moves > 0 || sim.stats.earned > 60, town: sim.moves > 0 || sim.layer >= 3 };
  if (!shown[tab]) tab = 'rooms';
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

function turnSign(by) {
  const was = sim.claim;
  sim.setClaim(sim.claim + by);
  if (sim.claim !== was) sound.play('sign', sim.claim);
  refresh();
}
$('tamer').onclick = () => turnSign(-1);
$('bolder').onclick = () => turnSign(1);

function refreshCall() {
  const { call } = sim;
  const near = call <= CALL_WARN;
  $('callDial').classList.toggle('near', near);
  write('callNow', sim.closed > 0 ? 'Prof. cross' : call <= CALL_IN ? 'Prof. inside' : near ? 'Prof. at the door' : 'Prof. out');
  $('callFill').style.transform = `scaleX(${1 - call / CALL_TIME})`;
  const wary = sim.now.load / sim.now.trust;
  write('callSays', call <= CALL_IN ? 'Reading the signs…' : near ? `Inside in ${Math.ceil(call - CALL_IN)} s` : wary > 1.05 ? 'Hurrying over' : 'In no hurry');
}
function refresh() {
  const { now } = sim;
  write('money', cash(sim.money));
  write('income', sim.closed > 0 ? 'Closed' : `${cash(sim.income)} a second`);
  write('layerName', `Layer ${sim.layer}: ${LAYERS[sim.layer].name}`);
  const share = sim.layer < LAST ? sim.dug / sim.need : 1;
  write('layerLeft', sim.layer === LAST ? 'As deep as it goes' : now.dig ? `next in ${duration((sim.need - sim.dug) / now.dig)}` : 'nobody is digging');
  $('barFill').style.transform = `scaleX(${share})`;
  $('bar').setAttribute('aria-valuenow', Math.floor(share * 100));
  const after = Object.keys(TITLES).filter(k => sim.titles[k]).map(k => TITLES[k].short);
  write('youName', ['Prof. A. Fibb', ...after].join(', '));
  write('youTown', TOWNS[sim.town].name);

  const full = now.draw > now.room;
  $('crowdDial').classList.toggle('full', full);
  write('crowdNow', `${short(now.visitors)} of ${short(now.room)}`);
  $('crowdFill').style.transform = `scaleX(${Math.min(1, now.draw / now.room)})`;
  write('crowdSays', full ? `${short(now.draw - now.room)} more in the queue` : 'Better beasts draw more');
  const claim = CLAIMS[sim.claim];
  const bad = now.load > now.trust;
  $('signDial').classList.toggle('bad', bad);
  $('sign').classList.toggle('bad', bad);
  write('sign', `“${claim.sign}”`);
  write('signNow', claim.name);
  write('signSays', bad ? `Pay ×${claim.pay}. He won’t believe it` : sim.claim < now.safe ? `Pay ×${claim.pay}. He’d believe more` : `Pay ×${claim.pay}. Believable`);
  $('tamer').setAttribute('aria-disabled', sim.claim <= 0);
  $('bolder').setAttribute('aria-disabled', sim.claim >= CLAIMS.length - 1);

  write('tip', tipText());
  refreshCall();
  refreshCards();
  refreshBench();
  refreshCraze();
  refreshShop();
}
// Only in the first town, one thing at a time.
function tipText() {
  const { stats, bones, now } = sim;
  if (sim.moves) return '';
  const touch = coarse.matches;
  if (!stats.beasts && !stats.wrecks) {
    if (!bones.length) return touch ? 'Tap a bone to start a beast' : 'Click a bone to start a beast, or press A, S or D';
    if (bones.length < 3) return 'Add more bones. Try a head, a limb and a tail';
    return `Stop before the doubt gets you: put it on show${touch ? '' : ' with G'}`;
  }
  if (now.load > now.trust) return `The Professor won’t believe these signs. Turn them down${touch ? '' : ' with Z'}, or buy trust`;
  if (now.draw > now.room && sim.money >= sim.quote('rooms', 'cupboard').cost && !sim.layer) return 'There is a queue: buy a broom cupboard';
  if (!sim.diggers.nephew && sim.money >= DIGGERS.nephew.cost) return `Hire a digger in the Digs tab${touch ? '' : ' (E)'} to get to better bones`;
  if (stats.beasts < 3) return 'Every plinth can hold a beast';
  if (sim.layer === 1 && sim.show.every(b => !b.layer)) return 'Older bones draw more visitors: replace your beasts';
  if (sim.layer === 1 && sim.age < 400 && sim.claim < now.safe) return `Bolder signs pay more${touch ? '' : ': press X'}`;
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
$('bookOpen').onclick = () => {
  const n = Object.keys(sim.species).length;
  write('bookText', `${n} of 64 species invented. A species is a head, any limb and a tail: the first head and the first tail count. Together they add ${n}% to all pay, for good.`);
  $('book').replaceChildren(...BONE_KINDS.flatMap(a => BONE_KINDS.map(b => {
    const bones = [`${a} head`, `${a} limb`, `${b} limb`, `${b} tail`];
    const name = beastName([bones[0], bones[3]]);
    return sim.species[`${a} ${b}`] ? element('img', { src: beastUrl(bones), alt: name, title: name }) : element('i', { title: `${boneName(bones[0])} and ${boneName(bones[3]).toLowerCase()}` });
  })));
  swap('menuBox', 'bookBox');
};
$('lettersOpen').onclick = () => {
  const all = Object.keys(OBJECTIONS);
  const got = all.filter(k => sim.objections[k]);
  write('lettersText', `${got.length} of ${all.length} objections. Each bone that was one too many has its own, and adds 1% to all pay, for good.`);
  $('lettersList').replaceChildren(...all.map(k => (sim.objections[k] ? element('li', {}, element('img', { src: boneUrl(k), alt: boneName(k) }), element('span', {}, OBJECTIONS[k])) : element('li', { className: 'none' }, element('span'), element('span', {}, 'He has not written about this one yet.')))));
  swap('menuBox', 'lettersBox');
};
$('statsOpen').onclick = () => {
  const s = sim.stats;
  $('statsList').replaceChildren(...[
    ['Deepest layer', `${sim.top}, ${LAYERS[sim.top].name}`], ['Towns left in a hurry', sim.moves], ['Places with your picture on the wall', `${sim.stars.length} of ${Object.keys(TOWNS).length}`],
    ['Beasts finished', s.beasts.toLocaleString()], ['Beasts fallen apart', s.wrecks.toLocaleString()], ['Best beast', `wow ${Math.round(s.best)}`], ['Good visits by the Professor', s.visits.toLocaleString()], ['Scandals', s.scandals.toLocaleString()], ['Earned in all', cash(s.earned)], ['Time at work', duration(s.time)],
  ].map(([name, value]) => element('tr', {}, element('td', {}, name), element('td', {}, String(value)))));
  swap('menuBox', 'statsBox');
};
function askLeave() {
  const { gain } = sim;
  if (!gain) return;
  const kept = Math.min(sim.titles.trunk, sim.show.length);
  write('leaveText', `You get ${plural(gain, 'letter')} after your name. Money, rooms, diggers and ideas stay behind, and so ${kept ? `do all but ${plural(kept, 'beast')}` : 'do the beasts'}. Titles, species and objections come with you.`);
  const ids = Object.keys(TOWNS);
  const best = ids.find(k => sim.townOpen(k) && k !== sim.town && !sim.stars.includes(k)) ?? ids.find(k => sim.townOpen(k));
  $('towns').replaceChildren($('towns').firstElementChild, ...ids.map(k => {
    const can = sim.townOpen(k);
    const input = element('input', { type: 'radio', name: 'town', value: k, disabled: !can, checked: k === best });
    const been = sim.stars.includes(k) || k === sim.town;
    return element('label', {}, input, element('b', {}, TOWNS[k].name), element('span', {}, can ? `${TOWNS[k].text}${been ? '' : ` Leaving here one day adds ${Math.round(STAR_PAY * 100)}% to all pay and digging.`}` : `Opens after ${plural(TOWNS[k].open - 1 - sim.moves, 'more move')}.`));
  }));
  open('leaveBox');
}
$('leaveGo').onclick = () => {
  const town = document.querySelector('[name=town]:checked')?.value;
  $('leaveBox').close();
  if (!sim.leave(town)) return;
  queued = -1;
  letterLeft = 0;
  sound.play('leave');
  note(`Welcome to ${TOWNS[town].name}`, 'Nobody here knows you. Spend your letters first.', 8);
  show('town');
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
  a: () => add(0), s: () => add(1), d: () => add(2), f: () => add(3), g: () => finish('show'), h: () => finish('paper'),
  q: () => show('rooms'), w: () => show('trust'), e: () => show('digs'), r: () => !$('tabs').children[3].hidden && show('ideas'), t: () => !$('tabs').children[4].hidden && show('town'),
  z: () => turnSign(-1), x: () => turnSign(1),
  b: () => setAmount(AMOUNTS[(AMOUNTS.indexOf(amount) + 1) % 3]), l: askLeave,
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
  if (digit) buy(keys[tab][(Number(digit) + 9) % 10]);
  else if (!Object.hasOwn(KEYS, key)) return;
  else if (!e.repeat) KEYS[key]();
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
  tab = 'rooms';
  letterLeft = 0;
  bench.left = 0;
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
  write('awayText', `You were gone for ${duration(seconds)}. The museum made ${cash(r.money)} without you${r.layers ? `, and dug down ${plural(r.layers, 'layer')}` : ''}.${seconds > sim.fx.awayTime ? ` It closed after ${Math.round(sim.fx.awayTime / 3600)} hours, when the last guide fell asleep.` : ''}`);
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
  if (queued >= 0 && !sim.rest) add(queued);
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a hidden page gets no frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) passTime(gap);
  clock += dt;
  // The Professor waits while a dialog is open, and so does everything else.
  if (!dialogOpen()) advance(dt);
  gallery.calm = bench.calm = still.matches;
  gallery.draw(sim, dt, clock);
  bench.draw(sim, dt, clock);
  if ((letterLeft -= dt) <= 0 && $('letter').firstChild) $('letter').replaceChildren();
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
  x: ['KeyG', 'Put it on show'],
  y: ['KeyH', 'Publish it'],
  lb: ['last #tabs [data-open]', 'Tab before'],
  rb: ['next #tabs [data-open]', 'Next tab'],
  start: ['#menu', 'Menu'],
});
