// Everything three.js: tiles, buildings, sky, weather, the launch. Reads game state, never changes it.
const World = (() => {
  'use strict';
  const T = THREE,
    W = Math.sqrt(3),
    CALM = calm.matches;
  const pos = (q, r) => [W * (q + r / 2), 1.5 * r];

  const canvas = $('view');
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

  // ---- models, from the library in shared/assets/
  const { sizeOf, sailH, chimneys } = Assets.kit('aloft');
  const make = Assets.table('sky-', ['cottage', 'market', 'workshop', 'park', 'academy', 'sail', 'dock', 'forge', 'spire']);
  const col = new T.Color();
  function tileGeometry(t, seed, flat) {
    const R = Sim.rng(seed + t.q * 131 + t.r * 7177);
    const out = Assets.make('sky-land', t.t, R, { deep: (5.6 - Sim.dist(t.q, t.r)) * 0.55, built: t.b, flat });
    if (t.b) out.push(...make[t.b](sizeOf(t.lv), t.lv, R, out.y + 0.02));
    return { geo: T.mergeGeometries(out), y: out.y };
  }

  // ---- moving parts
  const bladeGeo = Assets.make('sky-blades');
  const shipGeo = Assets.make('sky-airship');
  const orbGeo = Assets.make('sky-orb');
  const ringGeo = Assets.make('sky-ring');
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
      Assets.make('sky-chain-link'),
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
    Assets.make('sky-whale'),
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
