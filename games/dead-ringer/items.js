// Dead Ringer: rolling items and adding up what the hero wears. No page. `chance` is a function from 0 up to 1.

const SLOT_IDS = Object.keys(SLOTS), GROW = 1.11;
// The level from which each finer make of an item is found.
const TIERS = [1, 4, 7, 10, 13, 17, 26];
const grow = level => GROW ** (level - 1);
const pickOf = (list, chance) => list[Math.floor(chance() * list.length)];

const tierOf = level => TIERS.findLastIndex(l => level >= l);
const wields = (cls, item) => item.slot !== 'weapon' || CLASSES[cls].weapons.includes(item.kind);
const setOf = item => (item.legend ? SETS[LEGENDS[item.legend].set] : undefined);
const SET_COLOR = '#6fdc8c';
const colorOf = item => (setOf(item) ? SET_COLOR : RARITY[item.rarity].color);
function rollMod(slot, level, cls, chance, taken) {
  const keys = Object.keys(MODS).filter(k => MODS[k].on.split(' ').includes(slot) && !taken.includes(k));
  if (!keys.length) return null;
  const k = pickOf(keys, chance), m = MODS[k];
  // Percentages also get a little better on the way down.
  const span = m.low + (m.high - m.low) * chance();
  if (k === 'skill') return { k, s: 1 + Math.floor(chance() * 5), v: chance() < 0.25 ? 2 : 1 };
  return { k, v: Math.max(1, Math.round(m.grow ? span * grow(level) : span * (0.75 + 0.25 * Math.min(1, level / 15)))) };
}

// rarity: 0 to 3. legend: the id of a legendary item, if it must be that one. found: ids that are less wanted, as the hero has had them.
function makeItem({ level, cls, chance, rarity = 0, slot, legend, found }) {
  if (rarity === 3 && !legend) {
    const fit = Object.keys(LEGENDS).filter(id => (!LEGENDS[id].for || LEGENDS[id].for === cls) && (!slot || LEGENDS[id].slot === slot));
    const fresh = found ? fit.filter(id => !found.includes(id)) : [];
    legend = pickOf(fresh.length && chance() < 0.65 ? fresh : fit, chance);
  }
  const legendary = legend ? LEGENDS[legend] : null;
  if (legendary) { rarity = 3; slot = legendary.slot; }
  slot ??= chance() < 0.22 ? 'weapon' : pickOf(SLOT_IDS.slice(1), chance);
  const kind = slot !== 'weapon' ? slot : legendary ? legendary.kind ?? CLASSES[cls].weapon : CLASSES[cls].weapons[level > 2 && chance() < 0.4 ? 1 : 0];
  const tier = tierOf(level), base = BASES[kind][tier];
  const item = { slot, kind, tier, level, rarity, mods: [], up: 0 };
  const count = [0, 1 + (chance() < 0.5), 3 + (chance() < 0.4), 4][rarity];
  for (let i = 0; i < count; i++) {
    const mod = rollMod(slot, level, cls, chance, item.mods.map(m => m.k));
    if (mod) item.mods.push(mod);
  }
  const fine = 0.9 + chance() * 0.2 + rarity * 0.05;
  if (slot === 'weapon') item.hit = Math.max(2, Math.round(8 * grow(level) * fine * WEAPONS[kind].hit * 10) / 10);
  else if (slot !== 'neck' && slot !== 'ring') item.armour = Math.round({ head: 6, chest: 10, hands: 5, waist: 4, feet: 5 }[slot] * grow(level) * fine);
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
// Companions. An item makes one stronger by how good it is, whatever its lines say.
const mateHelp = (item, lvl) => (0.12 + 0.08 * item.rarity) * Math.min(1.25, 1.085 ** (item.level - lvl)) * (1 + 0.07 * item.up);
const canCome = (hero, id) => { const { need } = COMPANIONS[id]; return typeof need === 'number' ? hero.beaten > 0 || hero.top > 1 || hero.downed >= need : hero.saved.includes(need); };
for (const id of Object.keys(COMPANIONS)) NEWS.push({ id: `mate ${id}`, who: 'fire', fresh: true, when: h => canCome(h, id), text: `${COMPANIONS[id].name} would come down with you now.` });
function addUpMate(hero, id) {
  const def = COMPANIONS[id], more = 1 + def.kit.reduce((n, slot) => n + (hero.mates[id]?.[slot] ? mateHelp(hero.mates[id][slot], hero.lvl) : 0), 0);
  return { more, life: Math.round(72 * 1.075 ** (hero.lvl - 1) * def.life * more), hit: 8 * grow(hero.lvl) * (1 + 0.03 * (hero.lvl - 1)) * def.hit * more };
}
// Stones: a line of a kind the buyer chooses. Never quite as good as the best that can be found.
const gemMod = item => { const k = GEMS[item.gem].mod, m = MODS[k], span = m.low + (m.high - m.low) * 0.6; return { k, v: Math.max(1, Math.round(m.grow ? span * grow(item.level) : span * (0.75 + 0.25 * Math.min(1, item.level / 15)))) }; };
const gemCost = item => reforgeCost(item) * 4;
// The Melting Pot: whether an item has a power that this hero can keep.
const POT = 2;
const meltable = (hero, item) => !!item.legend && !setOf(item) && !hero.melted.includes(item.legend) && (LEGENDS[item.legend].for ?? hero.cls) === hero.cls;
const meltCost = item => reforgeCost(item) * 2;
const upCost = item => Math.round(14 * 1.085 ** (item.level - 1) * (item.up + 1) * [1, 1.2, 1.6, 2.4][item.rarity]);
const reforgeCost = item => Math.round(30 * 1.085 ** (item.level - 1) * [1, 1, 1.5, 2.5][item.rarity]);

// Everything about the hero that items, ranks and level decide. `gear` can be another set, to compare.
function addUp(hero, gear = hero.gear) {
  const cls = CLASSES[hero.cls], s = { power: 0, life: 0, armour: 0, ward: 0, crit: 5, critDmg: 50, haste: 0, wait: 0, move: 0, leech: 0, regen: 0, fuel: 0, thorns: 0, gold: 0, burn: 0, chill: 0, lifePct: 0, armourPct: 0, killHeal: 0, dodge: 0, cruel: 0 };
  s.skill = [0, 0, 0, 0, 0, 0];
  s.legends = {};
  s.sets = {};
  s.more = [0, 0, 0, 0, 0, 0];
  let hit = 4, tempo = 1;
  for (const slot of SLOT_IDS) {
    const item = gear[slot];
    if (!item) continue;
    if (item.hit) { hit = finer(item, item.hit); tempo = WEAPONS[item.kind].speed; }
    if (item.armour) s.armour += finer(item, item.armour);
    if (item.legend) s.legends[item.legend] = true;
    if (setOf(item)) s.sets[LEGENDS[item.legend].set] = (s.sets[LEGENDS[item.legend].set] ?? 0) + 1;
    for (const m of item.gem ? [...item.mods, gemMod(item)] : item.mods) if (m.k === 'skill') s.skill[m.s] += m.v; else s[m.k] += modValue(item, m);
  }
  for (const id of hero.lit ?? []) s.legends[id] = true;
  for (const [id, n] of Object.entries(s.sets)) for (const part of [n > 1 && SETS[id].two, n >= Object.keys(SETS[id].pieces).length && SETS[id].all]) {
    for (const [k, v] of Object.entries(part || {})) if (k === 'more') for (const i of Object.keys(v)) s.more[i] += v[i]; else if (k !== 'text') s[k] = (s[k] ?? 0) + v;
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
  s.speed = 1.45 * tempo * (1 + s.haste / 100);
  s.pace = 4.1 * (1 + s.move / 100);
  s.damage = s.hit * s.speed * (1 + (s.crit / 100) * (s.critDmg / 100)) * (1 + s.burn / 100);
  s.tough = s.maxLife / (1 - s.block * 0.6) / (1 - (s.ward / 100) * 0.4) / (1 - s.dodge / 100);
  return s;
}
// Whether an item is worth a look: better in sum, and no legendary power would be lost for it.
function better(hero, item) {
  if (!wields(hero.cls, item)) return false;
  const old = hero.gear[item.slot];
  if (!old) return true;
  // A power that burns in the pot is not lost with the item.
  if (old.legend && !item.legend && !hero.lit?.includes(old.legend)) return false;
  const c = compare(hero, item);
  return c.damage + c.tough * 0.8 > 1;
}
// How much better or worse the hero would be with an item on, in per cent.
function compare(hero, item) {
  const now = addUp(hero), then = addUp(hero, { ...hero.gear, [item.slot]: item });
  return { damage: (then.damage / now.damage - 1) * 100, tough: (then.tough / now.tough - 1) * 100 };
}
