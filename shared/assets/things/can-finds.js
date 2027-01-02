// Things: things that sound like cans but are not. First made for Can Do. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/can-do.js.
Assets.pack('things/can-finds', {
  'can-find-candle': { title: 'Candle', tags: 'find funny' },
  'can-find-candy': { title: 'Candy', tags: 'find funny food' },
  'can-find-canary': { title: 'Canary', tags: 'find funny bird animal' },
  'can-find-cannon': { title: 'Cannon', tags: 'find funny' },
  'can-find-cantaloupe': { title: 'Cantaloupe', tags: 'find funny fruit food' },
  'can-find-toucan': { title: 'Toucan', tags: 'find funny bird animal' },
  'can-find-canoe': { title: 'Canoe', tags: 'find funny boat' },
  'can-find-pelican': { title: 'Pelican', tags: 'find funny bird animal' },
  'can-find-candelabra': { title: 'Candelabra', tags: 'find funny' },
  'can-find-cancan': { title: 'Cancan', tags: 'find funny dancer' },
}, () => {
  const { group, plain, fix, timber, hose, strut, steel, RING, lamp, worn, GOLD, stone, bake } = Assets.kit('can-do');

  // ---- things that sound like cans but are not ----
  // Each is about half a metre high, and looks like something found in a junk shop.
  // A stuffed bird on a wooden foot. `lean` is how far forward it bends.
  function stuffed(g, { coat, belly, beak, legs, long = [0.022, 0.09], lean = 0.6, neck = 0, tail = 0.26, size = 1 }) {
    const b = group(g, 0, 0.05, 0), feathers = plain(coat, { roughness: 0.75 }), under = plain(belly, { roughness: 0.85 }), dark = plain(0x15171b, { roughness: 0.7 });
    fix(g, ROD, timber(0x6b4a33), [0, 0.02, 0], [0.15, 0.04, 0.13]);
    b.scale.setScalar(size);
    const body = group(b, 0, 0.2, -0.02);
    body.rotation.x = lean;
    put(body, lathe([[0, -0.17], [0.045, -0.13], [0.084, -0.06], [0.1, 0.01], [0.09, 0.08], [0.062, 0.14], [0, 0.18]], 24), feathers);
    put(body, BALL, under, [0, 0.0, 0.028], [0.085, 0.12, 0.08]);
    fix(body, BOX, feathers, [0, -0.13 - tail / 2, -0.035], [0.055, tail, 0.012]);
    const top = [0, 0.33 + neck, 0.1 + neck * 0.35];
    if (neck) hose(b, feathers, [[0, 0.24, 0.08], [0, 0.3, 0.15], [0, 0.34 + neck * 0.5, 0.1], top], 0.032);
    else put(b, BALL, feathers, [0, 0.3, 0.075], [0.066, 0.08, 0.07]);
    put(b, BALL, feathers, top, [0.056, 0.055, 0.066]);
    put(b, SPIKE, plain(beak, { roughness: 0.4 }), [0, top[1] - 0.008, top[2] + 0.05 + long[1] / 2], [long[0], long[1], long[0] * 1.2], [Math.PI / 2 + 0.1, 0, 0]);
    for (const x of [-1, 1]) {
      put(b, BALL, plain(0x050505, { roughness: 0.05 }), [x * 0.049, top[1] + 0.013, top[2] + 0.025], [0.009]);
      put(b, BALL, feathers, [x * 0.088, 0.2, -0.05], [0.018, 0.055, 0.14], [-0.95 + lean * 0.4, 0, 0]);
      put(b, BALL, dark, [x * 0.092, 0.15, -0.11], [0.013, 0.03, 0.1], [-0.95 + lean * 0.4, 0, 0]);
      strut(b, plain(legs, { roughness: 0.6 }), [x * 0.035, 0.12, 0], [x * 0.035, -0.01, 0.01], 0.006);
      for (const a of [-0.5, 0, 0.5]) strut(b, plain(legs, { roughness: 0.6 }), [x * 0.035, -0.006, 0.01], [x * 0.035 + Math.sin(a) * 0.04, -0.008, 0.01 + Math.cos(a) * 0.04], 0.005);
    }
    return { b, top };
  }
  const FIND_MODELS = {
    candle(g) {
      const wax = plain(0xe4d9bd, { roughness: 0.55 });
      put(g, lathe([[0, 0.01], [0.17, 0.01], [0.21, 0.045], [0.2, 0.05], [0.16, 0.025], [0, 0.025]], 28), steel(0xa38a55), [0, 0, 0]);
      put(g, RING, steel(0xa38a55), [0.23, 0.05, 0], [0.04, 0.04, 0.05]);
      put(g, lathe([[0, 0.02], [0.095, 0.02], [0.082, 0.05], [0.076, 0.1], [0.074, 0.36], [0.062, 0.375], [0.05, 0.355], [0, 0.35]], 28), wax, [0, 0, 0]);
      for (const [a, y] of [[0.4, 0.27], [2.1, 0.2], [3.9, 0.3]]) put(g, BALL, wax, [Math.cos(a) * 0.073, y, Math.sin(a) * 0.073], [0.012, 0.07, 0.012]);
      fix(g, ROD, plain(0x1a1614), [0, 0.38, 0], [0.004, 0.06, 0.004]);
      put(g, lathe([[0, 0], [0.018, 0.02], [0.02, 0.04], [0.01, 0.08], [0, 0.11]], 12), lamp(0xffb45a, 2.2), [0, 0.39, 0]);
    },
    candy(g) {
      const path = new THREE.CatmullRomCurve3([[0, 0.02, 0], [0, 0.2, 0], [0, 0.4, 0], [0.025, 0.48, 0], [0.09, 0.52, 0], [0.155, 0.48, 0], [0.17, 0.41, 0]].map(p => new THREE.Vector3(...p)));
      const skin = keep('candy', () => standard({ roughness: 0.18, map: canvasTexture(256, 64, c => {
        c.fillStyle = '#ece6da';
        c.fillRect(0, 0, 256, 64);
        for (let i = -1; i < 9; i++) for (const [o, w, color] of [[0, 15, '#a3161a'], [21, 3, '#a3161a']]) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(i * 32 + o, 0);
          c.lineTo(i * 32 + o + w, 0);
          c.lineTo(i * 32 + o + w + 32, 64);
          c.lineTo(i * 32 + o + 32, 64);
          c.fill();
        }
      }) }));
      put(g, new THREE.TubeGeometry(path, 50, 0.036, 16), skin);
      for (const p of [[0, 0.02, 0], [0.17, 0.41, 0]]) put(g, BALL, plain(0xece6da, { roughness: 0.18 }), p, [0.036, 0.012, 0.036]);
    },
    canary(g) { stuffed(g, { coat: 0xc99a1c, belly: 0xd8b548, beak: 0xb98a6a, legs: 0x9a7058, long: [0.016, 0.05], tail: 0.2, size: 1.2 }); },
    cannon(g) {
      const iron = worn(0x33363a), gun = group(g, 0, 0.27, 0);
      gun.rotation.x = Math.PI / 2 - 0.22;
      put(gun, lathe([[0, -0.3], [0.03, -0.29], [0.03, -0.25], [0.1, -0.23], [0.1, -0.19], [0.088, -0.18], [0.082, 0], [0.09, 0.005], [0.09, 0.025], [0.074, 0.03], [0.062, 0.26], [0.078, 0.29], [0.078, 0.32], [0.04, 0.325], [0.038, 0.2], [0, 0.2]], 28), iron);
      fix(g, ROD, iron, [0, 0.21, 0.02], [0.018, 0.36, 0.018], [0, 0, Math.PI / 2]);
      for (const x of [-0.06, 0.06]) strut(g, timber(0x7d5f45), [x, 0.22, 0.05], [x * 0.6, 0.03, -0.36], 0.024);
      for (const x of [-0.16, 0.16]) {
        put(g, RING, timber(0x7d5f45), [x, 0.19, 0.02], [0.165, 0.165, 0.2], [0, Math.PI / 2, 0]);
        fix(g, ROD, iron, [x, 0.19, 0.02], [0.03, 0.05, 0.03], [0, 0, Math.PI / 2]);
        for (let i = 0; i < 5; i++) fix(g, ROD, timber(0x7d5f45), [x, 0.19, 0.02], [0.009, 0.32, 0.009], [i * Math.PI / 5, 0, 0]);
      }
    },
    cantaloupe(g) {
      const rind = keep('rind', () => {
        const lines = (c, back, ink) => {
          const { fraction } = dice(9);
          c.fillStyle = back;
          c.fillRect(0, 0, 512, 256);
          c.strokeStyle = ink;
          for (let i = 0; i < 1500; i++) {
            let x = fraction() * 512, y = fraction() * 256;
            c.lineWidth = 1 + fraction() * 1.8;
            c.beginPath();
            c.moveTo(x, y);
            for (let k = 0; k < 4; k++) c.lineTo(x += (fraction() - 0.5) * 17, y += (fraction() - 0.5) * 15);
            c.stroke();
          }
          c.strokeStyle = 'rgba(70,85,45,.5)';
          c.lineWidth = 5;
          for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 57, 0); c.lineTo(i * 57, 256); c.stroke(); }
        };
        return standard({ roughness: 0.9, bumpScale: 2, map: canvasTexture(512, 256, c => lines(c, '#a08a55', '#cdbf97')), bumpMap: canvasTexture(512, 256, c => lines(c, '#555', '#ddd'), { data: true }) });
      });
      put(g, new THREE.SphereGeometry(1, 36, 24), rind, [0, 0.215, 0], [0.235, 0.215, 0.235], [0.12, 0, 0.1]);
      strut(g, timber(0x6f7350), [0.02, 0.42, 0.02], [0.05, 0.48, 0.03], 0.014);
    },
    toucan(g) {
      const { b, top } = stuffed(g, { coat: 0x101216, belly: 0x15171b, beak: 0xc06a17, legs: 0x4a5a66, long: [0.036, 0.23], lean: 0.45, size: 1.1 });
      put(b, BALL, plain(0xddd8c6, { roughness: 0.85 }), [0, top[1] - 0.05, top[2] + 0.014], [0.05, 0.07, 0.055]);
      put(b, BALL, plain(0x111111, { roughness: 0.4 }), [0, top[1] - 0.03, top[2] + 0.25], [0.012, 0.014, 0.03]);
    },
    canoe(g) {
      // Ribs from end to end, each a half round.
      const shape = new THREE.PlaneGeometry(1, 1, 36, 14), p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * 2, a = p.getY(i) * Math.PI, k = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6));
        p.setXYZ(i, u * 0.42 * (1 - Math.abs(Math.cos(a)) * 0.05), 0.2 + Math.abs(u) ** 4 * 0.07 - Math.cos(a) * (0.05 + k * 0.09), Math.sin(a) * 0.115 * k);
      }
      shape.computeVertexNormals();
      put(g, shape, keep('hull', () => { const m = timber(0x9a6a44).clone(); m.side = THREE.DoubleSide; m.roughness = 0.45; return m; }));
      for (const x of [-0.17, 0.17]) fix(g, BOX, timber(0xb79a6c), [x, 0.19, 0], [0.05, 0.012, 0.19]);
      for (const x of [-0.2, 0.2]) fix(g, BOX, timber(0x6b4a33), [x, 0.045, 0], [0.03, 0.09, 0.16]);
      strut(g, timber(0xb79a6c), [-0.3, 0.2, 0.05], [0.24, 0.27, -0.04], 0.009);
      fix(g, BOX, timber(0xb79a6c), [0.29, 0.277, -0.05], [0.14, 0.055, 0.01], [0, 0.16, 0.13]);
    },
    pelican(g) {
      const { b, top } = stuffed(g, { coat: 0xd9d6cc, belly: 0xe2dfd6, beak: 0xb98a3c, legs: 0x8a6a3a, long: [0.02, 0.28], lean: 0.85, neck: 0.09, tail: 0.1, size: 1.02 });
      put(b, BALL, plain(0xc29a55, { roughness: 0.5 }), [0, top[1] - 0.045, top[2] + 0.13], [0.022, 0.04, 0.1], [0.12, 0, 0]);
    },
    candelabra(g) {
      const wax = plain(0xe4d9bd, { roughness: 0.55 }), flame = lathe([[0, 0], [0.011, 0.012], [0.012, 0.025], [0.006, 0.05], [0, 0.068]], 10);
      put(g, lathe([[0, 0], [0.14, 0], [0.14, 0.015], [0.09, 0.03], [0.03, 0.06], [0.018, 0.1], [0.03, 0.13], [0.018, 0.16], [0.014, 0.26], [0.028, 0.29], [0.014, 0.32], [0.014, 0.37], [0, 0.37]], 28), GOLD);
      for (const s of [-1, 1]) hose(g, GOLD, [[0, 0.24, 0], [s * 0.08, 0.19, 0], [s * 0.17, 0.2, 0], [s * 0.21, 0.29, 0]], 0.011);
      for (const x of [-0.21, 0, 0.21]) {
        const y = x ? 0.29 : 0.37;
        put(g, lathe([[0, 0], [0.02, 0], [0.05, 0.02], [0.046, 0.022], [0.024, 0.012], [0.024, 0.04], [0, 0.04]], 18), GOLD, [x, y, 0]);
        fix(g, ROD, wax, [x, y + 0.09, 0], [0.016, 0.13, 0.016]);
        put(g, flame, lamp(0xffb45a, 2.2), [x, y + 0.158, 0]);
      }
    },
    // A bronze figure, one leg in the air.
    cancan(g) {
      const bronze = steel(0x8a5f38, 0.6);
      fix(g, ROD, stone(0x4a4a4a), [0, 0.025, 0], [0.13, 0.05, 0.13]);
      const skirt = lathe([[0.1, 0.17], [0.15, 0.165], [0.19, 0.2], [0.13, 0.25], [0.07, 0.3], [0.036, 0.335], [0.04, 0.37], [0.047, 0.41], [0.03, 0.435], [0.014, 0.445], [0.013, 0.465], [0, 0.465]], 48), p = skirt.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(Math.atan2(z, x) * 12) * 0.11 * smooth(0.3, 0.2, y); p.setXYZ(i, x * k, y + (z > 0 ? z * smooth(0.32, 0.2, y) * 0.5 : 0), z * k); }
      skirt.computeVertexNormals();
      const both = keep('bronze', () => { const m = bronze.clone(); m.side = THREE.DoubleSide; return m; });
      put(g, skirt, both);
      put(g, BALL, bronze, [0, 0.495, 0.004], [0.028, 0.035, 0.031]);
      put(g, BALL, bronze, [0, 0.525, -0.014], [0.024, 0.02, 0.024]);
      strut(g, bronze, [-0.03, 0.22, 0], [-0.03, 0.06, 0], 0.014);
      put(g, BALL, bronze, [-0.03, 0.058, 0.016], [0.013, 0.01, 0.032]);
      strut(g, bronze, [0.03, 0.27, 0.05], [0.05, 0.37, 0.19], 0.018);
      strut(g, bronze, [0.05, 0.37, 0.19], [0.06, 0.5, 0.25], 0.013);
      put(g, BALL, bronze, [0.061, 0.525, 0.257], [0.012, 0.032, 0.014]);
      for (const s of [-1, 1]) { strut(g, bronze, [s * 0.044, 0.41, 0], [s * 0.115, 0.35, 0.02], 0.011); strut(g, bronze, [s * 0.115, 0.35, 0.02], [s * 0.125, 0.27, 0.075], 0.009); }
    },
  };
  const findModel = id => {
    const g = group();
    FIND_MODELS[id](g);
    return bake(g);
  };

  return {
    ...Assets.each('can-find-', FIND_MODELS, findModel),
  };
});
