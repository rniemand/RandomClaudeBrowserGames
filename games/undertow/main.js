// Undertow: input, the control panel, playing turns back, saving and the main loop.

const $ = id => document.getElementById(id);
const SAVE_KEY = 'undertow-save';
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const STATION_KEYS = ['q', 'w', 'e', 't', 'y', 'u', 'i'];

// ---------------------------------------------------------------- saving

// `ranks` is the hardest rank open to each boat. `reached` is the furthest zone ever seen, and decides which boats are open.
const save = { version: 1, sound: true, boat: 'dogfish', rank: 0, ranks: {}, reached: 0, deepest: 0, dives: 0, wins: 0, helped: false, run: null };
function readSave() {
  let text = null;
  try {
    text = localStorage.getItem(SAVE_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    // Blocked storage leaves no text. Anything else is damaged, so a copy is kept.
    if (text) keepDamaged(text);
    return null;
  }
}
function keepDamaged(text) {
  try { localStorage.setItem(`${SAVE_KEY}-damaged`, text); } catch { /* Nothing more to try. */ }
}
// Takes the lasting results from stored data, checking each and keeping the better one.
function takeResults(data) {
  const best = (k, high) => { if (Number.isInteger(data?.[k]) && data[k] >= 0 && data[k] <= high) save[k] = Math.max(save[k], data[k]); };
  best('reached', ZONES.length);
  best('deepest', ZONES.at(-1).to);
  best('dives', 1e9);
  best('wins', 1e9);
  for (const id of Object.keys(BOATS)) {
    const rank = data?.ranks?.[id];
    if (Number.isInteger(rank) && rank > 0 && rank < RANKS.length) save.ranks[id] = Math.max(rank, save.ranks[id] || 0);
  }
}
const isOpen = id => save.reached > (BOATS[id].unlock ?? -1);
function loadSave() {
  const data = readSave();
  if (!data || typeof data !== 'object') return;
  save.sound = data.sound !== false;
  save.helped = data.helped === true;
  takeResults(data);
  if (own(BOATS, data.boat) && isOpen(data.boat)) save.boat = data.boat;
  if (Number.isInteger(data.rank) && data.rank >= 0) save.rank = Math.min(data.rank, save.ranks[save.boat] || 0);
  if (data.run) {
    if (Game.load(data.run)) save.run = data.run;
    else keepDamaged(JSON.stringify(data));
  }
}
function store() {
  // Another tab may have got further since.
  takeResults(readSave());
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be full or blocked; the game still plays.
  }
}

// ---------------------------------------------------------------- state

loadSave();
const world = new World($('view'));
const sound = new Sound();
sound.on = save.sound;

let screen = 'title';
let game = null;
let picked = null; // index of the die in hand
let swapping = null; // which offered station is waiting for a berth
let queue = []; // events not yet shown
let wait = 0; // seconds until the next one
let shown = null; // the numbers on the gauges
let theirs = false; // true while the creatures' half of a turn plays back
let note = ''; // a message that replaces the usual hint until the next action
let plates = [];
let cubes = [];

const write = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };

// ---------------------------------------------------------------- playing events back

// Seconds to wait after each kind of event. The rest are shown together with what follows.
const PAUSE = { fight: 0.9, hit: 0.14, dead: 0.45, theirs: 0.35, act: 0.2, hurt: 0.38, miss: 0.38, bled: 0.3, guard: 0.18, heal: 0.25, rage: 0.25, foul: 0.25, ink: 0.25, leak: 0.25, won: 0.7, cork: 0.7, zone: 0.4, lost: 2.2, home: 1.6 };
// Everything the player does goes through here. `act` changes the game, and what it did is then shown.
function perform(act) {
  if (hurry()) return false;
  note = '';
  const ok = act();
  if (!ok) { sound.react({ type: 'no' }); return false; }
  picked = null;
  queue.push(...game.events.splice(0));
  finish();
  pump(0);
  return true;
}
// Shows everything still waiting at once. True if the creatures were moving, so that a hasty tap does not also act.
function hurry() {
  const were = theirs || queue.some(e => ['theirs', 'fight', 'won', 'lost', 'home'].includes(e.type));
  const any = queue.length > 0;
  while (queue.length) show(queue.shift(), true);
  wait = 0;
  if (any) draw();
  return were;
}
function pump(dt) {
  wait -= dt;
  const busy = queue.length > 0;
  while (queue.length && wait <= 0) {
    const e = queue.shift();
    show(e, false);
    wait = PAUSE[e.type] ?? 0;
    if (e.type === 'station' && STATIONS[e.id].kind === 'weapon' && !world.still) wait = 0.24;
  }
  if (busy && !queue.length) draw();
}
function show(e, fast) {
  shown = e.now;
  sound.react(e);
  const foe = world.foes[e.foe];
  if (e.type === 'fight') {
    world.setFoes(game.s.fight?.foes.map(f => ({ id: f.id, hp: 1 })) ?? [], !fast && !world.still);
    makePlates();
  } else if (e.type === 'turn') {
    theirs = false;
    makeDice(true);
    draw();
  } else if (e.type === 'reroll') spinDice();
  else if (e.type === 'station' && STATIONS[e.id].kind === 'weapon' && !fast) world.shoot(e.id, lastAim);
  else if (e.type === 'hit') {
    world.flinch(e.foe, e.n > 14);
    float(foe, e.n ? `${e.n}` : 'Blocked', e.n > 14 ? 'big' : '');
  } else if (e.type === 'bled') { world.flinch(e.foe); float(foe, `${e.n}`, ''); }
  else if (e.type === 'dead') world.kill(e.foe);
  else if (e.type === 'bleed') float(foe, `Bleed ${e.n}`);
  else if (e.type === 'theirs') { theirs = true; document.body.dataset.theirs = ''; }
  else if (e.type === 'act') { world.lungeFoe(e.foe); plates[e.foe]?.next.replaceChildren(); }
  else if (e.type === 'hurt') {
    if (e.n) { world.jolt(e.n); float(null, `−${e.n}${e.why === 'air' ? ' no air' : e.why === 'leak' ? ' leak' : ''}`, 'bad big'); } else float(null, 'Braced', 'good');
  } else if (e.type === 'miss') float(null, 'Missed', 'good');
  else if (e.type === 'brace' && e.n) float(null, `Brace ${e.n}`, 'good');
  else if (e.type === 'air' && e.n > 0) float(null, `Air ${e.n}`, 'good');
  else if (e.type === 'air' && e.n < -game.breath) float(null, `Air −${-e.n}`, 'bad');
  else if (e.type === 'mend' && e.n) float(null, `Hull ${e.n}`, 'good');
  else if (e.type === 'foul') float(null, 'Tangled', 'bad');
  else if (e.type === 'ink') float(null, 'Inked', 'bad');
  else if (e.type === 'leak') float(null, 'Leaking', 'bad');
  else if (e.type === 'rage') float(foe, 'Angrier');
  else if (e.type === 'guard') float(foe, `Guard ${e.n}`);
  else if (e.type === 'heal') float(foe, `Heals ${e.n}`, 'good');
  else if (e.type === 'cork') float(null, 'The cork vest holds', 'good big');
  else if (e.type === 'zone') { world.setFoes([]); world.descend(game.s.zone); call(ZONES[game.s.zone].name); }
  else if (e.type === 'lost') { theirs = false; world.sinkBoat(); }
  else if (e.type === 'won') theirs = false;
  if (!theirs) delete document.body.dataset.theirs;
  drawGauges();
  drawPlates();
}
let lastAim = 0; // where the last shot was aimed, since the aim moves on at once if it kills
function float(foe, text, look = '') {
  const [x, y] = foe ? world.project(foe.x, foe.y + 0.3) : world.project(BOAT_X, 0.6);
  const el = document.createElement('span');
  el.textContent = text;
  el.className = look;
  // Floats close together in time are spread out so that they can all be read.
  const slot = $('floats').childElementCount % 4;
  el.style.left = `${Math.max(44, Math.min(world.size.w - 44, x + (slot % 2 ? 26 : -26) * (slot ? 1 : 0)))}px`;
  el.style.top = `${y - slot * 19}px`;
  $('floats').append(el);
  setTimeout(() => el.remove(), 1000);
}
function call(text) {
  write('call', text);
  $('call').classList.remove('on');
  void $('call').offsetWidth;
  $('call').classList.add('on');
}

// ---------------------------------------------------------------- the end of a dive

// The dive is stored after every action, and results are kept as soon as it ends.
function finish() {
  const { s } = game;
  save.reached = Math.max(save.reached, s.phase === 'home' ? ZONES.length : s.zone);
  save.deepest = Math.max(save.deepest, s.fight || s.phase === 'offer' ? game.depth : 0);
  const over = s.phase === 'lost' || s.phase === 'home';
  if (over && save.run) {
    save.dives++;
    if (s.phase === 'home') {
      save.wins++;
      if (s.rank + 1 < RANKS.length) save.ranks[s.boat] = Math.max(save.ranks[s.boat] || 0, s.rank + 1);
    }
  }
  save.run = over ? null : game.save();
  store();
}

// ---------------------------------------------------------------- above the panel

function drawGauges() {
  if (!shown) return;
  const { hull, maxHull, air, maxAir, block, flood, decoys } = shown;
  write('hullText', `${hull} of ${maxHull}`);
  write('airText', `${air} of ${maxAir}`);
  $('hullBar').style.transform = `scaleX(${hull / maxHull})`;
  $('airBar').style.transform = `scaleX(${air / maxAir})`;
  $('hullBar').closest('.gauge').classList.toggle('short', hull < maxHull * 0.3);
  $('airBar').closest('.gauge').classList.toggle('short', air < game.breath * 2);
  const states = [];
  if (block) states.push(`<li class="brace">Brace ${block}</li>`);
  if (decoys) states.push(`<li class="brace">Decoy${decoys > 1 ? ` ×${decoys}` : ''}</li>`);
  if (flood) states.push(`<li class="bad">Leak ${flood}</li>`);
  if (air < game.breath) states.push('<li class="bad">Out of air</li>');
  const html = states.join('');
  if ($('states').innerHTML !== html) $('states').innerHTML = html;
  const { zone, stop } = game.s;
  write('depthText', `${game.depth.toLocaleString()} m`);
  write('zoneText', ZONES[zone].name);
  const at = `${zone},${stop}`;
  if ($('stops').dataset.at !== at) {
    $('stops').dataset.at = at;
    $('stops').innerHTML = Array.from({ length: STOPS }, (_, i) => `<li class="${i < stop ? 'done' : i === stop ? 'here' : ''}"></li>`).join('');
  }
}
function makePlates() {
  $('foes').replaceChildren();
  plates = (game?.s.fight?.foes ?? []).map((foe, i) => {
    const el = document.createElement('button');
    el.className = 'foe';
    el.innerHTML = `<span class="next"></span><span class="low"><span class="name">${FOES[foe.id].name}</span><span class="meter"><i></i></span><span class="count"></span><span class="tags"></span></span>`;
    el.onclick = () => {
      if (theirs || queue.length) { hurry(); return; }
      if (game.aim(i)) { picked ??= null; note = aboutFoe(game.s.fight.foes[i]); finish(); draw(); }
    };
    $('foes').append(el);
    const [next, bar, count, tags] = ['.next', '.meter i', '.count', '.tags'].map(q => el.querySelector(q));
    return { el, next, bar, count, tags };
  });
}
// What a creature will do, in short for its plate and in words for the hint line.
function planChips(plan) {
  const hit = plan.hits.length ? [`<span class="chip hit">${plan.hits.every(n => n === plan.hits[0]) && plan.hits.length > 1 ? `${plan.hits[0]} × ${plan.hits.length}` : plan.hits.join(' + ')}</span>`] : [];
  const more = { guard: 'Guard', heal: 'Heal', foul: 'Tangle', leak: 'Leak', choke: 'Choke', rage: 'Rage', ink: 'Ink' };
  return [...hit, ...Object.keys(more).filter(k => plan[k]).map(k => `<span class="chip">${more[k]} ${plan[k]}</span>`)].join('');
}
function planWords(plan) {
  const said = [];
  const total = plan.hits.reduce((a, b) => a + b, 0);
  if (plan.hits.length > 1) said.push(`hit ${plan.hits.length} times for ${total} in all`);
  else if (plan.hits.length) said.push(`hit for ${total}`);
  if (plan.guard) said.push(`guard itself against ${plan.guard}`);
  if (plan.heal) said.push(`heal ${plan.heal}`);
  if (plan.foul) said.push(`tangle ${plural(plan.foul, 'die', 'dice')}`);
  if (plan.leak) said.push(`open a leak of ${plan.leak}`);
  if (plan.choke) said.push(`take ${plan.choke} air`);
  if (plan.rage) said.push(`grow angrier, for ${plan.rage} more a hit`);
  if (plan.ink) said.push('ink the water, costing you a reroll');
  return said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0];
}
function aboutFoe(foe) {
  const { name, shell, sting } = FOES[foe.id];
  return `${name} will ${planWords(game.intent(foe))}.${shell ? ` Its shell takes ${shell} off every hit.` : ''}${sting ? ` It stings for ${sting} whenever you hit it.` : ''}`;
}
function drawPlates() {
  const f = game?.s.fight;
  if (!f || !shown) return;
  plates.forEach((plate, i) => {
    const now = shown.foes[i];
    const foe = f.foes[i];
    if (!now) return;
    plate.el.hidden = now.hp <= 0;
    plate.bar.style.transform = `scaleX(${now.hp / foe.max})`;
    plate.count.textContent = `${now.hp} of ${foe.max}`;
    const tags = [];
    if (now.block) tags.push(`Guard ${now.block}`);
    if (now.breach) tags.push(`Bleed ${now.breach}`);
    if (now.pow) tags.push(`Rage ${now.pow}`);
    if (FOES[foe.id].shell) tags.push(`Shell ${FOES[foe.id].shell}`);
    if (FOES[foe.id].sting) tags.push(`Stings ${FOES[foe.id].sting}`);
    const html = tags.map(t => `<span class="chip">${t}</span>`).join('');
    if (plate.tags.innerHTML !== html) plate.tags.innerHTML = html;
    plate.el.classList.toggle('aimed', f.foes.length > 1 && f.target === i);
    if (!theirs && !queue.some(e => e.type === 'theirs') && game.s.phase === 'fight') {
      const next = planChips(game.intent(foe));
      if (plate.next.innerHTML !== next) plate.next.innerHTML = next;
      plate.el.setAttribute('aria-label', `Aim at: ${aboutFoe(foe)} Health ${foe.hp} of ${foe.max}.`);
    }
  });
}
// Keeps each plate around its creature.
function placePlates() {
  const n = plates.length;
  plates.forEach((plate, i) => {
    const foe = world.foes[i];
    if (!foe || plate.el.hidden) return;
    const [x, top] = world.project(foe.x + (foe.coming ? foe.coming * 6 : 0), foe.y + foe.high);
    const [, bottom] = world.project(foe.x, foe.y - foe.high * 0.72);
    const wide = Math.min(170, (world.size.w * (n > 2 ? 0.185 : n > 1 ? 0.235 : 0.42)));
    const y = Math.max(n > 1 && world.size.w < 640 ? 88 : 54, top - 30);
    plate.el.style.width = `${wide}px`;
    plate.el.style.height = `${Math.min(world.size.h - 4, bottom + 76) - y}px`;
    plate.el.style.transform = `translate(${Math.min(world.size.w - wide - 2, x - wide / 2)}px, ${y}px)`;
  });
}

// ---------------------------------------------------------------- dice

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const pips = v => PIPS[v].map(p => `<b style="grid-area:${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}"></b>`).join('');
// How to turn the cube so that each face comes to the front.
const TURNS = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
function makeDice(roll) {
  $('dice').replaceChildren();
  cubes = [];
  game.s.fight?.dice.forEach((_, i) => addDie(i, roll));
}
function addDie(i, roll) {
  const die = game.s.fight.dice[i];
  const el = document.createElement('button');
  el.className = `die c-${die.t}`;
  el.innerHTML = `<span class="cube">${CREW[die.t].faces.map((v, f) => `<i style="transform:rotateX(${-TURNS[f][0]}deg) rotateY(${-TURNS[f][1]}deg) translateZ(var(--half))">${pips(v)}</i>`).join('')}</span>`;
  $('dice').append(el);
  const cube = { el, box: el.firstChild, spin: 0, v: null };
  cubes.push(cube);
  if (roll) {
    cube.box.style.transform = `rotateX(${200 + Math.random() * 300}deg) rotateY(${Math.random() * 400 - 200}deg)`;
    void el.offsetWidth;
  }
  turnDie(i, roll);
  hold(el, i);
}
// The front face shows the die's worth now, which a tool may have changed since the roll.
function turnDie(i, spin) {
  const die = game.s.fight.dice[i];
  const cube = cubes[i];
  if (spin) cube.spin += 1 + (i % 2);
  const [x, y] = TURNS[die.face];
  cube.box.style.transform = `rotateX(${x + cube.spin * 360}deg) rotateY(${y}deg)`;
  if (cube.v !== `${die.face}:${die.v}`) {
    cube.v = `${die.face}:${die.v}`;
    cube.box.children[die.face].innerHTML = pips(die.v);
  }
}
function spinDice() {
  game.s.fight?.dice.forEach((die, i) => { if (cubes[i] && die.st === 'ready') turnDie(i, true); });
}
// Tapping picks a die up. Dragging carries it to a station.
function hold(el, i) {
  let from = null;
  let dragging = false;
  el.onpointerdown = e => {
    if (e.button || theirs || !canPick(i)) return;
    from = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
  };
  const over = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.station');
  el.onpointermove = e => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
    if (!dragging && Math.hypot(dx, dy) < 9) return;
    if (!dragging) { dragging = true; note = ''; picked = i; draw(); el.classList.add('drag'); }
    el.style.transform = `translate3d(${dx}px, ${dy}px, 60px)`;
    const at = over(e);
    for (const card of $('stations').children) card.classList.toggle('over', card === at && card.classList.contains('fits'));
  };
  const drop = e => {
    if (!from) return;
    from = null;
    if (!dragging) return;
    const at = e.type === 'pointerup' && over(e);
    el.classList.remove('drag');
    el.style.transform = '';
    // The click that follows a drag must not pick the die up again.
    setTimeout(() => { dragging = false; });
    if (at) useStation(Number(at.dataset.station));
    else { picked = null; draw(); }
  };
  el.onpointerup = drop;
  el.onpointercancel = drop;
  el.onclick = () => { if (!dragging) pickDie(i); };
}
function canPick(i) {
  return game?.s.phase === 'fight' && game.s.fight.dice[i]?.st === 'ready';
}
function pickDie(i) {
  if (hurry()) return;
  const die = game.s.fight?.dice[i];
  if (!die) return;
  if (die.st === 'held') { perform(() => game.release(game.s.stations.findIndex(m => m.held === i))); return; }
  if (die.st === 'foul') { note = 'That die is tangled. A reroll cuts it loose.'; draw(); return; }
  if (!canPick(i)) return;
  note = '';
  picked = picked === i ? null : i;
  draw();
}
function useStation(m) {
  if (hurry() || game.s.phase !== 'fight' || !game.s.stations[m]) return;
  if (picked === null) {
    if (game.s.stations[m].held !== null) { perform(() => game.release(m)); return; }
    // With one die that fits, or several alike, there is nothing to ask.
    const open = game.s.fight.dice.map((d, i) => i).filter(i => game.canPlace(i, m));
    if (!open.length || new Set(open.map(i => `${game.s.fight.dice[i].v}${game.s.fight.dice[i].t}`)).size > 1) {
      note = open.length ? `Pick a die for the ${STATIONS[game.s.stations[m].id].name}.` : game.s.stations[m].left ? 'No die fits there.' : 'That station is done for this turn.';
      draw();
      return;
    }
    picked = open[0];
  }
  const die = picked;
  if (!game.canPlace(die, m)) {
    const station = game.s.stations[m];
    note = station.left ? `The ${STATIONS[station.id].name} takes ${station.held !== null ? 'another of the same' : needText(stationNumbers(station)).toLowerCase()}.` : 'That station is done for this turn.';
    sound.react({ type: 'no' });
    draw();
    return;
  }
  lastAim = game.s.fight.target;
  perform(() => game.place(die, m));
}

// ---------------------------------------------------------------- the panel

function draw() {
  if (screen === 'title') { drawTitle(); return; }
  drawGauges();
  drawPlates();
  if (queue.length || theirs) return;
  const { phase } = game.s;
  $('fight').hidden = phase !== 'fight';
  $('panel').hidden = phase === 'fight';
  $('foes').hidden = phase !== 'fight';
  if (phase === 'fight') drawFight();
  else if (phase === 'choose') drawWays();
  else if (phase === 'offer') drawOffer();
  else drawEnd();
}
const kindClass = id => (STATIONS[id].kind === 'air' ? 'air-kind' : STATIONS[id].kind);
function drawFight() {
  const { fight: f, stations } = game.s;
  const die = picked === null ? null : f.dice[picked];
  $('stations').innerHTML = stations.map((m, i) => {
    const s = STATIONS[m.id];
    const p = stationNumbers(m);
    const ok = die && game.canPlace(picked, i);
    const need = m.held !== null ? `Another ${f.dice[m.held].v}` : needText(p);
    const uses = p.uses > 1 ? `<span class="uses" aria-label="${m.left} uses left">${'●'.repeat(m.left)}${'○'.repeat(p.uses - m.left)}</span>` : '';
    const body = ok ? `<span class="says">${p.pair && m.held === null ? 'First of two' : s.says(die.v, p, game, m)}</span>` : '';
    return `<button class="station ${kindClass(m.id)} ${m.left ? '' : 'spent'} ${ok ? 'fits' : ''}" data-station="${i}"><span class="name"><span>${s.name}${m.up ? ' +' : ''}</span></span><span class="need"><span>${need}${m.sum ? `, holding ${m.sum}` : ''}</span>${uses}</span>${body}<span class="text">${s.text(p)}</span></button>`;
  }).join('');
  while (cubes.length > f.dice.length) cubes.pop().el.remove();
  while (cubes.length < f.dice.length) addDie(cubes.length, false);
  f.dice.forEach((d, i) => {
    const { el } = cubes[i];
    turnDie(i, false);
    el.classList.toggle('picked', picked === i || d.st === 'held');
    el.classList.toggle('gone', d.st === 'used');
    el.classList.toggle('foul', d.st === 'foul');
    el.disabled = d.st === 'used';
    el.setAttribute('aria-label', `${CREW[d.t].name}: ${d.v}${d.st === 'foul' ? ', tangled' : ''}`);
    el.setAttribute('aria-pressed', picked === i);
  });
  $('reroll').disabled = !game.canReroll();
  $('reroll').innerHTML = `Reroll the rest<small>${f.rerolls ? `${f.rerolls} left` : 'None left'}</small>`;
  const lost = game.incoming();
  const air = game.s.air < game.breath ? 'out of air' : `uses ${game.breath} air`;
  $('end').innerHTML = `End turn<small>${lost ? `Lose ${lost} hull` : 'No damage coming'}, ${air}</small>`;
  let hint = note;
  if (!hint && die) hint = `${CREW[die.t].name}. ${CREW[die.t].text}`;
  if (!hint && f.dice.some(d => d.st === 'foul')) hint = 'Tangled dice are cut loose by a reroll.';
  if (!hint && !f.dice.some(d => d.st === 'ready')) hint = 'Everyone is at work. End the turn.';
  if (!hint) hint = save.dives || game.s.stats.fights > 2 ? '' : 'Tap a die, then a station. Red stations attack, blue ones protect you, green ones give air.';
  write('hint', hint);
}
const card = (i, { tag = '', name, need = '', text }, more = '') => `<button class="card" data-pick="${i}" ${more}><span class="tag">${tag}</span><span class="name">${name}</span>${need ? `<span class="need">${need}</span>` : ''}<span class="text">${text}</span></button>`;
function drawWays() {
  const { ways, zone, stop } = game.s;
  const crowd = ids => {
    const n = {};
    for (const id of ids) n[id] = (n[id] || 0) + 1;
    return Object.entries(n).map(([id, k]) => (k > 1 ? `${['', '', 'Two', 'Three'][k]} of: ${FOES[id].name}` : FOES[id].name)).join(' and ');
  };
  const about = way => ({
    fight: () => ({ tag: 'Creature', name: crowd(way.foes), text: 'Win, and take one thing aboard.' }),
    hard: () => ({ tag: 'Rough water', name: crowd(way.foes), text: 'A harder fight. Win, and choose a keepsake as well.' }),
    boss: () => ({ tag: 'No way round', name: FOES[way.foes[0]].name, text: 'It fills the whole passage.' }),
    pocket: () => ({ tag: 'Rest', name: 'Air pocket', text: 'Fill the tanks, then mend the hull or overhaul a station.' }),
    wreck: () => ({ tag: 'Salvage', name: 'Wreck', text: `Choose a keepsake without a fight. The search uses ${way.cost} air.` }),
  })[way.k]();
  write('hint', '');
  const title = stop === 0 ? ZONES[zone].name : ways.length > 1 ? 'Which way down?' : 'Straight down';
  const words = stop === 0 ? `${ZONES[zone].text} The crew uses ${game.breath} air a turn here.` : '';
  $('panel').innerHTML = `<h2>${title}</h2>${words ? `<p>${words}</p>` : ''}<div class="cards">${ways.map((w, i) => card(i, about(w))).join('')}</div>`;
}
function drawOffer() {
  const { offers, stations } = game.s;
  const offer = offers[0];
  write('hint', '');
  if (swapping !== null) {
    $('panel').innerHTML = `<h2>Every berth is full</h2><p>What comes out to make room for the ${describe(offer.items[swapping]).name}?</p><div class="cards">${stations.map((m, i) => card(i, { tag: 'Take out', name: `${STATIONS[m.id].name}${m.up ? ' +' : ''}`, need: needText(stationNumbers(m)), text: STATIONS[m.id].text(stationNumbers(m)) })).join('')}</div><div class="row"><button class="plain" data-do="unswap">Choose something else</button></div>`;
    return;
  }
  $('panel').innerHTML = `<h2>${offer.title}</h2><p>${offer.text}</p><div class="cards">${offer.items.map((item, i) => card(i, describe(item))).join('')}</div><div class="row"><button class="plain" data-do="skip">Take nothing</button></div>`;
}
function drawEnd() {
  const { s } = game;
  const won = s.phase === 'home';
  const next = won && s.rank + 1 < RANKS.length ? ` Rank ${s.rank + 1} is open for the ${BOATS[s.boat].name}.` : '';
  write('hint', '');
  $('panel').innerHTML = `<h2>${won ? 'The ringing stops' : 'Lost with all hands'}</h2>
    <p>${won ? `Nothing down here needs a bell any more. You put a line on it, blow the tanks and start the long way up.${next}` : `The ${BOATS[s.boat].name} went down in ${ZONES[s.zone].name.replace('The', 'the')}. The bell is still ringing.`}</p>
    <dl><div><dt>Depth</dt><dd>${game.depth.toLocaleString()} m</dd></div><div><dt>Fights</dt><dd>${s.stats.fights}</dd></div><div><dt>Turns</dt><dd>${s.stats.turns}</dd></div><div><dt>Damage done</dt><dd>${s.stats.damage.toLocaleString()}</dd></div><div><dt>Biggest hit</dt><dd>${s.stats.best}</dd></div></dl>
    <div class="row"><button class="go" data-do="again">Dive again</button><button class="plain" data-do="title">Title screen</button></div>`;
}
function drawTitle() {
  $('fight').hidden = true;
  $('panel').hidden = false;
  $('foes').hidden = true;
  const open = save.ranks[save.boat] || 0;
  const best = [save.deepest && `Deepest dive ${save.deepest.toLocaleString()} m.`, save.wins && `Reached the bell ${plural(save.wins, 'time')}.`].filter(Boolean).join(' ');
  write('hint', best);
  const boats = Object.entries(BOATS).map(([id, b]) => {
    const ok = isOpen(id);
    return card(id, { tag: ok ? `Hull ${b.hull}, air ${b.air}` : 'Locked', name: b.name, text: ok ? b.text : `Get past ${FOES[BOSSES[b.unlock]].name.replace(/^The/, 'the')} to open.` }, `aria-pressed="${save.boat === id}" ${ok ? '' : 'disabled'}`);
  }).join('');
  const ranks = open ? `<div id="rank"><button class="plain" data-do="easier" aria-label="Easier" ${save.rank ? '' : 'disabled'}>−</button><span>Rank ${save.rank}: ${RANKS[save.rank]}</span><button class="plain" data-do="harder" aria-label="Harder" ${save.rank < open ? '' : 'disabled'}>+</button></div>` : '';
  $('panel').innerHTML = `<div class="cards">${boats}</div>${ranks}
    <div class="row">${save.run ? `<button class="go" data-do="resume">Carry on<small>${BOATS[save.run.boat].name}, ${ZONES[save.run.zone].name}</small></button>` : ''}<button class="${save.run ? 'plain' : 'go'}" data-do="start">${save.run ? 'New dive' : 'Dive'}</button><button class="plain" data-do="help">How to play</button><button class="plain" data-sound></button><button class="plain" data-full-screen hidden>Full screen</button><a class="plain" data-all-games href="../../index.html">All games</a></div>`;
  drawSound();
}
function drawSound() {
  for (const el of document.querySelectorAll('[data-sound]')) el.textContent = save.sound ? 'Sound is on' : 'Sound is off';
}
function drawAboard() {
  const { crew, stations, charms } = game.s;
  const count = {};
  for (const id of crew) count[id] = (count[id] || 0) + 1;
  $('aboardText').innerHTML = `<h3>Crew</h3><ul class="list">${Object.entries(count).map(([id, n]) => `<li><b>${n > 1 ? `${n} × ` : ''}${CREW[id].name}</b> <small>${CREW[id].faces.join(', ')}</small><br>${CREW[id].text}</li>`).join('')}</ul>
    <h3>Stations, ${stations.length} of ${BERTHS} berths</h3><ul class="list">${stations.map(m => `<li><b>${STATIONS[m.id].name}${m.up ? ' +' : ''}</b> <small>${needText(stationNumbers(m))}, ${plural(stationNumbers(m).uses, 'use')} a turn</small><br>${STATIONS[m.id].text(stationNumbers(m))}</li>`).join('')}</ul>
    <h3>Keepsakes</h3>${charms.length ? `<ul class="list">${charms.map(id => `<li><b>${CHARMS[id].name}</b><br>${CHARMS[id].text}</li>`).join('')}</ul>` : '<p>None yet. Rough water, wrecks and bosses have them.</p>'}`;
}

// ---------------------------------------------------------------- moving between screens

function setScreen(name) {
  screen = name;
  document.body.dataset.screen = name;
  // The panel changes height, so the sea does too.
  draw();
  world.resize();
}
function toTitle() {
  queue = [];
  theirs = false;
  delete document.body.dataset.theirs;
  picked = swapping = null;
  note = '';
  game = null;
  plates = [];
  $('foes').replaceChildren();
  world.setFoes([]);
  world.setBoat(save.boat);
  world.arrive(0);
  world.tint();
  world.posing = true;
  setScreen('title');
}
function enter(next) {
  game = next;
  queue = [];
  theirs = false;
  picked = swapping = null;
  note = '';
  world.setBoat(game.s.boat);
  world.arrive(game.s.zone);
  world.posing = false;
  world.tint();
  game.tell('ready');
  shown = game.events.splice(0).at(-1).now;
  world.setFoes(game.s.fight?.foes ?? []);
  makePlates();
  makeDice(false);
  $('panel').scrollTop = 0;
  setScreen('dive');
}
async function start() {
  if (save.run && !(await ask('Leave the dive in progress?', 'Starting again gives it up for good.', 'Start again'))) return;
  if (save.run) { save.run = null; save.dives++; }
  enter(Game.start(save.boat, save.rank));
  save.run = game.save();
  store();
  sound.react({ type: 'dive' });
  if (!save.helped) {
    save.helped = true;
    store();
    $('helpBox').showModal();
  }
}
function ask(title, text, yes) {
  write('askTitle', title);
  write('askText', text);
  write('askYes', yes);
  const box = $('askBox');
  box.returnValue = 'no';
  box.showModal();
  return new Promise(done => box.addEventListener('close', () => done(box.returnValue === 'yes'), { once: true }));
}
function choose(i) {
  const { phase } = game.s;
  if (phase === 'choose') {
    sound.react({ type: 'dive' });
    perform(() => game.go(i));
  } else if (phase === 'offer') {
    if (swapping !== null) {
      const [at, out] = [swapping, game.s.stations[i]?.id];
      swapping = null;
      perform(() => game.take(at, out));
      return;
    }
    const item = game.s.offers[0].items[i];
    if (item?.k === 'station' && game.s.stations.length >= BERTHS) { swapping = i; draw(); return; }
    perform(() => game.take(i));
  }
}
const ACTIONS = {
  start, resume: () => enter(Game.load(save.run)), help: () => $('helpBox').showModal(), title: toTitle,
  again: () => { enter(Game.start(game.s.boat, game.s.rank)); save.run = game.save(); store(); },
  skip: () => perform(() => game.skip()), unswap: () => { swapping = null; draw(); },
  easier: () => { save.rank--; store(); draw(); }, harder: () => { save.rank++; store(); draw(); },
};
$('panel').onclick = e => {
  const el = e.target.closest('button');
  if (!el) return;
  if (el.dataset.do) ACTIONS[el.dataset.do]();
  else if (el.dataset.pick !== undefined && screen === 'title') {
    save.boat = el.dataset.pick;
    save.rank = Math.min(save.rank, save.ranks[save.boat] || 0);
    store();
    world.setBoat(save.boat);
    draw();
  } else if (el.dataset.pick !== undefined && !hurry()) choose(Number(el.dataset.pick));
};
$('stations').onclick = e => {
  const el = e.target.closest('.station');
  if (el) useStation(Number(el.dataset.station));
};
$('reroll').onclick = () => perform(() => game.reroll());
$('end').onclick = () => { perform(() => game.endTurn()); $('hint').textContent = ''; };
$('view').onclick = () => { if (game) hurry(); };
$('aboard').onclick = () => { drawAboard(); $('aboardBox').showModal(); };
$('menu').onclick = () => $('menuBox').showModal();
$('resume').onclick = () => $('menuBox').close();
$('menuHelp').onclick = () => { $('menuBox').close(); $('helpBox').showModal(); };
$('toTitle').onclick = () => { $('menuBox').close(); toTitle(); };
$('giveUp').onclick = async () => {
  $('menuBox').close();
  if (!save.run) { toTitle(); return; }
  if (!(await ask('Give up this dive?', 'The boat is lost. Records and boats you have opened stay.', 'Give up'))) return;
  save.run = null;
  save.dives++;
  store();
  toTitle();
};
document.addEventListener('click', e => {
  if (!e.target.closest('[data-sound]')) return;
  setSound(!save.sound);
});
function setSound(on) {
  save.sound = on;
  sound.setOn(on);
  if (on) sound.start();
  store();
  drawSound();
}
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => sound.start(), { capture: true });

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm') { setSound(!save.sound); return; }
  if (screen === 'title' || !game) return;
  const n = Number(key) - 1;
  if (hurry()) { e.preventDefault(); return; }
  const { phase } = game.s;
  if (phase !== 'fight') {
    if (key === 'escape' && swapping !== null) ACTIONS.unswap();
    else if (n >= 0 && n < $('panel').querySelectorAll('[data-pick]').length) choose(n);
    return;
  }
  if (n >= 0 && n < 9) pickDie(n);
  else if (STATION_KEYS.includes(key)) useStation(STATION_KEYS.indexOf(key));
  else if (key === 'r') $('reroll').click();
  else if (key === 'a') {
    const { foes, target } = game.s.fight;
    for (let i = 1; i <= foes.length; i++) if (game.aim((target + i) % foes.length)) { note = aboutFoe(foes[game.s.fight.target]); finish(); draw(); break; }
  } else if (key === 'escape') { picked = null; note = ''; draw(); }
  // Enter presses whatever has the focus, if that is a button of its own.
  else if (key === 'enter' && !e.target.closest('button, a')) $('end').click();
});

// ---------------------------------------------------------------- main loop

let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // The first frame can be stamped slightly before the script ran, hence the lower limit.
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  tick(dt);
}
function tick(dt) {
  if (game && !document.querySelector('dialog[open]')) pump(dt);
  world.draw(dt);
  if (screen === 'dive') placePlates();
}
new ResizeObserver(() => world.resize()).observe($('stage'));

drawSound();
toTitle();
requestAnimationFrame(frame);

// ---- controller ----
usePad({
  play: () => screen !== 'title' && !document.querySelector('dialog[open]'),
  x: ['KeyR', 'Roll again'],
  y: ['Enter', 'End the turn'],
  lb: ['KeyA', 'Aim at the next one'],
  b: ['Escape', 'Put the die back'],
  start: ['#menu', 'Menu'],
});
