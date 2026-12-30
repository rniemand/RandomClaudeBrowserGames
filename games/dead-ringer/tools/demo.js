// Paste into the console of the page, or load with a script tag, to look at the game quickly. Not part of the game.
//   demo('witch', 12, 3)   a hero of that class and level, well dressed, on floor 3 (0 to 7, or -1). Uses the third slot.
//   crowd(4)               foes of this floor round the hero, one of them a leader
//   toBoss()               next to the boss, awake
//   night(7)              the Night Round at depth 7, after demo()
//   lost(2)               next to whoever is lost on floor 2, after demo()
//   village()             everybody saved, some legendary items in the bag, the bell stopped
//   along('hobb')         a companion, after village(): hobb, cat, wat or maud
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
window.along = id => { sim.setMate(id); drawBag(); };
window.night = d => { sim.startNight(d); drain(); document.getElementById('fade').classList.remove('on'); };
window.lost = f => { sim.hero.saved = []; delete sim.floors[f]; sim.enter(f); drain(); document.getElementById('fade').classList.remove('on'); const { lost } = sim.here, p = sim.nearFloor(lost.x + 1.6, lost.y + 1.6); sim.me.x = p.x; sim.me.y = p.y; world.snap = true; };
window.village = () => {
  const { hero } = sim, ids = Object.keys(LEGENDS).filter(id => !LEGENDS[id].set && (LEGENDS[id].for ?? hero.cls) === hero.cls);
  Object.assign(hero, { saved: Object.keys(LOST), beaten: 1, downed: 8, deep: 7, night: 7, gold: 1e6, melted: ids.slice(0, 5), lit: ids.slice(0, 2), found: ids.slice(0, 8) });
  for (const id of ids.slice(5, 8)) hero.bag.push(makeItem({ level: hero.lvl, cls: hero.cls, chance: Math.random, legend: id }));
  sim.enter(-1); drain(); document.getElementById('fade').classList.remove('on');
};
window.toBoss = () => { const { end } = sim.here.map; sim.me.x = end.x + 3.5; sim.me.y = end.y + 1.5; world.snap = true; };
