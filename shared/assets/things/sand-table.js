// Things: small stone and metal works for a table of square tiles, one unit wide. `userData` holds the part that moves. First made for Angle of Repose. How to use it: ../README.md.
Assets.pack('things/sand-table', {
  'table-pillar': { title: 'Stone pillar', tags: 'stone building' },
  'table-bell': { title: 'Bell in a frame. `userData.swing` swings', tags: 'metal music brass' },
  'table-spring': { title: 'Spring of water. `userData.jet` rises', tags: 'water fountain' },
  'table-well': { title: 'Dark well', tags: 'stone hole' },
  'table-dam': { title: 'Iron dam round a tile', tags: 'metal fence wall' },
}, () => {
  const std = (color, rough = 0.85, metal = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const mesh = (geo, mat, y = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  };
  const stone = std('#a9a196'),
    brass = std('#d9a441', 0.35, 0.7),
    iron = std('#3d4a50', 0.6, 0.4),
    water = std('#3fb4bd', 0.25),
    dark = new THREE.MeshBasicMaterial({ color: '#12262b' });
  const build = {
    pillar() {
      const g = new THREE.Group();
      g.add(
        mesh(new THREE.BoxGeometry(0.8, 0.16, 0.8), stone, 0.08),
        mesh(new THREE.CylinderGeometry(0.25, 0.31, 1.3, 10), stone, 0.75),
        mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), stone, 1.45),
      );
      return g;
    },
    bell() {
      const g = new THREE.Group(),
        swing = new THREE.Group(),
        pts = [
          [0, 0.0],
          [0.1, 0],
          [0.17, -0.1],
          [0.2, -0.3],
          [0.3, -0.44],
        ].map(p => new THREE.Vector2(...p));
      const mat = brass.clone();
      mat.side = THREE.DoubleSide;
      for (const x of [-0.36, 0.36]) {
        const p = mesh(new THREE.BoxGeometry(0.07, 0.86, 0.07), iron, 0.43);
        p.position.x = x;
        g.add(p);
      }
      g.add(mesh(new THREE.BoxGeometry(0.82, 0.08, 0.1), iron, 0.86));
      swing.position.y = 0.8;
      swing.add(
        mesh(new THREE.LatheGeometry(pts, 14), mat),
        mesh(new THREE.SphereGeometry(0.07, 8, 6), iron, -0.44),
      );
      g.add(swing);
      g.userData.swing = swing;
      return g;
    },
    spring() {
      const g = new THREE.Group(),
        r = mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 20), stone, 0.06);
      r.rotation.x = Math.PI / 2;
      const w = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 18), water, 0.06),
        j = mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.5, 8), water, 0.25);
      g.add(r, w, j);
      g.userData.jet = j;
      return g;
    },
    well() {
      const g = new THREE.Group(),
        r = mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 24), stone, 0.1);
      r.rotation.x = Math.PI / 2;
      g.add(r, mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 24), dark, 0.04, false));
      return g;
    },
    dam() {
      const g = new THREE.Group();
      for (const [x, z, w, d] of [
        [0, -0.43, 0.94, 0.1],
        [0, 0.43, 0.94, 0.1],
        [-0.43, 0, 0.1, 0.94],
        [0.43, 0, 0.1, 0.94],
      ]) {
        const m = mesh(new THREE.BoxGeometry(w, 0.34, d), iron, 0.05);
        m.position.x = x;
        m.position.z = z;
        g.add(m);
      }
      return g;
    },
  };

  return Assets.each('table-', build);
});
