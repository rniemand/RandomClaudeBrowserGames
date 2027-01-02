// Which models of the shared library Deadweight uses. They live in shared/assets/: change or add them there.
const { PAINT, block, prism, RING } = Assets.kit('deadweight');
const cargoModel = (id, ...args) => Assets.make('cargo-' + Assets.slug(id), ...args);
const buildShip = ship => Assets.make('cargo-ship', ship, KEEL);
const buildDriver = Assets.maker('crane-driver');

// Deadweight: cargo, ships, the crane and its driver, built from simple shapes. Uses shared/scene.js.
// What is drawn must have the same outline, seen from the front, as the shapes in sim.js.

// Built about the point the body turns about.
function buildCargo(kind, body) {
  const g = new THREE.Group(), inside = cargoModel(kind.id, kind.shapes);
  inside.position.set(-body.middle.x, -body.middle.y, 0);
  g.add(inside);
  return g;
}

// ---------------------------------------------------------------- ships

// ---------------------------------------------------------------- the crane, and the crane who drives it
