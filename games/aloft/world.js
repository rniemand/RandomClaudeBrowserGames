// Everything three.js: tiles, buildings, sky, weather, the launch. Reads game state, never changes it.
const World = (() => {
  'use strict';
  const T = THREE,
    W = Math.sqrt(3),
    CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pos = (q, r) => [W * (q + r / 2), 1.5 * r];

  const canvas = document.getElementById('view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene();
  scene.fog = new T.Fog(0xffffff, 38, 100);
  const camera = new T.PerspectiveCamera(32, 1, 1, 400);
  camera.position.set(11, 10, 23);
  const orbit = new T.OrbitControls(camera, canvas);
  Object.assign(orbit, {
    enableDamping: true,
    minDistance: 9,
    maxDistance: 48,
    minPolarAngle: 0.25,
    maxPolarAngle: 1.75,
    enablePan: false,
  });
  const composer = new T.EffectComposer(
    renderer,
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }),
  );
  composer.addPass(new T.RenderPass(scene, camera));
  const bloom = new T.UnrealBloomPass(new T.Vector2(1, 1), 0.3, 0.5, 1);
  const bloomSize = bloom.setSize;
  bloom.setSize = (w, h) => bloomSize.call(bloom, w / 2, h / 2); // half size looks the same and costs a quarter
  composer.addPass(bloom);
  composer.addPass(new T.OutputPass());

  // Step quality down when frames run slow: sharpness, then bloom, then more sharpness.
  let quality = 0,
    sum = 0,
    seen = -60,
    before = 0; // the first 60 frames are start-up noise
  function pace(dt) {
    if (++seen <= 0) return;
    sum += dt;
    if (seen < 90) return;
    const mean = sum / seen;
    sum = 0;
    seen = -20;
    if (before && mean > before * 0.9) {
      quality--;
      seen = -Infinity;
      resize();
    } // no faster, so the browser is the limit: undo and stop
    else if (mean > 1 / 38 && quality < 3) {
      before = mean;
      quality++;
      resize();
    } else before = 0;
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      narrow = w <= 800;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [2, 1, 1, 0.75][quality]));
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = narrow ? 52 : 32;
    camera.setViewOffset(w, h, narrow ? 0 : 174, narrow ? h * 0.12 : 10, w, h); // centre the island beside the panel
  }
  addEventListener('resize', resize);
  resize();

  // ---- materials: vertex colours plus a per-vertex glow. glow > 0 lights up at night, glow < 0 always shines.
  const uNight = { value: 0 };
  function material(opts) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, ...opts });
    m.onBeforeCompile = s => {
      s.uniforms.uNight = uNight;
      s.vertexShader =
        'attribute float aGlow; varying float vGlow;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      s.fragmentShader =
        'uniform float uNight; varying float vGlow;\n' +
        s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * (vGlow < 0.0 ? -vGlow : vGlow * uNight);',
        );
    };
    return m;
  }
  const mat = material({}),
    brokenMat = material({ color: 0x59606b }),
    chargedMat = material({ emissive: 0x3aa0ff, emissiveIntensity: 0.15 }),
    ghostMat = material({ transparent: true, opacity: 0.5, depthWrite: false });

  // ---- geometry kit
  const col = new T.Color();
  function paint(g, color, glow = 0) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const n = g.attributes.position.count,
      c = new Float32Array(n * 3);
    col.set(color);
    for (let i = 0; i < n; i++) col.toArray(c, i * 3);
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('aGlow', new T.BufferAttribute(new Float32Array(n).fill(glow), 1));
    return g;
  }
  const box = (w, h, d, x, y, z, c, glow, ry = 0) =>
    paint(new T.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), c, glow);
  const cyl = (a, b, h, x, y, z, c, seg = 8, glow, ry = 0) =>
    paint(new T.CylinderGeometry(a, b, h, seg).rotateY(ry).translate(x, y + h / 2, z), c, glow);
  const ball = (r, x, y, z, c, glow, sy = 1, d = 1) =>
    paint(new T.IcosahedronGeometry(r, d).scale(1, sy, 1).translate(x, y, z), c, glow);
  const LAMP = '#ffc562';

  const spots = [
    [0, 0],
    ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos((i * Math.PI) / 3) * 0.54, Math.sin((i * Math.PI) / 3) * 0.54]),
  ];
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const tree = (x, y, z, s, c) => [
    cyl(0.03, 0.04, 0.12 * s, x, y, z, '#6b4a34', 5),
    cyl(0, 0.17 * s, 0.4 * s, x, y + 0.1 * s, z, c, 6),
  ];

  // Each builder returns geometry for level lv standing at height y. size grows about 1 per doubling of level.
  const make = {
    cottage(size, lv, R, y) {
      const out = [],
        n = Math.min(7, 2 + Math.floor(size));
      for (const [x, z] of spots
        .slice()
        .sort(() => R() - 0.5)
        .slice(0, n)) {
        const tall = lv >= 25,
          h = (0.2 + R() * 0.12) * (1 + size * 0.12) * (tall ? 1.2 + R() * size * 0.42 : 1),
          w = 0.27 + R() * 0.08,
          ry = R() * 0.5;
        out.push(
          box(w, h, w, x, y, z, pick(R, ['#f4e6cf', '#eeb48f', '#e08b6d', '#f2d28d', '#b5d0c4']), 0, ry),
        );
        if (tall) out.push(box(w * 0.7, 0.05, w * 0.7, x, y + h, z, '#3f6b70', 0, ry));
        else
          out.push(
            paint(
              new T.ConeGeometry(w * 0.86, 0.2, 4).rotateY(Math.PI / 4 + ry).translate(x, y + h + 0.1, z),
              pick(R, ['#c04a32', '#9a3d3a', '#2f6b70']),
            ),
          );
        for (let wy = 0.08; wy < h - 0.05; wy += 0.17)
          if (R() < 0.8) out.push(box(w + 0.015, 0.06, w * 0.55, x, y + wy, z, LAMP, 1.6, ry));
      }
      return out;
    },
    market(size, lv, R, y) {
      const out = [],
        n = Math.min(6, 2 + Math.floor(size));
      for (let i = 0; i < n; i++) {
        const [x, z] = spots[1 + i],
          a = pick(R, ['#d9482b', '#e0a52e', '#14807a', '#3d6fb0']);
        out.push(
          box(0.28, 0.12, 0.22, x, y, z, '#8a6446'),
          box(0.24, 0.03, 0.18, x, y + 0.12, z, pick(R, ['#e4b23a', '#7fae4f', '#cc5a3a'])),
        );
        for (let k = 0; k < 4; k++)
          out.push(box(0.09, 0.025, 0.32, x - 0.135 + k * 0.09, y + 0.3, z, k % 2 ? '#fff6e6' : a));
        out.push(
          box(0.02, 0.3, 0.02, x - 0.15, y, z - 0.13, '#5b4433'),
          box(0.02, 0.3, 0.02, x + 0.15, y, z + 0.13, '#5b4433'),
          box(0.06, 0.04, 0.06, x, y + 0.25, z, LAMP, 2),
        );
      }
      const h = 0.2 + size * 0.13;
      out.push(
        cyl(0.24, 0.28, h, 0, y, 0, '#f4e6cf', 8),
        cyl(0.29, 0.26, 0.05, 0, y + h * 0.55, 0, LAMP, 8, 1.4),
        cyl(0, 0.34, 0.24, 0, y + h, 0, '#c04a32', 8),
      );
      return out;
    },
    workshop(size, lv, R, y) {
      const out = [],
        h = 0.26 + size * 0.05;
      for (let i = 0; i < 3; i++) {
        const z = -0.36 + i * 0.36;
        out.push(box(0.9, h, 0.34, 0, y, z, '#a8573f'), box(0.92, 0.07, 0.2, 0, y + h * 0.4, z, LAMP, 1.5));
        const roof = new T.CylinderGeometry(0.2, 0.2, 0.9, 3)
          .rotateZ(Math.PI / 2)
          .translate(0, y + h + 0.06, z);
        out.push(paint(roof, '#4d6470'));
      }
      for (const [x, z, t] of chimneys(size, lv))
        out.push(
          cyl(0.05, 0.075, t, x, y, z, '#7b3f31', 7),
          cyl(0.062, 0.062, 0.05, x, y + t - 0.1, z, '#efe0cc', 7),
        );
      return out;
    },
    park(size, lv, R, y) {
      const out = [
        cyl(0.84, 0.84, 0.03, 0, y, 0, '#5fa65a', 6),
        cyl(0.3, 0.32, 0.07, 0, y + 0.02, 0, '#e6dcc8', 10),
        cyl(0.24, 0.24, 0.02, 0, y + 0.08, 0, '#5cb7cf', 10),
        cyl(0.03, 0.05, 0.25, 0, y + 0.05, 0, '#e6dcc8', 6),
        ball(0.06, 0, y + 0.33, 0, '#c9f1fb', 0.8),
      ];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + R() * 0.5;
        if (i < 3 + size) {
          const x = Math.cos(a) * 0.6,
            z = Math.sin(a) * 0.6;
          out.push(
            cyl(0.03, 0.04, 0.2, x, y, z, '#6b4a34', 5),
            ball(
              0.15 + R() * 0.06 + size * 0.008,
              x,
              y + 0.3,
              z,
              pick(R, ['#3f8f58', '#7bb661', '#f0a9b4', '#e8b84a']),
            ),
          );
        }
      }
      return out;
    },
    academy(size, lv, R, y) {
      const out = [
          cyl(0.8, 0.84, 0.06, 0, y, 0, '#ded3bf', 6),
          cyl(0.72, 0.76, 0.06, 0, y + 0.06, 0, '#efe6d5', 6),
        ],
        h = 0.4 + size * 0.06;
      out.push(
        cyl(0.4, 0.4, h, 0, y + 0.12, 0, '#d8cbb3', 10),
        cyl(0.41, 0.41, h * 0.5, 0, y + 0.2, 0, LAMP, 10, 1.2),
      );
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        out.push(cyl(0.04, 0.05, h, Math.cos(a) * 0.55, y + 0.12, Math.sin(a) * 0.55, '#fffaf0', 6));
      }
      out.push(
        cyl(0.64, 0.64, 0.07, 0, y + 0.12 + h, 0, '#fffaf0', 12),
        paint(
          new T.SphereGeometry(0.46, 12, 5, 0, 7, 0, Math.PI / 2).translate(0, y + 0.19 + h, 0),
          '#2f8f88',
        ),
        cyl(0, 0.05, 0.25, 0, y + 0.62 + h, 0, '#e0a52e', 6, 0.8),
      );
      return out;
    },
    sail(size, lv, R, y) {
      const h = sailH(size);
      return [
        cyl(0.4, 0.46, 0.1, 0, y, 0, '#ded3bf', 8),
        cyl(0.12, 0.27, h, 0, y + 0.05, 0, '#fbf3e4', 8),
        cyl(0.225, 0.24, 0.09, 0, y + h * 0.3, 0, LAMP, 8, 1.4),
        cyl(0, 0.2, 0.22, 0, y + h + 0.04, 0, '#c04a32', 8),
      ];
    },
    dock(size, lv, R, y) {
      const out = [
        box(0.3, 0.05, 1.3, 0.3, y + 0.08, 0, '#8a6446'),
        box(0.7, 0.05, 0.25, -0.1, y + 0.08, 0.3, '#8a6446'),
        box(0.34, 0.26 + size * 0.05, 0.4, 0.3, y + 0.13, -0.3, '#eeb48f'),
        box(0.36, 0.08, 0.3, 0.3, y + 0.22, -0.3, LAMP, 1.6),
        box(0.4, 0.05, 0.46, 0.3, y + 0.39 + size * 0.05, -0.3, '#2f6b70'),
      ];
      out.push(
        cyl(0.03, 0.05, 1.1 + size * 0.05, -0.35, y, 0.3, '#5b4433', 6),
        ball(0.05, -0.35, y + 1.15 + size * 0.05, 0.3, '#ff7a55', 2.5),
      );
      return out;
    },
    forge(size, lv, R, y) {
      const out = [
        cyl(0.76, 0.82, 0.12, 0, y, 0, '#46525e', 6),
        cyl(0.3, 0.42, 0.16, 0, y + 0.12, 0, '#2d3742', 6),
        cyl(0.22, 0.22, 0.02, 0, y + 0.28, 0, '#6fe3ff', 6, -1.5),
      ];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        out.push(
          cyl(0.05, 0.12, 0.9 + size * 0.07, Math.cos(a) * 0.6, y + 0.1, Math.sin(a) * 0.6, '#7d8d9a', 5),
          ball(0.07, Math.cos(a) * 0.6, y + 1.05 + size * 0.07, Math.sin(a) * 0.6, '#e0a52e', 0.8),
        );
      }
      return out;
    },
    spire(size, lv, R, y) {
      const h = 1.9 + size * 0.2;
      return [
        cyl(0.6, 0.74, 0.14, 0, y, 0, '#efe6d5', 8),
        cyl(0.44, 0.5, 0.14, 0, y + 0.14, 0, '#ded3bf', 8),
        cyl(0.12, 0.32, h, 0, y + 0.28, 0, '#fffaf0', 4),
        cyl(0, 0.125, 0.32, 0, y + 0.28 + h, 0, '#ffcf5a', 4, -0.7),
      ];
    },
  };
  const sizeOf = lv => Math.log2(lv + 1);
  const sailH = size => 0.85 + size * 0.11;
  const chimneys = (size, lv) =>
    [
      [0.33, -0.3],
      [-0.33, 0.3],
      [0.33, 0.3],
      [-0.33, -0.3],
    ]
      .slice(0, 1 + Math.min(3, Sim.steps(lv)))
      .map(([x, z], i) => [x, z, 0.7 + size * 0.07 - i * 0.08]);

  function tileGeometry(t, seed, flat) {
    const R = Sim.rng(seed + t.q * 131 + t.r * 7177),
      d = Sim.dist(t.q, t.r),
      out = [],
      built = !!t.b,
      water = t.t === 'pond';
    const grass = pick(
      R,
      water ? ['#dcc79a'] : t.t === 'forest' ? ['#5b9a55', '#64a35a'] : ['#8dbb62', '#96c26a', '#86b55f'],
    );
    out.push(cyl(0.985, 0.985, 0.16, 0, -0.16, 0, grass, 6), cyl(0.97, 0.9, 0.3, 0, -0.46, 0, '#a87b55', 6));
    if (!flat) {
      const depth = (5.6 - d) * 0.55 + R() * 0.9 + 0.3;
      out.push(
        cyl(
          0.93,
          0.45 + R() * 0.25,
          depth,
          0,
          -0.46 - depth,
          0,
          pick(R, ['#7d6a63', '#867268', '#75645f']),
          6,
        ),
      );
    }
    let y = 0;
    if (water)
      out.push(
        cyl(0.82, 0.82, 0.03, 0, 0, 0, '#4fb0c9', 6, 0.12),
        cyl(0.5, 0.5, 0.01, 0.1, 0.03, 0.05, '#6cc4d8', 7),
      );
    if (t.t === 'hill') {
      y = built ? 0.26 : 0.34;
      out.push(cyl(0.68, 0.92, 0.26, 0, 0, 0, '#a3a57a', 6));
      if (!built)
        out.push(
          cyl(0.2, 0.55, 0.36, 0.05, 0.24, 0, '#9a9488', 6, 0, 0.4),
          cyl(0.05, 0.24, 0.25, 0.05, 0.58, 0, '#eef2f0', 6),
          ball(0.13, -0.5, 0.3, 0.3, '#9a9488', 0, 0.8, 0),
        );
    }
    if (t.t === 'forest' && !built)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.24 * Math.sqrt(i);
        out.push(
          ...tree(
            Math.cos(a) * r,
            0,
            Math.sin(a) * r,
            0.9 + R() * 0.7,
            pick(R, ['#2f7350', '#3b8355', '#28664d']),
          ),
        );
      }
    if (t.t === 'meadow' && !built)
      for (let i = 0; i < 4; i++) {
        const a = R() * 7,
          r = R() * 0.7;
        out.push(
          ball(
            0.035,
            Math.cos(a) * r,
            0.03,
            Math.sin(a) * r,
            pick(R, ['#fff3d6', '#f2b0a0', '#f5d264']),
            0,
            1,
            0,
          ),
        );
      }
    if (t.t === 'skystone')
      for (let i = 0; i < (built ? 3 : 6); i++) {
        const a = built ? i * 2.1 + 0.5 : i * 1.05,
          r = built ? 0.82 : 0.15 + R() * 0.4,
          h = built ? 0.3 : 0.4 + R() * 0.6;
        out.push(cyl(0, 0.1, h, Math.cos(a) * r, 0, Math.sin(a) * r, '#59d6e6', 5, -0.55));
      }
    if (built) {
      if (t.b !== 'park' && !water)
        out.push(
          cyl(
            t.t === 'hill' ? 0.66 : 0.88,
            t.t === 'hill' ? 0.68 : 0.9,
            0.025,
            0,
            y,
            0,
            t.b === 'cottage' ? '#a9c47c' : '#d9cfba',
            6,
          ),
        );
      out.push(...make[t.b](sizeOf(t.lv), t.lv, R, y + 0.02));
    }
    return { geo: T.mergeGeometries(out), y };
  }

  // ---- moving parts
  const bladeGeo = T.mergeGeometries(
    [0, 1, 2, 3]
      .flatMap(i =>
        [box(0.03, 0.72, 0.03, 0, 0, 0, '#5b4433'), box(0.2, 0.52, 0.015, 0.11, 0.16, 0, '#fffaf0')].map(g =>
          g.rotateZ((i * Math.PI) / 2),
        ),
      )
      .concat(ball(0.06, 0, 0, 0, '#e0a52e')),
  );
  const shipGeo = T.mergeGeometries([
    paint(new T.IcosahedronGeometry(0.3, 2).scale(1.9, 0.9, 0.9), '#e8664a'),
    paint(new T.TorusGeometry(0.262, 0.02, 5, 14).rotateY(Math.PI / 2), '#fff6e6'),
    box(0.34, 0.1, 0.14, 0, -0.42, 0, '#6b4a34'),
    box(0.36, 0.03, 0.1, 0, -0.38, 0, LAMP, 2),
    box(0.16, 0.3, 0.02, -0.5, -0.15, 0, '#fff6e6'),
  ]);
  const orbGeo = ball(0.2, 0, 0, 0, '#7fe9ff', -1.6);
  const ringGeo = paint(new T.TorusGeometry(0.36, 0.025, 5, 24), '#e0a52e', -0.3);
  function parts(t, y) {
    const s = sizeOf(t.lv),
      out = [],
      add = (geo, kind, py, scale = 1) => {
        const m = new T.Mesh(geo, mat);
        m.castShadow = true;
        m.position.y = py;
        m.scale.setScalar(scale);
        m.userData = { kind, y: py, ph: t.q * 2 + t.r };
        out.push(m);
      };
    if (t.b === 'sail') {
      add(bladeGeo, 'blade', y + sailH(s) - 0.02, 0.85 + s * 0.07);
      out[0].position.z = 0.24;
    }
    if (t.b === 'dock') add(shipGeo, 'ship', y + 1.5 + s * 0.05, 0.9 + s * 0.06);
    if (t.b === 'forge') {
      add(orbGeo, 'orb', y + 0.8, 0.8 + s * 0.1);
      add(ringGeo, 'ring', y + 0.8, 1 + s * 0.1);
    }
    if (t.b === 'spire') add(ringGeo, 'ring', y + 1.9 + s * 0.15, 1.2);
    return out;
  }

  // ---- the island
  const island = new T.Group();
  scene.add(island);
  const objs = {}; // key -> { mesh, sig, pop }
  function drop(k) {
    const o = objs[k];
    if (!o) return;
    island.remove(o.mesh);
    o.mesh.geometry.dispose();
    delete objs[k];
  }
  function sync(S, showLand) {
    for (const t of Sim.tilesOf(S)) {
      const k = Sim.key(t.q, t.r),
        ghost = !t.owned && showLand && !Sim.cannotClaim(S, t);
      if (!t.owned && !ghost) {
        drop(k);
        continue;
      }
      const sig = [S.seed, S.aloft, t.t, t.b, Math.floor(sizeOf(t.lv) * 3), Sim.steps(t.lv), ghost].join();
      let o = objs[k];
      if (!o || o.sig !== sig) {
        drop(k);
        const { geo, y } = tileGeometry(t, S.seed),
          mesh = new T.Mesh(geo, mat),
          [x, z] = pos(t.q, t.r);
        mesh.position.set(x, 0, z);
        mesh.castShadow = !ghost;
        mesh.receiveShadow = true;
        if (!ghost) parts(t, y).forEach(p => mesh.add(p));
        island.add(mesh);
        mesh.userData.k = k;
        o = objs[k] = { mesh, sig, t, y, pop: 1, anims: mesh.children };
      }
      o.mesh.material = ghost
        ? ghostMat
        : S.time < t.broken
          ? brokenMat
          : S.time < t.charged
            ? chargedMat
            : mat;
      o.stopped = S.time < t.broken;
      o.fast = S.time < t.charged;
    }
  }

  // Coloured hexes laid over tiles: hover, valid targets, squall lanes.
  const marks = new T.InstancedMesh(
    new T.CylinderGeometry(0.96, 0.96, 0.02, 6),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }),
    91,
  );
  marks.frustumCulled = false;
  marks.renderOrder = 2;
  island.add(marks);
  const M = new T.Matrix4(),
    V = new T.Vector3(),
    Q = new T.Quaternion(),
    V2 = new T.Vector3();
  function mark(list) {
    // [[tile, colour], ...]
    marks.count = list.length;
    list.forEach(([t, c], i) => {
      const [x, z] = pos(t.q, t.r);
      marks.setMatrixAt(i, M.makeTranslation(x, t.t === 'hill' && t.owned ? 0.29 : 0.05, z));
      marks.setColorAt(i, col.set(c));
    });
    marks.instanceMatrix.needsUpdate = true;
    if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
  }

  const shade = new T.Mesh(new T.BufferGeometry(), ghostMat);
  shade.visible = false;
  island.add(shade);
  let shadeSig = '';
  function ghost(t, b) {
    // see-through building under the cursor
    shade.visible = !!t;
    if (!t) return;
    const sig = b + t.t;
    if (sig !== shadeSig) {
      shadeSig = sig;
      shade.geometry.dispose();
      shade.geometry = T.mergeGeometries(make[b](1, 1, Sim.rng(5), t.t === 'hill' ? 0.3 : 0.05));
    }
    const [x, z] = pos(t.q, t.r);
    shade.position.set(x, 0, z);
  }

  // ---- sky, sun, clouds, stars
  const skyU = { top: { value: new T.Color() }, low: { value: new T.Color() } };
  const sky = new T.Mesh(
    new T.SphereGeometry(250, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyU,
      vertexShader:
        'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-0.08, 0.55, p.y)), 1.0); }',
    }),
  );
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 });
  scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight(0xffffff, 0x8899aa, 1.2);
  scene.add(hemi);

  const R0 = Sim.rng(77);
  const cloudMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    emissive: 0xffffff,
    emissiveIntensity: 0.3,
  });
  const PUFFS = 1100,
    clouds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), cloudMat, PUFFS);
  for (let i = 0, a, r, top; i < PUFFS; i++) {
    // clumps of ten: one wide base, smaller puffs on top
    if (i % 10 === 0) {
      a = R0() * 7;
      r = 3 + Math.sqrt(R0()) * 80;
      top = R0() * 1.6;
    }
    const k = i % 10,
      s = k ? 1 + R0() * 2 : 4.5,
      spread = k ? 7 : 0;
    clouds.setMatrixAt(
      i,
      M.compose(
        V.set(
          Math.cos(a) * r + (R0() - 0.5) * spread,
          -14 + top + (k ? R0() * 1.4 : -1.5),
          Math.sin(a) * r + (R0() - 0.5) * spread,
        ),
        Q.identity(),
        V2.set(s * 1.25, s * 0.8, s),
      ),
    );
  }
  clouds.frustumCulled = false;
  scene.add(clouds);
  const starPos = new Float32Array(2100);
  for (let i = 0; i < 700; i++) {
    V.set(R0() - 0.5, R0() * 0.55, R0() - 0.5)
      .normalize()
      .multiplyScalar(230)
      .toArray(starPos, i * 3);
  }
  const stars = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(starPos, 3)),
    new T.PointsMaterial({
      color: 0xffffff,
      size: 2,
      sizeAttenuation: false,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(stars);

  // time of day: top, horizon, sun colour, sun strength, ambient strength, night
  const DAY = [
    ['#5d86b8', '#f3b48c', '#ffc692', 2.4, 1.1, 0.3],
    ['#3f93cd', '#8fcbe6', '#fff3dd', 3.1, 1.3, 0],
    ['#4b4b8c', '#dd9a8c', '#ff9d63', 2.3, 1, 0.65],
    ['#0b1332', '#27335a', '#93adf0', 1, 0.75, 1],
  ].map(d => [new T.Color(d[0]), new T.Color(d[1]), new T.Color(d[2]), d[3], d[4], d[5]]);
  const GLOOM = [new T.Color('#3c4854'), new T.Color('#7d8a92')];
  let gloom = 0,
    flash = 0;
  function weather(time, stormy, dt) {
    const f = ((time / 300 + 0.14) % 1) * 4,
      a = DAY[Math.floor(f)],
      b = DAY[(Math.floor(f) + 1) % 4],
      k = T.MathUtils.smoothstep(f % 1, 0.25, 0.9),
      lerp = i => a[i] + (b[i] - a[i]) * k;
    gloom += ((stormy ? 0.75 : 0) - gloom) * Math.min(1, dt);
    flash = Math.max(0, flash - dt * 2.5);
    skyU.top.value.lerpColors(a[0], b[0], k).lerp(GLOOM[0], gloom * (1 - lerp(5) * 0.7));
    skyU.low.value.lerpColors(a[1], b[1], k).lerp(GLOOM[1], gloom * (1 - lerp(5) * 0.7));
    scene.fog.color.copy(skyU.low.value);
    cloudMat.emissive.copy(skyU.low.value);
    sun.color.lerpColors(a[2], b[2], k);
    sun.intensity = lerp(3) * (1 - gloom * 0.6) + flash * 5;
    hemi.intensity = lerp(4) + flash * 2;
    hemi.color.copy(skyU.top.value).lerp(col.set('#ffffff'), 0.55);
    hemi.groundColor.copy(skyU.low.value).multiplyScalar(0.6);
    uNight.value = Math.max(lerp(5), gloom * 0.6);
    stars.material.opacity = Math.max(0, lerp(5) - 0.4) * 1.5 * (1 - gloom);
    const w = (time / 300) * Math.PI * 2;
    sun.position.set(Math.cos(w) * 18, 22, Math.sin(w) * 10 + 12);
    bloom.strength = 0.12 + uNight.value * 0.4;
  }

  // ---- chains holding the island down
  const LINKS = 40,
    chains = new T.InstancedMesh(
      new T.TorusGeometry(0.16, 0.05, 5, 8).scale(1, 1.5, 1),
      new T.MeshStandardMaterial({ color: 0x5d6a75, metalness: 0.5, roughness: 0.5 }),
      LINKS * 3,
    );
  chains.frustumCulled = false;
  scene.add(chains);
  const UP = new T.Vector3(0, 1, 0),
    P1 = new T.Vector3(),
    P2 = new T.Vector3(),
    SPIN = new T.Quaternion().setFromAxisAngle(UP, Math.PI / 2);
  function hang(y, slack) {
    const at = (c, f, out) => {
      const a = (c * Math.PI * 2) / 3 + 0.5;
      out.set(
        Math.cos(a) * (3 + f * 5),
        y - 1.2 + (-15 - y) * f - Math.sin(f * Math.PI) * slack * 2.5,
        Math.sin(a) * (3 + f * 5),
      );
      return out;
    };
    for (let c = 0; c < 3; c++)
      for (let i = 0; i < LINKS; i++) {
        at(c, i / LINKS, P1);
        at(c, (i + 1) / LINKS, P2);
        Q.setFromUnitVectors(UP, V.subVectors(P2, P1).normalize());
        if (i % 2) Q.multiply(SPIN);
        chains.setMatrixAt(c * LINKS + i, M.compose(P1.lerp(P2, 0.5), Q, V2.set(1, 1, 1)));
      }
    chains.instanceMatrix.needsUpdate = true;
  }

  // ---- whale
  const whale = new T.Mesh(
    T.mergeGeometries([
      paint(new T.IcosahedronGeometry(1, 2).scale(2.4, 0.95, 1.05), '#4d7fa3'),
      paint(new T.IcosahedronGeometry(0.92, 2).scale(2.2, 0.8, 1).translate(0.25, -0.22, 0), '#e6eff2'),
      paint(new T.ConeGeometry(0.5, 2.2, 6).rotateZ(Math.PI / 2).translate(-2.9, 0.15, 0), '#4d7fa3'),
      box(0.6, 0.08, 2.1, -3.9, 0.15, 0, '#3f6d8f'),
      box(0.7, 0.08, 1.2, 0.5, -0.4, 1.35, '#3f6d8f', 0, 0.5),
      box(0.7, 0.08, 1.2, 0.5, -0.4, -1.35, '#3f6d8f', 0, -0.5),
      ball(0.09, 1.75, 0.12, 0.72, '#10202e'),
      ball(0.09, 1.75, 0.12, -0.72, '#10202e'),
    ]),
    mat,
  );
  whale.visible = false;
  scene.add(whale);

  // ---- smoke
  const SMOKE = 70,
    smoke = new T.InstancedMesh(
      new T.IcosahedronGeometry(0.11, 1),
      new T.MeshStandardMaterial({ color: 0xe9edf0, roughness: 1, transparent: true, opacity: 0.7 }),
      SMOKE,
    ),
    puffs = Array.from({ length: SMOKE }, () => ({ life: 0 }));
  smoke.frustumCulled = false;
  island.add(smoke);
  let puffT = 0,
    puffI = 0;
  function smokes(dt) {
    if ((puffT += dt) > 0.12) {
      puffT = 0;
      const w = Object.values(objs).filter(o => o.t.b === 'workshop' && !o.stopped);
      if (w.length) {
        const o = w[Math.floor(Math.random() * w.length)],
          ch = chimneys(sizeOf(o.t.lv), o.t.lv),
          c = ch[Math.floor(Math.random() * ch.length)];
        puffs[puffI++ % SMOKE] = {
          life: 1,
          x: o.mesh.position.x + c[0],
          y: o.y + c[2] + 0.1,
          z: o.mesh.position.z + c[1],
        };
      }
    }
    puffs.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt * 0.35;
        p.y += dt * 0.5;
        p.x += dt * 0.25;
      }
      const s = p.life > 0 ? Math.sin(p.life * Math.PI) * 1.4 + 0.1 : 0;
      smoke.setMatrixAt(i, M.compose(V.set(p.x || 0, p.y || 0, p.z || 0), Q.identity(), V2.set(s, s, s)));
    });
    smoke.instanceMatrix.needsUpdate = true;
  }

  // ---- bolts
  const bolts = [];
  function strike(tiles) {
    flash = CALM ? 0.2 : 1;
    for (const t of tiles) {
      const [x, z] = pos(t.q, t.r),
        pts = Array.from(
          { length: 9 },
          (_, i) =>
            new T.Vector3(
              x + (i ? (Math.random() - 0.5) * 0.9 : 0),
              i * 1.6 + 0.4,
              z + (i ? (Math.random() - 0.5) * 0.9 : 0),
            ),
        );
      const m = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 16, 0.035, 4),
        new T.MeshBasicMaterial({ color: new T.Color(3, 3.6, 4.5), transparent: true }),
      );
      m.userData.life = 1;
      island.add(m);
      bolts.push(m);
    }
  }

  // ---- cities already in the sky
  const fleet = new T.Group();
  scene.add(fleet);
  let fleetSig = '';
  function syncFleet(S) {
    const sig = S.seed + ':' + S.aloft;
    if (sig === fleetSig) return;
    fleetSig = sig;
    fleet.children.slice().forEach(m => {
      m.geometry.dispose();
      fleet.remove(m);
    });
    S.cities.forEach((c, i) => {
      const geo = T.mergeGeometries(
        c.tiles.map(([q, r, t, b, lv]) => {
          const [x, z] = pos(q, r);
          return tileGeometry({ q, r, t, b, lv }, S.seed).geo.translate(x, 0, z);
        }),
      );
      const m = new T.Mesh(geo, mat),
        n = S.aloft - S.cities.length + i;
      m.scale.setScalar(0.26);
      m.userData = { a: n * 2.4 + 4.35, r: 21 + ((n * 7) % 14), y: -2 + ((n * 5) % 9) };
      fleet.add(m);
    });
  }

  // ---- picking
  const ray = new T.Raycaster(),
    ndc = new T.Vector2();
  function pickAt(x, y) {
    ray.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
    if (whale.visible && ray.ray.distanceToPoint(whale.position) < 2.6) return { whale: true };
    const hit = ray.intersectObjects(
      Object.values(objs).map(o => o.mesh),
      false,
    )[0];
    return { k: hit && hit.object.userData.k };
  }
  function toScreen(k) {
    const o = objs[k];
    if (!o) return null;
    o.mesh.getWorldPosition(V);
    V.y += 1;
    V.project(camera);
    return [((V.x + 1) / 2) * innerWidth, ((1 - V.y) / 2) * innerHeight];
  }

  // ---- frame
  let y = 0,
    launchT = -1;
  function frame(S, c, dt, now) {
    const target =
      Math.min(1, c.ratio) * 2.2 -
      1.6 +
      (CALM ? 0 : Math.sin(now * 0.7) * 0.12 * (0.3 + Math.min(1, c.ratio)));
    y += (target - y) * Math.min(1, dt * 1.5);
    let rise = 0;
    if (launchT >= 0) {
      launchT += dt;
      rise = Math.max(0, launchT - 1.4) ** 2.6 * 0.42;
      island.position.x = CALM || launchT > 1.6 ? 0 : Math.sin(now * 60) * 0.05;
      chains.visible = launchT < 1.4;
    } else chains.visible = S.phase === 'run';
    island.visible = S.phase === 'run';
    island.position.y = y + rise;
    orbit.target.y = y * 0.5 + rise * 0.8;
    orbit.update();
    if (chains.visible) hang(y, Math.max(0, 1 - c.ratio));

    const drift = CALM ? 0.3 : 1;
    for (const k in objs) {
      const o = objs[k];
      if (o.pop > 0) {
        o.pop = Math.max(0, o.pop - dt * 3.5);
        const s = 1 + Math.sin(o.pop * Math.PI) * 0.12;
        o.mesh.scale.set(1, s, 1);
      }
      for (const m of o.anims) {
        const u = m.userData,
          w = o.stopped ? 0 : dt * drift * (o.fast ? 4 : 1);
        if (u.kind === 'blade') m.rotation.z -= w * 1.4;
        else if (u.kind === 'ship') {
          m.position.y = u.y + Math.sin(now * 0.8 + u.ph) * 0.12;
          m.rotation.y = Math.sin(now * 0.25 + u.ph) * 0.5;
        } else if (u.kind === 'orb') {
          m.rotation.y += w;
          m.position.y = u.y + Math.sin(now * 1.6 + u.ph) * 0.06;
        } else {
          m.rotation.x += w * 0.8;
          m.rotation.y += w * 0.5;
        }
      }
    }
    for (let i = bolts.length; i--;) {
      const b = bolts[i];
      b.material.opacity = b.userData.life -= dt * 2;
      if (b.userData.life <= 0) {
        island.remove(b);
        b.geometry.dispose();
        b.material.dispose();
        bolts.splice(i, 1);
      }
    }
    fleet.children.forEach(m => {
      const u = m.userData,
        a = u.a + now * 0.006;
      m.position.set(Math.cos(a) * u.r, u.y + Math.sin(now * 0.3 + u.a) * 0.5, Math.sin(a) * u.r);
    });
    whale.visible = !!S.whale && S.phase === 'run';
    if (whale.visible) {
      const f = (S.time - S.whale.from) / 22,
        s = S.whale.side;
      whale.position.set((f - 0.5) * 46 * s, 5.5 + Math.sin(now * 0.6) * 0.8, -7 + Math.sin(f * 3) * 3);
      whale.rotation.set(0, s > 0 ? 0 : Math.PI, Math.sin(now * 0.6 + 1.4) * 0.12);
    }
    smokes(dt);
    clouds.rotation.y = now * 0.004 * drift;
    marks.material.opacity = 0.34 + Math.sin(now * 4) * 0.08 * drift;
    weather(S.played, S.storm, dt);
    if (quality < 2) composer.render();
    else renderer.render(scene, camera);
    pace(dt);
  }

  return {
    canvas,
    sync,
    syncFleet,
    mark,
    ghost,
    strike,
    pickAt,
    toScreen,
    frame,
    launch: () => {
      launchT = 0;
    },
    reset: () => {
      launchT = -1;
      y = -5;
      island.position.x = 0;
      for (const k in objs) drop(k);
    },
    launchTime: () => launchT,
    quality: q => {
      if (q !== undefined) {
        quality = q;
        seen = -Infinity;
        resize();
      }
      return quality;
    },
    renderer,
  };
})();
