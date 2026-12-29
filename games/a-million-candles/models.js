// Everything built from simple shapes: the characters, Gramps, tools, wagons, carts, jellies. They face +z and stand on y = 0.

const INK = 0x3b1d2b;
const CAPSULE = new THREE.CapsuleGeometry(1, 2, 4, 10);
const HOOP = new THREE.TorusGeometry(1, 0.09, 8, 32);
const DOME = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const group = (parent, at, size, turn) => {
  const g = pose(new THREE.Group(), at, size, turn);
  parent?.add(g);
  return g;
};
const WHITE = paint(0xffffff), DARK = paint(INK), GLASS = paint(0xbfeaff, { clear: 0.45 });
const both = fn => [-1, 1].map(fn);

// ---- characters ----
const eyes = (g, y, z, apart = 0.13, size = 1) => both(s => {
  put(g, BALL, WHITE, [s * apart, y, z], [0.085 * size, 0.1 * size, 0.05 * size]);
  put(g, BALL, DARK, [s * apart * 0.94, y, z + 0.035 * size], [0.045 * size, 0.06 * size, 0.03 * size]);
});
const smile = (g, y, z, c = INK) => put(g, BALL, paint(c), [0, y, z], [0.075, 0.035, 0.03]);
const egg = (g, c, y = 0.52, size = [0.34, 0.44, 0.3]) => put(g, BALL, paint(c), [0, y, 0], size);
// Each draws a body. What it returns says how the feet and arms look: a colour each, or null for none.
const CHARACTER = {
  penguin(g) { egg(g, 0x2d3a5c, 0.56); put(g, BALL, WHITE, [0, 0.5, 0.08], [0.27, 0.36, 0.25]); eyes(g, 0.76, 0.24, 0.11); put(g, SPIKE, paint(0xff9a1f), [0, 0.66, 0.36], [0.07, 0.16, 0.05], [Math.PI / 2, 0, 0]); both(s => put(g, SPIKE, paint(0xe6376b), [s * 0.09, 0.47, 0.32], [0.07, 0.15, 0.05], [0, 0, s * Math.PI / 2])); return [0xff9a1f, 0x2d3a5c]; },
  duck(g) { egg(g, 0xffd23f, 0.44, [0.34, 0.34, 0.34]); put(g, SPIKE, paint(0xffd23f), [0, 0.52, -0.36], [0.13, 0.26, 0.1], [-0.9, 0, 0]); put(g, BALL, paint(0xffd23f), [0, 0.86, 0.04], [0.26, 0.25, 0.25]); eyes(g, 0.92, 0.25, 0.11); put(g, BALL, paint(0xff8a1f), [0, 0.79, 0.32], [0.13, 0.045, 0.13]); both(s => put(g, SPIKE, paint(0x2f7bff), [s * 0.09, 0.6, 0.3], [0.07, 0.15, 0.05], [0, 0, s * Math.PI / 2])); return [0xff8a1f, 0xf0b81f]; },
  frog(g) { egg(g, 0x5cc24a, 0.42, [0.38, 0.36, 0.32]); put(g, BALL, paint(0xd8f5a8), [0, 0.34, 0.1], [0.28, 0.25, 0.25]); both(s => { put(g, BALL, paint(0x5cc24a), [s * 0.18, 0.78, 0.08], [0.14]); put(g, BALL, WHITE, [s * 0.18, 0.8, 0.16], [0.1]); put(g, BALL, DARK, [s * 0.18, 0.8, 0.24], [0.05]); }); put(g, BALL, paint(0x2f6b25), [0, 0.52, 0.29], [0.2, 0.025, 0.04]); return [0x5cc24a, 0x5cc24a]; },
  ghost(g) { put(g, CAPSULE, paint(0xf2f4ff, { glow: 0.25 }), [0, 0.6, 0], [0.33, 0.26, 0.3]); for (let i = 0; i < 6; i++) put(g, SPIKE, paint(0xf2f4ff, { glow: 0.25 }), [Math.sin(i * 1.05) * 0.21, 0.13, Math.cos(i * 1.05) * 0.2], [0.12, 0.26, 0.12], [Math.PI, 0, 0]); both(s => put(g, BALL, DARK, [s * 0.12, 0.78, 0.27], [0.06, 0.09, 0.04])); put(g, BALL, DARK, [0, 0.6, 0.29], [0.07, 0.09, 0.03]); return [null, 0xf2f4ff]; },
  cactus(g) { put(g, CAPSULE, paint(0x3fa05a), [0, 0.6, 0], [0.28, 0.27, 0.27]); both(s => { put(g, CAPSULE, paint(0x3fa05a), [s * 0.36, 0.66 + s * 0.06, 0], [0.09, 0.1, 0.09]); put(g, BALL, paint(0x3fa05a), [s * 0.28, 0.5 + s * 0.06, 0], [0.12, 0.08, 0.08]); }); for (let i = 0; i < 14; i++) put(g, SPIKE, WHITE, [Math.sin(i * 2.4) * 0.29, 0.32 + (i % 7) * 0.1, Math.cos(i * 2.4) * 0.28], [0.015, 0.1, 0.015], [Math.cos(i * 2.4) * 1.5, 0, -Math.sin(i * 2.4) * 1.5]); put(g, BALL, paint(0xff5a9a), [0.08, 1.14, 0], [0.12, 0.08, 0.12]); eyes(g, 0.75, 0.25, 0.1); smile(g, 0.58, 0.28); return [0xc96f3b, null]; },
  robot(g) { put(g, BOX, paint(0x8fb4c9), [0, 0.42, 0], [0.5, 0.42, 0.4]); put(g, BOX, paint(0xb8d6e6), [0, 0.84, 0], [0.56, 0.38, 0.42]); put(g, BOX, paint(0x12303f), [0, 0.85, 0.2], [0.44, 0.25, 0.05]); both(s => put(g, BALL, paint(0x5dffd0, { glow: 0.9 }), [s * 0.11, 0.87, 0.23], [0.055])); put(g, BOX, paint(0x5dffd0, { glow: 0.9 }), [0, 0.77, 0.23], [0.16, 0.03, 0.02]); put(g, ROD, paint(0x6b8797), [0, 1.12, 0], [0.02, 0.2, 0.02]); put(g, BALL, paint(0xff4d5e, { glow: 0.6 }), [0, 1.24, 0], [0.06]); put(g, BALL, paint(0xffd23f), [0.1, 0.45, 0.2], [0.05]); put(g, BALL, paint(0xff4d5e), [-0.06, 0.45, 0.2], [0.05]); return [0x5b7685, 0x8fb4c9]; },
  snowman(g) { put(g, BALL, WHITE, [0, 0.36, 0], [0.36]); put(g, BALL, WHITE, [0, 0.86, 0], [0.26]); put(g, SPIKE, paint(0xff8a1f), [0, 0.85, 0.34], [0.05, 0.26, 0.05], [Math.PI / 2, 0, 0]); both(s => put(g, BALL, DARK, [s * 0.1, 0.93, 0.22], [0.04])); for (const y of [0.3, 0.45]) put(g, BALL, DARK, [0, y, 0.35], [0.035]); put(g, HOOP, paint(0xe6376b), [0, 0.65, 0], [0.24, 0.24, 0.7], [Math.PI / 2, 0, 0]); put(g, ROD, DARK, [0, 1.09, 0], [0.28, 0.03, 0.28]); put(g, ROD, DARK, [0, 1.22, 0], [0.18, 0.25, 0.18]); return [null, 0x7a4b2a]; },
  cow(g) { egg(g, 0xffffff, 0.48); put(g, BALL, DARK, [0.2, 0.5, 0.06], [0.17, 0.2, 0.22]); put(g, BALL, DARK, [-0.18, 0.3, 0.05], [0.16, 0.12, 0.22]); put(g, BALL, WHITE, [0, 0.84, 0.04], [0.27, 0.25, 0.25]); put(g, BALL, paint(0xffb0c4), [0, 0.74, 0.23], [0.19, 0.12, 0.12]); both(s => { put(g, BALL, DARK, [s * 0.07, 0.76, 0.34], [0.025]); put(g, SPIKE, paint(0xf2dcae), [s * 0.16, 1.1, 0], [0.05, 0.16, 0.05], [0, 0, -s * 0.4]); put(g, BALL, DARK, [s * 0.32, 0.92, 0], [0.12, 0.06, 0.05]); }); eyes(g, 0.92, 0.25, 0.1, 0.8); put(g, BALL, paint(0xffc928), [0, 0.56, 0.3], [0.07]); return [INK, 0xffffff]; },
  octopus(g) { put(g, BALL, paint(0xb05ae0), [0, 0.68, 0], [0.36, 0.38, 0.33]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; put(g, CAPSULE, paint(0xb05ae0), [Math.sin(a) * 0.28, 0.17, Math.cos(a) * 0.28], [0.075, 0.09, 0.075], [Math.cos(a) * -0.8, 0, Math.sin(a) * 0.8]); } eyes(g, 0.74, 0.29, 0.13); smile(g, 0.56, 0.32); [[0.2, 0.95, 0.1], [-0.22, 0.9, 0.05], [0, 1.02, 0.05]].forEach(p => put(g, BALL, paint(0xe2a8ff), p, [0.06])); return [null, null]; },
  toast(g) { put(g, BOX, paint(0xb8702c), [0, 0.52, 0], [0.62, 0.62, 0.2]); both(s => put(g, ROD, paint(0xb8702c), [s * 0.16, 0.84, 0], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0])); put(g, BOX, paint(0xf6d59a), [0, 0.52, 0.03], [0.52, 0.54, 0.2]); both(s => put(g, ROD, paint(0xf6d59a), [s * 0.14, 0.82, 0.03], [0.16, 0.2, 0.16], [Math.PI / 2, 0, 0])); put(g, BOX, paint(0xffe04d), [0.1, 0.9, 0.14], [0.2, 0.14, 0.05], [0, 0, 0.3]); eyes(g, 0.68, 0.13, 0.12); smile(g, 0.5, 0.14); return [0x7a4b2a, 0xb8702c]; },
  pickle(g) { put(g, CAPSULE, paint(0x6d9c2e), [0, 0.62, 0], [0.24, 0.32, 0.23]); for (let i = 0; i < 12; i++) put(g, BALL, paint(0x8dbb45), [Math.sin(i * 2.1) * 0.22, 0.3 + i * 0.06, Math.cos(i * 2.1) * 0.2 - 0.03], [0.045]); eyes(g, 0.8, 0.2, 0.1); smile(g, 0.64, 0.23); both(s => put(g, BALL, paint(0x5a3a18), [s * 0.07, 0.71, 0.24], [0.09, 0.03, 0.03], [0, 0, -s * 0.25])); return [0x3d5c14, 0x6d9c2e]; },
  alien(g) { egg(g, 0x3fd6c0, 0.36, [0.24, 0.32, 0.22]); put(g, BALL, paint(0x3fd6c0), [0, 0.84, 0], [0.38, 0.28, 0.3]); for (const x of [-0.2, 0, 0.2]) { put(g, BALL, WHITE, [x, 0.86 + (x ? 0 : 0.08), 0.26], [0.09]); put(g, BALL, DARK, [x, 0.86 + (x ? 0 : 0.08), 0.33], [0.045]); } both(s => { put(g, ROD, paint(0x23a090), [s * 0.16, 1.16, 0], [0.02, 0.24, 0.02], [0, 0, -s * 0.3]); put(g, BALL, paint(0xffe04d, { glow: 0.5 }), [s * 0.2, 1.3, 0], [0.065]); }); smile(g, 0.7, 0.28); return [0x23a090, 0x3fd6c0]; },
  teapot(g) { put(g, BALL, paint(0xfaf0ff), [0, 0.5, 0], [0.38, 0.34, 0.34]); put(g, ROD, paint(0xe6376b), [0, 0.8, 0], [0.22, 0.05, 0.22]); put(g, BALL, paint(0xe6376b), [0, 0.88, 0], [0.07]); put(g, HOOP, paint(0xfaf0ff), [-0.42, 0.54, 0], [0.16, 0.19, 0.4]); put(g, SPIKE, paint(0xfaf0ff), [0.46, 0.58, 0], [0.12, 0.42, 0.12], [0, 0, -0.9]); eyes(g, 0.6, 0.29, 0.12); smile(g, 0.44, 0.33); both(s => put(g, BALL, paint(0xff9ec0), [s * 0.22, 0.48, 0.27], [0.06, 0.04, 0.03])); return [0xe6376b, null]; },
  lion(g) { egg(g, 0xf5b942, 0.42, [0.3, 0.36, 0.26]); for (let i = 0; i < 11; i++) put(g, BALL, paint(0xc2631a), [Math.sin(i * 0.571) * 0.3, 0.86 + Math.cos(i * 0.571) * 0.29, -0.04], [0.14]); put(g, BALL, paint(0xf5b942), [0, 0.86, 0.06], [0.28, 0.26, 0.25]); eyes(g, 0.93, 0.28, 0.11, 0.85); put(g, BALL, WHITE, [0, 0.77, 0.27], [0.12, 0.08, 0.08]); put(g, BALL, DARK, [0, 0.82, 0.34], [0.045, 0.03, 0.03]); return [0xf5b942, 0xf5b942]; },
  astronaut(g) { egg(g, 0xf4f6fb, 0.42, [0.32, 0.36, 0.28]); put(g, BOX, paint(0xb9c4d6), [0, 0.5, -0.3], [0.4, 0.44, 0.18]); put(g, BALL, paint(0xffc9a0), [0, 0.88, 0], [0.24]); eyes(g, 0.9, 0.2, 0.09, 0.8); smile(g, 0.78, 0.22); put(g, BALL, GLASS, [0, 0.88, 0], [0.34]); put(g, HOOP, paint(0xff8a1f), [0, 0.64, 0], [0.25, 0.25, 0.6], [Math.PI / 2, 0, 0]); put(g, BOX, paint(0x2f7bff), [0.09, 0.46, 0.27], [0.12, 0.08, 0.04]); return [0xb9c4d6, 0xf4f6fb]; },
  banana(g) { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; put(g, BALL, paint(0xffdc3a), [0, 0.65 + Math.sin(a) * 0.6, Math.cos(a) * 0.3 - 0.3], [0.23 - Math.abs(i - 3) * 0.025, 0.2, 0.22 - Math.abs(i - 3) * 0.02]); } put(g, ROD, paint(0x7a4b2a), [0, 1.24, -0.2], [0.06, 0.16, 0.06], [-0.7, 0, 0]); eyes(g, 0.8, 0.2, 0.1); smile(g, 0.6, 0.22); return [0x7a4b2a, 0xffdc3a]; },
  bat(g) { egg(g, 0x5a4a78, 0.52, [0.3, 0.36, 0.27]); both(s => { put(g, SPIKE, paint(0x5a4a78), [s * 0.17, 0.95, 0], [0.11, 0.3, 0.06], [0, 0, -s * 0.2]); for (let i = 0; i < 3; i++) put(g, SPIKE, paint(0x3e3158), [s * (0.34 + i * 0.13), 0.5 + i * 0.04, -0.06], [0.12, 0.5 - i * 0.1, 0.03], [Math.PI, 0, s * 0.35]); put(g, SPIKE, WHITE, [s * 0.05, 0.47, 0.27], [0.025, 0.09, 0.025], [Math.PI, 0, 0]); }); eyes(g, 0.66, 0.23, 0.11); smile(g, 0.53, 0.26); return [0x3e3158, null]; },
  sheep(g) { for (let i = 0; i < 16; i++) { const y = 0.24 + (i / 16) * 0.5, r = 0.28; put(g, BALL, paint(0xfffaf0), [Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r * 0.85 - 0.04], [0.17]); } put(g, BALL, paint(0x4a3b45), [0, 0.86, 0.14], [0.2, 0.24, 0.2]); put(g, BALL, paint(0xfffaf0), [0, 1.08, 0.06], [0.2, 0.12, 0.17]); both(s => put(g, BALL, paint(0x4a3b45), [s * 0.25, 0.92, 0.08], [0.12, 0.05, 0.05], [0, 0, -s * 0.4])); eyes(g, 0.9, 0.31, 0.08, 0.85); return [0x4a3b45, null]; },
  parrot(g) { egg(g, 0xe03a3a, 0.52, [0.3, 0.42, 0.27]); put(g, BALL, paint(0xffd23f), [0, 0.42, 0.08], [0.21, 0.26, 0.21]); put(g, SPIKE, paint(0xffc13a), [0, 0.7, 0.32], [0.1, 0.22, 0.08], [2.2, 0, 0]); put(g, BALL, WHITE, [0.11, 0.8, 0.2], [0.08]); put(g, BALL, DARK, [0.11, 0.8, 0.27], [0.04]); put(g, BALL, DARK, [-0.11, 0.8, 0.23], [0.09, 0.09, 0.04]); put(g, BALL, DARK, [0, 0.97, 0], [0.36, 0.09, 0.24]); put(g, BALL, DARK, [0, 1.05, 0], [0.24, 0.15, 0.18]); put(g, BALL, WHITE, [0, 1.04, 0.18], [0.06]); return [0xffc13a, 0x2f7bff]; },
  knight(g) { put(g, ROD, paint(0x9aa8bd), [0, 0.42, 0], [0.3, 0.5, 0.26]); put(g, BALL, paint(0xc3cede), [0, 0.84, 0], [0.28, 0.3, 0.27]); put(g, BOX, DARK, [0, 0.88, 0.22], [0.36, 0.1, 0.12]); both(s => put(g, BALL, WHITE, [s * 0.09, 0.88, 0.29], [0.04])); for (let i = 0; i < 3; i++) put(g, BOX, DARK, [(i - 1) * 0.08, 0.72, 0.25], [0.025, 0.1, 0.05]); put(g, SPIKE, paint(0xe6376b), [0, 1.26, -0.06], [0.1, 0.36, 0.14], [-0.4, 0, 0]); put(g, BOX, paint(0xe6376b), [0, 0.45, 0.25], [0.08, 0.3, 0.05]); put(g, BOX, paint(0xe6376b), [0, 0.48, 0.25], [0.24, 0.08, 0.05]); return [0x6f7d92, 0xc3cede]; },
  mushroom(g) { put(g, CAPSULE, paint(0xfbeed2), [0, 0.42, 0], [0.24, 0.2, 0.22]); put(g, DOME, paint(0xe0314f), [0, 0.68, 0], [0.5, 0.44, 0.48]); [[0, 1.08, 0.12], [0.3, 0.92, 0.2], [-0.3, 0.9, 0.22], [0.05, 0.84, 0.42]].forEach(p => put(g, BALL, WHITE, p, [0.09, 0.06, 0.09])); eyes(g, 0.53, 0.2, 0.1, 0.9); smile(g, 0.39, 0.22); return [0xc9a56f, 0xfbeed2]; },
  baby(g) { egg(g, 0x46b37a, 0.42, [0.31, 0.36, 0.28]); put(g, BALL, paint(0xf8ecc0), [0, 0.38, 0.09], [0.22, 0.28, 0.22]); put(g, BALL, paint(0x46b37a), [0, 0.88, 0.02], [0.3, 0.26, 0.27]); put(g, BALL, paint(0x6fd09a), [0, 0.8, 0.24], [0.18, 0.12, 0.15]); both(s => { put(g, BALL, DARK, [s * 0.06, 0.84, 0.38], [0.02]); put(g, SPIKE, paint(0xffb13a), [s * 0.14, 1.16, -0.05], [0.05, 0.2, 0.05], [-0.3, 0, -s * 0.3]); put(g, SPIKE, paint(0xffb13a), [s * 0.38, 0.6, -0.14], [0.2, 0.36, 0.04], [0, 0, s * 1.9]); }); eyes(g, 0.95, 0.23, 0.12); put(g, SPIKE, paint(0x46b37a), [0, 0.18, -0.4], [0.13, 0.5, 0.12], [-1.8, 0, 0]); return [0x46b37a, 0x46b37a]; },
};
// Returns the parts that move.
function characterModel(who) {
  const g = group(null), body = group(g), [foot, arm] = CHARACTER[GUESTS[who].id](body);
  const feet = foot === null ? [] : both(s => put(g, BALL, paint(foot), [s * 0.15, 0.07, 0.08], [0.12, 0.08, 0.19]));
  const arms = arm === null ? [] : both(s => { const a = group(body, [s * 0.3, 0.56, 0]); put(a, CAPSULE, paint(arm), [s * 0.08, -0.08, 0.08], [0.06, 0.08, 0.06], [-0.6, 0, s * 0.7]); return a; });
  return { group: g, body, feet, arms, step: who };
}

// ---- Gramps ----
// About 5 high with the origin on the table. The jaw opens with rotation.x.
function grampsModel() {
  const g = group(null), skin = paint(0x2f9c8a), light = paint(0x55c4ae), cream = paint(0xf8e7b4), horn = paint(0xf0a03a);
  put(g, BALL, skin, [0, 0.9, -1.9], [2.1, 2.3, 1.7]);
  put(g, BALL, cream, [0, 0.8, -1.3], [1.5, 1.9, 1.3]);
  both(s => {
    put(g, BALL, skin, [s * 1.9, 0.5, -0.3], [0.55, 0.45, 0.7]);
    for (let i = -1; i < 2; i++) put(g, BALL, cream, [s * 1.9 + i * 0.32, 0.35, 0.35], [0.14, 0.18, 0.25]);
    put(g, SPIKE, paint(0xe87a4d), [s * 2.7, 2.7, -2.6], [1.3, 2.6, 0.15], [0, 0, -s * 1]);
  });
  const neck = group(g, [0, 2.4, -1.7]), head = group(neck, [0, 1.3, 0.8]);
  put(neck, CAPSULE, skin, [0, 0.1, 0.2], [0.85, 0.7, 0.85], [0.35, 0, 0]);
  put(head, BALL, skin, [0, 0.35, -0.1], [1.15, 1, 1.05]);
  put(head, BALL, light, [0, 0, 0.95], [0.9, 0.5, 0.85]);
  const jaw = group(head, [0, -0.25, 0.1]);
  put(jaw, BALL, skin, [0, -0.12, 0.75], [0.8, 0.28, 0.8]);
  put(jaw, BALL, paint(0xd8415f), [0, 0.03, 0.75], [0.62, 0.17, 0.65]);
  both(s => {
    put(head, BALL, DARK, [s * 0.3, 0.28, 1.65], [0.09, 0.07, 0.06]);
    put(head, BALL, WHITE, [s * 0.46, 0.78, 0.68], [0.33, 0.36, 0.25]);
    put(head, BALL, DARK, [s * 0.42, 0.76, 0.9], [0.13, 0.17, 0.08]);
    put(head, HOOP, paint(0xffc928, { glow: 0.2 }), [s * 0.46, 0.74, 0.95], [0.4, 0.4, 0.5]);
    for (let i = 0; i < 3; i++) put(head, BALL, WHITE, [s * (0.28 + i * 0.2), 1.24 - i * 0.04, 0.72], [0.17, 0.11, 0.12]); // Bushy eyebrows.
    put(head, SPIKE, horn, [s * 0.75, 1.45, -0.4], [0.2, 0.95, 0.2], [-0.5, 0, -s * 0.45]);
    put(jaw, SPIKE, WHITE, [s * 0.45, 0.16, 1.2], [0.07, 0.2, 0.07]);
    for (let i = 0; i < 3; i++) put(head, BALL, WHITE, [s * (0.25 + i * 0.24), -0.02 - i * 0.04, 1.68 - i * 0.2], [0.2 - i * 0.03, 0.12, 0.13]); // Moustache.
  });
  put(head, ROD, paint(0xffc928), [0, 0.76, 1.02], [0.03, 0.14, 0.03], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) put(jaw, BALL, WHITE, [Math.sin(i * 1.05) * 0.3, -0.42 - (i % 3) * 0.22, 1.05 + Math.cos(i * 1.05) * 0.2], [0.26 - (i % 3) * 0.05]); // Beard.
  put(head, SPIKE, paint(0xe6376b), [0.12, 1.85, -0.1], [0.45, 1.1, 0.45], [0, 0, -0.15]);
  put(head, BALL, paint(0xffd23f), [0.2, 2.42, -0.1], [0.17]);
  return { group: g, neck, head, jaw };
}

// ---- tools ----
// They are drawn for a reach of 1 and made wider in the world. `ride` is where whoever rides it sits.
function toolModel(level) {
  const g = group(null), out = { group: g, spin: [], ride: null }, steel = paint(0xd5dde8), wood = paint(0xb97a43), red = paint(0xe6376b), gold = paint(0xffc13a);
  const wheel = (x, z, r, wide = 0.2) => { const w = group(g, [x, r, z]); put(w, ROD, DARK, [0, 0, 0], [r, wide, r], [0, 0, Math.PI / 2]); put(w, ROD, gold, [0, 0, 0], [r * 0.5, wide * 1.1, r * 0.5], [0, 0, Math.PI / 2]); put(w, BOX, WHITE, [0, r * 0.6, 0], [wide * 1.15, r * 0.3, r * 0.3]); out.spin.push(w); };
  if (level === 0) both(s => { put(g, BALL, WHITE, [s * 0.34, 0.5, 0.5], [0.13]); put(g, BALL, WHITE, [s * 0.25, 0.55, 0.56], [0.06]); });
  else if (level === 1) both(s => { put(g, BOX, steel, [s * 0.13, 0.5, 0.75], [0.07, 0.05, 0.9], [0, s * 0.16, 0]); put(g, BALL, steel, [s * 0.2, 0.5, 1.2], [0.11, 0.05, 0.14]); });
  else if (level === 2) { put(g, ROD, steel, [0.3, 0.45, 0.6], [0.05, 1.3, 0.05], [1.45, 0, 0]); put(g, BOX, steel, [0.3, 0.38, 1.25], [0.6, 0.06, 0.2]); for (let i = 0; i < 4; i++) put(g, BOX, steel, [0.075 + i * 0.15, 0.36, 1.58], [0.06, 0.05, 0.55]); }
  else if (level === 3) { put(g, ROD, wood, [0, 0.5, 0.65], [0.045, 1.5, 0.045], [1.3, 0, 0]); put(g, BOX, red, [0, 0.24, 1.4], [1.7, 0.1, 0.1]); for (let i = 0; i < 9; i++) put(g, BOX, steel, [-0.8 + i * 0.2, 0.12, 1.43], [0.045, 0.24, 0.05]); }
  else if (level === 4) { put(g, BOX, red, [0, 0.85, 0.5], [0.4, 0.36, 0.7]); put(g, BOX, WHITE, [0, 0.9, 0.87], [0.3, 0.12, 0.04]); both(s => { const w = group(g, [s * 0.55, 0.45, 1.05]); for (let i = 0; i < 4; i++) put(w, HOOP, steel, [0, 0, 0], [0.32, 0.42, 0.4], [0, i * Math.PI / 4, 0]); put(w, ROD, steel, [0, 0.45, 0], [0.04, 0.5, 0.04]); out.blades = [...(out.blades ?? []), w]; }); }
  else if (level === 5) { put(g, CAPSULE, paint(0x2f7bff), [0, 0.42, -0.35], [0.34, 0.24, 0.34], [Math.PI / 2, 0, 0]); put(g, BALL, WHITE, [0, 0.5, -0.86], [0.2]); put(g, ROD, steel, [0, 0.5, 0.45], [0.1, 1.1, 0.1], [1.25, 0, 0]); put(g, SPIKE, paint(0x2f7bff), [0, 0.3, 1.15], [0.95, 0.7, 0.3], [-1.35, 0, 0]); put(g, BOX, DARK, [0, 0.12, 1.45], [1.75, 0.12, 0.16]); out.ride = [0, 0.62, -0.35]; wheel(-0.36, -0.4, 0.2, 0.12); wheel(0.36, -0.4, 0.2, 0.12); }
  else if (level === 6) { put(g, BOX, red, [0, 0.5, 0], [0.8, 0.35, 1.3]); put(g, BOX, gold, [0, 0.7, 0.45], [0.7, 0.24, 0.45]); put(g, BOX, DARK, [0, 0.75, -0.45], [0.5, 0.1, 0.4]); put(g, ROD, steel, [0, 0.24, 0.75], [1, 0.22, 0.6]); const b = group(g, [0, 0.38, 0.75]); for (let i = 0; i < 2; i++) put(b, BOX, WHITE, [0, 0, 0], [1.9, 0.04, 0.16], [0, i * Math.PI / 2, 0]); out.blades = [b]; for (const [x, z] of [[-0.48, -0.5], [0.48, -0.5], [-0.48, 0.45], [0.48, 0.45]]) wheel(x, z, 0.26, 0.16); out.ride = [0, 0.78, -0.4]; }
  else if (level === 7) { put(g, BOX, paint(0x3fa05a), [0, 0.75, 0], [0.7, 0.5, 1.3]); put(g, BOX, paint(0x2b7a41), [0, 1.0, 0.35], [0.6, 0.16, 0.6]); put(g, ROD, DARK, [0.2, 1.3, 0.5], [0.05, 0.5, 0.05]); both(s => { wheel(s * 0.52, -0.42, 0.52, 0.26); wheel(s * 0.46, 0.5, 0.32, 0.2); }); const r = group(g, [0, 0.36, 1.2]); put(r, ROD, gold, [0, 0, 0], [0.1, 2.6, 0.1], [0, 0, Math.PI / 2]); for (let i = 0; i < 5; i++) put(r, BOX, red, [0, Math.sin(i * 1.257) * 0.28, Math.cos(i * 1.257) * 0.28], [2.6, 0.06, 0.06]); out.spin.push(r); out.ride = [0, 0.98, -0.35]; }
  else if (level === 8) { put(g, BALL, paint(0x8a4bd6), [0, 0.6, -0.1], [0.7, 0.28, 0.9]); put(g, BALL, GLASS, [0, 0.8, 0.32], [0.42, 0.3, 0.12], [-0.4, 0, 0]); both(s => { put(g, HOOP, gold, [s * 0.75, 0.45, -0.35], [0.28, 0.28, 0.8], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0x7ff2ff, { glow: 0.9 }), [s * 0.75, 0.4, -0.35], [0.22, 0.05, 0.22]); }); for (let i = 0; i < 6; i++) put(g, ROD, i % 2 ? WHITE : gold, [-1.1 + i * 0.44, 0.3, 1.2], [0.24, 0.44, 0.24], [0, 0, Math.PI / 2]); put(g, BOX, steel, [0, 0.06, 1.45], [2.7, 0.06, 0.3]); both(s => put(g, BOX, steel, [s * 0.4, 0.42, 0.85], [0.1, 0.1, 0.7])); out.ride = [0, 0.72, -0.1]; out.float = true; }
  else { put(g, BALL, steel, [0, 0.85, 0], [1, 0.22, 1]); put(g, BALL, paint(0xb8c6da), [0, 0.95, 0], [0.55, 0.22, 0.55]); const ring = group(g, [0, 0.85, 0]); for (let i = 0; i < 10; i++) put(ring, BALL, paint([0xff5a8a, 0xffd23f, 0x5dffd0][i % 3], { glow: 0.9 }), [Math.sin(i * 0.628) * 0.9, 0, Math.cos(i * 0.628) * 0.9], [0.08]); out.blades = [ring]; put(g, new THREE.CylinderGeometry(0.4, 1.05, 0.8, 20, 1, true), paint(0x9dfff0, { glow: 0.8, clear: 0.28 }), [0, 0.4, 0]); out.ride = [0, 0.98, 0]; out.float = true; }
  return out;
}
const WAGONS = [0xe6376b, 0x2f9c8a, 0xffb13a, 0x6a5ae0, 0x3fa9f5, 0xff7a4d];
const wagonModel = i => {
  const g = group(null), c = paint(WAGONS[i % WAGONS.length]);
  put(g, BOX, c, [0, 0.24, 0], [0.58, 0.08, 0.66]);
  both(s => { put(g, BOX, c, [s * 0.27, 0.38, 0], [0.05, 0.28, 0.66]); put(g, BOX, c, [0, 0.38, s * 0.31], [0.58, 0.28, 0.05]); for (const z of [-0.2, 0.2]) put(g, ROD, DARK, [s * 0.3, 0.12, z], [0.12, 0.06, 0.12], [0, 0, Math.PI / 2]); });
  const load = group(g, [0, 0.28, 0]);
  for (let k = 0; k < 9; k++) {
    const x = ((k % 3) - 1) * 0.16, z = (Math.floor(k / 3) - 1) * 0.19;
    put(load, ROD, paint([0xffffff, 0xff8fb3, 0x8fd3ff, 0xffe27a][(k * 7) % 4]), [x, 0.22 + (k % 2) * 0.05, z], [0.06, 0.5, 0.06], [z * 0.8, 0, -x * 0.9]);
  }
  return { group: g, load };
};
const cartModel = () => {
  const g = group(null);
  put(g, BOX, paint(0x8a4f2a), [0, 0.5, 0], [1.7, 0.7, 1]);
  put(g, BOX, paint(0xffd23f), [0, 0.88, 0], [1.9, 0.1, 1.2]);
  both(s => { put(g, ROD, DARK, [s * 0.65, 0.25, 0.55], [0.26, 0.1, 0.26], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0xfff0d2), [s * 0.82, 1.45, -0.45], [0.05, 1.2, 0.05]); put(g, ROD, paint(0xfff0d2), [s * 0.82, 1.3, 0.5], [0.05, 0.9, 0.05]); });
  for (let i = 0; i < 6; i++) put(g, BOX, paint(i % 2 ? 0xffffff : 0xe6376b), [-0.84 + i * 0.336, 1.92, 0], [0.337, 0.07, 1.5], [0.28, 0, 0]);
  put(g, ROD, paint(0xffc928, { glow: 0.3 }), [0, 0.55, 0.53], [0.26, 0.06, 0.26], [Math.PI / 2, 0, 0]);
  const sign = group(g, [0, 2.7, 0]);
  sign.name = 'sign';
  put(sign, ROD, paint(0xffc928, { glow: 0.5 }), [0, 0, 0], [0.42, 0.12, 0.42], [Math.PI / 2, 0, 0]);
  put(sign, ROD, paint(0xfff0a8, { glow: 0.5 }), [0, 0, 0], [0.28, 0.14, 0.28], [Math.PI / 2, 0, 0]);
  return g;
};
const JELLIES = [0xff4d8d, 0x6fdc4a, 0xffa51f, 0x4db8ff, 0xb46bff, 0xff5a43];
const jellyModel = k => {
  const g = group(null), c = JELLIES[k % JELLIES.length], body = group(g);
  put(body, DOME, paint(c, { glow: 0.15, clear: 0.82 }), [0, 0, 0], [0.42, 0.62, 0.42]);
  for (let i = 0; i < 6; i++) put(body, BALL, paint(c, { glow: 0.15 }), [Math.sin(i * 1.047) * 0.34, 0.08, Math.cos(i * 1.047) * 0.34], [0.13, 0.1, 0.13]);
  eyes(body, 0.4, 0.31, 0.12);
  smile(body, 0.25, 0.4);
  return { group: g, body };
};
const pieModel = () => {
  const g = group(null);
  put(g, ROD, paint(0xd99a4e), [0, 0, 0], [0.42, 0.14, 0.42]);
  put(g, BALL, paint(0xffe88a), [0, 0.07, 0], [0.38, 0.2, 0.38]);
  put(g, BALL, paint(0xe0314f), [0, 0.3, 0], [0.1]);
  return g;
};
const rocketModel = () => {
  const g = group(null);
  put(g, ROD, paint(0xff4d5e), [0, 0.3, 0], [0.12, 0.6, 0.12]);
  put(g, SPIKE, paint(0xffd23f), [0, 0.74, 0], [0.17, 0.3, 0.17]);
  put(g, SPIKE, paint(0xffa51f, { glow: 1 }), [0, -0.15, 0], [0.1, 0.4, 0.1], [Math.PI, 0, 0]);
  return g;
};
// A number candle, from the seven bars of a pocket calculator.
const BARS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const digitModel = digit => {
  const g = group(null), c = paint([0xff4d8d, 0x3fa9f5, 0xffa51f, 0x6a5ae0, 0x2fb37a][digit % 5], { glow: 0.12 });
  const bar = { a: [0, 1.5, 1], b: [0.36, 1.18, 0], c: [0.36, 0.54, 0], d: [0, 0.22, 1], e: [-0.36, 0.54, 0], f: [-0.36, 1.18, 0], g: [0, 0.86, 1] };
  for (const k of BARS[digit]) {
    const [x, y, flat] = bar[k];
    put(g, CAPSULE, c, [x, y, 0], [0.13, 0.165, 0.13], [0, 0, flat ? Math.PI / 2 : 0]);
  }
  const x = digit === 1 || digit === 4 ? 0.36 : 0;
  put(g, ROD, DARK, [x, 1.68, 0], [0.025, 0.16, 0.025]);
  put(g, BALL, paint(0xffc13a, { glow: 1 }), [x, 1.88, 0], [0.09, 0.17, 0.09]);
  return g;
};
const presentModel = c => {
  const g = group(null);
  put(g, BOX, paint(c), [0, 0.5, 0], [1.1, 1, 1.1]);
  put(g, BOX, paint(0xffffff), [0, 0.5, 0], [0.24, 1.02, 1.12]);
  put(g, BOX, paint(0xffffff), [0, 0.5, 0], [1.12, 1.02, 0.24]);
  both(s => put(g, HOOP, paint(0xffffff), [s * 0.2, 1.15, 0], [0.2, 0.15, 0.8]));
  return g;
};
const balloonModel = c => {
  const g = group(null);
  put(g, BALL, paint(c, { glow: 0.15 }), [0, 3.2, 0], [0.8, 1, 0.8]);
  put(g, SPIKE, paint(c, { glow: 0.15 }), [0, 2.15, 0], [0.15, 0.2, 0.15]);
  put(g, ROD, WHITE, [0, 1.05, 0], [0.025, 2.1, 0.025]);
  return g;
};
// One ordinary candle, for pictures and for next year's cake.
const candleModel = (c = 0xff8fb3) => {
  const g = group(null);
  put(g, ROD, paint(c), [0, 0.5, 0], [0.2, 1, 0.2]);
  put(g, ROD, DARK, [0, 1.06, 0], [0.025, 0.14, 0.025]);
  put(g, BALL, paint(0xffc13a, { glow: 1 }), [0, 1.3, 0], [0.13, 0.24, 0.13]);
  return g;
};
const shopModel = {
  wagon: () => { const g = group(null); [0, 1, 2].forEach(i => { const w = wagonModel(i).group; w.position.z = -i * 0.8; g.add(w); }); return g; },
  skates() { const g = group(null); both(s => { const f = group(g, [s * 0.3, 0, s * 0.12]); put(f, BOX, paint(0x3fa9f5), [0, 0.42, -0.12], [0.3, 0.5, 0.34]); put(f, BALL, paint(0x3fa9f5), [0, 0.28, 0.16], [0.16, 0.14, 0.26]); put(f, BOX, WHITE, [0, 0.16, 0.02], [0.3, 0.06, 0.72]); for (const z of [-0.2, 0.24]) put(f, ROD, paint(0xe6376b), [0, 0.09, z], [0.1, 0.24, 0.1], [0, 0, Math.PI / 2]); }); return g; },
  wax() { const g = group(null); [[0xffc13a, 0], [0xffffff, -0.5], [0xff8fb3, 0.5]].forEach(([c, x], i) => { const k = candleModel(c); k.position.set(x, 0, i ? 0 : 0.25); g.add(k); }); return g; },
  pie: pieModel,
  jelly: () => jellyModel(0).group,
  beans() { const g = group(null); JELLIES.forEach((c, i) => put(g, CAPSULE, paint(c), [Math.sin(i * 1.05) * 0.3, 0.2 + (i % 2) * 0.22, Math.cos(i * 1.05) * 0.3], [0.13, 0.09, 0.13], [i, i * 2, i * 1.3])); return g; },
  pepper() { const g = group(null); put(g, ROD, WHITE, [0, 0.45, 0], [0.3, 0.8, 0.3]); put(g, DOME, paint(0xb8c6da), [0, 0.85, 0], [0.32, 0.28, 0.32]); for (let i = 0; i < 5; i++) put(g, BALL, DARK, [Math.sin(i * 1.26) * 0.14, 1.09, Math.cos(i * 1.26) * 0.14], [0.03]); put(g, BOX, DARK, [0, 0.45, 0.29], [0.26, 0.3, 0.04]); return g; },
  post: rocketModel,
};
