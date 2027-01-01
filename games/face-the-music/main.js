// The page: the street, the panel, skills, dialogs, input, saving and the loop.

const slot = new SaveSlot('face-the-music');
const sound = new Sounds();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TAB = Math.random().toString(36).slice(2);

const stored = slot.read();
const usable = stored?.version === VERSION;
if (stored && !usable) slot.keepDamaged(stored);
let sim = new Sim(usable ? stored : null);
const page = { sound: true, music: true, plain: false, mode: 1, tips: {} };
if (usable && stored.page && typeof stored.page === 'object') {
  page.sound = stored.page.sound !== false;
  page.music = stored.page.music !== false;
  page.plain = stored.page.plain === true;
  if ([1, 10, 'star', 'max'].includes(stored.page.mode)) page.mode = stored.page.mode;
  for (const k of ['beat', 'hire', 'front', 'skill', 'sore']) if (stored.page.tips?.[k] === true) page.tips[k] = true;
}
sound.on = page.sound;
sound.music = page.music;
sound.listen();

let tab = 'band';
let stopped = false; // Another tab has the game.
let holding = false;
let holdIn = 0;
let saveIn = 0;
let panelIn = 0;
let wall = Date.now();
let good = 0; // Presses on the beat, for the first hint.
let drums = 0;
let queue = [];
let drawn = {};

const fmt = n => bigNumber(n, page.plain);
const changed = (key, value) => drawn[key] !== value && ((drawn[key] = value), true);
const animate = (el, frames, options) => !calm.matches && el?.animate(frames, options);
const button = (props, ...inside) => element('button', props, ...inside);
const svg = (html, className = '') => {
  const el = element('span', { className });
  el.innerHTML = html;
  return el;
};

// ---------------------------------------------------------------- saving

function store() {
  if (stopped) return;
  sim.mark(Date.now());
  slot.write({ ...sim.save(), page, tab: TAB });
}
window.addEventListener('storage', e => {
  if (e.key !== slot.key || stopped || !e.newValue) return;
  let other = null;
  try { other = JSON.parse(e.newValue).tab; } catch { return; }
  if (!other || other === TAB) return;
  stopped = true;
  holding = false;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  $('elsewhere').showModal();
});
$('elsewhere').addEventListener('cancel', e => e.preventDefault());
$('here').onclick = () => location.reload();

function comeBack() {
  if (stopped) return;
  wall = Date.now();
  const got = sim.returned(wall);
  if (!got) return;
  const hours = Math.floor(got.time / 3600);
  const minutes = Math.floor(got.time / 60) % 60;
  queue.push(() => note({ art: musician('wim'), title: 'They kept playing', text: `The band earned ${fmt(got.coins)} coins in ${[hours && plural(hours, 'hour'), minutes && plural(minutes, 'minute')].filter(Boolean).join(' and ')} without you. The skills are ready too.`, go: 'Pick up the drum' }));
  store();
}

// ---------------------------------------------------------------- dialogs

function note({ art, title, text, go = 'Play on' }) {
  $('noteArt').innerHTML = art;
  write('noteTitle', title);
  write('noteText', text);
  write('noteGo', go);
  $('note').showModal();
}
document.querySelectorAll('dialog .close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

function showMenu() {
  if (dialogOpen()) return;
  write('soundOn', page.sound ? 'Sound is on' : 'Sound is off');
  write('musicOn', page.music ? 'The band is heard' : 'The band is silent');
  write('numbers', `Big numbers: ${bigNumber(1.23e15, page.plain)}`);
  const hours = Math.floor(sim.played / 3600);
  write('stats', `${plural(hours, 'hour')} and ${plural(Math.floor(sim.played / 60) % 60, 'minute')} played. ${fmt(sim.downs)} monsters sent home. Furthest: street ${sim.bestEver}. ${plural(sim.tours, 'farewell')}, ${fmt(sim.rosesEver)} roses.`);
  $('sure').hidden = true;
  $('menu').showModal();
}
$('menuButton').onclick = showMenu;
$('soundOn').onclick = () => {
  page.sound = !page.sound;
  sound.setOn(page.sound);
  write('soundOn', page.sound ? 'Sound is on' : 'Sound is off');
  store();
};
$('musicOn').onclick = () => {
  page.music = sound.music = !page.music;
  write('musicOn', page.music ? 'The band is heard' : 'The band is silent');
  store();
};
$('numbers').onclick = () => {
  page.plain = !page.plain;
  drawn = {};
  write('numbers', `Big numbers: ${bigNumber(1.23e15, page.plain)}`);
  store();
};
$('reset').onclick = () => { $('sure').hidden = false; $('no').focus(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => {
  sim = new Sim();
  page.tips = {};
  good = drums = 0;
  queue = [];
  redraw();
  store();
  $('menu').close();
  $('start').showModal();
};

function showFarewell() {
  const roses = sim.rosesNow;
  if (!roses || dialogOpen()) return;
  write('farewellText', `Every band says goodbye, and every band comes back. The crowd throws ${plural(roses, 'rose')}. Each makes the band ${FAME * 100}% louder for good, and buys rumours. You start again in street 1 with a drum and Pip. Coins, levels, lessons and styles are gone. Skills, roses and rumours stay.`);
  $('fames').replaceChildren(...FAMES.map(f => {
    const b = button({ className: 'fame' }, element('b', {}, f.name), element('span', {}, f.text), element('em', {}, sim.fame === f.id ? 'Known for this now' : 'Say farewell'));
    b.onclick = () => {
      if (!sim.farewell(f.id)) return;
      $('farewell').close();
      redraw();
      showTab('tour');
      store();
    };
    return b;
  }));
  $('farewell').showModal();
}

// ---------------------------------------------------------------- the panel

function showTab(name) {
  tab = name;
  for (const b of $('tabs').children) b.ariaPressed = b.dataset.tab === name;
  for (const s of ['band', 'row', 'tour']) $(s).hidden = s !== name;
  $('panel').scrollTop = 0;
  if (name === 'row') page.tips.front = true;
  showPanel();
}
for (const b of $('tabs').children) b.onclick = () => showTab(b.dataset.tab);

const MODES = [[1, '×1'], [10, '×10'], ['star', 'To ×3 loud'], ['max', 'Most']];
const modes = MODES.map(([mode, text]) => {
  const b = button({}, text);
  b.onclick = () => setMode(mode);
  $('modes').append(b);
  return b;
});
function setMode(mode) {
  page.mode = mode;
  MODES.forEach(([m], i) => { modes[i].ariaPressed = m === mode; });
  showPanel();
}

function act(done, name) {
  if (done && name) sound.play(name);
  if (done) hear();
  showPanel();
}
const rows = Object.fromEntries(PLAYERS.map(p => {
  const row = element('article', { className: `player ${p.section}` });
  const pic = svg(musician(p.id), 'pic');
  const level = element('span', { className: 'level' });
  const info = element('p', { className: 'info' });
  const stars = element('i', { className: 'stars' });
  const buy = button({ className: 'main buy' });
  buy.onclick = () => act(sim.buy(p.id, page.mode));
  const lesson = button({ className: 'lesson' });
  lesson.onclick = () => act(sim.learn(p.id), 'learn');
  const styles = element('div', { className: 'styles' }, element('p', {}, `${p.name === 'You' ? 'You have' : `${p.name} has`} to pick a style for this tour:`));
  for (const [id, name, text] of [['solo', 'Show-off', p.id === 'you' ? 'Your drum gets three times as loud.' : `${p.name} plays three times as loud.`], ['team', 'Team player', SECTIONS[p.section].team]]) {
    const b = button({}, element('b', {}, name), element('span', {}, text));
    b.onclick = () => act(sim.setStyle(p.id, id), 'learn');
    styles.append(b);
  }
  const name = element('h3', {}, svg(mark(p.section)), p.name, element('small', {}, p.plays), level);
  row.append(pic, element('div', {}, name, info, stars), buy, lesson, styles);
  $('players').append(row);
  return [p.id, { row, level, info, stars, buy, lesson, styles }];
}));

function showPanel() {
  const rowFree = !sim.monster.boss && sim.front.length < sim.places && PLAYERS.some(p => p.id !== 'you' && sim.levels[p.id] && !sim.has(p.id));
  const canSpread = RUMOURS.some(r => sim.rumourPrice(r.id) !== null && sim.rumourPrice(r.id) <= sim.roses);
  if (changed('badges', [rowFree, canSpread].join())) {
    $('tabs').children[1].classList.toggle('badge', rowFree);
    $('tabs').children[2].classList.toggle('badge', canSpread);
  }
  if (tab === 'band') showBand();
  else if (tab === 'row') showRow();
  else showTour();
}
function showBand() {
  let strangers = 0;
  for (const p of PLAYERS) {
    const r = rows[p.id];
    const n = sim.levels[p.id];
    const known = n > 0 || p.id === 'you' || strangers++ < 2;
    if (r.row.hidden === known) r.row.hidden = !known;
    if (!known) continue;
    const many = sim.amount(p.id, page.mode);
    const price = priceOf(p.id, n, many);
    const poor = price > sim.coins;
    const i = sim.lessons[p.id];
    const lesson = sim.lessonReady(p.id);
    const cost = lesson ? lessonPrice(p.id, i) : 0;
    if (!changed(`p ${p.id}`, [n, many, poor, i, lesson, cost <= sim.coins, sim.style[p.id], sim.has(p.id), sim.rosesEver, page.plain].join())) continue;
    r.row.classList.toggle('new', !n && p.id !== 'you');
    r.row.classList.toggle('front', sim.has(p.id));
    r.level.textContent = n ? `Level ${n}` : '';
    const loud = sim.voice(p.id);
    // What comes next.
    const ahead = [];
    if (p.teaches && !sim.known[p.teaches]) ahead.push([25, SKILL[p.teaches].name]);
    if (LESSON_AT[i]) ahead.push([LESSON_AT[i], 'a lesson']);
    if (!sim.style[p.id]) ahead.push([50, 'a style']);
    const next = ahead.filter(([l]) => l > n).sort((a, b) => a[0] - b[0])[0];
    const style = { solo: ' Show-off.', team: ' Team player.' }[sim.style[p.id]] ?? '';
    r.info.textContent = !n && p.id !== 'you' ? `${fmt(p.loud)} a second at first.${p.teaches && !sim.known[p.teaches] ? ` Level 25: ${SKILL[p.teaches].name}.` : ''}`
      : `${fmt(p.id === 'you' ? sim.thump : loud * (1 + FAME * sim.rosesEver))} ${p.id === 'you' ? 'a press' : 'a second'}.${style}${next ? ` Level ${next[0]}: ${next[1]}.` : ''}`;
    r.stars.style.setProperty('--share', (n % 25) / 25);
    r.stars.title = `${25 - (n % 25)} levels to three times as loud`;
    r.buy.replaceChildren(element('b', {}, n || p.id === 'you' ? `+${many}` : 'Hire'), element('span', {}, fmt(price)));
    r.buy.ariaLabel = `${n || p.id === 'you' ? `${plural(many, 'level')} for` : 'Hire'} ${p.name}, ${fmt(price)} coins`;
    r.buy.setAttribute('aria-disabled', poor);
    r.lesson.hidden = !lesson;
    if (lesson) {
      r.lesson.replaceChildren(element('span', {}, `Lesson: ${p.lessons[i]}`), element('b', {}, `×${[2, 2, 3][i]} loud for ${fmt(cost)}`));
      r.lesson.setAttribute('aria-disabled', cost > sim.coins);
    }
    r.styles.hidden = !sim.styleReady(p.id);
  }
}
function showRow() {
  const busy = sim.monster.boss && sim.gap <= 0;
  if (!changed('row', [busy, sim.front, sim.places, soreAt(sim.street), PLAYERS.map(p => sim.levels[p.id] > 0)].join())) return;
  const kept = document.activeElement?.dataset?.front;
  const places = element('div', { className: 'places' }, ...Array.from({ length: sim.places }, (_, i) => {
    const id = sim.front[i];
    if (!id) return element('div', { className: 'place' }, 'Free place');
    const b = button({ className: `place ${PLAYER[id].section}` }, svg(musician(id)), PLAYER[id].name);
    b.ariaLabel = `Take ${PLAYER[id].name} out of the front row`;
    b.setAttribute('aria-disabled', busy);
    b.onclick = () => act(sim.toggleFront(id), 'buy');
    return b;
  }));
  const people = PLAYERS.filter(p => p.id !== 'you' && sim.levels[p.id]).map(p => {
    const on = sim.has(p.id);
    const full = sim.front.length >= sim.places;
    const b = button({ className: on ? '' : 'main' }, on ? 'Step back' : full ? 'Full' : 'To the front');
    b.dataset.front = p.id;
    b.ariaLabel = `${p.name}: ${b.textContent}`;
    b.setAttribute('aria-disabled', busy || (!on && full));
    b.onclick = () => act(sim.toggleFront(p.id), 'buy');
    return element('article', { className: `player ${p.section}${on ? ' front' : ''}` }, svg(musician(p.id), 'pic'), element('div', {}, element('h3', {}, svg(mark(p.section)), p.name, element('small', {}, p.plays)), element('p', { className: 'info' }, p.front)), b);
  });
  const duets = DUETS.map(d => {
    const here = d.pair.every(id => sim.levels[id]);
    return element('li', { className: sim.duet(d.id) ? 'on' : here ? '' : 'off' }, element('b', {}, `${d.pair.map(id => PLAYER[id].name).join(' and ')}: ${here ? d.name : '?'}`), element('span', {}, here ? d.text : 'Hire them both to find out.'));
  });
  $('row').replaceChildren(
    element('p', { className: 'lead' }, busy ? 'The band cannot change places while a boss listens.' : `Three times as loud in front, and everybody does something of their own there. The sore spot here is ${SECTIONS[soreAt(sim.street)].name.toLowerCase()}.`),
    places, ...(people.length ? people : [element('p', { className: 'lead' }, 'Hire somebody first.')]), element('h2', {}, 'Duets'), element('ul', { className: 'duets' }, ...duets));
  if (kept) $('row').querySelector(`[data-front="${kept}"]`)?.focus();
}
function showTour() {
  const prices = RUMOURS.map(r => sim.rumourPrice(r.id));
  if (!changed('tour', [sim.best, sim.roses, sim.fame, prices, sim.canForget].join())) return;
  const kept = document.activeElement?.dataset?.rumour;
  const roses = sim.rosesNow;
  const go = button({ className: 'main' }, 'Say farewell');
  go.setAttribute('aria-disabled', !roses);
  go.onclick = showFarewell;
  const card = element('article', { className: 'farewell' }, element('h2', {}, 'The farewell tour'),
    element('p', {}, roses ? `Say farewell now for ${plural(roses, 'rose')}. Street ${sim.best + 5} would make it ${fmt(rosesAt(sim.best + 5))}.` : `From street ${FAREWELL} the band can say farewell: start again, for roses that make every next tour go further.`),
    ...(sim.fame ? [element('p', {}, element('b', {}, `Known as ${FAMES.find(f => f.id === sim.fame).name.toLowerCase()}. `), FAMES.find(f => f.id === sim.fame).text)] : []), go);
  const parts = [card];
  if (sim.tours) {
    parts.push(element('p', { className: 'lead roses' }, element('b', {}, `${plural(sim.roses, 'rose')} to spend`), ` ${fmt(sim.rosesEver)} thrown so far: ${fmt(FAME * 100 * sim.rosesEver)}% louder.`));
    if (sim.canForget) {
      const forget = button({}, 'Take all roses back');
      forget.onclick = () => { act(sim.forget(), 'buy'); store(); };
      parts.push(element('p', { className: 'lead' }, 'Until street 6 you can take your roses back and start other rumours. ', forget));
    }
    for (const kind in RUMOUR_KINDS) {
      parts.push(element('h2', {}, RUMOUR_KINDS[kind]));
      for (const r of RUMOURS.filter(x => x.kind === kind)) {
        const price = sim.rumourPrice(r.id);
        const b = button({ className: 'main buy' }, ...(price === null ? ['All of it'] : [element('b', {}, 'Spread'), element('span', {}, plural(price, 'rose'))]));
        b.dataset.rumour = r.id;
        b.ariaLabel = `${r.name}: ${price === null ? 'complete' : `spread for ${plural(price, 'rose')}`}`;
        b.setAttribute('aria-disabled', price === null || price > sim.roses);
        b.onclick = () => { act(sim.spread(r.id), 'learn'); store(); };
        const level = sim.rumours[r.id];
        parts.push(element('article', { className: `rumour${level ? ' front' : ''}` }, element('div', {}, element('h3', {}, `“${r.name}”`), element('p', { className: 'info' }, r.text, level && r.max > 1 ? ` Level ${level}.` : '')), b));
      }
    }
  } else parts.push(element('p', { className: 'lead' }, 'People start telling rumours about a band once it has left. Roses buy them.'));
  $('tour').replaceChildren(...parts);
  if (kept) $('tour').querySelector(`[data-rumour="${kept}"]`)?.focus();
}

// ---------------------------------------------------------------- skills

const SKILL_ART = {
  roll: '<path d="M4 4l9 9M20 4l-9 9" stroke-width="3"/><ellipse cx="12" cy="17" rx="9" ry="4" fill="currentColor"/>',
  spot: '<path d="M8 2h8l5 17H3z" fill="currentColor" stroke="none"/><ellipse cx="12" cy="20" rx="9" ry="2.500" fill="currentColor" stroke="none"/>',
  hat: '<path d="M5 9h14l-2 11H7z" fill="currentColor"/><path d="M2 9h20" stroke-width="3"/><circle cx="12" cy="4" r="2" fill="currentColor"/>',
  stop: '<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill="currentColor"/><path d="M8 12h8" stroke="var(--key)" stroke-width="3.500"/>',
  swell: '<path d="M22 4L2 12l20 8" stroke-width="3" fill="none"/>',
  encore: '<path d="M19 12a7 7 0 1 1-3-6" stroke-width="3" fill="none"/><path d="M13 2l6 4-5 5z" fill="currentColor"/>',
};
const keys = Object.fromEntries(SKILLS.map((s, i) => {
  const time = element('span', { className: 'time' });
  const b = button({ className: 'skill' }, svg(`<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${SKILL_ART[s.id]}</svg>`), element('small', {}, s.name), time, element('kbd', { className: 'keys' }, i + 1));
  b.title = `${s.name}: ${s.text}`;
  b.onclick = () => useSkill(s.id);
  $('skills').append(b);
  return [s.id, { b, time }];
}));
function useSkill(id) {
  if (dialogOpen()) return;
  if (!sim.known[id]) {
    const from = PLAYERS.find(p => p.teaches === id);
    toast(`${SKILL[id].name}: ${SKILL[id].text} ${from.id === 'you' ? 'You learn it' : `${from.name} teaches it`} at level 25.`);
  } else if (id === 'encore' && !sim.lastSkill) toast('Encore repeats the last skill you used. Use another one first.');
  else sim.use(id);
  hear();
  showSkills();
}
function showSkills() {
  for (const s of SKILLS) {
    const { b, time } = keys[s.id];
    const on = sim.on[s.id] > 0;
    const wait = sim.wait[s.id] / sim.recharge;
    const text = !sim.known[s.id] ? '' : on ? Math.ceil(sim.on[s.id]) : wait > 0 ? Math.ceil(wait) : '';
    const share = on ? sim.on[s.id] / (s.last * sim.longer) : sim.wait[s.id] / sim.waitFor(s.id);
    if (changed(`skill ${s.id}`, [text, on, sim.known[s.id]].join())) {
      time.textContent = text;
      b.className = `skill${!sim.known[s.id] ? ' locked' : on ? ' on' : wait > 0 ? ' wait' : ' ready'}`;
      b.ariaLabel = `${s.name}. ${s.text} ${!sim.known[s.id] ? 'Not learned yet' : on ? 'Working' : wait > 0 ? `Ready in ${text} seconds` : 'Ready'}`;
      b.style.setProperty('--share', share);
    }
  }
}

// ---------------------------------------------------------------- the street

const flying = [];
function fly(text, className, from = $('target')) {
  if (calm.matches && className !== 'coins') return;
  if (flying.length > 14) flying.shift().remove();
  const home = $('stage').getBoundingClientRect();
  const box = from.getBoundingClientRect();
  const el = element('b', { className }, text);
  const x = box.left - home.left + box.width * (0.25 + Math.random() * 0.5);
  const y = box.top - home.top + box.height * (className === 'coins' ? 0.7 : 0.35);
  $('fly').append(el);
  flying.push(el);
  el.animate([{ transform: `translate(${x}px, ${y}px) translateX(-50%) scale(.7)` }, { transform: `translate(${x}px, ${y - 34}px) translateX(-50%) scale(1.1)`, offset: 0.25 }, { transform: `translate(${x}px, ${y - 90}px) translateX(-50%)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => {
    el.remove();
    const i = flying.indexOf(el);
    if (i >= 0) flying.splice(i, 1);
  };
}
function notes(many) {
  if (calm.matches) return;
  const home = $('stage').getBoundingClientRect();
  const goal = $('target').getBoundingClientRect();
  const from = [...$('frontRow').children, ...$('back').children];
  for (let i = 0; i < many && from.length; i++) {
    if ($('fly').children.length > 26) return;
    const who = from[Math.floor(Math.random() * from.length)];
    if (PLAYER[who.dataset.id].section === sim.monster.hushed) continue;
    const box = who.getBoundingClientRect();
    const el = element('i', { className: PLAYER[who.dataset.id].section }, '♪♫♬'[Math.floor(Math.random() * 3)]);
    const x = box.left - home.left + box.width / 2;
    const y = box.top - home.top + box.height * 0.3;
    const tx = goal.left - home.left + goal.width / 2;
    const ty = goal.top - home.top + goal.height / 2;
    $('fly').append(el);
    el.animate([{ transform: `translate(${x}px, ${y}px) scale(.6)` }, { transform: `translate(${(x + tx) / 2}px, ${Math.min(y, ty) - 40 - Math.random() * 40}px) scale(1.2)`, offset: 0.5 }, { transform: `translate(${tx}px, ${ty}px) scale(.7)`, opacity: 0.4 }], { duration: 620 }).onfinish = () => el.remove();
  }
}
function shout(text, className = '') {
  $('shout').textContent = text;
  $('shout').className = '';
  void $('shout').offsetWidth;
  $('shout').className = `go ${className}`;
}
function toast(text) {
  if ([...$('toasts').children].some(li => li.textContent === text)) return;
  const li = element('li', {}, text);
  $('toasts').prepend(li);
  while ($('toasts').children.length > 2) $('toasts').lastChild.remove();
  setTimeout(() => li.remove(), 2500 + text.length * 55);
}
const hop = (el, height = 7) => animate(el, [{ transform: 'none' }, { transform: `translateY(-${height}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });

const HEARD = {
  beat({ half }) {
    sound.half(half, sim);
    if (half % 2) return;
    const halt = sim.on.stop > 4 * sim.longer;
    if (halt) return;
    const crew = [...$('frontRow').children, ...$('back').children];
    crew.forEach((el, i) => { if ((half / 2 + i) % 2 === 0 && el.dataset.id !== 'you') hop(el.firstChild); });
    if (sim.gap <= 0) notes(Math.min(4, crew.length - 1));
  },
  hit({ amount, onBeat, byHand }) {
    sound.play(onBeat ? 'thump' : 'tap');
    if (byHand || Math.random() < 0.4) fly(fmt(amount), onBeat ? 'big' : 'small');
    animate($('frontRow').querySelector('[data-id="you"] .arm'), [{ transform: 'none' }, { transform: 'rotate(16deg)', offset: 0.3 }, { transform: 'none' }], { duration: 160 });
    animate($('monster').firstChild, [{ transform: 'none' }, { transform: `scale(${onBeat ? '1.12, .86' : '1.04, .95'})`, offset: 0.35 }, { transform: 'none' }], { duration: 190 });
  },
  gong({ amount }) {
    sound.play('gong');
    fly(fmt(amount), 'big gong');
    animate($('stage'), [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 220 });
  },
  down({ coins, golden }) {
    sound.play(golden ? 'gold' : 'down');
    fly(`+${fmt(coins)}`, 'coins');
    const gone = $('monster').firstChild;
    if (gone && !calm.matches) gone.animate([{ transform: 'none' }, { transform: 'translate(50%, -45%) rotate(50deg) scale(.5)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
    else if (gone) gone.style.opacity = 0;
    if (golden) shout('Holiday money!', 'good');
  },
  spawn() { showMonster(); },
  street() { drawn.street = null; },
  won({ street, kind, first }) {
    sound.play('won');
    shout(`${kind.name} gives up!`, 'good');
    if (first && street < END_STREET) toast(`${PLACES[placeOf(street + 1) % PLACES.length]} is next. Its monsters have another sore spot: ${SECTIONS[soreAt(street + 1)].name.toLowerCase()}.`);
    store();
  },
  lost({ kind, left }) {
    sound.play('lost');
    shout('The song is over', 'bad');
    const tip = kind.id === 'lugs' ? 'Save your skills for when he lets go of his ears.' : kind.id === 'cushion' ? 'Let the band do the work: more brass and louder levels.' : kind.id === 'librarian' ? 'Level up more than one section.' : `The sore spot here is ${SECTIONS[soreAt(sim.street)].name.toLowerCase()}: put them in front.`;
    toast(`${kind.name} had ${Math.max(1, Math.round(left * 100))}% left. ${sim.climb ? `The band tries again after ${plural(RETRY, 'monster')}. ` : ''}${tip}`);
  },
  ears({ state }) {
    $('monster').dataset.ears = state;
    if (state === 'open') shout('Now!', 'good');
    if (state === 'covered') sound.play('shush');
  },
  shush({ section }) {
    sound.play('shush');
    shout(`Shh, ${SECTIONS[section].name.toLowerCase()}!`);
    drawn.crew = null;
  },
  skill({ id, does }) {
    sound.play('skill');
    shout(id === 'encore' ? `Encore: ${SKILL[does].name}!` : `${SKILL[id].name}!`, 'good');
    page.tips.skill = true;
  },
  learn({ id, from }) {
    const s = SKILL[id];
    queue.push(() => {
      sound.play('learn');
      note({ art: musician(from), title: `New skill: ${s.name}`, text: `${s.text} ${id === 'encore' ? '' : `It lasts ${s.last} seconds and `}${id === 'encore' ? 'It ' : ''}can be used again after ${s.wait}. You keep it for good, farewells included.`, go: 'Good' });
    });
  },
  bought({ star, joined }) {
    sound.play(star || joined ? 'star' : 'buy');
    if (joined) page.tips.hire = true;
  },
  lesson() {},
  tour({ roses }) {
    sound.play('tour');
    shout('And they are back!', 'good');
    toast(`${plural(roses, 'rose')}. Spend them on rumours, then pick up the drum.`);
  },
  end() {
    queue.push(() => {
      sound.play('tour');
      note({ art: `<div class="parade">${PLAYERS.map(p => musician(p.id)).join('')}</div>`, title: 'The Hush has left town', text: `It put its hands over its ears, said something nobody heard, and went. You did it in ${(sim.played / 3600).toFixed(1)} hours, with ${plural(sim.tours, 'farewell')}. The world is loud again, and there are ${LAST_STREET - END_STREET} more streets if the band cares to go on.`, go: 'One more song' });
    });
    store();
  },
};
function hear() {
  for (const e of sim.events.splice(0)) HEARD[e.type]?.(e);
}

function showMonster() {
  const m = sim.monster;
  $('monster').innerHTML = beast(m.kind.id);
  $('monster').dataset.ears = 'plain';
  $('target').className = m.boss ? 'boss' : m.golden ? 'golden' : '';
  animate($('monster').firstChild, [{ transform: 'translateX(60%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  if (m.boss) {
    sound.play('boss');
    shout(m.kind.name);
  }
  write('foeName', m.kind.name);
  write('trait', m.boss ? m.kind.text : '');
  $('trait').hidden = !m.boss;
  // A phone on its side has no room for it up there.
  if (m.boss && getComputedStyle($('trait')).display === 'none') toast(m.kind.text);
  $('song').hidden = !m.boss;
}
function showCrew() {
  const back = PLAYERS.filter(p => p.id !== 'you' && sim.levels[p.id] && !sim.has(p.id)).map(p => p.id);
  if (!changed('crew', [back, '|', sim.front, sim.monster.hushed].join())) return;
  const stand = id => {
    const el = svg(musician(id), PLAYER[id].section === sim.monster.hushed ? 'hushed' : '');
    el.dataset.id = id;
    return el;
  };
  $('back').replaceChildren(...back.map(stand));
  $('frontRow').replaceChildren(...sim.front.map(stand), stand('you'));
  $('stage').style.setProperty('--crowded', sim.front.length + 1);
}
function hint() {
  const hand = matchMedia('(pointer: coarse)').matches ? 'Press' : 'Press here or the space bar';
  if (!page.tips.beat) return good < 3 && drums > 3 ? 'Press just as the ring closes' : `${hand} to beat your drum`;
  if (!page.tips.hire && sim.coins >= PLAYER.pip.cost) return 'Hire Pip to play along';
  if (!page.tips.skill && sim.known.roll && sim.canUse('roll') && sim.monster.boss) return 'Try your new skill on the boss';
  return '';
}

function showStage() {
  const m = sim.monster;
  const place = placeOf(sim.street);
  if (changed('scene', place % PLACES.length)) {
    const s = scenery(place % PLACES.length);
    $('stage').style.backgroundColor = s.sky;
    $('far').style.backgroundImage = s.far;
    $('near').style.backgroundImage = s.near;
    $('road').style.backgroundColor = s.road;
  }
  if (changed('street', [sim.street, sim.best, sim.climb].join())) {
    write('streetName', `${sim.street}. ${sim.street === END_STREET ? 'The quiet end' : PLACES[place % PLACES.length]}`);
    $('prev').disabled = sim.street <= 1;
    $('next').disabled = sim.street >= sim.best;
    $('soreSpot').replaceChildren(svg(mark(soreAt(sim.street))), `Sore spot: ${SECTIONS[soreAt(sim.street)].name.toLowerCase()}`);
    $('soreSpot').className = soreAt(sim.street);
  }
  write('crowd', m.boss ? 'Boss' : sim.retry ? `Boss again in ${sim.retry}` : sim.climb ? `${Math.min(sim.down, sim.crowd)} of ${sim.crowd} sent home` : 'Staying here');
  const climbText = sim.retry ? 'Try the boss now' : sim.climb ? 'Stay in this street' : 'Go on from here';
  write('climb', climbText);
  $('climb').hidden = m.boss && sim.climb;
  write('coins', `${fmt(sim.coins)} coins`);
  const hp = Math.max(0, m.hp);
  $('health').firstChild.style.transform = `scaleX(${hp / m.full})`;
  write('healthText', fmt(Math.ceil(hp)));
  if (m.boss) {
    $('song').firstChild.style.transform = `scaleX(${Math.max(0, m.time / m.song)})`;
    write('songText', `Song ends in ${Math.max(0, m.time).toFixed(1)}`);
  }
  // The ring closes on the beat.
  const phase = (sim.clock % BEAT) / BEAT;
  $('ring').style.transform = `scale(${1.55 - 0.55 * phase})`;
  $('ring').style.opacity = calm.matches ? (sim.offBeat < WINDOW ? 1 : 0.15) : 0.25 + 0.75 * phase;
  $('aim').className = sim.offBeat < WINDOW ? 'now' : '';
  $('grooveBar').firstChild.style.transform = `scaleX(${sim.groove / sim.grooveMax})`;
  write('grooveText', sim.groove ? `Groove ${sim.groove}: presses +${sim.groove * 10}%` : sim.resting && sim.tours && (sim.fame === 'doze' || sim.rumours.sleep) ? 'Playing in their sleep' : 'Keep the beat for groove');
  $('stage').classList.toggle('spot', sim.on.spot > 0);
  $('stage').classList.toggle('swell', sim.on.swell > 0);
  $('stage').classList.toggle('silence', sim.on.stop > 4 * sim.longer);
  $('stage').classList.toggle('burst', sim.on.stop > 0 && sim.on.stop <= 4 * sim.longer);
  const h = hint();
  write('hint', h);
  if ($('hint').hidden === !!h) $('hint').hidden = !h;
  showCrew();
  showSkills();
}

// Draws everything anew, after a farewell or a new game.
function redraw() {
  drawn = {};
  $('toasts').replaceChildren();
  $('shout').className = '';
  hear();
  showMonster();
  showTab('band');
  setMode(page.mode);
  showStage();
}

function tick(dt) {
  if (stopped) return;
  // A computer that slept does not always say so.
  if (Date.now() - wall > 60000 && !document.hidden) comeBack();
  wall = Date.now();
  if (!dialogOpen() && queue.length) queue.shift()();
  if (dialogOpen()) {
    holding = false;
    return; // A song must not run out behind a dialog.
  }
  sim.step(dt);
  if (holding && (holdIn -= dt) <= 0) {
    holdIn += BEAT;
    sim.steady();
  }
  hear();
  showStage();
  if ((panelIn -= dt) <= 0) {
    panelIn = 0.15;
    showPanel();
  }
  if ((saveIn += dt) > 10) {
    saveIn = 0;
    store();
  }
}

// ---------------------------------------------------------------- input

function drum() {
  if (dialogOpen() || stopped) return;
  holding = true;
  holdIn = BEAT * 1.5;
  const hit = sim.press();
  if (!hit) return;
  drums++;
  if (hit.onBeat && ++good >= 5) page.tips.beat = true;
  const aim = $('aim');
  animate(aim, hit.onBeat ? [{ boxShadow: '0 0 0 14px #ffc02ecc' }, { boxShadow: '0 0 0 34px #ffc02e00' }] : [{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 });
  hear();
}
const letGo = () => { holding = false; };
$('stage').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drum();
});
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, letGo);
$('stage').addEventListener('contextmenu', e => e.preventDefault());
// A button pressed by hand gives the focus back, so that the space bar beats the drum again.
document.addEventListener('click', e => { if (e.detail && !dialogOpen()) document.activeElement?.blur(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur());

const travel = by => {
  if (sim.travel(sim.street + by)) {
    hear();
    store();
  }
};
$('prev').onclick = () => travel(-1);
$('next').onclick = () => travel(1);
const climb = () => {
  sim.setClimb(!sim.climb || sim.retry > 0);
  hear();
  store();
};
$('climb').onclick = climb;

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const free = [document.body, $('stage')].includes(document.activeElement);
  if (e.key === ' ' || e.key === 'Enter') {
    if (!free) return;
    e.preventDefault();
    if (!e.repeat) drum();
    return;
  }
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key >= '1' && key <= String(SKILLS.length) && key.length === 1) useSkill(SKILLS[key - 1].id);
  else if (key === 'q') showTab('band');
  else if (key === 'w') showTab('row');
  else if (key === 'e') showTab('tour');
  else if (key === 'b') setMode(MODES[(MODES.findIndex(([m]) => m === page.mode) + 1) % MODES.length][0]);
  else if (key === 's') climb();
  else if (key === 'arrowleft') travel(-1);
  else if (key === 'arrowright') travel(1);
  else if (key === 'escape') {
    e.preventDefault();
    showMenu();
  }
});
document.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') letGo(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo();
    store();
  } else comeBack();
});
window.addEventListener('pagehide', store);

$('startArt').innerHTML = ['fenn', 'olga', 'you', 'pip', 'nell'].map(musician).join('');
redraw();
if (usable) comeBack();
else $('start').showModal();
store();
runLoop(tick);

// ---- controller ----
usePad({
  x: ['Space', 'Drum'],
  y: ['KeyS', 'Stay or go on'],
  lb: ['last #tabs [data-tab]', 'Tab before'],
  rb: ['next #tabs [data-tab]', 'Next tab'],
  b: null,
  start: ['#menuButton', 'Menu'],
});
