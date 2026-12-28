// Angle of Repose: all rules, no DOM. Loaded as a classic script in the page and by test.js in node.
(function (root) {
  'use strict';

  const LEVERS = {
    polish: {
      name: 'Finer glass',
      base: 10,
      grow: 1.28,
      desc: 'Each slip is worth more. Doubles every 10 levels.',
    },
    trickle: {
      name: 'Trickle',
      base: 40,
      grow: 1.42,
      max: 60,
      desc: 'Drops grains at random, day and night.',
    },
    hand: {
      name: 'Deep hands',
      base: 120,
      grow: 1.75,
      max: 30,
      desc: 'Hold 2 more grains and gather them faster.',
    },
    momentum: {
      name: 'Momentum',
      base: 300,
      grow: 1.9,
      desc: 'Every slip in a slide raises the pay of the next one by more.',
    },
  };
  const TABLE_COST = [1500, 2.5e5, 5e7, 3e10, 3e13]; // 5 -> 7 -> 9 -> 11 -> 13 -> 15
  const MONUMENTS = {
    pillar: {
      name: 'Pillar',
      base: 400,
      grow: 2.1,
      desc: 'Stands firm. Grains thrown at it bounce back, so slides run longer.',
    },
    bell: {
      name: 'Bell',
      base: 2500,
      grow: 2.5,
      desc: 'When it slips it rings, adding 4 extra steps of momentum.',
    },
    spring: {
      name: 'Spring',
      base: 1.5e4,
      grow: 2.8,
      desc: 'Lifts a grain into its own tile every 4 seconds. Its slides pay like your own.',
    },
    well: {
      name: 'Well',
      base: 2e5,
      grow: 3,
      desc: 'Swallows grains. Each one pays 5 slips at the current momentum.',
    },
    dam: {
      name: 'Dam',
      base: 4e6,
      grow: 3.2,
      desc: 'Holds three times the sand, then lets it all go at once.',
    },
  };
  const UPGRADES = [
    {
      id: 'patience',
      name: 'Patience',
      cost: 3e3,
      desc: 'The Trickle avoids tiles on the brink. You can switch this off.',
    },
    {
      id: 'wet',
      name: 'Wet sand',
      cost: 2.5e4,
      desc: 'Tiles on the brink hold twice as long before they crumble.',
    },
    {
      id: 'undertow',
      name: 'Undertow',
      cost: 2e5,
      desc: 'Grains that fall off the table pay half a slip each.',
    },
    { id: 'echo', name: 'Long echo', cost: 2e6, desc: 'Bells add 10 steps of momentum in place of 4.' },
    {
      id: 'wind',
      name: 'Second wind',
      cost: 3e7,
      desc: 'A slide longer than twice the number of tiles refills your hand.',
    },
    { id: 'steady', name: 'Steady favour', cost: 5e8, desc: 'A missed omen costs 2 favour, not all of it.' },
    { id: 'kiln', name: 'The kiln', cost: 2e10, desc: 'All glass ×5.' },
    { id: 'choir', name: 'Choir', cost: 5e12, desc: 'All glass +25% for every bell on the table.' },
  ];
  const PERKS = [
    { id: 'memory', name: 'Memory of glass', cost: 1, grow: 3, max: 99, desc: 'All glass ×2.' },
    {
      id: 'sight',
      name: 'Foresight',
      cost: 2,
      grow: 4,
      max: 3,
      desc: 'See further into a slide before you start it: 6 steps, 16 steps, then all of it.',
    },
    {
      id: 'found',
      name: 'Foundations',
      cost: 4,
      max: 1,
      desc: 'Monuments survive the tide and return to your tray.',
    },
    {
      id: 'shores',
      name: 'Other shores',
      cost: 5,
      max: 1,
      desc: 'After a tide, choose where to set the table. Sand falls differently elsewhere.',
    },
    {
      id: 'heir',
      name: 'Heirloom table',
      cost: 3,
      grow: 5,
      max: 3,
      desc: 'Begin with a table one size larger.',
    },
    { id: 'rain', name: 'Sand rain', cost: 3, grow: 2.5, max: 6, desc: 'Trickle runs 40% faster.' },
    {
      id: 'steward',
      name: 'Steward',
      cost: 6,
      max: 1,
      desc: 'Buys Finer glass and Trickle for you when they cost under a tenth of your glass.',
    },
    {
      id: 'night',
      name: 'Night watch',
      cost: 6,
      max: 1,
      desc: 'Away earnings are full, for up to 24 hours (otherwise half, for 8).',
    },
    { id: 'grip', name: 'Firm shore', cost: 8, max: 1, desc: 'Tiles on the brink hold twice as long.' },
    { id: 'diver', name: 'Pearl diver', cost: 10, grow: 3, max: 5, desc: 'Tides leave 25% more pearls.' },
    { id: 'faith', name: 'Old faith', cost: 15, max: 1, desc: 'Favour is worth twice as much.' },
    { id: 'sea', name: 'Let it all go', cost: 600, max: 1, desc: 'Give the table to the sea.' },
  ];
  const SHORES = {
    still: {
      name: 'Stillwater',
      pearls: 1,
      cap: 4,
      off: [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ],
      desc: 'Four grains topple a tile, one to each side.',
      keep: 'Hands gather 50% faster, always.',
    },
    wind: {
      name: 'Crosswind',
      pearls: 1.4,
      cap: 4,
      off: [
        [1, 0],
        [2, 0],
        [0, 1],
        [0, -1],
      ],
      desc: 'The wind blows right. Nothing falls to the left, and one grain is carried two tiles.',
      keep: 'Trickle runs 50% faster, always.',
    },
    wheel: {
      name: 'Pinwheel',
      pearls: 1.8,
      cap: 4,
      off: [
        [1, 2],
        [-2, 1],
        [-1, -2],
        [2, -1],
      ],
      desc: 'Grains leap like chess knights, always turning the same way.',
      keep: 'Bells ring twice as hard, always.',
    },
    deep: {
      name: 'Deepwater',
      pearls: 2.5,
      cap: 8,
      off: [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ],
      desc: 'Tiles hold twice the sand and burst in all eight directions.',
      keep: 'All glass ×3, always.',
    },
  };
  const KEEP_AT = 15; // pearls in one tide that earn a shore's keepsake
  const TIDE_AT = 3e9;
  const OMEN_TIME = 90;

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rnd = n => Math.floor(Math.random() * n);

  function freshRun(s) {
    s.glass = 0;
    s.run = 0;
    s.t = 0;
    s.best = 0;
    s.avg = 6;
    s.idle = 0;
    s.rate = 0;
    s.size = 5 + 2 * (s.perk.heir || 0);
    s.lv = { polish: 0, trickle: 0, hand: 0, momentum: 0 };
    s.up = {};
    s.favour = 0;
    s.omen = null;
    s.omenT = 25;
    if (!s.perk.found) s.own = { pillar: 0, bell: 0, spring: 0, well: 0, dam: 0 };
    const n = s.size * s.size;
    s.mon = Array(n).fill('');
    s.h = Array.from({ length: n }, () => rnd(SHORES[s.shore].cap - 1));
    s.hand = 8;
    resetTransient(s);
    return s;
  }
  function resetTransient(s) {
    s.age = Array(s.size * s.size).fill(0);
    s.slip = null;
    s.ev = [];
    s.dropAcc = 0;
    s.springT = 0;
  }
  function fresh() {
    return freshRun({
      v: 1,
      total: 0,
      pearls: 0,
      pearlTotal: 0,
      tides: 0,
      perk: {},
      keep: {},
      shore: 'still',
      own: null,
      begun: true,
      patience: true,
      steward: true,
      bestEver: 0,
      omens: 0,
      seen: {},
      played: 0,
    });
  }

  // Saves drop transient fields; load() overlays onto a fresh state so older saves gain new fields.
  function save(s) {
    const { age, slip, ev, dropAcc, springT, ...keep } = s;
    // A slide cut off by saving leaves unstable tiles; they simply resume as a new slide on load.
    return JSON.stringify(keep);
  }
  function load(text) {
    const d = JSON.parse(text),
      s = fresh();
    if (
      !d ||
      d.v !== 1 ||
      !Array.isArray(d.h) ||
      d.h.length !== d.size * d.size ||
      d.mon.length !== d.h.length ||
      !Object.hasOwn(SHORES, d.shore)
    )
      throw Error('bad save');
    for (const k in d)
      s[k] = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) ? { ...s[k], ...d[k] } : d[k];
    // An imported file can hold anything, and a bad one would break the game on every later load.
    const base = fresh(),
      nums = o => Object.values(o).every(Number.isFinite);
    for (const k in base)
      if (k !== 'omen' && k !== 'slip' && (s[k] === null || typeof s[k] !== typeof base[k]))
        throw Error('bad save');
    if (
      ![5, 7, 9, 11, 13, 15].includes(s.size) ||
      !s.h.every(v => Number.isInteger(v) && v >= 0 && v < 100) ||
      !s.mon.every(m => m === '' || Object.hasOwn(MONUMENTS, m)) ||
      !nums(s.lv) ||
      !nums(s.own) ||
      !nums(s.perk) ||
      !drains(s)
    )
      throw Error('bad save');
    if (
      s.omen &&
      !(
        ['big', 'band', 'reach', 'spare', 'spill'].includes(s.omen.kind) &&
        Array.isArray(s.omen.cells) &&
        Number.isFinite(s.omen.t) &&
        Number.isFinite(s.omen.pay)
      )
    )
      s.omen = null;
    resetTransient(s);
    return s;
  }

  const capOf = (s, i) =>
    s.mon[i] === 'pillar' || s.mon[i] === 'well'
      ? Infinity
      : SHORES[s.shore].cap * (s.mon[i] === 'dam' ? 3 : 1);
  function target(s, i, o) {
    const x = (i % s.size) + o[0],
      y = Math.floor(i / s.size) + o[1];
    return x < 0 || y < 0 || x >= s.size || y >= s.size ? -1 : y * s.size + x;
  }
  const spots = s => s.mon.reduce((n, m) => (m && (n[m] = (n[m] || 0) + 1), n), {});

  const patienceOn = s => !!s.up.patience && s.patience;
  const trickleRate = s =>
    Math.min(30, s.lv.trickle * 0.35 * (1 + 0.4 * (s.perk.rain || 0)) * (s.keep.wind ? 1.5 : 1));
  const handCap = s => 8 + 2 * s.lv.hand;
  const handRate = s => (1 + 0.25 * s.lv.hand) * (s.keep.still ? 1.5 : 1);
  const momentum = s => 0.08 + 0.03 * s.lv.momentum;
  const brinkTime = s => 15 * (s.up.wet ? 2 : 1) * (s.perk.grip ? 2 : 1);
  const favourMult = s => 1 + s.favour * (s.perk.faith ? 0.2 : 0.1);
  function value(s) {
    return (
      (1 + s.lv.polish) *
      2 ** Math.floor(s.lv.polish / 10) *
      2 ** (s.perk.memory || 0) *
      favourMult(s) *
      (s.up.kiln ? 5 : 1) *
      (s.up.choir ? 1 + 0.25 * (spots(s).bell || 0) : 1) *
      (s.keep.deep ? 3 : 1) *
      (s.perk.sea ? 10 : 1)
    );
  }

  function leverCost(s, id) {
    return LEVERS[id].base * LEVERS[id].grow ** s.lv[id];
  }
  function tableCost(s) {
    return TABLE_COST[(s.size - 5) / 2];
  } // undefined at full size
  function monCost(s, id) {
    return MONUMENTS[id].base * MONUMENTS[id].grow ** s.own[id];
  }
  function perkCost(s, id) {
    const p = PERKS.find(p => p.id === id),
      n = s.perk[id] || 0;
    return n >= p.max ? Infinity : Math.floor(p.cost * (p.grow || 1) ** n);
  }
  function pay(s, c) {
    if (!(s.glass >= c)) return false;
    s.glass -= c;
    return true;
  }
  function buyLever(s, id) {
    return s.lv[id] < (LEVERS[id].max || Infinity) && pay(s, leverCost(s, id)) && (s.lv[id]++, true);
  }
  function buyMon(s, id) {
    return pay(s, monCost(s, id)) && (s.own[id]++, true);
  }
  function buyUp(s, id) {
    return !s.up[id] && pay(s, UPGRADES.find(u => u.id === id).cost) && (s.up[id] = true);
  }
  function buyPerk(s, id) {
    const c = perkCost(s, id);
    if (s.pearls < c) return false;
    s.pearls -= c;
    s.perk[id] = (s.perk[id] || 0) + 1;
    return true;
  }
  function buyTable(s) {
    if (s.slip || !pay(s, tableCost(s))) return false;
    const a = s.size,
      b = a + 2,
      h = Array.from({ length: b * b }, () => rnd(SHORES[s.shore].cap - 1)),
      mon = Array(b * b).fill('');
    for (let i = 0; i < a * a; i++) {
      const j = (Math.floor(i / a) + 1) * b + (i % a) + 1;
      h[j] = s.h[i];
      mon[j] = s.mon[i];
    }
    s.size = b;
    s.h = h;
    s.mon = mon;
    s.age = Array(b * b).fill(0);
    if (s.omen) {
      s.omen = null;
      s.omenT = 5;
    } // marked tiles no longer point at the same place
    return true;
  }

  // A slide is guaranteed to end only if every tile can pass sand, step by step, to an edge or a well.
  function drains(s) {
    const n = s.size * s.size,
      ok = Array(n).fill(false),
      off = SHORES[s.shore].off;
    for (let grew = true; grew;) {
      grew = false;
      for (let i = 0; i < n; i++)
        if (
          !ok[i] &&
          s.mon[i] !== 'pillar' &&
          (s.mon[i] === 'well' ||
            off.some(o => {
              const t = target(s, i, o);
              return t < 0 || ok[t];
            }))
        )
          ok[i] = grew = true;
    }
    return ok.every((v, i) => v || s.mon[i] === 'pillar');
  }
  // Returns '' on success, or the reason it could not be done.
  function place(s, i, id) {
    if (s.slip) return 'Wait for the slide to settle.';
    if (s.mon[i] === id) {
      s.mon[i] = '';
      s.h[i] = Math.min(s.h[i], SHORES[s.shore].cap - 1);
      s.age[i] = 0;
      return '';
    }
    if (s.mon[i]) return 'Something already stands there.';
    if (s.own[id] <= (spots(s)[id] || 0)) return 'None left in the tray.';
    s.mon[i] = id;
    if (!drains(s)) {
      s.mon[i] = '';
      return 'That would trap the sand. Every tile needs a way out.';
    }
    if (id === 'pillar' || id === 'well') s.h[i] = 0;
    s.age[i] = 0;
    return '';
  }

  // One simultaneous step: every overfull tile throws its sand. Shared by the live slide and the preview.
  function step(s, h, on) {
    const off = SHORES[s.shore].off,
      hot = [];
    for (let i = 0; i < h.length; i++) if (h[i] >= capOf(s, i)) hot.push(i);
    for (const i of hot) {
      const k = s.mon[i] === 'dam' ? 3 : 1;
      h[i] -= off.length * k;
      on && on.topple(i, k);
      for (const o of off) {
        const t = target(s, i, o);
        if (t >= 0 && s.mon[t] === 'pillar') {
          h[i] += k;
          on && on.grain(i, i, k, o);
        } else if (t >= 0 && s.mon[t] === 'well') on && on.grain(i, t, k, o);
        else {
          if (t >= 0) h[t] += k;
          on && on.grain(i, t, k, o);
        }
      }
    }
    return hot.length;
  }
  const sightDepth = s => [2, 6, 16, Infinity][s.perk.sight || 0];
  function preview(s, i, depth = sightDepth(s)) {
    const h = s.h.slice(),
      hit = new Set();
    let n = 0,
      w = 0,
      spill = 0;
    if (capOf(s, i) === Infinity) return { n, hit, spill, more: false };
    h[i]++;
    const on = {
      topple(j, k) {
        n += k;
        hit.add(j);
      },
      grain(a, b, k) {
        if (b < 0) spill += k;
      },
    };
    while (w < depth && step(s, h, on)) w++;
    return { n, hit, spill, more: h.some((v, j) => v >= capOf(s, j)) };
  }

  function earn(s, g) {
    s.glass += g;
    s.run += g;
    s.total += g;
  }
  function addGrain(s, i, by) {
    s.h[i]++;
    s.age[i] = 0;
    s.ev.push({ type: 'drop', i, by });
    if (!s.slip && s.h[i] >= capOf(s, i))
      s.slip = { by, n: 0, m: 0, pay: 0, hit: new Set(), spill: 0, bells: 0, waves: 0, wait: 0 };
  }
  function drop(s, i) {
    if (!s.begun || s.hand < 1 || capOf(s, i) === Infinity) return false;
    s.hand--;
    addGrain(s, i, 'hand');
    return true;
  }

  function runWave(s) {
    const p = s.slip,
      mine = p.by === 'trickle' ? 0.5 : 1,
      V = value(s) * mine,
      mom = momentum(s);
    const worth = () => V * (1 + p.m * mom);
    const moved = step(s, s.h, {
      topple(i, k) {
        p.pay += worth() * k;
        p.n += k;
        p.m += k;
        p.hit.add(i);
        s.age[i] = 0;
        if (s.mon[i] === 'bell') {
          p.bells++;
          p.m += (s.up.echo ? 10 : 4) * (s.keep.wheel ? 2 : 1);
        }
        s.ev.push({ type: 'topple', i, k, m: p.m, bell: s.mon[i] === 'bell' });
      },
      grain(i, t, k, o) {
        if (t >= 0 && s.mon[t] === 'well') p.pay += worth() * 5 * k;
        if (t < 0) {
          p.spill += k;
          if (s.up.undertow) p.pay += worth() * 0.5 * k;
        }
        s.ev.push({ type: 'grain', i, t, k, o });
      },
    });
    p.waves++;
    // Long slides speed up, so a huge one stays a few seconds long.
    p.wait = Math.max(0.02, 0.11 * 0.965 ** p.waves);
    return moved;
  }
  function endSlip(s) {
    const p = s.slip;
    s.slip = null;
    earn(s, p.pay);
    s.best = Math.max(s.best, p.n);
    s.bestEver = Math.max(s.bestEver, p.n);
    if (p.by !== 'trickle') s.avg += (p.n - s.avg) * 0.12;
    if (p.by === 'hand' && s.up.wind && p.n > 2 * s.size * s.size) s.hand = Math.max(s.hand, handCap(s));
    s.ev.push({ type: 'end', ...p });
    if (s.omen && p.by !== 'trickle' && omenMet(s.omen, p)) {
      const g = s.omen.pay * favourMult(s);
      s.favour = Math.min(20, s.favour + 1);
      s.omens++;
      earn(s, g);
      s.ev.push({ type: 'omen', ok: true, pay: g });
      s.omen = null;
      s.omenT = 6;
    }
    return p;
  }

  function omenMet(o, p) {
    if (o.kind === 'big') return p.n >= o.a;
    if (o.kind === 'band') return p.n >= o.a && p.n <= o.b;
    if (o.kind === 'reach') return o.cells.every(c => p.hit.has(c));
    if (o.kind === 'spare') return p.n >= o.a && !o.cells.some(c => p.hit.has(c));
    return p.spill >= o.a; // spill
  }
  function newOmen(s) {
    const kind = ['big', 'band', 'reach', 'spare', 'spill'][rnd(5)],
      A = Math.max(4, s.avg);
    const free = s.h
      .map((_, i) => i)
      .filter(i => capOf(s, i) < Infinity)
      .sort(() => Math.random() - 0.5);
    const o = { kind, t: OMEN_TIME, cells: [] };
    if (kind === 'big') o.a = Math.ceil(A * (1.4 + 0.05 * s.favour));
    if (kind === 'band') {
      o.a = Math.max(3, Math.floor(A * 0.75));
      o.b = o.a + Math.max(2, Math.ceil(A * (0.5 - 0.012 * s.favour)));
    }
    if (kind === 'reach') o.cells = free.slice(0, 2 + (s.favour > 4) + (s.favour > 11));
    if (kind === 'spare') {
      o.a = Math.max(3, Math.ceil(A * 0.6));
      o.cells = free.slice(0, 1);
    }
    if (kind === 'spill') o.a = Math.max(3, Math.ceil(A * 0.45));
    // Worth a few typical slides at the time it appears.
    o.pay = ((4 * value(s)) / favourMult(s)) * (A + (momentum(s) * A * A) / 2);
    return o;
  }

  function tick(s, dt) {
    if (!s.begun) return;
    const before = s.run;
    let byHand = 0;
    s.t += dt;
    s.played += dt;
    s.hand = Math.max(s.hand, Math.min(handCap(s), s.hand + handRate(s) * dt));

    if (!s.slip && s.h.some((v, i) => v >= capOf(s, i)))
      s.slip = { by: 'trickle', n: 0, m: 0, pay: 0, hit: new Set(), spill: 0, bells: 0, waves: 0, wait: 0 };
    if (s.slip) {
      s.slip.wait -= dt;
      while (s.slip && s.slip.wait <= 0) {
        const debt = s.slip.wait;
        if (!runWave(s)) {
          const p = endSlip(s);
          if (p.by === 'hand') byHand = s.run - before;
        } else s.slip.wait += debt;
      }
    } else {
      // The world holds its breath during a slide, so everything automatic lives here.
      s.springT += dt;
      if (s.springT >= 4) {
        s.springT = 0;
        s.mon.forEach((m, i) => {
          if (m === 'spring') addGrain(s, i, 'spring');
        });
      }
      s.dropAcc = Math.min(3, s.dropAcc + trickleRate(s) * dt);
      while (s.dropAcc >= 1 && !s.slip) {
        s.dropAcc--;
        const spare = patienceOn(s) ? 1 : 0,
          can = [];
        for (let i = 0; i < s.h.length; i++) {
          const c = capOf(s, i);
          if (c < Infinity && s.h[i] < c - spare) can.push(i);
        }
        if (can.length) addGrain(s, can[rnd(can.length)], 'trickle');
      }
      const hold = brinkTime(s);
      for (let i = 0; i < s.h.length && !s.slip; i++) {
        if (s.h[i] !== capOf(s, i) - 1) {
          s.age[i] = 0;
          continue;
        }
        s.age[i] += dt;
        if (s.age[i] > hold && Math.random() < 0.08 * dt) {
          s.ev.push({ type: 'crumble', i });
          addGrain(s, i, 'trickle');
        }
      }
    }

    if (s.omen) {
      if ((s.omen.t -= dt) <= 0 && !s.slip) {
        s.favour = s.up.steady ? Math.max(0, s.favour - 2) : 0;
        s.omen = null;
        s.omenT = 12;
        s.ev.push({ type: 'omen', ok: false });
      }
    } else if ((s.size > 5 || s.tides) && (s.omenT -= dt) <= 0 && !s.slip) {
      s.omen = newOmen(s);
      s.ev.push({ type: 'newomen' });
    }

    if (s.perk.steward && s.steward)
      for (const id of ['polish', 'trickle']) if (leverCost(s, id) < s.glass / 10) buyLever(s, id);

    const got = s.run - before,
      a = Math.min(1, dt / 40);
    s.rate += (got / dt - s.rate) * a;
    s.idle += ((got - byHand) / dt - s.idle) * a;
  }

  function away(s, sec) {
    if (!s.begun) return 0;
    sec = clamp(sec, 0, (s.perk.night ? 24 : 8) * 3600);
    const g = s.idle * sec * (s.perk.night ? 1 : 0.5);
    earn(s, g);
    return g;
  }

  function pearlsFor(s) {
    if (s.run < TIDE_AT) return 0;
    return Math.floor(
      3 *
        (s.run / TIDE_AT) ** 0.17 *
        SHORES[s.shore].pearls *
        (1 + 0.25 * (s.perk.diver || 0)) *
        (1 + 0.03 * s.favour),
    );
  }
  function tide(s) {
    const n = pearlsFor(s);
    if (n < 1 || s.slip) return 0;
    s.pearls += n;
    s.pearlTotal += n;
    s.tides++;
    if (n >= KEEP_AT) s.keep[s.shore] = true;
    freshRun(s);
    s.begun = false;
    return n;
  }
  function begin(s, shore) {
    if (s.begun) return;
    if (s.perk.shores && SHORES[shore]) s.shore = shore;
    freshRun(s);
    s.begun = true;
  }

  function fmt(n) {
    if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
    const e = Math.floor(Math.log10(n) / 3 + 1e-9),
      u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'][e];
    const v = n / 1000 ** e;
    return u ? v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + u : n.toExponential(2).replace('+', '');
  }

  const G = {
    LEVERS,
    TABLE_COST,
    MONUMENTS,
    UPGRADES,
    PERKS,
    SHORES,
    KEEP_AT,
    TIDE_AT,
    OMEN_TIME,
    fresh,
    save,
    load,
    tick,
    drop,
    place,
    preview,
    drains,
    step,
    spots,
    capOf,
    buyLever,
    buyMon,
    buyUp,
    buyPerk,
    buyTable,
    leverCost,
    tableCost,
    monCost,
    perkCost,
    value,
    momentum,
    trickleRate,
    handCap,
    handRate,
    brinkTime,
    favourMult,
    omenMet,
    sightDepth,
    patienceOn,
    pearlsFor,
    tide,
    begin,
    away,
    fmt,
  };
  if (typeof module !== 'undefined') module.exports = G;
  else root.G = G;
})(this);
