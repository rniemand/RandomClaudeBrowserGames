// Which models of the shared library Hexwright uses. They live in shared/assets/: change or add them there.
const { INK, EMBER, fuse } = Assets.kit('hexwright');
// The colours of their hats, for buttons and marks. The models have the same.
const HAT = { sorrel: 0x14a39a, bryony: 0xe0402f, damson: 0x8e4fd6, nettle: 0x5cab2f, tansy: 0xf6b91f, yarrow: 0x5fb4f0 };
const wellModel = Assets.maker('hamlet-well');
const hedgeModel = Assets.maker('bone-hedge');
const moundModel = Assets.maker('dark-mound');
const ruinModel = Assets.maker('hamlet-ruin');
const hamletHouse = Assets.maker('hamlet-house');
const hatWitch = (id, ...args) => Assets.make('witch-' + Assets.slug(id), ...args);
const creatureModel = (id, ...args) => Assets.make('wood-' + Assets.slug(id), ...args);

// Hexwright: witches, creatures, cottages and the meadow, all from simple shapes. Uses shared/scene.js.
// A hex has a radius of 1. Everything that turns faces +x at rest.

const MEADOW = [0xd9b75a, 0xcfab4e, 0xc3b155, 0xd8a24c, 0xb9ab50];

const HEX = new THREE.CylinderGeometry(1, 0.93, 1, 6);
HEX.rotateY(Math.PI / 6);
const FLAT = new THREE.CircleGeometry(0.9, 6);
FLAT.rotateX(-Math.PI / 2);
const RIM = new THREE.RingGeometry(0.74, 0.93, 6);
RIM.rotateX(-Math.PI / 2);
const COLORED = new THREE.MeshLambertMaterial({ vertexColors: true });

const place = at => { const [q, r] = HEXES[at]; return { x: q * 1.5, z: Math.sqrt(3) * (r + q / 2) }; };
const merged = parts => {
  const m = new THREE.Mesh(mergeGeometries(parts), COLORED);
  m.castShadow = m.receiveShadow = true;
  return m;
};

// The meadow and the dark wood round it. Never changes.
function landModel() {
  const g = new THREE.Group(), chance = dice(11), land = [], wood = [];
  for (let i = 0; i < HEXES.length; i++) {
    const { x, z } = place(i), color = chance.pick(MEADOW);
    land.push(part(HEX, color, [x, -0.2, z], [0.965, 0.4, 0.965]), part(HEX, 0x7a4a34, [x, -0.75, z], [0.95, 0.75, 0.95]));
    for (let k = 0; k < 3; k++) {
      const a = chance.fraction() * 7, d = 0.35 + chance.fraction() * 0.4;
      land.push(part(SPIKE, chance.pick([0x9a9440, 0xe6c874, 0xb86b34]), [x + Math.cos(a) * d, 0.07, z + Math.sin(a) * d], [0.045, 0.17, 0.045], [0.2, 0, 0.25]));
    }
  }
  for (let i = 0; i < 170; i++) {
    const a = chance.fraction() * Math.PI * 2, d = 7.4 + chance.fraction() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d;
    // Low bushes in front, so that nothing hides the board.
    const tall = z > 2 ? 0.8 + chance.fraction() * 0.6 : 2.4 + chance.fraction() * 2.6, color = chance.pick([0x3a2a55, 0x32244b, 0x443063]);
    if (tall < 2) wood.push(part(BALL, color, [x, -1, z], [tall * 0.9, tall * 0.7, tall * 0.9]));
    else for (let k = 0; k < 3; k++) wood.push(part(SPIKE, color, [x, -1 + tall * (0.3 + k * 0.24), z], [tall * (0.32 - k * 0.075), tall * 0.5, tall * (0.32 - k * 0.075)]));
  }
  g.add(merged(land), merged(wood));
  return g;
}

const unitModel = (side, type, n) => (side === HOUSE ? hamletHouse(n) : side === WITCH ? hatWitch(type) : creatureModel(type));
