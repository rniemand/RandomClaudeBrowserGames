// Well Preserved: the page. Fingers, mouse and keys, the dock, dialogs, saving and the main loop.

const TICK = 1 / 60;
const slot = new SaveSlot('well-preserved-save');
const save = { version: 1, sound: true, tips: true, dawnStop: true, wins: {}, best: {}, daily: null, season: null };
// Takes ribbons and records from stored data, keeping the better ones.
function takeResults(data) {
  for (const g of GARDENS) {
    const list = data.wins?.[g.id];
    if (Array.isArray(list)) {
      save.wins[g.id] ??= [];
      list.slice(0, SPICE.length).forEach((marks, spice) => {
        if (!Array.isArray(marks)) return;
        const mine = (save.wins[g.id][spice] ??= [false, false, false]);
        for (let i = 0; i < 3; i++) mine[i] ||= marks[i] === true;
      });
    }
    const best = data.best?.[g.id];
    if (Number.isInteger(best) && best > 0) save.best[g.id] = Math.min(best, save.best[g.id] ?? best);
  }
  const d = data.daily;
  if (d && typeof d.date === 'string' && Number.isInteger(d.night) && d.night > 0 && (!save.daily || d.date > save.daily.date || (d.date === save.daily.date && d.night < save.daily.night))) save.daily = { date: d.date, night: d.night };
}
let sim = null;
{
  const stored = slot.read();
  if (stored) {
    for (const key of ['sound', 'tips', 'dawnStop']) save[key] = stored[key] !== false;
    takeResults(stored);
    if (stored.season) {
      sim = Sim.load(stored.season);
      if (!sim) slot.keepDamaged(stored);
    }
  }
}
let started = false; // A season is on the table, and not just behind the title.
const store = () => {
  if (started) save.season = sim && !sim.over ? sim.save() : null;
  slot.write(save, takeResults);
};
const wonAt = (g, spice) => !!save.wins[g.id]?.[spice]?.[0];
const openGarden = i => i === 0 || SPICE.some((_, s) => wonAt(GARDENS[i - 1], s));

const sound = new Sound();
sound.on = save.sound;
sound.listen();

let world = null;
try {
  world = new World($('scene'));
} catch (error) {
  console.warn(error);
  $('noScene').hidden = false;
  $('game').hidden = true;
}

let speed = 0, fast = 1; // speed is 0 while time stands still, fast is what it goes back to
const setSpeed = n => {
  speed = n;
  if (n) fast = n;
  document.body.classList.toggle('stopped', !n);
  $('play').setAttribute('aria-label', n ? 'Stop time' : 'Start time');
  $('play').setAttribute('aria-pressed', !!n);
  $('speed').textContent = `${fast}×`;
};

// ---------------------------------------------------------------- short messages

let toastLeft = 0;
const toast = text => {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  toastLeft = 2.6;
};
const pop = (x, y, z, text, bad = false) => {
  if ($('pops').children.length > 9) return;
  const [px, py] = world.screen(x, y, z), b = element('b', { className: bad ? 'bad' : '' }, element('span', {}, text));
  b.style.transform = `translate(${px}px, ${py}px)`;
  $('pops').append(b);
  setTimeout(() => b.remove(), 1100);
};
const bump = id => {
  $(id).classList.remove('bump');
  void $(id).offsetWidth;
  $(id).classList.add('bump');
};
const no = text => { sound.play('no'); toast(text); };

// ---------------------------------------------------------------- building by hand

let tool = null; // what is being built, 'rub' for taking away, or null
let hand = null; // what the finger is doing: { how, ... }
let picked = null; // { b } or { i } shown in the panel
const fingers = new Map();
const touchy = e => e.pointerType !== 'mouse';
const setDown = (cell, k) => {
  const why = sim.refuse(k, cell);
  if (why) return no(why);
  sim.place(k, cell);
  // Fingers often build several, but not once the money is gone.
  if (sim.coins < sim.cost(k) || k === 'lantern') setTool(null);
  hear();
};
function setTool(k) {
  tool = k;
  if (k) pick(null);
  for (const b of $('dock').children) {
    b.classList.toggle('on', b.dataset.k === k);
    if (b.dataset.k) b.setAttribute('aria-pressed', b.dataset.k === k);
  }
  marks();
}
// Shows the ghost, the belt being drawn or the range of what is picked.
function marks() {
  if (!sim || !world) return;
  const h = hand;
  if (h?.how === 'build' || (h?.how === 'hover' && tool && tool !== 'rub')) {
    const kind = THINGS[tool], why = h.cell < 0 ? 'out' : sim.refuse(tool, h.cell);
    world.showGhost(tool, h.cell, !why, kind.tower ? sim.range({ k: tool, level: 0 }) : kind.light ? kind.light + sim.has('glow') : 0);
    tip(h.how === 'hover' && why === 'Not enough coins' ? why : why === 'out' ? '' : why ?? `${kind.name}: ${sim.cost(tool)}`, !!why, h);
  } else if (h?.how === 'belt' && h.trail.length > 1) {
    const { cost, why } = sim.quote(h.trail), end = sim.at[h.trail.at(-1)];
    world.showGhost(null);
    world.showTrail(h.trail, !why);
    tip(why || `${plural(cost, 'coin')}${end ? `, into the ${end.k === 'stall' ? 'stall' : THINGS[end.k].name.toLowerCase()}` : sim.belts[h.trail.at(-1)] ? ', joins the belt' : ''}`, !!why, h);
    return;
  } else {
    world.showGhost(null);
    tip('');
    const b = picked?.b;
    if (b && THINGS[b.k]?.tower) world.showRange({ x: b.x, z: b.y, reach: sim.range(b), box: true });
    else if (b) world.showRange({ x: b.x + (THINGS[b.k] ? 0 : 0.5), z: b.y + (THINGS[b.k] ? 0 : 0.5), box: true, big: !THINGS[b.k] });
    else if (picked) world.showRange({ x: picked.i % sim.w, z: Math.floor(picked.i / sim.w), box: true });
  }
  world.showTrail(null);
}
// The bubble above the finger, where the hand does not cover it.
function tip(text, bad = false, h = null) {
  $('tip').hidden = !text;
  if (!text) return;
  $('tip').textContent = text;
  $('tip').classList.toggle('bad', bad);
  const { offsetWidth: w, offsetHeight: hi } = $('tip'), above = h.touch ? 92 : 46;
  const x = Math.min(innerWidth - w - 6, Math.max(6, h.x - w / 2)), y = h.y - above - hi < 4 ? h.y + 60 : h.y - above - hi;
  $('tip').style.transform = `translate(${x}px, ${y}px)`;
}

const canvas = $('scene');
function down(e, k = null) {
  if (!started || dialogOpen() || sim.over) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) {
    // Two fingers always move the view, whatever the first one was doing.
    drop();
    hand = { how: 'pinch' };
    return marks();
  }
  if (fingers.size > 2) return;
  const cell = world.cell(e.clientX, e.clientY), h = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, cell, first: cell, touch: touchy(e), moved: false };
  if (e.pointerType === 'mouse' && e.button) hand = { ...h, how: 'pan', still: true };
  else if (k) hand = { ...h, how: 'build', dock: true };
  else if (tool === 'rub') {
    hand = { ...h, how: 'rub', did: 0 };
    if (sim.rub(cell)) { hand.did++; hear(); }
  } else if (tool) hand = { ...h, how: 'build' };
  else if (cell >= 0 && sim.canStart(cell)) hand = { ...h, how: 'belt', trail: [cell] };
  else hand = { ...h, how: 'pan' };
  marks();
}
function move(e) {
  const old = fingers.get(e.pointerId);
  if (!old) {
    if (!started || dialogOpen() || e.pointerType !== 'mouse' || !tool || tool === 'rub') return;
    hand = e.target === canvas ? { how: 'hover', x: e.clientX, y: e.clientY, cell: world.cell(e.clientX, e.clientY) } : null;
    return marks();
  }
  if (hand?.how === 'pinch') {
    const [a, b] = [...fingers.values()];
    if (b) {
      const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], wide = Math.hypot(a.x - b.x, a.y - b.y);
      Object.assign(old, { x: e.clientX, y: e.clientY });
      world.drag(mid, [(a.x + b.x) / 2, (a.y + b.y) / 2], Math.min(1.25, Math.max(0.8, Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, wide))));
    }
    return;
  }
  const from = [old.x, old.y];
  Object.assign(old, { x: e.clientX, y: e.clientY });
  if (!hand || hand.id !== e.pointerId) return;
  hand.x = e.clientX;
  hand.y = e.clientY;
  if (Math.hypot(hand.x - hand.x0, hand.y - hand.y0) > (hand.touch ? 10 : 5)) hand.moved = true;
  if (hand.how === 'pan') {
    if (hand.moved) world.drag(from, [hand.x, hand.y]);
    return;
  }
  reach();
}
// Follows the finger over the cells. Also called while the view slides along under it.
function reach() {
  const cell = world.cell(hand.x, hand.y);
  if (cell === hand.cell) {
    if (hand.how === 'build') marks();
    return;
  }
  hand.cell = cell;
  if (hand.how === 'belt') {
    const trail = sim.extend(hand.trail, cell);
    if (trail !== hand.trail) sound.play('cell', trail.length);
    hand.trail = trail;
    hand.left = true;
  } else if (hand.how === 'rub' && sim.rub(cell)) {
    hand.did++;
    hear();
  }
  marks();
}
function up(e) {
  if (!fingers.delete(e.pointerId)) return;
  if (hand?.how === 'pinch') {
    if (!fingers.size) hand = null;
    return;
  }
  if (!hand || hand.id !== e.pointerId) return;
  const h = hand;
  hand = null;
  if (e.type === 'pointercancel') return marks();
  if (h.how === 'build') {
    // Letting go over the dock puts it back.
    if (overDock(h.y) && h.dock) setTool(null);
    else if (h.cell >= 0) setDown(h.cell, tool);
    if (h.dock && tool) setTool(null);
  } else if (h.how === 'belt') {
    if (h.trail.length > 1) {
      const { why } = sim.quote(h.trail);
      if (why) no(why);
      else if (sim.lay(h.trail)) hear();
    } else if (!h.left) tap(h.cell);
  } else if (h.how === 'rub') {
    if (!h.did && !h.moved) {
      const b = sim.at[h.first];
      if (b && sim.remove(b)) hear();
      else no(b?.k === 'lantern' ? 'Lanterns stay for good' : 'Nothing here to take away');
    }
  } else if (h.how === 'pan' && !h.moved && !h.still) tap(h.cell);
  marks();
}
const drop = () => { hand = null; };
const overDock = y => y > $('dock').getBoundingClientRect().top - 6;
function tap(i) {
  if (i < 0) return pick(null);
  sound.play('tap');
  if (sim.hidden[i]) { toast('Too misty to see. A lantern nearby would help'); return pick(null); }
  const b = sim.at[i];
  if (b) pick(picked?.b === b ? null : { b });
  else if (sim.belts[i] || sim.bush[i]) pick(picked?.i === i ? null : { i });
  else pick(null);
}
canvas.addEventListener('pointerdown', e => {
  try { canvas.setPointerCapture(e.pointerId); } catch { /* It may be gone already. */ }
  down(e);
});
addEventListener('pointermove', e => { dockDrag(e); move(e); });
addEventListener('pointerup', e => { held = null; up(e); setTimeout(() => { skipClick = false; }); });
addEventListener('pointercancel', e => { held = null; up(e); });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (started) world.drag([e.clientX, e.clientY], [e.clientX, e.clientY], Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.0022));
}, { passive: false });
// Keeps an iPad from zooming, selecting or showing its magnifier.
canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
for (const type of ['gesturestart', 'contextmenu']) document.addEventListener(type, e => e.preventDefault());

// A thing can also be dragged straight out of the dock.
let held = null, skipClick = false;
function dockDrag(e) {
  if (!held || held.id !== e.pointerId || overDock(e.clientY)) return;
  const { k } = held;
  held = null;
  skipClick = true;
  setTool(k);
  down(e, k);
}
function fillDock() {
  const keys = Object.keys(THINGS).filter(k => sim.garden.can.includes(k));
  $('dock').replaceChildren(...keys.map((k, n) => {
    const b = element('button', { title: THINGS[k].about }, element('img', { src: thingPicture(k), alt: '' }), THINGS[k].name, element('span', { className: 'price' }));
    b.dataset.k = k;
    b.dataset.key = n + 1;
    b.onpointerdown = e => { held = { id: e.pointerId, k }; skipClick = false; if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); };
    b.onclick = () => {
      if (skipClick) { skipClick = false; return; }
      sound.play('tap');
      setTool(tool === k ? null : k);
    };
    return b;
  }));
  const side = (k, name, path, act) => {
    const b = element('button', { className: 'side' });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>${name}`;
    if (k) b.dataset.k = k;
    else b.id = 'undo';
    b.onclick = act;
    $('dock').append(b);
  };
  side('rub', 'Take away', '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>', () => { sound.play('tap'); setTool(tool === 'rub' ? null : 'rub'); });
  side(null, 'Undo', '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-4"/>', () => { if (sim.undo()) { pick(null); hear(); } else no('Nothing to undo'); });
  setTool(null);
}

addEventListener('keydown', e => {
  if (!started || dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  // A button that has the focus keeps its own keys.
  if ((k === ' ' || k === 'enter') && document.activeElement?.tagName === 'BUTTON' && document.activeElement.matches(':focus-visible')) return;
  const n = [...$('dock').children].find(b => b.dataset.key === k);
  if (n) setTool(tool === n.dataset.k ? null : n.dataset.k);
  else if (k === 'x') setTool(tool === 'rub' ? null : 'rub');
  else if (k === 'z') $('undo').click();
  else if (k === ' ') { e.preventDefault(); if (!e.repeat) $('play').click(); }
  else if (k === 'f') $('speed').click();
  else if (k === 'escape') {
    drop();
    if (tool) setTool(null);
    else if (picked) pick(null);
    else $('menuButton').click();
  } else if (k === '+' || k === '=' || k === '-') world.drag([innerWidth / 2, innerHeight / 2], [innerWidth / 2, innerHeight / 2], k === '-' ? 0.88 : 1.14);
  else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); keys.add(k); }
});
const keys = new Set();
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); fingers.clear(); held = null; if (hand) { drop(); marks(); } });
// Slides the view by keys, or when a belt or a new thing is dragged to the edge.
function slide(dt) {
  const on = (...list) => list.some(k => keys.has(k));
  let x = on('arrowright', 'd') - on('arrowleft', 'a'), y = on('arrowdown', 's') - on('arrowup', 'w');
  const active = (hand?.how === 'belt' && hand.left) || (hand?.how === 'build' && hand.moved);
  if (active) {
    const edge = 46, top = 74, low = $('dock').getBoundingClientRect().top;
    if (hand.x < edge) x = -1;
    else if (hand.x > innerWidth - edge) x = 1;
    if (hand.y < top) y = -1;
    else if (hand.y > low - 34 && !(hand.dock && hand.y > low)) y = 1;
  }
  if (!x && !y) return;
  const go = Math.min(innerWidth, innerHeight) * 0.7 * dt, mid = [innerWidth / 2, innerHeight / 2];
  world.drag(mid, [mid[0] - x * go, mid[1] - y * go]);
  if (active) reach();
}

// ---------------------------------------------------------------- the panel

function pick(what) {
  picked = what;
  drawPanel();
  if (what) uncover(what);
  if (!hand) marks();
}
// Slides the view if the panel hides what it is about.
function uncover({ b, i }) {
  const x = b ? b.x : i % sim.w, y = b ? b.y : Math.floor(i / sim.w), mid = innerWidth / 2;
  world.cover = $('low').offsetHeight;
  const [px, py] = world.screen(x, 0, y), box = $('panel').getBoundingClientRect(), under = py - (box.top - 60), over = px - (box.left - 60);
  if (under <= 0 || over <= 0 || px > box.right + 60) return;
  // On a phone held sideways the panel stands at the right, so the view goes left.
  if (innerHeight <= 460) world.drag([mid, innerHeight / 2], [mid - over, innerHeight / 2]);
  else world.drag([mid, innerHeight / 2], [mid, innerHeight / 2 - under]);
}
const goodsLine = list => {
  const p = element('div', { className: 'goods' });
  for (const [k, text] of list) p.append(element('span', {}, element('img', { src: itemPicture(k), alt: '', width: 26, height: 26 }), text));
  return p;
};
let panelKey = '';
function drawPanel(again = false) {
  const box = $('panel');
  if (picked?.b && picked.b.k !== 'stall' && picked.b.k !== 'nest' && !sim.things.includes(picked.b)) picked = null;
  if (picked?.i !== undefined && !sim.belts[picked.i] && (!sim.bush[picked.i] || sim.at[picked.i])) picked = null;
  if (!picked) { box.hidden = true; panelKey = ''; return; }
  const { b, i } = picked;
  // Redrawn only when something in it changed, so a press is never lost.
  const key = JSON.stringify([b ? [b.k, b.x, b.y, b.level, b.load, b.only, b.stock, b.doing, b.hp && Math.ceil(b.hp / 10)] : [i, sim.spec(i)], Math.floor(sim.coins / 5), sim.dark, sim.known.size, sim.layout]);
  if (again && key === panelKey) return;
  panelKey = key;
  const head = (image, title, text) => {
    const x = element('button', { className: 'x', onclick: () => pick(null) }, '×');
    x.setAttribute('aria-label', 'Close');
    return element('header', {}, element('img', { src: image, alt: '' }), element('div', {}, element('h2', {}, title), element('p', {}, text)), x);
  };
  const row = element('div', { className: 'row' }), parts = [];
  const button = (text, act, main = false, can = true) => {
    const el = element('button', { className: main ? 'main' : '', onclick: act }, text);
    if (!can) el.setAttribute('aria-disabled', 'true');
    row.append(el);
  };
  if (!b) {
    if (sim.belts[i]) {
      parts.push(head(itemPicture('R'), 'Belt', 'Drag from here to make a branch.'));
      button('Take up this piece', () => { sim.rub(i); hear(); pick(null); });
      button('Take up the whole line', () => { rubLine(i); hear(); pick(null); });
    } else {
      const f = sim.bush[i], cost = sim.cost('picker');
      parts.push(head(bushPicture(f), `${ITEMS[f].name}`, `Made into jam it is ${FRUIT[f].does}.`));
      button(`Put a picker here: ${cost}`, () => { setDown(i, 'picker'); pick(null); }, true, sim.coins >= cost);
    }
  } else if (b.k === 'stall') {
    parts.push(head(placePicture('stall'), 'Your stall', `Sells whatever a belt brings. ${plural(sim.shelf, 'jar')} left on the shelf.`));
    parts.push(goodsLine([...sim.known].sort((p, q) => sim.price(q) - sim.price(p)).map(k => [k, `${ITEMS[k].name} ${tidy(sim.price(k))}`])));
  } else if (b.k === 'nest') {
    parts.push(head(placePicture('nest'), 'The nest', b.hp > 0 ? `${Math.ceil(b.hp).toLocaleString()} of ${b.max.toLocaleString()} left. Towers in reach hit it whenever no pest is about.` : 'Gone for good.'));
  } else {
    const kind = THINGS[b.k], level = b.level ? ` ${'★'.repeat(b.level)}` : '';
    let text = kind.about;
    if (b.k === 'picker') text = `One of the ${ITEMS[b.fruit].name.toLowerCase()} every ${tidy(sim.making(b))} seconds.`;
    else if (kind.make) text = `${kind.about} Takes ${tidy(sim.making(b))} seconds.`;
    parts.push(head(thingPicture(b.k, b.level), kind.name + level, text));
    if (b.out && !b.to.length) parts.push(element('p', {}, 'Nothing takes away what it makes. Drag from it to lay a belt.'));
    if (kind.tower) {
      const hits = b.load.map(({ k, n }) => [k, `${plural(n, 'shot')} of ${tidy(sim.power(b, k))}`]);
      parts.push(b.load.length ? goodsLine(hits.slice(0, 6)) : element('p', {}, b.beside.length ? 'Empty. Nothing it wants has come by yet.' : 'Empty. It needs a belt right beside it.'));
      const kinds = [...sim.known].sort((p, q) => ITEMS[p].step - ITEMS[q].step);
      if (kinds.length > 1) {
        const only = element('div', { className: 'row only' }, 'Takes');
        for (const k of [null, ...kinds.slice(-8)]) {
          const el = element('button', { onclick: () => { b.only = k; sound.play('tap'); drawPanel(); } }, k ? element('img', { src: itemPicture(k), alt: ITEMS[k].name, width: 30, height: 30 }) : 'All');
          el.setAttribute('aria-pressed', b.only === k);
          el.title = k ? `Only ${ITEMS[k].name.toLowerCase()}` : 'Everything';
          only.append(el);
        }
        parts.push(only);
      }
    }
    const cost = sim.upCost(b);
    if (cost !== null) button(`Improve: ${cost}`, () => { if (sim.upgrade(b)) { hear(); drawPanel(); marks(); } else no('Not enough coins'); }, true, sim.coins >= cost);
    if (b.k !== 'lantern') button(`Take away: +${sim.worth(b)}`, () => { sim.remove(b); hear(); pick(null); });
  }
  if (row.children.length) parts.push(row);
  box.replaceChildren(...parts);
  box.hidden = false;
}
const tidy = n => (Math.round(n * 10) / 10).toLocaleString();
// Takes up a belt both ways, as far as the next machine or branch.
function rubLine(i) {
  const cells = [i], ahead = c => (sim.belts[c]?.length === 1 && sim.belts[c][0].outs.length === 1 ? sim.next(c, sim.belts[c][0].outs[0]) : -1);
  const plainCell = c => c >= 0 && sim.belts[c]?.length === 1 && sim.belts[c][0].outs.length === 1 && !cells.includes(c) && sim.feeds(c).length < 2;
  for (let c = ahead(i); plainCell(c); c = ahead(c)) cells.push(c);
  for (let c = i; ;) {
    const feeds = sim.feeds(c);
    if (feeds.length !== 1) break;
    c = sim.next(c, back(feeds[0]));
    if (!plainCell(c)) break;
    cells.push(c);
  }
  for (const c of cells) sim.rub(c);
}

// ---------------------------------------------------------------- what happens

let earned = 0, earnedIn = 0;
function hear() {
  for (const e of sim.events) {
    if (e.type === 'sold') { earned += e.got; sound.play('sold', e.got); }
    else if (e.type === 'fire') sound.play('fire', e.b.k);
    else if (e.type === 'hit') {
      const color = tintOf(e.item), jam = ITEMS[e.item].step;
      if (jam || Math.random() < 0.4) world.splat(e.x, e.y, color, e.splash ? 0.75 : 0.2);
      world.puff(e.x, 0.25, e.y, e.splash ? 9 : 3, { color, speed: e.splash ? 2.6 : 1.4, size: 0.07 });
      sound.play('hit', e.splash);
    } else if (e.type === 'fizz') world.puff(e.x, 0.3, e.y, 7, { color: 0xeaffd0, speed: e.reach * 3, up: 1, size: 0.07, life: 0.4 });
    else if (e.type === 'dead') {
      const boss = PESTS[e.p.k].boss;
      world.puff(e.p.x, e.p.fly ? 0.9 : 0.2, e.p.y, boss ? 60 : 8, { color: 0xfff3d9, speed: boss ? 4 : 1.7, up: boss ? 4 : 2, size: boss ? 0.2 : 0.09 });
      sound.play('dead');
    } else if (e.type === 'bite') {
      pop(sim.home.x + 0.5, 1.7, sim.home.y + 0.5, `−${plural(e.n, 'jar')}`, true);
      bump('shelf');
      sound.play('bite');
    } else if (e.type === 'build' || e.type === 'upgrade') {
      world.dirty = true;
      world.puff(e.b.x, 0.1, e.b.y, 12, { color: e.type === 'upgrade' ? 0xffd75e : 0xe9d6b4, speed: 1.8, up: 1.8, spread: 0.35, size: 0.09 });
      sound.play(e.type);
    } else if (e.type === 'light') {
      world.dirty = true;
      sound.play('light');
      if (sim.hives.some(n => e.cells.includes(n.x + n.y * sim.w))) toast('There is a nest! Lead a belt that way');
    } else if (e.type === 'tin') world.puff(e.i % sim.w, 0.5, Math.floor(e.i / sim.w), 26, { color: 0xffd23f, speed: 2.4, up: 3.5, size: 0.1, life: 0.8 });
    else if (e.type === 'knock') { world.puff(e.n.x + 0.5, 0.9, e.n.y + 0.5, 2, { color: 0xc9ab80, spread: 0.7, size: 0.08 }); sound.play('knock'); }
    else if (e.type === 'stir') { toast('The nest is stirring!'); sound.play('stir'); }
    else if (e.type === 'nestDown') {
      world.dirty = true;
      world.puff(e.n.x + 0.5, 0.8, e.n.y + 0.5, 90, { color: 0xc9ab80, speed: 4, up: 4.5, size: 0.2, life: 1.1, spread: 0.6 });
      sound.play('nestDown');
      if (sim.hives.some(n => n.hp > 0)) toast('One nest down. The other is still at it');
    } else if (e.type === 'boss') {
      sound.play('boss');
      toast(`Here comes ${PESTS[e.k].name}. ${PESTS[e.k].about}`);
      toastLeft = 6;
    } else if (e.type === 'dawn') {
      sound.play('dawn');
      if (save.dawnStop) setSpeed(0);
      store();
    } else if (e.type === 'won' || e.type === 'lost') ending();
    else sound.play(e.type);
    if (e.type === 'tin') sound.play('tin');
  }
  sim.events.length = 0;
}

function showDraft() {
  drop();
  marks();
  const tin = sim.night === 1 || sim.time > 1 || sim.drafts > 1;
  $('draftTitle').textContent = tin ? 'A recipe tin!' : `Good morning. Day ${sim.night}`;
  $('draftText').textContent = tin ? 'It was in the mist, and dry inside. Pick one card to keep for this season.' : 'You made it through the night. Pick one card to keep for this season.';
  const art = { fingers: () => thingPicture('picker'), boil: () => thingPicture('pan'), market: () => placePicture('stall'), sticky: () => itemPicture('R'), sour: () => itemPicture('L'), hot: () => itemPicture('C'), fizz: () => itemPicture('E'), arm: () => thingPicture('slinger'), heavy: () => thingPicture('ladle'), spin: () => thingPicture('sprinkler'), pockets: () => thingPicture('ladle', 1), purist: () => itemPicture('R'), showoff: () => itemPicture('RL'), glow: () => thingPicture('lantern'), windfall: () => bushPicture('r'), grudge: () => placePicture('nest'), compost: () => pestPicture('slug'), shelf: () => itemPicture('R'), measure: () => itemPicture('L') };
  $('cards').replaceChildren(...sim.offer.map(id => {
    const c = CARDS[id], has = sim.has(id);
    return element('button', { onclick: () => {
      sim.choose(id);
      $('draft').close();
      hear();
      store();
    } }, element('img', { src: (art[id] ?? (() => itemPicture('C')))(), alt: '' }), element('b', {}, c.name), element('small', {}, c.text), element('i', {}, has ? `You have ${has}` : ''));
  }));
  $('draft').showModal();
}

const RIBBONS = sim => ['Won the season', 'With 15 jars or more on the shelf', `By night ${sim.garden.par}`];
function ending() {
  setSpeed(0);
  drop();
  pick(null);
  setTool(null);
  const won = sim.over === 'won', { garden, spice } = sim;
  let fresh = '';
  if (won) {
    const before = openGarden(sim.index + 1 < GARDENS.length ? sim.index + 1 : 0), marks = ((save.wins[garden.id] ??= [])[spice] ??= [false, false, false]);
    sim.ribbons.forEach((on, i) => { marks[i] ||= on; });
    save.best[garden.id] = Math.min(sim.night, save.best[garden.id] ?? 999);
    if (sim.daily && (save.daily?.date !== sim.daily || sim.night < save.daily.night)) save.daily = { date: sim.daily, night: sim.night };
    if (!before) fresh = ` ${GARDENS[sim.index + 1].name} is open now.`;
  }
  store();
  $('endTitle').textContent = won ? 'Well preserved!' : 'The shelf is bare';
  $('endText').textContent = won ? `${PESTS[garden.boss].name} is gone and the garden is yours.${fresh}` : `You held out for ${plural(sim.night, 'night')}. ${sim.hives.some(n => sim.hidden[n.x + n.y * sim.w]) ? 'Lanterns clear the way to the nest, and the nights only get worse until it is gone.' : 'The nights only get worse until the nest is gone, so strike sooner.'}`;
  $('ribbons').hidden = !won;
  $('ribbons').replaceChildren(...RIBBONS(sim).map((text, i) => {
    const mark = element('span', { className: 'marks' });
    mark.innerHTML = `<i class="${sim.ribbons[i] ? 'on' : ''}"></i>`;
    return element('li', { className: sim.ribbons[i] ? 'on' : '' }, mark, text);
  }));
  const { sold, fired, pests } = sim.tally;
  $('tally').textContent = `${plural(sold, 'thing')} sold, ${plural(fired, 'shot')} flung, ${plural(pests, 'pest')} seen off.`;
  $('again').textContent = won && sim.index + 1 < GARDENS.length ? 'Next garden' : 'Try again';
  $('again').onclick = () => {
    $('end').close();
    if (won && sim.index + 1 < GARDENS.length) begin(new Sim({ garden: sim.index + 1, seed: newSeed() }));
    else begin(new Sim({ garden: sim.index, seed: sim.daily ? sim.seed : newSeed(), spice: sim.spice, daily: sim.daily }));
  };
  // Waits for any dialog that was opened meanwhile, or the season would never end.
  const over = sim, show = () => {
    if (sim !== over || sim.over === 'left') return;
    if (dialogOpen()) setTimeout(show, 300);
    else $('end').showModal();
  };
  setTimeout(show, won ? 1500 : 700);
}
$('toStart').onclick = () => { $('end').close(); showStart(); };

// ---------------------------------------------------------------- dialogs

const newSeed = () => Math.floor(Math.random() * 1e9);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const spiceOf = {};
function showStart() {
  store();
  const season = started && sim && !sim.over ? sim : !started && save.season ? sim : null;
  setSpeed(0);
  $('resume').replaceChildren();
  if (season) $('resume').append(element('button', { className: 'main', onclick: () => { $('start').close(); begin(season); } }, `Go on: ${season.daily ? 'daily garden' : season.garden.name}, ${season.dark ? 'night' : 'day'} ${season.night}`));
  const begins = (options, over) => {
    // Starting anew ends the season that is under way, so ask once.
    if (season && !over.dataset.sure) {
      over.dataset.sure = '1';
      over.textContent = 'End the other season?';
      return;
    }
    $('start').close();
    begin(new Sim(options));
  };
  $('gardens').replaceChildren(...GARDENS.map((g, i) => {
    const open = openGarden(i), most = SPICE.findLastIndex((_, s) => s === 0 || wonAt(g, s - 1));
    const spice = Math.min(spiceOf[g.id] ?? most, most), marks = save.wins[g.id]?.[spice] ?? [false, false, false];
    const box = element('section', { className: `garden${open ? '' : ' shut'}` }, element('img', { src: open ? bushPicture(g.fruit[Math.min(i, 1)][0]) : pestPicture(g.boss), alt: '' }), element('h2', {}, g.name));
    if (!open) box.append(element('p', {}, `Win ${GARDENS[i - 1].name.replace('The', 'the')} to open it.`));
    else {
      const m = element('span', { className: 'marks' });
      m.innerHTML = marks.map(on => `<i class="${on ? 'on' : ''}"></i>`).join('');
      m.setAttribute('role', 'img');
      m.setAttribute('aria-label', `${marks.filter(Boolean).length} of 3 ribbons`);
      box.append(element('p', {}, g.about), m);
      if (most > 0) {
        const pickSpice = element('div', { className: 'spice' });
        SPICE.slice(0, most + 1).forEach((s, n) => {
          const b = element('button', { onclick: () => { spiceOf[g.id] = n; showStart(); } }, s.name);
          b.setAttribute('aria-pressed', n === spice);
          pickSpice.append(b);
        });
        box.append(pickSpice);
      }
      const go = element('button', { className: season ? '' : 'main' }, 'Start');
      go.onclick = () => begins({ garden: i, seed: newSeed(), spice }, go);
      box.append(go);
    }
    return box;
  }));
  const date = today(), n = hash(`well-preserved ${date}`);
  $('daily').textContent = `Garden of the day${save.daily?.date === date ? `: won on night ${save.daily.night}` : ''}`;
  delete $('daily').dataset.sure;
  $('daily').onclick = () => begins({ garden: n % GARDENS.length, seed: Math.floor(n / 7), daily: date }, $('daily'));
  if (!$('start').open) { $('start').showModal(); $('start').scrollTop = 0; }
}
function begin(s) {
  sim = s;
  started = true;
  met.clear();
  fingers.clear();
  hand = null;
  picked = null;
  $('panel').hidden = true;
  world.enter(sim);
  fillDock();
  for (const g of sim.wave(sim.night)) if (sim.night > 1) met.add(g.k);
  setSpeed(0);
  fast = 1;
  $('speed').textContent = '1×';
  hudKey = '';
  sim.events.length = 0;
  store();
}
function who(kinds) {
  $('whoTitle').textContent = kinds.length > 1 ? 'Tonight’s guests' : PESTS[kinds[0]].name;
  $('whoBody').replaceChildren(...kinds.map(k => element('div', {}, element('img', { src: pestPicture(k), alt: '' }), kinds.length > 1 ? element('b', {}, PESTS[k].name) : '', element('p', {}, PESTS[k].about), element('p', {}, `Takes ${plural(PESTS[k].bite, 'jar')} if it gets through.`))));
  $('who').showModal();
}
const met = new Set();

function showMenu() {
  $('sound').textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
  $('tips').textContent = `Tips: ${save.tips ? 'on' : 'off'}`;
  $('dawnStop').textContent = `Stop time every morning: ${save.dawnStop ? 'yes' : 'no'}`;
  $('sure').hidden = true;
  const kinds = new Set(sim.garden.fruit.map(f => f[0]));
  $('book').replaceChildren(...Object.keys(ITEMS).filter(k => ITEMS[k].step && ITEMS[k].of.every(f => kinds.has(f)) && (ITEMS[k].step < 2 || sim.garden.can.includes('blender')))
    .map(k => element('p', {}, element('img', { src: itemPicture(k), alt: '', width: 32, height: 32 }), `${ITEMS[k].name}: ${ITEMS[k].step === 1 ? FRUIT[ITEMS[k].of[0]].does : `${ITEMS[k].of.map(f => FRUIT[f].does.split(':')[0]).join(' and ')}, and much stronger`}`)));
  const held = Object.keys(sim.cards);
  $('held').replaceChildren(...(held.length ? held.map(id => element('li', {}, element('b', {}, CARDS[id].name), `${sim.has(id) > 1 ? ` ×${sim.has(id)}` : ''}: ${CARDS[id].text}`)) : [element('li', {}, 'None yet. You get one every morning.')]));
}
$('menuButton').onclick = () => { sound.play('tap'); drop(); marks(); showMenu(); $('menu').showModal(); };
const flips = { sound: () => sound.setOn(save.sound), tips: () => {}, dawnStop: () => {} };
for (const key in flips) $(key).onclick = () => { save[key] = !save[key]; flips[key](); store(); showMenu(); };
$('quit').onclick = () => { $('sure').hidden = false; $('sure').scrollIntoView(); };
$('no').onclick = () => { $('sure').hidden = true; };
$('yes').onclick = () => { $('menu').close(); sim.over = 'left'; showStart(); };
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();
// These must be answered, so Escape does not close them.
for (const id of ['start', 'draft', 'end']) $(id).addEventListener('cancel', e => e.preventDefault());
$('play').onclick = () => { sound.play('tap'); setSpeed(speed ? 0 : fast); };
$('speed').onclick = () => {
  sound.play('tap');
  fast = (fast % 3) + 1;
  setSpeed(speed ? fast : 0);
  $('speed').textContent = `${fast}×`;
};
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => { if (document.hidden && started) { setSpeed(0); store(); } });

// ---------------------------------------------------------------- tips for the first garden

function advice() {
  if (!save.tips || !started || sim.over) return '';
  const count = k => sim.things.filter(b => b.k === k).length, pickers = count('picker'), belts = sim.lanes.length;
  const towers = sim.things.filter(b => THINGS[b.k].tower), nest = sim.hives.find(n => n.hp > 0);
  if (sim.boss) return `Last one: ${PESTS[sim.garden.boss].name}. See it off and the garden is yours.`;
  if (tool === 'picker' && !pickers) return 'Now press one of the raspberry bushes with a ring.';
  if (sim.index === 0 && !wonAt(GARDENS[0], 0)) {
    if (!pickers) return 'Press Picker below, then a raspberry bush beside your stall.';
    if (!belts && !sim.things.some(b => b.to?.length)) return 'Put your finger on the picker and drag to the stall. That lays a belt.'.replace('Put your finger on the picker and drag', matchMedia('(pointer: coarse)').matches ? 'Put your finger on the picker and drag' : 'Drag from the picker');
    if (sim.things.some(b => b.out && !b.to.length)) return 'The orange mark says it has nowhere to put its fruit. Drag from it to the belt or the stall.';
    if (pickers < 3) return 'Good. Two more pickers. Beside a belt they join it by themselves; from anywhere else, drag a belt.';
    if (!towers.length) return 'Now a Slinger, on a cell beside the belt and near the path. It helps itself to whatever goes by.';
    if (sim.night === 1 && sim.time === 0) return 'Press play when you are ready. Time only runs when you let it.';
    if (towers.every(b => !b.load.length && !b.beside.length)) return 'Your slinger is empty. A belt has to run right beside it.';
    if (!count('pan') && sim.coins >= sim.cost('pan')) return 'Drop a Jam pan right on the belt. Two fruit make one jar, worth four times as much.';
    if (!count('lantern') && sim.night > 1 && sim.coins >= sim.cost('lantern')) return 'A Lantern drives back the mist. The nest is in there somewhere, on the far side.';
    if (sim.night > 1 && sim.garden.can.includes('ladle') && !count('ladle') && sim.coins >= sim.cost('ladle')) return 'A Ladle reaches far and splashes. Good against snails and crowds.';
  }
  const near = nest && !sim.hidden[nest.x + nest.y * sim.w];
  if (near && nest.hp === nest.max && !towers.some(b => Math.hypot(b.x - nest.x - 0.5, b.y - nest.y - 0.5) < 6) && sim.coins > 60) return 'To win, lead a belt near the nest and put towers beside it.';
  if (sim.index > 0 && sim.garden.can.includes('blender') && !count('blender') && sim.known.size && [...sim.known].filter(k => ITEMS[k].step === 1).length > 1 && sim.coins >= sim.cost('blender')) return 'Two jams on one belt? A Blender dropped on it turns them into something fierce.';
  return '';
}

// ---------------------------------------------------------------- the loop

let hudKey = '', shown = 0, saveIn = 15, lateHint = 0;
function hud(dt) {
  const coins = Math.floor(sim.coins + 1e-6);
  shown = Math.abs(coins - shown) < 2 ? coins : shown + (coins - shown) * Math.min(1, dt * 12);
  write('coinText', Math.floor(shown).toLocaleString());
  write('shelfText', String(sim.shelf));
  $('shelf').classList.toggle('low', sim.shelf <= 6);
  write('dayText', `${sim.dark ? 'Night' : 'Day'} ${sim.night}`);
  $('dial').firstElementChild.style.left = `${(sim.time / (DAY + NIGHT)) * 100}%`;
  if ((earnedIn -= dt) <= 0 && earned >= 1) {
    pop(sim.home.x + 0.5, 1.9, sim.home.y + 0.2, `+${Math.round(earned)}`);
    earned = 0;
    earnedIn = 0.9;
  }
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $('toast').classList.remove('on');
  const key = [sim.night, sim.dark, sim.boss, sim.index, sim.seed, $('dock').children.length, Object.keys(THINGS).map(k => sim.cost(k) + (sim.coins >= sim.cost(k) ? 'y' : 'n'))].join();
  if (key !== hudKey) {
    hudKey = key;
    const night = sim.night + (sim.dark ? 1 : 0), wave = sim.boss ? [{ k: sim.garden.boss, n: 1 }] : sim.wave(sim.night);
    $('tonight').replaceChildren(sim.boss ? '' : sim.dark ? 'Now' : 'Tonight', ...wave.map(({ k, n }) => {
      const b = element('button', { onclick: () => { sound.play('tap'); who([k]); } }, element('img', { src: pestPicture(k), alt: PESTS[k].name, width: 34, height: 34 }), `${n}`);
      return b;
    }));
    void night;
    for (const b of $('dock').children) {
      if (!THINGS[b.dataset.k]) continue;
      const cost = sim.cost(b.dataset.k);
      b.querySelector('.price').textContent = cost;
      b.classList.toggle('poor', sim.coins < cost);
    }
  }
  if ((lateHint -= dt) <= 0) {
    lateHint = 0.25;
    const text = advice();
    $('hint').hidden = !text;
    if (text) write('hint', text);
    document.body.classList.toggle('nudge', !speed && text.startsWith('Press play'));
    const low = `${Math.round($('low').getBoundingClientRect().height)}px`;
    if ($('game').style.getPropertyValue('--low') !== low) { $('game').style.setProperty('--low', low); world.cover = parseFloat(low); }
    if (picked) drawPanel(true);
  }
}
let owed = 0;
function tick(dt) {
  if (!world || !sim) return;
  const live = started && !dialogOpen() && !sim.over;
  if (live) {
    if (speed) {
      owed = Math.min(owed + dt * speed, 0.35);
      for (; owed >= TICK && speed && !sim.over && !sim.drafts; owed -= TICK) sim.step(TICK);
    }
    if (sim.drafts && !sim.offer) sim.step(0);
    hear();
    if (sim.offer && !sim.over) showDraft();
    else if (!sim.dark && !sim.boss && !dialogOpen()) introduce();
    slide(dt);
    if ((saveIn -= dt) <= 0) { saveIn = 15; store(); }
  } else if (started && sim.events.length) hear();
  if (started) hud(dt);
  const place = started && tool && tool !== 'rub';
  world.showHints(place && tool === 'picker' ? sim.bush.map((b, i) => (b && !sim.refuse('picker', i) ? i : -1)).filter(i => i >= 0) : []);
  world.draw(dt, live && speed > 0, speed);
  world.pace(dt);
}
// Explains pests not met before, in the morning of their first night.
function introduce() {
  const fresh = sim.wave(sim.night).map(g => g.k).filter(k => !met.has(k));
  if (!fresh.length || sim.night < 2) { for (const k of fresh) met.add(k); return; }
  for (const k of fresh) met.add(k);
  who(fresh);
}
function resize() {
  world?.resize($('game').clientWidth || 1, $('game').clientHeight || 1);
}
new ResizeObserver(resize).observe($('game'));
if (world) {
  if (sim) save.season = sim.save();
  else sim = new Sim({ garden: 0, seed: 4 });
  resize();
  $('shelf').querySelector('img').src = itemPicture('R');
  world.enter(sim);
  setSpeed(0);
  showStart();
  runLoop(tick);
}

// ---- controller ----
usePad({
  play: () => started && !dialogOpen(),
  right: ['arrows', 'Move the view'],
  lt: ['Minus', 'Further away'],
  rt: ['Equal', 'Closer'],
  x: ['Space', 'Play or stop'],
  y: ['KeyF', 'Speed'],
  lb: ['KeyZ', 'Undo'],
  rb: ['KeyX', 'Rub out'],
  b: ['Escape', 'Put down'],
  start: ['#menuButton', 'Menu'],
});
