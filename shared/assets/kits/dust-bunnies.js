// Kit: groups, rings, stars and bristles for the moon bunnies. Made for Dust Bunnies, and used by its packs.
// Needs: scene.js.
Assets.kit('dust-bunnies', () => {
  const INK = 0x2a2350;
  const CAPSULE = new THREE.CapsuleGeometry(1, 2, 4, 10);
  const RING = new THREE.TorusGeometry(1, 0.09, 8, 40);
  const starShape = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5, r = i % 2 ? 0.48 : 1;
      s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).center();
  })();
  const group = (parent, at, size, turn) => {
    const g = pose(new THREE.Group(), at, size, turn);
    parent?.add(g);
    return g;
  };

  const bristles = (g, z, wide, color, high = 0.2) => {
    const n = Math.round(wide * 9);
    for (let i = 0; i < n; i++) put(g, SPIKE, paint(color), [((i + 0.5) / n - 0.5) * wide * 2, high / 2, z], [0.09, high * 1.3, 0.12]);
  };

  return { INK, CAPSULE, RING, starShape, group, bristles };
});
