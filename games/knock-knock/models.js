// Which models of the shared library Knock Knock uses. They live in shared/assets/: change or add them there.
const { css, FINE, BROAD, STREAKS, picture, weather, block, ROOM_L, group, ROOM_LOOKS } = Assets.kit('knock-knock');
const roomModel = n => Assets.make('house-room', n, WALL_W, WALL_H);
const gardenModel = Assets.maker('lawn-party');
const gloveModel = Assets.maker('boxing-glove');
const toolModel = Assets.maker('wall-tool');
const ballModel = Assets.maker('bowling-ball');
const vacuumModel = Assets.maker('robot-vacuum');
const peckerModel = Assets.maker('woodpecker');
const findModel = Assets.maker('house-find');
const upModel = Assets.maker('house-shop');
