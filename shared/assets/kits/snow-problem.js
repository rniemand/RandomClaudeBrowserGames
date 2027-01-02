// Kit: worn paint, rubber, snow, boards, bricks and glass, and how to make wheels, plow blades, signs and snowy roofs. Made for Snow Problem, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('snow-problem', () => {
  // ---- noise that repeats without seams, from 0 to 1 ----
  const GRAIN = 256, { cloudy, pixels } = grainOf(GRAIN);
  const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 6, 12), STREAKS = cloudy(4, 64, 3, 13);

  // ---- surfaces. Textures repeat by the metre, see fix() in models.js. They are shared: never change one, clone it. ----
  const grey = (list, options) => pixels(i => [list[i], list[i], list[i]], { data: true, ...options });
  const grainMap = once(() => grey(FINE, { repeat: 1.4 }));
  const streakMap = once(() => grey(STREAKS, { repeat: 0.9 }));
  const paintMap = once(() => pixels(i => { const v = 0.84 + BROAD[i] * 0.1 + FINE[i] * 0.06; return [v, v, v]; }, { repeat: 0.5 }));
  const roughMap = once(() => pixels(i => [0, 0.45 + BROAD[i] * 0.35, 1], { data: true, repeat: 0.6 }));
  const woodMap = once(() => pixels(i => { const v = STREAKS[i] * 0.5 + BROAD[i] * 0.3; return [0.5 + v * 0.45, 0.48 + v * 0.44, 0.45 + v * 0.42]; }, { repeat: 0.9 }));

  const worn = (color, roughness = 0.5) => keep(`worn${color},${roughness}`, () => standard({ color, map: paintMap(), roughness, metalness: 0.1, bumpMap: grainMap(), bumpScale: 0.25 }));
  const steel = (color = 0xa9afb5) => keep(`steel${color}`, () => standard({ color, roughnessMap: roughMap(), roughness: 0.75, metalness: 0.95 }));
  const timber = (color = 0xa58d72) => keep(`wood${color}`, () => standard({ color, map: woodMap(), bumpMap: streakMap(), roughness: 0.85 }));
  const plaster = color => keep(`plaster${color}`, () => standard({ color, map: paintMap(), bumpMap: grainMap(), bumpScale: 1, roughness: 0.95 }));
  const cloth = color => keep(`cloth${color}`, () => standard({ color, bumpMap: grainMap(), bumpScale: 1.6, roughness: 0.95 }));
  const rubber = (color = 0x1a1b1d) => keep(`rubber${color}`, () => standard({ color, roughness: 0.88 }));
  const plain = (color, roughness = 0.45) => keep(`plain${color},${roughness}`, () => standard({ color, roughness, side: THREE.DoubleSide }));
  const glass = () => keep('glass', () => standard({ color: 0x17222b, roughness: 0.08, metalness: 0.6 }));
  const lamp = (color, glow = 1.6) => keep(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4 }));
  const drift = once(() => standard({ color: 0xeef3fa, bumpMap: grainMap(), bumpScale: 1.2, roughness: 0.95 }));
  const hazard = once(() => standard({ roughness: 0.6, map: canvasTexture(128, 128, c => {
    c.fillStyle = '#d39f1c';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#1c1c1b';
    for (let i = -1; i < 2; i++) {
      c.beginPath();
      c.moveTo(i * 128, 128);
      c.lineTo(i * 128 + 64, 128);
      c.lineTo(i * 128 + 192, 0);
      c.lineTo(i * 128 + 128, 0);
      c.fill();
    }
  }, { repeat: 1.4 }) }));

  const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent?.add(g);
    return g;
  };
  const NUT = new THREE.CylinderGeometry(1, 1, 1, 6), FAT = new THREE.CapsuleGeometry(1, 1, 5, 12), RING = new THREE.TorusGeometry(1, 0.14, 8, 24);

  // Like put() in shared/scene.js, but boxes and rods keep their pictures' size in metres, and share their shapes.
  const shapes = new Map();
  function fix(parent, shape, material, at, size = [1], turn) {
    if (shape !== BOX && shape !== ROD) return put(parent, shape, material, at, size, turn);
    const [w, h = w, d = w] = size.map(v => Math.round(v * 1000) / 1000), key = [shape === BOX, w, h, d].join();
    if (!shapes.has(key)) {
      const small = Math.min(w, h, d);
      // Soft edges only where somebody could come close enough to see them.
      const g = shape === ROD ? new THREE.CylinderGeometry(w, w, h, w < 0.05 ? 8 : 18).scale(1, 1, d / w) : small > 0.03 && Math.max(w, h, d) < 9 ? new THREE.RoundedBoxGeometry(w, h, d, 1, Math.min(small * 0.2, 0.05)) : new THREE.BoxGeometry(w, h, d);
      const { position: p, normal: n, uv } = g.attributes;
      for (let i = 0; i < uv.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
        const [a, b] = shape === ROD ? (ny > 0.9 ? [x, z] : [uv.getX(i) * w * 6.283, y]) : nx > ny && nx > nz ? [z, y] : ny > nz ? [x, z] : [x, y];
        uv.setXY(i, a, b);
      }
      shapes.set(key, g);
    }
    return put(parent, shapes.get(key), material, at, [1], turn);
  }
  const along = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // A rod from one point to another.
  function strut(parent, material, a, b, r, shape = ROD) {
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = along.length(), mid = a.map((v, i) => (v + b[i]) / 2);
    const m = shape === ROD ? fix(parent, ROD, material, mid, [r, long, r]) : put(parent, new THREE.CapsuleGeometry(r, long, 5, 12), material, mid);
    m.quaternion.setFromUnitVectors(UP, along.normalize());
    return m;
  }
  // A round thing from its outline: [radius, height] from the bottom up.
  // A flat outline made `deep` thick along z.
  const slab = (points, deep) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2);

  // Joins everything in a group that shares a material, whatever groups it is in, so that detail costs little to draw.
  function bake(root) {
    root.updateMatrixWorld(true);
    const back = root.matrixWorld.clone().invert(), kinds = new Map();
    root.traverse(m => { if (m.isMesh) { const key = `${m.material.uuid}${m.castShadow}`; kinds.set(key, [...(kinds.get(key) ?? []), m]); } });
    const out = [...kinds.values()].map(list => {
      const all = THREE.mergeGeometries(list.map(m => {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
        return g.applyMatrix4(along4.multiplyMatrices(back, m.matrixWorld));
      }));
      const mesh = new THREE.Mesh(all, list[0].material);
      mesh.castShadow = list[0].castShadow;
      mesh.receiveShadow = !list[0].material.transparent;
      return mesh;
    });
    root.clear();
    if (out.length) root.add(...out);
    return root;
  }
  const along4 = new THREE.Matrix4();

  // A board with words, `w` wide, facing +z.
  function sign(parent, lines, w, h, back, ink, at, turn) {
    const map = canvasTexture(512, Math.round(512 * h / w), (c, cw, ch) => {
      c.fillStyle = back;
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = c.fillStyle = ink;
      c.lineWidth = 6;
      c.strokeRect(10, 10, cw - 20, ch - 20);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      let size = ch * 0.7 / lines.length;
      const font = () => { c.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`; };
      font();
      size *= Math.min(1, (cw - 70) / Math.max(...lines.map(l => c.measureText(l).width)));
      font();
      lines.forEach((l, i) => c.fillText(l, cw / 2, ch * (0.53 + (i - (lines.length - 1) / 2) * 0.4)));
    });
    return put(parent, new THREE.PlaneGeometry(w, h), standard({ map, roughness: 0.55 }), at, [1], turn);
  }

  // ---- people. Hoods, scarves and goggles: no faces to be seen ----
  const COATS = [0xb5342c, 0x2c5f94, 0x3f7a4c, 0xc08a25, 0x6b4a86, 0x2b8088];

  // ---- what clears the snow ----
  const TYRE = lathe([[0.62, -0.5], [0.95, -0.5], [1, -0.4], [1, 0.4], [0.95, 0.5], [0.62, 0.5]], 26).rotateZ(Math.PI / 2);
  const HUB = lathe([[0, -0.3], [0.25, -0.34], [0.3, -0.2], [0.64, -0.44], [0.64, 0.44], [0.3, 0.2], [0.25, 0.34], [0, 0.3]], 18).rotateZ(Math.PI / 2);
  // A bent plate, `w` wide and `h` high, hollow towards -z.
  function plate(w, h, bend = 0.3) {
    const back = [], front = [], n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n, z = Math.cos((t - 0.38) * 2.3) * bend * h;
      back.push([z, t * h]);
      front.unshift([z - 0.03 * h - 0.008, t * h]);
    }
    // The outline is drawn along x, so turn it round to run across.
    return slab([...back, ...front], w).rotateY(-Math.PI / 2).translate(0, 0, -bend * h * 0.9);
  }
  // The heap in front of the blade, 1 wide, 1 high and 1 deep when full.
  const HEAP = (() => {
    const g = new THREE.SphereGeometry(0.5, 30, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (Math.sin(x * 21 + y * 9) + Math.sin(z * 17 - x * 11) + Math.sin(y * 23 + z * 7)) * 0.045;
      // Blunt at the ends, as wide as the blade.
      p.setXYZ(i, Math.sign(x) * (Math.abs(x) * 2) ** 0.6 / 2 * k, Math.max(0, y * 2 * k), z * k * 1.3);
    }
    g.computeVertexNormals();
    return g;
  })();

  // How one sees from each machine: how high the eyes are, how far back, and how far down they look.
  const VIEWS = [
    [1.5, 0.5, -0.46], [1.52, 0.5, -0.44], [1.58, 0.55, -0.42], [1.95, 0.6, -0.38], [2.15, 0.35, -0.27],
    [3.1, 0.3, -0.3], [4.3, 0.9, -0.36], [3.7, 0.2, -0.26], [5, 0.6, -0.27], [5.6, 0.6, -0.27],
  ];

  // ---- trees and buildings ----
  function pineShape(g, tall, bark = timber(0x6f5a48)) {
    fix(g, ROD, bark, [0, tall * 0.1, 0], [tall * 0.03, tall * 0.2, tall * 0.03]);
    for (let i = 0; i < 4; i++) {
      const r = tall * (0.25 - i * 0.05), y = tall * (0.27 + i * 0.2);
      put(g, SPIKE, cloth(0x24402f), [0, y, 0], [r, tall * 0.34, r], [0, i, 0]);
      put(g, SPIKE, drift(), [0, y + tall * 0.045, 0], [r * 0.8, tall * 0.27, r * 0.8], [0, i + 0.4, 0]);
    }
  }

  return { GRAIN, pixels, FINE, BROAD, grey, paintMap, worn, steel, timber, plaster, cloth, rubber, plain, glass, lamp, drift,
    hazard, group, NUT, FAT, RING, fix, strut, slab, bake, sign, COATS, TYRE, HUB, plate, HEAP, VIEWS, pineShape };
});
