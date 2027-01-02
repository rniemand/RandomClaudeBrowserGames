// Actors: vegetables that rose from the compost, and their bosses. Shapes for crowds. First made for Mulch Ado. How to use it: ../README.md.
// Needs: scene.js, kits/mulch-ado.js.
Assets.pack('actors/undead-vegetables', {
  'undead-spud': { title: 'Undead potato', tags: 'vegetable zombie enemy creature' },
  'undead-carrot': { title: 'Undead carrot', tags: 'vegetable zombie enemy creature' },
  'undead-onion': { title: 'Undead onion', tags: 'vegetable zombie enemy creature' },
  'undead-chilli': { title: 'Undead chilli', tags: 'vegetable zombie enemy creature' },
  'undead-pumpkin': { title: 'Undead pumpkin', tags: 'vegetable zombie enemy creature' },
  'undead-garlic': { title: 'Undead garlic', tags: 'vegetable zombie enemy creature' },
  'undead-gold': { title: 'Undead golden marrow', tags: 'vegetable zombie enemy creature' },
  'veg-boss-king': { title: 'King Spud', tags: 'boss vegetable zombie enemy giant' },
  'veg-boss-marrow': { title: 'The great marrow', tags: 'boss vegetable zombie enemy giant' },
  'veg-boss-queen': { title: 'Queen Onion', tags: 'boss vegetable zombie enemy giant' },
  'veg-boss-don': { title: 'Don Chilli', tags: 'boss vegetable zombie enemy giant' },
  'veg-boss-jack': { title: 'Jack the pumpkin', tags: 'boss vegetable zombie enemy giant' },
}, () => {
  const { ROUND, WHITE, INK, TUBE, KNOB, CONE, merge } = Assets.kit('mulch-ado');

  // One eye is always bigger than the other. They have been in the ground too long.
  const face = (y, z, s = 1) => [
    part(ROUND, WHITE, [-0.36 * s, y, z], [0.31 * s, 0.33 * s, 0.2 * s]), part(ROUND, INK, [-0.3 * s, y - 0.03 * s, z + 0.17 * s], [0.12 * s, 0.13 * s, 0.08 * s]),
    part(ROUND, WHITE, [0.34 * s, y + 0.06 * s, z], [0.23 * s, 0.24 * s, 0.17 * s]), part(ROUND, INK, [0.33 * s, y + 0.09 * s, z + 0.14 * s], [0.08 * s, 0.09 * s, 0.07 * s]),
    part(BOX, INK, [0, y - 0.55 * s, z + 0.02 * s], [0.66 * s, 0.24 * s, 0.24 * s], [0, 0, 0.09]),
    part(BOX, WHITE, [-0.14 * s, y - 0.49 * s, z + 0.12 * s], [0.13 * s, 0.13 * s, 0.1 * s]), part(BOX, WHITE, [0.17 * s, y - 0.58 * s, z + 0.12 * s], [0.12 * s, 0.12 * s, 0.1 * s]),
  ];
  const limbs = (color, wide, y, z = 0) => [
    ...[-1, 1].flatMap(s => [
      part(TUBE, color, [s * wide, y + (s > 0 ? 0.12 : -0.05), z + 0.6], [0.11, 1.05, 0.11], [Math.PI / 2 - 0.12 * s, 0, 0]),
      part(KNOB, color, [s * wide, y + (s > 0 ? 0.2 : -0.12), z + 1.15], [0.2]),
      part(TUBE, color, [s * wide * 0.5, 0.25, 0], [0.12, 0.5, 0.12]),
      part(ROUND, color, [s * wide * 0.5, 0.08, 0.14], [0.2, 0.1, 0.3]),
    ]),
  ];
  const leaves = (y, color, n = 5, long = 0.8) => Array.from({ length: n }, (_, i) => part(CONE, i % 2 ? color : 0x4f8f3a, [Math.cos(i * 2.4) * 0.2, y + long * 0.4, Math.sin(i * 2.4) * 0.2], [0.12, long, 0.12], [Math.sin(i * 2.4) * 0.45, 0, -Math.cos(i * 2.4) * 0.45]));

  const marrow = (skin, stripe) => [
    part(ROUND, skin, [0, 1.75, 0], [0.92, 1.6, 0.88]),
    ...[0, 1, 2, 3, 4, 5, 6].map(i => part(ROUND, stripe, [Math.cos(i * 0.9) * 0.76, 1.75, Math.sin(i * 0.9) * 0.72], [0.2, 1.25, 0.2])),
    part(TUBE, 0x6b7a3a, [0, 3.4, 0], [0.17, 0.4, 0.17], [0, 0, 0.2]),
    ...face(2.1, 0.86, 1), ...limbs(skin, 0.95, 1.5),
  ];
  const pumpkin = () => [
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(ROUND, i % 2 ? 0xf07a1c : 0xff9330, [Math.cos(i * 0.785) * 0.45, 1.15, Math.sin(i * 0.785) * 0.45], [0.62, 0.86, 0.62])),
    part(TUBE, 0x5f7a34, [0, 2.1, 0], [0.13, 0.5, 0.13], [0.1, 0, 0.3]),
    // A carved face, lit from inside.
    ...[-1, 1].map(s => part(CONE, 0xffee7a, [s * 0.38, 1.42, 1], [0.24, 0.36, 0.08])),
    part(BOX, 0xffee7a, [0, 0.86, 1.05], [0.9, 0.17, 0.08]), part(BOX, 0xf07a1c, [-0.18, 0.91, 1.08], [0.14, 0.12, 0.08]), part(BOX, 0xf07a1c, [0.22, 0.82, 1.08], [0.14, 0.12, 0.08]),
    ...limbs(0x6f8a3a, 1, 1.1, 0.2),
  ];
  const VEG_SHAPES = {
    spud: () => merge(part(ROUND, 0xc99a5c, [0, 1.25, 0], [0.92, 1.05, 0.82], [0, 0, 0.12]), part(ROUND, 0xb5854a, [0.3, 0.9, 0], [0.72, 0.66, 0.76]), ...[[0.7, 1.7, 0.2], [-0.75, 1.2, 0.2], [0.5, 0.7, 0.62]].map(p => part(KNOB, 0x8f6334, p, [0.13])), part(TUBE, 0xb9d98a, [0.15, 2.4, 0], [0.06, 0.5, 0.06], [0, 0, -0.3]), part(KNOB, 0xb9d98a, [0.25, 2.65, 0], [0.14]), ...face(1.55, 0.72), ...limbs(0xc99a5c, 0.85, 1.05)),
    carrot: () => merge(part(CONE, 0xff8426, [0, 1.35, 0], [0.8, 2.6, 0.8], [Math.PI, 0, 0]), part(ROUND, 0xff8426, [0, 2.6, 0], [0.8, 0.34, 0.8]), ...[1.1, 1.6, 2.1].map(y => part(TUBE, 0xd9621a, [0, y, 0], [y * 0.29 + 0.02, 0.06, y * 0.29 + 0.02])), ...leaves(2.8, 0x6fbf4a, 6, 1.3), ...face(2.2, 0.68, 0.85), ...limbs(0xff8426, 0.62, 1.7)),
    onion: () => merge(part(ROUND, 0xd98ac0, [0, 1.2, 0], [1, 0.98, 1]), part(ROUND, 0xf0c3e0, [0, 1.2, 0], [1.03, 0.94, 0.42]), part(ROUND, 0xf0c3e0, [0, 1.2, 0], [0.42, 0.94, 1.03]), part(CONE, 0xe9b3d4, [0, 2.35, 0], [0.35, 0.9, 0.35]), ...leaves(2.6, 0x9ccc6a, 3, 0.6), ...face(1.4, 0.92), ...limbs(0xc476ab, 0.95, 1.05)),
    chilli: () => merge(...[0, 1, 2, 3, 4, 5].map(i => part(ROUND, i % 2 ? 0xe02a22 : 0xf03a2a, [Math.sin(i * 0.5) * 0.3 - 0.1, 0.55 + i * 0.4, 0], [0.3 + i * 0.075, 0.4, 0.3 + i * 0.075])), part(ROUND, 0x4f9a3a, [0.1, 2.85, 0], [0.62, 0.2, 0.62]), part(TUBE, 0x4f9a3a, [0.2, 3.15, 0], [0.09, 0.6, 0.09], [0, 0, -0.4]), ...face(2.05, 0.56, 0.85), ...limbs(0xe02a22, 0.6, 1.5)),
    pumpkin: () => merge(...pumpkin()),
    garlic: () => merge(...[0, 1, 2, 3, 4, 5].map(i => part(ROUND, i % 2 ? 0xf4efe2 : 0xdcd2e8, [Math.cos(i * 1.047) * 0.42, 1.05, Math.sin(i * 1.047) * 0.42], [0.55, 0.85, 0.55])), part(CONE, 0xf4efe2, [0, 2.2, 0], [0.45, 1.2, 0.45]), part(TUBE, 0xcfc49a, [0, 2.8, 0], [0.12, 0.6, 0.12]), ...face(1.3, 0.9, 0.95), ...limbs(0xdcd2e8, 0.92, 1)),
    gold: () => merge(...marrow(0xffcf2a, 0xffe98a)),
  };
  const crown = (y, color = 0xffd23a, r = 0.55) => [part(TUBE, color, [0, y, 0], [r, 0.25, r]), ...[0, 1, 2, 3, 4, 5].map(i => part(CONE, color, [Math.cos(i * 1.047) * r * 0.9, y + 0.3, Math.sin(i * 1.047) * r * 0.9], [0.13, 0.4, 0.13])), part(KNOB, 0xe0305a, [0, y, r], [0.12])];
  const BOSS_SHAPES = {
    king: () => merge(VEG_SHAPES.spud(), ...crown(2.45), part(CONE, 0x9a1f3a, [0, 0.95, -0.7], [0.95, 1.9, 0.3])),
    marrow: () => merge(...marrow(0x4f9a4a, 0xa9d46a)),
    queen: () => merge(VEG_SHAPES.onion(), ...crown(2.2, 0xe8f0ff, 0.42), part(CONE, 0x7a3a9a, [0, 0.6, -0.2], [1.25, 1.2, 1.1])),
    don: () => merge(VEG_SHAPES.chilli(), part(TUBE, INK, [0.12, 2.75, 0], [0.95, 0.1, 0.95]), part(TUBE, INK, [0.12, 3.02, 0], [0.56, 0.5, 0.56]), part(TUBE, 0xffd23a, [0.12, 2.86, 0], [0.58, 0.13, 0.58]), ...[-1, 1].map(s => part(CONE, INK, [s * 0.26, 1.72, 0.7], [0.1, 0.5, 0.1], [0, 0, s * 1.9]))),
    jack: () => merge(...pumpkin(), part(TUBE, INK, [0, 2, 0], [0.9, 0.1, 0.9]), part(TUBE, INK, [0, 2.5, 0], [0.56, 1, 0.56]), part(TUBE, 0xb33adf, [0, 2.15, 0], [0.58, 0.2, 0.58])),
  };

  return {
    ...Assets.each('undead-', VEG_SHAPES),
    ...Assets.each('veg-boss-', BOSS_SHAPES),
  };
});
