// Buildings: a village by night. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('buildings/crypt-village', {
  'village-house': { title: 'Timber house with lit windows', tags: 'house cottage village', looks: { House: [{ w: 3, h: 3 }, 0], Wide: [{ w: 4, h: 3 }, 1], Smithy: [{ w: 3, h: 3, kind: 'smithy' }, 2] } },
  'village-fir': { title: 'Dark fir', tags: 'tree pine nature' },
}, () => {
  const { WOOD2, IRON2, mergedMesh } = Assets.kit('dead-ringer');

  const houseModel = (h, i) => {
    const wall = [0xb39a78, 0xa58a70, 0x9d9282, 0xb09070][i], roof = [0x4d3a36, 0x57423a, 0x44404c, 0x5a3f34][i], { w, h: d } = h, tall = 1.5;
    const wedge = new THREE.CylinderGeometry(0.01, 0.72, 1, 4).rotateY(Math.PI / 4);
    const out = [part(BOX, wall, [0, tall / 2, 0], [w * 0.9, tall, d * 0.9]), part(wedge, roof, [0, tall + 0.5, 0], [w * 1.05, 1.1, d * 1.05])];
    for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(part(BOX, WOOD2, [x * w * 0.44, tall / 2, z * d * 0.44], [0.14, tall, 0.14]));
    out.push(part(BOX, WOOD2, [0, tall * 0.98, d * 0.455], [w * 0.92, 0.12, 0.06]), part(BOX, WOOD2, [0.3, 0.5, d * 0.46], [0.62, 1, 0.06]), part(BOX, WOOD2, [w * 0.455, tall * 0.98, 0], [0.06, 0.12, d * 0.92]));
    const lit = [part(BOX, 0xffcf6b, [-w * 0.24, 0.85, d * 0.455], [0.42, 0.42, 0.03]), part(BOX, 0xffcf6b, [w * 0.455, 0.85, 0.1], [0.03, 0.42, 0.42])];
    if (h.kind === 'smithy') { out.push(part(BOX, IRON2, [1.2, 0.35, d * 0.5 + 0.7], [0.5, 0.22, 0.24]), part(BOX, WOOD2, [1.2, 0.12, d * 0.5 + 0.7], [0.3, 0.24, 0.3]), part(BOX, 0x6d6a76, [-w * 0.3, tall + 0.7, 0], [0.5, 1.6, 0.5])); lit.push(part(BOX, 0xff7a1e, [0.3, 0.45, d * 0.47], [0.44, 0.7, 0.05])); }
    return mergedMesh(out, lit);
  };
  const treeModel = () => [part(ROD, 0x3b2c22, [0, 0.4, 0], [0.11, 0.8, 0.11]), part(SPIKE, 0x2b4438, [0, 1.15, 0], [0.62, 1.1, 0.62]), part(SPIKE, 0x355345, [0, 1.75, 0], [0.45, 0.95, 0.45])];

  return {
    'village-house': houseModel,
    'village-fir': treeModel,
  };
});
