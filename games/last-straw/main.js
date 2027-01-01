// The page of The Last Straw: fingers, mouse and keys, the shop, the list of haystacks, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`last-straw-${n}`));
const settings = new SaveSlot('last-straw');
const choice = settings.read() ?? {};
const sound = new Sound();
sound.on = choice.sound !== false;
sound.listen();

let sim = new Sim(), slot = null, saveIn = 10, stopped = false, world = null, pics = {}, told = {}, foundIn = 0, end = false;
const coarse = matchMedia('(pointer: coarse)');

// ---- numbers ----
const short = n => {
  for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (n >= size) return `${(Math.floor(n / size * 100) / 100).toLocaleString('en', { maximumFractionDigits: n >= size * 100 ? 0 : n >= size * 10 ? 1 : 2 })} ${word}`;
  return Math.floor(n).toLocaleString('en');
};
// Narrow places get a letter: $1.25m.
const tiny = n => short(n).replace(/ (\w)\w+$/, (_, letter) => ({ t: 'tn', b: 'bn', m: 'm' })[letter]);
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write({ ...sim.save(), at: Date.now() });
};
function open(which) {
  slot = which;
  const data = slot.read();
  sim = new Sim(data ?? {});
  told = {};
  quiet();
  $('start').close();
  world.reset(sim);
  if (data?.hay) toast(`<b>Welcome back!</b>${sim.place.from} has been waiting. Nobody has looked anywhere.`, pics[sim.place.who], 4);
  else {
    intro();
    toast(coarse.matches ? '<b>Hold Dig.</b>Or hold a finger on the hay.' : '<b>Hold the mouse button to dig.</b>WASD or arrows to walk. Or hold the big Dig button.', pics.wide, 6);
  }
}
const intro = () => toast(`<b>${sim.place.from}</b>“${sim.place.ask}”`, pics[sim.place.who], 8);
function showStart() {
  save();
  slot = null;
  letGo();
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const data = s.read();
    let text = 'New game';
    if (data) {
      const old = new Sim(data);
      text = `${old.round ? `Harvest ${old.round + 1}, ` : ''}${plural(old.needles.filter(Boolean).length, 'needle')}, $${tiny(old.money)}`;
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
  letGo();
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
function pop(text, big = '') {
  const b = element('b', { textContent: text, className: big });
  b.style.left = `${50 + (Math.random() - 0.5) * 14}%`;
  b.style.top = big ? '34%' : '45%';
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  // A hidden page never ends an animation.
  while ($('pops').children.length > 5) $('pops').firstChild.remove();
}
function happen(e) {
  world.happen(e, sim);
  if (['buy', 'jump', 'land', 'itch', 'sneeze', 'sniff', 'egg', 'find', 'wake', 'glint', 'cleared', 'needle'].includes(e.type)) sound.play(e.type);
  if (e.type === 'dig' && e.who === 'you') {
    sound.play('dig', sim.tool);
    once1('slide', 'Hay slides into every hole. To get deep down, dig wide!', null, 5);
  }
  if (e.type === 'egg') {
    pop(`Golden egg! +$${tiny(e.pay)}`, 'gold');
    once1('egg', '<b>A golden egg!</b>The hens say they know nothing about it.', pics.egg, 4);
  }
  if (e.type === 'find') {
    const [, name, text] = STACKS[Math.floor(e.i / 3)].finds[e.i % 3];
    toast(`<b>${name}!</b>${text}`, pics[e.id], 5);
  }
  if (e.type === 'wake') toast(`<b>You woke ${HELPERS[e.id].kind}: ${HELPERS[e.id].name}!</b>${HELPERS[e.id].wakes}`, pics[e.id], 7);
  if (e.type === 'itch') {
    pop('Ah... aah...', 'gold');
    once1('itch', '<b>Your nose itches!</b>All this hay. Press the button and let it out.', pics.pepper, 5);
  }
  if (e.type === 'sneeze') pop('ACHOOO!', 'huge');
  if (e.type === 'sniff') once1('sniff', '<b>“It is in this ring!”</b>Hamlet is quite sure. The next ring will be smaller.', pics.pig, 5, true);
  if (e.type === 'glint') toast(`<b>Something shines!</b>${sim.n === 7 ? 'That is a very large needle. Go and get it.' : 'Is that... a needle? Go and get it!'}`, pics[`n${sim.n}`], 5, true);
  if (e.type === 'needle') {
    letGo();
    save();
    foundIn = 2.4;
    end = e.end;
    if (sim.place.who === 'hamster') { foundIn = 6; sound.play('rocket'); }
  }
  if (e.type === 'last') toast('<b>The last straw!</b>All the others are gone. Go and pick it up.', pics.straw, 6, true);
  if (e.type === 'cleared') {
    pop(`+$${tiny(e.pay)}`, 'gold');
    toast(`<b>That was the last straw!</b>Not one is left. You get a golden ribbon and $${short(e.pay)}.`, pics.straw, 6, true);
    save();
  }
}

// ---- from heap to heap ----
function go(n) {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (!sim.begin(n)) return;
  sim.events.length = 0;
  foundIn = 0;
  letGo();
  quiet();
  world.reset(sim);
  intro();
  toast(`<b>${sim.place.name}</b>${sim.place.straws.toLocaleString('en')} straws, and one needle.`, pics[`n${n}`], 4);
  save();
}
function onward() {
  if (!sim.over) return;
  if (sim.needles.every(Boolean)) showWon();
  else go(sim.next);
}
$('nextButton').onclick = onward;
function showFound(e) {
  const { place, n } = sim, all = sim.needles.every(Boolean);
  letGo();
  quiet();
  $('foundPicture').src = pics[`n${n}`];
  write('foundTitle', place.needle);
  write('foundText', place.text);
  write('foundThanks', `“${place.thanks}”`);
  write('foundWho', place.from);
  write('foundPay', `$${short(sim.prize)} reward`);
  write('foundNext', all ? 'And then?' : `Next: ${STACKS[sim.next].name}`);
  $('foundStay').hidden = sim.cleared;
  $('found').showModal();
  if (end) end = false;
}
$('foundNext').onclick = () => { $('found').close(); onward(); };
$('foundStay').onclick = () => {
  $('found').close();
  if (!sim.last) toast(`<b>${plural(sim.left, 'straw')} to go!</b>Everything still hidden in there is yours, and there is a ribbon for the last one.`, pics.straw, 5);
};
function showWon() {
  letGo();
  write('wonStats', `You dug through ${short(sim.dug)} straws in ${span(sim.time)}, and sneezed ${plural(sim.sneezes, 'time')}. Bless you.`);
  $('won').showModal();
}
$('newHarvest').onclick = () => {
  if (!sim.harvest()) return;
  sim.events.length = 0;
  go(0);
};
function showHeaps() {
  letGo();
  write('heapsNote', `${sim.round ? `Harvest number ${sim.round + 1}. ` : ''}${plural(sim.needles.filter(Boolean).length, 'needle')} found, ${plural(sim.clears.filter(Boolean).length, 'ribbon')} for clearing a heap. You can go back to any haystack, but the one you leave is piled up again.`);
  $('places').replaceChildren(...STACKS.map((s, n) => {
    const shut = !sim.open(n), here = n === sim.n, got = sim.needles[n], c = element('button', { className: `place${shut ? ' shut' : ''}${here ? ' here' : ''}`, disabled: shut }, element('img', { src: pics[`n${n}`], alt: '', className: got || n < sim.n || sim.round ? '' : 'dark' }), element('b', {}, shut && !sim.round ? 'Another haystack' : s.name), element('small', {}, shut && !sim.round ? 'Somebody will lose something soon' : `${s.from}, ${short(s.straws)} straws`), element('span', {}, here ? 'You are here' : got ? 'Needle found' : shut ? '' : 'Needle missing', sim.clears[n] ? element('em', {}, 'Ribbon') : ''));
    c.onclick = () => (here && !sim.over ? $('heaps').close() : go(n));
    return c;
  }));
  if (sim.needles.every(Boolean)) {
    const more = element('button', { className: 'main', textContent: 'A new harvest' });
    more.onclick = () => { $('heaps').close(); showWon(); };
    $('heapsNote').append(' ', more);
  }
  $('heaps').showModal();
  $('heaps').scrollTop = 0;
}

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
  for (const [box, ids] of [['tools', ['tool']], ['ups', Object.keys(UPS)], ['helpers', Object.keys(HELPERS)]]) for (const id of ids) {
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
    const cost = sim.cost(id), [img, name, text, price] = c.children, tool = TOOLS[Math.min(TOOLS.length - 1, sim.tool + 1)], up = UPS[id], friend = HELPERS[id];
    const picture = id === 'tool' ? pics[`t${TOOLS.indexOf(tool)}`] : pics[id];
    if (img.src !== picture) img.src = picture;
    name.textContent = id === 'tool' ? tool.name : up ? `${up.name}${sim.ups[id] ? ` ${sim.ups[id]}` : ''}` : `${friend.name} ${sim.helpers[id]}`;
    text.textContent = id === 'tool' ? (cost === null ? 'There is nothing bigger. We looked.' : `${tool.text} Digs ${(tool.power / TOOLS[sim.tool].power).toFixed(1).replace('.0', '')} times as much.`) : up ? (cost === null ? 'As good as it gets' : up.text) : `Digs ${short(sim.work(id))} straws a second${(sim.helpers[id] + 1) % 5 ? '' : '. The next snack is a big one!'}`;
    price.textContent = cost === null ? 'Full' : `$${tiny(cost)}`;
    c.classList.toggle('max', cost === null);
    c.setAttribute('aria-disabled', !sim.canBuy(id));
  }
  $('friends').hidden = !Object.keys(HELPERS).some(id => sim.shown(id));
}
function openShop() {
  letGo();
  for (const id of ['tools', 'ups', 'helpers']) $(id).replaceChildren();
  shown.clear();
  showShop();
  $('shop').showModal();
  $('shop').scrollTop = 0;
}
$('shopButton').onclick = openShop;

// ---- the menu ----
const soundText = () => { $('sound').textContent = sound.on ? 'Sound is on' : 'Sound is off'; };
$('sound').onclick = () => {
  sound.setOn(!sound.on);
  settings.write({ sound: sound.on });
  soundText();
};
function openMenu() {
  letGo();
  soundText();
  $('sure').hidden = true;
  write('findsTitle', `Lost things: ${sim.found} of ${sim.finds.length}`);
  $('finds').replaceChildren(...STACKS.flatMap((s, n) => s.finds.map(([id, name, text], k) => {
    const got = sim.finds[n * 3 + k];
    return element('li', { className: got ? '' : 'no' }, element('img', { src: pics[id], alt: '' }), element('b', {}, got ? name : '?'), element('span', {}, got ? text : sim.open(n) ? `In ${s.from}’s hay` : 'Later'));
  })));
  write('stats', `${short(sim.dug)} straws dug in ${span(sim.time)}. ${plural(sim.needles.filter(Boolean).length, 'needle')}, ${plural(sim.clears.filter(Boolean).length, 'ribbon')}, ${plural(sim.sneezes, 'sneeze')}.`);
  $('menu').showModal();
  $('menu').scrollTop = 0;
}
$('menuButton').onclick = openMenu;
$('toHeaps').onclick = () => { $('menu').close(); showHeaps(); };
$('toStart').onclick = () => { $('menu').close(); showStart(); };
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
for (const id of ['start', 'elsewhere', 'found']) $(id).addEventListener('cancel', e => e.preventDefault());

// An installed app and an iPhone have no full screen.
const root = document.documentElement, goFull = root.requestFullscreen ?? root.webkitRequestFullscreen;
$('fullButton').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('fullButton').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(root)?.catch?.(() => {});
};

// ---- fingers and the mouse ----
// The first finger at the lower left walks. Any other finger looks when it slides, and digs where it is when it stays.
const pad = $('pad'), stick = $('stick'), act = $('act'), keys = new Set(), fingers = new Map();
let walker = null, go2 = [0, 0], looked = 9, tap = null, mouse = { down: false, free: false, x: 0, y: 0, over: false };
const turn = (dx, dy, k = 0.0042) => {
  sim.yaw -= dx * k;
  sim.pitch = Math.max(-1.4, Math.min(1.1, sim.pitch - dy * k));
  if (Math.abs(dx) + Math.abs(dy) > 1) looked = 0;
};
const lineAt = (x, y) => world.line(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
// Right after Escape a browser refuses for a moment. Where it has worked before, the next press will work.
let everLocked = false;
const refused = () => { mouse.free = !everLocked; };
const locked = () => document.pointerLockElement === pad;
function restStick() {
  walker = null;
  go2 = [0, 0];
  stick.classList.remove('on');
  stick.style.left = stick.style.top = stick.style.bottom = '';
  stick.firstChild.style.translate = '';
}
function letGo() {
  keys.clear();
  fingers.clear();
  restStick();
  tap = null;
  mouse.down = false;
  act.classList.remove('on');
  if (locked()) document.exitPointerLock();
}
function steer(e) {
  let x = (e.clientX - walker.x) / walker.r, y = (e.clientY - walker.y) / walker.r;
  const far = Math.hypot(x, y);
  if (far > 1) [x, y] = [x / far, y / far];
  stick.firstChild.style.translate = `${x * walker.r * 0.7}px ${y * walker.r * 0.7}px`;
  go2 = far < 0.15 ? [0, 0] : [x, y];
}
pad.addEventListener('pointerdown', e => {
  if (!slot || dialogOpen()) return;
  if (e.pointerType === 'mouse') {
    if (e.button) return;
    mouse.down = true;
    if (!locked() && !mouse.free) {
      // Some pages may not take the mouse. Then the pointer stays, and the view turns near the edges.
      const ask = pad.requestPointerLock?.();
      if (!pad.requestPointerLock) mouse.free = true;
      ask?.catch?.(refused);
    }
    return;
  }
  pad.setPointerCapture(e.pointerId);
  const r = stick.offsetWidth / 2 || 66;
  if (!walker && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.5) {
    // On the ring itself it stays where it is, otherwise it comes to the finger.
    const box = stick.getBoundingClientRect(), on = box.width && Math.hypot(e.clientX - box.left - r, e.clientY - box.top - r) < r, x = on ? box.left + r : e.clientX, y = on ? box.top + r : e.clientY;
    walker = { id: e.pointerId, x, y, r };
    Object.assign(stick.style, { left: `${x - r}px`, top: `${y - r}px`, bottom: 'auto' });
    stick.classList.add('on');
    steer(e);
  } else fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, since: performance.now(), digs: false, slid: false });
});
document.addEventListener('pointerlockerror', refused);
pad.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    Object.assign(mouse, { x: e.clientX, y: e.clientY, over: true });
    if (locked()) turn(e.movementX, e.movementY, 0.0024);
    return;
  }
  if (walker?.id === e.pointerId) return steer(e);
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  [f.x, f.y] = [e.clientX, e.clientY];
  if (f.digs) return;
  if (!f.slid && Math.hypot(f.x - f.x0, f.y - f.y0) > 9) f.slid = true;
  if (f.slid) turn(dx, dy);
});
pad.addEventListener('pointerleave', () => { mouse.over = false; });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  if (e.pointerType === 'mouse') mouse.down = false;
  if (walker?.id === e.pointerId) restStick();
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  // A short tap digs once.
  if (!f.slid && !f.digs && type === 'pointerup') tap = { x: f.x, y: f.y, left: 0.15 };
});
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(type, e => e.preventDefault());
let hadLock = false;
document.addEventListener('pointerlockchange', () => {
  if (hadLock && !locked()) mouse.down = false;
  hadLock = locked();
  everLocked ||= hadLock;
  document.body.classList.toggle('locked', hadLock);
});
// The big button digs in the middle of the view, and can be dragged to look.
let held = null;
act.addEventListener('pointerdown', e => {
  if (e.button || !slot) return;
  act.setPointerCapture(e.pointerId);
  held = { id: e.pointerId, x: e.clientX, y: e.clientY };
  act.classList.add('on');
  if (sim.fever >= 1) sim.achoo();
});
act.addEventListener('pointermove', e => {
  if (held?.id !== e.pointerId) return;
  turn(e.clientX - held.x, e.clientY - held.y);
  [held.x, held.y] = [e.clientX, e.clientY];
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(type, () => { held = null; act.classList.remove('on'); });
$('jump').addEventListener('pointerdown', () => { if (slot) sim.jump(); });
$('sniff').addEventListener('click', () => { if (!sim.sniff()) sound.play('no'); });

// ---- keys ----
const WALK = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !slot) return;
  if (e.code === 'KeyB' && !e.repeat) {
    if ($('shop').open) return $('shop').close();
    if (!dialogOpen()) return openShop();
  }
  if (dialogOpen()) return;
  if (WALK[e.code] || e.code === 'KeyE') {
    e.preventDefault();
    keys.add(e.code);
  }
  // Space and Enter on a button that has the focus belong to that button.
  if (e.code === 'Space' && !document.activeElement?.closest?.('button')) {
    e.preventDefault();
    sim.jump();
  }
  if (e.repeat) return;
  if (e.code === 'Enter' && document.activeElement === act) keys.add('KeyE');
  if (e.code === 'KeyF') sim.achoo();
  if (e.code === 'KeyQ') $('sniff').hidden || $('sniff').click();
  if (e.code === 'KeyN') $('nextButton').hidden || onward();
  if (e.code === 'KeyP' || (e.code === 'Escape' && !hadLock)) openMenu();
});
addEventListener('keyup', e => { keys.delete(e.code === 'Enter' ? 'KeyE' : e.code); });
addEventListener('blur', letGo);
// So that Space goes on jumping after a button was used with the mouse.
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur?.());
for (const id of ['fullButton', 'sniff', 'jump', 'nextButton']) $(id).addEventListener('click', () => $(id).blur());

// What the player is doing, in the words of the rules.
function wishes(dt) {
  let [x, z] = go2;
  for (const k of keys) if (WALK[k]) [x, z] = [x + WALK[k][0], z + WALK[k][1]];
  const now = performance.now();
  for (const f of fingers.values()) if (!f.slid && !f.digs && now - f.since > 180) f.digs = true;
  const finger = [...fingers.values()].find(f => f.digs);
  let line = null, dig = !!held || keys.has('KeyE');
  if (finger || tap) {
    const at = finger ?? tap;
    [dig, line] = [true, lineAt(at.x, at.y)];
    if (!finger && (tap.left -= dt) <= 0) tap = null;
  } else if (mouse.down) {
    dig = true;
    if (!locked()) line = lineAt(mouse.x, mouse.y);
  }
  if (mouse.free && mouse.over && !held && !coarse.matches) {
    const edge = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.62) / 0.38, h = edge(mouse.x / innerWidth * 2 - 1), v = edge(mouse.y / innerHeight * 2 - 1);
    sim.yaw -= h * 1.9 * dt;
    // The buttons are at the bottom and the top, so up and down go gently.
    sim.pitch = Math.max(-1.4, Math.min(1.1, sim.pitch - v * 0.8 * dt));
  }
  looked += dt;
  return { x, z, dig, line, looking: looked < 0.7 };
}

// ---- the loop ----
function hud(dt) {
  write('moneyText', `$${innerWidth < 960 ? tiny(sim.money) : short(sim.money)}`);
  const ready = ['tool', ...Object.keys(UPS), ...Object.keys(HELPERS)].filter(id => sim.canBuy(id)).length;
  $('ready').hidden = !ready;
  write('ready', String(ready));
  if (sim.canBuy('tool') && sim.tool === 0) once1('tool', '<b>You can buy a rake!</b>Open the shop, at the top right.', pics.t1, 5);
  if ((toastFor -= dt) <= 0) {
    const [news] = waiting.splice(0, 1);
    if (news) toast(...news);
    else $('toast').classList.remove('on');
  }
  write('jobName', sim.over ? sim.place.name : `Find ${sim.place.needle.replace(/^The/, 'the')}`);
  const left = sim.cleared ? 'Not one straw left' : `${plural(sim.left, 'straw')} to go`, done = sim.cleared ? 1 : sim.done;
  $('bar').firstChild.style.transform = `scaleX(${done.toFixed(3)})`;
  if ($('bar').lastChild.textContent !== left) {
    $('bar').lastChild.textContent = left;
    $('bar').setAttribute('aria-valuenow', Math.floor(done * 100));
  }
  const itch = sim.fever >= 1;
  $('fever').style.transform = `scaleY(${sim.fever.toFixed(3)})`;
  act.classList.toggle('itch', itch);
  write('actText', itch ? 'Ah... ah...' : 'Dig');
  write('actMore', itch ? (coarse.matches ? 'Press to sneeze!' : 'F to sneeze!') : sim.last ? 'The last straw' : sim.needle.seen && !sim.over ? 'Get the needle!' : '');
  $('nextButton').hidden = !sim.over || foundIn > 0;
  const sniff = $('sniff');
  sniff.hidden = !sim.helpers.pig || sim.over;
  if (!sniff.hidden) {
    const wait = sim.sniffIn / sim.sniffWait;
    sniff.querySelector('i').style.transform = `scaleY(${wait.toFixed(3)})`;
    sniff.classList.toggle('can', !wait && !sim.needle.seen);
  }
  const to = sim.last ? { x: 0, z: 0 } : sim.over ? null : sim.needle.seen ? sim.needle : sim.ring, way = to ? world.turnTo(to, sim) : 0;
  $('spot').hidden = !way;
  if (way) $('spot').className = way > 0 ? 'left' : 'right';
  const at = tap ?? [...fingers.values()].find(f => f.digs) ?? (mouse.free && mouse.over ? mouse : null);
  $('dot').style.translate = at ? `${at.x - innerWidth / 2}px ${at.y - innerHeight / 2}px` : '';
}
function tick(dt) {
  if (slot && !stopped) {
    if (!dialogOpen()) {
      const input = wishes(dt), steps = Math.ceil(dt / 0.034);
      for (let i = 0; i < steps; i++) sim.step(dt / steps, foundIn > 0 ? {} : input);
      if ((saveIn -= dt) <= 0) {
        saveIn = 10;
        save();
      }
    }
    for (const e of sim.events.splice(0)) happen(e);
    hud(dt);
    if (foundIn > 0 && !dialogOpen() && (foundIn -= dt) <= 0) showFound();
  }
  world.draw(sim, dt);
  if (world.thump) {
    world.thump = false;
    sound.play('bale');
    if (slot) pop(`+$${tiny(sim.place.straws / 60 * sim.pay)}`);
  }
}

try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('noScene').hidden = false;
}
if (world) {
  const makers = { ...PICTURES };
  for (const id of Object.keys(ANIMALS)) makers[id] = ANIMALS[id];
  STACKS.forEach((s, n) => {
    makers[`n${n}`] = () => { const g = needleModel(n); if (n < 7) g.rotation.z = -0.5; return group(g); };
    for (const [id] of s.finds) makers[id] = () => findModel(id);
  });
  TOOLS.forEach((_, n) => { makers[`t${n}`] = () => { const g = toolModel(n); g.rotation.set(0.5, -0.9, 0); return group(g); }; });
  pics = pictures(makers);
  $('sniff').querySelector('img').src = pics.pig;
  world.resize();
  addEventListener('resize', () => world.resize());
  world.reset(sim);
  hud(0);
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
