// Draws a Run and never changes it. `World` holds the 3D scene, `Marks` the flat canvas over it with numbers and arrows.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SHARDS = { sock: 0xe0483a, mitten: 0x37a08c, lunchbox: 0xf5a04a, shoe: 0x2f9ad0, umbrella: 0x9a7bd0, clock: 0xe9ac2c, book: 0xf5e9cc, backpack: 0x3a6fb0, wallet: 0x7fc46a, gymbag: 0x7fa354, accordion: 0xd8434c, flamingo: 0xff9cc4, box: 0xc79a62 };
const SPLATS = { custard: 0xffd54a, glue: 0xf4f6f8, tuba: 0xffd46a };
const SWEEPS = { sign: 0xff8a7a, rope: 0xfff0cc, horn: 0xd8f1ff, drum: 0xffb46a };
// Which shape a weapon throws, how large, and how it turns in the air.
const THROWN = {
  planes: ['planes', 0.95], bands: ['band', 1], crayons: ['crayon', 1], apple: ['apple', 1.15, 'spin'], peas: ['pea', 1], dodgeball: ['dodgeball', 1.1, 'spin'], disc: ['disc', 1.2, 'twirl'],
  tyre: ['tyre', 1.55, 'roll'], recorder: ['note', 1.5, 'sway'], tuba: ['bignote', 1.25, 'sway'], paper: ['paper', 1.1, 'spin'], custard: ['custard', 1.2, 'spin'], glue: ['glue', 1.1, 'spin'],
};
const FREE = { puff: 260, bit: 420, bolt: 90, ticket: 160, pea: 90 };
const wash = new THREE.Color(), PLAIN = new THREE.Color(0xffffff), FLASH = new THREE.Color(3.2, 3, 2.8);
const soft = t => t * t * (3 - 2 * t);

// Many of each shape, drawn at once.
class Stamps {
  constructor(scene) {
    this.scene = scene;
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.kinds = {};
    this.spot = new THREE.Object3D();
    this.spot.rotation.order = 'YXZ';
    this.shapes = { ...WEAPON_SHAPES, ...SMALL_SHAPES, ...FOE_SHAPES };
    CHILDREN.forEach((c, i) => { this.shapes[`head${i}`] = () => [ball(c.skin, [0, 0, 0], [0.2]), ball(c.tint, [0, 0.07, -0.05], [0.215, 0.18, 0.19]), [-1, 1].map(s => ball(INK, [s * 0.07, 0.02, 0.18], [0.03]))]; });
  }
  begin() { for (const id in this.kinds) this.kinds[id].count = 0; }
  end() {
    for (const id in this.kinds) {
      const m = this.kinds[id];
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0, m.count * 16);
      m.instanceColor.clearUpdateRanges();
      m.instanceColor.addUpdateRange(0, m.count * 3);
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  }
  kind(id) {
    if (this.kinds[id]) return this.kinds[id];
    const m = this.kinds[id] = new THREE.InstancedMesh(merge(this.shapes[id]()), this.material, FREE[id] ?? (FOE_SHAPES[id] ? 125 : 48));
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3);
    m.frustumCulled = false;
    m.castShadow = !['puff', 'bit', 'bolt', 'pea', 'note', 'band'].includes(id);
    m.count = 0;
    this.scene.add(m);
    return m;
  }
  put(id, x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx, color = PLAIN) {
    const m = this.kind(id), { spot } = this;
    if (m.count >= m.instanceMatrix.count) return;
    spot.position.set(x, y, z);
    spot.rotation.set(pitch, yaw, roll);
    spot.scale.set(sx, sy, sz);
    spot.updateMatrix();
    m.setMatrixAt(m.count, spot.matrix);
    m.instanceColor.setXYZ(m.count++, color.r, color.g, color.b);
  }
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.icons = takeIcons(this.renderer);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 1, 160);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 5, far: 70 });
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sky, this.sun, this.sun.target);
    this.stamps = new Stamps(this.scene);
    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(...GROUND).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial());
    this.floor.receiveShadow = true;
    this.edge = new THREE.Mesh(new THREE.BufferGeometry(), this.solid);
    this.edge.castShadow = this.edge.receiveShadow = true;
    this.scene.add(this.floor, this.edge);
    this.buildBus();
    this.buildFlat();
    this.children = [];
    this.at = new THREE.Vector3(0, 0, 3);
    this.point = new THREE.Vector3();
    this.time = 0;
    this.route = -1;
    this.rate = 1;
    this.slow = 0;
    this.clear();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  clear() { this.bits = []; this.puffs = []; this.ghosts = []; this.sweeps = []; this.pokes = []; this.bolts = []; this.shake = 0; this.jolt = 0; for (const s of this.arcs) s.visible = false; }
  buildBus() {
    this.busPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
    this.bus = new THREE.Group();
    const body = new THREE.Mesh(busShape(), this.busPaint), wheel = wheelShape();
    body.castShadow = body.receiveShadow = true;
    this.bus.add(body);
    for (const x of [-3.2, 3.2]) for (const s of [-1, 1]) { const w = new THREE.Mesh(wheel, this.busPaint); w.position.set(x, 0.5, s * 1.22); w.rotation.y = s > 0 ? 0 : Math.PI; w.castShadow = true; this.bus.add(w); }
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 256;
    c.height = 128;
    g.fillStyle = '#262230';
    g.font = '900 120px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('42', 128, 70);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    this.label = new THREE.MeshLambertMaterial({ map, transparent: true });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7).rotateX(-Math.PI / 2), this.label);
    label.position.set(-1.7, 2.47, 0);
    this.bus.add(label);
    this.scene.add(this.bus);
  }
  // Rings, puddles and patches of light on the ground.
  buildFlat() {
    const flat = (shape, room, options) => {
      const m = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...options }), room);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
      m.frustumCulled = false;
      m.count = 0;
      this.scene.add(m);
      return m;
    };
    const down = -Math.PI / 2, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 64;
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    this.flat = {
      shade: flat(new THREE.PlaneGeometry(2, 2).rotateX(down), 160, { map, opacity: 0.4 }),
      glow: flat(new THREE.PlaneGeometry(2, 2).rotateX(down), 40, { map, opacity: 0.5, blending: THREE.AdditiveBlending }),
      disc: flat(new THREE.CircleGeometry(1, 28).rotateX(down), 60, { opacity: 0.62 }),
      ring: flat(new THREE.RingGeometry(0.88, 1, 40).rotateX(down), 40, { opacity: 0.9 }),
    };
    this.flat.shade.renderOrder = 1;
    this.arcs = [];
    this.arcShapes = {};
  }
  lay(kind, x, z, r, color, rz = r, y = 0.03) {
    const m = this.flat[kind], { spot } = this.stamps;
    if (m.count >= m.instanceMatrix.count) return;
    spot.position.set(x, y + m.count * 0.0006, z);
    spot.rotation.set(0, 0, 0);
    spot.scale.set(r, 1, rz);
    spot.updateMatrix();
    m.setMatrixAt(m.count, spot.matrix);
    wash.set(color);
    m.instanceColor.setXYZ(m.count++, wash.r, wash.g, wash.b);
  }
  setPlace(route) {
    if (this.route === route) return;
    this.route = route;
    const p = this.place = PLACES[route];
    this.scene.background = new THREE.Color(p.back);
    this.scene.fog = new THREE.Fog(p.back, 52, 105);
    this.sky.color.set(p.sky);
    this.sky.groundColor.set(p.ground);
    this.sky.intensity = p.fill;
    this.sun.color.set(p.sun);
    this.sun.intensity = p.power;
    this.floor.material.map?.dispose();
    this.floor.material.map = groundPicture(p, dice(route + 7));
    this.floor.material.needsUpdate = true;
    this.edge.geometry.dispose();
    this.edge.geometry = sceneryShape(p, dice(route + 21));
  }
  setDriver(id) {
    if (this.driver === id) return;
    this.driver = id;
    if (this.person) { this.scene.remove(this.person.group); this.person.group.traverse(o => o.geometry?.dispose()); }
    this.person = new Person(LOOKS[id], this.solid);
    this.scene.add(this.person.group);
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.rate);
    this.renderer.setSize(w, h, false);
    this.w = w;
    this.h = h;
    // How much of the street shows: at least so many metres both ways.
    const t = Math.tan(this.camera.fov * Math.PI / 360), tall = h < 460 ? 14.5 : 19, wide = w < 500 ? 13.4 : 18;
    this.far = Math.max(tall / 2 / t, wide / 2 / t / this.camera.aspect);
    this.halfW = this.far * t * this.camera.aspect;
    this.halfH = this.far * t / Math.sin(1);
    // On a tall screen everything fits, so look at the middle of what is left under the bars.
    const s = this.sun.shadow.camera, need = clamp(Math.max(this.halfW, this.halfH) + 3, 15, 27);
    s.left = -need; s.right = need; s.top = need; s.bottom = -need;
    s.updateProjectionMatrix();
  }
  // Draws less sharply, then without shadows, on a machine that cannot keep up.
  pace(dt) {
    if (dt <= 0 || dt >= 0.1 || document.hidden) return;
    this.slow = this.slow * 0.985 + dt * 0.015;
    if (this.time < (this.nextPace ?? 4) || this.slow < 0.024) return;
    this.nextPace = this.time + 4;
    if (this.rate > 0.55) { this.rate -= 0.2; this.resize(); } else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.sun.castShadow = false; for (const m of [this.solid, this.stamps.material, this.busPaint, this.floor.material]) m.needsUpdate = true; }
  }

  // ---- what happens ----
  happen(e, run) {
    const quiet = calm.matches ? 0 : 1;
    if (e.type === 'hit') { if (e.crit) this.burst(e.x, 0.6, e.z, 4, 0xffe14a, 4, 0.09); }
    else if (e.type === 'beat') {
      this.ghosts.push({ kind: e.kind, x: e.x, z: e.z, size: e.size / FOES[e.kind].size * 1.2, t: 0 });
      this.puff(e.x, 0.4, e.z, e.boss ? 14 : 3, e.size * 0.9);
      this.burst(e.x, 0.5, e.z, e.boss ? 70 : 6, SHARDS[e.kind], e.boss ? 10 : 4.5, e.boss ? 0.22 : 0.11);
      if (e.boss) this.shake = 1;
    } else if (e.type === 'bell') for (const f of e.foes) { this.ghosts.push({ kind: f.kind, x: f.x, z: f.z, size: f.size / FOES[f.kind].size, t: 0, runs: true }); this.puff(f.x, 0.3, f.z, 1, f.size); }
    else if (e.type === 'away') this.puff(e.x, 0.3, e.z, 5, 0.5);
    else if (e.type === 'go') {
      const kind = WEAPONS[e.id];
      if (kind.act === 'swing') this.sweeps.push({ x: e.x, z: e.z, yaw: e.yaw, r: e.range, arc: kind.arc, color: SWEEPS[e.id], t: 0, grow: kind.arc >= Math.PI || e.id === 'horn' });
      if (kind.act === 'poke') this.pokes.push({ yaw: e.yaw, range: e.range, t: 0 });
    } else if (e.type === 'chain') for (let i = 1; i < e.path.length; i++) this.bolts.push({ a: e.path[i - 1], b: e.path[i], t: -i * 0.03 });
    else if (e.type === 'splat') { this.burst(e.x, 0.3, e.z, 12, SPLATS[e.id], 5, 0.13); this.sweeps.push({ x: e.x, z: e.z, yaw: 0, r: e.r, arc: Math.PI, color: SPLATS[e.id], t: 0, grow: true }); }
    else if (e.type === 'slip') { this.burst(e.x, 0.3, e.z, 8, 0xffd83a, 5); this.sweeps.push({ x: e.x, z: e.z, yaw: 0, r: 1.3, arc: Math.PI, color: 0xffe98a, t: 0, grow: true }); }
    else if (e.type === 'bang') { this.jolt = Math.min(1, this.jolt + 0.25 + e.n * 0.03) * quiet; this.burst(e.x, 0.9, e.z, 3, 0xffc51f, 3.5, 0.09); }
    else if (e.type === 'bubble') this.burst(e.x, 1, e.z, 7, 0xbfeaff, 4, 0.12);
    else if (e.type === 'alarm') { this.shake = 0.5; this.sweeps.push({ x: e.x, z: e.z, yaw: 0, r: 2.4, arc: Math.PI, color: 0xff6a4a, t: 0, grow: true }); this.burst(e.x, 0.6, e.z, 16, 0xe9ac2c, 7); this.puff(e.x, 0.6, e.z, 5, 0.8); }
    else if (e.type === 'ouch') { this.burst(e.x, 1, e.z, 6, 0xffffff, 4); this.shake = Math.max(this.shake, 0.25); }
    else if (e.type === 'down') { this.puff(e.x, 0.3, e.z, 5, 0.7); this.sweeps.push({ x: e.x, z: e.z, yaw: 0, r: 2.2, arc: Math.PI, color: 0xffffff, t: 0, grow: true }); }
    else if (e.type === 'slam') { this.shake = 0.6; this.puff(e.x, 0.2, e.z, 9, 1); this.sweeps.push({ x: e.x, z: e.z, yaw: 0, r: 2.8, arc: Math.PI, color: 0xffb0d0, t: 0, grow: true }); }
    else if (e.type === 'honk' || e.type === 'tow') { this.jolt = 1; this.sweeps.push({ x: 0, z: 0, yaw: 0, r: 8, arc: Math.PI, color: 0xffe27a, t: 0, grow: true }); }
    else if (e.type === 'board') { this.burst(e.x, 1.2, e.z, 14, 0xffe14a, 5); this.burst(e.x, 1.2, e.z, 8, 0x7fd0ff, 5); }
    else if (e.type === 'level') this.sweeps.push({ x: run.me.x, z: run.me.z, yaw: 0, r: 1.8, arc: Math.PI, color: 0x8fe0ff, t: 0, grow: true });
    else if (e.type === 'over') { this.shake = 0.9; for (let i = 0; i < 9; i++) this.puff((Math.random() - 0.5) * 8, 1 + Math.random(), (Math.random() - 0.5) * 2, 2, 1.1); }
  }
  burst(x, y, z, count, color, speed, size = 0.1) {
    const r = Math.random;
    for (let i = 0; i < count && this.bits.length < FREE.bit; i++) {
      const a = r() * TAU, v = speed * (0.3 + r() * 0.7);
      this.bits.push({ x, y, z, vx: Math.cos(a) * v * 0.6, vy: v * (0.5 + r() * 0.6), vz: Math.sin(a) * v * 0.6, spin: r() * 6, t: 0.45 + r() * 0.4, size: size * (0.6 + r()), color: new THREE.Color(color) });
    }
  }
  puff(x, y, z, count, size) {
    const r = Math.random;
    for (let i = 0; i < count && this.puffs.length < 200; i++) { const a = r() * TAU; this.puffs.push({ x, y, z, vx: Math.cos(a) * size * 2.4, vz: Math.sin(a) * size * 2.4, t: 0, life: 0.35 + r() * 0.25, size: size * (0.35 + r() * 0.3) }); }
  }

  // ---- every frame ----
  // `demo` lets the camera circle round while nobody plays.
  draw(run, dt, demo) {
    this.time += dt;
    this.setPlace(run.route);
    this.setDriver(run.driver);
    this.stamps.begin();
    for (const id in this.flat) this.flat[id].count = 0;
    const night = this.place.night;
    if (night) {
      for (const x of [-16, -8, 8, 16]) this.lay('glow', x, -ROAD - 0.6, 3.4, 0xffd98a);
      this.lay('glow', 8.6, 0, 4.2, 0xfff0b8, 2.6);
      this.lay('glow', -5.6, 0, 1.8, 0xff4a3a);
    }
    this.drawPeople(run, dt);
    this.drawWeapons(run, dt);
    this.drawFoes(run, dt);
    this.drawThrown(run);
    this.drawGround(run);
    this.drawBus(run, dt);
    this.drawEffects(run, dt);
    this.drawWeather(dt);
    this.stamps.end();
    for (const id in this.flat) { const m = this.flat[id]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    this.moveCamera(run, dt, demo);
    this.renderer.render(this.scene, this.camera);
  }
  moveCamera(run, dt, demo) {
    this.shake = Math.max(0, this.shake - dt * 1.9);
    const { me } = run, k = Math.min(1, dt * 7), roomX = Math.max(0, ARENA.w + 2.4 - this.halfW), roomZ = Math.max(0, ARENA.h + 2.2 - this.halfH);
    const tx = clamp(me.x + me.vx * 0.18, -roomX, roomX), tz = clamp(me.z + me.vz * 0.18, -roomZ, roomZ);
    this.at.x += (tx - this.at.x) * k;
    this.at.z += (tz - this.at.z) * k;
    const jolt = calm.matches ? 0 : this.shake ** 2 * 0.5, r = () => (Math.random() - 0.5) * jolt;
    if (demo) {
      const a = Math.sin(this.time * 0.12) * 0.7, far = Math.max(17, 13 / this.camera.aspect);
      this.camera.position.set(Math.sin(a) * far, 8, Math.cos(a) * far);
      this.camera.lookAt(0, this.camera.aspect < 1 ? -2.4 : 0.4, 0);
      this.at.set(me.x, 0, me.z);
    } else {
      this.camera.position.set(this.at.x + r(), Math.sin(1) * this.far + r(), this.at.z + Math.cos(1) * this.far + r());
      this.camera.lookAt(this.at.x + r(), 0, this.at.z);
    }
    this.sun.target.position.copy(this.at);
    this.sun.position.set(this.at.x - 11, 27, this.at.z + 9);
    this.camera.updateMatrixWorld();
  }
  shade(x, z, r) { if (!this.renderer.shadowMap.enabled) this.lay('shade', x, z, r, 0x000000); }
  drawPeople(run, dt) {
    const { me } = run, p = this.person, moving = Math.min(1, Math.hypot(me.vx, me.vz) / WALK);
    this.step = (this.step ?? 0) + Math.hypot(me.vx, me.vz) * dt;
    const turn = Math.atan2(Math.sin(me.yaw - (this.yaw ?? 0)), Math.cos(me.yaw - (this.yaw ?? 0)));
    this.yaw = (this.yaw ?? 0) + turn * Math.min(1, dt * 14);
    p.group.position.set(me.x, 0, me.z);
    p.group.rotation.y = this.yaw;
    p.group.scale.setScalar(1.22);
    if (me.down > 0) { p.sit(this.time); for (let i = 0; i < 3; i++) { const a = this.time * 4 + i * 2.1; this.stamps.put('star', me.x + Math.cos(a) * 0.5, 1.45, me.z + Math.sin(a) * 0.5, -a, 0, 0, 1.1); } } else p.walk(this.step, moving, this.time);
    p.group.visible = !(me.safe > 0 && me.down <= 0 && run.phase === 'fight' && Math.floor(this.time * 14) % 2);
    this.shade(me.x, me.z, 0.55);
    this.lay('ring', me.x, me.z, 0.62, 0xffffff);
    const want = run.kids.length;
    while (this.children.length < want) { const c = new Person(CHILDREN[this.children.length % 6], this.solid, BAGS[this.children.length % 6]); c.group.scale.setScalar(0.82); this.scene.add(c.group); this.children.push(c); }
    this.children.forEach((c, i) => {
      const kid = run.kids[i];
      c.group.visible = !!kid;
      if (!kid) return;
      const waits = kid.state === 'wait';
      c.group.position.set(kid.x, 0, kid.z);
      c.group.rotation.y = waits ? Math.atan2(me.x - kid.x, me.z - kid.z) : kid.yaw;
      c.walk(kid.step, waits ? 0 : 0.9, this.time);
      if (waits) { c.arms[1].rotation.set(0, 0, 2.6 + Math.sin(this.time * 9) * 0.35); c.body.position.y = Math.abs(Math.sin(this.time * 5)) * 0.1; const pulse = 1.25 + Math.sin(this.time * 5) * 0.18; this.lay('ring', kid.x, kid.z, pulse, 0xffe14a); this.lay('glow', kid.x, kid.z, 1.7, 0xffd23a); }
      this.shade(kid.x, kid.z, 0.4);
    });
  }
  drawWeapons(run, dt) {
    const { me, weapons } = run, { stamps } = this, held = weapons.filter(w => WEAPONS[w.id].act !== 'orbit'), out = this.pokes.length;
    held.forEach((w, i) => {
      const a = i / held.length * TAU + 0.5, r = 0.9 + (held.length > 4 ? 0.12 : 0), k = Math.max(0, w.kick ?? 0) ** 2, yaw = w.yaw ?? 0;
      let x = me.x + Math.sin(a) * r, y = me.down > 0 ? 0.25 : 0.95 + Math.sin(this.time * 3 + i) * 0.05, z = me.z + Math.cos(a) * r, face = yaw;
      const { act } = WEAPONS[w.id];
      if (w.id === 'sign') face += (k - 0.3) * 2.6;
      if (w.id === 'yoyo' && out) return;
      x += Math.sin(yaw) * k * (act === 'swing' ? 0.6 : -0.22);
      z += Math.cos(yaw) * k * (act === 'swing' ? 0.6 : -0.22);
      const s = 1.05 + (w.tier - 1) * 0.07 + k * 0.15;
      stamps.put(w.id, x, y, z, face, me.down > 0 ? 1.2 : 0, w.id === 'rope' ? k * 5 : 0, s);
      this.shade(x, z, 0.25);
    });
    let n = 0, i = 0;
    for (const w of weapons) if (WEAPONS[w.id].act === 'orbit') n += atTier(WEAPONS[w.id].n, w.tier);
    for (const w of weapons) if (WEAPONS[w.id].act === 'orbit') { const f = run.figures(w); for (let j = 0; j < f.n; j++, i++) { const a = run.spin + i / n * TAU; stamps.put('cones', me.x + Math.cos(a) * f.range, 0.42, me.z + Math.sin(a) * f.range, a, 0, 0.12, 1.15); } }
    for (const p of this.pokes) {
      p.t += dt / 0.3;
      const d = p.range * Math.sin(Math.min(1, p.t) * Math.PI), x = me.x + Math.sin(p.yaw) * d, z = me.z + Math.cos(p.yaw) * d;
      stamps.put('yoyo', x, 0.7, z, p.yaw, p.t * 20, 0, 1.25);
      stamps.put('bolt', me.x, 0.9, me.z, p.yaw, 0, 0, 0.6, 0.6, d);
    }
    this.pokes = this.pokes.filter(p => p.t < 1);
  }
  drawFoes(run, dt) {
    const { stamps, time } = this;
    for (const f of run.foes) {
      const k = f.size / FOES[f.kind].size * (f.boss ? 1.05 : 1.2), t = time * (f.boss ? 5 : 9) + f.seed * 30, still = f.stun > 0 || f.state === 'aim';
      let y = 0, sx = k, sy = k, sz = k, roll = 0, pitch = 0, x = f.x, { yaw } = f;
      const hop = still ? 0 : Math.abs(Math.sin(t));
      if (f.kind === 'umbrella') { y = 0.35 + Math.sin(time * 3 + f.seed * 9) * 0.1; pitch = f.t < 0.5 && f.state === 'go' ? 0.5 : 0.12; roll = Math.sin(t * 0.4) * 0.15; }
      else if (f.kind === 'book') { y = 0.75 + Math.sin(time * 4 + f.seed * 9) * 0.12; sx = k * (0.86 + Math.sin(time * 16 + f.seed * 9) * 0.2); pitch = 0.1; }
      else if (f.kind === 'accordion') { sx = k * (0.95 + Math.sin(time * 3.2) * 0.17); y = Math.abs(Math.sin(time * 3.2)) * 0.12; }
      else if (f.kind === 'flamingo') { y = 0.08 + Math.sin(time * 3) * 0.08; roll = Math.sin(time * 2.4) * 0.07; }
      else if (f.kind === 'clock') { y = hop * 0.12 * k; roll = f.fuse ? Math.sin(time * 60) * 0.14 : Math.sin(t) * 0.12; if (f.fuse) { const s = 1 + f.fuse * 0.07; sx *= s; sy *= s; } }
      else { y = hop * (f.boss ? 0.1 : 0.2) * k; sy = k * (0.9 + hop * 0.17); sx = sz = k * (1.05 - hop * 0.08); roll = Math.sin(t) * 0.09; }
      if (f.hit > 0) pitch += 0.45 * Math.sin(f.hit / 0.25 * Math.PI);
      if (f.state === 'aim' || (f.state === 'charge' && f.w < 0.9)) { x += Math.sin(time * 55) * 0.05; pitch = -0.25; }
      if (f.state === 'dash' || (f.state === 'charge' && f.w >= 0.9)) pitch = 0.3;
      if (f.state === 'up') y += Math.sin(clamp((f.w - 0.35) / 0.9, 0, 1) * Math.PI) * 4.4;
      if (f.stun > 0) { roll = Math.sin(time * 9) * 0.3; stamps.put('star', f.x + Math.cos(time * 5) * 0.3, 1.25 * k, f.z + Math.sin(time * 5) * 0.3, time * 5, 0, 0, 1.2); }
      if (f.boss && f.age < 1) { const s = soft(clamp(f.age, 0.05, 1)); sx *= s; sy *= s; sz *= s; }
      stamps.put(f.kind, x, y, f.z, yaw, pitch, roll, sx, sy, sz, f.flash > 0 ? FLASH : f.slow > 0.2 ? wash.setRGB(0.75, 0.85, 1.15) : PLAIN);
      this.shade(f.x, f.z, f.size * 1.2);
      if (f.big || f.boss) this.lay('ring', f.x, f.z, f.size * 1.3, f.boss ? 0xff5a4a : 0xffa03a);
      if (f.state === 'charge' && f.w < 0.9) for (let i = 1; i < 9; i++) this.lay('disc', f.x + f.dx * i * 1.05, f.z + f.dz * i * 1.05, 0.34, 0xff5a3c);
      if (f.state === 'aim') for (let i = 1; i < 5; i++) this.lay('disc', f.x + f.dx * i, f.z + f.dz * i, 0.16, 0xff5a3c);
    }
    for (const g of this.ghosts) {
      g.t += dt / (g.runs ? 0.5 : 0.3);
      const s = g.size * (1 - soft(Math.min(1, g.t)));
      stamps.put(g.kind, g.x, 0.2 + g.t * (g.runs ? 0.2 : 1), g.z, g.t * 9, 0, 0, Math.max(0.01, s));
    }
    this.ghosts = this.ghosts.filter(g => g.t < 1);
  }
  drawThrown(run) {
    const { stamps, time } = this;
    for (const b of run.shots) {
      const [id, s, how] = THROWN[b.id], yaw = Math.atan2(b.vx, b.vz), y = b.id === 'tyre' ? 0.62 : b.id === 'paper' ? 1.5 - Math.min(1, b.age * 1.6) : 0.75, turn = b.age * 11;
      stamps.put(id, b.x, y, b.z, how === 'twirl' ? turn * 1.6 : how === 'sway' ? 0.4 : yaw, how === 'spin' || how === 'roll' ? turn : 0, how === 'sway' ? Math.sin(time * 9 + b.x) * 0.3 : 0, s);
      this.shade(b.x, b.z, b.size);
    }
    for (const b of run.lobs) {
      const k = b.t / b.time, [id, s] = THROWN[b.id];
      stamps.put(id, b.x + (b.tx - b.x) * k, 1 + Math.sin(k * Math.PI) * 2.6 - k * 0.8, b.z + (b.tz - b.z) * k, k * 3, k * 7, 0, s);
      this.lay('ring', b.tx, b.tz, b.blast * (0.4 + k * 0.6), SPLATS[b.id]);
    }
    for (const b of run.darts) stamps.put(b.kind === 'umbrella' ? 'drip' : 'sour', b.x, 0.75, b.z, b.kind === 'umbrella' ? Math.atan2(b.vx, b.vz) : 0.3, 0, Math.sin(time * 8 + b.t) * 0.2, 1.25);
    for (const b of run.darts) this.lay('ring', b.x, b.z, 0.3, 0xff5a78);
  }
  drawGround(run) {
    const { stamps, time } = this;
    for (const q of run.zones) {
      const grow = Math.min(1, q.t * 2), stink = q.kind === 'stink', r = q.r * grow;
      this.lay('disc', q.x, q.z, r, stink ? 0x9dbb3a : 0xeef4f8);
      this.lay('disc', q.x + 0.1, q.z - 0.1, r * 0.72, stink ? 0xb8d44e : 0xffffff);
      if (stink) for (let i = 0; i < 4; i++) { const a = time * 0.9 + i * 1.6 + q.x, rise = (time * 0.5 + i * 0.27) % 1; stamps.put('puff', q.x + Math.cos(a) * r * 0.6, 0.2 + rise * 1.3, q.z + Math.sin(a) * r * 0.6, 0, 0, 0, 0.24 * (1 - rise) * grow, undefined, undefined, wash.set(0xb8d44e)); }
    }
    for (const s of run.slams) { const k = s.t / s.time; this.lay('disc', s.x, s.z, s.r * k, 0xff7a5a); this.lay('ring', s.x, s.z, s.r, 0xff3f2f); }
    for (const t of run.traps) stamps.put('banana', t.x, 0.1, t.z, t.yaw, 0, 0, Math.min(1, t.age * 4) * 1.2 * Math.min(1, t.t * 2));
    for (const d of run.drops) {
      const up = Math.min(1, d.t * 3), y = 0.35 + Math.sin(up * Math.PI) * 0.7 + Math.sin(time * 3 + d.seed * 9) * 0.06;
      stamps.put(d.kind === 'snack' || d.kind === 'spanner' || d.kind === 'parcel' ? d.kind : d.kind === 'whistle' ? 'horn' : 'ticket', d.x, y, d.z, time * 2.2 + d.seed * 9, d.kind === 'ticket' ? -0.35 : 0, 0, d.kind === 'ticket' ? (d.n > 9 ? 1.5 : d.n > 2 ? 1.2 : 0.92) : 1.15);
      if (d.kind !== 'ticket') this.lay('glow', d.x, d.z, 1, d.kind === 'snack' ? 0x7be07b : d.kind === 'spanner' ? 0x7fc8ff : 0xffc04a);
      this.shade(d.x, d.z, 0.25);
    }
  }
  drawBus(run, dt) {
    this.jolt = Math.max(0, this.jolt - dt * 3.5);
    const j = calm.matches ? 0 : this.jolt * this.jolt, sad = run.phase === 'over';
    this.bus.position.y = Math.sin(this.time * 17) * 0.008;
    this.bus.rotation.set(Math.sin(this.time * 43) * 0.035 * j, 0, sad ? -0.05 : Math.sin(this.time * 37) * 0.012 * j);
    // See-through while the driver is behind it.
    const { me } = run, hide = me.z < -1 && me.z > -4.2 && Math.abs(me.x) < BUS.w + 0.8, paint = this.busPaint, to = hide ? 0.42 : 1;
    paint.opacity += (to - paint.opacity) * Math.min(1, dt * 9);
    if (paint.opacity > 0.985) paint.opacity = 1;
    if (paint.transparent !== paint.opacity < 1) { paint.transparent = paint.opacity < 1; paint.needsUpdate = true; }
    this.label.opacity = paint.opacity;
    const n = Math.min(run.aboard, 10);
    for (let i = 0; i < n; i++) { const x = WINDOWS[(i * 2) % 5] + (i < 5 ? -0.22 : 0.22); this.stamps.put(`head${i % 6}`, x, 1.68 + Math.abs(Math.sin(this.time * 2.2 + i * 1.7)) * 0.06, 1.4, Math.sin(this.time + i) * 0.4, -0.35, 0, 0.98); }
    this.shade(0, 0, 0.01);
    if (!this.renderer.shadowMap.enabled) this.lay('shade', 0, 0.3, 6.2, 0x000000, 2.6);
    // A battered bus smokes.
    if (run.hull < run.busMax * 0.35 && Math.random() < dt * 9) this.puffs.push({ x: 3.6 + Math.random() * 0.5, y: 1.4, z: (Math.random() - 0.5) * 0.8, vx: -0.7, vz: 0.2, up: 1.6, t: 0, life: 1.1, size: 0.34, grey: true });
  }
  drawEffects(run, dt) {
    const { stamps } = this;
    for (const b of this.bits) {
      b.t -= dt;
      b.vy -= 15 * dt;
      b.x += b.vx * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.z += b.vz * dt;
      stamps.put('bit', b.x, b.y, b.z, b.spin + b.t * 9, b.spin, 0, b.size * Math.min(1, b.t * 5), undefined, undefined, b.color);
    }
    this.bits = this.bits.filter(b => b.t > 0);
    for (const p of this.puffs) {
      p.t += dt;
      const k = p.t / p.life, fade = Math.exp(-dt * 5);
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += (p.up ?? 0.8) * dt;
      p.vx *= fade; p.vz *= fade;
      stamps.put('puff', p.x, p.y, p.z, 0, 0, 0, Math.max(0.01, p.size * (0.6 + k) * (1 - k * k)), undefined, undefined, p.grey ? wash.set(0x6b6b74) : PLAIN);
    }
    this.puffs = this.puffs.filter(p => p.t < p.life);
    for (const b of this.bolts) {
      b.t += dt;
      if (b.t < 0) continue;
      const dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1], w = 1.6 * (1 - b.t / 0.18);
      stamps.put('bolt', b.a[0], 0.8, b.a[1], Math.atan2(dx, dz), 0, 0, w, w, Math.hypot(dx, dz), wash.setRGB(2.4, 2.2, 0.9));
    }
    this.bolts = this.bolts.filter(b => b.t < 0.17);
    // Swings and blasts, each a slice of a ring lying over the ground.
    this.sweeps.forEach((s, i) => {
      s.t += dt / 0.26;
      const shape = this.arcShapes[s.arc] ??= new THREE.RingGeometry(0.2, 1, 30, 1, -Math.PI / 2 - s.arc, s.arc * 2).rotateX(-Math.PI / 2);
      const m = this.arcs[i] ??= this.newArc(), k = Math.min(1, s.t), r = s.r * (s.grow ? 0.45 + 0.55 * soft(k) : 1);
      m.geometry = shape;
      m.visible = true;
      m.position.set(s.x, 0.32, s.z);
      m.rotation.y = s.yaw;
      m.scale.set(r, 1, r);
      m.material.color.set(s.color);
      m.material.opacity = 0.5 * (1 - k);
    });
    this.sweeps = this.sweeps.filter(s => s.t < 1);
    for (let i = this.sweeps.length; i < this.arcs.length; i++) this.arcs[i].visible = false;
  }
  newArc() {
    const m = new THREE.Mesh(this.arcShapes[Math.PI], new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.scene.add(m);
    return m;
  }
  drawWeather(dt) {
    const { fall } = this.place;
    if (!fall || calm.matches) return;
    this.flakes ??= Array.from({ length: 130 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
    const wide = this.halfW * 2.4, deep = this.halfH * 2.4, wrap = (v, size) => v - Math.floor(v / size) * size;
    const color = fall === 'rain' ? wash.set(0xb9d4ee) : null;
    this.flakes.forEach(([a, b, c, d], i) => {
      const t = this.time * (fall === 'rain' ? 1.7 + d * 0.5 : fall === 'snow' ? 0.13 + d * 0.06 : 0.17 + d * 0.1), y = (1 - (t + c) % 1) * 11;
      const drift = fall === 'leaf' ? this.time * 2.4 + Math.sin(this.time * 2 + i) : fall === 'snow' ? Math.sin(this.time + i) * 0.6 : 0;
      const x = this.at.x - wide / 2 + wrap(a * wide + drift - this.at.x, wide), z = this.at.z - deep / 2 + wrap(b * deep - this.at.z, deep);
      if (fall === 'rain') this.stamps.put('bit', x, y, z, 0, 0, 0.06, 0.018, 0.62, 0.018, color);
      else if (fall === 'snow') this.stamps.put('bit', x, y, z, i, i, 0, 0.075);
      else if (i < 70) this.stamps.put('bit', x, y * 0.6, z, this.time * 2 + i, this.time * 3 + i, 0, 0.2, 0.02, 0.13, wash.set([0xd9822b, 0xc75a26, 0xe0ac38][i % 3]));
    });
  }
  // Where a place in the street is on the screen, in CSS pixels.
  onScreen(x, y, z) {
    const p = this.point.set(x, y, z).project(this.camera);
    return [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.h];
  }
}

// Numbers, small bars, and arrows to what is out of sight.
class Marks {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.numbers = [];
    // Whether to show what every hit does.
    this.show = true;
  }
  happen(e) {
    const add = (text, color, size, x = e.x, z = e.z, y = 1.1) => { if (this.numbers.length < 50) this.numbers.push({ text, color, size, x: x + (Math.random() - 0.5) * 0.5, y, z, t: 0 }); };
    if (e.type === 'hit' && this.show && (e.crit || this.numbers.length < 26)) add(String(Math.max(1, Math.round(e.n))), e.crit ? '#ffd53a' : '#fff', e.crit ? 21 : 14);
    if (e.type === 'ouch') add(`-${Math.ceil(e.n)}`, '#ff8a7a', 22, e.x, e.z, 1.9);
    if (e.type === 'dodge') add('Missed!', '#a8f0ff', 17, e.x, e.z, 1.9);
    if (e.type === 'board') add(`+${e.n}`, '#ffe27a', 24, e.x, e.z, 2.4);
    if (e.type === 'take' && e.kind === 'snack') add('Yum!', '#a8f59a', 20, e.x, e.z, 1.9);
    if (e.type === 'take' && e.kind === 'spanner') add('Bus mended', '#a5dcff', 18, e.x, e.z, 1.9);
    if (e.type === 'take' && e.kind === 'parcel') add('A parcel!', '#ffd08a', 20, e.x, e.z, 1.9);
  }
  text(text, x, y, size, color) {
    const { c } = this;
    c.font = `800 ${size}px "Trebuchet MS", "Avenir Next", system-ui, sans-serif`;
    c.lineWidth = size * 0.24;
    c.strokeStyle = '#231f33';
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }
  bar(x, y, w, h, part, color) {
    const { c } = this;
    c.fillStyle = '#231f33cc';
    c.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3);
    c.fillStyle = color;
    c.fillRect(x - w / 2, y, w * clamp(part, 0, 1), h);
  }
  draw(run, world, dt, on) {
    const { c, canvas } = this, ratio = Math.min(devicePixelRatio, 2), { w, h } = world;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    for (const n of this.numbers) n.t += dt;
    this.numbers = this.numbers.filter(n => n.t < 0.65);
    if (!on) { this.numbers.length = 0; return; }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const { me } = run;
    for (const f of run.foes) {
      if (f.big && f.hp < f.max) { const [x, y] = world.onScreen(f.x, f.size * 2.3, f.z); this.bar(x, y, 38, 5, f.hp / f.max, '#ffa03a'); }
      if (f.fuse) { const [x, y] = world.onScreen(f.x, 1.9, f.z); this.text(String(Math.max(1, Math.ceil(3 - f.fuse))), x, y, 26, '#ff7a5a'); }
    }
    const [mx, my] = world.onScreen(me.x, 0, me.z);
    if (run.phase === 'fight') {
      if (me.down > 0) this.text(`${Math.ceil(me.down)}`, mx, my - 74, 26, '#fff');
      else this.bar(mx, my + 15, 40, 5, me.energy / run.maxEnergy, me.energy < run.maxEnergy * 0.35 ? '#ff7a5a' : '#7be07b');
    }
    for (const k of run.kids) if (k.state === 'wait') { const [x, y] = world.onScreen(k.x, 1.95, k.z); this.text('Over here!', x, y, 14, '#ffe27a'); }
    for (const n of this.numbers) {
      const [x, y] = world.onScreen(n.x, n.y + n.t * 1.5, n.z);
      c.globalAlpha = Math.min(1, (0.65 - n.t) * 4);
      this.text(n.text, x, y, n.size * (n.t < 0.08 ? 0.7 + n.t * 5 : 1.1), n.color);
    }
    c.globalAlpha = 1;
    // Arrows along the edge, clear of the bars at the top.
    const point = (x, z, color, label, y0 = 0.6) => {
      const [sx, sy] = world.onScreen(x, y0, z), top = 118, side = 30;
      if (sx > 8 && sx < w - 8 && sy > 60 && sy < h - 8) return;
      const ax = clamp(sx, side, w - side), ay = clamp(sy, top, h - side), a = Math.atan2(sy - ay, sx - ax);
      c.save();
      c.translate(ax, ay);
      c.fillStyle = color;
      c.strokeStyle = '#231f33';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 17, 0, 7);
      c.stroke();
      c.fill();
      c.rotate(a);
      c.beginPath();
      c.moveTo(28, 0);
      c.lineTo(15, -9);
      c.lineTo(15, 9);
      c.closePath();
      c.stroke();
      c.fill();
      c.rotate(-a);
      c.fillStyle = '#231f33';
      c.font = '800 15px "Trebuchet MS", system-ui, sans-serif';
      c.fillText(label, 0, 1);
      c.restore();
    };
    if (run.phase !== 'fight') return;
    for (const k of run.kids) if (k.state === 'wait') point(k.x, k.z, '#ffe14a', '!');
    for (const f of run.foes) { if (f.boss) point(f.x, f.z, '#ff7a5a', 'B'); if (f.kind === 'wallet') point(f.x, f.z, '#9be08a', '$'); if (f.fuse) point(f.x, f.z, '#ff5a4a', String(Math.max(1, Math.ceil(3 - f.fuse)))); }
    const [bx, by] = world.onScreen(0, 1, 0);
    if (bx < -60 || bx > w + 60 || by < 20 || by > h + 20) point(0, 0, '#ffb70f', '42', 1);
  }
}

// One picture with everything the shop and the garage show, made from the same shapes.
const ICONS = { across: 10, down: 9, cell: 128, ids: [...Object.keys(WEAPON_SHAPES), ...Object.keys(ITEM_SHAPES), ...Object.keys(LOOKS), ...Object.keys(FOE_SHAPES)] };
function takeIcons(renderer) {
  const { across, down, cell, ids } = ICONS, W = across * cell, H = down * cell, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true }), sun = new THREE.DirectionalLight(0xffffff, 3.2), sphere = new THREE.Sphere(), box = new THREE.Box3();
  sun.position.set(-2, 4, 4);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc9b9a8, 1.9));
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.setScissorTest(true);
  ids.forEach((id, i) => {
    const thing = LOOKS[id] ? new Person(LOOKS[id], material).group : new THREE.Mesh(merge((WEAPON_SHAPES[id] ?? ITEM_SHAPES[id] ?? FOE_SHAPES[id])()), material);
    thing.rotation.y = LOOKS[id] || FOE_SHAPES[id] ? 0.35 : ['crayons', 'peas', 'recorder', 'planes', 'horn', 'honker', 'exhaust', 'yoyo', 'tyre', 'shoes'].includes(id) ? 0.95 : 0.45;
    scene.add(thing);
    thing.updateMatrixWorld(true);
    box.setFromObject(thing, true).getBoundingSphere(sphere);
    // Of a driver, only from the belt up.
    if (LOOKS[id]) { sphere.center.y = 1.17; sphere.radius = 0.62; }
    const far = sphere.radius * 0.93 / Math.sin(Math.PI / 18);
    camera.position.set(sphere.center.x, sphere.center.y + far * (LOOKS[id] ? 0.06 : 0.36), sphere.center.z + far * 0.94);
    camera.lookAt(sphere.center);
    const x = i % across * cell, y = H - cell - Math.floor(i / across) * cell;
    renderer.setViewport(x, y, cell, cell);
    renderer.setScissor(x, y, cell, cell);
    renderer.render(scene, camera);
    scene.remove(thing);
    thing.traverse(o => o.geometry?.dispose());
  });
  const flat = document.createElement('canvas');
  flat.width = W;
  flat.height = H;
  flat.getContext('2d').drawImage(renderer.domElement, 0, 0);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, W, H);
  material.dispose();
  return flat;
}
