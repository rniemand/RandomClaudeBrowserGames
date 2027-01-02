// The page of Undergrowth: fingers, keys, controller, what people say, the map, dialogs, saving and the loop.
const SLOTS = saveSlots('undergrowth'), settings = new SaveSlot('undergrowth'), choice = settings.read() ?? {};
const sound = new Sound();
sound.on = choice.sound !== false;
sound.music = choice.music !== false;
sound.listen();
let sim = new Sim(), world = null, sinceSave = 0, spare = 0, sunUp = 0, lonely = 0;
try {
  world = new World($('scene'));
} catch (error) {
  console.error(error);
  $('game').hidden = true;
  $('noScene').hidden = false;
}

// ---- pictures ----
const picture = studio({ size: 192, ground: 0xb8a888, sun: 2.6 });
const beetlePicture = (shell, hat) => picture(`beetle ${shell} ${hat}`, () => {
  const made = Assets.make('shell-beetle', SHELLS[shell].color, SHELLS[shell].mark);
  if (hat !== 'none') { const h = makeHat(hat); if (hat === 'scarf') pose(h, [0, 0.12, 0.27], [1], [1.1, 0, 0]); else pose(h, [0, 0.19, 0.05], [1], [-0.12, 0, 0]); (hat === 'scarf' ? made.body : made.head).add(h); }
  for (const o of made.claws) o.visible = false;
  return made.group;
}, [0.2, 0.55], 2);
const folkPicture = id => picture(`folk ${id}`, () => { const made = NEIGHBOURS[id][0](); return made.group; }, [0.15, 0.3], 1.25);
const birdPicture = () => picture('ladybird', () => makeLadybird().group, [0.25, 0.5], 1.3);

// ---- whose game ----
const save = () => { if (slot && !stopped) slot.write(sim.save()); };
const keepChoice = () => settings.write({ sound: sound.on, music: sound.music });
function open(which) {
  slot = which;
  stopped = false;
  sim = new Sim(slot.read() ?? {});
  forget();
  quiet();
  letGo();
  drawAgain();
  talking = null;
  saidOf.clear();
  lonely = sunUp = spare = 0;
  closeAll();
  world.reset(sim);
  save();
  if (sim.time < 5) toast('<b>Good morning!</b>What a storm that was', null, 4, true);
}
function showStart() {
  save();
  slot = null;
  letGo();
  showPlayers(SLOTS, {
    open,
    about(data) { const old = new Sim(data); return old.time < 1 ? 'New game' : `${old.lost.size} of ${LOST.length} ladybirds${old.sun ? ', and the sun is out' : ''}`; },
    art(data) { const old = new Sim(data ?? {}); return world ? beetlePicture(old.shell, old.hat) : ''; },
  });
}
guardSave(save, { hide: () => { letGo(); if (slot && !stopped && !dialogOpen()) openMenu(); } });
keepOpen('start', 'elsewhere');
closeButtons();
askFirst(() => { slot.write({}); $('sure').hidden = true; open(slot); });

// ---- moving ---- A finger on the left is a stick wherever it lands. On the right it jumps.
const pad = $('pad'), stick = $('stick'), jump = $('jump'), keys = new Set(), tilt = { x: 0, y: 0 }, held = { touch: false, button: false, key: false, up: false };
let thumb = null, finger = null;
const canPlay = () => slot && !stopped && !dialogOpen();
function letGo() {
  keys.clear();
  for (const k in held) held[k] = false;
  tilt.x = tilt.y = 0;
  thumb = finger = null;
  stick.classList.remove('on');
  stick.classList.add('rest');
  stick.firstElementChild.style.translate = '0 0';
  jump.classList.remove('on');
}
pad.addEventListener('pointerdown', e => {
  if (!canPlay()) return;
  grab(pad, e.pointerId);
  // A mouse only jumps: the keys walk.
  if (e.pointerType === 'mouse') { if (e.button === 0) { finger = e.pointerId; held.touch = true; } return; }
  if (!thumb && e.clientX < innerWidth * 0.58) {
    thumb = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
    stick.classList.remove('rest');
    stick.classList.add('on');
    stick.style.translate = `${e.clientX}px ${e.clientY}px`;
  } else { finger = e.pointerId; held.touch = true; }
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== thumb?.id) return;
  const most = 58;
  let dx = e.clientX - thumb.x0, dy = e.clientY - thumb.y0;
  const d = Math.hypot(dx, dy);
  if (d > most) {
    // The stick follows a thumb that goes on, so that turning back is felt at once.
    thumb.x0 += dx * (1 - most / d);
    thumb.y0 += dy * (1 - most / d);
    dx *= most / d;
    dy *= most / d;
    stick.style.translate = `${thumb.x0}px ${thumb.y0}px`;
  }
  thumb.x = dx / most;
  thumb.y = -dy / most;
  stick.firstElementChild.style.translate = `${dx}px ${dy}px`;
});
for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, e => {
  if (e.pointerId === thumb?.id) { thumb = null; stick.classList.remove('on'); stick.classList.add('rest'); stick.firstElementChild.style.translate = '0 0'; }
  if (e.pointerId === finger) { finger = null; held.touch = false; }
});
jump.addEventListener('pointerdown', e => { e.preventDefault(); grab(jump, e.pointerId); if (canPlay()) { held.button = true; jump.classList.add('on'); } });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) jump.addEventListener(type, () => { held.button = false; jump.classList.remove('on'); });
for (const el of [jump, pad]) el.addEventListener('contextmenu', e => e.preventDefault());

const MOVES = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !canPlay()) return;
  if (MOVES[e.code]) {
    // Up jumps too, from the ground. On a wall and in soil it goes up.
    if (MOVES[e.code][1] > 0 && !e.repeat && sim.body.ground && !sim.body.cling && !sim.body.soil) held.up = true;
    keys.add(e.code);
  } else if (['Space', 'Enter', 'KeyZ'].includes(e.code)) { if (!e.repeat) held.key = true; }
  else if (e.code === 'KeyM') openMap();
  else if (e.code === 'Escape' || e.code === 'KeyP') openMenu();
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if (MOVES[e.code]?.[1] > 0) held.up = false;
  if (['Space', 'Enter', 'KeyZ'].includes(e.code)) held.key = false;
});
addEventListener('blur', letGo);
function steer() {
  let x = 0, y = 0;
  for (const code of keys) { x += MOVES[code][0]; y += MOVES[code][1]; }
  if (thumb) ({ x, y } = thumb);
  else if (tilt.x || tilt.y) ({ x, y } = tilt);
  // A thumb is never quite level, and half a push is still walking.
  const full = v => Math.sign(v) * smooth(0.22, 0.62, Math.abs(v));
  sim.input = { x: full(x), y: full(y), jump: Object.values(held).some(Boolean) };
}

// ---- what people say ----
let talking = null;
const saidOf = new Map();
function chat(dt) {
  const id = sim.near, box = $('bubble');
  if (id !== talking?.id) {
    talking = null;
    if (id) { const lines = TALK[id](sim), key = lines.join(); talking = { id, lines, key, n: saidOf.get(id)?.key === key ? saidOf.get(id).n : 0, left: 0 }; talking.n--; }
  }
  if (talking) {
    const lines = TALK[id](sim), key = lines.join();
    if (key !== talking.key) Object.assign(talking, { lines, key, n: -1, left: 0 });
    if ((talking.left -= dt) <= 0 && (talking.n < talking.lines.length - 1 || talking.n < 0)) {
      talking.n++;
      const line = talking.lines[talking.n];
      talking.left = 1.7 + line.length * 0.062;
      // Coming back later, somebody starts again once all has been said.
      saidOf.set(id, { key, n: talking.n >= talking.lines.length - 1 ? 0 : talking.n + 1 });
      box.firstElementChild.textContent = NAMES[id];
      box.lastElementChild.textContent = line;
      if (line !== '…') sound.happen('talk');
      box.hidden = false;
      talking.w = box.offsetWidth;
      talking.h = box.offsetHeight;
    }
    const f = FOLK.find(t => t.id === id), high = { mother: 1.5, snail: 1.6, ant: 1.5, gnome: 4.6, spider: 1.7, moth: 2, toad: 2.1, bee: 1.9, mole: 1.9, worm: 2 }[id], { w, h } = world.size;
    let at = world.spot(f.x, f.y + high, -1.2), left = clamp(at.x - talking.w / 2, 10, w - talking.w - 10), top = clamp(at.y - talking.h - 14, 68, h - talking.h - 10);
    box.style.translate = `${left}px ${top}px`;
    box.style.setProperty('--tail', `${clamp(at.x - left, 20, talking.w - 20)}px`);
  } else box.hidden = true;
}

// ---- what happens ----
const jumpWord = () => (coarse.matches ? 'Jump' : 'Space');
function happen(e) {
  world.happen(e, sim);
  if (!['area', 'lamp'].includes(e.type)) sound.happen(e.type);
  if (e.type === 'area') toast(`<b>${AREAS[e.id].name}</b>${e.fresh ? 'New!' : ''}`, null, e.fresh ? 3 : 1.6, messages.left <= 1);
  else if (e.type === 'lost') {
    const here = LOST.filter(l => l.area === e.area), left = here.filter(l => !sim.lost.has(l.id)).length, shell = Object.values(SHELLS).find(s => s.needs.lost === sim.lost.size);
    lonely = 0;
    if (sim.lost.size === LOST.length) setTimeout(() => { if (canPlay()) allHome(); }, 3200);
    else toast(`<b>${any(['Found one!', 'Off home!', 'There you are!', 'Thank you!'])}</b>${left ? `${left} more in ${AREAS[e.area].name.replace('The ', 'the ')}` : `That was the last one in ${AREAS[e.area].name.replace('The ', 'the ')}!`}`, birdPicture(), 2.8, true);
    if (shell) toast(`<b>A new shell: ${shell.name}</b>Look under Shells and hats in the menu`, null, 4);
    save();
  } else if (e.type === 'dew') {
    const shell = Object.values(SHELLS).find(s => s.needs.dew === sim.dew.size);
    if (shell) { toast(`<b>A new shell: ${shell.name}</b>For ${sim.dew.size} drops of dew`, null, 4); save(); }
    else if (sim.dew.size === DEW.length) toast('<b>Every last drop!</b>There is no more dew in the garden', null, 4);
  } else if (e.type === 'lamp') {
    if (e.fresh) { sound.happen('lamp'); toast(`<b>A lamp!</b>${LAMPS.find(l => l.id === e.id).name}`, null, 2.2); }
    lonely = Math.min(lonely, 60);
    save();
  } else if (e.type === 'skill') {
    const c = SKILL_CARDS[e.id];
    lonely = 0;
    $('mapButton').classList.add('new');
    $('giftPicture').src = folkPicture(c.who);
    write('giftTitle', c.title);
    write('giftSay', c.say);
    write('giftHow', coarse.matches ? c.touch : c.keys);
    write('giftMore', c.more);
    letGo();
    openDialog('gift');
    save();
  } else if (e.type === 'thing') { toast(`<b>${THING_NAMES[e.id]}!</b>Somebody will be glad to have it back`, picture(`thing ${e.id}`, () => makeThing(e.id)), 4, true); save(); }
  else if (e.type === 'given') { toast(`<b>A present: ${HATS[e.hat]}</b>Look under Shells and hats in the menu`, picture(`hat ${e.hat}`, () => makeHat(e.hat)), 5, true); save(); }
  else if (e.type === 'splash' || e.type === 'ouch') $('veil').classList.add('half');
  else if (e.type === 'back') { $('veil').classList.remove('half'); world.jumpTo(sim); }
  else if (e.type === 'sun') { sunUp = 4.5; save(); }
}
function sayWon(title, text) {
  write('wonTitle', title);
  write('wonText', text);
  write('wonStats', `${sim.lost.size} of ${LOST.length} ladybirds, ${sim.dew.size} of ${DEW.length} drops of dew, in ${minutes()}.`);
  letGo();
  openDialog('won');
}
const minutes = () => plural(Math.max(1, Math.round(sim.time / 60)), 'minute');
const sunshine = () => sayWon('The sun is out!', `It was resting on the other side of the sunflower. ${sim.lost.size < LOST.length ? 'Your map now shows everybody who is still lost. And there is a sun crown for you, under Shells and hats.' : 'Everybody is home, and everything is warm. There is a sun crown for you, under Shells and hats.'}`);
const allHome = () => { sound.happen('sun'); sayWon('Everybody is home!', `All thirty ladybirds are back with Mrs. Seven. ${sim.sun ? 'The garden is just as it should be.' : 'Now only the sun is missing.'}`); };

// A hint comes when it is of use, each once in a game.
const HINTS = {
  h1: [s => s.time < 30, () => (coarse.matches ? 'Put your left thumb down and push to walk' : 'Walk with the arrows')],
  h2: [s => s.time > 7 && s.time < 60, () => (coarse.matches ? 'Press Jump. Hold it to jump higher' : 'Jump with Space. Hold it to jump higher')],
  h3: [s => s.time > 75 && !s.skills.climb && s.area === 'bed', () => 'There is a big hole beside Hurry the snail. Jump in!'],
  h4: [s => s.body.cling, () => (coarse.matches ? 'Up you go! Press Jump to let go' : 'Up you go! Jump lets go')],
  h5: [s => s.skills.glide && !s.skills.dig && draftAt(s.body.x, s.body.y), () => `Warm air! Hold ${jumpWord()} to ride up`],
  h6: [s => s.body.soil, () => 'Dig any way you like: up, down and to the sides'],
  h7: [() => lonely > 150, () => 'Lost? The map shows where to go'],
};
let hintLeft = 0;
function teach(dt) {
  if ((hintLeft -= dt) > 0) return;
  write('hint', '');
  if (hintLeft > -1) return;
  const id = Object.keys(HINTS).find(h => !sim.told.has(h) && HINTS[h][0](sim));
  if (!id) return;
  sim.told.add(id);
  if (id === 'h7') $('mapButton').classList.add('new');
  write('hint', HINTS[id][1]());
  hintLeft = 5.5;
}

// ---- the map ----
function drawMap(scale) {
  const canvas = $('chart'), c = canvas.getContext('2d'), sharp = Math.min(3, Math.ceil(devicePixelRatio)) * scale;
  canvas.width = W * sharp;
  canvas.height = H * sharp;
  c.fillStyle = '#2a3d33';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const hex = (color, k) => `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`, tone = Object.fromEntries(Object.entries(AREAS).map(([id, a]) => [id, [hex(a.color, 1.15), hex(a.color, 0.24)]]));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!sim.seen[Math.floor(y / SEE) * SEE_W + Math.floor(x / SEE)]) continue;
    const t = tileAt(x, y), [air, earth] = tone[areaAt(x, y)];
    c.fillStyle = t === '~' ? '#3f9ccc' : t === ':' ? '#c99a62' : t === '^' ? '#b0405a' : t === '=' || t === '_' || t === 'M' ? '#f4f0c8' : SOLID.has(t) ? earth : air;
    c.fillRect(x * sharp, (H - 1 - y) * sharp, sharp + 0.5, sharp + 0.5);
  }
}
function openMap() {
  letGo();
  $('mapButton').classList.remove('new');
  lonely = 0;
  const { goal } = sim, sheet = $('sheet');
  write('goal', GOALS[goal.id]);
  $('mapHelp').hidden = sim.lamps.size < 2;
  openDialog('map');
  const scale = Math.max(3.4, sheet.clientWidth / W), paper = $('paper');
  paper.style.width = `${W * scale}px`;
  paper.style.height = `${H * scale}px`;
  drawMap(scale);
  const put2 = (el, x, y) => { el.style.left = `${x / W * 100}%`; el.style.top = `${(1 - y / H) * 100}%`; return el; }, marks = [];
  for (const l of LOST) if (sim.sun && !sim.lost.has(l.id)) marks.push(put2(element('span', { className: 'who' }), l.x, l.y + 0.5));
  for (const l of LAMPS) if (sim.lamps.has(l.id)) {
    const b = put2(element('button', { className: l.id === sim.lamp ? 'here' : '', title: l.name }), l.x, l.y + 1);
    b.setAttribute('aria-label', `Go to the lamp: ${l.name}`);
    b.onclick = () => travel(l.id);
    marks.push(b);
  }
  if (goal.x) marks.push(put2(element('span', { className: 'star', textContent: '★' }), goal.x, goal.y + 1));
  marks.push(put2(element('img', { className: 'me', src: beetlePicture(sim.shell, sim.hat), alt: 'You' }), sim.body.x, sim.body.y + 0.5));
  $('marks').replaceChildren(...marks);
  $('map').scrollTop = 0;
  sheet.scrollLeft = sim.body.x * scale - sheet.clientWidth / 2;
  sheet.scrollTop = (H - sim.body.y) * scale - sheet.clientHeight / 2;
  $('areas').replaceChildren(...Object.entries(AREAS).map(([id, a]) => {
    const been = sim.told.has(`a${id}`), here = LOST.filter(l => l.area === id), got = here.filter(l => sim.lost.has(l.id)).length, dewHere = DEW.filter(d => areaAt(d.x, d.y) === id), dewGot = dewHere.filter(d => sim.dew.has(d.id)).length, dot = element('i');
    dot.style.background = been ? `#${a.color.toString(16).padStart(6, '0')}` : '#b9b196';
    return element('li', {}, dot, been ? a.name : 'Somewhere new', element('small', {}, been ? `${got}/${here.length} ladybirds, ${dewGot}/${dewHere.length} dew` : ''));
  }));
}
function travel(id) {
  $('map').close();
  $('veil').classList.add('on');
  letGo();
  sim.goTo(id);
  setTimeout(() => { world.jumpTo(sim); $('veil').classList.remove('on'); }, 240);
  sound.happen('back');
  save();
}
$('mapButton').onclick = openMap;

// ---- the menu ----
function openMenu() {
  letGo();
  write('stats', `${sim.lost.size} of ${LOST.length} ladybirds, ${sim.dew.size} of ${DEW.length} drops of dew, ${sim.lamps.size} of ${LAMPS.length} lamps. Played for ${minutes()}.`);
  $('sure').hidden = true;
  tellSound();
  openDialog('menu');
}
$('menuButton').onclick = openMenu;
$('toStart').onclick = () => { $('menu').close(); showStart(); };
const tellSound = () => { write('soundButton', sound.on ? 'Sound is on' : 'Sound is off'); write('musicButton', sound.music ? 'Music is on' : 'Music is off'); };
$('soundButton').onclick = () => { sound.setOn(!sound.on); keepChoice(); tellSound(); };
$('musicButton').onclick = () => { sound.music = !sound.music; keepChoice(); tellSound(); };
function showWardrobe(focus) {
  $('mirror').src = beetlePicture(sim.shell, sim.hat);
  const card = (id, art, name, more, on, can, pick) => { const b = element('button', { disabled: !can, onclick: () => { pick(); world.wear(sim); save(); showWardrobe(id); } }, art, name, element('small', {}, more)); b.setAttribute('aria-pressed', on); b.dataset.id = id; return b; };
  $('shells').replaceChildren(...Object.entries(SHELLS).map(([id, s]) => { const art = element('i'); art.style.setProperty('--a', `#${s.color.toString(16).padStart(6, '0')}`); art.style.setProperty('--b', `#${s.mark.toString(16).padStart(6, '0')}`); const can = sim.opens(id); return card(id, art, s.name, can ? '' : needsText(s.needs), sim.shell === id, can, () => { sim.shell = id; }); }));
  $('hats').replaceChildren(...Object.entries(HATS).map(([id, name]) => { const can = sim.hasHat(id), art = id === 'none' ? element('i') : element('img', { src: picture(`hat ${id}`, () => makeHat(id)), alt: '' }); if (id === 'none') { art.style.setProperty('--a', '#fffaea'); art.style.setProperty('--b', '#d9cfae'); } return card(id, art, can ? name : '?', can ? '' : id === 'crown' ? 'Find the sun' : 'Help a neighbour', sim.hat === id, can, () => { sim.hat = id; }); }));
  openDialog('wardrobe');
  if (focus) document.querySelector(`#wardrobe [data-id="${focus}"]`)?.focus();
}
$('wardrobeButton').onclick = () => { $('menu').close(); showWardrobe(); };

// ---- the loop ----
let steps = 0, callIn = 3;
function tick(dt) {
  const on = canPlay();
  if (on) {
    steer();
    spare = Math.min(0.1, spare + dt);
    while (spare >= STEP) { spare -= STEP; sim.step(); }
    for (const e of sim.events.splice(0)) happen(e);
    lonely += dt;
    teach(dt);
    const b = sim.body, go = Math.abs(b.ground ? b.vx : b.cling ? b.vy : 0) + (b.soil ? Math.hypot(b.vx, b.vy) * 0.5 : 0);
    if ((steps += go * dt) > 1.1) { steps = 0; sound.happen(b.soil ? 'dig' : 'step'); }
    if (differs('glide', b.glide) && b.glide) sound.happen('open');
    // The lost ones call when somebody is near.
    if ((callIn -= dt) < 0) { callIn = 2.6; if (LOST.some(l => !sim.lost.has(l.id) && Math.hypot(l.x - b.x, l.y - b.y) < 9)) sound.happen('call'); }
    if (sunUp > 0 && (sunUp -= dt) <= 0) sunshine();
    if ((sinceSave += dt) > 10) { sinceSave = 0; save(); }
  }
  messageTick(on ? dt : 0);
  sound.play(sim.area, sim.sun, on);
  world.draw(sim, on ? dt : dt * 0.25);
  if (on) chat(dt);
  write('lostCount', `${sim.lost.size}/${LOST.length}`);
  write('dewCount', String(sim.dew.size));
}
if (world) {
  addEventListener('resize', () => world.resize());
  world.resize();
  world.reset(sim);
  letGo();
  showStart();
  runLoop(tick);
}

// ---- controller ----
usePad({
  play: canPlay,
  left: [(x, y) => { tilt.x = x; tilt.y = -y; }, 'Walk and climb'],
  right: null,
  a: ['Space', 'Jump. Hold to jump higher'],
  b: 'Space',
  x: ['KeyM', 'Map'],
  y: 'KeyM',
  rt: 'Space',
  start: ['KeyP', 'Menu'],
});
