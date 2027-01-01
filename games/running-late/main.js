// The page: fingers, keys, panels, dialogs, saving and the main loop.

// ---- what is kept ----
const metaSlot = new SaveSlot('running-late'), runSlot = new SaveSlot('running-late-journey');
const meta = { version: 1, sound: true, journeys: 0, arrivals: 0, reached: 0, delay: -1, met: [], pages: 0, best: {}, tips: 0 };
// Takes lasting results from stored data, checking each and keeping the better one.
function takeResults(d) {
  for (const [k, most] of [['journeys', 1e6], ['arrivals', 1e6], ['reached', LEGS], ['delay', DELAYS.length - 1], ['pages', PAGES.length], ['tips', 9]]) if (Number.isInteger(d[k]) && d[k] <= most) meta[k] = Math.max(meta[k], d[k]);
  if (Array.isArray(d.met)) meta.met = PLANTS.map(p => p.id).filter(id => meta.met.includes(id) || d.met.includes(id));
  if (d.best && typeof d.best === 'object') for (const id of Object.keys(ENGINES)) if (Number.isInteger(d.best[id]) && d.best[id] > 0) meta.best[id] = Math.max(meta.best[id] ?? 0, d.best[id]);
}
{
  const stored = metaSlot.read();
  if (stored) {
    meta.sound = stored.sound !== false;
    takeResults(stored);
  }
}
const storeMeta = () => metaSlot.write(meta, takeResults);
const unlocked = id => ({ plain: true, smoky: meta.reached >= 2 * PER_REGION, glass: meta.met.length >= 8, magpie: meta.arrivals > 0, late: meta.delay >= 2 })[id];

const sound = new Sound();
sound.on = meta.sound;
sound.listen();

let sim = new Sim({ seed: 'title', engine: 'plain' });
let playing = false, paused = false, fast = 1, stopHidden = false, mine = '';
let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.warn(error);
  $('noScene').hidden = false;
  $('game').hidden = true;
}
const store = () => {
  if (!playing || sim.s.over) return;
  runSlot.write(sim.s);
  mine = JSON.stringify(sim.s);
};
window.addEventListener('storage', e => {
  if (e.key === 'running-late-journey' && playing && e.newValue !== mine && !$('elsewhere').open) {
    playing = false;
    closeAll();
    $('elsewhere').showModal();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
window.addEventListener('pagehide', store);
$('reload').onclick = () => location.reload();

// ---- words and pictures ----
const ICONS = {
  power: ['#ffd95a', 'M11 1 4 11h5l-2 8 9-11h-6z'], water: ['#7fd0ff', 'M10 1C6 7 4 9 4 13a6 6 0 0 0 12 0c0-4-2-6-6-12z'], food: ['#a6e58c', 'M10 5c3-3 8-1 8 5s-4 9-6 9-1-1-2-1-1 1-2 1-6-3-6-9 5-8 8-5zM10 4c0-2 1-3 3-4 0 2-1 4-3 4z'],
  fuel: ['#ff9d45', 'M10 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 1 1 2 2 2 3 2-2 2-5 2-8z'], scrap: ['#d8a184', 'M2 13l6-9 4 3 6-2-3 9 2 4H4z'], parts: ['#b9c4ff', 'M8 1h4l.6 2.600 2 1.100L17 4l2 3.500-1.800 1.900v2L19 13l-2 3.500-2.500-.8-2 1.200L12 19H8l-.6-2.200-2-1.200-2.400.8L1 13l1.800-1.600v-2L1 7.500 3 4l2.500.7 2-1.100zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
};
const icon = k => `<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="${ICONS[k][0]}" fill-rule="evenodd" d="${ICONS[k][1]}"/></svg>`;
const WHY = { fitting: 'Being fitted', broken: 'Broken', off: 'Switched off', frozen: 'Frozen. It needs warmth, or an earlier train', hot: 'Overheated. It needs cooling, or a later train', hands: 'Nobody free to work it', fuel: 'Out of fuel', water: 'Out of water', scrap: 'Out of scrap', full: 'Resting: the store is full', dark: 'No sun' };
const BADGE = { broken: 'broken', frozen: 'frozen', hot: 'too hot', hands: 'no hands', fuel: 'no fuel', water: 'no water' };
const cap1 = t => t[0].toUpperCase() + t.slice(1);
const list = o => Object.entries(o).filter(([, n]) => n).map(([k, n]) => much(k, n)).join(', ') || 'nothing';
const priceTag = (cost, tag = 'span') => `<${tag} class="price">${Object.entries(cost).filter(([, n]) => n).map(([k, n]) => `<span class="${sim.s[k] >= n ? '' : 'bad'}">${much(k, n)}</span>`).join(' · ')}</${tag}>`;
const safe = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const minutes = n => `${n % 1 ? n.toFixed(1) : n} min`;
const lateness = e => (Math.abs(e) < 1 ? 'On time' : `${Math.floor(Math.abs(e))} min ${e > 0 ? 'early' : 'late'}`);

// Pictures of rooms and plants, taken once from the same models.
const pictures = {};
function takePictures() {
  const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(184, 160, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 184 / 160, 0.1, 50);
  const lamp = new THREE.DirectionalLight(0xfff0dd, 2.4);
  lamp.position.set(3, 5, 6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x887788, 1.7), lamp);
  camera.position.set(1.8, 2.6, 6.2);
  camera.lookAt(0, 1.05, 0);
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const shoot = (key, ...meshes) => {
    scene.add(...meshes);
    r.render(scene, camera);
    pictures[key] = canvas.toDataURL();
    scene.remove(...meshes);
  };
  for (const id of Object.keys(ROOMS)) {
    const s = roomShape(id), all = [new THREE.Mesh(s.solid, solid)];
    if (s.glow) all.push(new THREE.Mesh(s.glow, glow));
    if (id === 'planter') all.push(new THREE.Mesh(roomShape('beans').solid, solid));
    if (id === 'wind') { const b = new THREE.Mesh(roomShape('blades').solid, solid); b.position.set(0.25, 1.95, 0); b.rotation.y = -0.9; all.push(b); }
    shoot(id, ...all);
  }
  camera.position.set(0.9, 1.9, 4.2);
  camera.lookAt(0, 1.05, -0.2);
  for (const p of PLANTS) shoot(p.id, new THREE.Mesh(plantShape(p.id), solid));
  camera.position.set(0.5, 1.2, 3);
  camera.lookAt(0, 0.65, 0);
  for (let i = 0; i < 24; i++) shoot(`person ${i}`, new THREE.Mesh(personShape(i), solid));
  r.dispose();
  r.forceContextLoss();
}
const face = p => pictures[`person ${hash(p.name) % 24}`];

let sayLeft = 0;
function say(text, seconds = 3.2) {
  write('say', text);
  $('say').classList.add('on');
  sayLeft = seconds;
}
function pop(text, x, y, color = '#fff') {
  if ($('pops').childElementCount > 14) return;
  const b = element('b', {}, text);
  b.style.transform = `translate(${Math.min(x, innerWidth - 80)}px, ${y}px) translateX(-50%)`;
  b.style.color = color;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
}

// ---- the drawer: rooms, one room, engine, people, plants ----
const ui = { open: false, tab: 'rooms', placing: null, moving: null, planting: null, room: null };
let drawerKey = '';
const buildOpen = open => {
  if (!open) putDown();
  ui.open = open;
  ui.room = null;
  drawerKey = '';
  $('drawer').hidden = !open;
  document.body.classList.toggle('building', open);
  $('buildButton').classList.toggle('on', open);
  if (world) {
    world.mode = open ? 'build' : playing ? 'drive' : 'title';
    world.zoom = 1;
  }
  refresh();
};
function putDown() {
  ui.placing = ui.moving = ui.planting = null;
  drawerKey = '';
}
const placesFor = test => {
  const out = [];
  sim.s.cars.forEach((_, c) => { for (let f = 0; f < FLOORS; f++) for (let k = 0; k < COLS; k++) if (test(c, f, k)) out.push([c, f, k]); });
  return out;
};
const suited = (id, place) => PLANT[id].wants.every(w => sim.suits(w, sim.climate(...place)));
// Where the thing in hand can go. The fourth value marks the good places.
function offers() {
  if (ui.placing) return placesFor((c, f, k) => !sim.room(c, f, k) && !sim.wrong(ui.placing, c, f, k));
  if (ui.planting) return placesFor((c, f, k) => sim.room(c, f, k)?.id === 'planter').map(p => [...p, suited(ui.planting, p)]);
  if (ui.moving) return placesFor((c, f, k) => canMove(ui.moving, [c, f, k]));
  return [];
}
// Tries a move and takes it back, to see whether it would be allowed.
function canMove(a, b) {
  if (a.join() === b.join()) return false;
  const { cars } = sim.s, from = sim.room(...a), to = sim.room(...b);
  cars[a[0]][a[1]][a[2]] = to;
  cars[b[0]][b[1]][b[2]] = from;
  const ok = sim.sound(a[0]) && sim.sound(b[0]) && !(b[1] === 2 && !to && sim.here.line === 'low');
  cars[a[0]][a[1]][a[2]] = from;
  cars[b[0]][b[1]][b[2]] = to;
  return ok;
}
function tapPlace(place) {
  const [c, f, k] = place;
  if (ui.placing) {
    const id = ui.placing;
    if (sim.build(id, c, f, k)) {
      if (!sim.has(sim.cost(id))) putDown();
    } else {
      sound.play('no');
      say(sim.has(sim.cost(id)) ? sim.wrong(id, c, f, k) || 'There is something there already.' : 'You cannot afford that.');
    }
  } else if (ui.moving) {
    if (sim.move(ui.moving, [c, f, k])) {
      ui.room = [c, f, k];
      ui.moving = null;
    } else sound.play('no');
  } else if (ui.planting) {
    if (sim.plant(ui.planting, c, f, k)) {
      ui.room = [c, f, k];
      ui.planting = null;
    } else {
      sound.play('no');
      say('Plants need a garden.');
    }
  } else if (sim.room(c, f, k)) {
    sound.play('tap');
    if (!ui.open) buildOpen(true);
    ui.room = [c, f, k];
    if (world) world.pan = carX(c);
  }
  drawerKey = '';
  refresh();
}
const climateChips = c => {
  const say3 = (n, low, high, none) => (n >= 1 ? `${high}${n > 1 ? ` ${n}` : ''}` : n <= -1 ? `${low}${n < -1 ? ` ${-n}` : ''}` : none);
  return `<span>${say3(c.warm, 'Cold', 'Warm', 'Mild')}</span><span>${c.damp >= 1 ? 'Damp' : 'Dry'}</span><span>${c.light >= 1 ? 'Light' : 'Dark'}</span>`;
};
const wantChips = (id, c) => PLANT[id].wants.map(w => `<span class="${!c ? '' : sim.suits(w, c) ? 'yes' : 'no'}">${cap1(w)}</span>`).join('');
const TABS = { rooms: 'Rooms', engine: 'Engine, cars', people: 'People', plants: 'Plants' };
function drawDrawer() {
  if (!ui.open) return;
  const { s } = sim, chosen = ui.room && sim.list.find(l => [l.car, l.floor, l.col].join() === ui.room.join());
  if (!chosen) ui.room = null;
  const afford = Object.keys(ROOMS).map(id => +sim.has(sim.cost(id))).join(''), tab = chosen ? 'room' : ui.tab;
  const key = [tab, afford, ui.placing, ui.moving, ui.planting, ui.room, s.known.length, sim.price.toFixed(3), s.pots.join(), s.people.length, JSON.stringify(s.fittings), s.cars.length, chosen && [chosen.why, chosen.happy, JSON.stringify(chosen.climate), Math.round(chosen.power ?? 0), chosen.room.plant, sim.canRemove(...ui.room)],
    tab === 'engine' && [Math.round(s.scrap), Math.floor(s.parts), sim.weight], tab === 'plants' && sim.list.filter(l => l.room.plant).map(l => l.happy).join(), tab === 'people' && [sim.free, s.strain > 20, sim.beds]].join('|');
  if (key === drawerKey) return;
  drawerKey = key;
  const held = ui.placing ? `Place the ${ROOMS[ui.placing].name.toLowerCase()} in a lit space` : ui.moving ? 'Choose where it goes. Two rooms can swap' : ui.planting ? `Choose a garden for the ${PLANT[ui.planting].name.toLowerCase()}. Yellow ones suit it` : '';
  $('drawerHead').innerHTML = (held ? `<strong>${held}</strong><button data-do="down">Put down</button>` : Object.entries(TABS).map(([id, name]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}">${name}${id === 'plants' && s.pots.length ? ` (${s.pots.length})` : ''}</button>`).join('')) + '<button class="far" data-do="close">Close</button>';
  const body = $('drawerBody'), scrolled = body.firstElementChild?.scrollLeft ?? 0, from = body.dataset.tab === tab ? body.scrollLeft : 0;
  body.dataset.tab = tab;
  if (tab === 'rooms') {
    body.innerHTML = `<div class="cards">${[...s.known].reverse().sort((a, b) => BASICS.includes(a) - BASICS.includes(b) || BASICS.indexOf(a) - BASICS.indexOf(b)).map(id => `<button class="card ${sim.has(sim.cost(id)) ? '' : 'dear'} ${ui.placing === id ? 'on' : ''}" data-room="${id}"><img src="${pictures[id]}" alt=""><strong>${ROOMS[id].name}</strong>${priceTag(sim.cost(id))}<p>${ROOMS[id].says}${ROOMS[id].roof ? ' Roof only.' : ''}${ROOMS[id].hands ? ' Needs a worker.' : ''}</p></button>`).join('')}</div>`;
  } else if (tab === 'engine') {
    const car = sim.carCost;
    body.innerHTML = `<div class="lines"><div class="line"><p><b>Another car</b> Room for nine more rooms. ${s.cars.length} of ${CARS}. The train weighs ${sim.weight} tons.<br>${car ? priceTag(car) : 'The engine cannot pull more.'}</p><button data-do="car" ${sim.has(car) ? '' : 'disabled'}>Add</button></div>${Object.entries(FITTINGS).map(([id, f]) => { const cost = sim.fittingCost(id); return `<div class="line"><p><b>${f.name} ${s.fittings[id]} of 3</b> ${f.says}.<br>${cost ? priceTag(cost) : 'As good as it gets.'}</p><button data-fit="${id}" ${sim.has(cost) ? '' : 'disabled'}>Improve</button></div>`; }).join('')}</div>`;
  } else if (tab === 'people') {
    body.innerHTML = `<div class="lines"><p>${plural(s.people.length, 'person', 'people')}, ${plural(sim.beds, 'bed')}, ${s.strain > 20 ? '<span class="bad">all too hungry or thirsty to work</span>' : `${sim.free} free to work`}.</p>${s.people.map(p => `<div class="line"><p><b>${safe(p.name)}</b>, ${TRADES[p.trade].name.toLowerCase()}</p><p>${TRADES[p.trade].says}</p></div>`).join('')}</div>`;
  } else if (tab === 'plants') {
    const grown = sim.list.filter(l => l.room.plant);
    body.innerHTML = `<div class="lines">${s.pots.length + grown.length ? '' : '<p>No rare plants yet. Wild gardens have them. Each likes two things about a garden, such as warm and damp, and the rooms around it decide that.</p>'}${s.pots.map(id => `<div class="line"><p><b>${PLANT[id].name}</b> in a pot. ${PLANT[id].says}.</p><div class="chips">${wantChips(id)}</div><button data-plant="${id}">Plant</button></div>`).join('')}${grown.map(l => `<div class="line"><p><b>${PLANT[l.room.plant].name}</b> ${l.happy ? '<span class="good">thriving</span>' : '<span class="bad">sulking</span>'}. ${PLANT[l.room.plant].says}.</p><div class="chips">${wantChips(l.room.plant, l.climate)}</div><button data-see="${[l.car, l.floor, l.col]}">Look</button></div>`).join('')}</div>`;
  } else {
    const { room, def, climate, why, happy } = chosen, p = room.plant && PLANT[room.plant];
    const state = p && !why ? (happy ? '<span class="good">Thriving</span>' : '<span class="bad">Sulking: it does not like it here</span>') : why ? `<span class="${why === 'full' || why === 'fitting' ? '' : 'bad'}">${WHY[why]}</span>` : `<span class="good">Working</span>${chosen.power ? `, ${chosen.power.toFixed(1)} power` : ''}`;
    body.innerHTML = `<div class="detail"><img src="${pictures[p ? room.plant : room.id]}" alt=""><div><h3>${p ? p.name : def.name}</h3><p>${state}</p><div class="chips">${climateChips(climate)}</div><p>${p ? `${p.says}. Wants it ${p.wants.join(' and ')}.` : def.says}</p></div><div><div class="row">${room.broken ? `<button class="main" data-do="mend" ${sim.has(sim.mendCost) ? '' : 'disabled'}>Mend, 3 scrap</button>` : ''}<button data-do="move">Move</button><button data-do="switch">${room.on ? 'Switch off' : 'Switch on'}</button><button data-do="remove" ${sim.canRemove(...ui.room) ? '' : 'disabled'}>Take out, +${Math.floor(def.cost[0] / 2)}</button>${p ? '<button data-do="unplant">Lift the plant</button>' : ''}${room.id === 'planter' ? s.pots.map(id => `<button data-here="${id}">Plant ${PLANT[id].name}${suited(id, ui.room) ? ' ✓' : ''}</button>`).join('') : ''}</div></div></div>`;
  }
  body.scrollLeft = from;
  if (body.firstElementChild) body.firstElementChild.scrollLeft = scrolled;
}
$('drawer').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  sound.play('tap');
  if (d.tab) {
    ui.tab = d.tab;
    ui.room = null;
  } else if (d.room) {
    const again = ui.placing === d.room;
    putDown();
    if (!sim.has(sim.cost(d.room))) say(`You need ${list(sim.cost(d.room))}.`);
    else ui.placing = again ? null : d.room;
  } else if (d.plant) {
    putDown();
    if (sim.list.some(l => l.room.id === 'planter')) ui.planting = d.plant;
    else say('Build a garden first.');
  } else if (d.here) sim.plant(d.here, ...ui.room);
  else if (d.see) ui.room = d.see.split(',').map(Number);
  else if (d.fit) sim.buyFitting(d.fit);
  else if (d.do === 'close') return buildOpen(false);
  else if (d.do === 'down') putDown();
  else if (d.do === 'car') { sim.buyCar(); if (world) world.pan = null; }
  else if (d.do === 'mend') sim.mend(...ui.room);
  else if (d.do === 'switch') sim.toggle(...ui.room);
  else if (d.do === 'unplant') sim.unplant(...ui.room);
  else if (d.do === 'move') ui.moving = ui.room;
  else if (d.do === 'remove' && sim.remove(...ui.room)) ui.room = null;
  drawerKey = '';
  refresh();
};

// ---- the bars around the picture ----
$('stocks').innerHTML = GOODS.toSorted((a, b) => ['power', 'water', 'food', 'fuel', 'scrap', 'parts'].indexOf(a) - ['power', 'water', 'food', 'fuel', 'scrap', 'parts'].indexOf(b)).map(k => `<div class="stock" id="s-${k}" title="${cap1(k)}: what you have, the most you can hold, and the change per minute" style="--c:${ICONS[k][0]}">${icon(k)}<b><i style="font-style:normal"></i><span></span></b><em></em><u><i></i></u></div>`).join('');
$('throttle').innerHTML = NOTCHES.map((n, i) => `<button data-notch="${i}">${n.name}</button>`).join('');
$('throttle').onclick = e => { const n = e.target.closest('button')?.dataset.notch; if (n) notch(Number(n)); };
function notch(n) {
  if (!playing || sim.s.over) return;
  const was = sim.s.notch;
  sim.setNotch(n);
  if (sim.s.notch !== was) sound.play(sim.s.notch > was ? 'whistle' : 'tap');
  refresh();
}
const PAUSE = '<svg viewBox="0 0 20 20"><path d="M4 2h4v16H4zM12 2h4v16h-4z"/></svg>', PLAY = '<svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg>';
function setPause(on) {
  paused = on;
  $('pause').innerHTML = on ? PLAY : PAUSE;
  $('pause').setAttribute('aria-label', on ? 'Go on' : 'Pause');
  $('pause').classList.toggle('on', on);
}
$('pause').onclick = () => { sound.play('tap'); setPause(!paused); };
$('fast').onclick = () => { fast = fast % 3 + 1; sound.play('tap'); refresh(); };
$('buildButton').onclick = () => { sound.play('tap'); buildOpen(!ui.open); };
$('mapButton').onclick = () => { sound.play('tap'); showMap(); };
$('menuButton').onclick = () => { store(); showMenu(); };
$('stopBack').onclick = () => { stopHidden = false; buildOpen(false); showStop(); };
$('points').onclick = e => {
  const i = e.target.closest('button')?.dataset.points;
  if (i === undefined) return;
  if (!sim.setPoints(Number(i))) { sound.play('no'); say('The train is too tall for that bridge.'); }
  refresh();
};
// Sets text and classes only where something changed, since this runs several times a second.
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
let pointsKey = '';
function refresh() {
  const { s } = sim;
  if (!world) return;
  const side = v => `${clamp((v - sim.nightAt) / (NIGHT - sim.nightAt) * 100, 0, 100)}%`;
  $('marker').style.left = side(s.eve);
  $('frostEdge').style.left = side(sim.frostAt);
  $('heatEdge').style.left = side(sim.heatAt);
  const drift = (s.speed - sim.pace) / 50 * 60, moving = s.stop ? '' : Math.abs(drift) < 0.6 ? ', keeping pace' : drift > 0 ? ', gaining' : ', falling behind';
  write('late', lateness(s.eve) + moving);
  $('late').className = s.eve < -20 || s.eve > 22 ? 'bad' : '';
  for (const k of GOODS) {
    const el = $(`s-${k}`), [, b, em, u] = el.children, n = sim.net(k), left = n < 0 ? s[k] / -n : 99;
    set(b.firstChild, String(Math.floor(s[k])));
    set(b.lastChild, ` / ${Math.round(sim.cap[k])}`);
    set(em, Math.abs(n) < 0.5 ? '' : `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(0)}`);
    u.firstChild.style.transform = `scaleX(${clamp(s[k] / sim.cap[k], 0, 1)})`;
    el.classList.toggle('low', !['scrap', 'parts'].includes(k) && (s[k] < 1 || left < 1));
  }
  write('legText', `${REGIONS[sim.region].name}, ${s.leg + 1} of ${LEGS}. ${LINES[sim.here.line].name}, then ${STOPS[sim.here.stop].name.toLowerCase()}.`);
  $('legBar').firstElementChild.style.transform = `scaleX(${s.dist / sim.length})`;
  const row = sim.map[s.leg + 1], key = [s.leg, s.node, s.points, sim.height > 2].join();
  if (key !== pointsKey) {
    pointsKey = key;
    $('points').innerHTML = row ? '<p>After that, the points:</p>' + sim.next.map((n, i) => `<button data-points="${i}" class="${i === s.points ? 'on' : ''}" aria-pressed="${i === s.points}" title="${LINES[row[n].line].about}" ${sim.canEnter(row[n]) ? '' : 'disabled'}>${STOPS[row[n].stop].name}<small>${LINES[row[n].line].name}${sim.canEnter(row[n]) ? '' : ': too tall'}</small></button>`).join('') : '';
  }
  [...$('throttle').children].forEach((b, i) => {
    b.classList.toggle('on', i === s.notch);
    b.setAttribute('aria-pressed', i === s.notch);
    // Red: the batteries would be drained by it.
    b.classList.toggle('dear', sim.flow.make.power - sim.flow.use.power - sim.drag * (NOTCHES[i].v / 10) ** 1.4 < -0.5);
  });
  set($('fast'), `${fast}×`);
  $('stopBack').hidden = !(s.stop && stopHidden);
  $('clock').style.visibility = s.stop ? 'hidden' : '';
  const chill = s.eve < sim.frostAt ? clamp((sim.frostAt - s.eve) / 14, 0.15, 0.9) : 0, heat = s.eve > sim.heatAt ? clamp((s.eve - sim.heatAt) / 14, 0.15, 0.8) : 0;
  $('cold').style.opacity = playing ? chill || heat : 0;
  $('cold').classList.toggle('hot', heat > 0);
  drawDrawer();
  hints();
}
function badges() {
  const box = $('badges'), bad = playing ? sim.list.filter(l => BADGE[l.why]) : [];
  while (box.childElementCount > bad.length) box.lastChild.remove();
  bad.forEach((l, i) => {
    const el = box.children[i] ?? box.appendChild(element('span', {}, element('i')));
    const [x, y] = roomAt(l.car, l.floor, l.col), p = world.toScreen(x, y + 1.1, 1.3);
    el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    el.className = l.why;
    set(el.firstChild, BADGE[l.why]);
  });
}

// ---- a first journey ----
const touch = matchMedia('(pointer: coarse)').matches;
const TIPS = [
  { when: () => sim.s.time > 1.5, done: () => sim.s.tally.grabs >= 3, text: 'Press the salvage beside the line. The arm picks up what you mark as it passes. You can drag over several.' },
  { when: () => sim.s.time > 14, done: () => sim.s.tally.built >= 1, text: 'You need more of everything. Press Build, choose a room and put it on the train. Time can be paused while you think.' },
  { when: () => sim.s.time > 34, done: () => sim.s.notch !== 2, text: 'The bar at the top is the evening. Stay out of the night on the left. Go brisk for a while to get ahead, as every stop will cost you minutes.' },
  { when: () => sim.s.time > 58 && !sim.s.stop, done: () => sim.s.leg > 0, text: 'The points decide where you go after the next stop. Works have plans for new rooms, halts have people, wild gardens have rare plants.' },
  { when: () => sim.s.pots.length > 0 && !sim.s.stop, done: () => sim.list.some(l => l.room.plant), text: 'You have a rare plant. Under Build, Plants shows what it wants. It needs a garden of its own, with the right rooms beside it.' },
];
function hints() {
  const t = TIPS[meta.tips];
  if (playing && t?.done()) {
    meta.tips++;
    storeMeta();
    return hints();
  }
  const show = playing && !!t && !sim.s.stop && !ui.open && t.when();
  $('hint').hidden = !show;
  if (show) set($('hint').firstElementChild, t.text);
}
$('hintDone').onclick = () => { meta.tips++; storeMeta(); hints(); };

// ---- stops ----
function closeAll() { for (const d of document.querySelectorAll('dialog[open]')) d.close(); }
function giveText(give) {
  const words = { person: 'a passenger', plant: 'a rare plant', print: 'plans for a room', page: 'a page' };
  return Object.entries(give ?? {}).map(([k, n]) => (words[k] ? (n > 1 ? 'two sets of plans' : words[k]) : much(k, sim.amount(k, n)))).join(', ');
}
function showStop() {
  const { s } = sim;
  if (!s.stop) return;
  const event = EVENT[s.stop.id], c = s.choice, box = $('stopBody'), foot = $('stopFoot');
  write('stopKind', `${STOPS[event.kind].name}. ${lateness(s.eve)}.`);
  write('stopTitle', event.title);
  box.innerHTML = '';
  foot.innerHTML = '';
  const look = element('button', {}, 'See to the train first');
  look.onclick = () => { stopHidden = true; $('stop').close(); buildOpen(true); };
  if (!s.stop.done) {
    write('stopText', event.text);
    event.options.forEach((o, i) => {
      const no = sim.blocked(o), min = sim.minutes(o), risky = s.eve - min <= sim.nightAt + 1;
      const what = [`${minutes(min)}${risky ? ', and the night would have you' : ''}`, o.pay && `costs ${list(o.pay)}`, `gives ${giveText(o.give)}`, o.odds && `${Math.round(o.odds * 100)}% chance that it goes wrong`].filter(Boolean).map(cap1).join('. ');
      const b = element('button', { className: 'option', disabled: !!no }, o.say, element('small', { className: risky ? 'bad' : '' }, `${what}.${no ? ` ${no}.` : ''}`));
      b.onclick = () => { sim.choose(i); drain(); store(); if (!sim.s.over) showStop(); };
      box.append(b);
    });
    const past = element('button', { className: 'option' }, 'Run through without stopping', element('small', {}, 'Costs no time.'));
    past.onclick = () => { sim.choose(-1); depart(); };
    box.append(past);
    foot.append(look);
  } else if (c?.list) {
    write('stopText', `${s.stop.done.then} ${{ print: 'Choose plans to keep.', plant: 'Choose a plant.', person: 'Who comes along?' }[c.kind]}`);
    c.list.forEach((what, i) => {
      const [img, name, text] = c.kind === 'print' ? [pictures[what], ROOMS[what].name, `${ROOMS[what].says}${ROOMS[what].roof ? ' Roof only.' : ''}${ROOMS[what].hands ? ' Needs a worker.' : ''}`]
        : c.kind === 'plant' ? [pictures[what], PLANT[what].name, `Wants it ${PLANT[what].wants.join(' and ')}. ${PLANT[what].says}.${meta.met.includes(what) ? '' : ' New to your book.'}`]
          : [face(what), what.name, `${TRADES[what.trade].name}. ${TRADES[what.trade].says}.`];
      const b = element('button', { className: 'pick' }, element('img', { src: img, alt: '' }), element('strong', {}, name), element('span', {}, text));
      b.onclick = () => { sim.take(i); drain(); store(); showStop(); };
      box.append(b);
    });
  } else {
    write('stopText', s.stop.done.then);
    const got = Object.entries(s.stop.done.gave);
    if (got.length) box.append(element('p', { className: 'good' }, `You take on ${got.map(([k, n]) => much(k, n)).join(', ')}.${got.some(([k]) => s[k] >= sim.cap[k] - 1) ? ' There was no room for more.' : ''}`));
    if (EVENT[s.stop.id] && pageNow) box.append(element('div', { className: 'page' }, element('b', {}, pageNow[0]), pageNow[1]));
    const go = element('button', { className: 'main' }, 'Depart');
    go.onclick = () => { sim.leave(); depart(); };
    foot.append(go, look);
  }
  if (!$('stop').open) $('stop').showModal();
  $('stop').scrollTop = 0;
}
let pageNow = null; // The page found at this stop.
function depart() {
  $('stop').close();
  stopHidden = false;
  pageNow = null;
  sound.play('whistle');
  drain();
  store();
  refresh();
}
$('stop').addEventListener('cancel', e => e.preventDefault());

// ---- the map ----
function showMap(at = null) {
  const { s } = sim, W = 128, H = 84, gap = 26, boxW = W - gap;
  const y = (row, k) => (row.length === 1 ? H : k * H) + 34;
  let lines = '', nodes = '';
  sim.map.forEach((row, i) => {
    const x = i * W + 6;
    if (i % PER_REGION === 0) lines += `<text x="${x}" y="18" fill="#ff9d45" font-size="16" font-weight="700">${REGIONS[i / PER_REGION].name}</text>`;
    row.forEach((n, k) => {
      const been = i < s.leg ? s.path[i] === k : i === s.leg && k === s.node, reach = i === s.leg + 1 ? sim.next.indexOf(k) : -1, set1 = reach >= 0 && reach === s.points;
      for (const j of n.to) {
        const hot = (been && i < s.leg && (i + 1 === s.leg ? s.node : s.path[i + 1]) === j) || (been && i === s.leg && sim.next[s.points] === j);
        lines += `<path d="M${x + boxW} ${y(row, k) + 26}C${x + boxW + 14} ${y(row, k) + 26} ${x + W - 14} ${y(sim.map[i + 1], j) + 26} ${x + W} ${y(sim.map[i + 1], j) + 26}" fill="none" stroke="${hot ? '#ff9d45' : '#7a6690'}" stroke-width="${hot ? 4 : 2}"/>`;
      }
      const fill = i === s.leg && been ? '#ff9d45' : set1 ? '#f6ead2' : been ? '#7a5a4a' : '#38264c', ink = (i === s.leg && been) || set1 ? '#2a1a30' : i < s.leg && !been ? '#9a88a8' : '#f6ead2';
      nodes += `<g role="button" tabindex="0" data-at="${i} ${k}"><rect x="${x}" y="${y(row, k)}" width="${boxW}" height="52" rx="8" fill="${fill}" stroke="${reach >= 0 ? '#f6ead2' : 'none'}" stroke-width="2"/><text x="${x + boxW / 2}" y="${y(row, k) + 22}" fill="${ink}" font-size="15" font-weight="700" text-anchor="middle">${STOPS[n.stop].name}</text><text x="${x + boxW / 2}" y="${y(row, k) + 41}" fill="${ink}" font-size="13" text-anchor="middle">${LINES[n.line].name}</text></g>`;
    });
  });
  $('mapBox').innerHTML = `<svg width="${LEGS * W}" height="${H * 3 + 24}">${lines}${nodes}</svg>`;
  const tell = (i, k) => {
    const n = sim.map[i][k], reach = i === s.leg + 1 && sim.next.includes(k);
    $('mapInfo').innerHTML = `<b>${LINES[n.line].name}</b>: ${LINES[n.line].about}<br><b>${STOPS[n.stop].name}</b>: ${STOPS[n.stop].about}.<br>${i === s.leg && k === s.node ? 'You are on your way there.' : reach ? (sim.canEnter(n) ? 'The points are set for this.' : 'The train is too tall for it.') : REGIONS[Math.floor(i / PER_REGION)].about}`;
  };
  $('mapBox').onclick = e => {
    const g = e.target.closest('g[data-at]');
    if (!g) return;
    const [i, k] = g.dataset.at.split(' ').map(Number), scroll = $('mapBox').scrollLeft;
    if (i === s.leg + 1 && sim.next.includes(k)) sim.setPoints(sim.next.indexOf(k));
    showMap([i, k]);
    $('mapBox').scrollLeft = scroll;
    refresh();
  };
  $('mapBox').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
  if (at) tell(...at);
  else {
    $('mapInfo').textContent = 'The outlined stops are the ones you can choose from. Press one to set the points for it, or any other to read about it.';
    if (!$('map').open) $('map').showModal();
    $('mapBox').scrollLeft = Math.max(0, (s.leg - 1) * W);
  }
}

// ---- the other dialogs ----
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();
const soundText = () => { for (const id of ['sound', 'soundTitle']) write(id, meta.sound ? 'Sound: on' : 'Sound: off'); };
for (const id of ['sound', 'soundTitle']) $(id).onclick = () => { meta.sound = !meta.sound; sound.setOn(meta.sound); storeMeta(); soundText(); };
soundText();
function showMenu() { if (!$('menu').open) $('menu').showModal(); }
$('toTitle').onclick = () => { store(); closeAll(); showTitle(); };
$('bookButton').onclick = $('menuBook').onclick = () => {
  $('bookBody').innerHTML = `<p>${plural(meta.arrivals, 'arrival')} in ${plural(meta.journeys, 'journey')}. ${Object.entries(meta.best).map(([id, n]) => `${ENGINES[id].name}: ${n}`).join('. ')}</p><h3>Rare plants, ${meta.met.length} of ${PLANTS.length}</h3><div class="plants">${PLANTS.filter(p => meta.met.includes(p.id)).map(p => `<div><img src="${pictures[p.id]}" alt="" width="92" height="80"><br><b>${p.name}</b><br>${p.about}<br><small>Wants it ${p.wants.join(' and ')}. ${p.says}.</small></div>`).join('')}</div>${meta.met.length < PLANTS.length ? '<p>The others are still out there, in wild gardens mostly.</p>' : ''}<h3>Pages, ${meta.pages} of ${PAGES.length}</h3>${PAGES.slice(0, meta.pages).map(([a, b]) => `<div class="page"><b>${a}</b>${b}</div>`).join('') || '<p>Signal boxes have them, mostly.</p>'}`;
  $('book').showModal();
  $('book').scrollTop = 0;
};
let picked = 'plain', delay = 0, saved = null, warned = false;
function drawTitle() {
  $('resume').innerHTML = saved ? `<button class="main">Go on<small>${ENGINES[saved.s.engine].name}, ${REGIONS[saved.region].name}, stop ${saved.s.leg + 1} of ${LEGS}, ${lateness(saved.s.eve).toLowerCase()}</small></button>` : '';
  if (saved) $('resume').firstElementChild.onclick = () => begin(saved);
  $('engines').innerHTML = Object.entries(ENGINES).map(([id, e]) => `<button data-engine="${id}" class="${id === picked ? 'on' : ''}" aria-pressed="${id === picked}">${unlocked(id) ? e.name : 'Locked'}</button>`).join('');
  const e = ENGINES[picked], open = unlocked(picked);
  write('engineAbout', open ? `${e.about}${meta.best[picked] ? ` Best: ${meta.best[picked]}.` : ''}` : `${e.unlock} to unlock ${e.name}.`);
  $('go').disabled = !open;
  $('go').classList.toggle('main', !saved);
  const most = Math.min(DELAYS.length - 1, meta.delay + 1);
  delay = Math.min(delay, most);
  $('delays').hidden = most < 1;
  write('delayText', delay ? `${plural(delay, 'delay')}. ${DELAYS.slice(1, delay + 1).join('. ')}.` : 'No delays. Add some for a harder journey.');
  $('delayLess').disabled = delay === 0;
  $('delayMore').disabled = delay === most;
  $('sure').hidden = !warned;
  write('go', warned ? 'Yes, set off again' : 'Set off');
}
function showTitle() {
  playing = false;
  stopHidden = false;
  setPause(false);
  const data = runSlot.read();
  saved = data && revive(data);
  if (data && !saved && !data.over) runSlot.keepDamaged(data);
  warned = false;
  buildOpen(false);
  if (saved) sim = saved;
  if (world) { world.mode = 'title'; world.jump = true; }
  drawTitle();
  if (!$('title').open) $('title').showModal();
}
$('title').addEventListener('cancel', e => e.preventDefault());
$('engines').onclick = e => { const id = e.target.closest('button')?.dataset.engine; if (id) { picked = id; sound.play('tap'); drawTitle(); } };
$('delayLess').onclick = () => { delay--; drawTitle(); };
$('delayMore').onclick = () => { delay++; drawTitle(); };
$('go').onclick = () => {
  if (saved && !warned) {
    warned = true;
    return drawTitle();
  }
  meta.journeys++;
  storeMeta();
  begin(new Sim({ seed: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, engine: picked, delay }));
  say('The evening moves off. So do you.', 4);
};
function begin(next) {
  sim = next;
  sim.events.length = 0;
  playing = true;
  closeAll();
  buildOpen(false);
  pointsKey = '';
  if (world) world.pan = null;
  sound.play('whistle');
  for (const id of sim.s.met) if (!meta.met.includes(id)) meta.met.push(id);
  store();
  refresh();
  if (sim.s.stop) showStop();
}
$('again').onclick = () => { $('end').close(); showTitle(); };
$('endTitlePage').onclick = () => { $('end').close(); showTitle(); };
$('end').addEventListener('cancel', e => e.preventDefault());

// What most likely slowed the train down, for next time.
function cause() {
  const { s } = sim, broken = sim.list.filter(l => l.why === 'broken').length;
  if (s.power < 2) return s.fuel < 1 && sim.list.some(l => l.room.id === 'boiler') ? 'The batteries were flat, and there was nothing left to burn.' : s.water < 1 ? 'The batteries were flat, and the boilers dry.' : `The batteries were flat. A train of ${sim.weight} tons needed more power than it made.`;
  if (s.strain > 20) return 'Nobody had eaten or drunk enough to work.';
  if (broken > 2) return `${broken} rooms were broken.`;
  return 'There was still power in the batteries. Going faster, sooner, might have done it.';
}
function showEnd(how) {
  const { s } = sim, r = sim.score, before = Object.keys(ENGINES).filter(unlocked);
  playing = false;
  runSlot.write({ over: true });
  if (how === 'home') {
    meta.arrivals++;
    meta.delay = Math.max(meta.delay, s.delay);
    meta.best[s.engine] = Math.max(meta.best[s.engine] ?? 0, r.total);
  }
  storeMeta();
  const fresh = Object.keys(ENGINES).filter(id => unlocked(id) && !before.includes(id));
  closeAll();
  buildOpen(false);
  const [, home, line] = HOMES.findLast(([least]) => r.total >= least);
  write('endKind', { home: 'Standstill', night: `${REGIONS[sim.region].name}, stop ${s.leg + 1} of ${LEGS}`, day: `${REGIONS[sim.region].name}, stop ${s.leg + 1} of ${LEGS}` }[how]);
  write('endTitle', { home: 'The evening stops here', night: 'The night caught up', day: 'Into the day' }[how]);
  write('endText', how === 'home' ? `You put the brake on and, for the first time, leave it on. The sun rolls along the hills and does not set. The kettle boils. Nobody looks out of the window. By the time the first beans are up, Standstill is ${home}. ${line}`
    : how === 'night' ? 'The windows went white, then the lamps went out, one room at a time. Everybody got off with what they could carry and walked west, briskly. You will need another train.' + ` ${cause()}`
      : 'The paint went first. Then the rails began to swim. Everybody sat down in the shade of the train and waited for evening to come to them, which, in fairness, it did.');
  $('endBody').innerHTML = `<div class="sums">${(how === 'home' ? [['People', r.people, r.people * 12], ['Rare plants', r.plants, r.plants * 5], ['Of those, thriving', r.happy, r.happy * 8], ['Rooms', r.rooms, r.rooms * 2], ...(s.delay ? [['Delays', s.delay, s.delay * 5]] : [])] : [['People', r.people, ''], ['Rare plants', r.plants, ''], ['Rooms', r.rooms, ''], ['Lumps picked up', s.tally.grabs, '']]).map(([a, n, p]) => `<span>${a}: ${n}</span><b>${p}</b>`).join('')}${how === 'home' ? `<span>Standstill</span><b>${r.total}</b>` : ''}</div>${fresh.map(id => `<p class="good">New engine: ${ENGINES[id].name}. ${ENGINES[id].about}</p>`).join('')}${how === 'home' && s.delay === meta.delay && meta.delay < DELAYS.length - 1 ? '<p class="good">You can now set off with one more delay.</p>' : ''}`;
  $('end').showModal();
  sound.play(how === 'home' ? 'home' : 'lost');
}

// ---- what happened ----
function happen(e) {
  const at = (car, floor, col) => { const [x, y] = roomAt(car, floor, col); return [x, y + 1.1, 1]; };
  if (e.type === 'grab') {
    const x = clamp(sim.ahead(e.item), -40, 30), z = LANE[e.item.z], p = world.toScreen(x, 1.6, z);
    if (e.item.kind === 'rock') { world.blow([sim.ahead(e.item), 1, 0], 14, { color: 0x9a8a7e, size: 0.6, speed: 7, up: 4 }); sound.play('chip'); }
    else { world.blow([x, 0.6, z], 4, { color: 0xd8c8a8, size: 0.25, speed: 2, up: 1.2, life: 0.7 }); sound.play(e.kind === 'parts' ? 'parts' : 'grab'); }
    pop(e.full ? `${e.kind} is full` : `+${much(e.kind, Math.round(e.got) || 1)}`, p.x, p.y, ICONS[e.kind][0]);
  } else if (e.type === 'chip') { world.blow([sim.ahead(e.item), 1, 0], 9, { color: 0x9a8a7e, size: 0.45, speed: 6, up: 4 }); sound.play('chip'); }
  else if (e.type === 'crash') { world.shake = 0.8; world.blow([1, 1, 0], 26, { color: 0x9a8a7e, size: 0.7, speed: 9, up: 5 }); sound.play('crash'); say('Rock on the line! Mark them early, or slow down.'); }
  else if (e.type === 'built') { world.blow(at(e.car, e.floor, e.col), 8, { color: 0xe8d8b8, size: 0.3, speed: 3, up: 1, life: 0.7 }); sound.play('built'); }
  else if (e.type === 'removed' || e.type === 'car' || e.type === 'fitting') sound.play('built');
  else if (e.type === 'mended') sound.play('mended');
  else if (e.type === 'broken') { world.blow(at(e.car, e.floor, e.col), 10, { color: 0x4a4444, size: 0.4, speed: 4, up: 2 }); say(`${ROOMS[e.id].name} broken. Press it to mend it.`); }
  else if (e.type === 'planted') { sound.play(e.happy ? 'took' : 'tap'); say(e.happy ? `${PLANT[e.id].name} likes it here.` : `${PLANT[e.id].name} sulks. It wants it ${PLANT[e.id].wants.join(' and ')}.`); }
  else if (e.type === 'took') {
    sound.play('took');
    if (e.kind === 'plant' && !meta.met.includes(e.what)) { meta.met.push(e.what); storeMeta(); }
  } else if (e.type === 'page') {
    if (meta.pages < PAGES.length) { pageNow = PAGES[meta.pages++]; storeMeta(); }
    else pageNow = ['A page', 'You have this one already. You have all of them. You read it again anyway.'];
  } else if (e.type === 'frost') { sound.play('cold'); say('Frost. Rooms that nothing warms stop working.'); }
  else if (e.type === 'dark') { sound.play('warn'); say('The night is close. Faster!'); }
  else if (e.type === 'last') { sound.play('warn'); say('The lamps are going out!'); }
  else if (e.type === 'heat') { sound.play('warn'); say('It is getting hot. People drink twice as much, and warm rooms overheat.'); }
  else if (e.type === 'noon') { sound.play('warn'); say('Too far into the day. Slow down!'); }
  else if (e.type === 'hungry') { sound.play('warn'); say(`Out of ${e.what}. Nobody can work until there is some.`, 5); }
  else if (e.type === 'left') { sound.play('lost'); say(`${e.name} has got off to look for something to eat.`, 5); }
  else if (e.type === 'points') sound.play('tap');
  else if (e.type === 'leg') {
    if (sim.s.leg > meta.reached) { meta.reached = sim.s.leg; storeMeta(); }
    if (sim.s.leg % PER_REGION === 0 && sim.s.leg) say(`${REGIONS[sim.region].name}. ${REGIONS[sim.region].about}`, 6);
    else if (sim.here.line !== 'plain') say(`${LINES[sim.here.line].name}. ${LINES[sim.here.line].about}`, 4);
  } else if (e.type === 'stop') { sound.play('stop'); stopHidden = false; buildOpen(false); showStop(); store(); }
  else if (e.type === 'over') showEnd(e.how);
}
function drain() {
  for (const e of sim.events.splice(0)) happen(e);
}

// ---- fingers ----
const canvas = $('scene'), fingers = new Map();
let press = null;
const all = () => placesFor((c, f, k) => !!sim.room(c, f, k));
const markAt = (x, y, on) => {
  const item = world.itemAt(sim, x, y, touch ? 44 : 34);
  if (!item || press?.done.has(item.n)) return false;
  const was = item.marked;
  sim.mark(item.n, on);
  press?.done.add(item.n);
  if (item.marked !== was) sound.play('mark');
  return true;
};
canvas.onpointerdown = e => {
  if (!playing || !world || e.button > 0) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size > 1) {
    press = null;
    return;
  }
  press = { x: e.clientX, y: e.clientY, pan: world.pan, moved: false, sweep: false, done: new Set() };
  if (world.mode === 'drive') press.sweep = markAt(e.clientX, e.clientY);
};
canvas.onpointermove = e => {
  if (!playing || !world) return;
  const f = fingers.get(e.pointerId);
  if (fingers.size === 2 && f && world.mode === 'build') {
    const [a, b] = [...fingers.values()], before = Math.hypot(a.x - b.x, a.y - b.y);
    f.x = e.clientX;
    f.y = e.clientY;
    world.zoom = clamp(world.zoom * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, before), 0.4, 3);
    return;
  }
  if (f) { f.x = e.clientX; f.y = e.clientY; }
  if (press) {
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) press.moved = true;
    if (press.moved && world.mode === 'drive') markAt(e.clientX, e.clientY, true);
    else if (press.moved) world.pan = (press.pan ?? world.pan) - (e.clientX - press.x) / Math.max(1, world.toScreen(1, 3, 0).x - world.toScreen(0, 3, 0).x);
  }
  if (e.pointerType === 'mouse') hover(e.clientX, e.clientY);
};
function hover(x, y) {
  let text = '';
  const item = world.mode === 'drive' && world.itemAt(sim, x, y, 34);
  if (item) text = item.kind === 'rock' ? `Rock: ${plural(item.hp, 'charge')} to clear` : `${cap1(item.kind)}${item.big ? ', a big one' : ''}`;
  else if (ui.placing || ui.moving) {
    // What the rooms around it would do to it there.
    const place = world.placeAt(offers(), x, y), c = place && sim.climate(...place);
    if (c) text = `Here it would be ${c.warm >= 1 ? 'warm' : c.warm <= -1 ? 'cold' : 'mild'}, ${c.damp >= 1 ? 'damp' : 'dry'} and ${c.light >= 1 ? 'light' : 'dark'}`;
  } else {
    const place = world.placeAt(all(), x, y), r = place && sim.list.find(l => [l.car, l.floor, l.col].join() === place.join());
    if (r) text = `${r.room.plant ? PLANT[r.room.plant].name : r.def.name}${r.why ? `: ${WHY[r.why].toLowerCase()}` : ''}`;
  }
  $('tip').hidden = !text;
  canvas.style.cursor = text || (ui.placing && world.placeAt(offers(), x, y)) ? 'pointer' : 'default';
  if (!text) return;
  set($('tip'), text);
  $('tip').style.transform = `translate(${Math.min(x + 14, innerWidth - 200)}px, ${y + 16}px)`;
}
canvas.onpointerleave = () => { $('tip').hidden = true; };
const lift1 = e => {
  fingers.delete(e.pointerId);
  const p = press;
  press = null;
  if (!p || p.moved || p.sweep || e.type === 'pointercancel' || !playing) return;
  const held = ui.placing || ui.moving || ui.planting;
  const place = (held && world.placeAt(offers(), e.clientX, e.clientY)) || world.placeAt(all(), e.clientX, e.clientY);
  // Salvage can be marked while building too.
  if (!held && !place && markAt(e.clientX, e.clientY)) return;
  if (place) tapPlace(place.slice(0, 3));
  else if (ui.room) { ui.room = null; refresh(); }
};
canvas.onpointerup = canvas.onpointercancel = lift1;
canvas.onwheel = e => {
  e.preventDefault();
  if (!playing || !world) return;
  if (world.mode === 'build') world.zoom = clamp(world.zoom * Math.exp(-e.deltaY * 0.0012), 0.4, 3);
};
canvas.oncontextmenu = e => { e.preventDefault(); if (ui.placing || ui.moving || ui.planting) { putDown(); refresh(); } };

const KEYS = {
  ' ': () => setPause(!paused), p: () => setPause(!paused), b: () => buildOpen(!ui.open), m: () => showMap(), f: () => $('fast').click(),
  w: () => notch(sim.s.notch + 1), arrowup: () => notch(sim.s.notch + 1), s: () => notch(sim.s.notch - 1), arrowdown: () => notch(sim.s.notch - 1),
  a: () => sideways(-1), arrowleft: () => sideways(-1), d: () => sideways(1), arrowright: () => sideways(1),
  e: () => { const i = sim.s.items.find(j => !j.marked && !j.taken && sim.ahead(j) > REACH[0] && sim.ahead(j) < sim.rockReach); if (i) { sim.mark(i.n, true); sound.play('mark'); } },
  escape: () => { if (ui.placing || ui.moving || ui.planting) putDown(); else if (ui.room) ui.room = null; else if (ui.open) buildOpen(false); else showMenu(); },
};
function sideways(by) {
  if (ui.open) world.pan = (world.pan ?? carX(sim.s.cars.length - 1)) + by * CAR / 2;
  else for (let i = sim.s.points + by; i >= 0 && i < sim.next.length; i += by) if (sim.setPoints(i)) break;
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !playing || dialogOpen()) return;
  const k = e.key.toLowerCase();
  // Space and Enter belong to a button that has the focus.
  if (k === ' ' && document.activeElement?.tagName === 'BUTTON' && document.activeElement.matches(':focus-visible')) return;
  if (k >= '1' && k <= '5') notch(Number(k) - 1);
  else if (KEYS[k]) KEYS[k]();
  else return;
  e.preventDefault();
  drain();
  refresh();
});

// ---- the loop ----
let saveIn = 5, drawIn = 0;
function tick(dt) {
  if (!world) return;
  const live = playing && !paused && !dialogOpen() && !sim.s.stop && !sim.s.over;
  if (live) {
    for (let left = dt * fast; left > 1e-6; left -= 1 / 30) {
      sim.step(Math.min(left, 1 / 30));
      if (sim.s.stop || sim.s.over) break;
    }
    if ((saveIn -= dt) <= 0) {
      saveIn = 5;
      store();
    }
  }
  drain();
  sound.roll(live ? sim.s.speed : 0, live ? dt * fast : 0);
  const idle = !playing && $('title').open;
  if (idle) sim.s.speed = 10;
  world.pace(dt);
  world.cover = ui.open ? $('drawer').offsetHeight / Math.max(1, world.h) : 0;
  world.offer(ui.open ? offers() : []);
  world.frame(ui.open && ui.room && !ui.placing ? ui.room : null);
  world.update(sim, live ? dt * fast : idle ? dt : 0);
  world.draw(sim, dt);
  badges();
  if (sayLeft > 0 && (sayLeft -= dt) <= 0) $('say').classList.remove('on');
  if ((drawIn -= dt) <= 0) {
    drawIn = 0.2;
    refresh();
  }
}
if (world) {
  takePictures();
  new ResizeObserver(() => world.resize()).observe($('game'));
  world.resize();
  setPause(false);
  showTitle();
  runLoop(tick);
}

// ---- controller ----
usePad({
  play: () => playing && !dialogOpen(),
  x: [on => on && setPause(!paused), 'Pause'],
  y: ['#buildButton', 'Build'],
  lb: [on => on && notch(sim.s.notch - 1), 'Slower'],
  rb: [on => on && notch(sim.s.notch + 1), 'Faster'],
  lt: [on => on && sideways(-1), 'Points left'],
  rt: [on => on && sideways(1), 'Points right'],
  b: ['Escape', 'Put down'],
});
