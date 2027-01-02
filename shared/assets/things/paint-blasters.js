// Things: blasters that shoot paint. They point to -z, held at the origin. `tip` is where the paint comes out. First made for Rest in Paint. How to use it: ../README.md.
// Needs: basics.js, random.js, scene.js, kits/rest-in-paint.js.
Assets.pack('things/paint-blasters', {
  'paint-blaster': { title: 'Paint blaster', tags: 'gun toy weapon', looks: { Dabber: ['dabber'], Rattler: ['rattler'], Spreader: ['spreader'], Longshot: ['longshot'], Lobber: ['lobber'], Rainbow: ['rainbow'] } },
  'paint-drop': { title: 'Present: heart, rainbow tin or purse', tags: 'pickup heart coins paint', looks: { Heart: ['heart'], Rainbow: ['rainbow'], Purse: ['purse'] } },
  'paint-sprinkler': { title: 'Sprinkler. `head` turns', tags: 'garden water machine' },
}, () => {
  const { Kit, solid, lit, iron } = Assets.kit('rest-in-paint');

  // ---- blasters, held in front. The barrel points to -z. `tip` is where the paint comes out. ----
  // Eight colours of paint, and the order of a rainbow.
  const RAINBOW = [0xff4fb4, 0xff9420, 0xffdc2e, 0x4ad84f, 0x1fc8e6, 0x4a7bff, 0xa95cf5, 0xfaf6ff];
  function buildBlaster(id) {
    const kit = new Kit(), black = solid(0x24272c, 0.55, 0.2), grip = solid(0x15171a, 0.85), alu = solid(0xb9c0c6, 0.32, 1), dark = solid(0x4a5058, 0.38, 0.9);
    const shell = c => solid(c, 0.32, 0.15), clear = keep('clear', () => new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }));
    const { fraction } = dice(id.length * 7), F = [Math.PI / 2, 0, 0];
    // A clear hopper full of paintballs.
    const hopper = (x, y, z, w, h, d, n = 40) => {
      kit.add(BALL, clear, [x, y, z], [w, h, d]);
      for (let i = 0; i < n; i++) { const a = fraction() * 6.28, b = Math.acos(fraction() * 2 - 1), r = 0.82 * Math.cbrt(fraction()); kit.add(new THREE.SphereGeometry(1, 10, 8), solid(RAINBOW[i % 8], 0.25), [x + Math.sin(b) * Math.cos(a) * w * r, Math.min(y + h * 0.35, y + Math.cos(b) * h * r), z + Math.sin(b) * Math.sin(a) * d * r], [0.011]); }
    };
    const handle = (z, y = -0.075) => kit.soft(grip, 0.036, 0.125, 0.05, 0.012, [0, y, z], [0.28, 0, 0]).add(new THREE.TorusGeometry(0.03, 0.005, 6, 16, Math.PI), black, [0, y + 0.045, z - 0.05], [1, 1.1, 1], [Math.PI, Math.PI / 2, 0]).box(alu, 0.007, 0.026, 0.008, [0, y + 0.036, z - 0.042], [-0.3, 0, 0]);
    const rings = (r, from, to, n, m = black) => { for (let i = 0; i < n; i++) kit.rod(m, r, 0.006, [0, 0.02, mix(from, to, i / (n - 1))], F, r, 20); };
    let tip = -0.4, left = [-0.01, -0.03, -0.2];
    if (id === 'dabber') {
      kit.soft(shell(0x2f7f8f), 0.046, 0.06, 0.24, 0.014, [0, 0.015, 0.01]).rod(alu, 0.014, 0.18, [0, 0.022, -0.18], F).rod(dark, 0.018, 0.05, [0, 0.022, -0.27], F).soft(black, 0.05, 0.02, 0.2, 0.006, [0, -0.02, 0.01]);
      handle(0.09); hopper(0, 0.085, 0.02, 0.038, 0.036, 0.062, 26); kit.rod(dark, 0.013, 0.04, [0, 0.05, 0.02]); rings(0.0165, -0.12, -0.2, 4);
      kit.box(alu, 0.006, 0.014, 0.006, [0, 0.05, -0.275]).box(alu, 0.024, 0.012, 0.006, [0, 0.052, 0.12]);
      tip = -0.3; left = null;
    }
    if (id === 'rattler') {
      kit.soft(shell(0xd8642a), 0.05, 0.066, 0.36, 0.014, [0, 0.015, 0]).soft(black, 0.054, 0.03, 0.22, 0.008, [0, -0.022, -0.09]).rod(dark, 0.015, 0.3, [0, 0.022, -0.32], F).rod(black, 0.022, 0.09, [0, 0.022, -0.45], F);
      rings(0.0195, -0.2, -0.38, 8, alu); handle(0.11); kit.rod(shell(0x3a4048), 0.032, 0.22, [0, -0.01, 0.29], F, 0.032, 24).add(BALL, shell(0x3a4048), [0, -0.01, 0.4], [0.032]);
      hopper(0, 0.115, 0.02, 0.055, 0.05, 0.085, 60); kit.rod(dark, 0.016, 0.05, [0, 0.06, 0.01]);
      tip = -0.5; left = [0, -0.05, -0.17];
    }
    if (id === 'spreader') {
      kit.soft(solid(0x7a4a2a, 0.5), 0.05, 0.075, 0.3, 0.02, [0, -0.02, 0.24], [0.12, 0, 0]).soft(dark, 0.058, 0.075, 0.26, 0.012, [0, 0.012, 0]);
      for (const x of [-0.021, 0.021]) kit.rod(dark, 0.021, 0.42, [x, 0.03, -0.32], F).rod(alu, 0.0225, 0.02, [x, 0.03, -0.53], F, 0.028);
      kit.soft(solid(0x7a4a2a, 0.5), 0.075, 0.05, 0.17, 0.018, [0, -0.012, -0.28]); for (let i = 0; i < 6; i++) kit.box(black, 0.077, 0.052, 0.005, [0, -0.012, -0.22 - i * 0.024]);
      handle(0.1, -0.07); hopper(0, 0.095, 0.02, 0.05, 0.036, 0.07, 40);
      tip = -0.55; left = [0, -0.05, -0.28];
    }
    if (id === 'longshot') {
      kit.soft(shell(0x3f6b3a), 0.048, 0.06, 0.42, 0.014, [0, 0.01, 0]).rod(dark, 0.014, 0.6, [0, 0.02, -0.48], F).rod(black, 0.021, 0.1, [0, 0.02, -0.8], F).soft(shell(0x3f6b3a), 0.044, 0.085, 0.2, 0.014, [0, -0.025, 0.28]).soft(black, 0.046, 0.1, 0.02, 0.008, [0, -0.025, 0.385]);
      handle(0.12); kit.rod(black, 0.019, 0.2, [0, 0.09, -0.02], F).rod(black, 0.027, 0.06, [0, 0.09, -0.15], F).rod(black, 0.024, 0.05, [0, 0.09, 0.1], F).rod(solid(0x3a6fd8, 0.05, 0.8), 0.023, 0.004, [0, 0.09, -0.181], F).box(alu, 0.014, 0.035, 0.02, [0, 0.058, -0.06]).box(alu, 0.014, 0.035, 0.02, [0, 0.058, 0.04]);
      kit.rod(clear, 0.024, 0.12, [0.045, 0.0, -0.04], F).rod(alu, 0.026, 0.012, [0.045, 0, 0.025], F).rod(alu, 0.026, 0.012, [0.045, 0, -0.105], F);
      for (let i = 0; i < 6; i++) kit.add(new THREE.SphereGeometry(1, 10, 8), solid(RAINBOW[i], 0.25), [0.045, 0, 0.01 - i * 0.02], [0.013]);
      tip = -0.86; left = [0, -0.04, -0.26];
    }
    if (id === 'lobber') {
      kit.soft(shell(0xc8a02a), 0.07, 0.07, 0.3, 0.018, [0, 0, 0.06]).rod(dark, 0.046, 0.36, [0, 0.03, -0.26], F, 0.046, 24).rod(alu, 0.052, 0.03, [0, 0.03, -0.44], F, 0.052, 24).rod(grip, 0.04, 0.004, [0, 0.03, -0.456], F, 0.04, 24);
      kit.rod(black, 0.082, 0.11, [0, 0.01, -0.03], F, 0.082, 24);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; kit.rod(solid(RAINBOW[i], 0.3), 0.022, 0.12, [Math.cos(a) * 0.055, 0.01 + Math.sin(a) * 0.055, -0.03], F); }
      handle(0.15); kit.soft(black, 0.045, 0.08, 0.16, 0.016, [0, -0.02, 0.28]); kit.box(alu, 0.03, 0.03, 0.008, [0, 0.095, -0.36]);
      tip = -0.47; left = [0, -0.05, -0.26];
    }
    if (id === 'rainbow') {
      kit.soft(shell(0xe9e6df), 0.09, 0.1, 0.3, 0.025, [0, 0, 0.06]).rod(dark, 0.05, 0.05, [0, 0.01, -0.12], F, 0.05, 24);
      for (let i = 0; i < 7; i++) kit.box(solid(RAINBOW[i], 0.3), 0.092, 0.012, 0.012, [0, 0.0, -0.05 + i * 0.03]);
      handle(0.17, -0.09); hopper(0, 0.115, 0.05, 0.065, 0.06, 0.1, 80);
      tip = -0.55; left = [0, -0.05, -0.02];
    }
    const model = new THREE.Group(), body = kit.build(false);
    model.add(body);
    if (id === 'rainbow') {
      const spin = new Kit();
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; spin.rod(alu, 0.0105, 0.4, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.33], F).rod(solid(RAINBOW[i], 0.3), 0.0135, 0.03, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.52], F); }
      spin.rod(black, 0.047, 0.014, [0, 0, -0.27], F, 0.047, 24).rod(black, 0.047, 0.014, [0, 0, -0.46], F, 0.047, 24);
      model.spin = spin.build(false);
      model.spin.position.y = 0.01;
      model.add(model.spin);
    }
    // Two gloves and the sleeves of a raincoat.
    const arms = new Kit(), glove = solid(0x8a5f38, 0.85), coat = solid(0xe0b02c, 0.55), cuff = solid(0xc4961f, 0.6);
    const hand = (x, y, z, s) => {
      arms.soft(glove, 0.05, 0.075, 0.062, 0.02, [x + s * 0.018, y, z], [0.2, 0, 0]);
      for (let i = 0; i < 4; i++) arms.add(new THREE.CapsuleGeometry(0.0115, 0.04, 4, 8), glove, [x - s * 0.012, y + 0.028 - i * 0.021, z - 0.03], [1], [0, 0.25 * s, Math.PI / 2]);
      arms.add(new THREE.CapsuleGeometry(0.0125, 0.035, 4, 8), glove, [x - s * 0.02, y + 0.038, z + 0.012], [1], [1.1, 0, 0.3 * s]);
    };
    const sleeve = (from, to) => {
      const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), long = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(0.036, 0.062, long, 16).rotateX(-Math.PI / 2), ring = new THREE.CylinderGeometry(0.041, 0.042, 0.035, 16).rotateX(-Math.PI / 2).translate(0, 0, -long / 2 + 0.02);
      const o = new THREE.Object3D();
      o.position.copy(a).add(b).multiplyScalar(0.5);
      o.lookAt(b);
      o.updateMatrix();
      arms.add(g.applyMatrix4(o.matrix), coat).add(ring.rotateY(0).applyMatrix4(o.matrix), cuff);
    };
    const back = { dabber: 0.09, rattler: 0.11, spreader: 0.1, longshot: 0.12, lobber: 0.15, rainbow: 0.17 }[id];
    hand(0, -0.08, back, 1);
    sleeve([0.03, -0.1, back + 0.05], [0.12, -0.24, back + 0.4]);
    if (left) { hand(left[0], left[1] - 0.005, left[2], -1); sleeve([left[0] - 0.03, left[1] - 0.03, left[2] + 0.04], [left[0] - 0.24, left[1] - 0.24, left[2] + 0.42]); }
    model.add(arms.build(false));
    model.tip = new THREE.Vector3(0, 0.022, tip);
    return model;
  }

  // ---- things lying about ----
  function dropModel(kind) {
    const kit = new Kit();
    if (kind === 'heart') {
      const s = new THREE.Shape();
      s.moveTo(0, -0.28); s.bezierCurveTo(-0.46, 0.05, -0.28, 0.36, 0, 0.16); s.bezierCurveTo(0.28, 0.36, 0.46, 0.05, 0, -0.28);
      kit.add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 }), lit(0xf0325a, 0.45), [0, 0, -0.04]);
    }
    if (kind === 'rainbow') {
      kit.rod(solid(0xc4cad0, 0.25, 1), 0.2, 0.46, [0, 0, 0], [], 0.2, 28);
      for (let i = 0; i < 6; i++) kit.rod(lit(RAINBOW[i], 0.5), 0.206, 0.055, [0, 0.14 - i * 0.055, 0], [], 0.206, 28);
      kit.rod(lit(0xffffff, 0.3), 0.18, 0.02, [0, 0.235, 0], [], 0.18, 28).add(new THREE.TorusGeometry(0.2, 0.01, 6, 20, Math.PI), iron(), [0, 0.2, 0]);
    }
    if (kind === 'purse') {
      const gold = solid(0xf0b83a, 0.25, 1, { emissive: 0x7a4a00, emissiveIntensity: 0.5 });
      for (const [x, z, n] of [[-0.14, 0, 5], [0.13, 0.05, 3], [0, -0.16, 7]]) for (let i = 0; i < n; i++) kit.rod(gold, 0.12, 0.04, [x + Math.sin(i * 3) * 0.012, i * 0.045 - 0.2, z], [], 0.12, 24);
    }
    return kit.build();
  }
  function sprinklerModel() {
    const base = new Kit(), top = new Kit(), brass = solid(0xc89a3a, 0.3, 1), red = solid(0xc23a2a, 0.35);
    for (let i = 0; i < 3; i++) base.rod(iron(), 0.02, 0.5, [Math.cos(i * 2.09) * 0.13, -0.3, Math.sin(i * 2.09) * 0.13], [Math.sin(i * 2.09) * -0.5, 0, Math.cos(i * 2.09) * 0.5]);
    base.rod(red, 0.09, 0.16, [0, -0.06, 0]);
    top.rod(brass, 0.05, 0.1, [0, 0.06, 0]).rod(brass, 0.025, 0.3, [0, 0.1, 0.14], [Math.PI / 2, 0, 0]).rod(iron(), 0.036, 0.04, [0, 0.1, 0.3], [Math.PI / 2, 0, 0]).add(BALL, solid(0x3f8fd8, 0.2), [0, 0.2, -0.02], [0.09]);
    const model = base.build();
    model.head = top.build();
    model.add(model.head);
    return model;
  }

  return {
    'paint-blaster': buildBlaster,
    'paint-drop': dropModel,
    'paint-sprinkler': sprinklerModel,
  };
});
