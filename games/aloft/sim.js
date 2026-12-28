// Aloft: pure game rules, no DOM. Loaded as a classic script in the browser and by require() in test.js.
(function (root) {
  'use strict';

  const HEX = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];
  const MAX_R = 5,
    MIN_WEIGHT = 600,
    FINAL_WEIGHT = 80000,
    STORM_WARN = 20,
    HIT_TIME = 60;
  const BEAT = 1.1,
    BEAT_WINDOW = 0.17;

  // cost: first copy. grow: price growth per copy. ug: price growth per level. w: weight per level.
  const B = {
    cottage: {
      n: 'Cottage',
      cost: 15,
      grow: 1.35,
      ug: 1.2,
      w: 3,
      pop: 4,
      gold: 0.4,
      jobs: 0,
      d: 'Houses 4 people who pay a little tax.',
      adj: '+25% per pond, +10% per wild forest, −25% per workshop or forge',
    },
    market: {
      n: 'Market',
      cost: 90,
      grow: 1.4,
      ug: 1.2,
      w: 5,
      gold: 3,
      jobs: 3,
      d: 'Earns gold. Needs 3 workers.',
      adj: '+35% per cottage, −30% per other market',
    },
    workshop: {
      n: 'Workshop',
      cost: 900,
      grow: 1.42,
      ug: 1.2,
      w: 12,
      gold: 14,
      jobs: 6,
      d: 'Earns more gold. Needs 6 workers.',
      adj: '+50% per wild forest, +30% per bare hill',
    },
    park: {
      n: 'Park',
      cost: 450,
      grow: 1.6,
      ug: 1.5,
      w: 2,
      jobs: 0,
      d: 'Makes nothing. Improves its neighbours.',
      adj: 'Gives +20% to each neighbour, +2% more per level',
    },
    academy: {
      n: 'Academy',
      cost: 4000,
      grow: 1.6,
      ug: 1.21,
      w: 10,
      insight: 0.1,
      jobs: 8,
      d: 'Produces insight for research. Needs 8 workers.',
      adj: '+20% per different kind of building beside it',
    },
    sail: {
      n: 'Sail',
      cost: 5000,
      grow: 1.35,
      ug: 1.2,
      w: 2,
      lift: 6,
      jobs: 1,
      d: 'Provides lift. Wants room to catch the wind.',
      adj: '+20% per open side, ×1.5 on a hill',
    },
    dock: {
      n: 'Skydock',
      cost: 14000,
      grow: 1.7,
      ug: 1.2,
      w: 15,
      gold: 130,
      jobs: 10,
      d: 'Earns a lot of gold. Only fits on a pond.',
      adj: '+40% per market or workshop',
    },
    forge: {
      n: 'Aether Forge',
      cost: 90000,
      grow: 1.6,
      ug: 1.2,
      w: 25,
      lift: 70,
      jobs: 12,
      d: 'Provides strong lift. Each forge burns 8% of gold income.',
      adj: '+35% per academy or workshop',
    },
    spire: {
      n: 'Spire',
      cost: 1.5e6,
      grow: 4,
      ug: 1.6,
      w: 80,
      jobs: 0,
      d: 'Makes nothing. Amplifies its neighbours.',
      adj: 'Neighbours’ bonuses and penalties are 50% stronger, +5% per level',
    },
  };
  const TERRAIN = {
    meadow: { n: 'Meadow', d: 'Plain ground.' },
    forest: { n: 'Wild forest', d: 'Helps cottages and workshops beside it while left unbuilt.' },
    hill: { n: 'Hill', d: 'Sails here lift ×1.5. Helps workshops beside it while bare.' },
    pond: { n: 'Pond', d: 'Only a skydock fits here. Cottages like the view.' },
    skystone: { n: 'Skystone', d: 'Any building here works twice as well.' },
  };
  const RESEARCH = [
    ['cobbles', 'Cobbled lanes', 8, 'Cottages house 50% more people'],
    ['guilds', 'Guild charters', 20, 'Markets earn twice as much'],
    ['coppice', 'Coppicing', 40, 'Workshops gain +75% per wild forest'],
    ['canvas', 'Waxed canvas', 70, 'Sails lift twice as much'],
    ['night', 'Night school', 120, 'Academies teach twice as much'],
    ['botany', 'Botany', 220, 'Park bonuses are 50% stronger'],
    ['zoning', 'Tall chimneys', 400, 'Cottages ignore workshops and forges'],
    ['crane', 'Tower cranes', 700, 'Building and upgrading cost 15% less'],
    ['trade', 'Trade winds', 1200, 'Skydocks earn three times as much'],
    ['temper', 'Tempered aether', 2000, 'Forges burn half as much income'],
    ['hollow', 'Hollow brick', 3500, 'All lift +30%'],
    ['symphony', 'Bronze choir', 6000, 'Bell combo can climb 15 higher'],
    ['glass', 'Storm glass', 10000, 'Squalls charge every building they hit'],
    ['ledger', 'Double ledgers', 18000, 'All gold doubled'],
    ['levity', 'Levity theorem', 40000, 'All lift doubled'],
    ['bourse', 'The Bourse', 100000, 'All gold tripled'],
  ].map(([id, n, cost, d]) => ({ id, n, cost, d }));
  const PERKS = [
    ['memory', 'Long memory', 1, 1.6, 99, 'All gold and insight +25% per level'],
    ['updraft', 'Kinder winds', 2, 1.8, 99, 'All lift +15% per level'],
    ['purse', 'Founders’ purse', 1, 2.5, 6, 'Start with ten times more gold per level'],
    ['foreman', 'Foreman', 3, 2.5, 3, 'Buys the cheapest upgrade for you, faster per level'],
    ['ringer', 'Bell ringer', 3, 2, 5, 'Bell combo never falls below 5 per level'],
    ['whales', 'Whale song', 2, 2, 4, 'Whales come sooner and give 25% more per level'],
    ['archive', 'City archive', 4, 2.2, 5, 'Start with 3 research topics known per level'],
    ['shores', 'Wider shores', 5, 5, 2, 'Start with one more ring of land per level'],
    ['seeds', 'Skystone seeds', 4, 2.5, 3, 'One more skystone near the centre per level'],
  ].map(([id, n, cost, grow, max, d]) => ({ id, n, cost, grow, max, d }));
  const CHARTERS = [
    { id: 'open', n: 'Open sky', mult: 1, d: 'No conditions.' },
    {
      id: 'quiet',
      n: 'The quiet charter',
      mult: 1.5,
      d: 'There is no bell.',
      reward: 'Bell combo can climb 10 higher',
    },
    {
      id: 'tempest',
      n: 'The tempest charter',
      mult: 1.5,
      d: 'Squalls come three times as often, three lanes wide.',
      reward: 'Sails lift 50% more',
    },
    {
      id: 'small',
      n: 'The small charter',
      mult: 1.75,
      d: 'You cannot claim land.',
      reward: 'Land costs half',
    },
    {
      id: 'barter',
      n: 'The barter charter',
      mult: 1.75,
      d: 'No markets and no skydocks.',
      reward: 'All gold +50%',
    },
    {
      id: 'idle',
      n: 'The idlers’ charter',
      mult: 1.5,
      d: 'Every workplace needs twice the workers.',
      reward: 'Cottages house 50% more people',
    },
    {
      id: 'leaden',
      n: 'The leaden charter',
      mult: 2,
      d: 'Launching needs twice the lift.',
      reward: 'All lift +25%',
    },
    {
      id: 'home',
      n: 'The last charter',
      mult: 3,
      d: 'Lift a city weighing 80K. Launching needs twice the lift.',
      reward: 'An ending',
    },
  ];

  const key = (q, r) => q + ',' + r;
  const dist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  const steps = lv => (lv < 10 ? 0 : lv < 25 ? 1 : 1 + Math.floor(lv / 25)); // milestones at 10, 25, 50, 75, ...
  const nextStep = lv => (lv < 10 ? 10 : lv < 25 ? 25 : (Math.floor(lv / 25) + 1) * 25);
  const perk = (S, id) => S.perks[id] || 0;

  function rng(seed) {
    // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function newGame(seed = (Math.random() * 2 ** 32) >>> 0) {
    const S = {
      v: 1,
      seed,
      stardust: 0,
      totalDust: 0,
      perks: {},
      sealed: {},
      cities: [],
      aloft: 0,
      won: false,
      foremanOn: true,
      played: 0,
    };
    return found(S, 'open');
  }

  function found(S, charter) {
    const R = rng(S.seed + S.aloft * 7919);
    const deck = [
      'forest',
      'forest',
      'forest',
      'forest',
      'hill',
      'hill',
      'pond',
      'pond',
      'skystone',
      ...Array(9).fill('meadow'),
    ];
    for (let i = 0; i < perk(S, 'seeds'); i++) deck[deck.length - 1 - i] = 'skystone';
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    S.tiles = {};
    const start = 2 + perk(S, 'shores');
    for (let q = -MAX_R; q <= MAX_R; q++)
      for (let r = -MAX_R; r <= MAX_R; r++) {
        const d = dist(q, r);
        if (d > MAX_R) continue;
        const x = R();
        const t =
          d === 0
            ? 'meadow'
            : d <= 2
              ? deck.pop()
              : x < 0.22
                ? 'forest'
                : x < 0.35
                  ? 'hill'
                  : x < 0.44
                    ? 'pond'
                    : x < 0.48
                      ? 'skystone'
                      : 'meadow';
        S.tiles[key(q, r)] = { q, r, t, owned: d <= start, b: null, lv: 0, spent: 0, broken: 0, charged: 0 };
      }
    Object.assign(S, {
      phase: 'run',
      charter,
      time: 0,
      gold: 30 * 10 ** perk(S, 'purse'),
      insight: 0,
      land: 0,
      open: 0,
      research: {},
      combo: 5 * perk(S, 'ringer'),
      sinceRing: 0,
      frenzy: 0,
      updraft: 0,
      whale: null,
      nextWhale: 60,
      storm: null,
      nextStorm: 240,
      foremanT: 0,
    });
    RESEARCH.slice(0, 3 * perk(S, 'archive')).forEach(r => (S.research[r.id] = 1));
    return S;
  }

  const tilesOf = S => Object.values(S.tiles);
  const around = (S, t) => HEX.map(([a, b]) => S.tiles[key(t.q + a, t.r + b)]);
  const count = (S, b) => tilesOf(S).reduce((n, t) => n + (t.b === b), 0);

  // Every bonus on a tile, as [label, value] pairs, so the interface can show exactly what the rules use.
  function bonuses(S, t) {
    const out = [],
      n = around(S, t),
      has = S.research;
    const num = f => n.filter(x => x && x.owned && f(x)).length;
    const add = (label, c, v) => {
      if (c) out.push([c > 1 ? `${c} × ${label}` : label, c * v]);
    };
    const is =
      (...bs) =>
      x =>
        bs.includes(x.b);
    const wild = ter => x => !x.b && x.t === ter;
    switch (t.b) {
      case 'cottage':
        add(
          'pond',
          num(x => x.t === 'pond'),
          0.25,
        );
        add('wild forest', num(wild('forest')), 0.1);
        if (!has.zoning) add('smoke', num(is('workshop', 'forge')), -0.25);
        break;
      case 'market':
        add('cottage', num(is('cottage')), 0.35);
        add('rival market', num(is('market')), -0.3);
        break;
      case 'workshop':
        add('wild forest', num(wild('forest')), has.coppice ? 0.75 : 0.5);
        add('bare hill', num(wild('hill')), 0.3);
        break;
      case 'academy':
        add('kind of neighbour', new Set(n.filter(x => x && x.b).map(x => x.b)).size, 0.2);
        break;
      case 'sail':
        add('open side', n.filter(x => !x || !x.owned || !x.b).length, 0.2);
        break;
      case 'dock':
        add('supplier', num(is('market', 'workshop')), 0.4);
        break;
      case 'forge':
        add('academy or workshop', num(is('academy', 'workshop')), 0.35);
        break;
    }
    if (t.b !== 'park' && t.b !== 'spire')
      for (const x of n)
        if (x && x.b === 'park' && S.time >= x.broken)
          out.push(['park', (0.18 + 0.02 * x.lv) * (has.botany ? 1.5 : 1)]);
    let amp = 1;
    for (const x of n) if (x && x.b === 'spire' && S.time >= x.broken) amp += 0.45 + 0.05 * x.lv;
    const mult =
      Math.max(0.1, 1 + amp * out.reduce((s, x) => s + x[1], 0)) *
      (t.t === 'skystone' ? 2 : 1) *
      (t.t === 'hill' && t.b === 'sail' ? 1.5 : 1);
    return { list: out, amp, mult };
  }

  function comboCap(S) {
    return 25 + (S.research.symphony ? 15 : 0) + (S.sealed.quiet ? 10 : 0);
  }

  function compute(S) {
    const has = S.research,
      seal = S.sealed,
      per = {};
    let pop = 0,
      jobs = 0,
      gold = 0,
      insight = 0,
      lift = 0,
      weight = 0,
      forges = 0;
    for (const t of tilesOf(S)) {
      if (!t.owned) continue;
      weight += 2;
      if (!t.b) continue;
      const d = B[t.b],
        ms = steps(t.lv);
      weight += d.w * t.lv * 1.5 ** ms;
      if (S.time < t.broken) {
        per[key(t.q, t.r)] = { broken: true };
        continue;
      }
      const f = t.lv * 2 ** ms * bonuses(S, t).mult * (S.time < t.charged ? 2 : 1);
      const o = (per[key(t.q, t.r)] = {});
      if (d.pop) pop += o.pop = d.pop * f * (has.cobbles ? 1.5 : 1) * (seal.idle ? 1.5 : 1);
      jobs += d.jobs * t.lv * 1.5 ** ms * (S.charter === 'idle' ? 2 : 1);
      if (d.gold)
        o.gold =
          d.gold * f * (t.b === 'market' && has.guilds ? 2 : 1) * (t.b === 'dock' && has.trade ? 3 : 1);
      if (d.insight) o.insight = d.insight * f * (has.night ? 2 : 1);
      if (d.lift)
        o.lift = d.lift * f * (t.b === 'sail' ? (has.canvas ? 2 : 1) * (seal.tempest ? 1.5 : 1) : 1);
      if (t.b === 'forge') forges++;
    }
    const staff = jobs ? Math.min(1, pop / jobs) : 1;
    const all =
      (1 + 0.25 * perk(S, 'memory')) *
      (1 + 0.05 * S.aloft) *
      (1 + 0.02 * S.combo) *
      (S.time < S.frenzy ? 5 : 1);
    const goldMult =
      all *
      (has.ledger ? 2 : 1) *
      (has.bourse ? 3 : 1) *
      1.1 ** S.open *
      (seal.barter ? 1.5 : 1) *
      (has.temper ? 0.96 : 0.92) ** forges;
    const liftMult =
      (1 + 0.15 * perk(S, 'updraft')) *
      (has.hollow ? 1.3 : 1) *
      (has.levity ? 2 : 1) *
      (seal.leaden ? 1.25 : 1) *
      (S.time < S.updraft ? 1.5 : 1);
    for (const k in per) {
      const o = per[k],
        s = B[S.tiles[k].b].jobs ? staff : 1;
      if (o.gold) gold += o.gold *= s * goldMult;
      if (o.insight) insight += o.insight *= s * all;
      if (o.lift) lift += o.lift *= s * liftMult;
    }
    const need = weight * (S.charter === 'leaden' || S.charter === 'home' ? 2 : 1);
    const mult = CHARTERS.find(c => c.id === S.charter).mult;
    const minWeight = S.charter === 'home' ? FINAL_WEIGHT : Math.round(MIN_WEIGHT * 1.35 ** S.aloft);
    const dust = Math.floor((weight / MIN_WEIGHT) ** 0.8 * mult);
    return {
      per,
      pop,
      jobs,
      staff,
      gold,
      insight,
      lift,
      weight,
      need,
      ratio: lift / need,
      dust,
      minWeight,
      ready: lift >= need && weight >= minWeight,
    };
  }

  const discount = S => (S.research.crane ? 0.85 : 1);
  const buildCost = (S, b) => Math.ceil(B[b].cost * B[b].grow ** count(S, b) * discount(S));
  const upCost = (S, t, n = 1) => {
    const d = B[t.b];
    return Math.ceil(((d.cost * 0.7 * d.ug ** t.lv * (d.ug ** n - 1)) / (d.ug - 1)) * discount(S));
  };
  const landCost = S => Math.ceil(60 * 1.25 ** S.land * (S.sealed.small ? 0.5 : 1));
  const openCost = S => Math.ceil(50 * 2 ** S.open);
  const perkCost = (S, p) => Math.ceil(p.cost * p.grow ** perk(S, p.id));

  // Returns '' when allowed, or the reason it is not.
  function cannotBuild(S, t, b) {
    if (!t || !t.owned) return 'Claim this land first';
    if (t.b) return 'Already built on';
    if (S.charter === 'barter' && (b === 'market' || b === 'dock')) return 'Your charter forbids it';
    if (b === 'dock' && t.t !== 'pond') return 'A skydock needs a pond';
    if (b !== 'dock' && t.t === 'pond') return 'Only a skydock fits on a pond';
    return '';
  }
  function cannotClaim(S, t) {
    if (!t || t.owned) return 'Already yours';
    if (S.charter === 'small') return 'Your charter forbids it';
    if (!around(S, t).some(x => x && x.owned)) return 'Too far from the city';
    return '';
  }
  function pay(S, c) {
    if (S.gold < c) return false;
    S.gold -= c;
    return true;
  }

  function build(S, t, b) {
    const c = buildCost(S, b);
    if (cannotBuild(S, t, b) || !pay(S, c)) return false;
    Object.assign(t, { b, lv: 1, spent: c, broken: 0, charged: 0 });
    return true;
  }
  function upgrade(S, t, n = 1) {
    if (!t.b) return false;
    const c = upCost(S, t, n);
    if (!pay(S, c)) return false;
    t.lv += n;
    t.spent += c;
    return true;
  }
  function affordable(S, t) {
    let n = 0;
    while (n < 500 && upCost(S, t, n + 1) <= S.gold) n++;
    return n;
  }
  function demolish(S, t) {
    S.gold += t.spent * 0.6;
    Object.assign(t, { b: null, lv: 0, spent: 0, broken: 0, charged: 0 });
  }
  function claim(S, t) {
    if (cannotClaim(S, t) || !pay(S, landCost(S))) return false;
    t.owned = true;
    S.land++;
    return true;
  }
  function study(S, id) {
    const r = RESEARCH.find(x => x.id === id),
      c = r ? r.cost : openCost(S);
    if (S.insight < c || S.research[id]) return false;
    S.insight -= c;
    if (r) S.research[id] = 1;
    else S.open++;
    return true;
  }
  function buyPerk(S, id) {
    const p = PERKS.find(x => x.id === id),
      c = perkCost(S, p);
    if (S.stardust < c || perk(S, id) >= p.max) return false;
    S.stardust -= c;
    S.perks[id] = perk(S, id) + 1;
    return true;
  }
  // Preview: what the whole city would produce with b on t.
  function preview(S, t, b) {
    const old = [t.b, t.lv];
    t.b = b;
    t.lv = 1;
    const c = compute(S);
    [t.b, t.lv] = old;
    return c;
  }

  // err: seconds between the strike and the nearest beat.
  function ring(S, err) {
    if (S.charter === 'quiet') return null;
    const good = Math.abs(err) <= BEAT_WINDOW;
    if (!good) {
      S.combo = Math.max(5 * perk(S, 'ringer'), Math.floor(S.combo * 0.6));
      return { good, gold: 0 };
    }
    S.combo = Math.min(comboCap(S), S.combo + 1);
    S.sinceRing = 0;
    const gold = (1 + compute(S).gold * 0.1) * (1 + S.combo * 0.1);
    S.gold += gold;
    return { good, gold };
  }

  function hail(S, roll = Math.random()) {
    if (!S.whale) return null;
    S.whale = null;
    const c = compute(S),
      g = 1 + 0.25 * perk(S, 'whales');
    if (roll < 0.4) {
      const v = (50 + c.gold * 90) * g;
      S.gold += v;
      return { kind: 'gold', v };
    }
    if (roll < 0.65) {
      S.frenzy = S.time + 20 * g;
      return { kind: 'frenzy', v: 20 * g };
    }
    if (roll < 0.85 && c.insight) {
      const v = (2 + c.insight * 120) * g;
      S.insight += v;
      return { kind: 'insight', v };
    }
    S.updraft = S.time + 30 * g;
    return { kind: 'updraft', v: 30 * g };
  }

  const inLane = (t, l) => [t.q, t.r, t.q + t.r][l.axis] === l.at;
  function repair(S, t) {
    if (S.time < t.broken) {
      t.broken = 0;
      return true;
    }
    return false;
  }

  // Advance dt seconds. Returns events for the interface. Whales and squalls only come while someone is watching.
  function step(S, dt, live = true, rand = Math.random) {
    const ev = [];
    if (S.phase !== 'run') return ev;
    S.time += dt;
    S.played += dt;
    const c = compute(S);
    S.gold += c.gold * dt;
    S.insight += c.insight * dt;
    S.sinceRing += dt;
    const floor = 5 * perk(S, 'ringer');
    if (S.charter === 'quiet') S.combo = 0;
    else if (S.combo < floor) S.combo = floor;
    else if (S.sinceRing > BEAT * 2.5) {
      S.sinceRing -= BEAT;
      S.combo = Math.max(floor, S.combo - 1);
    }

    if (S.foremanOn && perk(S, 'foreman') && (S.foremanT += dt) > [0, 2, 0.6, 0.15][perk(S, 'foreman')]) {
      S.foremanT = 0;
      const best = tilesOf(S)
        .filter(t => t.b)
        .sort((a, b) => upCost(S, a) - upCost(S, b))[0];
      if (best) upgrade(S, best);
    }
    if (!live) return ev;

    if (S.whale) {
      if (S.time > S.whale.until) S.whale = null;
    } else if (S.time > S.nextWhale) {
      S.whale = { until: S.time + 22, side: rand() < 0.5 ? 1 : -1, from: S.time };
      S.nextWhale = S.time + (80 + rand() * 80) / (1 + 0.25 * perk(S, 'whales'));
      ev.push({ e: 'whale' });
    }
    if (!S.storm && S.time > S.nextStorm - STORM_WARN && tilesOf(S).filter(t => t.b).length >= 8) {
      const axis = Math.floor(rand() * 3),
        mid = Math.floor(rand() * 5) - 2;
      const lanes = (S.charter === 'tempest' ? [mid - 1, mid, mid + 1] : [mid]).map(at => ({ axis, at }));
      S.storm = { hit: S.time + STORM_WARN, lanes };
      ev.push({ e: 'forecast' });
    }
    if (S.storm && S.time >= S.storm.hit) {
      let broke = 0,
        charged = 0;
      for (const t of tilesOf(S))
        if (t.b && S.storm.lanes.some(l => inLane(t, l))) {
          if (t.b === 'sail' || S.research.glass) {
            t.charged = S.time + HIT_TIME;
            charged++;
          } else {
            t.broken = S.time + HIT_TIME;
            broke++;
          }
        }
      ev.push({ e: 'strike', broke, charged, lanes: S.storm.lanes });
      S.storm = null;
      S.nextStorm = S.time + (170 + rand() * 90) / (S.charter === 'tempest' ? 3 : 1);
    }
    return ev;
  }

  function ascend(S, name) {
    const c = compute(S);
    if (S.phase !== 'run' || !c.ready) return null;
    const first = S.charter !== 'open' && !S.sealed[S.charter];
    S.stardust += c.dust;
    S.totalDust += c.dust;
    S.aloft++;
    if (S.charter !== 'open') S.sealed[S.charter] = 1;
    if (S.charter === 'home') S.won = true;
    S.cities.push({
      name,
      w: Math.round(c.weight),
      tiles: tilesOf(S)
        .filter(t => t.owned)
        .map(t => [t.q, t.r, t.t, t.b, t.lv]),
    });
    if (S.cities.length > 12) S.cities.shift();
    S.phase = 'between';
    return { dust: c.dust, weight: c.weight, first };
  }
  const chartersOpen = S =>
    CHARTERS.filter(
      c => c.id !== 'home' || CHARTERS.every(x => x.id === 'open' || x.id === 'home' || S.sealed[x.id]),
    );

  function offline(S, seconds) {
    const s = Math.min(seconds, 8 * 3600),
      g0 = S.gold,
      i0 = S.insight;
    if (s < 30 || S.phase !== 'run') return null;
    S.frenzy = S.updraft = 0;
    S.whale = S.storm = null;
    S.combo = 5 * perk(S, 'ringer');
    const c = compute(S);
    S.gold += c.gold * s * 0.5;
    S.insight += c.insight * s * 0.5;
    return { s, gold: S.gold - g0, insight: S.insight - i0 };
  }

  const api = {
    B,
    TERRAIN,
    RESEARCH,
    PERKS,
    CHARTERS,
    HEX,
    MAX_R,
    BEAT,
    BEAT_WINDOW,
    FINAL_WEIGHT,
    key,
    dist,
    steps,
    nextStep,
    perk,
    rng,
    newGame,
    found,
    tilesOf,
    around,
    count,
    bonuses,
    comboCap,
    compute,
    buildCost,
    upCost,
    landCost,
    openCost,
    perkCost,
    cannotBuild,
    cannotClaim,
    build,
    upgrade,
    affordable,
    demolish,
    claim,
    study,
    buyPerk,
    preview,
    ring,
    hail,
    inLane,
    repair,
    step,
    ascend,
    chartersOpen,
    offline,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sim = api;
})(this);
