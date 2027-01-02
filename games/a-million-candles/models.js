// Which models of the shared library A Million Candles uses. They live in shared/assets/: change or add them there.
const { HOOP, group } = Assets.kit('a-million-candles');
// `step` is how far it is in its walk. They start apart, so that they do not all bob together.
const characterModel = who => ({ ...Assets.make('party-' + GUESTS[who].id), step: who });
const grampsModel = Assets.maker('gramps-dragon');
const toolModel = Assets.maker('candle-puller');
const wagonModel = Assets.maker('candle-wagon');
const cartModel = Assets.maker('cake-cart');
const jellyModel = Assets.maker('jelly-friend');
const pieModel = Assets.maker('custard-pie');
const rocketModel = Assets.maker('party-rocket');
const digitModel = Assets.maker('number-candle');
const presentModel = Assets.maker('party-present');
const balloonModel = Assets.maker('party-balloon');
const candleModel = Assets.maker('party-candle');
const shopModel = Assets.table('party-shop-', ['wagon', 'skates', 'wax', 'pie', 'jelly', 'beans', 'pepper', 'post']);
