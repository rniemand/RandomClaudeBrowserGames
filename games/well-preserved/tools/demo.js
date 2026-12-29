// For looking at late stages in a browser: paste into the console of the game's page, then go(garden, seed, night, second).
// It plays with the simulated player of player.mjs up to that moment. It replaces the season being played.
var src = await (await fetch('tools/player.mjs')).text();
src = src.replace(/^import .*$/m, '').replace(/^export const R = .*$/m, 'const R = { Sim, THINGS, ITEMS, PESTS, dice, hash, DAY, NIGHT, blendOf };').replace(/^const \{ Sim, THINGS.*$/m, '').replace(/export /g, '');
window.Bot = (0, eval)(`(() => { ${src}; return Player; })()`);
window.go = (garden, seed, night, second = 0, who = 'keen') => {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  begin(new Sim({ garden, seed }));
  const player = new Bot(sim, who);
  while (!sim.over && (sim.night < night || sim.time < second)) { player.step(1 / 30); sim.step(1 / 30); sim.events.length = 0; }
  if (sim.offer) sim.choose(sim.offer[0]);
  for (const k in PESTS) met.add(k);
  world.mistLeft = sim.hidden.map(on => (on ? 1 : 0));
  world.dirty = true;
  shown = sim.coins;
  setSpeed(1);
  for (let i = 0; i < 20; i++) tick(1 / 60);
  setSpeed(0);
  for (let i = 0; i < 30; i++) tick(1 / 60);
  return JSON.stringify({ night: sim.night, over: sim.over, pests: sim.pests.length, coins: Math.floor(sim.coins) });
};
