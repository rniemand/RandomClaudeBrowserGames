// Draws a Sim, and never changes it. Pieces fly, fall and pile up here; in the rules they are simply somewhere else at once.

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), WHITE = new THREE.Color(0xffffff);
const tmp = { v: new THREE.Vector3(), w: new THREE.Vector3(), q: new THREE.Quaternion(), r: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler(0, 0, 0, 'YXZ'), o: new THREE.Object3D(), s: new THREE.Vector3(), c: new THREE.Color() };
const turned = (rx, ry, rz, out) => out.setFromEuler(tmp.e.set(rx, ry, rz, 'YXZ'));
const GHOSTS = 420, BITS = 260;

// The pieces of one site: one mesh for each kind, with every piece in it from first to last.
class Pieces {
  constructor(site, scene) {
    this.site = site;
    this.scene = scene;
    this.group = new THREE.Group();
    const { bricks, kinds } = site, n = bricks.length;
    this.slotOf = new Int16Array(n).fill(-1);
    this.shownY = new Float32Array(n);
    this.at = new Int16Array(n);
    this.flights = new Map();
    this.pos = Array.from({ length: n }, () => new THREE.Vector3());
    this.quat = Array.from({ length: n }, () => new THREE.Quaternion());
    this.size = new Float32Array(n).fill(1);
    const { fraction } = dice(site.i + 1);
    this.meshes = kinds.map((kind, k) => {
      const mine = bricks.map((b, i) => i).filter(i => bricks[i].k === k), { geometry, material } = shapeOf(kind.shape), own = new THREE.BufferGeometry();
      for (const name in geometry.attributes) own.setAttribute(name, geometry.attributes[name]);
      for (const g of geometry.groups) own.addGroup(g.start, g.count, g.materialIndex);
      const glow = new THREE.InstancedBufferAttribute(new Float32Array(mine.length), 1), mesh = new THREE.InstancedMesh(own, material, mine.length), base = new THREE.Color(kindColour(site, k));
      own.setAttribute('aGlow', glow);
      mesh.glow = glow;
      mesh.kind = k;
      mine.forEach((i, j) => {
        this.at[i] = j;
        // No two bricks come out of the kiln the same.
        const v = 0.86 + fraction() * 0.24;
        mesh.setColorAt(j, tmp.c.copy(base).multiplyScalar(v).offsetHSL((fraction() - 0.5) * 0.012, 0, 0));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      // Far enough round the site for whatever does not fly away.
      const mid = tmp.v.set((site.x + site.heap.x) / 2, 3, (site.z + site.heap.z) / 2);
      mesh.boundingSphere = new THREE.Sphere(mid.clone(), 13);
      this.group.add(mesh);
      return mesh;
    });
    // What was laid before gets a slot of its kind.
    const free = site.kinds.map(() => []);
    site.slots.forEach((o, i) => { if (site.laid[i]) free[o.k].push(i); });
    bricks.forEach((b, i) => { if (site.state[i] === 2) this.slotOf[i] = free[b.k].pop(); this.shownY[i] = site.y[i]; this.rest(i, this.pos[i], this.quat[i]); this.write(i); });
    this.version = site.version;
    scene.add(this.group);
  }
  drop() {
    this.scene.remove(this.group);
    for (const m of this.meshes) { m.geometry.dispose(); m.dispose(); }
  }
  // Where a piece lies when nobody holds it.
  rest(i, p, q) {
    const s = this.site, slot = this.slotOf[i];
    if (slot >= 0) {
      const o = s.slots[slot];
      p.set(o.x, o.y, o.z);
      turned(o.rx, o.ry, 0, q);
      if (o.spin !== undefined) {
        const [, hy, hz] = s.plan.hub, a = o.spin + (this.turn ?? 0), r = 5.2 * U;
        tmp.w.set(Math.sin(a) * r, hy + Math.cos(a) * r, hz).applyAxisAngle(UP, s.yaw);
        p.set(s.x + tmp.w.x, tmp.w.y, s.z + tmp.w.z);
        q.multiply(tmp.r.setFromAxisAngle(tmp.w.set(0, 0, 1), -a));
      }
      return;
    }
    const b = s.bricks[i], size = s.kinds[b.k].size, flat = size[2] < Math.min(size[0], size[1]) * 0.7, big = Math.max(...size) > 1.5;
    p.set(b.x, this.shownY[i], b.z);
    const k = big ? 0.35 : Math.min(1, 0.35 + s.y[i] * 0.8);
    turned((flat ? Math.PI / 2 : 0) + b.rx * k, b.ry, b.rz * k, q);
  }
  write(i) {
    const mesh = this.meshes[this.site.bricks[i].k];
    mesh.setMatrixAt(this.at[i], tmp.m.compose(this.pos[i], this.quat[i], tmp.s.setScalar(this.size[i])));
    mesh.instanceMatrix.needsUpdate = true;
  }
  fly(i, time, high, low = false) { this.flights.set(i, { p: this.pos[i].clone(), q: this.quat[i].clone(), size: this.size[i], t: 0, time, high, low }); }
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 26, 130);
    this.camera = new THREE.PerspectiveCamera(66, 1, 0.06, 300);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 });
    this.scene.add(this.sun, this.sun.target);
    this.wind = { value: 0 };
    this.quality = 1;
    this.slow = 0;
    this.time = 0;
    this.sway = 0;
    this.garden();
    this.actors();
    this.helpers2D();
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  resize() {
    fitView(this.renderer, this.camera);
    if (this.quality < 1) { const { clientWidth: w, clientHeight: h } = this.renderer.domElement.parentElement; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.quality); this.renderer.setSize(w, h, false); }
    // An upright screen sees less to the sides, so it gets a wider view.
    const a = this.camera.aspect;
    this.camera.fov = a > 1.2 ? 62 : a > 0.9 ? 68 : Math.min(84, 2 * Math.atan(Math.tan(0.47) / a) * 180 / Math.PI);
    this.camera.updateProjectionMatrix();
  }

  // ---- what always stays ----
  garden() {
    const far = 75, g = new THREE.PlaneGeometry(far * 2, far * 2, 190, 190).rotateX(-Math.PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const soil = pixels(i => 0.68 + FINE[i] * 0.26 + BROAD[i] * 0.14 - pit(i) * 0.2, { repeat: 95 }), bump = pixels(i => FINE[i], { data: true, repeat: 95 });
    this.ground = put(this.scene, g, standard({ map: soil, bumpMap: bump, bumpScale: 3, roughness: 1, vertexColors: true }));
    this.ground.castShadow = false;
    this.scene.add(landmarks());
    this.fence = new THREE.InstancedMesh(upright(worn(7.9, 30, 1.2, 0.25)), standard({ map: WOOD.clone(), color: 0xd2b48e, roughness: 0.95 }), 46);
    this.fence.material.map.repeat.set(0.03, 0.09);
    for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 60; pose(tmp.o, [Math.sin(a) * r, 13 + Math.sin(i * 7.3) * 0.7, Math.cos(a) * r], [1], [0, a, Math.sin(i * 3.1) * 0.008]); tmp.o.updateMatrix(); this.fence.setMatrixAt(i, tmp.o.matrix); }
    this.scene.add(this.fence);
    // Grass: long outside the town, tufts inside. One blade is a strip that bends in the wind.
    const blade = new THREE.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0), p = blade.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y ** 1.7 * 0.94)); p.setZ(i, y * y * 0.32 - Math.abs(p.getX(i)) * 0.25); }
    blade.computeVertexNormals();
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const v = 0.42 + p.getY(i) * 0.75; col.set([v, v, v], i * 3); }
    blade.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.grassStuff = standard({ side: THREE.DoubleSide, roughness: 0.62, vertexColors: true });
    this.grassStuff.onBeforeCompile = s => {
      s.uniforms.uWind = this.wind;
      s.vertexShader = `uniform float uWind;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27;\ntransformed.z += position.y * position.y * (sin(uWind * 1.3 + ph) * 0.09 + sin(uWind * 2.9 + ph * 3.0) * 0.03);');
    };
    const { fraction } = dice(99), clear = (x, z, more) => LAID_OUT.every(s => Math.hypot(x - s.x, z - s.z) > s.reachOut + 1.1 + more && Math.hypot(x - s.heap.x, z - s.heap.z) > s.heap.r + 0.5 + more) && LANDMARKS.every(l => Math.hypot(x - l.x, z - l.z) > l.r + 0.3);
    const blades = [];
    for (let i = 0; i < 5200; i++) { const a = fraction() * 6.283, r = 31.5 + fraction() ** 1.5 * 25, x = Math.sin(a) * r, z = Math.cos(a) * r; if (LANDMARKS.every(l => Math.hypot(x - l.x, z - l.z) > l.r * 0.8)) blades.push([x, z, 0.28 + fraction() * 0.25, 2.2 + fraction() * 5.4]); }
    for (let i = 0; i < 900; i++) {
      const a = fraction() * 6.283, r = 3 + fraction() * 28, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!clear(x, z, 0) || this.path(x, z) > 0.25 || Math.hypot(x - HOME.x, z - HOME.z) < 1.6) continue;
      for (let k = 0; k < 7; k++) blades.push([x + (fraction() - 0.5) * 0.7, z + (fraction() - 0.5) * 0.7, 0.045 + fraction() * 0.035, 0.12 + fraction() ** 2 * 0.36]);
    }
    this.grass = new THREE.InstancedMesh(blade, this.grassStuff, blades.length);
    blades.forEach(([x, z, w, h], i) => { pose(tmp.o, [x, -0.03, z], [w, h, h], [0, fraction() * 6.283, 0]); tmp.o.updateMatrix(); this.grass.setMatrixAt(i, tmp.o.matrix); this.grass.setColorAt(i, tmp.c.set(0xffffff)); });
    this.grass.receiveShadow = true;
    this.scene.add(this.grass);
    this.grassHeights = blades.map(b => b[3]);
    // Pebbles along the paths, daisies in the long grass, mushrooms in the corners.
    const stone = new THREE.IcosahedronGeometry(1, 1), sp = stone.attributes.position;
    for (let i = 0; i < sp.count; i++) { const v = tmp.v.fromBufferAttribute(sp, i), k = 1 + Math.sin(v.x * 3 + v.y * 2) * 0.09 + Math.sin(v.z * 4) * 0.07; sp.setXYZ(i, v.x * k, v.y * k * 0.62, v.z * k * 0.85); }
    stone.computeVertexNormals();
    const pebbles = [];
    for (let i = 0; i < 2600 && pebbles.length < 520; i++) { const a = fraction() * 6.283, r = 2 + fraction() * 28, x = Math.sin(a) * r, z = Math.cos(a) * r, on = this.path(x, z); if (on > 0.12 && on < 0.6 && clear(x, z, -0.4)) pebbles.push([x, z, 0.05 + fraction() ** 3 * 0.24]); }
    const stones = new THREE.InstancedMesh(metric(stone), standard({ map: CLAY, bumpMap: CLAY_BUMP, roughness: 0.85 }), pebbles.length);
    pebbles.forEach(([x, z, r], i) => { pose(tmp.o, [x, r * 0.25, z], [r], [0, fraction() * 6, 0]); tmp.o.updateMatrix(); stones.setMatrixAt(i, tmp.o.matrix); stones.setColorAt(i, tmp.c.set([0xb9b2a4, 0x9b958c, 0xc9b99b, 0x857f7a][i % 4])); });
    stones.castShadow = stones.receiveShadow = true;
    this.scene.add(stones);
    const petals = [], stalks = [], petal = new THREE.SphereGeometry(1, 5, 3);
    for (let i = 0; i < 18; i++) petals.push(tint(placed(petal, [Math.sin(i * 0.349) * 0.62, 0.02, Math.cos(i * 0.349) * 0.62], [0, i * 0.349, 0], [0.13, 0.025, 0.42]), 0xffffff));
    petals.push(tint(placed(DOT, [0, 0.04, 0], [], [0.27, 0.13, 0.27]), 0xf0b020));
    this.flowers = new THREE.InstancedMesh(mergeGeometries(petals), standard({ vertexColors: true, roughness: 0.7 }), 90);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5), standard({ color: 0x5f8a3c }), 90);
    for (let i = 0; i < 90; i++) {
      const garden = i >= 46, a = garden ? 0 : i / 46 * 6.283 + fraction() * 0.1, r = 32.5 + fraction() * 9, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 3 + fraction() * 4.5, size = 0.9 + fraction() * 0.8;
      stalks.push({ x, z, h, size, tilt: fraction() * 0.6 - 0.3, garden });
    }
    // Four grow where each heap was, once its building stands.
    LAID_OUT.forEach((s, n) => { for (let k = 0; k < 4; k++) Object.assign(stalks[46 + n * 4 + k], { site: n, x: s.heap.x + Math.sin(k * 1.7 + n) * (0.4 + k * 0.35), z: s.heap.z + Math.cos(k * 1.7 + n) * (0.4 + k * 0.35), h: 0.7 + k * 0.28, size: 0.5 }); });
    this.stalks = stalks;
    this.stem = stem;
    this.flowers.castShadow = stem.castShadow = true;
    this.flowers.frustumCulled = stem.frustumCulled = false;
    this.scene.add(this.flowers, stem);
    const cap = lathe([[0, 0.9], [0.5, 0.82], [0.95, 0.45], [1.08, 0.08], [0.95, 0], [0.2, 0.1]], 26), foot = standard({ color: 0xeee3cc, roughness: 0.8 }), red = standard({ color: 0xc23a2c, roughness: 0.35, side: THREE.DoubleSide }), spot = standard({ color: 0xf6efe0 });
    for (const [x, z, h] of [[-9, -28, 2.6], [-7.2, -29, 1.5], [29.5, 6, 2.8], [28.5, 8.5, 1.7], [-22.5, 20.5, 2.4], [-21, 22.4, 3.4], [8.5, 29, 1.8]]) {
      put(this.scene, ROD, foot, [x, h / 2, z], [h * 0.13, h, h * 0.13]);
      put(this.scene, cap, red, [x, h * 0.86, z], [h * 0.52]);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + i * 0.08; put(this.scene, BALL, spot, [x + Math.sin(a) * r * h * 0.52, h * 0.86 + (0.9 - r * r * 0.75) * h * 0.51, z + Math.cos(a) * r * h * 0.52], [h * 0.045, h * 0.018, h * 0.045]); }
    }
  }
  // How much of a path there is here, from 0 to 1.
  path(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(x, -z), step = Math.PI * 2 / 9, off = Math.abs(a / step - Math.round(a / step)) * step * r, rough = Math.sin(x * 1.7) * 0.18 + Math.sin(z * 2.1 + x) * 0.16;
    return Math.max(smooth(1.5, 0.7, Math.abs(r - 8.2) + rough), r > 7.5 && r < 21 ? smooth(1.3, 0.6, off + rough) : 0, smooth(3.4, 2.4, r + rough));
  }
  season(sim) {
    const year = YEAR[sim.season % 4], p = this.ground.geometry.attributes.position, c = this.ground.geometry.attributes.color;
    const earth = new THREE.Color(year.ground), moss = mixed(year.ground, year.grass, 0.72), worn2 = mixed(year.ground, sim.season % 4 === 3 ? 0xb7a68c : 0xd8c29a, 0.55), rough = mixed(year.ground, 0x5f4c38, 0.4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), n = BROAD[(Math.floor(z * 2.3 + 600) % GRAIN) * GRAIN + Math.floor(x * 2.3 + 600) % GRAIN];
      tmp.c.copy(moss).lerp(earth, smooth(0.42, 0.68, n)).lerp(worn2, this.path(x, z));
      for (const s of LAID_OUT) tmp.c.lerp(rough, smooth(s.heap.r + 0.9, s.heap.r - 0.8, Math.hypot(x - s.heap.x, z - s.heap.z) + (n - 0.5) * 1.6) * 0.7);
      tmp.c.multiplyScalar(0.88 + n * 0.3);
      c.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b);
    }
    c.needsUpdate = true;
    const { fraction } = dice(4), green = new THREE.Color(year.grass), tip = new THREE.Color(year.tip);
    this.grassHeights.forEach((h, i) => this.grass.setColorAt(i, tmp.c.copy(green).lerp(tip, fraction() ** 2 * 0.8).multiplyScalar(0.8 + fraction() * 0.45)));
    this.grass.instanceColor.needsUpdate = true;
    for (let i = 0; i < 90; i++) this.flowers.setColorAt(i, tmp.c.copy(mixed(year.bloom, 0xe58fb0, i % 3 === 1 ? 0.6 : 0)));
    this.flowers.instanceColor.needsUpdate = true;
    this.sky?.dispose();
    this.sky = skyPicture(year);
    this.scene.background = this.scene.environment = this.sky;
    this.scene.environmentIntensity = 0.9;
    this.scene.fog.color.set(year.fog);
    this.sun.color.set(year.sun);
    this.sun.intensity = year.power;
    this.air = year.air;
  }
  // A new game, a loaded one, or another season.
  reset(sim) {
    for (const p of this.pieces ?? []) { p.drop(); this.scene.remove(p.frame, p.lost); }
    this.season(sim);
    this.pieces = sim.sites.map(s => {
      const p = new Pieces(s, this.scene);
      p.frame = frame(s);
      p.lost = lostModel(lostShape(sim.season % 4, s.i), sim.season % 4);
      p.lost.visible = false;
      this.scene.add(p.frame, p.lost);
      return p;
    });
    this.owners = new Map();
    this.snailAt = [sim.me.x + 1.4, sim.me.z + 1, 0];
    this.fallen = 0;
    this.ready = false;
  }

  // ---- those who move ----
  actors() {
    const { body, coat, arm, leg } = mouseParts(), n = 32, fur = standard({ vertexColors: true, roughness: 0.95 }), cloth = standard({ vertexColors: true, roughness: 0.9 });
    const many = (g, m, count) => { const mesh = new THREE.InstancedMesh(g, m, count); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh); return mesh; };
    this.mice = { body: many(body, fur, n), coat: many(coat, cloth, n), arm: many(arm, fur, n * 2), leg: many(leg, fur, n * 2), hat: many(tint(metric(lathe([[0.22, 0], [0.22, 0.02], [0.16, 0.03], [0.145, 0.1], [0.09, 0.15], [0, 0.165]], 16).toNonIndexed()), 0xd8452f), cloth, 6) };
    for (let i = 0; i < n; i++) {
      // The first six are helpers.
      const f = tmp.c.set(FURS[i % FURS.length]);
      this.mice.body.setColorAt(i, f);
      for (const s of [0, 1]) { this.mice.arm.setColorAt(i * 2 + s, f); this.mice.leg.setColorAt(i * 2 + s, f); }
      this.mice.coat.setColorAt(i, tmp.c.set(i < 6 ? 0xe8a02c : COATS[i % COATS.length]));
    }
    this.snail = snailModel();
    this.scene.add(this.snail);
    this.ants = many(mergeGeometries([[0, 0, 0.06, 0.05], [0, 0.01, 0, 0.035], [0, 0, -0.08, 0.06]].map(([x, y, z, r]) => placed(BALL, [x, y, z], [], [r, r * 0.8, r * 1.25]))), standard({ color: 0x2a1a14, roughness: 0.25 }), 60);
    this.ants.count = 0;
    // Your own paws, under the stack.
    this.paws = [-1, 1].map(s => {
      const g = new THREE.Group(), furry = standard({ color: 0xa98262, roughness: 0.95 }), pad = standard({ color: 0xe7a79a, roughness: 0.6 });
      put(g, BALL, furry, [0, 0, 0.16], [0.055, 0.05, 0.2]);
      put(g, BALL, pad, [0, 0.005, -0.04], [0.06, 0.035, 0.065]);
      for (let i = -1; i <= 1; i++) put(g, BALL, pad, [i * 0.036, 0.012, -0.1], [0.017, 0.017, 0.035]);
      g.side = s;
      g.traverse(o => { o.castShadow = false; });
      this.scene.add(g);
      return g;
    });
  }
  helpers2D() {
    // Outlines where a piece can go.
    const stuff = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uPulse: PULSE },
      vertexShader: 'attribute vec4 aTone; varying vec2 vUv; varying vec4 vTone; varying vec3 vSize; varying vec3 vN; void main(){ vUv = uv; vTone = aTone; vN = abs(normal); vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uPulse; varying vec2 vUv; varying vec4 vTone; varying vec3 vSize; varying vec3 vN; void main(){ vec2 s = vN.x > 0.5 ? vSize.zy : vN.y > 0.5 ? vSize.xz : vSize.xy; vec2 d = min(vUv, 1.0 - vUv) * s; float e = min(d.x, d.y); float w = max(0.02, fwidth(e) * 1.6); float line = 1.0 - smoothstep(w * 0.6, w, e); float a = mix(0.13 + 0.12 * uPulse, 0.95, line) * vTone.w; gl_FragColor = vec4(mix(vTone.rgb, vec3(1.0, 0.98, 0.88), line * 0.75), a); #include <colorspace_fragment>\n }'.replace('#include', '\n#include'),
    });
    const g = new THREE.BoxGeometry(1, 1, 1);
    this.tones = new THREE.InstancedBufferAttribute(new Float32Array(GHOSTS * 4), 4);
    g.setAttribute('aTone', this.tones);
    this.ghosts = new THREE.InstancedMesh(g, stuff, GHOSTS);
    this.ghosts.frustumCulled = false;
    this.ghosts.renderOrder = 5;
    this.scene.add(this.ghosts);
    // Dust, crumbs and petals.
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), BITS);
    this.bits.frustumCulled = false;
    this.loose = [];
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, tmp.c.set(0xffffff));
    this.scene.add(this.bits);
    const arrow = mergeGeometries([placed(new THREE.ConeGeometry(0.42, 0.7, 4), [0, 0, 0], [Math.PI, 0, 0]), placed(new THREE.BoxGeometry(0.26, 0.6, 0.26), [0, 0.6, 0], [0, Math.PI / 4, 0])]);
    this.arrow = new THREE.Mesh(arrow, new THREE.MeshLambertMaterial({ color: 0xffb52e, emissive: 0xff9a1e, emissiveIntensity: 0.55, fog: false }));
    this.scene.add(this.arrow);
  }
  bit(x, y, z, color, { speed = 1, up = 1, size = 0.035, life = 0.6, fall = 6 } = {}) {
    if (this.loose.length >= BITS) this.loose.shift();
    const a = Math.random() * 6.283, v = Math.random() * speed;
    this.loose.push({ x, y, z, vx: Math.sin(a) * v, vy: Math.random() * up, vz: Math.cos(a) * v, color, size: size * (0.6 + Math.random() * 0.8), life, t: 0, fall, spin: Math.random() * 6 });
  }

  // ---- things that happened ----
  happen(e, sim) {
    const p = e.s !== undefined && this.pieces[e.s], key = e.s * 10000 + e.i;
    if (e.type === 'grab') {
      this.owners.set(key, e.by);
      p.fly(e.i, e.by === 'ants' ? 1 + Math.random() * 0.8 : 0.24, e.by === 'ants' ? 0 : 0.35, e.by === 'ants');
      if (e.by === 'me') { this.grip = 1; const b = p.pos[e.i]; for (let n = 0; n < 2; n++) this.bit(b.x, b.y, b.z, 0xb59a7a, { size: 0.025 }); }
    }
    if (e.type === 'back') { this.owners.delete(key); p.shownY[e.i] = sim.sites[e.s].y[e.i]; p.fly(e.i, 0.4, 0.7); }
    if (e.type === 'lay') {
      this.owners.delete(key);
      p.slotOf[e.i] = e.slot;
      const far = p.pos[e.i].distanceTo(tmp.v.set(e.x, e.y, e.z));
      p.fly(e.i, 0.16 + Math.min(0.3, far * 0.035), Math.min(1.6, 0.25 + far * 0.11));
      p.flights.get(e.i).land = true;
    }
    if (e.type === 'done') { const s = sim.sites[e.s]; for (let i = 0; i < 170; i++) { const a = Math.random() * 6.283; this.bit(s.x + Math.sin(a) * s.reachOut, 1 + Math.random() * 4, s.z + Math.cos(a) * s.reachOut, [0xf2c230, 0xe76f51, 0x7fc4cf, 0xf4ead0, 0xd565a4][i % 5], { speed: 3, up: 6, size: 0.05, life: 2.6, fall: 4 }); } this.cheer = 6; }
    if (e.type === 'lost') { const s = sim.sites[e.s]; for (let i = 0; i < 26; i++) this.bit(s.lost.x, 0.6, s.lost.z, 0xffd75a, { speed: 2, up: 4, size: 0.04, life: 1 }); }
    if (e.type === 'puff') for (let i = 0; i < 16; i++) this.bit(sim.me.x, sim.me.y + 0.3, sim.me.z, 0xffffff, { speed: 1.4, up: 0.8, size: 0.03, life: 1.4, fall: 0.5 });
    if (e.type === 'chime') this.cheer = 4;
  }

  // ---- every frame ----
  // The direction from the eye through a place on the page.
  ray(x, y) {
    const c = this.renderer.domElement.getBoundingClientRect(), v = tmp.v.set((x - c.left) / c.width * 2 - 1, 1 - (y - c.top) / c.height * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    return { x: v.x, y: v.y, z: v.z };
  }
  onScreen(x, y, z) {
    const v = tmp.v.set(x, y, z).project(this.camera);
    return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? [v.x / 2 + 0.5, 0.5 - v.y / 2] : null;
  }
  eyes(sim, dt) {
    const m = sim.me, c = this.camera;
    this.sway += dt * Math.min(9, (m.went ?? 0) * 2.1) * (m.ground ? 1 : 0);
    c.position.set(m.x, m.y + EYE + Math.sin(this.sway * 2) * 0.012 * Math.min(1, m.went ?? 0), m.z);
    c.rotation.set(m.pitch, m.yaw, 0, 'YXZ');
    c.updateMatrixWorld();
  }
  // Where the n-th piece in your arms goes, and how big it looks there.
  inArms(n, all, size, p, q) {
    const c = this.camera, narrow = c.aspect < 1, long = Math.max(...size), k = Math.min(0.36, 0.27 / long) * (all > 6 ? 0.8 : 1), h = Math.min(size[1], 0.6) * k;
    const low = narrow ? -0.52 : -0.4;
    // Up to six on top of each other, then a second pile beside it, and so on. A tall one would hide the wall.
    const piles = Math.max(1, Math.ceil(all / 6)), pile = Math.floor(n / 6), y = n % 6;
    const wide = Math.min(size[0] * k * 1.05, 0.3), x = (narrow ? 0.13 : 0.4) + (pile - (piles - 1) / 2) * wide * (narrow ? 0.6 : 0.8), bob = Math.sin(this.sway) * 0.008 * Math.min(1, piles);
    p.set(x + bob, low + h * (y + 0.5) - (this.dip ?? 0) * 0.1, -0.82 + pile * 0.02).applyMatrix4(c.matrixWorld);
    q.copy(c.quaternion).multiply(turned(0.12, 0.35 + Math.sin(n * 5.3) * 0.07, 0, tmp.r));
    if (size[2] < size[1] * 0.4) q.multiply(turned(-0.5, 0, 0, tmp.r));
    return k;
  }
  draw(sim, dt, { aim = null, active = true } = {}) {
    this.time += dt;
    this.wind.value = this.time;
    PULSE.value = 0.45 + 0.45 * Math.sin(this.time * 4.2);
    this.eyes(sim, dt);
    const m = sim.me;
    // The sun follows in steps, so that shadows do not swim.
    const sx = Math.round(m.x / 2) * 2, sz = Math.round(m.z / 2) * 2;
    this.sun.position.set(sx + 17, 30, sz + 19);
    this.sun.target.position.set(sx, 0, sz);
    this.pack(sim, dt);
    this.light(sim, aim, active);
    this.people(sim, dt);
    this.small(sim, dt);
    this.renderer.render(this.scene, this.camera);
    this.ready = true;
  }
  // Every piece that is not lying still.
  pack(sim, dt) {
    const move = (p, i, pos, quat, size) => {
      const f = p.flights.get(i);
      if (f) {
        f.t += dt;
        const t = Math.min(1, f.t / f.time), k = f.fall ? t * t : t * (2 - t);
        p.pos[i].lerpVectors(f.p, pos, k);
        if (f.low) { p.pos[i].y = Math.max(0.24, p.pos[i].y * smooth(0.75, 1, t) + 0.24 * (1 - smooth(0.75, 1, t))) + Math.abs(Math.sin(f.t * 24)) * 0.02; }
        p.pos[i].y += Math.sin(t * Math.PI) * f.high;
        p.quat[i].slerpQuaternions(f.q, quat, k);
        p.size[i] = f.size + (size - f.size) * k;
        if (t >= 1) {
          p.flights.delete(i);
          if (f.land) { for (let n = 0; n < 4; n++) this.bit(pos.x, pos.y - 0.1, pos.z, 0xd8c6a4, { size: 0.03, speed: 1.3 }); this.onLand?.(p.site, i); }
        }
      } else { p.pos[i].copy(pos); p.quat[i].copy(quat); p.size[i] = size; }
      p.write(i);
    };
    const pos = this.goalP ??= new THREE.Vector3(), quat = this.goalQ ??= new THREE.Quaternion(), held = new Set();
    for (const mesh of this.pieces.flatMap(p => p.meshes)) mesh.frustumCulled = true;
    const carry = (s, i, size) => { const p = this.pieces[s], k = p.site.bricks[i].k; held.add(s * 10000 + i); p.meshes[k].frustumCulled = false; move(p, i, pos, quat, size); };
    let inBasket = 0;
    const arms = sim.armsHold;
    this.dip = Math.max(0, (this.dip ?? 0) - dt * 6);
    sim.stacks.forEach((q, n) => {
      const size = sim.sites[q.s].kinds[q.k].size, load = sim.sites[q.s].kinds[q.k].load, fits = n ? 0 : Math.max(1, Math.floor(arms / load)), first = Math.max(0, q.list.length - fits);
      q.list.forEach((i, j) => {
        if (!n && j >= first) { const k = this.inArms(j - first, q.list.length - first, size, pos, quat); carry(q.s, i, k); return; }
        // The rest rides in the basket.
        const b = inBasket++, a = b * 2.4, r = 0.1 + (b % 5) * 0.055, k = 0.36 / Math.max(...size);
        pos.set(Math.sin(a) * r, 1.05 + Math.floor(b / 5) * 0.07, Math.cos(a) * r - 0.06).applyMatrix4(this.snail.matrixWorld);
        turned(0.3 * Math.sin(b), b * 1.3, 0.3 * Math.cos(b), quat);
        carry(q.s, i, k);
      });
    });
    for (const h of sim.helpers) if (h.job) {
      const size = sim.sites[h.job.s].kinds[h.job.k].size, k = Math.min(0.62, 0.42 / Math.max(...size) * 1.35);
      h.job.list.forEach((i, j) => { pos.set(h.x + Math.sin(h.yaw) * 0.3, 0.42 + j * Math.min(size[1], 0.5) * k + sim.sites[h.job.s].mound(h.x, h.z), h.z + Math.cos(h.yaw) * 0.3); turned(0, h.yaw, 0, quat); carry(h.job.s, i, k); });
    }
    for (const p of this.pieces) {
      // The heap sinks where something was taken out.
      if (p.version !== p.site.version) {
        p.version = p.site.version;
        for (let i = 0; i < p.shownY.length; i++) if (!p.site.state[i] && Math.abs(p.shownY[i] - p.site.y[i]) > 0.012) {
          if (!p.flights.has(i)) { p.fly(i, Math.min(0.4, 0.12 + Math.sqrt(Math.abs(p.shownY[i] - p.site.y[i])) * 0.25), 0); p.flights.get(i).fall = true; }
          p.shownY[i] = p.site.y[i];
        }
      }
      if (p.site.plan.hub && p.site.done) { p.turn = (p.turn ?? 0) + dt * 0.7; p.site.slots.forEach((o, n) => { if (o.spin !== undefined) { const i = p.slotOf.indexOf(n); if (i >= 0 && !p.flights.has(i)) { p.rest(i, pos, quat); move(p, i, pos, quat, 1); } } }); }
      for (const i of [...p.flights.keys()]) if (!held.has(p.site.i * 10000 + i)) { p.meshes[p.site.bricks[i].k].frustumCulled = false; p.rest(i, pos, quat); move(p, i, pos, quat, 1); }
    }
  }
  // What glows, the outlines and the arrow.
  light(sim, aim, active) {
    const lit = sim.lit, on = lit ? `${lit.s},${lit.k}` : '', aimed = aim?.type === 'brick' ? `${aim.s},${aim.i}` : '', total = this.pieces.reduce((n, p) => n + p.site.version, 0), key = `${on}|${aimed}|${total}|${sim.town}`;
    if (key !== this.litKey) {
      this.litKey = key;
      for (const p of this.pieces) for (const mesh of p.meshes) {
        const shine = lit?.s === p.site.i && lit.k === mesh.kind, near = aim?.type === 'brick' && aim.s === p.site.i && aim.k === mesh.kind;
        if (!shine && !near && !mesh.shone) continue;
        mesh.glow.array.fill(0);
        if (shine) p.site.bricks.forEach((b, i) => { if (b.k === mesh.kind && !p.site.state[i]) mesh.glow.array[p.at[i]] = 1; });
        if (near) mesh.glow.array[p.at[aim.i]] = 2;
        mesh.glow.needsUpdate = true;
        mesh.shone = shine || near;
      }
    }
    // Outlines: for what you carry, or faintly for what you should fetch.
    let n = 0;
    const s = sim.current, held = sim.stacks.map(q => `${q.s},${q.k}`);
    const ghost = (site, i, alpha, big = 1) => {
      if (n >= GHOSTS) return;
      const o = site.slots[i], [w, h, d] = o.size;
      turned(o.rx, o.ry, 0, tmp.q);
      tmp.v.set(o.x, o.y, o.z);
      if (o.spin !== undefined) { const [, hy, hz] = site.plan.hub, r = 5.2 * U; tmp.w.set(Math.sin(o.spin) * r, hy + Math.cos(o.spin) * r, hz).applyAxisAngle(UP, site.yaw); tmp.v.set(site.x + tmp.w.x, tmp.w.y, site.z + tmp.w.z); tmp.q.multiply(tmp.r.setFromAxisAngle(tmp.w.set(0, 0, 1), -o.spin)); }
      this.ghosts.setMatrixAt(n, tmp.m.compose(tmp.v, tmp.q, tmp.s.set(w * big, h * big, d * big)));
      tmp.c.set(kindColour(site, o.k)).lerp(WHITE, 0.25);
      this.tones.array.set([tmp.c.r, tmp.c.g, tmp.c.b, alpha], n * 4);
      n++;
    };
    if (s && active) for (const i of s.open) {
      const k = `${s.i},${s.slots[i].k}`;
      if (aim?.type === 'slot' && aim.s === s.i && aim.i === i) ghost(s, i, 1.6, 1.06);
      else if (held.includes(k)) ghost(s, i, 1);
      else if (!held.length && k === on) ghost(s, i, 0.4);
    }
    this.ghosts.count = n;
    this.ghosts.instanceMatrix.needsUpdate = this.tones.needsUpdate = true;
    const full = s && (sim.stacks.length && (sim.load >= sim.holds || !lit || lit.s !== s.i)), at = s && (full ? { x: s.x, z: s.z, y: Math.min(9, (s.plan.H ?? 5) * U + 3.4) } : { x: s.heap.x, z: s.heap.z, y: 3.6 });
    this.arrow.visible = !!s && active && Math.hypot(at.x - sim.me.x, at.z - sim.me.z) > (full ? sim.layReach + 2.5 : sim.grabReach + s.heap.r + 1.5);
    if (at) this.arrow.position.set(at.x, at.y + Math.sin(this.time * 3.4) * 0.25, at.z);
    this.arrow.rotation.y = this.time * 1.6;
    for (const p of this.pieces) {
      p.lost.visible = p.site.lostSeen && sim.unlocked(p.site);
      if (p.lost.visible) { p.lost.position.set(p.site.lost.x, p.site.mound(p.site.lost.x, p.site.lost.z) + 0.5 + Math.sin(this.time * 2) * 0.05, p.site.lost.z); p.lost.rotation.y = this.time; }
    }
  }
  people(sim, dt) {
    const { body, coat, arm, leg, hat } = this.mice, o = tmp.o, joint = new THREE.Matrix4(), all = new THREE.Matrix4();
    this.cheer = Math.max(0, (this.cheer ?? 0) - dt);
    let n = 0;
    const mouse = (x, y, z, yaw, walk, { arms = 0, hop = 0, size = 1, helper = -1, wave = false }) => {
      const t = this.time * 11 * walk + n, swing = walk ? Math.sin(t) : 0;
      pose(o, [x, y + Math.abs(swing) * 0.03 + hop, z], [size], [0, yaw, walk ? Math.sin(t) * 0.05 : 0]);
      o.updateMatrix();
      all.copy(o.matrix);
      body.setMatrixAt(n, all);
      coat.setMatrixAt(n, all);
      for (const s of [0, 1]) {
        const side = s ? 1 : -1, lift = arms ? -1.35 : wave && s ? -2.7 + Math.sin(this.time * 9) * 0.3 : swing * side * 0.7;
        pose(o, [side * 0.185, 0.47, 0.03], [1], [lift, 0, side * (arms ? -0.25 : 0.3)]);
        o.updateMatrix();
        arm.setMatrixAt(n * 2 + s, joint.multiplyMatrices(all, o.matrix));
        pose(o, [side * 0.09, 0.17, 0], [1], [-swing * side * 0.7, 0, 0]);
        o.updateMatrix();
        leg.setMatrixAt(n * 2 + s, joint.multiplyMatrices(all, o.matrix));
      }
      if (helper >= 0) { pose(o, [0, 0.775, 0.02], [1], [-0.08, 0, 0]); o.updateMatrix(); hat.setMatrixAt(helper, joint.multiplyMatrices(all, o.matrix)); }
      n++;
    };
    for (let i = 0; i < 6; i++) {
      const h = sim.helpers[i];
      if (!h) { mouse(0, -9, 0, 0, 0, { helper: i }); continue; }
      const site = h.job && sim.sites[h.job.s];
      mouse(h.x, site && !site.done ? site.mound(h.x, h.z) : 0, h.z, h.yaw, h.walk, { arms: h.job?.list.length ?? 0, helper: i, hop: this.cheer ? Math.abs(Math.sin(this.time * 8 + i)) * 0.3 : 0 });
    }
    // Two mice for every finished building. They walk round the green and wave when you come near.
    for (const s of sim.sites) for (let k = 0; k < 2; k++) {
      if (!s.done) continue;
      const way = k ? 1 : -1, own = s.i * 2 + k, t = this.time * (0.05 + own % 5 * 0.006) * way + own * 2.1, r = 7.1 + own % 4 * 0.72, x = Math.sin(t) * r, z = Math.cos(t) * r, near = Math.hypot(x - sim.me.x, z - sim.me.z) < 3;
      mouse(x, 0, z, near ? Math.atan2(sim.me.x - x, sim.me.z - z) : t + way * Math.PI / 2, near ? 0 : 0.7, { size: 0.86 + own % 3 * 0.1, wave: near, hop: this.cheer ? Math.abs(Math.sin(this.time * 7 + own)) * 0.35 : 0 });
    }
    body.count = coat.count = n;
    arm.count = leg.count = n * 2;
    for (const mesh of [body, coat, arm, leg, hat]) mesh.instanceMatrix.needsUpdate = true;
    // The snail keeps up without being seen to hurry.
    const has = sim.basketHolds > 0, m = sim.me, a = this.snailAt, tx = m.x + Math.cos(m.yaw) * 3 - Math.sin(m.yaw) * 1.8, tz = m.z - Math.sin(m.yaw) * 3 - Math.cos(m.yaw) * 1.8, dx = tx - a[0], dz = tz - a[1], d = Math.hypot(dx, dz);
    this.snail.visible = has;
    if (has && d > 1.1) { const by = Math.min(d - 1.1, dt * (d > 9 ? 40 : 2.2 + d * 1.1)); a[0] += dx / d * by; a[1] += dz / d * by; const w = Math.atan2(dx, dz) - a[2]; a[2] += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); }
    // Never so near that its basket fills the screen.
    const ax = a[0] - m.x, az = a[1] - m.z, off = Math.hypot(ax, az) || 1;
    if (off < 3) { a[0] = m.x + ax / off * 3; a[1] = m.z + az / off * 3; }
    const stretch = 1 + Math.sin(this.time * 6) * 0.05 * Math.min(1, Math.max(0, d - 1.1));
    const heap = sim.sites.reduce((y, s) => Math.max(y, s.done ? 0 : s.mound(a[0], a[1])), 0);
    this.snail.position.set(a[0], (this.snail.position.y || 0) + (heap - (this.snail.position.y || 0)) * Math.min(1, dt * 6), a[1]);
    this.snail.rotation.y = a[2];
    this.snail.scale.set(1, 1, stretch);
    this.snail.head.rotation.x = Math.sin(this.time * 1.3) * 0.12;
    this.snail.updateMatrixWorld();
    // Ants under whatever they carry.
    let ants = 0;
    for (const p of this.pieces) for (const [i, f] of p.flights) if (f.low) for (let k = 0; k < 2 && ants < 60; k++) { pose(o, [p.pos[i].x + (k - 0.5) * 0.3, 0.07, p.pos[i].z + Math.sin(k * 3 + i) * 0.12], [1.3], [0, Math.atan2(m.x - p.pos[i].x, m.z - p.pos[i].z), 0]); o.updateMatrix(); this.ants.setMatrixAt(ants++, o.matrix); }
    this.ants.count = ants;
    this.ants.instanceMatrix.needsUpdate = true;
    // Your paws hold the stack from below.
    const q = sim.stacks[0], narrow = this.camera.aspect < 1;
    this.grip = Math.max(0, (this.grip ?? 0) - dt * 5);
    for (const g of this.paws) {
      g.visible = !!q || this.grip > 0;
      if (!g.visible) continue;
      g.position.set((narrow ? 0.13 : 0.4) + g.side * 0.15 + Math.sin(this.sway) * 0.008, (narrow ? -0.55 : -0.43) + this.grip * 0.05, -0.74).applyMatrix4(this.camera.matrixWorld);
      g.quaternion.copy(this.camera.quaternion).multiply(turned(0.25, g.side * 0.3, -g.side * 0.35, tmp.r));
    }
  }
  small(sim, dt) {
    // Petals, pollen, leaves or snow in the air round you.
    this.fallen += dt;
    const s = sim.season % 4;
    if (this.fallen > (s === 3 ? 0.045 : s === 1 ? 0.3 : 0.16)) { this.fallen = 0; this.bit(sim.me.x + (Math.random() - 0.5) * 20, s === 1 ? 0.5 + Math.random() * 3 : 6, sim.me.z + (Math.random() - 0.5) * 20, this.air, { speed: 0.7, up: 0, size: s === 1 ? 0.014 : s === 3 ? 0.03 : 0.055, life: 7, fall: 0 }); this.loose.at(-1).drift = s === 1 ? 0.05 : -0.9; }
    this.loose = this.loose.filter(b => (b.t += dt) < b.life && b.y > -0.1);
    this.loose.forEach((b, i) => {
      b.vy -= b.fall * dt;
      b.x += (b.vx + (b.drift ? Math.sin(this.time * 1.4 + b.spin) * 0.4 : 0)) * dt;
      b.y += (b.drift ?? b.vy) * dt;
      b.z += b.vz * dt;
      if (b.y < 0.02 && !b.drift) { b.y = 0.02; b.vy *= -0.3; b.vx *= 0.6; b.vz *= 0.6; }
      const k = b.size * Math.min(1, (b.life - b.t) * 3);
      pose(tmp.o, [b.x, b.y, b.z], [k, k * (b.drift ? 0.25 : 1), k], [b.spin + this.time * 2, b.spin * 2, b.t]);
      tmp.o.updateMatrix();
      this.bits.setMatrixAt(i, tmp.o.matrix);
      this.bits.setColorAt(i, tmp.c.set(b.color));
    });
    this.bits.count = this.loose.length;
    this.bits.instanceMatrix.needsUpdate = this.bits.instanceColor.needsUpdate = true;
    // Flowers, the ones in town only where the work is done.
    const done = `${sim.season}${sim.sites.map(q => +q.done).join('')}`;
    if (done !== this.grown) {
      this.grown = done;
      this.stalks.forEach((f, i) => {
        const show = f.garden ? f.site !== undefined && sim.sites[f.site].done : true;
        pose(tmp.o, [f.x, show ? f.h / 2 : -9, f.z], [f.size * 0.045, f.h, f.size * 0.045]);
        tmp.o.updateMatrix();
        this.stem.setMatrixAt(i, tmp.o.matrix);
        pose(tmp.o, [f.x, show ? f.h : -9, f.z], [f.size], [f.tilt + 0.3, i, f.tilt]);
        tmp.o.updateMatrix();
        this.flowers.setMatrixAt(i, tmp.o.matrix);
      });
      this.stem.instanceMatrix.needsUpdate = this.flowers.instanceMatrix.needsUpdate = true;
    }
  }
  // Gives up some sharpness, and then shadows, if the machine cannot keep up.
  pace(dt) {
    this.slow = dt > 1 / 32 ? this.slow + dt : Math.max(0, this.slow - dt * 0.5);
    if (this.slow < 3) return;
    this.slow = 0;
    if (this.quality > 0.55) { this.quality -= 0.15; this.resize(); } else if (this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.enabled = false;
      this.sun.castShadow = false;
      this.scene.traverse(o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; });
    }
  }
}

// ---- pictures for buttons and plans, drawn by a small renderer of their own ----
const Studio = {
  shots: new Map(),
  open() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.setPixelRatio(1);
    this.scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 3.4);
    sun.position.set(2, 4, 3);
    this.scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xb09a80, 2.2));
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
  },
  shot(key, w, h, make) {
    if (this.shots.has(key)) return this.shots.get(key);
    this.open();
    const { object, mid, size, from } = make();
    this.scene.add(object);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const far = size / Math.tan(0.209) / Math.min(1, w / h);
    this.camera.position.set(mid[0] + from[0] * far, mid[1] + from[1] * far, mid[2] + from[2] * far);
    this.camera.lookAt(...mid);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    this.scene.remove(object);
    const url = this.renderer.domElement.toDataURL();
    this.shots.set(key, url);
    return url;
  },
  kind(site, k) {
    return this.shot(`${site.i},${k},${site.season % 4}`, 96, 96, () => {
      const { geometry, material } = shapeOf(site.kinds[k].shape), mesh = new THREE.InstancedMesh(geometry, material, 1), size = site.kinds[k].size;
      const tilted = site.kinds[k].shape === 'tile' ? turned(0.5, 0.5, 0, new THREE.Quaternion()) : new THREE.Quaternion();
      mesh.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(), tilted, ONE));
      mesh.setColorAt(0, new THREE.Color(kindColour(site, k)));
      return { object: mesh, mid: [0, 0, 0], size: Math.max(size[1] * 1.05, Math.hypot(size[0], size[2]) * 0.92) * 0.56, from: [0.42, 0.42, 0.8] };
    });
  },
  building(site) {
    return this.shot(`plan ${site.i},${site.season % 4}`, 520, 400, () => {
      const g = new THREE.Group(), top = Math.max(...site.slots.map(o => o.y + o.size[1] / 2));
      site.kinds.forEach((kind, k) => {
        const mine = site.slots.filter(o => o.k === k), { geometry, material } = shapeOf(kind.shape), mesh = new THREE.InstancedMesh(geometry, material, mine.length);
        mine.forEach((o, i) => {
          const q = turned(o.rx, o.ry, 0, new THREE.Quaternion()), v = new THREE.Vector3(o.x, o.y, o.z);
          if (o.spin !== undefined) { const [, hy, hz] = site.plan.hub, w = new THREE.Vector3(Math.sin(o.spin) * 5.2 * U, hy + Math.cos(o.spin) * 5.2 * U, hz).applyAxisAngle(UP, site.yaw); v.set(site.x + w.x, w.y, site.z + w.z); q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -o.spin)); }
          mesh.setMatrixAt(i, new THREE.Matrix4().compose(v, q, ONE));
          mesh.setColorAt(i, tmp.c.set(kindColour(site, k)).multiplyScalar(0.92 + (i * 7 % 5) * 0.04));
        });
        g.add(mesh);
      });
      g.add(frame(site));
      const face = site.yaw - (site.plan.turn ?? 0) + 0.55;
      return { object: g, mid: [site.x, top * 0.47, site.z], size: Math.max(top * 0.66, site.reachOut * 1.2), from: [Math.sin(face) * 0.93, 0.36, Math.cos(face) * 0.93] };
    });
  },
};
