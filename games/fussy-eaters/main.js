// The page: the front of the café, a shift, the dialogs, input and saving.

const slot = new SaveSlot('fussy-eaters-save');
const stored = slot.read();
if (stored && stored.version !== 1) slot.keepDamaged(stored);
let save = loadSave(stored);
const store = () => slot.write(save, data => takeResults(save, data));

const chance = dice(Math.floor(Math.random() * 4294967296));
const sound = new Sounds();
sound.on = save.sound;
sound.listen();

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let order = null; // The guest being served: { p, guest, stretch, slips, helps, done, at, ... }. Null at the front of the café.
let recent = []; // The last times tables asked.
let before = null; // Levels at the start of the shift, to show what went up.
let timers = [];
const later = (seconds, act) => timers.push(setTimeout(act, seconds * 1000));
const stopTimers = () => {
  timers.forEach(clearTimeout);
  timers = [];
};

// Text in which 3/4 is drawn as a real fraction. Screen readers get the plain text.
function rich(el, text) {
  el.replaceChildren(...text.split(/(\d+\/\d+)/).map((part, i) => {
    if (i % 2 === 0) return part;
    const [n, d] = part.split('/');
    const drawn = element('span', { className: 'frac' }, element('span', {}, n), element('span', {}, d));
    drawn.ariaHidden = 'true';
    return element('span', {}, drawn, element('span', { className: 'unseen' }, part));
  }));
  return el;
}
const words = text => text.replaceAll('{food}', order.guest.food);

// ---------------------------------------------------------------- the front of the café

const here = () => save.shifts % STOPS.length;
function showFront(news) {
  stopTimers();
  order = null;
  document.body.className = 'at-front';
  $('burp').className = '';
  $('place').innerHTML = place(here());
  $('cafe').innerHTML = cafe(save.owned);
  $('starts').replaceChildren();
  $('open').hidden = !save.started;
  $('doors').hidden = !save.started;
  write('where', STOPS[here()]);
  showCoins();
  if (!save.started) {
    news = ['You run a flying café. Your guests are monsters, and they are very fussy. Feed them exactly the right amount, and their burps will fly you round the world.', 'How shall we start? You can change this later.'];
    for (const [id, name, like] of [['gentle', 'Gentle', 'like 5 + 3 and 2 × 5'], ['middle', 'Middle', 'like 29 + 42 and 6 × 4'], ['tricky', 'Tricky', 'like 162 + 138 and 7 × 8']]) {
      const button = element('button', {}, element('b', {}, name), ` ${like}`);
      button.onclick = () => {
        for (const k in save.levels) save.levels[k] = START[id];
        save.started = true;
        openCafe();
      };
      $('starts').append(button);
    }
  }
  news ??= [`${save.shift ? 'Your guests are waiting.' : `Welcome to ${STOPS[here()]}.`} ${save.fed ? `You have fed ${plural(save.fed, 'guest')}.` : ''}`];
  $('news').replaceChildren(...news.map(text => (text instanceof Node ? text : element('p', {}, text))));
  write('open', save.shift ? 'Back to work' : 'Open the café');
  (save.started ? $('open') : $('starts').firstChild).focus({ preventScroll: true });
}
const showCoins = () => write('coins', save.started ? plural(coins(save), 'coin') : '');

function openCafe() {
  stopTimers();
  cafeMoves.forEach(m => m.cancel());
  save.shift ??= planShift(save, chance);
  before = { ...save.levels };
  store();
  document.body.className = 'at-work';
  $('place').innerHTML = place(here());
  nextGuest();
}

// ---------------------------------------------------------------- a guest

function nextGuest() {
  stopTimers();
  const { at, line } = save.shift;
  const stretch = at === SHIFT - 1;
  const who = GUESTS.find(g => g.id === line[at].id);
  const p = nextProblem(save, line[at].kind, stretch, recent, chance);
  if (p.fact) recent = [...recent, factKey(p.fact)].slice(-3);
  order = { p, guest: who, stretch, slips: 0, helps: 0, done: false, picked: [], tray: [p.rows || 1, 1], text: '' };
  $('guest').innerHTML = guest(who);
  $('guest').className = stretch ? 'enter big' : 'enter';
  $('burp').className = '';
  $('counter').replaceChildren();
  void $('guest').offsetWidth; // So that the walk in plays again.
  $('guest').classList.add('go');
  const name = element('b', {}, `${who.name}${stretch ? ', extra hungry' : ''}`);
  $('say').replaceChildren(name, rich(element('span'), words(p.say)));
  rich($('task'), words(p.task));
  write('where', `Guest ${at + 1} of ${SHIFT}`);
  showCoins();
  $('tip').className = '';
  write('tip', stretch ? 'The last guest is extra hungry. This one is a bit harder, and worth double.' : save.met[who.id] ? '' : `New guest! ${who.about}`);
  $('help').hidden = false;
  write('help', 'Help me');
  write('serve', 'Serve');
  TOOLS[p.type].build(p);
  write('keys', `Keys: ${TOOLS[p.type].keys} Enter serves. H helps.`);
}
const answerNow = () => ({ pick: order.picked, tray: order.tray, type: order.text })[order.p.type];

function serve() {
  if (!order) return;
  if (order.done) {
    if (performance.now() - order.at < 700) return; // A second press by accident would skip the burp.
    if (save.shift) nextGuest();
    else flyOn();
    return;
  }
  const result = judge(order.p, answerNow());
  if (result.ok) return fed(result.sum);
  sound.play('hmm');
  toTool();
  if (result.empty) return tip(result.why);
  // The same answer again is a slip of the finger, not another mistake.
  const same = String(answerNow()) === order.last;
  order.last = String(answerNow());
  if (same) return tip(result.why);
  order.slips++;
  face('hmm', 1.2);
  tip(result.why);
  TOOLS[order.p.type].update(order.p);
  // After a second miss the next step comes by itself.
  if (order.slips - order.helps >= 2 && order.helps < 3) {
    tip(`${result.why} ${words(order.p.hints[order.helps++])}`);
    helpLabel();
  }
}
function help() {
  if (!order || order.done) return;
  sound.play('help');
  // Asking again after the last step shows it once more.
  tip(words(order.p.hints[Math.min(2, order.helps)]));
  order.helps = Math.min(3, order.helps + 1);
  helpLabel();
  TOOLS[order.p.type].update(order.p);
  toTool();
}
// After Serve or Help the keyboard goes back to answering, so that Space and Enter do what the hint says.
function toTool() {
  if (order.p.type !== 'pick') $('serve').focus({ preventScroll: true });
  else if (!$('tiles').contains(document.activeElement)) $('tiles').children[order.picked.at(-1) ?? 0].focus({ preventScroll: true });
}
const helpLabel = () => write('help', ['Help me', 'More help', 'Show me', 'Show me again'][order.helps]);
function tip(text, good = false) {
  rich($('tip'), text);
  $('tip').className = good ? 'good' : 'on';
}
function face(name, seconds) {
  $('guest').classList.remove('hmm', 'eat', 'burp');
  void $('guest').offsetWidth;
  $('guest').classList.add(name);
  if (seconds) later(seconds, () => $('guest').classList.remove(name));
}

function fed(sumText) {
  const { p, guest: who, stretch } = order;
  const trouble = order.slips + order.helps;
  const power = burpPower(trouble, stretch);
  order.done = true;
  order.at = performance.now();
  learn(save, p, trouble, stretch);
  save.fed++;
  save.met[who.id] = (save.met[who.id] ?? 0) + 1;
  save.earned += power;
  save.shift.power += power;
  if (++save.shift.at === SHIFT) {
    order.total = save.shift.power;
    order.record = save.best > 0 && order.total > save.best;
    save.best = Math.max(save.best, order.total);
    save.shifts++;
    save.shift = null;
  }
  store();
  const secret = save.met[who.id] === 3 ? ` ${who.name} told you a secret. It is in the guest book.` : '';
  tip(`${sumText}. ${chance.pick(YUM)}${secret}`, true);
  $('help').hidden = true;
  write('serve', save.shift ? 'Next guest' : 'Take off!');
  $('serve').focus({ preventScroll: true });
  sound.play('pick');
  throwFood();
  $('counter').replaceChildren();
  later(0.35, () => {
    face('eat');
    sound.play('munch');
  });
  later(0.95, () => burp(stretch ? 2 : trouble ? 0 : 1, `+${power} ${power === 1 ? 'coin' : 'coins'}`));
}
function burp(size, coinText) {
  face('burp', 1.1);
  sound.play('burp', size);
  $('burp').replaceChildren(chance.pick(BURPS[size]), element('small', {}, coinText));
  $('burp').className = `go size${size}`;
  $('stage').classList.remove('shake');
  void $('stage').offsetWidth;
  if (size) $('stage').classList.add('shake');
  later(0.6, () => {
    sound.play('coin');
    showCoins();
  });
}
function throwFood() {
  if (calm.matches) return;
  const from = $('counter').getBoundingClientRect();
  const to = $('guest').getBoundingClientRect();
  const picture = { pizza: () => pizza(1, 6), juice: () => cups(1) }[order.p.kind] ?? (() => food(order.guest.food));
  for (let i = 0; i < 6; i++) {
    const bit = element('div', { className: 'bit', innerHTML: picture() });
    document.body.append(bit);
    const x = from.left + from.width * (0.2 + i * 0.12);
    bit.animate([
      { transform: `translate(${x}px, ${from.top}px)` },
      { transform: `translate(${(x + to.left + to.width / 2) / 2}px, ${to.top}px) rotate(180deg)`, offset: 0.6 },
      { transform: `translate(${to.left + to.width / 2 - 18}px, ${to.top + to.height * 0.58}px) rotate(360deg) scale(.3)` },
    ], { duration: 420, delay: i * 90, fill: 'both', easing: 'ease-in' }).onfinish = () => bit.remove();
  }
}

// ---------------------------------------------------------------- flying on

let cafeMoves = [];
function flyOn() {
  const { total, record } = order;
  const from = (save.shifts - 1) % STOPS.length;
  const ups = Object.keys(KINDS).filter(k => before && Math.floor(save.levels[k]) > Math.floor(before[k]));
  const fresh = Object.keys(KINDS).filter(k => KINDS[k].from === save.shifts);
  showFront([
    element('p', { className: 'large' }, `${total} burp power! ${record ? 'Your biggest yet!' : ''}`),
    `You flew to ${STOPS[here()]}.${here() === 0 ? ' That is all the way round the world!' : ''}`,
    ...(ups.length ? [`Going up: ${ups.map(k => `${KINDS[k].name} is now level ${levelOf(save, k)}`).join('. ')}.`] : []),
    ...(fresh.length ? [`New here: ${fresh.map(k => `${KINDS[k].name} (${KINDS[k].about})`).join(', ')}.`] : []),
  ]);
  sound.play('burp', 2);
  sound.play('fly');
  if (calm.matches) return;
  $('place').innerHTML = place(from);
  $('burp').textContent = chance.pick(BURPS[2]);
  $('burp').className = 'go size2';
  const up = $('cafe').animate([{ transform: 'none' }, { transform: 'translateY(4%) scale(1.05, .92)', offset: 0.2 }, { transform: 'translateY(-160%)' }], { duration: 1500, easing: 'ease-in', fill: 'forwards' });
  cafeMoves = [up];
  up.onfinish = () => {
    $('place').innerHTML = place(here());
    cafeMoves.push($('cafe').animate([{ transform: 'translateY(-160%)' }, { transform: 'translateY(2%)', offset: 0.85 }, { transform: 'none' }], { duration: 1500, easing: 'ease-out' }));
    up.cancel();
  };
}

// ---------------------------------------------------------------- the three ways to answer

const TOOLS = {
  pick: {
    keys: 'arrows choose. Space puts it on the plate.',
    build(p) {
      const plate = element('p', { id: 'plate' });
      const tiles = element('div', { id: 'tiles', className: `of-${p.kind}` });
      p.tiles.forEach((t, i) => {
        const button = element('button', { className: 'tile' });
        button.innerHTML = p.kind === 'pizza' ? pizza(t.n, t.d) : p.kind === 'juice' ? cups(t.value / HUNDREDTHS) : food(order.guest.food);
        button.append(rich(element('b'), t.text));
        button.onclick = () => {
          if (order.done) return;
          const at = order.picked.indexOf(i);
          if (at < 0) order.picked.push(i);
          else order.picked.splice(at, 1);
          sound.play(at < 0 ? 'pick' : 'drop');
          TOOLS.pick.update(p);
        };
        tiles.append(button);
      });
      $('tool').replaceChildren(plate, tiles);
      this.update(p);
      tiles.firstChild.focus({ preventScroll: true });
    },
    update(p) {
      [...$('tiles').children].forEach((b, i) => b.setAttribute('aria-pressed', order.picked.includes(i)));
      const items = order.picked.map(i => p.tiles[i]);
      $('counter').replaceChildren(...items.map(t => rich(element('span'), t.text)));
      // Easy levels, and anyone who is stuck, see the total as they go.
      const told = p.level <= 2 || order.slips + order.helps > 0;
      const total = told && items.length > 1 ? ` = ${show(sum(items.map(t => t.value)), p.whole)}` : '';
      rich($('plate'), items.length ? `On the plate: ${items.map(t => t.text).join(' + ')}${total}` : 'The plate is empty.');
    },
    key(code) {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'up', ArrowDown: 'down' }[code];
      if (!step) return false;
      const all = [...$('tiles').children];
      const now = all.indexOf(document.activeElement);
      if (now < 0) all[0].focus();
      else if (typeof step === 'number') all[(now + step + all.length) % all.length].focus();
      else {
        // The nearest tile in the row above or below.
        const from = all[now];
        const rows = all.filter(b => (step === 'up' ? b.offsetTop < from.offsetTop : b.offsetTop > from.offsetTop));
        const top = step === 'up' ? Math.max(...rows.map(b => b.offsetTop)) : Math.min(...rows.map(b => b.offsetTop));
        rows.filter(b => b.offsetTop === top).sort((a, b) => Math.abs(a.offsetLeft - from.offsetLeft) - Math.abs(b.offsetLeft - from.offsetLeft))[0]?.focus();
      }
      return true;
    },
  },

  tray: {
    keys: 'left and right change each row. Up and down change the rows.',
    build(p) {
      const grid = element('div', { id: 'grid' }, element('div', { id: 'filled' }));
      grid.ariaHidden = 'true';
      grid.style.setProperty('--w', p.maxCols);
      grid.style.setProperty('--h', p.maxRows);
      grid.style.setProperty('--food', `url("data:image/svg+xml,${encodeURIComponent(food(order.guest.food).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}")`);
      const drag = e => {
        if (e.type === 'pointerdown') grid.setPointerCapture(e.pointerId);
        else if (!grid.hasPointerCapture(e.pointerId)) return; // A mouse that only rests here does nothing.
        const box = grid.getBoundingClientRect();
        this.set(p, Math.ceil(((e.clientY - box.top) / box.height) * p.maxRows), Math.ceil(((e.clientX - box.left) / box.width) * p.maxCols));
      };
      grid.onpointerdown = drag;
      grid.onpointermove = drag;
      const stepper = (i, label) => {
        const by = d => this.set(p, order.tray[0] + (i ? 0 : d), order.tray[1] + (i ? d : 0));
        const less = element('button', { textContent: '−', ariaLabel: `Fewer: ${label}`, onclick: () => by(-1) });
        const more = element('button', { textContent: '+', ariaLabel: `More: ${label}`, onclick: () => by(1) });
        if (!i && p.rows) less.disabled = more.disabled = true;
        return element('div', { className: 'stepper' }, element('span', {}, label), less, element('output', { id: i ? 'cols' : 'rows' }), more);
      };
      $('tool').replaceChildren(element('div', { id: 'trayTool', className: p.maxCols > 12 ? 'wide' : '' }, grid, element('div', { id: 'steppers' }, stepper(0, 'Rows'), stepper(1, 'In each row'), element('p', { id: 'trayTotal' }))));
      this.update(p);
      $('serve').focus({ preventScroll: true });
    },
    set(p, rows, cols) {
      if (order.done) return;
      const next = [p.rows || Math.min(p.maxRows, Math.max(1, rows)), Math.min(p.maxCols, Math.max(1, cols))];
      if (String(next) === String(order.tray)) return;
      order.tray = next;
      sound.play('pick');
      this.update(p);
    },
    update(p) {
      const [rows, cols] = order.tray;
      const filled = $('filled').style;
      filled.width = `${(cols / p.maxCols) * 100}%`;
      filled.height = `${(rows / p.maxRows) * 100}%`;
      filled.backgroundSize = `${100 / cols}% ${100 / rows}%`;
      write('rows', String(rows));
      write('cols', String(cols));
      write('trayTotal', `${rows} × ${cols}${p.level === 1 || order.slips + order.helps > 0 ? ` = ${rows * cols}` : ''}`);
    },
    key(code) {
      const [y, x] = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[code] ?? [];
      if (x === undefined) return false;
      this.set(order.p, order.tray[0] + y, order.tray[1] + x);
      return true;
    },
  },

  type: {
    keys: 'type the number. Backspace rubs out.',
    build(p) {
      const pad = element('div', { id: 'pad' });
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']) {
        pad.append(element('button', { textContent: k === 'back' ? '⌫' : k, ariaLabel: k === 'back' ? 'Rub out' : k === '.' ? 'Point' : k, onclick: () => this.press(k) }));
      }
      $('tool').replaceChildren(figure(p), element('div', { id: 'typing' }, element('p', { id: 'typed', ariaLive: 'polite' }), pad));
      this.update(p);
      $('serve').focus({ preventScroll: true });
    },
    press(k) {
      if (order.done) return;
      if (k === 'back') order.text = order.text.slice(0, -1);
      else if (order.text.length < 7 && !(k === '.' && order.text.includes('.'))) order.text += k;
      sound.play(k === 'back' ? 'drop' : 'pick');
      this.update(order.p);
    },
    update() {
      write('typed', order.text || '?');
    },
    key(code, key) {
      if (code === 'Backspace' || code === 'Delete') this.press('back');
      else if (/^\d$/.test(key)) this.press(key);
      // A comma is the decimal point in many countries. With whole numbers it is only a gap, and is left out.
      else if (key === '.' || (key === ',' && hasDecimals(order.p))) this.press('.');
      else return false;
      return true;
    },
  },
};

// A small picture of a typed problem.
function figure(p) {
  const box = (text, className = '') => element('span', { className }, text);
  const el = element('div', { id: 'figure', className: p.kind });
  if (p.kind === 'room') {
    const eaten = box(amount(p.eaten), 'eaten');
    eaten.style.flexGrow = p.eaten;
    const left = box('?', 'left');
    left.style.flexGrow = p.full - p.eaten;
    el.append(eaten, left);
  } else if (p.part) for (let i = 0; i < p.part[1]; i++) el.append(box(i < p.part[0] ? '✓' : '', i < p.part[0] ? 'pile mine' : 'pile'));
  else if (p.kind === 'share') {
    for (let i = 0; i < p.plates; i++) el.append(box(p.over ? '' : '?', 'dish'));
    if (p.over) el.append(box('Left over: ?', 'over'));
  } else if (p.size) el.append(box(`? × ${amount(p.size)}`, 'scoop'));
  else for (const [n, size] of p.parts) el.append(box(`${n} × ${amount(size)}`, 'scoop'));
  el.ariaHidden = 'true';
  return el;
}

// ---------------------------------------------------------------- dialogs

function openAlbum() {
  $('albumList').replaceChildren(...GUESTS.map(g => {
    const times = save.met[g.id] ?? 0;
    const picture = element('div', { className: 'picture', innerHTML: guest(g) });
    if (!times) return element('li', { className: 'unknown' }, picture, element('h3', {}, '???'), element('p', {}, `Lives at ${STOPS[g.stop]}.`));
    const secret = times >= 3 ? element('p', {}, element('b', {}, 'Secret: '), g.secret) : element('p', { className: 'soft' }, `Feed ${plural(3 - times, 'more time')} to hear a secret.`);
    return element('li', {}, picture, element('h3', {}, g.name), element('p', {}, g.about), secret);
  }));
  $('album').showModal();
  $('albumList').focus();
}

// Changed in place, so that the keyboard stays where it was.
function drawShop() {
  write('shopCoins', `You have ${plural(coins(save), 'coin')}. Everything goes on your café.`);
  for (const item of SHOP) {
    const owned = save.owned.includes(item.id);
    const short = item.cost - coins(save);
    write(`buy-${item.id}`, owned ? 'On your café' : short > 0 ? `${short} more to go` : 'Buy');
    $(`buy-${item.id}`).setAttribute('aria-disabled', owned || short > 0);
  }
}
$('shopList').append(...SHOP.map(item => element('li', {},
  element('h3', {}, item.name),
  element('p', {}, `${item.about} ${plural(item.cost, 'coin')}.`),
  element('button', {
    id: `buy-${item.id}`,
    onclick: () => {
      if (save.owned.includes(item.id) || coins(save) < item.cost) return;
      save.owned.push(item.id);
      sound.play('coin');
      store();
      drawShop();
      showCoins();
      $('cafe').innerHTML = cafe(save.owned);
    },
  }))));

function openSettings() {
  $('kinds').replaceChildren(...kindsOpen(save).map(k => {
    const select = element('select', { id: `kind-${k}` }, element('option', { value: 0 }, 'Not now'), ...Array.from({ length: TOP }, (_, i) => element('option', { value: i + 1 }, `Level ${i + 1}`)));
    select.value = save.off.includes(k) ? 0 : levelOf(save, k);
    select.onchange = () => {
      const level = Number(select.value);
      if (!level && kindsOpen(save).every(other => other === k || save.off.includes(other))) {
        select.value = levelOf(save, k); // One kind must stay.
        return;
      }
      save.off = save.off.filter(other => other !== k);
      if (level) save.levels[k] = level;
      else save.off.push(k);
      save.shift = null; // The guests still waiting were invited for the old choice.
      write('open', 'Open the café');
      store();
    };
    return element('label', {}, element('span', {}, element('b', {}, KINDS[k].name), ` ${KINDS[k].about}`), select);
  }));
  const facts = Object.keys(save.facts).slice(0, 8).map(k => k.replace('x', ' × '));
  write('practise', facts.length ? `Coming back for more practice: ${facts.join(', ')}.` : '');
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  $('sure').hidden = true;
  $('settings').showModal();
}
$('sound').onclick = () => {
  save.sound = !save.sound;
  sound.setOn(save.sound);
  write('sound', save.sound ? 'Sound is on' : 'Sound is off');
  store();
};
$('reset').onclick = () => {
  $('sure').hidden = false;
  $('no').focus();
};
$('no').onclick = () => {
  $('sure').hidden = true;
  $('reset').focus();
};
$('yes').onclick = () => {
  save = { ...freshSave(), sound: save.sound };
  recent = [];
  slot.write(save);
  $('settings').close();
  showFront();
};

$('toAlbum').onclick = openAlbum;
$('toShop').onclick = () => {
  drawShop();
  $('shop').showModal();
};
$('toSettings').onclick = openSettings;
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close();
for (const dialog of document.querySelectorAll('dialog')) dialog.onclick = e => e.target === dialog && dialog.close();

// ---------------------------------------------------------------- input

$('open').onclick = openCafe;
$('leave').onclick = () => showFront();
$('serve').onclick = serve;
$('help').onclick = help;

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !order || dialogOpen()) return;
  if (e.key === 'Enter') {
    // Enter always serves, wherever the keyboard is, except on the few other buttons.
    if (document.activeElement.closest('#help, #leave, .stepper')) return;
    e.preventDefault();
    if (!e.repeat) serve();
  } else if (e.code === 'KeyH') {
    if (!e.repeat) help();
  } else if (TOOLS[order.p.type].key(e.code, e.key)) e.preventDefault();
});

showFront();

// ---- controller ----
usePad({ x: ['#serve', 'Serve'], y: ['#help', 'Help'], b: null, start: ['#leave', 'Back to the café'] });
