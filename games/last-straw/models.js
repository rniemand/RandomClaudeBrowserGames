// Which models of the shared library The Last Straw uses. They live in shared/assets/: change or add them there.
const { GRAIN, pixels, FINE, BROAD, STREAKS, plain, metal, timber, planks, group, RING, ROUND, TUBE, SOFT, PI, bake, from3, to3,
  UP, rod } = Assets.kit('last-straw');
const ANIMALS = Assets.table('farm-', ['goose', 'rooster', 'hen', 'duck', 'pig', 'sheep', 'goat', 'donkey', 'cow', 'elephant',
  'mole', 'hedgehog', 'hamster', 'cat', 'mouse', 'tree', 'hens']);
const egg = Assets.maker('golden-egg');
const findModel = (id, ...args) => Assets.make('hay-find-' + Assets.slug(id), ...args);
const needleModel = (i, ...args) => Assets.make(`needle-${['plain', 'pin', 'baton', 'compass', 'pine', 'quill', 'gauge', 'obelisk'][i]}`, ...args);
const toolModel = (i, ...args) => Assets.make(`hay-${['hands', 'rake', 'pitchfork', 'blower', 'vacuum', 'jet', 'tornado', 'beam'][i]}`, ...args);
const PICTURES = Assets.table('hay-shop-', ['grease', 'wide', 'boots', 'pepper', 'nose', 'baler', 'egg', 'straw']);
const lastStraw = Assets.maker('last-straw');
const balerModel = Assets.maker('hay-baler');
const barnHouse = Assets.maker('farm-barn');
const silo = Assets.maker('farm-silo');
const windmill = Assets.maker('farm-windmill');
const tractor = Assets.maker('farm-tractor');
const rocket = Assets.maker('farm-rocket');
const gramophone = Assets.maker('gramophone');
const boat = Assets.maker('farm-boat');
const fence = Assets.maker('farm-fence');
const forest = Assets.maker('farm-forest');

// Animals, needles, things to find, tools, and the farm. Animals face +z and stand on the floor. Tools point to -z, held at the origin.

// ---- the farm ----
const BALE = new RoundedBoxGeometry(1.35, 0.75, 0.75, 2, 0.06);
const balePaint = once(() => standard({ map: strawMap(), bumpMap: strawMap(), bumpScale: 2, roughness: 0.85 }));
