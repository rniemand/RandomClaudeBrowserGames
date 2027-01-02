// Kit: plain stuff, glass, timber and walls of a house, and furniture: barrels, shelves, a washing machine, cake, armour and banners. Made for Knock Knock, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('knock-knock', () => {
  const css = (hex, light = 1) => `rgb(${[16, 8, 0].map(s => Math.round(clamp((hex >> s & 255) * light, 0, 255))).join()})`;

  // Noise that repeats without seams, from 0 to 1, 256 by 256.
  const GRAIN = 256, { cloudy } = grainOf(GRAIN);
  const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 5, 12), STREAKS = cloudy(2, 64, 3, 13);

  const picture = (w, h, draw, repeat) => canvasTexture(w, h, draw, { repeat });
  // Noise as a stamp, to lay over a drawing: dark where the noise is low.
  const stamps = new Map();
  function stamp(noise, strength) {
    const key = `${noise === FINE ? 0 : noise === BROAD ? 1 : 2},${strength}`;
    if (stamps.has(key)) return stamps.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = GRAIN;
    const c = canvas.getContext('2d'), image = c.createImageData(GRAIN, GRAIN);
    noise.forEach((v, i) => { const light = v > 0.5; image.data.set([light ? 255 : 0, light ? 250 : 0, light ? 240 : 0, Math.abs(v - 0.5) * 2 * strength * 255], i * 4); });
    c.putImageData(image, 0, 0);
    stamps.set(key, canvas);
    return canvas;
  }
  function weather(c, w, h, noise, strength, size = 256) {
    const s = stamp(noise, strength);
    for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) c.drawImage(s, x, y, size, size);
  }
  // A block with a light edge above and a dark one below, as if lit from the top left.
  function block(c, x, y, w, h, color, edge = 3, light = 0.25) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
    c.fillStyle = `rgba(255,255,255,${light})`;
    c.fillRect(x, y, w, edge);
    c.fillRect(x, y, edge, h);
    c.fillStyle = `rgba(0,0,0,${light * 1.3})`;
    c.fillRect(x, y + h - edge, w, edge);
    c.fillRect(x + w - edge, y, edge, h);
  }

  // ---- rooms and things ----
  // Any plain thing: paint, cloth, plastic, metal.
  const stuff = (color, rough = 0.7, metal = 0, glow = 0) => keep(`stuff${[color, rough, metal, glow]}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0, emissiveIntensity: glow }));
  const glassy = (color, opacity = 0.45) => keep(`glass${color},${opacity}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, transparent: true, opacity }));
  const timber = (color = 0x8a5f3a) => keep(`wood${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.75, map: keep('grainwood', () => picture(256, 256, c => { c.fillStyle = '#d8d0c8'; c.fillRect(0, 0, 256, 256); weather(c, 256, 256, STREAKS, 0.6); }, [1, 1])) }));

  const ROOM_W = 9, ROOM_L = 7;
  const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent?.add(g);
    return g;
  };
  const RING = new THREE.TorusGeometry(1, 0.1, 8, 28);
  // Boxes with soft edges, at their real size.
  const boxes = new Map();
  function crate(parent, material, at, [w, h, d], turn) {
    const key = [w, h, d].join();
    if (!boxes.has(key)) boxes.set(key, new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.14));
    return put(parent, boxes.get(key), material, at, [1], turn);
  }
  // Joins what shares a material, so that detail costs little to draw. Whatever moves by itself needs a group of its own.
  function bake(g) {
    g.updateMatrixWorld(true);
    const kinds = new Map(), back = g.matrixWorld.clone().invert();
    g.traverse(m => { if (m.isMesh && !m.isInstancedMesh) kinds.set(m.material, [...(kinds.get(m.material) ?? []), m]); });
    const all = [...kinds].map(([material, list]) => {
      const shape = THREE.mergeGeometries(list.map(m => {
        const one = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        return one.applyMatrix4(m.matrixWorld).applyMatrix4(back);
      }));
      return [shape, material];
    });
    g.clear();
    for (const [shape, material] of all) put(g, shape, material);
    return g;
  }

  // ---- what stands about in rooms ----
  const BARREL = lathe([[0, 0], [0.25, 0], [0.31, 0.25], [0.32, 0.45], [0.31, 0.65], [0.25, 0.9], [0, 0.9]], 26);
  const JAR = lathe([[0, 0], [0.9, 0], [1, 0.1], [1, 1.5], [0.7, 1.75], [0.7, 1.95], [0.78, 1.95], [0.78, 2.15], [0, 2.15]], 16);
  const VASE = lathe([[0, 0], [0.13, 0], [0.16, 0.04], [0.24, 0.3], [0.2, 0.5], [0.09, 0.62], [0.13, 0.72], [0, 0.72]], 26);
  const PILE = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const barrel = (g, x, z, y = 0) => { put(g, BARREL, timber(), [x, y, z]); for (const h of [0.16, 0.74]) put(g, ROD, stuff(0x3c3f42, 0.5, 0.8), [x, y + h, z], [0.318, 0.05, 0.318]); };
  const shelf = (g, x, z, turn, fill, color = 0x7d5836) => {
    const s = group(g, x, 0, z, turn);
    for (const a of [-0.95, 0.95]) crate(s, timber(color), [a, 1.05, 0], [0.07, 2.1, 0.42]);
    for (let k = 0; k < 4; k++) { crate(s, timber(color), [0, 0.12 + k * 0.62, 0], [1.9, 0.06, 0.42]); if (k < 3) fill(s, 0.15 + k * 0.62, k); }
    return s;
  };
  const jars = colors => (s, y, k) => { for (let i = 0; i < 6; i++) { const r = 0.075 + (i * 3 + k) % 3 * 0.015; put(s, JAR, stuff(colors[(i + k * 2) % colors.length], 0.25), [-0.75 + i * 0.3, y, 0], [r, r * 1.2, r]); put(s, ROD, stuff(0xb9a27a, 0.4, 0.6), [-0.75 + i * 0.3, y + r * 2.5, 0], [r * 0.82, r * 0.35, r * 0.82]); } };
  const books = (s, y, k) => { let x = -0.85; for (let i = 0; x < 0.8; i++) { const w = 0.05 + (i * 7 + k * 3) % 5 * 0.012, h = 0.34 + (i * 5 + k) % 4 * 0.05; crate(s, stuff([0x7b2a2a, 0x27476b, 0x2f5b3c, 0x8a6a2b, 0x4b2e52, 0xa8875a][(i * 5 + k) % 6]), [x + w / 2, y + h / 2, 0.02], [w, h, 0.28], [0, 0, i % 9 === 8 ? -0.15 : 0]); x += w + 0.006 + (i % 9 === 8 ? 0.06 : 0); } };
  const washer = (g, x, z, turn) => {
    const s = group(g, x, 0, z, turn);
    crate(s, stuff(0xe9ebea, 0.3), [0, 0.47, 0], [0.78, 0.94, 0.7]);
    put(s, RING, stuff(0xaab2b6, 0.25, 0.9), [0, 0.45, 0.36], [0.25, 0.25, 0.4]);
    put(s, ROD, glassy(0x35566a, 0.85), [0, 0.45, 0.355], [0.24, 0.03, 0.24], [Math.PI / 2, 0, 0]);
    crate(s, stuff(0x39424a, 0.4), [0.12, 0.85, 0.35], [0.4, 0.09, 0.03]);
    put(s, ROD, stuff(0xaab2b6, 0.3, 0.8), [-0.25, 0.85, 0.36], [0.05, 0.05, 0.05], [Math.PI / 2, 0, 0]);
  };
  const lollipop = (g, x, z, color, h = 1.7) => { put(g, ROD, stuff(0xf3efe4), [x, h / 2, z], [0.03, h, 0.03]); for (let k = 0; k < 4; k++) put(g, ROD, stuff(k % 2 ? 0xf6efe2 : color, 0.25), [x, h + 0.2, z + k * 0.001], [0.36 - k * 0.085, 0.1 + k * 0.012, 0.36 - k * 0.085], [Math.PI / 2, 0, 0]); };
  const cake = (g, x, y, z, s = 1) => {
    const c = group(g, x, y, z);
    c.scale.setScalar(s);
    [[0.42, 0xf6e9d8], [0.31, 0xe58fa6], [0.2, 0xf6e9d8]].forEach(([r, color], k) => {
      put(c, ROD, stuff(color, 0.55), [0, 0.13 + k * 0.25, 0], [r, 0.25, r]);
      for (let i = 0; i < 12 - k * 3; i++) { const a = i / (12 - k * 3) * 6.283; put(c, BALL, stuff(k % 2 ? 0xffffff : 0xb32c3a, 0.35), [Math.cos(a) * r * 0.92, 0.27 + k * 0.25, Math.sin(a) * r * 0.92], [0.035]); }
    });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; put(c, ROD, stuff([0x2b62b4, 0xe2b11f, 0x2f8f4e][i % 3]), [Math.cos(a) * 0.11, 0.83, Math.sin(a) * 0.11], [0.014, 0.16, 0.014]); put(c, BALL, stuff(0xffc04a, 0.5, 0, 2.5), [Math.cos(a) * 0.11, 0.94, Math.sin(a) * 0.11], [0.018, 0.035, 0.018]); }
  };
  const chest = (g, x, z, turn) => {
    const s = group(g, x, 0, z, turn);
    crate(s, timber(0x6b4426), [0, 0.24, 0], [0.95, 0.48, 0.6]);
    crate(s, timber(0x6b4426), [0, 0.72, -0.36], [0.95, 0.5, 0.14], [-0.35, 0, 0]);
    for (const a of [-0.36, 0.36]) crate(s, stuff(0xc9952c, 0.35, 0.9), [a, 0.25, 0.01], [0.07, 0.5, 0.63]);
    put(s, PILE, stuff(0xe0ab3a, 0.3, 0.9), [0, 0.44, 0], [0.42, 0.2, 0.26]);
    for (let i = 0; i < 14; i++) put(s, ROD, stuff(0xedbd4c, 0.25, 0.9), [(i * 37 % 20 - 10) * 0.035, 0.58 + (i * 13 % 7) * 0.008, (i * 23 % 11 - 5) * 0.035], [0.055, 0.014, 0.055], [i % 3 * 0.5, 0, i % 4 * 0.4]);
  };
  const armour = (g, x, z, turn) => {
    const s = group(g, x, 0, z, turn), m = stuff(0xa5adb3, 0.28, 0.95), d = stuff(0x5d666d, 0.35, 0.9);
    crate(s, stuff(0x55504a), [0, 0.07, 0], [0.7, 0.14, 0.6]);
    for (const a of [-0.13, 0.13]) { put(s, ROD, m, [a, 0.5, 0], [0.085, 0.72, 0.09]); crate(s, d, [a, 0.19, 0.07], [0.15, 0.1, 0.32]); put(s, BALL, d, [a, 0.56, 0.06], [0.09]); }
    put(s, BALL, m, [0, 1.16, 0], [0.27, 0.36, 0.2]);
    for (const a of [-0.34, 0.34]) { put(s, BALL, d, [a, 1.36, 0], [0.13]); put(s, ROD, m, [a * 1.05, 1.08, 0.02], [0.065, 0.5, 0.065]); put(s, BALL, d, [a * 1.05, 0.8, 0.04], [0.08]); }
    put(s, ROD, m, [0, 1.66, 0], [0.14, 0.24, 0.15]);
    put(s, BALL, m, [0, 1.77, 0], [0.14, 0.12, 0.15]);
    crate(s, stuff(0x15181b), [0, 1.69, 0.145], [0.2, 0.03, 0.02]);
    put(s, SPIKE, stuff(0x9c2a2a), [0, 1.97, -0.03], [0.05, 0.3, 0.05]);
    put(s, ROD, timber(0x6b4426), [0.42, 1.1, 0.14], [0.02, 2.1, 0.02]);
    put(s, SPIKE, m, [0.42, 2.25, 0.14], [0.06, 0.26, 0.03]);
  };
  const banner = (g, x, y, z, turn, color, w = 0.8, h = 1.5) => { const s = group(g, x, y, z, turn); crate(s, stuff(color, 0.9), [0, -h / 2, 0], [w, h, 0.03]); crate(s, stuff(0xd9a93b, 0.5), [0, -h + 0.06, 0.012], [w, 0.08, 0.03]); put(s, BALL, stuff(0xd9a93b, 0.5), [0, -h * 0.45, 0.02], [w * 0.22, w * 0.28, 0.03]); put(s, ROD, timber(), [0, 0.02, 0], [0.03, w + 0.2, 0.03], [0, 0, Math.PI / 2]); };
  const pipe = (g, a, b, r, m) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = d.length(), p = put(g, ROD, m, a.map((v, i) => (v + b[i]) / 2), [r, long, r]); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };

  const ROOM_LOOKS = [
    { wall: ['bricks', 0x77726a, 0x56524c], floor: ['plain', 0x6f6a62], glow: 0xffd9a0, things(g) {
      barrel(g, 3.95, 1.1); barrel(g, 3.9, 1.85); barrel(g, 3.95, 1.45, 0.9); barrel(g, -4, 4.6); barrel(g, -3.3, 5);
      shelf(g, -4.2, 1.7, Math.PI / 2, jars([0x8c2f2a, 0x9a7a2a, 0x54733a]));
      crate(g, timber(0xa07c50), [3.8, 0.3, 3.9], [0.8, 0.6, 0.8], [0, 0.3, 0]); crate(g, timber(0x8c6a42), [3.9, 0.85, 4], [0.6, 0.5, 0.6], [0, -0.2, 0]);
    } },
    { wall: ['tiles', 0xbfd3d8, 0xcfe0e2], floor: ['tiles', 0x8d979b, 0xc7cccb], glow: 0xfff3dd, things(g) {
      for (let i = 0; i < 3; i++) washer(g, -4.1, 1 + i * 0.84, Math.PI / 2); washer(g, 4.1, 4.9, -Math.PI / 2);
      put(g, ROD, stuff(0xd9d4c6), [4.1, 2.35, 2.2], [0.012, 3.6, 0.012], [Math.PI / 2, 0, 0]);
      [0xc4473f, 0xf0ead8, 0x3f6fa8, 0xe0b03c].forEach((c, i) => { crate(g, stuff(c, 0.9), [4.1, 1.98, 0.9 + i * 0.8], [0.03, 0.7, 0.44]); for (const s of [-1, 1]) crate(g, stuff(c, 0.9), [4.1, 2.18, 0.9 + i * 0.8 + s * 0.28], [0.03, 0.3, 0.2], [s * 0.5, 0, 0]); });
      put(g, lathe([[0, 0], [0.3, 0], [0.38, 0.45], [0.34, 0.45], [0.28, 0.06], [0, 0.06]], 26), stuff(0xc59a5d, 0.9), [3.9, 0, 3.4]); put(g, PILE, stuff(0xe8e4da, 0.95), [3.9, 0.36, 3.4], [0.33, 0.22, 0.33]);
    } },
    { wall: ['bricks', 0x7a3f32, 0x4c3a34], floor: ['plain', 0x57534e], glow: 0xff9a4a, things(g) {
      const red = stuff(0xa33a2b, 0.45, 0.3), cu = stuff(0xb8703c, 0.3, 0.9);
      put(g, ROD, red, [-3.9, 1.15, 1.6], [0.55, 1.9, 0.55]); put(g, BALL, red, [-3.9, 2.1, 1.6], [0.55, 0.3, 0.55]); crate(g, stuff(0x2d2b2a, 0.6, 0.5), [-3.5, 0.6, 1.9], [0.5, 0.44, 0.5], [0, 0.6, 0]); put(g, BALL, stuff(0xff8a2a, 0.5, 0, 2.2), [-3.28, 0.6, 2.05], [0.13]);
      for (const z of [1.3, 1.9]) pipe(g, [-3.9, 2.2, z], [-3.9, 3.5, z], 0.07, cu); pipe(g, [-3.9, 3.4, 1.3], [4.2, 3.4, 1.3], 0.07, cu);
      for (const x of [3.9, 4.15]) pipe(g, [x, 0, 1.3], [x, 3.4, 1.3], 0.06, cu); put(g, RING, red, [3.9, 1.3, 1.42], [0.17, 0.17, 0.3]); pipe(g, [4.2, 0.6, 1.3], [4.2, 0.6, 6], 0.09, cu);
      put(g, ROD, stuff(0xf2efe6, 0.3), [-3.4, 1.7, 1.95], [0.13, 0.05, 0.13], [Math.PI / 2, 0, -0.7]);
      put(g, PILE, stuff(0x1f1e1e, 0.95), [3.8, 0, 3.6], [0.7, 0.45, 0.8]);
    } },
    { wall: ['plain', 0xe2d5b4], floor: ['tiles', 0xb5784f, 0xa86c45], glow: 0xffe9bf, things(g) {
      shelf(g, -4.2, 1.7, Math.PI / 2, jars([0xb3302a, 0xd98f2a, 0x6d8f3a, 0x8a3c6a])); shelf(g, 4.2, 1.9, -Math.PI / 2, jars([0xd9b23a, 0xa63a2e, 0x4b6f3c])); shelf(g, -4.2, 4, Math.PI / 2, jars([0xe7ddc4, 0x8a4b2a, 0xb3302a]));
      for (const [x, z, r] of [[3.7, 3.9, 0.42], [3.9, 4.7, 0.38]]) { put(g, BALL, stuff(0xc9b48c, 0.95), [x, r * 0.9, z], [r, r * 1.05, r * 0.85]); put(g, ROD, stuff(0xb39d74, 0.95), [x, r * 1.95, z], [r * 0.3, 0.16, r * 0.3]); }
      for (let i = 0; i < 6; i++) put(g, BALL, stuff(i % 2 ? 0xc4803a : 0xe3d6c2, 0.5), [3.3, 2.9 - i * 0.14, 0.75 + (i % 2) * 0.07], [0.075]);
    } },
    { wall: ['stripes', 0x2f5044, 0x35594c], floor: ['planks', 0x8a5a34], glow: 0xffdca0, things(g) {
      for (const [x, z] of [[-4.2, 1.4], [-4.2, 3.4], [-4.2, 5.4], [4.2, 1.4], [4.2, 5]]) shelf(g, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, books, 0x5b3a22);
      const s = group(g, 3.8, 0, 3.1, -0.9), m = stuff(0x7a2f2c, 0.75); crate(s, m, [0, 0.32, 0], [0.85, 0.34, 0.8]); crate(s, m, [0, 0.72, -0.34], [0.85, 0.9, 0.2], [-0.15, 0, 0]); for (const a of [-0.42, 0.42]) crate(s, m, [a, 0.45, 0], [0.18, 0.55, 0.8]);
      put(g, BALL, stuff(0x3f7f95, 0.4), [-3.5, 1.1, 2.4], [0.24]); put(g, RING, stuff(0xb98d3a, 0.3, 0.9), [-3.5, 1.1, 2.4], [0.28]); put(g, ROD, timber(0x5b3a22), [-3.5, 0.42, 2.4], [0.04, 0.84, 0.04]); put(g, ROD, timber(0x5b3a22), [-3.5, 0.03, 2.4], [0.2, 0.06, 0.2]);
    } },
    { wall: ['stripes', 0xe9d28c, 0xf0dc9f], floor: ['planks', 0xb98a5a], glow: 0xfff0cf, things(g) {
      const c = [0xc9302c, 0x2b62b4, 0xe2b11f, 0x2f8f4e];
      for (let i = 0; i < 9; i++) crate(g, stuff(c[i % 4], 0.5), [i < 4 ? -3.95 : i < 7 ? -3.9 : -3.95, 0.22 + (i < 4 ? 0 : i < 7 ? 0.44 : 0.88), 0.9 + (i % (i < 4 ? 4 : 3)) * 0.47 + (i < 4 ? 0 : 0.2)], [0.43, 0.43, 0.43], [0, i * 0.3 % 0.3, 0]);
      put(g, BALL, stuff(0xc9302c, 0.35), [3.8, 0.4, 1.4], [0.4]); put(g, ROD, stuff(0xf3efe4, 0.35), [3.8, 0.4, 1.4], [0.405, 0.16, 0.405], [0.4, 0, 0.3]);
      const s = group(g, 3.85, 0, 2.8, -1.2), w = timber(0xb07a45); for (const a of [-0.2, 0.2]) put(s, RING, w, [a, 0.72, 0], [0.72, 0.72, 0.4], [0, Math.PI / 2, 0]).scale.y = 0.72;
      s.clear(); put(s, BALL, w, [0, 0.75, 0], [0.24, 0.24, 0.45]); crate(s, w, [0, 1.15, 0.42], [0.18, 0.66, 0.24], [0.5, 0, 0]); crate(s, w, [0, 1.42, 0.64], [0.17, 0.2, 0.4], [0.35, 0, 0]); for (const a of [-0.16, 0.16]) { for (const b of [-0.28, 0.28]) put(s, ROD, w, [a, 0.38, b], [0.045, 0.66, 0.045], [b * 0.5, 0, 0]); crate(s, stuff(0xb3302a), [a, 0.06, 0], [0.07, 0.08, 1.3]); } crate(s, stuff(0xb3302a), [0, 0.98, -0.02], [0.4, 0.1, 0.36]); crate(s, stuff(0x3a2a1e, 0.95), [0, 1.3, 0.26], [0.08, 0.6, 0.14], [0.5, 0, 0]);
      for (let i = 0; i < 5; i++) put(g, RING, stuff(c[i % 4], 0.4), [-3.7, 0.06 + i * 0.1, 4.2], [0.34 - i * 0.05, 0.34 - i * 0.05, 0.5], [Math.PI / 2, 0, 0]);
    } },
    { wall: ['tiles', 0x8cc4cc, 0x9bd0d6], floor: ['tiles', 0xd9dcd4, 0xe6e8e0], glow: 0xe2fbff, things(g) {
      for (const s of [-1, 1]) { crate(g, stuff(0x2f93b0, 0.06, 0.15), [s * 3.95, 0.06, 2.9], [1, 0.1, 5]); crate(g, stuff(0xeeeeea, 0.5), [s * 3.4, 0.08, 2.9], [0.14, 0.16, 5.1]); }
      for (const z of [2.2, 2.7]) { pipe(g, [3.4, 0.1, z], [3.4, 1, z], 0.025, stuff(0xc9d0d4, 0.15, 1)); pipe(g, [3.4, 1, z], [3.85, 0.9, z], 0.025, stuff(0xc9d0d4, 0.15, 1)); }
      put(g, new THREE.TorusGeometry(0.3, 0.09, 10, 28), stuff(0xe8632c, 0.5), [-4.38, 1.9, 2], [1], [0, Math.PI / 2, 0]);
      put(g, new THREE.TorusGeometry(0.34, 0.13, 10, 26), stuff(0xe7b62e, 0.3), [3.95, 0.2, 1.3], [1], [Math.PI / 2, 0, 0]); put(g, BALL, stuff(0xd9443a, 0.3), [-3.95, 0.32, 1.4], [0.24]);
    } },
    { wall: ['plain', 0x9cc6da], floor: ['plain', 0xd6e6ee], glow: 0xcdeeff, things(g) {
      for (const [x, z, h] of [[-3.9, 1, 2.1], [-3.5, 1.7, 1.2], [-4.1, 2.4, 1.6], [4, 1.1, 1.7], [3.7, 1.9, 1], [4.1, 4.7, 2]]) put(g, SPIKE, glassy(0xa9dcf2, 0.82), [x, h / 2, z], [0.34, h, 0.34], [0, x, 0.04]);
      for (const [x, z, r] of [[-3.9, 3.9, 0.8], [3.9, 3, 0.7]]) put(g, PILE, stuff(0xf3f8fb, 0.95), [x, 0, z], [r, r * 0.6, r]);
      for (let i = 0; i < 16; i++) put(g, SPIKE, glassy(0xc4e8f6, 0.85), [(i % 2 ? 1 : -1) * (3.3 + i % 4 * 0.3), 3.6 - i % 3 * 0.1, 0.5 + i * 0.3], [0.06, 0.4 + i % 3 * 0.2, 0.06], [Math.PI, 0, 0]);
      for (const a of [0, 0.18]) crate(g, stuff(a ? 0x2b62b4 : 0xc9302c, 0.35), [4.28, 1, 3.9 + a], [0.04, 2, 0.11], [0, 0, 0.08]);
    } },
    { wall: ['bricks', 0x86827a, 0x5b5750], floor: ['tiles', 0x6e6a63, 0x7c776f], glow: 0xffb765, things(g) {
      for (const [x, z] of [[-3.95, 1.3], [3.95, 1.3], [-3.95, 4.2], [3.95, 4.2]]) armour(g, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
      for (const [x, z, c] of [[-4.42, 2.7, 0x8f2a2a], [4.42, 2.7, 0x274b7a], [-4.42, 5.6, 0x274b7a], [4.42, 5.6, 0x8f2a2a]]) banner(g, x, 3.2, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, c);
    } },
    { wall: ['stripes', 0xe9b3bd, 0xf4d3d6], floor: ['tiles', 0xf1ebe2, 0x8fc3bd], glow: 0xfff0e2, things(g) {
      lollipop(g, -3.7, 1, 0xd23a55); lollipop(g, -4.1, 1.6, 0x3f8fc4, 1.3); lollipop(g, 3.8, 1, 0xe0902c, 1.5); lollipop(g, 4.1, 1.7, 0x6aa84a, 1.9);
      for (const s of [-1, 1]) { crate(g, stuff(0xf3efe6, 0.4), [s * 4.05, 0.45, 3.6], [0.8, 0.9, 2.2]); crate(g, timber(0xc79a63), [s * 4.05, 0.93, 3.6], [0.9, 0.06, 2.3]); }
      cake(g, -4, 0.96, 3.3, 0.9); [0xd23a55, 0x6aa84a, 0xe0b03c, 0x6b4bb0].forEach((c, i) => { put(g, JAR, stuff(c, 0.2), [4, 0.96, 2.8 + i * 0.45], [0.15]); put(g, ROD, stuff(0xd8dde0, 0.2, 0.9), [4, 1.3, 2.8 + i * 0.45], [0.13, 0.05, 0.13]); });
    } },
    { wall: ['tiles', 0x8e979e, 0x99a2a9], floor: ['plain', 0x59636b], glow: 0xe5f1ff, things(g) {
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { crate(g, stuff(0xa4adb4, 0.35, 0.85), [s * 4.35, 0.42 + j * 0.56, 0.9 + i * 0.62], [0.24, 0.52, 0.58]); put(g, ROD, stuff(0xc79a3c, 0.3, 0.9), [s * 4.21, 0.42 + j * 0.56, 0.9 + i * 0.62], [0.045, 0.05, 0.045], [0, 0, Math.PI / 2]); }
      for (let i = 0; i < 10; i++) crate(g, stuff(i % 3 ? 0x6f9a6a : 0x7fa878, 0.9), [3.6 + i % 2 * 0.3, 0.06 + Math.floor(i / 4) * 0.12, 1 + (i % 4 >> 1) * 0.45], [0.27, 0.11, 0.4]);
    } },
    { wall: ['stripes', 0x7d1f2b, 0x8a2833], floor: ['planks', 0x6e3f22], glow: 0xffd070, things(g) {
      chest(g, -3.9, 1.3, 1.2); chest(g, 3.9, 1.4, -1.2); chest(g, -3.9, 4.5, 1.8);
      for (const [x, z, r] of [[-3.6, 2.4, 0.7], [3.9, 2.7, 0.9]]) { put(g, PILE, stuff(0xd9a233, 0.34, 0.9), [x, 0, z], [r, r * 0.55, r]); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = r * Math.sqrt(i / 22); put(g, ROD, stuff(0xedbd4c, 0.25, 0.9), [x + Math.cos(a) * d, r * 0.55 * Math.sqrt(1 - i / 23) + 0.02, z + Math.sin(a) * d], [0.06, 0.015, 0.06], [i % 3 * 0.4, 0, i % 5 * 0.25]); } }
      put(g, VASE, stuff(0x2f5f8f, 0.2), [3.7, 0, 4.2], [1.3]); put(g, VASE, stuff(0xe3ded0, 0.25), [4.1, 0, 4.8], [1.6]);
    } },
  ];

  // ---- what one hits with. They point to -z, held at the origin. ----
  const GLOVE = 0xa8282a;

  return { css, FINE, BROAD, STREAKS, picture, weather, block, stuff, glassy, timber, ROOM_W, ROOM_L, group, RING, crate, bake,
    cake, pipe, ROOM_LOOKS, GLOVE };
});
