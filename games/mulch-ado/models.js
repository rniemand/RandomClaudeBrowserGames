// Which models of the shared library Mulch Ado uses. They live in shared/assets/: change or add them there.
const { KNOB, TINY } = Assets.kit('mulch-ado');
const VEG_SHAPES = Assets.table('undead-', ['spud', 'carrot', 'onion', 'chilli', 'pumpkin', 'garlic', 'gold']);
const BOSS_SHAPES = Assets.table('veg-boss-', ['king', 'marrow', 'queen', 'don', 'jack']);
const CREW_SHAPES = Assets.table('neighbour-', ['pea', 'hose', 'fork', 'mortar', 'bees']);
const rollerShape = Assets.maker('shredder-roller');
const shredderShape = () => Assets.make('shredder', HALF);
const gateShape = Assets.maker('allotment-gate');
const malletShape = Assets.maker('veg-mallet');
const broomShape = Assets.maker('veg-broom');
const forkShape = Assets.maker('thrown-fork');
const PROPS = Assets.table('allotment-', ['shed', 'glass', 'crow', 'tree', 'patch', 'barrow', 'lamp', 'hedge', 'sign']);
