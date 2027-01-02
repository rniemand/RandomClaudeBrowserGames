// Things: what flies, lies about and grows in a crypt: shots, loot and brambles. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('things/crypt-shots', {
  'crypt-shot-arrow': { title: 'Arrow', tags: 'shot magic weapon' },
  'crypt-shot-spark': { title: 'Spark', tags: 'shot magic weapon' },
  'crypt-shot-fire': { title: 'Ball of fire', tags: 'shot magic weapon' },
  'crypt-shot-bone': { title: 'Thrown bone', tags: 'shot magic weapon' },
  'crypt-shot-poison': { title: 'Blob of poison', tags: 'shot magic weapon' },
  'crypt-shot-cold': { title: 'Shard of ice', tags: 'shot magic weapon' },
  'crypt-shot-ink': { title: 'Blob of ink', tags: 'shot magic weapon' },
  'crypt-shot-storm': { title: 'Storm in a ring', tags: 'shot magic weapon' },
  'crypt-coins': { title: 'Gold coins', tags: 'gold loot money' },
  'crypt-heart': { title: 'Ball of life', tags: 'loot health' },
  'crypt-loot-box': { title: 'Parcel of loot', tags: 'loot box', looks: { Plain: [0x8a8580], Blue: [0x5d7fc9], Gold: [0xc9a93a], Orange: [0xe07a2a] } },
  'crypt-loot-ring': { title: 'Ring with a stone', tags: 'loot jewel gold', looks: { Blue: [0x5d7fc9], Green: [0x4fb86c] } },
  'crypt-ghost-axe': { title: 'Ghostly axe', tags: 'weapon magic spirit' },
  'crypt-storm-cloud': { title: 'Storm cloud', tags: 'magic weather sky' },
  'crypt-snare': { title: 'Snare with teeth', tags: 'trap metal' },
  'crypt-brambles': { title: 'Patch of brambles, as one shape', tags: 'plant thorn trap', looks: { Small: [1], Wide: [2.4] } },
}, () => {
  const { GEM, HOOP, BONE, IRON, IRON2, WOOD, WOOD2, GOLD, mergedMesh } = Assets.kit('dead-ringer');

  // [what is lit, what shines]
  const SHOTS = {
    arrow: [[part(BOX, WOOD, [0, 0, 0], [0.025, 0.025, 0.5]), part(SPIKE, 0xd8d2c4, [0, 0, 0.28], [0.04, 0.1, 0.04], [Math.PI / 2, 0, 0]), part(BOX, 0xf1ead8, [0, 0, -0.22], [0.09, 0.02, 0.1])], []],
    spark: [[], [part(GEM, 0xd8ccff, [0, 0, 0], [0.12]), part(GEM, 0x8f7aff, [0, 0, -0.13], [0.08])]],
    fire: [[], [part(GEM, 0xffc34d, [0, 0, 0.03], [0.16]), part(GEM, 0xff7a1e, [0, 0, -0.12], [0.15]), part(GEM, 0xc43a14, [0, 0, -0.27], [0.1])]],
    bone: [[part(ROD, BONE, [0, 0, 0], [0.035, 0.32, 0.035], [Math.PI / 2, 0, 0]), part(BALL, BONE, [0, 0, 0.17], [0.07]), part(BALL, BONE, [0, 0, -0.17], [0.07])], []],
    poison: [[], [part(BALL, 0x9be04a, [0, 0, 0], [0.15]), part(BALL, 0xd8ff8a, [0.04, 0.05, 0.04], [0.06])]],
    cold: [[], [part(GEM, 0xd8f6ff, [0, 0, 0.02], [0.08, 0.08, 0.24]), part(GEM, 0x8fd8ff, [0, 0, -0.1], [0.1, 0.1, 0.16])]],
    ink: [[], [part(BALL, 0x9a6aff, [0, 0, 0], [0.15]), part(BALL, 0x4a2a8a, [0, 0.03, -0.13], [0.1]), part(BALL, 0xe0ccff, [0.05, 0.06, 0.05], [0.045])]],
    storm: [[], [part(GEM, 0xb9a8ff, [0, 0, 0], [0.17]), part(HOOP, 0xffe9a0, [0, 0, 0], [0.22])]],
  };
  const join = list => (list.length ? THREE.mergeGeometries(list) : null);

  return {
    ...Assets.each('crypt-shot-', Object.fromEntries(Object.entries(SHOTS).map(([id, [plain, glow]]) => [id, () => ({ plain: join(plain), glow: join(glow) })]))),
    'crypt-coins': () => mergedMesh([0, 1, 2, 3].map(i => part(ROD, GOLD, [Math.cos(i * 2) * 0.08, 0.03 + i * 0.02, Math.sin(i * 2) * 0.08], [0.08, 0.03, 0.08]))),
    'crypt-heart': () => mergedMesh([], [part(BALL, 0xff4a4a, [0, 0.2, 0], [0.13]), part(BALL, 0xffb0a0, [0.04, 0.25, 0.04], [0.04])]),
    'crypt-loot-ring': color => mergedMesh([part(HOOP, GOLD, [0, 0.09, 0], [0.1, 0.1, 0.12], [1.2, 0, 0]), part(GEM, color, [0, 0.17, 0.03], [0.05])]),
    'crypt-loot-box': color => mergedMesh([part(BOX, color, [0, 0.09, 0], [0.32, 0.16, 0.26]), part(BOX, WOOD2, [0, 0.12, 0], [0.34, 0.05, 0.1])]),
    'crypt-ghost-axe': () => { const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }); put(g, BOX, glow, [0, 0, 0], [0.05, 0.05, 0.9]); put(g, BOX, glow, [0.2, 0, 0.3], [0.4, 0.04, 0.34]); return g; },
    'crypt-storm-cloud': () => { const cloud = new THREE.Group(); const grey = paint(0x4a4666, { clear: 0.8 }); for (const p of [[0, 0, 0, 0.5], [0.45, -0.05, 0.1, 0.36], [-0.42, -0.04, 0.05, 0.38], [0.1, 0.05, -0.35, 0.36]]) put(cloud, BALL, grey, p, [p[3], p[3] * 0.55, p[3]]); return cloud; },
    'crypt-snare': () => mergedMesh([part(HOOP, IRON2, [0, 0.05, 0], [0.32, 0.32, 0.3], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(SPIKE, IRON, [Math.cos(i * 0.785) * 0.3, 0.12, Math.sin(i * 0.785) * 0.3], [0.04, 0.15, 0.04])), part(ROD, 0xb8433a, [0, 0.05, 0], [0.09, 0.04, 0.09])]),
    'crypt-brambles': wide => {
      const n = Math.round(wide * wide * 5);
      return THREE.mergeGeometries(Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = Math.sqrt(i / n) * wide * 0.95; return part(SPIKE, [0x4a7a2c, 0x5f8f35, 0x3b6326][i % 3], [Math.cos(a) * d, 0.18, Math.sin(a) * d], [0.06, 0.4 + (i % 4) * 0.09, 0.06], [Math.sin(i) * 0.5, 0, Math.cos(i * 1.7) * 0.5]); }));
    },
  };
});
