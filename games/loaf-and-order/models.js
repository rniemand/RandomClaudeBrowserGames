// The shapes of Loaf and Order, all built in code. Buns and tools stand on y = 0 and face +z. Finds have their middle at 0.

const LOW = new THREE.SphereGeometry(1, 9, 6), TINY = new THREE.SphereGeometry(1, 5, 4), HOOP = new THREE.TorusGeometry(1, 0.42, 6, 12), THIN = new THREE.TorusGeometry(1, 0.14, 5, 16), LUMP = new THREE.IcosahedronGeometry(1, 0), PIPE = new THREE.CylinderGeometry(1, 1, 1, 9);
const cube = (color, at, size, turn) => part(BOX, color, at, size, turn), blob = (color, at, size, turn) => part(LOW, color, at, size, turn), dot = (color, at, size, turn) => part(TINY, color, at, size, turn);
const rod = (color, at, size, turn) => part(PIPE, color, at, size, turn), cone = (color, at, size, turn) => part(SPIKE, color, at, size, turn), hoop = (color, at, size, turn) => part(HOOP, color, at, size, turn), ring = (color, at, size, turn) => part(THIN, color, at, size, turn), lump = (color, at, size, turn) => part(LUMP, color, at, size, turn);
const merge = parts => THREE.mergeGeometries(parts.flat(9));
const LIE = [Math.PI / 2, 0, 0], ACROSS = [0, 0, Math.PI / 2];
const INK = 0x2a1a20, WHITE = 0xffffff, STEEL = 0xb9c4cf, DARK = 0x3b3f4a, WOOD = 0xc08a52, RED = 0xe0483a, GOLD = 0xf0b32e, CREAM = 0xfff1cf, BLUE = 0x3f83d6, CRUST = 0xc77a34;

// ---- buns ---- White is the dough, which the crowd colours from pale to golden brown.
const face = (y, z, r, apart = 1.5) => [-1, 1].map(s => [dot(WHITE, [s * r * apart, y, z], [r, r * 1.15, r * 0.6]), dot(INK, [s * r * apart * 0.92, y, z + r * 0.45], [r * 0.52, r * 0.68, r * 0.35])]);
const feet = (w, r) => [-1, 1].map(s => dot(0xb98a5c, [s * w, r * 0.5, r * 0.3], [r, r * 0.6, r * 1.4]));
const SKIN = WHITE, SHADE = 0xe9dccb;
const BUN_SHAPES = {
  dough: () => [blob(SKIN, [0, 0.33, 0], [0.36, 0.3, 0.34]), face(0.47, 0.22, 0.1, 1.15), feet(0.15, 0.09)],
  roll: () => [blob(SKIN, [0, 0.26, 0], [0.22, 0.22, 0.33]), cube(SHADE, [0, 0.47, -0.02], [0.05, 0.03, 0.3]), face(0.38, 0.21, 0.08, 1.15), feet(0.11, 0.07)],
  cob: () => [blob(SKIN, [0, 0.58, 0], [0.76, 0.55, 0.72]), [-0.22, 0, 0.22].map(x => cube(SHADE, [x, 1.1, -0.05], [0.07, 0.06, 0.7 - Math.abs(x)])), face(0.86, 0.52, 0.16, 1.4), feet(0.32, 0.15)],
  crusty: () => [lump(0xe2a765, [0, 0.42, 0], [0.45, 0.42, 0.43]), cube(0xfff3dc, [0, 0.8, 0], [0.6, 0.05, 0.08], [0, 0.7, 0]), cube(0xfff3dc, [0, 0.8, 0], [0.6, 0.05, 0.08], [0, -0.7, 0]), face(0.58, 0.3, 0.1, 1.3), feet(0.18, 0.1)],
  doughnut: () => [hoop(SKIN, [0, 0.46, 0], [0.36, 0.36, 0.42]), hoop(0xff8fb8, [0, 0.47, 0.04], [0.36, 0.36, 0.4]), [0, 1, 2, 3, 4].map(i => cube([0xffe14a, 0x6fd0ff, WHITE][i % 3], [Math.sin(i * 1.26) * 0.37, 0.47 + Math.cos(i * 1.26) * 0.37, 0.22], [0.04, 0.1, 0.03], [0, 0, i])), face(0.83, 0.2, 0.1, 1.2), feet(0.16, 0.09)],
  hole: () => [blob(SKIN, [0, 0.22, 0], [0.22, 0.21, 0.22]), dot(0xff8fb8, [0, 0.33, 0], [0.17, 0.11, 0.17]), face(0.3, 0.14, 0.065, 1.2)],
  pretzel: () => [hoop(SKIN, [-0.19, 0.5, 0], [0.19, 0.24, 0.24]), hoop(SKIN, [0.19, 0.5, 0], [0.19, 0.24, 0.24]), rod(SKIN, [0, 0.22, 0], [0.09, 0.5, 0.09], ACROSS), [[-0.2, 0.76], [0.2, 0.76], [0, 0.55]].map(([x, y]) => cube(WHITE, [x, y, 0.09], [0.06, 0.06, 0.05])), face(0.7, 0.14, 0.095, 1.5), feet(0.17, 0.09)],
  boss0: () => [blob(SKIN, [0, 1.1, 0], [1.45, 1.05, 1.3]), face(1.25, 1.1, 0.21), rod(0x2c4f9a, [0, 2.1, 0.05], [0.85, 0.34, 0.85]), rod(0x1b2f63, [0, 1.95, 0.4], [0.9, 0.08, 0.9]), dot(GOLD, [0, 2.15, 0.86], [0.17, 0.2, 0.1]), cube(0x6b4630, [0, 0.92, 1.24], [0.8, 0.13, 0.12]), feet(0.6, 0.3)],
  boss1: () => [blob(SKIN, [0, 1.75, 0], [0.72, 1.75, 0.72]), [0.9, 1.6, 2.3, 2.9].map(y => cube(SHADE, [0.1, y, -0.02], [1.2, 0.12, 1.38], [0, 0, 0.45])), face(2.4, 0.56, 0.18), cube(INK, [0, 2.42, 0.5], [1.15, 0.5, 0.14]), face(2.42, 0.6, 0.16), feet(0.36, 0.26)],
  boss2: () => [hoop(SKIN, [0, 1.35, 0], [1.05, 1.05, 1.2]), hoop(0x8a4b2a, [0, 1.38, 0.13], [1.05, 1.05, 1.12]), [...Array(12).keys()].map(i => cube([0xffe14a, 0x6fd0ff, 0xff8fb8, WHITE][i % 4], [Math.sin(i * 0.524) * 1.08, 1.38 + Math.cos(i * 0.524) * 1.08, 0.66], [0.1, 0.26, 0.08], [0, 0, i * 2])), face(2.35, 0.55, 0.19, 1.3), rod(0x35333f, [0, 2.95, 0], [0.55, 0.45, 0.55]), rod(0x35333f, [0, 2.74, 0], [0.95, 0.07, 0.95]), rod(RED, [0, 2.82, 0], [0.57, 0.12, 0.57]), feet(0.5, 0.28)],
  boss3: () => [blob(SKIN, [0, 0.95, 0], [1.4, 0.95, 1.25]), blob(SKIN, [0, 2.05, 0], [0.72, 0.6, 0.68]), face(1.15, 1.08, 0.2), [-2, -1, 0, 1, 2].map(i => dot(0xfdfaf2, [i * 0.26, 0.62 - Math.abs(i) * -0.07, 1.2 - Math.abs(i) * 0.07], [0.13])), [-1, 1].map(s => dot(0xff9fb4, [s * 0.75, 0.88, 1], [0.2, 0.14, 0.1])), feet(0.55, 0.28)],
  boss4: () => [[-2, -1, 0, 1, 2].map(i => blob(i % 2 ? SHADE : SKIN, [i * 0.52, 0.95 - Math.abs(i) * 0.16, Math.abs(i) * 0.24], [0.5, 0.92 - Math.abs(i) * 0.2, 0.82 - Math.abs(i) * 0.14])), face(1.2, 0.72, 0.19), ring(GOLD, [0.28, 1.2, 0.86], [0.27, 0.27, 0.27]), rod(INK, [0, 2.15, 0], [0.42, 0.8, 0.42]), rod(INK, [0, 1.78, 0], [0.75, 0.07, 0.75]), feet(0.45, 0.28)],
  boss5: () => [blob(SKIN, [0, 0.85, 0], [1.6, 0.85, 1.45]), blob(SKIN, [0, 1.75, 0], [1.1, 0.6, 1]), face(1.05, 1.32, 0.23), rod(GOLD, [0, 2.45, 0], [0.72, 0.4, 0.72]), [0, 1, 2, 3, 4, 5].map(i => cone(GOLD, [Math.sin(i * 1.047) * 0.6, 2.85, Math.cos(i * 1.047) * 0.6], [0.17, 0.5, 0.17])), [0, 2, 4].map(i => dot(RED, [Math.sin(i * 1.047) * 0.72, 2.45, Math.cos(i * 1.047) * 0.72], [0.12])), cube(0x8d2f4a, [0, 1, -1.25], [2, 1.5, 0.2], [0.35, 0, 0]), feet(0.65, 0.32)],
};

// ---- tools ---- [what stands still, what turns]
const knob = (x, y, z, c = INK) => dot(c, [x, y, z], [0.07]);
const TOOL_SHAPES = {
  toaster: [() => rod(DARK, [0, 0.1, 0], [0.5, 0.2, 0.5]), () => [cube(0xe8573c, [0, 0.62, 0], [1.1, 0.74, 0.72]), rod(0xe8573c, [0, 0.99, 0], [0.36, 1.1, 0.12], ACROSS), cube(STEEL, [0, 1.06, 0.14], [0.86, 0.06, 0.16]), cube(STEEL, [0, 1.06, -0.14], [0.86, 0.06, 0.16]), cube(0xd99a55, [0, 1.14, 0.14], [0.7, 0.26, 0.1]), cube(0xd99a55, [0, 1.1, -0.14], [0.7, 0.2, 0.1]), cube(INK, [0.6, 0.7, 0], [0.14, 0.1, 0.24]), face(0.62, 0.38, 0.09), knob(0.38, 0.4, 0.38)]],
  butter: [() => [cube(WOOD, [0, 0.14, 0], [1.1, 0.2, 1.1]), [-1, 1].map(s => rod(0x8a5a30, [s * 0.48, 0.22, 0.45], [0.22, 0.1, 0.22], ACROSS))], () => [[-1, 1].map(s => cube(0x9a6535, [s * 0.34, 0.55, 0], [0.12, 0.8, 0.2])), rod(STEEL, [0, 0.85, 0], [0.07, 0.86, 0.07], ACROSS), cube(WOOD, [0, 0.95, -0.25], [0.14, 0.12, 1.3], [0.5, 0, 0]), blob(STEEL, [0, 1.24, -0.78], [0.36, 0.14, 0.36]), cube(0xffe06a, [0, 1.38, -0.78], [0.36, 0.24, 0.36], [0, 0.4, 0])]],
  torch: [() => rod(DARK, [0, 0.12, 0], [0.5, 0.24, 0.5]), () => [rod(0x3a86d8, [0, 0.66, -0.25], [0.3, 0.95, 0.3]), blob(0x3a86d8, [0, 1.13, -0.25], [0.3, 0.16, 0.3]), rod(GOLD, [0, 1.25, -0.15], [0.12, 0.24, 0.12]), rod(STEEL, [0, 1.28, 0.25], [0.1, 0.8, 0.1], LIE), rod(DARK, [0, 1.28, 0.68], [0.17, 0.3, 0.17], LIE), cube(RED, [0, 0.66, 0.06], [0.34, 0.4, 0.04]), knob(0.2, 1.3, -0.15, RED)]],
  fridge: [() => rod(DARK, [0, 0.06, 0], [0.55, 0.12, 0.55]), () => [cube(0x9fe0ea, [0, 0.95, 0], [0.98, 1.7, 0.78]), cube(0xc9f3f8, [0, 1.38, 0.41], [0.9, 0.72, 0.08]), cube(0xc9f3f8, [0, 0.56, 0.41], [0.9, 0.84, 0.08]), cube(STEEL, [-0.36, 1.3, 0.5], [0.06, 0.34, 0.08]), cube(STEEL, [-0.36, 0.72, 0.5], [0.06, 0.34, 0.08]), face(1.42, 0.46, 0.09), dot(RED, [0.25, 0.7, 0.47], [0.07, 0.07, 0.03]), dot(0xffd84a, [0.1, 0.5, 0.47], [0.07, 0.07, 0.03])]],
  popcorn: [() => [rod(DARK, [0, 0.1, 0], [0.55, 0.2, 0.55]), rod(0xff8a3c, [0, 0.22, 0], [0.4, 0.06, 0.4])], () => [rod(0x4a4f5c, [0, 0.45, 0], [0.56, 0.42, 0.56]), rod(0x2b2f39, [0, 0.66, 0], [0.5, 0.03, 0.5]), cube(INK, [0, 0.55, -0.9], [0.14, 0.1, 0.8]), [[0, 0.8, 0], [0.26, 0.72, 0.1], [-0.25, 0.73, 0.14], [0.05, 0.74, -0.28], [-0.1, 0.95, 0.05], [0.16, 0.72, 0.3]].map(([x, y, z], i) => lump(i % 2 ? 0xfff3c0 : 0xffffff, [x, y, z], [0.19], [i, i * 2, 0]))]],
  pepper: [() => rod(0x7a4a28, [0, 0.1, 0], [0.5, 0.2, 0.5]), () => [rod(0x9a6035, [0, 0.45, 0], [0.34, 0.6, 0.34]), blob(0x9a6035, [0, 0.78, 0], [0.27, 0.2, 0.27]), rod(STEEL, [0, 0.94, 0], [0.26, 0.1, 0.26]), blob(0xb57a45, [0, 1.16, 0], [0.33, 0.28, 0.33]), dot(STEEL, [0, 1.48, 0], [0.09]), rod(STEEL, [0, 1.38, 0.2], [0.045, 0.5, 0.045], LIE), dot(RED, [0, 1.38, 0.47], [0.1]), face(1.18, 0.28, 0.08)]],
  pin: [() => cube(0x6d7a4a, [0, 0.16, 0], [1.1, 0.32, 1]), () => [cube(0x8d9b60, [0, 0.5, -0.25], [1.2, 0.4, 0.45]), [-1, 1].map(s => cube(0x8d9b60, [s * 0.62, 0.6, 0.15], [0.1, 0.62, 0.9])), rod(0xe0b070, [0, 0.72, 0.25], [0.25, 1, 0.25], ACROSS), [-1, 1].map(s => rod(RED, [s * 0.72, 0.72, 0.25], [0.1, 0.34, 0.1], ACROSS)), rod(0xe0b070, [0, 1.05, -0.2], [0.22, 1, 0.22], ACROSS)]],
  kettle: [() => [rod(DARK, [0, 0.08, 0], [0.55, 0.16, 0.55]), rod(0xff6a3c, [0, 0.18, 0], [0.42, 0.05, 0.42])], () => [blob(0x8f6bd8, [0, 0.66, 0], [0.56, 0.5, 0.56]), rod(0x7a55c6, [0, 1.12, 0], [0.26, 0.1, 0.26]), dot(GOLD, [0, 1.24, 0], [0.1]), rod(0x8f6bd8, [0, 0.9, 0.6], [0.12, 0.62, 0.12], [1, 0, 0]), ring(INK, [0, 1.2, 0], [0.42, 0.42, 0.42], [0, Math.PI / 2, 0]), [-1, 1].map(s => dot(WHITE, [s * 0.2, 0.78, 0.47], [0.1, 0.12, 0.06])), [-1, 1].map(s => dot(INK, [s * 0.18, 0.78, 0.52], [0.05, 0.07, 0.04]))]],
};

// ---- things in the air and on the floor ----
const SMALL_SHAPES = {
  toast: () => [cube(0xb06a2c, [0, 0, 0], [0.44, 0.4, 0.1]), blob(0xb06a2c, [0, 0.2, 0], [0.24, 0.12, 0.05]), cube(0xf3c884, [0, -0.01, 0], [0.34, 0.32, 0.13])],
  pat: () => cube(0xffe06a, [0, 0, 0], [0.6, 0.4, 0.6]),
  corn: () => [lump(0xffffff, [0, 0, 0], [0.2]), lump(0xfff0b0, [0.12, 0.1, 0.05], [0.14]), lump(0xffffff, [-0.1, 0.08, -0.08], [0.14])],
  roller: () => [rod(0xe0b070, [0, 0, 0], [0.42, 1.5, 0.42], ACROSS), [-0.3, 0.3].map(x => rod(0xc8924e, [x, 0, 0], [0.43, 0.06, 0.43], ACROSS)), [-1, 1].map(s => rod(RED, [s * 0.95, 0, 0], [0.16, 0.42, 0.16], ACROSS))],
  coin: () => [rod(0xf7b92c, [0, 0, 0], [0.22, 0.07, 0.22], LIE), rod(0xffdf7a, [0, 0, 0], [0.14, 0.09, 0.14], LIE)],
  bit: () => cube(WHITE, [0, 0, 0], [1, 1, 1]),
  puff: () => lump(WHITE, [0, 0, 0], [1]),
};
const PROP_SHAPES = {
  egg: c => blob(c.pick([0xf2d3ae, 0xfff6e6]), [0, 0.5, 0], [0.45, 0.58, 0.45], [0, 0, c.fraction()]),
  flour: () => [cube(0xf4ead2, [0, 1.1, 0], [1.9, 2.2, 1.2]), cube(BLUE, [0, 1.05, 0.02], [1.92, 0.7, 1.22]), cube(0xe3d5b4, [0, 2.3, 0], [1.6, 0.3, 0.8])],
  milk: () => [rod(0xfdfdfb, [0, 0.95, 0], [0.5, 1.9, 0.5]), cone(0xfdfdfb, [0, 2.2, 0], [0.5, 0.7, 0.5]), rod(0x59a7d8, [0, 2.5, 0], [0.25, 0.2, 0.25])],
  jam: c => [rod(c.pick([0xc2304a, 0xe58a1f, 0x6f3aa0]), [0, 0.55, 0], [0.6, 1.1, 0.6]), rod(0xfff6e4, [0, 0.6, 0], [0.61, 0.4, 0.61]), rod(c.pick([RED, BLUE, 0x58a05a]), [0, 1.2, 0], [0.65, 0.22, 0.65])],
  berry: c => [0, 1, 2].map(i => blob(c.pick([0xd8324a, 0xb9233c, 0x3d4fa8]), [Math.cos(i * 2.1) * 0.4, 0.3, Math.sin(i * 2.1) * 0.4], [0.32])),
  cloth: () => [cube(0xd85a5a, [0, 0.05, 0], [3, 0.08, 2.2]), [-1, 0, 1].map(i => cube(0xffffff, [i * 0.9, 0.08, 0], [0.3, 0.07, 2.2])), [-0.6, 0.4].map(z => cube(0xf7dcdc, [0, 0.1, z], [3, 0.06, 0.3]))],
  spoon: () => [rod(0xb9804a, [0, 0.16, 0.6], [0.13, 2.8, 0.13], LIE), blob(0xb9804a, [0, 0.16, -1.1], [0.5, 0.15, 0.7])],
  bowl: () => [blob(0x5f9fb0, [0, 0.5, 0], [1.2, 0.75, 1.2]), rod(0xfff6e8, [0, 1, 0], [1.12, 0.3, 1.12]), rod(0xf3e2b8, [0, 1.17, 0], [1, 0.02, 1])],
  biscuit: () => [rod(0xd9a25e, [0, 0.13, 0], [0.75, 0.24, 0.75]), [[0.3, 0.2], [-0.3, 0.1], [0, -0.35], [0.05, 0.1]].map(([x, z]) => dot(0x5a3320, [x, 0.27, z], [0.11, 0.06, 0.11]))],
};

// ---- lost things ---- small, drawn once as pictures
const FIND_SHAPES = {
  spoon: () => [rod(0xb9804a, [0, -0.25, 0], [0.1, 1.3, 0.1]), blob(0xb9804a, [0, 0.6, 0], [0.34, 0.45, 0.12])],
  button: () => [rod(0x4f8ad8, [0, 0, 0], [0.8, 0.2, 0.8], LIE), ring(0x2f5fa0, [0, 0, 0.1], [0.66]), [[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([x, y]) => dot(INK, [x * 0.2, y * 0.2, 0.12], [0.1]))],
  marble: () => [part(BALL, 0x49b8d8, [0, 0, 0], [0.72]), blob(0xffe14a, [0.1, 0.05, 0.5], [0.25, 0.5, 0.25], [0, 0, 0.6]), dot(WHITE, [-0.3, 0.35, 0.56], [0.13])],
  whistle: () => [rod(STEEL, [-0.15, -0.1, 0], [0.48, 0.5, 0.48], LIE), cube(STEEL, [0.4, 0.22, 0], [0.9, 0.32, 0.46]), dot(INK, [-0.15, -0.1, 0.28], [0.2, 0.2, 0.05]), ring(RED, [-0.65, 0.35, 0], [0.22])],
  sock: () => [rod(0xe8573c, [-0.15, 0.3, 0], [0.3, 1, 0.3]), blob(0xe8573c, [0.15, -0.4, 0], [0.6, 0.3, 0.3]), rod(WHITE, [-0.15, 0.68, 0], [0.33, 0.2, 0.33]), dot(WHITE, [0.55, -0.42, 0], [0.24, 0.24, 0.26])],
  spring: () => [0, 1, 2, 3, 4].map(i => ring(STEEL, [0, -0.6 + i * 0.3, 0], [0.45], [1.35, 0.15, 0])),
  comb: () => [cube(0xd9622c, [0, 0.35, 0], [1.5, 0.35, 0.14]), [...Array(8).keys()].map(i => cube(0xd9622c, [-0.66 + i * 0.19, -0.1, 0], [0.08, 0.7, 0.1]))],
  shoelace: () => [ring(0xff5fa0, [-0.35, 0.15, 0], [0.4, 0.3, 0.6], [0, 0, 0.4]), ring(0xff5fa0, [0.35, 0.15, 0], [0.4, 0.3, 0.6], [0, 0, -0.4]), dot(0xe0387e, [0, 0.02, 0.05], [0.17]), [-1, 1].map(s => rod(0xff5fa0, [s * 0.25, -0.45, 0], [0.06, 0.8, 0.06], [0, 0, s * 0.5]))],
  tooth: () => [blob(0xfffbee, [0, 0.2, 0], [0.55, 0.5, 0.4]), [-1, 1].map(s => cone(0xfffbee, [s * 0.27, -0.4, 0], [0.22, 0.8, 0.22], [Math.PI, 0, 0])), dot(GOLD, [0.2, 0.45, 0.3], [0.13])],
  glasses: () => [[-1, 1].map(s => [ring(0x8a3a5a, [s * 0.46, 0, 0], [0.4]), rod(0xbfe6f2, [s * 0.46, 0, 0], [0.37, 0.03, 0.37], LIE)]), cube(0x8a3a5a, [0, 0.08, 0], [0.2, 0.08, 0.08])],
  match: () => [cube(0xe8c48a, [0, -0.15, 0], [0.15, 1.4, 0.15], [0, 0, -0.5]), dot(RED, [0.4, 0.58, 0], [0.19, 0.24, 0.19])],
  signet: () => [ring(GOLD, [0, -0.15, 0], [0.55, 0.55, 0.9]), lump(0xffa8d0, [0, 0.55, 0], [0.34])],
  letter: () => [cube(0xfdf3dc, [0, 0, 0], [1.5, 1, 0.08], [0, 0, 0.1]), cube(0xe5d3ac, [-0.33, 0.24, 0.05], [0.9, 0.05, 0.03], [0, 0, -0.5]), cube(0xe5d3ac, [0.33, 0.3, 0.05], [0.9, 0.05, 0.03], [0, 0, 0.7]), dot(RED, [0, 0.05, 0.08], [0.16])],
  thermometer: () => [rod(0xf2f8fb, [0, 0.2, 0], [0.16, 1.3, 0.16]), rod(RED, [0, 0, 0.1], [0.07, 0.9, 0.1]), part(BALL, RED, [0, -0.6, 0], [0.28])],
  magnet: () => [ring(RED, [0, 0.1, 0], [0.5, 0.55, 1.4]), cube(0xfff8ee, [0, -0.45, 0], [0.7, 0.55, 0.5]), cube(RED, [-0.5, -0.25, 0], [0.22, 0.6, 0.25]), cube(RED, [0.5, -0.25, 0], [0.22, 0.6, 0.25]), [-1, 1].map(s => cube(STEEL, [s * 0.5, -0.65, 0], [0.24, 0.24, 0.27]))],
  locket: () => [blob(GOLD, [0, -0.2, 0], [0.5, 0.56, 0.2]), dot(0xff7fa0, [0, -0.2, 0.17], [0.22, 0.24, 0.08]), ring(GOLD, [0, 0.55, 0], [0.5, 0.35, 0.4])],
  kernel: () => [cone(0xf2a72c, [0, -0.25, 0], [0.5, 0.9, 0.4], [Math.PI, 0, 0]), blob(0xffc83c, [0, 0.25, 0], [0.5, 0.4, 0.4]), face(0.2, 0.36, 0.1)],
  hanky: () => [cube(0xd23f4f, [0, 0, 0], [1.2, 1.2, 0.08], [0, 0, 0.78]), [[0, 0], [0.35, 0.2], [-0.35, 0.2], [0, 0.5], [0.05, -0.45], [-0.3, -0.2], [0.35, -0.2]].map(([x, y]) => dot(WHITE, [x, y, 0.06], [0.09, 0.09, 0.03]))],
  glove: () => [blob(0x58a05a, [0.05, 0.25, 0], [0.45, 0.6, 0.2]), blob(0x58a05a, [-0.48, 0, 0], [0.18, 0.36, 0.17], [0, 0, 0.6]), cube(0xfff1cf, [0.05, -0.5, 0], [0.8, 0.4, 0.36])],
  monocle: () => [ring(GOLD, [-0.1, 0.2, 0], [0.5]), rod(0xcfeef5, [-0.1, 0.2, 0], [0.46, 0.03, 0.46], LIE), [0, 1, 2, 3, 4].map(i => dot(GOLD, [0.35 + i * 0.08, -0.25 - i * 0.16, 0], [0.07]))],
  watch: () => [rod(GOLD, [0, -0.1, 0], [0.66, 0.2, 0.66], LIE), rod(0xfffdf4, [0, -0.1, 0.05], [0.55, 0.16, 0.55], LIE), cube(INK, [0, 0.08, 0.16], [0.07, 0.36, 0.04]), cube(INK, [0.13, -0.1, 0.16], [0.28, 0.07, 0.04]), rod(GOLD, [0, 0.68, 0], [0.1, 0.2, 0.1]), ring(GOLD, [0, 0.85, 0], [0.16])],
  bell: () => [blob(GOLD, [0, -0.1, 0], [0.7, 0.6, 0.7]), rod(0x8a5a30, [0, -0.45, 0], [0.8, 0.2, 0.8]), dot(0xfff1b0, [0, 0.55, 0], [0.13])],
  compass: () => [rod(0xb5763a, [0, 0, 0], [0.78, 0.2, 0.78], LIE), rod(0xfff6dc, [0, 0, 0.04], [0.62, 0.17, 0.62], LIE), cone(RED, [0.14, 0.17, 0.16], [0.12, 0.5, 0.05], [0, 0, -0.7]), cone(BLUE, [-0.14, -0.17, 0.16], [0.12, 0.5, 0.05], [0, 0, 2.44])],
  crown: () => [rod(GOLD, [0, -0.3, 0], [0.72, 0.45, 0.72]), [0, 1, 2, 3, 4, 5].map(i => cone(GOLD, [Math.sin(i * 1.047) * 0.6, 0.15, Math.cos(i * 1.047) * 0.6], [0.2, 0.6, 0.2])), [-1, 0, 1].map(i => dot([RED, BLUE, 0x58a05a][i + 1], [i * 0.4, -0.3, 0.66 - Math.abs(i) * 0.1], [0.12]))],
};

// Draws tools, buns and finds once each and returns their pictures by id.
function takePictures(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30), pics = {}, material = new THREE.MeshLambertMaterial({ vertexColors: true }), sun = new THREE.DirectionalLight(0xfff2dd, 3.2), size = new THREE.Vector3(), middle = new THREE.Vector3(), box = new THREE.Box3();
  sun.position.set(2, 4, 4);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xa890a0, 2));
  renderer.setPixelRatio(1);
  renderer.setClearColor(0, 0);
  renderer.setSize(112, 112, false);
  const snap = (id, parts, yaw = 0.5, high = 0.45) => {
    const mesh = new THREE.Mesh(merge([parts]), material);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    box.setFromObject(mesh).getCenter(middle);
    const far = box.getSize(size).length() / 2 / Math.tan(0.2443) * 0.92;
    camera.position.set(middle.x, middle.y + Math.sin(high) * far, middle.z + Math.cos(high) * far);
    camera.lookAt(middle);
    renderer.render(scene, camera);
    pics[id] = renderer.domElement.toDataURL();
    scene.remove(mesh);
    mesh.geometry.dispose();
  };
  for (const id in TOOL_SHAPES) snap(id, TOOL_SHAPES[id].map(f => f()));
  const baked = parts => { const g = merge([parts]), c = g.attributes.color; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.99 && c.getY(i) > 0.99 && c.getZ(i) > 0.99) c.setXYZ(i, 1, 0.84, 0.6); return g; };
  for (const id in BUN_SHAPES) snap(`bun-${id}`, baked(BUN_SHAPES[id]()), 0.35, 0.3);
  for (const id in FIND_SHAPES) snap(`find-${id}`, FIND_SHAPES[id](), 0.25, 0.25);
  material.dispose();
  return pics;
}

// ---- the kitchen ----
const PLACES = [
  { top: '#8a5a3a', line: '#744829', kind: 'wood', back: 0x3b2530, sky: 0xffe9d2, ground: 0x7a4a5a, rim: 0xe9eef5, wall: 0x7f8da3, floor: 0x3d4454 },
  { top: '#3f6f78', line: '#4b8089', kind: 'check', back: 0x1d3540, sky: 0xe6f6ff, ground: 0x3d5f70, rim: 0xffd9a8, wall: 0xa0664a, floor: 0x46303a },
  { top: '#c9a2a8', line: '#dcbcc0', kind: 'check', back: 0x5c3947, sky: 0xffeef0, ground: 0x8a5a6a, rim: 0xffffff, wall: 0x5b8fb5, floor: 0x2f4560 },
  { top: '#5a3f6e', line: '#6a4d80', kind: 'wood', back: 0x2a1d3b, sky: 0xffe6fa, ground: 0x5b3f78, rim: 0xffb3c6, wall: 0xc44f6b, floor: 0x54263a },
  { top: '#3c6b46', line: '#4a7f55', kind: 'check', back: 0x1b3524, sky: 0xfff4d8, ground: 0x3f6b4a, rim: 0xffe0a0, wall: 0xa9773c, floor: 0x4a3322 },
  { top: '#2d3a66', line: '#37477a', kind: 'wood', back: 0x141a38, sky: 0xe4ebff, ground: 0x3c4a86, rim: 0xffe58a, wall: 0x8a7cc4, floor: 0x2e2a52 },
];
const tablePicture = p => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), chance = dice(5);
  c.width = c.height = 256;
  g.fillStyle = p.top;
  g.fillRect(0, 0, 256, 256);
  if (p.kind === 'wood') {
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.12 + chance.fraction() * 0.25; g.fillStyle = p.line; g.fillRect(0, i * 64, 256, 64); g.globalAlpha = 0.9; g.fillRect(0, i * 64, 256, 3); g.globalAlpha = 0.4; for (let k = 0; k < 7; k++) g.fillRect(chance.upTo(200), i * 64 + 6 + chance.upTo(54), 30 + chance.upTo(90), 2); }
  } else { g.fillStyle = p.line; g.globalAlpha = 0.75; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 9, 1 / 9);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const outline = (loop, out = 0) => loop.map(p => new THREE.Vector2(p.x + p.nx * out, -(p.z + p.nz * out)));
// A band that runs along the rim through `section`, a list of [outwards, height].
const band = (loop, section, color) => {
  const at = [], n = loop.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < section.length - 1; k++) {
    const P = (j, s) => { const p = loop[j % n], [o, y] = section[s]; return [p.x + p.nx * o, y, p.z + p.nz * o]; }, a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1);
    at.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(), { r, g: green, b } = new THREE.Color(color), colors = new Float32Array(at.length);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, green, b], i);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
};
const flatten = (loop, y, color, out = 0, holes = []) => {
  const s = new THREE.Shape(outline(loop, out));
  for (const h of holes) s.holes.push(new THREE.Path(outline(h, out)));
  return part(new THREE.ShapeGeometry(s), color, [0, y, 0], [1], [-Math.PI / 2, 0, 0]);
};
// Everything in a tin that never moves, and what lies round about it.
function buildPlace(index) {
  const tray = trayOf(index), p = PLACES[index], group = new THREE.Group(), solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), [outer, ...islands] = tray.loops;
  const add = (g, material = solid, cast = false) => { const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = cast; group.add(m); return m; };
  const big = new THREE.Shape([[-70, -70], [70, -70], [70, 70], [-70, 70]].map(([x, y]) => new THREE.Vector2(x, y)));
  big.holes.push(new THREE.Path(outline(outer, 0.1)));
  const top = new THREE.MeshLambertMaterial({ map: tablePicture(p) });
  add(new THREE.ShapeGeometry(big).rotateX(-Math.PI / 2), top);
  const lip = [[0.34, 0], [0.3, 0.2], [0.05, 0.26], [-0.12, 0.16], [-0.12, -0.1]], parts = [flatten(outer, -DEPTH, p.floor, 0.1)];
  for (const l of tray.loops) parts.push(band(l, [[-0.05, 0.1], [-0.32, -DEPTH]], p.wall), band(l, lip, p.rim));
  for (const l of islands) parts.push(flatten([...l].reverse(), 0.02, p.rim, 0.2));
  const steep = Math.hypot(BOARD.length, DEPTH), lean = Math.atan2(DEPTH, BOARD.length);
  tray.boards.forEach((b, i) => {
    const yaw = Math.atan2(b.nx, b.nz), at = (along, side, up) => { const y = -DEPTH + along * Math.sin(lean) + up * Math.cos(lean), a = BOARD.length - along * Math.cos(lean) + up * Math.sin(lean); return [b.x - b.nx * a + b.nz * side, y, b.z - b.nz * a - b.nx * side]; };
    const slab = (color, along, side, up, size, turn = 0) => { const g = part(BOX, color, [0, 0, 0], size, [0, turn, 0]), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; o.rotation.set(-lean, yaw, 0); o.position.set(...at(along, side, up)); o.updateMatrix(); return g.applyMatrix4(o.matrix); };
    const tone = [0xd99a5b, 0xe0a768, 0xcf8f52][i % 3];
    parts.push(slab(tone, steep / 2, 0, -0.1, [BOARD.width, 0.2, steep + 0.5]));
    for (const s of [-1, 1]) parts.push(slab(0xb0713a, steep / 2, s * (BOARD.width / 2 - 0.08), 0.03, [0.16, 0.14, steep + 0.5]));
    for (const k of [0.25, 0.5, 0.75]) for (const s of [-1, 1]) parts.push(slab(0xfff0cf, steep * k, s * 0.36, 0.015, [1, 0.04, 0.22], s * 0.7));
  });
  for (const [x, z] of tray.tin.bubbles) parts.push(blob(0xf6e6c2, [x, -DEPTH, z], [1.45, 0.16, 1.45]), blob(0xffe9b8, [x, -DEPTH + 0.05, z], [1.1, 0.18, 1.1]));
  // Things on the worktop, kept clear of the rim.
  const chance = dice(index * 31 + 9), kinds = Object.keys(PROP_SHAPES), taken = [], props = [];
  for (let n = 0; n < 260 && taken.length < 26; n++) {
    const x = (chance.fraction() - 0.5) * 62, z = (chance.fraction() - 0.5) * 54, f = tray.tin.shape(x, z);
    if (f < 4.4 || taken.some(t => len(t[0] - x, t[1] - z) < 4.4)) continue;
    taken.push([x, z]);
    const g = merge([PROP_SHAPES[kinds[taken.length % kinds.length]](chance)]), o = new THREE.Object3D();
    o.position.set(x, 0, z);
    o.rotation.y = chance.fraction() * 6.28;
    o.scale.setScalar(1.15);
    o.updateMatrix();
    props.push(g.applyMatrix4(o.matrix));
  }
  add(merge(parts.map(g => { if (!g.index) { g.deleteAttribute('uv'); return g; } return g; })));
  add(merge(props), solid, true);
  return group;
}
