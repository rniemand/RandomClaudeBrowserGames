// The page: buttons, fingers, mouse and keys, hints, dialogs, the shop, saving and the main loop.
const slot = new SaveSlot('knight-mail');
// `earned` is every stamp ever earned. What is left to spend is that minus the price of what is owned,
// so two tabs can never spend the same stamps twice or lose something that was bought.
const save = { version: 1, sound: true, earned: 0, best: 0, runs: 0, owned: [], worn: [], seen: [] };

const whole = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const known = (list, ids) => (Array.isArray(list) ? ids.filter(id => list.includes(id)) : []);
const KIT_IDS = KIT.map(k => k.id), SHOP_IDS = SHOP.map(s => s.id);
function takeResults(data) {
  for (const key of ['earned', 'best', 'runs']) save[key] = Math.max(save[key], whole(data[key]));
  save.owned = [...new Set([...save.owned, ...known(data.owned, SHOP_IDS)])];
  save.seen = [...new Set([...save.seen, ...known(data.seen, Object.keys(HINTS))])];
}

// What is new is explained as it comes, once, and time slows down for it.
const HINTS = {
  footpad: ['strike', 'A footpad! Strike him'],
  brazier: ['jump', 'Fire! Jump over it'],
  beam: ['slide', 'A low sign! Slide under it'],
  barrels: ['strike', 'Barrels! Strike to smash them'],
  pit: ['jump', 'A pit! Jump over it'],
  box: ['strike', 'A letterbox! Strike as you pass to post a letter'],
  high: ['strike', 'That letterbox is high up. Jump, then strike'],
  shield: ['jump', 'Strikes bounce off shields. Jump, then slide in the air to dive on his head'],
  ogre: ['slide', 'Too big to strike! Slide between his legs'],
  archer: ['strike', 'An archer! Strike the arrow to send it back'],
  sign: ['jump', 'Two roads! Jump for the upper one, or run straight on'],
  render: [null, 'Sir Render! Answer his sword: red strike, blue jump, yellow slide'],
  open: ['strike', 'He is dizzy! Strike now'],
  late: [null, 'The later you strike, the better it pays: that is First Class'],
};
const stored = slot.read();
if (stored) {
  save.sound = stored.sound !== false;
  takeResults(stored);
  save.worn = known(stored.worn, KIT_IDS).filter(id => save.owned.includes(id)).slice(0, pocketsWith(save.owned));
}
const store = () => slot.write(save, takeResults);
const purse = () => Math.max(0, save.earned - SHOP.filter(s => save.owned.includes(s.id)).reduce((sum, s) => sum + s.cost, 0));

const sound = new Sound();
sound.on = save.sound;
sound.listen();
const world = new World($('scene'));

let run, pilot = null, spare = 0, ending = 0, banked = 0, record = 0, hint = null, hintLeft = 0;

function begin(demo = false) {
  run = new Run({ seed: Math.floor(Math.random() * 4294967296), worn: demo ? [] : save.worn, owned: demo ? [] : save.owned });
  pilot = demo ? new Pilot(run, { wobble: 0.03, bold: 0.7, seed: 3 }) : null;
  ending = 0; banked = 0; record = save.best; hint = null; hintLeft = 0; spare = 0;
  world.reset(run, demo ? 0 : save.best);
  document.body.classList.toggle('demo', demo);
  write('shout', '');
  show();
}
// Stamps count as soon as they are safe, also when the page is closed in the middle of a run.
function bank() {
  if (pilot) return;
  save.earned += run.stamps - banked;
  banked = run.stamps;
  save.best = Math.max(save.best, run.distance);
  store();
}

// ---- moves ----
const playing = () => !pilot && !run.over && !dialogOpen();
function move(name) {
  if (!playing()) return;
  run.press(name);
  if (hint?.slow) hint.slow = false;
}
for (const b of document.querySelectorAll('[data-move]')) {
  b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); move(b.dataset.move); });
  // For screen readers and switches, which do not send a pointer.
  b.addEventListener('click', e => { if (!e.detail && !e.pointerType) move(b.dataset.move); });
}
const pad = $('pad'), fingers = new Map();
pad.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) move('strike');
    else if (e.button === 2) move('jump');
    return;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, used: false });
});
pad.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
  const name = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'jump' : 'slide') : 'strike';
  // The same finger can go on, up and then down again, but one long swipe is one move.
  if (name !== f.used) { move(name); f.used = name; }
  f.x = e.clientX; f.y = e.clientY;
});
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, e => {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (f && !f.used && type === 'pointerup') move('strike');
});
document.addEventListener('contextmenu', e => { if (!dialogOpen()) e.preventDefault(); });
let scrolled = 0;
addEventListener('wheel', e => {
  if (!playing() || Math.abs(e.deltaY) < 4 || e.timeStamp - scrolled < 260) return;
  scrolled = e.timeStamp;
  move(e.deltaY > 0 ? 'slide' : 'jump');
}, { passive: true });
const KEYS = { arrowup: 'jump', w: 'jump', ' ': 'jump', arrowdown: 'slide', s: 'slide', arrowright: 'strike', d: 'strike', x: 'strike' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const key = e.key.toLowerCase();
  if (KEYS[key]) { if (!e.repeat) move(KEYS[key]); }
  else if ((key === 'escape' || key === 'p') && playing()) pause();
  else return;
  e.preventDefault();
});

// ---- what happens ----
function shout(text, kind = '') {
  const el = $('shout');
  el.textContent = text;
  el.className = '';
  void el.offsetWidth; // starts the animation again
  el.className = `go ${kind}`;
}
function happen(e) {
  world.happen(e, run);
  if (pilot) return;
  sound.play(e.type, e);
  if (e.type === 'road') shout(e.road.name);
  else if (e.type === 'challenge') shout('Sir Render!');
  else if (e.type === 'won') shout(`He surrenders! +${e.sum}`);
  else if (e.type === 'blocked') shout('Buckler gone');
  else if (e.type === 'guard') shout('Buckler back');
  else if (e.type === 'over') { ending = 1.3; bank(); }
}
function teach(id, slow = true) {
  if (hint || save.seen.includes(id)) return;
  save.seen.push(id);
  const [button, text] = HINTS[id];
  hint = { text, button, slow };
  hintLeft = 2.4;
}
function lookAhead() {
  if (hint) return;
  const t = run.things.find(o => HINTS[o.kind] && !o.gone && !save.seen.includes(o.kind) && o.x > run.x && o.x - run.x < run.speed * (o.kind === 'archer' ? 1.25 : 0.95));
  if (t) teach(t.kind);
  else if (run.duel) teach(run.duel.state === 'open' ? 'open' : 'render', run.duel.state === 'open');
  else if (run.sign && run.sign.x - run.x < run.speed * 1.4) teach('sign');
  else if (run.beaten + run.letters >= 5) teach('late', false);
}

// ---- dialogs ----
// Buttons in a dialog do nothing at first, so that the last tap of a run chooses nothing.
let opened = 0;
const tooSoon = () => performance.now() - opened < 500;
document.addEventListener('click', e => { if (dialogOpen() && tooSoon() && e.target.closest('#end, #shop')) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });

const FATE = { pit: 'You fell down a pit', brazier: 'You ran into the fire', beam: 'You ran into a low sign', barrels: 'You ran into the barrels', footpad: 'A footpad got you', shield: 'You ran into a shield', ogre: 'An ogre flattened you', archer: 'An archer got you', arrow: 'An arrow hit you', render: 'Sir Render beat you' };
const ADVICE = { pit: 'Jump just before the blue edge.', brazier: 'Blue means jump.', beam: 'Yellow means slide.', barrels: 'Red means strike.', footpad: 'Strike when he is almost upon you.', shield: 'Jump, then dive on his head.', ogre: 'Slide between his legs.', archer: 'Strike the arrow, or him, or jump over both.', arrow: 'Strike it to send it back.', render: 'Watch the colour of his sword. It may change.' };
function finish() {
  save.runs++;
  bank();
  const best = run.distance > record;
  write('endTitle', FATE[run.killer] ?? 'The end of the road');
  write('endFar', `${run.distance.toLocaleString()} m${best ? (record ? ', your best run yet!' : '') : ` (best ${record.toLocaleString()} m)`}`);
  write('endText', best && record ? `First Class ${run.firsts}, letters posted ${run.letters}, best streak ${run.bestStreak}.` : ADVICE[run.killer] ?? '');
  write('endStamps', `${plural(run.stamps, 'stamp')} earned. You have ${purse().toLocaleString()}.`);
  const next = SHOP.filter(s => !save.owned.includes(s.id)).sort((a, b) => a.cost - b.cost)[0];
  write('endNext', !next ? '' : next.cost <= purse() ? `You can buy ${next.name}: ${next.text}` : `${(next.cost - purse()).toLocaleString()} more for ${next.name}.`);
  $('end').querySelector('.toShop').classList.toggle('new', !!next && next.cost <= purse());
  open('end');
}
function open(id) {
  opened = performance.now();
  if (!$(id).open) $(id).showModal();
}
function home() {
  begin(true);
  write('record', save.best ? `Best run ${save.best.toLocaleString()} m. ${plural(purse(), 'stamp')} to spend.` : '');
  open('home');
}
function shop() {
  const pockets = pocketsWith(save.owned);
  const card = item => {
    const owned = save.owned.includes(item.id), worn = save.worn.includes(item.id), extra = !KIT_IDS.includes(item.id), short = item.cost - purse();
    const button = element('button', { disabled: owned ? extra : short > 0 }, owned ? (extra ? 'Yours' : worn ? 'Take off' : 'Wear') : `Buy for ${item.cost.toLocaleString()}`);
    button.dataset.id = item.id;
    button.setAttribute('aria-label', `${button.textContent}: ${item.name}`);
    button.addEventListener('click', () => {
      let told = '';
      if (!owned) {
        save.owned.push(item.id);
        if (!extra && save.worn.length < pockets) save.worn.push(item.id);
        sound.play('buy');
      } else if (worn) save.worn = save.worn.filter(id => id !== item.id);
      else if (save.worn.length < pockets) save.worn.push(item.id);
      else told = 'Your pockets are full. Take something off first.';
      store();
      shop();
      if (told) write('pockets', told);
      $('pockets').classList.toggle('full', !!told);
      document.querySelector(`[data-id="${item.id}"]`)?.focus();
    });
    return element('li', { className: worn || (owned && extra) ? 'worn' : owned ? 'owned' : short > 0 ? 'dear' : '' }, element('h3', {}, item.name), element('p', {}, item.text), button);
  };
  $('kit').replaceChildren(...SHOP.map(card));
  write('purse', plural(purse(), 'stamp'));
  write('pockets', `Wearing ${save.worn.length} of ${pockets}. Change it before every run if you like.`);
  $('pockets').classList.remove('full');
}
for (const b of document.querySelectorAll('.toShop')) b.addEventListener('click', () => { shop(); open('shop'); });
$('closeShop').addEventListener('click', () => $('shop').close());
$('shop').addEventListener('close', () => {
  const next = SHOP.filter(s => !save.owned.includes(s.id)).sort((a, b) => a.cost - b.cost)[0];
  if ($('end').open) { write('endStamps', `You have ${plural(purse(), 'stamp')}.`); write('endNext', next ? `Next: ${next.name}, ${next.cost.toLocaleString()} stamps.` : ''); $('end').querySelector('.toShop').classList.toggle('new', !!next && next.cost <= purse()); }
  else if ($('home').open) write('record', save.best ? `Best run ${save.best.toLocaleString()} m. ${plural(purse(), 'stamp')} to spend.` : '');
});
$('go').addEventListener('click', () => { $('home').close(); begin(); });
$('again').addEventListener('click', () => { $('end').close(); begin(); });
$('toHome').addEventListener('click', () => { $('end').close(); home(); });
// These need an answer. Browsers let a second Escape through all the same, so they open again.
for (const id of ['home', 'end']) {
  $(id).addEventListener('cancel', e => e.preventDefault());
  $(id).addEventListener('close', () => { if ((pilot || run.over) && !dialogOpen()) $(id).showModal(); });
}
function pause() {
  const running = !pilot && !run.over;
  write('menuTitle', running ? 'Paused' : 'How to play');
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  $('leave').hidden = !running;
  open('menu');
}
$('pauseButton').addEventListener('click', () => { if (playing()) pause(); });
$('helpButton').addEventListener('click', pause);
$('closeMenu').addEventListener('click', () => $('menu').close());
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
});
$('leave').addEventListener('click', () => {
  save.runs++;
  bank();
  $('menu').close();
  home();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  bank();
  if (playing()) pause();
});
addEventListener('pagehide', bank);
addEventListener('blur', () => fingers.clear());

// ---- the loop ----
const STEP = 1 / 60;
function tick(dt) {
  const still = dialogOpen() && !(pilot && !$('menu').open && !$('shop').open);
  if (!still) {
    // A new danger comes in slow motion until something is pressed.
    const pace = hint?.slow ? 0.3 : 1;
    spare = Math.min(0.1, spare + dt * pace);
    while (spare >= STEP) {
      spare -= STEP;
      pilot?.play();
      run.step(STEP);
    }
    for (const e of run.events) happen(e);
    run.events.length = 0;
    if (!pilot && !run.over) {
      if (hint && (hintLeft -= dt * (hint.slow ? 0.6 : 1)) <= 0) hint = null;
      lookAhead();
      sound.tune(dt * pace, run.speed, !!run.duel);
    }
  }
  world.draw(run, still ? 0 : dt * (hint?.slow ? 0.3 : 1) * (run.slow > 0 ? 0.6 : 1));
  if (!pilot) show();
  if (still || !run.over) return;
  if (pilot) begin(true);
  else if (ending > 0 && (ending -= dt) <= 0) finish();
}
let heartsShown = '';
function show() {
  const hearts = `${run.hearts} of ${run.maxHearts}${run.guard ? ', and a buckler' : ''}`;
  if (hearts !== heartsShown) {
    heartsShown = hearts;
    $('hearts').setAttribute('aria-label', `Hearts: ${hearts}`);
    $('hearts').replaceChildren(...Array.from({ length: run.maxHearts }, (_, i) => element('i', { className: i < run.hearts ? 'full' : '' })), ...(run.guard ? [element('i', { className: 'guard' })] : []));
  }
  $('far').firstElementChild.textContent = `${run.distance.toLocaleString()} m`;
  $('far').lastElementChild.textContent = run.streak > 1 ? `Streak ${run.streak}` : '';
  $('stamps').children[1].textContent = run.stamps.toLocaleString();
  $('stamps').lastElementChild.textContent = run.times * run.road.pay > 1 ? `×${run.times * run.road.pay}` : '';
  const { sign } = run, fork = $('fork');
  if (sign && fork.sign !== sign) {
    fork.sign = sign;
    for (const [p, road] of [[fork.children[0], sign.up], [fork.children[1], sign.on]]) {
      p.children[1].textContent = road.name;
      p.children[2].textContent = road.text;
      p.children[3].textContent = `Stamps ×${road.pay}`;
    }
  }
  fork.hidden = !sign || run.over;
  write('say', run.over ? '' : hint?.text ?? '');
  for (const b of document.querySelectorAll('[data-move]')) b.classList.toggle('now', !!hint && hint.button === b.dataset.move);
}
addEventListener('resize', () => world.resize());
home();
runLoop(tick);

// ---- controller ----
usePad({
  play: playing,
  left: ['arrows', 'Up jumps, down slides, right strikes'],
  right: null,
  a: ['KeyW', 'Jump'],
  b: ['KeyS', 'Slide'],
  x: ['KeyD', 'Strike'],
  start: ['KeyP', 'Menu'],
});
