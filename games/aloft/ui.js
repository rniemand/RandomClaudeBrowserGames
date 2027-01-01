// Interface, input, sound, saving and the main loop.
(() => {
  'use strict';
  const { B, TERRAIN, RESEARCH, PERKS, CHARTERS } = Sim,
    $ = id => document.getElementById(id),
    KEY = 'aloft1';
  const COLORS = {
    cottage: '#b8482f',
    market: '#a87406',
    workshop: '#8a4a3a',
    park: '#3d7d4c',
    academy: '#1f7a74',
    sail: '#4b6f91',
    dock: '#a3563c',
    forge: '#46525e',
    spire: '#7a6a45',
    land: '#7a5a3e',
  };
  const TYPES = Object.keys(B);

  function fmt(n) {
    if (n < 0) return '−' + fmt(-n);
    if (n < 10) return (Math.floor(n * 10 + 1e-6) / 10).toString();
    if (n < 1000) return Math.floor(n).toString();
    const e = Math.min(11, Math.floor(Math.log10(n) / 3)),
      v = n / 1000 ** e;
    return (
      (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) +
      ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'][e]
    );
  }
  const price = c => fmt(Math.ceil(c)),
    dur = s => (s >= 3600 ? (s / 3600).toFixed(1) + ' hours' : Math.max(1, Math.round(s / 60)) + ' minutes');
  const cap = s => s[0].toUpperCase() + s.slice(1);
  // Only touch the DOM when something changed, so a button is never replaced mid-click.
  const was = new WeakMap();
  function put(el, html) {
    if (was.get(el) !== html) {
      was.set(el, html);
      el.innerHTML = html;
    }
  }

  // ---- saving
  let S,
    resetting = false;
  function save() {
    if (resetting) return;
    S.saved = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      if (!save.told) {
        save.told = true;
        say('This browser is blocking saves. Your city will be lost when you close the page.');
      }
    }
  }
  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (s.v !== 1 || !s.tiles) throw 0;
      return s;
    } catch (e) {
      if (raw) localStorage.setItem(KEY + '-broken', raw);
      return null;
    }
  }

  // ---- sound
  let ac = null,
    muted = false;
  try {
    muted = localStorage.getItem('aloft-muted') === '1';
  } catch (e) {}
  function tone(f, len = 0.3, type = 'sine', vol = 0.12, to = f, delay = 0) {
    if (muted) return;
    try {
      ac ||= new AudioContext();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + delay,
        o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + len + 0.05);
    } catch (e) {}
  }
  const PENTA = [0, 2, 4, 7, 9];
  const sound = {
    ring(n) {
      const f = 330 * 2 ** ((PENTA[n % 5] + 12 * (Math.floor(n / 5) % 2)) / 12);
      tone(f, 1.1, 'sine', 0.13);
      tone(f * 2.76, 0.5, 'sine', 0.04);
    },
    miss() {
      tone(140, 0.2, 'triangle', 0.1, 90);
    },
    build() {
      tone(180, 0.16, 'triangle', 0.18, 90);
      tone(520, 0.12, 'sine', 0.05, 700, 0.05);
    },
    up() {
      tone(420, 0.1, 'triangle', 0.08, 620);
    },
    study() {
      [0, 4, 7].forEach((s, i) => tone(440 * 2 ** (s / 12), 0.5, 'sine', 0.07, undefined, i * 0.08));
    },
    whale() {
      tone(150, 1.6, 'sine', 0.14, 260);
      tone(262, 1.4, 'sine', 0.07, 170, 0.5);
    },
    storm() {
      tone(70, 1.4, 'sawtooth', 0.12, 32);
    },
    launch() {
      [0, 7, 12, 16, 19, 24].forEach((s, i) =>
        tone(110 * 2 ** (s / 12), 5, 'triangle', 0.06, 220 * 2 ** (s / 12), i * 0.5),
      );
    },
  };

  // ---- messages
  function say(text) {
    const d = document.createElement('div');
    d.textContent = text;
    $('log').prepend(d);
    while ($('log').children.length > 2) $('log').lastChild.remove();
    setTimeout(() => (d.style.opacity = 0), 11000);
    setTimeout(() => d.remove(), 12000);
  }
  function floatAt(x, y, text) {
    const d = document.createElement('div');
    d.className = 'float';
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    document.body.append(d);
    setTimeout(() => d.remove(), 1100);
  }
  const STORY = [
    ['a', (S, c) => c.pop >= 4, 'Four people move in. They ask why the ground is chained down.'],
    ['b', (S, c) => c.gold >= 10, 'The market opens. Someone sells a map with nothing on it but sky.'],
    ['c', S => Sim.count(S, 'workshop'), 'The first chimney smokes. The island dips by the width of a hand.'],
    [
      'd',
      S => Sim.count(S, 'academy'),
      'A scholar measures the chains and writes: they are not holding us up.',
    ],
    ['e', S => Sim.count(S, 'sail'), 'The first sail turns. Every dog in the city looks up at once.'],
    [
      'f',
      (S, c) => c.ratio >= 0.5,
      'Cups slide on tables. Children learn to walk uphill in both directions.',
    ],
    ['g', (S, c) => c.ratio >= 0.9, 'The chains are humming. Nobody sleeps, nobody minds.'],
    ['h', S => Sim.count(S, 'forge'), 'The forge burns coins to make up into a direction.'],
    [
      'i',
      S => Sim.count(S, 'spire'),
      'The spire is finished. It casts its shadow on the clouds, not the ground.',
    ],
    ['j', S => S.aloft >= 1 && S.time > 20, 'Lights drift overhead. An older city, waving.'],
    [
      'k',
      S => S.aloft >= 4 && S.time > 20,
      'The sky is getting crowded. The new arrivals bring instructions.',
    ],
  ];

  // ---- goals for the first city, charter terms after that
  const near = (S, b, f) =>
    Sim.tilesOf(S).some(t => t.b === b && Sim.around(S, t).some(x => x && x.owned && f(x)));
  const GOALS = [
    [
      'Place a cottage',
      'Pick Cottage from the list, then press a meadow. Drag to turn the view, scroll or pinch to zoom.',
      S => Sim.count(S, 'cottage') > 0,
    ],
    [
      'Ring the bell five times in a row',
      'Strike as the white ring closes on the bell. Each good strike pays gold and speeds the city up.',
      S => S.combo >= 5,
    ],
    [
      'Put a market beside a cottage',
      'Neighbours matter. Hover a tile while building to see the effect.',
      S => near(S, 'market', x => x.b === 'cottage'),
    ],
    ['Build four cottages', 'Workplaces slow down when people run short.', S => Sim.count(S, 'cottage') >= 4],
    [
      'Raise a building to level 10',
      'Output doubles at levels 10, 25, 50 and every 25 after.',
      S => Sim.tilesOf(S).some(t => t.lv >= 10),
    ],
    [
      'Put a workshop beside wild forest',
      'Forest only helps while you leave it unbuilt.',
      S => near(S, 'workshop', x => x.t === 'forest' && !x.b),
    ],
    ['Build an academy', 'It earns insight, which pays for research.', S => Sim.count(S, 'academy') > 0],
    ['Finish a research topic', 'Open the Research tab.', S => Object.keys(S.research).length > 0],
    [
      'Raise a sail',
      'Sails want open sides. The edge of the island is the best place.',
      S => Sim.count(S, 'sail') > 0,
    ],
    ['Claim more land', 'Choose Claim land. Land adds a little weight.', S => S.land > 0],
    [
      'Lift half the city’s weight',
      'Everything you build is heavy. A heavier city is worth more stars.',
      (S, c) => c.ratio >= 0.5,
    ],
    [
      'Break the chains',
      'Get lift past the weight. Squalls double the lift of sails they hit for a minute.',
      () => false,
    ],
  ];

  // ---- selection and tools
  let tool = null,
    sel = null,
    hover = null,
    mouse = [0, 0],
    c;
  const tileAt = k => k && S.tiles[k];
  function setTool(t) {
    tool = tool === t ? null : t;
    if (tool) sel = null;
    refresh();
  }

  function act(k) {
    const t = tileAt(k);
    if (!t || S.phase !== 'run' || launching()) return;
    if (tool === 'land') {
      const cost = Sim.landCost(S);
      if (Sim.claim(S, t)) {
        sound.build();
        spend(k, cost);
      } else nope(k, Sim.cannotClaim(S, t) || 'Not enough gold');
    } else if (tool) {
      const cost = Sim.buildCost(S, tool);
      if (Sim.build(S, t, tool)) {
        sound.build();
        spend(k, cost);
      } else nope(k, Sim.cannotBuild(S, t, tool) || 'Not enough gold');
    } else if (Sim.repair(S, t)) {
      sound.up();
      pop(k, 'Repaired');
    } else sel = t.owned ? k : null;
    refresh();
  }
  function pop(k, text) {
    const p = World.toScreen(k);
    if (p) floatAt(p[0] - 20, p[1], text);
  }
  const spend = (k, n) => pop(k, '−' + price(n)),
    nope = (k, why) => {
      sound.miss();
      pop(k, why);
    };
  function level(k, n) {
    const t = tileAt(k);
    if (!t || !t.b) return;
    const m = n || Math.max(1, Sim.affordable(S, t)),
      cost = Sim.upCost(S, t, m);
    if (Sim.upgrade(S, t, m)) {
      sound.up();
      spend(k, cost);
    } else nope(k, 'Not enough gold');
    refresh();
  }
  function hail() {
    const g = Sim.hail(S);
    if (!g) return;
    sound.whale();
    say(
      {
        gold: `The whale drops ${fmt(g.v)} gold.`,
        frenzy: `The whale sings. Gold and insight ×5 for ${Math.round(g.v)} seconds.`,
        insight: `The whale tells you something. ${fmt(g.v)} insight.`,
        updraft: `The whale leaves an updraft. Lift ×1.5 for ${Math.round(g.v)} seconds.`,
      }[g.kind],
    );
    refresh();
  }

  // ---- bell
  const beatErr = () => {
    const p = (performance.now() / 1000) % Sim.BEAT;
    return p > Sim.BEAT / 2 ? p - Sim.BEAT : p;
  };
  function strike() {
    if (S.phase !== 'run' || launching()) return;
    const r = Sim.ring(S, beatErr());
    if (!r) return;
    const el = $('bell'),
      b = el.getBoundingClientRect();
    el.className = r.good ? 'good' : 'bad';
    setTimeout(() => (el.className = ''), 140);
    if (r.good) {
      sound.ring(S.combo);
      floatAt(b.left + 20 + Math.random() * 30, b.top - 10, '+' + fmt(r.gold));
    } else {
      sound.miss();
      floatAt(b.left + 14, b.top - 10, 'Off beat');
    }
    refresh();
  }

  // ---- panels
  const item = (attrs, cls, name, cost, text, chip = '') =>
    `<button class="item ${cls}" ${attrs}>${chip}<b>${name}</b><span class="cost">${cost}</span><small>${text}</small></button>`;
  const chip = (k, id) => `<span class="chip" style="background:${COLORS[id]}">${k}</span>`;
  $('build').innerHTML =
    TYPES.map((b, i) =>
      item(`data-tool="${b}"`, '', B[b].n, '', `${B[b].d} ${B[b].adj}.`, chip(i + 1, b)),
    ).join('') +
    item('data-tool="land"', '', 'Claim land', '', 'Adds a tile at the edge. Weighs 2.', chip(0, 'land'));
  $('build')
    .querySelectorAll('.item')
    .forEach(e => e.setAttribute('aria-pressed', 'false'));

  function drawBuild() {
    for (const e of $('build').children) {
      const id = e.dataset.tool,
        cost = id === 'land' ? Sim.landCost(S) : Sim.buildCost(S, id);
      const banned =
        id === 'land' ? S.charter === 'small' : S.charter === 'barter' && (id === 'market' || id === 'dock');
      // Later buildings appear once the city can nearly afford them.
      e.hidden =
        (id !== 'land' &&
          id !== 'cottage' &&
          !(S.seen ||= {})[id] &&
          !(S.gold * 4 >= cost && (S.seen[id] = 1))) ||
        (id === 'land' && S.time < 60 && !S.aloft);
      put(e.querySelector('.cost'), banned ? 'Forbidden' : price(cost));
      e.disabled = banned;
      e.classList.toggle('poor', S.gold < cost);
      e.classList.toggle('on', tool === id);
      e.setAttribute('aria-pressed', tool === id);
    }
  }
  function drawResearch() {
    const left = RESEARCH.filter(r => !S.research[r.id]),
      done = RESEARCH.filter(r => S.research[r.id]);
    const row = r =>
      item(`data-study="${r.id}"`, 'plain' + (S.insight < r.cost ? ' poor' : ''), r.n, fmt(r.cost), r.d);
    put(
      $('research'),
      `<p>${c.insight || S.insight ? 'Insight buys these for the current city.' : 'Academies earn insight. Build one to start.'}</p>` +
        left.slice(0, 5).map(row).join('') +
        (left.length
          ? ''
          : item(
              'data-study="open"',
              'plain' + (S.insight < Sim.openCost(S) ? ' poor' : ''),
              'An open question',
              fmt(Sim.openCost(S)),
              `All gold +10%. Asked ${S.open} times.`,
            )) +
        (done.length
          ? '<h3>Known</h3>' + done.map(r => item('disabled', 'plain done', r.n, 'Known', r.d)).join('')
          : ''),
    );
  }
  function drawStars() {
    const ch = CHARTERS.find(x => x.id === S.charter);
    put(
      $('stars'),
      (S.aloft
        ? `<p>${S.aloft} ${S.aloft === 1 ? 'city' : 'cities'} aloft, each adding 5% to gold and insight. You spend stars between cities.</p><h3>${ch.n}</h3><p>${ch.d} Stars ×${ch.mult}.</p>`
        : '<p>Launch a city to earn stars. A heavier city earns more. Stars buy permanent gifts for every city after it.</p>') +
        PERKS.filter(p => Sim.perk(S, p.id))
          .map(p => item('disabled', 'plain done', p.n, 'Level ' + Sim.perk(S, p.id), p.d))
          .join('') +
        (S.aloft
          ? '<h3>Charters</h3>' +
            CHARTERS.slice(1)
              .map(x => item('disabled', 'plain done', x.n, S.sealed[x.id] ? 'Sealed' : 'Open', x.reward))
              .join('')
          : '') +
        `<h3>Settings</h3><div class="row"><button data-do="mute">Sound ${muted ? 'off' : 'on'}</button>${Sim.perk(S, 'foreman') ? `<button data-do="foreman">Foreman ${S.foremanOn ? 'on' : 'off'}</button>` : ''}<button data-do="reset">Erase everything</button><button data-full-screen hidden>Full screen</button><a data-all-games href="../../index.html">All games</a></div>`,
    );
  }

  const pct = v =>
    `<span class="${v < 0 ? 'minus' : 'plus'}">${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%</span>`;
  function drawInspect() {
    const t = tileAt(sel);
    $('inspect').hidden = !t || S.phase !== 'run';
    if (!t) return;
    if (!t.b) {
      put($('iHead'), `<h2>${TERRAIN[t.t].n}</h2><p>${TERRAIN[t.t].d}</p>`);
      put($('iLive'), '');
      put($('iButtons'), '');
      return;
    }
    const d = B[t.b],
      b = Sim.bonuses(S, t),
      o = c.per[sel] || {};
    put($('iHead'), `<h2>${d.n}, level ${t.lv}</h2><p>Output doubles at level ${Sim.nextStep(t.lv)}.</p>`);
    const rows = b.list.map(([n, v]) => `<li><span>${cap(n)}</span>${pct(v)}</li>`);
    if (b.amp > 1)
      rows.push(`<li><span>Spire strengthens all of these</span><b>×${b.amp.toFixed(2)}</b></li>`);
    if (t.t === 'skystone') rows.push('<li><span>On skystone</span><b>×2</b></li>');
    if (t.t === 'hill' && t.b === 'sail') rows.push('<li><span>On a hill</span><b>×1.5</b></li>');
    if (d.jobs && c.staff < 1) rows.push(`<li><span>Short of workers</span>${pct(c.staff - 1)}</li>`);
    const make = o.broken
      ? 'Broken by a squall. Press the building to repair it.'
      : [
          o.gold && fmt(o.gold) + ' gold/s',
          o.insight && fmt(o.insight) + ' insight/s',
          o.lift && fmt(o.lift) + ' lift',
          o.pop && fmt(o.pop) + ' people',
        ]
          .filter(Boolean)
          .join(', ') || d.adj + '.';
    put(
      $('iLive'),
      `<p><b>${make}</b></p><p>Weighs ${fmt(d.w * t.lv * 1.5 ** Sim.steps(t.lv))}</p><ul class="rows">${rows.join('')}</ul>`,
    );
    const n = Math.max(1, Sim.affordable(S, t)),
      all = Sim.tilesOf(S).filter(x => x.b === t.b),
      sum = all.reduce((s, x) => s + Sim.upCost(S, x), 0);
    const btn = (k, label, cost, cls = '') =>
      `<button data-up="${k}" class="${cls}" ${S.gold < cost ? 'disabled' : ''}>${label}<small>${price(cost)}</small></button>`;
    put(
      $('iButtons'),
      `<div class="btns">${btn(1, 'Level +1', Sim.upCost(S, t))}${btn(10, 'Level +10', Sim.upCost(S, t, 10))}${btn(0, 'Max +' + n, Sim.upCost(S, t, n))}${all.length > 1 ? btn('all', `Level every ${d.n.toLowerCase()} +1`, sum, 'wide') : ''}<button data-up="sell" class="wide quiet">Demolish for ${price(t.spent * 0.6)}</button></div>`,
    );
  }

  function delta(label, a, b) {
    const d = b - a;
    return Math.abs(d) < 0.05
      ? ''
      : `<span class="${d < 0 ? 'minus' : 'plus'}">${d < 0 ? '' : '+'}${fmt(d)} ${label}</span><br>`;
  }
  function drawTip() {
    const t = tileAt(hover),
      tip = $('tip');
    let h = '';
    if (t && S.phase === 'run' && !launching()) {
      if (tool === 'land') {
        if (!t.owned) h = Sim.cannotClaim(S, t) || `<b>${TERRAIN[t.t].n}</b>${TERRAIN[t.t].d}`;
      } else if (tool) {
        const why = Sim.cannotBuild(S, t, tool);
        if (why) h = why;
        else {
          const p = Sim.preview(S, t, tool);
          h =
            `<b>${B[tool].n} on ${TERRAIN[t.t].n.toLowerCase()}</b>` +
            delta('gold/s', c.gold, p.gold) +
            delta('insight/s', c.insight, p.insight) +
            delta('people', c.pop, p.pop) +
            delta('lift', c.lift, p.lift) +
            (p.staff < 0.995 && p.staff < c.staff ? `<span class="minus">Workers will run short</span>` : '');
        }
      } else if (t.b)
        h = `<b>${B[t.b].n}, level ${t.lv}</b>${S.time < t.broken ? 'Broken. Press to repair.' : S.time < t.charged ? 'Charged by the squall: ×2' : ''}`;
      else if (t.owned) h = `<b>${TERRAIN[t.t].n}</b>${TERRAIN[t.t].d}`;
    }
    tip.hidden = !h;
    if (!h) return;
    put(tip, h);
    tip.style.left = Math.min(innerWidth - 262, mouse[0] + 18) + 'px';
    tip.style.top = Math.min(innerHeight - 130, mouse[1] + 14) + 'px';
    World.ghost(tool && tool !== 'land' && !Sim.cannotBuild(S, t, tool) ? t : null, tool);
  }
  function drawMarks() {
    const out = [];
    if (S.phase === 'run' && !launching())
      for (const t of Sim.tilesOf(S)) {
        const k = Sim.key(t.q, t.r);
        if (k === hover && (t.owned || tool === 'land')) out.push([t, '#ffffff']);
        else if (S.storm && t.owned && S.storm.lanes.some(l => Sim.inLane(t, l))) out.push([t, '#ff9a2e']);
        else if (k === sel) out.push([t, '#ff6a48']);
        else if (tool && tool !== 'land' && !Sim.cannotBuild(S, t, tool)) out.push([t, '#7fe0a8']);
      }
    World.mark(out);
  }

  function refresh() {
    c = Sim.compute(S);
    put($('gold'), fmt(S.gold));
    put($('goldRate'), c.gold ? '+' + fmt(c.gold) + '/s' : '');
    put($('insight'), fmt(S.insight));
    put($('insightRate'), c.insight ? '+' + fmt(c.insight) + '/s' : '');
    put($('people'), fmt(c.pop));
    put($('peopleNote'), c.staff < 1 ? `people for ${fmt(c.jobs)} jobs` : `people, ${fmt(c.jobs)} jobs`);
    $('peopleNote').className = c.staff < 1 ? 'short' : '';
    $('dustStat').hidden = !S.aloft;
    put($('dust'), fmt(S.stardust));
    put($('lift'), fmt(c.lift));
    put($('need'), fmt(c.need));
    put($('ratio'), Math.floor(c.ratio * 100) + '%');
    $('fill').style.width = Math.min(100, c.ratio * 100) + '%';
    $('balance').classList.toggle('up', c.ratio >= 1);
    $('launch').disabled = !c.ready || launching();
    put(
      $('launch'),
      c.ready
        ? `Launch for ${fmt(c.dust)} ${c.dust === 1 ? 'star' : 'stars'}`
        : c.weight < c.minWeight
          ? `Too small: weighs ${fmt(c.weight)} of ${fmt(c.minWeight)}`
          : 'Needs more lift',
    );
    $('bellWrap').hidden = S.charter === 'quiet' || S.phase !== 'run' || launching();
    put($('combo'), S.combo + '');
    put(
      $('bellNote'),
      S.combo
        ? `Gold and insight +${S.combo * 2}%, limit ${Sim.comboCap(S) * 2}%`
        : `Press when the ring closes${matchMedia('(pointer: coarse)').matches ? '' : ' (Space)'}`,
    );
    $('whale').hidden = !S.whale || launching();
    let g = '';
    if (!S.aloft) {
      S.goal ||= 0;
      while (S.goal < GOALS.length - 1 && GOALS[S.goal][2](S, c)) {
        S.goal++;
        sound.study();
      }
      g = `<b>${GOALS[S.goal][0]}</b><span>${GOALS[S.goal][1]}</span>`;
    } else {
      const ch = CHARTERS.find(x => x.id === S.charter);
      g = `<b>${ch.n}</b><span>${ch.d} This city must weigh ${fmt(c.minWeight)} or more.</span>`;
    }
    put($('goal'), g);
    const left = t => Math.ceil(t - S.time),
      fx = [];
    if (S.storm)
      fx.push(`Squall in ${left(S.storm.hit)} s. Orange tiles will be hit: sails charge, the rest break.`);
    if (S.time < S.frenzy) fx.push(`Whale song: gold and insight ×5 for ${left(S.frenzy)} s`);
    if (S.time < S.updraft) fx.push(`Updraft: lift ×1.5 for ${left(S.updraft)} s`);
    const broken = Sim.tilesOf(S).filter(t => S.time < t.broken).length;
    if (broken) fx.push(`${broken} broken. Press them to repair.`);
    put($('effects'), fx.map(x => `<div>${x}</div>`).join(''));
    for (const [id, f, text] of STORY)
      if (!(S.said ||= {})[id] && f(S, c)) {
        S.said[id] = 1;
        say(text);
      }
    if (!$('build').hidden) drawBuild();
    if (!$('research').hidden) drawResearch();
    if (!$('stars').hidden) drawStars();
    $('side').querySelector('[data-tab=research]').textContent = RESEARCH.some(
      r => !S.research[r.id] && r.cost <= S.insight,
    )
      ? 'Research •'
      : 'Research';
    drawInspect();
    drawTip();
    drawMarks();
    if (S.phase === 'run') World.sync(S, tool === 'land');
  }

  // ---- launch and the time between cities
  const launching = () => World.launchTime() >= 0;
  const NAMES = [
    ['Vel', 'Or', 'Tam', 'Hesper', 'Lun', 'Cal', 'Ister', 'Mar', 'Sev', 'Ald', 'Quill', 'Bre'],
    ['ada', 'wick', 'mouth', 'ia', 'holm', 'stead', 'ora', 'gate', 'reach', 'fell'],
  ];
  const nameCity = () => {
    const R = Sim.rng(S.seed + S.aloft * 31 + 9);
    return NAMES[0][Math.floor(R() * 12)] + NAMES[1][Math.floor(R() * 10)];
  };
  function ask(title, text, yes, go) {
    const d = $('ask');
    d.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="row"><button value="no">Not yet</button><button class="main" value="yes">${yes}</button></div>`;
    d.onclick = e => {
      const v = e.target.value;
      if (v) {
        d.close();
        if (v === 'yes') go();
      }
    };
    d.showModal();
  }
  function launch() {
    if (!c.ready) return;
    ask(
      `Let ${nameCity()} go?`,
      `The city leaves for good and earns ${fmt(c.dust)} ${c.dust === 1 ? 'star' : 'stars'}. A heavier city would earn more. You start again on new ground.`,
      'Break the chains',
      () => {
        if (!Sim.compute(S).ready) return say('The lift faded before the chains broke.');
        tool = sel = hover = null;
        World.launch();
        sound.launch();
        refresh();
      },
    );
  }
  let last = null,
    chosen = 'open';
  function landed() {
    last = Sim.ascend(S, nameCity());
    World.reset();
    World.syncFleet(S);
    save();
    between();
  }
  function between() {
    const city = S.cities[S.cities.length - 1],
      el = $('between');
    el.hidden = false;
    tool = sel = hover = null;
    const ended = S.won && !S.epilogue;
    const lead = ended
      ? 'The last chain falls into the clouds and nobody hears it land. From up here the ground looks like something people used to need. The cities draw together, bridge by bridge, until there is only one. You can keep founding cities if you like. The sky has room.'
      : last && last.first
        ? `Charter sealed. ${CHARTERS.find(x => x.id === S.charter).reward}, for good.`
        : 'Everything you built is still up there, and adds 5% to the gold and insight of every city that follows.';
    const open = Sim.chartersOpen(S);
    if (!open.some(x => x.id === chosen)) chosen = 'open';
    put(
      el,
      `<div><h1>${ended ? 'Everyone is home' : `${city.name} is aloft`}</h1><p class="lead">${lead}</p>
    <h2>${fmt(S.stardust)} ${S.stardust === 1 ? 'star' : 'stars'} to spend</h2><div class="grid">${PERKS.map(
      p => {
        const l = Sim.perk(S, p.id),
          full = l >= p.max,
          cost = Sim.perkCost(S, p);
        return item(
          `data-perk="${p.id}" ${full || S.stardust < cost ? 'disabled' : ''}`,
          'plain' + (full || S.stardust < cost ? ' poor' : ''),
          p.n + (l ? ` ${l}` : ''),
          full ? 'Full' : cost,
          p.d,
        );
      },
    ).join('')}</div>
    <h2>Charter for the next city</h2><div class="grid">${open.map(x => item(`data-charter="${x.id}" aria-pressed="${x.id === chosen}"`, 'plain' + (x.id === chosen ? ' on' : ''), x.n, `Stars ×${x.mult}`, x.d + (x.reward ? (S.sealed[x.id] ? ' Sealed.' : ` First launch: ${x.reward}.`) : ''))).join('')}</div>
    <button class="main" data-found>Found the next city</button></div>`,
    );
  }
  $('between').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.perk) {
      if (Sim.buyPerk(S, b.dataset.perk)) sound.study();
      between();
      save();
    }
    if (b.dataset.charter) {
      chosen = b.dataset.charter;
      between();
    }
    if ('found' in b.dataset) {
      if (S.won) S.epilogue = true;
      Sim.found(S, chosen);
      last = null;
      chosen = 'open';
      $('between').hidden = true;
      World.reset();
      $('fade').style.opacity = 0;
      save();
      refresh();
      say('New ground. The chains go on before the first stone.');
    }
  };

  // ---- input
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur(); // keep Space for the bell after a mouse click
    const d = b.dataset;
    if (d.tab) {
      document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b));
      for (const id of ['build', 'research', 'stars']) $(id).hidden = id !== d.tab;
      refresh();
    }
    if (d.tool) setTool(d.tool);
    if (d.study && Sim.study(S, d.study)) {
      sound.study();
      refresh();
    }
    if (d.do === 'mute') {
      muted = !muted;
      try {
        localStorage.setItem('aloft-muted', muted ? '1' : '0');
      } catch (x) {}
      refresh();
    }
    if (d.do === 'foreman') {
      S.foremanOn = !S.foremanOn;
      refresh();
    }
    if (d.do === 'reset')
      ask(
        'Erase everything?',
        'Every city, star and charter is deleted. This cannot be undone.',
        'Erase',
        () => {
          resetting = true;
          localStorage.removeItem(KEY);
          location.reload();
        },
      );
    if (d.up) {
      const t = tileAt(sel);
      if (!t) return;
      if (d.up === 'sell') {
        Sim.demolish(S, t);
        sound.build();
        refresh();
      } else if (d.up === 'all') {
        for (const x of Sim.tilesOf(S)) if (x.b === t.b) Sim.upgrade(S, x);
        sound.up();
        refresh();
      } else level(sel, +d.up);
    }
  });
  $('bell').addEventListener('pointerdown', e => {
    e.preventDefault();
    strike();
  });
  $('bell').addEventListener('click', e => {
    if (!e.detail) strike();
  }); // keyboard only
  $('whale').onclick = hail;
  $('launch').onclick = launch;
  $('closeInspect').onclick = () => {
    sel = null;
    refresh();
  };

  let down = null;
  World.canvas.addEventListener('pointerdown', e => (down = [e.clientX, e.clientY]));
  World.canvas.addEventListener('pointermove', e => {
    mouse = [e.clientX, e.clientY];
    if (e.buttons) return;
    const k = World.pickAt(...mouse).k;
    if (k !== hover) {
      hover = k;
      drawMarks();
    }
    if (!k) World.ghost(null);
    drawTip();
  });
  World.canvas.addEventListener('pointerleave', () => {
    hover = null;
    World.ghost(null);
    drawTip();
    drawMarks();
  });
  World.canvas.addEventListener('pointerup', e => {
    if (!down || e.button || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const p = World.pickAt(e.clientX, e.clientY);
    if (p.whale) return hail();
    if (p.k) act(p.k);
    else if (!tool) {
      sel = null;
      refresh();
    }
  });
  World.canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    tool = null;
    World.ghost(null);
    refresh();
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('ask').open || S.phase !== 'run') return;
    const k = e.key,
      onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (k === ' ' && !onButton) {
      e.preventDefault();
      if (!e.repeat) strike();
    } else if (k === 'Enter' && !onButton) act(hover);
    else if (k === 'Escape') {
      tool = sel = null;
      World.ghost(null);
      refresh();
    } else if (/^[0-9]$/.test(k)) {
      const b = $('build').querySelector(`[data-tool="${k === '0' ? 'land' : TYPES[k - 1]}"]`);
      if (!b.hidden && !b.disabled) setTool(b.dataset.tool);
    } else if (k === 'w' || k === 'W') hail();
    else if (k === 'u' || k === 'U') level(hover && tileAt(hover).b ? hover : sel, 1);
    else if (k.startsWith('Arrow') && !onButton) {
      e.preventDefault();
      const t = tileAt(hover) || S.tiles['0,0'],
        [q, r] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k],
        n = Sim.key(t.q + q, t.r + r);
      if (S.tiles[n]) {
        hover = n;
        mouse = World.toScreen(n) || mouse;
        drawMarks();
        drawTip();
      }
    }
  });

  // ---- main loop
  function events(list) {
    for (const ev of list) {
      if (ev.e === 'whale') {
        sound.whale();
        say('A sky whale is passing.');
      }
      if (ev.e === 'forecast') {
        sound.storm();
        say('Dark clouds. A squall is lining up on the city.');
      }
      if (ev.e === 'strike') {
        sound.storm();
        World.strike(Sim.tilesOf(S).filter(t => t.b && ev.lanes.some(l => Sim.inLane(t, l))));
        if (ev.broke || ev.charged) say(`The squall broke ${ev.broke} and charged ${ev.charged}.`);
      }
    }
  }
  function away(s) {
    const r = Sim.offline(S, s);
    if (r && (r.gold >= 1 || r.insight >= 1))
      say(
        `While you were away for ${dur(s)}, the city earned ${fmt(r.gold)} gold${r.insight >= 1 ? ` and ${fmt(r.insight)} insight` : ''}.`,
      );
  }

  S = load();
  const back = S && S.saved ? (Date.now() - S.saved) / 1000 : 0;
  if (!S) S = Sim.newGame();
  away(back);
  refresh();
  World.syncFleet(S);
  if (S.phase === 'between') between();

  let prev = performance.now(),
    acc = 0,
    ui = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const gap = (now - prev) / 1000,
      dt = Math.min(gap, 0.1);
    prev = now;
    if (S.phase === 'run' && !launching() && !$('ask').open) {
      if (gap > 900) away(gap);
      else if (gap > 2) {
        S.storm = null;
        for (let i = 0; i < gap; i++) Sim.step(S, Math.min(1, gap - i), false);
      } // short time in another tab counts in full
      else {
        acc += gap;
        while (acc >= 0.1) {
          acc -= 0.1;
          events(Sim.step(S, 0.1));
        }
      }
    }
    if ((ui += dt) > 0.2) {
      ui = 0;
      refresh();
    }
    if (launching()) {
      const t = World.launchTime();
      $('fade').style.opacity = Math.max(0, (t - 5) / 1.6);
      if (t > 6.8) {
        landed();
        $('fade').style.opacity = 0;
      }
    }
    const p = 1 - ((now / 1000) % Sim.BEAT) / Sim.BEAT;
    $('halo').style.transform = `scale(${1 + p * 0.95})`;
    $('halo').style.opacity = 1 - p * 0.75;
    World.frame(S, c, dt, now / 1000);
  }
  requestAnimationFrame(loop);
  setInterval(save, 10000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.Aloft = {
    get state() {
      return S;
    },
    refresh,
  }; // for poking at in the console
})();

// ---- controller ----
usePad({
  lb: ['last [data-tab]', 'Tab before'],
  rb: ['next [data-tab]', 'Next tab'],
  x: ['Space', 'Ring the bell'],
  y: ['KeyW', 'Call the whale'],
  b: ['Escape', 'Put down'],
  start: ['[data-tab=stars]', 'Stars and settings'],
});
