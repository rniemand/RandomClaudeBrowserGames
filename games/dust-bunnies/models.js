// Which models of the shared library Dust Bunnies uses. They live in shared/assets/: change or add them there.
const { RING, group } = Assets.kit('dust-bunnies');
const hatModel = (id, ...args) => Assets.make('moon-hat-' + Assets.slug(id), ...args);
const bunnyModel = Assets.maker('moon-bunny');
const sackModel = Assets.maker('dust-sack');
const toolModel = level => Assets.make('moon-sweeper', level, TOOLS[level].wide);
const kitModel = Assets.maker('moon-bunny-kit');
const ballModel = Assets.maker('dust-ball');
const rocketModel = Assets.maker('moon-bin-rocket');
const binModel = Assets.maker('star-bin');
const chestModel = Assets.maker('moon-chest');
const starModel = Assets.maker('gold-star');
const shopModel = Assets.table('moon-shop-', ['boots', 'bag', 'kits', 'treats', 'stars']);
