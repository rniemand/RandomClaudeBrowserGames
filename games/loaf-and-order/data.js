// What is in Loaf and Order: tins, buns, tools, recipes, finds and medals. Everything to balance is here or at the top of sim.js.
// Everything a player owns is saved by its id, and stages by number: never rename an id, and add new tins at the end.

// ---- shapes of tins: how far outside the tin a point is, below 0 inside ----
const len = Math.hypot;
const oval = (x, z, a, b) => (len(x / a, z / b) - 1) * Math.min(a, b);
const box = (x, z, w, h, r) => { const qx = Math.abs(x) - w + r, qz = Math.abs(z) - h + r; return len(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
const limb = (x, z, ax, az, bx, bz, r) => { const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); return len(x - ax - t * (bx - ax), z - az - t * (bz - az)) - r; };
// Joins shapes with a soft corner.
const join = (...d) => d.reduce((a, b) => { const h = Math.max(1.6 - Math.abs(a - b), 0) / 1.6; return Math.min(a, b) - h * h * 0.4; });
const star = (x, z) => join(...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return limb(x, z, 0, 0, Math.cos(a) * 11, Math.sin(a) * 8.2, 2.7); }), oval(x, z, 6, 5.4));

// `ease` makes buns softer in a tin that is harder to guard. `bubbles` is where dough comes up. Each board leans on the rim nearest to its point.
const TINS = [
  { id: 'bowl', name: 'Mixing bowl', text: 'One way in, one way out.', w: 12, h: 8, shape: (x, z) => oval(x, z, 11.5, 7.5), bubbles: [[-6.5, 0]], boards: [[11.5, 0]] },
  { id: 'loaf', name: 'Loaf tin', text: 'Long, and with a way out at each end.', w: 14, h: 7, shape: (x, z) => box(x, z, 13.5, 6.2, 3.6), bubbles: [[-1.6, -2.4], [1.6, 2.4]], boards: [[-13.5, 1], [13.5, -1]] },
  { id: 'ring', name: 'Ring tin', text: 'Tools can stand in the middle too.', w: 13, h: 9.5, shape: (x, z) => Math.max(oval(x, z, 12.5, 9), -oval(x, z, 4.2, 2.6)), bubbles: [[-1.5, -6], [1.5, 6]], boards: [[12.5, 0], [-12.5, 0]], ease: 0.8 },
  { id: 'heart', name: 'Heart tin', text: 'Two lobes, two boards, one big muddle.', w: 12.5, h: 10, shape: (x, z) => join(limb(x, z, -5.4, -4.6, 7.6, 0, 4.4), limb(x, z, -5.4, 4.6, 7.6, 0, 4.4)), bubbles: [[-6.6, -5], [-6.6, 5]], boards: [[4.8, -6], [4.8, 6]], ease: 0.8 },
  { id: 'ginger', name: 'Gingerbread tin', text: 'It comes out of both hands and both feet.', w: 13.5, h: 10.5, shape: (x, z) => Math.max(join(oval(x - 8.6, z, 4.4, 4.4), limb(x, z, -3, 0, 4, 0, 4), limb(x, z, 2.5, 0, 3, -7.6, 2.5), limb(x, z, 2.5, 0, 3, 7.6, 2.5), limb(x, z, -3, 0, -10, -6, 2.7), limb(x, z, -3, 0, -10, 6, 2.7)), -oval(x + 0.5, z, 1.3, 1.3)), bubbles: [[3, -7.6], [3, 7.6], [-10, -6], [-10, 6]], boards: [[13, 0]] },
  { id: 'star', name: 'Star tin', text: 'Up in three points, out at the other two.', w: 14, h: 11, shape: star, bubbles: [[9.5, 0], [2.9, -7], [2.9, 7]], boards: [[-10.9, -6.5], [-10.9, 6.5]], ease: 0.7 },
];

// ---- buns ---- `armour` takes that share of a full bun's health off every single knock; heat and pepper go past it.
const BUNS = [
  { id: 'dough', name: 'Dough ball', text: 'Soft, pale and always the first to run.', r: 0.36, hp: 10, speed: 1.35, cost: 1, pay: 1 },
  { id: 'roll', name: 'Quick roll', text: 'Small and fast.', r: 0.28, hp: 7, speed: 2.5, cost: 1, pay: 1 },
  { id: 'cob', name: 'Big cob', text: 'Slow, and takes a lot of baking.', r: 0.74, hp: 75, speed: 0.95, cost: 4, pay: 7 },
  { id: 'crusty', name: 'Crusty', text: 'Toast and popcorn bounce off its crust. Flames and pepper do not.', r: 0.42, hp: 20, speed: 1.2, cost: 2, pay: 3, armour: 0.18 },
  { id: 'doughnut', name: 'Doughnut', text: 'Falls apart into four doughnut holes.', r: 0.54, hp: 28, speed: 1.25, cost: 2, pay: 2, splits: 4 },
  { id: 'hole', name: 'Doughnut hole', text: 'What is left of a doughnut.', r: 0.23, hp: 6, speed: 2, cost: 1, pay: 1 },
  { id: 'pretzel', name: 'Pretzel', text: 'Runs in zigzags. Cold does not slow it.', r: 0.44, hp: 24, speed: 1.9, cost: 2, pay: 3, warm: true },
  { id: 'boss', name: 'Ringleader', text: 'Huge. Keep it off the boards.', r: 1.45, hp: 900, speed: 0.72, cost: 12, pay: 90, big: true },
];
const BUN = Object.fromEntries(BUNS.map((b, i) => [b.id, i]));
// From which stage a kind comes, and how often next to the others.
const MIX = [['dough', 0, 10], ['roll', 2, 4], ['cob', 4, 0.9], ['crusty', 8, 1.4], ['doughnut', 11, 1.8], ['pretzel', 16, 2.4]];
const BOSSES = [
  { name: 'Sergeant Sourdough', text: 'calls for help', does: 'call' },
  { name: 'Slim Baguette', text: 'makes a dash for it', does: 'dash' },
  { name: 'Don Doughnut', text: 'drops holes everywhere', does: 'drop' },
  { name: 'Madame Brioche', text: 'butters up the others, who run faster', does: 'cheer' },
  { name: 'Count Croissant', text: 'hides under flaky layers', does: 'flake' },
  { name: 'The Upper Crust', text: 'calls for help and dashes', does: 'all' },
];

// ---- tools ---- `dmg` is per knock, or per second for flames and pepper. `every` is in seconds.
const TOOLS = {
  toaster: { name: 'Toaster', text: 'Fires slices of toast at whoever is nearest to getting out.', range: 8.5, every: 0.62, dmg: 4.2, tint: 0xff8a3c },
  butter: { name: 'Butter catapult', text: 'Lobs pats of butter that splat a whole group.', range: 11, every: 2.1, dmg: 9, size: 1.7, tint: 0xffd84a },
  torch: { name: 'Blowtorch', text: 'A short, fierce flame. Goes right through crusts.', range: 5.6, every: 0.1, dmg: 15, arc: 0.3, tint: 0xff5a3c },
  fridge: { name: 'Fridge', text: 'Puffs of cold air slow everybody near it.', range: 5, every: 1.7, dmg: 2, slow: 0.4, lasts: 2, tint: 0x7fd8ff },
  popcorn: { name: 'Popcorn pan', text: 'Popcorn that bounces from one bun to the next.', range: 8, every: 1.25, dmg: 7, jumps: 5, tint: 0xfff0a8 },
  pepper: { name: 'Pepper mill', text: 'Leaves a cloud of pepper. Achoo!', range: 8.5, every: 3.4, dmg: 6.5, size: 1.9, lasts: 4, tint: 0xb6e07a },
  pin: { name: 'Pin roller', text: 'Sends a rolling pin through the whole crowd.', range: 14, every: 3.6, dmg: 15, size: 1.1, tint: 0xd9a066 },
  kettle: { name: 'Kettle', text: 'A blast of steam blows them back where they came from.', range: 6.2, every: 2.8, dmg: 7, arc: 0.5, push: 3.4, tint: 0xd7c6ff },
};
// A master recipe costs stars. Each tool has two, and only one is in use at a time.
const MASTERS = {
  toaster: [{ id: 'fast', name: 'Thin and crispy', text: 'Fires 60% faster, each slice a little weaker', give: t => { t.every /= 1.6; t.dmg *= 0.9; } }, { id: 'thick', name: 'Doorsteps', text: 'Slices splat everybody close by', give: t => { t.splash = 1.1; } }],
  butter: [{ id: 'block', name: 'Whole block', text: 'Splats 45% wider', give: t => { t.size *= 1.45; } }, { id: 'slick', name: 'Butterfingers', text: 'Leaves a slippery patch that slows buns', give: t => { t.slick = true; } }],
  torch: [{ id: 'blue', name: 'Blue flame', text: 'Burns 70% hotter', give: t => { t.dmg *= 1.7; } }, { id: 'flambe', name: 'Flambé', text: 'Buns go on sizzling for three seconds', give: t => { t.burn = 0.45; } }],
  fridge: [{ id: 'deep', name: 'Deep freeze', text: 'Each puff stops them dead for a moment', give: t => { t.freeze = 0.6; } }, { id: 'chest', name: 'Chest freezer', text: 'Reaches 45% further', give: t => { t.range *= 1.45; } }],
  popcorn: [{ id: 'family', name: 'Family bag', text: 'Bounces six more times', give: t => { t.jumps += 6; } }, { id: 'salted', name: 'Salted caramel', text: 'Hits 80% harder', give: t => { t.dmg *= 1.8; } }],
  pepper: [{ id: 'fine', name: 'Extra fine', text: 'Clouds are 40% wider', give: t => { t.size *= 1.4; } }, { id: 'chilli', name: 'Chilli', text: 'Stings 70% more', give: t => { t.dmg *= 1.7; } }],
  pin: [{ id: 'marble', name: 'Marble pin', text: 'Half as wide again, and heavier', give: t => { t.size *= 1.5; t.dmg *= 1.15; } }, { id: 'back', name: 'There and back', text: 'The pin rolls home again', give: t => { t.back = true; } }],
  kettle: [{ id: 'whistle', name: 'Whistler', text: 'Blows them 60% further', give: t => { t.push *= 1.6; } }, { id: 'scald', name: 'Full boil', text: 'Steam bakes three times as well', give: t => { t.dmg *= 3; } }],
};
const MASTER_COST = 5;

// ---- specials ---- `at` ones are aimed with a press.
const SPECIALS = {
  flour: { name: 'Flour bomb', text: 'Press where it should land.', wait: 22, at: true },
  rush: { name: 'Rush hour', text: 'All tools work twice as fast.', wait: 42 },
  glaze: { name: 'Golden glaze', text: 'Every bun pays three times as much.', wait: 55 },
  bigpin: { name: 'The big pin', text: 'Rolls through the whole tin.', wait: 75 },
};

// ---- the recipe tree ---- [x, y] is its place, `from` the recipe it grows out of, `max` how often it can be bought.
// `give(s, n)` changes the sums `s` for `n` times bought.
const more = (tool, key, by) => (s, n) => { s.tools[tool][key] *= 1 + by * n; };
const RECIPES = {
  toaster: { at: [0, 0], max: 1, cost: 0, name: 'Toaster', text: 'Where every good kitchen starts', icon: 'toaster' },
  // tools, up
  toaster2: { at: [0, -1], from: 'toaster', max: 4, cost: 30, grow: 3.4, name: 'Another toaster', text: 'One more toaster', icon: 'toaster', count: 'toaster' },
  toast: { at: [0, -2], from: 'toaster2', max: 8, cost: 30, grow: 1.9, name: 'Thicker slices', text: 'Toast hits 35% harder', icon: 'power', tool: 'toaster', give: more('toaster', 'dmg', 0.35) },
  slots: { at: [0, -3], from: 'toast', max: 3, cost: 600, grow: 7, name: 'Extra slots', text: 'Each toaster fires one more slice', icon: 'multi', tool: 'toaster', give: (s, n) => { s.tools.toaster.shots += n; } },
  butter: { at: [-2, -2], from: 'toaster2', max: 1, cost: 90, name: 'Butter catapult', icon: 'butter', count: 'butter' },
  butter2: { at: [-3, -3], from: 'butter', max: 3, cost: 260, grow: 3.1, name: 'Another catapult', text: 'One more butter catapult', icon: 'butter', count: 'butter' },
  butterP: { at: [-2, -3], from: 'butter', max: 8, cost: 120, grow: 1.9, name: 'Salted butter', text: 'Butter hits 35% harder', icon: 'power', tool: 'butter', give: more('butter', 'dmg', 0.35) },
  butterX: { at: [-2, -4], from: 'butterP', max: 3, cost: 800, grow: 3.5, name: 'Bigger pats', text: 'Butter splats 15% wider', icon: 'wide', tool: 'butter', give: more('butter', 'size', 0.15) },
  torch: { at: [2, -2], from: 'toaster2', max: 1, cost: 260, name: 'Blowtorch', icon: 'torch', count: 'torch' },
  torch2: { at: [3, -3], from: 'torch', max: 3, cost: 700, grow: 3.1, name: 'Another blowtorch', text: 'One more blowtorch', icon: 'torch', count: 'torch' },
  torchP: { at: [2, -3], from: 'torch', max: 8, cost: 320, grow: 1.9, name: 'Hotter flame', text: 'Flames burn 35% hotter', icon: 'power', tool: 'torch', give: more('torch', 'dmg', 0.35) },
  torchX: { at: [2, -4], from: 'torchP', max: 3, cost: 1600, grow: 3.5, name: 'Longer flame', text: 'Flames reach 15% further', icon: 'wide', tool: 'torch', give: more('torch', 'range', 0.15) },
  popcorn: { at: [-4, -4], from: 'butter2', max: 1, cost: 1800, name: 'Popcorn pan', icon: 'popcorn', count: 'popcorn' },
  popcorn2: { at: [-5, -5], from: 'popcorn', max: 3, cost: 4200, grow: 3.1, name: 'Another pan', text: 'One more popcorn pan', icon: 'popcorn', count: 'popcorn' },
  popcornP: { at: [-4, -5], from: 'popcorn', max: 8, cost: 2000, grow: 1.9, name: 'Bigger kernels', text: 'Popcorn hits 35% harder', icon: 'power', tool: 'popcorn', give: more('popcorn', 'dmg', 0.35) },
  popcornX: { at: [-4, -6], from: 'popcornP', max: 3, cost: 9000, grow: 3.5, name: 'Bouncier', text: 'Popcorn bounces twice more', icon: 'multi', tool: 'popcorn', give: (s, n) => { s.tools.popcorn.jumps += 2 * n; } },
  pin: { at: [4, -4], from: 'torch2', max: 1, cost: 6500, name: 'Pin roller', icon: 'pin', count: 'pin' },
  pin2: { at: [5, -5], from: 'pin', max: 3, cost: 15000, grow: 3.1, name: 'Another roller', text: 'One more pin roller', icon: 'pin', count: 'pin' },
  pinP: { at: [4, -5], from: 'pin', max: 8, cost: 7500, grow: 1.9, name: 'Heavier pins', text: 'Pins hit 35% harder', icon: 'power', tool: 'pin', give: more('pin', 'dmg', 0.35) },
  pinX: { at: [4, -6], from: 'pinP', max: 3, cost: 26000, grow: 3.5, name: 'Longer pins', text: 'Pins are 20% wider', icon: 'wide', tool: 'pin', give: more('pin', 'size', 0.2) },
  // heat, right
  heat: { at: [1, 0], from: 'toaster', max: 5, cost: 15, grow: 2.1, name: 'Turn it up', text: 'Everything bakes 20% better', icon: 'heat', give: (s, n) => { s.dmg *= 1 + 0.2 * n; } },
  quick: { at: [2, 0], from: 'heat', max: 5, cost: 70, grow: 2.3, name: 'Quick hands', text: 'All tools work 8% faster', icon: 'fast', give: (s, n) => { s.rate *= 1 + 0.08 * n; } },
  reach: { at: [3, -1], from: 'quick', max: 4, cost: 260, grow: 2.8, name: 'Longer flex', text: 'All tools reach 6% further', icon: 'wide', give: (s, n) => { s.range *= 1 + 0.06 * n; } },
  boss: { at: [4, -1], from: 'reach', max: 4, cost: 1500, grow: 2.8, name: 'Long arm of the loaf', text: 'Ringleaders bake 25% better', icon: 'badge', give: (s, n) => { s.boss *= 1 + 0.25 * n; } },
  heat2: { at: [3, 0], from: 'quick', max: 6, cost: 900, grow: 2.3, name: 'Fan oven', text: 'Everything bakes 25% better', icon: 'heat', give: (s, n) => { s.dmg *= 1 + 0.25 * n; } },
  quick2: { at: [4, 0], from: 'heat2', max: 5, cost: 5000, grow: 2.4, name: 'Mise en place', text: 'All tools work 10% faster', icon: 'fast', give: (s, n) => { s.rate *= 1 + 0.1 * n; } },
  heat3: { at: [5, 0], from: 'quick2', max: 40, cost: 60000, grow: 1.75, name: 'Stone oven', text: 'Everything bakes 20% better, each time', icon: 'heat', give: (s, n) => { s.dmg *= 1.2 ** n; } },
  crit: { at: [3, 1], from: 'quick', max: 5, cost: 400, grow: 2.4, name: 'Extra crispy', text: '5% chance of a double knock', icon: 'crit', give: (s, n) => { s.crit += 0.05 * n; } },
  critP: { at: [4, 1], from: 'crit', max: 4, cost: 3000, grow: 2.7, name: 'Crackling', text: 'Double knocks hit 50% harder still', icon: 'power', give: (s, n) => { s.critBy += 0.5 * n; } },
  // coins, left
  coin: { at: [-1, 0], from: 'toaster', max: 6, cost: 20, grow: 2.2, name: 'Better prices', text: 'Buns pay 15% more', icon: 'coin', give: (s, n) => { s.coin *= 1 + 0.15 * n; } },
  crowd: { at: [-2, 0], from: 'coin', max: 5, cost: 80, grow: 2.5, name: 'More yeast', text: '12% more buns come, and so more coins', icon: 'crowd', give: (s, n) => { s.crowd *= 1 + 0.12 * n; } },
  gold: { at: [-3, -1], from: 'crowd', max: 5, cost: 250, grow: 2.4, name: 'Saffron', text: 'Golden buns come more often. They pay 20 times as much', icon: 'goldbun', give: (s, n) => { s.gold += 0.004 * n; } },
  goldP: { at: [-4, -1], from: 'gold', max: 4, cost: 2400, grow: 2.8, name: 'Gold leaf', text: 'Golden buns pay half as much again', icon: 'coin', give: (s, n) => { s.goldBy *= 1 + 0.5 * n; } },
  luck: { at: [-3, 0], from: 'crowd', max: 4, cost: 600, grow: 2.8, name: 'Sieve', text: 'Lost things turn up 35% more often', icon: 'find', give: (s, n) => { s.luck *= 1 + 0.35 * n; } },
  finish: { at: [-4, 0], from: 'luck', max: 4, cost: 1600, grow: 2.8, name: 'Early delivery', text: 'Finishing a shift pays 20% of its coins again', icon: 'clock', give: (s, n) => { s.finish += 0.2 * n; } },
  dozen: { at: [-5, 0], from: 'finish', max: 3, cost: 30000, grow: 12, name: 'Baker’s dozen', text: 'Every bun counts as more on the way to a million: 3, 6, then 13', icon: 'multi', give: (s, n) => { s.counts = [1, 3, 6, 13][n]; } },
  crowd2: { at: [-3, 1], from: 'crowd', max: 5, cost: 2000, grow: 2.6, name: 'Yeast of all worries', text: 'Another 12% more buns', icon: 'crowd', give: (s, n) => { s.crowd *= 1 + 0.12 * n; } },
  coin2: { at: [-4, 1], from: 'crowd2', max: 8, cost: 6000, grow: 2.3, name: 'Queue at the door', text: 'Buns pay 20% more', icon: 'coin', give: (s, n) => { s.coin *= 1 + 0.2 * n; } },
  // order and hands, down
  order: { at: [0, 1], from: 'toaster', max: 8, cost: 15, grow: 1.9, name: 'Good order', text: '5 more order', icon: 'order', give: (s, n) => { s.order += 5 * n; } },
  guard: { at: [-1, 1], from: 'order', max: 4, cost: 120, grow: 2.7, name: 'Doorstop', text: 'The first 2 buns out of each shift do not count', icon: 'badge', give: (s, n) => { s.guard += 2 * n; } },
  mend: { at: [-1, 2], from: 'guard', max: 3, cost: 900, grow: 3.4, name: 'Tidy as you go', text: 'Order slowly comes back during a shift', icon: 'mend', give: (s, n) => { s.mend += 0.08 * n; } },
  sticky: { at: [1, 1], from: 'order', max: 4, cost: 100, grow: 2.6, name: 'Floured boards', text: 'Buns climb the boards 12% slower', icon: 'board', give: (s, n) => { s.climb *= 1 - 0.12 * n; } },
  order2: { at: [1, 2], from: 'sticky', max: 6, cost: 3000, grow: 2.6, name: 'Rope barriers', text: '20 more order', icon: 'order', give: (s, n) => { s.order += 20 * n; } },
  poke: { at: [0, 2], from: 'order', max: 8, cost: 20, grow: 1.9, name: 'Firm finger', text: 'Your own pokes hit 50% harder', icon: 'poke', give: (s, n) => { s.poke *= 1 + 0.5 * n; } },
  pokeR: { at: [1, 3], from: 'poke', max: 3, cost: 220, grow: 3, name: 'Oven glove', text: 'Your pokes reach 20% wider', icon: 'wide', give: (s, n) => { s.pokeR *= 1 + 0.2 * n; } },
  pokeQ: { at: [-1, 3], from: 'poke', max: 4, cost: 180, grow: 2.8, name: 'Drumming fingers', text: 'You poke 20% faster', icon: 'fast', give: (s, n) => { s.pokeEvery /= 1 + 0.2 * n; } },
  flour: { at: [0, 3], from: 'poke', max: 1, cost: 160, name: 'Flour bomb', text: 'A special: a big puff of flour wherever you press', icon: 'flour', special: 'flour' },
  flour2: { at: [0, 4], from: 'flour', max: 5, cost: 400, grow: 2.4, name: 'Strong flour', text: 'Flour bombs hit 50% harder and are back 8% sooner', icon: 'power', give: (s, n) => { s.flour *= 1 + 0.5 * n; s.waits.flour *= 1 - 0.08 * n; } },
  bigpin: { at: [0, 5], from: 'flour2', max: 1, cost: 9000, name: 'The big pin', text: 'A special: a giant pin rolls through the whole tin', icon: 'pin', special: 'bigpin' },
  bigpin2: { at: [0, 6], from: 'bigpin', max: 5, cost: 14000, grow: 2.5, name: 'Bigger still', text: 'The big pin hits 50% harder and is back 8% sooner', icon: 'power', give: (s, n) => { s.bigpin *= 1 + 0.5 * n; s.waits.bigpin *= 1 - 0.08 * n; } },
  fridge: { at: [-2, 2], from: 'order', max: 1, cost: 420, name: 'Fridge', icon: 'fridge', count: 'fridge' },
  fridge2: { at: [-3, 3], from: 'fridge', max: 2, cost: 1100, grow: 3.4, name: 'Another fridge', text: 'One more fridge', icon: 'fridge', count: 'fridge' },
  fridgeP: { at: [-2, 3], from: 'fridge', max: 6, cost: 600, grow: 2, name: 'Cold snap', text: 'Cold air hits 50% harder', icon: 'power', tool: 'fridge', give: more('fridge', 'dmg', 0.5) },
  fridgeX: { at: [-2, 4], from: 'fridgeP', max: 3, cost: 2200, grow: 3.2, name: 'Colder', text: 'Cold slows buns 7% more, and longer', icon: 'cold', tool: 'fridge', give: (s, n) => { s.tools.fridge.slow += 0.07 * n; s.tools.fridge.lasts += 0.4 * n; } },
  kettle: { at: [-4, 4], from: 'fridge2', max: 1, cost: 11000, name: 'Kettle', icon: 'kettle', count: 'kettle' },
  kettle2: { at: [-5, 5], from: 'kettle', max: 2, cost: 24000, grow: 3.3, name: 'Another kettle', text: 'One more kettle', icon: 'kettle', count: 'kettle' },
  kettleP: { at: [-4, 5], from: 'kettle', max: 8, cost: 12000, grow: 1.9, name: 'Rolling boil', text: 'Steam hits 40% harder', icon: 'power', tool: 'kettle', give: more('kettle', 'dmg', 0.4) },
  kettleX: { at: [-4, 6], from: 'kettleP', max: 3, cost: 36000, grow: 3.2, name: 'Full steam', text: 'Steam blows 20% further', icon: 'wide', tool: 'kettle', give: more('kettle', 'push', 0.2) },
  pepper: { at: [2, 2], from: 'order', max: 1, cost: 900, name: 'Pepper mill', icon: 'pepper', count: 'pepper' },
  pepper2: { at: [3, 3], from: 'pepper', max: 3, cost: 2400, grow: 3.1, name: 'Another mill', text: 'One more pepper mill', icon: 'pepper', count: 'pepper' },
  pepperP: { at: [2, 3], from: 'pepper', max: 8, cost: 1100, grow: 1.9, name: 'Coarse grind', text: 'Pepper stings 35% more', icon: 'power', tool: 'pepper', give: more('pepper', 'dmg', 0.35) },
  pepperX: { at: [2, 4], from: 'pepperP', max: 3, cost: 5000, grow: 3.2, name: 'Hangs about', text: 'Clouds last a second longer', icon: 'clock', tool: 'pepper', give: (s, n) => { s.tools.pepper.lasts += n; } },
  rush: { at: [4, 4], from: 'pepper2', max: 1, cost: 3000, name: 'Rush hour', text: 'A special: all tools work twice as fast for a while', icon: 'fast', special: 'rush' },
  rush2: { at: [4, 5], from: 'rush', max: 4, cost: 6000, grow: 2.6, name: 'Double shift', text: 'Rush hour lasts 1.5 seconds longer', icon: 'clock', give: (s, n) => { s.rush += 1.5 * n; } },
  glaze: { at: [5, 5], from: 'rush', max: 1, cost: 8000, name: 'Golden glaze', text: 'A special: buns pay three times as much for a while', icon: 'goldbun', special: 'glaze' },
  glaze2: { at: [6, 6], from: 'glaze', max: 4, cost: 16000, grow: 2.6, name: 'Second coat', text: 'The glaze lasts 1.5 seconds longer', icon: 'clock', give: (s, n) => { s.glaze += 1.5 * n; } },
};
for (const r of Object.values(RECIPES)) if (r.count && !r.text) r.text = TOOLS[r.count].text;

// ---- lost things ---- Four in each tin. The last of each four is rare and only ringleaders have it.
const FINDS = [
  { id: 'spoon', name: 'Wooden spoon', text: 'Tools hit 4% harder', give: s => { s.dmg *= 1.04; } },
  { id: 'button', name: 'Coat button', text: 'Buns pay 5% more', give: s => { s.coin *= 1.05; } },
  { id: 'marble', name: 'Lucky marble', text: 'Lost things turn up 15% more often', give: s => { s.luck *= 1.15; } },
  { id: 'whistle', name: 'Sergeant’s whistle', text: '10 more order', rare: true, give: s => { s.order += 10; } },
  { id: 'sock', name: 'One sock', text: '3 more order', give: s => { s.order += 3; } },
  { id: 'spring', name: 'Toaster spring', text: 'Toasters fire 8% faster', give: s => { s.tools.toaster.every /= 1.08; } },
  { id: 'comb', name: 'Buttery comb', text: 'Butter hits 10% harder', give: s => { s.tools.butter.dmg *= 1.1; } },
  { id: 'shoelace', name: 'Running shoelace', text: 'All tools work 6% faster', rare: true, give: s => { s.rate *= 1.06; } },
  { id: 'tooth', name: 'Grandad’s tooth', text: 'Ringleaders bake 15% better', give: s => { s.boss *= 1.15; } },
  { id: 'glasses', name: 'Reading glasses', text: 'All tools reach 3% further', give: s => { s.range *= 1.03; } },
  { id: 'match', name: 'Long match', text: 'Blowtorches burn 10% hotter', give: s => { s.tools.torch.dmg *= 1.1; } },
  { id: 'signet', name: 'Sugar signet ring', text: 'One more toaster', rare: true, give: s => { s.tools.toaster.n++; } },
  { id: 'letter', name: 'Soggy love letter', text: 'Buns pay 6% more', give: s => { s.coin *= 1.06; } },
  { id: 'thermometer', name: 'Thermometer', text: 'Tools hit 5% harder', give: s => { s.dmg *= 1.05; } },
  { id: 'magnet', name: 'Fridge magnet', text: 'Fridges reach 12% further', give: s => { s.tools.fridge.range *= 1.12; } },
  { id: 'locket', name: 'Brioche locket', text: '4% chance more of a double knock', rare: true, give: s => { s.crit += 0.04; } },
  { id: 'kernel', name: 'Oldest kernel', text: 'Popcorn bounces once more', give: s => { s.tools.popcorn.jumps++; } },
  { id: 'hanky', name: 'Spotty hanky', text: 'Pepper stings 12% more', give: s => { s.tools.pepper.dmg *= 1.12; } },
  { id: 'glove', name: 'Left oven glove', text: 'Your pokes hit 25% harder', give: s => { s.poke *= 1.25; } },
  { id: 'monocle', name: 'Flaky monocle', text: 'One more butter catapult', rare: true, give: s => { s.tools.butter.n++; } },
  { id: 'watch', name: 'Stopped watch', text: 'Specials are back 6% sooner', give: s => { for (const id in s.waits) s.waits[id] *= 0.94; } },
  { id: 'bell', name: 'Shop bell', text: 'Buns pay 8% more', give: s => { s.coin *= 1.08; } },
  { id: 'compass', name: 'Pastry compass', text: 'Pins roll 10% wider', give: s => { s.tools.pin.size *= 1.1; } },
  { id: 'crown', name: 'The crown of crusts', text: 'Everything hits 12% harder and pays 12% more', rare: true, give: s => { s.dmg *= 1.12; s.coin *= 1.12; } },
];
FINDS.forEach((f, i) => { f.tin = Math.floor(i / 4); });

// ---- medals ---- one star each. `of` says how far along it is and how much is needed.
const MEDALS = [
  { id: 'first', name: 'Fresh from the oven', text: 'Bake 100 buns', of: p => [p.stats.baked, 100] },
  { id: 'k', name: 'Batch of a thousand', text: 'Bake 1,000 buns', of: p => [p.stats.baked, 1000] },
  { id: 'k10', name: 'Breadwinner', text: 'Bake 10,000 buns', of: p => [p.stats.baked, 10000] },
  { id: 'k100', name: 'Rolling in it', text: 'Bake 100,000 buns', of: p => [p.stats.baked, 100000] },
  { id: 'million', name: 'A million buns', text: 'Bake a million buns', of: p => [p.stats.baked, 1000000] },
  { id: 'poke', name: 'Soft touch', text: 'Bake 200 buns with your own finger', of: p => [p.stats.poked, 200] },
  { id: 'gold', name: 'Good as gold', text: 'Bake 25 golden buns', of: p => [p.stats.gold, 25] },
  { id: 'boss', name: 'Case closed', text: 'Bake 3 different ringleaders', of: p => [p.stats.bosses.length, 3] },
  { id: 'bosses', name: 'The whole gang', text: 'Bake all 6 ringleaders', of: p => [p.stats.bosses.length, 6] },
  { id: 'clean', name: 'Nobody leaves', text: 'Finish 5 stages without a single bun getting out', of: p => [p.stages.filter(s => s > 1).length, 5] },
  { id: 'spotless', name: 'Spotless record', text: 'Finish 20 stages without a single bun getting out', of: p => [p.stages.filter(s => s > 1).length, 20] },
  { id: 'kinds', name: 'Fully fitted kitchen', text: 'Own all 8 tools', of: p => [Object.keys(TOOLS).filter(id => p.sums.tools[id].n).length, 8] },
  { id: 'finds', name: 'Lost property', text: 'Find 8 lost things', of: p => [p.finds.length, 8] },
  { id: 'allfinds', name: 'Nothing left to lose', text: 'Find all 24 lost things', of: p => [p.finds.length, 24] },
  { id: 'tray', name: 'Shoulder to shoulder', text: 'Bake 60 buns in one second', of: p => [p.stats.burst, 60] },
  { id: 'late', name: 'Night owl', text: 'Last three minutes of overtime', of: p => [Math.floor(Math.max(...p.overtime)), 180] },
];

const MOODS = {
  gentle: { name: 'Gentle', text: 'Softer, slower buns, and getting out costs half the order', hp: 0.7, speed: 0.85, cost: 0.5, coin: 1 },
  usual: { name: 'Usual', text: 'As the recipe says', hp: 1, speed: 1, cost: 1, coin: 1 },
  brisk: { name: 'Brisk', text: 'Tougher, quicker buns that pay 30% more', hp: 1.4, speed: 1.1, cost: 1, coin: 1.3 },
};
