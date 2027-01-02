// Things: vases, a camera, and what is worth stealing. First made for Nightshift. How to use it: ../README.md.
// Needs: scene.js, kits/nightshift.js.
Assets.pack('things/museum-things', {
  'museum-vase': { title: 'Vase', tags: 'vase pot china', looks: { Blue: [0], Red: [1], Green: [2], Yellow: [3] } },
  'security-camera': { title: 'Security camera', tags: 'camera security' },
  'loot-shop': { title: 'Loot: golden eraser', tags: 'treasure gold museum prize' },
  'loot-spoons': { title: 'Loot: golden spoon', tags: 'treasure gold museum prize' },
  'loot-busts': { title: 'Loot: marble bust', tags: 'treasure gold museum prize' },
  'loot-clocks': { title: 'Loot: golden clock', tags: 'treasure gold museum prize' },
  'loot-maps': { title: 'Loot: compass', tags: 'treasure gold museum prize' },
  'loot-kitchen': { title: 'Loot: silver ladle', tags: 'treasure gold museum prize' },
  'loot-whale': { title: 'Loot: pearl', tags: 'treasure gold museum prize' },
  'loot-mirrors': { title: 'Loot: diamond', tags: 'treasure gold museum prize' },
  'loot-arms': { title: 'Loot: crown', tags: 'treasure gold museum prize' },
  'loot-vault': { title: 'Loot: star jewel', tags: 'treasure gold museum prize' },
}, () => {
  const { VASES, CREAM, GOLD, CORAL } = Assets.kit('nightshift');

  function vaseModel(n) {
    const g = new THREE.Group(), color = paint(VASES[n % VASES.length]), band = paint(CREAM);
    put(g, BALL, color, [0, 0.25, 0], [0.25, 0.27, 0.25]);
    put(g, ROD, band, [0, 0.27, 0], [0.252, 0.05, 0.252]);
    put(g, ROD, color, [0, 0.52, 0], [0.09, 0.16, 0.09]);
    put(g, ROD, band, [0, 0.61, 0], [0.14, 0.04, 0.14]);
    return g;
  }

  function cameraModel() {
    const g = new THREE.Group();
    put(g, BOX, paint(CREAM), [0, 0, 0], [0.42, 0.24, 0.26]);
    put(g, ROD, paint(0x20233a), [0.24, 0, 0], [0.1, 0.12, 0.1], [0, 0, Math.PI / 2]);
    g.lamp = put(g, BALL, new THREE.MeshBasicMaterial({ color: 0x59e0d0 }), [-0.1, 0.16, 0], [0.06]);
    return g;
  }

  // What is stolen, by floor. About half a tile wide, standing on 0.
  const gold = () => paint(GOLD, { glow: 0.3 }), glass = c => paint(c, { glow: 0.35, flat: true });
  const LOOT = {
    shop(g) { put(g, BOX, gold(), [0, 0.13, 0], [0.5, 0.16, 0.32]); put(g, BALL, paint(0x5f93a3), [0, 0.22, 0], [0.18, 0.02, 0.07]); },
    spoons(g) { put(g, SPIKE, gold(), [0, 0.3, 0], [0.24, 0.9, 0.24]); put(g, ROD, gold(), [0, 0.05, 0], [0.24, 0.07, 0.24]); },
    busts(g) { put(g, BALL, paint(0xffffff, { glow: 0.3 }), [0, 0.24, 0], [0.22]); put(g, BALL, paint(0x3d9a7c, { glow: 0.4 }), [0.12, 0.3, 0.06], [0.12]); put(g, BALL, paint(0x1b1a22), [0.19, 0.33, 0.09], [0.06]); },
    clocks(g) { put(g, ROD, gold(), [0, 0.26, 0], [0.24, 0.09, 0.24], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0xffffff, { glow: 0.3 }), [0, 0.26, 0], [0.19, 0.1, 0.19], [Math.PI / 2, 0, 0]); put(g, BALL, gold(), [0, 0.54, 0], [0.06]); },
    maps(g) { put(g, ROD, gold(), [0, 0.1, 0], [0.27, 0.1, 0.27]); put(g, ROD, paint(CREAM), [0, 0.15, 0], [0.22, 0.02, 0.22]); put(g, BOX, paint(CORAL, { glow: 0.4 }), [0, 0.19, 0], [0.36, 0.04, 0.06], [0, 0.6, 0]); },
    kitchen(g) { const silver = paint(0xdfe6ee, { glow: 0.25 }); put(g, BALL, silver, [0, 0.12, 0.12], [0.18, 0.12, 0.18]); put(g, ROD, silver, [0, 0.3, -0.08], [0.035, 0.6, 0.035], [-0.6, 0, 0]); },
    whale(g) { put(g, BALL, paint(0xfff3f0, { glow: 0.5 }), [0, 0.24, 0], [0.15]); put(g, BALL, paint(0x8f7fb0), [0, 0.08, 0], [0.28, 0.08, 0.22]); },
    mirrors(g) { put(g, ROD, gold(), [0, 0.1, 0], [0.2, 0.05, 0.2]); put(g, SPIKE, glass(0xbfeaff), [0, 0.25, 0], [0.18, 0.26, 0.18], [Math.PI, 0, 0]); },
    arms(g) { put(g, ROD, gold(), [0, 0.12, 0], [0.24, 0.14, 0.24]); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, SPIKE, gold(), [Math.cos(a) * 0.19, 0.27, Math.sin(a) * 0.19], [0.06, 0.2, 0.06]); } },
    vault(g) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, SPIKE, glass(0xffe58a), [Math.cos(a) * 0.17, 0.3 + Math.sin(a) * 0.17, 0], [0.09, 0.26, 0.07], [0, 0, a - Math.PI / 2]); } put(g, BALL, glass(0xffffff), [0, 0.3, 0], [0.12]); },
  };
  function lootModel(id) { const g = new THREE.Group(); LOOT[id](g); return g; }

  return {
    'museum-vase': vaseModel,
    'security-camera': cameraModel,
    ...Assets.each('loot-', LOOT, lootModel),
  };
});
