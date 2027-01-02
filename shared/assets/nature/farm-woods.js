// Nature: many trees in one draw, from a list of [x, z, size]. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, scene.js.
Assets.pack('nature/farm-woods', {
  'farm-forest': { title: 'Trees', tags: 'tree forest pine oak', looks: { Firs: [[[-2, 0, 1], [2, 1, 1.2]], 'fir'], Broad: [[[-2, 0, 1], [2, 1, 1.2]], 'oak'] } },
}, () => {
  // Many trees at once: [x, z, size]. Two kinds.
  function forest(places, kind) {
    const shape = THREE.mergeGeometries(kind === 'fir'
      ? [part(ROD, 0x6b4a2e, [0, 0.6, 0], [0.2, 1.2, 0.2]), ...[0, 1, 2, 3].map(i => part(SPIKE, [0x2c5f38, 0x336b3e, 0x3a7745, 0x42824c][i], [0, 1.9 + i * 1.05, 0], [1.6 - i * 0.33, 1.9, 1.6 - i * 0.33]))]
      : [part(ROD, 0x7a5838, [0, 1, 0], [0.24, 2, 0.24]), ...[[0, 3.2, 0, 1.5], [0.9, 2.7, 0.3, 1], [-0.8, 2.8, -0.4, 1.1], [0.2, 2.6, -0.9, 1], [-0.1, 4, 0.2, 1]].map(([x, y, z, r], i) => part(BALL, [0x5c8f3c, 0x528436, 0x649944, 0x4d7c33, 0x74a84e][i], [x, y, z], [r, r * 0.9, r]))]);
    const mesh = new THREE.InstancedMesh(shape, keep('forest', () => new THREE.MeshLambertMaterial({ vertexColors: true })), places.length), o = new THREE.Object3D();
    places.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.y = i * 2.4; o.scale.setScalar(s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }

  return {
    'farm-forest': forest,
  };
});
