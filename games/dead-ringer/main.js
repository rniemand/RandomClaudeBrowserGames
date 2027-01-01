// Dead Ringer: the page. Fingers, mouse, keys, dialogs, saving and the loop.

const LIVES = [1, 2, 3], heroSlot = n => new SaveSlot(`dead-ringer-${n}`), metaSlot = new SaveSlot('dead-ringer');
const meta = { version: 1, sound: true, music: true, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, plain: true, stash: [], last: 0, tips: [], nights: {}, day: null };
{
  const d = metaSlot.read();
  if (d) {
    meta.sound = d.sound !== false;
    meta.music = d.music !== false;
    if (typeof d.shake === 'boolean') meta.shake = d.shake;
    meta.plain = d.plain !== false;
    if (Array.isArray(d.stash)) meta.stash = d.stash.map(i => reviveItem(i)).filter(Boolean).slice(0, STASH);
    if (LIVES.includes(d.last)) meta.last = d.last;
    for (const id of Object.keys(CLASSES)) if (Number.isInteger(d.nights?.[id]) && d.nights[id] > 0) meta.nights[id] = d.nights[id];
    if (d.day && typeof d.day.d === 'string') meta.day = { d: d.day.d, best: Object.fromEntries(Object.keys(CLASSES).filter(id => Number.isInteger(d.day.best?.[id]) && d.day.best[id] > 0).map(id => [id, d.day.best[id]])) };
    if (Array.isArray(d.tips)) meta.tips = d.tips.filter(t => typeof t === 'string').slice(0, 30);
  }
}
const readHero = n => {
  const d = heroSlot(n).read();
  if (!d) return null;
  const hero = reviveHero(d);
  if (!hero) heroSlot(n).keepDamaged(d);
  return hero;
};
let slot = 0, playing = false, mine = '', sim = null, world = null;
const storeMeta = () => metaSlot.write(meta);
function store() {
  if (!playing) return;
  const { stock, ...hero } = sim.hero;
  heroSlot(slot).write(hero);
  mine = JSON.stringify(hero);
}

const sound = new Sound();
sound.on = meta.sound;
sound.tunes = meta.music;
sound.listen();
try { world = new World($('scene'), $('over')); } catch (error) {
  console.warn(error);
  $('noScene').hidden = false;
  $('game').hidden = true;
}

// ---- words on the screen ----
let sayLeft = 0;
const queue = [];
// head stands above the words, in larger letters.
function say(text, seconds = 3, head = '', dread = false) {
  $('say').replaceChildren(...(head ? [element('b', {}, head)] : []), text);
  $('say').classList.toggle('dread', dread);
  $('say').classList.add('on');
  sayLeft = seconds;
}
const touching = () => document.body.classList.contains('touch');
function tip(id, keys, fingers = keys) {
  if (meta.tips.includes(id)) return;
  meta.tips.push(id);
  storeMeta();
  queue.push(() => touching() ? fingers : keys);
}
const open = id => { if (!$(id).open) { $(id).showModal(); letGo(); } };
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  sound.play('press');
  if (b.classList.contains('close')) b.closest('dialog').close();
});

// ---- what happens ----
const QUIET = { swing: 'swing', loose: 'loose', spark: 'spark', blast: 'blast', bolt: 'bolt', blink: 'blink', snap: 'snap', foeshot: 'foeshot', growl: 'growl', gold: 'gold', orb: 'orb', drink: 'drink', smash: 'smash', spin: 'swing', shrine: 'shrine', chest: 'smash' };
let wonIn = 0, diedIn = 0;
let lull = 0, beatIn = 0;
function happen(e) {
  if (QUIET[e.what] && (e.x === undefined || sim.litAt(e))) sound.play(QUIET[e.what]);
  if (e.what === 'enter') { arrive(e.floor); return; }
  if (e.what === 'go') { travel(() => (e.floor === 'next' ? sim.next() : sim.enter(e.floor))); return; }
  world.happen(e);
  if (e.what === 'hit' && e.mate) { if (sim.litAt(e)) world.number(e.x, e.y, Math.max(1, Math.round(e.n)).toLocaleString(), '#a8d8b0', false); } else if (e.what === 'hit') {
    sound.play('hit', e);
    if (sim.litAt(e)) world.number(e.x, e.y, Math.max(1, Math.round(e.n)).toLocaleString(), e.crit ? '#ffd24a' : '#fff4e0', e.crit);
    if (!lastFoe || lastFoe.dead || !lastFoe.boss) { lastFoe = e.foe; lastFoeFor = 3; }
    if (e.crit && (e.foe.boss || e.foe.rank)) lull = Math.max(lull, 0.05);
  } else if (e.what === 'slain') { sound.play('slain'); if (e.foe.boss) lull = 1; }
  else if (e.what === 'rung') sound.play('toll', { volume: 0.16 });
  else if (e.what === 'vigil') { say(e.lost ? `The ice is ${['cracking', 'half gone', 'nearly gone'][e.wave]}.` : VIGIL.say[e.wave], 2.5); sound.play('growl'); }
  else if (e.what === 'kept') { say(VIGIL.done, 4); sound.play('shrine'); }
  else if (e.what === 'lost') { say(`“${e.say}”`, 4.5, PEOPLE[e.id].name.split(',')[0]); sound.play('press'); where(); }
  else if (e.what === 'ambush') { say('Something has noticed.', 2); sound.play('growl'); }
  else if (e.what === 'lamp') { say(e.left ? `${plural(e.left, 'lamp')} to go.` : 'That is all of them. Tell Cuthbert.', 3); sound.play('shrine'); where(); }
  else if (e.what === 'saved') { say(`${LOST[e.id].free} ${LOST[e.id].gift}`, 7, `${PEOPLE[e.id].name.split(',')[0]} is safe`); sound.play('win'); where(); store(); }
  else if (e.what === 'matedown') { say(`${COMPANIONS[e.id].name} is knocked down.`, 2.5); sound.play('fled'); }
  else if (e.what === 'mateup') { say(`${COMPANIONS[e.id].name} is up again.`, 2); sound.play('shrine'); }
  else if (e.what === 'mend') sound.play('orb');
  else if (e.what === 'fireside') showFire();
  else if (e.what === 'busy') say('One thing at a time.', 2);
  else if (e.what === 'dry') { say('The flask is dry tonight.', 2); sound.play('no'); }
  else if (e.what === 'job') { say(jobText(e.job), 4, 'Ida will pay for that'); sound.play('streak'); }
  else if (e.what === 'streak') { say(e.xp ? `${e.xp.toLocaleString()} more experience` : '', 2.5, `${e.n} in a row`); sound.play('streak'); }
  else if (e.what === 'robber') { sound.play('robber'); say('A grave robber! Catch it before it gets away.', 3); }
  else if (e.what === 'fled') { if (sim.litAt(e)) say('The grave robber got away.', 2.5); sound.play('fled'); }
  else if (e.what === 'ouch') { sound.play('ouch'); red = Math.min(1, red + (e.n / sim.s.maxLife) * 2.2); world.number(sim.me.x, sim.me.y, `−${Math.max(1, Math.round(e.n)).toLocaleString()}`, '#ff8d7a'); if (sim.me.life < sim.s.maxLife * 0.45) tip('flask', 'Press Q to drink from your flask.', 'Press the flask to drink from it.'); }
  else if (e.what === 'nova') sound.play(e.look === 'shout' ? 'shout' : 'frost');
  else if (e.what === 'cast' && (e.id === 'barge' || e.id === 'tumble')) sound.play('dash');
  else if (e.what === 'dodge') world.number(sim.me.x, sim.me.y, 'Dodged', '#c8f08a');
  else if (e.what === 'ribs') world.number(sim.me.x, sim.me.y, 'Blocked', '#f1ead8');
  else if (e.what === 'borrowed') { say('Borrowed time.'); sound.play('toll'); }
  else if (e.what === 'level') {
    sound.play('level');
    const skill = e.skill > 0 ? sim.cls.skills[e.skill] : null;
    say(skill ? `New skill: ${skill.name}` : '', 3.5, `Level ${e.lvl}`);
    if (skill) tip(`skill${e.skill}`, `${skill.name} is on key ${e.skill}, or on the right mouse button if you choose so in Skills.`, `${skill.name}: ${skill.about}`);
    tip('points', 'You have a skill point. Press K to spend it.', 'You have a skill point. Press Skills to spend it.');
    store();
  } else if (e.what === 'drop') {
    sound.play('drop', { rarity: e.drop.item.rarity });
    tip('loot', 'Something fell. Press its name, or E, to pick it up. I opens your bag.', 'Something fell. Press its name to pick it up. Bag shows what you carry.');
  } else if (e.what === 'taken') { const good = better(sim.hero, e.item); sound.play(good ? 'better' : 'take'); if (e.item.legend) say(setOf(e.item) ? `Part of a set: ${setOf(e.item).name}` : LEGENDS[e.item.legend].power, 5, e.item.name); if (good) { bagBetter = true; tip('better', '▲ marks what is better than what you wear. Press I to put it on.', '▲ marks what is better than what you wear. Press Bag to put it on.'); } }
  else if (e.what === 'full') { say('Your bag is full.'); sound.play('no'); }
  else if (e.what === 'boss') { lastFoe = e.foe; say(e.foe.def.say, 5, e.foe.name, true); sound.play('toll'); }
  else if (e.what === 'angry') { sound.play('toll', { volume: 0.16 }); const words = e.foe.def.angry?.[sim.hero.cls]; if (words) say(words, 4); }
  else if (e.what === 'toll') sound.play('toll');
  else if (e.what === 'shrine') { const s = SHRINES[e.shrine]; say(`${s.about} for 40 seconds.`, 4, s.name); }
  else if (e.what === 'flask') tip('refill', 'Killing fills your flask again.');
  else if (e.what === 'beaten') {
    store();
    where();
    if (e.night) {
      if (e.day) {
        if (meta.day?.d !== e.day) meta.day = { d: e.day, best: {} };
        meta.day.best[sim.hero.cls] = Math.max(e.night, meta.day.best[sim.hero.cls] ?? 0);
        storeMeta();
      } else if (e.night > (meta.nights[sim.hero.cls] ?? 0)) { meta.nights[sim.hero.cls] = e.night; storeMeta(); }
      say(`The way down to depth ${e.night + 1} is open.`, 4, `${e.foe.name} has fallen`);
    } else if (e.floor === LAST) { wonIn = 2.6; sound.play('win'); } else say('The stairs are open.', 4, `${e.foe.name} has fallen`);
    if (!e.night && e.floor === 0) tip('fire', 'Hobb would come along now. Talk to those who sit by the fire in the village.');
  } else if (e.what === 'died') { sound.play('died'); diedIn = 1.8; killer = e.by; store(); }
  else if (e.what === 'portal') travel(() => sim.back());
  else if (e.what === 'way') showWay();
  else if (e.what === 'talk') { ({ maud: showMaud, wat: showWat, ida: showIda }[e.id] ?? (() => showBag(e.id)))(); }
  else if (e.what === 'stash') showBag('stash');
  else if (e.what === 'norecall') say('Interrupted.', 1.5);
}
let bagBetter = false, ghost = 1, ghostOf = null;
// Names on the ground carry the mark too, so they are made afresh.
const checkBag = () => { bagBetter = sim.hero.bag.some(i => better(sim.hero, i)); for (const el of labels.values()) el.remove(); labels.clear(); };
let red = 0, lastFoe = null, lastFoeFor = 0, killer = '', going = null;
// Leaves for another floor behind a curtain, and not in the middle of a step.
function travel(go) { going = go; sayLeft = 0; $('say').classList.remove('on'); $('fade').classList.add('on'); }
// The name of the place, and what is left to do there. On a touch screen the globes hang below it, however long it is.
function where() {
  writeWhere();
  document.body.style.setProperty('--low', `${Math.ceil($('where').getBoundingClientRect().bottom) + 6}px`);
}
function writeWhere() {
  const { hero, here } = sim, f = here.map.floor, { night, lost } = here;
  const boss = () => `Find ${FOES[night?.boss ?? FLOORS[f].boss].name.replace(/^The/, 'the')}`, down = here.map.things.find(t => t.type === 'down');
  if (night) {
    write('floorName', night.day ? 'Today\'s Round' : 'The Night Round');
    write('floorInfo', `Depth ${night.depth}\n${night.twists.map(t => TWISTS[t].name).join(', ')}\n${here.beaten ? 'The stairs are open' : boss()}`);
    world.goal = here.beaten ? down : null;
    return;
  }
  write('floorName', f < 0 ? 'Low Tolling' : FLOORS[f].name);
  // Who in the village has something to tell.
  const news = f < 0 ? here.map.things.filter(t => sim.waiting(t)).map(t => PEOPLE[t.id]?.name.split(',')[0] ?? MAP_NAMES[t.type].toLowerCase().replace(/^/, 'the ')) : [];
  const lead = lost?.state === 'walks', someone = !lost || lost.state === 'saved' ? '' : lead ? '\nLead Ida to the way up' : lost.task === 'lamps' && lost.heard ? `\n${plural(here.map.things.filter(t => t.type === 'lamp' && !t.used).length, 'lamp')} to light for Cuthbert` : '\nSomebody is lost here';
  write('floorInfo', f < 0 ? `The village\n${news.length ? `New: ${news.length > 3 ? `${news.slice(0, 2).join(', ')} and ${news.length - 2} more` : news.join(', ')}` : sim.portal ? 'Your way back is open' : hero.deep ? `The waystone reaches floor ${hero.deep + 1}` : 'Go down through the old chapel'}` : `Floor ${f + 1} of ${FLOORS.length}${hero.toll > 1 ? ` · ${TOLL_NAMES[hero.toll - 1]}` : ''}\n${sim.here.beaten ? (f < LAST ? 'The stairs are open' : 'The bell is silent') : `Find ${FOES[FLOORS[f].boss].name.replace(/^The/, 'the')}`}${someone}`);
  // The arrow shows a new hero the way down, and everyone the stairs a boss has left.
  world.goal = lead ? here.map.things.find(t => t.type === 'up') : (f < 0 ? !hero.deep && !sim.portal : sim.here.beaten && f < LAST) ? down : null;
}
function arrive(f) {
  world.begin(sim);
  world.snap = true;
  sound.place(f);
  lastFoe = null;
  mapWant = true;
  const { hero } = sim;
  where();
  if (playing) {
    const { night } = sim.here;
    if (night) { say(night.twists.map(t => `${TWISTS[t].name}: ${TWISTS[t].about.toLowerCase()}.`).join(' '), 6, `Depth ${night.depth}`); sound.play('toll', { volume: 0.12 }); } else if (f >= 0) { say(FLOORS[f].say, 5, FLOORS[f].name); sound.play('toll', { volume: 0.1 }); } else if (hero.deep === 0 && !hero.kills) tip('start', 'Press the ground to walk. The way down is the hole in the old chapel.', 'Drag a finger to walk. The way down is the hole in the old chapel.');
    if (f === 0) tip('fight', 'Press a foe to fight it. Hold to go on fighting.', 'Hold the big button to fight.');
    if (f === 0) tip('home', 'Press T to go home and sell things. The way back stays open.', 'Press Home to go and sell things. The way back stays open.');
    store();
  }
  requestAnimationFrame(() => requestAnimationFrame(() => $('fade').classList.remove('on')));
}
function drain() {
  for (const e of sim.events.splice(0)) happen(e);
}

// ---- title ----
const CLASS_IDS = Object.keys(CLASSES);
function showTitle() {
  playing = false;
  letGo();
  const heroes = LIVES.map(readHero);
  $('slots').replaceChildren(...LIVES.map((n, i) => {
    const hero = heroes[i], row = element('div', { className: 'slot' });
    const b = element('button', { className: hero && (n === meta.last || heroes.filter(Boolean).length === 1) ? 'main' : '' }, hero ? `${CLASSES[hero.cls].name}, level ${hero.lvl}` : 'New hero', element('small', {}, hero ? `${hero.mode === 'normal' ? '' : `${MODES[hero.mode].name}. `}${TOLL_NAMES[hero.toll - 1]}. ${hero.downed >= FLOORS.length ? 'The bell is silent' : hero.downed ? `${plural(hero.downed, 'boss', 'bosses')} down` : 'Nothing beaten yet'}. ${hero.night ? `Night Round: depth ${hero.night}` : plural(hero.kills, 'kill')}` : 'Three classes to choose from'));
    if (hero) { b.replaceChildren(world.portrait(hero, 88, 100), element('span', {}, ...b.childNodes)); }
    b.onclick = () => { if (hero) start(n, hero); else { slot = n; showChoose(); } };
    row.append(b);
    if (hero) { const x = element('button', {}, 'Delete'); x.setAttribute('aria-label', `Delete the ${CLASSES[hero.cls].name}`); x.onclick = () => askDelete(n, hero); row.append(x); }
    return row;
  }));
  const shown = heroes[LIVES.indexOf(meta.last)] ?? heroes.find(Boolean) ?? newHero('reeve');
  sim = new Sim(shown);
  sim.me.x = 15.4; sim.me.y = 11.5; sim.me.face = 0.8;
  sim.events.length = 0;
  arrive(-1);
  open('title');
}
// Someone of that class in better days, to choose by.
function dressed(cls) {
  const hero = newHero(cls);
  Object.assign(hero.gear, { weapon: { kind: CLASSES[cls].weapon, tier: 2, rarity: 2 }, chest: { tier: 1 } });
  return hero;
}
function showChoose() {
  $('classes').replaceChildren(...CLASS_IDS.map(id => {
    const b = element('button', {}, world.portrait(dressed(id), 220, 200), element('span', {}, element('b', {}, CLASSES[id].name), element('small', {}, CLASSES[id].about)));
    // Where a controller begins, rather than on how hard it is.
    b.dataset.first = '';
    b.onclick = () => { $('choose').close(); start(slot, Object.assign(newHero(id), { mode: chosen })); };
    return b;
  }));
  chosen = 'normal';
  const pick = id => { chosen = id; drawModes('chooseMode', id, pick); };
  pick(chosen);
  open('choose');
}
// Three buttons for how hard it is, with a line about the one that is on.
let chosen = 'normal';
function drawModes(at, now, pick) {
  $(at).replaceChildren(element('div', { className: 'row' }, ...Object.entries(MODES).map(([id, m]) => { const b = element('button', { className: id === now ? 'main' : '' }, m.name); b.setAttribute('aria-pressed', id === now); b.onclick = () => pick(id); return b; })), element('p', {}, MODES[now].about));
}
function setMode(id) { sim.hero.mode = id; store(); drawModes('menuMode', id, setMode); }
// What somebody has to tell for the first time.
function tell(at, who) {
  const lines = who ? sim.hear(who) : [];
  $(at).replaceChildren(...lines.map(text => element('p', { className: 'news' }, text)));
  if (lines.length) { where(); store(); }
}
let sureDo = null;
function askDelete(n, hero) {
  write('sureText', `Delete the ${CLASSES[hero.cls].name}, level ${hero.lvl}, and everything they wear and carry? This cannot be undone.`);
  write('sureYes', 'Delete');
  sureDo = () => { try { localStorage.removeItem(`dead-ringer-${n}`); } catch { /* Blocked storage holds nothing. */ } showTitle(); };
  open('sure');
}
$('sureYes').onclick = () => { $('sure').close(); sureDo?.(); };
function start(n, hero) {
  slot = n;
  meta.last = n;
  storeMeta();
  $('title').close();
  sim = new Sim(hero, undefined, { stash: meta.stash.length > 0 });
  playing = true;
  // Nothing that was about to be shown for the last hero is meant for this one.
  wonIn = diedIn = lull = sayLeft = 0;
  $('say').classList.remove('on');
  queue.length = 0;
  buildBar();
  checkBag();
  drain();
  refresh();
}
$('title').addEventListener('cancel', e => e.preventDefault());
$('fallen').addEventListener('cancel', e => e.preventDefault());
$('elsewhere').addEventListener('cancel', e => e.preventDefault());

// ---- skills at the bottom ----
const factsOf = i => { const s = sim.cls.skills[i]; return [s.mult && `${Math.round(sim.mult(i) * 100)}% damage`, s.cost && `${Math.round(sim.cost(i))} ${sim.cls.fuel}`, s.wait > 1 && `${+sim.waitOf(i).toFixed(1)} seconds of waiting`].filter(Boolean).join(', '); };
function showHint(i) {
  const s = sim.cls.skills[i], twist = s.twists[sim.twist(i)];
  $('hint').replaceChildren(element('b', {}, s.name), element('p', { className: 'base' }, sim.knows(i) ? `Rank ${sim.rank(i)}${factsOf(i) ? `. ${factsOf(i)}` : ''}` : `From level ${UNLOCK[i]}`), element('p', {}, s.about), ...(twist ? [element('p', { className: 'mod' }, `${twist[0]}. ${twist[1]}`)] : []));
  $('hint').hidden = false;
}
const held = new Set();
function buildBar() {
  const { cls } = sim;
  $('fuel').className = `globe ${sim.hero.cls}`;
  $('hint').hidden = true;
  $('bar').replaceChildren(...cls.skills.map((s, i) => {
    const b = element('button', { className: 'skill', }, icon(s.id), element('i'), element('u', { className: 'keys' }, i ? String(i) : ''), element('s'));
    b.setAttribute('aria-label', s.name);
    holdable(b, `bar${i}`);
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHint(i); });
    b.addEventListener('pointerleave', () => { $('hint').hidden = true; });
    return b;
  }), (() => { const b = element('button', { id: 'flask', className: 'skill', title: 'Flask' }, icon('flask'), element('i'), element('u', { className: 'keys' }, 'Q'), element('em')); b.setAttribute('aria-label', 'Drink from the flask'); b.onpointerdown = e => { e.preventDefault(); drink(); }; return b; })());
}
// A button that works for as long as it is held.
function holdable(b, name) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* A pointer made by a script cannot be captured. */ } held.add(name); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => held.delete(name));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
function drink() { if (playing && !dialogOpen() && !sim.drink() && !sim.me.flask) { sound.play('no'); say('Your flask is empty.', 1.5); } }

// ---- mouse and fingers ----
const mouse = { x: 0, y: 0, down: false, right: false, foe: null, wait: 0, thing: null };
const finger = { id: null, x: 0, y: 0, dx: 0, dy: 0, on: false };
const keys = new Set();
function letGo() {
  held.clear();
  keys.clear();
  mouse.down = mouse.right = false;
  mouse.foe = mouse.thing = null;
  finger.id = null;
  finger.on = false;
  $('stick').hidden = true;
  if (sim) { sim.want = null; sim.push = null; }
}
function setTouch(on) {
  if (touching() === on) return;
  document.body.classList.toggle('touch', on);
}
if (matchMedia('(pointer: coarse)').matches) setTouch(true);
const spotOf = e => { const box = $('scene').getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };
function thingAt(px, py) {
  let best = null;
  for (const t of sim.here.map.things) {
    if (t.used || dull(t) || !sim.here.seen[Math.floor(t.y) * sim.here.map.grid.w + Math.floor(t.x)]) continue;
    const p = world.toScreen(t.x, t.y, 0.4), one = world.toScreen(t.x, t.y, 1.4), d = Math.hypot(p.x - px, p.y - py) / Math.max(22, Math.abs(one.y - p.y) * 0.75);
    if (d < 1 && (!best || d < best.d)) best = { t, d };
  }
  return best?.t ?? null;
}
// What a press on the ground means.
function press(x, y) {
  const foe = world.foeAt(x, y);
  if (foe) return { kind: 'foe', foe };
  const thing = thingAt(x, y);
  if (thing) return { kind: 'use', thing };
  return { kind: 'go', ...world.toGround(x, y) };
}
const scene = $('scene');
scene.addEventListener('contextmenu', e => e.preventDefault());
scene.addEventListener('pointerdown', e => {
  if (!playing || dialogOpen()) return;
  e.preventDefault();
  document.activeElement?.blur?.();
  const p = spotOf(e);
  setTouch(e.pointerType === 'touch');
  try { scene.setPointerCapture(e.pointerId); } catch { /* As above. */ }
  if (e.pointerType === 'touch') {
    if (finger.id !== null) return;
    Object.assign(finger, { id: e.pointerId, x: p.x, y: p.y, dx: 0, dy: 0, on: false });
    return;
  }
  Object.assign(mouse, p);
  if (e.button === 2) { mouse.right = true; return; }
  if (e.button !== 0) return;
  mouse.down = true;
  mouse.wait = 0;
  const want = press(p.x, p.y);
  mouse.foe = want.foe ?? null;
  mouse.thing = want.thing ?? null;
  sim.want = want.foe ? { ...want, hold: true } : want;
});
scene.addEventListener('pointermove', e => {
  const p = spotOf(e);
  if (e.pointerId === finger.id) {
    finger.dx = p.x - finger.x;
    finger.dy = p.y - finger.y;
    const d = Math.hypot(finger.dx, finger.dy);
    if (d > 12) finger.on = true;
    // The stick comes along when the finger goes far.
    if (d > 60) { finger.x = p.x - (finger.dx / d) * 60; finger.y = p.y - (finger.dy / d) * 60; }
  } else if (e.pointerType !== 'touch') Object.assign(mouse, p);
});
function lift(e) {
  if (e.pointerId === finger.id) {
    if (!finger.on && playing && !dialogOpen() && e.type === 'pointerup') sim.want = press(finger.x, finger.y);
    finger.id = null;
    finger.on = false;
    $('stick').hidden = true;
    return;
  }
  if (e.button === 2) mouse.right = false; else { mouse.down = false; if (sim?.want?.hold) sim.want.hold = false; }
}
scene.addEventListener('pointerup', lift);
scene.addEventListener('pointercancel', lift);
scene.addEventListener('wheel', e => { world.zoom = Math.max(0.65, Math.min(1.35, world.zoom * (1 + Math.sign(e.deltaY) * 0.07))); }, { passive: true });
window.addEventListener('blur', letGo);

// ---- keys ----
// Nobody would come along yet, so the fire is only a fire.
const dull = t => t.type === 'fire' && !Object.keys(COMPANIONS).some(id => canCome(sim.hero, id));
const usable = () => {
  const { me } = sim;
  let best = null;
  for (const o of [...sim.here.drops.filter(d => d.item), ...sim.here.map.things.filter(t => !t.used && t.type !== 'urn' && !dull(t))]) { const d = between(o, me) - (o.item ? 0.4 : 0); if (d < 2 && (!best || d < best.d)) best = { o, d }; }
  return best?.o ?? null;
};
const KEYS = {
  q: drink,
  e: () => { const o = usable(); if (o) sim.want = { kind: 'use', thing: o }; },
  t: () => goHome(),
  i: () => showBag(), b: () => showBag(), k: () => showSkills(), m: () => bigMap(), tab: () => bigMap(),
  escape: () => { if ($('map').classList.contains('big')) bigMap(); else $('menuButton').onclick(); },
};
const SHUTS = { i: 'bag', b: 'bag', k: 'skills' };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !playing) return;
  const k = e.key.toLowerCase();
  if (dialogOpen()) { if (SHUTS[k] && $(SHUTS[k]).open) { $(SHUTS[k]).close(); e.preventDefault(); } return; }
  if (k === ' ' && document.activeElement?.matches?.('button:focus-visible')) return;
  if ('wasd'.includes(k) || k.startsWith('arrow') || k === ' ' || (k >= '1' && k <= '5')) keys.add(k);
  else if (KEYS[k]) { if (!e.repeat) KEYS[k](); } else if (k === 'shift') { keys.add(k); return; } else return;
  e.preventDefault();
});
document.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

function goHome() {
  if (sim.village) { say('You are home.', 1.5); return; }
  if (!sim.recall()) return;
  if (sim.me.recall > 0) { say('Going home…', 1.6); sound.play('shrine'); }
}
// Turns what is held into orders, before every step.
let noFor = 0;
let lean = [0, 0], byPad = false; // from a controller
addEventListener('pointermove', e => { if (e.isTrusted && (e.movementX || e.movementY)) byPad = false; });
function order(dt) {
  const { me } = sim, touch = touching() || byPad;
  let x = 0, y = 0;
  if (finger.on) { x = finger.dx / 50; y = finger.dy / 50; }
  x += lean[0];
  y += lean[1];
  x += (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft'));
  y += (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
  const n = Math.max(1, Math.hypot(x, y));
  x /= n; y /= n;
  // The view is turned by an eighth, and so is the push.
  sim.push = x || y ? { x: (x + y) * Math.SQRT1_2, y: (y - x) * Math.SQRT1_2 } : null;
  const ahead = { x: me.x + Math.cos(me.face) * 4, y: me.y + Math.sin(me.face) * 4 };
  const target = () => sim.nearest(me, sim.cls.reach > 3 ? 9 : 7, f => sim.litAt(f) && sim.sight(me, f));
  const pointer = () => world.foeAt(mouse.x, mouse.y) ?? world.toGround(mouse.x, mouse.y);
  const aim = i => {
    if (!touch) return pointer();
    if (i === 3 && sim.push) return { x: me.x + sim.push.x * 6, y: me.y + sim.push.y * 6 };
    const foe = target();
    if (i === 3 && foe && sim.hero.cls !== 'reeve') return { x: me.x * 2 - foe.x, y: me.y * 2 - foe.y };
    return foe ?? ahead;
  };
  // What the pointer is on is ringed.
  world.hover = touch ? sim.want?.foe ?? null : mouse.foe ?? world.foeAt(mouse.x, mouse.y) ?? thingAt(mouse.x, mouse.y);
  scene.style.cursor = !touch && world.hover ? 'pointer' : '';
  if (mouse.down) {
    if (keys.has('shift')) sim.want = { kind: 'stand', aim: pointer() };
    else if (mouse.foe && !mouse.foe.dead) sim.want = { kind: 'foe', foe: mouse.foe, hold: true };
    else if (mouse.foe) { mouse.foe = null; mouse.wait = 0.18; sim.want = null; }
    else if ((mouse.wait -= dt) <= 0 && !mouse.thing) {
      const foe = world.foeAt(mouse.x, mouse.y);
      if (foe) { mouse.foe = foe; sim.want = { kind: 'foe', foe, hold: true }; } else sim.want = { kind: 'go', ...world.toGround(mouse.x, mouse.y) };
    }
  } else if (held.has('bar0') || keys.has(' ')) {
    const foe = touch || !keys.has(' ') ? target() : world.foeAt(mouse.x, mouse.y) ?? target();
    if (foe && !sim.push) sim.want = { kind: 'foe', foe, hold: true };
    else sim.want = { kind: 'stand', aim: foe ?? ahead };
  } else if (sim.want?.kind === 'stand' || (sim.want?.hold && !mouse.down)) sim.want = null;
  let use = 0;
  for (let i = 1; i <= 5; i++) if (keys.has(String(i)) || held.has(`bar${i}`)) use = i;
  if (mouse.right) use = sim.hero.right;
  noFor -= dt;
  if (use && !me.act?.dash) {
    const why = sim.cast(use, aim(use));
    if (why && why !== 'busy' && noFor <= 0) {
      noFor = 1.2;
      if (why === 'fuel') { say(`Not enough ${sim.cls.fuel}.`, 1.2); sound.play('no'); } else if (why === 'locked') say(`${sim.cls.skills[use].name} comes at level ${UNLOCK[use]}.`, 1.5); else if (why === 'village') say('Not in the village.', 1.2);
    }
  }
  $('stick').hidden = !finger.on;
  if (finger.on) { $('stick').style.left = `${finger.x}px`; $('stick').style.top = `${finger.y}px`; $('stick').firstElementChild.style.translate = `${finger.dx}px ${finger.dy}px`; }
}

// ---- names on the ground ----
const labels = new Map();
function drawLabels() {
  const now = new Set();
  const { here, me } = sim, spots = [];
  for (const d of here.drops) if (d.item && (meta.plain || d.item.rarity || better(sim.hero, d.item)) && d.t > 0.35 && here.seen[Math.floor(d.y) * here.map.grid.w + Math.floor(d.x)] && between(d, me) < 13) spots.push({ o: d, p: world.toScreen(d.x, d.y, 0.45), text: d.item.name, r: d.item.rarity });
  for (const t of here.map.things) if (['person', 'way', 'portal', 'stash', 'down', 'up', 'gong', 'lost', 'lamp', 'fire'].includes(t.type) && !dull(t) && !t.used && between(t, me) < (sim.village ? 6 : 3.5) && (sim.village || sim.litAt(t))) spots.push({ o: t, p: world.toScreen(t.x, t.y, t.type === 'person' || t.type === 'lost' ? 1.75 : 1.1), text: t.type === 'person' || t.type === 'lost' ? PEOPLE[t.id].name : { fire: 'The fire', lamp: 'A reading lamp', gong: 'A small bell', way: 'Waystone', portal: 'The way back', stash: 'Stash', down: sim.village ? 'The way down' : 'Stairs down', up: 'Up to the village' }[t.type], name: true });
  spots.sort((a, b) => a.p.y - b.p.y);
  const placed = [];
  for (const s of spots) {
    if (s.p.off) continue;
    now.add(s.o);
    let el = labels.get(s.o);
    if (!el) {
      el = element('button', { className: s.name ? 'label name' : `label r${s.r}`, tabIndex: -1 }, s.text, ...(s.name || !better(sim.hero, s.o.item) ? [] : [element('i', { className: 'up' }, '▲')]));
      if (!s.name) { el.style.setProperty('--c', RARITY[s.r].color); el.onpointerdown = e => { e.preventDefault(); if (playing && !dialogOpen()) sim.want = { kind: 'use', thing: s.o }; }; }
      $('labels').append(el);
      labels.set(s.o, el);
      el.w = el.offsetWidth; el.h = el.offsetHeight;
    }
    let y = s.p.y - el.h / 2;
    const x = s.p.x - el.w / 2;
    for (let k = 0; k < 12; k++) { const hit = placed.find(q => x < q.x + q.w && q.x < x + el.w && y < q.y + q.h && q.y < y + el.h); if (!hit) break; y = hit.y + hit.h + 1; }
    placed.push({ x, y, w: el.w, h: el.h });
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  for (const [o, el] of labels) if (!now.has(o)) { el.remove(); labels.delete(o); }
}

// ---- the map ----
const chart = document.createElement('canvas'), chartPen = chart.getContext('2d');
let mapWant = true, mapIn = 0;
// The big map shows as much as has been seen, and no more.
const middle = { x: 0, y: 0 };
function spread(seen, w, size) {
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < seen.length; i++) if (seen[i]) { const x = (i % w) + 0.5, y = Math.floor(i / w) + 0.5, u = x - y, v = x + y; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  middle.x = (u0 + u1 + v0 + v1) / 4;
  middle.y = (v0 + v1 - u0 - u1) / 4;
  return size / (Math.max(u1 - u0, v1 - v0, 22) * Math.SQRT1_2 + 5);
}
const MAP_NAMES = { lamp: 'Lamp', way: 'Waystone', down: 'Way down', up: 'Way up', chest: 'Chest', shrine: 'Shrine', gong: 'Small bell', portal: 'Way back', stash: 'Stash', fire: 'Fire' };
function nameMap(pen, things, size, k, dots) {
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.font = `700 ${13 * dots}px Georgia, serif`;
  pen.textAlign = 'center';
  pen.lineWidth = 3 * dots;
  pen.strokeStyle = '#000c';
  pen.fillStyle = '#efe4cb';
  for (const t of things) {
    const text = t.type === 'person' || t.type === 'lost' ? PEOPLE[t.id].name.split(',')[0] : MAP_NAMES[t.type], dx = t.x - middle.x, dy = t.y - middle.y;
    if (!text) continue;
    const x = size / 2 + (dx - dy) * Math.SQRT1_2 * k, y = size / 2 + (dx + dy) * Math.SQRT1_2 * k - 11 * dots;
    pen.strokeText(text, x, y);
    pen.fillText(text, x, y);
  }
}
function bigMap() { $('map').classList.toggle('big'); mapIn = 0; drawMap(); }
function drawMap() {
  const { map, seen } = sim.here, { grid } = map, { w, h, cells } = grid, big = $('map').classList.contains('big');
  if (chart.width !== w) { chart.width = w; chart.height = h; }
  const img = chartPen.createImageData(w, h), pool = new THREE.Color(THEMES[map.floor].pool).getHex();
  for (let i = 0; i < cells.length; i++) {
    if (!seen[i]) continue;
    const c = cells[i], [r, g, b, a] = c === FLOOR ? [196, 178, 146, 190] : c === POOL ? [pool >> 16, (pool >> 8) & 255, pool & 255, 200] : sim.village ? [0, 0, 0, 0] : [70, 60, 84, 200];
    img.data.set([r, g, b, a], i * 4);
  }
  chartPen.putImageData(img, 0, 0);
  const el = $('map'), size = Math.round(el.clientWidth * Math.min(2, devicePixelRatio));
  if (el.width !== size) el.width = el.height = size;
  const pen = el.getContext('2d'), k = big ? spread(seen, w, size) : (size / 168) * 4;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, size, size);
  if (!big) { pen.beginPath(); pen.arc(size / 2, size / 2, size / 2, 0, TAU); pen.clip(); }
  pen.translate(size / 2, size / 2);
  pen.rotate(Math.PI / 4);
  pen.scale(k, k);
  const cx = big ? middle.x : sim.me.x, cy = big ? middle.y : sim.me.y;
  pen.translate(-cx, -cy);
  pen.imageSmoothingEnabled = false;
  pen.drawImage(chart, 0, 0);
  const dot = (o, color, r) => { pen.fillStyle = color; pen.beginPath(); pen.arc(o.x, o.y, r, 0, TAU); pen.fill(); };
  const r = big ? 7 * (size / el.clientWidth) / k : 1.3;
  for (const t of map.things) if (!t.used && seen[Math.floor(t.y) * w + Math.floor(t.x)]) { const c = { way: '#7ad0ff', down: '#ffb03a', up: '#a8d0ff', chest: '#ffe06a', shrine: '#8fe0a0', gong: '#ffc34d', person: '#ffe06a', lost: '#ff8ae0', lamp: '#fff1b0', portal: '#7ad0ff', stash: '#d98a4a' }[t.type]; if (c) dot(t, c, r); }
  for (const d of sim.here.drops) if (d.item?.rarity >= 2) dot(d, colorOf(d.item), r * 0.7);
  for (const f of sim.here.foes) if (!f.dead && sim.litAt(f)) dot(f, f.boss ? '#ff3a2a' : '#e0523f', f.boss ? 1.6 : 0.6);
  dot(sim.me, '#fff', r * 0.95);
  if (big) nameMap(pen, map.things.filter(t => !t.used && seen[Math.floor(t.y) * w + Math.floor(t.x)]), size, k, size / el.clientWidth);
}
$('mapButton').onclick = bigMap;

// ---- the bars, a few times a second ----
const setScale = (el, v, axis = 'Y') => { const t = `scale${axis}(${Math.max(0, Math.min(1, v)).toFixed(3)})`; if (el.style.transform !== t) el.style.transform = t; };
function bars() {
  const { me, s, hero, cls } = sim;
  setScale($('life').firstElementChild, me.life / s.maxLife);
  setScale($('fuel').firstElementChild, me.fuel / 100);
  const lifeText = `${Math.ceil(me.life).toLocaleString()} / ${s.maxLife.toLocaleString()}`, fuelText = `${cls.fuel} ${Math.floor(me.fuel)}`;
  if ($('life').lastElementChild.textContent !== lifeText) $('life').lastElementChild.textContent = lifeText;
  if ($('fuel').lastElementChild.textContent !== fuelText) $('fuel').lastElementChild.textContent = fuelText;
  const buttons = $('bar').children;
  for (let i = 0; i < 6 && buttons.length; i++) {
    const b = buttons[i], wait = me.waits[i], full = sim.waitOf(i);
    setScale(b.children[1], i && wait > 0 && full > 0.6 ? wait / full : 0);
    const left = i && wait > 0.6 && full > 0.6 ? String(Math.ceil(wait)) : '';
    if (b.children[3].textContent !== left) b.children[3].textContent = left;
    b.classList.toggle('poor', me.fuel < sim.cost(i));
    b.classList.toggle('locked', !sim.knows(i));
    b.classList.toggle('lit', (cls.skills[i].id === 'hue' && me.hue > 0) || (cls.skills[i].id === 'longarm' && !!me.axes) || (cls.skills[i].id === 'thunder' && !!me.storm) || (cls.skills[i].id === 'hounds' && sim.pets.length > 0));
  }
  if (buttons.length) { const f = $('flask'); f.lastElementChild.textContent = me.flask; f.classList.toggle('poor', !me.flask); }
  const need = needXp(hero.lvl);
  setScale($('xp').firstElementChild, hero.lvl >= LEVEL_MAX ? 1 : hero.xp / need, 'X');
  $('xp').lastElementChild.textContent = `Level ${hero.lvl}`;
  const over = !touching() && world.hover?.life > 0 ? world.hover : null;
  const f = lastFoe && !lastFoe.dead && (lastFoe.boss ? lastFoe.awake : lastFoeFor > 0) ? lastFoe : over;
  $('life').classList.toggle('low', me.life < s.maxLife * 0.3);
  $('foe').hidden = !f;
  if (f) {
    write('foeName', f.name);
    $('foe').classList.toggle('boss', f.boss);
    if (ghostOf !== f) { ghostOf = f; ghost = f.life / f.max; }
    ghost = Math.max(f.life / f.max, ghost - (ghost - f.life / f.max) * 0.06 - 0.0005);
    setScale($('foeGhost'), ghost, 'X');
    setScale($('foeLife'), f.life / f.max, 'X');
    write('foeInfo', f.traits.map(t => TRAITS[t].name).join(', ') || (f.boss ? '' : `Level ${f.level}`));
  }
}
// What works on the hero for a while.
const HEX = { fury: '#ff9a6a', haste: '#ffe06a', mercy: '#8fe0a0' };
let buffsNow = '';
function buffs() {
  const { me, cls } = sim, list = [], skill = id => cls.skills.find(s => s.id === id).name;
  if (sim.streak?.n >= 4) list.push([`${sim.streak.n} in a row`, 0, '#ff9a3d']);
  if (me.shrine) list.push([SHRINES[me.shrine].name.replace('Shrine of ', ''), me.shrineLeft, HEX[me.shrine]]);
  if (me.hue > 0) list.push([skill('hue'), me.hue, '#ffe06a']);
  if (me.sharp > 0) list.push(['Sharp Eyes', me.sharp, '#c8f08a']);
  if (me.rush > 0) list.push([LEGENDS.magpie.name, me.rush, '#ffd24a']);
  if (me.axes && Number.isFinite(me.axes.left)) list.push([skill('longarm'), me.axes.left, '#9fd8ff']);
  if (me.storm) list.push([skill('thunder'), me.storm.left, '#b9a8ff']);
  if (sim.mercy) list.push([`Second wind +${Math.round(sim.mercy * 100)}%`, 0, '#efe4cb']);
  if (sim.mate?.down > 0) list.push([`${sim.mate.def.name} is down`, sim.mate.down, '#8a8596']);
  if (me.quick > 0) list.push(['Quick brew', me.quick, '#ffd24a']);
  if (me.slow > 0) list.push(['Slowed', me.slow, '#9fc4ff']);
  const rows = list.map(([name, left, c]) => [left ? `${name} ${Math.ceil(left)}` : name, c]), key = JSON.stringify(rows);
  if (key === buffsNow) return;
  buffsNow = key;
  $('buffs').replaceChildren(...rows.map(([text, c]) => { const el = element('span', {}, text); el.style.setProperty('--c', c); return el; }));
}
function refresh() {
  buffs();
  $('bagBetter').hidden = !bagBetter;
  const n = sim.points;
  $('pointsLeft').hidden = n < 1;
  write('pointsLeft', String(n));
  const o = playing && !sim.me.dead ? usable() : null;
  $('use').hidden = !o || (!touching() && !!o.item);
  if (o) write('use', o.item ? `Take ${o.item.name}` : { fire: 'Sit by the fire', person: 'Talk', lost: 'Help', lamp: 'Light the lamp', chest: 'Open', gong: 'Ring the bell', shrine: 'Touch the shrine', way: 'Use the waystone', down: 'Go down', up: 'Go up to the village', portal: 'Go back down', stash: 'Open the stash' }[o.type] ?? 'Use');
}
$('use').onclick = () => { const o = usable(); if (o) sim.want = { kind: 'use', thing: o }; };

// ---- bag, smith, pedlar, stash ----
let shop = null, picked = null, scales = [];
const pct = v => `${v >= 0 ? '+' : '−'}${Math.abs(v) < 10 ? Math.abs(v).toFixed(1) : Math.round(Math.abs(v))}%`;
const lineOf = who => PEOPLE[who]?.lines[sim.hero.beaten >= sim.hero.toll ? FLOORS.length : Math.min(FLOORS.length, sim.hero.downed)];
function showBag(who = null) {
  shop = who;
  picked = null;
  const said = PEOPLE[who]?.lines ? lineOf(who) : PEOPLE[who]?.say;
  scales = [];
  write('bagTitle', who === 'stash' ? 'Stash' : PEOPLE[who]?.name ?? 'Bag');
  write('bagSay', said ? `“${said}”` : who === 'stash' ? 'All your heroes share this chest.' : '');
  tell('bagNews', who);
  drawBag();
  open('bag');
}
// `at` says where an item is: gear and its slot, or bag, stash or stock and its place.
const itemAt = at => !at ? null : at.in === 'mate' ? sim.hero.mates[sim.hero.mate]?.[at.i] : at.in === 'gear' ? sim.hero.gear[at.i] : (at.in === 'stash' ? meta.stash : at.in === 'stock' ? sim.hero.stock : at.in === 'sold' ? sim.sold : sim.hero.bag)[at.i];
let twice = {};
function cell(item, at, small) {
  const b = element('button', { className: `cell${item ? '' : ' none'}${picked && picked.in === at.in && picked.i === at.i ? ' picked' : ''}` });
  if (item) {
    b.append(icon(item.kind));
    b.style.setProperty('--c', colorOf(item));
    if (item.up) b.append(element('em', {}, `+${item.up}`));
    if (!wields(sim.hero.cls, item)) b.classList.add('not');
    if (at.in !== 'gear' && at.in !== 'mate' && better(sim.hero, item)) b.append(element('i', { className: 'up' }, '▲'));
    b.title = item.name;
    b.setAttribute('aria-label', `${item.name}, ${RARITY[item.rarity].name}`);
    b.onclick = () => {
      // Pressing twice does the first thing the item is for, where that costs nothing. The bag is drawn afresh in between, so the browser's own double click is no help.
      const now = performance.now(), again = twice.in === at.in && twice.i === at.i && twice.item === item && now - twice.at < 450;
      twice = { ...at, item, at: again ? 0 : now };
      picked = at.in === 'scales' ? { in: 'bag', i: sim.hero.bag.indexOf(item) } : at;
      drawBag();
      if (again && (shop === 'stash' || !shop) && at.in !== 'gear' && at.in !== 'mate') $('detail').querySelector('button.main:enabled')?.click();
    };
  } else { if (small) b.append(icon(at.i === 'weapon' ? sim.cls.weapon : at.i)); b.disabled = !small; b.tabIndex = -1; b.setAttribute('aria-label', small ?? 'Empty'); }
  if (small) b.append(element('small', {}, small));
  return b;
}
function wear(i) {
  const item = sim.hero.bag[i];
  if (!sim.wear(i)) { sound.play('no'); return; }
  sound.play('wear');
  picked = { in: 'gear', i: item.slot };
  drawBag();
}
// The picture of the hero is made afresh only when they look different.
let likenessOf = '', likenessNow = null;
function likeness() {
  const { gear, cls } = sim.hero, key = [cls, gear.chest?.tier, gear.weapon?.kind, gear.weapon?.tier, gear.weapon?.rarity].join();
  if (key !== likenessOf) { likenessOf = key; likenessNow = world.portrait(sim.hero, 130, 130, true); }
  return likenessNow;
}
function drawBag() {
  checkBag();
  const { hero, s } = sim;
  write('purse', `${hero.gold.toLocaleString()} gold`);
  const stats = [['Damage a second', Math.round(s.damage).toLocaleString()], ['Life', s.maxLife.toLocaleString()], ['Armour', `${s.armour.toLocaleString()} (blocks ${Math.round(s.block * 100)}%)`], ['Ward (against magic)', `${Math.round(s.ward)}%`], ['Critical', `${Math.round(s.crit)}%, +${Math.round(s.critDmg)}%`]];
  $('doll').replaceChildren(...SLOT_IDS.map(id => cell(hero.gear[id], { in: 'gear', i: id }, SLOTS[id])), likeness(), element('div', { id: 'stats' }, ...stats.map(([k, v]) => element('div', {}, element('span', {}, k), element('b', {}, v)))));
  const grid = (list, where, size) => element('div', { className: 'grid' }, ...Array.from({ length: size }, (_, i) => cell(list[i], { in: where, i })));
  const parts = [];
  if (shop === 'nell') {
    parts.push(element('h3', {}, 'For sale'), grid(hero.stock ?? [], 'stock', 7), element('h3', {}, `Parcels, ${sim.parcelCost().toLocaleString()} gold each`));
    parts.push(element('div', { className: 'row' }, ...SLOT_IDS.map(id => { const b = element('button', { disabled: hero.gold < sim.parcelCost() || hero.bag.length >= BAG }, SLOTS[id]); b.onclick = () => { const item = sim.parcel(id); if (!item) return; sound.play('drop', item); picked = { in: 'bag', i: hero.bag.length - 1 }; drawBag(); store(); }; return b; })));
  }
  if (shop === 'hobb' && (hero.melted.length || hero.found.some(id => !LEGENDS[id].set))) {
    const b = element('button', {}, `The Melting Pot (${hero.lit.length} of ${POT} burning)`);
    b.onclick = showPot;
    parts.push(element('p', {}, b));
  }
  if (shop === 'agnes') {
    // Items that have gone elsewhere since are off the scales.
    scales = scales.filter(i => hero.bag.includes(i));
    const b = element('button', { disabled: scales.length < 2, className: 'main' }, 'Swap both for another');
    b.onclick = () => { const item = sim.swap(...scales); if (!item) return; scales = []; picked = { in: 'bag', i: hero.bag.length - 1 }; sound.play('drop', item); say(setOf(item) ? `Part of a set: ${setOf(item).name}` : LEGENDS[item.legend].power, 5, item.name); drawBag(); store(); };
    parts.push(element('h3', {}, 'On the scales'), element('div', { className: 'scales' }, ...[0, 1].map(i => cell(scales[i], { in: 'scales', i })), b));
  }
  if (hero.mate && !shop) {
    // Whoever comes along, with what they were given.
    const { name, kit } = COMPANIONS[hero.mate], now = addUpMate(hero, hero.mate);
    parts.push(element('h3', {}, `${name} comes along`), element('div', { className: 'scales mate' }, ...kit.map(id => cell(hero.mates[hero.mate]?.[id], { in: 'mate', i: id }, SLOTS[id])), element('p', { className: 'base' }, `${now.life.toLocaleString()} life, ${Math.round(now.hit).toLocaleString()} damage a hit`)));
  }
  if (shop === 'stash') parts.push(element('h3', {}, 'Stash'), grid(meta.stash, 'stash', STASH));
  const tidy = element('button', { disabled: hero.bag.length < 2 }, 'Sort');
  tidy.onclick = () => { sim.sortBag(); picked = null; drawBag(); store(); };
  parts.push(element('div', { className: 'head' }, element('h3', {}, `Bag, ${hero.bag.length} of ${BAG}`), tidy), grid(hero.bag, 'bag', BAG));
  if (shop === 'hobb' || shop === 'nell') {
    const poor = hero.bag.filter(i => i.rarity < 2), b = element('button', { disabled: !poor.length }, `Sell all plain and magic items (${poor.reduce((n, i) => n + worthOf(i), 0).toLocaleString()} gold)`);
    b.onclick = () => { for (let i = hero.bag.length - 1; i >= 0; i--) if (hero.bag[i].rarity < 2) sim.sell(i); sound.play('gold'); picked = null; drawBag(); store(); };
    parts.push(element('p', {}, b));
    if (sim.sold?.length) parts.push(element('h3', {}, 'Just sold'), grid(sim.sold, 'sold', 7));
  }
  $('holds').replaceChildren(...parts);
  drawDetail();
}
function drawDetail() {
  const { hero, cls } = sim, item = itemAt(picked), out = [], redo = () => { drawBag(); store(); storeMeta(); };
  const act = (text, go, { off = false, main = false } = {}) => { const b = element('button', { disabled: off, className: main ? 'main' : '' }, text); b.onclick = go; return b; };
  if (!item) { $('detail').replaceChildren(element('p', { className: 'base' }, shop === 'hobb' ? 'Press something you wear or carry. Hobb can sharpen it, or change one of its lines for another.' : shop === 'stash' ? 'Press an item to look at it. Press it twice to move it.' : shop === 'agnes' ? 'Put two legendary items from your bag on the scales. Agnes keeps both, and gives you one you have not found yet.' : shop === 'cuthbert' ? 'Press something you wear or carry. One stone fits in each item, and a new one takes the place of the old.' : shop ? 'Press an item to look at it.' : 'Press an item to look at it. Press it twice to wear it.')); return; }
  const legend = item.legend && LEGENDS[item.legend], mine2 = wields(hero.cls, item), set = setOf(item);
  $('detail').style.setProperty('--c', colorOf(item));
  out.push(element('h3', {}, item.name + (item.up ? ` +${item.up}` : '')), element('p', { className: 'base' }, `${set ? 'Set piece,' : RARITY[item.rarity].name} ${item.base}, level ${item.level}`));
  if (item.hit) out.push(element('p', {}, `${Math.round(finer(item, item.hit)).toLocaleString()} damage a hit${WEAPONS[item.kind].speed === 1 ? '' : WEAPONS[item.kind].speed < 1 ? ', slow' : ', fast'}`));
  if (WEAPONS[item.kind]?.about) out.push(element('p', { className: 'base' }, WEAPONS[item.kind].about));
  if (item.armour) out.push(element('p', {}, `${Math.round(finer(item, item.armour)).toLocaleString()} armour`));
  const forge = shop === 'hobb' && picked.in !== 'stock' && picked.in !== 'sold', price = reforgeCost(item);
  item.mods.forEach((m, i) => {
    const line = element('p', { className: 'mod' }, modText(item, m, hero.cls));
    if (!forge) { out.push(line); return; }
    out.push(element('div', { className: 'modrow' }, line, act('Change', () => { if (sim.reforge(item, i)) { sound.play('smith'); redo(); } }, { off: hero.gold < price })));
  });
  if (item.gem) { const line = element('p', { className: 'mod' }, `◆ ${GEMS[item.gem].name}: ${modText(item, gemMod(item), hero.cls)}`); line.style.color = GEMS[item.gem].color; out.push(line); }
  if (shop === 'cuthbert' && picked.in !== 'stock') {
    const cost = gemCost(item);
    out.push(element('p', { className: 'base' }, `A stone costs ${cost.toLocaleString()} gold.`), element('div', { className: 'stones' }, ...Object.entries(GEMS).map(([id, g]) => { const b = act(`${g.name}: ${modText(item, gemMod({ ...item, gem: id }), hero.cls)}`, () => { if (sim.setGem(item, id)) { sound.play('smith'); redo(); } }, { off: item.gem === id || hero.gold < cost }); b.style.setProperty('--c', g.color); return b; })));
  }
  if (forge && item.mods.length) out.push(element('p', { className: 'base' }, `Changing a line costs ${price.toLocaleString()} gold.`));
  if (set) {
    // What the set does, brighter for each part that is on now.
    const all = Object.keys(set.pieces), worn = all.filter(slot => hero.gear[slot]?.legend === `${legend.set}_${slot}`), of = (n, text) => element('p', { className: worn.length >= n ? 'good' : 'base' }, `${n} pieces: ${text}`);
    out.push(element('p', { className: 'power' }, `${set.name}, ${worn.length} of ${all.length} worn`), of(2, set.two.text), of(all.length, set.all.text), element('p', { className: 'base' }, all.map(slot => `${worn.includes(slot) ? '✓ ' : ''}${set.pieces[slot]}`).join(', ')), element('p', { className: 'about' }, legend.about));
  } else if (legend) out.push(element('p', { className: 'power' }, legend.power), element('p', { className: 'about' }, legend.about));
  const kit = hero.mate && !shop && COMPANIONS[hero.mate].kit.includes(item.slot) ? COMPANIONS[hero.mate] : null;
  if (!mine2) out.push(element('p', { className: 'bad' }, `Not for a ${cls.name}.`));
  else if (picked.in !== 'gear' && picked.in !== 'mate') {
    const c = compare(hero, item), line = (name, v) => element('p', { className: v > 0.05 ? 'good' : v < -0.05 ? 'bad' : '' }, Math.abs(v) < 0.05 ? `${name}: no change` : `${name} ${pct(v)}`);
    const box = element('div', { className: 'versus' }, element('p', { className: 'base' }, hero.gear[item.slot] ? `Instead of ${hero.gear[item.slot].name}` : 'You wear nothing there'), line('Damage', c.damage), line('Toughness', c.tough));
    if (hero.gear[item.slot] && setOf(hero.gear[item.slot])) box.append(element('p', { className: 'bad' }, 'You would take off a piece of a set.'));
    else if (hero.gear[item.slot]?.legend && !hero.lit.includes(hero.gear[item.slot].legend)) box.append(element('p', { className: 'bad' }, 'You would lose a legendary power.'));
    out.push(box);
  }
  if (kit && picked.in !== 'gear') {
    // What a companion makes of it, against what they have.
    const own = hero.mates[hero.mate]?.[item.slot], help = mateHelp(item, hero.lvl) * 100, more = help - (own ? mateHelp(own, hero.lvl) * 100 : 0);
    out.push(element('p', { className: picked.in === 'mate' ? '' : more > 0.5 ? 'good' : 'base' }, `For ${kit.name}: +${Math.round(help)}% damage and life${own && own !== item ? `, now +${Math.round(mateHelp(own, hero.lvl) * 100)}%` : ''}`));
  }
  const row = element('div', { className: 'row' });
  if (picked.in === 'mate') row.append(act('Take back', () => { if (sim.takeBack(picked.i)) { sound.play('wear'); picked = null; redo(); } }, { off: hero.bag.length >= BAG }));
  else if (picked.in === 'bag') {
    if (kit) row.append(act(`Give to ${kit.name.replace(/^The/, 'the')}`, () => { if (sim.give(picked.i)) { sound.play('wear'); picked = { in: 'mate', i: item.slot }; redo(); } }));
    if (shop === 'agnes' && item.legend) { const on = scales.includes(item); row.append(act(on ? 'Take off the scales' : 'Put on the scales', () => { scales = on ? scales.filter(i => i !== item) : [...scales, item]; drawBag(); }, { off: !on && scales.length > 1, main: true })); }
    if (shop === 'hobb' && meltable(hero, item)) row.append(act(`Melt it down and keep the power for ${meltCost(item).toLocaleString()}`, () => { if (sim.melt(picked.i)) { sound.play('smith'); picked = null; redo(); showPot(); } }, { off: hero.gold < meltCost(item) }));
    if (mine2) row.append(act('Wear', () => { wear(picked.i); store(); }, { main: !shop }));
    if (shop === 'hobb' || shop === 'nell') row.append(act(`Sell for ${worthOf(item).toLocaleString()}`, () => { sim.sell(picked.i); sound.play('gold'); picked = null; redo(); }, { main: true }));
    else if (shop === 'stash') row.append(act('Put in the stash', () => { meta.stash.push(...hero.bag.splice(picked.i, 1)); picked = null; redo(); }, { off: meta.stash.length >= STASH, main: true }));
    else row.append(act('Drop', () => { sim.discard(picked.i); picked = null; redo(); }));
  } else if (picked.in === 'gear') row.append(act('Take off', () => { if (sim.doff(picked.i)) { sound.play('wear'); picked = null; redo(); } }, { off: hero.bag.length >= BAG }));
  else if (picked.in === 'stash') row.append(act('Take', () => { hero.bag.push(...meta.stash.splice(picked.i, 1)); picked = null; redo(); }, { off: hero.bag.length >= BAG, main: true }));
  else if (picked.in === 'sold') row.append(act(`Buy back for ${worthOf(item).toLocaleString()}`, () => { if (sim.regret(picked.i)) { sound.play('gold'); picked = null; redo(); } }, { off: hero.gold < worthOf(item) || hero.bag.length >= BAG, main: true }));
  else row.append(act(`Buy for ${sim.priceOf(item).toLocaleString()}`, () => { if (sim.buy(picked.i)) { sound.play('gold'); picked = null; redo(); } }, { off: hero.gold < sim.priceOf(item) || hero.bag.length >= BAG, main: true }));
  if (forge) row.append(act(item.up >= UP_MAX ? 'As good as it gets' : `Sharpen to +${item.up + 1} for ${upCost(item).toLocaleString()}`, () => { if (sim.temper(item)) { sound.play('smith'); redo(); } }, { off: item.up >= UP_MAX || hero.gold < upCost(item) }));
  out.push(row);
  $('detail').replaceChildren(...out);
}
$('bagButton').onclick = () => showBag();

// ---- skills ----
function showSkills() { drawSkills(); open('skills'); }
function drawSkills() {
  const { hero, cls } = sim, n = sim.points;
  write('skillPoints', n ? plural(n, 'point') : '');
  const plus = (id, off, name) => { const b = element('button', { className: `plus${off ? '' : ' main'}`, disabled: off }, '+'); b.setAttribute('aria-label', `One more rank of ${name}`); b.onclick = () => { if (sim.learn(id)) { sound.play('take'); drawSkills(); refresh(); store(); } }; return b; };
  const cards = cls.skills.map((s, i) => {
    const own = hero.ranks[s.id] ?? 0, rank = sim.rank(i), known = sim.knows(i), more = element('div');
    const facts = factsOf(i);
    const card = element('section', { className: `card${known ? '' : ' locked'}` }, icon(s.id), element('div', {}, element('h3', {}, s.name), element('p', {}, known ? `Rank ${rank}${facts ? `. ${facts}` : ''}` : `From level ${UNLOCK[i]}`)), plus(s.id, n < 1 || own >= RANK_MAX || !known, s.name), more);
    more.append(element('p', {}, s.about));
    s.twists.forEach(([name, about], k) => { const b = element('button', { className: `twist${own >= TWIST_AT && hero.twist[s.id] === k ? ' on' : ''}`, disabled: own < TWIST_AT }, element('b', {}, `${name}. `), about); b.onclick = () => { hero.twist[s.id] = k; drawSkills(); store(); }; more.append(b); });
    if (own < TWIST_AT && known) more.append(element('p', {}, `${plural(TWIST_AT - own, 'more point')} to choose one of these.`));
    if (i && known) { const b = element('button', { className: 'keys', disabled: hero.right === i }, hero.right === i ? 'On the right mouse button' : 'Put on the right mouse button'); b.onclick = () => { hero.right = i; drawSkills(); store(); }; more.append(b); }
    return card;
  });
  const traits = cls.traits.map(t => {
    const own = hero.ranks[t.id] ?? 0, amount = v => `${+(v * t.v).toFixed(1)}${t.about}`;
    return element('section', { className: 'card trait' }, element('div', {}, element('h3', {}, t.name), element('p', {}, own ? `Rank ${own}: ${amount(own)}` : `Each rank: ${amount(1)}`)), plus(t.id, n < 1 || own >= RANK_MAX, t.name));
  });
  $('skillsBody').replaceChildren(...cards, ...traits);
}
$('skillsButton').onclick = showSkills;

// ---- the pot, and those who were saved ----
function showPot() {
  const { hero } = sim, all = Object.entries(LEGENDS).filter(([, l]) => !l.set && (l.for ?? hero.cls) === hero.cls).sort(([a], [b]) => hero.melted.includes(b) - hero.melted.includes(a));
  write('potCount', `${hero.lit.length} of ${POT} burning`);
  $('potBody').replaceChildren(...all.map(([id, l]) => {
    const got = hero.melted.includes(id), on = hero.lit.includes(id), known = got || hero.found.includes(id);
    const b = element(got ? 'button' : 'section', { className: `find${got ? '' : ' none'}${on ? ' on' : ''}` }, icon(l.slot === 'weapon' ? l.kind ?? sim.cls.weapon : l.slot), element('div', {}, element('h3', {}, known ? l.name : 'Not found yet'), element('p', {}, known ? l.power : SLOTS[l.slot]), ...(on ? [element('b', {}, 'Burning')] : got && hero.lit.length >= POT ? [element('small', {}, 'Put another out first')] : [])));
    if (got) { b.disabled = !on && hero.lit.length >= POT; b.setAttribute('aria-pressed', on); b.onclick = () => { if (sim.light(id)) { sound.play('smith'); showPot(); drawBag(); store(); } }; }
    return b;
  }));
  open('pot');
}
// A person who offers a list of things.
function offer(id, rows) {
  write('maudTitle', PEOPLE[id].name);
  write('maudSay', `“${PEOPLE[id].lines ? lineOf(id) : PEOPLE[id].say}”`);
  tell('maudNews', id);
  $('maudBody').replaceChildren(...rows);
  open('maud');
}
const choice = (text, small, go, more) => { const b = element('button', more ?? {}, text, element('small', {}, small)); b.onclick = go; return b; };
function showWat() {
  const { hero } = sim;
  offer('wat', Object.entries(BREWS).map(([id, b]) => choice(`${b.name}${hero.brew === id ? ' ✓' : ''}`, b.about, () => { hero.brew = id; sound.play('drink'); store(); showWat(); }, { className: hero.brew === id ? 'main' : '' })));
}
// Who comes along.
function showFire() {
  const { hero } = sim;
  write('maudTitle', 'By the fire');
  write('maudSay', 'Who comes with you? You can give them things from your bag.');
  tell('maudNews', 'fire');
  const pick = id => () => { sim.setMate(id); sound.play(id ? 'take' : 'press'); store(); showFire(); };
  $('maudBody').replaceChildren(...Object.entries(COMPANIONS).map(([id, c]) => {
    const can = canCome(hero, id), on = hero.mate === id;
    return choice(`${can ? c.name : 'Somebody else'}${on ? ' ✓' : ''}`, can ? c.about : `${c.hint}.`, pick(id), { disabled: !can, className: on ? 'main' : '' });
  }), choice(`Nobody${hero.mate ? '' : ' ✓'}`, 'You go alone', pick(null), { className: hero.mate ? '' : 'main' }));
  open('maud');
}
const today = () => { const d = new Date(); return [d.getFullYear(), ...[d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0'))].join('-'); };
const jobText = j => JOBS[j.k].text.replace('#', j.n).replace('@', j.foe ? FOES[j.foe].name : '');
function showIda() {
  const { hero } = sim;
  sim.postJobs();
  offer('ida', hero.jobs.map((j, i) => {
    const done = j.got >= j.n, full = hero.bag.length >= BAG, where = j.foe ? `Found in ${FLOORS.filter(f => f.foes.includes(j.foe)).map(f => f.name.replace(/^The/, 'the')).join(' and ')}. ` : '';
    const pay = `${sim.payOf(j).toLocaleString()} gold and something rare`;
    const row = element('div', { className: 'slot' }, !done ? element('div', { className: 'job' }, jobText(j), element('small', {}, `${where}${j.got} of ${j.n}. Pays ${pay}`)) : choice(jobText(j), full ? 'Done, but your bag is full' : `Done. Press for ${pay}`, () => {
      const item = sim.claim(i);
      if (item) { sound.play('gold'); $('maud').close(); say('It is in your bag.', 4, item.name); store(); }
    }, { disabled: full, className: 'main pay' }));
    if (!done) row.append(choice('Other', 'work', () => { sim.otherJob(i); store(); showIda(); }));
    return row;
  }));
}

// ---- waystone, Sister Maud ----
function showWay() {
  const { hero, here } = sim, rows = [{ f: -1, name: 'Low Tolling', info: 'The village' }, ...FLOORS.slice(0, hero.deep + 1).map((d, f) => ({ f, name: d.name, info: `Floor ${f + 1}${sim.floors[f]?.beaten ? ', boss beaten' : ''}${Object.keys(LOST).some(id => LOST[id].floor === f && !hero.saved.includes(id)) ? '. Somebody is lost here' : ''}` }))];
  if (sim.floors.night) rows.push({ f: 'night', name: sim.floors.night.night.day ? 'Today\'s Round' : 'The Night Round', info: `Depth ${sim.floors.night.night.depth}` });
  $('wayBody').replaceChildren(...rows.map(r => { const b = element('button', { disabled: r.f === here.key }, r.name, element('small', {}, r.f === here.key ? 'You are here' : r.info)); b.onclick = () => { $('way').close(); travel(() => sim.enter(r.f, r.f < 0 ? undefined : 'way')); }; return b; }));
  tell('wayNews', here.key < 0 ? 'way' : null);
  open('way');
}
function showMaud() {
  const { hero } = sim;
  const rows = [];
  const add = (...a) => rows.push(choice(...a));
  if (Object.keys(hero.ranks).length) add('Forget what you learned', 'Take back all skill points, for free', () => { sim.unlearn(); $('maud').close(); showSkills(); refresh(); store(); });
  const best = o => Object.entries(o).map(([id, n]) => `${CLASSES[id].name} ${n}`).join(', '), { night } = sim.floors.night ?? {};
  if (hero.lvl >= DAY.level) {
    const d = today(), done = meta.day?.d === d ? best(meta.day.best) : '', paid = hero.day?.d === d && hero.day.paid;
    add('Walk today\'s round', `The same floors for everyone, today only. The foes are about your own level at first.${paid ? '' : ` Beat depth ${DAY.prize} for a legendary item.`}${done ? ` Deepest today: ${done}` : ''}`, () => { $('maud').close(); travel(() => sim.startNight(1, d)); });
  }
  if (night) add(`Go back to ${night.day ? 'today\'s round' : 'the Night Round'}, depth ${night.depth}`, 'As you left it', () => { $('maud').close(); travel(() => sim.enter('night')); });
  if (hero.beaten) {
    const round = d => { $('maud').close(); travel(() => sim.startNight(d)); }, from = Math.floor(hero.night / 5) * 5 + 1, far = best(meta.nights);
    add('Begin the Night Round', `Floors without end, each with a twist. It is over when you fall.${far ? ` Deepest so far: ${far}` : ''}`, () => round(1));
    if (from > 1) add(`Begin the Night Round at depth ${from}`, 'You have been further than this', () => round(from));
  }
  const toll = n => { $('maud').close(); travel(() => sim.setToll(n)); };
  if (hero.top > hero.toll) add(`Wait for the ${TOLL_NAMES[hero.toll]}`, 'The bell rings again. The dead are far stronger, and so is what they carry', () => toll(hero.toll + 1));
  if (hero.beaten >= hero.toll || hero.downed) add(`Begin the ${TOLL_NAMES[hero.toll - 1]} again`, 'All the floors fresh, from the top', () => toll(hero.toll));
  if (hero.toll > 1) add(`Go back to the ${TOLL_NAMES[hero.toll - 2]}`, 'Easier, with poorer finds', () => toll(hero.toll - 1));
  offer('maud', rows);
}

// ---- menu, the end, and the rest ----
$('menuButton').onclick = () => { drawModes('menuMode', sim.hero.mode, setMode); open('menu'); };
$('homeButton').onclick = goHome;
$('findsButton').onclick = () => {
  const { hero } = sim, all = Object.entries(LEGENDS).filter(([, l]) => !l.for || l.for === hero.cls);
  write('findsCount', `${all.filter(([id]) => hero.found.includes(id)).length} of ${all.length}`);
  $('findsBody').replaceChildren(...all.map(([id, l]) => {
    const got = hero.found.includes(id);
    return element('section', { className: `find${got ? '' : ' none'}` }, icon(l.slot === 'weapon' ? l.kind ?? sim.cls.weapon : l.slot), element('div', {}, element('h3', {}, got ? l.name : 'Not found yet'), element('p', {}, l.set ? `${SLOTS[l.slot]}, ${SETS[l.set].name}` : got ? l.power : SLOTS[l.slot])));
  }));
  open('finds');
};
const soundText = () => { for (const id of ['sound', 'soundTitle']) write(id, meta.sound ? 'Sound: on' : 'Sound: off'); };
for (const id of ['sound', 'soundTitle']) $(id).onclick = () => { meta.sound = !meta.sound; sound.setOn(meta.sound); soundText(); storeMeta(); };
soundText();
const wishes = () => { sound.tunes = meta.music; write('music', meta.music ? 'Music: on' : 'Music: off'); write('shake', meta.shake ? 'Shaking view: on' : 'Shaking view: off'); write('plain', meta.plain ? 'Names of plain items: on' : 'Names of plain items: off'); if (world) world.still = !meta.shake; };
for (const id of ['music', 'shake', 'plain']) $(id).onclick = () => { meta[id] = !meta[id]; wishes(); storeMeta(); };
wishes();
$('toTitle').onclick = () => { store(); $('menu').close(); showTitle(); };
$('rise').onclick = () => {
  $('fallen').close();
  travel(() => { const lost = sim.rise(); if (lost) say(`You lost ${lost.toLocaleString()} gold.`); });
};
$('gentler').onclick = () => { setMode('gentle'); $('gentler').hidden = true; queue.unshift(() => 'Gentle it is. You can change that in the menu.'); $('rise').onclick(); };
function showFallen() {
  const { night } = sim.here, cost = sim.mode.toll ? ' A tenth of your gold stays below.' : '';
  // After a few falls in one place, a gentler game is offered.
  $('gentler').hidden = !!night || sim.hero.mode === 'gentle' || sim.here.falls < 3;
  if (night) {
    write('fallenText', `${killer ? `${killer} got you` : 'The night got you'} at depth ${night.depth}. That is the end of this round. ${night.day ? 'You can try today\'s again.' : sim.hero.night ? `The deepest floor you have beaten is ${sim.hero.night}.` : ''}${cost}`);
    open('fallen');
    return;
  }
  const f = sim.here.map.floor, help = Math.round(sim.mercy * 100);
  write('fallenText', `${killer ? `${killer} got you` : 'The dungeon got you'} on floor ${f + 1}, ${FLOORS[f].name}.${cost ? `${cost} Nothing else does.` : ' You lose nothing.'}${help ? ` Next time on this floor you deal ${help}% more damage and take ${help}% less.` : ''}`);
  open('fallen');
}
function showWon() {
  const { hero } = sim, hours = Math.floor(hero.time / 3600), minutes = Math.floor((hero.time % 3600) / 60);
  write('wonText', hero.toll === 1 ? 'The Ringer falls, and lets go of the rope. Under the hood is nobody at all. For the first time in a week you can hear the wind in the grass, a very long way up.' : `The ${TOLL_NAMES[hero.toll - 1]} is over. The Ringer falls again. It looked a little more like you this time.`);
  $('wonBody').replaceChildren(element('p', { className: 'lead' }, `${CLASSES[hero.cls].name}, level ${hero.lvl}. ${plural(hero.kills, 'kill')}, ${plural(hero.deaths, 'fall')}, ${hours ? `${plural(hours, 'hour')} and ` : ''}${plural(minutes, 'minute')}. ${hero.found.length} of ${Object.values(LEGENDS).filter(l => !l.for || l.for === hero.cls).length} legendary items found.`), element('p', {}, hero.toll < TOLL_MAX ? 'Sister Maud can hear it starting again, and has something for you to do at night. Talk to her when you want a harder time of it.' : 'There is no harder toll than this one.'));
  open('won');
}
$('reload').onclick = () => location.reload();
window.addEventListener('storage', e => {
  if (!playing || e.key !== `dead-ringer-${slot}` || e.newValue === mine) return;
  playing = false;
  letGo();
  open('elsewhere');
});
window.addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });

// ---- the loop ----
let beats = 0, saveIn = 5, slowIn = 0;
function tick(dt) {
  if (!world || !sim) return;
  if (going) { const go = going; going = null; letGo(); go(); drain(); refresh(); return; }
  const live = playing && !dialogOpen();
  if (live) {
    world.pace(dt);
    order(dt);
    // Long steps would let quick things pass through each other.
    // Time drags for a moment at a heavy blow, and when a boss falls.
    const pace = lull > 0 ? 0.25 : 1;
    lull -= dt;
    for (let left = dt * pace; left > 1e-6 && !going; left -= 1 / 60) sim.step(Math.min(left, 1 / 60));
    drain();
    if ((saveIn -= dt) <= 0) { saveIn = 5; store(); }
    if (wonIn > 0 && (wonIn -= dt) <= 0) showWon();
    if (diedIn > 0 && (diedIn -= dt) <= 0) showFallen();
    if (lastFoeFor > 0) lastFoeFor -= dt;
    if (sayLeft <= -0.4 && queue.length) say(queue.shift()(), 5);
  }
  if (sayLeft > -1) { const was = sayLeft; sayLeft -= dt; if (was > 0 && sayLeft <= 0) $('say').classList.remove('on'); }
  if (live && !sim.me.dead) {
    const boss = lastFoe?.boss && lastFoe.awake && !lastFoe.dead, low = sim.me.life < sim.s.maxLife * 0.3;
    if ((boss || low) && (beatIn -= dt) <= 0) { beatIn = boss && lastFoe.angry ? 0.5 : 0.72; beats++; if (boss) sound.play('drum', { angry: lastFoe.angry, off: beats % 4 === 0 }); if (low && beats % 2) sound.play('heart'); }
  }
  const foe = lastFoe?.boss && lastFoe.awake && !lastFoe.dead && !sim.me.dead && playing ? lastFoe : null;
  sound.music(foe ? (foe.angry ? 2 : 1) : 0);
  world.draw(sim, live || !playing ? dt * (live && lull > 0 ? 0.4 : 1) : 0);
  red = Math.max(0, red - dt * 1.6);
  const low = playing && !sim.me.dead && sim.me.life < sim.s.maxLife * 0.3 ? 0.35 + Math.sin(world.time * 5) * 0.12 : 0;
  $('red').style.opacity = Math.max(red * 0.7, low).toFixed(2);
  if (playing) { drawLabels(); bars(); }
  if ((slowIn -= dt) <= 0) { slowIn = 0.15; if (playing) { refresh(); drawMap(); } }
}
if (world) {
  new ResizeObserver(() => { world.resize(); if (sim) where(); }).observe($('game'));
  world.resize();
  showTitle();
  runLoop(tick);
}

// ---- controller ----
// With a controller, blows and skills go to the nearest foe, as they do on a touch screen.
usePad({
  play: () => playing && !dialogOpen(),
  left: [(x, y) => { lean = [x, y]; byPad = true; }, 'Walk'],
  right: null,
  a: [on => { byPad = true; keys[on ? 'add' : 'delete'](' '); }, 'Strike'],
  x: ['Digit1', 'Skill 1'],
  y: ['Digit2', 'Skill 2'],
  b: ['Digit3', 'Skill 3'],
  rb: ['Digit4', 'Skill 4'],
  rt: ['Digit5', 'Skill 5'],
  lb: ['KeyQ', 'Drink'],
  lt: ['KeyE', 'Use or pick up'],
  dup: ['KeyT', 'Go home'],
  ddown: ['KeyM', 'Map'],
  dleft: ['KeyI', 'Bag'],
  dright: ['KeyK', 'Skills'],
  start: ['#menuButton', 'Menu'],
});
