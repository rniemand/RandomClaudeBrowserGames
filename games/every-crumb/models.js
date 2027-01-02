// Which models of the shared library Every Crumb uses. They live in shared/assets/: change or add them there.
const { part, B, C, S, each } = Assets.kit('every-crumb');
const model = (id, ...args) => Assets.make('crumb-' + Assets.slug(id), ...args);
const antModel = Assets.maker('crumb-ant');

// Every Crumb: every food, guard and visitor, built from simple shapes.
// A model stands on y = 0, is about one unit across and faces +x.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
