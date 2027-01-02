// Which models of the shared library Bee Line uses. They live in shared/assets/: change or add them there.
const { TINY, INK, HONEY } = Assets.kit('bee-line');
const beeShape = Assets.maker('bee');
const crownShape = Assets.maker('bee-crown');
const wingShape = Assets.maker('bee-wings');
const antShape = Assets.maker('garden-ant');
const beetleShape = Assets.maker('garden-beetle');
const waspShape = Assets.maker('garden-wasp');
const snailShape = Assets.maker('garden-snail');
const blossomShape = Assets.maker('giant-blossom');
const hoopShape = Assets.maker('flower-hoop');
const bushShape = Assets.maker('giant-bush');
const budShape = Assets.maker('giant-bud');
const PROPS = [
  ['giant-daisy', 'giant-daisies', 'giant-violet', 'giant-tulip', 'garden-stones'],
  ['giant-lettuce', 'giant-carrot', 'giant-tomato-pot', 'giant-pumpkin'],
  ['giant-toadstool', 'giant-wild-daisies', 'giant-gnome', 'giant-grass'],
].map(ids => ids.map(id => Assets.maker(id)));
const makeBoss = Assets.maker('garden-boss');
