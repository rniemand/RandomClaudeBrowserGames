// Which models of the shared library Well Preserved uses. They live in shared/assets/: change or add them there.
const { PEBBLE, LUMP, LID, join, seeded } = Assets.kit('well-preserved');
const bushModel = kind => Assets.make('fruit-bush', kind, FRUIT[kind].color);
const LAND = Assets.table('garden-', ['tree', 'fir', 'rock', 'tuft', 'flower', 'lily', 'tin', 'post']);
const THING_MODELS = Assets.table('jam-', ['picker', 'glove', 'pan', 'paddle', 'blender', 'blade', 'slinger', 'slingerHead',
  'ladle', 'ladleHead', 'sprinkler', 'sprinklerHead', 'lantern', 'stall', 'nest']);
const nestEyes = Assets.maker('jam-nest-eyes');
const flame = Assets.maker('jam-flame');
const PEST_MODELS = Assets.table('pest-', ['slug', 'earwig', 'snail', 'wasp', 'wings', 'aphid', 'caterpillar', 'beetle', 'crown']);
const JAR = Assets.maker('jam-jar');
const JAR_LID = Assets.maker('jam-jar-lid');

// Well Preserved: every model, from simple shapes. Each is one geometry with its colours in it, so that crowds are cheap.
// Models stand on y = 0. A cell is 1 wide. What can turn faces +x.

// ---------------------------------------------------------------- the land

// ---------------------------------------------------------------- things to build

// ---------------------------------------------------------------- pests, facing +x

// How the big ones are made from the small: [model, size, where the crown sits].
const BOSS_LOOK = { bigSlug: ['slug', 3, [0.17, 0.33]], bigWasp: ['wasp', 3, [0.2, 0.12]], bigAphid: ['aphid', 5.5, [0.02, 0.19]], bigSnail: ['snail', 2.9, [-0.06, 0.49]], bigBeetle: ['beetle', 2.5, [0.24, 0.32]] };

// ---------------------------------------------------------------- what goes on belts

const FRUIT_LOOK = { r: [0.115, 0.115, 0.115], l: [0.14, 0.105, 0.105], c: [0.16, 0.065, 0.065], e: [0.12, 0.09, 0.12] };
const tintOf = item => FRUIT[ITEMS[item].of[0]].color;
// Seen from above it is mostly lid, so that must tell the kind too. A blend shows both of its fruits.
const lidOf = item => (ITEMS[item].of[1] ? FRUIT[ITEMS[item].of[1]].color : FRUIT[ITEMS[item].of[0]].color);
