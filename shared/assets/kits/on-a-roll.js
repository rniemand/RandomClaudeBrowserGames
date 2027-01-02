// Kit: lumpy leaves, rocks and crags, and `join` for shapes coloured by vertex. Made for On a Roll, and used by its packs.
Assets.kit('on-a-roll', () => {
  const LOW = new THREE.SphereGeometry(1, 12, 9), DOME = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const RING = new THREE.TorusGeometry(1, 0.16, 8, 22), PRISM = new THREE.CylinderGeometry(1, 1, 1, 3), PEAK = new THREE.ConeGeometry(1, 1, 9, 5);
  // Bumps upon bumps, as smooth as the shape is fine.
  const lumpy = (shape, much, seed) => {
    const g = shape.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wave = f => Math.sin(x * f + seed) * Math.sin(y * f * 1.1 + seed * 2.3) * Math.sin(z * f * 0.9 + seed * 3.1);
      const k = 1 + much * (wave(4.2) + wave(9) * 0.6 + wave(17) * 0.3);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const LEAVES = [1, 2, 3].map(s => lumpy(new THREE.SphereGeometry(1, 24, 16), 0.3, s)), BUSH = [1, 2, 3].map(s => lumpy(LOW, 0.34, s)), PUFF = lumpy(new THREE.SphereGeometry(1, 18, 12), 0.2, 6);
  const join = parts => THREE.mergeGeometries(parts);
  const T = Math.PI, Q = Math.PI / 2;

  return { LOW, DOME, RING, PRISM, PEAK, LEAVES, BUSH, PUFF, join, T, Q };
});
