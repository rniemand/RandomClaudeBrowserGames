// The shapes of Fare Fight, all built from simple solids. Whatever moves faces +z and stands on y = 0,
// except weapons and items, which have their middle at 0.

const LOW = new THREE.SphereGeometry(1, 10, 7), HOOP = new THREE.TorusGeometry(1, 0.22, 6, 18), THIN = new THREE.TorusGeometry(1, 0.07, 5, 20), OCT = new THREE.CylinderGeometry(1, 1, 1, 8), CRUMB = new THREE.IcosahedronGeometry(1, 0);
const cube = (color, at, size, turn) => part(BOX, color, at, size, turn), ball = (color, at, size, turn) => part(LOW, color, at, size, turn);
const rod = (color, at, size, turn) => part(ROD, color, at, size, turn), spike = (color, at, size, turn) => part(SPIKE, color, at, size, turn);
const hoop = (color, at, size, turn) => part(HOOP, color, at, size, turn), ring = (color, at, size, turn) => part(THIN, color, at, size, turn);
const merge = parts => THREE.mergeGeometries(parts.flat(9));
const LIE = [Math.PI / 2, 0, 0], ALONG = [0, 0, Math.PI / 2], INK = 0x262230, WHITE = 0xffffff, STEEL = 0xaab4bd, GOLD = 0xe9ac2c, WOOD = 0xa8703c, RED = 0xd8392f, BLUE = 0x2f78c4, GREEN = 0x4c9a45, CREAM = 0xf5e9cc, YELLOW = 0xffc51f, PINK = 0xf07aa8, LEATHER = 0x8a5230;
// A pair of eyes that look a little cross.
const eyes = (x, y, z, r, lid = INK) => [-1, 1].map(s => [ball(WHITE, [s * x, y, z], [r, r * 1.1, r * 0.7]), ball(INK, [s * x * 0.86, y - r * 0.1, z + r * 0.52], [r * 0.48, r * 0.55, r * 0.35]), cube(lid, [s * x, y + r * 0.95, z + r * 0.3], [r * 2, r * 0.45, r * 0.7], [0, 0, s * 0.35])]);

const WEAPON_SHAPES = {
  planes: () => [spike(0xfdfdf8, [0, 0.03, 0], [0.24, 0.72, 0.025], LIE), spike(0xd5dde6, [0, -0.04, -0.02], [0.03, 0.7, 0.1], LIE), cube(0x8fb4dc, [0.08, 0.05, -0.12], [0.02, 0.01, 0.34], [0, -0.3, 0])],
  bands: () => [ring(0xd9483b, [0, 0, 0], [0.26, 0.2, 0.5], [1.4, 0, 0]), ring(0x3f8fd0, [0.05, 0.05, 0.02], [0.22, 0.24, 0.5], [1.1, 0.5, 0]), ring(0xf0b429, [-0.04, 0.04, 0], [0.2, 0.25, 0.5], [1.8, -0.5, 0.4])],
  crayons: () => [[RED, -0.13, 0], [BLUE, 0.02, 0.06], [YELLOW, 0.16, -0.04]].map(([c, x, z]) => [rod(c, [x, 0, z], [0.07, 0.5, 0.07], LIE), spike(c, [x, 0, z + 0.32], [0.055, 0.15, 0.055], LIE), rod(CREAM, [x, 0, z - 0.04], [0.074, 0.26, 0.074], LIE)]),
  glue: () => [rod(0xf4f4ee, [0, -0.04, 0], [0.2, 0.42, 0.2]), rod(BLUE, [0, -0.05, 0], [0.206, 0.2, 0.206]), rod(RED, [0, 0.21, 0], [0.13, 0.1, 0.13]), spike(RED, [0, 0.34, 0], [0.09, 0.2, 0.09])],
  apple: () => [ball(0xd43a2c, [0, 0, 0], [0.27, 0.25, 0.27]), ball(0xe9664b, [-0.09, 0.09, 0.1], [0.13, 0.11, 0.13]), rod(0x5c3d22, [0, 0.27, 0], [0.018, 0.14, 0.018], [0, 0, 0.3]), ball(GREEN, [0.1, 0.29, 0], [0.11, 0.025, 0.055], [0, 0, 0.4])],
  peas: () => [rod(0x5fae4b, [0, 0, 0], [0.075, 0.74, 0.075], LIE), rod(0x3c7d33, [0, 0, 0.35], [0.1, 0.07, 0.1], LIE), rod(0x3c7d33, [0, 0, -0.33], [0.095, 0.06, 0.095], LIE), ball(0x9ad95c, [0.02, 0.02, 0.47], [0.09])],
  custard: () => [rod(0x9fc4e4, [0, -0.1, 0], [0.24, 0.2, 0.24]), rod(WHITE, [0, 0.01, 0], [0.27, 0.05, 0.27]), ball(0xffd54a, [0, 0.03, 0], [0.24, 0.14, 0.24]), ball(0xffe48a, [0.05, 0.12, 0.05], [0.09, 0.06, 0.09]), ball(RED, [-0.02, 0.19, 0], [0.055])],
  banana: () => [[0, 0], [2.1, 0], [4.2, 0]].map(([a]) => [ball(0xffd83a, [Math.sin(a) * 0.17, -0.05, Math.cos(a) * 0.17], [0.09, 0.05, 0.24], [0.5, a, 0]), ball(0xfff3c0, [Math.sin(a) * 0.16, -0.015, Math.cos(a) * 0.16], [0.06, 0.04, 0.2], [0.5, a, 0])]).concat([[rod(0xffd83a, [0, 0.13, 0], [0.065, 0.24, 0.065]), rod(0x5c4322, [0, 0.27, 0], [0.04, 0.06, 0.04])]]),
  dodgeball: () => [part(BALL, 0xdf4632, [0, 0, 0], [0.32]), ring(0xffd9c2, [0, 0, 0], [0.315, 0.315, 0.5]), ring(0xffd9c2, [0, 0, 0], [0.315, 0.315, 0.5], [0, Math.PI / 2, 0])],
  disc: () => [rod(0x22b7c9, [0, 0, 0], [0.36, 0.06, 0.36]), ring(0x0f8497, [0, -0.02, 0], [0.35, 0.35, 0.6], LIE), rod(YELLOW, [0, 0.035, 0], [0.18, 0.02, 0.18]), rod(0x22b7c9, [0, 0.045, 0], [0.11, 0.02, 0.11])],
  rope: () => [ring(0xf2e3c4, [0, 0.03, 0], [0.3, 0.26, 0.6]), ring(0xe06a4a, [0, 0, 0], [0.25, 0.22, 0.6], [0.5, 0, 0]), [-1, 1].map(s => [rod(RED, [s * 0.16, -0.27, 0], [0.05, 0.24, 0.05], [0, 0, s * 0.35]), rod(WOOD, [s * 0.13, -0.17, 0], [0.056, 0.05, 0.056], [0, 0, s * 0.35])])],
  yoyo: () => [[-1, 1].map(s => [part(BALL, 0xe23d6d, [s * 0.09, 0, 0], [0.08, 0.27, 0.27]), rod(YELLOW, [s * 0.16, 0, 0], [0.12, 0.03, 0.12], ALONG)]), rod(WHITE, [0, 0, 0], [0.1, 0.1, 0.1], ALONG), ring(WHITE, [0, 0.36, 0], [0.09, 0.11, 0.4], [0, 0.6, 0])],
  sign: () => [rod(WOOD, [0, -0.3, 0], [0.035, 0.62, 0.035]), part(OCT, WHITE, [0, 0.2, 0], [0.33, 0.05, 0.33], [Math.PI / 2, 0.393, 0]), part(OCT, RED, [0, 0.2, 0], [0.29, 0.07, 0.29], [Math.PI / 2, 0.393, 0]), cube(WHITE, [0, 0.2, 0], [0.38, 0.09, 0.08])],
  cones: () => [cube(0xe8641a, [0, -0.3, 0], [0.54, 0.07, 0.54]), spike(0xff7a1f, [0, 0.03, 0], [0.2, 0.62, 0.2]), part(new THREE.CylinderGeometry(0.62, 0.88, 1, 14), WHITE, [0, -0.04, 0], [0.16, 0.13, 0.16])],
  horn: () => [rod(RED, [0, -0.13, -0.1], [0.12, 0.36, 0.12]), rod(WHITE, [0, -0.13, -0.1], [0.124, 0.12, 0.124]), rod(INK, [0, 0.08, -0.1], [0.06, 0.1, 0.06]), spike(STEEL, [0, 0.13, 0.16], [0.2, 0.44, 0.2], [-Math.PI / 2, 0, 0]), rod(0xd5dce2, [0, 0.13, 0.37], [0.205, 0.03, 0.205], LIE), rod(0x555e68, [0, 0.13, 0.39], [0.15, 0.01, 0.15], LIE)],
  tyre: () => [hoop(0x2b2b30, [0, 0, 0], [0.4, 0.4, 0.75], [0, Math.PI / 2, 0]), rod(0xc3ccd4, [0, 0, 0], [0.27, 0.12, 0.27], ALONG), rod(0x59636d, [0, 0, 0], [0.09, 0.17, 0.09], ALONG), [0, 1, 2, 3, 4].map(i => ball(0x59636d, [0.07, Math.cos(i * 1.257) * 0.17, Math.sin(i * 1.257) * 0.17], [0.03]))],
  recorder: () => [rod(CREAM, [0, 0, 0], [0.065, 0.72, 0.065], LIE), rod(LEATHER, [0, 0, 0.36], [0.085, 0.1, 0.085], LIE), rod(LEATHER, [0, 0, -0.18], [0.075, 0.06, 0.075], LIE), spike(LEATHER, [0, 0, -0.42], [0.065, 0.16, 0.05], [-Math.PI / 2, 0, 0]), [-0.05, 0.05, 0.15, 0.25].map(z => rod(INK, [0, 0.062, z], [0.024, 0.02, 0.024]))],
  triangle: () => [[0, 1, 2].map(i => { const a = i * TAU / 3; return rod(0xc9d2da, [Math.sin(a + Math.PI) * 0.17, Math.cos(a + Math.PI) * 0.17, 0], [0.035, 0.58, 0.035], [0, 0, -a + Math.PI / 2]); }), rod(0xe06a4a, [0, 0.42, 0], [0.015, 0.16, 0.015]), rod(GOLD, [0.24, -0.02, 0.12], [0.025, 0.42, 0.025], [0.3, 0, -0.7])],
  drum: () => [rod(RED, [0, 0, 0], [0.32, 0.3, 0.32]), rod(WHITE, [0, 0.16, 0], [0.33, 0.05, 0.33]), rod(GOLD, [0, 0.13, 0], [0.34, 0.05, 0.34]), rod(GOLD, [0, -0.14, 0], [0.34, 0.05, 0.34]), [0, 1, 2, 3, 4, 5, 6, 7].map(i => cube(WHITE, [Math.sin(i * 0.785) * 0.325, 0, Math.cos(i * 0.785) * 0.325], [0.02, 0.26, 0.02], [0, i * 0.785, i % 2 ? 0.45 : -0.45])), [-1, 1].map(s => [rod(WOOD, [s * 0.12, 0.27, 0.05], [0.02, 0.44, 0.02], [1.1, s * 0.5, 0]), ball(WOOD, [s * 0.2, 0.36, 0.2], [0.045])])],
  tuba: () => [hoop(GOLD, [0, -0.1, 0], [0.24, 0.3, 0.34], [0, Math.PI / 2, 0]), ring(0xffd46a, [0.1, -0.1, 0], [0.16, 0.22, 0.8], [0, Math.PI / 2, 0]), part(new THREE.CylinderGeometry(1, 0.22, 1, 16, 1, true), GOLD, [0, 0.27, 0.16], [0.28, 0.46, 0.28], [0.7, 0, 0]), part(OCT, 0xc48a1c, [0, 0.4, 0.27], [0.22, 0.01, 0.22], [0.7, 0, 0]), [0, 1, 2].map(i => rod(STEEL, [0.17, 0.06, -0.1 + i * 0.09], [0.03, 0.2, 0.03]))],
};
const ITEM_SHAPES = {
  flask: () => [rod(0x2f7d6b, [0, -0.05, 0], [0.17, 0.62, 0.17]), rod(STEEL, [0, 0.28, 0], [0.14, 0.08, 0.14]), rod(RED, [0, 0.39, 0], [0.15, 0.16, 0.15]), rod(CREAM, [0, 0, 0], [0.175, 0.1, 0.175])],
  dice: () => [[[-0.17, -0.08], [0.2, 0.06]].map(([x, y]) => [cube(PINK, [x, y, 0], [0.3, 0.3, 0.3], [0.3, x * 3, 0.2]), ball(WHITE, [x, y + 0.03, 0.19], [0.05]), ball(WHITE, [x + 0.09, y - 0.07, 0.17], [0.04]), rod(WHITE, [x * 0.6, y + 0.32, 0], [0.012, 0.4, 0.012], [0, 0, x])])],
  vest: () => [cube(0xd8f01f, [0, 0, 0], [0.52, 0.6, 0.16]), [-1, 1].map(s => [cube(STEEL, [s * 0.15, 0.02, 0.02], [0.08, 0.6, 0.15]), cube(0xd8f01f, [s * 0.19, 0.34, 0], [0.13, 0.12, 0.15])]), cube(STEEL, [0, -0.13, 0.02], [0.53, 0.09, 0.15]), cube(INK, [0, 0, 0.08], [0.015, 0.6, 0.02])],
  wellies: () => [-1, 1].map(s => [rod(GREEN, [s * 0.16, 0.08, -0.05], [0.12, 0.5, 0.12]), ball(GREEN, [s * 0.16, -0.2, 0.07], [0.12, 0.11, 0.24]), cube(INK, [s * 0.16, -0.31, 0.06], [0.22, 0.05, 0.46]), rod(0x2f6e2d, [s * 0.16, 0.31, -0.05], [0.128, 0.05, 0.128])]),
  laces: () => [cube(0x3f8fd0, [0, -0.1, 0], [0.5, 0.18, 0.4]), [-1, 1].map(s => [hoop(WHITE, [s * 0.17, 0.1, 0.05], [0.13, 0.09, 0.15], [0.5, 0, s * 0.5]), rod(WHITE, [s * 0.13, -0.05, 0.21], [0.025, 0.26, 0.025], [0, 0, s * 0.6])]), ball(WHITE, [0, 0.07, 0.07], [0.06])],
  sandwich: () => [cube(0xe8bf84, [0, -0.12, 0], [0.56, 0.1, 0.5]), cube(0x7dbb4b, [0, -0.05, 0], [0.6, 0.04, 0.54]), cube(WHITE, [0, 0, 0], [0.54, 0.06, 0.48]), ball(YELLOW, [0.1, 0.02, 0.22], [0.1, 0.04, 0.06]), cube(0xf0cd97, [0, 0.09, 0], [0.56, 0.12, 0.5])],
  mints: () => [rod(0x2f9c72, [-0.04, 0, -0.04], [0.14, 0.56, 0.14], [0, 0, 0.9]), [0.12, 0.27].map((x, i) => rod(WHITE, [x + 0.1, -0.14 - i * 0.05, 0.16], [0.13, 0.06, 0.13], [0.7, 0, i])), rod(WHITE, [0.2, 0.16, -0.04], [0.13, 0.06, 0.13], [0, 0, 0.9])],
  gloves: () => [cube(LEATHER, [0, -0.02, 0], [0.34, 0.3, 0.12]), [-0.12, -0.04, 0.04, 0.12].map((x, i) => rod(LEATHER, [x, 0.22, 0], [0.042, i % 3 ? 0.26 : 0.2, 0.05])), rod(LEATHER, [0.22, 0.06, 0], [0.045, 0.24, 0.05], [0, 0, -0.8]), cube(CREAM, [0, -0.22, 0], [0.36, 0.1, 0.14]), [-0.08, 0, 0.08].map(x => ball(INK, [x, 0.06, 0.06], [0.02]))],
  glasses: () => [[-1, 1].map(s => [hoop(INK, [s * 0.19, 0, 0.1], [0.15, 0.13, 0.12]), part(BALL, 0xbfe4f5, [s * 0.19, 0, 0.1], [0.14, 0.12, 0.03]), rod(INK, [s * 0.36, 0.02, -0.08], [0.02, 0.36, 0.02], LIE)]), rod(INK, [0, 0.03, 0.1], [0.02, 0.1, 0.02], ALONG)],
  magnet: () => [[-1, 1].map(s => [cube(RED, [s * 0.17, 0, 0], [0.14, 0.34, 0.14]), cube(STEEL, [s * 0.17, -0.22, 0], [0.14, 0.12, 0.14])]), rod(RED, [0, 0.17, 0], [0.24, 0.14, 0.18], LIE), cube(INK, [0, 0.02, 0.01], [0.2, 0.2, 0.01])],
  coppers: () => [rod(0xbfe0ea, [0, -0.02, 0], [0.22, 0.5, 0.22]), rod(0xb86a34, [0, -0.1, 0], [0.225, 0.3, 0.225]), rod(0x8f5a2b, [0, 0.27, 0], [0.2, 0.09, 0.2]), rod(0xc97b40, [0.26, -0.22, 0.12], [0.09, 0.03, 0.09], [1, 0, 0.4])],
  wax: () => [rod(0x2a5ca8, [0, -0.05, 0], [0.3, 0.16, 0.3]), rod(YELLOW, [0, 0.05, 0], [0.27, 0.05, 0.27]), cube(0xf5a3b8, [0.16, 0.13, 0.12], [0.26, 0.12, 0.18], [0.2, 0.5, 0])],
  bumper: () => [rod(0x34343c, [0, 0, 0], [0.13, 0.72, 0.13], ALONG), [-1, 1].map(s => ball(0x34343c, [s * 0.36, 0, 0], [0.13])), [-0.18, 0, 0.18].map(x => rod(YELLOW, [x, 0, 0], [0.134, 0.07, 0.134], ALONG))],
  sponge: () => [cube(0xffd84a, [0, -0.06, 0], [0.54, 0.22, 0.36]), cube(GREEN, [0, -0.18, 0], [0.54, 0.06, 0.36]), [[-0.15, 0.1, 0.05, 0.12], [0.07, 0.13, 0, 0.15], [0.22, 0.08, 0.1, 0.09], [0, 0.26, 0.04, 0.07]].map(([x, y, z, r]) => ball(0xe4f6ff, [x, y, z], [r]))],
  gum: () => [part(BALL, 0xff8fc0, [0, 0.07, 0.05], [0.27]), ball(0xffc4de, [-0.09, 0.17, 0.22], [0.07]), cube(0xe0487f, [0.05, -0.26, 0], [0.44, 0.12, 0.2], [0, 0.4, 0]), cube(WHITE, [0.05, -0.26, 0], [0.18, 0.125, 0.205], [0, 0.4, 0])],
  honker: () => [ball(INK, [0, -0.02, -0.28], [0.17]), rod(GOLD, [0, 0, -0.04], [0.05, 0.3, 0.05], LIE), part(new THREE.CylinderGeometry(1, 0.2, 1, 16), GOLD, [0, 0, 0.2], [0.23, 0.26, 0.23], LIE), rod(0x8a5f12, [0, 0, 0.335], [0.18, 0.01, 0.18], LIE), ball(RED, [0.24, 0.24, 0], [0.06]), rod(RED, [0.29, 0.34, 0], [0.015, 0.22, 0.015])],
  shoes: () => [cube(WHITE, [0, -0.17, 0], [0.26, 0.08, 0.68]), ball(0xe23d6d, [0, -0.06, 0.16], [0.13, 0.12, 0.2]), cube(0xe23d6d, [0, 0, -0.14], [0.24, 0.26, 0.34]), [-0.02, 0.07].map(z => cube(WHITE, [0, 0.08 - z, 0.03 + z], [0.2, 0.03, 0.03])), [-1, 1].map(s => [ball(WHITE, [s * 0.16, 0.12, -0.22], [0.02, 0.18, 0.12], [-0.6, 0, 0])])],
  espresso: () => [rod(WHITE, [0, -0.03, 0], [0.2, 0.28, 0.2]), rod(0x4a2a18, [0, 0.115, 0], [0.17, 0.01, 0.17]), hoop(WHITE, [0.24, -0.02, 0], [0.09, 0.09, 0.12]), rod(WHITE, [0, -0.2, 0], [0.32, 0.04, 0.32]), [-0.06, 0.07].map(x => ball(0xdfe6ea, [x, 0.27, 0], [0.03, 0.1, 0.03], [0, 0, x * 5]))],
  brake: () => [rod(INK, [0, 0.12, 0.1], [0.075, 0.38, 0.075], [0.9, 0, 0]), rod(STEEL, [0, -0.07, -0.13], [0.045, 0.34, 0.045], [0.9, 0, 0]), ball(RED, [0, 0.25, 0.27], [0.05]), cube(0x50505a, [0, -0.2, -0.2], [0.34, 0.14, 0.36])],
  map: () => [[-0.24, 0, 0.24].map((x, i) => [cube(0xf1ead2, [x, 0, 0], [0.25, 0.5, 0.02], [0, i % 2 ? 0.4 : -0.4, 0]), cube(i % 2 ? 0x8ac4e8 : 0x9ccf7a, [x, 0.06 - i * 0.05, 0.012], [0.18, 0.18, 0.025], [0, i % 2 ? 0.4 : -0.4, 0.4])]), cube(RED, [0.2, -0.1, 0.05], [0.12, 0.03, 0.03], [0, 0, 0.78]), cube(RED, [0.2, -0.1, 0.05], [0.12, 0.03, 0.03], [0, 0, -0.78])],
  toolbox: () => [cube(RED, [0, -0.07, 0], [0.64, 0.28, 0.32]), cube(0xb02a22, [0, 0.09, 0], [0.66, 0.06, 0.34]), rod(STEEL, [0, 0.24, 0], [0.03, 0.4, 0.03], ALONG), [-1, 1].map(s => [cube(STEEL, [s * 0.19, 0.17, 0], [0.04, 0.14, 0.06]), cube(GOLD, [s * 0.18, 0.02, 0.17], [0.08, 0.1, 0.03])])],
  whistle: () => [rod(0x31a7c4, [-0.06, -0.03, 0], [0.19, 0.2, 0.19], LIE), cube(0x31a7c4, [0.17, 0.09, 0], [0.4, 0.13, 0.2]), cube(INK, [0.05, 0.155, 0], [0.1, 0.02, 0.14]), ring(RED, [-0.28, 0.12, 0], [0.12, 0.12, 0.4]), rod(WHITE, [-0.06, -0.03, 0], [0.07, 0.21, 0.07], LIE)],
  pencils: () => [cube(0x7a4fc0, [0, -0.08, 0], [0.62, 0.2, 0.28]), cube(STEEL, [0, 0.03, 0], [0.56, 0.02, 0.03]), [[-0.15, YELLOW], [0, GREEN], [0.14, RED]].map(([x, c]) => [rod(c, [x, 0.17, 0], [0.04, 0.3, 0.04], [0, 0, -x]), spike(CREAM, [x * 1.3, 0.36, 0], [0.04, 0.1, 0.04], [0, 0, -x])])],
  tuck: () => [cube(0x3f8fd0, [0, -0.07, 0], [0.6, 0.34, 0.3]), cube(0x2c6ba3, [0, 0.12, 0], [0.62, 0.06, 0.32]), hoop(INK, [0, 0.19, 0], [0.12, 0.09, 0.12]), ball(RED, [-0.12, -0.07, 0.15], [0.09, 0.09, 0.03]), cube(YELLOW, [0.12, -0.07, 0.15], [0.14, 0.14, 0.02], [0, 0, 0.4])],
  kit: () => [ball(0x2f9c72, [0, -0.08, 0], [0.27, 0.3, 0.22]), rod(0x2f9c72, [0, 0.2, 0], [0.11, 0.12, 0.1]), ring(WHITE, [0, 0.17, 0], [0.13, 0.12, 0.5], LIE), ball(0xffd84a, [0, -0.08, 0.17], [0.12, 0.12, 0.07]), rod(WHITE, [0.17, 0.27, 0], [0.018, 0.3, 0.018], [0, 0, -0.9])],
  works: () => [cube(YELLOW, [0, -0.17, 0], [0.38, 0.28, 0.24]), rod(INK, [0, 0, 0], [0.15, 0.06, 0.1]), part(BALL, 0xff8a1f, [0, 0.16, 0], [0.18, 0.19, 0.09]), ring(INK, [0, 0.16, 0], [0.18, 0.19, 0.7]), hoop(INK, [0, 0.38, 0], [0.09, 0.06, 0.1])],
  radio: () => [cube(0xc65a35, [0, -0.03, 0], [0.64, 0.38, 0.2]), rod(INK, [-0.14, -0.05, 0.1], [0.13, 0.02, 0.13], LIE), cube(CREAM, [0.15, 0.05, 0.1], [0.22, 0.1, 0.02]), [0.09, 0.22].map(x => rod(GOLD, [x, -0.12, 0.11], [0.045, 0.04, 0.045], LIE)), rod(STEEL, [0.2, 0.31, -0.05], [0.012, 0.42, 0.012], [0, 0, -0.4])],
  pillow: () => [part(HOOP, 0x6b7fd6, [0, 0, 0], [0.24, 0.24, 0.55], [1.1, 0, 0]), [-1, 1].map(s => ball(0x8b9ce8, [s * 0.12, -0.12, 0.23], [0.09, 0.1, 0.1]))],
  tape: () => [hoop(0xd9b26a, [0, 0, 0], [0.25, 0.25, 0.75], [0, 0.5, 0]), ring(CREAM, [0, 0, 0], [0.19, 0.19, 2.2], [0, 0.5, 0]), cube(0xe8cb8f, [0.24, 0.2, -0.1], [0.24, 0.02, 0.18], [0, 0.5, -0.3])],
  stripes: () => [[RED, YELLOW, BLUE].map((c, i) => [cube(c, [0.04 - i * 0.06, 0.15 - i * 0.15, 0], [0.62, 0.09, 0.05], [0, 0.3, 0.12]), spike(c, [0.42 - i * 0.06, 0.19 - i * 0.15, -0.11], [0.07, 0.16, 0.05], [0, 0.3, -1.45])])],
  lens: () => [hoop(GOLD, [-0.07, 0.09, 0], [0.22, 0.22, 0.15]), part(BALL, 0xc4ecfa, [-0.07, 0.09, 0], [0.2, 0.2, 0.03]), rod(LEATHER, [0.2, -0.22, 0], [0.045, 0.36, 0.045], [0, 0, 0.72])],
  spring: () => [[-0.24, -0.12, 0, 0.12, 0.24].map(y => hoop(STEEL, [0, y, 0], [0.19, 0.19, 0.16], [1.4, 0, 0])), rod(RED, [0, 0.33, 0], [0.22, 0.05, 0.22]), rod(INK, [0, -0.33, 0], [0.24, 0.05, 0.24])],
  ladle: () => [rod(STEEL, [0.08, 0.13, 0], [0.03, 0.62, 0.03], [0, 0, -0.35]), part(new THREE.SphereGeometry(1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), STEEL, [-0.1, -0.13, 0], [0.24, 0.22, 0.24]), rod(0xffd54a, [-0.1, -0.13, 0], [0.22, 0.02, 0.22])],
  seats: () => [cube(0x2f6ea8, [0, -0.14, 0.05], [0.64, 0.16, 0.4]), cube(0x2f6ea8, [0, 0.13, -0.14], [0.64, 0.48, 0.12], [-0.15, 0, 0]), [-0.16, 0.16].map(x => cube(0xf0b429, [x, 0.13, -0.075], [0.2, 0.36, 0.03], [-0.15, 0, 0])), [-0.26, 0.26].map(x => rod(STEEL, [x, -0.29, 0.05], [0.025, 0.16, 0.025]))],
  piggy: () => [part(BALL, PINK, [0, 0, 0], [0.27, 0.23, 0.3]), rod(0xe0628f, [0, 0, 0.3], [0.09, 0.08, 0.09], LIE), [-1, 1].map(s => [ball(INK, [s * 0.1, 0.09, 0.26], [0.03]), spike(0xe0628f, [s * 0.14, 0.23, 0.1], [0.06, 0.12, 0.04]), [-0.14, 0.14].map(z => rod(0xe0628f, [s * 0.13, -0.22, z], [0.055, 0.12, 0.055]))]), rod(GOLD, [0, 0.28, -0.03], [0.1, 0.03, 0.1], [0, 0, Math.PI / 2])],
  cape: () => [cube(RED, [0, -0.05, 0], [0.5, 0.56, 0.05], [0.25, 0, 0]), cube(RED, [0, 0.23, -0.05], [0.34, 0.1, 0.12]), [-1, 1].map(s => cube(0xb02a22, [s * 0.2, -0.08, 0.03], [0.07, 0.54, 0.06], [0.25, 0, s * 0.1])), part(OCT, YELLOW, [0, -0.03, 0.05], [0.13, 0.03, 0.13], [1.82, 0, 0])],
  cardboard: () => [cube(0xc79a62, [0, 0, 0], [0.48, 0.5, 0.24]), cube(0xa87d4a, [0, 0, 0.12], [0.06, 0.5, 0.01]), [-1, 1].map(s => cube(0xb98a52, [s * 0.3, 0.17, 0], [0.18, 0.14, 0.26], [0, 0, s * -0.3])), cube(RED, [0.12, 0.08, 0.125], [0.12, 0.12, 0.01], [0, 0, 0.78])],
  teddy: () => [ball(0xb57c45, [0, -0.12, 0], [0.19, 0.2, 0.16]), ball(0xc48b54, [0, 0.15, 0.02], [0.17, 0.16, 0.15]), [-1, 1].map(s => [ball(0xb57c45, [s * 0.13, 0.28, 0], [0.06]), ball(0xb57c45, [s * 0.19, -0.06, 0.05], [0.06, 0.12, 0.06], [0, 0, s * 0.7]), ball(0xb57c45, [s * 0.12, -0.28, 0.1], [0.07, 0.07, 0.12]), ball(INK, [s * 0.06, 0.18, 0.15], [0.022])]), ball(CREAM, [0, 0.1, 0.14], [0.08, 0.06, 0.05]), ball(INK, [0, 0.12, 0.19], [0.025]), cube(RED, [0, 0.01, 0.14], [0.16, 0.06, 0.05])],
  crown: () => [part(new THREE.CylinderGeometry(1.08, 1, 1, 16, 1, true), YELLOW, [0, -0.08, 0], [0.26, 0.22, 0.26]), rod(0xc98a14, [0, -0.17, 0], [0.265, 0.05, 0.265]), [0, 1, 2, 3, 4, 5].map(i => { const x = Math.sin(i * TAU / 6) * 0.27, z = Math.cos(i * TAU / 6) * 0.27; return [spike(YELLOW, [x, 0.12, z], [0.1, 0.2, 0.03], [0, i * TAU / 6, 0]), ball([RED, BLUE, GREEN][i % 3], [x, 0.24, z], [0.04])]; })],
  turbo: () => [hoop(STEEL, [0, 0, 0], [0.23, 0.23, 0.6]), rod(0x59636d, [0, 0, 0], [0.18, 0.06, 0.18], LIE), [0, 1, 2, 3, 4, 5].map(i => cube(0xdfe6ea, [Math.cos(i * TAU / 6) * 0.1, Math.sin(i * TAU / 6) * 0.1, 0.05], [0.17, 0.04, 0.05], [0.6, 0, i * TAU / 6])), rod(STEEL, [0.27, 0.2, 0], [0.09, 0.3, 0.09]), ball(RED, [0, 0, 0.08], [0.05])],
  wheel: () => [hoop(GOLD, [0, 0, 0], [0.29, 0.29, 0.2], [-0.3, 0, 0]), rod(0xffd46a, [0, 0, 0], [0.09, 0.07, 0.09], [1.27, 0, 0]), [0, 1, 2].map(i => cube(0xffd46a, [Math.sin(i * 2.094) * 0.15, -Math.cos(i * 2.094) * 0.15, 0], [0.06, 0.24, 0.04], [-0.1, 0, i * 2.094]))],
  exhaust: () => [[-0.13, 0.13].map(x => [rod(STEEL, [x, 0, 0], [0.09, 0.56, 0.09], LIE), rod(INK, [x, 0, 0.285], [0.065, 0.01, 0.065], LIE), ball(0xcfd6db, [x, 0.06, 0.42], [0.09]), ball(0xe4e9ec, [x * 1.3, 0.17, 0.5], [0.07])]), cube(0x59636d, [0, 0, -0.15], [0.44, 0.24, 0.2])],
  bubbles: () => [cube(0x5a4fc0, [0, -0.17, 0], [0.42, 0.24, 0.3]), rod(YELLOW, [0, -0.02, 0], [0.11, 0.08, 0.11]), [[-0.13, 0.17, 0, 0.13], [0.1, 0.13, 0.08, 0.1], [0.02, 0.33, 0, 0.09], [0.21, 0.29, 0, 0.06]].map(([x, y, z, r]) => [part(BALL, 0xbfeaff, [x, y, z], [r]), ball(WHITE, [x - r * 0.35, y + r * 0.4, z + r * 0.75], [r * 0.24])])],
  ejector: () => [cube(0x7b3fae, [0, 0.03, 0.02], [0.44, 0.12, 0.38]), cube(0x7b3fae, [0, 0.26, -0.15], [0.44, 0.38, 0.1], [-0.2, 0, 0]), [-0.08, -0.17, -0.26].map(y => hoop(STEEL, [0, y, 0.02], [0.13, 0.13, 0.16], [1.45, 0, 0])), cube(INK, [0, -0.33, 0.02], [0.4, 0.05, 0.34])],
};
const SMALL_SHAPES = {
  pea: () => [ball(0x8fd44c, [0, 0, 0], [0.13])],
  crayon: () => [rod(RED, [0, 0, 0], [0.09, 0.5, 0.09], LIE), rod(CREAM, [0, 0, -0.02], [0.095, 0.28, 0.095], LIE), spike(RED, [0, 0, 0.34], [0.075, 0.2, 0.075], LIE)],
  band: () => [ring(0xe0483a, [0, 0, 0], [0.17, 0.26, 0.9], LIE)],
  yellowblob: () => [ball(0xffd54a, [0, 0, 0], [0.24]), ball(0xffe48a, [0.1, 0.1, 0.05], [0.12])],
  note: () => [ball(0x5a3fc0, [-0.08, -0.16, 0], [0.16, 0.12, 0.1], [0, 0, 0.3]), rod(0x5a3fc0, [0.06, 0.12, 0], [0.03, 0.56, 0.03]), ball(0x5a3fc0, [0.15, 0.33, 0], [0.13, 0.05, 0.04], [0, 0, -0.6])],
  bignote: () => [[-1, 1].map(s => [ball(GOLD, [s * 0.22, -0.2, 0], [0.18, 0.14, 0.12], [0, 0, 0.3]), rod(GOLD, [s * 0.22 + 0.13, 0.12, 0], [0.04, 0.62, 0.04])]), cube(GOLD, [0.13, 0.42, 0], [0.5, 0.14, 0.08], [0, 0, 0.12])],
  paper: () => [part(CRUMB, 0xfbfaf4, [0, 0, 0], [0.15]), part(CRUMB, 0xd9dfe6, [0.03, -0.02, 0.02], [0.135], [1, 1, 0])],
  drip: () => [ball(0x4aa8ea, [0, 0, 0], [0.18]), spike(0x4aa8ea, [0, 0, -0.2], [0.14, 0.3, 0.14], [-Math.PI / 2, 0, 0]), ball(WHITE, [-0.06, 0.09, 0.06], [0.05])],
  sour: () => [ball(0xc0287a, [-0.08, -0.13, 0], [0.18, 0.14, 0.13], [0, 0, 0.3]), rod(0xc0287a, [0.07, 0.15, 0], [0.04, 0.6, 0.04]), ball(0xc0287a, [0.17, 0.36, 0], [0.15, 0.06, 0.06], [0, 0, -0.6])],
  ticket: () => [cube(0xffcf3a, [0, 0, 0], [0.42, 0.25, 0.05]), cube(0xfff3c4, [0.03, 0, 0], [0.22, 0.16, 0.06]), cube(0xc9801a, [-0.13, 0, 0], [0.02, 0.24, 0.056])],
  snack: () => [ITEM_SHAPES.sandwich()],
  spanner: () => [cube(STEEL, [0, 0, 0], [0.1, 0.46, 0.07]), [-1, 1].map(s => [part(new THREE.TorusGeometry(1, 0.4, 5, 10, 4.2), STEEL, [0, s * 0.3, 0], [0.11, 0.11, 0.12], [0, 0, s > 0 ? 2.6 : -0.5])])],
  parcel: () => [cube(0xc79a62, [0, 0, 0], [0.56, 0.44, 0.44]), cube(RED, [0, 0, 0], [0.09, 0.455, 0.455]), cube(RED, [0, 0, 0], [0.575, 0.455, 0.09]), [-1, 1].map(s => hoop(RED, [s * 0.1, 0.28, 0], [0.09, 0.06, 0.12], [0, 0, s * 0.5]))],
  bit: () => [cube(WHITE, [0, 0, 0], [1])],
  puff: () => [ball(WHITE, [0, 0, 0], [1])],
  bolt: () => [cube(WHITE, [0, 0, 0.5], [0.06, 0.06, 1])],
  star: () => [spike(0xffe14a, [0, 0.09, 0], [0.08, 0.2, 0.05]), [1, 2, 3, 4].map(i => spike(0xffe14a, [Math.sin(-i * 1.257) * 0.09, Math.cos(i * 1.257) * 0.09, 0], [0.08, 0.2, 0.05], [0, 0, i * 1.257]))],
};
const feet = (color, x, z, r = 0.1) => [-1, 1].map(s => ball(color, [s * x, r * 0.7, z], [r, r * 0.7, r * 1.4]));
const FOE_SHAPES = {
  sock: () => [ball(0xe8eef2, [0, 0.16, 0.12], [0.2, 0.16, 0.34]), ball(0xe0483a, [0, 0.16, 0.36], [0.175, 0.14, 0.14]), rod(0xe8eef2, [0, 0.45, -0.06], [0.185, 0.56, 0.185]), rod(0xe0483a, [0, 0.42, -0.06], [0.19, 0.09, 0.19]), rod(0x3f78c4, [0, 0.72, -0.06], [0.215, 0.13, 0.215]), ball(0x2c4d80, [0, 0.79, -0.06], [0.17, 0.02, 0.17]), eyes(0.095, 0.57, 0.11, 0.09)],
  mitten: () => [ball(0x37a08c, [0, 0.36, 0], [0.26, 0.29, 0.15]), ball(0x37a08c, [0.27, 0.32, 0.02], [0.09, 0.16, 0.1], [0, 0, -0.6]), rod(0xf3c14b, [0, 0.1, 0], [0.2, 0.16, 0.13]), ball(WHITE, [0, 0.54, 0.1], [0.05]), eyes(0.09, 0.42, 0.12, 0.08)],
  lunchbox: () => [cube(0xe8852a, [0, 0.36, 0], [0.98, 0.44, 0.66]), cube(0xc9661a, [0, 0.16, 0], [1, 0.08, 0.68]), cube(0xf5a04a, [0, 0.8, -0.1], [0.98, 0.2, 0.62], [-0.28, 0, 0]), cube(0x5c1f1a, [0, 0.62, 0.02], [0.88, 0.12, 0.56]), [-0.36, -0.18, 0, 0.18, 0.36].map(x => [spike(WHITE, [x, 0.64, 0.3], [0.07, 0.16, 0.05]), spike(WHITE, [x + 0.08, 0.76, 0.27], [0.06, 0.13, 0.05], [Math.PI, 0, 0])]), hoop(INK, [0, 0.98, -0.12], [0.2, 0.12, 0.2]), eyes(0.24, 0.9, 0.2, 0.13), feet(INK, 0.3, 0.1, 0.11)],
  shoe: () => [cube(WHITE, [0, 0.07, 0.05], [0.38, 0.13, 1]), cube(0xb8c4cc, [0, 0.02, 0.05], [0.4, 0.05, 1.02]), ball(0x2f9ad0, [0, 0.2, 0.32], [0.2, 0.2, 0.27]), cube(0x2f9ad0, [0, 0.32, -0.16], [0.35, 0.42, 0.5]), cube(0x1f6f9c, [0, 0.55, -0.2], [0.37, 0.08, 0.52]), cube(YELLOW, [0, 0.27, -0.12], [0.365, 0.09, 0.34], [0.5, 0, 0]), [0, 0.1].map(z => cube(WHITE, [0, 0.42 - z * 1.3, 0.06 + z * 1.4], [0.3, 0.035, 0.04])), eyes(0.1, 0.38, 0.33, 0.1)],
  umbrella: () => [part(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), 0x6b48a8, [0, 0.72, 0], [0.62, 0.42, 0.62]), [0, 1, 2, 3].map(i => part(new THREE.SphereGeometry(1, 5, 6, i * 1.571, 0.785, 0, Math.PI / 2), 0xb79be0, [0, 0.725, 0], [0.63, 0.425, 0.63])), rod(STEEL, [0, 0.55, 0], [0.03, 0.75, 0.03]), spike(STEEL, [0, 1.2, 0], [0.035, 0.18, 0.035]), part(new THREE.TorusGeometry(1, 0.25, 6, 10, Math.PI), WOOD, [0, 0.17, 0.1], [0.1, 0.1, 0.16], [0, Math.PI / 2, Math.PI]), eyes(0.17, 0.87, 0.5, 0.12)],
  clock: () => [rod(0xd8392f, [0, 0.55, 0], [0.42, 0.24, 0.42], LIE), rod(0xfdfaf0, [0, 0.55, 0.12], [0.35, 0.02, 0.35], LIE), [-1, 1].map(s => [part(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), GOLD, [s * 0.25, 0.9, 0], [0.18, 0.15, 0.18], [0, 0, -s * 0.5]), rod(INK, [s * 0.22, 0.1, 0], [0.045, 0.24, 0.045], [0, 0, s * 0.4])]), rod(INK, [0, 1.0, 0], [0.03, 0.14, 0.03]), ball(INK, [0, 1.09, 0], [0.06]), eyes(0.13, 0.63, 0.14, 0.09), cube(INK, [0, 0.4, 0.14], [0.2, 0.05, 0.03], [0, 0, 0.2])],
  book: () => [[-1, 1].map(s => [cube(0x7c2f45, [s * 0.32, 0.56, 0], [0.62, 0.06, 0.74], [0, 0, s * 0.3]), cube(CREAM, [s * 0.3, 0.63, 0], [0.56, 0.1, 0.66], [0, 0, s * 0.3]), [-0.18, 0, 0.18].map(z => cube(0xa9a08c, [s * 0.31, 0.69, z], [0.4, 0.012, 0.03], [0, 0, s * 0.3]))]), cube(0x7c2f45, [0, 0.46, 0], [0.12, 0.08, 0.74]), eyes(0.13, 0.72, 0.34, 0.12), cube(RED, [0.05, 0.42, 0.42], [0.08, 0.02, 0.24], [0.5, 0, 0])],
  backpack: () => [ball(0x3a6fb0, [0, 0.62, 0], [0.58, 0.64, 0.42]), cube(0x3a6fb0, [0, 0.36, 0], [1, 0.62, 0.7]), cube(0x2b5488, [0, 0.33, 0.36], [0.76, 0.42, 0.16]), cube(INK, [0, 0.53, 0.44], [0.62, 0.07, 0.04]), [-0.2, -0.05, 0.1, 0.25].map(x => spike(WHITE, [x, 0.49, 0.45], [0.05, 0.1, 0.03], [Math.PI, 0, 0])), hoop(0x24406a, [0, 1.25, -0.1], [0.14, 0.1, 0.2]), [-1, 1].map(s => [cube(YELLOW, [s * 0.36, 0.85, 0.24], [0.1, 0.5, 0.16], [-0.35, 0, s * 0.1]), rod(0x24406a, [s * 0.36, 0.55, -0.4], [0.06, 0.7, 0.05])]), eyes(0.19, 0.86, 0.36, 0.15), feet(INK, 0.3, 0.1, 0.13)],
  wallet: () => [cube(LEATHER, [0, 0.42, 0], [0.62, 0.5, 0.2]), cube(0x6d3f24, [0, 0.42, 0.06], [0.64, 0.06, 0.2]), cube(GREEN, [0.05, 0.72, 0], [0.42, 0.24, 0.05], [0, 0, 0.12]), cube(0x9ad08a, [0.05, 0.74, 0.03], [0.16, 0.12, 0.02], [0, 0, 0.12]), rod(GOLD, [0.2, 0.4, 0.13], [0.07, 0.05, 0.07], LIE), eyes(0.12, 0.54, 0.12, 0.1), feet(INK, 0.15, 0.05, 0.09)],
  gymbag: () => [rod(0x5b7f3a, [0, 1, 0], [0.88, 2.5, 0.88], ALONG), [-1, 1].map(s => [ball(0x47662c, [s * 1.25, 1, 0], [0.26, 0.86, 0.86]), rod(CREAM, [s * 0.72, 1, 0], [0.9, 0.16, 0.9], ALONG), hoop(CREAM, [s * 0.72, 1.86, 0], [0.4, 0.42, 0.26], [0, Math.PI / 2, 0])]), cube(INK, [0, 0.72, 0.82], [1.2, 0.3, 0.2]), [-0.45, -0.22, 0, 0.22, 0.45].map(x => [spike(STEEL, [x, 0.83, 0.92], [0.09, 0.16, 0.05], [Math.PI, 0, 0]), spike(STEEL, [x + 0.1, 0.63, 0.92], [0.09, 0.16, 0.05])]), eyes(0.34, 1.32, 0.72, 0.27, 0x35501f), ball(WHITE, [0.7, 0.45, 0.8], [0.2, 0.12, 0.34], [0, 0.6, 0]), feet(0x35501f, 0.7, 0.35, 0.28)],
  accordion: () => [[-1, 1].map(s => [cube(0xb3262f, [s * 1, 0.95, 0], [0.42, 1.6, 1]), cube(GOLD, [s * 1, 1.72, 0], [0.46, 0.08, 1.04]), cube(GOLD, [s * 1, 0.18, 0], [0.46, 0.08, 1.04])]), [-0.63, -0.42, -0.21, 0, 0.21, 0.42, 0.63].map((x, i) => cube(i % 2 ? 0x2a2530 : 0xe9ddc2, [x, 0.95, 0], [0.22, i % 2 ? 1.3 : 1.42, i % 2 ? 0.78 : 0.9])), [0, 1, 2, 3, 4, 5].map(i => cube(WHITE, [1.23, 0.42 + i * 0.21, 0.1], [0.06, 0.18, 0.6])), [0, 1, 2, 3].map(i => cube(INK, [1.25, 0.53 + i * 0.3, 0.28], [0.06, 0.1, 0.3])), eyes(0.3, 1.36, 0.45, 0.25), cube(INK, [0, 0.72, 0.47], [0.7, 0.14, 0.04], [0, 0, 0.1]), feet(INK, 0.95, 0.2, 0.24)],
  flamingo: () => [part(new THREE.TorusGeometry(1, 0.42, 10, 22), 0xff7fb0, [0, 0.5, -0.1], [1, 1, 1], LIE), part(new THREE.TorusGeometry(1, 0.425, 10, 4, 0.5), WHITE, [0, 0.5, -0.1], [1, 1, 1], [Math.PI / 2, 0, 2.2]), part(new THREE.TorusGeometry(1, 0.425, 10, 4, 0.5), WHITE, [0, 0.5, -0.1], [1, 1, 1], [Math.PI / 2, 0, 5.3]), rod(0xff7fb0, [0, 1.25, 0.95], [0.24, 1.3, 0.24], [0.1, 0, 0]), ball(0xff7fb0, [0, 1.95, 1.05], [0.36, 0.34, 0.42]), spike(0xfff0dc, [0, 1.85, 1.5], [0.17, 0.4, 0.17], [1.8, 0, 0]), spike(INK, [0, 1.72, 1.72], [0.12, 0.26, 0.12], [2.3, 0, 0]), eyes(0.23, 2.06, 1.24, 0.17, 0xc23c74), spike(0xff5c9a, [0, 0.95, -1.4], [0.4, 0.7, 0.16], [-0.6, 0, 0])],
  box: () => [cube(0x9a6a36, [0, 0.95, 0], [2.7, 1.7, 2.1]), [0.3, 0.95, 1.6].map(y => cube(0xbb8748, [0, y, 0], [2.8, 0.38, 2.2])), [-1, 1].map(s => [cube(0x7c5228, [s * 1.33, 0.95, 1.06], [0.2, 1.8, 0.14]), ball(0xe8eef2, [s * 1.62, 0.85, 0.5], [0.24, 0.24, 0.5], [0.2, s * -0.5, 0]), ball(RED, [s * 1.5, 0.85, 1], [0.3, 0.26, 0.26])]), cube(CREAM, [0, 0.38, 1.12], [1.5, 0.4, 0.06]), [-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => cube(INK, [x, 0.38, 1.16], [0.17, i % 2 ? 0.05 : 0.2, 0.02])), cube(INK, [0, 1.1, 1.1], [1.9, 0.5, 0.05]), eyes(0.42, 1.18, 1.12, 0.3, 0x5c3a18), ball(0x37a08c, [-0.8, 1.98, 0], [0.3, 0.4, 0.2], [0, 0, 0.3]), cube(0x7c2f45, [0.2, 2.0, -0.3], [0.5, 0.6, 0.14], [0.2, 0.3, 0.2]), rod(STEEL, [0.85, 2.1, 0.1], [0.04, 1, 0.04], [0, 0, -0.4]), ball(0xdf4632, [0.55, 1.95, 0.4], [0.32]), ball(YELLOW, [-0.2, 1.92, 0.45], [0.3, 0.22, 0.3])],
};

// How people look. `hair` is a style, a colour and, for some, a beard.
const LOOKS = {
  gus: { skin: 0xe0a27c, hair: 'short', tint: 0x8d8a86, beard: true, hat: 0x27406e, shirt: 0x9cc3e8, legs: 0x2f3a52, tie: RED, wide: 1.15 },
  dot: { skin: 0x8a5636, hair: 'puffs', tint: 0x261a18, shirt: 0xf0563c, legs: 0x26262e, band: YELLOW, wide: 0.88 },
  crumb: { skin: 0xf0c3a0, hair: 'short', tint: 0xb0562a, beard: true, chef: true, shirt: 0xf6f3ec, legs: 0x5b6b7c, apron: 0x3f8f6a, wide: 1.25 },
  parker: { skin: 0xc4875a, hair: 'short', tint: 0x2a211d, cap: 0x2f9c72, shirt: 0x2f9c72, legs: 0x244c8a, stripe: WHITE, whistle: true, wide: 1.05 },
  penny: { skin: 0xf3c9a8, hair: 'bun', tint: 0xc9762b, glasses: true, shirt: 0x8a4fae, legs: 0x3f2c55, bag: 0x6d3f24, wide: 0.92 },
  manny: { skin: 0xb9794c, hair: 'short', tint: 0x1f1a1a, moustache: true, cap: 0xd8641f, shirt: 0xd8641f, legs: 0xd8641f, stripe: STEEL, wide: 1.12 },
  melody: { skin: 0x6e432b, hair: 'big', tint: 0x2b1b1a, shirt: 0xffc83d, legs: 0xb0305c, phones: true, wide: 0.92 },
  nana: { skin: 0xf0cdb4, hair: 'bun', tint: 0xe4e4ea, glasses: true, shirt: 0xe58fb4, legs: 0x6e7aa8, scarf: 0x4a9a8a, wide: 1 },
  otto: { robot: true, skin: 0xb9c6cf, hat: 0x27406e, shirt: 0x8fa3b0, legs: 0x5f717d, wide: 1.1 },
};
function personParts(l, bag) {
  const w = l.wide ?? 1, trunk = [];
  if (l.robot) trunk.push(cube(l.shirt, [0, 0.72, 0], [0.5, 0.48, 0.34]), cube(INK, [0, 0.75, 0.17], [0.32, 0.22, 0.02]), [RED, YELLOW, GREEN].map((c, i) => ball(c, [-0.09 + i * 0.09, 0.75, 0.185], [0.03])), rod(0x5f717d, [0, 1, 0], [0.09, 0.1, 0.09]), cube(l.skin, [0, 1.24, 0], [0.46, 0.38, 0.38]), cube(INK, [0, 1.27, 0.19], [0.38, 0.17, 0.02]), [-1, 1].map(s => [ball(0x6ff0e0, [s * 0.09, 1.27, 0.2], [0.05, 0.06, 0.02]), rod(0x5f717d, [s * 0.25, 1.24, 0], [0.08, 0.06, 0.08], ALONG)]));
  else {
    trunk.push(ball(l.shirt, [0, 0.74, 0], [0.235 * w, 0.29, 0.17 * w]), ball(l.legs, [0, 0.52, 0], [0.21 * w, 0.14, 0.16 * w]), rod(l.skin, [0, 1.0, 0], [0.07, 0.12, 0.07]), part(BALL, l.skin, [0, 1.24, 0], [0.215, 0.225, 0.21]), ball(l.skin, [0, 1.21, 0.21], [0.04]), [-1, 1].map(s => [ball(WHITE, [s * 0.082, 1.27, 0.178], [0.045, 0.052, 0.03]), ball(INK, [s * 0.08, 1.268, 0.2], [0.024, 0.03, 0.02]), ball(l.skin, [s * 0.215, 1.23, 0], [0.035, 0.055, 0.04]), cube(l.tint, [s * 0.082, 1.34, 0.185], [0.08, 0.02, 0.03], [0, 0, -s * 0.1])]));
    if (!l.beard) trunk.push(cube(0x8a3a34, [0, 1.135, 0.185], [0.09, 0.02, 0.03]));
    if (l.hair) trunk.push(ball(l.tint, [0, 1.3, -0.045], [0.232, 0.21, 0.21]));
    if (l.hair === 'puffs') trunk.push([-1, 1].map(s => ball(l.tint, [s * 0.22, 1.42, -0.06], [0.13])));
    if (l.hair === 'big') trunk.push(ball(l.tint, [0, 1.38, -0.08], [0.33, 0.3, 0.27]));
    if (l.hair === 'bun') trunk.push(ball(l.tint, [0, 1.55, -0.08], [0.11]));
    if (l.hair === 'tail') trunk.push(ball(l.tint, [0, 1.28, -0.3], [0.08, 0.17, 0.09], [0.5, 0, 0]));
    if (l.beard) trunk.push(ball(l.tint, [0, 1.12, 0.09], [0.17, 0.12, 0.13]), cube(0x8a3a34, [0, 1.14, 0.215], [0.08, 0.02, 0.02]));
    if (l.moustache) trunk.push(cube(l.tint, [0, 1.165, 0.21], [0.16, 0.04, 0.03]));
  }
  if (l.hat) trunk.push(rod(l.hat, [0, l.robot ? 1.5 : 1.45, -0.01], [0.24, 0.11, 0.24]), rod(l.hat, [0, l.robot ? 1.57 : 1.52, -0.02], [0.285, 0.05, 0.285]), ball(INK, [0, l.robot ? 1.45 : 1.41, 0.17], [0.19, 0.02, 0.13]), ball(GOLD, [0, l.robot ? 1.52 : 1.47, 0.24], [0.045]));
  if (l.cap) trunk.push(ball(l.cap, [0, 1.38, -0.01], [0.24, 0.16, 0.23]), ball(l.cap, [0, 1.38, 0.2], [0.16, 0.025, 0.14]));
  if (l.chef) trunk.push(rod(WHITE, [0, 1.47, 0], [0.2, 0.14, 0.2]), ball(WHITE, [0, 1.58, 0], [0.27, 0.13, 0.27]));
  if (l.band) trunk.push(ring(l.band, [0, 1.34, -0.01], [0.225, 0.215, 0.5], LIE));
  if (l.glasses) trunk.push([-1, 1].map(s => ring(INK, [s * 0.085, 1.268, 0.21], [0.066, 0.06, 0.2])));
  if (l.tie) trunk.push(cube(l.tie, [0, 0.8, 0.185], [0.07, 0.3, 0.03]));
  if (l.apron) trunk.push(cube(l.apron, [0, 0.66, 0.2], [0.36, 0.4, 0.05]));
  if (l.stripe) trunk.push(cube(l.stripe, [0, 0.77, 0], [0.48 * w, 0.06, 0.352 * w]));
  if (l.whistle) trunk.push(ball(STEEL, [0, 0.83, 0.17], [0.045]));
  if (l.scarf) trunk.push(hoop(l.scarf, [0, 1.01, 0], [0.13, 0.13, 0.2], LIE), cube(l.scarf, [0.1, 0.82, 0.17], [0.09, 0.32, 0.04]));
  if (l.phones) trunk.push([-1, 1].map(s => ball(BLUE, [s * 0.25, 1.25, 0], [0.06, 0.09, 0.09])), part(new THREE.TorusGeometry(1, 0.1, 5, 12, Math.PI), BLUE, [0, 1.3, 0], [0.26, 0.34, 0.26]));
  if (l.bag) trunk.push(cube(l.bag, [0.26, 0.55, 0.05], [0.12, 0.22, 0.24]), rod(l.bag, [0.02, 0.78, 0.13], [0.02, 0.62, 0.02], [0, 0, 0.85]));
  if (bag) trunk.push(cube(bag, [0, 0.76, -0.24], [0.34, 0.4, 0.2]), cube(0xffffff, [0, 0.68, -0.345], [0.2, 0.05, 0.02]));
  const arm = [rod(l.shirt, [0, -0.08, 0], [0.065, 0.2, 0.065]), rod(l.skin, [0, -0.24, 0], [0.05, 0.18, 0.05]), ball(l.skin, [0, -0.35, 0], [0.068])];
  const leg = [rod(l.legs, [0, -0.17, 0], [0.08, 0.36, 0.08]), ball(l.robot ? 0x3a4750 : 0x2a2426, [0, -0.38, 0.05], [0.085, 0.07, 0.15])];
  return { trunk: merge(trunk), arm: merge(arm), leg: merge(leg), wide: w };
}
class Person {
  constructor(look, material, bag) {
    const p = personParts(look, bag), mesh = (g, x, y) => { const m = new THREE.Mesh(g, material); m.position.set(x, y, 0); m.castShadow = true; return m; };
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.trunk = mesh(p.trunk, 0, 0);
    this.arms = [-1, 1].map(s => mesh(p.arm, s * 0.27 * p.wide, 0.9));
    this.legs = [-1, 1].map(s => mesh(p.leg, s * 0.1 * p.wide, 0.45));
    this.body.add(this.trunk, ...this.arms, ...this.legs);
    this.group.add(this.body);
  }
  walk(step, amp, time) {
    const s = Math.sin(step * 3.1) * amp;
    this.legs[0].rotation.x = s * 0.95;
    this.legs[1].rotation.x = -s * 0.95;
    this.arms[0].rotation.set(-s * 0.8 - 0.1, 0, -0.18);
    this.arms[1].rotation.set(s * 0.8 - 0.1, 0, 0.18);
    this.body.position.y = Math.abs(Math.cos(step * 3.1)) * 0.07 * amp;
    this.body.rotation.set(0.13 * amp, 0, 0);
    this.trunk.scale.y = 1 + Math.sin(time * 2.6) * 0.008;
  }
  // Sitting on the ground, a little dizzy.
  sit(time) {
    this.legs[0].rotation.x = this.legs[1].rotation.x = -1.45;
    this.arms[0].rotation.set(0.4, 0, -0.5);
    this.arms[1].rotation.set(0.4, 0, 0.5);
    this.body.position.y = -0.38;
    this.body.rotation.set(-0.1, 0, Math.sin(time * 3) * 0.12);
  }
}
const CHILDREN = [
  { skin: 0xf0c3a0, hair: 'tail', tint: 0xc9762b, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 }, { skin: 0x7a4a2e, hair: 'big', tint: 0x241816, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 },
  { skin: 0xc98d62, hair: 'short', tint: 0x231a18, shirt: 0xc23b4a, legs: 0x3a4258, glasses: true }, { skin: 0xf3d0b5, hair: 'short', tint: 0xe0b45a, shirt: 0xc23b4a, legs: 0x3a4258 },
  { skin: 0x9c6440, hair: 'puffs', tint: 0x1d1514, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.92 }, { skin: 0xe8b48e, hair: 'bun', tint: 0x4a2c1c, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 },
];
const BAGS = [0x2f9ad0, 0xf0a51f, 0x7a4fc0, 0x3fa05a, 0xe06a9a, 0x30b5a5];

// The school bus: 9.4 long, 2.9 wide, with its nose towards +x. The door is on the side of the viewer.
const WINDOWS = [-3.75, -2.65, -1.55, -0.45, 0.65, 1.75];
function busShape() {
  const Y = 0xffb70f, D = 0xe59a06, parts = [];
  parts.push(cube(Y, [-0.95, 1.35, 0], [7.4, 1.75, 2.7]), cube(Y, [-0.95, 2.28, 0], [7.3, 0.2, 2.5]), cube(0xfff4d6, [-0.95, 2.4, 0], [7, 0.1, 2.2]), cube(D, [-0.95, 0.5, 0], [7.42, 0.18, 2.74]));
  // Nose, windscreen and grille.
  parts.push(cube(Y, [3.4, 0.98, 0], [1.7, 0.95, 2.1]), ball(Y, [4.1, 1.05, 0], [0.5, 0.45, 1.02]), cube(INK, [4.5, 0.85, 0], [0.12, 0.5, 1.1]), [0.7, 0.85, 1].map(y => cube(STEEL, [4.56, y, 0], [0.04, 0.05, 1])), cube(INK, [4.52, 0.42, 0], [0.24, 0.22, 2.5]), cube(INK, [-4.68, 0.42, 0], [0.16, 0.22, 2.6]));
  parts.push([-1, 1].map(s => [part(BALL, 0xfff6cc, [4.42, 0.92, s * 0.8], [0.12, 0.17, 0.17]), cube(D, [3.35, 0.72, s * 1.08], [1.2, 0.5, 0.36]), rod(INK, [2.95, 1.75, s * 1.5], [0.02, 0.4, 0.02], [s * -0.7, 0, 0]), cube(INK, [2.98, 1.92, s * 1.65], [0.06, 0.32, 0.2])]));
  parts.push(cube(0x24384a, [2.77, 1.75, 0], [0.06, 0.72, 2.3]), cube(0x7fb4d0, [2.8, 1.85, -0.5], [0.04, 0.4, 0.5], [0.3, 0, 0]));
  // Black lines and windows along both sides, with panes for the children to look out of.
  parts.push([-1, 1].map(s => [[0.82, 1.18].map(y => cube(INK, [-0.95, y, s * 1.355], [7.36, 0.07, 0.03])), WINDOWS.map(x => (s > 0 && x > 1.7 ? [] : cube(0x2a4256, [x, 1.72, s * 1.355], [0.92, 0.62, 0.03])))]));
  parts.push(cube(0x24384a, [1.95, 1.35, 1.36], [0.85, 1.45, 0.04]), cube(Y, [1.95, 1.35, 1.38], [0.06, 1.45, 0.04]), cube(0x24384a, [-4.66, 1.7, 0], [0.04, 0.6, 1.9]));
  // Lamps on the roof, and the hatch.
  parts.push([-1, 1].flatMap(s => [2.4, -4.3].map(x => [ball(RED, [x, 2.42, s * 0.95], [0.14, 0.13, 0.14]), ball(0xffa01f, [x, 2.42, s * 0.6], [0.12, 0.11, 0.12])])), cube(0xd9ccb0, [0.8, 2.47, 0], [0.8, 0.07, 0.8]));
  // The stop sign on its arm, on the far side.
  parts.push(rod(INK, [1.4, 1.1, -1.5], [0.03, 0.4, 0.03], LIE), part(OCT, RED, [1.4, 1.1, -1.75], [0.28, 0.05, 0.28], [Math.PI / 2, 0.393, Math.PI / 2]));
  return merge(parts);
}
const wheelShape = () => merge([part(new THREE.CylinderGeometry(1, 1, 1, 20), 0x26262b, [0, 0, 0], [0.5, 0.34, 0.5], LIE), rod(0xd6dde2, [0, 0, 0.02], [0.27, 0.36, 0.27], LIE), rod(0x59636d, [0, 0, 0.05], [0.1, 0.36, 0.1], LIE)]);

// ---- the street ----
// What each route looks like. `fall` is what comes down from the sky.
const PLACES = [
  { grass: '#7fae4b', dark: '#6a9a3d', light: '#96c35c', road: '#5c5f68', leaf: [0x4f8f3a, 0x63a545, 0x3f7d38], sun: 0xfff1d0, power: 3.1, sky: 0xbfdcff, ground: 0x6d8a4a, fill: 1.35, back: 0x9fd0f0 },
  { grass: '#5f8f56', dark: '#4f7f4a', light: '#6f9f62', road: '#474c57', leaf: [0x3c7440, 0x4b8748, 0x33663c], sun: 0xd4e0f0, power: 1.7, sky: 0xb4c4d8, ground: 0x55705a, fill: 1.9, back: 0x8fa3b5, fall: 'rain', wet: true },
  { grass: '#a59a4a', dark: '#90843c', light: '#bdb05e', road: '#5d5a5c', leaf: [0xd9822b, 0xc75a26, 0xe0ac38], sun: 0xffdfae, power: 2.9, sky: 0xd9d0c4, ground: 0x8a7440, fill: 1.35, back: 0xe0c79c, fall: 'leaf' },
  { grass: '#e4ecf4', dark: '#d2deeb', light: '#f6faff', road: '#7d8794', leaf: [0xdfe9f3, 0xf3f8fd, 0x5b7d6a], sun: 0xfff3e2, power: 2.3, sky: 0xcfe0f4, ground: 0xb4c4d8, fill: 1.5, back: 0xcddff0, fall: 'snow', snow: true },
  { grass: '#3f6a55', dark: '#345b4a', light: '#4d7b62', road: '#3d4256', leaf: [0x2c5a48, 0x376b52, 0x244a40], sun: 0xc3d0ff, power: 2.2, sky: 0x9fb0e0, ground: 0x4a5a6c, fill: 2.1, back: 0x1c2747, night: true },
];
const GROUND = [60, 46], ROAD = 5.2;
function groundPicture(place, chance) {
  const W = 2048, k = W / GROUND[0], H = Math.round(GROUND[1] * k), canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d'), r = chance.fraction, X = x => (x + GROUND[0] / 2) * k, Z = z => (z + GROUND[1] / 2) * k;
  const rect = (color, x, z, w, h) => { c.fillStyle = color; c.fillRect(X(x), Z(z), w * k, h * k); };
  c.fillStyle = place.grass;
  c.fillRect(0, 0, W, H);
  // Large soft patches, then blades.
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, s = 60 + r() * 150, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, (i % 2 ? place.dark : place.light) + '88'); g.addColorStop(1, (i % 2 ? place.dark : place.light) + '00'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); }
  c.lineWidth = 1.6;
  for (let i = 0; i < 15000; i++) { const x = r() * W, y = r() * H; c.strokeStyle = (i % 2 ? place.dark : place.light) + (i % 3 ? '99' : 'dd'); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7); c.stroke(); }
  if (!place.snow) for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H; c.fillStyle = ['#ffffff', '#ffe27a', '#f7b4cf'][i % 3]; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.57) * 2.4, y + Math.sin(j * 1.57) * 2.4, 1.9, 0, 7); c.fill(); } }
  // Pavement, kerbs and road.
  for (const s of [-1, 1]) {
    const z = s > 0 ? ROAD : -ROAD - 1.8;
    rect(place.snow ? '#d9e0e8' : place.night ? '#6a7084' : '#b9b4a8', -30, z, 60, 1.8);
    for (let x = -30; x < 30; x += 1.2) { rect(`rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`, x, z, 1.2, 1.8); rect('rgba(0,0,0,0.16)', x, z, 0.035, 1.8); }
    rect('rgba(0,0,0,0.16)', -30, z + 0.9, 60, 0.035);
    rect(place.snow ? '#aeb8c4' : place.night ? '#8a90a6' : '#d7d2c6', -30, s > 0 ? z : z + 1.58, 60, 0.22);
  }
  rect(place.road, -30, -ROAD, 60, ROAD * 2);
  for (let i = 0; i < 16000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.1)'; c.fillRect(r() * W, Z(-ROAD) + r() * ROAD * 2 * k, 2.2, 2.2); }
  for (let i = 0; i < 26; i++) { const x = r() * W, y = Z(-ROAD) + r() * ROAD * 2 * k, s = 40 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, place.wet ? 'rgba(170,195,225,0.3)' : place.snow ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.beginPath(); c.rect(0, Z(-ROAD), W, ROAD * 2 * k); c.clip(); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); c.restore(); }
  // Cracks, a drain, white lines, and crossings.
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 12; i++) { let x = r() * W, y = Z(-ROAD) + r() * ROAD * 2 * k; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) c.lineTo(x += (r() - 0.5) * 40, y = clamp(y + (r() - 0.5) * 30, Z(-ROAD), Z(ROAD))); c.stroke(); }
  const line = place.night ? '#c6cbe0' : '#f1efe6';
  for (let x = -29; x < 30; x += 3) if (Math.abs(x + 0.8) > 6.3 && Math.abs(Math.abs(x + 0.8) - 12) > 2) rect(line, x, -0.09, 1.6, 0.18);
  for (const x of [-13.4, 10.6]) for (let i = 0; i < 9; i++) rect(line, x, -ROAD + 0.25 + i * 1.12, 2.8, 0.6);
  // The bay the bus stands in.
  c.strokeStyle = '#ffce2e';
  c.lineWidth = 0.13 * k;
  c.setLineDash([0.7 * k, 0.35 * k]);
  c.strokeRect(X(-5.9), Z(-2.7), 11.8 * k, 5.4 * k);
  c.setLineDash([]);
  c.fillStyle = '#ffce2e';
  c.font = `800 ${0.85 * k}px "Arial Black", Arial, sans-serif`;
  c.textAlign = 'center';
  c.fillText('SCHOOL  BUS', X(0), Z(3.7));
  // Paths over the grass, and hopscotch in chalk.
  for (const s of [-1, 1]) for (const x of [-0.9]) { rect(place.snow ? '#cdd6e0' : place.night ? '#5b6278' : '#cdbf9f', x, s > 0 ? ROAD + 1.8 : -23, 1.8, 23 - ROAD - 1.8); for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.14)'; c.fillRect(X(x) + r() * 1.75 * k, Z(s > 0 ? ROAD + 1.8 + r() * 15 : -7 - r() * 15), 4, 3); } }
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) for (const o of i % 2 ? [-0.36, 0.36] : [0]) c.strokeRect(X(5 + i * 0.7), Z(6.1 + o - 0.33), 0.66 * k, 0.66 * k);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
// Everything that stands round the edge, as one shape.
function sceneryShape(place, chance) {
  const parts = [], r = chance.fraction, leaf = () => place.leaf[chance.upTo(3)], snow = 0xf6faff;
  const tree = (x, z, s) => {
    parts.push(rod(0x6d4a30, [x, 0.9 * s, z], [0.2 * s, 1.8 * s, 0.2 * s]));
    for (const [dx, y, dz, w] of [[0, 2.5, 0, 1.15], [0.6, 2.1, 0.3, 0.8], [-0.6, 2.2, -0.2, 0.85], [0.1, 3.2, -0.1, 0.8], [-0.2, 2, 0.6, 0.7]]) parts.push(part(CRUMB, leaf(), [x + dx * s, y * s, z + dz * s], [w * s, w * 0.9 * s, w * s], [r() * 3, r() * 3, 0]));
    if (place.snow) parts.push(part(LOW, snow, [x, 3.55 * s, z], [0.75 * s, 0.35 * s, 0.75 * s]));
  };
  const hedge = (x, z, w, d) => { parts.push(cube(leaf(), [x, 0.42, z], [w, 0.84, d])); for (let i = 0; i < 3; i++) parts.push(part(CRUMB, leaf(), [x + (r() - 0.5) * w * 0.8, 0.75 + r() * 0.15, z + (r() - 0.5) * d * 0.4], [0.5, 0.32, 0.45], [r() * 3, r() * 3, 0])); if (place.snow) parts.push(cube(snow, [x, 0.9, z], [w * 0.98, 0.14, d * 0.9])); };
  for (let x = -21; x <= 21; x += 2) for (const s of [-1, 1]) if (Math.abs(x) > 1) hedge(x, s * (ARENA.h + 1.3), 2.02, 0.9);
  for (let z = -13; z <= 13; z += 2) for (const s of [-1, 1]) if (Math.abs(z) > ROAD + 1.6) hedge(s * (ARENA.w + 1.4), z, 0.9, 2.02);
  for (let i = 0; i < 14; i++) tree(-25 + i * 3.8 + r(), -ARENA.h - 3.4 - r() * 1.6, 0.9 + r() * 0.4);
  for (const s of [-1, 1]) for (const z of [-11.5, -8.5, 8.5, 11.5]) tree(s * (ARENA.w + 3.6 + r() * 1.5), z + r(), 0.8 + r() * 0.35);
  // Houses behind the trees.
  [[-21, 0xd98a6a, 0x8a4038], [-12.5, 0xe8d3a8, 0x5f6b78], [-5, 0x9cc0d4, 0x7a4a3a], [5.5, 0xf0e2c8, 0xa04a34], [13.5, 0xb9cf9a, 0x5a5f74], [22, 0xe0a0a4, 0x6d4a3a]].forEach(([x, wall, roof]) => {
    const z = -ARENA.h - 7.6, glass = place.night ? 0xffd98a : 0x6b8fa8;
    parts.push(cube(wall, [x, 1.7, z], [5.6, 3.4, 4]), part(new THREE.CylinderGeometry(1, 1, 1, 3), place.snow ? snow : roof, [x, 4.1, z], [2.7, 6.1, 1.6], [Math.PI / 2, Math.PI / 2, 0]), cube(0x8a5a4a, [x + 1.6, 5.2, z], [0.6, 1.4, 0.6]), cube(roof, [x, 1.05, z + 2.02], [0.95, 2.1, 0.08]));
    for (const [dx, y] of [[-1.8, 1.3], [1.8, 1.3], [-1.6, 2.75], [0, 2.75], [1.6, 2.75]]) parts.push(cube(WHITE, [x + dx, y, z + 2.01], [1.05, 0.95, 0.06]), cube(glass, [x + dx, y, z + 2.04], [0.87, 0.77, 0.06]));
  });
  // Bus stops, where children wait, and lamps.
  for (const [x, z] of SPOTS) parts.push(rod(0x59636d, [x + 0.9, 1, z - 0.5], [0.05, 2, 0.05]), cube(BLUE, [x + 0.9, 2, z - 0.47], [0.62, 0.62, 0.06]), cube(WHITE, [x + 0.9, 2, z - 0.43], [0.4, 0.24, 0.02]), cube(BLUE, [x + 0.9, 1.94, z - 0.42], [0.32, 0.05, 0.02]));
  for (const x of [-16, -8, 8, 16]) for (const s of [-1, 1]) { const z = s * (ROAD + 1.5); if (s < 0) parts.push(rod(0x3c4650, [x, 1.7, z], [0.06, 3.4, 0.06]), cube(0x3c4650, [x, 3.4, z + 0.35], [0.08, 0.08, 0.8]), ball(place.night ? 0xfff2b0 : 0xf2f0e2, [x, 3.32, z + 0.7], [0.2, 0.1, 0.24])); }
  parts.push(rod(0x9c2f2a, [-3.4, 0.6, ROAD + 1.3], [0.24, 1.2, 0.24]), ball(0x9c2f2a, [-3.4, 1.2, ROAD + 1.3], [0.27, 0.14, 0.27]), cube(INK, [-3.4, 0.95, ROAD + 1.55], [0.24, 0.05, 0.04]));
  return merge(parts);
}
