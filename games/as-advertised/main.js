// The page: fingers and keys, dialogs, saving and the main loop.
const KEY = 'as-advertised';
const slot = new SaveSlot(KEY);
const fresh = () => ({ version: 1, sound: true, coins: 0, level: 1, ups: noUps(), best: {} });
let save = fresh();
// Takes over a stored save, checking every value.
const adopt = data => {
  const whole = (v, low, high) => Number.isFinite(v) ? Math.max(low, Math.min(high, Math.floor(v))) : low;
  save = fresh();
  if (!data) return;
  save.sound = data.sound !== false;
  save.coins = whole(data.coins, 0, 1e15);
  save.level = whole(data.level, 1, 9999);
  for (const u of UPS) save.ups[u.id] = whole(data.ups?.[u.id], 0, u.max);
  if (data.best && typeof data.best === 'object') for (const [level, count] of Object.entries(data.best)) {
    if (/^[1-9]\d{0,3}$/.test(level) && Number.isInteger(count) && count > 0) save.best[level] = Math.min(MOST, count);
  }
};
adopt(slot.read());
const store = () => slot.write(save);

const sound = new Sound();
sound.on = save.sound;
sound.listen();

let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('game').hidden = true;
  $('noScene').hidden = false;
}

let run, pilot = null, ending = 0, spare = 0, keys = new Set(), moved = 0;
let chosen = save.level; // the level the big button starts

function begin(number, demo = false) {
  run = new Run(number, demo ? { ...noUps(), start: 4 } : save.ups, Math.floor(Math.random() * 1e9));
  pilot = demo ? new Pilot(run, 0.2) : null;
  ending = 0;
  world.reset(run);
  document.body.classList.toggle('demo', demo);
  $('pops').replaceChildren();
  write('levelText', `Level ${number}`);
  $('hand').hidden = demo || moved > 60;
  $('bossBar').hidden = true;
}

// ---- moving ----
const pad = $('pad');
let finger = null;
pad.addEventListener('pointerdown', e => {
  if (finger !== null || pilot) return;
  finger = e.pointerId;
  pad.setPointerCapture(e.pointerId);
  pad.lastX = e.clientX;
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  // The squad goes a little further than the finger, so that no lane is out of a thumb's reach.
  const a = world.spot(run.x, 0, 0).x, b = world.spot(run.x + 1, 0, 0).x;
  const by = e.clientX - pad.lastX;
  pad.lastX = e.clientX;
  run.goal = Math.max(-EDGE, Math.min(EDGE, run.goal + by / Math.max(8, b - a) * 1.5));
  haveMoved(Math.abs(by));
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, e => { if (e.pointerId === finger) finger = null; });
const haveMoved = by => {
  moved += by;
  if (moved > 60) $('hand').hidden = true;
};
const SIDE = { a: -1, arrowleft: -1, d: 1, arrowright: 1 };
addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (SIDE[key] && !dialogOpen()) {
    keys.add(key);
    e.preventDefault();
  } else if ((key === 'escape' || key === 'p') && !dialogOpen()) {
    e.preventDefault();
    pause();
  }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

// ---- what happens ----
const POPS = 7;
function pop(text, kind) {
  const at = world.spot(run.x, 2, 0);
  const el = element('b', { className: kind }, text);
  el.style.left = `${at.x + (Math.random() - 0.5) * 40}px`;
  el.style.top = `${at.y - 30}px`;
  el.addEventListener('animationend', () => el.remove());
  $('pops').append(el);
  while ($('pops').children.length > POPS) $('pops').firstChild.remove();
}
function happen(e) {
  world.happen(e, run);
  if (pilot) return;
  sound.play(e.type, e.type === 'shot' ? run : e);
  if (e.type === 'sign') pop(e.text, e.good ? (e.op === 'gun' ? 'gun' : e.change >= 50 ? 'big' : '') : 'bad');
  else if (e.type === 'door') pop('OPEN!', 'big');
  else if (e.type === 'boss') $('bossBar').hidden = false;
  else if (e.type === 'won' || e.type === 'lost') ending = e.type === 'won' ? 1.8 : 1.2;
}
// The first level explains itself a step at a time. After that there is the caption of the level.
function caption() {
  if (pilot) return '';
  if (run.boss.out) return run.over ? '' : 'Move out of the red circles!';
  if (run.number > 1 || save.level > 1) return run.time < 7 ? run.level.say : '';
  if (run.lanes[1].door > 0) return run.count < 14 ? 'Walk into the +1 signs' : 'Now shoot the 666 barrier!';
  return run.most < 300 ? 'Pick +99 gates' : 'Stand in the middle and shoot!';
}

// ---- after a level ----
const LOST = ['The advert made it look easy', 'Exactly like the advert', 'So close! (It was not)', 'Even the advert did better', 'You had one job'];
const WON = ['As advertised!', 'Better than the advert', 'Are you a genius?', 'So satisfying', 'You are the 1%'];
function finish() {
  const won = run.over === 'won', coins = run.coins(), { number } = run;
  save.coins += coins;
  if (won) {
    save.best[number] = Math.max(save.best[number] ?? 0, run.count);
    save.level = Math.max(save.level, number + 1);
    chosen = number + 1;
  } else chosen = number;
  store();
  const say = won ? WON : LOST;
  write('homeTitle', say[Math.floor(Math.random() * say.length)]);
  write('homeText', won
    ? `Level ${number} done, with ${plural(run.count, 'soldier')} left.`
    : `You got ${Math.floor(run.progress * 100)}% of the way through level ${number}, with a squad of ${run.most.toLocaleString()} at best. Upgrades are for ever.`);
  write('earned', `+${coins.toLocaleString()}`);
  home();
}
function home() {
  fillHome();
  document.body.classList.toggle('first', !save.best[1] && !save.coins && !Object.values(save.ups).some(Boolean));
  if (!$('home').open) $('home').showModal();
  $('home').scrollTop = 0;
  $('play').focus({ preventScroll: true });
}
function fillHome() {
  $('coins').querySelector('b').textContent = save.coins.toLocaleString();
  const cards = $('cards');
  if (!cards.children.length) for (const u of UPS) {
    const card = element('button', {}, element('b', {}, u.name), element('small'), element('span', { className: 'price' }));
    card.addEventListener('click', () => {
      const cost = upCost(u, save.ups[u.id]);
      if (save.ups[u.id] >= u.max || save.coins < cost) return;
      save.coins -= cost;
      save.ups[u.id]++;
      store();
      sound.play('buy');
      fillHome();
    });
    cards.append(card);
  }
  UPS.forEach((u, i) => {
    const card = cards.children[i], level = save.ups[u.id], full = level >= u.max, cost = upCost(u, level);
    card.children[1].textContent = u.tell(full ? level : level + 1);
    card.children[2].textContent = full ? 'Full' : cost.toLocaleString();
    card.classList.toggle('full', full);
    card.classList.toggle('can', !full && save.coins >= cost);
    card.setAttribute('aria-disabled', full || save.coins < cost);
  });
  write('play', `Play level ${chosen}`);
}
$('play').addEventListener('click', () => {
  $('home').close();
  begin(chosen);
});
$('home').addEventListener('cancel', e => e.preventDefault());
// Browsers let a second Escape through all the same, which would leave nothing to press.
$('home').addEventListener('close', () => { if (pilot || run.over) $('home').showModal(); });

$('levelsButton').addEventListener('click', () => {
  $('grid').replaceChildren();
  for (let n = save.level; n >= 1; n--) {
    const b = element('button', { ariaLabel: `Level ${n}` }, element('b', {}, String(n)), element('small', {}, save.best[n] ? save.best[n].toLocaleString() : '–'));
    b.addEventListener('click', () => {
      chosen = n;
      fillHome();
      $('levels').close();
    });
    $('grid').append(b);
  }
  $('levels').showModal();
});
for (const b of document.querySelectorAll('.close')) b.addEventListener('click', () => b.closest('dialog').close());

// ---- pause and menu ----
const playing = () => !pilot && run && !run.over;
function pause() {
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  write('menuTitle', playing() ? 'Paused' : 'Menu');
  $('giveUp').hidden = !playing();
  $('reset').hidden = playing();
  $('sure').hidden = true;
  if (!$('menu').open) $('menu').showModal();
}
$('pauseButton').addEventListener('click', pause);
$('menuButton').addEventListener('click', pause);
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  store();
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
});
$('giveUp').addEventListener('click', () => {
  $('menu').close();
  run.end('lost');
  run.events.length = 0;
  finish();
});
$('reset').addEventListener('click', () => { $('sure').hidden = false; $('yes').scrollIntoView({ block: 'nearest' }); });
$('no').addEventListener('click', () => { $('sure').hidden = true; });
$('yes').addEventListener('click', () => {
  save = { ...fresh(), sound: save.sound };
  store();
  $('menu').close();
  title();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing() && !dialogOpen()) pause(); });
// Another tab got further: go on from what it stored.
addEventListener('storage', e => {
  if (e.key !== KEY) return;
  adopt(slot.read());
  chosen = Math.min(chosen, save.level);
  if ($('home').open) fillHome();
});

// ---- the loop ----
function tick(dt) {
  const still = !pilot && ($('menu').open || $('levels').open || $('home').open);
  if (!still) {
    if (keys.size) {
      let side = 0;
      for (const key of keys) side += SIDE[key];
      run.goal = Math.max(-EDGE, Math.min(EDGE, run.goal + Math.sign(side) * 15 * dt));
      haveMoved(80 * dt);
    }
    spare = Math.min(0.1, spare + dt);
    while (spare >= 1 / 60) {
      spare -= 1 / 60;
      pilot?.step(1 / 60);
      run.step(1 / 60);
    }
    for (const e of run.events) happen(e);
    run.events.length = 0;
  }
  world.draw(run, still ? 0 : dt);
  const at = world.spot(world.people[0]?.x ?? run.x, 0, run.radius * 0.8 + 0.5);
  $('count').style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, 0)`;
  write('count', run.count.toLocaleString());
  write('hordeText', `${run.left.toLocaleString()} left`);
  $('horde').firstElementChild.style.transform = `scaleX(${run.left / run.total})`;
  $('horde').setAttribute('aria-valuenow', Math.round(run.left / run.total * 100));
  $('bossBar').firstElementChild.style.transform = `scaleX(${Math.max(0, run.boss.hp / run.boss.max)})`;
  write('gunText', run.gun ? GUNS[run.gun].name : '');
  write('say', caption());
  if (still || !run.over) return;
  if (pilot) {
    ending ||= 2.5;
    if ((ending -= dt) <= 0) begin(1 + Math.floor(Math.random() * 6), true);
  } else if (ending > 0 && (ending -= dt) <= 0) finish();
}
function title() {
  chosen = save.level;
  write('homeTitle', 'As Advertised');
  write('homeText', 'The game from the adverts. This time it is really the game.');
  write('earned', '');
  begin(1, true);
  home();
}
if (world) {
  addEventListener('resize', () => world.resize());
  world.resize();
  title();
  runLoop(tick);
}

// ---- controller ----
usePad({
  play: () => playing() && !dialogOpen(),
  left: ['sides', 'Move'],
  right: null,
  b: null,
  start: ['KeyP', 'Menu'],
});
