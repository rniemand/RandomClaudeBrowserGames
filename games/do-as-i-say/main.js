// The page: the jobs, building a program, the show, hats, input and saving.

const sound = new Sounds();
sound.listen();
const PLAYER = 'do-as-i-say-player';
const NAMES = { F: 'Forward', L: 'Left', R: 'Right', A: 'Do it', N: 'Repeat', W: 'Until wall', r: 'If red', b: 'If blue', T: 'Trick' };
let player = 1;
let slot;
let save;
let level;
let program = { main: [], trick: [] };
let spot; // Where the next block goes: { list, i }.
let which = 0; // The room on the screen.
let hints = 0;
let shown = false;
let show = 0; // Counts runs, so that a new one or an edit stops the old one.
let running = false;
let turned = 0; // The robot's angle, which may pass 360 so that it never spins the long way.

const store = () => slot.write(save, other => takeSave(save, other));
const wait = ms => new Promise(done => setTimeout(done, ms));
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const any = list => list[Math.floor(Math.random() * list.length)];

function choosePlayer(n) {
  player = n;
  slot = new SaveSlot(`do-as-i-say-${n}`);
  const data = slot.read();
  if (data && data.version !== 1) slot.keepDamaged(data);
  save = loadSave(data);
  sound.setOn(save.sound);
  try { localStorage.setItem(PLAYER, n); } catch { /* blocked: ask again next time */ }
  showHome();
}

// ---------------------------------------------------------------- the jobs

const robotPicture = (hat, mood) => `<svg viewBox="-52 -52 104 104" aria-hidden="true">${drawRobot(hat, mood)}</svg>`;
function showHome() {
  stop();
  store();
  $('home').hidden = false;
  $('work').hidden = true;
  $('face').innerHTML = robotPicture(save.hat);
  $('players').replaceChildren(...[1, 2, 3].map(n => {
    const b = element('button', {}, `Player ${n}`);
    b.ariaPressed = n === player;
    b.onclick = () => choosePlayer(n);
    return b;
  }));
  $('chapters').replaceChildren(...CHAPTERS.map((chapter, c) => {
    const row = element('div', { className: 'jobs' });
    LEVELS.slice(c * 6, c * 6 + 6).forEach((l, k) => {
      const i = c * 6 + k;
      const n = save.stars[l.id] ?? 0;
      const open = isOpen(save, i);
      const what = readRoom(l.maps.at(-1)).things.findLast(t => t.what !== 'Z').what;
      const b = element('button', { className: n ? 'done' : open ? 'open' : '' });
      b.innerHTML = `<i>${i + 1}</i><svg viewBox="-50 -50 100 100" aria-hidden="true">${drawThing(what, n && what !== 'S')}</svg><span>${n ? starText(n) : open ? 'Start' : 'Later'}</span>`;
      b.ariaLabel = `Job ${i + 1}, ${n ? plural(n, 'star') : open ? 'open' : 'locked'}`;
      b.disabled = !open;
      b.onclick = () => enter(l);
      row.append(b);
    });
    return element('section', {}, element('h2', {}, chapter.name, element('small', {}, ` ${chapter.about}`)), row);
  }));
  const done = Object.keys(save.stars).length;
  const total = sumStars(save);
  write('intro', done === LEVELS.length ? `Every job is done, with ${total} of ${LEVELS.length * 3} stars! You are a real programmer.`
    : done ? `${done} of ${LEVELS.length} jobs done, ${plural(total, 'star')}. What shall Rusty do next?`
      : 'Rusty the robot butler does exactly what you say. Not what you meant. What you SAID.');
  const hat = HATS.find(([, cost]) => cost > total);
  write('toHats', hat ? `Hats (next at ${hat[1]} ★)` : 'Hats');
  showButtons();
}
function showButtons() {
  document.querySelectorAll('.soundButton').forEach(b => { b.textContent = save.sound ? 'Sound on' : 'Sound off'; });
  write('fast', save.fast ? 'Fast' : 'Slow');
  $('fast').ariaLabel = `Speed: ${save.fast ? 'fast' : 'slow'}`;
}

function enter(next) {
  stop();
  level = next;
  program = parse(save.code[level.id] ?? '') ?? { main: [], trick: [] };
  spot = { list: program.main, i: program.main.length };
  hints = 0;
  shown = false;
  which = 0;
  $('home').hidden = true;
  $('work').hidden = false;
  write('title', `Job ${LEVELS.indexOf(level) + 1}`);
  write('help', 'Help me');
  tell(level.say);
  drawBlocks();
  drawProgram();
  drawRoom();
}
function tell(text, mood = '') {
  write('say', text);
  $('say').className = mood;
}

// ---------------------------------------------------------------- the room

function drawRoom() {
  const map = level.maps[which];
  const room = readRoom(map);
  const at = (r, c) => `transform="translate(${c * 100} ${r * 100})"`;
  const under = [];
  const floor = [];
  const top = [];
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '#') return;
    under.push(`<rect x="${c * 100 - 58}" y="${r * 100 - 58}" width="116" height="116" rx="10"/>`);
    floor.push(`<rect x="${c * 100 - 50}" y="${r * 100 - 50}" width="100" height="100" fill="${(r + c) % 2 ? '#f6dcb0' : '#fbe8c6'}"/>`);
    if (ch === 'o') top.push(`<g ${at(r, c)}>${drawFurniture(r * 2 + c + map.length)}</g>`);
    const rug = room.rugs[`${r},${c}`];
    if (rug) floor.push(`<g ${at(r, c)}>${drawRug(rug)}</g>`);
  }));
  room.things.forEach((t, i) => top.push(`<g ${at(t.r, t.c)}><g id="thing${i}">${drawThing(t.what, false)}</g></g>`));
  $('board').setAttribute('viewBox', `-66 -66 ${room.wide * 100 + 32} ${room.high * 100 + 32}`);
  $('board').innerHTML = `<g fill="#8d6cc4">${under.join('')}</g>${floor.join('')}${top.join('')}<g id="robot"><g id="body">${drawRobot(save.hat)}</g></g>`;
  $('board').setAttribute('aria-label', `Room ${which + 1}, seen from above`);
  turned = room.robot.dir * 90;
  moveRobot(room.robot, 0);
  $('rooms').hidden = level.maps.length < 2;
  $('rooms').replaceChildren(...(level.maps.length < 2 ? [] : level.maps.map((m, i) => {
    const b = element('button', {}, `Room ${i + 1}`);
    b.ariaPressed = i === which;
    b.onclick = () => {
      stop();
      which = i;
      drawRoom();
    };
    return b;
  })));
}
function moveRobot({ r, c, dir }, ms) {
  turned += ((dir * 90 - turned) % 360 + 540) % 360 - 180;
  $('robot').style.transition = `transform ${ms}ms ${ms > 200 ? 'ease-in-out' : 'linear'}`;
  $('robot').style.transform = `translate(${c * 100}px, ${r * 100}px) rotate(${turned}deg)`;
}

// ---------------------------------------------------------------- the program

function drawBlocks() {
  $('blocks').replaceChildren(...[...canOf(level)].map(op => {
    const b = element('button', { className: `op ${op === 'b' ? 'blue' : op}` });
    b.innerHTML = `${opIcon(op)}<span>${NAMES[op]}</span>`;
    b.onclick = () => add(op);
    return b;
  }), (() => {
    const b = element('button', { id: 'wipe', className: 'op' });
    b.innerHTML = '<b aria-hidden="true">⌫</b><span>Take off</span>';
    b.onclick = takeOff;
    return b;
  })());
}
const buttons = new Map(); // The button of each block, to light up while it runs.
function drawProgram() {
  buttons.clear();
  const caret = () => element('i', { className: 'caret' });
  const lay = (list, box) => {
    list.forEach((b, i) => {
      if (spot.list === list && spot.i === i) box.append(caret());
      const button = element('button', { className: `op ${b.op === 'b' ? 'blue' : b.op}` });
      button.innerHTML = opIcon(b.op);
      button.ariaLabel = `${NAMES[b.op]}${b.op === 'N' ? ` ${b.n} times` : ''}`;
      buttons.set(b, button);
      if (!b.body) {
        button.onclick = () => choose(list, i + 1);
        return void box.append(button);
      }
      button.append(element('span', {}, b.op === 'N' ? `${b.n}×` : NAMES[b.op]));
      button.onclick = () => choose(b.body, 0);
      const head = element('span', { className: 'head' }, button);
      if (b.op === 'N') {
        for (const [sign, by] of [['−', -1], ['+', 1]]) {
          const more = element('button', { className: 'count' }, sign);
          more.ariaLabel = by > 0 ? 'Repeat more' : 'Repeat less';
          more.disabled = b.n + by < 2 || b.n + by > 9;
          more.onclick = () => {
            const which = [...$('program').querySelectorAll('.count')].indexOf(more);
            b.n += by;
            sound.play('pick');
            changed();
            $('program').querySelectorAll('.count')[which].focus(); // It was drawn again.
          };
          head.append(more);
        }
      }
      const inside = element('span', { className: 'inside' });
      lay(b.body, inside);
      const last = element('button', { className: 'slot' }, b.body.length ? '' : 'inside');
      last.ariaLabel = `Add inside ${NAMES[b.op]}`;
      last.onclick = () => choose(b.body, b.body.length);
      inside.append(last);
      const end = element('button', { className: 'end' }, '›');
      end.ariaLabel = `Add after ${NAMES[b.op]}`;
      end.onclick = () => choose(list, i + 1);
      box.append(element('span', { className: `holder in-${b.op === 'b' ? 'blue' : b.op}` }, head, inside, end));
    });
    if (spot.list === list && spot.i === list.length) box.append(caret());
  };
  const part = (name, list) => {
    const box = element('div', { className: `list${spot.list === list ? ' here' : ''}` });
    lay(list, box);
    if (!list.length) box.append(element('em', {}, name === 'main' ? 'Press a block below to begin.' : 'Press here to teach the trick.'));
    box.onclick = e => { if (e.target === box || e.target.tagName === 'EM') choose(list, list.length); };
    return box;
  };
  const used = sizeOf(program);
  const memory = element('p', { className: 'memory' }, `Memory: ${used} of ${level.room}`);
  memory.classList.toggle('full', used >= level.room);
  const parts = [memory, part('main', program.main)];
  if (canOf(level).includes('T')) {
    const label = element('p', { className: 'label' });
    label.innerHTML = `${opIcon('T')}<span>The trick is:</span>`;
    parts.push(label, part('trick', program.trick));
  }
  const scroll = $('program').scrollTop;
  $('program').replaceChildren(...parts);
  $('program').scrollTop = scroll;
  $('program').querySelector('.caret')?.scrollIntoView({ block: 'nearest' });
  write('go', running ? 'Stop' : 'Go, Rusty!');
}
function choose(list, i) {
  if (running) stop();
  spot = { list, i };
  sound.play('pick');
  drawProgram();
}
function add(op) {
  if (sizeOf(program) >= level.room) {
    sound.play('no');
    return tell(`Rusty’s memory is full: ${level.room} blocks. Can one block do the work of many?`, 'hint');
  }
  const b = block(op);
  spot.list.splice(spot.i, 0, b);
  spot = b.body ? { list: b.body, i: 0 } : { list: spot.list, i: spot.i + 1 };
  sound.play('pick');
  changed();
}
// Takes off the block before the mark. At the start of a loop it takes the loop off, and leaves what is in it.
function takeOff() {
  if (spot.i > 0) {
    spot.list.splice(--spot.i, 1);
  } else {
    const find = list => {
      for (const [i, b] of list.entries()) {
        if (b.body === spot.list) return { list, i };
        const deeper = b.body && find(b.body);
        if (deeper) return deeper;
      }
    };
    const outer = find(program.main) ?? find(program.trick);
    if (!outer) return;
    outer.list.splice(outer.i, 1, ...spot.list);
    spot = outer;
  }
  sound.play('back');
  changed();
}
function changed() {
  stop();
  if ($('say').className) tell(level.say);
  const text = written(program);
  if (text) save.code[level.id] = text;
  else delete save.code[level.id];
  store();
  drawProgram();
  drawRoom();
}

// ---------------------------------------------------------------- the show

function stop() {
  show++;
  running = false;
  $('work').classList.remove('running');
  write('go', 'Go, Rusty!');
  for (const b of buttons.values()) b.classList.remove('now', 'bad');
}
$('go').onclick = async () => {
  if (running) {
    stop();
    drawRoom();
    return tell(level.say);
  }
  if (!program.main.length) return tell('You have said nothing, so I am doing nothing. Press a block first.', 'hint');
  stop();
  const mine = show;
  running = true;
  $('work').classList.add('running');
  write('go', 'Stop');
  tell('Right away!');
  for (let i = 0; i < level.maps.length; i++) {
    which = i;
    drawRoom();
    await wait(300);
    if (mine !== show) return;
    const { steps, end, left } = run(level.maps[i], program);
    const things = readRoom(level.maps[i]).things;
    // Long programs run faster, and one that goes on for ever is cut short.
    const shownSteps = end === 'dizzy' ? steps.slice(0, 40) : steps;
    let lit;
    for (const s of shownSteps) {
      const ms = (s.kind === 'look' ? 130 : s.kind === 'act' ? 380 : 330) * (save.fast ? 0.35 : 1);
      lit?.classList.remove('now');
      lit = buttons.get(s.block);
      lit?.classList.add('now');
      lit?.scrollIntoView({ block: 'nearest' });
      if (s.kind === 'move' || s.kind === 'turn') {
        moveRobot(s, ms * 0.85);
        sound.play(s.kind);
      } else if (s.kind === 'act') {
        $('body').classList.remove('acts');
        void $('body').getBoundingClientRect();
        $('body').classList.add('acts');
        if (s.thing >= 0) $(`thing${s.thing}`).innerHTML = drawThing(things[s.thing].what, true);
        else if (end !== 'done') tell(NOTHING);
        sound.play(s.thing >= 0 ? 'act' : 'nothing');
      } else if (s.kind === 'bonk') $('body').classList.add('bonk');
      await wait(ms);
      if (mine !== show) return;
    }
    lit?.classList.remove('now');
    if (end !== 'done') {
      running = false;
      $('work').classList.remove('running');
      write('go', 'Go, Rusty!');
      if (end !== 'left') lit?.classList.add('bad');
      if (end === 'bonk' || end === 'dizzy') $('body').innerHTML = drawRobot(save.hat, end);
      if (end === 'dizzy') $('body').classList.add('dizzy');
      sound.play(end === 'bonk' || end === 'woke' ? end : 'no');
      return tell((i ? 'The first room was fine! ' : '') + (end === 'bonk' ? any(BONK) : end === 'woke' ? WOKE : end === 'dizzy' ? DIZZY : any(LEFT).replace('{n}', plural(left, 'thing'))), 'no');
    }
    if (i < level.maps.length - 1) {
      sound.play('room');
      tell('That is one room. Now the same again in the other!', 'yes');
      await wait(700);
      if (mine !== show) return;
    }
  }
  await wait(350);
  if (mine === show) finish();
};
function finish() {
  stop();
  const i = LEVELS.indexOf(level);
  const used = sizeOf(program);
  const par = parOf(level);
  const n = starsFor(used, par, shown);
  const before = sumStars(save);
  save.stars[level.id] = Math.max(save.stars[level.id] ?? 0, n);
  store();
  sound.play('yes');
  const next = LEVELS.find((l, k) => k > i && !save.stars[l.id]) ?? LEVELS.find(l => !save.stars[l.id]);
  const hat = HATS.find(([, cost]) => cost > before && cost <= sumStars(save));
  $('doneArt').innerHTML = robotPicture(hat ? hat[0] : save.hat);
  write('doneTitle', `“${level.yes}”`);
  $('stars').textContent = starText(n);
  $('stars').ariaLabel = plural(n, 'star');
  write('doneText', `${plural(used, 'block')}.${used > par ? ` It can be done with ${par}.` : used < par ? ' That is shorter than mine!' : ''}${hat ? ` New hat: ${hat[2]}! Look under Hats.` : ''}`);
  $('again').hidden = used <= par;
  write('next', next ? 'Next job' : 'All done!');
  $('next').onclick = () => {
    $('done').close();
    if (next) enter(next);
    else showHome();
  };
  $('done').showModal();
  $('next').focus();
}
$('again').onclick = () => { $('done').close(); drawRoom(); tell(level.say); };
$('toHome').onclick = () => { $('done').close(); showHome(); };
$('done').addEventListener('cancel', () => showHome());

$('help').onclick = () => {
  if (running) stop();
  if (hints++ === 0) {
    write('help', 'Show me');
    return tell(level.hint, 'hint');
  }
  const next = nextHint(level, program);
  if (next.complete) return tell('That is it. Say go!', 'hint');
  shown = true;
  program = next.program;
  // The mark goes behind the newest block, or into it.
  const end = list => (list.at(-1)?.body ? end(list.at(-1).body) : { list, i: list.length });
  spot = end(program.trick.length ? program.trick : program.main);
  changed();
  tell(next.last ? 'There it is. Say go, and watch which block is lit.' : 'I kept what was right, and put in the next block. Do you see how it goes on?', 'hint');
};
$('fast').onclick = () => {
  save.fast = !save.fast;
  showButtons();
  store();
};
window.addEventListener('keydown', e => {
  if ($('work').hidden || dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  const op = { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'A' }[e.key];
  if (op) add(op);
  else if (e.key === 'Backspace') takeOff();
  else return;
  e.preventDefault();
});

// ---------------------------------------------------------------- the rest

$('back').onclick = showHome;
function showHats() {
  const total = sumStars(save);
  write('hatsText', `You have ${plural(total, 'star')}. Shorter programs earn more.`);
  $('hatList').replaceChildren(...HATS.map(([name, cost, title]) => {
    const open = cost <= total;
    const b = element('button');
    b.innerHTML = `${robotPicture(name)}<span>${title}</span><b>${open ? (save.hat === name ? 'On' : 'Put on') : `${cost} ★`}</b>`;
    b.disabled = !open;
    b.ariaPressed = save.hat === name;
    b.onclick = () => {
      save.hat = name;
      store();
      sound.play('pick');
      showHats();
      $('hatList').children[HATS.findIndex(h => h[0] === name)].focus();
      $('face').innerHTML = robotPicture(name);
    };
    return b;
  }));
}
$('toHats').onclick = () => { showHats(); $('hats').showModal(); };
$('reset').onclick = () => $('sure').showModal();
$('yes').onclick = () => {
  save = loadSave({ sound: save.sound, fast: save.fast });
  slot.write(save); // Not store(), which would bring the old stars back.
  $('sure').close();
  showHome();
};
document.querySelectorAll('dialog .close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('.soundButton').forEach(b => {
  b.onclick = () => {
    save.sound = !save.sound;
    sound.setOn(save.sound);
    showButtons();
    store();
  };
});

let last = 1;
try { last = Number(localStorage.getItem(PLAYER)); } catch { /* blocked */ }
choosePlayer([1, 2, 3].includes(last) ? last : 1);

// ---- controller ----
usePad({ x: ['#go', 'Go'], y: ['#help', 'Help'], b: ['Backspace', 'Take off the last block'], start: null });
