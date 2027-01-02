// Which models of the shared library On a Roll uses. They live in shared/assets/: change or add them there.
const { LOW, join } = Assets.kit('on-a-roll');
const THINGS = Assets.table('roll-', ['daisy', 'mushroom', 'gnome', 'oak', 'sheep', 'bale', 'cottage', 'church', 'wood', 'barn',
  'windmill', 'town', 'castle', 'mountain', 'city', 'lighthouse', 'cloud', 'volcano', 'iceberg', 'whale']);
const MACHINES = ['roll-machine-hands', 'roll-machine-rolling-pin', 'roll-machine-turf-roller', 'roll-machine-steamroller', 'roll-machine-land-crawler', 'roll-machine-rolling-factory', 'roll-machine-sky-tug', 'roll-machine-giant-hands'].map(id => Assets.maker(id));
const rocketShape = Assets.maker('carpet-rocket');
const moleShape = Assets.maker('helmet-mole');
const hareShape = Assets.maker('white-hare');
const rug = Assets.maker('roll-of-carpet');
const FOUND = Assets.table('roll-find-', ['sock', 'key', 'spoon', 'ball', 'letter', 'tooth', 'button', 'jigsaw', 'crown',
  'teapot', 'remote', 'boot', 'plug', 'coin', 'label', 'slipper']);
const CARDS = Assets.table('roll-card-', ['wide', 'long', 'fast', 'cart', 'moles', 'hares', 'fringe', 'boots', 'sun']);

// Everything that stands on the ground, from simple shapes joined into one mesh each. They stand on y = 0 and face +z.

const SKIN = new THREE.MeshLambertMaterial({ vertexColors: true });
