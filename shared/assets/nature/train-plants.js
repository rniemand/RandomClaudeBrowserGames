// Nature: odd plants for a pot, in any colour. First made for Running Late. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/running-late.js.
Assets.pack('nature/train-plants', {
  'plant-fern': { title: 'Plant: fern', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-moss': { title: 'Plant: moss', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-flower': { title: 'Plant: flower', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-bell': { title: 'Plant: bell', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-vine': { title: 'Plant: vine', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-spike': { title: 'Plant: spike', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-tree': { title: 'Plant: tree', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-root': { title: 'Plant: root', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
  'plant-grass': { title: 'Plant: grass', tags: 'plant flower garden', looks: { Green: [0x4fa86a], Red: [0xff5a3c], Blue: [0x9db4ff] } },
}, () => {
  const { lit, pipe, ICO, FLAT, merge } = Assets.kit('running-late');

  // Rare plants, by look. They stand in the bed of a garden.
  const LOOKS = {
    fern: c => Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 0.25 + (i % 3) * 0.12; return part(SPIKE, i % 2 ? c : lit(c, 0.75), [Math.cos(a) * r, 0.95 + (i % 4) * 0.08, Math.sin(a) * r * 0.8 - 0.2], [0.13, 0.95, 0.07], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }),
    moss: c => Array.from({ length: 13 }, (_, i) => part(BALL, i % 2 ? c : lit(c, 0.7), [Math.cos(i * 2.4) * (i * 0.062), 0.7, Math.sin(i * 2.4) * i * 0.045 - 0.2], [0.24, 0.12 + (i % 3) * 0.08, 0.22])),
    flower: c => [-0.55, 0, 0.55].flatMap((x, i) => [pipe(0x4f8a42, [x, 0.95, -0.2], 0.75, 0.035), part(ICO, 0x5da548, [x, 0.72, -0.2], [0.26, 0.12, 0.2]), ...[0, 1, 2, 3, 4].map(k => part(BALL, c, [x + Math.cos(k * 1.257 + i) * 0.17, 1.38 + Math.sin(k * 1.257 + i) * 0.17, -0.12], [0.14, 0.14, 0.05])), part(BALL, 0xffe08a, [x, 1.38, -0.07], [0.1])]),
    bell: c => [-0.5, 0.05, 0.55].flatMap((x, i) => [pipe(0x4f8a42, [x, 1, -0.2], 0.9 + i * 0.1, 0.035), part(SPIKE, c, [x + 0.18, 1.35, -0.15], [0.2, 0.36, 0.2]), part(BALL, 0xffe08a, [x + 0.18, 1.15, -0.15], [0.07]), pipe(0x4f8a42, [x + 0.09, 1.53, -0.18], 0.22, 0.03, FLAT)]),
    vine: c => [pipe(0x7a5a38, [-0.6, 1.1, -0.35], 1.1, 0.04), pipe(0x7a5a38, [0.6, 1.1, -0.35], 1.1, 0.04), pipe(0x7a5a38, [0, 1.6, -0.35], 1.3, 0.04, FLAT), ...Array.from({ length: 15 }, (_, i) => part(ICO, i % 2 ? c : lit(c, 0.75), [-0.65 + (i % 5) * 0.32, 0.75 + Math.floor(i / 5) * 0.36 + (i % 2) * 0.08, -0.25], [0.17, 0.14, 0.1]))],
    spike: c => [[0, 1.15], [-0.45, 0.8], [0.45, 0.9], [-0.2, 0.65], [0.72, 0.55]].map(([x, h]) => part(SPIKE, c, [x, 0.6 + h / 2, -0.2 + (h - 0.8) * 0.4], [0.17, h, 0.17], [0, 0, -x * 0.3])).concat([part(ICO, lit(c, 0.6), [0, 0.68, -0.15], [0.55, 0.12, 0.35])]),
    tree: c => [pipe(0x6a4c36, [0, 0.95, -0.2], 0.75, 0.09), ...[[0, 1.45, 0.42], [-0.38, 1.3, 0.3], [0.4, 1.34, 0.3]].map(([x, y, r]) => part(ICO, 0x5a9a4a, [x, y, -0.2], [r, r * 0.8, r])), ...[[-0.3, 1.2], [0.15, 1.32], [0.45, 1.18], [0, 1.6]].map(([x, y]) => part(BALL, c, [x, y, 0.15], [0.1]))],
    root: c => [[-0.5, 0.28], [0.05, 0.36], [0.58, 0.25]].flatMap(([x, r]) => [part(BALL, c, [x, 0.72, -0.15], [r, r * 0.75, r]), ...[-0.4, 0, 0.4].map(t => part(SPIKE, 0x5da548, [x + t * 0.3, 1.1, -0.15], [0.06, 0.45, 0.04], [0, 0, -t]))]),
    grass: c => Array.from({ length: 26 }, (_, i) => part(SPIKE, i % 2 ? c : lit(c, 0.8), [-0.85 + (i % 13) * 0.14, 0.95, i < 13 ? -0.45 : 0.05], [0.055, 0.6 + (i * 7 % 5) * 0.09, 0.04], [0, 0, Math.sin(i * 3) * 0.25])),
  };

  const plantShape = (look, color = 0x4fa86a) => keep(`plant ${look} ${color}`, () => merge(LOOKS[look](color)));

  return {
    ...Assets.each('plant-', LOOKS, plantShape),
  };
});
