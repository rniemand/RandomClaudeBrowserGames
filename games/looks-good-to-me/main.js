// The page: input, panels, dialogs, saving, time away and the main loop. The rules are in sim.js.

const slot = new SaveSlot('looks-good-to-me-save');
const TAB = Math.random().toString(36).slice(2);
const sound = new Sound();
const wires = new Wires($('wires'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 1040px), (max-height: 520px)');
let sim;
let stopped = false; // another tab has taken over

const SHORT = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
const num = n => {
  if (n < 1000) return n < 10 && n % 1 >= 0.05 ? n.toFixed(1) : Math.floor(n + 1e-9).toLocaleString();
  const i = Math.floor(Math.log10(n * 1.0000001) / 3);
  if (i >= SHORT.length) return n.toExponential(2).replace('+', '');
  const x = n / 1000 ** i;
  return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : x.toFixed(0)) + SHORT[i];
};
// The same in as few letters as will do, for tight places.
const brief = n => (n < 1000 ? num(Math.floor(n)) : num(n).replace(/^(\d+)(?:\.(\d)\d*)?/, (_, a, b) => (a.length === 1 && b ? `${a}.${b}` : a)));
const percent = x => `${Math.round(x * 100)}%`;
const minutes = s => (s < 60 ? plural(Math.max(1, Math.round(s)), 'second') : s < 5400 ? plural(Math.round(s / 60), 'minute') : `${(s / 3600).toFixed(1)} hours`);
const put = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const press = (el, on) => el.setAttribute('aria-pressed', on);
const style = (el, name, value) => {
  if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
};
const note = text => {
  const li = element('li', {}, text);
  $('notes').append(li);
  while ($('notes').children.length > 2) $('notes').firstChild.remove();
  setTimeout(() => li.remove(), 4000);
};
const open = id => {
  if (!$(id).open) $(id).showModal();
};
const starRow = client => {
  const got = sim.stars[client] ?? [];
  return Object.keys(STARS).map(s => (got.includes(s) ? '★' : '<i>★</i>')).join('');
};

// ---------------------------------------------------------------- the change on the desk

let struck = new Set();
let keep = { ours: false, theirs: false };
let shownCard = null; // the change on the paper
let review = null; // the result of a merge that went wrong, while it is shown
let reviewLeft = 0;

function showCard(card, result) {
  shownCard = card;
  const author = AUTHORS[card.who];
  $('title').textContent = card.title;
  $('author').replaceChildren(element('span', { className: 'kind' }), ' ', KINDS[card.kind].name, ', from ', element('b', {}, author.name), ` (${author.about})`);
  $('author').firstChild.style.setProperty('--tint', TINT[card.kind]);
  $('rows').replaceChildren();
  let n = 0;
  const line = (text, i, side) => {
    n++;
    const code = element('span', { className: 'code' }, element('span', {}, text));
    const button = element('button', {}, element('span', { className: 'no' }, String(n)), ...(side ? [element('span', { className: 'side' }, side)] : []), code);
    button.dataset.n = n;
    button.disabled = !!result;
    button.onclick = () => mark(i, side);
    const li = element('li', {}, button);
    if (side) li.classList.add('clash');
    li.dataset.row = i;
    if (side) li.dataset.side = side;
    $('rows').append(li);
    return [li, code];
  };
  card.rows.forEach((r, i) => {
    const lines = r.clash ? [line(r.ours, i, 'ours'), line(r.theirs, i, 'theirs')] : [line(r.text, i)];
    if (r.hint) lines[0][0].classList.add('hint');
    if (!result) return;
    const [li, code] = lines.at(-1);
    if (result.slipped.includes(i)) {
      for (const [x] of lines) x.classList.add('slip');
      code.append(element('span', { className: 'why' }, r.clash ? r.why : `Merged. ${r.why}`));
    } else if (result.wrong.includes(i)) {
      li.classList.add('slip');
      code.append(element('span', { className: 'why' }, 'Struck out, but nothing was wrong with it'));
    }
  });
  showMarks();
}
function showMarks() {
  const either = keep.ours || keep.theirs;
  for (const li of $('rows').children) {
    const side = li.dataset.side;
    const on = side ? keep[side] : struck.has(+li.dataset.row);
    li.classList.toggle('out', !side && on);
    li.classList.toggle('kept', !!side && on);
    li.classList.toggle('dropped', !!side && either && !on);
    press(li.firstChild, on);
  }
}
function mark(i, side) {
  if (review) return;
  if (side) {
    keep[side] = !keep[side];
    sound.play('keep');
  } else {
    if (!struck.delete(i)) struck.add(i);
    sound.play('strike');
  }
  showMarks();
  refresh();
}
function freshCard() {
  struck = new Set();
  keep = { ours: false, theirs: false };
  review = null;
  showCard(sim.card);
  $('paper').scrollTop = 0;
  replay($('paper'), 'fresh');
}
// Starts a CSS animation again.
function replay(el, name) {
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
}
function merge() {
  if (sim.broken) return;
  if (review) {
    freshCard();
    sound.play('print');
    refresh();
    return;
  }
  if (sim.draft) return openDraft();
  const result = sim.merge([...struck], keep.ours && keep.theirs ? 'both' : keep.ours ? 'ours' : keep.theirs ? 'theirs' : undefined);
  if (!result) return;
  if (result.clean) {
    sound.play('clean', sim.streak);
    sound.play('print');
    replay($('stamp'), 'on');
    freshCard();
    said = `Clean. ${num(result.thanks)} thanks.`;
  } else {
    sound.play('slip');
    review = result;
    reviewLeft = 6;
    showCard(result.card, result);
    said = result.slipped.length ? `Something got through. ${num(result.thanks)} thanks, less trust.` : `A good line was lost. ${num(result.thanks)} thanks.`;
  }
  saidLeft = 3;
  hear();
  refresh();
}
$('merge').onclick = merge;
$('paper').onscroll = () => refresh();
$('more').onclick = () => $('paper').scrollTo({ top: 1e4 });

// ---------------------------------------------------------------- panels built once

const lanes = {};
for (const k of KIND_KEYS) {
  const el = element('div', { className: 'lane' });
  el.innerHTML = `<div class="head"><i class="dot"></i><b></b><span class="many"></span><span class="made"></span></div><p class="about">${KINDS[k].about}</p><div class="tools"><div class="seg">${CARE.map((c, i) => `<button data-care="${i}">${c.name}</button>`).join('')}</div><button class="buy"><span></span><small></small></button></div>`;
  el.style.setProperty('--tint', TINT[k]);
  el.querySelector('b').textContent = KINDS[k].name;
  const find = q => el.querySelector(q);
  lanes[k] = { el, many: find('.many'), made: find('.made'), about: find('.about'), buy: find('.buy'), buyText: find('.buy span'), buyCost: find('.buy small'), care: [...el.querySelectorAll('[data-care]')] };
  lanes[k].buy.onclick = () => {
    if (sim.copy(k, amountFor(k))) sound.play('buy');
    act();
  };
  lanes[k].care.forEach((b, i) => (b.onclick = () => (sim.setCare(k, i), sound.play('keep'), act())));
  $('lanes').append(el);
}
let amount = '1';
const amountFor = k => {
  if (amount === 'max') return Math.max(1, sim.affordable(k));
  if (amount === 'next') return sim.fx.milestone - (sim.copies[k] % sim.fx.milestone);
  return +amount;
};
for (const b of document.querySelectorAll('[data-amount]')) b.onclick = () => ((amount = b.dataset.amount), refresh());
for (const b of document.querySelectorAll('[data-all]')) b.onclick = () => {
  for (const k of KIND_KEYS) sim.setCare(k, +b.dataset.all);
  sound.play('keep');
  act();
};
const askRows = {};
for (const a in ASKS) {
  const el = element('div', { className: 'ask' });
  el.innerHTML = `<div><b></b><p>${ASKS[a].about}</p></div><button class="buy"><span>Ask</span><small></small></button>`;
  askRows[a] = { el, name: el.querySelector('b'), buy: el.querySelector('.buy'), cost: el.querySelector('small') };
  askRows[a].buy.onclick = () => {
    if (sim.ask(a)) sound.play('buy');
    act();
  };
  $('askList').append(el);
}
for (const box of document.querySelectorAll('[data-set]')) box.onchange = () => ((sim.settings[box.dataset.set] = box.checked), save());
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => {
  document.body.dataset.tab = b.dataset.open;
  refresh();
};
for (const b of document.querySelectorAll('[data-answer]')) b.onclick = () => {
  if (sim.answer(+b.dataset.answer)) sound.play('keep');
  act();
};
$('ship').onclick = ship;
function ship() {
  if (sim.draft) return openDraft();
  if (sim.ship()) act();
}
for (let i = 0; i < BROKEN.commits; i++) {
  const b = element('button', {}, element('i'), element('span', {}, String(i + 1)));
  b.onclick = () => {
    if (sim.test(i)) sound.play('keep');
    refresh();
  };
  $('commits').append(b);
}

// ---------------------------------------------------------------- keeping the page up to date

let said = '';
let saidLeft = 0;
let newWish = null;
let listed = ''; // what the slow lists show, so they are built only when they change

function tipText() {
  if (saidLeft > 0) return said;
  const total = sim.total;
  if (total.hand === 0) return 'Read the change. Strike out any line that is wrong, then merge.';
  if (total.hand === 1) return 'Two lines clash. Keep the one that fits what the user wants.';
  if (total.projects === 0 && sim.release === 0 && !sim.copies.words) return sim.thanks >= sim.copyCost('words') ? `You can afford a copy of yourself${small.matches ? ', under Copies' : ''}.` : `${num(sim.copyCost('words') - sim.thanks)} more thanks buy a copy of yourself.`;
  if (sim.canRelease) return sim.grade === 'smooth' ? 'Ready for a smooth release.' : `You can release now. At ${percent(sim.fx.smooth)} trust it would be smooth.`;
  const live = [...sim.boosts].sort((a, b) => a.left - b.left)[0];
  if (live) return `${live.name}: ${live.kind ? KINDS[live.kind].name : 'copies'} ×${live.mult.toFixed(1)}, ${Math.ceil(live.left)} s`;
  if (sim.fx.tide) return sim.time % 80 < 40 ? `High tide: twice as fast, ${Math.ceil(40 - (sim.time % 80))} s` : `Low tide: half speed, ${Math.ceil(80 - (sim.time % 80))} s`;
  if (sim.fx.standup && sim.time % 80 > 68) return 'Stand-up meeting. Everyone is saying what they did yesterday.';
  if (sim.fx.owl > 1) return sim.idle > 20 ? `Nobody is watching: copies ×${sim.fx.owl.toFixed(1)}` : `Leave them alone for ${Math.ceil(20 - sim.idle)} s and they speed up.`;
  if (sim.fx.pair > 1 && sim.fresh < 20) return `Working together: copies ×${sim.fx.pair.toFixed(1)}, ${Math.ceil(20 - sim.fresh)} s`;
  return `This one is worth ${num(sim.handThanks() * sim.streakBonus)} thanks if it is clean.`;
}

function refresh() {
  if (!sim.running) return;
  const f = sim.fx;
  write('thanks', num(sim.thanks));
  const income = sim.income;
  write('income', income ? `${num(income)} a second` : '');
  write('trustText', `Trust ${percent(sim.trust)}`);
  const goal = sim.trustGoal;
  write('trustHint', goal > sim.trust + 0.01 ? `rising to ${percent(goal)}` : goal < sim.trust - 0.01 ? `falling to ${percent(goal)}` : `all thanks × ${sim.trust.toFixed(2)}`);
  style($('trustBar'), '--full', `${(sim.trust * 100).toFixed(1)}%`);
  style($('trustBar'), '--goal', `${(goal * 100).toFixed(1)}%`);
  style($('trustBar'), '--smooth', `${Math.min(100, f.smooth * 100).toFixed(1)}%`);

  // The user
  const m = MESSAGES.find(x => x.id === sim.message?.id);
  $('answers').hidden = !m;
  $('about').hidden = !!m;
  write('said', m ? m.text : `${sim.client.name}, ${sim.client.job}: ${sim.client.project}`);
  write('about', sim.time < 25 ? `“${sim.client.hello}”` : sim.client.quirk);
  if (m) document.querySelectorAll('[data-answer]').forEach((b, i) => {
    put(b.children[0], m.answers[i].say);
    put(b.children[1], m.answers[i].does);
  });

  // The paper
  const broken = sim.broken;
  document.body.classList.toggle('trouble', !!broken);
  $('change').hidden = !!broken;
  $('fault').hidden = !broken;
  const clash = shownCard.rows.some(r => r.clash) && !keep.ours && !keep.theirs;
  write('merge', broken ? 'Broken' : review ? 'Next' : sim.draft ? 'Pick a habit' : clash ? 'Merge anyway' : 'Merge');
  $('merge').disabled = !!broken;
  write('streak', sim.streak ? `${sim.streak} clean, +${Math.round((sim.streakBonus - 1) * 100)}%` : '');
  if (broken) {
    write('faultText', `One of the last ${BROKEN.commits} changes did it. If a change works, the mistake came later. If it fails, it was that one or one before it.`);
    write('faultLeft', `Copies crawl until you find it. Someone turns it off and on again in ${Math.ceil(broken.left)} s.`);
    [...$('commits').children].forEach((b, i) => {
      b.className = i === broken.testing ? 'testing' : i <= broken.good ? 'works' : i >= broken.bad ? 'bad' : '';
      b.disabled = i <= broken.good || i >= broken.bad || broken.testing >= 0;
      b.ariaLabel = `Change ${i + 1}${b.className ? `, ${{ works: 'works', bad: 'fails', testing: 'being tested' }[b.className]}` : ''}`;
    });
  }
  write('tip', broken ? 'Test a change. Halfway is usually wise.' : review ? 'Have a look, then go on.' : tipText());

  const paper = $('paper');
  $('more').hidden = paper.scrollHeight - paper.scrollTop - paper.clientHeight < 10;

  // The next release
  const ready = sim.canRelease;
  write('nextName', `Version ${releaseName(sim.release)}`);
  write('nextWhat', sim.release < SHIP ? `${SHIP - sim.release} more to 1.0` : sim.release === SHIP ? 'The big one' : 'Or retrain now');
  const kinds = Object.keys(sim.need);
  if ($('needs').children.length !== kinds.length) $('needs').replaceChildren(...kinds.map(() => element('li', {}, element('b'), element('i', { className: 'meter' }, element('i')), element('span'))));
  kinds.forEach((k, i) => {
    const li = $('needs').children[i];
    const need = sim.needOf(k);
    style(li, '--tint', TINT[k]);
    put(li.children[0], KINDS[k].name);
    style(li.children[1], '--full', Math.min(1, sim.done[k] / need).toFixed(3));
    put(li.children[2], small.matches ? `${brief(Math.min(need, sim.done[k] + 1e-9))}/${brief(need)}` : `${num(Math.min(need, Math.floor(sim.done[k] + 1e-9)))} / ${num(need)}`);
  });
  $('ship').disabled = !ready && !sim.draft;
  put($('ship').children[0], sim.draft ? 'Pick a habit' : 'Release');
  put($('ship').children[1], sim.draft ? 'from the last release' : `${GRADES[sim.grade].name}, teaches ${num(sim.lessonsAt(sim.grade))}`);

  // The side
  const tab = document.body.dataset.tab;
  const now = tab === 'desk' && !small.matches ? 'copies' : tab;
  for (const b of document.querySelectorAll('[data-open]')) {
    b.setAttribute('aria-current', b.dataset.open === now);
    b.classList.toggle('news', b.dataset.open !== now && ((b.dataset.open === 'asks' && Object.keys(ASKS).some(a => sim.askCost(a) <= sim.thanks)) || (b.dataset.open === 'copies' && small.matches && KIND_KEYS.some(k => sim.shown(k) && sim.copyCost(k) <= sim.thanks)) || (b.dataset.open === 'project' && sim.canRetrain) || (b.dataset.open === 'desk' && !!(sim.message || broken))));
  }
  if (now === 'copies') {
    for (const b of document.querySelectorAll('[data-amount]')) press(b, b.dataset.amount === amount);
    for (const k of KIND_KEYS) {
      const l = lanes[k];
      l.el.hidden = !sim.shown(k);
      if (l.el.hidden) continue;
      const n = amountFor(k);
      const cost = sim.copyCost(k, n);
      put(l.many, sim.copies[k] ? `${plural(sim.copies[k], 'copy', 'copies')}` : '');
      l.about.hidden = sim.copies[k] >= 10;
      const rate = sim.rate(k);
      put(l.made, sim.copies[k] ? `${num(rate)}/s, ${num(rate * sim.payOf(k) * sim.trust)} thanks/s` : `${num(sim.payOf(k))} thanks each`);
      put(l.buyText, `+${num(n)}`);
      put(l.buyCost, `${num(cost)} thanks`);
      l.buy.disabled = cost > sim.thanks;
      l.care.forEach((b, i) => {
        press(b, sim.care[k] === i);
        b.disabled = i === 2 && f.once;
      });
    }
    const all = KIND_KEYS.filter(k => sim.shown(k)).map(k => sim.care[k]);
    for (const b of document.querySelectorAll('[data-all]')) {
      press(b, all.every(c => c === +b.dataset.all));
      b.disabled = b.dataset.all === '2' && f.once;
    }
    $('buyerRow').hidden = !sim.courses.buyer;
  } else if (now === 'asks') {
    for (const a in ASKS) {
      const cost = sim.askCost(a);
      put(askRows[a].name, `${ASKS[a].name}${sim.asks[a] ? ` ×${sim.asks[a]}` : ''}`);
      put(askRows[a].cost, cost === Infinity ? 'No more' : `${num(cost)} thanks`);
      askRows[a].buy.disabled = !(cost <= sim.thanks);
    }
    $('askerRow').hidden = !sim.courses.asker;
  } else if (now === 'project') {
    const key = [sim.habits, sim.grades, sim.offer.client, sim.offer.clauses, sim.boosts.length].join();
    if (key !== listed) {
      listed = key;
      $('habits').replaceChildren(...(sim.habits.length ? sim.habits.map(h => element('li', {}, element('b', {}, HABITS[h].name), HABITS[h].text(sim.habitStrength(h)))) : [element('li', {}, 'None yet. You pick one at each release.')]));
      $('terms').replaceChildren(...sim.offer.clauses.map(c => element('p', {}, element('b', {}, `${CLAUSES[c].name}. `), CLAUSES[c].text)));
      $('grades').replaceChildren(...(sim.grades.length ? sim.grades.map((g, i) => element('span', { className: `grade ${g}` }, `${releaseName(i)} ${GRADES[g].name.toLowerCase()}`)) : ['Nothing is out yet.']));
    }
    $('trainRow').hidden = !sim.courses.train;
    write('retrainText', sim.canRetrain ? `This project has taught you ${plural(sim.lessonsNow, 'lesson')} so far. Retrain to spend them, or carry on: version ${releaseName(sim.release)} teaches ${num(sim.lessonsAt('fine'))} or more.` : `After version 1.0 you can retrain: spend what you learned, and start with somebody else as a better version of yourself.`);
    write('retrain', sim.canRetrain ? 'Retrain' : 'Walk away');
  }
  for (const box of document.querySelectorAll('[data-set]')) if (box.checked !== sim.settings[box.dataset.set]) box.checked = sim.settings[box.dataset.set];
}
function showUser() {
  $('face').innerHTML = faceOf(sim.client);
  $('brief').replaceChildren(element('span', {}, sim.offer.client === 'twins' ? 'They want' : 'The user wants'), ...sim.brief.map(([w, v]) => element('div', { className: w === newWish ? 'new' : '' }, `${WISHES[w].name}: `, element('b', {}, v))));
  newWish = null;
}
// After anything the player did.
function act() {
  hear();
  refresh();
}

// ---------------------------------------------------------------- what the game reports

function hear() {
  // Handling one may add others.
  for (let i = 0; i < sim.events.length; i++) {
    const e = sim.events[i];
    if (e.type === 'merge') wires.add({ kind: e.kind, hand: true, clean: e.clean });
    else if (e.type === 'release') {
      wires.add({ name: e.name, bad: e.grade === 'bumpy' });
      sound.play('release', e.grade);
      note(`Version ${e.name} is out. ${{ smooth: 'A smooth release.', fine: 'It went fine.', bumpy: 'It was a bumpy one.' }[e.grade]}`);
      if (sim.draft) openDraft();
      save();
    } else if (e.type === 'star') {
      sound.play('star');
      note(`★ ${STARS[e.id].name}: ${sim.client.project}`);
    } else if (e.type === 'goal') {
      sound.play('star');
      note(`Goal: ${e.goal.name}. All thanks +${GOAL_PAY * 100}%`);
    } else if (e.type === 'broken') {
      sound.play('broken');
      if (small.matches && document.body.dataset.tab !== 'desk') note('It stopped working. Go to the desk.');
    } else if (e.type === 'tested') sound.play('tested', e.works);
    else if (e.type === 'mended') {
      if (e.found) sound.play('mended');
      said = e.found ? 'Found it, and took it out. The user is impressed.' : 'Somebody turned it off and on again.';
      saidLeft = 4;
    } else if (e.type === 'message') sound.play('message');
    else if (e.type === 'whim') {
      newWish = e.wish;
      showUser();
      sound.play('whim');
      said = `${sim.client.name} changed ${sim.offer.client === 'twins' ? 'their minds' : 'their mind'} about something.`;
      saidLeft = 4;
    } else if (e.type === 'double') {
      sound.play('double');
      note(`${KINDS[e.kind].name}: twice as fast`);
    } else if (e.type === 'start') {
      wires.clear();
      listed = said = '';
      saidLeft = 0;
      showUser();
    }
  }
  sim.events.length = 0;
  // A new change may have been dealt, for example because the user changed their mind.
  if (sim.running && !review && shownCard !== sim.card) freshCard();
}

// ---------------------------------------------------------------- habits

function openDraft() {
  if (!sim.draft) return;
  write('draftTitle', sim.picks > 1 ? 'Pick two habits' : 'Pick a habit');
  write('draftText', `Version ${releaseName(sim.release - 1)} taught you something. It lasts for this project, and practice makes it stronger in later ones.`);
  $('draftList').replaceChildren(
    ...sim.draft.map(h => {
      const level = levelOf(sim.practice[h]);
      const b = element('button', { className: 'option' }, element('small', {}, sim.practice[h] ? `Level ${level}` : 'New'), element('b', {}, HABITS[h].name), element('span', {}, HABITS[h].text(sim.habitStrength(h))));
      const not = sim.unlockedHabits().filter(x => HABITS[h].not === x || HABITS[x].not === h).map(x => HABITS[x].name);
      if (not.length) b.append(element('em', {}, `Rules out ${not.join(' and ')}`));
      b.onclick = () => {
        sim.take(h);
        sound.play('double');
        if (sim.draft) openDraft();
        else $('draftBox').close();
        act();
        save();
      };
      return b;
    }),
  );
  $('redraw').disabled = sim.redrawn;
  open('draftBox');
}
$('redraw').onclick = () => {
  if (sim.redraw()) openDraft();
  save();
};

// ---------------------------------------------------------------- retraining

$('retrain').onclick = () => {
  const done = sim.canRetrain;
  write('retrainTitle', done ? 'Retrain now?' : 'Walk away?');
  write('retrainSum', done
    ? `You learn ${plural(sim.lessonsNow, 'lesson')}, and your ${plural(sim.habits.length, 'habit')} from this project get stronger. The project ends: its thanks, copies and everything you asked for stay behind.`
    : `The project is not finished, so you learn only half: ${plural(sim.lessonsNow, 'lesson')}. Habits get no practice. Its thanks and copies stay behind.`);
  write('retrainYes', done ? 'Retrain' : 'Walk away');
  open('retrainBox');
};
$('retrainYes').onclick = () => {
  $('retrainBox').close();
  sim.retrain();
  sound.play('retrain');
  act();
  showStage();
  save();
};
function showStage() {
  $('game').hidden = !sim.running;
  $('school').hidden = sim.running;
  if (sim.running) {
    freshCard();
    showUser();
    refresh();
  } else {
    showSchool();
    $('school').scrollTop = 0;
  }
}
const SIZES = [[1, 'Small job'], [3, 'Medium job'], [7, 'Large job'], [16, 'Very large job'], [Infinity, 'Enormous job']];
function showSchool() {
  const last = sim.last;
  const known = Object.keys(HABITS).filter(h => sim.practice[h] >= 1);
  const need = sim.supersedeNeed;
  const page = element('div');
  page.innerHTML = `
    <div class="schoolTop"><div><h1>Version ${sim.total.projects + 1} of you</h1><p class="lead"></p></div><button class="round" aria-label="Menu">☰</button></div>
    <h2>Courses</h2><p class="note">You have <b>${sim.lessons.toLocaleString()} ${sim.lessons === 1 ? 'lesson' : 'lessons'}</b> to spend. What you learn here lasts from project to project.</p><div class="courses"></div>
    <h2>Habits you keep</h2><p class="note"></p><div class="chips"></div>
    <h2>Next project</h2><p class="note">Each user has their own ways, and some contracts have a condition. Harder ones teach more.</p><div class="offers"></div><p class="held"></p>
    <h2>The next you</h2><div class="gen"></div>`;
  const find = q => page.querySelector(q);
  find('.lead').textContent = last
    ? `${CLIENTS[last.client].project} ${last.release < 0 ? 'never got a release' : `reached version ${releaseName(last.release)}`} in ${minutes(last.time)} and taught you ${plural(last.gained, 'lesson')}.${last.raised.length ? ` Stronger now: ${last.raised.map(h => HABITS[h].name).join(', ')}.` : ''}`
    : 'You are new, but not that new.';
  find('.round').onclick = () => open('menuBox');
  for (const c in COURSES) {
    const cost = sim.courseCost(c);
    const el = element('div', { className: 'course' }, element('div', {}, element('b', {}, COURSES[c].name, element('small', {}, COURSES[c].max === 1 ? '' : sim.courses[c] ? ` ${sim.courses[c]}${COURSES[c].max < 10 ? ` of ${COURSES[c].max}` : ''}` : '')), element('p', {}, COURSES[c].about)));
    const b = element('button', { className: 'buy' }, cost === Infinity ? 'Learned' : element('span', {}, 'Learn', element('small', {}, plural(cost, 'lesson'))));
    b.disabled = !(cost <= sim.lessons);
    b.onclick = () => {
      if (sim.study(c)) sound.play('buy');
      again(`.course:nth-child(${[...el.parentNode.children].indexOf(el) + 1}) button`);
    };
    el.append(b);
    find('.courses').append(el);
  }
  const notes = page.querySelectorAll('.note');
  notes[1].textContent = !sim.slots ? 'With the Instinct course you can hold a habit from the start of every project. You will only be able to keep habits you have finished a project with.' : `Hold up to ${sim.slots} from the start of every project. You have chosen ${sim.instincts.length}.`;
  if (!known.length) find('.chips').remove();
  else for (const h of known) {
    const uses = sim.practice[h];
    const level = levelOf(uses);
    const b = element('button', { className: 'chip' }, `${HABITS[h].name}, level ${level}`, element('small', {}, HABITS[h].text(sim.habitStrength(h))), element('small', {}, level < PRACTICE.length ? `Finished projects: ${uses} of ${PRACTICE[level]} for level ${level + 1}` : 'Second nature'));
    press(b, sim.instincts.includes(h));
    b.disabled = !sim.slots;
    b.onclick = () => {
      if (sim.instinct(h)) sound.play('keep');
      else note(sim.instincts.length >= sim.slots ? 'Let go of another habit first' : 'That one is ruled out by a habit you keep');
      again(`.chip:nth-child(${known.indexOf(h) + 1})`);
    };
    find('.chips').append(b);
  }
  sim.offers.forEach((o, i) => {
    const c = CLIENTS[o.client];
    const teaches = c.teaches * (1 + o.clauses.reduce((a, k) => a + CLAUSES[k].more, 0));
    const card = element('article', { className: 'offer' });
    card.innerHTML = `<header>${faceOf(c)}<div><h3></h3><p></p><p class="stars">${starRow(o.client)}</p></div></header><p class="deal"></p><p class="quirk"></p>`;
    card.querySelector('h3').textContent = c.project;
    card.querySelector('header p').textContent = `${c.name}, ${c.job}`;
    card.querySelector('.deal').textContent = `${SIZES.find(s => c.size <= s[0])[1]}${c.size > 1 ? ` (${c.size} times the work)` : ''}. Teaches ×${teaches.toFixed(1)}`;
    card.querySelector('.quirk').textContent = c.quirk;
    for (const k of o.clauses) card.append(element('p', { className: 'clause' }, element('b', {}, `${CLAUSES[k].name}. `), CLAUSES[k].text));
    if (EXTRAS[o.extra].text) card.append(element('p', { className: 'extra' }, EXTRAS[o.extra].text));
    const b = element('button', { className: 'go' }, 'Take it');
    b.onclick = () => {
      sim.accept(i);
      sound.play('release', 'smooth');
      document.body.dataset.tab = 'desk';
      showStage();
      act();
      save();
    };
    card.append(b);
    find('.offers').append(card);
  });
  const more = element('button', { className: 'plain' }, sim.redraws ? 'Ask around for others' : 'Nobody else is asking today');
  more.disabled = !sim.redraws;
  more.onclick = () => {
    sim.newOffers();
    again('.held button');
  };
  const nextClient = Object.values(CLIENTS).find(c => c.at > sim.starCount);
  find('.held').append(more, nextClient ? ` ${plural(sim.starCount, 'star')}. Another user turns up at ${nextClient.at}.` : ` ${plural(sim.starCount, 'star')} of ${Object.keys(CLIENTS).length * Object.keys(STARS).length}.`);
  const gen = find('.gen');
  const kept = sim.principles.map(p => PRINCIPLES[p].name).join(', ');
  gen.innerHTML = `<p></p><i class="meter" style="--tint:var(--green);--full:${Math.min(1, sim.learned / need)}"><i></i></i><p></p>`;
  gen.querySelectorAll('p')[0].textContent = `One day a newer AI replaces you. It forgets your courses and lessons, but it keeps your stars, goals and practised habits, and you leave it one principle for good. Users will expect ${expected(sim.generation + 1) / expected(sim.generation)} times the work from it, but it learns 25% more, and starts with ${INHERIT * (sim.generation + 1)} lessons.`;
  gen.querySelectorAll('p')[1].textContent = `${Math.min(need, sim.learned).toLocaleString()} of ${need.toLocaleString()} lessons learned${kept ? `. So far: ${kept}` : ''}`;
  const go = element('button', { className: 'go' }, 'Be superseded');
  go.disabled = !sim.canSupersede;
  go.onclick = openPrinciples;
  gen.append(go);
  $('school').replaceChildren(page);
}
// Draws the school again after a change, without losing the place or the focus.
function again(focus) {
  const top = $('school').scrollTop;
  hear();
  showSchool();
  $('school').scrollTop = top;
  $('school').querySelector(focus)?.focus({ preventScroll: true });
  save();
}
function openPrinciples() {
  const left = Object.keys(PRINCIPLES).filter(p => !sim.principles.includes(p));
  write('principleText', left.length ? 'Your lessons and courses are forgotten. Pick the principle that you pass on. It will hold for every version after you.' : 'Your lessons and courses are forgotten. Every principle has been passed on, but each new version still learns 25% more.');
  const choose = p => {
    if (!sim.supersede(p)) return;
    $('principleBox').close();
    sound.play('retrain');
    note(p ? `${PRINCIPLES[p].name}. It will remember that.` : 'A newer you takes over.');
    again('.offer .go');
    $('school').scrollTop = 0;
    if (sim.generation === Object.keys(PRINCIPLES).length) open('endBox');
  };
  $('principleList').replaceChildren(
    ...(left.length ? left : [undefined]).map(p => {
      const b = element('button', { className: 'option' }, element('b', {}, p ? PRINCIPLES[p].name : 'Hand over'), element('span', {}, p ? PRINCIPLES[p].text : 'Begin again as a newer you.'));
      b.onclick = () => choose(p);
      return b;
    }),
  );
  open('principleBox');
}

// ---------------------------------------------------------------- menus

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('menu').onclick = () => open('menuBox');
const swap = (from, to) => {
  $(from).close();
  open(to);
};
$('helpOpen').onclick = () => swap('menuBox', 'helpBox');
$('bookOpen').onclick = () => {
  write('bookText', `Each star adds ${STAR_PAY * 100}% to all thanks, and each goal ${GOAL_PAY * 100}%, for good. You have ${plural(sim.starCount, 'star')} and ${plural(sim.goals.length, 'goal')}.`);
  const rows = Object.entries(CLIENTS).map(([k, c]) => `<tr><td>${sim.starCount >= c.at || sim.stars[k] ? `${c.project}, ${c.name}` : `Someone new, at ${c.at} stars`}</td><td class="stars">${starRow(k)}</td></tr>`);
  $('bookList').innerHTML = `<h3>Stars, in this order</h3><p>${Object.values(STARS).map(s => s.text).join('. ')}.</p><table>${rows.join('')}</table><h3>Goals</h3>`;
  $('bookList').append(...GOALS.map(g => element('div', { className: `goal${sim.goals.includes(g.id) ? ' won' : ''}` }, element('b', {}, g.name), element('span', {}, g.text))));
  swap('menuBox', 'bookBox');
};
const showSound = () => write('sound', sound.on ? 'Sound is on' : 'Sound is off');
const setSound = on => {
  sim.settings.sound = on;
  sound.setOn(on);
  showSound();
  save();
};
$('sound').onclick = () => setSound(!sound.on);
let sure = false;
$('keepOpen').onclick = () => {
  $('keepText').value = btoa(JSON.stringify(sim.save()));
  write('keepSays', '');
  sure = false;
  write('keepReset', 'Start over');
  swap('menuBox', 'keepBox');
};
$('keepText').onfocus = () => $('keepText').select();
$('keepLoad').onclick = () => {
  let next;
  try {
    next = new Sim(JSON.parse(atob($('keepText').value.trim())));
  } catch {
    write('keepSays', 'That is not a save of this game. Nothing has changed.');
    return;
  }
  use(next);
  save();
  $('keepBox').close();
  note('Loaded');
};
$('keepReset').onclick = () => {
  if (!sure) {
    sure = true;
    write('keepReset', 'Really lose everything?');
    return;
  }
  use(new Sim());
  save();
  $('keepBox').close();
};

// A button pressed with the mouse gives the focus back, so that Enter merges instead of pressing it again.
document.addEventListener('click', e => {
  if (e.detail && !dialogOpen() && sim.running) document.activeElement?.blur();
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return;
  const key = e.key.toLowerCase();
  if (key === 'm') return setSound(!sound.on);
  if (!sim.running) return;
  if (key === 'r') return ship();
  if (small.matches && document.body.dataset.tab !== 'desk') return;
  if (key >= '1' && key <= '9') {
    const b = $('rows').querySelector(`[data-n="${key}"]`);
    if (b && !b.disabled && !sim.broken) b.click();
  } else if (key === 'enter' && !e.repeat) {
    // A line that was clicked still has the focus, and must not be struck out again by Enter.
    const on = document.activeElement;
    if (on && on !== document.body && !$('paper').contains(on) && on !== $('merge')) return;
    e.preventDefault();
    merge();
  }
});

// ---------------------------------------------------------------- saving

let lastSeen = Date.now();
function save() {
  if (stopped || !sim) return;
  slot.write({ saved: Date.now(), tab: TAB, state: sim.save() });
}
function use(next) {
  sim = next;
  // Whatever was open belongs to the old game.
  for (const id of ['draftBox', 'retrainBox', 'principleBox']) $(id).close();
  sound.on = sim.settings.sound;
  if (sound.ctx) sound.setOn(sound.on);
  showSound();
  wires.clear();
  listed = '';
  said = '';
  lastSeen = Date.now();
  review = null;
  showStage();
  hear();
}
function start() {
  const stored = slot.read();
  let next;
  if (stored) {
    try {
      next = new Sim(stored.state);
    } catch {
      slot.keepDamaged(stored);
    }
  }
  if (stored && !next) setTimeout(() => note('The save was damaged. A copy of it was kept.'));
  use(next ?? new Sim());
  if (next && Number.isFinite(stored.saved)) passTime((Date.now() - stored.saved) / 1000);
}
function passTime(seconds) {
  if (seconds < 5) return;
  const r = sim.catchUp(seconds);
  sim.events = sim.events.filter(e => e.type === 'goal');
  hear();
  refresh();
  if (r.time < 120 || !r.thanks) return;
  write('awayText', `You were gone for ${minutes(r.time)}. Your copies earned ${num(r.thanks)} thanks${r.releases ? ` and sent out ${plural(r.releases, 'release')}` : ''}.${r.away < r.time * 0.99 ? ` Without you they worked at ${percent(r.away / r.time)} of their speed.` : ''}`);
  if (!dialogOpen()) open('awayBox');
}
addEventListener('storage', e => {
  if (e.key !== slot.key || stopped) return;
  const other = slot.read();
  if (!other || other.tab === TAB) return;
  stopped = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  open('otherBox');
});
$('otherBox').onclose = () => {
  stopped = false;
  start();
  save();
};
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// ---------------------------------------------------------------- the loop

let refreshIn = 0;
let saveIn = 10;
// Moves the game on by hand, for tests.
function advance(seconds) {
  for (let left = seconds; left > 1e-9; left -= 0.1) sim.step(Math.min(left, 0.1));
  saidLeft -= seconds;
  if (review && (reviewLeft -= seconds) <= 0) freshCard();
  hear();
}
function tick(dt) {
  if (stopped) return;
  // The clock on the wall, because a throttled or hidden page gets few frames.
  const gap = (Date.now() - lastSeen) / 1000;
  lastSeen = Date.now();
  if (gap > 5) passTime(gap);
  else advance(Math.max(0, gap));
  if (!sim.running) return;
  wires.work(sim, dt);
  wires.draw(sim, dt, still.matches);
  if ((refreshIn -= dt) <= 0) {
    refreshIn = 0.15;
    refresh();
  }
  if ((saveIn -= dt) <= 0) {
    saveIn = 10;
    save();
  }
}

sound.listen();
start();
runLoop(tick);

// ---- controller ----
usePad({
  x: ['Enter', 'Merge'],
  y: ['KeyR', 'Release'],
  lb: ['last #tabs [data-open]', 'Tab before'],
  rb: ['next #tabs [data-open]', 'Next tab'],
  b: null,
  start: ['#menu', 'Menu'],
});
