// The page of Little Faith: cards, people, keys, controller, dialogs, showing what happens, saving and the loop.
slot = new SaveSlot('little-faith');
let book = new Book(slot.read() ?? {});
const sound = new Sound();
sound.on = book.sound;
sound.music = book.music;
sound.listen();
const save = () => { if (slot && !stopped) slot.write(book.save()); };
const playing = () => !!contest && !stopped && !dialogOpen();
const q = (what, from = document) => from.querySelector(what);

// ---- what is on the screen ---- `shown` is the contest as the player sees it, which runs behind what has been settled.
let contest = null, shown = null, queue = [], wait = 0, picked = -1, first = -1, said = '', told = false, chosenGod = null, chosenRank = 0;
let here = 'card0', ring = false; // where the ring of the keys is, and whether it is shown
const god = () => GODS[book.run.s.god], rival = () => RIVALS[contest.s.rival];
const side = b => (b > 0 ? 'yours' : b < 0 ? 'theirs' : 'free');

// A rival in nearly the same colour as the god wears slate instead: whose people are whose has to be plain.
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) > 105;
function setStreet() {
  const s = contest.s, seed = s.seed % 997;
  drawAgain();
  $('game').style.setProperty('--god', god().color);
  $('game').style.setProperty('--rival', apart(rival().color, god().color) ? rival().color : '#454b68');
  $('game').dataset.act = book.run.act;
  $('hills').innerHTML = HILLS(book.run.act);
  $('houses').innerHTML = s.people.map((_, i) => `<div>${houseArt(seed + i * 3)}</div>`).join('');
  $('people').innerHTML = s.people.map(p => `<div class="person" data-id="${p.id}"><span class="body">${folkArt(seed + p.id * 5)}</span></div>`).join('');
  $('spots').innerHTML = s.people.map((_, i) => `<button class="spot" data-at="spot${i}"><span class="acts"></span><span class="tokens"></span><span class="faith"><i></i><i></i><i></i></span></button>`).join('');
  q('i', $('me')).innerHTML = godArt(book.run.s.god);
  q('i', $('them')).innerHTML = godArt(s.rival);
  q('b', $('me')).title = god().name;
  write('banner', '');
}
const actSign = a => (a.do === 'sway' ? `<b class="pull">${a.n}</b>` : a.do === 'sly' ? `<b class="pull sly">${a.n}</b>` : `<b class="other">${sign(a.do)}</b>`);
const token = (name, n) => `<em>${sign(name)}${n > 1 ? `<u>${n}</u>` : ''}</em>`;
function draw() {
  if (!contest) return;
  const s = shown ?? contest.s, c = new Contest(s), g = god(), count = c.count(), theirs = c.rivals(), busy = queue.length > 0;
  setText(q('b', $('me')), String(count));
  setText(q('small', $('me')), g.name);
  setText(q('b', $('them')), String(theirs));
  setText(q('small', $('them')), rival().name);
  if (differs('day', s.day)) $('day').innerHTML = `<span>Day ${s.day} of ${DAYS}</span>${Array.from({ length: DAYS }, (_, i) => `<i class="${i < s.day - 1 ? 'past' : i === s.day - 1 ? 'now' : ''}"></i>`).join('')}`;
  if (differs('tally', `${count} ${theirs}`)) $('tally').innerHTML = Array.from({ length: SPOTS }, (_, i) => `<i class="${i < count ? 'yours' : i >= SPOTS - theirs ? 'theirs' : ''}"></i>`).join('');
  const far = Math.min(g.goal, g.far(c));
  if (differs('way', far)) { q('i', $('way')).innerHTML = sign(WAY_SIGNS[s.god]); setText(q('span', $('way')), `${far} / ${g.goal}`); $('way').setAttribute('aria-label', `${g.way}: ${far} of ${g.goal}`); $('way').classList.toggle('close', far >= g.goal - 2); }
  s.people.forEach((p, i) => {
    const el = q(`.person[data-id="${p.id}"]`), spot = q(`[data-at="spot${i}"]`);
    if (differs(`place${p.id}`, i)) el.style.left = `${(i + 0.5) * 100 / SPOTS}%`;
    if (differs(`side${p.id}`, p.b)) { el.className = `person ${side(p.b)}${Math.abs(p.b) === DEVOUT ? ' devout' : ''}`; }
    if (differs(`faith${i}`, p.b)) { const f = q('.faith', spot); f.className = `faith ${side(p.b)}`; [...f.children].forEach((x, k) => x.classList.toggle('on', k < Math.abs(p.b))); }
    const tokens = (p.c ? token('charm', p.c) : '') + (p.k ? token('stubborn', p.k) : '') + (p.d ? token('doubt', p.d) : '');
    if (differs(`tokens${i}`, tokens)) q('.tokens', spot).innerHTML = tokens;
    const acts = s.acts.filter(a => a.at === i).map(actSign).join('');
    if (differs(`acts${i}`, acts)) q('.acts', spot).innerHTML = acts;
    if (differs(`ground${i}`, `${s.doors[i]} ${s.wet[i]}`)) {
      spot.classList.toggle('door', !!s.doors[i]);
      spot.classList.toggle('wet', !!s.wet[i]);
      spot.dataset.deep = s.wet[i] || '';
    }
    spot.setAttribute('aria-label', about(s, i));
  });
  const habits = Object.entries(s.habits).map(([id, n]) => `<button data-at="habit-${id}" aria-label="${CARDS[id].name}">${cardArt(id)}${n > 1 ? `<u>${n}</u>` : ''}</button>`).join('') + s.acts.filter(a => a.at < 0).map(a => `<button data-at="act-${a.do}" class="bad" aria-label="${ACT_WORDS[a.do]}">${sign(a.do)}</button>`).join('') + s.offerings.map(id => `<button data-at="thing-${id}" class="thing" aria-label="${OFFERINGS[id].name}">${offeringArt(id)}</button>`).join('');
  if (differs('habits', habits)) $('habits').innerHTML = habits;
  const prayers = Math.max(s.prayers, PRAYERS);
  if (differs('prayers', `${s.prayers}`)) { $('prayers').innerHTML = Array.from({ length: prayers }, (_, i) => `<i class="${i < s.prayers ? 'on' : ''}">${sign('prayer')}</i>`).join(''); $('prayers').setAttribute('aria-label', plural(s.prayers, 'prayer')); }
  if (differs('deck', s.deck.length)) $('deckButton').innerHTML = `${sign('deck')}<b>${s.deck.length}</b>`;
  drawHand(s, c, busy);
  $('endDay').disabled = busy || !!s.over;
  $('endDay').classList.toggle('glow', !busy && !s.over && picked < 0 && !s.hand.some((_, h) => c.playable(h)));
  const words = said || hint(s, c);
  if (differs('words', words)) $('words').innerHTML = words;
  const d = picked >= 0 && cardOf(s.hand[picked] ?? 'sign');
  $('doIt').hidden = !(d && !d.aim);
  const can = d && d.aim ? contest.targets(picked) : [];
  for (let i = 0; i < SPOTS; i++) { const spot = q(`[data-at="spot${i}"]`); spot.classList.toggle('can', can.includes(i) && first !== i); spot.classList.toggle('first', first === i); }
  $('street').classList.toggle('aiming', can.length > 0);
}

// ---- cards ----
const keyed = text => text.replace(/\b(Sway|Charms?|Doors?|Puddles?|Crumbs?|Lose|Lost|Doubt)\b/g, '<b>$1</b>');
function cardHtml(id, cost = costOf(id)) {
  const d = cardOf(id);
  return `<span class="art">${cardArt(id)}</span><span class="cost${cost < costOf(id) ? ' less' : ''}">${cost}</span><span class="name">${nameOf(id)}</span><span class="text">${keyed(textOf(id))}</span>${d.rare ? '<span class="rare"></span>' : ''}${d.habit || d.lost ? `<span class="kind">${d.habit ? 'Habit' : 'Once'}</span>` : ''}`;
}
const cardClass = id => `card${gilded(id) ? ' gilt' : ''}`;
const cardButton = (id, props = {}) => { const b = element('button', { ...props, className: `${cardClass(id)} ${props.className ?? ''}` }); b.style.setProperty('--c', DOMAIN_COLORS[cardOf(id).of]); b.innerHTML = cardHtml(id); return b; };
function drawHand(s, c, busy) {
  const key = s.hand.map((id, h) => `${id}${c.cost(id)}${c.playable(h) ? 1 : 0}`).join() + `|${picked}|${busy}|${innerWidth}x${innerHeight}`;
  if (!differs('hand', key)) return;
  const hand = $('hand');
  while (hand.children.length > s.hand.length) hand.lastChild.remove();
  while (hand.children.length < s.hand.length) hand.append(element('button'));
  const wide = hand.clientWidth, w = parseFloat(getComputedStyle(hand).getPropertyValue('--w')) || 100, n = s.hand.length, step = n > 1 ? Math.min(w + 8, (wide - w) / (n - 1)) : 0, from = (wide - w - step * (n - 1)) / 2;
  s.hand.forEach((id, h) => {
    const b = hand.children[h];
    b.dataset.at = `card${h}`;
    b.className = `${cardClass(id)}${h === picked ? ' picked' : ''}${c.playable(h) ? '' : ' off'}${ring && here === `card${h}` ? ' at' : ''}`;
    b.style.left = `${from + step * h}px`;
    b.style.zIndex = h === picked ? 20 : h;
    b.style.setProperty('--tilt', `${(h - (n - 1) / 2) * Math.min(2, 9 / n)}deg`);
    b.style.setProperty('--c', DOMAIN_COLORS[cardOf(id).of]);
    b.setAttribute('aria-label', `${nameOf(id)}, ${plural(c.cost(id), 'prayer')}. ${textOf(id)}`);
    if (b.dataset.id !== `${id}${c.cost(id)}`) { b.dataset.id = `${id}${c.cost(id)}`; b.innerHTML = cardHtml(id, c.cost(id)); replay(b, 'fresh'); }
  });
  if (ring && here.startsWith('card') && !named(here) && !dialogOpen()) stand(nearHand());
}

// ---- words ----
const ACT_WORDS = { worm: 'This evening: an Earworm goes into your deck', gloom: 'This evening: gloom. You have a prayer less tomorrow', mix: 'This evening: everybody changes places' };
const FAITH = ['', 'believes a little', 'believes', 'is devout'];
const person = i => FOLK[(contest.s.seed % 997 + (shown ?? contest.s).people[i].id * 5) % FOLK.length];
function about(s, i) {
  const p = s.people[i], b = Math.abs(p.b), list = [`${capital(person(i))} ${b ? `${FAITH[b]} in ${p.b > 0 ? 'you' : rival().name}` : 'is undecided'}.`];
  if (p.c) list.push(`${plural(p.c, 'Charm')}.`);
  if (p.k) list.push(`Stubborn: the next ${p.k} of your sway does nothing.`);
  if (p.d) list.push(`In Doubt: your next sway counts double.`);
  if (s.doors[i]) list.push('At a Door.');
  if (s.wet[i]) list.push(`In a Puddle ${s.wet[i]} deep.`);
  for (const a of s.acts) if (a.at === i) list.push({ sway: `This evening ${rival().name} pulls ${a.n}.`, sly: `This evening ${rival().name} pulls ${a.n}, through any Charm.`, stubborn: 'This evening they get more Stubborn.', blow: 'This evening a wind takes Charms, Door and Puddle away.' }[a.do]);
  return list.join(' ');
}
function hint(s, c) {
  if (queue.length) return '';
  if (s.over) return '';
  if (picked >= 0) return cardWords(s.hand[picked]);
  const stuck = !s.hand.some((_, h) => c.playable(h)), name = rival().name;
  if (!book.taught && s.day === 1) {
    if (!s.played) return `Press a card, then somebody in the street. <b>Small Sign</b> makes an undecided person yours. ${name} begins with the ${contest.rivals()} in the other colour.`;
    if (!stuck) return `The numbers at the top show whom ${name} will pull this evening, and how hard. A <b>Lucky Charm</b> stops that.`;
  }
  if (s.day === DAYS) return `The last day. This evening the village counts: you need as many followers as ${name}.${stuck ? ' Nothing more to play.' : ''}`;
  if (stuck) return 'Nothing more to play. End the day.';
  return `<b>${name}, ${rival().of}.</b> ${rival().text}`;
}
function cardWords(id) {
  const d = cardOf(id), cost = contest.cost(id), need = cost > contest.s.prayers ? ' <em>Not enough prayers.</em>' : d.only && !contest.playable(picked) ? ' <em>Nobody it can be used on.</em>' : first >= 0 ? ' <em>And who else?</em>' : '';
  const words = Object.keys(WORDS).filter(w => w !== 'Sway' && w !== 'Crumb' && WORD_FORMS[w].test(textOf(id)));
  return `<b>${nameOf(id)}.</b> ${keyed(textOf(id))}${need}${d.habit ? ' <small>A habit stays until you leave the village.</small>' : ''}${words.map(w => ` <small><b>${w}</b> ${WORDS[w]}</small>`).join('')}`;
}

// ---- playing ----
function pick(h) {
  if (!playing()) return;
  hurry();
  if (!contest || contest.s.over) return;
  if (h === picked) { const d = cardOf(contest.s.hand[h]); if (!d.aim) return use(); picked = first = -1; } else { picked = contest.s.hand[h] ? h : -1; first = -1; sound.happen('pick'); }
  said = '';
  draw();
}
function use(i, j) {
  if (!contest.play(picked, i, j)) { sound.happen('no'); replay($('words'), 'no'); return draw(); }
  picked = first = -1;
  said = '';
  happened();
  save();
}
function pressSpot(i) {
  if (picked < 0) { said = about(contest.s, i); return draw(); }
  const d = cardOf(contest.s.hand[picked]);
  if (!d.aim) return use();
  if (!contest.playable(picked) || !contest.targets(picked).includes(i)) { sound.happen('no'); return replay($('words'), 'no'); }
  if (d.aim !== 'two') return use(i);
  if (first < 0) first = i; else if (first === i) first = -1; else return use(first, i);
  draw();
}
function endDay() {
  if (contest.s.over) return;
  picked = first = -1;
  said = '';
  contest.dusk();
  happened();
  save();
}
function press(where) {
  if (!playing() || !where) return;
  if (where.startsWith('card')) return pick(+where.slice(4));
  hurry();
  if (!contest || contest.s.over) return;
  if (where.startsWith('spot')) return pressSpot(+where.slice(4));
  if (where === 'doit') return picked >= 0 && use();
  if (where === 'end') return endDay();
  if (where === 'deck') return showDeck();
  if (where === 'menu') return openMenu();
  const [what, id] = where.split('-');
  picked = first = -1;
  said = what === 'way' ? `<b>${god().way}.</b> ${god().wayText} Then ${god().name} wins at once.` : what === 'habit' ? `<b>${CARDS[id].name}.</b> ${keyed(CARDS[id].text.replaceAll('#', contest.s.habits[id]))}` : what === 'thing' ? `<b>${OFFERINGS[id].name}.</b> ${OFFERINGS[id].text}` : `${ACT_WORDS[id]}.`;
  draw();
}
$('game').addEventListener('click', e => {
  const b = e.target.closest('[data-at]');
  if (b && !justDragged) press(b.dataset.at);
});

// A card can be dragged to where it should go.
let drag = null, justDragged = false;
const spotUnder = (x, y) => { const r = $('street').getBoundingClientRect(); return y > r.top - 20 && y < r.bottom && x >= r.left && x <= r.right ? clamp(Math.floor((x - r.left) / r.width * SPOTS), 0, SPOTS - 1) : -1; };
$('hand').addEventListener('pointerdown', e => {
  justDragged = false;
  const b = e.target.closest('[data-at]');
  if (b && playing() && e.button === 0) drag = { h: +b.dataset.at.slice(4), x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null, at: -1 };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (drag.y - e.clientY < 16) return;
    hurry();
    if (!playing() || !contest.s.hand[drag.h] || contest.s.over) return letGo();
    if (picked !== drag.h) { picked = -1; pick(drag.h); }
    drag.ghost = element('div', { className: `${cardClass(contest.s.hand[drag.h])} ghost`, innerHTML: cardHtml(contest.s.hand[drag.h]) });
    drag.ghost.style.setProperty('--c', DOMAIN_COLORS[cardOf(contest.s.hand[drag.h]).of]);
    $('hand').append(drag.ghost);
    document.body.classList.add('dragging');
  }
  const box = $('hand').getBoundingClientRect();
  drag.ghost.style.left = `${e.clientX - box.left}px`;
  drag.ghost.style.top = `${e.clientY - box.top}px`;
  drag.at = spotUnder(e.clientX, e.clientY);
  for (let i = 0; i < SPOTS; i++) q(`[data-at="spot${i}"]`).classList.toggle('over', i === drag.at && !!cardOf(contest.s.hand[drag.h]).aim);
});
function letGo() {
  drag?.ghost?.remove();
  drag = null;
  document.body.classList.remove('dragging');
  for (const el of document.querySelectorAll('.spot.over')) el.classList.remove('over');
}
addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { ghost, at: i } = drag;
  letGo();
  if (!ghost) return;
  justDragged = true;
  setTimeout(() => { justDragged = false; }, 60);
  if (!playing()) return;
  if (i >= 0) pressSpot(i);
  else { picked = first = -1; draw(); }
});
addEventListener('pointercancel', letGo);
addEventListener('blur', letGo);

// ---- showing what happened ---- Every event holds the village as it was just after it.
const PAUSE = { dusk: 0.55, pull: 0.42, dawn: 0.5, over: 0.7, blow: 0.25, swap: 0.4, sway: 0.16, play: 0.05, charm: 0.07, doubt: 0.08, door: 0.12, wet: 0.08, lose: 0.1, worm: 0.45, gloom: 0.45, stubborn: 0.15, slam: 0.15, kept: 0.15, pray: 0.1 };
function happened() {
  queue.push(...contest.events.splice(0));
  if (queue.length && !wait) next();
  draw();
}
function next() {
  const e = queue.shift();
  if (!e) return;
  shown = e.now;
  wait = PAUSE[e.type] ?? 0.02;
  show(e);
}
const pop = (text, i, className) => popUp(text, className, `${(i + 0.5) * 100 / SPOTS}%`, '52%', 14);
function show(e) {
  const spot = e.i >= 0 && e.type !== 'play' ? q(`.person[data-id="${e.now.people[e.i].id}"] .body`) : null;
  if (e.type === 'sway') { if (e.held) { pop('Stubborn', e.i, 'grey'); sound.happen('held'); } if (e.n) { pop(`+${e.n}`, e.i, 'up'); sound.happen('sway', e.n); replay(spot, 'hop'); } }
  else if (e.type === 'pull') { if (e.held) { pop('Charmed', e.i, 'grey'); sound.happen('held'); } if (e.n) { pop(`−${e.n}`, e.i, 'down'); sound.happen('pull', e.n); replay(spot, 'shake'); } }
  else if (e.type === 'dusk') { document.body.classList.add('night'); banner('Evening'); sound.happen('dusk'); }
  else if (e.type === 'dawn') { document.body.classList.remove('night'); banner(e.day === DAYS ? 'The last day' : `Day ${e.day}`); sound.happen('dawn'); }
  else if (e.type === 'over') { document.body.classList.remove('night'); banner(e.over === 'won' ? (e.how === 'way' ? god().way : 'The village is yours') : `The village is ${rival().name}'s`); sound.happen(e.over); }
  else if (e.type === 'worm') { pop('Earworm', 4, 'down'); sound.happen('doubt'); }
  else if (e.type === 'gloom') { pop('Gloom', 4, 'down'); sound.happen('gloom'); }
  else sound.happen({ play: 'card', kept: 'gift', crumb: 'card', draw: 'card', stubborn: 'held', habit: 'pray' }[e.type] ?? e.type);
}
function banner(text) { write('banner', text); replay($('banner'), 'on'); }
// Shows the rest at once, so that nobody has to wait.
function hurry() {
  if (!queue.length) return;
  for (const e of queue) if (e.type === 'dusk') document.body.classList.add('night'); else if (e.type === 'dawn' || e.type === 'over') { document.body.classList.remove('night'); banner(e.type === 'dawn' ? `Day ${e.day}` : ''); }
  queue = [];
  wait = 0;
  settled();
}
function settled() {
  shown = null;
  if (contest.s.over && !told) { told = true; setTimeout(showResult, calm.matches ? 200 : 500); }
  draw();
}

// ---- the journey ---- One dialog, #step, shows whatever comes between two villages.
function enter() {
  contest = book.run.contest;
  contest.events = [];
  queue = [];
  wait = 0;
  shown = null;
  picked = first = -1;
  said = '';
  told = false;
  document.body.classList.remove('night');
  closeAll();
  setStreet();
  draw();
  banner(contest.s.day > 1 ? `Day ${contest.s.day}` : book.run.s.road.place);
  if (contest.s.over) settled();
}
function openStep({ top = '', title, text = '', body = [], buttons = [], foot = true }) {
  $('stepTop').innerHTML = top;
  write('stepTitle', title);
  $('stepText').innerHTML = text;
  $('stepBody').className = '';
  $('stepBody').replaceChildren(...body);
  $('stepButtons').replaceChildren(...buttons.map(([words, go, main]) => element('button', { textContent: words, className: main ? 'main' : '', onclick: go })));
  q('#step .foot').hidden = !foot;
  openDialog('step');
  $('step').scrollTop = 0;
  (q('#stepBody button:not(:disabled)') ?? q('#stepButtons .main') ?? q('#stepButtons button'))?.focus();
}
const candles = (n, most) => `<span class="candles" role="img" aria-label="${plural(n, 'candle')} of ${most}">${Array.from({ length: most }, (_, i) => `<i class="${i < n ? 'on' : ''}">${sign('prayer')}</i>`).join('')}</span>`;
const progress = () => { const s = book.run.s; return `<div class="progress"><span class="map" aria-label="Village ${s.stage + 1} of ${STAGES}">${Array.from({ length: STAGES }, (_, i) => `<i class="${i < s.stage ? 'past' : i === s.stage ? 'now' : ''}${i % 3 === 2 ? ' great' : ''}"></i>`).join('')}</span>${candles(s.candles, book.run.most)}</div>`; };
function showPhase() {
  const run = book.run;
  if (!run) return showStart();
  save();
  if (run.s.phase === 'contest') return enter();
  ({ road: showRoad, draft: showDraft, gift: showGift }[run.s.phase])();
}
function showRoad() {
  const run = book.run, s = run.s, great = s.stage % 3 === 2;
  openStep({
    top: progress(),
    title: great ? 'A great god is in town' : ACTS[run.act],
    text: great ? (s.stage === STAGES - 1 ? 'The last village, and everybody has heard of this one. You have to win here.' : 'They will hardly notice you, at first.') : 'Two villages could do with a god. Where to?',
    body: s.roads.map((r, i) => {
      const d = RIVALS[r.rival], b = element('button', { className: 'road', onclick: () => { sound.happen('card'); run.go(i); showPhase(); } });
      b.style.setProperty('--c', d.color);
      b.innerHTML = `<i class="face">${godArt(r.rival)}</i><span><small>${r.place}</small><b>${d.name}</b><em>${d.of}</em><q>${d.hello}</q><span class="trick">${d.text}</span></span><span class="gift"><i>${giftArt(r.gift)}</i><span><b>${GIFTS[r.gift].name}</b> ${r.gift === 'offering' && great ? 'Choose one of three lasting things, and light a candle.' : GIFTS[r.gift].text}</span></span>`;
      return b;
    }),
  });
  $('stepBody').className = 'roads';
}
function showResult() {
  const run = book.run;
  if (!run || !contest?.s.over || $('step').open) return;
  const s = contest.s, won = s.over === 'won', name = rival().name, place = run.s.road.place, mine = contest.score(), theirs = contest.rivals(), before = Object.keys(GODS).filter(id => book.open(id));
  if (won) book.villages++;
  book.taught = true;
  const met = Object.keys(GODS).filter(id => book.open(id) && !before.includes(id)), last = run.s.candles === 1 && !won;
  const how = won ? { count: `${mine} to ${theirs}. ${mine === theirs ? 'A draw, and a draw goes to the smaller god.' : `${name} says it was the weather.`}`, all: 'Everybody in the street believes in you, and it is not even the last day.', way: `<b>${god().way}!</b> ${name} did not see that coming.` }[s.how] : s.how === 'count' ? `${mine} to ${theirs}. They are building the temple for ${name}.` : `Everybody believes in ${name} now.`;
  const text = `${how}${won ? '' : last ? ' Your last candle goes out.' : ' One of your candles goes out.'}${met.map(id => `<br><br><b>${GODS[id].name}, ${GODS[id].of},</b> has heard of you, and can be played from the title page.`).join('')}`;
  run.leave();
  const over = run.s.phase === 'end';
  if (over) book.finish(run);
  save();
  openStep({ top: `<div class="faces"><i class="${won ? '' : 'sad'}">${godArt(run.s.god)}</i><i class="${won ? 'sad' : ''}">${godArt(s.rival)}</i></div>`, title: won ? `${place} is yours` : `${place} is lost`, text, foot: false, buttons: [[over ? 'And so' : run.s.phase === 'contest' ? 'Try again' : 'Go on', () => (over ? showEnd(run) : showPhase()), true]] });
}
function showEnd(run) {
  const s = run.s, won = s.over === 'won', g = GODS[s.god], more = won && s.rank === book.ranks[s.god] - 1;
  contest = null;
  openStep({
    top: `<div class="faces"><i class="${won ? 'big' : 'big sad'}">${godArt(s.god)}</i></div>`, title: won ? `${g.name}, a god with a temple` : `Nobody remembers ${g.name}`, foot: false,
    text: won ? `Nine villages, and in all of them somebody now nods politely towards the ${({ doors: 'doorknobs', puddles: 'puddles', crumbs: 'crumbs', socks: 'sock drawer', doubts: 'other option', queues: 'end of the line' })[g.domain]}. It is a small temple, with a draught, and it is yours.${more ? `<br><br>Something harder can now be chosen for ${g.name}: <b>${RANKS[s.rank + 1].toLowerCase()}</b>.` : ''}` : `For now. ${plural(s.won, 'village')} won, and ${s.ways ? `${s.ways} of them in your own way` : 'none of them in your own way'}. Small gods are hard to get rid of.`,
    buttons: [['Title page', () => { $('step').close(); showStart(); }, true]],
  });
}
function showDraft() {
  const run = book.run, s = run.s;
  book.see(s.picks);
  save();
  openStep({ top: progress(), title: 'Somebody saw a miracle', text: 'And tells it a little differently. Add one to your deck.', body: s.picks.map((id, i) => cardButton(id, { onclick: () => { sound.happen('gift'); run.take(i); showPhase(); } })), buttons: [['None of these', () => { run.take(-1); showPhase(); }]] });
  $('stepBody').className = 'picks';
}
function showGift() {
  const run = book.run, s = run.s, take = i => () => { sound.happen('gift'); run.receive(i); showPhase(); }, leave = [['Leave it', () => { run.receive(-1); showPhase(); }]];
  if (s.gift === 'offering') {
    openStep({ top: progress(), title: 'An offering', text: 'It lasts for the whole journey.', buttons: leave, body: s.choices.map((id, i) => { const b = element('button', { className: 'offer', onclick: take(i) }); b.innerHTML = `<i>${offeringArt(id)}</i><span><b>${OFFERINGS[id].name}</b>${OFFERINGS[id].text}</span>`; return b; }) });
    $('stepBody').className = 'offers';
    return;
  }
  const title = { gild: 'Which one shall be gilded?', drop: 'Which one do you let go?', copy: 'Which one do you copy?' }[s.gift];
  const text = { gild: 'Pictured as they would be.', drop: 'A small deck comes round sooner.', copy: '' }[s.gift];
  openStep({ top: progress(), title, text, buttons: leave, body: sorted(s.deck).filter(([, i]) => run.canPick(i)).map(([id, i]) => cardButton(s.gift === 'gild' ? `${id}+` : id, { onclick: take(i) })) });
  $('stepBody').className = 'picks many';
}
const sorted = deck => deck.map((id, i) => [id, i]).sort(([a], [b]) => Object.keys(CARDS).indexOf(a.replace('+', '')) - Object.keys(CARDS).indexOf(b.replace('+', '')) || a.length - b.length);

// ---- lists of cards ----
function listCards(title, text, parts) {
  write('cardsTitle', title);
  write('cardsText', text);
  $('cardList').replaceChildren(...parts.flatMap(([name, list, hidden]) => [element('h3', {}, name), element('div', { className: 'picks many' }, ...list.map(id => { const b = hidden?.(id) ? element('div', { className: 'card unseen' }, '?') : cardButton(id); if (b.tagName === 'BUTTON') { b.tabIndex = -1; b.classList.add('still'); } return b; }))]));
  openDialog('cards');
  $('cards').scrollTop = 0;
}
const things = s => s.offerings.map(id => `${OFFERINGS[id].name}: ${OFFERINGS[id].text}`).join(' ');
function showDeck() {
  const s = book.run.s, c = contest?.s, ids = list => sorted(list).map(([id]) => id);
  if (s.phase !== 'contest' || !c) return listCards('Your deck', `${plural(s.deck.length, 'card')}. ${things(s)}`, [['', ids(s.deck)]]);
  listCards('Your deck', `When nothing is left to draw, what you have used is shuffled and comes round again. ${things(s)}`, [['Still to draw', c.deck], ['Used', c.used], ['Lost until the next village', c.lost]].filter(([, list]) => list.length).map(([name, list]) => [`${name}: ${list.length}`, ids(list)]));
}
function showAll() {
  const ids = Object.keys(CARDS).filter(id => !CARDS[id].made), known = id => CARDS[id].start || book.seen.includes(id);
  listCards('All miracles', `You have seen ${ids.filter(known).length} of ${ids.length}.`, Object.entries(DOMAINS).filter(([d]) => d !== 'rival').map(([d, name]) => [name, ids.filter(id => CARDS[id].of === d), id => !known(id)]));
}

// ---- the title page ----
let again = false; // true once the player was told that a new journey ends the old one
function showStart() {
  save();
  contest = null;
  queue = [];
  wait = 0;
  closeAll();
  const s = book.run?.s;
  $('goOn').hidden = !s;
  if (s) write('goOn', `Go on as ${GODS[s.god].name}, village ${s.stage + 1} of ${STAGES}`);
  write('chooseTitle', s ? 'Or begin again, as' : 'Who will you be?');
  chosenGod ??= s?.god ?? 'nobb';
  chosenRank = Math.min(chosenRank, book.ranks[chosenGod]);
  drawGods();
  openDialog('start');
  $('start').scrollTop = 0;
}
function drawGods() {
  again = false;
  $('gods').replaceChildren(...Object.entries(GODS).map(([id, g]) => {
    const open = book.open(id), b = element('button', { disabled: !open, onclick: () => { chosenGod = id; chosenRank = book.ranks[id]; sound.happen('pick'); drawGods(); q(`#gods [data-god="${id}"]`).focus(); } });
    b.dataset.god = id;
    b.style.setProperty('--c', g.color);
    b.setAttribute('aria-pressed', id === chosenGod);
    b.innerHTML = `<i>${godArt(id)}</i><b>${open ? g.name : '?'}</b><small>${open ? g.of : `${g.from - book.villages} more ${g.from - book.villages === 1 ? 'village' : 'villages'} to win`}</small>${book.wins[id] ? `<u>${book.wins[id]}</u>` : ''}`;
    return b;
  }));
  const g = GODS[chosenGod], most = book.ranks[chosenGod], box = $('chosen');
  box.innerHTML = `<p><b>${g.name}, ${g.of}.</b> ${g.about}</p><p><b>${g.way}:</b> ${g.wayText} Then ${g.name} wins at once.</p>`;
  if (most) {
    const row = element('div', { className: 'row ranks' });
    for (let r = 0; r <= most; r++) { const b = element('button', { textContent: r, onclick: () => { chosenRank = r; drawGods(); q(`#chosen .ranks button:nth-child(${r + 1})`).focus(); } }); b.setAttribute('aria-pressed', r === chosenRank); b.setAttribute('aria-label', `Doubts: ${r}`); row.append(b); }
    box.append(row, element('p', { className: 'small' }, chosenRank ? RANKS.slice(1, chosenRank + 1).map(t => `${t}.`).join(' ') : `${RANKS[0]}. The numbers add troubles, one by one.`));
  }
  box.append(element('button', { id: 'begin', className: book.run ? '' : 'main', textContent: `Begin as ${g.name}`, onclick: begin }));
}
function begin() {
  if (book.run && !again) { again = true; write('begin', 'This ends the journey you are on. Press again to begin'); return; }
  again = false;
  if (book.run) book.runs++;
  book.run = Run.start(chosenGod, chosenRank, Math.floor(Math.random() * 4294967296));
  book.see(book.run.s.deck);
  $('start').close();
  showPhase();
}
$('goOn').onclick = () => { again = false; $('start').close(); showPhase(); };

// ---- menu ----
function openMenu() {
  letGo();
  $('sure').hidden = $('sureUp').hidden = true;
  $('giveUp').hidden = !book.run || $('start').open;
  $('toStart').hidden = $('start').open;
  tellChoice();
  openDialog('menu');
  $('menu').scrollTop = 0;
}
const tellChoice = () => { write('soundButton', sound.on ? 'Sound is on' : 'Sound is off'); write('musicButton', sound.music ? 'Music is on' : 'Music is off'); };
$('soundButton').onclick = () => { sound.setOn(book.sound = !sound.on); save(); tellChoice(); };
$('musicButton').onclick = () => { book.music = sound.music = !sound.music; save(); tellChoice(); };
$('startMenu').onclick = $('stepMenu').onclick = openMenu;
$('allCards').onclick = showAll;
$('stepDeck').onclick = showDeck;
$('toStart').onclick = showStart;
$('giveUp').onclick = () => { $('sureUp').hidden = false; $('sureUp').scrollIntoView({ block: 'nearest' }); $('noUp').focus(); };
$('noUp').onclick = () => { $('sureUp').hidden = true; };
$('yesUp').onclick = () => { const run = book.run; run.s.over = 'lost'; run.s.phase = 'end'; book.finish(run); save(); closeAll(); showEnd(run); };
$('glossary').innerHTML = Object.entries(WORDS).map(([w, text]) => `<dt>${w}</dt><dd>${text}</dd>`).join('') + '<dt>Once, Habit</dt><dd>A card marked Once is Lost when played. A Habit stays in force until you leave the village.</dd><dt>Stubborn</dt><dd>is the rival\'s Charm: each one stops 1 of your sway.</dd>';
guardSave(save, { hide: letGo, stop: () => { contest = null; } });
keepOpen('start', 'step', 'elsewhere');
closeButtons();
askFirst(() => { const on = [book.sound, book.music]; book = new Book(); [book.sound, book.music] = on; chosenGod = null; chosenRank = 0; save(); showStart(); });

// ---- keys ---- Everything in the game is a button with a name in `data-at`. The arrows move a ring from one to the next.
// The ring does not rest on the focus alone: a controller's keys take that away (see shared/pad.js).
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const named = where => q(`#game [data-at="${where}"]`);
function stand(el) {
  q('#game .at')?.classList.remove('at');
  ring = !!el;
  if (!el) return;
  here = el.dataset.at;
  el.classList.add('at');
  el.focus({ preventScroll: true });
}
const nearHand = () => named('card0') ?? $('endDay');
addEventListener('pointerdown', e => {
  if (!e.isTrusted) return;
  stand(null);
  here = e.target.closest?.('#game [data-at]')?.dataset.at ?? here;
}, true);
function go([x, y]) {
  const box = [...document.querySelectorAll('dialog[open]')].at(-1), ok = el => el.offsetParent && !el.disabled;
  if (box) {
    const list = [...box.querySelectorAll('button:not(.still), a[href]')].filter(ok), from = document.activeElement;
    if (!list.includes(from)) { list[0]?.focus(); return true; }
    const rest = list.filter(el => el !== from), i = padNext(from.getBoundingClientRect(), rest.map(el => el.getBoundingClientRect()), x, y);
    rest[i]?.focus();
    return i >= 0;
  }
  const from = named(here);
  if (!ring || !from) { stand(from && ok(from) ? from : nearHand()); return true; }
  // Cards lie over each other, so along the hand it goes by number.
  if (x && here.startsWith('card')) { const next = named(`card${+here.slice(4) + x}`); if (next) stand(next); return true; }
  const rest = [...document.querySelectorAll('#game [data-at]')].filter(el => el !== from && ok(el)), i = padNext(from.getBoundingClientRect(), rest.map(el => el.getBoundingClientRect()), x, y);
  if (i >= 0) stand(rest[i]);
  return true;
}
// After a key has chosen a card the ring goes to the people, and after playing it back to the hand.
function aim() {
  if (picked < 0) return stand(nearHand());
  const can = cardOf(contest.s.hand[picked]).aim ? contest.targets(picked) : [];
  if ($('doIt').hidden === false) stand($('doIt')); else if (can.length) stand(named(`spot${can[Math.floor(can.length / 2)]}`));
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (ARROWS[e.code]) { if ((dialogOpen() || playing()) && go(ARROWS[e.code])) e.preventDefault(); return; }
  if (!playing()) return;
  const digit = e.code.match(/^(?:Digit|Numpad)(\d)$/);
  if (digit) { pick((+digit[1] + 9) % 10); aim(); }
  else if (['Enter', 'NumpadEnter', 'Space'].includes(e.code)) {
    // Reached with Tab, a button works as any other.
    const focus = document.activeElement?.closest?.('#game [data-at]');
    if (!ring && focus?.matches(':focus-visible')) stand(focus);
    if (!ring || !named(here)) go([0, 0]);
    else if (!e.repeat) {
      const was = here, had = picked;
      press(here);
      if (playing() && (was.startsWith('card') || was === 'doit' || (was.startsWith('spot') && had >= 0 && picked < 0))) aim();
      else if (playing()) stand(named(here) ?? nearHand());
    }
  } else if (e.code === 'KeyE') { if (!e.repeat) press('end'); }
  else if (e.code === 'KeyV') press('deck');
  else if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyB') {
    if (picked >= 0) { const h = picked; picked = first = -1; said = ''; draw(); stand(named(`card${h}`)); } else if (e.code !== 'KeyB') openMenu();
  } else return;
  e.preventDefault();
});
// Firefox presses a button with Space only when the key comes up.
addEventListener('keyup', e => { if (e.code === 'Space' && playing()) e.preventDefault(); });
addEventListener('resize', draw);

// ---- the loop ----
function tick(dt) {
  if (contest && !dialogOpen() && (queue.length || shown)) {
    wait -= dt;
    while (wait <= 0 && queue.length) next();
    if (wait <= 0 && !queue.length) { wait = 0; settled(); } else draw();
  }
  sound.play(book.run?.act ?? 0, !stopped && !document.hidden);
}
$('startArt').innerHTML = ['mumm', 'nobb', 'plish'].map(godArt).join('');
showStart();
runLoop(tick);

// ---- controller ----
usePad({
  play: playing,
  left: ['arrows', 'Go from card to person'],
  right: null,
  a: ['Enter', 'Choose, play'],
  b: ['KeyB', 'Put the card back'],
  x: ['KeyV', 'Your deck'],
  y: ['KeyE', 'End the day'],
  start: ['#menuButton', 'Menu'],
});
