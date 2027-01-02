// Scenery: the frame of a gate that gives soldiers. First made for As Advertised. How to use it: ../README.md.
// Needs: scene.js.
Assets.pack('scenery/advert-gate', {
  'advert-gate': { title: 'Gate frame', tags: 'gate sign board barrier' },
}, () => {
  // A sign without its writing: a board on two feet.
  const boardShape = () => THREE.mergeGeometries([
    part(BOX, 0xffffff, [0, 0.92, 0], [3.7, 1.36, 0.1]),
    part(BOX, 0xbfbfc8, [-1.88, 0.8, 0], [0.13, 1.6, 0.2]),
    part(BOX, 0xbfbfc8, [1.88, 0.8, 0], [0.13, 1.6, 0.2]),
    part(BOX, 0xbfbfc8, [-1.88, 0.06, 0], [0.3, 0.12, 0.6]),
    part(BOX, 0xbfbfc8, [1.88, 0.06, 0], [0.3, 0.12, 0.6]),
  ]);

  return {
    'advert-gate': boardShape,
  };
});
