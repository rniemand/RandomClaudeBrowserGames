// The rules of Fare Fight: a run along a route, stop by stop, and what lasts between runs. No page, drawing or sound here.
// Lengths are in metres and times in seconds. x goes right, z goes towards the viewer, and the bus stands in the middle.

const TAU = Math.PI * 2;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const ARENA = { w: 20, h: 13.5 }, BUS = { w: 4.7, h: 1.45 };
const WALK = 5.7; // How fast the driver runs, before anything that changes it.
const STOPS = 15, TIERS = 4, MOST_FOES = 100;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// Where children wait for the bus.
const SPOTS = [[-16, -9.5], [0, -11], [16, -9.5], [16, 9.5], [0, 11], [-16, 9.5]];

// Everything an item, a driver or an upgrade can change. `pc` shows a percent sign. The first 15 are listed in the shop.
const STATS = {
  power: { name: 'Power', pc: true, text: 'How hard everything hits' },
  haste: { name: 'Haste', pc: true, text: 'How quickly weapons work' },
  reach: { name: 'Reach', pc: true, text: 'How far weapons get' },
  crit: { name: 'Spot on', pc: true, text: 'Chance of a hit that counts double' },
  walk: { name: 'Speed', pc: true, text: 'How fast you run' },
  energy: { name: 'Energy', text: 'What you can take before you have to sit down' },
  rest: { name: 'Recovery', text: 'How quickly energy comes back' },
  pad: { name: 'Padding', text: 'Makes knocks smaller' },
  dodge: { name: 'Dodge', pc: true, text: 'Chance that a knock misses you, 60% at most' },
  grab: { name: 'Grab', pc: true, text: 'How far tickets jump to you' },
  luck: { name: 'Luck', text: 'Better things in the shop, and more snacks' },
  pay: { name: 'Pay', text: 'Tickets after every stop' },
  bus: { name: 'Bus', text: 'What the bus can take' },
  plate: { name: 'Bumper', text: 'Makes knocks on the bus smaller' },
  fix: { name: 'Repair', text: 'How quickly the bus mends itself' },
  pen: { name: 'Stationery', pc: true }, lunch: { name: 'Lunch', pc: true }, sport: { name: 'Sports', pc: true }, road: { name: 'Road', pc: true }, music: { name: 'Music', pc: true },
  pierce: { name: 'Pierce' }, wide: { name: 'Splash size', pc: true }, again: { name: 'Double go', pc: true }, kids: { name: 'Paper balls', pc: true },
  interest: { name: 'Interest', pc: true }, honk: { name: 'Honk' }, bubble: { name: 'Bubbles' }, near: { name: 'Whistle' }, learn: { name: 'Learning', pc: true }, hop: { name: 'Spring' },
};
const SHOWN = Object.keys(STATS).slice(0, 15), FAMILIES = ['pen', 'lunch', 'sport', 'road', 'music'];
const BASE = { crit: 5, energy: 20, rest: 2, pay: 6, bus: 100, fix: 0.2 };
// Different weapons of one family: what 2, 3 and 4 of them add.
const SETS = {
  pen: [{ haste: 6 }, { haste: 14 }, { haste: 25 }],
  lunch: [{ energy: 5, rest: 2 }, { energy: 10, rest: 5 }, { energy: 18, rest: 9 }],
  sport: [{ crit: 6 }, { crit: 13, walk: 4 }, { crit: 22, walk: 9 }],
  road: [{ plate: 2, bus: 10 }, { plate: 4, bus: 25 }, { plate: 7, bus: 50 }],
  music: [{ reach: 8, luck: 8 }, { reach: 16, luck: 18 }, { reach: 28, luck: 32 }],
};

// `act` is how a weapon works: shot, lob, swing (an arc), poke (a line), orbit, chain or drop.
// A number that grows with the tier is a list of four.
const TIER_DAMAGE = [1, 1.65, 2.65, 4.3], TIER_WAIT = [1, 0.93, 0.86, 0.78], TIER_PRICE = [1, 2.1, 4.2, 8];
const WEAPONS = {
  planes: { name: 'Paper Planes', family: 'pen', act: 'shot', damage: 4.5, wait: 1.15, range: 9, n: [2, 2, 3, 4], speed: 8.5, seek: 7, size: 0.25, spread: 0.7, price: 16, text: 'Find their own way' },
  bands: { name: 'Elastic Bands', family: 'pen', act: 'shot', damage: 4.4, wait: 0.5, range: 7.5, speed: 17, size: 0.2, price: 15, text: 'Quick little pings' },
  crayons: { name: 'Wax Crayons', family: 'pen', act: 'shot', damage: 8.2, wait: 1.1, range: 8.5, speed: 15, size: 0.28, pierce: [2, 3, 4, 6], price: 18, text: 'Go right through a row' },
  glue: { name: 'Glue Pot', family: 'pen', act: 'lob', damage: 5, wait: 2.3, range: 7.5, blast: 1.7, puddle: { kind: 'glue', time: 3.6, slow: 0.5, share: 0.5 }, price: 17, text: 'Leaves a sticky puddle' },
  apple: { name: 'Crunchy Apple', family: 'lunch', act: 'shot', damage: 15, wait: 1.25, range: 8.5, speed: 14, size: 0.3, push: 5, price: 16, text: 'One good solid thump' },
  peas: { name: 'Pea Shooter', family: 'lunch', act: 'shot', damage: 3.9, wait: 1, range: 5, n: [5, 5, 6, 7], speed: 15, size: 0.16, spread: 0.6, push: 1.5, price: 17, text: 'A whole mouthful, close by' },
  custard: { name: 'Cold Custard', family: 'lunch', act: 'lob', damage: 12, wait: 1.9, range: 7.5, blast: 2, price: 20, text: 'Splats a whole crowd' },
  banana: { name: 'Banana Skins', family: 'lunch', act: 'drop', damage: 25, wait: 1.7, range: 0, blast: 1.3, stun: 1.2, price: 16, text: 'Lie about until one slips' },
  dodgeball: { name: 'Dodgeball', family: 'sport', act: 'shot', damage: 6.5, wait: 1.2, range: 8, speed: 13, size: 0.34, hops: [2, 3, 4, 5], push: 2, price: 19, text: 'Bounces on to the next' },
  disc: { name: 'Flying Disc', family: 'sport', act: 'shot', damage: 9, wait: 1.55, range: 6.5, speed: 11, size: 0.4, back: true, pierce: 99, price: 18, text: 'Out and back, through all' },
  rope: { name: 'Skipping Rope', family: 'sport', act: 'swing', damage: 14.5, wait: 1.05, range: 3.1, arc: Math.PI, push: 2, price: 17, text: 'Sweeps all round you' },
  yoyo: { name: 'Yo-yo', family: 'sport', act: 'poke', damage: 11, wait: 0.78, range: 4.3, size: 0.5, push: 1.5, price: 16, text: 'Flicks out in a line' },
  sign: { name: 'Stop Sign', family: 'road', act: 'swing', damage: 20, wait: 1.25, range: 3, arc: 1, push: 4, stun: 0.7, price: 18, text: 'Stops them in their tracks' },
  cones: { name: 'Traffic Cones', family: 'road', act: 'orbit', damage: 16, wait: 0.42, range: 2.6, n: [2, 3, 4, 5], size: 0.42, push: 3, price: 19, text: 'Circle round you' },
  horn: { name: 'Air Horn', family: 'road', act: 'swing', damage: 9.5, wait: 1.8, range: 5.5, arc: 0.6, push: 9, price: 17, text: 'Blows them away' },
  tyre: { name: 'Spare Tyre', family: 'road', act: 'shot', damage: 12, wait: 2.1, range: 11, speed: 8, size: 0.62, pierce: 99, push: 4, price: 20, text: 'Rolls over everything' },
  recorder: { name: 'Squeaky Recorder', family: 'music', act: 'shot', damage: 6.5, wait: 0.95, range: 6.5, speed: 9, size: 0.7, pierce: [3, 4, 5, 7], price: 16, text: 'Wide, wobbly notes' },
  triangle: { name: 'Triangle', family: 'music', act: 'chain', damage: 6.6, wait: 1.35, range: 7, hops: [2, 3, 4, 6], price: 19, text: 'Its ting leaps about' },
  drum: { name: 'Marching Drum', family: 'music', act: 'swing', damage: 15, wait: 1.8, range: 3.8, arc: Math.PI, push: 3, stun: 0.5, price: 18, text: 'Thumps all who are near' },
  tuba: { name: 'Tuba', family: 'music', act: 'shot', damage: 17, wait: 2, range: 9, speed: 7.5, size: 0.55, blast: 1.8, push: 3, price: 21, text: 'A huge note that bursts' },
};
const atTier = (v, tier, otherwise = 0) => Array.isArray(v) ? v[tier - 1] : v ?? otherwise;

// `rare` is 1 to 4. `most` is how many one can have. The page writes out `mods` by itself, `text` adds what they do not say.
const ITEMS = {
  flask: { name: 'Flask of Tea', rare: 1, mods: { rest: 4, walk: -2 } },
  dice: { name: 'Furry Dice', rare: 1, mods: { luck: 12, crit: 2, pad: -1 } },
  vest: { name: 'High-vis Vest', rare: 1, mods: { pad: 2, dodge: -3 } },
  wellies: { name: 'Wellies', rare: 1, mods: { pad: 1, energy: 4, walk: -3 } },
  laces: { name: 'Double Knots', rare: 1, mods: { walk: 5, luck: -3 } },
  sandwich: { name: 'Egg Sandwich', rare: 1, mods: { energy: 6, grab: -10 } },
  mints: { name: 'Strong Mints', rare: 1, mods: { haste: 7, energy: -2 } },
  gloves: { name: 'Driving Gloves', rare: 1, mods: { power: 7, grab: -12 } },
  glasses: { name: 'Thick Glasses', rare: 1, mods: { reach: 11, walk: -2 } },
  magnet: { name: 'Fridge Magnet', rare: 1, mods: { grab: 35, power: -2 } },
  coppers: { name: 'Jar of Coppers', rare: 1, mods: { pay: 5, haste: -3 } },
  wax: { name: 'Bus Wax', rare: 1, mods: { bus: 15, reach: -3 } },
  bumper: { name: 'Rubber Bumper', rare: 1, mods: { plate: 2, walk: -2 } },
  sponge: { name: 'Soapy Sponge', rare: 1, mods: { fix: 0.3, power: -3 } },
  gum: { name: 'Bubble Gum', rare: 1, mods: { crit: 5, dodge: -2 } },
  honker: { name: 'Musical Horn', rare: 2, most: 1, mods: { honk: 1, reach: -4 }, text: 'When the bus is hit it honks, and blows them all back. Once every 8 seconds' },
  shoes: { name: 'Running Shoes', rare: 2, mods: { walk: 8, dodge: 5, pad: -2 } },
  espresso: { name: 'Double Espresso', rare: 2, mods: { haste: 15, energy: -5 } },
  brake: { name: 'Handbrake', rare: 2, mods: { power: 15, walk: -4 } },
  map: { name: 'Upside-down Map', rare: 2, mods: { luck: 24, reach: -6 } },
  toolbox: { name: 'Toolbox', rare: 2, mods: { fix: 0.6, plate: 1, power: -5 } },
  whistle: { name: 'Shiny Whistle', rare: 2, most: 1, mods: { near: 1, dodge: -2 }, text: 'Children wait closer to the bus' },
  pencils: { name: 'Pencil Case', rare: 2, mods: { pen: 25, pay: -2 } },
  tuck: { name: 'Tuck Box', rare: 2, mods: { lunch: 25, walk: -3 } },
  kit: { name: 'PE Kit', rare: 2, mods: { sport: 25, rest: -2 } },
  works: { name: 'Roadworks Lamp', rare: 2, mods: { road: 25, haste: -4 } },
  radio: { name: 'Crackly Radio', rare: 2, mods: { music: 25, luck: -6 } },
  pillow: { name: 'Travel Pillow', rare: 2, mods: { energy: 11, dodge: -4 } },
  tape: { name: 'Sticky Tape', rare: 2, mods: { bus: 30, haste: -5 } },
  stripes: { name: 'Go-faster Stripes', rare: 3, mods: { walk: 9, haste: 14, pad: -2 } },
  lens: { name: 'Magnifying Glass', rare: 3, mods: { crit: 12, reach: 12, haste: -7 } },
  spring: { name: 'Loaded Spring', rare: 3, most: 2, mods: { pierce: 1, power: -6 }, text: 'Everything thrown goes through one more' },
  ladle: { name: 'Giant Ladle', rare: 3, most: 3, mods: { wide: 25, power: 8, walk: -3 } },
  seats: { name: 'Back Seat', rare: 3, most: 2, mods: { kids: 80, pay: -4 }, text: 'Children aboard throw harder' },
  piggy: { name: 'Piggy Bank', rare: 3, most: 1, mods: { interest: 15, power: -4 }, text: 'Adds to the tickets you keep after a stop, 40 at most' },
  cape: { name: 'Superhero Cape', rare: 3, mods: { power: 24, dodge: 6, bus: -20 } },
  cardboard: { name: 'Cardboard Armour', rare: 3, mods: { pad: 6, energy: 7, walk: -5 } },
  teddy: { name: 'Lucky Teddy', rare: 3, mods: { luck: 40, crit: 7, power: -6 } },
  crown: { name: 'Paper Crown', rare: 4, mods: { power: 38, energy: 10, pad: -4 } },
  turbo: { name: 'Turbocharger', rare: 4, mods: { haste: 34, walk: 8, bus: -25 } },
  wheel: { name: 'Golden Wheel', rare: 4, most: 1, mods: { power: 15, haste: 15, crit: 9, pay: 10, grab: -30 } },
  exhaust: { name: 'Twin Exhaust', rare: 4, most: 2, mods: { again: 22, reach: -8 }, text: 'Weapons sometimes go twice' },
  bubbles: { name: 'Bubble Machine', rare: 4, most: 2, mods: { bubble: 8, plate: 3, haste: -5 }, text: 'Bubbles catch the first 8 knocks on the bus at every stop' },
  ejector: { name: 'Bouncy Seat', rare: 4, most: 1, mods: { hop: 1, energy: 12, rest: 4, luck: -10 }, text: 'You sit down for half as long, and everyone near is thrown back' },
};
const ITEM_PRICE = [0, 14, 31, 60, 105];
// What a level can bring, by how rare it is.
const UPGRADES = {
  power: [6, 9, 13, 18], haste: [5, 8, 12, 17], reach: [6, 10, 15, 22], crit: [3, 5, 8, 11], walk: [3, 5, 7, 10], energy: [4, 6, 9, 13], rest: [2, 3, 5, 7], pad: [1, 2, 3, 4],
  dodge: [3, 5, 7, 10], luck: [8, 13, 19, 27], pay: [3, 5, 7, 10], grab: [15, 25, 38, 55], bus: [14, 22, 32, 45], plate: [1, 2, 3, 4], fix: [0.2, 0.35, 0.5, 0.8],
};

// `badge` is what has to be won first. `guns` are the weapons to choose from at the start.
const DRIVERS = {
  gus: { name: 'Gus Stopp', mods: { bus: 20, energy: 5, power: 5 }, guns: ['apple', 'bands', 'sign', 'custard'], text: 'Has driven the 42 since before it was the 42.' },
  dot: { name: 'Dot Dashwood', mods: { walk: 18, dodge: 12, grab: 40, energy: -5 }, guns: ['bands', 'yoyo', 'planes', 'rope'], text: 'Never late. Never sits still either.' },
  crumb: { name: 'Bertie Crumb', badge: 'kids', mods: { lunch: 30, energy: 10, rest: 3, haste: -8 }, guns: ['peas', 'custard', 'apple', 'banana'], text: 'Runs the canteen and drives on Tuesdays.' },
  parker: { name: 'Coach Parker', badge: 'boss', mods: { sport: 30, crit: 8, walk: 5, luck: -15 }, guns: ['dodgeball', 'rope', 'disc', 'yoyo'], text: 'A coach who drives a coach.' },
  penny: { name: 'Penny Fare', badge: 'rich', mods: { pay: 8, luck: 20, grab: 25, power: -12 }, cheap: 0.12, guns: ['bands', 'triangle', 'planes', 'horn'], text: 'Always has the right change. The shop costs 12% less.' },
  manny: { name: 'Manny Fold', badge: 'far', mods: { road: 30, bus: 40, fix: 0.8, plate: 2, walk: -8 }, guns: ['cones', 'tyre', 'sign', 'horn'], text: 'Built the engine out of two other engines.' },
  melody: { name: 'Melody Horne', badge: 'best', mods: { music: 30, reach: 15, haste: 5, energy: -7 }, guns: ['recorder', 'drum', 'triangle', 'tuba'], text: 'The whole bus sings. It has no choice.' },
  nana: { name: 'Nana Knotts', badge: 'win', mods: { pen: 30, haste: 8, kids: 100, walk: -8 }, guns: ['planes', 'crayons', 'glue', 'bands'], text: 'Children aboard throw twice as hard for Nana.' },
  otto: { name: 'Otto Pilot', badge: 'win2', slots: 3, mods: { power: 90, reach: 10, pad: 3, dodge: -20 }, guns: ['tyre', 'horn', 'triangle', 'crayons'], text: 'A robot with only 3 weapon slots, but what arms.' },
};
// hp, hurt, crowd and pace multiply the foes'. The first route is for learning the game. `big` is how likely a pack is one jumbo instead.
const ROUTES = [
  { name: 'Morning Run', hp: 0.85, hurt: 0.75, crowd: 0.95, pace: 0.88, big: 0.05, text: 'Sunshine all the way to school' },
  { name: 'Rainy Thursday', hp: 1.15, hurt: 1.1, crowd: 1.05, big: 0.06, early: 'umbrella', text: 'Umbrellas turn up early' },
  { name: 'Windy Term', hp: 1.3, hurt: 1.2, crowd: 1.12, big: 0.07, early: 'book', text: 'Library books on the wing' },
  { name: 'Snow Day', hp: 1.48, hurt: 1.3, crowd: 1.18, big: 0.13, text: 'Twice as many jumbos' },
  { name: 'Night Trip', hp: 1.65, hurt: 1.4, crowd: 1.25, big: 0.1, twins: true, text: 'Bosses bring a friend' },
];

// Lost property. `wants` is what it goes for. `cost` is its share of what a stop sends, `from` the first stop it can come to.
const FOES = {
  sock: { name: 'Odd Sock', hp: 7, speed: 2.1, hurt: 3, size: 0.42, wants: 'bus', pay: 1, cost: 1, from: 1, pack: 4 },
  mitten: { name: 'Lone Mitten', hp: 4.5, speed: 3.4, hurt: 3, size: 0.34, wants: 'me', pay: 1, cost: 0.9, from: 2, pack: 5 },
  lunchbox: { name: 'Snapping Lunchbox', hp: 26, speed: 1.45, hurt: 6, size: 0.6, wants: 'bus', pay: 3, cost: 3.4, from: 3, pack: 1 },
  shoe: { name: 'Runaway Trainer', hp: 12, speed: 2.4, hurt: 7, size: 0.45, wants: 'me', act: 'dash', pay: 2, cost: 2, from: 4, pack: 2 },
  umbrella: { name: 'Grumpy Umbrella', hp: 12, speed: 1.9, hurt: 5.5, size: 0.5, wants: 'me', act: 'spit', pay: 2, cost: 2.3, from: 6, pack: 2 },
  clock: { name: 'Alarm Clock', hp: 16, speed: 2.7, hurt: 15, size: 0.5, wants: 'bus', act: 'fuse', pay: 3, cost: 3.6, from: 7, pack: 1 },
  book: { name: 'Overdue Book', hp: 11, speed: 2.9, hurt: 4, size: 0.5, wants: 'bus', flies: true, pay: 2, cost: 1.9, from: 8, pack: 3 },
  backpack: { name: 'Stuffed Backpack', hp: 44, speed: 1.5, hurt: 9, size: 0.75, wants: 'me', bursts: 4, pay: 4, cost: 5.5, from: 9, pack: 1 },
  wallet: { name: 'Lost Wallet', hp: 22, speed: 3.6, hurt: 0, size: 0.45, wants: 'away', pay: 14, cost: 0, from: 99, pack: 1 },
  gymbag: { name: 'The Forgotten Gym Bag', boss: ['charge', 'stink'], hp: 330, speed: 1.5, hurt: 8, size: 1.35, wants: 'bus', pay: 30, from: 99 },
  accordion: { name: 'The Wheezy Accordion', boss: ['fan', 'ring'], hp: 310, speed: 1.3, hurt: 7, size: 1.35, wants: 'bus', pay: 30, from: 99 },
  flamingo: { name: 'The Inflatable Flamingo', boss: ['slam', 'call'], hp: 320, speed: 1.6, hurt: 8, size: 1.4, wants: 'bus', pay: 30, from: 99 },
  box: { name: 'The Lost Property Box', boss: ['call', 'ring', 'slam', 'charge'], hp: 480, speed: 1.35, hurt: 9, size: 1.7, wants: 'bus', pay: 50, from: 99 },
};
const BOSSES = ['gymbag', 'accordion', 'flamingo'];

// What stars buy between runs. It stays for ever.
const DEPOT = {
  bus: { name: 'Stronger bus', most: 5, cost: 8, mods: { bus: 12 } },
  energy: { name: 'Big breakfast', most: 5, cost: 7, mods: { energy: 3 } },
  power: { name: 'Press-ups', most: 5, cost: 10, mods: { power: 5 } },
  haste: { name: 'Quick fingers', most: 5, cost: 10, mods: { haste: 4 } },
  walk: { name: 'Better boots', most: 4, cost: 8, mods: { walk: 3 } },
  learn: { name: 'Evening classes', most: 4, cost: 10, mods: { learn: 6 }, text: 'Levels come sooner' },
  purse: { name: 'Pocket money', most: 4, cost: 6, text: 'Start with 10 more tickets' },
  early: { name: 'Early birds', most: 3, cost: 9, text: 'Start with 2 more children aboard' },
  reroll: { name: 'Shop loyalty card', most: 2, cost: 18, text: 'One more free reroll in every shop' },
  choice: { name: 'Fourth choice', most: 1, cost: 30, text: 'Choose from 4 when you level up' },
  tow: { name: 'Breakdown cover', most: 1, cost: 35, text: 'Once a run, a broken bus gets going again' },
};

// `of` gives how far it is and how much it takes. Winning one also brings its stars.
const BADGES = [
  { id: 'kids', name: 'All Aboard', text: 'Fetch 12 children', stars: 4, of: p => [p.totals.kids, 12] },
  { id: 'boss', name: 'Bag Packed', text: 'Beat a boss', stars: 5, of: p => [p.totals.bosses, 1] },
  { id: 'rich', name: 'Exact Change', text: 'Collect 800 tickets', stars: 5, of: p => [p.totals.tickets, 800] },
  { id: 'far', name: 'Two Thirds There', text: 'Clear stop 10', stars: 6, of: p => [p.totals.far, 10] },
  { id: 'best', name: 'Top Marks', text: 'Make a weapon of tier 4', stars: 6, of: p => [p.totals.tier, 4] },
  { id: 'win', name: 'On Time', text: 'Reach the school', stars: 10, of: p => [p.totals.wins, 1] },
  { id: 'win2', name: 'Whatever the Weather', text: 'Finish the Rainy Thursday route', stars: 12, of: p => [Math.min(p.open, 2), 2] },
  { id: 'win5', name: 'Night Driver', text: 'Finish the Night Trip', stars: 30, of: p => [Math.min(p.open, 5), 5] },
  { id: 'set', name: 'Matching Set', text: 'Hold 4 different weapons of one family', stars: 8, of: p => [p.totals.set, 4] },
  { id: 'foes1', name: 'Tidy Up', text: 'Sort 1,000 pieces of lost property', stars: 6, of: p => [p.totals.foes, 1000] },
  { id: 'foes2', name: 'Spotless', text: 'Sort 10,000 pieces of lost property', stars: 20, of: p => [p.totals.foes, 10000] },
  { id: 'kids2', name: 'Full House', text: 'Fetch 150 children', stars: 15, of: p => [p.totals.kids, 150] },
  { id: 'clean', name: 'Not a Scratch', text: 'Clear stop 5 or later without a knock on the bus', stars: 10, of: p => [p.totals.clean, 1] },
  { id: 'wallet', name: 'Finders Keepers', text: 'Catch 10 lost wallets', stars: 8, of: p => [p.totals.wallets, 10] },
  { id: 'late', name: 'Overtime', text: 'Clear stop 20', stars: 15, of: p => [p.totals.far, 20] },
  { id: 'crew', name: 'Full Rota', text: 'Reach the school with 5 different drivers', stars: 20, of: p => [Object.keys(p.won).length, 5] },
];
const TOTALS = ['kids', 'bosses', 'tickets', 'far', 'tier', 'wins', 'set', 'foes', 'clean', 'wallets', 'runs', 'time'], HIGHEST = ['far', 'tier', 'set'];

// ---- the ground ----
// How far a point is from the bus, and the way out from it.
function busGap(x, z) {
  const dx = x - clamp(x, -BUS.w, BUS.w), dz = z - clamp(z, -BUS.h, BUS.h), d = Math.hypot(dx, dz);
  if (d > 0) return { d, x: dx / d, z: dz / d };
  const wide = BUS.w - Math.abs(x), deep = BUS.h - Math.abs(z);
  return wide < deep ? { d: -wide, x: Math.sign(x) || 1, z: 0 } : { d: -deep, x: 0, z: Math.sign(z) || 1 };
}
function crosses(x, z, tx, tz, w, h) {
  let from = 0, to = 1;
  for (const [p, d, half] of [[x, tx - x, w], [z, tz - z, h]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= half) return false; continue; }
    const a = (-half - p) / d, b = (half - p) / d;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  return from < to;
}
// Where to head next on the way to a place, round the bus if it is in between. `r` is how wide the walker is.
function wayTo(x, z, tx, tz, r) {
  // A place close to the bus must not count as inside it.
  r = clamp(busGap(tx, tz).d - 0.02, 0, r * 0.9);
  const w = BUS.w + r, h = BUS.h + r;
  if (!crosses(x, z, tx, tz, w, h)) return [tx, tz];
  let best = [tx, tz], least = Infinity;
  for (const [sx, sz] of CORNERS) {
    const cx = sx * (w + r * 0.25 + 0.1), cz = sz * (h + r * 0.25 + 0.1);
    if (crosses(x, z, cx, cz, w, h)) continue;
    const near = Math.hypot(cx - x, cz - z);
    const long = near + Math.hypot(tx - cx, tz - cz) + (crosses(cx, cz, tx, tz, w, h) ? 3 : 0);
    if (long < least && near > 0.05) { least = long; best = [cx, cz]; }
  }
  return best;
}

const stopTime = n => Math.min(46, 21 + n * 1.7);
const isBoss = n => n % 5 === 0;
const softer = pad => (pad >= 0 ? 1 / (1 + pad / 13) : 2 - 1 / (1 - pad / 13));
const levelNeeds = level => Math.round(9 + level * 5.5 + level ** 2 * 0.22);
const hardness = n => 1 + 0.24 * (n - 1) + 0.068 * (n - 1) ** 2 + (n > STOPS ? 1.2 * (n - STOPS) ** 2 : 0);

// ---- one run ----
class Run {
  // `chance` gives numbers from 0 up to 1.
  constructor({ driver = 'gus', weapon, route = 0, gentle = false, depot = {} } = {}, chance = Math.random) {
    this.chance = chance;
    this.driver = driver;
    this.route = route;
    this.gentle = gentle;
    this.depot = { ...depot };
    this.stop = 1;
    this.phase = 'ready';
    this.tickets = 10 * (depot.purse ?? 0);
    this.xp = 0;
    this.level = 1;
    this.picks = 0;
    this.parcels = 0;
    this.weapons = [{ id: weapon ?? DRIVERS[driver].guns[0], tier: 1, dealt: 0 }];
    this.items = {};
    this.ups = {};
    this.aboard = 2 + 2 * (depot.early ?? 0);
    this.offers = [];
    this.choice = null;
    this.gift = null;
    this.rerolls = 0;
    this.towed = false;
    this.won = false;
    this.bosses = this.chance() < 0.5 ? [0, 1, 2] : [2, 0, 1];
    if (this.chance() < 0.5) this.bosses.reverse();
    // Everything since it was last added to the profile.
    this.fresh = this.noFresh();
    this.sums = { kids: 0, foes: 0, time: 0 };
    this.events = [];
    this.input = { x: 0, z: 0 };
    this.tally();
    this.hull = this.busMax;
    this.clearField();
  }
  noFresh() { return Object.fromEntries(TOTALS.map(id => [id, 0])); }
  clearField() {
    this.me = { x: 0, z: 3.4, energy: this.maxEnergy, safe: 0, down: 0, falls: 0, yaw: 0, vx: 0, vz: 0 };
    this.foes = []; this.shots = []; this.darts = []; this.lobs = []; this.zones = []; this.traps = []; this.drops = []; this.kids = []; this.slams = [];
    this.spin = 0;
    this.time = 0;
  }
  get slots() { return DRIVERS[this.driver].slots ?? 6; }
  get maxEnergy() { return Math.max(5, Math.round(this.s.energy)); }
  get busMax() { return Math.max(30, Math.round(this.s.bus)); }
  get boss() { return this.foes.find(f => f.boss); }
  get left() { return Math.max(0, this.length - this.time); }

  // Adds up everything that changes a stat. Call it after any change.
  tally() {
    const s = this.s = Object.fromEntries(Object.keys(STATS).map(id => [id, BASE[id] ?? 0]));
    const add = (mods = {}, times = 1) => { for (const id in mods) s[id] += mods[id] * times; };
    add(DRIVERS[this.driver].mods);
    for (const id in this.depot) add(DEPOT[id].mods, this.depot[id]);
    for (const id in this.items) add(ITEMS[id].mods, this.items[id]);
    add(this.ups);
    s.energy += this.level - 1;
    for (const f of FAMILIES) add(SETS[f][this.kindsOf(f) - 2]);
    if (this.hull > this.busMax) this.hull = this.busMax;
  }
  kindsOf(family) { return Math.min(4, new Set(this.weapons.filter(w => WEAPONS[w.id].family === family).map(w => w.id)).size); }
  // What a weapon comes to with everything counted in.
  figures({ id, tier }) {
    const w = WEAPONS[id], { s } = this;
    return {
      damage: Math.max(1, w.damage * TIER_DAMAGE[tier - 1] * Math.max(0.2, 1 + (s.power + s[w.family]) / 100)),
      wait: w.wait * TIER_WAIT[tier - 1] / Math.max(0.35, 1 + s.haste / 100),
      range: w.range * Math.max(0.5, 1 + s.reach / 100 * (w.act === 'swing' || w.act === 'orbit' ? 0.6 : 1)),
      blast: (w.blast ?? 0) * (1 + s.wide / 100),
      n: atTier(w.n, tier, 1), hops: atTier(w.hops, tier), pierce: atTier(w.pierce, tier) + s.pierce,
    };
  }

  // ---- the shop and the choices ----
  roll() {
    const n = this.stop - 1, luck = Math.max(0.3, 1 + this.s.luck / 100), r = this.chance();
    const four = clamp((n - 6) * 0.007 * luck, 0, 0.1), three = clamp((n - 3) * 0.022 * luck, 0, 0.28), two = clamp((n - 0.5) * 0.07 * luck, 0, 0.6);
    return r < four ? 4 : r < four + three ? 3 : r < four + three + two ? 2 : 1;
  }
  pick(list) { return list[Math.floor(this.chance() * list.length)]; }
  priceOf(base, tier = 0) {
    const inflation = 1 + 0.045 * (this.stop - 1), less = 1 - (DRIVERS[this.driver].cheap ?? 0);
    return Math.max(1, Math.round(base * (tier ? TIER_PRICE[tier - 1] : 1) * inflation * less));
  }
  offer(weapon) {
    const rare = this.roll();
    if (weapon) {
      const mine = this.weapons.map(w => w.id), r = this.chance(), all = Object.keys(WEAPONS);
      const kin = all.filter(id => mine.some(m => WEAPONS[m].family === WEAPONS[id].family));
      const id = this.pick(r < 0.4 && mine.length ? mine : r < 0.6 && kin.length ? kin : all);
      return { type: 'weapon', id, tier: rare, price: this.priceOf(WEAPONS[id].price, rare), lock: false };
    }
    const free = Object.keys(ITEMS).filter(id => ITEMS[id].rare === rare && (this.items[id] ?? 0) < (ITEMS[id].most ?? 99) && !this.offers.some(o => o?.id === id));
    const id = this.pick(free);
    return { type: 'item', id, price: this.priceOf(ITEM_PRICE[rare] * (0.92 + this.chance() * 0.16)), lock: false };
  }
  stock() {
    const kept = this.offers.filter(o => o?.lock);
    this.offers = kept;
    let guns = kept.filter(o => o.type === 'weapon').length;
    while (this.offers.length < 4) {
      const weapon = (this.stop <= 3 && guns < 2) || this.chance() < 0.38;
      if (weapon) guns++;
      this.offers.push(this.offer(weapon));
    }
  }
  get rerollCost() {
    const paid = this.rerolls - 1 - (this.depot.reroll ?? 0);
    return paid < 0 ? 0 : 1 + Math.floor(this.stop * 0.5) + paid * (1 + Math.floor(this.stop * 0.4));
  }
  reroll() {
    if (!['shop', 'level'].includes(this.phase) || this.tickets < this.rerollCost) return false;
    if (this.phase === 'shop' && this.offers.every(o => o?.lock)) return false;
    this.tickets -= this.rerollCost;
    this.rerolls++;
    if (this.phase === 'shop') this.stock();
    else this.rollChoice();
    return true;
  }
  lock(i) { if (this.offers[i]) this.offers[i].lock = !this.offers[i].lock; }
  partner(i) {
    const w = this.weapons[i];
    return w && w.tier < TIERS ? this.weapons.findIndex((o, j) => j !== i && o.id === w.id && o.tier === w.tier) : -1;
  }
  // Why something cannot be bought, or nothing if it can.
  refuse(i) {
    const o = this.offers[i];
    if (!o) return 'gone';
    if (o.price > this.tickets) return 'money';
    if (o.type === 'weapon' && this.weapons.length >= this.slots && !(o.tier < TIERS && this.weapons.some(w => w.id === o.id && w.tier === o.tier))) return 'full';
    return '';
  }
  buy(i) {
    if (this.phase !== 'shop' || this.refuse(i)) return false;
    const o = this.offers[i];
    this.tickets -= o.price;
    this.offers[i] = null;
    if (o.type === 'item') this.gain(o.id);
    else if (this.weapons.length < this.slots) this.weapons.push({ id: o.id, tier: o.tier, dealt: 0 });
    else this.weapons.find(w => w.id === o.id && w.tier === o.tier).tier++;
    this.changed();
    return true;
  }
  gain(id) {
    const before = this.busMax;
    this.items[id] = (this.items[id] ?? 0) + 1;
    this.tally();
    this.hull = clamp(this.hull + Math.max(0, this.busMax - before), 1, this.busMax);
  }
  changed() {
    this.tally();
    this.fresh.tier = Math.max(this.fresh.tier, ...this.weapons.map(w => w.tier));
    this.fresh.set = Math.max(this.fresh.set, ...FAMILIES.map(f => this.kindsOf(f)));
  }
  combine(i) {
    const j = this.partner(i);
    if (this.phase !== 'shop' || j < 0) return false;
    this.weapons[i].tier++;
    this.weapons[i].dealt += this.weapons[j].dealt;
    this.weapons.splice(j, 1);
    this.changed();
    return true;
  }
  worth(i) { const w = this.weapons[i]; return Math.floor(WEAPONS[w.id].price * TIER_PRICE[w.tier - 1] * 0.5); }
  sell(i) {
    if (this.phase !== 'shop' || this.weapons.length < 2 || !this.weapons[i]) return false;
    this.tickets += this.worth(i);
    this.weapons.splice(i, 1);
    this.changed();
    return true;
  }
  get mendCost() { return 4 + this.stop; }
  mend() {
    if (this.phase !== 'shop' || this.hull >= this.busMax || this.tickets < this.mendCost) return false;
    this.tickets -= this.mendCost;
    this.hull = Math.min(this.busMax, this.hull + this.busMax * 0.25);
    return true;
  }
  rollChoice() {
    const stats = Object.keys(UPGRADES), least = (this.level - this.picks + 1) % 5 === 0 ? 2 : 1;
    this.choice = Array.from({ length: 3 + (this.depot.choice ?? 0) }, () => ({ stat: stats.splice(Math.floor(this.chance() * stats.length), 1)[0], rare: Math.max(least, this.roll()) }));
  }
  choose(i) {
    const c = this.choice?.[i];
    if (this.phase !== 'level' || !c) return false;
    const before = this.busMax;
    this.ups[c.stat] = Math.round(((this.ups[c.stat] ?? 0) + UPGRADES[c.stat][c.rare - 1]) * 100) / 100;
    this.tally();
    this.hull += Math.max(0, this.busMax - before);
    this.picks--;
    this.settle();
    return true;
  }
  giftWorth() { return Math.round(this.priceOf(ITEM_PRICE[ITEMS[this.gift].rare]) * 0.5); }
  unwrap(keep) {
    if (this.phase !== 'parcel') return false;
    if (keep) this.gain(this.gift);
    else this.tickets += this.giftWorth();
    this.gift = null;
    this.parcels--;
    this.settle();
    return true;
  }
  // What comes next between two stops.
  settle() {
    this.choice = null;
    if (this.picks > 0) { this.phase = 'level'; this.rollChoice(); }
    else if (this.parcels > 0) {
      this.phase = 'parcel';
      const rare = Math.min(4, this.roll() + (this.chance() < 0.4 ? 1 : 0));
      this.gift = this.pick(Object.keys(ITEMS).filter(id => ITEMS[id].rare === rare && (this.items[id] ?? 0) < (ITEMS[id].most ?? 99)));
    } else {
      this.phase = 'shop';
      this.rerolls = 0;
      this.stock();
    }
  }
  // After the school is reached.
  goOn() { if (this.phase === 'won') this.settle(); }

  // ---- a stop ----
  start() {
    if (this.phase !== 'shop' && this.phase !== 'ready') return false;
    this.phase = 'fight';
    this.tally();
    this.clearField();
    const n = this.stop, r = ROUTES[this.route];
    this.length = stopTime(n);
    this.flow = (16 + n * 11.5 + n ** 1.5 * 1.7) * r.crowd / (this.length - 4) * (isBoss(n) ? 0.45 : 1);
    this.packIn = 0.5;
    this.bossIn = isBoss(n) ? 2 : Infinity;
    this.kidsIn = (n < 4 ? [0.1, 0.5] : [0.08, 0.38, 0.66]).map(t => t * Math.min(this.length, 40));
    this.walletIn = n > 2 && this.chance() < 0.25 ? 4 + this.chance() * 12 : Infinity;
    this.throwIn = 1;
    this.honkIn = 0;
    this.bubbles = this.s.bubble;
    this.knocks = 0;
    this.freshKinds = [];
    for (const w of this.weapons) { w.t = 0.3 + this.chance() * 0.5; w.yaw = 0; w.dealt = 0; w.kick = 0; }
    this.events.push({ type: 'start', stop: n });
    return true;
  }
  come(kind) {
    const r = ROUTES[this.route], { from } = FOES[kind];
    return r.early === kind ? Math.min(from, 3) : from;
  }
  sendPack() {
    const n = this.stop, kinds = Object.keys(FOES).filter(k => this.come(k) <= n);
    // The newest kind comes first, and a bit more often at its first stop.
    const fresh = kinds.find(k => this.come(k) === n && !this.freshKinds.includes(k));
    const kind = fresh ?? this.pick([...kinds, ...kinds.filter(k => this.come(k) === n), 'sock']);
    const f = FOES[kind], big = !fresh && n >= 6 && f.cost > 0 && this.chance() < ROUTES[this.route].big;
    if (fresh) { this.freshKinds.push(fresh); this.events.push({ type: 'fresh', kind }); }
    const count = big ? 1 : f.pack === 1 ? 1 + Math.floor(n / 9 * this.chance() * 1.6) : Math.round(f.pack * (0.7 + this.chance() * 0.6) + n * 0.12);
    const side = Math.floor(this.chance() * 4), along = this.chance() * 1.7 - 0.85;
    const [x, z] = side < 2 ? [(side ? 1 : -1) * (ARENA.w + 1), along * ARENA.h] : [along * ARENA.w, (side === 2 ? -1 : 1) * (ARENA.h + 1)];
    for (let i = 0; i < count && this.foes.length < MOST_FOES; i++) this.addFoe(kind, x + (this.chance() - 0.5) * 2.6, z + (this.chance() - 0.5) * 2.6, { big });
    return big ? f.cost * 5 : count * f.cost;
  }
  addFoe(kind, x, z, { big = false, share = 1 } = {}) {
    const f = FOES[kind], r = ROUTES[this.route], hp = f.hp * (f.boss ? 1 : 0.62) * hardness(this.stop) * r.hp * (big ? 5.5 : 1) * share * (this.gentle ? 0.85 : 1);
    const foe = {
      kind, x, z, hp, max: hp, seed: this.chance(), size: f.size * (big ? 1.65 : 1), big, boss: !!f.boss, flies: !!f.flies,
      speed: f.speed * (r.pace ?? 1) * (big ? 0.8 : 1) * (0.9 + this.chance() * 0.2) * (1 + Math.min(0.2, this.stop * 0.01)),
      hurt: f.hurt * Math.min(1, 0.4 + this.stop * 0.12) * (1 + 0.1 * (this.stop - 1)) * r.hurt * (big ? 1.6 : 1) * (this.gentle ? 0.6 : 1),
      side: z >= 0 ? 1 : -1, t: this.chance() * 2, state: 'go', stun: 0, slow: 0, px: 0, pz: 0, yaw: 0, flash: 0, bash: this.chance(), age: 0, cone: 0, trick: 0,
    };
    this.foes.push(foe);
    return foe;
  }

  step(dt) {
    if (this.phase === 'bell') { this.bell(dt); return; }
    if (this.phase !== 'fight') return;
    this.time += dt;
    this.sums.time += dt;
    this.fresh.time += dt;
    const { me, s } = this;
    this.moveMe(dt);
    if (me.down <= 0) me.energy = Math.min(this.maxEnergy, me.energy + Math.max(0, s.rest) * 0.07 * dt);
    this.hull = Math.min(this.busMax, this.hull + Math.max(0, s.fix) * dt);
    this.honkIn -= dt;
    this.arrivals(dt);
    this.moveKids(dt);
    if (me.down <= 0) this.useWeapons(dt);
    this.moveShots(dt);
    this.moveLobs(dt);
    this.useZones(dt);
    this.moveFoes(dt);
    this.moveDarts(dt);
    this.moveDrops(dt);
    this.throwPaper(dt);
    this.foes = this.foes.filter(f => f.hp > 0 && !f.gone);
    if (this.hull <= 0) this.breakDown();
    else if (this.phase === 'fight' && (isBoss(this.stop) ? this.bossIn === Infinity && !this.boss : this.time >= this.length)) this.endStop();
  }
  moveMe(dt) {
    const { me, input } = this;
    me.safe -= dt;
    if (me.down > 0) {
      me.vx = me.vz = 0;
      if ((me.down -= dt) <= 0) { me.down = 0; me.energy = this.maxEnergy * 0.6; me.safe = 1.5; this.events.push({ type: 'up' }); }
      return;
    }
    const l = Math.max(1, Math.hypot(input.x, input.z)), v = WALK * clamp(1 + this.s.walk / 100, 0.5, 1.9);
    // A little weight, but quick to answer.
    const k = Math.min(1, dt * 14);
    me.vx += (input.x / l * v - me.vx) * k;
    me.vz += (input.z / l * v - me.vz) * k;
    me.x = clamp(me.x + me.vx * dt, -ARENA.w, ARENA.w);
    me.z = clamp(me.z + me.vz * dt, -ARENA.h, ARENA.h);
    const gap = busGap(me.x, me.z);
    if (gap.d < 0.45) { me.x += gap.x * (0.45 - gap.d); me.z += gap.z * (0.45 - gap.d); }
    if (Math.hypot(me.vx, me.vz) > 0.5) me.yaw = Math.atan2(me.vx, me.vz);
  }
  arrivals(dt) {
    if ((this.packIn -= dt) <= 0 && (isBoss(this.stop) || this.time < this.length - 3)) this.packIn = this.foes.length < MOST_FOES ? this.sendPack() / this.flow : 1;
    if ((this.bossIn -= dt) <= 0) {
      this.bossIn = Infinity;
      const turn = Math.floor(this.stop / 5) - 1, kind = turn % 3 === 2 ? 'box' : BOSSES[this.bosses[turn % 3]];
      const twins = ROUTES[this.route].twins, at = this.chance() < 0.5 ? -1 : 1;
      this.addFoe(kind, at * (ARENA.w + 1), 0, { share: (twins ? 0.62 : 1) * (turn ? 1 : 0.8) });
      if (twins) this.addFoe(BOSSES[this.bosses[(turn + 1) % 3]], -at * (ARENA.w + 1), 0, { share: 0.38 });
      this.events.push({ type: 'boss', kind });
    }
    if ((this.walletIn -= dt) <= 0) {
      this.walletIn = Infinity;
      const at = this.chance() < 0.5 ? -1 : 1;
      this.addFoe('wallet', at * 11, at * 8 * (this.chance() < 0.5 ? -1 : 1));
      this.events.push({ type: 'wallet' });
    }
    while (this.kidsIn[0] <= this.time) {
      this.kidsIn.shift();
      const k = this.s.near ? 0.62 : 1, free = SPOTS.filter(([x, z]) => !this.kids.some(c => Math.hypot(c.home[0] - x * k, c.home[1] - z * k) < 1));
      const [x, z] = this.pick(free).map(v => v * k);
      this.kids.push({ x, z, home: [x, z], state: 'wait', seed: this.chance(), step: 0, yaw: 0 });
      this.events.push({ type: 'child', x, z });
    }
  }
  moveKids(dt) {
    const { me } = this;
    let ahead = me, row = 0;
    for (const c of this.kids) {
      if (c.state === 'wait') {
        if (me.down <= 0 && Math.hypot(me.x - c.x, me.z - c.z) < 1.5) { c.state = 'follow'; this.events.push({ type: 'fetch', x: c.x, z: c.z }); }
        continue;
      }
      if (c.state === 'follow' && me.down > 0) { c.state = 'wait'; continue; }
      if (c.state === 'follow' && busGap(me.x, me.z).d < 1.6 && busGap(c.x, c.z).d < 3.2) c.state = 'board';
      const board = c.state === 'board';
      const [tx, tz] = board ? [clamp(c.x, -BUS.w, BUS.w), 0] : wayTo(c.x, c.z, ahead.x, ahead.z, 0.3);
      const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz) || 1, stay = board ? 0 : 1.05;
      if (d > stay) {
        const v = Math.min(board ? 5 : 11, (d - stay) * 7 + (board ? 5 : 0)) * dt;
        c.x += dx / d * v;
        c.z += dz / d * v;
        c.step += v;
        c.yaw = Math.atan2(dx, dz);
      }
      if (!board) { ahead = c; row++; const gap = busGap(c.x, c.z); if (gap.d < 0.3) { c.x += gap.x * (0.3 - gap.d); c.z += gap.z * (0.3 - gap.d); } }
      else if (busGap(c.x, c.z).d < 0.05) this.board(c);
    }
    this.kids = this.kids.filter(c => c.state !== 'in');
    this.row = row;
  }
  board(c) {
    c.state = 'in';
    this.aboard++;
    this.sums.kids++;
    this.fresh.kids++;
    const n = 5 + this.stop;
    this.earn(n);
    this.hull = Math.min(this.busMax, this.hull + 4);
    this.events.push({ type: 'board', x: c.x, z: c.z, n });
  }
  earn(n) {
    this.tickets += n;
    this.fresh.tickets += n;
    this.xp += n * (1 + this.s.learn / 100);
    while (this.xp >= levelNeeds(this.level)) {
      this.xp -= levelNeeds(this.level++);
      this.picks++;
      this.tally();
      this.me.energy = Math.min(this.maxEnergy, this.me.energy + 3);
      this.events.push({ type: 'level' });
    }
  }

  // ---- weapons ----
  nearest(x, z, range, skip) {
    let best = null, least = range;
    for (const f of this.foes) {
      if (f.hp <= 0 || f.gone || skip?.includes(f)) continue;
      const d = Math.hypot(f.x - x, f.z - z) - f.size;
      if (d < least) { least = d; best = f; }
    }
    return best;
  }
  hurtFoe(f, amount, { push = 0, dx = 0, dz = 0, stun = 0, from = null, quiet = false } = {}) {
    if (f.hp <= 0 || f.gone) return;
    const crit = !quiet && this.chance() * 100 < this.s.crit, n = amount * (crit ? 2 : 1);
    if (from) from.dealt += Math.min(n, f.hp);
    f.hp -= n;
    f.flash = 0.12;
    const heavy = f.boss ? 0.06 : f.big ? 0.3 : FOES[f.kind].hp > 20 ? 0.6 : 1;
    f.px += dx * push * heavy;
    f.pz += dz * push * heavy;
    if (stun && !f.boss) f.stun = Math.max(f.stun, stun * (f.big ? 0.5 : 1));
    this.events.push({ type: 'hit', x: f.x, z: f.z, n, crit, size: f.size });
    if (f.hp <= 0) this.beat(f);
  }
  blast(x, z, r, amount, extra) {
    for (const f of this.foes) {
      const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
      if (d < r + f.size) this.hurtFoe(f, amount, { ...extra, dx: dx / (d || 1), dz: dz / (d || 1) });
    }
  }
  beat(f) {
    const k = FOES[f.kind];
    this.fresh.foes++;
    this.sums.foes++;
    this.events.push({ type: 'beat', kind: f.kind, x: f.x, z: f.z, size: f.size, boss: f.boss });
    const pay = k.pay * (f.big ? 4 : 1);
    const coins = f.boss || f.kind === 'wallet' ? pay : Math.floor(pay * 0.6 + this.chance());
    if (coins) this.drop('ticket', f.x, f.z, coins);
    const luck = 1 + Math.max(-50, this.s.luck) / 100;
    if (f.boss) {
      this.fresh.bosses++;
      this.drop('parcel', f.x, f.z + 1);
      this.drop('spanner', f.x - 1, f.z);
      return;
    }
    if (f.kind === 'wallet') { this.fresh.wallets++; return; }
    if (f.big && this.chance() < 0.3 * luck) this.drop('parcel', f.x, f.z);
    if (this.chance() < 0.014 * luck) this.drop('snack', f.x, f.z);
    if (this.chance() < 0.008 * luck) this.drop('spanner', f.x, f.z);
    if (this.chance() < 0.003 * luck) this.drop('whistle', f.x, f.z);
    if (k.bursts) for (let i = 0; i < k.bursts && this.foes.length < MOST_FOES + 20; i++) this.addFoe('mitten', f.x + Math.cos(i * 1.6) * 0.7, f.z + Math.sin(i * 1.6) * 0.7);
  }
  useWeapons(dt) {
    const { me } = this;
    this.spin += dt * 2.6;
    let cones = 0;
    for (const w of this.weapons) if (WEAPONS[w.id].act === 'orbit') cones += this.figures(w).n;
    let coned = 0;
    for (const w of this.weapons) {
      const kind = WEAPONS[w.id], f = this.figures(w);
      w.kick = Math.max(0, w.kick - dt * 4);
      if (kind.act === 'orbit') {
        for (let i = 0; i < f.n; i++, coned++) {
          const a = this.spin + coned / cones * TAU, x = me.x + Math.cos(a) * f.range, z = me.z + Math.sin(a) * f.range;
          for (const q of this.foes) if (q.cone <= 0 && Math.hypot(q.x - x, q.z - z) < q.size + kind.size) { q.cone = f.wait; const d = Math.hypot(q.x - me.x, q.z - me.z) || 1; this.hurtFoe(q, f.damage, { push: kind.push, dx: (q.x - me.x) / d, dz: (q.z - me.z) / d, from: w }); }
        }
        continue;
      }
      const target = this.nearest(me.x, me.z, kind.act === 'drop' ? 9 : f.range);
      if (target) w.yaw = Math.atan2(target.x - me.x, target.z - me.z);
      if ((w.t -= dt) > 0 || !target) continue;
      w.t = f.wait;
      this.go(w, kind, f, target);
      if (this.chance() * 100 < this.s.again) this.go(w, kind, f, target, 0.2);
    }
  }
  go(w, kind, f, target, off = 0) {
    const { me } = this, a = w.yaw + off, dx = Math.sin(a), dz = Math.cos(a), with_ = { push: kind.push, stun: kind.stun, from: w };
    w.kick = 1;
    this.events.push({ type: 'go', id: w.id, x: me.x, z: me.z, yaw: a, range: f.range, arc: kind.arc, tx: target.x, tz: target.z });
    if (kind.act === 'shot') {
      for (let i = 0; i < f.n; i++) {
        const b = a + (f.n > 1 ? (i / (f.n - 1) - 0.5) * kind.spread : 0) + (kind.spread ? 0 : (this.chance() - 0.5) * 0.06);
        this.shots.push({ id: w.id, x: me.x + Math.sin(b) * 0.5, z: me.z + Math.cos(b) * 0.5, vx: Math.sin(b) * kind.speed, vz: Math.cos(b) * kind.speed, size: kind.size, t: f.range * (kind.back ? 1 : 1.2) / kind.speed, age: 0, damage: f.damage, pierce: kind.hops ? 0 : f.pierce, hops: f.hops + (kind.hops ? this.s.pierce : 0), blast: f.blast, met: [], from: w, seek: kind.seek, back: !!kind.back, home: false, push: kind.push ?? 0.6 });
      }
    } else if (kind.act === 'lob') {
      const time = 0.55;
      this.lobs.push({ id: w.id, x: me.x, z: me.z, tx: target.x + target.px * 0.1, tz: target.z, t: 0, time, damage: f.damage, blast: f.blast, puddle: kind.puddle, from: w });
    } else if (kind.act === 'swing') {
      for (const q of this.foes) {
        const ex = q.x - me.x, ez = q.z - me.z, d = Math.hypot(ex, ez) || 1;
        if (d - q.size > f.range) continue;
        if (kind.arc < Math.PI && d > q.size + 0.5 && Math.acos(clamp((ex * dx + ez * dz) / d, -1, 1)) > kind.arc + Math.asin(Math.min(1, q.size / d))) continue;
        this.hurtFoe(q, f.damage, { ...with_, dx: ex / d, dz: ez / d });
      }
    } else if (kind.act === 'poke') {
      for (const q of this.foes) {
        const ex = q.x - me.x, ez = q.z - me.z, along = ex * dx + ez * dz;
        if (along > -0.3 && along < f.range + q.size && Math.abs(ex * dz - ez * dx) < kind.size + q.size) this.hurtFoe(q, f.damage, { ...with_, dx, dz });
      }
    } else if (kind.act === 'chain') {
      const met = [], path = [[me.x, me.z]];
      for (let q = target; q && met.length <= f.hops; q = this.nearest(q.x, q.z, 4.2, met)) { met.push(q); path.push([q.x, q.z]); }
      for (const q of met) this.hurtFoe(q, f.damage, with_);
      this.events.push({ type: 'chain', path });
    } else if (kind.act === 'drop') {
      const mine = this.traps.filter(t => t.from === w);
      if (mine.length >= 9) mine[0].t = 0;
      this.traps.push({ x: me.x + (this.chance() - 0.5) * 1.6, z: me.z + (this.chance() - 0.5) * 1.6, t: 18, age: 0, damage: f.damage, blast: f.blast, stun: kind.stun, from: w, yaw: this.chance() * 6 });
    }
  }
  moveShots(dt) {
    for (const b of this.shots) {
      b.age += dt;
      if (b.seek) {
        const q = this.nearest(b.x, b.z, 8, b.met);
        if (q) {
          const v = Math.hypot(b.vx, b.vz), now = Math.atan2(b.vx, b.vz), want = Math.atan2(q.x - b.x, q.z - b.z);
          const turn = now + clamp(Math.atan2(Math.sin(want - now), Math.cos(want - now)), -b.seek * dt, b.seek * dt);
          b.vx = Math.sin(turn) * v;
          b.vz = Math.cos(turn) * v;
        }
      }
      if (b.back && b.home) {
        const dx = this.me.x - b.x, dz = this.me.z - b.z, d = Math.hypot(dx, dz), v = 13;
        if (d < 0.6) { b.t = 0; continue; }
        b.vx = dx / d * v;
        b.vz = dz / d * v;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if ((b.t -= dt) <= 0) {
        if (b.back && !b.home) { b.home = true; b.t = 3; b.met = []; } else { if (b.blast) this.burstShot(b); continue; }
      }
      for (const q of this.foes) {
        if (q.hp <= 0 || q.gone || Math.hypot(q.x - b.x, q.z - b.z) > q.size + b.size || b.met.includes(q)) continue;
        if (b.blast) { this.burstShot(b); break; }
        const v = Math.hypot(b.vx, b.vz) || 1;
        b.met.push(q);
        this.hurtFoe(q, b.damage, { push: b.push, dx: b.vx / v, dz: b.vz / v, from: b.from });
        if (b.hops > 0) {
          const next = this.nearest(b.x, b.z, 6, b.met);
          if (!next) { b.t = 0; break; }
          const d = Math.hypot(next.x - b.x, next.z - b.z) || 1;
          b.hops--;
          b.vx = (next.x - b.x) / d * v;
          b.vz = (next.z - b.z) / d * v;
          b.t = 0.8;
        } else if (b.pierce-- <= 0) b.t = 0;
        break;
      }
    }
    this.shots = this.shots.filter(b => b.t > 0);
  }
  burstShot(b) {
    b.t = 0;
    this.blast(b.x, b.z, b.blast, b.damage, { push: b.push, from: b.from });
    this.events.push({ type: 'splat', id: b.id, x: b.x, z: b.z, r: b.blast });
  }
  moveLobs(dt) {
    for (const b of this.lobs) {
      if ((b.t += dt) < b.time) continue;
      this.blast(b.tx, b.tz, b.blast, b.damage, { from: b.from, push: 1 });
      if (b.puddle) this.zones.push({ kind: b.puddle.kind, x: b.tx, z: b.tz, r: b.blast, t: b.puddle.time, slow: b.puddle.slow, damage: b.damage * b.puddle.share, tick: 0.5, from: b.from });
      this.events.push({ type: 'splat', id: b.id, x: b.tx, z: b.tz, r: b.blast });
    }
    this.lobs = this.lobs.filter(b => b.t < b.time);
  }
  useZones(dt) {
    const { me } = this;
    for (const q of this.zones) {
      q.t -= dt;
      q.tick -= dt;
      const now = q.tick <= 0;
      if (now) q.tick += 0.5;
      if (q.kind === 'stink') { if (now && me.down <= 0 && Math.hypot(me.x - q.x, me.z - q.z) < q.r) this.hurtMe(q.damage); continue; }
      for (const f of this.foes) if (!f.flies && Math.hypot(f.x - q.x, f.z - q.z) < q.r + f.size * 0.5) {
        f.slow = Math.max(f.slow, q.slow);
        if (now) this.hurtFoe(f, q.damage, { from: q.from, quiet: true });
      }
    }
    this.zones = this.zones.filter(q => q.t > 0);
    for (const t of this.traps) {
      t.t -= dt;
      t.age += dt;
      if (t.age < 0.3 || !this.foes.some(f => f.hp > 0 && !f.flies && Math.hypot(f.x - t.x, f.z - t.z) < f.size + 0.35)) continue;
      t.t = 0;
      this.blast(t.x, t.z, t.blast, t.damage, { stun: t.stun, push: 2, from: t.from });
      this.events.push({ type: 'slip', x: t.x, z: t.z });
    }
    this.traps = this.traps.filter(t => t.t > 0);
  }
  throwPaper(dt) {
    if ((this.throwIn -= dt) > 0) return;
    const q = this.nearest(0, 0, 12.5);
    if (!q || busGap(q.x, q.z).d > 7.5) { this.throwIn = 0.2; return; }
    this.throwIn = 1 / (0.35 + Math.min(this.aboard, 45) * 0.075);
    const x = clamp(q.x + (this.chance() - 0.5) * 3, -BUS.w * 0.85, BUS.w * 0.85), z = (q.z >= 0 ? 1 : -1) * BUS.h, d = Math.hypot(q.x - x, q.z - z) || 1;
    this.shots.push({ id: 'paper', x, z, vx: (q.x - x) / d * 12, vz: (q.z - z) / d * 12, size: 0.22, t: 0.8, age: 0, damage: 3.2 * (1 + (this.stop - 1) * 0.16) * (1 + this.s.kids / 100), pierce: 0, hops: 0, blast: 0, met: [], from: null, push: 1.5 });
  }

  // ---- lost property ----
  moveFoes(dt) {
    const { me, foes } = this;
    // Sorted by x, so that only neighbours have to be looked at.
    foes.sort((a, b) => a.x - b.x);
    for (let i = 0; i < foes.length; i++) {
      const a = foes[i];
      for (let j = i + 1; j < foes.length; j++) {
        const b = foes[j], dx = b.x - a.x, room = (a.size + b.size) * 0.92;
        if (dx > a.size + 1.7) break;
        const dz = b.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 >= room * room || a.flies !== b.flies) continue;
        const d = Math.sqrt(d2) || 0.01, by = Math.min(0.5, (room - d)) * Math.min(1, dt * 9), light = b.size / (a.size + b.size);
        a.x -= dx / d * by * light; a.z -= dz / d * by * light;
        b.x += dx / d * by * (1 - light); b.z += dz / d * by * (1 - light);
      }
    }
    for (const f of [...foes]) {
      if (f.hp <= 0) continue;
      f.age += dt;
      f.flash -= dt;
      f.cone -= dt;
      f.x += f.px * dt * 2.2;
      f.z += f.pz * dt * 2.2;
      const fade = Math.exp(-dt * 6);
      f.px *= fade;
      f.pz *= fade;
      const slow = 1 - f.slow * (f.boss ? 0.3 : 1);
      f.slow = Math.max(0, f.slow - dt * 2);
      if (f.stun > 0) f.stun -= dt;
      else this.think(f, dt, slow);
      f.x = clamp(f.x, -ARENA.w - 2, ARENA.w + 2);
      f.z = clamp(f.z, -ARENA.h - 2, ARENA.h + 2);
      const gap = busGap(f.x, f.z), room = f.flies ? -0.6 : f.size * 0.85;
      if (gap.d < room) { f.x += gap.x * (room - gap.d); f.z += gap.z * (room - gap.d); }
      if (FOES[f.kind].hurt && f.state !== 'up' && me.down <= 0 && me.safe <= 0 && Math.hypot(f.x - me.x, f.z - me.z) < f.size + 0.38) this.hurtMe(f.state === 'dash' ? f.hurt * 1.3 : FOES[f.kind].act === 'fuse' ? f.hurt * 0.3 : f.hurt);
    }
  }
  walk(f, tx, tz, v, dt) {
    const [x, z] = f.flies ? [tx, tz] : wayTo(f.x, f.z, tx, tz, f.size), dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz);
    if (d < 0.02) return;
    const by = Math.min(d, v * dt);
    f.x += dx / d * by;
    f.z += dz / d * by;
    f.yaw = Math.atan2(dx, dz);
  }
  think(f, dt, slow) {
    const { me } = this, k = FOES[f.kind], v = f.speed * slow, dx = me.x - f.x, dz = me.z - f.z, far = Math.hypot(dx, dz) || 1;
    if (f.boss && this.trick(f, dt, v, dx, dz, far)) return;
    if (k.wants === 'away') {
      if (f.age > 11) { f.gone = true; this.events.push({ type: 'away', x: f.x, z: f.z }); return; }
      // Keeps away from the driver, along the edge if it must.
      const w = ARENA.w - 1, h = ARENA.h - 1, turn = Math.sin(f.age * 0.9 + f.seed * 6) * 0.8;
      let ax = -dx / far - turn * dz / far - (f.x / w) ** 5 * 2, az = -dz / far + turn * dx / far - (f.z / h) ** 5 * 2;
      const l = Math.hypot(ax, az) || 1;
      this.walk(f, clamp(f.x + ax / l * 2, -w, w), clamp(f.z + az / l * 2, -h, h), v * (far < 5 ? 1 : 0.45), dt);
      return;
    }
    if (f.state === 'aim') {
      f.yaw = Math.atan2(f.dx, f.dz);
      if ((f.t -= dt) <= 0) { f.state = 'dash'; f.t = 0.5; }
      return;
    }
    if (f.state === 'dash') {
      f.x += f.dx * 9.5 * slow * dt;
      f.z += f.dz * 9.5 * slow * dt;
      if ((f.t -= dt) <= 0) { f.state = 'go'; f.t = 1.6 + f.seed; }
      return;
    }
    f.t -= dt;
    if (k.wants === 'bus' || me.down > 0) {
      const gap = busGap(f.x, f.z), touch = f.flies ? 0.1 : f.size * 0.85 + 0.22;
      if (gap.d > touch) { this.walk(f, (f.seed * 2 - 1) * BUS.w * 0.92, f.side * (BUS.h + (f.flies ? 0 : f.size * 0.8)), v, dt); if (f.fuse) f.fuse = 0; return; }
      f.yaw = Math.atan2(-gap.x, -gap.z);
      if (k.act === 'fuse') {
        if (!f.fuse) this.events.push({ type: 'fuse', x: f.x, z: f.z });
        if ((f.fuse = (f.fuse ?? 0) + dt) > 3) { f.gone = true; this.events.push({ type: 'alarm', x: f.x, z: f.z }); this.hurtBus(f.hurt, f); }
        return;
      }
      if ((f.bash += dt) > 1.25) { f.bash = 0; f.hit = 0.25; this.hurtBus(f.hurt * (f.boss ? 0.5 : 0.38), f); }
      if (f.hit > 0) f.hit -= dt;
      return;
    }
    if (k.act === 'spit') {
      if (far > 7) this.walk(f, me.x, me.z, v, dt);
      else if (far < 4.5) this.walk(f, clamp(f.x - dx, -ARENA.w, ARENA.w), clamp(f.z - dz, -ARENA.h, ARENA.h), v, dt);
      f.yaw = Math.atan2(dx, dz);
      if (far < 9 && f.t <= 0) { f.t = 2.7 + f.seed; this.dart(f, Math.atan2(dx, dz), 6); this.events.push({ type: 'spit', x: f.x, z: f.z }); }
      return;
    }
    if (k.act === 'dash' && far < 5 && f.t <= 0 && !crosses(f.x, f.z, me.x, me.z, BUS.w, BUS.h)) { f.state = 'aim'; f.t = 0.65; f.dx = dx / far; f.dz = dz / far; return; }
    this.walk(f, me.x, me.z, v, dt);
  }
  dart(f, yaw, speed, share = 1) {
    this.darts.push({ kind: f.kind, x: f.x, z: f.z, vx: Math.sin(yaw) * speed, vz: Math.cos(yaw) * speed, hurt: f.hurt * share, t: 6, size: 0.24 });
  }
  // What bosses do besides walking. Returns true while they are busy with it.
  trick(f, dt, v, dx, dz, far) {
    const angry = f.hp < f.max / 2, { me } = this;
    if (f.state === 'go') {
      if ((f.trick += dt) < (angry ? 2.6 : 3.7) || Math.abs(f.x) > ARENA.w - 0.5) return false;
      f.trick = 0;
      f.turn = (f.turn ?? Math.floor(f.seed * 4)) + 1;
      const list = FOES[f.kind].boss;
      f.state = list[f.turn % list.length];
      if (['charge', 'slam', 'fan'].includes(f.state) && me.down > 0) { f.state = 'go'; return false; }
      f.w = 0;
      f.dx = dx / far;
      f.dz = dz / far;
      if (f.state === 'slam') { f.sx = f.x; f.sz = f.z; f.lx = me.x; f.lz = me.z; const gap = busGap(f.lx, f.lz); if (gap.d < 1.6) { f.lx += gap.x * (1.6 - gap.d); f.lz += gap.z * (1.6 - gap.d); } this.slams.push({ x: f.lx, z: f.lz, r: 2.7, t: 0, time: 1.25 }); }
      this.events.push({ type: 'trick', what: f.state, x: f.x, z: f.z });
      return true;
    }
    const was = f.w;
    f.w += dt;
    const past = t => was < t && f.w >= t;
    if (f.state === 'charge') {
      f.yaw = Math.atan2(f.dx, f.dz);
      if (f.w > 0.9) { f.x += f.dx * 10 * dt; f.z += f.dz * 10 * dt; }
      if (f.w > 1.75 || (f.w > 1 && (Math.abs(f.x) > ARENA.w || Math.abs(f.z) > ARENA.h))) { if (busGap(f.x, f.z).d < f.size + 0.3) this.hurtBus(f.hurt * 0.8, f); f.state = 'go'; }
    } else if (f.state === 'stink') {
      if (past(0.6)) for (let i = 0; i < (angry ? 4 : 3); i++) { const a = f.seed * 6 + i * 2.1, r = i ? 3 : 0; this.zones.push({ kind: 'stink', x: clamp((i ? me.x : f.x) + Math.cos(a) * r, -ARENA.w, ARENA.w), z: clamp((i ? me.z : f.z) + Math.sin(a) * r, -ARENA.h, ARENA.h), r: 1.8, t: 5, damage: f.hurt * 0.35, tick: 1 }); }
      if (f.w > 1.1) f.state = 'go';
    } else if (f.state === 'fan') {
      f.yaw = Math.atan2(dx, dz);
      for (const t of angry ? [0.6, 1, 1.4] : [0.6, 1.1]) if (past(t)) { for (let i = -2; i <= 2; i++) this.dart(f, f.yaw + i * 0.24, 5.5, 0.7); this.events.push({ type: 'note', x: f.x, z: f.z }); }
      if (f.w > 1.7) f.state = 'go';
    } else if (f.state === 'ring') {
      for (const t of angry ? [0.7, 1.2, 1.7] : [0.7, 1.3]) if (past(t)) { for (let i = 0; i < 12; i++) this.dart(f, i / 12 * TAU + t * 4, 4.2, 0.7); this.events.push({ type: 'note', x: f.x, z: f.z }); }
      if (f.w > 1.9) f.state = 'go';
    } else if (f.state === 'call') {
      if (past(0.7)) { const n = Math.min(10, 4 + Math.floor(this.stop / 4)); for (let i = 0; i < n && this.foes.length < MOST_FOES; i++) this.addFoe(i % 2 ? 'mitten' : 'sock', f.x + Math.cos(i / n * TAU) * (f.size + 0.8), f.z + Math.sin(i / n * TAU) * (f.size + 0.8)); }
      if (f.w > 1.2) f.state = 'go';
    } else {
      // Up in the air, and down where the circle is.
      if (f.w >= 0.35) { f.state = 'up'; const k = clamp((f.w - 0.35) / 0.9, 0, 1); f.x = f.sx + (f.lx - f.sx) * k; f.z = f.sz + (f.lz - f.sz) * k; }
      if (f.w >= 1.25) {
        f.state = 'go';
        this.events.push({ type: 'slam', x: f.x, z: f.z });
        if (me.down <= 0 && me.safe <= 0 && Math.hypot(me.x - f.x, me.z - f.z) < 2.9) this.hurtMe(f.hurt * 1.4);
        if (busGap(f.x, f.z).d < 1.9) this.hurtBus(f.hurt * 0.6, f);
      }
    }
    return true;
  }
  moveDarts(dt) {
    const { me } = this;
    for (const b of this.darts) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.t -= dt;
      if (Math.abs(b.x) > ARENA.w + 2 || Math.abs(b.z) > ARENA.h + 2) b.t = 0;
      // The bus stops them, but does not like it.
      else if (busGap(b.x, b.z).d < b.size) { b.t = 0; this.hurtBus(b.hurt * 0.3, b); }
      else if (me.down <= 0 && Math.hypot(me.x - b.x, me.z - b.z) < b.size + 0.36) { b.t = 0; if (me.safe <= 0) this.hurtMe(b.hurt); }
    }
    this.darts = this.darts.filter(b => b.t > 0);
    for (const q of this.slams) q.t += dt;
    this.slams = this.slams.filter(q => q.t < q.time);
  }
  hurtMe(amount) {
    const { me, s } = this;
    if (me.safe > 0 || me.down > 0) return;
    if (this.chance() * 100 < Math.min(60, s.dodge)) { me.safe = 0.35; this.events.push({ type: 'dodge', x: me.x, z: me.z }); return; }
    const n = Math.max(1, amount * softer(s.pad));
    me.energy -= n;
    me.safe = 0.6;
    this.events.push({ type: 'ouch', x: me.x, z: me.z, n });
    if (me.energy > 0) return;
    me.energy = 0;
    me.down = Math.min(7, 3 + me.falls * 1.2) * (s.hop ? 0.5 : 1);
    me.falls++;
    this.blast(me.x, me.z, s.hop ? 5 : 2.2, s.hop ? 10 * this.stop : 0.01, { push: s.hop ? 12 : 6, quiet: true });
    this.events.push({ type: 'down', x: me.x, z: me.z, t: me.down });
  }
  hurtBus(amount, from) {
    if (this.hull <= 0) return;
    this.knocks++;
    if (this.bubbles > 0) { this.bubbles--; this.events.push({ type: 'bubble', x: from.x, z: from.z }); return; }
    const n = Math.max(0.5, amount * softer(this.s.plate));
    this.hull -= n;
    this.events.push({ type: 'bang', x: from.x, z: from.z, n });
    if (this.s.honk && this.honkIn <= 0) { this.honkIn = 8; this.shove(5, 11); this.events.push({ type: 'honk' }); }
  }
  // Blows everything back from the bus.
  shove(range, push) {
    for (const f of this.foes) { const gap = busGap(f.x, f.z), k = f.boss ? 0.12 : 1; if (gap.d < range) { f.px += gap.x * push * k; f.pz += gap.z * push * k; f.stun = Math.max(f.stun, f.boss ? 0 : 0.6); } }
  }

  // ---- what lies about ----
  drop(kind, x, z, n = 1) {
    if (kind === 'ticket') {
      const near = this.drops.length > 110 && this.drops.find(d => d.kind === 'ticket');
      if (near) { near.n += n; return; }
    }
    this.drops.push({ kind, n, x: clamp(x, -ARENA.w, ARENA.w), z: clamp(z, -ARENA.h, ARENA.h), t: 0, v: 0, seed: this.chance() });
  }
  moveDrops(dt) {
    const { me } = this, reach = 1.9 * Math.max(0.3, 1 + this.s.grab / 100);
    for (const d of this.drops) {
      d.t += dt;
      const gap = busGap(d.x, d.z);
      if (gap.d < 0.3 && !d.v) { d.x += gap.x * (0.3 - gap.d); d.z += gap.z * (0.3 - gap.d); }
      const dx = me.x - d.x, dz = me.z - d.z, far = Math.hypot(dx, dz) || 0.01;
      if (me.down > 0 || (far > reach && !d.v)) { d.v = 0; continue; }
      d.v = Math.min(26, d.v + dt * 55 + 0.5);
      d.x += dx / far * Math.min(far, d.v * dt);
      d.z += dz / far * Math.min(far, d.v * dt);
      if (far > 0.55) continue;
      d.gone = true;
      this.take(d);
    }
    this.drops = this.drops.filter(d => !d.gone);
  }
  take(d) {
    if (d.kind === 'ticket') this.earn(d.n);
    if (d.kind === 'snack') this.me.energy = Math.min(this.maxEnergy, this.me.energy + this.maxEnergy * 0.35);
    if (d.kind === 'spanner') this.hull = Math.min(this.busMax, this.hull + this.busMax * 0.15);
    if (d.kind === 'whistle') for (const o of this.drops) if (o.kind === 'ticket') o.v = 8;
    if (d.kind === 'parcel') this.parcels++;
    this.events.push({ type: 'take', kind: d.kind, n: d.n, x: d.x, z: d.z });
  }

  // ---- the end of a stop ----
  endStop() {
    this.phase = 'bell';
    this.bellFor = 2;
    for (const f of this.foes) f.gone = true;
    this.events.push({ type: 'bell', stop: this.stop, foes: this.foes.map(f => ({ x: f.x, z: f.z, kind: f.kind, size: f.size })) });
    this.foes = []; this.darts = []; this.lobs = []; this.zones = []; this.traps = []; this.shots = []; this.slams = [];
    this.me.down = 0;
    // What was left lying is only worth half, but parcels come along.
    let half = 0;
    for (const d of this.drops) { if (d.kind === 'ticket') half += d.n; if (d.kind === 'parcel') this.parcels++; d.v = 14; }
    this.leftover = Math.ceil(half / 2);
    for (const c of this.kids) c.state = 'board';
  }
  bell(dt) {
    const { me } = this;
    for (const d of this.drops) { const dx = me.x - d.x, dz = me.z - d.z, far = Math.hypot(dx, dz) || 1, v = Math.min(far, 20 * dt); d.x += dx / far * v; d.z += dz / far * v; d.t += dt; if (far < 0.6) d.gone = true; }
    this.drops = this.drops.filter(d => !d.gone);
    for (const c of this.kids) { const dx = clamp(c.x, -BUS.w, BUS.w) - c.x, dz = -c.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, 11 * dt); c.x += dx / d * v; c.z += dz / d * v; c.step += v; c.yaw = Math.atan2(dx, dz); }
    this.kids = this.kids.filter(c => busGap(c.x, c.z).d > 0.05);
    if ((this.bellFor -= dt) > 0) return;
    const n = this.stop;
    this.kids = [];
    this.drops = [];
    if (this.leftover) this.earn(this.leftover);
    const interest = Math.min(40, Math.floor(this.tickets * this.s.interest / 100)), pay = Math.max(0, Math.round(this.s.pay)) + interest;
    this.tickets += pay;
    this.fresh.tickets += pay;
    this.paid = pay;
    this.hull = Math.min(this.busMax, this.hull + this.busMax * 0.1);
    this.fresh.far = n;
    if (!this.knocks && n >= 5) this.fresh.clean++;
    this.stop++;
    this.events.length = 0;
    if (n === STOPS) { this.won = true; this.fresh.wins++; this.phase = 'won'; } else this.settle();
  }
  breakDown() {
    if (this.depot.tow && !this.towed) {
      this.towed = true;
      this.hull = this.busMax * 0.5;
      this.shove(9, 14);
      this.events.push({ type: 'tow' });
      return;
    }
    this.hull = 0;
    this.phase = 'over';
    this.events.push({ type: 'over', stop: this.stop });
  }

  // ---- keeping it ----
  // Only between stops. During one, the save from before it stands.
  save() {
    const { driver, route, gentle, depot, stop, phase, tickets, xp, level, picks, parcels, items, ups, aboard, offers, choice, gift, rerolls, towed, won, bosses, hull, sums, paid = 0 } = this;
    return { driver, route, gentle, depot, stop, phase, tickets, xp, level, picks, parcels, items, ups, aboard, offers, choice, gift, rerolls, towed, won, bosses, hull, sums, paid, weapons: this.weapons.map(({ id, tier, dealt }) => ({ id, tier, dealt: Math.round(dealt) })) };
  }
  // A run from stored data, or null if it makes no sense.
  static load(d, chance = Math.random) {
    if (!d || typeof d !== 'object' || !own(DRIVERS, d.driver) || !Array.isArray(d.weapons) || !['shop', 'level', 'parcel', 'won', 'ready'].includes(d.phase)) return null;
    const run = new Run({ driver: d.driver, route: whole(d.route, 0, ROUTES.length - 1), gentle: d.gentle === true, depot: counts(d.depot, DEPOT, id => DEPOT[id].most) }, chance);
    const weapons = d.weapons.filter(w => own(WEAPONS, w?.id)).slice(0, run.slots).map(w => ({ id: w.id, tier: whole(w.tier, 1, TIERS, 1), dealt: whole(w.dealt, 0, 1e9) }));
    if (!weapons.length) return null;
    run.weapons = weapons;
    run.stop = whole(d.stop, 1, 999, 1);
    run.tickets = whole(d.tickets, 0, 1e7);
    run.level = whole(d.level, 1, 500, 1);
    run.xp = clamp(Number.isFinite(d.xp) ? d.xp : 0, 0, levelNeeds(run.level) - 0.01);
    run.picks = whole(d.picks, 0, run.level - 1);
    run.parcels = whole(d.parcels, 0, 50);
    run.items = counts(d.items, ITEMS, id => ITEMS[id].most ?? 99);
    for (const id in UPGRADES) { const v = d.ups?.[id]; if (Number.isFinite(v) && v > 0) run.ups[id] = Math.min(v, UPGRADES[id][3] * 500); }
    run.aboard = whole(d.aboard, 0, 1e5, 2);
    run.rerolls = whole(d.rerolls, 0, 1000);
    run.towed = d.towed === true;
    run.won = d.won === true;
    run.paid = whole(d.paid, 0, 1e6);
    if (Array.isArray(d.bosses) && [...d.bosses].sort().join() === '0,1,2') run.bosses = [...d.bosses];
    for (const id in run.sums) run.sums[id] = clamp(Number.isFinite(d.sums?.[id]) ? d.sums[id] : 0, 0, 1e9);
    run.tally();
    run.hull = clamp(Number.isFinite(d.hull) ? d.hull : run.busMax, 1, run.busMax);
    run.clearField();
    run.changed();
    run.phase = d.phase;
    if (run.phase === 'ready' && run.stop > 1) run.phase = 'shop';
    const goodOffer = o => o && Number.isInteger(o.price) && o.price > 0 && (o.type === 'weapon' ? own(WEAPONS, o.id) && whole(o.tier, 1, TIERS) === o.tier : o.type === 'item' && own(ITEMS, o.id));
    const offers = Array.isArray(d.offers) ? d.offers.slice(0, 4).map(o => (goodOffer(o) ? { type: o.type, id: o.id, ...(o.type === 'weapon' && { tier: o.tier }), price: o.price, lock: o.lock === true } : null)) : [];
    run.offers = offers;
    if (run.phase === 'shop' && !Array.isArray(d.offers)) run.stock();
    if (run.phase === 'level') {
      const ok = Array.isArray(d.choice) && d.choice.length && d.choice.length < 5 && d.choice.every(c => own(UPGRADES, c?.stat) && whole(c.rare, 1, 4) === c.rare);
      if (!run.picks) run.settle();
      else if (ok) run.choice = d.choice.map(({ stat, rare }) => ({ stat, rare }));
      else run.rollChoice();
    }
    if (run.phase === 'parcel') { if (run.parcels && own(ITEMS, d.gift)) run.gift = d.gift; else run.settle(); }
    return run;
  }
}
const own = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
const whole = (v, low, high, otherwise = low) => (Number.isFinite(v) ? clamp(Math.floor(v), low, high) : otherwise);
function counts(data, table, most) {
  const out = {};
  if (data && typeof data === 'object') for (const id of Object.keys(table)) { const n = whole(data[id], 0, most(id)); if (n) out[id] = n; }
  return out;
}

// ---- what lasts ----
class Profile {
  constructor(d = {}, chance = Math.random) {
    this.stars = whole(d.stars, 0, 1e7);
    this.depot = counts(d.depot, DEPOT, id => DEPOT[id].most);
    this.totals = Object.fromEntries(TOTALS.map(id => [id, Number.isFinite(d.totals?.[id]) ? clamp(d.totals[id], 0, 1e12) : 0]));
    // How many routes have been finished, so also the last one that is open.
    this.open = whole(d.open, 0, ROUTES.length);
    // Per driver, how many routes of the list have been finished with them: 1 is only the first.
    this.won = counts(d.won, DRIVERS, () => ROUTES.length);
    this.badges = Array.isArray(d.badges) ? BADGES.map(b => b.id).filter(id => d.badges.includes(id)) : [];
    this.gentle = d.gentle === true;
    this.last = { driver: own(DRIVERS, d.last?.driver) ? d.last.driver : 'gus', weapon: own(WEAPONS, d.last?.weapon) ? d.last.weapon : 'apple', route: whole(d.last?.route, 0, ROUTES.length - 1) };
    this.run = d.run ? Run.load(d.run, chance) : null;
    if (!this.has(this.last.driver)) this.last.driver = 'gus';
    if (!DRIVERS[this.last.driver].guns.includes(this.last.weapon)) [this.last.weapon] = DRIVERS[this.last.driver].guns;
    this.last.route = Math.min(this.last.route, this.open, ROUTES.length - 1);
  }
  save() {
    const { stars, depot, totals, open, won, badges, gentle, last, run } = this;
    return { version: 1, stars, depot, totals, open, won, badges, gentle, last, run: run && run.phase !== 'over' ? (run.phase === 'fight' || run.phase === 'bell' ? this.before : run.save()) : null };
  }
  has(driver) { const { badge } = DRIVERS[driver]; return !badge || this.badges.includes(badge); }
  price(id) { const n = this.depot[id] ?? 0; return n >= DEPOT[id].most ? Infinity : Math.round(DEPOT[id].cost * (1 + n * 0.7)); }
  buy(id) {
    const cost = this.price(id);
    if (cost > this.stars) return false;
    this.stars -= cost;
    this.depot[id] = (this.depot[id] ?? 0) + 1;
    return true;
  }
  begin({ driver, weapon, route }, chance) {
    this.last = { driver, weapon, route };
    this.totals.runs++;
    this.run = new Run({ driver, weapon, route, gentle: this.gentle, depot: this.depot }, chance);
    return this.run;
  }
  // Starts the next stop, and remembers how things stood.
  depart() {
    const before = this.run.save();
    if (!this.run.start()) return false;
    this.before = before;
    return true;
  }
  // Adds what happened in the run so far. Returns the badges that this wins.
  bank() {
    const { run, totals } = this, f = run.fresh;
    for (const id of TOTALS) totals[id] = HIGHEST.includes(id) ? Math.max(totals[id], f[id]) : totals[id] + f[id];
    if (f.wins) {
      this.open = Math.max(this.open, run.route + 1);
      this.won[run.driver] = Math.max(this.won[run.driver] ?? 0, run.route + 1);
    }
    run.fresh = run.noFresh();
    const news = BADGES.filter(b => !this.badges.includes(b.id) && b.of(this)[0] >= b.of(this)[1]);
    for (const b of news) { this.badges.push(b.id); this.stars += b.stars; }
    return news;
  }
  // What a run is worth in stars if it ended now.
  starsFor(run) {
    const cleared = run.stop - 1;
    return Math.round((cleared + Math.floor(cleared / 5) * 3 + Math.floor(run.sums.kids / 4) + (run.won ? 10 : 0)) * (1 + run.route * 0.35));
  }
  finish() {
    const news = this.bank(), stars = this.starsFor(this.run);
    this.stars += stars;
    this.run = null;
    return { stars, news };
  }
}
