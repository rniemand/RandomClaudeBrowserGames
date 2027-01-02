// Kit: matter, people and beasts in parts, and rigs whose joints move (`makeRig`). Made for Dead Ringer, and used by its packs.
// Needs: scene.js.
Assets.kit('dead-ringer', () => {
  const GEM = new THREE.IcosahedronGeometry(1, 0), HOOP = new THREE.TorusGeometry(1, 0.12, 8, 28), DOME = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const MATTER = {
    plain: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    struck: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.65 }),
    frozen: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x3f7fd0, emissiveIntensity: 0.7 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const BONE = 0xe6dcc2, BONE2 = 0xb7aa8c, IRON = 0x8d96a3, IRON2 = 0x555e6b, WOOD = 0x7a5533, WOOD2 = 0x54381f, GOLD = 0xe8b84a, DARK = 0x17141c;

  // ---- people ----
  // Parts are lists of part(...) calls. `lit` parts shine.
  const human = ({ skin, cloth, trim = cloth, legs = WOOD2, w = 1, skirt, thin }) => {
    const k = thin ? 0.6 : 1;
    return {
      body: [part(BOX, cloth, [0, 0.62, 0], [0.36 * w * k + 0.06, 0.4, 0.22 * w * k + 0.04]), part(BOX, trim, [0, 0.46, 0], [0.38 * w * k + 0.06, 0.07, 0.25 * w * k + 0.04]),
        ...(skirt ? [part(new THREE.CylinderGeometry(0.16 * w, 0.31 * w, 0.42, 9), skirt, [0, 0.25, 0])] : [])],
      head: [part(BALL, skin, [0, 0.13, 0], [0.14, 0.155, 0.145])],
      armL: [part(BOX, cloth, [0, -0.11, 0], [0.12 * k, 0.25, 0.13 * k]), part(BOX, skin, [0, -0.3, 0], [0.1 * k, 0.15, 0.1 * k])],
      armR: [part(BOX, cloth, [0, -0.11, 0], [0.12 * k, 0.25, 0.13 * k]), part(BOX, skin, [0, -0.3, 0], [0.1 * k, 0.15, 0.1 * k])],
      legL: skirt ? [] : [part(BOX, legs, [0, -0.2, 0], [0.13 * k, 0.4, 0.15 * k]), part(BOX, DARK, [0, -0.38, 0.03], [0.14 * k, 0.08, 0.22 * k])],
      legR: skirt ? [] : [part(BOX, legs, [0, -0.2, 0], [0.13 * k, 0.4, 0.15 * k]), part(BOX, DARK, [0, -0.38, 0.03], [0.14 * k, 0.08, 0.22 * k])],
      lit: {},
      at: { head: [0, 0.84, 0], armL: [0.18 * w * k + 0.09, 0.79, 0], armR: [-0.18 * w * k - 0.09, 0.79, 0], legL: [0.09 * w, 0.42, 0], legR: [-0.09 * w, 0.42, 0] },
    };
  };
  const beast = ({ hide, dark, long = 1, eye }) => ({
    body: [part(BALL, hide, [0, 0.36, 0.08], [0.17, 0.17, 0.26 * long]), part(BALL, hide, [0, 0.35, -0.2 * long], [0.14, 0.14, 0.2]), part(SPIKE, dark, [0, 0.52, 0.12], [0.04, 0.12, 0.09]), part(SPIKE, dark, [0, 0.5, -0.08], [0.04, 0.1, 0.09])],
    head: [part(BALL, hide, [0, 0.02, 0.06], [0.12, 0.11, 0.14]), part(BOX, dark, [0, -0.02, 0.2], [0.11, 0.08, 0.16]), part(SPIKE, dark, [0.07, 0.14, 0], [0.04, 0.13, 0.03]), part(SPIKE, dark, [-0.07, 0.14, 0], [0.04, 0.13, 0.03])],
    armL: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])], armR: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])],
    legL: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])], legR: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])],
    tail: [part(SPIKE, hide, [0, 0, -0.16], [0.05, 0.34, 0.05], [-Math.PI / 2, 0, 0])],
    lit: eye ? { head: [part(BALL, eye, [0.06, 0.06, 0.16], [0.025]), part(BALL, eye, [-0.06, 0.06, 0.16], [0.025])] } : {},
    at: { head: [0, 0.46, 0.3 * long], armL: [0.1, 0.28, 0.2 * long], armR: [-0.1, 0.28, 0.2 * long], legL: [0.1, 0.28, -0.26 * long], legR: [-0.1, 0.28, -0.26 * long], tail: [0, 0.4, -0.36 * long] },
  });
  const eyes = (color, z = 0.13, y = 0.15, x = 0.055, r = 0.026) => [part(BALL, color, [x, y, z], [r]), part(BALL, color, [-x, y, z], [r])];

  const big = (m, how) => { how(m); return m; };

  const built = new Map();
  // `key` names a model that is always the same, so that its shapes are made once.
  function makeRig(key, model) {
    if (!built.has(key)) {
      const m = model(), joints = {};
      for (const j of ['body', 'head', 'armL', 'armR', 'legL', 'legR', 'tail']) {
        if (!m[j]?.length && !m.lit[j]?.length) continue;
        joints[j] = { plain: m[j]?.length ? THREE.mergeGeometries(m[j]) : null, lit: m.lit[j]?.length ? THREE.mergeGeometries(m.lit[j]) : null, at: m.at[j] ?? [0, 0, 0] };
      }
      built.set(key, { joints, size: m.size ?? 1, lean: m.lean ?? 0, reach: m.reach ?? 0, floats: m.floats });
    }
    const { joints, ...rest } = built.get(key), rig = { ...rest, root: new THREE.Group(), hull: new THREE.Group(), skins: [], phase: Math.random() * 6 };
    for (const [name, j] of Object.entries(joints)) {
      const joint = rig[name] = new THREE.Group();
      joint.position.set(...j.at);
      if (j.plain) { const mesh = new THREE.Mesh(j.plain, MATTER.plain); mesh.castShadow = true; joint.add(mesh); rig.skins.push(mesh); }
      if (j.lit) joint.add(new THREE.Mesh(j.lit, MATTER.glow));
      rig.hull.add(joint);
    }
    rig.root.add(rig.hull);
    rig.hull.scale.setScalar(rig.size);
    return rig;
  }

  const mergedMesh = (plain, lit) => {
    const g = new THREE.Group();
    if (plain.length) { const m = new THREE.Mesh(THREE.mergeGeometries(plain), MATTER.plain); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (lit?.length) g.add(new THREE.Mesh(THREE.mergeGeometries(lit), MATTER.glow));
    return g;
  };
  // What stands at the back of each boss's hall, on a patch three wide.
  const pipe = (top, bottom) => new THREE.CylinderGeometry(top, bottom, 1, 12);

  return { GEM, HOOP, DOME, MATTER, BONE, BONE2, IRON, IRON2, WOOD, WOOD2, GOLD, DARK, human, beast, eyes, big, built, makeRig,
    mergedMesh, pipe };
});
