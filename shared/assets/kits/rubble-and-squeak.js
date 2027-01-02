// Kit: clay, worn wood, metal and glass, edges worn by use (`worn`), and `assemble` for pieces of several materials. Made for Rubble and Squeak, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('rubble-and-squeak', () => {
  const mixed = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

  // ---- noise that repeats without seams, from 0 to 1 ----
  const GRAIN = 256, grain = grainOf(GRAIN, 0.55), { cloudy } = grain;
  const FINE = cloudy(32, 32, 3, 5), BROAD = cloudy(4, 4, 6, 6), STREAKS = cloudy(3, 64, 3, 7);

  const picture = (w, h, draw, options) => canvasTexture(w, h, draw, { sharp: 4, ...options });
  const pixels = (each, options) => grain.pixels(each, { sharp: 4, ...options });
  // Baked clay: pits and pale specks.
  const pit = i => smooth(0.7, 0.8, FINE[(i * 5 + 77) % FINE.length]), speck = i => smooth(0.8, 0.88, FINE[i]);
  const CLAY = pixels(i => 0.82 + BROAD[i] * 0.14 + FINE[i] * 0.08 - pit(i) * 0.26 + speck(i) * 0.08, { repeat: 1.7 });
  const CLAY_BUMP = pixels(i => 0.55 + FINE[i] * 0.35 - pit(i) * 0.5, { data: true, repeat: 1.7 });
  const WOOD = pixels((i, x, y) => { const v = 0.74 + STREAKS[i] * 0.2 + BROAD[i] * 0.1 - smooth(0.7, 0.8, STREAKS[(y * 3 % GRAIN) * GRAIN + x]) * 0.16; return [v, v * 0.97, v * 0.92]; }, { repeat: 0.7 });
  const WOOD_BUMP = pixels(i => STREAKS[i], { data: true, repeat: 0.7 });
  const GRIT = pixels(i => FINE[i] * 0.6 + BROAD[i] * 0.4, { data: true, repeat: 1 });

  // ---- materials ----
  // Everything one can pick up shares this pulse. `aGlow` is 1 for what is wanted and 2 for what you are aiming at.
  const PULSE = { value: 0 };
  const glowing = material => {
    material.onBeforeCompile = shader => {
      shader.uniforms.uPulse = PULSE;
      shader.vertexShader = `attribute float aGlow;\nvarying float vGlow;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      shader.fragmentShader = `uniform float uPulse;\nvarying float vGlow;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow > 1.5 ? vec3(0.34, 0.26, 0.08) : vec3(0.3, 0.17, 0.02) * vGlow * uPulse;');
    };
    material.customProgramCacheKey = () => 'glowing';
    return material;
  };
  const matter = (options = {}) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...options });
  const M = {
    clay: glowing(matter({ map: CLAY, bumpMap: CLAY_BUMP, bumpScale: 0.9, roughness: 0.93, vertexColors: true })),
    wood: glowing(matter({ map: WOOD, bumpMap: WOOD_BUMP, bumpScale: 1.4, roughness: 0.78, vertexColors: true })),
    metal: glowing(matter({ metalness: 1, roughness: 0.3, vertexColors: true, bumpMap: GRIT, bumpScale: 0.4 })),
    shiny: glowing(matter({ roughness: 0.28, vertexColors: true })),
    dull: glowing(matter({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide, bumpMap: GRIT, bumpScale: 1 })),
    glass: glowing(matter({ color: 0x27343a, roughness: 0.06, metalness: 0.4, emissive: 0xffb95a, emissiveIntensity: 0.12 })),
  };

  // ---- shapes ----
  const tint = (g, color) => {
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  // Pictures measured in metres, whichever way a face looks.
  const metric = g => {
    const p = g.attributes.position, m = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(m.getX(i)), y = Math.abs(m.getY(i)), z = Math.abs(m.getZ(i));
      uv.set(x > y && x > z ? [p.getZ(i), p.getY(i)] : y > z ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)], i * 2);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  };
  // A fourth part of `turn` is the order of the three turns.
  const placed = (g, at = [], turn = [], scale = []) => {
    const o = new THREE.Object3D();
    o.rotation.order = turn[3] ?? 'XYZ';
    pose(o, at, scale, turn);
    o.updateMatrix();
    const out = g.index ? g.toNonIndexed() : g.clone();
    return out.applyMatrix4(o.matrix);
  };
  // A box with its edges worn off, in 44 triangles. The worn edges are paler, the underside is darker.
  const worn = (w, h, d, b = 0.022) => {
    const pos = [], nor = [], col = [], X = w / 2, Y = h / 2, Z = d / 2;
    const face = (points, shade) => {
      const [p, q, r] = points.map(v => new THREE.Vector3(...v)), n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
      const mid = points.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
      if (n.x * mid[0] + n.y * mid[1] + n.z * mid[2] < 0) { n.negate(); points.reverse(); }
      for (let i = 1; i < points.length - 1; i++) for (const v of [points[0], points[i], points[i + 1]]) {
        pos.push(...v);
        nor.push(n.x, n.y, n.z);
        const c = shade * (v[1] < 0 ? 0.9 : 1);
        col.push(c, c, c);
      }
    };
    const S = [-1, 1];
    for (const s of S) {
      face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s * X, u * (Y - b), v * (Z - b)]), 0.94);
      face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), s * Y, v * (Z - b)]), 1);
      face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), v * (Y - b), s * Z]), 0.97);
      for (const t of S) {
        face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), s * (v ? Y : Y - b), t * (v ? Z - b : Z)]), 1.13);
        face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [s * (v ? X : X - b), u * (Y - b), t * (v ? Z - b : Z)]), 1.13);
        face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [s * (v ? X : X - b), t * (v ? Y - b : Y), u * (Z - b)]), 1.13);
        for (const r of S) face([[s * X, t * (Y - b), r * (Z - b)], [s * (X - b), t * Y, r * (Z - b)], [s * (X - b), t * (Y - b), r * Z]], 1.18);
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3));
    return metric(g);
  };
  const DOT = new THREE.SphereGeometry(1, 7, 5);

  return { mixed, GRAIN, FINE, BROAD, picture, pixels, pit, CLAY, CLAY_BUMP, WOOD, WOOD_BUMP, GRIT, PULSE, glowing, matter, M,
    tint, metric, placed, worn, DOT };
});
