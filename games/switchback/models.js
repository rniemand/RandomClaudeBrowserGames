// Which models of the shared library Switchback uses. They live in shared/assets/: change or add them there.
// scene.js has names like these, for shapes of another size. So the game's own are called something else.
const { BOX: CUBE, ROD: POLE, CONE, BALL: BEAD, paint: matt, put: place } = Assets.kit('switchback');
const buildCart = Assets.maker('soapbox-cart');
const buildHouse = Assets.maker('hill-house');
const buildBanner = Assets.maker('finish-banner');

// Switchback: the cart, its driver and everything beside the road, built from simple shapes.
// Models face -z, which is down the mountain, and stand on y = 0. One unit is a metre.

const LUMP = new THREE.IcosahedronGeometry(0.5, 0);
