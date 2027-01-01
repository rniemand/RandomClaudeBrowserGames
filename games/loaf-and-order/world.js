// Draws a Shift and never changes it. Crowds and everything small are `Stamps`: one shape each, drawn many at a time.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PALE = [0.95, 0.8, 0.56], BROWN = [0.82, 0.45, 0.17], GOLDEN = [1.5, 1.1, 0.25];
const LIMIT = { ghosts: 200, bits: 260, puffs: 220, coins: 90, rings: 40 };      // at most so many at once, whatever happens
const BIG = 1.22;                 // tools are drawn a little larger than life
const rand = (a = 1, b = 0) => b + Math.random() * (a - b);

class Stamps {
  constructor(scene) {
    this.scene = scene;
    this.kinds = {};
    const lit = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true }), haze = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false });
    const tool = {};
    for (const id in TOOL_SHAPES) { tool[`${id}-base`] = TOOL_SHAPES[id][0]; tool[`${id}-head`] = TOOL_SHAPES[id][1]; }
    this.add(tool, lit, 12, true);
    this.add(BUN_SHAPES, lit, id => (id.startsWith('boss') ? 2 : ROOM + LIMIT.ghosts));
    this.add(SMALL_SHAPES, lit, 300);
    this.add({ flame: SMALL_SHAPES.puff, spark: SMALL_SHAPES.bit }, glow, 420);
    this.add({ haze: SMALL_SHAPES.puff }, haze, 420);
  }
  add(shapes, material, room, cast = false) { for (const id in shapes) this.kinds[id] = { shape: shapes[id], material, room: typeof room === 'function' ? room(id) : room, cast, mesh: null, n: 0 }; }
  // Made when first needed, so that a small crowd costs little.
  mesh(k) {
    const m = k.mesh = new THREE.InstancedMesh(merge([k.shape()]), k.material, k.room);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k.room * 3), 3);
    m.frustumCulled = false;
    m.castShadow = k.cast;
    m.count = 0;
    this.scene.add(m);
    return m;
  }
  begin() { for (const id in this.kinds) this.kinds[id].n = 0; }
  end() {
    for (const id in this.kinds) {
      const k = this.kinds[id], m = k.mesh;
      if (!m) continue;
      m.count = k.n;
      m.visible = k.n > 0;
      if (!k.n) continue;
      for (const [a, size] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k.n * size); a.needsUpdate = true; }
    }
  }
  // Turned only round the upright axis, which is all a crowd needs and much cheaper.
  put(id, x, y, z, yaw, sx, sy, sz, r = 1, g = 1, b = 1) {
    const k = this.kinds[id];
    if (k.n >= k.room) return;
    const m = k.mesh ?? this.mesh(k), e = m.instanceMatrix.array, c = Math.cos(yaw), s = Math.sin(yaw), o = k.n * 16, q = k.n * 3, l = m.instanceColor.array;
    e[o] = c * sx; e[o + 1] = 0; e[o + 2] = -s * sx; e[o + 3] = 0;
    e[o + 4] = 0; e[o + 5] = sy; e[o + 6] = 0; e[o + 7] = 0;
    e[o + 8] = s * sz; e[o + 9] = 0; e[o + 10] = c * sz; e[o + 11] = 0;
    e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
    l[q] = r; l[q + 1] = g; l[q + 2] = b;
    k.n++;
  }
  // Turned any way.
  turn(id, x, y, z, rx, ry, rz, size, r = 1, g = 1, b = 1) {
    const k = this.kinds[id];
    if (k.n >= k.room) return;
    const m = k.mesh ?? this.mesh(k), o = this.spot ??= new THREE.Object3D();
    o.rotation.order = 'YXZ';
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.setScalar(size);
    o.updateMatrix();
    m.setMatrixAt(k.n, o.matrix);
    m.instanceColor.setXYZ(k.n++, r, g, b);
  }
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.pics = takePictures(this.renderer);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Only tools, boards and things on the worktop cast shadows, so they are worked out again only when a tool moves.
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 5, 160);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
    this.sun = new THREE.DirectionalLight(0xffe6c4, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 5, far: 80 });
    this.sun.shadow.normalBias = 0.06;
    this.sun.position.set(-14, 30, 10);
    this.scene.add(this.sky, this.sun);
    this.stamps = new Stamps(this.scene);
    this.flats();
    this.safe = { top: 0, right: 0, bottom: 0, left: 0 };
    this.point = new THREE.Vector3();
    this.rate = 1;
    this.time = 0;
    this.slow = 0;
    this.index = -1;
    this.chosen = null;
    this.clear();
  }
  clear() { this.ghosts = []; this.bits = []; this.puffs = []; this.coins = []; this.rings = []; this.corn = []; this.shake = 0; this.opened = 0; this.renderer.shadowMap.needsUpdate = true; }
  // Rings and discs lying flat.
  flats() {
    const flat = (shape, room, opacity) => {
      const m = new THREE.InstancedMesh(shape.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }), room);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
      m.frustumCulled = false;
      m.count = 0;
      m.renderOrder = 1;
      this.scene.add(m);
      return m;
    };
    this.flat = { ring: flat(new THREE.RingGeometry(0.9, 1, 48), 90, 0.95), disc: flat(new THREE.CircleGeometry(1, 32), 90, 0.42), soft: flat(new THREE.CircleGeometry(1, 40), 20, 0.17), spot: flat(new THREE.CircleGeometry(1, 10), 400, 0.9) };
    this.tone = new THREE.Color();
    this.flatSpot = new THREE.Object3D();
  }
  lay(kind, x, y, z, r, color, dim = 1) {
    const m = this.flat[kind], o = this.flatSpot;
    if (m.count >= m.instanceMatrix.count) return;
    o.position.set(x, y + m.count * 0.0004, z);
    o.scale.set(r, 1, r);
    o.updateMatrix();
    m.setMatrixAt(m.count, o.matrix);
    this.tone.set(color).multiplyScalar(dim);
    m.instanceColor.setXYZ(m.count++, this.tone.r, this.tone.g, this.tone.b);
  }

  setTin(index) {
    if (this.index === index) return;
    this.index = index;
    const p = this.place = PLACES[index];
    if (this.room) { this.scene.remove(this.room); this.room.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
    this.room = buildPlace(index);
    this.scene.add(this.room);
    this.scene.background = new THREE.Color(p.back);
    this.scene.fog = new THREE.Fog(p.back, 58, 120);
    this.sky.color.set(p.sky);
    this.sky.groundColor.set(p.ground);
    this.renderer.shadowMap.needsUpdate = true;
    this.fit();
  }
  // Fits the whole tin into what the buttons leave free. A tall screen sees it turned a quarter.
  fit() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.rate);
    this.renderer.setSize(w, h, false);
    if (this.index < 0) return;
    const s = this.safe, wide = Math.max(80, w - s.left - s.right), tall = Math.max(80, h - s.top - s.bottom), cam = this.camera;
    const tilt = tall < 300 ? 1.12 : 1.02, points = [];
    for (const p of trayOf(this.index).loops[0]) for (const y of [0, 1.7]) points.push([p.x + p.nx * 1.5, y, p.z + p.nz * 1.5]);
    cam.clearViewOffset();
    // The middle of the free part, as a share of the view.
    const cx = (s.left + wide / 2) / w * 2 - 1, cy = 1 - (s.top + tall / 2) / h * 2, rx = wide / w, ry = tall / h;
    const attempt = yaw => {
      let far = 40, ax = 0, az = 0;
      const ux = Math.sin(yaw), uz = Math.cos(yaw);
      for (let n = 0; n < 14; n++) {
        cam.position.set(ax + ux * Math.cos(tilt) * far, Math.sin(tilt) * far, az + uz * Math.cos(tilt) * far);
        cam.lookAt(ax, 0, az);
        cam.updateMatrixWorld();
        let l = 9, r = -9, b = 9, t = -9;
        for (const [x, y, z] of points) { const v = this.point.set(x, y, z).project(cam); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); }
        const half = far * Math.tan(cam.fov * Math.PI / 360), dx = ((l + r) / 2 - cx) * half * cam.aspect, dy = ((b + t) / 2 - cy) * half / Math.sin(tilt);
        ax += uz * dx - ux * dy;
        az += -ux * dx - uz * dy;
        far *= 0.25 + 0.75 * Math.max((r - l) / 2 / rx, (t - b) / 2 / ry);
      }
      return { far, position: cam.position.clone(), quaternion: cam.quaternion.clone() };
    };
    const flat = attempt(0), turned = attempt(Math.PI / 2), best = turned.far < flat.far * 0.97 ? turned : flat;
    cam.position.copy(best.position);
    cam.quaternion.copy(best.quaternion);
    cam.updateMatrixWorld();
    this.home = best.position;
    this.scene.fog.near = best.far * 1.15;
    this.scene.fog.far = best.far * 2.6;
    this.camera.far = Math.max(160, best.far * 3);
    this.camera.updateProjectionMatrix();
  }
  // Where a place on the page (in pixels) is at a height in the kitchen.
  at(px, py, height) {
    const v = this.point.set(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.camera).sub(this.camera.position), k = (height - this.camera.position.y) / v.y;
    return [this.camera.position.x + v.x * k, this.camera.position.z + v.z * k];
  }
  onPage(x, y, z) { const v = this.point.set(x, y, z).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  // Draws less sharply, then without shadows, on a machine that cannot keep up.
  pace(dt) {
    if (dt <= 0 || dt >= 0.1 || document.hidden) return;
    this.slow = this.slow * 0.98 + dt * 0.02;
    if (this.time < (this.nextPace ?? 5) || this.slow < 0.025) return;
    this.nextPace = this.time + 4;
    if (this.rate > 0.5) { this.rate -= 0.2; this.fit(); } else if (!this.lean) { this.lean = true; this.sun.castShadow = false; LIMIT.ghosts = 60; LIMIT.bits = 80; LIMIT.puffs = 80; LIMIT.coins = 30; }
  }

  // ---- what happens ----
  height(up) { return -DEPTH + up * DEPTH; }
  ring(x, y, z, r, color, time = 0.4, kind = 'ring') { if (this.rings.length < LIMIT.rings) this.rings.push({ x, y, z, r, color, t: 0, time, kind }); }
  burst(x, y, z, count, color, speed, size = 0.12) {
    const c = new THREE.Color(color);
    for (let i = 0; i < count && this.bits.length < LIMIT.bits; i++) { const a = rand(TAU), v = speed * rand(1, 0.3); this.bits.push({ x, y, z, vx: Math.cos(a) * v * 0.6, vy: v * rand(1.1, 0.5), vz: Math.sin(a) * v * 0.6, t: rand(0.8, 0.4), size: size * rand(1.5, 0.6), c }); }
  }
  puff(x, y, z, count, size, color = 0xffffff, spread = 1) {
    const c = new THREE.Color(color);
    for (let i = 0; i < count && this.puffs.length < LIMIT.puffs; i++) { const a = rand(TAU), v = rand(1, 0.2) * size * 1.6 * spread; this.puffs.push({ x, y, z, vx: Math.cos(a) * v, vy: rand(1, 0.2), vz: Math.sin(a) * v, t: 0, life: rand(0.7, 0.35), size: size * rand(0.7, 0.35), c }); }
  }
  happen(e, shift) {
    if (e.type === 'baked') {
      const y = this.height(e.up), id = BUNS[e.kind].big ? `boss${shift.tin}` : BUNS[e.kind].id;
      if (this.ghosts.length < LIMIT.ghosts) this.ghosts.push({ id, x: e.x, y, z: e.z, vx: e.vx * 0.4, vz: e.vz * 0.4, t: 0, yaw: rand(TAU), gold: e.gold });
      if (this.coins.length < LIMIT.coins && (e.gold || Math.random() < 0.6)) for (let i = 0; i < (e.gold ? 8 : 1); i++) this.coins.push({ x: e.x + rand(e.gold ? 1 : 0.2, 0), y: y + 0.6, z: e.z, t: -i * 0.05 });
      if (e.gold) { this.burst(e.x, y + 0.5, e.z, 18, 0xffe14a, 6); this.ring(e.x, y + 0.1, e.z, 2, 0xffd84a, 0.5); }
    } else if (e.type === 'crumbs') { this.burst(e.x, this.height(e.up) + 0.4, e.z, 2, 0xe0a050, 2.6, 0.08); if (e.r) this.ring(e.x, this.height(e.up) + 0.06, e.z, e.r, 0xffb060, 0.25); }
    else if (e.type === 'crit') this.burst(e.x, this.height(e.up) + 0.6, e.z, 3, 0xffef7a, 3.6, 0.09);
    else if (e.type === 'splat') { this.ring(e.x, -DEPTH + 0.05, e.z, e.r, 0xffe06a, 0.35); this.burst(e.x, -DEPTH + 0.2, e.z, 9, 0xffe06a, 4.5, 0.15); }
    else if (e.type === 'pop') this.corn.push({ path: e.path, t: 0 });
    else if (e.type === 'fire') {
      const t = e.tool, s = Math.sin(t.yaw), c = Math.cos(t.yaw);
      if (t.type === 'fridge') { this.ring(t.x, -DEPTH + 0.2, t.z, shift.sums.tools.fridge.range, 0x9fe8ff, 0.6, 'soft'); this.puff(t.x + s * 1.6, -0.8, t.z + c * 1.6, shift.tools.length > 14 ? 3 : 7, 1, 0xc9f4ff, 1.6); }
      if (t.type === 'kettle') { const r = shift.sums.tools.kettle.range; for (let i = 0; i < (shift.tools.length > 14 ? 8 : 16) && this.puffs.length < LIMIT.puffs; i++) { const a = t.yaw + rand(0.4, -0.4), v = rand(r * 2.2, r); this.puffs.push({ x: t.x + s * 0.8, y: 1, z: t.z + c * 0.8, vx: Math.sin(a) * v, vy: -v * 0.3, vz: Math.cos(a) * v, t: 0, life: 0.45, size: rand(0.7, 0.3), c: this.white ??= new THREE.Color(0xffffff), drag: 1 }); } }
      if (t.type === 'pepper') this.puff(t.x + s, 0.9, t.z + c, 3, 0.5, 0xb9a988);
    } else if (e.type === 'poke') { this.ring(e.x, -DEPTH + 0.08, e.z, e.r, e.n ? 0xffffff : 0xa8b4c8, 0.28); if (e.n) this.burst(e.x, -DEPTH + 0.5, e.z, 5, 0xfff3dc, 3.5, 0.1); }
    else if (e.type === 'special') {
      if (e.id === 'flour') { this.puff(e.x, -DEPTH + 0.6, e.z, 46, 1.9, 0xffffff, 1.5); this.ring(e.x, -DEPTH + 0.1, e.z, e.r, 0xffffff, 0.6); this.shake = 0.7; } else if (e.id === 'rush') for (const t of shift.tools) this.ring(t.x, 0.3, t.z, 1.5, 0xff8a3c, 0.6);
      else if (e.id === 'bigpin') this.shake = 0.8;
      else for (const [x, z] of shift.tray.tin.bubbles) this.ring(x, -DEPTH + 0.1, z, 4, 0xffd84a, 0.8);
    } else if (e.type === 'out') { const d = this.height(1); this.puff(e.x, d + 0.5, e.z, 4, 0.6); this.ring(e.x, 0.3, e.z, 1.6, e.saved ? 0x9fe0a0 : 0xff5a4a, 0.5); if (!e.saved) this.shake = Math.max(this.shake, 0.25); } else if (e.type === 'boss') { this.ring(e.x, -DEPTH + 0.1, e.z, 5, 0xff8a5a, 1); this.puff(e.x, -DEPTH + 0.5, e.z, 20, 1.3, 0xfff0d0); this.shake = 0.6; } else if (e.type === 'trick') this.ring(e.x, -DEPTH + 0.1, e.z, e.does === 'cheer' ? 5 : 3, 0xffa04a, 0.6);
    else if (e.type === 'bossDown') { this.burst(e.x, -DEPTH + 1.5, e.z, 70, 0xffc24a, 10, 0.22); this.puff(e.x, -DEPTH + 1, e.z, 24, 1.5, 0xfff0d0); this.ring(e.x, -DEPTH + 0.1, e.z, 7, 0xffd84a, 0.9); this.shake = 1; } else if (e.type === 'find') { this.ring(e.x, -DEPTH + 0.1, e.z, 3, 0xff8fd0, 0.9); this.burst(e.x, -DEPTH + 0.8, e.z, 26, 0xff8fd0, 7); }
  }

  // ---- every frame ---- `hold` says what the player has in hand: { type, spot, tool, ring: [x, z, r] }
  draw(shift, dt, hold = {}) {
    this.time += dt;
    this.setTin(shift.tin);
    const { stamps } = this;
    stamps.begin();
    for (const id in this.flat) this.flat[id].count = 0;
    this.drawTools(shift, hold);
    this.drawBuns(shift);
    this.drawShots(shift, dt);
    this.drawEffects(dt);
    stamps.end();
    for (const id in this.flat) { const m = this.flat[id]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    this.shake = Math.max(0, this.shake - dt * 2);
    const jolt = calm.matches ? 0 : this.shake ** 2 * 0.35;
    this.camera.position.copy(this.home);
    if (jolt) { this.camera.position.x += rand(jolt, -jolt); this.camera.position.z += rand(jolt, -jolt); }
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
  drawTools(shift, hold) {
    const { stamps } = this, rush = shift.going.rush > 0;
    if (shift.tools.length !== this.seenTools || this.moved) { this.seenTools = shift.tools.length; this.moved = false; this.renderer.shadowMap.needsUpdate = true; }
    for (const t of shift.tools) {
      const kick = t.kick ** 2, hop = rush ? Math.abs(Math.sin(this.time * 14 + t.x)) * 0.18 : 0, s = Math.sin(t.yaw), c = Math.cos(t.yaw);
      this.lay('disc', t.x, 0.03, t.z, 1.05, TOOLS[t.type].tint, 1);
      if (t === hold.tool) { this.lay('ring', t.x, 0.32, t.z, 1.15, 0xffffff); this.lay('ring', t.x, 0.35, t.z, shift.sums.tools[t.type].range, TOOLS[t.type].tint); }
      stamps.put(`${t.type}-base`, t.x, 0.04, t.z, t.in, BIG, BIG, BIG);
      stamps.put(`${t.type}-head`, t.x - s * kick * 0.22, 0.04 + hop + kick * 0.05, t.z - c * kick * 0.22, t.yaw, BIG + kick * 0.1, BIG - kick * 0.14, BIG + kick * 0.05);
    }
    if (hold.type) {
      // Every free place shows while something is being put down.
      const beat = 0.15 + Math.sin(this.time * 6) * 0.035;
      shift.tray.spots.forEach((p, i) => { if (i % 2 === 0 && shift.fits(p, hold.tool)) this.lay('spot', p.x, 0.3, p.z, beat, 0xfff3a0); });
      if (hold.spot) {
        stamps.put(`${hold.type}-base`, hold.spot.x, 0.1, hold.spot.z, hold.spot.in, BIG, BIG, BIG);
        stamps.put(`${hold.type}-head`, hold.spot.x, 0.1, hold.spot.z, hold.spot.in, BIG, BIG, BIG);
        this.lay('ring', hold.spot.x, 0.35, hold.spot.z, shift.sums.tools[hold.type].range, TOOLS[hold.type].tint);
      }
    }
    if (hold.ring) this.lay('ring', hold.ring[0], -DEPTH + 0.1, hold.ring[1], hold.ring[2], 0xffffff);
  }
  drawBuns(shift) {
    const { stamps, time } = this, { x, z, vx, vz, hp, top, age, live, kind, up, gold, ice, slow, flash, burnFor, uid } = shift, boss = `boss${shift.tin}`;
    for (const [bx, bz] of shift.tray.tin.bubbles) for (let i = 0; i < 4; i++) { const t = (time * 0.7 + i * 0.27 + bx) % 1, a = i * 2.3 + bx; stamps.put('puff', bx + Math.cos(a) * 0.6, -DEPTH + 0.08, bz + Math.sin(a) * 0.6, a, 0.34 * t, 0.28 * t, 0.34 * t, 1, 0.9, 0.68); }
    for (let i = 0; i < shift.high; i++) {
      if (!live[i]) continue;
      const b = BUNS[kind[i]], v = len(vx[i], vz[i]), grow = Math.min(1, 0.2 + age[i] * 2.4), stop = ice[i] > 0;
      const pace = stop ? 0 : age[i] * (4 + b.speed * 3) * (b.big ? 0.5 : 1) + uid[i] * 1.7, hop = stop ? 0 : Math.abs(Math.sin(pace)), squash = 1 + (hop - 0.5) * 0.14;
      const k = 1 - Math.max(0, hp[i] / top[i]), rage = b.big && shift.dash > 0 ? 0.3 : 0;
      let r, g, a;
      if (gold[i]) [r, g, a] = GOLDEN; else { r = PALE[0] + (BROWN[0] - PALE[0]) * k; g = PALE[1] + (BROWN[1] - PALE[1]) * k; a = PALE[2] + (BROWN[2] - PALE[2]) * k; }
      if (flash[i] > 0) { r += 0.5; g += 0.45; a += 0.4; }
      if (stop || slow[i] > 0) { r *= 0.62; g *= 0.9; a = a * 0.8 + 0.5; }
      if (burnFor[i] > 0) { r += 0.35; g *= 0.85; }
      r += rage;
      stamps.put(b.big ? boss : b.id, x[i], this.height(up[i]) + hop * (b.big ? 0.22 : 0.15), z[i], v > 0.05 ? Math.atan2(vx[i], vz[i]) : uid[i], grow / Math.sqrt(squash), grow * squash, grow / Math.sqrt(squash), r, g, a);
    }
  }
  drawShots(shift, dt) {
    const { stamps, time } = this;
    for (const p of shift.shots) {
      if (p.kind === 'pin') { stamps.turn('roller', p.x, Math.max(-DEPTH + 0.45, 0.9 - p.went * 2.2), p.z, p.went * 2.4, Math.atan2(p.sx, p.sz), 0, 0.66 * p.r); continue; }
      if (p.t < 0) continue;
      const k = Math.min(1, p.t / p.far), to = p.kind === 'toast' ? this.height(p.up ?? 0) + 0.45 : -DEPTH + 0.2, arc = p.kind === 'toast' ? 0.5 : 3.4, y = 1.1 + (to - 1.1) * k + Math.sin(k * Math.PI) * arc;
      if (p.kind === 'toast') stamps.turn('toast', p.x, y, p.z, time * 14, Math.atan2(p.toX - p.fromX, p.toZ - p.fromZ), 0, 1.05);
      else { stamps.turn('pat', p.x, y, p.z, time * 5, time * 3, 0, 0.55 + p.r * 0.25); this.lay('ring', p.toX, -DEPTH + 0.06, p.toZ, p.r * (1.5 - k * 0.5), 0xffe06a, 0.7); }
    }
    for (const t of shift.tools) if (t.on) {
      const r = shift.sums.tools.torch.range, blue = shift.bakery.masters.torch === 'blue', s = Math.sin(t.yaw), c = Math.cos(t.yaw);
      for (let i = 0; i < 11; i++) {
        const k = (i / 11 + time * 2.6) % 1, side = Math.sin(i * 7.3 + time * 20) * 0.22 * k * r * 0.5, d = 1 + k * (r - 0.9), size = 0.14 + k * 0.62 * (1.15 - k * 0.5);
        stamps.put('flame', t.x + s * d + c * side, 1.25 - Math.min(1, k * 1.7) * 3.1 + Math.max(0, k - 0.6) * 0.8, t.z + c * d - s * side, i + time * 5, size, size, size * 1.5, blue ? 0.3 + k * 0.5 : 1.3, blue ? 0.65 : 0.95 - k * 0.65, blue ? 1.5 - k * 0.5 : 0.35 - k * 0.3);
      }
    }
    for (const c of shift.clouds) {
      const fade = Math.min(1, c.left * 1.5, (c.life - c.left) * 5);
      if (c.kind === 'slick') { this.lay('disc', c.x, -DEPTH + 0.04, c.z, c.r * fade, 0xffe27a, 1.1); continue; }
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + time * 0.5, d = c.r * (i ? 0.62 : 0), q = c.r * 0.5 * fade * (0.9 + Math.sin(time * 3 + i) * 0.12); stamps.put('haze', c.x + Math.cos(a) * d, -DEPTH + 0.65 + Math.sin(i * 2 + time * 2) * 0.15, c.z + Math.sin(a) * d, a, q, q * 0.75, q, 0.62, 0.66, 0.3); }
    }
    // Popcorn hops along its path.
    let n = 0;
    for (const p of this.corn) {
      p.t += dt * 11;
      const i = Math.floor(p.t);
      if (i >= p.path.length - 1) continue;
      for (let back = 0; back < 3; back++) {
        const q = p.t - back * 0.22;
        if (q < 0) continue;
        const j = Math.floor(q), f = q - j, a = p.path[j], b = p.path[j + 1], ya = j ? this.height(a[2]) + 0.5 : 1, yb = this.height(b[2]) + 0.5;
        stamps.turn('corn', a[0] + (b[0] - a[0]) * f, ya + (yb - ya) * f + Math.sin(f * Math.PI) * 0.7, a[1] + (b[1] - a[1]) * f, q * 5, q * 3, 0, 1.25 - back * 0.3);
      }
      this.corn[n++] = p;
    }
    this.corn.length = n;
    if (shift.big) { const b = shift.big, long = shift.tray.tin.h * 1.28; stamps.kinds.roller.n < 300 && this.bigPin(b.x, long); } else if (this.huge) this.huge.visible = false;
  }
  bigPin(x, long) {
    if (!this.huge) { this.huge = new THREE.Mesh(merge([SMALL_SHAPES.roller()]), new THREE.MeshLambertMaterial({ vertexColors: true })); this.huge.rotation.order = 'YXZ'; this.scene.add(this.huge); }
    this.huge.visible = true;
    this.huge.position.set(x, 1, 0);
    this.huge.rotation.set(x * 0.9, Math.PI / 2, 0);
    this.huge.scale.set(long, 2.9, 2.9);
  }
  drawEffects(dt) {
    const { stamps } = this, keep = (list, each) => { let n = 0; for (const e of list) if (each(e)) list[n++] = e; list.length = n; };
    keep(this.ghosts, g => {
      g.t += dt;
      const k = g.t / (g.id.startsWith('boss') ? 1.1 : 0.55);
      if (k >= 1) return false;
      const size = (k < 0.25 ? 1 + k * 1.2 : 1.3 * (1 - (k - 0.25) / 0.75) ** 0.7), c = g.gold ? GOLDEN : BROWN, lit = 1.25;
      g.x += g.vx * dt; g.z += g.vz * dt;
      stamps.put(g.id, g.x, g.y + Math.sin(k * Math.PI * 0.75) * 1.7, g.z, g.yaw + k * 7, size, size, size, c[0] * lit, c[1] * lit, c[2] * lit);
      return true;
    });
    keep(this.coins, c => {
      c.t += dt;
      if (c.t > 0.75) return false;
      if (c.t > 0) { const k = c.t / 0.75, s = k < 0.7 ? 1 : (1 - k) / 0.3; stamps.put('coin', c.x, c.y + k * 2.6, c.z, this.time * 7 + c.x, s, s, s, 1.3, 1.3, 1.1); }
      return true;
    });
    keep(this.bits, b => {
      b.t -= dt;
      if (b.t <= 0) return false;
      b.vy -= 13 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const s = b.size * Math.min(1, b.t * 5);
      stamps.put('spark', b.x, b.y, b.z, b.t * 9, s, s, s, b.c.r, b.c.g, b.c.b);
      return true;
    });
    keep(this.puffs, p => {
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) return false;
      p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(-DEPTH + 0.3, p.y + p.vy * dt);
      const s = p.size * (0.5 + k) * (k > 0.6 ? (1 - k) / 0.4 : 1);
      stamps.put('haze', p.x, p.y, p.z, k * 3 + p.x, s, s, s, p.c.r, p.c.g, p.c.b);
      return true;
    });
    keep(this.rings, r => {
      r.t += dt;
      const k = r.t / r.time;
      if (k >= 1) return false;
      this.lay(r.kind, r.x, r.y, r.z, r.r * (0.35 + 0.65 * Math.sqrt(k)), r.color, 1 - k * 0.5);
      return true;
    });
  }
}
