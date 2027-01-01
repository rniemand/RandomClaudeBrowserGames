// Input, panels, the shed between canals, saving, time away and the main loop.

const TAB = Math.random().toString(36).slice(2);
const OPENED = Date.now();
const slot = new SaveSlot('attractive-nuisance-save');
const sound = new Sound();
const canal = new Canal($('canal'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 820px)');
let sim = null;
let stopped = false;

// ---------------------------------------------------------------- words and numbers

const UNITS = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc', 'no', 'dc'];
function short(n, decimals = 0) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) return n < 100 && decimals && n % 1 ? n.toFixed(n < 10 ? decimals : 1) : Math.floor(n).toString();
  const e = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9));
  const v = n / 1000 ** e;
  if (v >= 1000) return n.toExponential(1).replace('e+', 'e');
  return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)}${UNITS[e]}`;
}
const money = n => `£${short(n, n < 10 ? 2 : 0)}`;
const weigh = kg => (kg < 1000 ? `${short(kg, 1)} kg` : `${short(kg / 1000, 1)} t`);
const duration = s => (s < 90 ? `${Math.round(s)} seconds` : s < 5400 ? `${Math.round(s / 60)} minutes` : `${(s / 3600).toFixed(1).replace('.0', '')} hours`);
const many = (n, thing) => (n === 1 ? `${/^[aeiou]/.test(thing.name) ? 'an' : 'a'} ${thing.name}` : `${n} ${thing.plural}`);
const listed = parts => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);

function note(title, text = '', art = null, seconds = 5) {
  const li = element('li', {}, ...(art ? [img(art)] : []), element('div', {}, element('b', {}, title), text));
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), seconds * 1000);
}
const open = id => {
  sim?.release();
  if (!$(id).open) $(id).showModal();
};

// ---------------------------------------------------------------- what happened

canal.onTick = () => sound.play('coin', canal.flying.length);
function hear() {
  if (!sim.events.length) return;
  const events = sim.events;
  sim.events = [];
  for (const e of events) {
    canal.happen(e, sim);
    if (e.type === 'stick') sound.play('stick', { count: e.count, tier: e.it.t.tier });
    else if (e.type === 'land') {
      sound.play('land');
      if (e.met.length) sound.play('reunion', e.fresh.length);
      if (e.dog || (sim.gear.dog && e.list.length > 24)) sound.play('woof');
      for (const r of e.fresh) note(`Reunion: ${REUNIONS[r].name}`, `${REUNIONS[r].told} All money +${REUNION_BONUS * 100}% for good, and ${money(e.bonus / e.fresh.length)} now.`, THINGS[Object.keys(REUNIONS[r].needs)[0]].art, 8);
      // Only the dearest new find is announced, or the first hauls would bury the page.
      const news = e.news.map(k => THINGS[k]).sort((a, b) => b.value - a.value);
      if (news.length && !e.fresh.length) note(`New find: ${news[0].name}${news.length > 1 ? `, and ${news.length - 1} more` : ''}`, news[0].note, news[0].art, 5);
      if (news.length || e.fresh.length) bookStale = true;
      steps.landed = true;
    } else if (e.type === 'boat') {
      sound.play('boat');
      note(`${e.boat.name} is passing`, e.boat.says, HAND_ART.barge, 4);
    } else if (e.type === 'answered') {
      sound.play('answered');
      const r = e.notice.reward;
      note(`${e.notice.who}: “Thank you!”`, r.type === 'cash' ? `They pay ${money(e.pay)}.` : r.type === 'load' ? 'They tip a load of good stuff in for you.' : 'They send some help.', THINGS[Object.keys(e.notice.needs)[0]].art);
    } else if (e.type === 'mud') {
      sound.play('mud');
      note('Sweep the mud!', 'Nothing is too heavy now. Every 10 things are worth a tin of polish.', null, 5);
    } else if (e.type === 'unplug') {
      sound.play('unplug');
      note('The plug is out', `${sim.where.name} is going down the drain.`, null, 4);
      save();
    } else if (e.type === 'between') {
      showStage();
      save();
    } else if (e.type !== 'settle' && e.type !== 'tip' && e.type !== 'letgo') sound.play(e.type);
  }
}

// ---------------------------------------------------------------- the pointer

let pointer = null; // where a hand is holding the magnet, on the page
const steps = { landed: false };
const LIFTED = 44; // the magnet stays this far above a finger, so that it can be seen
$('canal').addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) coil();
    return;
  }
  pointer = { x: e.clientX, y: e.clientY - LIFTED, id: e.pointerId };
  follow(true);
  try {
    $('canal').setPointerCapture(e.pointerId);
  } catch {
    // The finger has already gone.
  }
});
$('canal').addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' && pointer?.id !== e.pointerId) return;
  pointer = { x: e.clientX, y: e.clientY - (e.pointerType === 'mouse' ? 0 : LIFTED), id: e.pointerId };
  follow(true);
});
const letUp = e => {
  if (pointer && pointer.id === e.pointerId) {
    pointer = null;
    sim.release();
  }
};
$('canal').addEventListener('pointerleave', letUp);
$('canal').addEventListener('pointerup', e => e.pointerType !== 'mouse' && letUp(e));
$('canal').addEventListener('pointercancel', letUp);
$('canal').addEventListener('contextmenu', e => {
  e.preventDefault();
  if (e.pointerType !== 'touch') sim.letGo();
});
// `moved` is false when only the view has moved under a hand that is still.
function follow(moved) {
  if (!pointer || dialogOpen()) return;
  const at = canal.toWater(pointer.x, pointer.y);
  if (moved) sim.aim(at.x, at.y);
  else if (!sim.dogWorks && sim.held) Object.assign(sim.target, at);
}
const ARROWS = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
const TABS = { g: 'gear', h: 'hands', n: 'book' };
const pressed = new Set();
function steer() {
  if (!pressed.size) return;
  pointer = null; // a mouse left lying on the water must not pull against the keys
  let x = 0;
  let y = 0;
  for (const k of pressed) {
    x += ARROWS[k][0];
    y += ARROWS[k][1];
  }
  sim.aim(sim.magnet.x + x * 24, sim.plug.held ? sim.plugY + y * 40 : sim.magnet.y + y * 24);
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const key = e.key.toLowerCase();
  if (key === 'm') return setSound(!sound.on);
  if (sim.phase === 'between') return;
  if (ARROWS[key]) {
    e.preventDefault();
    pressed.add(key);
    document.activeElement?.blur(); // so that Space works the coil
  } else if (key === ' ' && (document.activeElement === document.body || !document.activeElement)) {
    e.preventDefault();
    coil();
  } else if (key === 'l') sim.letGo();
  else if (sim.phase !== 'play') return;
  else if (TABS[key]) document.querySelector(`[data-open="${TABS[key]}"]`).click();
  else if (/^[1-9]$/.test(key)) document.querySelector(`#${tab} .buy[data-key="${key}"]:not([hidden])`)?.click();
});
addEventListener('keyup', e => {
  if (pressed.delete(e.key.toLowerCase()) && !pressed.size) sim.release();
});
addEventListener('blur', () => {
  pressed.clear();
  pointer = null;
  sim?.release();
});
// A button pressed with the mouse gives the focus back, so that Space works the coil.
document.addEventListener('click', e => {
  if (e.detail && !dialogOpen() && sim.phase !== 'between') document.activeElement?.blur();
});
function coil() {
  if (sim.firePulse()) hear();
}
$('coil').onclick = coil;
$('letGo').onclick = () => sim.letGo();
$('coilIcon').append(img(GEAR_ART.coil));

// ---------------------------------------------------------------- the shop

let tab = 'gear';
let amount = '1';
const rows = {};
function row(kind, id, art, name, key) {
  const b = element('button', { className: 'buy' });
  b.dataset.key = key;
  const title = element('b', {}, element('kbd', {}, key), name);
  const count = element('small');
  title.append(count);
  const text = element('span');
  const cost = element('div', { className: 'cost' });
  const price = element('div');
  const extra = element('small');
  cost.append(price, extra);
  b.append(img(art), element('div', {}, title, text), cost);
  b.onclick = () => buy(kind, id);
  rows[id] = { b, count, text, price, extra };
  return b;
}
const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
Object.keys(GEAR).forEach((k, i) => $('gear').append(row('gear', k, GEAR_ART[k], GEAR[k].name, i + 1)));
const gearNext = element('div', { className: 'locked' });
$('gear').append(gearNext);
{
  const seg = element('div', { className: 'seg' });
  for (const a of ['1', '10', 'Most']) {
    const b = element('button', {}, a);
    b.onclick = () => {
      amount = a;
      refresh();
    };
    b.dataset.amount = a;
    seg.append(b);
  }
  $('hands').append(element('div', { className: 'bar' }, 'Take on', seg));
}
Object.keys(HANDS).forEach((k, i) => $('hands').append(row('hand', k, HAND_ART[k], HANDS[k].name, i + 1)));
const handNext = element('div', { className: 'locked' });
$('hands').append(handNext, element('p', { className: 'note' }, `Each kind earns double for every ${HAND_STEP} of it. They work while you are away, too.`));

const handCount = k => (amount === 'Most' ? Math.max(1, sim.handsFor(k)) : Number(amount));
function buy(kind, id) {
  const ok = kind === 'gear' ? sim.buyGear(id) : sim.buyHands(id, handCount(id));
  if (!ok) return;
  sound.play('buy');
  if (id === 'dog' && sim.gear.dog === 1) note('Meet Rusty', 'Let go of the line and he takes over. He is slower than you, and does not like bombs.', GEAR_ART.dog, 7);
  if (id === 'coil' && sim.gear.coil === 1) note('The coil', `Landing things charges it. Then press the round button${matchMedia('(pointer: coarse)').matches ? '' : ', click the water or press Space'}.`, GEAR_ART.coil, 7);
  if (id === 'dog') sound.play('woof');
  refresh();
}
for (const b of document.querySelectorAll('[data-open]')) {
  b.onclick = () => {
    tab = b.dataset.open;
    if (tab === 'book') bookStale = true;
    refresh();
  };
}
const seen = k => sim.gear[k] > 0 || sim.earned >= GEAR[k].cost * sim.fx.cheap * 0.45 || k === 'lift';
const met = k => sim.hands[k] > 0 || sim.earned >= HANDS[k].cost * sim.fx.cheap * 0.35;
function gearText(k) {
  const g = sim.gear[k];
  if (k === 'lift') return `Lifts ${weigh(sim.fx.lift)}. The next lifts 20% more`;
  if (k === 'dog' && g) return `Works at ${pc(sim.fx.dog)} of your speed when you let go`;
  if (k === 'coil' && g) return `Takes ${Math.ceil(sim.fx.coilNeeds)} things to charge`;
  return GEAR[k].text;
}
function refreshShop() {
  let can = false;
  let next = null;
  for (const k in GEAR) {
    const r = rows[k];
    const show = seen(k);
    r.b.hidden = !show;
    if (!show) {
      if (!next || GEAR[k].cost < GEAR[next].cost) next = k;
      continue;
    }
    const cost = sim.gearCost(k);
    const full = cost === Infinity;
    r.b.disabled = !(cost <= sim.money);
    can ||= !r.b.disabled;
    set(r.count, sim.gear[k] ? ` ${sim.gear[k]}` : '');
    set(r.text, gearText(k));
    set(r.price, full ? 'Best' : money(cost));
    set(r.extra, '');
  }
  gearNext.hidden = !next;
  if (next) set(gearNext, `Something new after you have earned ${money(GEAR[next].cost * sim.fx.cheap * 0.45)} here`);
  let canHand = false;
  next = null;
  for (const k in HANDS) {
    const r = rows[k];
    const show = met(k);
    r.b.hidden = !show;
    if (!show) {
      next ??= k;
      continue;
    }
    const n = handCount(k);
    const cost = sim.handCost(k, n);
    r.b.disabled = !(cost <= sim.money);
    canHand ||= sim.handCost(k) <= sim.money;
    set(r.count, sim.hands[k] ? ` ${sim.hands[k]}` : '');
    set(r.text, `${HANDS[k].text}. ${money(sim.fx.each[k])} a second each. ${HANDS[k].side}.`);
    set(r.price, money(cost));
    set(r.extra, n > 1 ? `for ${n}` : `double at ${(Math.floor(sim.hands[k] / HAND_STEP) + 1) * HAND_STEP}`);
  }
  handNext.hidden = !next;
  if (next) set(handNext, `Somebody else will turn up after you have earned ${money(HANDS[next].cost * sim.fx.cheap * 0.35)} here`);
  for (const b of document.querySelectorAll('[data-open]')) {
    b.setAttribute('aria-pressed', b.dataset.open === tab);
    b.classList.toggle('can', b.dataset.open !== tab && ((b.dataset.open === 'gear' && can) || (b.dataset.open === 'hands' && canHand)));
  }
  for (const b of document.querySelectorAll('[data-amount]')) b.setAttribute('aria-pressed', b.dataset.amount === amount);
  $('side').dataset.tab = tab;
}

// ---------------------------------------------------------------- the notebook

let bookStale = true;
let looked = null;
function refreshBook() {
  if (tab !== 'book' || !bookStale) return;
  bookStale = false;
  const top = $('book').scrollTop;
  const found = Object.keys(sim.finds).length;
  const grid = element('div', { id: 'finds' });
  const say = element('p', { id: 'findNote' });
  const tell = k => {
    const t = THINGS[k];
    const n = sim.finds[k];
    const extra = [t.soft && 'Not magnetic: it needs carrying.', t.holds && `Carries ${t.holds}.`].filter(Boolean).join(' ');
    say.replaceChildren(element('b', {}, n ? `${t.name[0].toUpperCase()}${t.name.slice(1)}` : 'Not found yet'), n ? ` ×${short(n)}. ${t.note} ${extra}` : ` ${t.place ? `Only in one place: ${PLACES[t.place].name}.` : 'It could be in any canal.'}${t.soft ? ' It is not magnetic.' : ''}`);
  };
  for (const k in THINGS) {
    const b = element('button', { className: sim.finds[k] ? '' : 'unknown' }, img(THINGS[k].art, sim.finds[k] ? THINGS[k].name : 'Not found yet'));
    b.setAttribute('aria-pressed', looked === k);
    b.onclick = () => {
      looked = k;
      for (const o of grid.children) o.setAttribute('aria-pressed', o === b);
      tell(k);
    };
    grid.append(b);
  }
  if (looked) tell(looked);
  else say.textContent = `Each kind of thing you find adds ${FIND_BONUS * 100}% to all money, for good.`;
  const met = Object.keys(sim.reunions).length;
  const parts = Object.keys(REUNIONS).map(r => {
    const known = sim.reunions[r];
    const { needs, name, hint, told } = REUNIONS[r];
    const where = Object.keys(needs).map(k => THINGS[k].place).find(Boolean);
    const line = element('div', { className: 'reunion' }, element('div', {}, element('b', {}, known ? name : `“${hint}”`), element('em', {}, known ? told : where ? PLACES[where].name : 'Anywhere')));
    if (known) for (const k in needs) for (let i = 0; i < needs[k]; i++) line.append(img(THINGS[k].art, THINGS[k].name));
    return line;
  });
  $('book').replaceChildren(
    element('h3', {}, `Finds: ${found} of ${Object.keys(THINGS).length}`), say, grid,
    element('h3', {}, `Reunions: ${met} of ${Object.keys(REUNIONS).length}`),
    element('p', { className: 'note' }, `Things that belong together. Land them in one haul: that haul pays more, and the first time adds ${REUNION_BONUS * 100}% to all money for good.`), ...parts,
  );
  $('book').scrollTop = top;
}

// ---------------------------------------------------------------- the rest of the page

let noticeShown = '';
function refreshNotice() {
  const n = sim.notice;
  const counts = countOf(sim.stuck);
  const reward = !n ? '' : n.reward.type === 'cash' ? money(sim.noticePay) : n.reward.type === 'load' ? `${sim.noticeLoad} good things` : `+${sim.noticeHands} ${sim.noticeHands === 1 ? HANDS[n.reward.hand].one : HANDS[n.reward.hand].name.toLowerCase()}`;
  const got = n ? Object.keys(n.needs).map(k => Math.min(n.needs[k], counts[k] ?? 0)).join() : '';
  const key = n ? `${narrow.matches}${n.who}${Object.keys(n.needs)}${got}` : '';
  write('noticeReward', reward);
  $('noticeSkip').style.visibility = n && n.age >= 10 ? 'visible' : 'hidden';
  if (key === noticeShown && (n || $('noticeText').textContent)) return;
  noticeShown = key;
  if (!n) {
    write('noticeText', sim.phase === 'play' ? 'The notice board is empty for now.' : '');
    $('noticeNeeds').replaceChildren();
    return;
  }
  write('noticeText', narrow.matches ? `${n.who} lost these:` : `${n.who}: “I lost ${listed(Object.entries(n.needs).map(([k, c]) => many(c, THINGS[k])))}. All in one haul?”`);
  $('noticeNeeds').replaceChildren(...Object.entries(n.needs).flatMap(([k, c]) => Array.from({ length: c }, (_, i) => Object.assign(img(THINGS[k].art, THINGS[k].name), { className: i < (counts[k] ?? 0) ? 'got' : '' }))));
}
$('noticeSkip').onclick = () => {
  sim.skipNotice();
  refresh();
};

// The reunion nearest to complete in the clump.
let matchShown = '';
function refreshMatch() {
  let best = null;
  if (sim.stuck.length && sim.phase === 'play') {
    const counts = countOf(sim.stuck);
    const here = new Set(sim.fx.odds.map(o => o[0]));
    for (const r in REUNIONS) {
      const { needs } = REUNIONS[r];
      let have = 0;
      let all = 0;
      for (const k in needs) {
        have += Math.min(needs[k], counts[k] ?? 0);
        all += needs[k];
      }
      if (!have || !Object.keys(needs).every(k => here.has(k))) continue;
      const whole = have === all;
      const score = have / all + (sim.reunions[r] ? 0 : 0.3) + (whole ? 1 : 0);
      if (!best || score > best.score) best = { r, needs, counts, whole, score, known: !!sim.reunions[r] };
    }
  }
  const key = best ? `${best.r}${best.whole}${Object.keys(best.needs).map(k => Math.min(best.needs[k], best.counts[k] ?? 0))}` : '';
  if (key === matchShown) return;
  matchShown = key;
  $('match').className = best?.whole ? 'whole' : '';
  if (!best) return $('match').replaceChildren();
  const pics = Object.entries(best.needs).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => {
    const got = i < (best.counts[k] ?? 0);
    if (!got && !best.known) return element('i', {}, '?');
    return Object.assign(img(THINGS[k].art, THINGS[k].name), { className: got ? '' : 'miss' });
  }));
  $('match').replaceChildren(element('span', {}, best.whole && best.known ? `${REUNIONS[best.r].name}!` : best.known ? REUNIONS[best.r].name : best.whole ? 'A new reunion!' : `“${REUNIONS[best.r].hint}”`), ...pics);
}
function tipText() {
  if (sim.phase === 'mud') return `${plural(sim.stuck.length, 'thing')}, ${Math.ceil(sim.phaseLeft)} s left`;
  if (sim.phase !== 'play') return '';
  if (sim.plug.held) return 'Pull up!';
  const fresh = !sim.drained;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (fresh && !steps.landed && sim.stats.things === 0) {
    if (sim.stuck.length) return touch ? 'Lift your finger to wind it in' : 'Now bring it up out of the water';
    return touch ? 'Drag your magnet down to the rubbish' : 'Move your magnet down to the rubbish, with the mouse or the arrow keys';
  }
  if (fresh && !sim.gear.lift && sim.money >= sim.gearCost('lift')) return 'Now buy a stronger magnet';
  if (sim.canPull && !sim.stuck.length && !sim.dogWorks) return 'You can pull the plug! Touch its ring and lift';
  return '';
}
function refresh() {
  write('money', money(sim.money));
  write('income', sim.fx.earns && sim.phase === 'play' ? `+${money(sim.fx.earns)} a second` : '');
  $('side').inert = sim.phase !== 'play';
  const share = sim.phase === 'mud' ? limit(sim.phaseLeft / MUD_TIME, 0, 1) : sim.phase === 'drain' || sim.canPull ? 1 : limit(Math.log(sim.fx.lift / LIFT) / Math.log(sim.plugKg / LIFT), 0, 0.99);
  $('goalFill').style.transform = `scaleX(${share})`;
  $('goal').classList.toggle('ready', sim.canPull);
  $('clump').style.visibility = sim.phase === 'play' ? 'visible' : 'hidden';
  write('goalText', sim.phase === 'play' ? (narrow.matches ? 'Plug' : sim.where.name) : sim.phase === 'drain' ? 'Down it goes' : 'Sweep the mud');
  write('goalHint', sim.phase !== 'play' ? '' : sim.canPull ? 'Pull the plug!' : narrow.matches ? `${weigh(sim.fx.lift)} of ${weigh(sim.plugKg)}` : `The plug needs ${weigh(sim.plugKg)}. You lift ${weigh(sim.fx.lift)}`);
  if (sim.phase === 'play') refreshShop();
  refreshBook();
  refreshNotice();
}
// What changes with every frame.
function refreshClump() {
  const kg = sim.weight;
  const heavy = sim.fx.lift === Infinity ? 0 : kg / sim.fx.lift;
  $('loadFill').style.transform = `scaleX(${Math.min(1, heavy / OVER)})`;
  $('loadFill').className = heavy > 1 ? 'over' : '';
  write('loadText', sim.stuck.length && sim.phase === 'play' ? money(sim.worth().pay) : '');
  $('letGo').classList.toggle('on', sim.stuck.length > 0 && sim.phase === 'play');
  $('coil').classList.toggle('on', sim.gear.coil > 0 && sim.phase === 'play');
  $('coil').classList.toggle('full', sim.charge >= 1);
  $('coilFill').style.transform = `scaleY(${sim.charge})`;
  write('tip', tipText());
  refreshMatch();
}

// ---------------------------------------------------------------- the shed: between one canal and the next

let picked = null;
function showStage() {
  const between = sim.phase === 'between';
  $('game').hidden = between;
  $('shed').hidden = !between;
  canal.clear();
  noticeShown = null;
  bookStale = true;
  if (between) {
    pointer = null;
    pressed.clear();
    showShed();
    $('shed').scrollTop = 0;
  } else refresh();
}
function showShed(focus) {
  const top = $('shed').scrollTop;
  const { last } = sim;
  const page = element('div');
  const wasSea = last && PLACES[last.place].step === STEPS - 1;
  const menu = element('button', { className: 'round', onclick: () => open('menuBox') }, '☰');
  menu.setAttribute('aria-label', 'Menu');
  page.append(element('header', {}, element('div', {}, element('h1', {}, last ? `${PLACES[last.place].name} is drained` : 'Between canals'),
    element('p', {}, last ? `It took ${duration(last.time)}${last.mud ? `, and you swept ${plural(last.mud, 'thing')} out of the mud` : ''}. You are left with ${plural(last.polish, 'more tin')} of polish. ${wasSea ? 'Then it rained for a year, and the canals filled up again, with heavier plugs.' : ''}` : '')), menu));

  const powers = sim.powers();
  const left = element('div');
  const fridge = element('section', { className: 'fridge' });
  const freezer = element('div', { className: 'freezer' });
  if (sim.golds.length) for (const g of sim.golds) {
    const pic = img(GOLD_ART[g], `${GOLDS[g].name}: ${GOLDS[g].text}`);
    pic.title = pic.alt;
    freezer.append(pic);
  } else freezer.append('This shelf is for gold ones.', element('br'), 'They come from the sea.');
  const door = element('div', { className: 'door' });
  const spot = (c, at) => {
    const b = element('button', { className: 'spot' });
    if (c) {
      b.dataset.id = c.id;
      b.append(img(CHARM_ART[c.id], CHARMS[c.id].name), element('small', {}, c.level > 1 ? `${c.level}` : ''));
      b.setAttribute('aria-pressed', picked === c.id);
      if (at >= 0 && powers[c.id] > sim.powerOf(c) * 1.01) b.classList.add('boost');
    } else b.setAttribute('aria-label', 'Empty place');
    b.dataset.at = at;
    b.onclick = () => {
      if (picked && (!c || c.id !== picked) && at >= 0) {
        sim.move(picked, at);
        sound.play('magnet');
        save();
      } else picked = c && c.id !== picked ? c.id : null;
      showShed(at >= 0 ? `[data-at="${at}"]` : `[data-id="${c.id}"]`);
    };
    return b;
  };
  for (let s = 0; s < FRIDGE_MOST; s++) {
    if (s < sim.slots) door.append(spot(sim.fridge.find(c => c.slot === s), s));
    else {
      const shut = element('div', { className: 'spot shut' });
      shut.title = 'More room every second canal';
      door.append(shut);
    }
  }
  const drawer = element('div', { className: 'drawer' });
  const spare = sim.fridge.filter(c => c.slot < 0);
  drawer.append(...(spare.length ? spare.map(c => spot(c, -1)) : ['The drawer, for magnets that do not fit']));
  if (picked && sim.fridge.find(c => c.id === picked)?.slot >= 0) {
    const put = element('button', { className: 'plain' }, 'Put in the drawer');
    put.onclick = () => {
      sim.move(picked, -1);
      showShed(`[data-id="${picked}"]`);
      save();
    };
    drawer.append(put);
  }
  const about = element('div', { id: 'picked' });
  const own = sim.fridge.find(c => c.id === picked);
  if (own) {
    const cost = sim.polishCost(own.id);
    const p = own.slot >= 0 ? powers[own.id] : sim.powerOf(own);
    const b = element('button', { className: 'go' }, `Polish for ${plural(cost, 'tin')}`);
    b.disabled = cost > sim.polish;
    b.onclick = () => {
      if (sim.shine(own.id)) sound.play('buy');
      showShed(sim.polishCost(own.id) <= sim.polish ? '#picked button' : `[data-id="${own.id}"]`);
      save();
    };
    about.append(element('b', {}, `${CHARMS[own.id].name}, level ${own.level}`), element('p', {}, `${CHARMS[own.id].text(p)}.${own.slot < 0 ? ' It does nothing in the drawer.' : ''} Tap a place to move it.`), b);
  } else about.append(element('b', {}, `${plural(sim.polish, 'tin')} of polish`), element('p', {}, sim.fridge.length ? 'Tap a magnet to polish it, which makes it stronger, or to move it. Some magnets help the ones next to them.' : 'Fridge magnets are yours for good. Choose your first one.'));
  fridge.append(freezer, door);
  left.append(element('h2', {}, 'Your fridge'), fridge, drawer, about);

  const right = element('div');
  if (sim.goldGift) {
    const cards = element('div', { className: 'cards' });
    for (const g in GOLDS) {
      if (sim.golds.includes(g)) continue;
      const b = element('button', { className: 'card' }, img(GOLD_ART[g]), element('b', {}, GOLDS[g].name), element('small', {}, GOLDS[g].text));
      b.onclick = () => {
        sim.takeGold(g);
        sound.play('reunion', 1);
        showShed('.card:enabled');
        save();
        if (sim.golds.length === Object.keys(GOLDS).length) open('endBox');
      };
      cards.append(b);
    }
    right.append(element('h2', {}, 'The sea left you a gold one'), cards);
  }
  if (sim.gifts.length) {
    const cards = element('div', { className: 'cards' });
    for (const id of sim.gifts) {
      const has = sim.fridge.find(c => c.id === id);
      const b = element('button', { className: 'card' }, img(CHARM_ART[id]), element('b', {}, CHARMS[id].name), element('small', {}, CHARMS[id].text(has ? sim.powerOf({ ...has, level: has.level + 1 }) : sim.powerOf({ level: 1 }))), element('em', {}, has ? `Yours goes to level ${has.level + 1}` : ''));
      b.onclick = () => {
        sim.takeGift(id);
        sound.play('magnet');
        picked = id;
        showShed('.card:enabled');
        save();
      };
      cards.append(b);
    }
    right.append(element('h2', {}, 'Pick a souvenir'), cards);
  }
  const routes = element('div', { className: 'cards' });
  for (const k of sim.routes) {
    const p = PLACES[k];
    const finds = Object.keys(THINGS).filter(t => THINGS[t].place === k);
    const b = element('button', { className: 'card place' }, element('b', {}, p.name), element('em', {}, p.trait), element('small', {}, p.text), element('small', {}, `${finds.filter(t => sim.finds[t]).length} of its ${finds.length} own finds found`));
    b.disabled = !sim.canLeave;
    b.onclick = () => {
      if (!sim.goTo(k)) return;
      picked = null;
      sound.play('land');
      tab = 'gear';
      showStage();
      note(p.name, p.text, null, 7);
      save();
    };
    routes.append(b);
  }
  right.append(element('h2', {}, sim.canLeave ? (sim.routes.length > 1 ? 'Where next?' : 'Next') : 'Where next? Choose above first'), routes);
  page.append(...(matchMedia('(max-width: 820px) and (orientation: portrait)').matches && sim.gifts.length ? [right, left] : [left, right]));
  $('shed').replaceChildren(page);
  $('shed').scrollTop = top;
  if (focus) $('shed').querySelector(focus)?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('menu').onclick = () => open('menuBox');
const swap = (from, to) => {
  $(from).close();
  open(to);
};
$('helpOpen').onclick = () => swap('menuBox', 'helpBox');
$('statsOpen').onclick = () => {
  const s = sim.stats;
  const powers = sim.powers();
  const table = element('table');
  for (const [name, value] of [
    ['Canals drained', sim.drained], ['Things landed', short(s.things)], ['Most in one haul', short(s.best)], ['Dearest haul', money(s.bestMoney)], ['Notices answered', short(s.notices)],
    ['Lines overloaded', short(s.snaps)], ['Bombs that went off', short(s.blasts)], ['Bonus from finds, reunions and canals', `+${pc(sim.fx.known - 1)}`], ['Time by the water', duration(s.time)],
  ]) table.append(element('tr', {}, element('td', {}, name), element('td', {}, String(value))));
  const mine = [...sim.golds.map(g => [GOLD_ART[g], GOLDS[g].name, GOLDS[g].text]), ...sim.fridge.filter(c => c.slot >= 0).map(c => [CHARM_ART[c.id], `${CHARMS[c.id].name}, level ${c.level}`, CHARMS[c.id].text(powers[c.id])])];
  $('statsList').replaceChildren(element('h3', {}, 'On the fridge'), ...(mine.length ? mine.map(([art, name, text]) => element('div', { className: 'owned' }, img(art), element('div', {}, element('b', {}, name), element('br'), text))) : [element('p', {}, 'Nothing yet. Drain a canal to get your first magnet.')]), element('h3', {}, 'Records'), table);
  swap('menuBox', 'statsBox');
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
  picked = null;
  pointer = null;
  looked = null;
  tab = 'gear';
  steps.landed = false;
  lastSeen = Date.now();
  showStage();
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
  if (seconds < 5 || sim.phase !== 'play') return;
  const before = sim.plugKg;
  const r = sim.catchUp(seconds);
  refresh();
  if (r.time < 120) return;
  const parts = [`You were gone for ${duration(r.time)}.`];
  if (r.money > 0) parts.push(`Your helpers earned ${money(r.money)}.`);
  if (r.extra > 2) parts.push(`${r.extra} more things have settled on the bed.`);
  if (sim.plugKg < before * 0.97) parts.push(`The plug has worked a little looser: ${weigh(sim.plugKg)}.`);
  if (sim.gear.coil) parts.push('The coil is charged.');
  if (r.time > r.most * 3600) parts.push(`Helpers go home after ${Math.round(r.most)} hours.`);
  write('awayText', parts.join(' '));
  if (!dialogOpen()) open('awayBox');
}
addEventListener('storage', e => {
  if (e.key !== slot.key || stopped) return;
  const other = slot.read();
  // A page saves as it is left, and that can arrive here after a reload. It is not another tab.
  if (!other || other.tab === TAB || other.saved <= OPENED) return;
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
let creak = 0;
// Moves the game on by hand, for tests.
function advance(seconds) {
  for (let left = seconds; left > 1e-9; left -= 1 / 60) {
    if (sim.phase === 'between') break;
    sim.step(Math.min(left, 1 / 60));
  }
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a throttled or hidden page gets few frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  clock += dt;
  if (sim.phase === 'between') hear();
  else {
    steer();
    follow(false);
    if (gap > 5) passTime(gap);
    else advance(Math.max(0, gap));
  }
  if (sim.phase !== 'between') {
    canal.calm = still.matches;
    canal.draw(sim, dt, clock);
    refreshClump();
    if (sim.strain > 0.05 && (creak -= dt) < 0) {
      creak = 0.34 - 0.2 * sim.strain;
      sound.play('creak', sim.strain);
    }
    if (sim.stuck.some(it => it.fuse > 0 && (it.fuse % 1) < dt * 1.5)) sound.play('tick');
    if ((refreshIn -= dt) <= 0) {
      refreshIn = 0.15;
      refresh();
    }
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
  play: () => sim?.phase !== 'between' && !dialogOpen(),
  left: ['wasd', 'Swing the magnet'],
  right: ['cursor', 'Move the cursor'],
  rt: ['press', 'Press what is under it'],
  a: ['Space', 'Set off the coil'],
  b: ['KeyL', 'Let go'],
  lb: ['last [data-open]', 'Tab before'],
  rb: ['next [data-open]', 'Next tab'],
  start: ['#menu', 'Menu'],
});
