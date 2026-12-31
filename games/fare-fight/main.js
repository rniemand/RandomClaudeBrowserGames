// The page of Fare Fight: fingers and keys, the depot, the shop, saving, and the loop.

const SLOTS = [1, 2, 3].map(n => new SaveSlot(`fare-fight-${n}`)), settingsSlot = new SaveSlot('fare-fight');
const kept = settingsSlot.read() ?? {}, settings = { sound: kept.sound !== false, numbers: kept.numbers !== false };
const sound = new Sound();
sound.on = settings.sound;
sound.listen();

let world = null, marks = null, slot = null, profile = new Profile(), run = new Run(), stopped = false;
// `out` is true from leaving on a trip until the depot is shown again. `later` counts down to `then`.
let out = false, later = 0, then = null;
const RARE = ['', 'Handy', 'Useful', 'Splendid', 'Legendary'];
const playing = () => out && !stopped && !dialogOpen() && (run.phase === 'fight' || run.phase === 'bell');
const pic = id => {
  const i = ICONS.ids.indexOf(id), el = element('span', { className: 'pic' });
  el.setAttribute('aria-hidden', 'true');
  el.style.backgroundPosition = `${i % ICONS.across / (ICONS.across - 1) * 100}% ${Math.floor(i / ICONS.across) / (ICONS.down - 1) * 100}%`;
  return el;
};
const show = id => { if (!$(id).open) $(id).showModal(); const s = $(id).querySelector('.scroll'); if (s) s.scrollTop = 0; };
const shut = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };

// ---- saving ----
const save = () => { if (slot && !stopped) slot.write(profile.save()); };
const saveSettings = () => settingsSlot.write(settings);
addEventListener('storage', e => {
  if (!slot || stopped || e.key !== slot.key) return;
  stopped = true;
  shut();
  $('elsewhere').showModal();
});
$('reload').onclick = () => location.reload();
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pause(); } });
// Escape must not skip a choice.
for (const id of ['start', 'garage', 'level', 'parcel', 'shop', 'end', 'elsewhere']) $(id).addEventListener('cancel', e => e.preventDefault());

// ---- words ----
const TIPS = {
  mitten: 'Lone Mittens! They run after you, in a bunch.', lunchbox: 'Snapping Lunchboxes! Slow, but they take a lot.', shoe: 'Runaway Trainers! When one shivers, step aside.',
  umbrella: 'Grumpy Umbrellas! They spit rain. The bus gives cover.', clock: 'Alarm Clocks! Get them before they go off at the bus.', book: 'Overdue Books! They fly over everything.', backpack: 'Stuffed Backpacks! Full of mittens.',
};
const mods = list => {
  const p = element('div', { className: 'mods' });
  for (const [id, n] of Object.entries(list)) if (!['honk', 'near', 'hop', 'bubble'].includes(id)) p.append(element('span', { className: n > 0 ? 'up' : 'no', textContent: `${n > 0 ? '+' : '−'}${Math.abs(n)}${STATS[id].pc ? '%' : ''} ${STATS[id].name}` }), ' ');
  return p;
};
const tidy = n => (n >= 20 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));
function facts(w) {
  const k = WEAPONS[w.id], f = run.figures(w), list = [`${tidy(f.damage)} damage${f.n > 1 ? ` × ${f.n}` : ''}`, k.act === 'orbit' ? 'all the time' : `every ${tidy(f.wait)} s`];
  if (k.act !== 'drop') list.push(`${tidy(f.range)} m`);
  if (f.hops) list.push(`${f.hops} bounces`);
  if (k.pierce && k.pierce !== 99) list.push(`goes through ${f.pierce}`);
  return list.join(', ');
}
const familyName = id => STATS[WEAPONS[id].family].name;

let toastFor = 0;
const waiting = [];
function toast(title, text = '', seconds = 2.6) {
  if (toastFor > 0.4) { if (waiting.length < 3) waiting.push([title, text, seconds]); toastFor = Math.min(toastFor, 1.6); return; }
  $('toast').replaceChildren(...(title ? [element('b', { textContent: title })] : []), text);
  $('toast').classList.add('on');
  toastFor = seconds;
}
const quiet = () => { waiting.length = 0; toastFor = 0; $('toast').classList.remove('on'); };

// ---- what happens on the way ----
const SAME = ['bang', 'dodge', 'down', 'up', 'child', 'fetch', 'board', 'level', 'fuse', 'alarm', 'honk', 'trick', 'slam', 'note', 'spit', 'bell', 'start', 'splat', 'over', 'boss'];
function happen(e) {
  world.happen(e, run);
  marks.happen(e);
  const novice = profile.totals.runs < 3 && profile.totals.kids < 5;
  if (SAME.includes(e.type)) sound.play(e.type);
  if (e.type === 'go') sound.play('throw', e.id);
  if (e.type === 'hit') sound.play(e.crit ? 'crit' : 'hit');
  if (e.type === 'beat') sound.play('beat');
  if (e.type === 'slip') sound.play('splat');
  if (e.type === 'bubble') sound.play('dodge');
  if (e.type === 'take') sound.play(e.kind === 'ticket' ? 'ticket' : 'take');
  if (e.type === 'ouch') { sound.play('ouch'); $('hurt').classList.add('on'); setTimeout(() => $('hurt').classList.remove('on'), 90); }
  if (e.type === 'start') {
    toast(`Stop ${e.stop}`, e.stop === 1 ? 'Keep them off the bus!' : isBoss(e.stop) ? 'Somebody big is coming.' : '', 2);
    if (e.stop === 1 && novice) toast('', matchMedia('(pointer: coarse)').matches ? 'Slide a thumb anywhere to run. Weapons work by themselves.' : 'Run with WASD or the arrow keys. Weapons work by themselves.', 4);
  }
  if (e.type === 'fresh' && TIPS[e.kind]) toast('', TIPS[e.kind], 3.4);
  if (e.type === 'child' && novice) toast('A child is waiting!', 'Walk up to it, then lead it back to the bus.', 3.4);
  if (e.type === 'wallet') toast('A lost wallet!', 'Catch it before it is gone.', 2.6);
  if (e.type === 'boss') toast(FOES[e.kind].name, 'wants the whole back row', 2.8);
  if (e.type === 'down') toast('', 'Phew. Sit down for a moment.', 1.8);
  if (e.type === 'level') marks.numbers.push({ text: 'Level up!', color: '#a5e4ff', size: 22, x: run.me.x, y: 2.2, z: run.me.z, t: -0.4 });
  if (e.type === 'tow') { sound.play('honk'); toast('Breakdown cover!', 'The bus is going again.', 2.4); }
  if (e.type === 'bell') { release(); toast('All clear!', '', 1.7); }
  if (e.type === 'over') {
    // Kept at once, so that closing the page now loses nothing.
    release();
    const done = profile.finish();
    save();
    toast('The bus has broken down', '', 2);
    later = 2.2;
    then = () => showEnd(done, `As far as stop ${run.stop}`, run.stop > STOPS ? 'Quite some overtime. The breakdown truck is on its way.' : 'The breakdown truck is on its way. Spend your stars in the workshop, and you will get further next time.');
  }
}
let shopNews = '';
function afterStop() {
  const news = profile.bank();
  save();
  shopNews = news.map(badgeNews).join(' ');
  if (news.length) sound.play('badge');
  between();
}
const badgeNews = b => { const d = Object.values(DRIVERS).find(o => o.badge === b.id); return `Badge won: ${b.name}, ${plural(b.stars, 'star')}.${d ? ` ${d.name} can drive now!` : ''}`; };

// ---- between stops ----
function between() {
  quiet();
  if (run.phase === 'won') showWon();
  else if (run.phase === 'level') openLevel();
  else if (run.phase === 'parcel') openParcel();
  else openShop();
}
let opened = 0;
// So that a thumb that was still running does not choose by accident.
const tooSoon = () => performance.now() - opened < 350;
function openLevel() {
  write('levelTitle', `Level ${run.level - run.picks + 1}!`);
  write('levelText', run.picks > 1 ? `Choose one. ${run.picks - 1} more after this.` : 'Choose one.');
  $('choices').replaceChildren(...run.choice.map((c, i) => {
    const s = STATS[c.stat], now = Math.round(run.s[c.stat] * 10) / 10, b = element('button', { className: `r${c.rare}` }, element('b', { textContent: `+${UPGRADES[c.stat][c.rare - 1]}${s.pc ? '%' : ''} ${s.name}` }), element('span', { className: 'tag', textContent: RARE[c.rare] }), element('small', { textContent: `${s.text}. Now ${now}${s.pc ? '%' : ''}` }));
    b.onclick = () => { if (tooSoon() || !run.choose(i)) return; sound.play('buy'); save(); $('level').close(); between(); };
    return b;
  }));
  rollText('levelRoll');
  opened = performance.now();
  show('level');
}
const rollText = id => { const n = run.rerollCost; $(id).replaceChildren(id === 'reroll' ? 'New things: ' : 'Other choices: ', n ? element('b', { className: 'ticket', textContent: n }) : 'free'); $(id).disabled = n > run.tickets; };
$('levelRoll').onclick = () => { if (run.reroll()) { sound.play('roll'); save(); openLevel(); } };
function openParcel() {
  const it = ITEMS[run.gift], box = $('gift');
  box.className = `r${it.rare}`;
  box.replaceChildren(pic(run.gift), element('div', {}, element('h3', { textContent: it.name, style: 'margin:0 0 4px' }), element('span', { className: 'tag', textContent: RARE[it.rare] }), mods(it.mods), it.text ?? ''));
  $('swap').replaceChildren('Swap it for ', element('b', { className: 'ticket', textContent: run.giftWorth() }));
  opened = performance.now();
  show('parcel');
}
for (const id of ['keep', 'swap']) $(id).onclick = () => { if (tooSoon()) return; run.unwrap(id === 'keep'); sound.play('take'); save(); $('parcel').close(); between(); };

let chosen = -1, thing = '';
function openShop() {
  chosen = -1;
  thing = '';
  const pay = run.paid ? `You were paid ${plural(run.paid, 'ticket')}. ` : '';
  write('shopText', shopNews || `${pay}${isBoss(run.stop) ? 'A boss comes next.' : run.stop === 2 ? 'Two weapons are better than one.' : `${plural(run.aboard, 'child', 'children')} aboard.`}`);
  shopNews = '';
  showShop();
  show('shop');
}
function showShop() {
  write('shopTitle', 'Corner shop');
  write('shopTickets', run.tickets.toLocaleString('en'));
  write('next', `Drive to stop ${run.stop}`);
  $('offers').replaceChildren(...run.offers.map(offerCard));
  rollText('reroll');
  if (run.offers.every(o => o?.lock)) $('reroll').disabled = true;
  const health = Math.round(run.hull / run.busMax * 100);
  $('mend').replaceChildren(health < 100 ? `Bus ${health}%. Mend a quarter: ` : 'The bus is as good as new', ...(health < 100 ? [element('b', { className: 'ticket', textContent: run.mendCost })] : []));
  $('mend').disabled = run.hull >= run.busMax || run.tickets < run.mendCost;
  write('slotText', `${run.weapons.length} of ${run.slots}`);
  $('weapons').replaceChildren(...run.weapons.map((w, i) => {
    const b = element('button', { className: `r${w.tier}${run.partner(i) >= 0 ? ' twin' : ''}`, title: WEAPONS[w.id].name }, pic(w.id), element('span', { className: 'tag tier', textContent: w.tier }));
    b.setAttribute('aria-label', `${WEAPONS[w.id].name}, tier ${w.tier}`);
    b.setAttribute('aria-pressed', i === chosen);
    b.onclick = () => { chosen = chosen === i ? -1 : i; sound.play('tap'); showShop(); };
    return b;
  }), ...Array.from({ length: run.slots - run.weapons.length }, () => element('i')));
  showChosen();
  const sets = FAMILIES.map(f => [f, run.kindsOf(f)]).filter(([, n]) => n > 1);
  $('sets').replaceChildren(...sets.flatMap(([f, n]) => [element('b', { textContent: `${STATS[f].name} ×${n}: ` }), mods(SETS[f][n - 2])]), ...(sets.length ? [] : ['Two different weapons of one family bring a bonus.']));
  for (const m of $('sets').querySelectorAll('.mods')) m.style.display = 'inline';
  $('things').replaceChildren(...Object.entries(run.items).map(([id, n]) => {
    const b = element('button', { className: `r${ITEMS[id].rare}`, title: ITEMS[id].name }, pic(id), ...(n > 1 ? [element('b', { textContent: n })] : []));
    b.setAttribute('aria-label', ITEMS[id].name);
    b.onclick = () => { thing = thing === id ? '' : id; showShop(); };
    return b;
  }), ...(Object.keys(run.items).length ? [] : ['Nothing yet.']));
  $('thing').hidden = !thing;
  if (thing) $('thing').replaceChildren(element('b', { textContent: ITEMS[thing].name }), mods(ITEMS[thing].mods), ITEMS[thing].text ?? '');
  $('stats').replaceChildren(...SHOWN.map(id => { const n = Math.round(run.s[id] * 10) / 10; return element('div', { title: STATS[id].text }, element('dt', { textContent: STATS[id].name }), element('dd', { className: n > (BASE[id] ?? 0) ? 'up' : n < (BASE[id] ?? 0) ? 'no' : '', textContent: `${n}${STATS[id].pc ? '%' : ''}` })); }));
}
function offerCard(o, i) {
  if (!o) return element('div', { className: 'offer sold', textContent: 'Sold' });
  const gun = o.type === 'weapon', k = gun ? WEAPONS[o.id] : ITEMS[o.id], rare = gun ? o.tier : k.rare, no = run.refuse(i);
  const what = element('div', { className: 'what' });
  if (gun) {
    const twin = run.weapons.some(w => w.id === o.id && w.tier === o.tier) && o.tier < TIERS, kin = run.weapons.some(w => w.id !== o.id && WEAPONS[w.id].family === k.family);
    what.append(`${k.text}. ${facts(o)}. `);
    if (twin) what.append(element('span', { className: 'good', textContent: 'You have its twin.' }));
    else if (kin) what.append(element('span', { className: 'good', textContent: `Goes with your ${familyName(o.id).toLowerCase()}.` }));
  } else what.append(mods(k.mods), k.text ?? '');
  const buy = element('button', { className: `buy${no ? ' poor' : ' main'}` }, element('span', { className: 'ticket', textContent: o.price })), lock = element('button', { className: 'lock', innerHTML: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M6 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="3.500" y="9" width="13" height="9" rx="2" fill="currentColor"/></svg>' });
  buy.setAttribute('aria-label', `Buy ${k.name} for ${o.price}`);
  buy.onclick = () => {
    if (run.buy(i)) { sound.play('buy'); chosen = -1; save(); showShop(); return; }
    sound.play('no');
    write('shopText', no === 'full' ? 'Your hands are full. Combine or sell a weapon first.' : 'Not enough tickets for that.');
  };
  lock.setAttribute('aria-label', `Keep ${k.name} for later`);
  lock.setAttribute('aria-pressed', o.lock);
  lock.title = 'Keep it for the next shop';
  lock.onclick = () => { run.lock(i); sound.play('tap'); save(); showShop(); };
  return element('div', { className: `offer r${rare}` }, element('div', { className: 'top' }, pic(o.id), element('div', {}, element('h4', { textContent: k.name }), element('span', { className: 'tag', textContent: gun ? `Tier ${o.tier}` : RARE[rare] }), ...(gun ? [element('small', { textContent: ` ${familyName(o.id)}` })] : []))), what, element('div', { className: 'do' }, buy, lock));
}
function showChosen() {
  const w = run.weapons[chosen], box = $('chosen');
  box.hidden = !w;
  if (!w) return;
  const k = WEAPONS[w.id], both = element('button', { className: 'main', textContent: `Combine into tier ${w.tier + 1}` }), sell = element('button', {}, 'Sell for ', element('b', { className: 'ticket', textContent: run.worth(chosen) }));
  both.onclick = () => { if (run.combine(chosen)) { sound.play('combine'); chosen = Math.min(chosen, run.weapons.length - 1); save(); showShop(); } };
  sell.onclick = () => { if (run.sell(chosen)) { sound.play('ticket'); chosen = -1; save(); showShop(); } };
  sell.disabled = run.weapons.length < 2;
  box.replaceChildren(element('b', { textContent: `${k.name}, tier ${w.tier}` }), ` (${familyName(w.id).toLowerCase()}). ${k.text}. ${facts(w)}. ${w.dealt ? `Did ${Math.round(w.dealt).toLocaleString('en')} at the last stop.` : ''}`, element('div', { className: 'row' }, ...(run.partner(chosen) >= 0 ? [both] : []), sell));
}
$('reroll').onclick = () => { if (run.reroll()) { sound.play('roll'); save(); showShop(); } };
$('mend').onclick = () => { if (run.mend()) { sound.play('take'); save(); showShop(); } };
$('next').onclick = depart;
function depart() {
  if (!profile.depart()) return;
  save();
  shut();
  quiet();
  release();
  out = true;
  world.clear();
  world.at.set(run.me.x, 0, run.me.z);
}
$('shopLeave').onclick = () => { save(); showGarage(); };
$('shopMenu').onclick = () => openMenu();

// ---- the end of a trip ----
function endList() {
  const m = Math.floor(run.sums.time / 60), s = String(Math.floor(run.sums.time % 60)).padStart(2, '0');
  $('endList').replaceChildren(...[['Stops cleared', run.stop - 1], ['Children fetched', run.sums.kids], ['Things sorted', run.sums.foes.toLocaleString('en')], ['Time at stops', `${m}:${s}`]].map(([a, b]) => element('li', {}, a, element('b', { textContent: b }))));
}
let endBack = null, endOther = null;
function showEnd({ stars, news }, title, text) {
  shut();
  write('endTitle', title);
  write('endText', text);
  endList();
  write('endStars', `+${plural(stars, 'star')}`);
  $('endNews').replaceChildren(...news.map(b => { const d = Object.entries(DRIVERS).find(([, o]) => o.badge === b.id); return element('div', {}, ...(d ? [pic(d[0])] : []), element('span', { textContent: badgeNews(b) })); }));
  write('again', 'To the depot');
  write('endMore', 'Again at once');
  endBack = showGarage;
  endOther = () => { const { driver, weapon, route } = profile.last; begin({ driver, weapon, route }); };
  if (news.length) sound.play('badge');
  show('end');
}
function showWon() {
  shut();
  sound.play('won');
  write('endTitle', 'You reached the school!');
  write('endText', `${run.aboard} children, one bus, and nobody late. ${run.route + 1 < ROUTES.length ? `The ${ROUTES[run.route + 1].name} route is open now.` : 'That was the hardest route there is.'} You can finish here, or do some overtime for more stars. In overtime it only gets harder.`);
  endList();
  write('endStars', `+${plural(profile.starsFor(run), 'star')}`);
  $('endNews').replaceChildren(...(shopNews ? [element('div', { textContent: shopNews })] : []));
  shopNews = '';
  write('again', 'Finish');
  write('endMore', 'Overtime');
  endBack = () => { profile.finish(); save(); showGarage(); };
  endOther = () => { run.goOn(); save(); $('end').close(); between(); };
  show('end');
}
$('again').onclick = () => endBack();
$('endMore').onclick = () => endOther();

// ---- the depot ----
let tab = 'Crew', pick = profile.last;
function showGarage() {
  shut();
  quiet();
  out = false;
  later = 0;
  release();
  pick = { ...profile.last };
  tab = 'Crew';
  $('sure').hidden = true;
  drawGarage();
  show('garage');
}
// What stands behind the depot while nobody drives.
function park() {
  run = new Run(pick);
  run.me.x = 2.6;
  run.me.z = 3.1;
}
function drawGarage() {
  if (!profile.run) park();
  else run = profile.run;
  write('stars', profile.stars.toLocaleString('en'));
  $('goOn').hidden = !profile.run;
  if (profile.run) write('goOn', `Go on: stop ${profile.run.stop}`);
  $('drive').classList.toggle('main', !profile.run);
  write('drive', profile.run ? 'New trip' : 'Drive');
  for (const t of ['Crew', 'Workshop', 'Badges']) { $(`tab${t}`).setAttribute('aria-selected', t === tab); $(t.toLowerCase()).hidden = t !== tab; }
  $('tabWorkshop').classList.toggle('new', Object.keys(DEPOT).some(id => profile.price(id) <= profile.stars));
  write('badgeCount', `${profile.badges.length}/${BADGES.length}`);
  $('drivers').replaceChildren(...Object.entries(DRIVERS).map(([id, d]) => {
    const has = profile.has(id), b = element('button', { className: has ? '' : 'shut' }, pic(id), has ? d.name : '?');
    b.setAttribute('aria-pressed', pick.driver === id);
    b.setAttribute('aria-label', has ? d.name : `Not here yet: ${BADGES.find(o => o.id === d.badge).text}`);
    b.onclick = () => { sound.play('tap'); if (!has) { showLocked(d); return; } pick.driver = id; if (!d.guns.includes(pick.weapon)) [pick.weapon] = d.guns; drawGarage(); };
    return b;
  }));
  const d = DRIVERS[pick.driver], won = profile.won[pick.driver] ?? 0;
  $('who').replaceChildren(element('h3', { textContent: d.name, style: 'margin:0' }), element('p', { textContent: `${d.text}${won ? ` Has finished ${won > 1 ? `the ${ROUTES[won - 1].name}` : 'a route'}.` : ''}` }), mods(d.mods));
  $('guns').replaceChildren(...d.guns.map(id => {
    const b = element('button', {}, pic(id), element('span', {}, WEAPONS[id].name, element('small', { textContent: familyName(id) })));
    b.setAttribute('aria-pressed', pick.weapon === id);
    b.onclick = () => { sound.play('tap'); pick.weapon = id; drawGarage(); };
    return b;
  }));
  $('routes').replaceChildren(...ROUTES.map((r, i) => {
    const b = element('button', { disabled: i > profile.open }, `${i < profile.open ? '✓ ' : ''}${r.name}`, element('small', { textContent: i > profile.open ? `Finish the ${ROUTES[i - 1].name} first` : r.text }));
    b.setAttribute('aria-pressed', pick.route === i);
    b.onclick = () => { sound.play('tap'); pick.route = i; drawGarage(); };
    return b;
  }));
  $('depot').replaceChildren(...Object.entries(DEPOT).map(([id, u]) => {
    const cost = profile.price(id), n = profile.depot[id] ?? 0, b = element('button', { disabled: cost > profile.stars }, element('b', { textContent: `${u.name}${n ? ` ${n}/${u.most}` : ''}` }), element('span', { className: cost === Infinity ? '' : 'star', textContent: cost === Infinity ? 'Done' : cost }), element('small', {}, ...(u.text ? [u.text] : [mods(u.mods)])));
    b.onclick = () => { if (profile.buy(id)) { sound.play('combine'); save(); drawGarage(); } };
    return b;
  }));
  $('badgeList').replaceChildren(...BADGES.map(b => {
    const got = profile.badges.includes(b.id), [n, need] = b.of(profile), driver = Object.values(DRIVERS).find(o => o.badge === b.id);
    return element('li', { className: got ? 'got' : '' }, element('b', { textContent: `${got ? '✓ ' : ''}${b.name}` }), element('small', { textContent: `${b.text}${got ? '' : `: ${Math.min(Math.floor(n), need).toLocaleString('en')} of ${need.toLocaleString('en')}`}. ${plural(b.stars, 'star')}${driver ? `, and ${got ? driver.name : 'a new driver'}` : ''}` }));
  }));
}
function showLocked(d) {
  const b = BADGES.find(o => o.id === d.badge), [n, need] = b.of(profile);
  $('who').replaceChildren(element('h3', { textContent: 'Not here yet', style: 'margin:0' }), element('p', { textContent: `To meet this driver: ${b.text.toLowerCase()} (${Math.min(Math.floor(n), need)} of ${need}).` }));
}
for (const t of ['Crew', 'Workshop', 'Badges']) $(`tab${t}`).onclick = () => { tab = t; sound.play('tap'); drawGarage(); };
function begin(what) {
  run = profile.begin(what);
  depart();
}
$('drive').onclick = () => { if (profile.run) { tab = 'Crew'; drawGarage(); $('sure').hidden = false; document.querySelector('#garage .scroll').scrollTop = 0; } else begin(pick); };
$('yes').onclick = () => { const what = { ...pick }; profile.finish(); begin(what); };
$('no').onclick = () => { $('sure').hidden = true; };
$('goOn').onclick = () => {
  run = profile.run;
  out = true;
  world.clear();
  if (run.phase === 'ready') depart();
  else { $('garage').close(); between(); }
};
$('toStart').onclick = showStart;
$('help').onclick = () => openMenu();

// ---- the start ----
function showStart() {
  save();
  shut();
  slot = null;
  out = false;
  profile = new Profile();
  pick = { ...profile.last };
  park();
  $('slots').replaceChildren(...SLOTS.map((s, i) => {
    const d = s.read(), b = element('button', {}, `Player ${i + 1}`);
    if (d) { const p = new Profile(d); b.append(element('small', { textContent: p.run ? `At stop ${p.run.stop}` : p.totals.far ? `Best: stop ${p.totals.far}` : 'Just started' }), element('small', { textContent: `${plural(p.badges.length, 'badge')}` })); } else b.append(element('small', { textContent: 'New' }));
    b.onclick = () => openSlot(s);
    return b;
  }));
  show('start');
}
function openSlot(s) {
  slot = s;
  profile = new Profile(slot.read() ?? {});
  save();
  // A new player drives off at once.
  if (!profile.totals.runs) { shut(); pick = { ...profile.last }; begin(pick); } else showGarage();
}

// ---- the menu ----
function pause() {
  if (!playing()) return;
  release();
  openMenu();
}
function openMenu() {
  const trip = out && run === profile.run;
  write('menuTitle', playingPhase() && out ? 'Paused' : 'Sound and help');
  write('closeMenu', playingPhase() && out ? 'Play on' : 'Back');
  $('leave').hidden = $('quit').hidden = !trip;
  $('wipeBox').hidden = out;
  $('quitSure').hidden = $('wipeSure').hidden = true;
  showMenu();
  show('menu');
}
const playingPhase = () => run.phase === 'fight' || run.phase === 'bell';
function showMenu() {
  write('sound', `Sound: ${settings.sound ? 'on' : 'off'}`);
  write('numbers', `Numbers: ${settings.numbers ? 'on' : 'off'}`);
  write('gentle', `Difficulty: ${profile.gentle ? 'gentle' : 'usual'}`);
  write('gentleText', profile.gentle ? 'Gentle: knocks are much smaller, and lost property gives up sooner.' : 'Gentle makes knocks much smaller. You can change it at any time.');
}
$('closeMenu').onclick = () => $('menu').close();
$('menuButton').onclick = pause;
$('sound').onclick = () => { settings.sound = !settings.sound; sound.setOn(settings.sound); saveSettings(); showMenu(); };
$('numbers').onclick = () => { settings.numbers = marks.show = !settings.numbers; saveSettings(); showMenu(); };
$('gentle').onclick = () => { profile.gentle = !profile.gentle; if (profile.run) profile.run.gentle = profile.gentle; if (profile.before) profile.before.gentle = profile.gentle; save(); showMenu(); };
$('leave').onclick = () => {
  // A stop under way starts again from the shop before it.
  const data = profile.save();
  slot.write(data);
  profile = new Profile(data);
  showGarage();
};
$('quit').onclick = () => { $('quitSure').hidden = false; $('quitSure').scrollIntoView({ block: 'nearest' }); };
$('quitNo').onclick = () => { $('quitSure').hidden = true; };
$('quitYes').onclick = () => { const { stop } = run, done = profile.finish(); save(); showEnd(done, `Home from stop ${stop}`, 'A good moment to stop.'); };
$('wipe').onclick = () => { $('wipeSure').hidden = false; $('wipeSure').scrollIntoView({ block: 'nearest' }); };
$('wipeNo').onclick = () => { $('wipeSure').hidden = true; };
$('wipeYes').onclick = () => { slot.write(new Profile().save()); profile = new Profile(); showStart(); };
const goFull = document.documentElement.requestFullscreen ?? document.documentElement.webkitRequestFullscreen;
$('full').hidden = !goFull || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) || matchMedia('(display-mode: standalone)').matches;
$('full').onclick = () => {
  if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else goFull.call(document.documentElement);
};
$('foes').replaceChildren(...Object.entries({
  sock: 'Goes for the bus, and there are always more.', mitten: 'Quick. Runs after you.', lunchbox: 'Slow and tough. Goes for the bus.', shoe: 'Shivers, then dashes at you.', umbrella: 'Keeps its distance and spits rain. Hide behind the bus.',
  clock: 'Goes off three seconds after it gets to the bus.', book: 'Flies. Glue and banana skins do nothing to it.', backpack: 'Full of mittens.', wallet: 'Runs away with a lot of tickets.',
}).map(([id, text]) => element('div', {}, pic(id), element('span', {}, element('b', { textContent: FOES[id].name }), element('br'), text))));

// ---- fingers and mouse ----
const pad = $('pad');
let finger = null, from = [0, 0], stick = [0, 0];
const REACH = 52;
const showStick = () => {
  $('stick').classList.toggle('on', finger !== null);
  $('stick').style.left = `${from[0]}px`;
  $('stick').style.top = `${from[1]}px`;
  $('stick').firstElementChild.style.transform = `translate(${stick[0] * REACH}px, ${stick[1] * REACH}px)`;
};
pad.addEventListener('pointerdown', e => {
  if (finger !== null || !playing() || e.button > 0) return;
  e.preventDefault();
  finger = e.pointerId;
  try { pad.setPointerCapture(finger); } catch { /* The finger is gone already. */ }
  from = [e.clientX, e.clientY];
  stick = [0, 0];
  showStick();
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  let dx = e.clientX - from[0], dy = e.clientY - from[1];
  const d = Math.hypot(dx, dy);
  // The ring follows a thumb that goes too far, so that turning back answers at once.
  if (d > REACH) { from[0] += dx * (1 - REACH / d); from[1] += dy * (1 - REACH / d); dx *= REACH / d; dy *= REACH / d; }
  stick = d < 7 ? [0, 0] : [dx / REACH, dy / REACH];
  showStick();
});
const lift = e => { if (e.pointerId === finger) { finger = null; stick = [0, 0]; showStick(); } };
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, lift);
pad.addEventListener('contextmenu', e => e.preventDefault());

// ---- keys ----
const held = new Set();
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !playing()) return;
  held.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(); }
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());
function release() {
  held.clear();
  finger = null;
  stick = [0, 0];
  showStick();
}
function steer() {
  const on = (...codes) => (codes.some(c => held.has(c)) ? 1 : 0);
  run.input.x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + stick[0];
  run.input.z = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp') + stick[1];
}

// ---- what is shown over the street ----
const shown = {};
const changed = (key, value) => shown[key] !== value && ((shown[key] = value), true);
const fill = (id, part, low) => {
  if (changed(id, Math.round(clamp(part, 0, 1) * 200))) $(id).firstElementChild.style.transform = `scaleX(${shown[id] / 200})`;
  if (changed(`${id}Low`, low)) $(id).classList.toggle('low', low);
};
function hud() {
  if (changed('away', !out || !playingPhase() && run.phase !== 'over')) document.body.classList.toggle('away', shown.away);
  if (shown.away) return;
  const { me } = run, hull = Math.max(0, Math.ceil(run.hull)), boss = run.foes.filter(f => f.boss);
  fill('busBar', run.hull / run.busMax, run.hull < run.busMax * 0.3);
  if (changed('busText', `Bus ${hull}/${run.busMax}${run.bubbles > 0 ? ` +${run.bubbles}` : ''}`)) { $('busBar').lastElementChild.textContent = shown.busText; $('busBar').setAttribute('aria-label', shown.busText); }
  fill('meBar', me.down > 0 ? 0 : me.energy / run.maxEnergy, me.energy < run.maxEnergy * 0.3);
  if (changed('meText', me.down > 0 ? 'Sitting down' : `You ${Math.ceil(me.energy)}/${run.maxEnergy}`)) { $('meBar').lastElementChild.textContent = shown.meText; $('meBar').setAttribute('aria-label', shown.meText); }
  fill('levelBar', run.xp / levelNeeds(run.level), false);
  if (changed('level', run.level)) $('levelBar').setAttribute('aria-label', `Level ${run.level}`);
  const left = Math.ceil(run.left);
  write('clock', run.phase === 'bell' ? '✓' : isBoss(run.stop) ? 'Boss' : String(left));
  $('clock').className = left <= 5 && run.phase === 'fight' && !isBoss(run.stop) ? 'last' : '';
  write('stopText', run.stop > STOPS ? `Stop ${run.stop}, overtime` : `Stop ${run.stop} of ${STOPS}`);
  write('tickets', run.tickets.toLocaleString('en'));
  write('aboard', `${run.aboard} aboard`);
  if (changed('boss', boss.map(f => FOES[f.kind].name).join(' and '))) { $('boss').hidden = !boss.length; $('boss').firstElementChild.textContent = shown.boss; }
  if (boss.length) $('boss').lastElementChild.firstElementChild.style.transform = `scaleX(${boss.reduce((n, f) => n + Math.max(0, f.hp), 0) / boss.reduce((n, f) => n + f.max, 0)})`;
}

// ---- the loop ----
function tick(dt) {
  if (stopped) return;
  const open = dialogOpen();
  if (out && !open) {
    const was = run.phase;
    if (was === 'fight') steer();
    // Small steps, so that nothing quick jumps over anything on a slow machine.
    for (let left = dt; left > 1e-6; left -= 1 / 40) run.step(Math.min(left, 1 / 40));
    const { events } = run;
    run.events = [];
    for (const e of events) happen(e);
    if (was === 'bell' && run.phase !== 'bell') afterStop();
    if (later > 0 && (later -= dt) <= 0) then();
  }
  if (toastFor > 0 && !open && (toastFor -= dt) <= 0) {
    $('toast').classList.remove('on');
    if (waiting.length) toast(...waiting.shift());
  }
  hud();
  // The street stands still behind the menu.
  world.draw(run, open && out ? 0 : dt, !out);
  marks.draw(run, world, open ? 0 : dt, out);
}

try {
  world = new World($('scene'));
  marks = new Marks($('marks'));
  marks.show = settings.numbers;
} catch (error) {
  console.error(error);
  world = null;
  $('noScene').hidden = false;
}
if (world) {
  world.icons.toBlob(blob => document.documentElement.style.setProperty('--icons', `url(${URL.createObjectURL(blob)})`));
  showStart();
  runLoop(dt => { world.pace(dt); tick(dt); });
}
