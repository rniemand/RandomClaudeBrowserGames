// A player that plays by itself, for balance.mjs and for trying the game out in a browser. Not part of the game.
// It is a classic script that needs sim.js.

const PILOTS = {
  // every: seconds between two decisions. wary: how well it keeps out of the way. fetch: how keen on children. sense: how well it shops.
  beginner: { every: 0.5, wary: 0.35, fetch: 0.4, sense: 0.2 },
  usual: { every: 0.25, wary: 1, fetch: 0.8, sense: 0.65 },
  keen: { every: 0.1, wary: 1.5, fetch: 1, sense: 1 },
};
class Pilot {
  constructor(skill, chance) {
    Object.assign(this, PILOTS[skill]);
    this.chance = chance;
    this.t = 0;
  }
  goal(run) {
    const { me } = run, far = o => Math.hypot(o.x - me.x, o.z - me.z);
    const by = list => list.sort((a, b) => far(a) - far(b))[0];
    if (run.kids.some(c => c.state === 'follow')) return { x: me.x * 0.8, z: me.z > 0 ? BUS.h : -BUS.h, near: 1 };
    const child = by(run.kids.filter(c => c.state === 'wait'));
    // A sensible one first clears the bus a little.
    const busy = run.foes.filter(f => FOES[f.kind].wants === 'bus' && busGap(f.x, f.z).d < 1.5).length;
    if (child && this.keenNow && busy < 9 - this.sense * 6) return { ...child, near: 0.5 };
    const attack = by(run.foes.filter(f => f.kind !== 'wallet' && (FOES[f.kind].wants === 'bus') && busGap(f.x, f.z).d < 3));
    const range = Math.max(2.2, ...run.weapons.map(w => Math.min(6, run.figures(w).range))) * 0.7;
    const loot = by(run.drops.filter(d => far(d) < (attack ? 3.5 : 8)));
    if (loot && (!attack || this.chance() < 0.4)) return { x: loot.x, z: loot.z, near: 0 };
    if (attack) return { x: attack.x, z: attack.z, near: range };
    const any = by(run.foes.filter(f => busGap(f.x, f.z).d < 9));
    return any ? { x: any.x, z: any.z, near: range } : { x: 0, z: me.z > 0 ? 4 : -4, near: 1 };
  }
  steer(run, dt) {
    if ((this.t -= dt) > 0) return;
    this.t = this.every * (0.7 + this.chance() * 0.6);
    if (run.time < 1 || this.chance() < 0.05) this.keenNow = this.chance() < this.fetch;
    const { me, input } = run, g = this.goal(run), v = WALK * (1 + run.s.walk / 100), ahead = 0.4;
    const [wx, wz] = wayTo(me.x, me.z, g.x, g.z, 0.5), direct = wx === g.x && wz === g.z;
    let best = -Infinity;
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * TAU, dx = i === 16 ? 0 : Math.sin(a), dz = i === 16 ? 0 : Math.cos(a), x = me.x + dx * v * ahead, z = me.z + dz * v * ahead;
      const d = Math.hypot(wx - x, wz - z);
      let score = -(direct ? Math.abs(Math.max(d, g.near) - g.near) + (d < g.near * 0.6 ? 0.8 : 0) : d) * 1.2 + this.chance() * 0.4;
      if (Math.abs(x) > ARENA.w || Math.abs(z) > ARENA.h) score -= 1.5;
      if (busGap(x, z).d < 0.45) score -= 1.5;
      for (const f of run.foes) {
        if (!FOES[f.kind].hurt) continue;
        const gap = Math.hypot(f.x - x, f.z - z) - f.size - 0.4, reach = f.state === 'aim' || f.state === 'charge' ? 3 : f.boss ? 2 : 1.3;
        if (gap < reach) score -= (reach - Math.max(-0.3, gap)) * 2.2 * this.wary;
      }
      for (const b of run.darts) { const gap = Math.hypot(b.x + b.vx * ahead - x, b.z + b.vz * ahead - z); if (gap < 1) score -= (1 - gap) * 4 * this.wary; }
      for (const s of run.slams) if (Math.hypot(s.x - x, s.z - z) < 3.1) score -= 5 * this.wary;
      for (const s of run.zones) if (s.kind === 'stink' && Math.hypot(s.x - x, s.z - z) < s.r + 0.3) score -= 3 * this.wary;
      if (score > best) { best = score; input.x = dx; input.z = dz; }
    }
  }
  // Everything between two stops, up to the point of leaving.
  shop(run) {
    const wise = () => this.chance() < this.sense, family = this.family(run);
    const good = { power: 5, haste: 5, energy: 3, rest: 3, pad: 3, crit: 3, bus: 3, plate: 4, fix: 4, walk: 1.5, reach: 2, dodge: 2, pay: run.stop < 7 ? 3 : 0, luck: 1, grab: 0.5 };
    for (let i = 0; i < 200 && run.phase !== 'shop'; i++) {
      if (run.phase === 'won') { run.goOn(); continue; }
      if (run.phase === 'level') {
        const value = c => (good[c.stat] ?? 1) * c.rare;
        const list = run.choice.map((c, n) => [wise() ? value(c) : this.chance() * 5, n]).sort((a, b) => b[0] - a[0]);
        run.choose(list[0][1]);
      }
      if (run.phase === 'parcel') run.unwrap(true);
    }
    for (let round = 0; round < 40; round++) {
      for (let i = 0; i < run.weapons.length; i++) if (run.partner(i) >= 0 && (run.weapons.length >= run.slots || run.chance() < 0.3) && wise()) { run.combine(i); i = -1; }
      if (run.hull < run.busMax * 0.55 && this.chance() < 0.4 + this.sense * 0.6 && run.mend()) continue;
      const value = o => {
        if (!wise()) return this.chance() * 6;
        if (o.type === 'weapon') {
          const mine = run.weapons.filter(w => w.id === o.id && w.tier === o.tier).length, least = Math.min(...run.weapons.map(w => w.tier));
          return (run.weapons.length < run.slots ? 7 : mine ? 6 : o.tier > least + 1 ? 4 : 0) + mine * 2 + (WEAPONS[o.id].family === family ? 2 : 0) + o.tier;
        }
        return Object.entries(ITEMS[o.id].mods).reduce((sum, [id, n]) => sum + (id === family ? n / 5 : (good[id] ?? 1) * n / (UPGRADES[id]?.[1] ?? 20)), 0);
      };
      const list = run.offers.map((o, i) => [o ? value(o) : 0, i]).filter(([n, i]) => n > 2 && run.offers[i].price <= run.tickets).sort((a, b) => b[0] - a[0]);
      let bought = false;
      for (const [, i] of list) {
        const o = run.offers[i];
        if (run.refuse(i) === 'full') {
          // Makes room for something better.
          const j = run.weapons.map((w, n) => [w.tier, n]).sort((a, b) => a[0] - b[0])[0];
          if (o.tier > j[0] && wise()) run.sell(j[1]); else continue;
        }
        if ((bought = run.buy(i))) break;
      }
      if (bought) continue;
      if (run.tickets < run.rerollCost + 14 + run.stop * 2 || !run.reroll()) break;
    }
  }
  family(run) {
    return FAMILIES.map(f => [run.weapons.filter(w => WEAPONS[w.id].family === f).length + (run.s[f] > 0 ? 2 : 0), f]).sort((a, b) => b[0] - a[0])[0][1];
  }
}
