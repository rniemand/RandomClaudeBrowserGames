// Which models of the shared library Undertow uses. They live in shared/assets/: change or add them there.
const { LUMP, chain } = Assets.kit('undertow');
const buildBoat = Assets.maker('submarine');
const buildMonster = (id, ...args) => Assets.make('deep-' + Assets.slug(id), ...args);
