// For trying things out in a browser's console: load tools/pilot.js and this into the page. Not part of the game.
//   go(20)                    plays on by itself for 20 seconds, or until a dialog opens
//   jump(12, 2, 20, 'dot')    to stop 12 of the third route with that driver and fair gear, and 20 seconds into it
//   onward()                  shops and starts the next stop
// The game keeps what happens, so open a player that may be lost first, and give steer back by loading the page again.
const bot = new Pilot('usual', Math.random);
steer = () => bot.steer(run, 1 / 60);
const go = seconds => { let i = 0; while (i++ < seconds * 60 && !dialogOpen()) tick(1 / 60); return [run.phase, run.stop, Math.round(run.time), run.foes.length, document.querySelector('dialog[open]')?.id]; };
const onward = () => { closeAll(); bot.shop(run); depart(); };
const jump = (stop, route = 0, seconds = 10, driver = 'gus', gear = 1) => {
  closeAll();
  profile.run = run = new Run({ driver, route });
  const guns = dice(stop + route).shuffle(Object.keys(WEAPONS)).slice(0, run.slots);
  run.weapons = guns.map(id => ({ id, tier: Math.min(4, 1 + Math.floor(stop / 5)), dealt: 0 }));
  run.ups = { power: stop * 4 * gear, haste: stop * 3 * gear, bus: stop * 12 * gear, energy: stop * 3 * gear };
  Object.assign(run, { stop, aboard: stop * 2 + 2, phase: 'shop' });
  run.tally();
  run.hull = run.busMax;
  depart();
  return go(seconds);
};
// Plays a whole trip through the page's own buttons, and says how it went. Returns the ids of the dialogs seen.
const trip = (stops = 15) => {
  const seen = {}, press = b => { opened = 0; b.click(); };
  for (let i = 0; i < 3000; i++) {
    go(200);
    const id = document.querySelector('dialog[open]')?.id;
    seen[id] = (seen[id] ?? 0) + 1;
    if (id === 'level') press($('choices').children[bot.sense > 0.5 ? run.choice.findIndex(c => c.rare === Math.max(...run.choice.map(o => o.rare))) : 0]);
    else if (id === 'parcel') press($(i % 5 ? 'keep' : 'swap'));
    else if (id === 'shop') {
      if (run.stop > stops) return seen;
      let twin;
      while ((twin = run.weapons.findIndex((w, n) => run.partner(n) >= 0)) >= 0 && run.weapons.length > 3) { chosen = -1; press($('weapons').children[twin]); press($('chosen').querySelector('.main')); }
      if (run.hull < run.busMax * 0.6 && !$('mend').disabled) press($('mend'));
      const buys = [...document.querySelectorAll('.offer .buy.main')], gun = buys.find(b => b.closest('.offer').querySelector('small'));
      if (buys.length) press(gun ?? buys[0]);
      else if (run.rerolls < 3 && !$('reroll').disabled && run.tickets > 25) press($('reroll'));
      else press($('next'));
    } else return seen;
  }
  return seen;
};
