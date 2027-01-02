// Scenery: what stands round an allotment at night. Shapes with vertex colours. First made for Mulch Ado. How to use it: ../README.md.
// Needs: scene.js, kits/mulch-ado.js.
Assets.pack('scenery/allotment', {
  'allotment-shed': { title: 'Garden shed', tags: 'garden allotment' },
  'allotment-glass': { title: 'Greenhouse', tags: 'garden allotment' },
  'allotment-crow': { title: 'Scarecrow', tags: 'garden allotment' },
  'allotment-tree': { title: 'Bare tree', tags: 'garden allotment' },
  'allotment-patch': { title: 'Pumpkin patch', tags: 'garden allotment' },
  'allotment-barrow': { title: 'Wheelbarrow', tags: 'garden allotment' },
  'allotment-lamp': { title: 'Garden lamp', tags: 'garden allotment' },
  'allotment-hedge': { title: 'Hedge', tags: 'garden allotment' },
  'allotment-sign': { title: 'Sign', tags: 'garden allotment' },
}, () => {
  const { merge, WHITE, TUBE, WOOD, ROUND, CONE, TINY, INK, KNOB } = Assets.kit('mulch-ado');

  // What stands around the field.
  const PROPS = {
    shed: () => merge(part(BOX, 0x7a5a8a, [0, 1.6, 0], [4.4, 3.2, 3.6]), ...[-1.6, -0.8, 0, 0.8, 1.6].map(x => part(BOX, 0x6a4a7a, [x, 1.6, 1.82], [0.08, 3.2, 0.05])), part(BOX, 0x4a3050, [-1.2, 3.75, 0], [3.1, 0.25, 4.3], [0, 0, 0.5]), part(BOX, 0x4a3050, [1.2, 3.75, 0], [3.1, 0.25, 4.3], [0, 0, -0.5]), part(BOX, 0x3f2a48, [0.9, 1.15, 1.85], [1.3, 2.3, 0.1]), part(BOX, 0xffd98a, [-1, 1.9, 1.85], [1.2, 1, 0.1]), part(BOX, 0x4a3050, [-1, 1.9, 1.9], [0.1, 1, 0.1]), part(BOX, 0x4a3050, [-1, 1.9, 1.9], [1.2, 0.1, 0.1])),
    glass: () => merge(part(BOX, 0x9adfd0, [0, 1.2, 0], [3.4, 2.4, 5]), part(BOX, 0xb8efe0, [-0.8, 2.9, 0], [2.1, 0.12, 5], [0, 0, 0.6]), part(BOX, 0xb8efe0, [0.8, 2.9, 0], [2.1, 0.12, 5], [0, 0, -0.6]), ...[-2.5, -1.25, 0, 1.25, 2.5].flatMap(z => [-1.72, 1.72].map(x => part(BOX, WHITE, [x, 1.2, z], [0.12, 2.4, 0.12]))), ...[-1.72, 1.72].map(x => part(BOX, WHITE, [x, 2.4, 0], [0.14, 0.14, 5.1])), part(BOX, WHITE, [0, 3.45, 0], [0.16, 0.16, 5.1])),
    crow: () => merge(part(TUBE, WOOD, [0, 1.5, 0], [0.12, 3, 0.12]), part(TUBE, WOOD, [0, 2.2, 0], [0.09, 2.9, 0.09], [0, 0, Math.PI / 2]), part(BOX, 0xb0303a, [0, 1.95, 0], [1.1, 1.3, 0.5]), part(BOX, 0xb0303a, [0, 2.25, 0], [2.4, 0.42, 0.42]), part(ROUND, 0xf0cf8a, [0, 3.1, 0], [0.45]), part(TUBE, 0x5a3a2a, [0, 3.4, 0], [0.8, 0.08, 0.8]), part(CONE, 0x5a3a2a, [0, 3.75, 0], [0.5, 0.8, 0.5]), ...[-1, 1].map(s => part(TINY, INK, [s * 0.16, 3.14, 0.42], [0.08]))),
    tree: () => merge(part(TUBE, 0x4a3348, [0, 2, 0], [0.35, 4, 0.35]), ...[[0.9, 3.7, 0.7], [-0.9, 4.1, -0.8], [0.6, 4.9, 0.4], [-0.4, 5.1, -0.35], [0.2, 3.9, 0.1]].map(([x, y, r], i) => part(CONE, 0x4a3348, [x, y, (i % 3 - 1) * 0.6], [0.16, 2.4, 0.16], [(i % 3 - 1) * 0.5, 0, -r]))),
    patch: () => merge(...[[0, 0, 0.62], [1.2, 0.5, 0.45], [-0.9, 0.8, 0.5], [0.4, 1.4, 0.35]].flatMap(([x, z, r]) => [part(ROUND, 0xf08a2a, [x, r * 0.75, z], [r, r * 0.8, r]), part(ROUND, 0xd96a16, [x, r * 0.75, z], [r * 0.4, r * 0.84, r * 1.03]), part(TUBE, 0x5f7a34, [x, r * 1.6, z], [0.07, 0.3, 0.07])])),
    barrow: () => merge(part(BOX, 0x3fa07a, [0, 0.95, 0], [1.3, 0.6, 1.9]), part(ROUND, 0x6b4428, [0, 1.2, 0], [0.6, 0.45, 0.85]), part(TUBE, INK, [0, 0.4, -1.2], [0.4, 0.16, 0.4], [0, 0, Math.PI / 2]), ...[-1, 1].flatMap(s => [part(TUBE, WOOD, [s * 0.5, 0.85, 1.3], [0.06, 1.6, 0.06], [1.45, 0, 0]), part(TUBE, INK, [s * 0.45, 0.35, 0.7], [0.05, 0.7, 0.05])])),
    lamp: () => merge(part(TUBE, INK, [0, 1.3, 0], [0.08, 2.6, 0.08]), part(BOX, INK, [0, 2.65, 0], [0.5, 0.08, 0.5]), part(BOX, 0xffe08a, [0, 2.95, 0], [0.36, 0.52, 0.36]), part(CONE, INK, [0, 3.36, 0], [0.42, 0.34, 0.42])),
    hedge: () => merge(...[0, 1, 2, 3, 4].map(i => part(KNOB, i % 2 ? 0x35604a : 0x2c5242, [i * 0.95 - 1.9, 0.8 + (i % 2) * 0.2, (i % 3) * 0.2], [0.95, 1.15, 0.85], [i, i, 0]))),
    sign: () => merge(part(TUBE, WOOD, [0, 0.6, 0], [0.07, 1.2, 0.07]), part(BOX, 0xe8cf9a, [0, 1.15, 0], [1.1, 0.7, 0.1]), part(CONE, 0xff8426, [0, 1.12, 0.07], [0.14, 0.42, 0.04], [Math.PI, 0, 0]), part(BOX, 0x4f9a3a, [0, 1.38, 0.07], [0.16, 0.12, 0.04])),
  };

  return {
    ...Assets.each('allotment-', PROPS),
  };
});
