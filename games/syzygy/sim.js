// Syzygy rules: no DOM, no three.js. Classic script so index.html also works from file://.
(() => {
  const MIN_P = 2,
    MAX_P = 16,
    BEAT = 0.7,
    WINDOW = 0.14,
    SCORCH = 12,
    STRIKE_HEAT = 9;
  const PRIMES = [2, 3, 5, 7, 11, 13];
  const DEFAULT_P = [4, 6, 5, 9, 7, 10, 11, 13];

  // mult(c, w, i): c = { count, cross, heat (0..1), s }. Returns what this world's own pay is multiplied by.
  const TYPES = {
    ember: { name: 'Ember', rule: 'Pays ×3. No tricks.', mult: () => 3 },
    hermit: { name: 'Hermit', rule: 'Pays ×12 when it crosses alone.', mult: c => (c.count === 1 ? 12 : 1) },
    twin: { name: 'Twins', rule: 'Counts as two bodies in every line-up. Pays ×2.', mult: () => 2 },
    prime: {
      name: 'Oddity',
      rule: 'Pays ×5 while its period is prime (2, 3, 5, 7, 11, 13).',
      mult: (c, w) => (PRIMES.includes(w.p) ? 5 : 1),
    },
    choir: {
      name: 'Choir',
      rule: 'Pays ×1 for every body in the line-up, itself included.',
      mult: c => c.count,
    },
    pendulum: {
      name: 'Pendulum',
      rule: 'Each line-up in a row adds ×1, up to ×8. Crossing alone resets it.',
      mult: (c, w) => 1 + w.x,
    },
    lens: { name: 'Lens', rule: 'Pays nothing. Everything lined up with it pays ×2.', mult: () => 0 },
    fever: {
      name: 'Fever',
      rule: 'Pays ×1 when the star is cold, up to ×8 at the red mark.',
      mult: c => 1 + 7 * c.heat,
    },
    frost: { name: 'Frost', rule: 'Each crossing cools the star by 8. Pays ×2.', mult: () => 2 },
    vault: {
      name: 'Vault',
      rule: 'Saves its pay. Releases it all, ×2, in a line-up of 4 or more.',
      mult: () => 1,
    },
    herald: { name: 'Herald', rule: 'The beat after it crosses pays double.', mult: () => 1 },
    colossus: { name: 'Colossus', rule: 'Pays ×1 for every 3 beats of its period.', mult: (c, w) => w.p / 3 },
    mayfly: {
      name: 'Mayfly',
      rule: 'Pays ×6 while its period is 4 or less.',
      mult: (c, w) => (w.p <= 4 ? 6 : 1),
    },
    echo: {
      name: 'Echo',
      rule: 'Copies the pay multiplier of the world one orbit in, plus 1.',
      mult: (c, w, i) => (i ? 1 + TYPES[c.s.worlds[i - 1].type].mult(c, c.s.worlds[i - 1], i - 1) : 1),
    },
    drum: { name: 'Drum', rule: 'Strikes on its crossing make no heat. Pays ×2.', mult: () => 2 },
    moth: {
      name: 'Moth',
      rule: 'Comets come twice as often. Pays ×2, plus ×1 per comet caught this star.',
      mult: c => 2 + c.s.comets,
    },
    umbra: {
      name: 'Umbra',
      rule: 'Pays ×6 when a neighbouring orbit is in the same line-up.',
      mult: (c, w, i) => (c.cross.includes(i - 1) || c.cross.includes(i + 1) ? 6 : 1),
    },
  };

  const UPGRADES = {
    power: { name: 'Heavier hammer', rule: 'Strikes pay +50% more', base: 150, growth: 9, max: 20 },
    tempo: { name: 'Finer gears', rule: 'Everything turns 8% faster', base: 1200, growth: 14, max: 6 },
    pair: {
      name: 'Stronger pull',
      rule: 'Each pair in a line-up adds +25% more',
      base: 5000,
      growth: 16,
      max: 20,
    },
    shell: {
      name: 'Thicker shell',
      rule: 'The red mark moves up by 10 heat',
      base: 2500,
      growth: 12,
      max: 10,
    },
  };

  const STARS = {
    amber: { name: 'Amber', rule: 'No special law.', ash: 1, need: 0 },
    dwarf: { name: 'Red dwarf', rule: 'Turns 35% slower. Pairs are worth double.', ash: 1.25, need: 1 },
    giant: {
      name: 'Blue giant',
      rule: 'Heat multiplies twice as hard, but strikes make twice the heat.',
      ash: 1.5,
      need: 2,
    },
    pulsar: {
      name: 'Pulsar',
      rule: 'With 3 or more worlds, a body crossing alone pays nothing.',
      ash: 1.75,
      need: 3,
    },
    wanderer: {
      name: 'Wanderer',
      rule: 'Every 32 beats, one world slips to a different period.',
      ash: 2.25,
      need: 4,
    },
  };

  const RELICS = {
    kindling: { name: 'Kindling', rule: 'New stars begin with 2,000 light.', cost: 3 },
    downbeat: {
      name: 'Downbeat',
      rule: 'Adds a button that brings every world to the line at once. Recharges in 96 beats.',
      cost: 5,
    },
    field: { name: 'Wide field', rule: 'Choose from 4 worlds instead of 3.', cost: 6 },
    orbit7: { name: 'Seventh orbit', rule: 'Stars can hold a seventh world.', cost: 12 },
    glance: { name: 'Second glance', rule: 'Redraw each choice of worlds once.', cost: 12 },
    season: { name: 'Comet season', rule: 'Comets come 50% more often.', cost: 15 },
    apprentice: { name: 'Apprentice', rule: 'Buys cheap world levels for you.', cost: 20 },
    calm: { name: 'Quick recovery', rule: 'Flare-outs last half as long.', cost: 25 },
    harmony: { name: 'Harmony', rule: 'Each pair in a line-up adds +50% more.', cost: 40 },
    automaton: {
      name: 'Automaton',
      rule: 'Strikes line-ups of 4 or more for you while heat is under 60%.',
      cost: 60,
    },
    orbit8: { name: 'Eighth orbit', rule: 'Stars can hold an eighth world.', cost: 90 },
    burn: { name: 'Deep burn', rule: 'Heat multiplies 50% harder.', cost: 140 },
    dream: { name: 'Long dream', rule: 'Earn at full rate while away, instead of half.', cost: 180 },
    urn: { name: 'Bigger urn', rule: 'Supernovas leave 50% more ash.', cost: 250 },
  };

  const COMETS = {
    burst: { name: 'Windfall', rule: '45 beats of income' },
    frenzy: { name: 'Bright spell', rule: 'everything pays ×4 for 16 beats' },
    cold: { name: 'Cold snap', rule: 'strikes make no heat for 16 beats' },
  };

  const freshStar = () => ({
    light: 0,
    run: 0,
    beat: 0,
    heat: 0,
    scorch: 0,
    worlds: [],
    draft: null,
    redrawn: false,
    up: { power: 0, tempo: 0, pair: 0, shell: 0 },
    comets: 0,
    cometAt: 70,
    herald: 0,
    frenzy: 0,
    cold: 0,
    downbeatAt: 0,
    armed: false,
    struck: -1,
    early: false,
    last: { beat: 0, pay: 0, count: 0, cross: [] },
  });
  const newGame = () => ({
    ...freshStar(),
    ash: 0,
    ashTotal: 0,
    novas: 0,
    star: 'amber',
    relics: {},
    auto: true,
    between: false,
    won: false,
    bestLine: 0,
    saved: 0,
  });

  const beatLen = s => BEAT / 1.08 ** s.up.tempo / (s.star === 'dwarf' ? 0.65 : 1);
  const heatCap = s => 100 + 10 * s.up.shell;
  const heatMult = s => 1 + (s.heat / 50) * (s.relics.burn ? 1.5 : 1) * (s.star === 'giant' ? 2 : 1);
  const pairValue = s => (1 + 0.25 * s.up.pair + (s.relics.harmony ? 0.5 : 0)) * (s.star === 'dwarf' ? 2 : 1);
  const pairs = n => (n * (n - 1)) / 2;
  const lineMult = (s, count) => 1 + pairs(count) * pairValue(s);
  const ashMult = s => 1 + 0.05 * s.ashTotal;
  const strikePower = s => 1 + 0.5 * s.up.power;
  const maxWorlds = s => 6 + (s.relics.orbit7 ? 1 : 0) + (s.relics.orbit8 ? 1 : 0);
  const countOf = (s, cross) => cross.length + (cross.some(i => s.worlds[i].type === 'twin') ? 1 : 0);
  const crossingAt = (s, beat) =>
    s.worlds.flatMap((w, i) => (!w.dark && beat >= w.next && (beat - w.next) % w.p === 0 ? [i] : []));

  const orbitCost = s => Math.round(8 * 16 ** s.worlds.length);
  const levelCost = (i, lvl) => 4 * 14 ** i * 1.15 ** lvl;
  const levelValue = (i, lvl) => 0.1 * 3.5 ** i * lvl * 2 ** Math.floor(lvl / 10);
  // want = 1, 10 or Infinity. Always quotes at least one level so the button has a price.
  function levelQuote(s, i, want) {
    let n = 0,
      cost = 0;
    const lvl = s.worlds[i].lvl;
    while (n < want) {
      const c = levelCost(i, lvl + n);
      if (want === Infinity && n && cost + c > s.light) break;
      cost += c;
      n++;
    }
    return { n, cost };
  }
  const upgradeCost = (s, id) => UPGRADES[id].base * UPGRADES[id].growth ** s.up[id];

  function pay(s, cost) {
    if (!(s.light >= cost)) return false;
    s.light -= cost;
    return true;
  }
  function earn(s, amount) {
    s.light += amount;
    s.run += amount;
  }

  function buyLevel(s, i, want) {
    const q = levelQuote(s, i, want);
    if (!pay(s, q.cost)) return false;
    s.worlds[i].lvl += q.n;
    return true;
  }
  function buyUpgrade(s, id) {
    if (s.up[id] >= UPGRADES[id].max || !pay(s, upgradeCost(s, id))) return false;
    s.up[id]++;
    return true;
  }
  function deal(s, rng) {
    const pool = Object.keys(TYPES).filter(t => !s.worlds.some(w => w.type === t));
    s.draft = [];
    for (let k = s.relics.field ? 4 : 3; k; k--)
      s.draft.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  function openOrbit(s, rng = Math.random) {
    if (s.draft || s.worlds.length >= maxWorlds(s) || !pay(s, orbitCost(s))) return false;
    s.redrawn = false;
    deal(s, rng);
    return true;
  }
  function redraw(s, rng = Math.random) {
    if (!s.draft || !s.relics.glance || s.redrawn) return false;
    s.redrawn = true;
    deal(s, rng);
    return true;
  }
  function choose(s, type) {
    if (!s.draft || !s.draft.includes(type)) return false;
    const used = s.worlds.map(w => w.p);
    let p = DEFAULT_P[s.worlds.length];
    while (used.includes(p)) p = p === MAX_P ? MIN_P : p + 1;
    s.worlds.push({ type, lvl: 1, p, next: s.beat + p, dark: false, x: 0 });
    s.draft = null;
    return true;
  }

  function nextPeriod(s, i, dir) {
    let p = s.worlds[i].p + dir;
    while (s.worlds.some(w => w.p === p)) p += dir;
    return p >= MIN_P && p <= MAX_P ? p : null;
  }
  // Retuned worlds go dark until they next cross, so periods can't be flicked to fake a line-up.
  function retune(s, i, dir) {
    const w = s.worlds[i],
      p = nextPeriod(s, i, dir);
    if (p === null) return false;
    w.next = Math.max(s.beat + 1, w.next - w.p + p);
    w.p = p;
    w.dark = true;
    w.x = w.type === 'pendulum' ? 0 : w.x;
    return true;
  }
  function addHeat(s, h) {
    s.heat += h;
    if (s.heat < heatCap(s)) return false;
    s.heat = 0;
    s.scorch = s.relics.calm ? SCORCH / 2 : SCORCH;
    return true;
  }
  function hold(s, i) {
    if (s.scorch) return null;
    s.worlds[i].next++;
    return { flare: addHeat(s, s.beat < s.cold ? 0 : 4) };
  }
  function downbeat(s) {
    if (!s.relics.downbeat || s.beat < s.downbeatAt) return false;
    for (const w of s.worlds) {
      w.next = s.beat + 2;
      w.dark = false;
    }
    s.downbeatAt = s.beat + 96;
    return true;
  }

  // Bonus for a struck beat. Returns { bonus, won }.
  function landStrike(s, info) {
    const won = info.cross.length === 8 && info.heat >= 90 && !s.won;
    if (won) s.won = true;
    const bonus = info.pay * strikePower(s);
    earn(s, bonus);
    return { bonus, won };
  }

  // frac = progress from s.beat to the next beat, 0..1.
  function strike(s, frac) {
    if (s.scorch || s.between) return null;
    const near = frac < 0.5 ? s.beat : s.beat + 1;
    const off = (frac < 0.5 ? frac : 1 - frac) * beatLen(s);
    const late = near === s.beat;
    const cross = late ? s.last.cross : crossingAt(s, near);
    const hit = off <= WINDOW && cross.length > 0 && s.struck !== near;
    const count = hit ? countOf(s, cross) : 0;
    if (s.armed) return { hit, count, nova: supernova(s, count) };
    const out = { hit, count, bonus: 0, flare: false };
    const free = s.beat < s.cold || (hit && cross.some(i => s.worlds[i].type === 'drum'));
    if (hit) {
      s.struck = near;
      if (late) Object.assign(out, landStrike(s, s.last));
      else s.early = true;
    } else earn(s, (out.bonus = strikePower(s)));
    if (!free) out.flare = addHeat(s, STRIKE_HEAT * (s.star === 'giant' ? 2 : 1));
    return out;
  }

  // Advances one beat and returns what happened.
  function step(s, rng = Math.random) {
    s.beat++;
    const cross = crossingAt(s, s.beat);
    for (const w of s.worlds)
      if (s.beat >= w.next) {
        w.next = s.beat + w.p;
        w.dark = false;
      }
    const count = countOf(s, cross);
    const e = { beat: s.beat, cross, count, pays: [], pay: 0, line: 1, struck: null, comet: false, slip: -1 };
    const heat = s.heat;

    if (s.scorch) s.scorch--;
    else if (cross.length) {
      s.bestLine = Math.max(s.bestLine, cross.length);
      const c = { count, cross, heat: Math.min(1, heat / heatCap(s)), s };
      const silent = s.star === 'pulsar' && s.worlds.length >= 3 && count === 1;
      e.line = silent ? 0 : lineMult(s, count);
      const all =
        e.line * heatMult(s) * ashMult(s) * (s.herald === s.beat ? 2 : 1) * (s.beat <= s.frenzy ? 4 : 1);
      const lens = cross.some(i => s.worlds[i].type === 'lens') ? 2 : 1;
      for (const i of cross) {
        const w = s.worlds[i];
        if (w.type === 'pendulum') w.x = count > 1 ? Math.min(7, w.x + 1) : 0;
        let own = levelValue(i, w.lvl) * w.p * TYPES[w.type].mult(c, w, i) * lens;
        if (w.type === 'vault') {
          w.x += own;
          own = count >= 4 ? w.x * 2 : 0;
          if (own) w.x = 0;
        }
        if (w.type === 'frost') s.heat = Math.max(0, s.heat - 8);
        if (w.type === 'herald') s.herald = s.beat + 1;
        e.pays.push(own * all);
        e.pay += own * all;
      }
      earn(s, e.pay);
    }
    s.last = { beat: s.beat, pay: e.pay, count, cross, heat };

    if (s.early) {
      s.early = false;
      if (cross.length) e.struck = landStrike(s, s.last);
    } else if (s.relics.automaton && !s.armed && !s.scorch && count >= 4 && heat < heatCap(s) * 0.6) {
      s.struck = s.beat;
      e.struck = { ...landStrike(s, s.last), auto: true };
      if (s.beat >= s.cold && !cross.some(i => s.worlds[i].type === 'drum'))
        addHeat(s, STRIKE_HEAT * (s.star === 'giant' ? 2 : 1));
    }
    s.heat = Math.max(0, s.heat - 2.5);

    if (s.relics.apprentice && s.auto) {
      let best = -1,
        cost = s.light * 0.1;
      s.worlds.forEach((w, i) => {
        const c = levelCost(i, w.lvl);
        if (c < cost) {
          cost = c;
          best = i;
        }
      });
      if (best >= 0) buyLevel(s, best, 1);
    }
    if (s.star === 'wanderer' && s.worlds.length && s.beat % 32 === 0) {
      const i = Math.floor(rng() * s.worlds.length),
        dir = rng() < 0.5 ? -1 : 1;
      const p = nextPeriod(s, i, dir) ?? nextPeriod(s, i, -dir);
      if (p !== null) {
        s.worlds[i].p = p;
        e.slip = i;
      }
    }
    if (s.worlds.length && s.beat >= s.cometAt) {
      e.comet = true;
      const rate = (s.worlds.some(w => w.type === 'moth') ? 2 : 1) * (s.relics.season ? 1.5 : 1);
      s.cometAt = s.beat + Math.round((70 + rng() * 80) / rate);
    }
    return e;
  }

  // Average pay per beat with a cold star and nobody at the controls.
  function idleRate(s, beats = 240) {
    if (!s.worlds.length) return 0;
    const c = structuredClone(s);
    Object.assign(c, {
      heat: 0,
      scorch: 0,
      frenzy: 0,
      run: 0,
      early: false,
      up: { ...c.up },
      relics: { ...c.relics, apprentice: false, automaton: false },
    });
    if (c.star === 'wanderer') c.star = 'amber';
    for (const w of c.worlds) {
      w.dark = false;
      if (w.type === 'vault') w.x = 0;
    }
    for (let k = 0; k < beats; k++) step(c);
    return c.run / beats;
  }
  function away(s, seconds, share) {
    const gain = ((idleRate(s) * Math.min(seconds, 8 * 3600)) / beatLen(s)) * share;
    earn(s, gain);
    return gain;
  }

  function catchComet(s, rng = Math.random) {
    const kind = Object.keys(COMETS)[Math.floor(rng() * 3)];
    s.comets++;
    let gain = 0;
    if (kind === 'burst') earn(s, (gain = Math.max(20, idleRate(s) * 45)));
    if (kind === 'frenzy') s.frenzy = s.beat + 16;
    if (kind === 'cold') {
      s.cold = s.beat + 16;
      s.scorch = 0;
    }
    return { kind, gain };
  }

  // Each star must burn 10x brighter than the last, or resetting every minute beats playing.
  const novaAt = s => 1e8 * 10 ** s.novas;
  const ashFor = (s, count = 0) =>
    s.run < novaAt(s)
      ? 0
      : Math.floor(
          5 * (s.run / 1e8) ** 0.22 * STARS[s.star].ash * (s.relics.urn ? 1.5 : 1) * (1 + 0.1 * pairs(count)),
        );
  function supernova(s, count) {
    const gain = ashFor(s, count);
    if (!gain) {
      s.armed = false;
      return null;
    }
    Object.assign(s, freshStar(), {
      ash: s.ash + gain,
      ashTotal: s.ashTotal + gain,
      novas: s.novas + 1,
      between: true,
    });
    return { gain, count };
  }
  function ignite(s, star) {
    if (!s.between || s.novas < STARS[star].need) return false;
    s.star = star;
    s.between = false;
    s.light = s.relics.kindling ? 2000 : 0;
    return true;
  }
  function buyRelic(s, id) {
    if (s.relics[id] || s.ash < RELICS[id].cost) return false;
    s.ash -= RELICS[id].cost;
    s.relics[id] = true;
    return true;
  }

  // Throws on a save this version can't run; the caller keeps the raw text.
  function load(text) {
    const d = JSON.parse(text),
      s = { ...newGame(), ...d };
    s.up = { ...freshStar().up, ...d.up };
    const nums = [
      s.light,
      s.run,
      s.beat,
      s.heat,
      s.ash,
      s.ashTotal,
      ...Object.values(s.up),
      ...s.worlds.flatMap(w => [w.lvl, w.p, w.next, w.x]),
    ];
    if (
      !nums.every(Number.isFinite) ||
      !STARS[s.star] ||
      !s.worlds.every(w => TYPES[w.type]) ||
      (s.draft && !s.draft.every(t => TYPES[t]))
    )
      throw new Error('unreadable save');
    return s;
  }

  const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(n) {
    if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
    const e = Math.floor(Math.log10(n) / 3 + 1e-9);
    if (e >= UNITS.length) return n.toExponential(2).replace('e+', 'e');
    const m = n / 1000 ** e;
    return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : m.toFixed(0)) + UNITS[e];
  }

  const Sim = {
    TYPES,
    UPGRADES,
    STARS,
    RELICS,
    COMETS,
    novaAt,
    MIN_P,
    MAX_P,
    newGame,
    load,
    fmt,
    beatLen,
    heatCap,
    heatMult,
    lineMult,
    ashMult,
    strikePower,
    maxWorlds,
    countOf,
    crossingAt,
    orbitCost,
    levelCost,
    levelQuote,
    upgradeCost,
    buyLevel,
    buyUpgrade,
    openOrbit,
    redraw,
    choose,
    nextPeriod,
    retune,
    hold,
    downbeat,
    strike,
    step,
    idleRate,
    away,
    catchComet,
    ashFor,
    ignite,
    buyRelic,
    pairs,
  };
  if (typeof module !== 'undefined') module.exports = Sim;
  else globalThis.Sim = Sim;
})();
