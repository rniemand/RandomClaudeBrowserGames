// Dead Ringer: rolling items and adding up what the hero wears. No page. `chance` is a function from 0 up to 1.

const SLOT_IDS = Object.keys(SLOTS), GROW = 1.11;
const grow = level => GROW ** (level - 1);
const pickOf = (list, chance) => list[Math.floor(chance() * list.length)];

function rollMod(slot, level, cls, chance, taken) {
  const keys = Object.keys(MODS).filter(k => MODS[k].on.split(' ').includes(slot) && !taken.includes(k));
  if (!keys.length) return null;
  const k = pickOf(keys, chance), m = MODS[k];
  // Percentages also get a little better on the way down.
  const span = m.low + (m.high - m.low) * chance();
  if (k === 'skill') return { k, s: 1 + Math.floor(chance() * 5), v: chance() < 0.25 ? 2 : 1 };
  return { k, v: Math.max(1, Math.round(m.grow ? span * grow(level) : span * (0.75 + 0.25 * Math.min(1, level / 15)))) };
}

// rarity: 0 to 3. legend: the id of a legendary item, if it must be that one.
function makeItem({ level, cls, chance, rarity = 0, slot, legend }) {
  if (rarity === 3 && !legend) {
    const fit = Object.keys(LEGENDS).filter(id => (!LEGENDS[id].for || LEGENDS[id].for === cls) && (!slot || LEGENDS[id].slot === slot));
    legend = pickOf(fit, chance);
  }
  const legendary = legend ? LEGENDS[legend] : null;
  if (legendary) { rarity = 3; slot = legendary.slot; }
  slot ??= chance() < 0.22 ? 'weapon' : pickOf(SLOT_IDS.slice(1), chance);
  const kind = slot === 'weapon' ? CLASSES[cls].weapon : slot;
  const tier = Math.min(4, Math.floor((level - 1) / 3.2)), base = BASES[kind][tier];
  const item = { slot, kind, tier, level, rarity, mods: [], up: 0 };
  const count = [0, 1 + (chance() < 0.5), 3 + (chance() < 0.4), 4][rarity];
  for (let i = 0; i < count; i++) {
    const mod = rollMod(slot, level, cls, chance, item.mods.map(m => m.k));
    if (mod) item.mods.push(mod);
  }
  const fine = 0.9 + chance() * 0.2 + rarity * 0.05;
  if (slot === 'weapon') item.hit = Math.max(2, Math.round(8 * grow(level) * fine * 10) / 10);
  else if (slot !== 'neck' && slot !== 'ring') item.armour = Math.round({ head: 6, chest: 10, hands: 5, feet: 5 }[slot] * grow(level) * fine);
  if (legendary) { item.legend = legend; item.name = legendary.name; }
  else if (rarity === 2) item.name = `${pickOf(RARE_NAMES[0], chance)} ${pickOf(RARE_NAMES[1][slot], chance)}`;
  else if (rarity === 1) item.name = `${MODS[item.mods[0].k].pre} ${base}${item.mods[1] ? ` ${MODS[item.mods[1].k].post}` : ''}`;
  else item.name = base;
  item.base = base;
  return item;
}
// What a figure on an item is worth after the smith has worked on it.
const finer = (item, v) => v * (1 + 0.07 * item.up);
const modValue = (item, mod) => mod.k === 'skill' ? mod.v : Math.round(finer(item, mod.v));
const modText = (item, mod, cls) => {
  const c = CLASSES[cls];
  return MODS[mod.k].text.replace('#', modValue(item, mod).toLocaleString()).replace('@', mod.k === 'skill' ? c.skills[mod.s].name : c.fuel).replace(' %', '%');
};
const worthOf = item => Math.round((3 + 2 * item.mods.length) * [1, 1.6, 2.6, 7][item.rarity] * 1.085 ** (item.level - 1) * (1 + 0.3 * item.up));
const UP_MAX = 5;
const upCost = item => Math.round(14 * 1.085 ** (item.level - 1) * (item.up + 1) * [1, 1.2, 1.6, 2.4][item.rarity]);
const reforgeCost = item => Math.round(30 * 1.085 ** (item.level - 1) * [1, 1, 1.5, 2.5][item.rarity]);

// Everything about the hero that items, ranks and level decide. `gear` can be another set, to compare.
function addUp(hero, gear = hero.gear) {
  const cls = CLASSES[hero.cls], s = { power: 0, life: 0, armour: 0, ward: 0, crit: 5, critDmg: 50, haste: 0, wait: 0, move: 0, leech: 0, regen: 0, fuel: 0, thorns: 0, gold: 0, burn: 0, chill: 0, lifePct: 0, armourPct: 0, killHeal: 0, dodge: 0, cruel: 0 };
  s.skill = [0, 0, 0, 0, 0, 0];
  s.legends = {};
  let hit = 4;
  for (const slot of SLOT_IDS) {
    const item = gear[slot];
    if (!item) continue;
    if (item.hit) hit = finer(item, item.hit);
    if (item.armour) s.armour += finer(item, item.armour);
    if (item.legend) s.legends[item.legend] = true;
    for (const m of item.mods) if (m.k === 'skill') s.skill[m.s] += m.v; else s[m.k] += modValue(item, m);
  }
  cls.traits.forEach(t => { for (const k of t.stat) s[k] += t.v * (hero.ranks[t.id] ?? 0); });
  s.crit = Math.min(75, s.crit);
  s.ward = Math.min(70, s.ward);
  s.wait = Math.min(50, s.wait);
  s.dodge = Math.min(40, s.dodge);
  s.maxLife = Math.round((72 * 1.075 ** (hero.lvl - 1) * cls.life + s.life) * (1 + s.lifePct / 100));
  s.armour = Math.round(s.armour * cls.armour * (1 + s.armourPct / 100));
  // Armour counts against foes of the hero's own level.
  s.block = s.armour / (s.armour + 55 * grow(hero.lvl));
  s.hit = hit * (1 + s.power / 100) * (1 + 0.03 * (hero.lvl - 1));
  s.speed = 1.45 * (1 + s.haste / 100);
  s.pace = 4.1 * (1 + s.move / 100);
  s.damage = s.hit * s.speed * (1 + (s.crit / 100) * (s.critDmg / 100)) * (1 + s.burn / 100);
  s.tough = s.maxLife / (1 - s.block * 0.6) / (1 - (s.ward / 100) * 0.4) / (1 - s.dodge / 100);
  return s;
}
// Whether an item is worth a look: better in sum, and no legendary power would be lost for it.
function better(hero, item) {
  if (item.slot === 'weapon' && item.kind !== CLASSES[hero.cls].weapon) return false;
  const old = hero.gear[item.slot];
  if (!old) return true;
  if (old.legend && !item.legend) return false;
  const c = compare(hero, item);
  return c.damage + c.tough * 0.8 > 1;
}
// How much better or worse the hero would be with an item on, in per cent.
function compare(hero, item) {
  const now = addUp(hero), then = addUp(hero, { ...hero.gear, [item.slot]: item });
  return { damage: (then.damage / now.damage - 1) * 100, tough: (then.tough / now.tough - 1) * 100 };
}
