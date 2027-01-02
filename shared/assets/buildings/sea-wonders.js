// Buildings: nine wonders about 6 high. `spin` turns about `axis` at `at`. First made for High and Dry. How to use it: ../README.md.
// Needs: scene.js, kits/high-and-dry.js.
Assets.pack('buildings/sea-wonders', {
  'wonder-colossus': { title: 'Wonder: colossus', tags: 'wonder monument big' },
  'wonder-dome': { title: 'Wonder: dome', tags: 'wonder monument big' },
  'wonder-organ': { title: 'Wonder: organ', tags: 'wonder monument big' },
  'wonder-tree': { title: 'Wonder: tree', tags: 'wonder monument big' },
  'wonder-wheel': { title: 'Wonder: wheel', tags: 'wonder monument big' },
  'wonder-beacon': { title: 'Wonder: beacon', tags: 'wonder monument big' },
  'wonder-spire': { title: 'Wonder: spire', tags: 'wonder monument big' },
  'wonder-orrery': { title: 'Wonder: orrery', tags: 'wonder monument big' },
  'wonder-gate': { title: 'Wonder: gate', tags: 'wonder monument big' },
}, () => {
  const { bit, HOOP, join, STONE2, TAPER, BRONZE, DRUM, GOLD, CONE, STONE, column, TAU, window8, WHITE, DOME, WOOD, BLOB, LAMP,
    TEAL, ROOF } = Assets.kit('high-and-dry');

  // Each about 6 high and 3 wide. `spin` turns about the given axis, at `at`.
  const ring3 = (color, r, turn, thick = 1, glow = 0) => bit(HOOP, color, [0, 0, 0], [r, r, r * thick], turn, glow);
  const GREAT = {
    colossus: () => ({
      still: join([bit(BOX, STONE2, [0, 0.3, 0], [2, 0.6, 2]), bit(TAPER, BRONZE, [0, 1.9, 0], [0.8, 2.8, 0.62]), bit(TAPER, 0x4a9682, [0, 3.7, 0], [0.62, 1.2, 0.46], [Math.PI, 0, 0]), bit(DRUM, GOLD, [0, 3.1, 0], [0.62, 0.12, 0.5]), bit(BALL, BRONZE, [0, 4.75, 0], [0.38, 0.46, 0.4]), ...Array.from({ length: 7 }, (_, i) => bit(CONE, GOLD, [Math.cos((i / 6) * Math.PI) * 0.5, 4.95 + Math.sin((i / 6) * Math.PI) * 0.42, 0], [0.07, 0.4, 0.07], [0, 0, (i / 6) * Math.PI - Math.PI / 2], -0.3)), bit(DRUM, BRONZE, [0.82, 4.75, 0.1], [0.17, 1.9, 0.17], [0, 0, -0.22]), bit(DRUM, BRONZE, [-0.72, 3.45, 0.22], [0.17, 1.5, 0.17], [0.5, 0, -0.3]), bit(BOX, GOLD, [-0.78, 2.9, 0.6], [0.6, 0.8, 0.14], [0.2, 0.3, 0]), bit(DRUM, GOLD, [1.02, 5.7, 0.1], [0.27, 0.12, 0.27]), bit(BALL, 0xffd98a, [1.02, 6, 0.1], [0.3], undefined, -2.8)]),
    }),
    dome: () => ({
      still: join([bit(DRUM, STONE2, [0, 0.2, 0], [1.9, 0.4, 1.9]), bit(DRUM, STONE, [0, 1.3, 0], [1.5, 2, 1.5]), ...Array.from({ length: 12 }, (_, i) => column(Math.cos((i * TAU) / 12) * 1.68, Math.sin((i * TAU) / 12) * 1.68, 1.9).map(g => g.translate(0, 0.35, 0))).flat(), ...window8(1.3, 1.5, 0.9, 0.3, 12), bit(DRUM, WHITE, [0, 2.35, 0], [1.85, 0.2, 1.85]), bit(DRUM, STONE, [0, 2.8, 0], [1.42, 0.8, 1.42]), bit(DOME, GOLD, [0, 3.2, 0], [1.52, 1.75, 1.52], undefined, -0.12), bit(DRUM, WHITE, [0, 5.1, 0], [0.3, 0.55, 0.3]), bit(CONE, GOLD, [0, 5.75, 0], [0.34, 0.8, 0.34], undefined, -0.4), ...[0, 1, 2, 3].flatMap(i => [bit(DRUM, STONE, [Math.cos((i + 0.5) * TAU / 4) * 1.95, 1.2, Math.sin((i + 0.5) * TAU / 4) * 1.95], [0.32, 2.4, 0.32]), bit(DOME, GOLD, [Math.cos((i + 0.5) * TAU / 4) * 1.95, 2.4, Math.sin((i + 0.5) * TAU / 4) * 1.95], [0.4, 0.5, 0.4], undefined, -0.12)])]),
    }),
    organ: () => ({
      still: join([bit(BOX, STONE2, [0, 0.4, 0], [3, 0.8, 1.6]), ...Array.from({ length: 11 }, (_, i) => {
        const h = 5.6 - Math.abs(i - 5) * 0.62 + (i % 2) * 0.35;
        const [x, z] = [(i - 5) * 0.27, -Math.cos(((i - 5) / 5) * 1.3) * 0.35 + 0.2];
        return [bit(DRUM, i % 2 ? 0xd9e6ee : 0xa9c9dc, [x, 0.8 + h / 2, z], [0.13, h, 0.13]), bit(CONE, GOLD, [x, 0.8 + h, z], [0.17, 0.3, 0.17], [Math.PI, 0, 0]), bit(BOX, 0x7fe0e6, [x, 1.35, z + 0.13], [0.12, 0.35, 0.05], undefined, -0.9)];
      }).flat(), bit(BOX, GOLD, [0, 0.95, 0.55], [2.4, 0.18, 0.4]), bit(BOX, 0x7fe0e6, [0, 0.6, 0.82], [2.2, 0.6, 0.06], undefined, -0.5)]),
    }),
    tree: () => ({
      still: join([bit(TAPER, WOOD, [0, 1.5, 0], [0.62, 3, 0.62]), ...[0, 1, 2, 3, 4].map(i => bit(TAPER, 0x7a4d35, [Math.cos(i * 1.256) * 0.7, 0.3, Math.sin(i * 1.256) * 0.7], [0.24, 1.5, 0.24], [Math.sin(i * 1.256) * 1, 0, -Math.cos(i * 1.256) * -1])), ...Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4;
        const r = i ? 0.75 + (i % 3) * 0.42 : 0;
        return bit(BLOB, [0xf7a6b8, 0xffc9cf, 0xf28aa6, 0xffe1d8][i % 4], [Math.cos(a) * r, 4.4 + Math.sin(i * 1.7) * 0.7 + (i ? 0 : 1), Math.sin(a) * r], [1.05 - (i % 3) * 0.14], undefined, 0.35);
      }), ...Array.from({ length: 9 }, (_, i) => bit(BLOB, LAMP, [Math.cos(i * 2.1) * (0.9 + (i % 3) * 0.4), 3.1 + (i % 4) * 0.22, Math.sin(i * 2.1) * (0.9 + (i % 3) * 0.4)], [0.09], undefined, -1.6))]),
    }),
    wheel: () => ({
      still: join([...[-0.55, 0.55].flatMap(z => [bit(BOX, STONE, [0, 0.35, z * 1.3], [2.6, 0.7, 0.6]), bit(BOX, STONE, [-0.55, 1.7, z], [0.24, 3.4, 0.24], [0, 0, -0.3]), bit(BOX, STONE, [0.55, 1.7, z], [0.24, 3.4, 0.24], [0, 0, 0.3])]), bit(BOX, 0x7fe0e6, [0, 0.62, 0], [2.4, 0.2, 0.6], undefined, 0.4)]),
      spin: join([ring3(GOLD, 2.5, [0, 0, 0], 2.2), ring3(WOOD, 2.2, [0, 0, 0], 3), bit(DRUM, GOLD, [0, 0, 0], [0.28, 1.35, 0.28], [Math.PI / 2, 0, 0]), ...Array.from({ length: 12 }, (_, i) => [bit(BOX, WOOD, [Math.cos((i * TAU) / 12) * 1.2, Math.sin((i * TAU) / 12) * 1.2, 0], [2.4, 0.09, 0.12], [0, 0, (i * TAU) / 12]), bit(BOX, i % 2 ? TEAL : ROOF, [Math.cos((i * TAU) / 12) * 2.5, Math.sin((i * TAU) / 12) * 2.5, 0], [0.42, 0.42, 0.7], [0, 0, (i * TAU) / 12])]).flat()]),
      at: [0, 3.2, 0], axis: 'z', speed: 0.35,
    }),
    beacon: () => ({
      still: join([bit(DRUM, STONE2, [0, 0.35, 0], [1.4, 0.7, 1.4]), ...[0, 1, 2, 3, 4].map(i => bit(DRUM, i % 2 ? ROOF : WHITE, [0, 1.15 + i * 0.95, 0], [0.86 - i * 0.09, 0.95, 0.86 - i * 0.09])), bit(DRUM, GOLD, [0, 5.5, 0], [0.75, 0.12, 0.75]), bit(BALL, 0xffe7ad, [0, 5.95, 0], [0.4], undefined, -3), bit(CONE, TEAL, [0, 6.7, 0], [0.62, 0.8, 0.62])]),
      beam: true, at: [0, 5.95, 0], axis: 'y', speed: 0.4,
    }),
    spire: () => ({
      still: join([bit(DRUM, STONE2, [0, 0.15, 0], [1.5, 0.3, 1.5]), ...[[0, 0, 6.6, 0.62, 0], [0.75, 0.1, 3.7, 0.42, -0.16], [-0.62, 0.42, 4.3, 0.42, 0.13], [0.1, -0.75, 3, 0.38, 0.05], [-0.4, -0.55, 2.2, 0.3, 0.24], [0.45, 0.7, 2.4, 0.3, -0.14]].map(([x, z, h, r, lean], i) => bit(new THREE.ConeGeometry(1, 1, 5), [0x9ff0f2, 0x6fd3ea, 0xb9c8ff][i % 3], [x, h / 2, z], [r, h, r], [0, i, lean], -0.55))]),
    }),
    orrery: () => ({
      still: join([bit(DRUM, STONE2, [0, 0.25, 0], [1.4, 0.5, 1.4]), bit(TAPER, STONE, [0, 1.1, 0], [0.5, 1.4, 0.5]), bit(BALL, 0xffd273, [0, 3.7, 0], [0.62], undefined, -1.8)]),
      spin: join([ring3(GOLD, 2.3, [0.5, 0, 0], 1.2), ring3(GOLD, 1.85, [1.4, 0.4, 0], 1.2), ring3(GOLD, 1.35, [2.2, 0.9, 0], 1.2), bit(BALL, 0x67b7e8, [2.3, 0, 0], [0.3], undefined, -0.4), bit(BALL, ROOF, [-1.85, 0, 0], [0.24], undefined, -0.4), bit(BALL, 0x9be08a, [0, 1.35, 0], [0.2], undefined, -0.4)]),
      at: [0, 3.7, 0], axis: 'y', speed: 0.6,
    }),
    gate: () => ({
      still: join([bit(BOX, STONE2, [0, 0.3, 0], [3, 0.6, 1.3]), bit(HOOP, WHITE, [0, 3.2, 0], [2.4, 2.4, 6]), bit(HOOP, STONE, [0, 3.2, 0], [2.62, 2.62, 4]), ...Array.from({ length: 9 }, (_, i) => bit(BALL, 0xbfe6ff, [Math.cos((i / 8) * Math.PI) * 2.5, 3.2 + Math.sin((i / 8) * Math.PI) * 2.5, 0], [0.17], undefined, -1.4)), bit(new THREE.CircleGeometry(1, 32), 0x8fd6ff, [0, 3.2, 0], [2.3], undefined, -0.55), bit(new THREE.CircleGeometry(1, 32), 0x8fd6ff, [0, 3.2, -0.01], [2.3], [0, Math.PI, 0], -0.55)]),
    }),
  };

  return {
    ...Assets.each('wonder-', GREAT),
    show: {
      'wonder-colossus': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-dome': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-organ': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-tree': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-wheel': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-beacon': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-spire': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-orrery': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
      'wonder-gate': ({ still, spin, beam, at = [0, 0, 0] }) => { const all = Assets.toObject({ still, beam }), turning = spin && Assets.toObject(spin); if (turning) { turning.position.set(...at); all.add(turning); } return all; },
    },
  };
});
