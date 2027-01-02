// Buildings: what is left of a chapel, seven wide, open to the front. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('buildings/crypt-chapel', {
  'village-chapel-ruin': { title: 'Ruin of a chapel', tags: 'ruin stone church' },
}, () => {
  const { mergedMesh } = Assets.kit('dead-ringer');

  return { 'village-chapel-ruin': () => mergedMesh([part(BOX, 0x6d6a76, [-3.4, 0.8, -1.6], [0.5, 1.6, 0.5]), part(BOX, 0x7d7a86, [-3.4, 0.5, 0.2], [0.45, 1, 3]), part(BOX, 0x6d6a76, [3.4, 1.2, -1.6], [0.5, 2.4, 0.5]), part(BOX, 0x7d7a86, [3.4, 0.35, 0.1], [0.45, 0.7, 2.8]), part(BOX, 0x7d7a86, [-1.6, 0.6, -1.8], [3, 1.2, 0.45]), part(BOX, 0x75727e, [2, 1, -1.8], [2.4, 2, 0.45]), part(BOX, 0x7d7a86, [0.4, 0.3, -1.8], [1.2, 0.6, 0.45])]) };
});
