// Which models of the shared library Dead Ringer uses. They live in shared/assets/: change or add them there.
const { GEM, HOOP, DOME, MATTER, BONE, IRON, IRON2, WOOD, WOOD2, GOLD, built, makeRig, mergedMesh } = Assets.kit('dead-ringer');
const HEROES = Assets.table('hero-', ['reeve', 'poacher', 'witch']);
const CREATURES = Assets.table('crypt-foe-', ['shambler', 'boneling', 'candleman', 'drowned', 'spitter', 'eelhound', 'ashhound',
  'cat', 'hound', 'sporeling', 'briar', 'rootwife', 'imp', 'slag', 'monk', 'wraith', 'tollkeeper', 'robber', 'sexton',
  'brackish', 'gardener', 'rimer', 'shardling', 'snowman', 'leaf', 'clerk', 'reader', 'bookworm', 'cogling', 'cuckoo', 'striker',
  'winder', 'iceman', 'registrar', 'clockmaker', 'founder']);
const lookalike = Assets.maker('hero-double');
const heldWeapon = Assets.maker('crypt-weapon');
const LITTER = ['litter-undercroft', 'litter-cisterns', 'litter-roots', 'litter-icehouse', 'litter-foundry', 'litter-library', 'litter-works', 'litter-belfry'].map(id => Assets.make(id));
const THINGS = Assets.table('crypt-', ['urn', 'chest', 'shrine', 'way', 'down', 'up', 'crack', 'portal', 'stash', 'fire', 'lamp',
  'lost', 'gong', 'torch']);
const PERSONS = Assets.table('villager-', ['hobb', 'nell', 'maud', 'wat', 'ida', 'agnes', 'cuthbert']);
const TASKS = Assets.table('crypt-task-', ['cage', 'walk', 'thaw', 'lamps']);
const RELICS = ['relic-undercroft', 'relic-cisterns', 'relic-roots', 'relic-icehouse', 'relic-foundry', 'relic-library', 'relic-works', 'relic-belfry'].map(id => Assets.maker(id));
const booksModel = Assets.maker('crypt-books');
const PROPS = Assets.table('village-', ['well', 'cart']);
const houseModel = Assets.maker('village-house');
const treeModel = Assets.maker('village-fir');

// Dead Ringer: the shapes of heroes, foes, items and furniture. Uses shared/scene.js.
// Creatures look along +z. A rig is { body, head, armL, armR, legL, legR, tail } of joints, each a mesh that turns about its own origin.

// The colour of the coat goes by how fine the armour is.
const clothOf = hero => ({ reeve: [0x7a4a3a, 0x8c2f2f, 0x9c2a34, 0x6e2a4a, 0x2f4a8c], poacher: [0x6b5f42, 0x4d6b3a, 0x3a6b4a, 0x2f5a5d, 0x3a3f55], witch: [0x6a5a6e, 0x54346e, 0x3a3f7a, 0x6e2a5a, 0x20505a] })[hero.cls][hero.gear.chest?.tier ?? 0];

// ---- floors ----
// ground and wall colours, the colour of the pools, and the light of the place.
const THEMES = {
  [-1]: { ground: 0x5d6b45, wall: 0x4d4a55, top: 0x5b5866, pool: 0x223344, dark: 0x0d1220, sky: 0xaab8e8, soil: 0x2a2f3a, hemi: 1.15, sun: 1.5, sunColor: 0xb9c8ff, lamp: 0xffc88a, torch: 0xffa24d },
  0: { ground: 0x6d6a72, wall: 0x5b5866, top: 0x34323e, pool: 0x223344, dark: 0x08080d, sky: 0x9aa0c8, soil: 0x2c2838, hemi: 0.75, sun: 1.0, sunColor: 0xaebcff, lamp: 0xffc07a, torch: 0xff9a45 },
  1: { ground: 0x5a7070, wall: 0x46605f, top: 0x263a3c, pool: 0x1d6f78, dark: 0x050c0e, sky: 0x88c8c8, soil: 0x1c3034, hemi: 0.8, sun: 0.95, sunColor: 0x9fe6e0, lamp: 0xffcf92, torch: 0x6fe8d0 },
  2: { ground: 0x6b5a42, wall: 0x5a4531, top: 0x33281d, pool: 0x3a5a2a, dark: 0x0a0806, sky: 0xb0b88a, soil: 0x2f2418, hemi: 0.8, sun: 0.95, sunColor: 0xd8e6a8, lamp: 0xffcb8a, torch: 0xc8ff7a },
  3: { ground: 0x7f98aa, wall: 0x6f8fa8, top: 0x3a5268, pool: 0x2a5f8a, dark: 0x060a10, sky: 0xb8dcf8, soil: 0x24384c, hemi: 0.8, sun: 0.95, sunColor: 0xc8ecff, lamp: 0xffd2a0, torch: 0x8ad8ff },
  4: { ground: 0x5b4a48, wall: 0x4d3c3b, top: 0x2a2021, pool: 0xff6a1e, dark: 0x0c0504, sky: 0xd89a80, soil: 0x3a1a10, hemi: 0.75, sun: 0.95, sunColor: 0xffc0a0, lamp: 0xffd09a, torch: 0xff7a2d },
  5: { ground: 0x6e4f38, wall: 0x6a4630, top: 0x2f2019, pool: 0x223344, dark: 0x080508, sky: 0xc0a8d0, soil: 0x33222e, hemi: 0.75, sun: 0.95, sunColor: 0xf0d8c0, lamp: 0xffce96, torch: 0xc89aff },
  6: { ground: 0x6a6048, wall: 0x7a5f34, top: 0x3a2f20, pool: 0x0a0d14, dark: 0x040507, sky: 0xa8c0c8, soil: 0x2a2c24, hemi: 0.75, sun: 1.0, sunColor: 0xe0e8d8, lamp: 0xffd79a, torch: 0xffc85a },
  7: { ground: 0x57526e, wall: 0x7a6334, top: 0x33293f, pool: 0x223344, dark: 0x07050c, sky: 0xa79ad8, soil: 0x2a2038, hemi: 0.75, sun: 1.0, sunColor: 0xd0c0ff, lamp: 0xffd79a, torch: 0xffd76a },
};
