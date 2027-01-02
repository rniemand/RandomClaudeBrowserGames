// The garden of Undergrowth: one connected map, made by hand out of rectangles. Needs no page.
// A tile is one beetle wide. x counts to the right, y counts UP, and both ends of a rectangle are included.
const W = 220, H = 104;
// What a tile is made of:
//   . air   # earth   W wood   S stalk       these can be climbed
//   w wet bark   s wet stalk   B wet brick   G glass   P glazed pot       too slippery to climb
//   : soft soil, a wall until you can dig    M springy toadstool
//   = a leaf: jump up through it, pull down to drop   _ the same, but without dropping
//   ~ water   ^ thorns   both only bring you back to where you last stood
const SOLID = new Set('#WSwsBGPM'), ROUGH = new Set('#WSM');

const tiles = new Uint8Array(W * H).fill(46);        // character codes
const backs = new Uint8Array(W * H);                 // what is behind: 0 sky, 1 earth, 2 the hollow stump, 3 the greenhouse
const fill = (c, x0, y0, x1 = x0, y1 = y0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * W + x] = c.charCodeAt(0); };
const room = (back, x0, y0, x1, y1) => { fill('.', x0, y0, x1, y1); for (let y = y0; y <= y1; y++) backs.fill(back, y * W + x0, y * W + x1 + 1); };
const tileAt = (x, y) => (x < 0 || x >= W ? 'B' : y < 0 ? '#' : y >= H ? '.' : String.fromCharCode(tiles[Math.floor(y) * W + Math.floor(x)]));

// Leaves and their kind, warm air, and dew, for drawing and for the rules.
const LEAVES = [], DRAFTS = [], DEW = [];
const leaf = (look, x0, x1, y, c = '=') => { fill(c, x0, y, x1, y); LEAVES.push({ look, x0, x1, y }); };
const draft = (x0, y0, x1, y1) => DRAFTS.push({ x0, y0, x1: x1 + 1, y1: y1 + 1 });
// `n` drops in a line, each at the middle of a tile.
const dew = (x0, y0, x1, y1, n) => {
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 0, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k);
    DEW.push({ id: x * 1000 + y, x: x + 0.5, y: y + 0.45 });
  }
};

// ---- the ground and the walls round the garden ----
fill('#', 0, 0, W - 1, 49);
fill('B', 0, 0, 2, H - 1);
fill('B', 217, 0, 219, H - 1);

// ---- 1. The Flower Bed ----
fill('#', 45, 50, 50, 51);
fill('#', 57, 50, 59, 50);
fill('#', 69, 50, 72, 51);
fill('#', 77, 50, 80, 50);
fill('M', 84, 50);
leaf('leaf', 47, 50, 55); leaf('leaf', 52, 55, 57); leaf('leaf', 57, 60, 59); leaf('leaf', 62, 65, 61);
leaf('leaf', 68, 70, 62); leaf('leaf', 73, 75, 60);
leaf('leaf', 86, 88, 57); leaf('leaf', 81, 83, 59); leaf('leaf', 76, 78, 61);
fill('S', 42, 54, 42, 64); leaf('leaf', 41, 45, 65);                // a vine from the stump
room(1, 46, 46, 49, 47); fill(':', 47, 48, 48, 51);                // a pocket in the hill
dew(70, 53, 72, 53, 2); dew(74, 54, 76, 54, 2); dew(52, 50, 55, 50, 3); dew(53, 58, 54, 58, 2); dew(58, 60, 59, 60, 2); dew(68, 63, 70, 63, 3);
dew(73, 61, 75, 61, 2); dew(84, 53, 84, 57, 3); dew(81, 60, 83, 60, 2); dew(41, 56, 41, 62, 3); dew(92, 51, 102, 51, 5); dew(40, 51, 40, 55, 3); dew(57, 52, 59, 52, 3); dew(48, 56, 49, 56, 2);

// ---- the glazed pot, and the sunflower in it ----
fill('#', 93, 50, 96, 50);
fill('P', 90, 54, 104, 62);
fill('.', 92, 61, 102, 62);
fill(':', 92, 56, 102, 60);
fill(':', 94, 54, 95, 55);
fill('S', 97, 58, 98, 91);                                           // dig under it to get to the other side
fill('s', 97, 67, 98, 74);
fill('s', 97, 82, 98, 89);
leaf('leaf', 99, 103, 67); leaf('leaf', 99, 102, 76); leaf('leaf', 99, 102, 81); leaf('leaf', 114, 116, 86);
leaf('leaf', 92, 96, 67); leaf('leaf', 92, 95, 79);
leaf('head', 93, 102, 92);
draft(106, 65, 108, 78); draft(109, 78, 111, 97); draft(87, 69, 89, 81);
dew(99, 62, 99, 65, 3); dew(107, 68, 107, 77, 4); dew(100, 78, 101, 78, 2); dew(110, 82, 110, 95, 5); dew(88, 71, 88, 79, 4); dew(93, 68, 95, 68, 2); dew(94, 94, 101, 94, 4);

// ---- 2. The Roots ----
room(1, 74, 40, 76, 47); fill('.', 74, 48, 76, 49);
room(1, 64, 36, 86, 40); fill('#', 82, 36, 86, 38);
fill('#', 77, 36, 78, 37);                                           // a stone to reach the walls of the shaft from
room(1, 44, 26, 63, 38);
fill('#', 44, 26, 46, 32); fill('M', 48, 26); fill('~', 49, 24, 52, 25);
leaf('root', 60, 63, 29); leaf('root', 55, 58, 32); leaf('root', 60, 62, 34);
room(1, 54, 23, 56, 25);
room(1, 50, 16, 86, 22);
fill('^', 60, 16, 62, 16); fill('^', 67, 16, 73, 16); leaf('root', 69, 71, 18);
room(1, 87, 16, 88, 40); leaf('root', 87, 88, 38, '_');
room(1, 83, 27, 86, 30);
fill(':', 39, 33, 43, 34); room(1, 33, 32, 38, 36);
dew(75, 38, 75, 46, 4); dew(66, 37, 69, 37, 3); dew(56, 33, 57, 33, 2); dew(50, 28, 51, 28, 2); dew(55, 18, 55, 24, 3); dew(61, 19, 61, 19, 1); dew(69, 19, 71, 19, 3);
dew(87, 20, 87, 36, 6); dew(34, 33, 36, 33, 3);

// ---- 3. The Old Stump ----
fill('W', 3, 50, 38, 74);
fill('w', 35, 61, 38, 74);
room(2, 8, 53, 32, 70);
room(2, 33, 57, 38, 60);
fill('~', 12, 51, 28, 52);
fill('W', 29, 53, 32, 56);
fill('w', 33, 61, 34, 70); fill('w', 6, 64, 7, 70);
leaf('shelf', 23, 26, 58); leaf('shelf', 17, 20, 60); leaf('shelf', 10, 13, 61); leaf('shelf', 10, 14, 65); leaf('shelf', 17, 19, 67);
fill('W', 22, 62, 23, 70);
room(2, 25, 71, 28, 74); leaf('shelf', 25, 28, 68); leaf('shelf', 30, 32, 66);
leaf('shelf', 39, 42, 69);
fill(':', 9, 47, 10, 52); room(1, 8, 42, 17, 46); fill('#', 8, 42, 11, 43);
dew(34, 58, 37, 58, 3); dew(24, 59, 25, 59, 2); dew(18, 61, 19, 61, 2); dew(8, 56, 8, 62, 3); dew(21, 63, 21, 69, 3); dew(24, 63, 24, 67, 2); dew(26, 72, 26, 75, 2);
dew(30, 76, 36, 76, 4); dew(5, 76, 11, 76, 3); dew(46, 73, 58, 69, 5); dew(13, 43, 14, 43, 2);

// ---- 4. The Pond ----
fill('~', 110, 44, 150, 48); fill('.', 110, 49, 150, 49);
leaf('pad', 113, 115, 49); leaf('pad', 119, 121, 49);
fill('S', 126, 45, 126, 60); leaf('leaf', 124, 128, 61);
leaf('leaf', 131, 133, 53); leaf('pad', 142, 143, 49);
fill('S', 146, 45, 146, 64); leaf('leaf', 144, 148, 65);
dew(117, 51, 117, 51, 1); dew(114, 50, 114, 50, 1); dew(125, 62, 127, 62, 2); dew(123, 51, 123, 51, 1); dew(125, 53, 125, 59, 3); dew(131, 54, 133, 54, 2); dew(135, 63, 143, 61, 4); dew(147, 56, 147, 62, 3); dew(142, 50, 142, 50, 1);

// ---- 5. The Greenhouse ----
fill('G', 151, 50, 216, 80);
room(3, 153, 50, 216, 78);
fill('.', 151, 60, 152, 64);
fill('W', 153, 59, 158, 59);
draft(161, 50, 163, 71);
fill('W', 167, 68, 173, 68);
fill('W', 176, 60, 182, 60);
leaf('basket', 177, 180, 72);
draft(184, 50, 185, 74);
fill('P', 187, 50, 191, 57); room(3, 188, 51, 190, 53); fill(':', 188, 54, 190, 57);
draft(193, 50, 195, 72);
fill('P', 200, 50, 203, 66);
draft(205, 50, 207, 77);
leaf('basket', 211, 214, 75);
fill('^', 166, 50, 169, 50); fill('^', 175, 50, 180, 50);
dew(162, 54, 162, 69, 5); dew(168, 69, 171, 69, 3); dew(178, 61, 181, 61, 3); dew(184, 58, 184, 72, 4); dew(197, 70, 199, 69, 2); dew(201, 67, 202, 67, 2); dew(206, 54, 206, 74, 5); dew(155, 50, 159, 50, 3); dew(194, 54, 194, 68, 4);

// ---- 6. The Mole's Halls ----
fill(':', 209, 38, 210, 49);
room(1, 196, 30, 214, 37);
fill(':', 190, 30, 195, 32);
room(1, 170, 24, 189, 36);
fill('#', 187, 24, 189, 29); fill('~', 175, 22, 186, 23); fill('#', 170, 24, 172, 31);
draft(180, 24, 182, 35);
fill(':', 160, 25, 174, 26); fill('.', 173, 25, 174, 26);
room(1, 130, 18, 159, 30);
fill('#', 157, 18, 159, 24); fill('M', 150, 18); leaf('root', 144, 147, 24); leaf('root', 137, 140, 26); fill('^', 133, 18, 138, 18); leaf('root', 135, 136, 20);
room(1, 146, 38, 159, 41); fill(':', 158, 31, 159, 38);
fill(':', 120, 18, 129, 20);
room(1, 95, 10, 119, 22);
fill('#', 95, 10, 97, 17); fill('#', 116, 10, 119, 17); fill('~', 100, 8, 112, 9);
draft(105, 10, 107, 21);
fill(':', 80, 10, 98, 12); fill('.', 98, 10, 98, 12);
room(1, 56, 8, 79, 12); fill('#', 77, 8, 79, 9);
fill(':', 56, 13, 57, 15);
dew(209, 40, 209, 48, 4); dew(191, 31, 194, 31, 2); dew(181, 27, 181, 34, 4); dew(163, 25, 170, 25, 4); dew(150, 21, 150, 25, 3); dew(145, 25, 146, 25, 2); dew(135, 21, 136, 21, 2);
dew(122, 19, 127, 19, 3); dew(106, 13, 106, 20, 4); dew(83, 11, 93, 11, 5); dew(60, 8, 70, 8, 4); dew(148, 38, 153, 38, 3); dew(158, 33, 158, 37, 2);

// ---- what there is to find and to meet ---- Ids are kept in saves: never rename one.
const AREAS = {
  bed: { name: 'The Flower Bed', box: [39, 45, 105, 104], color: 0x7fbf4d },
  stump: { name: 'The Old Stump', box: [3, 42, 43, 104], color: 0xb07a45 },
  roots: { name: 'The Roots', box: [33, 16, 90, 48], color: 0x9a7bd0 },
  pond: { name: 'The Pond', box: [105, 42, 151, 104], color: 0x4fb3c8 },
  glass: { name: 'The Greenhouse', box: [151, 50, 217, 104], color: 0xf08a5c },
  halls: { name: "The Mole's Halls", box: [56, 0, 217, 50], color: 0xd0a04a },
  flower: { name: 'The Sunflower', box: [84, 61, 118, 104], color: 0xffd23a },
};
// Where a spot belongs. The sunflower stands in the flower bed, and the roots above the halls, so the order counts.
const areaAt = (x, y) => ['flower', 'stump', 'bed', 'pond', 'glass', 'roots', 'halls'].find(id => { const [x0, y0, x1, y1] = AREAS[id].box; return x >= x0 && x < x1 && y >= y0 && y < y1; }) ?? 'halls';

// The little ladybirds the storm blew away.
const LOST = Object.entries({
  b1: [54, 50], b2: [63, 62], b3: [77, 62], b4: [47, 46], b5: [44, 66],
  r1: [85, 39], r2: [45, 33], r3: [51, 16], r4: [83, 27], r5: [34, 32],
  s1: [11, 53], s2: [31, 67], s3: [16, 42], s4: [41, 70],
  p1: [120, 50], p2: [126, 62], p3: [132, 54], p4: [143, 50],
  g1: [172, 69], g2: [179, 73], g3: [172, 50], g4: [213, 76], g5: [189, 51],
  h1: [171, 32], h2: [138, 27], h3: [147, 38], h4: [96, 18],
  f1: [115, 87], f2: [94, 67 + 1], f3: [93, 80],
}).map(([id, [x, y]]) => ({ id, x: x + 0.5, y, area: areaAt(x, y) }));
// Lamps are where a game goes on, and any lamp leads to any other.
const LAMPS = Object.entries({
  home: [62, 50, 'Home'], under: [70, 36, 'Under the roots'], den: [79, 16, "Netty's den"], bark: [31, 57, 'The door in the stump'], top: [22, 75, 'On top of the stump'], shore: [107, 50, 'The shore'],
  pane: [155, 60, 'The broken pane'], corner: [214, 50, 'The warm corner'], deep: [205, 30, 'Deep down'], hall: [154, 18, 'The great hall'], cosy: [73, 8, 'The cosy end'], pot: [93, 61, 'In the flower pot'],
}).map(([id, [x, y, name]]) => ({ id, x: x + 0.5, y, name }));
// Who lives here. What they say is in text.js.
const FOLK = Object.entries({
  mother: [66, 50], snail: [71, 52], ant: [87, 50], gnome: [55, 50], spider: [84, 16], moth: [17, 75], toad: [109, 50], bee: [157, 60], mole: [212, 50], worm: [200, 30],
}).map(([id, [x, y]]) => ({ id, x: x + 0.5, y }));
// Who gives which skill.
const GIFTS = { spider: 'climb', moth: 'glide', mole: 'dig' };
// Things people miss, and who misses them.
const THINGS = Object.entries({ cap: [65, 16, 'snail'], lens: [181, 61, 'toad'], scarf: [88, 58, 'worm'] }).map(([id, [x, y, who]]) => ({ id, x: x + 0.5, y, who }));
const START = LAMPS[0], SUMMIT = { x: 98, y: 93 };
