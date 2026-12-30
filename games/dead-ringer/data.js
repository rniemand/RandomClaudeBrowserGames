// Dead Ringer: all content and writing. Classes, skills, foes, floors, items, people. No rules.
// Saves store how many floors a hero has seen. Whoever adds a floor in the middle must translate older saves: see reviveHero() in sim.js.

const FLOORS = [
  { id: 'undercroft', name: 'The Undercroft', plan: 'rooms', level: 1, foes: ['shambler', 'boneling', 'candleman'], boss: 'sexton',
    say: 'The dead were laid here in good order. They have not stayed in it.' },
  { id: 'cisterns', name: 'The Cisterns', plan: 'pools', level: 3, foes: ['drowned', 'spitter', 'eelhound', 'boneling'], boss: 'brackish',
    say: 'Low Tolling drank from these for three hundred years.' },
  { id: 'roots', name: 'The Root Cellars', plan: 'cave', level: 5, foes: ['sporeling', 'briar', 'rootwife', 'drowned'], boss: 'gardener',
    say: 'Something down here has been tending the roots from the wrong side.' },
  { id: 'icehouse', name: 'The Ice House', plan: 'pools', level: 7, foes: ['rimer', 'shardling', 'snowman', 'eelhound'], boss: 'iceman',
    say: 'They kept the winters down here, packed in straw, to use again.' },
  { id: 'foundry', name: 'The Foundry', plan: 'pools', level: 9, foes: ['imp', 'slag', 'ashhound', 'candleman'], boss: 'founder',
    say: 'The bell was cast here. The fires were never put out.' },
  { id: 'library', name: 'The Long Library', plan: 'stacks', level: 11, foes: ['leaf', 'clerk', 'reader', 'bookworm'], boss: 'registrar',
    say: 'Every death in the parish is written down here. Some of them have not happened yet.' },
  { id: 'works', name: 'The Works', plan: 'bridges', level: 13, foes: ['cogling', 'cuckoo', 'striker', 'winder'], boss: 'clockmaker',
    say: 'Wheels, weights and chain, over a very long drop. All of it turns to lift one hammer.' },
  { id: 'belfry', name: 'The Belfry Below', plan: 'ring', level: 15, foes: ['monk', 'wraith', 'tollkeeper', 'boneling'], boss: 'ringer',
    say: 'A bell tower, built downwards. Somebody at the bottom is pulling the rope.' },
];
const LAST = FLOORS.length - 1;

// ai: walk, charge (runs you down), shoot, slam (marks the ground first), burst (blows itself up), summon, blink (shoots, and will not stay put), flee (carries loot and runs).
// chills: its blows slow the hero. spread: how many shots at once. floats: only for show.
// life and hurt multiply the figures for the level. wait: seconds between attacks. r: radius.
const FOES = {
  shambler: { name: 'Shambler', ai: 'walk', life: 1, hurt: 1, speed: 1.7, wait: 1.5, r: 0.36 },
  boneling: { name: 'Boneling', ai: 'walk', life: 0.4, hurt: 0.5, speed: 3.3, wait: 1, r: 0.26, pack: 1.7 },
  candleman: { name: 'Candleman', ai: 'shoot', life: 0.75, hurt: 0.85, speed: 1.6, wait: 2.3, r: 0.33, type: 'fire', far: 6.5, shot: 5 },
  drowned: { name: 'Drowned', ai: 'walk', life: 1.5, hurt: 1.15, speed: 1.55, wait: 1.7, r: 0.4 },
  spitter: { name: 'Spitter', ai: 'lob', life: 0.8, hurt: 0.8, speed: 1.9, wait: 2.7, r: 0.38, type: 'poison', far: 7 },
  eelhound: { name: 'Eelhound', ai: 'charge', life: 0.7, hurt: 1, speed: 2.8, wait: 2.6, r: 0.36 },
  sporeling: { name: 'Sporeling', ai: 'burst', life: 0.45, hurt: 1.9, speed: 2.7, wait: 1, r: 0.3, type: 'poison', pack: 1.4 },
  briar: { name: 'Briar', ai: 'slam', life: 2.4, hurt: 1.9, speed: 1.4, wait: 2.6, r: 0.55, pack: 0.5 },
  rootwife: { name: 'Rootwife', ai: 'summon', life: 1.1, hurt: 0.7, speed: 1.5, wait: 4.5, r: 0.36, type: 'poison', far: 7, calls: 'sporeling', pack: 0.4 },
  imp: { name: 'Cinder Imp', ai: 'shoot', life: 0.5, hurt: 0.75, speed: 2.8, wait: 2, r: 0.27, type: 'fire', far: 6, shot: 6.5, pack: 1.2 },
  slag: { name: 'Slag Hulk', ai: 'slam', life: 2.6, hurt: 2, speed: 1.4, wait: 2.6, r: 0.55, type: 'fire', pack: 0.5 },
  ashhound: { name: 'Ash Hound', ai: 'charge', life: 0.8, hurt: 1.05, speed: 3, wait: 2.4, r: 0.36, type: 'fire' },
  monk: { name: 'Hollow Monk', ai: 'walk', life: 1.2, hurt: 1.1, speed: 2.4, wait: 1.3, r: 0.36 },
  wraith: { name: 'Bell Wraith', ai: 'blink', life: 0.8, hurt: 0.9, speed: 2.2, wait: 2.4, r: 0.33, type: 'storm', far: 6.5, shot: 6, pack: 0.8 },
  tollkeeper: { name: 'Tollkeeper', ai: 'slam', life: 2.8, hurt: 2.1, speed: 1.6, wait: 2.4, r: 0.55, pack: 0.5 },

  rimer: { name: 'Rime Walker', ai: 'walk', life: 1.1, hurt: 0.95, speed: 1.9, wait: 1.5, r: 0.36, chills: true },
  shardling: { name: 'Shardling', ai: 'shoot', life: 0.5, hurt: 0.7, speed: 2.5, wait: 2.4, r: 0.27, type: 'cold', far: 6, shot: 5.5, spread: 3, pack: 1.2 },
  snowman: { name: 'Standing Man', ai: 'slam', life: 2.5, hurt: 1.9, speed: 1.3, wait: 2.6, r: 0.52, type: 'cold', pack: 0.5 },
  leaf: { name: 'Loose Leaf', ai: 'walk', life: 0.35, hurt: 0.65, speed: 3.5, wait: 1, r: 0.25, pack: 1.7 },
  clerk: { name: 'Inky Clerk', ai: 'lob', life: 0.8, hurt: 1.15, speed: 1.9, wait: 2.7, r: 0.33, type: 'ink', far: 6.5 },
  reader: { name: 'Silent Reader', ai: 'summon', life: 1.2, hurt: 0.95, speed: 1.4, wait: 4.5, r: 0.36, type: 'ink', far: 7, calls: 'leaf', pack: 0.4 },
  bookworm: { name: 'Bookworm', ai: 'charge', life: 0.95, hurt: 1.4, speed: 2.6, wait: 2.6, r: 0.36 },
  cogling: { name: 'Cogling', ai: 'charge', life: 0.5, hurt: 0.95, speed: 3, wait: 2.6, r: 0.29, pack: 1.4 },
  cuckoo: { name: 'Cuckoo', ai: 'shoot', life: 0.55, hurt: 1, speed: 2.9, wait: 2, r: 0.28, type: 'storm', far: 6, shot: 6.5, pack: 1.2 },
  striker: { name: 'Clock Striker', ai: 'slam', life: 2.7, hurt: 2.4, speed: 1.4, wait: 2.5, r: 0.52, pack: 0.5 },
  winder: { name: 'Winder', ai: 'summon', life: 1.1, hurt: 1, speed: 1.6, wait: 4.5, r: 0.34, type: 'storm', far: 7, calls: 'cogling', pack: 0.4 },

  robber: { name: 'Grave Robber', ai: 'flee', life: 3.2, hurt: 0, speed: 3.7, wait: 9, r: 0.34 },

  sexton: { name: 'The Sexton', boss: true, life: 24, hurt: 1.4, speed: 2, wait: 2, r: 0.6, calls: 'boneling', moves: ['slam', 'slam', 'call', 'charge'],
    say: 'You were not on the list. I will make room.' },
  brackish: { name: 'Old Brackish', boss: true, life: 46, hurt: 1.5, speed: 1.6, wait: 1.9, r: 0.8, type: 'poison', calls: 'eelhound', moves: ['rain', 'fan', 'slam', 'rain', 'call'],
    say: 'Something very large turns over in the dark water.' },
  gardener: { name: 'The Gardener', boss: true, life: 33, hurt: 1.3, speed: 1.8, wait: 1.8, r: 0.6, type: 'poison', calls: 'sporeling', moves: ['lines', 'call', 'fan', 'lines', 'pools'],
    say: 'Mind the beds. You will be in one shortly.' },
  iceman: { name: 'The Iceman', boss: true, life: 34, hurt: 1.3, speed: 1.8, wait: 1.8, r: 0.68, type: 'cold', calls: 'shardling', moves: ['drift', 'fan', 'slam', 'rain', 'call'],
    say: 'One hundredweight, to be kept cold. How kind. It has walked here by itself.' },
  registrar: { name: 'The Registrar', boss: true, life: 36, hurt: 1.5, speed: 1.7, wait: 1.7, r: 0.6, type: 'ink', calls: 'leaf', moves: ['cross', 'call', 'fan', 'lines', 'cross', 'pools'],
    say: 'Name? No matter, I have it here. You are a little early.' },
  clockmaker: { name: 'The Clockmaker', boss: true, life: 38, hurt: 1.5, speed: 1.7, wait: 1.6, r: 0.62, type: 'storm', calls: 'cogling', moves: ['hands', 'fan', 'call', 'slam', 'hands', 'ring'],
    say: 'You are late. Do not worry. I can make you stop.' },
  founder: { name: 'The Founder', boss: true, life: 34, hurt: 1.3, speed: 1.9, wait: 1.7, r: 0.75, type: 'fire', calls: 'imp', moves: ['slam', 'lines', 'ring', 'pools', 'charge'],
    say: 'It cracked the first time. This time I have better metal. I have you.' },
  ringer: { name: 'The Ringer', boss: true, life: 46, hurt: 1.5, speed: 2.7, wait: 1.45, r: 0.42, type: 'storm', calls: 'monk', moves: ['fan', 'charge', 'ring', 'mirror', 'rain', 'mirror', 'ring'],
    say: 'The Ringer turns round. It is wearing your face.',
    angry: { reeve: 'It lifts the axe the way you do.', poacher: 'It nocks an arrow the way you do.', witch: 'It says your own words back to you.' } },
};

// What makes an elite. One for champions, two for leaders.
const TRAITS = {
  swift: { name: 'Swift', about: 'moves and strikes faster' },
  burning: { name: 'Burning', about: 'leaves fire behind it' },
  thirsty: { name: 'Thirsty', about: 'heals by hurting you' },
  frosted: { name: 'Frosted', about: 'chills you' },
  stout: { name: 'Stout', about: 'has far more life' },
  blinking: { name: 'Blinking', about: 'appears beside you' },
  stormy: { name: 'Stormy', about: 'throws sparks when hit' },
};
const LEADERS = [['Old', 'Grim', 'Wet', 'Hollow', 'Black', 'Poor', 'Long', 'Crooked', 'Quiet', 'Late'], ['Marrow', 'Tam', 'Agnes', 'Wick', 'Harrow', 'Pock', 'Latch', 'Ambrose', 'Nettle', 'Cobb']];

// Skills. mult is damage as a share of a hit. Each rank above the first adds RANK_UP. A skill starts at rank 1, so
// RANK_MAX and TWIST_AT count the points put in: two points make rank 3, where a change can be chosen. cost in the class's own resource, wait in seconds.
const RANK_UP = 0.16, RANK_MAX = 5, TWIST_AT = 2;
// What a class can hold. The first kind is what it starts with. hit and speed are against the first.
const WEAPONS = {
  axe: { name: 'Axe', hit: 1, speed: 1 }, maul: { name: 'Maul', hit: 1.24, speed: 0.8, about: 'Slow and heavy. Skills hit harder, but Grit builds more slowly.' },
  bow: { name: 'Bow', hit: 1, speed: 1 }, crossbow: { name: 'Crossbow', hit: 1.24, speed: 0.8, about: 'Slow and heavy. Skills hit harder.' },
  staff: { name: 'Staff', hit: 1, speed: 1 }, wand: { name: 'Wand', hit: 0.84, speed: 1.24, about: 'Light and quick. Skills hit less hard, but every Spark brings Sap.' },
};
const UNLOCK = [1, 2, 4, 7, 10, 13];
const CLASSES = {
  reeve: {
    name: 'Reeve', weapon: 'axe', weapons: ['axe', 'maul'], fuel: 'Grit', about: 'Keeps the peace with an axe. Fights up close, takes a beating and builds up Grit by hitting things.',
    life: 1.3, armour: 1.35, reach: 1.75, regen: 0, gain: 11,
    skills: [
      { id: 'hew', name: 'Hew', about: 'A wide swing at everything in front of you. Builds Grit.', mult: 1, twists: [['Follow Through', 'Every third swing hits twice as hard.'], ['Elbow Room', 'Reaches further and pushes foes back.']] },
      { id: 'reap', name: 'Reap', about: 'Spin round and cut everything near you.', mult: 1.9, cost: 28, wait: 0.5, r: 2.3, twists: [['Gather In', 'Pulls foes in from further away first.'], ['Deep Cuts', 'Foes go on bleeding for half as much again.']] },
      { id: 'thump', name: 'Thump', about: 'Strike the ground. A shock runs forward and stuns what it meets.', mult: 2, cost: 22, wait: 6, twists: [['Aftershock', 'The shock runs a second time.'], ['Broad Thump', 'Three shocks side by side.']] },
      { id: 'barge', name: 'Barge', about: 'Run straight through a crowd and knock it aside.', mult: 1.6, wait: 7, dash: 5.5, twists: [['Glad of the Exercise', 'Gain 12 Grit for each foe you hit.'], ['Hot Heels', 'Leaves a burning trail.']] },
      { id: 'hue', name: 'Hue and Cry', about: 'Shout. For 8 seconds you deal 35% more damage and take 30% less.', wait: 18, twists: [['Take Heart', 'Also heals a third of your life.'], ['Order! Order!', 'Also stuns everything that can hear you.']] },
      { id: 'longarm', name: 'The Long Arm', about: 'A ghostly axe circles you for 8 seconds and cuts whatever it passes.', mult: 0.95, wait: 24, twists: [['Both Arms', 'Two axes.'], ['Longer Arm', 'Lasts half as long again, in a wider circle.']] },
    ],
    traits: [{ id: 'hide', name: 'Thick Hide', about: '% more armour and life', stat: ['armourPct', 'lifePct'], v: 4 }, { id: 'wind', name: 'Second Wind', about: '% of your life back for each kill', stat: ['killHeal'], v: 0.8 }, { id: 'heavy', name: 'Heavy Hand', about: '% more critical damage', stat: ['critDmg'], v: 12 }],
  },
  poacher: {
    name: 'Poacher', weapon: 'bow', weapons: ['bow', 'crossbow'], fuel: 'Nerve', about: 'Not supposed to be here. Fights from a distance with a bow, traps and two badly behaved dogs.',
    life: 1, armour: 1, reach: 8, regen: 6, gain: 5, shot: 13,
    skills: [
      { id: 'loose', name: 'Loose', about: 'One arrow. Steadies your Nerve.', mult: 1, twists: [['Skewer', 'Goes through the first foe.'], ['Two for One', 'One time in three, looses a second arrow.']] },
      { id: 'fan', name: 'Fan', about: 'Five arrows at once, spread wide.', mult: 0.95, cost: 26, wait: 0.35, twists: [['Hungry Arrows', 'The arrows turn towards foes.'], ['Bodkins', 'The arrows go through everything.']] },
      { id: 'snare', name: 'Snare', about: 'Lay a trap. It snaps shut on the first foe near it, hurting and holding everything around.', mult: 2.4, cost: 15, wait: 5, r: 1.8, twists: [['Three Snares', 'Lays three, each a little weaker.'], ['Foul Bait', 'Leaves a poison cloud.']] },
      { id: 'tumble', name: 'Tumble', about: 'Roll out of trouble. Nothing can hurt you while you roll.', wait: 5, dash: 4.5, twists: [['Sharp Eyes', 'Every hit is critical for 2 seconds after.'], ['Dropped Something', 'Leaves a snare where you were.']] },
      { id: 'hounds', name: 'Hounds', about: 'Whistle for two dogs. They bite whatever is nearest for 16 seconds.', mult: 0.55, wait: 20, twists: [['The Big One Too', 'Three dogs.'], ['Hold!', 'Bitten foes are slowed.']] },
      { id: 'volley', name: 'Volley', about: 'Arrows rain on one spot for 4 seconds.', mult: 0.75, cost: 40, wait: 11, r: 2.4, twists: [['Hard Frost', 'Chills everything under it.'], ['Weather Eye', 'The rain follows the foes.']] },
    ],
    traits: [{ id: 'eye', name: 'Sure Eye', about: '% more critical chance', stat: ['crit'], v: 3 }, { id: 'feet', name: 'Light Feet', about: '% faster, and as much chance to dodge', stat: ['move', 'dodge'], v: 3 }, { id: 'skinner', name: 'Skinner', about: '% more damage to foes that are held or slowed', stat: ['cruel'], v: 8 }],
  },
  witch: {
    name: 'Hedge Witch', weapon: 'staff', weapons: ['staff', 'wand'], fuel: 'Sap', about: 'Knows what the hedge knows. Fire, frost and brambles from a distance, and not much standing in front of her.',
    life: 0.95, armour: 0.85, reach: 8, regen: 9, gain: 3, shot: 10,
    skills: [
      { id: 'spark', name: 'Spark', about: 'A small bolt that jumps to one foe close by.', mult: 1, type: 'storm', twists: [['Lively', 'Jumps to two more.'], ['Static', 'One hit in eight stuns.']] },
      { id: 'brand', name: 'Brand', about: 'Throw a ball of fire that bursts.', mult: 2.1, cost: 24, wait: 0.4, type: 'fire', r: 1.7, twists: [['Scorched Earth', 'The ground goes on burning.'], ['Three Brands', 'Throws three smaller ones.']] },
      { id: 'hoar', name: 'Hoarfrost', about: 'Freeze everything around you.', mult: 1.3, cost: 15, wait: 8, type: 'cold', r: 3.2, twists: [['Brittle', 'Frozen foes take 40% more damage.'], ['Long Winter', 'Reaches further and holds for longer.']] },
      { id: 'aside', name: 'Step Aside', about: 'Be somewhere else.', wait: 6, dash: 6, twists: [['Rude Exit', 'Where you stood blows up.'], ['Fresh Air', 'Heals a sixth of your life.']] },
      { id: 'bramble', name: 'Bramble', about: 'Brambles grow on one spot for 6 seconds. They hurt and slow.', mult: 0.6, cost: 28, wait: 9, type: 'poison', r: 2.4, twists: [['Leeches', 'You heal while foes are caught in it.'], ['Overgrown', 'Covers far more ground.']] },
      { id: 'thunder', name: 'Thunderhead', about: 'A small storm follows you for 9 seconds and strikes whoever is near.', mult: 1.5, wait: 24, type: 'storm', twists: [['Downpour', 'Strikes half as often again.'], ['Ill Wind', 'Each strike bursts.']] },
    ],
    traits: [{ id: 'sapwood', name: 'Sapwood', about: '% more Sap over time', stat: ['fuel'], v: 8 }, { id: 'kindling', name: 'Kindling', about: '% of each hit again as burning', stat: ['burn'], v: 5 }, { id: 'charm', name: 'Lucky Charm', about: '% ward and life', stat: ['ward', 'lifePct'], v: 4 }],
  },
};

const SLOTS = { weapon: 'Weapon', head: 'Head', chest: 'Chest', hands: 'Hands', waist: 'Waist', feet: 'Feet', neck: 'Neck', ring: 'Ring' };
const RARITY = [
  { name: 'Plain', color: '#d8d2c4' }, { name: 'Magic', color: '#8db4ff' }, { name: 'Rare', color: '#ffe06a' }, { name: 'Legendary', color: '#ff9a3d' },
];
// Names of the base items, from poor to fine.
const BASES = {
  axe: ['Hatchet', 'Felling Axe', 'Bearded Axe', 'Halberd', 'Headsman\'s Axe', 'Moon Axe', 'Last Word'],
  maul: ['Mallet', 'Fence Maul', 'Iron Maul', 'Sledge', 'War Maul', 'Bell Hammer', 'Mountain'],
  bow: ['Hazel Bow', 'Hunting Bow', 'Yew Bow', 'Longbow', 'Horn Bow', 'Stag Bow', 'Star Bow'],
  crossbow: ['Bolt Thrower', 'Hunting Crossbow', 'Latch Bow', 'Arbalest', 'Siege Bow', 'Steel Arbalest', 'Wyvern'],
  staff: ['Broom Handle', 'Ash Staff', 'Thorn Staff', 'Rowan Staff', 'Moon Staff', 'Storm Staff', 'Elder Staff'],
  wand: ['Twig', 'Hazel Wand', 'Bone Wand', 'Silver Wand', 'Yew Wand', 'Comet Wand', 'Finger of Night'],
  head: ['Hood', 'Leather Cap', 'Iron Pot', 'Barbute', 'Great Helm', 'Crowned Helm', 'Dread Helm'],
  chest: ['Smock', 'Jerkin', 'Ring Mail', 'Brigandine', 'Plate Coat', 'Field Plate', 'Dragon Plate'],
  hands: ['Mittens', 'Work Gloves', 'Bracers', 'Mail Gloves', 'Gauntlets', 'War Gauntlets', 'Dragon Claws'],
  waist: ['Rope', 'Leather Belt', 'Buckled Belt', 'Studded Girdle', 'Plated Girdle', 'War Girdle', 'Dragon Girdle'],
  feet: ['Clogs', 'Boots', 'Hobnail Boots', 'Greaves', 'Sabatons', 'War Boots', 'Dragon Treads'],
  neck: ['Cord', 'Locket', 'Amulet', 'Talisman', 'Reliquary', 'Star Pendant', 'Sun Pendant'],
  ring: ['Copper Ring', 'Iron Ring', 'Silver Ring', 'Signet', 'Gold Ring', 'Jewelled Ring', 'Royal Ring'],
};
// grow: the figure rises with the item's level. pre and post name magic items. cap: the most that counts.
const MODS = {
  power: { text: '+# % damage', low: 6, high: 14, on: 'weapon head hands neck ring', pre: 'Cruel', post: 'of Slaughter' },
  life: { text: '+# life', low: 9, high: 16, grow: true, on: 'head chest hands waist feet neck ring', pre: 'Hearty', post: 'of the Ox' },
  armour: { text: '+# armour', low: 5, high: 10, grow: true, on: 'head chest hands waist feet', pre: 'Sturdy', post: 'of Oak' },
  ward: { text: '+# % ward', low: 4, high: 9, on: 'head chest waist feet neck ring', pre: 'Blessed', post: 'of Salt' },
  crit: { text: '+# % critical chance', low: 3, high: 6, on: 'weapon hands neck ring', pre: 'Keen', post: 'of Malice' },
  critDmg: { text: '+# % critical damage', low: 12, high: 28, on: 'weapon hands neck ring', pre: 'Savage', post: 'of Spite' },
  haste: { text: '+# % attack speed', low: 5, high: 10, on: 'weapon hands ring', pre: 'Quick', post: 'of Haste' },
  wait: { text: '−# % waiting for skills', low: 4, high: 8, on: 'head waist neck ring', pre: 'Clever', post: 'of Hours' },
  move: { text: '+# % faster on foot', low: 6, high: 13, on: 'feet', pre: 'Fleet', post: 'of the Hare' },
  leech: { text: '+# life for each hit', low: 1, high: 2, grow: true, on: 'weapon hands neck ring', pre: 'Thirsty', post: 'of the Leech' },
  regen: { text: '+# life a second', low: 1, high: 2, grow: true, on: 'head chest waist feet', pre: 'Mending', post: 'of Rest' },
  fuel: { text: '+# % @ gained', low: 9, high: 20, on: 'weapon head waist neck', pre: 'Brimming', post: 'of Plenty' },
  thorns: { text: '# damage back to attackers', low: 5, high: 10, grow: true, on: 'chest hands waist feet', pre: 'Barbed', post: 'of Thorns' },
  gold: { text: '+# % gold', low: 12, high: 30, on: 'waist feet neck ring', pre: 'Greedy', post: 'of the Magpie' },
  burn: { text: 'Hits burn for # % more', low: 8, high: 18, on: 'weapon hands', pre: 'Smouldering', post: 'of Embers' },
  chill: { text: '# % chance to chill', low: 8, high: 20, on: 'weapon ring', pre: 'Cold', post: 'of Winter' },
  skill: { text: '+# to @', low: 1, high: 2, on: 'weapon head hands neck', pre: 'Gifted', post: 'of Craft' },
};
const RARE_NAMES = [['Grave', 'Crow', 'Bone', 'Rook', 'Dusk', 'Marrow', 'Widow', 'Raven', 'Gallows', 'Briar', 'Ash', 'Hollow', 'Owl', 'Thorn', 'Bitter'], {
  weapon: ['Bite', 'Song', 'Reach', 'Temper', 'Verdict', 'Kiss'], head: ['Brow', 'Crown', 'Watch', 'Cowl'], chest: ['Coat', 'Hide', 'Shroud', 'Cage'], hands: ['Grip', 'Fist', 'Touch', 'Claw'],
  waist: ['Buckle', 'Coils', 'Girdle', 'Hold'], feet: ['Tread', 'Track', 'Stride', 'Dance'], neck: ['Knot', 'Tear', 'Heart', 'Noose'], ring: ['Band', 'Loop', 'Coil', 'Vow'],
}];

// Legendary items. Each changes a rule, by its id, in sim.js. `for` is the class, if only one can use it.
const LEGENDS = {
  wick: { name: 'Widow\'s Wick', slot: 'head', power: 'Foes near you catch fire.', about: 'She left it burning in the window. It is still looking for him.' },
  hotfoot: { name: 'Hobb\'s Mistake', slot: 'feet', power: 'You leave fire where you walk.', about: 'The smith says they were like that when he found them.' },
  due: { name: 'Gravedigger\'s Due', slot: 'neck', power: 'Foes you kill burst and hurt those around them.', about: 'Two pennies, for the eyes.' },
  borrowed: { name: 'Borrowed Time', slot: 'ring', power: 'What should kill you leaves you with half your life instead. Works every 90 seconds.', about: 'It will want it back.' },
  thumb: { name: 'The Tinker\'s Thumb', slot: 'hands', power: 'Every fifth hit throws lightning at three foes.', about: 'There is a thumb in it. Leave the thumb in it.' },
  ribs: { name: 'Saint Ossa\'s Ribs', slot: 'chest', power: 'Every 7 seconds, takes one blow for you.', about: 'She had twenty-four, and gave away all but these.' },
  magpie: { name: 'Magpie\'s Promise', slot: 'ring', power: 'Picking up gold makes you deal 30% more damage for 6 seconds.', about: 'One for sorrow. The rest for selling.' },
  frostbell: { name: 'The Clapper', slot: 'neck', power: 'Every 10 seconds, a toll of the bell freezes all foes near you.', about: 'The bell has been looking for this.' },
  purse: { name: 'Dead Man\'s Purse', slot: 'waist', power: 'You deal 1% more damage for every 400 gold you carry, up to 25%.', about: 'You can take it with you. He did.' },
  tide: { name: 'Low Tide', slot: 'waist', power: 'Drinking from your flask freezes all foes near you.', about: 'Tied by a drowned man, with a very good knot.' },
  spare: { name: 'Second-hand Heart', slot: 'chest', power: 'Your flask holds two more draughts.', about: 'One careful owner.' },
  lantern: { name: 'The Drover\'s Lantern', slot: 'neck', power: 'The further away a foe is, the harder you hit it: up to 30% more.', about: 'It shows you what is coming. It shows them you.' },
  lastword: { name: 'Having the Last Word', slot: 'ring', power: 'You deal 75% more damage to foes with less than a quarter of their life.', about: 'Engraved inside: "And another thing."' },
  patience: { name: 'Patience', slot: 'feet', power: 'After standing still for a second you take 40% less damage, until you walk.', about: 'They have been waiting for you.' },
  quarter: { name: 'Quarter Day', slot: 'weapon', kind: 'maul', for: 'reeve', power: 'Every fourth Hew also sets off Thump, for nothing.', about: 'Rents are due.' },
  warrant: { name: 'The Warrant', slot: 'chest', for: 'reeve', power: 'Hue and Cry lasts twice as long.', about: 'It has your name on it. It has everybody\'s name on it.' },
  squire: { name: 'The Squire\'s Regret', slot: 'weapon', kind: 'crossbow', for: 'poacher', power: 'Loose bursts where it hits.', about: 'He had it made to keep people out of his woods.' },
  wire: { name: 'Wire and Patience', slot: 'neck', for: 'poacher', power: 'Every 6 seconds in a fight, a snare is laid where you stand.', about: 'Look where you put your feet. Somebody has to.' },
  needle: { name: 'The Hawthorn Needle', slot: 'weapon', kind: 'wand', for: 'witch', power: 'Spark jumps to three more foes.', about: 'It has mended a great many things that were not broken.' },
  kettle: { name: 'Cold Kettle', slot: 'waist', for: 'witch', power: 'Step Aside also sets off Hoarfrost, for nothing.', about: 'It boils when nobody is there to see it.' },
  harvest: { name: 'Second Harvest', slot: 'weapon', for: 'reeve', power: 'Reap cuts a second time.', about: 'Everything grows back. That is what it is for.' },
  gavel: { name: 'The Gavel', slot: 'hands', for: 'reeve', power: 'Thump needs no waiting, but costs a third more Grit.', about: 'Order was had.' },
  bailiff: { name: 'Bailiff\'s Boots', slot: 'feet', for: 'reeve', power: 'Each foe that Barge hits takes 1 second off its waiting time.', about: 'No door has ever stopped them.' },
  gallowglass: { name: 'Hangman\'s Hood', slot: 'head', for: 'reeve', power: 'The Long Arm never leaves you, once called.', about: 'It has two eyeholes, and neither is for you.' },
  compass: { name: 'All Points', slot: 'weapon', for: 'poacher', power: 'Fan looses arrows in every direction.', about: 'Bought from a man who was sure of nothing.' },
  kennel: { name: 'Kennelmaster\'s Cap', slot: 'head', for: 'poacher', power: 'Your hounds stay with you, and bite half as hard again.', about: 'It smells of dog. Dogs think it smells of you.' },
  fingers: { name: 'Light Fingers', slot: 'hands', for: 'poacher', power: 'Snares spring twice.', about: 'What the squire does not see, the squire does not miss.' },
  gone: { name: 'Gone by Morning', slot: 'feet', for: 'poacher', power: 'A kill lets you Tumble again at once.', about: 'No tracks. No witnesses. No rabbit.' },
  ember: { name: 'Beltane', slot: 'weapon', for: 'witch', power: 'Brand bursts a second time.', about: 'Cut from the middle of the bonfire, after.' },
  rime: { name: 'First Frost', slot: 'head', for: 'witch', power: 'Being hit sets off Hoarfrost by itself, if it is ready.', about: 'It melts every spring. It is always back by October.' },
  hedge: { name: 'The Walking Hedge', slot: 'chest', for: 'witch', power: 'Bramble grows round you and comes with you.', about: 'Prune twice a year. Do not turn your back on it.' },
  elsewhere: { name: 'Elsewhere', slot: 'feet', for: 'witch', power: 'Step Aside needs half the waiting.', about: 'One is always slightly ahead of the other.' },
};

// Sets: legendary items that belong together. `two` counts with two pieces on, `all` with every piece. A figure is added to the
// hero's sum; `more` makes skills hit harder, by their number.
const SETS = {
  beadle: { name: 'The Beadle\'s Round', for: 'reeve', about: 'Ten o\'clock, and all is very far from well.', pieces: { head: 'The Beadle\'s Hat', hands: 'The Beadle\'s Grip', waist: 'The Beadle\'s Keys', feet: 'The Beadle\'s Tread' },
    two: { text: '+12% life and +15% armour', lifePct: 12, armourPct: 15 }, all: { text: 'Reap and Thump deal 75% more damage', more: { 1: 0.75, 2: 0.75 } } },
  moonless: { name: 'Moonless Night', for: 'poacher', about: 'Nobody saw anything. Nobody ever does.', pieces: { head: 'Moonless Hood', chest: 'Moonless Coat', hands: 'Moonless Gloves', feet: 'Moonless Boots' },
    two: { text: '+8% critical chance', crit: 8 }, all: { text: 'Fan and Volley deal 60% more damage', more: { 1: 0.6, 5: 0.6 } } },
  twelfth: { name: 'Twelfth Night', for: 'witch', about: 'Take it down on the sixth of January, or else.', pieces: { head: 'Twelfth Night Hat', chest: 'Twelfth Night Shawl', hands: 'Twelfth Night Mittens', neck: 'Twelfth Night Wreath' },
    two: { text: '+20% Sap gained and +8% ward', fuel: 20, ward: 8 }, all: { text: 'Brand and Bramble deal 75% more damage', more: { 1: 0.75, 4: 0.75 } } },
  guild: { name: 'The Ringers\' Guild', about: 'Founded so long ago that nobody remembers what they agreed to.', pieces: { waist: 'The Guild\'s Rope', neck: 'The Guild\'s Medal', ring: 'The Guild\'s Ring' },
    two: { text: '+8% attack speed and +8% faster on foot', haste: 8, move: 8 }, all: { text: 'Every tenth kill tolls, and strikes everything near you', knell: 1 } },
};
for (const [id, set] of Object.entries(SETS)) for (const [slot, name] of Object.entries(set.pieces)) LEGENDS[`${id}_${slot}`] = { name, slot, set: id, for: set.for, about: set.about };

// Ringing a small bell calls what is near it, in this many waves. Whoever is left standing gets what was buried under it.
const VIGIL = { waves: [4, 5, 6], say: ['Something heard that.', 'More are coming.', 'One last ring.'], done: 'The bell cracks. There was something under it.' };

// Kills with less than `gap` seconds between them. From `least` on they give more experience: `each` more for every kill, up to `most`.
const STREAK = { gap: 3.5, least: 8, each: 0.02, most: 0.5 };

// The Night Round: endless floors of its own. Every floor has a twist, deeper ones more. `kind` twists help the hero.
const NIGHT = { level: 15, step: 2, say: 'The village sleeps. Something still has to go round.', more: [6, 12] };
const TWISTS = {
  burst: { name: 'Ripe Dead', about: 'The dead burst a moment after they fall' },
  dry: { name: 'Dry Night', about: 'Your flask does not work, but more healing drops' },
  crowned: { name: 'Old Families', about: 'Twice as many leaders and champions' },
  swift: { name: 'In a Hurry', about: 'The dead are a quarter faster' },
  dark: { name: 'Short Candle', about: 'You see less far' },
  restless: { name: 'Light Sleepers', about: 'One in four gets up again' },
  heavy: { name: 'Thin Air', about: 'Skills cost half as much again' },
  hail: { name: 'Falling Sky', about: 'Bits of the ceiling come down around you' },
  gilded: { name: 'Pay Day', about: 'Three times the gold, and a grave robber', kind: true },
  gifted: { name: 'Fresh Graves', about: 'Everybody carries better things', kind: true },
};

// How hard it is, for each hero. hurt: what blows do to the hero. deal: what the hero does. orbs: how often healing drops. luck: better finds. toll: the part of the gold a fall costs.
const MODES = {
  gentle: { name: 'Gentle', about: 'Blows hurt half as much, healing drops more often, and falling costs nothing. For younger players, or to look around.', hurt: 0.5, deal: 1.25, orbs: 2.5, luck: 0, gold: 1, toll: 0 },
  normal: { name: 'Normal', about: 'You will fall now and then.', hurt: 1, deal: 1, orbs: 1, luck: 0, gold: 1, toll: 0.1 },
  grim: { name: 'Grim', about: 'Blows hurt far more and foes last longer. They carry better things, and more gold.', hurt: 1.5, deal: 0.8, orbs: 1, luck: 0.35, gold: 1.3, toll: 0.1 },
};

// The village fills up bit by bit: who is there from the start, and when the rest turn up.
const ARRIVE = {
  nell: h => h.downed > 0 || h.lvl >= 4 || h.top > 1 || h.beaten > 0,
  stash: h => h.downed > 0 || h.lvl >= 6 || h.top > 1 || h.beaten > 0,
  way: h => h.deep > 0 || h.top > 1 || h.beaten > 0,
};
// What somebody has to tell, once each. They have a mark over their head until the hero has been to see them.
// who: a person, or a thing in the village. fresh: heroes from before there was news are told this too.
const NEWS = [
  { id: 'start', who: 'maud', when: () => true, text: 'The hole beside me goes down to the first floor. Each floor has a boss, and the stairs open when it falls.' },
  { id: 'smith', who: 'hobb', when: h => h.bag.length > 0, text: 'Hobb buys what you do not need. For gold he sharpens what you wear, or swaps one of its lines.' },
  { id: 'pot', who: 'hobb', when: h => h.melted.length > 0 || h.found.some(id => !LEGENDS[id].set), text: 'You have found a legendary item. Hobb can melt one down in the Melting Pot, and you keep its power for good.' },
  { id: 'nell', who: 'nell', when: ARRIVE.nell, text: 'Nell is new here. She sells a few things, and parcels: you choose the kind, and see what is in it afterwards.' },
  { id: 'stash', who: 'stash', when: () => true, text: 'What you put in this chest can be taken out by any of your heroes.' },
  { id: 'way', who: 'way', when: ARRIVE.way, text: 'A waystone takes you to any floor you have reached. There is one on each floor too.' },
  { id: 'toll', who: 'maud', when: h => h.top > 1, text: 'The bell can be rung again, louder. Every toll is harder than the last, with better finds.' },
  { id: 'day', who: 'maud', when: h => h.lvl >= 8, text: 'There is a round to walk that changes every day, and is the same for everyone.' },
  { id: 'night', who: 'maud', when: h => h.beaten > 0, text: 'Somebody has to go round at night. Floors without end, each with a twist.' },
];

// A round that is the same for everyone on one day. Its foes go by the level of whoever plays, `below` it at first.
const DAY = { level: 8, below: 3, prize: 3 };

// Those who can come along, one at a time. `need` is a number of bosses beaten, or somebody saved.
// kit: what they can be given. draw: how much rather foes go for them. far: how far off they stand, for those who throw.
const COMPANIONS = {
  hobb: { name: 'Hobb', need: 1, kit: ['weapon', 'chest'], life: 1.7, hit: 0.72, wait: 1.4, pace: 4, draw: 1.8, look: 'hobb', about: 'Swings his hammer, and keeps the dead busy. Every fourth blow stuns all around him.', hint: 'He comes along once the first boss is beaten' },
  cat: { name: 'The cat', need: 'ida', kit: ['neck', 'ring'], life: 0.8, hit: 0.38, wait: 0.6, pace: 6.4, draw: 0.7, dodge: 0.5, look: 'cat', about: 'Quick, and hard to hit. Brings you gold from across the room.', hint: 'Somebody on the third floor is looking for it' },
  wat: { name: 'Wat', need: 'wat', kit: ['waist', 'hands'], life: 1.1, hit: 0.75, wait: 2, pace: 3.9, draw: 0.9, far: 5.5, look: 'wat', about: 'Throws bottles that burst into flame.', hint: 'He is lost on the second floor' },
  maud: { name: 'Sister Maud', need: 4, kit: ['head', 'feet'], life: 1, hit: 0.5, wait: 1.3, pace: 3.9, draw: 0.8, far: 6, look: 'maud', about: 'Throws light, and heals you when you need it.', hint: 'She comes along once four bosses are beaten' },
};
const MATE_DOWN = 12; // Seconds until somebody who was knocked down gets up again.

// People lost on the floors. Each waits on one floor until saved, once for each hero, and then lives in the village.
// task: cage (its guards must fall), walk (lead them to the way up), thaw (keep the dead off for three waves), lamps (light three).
const LOST = {
  wat: { floor: 1, task: 'cage', x: 9.2, y: 17.4, cry: 'Over here! They have put me in a cage. For later, they said.', wait: 'Not yet! They are still standing there!', free: 'The lock gives. Wat is already halfway up the stairs.', gift: 'Wat will brew for you. Your flask holds one draught more.' },
  ida: { floor: 2, task: 'walk', x: 17.8, y: 20.4, cry: 'Hello? I came down after my cat. Could you walk me back to the stairs?', wait: 'Right behind you. Mostly.', free: 'Ida runs up the stairs. The cat was up there all along.', gift: 'Ida puts up a board in the village, with work that pays.' },
  agnes: { floor: 3, task: 'thaw', x: 20.2, y: 14.4, cry: 'Tap, tap. There is somebody in the ice, and she looks impatient.', wait: 'The ice is melting. Stay close, and keep them off.', free: 'The ice falls apart. Agnes brushes off her coat.', gift: 'Agnes swaps legendary items: two of yours for one you have not found.' },
  cuthbert: { floor: 5, task: 'lamps', x: 12.8, y: 20.6, cry: 'I am not coming out in the dark. Light the three reading lamps, would you?', wait: 'Still too dark. There are three lamps on this floor.', free: 'Cuthbert blinks, takes a book under each arm, and goes up.', gift: 'Cuthbert sets stones into what you wear.' },
};
for (const [id, { gift }] of Object.entries(LOST)) NEWS.push({ id, who: id, when: h => h.saved.includes(id), text: gift });
const AMBUSH = [5, 13]; // Seconds of walking with somebody after which the dead come.

// What Wat puts in the flask.
const BREWS = {
  strong: { name: 'Strong', about: 'Heals two thirds of your life, not half' },
  quick: { name: 'Quick', about: 'You move and strike a quarter faster for five seconds after drinking' },
  hot: { name: 'Hot', about: 'Drinking sets everything near you on fire' },
};
// Stones that Cuthbert sets, one to an item. `part` is how good the line is, from the least a found one can be (0) to the most (1).
const GEMS = {
  ruby: { name: 'Ruby', mod: 'life', color: '#ff6a6a' },
  garnet: { name: 'Garnet', mod: 'power', color: '#ff9a5a' },
  emerald: { name: 'Emerald', mod: 'crit', color: '#6fdc8c' },
  sapphire: { name: 'Sapphire', mod: 'ward', color: '#7ab0ff' },
  amber: { name: 'Amber', mod: 'haste', color: '#ffd24a' },
};
// Work on Ida's board. `n` is how many, `pay` is measured in parcels.
const JOBS = {
  kill: { n: [20, 35], pay: 3, text: 'Beat # of these: @' },
  lead: { n: [3, 5], pay: 4, text: 'Beat # leaders, the ones with a gold ring' },
  bell: { n: [2, 3], pay: 4, text: 'Ring # small bells and stand your ground' },
  chest: { n: [3, 5], pay: 2, text: 'Open # chests' },
};

const SHRINES = {
  fury: { name: 'Shrine of Fury', about: 'You deal half as much damage again', stat: 'power', color: 0xff7a4d },
  haste: { name: 'Shrine of Haste', about: 'You move and strike faster', stat: 'haste', color: 0xffe06a },
  mercy: { name: 'Shrine of Mercy', about: 'You take a third of the damage', stat: 'guard', color: 0x8fe0a0 },
};

// The people of Low Tolling. `lines` go by how many floors are quiet: 0 to 7, then after the bell has stopped.
const PEOPLE = {
  hobb: { name: 'Hobb, the smith', lines: ['Bring me what you find down there. I pay for iron, and I do not ask whose it was.', 'The Sexton is gone? He owed me for a spade.', 'You are dripping on my floor.', 'Those are not good roots. My grandfather burned roots like that.', 'Ice, is it? Put it in the bucket. No, the other bucket.', 'My grandfather\'s grandfather worked that foundry. He never came up at the end of his shift.', 'You read my page? Do not tell me. Is it a long page?', 'I tried to mend the chapel clock once. It mended me back.', 'So quiet. I had forgotten what my own hammer sounds like.'] },
  nell: { name: 'Nell, the pedlar', lines: ['I buy nothing that is still moving. That is the only rule.', 'Selling well, is it, hero work?', 'I sold a woman a boat once. Down there she could have used it.', 'Ice from the ice house! I sold that as a boy. It never melted. We did not ask.', 'I do not know what is in the parcel. That is why it is cheap. Cheapish.', 'I have a library book. It is sixty years late. You did not see me.', 'Whatever time it is, it is a good time to buy.', 'If you do not come back, can I have your boots?', 'No bell, no customers. I give it a week.'] },
  maud: { name: 'Sister Maud', lines: ['The chapel bell sank in my mother\'s time, tower and all. Last week it began to ring. Go down through the crypt and make it stop.', 'One floor quiet. The ringing is no softer. It must come from much deeper.', 'We used to lower a bucket on a hundred fathoms of rope. It never came up empty. It never came up with water, either.', 'There is frost on the altar this morning. It is the wrong way up.', 'The bell was a gift from the founder. Nobody could tell me what it was a gift for.', 'The parish books stop sixty years ago. I always wondered who went on writing them.', 'I can hear it ticking now, under the ringing. You are nearly there.', 'A bell does not ring itself. Whoever is down there, do not let them talk to you. I am told they sound familiar.', 'It has stopped. Come and sit down. And yet... at night, if I hold my breath, I can hear someone climbing.'] },
};
Object.assign(PEOPLE, {
  wat: { name: 'Wat, the brewer', say: 'They were going to pickle me, you know. Professionally I had some notes. What will it be?' },
  ida: { name: 'Ida, with the cat', say: 'People keep telling me what needs doing. I write it down. You look like somebody who does things.' },
  agnes: { name: 'Agnes, who collects', say: 'Sixty years in the ice, and nobody dusted. Show me two old things and I will find you a better one.' },
  cuthbert: { name: 'Cuthbert, who cuts stones', say: 'I read how it is done. All of it. It took nine years. Hold still.' },
});
const TOLL_NAMES = ['First Toll', 'Second Toll', 'Third Toll', 'Fourth Toll', 'Fifth Toll', 'Sixth Toll', 'Seventh Toll', 'Eighth Toll', 'Ninth Toll'];
