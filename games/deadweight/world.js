// Deadweight: everything 3D. Reads the voyage, and never changes it. Uses shared/scene.js and models.js.
// The voyage happens in the plane z = 0. The sky is the page's own background, behind a clear canvas.

const DROPS = 260; // of rain
const PUFFS = 90;
const SEA = { wide: 150, across: 72, deep: 26 };
const blend = (a, b, k) => a + (b - a) * k;
const nearer = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)); // moves smoothly, whatever the frame rate
const bump = x => Math.exp(-x * x);

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 5, 700);
    this.light = new THREE.HemisphereLight(0xf3fbff, 0x7f9aa0, 2.1);
    this.sun = new THREE.DirectionalLight(0xfff1de, 2.3);
    this.sun.position.set(-9, 26, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -12, near: 1, far: 70 });
    this.scene.add(this.light, this.sun);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = motion.matches;
    motion.addEventListener('change', () => { this.still = motion.matches; });

    this.t = 0;
    this.gale = 0; // how stormy it looks, from 0 to 1
    this.shake = 0;
    this.flash = 0;
    this.away = 0; // how far she has sailed from the quay
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 };
    this.frame = null; // what the camera shows: { y, half: how far up and down, d: its distance }
    this.v = new THREE.Vector3();
    this.spot = new THREE.Object3D();
    this.models = new Map(); // body to model
    this.outline = new THREE.MeshBasicMaterial({ color: 0x1d2b3a, transparent: true, opacity: 0.38, depthWrite: false });
    this.ghost = null;

    this.sea = this.makeSea();
    this.shore = this.makeShore();
    this.crane = this.makeCrane();
    this.rain = this.makeRain();
    this.puffs = this.makePuffs();
  }

  // ---------------------------------------------------------------- the surroundings

  makeSea() {
    const { across, deep, wide } = SEA;
    const geometry = new THREE.PlaneGeometry(1, 1, across, deep);
    const at = geometry.attributes.position;
    // Close together where the ship is, and far apart towards the horizon.
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) * 2, w = 0.5 - at.getY(i);
      at.setXYZ(i, (u * 0.35 + u * Math.abs(u) * 0.65) * wide, 0, -320 * (1 - w) ** 3.2 + 46 * w);
    }
    this.foam = new THREE.BufferAttribute(new Float32Array(at.count * 3), 3);
    geometry.setAttribute('color', this.foam);
    this.seaPaint = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, vertexColors: true });
    const mesh = new THREE.Mesh(geometry, this.seaPaint);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.seaColors = [new THREE.Color(0x4fa3a6), new THREE.Color(0x2b4a5a)];
    return at;
  }
  // The island that is sinking, slowly and politely.
  makeShore() {
    const g = new THREE.Group(), far = new THREE.Group();
    const grass = paint(0x9dbb8f), grass2 = paint(0x86a985), rock = paint(0x9c8f94);
    for (const [x, z, w, h] of [[-30, -95, 34, 9], [4, -110, 30, 6], [32, -120, 26, 11], [-62, -130, 30, 15]]) put(far, BALL, x % 4 ? grass : grass2, [x, -1, z], [w, h, 12]).castShadow = false;
    // Houses up to their window sills in the sea.
    const walls = [PAINT.blush, PAINT.white, PAINT.sky, PAINT.pale];
    [[-24, -72, 1], [-17, -76, 1.2], [-10, -73, 0.9], [9, -80, 1.1], [16, -77, 1], [25, -84, 1.3]].forEach(([x, z, k], i) => {
      const house = new THREE.Group();
      block(house, walls[i % 4], [-1.9, -2, 1.9, 2.2], 3);
      prism(house, i % 2 ? PAINT.rhubarb : PAINT.slate, [[-2.2, 2.2], [2.2, 2.2], [0, 4]], 3.4);
      block(house, PAINT.slate, [0.9, 2.6, 1.4, 4.2], 0.5);
      for (const wx of [-0.95, 0.95]) block(house, PAINT.glass, [wx - 0.4, 0.7, wx + 0.4, 1.6], 0.1, 1.5);
      house.position.set(x, 0, z);
      house.rotation.z = ((i * 7) % 5 - 2) * 0.025;
      house.scale.setScalar(k * 1.25);
      far.add(house);
    });
    const tower = new THREE.Group(); // a lighthouse, taking on water
    put(tower, new THREE.CylinderGeometry(1.1, 1.7, 13, 16), PAINT.white, [0, 5, 0]);
    for (const y of [3, 7.6]) put(tower, new THREE.CylinderGeometry(1.42 - y * 0.035, 1.56 - y * 0.035, 1.9, 16), PAINT.rhubarb, [0, y, 0], [1.03, 1, 1.03]);
    this.lamp = put(tower, ROD, new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffd873, emissiveIntensity: 0.4 }), [0, 12.2, 0], [0.8, 1.5, 0.8]);
    put(tower, SPIKE, PAINT.rhubarb, [0, 13.5, 0], [1.3, 1.2, 1.3]);
    tower.position.set(36, -2, -76);
    tower.rotation.z = -0.09;
    far.add(tower);
    far.traverse(o => { o.castShadow = o.receiveShadow = false; });
    this.far = far;
    this.scene.add(far);

    block(g, PAINT.stone, [-40, -4, -11.4, 1.1], 14, -3);
    block(g, rock, [-40, 0.85, -11.25, 1.12], 14.2, -3);
    for (const z of [2, -4]) { put(g, ROD, PAINT.ink, [-11.9, 1.4, z], [0.25, 0.7, 0.25]); put(g, BALL, PAINT.ink, [-11.9, 1.8, z], [0.34, 0.2, 0.34]); }
    [['wardrobe', -16, -4], ['chest', -14.6, -4.6], ['founder', -18.5, -3], ['piano', -14.4, 1.6], ['bath', -17.8, 1.2]].forEach(([id, x, z]) => {
      const kind = kindOf(id), model = buildCargo(kind, bodyOf(kind));
      model.position.set(x, 1.12 + bodyOf(kind).middle.y, z);
      g.add(model);
    });
    this.scene.add(g);
    return g;
  }
  makeCrane() {
    const g = new THREE.Group(), jib = new THREE.Group(), trolley = new THREE.Group();
    const mast = new THREE.Group();
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) block(mast, PAINT.brass, [x - 0.09, 0, x + 0.09, 44], 0.18, z);
    for (let y = 1; y < 44; y += 1.4) block(mast, PAINT.brass, [-0.5, y - 0.06, 0.5, y + 0.06], 1.1);
    mast.position.set(-13, 1, -1.8);
    for (const y of [0, 0.75]) block(jib, PAINT.brass, [-16.5, y - 0.09, 10.2, y + 0.09], 0.18, -1.8);
    for (let x = -16; x < 10; x += 1.1) put(jib, BOX, PAINT.brass, [x + 0.3, 0.38, -1.8], [0.09, 0.95, 0.1], [0, 0, (Math.round(x * 10) % 2 ? 1 : -1) * 0.65]);
    block(jib, PAINT.slate, [-16.6, -1.2, -14.8, 0.3], 1.4, -1.8);
    block(trolley, PAINT.rhubarb, [-0.75, -0.42, 0.75, -0.12], 2.6, -0.6);
    for (const x of [-0.5, 0.5]) put(trolley, ROD, PAINT.ink, [x, 0.04, -1.55], [0.16, 0.2, 0.16], [Math.PI / 2, 0, 0]);
    put(trolley, ROD, PAINT.ink, [0, -0.3, 0], [0.28, 0.5, 0.28], [Math.PI / 2, 0, 0]);
    this.driver = buildDriver();
    this.driver.position.set(0, -0.12, 0.2);
    trolley.add(this.driver);
    jib.add(trolley);
    this.rope = put(g, ROD, PAINT.ink, [0, 0, 0], [0.045, 1, 0.045]);
    this.hookUp = put(g, RING, PAINT.ink, [0, 0, 0], [0.16]);
    g.add(mast, jib);
    this.scene.add(g);
    this.guide = put(this.scene, BOX, this.outline, [0, 0, 0]);
    return { g, jib, trolley, height: 12 };
  }
  makeRain() {
    const spots = new THREE.BufferAttribute(new Float32Array(DROPS * 6), 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', spots);
    this.rainPaint = new THREE.LineBasicMaterial({ color: 0xdcebf0, transparent: true, opacity: 0, depthWrite: false });
    const lines = new THREE.LineSegments(geometry, this.rainPaint);
    lines.frustumCulled = false;
    this.scene.add(lines);
    return { spots, lines, list: Array.from({ length: DROPS }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() })) };
  }
  makePuffs() {
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), PUFFS);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, next: 0, list: Array.from({ length: PUFFS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, big: 0, full: 1, fall: 0 })) };
  }
  puff(x, y, { big = 0.2, up = 2, side = 2, life = 0.7, fall = 9, n = 1, z = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = this.puffs.list[this.puffs.next = (this.puffs.next + 1) % PUFFS];
      const r = () => Math.random() * 2 - 1;
      Object.assign(p, { x: x + r() * 0.5, y, z: z + r() * 0.8, vx: r() * side, vy: up * (0.5 + Math.random()), life: life * (0.6 + Math.random() * 0.6), big: big * (0.6 + Math.random() * 0.8), fall });
      p.full = p.life;
    }
  }

  // ---------------------------------------------------------------- a new voyage

  begin(voyage) {
    for (const model of this.models.values()) this.scene.remove(model);
    this.models.clear();
    if (this.ship) this.scene.remove(this.ship);
    if (this.ghost) this.scene.remove(this.ghost);
    this.ghost = null;
    this.ghostOf = null;
    this.ship = buildShip(voyage.ship);
    this.scene.add(this.ship);
    this.away = 0;
    this.hanging = null;
  }
  happen(e) {
    if (e.type === 'knock' && e.hard > 1.5) this.puff(e.x, e.y, { n: Math.min(5, Math.round(e.hard)), big: 0.09, up: 1, side: 1.8, life: 0.4, fall: 2 });
    if (e.type === 'knock' && e.weight * e.hard > 14) this.shake = Math.max(this.shake, Math.min(0.3, e.weight * e.hard * 0.006));
    if (e.type === 'splash') this.puff(e.x, 0.1, { n: 16, big: 0.3, up: 6, side: 2.6, life: 0.95, fall: 12 });
    if (e.type === 'over' && !e.safe) for (let x = -5; x <= 5; x += 2) this.puff(x, 0.1, { n: 5, big: 0.4, up: 6, side: 3, life: 1.2, fall: 10 });
  }

  // ---------------------------------------------------------------- the view

  resize() {
    this.size = fitView(this.renderer, this.camera);
    this.aim(0, true);
  }
  // Points the camera so that what matters fills the part of the picture that no panel covers.
  aim(dt, at_once = false) {
    const { w, h } = this.size, { left, right, top, bottom } = this.inset;
    const wide = Math.max(120, w - left - right), tall = Math.max(120, h - top - bottom);
    const low = -3.1, high = this.want ?? 13, half = (high - low) / 2;
    const slope = Math.tan((this.camera.fov * DEGREE) / 2);
    const d = Math.max((half * h) / (slope * tall), ((tall > wide ? 7.6 : 9.7) * w) / (slope * this.camera.aspect * wide));
    // Where the width decides, there is height to spare. Keep the water near the bottom, or she would float in the middle.
    const spare = Math.max(0, (d * slope * tall) / h - half);
    const want = { y: (high + low) / 2 + spare * 0.45, d };
    const f = this.frame;
    this.frame = !f || at_once ? want : { y: nearer(f.y, want.y, 1.8, dt), d: nearer(f.d, want.d, 1.8, dt) };
    const { camera } = this;
    const jolt = this.still ? 0 : this.shake;
    camera.position.set(Math.sin(this.t * 61) * jolt * 0.4, this.frame.y + this.frame.d * 0.11 + Math.sin(this.t * 53) * jolt, this.frame.d);
    camera.lookAt(0, this.frame.y, 0);
    camera.setViewOffset(w, h, (right - left) / 2, (bottom - top) / 2, w, h);
    camera.updateMatrixWorld();
  }
  // Metres along the deck under a point of the page.
  metres(clientX, clientY) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.v.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2, 0.5).unproject(this.camera);
    const { x, y, z } = this.camera.position;
    const k = -z / (this.v.z - z);
    return { x: x + (this.v.x - x) * k, y: y + (this.v.y - y) * k };
  }
  get perPixel() { return Math.abs(this.metres(101, 100).x - this.metres(100, 100).x); }

  // ---------------------------------------------------------------- every frame

  // `k` is how far time has come between the last step and the next. `mode` is 'title', 'play' or 'done'.
  draw(dt, voyage, k, mode) {
    this.t += dt;
    const atSea = voyage.phase !== 'load';
    this.gale = nearer(this.gale, voyage.phase === 'sail' ? Math.min(1, voyage.sailed / 4) * (voyage.sailed > STORM.length - 3 ? 0.35 : 1) : voyage.phase === 'over' ? (voyage.result.safe || !voyage.sailed ? 0 : 0.8) : 0.25 * Math.min(1, voyage.ran / TIDE) ** 2, 1.3, dt);
    if (atSea) this.away = Math.min(75, this.away + dt * Math.min(7, 1 + voyage.sailed * 1.6));
    this.shake *= Math.exp(-dt * 7);
    this.drawShip(voyage, k);
    this.drawCrane(dt, voyage, mode);
    this.drawSea(voyage);
    this.drawWeather(dt, voyage);
    this.movePuffs(dt);
    this.shore.position.x = this.crane.g.position.x = -this.away;
    this.far.position.x = -this.away * 0.6;
    this.want = atSea ? Math.max(9.5, voyage.height + 6.5) : this.crane.height + 2.2;
    this.aim(dt);
    this.renderer.render(this.scene, this.camera);
  }
  place(model, body, k) {
    const was = body.was ?? body;
    model.position.set(blend(was.x, body.x, k), blend(was.y, body.y, k), 0);
    model.rotation.z = blend(was.a, body.a, k);
  }
  drawShip(voyage, k) {
    this.place(this.ship, voyage.hull, k);
    this.ship.flag.rotation.y = Math.sin(this.t * (4 + this.gale * 9)) * 0.35;
    const aboard = new Set();
    for (const { kind, body } of voyage.cargo) {
      aboard.add(body);
      if (!this.models.has(body)) { const model = buildCargo(kind, body); this.models.set(body, model); this.scene.add(model); }
      this.place(this.models.get(body), body, k);
    }
    if (voyage.held) {
      const { kind, body } = voyage.held;
      aboard.add(body);
      if (!this.models.has(body)) { const model = buildCargo(kind, body); this.models.set(body, model); this.scene.add(model); }
      this.place(this.models.get(body), body, k);
    }
    for (const [body, model] of this.models) if (!aboard.has(body)) { this.scene.remove(model); this.models.delete(body); }
  }
  drawCrane(dt, voyage, mode) {
    const { crane, driver } = this, { held } = voyage;
    const top = voyage.height + FREEBOARD;
    crane.height = nearer(crane.height, Math.max(10.8, top + 7.2), 2, dt);
    crane.jib.position.y = crane.height;
    crane.trolley.position.x = blend(voyage.wasX ?? voyage.x, voyage.x, 1);
    driver.rotation.y = nearer(driver.rotation.y, voyage.v < -0.4 ? Math.PI * 0.86 : voyage.v > 0.4 ? 0.14 : driver.rotation.y, 9, dt);
    driver.neck.rotation.z = nearer(driver.neck.rotation.z, held ? -0.35 - Math.min(0.4, Math.abs(voyage.v) * 0.06) : 0.05, 6, dt);
    // The rope runs from the trolley to whatever hangs from it, or to the bare hook.
    const end = held ? { x: held.body.x, y: held.body.y + (held.body.top - held.body.y) * 0.9 } : { x: voyage.x, y: crane.height - 2.2 };
    const from = { x: voyage.x, y: crane.height - 0.3 };
    const dx = end.x - from.x, dy = end.y - from.y;
    this.rope.visible = this.hookUp.visible = crane.g.visible = mode !== 'title' || !voyage.demo;
    this.rope.position.set((from.x + end.x) / 2, (from.y + end.y) / 2, 0);
    this.rope.scale.y = Math.max(0.1, Math.hypot(dx, dy));
    this.rope.rotation.z = Math.atan2(-dx, dy);
    this.hookUp.position.set(end.x, end.y, 0);
    // Where it would come to rest if let go now.
    if (this.ghostOf !== held?.body) {
      if (this.ghost) this.scene.remove(this.ghost);
      this.ghost = null;
      this.ghostOf = held?.body ?? null;
      if (held) {
        this.ghost = buildCargo(held.kind, held.body);
        this.ghost.traverse(o => { if (o.isMesh) { o.material = this.outline; o.castShadow = o.receiveShadow = false; } });
        this.ghost.scale.z = 0.02;
        this.scene.add(this.ghost);
      }
    }
    if (held && mode === 'play') {
      const y = voyage.rest(held.body, held.body.x);
      this.ghost.position.set(held.body.x, y, 1);
      this.ghost.rotation.z = held.body.a;
      const gap = held.body.y - y;
      this.ghost.visible = y > 1;
      this.guide.visible = gap > 0.3;
      this.guide.position.set(held.body.x, y + gap / 2, -0.95);
      this.guide.scale.set(0.06, Math.max(0.01, gap), 0.02);
    } else { this.guide.visible = false; if (this.ghost) this.ghost.visible = false; }
  }
  drawSea(voyage) {
    const at = this.sea, { t, gale } = this;
    const slope = Math.tan(voyage.lean()), rough = 0.1 + gale * 0.3;
    // Each big wave can be seen coming, and passes under her.
    const crests = [];
    if (voyage.phase !== 'load') for (const w of voyage.waves) {
      const s = voyage.sailed - w.at;
      if (s > -4 && s < 4) crests.push({ x: w.side * (s - 0.7) * 10, tall: 2.6 * (w.size / (voyage.ship.storm * DEGREE)) });
    }
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), near = bump(z / 26);
      let y = slope * x * bump(x / 13) * near + rough * (Math.sin(x * 0.55 + t * 1.3 + z * 0.21) + Math.sin(x * 0.23 - t * 0.9 + z * 0.5) * 0.8) * (1 - 0.6 * bump(x / 7) * near);
      const clear = 1 - 0.85 * bump(x / 7) * bump(z / 6); // she rides over it rather than through it
      // Troughs are darker and crests white, or the waves could not be told from the sea behind them.
      let light = 0.93 + 0.16 * y;
      for (const c of crests) {
        const rise = bump((x - c.x + z * 0.12) / 4.2) * near;
        y += c.tall * rise * clear;
        light += 3 * rise ** 3;
      }
      at.setY(i, y - 0.1);
      this.foam.setXYZ(i, Math.min(light, 3), Math.min(light, 3), Math.min(light, 3));
    }
    at.needsUpdate = this.foam.needsUpdate = true;
  }
  drawWeather(dt, voyage) {
    const { gale, light, sun } = this;
    this.flash = Math.max(0, this.flash - dt * 3.5);
    light.intensity = 2.1 - gale * 0.95 + this.flash * (this.still ? 0.6 : 2.4);
    sun.intensity = 2.3 - gale * 1.7;
    this.seaPaint.color.copy(this.seaColors[0]).lerp(this.seaColors[1], gale);
    this.lamp.material.emissiveIntensity = 0.4 + gale * (1.4 + Math.sin(this.t * 2));
    const { spots, lines, list } = this.rain;
    lines.visible = gale > 0.4;
    if (!lines.visible) return;
    this.rainPaint.opacity = (gale - 0.4) * 0.75;
    const slant = -1.5 - voyage.wind() * 3, tall = 24;
    list.forEach((p, i) => {
      p.y -= (dt * 26) / tall;
      if (p.y < 0) { p.y += 1; p.x = Math.random(); }
      const y = p.y * tall - 1, x = (p.x * 2 - 1) * 20 - (slant * y) / 12, z = p.z * 12 - 4;
      spots.setXYZ(i * 2, x, y, z);
      spots.setXYZ(i * 2 + 1, x - slant / 18, y + 0.75, z);
    });
    spots.needsUpdate = true;
  }
  movePuffs(dt) {
    const { mesh, list } = this.puffs;
    list.forEach((p, i) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= p.fall * dt;
      this.spot.position.set(p.x, p.y, p.z);
      this.spot.rotation.set(p.x, p.y, 0);
      this.spot.scale.setScalar(p.life > 0 ? p.big * Math.min(1, (p.life / p.full) * 2) : 0);
      this.spot.updateMatrix();
      mesh.setMatrixAt(i, this.spot.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
