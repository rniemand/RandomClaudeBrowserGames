// The page of Knock Knock: fingers, mouse and keys, the shop, jokes, saving, and the loop.

const SLOTS = saveSlots('knock-knock');
const settings = new SaveSlot('knock-knock');
const sound = new Sound();
sound.on = settings.read()?.sound !== false;
sound.listen();

let sim = new Sim(), saveIn = 10, world = null, pics = {}, party = 0, jokeIn = null;

// ---- saving ----
const save = () => {
  if (slot && !stopped) slot.write(sim.save());
};
function open(which) {
  slot = which;
  sim = new Sim(slot.read() ?? {});
  world.again(sim);
  party = 0;
  jokeIn = null;
  tell(null);
  quiet();
  toolbar();
  cards.clear();
  $('start').close();
  if (!sim.broken) toast('<b>Get out of the cellar!</b>Press the boxes and hold. Boxing gloves on!', pics.fists, 7);
  save();
}
function showStart() {
  save();
  slot = null;
  party = 0;
  jokeIn = null;
  tell(null);
  showPlayers(SLOTS, { open, about: data => { const old = new Sim(data); return `${plural(old.wall, 'wall')} broken, $${short(old.money)}`; } });
}
guardSave(save, { hide: () => letGo() });

// ---- messages ----
const pop = (text, big = false) => popUp(text, big ? 'big' : '');

// ---- knock, knock ----
// The player asks the questions. `then` comes after the laugh.
function tell(joke, then) {
  $('joke').hidden = !joke;
  if (!joke) return;
  const [who, ending] = joke, lines = [['Knock, knock!', 'Who’s there?', 'knock'], [`${who}.`, `${who} who?`, null], [ending, ['Ha ha!', 'Groan!', 'Good one!'][sim.wall % 3], 'joke']];
  const say = i => {
    if (i === lines.length) {
      $('joke').hidden = true;
      then?.();
      return;
    }
    const [line, answer, noise] = lines[i];
    $('joke').querySelector('p').textContent = `“${line}”`;
    const button = $('joke').querySelector('button');
    button.textContent = answer;
    button.onclick = () => say(i + 1);
    if (noise) sound.play(noise);
  };
  say(0);
}

// ---- what happens ----
let purse = 0, purseIn = 0, told = {};
const PRAISE = ['Crack!', 'Double crack!', 'Triple crack!', 'Mega crack!', 'Crack-a-doodle-doo!'];
function happen(e) {
  world.happen(e, sim);
  const wall = sim.kind.id;
  if (e.type === 'hit') {
    if (e.tool === 'horn') sound.play('horn');
    else if (e.tool === 'drill') sound.play('drill', wall);
    if (e.tool !== 'drill') sound.play('hit', wall, { fists: 0, mallet: 0.6, horn: 0.5, ball: 1 }[e.tool]);
    if (e.broke) sound.play('crumble', wall);
    if (e.broke && !told.bits && sim.wall === 0 && sim.bits.length > 14) {
      told.bits = true;
      toast('<b>Bits are money!</b>Drag over the floor to pick them up.', pics.scoop, 6);
    }
  }
  if (['throw', 'gold', 'peck', 'fell', 'find', 'buy', 'wallop', 'open'].includes(e.type)) sound.play(e.type, wall);
  if (e.type === 'scoop') {
    purse += e.pay;
    if (e.by === 'hand') sound.play('scoop', wall, Math.min(1, e.from.length / 12));
  }
  if (e.type === 'burst') {
    sound.play('burst', wall, e.chain / 5);
    pop(PRAISE[e.chain - 1], true);
  }
  if (e.type === 'fell') pop(e.n > 60 ? 'TIMBER!' : 'Timber!', true);
  if (e.type === 'find') toast(`<b>${e.find.name}!</b>${e.find.text} All bits are worth more now.`, pics[e.find.id], 6);
  if (e.type === 'open') toast('<b>Big enough to climb through!</b>Or stay and flatten it all for a bonus.', null, 5);
  if (e.type === 'whole') {
    sound.play('party');
    toast(`<b>The whole wall is down!</b>A bonus of $${short(e.pay)}.`, pics.price, 5);
  }
  if (e.type === 'climb') {
    // News about the old wall is over.
    quiet();
    if (e.pay) pop(`+$${short(e.pay)}`);
    if (e.find) toast(`<b>${e.find.name}!</b>${e.find.text} It fell out as you climbed.`, pics[e.find.id], 6);
    letGo();
    if (e.won) {
      sound.play('party');
      world.confetti();
      $('wonText').textContent = `${plural(sim.wall, 'wall')}, ${sim.broken.toLocaleString('en')} blocks and ${span(sim.time)}. They saved you the biggest slice of cake.`;
      party = 1;
    }
    // The voice waits until one has climbed through.
    jokeIn = { left: GLIDE * 0.8, joke: e.joke, won: e.won };
    save();
  }
}
$('again').onclick = () => {
  $('won').close();
  party = 0;
  world.again(sim);
  toast(`<b>Round ${sim.round + 1}</b>You still have all your things. The walls are harder.`, pics.fists, 6);
};
$('won').addEventListener('cancel', e => { e.preventDefault(); $('again').click(); });

// ---- tools ----
function toolbar() {
  $('tools').replaceChildren(...TOOLS.slice(0, sim.tools).map((t, i) => {
    const b = element('button', { title: t.name }, element('img', { src: pics[t.id], alt: t.name }), element('b', { textContent: '★', hidden: true }));
    b.onclick = () => { sim.take(i); b.blur(); };
    return b;
  }));
}

// ---- the shop ----
const cards = new Map();
function card(id) {
  const button = element('button', { className: 'card' }, element('img', { alt: '' }), element('b'), element('small'), element('span', { className: 'cost' }));
  const buy = () => {
    if (!sim.buy(id)) return false;
    button.classList.remove('bought');
    void button.offsetWidth;
    button.classList.add('bought');
    if (id === 'tool') {
      toolbar();
      toast(`<b>${sim.gear.name}!</b>${sim.gear.text}`, pics[sim.gear.id], 5, true);
    }
    showShop();
    return true;
  };
  // Holding goes on buying, but never a tool. The click that ends a hold does nothing.
  let timer = 0, held = false;
  const again = () => {
    held = true;
    timer = buy() ? setTimeout(again, 120) : 0;
  };
  const end = () => {
    clearTimeout(timer);
    timer = 0;
    if (held) save();
  };
  button.onpointerdown = () => {
    held = false;
    clearTimeout(timer);
    if (id !== 'tool') timer = setTimeout(again, 500);
  };
  button.onpointerup = button.onpointercancel = button.onpointerleave = end;
  button.onclick = e => {
    // A key press has no pointer before it.
    if (held && e.detail) return;
    if (buy()) save();
    else sound.play('no');
  };
  return button;
}
function showShop() {
  document.querySelector('.purse').textContent = `$${short(sim.money)}`;
  const order = ['tool', ...Object.keys(UPS)];
  for (const id of order) {
    if (!sim.shown(id)) {
      cards.get(id)?.remove();
      cards.delete(id);
      continue;
    }
    let c = cards.get(id);
    if (!c) {
      c = card(id);
      cards.set(id, c);
      const before = order.slice(0, order.indexOf(id)).reverse().find(o => cards.has(o) && o !== id);
      if (before) cards.get(before).after(c);
      else $('cards').prepend(c);
    }
    const cost = sim.cost(id), level = id === 'tool' ? sim.tools : sim.ups[id], can = sim.canBuy(id), state = `${level} ${can}`;
    if (c.dataset.state === state) continue;
    c.dataset.state = state;
    const [img, name, text, price] = c.children, what = id === 'tool' ? TOOLS[sim.tools] : UPS[id], image = pics[id === 'tool' ? what.id : id];
    if (img.src !== image) img.src = image;
    name.textContent = `${what.name}${id !== 'tool' && level ? ` ${level}` : ''}`;
    text.textContent = id === 'tool' ? what.text : cost === null ? 'As good as it gets' : what.text(level);
    price.textContent = cost === null ? 'Full' : `$${tiny(cost)}`;
    c.classList.toggle('new', id === 'tool');
    c.classList.toggle('max', cost === null);
    c.setAttribute('aria-disabled', !can);
  }
}
const openShop = () => {
  letGo();
  $('cards').replaceChildren();
  cards.clear();
  showShop();
  $('shop').showModal();
  $('shop').scrollTop = 0;
};
$('shopButton').onclick = openShop;

// ---- the menu ----
const soundText = () => { $('sound').textContent = sound.on ? 'Sound is on' : 'Sound is off'; };
$('sound').onclick = () => {
  sound.setOn(!sound.on);
  settings.write({ sound: sound.on });
  soundText();
};
$('menuButton').onclick = () => {
  letGo();
  soundText();
  $('sure').hidden = true;
  $('findsTitle').textContent = `Lost things: ${sim.found.filter(Boolean).length} of ${FINDS.length}`;
  $('finds').replaceChildren(...FINDS.map((f, i) => element('li', { className: sim.found[i] ? '' : 'no' }, element('img', { src: pics[f.id], alt: '' }), element('b', {}, sim.found[i] ? f.name : '?'), element('span', {}, sim.found[i] ? f.text : `In wall ${i + 1}`))));
  $('stats').textContent = `${plural(sim.wall, 'wall')} behind you and ${plural(sim.broken, 'block')} broken, in ${span(sim.time)}.`;
  $('menu').showModal();
  $('menu').scrollTop = 0;
};
$('toStart').onclick = () => {
  $('menu').close();
  showStart();
};
askFirst(() => {
  slot.write({});
  $('menu').close();
  open(slot);
});
closeButtons();
// A press beside the shop or the menu closes it.
for (const id of ['shop', 'menu']) $(id).addEventListener('pointerdown', e => {
  if (e.target === $(id) && e.clientX < $(id).getBoundingClientRect().left) $(id).close();
});
keepOpen('start', 'elsewhere');

// ---- fingers and the mouse ----
const pad = $('pad');
let finger = null, place = null; // The pointer that hits, and where it is on the screen.
const busy = () => !slot || stopped || party > 0 || world.glide > 0;
function letGo() {
  finger = null;
  sim.hold(false);
}
function point(e) {
  const box = pad.getBoundingClientRect();
  place = [(e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2];
  sim.aim(...world.sight(...place));
}
pad.addEventListener('pointerdown', e => {
  if (e.button || busy()) return;
  // The newest finger counts.
  finger = e.pointerId;
  try { pad.setPointerCapture(e.pointerId); } catch { /* The finger is gone already. */ }
  point(e);
  sim.hold(true);
  // A press shorter than a frame still hits.
  tapped = true;
});
let tapped = false;
pad.addEventListener('pointermove', e => {
  if (busy() || (finger === null ? e.pointerType !== 'mouse' : e.pointerId !== finger)) return;
  point(e);
});
const lift = e => {
  if (e.pointerId !== finger) return;
  finger = null;
  if (!tapped) sim.hold(false);
  if (e.pointerType !== 'mouse') place = null;
};
pad.addEventListener('pointerup', lift);
pad.addEventListener('pointercancel', lift);
for (const type of ['contextmenu', 'gesturestart']) document.addEventListener(type, e => e.preventDefault());

const wallop = () => {
  if (!busy() && !sim.wallop()) toast('The wallop fills up while you hit the wall.', pics.wallop, 2.5, true);
};
$('wallop').addEventListener('pointerdown', e => { if (!e.button) wallop(); });
$('wallop').onclick = e => { if (!e.detail) wallop(); };
const climb = () => {
  if (!busy()) sim.climb();
};
$('climb').onclick = climb;

// ---- keys ----
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !slot) return;
  if (e.code === 'KeyB') {
    if ($('shop').open) return $('shop').close();
    if (!dialogOpen()) return openShop();
  }
  if (dialogOpen()) return;
  const other = document.activeElement?.closest?.('button');
  if (e.code === 'Space' && !other) {
    e.preventDefault();
    wallop();
  } else if (e.code === 'Enter' && !other) {
    // First the joke, then the hole.
    if (!$('joke').hidden) $('joke').querySelector('button').click();
    else climb();
  } else if (/^Digit[1-5]$/.test(e.code)) sim.take(Number(e.code.at(-1)) - 1);
});
addEventListener('blur', letGo);
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur?.());
// Space belongs to the wallop again after a button was pressed.
$('game').addEventListener('click', e => e.target.closest('button')?.blur());

// ---- the loop ----
let wasReady = false;
function hud(dt) {
  write('money', `$${short(sim.money)}`);
  write('wallName', party ? 'The garden party' : `${sim.wall + 1}. ${sim.kind.name}`);
  $('hole').hidden = party > 0;
  $('hole').firstChild.style.transform = `scaleX(${sim.progress.toFixed(3)})`;
  const flat = 1 - sim.left / SIZE, line = sim.open ? (sim.left ? `${Math.floor(flat * 100)}% flat` : 'All of it!') : `Hole: ${Math.floor(sim.progress * 100)}%`;
  if ($('hole').lastChild.textContent !== line) $('hole').lastChild.textContent = line;
  $('climb').hidden = !sim.open || world.glide > 0 || party > 0;
  $('wallop').firstChild.style.transform = `scaleY(${sim.charge.toFixed(3)})`;
  $('wallop').classList.toggle('full', sim.wallopReady);
  if (sim.wallopReady && !wasReady) {
    sound.play('ready');
    if (sim.wall < 2) toast(`<b>Wallop ready!</b>Point at the wall, then press the big round button.`, pics.wallop, 5);
  }
  wasReady = sim.wallopReady;
  [...$('tools').children].forEach((b, i) => {
    b.setAttribute('aria-pressed', i === sim.tool);
    b.lastChild.hidden = sim.tools < 2 || TOOLS[i].id !== sim.kind.likes;
  });
  const ready = ['tool', ...Object.keys(UPS)].filter(id => sim.shown(id) && sim.canBuy(id)).length;
  $('ready').hidden = !ready;
  write('ready', String(ready));
  // Small payments are added up into one number.
  if (purse && (purseIn -= dt) <= 0) {
    pop(`+$${short(purse)}`);
    purse = 0;
    purseIn = 1;
  }
  messageTick(dt);
}
function tick(dt) {
  if (slot && !stopped) {
    if (!party) {
      // The view leans, so the same finger points somewhere new.
      if (place && world.glide <= 0) sim.aim(...world.sight(...place));
      sim.step(dt);
      if (tapped) {
        tapped = false;
        if (finger === null) sim.hold(false);
      }
    }
    for (const e of sim.events.splice(0)) happen(e);
    if (jokeIn && (jokeIn.left -= dt) <= 0) {
      const { joke, won } = jokeIn;
      jokeIn = null;
      tell(joke, won ? () => $('won').showModal() : null);
    }
    hud(dt);
    if ($('shop').open) showShop();
    if ((saveIn -= dt) <= 0) {
      saveIn = 10;
      save();
    }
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
  const tools = Object.fromEntries(TOOLS.map(t => [t.id, () => (t.id === 'fists' ? gloveModel(1, false) : toolModel(t.id, false))]));
  pics = pictures(world.renderer, { ...tools, ...Object.fromEntries(Object.keys(UPS).map(id => [id, () => (id === 'vacuum' ? vacuumModel() : id === 'pecker' ? peckerModel().group : upModel(id))])), ...Object.fromEntries(FINDS.map(f => [f.id, () => findModel(f.id)])) });
  world.resize();
  world.reset(sim);
  addEventListener('resize', () => world.resize());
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

// ---- controller ----
usePad({
  play: () => slot && !stopped && !dialogOpen(),
  a: ['press', 'Hold to hit'],
  rt: 'press',
  x: ['Space', 'Wallop'],
  y: ['Enter', 'Answer, and climb through'],
  lb: [on => on && sim.take((sim.tool + TOOLS.length - 1) % TOOLS.length), 'Tool before'],
  rb: [on => on && sim.take((sim.tool + 1) % TOOLS.length), 'Next tool'],
  b: ['#shopButton', 'Shop'],
  start: ['#menuButton', 'Menu'],
});
