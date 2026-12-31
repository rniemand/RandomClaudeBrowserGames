// The panel beside the field: upgrades, neighbours, vegetables, finds and seasons. It reads `sim` and buys through it.

const short = n => {
  if (n < 1000) return String(Math.floor(n));
  let i = -1;
  while (n >= 999.95 && i < 10) { n /= 1000; i++; }
  return i > 9 ? n.toExponential(1) : `${n < 99.95 ? n.toFixed(1) : Math.round(n)}${['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'][i]}`;
};
const TABS = [['tree', 'Upgrades'], ['crew', 'Neighbours'], ['veg', 'Vegetables'], ['finds', 'Finds'], ['season', 'Season']];
const CELL = { w: 118, h: 92 };
const EDGES = { left: Math.min(...TREE.map(n => n.at[0])), top: Math.min(...TREE.map(n => n.at[1])), right: Math.max(...TREE.map(n => n.at[0])), bottom: Math.max(...TREE.map(n => n.at[1])) };
const PAD = 30;
const placeOf = ([c, r]) => ({ x: PAD + (c - EDGES.left) * CELL.w, y: PAD + (r - EDGES.top) * CELL.h });

const panel = {
  tab: 'tree', chosen: null, drawn: '', scroll: null, buttons: new Map(),
  get open() { return !$('panel').hidden; },
  show(tab = this.tab) {
    this.tab = tab;
    $('panel').hidden = false;
    document.body.classList.add('open');
    this.drawn = '';
    this.draw();
    layout();
    if (tab === 'tree') this.centre();
  },
  hide() {
    $('panel').hidden = true;
    document.body.classList.remove('open');
    layout();
  },
  centre() {
    const page = $('page'), at = placeOf(this.chosen ? NODES.get(this.chosen).at : [0, 0]);
    page.scrollTo(at.x + 52 - page.clientWidth / 2, at.y + 36 - page.clientHeight / 2);
  },
  // Built again only when something on it changed. What can be paid for is refreshed all the time.
  draw() {
    if (!this.open) return;
    const { sim } = play, key = JSON.stringify([this.tab, sim.tree, sim.crew, sim.strains, sim.finds, sim.worn, sim.perks, sim.dial, sim.done, sim.season, sim.rosettes, !!sim.horde, this.chosen]);
    if (key !== this.drawn) {
      const same = this.last === this.tab;
      this.last = this.tab;
      this.drawn = key;
      this.pays = [];
      const page = $('page'), at = [page.scrollLeft, page.scrollTop];
      $('tabs').replaceChildren(...TABS.map(([id, name]) => {
        const b = element('button', { onclick: () => { this.tab = id; this.draw(); if (id === 'tree') this.centre(); } }, name);
        b.setAttribute('aria-pressed', id === this.tab);
        b.dataset.tab = id;
        return b;
      }));
      page.classList.toggle('map', this.tab === 'tree');
      $('detail').replaceChildren();
      page.replaceChildren(...this[this.tab](sim));
      page.scrollTo(...(same ? at : [0, 0]));
    }
    for (const { button, cost, purse } of this.pays) {
      const can = sim[purse] >= cost;
      if (button.can === can) continue;
      button.can = can;
      if (button.classList.contains('buy')) button.setAttribute('aria-disabled', !can);
      else button.classList.toggle('can', can);
    }
    for (const b of $('tabs').children) b.classList.toggle('new', this.news(b.dataset.tab, sim));
  },
  // Whether there is something to do on a tab.
  news(tab, sim) {
    if (tab === 'tree') return TREE.some(n => sim.nodeState(n) === 'open' && sim.nodeCost(n) <= sim.mulch);
    if (tab === 'crew') return Object.keys(CREW).some(k => sim.unlocked(CREW[k]) && (sim.crew[k] ?? 0) < CREW_MAX && sim.crewCost(k) <= sim.mulch);
    if (tab === 'veg') return Object.keys(STRAINS).some(k => sim.unlocked(KINDS[k]) && (sim.strains[k]?.length ?? 0) < (sim.perk('cross') ? 2 : 1) && strainCost(k).seeds <= sim.seeds);
    if (tab === 'finds') return sim.worn.length < Math.min(sim.stats.pockets, Object.keys(sim.finds).length);
    return PERKS.some(p => sim.perk(p.id) < p.max && p.cost <= sim.rosettes);
  },
  buyer(text, cost, purse, act) {
    const button = element('button', { className: 'buy' }, text);
    button.setAttribute('aria-disabled', true);
    this.pays.push({ button, cost, purse });
    // Holding it down buys again and again.
    let again = 0;
    const stop = () => clearInterval(again), go = () => {
      if (act()) { sound.play('buy'); changed(); } else stop();
    };
    button.addEventListener('click', go);
    button.addEventListener('pointerdown', () => { stop(); again = setTimeout(() => { again = setInterval(() => held.act?.(), 130); }, 400); held.act = go; held.stop = () => { clearTimeout(again); clearInterval(again); }; });
    return button;
  },
  card(title, text, { many = '', button = null, closed = false } = {}, ...more) {
    return element('div', { className: `card${closed ? ' closed' : ''}` }, element('div', {}, element('b', {}, title), many ? element('span', { className: 'many' }, ` ${many}`) : '', element('p', {}, text)), button ?? '', ...more);
  },

  // ---- the tabs ----
  tree(sim) {
    const box = element('div', { id: 'tree' }), w = PAD * 2 + (EDGES.right - EDGES.left) * CELL.w + 104, h = PAD * 2 + (EDGES.bottom - EDGES.top) * CELL.h + 72;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
    const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lines.setAttribute('width', w);
    lines.setAttribute('height', h);
    box.append(lines);
    const heart = placeOf([0, 0]), logo = element('span', { id: 'heart' });
    logo.style.cssText = `left:${heart.x + 22}px;top:${heart.y + 6}px`;
    logo.innerHTML = '<svg viewBox="0 0 40 40" style="position:static" width="46" height="46"><path d="M8 26 20 14l12 12M14 32l6-6 6 6M20 6v10" fill="none" stroke="#2a1830" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    box.append(logo);
    for (const n of TREE) {
      const state = sim.nodeState(n);
      // Only what hangs on something bought, or on something that can be bought, is shown.
      const above = n.after && NODES.get(n.after);
      if (state === 'hidden' && above.after && !sim.level(above.after)) continue;
      const at = placeOf(n.at), from = placeOf(above ? above.at : [0, 0]), line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', from.x + 52);
      line.setAttribute('y1', from.y + 36);
      line.setAttribute('x2', at.x + 52);
      line.setAttribute('y2', at.y + 36);
      if (sim.level(n.id)) line.setAttribute('class', 'on');
      lines.append(line);
      const level = sim.level(n.id), locked = state === 'locked' || state === 'hidden';
      const b = element('button', { className: state === 'full' ? 'full' : locked ? 'locked' : '', onclick: () => { if (moved.far > 8) return; this.chosen = n.id; this.draw(); } },
        n.name, element('small', {}, state === 'full' ? 'Done' : state === 'locked' ? `After horde ${n.need}` : state === 'hidden' ? 'Not yet' : short(sim.nodeCost(n))));
      if (!locked && n.max > 1 && n.max < 99) {
        const bar = element('em');
        bar.style.setProperty('--part', `${level / n.max * 100}%`);
        b.append(bar);
      }
      b.style.left = `${at.x}px`;
      b.style.top = `${at.y}px`;
      b.setAttribute('aria-pressed', this.chosen === n.id);
      if (state === 'open') this.pays.push({ button: b, cost: sim.nodeCost(n), purse: 'mulch' });
      box.append(b);
    }
    this.detail(sim);
    return [box];
  },
  detail(sim) {
    const n = NODES.get(this.chosen);
    if (!n) return $('detail').replaceChildren(element('div', {}, 'Choose an upgrade to see what it does. Green ones can be paid for now. Drag the map to see more.'));
    const level = sim.level(n.id), state = sim.nodeState(n);
    const text = element('div', {}, element('b', {}, n.name), level && n.max > 1 ? ` level ${level}${n.max < 99 ? ` of ${n.max}` : ''}` : '', element('br'), n.tell);
    if (state === 'open') return $('detail').replaceChildren(text, this.buyer(`${level ? 'Improve' : 'Buy'} ${short(sim.nodeCost(n))}`, sim.nodeCost(n), 'mulch', () => sim.buyNode(n.id)));
    const why = state === 'full' ? 'Nothing more to improve.' : state === 'locked' ? `Opens once horde ${n.need} is beaten.` : `Needs ${NODES.get(n.after).name} first${n.need > sim.done ? `, and horde ${n.need} beaten` : ''}.`;
    text.append(element('br'), element('b', {}, why));
    $('detail').replaceChildren(text);
  },
  crew(sim) {
    return [element('p', {}, 'They stand on the terrace and work on their own, faster in a rush.'), ...Object.entries(CREW).map(([id, c]) => {
      if (!sim.unlocked(c)) return this.card('Somebody new', `Comes to help after horde ${c.from}.`, { closed: true });
      const n = sim.crew[id] ?? 0, cost = sim.crewCost(id);
      return this.card(`${c.who}, ${c.name.toLowerCase()}`, c.tell, { many: `${n} of ${CREW_MAX}`, button: n < CREW_MAX ? this.buyer(`Ask ${short(cost)}`, cost, 'mulch', () => sim.hire(id)) : element('b', {}, 'All here') });
    })];
  },
  veg(sim) {
    const out = [], most = sim.level('feed'), both = sim.perk('cross');
    if (most) {
      const dial = element('div', { id: 'dial' }), step = (text, name, by) => {
        const b = element('button', { onclick: () => { sim.setDial(sim.dial + by); changed(); } }, text);
        b.setAttribute('aria-label', name);
        return b;
      };
      dial.append(step('−', 'Less plant food', -1), element('output', {}, `${sim.dial} of ${most}`), step('+', 'More plant food', 1));
      out.push(this.card('Plant food', `Now ${(1.5 ** sim.dial).toFixed(1)} times as tough, for ${(1.62 ** sim.dial).toFixed(1)} times the pay. Turn it down if they pile up. Hordes do not get any.`, {}, dial));
    }
    out.push(element('p', {}, `Breed a strain of each kind with seeds, which turn up in the shredder. ${both ? 'You can have both.' : 'Once you have one, you can swap to the other for free.'}`));
    for (const [kind, k] of Object.entries(KINDS)) {
      if (!sim.unlocked(k)) { out.push(this.card('Something is growing', `Comes up after horde ${k.from}.`, { closed: true })); continue; }
      const mine = sim.strains[kind] ?? [], { seeds } = strainCost(kind), pair = element('div', { className: 'pair' });
      for (const s of STRAINS[kind]) {
        const has = mine.includes(s.id), free = mine.length && !both;
        const b = element('button', { className: has ? 'worn' : '' }, s.name, element('span', {}, s.tell), element('span', {}, element('b', {}, has ? 'Growing' : free ? 'Swap, free' : plural(seeds, 'seed'))));
        b.addEventListener('click', () => { if (sim.pickStrain(kind, s.id)) { sound.play('buy'); changed(); } });
        if (!has && !free) this.pays.push({ button: b, cost: seeds, purse: 'seeds' });
        pair.append(b);
      }
      out.push(this.card(k.name, k.tell, {}, pair));
    }
    return out;
  },
  finds(sim) {
    const { pockets } = sim.stats, have = Object.keys(FINDS).filter(id => sim.finds[id]);
    return [
      element('p', {}, `Golden marrows and every third horde leave one. A find you already have gets better. You can use ${pockets} at a time: now ${sim.worn.length}.`),
      ...(sim.digCost === null ? [] : [this.card('Turn over a bed', 'Swap seeds for a find. Each one makes the next dearer.', { button: this.buyer(plural(sim.digCost, 'seed'), sim.digCost, 'seeds', () => { const find = sim.buyDig(); if (find) toast(`Found: ${levelOf(find)}`); return find; }) })]),
      ...have.map(id => {
        const on = sim.worn.includes(id), full = !on && sim.worn.length >= pockets, level = sim.finds[id];
        const b = element('button', { className: on ? 'worn' : '', onclick: () => { if (sim.wear(id)) { sound.play('buy'); changed(); } } }, on ? 'In use' : full ? 'No room' : 'Use');
        return this.card(FINDS[id].name, FINDS[id].tell(level), { many: `level ${level}${level === FIND_MAX ? ', the best' : ''}`, button: b });
      }),
      element('p', {}, have.length < 12 ? `${12 - have.length} still to be found.` : 'You have found them all.'),
    ];
  },
  season(sim) {
    const pay = sim.rosettesFor(), out = [element('h3', {}, `Season ${sim.season}`)];
    if (pay || sim.season > 1) out.push(element('p', {}, 'Rosettes buy things that last for good, whatever season it is.'));
    if (pay) {
      const b = element('button', { className: 'worn', onclick: askSeason }, 'New season');
      out.push(this.card(`${plural(pay, 'rosette')} waiting`, `For ${plural(sim.done, 'horde')} beaten. Starting again keeps your finds and rosettes, and everything goes much faster.`, { button: sim.horde ? null : b }));
    } else out.push(this.card('Village show', `Beat horde ${SEASON_FROM} to win rosettes. They can be spent on things that change the game for good, when you start a new season.`, { closed: true }));
    out.push(element('h3', {}, `Rosettes: ${sim.rosettes}`));
    for (const p of PERKS) {
      const had = sim.perk(p.id);
      out.push(this.card(p.name, p.tell, { many: p.max > 1 ? `${had} of ${p.max}` : '', button: had < p.max ? this.buyer(plural(p.cost, 'rosette'), p.cost, 'rosettes', () => sim.buyPerk(p.id)) : element('b', {}, 'Yours') }));
    }
    return out;
  },
};

// Holding a button: the page may be built again meanwhile, so letting go is watched for everywhere.
const held = { act: null, stop: null };
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { held.stop?.(); held.act = held.stop = null; });

// The map can be dragged with the mouse too. A finger scrolls it by itself.
const moved = { far: 0, on: false };
$('page').addEventListener('pointerdown', e => {
  moved.far = 0;
  moved.on = e.pointerType === 'mouse' && panel.tab === 'tree' && e.button === 0;
});
addEventListener('pointermove', e => {
  if (!moved.on || !(e.buttons & 1)) return;
  moved.far += Math.hypot(e.movementX, e.movementY);
  $('page').scrollBy(-e.movementX, -e.movementY);
});
addEventListener('pointerup', () => { moved.on = false; });
