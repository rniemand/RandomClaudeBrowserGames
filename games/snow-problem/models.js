// Which models of the shared library Snow Problem uses. They live in shared/assets/: change or add them there.
const { GRAIN, pixels, FINE, BROAD, grey, paintMap, lamp, drift, group, bake, COATS, VIEWS, pineShape } = Assets.kit('snow-problem');
const toolModel = (n, coat) => Assets.make('snow-machine', n, coat, MACHINES[n]);
const thingModel = (id, ...args) => Assets.make('snow-' + Assets.slug(id), ...args);
const buildingModel = (id, ...args) => Assets.make('snow-town-' + Assets.slug(id), ...args);
const gantryModel = Assets.maker('snow-gantry');
const findModel = (id, ...args) => Assets.make('snow-find-' + Assets.slug(id), ...args);
const flakeModel = Assets.maker('golden-snowflake');
const PICTURES = Assets.table('snow-shop-', ['boots', 'blade', 'scoop', 'arm', 'salt', 'tips', 'cocoa', 'friends', 'auto', 'flake']);
