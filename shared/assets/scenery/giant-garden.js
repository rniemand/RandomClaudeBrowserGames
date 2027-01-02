// Scenery: things of people, huge beside a mouse, in mouse metres. First made for Rubble and Squeak. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/rubble-and-squeak.js.
Assets.pack('scenery/giant-garden', {
  'giant-ball': { title: 'Ball', tags: 'toy big' },
  'giant-boot': { title: 'Boot with a front door', tags: 'shoe house big' },
  'giant-pot': { title: 'Flower pot', tags: 'plant big' },
  'giant-watering-can': { title: 'Watering can', tags: 'garden big' },
}, () => {
  const { picture, GRAIN, BROAD, FINE, matter, GRIT, WOOD, CLAY, metric } = Assets.kit('rubble-and-squeak');

  const ballPicture = () => {
    // The middles of 12 black and 20 white panels.
    const f = (1 + Math.sqrt(5)) / 2, five = [], six = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) five.push([0, a, b], [a, b, 0], [b, 0, a]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) six.push([a, b, c]); six.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]); }
    const unit = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, panels = [...five.map(v => [...unit(v), 0.03]), ...six.map(v => [...unit(v), 0])];
    return picture(1024, 512, (c, w, h) => {
      const image = c.createImageData(w, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const p = j / h * Math.PI, a = i / w * Math.PI * 2, x = Math.sin(p) * Math.cos(a), y = Math.cos(p), z = Math.sin(p) * Math.sin(a);
        let one = -9, two = -9, black = false;
        panels.forEach(([px, py, pz, less], n) => { const v = x * px + y * py + z * pz - less; if (v > one) { two = one; one = v; black = n < 12; } else if (v > two) two = v; });
        const g = (j >> 1) * GRAIN + (i >> 2) % GRAIN, seam = smooth(0.014, 0.004, one - two), mud = smooth(0.52, 0.72, BROAD[g]) * 0.75 + smooth(0.55, 0.95, j / h) * 0.35;
        const v = (black ? 0.13 : 0.88) * (1 - seam * 0.75) * (0.94 + FINE[g] * 0.08), m = Math.min(0.85, mud);
        image.data.set([(v + (0.43 - v) * m) * 255, (v + (0.33 - v) * m) * 255, (v + (0.22 - v) * m) * 255, 255], (j * w + i) * 4);
      }
      c.putImageData(image, 0, 0);
    });
  };
  function beachBall(r = 6) {
    const g = new THREE.Group();
    put(g, new THREE.SphereGeometry(r, 48, 32), matter({ map: ballPicture(), roughness: 0.55, bumpMap: GRIT, bumpScale: 1.5 }), [0, r - 0.3, 0], [1], [0.5, 1.9, 0.4]);
    return g;
  }
  function gardenBoot() {
    const boot = new THREE.Group(), red = matter({ color: 0xb3342c, roughness: 0.32, side: THREE.DoubleSide }), sole = matter({ color: 0x2a2523, roughness: 0.9 });
    put(boot, lathe([[2.35, 1.2], [2.3, 3], [2.55, 6.5], [2.9, 10], [2.98, 10.1], [3.05, 9.6], [2.8, 9.5]], 36), red);
    put(boot, new THREE.SphereGeometry(1, 32, 20), red, [0, 1.5, 2.6], [2.35, 1.75, 4.1]);
    put(boot, new THREE.SphereGeometry(1, 24, 14), red, [0, 1.4, 0], [2.4, 1.8, 2.4]);
    put(boot, new THREE.CylinderGeometry(1, 1.03, 0.5, 36), sole, [0, 0.25, 2.5], [2.45, 1, 4.25]);
    put(boot, new THREE.CylinderGeometry(1, 1.03, 0.95, 30), sole, [0, 0.45, -0.4], [2.45, 1, 2.2]);
    // Everybody lived in here while the town was down: a door, and a light upstairs.
    put(boot, ROD, matter({ color: 0x3f7a6b, map: WOOD }), [-2.32, 1.55, 0.2], [0.62, 0.12, 0.62], [0, 0, Math.PI / 2]);
    put(boot, BOX, matter({ color: 0x3f7a6b, map: WOOD }), [-2.32, 1, 0.2], [0.12, 1.1, 1.24]);
    for (const [y, z] of [[4.4, 0.7], [6.6, -0.5]]) { put(boot, ROD, matter({ color: 0xf1eee4 }), [-2.42 - (y - 4) * 0.06, y, z], [0.5, 0.12, 0.5], [0, 0, Math.PI / 2]); put(boot, ROD, matter({ color: 0xffc46a, emissive: 0xffa53a, emissiveIntensity: 0.9 }), [-2.47 - (y - 4) * 0.06, y, z], [0.38, 0.12, 0.38], [0, 0, Math.PI / 2]); }
    return boot;
  }
  function flowerPot() {
    const g = new THREE.Group(), clay = matter({ color: 0xc46f46, map: Object.assign(CLAY.clone(), { repeat: new THREE.Vector2(0.11, 0.11) }), bumpMap: GRIT, roughness: 0.92, side: THREE.DoubleSide });
    put(g, metric(lathe([[0, 0], [3.1, 0], [4.1, 6.2], [4.6, 6.2], [4.75, 8.4], [4.3, 8.5], [4.1, 7.7], [0, 7.7]], 40).toNonIndexed()), clay, [0, 0, 0]);
    const stalk = matter({ color: 0x5f8a3c, roughness: 0.7, side: THREE.DoubleSide }), leaf = new THREE.SphereGeometry(1, 14, 8);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.6 + i % 5 * 0.55; put(g, ROD, stalk, [Math.sin(a) * r, 10.5, Math.cos(a) * r], [0.12, 6.5, 0.12], [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]); for (let k = 0; k < 3; k++) put(g, leaf, stalk, [Math.sin(a + k) * (r + 1.6), 9.4 + k * 1.7 + i % 3 * 0.6, Math.cos(a + k) * (r + 1.6)], [0.8, 0.1, 1.6], [0.35, a + k, 0]); }
    return g;
  }
  function wateringCan() {
    const zinc = matter({ color: 0x9fb0b4, metalness: 0.75, roughness: 0.42, bumpMap: GRIT, bumpScale: 1, side: THREE.DoubleSide }), tin = new THREE.Group();
    put(tin, lathe([[0, 0], [3.4, 0], [3.5, 0.2], [3.35, 0.4], [3.3, 6.4], [3.45, 6.6], [3.2, 6.8], [1.8, 7.3], [1.8, 7.8]], 40), zinc);
    put(tin, ROD, zinc, [0, 5.2, 5.2], [0.5, 7.2, 0.5], [0.85, 0, 0]);
    put(tin, new THREE.CylinderGeometry(1.5, 0.5, 1.4, 24), zinc, [0, 7.9, 8.4], [1], [0.85, 0, 0]);
    put(tin, new THREE.TorusGeometry(2.7, 0.24, 10, 30, Math.PI), zinc, [0, 4, -2.9], [1], [0, Math.PI / 2, -Math.PI / 2]);
    put(tin, new THREE.TorusGeometry(2.5, 0.22, 10, 30, Math.PI), zinc, [0, 6.8, 0], [1], [0, Math.PI / 2, 0]);
    return tin;
  }

  return {
    'giant-ball': beachBall,
    'giant-boot': gardenBoot,
    'giant-pot': flowerPot,
    'giant-watering-can': wateringCan,
  };
});
