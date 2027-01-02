// Which models of the shared library Murmuration uses. They live in shared/assets/: change or add them there.
// The roosts, by the name that PLAYERS in tune.js gives: how to make one and how much larger to draw it.
const ROOSTS = {
  barn: [Assets.maker('roll-barn'), 21],
  castle: [Assets.maker('roll-castle'), 26],
  tower: [Assets.maker('dusk-water-tower'), 11],
  windmill: [Assets.maker('roll-windmill'), 17],
  bandstand: [Assets.maker('dusk-bandstand'), 11],
  oak: [Assets.maker('roll-oak'), 18],
  stones: [Assets.maker('dusk-stones'), 12],
  lighthouse: [Assets.maker('roll-lighthouse'), 27],
  pylon: [Assets.maker('dusk-pylon'), 12],
  wood: [Assets.maker('roll-wood'), 24],
  cottage: [Assets.maker('roll-cottage'), 18],
  reeds: [Assets.maker('dusk-reeds'), 13],
  boat: [Assets.maker('dusk-barge'), 12],
  town: [Assets.maker('roll-town'), 32],
  church: [Assets.maker('roll-church'), 16],
  greenhouse: [Assets.maker('dusk-greenhouse'), 14],
};
const starlingShape = () => Assets.shape('dusk-starling-far');
const makeFalcon = () => Assets.object('dusk-falcon');
const makeGuest = id => Assets.object(({ gull: 'dusk-gull', goose: 'dusk-goose', owl: 'dusk-owl', parakeet: 'dusk-parakeet', swan: 'dusk-swan', flamingo: 'dusk-flamingo', toucan: 'dusk-toucan', pelican: 'dusk-pelican', hen: 'dusk-hen', penguin: 'dusk-penguin' })[id]);
// Trees of the season, three kinds each.
const treeShapes = season => [0, 1, 2].map(i => season === 3 ? Assets.shape('ember-tree-snow', i) : season === 2 ? Assets.shape('ember-tree-autumn', i) : Assets.shape('ember-tree-green', i));
const reedShape = () => Assets.shape('dusk-reeds');
const sheepShape = () => Assets.shape('roll-sheep');
const houseShape = () => Assets.shape('roll-cottage');
