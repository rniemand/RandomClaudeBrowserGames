// Things: lantern, mirror and prism of a lamplighter. First made for Lamplighter. How to use it: ../README.md.
// Needs: scene.js, kits/lamplighter.js.
Assets.pack('things/night-town', {
  'street-lantern': { title: 'Street lantern', tags: 'lamp light street' },
  'light-mirror': { title: 'Mirror on a stand', tags: 'mirror light', looks: { Loose: [], Bolted: [true] } },
  'light-prism': { title: 'Prism on a stand', tags: 'prism glass light' },
}, () => {
  const { BEAM_Y, HIP } = Assets.kit('lamplighter');

  const HEAD = new THREE.CylinderGeometry(1, 0.68, 1, 4).rotateY(Math.PI / 4);
  const WEDGE = new THREE.CylinderGeometry(1, 1, 1, 3);

  function buildLantern() {
    const g = new THREE.Group();
    const iron = paint(0x2b2840), gilt = paint(0xd6a445, { glow: 0.12 });
    put(g, ROD, paint(0x6e6788), [0, 0.03, 0], [0.3, 0.06, 0.3]);
    put(g, ROD, iron, [0, 0.18, 0], [0.045, 0.28, 0.045]);
    put(g, ROD, gilt, [0, 0.31, 0], [0.14, 0.04, 0.14]);
    const glass = put(g, HEAD, new THREE.MeshBasicMaterial({ color: 0x59658c }), [0, BEAM_Y, 0], [0.23, 0.34, 0.23]);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(g, BOX, iron, [x * 0.142, BEAM_Y, z * 0.142], [0.03, 0.36, 0.03], [z * 0.07 * 1.4, 0, -x * 0.07 * 1.4]);
    put(g, HIP, gilt, [0, 0.67, 0], [0.33, 0.13, 0.33]);
    put(g, BALL, gilt, [0, 0.81, 0], [0.035]);
    glass.castShadow = false;
    const [cold, warm] = [new THREE.Color(0x59658c), new THREE.Color(0xfff0bf)];
    g.userData.glow = n => glass.material.color.lerpColors(cold, warm, n);
    return g;
  }

  function buildMirror(bolted = false) {
    const g = new THREE.Group();
    const frame = paint(bolted ? 0x4c8f80 : 0xd6a445, { glow: 0.12 });
    if (bolted) {
      put(g, BOX, paint(0x6e6788), [0, 0.08, 0], [0.72, 0.16, 0.5]);
      for (const x of [-0.29, 0.29]) for (const z of [-0.18, 0.18]) put(g, ROD, paint(0x2b2840), [x, 0.18, z], [0.045, 0.05, 0.045]);
    } else put(g, ROD, paint(0x3a3557), [0, 0.03, 0], [0.24, 0.06, 0.24]);
    put(g, ROD, frame, [0, 0.14, 0], [0.04, 0.2, 0.04]);
    const [y, w, h] = [BEAM_Y + 0.02, 0.86, 0.54];
    for (const s of [-1, 1]) {
      put(g, BOX, frame, [0, y + s * h / 2, 0], [w + 0.06, 0.06, 0.09]);
      put(g, BOX, frame, [s * w / 2, y, 0], [0.06, h, 0.09]);
    }
    const glass = put(g, BOX, paint(0xc4d8ec, { glow: 0.35 }), [0, y, 0], [w, h, 0.05]);
    g.userData.glow = on => { glass.material = on ? paint(0xffeebc, { glow: 0.75 }) : paint(0xc4d8ec, { glow: 0.35 }); };
    return g;
  }

  function buildPrism() {
    const g = new THREE.Group();
    put(g, ROD, paint(0x3a3557), [0, 0.03, 0], [0.24, 0.06, 0.24]);
    put(g, ROD, paint(0xd6a445, { glow: 0.12 }), [0, 0.13, 0], [0.09, 0.18, 0.09]);
    put(g, WEDGE, paint(0xd6a445, { glow: 0.12 }), [0, 0.23, 0], [0.34, 0.05, 0.34]);
    const glass = put(g, WEDGE, paint(0xbfe9f5, { glow: 0.4, flat: true, clear: 0.8, both: true }), [0, BEAM_Y + 0.02, 0], [0.3, 0.52, 0.3]);
    g.userData.glow = on => { glass.material = paint(on ? 0xfff1cc : 0xbfe9f5, { glow: on ? 0.8 : 0.4, flat: true, clear: 0.8, both: true }); };
    return g;
  }

  return {
    'street-lantern': buildLantern,
    'light-mirror': buildMirror,
    'light-prism': buildPrism,
  };
});
