// Things: lost things from haystacks. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/last-straw.js, vehicles/farm-vehicles.js.
Assets.pack('things/hay-finds', {
  'hay-find-sock': { title: 'Sock', tags: 'find small thing' },
  'hay-find-penny': { title: 'Penny', tags: 'find small thing' },
  'hay-find-button': { title: 'Button', tags: 'find small thing' },
  'hay-find-remote': { title: 'Remote', tags: 'find small thing' },
  'hay-find-yarn': { title: 'Yarn', tags: 'find small thing' },
  'hay-find-biscuit': { title: 'Biscuit', tags: 'find small thing' },
  'hay-find-bell': { title: 'Bell', tags: 'find small thing' },
  'hay-find-disco': { title: 'Disco', tags: 'find small thing' },
  'hay-find-banana': { title: 'Banana', tags: 'find small thing' },
  'hay-find-bottle': { title: 'Bottle', tags: 'find small thing' },
  'hay-find-rubberduck': { title: 'Rubberduck', tags: 'find small thing' },
  'hay-find-map': { title: 'Map', tags: 'find small thing' },
  'hay-find-bauble': { title: 'Bauble', tags: 'find small thing' },
  'hay-find-cane': { title: 'Cane', tags: 'find small thing' },
  'hay-find-cone': { title: 'Cone', tags: 'find small thing' },
  'hay-find-balloon': { title: 'Balloon', tags: 'find small thing' },
  'hay-find-apple': { title: 'Apple', tags: 'find small thing' },
  'hay-find-umbrella': { title: 'Umbrella', tags: 'find small thing' },
  'hay-find-helmet': { title: 'Helmet', tags: 'find small thing' },
  'hay-find-moonrock': { title: 'Moonrock', tags: 'find small thing' },
  'hay-find-alien': { title: 'Alien', tags: 'find small thing' },
  'hay-find-bandage': { title: 'Bandage', tags: 'find small thing' },
  'hay-find-scarab': { title: 'Scarab', tags: 'find small thing' },
  'hay-find-pyramid': { title: 'Pyramid', tags: 'find small thing' },
  'golden-egg': { title: 'Golden egg', tags: 'egg gold treasure' },
  'last-straw': { title: 'The last straw', tags: 'straw gold' },
  'hay-shop-grease': { title: 'Shop picture: grease', tags: 'shop icon upgrade' },
  'hay-shop-wide': { title: 'Shop picture: wide', tags: 'shop icon upgrade' },
  'hay-shop-boots': { title: 'Shop picture: boots', tags: 'shop icon upgrade' },
  'hay-shop-pepper': { title: 'Shop picture: pepper', tags: 'shop icon upgrade' },
  'hay-shop-nose': { title: 'Shop picture: nose', tags: 'shop icon upgrade' },
  'hay-shop-baler': { title: 'Shop picture: baler', tags: 'shop icon upgrade' },
  'hay-shop-egg': { title: 'Shop picture: egg', tags: 'shop icon upgrade' },
  'hay-shop-straw': { title: 'Shop picture: straw', tags: 'shop icon upgrade' },
}, () => {
  const { rod, fur, PILL, PI, TUBE, ROUND, metal, RING, plain, SOFT, spun, glassy, timber, eyes, BLACK, lamp, group, bake, hand } = Assets.kit('last-straw');
  const balerModel = Assets.maker('hay-baler');

  // ---- things to find, about half a metre ----
  const FINDS = {
    sock: g => { rod(g, fur(0x4f8fd0), [0, 0.2, 0], [0, 0.5, 0], 0.09); put(g, PILL, fur(0x4f8fd0), [0, 0.12, 0.1], [0.18, 0.16, 0.18], [PI / 2 - 0.2, 0, 0]); for (const y of [0.3, 0.42]) put(g, TUBE, fur(0xf7e7c4), [0, y, 0], [0.094, 0.05, 0.094]); put(g, ROUND, fur(0xe0574a), [0, 0.1, 0.22], [0.093]); },
    penny: g => { put(g, TUBE, metal(0xd08a4a), [0, 0.25, 0], [0.24, 0.05, 0.24], [PI / 2, 0, 0]); put(g, RING, metal(0xe5a566), [0, 0.25, 0.02], [0.21, 0.21, 0.1]); put(g, SPIKE, metal(0xe5a566), [0, 0.25, 0.03], [0.1, 0.18, 0.02]); },
    button: g => { put(g, TUBE, plain(0x2c5fa8, 0.25), [0, 0.25, 0], [0.24, 0.06, 0.24], [PI / 2, 0, 0]); put(g, RING, plain(0x3c77c8, 0.25), [0, 0.25, 0.02], [0.21, 0.21, 0.25]); for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) put(g, TUBE, plain(0x14233c), [x * 0.06, 0.25 + y * 0.06, 0.01], [0.03, 0.06, 0.03], [PI / 2, 0, 0]); },
    remote: g => { put(g, SOFT, plain(0x2b2d33), [0, 0.28, 0], [0.2, 0.55, 0.08]); for (let i = 0; i < 12; i++) put(g, ROUND, plain(i ? [0xe8e3d8, 0x58a65c, 0xe3b33a][i % 3] : 0xdd3b30), [(i % 3 - 1) * 0.055, 0.46 - Math.floor(i / 3) * 0.09, 0.04], [0.02, 0.02, 0.014]); },
    yarn: g => { put(g, ROUND, fur(0xd9577b), [0, 0.24, 0], [0.22]); for (let i = 0; i < 9; i++) put(g, RING, fur(i % 2 ? 0xe87795 : 0xc24468), [0, 0.24, 0], [0.222, 0.222, 0.12], [i * 0.7, i * 1.1, 0]); },
    biscuit: g => { const shape = new THREE.Shape(); shape.absarc(0, 0, 0.25, 0.35, PI + 0.1); for (let i = 1; i < 7; i++) shape.lineTo(-0.25 + i * 0.07, i % 2 ? 0.05 : -0.03); put(g, new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelSize: 0.01, bevelThickness: 0.01 }), fur(0xd7a05a), [0, 0.1, 0]); for (const [x, y] of [[-0.1, 0.08], [0.06, 0.15], [-0.02, 0.19], [0.13, 0.08]]) put(g, ROUND, plain(0x4a2c1c), [x, 0.1 + y, 0.08], [0.03]); },
    bell: g => { put(g, new THREE.CylinderGeometry(0.13, 0.22, 0.34, 4), metal(0xd6a23c), [0, 0.25, 0], [1, 1, 0.75], [0, PI / 4, 0]); put(g, RING, metal(0xa97c28), [0, 0.46, 0], [0.07, 0.07, 0.1]); put(g, ROUND, plain(0x4a3a24), [0, 0.07, 0], [0.05]); },
    disco: g => { const m = keep('disco', () => standard({ color: 0xe6ecf5, metalness: 1, roughness: 0.12, flatShading: true })); put(g, new THREE.SphereGeometry(0.25, 14, 10), m, [0, 0.26, 0]); rod(g, plain(0x333333), [0, 0.5, 0], [0, 0.62, 0], 0.015); },
    banana: g => { const c = new THREE.CatmullRomCurve3([[-0.2, 0.42], [-0.14, 0.2], [0.05, 0.1], [0.26, 0.17]].map(([x, y]) => new THREE.Vector3(x, y, 0))); put(g, new THREE.TubeGeometry(c, 16, 0.07, 6), plain(0xf5cf3a), []); rod(g, plain(0x6b4d22), [-0.2, 0.41, 0], [-0.21, 0.52, 0], 0.03); put(g, ROUND, plain(0x6b4d22), [0.26, 0.17, 0], [0.065]); },
    bottle: g => { g.add(spun([[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.3], [0.045, 0.42], [0.045, 0.53], [0, 0.53]], glassy(0x6fb98f, 0.5))); rod(g, plain(0xf6ecd2), [0.02, 0.05, 0], [-0.03, 0.34, 0], 0.05); rod(g, timber(0xc49a68), [0, 0.5, 0], [0, 0.6, 0], 0.045); },
    rubberduck: g => { put(g, ROUND, plain(0xffd23e, 0.3), [0, 0.18, 0], [0.19, 0.16, 0.24]); put(g, ROUND, plain(0xffd23e, 0.3), [0, 0.42, 0.1], [0.13]); put(g, ROUND, plain(0xf0812c, 0.3), [0, 0.4, 0.24], [0.06, 0.025, 0.07]); put(g, SPIKE, plain(0xffd23e, 0.3), [0, 0.27, -0.24], [0.08, 0.16, 0.06], [-0.9, 0, 0]); eyes(g, 0.06, 0.46, 0.2, 0.018); },
    map: g => { put(g, BOX, plain(0xecd9a8), [0, 0.28, 0], [0.5, 0.36, 0.012]); for (const s of [-1, 1]) put(g, TUBE, plain(0xdcc389), [s * 0.25, 0.28, 0], [0.03, 0.4, 0.03]); for (const a of [-1, 1]) put(g, BOX, plain(0xc43328), [0.1, 0.3, 0.01], [0.12, 0.025, 0.01], [0, 0, a * 0.8]); for (let i = 0; i < 5; i++) put(g, BOX, plain(0x7a5a30), [-0.18 + i * 0.05, 0.18 + Math.sin(i) * 0.03, 0.01], [0.03, 0.012, 0.01], [0, 0, 0.5]); },
    bauble: g => { put(g, ROUND, metal(0xd83a3a, 0.12), [0, 0.23, 0], [0.22]); put(g, TUBE, metal(0xe7bd4b), [0, 0.46, 0], [0.06, 0.07, 0.06]); put(g, RING, metal(0xe7bd4b), [0, 0.53, 0], [0.035, 0.035, 0.05]); put(g, RING, metal(0xf3e3b0), [0, 0.23, 0], [0.215, 0.215, 0.12], [PI / 2, 0, 0]); },
    cane: g => { for (let i = 0; i < 9; i++) rod(g, plain(i % 2 ? 0xdb2f35 : 0xffffff, 0.25), [0, i * 0.045, 0], [0, (i + 1) * 0.045, 0], 0.035); for (let i = 0; i < 8; i++) put(g, TUBE, plain(i % 2 ? 0xffffff : 0xdb2f35, 0.25), [0.1 - Math.cos(i * 0.42 + 0.15) * 0.1, 0.42 + Math.sin(i * 0.42 + 0.15) * 0.1, 0], [0.035, 0.05, 0.035], [0, 0, -i * 0.42]); },
    cone: g => { for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const a = (i + j / 2) / 8 * 2 * PI, r = 0.15 * Math.sin((j + 1.6) / 8.5 * PI); put(g, ROUND, timber(j % 2 ? 0x8a5c34 : 0xa5713f), [Math.cos(a) * r, 0.06 + j * 0.06, Math.sin(a) * r], [0.055, 0.03, 0.055], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } },
    balloon: g => { put(g, ROUND, plain(0xe23b4e, 0.15), [0, 0.5, 0], [0.19, 0.23, 0.19]); put(g, SPIKE, plain(0xe23b4e, 0.15), [0, 0.26, 0], [0.04, 0.06, 0.04]); rod(g, plain(0xf2ead8), [0, 0, 0], [0, 0.25, 0], 0.007); },
    apple: g => { for (const a of [0, 1, 2, 3, 4]) put(g, ROUND, plain(0xcf2f2b, 0.25), [Math.cos(a * 1.257) * 0.07, 0.2, Math.sin(a * 1.257) * 0.07], [0.15, 0.18, 0.15]); rod(g, timber(0x6b4a2e), [0, 0.32, 0], [0.03, 0.47, 0], 0.014); put(g, ROUND, plain(0x5a9a3c), [0.1, 0.43, 0], [0.08, 0.012, 0.04], [0, 0, 0.4]); },
    umbrella: g => { for (let i = 0; i < 8; i++) { const s = new THREE.SphereGeometry(0.34, 6, 8, i * PI / 4, PI / 4, 0, PI / 2.3); put(g, s, keep(`brolly${i % 2}`, () => standard({ color: i % 2 ? 0xf4ead5 : 0x2f79b8, side: THREE.DoubleSide, roughness: 0.6 })), [0, 0.25, 0]); } rod(g, timber(0x8a5c34), [0, 0, 0], [0, 0.64, 0], 0.014); put(g, RING, timber(0x8a5c34), [0.04, 0.0, 0], [0.04, 0.04, 0.08]); },
    helmet: g => { put(g, ROUND, plain(0xf4f4f2, 0.25), [0, 0.28, 0], [0.24]); put(g, ROUND, metal(0xe2a93b, 0.08), [0, 0.3, 0.09], [0.18, 0.15, 0.17]); put(g, TUBE, metal(), [0, 0.06, 0], [0.19, 0.06, 0.19]); rod(g, plain(0xd83a3a), [0.24, 0.28, 0], [0.27, 0.56, 0], 0.012); put(g, ROUND, plain(0xd83a3a), [0.27, 0.57, 0], [0.03]); },
    moonrock: g => { put(g, new THREE.DodecahedronGeometry(0.24, 1), fur(0xb9b8b0), [0, 0.23, 0], [1.1, 0.9, 1]); for (const [x, y, z, r] of [[0.1, 0.34, 0.16, 0.06], [-0.13, 0.27, 0.17, 0.045], [0.02, 0.15, 0.22, 0.05]]) put(g, ROUND, fur(0x85847e), [x, y, z], [r, r, r * 0.5]); },
    alien: g => { put(g, PILL, fur(0x7cc255), [0, 0.16, 0], [0.18, 0.15, 0.16]); put(g, ROUND, fur(0x7cc255), [0, 0.42, 0], [0.2, 0.16, 0.16]); for (const s of [-1, 1]) { put(g, ROUND, plain(BLACK, 0.05), [s * 0.08, 0.42, 0.13], [0.055, 0.075, 0.04], [0, 0, s * 0.5]); rod(g, fur(0x7cc255), [s * 0.07, 0.55, 0], [s * 0.12, 0.68, 0], 0.01); put(g, ROUND, lamp(0xf5e04a), [s * 0.12, 0.69, 0], [0.03]); put(g, PILL, fur(0x7cc255), [s * 0.14, 0.2, 0.02], [0.06, 0.1, 0.06], [0, 0, s * 0.7]); } },
    bandage: g => { for (let i = 0; i < 6; i++) put(g, RING, plain(0xf0e5cc), [0, 0.07 + i * 0.045, 0], [0.16 - (i % 2) * 0.01, 0.16, 0.25], [PI / 2, 0, 0]); put(g, TUBE, plain(0xe2d3b2), [0, 0.18, 0], [0.13, 0.27, 0.13]); put(g, BOX, plain(0xf0e5cc), [0.17, 0.03, 0.2], [0.09, 0.012, 0.4], [0, 0.4, 0]); },
    scarab: g => { const gold = metal(0xf0c24b, 0.2), blue = metal(0x2f86b8, 0.25); put(g, ROUND, blue, [0, 0.14, -0.03], [0.18, 0.12, 0.23]); put(g, ROUND, gold, [0, 0.14, 0.2], [0.12, 0.09, 0.09]); put(g, BOX, gold, [0, 0.25, -0.05], [0.015, 0.03, 0.36]); for (const s of [-1, 1]) for (const z of [-0.15, 0, 0.15]) rod(g, gold, [s * 0.14, 0.12, z], [s * 0.3, 0.01, z * 1.5], 0.016); },
    pyramid: g => { for (let i = 0; i < 6; i++) put(g, BOX, timber(0xf0cf8a), [0, 0.04 + i * 0.075, 0], [0.52 - i * 0.085, 0.07, 0.52 - i * 0.085]); },
  };
  const egg = () => { const g = group(); put(g, ROUND, metal(0xffc83a, 0.16), [0, 0.2, 0], [0.16, 0.21, 0.16]); return g; };
  const findModel = id => { const g = group(); FINDS[id](g); return bake(g); };

  // ---- pictures for the shop that are not things in the game ----
  const PICTURES = {
    grease: () => { const g = group(); g.add(spun([[0, 0], [0.2, 0], [0.2, 0.28], [0.05, 0.4], [0.05, 0.46], [0, 0.46]], plain(0x3c8f55, 0.3))); rod(g, metal(0xe7bd4b), [0, 0.44, 0], [0.22, 0.62, 0], 0.03, 0.01); return g; },
    wide: () => { const g = group(); hand(g, [0, 0.3, 0], 1, [1, 0.4, 0]); return g; },
    boots: () => { const g = group(); for (const x of [-0.16, 0.16]) { rod(g, plain(0xe2b72e, 0.25), [x, 0.16, 0], [x, 0.5, 0], 0.1); put(g, PILL, plain(0xe2b72e, 0.25), [x, 0.15, 0.1], [0.2, 0.18, 0.18], [PI / 2, 0, 0]); for (const y of [0, 0.04, 0.08]) put(g, RING, metal(), [x, y - 0.06, 0.05], [0.09, 0.09, 0.08], [PI / 2, 0, 0]); } return g; },
    pepper: () => { const g = group(); g.add(spun([[0, 0], [0.16, 0], [0.16, 0.06], [0.09, 0.2], [0.13, 0.34], [0.08, 0.42], [0, 0.42]], timber(0x9c5a2e))); put(g, ROUND, metal(), [0, 0.47, 0], [0.07]); return g; },
    nose: () => { const g = group(); put(g, TUBE, fur(0xd94a5b), [0, 0.2, 0], [0.19, 0.24, 0.19], [PI / 2, 0, 0]); put(g, TUBE, fur(0xf7e7c4), [0, 0.2, 0.05], [0.195, 0.05, 0.195], [PI / 2, 0, 0]); put(g, TUBE, plain(0xe58d88), [0, 0.2, 0.09], [0.16, 0.12, 0.13], [PI / 2, 0, 0]); for (const a of [-1, 1]) put(g, ROUND, plain(0x8f4a4a), [a * 0.06, 0.2, 0.155], [0.03, 0.045, 0.012]); return g; },
    baler: () => balerModel(),
    egg,
    straw: () => lastStraw(),
  };
  const lastStraw = () => { const g = group(); rod(g, lamp(0xffc93a, 0.35), [0, 0, 0], [0.05, 0.5, 0], 0.022); rod(g, lamp(0xffc93a, 0.35), [0.05, 0.5, 0], [0.2, 0.9, 0.04], 0.022, 0.014); return g; };

  return {
    ...Assets.each('hay-find-', FINDS, findModel),
    'golden-egg': egg,
    'last-straw': lastStraw,
    ...Assets.each('hay-shop-', PICTURES),
  };
});
