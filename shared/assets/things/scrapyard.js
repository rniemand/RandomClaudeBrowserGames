// Things: cans, drums, tubs and the last machine of a scrapyard. First made for Can Do. How to use it: ../README.md.
// Needs: scene.js, kits/can-do.js, things/can-presses.js.
Assets.pack('things/scrapyard', {
  'soda-can': { title: 'Drink can', tags: 'can tin food', looks: { 'Label 1': [0], 'Label 2': [1], 'Label 3': [2], 'Label 4': [3], 'Label 5': [4], 'Label 6': [5], 'Label 7': [6], 'Label 8': [7] } },
  'scrap-tub': { title: 'Tub', tags: 'barrel bin', looks: { Blue: [0x27476b, 0.4, 0.62], Red: [0xa8322a, 0.4, 0.55] } },
  'billion-machine': { title: 'The machine that counts a billion cans', tags: 'machine counter' },
  'can-shop-speed': { title: 'Shop picture: speed', tags: 'shop icon upgrade' },
  'can-shop-shoes': { title: 'Shop picture: shoes', tags: 'shop icon upgrade' },
  'can-shop-shine': { title: 'Shop picture: shine', tags: 'shop icon upgrade' },
  'can-shop-lucky': { title: 'Shop picture: lucky', tags: 'shop icon upgrade' },
  'can-shop-chute': { title: 'Shop picture: chute', tags: 'shop icon upgrade' },
  'can-shop-motor': { title: 'Shop picture: motor', tags: 'shop icon upgrade' },
  'can-shop-belt': { title: 'Shop picture: belt', tags: 'shop icon upgrade' },
}, () => {
  const { CAN, group, CanField, drumShape, worn, plain, fix, DARK, steel, lamp, sign, INKS, bake, strut, hose, rubber, slab, RING,
    RED, GOLD, YELLOW } = Assets.kit('can-do');
  const pressModel = Assets.maker('can-press');

  function oneCan(k, material) {
    if (material) {
      const m = new THREE.Mesh(CAN, material);
      m.castShadow = true;
      return m;
    }
    const g = group(), field = new CanField(g, 1);
    g.remove(field.flat);
    field.begin();
    field.add(0, 0, 0, 1, k);
    field.end();
    return g;
  }

  function tubModel(color, r, h) {
    const g = group();
    put(g, drumShape, worn(color), [0, 0, 0], [r, h, r]);
    return g;
  }

  // ---- what the mountain hides ----
  function machineModel() {
    const g = group(), red = plain(0x8d1f1b, { roughness: 0.38 }), dark = plain(0x17191b, { roughness: 0.5 });
    const box = (m, at, size) => fix(g, BOX, m, at, size);
    box(red, [0, 23, 0], [28, 46, 18]);
    box(plain(DARK, { roughness: 0.6 }), [0, 1, 0], [29, 2, 19]);
    box(dark, [-4, 27, 9], [18, 25, 0.5]);
    for (const [x, y, w, h] of [[-4, 39.6, 19, 0.7], [-4, 14.4, 19, 0.7], [-13.3, 27, 0.7, 25.6], [5.3, 27, 0.7, 25.6]]) box(steel(), [x, y, 9.5], [w, h, 1]);
    for (let y = 0; y < 4; y++) {
      box(steel(0x85898c), [-4, 17 + y * 6, 9.9], [17.6, 0.35, 1.4]);
      box(lamp(0xfff2d8, 1.1), [-4, 22.4 + y * 5.75, 9.4], [17, 0.2, 0.3]);
      for (let x = 0; x < 5; x++) g.add(pose(oneCan(x + y * 3), [-10.6 + x * 3.3, 19.4 + y * 6, 10.1], [4.3], [0, 4.7, 0]));
    }
    const name = sign(['ENDLESS FIZZ'], 24, 5.4, '#d8d2bf', '#8d1f1b');
    name.position.set(0, 42.8, 9.1);
    g.add(name);
    box(plain(DARK, { roughness: 0.6 }), [9.8, 27, 9.1], [6, 24, 0.5]);
    for (let i = 0; i < 4; i++) box(plain(INKS[i]), [9.8, 35 - i * 4, 9.5], [4, 2.4, 0.6]);
    box(steel(), [9.8, 14.6, 9.3], [3, 0.4, 0.5]);
    box(dark, [0, 8, 8.8], [20, 7, 0.8]);
    box(steel(), [0, 4.2, 10], [22, 0.6, 3]);
    bake(g);
    const stuck = put(g, BALL, lamp(0xff2a1c, 1.6), [9.8, 18.4, 9.4], [1.6, 1.6, 0.8]);
    return { group: g, stuck };
  }

  // ---- pictures for the shop ----
  const SHOP_PICTURES = {
    speed() {
      // An oil can with a long spout.
      const g = group(), tin = worn(0x8d2a22);
      put(g, lathe([[0, 0], [0.29, 0], [0.31, 0.02], [0.31, 0.05], [0.295, 0.07], [0.295, 0.3], [0.31, 0.32], [0.3, 0.35], [0.2, 0.44], [0.1, 0.5], [0.075, 0.52], [0.075, 0.58], [0, 0.58]], 36), tin);
      strut(g, steel(), [0, 0.56, 0], [0.12, 0.72, 0], 0.03);
      put(g, lathe([[0.03, 0], [0.012, 0.62], [0.009, 0.62], [0, 0.6]], 16), steel(), [0.12, 0.72, 0], [1], [0, 0, -0.75]);
      hose(g, tin, [[-0.29, 0.28, 0], [-0.45, 0.34, 0], [-0.44, 0.52, 0], [-0.24, 0.53, 0], [-0.07, 0.53, 0]], 0.02);
      put(g, BALL, plain(0x2a1c0a, { roughness: 0.06 }), [0.555, 1.06, 0], [0.024, 0.034, 0.024]);
      return g;
    },
    shoes() {
      // Work boots, laced up.
      const g = group(), hide = plain(0x6b4a2f, { roughness: 0.72 }), sole = rubber();
      const round = (points, n) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getSpacedPoints(n).slice(0, n).map(p => [p.x, p.y]);
      const outline = round([[-0.25, 0.07], [-0.27, 0.22], [-0.23, 0.4], [-0.24, 0.6], [-0.1, 0.62], [0.02, 0.6], [0.03, 0.42], [0.09, 0.31], [0.22, 0.25], [0.33, 0.19], [0.35, 0.1], [0.28, 0.06], [0, 0.06]], 60);
      for (const x of [-0.17, 0.17]) {
        put(g, slab(outline, 0.24, 0.07), hide, [x, 0, 0], [1], [0, -Math.PI / 2, 0]);
        put(g, slab(round([[-0.3, 0.02], [-0.3, 0.07], [0, 0.075], [0.37, 0.075], [0.4, 0.05], [0.36, 0.01], [0.05, 0.0], [-0.02, 0.03], [-0.1, 0]], 40), 0.25, 0.02), sole, [x, 0, 0], [1], [0, -Math.PI / 2, 0]);
        put(g, RING, plain(0x4d3421, { roughness: 0.8 }), [x, 0.655, -0.11], [0.095, 0.115, 0.16], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 6; i++) { const k = i / 5, y = 0.37 + k * 0.26, z = 0.145 - k * 0.055; strut(g, plain(0xc2a878), [x - 0.05, y, z], [x + 0.05, y + (i % 2 ? 0.018 : -0.018), z], 0.008); }
      }
      return g;
    },
    shine() {
      const g = group();
      g.add(pose(oneCan(1), [0, 0.5, 0], [1], [0.15, 0, -0.2]));
      return g;
    },
    lucky() {
      const g = group();
      put(g, new THREE.TorusGeometry(0.35, 0.12, 10, 20, Math.PI), plain(RED), [0, 0.45, 0]);
      for (const x of [-0.35, 0.35]) fix(g, ROD, plain(RED), [x, 0.35, 0], [0.12, 0.22, 0.12]), fix(g, ROD, steel(), [x, 0.17, 0], [0.125, 0.16, 0.125]);
      g.add(pose(oneCan(0, GOLD), [0, 0.2, 0], [0.4], [0, 0, 0.5]));
      return g;
    },
    chute() {
      const g = group();
      fix(g, BOX, steel(), [0, 0.5, 0], [0.5, 0.05, 1.4], [0.6, 0, 0]);
      for (const x of [-0.27, 0.27]) fix(g, BOX, worn(YELLOW), [x, 0.56, 0], [0.05, 0.16, 1.4], [0.6, 0, 0]);
      for (const z of [-0.4, 0.2]) g.add(pose(oneCan(z > 0 ? 0 : 2), [0, 0.6 - z * 0.66, z], [0.4, 0.07, 0.4], [0.6, 0, 0]));
      return g;
    },
    motor() {
      const g = pressModel(1).motor;
      g.position.set(0, 0.3, 0);
      return g;
    },
    belt() {
      const g = group();
      fix(g, BOX, worn(DARK), [0, 0.5, 0], [1.7, 0.08, 0.5]);
      for (const x of [-0.85, 0, 0.85]) fix(g, ROD, steel(), [x, 0.45, 0], [0.1, 0.56, 0.1], [Math.PI / 2, 0, 0]), fix(g, BOX, worn(YELLOW), [x * 0.8, 0.2, 0], [0.06, 0.4, 0.4]);
      [-0.5, 0, 0.5].forEach((x, i) => g.add(pose(oneCan(i), [x, 0.75, 0], [0.42])));
      return g;
    },
  };

  return {
    'soda-can': oneCan,
    'scrap-tub': tubModel,
    'billion-machine': machineModel,
    ...Assets.each('can-shop-', SHOP_PICTURES),
  };
});
