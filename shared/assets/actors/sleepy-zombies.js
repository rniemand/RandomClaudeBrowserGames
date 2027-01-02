// Actors: sleepy zombies, dressed in any colour. `sleepy-zombie-parts` gives the shapes for drawing a crowd. First made for Rest in Paint. How to use it: ../README.md.
// Needs: basics.js, random.js, scene.js.
Assets.pack('actors/sleepy-zombies', {
  'sleepy-zombie': { title: 'Sleepy zombie', tags: 'person enemy monster', looks: { Plain: [{}], Jogger: [{ top: 'jumper', hat: 'band', shirt: 0xd8622a, hatColor: 0xe8e2d4 }], Gardener: [{ hat: 'straw', shirt: 0x5f8a3c, hatColor: 0xd8b45a }], Builder: [{ hat: 'hardhat', shirt: 0xe07a2a, hatColor: 0xf0c03a }], Mayor: [{ top: 'suit', hat: 'tophat', shirt: 0x3a3a48, hatColor: 0x2a2a30 }], Cook: [{ hat: 'chefhat', shirt: 0xe8e8e8, hatColor: 0xffffff }] } },
  'sleepy-zombie-parts': { title: 'Parts of a zombie, with hats and clothes', tags: 'person hat clothes' },
}, () => {
  // ---- zombies. Parts are drawn many at a time. The colours here are times the colour of the wearer. ----
  const join = (...parts) => THREE.mergeGeometries(parts);
  const ragged = g => {
    // Pulls every other point of the lowest ring down, for a torn hem.
    const p = g.attributes.position;
    let low = Infinity;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i));
    for (let i = 0; i < p.count; i++) if (p.getY(i) < low + 1e-3) p.setY(i, low - 0.05 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3.7)));
    return g;
  };
  function zombieShapes() {
    const body = [[0.001, -0.02], [0.145, -0.02], [0.15, 0.08], [0.165, 0.2], [0.19, 0.34], [0.195, 0.42], [0.16, 0.5], [0.075, 0.55], [0.055, 0.6], [0.001, 0.6]];
    const trunk = part(lathe(body, 22), 0xffffff, [], [1.16, 1, 0.76]);
    const hem = part(ragged(lathe([[0.172, 0.1], [0.176, -0.06]], 22)), 0xeeeeee, [], [1.16, 1, 0.8]);
    const collar = part(new THREE.TorusGeometry(0.075, 0.022, 8, 20), 0xd8d8d8, [0, 0.545, 0.005], [1.1, 1, 1], [Math.PI / 2 - 0.15, 0, 0]);
    const buttons = [0.1, 0.2, 0.3, 0.4].map(y => part(BALL, 0x333333, [0, y, 0.128 + y * 0.055], [0.012]));
    const patch = part(BOX, 0x9a9a9a, [0.09, 0.3, 0.128], [0.1, 0.09, 0.02], [-0.1, 0.35, 0.1]);
    const stripes = [0.06, 0.18, 0.3, 0.42].map(y => part(lathe([[0.158 + y * 0.09, y - 0.028], [0.162 + y * 0.09, y + 0.028]], 22), 0x707070, [], [1.17, 1, 0.78]));
    const tie = [part(BOX, 0x3a3030, [0.01, 0.36, 0.148], [0.055, 0.28, 0.015], [-0.12, 0, 0.12]), part(BOX, 0x3a3030, [0, 0.52, 0.12], [0.045, 0.045, 0.03])];
    const leg = (r1, r2, l) => part(lathe([[0.001, 0.02], [r1 * 0.8, 0.02], [r1, -0.03], [mix(r1, r2, 0.5) * 1.03, -l / 2], [r2, -l], [0.001, -l]], 14), 0xffffff);
    const finger = (x, l, bend) => part(new THREE.CapsuleGeometry(0.011, l, 3, 6), 0xf0f0f0, [x, -0.33 - l / 2, 0.012 + bend * 0.02], [1], [-bend, 0, x * 2]);
    const forearm = join(
      part(lathe([[0.001, 0.02], [0.036, 0.015], [0.046, -0.06], [0.034, -0.2], [0.026, -0.25], [0.001, -0.25]], 12), 0xffffff),
      part(BALL, 0xf4f4f4, [0, -0.295, 0], [0.042, 0.055, 0.022]), finger(-0.03, 0.05, 0.5), finger(-0.01, 0.062, 0.35), finger(0.01, 0.06, 0.45), finger(0.03, 0.045, 0.6),
      part(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), 0xf0f0f0, [0.045, -0.29, 0.01], [1], [-0.3, 0, 0.7]),
    );
    const uparm = join(part(lathe([[0.001, 0.055], [0.045, 0.04], [0.066, 0], [0.056, -0.14], [0.052, -0.22], [0.001, -0.22]], 14), 0xffffff), part(ragged(lathe([[0.053, -0.18], [0.06, -0.27]], 14)), 0xe8e8e8), part(ROD, 0xb9cfa0, [0, -0.25, 0], [0.034, 0.12, 0.034]));

    // The head, pulled into shape: a jaw, cheeks and hollows for the eyes.
    const skull = new THREE.SphereGeometry(1, 34, 26), p = skull.attributes.position;
    const dent = (x, y, z, ax, ay, az, r) => Math.exp(-((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2) / (r * r));
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const push = 1 - 0.16 * (dent(x, y, z, 0.36, 0.08, 0.92, 0.26) + dent(x, y, z, -0.36, 0.08, 0.92, 0.26)) + 0.06 * dent(x, y, z, 0, 0.34, 0.95, 0.4) - 0.07 * (dent(x, y, z, 0.7, -0.45, 0.6, 0.35) + dent(x, y, z, -0.7, -0.45, 0.6, 0.35)) + 0.09 * dent(x, y, z, 0, -0.8, 0.65, 0.35);
      const jaw = y < -0.1 ? 1 - 0.32 * smooth(-0.1, -1, y) : 1;
      x *= push * jaw; z *= push * (y < -0.1 && z < 0 ? jaw : 1); y *= push;
      p.setXYZ(i, x * 0.098, y * 0.132, z * 0.116);
    }
    skull.computeVertexNormals();
    const eye = (x, size) => [
      part(BALL, 0x8f7f86, [x, 0.012, 0.088], [size * 1.35, size * 1.15, 0.018]), part(BALL, new THREE.Color(1.5, 1.38, 1.75), [x, 0.012, 0.094], [size]), part(BALL, 0x20201a, [x * 0.93, 0.008, 0.094 + size * 0.86], [size * 0.42, size * 0.42, size * 0.25]),
      // Heavy lids: these people should be in bed.
      part(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.15), 0xb0a8b0, [x, 0.012, 0.094], [size * 1.09], [0.42, 0, x * 1.5]), part(BOX, 0x4a4038, [x * 1.05, 0.047, 0.104], [0.042, 0.009, 0.012], [0, x * 4, x * -4]),
    ];
    const head = join(
      part(skull, 0xffffff, [0, 0.1, 0.012]), part(ROD, 0xe6e6e6, [0, -0.015, -0.01], [0.046, 0.1, 0.046]),
      ...[...eye(0.036, 0.021), ...eye(-0.036, 0.0185)].map(g => g.translate(0, 0.1, 0.012)),
      part(new THREE.SphereGeometry(1, 12, 10), 0xe8dcd8, [0, 0.082, 0.134], [0.016, 0.026, 0.022], [-0.25, 0, 0]), part(BALL, 0xdccccc, [0, 0.066, 0.142], [0.019, 0.013, 0.015]),
      part(BALL, 0x2a2430, [0.003, 0.032, 0.105], [0.034, 0.015, 0.016], [0, 0, 0.08]), part(BOX, new THREE.Color(1.4, 1.25, 1.2), [0.012, 0.042, 0.117], [0.012, 0.011, 0.006]), part(BOX, new THREE.Color(1.4, 1.25, 1.2), [-0.012, 0.022, 0.116], [0.01, 0.01, 0.006]),
      ...[-1, 1].flatMap(s => [part(BALL, 0xf0f0f0, [s * 0.1, 0.095, 0], [0.012, 0.032, 0.022], [0, s * 0.4, 0]), part(BALL, 0xa89a9a, [s * 0.107, 0.095, 0.006], [0.007, 0.02, 0.012], [0, s * 0.4, 0])]),
    );
    const { fraction } = dice(3);
    // None of it hangs in the face.
    const tuft = (n, spread, long, from) => Array.from({ length: n }, (_, i) => i).filter(i => Math.sin(i * 2.4) * Math.sin(Math.sqrt((i + 0.5) / n) * spread) < 0.5).map(i => {
      const a = i * 2.4, b = Math.sqrt((i + 0.5) / n) * spread, x = Math.sin(b) * Math.cos(a), z = Math.sin(b) * Math.sin(a), y = Math.cos(b);
      return part(SPIKE, i % 3 ? 0xffffff : 0xbbbbbb, [x * 0.1, from + y * 0.132, z * 0.116 - 0.004], [0.026, long * (0.7 + fraction() * 0.6), 0.02], [z * 1.7 + fraction() * 0.5, fraction() * 3, -x * 1.7 + (fraction() - 0.5) * 0.6]);
    });
    const cap = (down, color = 0xdddddd) => part(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, 0, down), color, [0, 0.102, -0.004], [0.112, 0.15, 0.128], [-0.55, 0, 0]);
    const metal = (points, sides) => lathe(points, sides);
    return {
      shirt: join(trunk, hem, collar, ...buttons, patch), jumper: join(trunk, hem, collar, ...stripes), suit: join(trunk, hem, collar, ...tie, patch),
      hips: part(lathe([[0.001, 0.05], [0.15, 0.05], [0.155, -0.03], [0.11, -0.1], [0.001, -0.12]], 20), 0xffffff, [], [1.14, 1, 0.8]),
      thigh: leg(0.088, 0.066, 0.42),
      shin: join(leg(0.066, 0.05, 0.33), part(ragged(lathe([[0.055, -0.26], [0.066, -0.36]], 14)), 0xe0e0e0), part(new THREE.CapsuleGeometry(0.045, 0.13, 4, 10), 0x2c2824, [0, -0.41, 0.045], [1, 1, 0.85], [Math.PI / 2, 0, 0]), part(BOX, 0x181614, [0, -0.442, 0.045], [0.085, 0.022, 0.23])),
      uparm, forearm, head,
      mop: join(cap(1.42), ...tuft(70, 1.75, 0.09, 0.1)), bun: join(cap(1.5), part(BALL, 0xe8e8e8, [0, 0.21, -0.09], [0.05]), ...tuft(26, 1.5, 0.05, 0.1)), bald: join(...tuft(5, 0.3, 0.09, 0.1), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => part(BALL, 0xffffff, [s * 0.092, 0.1 + i * 0.012, -0.02 - i * 0.03], [0.022, 0.034, 0.03])))),
      bucket: part(metal([[0.115, 0], [0.12, 0], [0.124, 0.008], [0.155, 0.235], [0.001, 0.235]], 26).rotateX(Math.PI).translate(0, 0.25, 0), 0xffffff, [0, 0.055, 0.004], [1], [0.06, 0, 0.09]),
      hardhat: join(part(new THREE.SphereGeometry(1, 22, 10, 0, 6.29, 0, 1.5), 0xffffff, [0, 0.13, 0], [0.128, 0.125, 0.145]), part(ROD, 0xf0f0f0, [0, 0.142, 0.035], [0.135, 0.012, 0.165]), part(BOX, 0xffffff, [0, 0.24, 0], [0.03, 0.04, 0.2])),
      straw: join(part(lathe([[0.001, 0.12], [0.08, 0.115], [0.105, 0.05], [0.112, 0], [0.24, -0.025], [0.245, -0.03], [0.112, -0.01]], 24), 0xffffff, [0, 0.17, 0]), part(lathe([[0.112, 0.045], [0.117, 0]], 24), 0x7a4a3a, [0, 0.172, 0])),
      band: part(new THREE.TorusGeometry(0.105, 0.018, 8, 24), 0xffffff, [0, 0.165, 0.008], [1, 1.12, 1.4], [Math.PI / 2 - 0.1, 0, 0]),
      tophat: join(part(lathe([[0.001, 0.24], [0.115, 0.24], [0.105, 0.12], [0.108, 0.01], [0.175, 0.004], [0.178, -0.006], [0.1, -0.006]], 26), 0xffffff, [0, 0.185, 0]), part(lathe([[0.108, 0.055], [0.111, 0.012]], 26), new THREE.Color(5, 0.8, 0.8), [0, 0.186, 0])),
      chefhat: join(part(ROD, 0xf2f2f2, [0, 0.24, 0], [0.108, 0.12, 0.118]), ...Array.from({ length: 9 }, (_, i) => part(BALL, 0xffffff, [Math.cos(i * 0.7) * 0.075 * (i < 8), 0.33 + (i === 8) * 0.03, Math.sin(i * 0.7) * 0.075 * (i < 8)], [0.068]))),
      flatcap: join(part(BALL, 0xffffff, [0, 0.205, 0.01], [0.13, 0.05, 0.14], [0.12, 0, 0]), part(BALL, 0xcccccc, [0, 0.182, 0.13], [0.085, 0.014, 0.06], [0.2, 0, 0])),
      apron: join(part(BOX, 0xffffff, [0, 0.3, 0.148], [0.22, 0.32, 0.012], [-0.08, 0, 0]), part(lathe([[0.2, 0.12], [0.215, -0.3]], 22).scale(1, 1, 0.8), 0xf4f4f4), part(BOX, 0xd8d8d8, [0, 0.05, 0.166], [0.17, 0.1, 0.012])),
      chain: join(part(new THREE.TorusGeometry(0.13, 0.014, 6, 26), 0xffffff, [0, 0.43, 0.075], [1, 1.25, 1], [-0.28, 0, 0]), part(ROD, 0xffffff, [0, 0.27, 0.16], [0.045, 0.015, 0.045], [Math.PI / 2, 0, 0])),
      vest: join(part(lathe([[0.172, 0.02], [0.178, 0.2], [0.204, 0.34], [0.208, 0.43], [0.15, 0.51]], 22).scale(1.16, 1, 0.78), 0xffffff), ...[0.12, 0.27].map(y => part(lathe([[0.186 + y * 0.05, y], [0.189 + y * 0.05, y + 0.045]], 22).scale(1.16, 1, 0.79), new THREE.Color(0.9, 1.6, 4)))),
    };
  }

  // One whole zombie, standing, in cloth of any colour. The game draws the parts of a crowd itself.
  function sleepyZombie({ top = 'shirt', hat = 'mop', skin = 0xa9c29a, shirt = 0x7a4a5c, legs = 0x4a5568, hatColor = 0x4a3a2c } = {}) {
    const shapes = zombieParts(), paintOf = color => keep(`zombie ${color}`, () => new THREE.MeshLambertMaterial({ color, vertexColors: true }));
    const g = new THREE.Group(), joint = (parent, x, y, z, turn = [0, 0, 0]) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(...turn); parent.add(o); return o; };
    const wear = (parent, name, color) => put(parent, shapes[name], paintOf(color));
    const hips = joint(g, 0, 0.92, 0), torso = joint(hips, 0, 0.02, 0, [0.14, 0, 0]), head = joint(torso, 0, 0.585, 0.01, [0, 0, 0.12]);
    wear(hips, 'hips', legs); wear(torso, top, shirt); wear(head, 'head', skin); wear(head, hat, hatColor);
    for (const s of [-1, 1]) {
      const arm = joint(torso, s * 0.205, 0.455, 0, [-1.2, 0, s * 0.1]), elbow = joint(arm, 0, -0.25, 0, [-0.25, 0, 0]), leg = joint(hips, s * 0.088, -0.04, 0, [s * 0.1, 0, -s * 0.03]), knee = joint(leg, 0, -0.42, 0, [0.08, 0, 0]);
      wear(arm, 'uparm', shirt); wear(elbow, 'forearm', skin); wear(leg, 'thigh', legs); wear(knee, 'shin', legs);
    }
    return g;
  }
  const zombieParts = once(() => zombieShapes());

  return {
    'sleepy-zombie': sleepyZombie,
    'sleepy-zombie-parts': zombieShapes,
  };
});
