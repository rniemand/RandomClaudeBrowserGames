// Paste into the console of the page, or load with a script tag, to look at the game quickly. Not part of the game.
//   demo('witch', 12, 3)   a hero of that class and level, well dressed, on floor 3 (0 to 7, or -1). Uses the third slot.
//   crowd(4)               foes of this floor round the hero, one of them a leader
//   toBoss()               next to the boss, awake
//   run(2)                 two seconds of play, at once
window.run = s => { for (let t = 0; t < s; t += 1 / 60) tick(1 / 60); };
window.demo = (cls, lvl, floor, toll = 1) => {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const hero = newHero(cls);
  Object.assign(hero, { lvl, toll, top: toll, deep: Math.max(0, floor), gold: 5000 });
  for (const id of SLOT_IDS) hero.gear[id] = makeItem({ level: lvl, cls, chance: Math.random, slot: id, rarity: 2 });
  for (let i = 0; i < 9; i++) hero.bag.push(makeItem({ level: lvl, cls, chance: Math.random, rarity: i % 4 }));
  meta.tips = ['start', 'fight', 'home', 'loot', 'points', 'flask', 'refill', 'skill1', 'skill2', 'skill3', 'skill4', 'skill5'];
  start(3, hero);
  sim.enter(floor);
  drain();
  document.getElementById('fade').classList.remove('on');
  sim.me.fuel = 100;
};
window.crowd = n => {
  const kinds = FLOORS[sim.here.map.floor].foes;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, p = sim.nearFloor(sim.me.x + Math.cos(a) * 3, sim.me.y + Math.sin(a) * 3); sim.addFoe(kinds[i % kinds.length], p, { awake: true, ...(i ? {} : { rank: 2, traits: ['burning', 'swift'], name: 'Old Cobb' }) }); }
};
window.toBoss = () => { const { end } = sim.here.map; sim.me.x = end.x + 3.5; sim.me.y = end.y + 1.5; world.snap = true; };
