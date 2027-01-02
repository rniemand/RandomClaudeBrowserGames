// Which models of the shared library Running Late uses. They live in shared/assets/: change or add them there.
const { CELL, merge, WIDE } = Assets.kit('running-late');
const roomShape = id => Assets.make('room-' + id, ROOMS[id]?.roof);
const plantShape = id => Assets.make('plant-' + PLANT[id].look, PLANT[id].color);
const personShape = Assets.maker('passenger');
const engineShape = Assets.maker('evening-engine');
const ploughShape = Assets.maker('evening-plough');
const carShape = () => Assets.make('evening-car', COLS);
const wheelShape = Assets.maker('evening-wheel');
const goodsShape = Assets.maker('railside-goods');
const platformShape = Assets.maker('railside-platform');
const platformGlow = Assets.maker('railside-platform-glow');
const landShape = Assets.maker('railside-land');
const farShape = Assets.maker('railside-horizon');

// Shapes for Running Late, built from simple parts. Each model is one or two merged geometries, so a room is one or two draws.
// The train runs towards +x and is open towards +z. A room stands on y = 0, centred, and is CELL wide.
// `solid` is lit like everything else; `glow` shines by itself.

const CAR = COLS * CELL.w + 1; // From one car to the next.

const DECK_Y = 1.1; // The floor of the first rooms.

// ---- beside the line ----
const TINT = { scrap: 0xe08a4a, parts: 0x6fb0ff, fuel: 0xffc93f, ice: 0x9fe8ff, food: 0x9be06a, rock: 0xff5a4a };
