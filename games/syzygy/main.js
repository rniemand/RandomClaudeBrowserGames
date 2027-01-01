// Syzygy: the scene, the interface and the sound. Rules live in sim.js.
(() => {
  'use strict';

  const S = globalThis.Sim,
    $ = id => document.getElementById(id),
    KEY = 'syzygy';
  const TAU = Math.PI * 2,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SLOT = ['#f4a259', '#f7e08a', '#7fd6c2', '#f0797c', '#c3a9ef', '#f5f1e6', '#79b8ff', '#aad870'];
  const LOOK = {
    amber: {
      bg: '#12343b',
      panel: '#0c262c',
      dim: '#a9bab3',
      star: '#ff6b35',
      hot: '#ffd166',
      scale: [0, 3, 5, 7, 10, 12, 15, 17],
      root: 220,
    },
    dwarf: {
      bg: '#43182c',
      panel: '#2d0f1d',
      dim: '#cba9b4',
      star: '#ff3f4a',
      hot: '#ffb27a',
      scale: [0, 2, 3, 7, 8, 12, 14, 15],
      root: 185,
    },
    giant: {
      bg: '#1b2a6b',
      panel: '#121c4b',
      dim: '#aab4dd',
      star: '#6fd3ff',
      hot: '#f4fbff',
      scale: [0, 2, 4, 7, 9, 12, 14, 16],
      root: 247,
    },
    pulsar: {
      bg: '#15442f',
      panel: '#0d2e20',
      dim: '#a6c4b1',
      star: '#d9f76a',
      hot: '#ffffff',
      scale: [0, 2, 5, 7, 9, 12, 14, 17],
      root: 208,
    },
    wanderer: {
      bg: '#532a5e',
      panel: '#391b42',
      dim: '#cbb0d2',
      star: '#ffb52e',
      hot: '#fff0b8',
      scale: [0, 1, 5, 7, 8, 12, 13, 17],
      root: 196,
    },
  };

  /* ---------- save ---------- */
  let s = S.newGame(),
    acc = 0,
    wall = Date.now(),
    greeting = '';
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        s = S.load(raw);
        const secs = (wall - s.saved) / 1000;
        if (secs > 60 && !s.between && s.worlds.length)
          greeting = `While you were away: +${S.fmt(S.away(s, secs, s.relics.dream ? 1 : 0.5))} light`;
      } catch (err) {
        localStorage.setItem(KEY + '.bad', raw);
        greeting = 'Your save could not be read. A copy was kept, and a new game started.';
        s = S.newGame();
      }
    }
  } catch {
    greeting = 'This browser is blocking storage, so progress will not be saved.';
  }
  function save() {
    s.saved = wall; // time of the last simulated frame, so background time still counts after a close
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* already told the player at start */
    }
  }
  setInterval(save, 10000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => document.hidden && save());

  /* ---------- sound ---------- */
  let ac, out;
  function wake() {
    if (ac) return ac.state === 'suspended' && ac.resume();
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = s.mute ? 0 : 0.3;
    const echo = ac.createDelay(),
      back = ac.createGain();
    echo.delayTime.value = 0.35;
    back.gain.value = 0.28;
    out.connect(ac.destination);
    out.connect(echo);
    echo.connect(back);
    back.connect(echo);
    back.connect(ac.destination);
  }
  function tone(freq, vol, len, type = 'triangle', to = freq) {
    if (!ac || s.mute) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len);
  }
  const note = i => LOOK[s.star].root * 2 ** (LOOK[s.star].scale[7 - i] / 12);

  /* ---------- scene ---------- */
  const view = $('view'),
    gl = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  scene.background = new THREE.Color();
  const sun = new THREE.PointLight('#ffffff', 3.2, 0, 0);
  scene.add(sun, new THREE.AmbientLight('#ffffff', 0.9));
  const steps = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat);
  steps.needsUpdate = true;
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: steps });
  // Flat poster layers: painted back to front, never fighting the planets for depth.
  const flat = order => {
    const m = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false }));
    m.renderOrder = order;
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const radius = i => 3 + 1.25 * i;
  const col = {
      bg: new THREE.Color(),
      star: new THREE.Color(),
      hot: new THREE.Color(),
      ink: new THREE.Color('#f6ead2'),
      ash: new THREE.Color('#5a5a60'),
    },
    tmp = new THREE.Color();

  const dust = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 10),
    new THREE.MeshBasicMaterial({ depthTest: false }),
    150,
  );
  dust.renderOrder = -30;
  dust.frustumCulled = false;
  {
    const m = new THREE.Object3D();
    m.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * TAU,
        r = 6 + Math.random() * 40;
      m.position.set(Math.cos(a) * r, -6, Math.sin(a) * r);
      m.scale.setScalar(0.03 + Math.random() ** 3 * 0.12);
      m.updateMatrix();
      dust.setMatrixAt(i, m.matrix);
    }
  }
  scene.add(dust);

  const bands = SLOT.map((c, i) => {
    const m = flat(-20 - i);
    m.geometry = new THREE.CircleGeometry(radius(i) + 0.62, 96);
    m.scale.setScalar(0.001);
    scene.add(m);
    return { m, glow: 0, wait: 0 };
  });
  const meridian = flat(-9);
  meridian.geometry = new THREE.PlaneGeometry(1, 1);
  scene.add(meridian);
  const star = new THREE.Mesh(new THREE.SphereGeometry(1.35, 40, 24), new THREE.MeshBasicMaterial());
  scene.add(star);
  const rays = [0, 1].map(k => {
    const shape = new THREE.Shape(),
      n = 20;
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / (n * 2)) * TAU,
        r = i % 2 ? 1 : 1.32;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const m = flat(-7 + k);
    m.geometry = new THREE.ShapeGeometry(shape);
    scene.add(m);
    return m;
  });
  const starHit = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 12, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  starHit.userData.star = true;
  scene.add(starHit);

  const waves = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1, 80),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return { m, t: 1, reach: 1 };
  });
  const SPARKS = 220,
    sparks = new THREE.InstancedMesh(
      new THREE.TetrahedronGeometry(0.12),
      new THREE.MeshBasicMaterial(),
      SPARKS,
    ),
    bits = [];
  sparks.frustumCulled = false;
  sparks.count = 0;
  scene.add(sparks);
  for (let i = 0; i < SPARKS; i++) sparks.setColorAt(i, col.ink);

  const comet = new THREE.Group();
  comet.visible = false;
  scene.add(comet);
  {
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 3.6, 14),
      new THREE.MeshBasicMaterial({ color: '#f6ead2' }),
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -1.8;
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.userData.comet = true;
    comet.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 20, 14),
        new THREE.MeshBasicMaterial({ color: '#ff5d8f' }),
      ),
      tail,
      hit,
    );
  }
  let cometT = -1;

  const G = {
    ball: (r = 1) => new THREE.SphereGeometry(r, 28, 18),
    ring: (r, t) => new THREE.TorusGeometry(r, t, 8, 40),
    rock: d => new THREE.IcosahedronGeometry(1.05, d),
    box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
    cone: (r, h, n) => new THREE.ConeGeometry(r, h, n),
    can: (r, h) => new THREE.CylinderGeometry(r, r, h, 28),
  };
  // Each world: [geometry, x, y, z, tilt x, tilt z][]
  const BODY = {
    ember: () => [[G.rock(0)]],
    hermit: () => [[G.ball(0.7)], [G.ring(1.25, 0.07), 0, 0, 0, 0.3]],
    twin: () => [
      [G.ball(0.72), -0.7],
      [G.ball(0.55), 0.75],
    ],
    prime: () => [[new THREE.DodecahedronGeometry(1.05)]],
    choir: () => [
      [G.ball(0.8)],
      [G.ball(0.25), 1.2],
      [G.ball(0.25), -0.6, 0, 1.05],
      [G.ball(0.25), -0.6, 0, -1.05],
    ],
    pendulum: () => [[G.ball(0.75)], [G.can(0.06, 1.6), 0, 1.1], [G.ball(0.3), 0, 1.9]],
    lens: () => [[G.ring(0.95, 0.24), 0, 0, 0, 0.9]],
    fever: () => [[new THREE.OctahedronGeometry(1.25)]],
    frost: () => [[G.rock(1)], [G.cone(0.3, 0.8, 5), 0, 1.2]],
    vault: () => [[G.box(1.5, 1.5, 1.5)], [G.box(1.7, 0.2, 1.7)]],
    herald: () => [[G.cone(0.9, 2, 18), 0, 0.2]],
    colossus: () => [[G.ball(1.25)], [G.ring(1.9, 0.13), 0, 0, 0, 1.25, 0.2]],
    mayfly: () => [
      [G.ball(0.5)],
      [G.box(1.1, 0.06, 0.6), 0.85, 0.2, 0, 0, 0.4],
      [G.box(1.1, 0.06, 0.6), -0.85, 0.2, 0, 0, -0.4],
    ],
    echo: () => [[G.ball(0.4)], [G.ring(0.8, 0.08), 0, 0, 0, 1.3], [G.ring(1.25, 0.08), 0, 0, 0, 1.3]],
    drum: () => [[G.can(1, 1.1)], [G.can(1.12, 0.16), 0, 0.5], [G.can(1.12, 0.16), 0, -0.5]],
    moth: () => [
      [G.ball(0.55)],
      [G.cone(0.75, 1.3, 3), 0.95, 0, 0, 0, 1.57],
      [G.cone(0.75, 1.3, 3), -0.95, 0, 0, 0, -1.57],
    ],
    umbra: () => [[G.ball(0.95)], [G.ring(1.3, 0.24), 0, 0, 0, 1.57]],
  };
  let globes = [];
  const dotGeo = new THREE.CircleGeometry(0.07, 12);
  function drop(o) {
    scene.remove(o);
    o.traverse(m => {
      if (m.geometry && m.geometry !== dotGeo) m.geometry.dispose();
      m.material?.dispose();
    });
  }
  function syncGlobes() {
    while (globes.length > s.worlds.length || globes.some((g, i) => g.type !== s.worlds[i]?.type)) {
      const g = globes.pop();
      drop(g.group);
      drop(g.orbit);
      drop(g.dots);
    }
    for (let i = globes.length; i < s.worlds.length; i++) {
      const type = s.worlds[i].type,
        group = new THREE.Group(),
        body = new THREE.Group(),
        mat = toon(SLOT[i]);
      for (const [geo, x = 0, y = 0, z = 0, rx = 0, rz = 0] of BODY[type]()) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, 0, rz);
        body.add(m);
      }
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 8, 6),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hit.userData.world = i;
      group.add(body, hit);
      group.scale.setScalar(0.001);
      const orbit = flat(-12);
      orbit.geometry = new THREE.RingGeometry(radius(i) - 0.025, radius(i) + 0.025, 128);
      const dots = new THREE.InstancedMesh(
        dotGeo,
        new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false }),
        S.MAX_P,
      );
      dots.renderOrder = -11;
      dots.frustumCulled = false;
      scene.add(group, orbit, dots);
      globes.push({ type, group, body, mat, orbit, dots, p: 0, glide: 0, pop: 0, size: 0.4 + 0.03 * i });
    }
  }
  function placeDots(g, i, p) {
    const m = new THREE.Object3D();
    m.rotation.x = -Math.PI / 2;
    for (let k = 0; k < p; k++) {
      const a = (k / p) * TAU;
      m.position.set(Math.sin(a) * radius(i), 0, Math.cos(a) * radius(i));
      m.updateMatrix();
      g.dots.setMatrixAt(k, m.matrix);
    }
    g.dots.count = p;
    g.dots.instanceMatrix.needsUpdate = true;
    g.p = p;
  }
  // Gears step on the beat: mostly still, then a quick turn, landing exactly on time.
  const eased = () => {
    const t = Math.min(acc, 1);
    return s.beat + 0.4 * t + 0.6 * t * t * t * (t * (6 * t - 15) + 10);
  };
  const angle = i => {
    const w = s.worlds[i];
    return TAU * (1 - (w.next - eased()) / w.p);
  };
  function gliding(fn) {
    const before = s.worlds.map((w, i) => angle(i)),
      r = fn();
    s.worlds.forEach((w, i) => {
      if (i < before.length && globes[i]) {
        const d = before[i] - angle(i);
        globes[i].glide += d - TAU * Math.round(d / TAU);
      }
    });
    return r;
  }

  let shake = 0,
    starPunch = 0,
    lineGlow = 0,
    novaT = -1,
    birth = 0,
    dist = 30;
  function ripple(color, reach) {
    const w = waves.find(w => w.t >= 1) ?? waves[0];
    w.t = 0;
    w.reach = reach;
    w.m.material.color.set(color);
    w.m.visible = true;
  }
  function burst(pos, color, n, speed = 5) {
    for (let i = 0; i < n && bits.length < SPARKS; i++)
      bits.push({
        p: pos.clone(),
        v: new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.4 + Math.random())),
        t: 0.5 + Math.random() * 0.6,
        c: new THREE.Color(color),
      });
  }
  function floater(pos, text, color, big) {
    if (document.hidden || view.querySelectorAll('.float').length > 24) return;
    const v = pos.clone().project(cam),
      el = document.createElement('div');
    el.className = big ? 'float big' : 'float';
    el.textContent = text;
    el.style.color = color;
    el.style.left = ((v.x + 1) / 2) * view.clientWidth + 'px';
    el.style.top = ((1 - v.y) / 2) * view.clientHeight + 'px';
    el.onanimationend = () => el.remove();
    view.append(el);
  }
  function toast(text) {
    const p = document.createElement('p');
    p.textContent = text;
    p.onanimationend = () => p.remove();
    $('toasts').append(p);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  }
  function paint() {
    const L = LOOK[s.star],
      r = document.documentElement.style;
    for (const k of ['bg', 'panel', 'dim', 'star', 'hot']) r.setProperty('--' + k, L[k]);
    col.bg.set(L.bg);
    col.star.set(L.star);
    col.hot.set(L.hot);
    scene.background.copy(col.bg);
    dust.material.color.copy(col.bg).lerp(col.ink, 0.45);
    sun.color.copy(col.hot).lerp(col.ink, 0.6);
  }

  function resize() {
    const w = view.clientWidth,
      h = view.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const c = $('score'),
      d = Math.min(devicePixelRatio, 2);
    c.width = c.clientWidth * d;
    c.height = c.clientHeight * d;
  }
  new ResizeObserver(resize).observe(view);

  function draw(dt, now) {
    const k = 1 - Math.exp(-dt * 6),
      heat = s.heat / S.heatCap(s);
    // camera pulls back as the system grows
    const R = radius(Math.max(1, s.worlds.length - 1)) + 1.7,
      half = Math.tan((cam.fov * Math.PI) / 360);
    dist += (Math.max((R / half / cam.aspect) * 1.1, (R / half) * 1.0) * 1.08 - dist) * Math.min(1, dt * 2);
    shake *= Math.exp(-dt * 7);
    const sx = calm ? 0 : Math.sin(now * 61) * shake,
      sy = calm ? 0 : Math.cos(now * 47) * shake;
    cam.position.set(sx, dist * 0.8 + sy, dist * 0.6);
    cam.lookAt(sx, 0, 0.6);
    cam.updateMatrixWorld();

    bands.forEach((b, i) => {
      const on = i < s.worlds.length && !s.between;
      b.m.scale.setScalar(Math.max(0.001, b.m.scale.x + ((on ? 1 : 0) - b.m.scale.x) * k));
      b.m.visible = b.m.scale.x > 0.01;
      if (b.wait > 0 && (b.wait -= dt) <= 0) b.glow = b.next;
      b.glow *= Math.exp(-dt * 4);
      b.m.material.color
        .copy(col.bg)
        .lerp(col.star, 0.3 * (1 - i / 9) * (0.55 + heat * 0.8) * (i % 2 ? 0.72 : 1))
        .lerp(col.hot, b.glow);
    });
    const reach = s.worlds.length && !s.between ? radius(s.worlds.length - 1) + 1.1 : 0.01;
    lineGlow *= Math.exp(-dt * 5);
    meridian.scale.set(0.07 + lineGlow * 0.5, reach, 1);
    meridian.position.z = reach / 2;
    meridian.material.color
      .copy(col.star)
      .lerp(col.hot, 0.5)
      .lerp(col.ink, Math.min(1, 0.3 + lineGlow));

    s.worlds.forEach((w, i) => {
      const g = globes[i];
      if (!g) return;
      if (g.p !== w.p) placeDots(g, i, w.p);
      g.glide *= Math.exp(-dt * 9);
      g.pop *= Math.exp(-dt * 6);
      const a = angle(i) + g.glide,
        r = radius(i);
      g.group.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      g.group.scale.setScalar(
        g.group.scale.x + (g.size * (1 + g.pop) - g.group.scale.x) * Math.min(1, dt * 16),
      );
      g.body.rotation.y += dt * (0.7 + g.pop * 5);
      g.mat.color.set(SLOT[i]);
      if (w.dark || s.scorch) g.mat.color.lerp(col.bg, 0.65);
      g.orbit.material.color.copy(col.bg).lerp(tmp.set(SLOT[i]), 0.42);
      g.dots.material.color.copy(col.bg).lerp(tmp, 0.75);
    });

    starPunch *= Math.exp(-dt * 8);
    birth = Math.min(1, birth + dt * 1.2);
    let size =
      (1 - (1 - birth) ** 3) * (1 + starPunch * 0.22 + (calm ? 0 : heat * heat * 0.04 * Math.sin(now * 38)));
    if (novaT >= 0) {
      novaT += dt;
      size = novaT < 0.5 ? 1 - novaT * 1.4 : 0.3 + (novaT - 0.5) ** 2 * 26;
      $('flash').style.opacity = Math.max(0, Math.min(1, (novaT - 0.9) * 2));
      if (novaT > 1.7) {
        novaT = -1;
        showRelics();
      }
    } else if (s.between) size = 0.001;
    star.scale.setScalar(Math.max(0.001, size));
    star.material.color.copy(col.star).lerp(col.hot, heat);
    if (s.scorch) star.material.color.copy(col.ash);
    if (s.armed && Math.sin(now * 12) > 0) star.material.color.set('#ff2f4f');
    rays.forEach((m, n) => {
      m.quaternion.copy(cam.quaternion);
      m.rotateZ(now * (n ? 0.22 : -0.14));
      m.scale.setScalar(
        Math.max(
          0.001,
          size * (s.scorch ? 1.05 : (n ? 1.38 : 1.62) + heat * (n ? 0.45 : 1) + starPunch * 0.3),
        ),
      );
      m.material.color.copy(col.bg).lerp(s.scorch ? col.ash : n ? col.hot : col.star, n ? 0.75 : 0.6);
    });

    for (const w of waves)
      if (w.t < 1) {
        w.t = Math.min(1, w.t + dt * 1.5);
        w.m.scale.setScalar(1.4 + w.reach * (1 - (1 - w.t) ** 3));
        w.m.material.opacity = (1 - w.t) * 0.8;
        w.m.visible = w.t < 1;
      }
    const o = (draw.o ??= new THREE.Object3D());
    for (let i = bits.length; i--;) {
      const b = bits[i];
      if ((b.t -= dt) <= 0) bits.splice(i, 1);
      else b.p.addScaledVector(b.v, dt);
    }
    bits.forEach((b, i) => {
      o.position.copy(b.p);
      o.rotation.set(b.t * 9, b.t * 7, 0);
      o.scale.setScalar(Math.min(1.4, b.t * 2.5));
      o.updateMatrix();
      sparks.setMatrixAt(i, o.matrix);
      sparks.setColorAt(i, b.c);
    });
    sparks.count = bits.length;
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;

    if (cometT >= 0) {
      cometT += dt / 9;
      const q = cometT * 2 - 1,
        span = Math.min(R, R * cam.aspect);
      comet.position.set(q * span * 1.15, 2.5, -span * 0.35 + q * q * span * 0.4);
      comet.rotation.set(0, -q * 0.6, 0);
      if (cometT > 1) cometT = -1;
    }
    comet.visible = cometT >= 0;
    renderer.render(scene, cam);
  }

  /* ---------- the strip: upcoming beats ---------- */
  function drawScore() {
    const c = $('score'),
      g = c.getContext('2d'),
      d = Math.min(devicePixelRatio, 2),
      W = c.width / d,
      H = c.height / d,
      L = LOOK[s.star];
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!s.worlds.length) return;
    const x0 = 60,
      dx = Math.max(34, (W - x0) / 30),
      top = 26,
      rows = s.worlds.length,
      dy = (H - top - 8) / Math.max(rows, 4),
      r = Math.min(dy * 0.38, 7);
    const y = i => top + dy * (i + 0.5);
    const win = (0.14 / S.beatLen(s)) * dx;
    g.fillStyle = L.bg;
    g.fillRect(x0 - win, 0, win * 2, H);
    g.fillStyle = L.star;
    g.fillRect(x0 - 1.5, 0, 3, H);
    g.textAlign = 'center';
    g.font = '600 14px Jost, sans-serif';
    s.worlds.forEach((w, i) => {
      g.globalAlpha = 0.18;
      g.fillStyle = SLOT[i];
      g.fillRect(0, y(i) - 0.5, W, 1);
    });
    g.globalAlpha = 1;
    for (let k = 0; (k - 1) * dx < W - x0; k++) {
      const x = x0 + (k - acc) * dx,
        beat = s.beat + k,
        cross = k ? S.crossingAt(s, beat) : s.last.cross,
        n = S.countOf(s, cross);
      if (k === 0) g.globalAlpha = Math.max(0, 1 - acc * 1.4);
      if (n > 1) {
        g.fillStyle = L.star;
        const a = g.globalAlpha;
        g.globalAlpha = a * Math.min(0.75, 0.1 + n * 0.09);
        g.fillRect(x - dx / 2 + 1, top - 2, dx - 2, H - top);
        g.globalAlpha = a;
        g.fillStyle = n > 3 ? L.hot : '#f6ead2';
        g.fillText('×' + +S.lineMult(s, n).toFixed(1), x, 18);
      }
      for (const i of cross) {
        g.fillStyle = SLOT[i];
        g.beginPath();
        g.arc(x, y(i), r, 0, TAU);
        g.fill();
      }
      if (s.struck === beat) {
        g.strokeStyle = '#f6ead2';
        g.lineWidth = 2;
        g.strokeRect(x - dx / 2 + 1, top - 2, dx - 2, H - top);
      }
      g.globalAlpha = 1;
    }
  }

  /* ---------- things that happen ---------- */
  const at = i => globes[i].group.position.clone().setY(1);
  const STARPOS = new THREE.Vector3(0, 1.6, 0);
  function flared() {
    ripple('#ff2f4f', 14);
    shake = 0.5;
    burst(STARPOS, '#ff2f4f', 40, 8);
    tone(300, 0.6, 1.1, 'sawtooth', 40);
    toast('Flare-out. The star needs a moment.');
  }
  function struck(r) {
    starPunch = 1;
    ripple(LOOK[s.star].hot, radius(s.worlds.length));
    burst(STARPOS, LOOK[s.star].hot, Math.min(40, 8 + r.count * 5), 7);
    shake = Math.max(shake, 0.04 * r.count);
    tone(170, 0.7, 0.22, 'sine', 50);
    floater(STARPOS, '+' + S.fmt(r.bonus), LOOK[s.star].hot, true);
  }
  function win() {
    for (let i = 0; i < 5; i++) setTimeout(() => ripple(SLOT[i], 20), i * 160);
    burst(STARPOS, '#ffffff', 120, 12);
    $('wonText').textContent =
      `Eight worlds, one line, one strike. It took ${s.novas} supernova${s.novas === 1 ? '' : 's'} to get here. The heavens keep turning, if you want to see how bright they get.`;
    setTimeout(() => $('won').showModal(), 1500);
  }
  function onBeat(e, quiet) {
    if (e.comet && !quiet) {
      cometT = 0;
      tone(900, 0.25, 0.9, 'sine', 1400);
    }
    if (e.struck?.won) win();
    if (quiet) return;
    if (e.slip >= 0) toast(`${S.TYPES[s.worlds[e.slip].type].name} slipped to period ${s.worlds[e.slip].p}`);
    e.cross.forEach((i, k) => {
      globes[i].pop = 0.7;
      tone(note(i), 0.32 / Math.sqrt(e.cross.length), 1.1);
      if (e.pays[k]) floater(at(i), '+' + S.fmt(e.pays[k]), SLOT[i]);
    });
    if (e.cross.length) lineGlow = Math.max(lineGlow, 0.15 * e.count);
    if (e.count > 1 && !s.scorch) {
      bands.forEach((b, i) => {
        b.wait = 0.001 + i * 0.045;
        b.next = Math.min(0.8, e.count * 0.09);
      });
      if (e.count > 2) {
        floater(
          new THREE.Vector3(0, 0, radius(s.worlds.length - 1) + 1.2),
          '×' + +e.line.toFixed(1),
          LOOK[s.star].hot,
          true,
        );
        tone(note(7) / 2, 0.4, 1.6, 'sine');
        shake = Math.max(shake, 0.025 * e.count);
      }
      if (e.count > 3) for (const i of e.cross) burst(at(i), SLOT[i], 6, 4);
    }
    if (e.struck) struck({ ...e.struck, count: e.count });
  }
  function doStrike() {
    wake();
    if (s.between || document.querySelector('dialog[open]')) return;
    if (s.scorch) {
      tone(70, 0.3, 0.15, 'sine');
      return;
    }
    const r = S.strike(s, acc);
    if (r.nova) {
      novaT = 0;
      cometT = -1;
      syncGlobes();
      novaGain = r.nova;
      save();
      ripple(LOOK[s.star].hot, 30);
      shake = calm ? 0 : 0.8;
      tone(60, 0.9, 2.6, 'sawtooth', 700);
      tone(440, 0.5, 3, 'sine', 55);
      return;
    }
    if (r.hit) {
      if (r.bonus) struck(r);
      else starPunch = 0.6;
      if (r.won) win();
    } else {
      starPunch = 0.45;
      tone(110, 0.25, 0.12, 'sine', 70);
      floater(STARPOS, s.worlds.length ? 'off the beat' : '+' + S.fmt(r.bonus), '#f6ead2');
    }
    if (r.flare) flared();
  }
  function doHold(i) {
    if (!s.worlds[i] || s.between) return;
    const r = gliding(() => S.hold(s, i));
    if (!r) return;
    globes[i].pop = 0.4;
    tone(note(i) * 0.75, 0.2, 0.15, 'square', note(i) * 0.7);
    if (r.flare) flared();
  }
  function doComet() {
    if (cometT < 0) return;
    cometT = -1;
    const r = S.catchComet(s),
      c = S.COMETS[r.kind];
    burst(comet.position, '#ff5d8f', 40, 7);
    [0, 4, 7, 12].forEach((n, i) => setTimeout(() => tone(note(3) * 2 ** (n / 12), 0.3, 0.6), i * 70));
    toast(`${c.name}: ${r.gain ? '+' + S.fmt(r.gain) + ' light' : c.rule}`);
  }

  const ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2();
  function pick(e) {
    const b = gl.getBoundingClientRect();
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    ray.setFromCamera(ptr, cam);
    const hits = ray
      .intersectObjects([starHit, ...globes.map(g => g.group), ...(cometT >= 0 ? [comet] : [])], true)
      .map(h => h.object.userData);
    return hits.find(u => u.comet) ?? hits.find(u => u.star || u.world !== undefined);
  }
  gl.addEventListener('pointerdown', e => {
    wake();
    const u = pick(e);
    if (u?.comet) doComet();
    else if (u?.star) doStrike();
    else if (u) doHold(u.world);
  });
  gl.addEventListener('pointermove', e => {
    gl.style.cursor = pick(e) ? 'pointer' : '';
  });
  // Space always strikes, even with a button focused. Enter still presses buttons.
  const modal = () => document.querySelector('dialog[open]');
  addEventListener('keydown', e => {
    if (modal() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) doStrike();
    } else if (e.repeat) return;
    else if (e.key >= '1' && e.key <= '8') {
      wake();
      doHold(e.key - 1);
    } else if (e.key === 'c') doComet();
    else if (e.key === 'd') act.downbeat();
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space' && !modal()) e.preventDefault();
  });

  /* ---------- panel ---------- */
  let want = 1,
    rate = 0,
    novaGain = null,
    nextStar = 'amber',
    shape = '';
  const set = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  $('shop').innerHTML = Object.entries(S.UPGRADES)
    .map(
      ([id, u]) =>
        `<li class="shop"><div><h3>${u.name} <span data-n="${id}"></span></h3><small>${u.rule}</small></div><button class="buy" data-act="up" data-id="${id}"></button></li>`,
    )
    .join('');
  function buildWorlds() {
    $('worlds').innerHTML = s.worlds
      .map(
        (
          w,
          i,
        ) => `<li class="world" style="--c:${SLOT[i]}"><div><h3>${S.TYPES[w.type].name} <span class="lvl"></span></h3><small>${S.TYPES[w.type].rule}</small></div>
    <div class="tune"><button data-act="tune" data-id="${i}" data-dir="-1" aria-label="Shorter period">−</button><b title="Beats per orbit"></b><button data-act="tune" data-id="${i}" data-dir="1" aria-label="Longer period">+</button></div>
    <div class="acts"><button class="ghost" data-act="hold" data-id="${i}" title="Hold back one beat (key ${i + 1})">Hold</button><button class="buy" data-act="level" data-id="${i}"><span class="n"></span><span class="cost"></span></button></div></li>`,
      )
      .join('');
  }
  function hint() {
    const n = s.worlds.length;
    if (s.armed) return 'Armed. Your next strike ends this star. Every pair lined up leaves 10% more ash.';
    if (s.scorch) return `Flared out. Pay returns in ${s.scorch} beats.`;
    if (!n)
      return s.light < S.orbitCost(s)
        ? `Strike the star. Press it${matchMedia('(pointer: coarse)').matches ? '' : ', or Space'}.`
        : 'Open your first orbit.';
    if (s.novas) return '';
    if (n === 1)
      return 'Your world pays each time it crosses the bright line. Strike on that beat to be paid twice.';
    if (s.heat > S.heatCap(s) * 0.75)
      return 'Heat multiplies all pay. Touch the red mark and the star flares out.';
    if (n === 2)
      return 'Worlds that cross together multiply each other. Change their periods so they meet more often.';
    if (n === 3) return 'Press a world to hold it back one beat. Use it to pull strays into line.';
    if (S.ashFor(s)) return 'This star is ready to die. Arm the supernova, then strike a line-up.';
    return '';
  }
  function ui() {
    set($('light'), S.fmt(s.light));
    set($('rate'), s.worlds.length ? `${S.fmt(rate / S.beatLen(s))} a second, left alone` : 'light');
    set($('hint'), hint());
    set($('ash'), s.ashTotal ? `${S.fmt(s.ash)} ash` : '');
    const buff =
      s.beat < s.frenzy
        ? `Bright spell: ${s.frenzy - s.beat} beats`
        : s.beat < s.cold
          ? `Cold snap: ${s.cold - s.beat} beats`
          : `${S.STARS[s.star].name} star`;
    set($('star'), buff);
    $('downbeat').hidden = !s.relics.downbeat || !s.worlds.length;
    $('downbeat').disabled = s.beat < s.downbeatAt;
    set($('downbeat'), s.beat < s.downbeatAt ? `Downbeat in ${s.downbeatAt - s.beat}` : 'Downbeat (D)');
    const cap = S.heatCap(s);
    set($('heatText'), s.scorch ? 'Flared out' : `Heat ${Math.round(s.heat)} / ${cap}`);
    set($('heatMult'), 'pay ×' + S.heatMult(s).toFixed(2));
    $('heatBar').style.transform = `scaleX(${s.heat / cap})`;

    const sig = s.worlds.map(w => w.type).join();
    if (sig !== shape) {
      shape = sig;
      buildWorlds();
      syncGlobes();
    }
    [...$('worlds').children].forEach((li, i) => {
      const w = s.worlds[i],
        q = S.levelQuote(s, i, want);
      li.classList.toggle('dark', w.dark);
      set(li.querySelector('.lvl'), `level ${w.lvl}`);
      set(li.querySelector('.tune b'), String(w.p));
      const [a, b] = li.querySelectorAll('.tune button');
      a.disabled = S.nextPeriod(s, i, -1) === null;
      b.disabled = S.nextPeriod(s, i, 1) === null;
      const buy = li.querySelector('.buy');
      buy.disabled = s.light < q.cost;
      set(
        buy.firstChild,
        `+${q.n} level${q.n > 1 ? 's' : ''}${Math.floor((w.lvl + q.n) / 10) > Math.floor(w.lvl / 10) ? ', doubles' : ''}`,
      );
      set(buy.lastChild, S.fmt(q.cost));
    });
    const full = s.worlds.length >= S.maxWorlds(s);
    $('orbit').disabled = !s.draft && (full || s.light < S.orbitCost(s));
    set(
      $('orbit'),
      s.draft
        ? 'Choose your new world'
        : full
          ? s.worlds.length < 8
            ? 'All orbits open. Relics add more.'
            : 'All eight orbits open'
          : `Open orbit ${s.worlds.length + 1} for ${S.fmt(S.orbitCost(s))}`,
    );
    for (const b of $('shop').querySelectorAll('button')) {
      const id = b.dataset.id,
        max = s.up[id] >= S.UPGRADES[id].max,
        c = S.upgradeCost(s, id);
      b.disabled = max || s.light < c;
      set(b, max ? 'Full' : S.fmt(c));
    }
    for (const n of $('shop').querySelectorAll('[data-n]'))
      set(n, s.up[n.dataset.n] ? String(s.up[n.dataset.n]) : '');
    const ash = S.ashFor(s);
    set(
      $('novaText'),
      ash
        ? 'End this star. You lose its light, worlds and workshop. Each ash you ever earn adds 5% to all pay.'
        : `A star must earn ${S.fmt(S.novaAt(s))} light before it can go. This one has earned ${S.fmt(s.run)}.`,
    );
    $('nova').disabled = !ash;
    $('nova').setAttribute('aria-pressed', s.armed);
    set(
      $('nova'),
      !ash ? 'Not bright enough yet' : s.armed ? 'Stand down' : `Arm for ${S.fmt(ash)} ash or more`,
    );
    set($('mute'), s.mute ? 'Sound is off' : 'Sound is on');
    $('auto').hidden = !s.relics.apprentice;
    set($('auto'), s.auto ? 'Apprentice is on' : 'Apprentice is off');
    for (const b of document.querySelectorAll('[data-act=want]'))
      b.setAttribute('aria-pressed', String(want) === (b.dataset.id === 'max' ? 'Infinity' : b.dataset.id));
  }
  const card = (act, id, t, foot = '', attr = '') =>
    `<button class="card" data-act="${act}" data-id="${id}" ${attr}><h3>${t.name}</h3><span>${t.rule}</span>${foot && `<em>${foot}</em>`}</button>`;
  function showDraft() {
    $('draftCards').innerHTML = s.draft.map(t => card('choose', t, S.TYPES[t])).join('');
    $('redraw').hidden = !s.relics.glance || s.redrawn;
    if (!$('draft').open) $('draft').showModal();
  }
  function showRelics() {
    const b = s.between;
    set(
      $('relicT'),
      b ? (novaGain ? `The star left ${S.fmt(novaGain.gain)} ash` : 'Between stars') : 'Relics',
    );
    set(
      $('relicLead'),
      `${b && novaGain?.count > 1 ? `Struck with ${novaGain.count} in line. ` : ''}You have ${S.fmt(s.ash)} ash to spend. Spent or not, all the ash you have earned adds ${S.fmt(s.ashTotal * 5)}% to pay.`,
    );
    $('relicCards').innerHTML = Object.entries(S.RELICS)
      .map(([id, r]) =>
        s.relics[id]
          ? card('relic', id, r, 'Owned', 'disabled').replace('"card"', '"card owned"')
          : card('relic', id, r, `${r.cost} ash`, s.ash < r.cost ? 'disabled' : ''),
      )
      .join('');
    $('starPick').hidden = !b;
    $('starCards').innerHTML = Object.entries(S.STARS)
      .map(([id, t]) =>
        s.novas < t.need
          ? card('star', id, { name: t.name, rule: `After ${t.need} supernovas` }, '', 'disabled')
          : card('star', id, t, `Ash ×${t.ash}`, `aria-pressed="${id === nextStar}"`),
      )
      .join('');
    set($('relicDone'), b ? 'Light the star' : 'Close');
    if (!$('relicBox').open) $('relicBox').showModal();
  }
  const act = {
    want: d => {
      want = d.id === 'max' ? Infinity : +d.id;
    },
    orbit: () => {
      if (s.draft || S.openOrbit(s)) showDraft();
    },
    choose: d => {
      if (S.choose(s, d.id)) {
        $('draft').close();
        tone(note(s.worlds.length - 1), 0.5, 1.4);
        refresh();
      }
    },
    redraw: () => {
      if (S.redraw(s)) showDraft();
    },
    tune: d => {
      gliding(() => S.retune(s, +d.id, +d.dir));
      refresh();
    },
    hold: d => doHold(+d.id),
    level: d => {
      if (S.buyLevel(s, +d.id, want)) {
        globes[d.id].pop = 0.5;
        tone(note(+d.id) * 2, 0.15, 0.2);
        refresh();
      }
    },
    up: d => {
      if (S.buyUpgrade(s, d.id)) {
        tone(520, 0.2, 0.3);
        refresh();
      }
    },
    arm: () => {
      s.armed = !s.armed;
    },
    downbeat: () => {
      if (!s.between && s.worlds.length && gliding(() => S.downbeat(s))) tone(130, 0.5, 0.6, 'sine', 260);
    },
    relics: () => showRelics(),
    rules: () => $('rules').showModal(),
    relic: d => {
      if (S.buyRelic(s, d.id)) {
        tone(660, 0.3, 0.8);
        save();
        showRelics();
      }
    },
    star: d => {
      nextStar = d.id;
      showRelics();
    },
    auto: () => {
      s.auto = !s.auto;
    },
    mute: () => {
      s.mute = !s.mute;
      if (out) out.gain.value = s.mute ? 0 : 0.3;
    },
    reset: () => $('wipe').showModal(), // confirm() is blocked in sandboxed frames
    wipe: () => {
      s = S.newGame();
      acc = 0;
      cometT = -1;
      birth = 0;
      $('wipe').close();
      paint();
      refresh();
      save();
    },
    close: (d, b) => b.closest('dialog').close(),
  };
  document.addEventListener('click', e => {
    wake();
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) {
      act[b.dataset.act](b.dataset, b);
      ui();
    }
  });
  $('relicDone').onclick = () => {
    if (s.between) {
      S.ignite(s, nextStar);
      novaGain = null;
      birth = 0;
      acc = 0;
      rate = 0;
      $('flash').style.opacity = 0;
      paint();
      save();
    }
    $('relicBox').close();
    ui();
  };
  for (const id of ['draft', 'relicBox'])
    $(id).addEventListener('close', () => {
      if (id === 'relicBox' && s.between) $(id).showModal();
    }); // nothing to go back to between stars
  function refresh() {
    rate = S.idleRate(s);
    ui();
  }

  /* ---------- loop ---------- */
  let prev = performance.now(),
    uiAt = 0,
    rateAt = 0;
  function frame(now) {
    const secs = (now - prev) / 1000,
      dt = Math.min(secs, 0.1);
    prev = now;
    wall = Date.now();
    if (!s.between) {
      if (secs > 900) toast(`While the tab slept: +${S.fmt(S.away(s, secs, 1))} light`);
      else {
        acc += secs / S.beatLen(s);
        const quiet = acc > 3;
        while (acc >= 1) {
          acc -= 1;
          onBeat(S.step(s), quiet);
        }
      }
    }
    if (now > rateAt) {
      rateAt = now + 2000;
      rate = S.idleRate(s);
    }
    if (now > uiAt) {
      uiAt = now + 80;
      ui();
    }
    draw(dt, now / 1000);
    drawScore();
    requestAnimationFrame(frame);
  }
  paint();
  resize();
  refresh();
  if (greeting) toast(greeting);
  if (s.between) {
    nextStar = s.star;
    showRelics();
  } else if (s.draft) showDraft();
  requestAnimationFrame(frame);
})();

// ---- controller ----
usePad({
  x: ['Space', 'Strike'],
  y: ['KeyC', 'Catch a comet'],
  b: null,
  start: null,
});
