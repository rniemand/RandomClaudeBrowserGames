// Kit: fur, straw, timber, planks, metal and glass, rods and lathe shapes, and the bodies of beasts and birds. Made for The Last Straw, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('last-straw', () => {
  // ---- noise that repeats without seams, from 0 to 1 ----
  const GRAIN = 256, { cloudy, pixels } = grainOf(GRAIN);
  const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 6, 12), STREAKS = cloudy(4, 64, 3, 13);

  // ---- surfaces. They are shared: never change one, clone it ----
  const grainMap = once(() => pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 2 }));
  const woodMap = once(() => pixels(i => { const v = 0.55 + STREAKS[i] * 0.3 + BROAD[i] * 0.15; return [v, v * 0.97, v * 0.93]; }, { repeat: 1 }));
  // Upright boards with a dark gap between them.
  const boardMap = once(() => pixels((i, x, y) => { const k = x % 32, v = (k < 2 ? 0.32 : 0.72 + (Math.floor(x / 32) * 37 % 11) / 11 * 0.2) + STREAKS[x * GRAIN + y] * 0.16; return [v, v, v]; }, { repeat: 1 }));
  const plain = (color, roughness = 0.6) => keep(`plain${color},${roughness}`, () => standard({ color, roughness }));
  const fur = color => keep(`fur${color}`, () => standard({ color, bumpMap: grainMap(), bumpScale: 2.5, roughness: 0.95 }));
  const metal = (color = 0xb9bec4, roughness = 0.3) => keep(`metal${color},${roughness}`, () => standard({ color, roughness, metalness: 0.9 }));
  const timber = color => keep(`wood${color}`, () => standard({ color, map: woodMap(), roughness: 0.85 }));
  const planks = (color, u = 1, v = 1) => keep(`planks${color},${u},${v}`, () => { const map = boardMap().clone(); map.repeat.set(u, v); return standard({ color, map, roughness: 0.85 }); });
  const lamp = (color, glow = 1.2) => keep(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4 }));
  const glassy = (color, opacity = 0.35) => keep(`glass${color},${opacity}`, () => standard({ color, roughness: 0.05, transparent: true, opacity, depthWrite: false }));

  const group = (...inside) => { const g = new THREE.Group(); if (inside.length) g.add(...inside); return g; };
  const RING = new THREE.TorusGeometry(1, 0.16, 10, 28), PILL = new THREE.CapsuleGeometry(0.5, 1, 6, 14), ROUND = new THREE.SphereGeometry(1, 28, 20), TUBE = new THREE.CylinderGeometry(1, 1, 1, 28), TAPER = new THREE.CylinderGeometry(0.7, 1, 1, 20), SOFT = new THREE.RoundedBoxGeometry(1, 1, 1, 3, 0.1);
  const BLACK = 0x1c1917, PI = Math.PI;

  // Joins everything that stands still and is made of the same stuff, so that it draws at once.
  const along4 = new THREE.Matrix4();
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
    root.add(...out);
    return root;
  }
  // A rod from one point to another.
  const from3 = new THREE.Vector3(), to3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function rod(parent, paintwork, a, b, thick, end = thick) {
    from3.set(...a);
    to3.set(...b).sub(from3);
    const long = to3.length(), m = put(parent, thick === end ? TUBE : new THREE.CylinderGeometry(end / thick, 1, 1, 16), paintwork, [0, 0, 0], [thick, long, thick]);
    m.quaternion.setFromUnitVectors(UP, to3.normalize());
    m.position.copy(from3).addScaledVector(to3, long / 2);
    return m;
  }
  const spun = (points, paintwork, parts = 28) => { const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), parts), paintwork); m.castShadow = m.receiveShadow = true; return m; };

  // ---- animals ----
  function eyes(head, x, y, z, r, white = false) {
    for (const s of [-1, 1]) {
      if (white) put(head, ROUND, plain(0xfffdf6, 0.25), [s * x, y, z - r * 0.35], [r * 1.5]);
      put(head, ROUND, plain(BLACK, 0.12), [s * x, y, z + (white ? r * 0.55 : 0)], [r]);
      put(head, ROUND, lamp(0xffffff, 0.8), [s * x - r * 0.3, y + r * 0.4, z + r * (white ? 1.35 : 0.8)], [r * 0.28]);
    }
  }

  // ---- tools ----
  const SLEEVE = 0x3f6f9f, SKIN = 0xe9b48d, GLOVE = 0xd08b3a;
  function hand(parent, [x, y, z], side = 1, turn = [0, 0, 0]) {
    const h = group(), glove = fur(GLOVE);
    h.position.set(x, y, z);
    h.rotation.set(...turn);
    put(h, ROUND, glove, [0, 0, 0], [0.055, 0.042, 0.065]);
    for (let i = 0; i < 4; i++) put(h, PILL, glove, [(i - 1.5) * 0.026, -0.008 - Math.abs(i - 1.5) * 0.003, -0.075], [0.026, 0.032, 0.026], [PI / 2 + 0.35, 0, 0]);
    put(h, PILL, glove, [-side * 0.062, -0.005, -0.02], [0.028, 0.026, 0.028], [PI / 2, 0, side * 0.7]);
    rod(h, fur(SLEEVE), [0, 0, 0.055], [side * 0.05, -0.09, 0.42], 0.05, 0.075);
    put(h, TUBE, fur(0xf0e2c4), [0, -0.004, 0.065], [0.055, 0.035, 0.055], [PI / 2, 0, 0]);
    parent.add(h);
  }

  return { GRAIN, pixels, FINE, BROAD, STREAKS, plain, fur, metal, timber, planks, lamp, glassy, group, RING, PILL, ROUND, TUBE,
    TAPER, SOFT, BLACK, PI, bake, from3, to3, UP, rod, spun, eyes, hand };
});
