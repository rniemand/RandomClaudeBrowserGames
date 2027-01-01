// The page of Snow Problem: fingers, mouse and keys, the job board, the shop, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`snow-problem-${n}`));
const settings = new SaveSlot('snow-problem');
const choice = settings.read() ?? {};
const sound = new Sound();
sound.on = choice.sound !== false;
sound.listen();

let sim = new Sim(), slot = null, saveIn = 10, stopped = false, world = null, pics = {}, told = {}, doneIn = 0;

// ---- numbers ----
const short = n => {
  for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (n >= size) return `${(Math.floor(n / size * 100) / 100).toLocaleString('en', { maximumFractionDigits: n >= size * 100 ? 0 : n >= size * 10 ? 1 : 2 })} ${word}`;
  return Math.floor(n).toLocaleString('en');
};
// Narrow places get a letter: $1.25m.
const tiny = n => short(n).replace(/ (\w)\w+$/, (_, letter) => ({ t: 'tn', b: 'bn', m: 'm' })[letter]);
const minutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};
const size = () => (sim.ground?.job.p ?? 0) / 9;
const starRow = n => [1, 2, 3].map(i => (i <= n ? '★' : '<i>★</i>')).join('');

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write({ ...sim.save(), at: Date.now() });
};
const choose = () => settings.write({ sound: sound.on, behind: world.behind });
function open(which) {
  slot = which;
  sim = new Sim(slot.read() ?? {});
  told = {};
  quiet();
  $('start').close();
  if (sim.ground) {
    world.reset(sim);
    toast(`<b>Welcome back!</b>${sim.ground.job.name}: you were in the middle of it.`, null, 4);
  } else if (!sim.stars[0]) go(0);
  else showJobs();
}
function showStart() {
  save();
  slot = null;
  doneIn = 0;
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const data = s.read();
    let text = 'New game';
    if (data) {
      const old = new Sim(data), stars = old.stars.reduce((a, b) => a + b, 0);
      text = `${old.winter ? `Winter ${old.winter + 1}, ` : ''}${plural(stars, 'star')}, $${tiny(old.money)}`;
    }
    const button = element('button', {}, `Player ${i + 1}`, element('small', {}, text));
    button.onclick = () => open(s);
    return button;
  }));
  $('start').showModal();
}
addEventListener('storage', e => {
  if (!slot || e.key !== slot.key || stopped) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  save();
  letGo();
});

// ---- messages ----
let toastFor = 0, waiting = [];
// `html` is only ever text from this game. News waits for the message before it. Answers to a press come `now`.
function toast(html, picture, seconds = 4, now = false) {
  if (toastFor > 0 && !now) {
    waiting.push([html, picture, seconds]);
    toastFor = Math.min(toastFor, 2.5);
    return;
  }
  const box = $('toast'), img = box.querySelector('img');
  box.querySelector('p').innerHTML = html;
  if (picture) img.src = picture;
  else img.removeAttribute('src');
  box.classList.add('on');
  toastFor = seconds;
}
const quiet = () => {
  waiting = [];
  toastFor = 0;
  $('toast').classList.remove('on');
};
// Something said only once in a sitting.
const once1 = (id, ...rest) => {
  if (told[id]) return;
  told[id] = true;
  toast(...rest);
};
function pop(text, gold = false) {
  const b = element('b', { textContent: text, className: gold ? 'gold' : '' });
  b.style.left = `${50 + (Math.random() - 0.5) * 12}%`;
  b.style.top = `${gold ? 36 : 46}%`;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  // A hidden page never ends an animation.
  while ($('pops').children.length > 5) $('pops').firstChild.remove();
}
const BUMPS = { car: 'That car has an alarm. Now everybody is awake.', bus: 'The bus says ow.', plane: 'Careful! That one has to fly later.', hoop: 'Nice shot, wrong game.', snowman: 'Sorry, sir.', present: 'Do not shake it!', hydrant: 'It is supposed to be red. You are not.', mailbox: 'You have mail. And a dent.', cane: 'No licking.', booth: 'Exact change only.' };
function happen(e) {
  world.happen(e, sim);
  const big = size();
  if (e.type === 'scrape') sound.play('scrape', big);
  if (['chop', 'toss', 'flake', 'buy', 'full', 'cocoa', 'find', 'town'].includes(e.type)) sound.play(e.type, big);
  if (e.type === 'throw') {
    sound.play('throw', big);
    if (e.good) sound.play('good', Math.min(5, e.streak));
    pop(`+$${tiny(e.pay)}${e.good && e.streak > 1 ? ` · ${e.streak} in a row!` : ''}`, e.good && e.streak > 1);
    if (!e.good) once1('small', 'A full shovel pays better. The button fills up as you push.', null, 4);
  }
  if (e.type === 'full') once1('full', sim.inReach ? '<b>Your shovel is full!</b>Press Throw.' : '<b>Your shovel is full!</b>Go closer to the edge, and throw the snow on the snowbank.', null, 5, true);
  if (e.type === 'far') toast('Too far from a snowbank. Go closer to the white ring until it is green.', null, 3, true);
  if (e.type === 'nothing') toast('Your shovel is empty. Push some snow first!', null, 2.5, true);
  if (e.type === 'bump') {
    sound.play('bump');
    if (e.what === 'car') sound.play('alarm');
    toast(`<b>Bump!</b>${BUMPS[e.what] ?? 'That was there before you were.'}`, null, 3, true);
  }
  if (e.type === 'chop') once1('ice', '<b>Ice!</b>Go over it again until it breaks. It pays double.', pics.salt, 5);
  if (e.type === 'cocoa') toast('<b>Hot chocolate!</b>Faster, wider, and no snow feels heavy.', pics.cocoa, 3, true);
  if (e.type === 'flake') once1('flake', '<b>A golden snowflake!</b>Catch it before it melts.', pics.flake, 4);
  if (e.type === 'gold') {
    sound.play('gold');
    pop(`+$${tiny(e.pay)}`, true);
  }
  if (e.type === 'find') toast(`<b>You found something!</b>${e.find.name}. ${e.find.text}`, pics[e.find.id], 6);
  if (e.type === 'town') toast('<b>Oh no. The town plow!</b>It left its snow on your nice clean bit.', pics.m5, 6, true);
  if (e.type === 'done') {
    sound.play('done');
    letGo();
    save();
    doneIn = 1.8;
  }
}

// ---- jobs ----
function go(n) {
  for (const id of ['jobs', 'done', 'won', 'menu', 'shop']) if ($(id).open) $(id).close();
  if (!sim.begin(n)) return showJobs();
  letGo();
  quiet();
  doneIn = 0;
  world.reset(sim);
  const { job } = sim.ground;
  toast(`<b>${job.name}</b>${job.text}`, pics[`m${job.p}`], n ? 4 : 3.5);
  if (!sim.stars[0]) toast(matchMedia('(pointer: coarse)').matches ? '<b>Push the ring up to go.</b>Sideways turns. Push snow until the shovel is full.' : '<b>Arrow keys or WASD to go.</b>Push snow until the shovel is full, then press Space.', null, 8);
  save();
}
function showJobs() {
  letGo();
  const { next } = sim;
  for (const p of document.querySelectorAll('.purse')) p.textContent = `$${short(sim.money)}`;
  $('winter').hidden = !sim.winter && !sim.stars.at(-1);
  $('winter').replaceChildren(sim.winter ? `Winter number ${sim.winter + 1}. Everything pays ${sim.winter + 1} times as much. ` : '');
  if (sim.stars.at(-1)) $('winter').append(element('button', { textContent: 'Start a new winter', onclick: () => { $('jobs').close(); showWon(); } }));
  $('places').replaceChildren(...PLACES.map((place, p) => {
    const shut = sim.machine < p, box = element('section', { className: `place${shut ? ' shut' : ''}` });
    box.append(element('header', {}, element('img', { src: pics[`m${p}`], alt: '' }), element('div', {}, element('h3', {}, place.name), element('p', {}, shut ? `You need: ${MACHINES[p].name}` : MACHINES[p].name))));
    const list = element('div', { className: 'list' });
    place.jobs.forEach((job, k) => {
      const n = p * 3 + k, stars = element('span', { className: 'stars', innerHTML: starRow(sim.stars[n]) }), button = element('button', { disabled: !sim.open(n), className: n === next && !sim.stars[n] ? 'next' : '' }, job.name, stars);
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', plural(sim.stars[n], 'star'));
      button.onclick = () => go(n);
      list.append(button);
    });
    // Far places show only what they need, or the board would be all locks.
    if (p <= sim.machine + 1) box.append(list);
    if (p === sim.machine + 1) {
      const buy = element('button', { className: 'buy' }, `Buy the ${MACHINES[p].name.replace(/^./, c => c.toLowerCase())}: $${short(sim.cost('machine'))}`);
      buy.setAttribute('aria-disabled', !sim.canBuy('machine'));
      buy.onclick = () => {
        if (!sim.buy('machine')) {
          sound.play('no');
          buy.textContent = `$${short(sim.cost('machine') - sim.money)} to go. Any job can be done again!`;
          return;
        }
        sound.play('buy');
        sim.events.length = 0;
        save();
        showJobs();
      };
      box.append(buy);
    }
    return box;
  }));
  $('jobsClose').hidden = !sim.ground || !!sim.over;
  if (!$('jobs').open) {
    $('jobs').showModal();
    $('jobs').scrollTop = 0;
    const at = $('places').children[Math.floor(next / 3)];
    if (next > 2) at.scrollIntoView({ block: 'center' });
  }
}
$('jobsShop').onclick = () => openShop();
$('jobsMenu').onclick = () => openMenu();
$('jobs').addEventListener('cancel', e => { if (!sim.ground || sim.over) e.preventDefault(); });

function showDone() {
  const { over } = sim, job = JOBS[over.n], par = sim.par(over.n);
  write('doneTitle', `${job.name}: all clear!`);
  $('doneStars').innerHTML = [1, 2, 3].map(i => `<b>${i <= over.stars ? '★' : '<i>★</i>'}</b>`).join('');
  $('doneStars').setAttribute('aria-label', plural(over.stars, 'star'));
  for (let i = 0; i < over.stars; i++) setTimeout(() => sound.play('star', i), 200 + i * 350);
  write('doneTime', over.stars === 3 ? `${minutes(over.clock)}. That was quick!` : `${minutes(over.clock)}. ${over.stars === 2 ? `Three stars take ${minutes(par)}.` : `Two stars take ${minutes(par * STAR_TWO)}.`}`);
  $('donePay').replaceChildren(...[['For the snow', over.earned], [`Tip for ${plural(over.stars, 'star')}`, over.tip], ['You have', sim.money]].map(([a, b]) => element('li', {}, a, element('b', {}, `$${short(b)}`))));
  const { next } = sim, more = !sim.stars[next];
  $('doneNext').textContent = over.last ? 'And then?' : !more ? 'All jobs' : sim.open(next) ? `Next: ${JOBS[next].name}` : 'Next machine';
  $('doneNext').onclick = () => {
    $('done').close();
    if (over.last) showWon();
    else if (more && sim.open(next)) go(next);
    else showJobs();
  };
  $('doneJobs').hidden = !more || !sim.open(next);
  $('doneAgain').onclick = () => go(over.n);
  $('done').showModal();
}
$('doneShop').onclick = () => openShop();
$('doneJobs').onclick = () => { $('done').close(); showJobs(); };
$('done').addEventListener('cancel', e => e.preventDefault());
function showWon() {
  $('wonStats').textContent = `You cleared ${short(sim.cleared)} square metres of snow in ${span(sim.time)}, with ${plural(sim.throws, 'throw')}. ${plural(sim.stars.reduce((a, b) => a + b, 0), 'star')} out of ${JOBS.length * 3}.`;
  $('won').showModal();
}
$('won').addEventListener('close', () => { if (slot && !sim.ground || sim.over) setTimeout(() => { if (!dialogOpen()) showJobs(); }); });
$('newWinter').onclick = () => {
  if (!sim.nextWinter()) return;
  save();
  go(0);
};

// ---- the shop ----
const shown = new Map();
function card(id) {
  const button = element('button', { className: 'card' }, element('img', { alt: '' }), element('b'), element('small'), element('span', { className: 'cost' }));
  button.onclick = () => {
    if (!sim.buy(id)) return sound.play('no');
    // Starts the little jump again each time.
    button.classList.remove('bought');
    void button.offsetWidth;
    button.classList.add('bought');
    for (const e of sim.events.splice(0)) happen(e);
    showShop();
    save();
  };
  return button;
}
function showShop() {
  for (const p of document.querySelectorAll('.purse')) p.textContent = `$${short(sim.money)}`;
  for (const [box, ids] of [['machine', ['machine']], ['ups', Object.keys(UPS)]]) for (const id of ids) {
    if (!sim.shown(id)) continue;
    let c = shown.get(id);
    if (!c) {
      c = card(id);
      shown.set(id, c);
      // In the order of the table.
      const after = ids.slice(0, ids.indexOf(id)).reverse().find(o => shown.has(o));
      if (after) shown.get(after).after(c);
      else $(box).prepend(c);
    }
    const cost = sim.cost(id), up = UPS[id], level = up ? sim.ups[id] : sim.machine, can = sim.canBuy(id), [img, name, text, price] = c.children;
    const model = MACHINES[Math.min(MACHINES.length - 1, sim.machine + 1)], picture = up ? pics[id] : pics[`m${MACHINES.indexOf(model)}`];
    if (img.src !== picture) img.src = picture;
    name.textContent = up ? `${up.name}${level && up.most > 1 ? ` ${level}` : ''}` : model.name;
    text.textContent = cost === null ? (up ? 'As good as it gets' : 'You have them all!') : up ? up.text(level) : `${model.text} For ${PLACES[sim.machine + 1].name.replace(/^./, l => l.toLowerCase())}.`;
    price.textContent = cost === null ? 'Full' : `$${tiny(cost)}`;
    c.classList.toggle('max', cost === null);
    c.setAttribute('aria-disabled', !can);
  }
}
function openShop() {
  letGo();
  $('machine').replaceChildren();
  $('ups').replaceChildren();
  shown.clear();
  showShop();
  $('shop').showModal();
  $('shop').scrollTop = 0;
}
$('shopButton').onclick = openShop;
// Whatever lies under the shop may have changed with what was bought.
$('shop').addEventListener('close', () => { if ($('jobs').open) showJobs(); });

// ---- the menu ----
const soundText = () => { $('sound').textContent = sound.on ? 'Sound is on' : 'Sound is off'; };
$('sound').onclick = () => {
  sound.setOn(!sound.on);
  choose();
  soundText();
};
function openMenu() {
  letGo();
  soundText();
  $('sure').hidden = true;
  $('again').hidden = !sim.ground || !!sim.over;
  $('findsTitle').textContent = `Found under the snow: ${sim.found.filter(Boolean).length} of ${FINDS.length}`;
  $('finds').replaceChildren(...FINDS.map((f, i) => element('li', { className: sim.found[i] ? '' : 'no' }, element('img', { src: pics[f.id], alt: '' }), element('b', {}, sim.found[i] ? f.name : '?'), element('span', {}, sim.found[i] ? f.text : sim.machine >= i ? PLACES[i].jobs[1].name : 'Later'))));
  $('stats').textContent = `${short(sim.cleared)} square metres cleared with ${plural(sim.throws, 'throw')}, in ${span(sim.time)}. ${plural(sim.stars.reduce((a, b) => a + b, 0), 'star')} out of ${JOBS.length * 3}.`;
  $('menu').showModal();
  $('menu').scrollTop = 0;
}
$('menuButton').onclick = () => openMenu();
$('toJobs').onclick = () => {
  $('menu').close();
  if (!$('jobs').open) showJobs();
};
$('again').onclick = () => go(sim.ground.job.n);
$('toStart').onclick = () => {
  $('menu').close();
  if ($('jobs').open) $('jobs').close();
  showStart();
};
$('reset').onclick = () => {
  $('sure').hidden = false;
  $('sure').scrollIntoView();
};
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => {
  slot.write({});
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  open(slot);
};
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
// A press beside the shop or the menu closes it.
for (const id of ['shop', 'menu']) $(id).addEventListener('pointerdown', e => {
  if (e.target === $(id) && e.clientX < $(id).getBoundingClientRect().left) $(id).close();
});
$('start').addEventListener('cancel', e => e.preventDefault());
$('elsewhere').addEventListener('cancel', e => e.preventDefault());

// ---- the view and full screen ----
const look = behind => {
  world.behind = behind;
  $('viewButton').setAttribute('aria-pressed', behind);
};
$('viewButton').onclick = () => {
  look(!world.behind);
  choose();
};
// An installed app and an iPhone have no full screen.
const root = document.documentElement, goFull = root.requestFullscreen ?? root.webkitRequestFullscreen;
$('fullButton').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('fullButton').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(root)?.catch?.(() => {});
};

// ---- fingers and the mouse ----
const pad = $('pad'), stick = $('stick'), act = $('act'), keys = new Set();
let finger = null;
function rest() {
  finger = null;
  stick.classList.remove('on');
  stick.style.left = stick.style.top = stick.style.bottom = '';
  stick.firstChild.style.translate = '';
  steerKeys();
}
function letGo() {
  keys.clear();
  rest();
  act.classList.remove('on');
}
pad.addEventListener('pointerdown', e => {
  if (e.button || !slot || finger) return;
  pad.setPointerCapture(e.pointerId);
  const r = stick.offsetWidth / 2 || 66;
  // On the ring itself it stays where it is, otherwise it comes to the finger.
  const box = stick.getBoundingClientRect(), on = box.width && Math.hypot(e.clientX - box.left - r, e.clientY - box.top - r) < r;
  const x = on ? box.left + r : e.clientX, y = on ? box.top + r : e.clientY;
  finger = { id: e.pointerId, x, y, r };
  Object.assign(stick.style, { left: `${x - r}px`, top: `${y - r}px`, bottom: 'auto' });
  stick.classList.add('on');
  steer(e);
});
function steer(e) {
  let x = (e.clientX - finger.x) / finger.r, y = (e.clientY - finger.y) / finger.r;
  const far = Math.hypot(x, y);
  if (far > 1) [x, y] = [x / far, y / far];
  stick.firstChild.style.translate = `${x * finger.r * 0.7}px ${y * finger.r * 0.7}px`;
  // Most of the way out is full speed.
  sim.steer(Math.max(-1, Math.min(1, x * 1.25)), Math.max(-1, Math.min(1, y * 1.25)));
}
pad.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) steer(e); });
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, e => { if (finger?.id === e.pointerId) rest(); });
for (const type of ['contextmenu', 'gesturestart']) document.addEventListener(type, e => e.preventDefault());
// It throws when the finger goes down, which feels quicker than when it lifts.
act.addEventListener('pointerdown', e => {
  if (e.button || !slot) return;
  act.classList.add('on');
  sim.throw();
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) act.addEventListener(type, () => act.classList.remove('on'));

// ---- keys ----
const DRIVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
function steerKeys() {
  if (finger) return;
  let x = 0, z = 0;
  for (const k of keys) [x, z] = [x + DRIVE[k][0], z + DRIVE[k][1]];
  // Backwards with a side key is still backwards, but turning.
  sim.steer(z > 0 ? x * 0.4 : x * 0.8, z);
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !slot) return;
  if (e.code === 'KeyB' && !e.repeat) {
    if ($('shop').open) return $('shop').close();
    if (!dialogOpen()) return openShop();
  }
  if (dialogOpen()) return;
  if (e.code === 'KeyV' && !e.repeat) $('viewButton').click();
  // Space and Enter on another button belong to that button.
  const other = document.activeElement?.closest?.('button') && document.activeElement !== act;
  if ((e.code === 'Space' && !other) || (e.code === 'Enter' && document.activeElement === act)) {
    e.preventDefault();
    if (!e.repeat) sim.throw(), act.classList.add('on');
  } else if (DRIVE[e.code]) {
    e.preventDefault();
    keys.add(e.code);
    steerKeys();
  }
});
addEventListener('keyup', e => {
  if (keys.delete(e.code)) steerKeys();
  if (['Space', 'Enter'].includes(e.code)) act.classList.remove('on');
});
addEventListener('blur', letGo);
// So that Space goes on throwing after a button was used with the mouse.
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur?.());
for (const id of ['viewButton', 'fullButton']) $(id).addEventListener('click', () => $(id).blur());

// ---- the map ----
const map = $('map'), ink = map.getContext('2d'), small = document.createElement('canvas');
let mapIn = 0;
function drawMap() {
  const { ground, me } = sim, { nx, nz, kind, snow, ice, edge, cell } = ground, inner = Math.max(0, edge - 3), w = nx - inner * 2, h = nz - inner * 2;
  if (small.width !== w || small.height !== h) [small.width, small.height] = [w, h];
  const c = small.getContext('2d'), image = c.createImageData(w, h), d = image.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y + inner) * nx + x + inner, o = (y * w + x) * 4;
    if (kind[i] === SNOWBANK) continue;
    const s = kind[i] === BLOCKED ? [201, 88, 60] : snow[i] > 0.12 ? [244, 248, 252] : ice[i] > 0.12 ? [110, 196, 240] : [62, 84, 104];
    d[o] = s[0]; d[o + 1] = s[1]; d[o + 2] = s[2]; d[o + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  const tall = innerHeight < 460 ? 110 : innerWidth < 560 ? 130 : 170, most = innerWidth < 560 ? 84 : 150, k = Math.min(most / w, tall / h), dots = Math.min(2, devicePixelRatio), W = Math.round(w * k), H = Math.round(h * k);
  if (map.width !== Math.round(W * dots) || map.height !== Math.round(H * dots)) {
    [map.width, map.height] = [Math.round(W * dots), Math.round(H * dots)];
    Object.assign(map.style, { width: `${W + 12}px`, height: `${H + 12}px` });
  }
  ink.setTransform(dots, 0, 0, dots, 0, 0);
  ink.clearRect(0, 0, W, H);
  ink.imageSmoothingEnabled = k < 1;
  ink.drawImage(small, 0, 0, W, H);
  const at = (x, z) => [((x - ground.x0) / cell - inner) * k, ((z - ground.z0) / cell - inner) * k];
  if (sim.flake) {
    ink.fillStyle = '#ffc64a';
    ink.beginPath();
    ink.arc(...at(sim.flake.x, sim.flake.z), 5, 0, 7);
    ink.fill();
  }
  ink.translate(...at(me.x, me.z));
  ink.rotate(-me.yaw);
  ink.fillStyle = '#ff4a35';
  ink.strokeStyle = '#fff';
  ink.lineWidth = 1.5;
  ink.beginPath();
  ink.moveTo(0, -8);
  ink.lineTo(5.5, 6);
  ink.lineTo(-5.5, 6);
  ink.closePath();
  ink.fill();
  ink.stroke();
}

// ---- the loop ----
let starsShown = 0;
function hud(dt) {
  const { ground } = sim, playing = !!ground;
  for (const id of ['job', 'map', 'foot']) $(id).hidden = !playing;
  write('moneyText', `$${innerWidth < 960 ? tiny(sim.money) : short(sim.money)}`);
  const ready = ['machine', ...Object.keys(UPS)].filter(id => sim.shown(id) && sim.canBuy(id)).length;
  $('ready').hidden = !ready;
  write('ready', String(ready));
  if ((toastFor -= dt) <= 0) {
    const [news] = waiting.splice(0, 1);
    if (news) toast(...news);
    else $('toast').classList.remove('on');
  }
  if (!playing) return $('spot').hidden = true;
  write('jobName', ground.job.name);
  // It is done a little before the last crumb, so the bar counts up to that.
  const done = sim.over ? 1 : Math.min(1, sim.progress / sim.enough), percent = `${Math.floor(done * 100)}% clear`;
  $('bar').firstChild.style.transform = `scaleX(${done.toFixed(3)})`;
  if ($('bar').lastChild.textContent !== percent) {
    $('bar').lastChild.textContent = percent;
    $('bar').setAttribute('aria-valuenow', Math.floor(done * 100));
  }
  if (!sim.over) {
    const stars = sim.starsNow, par = sim.par(), until = stars === 3 ? par : par * STAR_TWO;
    if (stars !== starsShown) {
      starsShown = stars;
      $('stars').innerHTML = starRow(stars);
      $('stars').setAttribute('aria-label', plural(stars, 'star'));
    }
    write('left', stars === 1 ? 'Take your time' : `for ${minutes(Math.max(0, until - sim.clock))} more`);
  }
  const share = sim.load / sim.cap, near = sim.inReach, any = share > 0.02;
  $('load').style.transform = `scaleX(${share.toFixed(3)})`;
  act.classList.toggle('can', any && near);
  act.classList.toggle('full', share > 0.85);
  write('actText', any && !near && share > 0.5 ? 'To the edge!' : 'Throw!');
  write('actMore', !any ? 'Push some snow' : share > 0.85 ? (sim.streak ? `Full! ${sim.streak} in a row` : 'Full!') : `${Math.round(share * 100)}% full`);
  const mug = sim.warm ? sim.cocoaLeft / sim.cocoaTime : sim.sips;
  $('mug').hidden = !mug;
  $('mug').classList.toggle('hot', sim.warm);
  $('mug').querySelector('i').style.transform = `scaleX(${mug.toFixed(3)})`;
  const to = sim.flake ?? world.goal, turn = to && !sim.over ? world.turnTo(to.x, to.z, sim) : 0;
  $('spot').hidden = !turn;
  if (turn) $('spot').className = turn > 0 ? 'left' : 'right';
  if ((mapIn -= dt) <= 0) {
    mapIn = 0.12;
    drawMap();
  }
}
function tick(dt) {
  if (slot && !stopped) {
    // The clock stands still in the shop and the menu.
    if (sim.ground && !sim.over && !dialogOpen()) {
      // In short steps, so that a slow frame does not jump through a car.
      const steps = Math.ceil(dt / 0.034);
      for (let i = 0; i < steps; i++) sim.step(dt / steps);
      if (sim.ground.job.p > 1 && Math.abs(sim.me.go) > 0.3) sound.play('engine', size());
      if (sim.ground.job.p > 2 && sim.me.go < -0.3) sound.play('beep');
      if ((saveIn -= dt) <= 0) {
        saveIn = 10;
        save();
      }
    }
    for (const e of sim.events.splice(0)) happen(e);
    hud(dt);
    if (doneIn > 0 && !dialogOpen() && (doneIn -= dt) <= 0) showDone();
  }
  world.draw(sim, dt);
}

try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('noScene').hidden = false;
}
if (world) {
  const makers = { ...Object.fromEntries(FINDS.map(f => [f.id, () => findModel(f.id)])), ...PICTURES };
  // Machines look out of their pictures.
  MACHINES.forEach((_, n) => { makers[`m${n}`] = () => { const g = group(), m = toolModel(n); m.heap.visible = false; m.group.rotation.y = Math.PI * 0.95; g.add(m.group); return g; }; });
  pics = pictures(makers);
  $('mug').querySelector('img').src = pics.cocoa;
  look(choice.behind === true);
  world.resize();
  addEventListener('resize', () => world.resize());
  // Something to look at behind the first dialog.
  const first = new Sim();
  first.begin(0);
  world.reset(first);
  sim = first;
  hud(0);
  $('toast').classList.remove('on');
  showStart();
  let last = 0;
  runLoop(dt => {
    tick(dt);
    const now = performance.now();
    // The real time between frames, as `dt` is capped. A page that was hidden does not count.
    if (now - last < 300) world.pace((now - last) / 1000);
    last = now;
  });
}
