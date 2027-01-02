// Kit: hexes, ink and bone, and a way to join the still parts of a model. Made for Hexwright, and used by its packs.
// Needs: scene.js.
Assets.kit('hexwright', () => {
  const INK = 0x241b3a, BONE = 0xf3e8cf, EMBER = 0xffa531;

  // Joins the still parts of a model that share a material into one mesh, as drawing few meshes is much faster.
  // The joined shapes are kept by name, so each kind is only made once.
  const fusedShapes = new Map();
  function fuse(name, g) {
    const byPaint = new Map();
    for (const m of g.children.filter(c => c.isMesh && !(g.eyes ?? []).includes(c))) {
      if (!byPaint.has(m.material)) byPaint.set(m.material, []);
      byPaint.get(m.material).push(m);
    }
    let n = 0;
    for (const [material, list] of byPaint) {
      const key = `${name} ${n++}`;
      if (!fusedShapes.has(key)) {
        fusedShapes.set(key, THREE.mergeGeometries(list.map(m => {
          m.updateMatrix();
          const shape = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          return shape.applyMatrix4(m.matrix);
        })));
      }
      g.remove(...list);
      put(g, fusedShapes.get(key), material);
    }
    return g;
  }

  return { INK, BONE, EMBER, fuse };
});
