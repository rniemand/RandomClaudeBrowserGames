// Draws a Sim in first person. It never changes the Sim.

const EYE = 1.6;
const BITS = 260;
const FLYING = 70;
// The press shows up to this many cans at once: across, deep, layers and the size of one.
const GRIDS = [[1, 1, 1, 0.46], [2, 1, 1, 0.44], [3, 2, 1, 0.32], [4, 3, 1, 0.27], [7, 5, 1, 0.19], [10, 8, 1, 0.155], [10, 8, 2, 0.15], [10, 8, 3, 0.145]];

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.4;
    this.scene.background = this.scene.environment = sky();
    this.scene.environmentIntensity = 0.95;
    this.scene.fog = new THREE.Fog(HAZE, 15, 420);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 900);
    this.camera.rotation.order = 'YXZ';
    this.sun = new THREE.DirectionalLight(0xffe2bc, 3.6);
    this.sun.position.set(...SUN);
    this.sun.target.position.set(0, 0, -4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.002;
    this.sun.shadow.normalBias = 0.045;
    Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 });
    this.scene.add(this.sun, this.sun.target);
    this.time = 0;
    this.sharp = Math.min(devicePixelRatio, 2);
    this.slow = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.v = new THREE.Vector3();
    this.shake = 0;
    this.aside = 0;
    this.reach = 0;
    this.show = 0; // Seconds of looking at what the mountain hid.
    this.helpers = new Map();
    this.still();
    this.live = new CanField(this.scene, 900);
    this.fly = Array.from({ length: FLYING }, () => ({ t: 1, from: [0, 0, 0], to: [0, 0, 0], k: 0, flat: 0, size: 0.24, wait: 0 }));
    this.nextFly = 0;
    this.bits = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }), BITS);
    this.bits.frustumCulled = false;
    this.bit = Array.from({ length: BITS }, () => ({ life: 0, whole: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0 }));
    this.nextBit = 0;
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, this.c.set(0xffffff));
    this.scene.add(this.bits);
    this.hands = [-1, 1].map(handModel);
    this.scene.add(...this.hands);
    this.gold = oneCan(0, GOLD);
    this.gold.scale.setScalar(1.5);
    this.scene.add(this.gold);
    this.arrow = group(this.scene);
    put(this.arrow, SPIKE, lamp(0xf0b13a, 0.7), [0, 0, 0], [0.15, 0.3, 0.15], [Math.PI, 0, 0]);
    this.arrow.traverse(m => { m.castShadow = false; });
  }

  // ---- what never moves ----
  still() {
    const { scene } = this, { fraction } = dice(3), yard = group(scene);
    // Finer squares near the middle, so that the ground can be darker here and there.
    const land = new THREE.PlaneGeometry(2, 2, 90, 90), spots = land.attributes.position, tint = new Float32Array(spots.count * 3);
    for (let i = 0; i < spots.count; i++) {
      const wide = v => Math.sign(v) * (Math.abs(v) * 28 + Math.abs(v) ** 6 * 422), x = wide(spots.getX(i)), y = wide(spots.getY(i));
      spots.setXY(i, x, y);
      land.attributes.uv.setXY(i, x / 900, y / 900);
      const grain = (s, o) => BROAD[((Math.floor(y * s + o) % GRAIN + GRAIN) % GRAIN) * GRAIN + ((Math.floor(x * s + o) % GRAIN) + GRAIN) % GRAIN];
      const v = 0.62 + grain(9, 40) * 0.5, green = smooth(15, 30, Math.hypot(x, y)) * smooth(-14, -4, -y) * 0.75;
      tint.set([v * (1 - green * 0.42), v * (1 - green * 0.2), v * (1 - green * 0.62)], i * 3);
    }
    land.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const floor = new THREE.Mesh(land, gravel());
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const blots = group(scene), blot = (x, z, w, d, turn = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blotch());
      pose(m, [x, 0.012, z], [1], [-Math.PI / 2, 0, turn]);
      blots.add(m);
    };

    const heaped = heapMaps(this.renderer), heapPaint = (u, v, color) => {
      const maps = Object.fromEntries(Object.entries(heaped).map(([k, t]) => { const c = t.clone(); c.repeat.set(u, v); return [k, c]; }));
      return new THREE.MeshStandardMaterial({ ...maps, color, roughness: 0.5, metalness: 0.35 });
    };
    // The mountain: a cone with ridges and gullies. It shrinks as a whole, about the middle of its foot.
    const cone = new THREE.ConeGeometry(95, 70, 150, 44, true), at = cone.attributes.position, shade = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i) + 35, z = at.getZ(i), up = y / 70, u = (i % 151) % 150 / 150 * GRAIN, v = up * 150;
      const rough = BROAD[(Math.floor(v) % GRAIN) * GRAIN + Math.floor(u)] - 0.5, small = BROAD[(Math.floor(v * 3.4 + 77) % GRAIN) * GRAIN + Math.floor(u * 3) % GRAIN] - 0.5;
      const slump = 1 + rough * 0.42 * (1 - up * 0.4) + small * 0.1 + Math.sin(up * Math.PI) * -0.07;
      at.setXYZ(i, x * slump, up <= 0 ? -1 : y * (1 + rough * 0.12) + small * 3 * (1 - up), z * slump);
      // Gullies are darker, ridges brighter, and the foot is dusty.
      const l = clamp(0.8 + rough * 1.5 + small * 0.9, 0.34, 1.25), dust = smooth(0.12, 0, up) * 0.45;
      shade.set([l * (1 - dust * 0.35), l * (1 - dust * 0.45), l * (1 - dust * 0.62)], i * 3);
    }
    cone.computeVertexNormals();
    cone.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    const paintOfIt = heapPaint(56, 11, 0xffffff);
    paintOfIt.vertexColors = true;
    this.mountain = new THREE.Mesh(cone, paintOfIt);
    this.mountain.position.set(0, 0, -122);
    scene.add(this.mountain);
    this.machine = machineModel();
    this.machine.group.position.set(0, 0, -122);
    this.machine.group.traverse(m => { m.castShadow = false; });
    scene.add(this.machine.group);

    // The heap in the yard.
    const { pile } = PLACES;
    this.heap = group(scene, pile.x, 0, pile.z);
    put(this.heap, new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), heapPaint(3, 1, 0x8a8a8a), [0, -0.1, 0], [3, 2, 2.6]);
    const heap = new CanField(this.heap, 900);
    heap.begin();
    for (let i = 0; i < 900; i++) {
      // Evenly over the dome, with a few that rolled off.
      const a = fraction() * Math.PI * 2, up = i % 12 ? fraction() : 0, d = Math.sqrt(1 - up * up) * (i % 12 ? 1 : 1 + fraction() * 0.25);
      heap.add(Math.cos(a) * d * 3, up * 2 + 0.06 + fraction() * 0.06, Math.sin(a) * d * 2.6, 0.34, Math.floor(fraction() * 8), 0, fraction() * 6, fraction() * 6, fraction() * 6, 0.62 + fraction() * 0.38);
    }
    // The dome's shadow is enough.
    heap.end(false);
    // In the heap's own group, as it goes when the heap does.
    this.heap.add(pose(new THREE.Mesh(new THREE.PlaneGeometry(8.6, 7.6), blotch()), [0, 0.012, 0], [1], [-Math.PI / 2, 0, 0]));
    // Strays along the foot of the mountain.
    const strays = new CanField(scene, 260);
    strays.begin();
    for (let i = 0; i < 260; i++) {
      const flat = fraction() < 0.35 ? 1 : 0;
      strays.add((fraction() - 0.5) * 52, flat ? 0.035 : 0.1, -11 - fraction() * 16, 0.34, Math.floor(fraction() * 8), flat, flat ? 0 : Math.PI / 2, fraction() * 6, flat ? 0 : fraction() * 6, 0.55 + fraction() * 0.4);
    }
    strays.end(false);

    // The fence of roofing sheets, open towards the mountain.
    const sheet = new THREE.PlaneGeometry(1.42, 2.4, 40, 1), wave = sheet.attributes.position;
    for (let i = 0; i < wave.count; i++) wave.setZ(i, Math.cos(wave.getX(i) * 44) * 0.022);
    sheet.computeVertexNormals();
    for (let i = 0; i < 40; i++) {
      const a = (-0.12 + i / 39 * 1.24) * Math.PI, x = Math.cos(a) * 14, z = Math.sin(a) * 14;
      if (Math.abs(x) < 1.9 && z > 0) continue;
      put(yard, sheet, zinc([0xd9dcdd, 0xc4c8c9, 0xe4e2dc, 0xa9b6b4, 0xcdb9a4][(i * 7) % 5]), [x, 1.2 + (i * 5 % 4) * 0.025, z], [1], [0, -a - Math.PI / 2, (i * 3 % 5 - 2) * 0.007]);
      if (i % 2) fix(yard, BOX, timber(0x7d6d5b), [x * 1.012, 1.25, z * 1.012], [0.1, 2.5, 0.1], [0, -a, 0]);
      for (const y of [0.5, 1.95]) fix(yard, BOX, timber(0x7d6d5b), [x * 1.007, y, z * 1.007], [1.45, 0.09, 0.045], [0, -a - Math.PI / 2, 0]);
    }
    for (const x of [-1.8, 1.8]) fix(yard, BOX, rusty(), [x, 1.95, 13.9], [0.16, 3.9, 0.16]);
    fix(yard, BOX, rusty(), [0, 3.95, 13.9], [3.8, 0.12, 0.12]);
    const gate = sign(['CAN DO SCRAPYARD'], 3.4, 0.72, '#2b3033', '#cfc9b6');
    gate.position.set(0, 3.45, 13.85);
    gate.rotation.y = Math.PI;
    yard.add(gate);
    this.around(yard, blot, fraction);
    for (const [x, z, w, d, t] of [[-3.8, -3.6, 3.4, 2.6], [4.6, -4, 5.4, 3.2, -0.25], [-9.4, 1.6, 2.2, 5.2, 0.2]]) blot(x, z, w, d, t);

    this.truck = truckModel();
    this.truck.group.position.set(PLACES.truck.x, 0, PLACES.truck.z);
    this.truck.group.rotation.y = -0.25;
    scene.add(this.truck.group);
    this.happy = 0;
    this.fresh = 1; // From 0 to 1 while the next cans drop onto the press.

    // Around the press: the tub it eats from, the crate it fills, and what replaces walking.
    const { press } = PLACES;
    this.tub = [press.x - 1.02, 0.34, press.z + 0.5];
    this.crate = [press.x + 1.12, 0.34, press.z + 0.35];
    scene.add(pose(tubModel(0x27476b, 0.4, 0.62), this.tub), pose(tubModel(RED, 0.4, 0.55), this.crate));
    for (const p of [this.tub, this.crate]) fix(yard, BOX, timber(0x9c8b76), [p[0], 0.17, p[2]], [0.75, 0.34, 0.75]);
    const between = (a, b, width, material) => {
      const g = group(scene), d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      pose(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
      fix(g, BOX, material, [0, 0, 0], [width, 0.05, d.length()]);
      for (const x of [-1, 1]) fix(g, BOX, worn(0x4a5a63), [x * width / 2, 0.05, 0], [0.035, 0.16, d.length()]);
      g.lookAt(...b);
      return { group: g, a, b };
    };
    this.belt = between([-2.3, 1.1, -8], [this.tub[0], 1.12, this.tub[2] - 0.35], 0.5, rubber(0x2a2b2d));
    for (const k of [0.2, 0.7]) fix(this.belt.group, BOX, worn(0x4a5a63), [0, -0.55, (k - 0.5) * 5], [0.4, 1, 0.12]);
    // It passes behind where the player stands at the press.
    this.chute = between([this.crate[0] + 0.3, 0.86, this.crate[2] - 0.2], [2.9, 0.8, -4], 0.45, steel(0xb1b5b8, 0.4));

    // The shelf for finds, facing the middle.
    this.shelf = group(scene, -9.4, 0, 1.6);
    this.shelf.rotation.y = 1.35;
    for (const y of [0.55, 1.45]) fix(this.shelf, BOX, timber(0xb09a80), [0, y, 0], [4.2, 0.08, 0.62]);
    for (const x of [-2.05, 2.05]) fix(this.shelf, BOX, worn(DARK), [x, 1.05, 0], [0.1, 2.1, 0.6]);
    const board = sign(['NOT CANS'], 2, 0.42, '#2b3033', '#cfc9b6');
    board.position.set(0, 2.42, 0.1);
    this.shelf.add(board);
    this.onShelf = [];
  }

  // What lies about in the yard, and what one sees over the fence.
  around(yard, blot, fraction) {
    const can = (x, z, y, color, tipped) => {
      put(yard, drumShape, worn(color), [x, tipped ? 0.3 : y, z], [0.29, 0.88, 0.29], tipped ? [0, tipped, Math.PI / 2] : [0, fraction() * 6, 0]);
      if (!tipped) fix(yard, ROD, worn(color), [x, y + 0.86, z], [0.285, 0.02, 0.285]), blot(x, z, 1.1, 1.1);
    };
    // Oil drums, pallets, tyres and beams along the fence.
    can(10.6, 4.6, 0, 0x27476b); can(11.1, 3.9, 0, 0x7d2622); can(10.4, 3.7, 0, 0x4b5a4a); can(10.2, 5.8, 0, 0x7d2622, 0.5);
    can(-7.6, 9.2, 0, 0x4b5a4a); can(-8.3, 8.8, 0, 0x27476b);
    const pallet = (x, y, z, turn) => {
      const p = group(yard, x, y, z);
      p.rotation.y = turn;
      for (let i = 0; i < 6; i++) fix(p, BOX, timber(i % 2 ? 0xb3a18a : 0x9c8b76), [-0.5 + i * 0.2, 0.13, 0], [0.13, 0.022, 0.95]);
      for (const z2 of [-0.42, 0, 0.42]) fix(p, BOX, timber(0x9c8b76), [0, 0.07, z2], [1.13, 0.09, 0.09]);
    };
    for (let i = 0; i < 6; i++) pallet(7.6 + fraction() * 0.06, i * 0.145, 8.4, 0.6 + fraction() * 0.12);
    blot(7.6, 8.4, 2, 2);
    for (const [x, z, n] of [[-10.7, -2.4, 4], [-10.1, -1.5, 2], [4.4, 11.2, 3]]) {
      for (let i = 0; i < n; i++) put(yard, TYRE, rubber(), [x + fraction() * 0.07, 0.12 + i * 0.22, z + fraction() * 0.07], [0.36, 0.22, 0.36]);
      blot(x, z, 1.3, 1.3);
    }
    for (let i = 0; i < 5; i++) fix(yard, BOX, rusty(), [-4.6 + i * 0.17, 0.08 + (i > 2 ? 0.14 : 0), 11.2 - i * 0.1], [3.4, 0.13, 0.13], [0, 0.1 + i * 0.03, 0]);
    // Shipping containers behind the fence.
    for (const [x, y, z, color, turn] of [[-19, 0, 9, 0x7a3524, 1.1], [-18.6, 2.6, 9.3, 0x2c4c66, 1.16], [19.5, 0, 9, 0x35566b, -1.1], [8, 0, 21, 0x5d6b4f, 0.2], [-9, 0, 20.5, 0x8a5b22, -0.25]]) {
      const c = group(yard, x, y, z), m = worn(color);
      c.rotation.y = turn;
      fix(c, BOX, m, [0, 1.3, 0], [6, 2.5, 2.36]);
      for (let i = 0; i < 20; i++) for (const s of [-1, 1]) fix(c, BOX, m, [-2.85 + i * 0.3, 1.3, s * 1.19], [0.15, 2.3, 0.05]);
      for (const y2 of [0.08, 2.54]) for (const s of [-1, 1]) fix(c, BOX, m, [0, y2, s * 1.2], [6.06, 0.14, 0.1]);
      for (const x2 of [-3, 3]) for (const s of [-1, 1]) fix(c, BOX, m, [x2, 1.3, s * 1.18], [0.14, 2.6, 0.14]);
    }
    // Power lines.
    const poles = [[-46, 18], [-26, 27], [-4, 32], [19, 30], [41, 20]], wire = rubber(0x111214);
    poles.forEach(([x, z], i) => {
      fix(yard, ROD, timber(0x6b5d4e), [x, 5, z], [0.15, 10, 0.15]);
      fix(yard, BOX, timber(0x6b5d4e), [x, 9.2, z], [2.4, 0.14, 0.12]);
      const next = poles[i + 1];
      for (const o of [-1.1, 0, 1.1]) {
        put(yard, BALL, plain(0x7f8f88, { roughness: 0.2 }), [x + o, 9.36, z], [0.07, 0.1, 0.07]);
        if (next) hose(yard, wire, [[x + o, 9.42, z], [(x + next[0]) / 2 + o, 8.5, (z + next[1]) / 2], [next[0] + o, 9.42, next[1]]], 0.018);
      }
    });
    // Trees: a few pictures of one, facing the yard.
    const looks = [0, 1, 2].map(k => new THREE.MeshStandardMaterial({ map: treePicture(k), color: new THREE.Color(1.7, 1.7, 1.6), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.7 })), card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    // Light falls on the cards as if from above, or one side would be black.
    for (let i = 0; i < 4; i++) card.attributes.normal.setXYZ(i, 0, 0.85, 0.5);
    for (let i = 0; i < 64; i++) {
      const a = (-0.16 + i / 63 * 1.32) * Math.PI, far = 27 + fraction() * 34, high = 7 + fraction() * 6;
      yard.add(pose(new THREE.Mesh(card, looks[i % 3]), [Math.cos(a) * far, -0.1, Math.sin(a) * far], [high * (0.8 + i % 4 * 0.07), high, 1], [0, -a - Math.PI / 2, 0]));
    }
    // A belt of them far off, so that the ground does not end in a bare line.
    for (let i = 0; i < 90; i++) {
      const a = (-0.44 + i / 89 * 1.88) * Math.PI, far = 150 + fraction() * 90, high = 11 + fraction() * 9;
      yard.add(pose(new THREE.Mesh(card, looks[i % 3]), [Math.cos(a) * far, -0.5, Math.sin(a) * far], [high * 1.5, high, 1], [0, -a - Math.PI / 2, 0]));
    }
    // Puddles, and where the truck has driven in and out.
    for (const [x, z, w, d, turn] of [[6.2, 6.3, 2.6, 1.7, 0.4], [-6.3, 5.6, 3.4, 2.1, 1.1], [7.9, -7.3, 2.8, 2, 0.2], [-1.9, 10.2, 1.8, 1.3, 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), puddle());
      m.receiveShadow = true;
      yard.add(pose(m, [x, 0.016, z], [1], [-Math.PI / 2, 0, turn]));
    }
    const way = new THREE.CatmullRomCurve3([[0, 0, 24], [0, 0, 14], [0.6, 0, 9], [3, 0, 4.6], [7.6, 0, 1.2], [10.6, 0, -4]].map(p => new THREE.Vector3(...p))), long = way.getLength(), track = new THREE.PlaneGeometry(1, 1, 1, 70), t = track.attributes;
    for (let i = 0; i <= 70; i++) {
      const p = way.getPointAt(i / 70), d = way.getTangentAt(i / 70);
      for (const s of [0, 1]) {
        t.position.setXYZ(i * 2 + s, p.x + d.z * (0.5 - s) * -1.9, 0.01, p.z - d.x * (0.5 - s) * -1.9);
        t.normal.setXYZ(i * 2 + s, 0, 1, 0);
        t.uv.setXY(i * 2 + s, s, i / 70 * long / 1.9);
      }
    }
    const driven = new THREE.Mesh(track, ruts());
    driven.receiveShadow = true;
    ruts().side = THREE.DoubleSide;
    yard.add(driven);
    // Hills in the haze.
    for (let i = 0; i < 9; i++) {
      const a = (-0.25 + i / 8 * 1.5) * Math.PI;
      const m = new THREE.Mesh(BALL, plain(0x55604f, { roughness: 1 }));
      yard.add(pose(m, [Math.cos(a) * 330, -8, Math.sin(a) * 330], [120, 24 + i * 7 % 5 * 7, 60], [0, Math.PI / 2 - a, 0]));
    }
    bake(yard);
  }

  // ---- what changes with the sim ----
  reset(sim) {
    this.set = {};
    for (const [, list] of this.helpers) for (const h of list) this.scene.remove(h.model.group);
    this.helpers.clear();
    for (const m of this.onShelf) this.shelf.remove(m);
    this.onShelf = [];
    this.fly.forEach(f => { f.t = 1; });
    this.bit.forEach(b => { b.life = 0; });
    this.show = 0;
    this.left = null;
    this.fit(sim);
  }
  fit(sim) {
    const { set } = this;
    if (set.press !== sim.ups.press) {
      set.press = sim.ups.press;
      if (this.press) this.scene.remove(this.press.group);
      this.press = pressModel(sim.ups.press);
      this.press.group.position.set(PLACES.press.x, 0, PLACES.press.z);
      this.scene.add(this.press.group);
    }
    if (set.carry !== sim.ups.carry) {
      set.carry = sim.ups.carry;
      if (this.carry) this.scene.remove(this.carry.group);
      this.carry = carryModel(sim.ups.carry);
      this.scene.add(this.carry.group);
    }
    this.press.motor.visible = sim.ups.motor > 0;
    this.belt.group.visible = sim.ups.belt > 0;
    this.chute.group.visible = sim.ups.chute > 0;
    for (const id in HELPERS) {
      const n = sim.helpers[id], spot = HELPER_SPOTS[id], want = Math.min(spot.more.length + 1, n >= 25 ? 3 : n >= 10 ? 2 : n ? 1 : 0);
      const list = this.helpers.get(id) ?? this.helpers.set(id, []).get(id);
      while (list.length < want) {
        const model = HELPER_MODELS[id](), at = list.length ? spot.more[list.length - 1] : spot.at;
        model.group.position.set(...at);
        // They look at the yard.
        model.group.rotation.y = id === 'moon' ? 0 : Math.atan2(-at[0], 3 - at[2]);
        // Only what is near the yard is inside the sun's shadow.
        if (at[2] < -12) model.group.traverse(m => { m.castShadow = false; });
        this.scene.add(model.group);
        list.push({ model, at, off: list.length * 0.37, hop: 0, landed: 0 });
      }
    }
    for (let i = this.onShelf.length; i < sim.finds; i++) {
      const m = findModel(FINDS[i].id);
      pose(m, [-1.6 + i % 5 * 0.8, i < 5 ? 1.49 : 0.59, 0], [1.35]);
      this.shelf.add(m);
      this.onShelf.push(m);
    }
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    // Upright screens see less to the sides, so they get a wider view.
    this.camera.fov = Math.max(58, Math.min(80, 2 * Math.atan(Math.tan(0.52) / (w / h)) * 180 / Math.PI));
    this.camera.updateProjectionMatrix();
  }

  // ---- effects ----
  burst(at, n, colors, { speed = 2.5, up = 2.5, size = 0.05, life = 0.8, spread = 0.1 } = {}) {
    for (let i = 0; i < n; i++) {
      const b = this.bit[this.nextBit], a = Math.random() * Math.PI * 2, s = Math.random() * speed;
      Object.assign(b, { life: life * (0.6 + Math.random() * 0.6), x: at[0] + (Math.random() - 0.5) * spread, y: at[1], z: at[2] + (Math.random() - 0.5) * spread, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.5 + Math.random() * 0.8), size: size * (0.6 + Math.random() * 0.8) });
      b.whole = b.life;
      this.bits.setColorAt(this.nextBit, this.c.set(colors[i % colors.length]));
      this.nextBit = (this.nextBit + 1) % BITS;
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  toss(from, to, n, flat = 0, size = 0.24) {
    for (let i = 0; i < n; i++) {
      const f = this.fly[this.nextFly];
      Object.assign(f, { t: 0, wait: i * 0.03, flat, size, k: Math.floor(Math.random() * 8), from: from.map((v, k) => v + (k === 1 ? 0 : (Math.random() - 0.5) * 0.6)), to: to.map(v => v + (Math.random() - 0.5) * 0.2) });
      this.nextFly = (this.nextFly + 1) % FLYING;
    }
  }
  // Where the middle of what the player carries is.
  get lap() { return [this.carry.group.position.x, this.carry.group.position.y + this.carry.at[1], this.carry.group.position.z]; }
  happen(e, sim) {
    const { press, truck } = PLACES;
    if (e.type === 'grab') this.toss([sim.me.x * 0.6, 1.3, -7.4], this.lap, 5 + Math.min(5, sim.ups.carry));
    if (e.type === 'tip') this.toss(this.lap, [this.tub[0], 0.9, this.tub[2]], Math.min(14, e.n));
    if (e.type === 'take') this.toss([this.crate[0], 0.9, this.crate[2]], this.lap, Math.min(10, e.n), 1);
    if (e.type === 'slide') this.toss([this.crate[0], 1, this.crate[2]], [3.2, 1, -4], Math.min(4, e.n), 1);
    if (e.type === 'sell') {
      this.toss(this.lap, [truck.x - 0.6, 1.1, truck.z], Math.min(14, e.n), 1);
      this.burst([truck.x - 0.6, 1.6, truck.z + 0.4], 16, [0xe0ab3a, 0xb98524], { up: 4, size: 0.08, life: 1 });
      this.happy = 1;
    }
    if (e.type === 'crush') {
      this.fresh = 0;
      const wild = sim.fizzing > 0;
      this.burst([press.x, ANVIL + 0.1, press.z], wild ? 26 : 9, wild ? [0xf1efe8, 0xd8d2c0, ...LABELS] : [0xf1efe8, 0xb8bcc0, 0x8b8f93], { speed: wild ? 4 : 2.2, up: wild ? 4.5 : 2, size: 0.04, spread: this.press.wide * 1.6 });
      this.toss([press.x, ANVIL + 0.1, press.z], [this.crate[0], 0.7, this.crate[2]], Math.min(6, e.n), 1, 0.2);
      if (!e.auto) this.shake = Math.min(1, 0.3 + sim.ups.press * 0.06);
    }
    if (e.type === 'fizz') this.burst([press.x, 1.9, press.z], 60, [0xf4f1e8, 0xe2d9c2, 0xd8c79a], { speed: 3, up: 7, size: 0.06, life: 1.4 });
    if (e.type === 'gold') this.burst([e.x, 0.8, e.z], 50, [0xe0ab3a, 0xb98524, 0xffffff], { speed: 3, up: 5, size: 0.09, life: 1.3 });
    if (['milestone', 'find', 'won', 'again'].includes(e.type)) this.confetti(sim);
    if (e.type === 'won') this.show = 6;
  }
  confetti(sim) {
    const { x, z, yaw } = sim.me;
    this.burst([x - Math.sin(yaw) * 3, 2.6, z - Math.cos(yaw) * 3], 110, LABELS, { speed: 2.6, up: 4, size: 0.08, life: 2.2, spread: 3 });
  }

  // ---- what a finger points at ----
  // Returns 'gold', 'shelf', the id of a place or a helper, or null. x and y are from -1 to 1.
  hit(x, y, sim) {
    const from = this.camera.position, d = this.v.set(x, y, 0.5).unproject(this.camera).sub(from).normalize();
    const reach = (px, py, pz, r) => {
      const ax = px - from.x, ay = py - from.y, az = pz - from.z, along = ax * d.x + ay * d.y + az * d.z;
      return along > 0 && ax * ax + ay * ay + az * az - along * along < r * r ? along : Infinity;
    };
    if (sim.gold && reach(sim.gold.x, 0.5, sim.gold.z, 1.1) < Infinity) return 'gold';
    const { pile, press, truck } = PLACES;
    const list = [
      ['pile', reach(pile.x, 0.7, pile.z, 2.6)], ['press', reach(press.x, 1.2, press.z, 1.25)],
      ['truck', Math.min(reach(truck.x - 0.7, 1.3, truck.z, 1.4), reach(truck.x + 1, 1.7, truck.z - 0.2, 1.3))], ['shelf', reach(-9.4, 1.2, 1.6, 1.9)],
    ];
    const tall = { raccoon: 0.8, hammer: 1, elephant: 1.6, roller: 1.6, dinosaur: 3, robot: 6, moon: 9 };
    for (const [id, all] of this.helpers) for (const h of all) list.push([id, reach(h.at[0], h.at[1] + tall[id], h.at[2], tall[id] * 1.05)]);
    const [id, far] = list.sort((a, b) => a[1] - b[1])[0];
    return far < Infinity ? id : null;
  }

  // How far to turn to see something, or 0 if it is in view already.
  turnTo(x, z, sim) {
    const { me } = sim, d = Math.atan2(me.x - x, me.z - z) - me.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d));
    const half = Math.atan(Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect);
    return Math.abs(turn) < half * 0.92 ? 0 : turn;
  }

  // ---- every frame ----
  draw(sim, dt) {
    this.time += dt;
    this.fit(sim);
    const { time, camera, live } = this, { me } = sim;
    this.eye(sim, dt);
    live.begin();
    this.placeCarry(sim, dt);
    this.drawPress(sim, dt);
    // The truck fills up over the game.
    this.load ??= group(this.truck.group, -0.6, 0.86, 0.05);
    this.truck.group.updateMatrixWorld();
    const bed = this.load.getWorldPosition(this.v), loaded = Math.min(70, Math.floor(Math.log10(sim.crushed + 1) * 9));
    const [bx, by, bz] = bed.toArray();
    for (const side of [-0.6, 0.6]) this.heapOf(bx + side * 0.97, by, bz + side * 0.25, Math.ceil(loaded / 2), 0.5, 0.26, 1);
    this.drawCarry(sim);
    this.drawHelpers(sim, dt);
    // Belts.
    if (this.belt.group.visible) for (let i = 0; i < 12; i++) {
      const k = sim.last || sim.hopper >= sim.room * 3 ? i / 12 : (i / 12 + time * 0.14) % 1, { a, b } = this.belt;
      live.add(a[0] + (b[0] - a[0]) * k, a[1] + 0.2, a[2] + (b[2] - a[2]) * k, 0.3, i, 0, 0, i);
    }
    for (const f of this.fly) {
      if (f.t >= 1) continue;
      if ((f.wait -= dt) > 0) continue;
      f.t = Math.min(1, f.t + dt * 2.6);
      const p = i => f.from[i] + (f.to[i] - f.from[i]) * f.t;
      live.add(p(0), p(1) + Math.sin(f.t * Math.PI) * 0.7, p(2), f.size, f.k, f.flat, f.t * 7, f.k, f.t * 5);
    }
    live.end();
    this.drawBits(dt);

    // The mountain has as much left in it as there are cans to go.
    const done = sim.won ? (sim.crushed % BILLION) / BILLION : sim.crushed / BILLION;
    const size = this.show > 0 || sim.last ? 0.0001 : Math.max(0.0001, Math.cbrt(1 - done));
    this.left ??= size;
    this.left += (size - this.left) * Math.min(1, dt * 2);
    this.mountain.scale.setScalar(this.left);
    this.mountain.visible = this.left > 0.01;
    this.machine.stuck.scale.setScalar(1.6 + Math.sin(time * 5) * 0.12);
    this.heap.visible = !(sim.last || this.show > 0);

    const { bird } = this.truck;
    this.happy = Math.max(0, this.happy - dt);
    bird.group.position.y = PERCH + Math.abs(Math.sin(this.happy * 9)) * 0.14 * this.happy;
    bird.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.abs(Math.sin(this.happy * 22)) * 1.4 * this.happy; });
    bird.head.rotation.y = Math.atan2(me.x - 4.2, me.z + 4.6) * 0.8 + 0.2 + Math.sin(time * 0.9) * 0.15;

    this.gold.visible = !!sim.gold;
    if (sim.gold) pose(this.gold, [sim.gold.x, 0.47, sim.gold.z], [1.5], [Math.PI / 2, 0, -sim.gold.x / 0.45]);
    if (sim.gold && Math.random() < dt * 14) this.burst([sim.gold.x, 0.9, sim.gold.z], 1, [0xe0ab3a], { up: 1.5, size: 0.06 });

    const next = sim.next(), to = PLACES[next.id];
    this.arrow.visible = !sim.near(next.id) && this.show <= 0;
    this.arrow.position.set(to.x, { pile: 2.9, press: 2.95, truck: 4 }[next.id] + Math.sin(time * 4) * 0.14, to.z);
    this.arrow.rotation.y = time * 2;
    this.press.wheel.rotation.y = time * (sim.stroke?.auto ? 14 : 2);
    this.renderer.render(this.scene, camera);
  }
  eye(sim, dt) {
    const { camera, time } = this, { me } = sim;
    this.shake = Math.max(0, this.shake - dt * 4);
    this.steps = (this.steps ?? 0) + me.moving * dt * 9;
    const bob = this.calm ? 0 : Math.sin(this.steps) * 0.03 * Math.min(1, me.moving), jolt = this.calm ? 0 : this.shake * 0.025;
    camera.position.set(me.x, EYE + bob - jolt * 0.8, me.z);
    camera.rotation.set(me.pitch + Math.sin(time * 71) * jolt * 0.35, me.yaw, Math.sin(time * 57) * jolt * 0.2);
    if (this.show > 0) {
      this.show -= dt;
      // Up at the machine, which was under there all along.
      sim.goal = null;
      const k = 1 - Math.exp(-dt * 2.5);
      me.yaw += (Math.atan2(Math.sin(-me.yaw), Math.cos(-me.yaw))) * k;
      me.pitch += (0.2 - me.pitch) * k;
    }
    camera.updateMatrixWorld();
  }
  // From the eye into the yard.
  before(x, y, z) { return this.v.set(x, y, z).applyMatrix4(this.camera.matrixWorld); }
  drawPress(sim, dt) {
    const { press, live } = this, { x, z } = PLACES.press, s = sim.stroke, t = s?.t ?? 0;
    // Down in the first half, quickest at the end, and up in the second.
    const fall = s ? (t < 0.5 ? (t * 2) ** 2.2 : 1 - ((t - 0.5) * 2) ** 0.7) : 0;
    const [nx, nz, ny, size] = GRIDS[sim.last || this.show > 0 ? 0 : Math.min(GRIDS.length - 1, sim.ups.press)];
    const top = 1.6, bottom = ANVIL + size * 0.17 * ny;
    press.ram.position.y = top + (bottom - top) * fall;
    press.lever.rotation.x = -0.25 + fall * 1.25;
    // The cans on it: whole, being squashed, or flat until the next pull.
    const full = s?.done ? s.n : Math.min(sim.hopper, sim.plate);
    const most = nx * nz * ny, n = Math.min(most, sim.plate >= 100 ? Math.ceil(full / sim.plate * most) : full);
    const room = press.ram.position.y - ANVIL, high = Math.min(1, room / (size * ny)), flat = s?.done ? 1 : Math.max(0, Math.min(1, (1 - high) / 0.85));
    const stepX = Math.min(size * 0.72, press.wide * 1.7 / nx), stepZ = Math.min(size * 0.72, 0.72 / nz);
    this.fresh = Math.min(1, this.fresh + (s?.done && t < 0.72 ? 0 : dt * 5));
    const drop = s?.done ? 0 : (1 - this.fresh) ** 2;
    if (!(s?.done && t > 0.72)) for (let i = 0; i < n; i++) {
      const cx = i % nx, cz = Math.floor(i / nx) % nz, cy = Math.floor(i / nx / nz), row = nx * nz === 1 ? 0 : 1;
      const rowX = row * (cx - (Math.min(nx, n) - 1) / 2) * stepX, rowZ = row * (cz - (Math.min(nz, Math.ceil(n / nx)) - 1) / 2) * stepZ;
      live.add(x + rowX, ANVIL + (cy + 0.5) * size * (1 - flat * 0.85) + drop * 0.3, z + rowZ, size * (1 - drop * 0.6), i * 3 + cy, flat, 0, i);
    }
    const some = (count, room, most) => (count ? Math.max(1, Math.min(most, Math.ceil(Math.min(1, count / room) * most))) : 0);
    this.heapOf(this.tub[0], this.tub[1] + 0.42, this.tub[2], Math.min(sim.hopper, some(sim.hopper, sim.room, 44)), 0.3, 0.24, 0);
    this.heapOf(this.crate[0], this.crate[1] + 0.34, this.crate[2], Math.min(sim.crate, some(sim.crate, sim.room * 2, 70)), 0.3, 0.24, 1);

    // The right hand takes the lever. The other stays on the bench.
    const here = sim.near('press') && (sim.task === 'press' || (s && !s.auto));
    this.reach += ((here ? 1 : 0) - this.reach) * Math.min(1, dt * 14);
    this.press.group.updateMatrixWorld();
    const grip = press.lever.localToWorld(new THREE.Vector3(0, 0.02, 0.95));
    this.hands.forEach((h, i) => {
      const side = i ? 1 : -1, held = this.carry.held && sim.raw + sim.flats > 0;
      const narrow = this.camera.aspect < 0.8, wide = narrow ? 0.22 : 0.34;
      const p = this.before(side * (held && !sim.ups.carry ? 0.17 : wide), (held ? -0.31 : -0.4) + Math.sin(this.steps + i * 3) * 0.012 - (narrow ? 0.14 : 0), narrow ? -0.85 : -0.72);
      // Both hands on the handle of whatever has wheels.
      if (this.carry.hold) {
        const [y, z, x] = this.carry.hold;
        p.lerp(this.carry.group.localToWorld(new THREE.Vector3(x * side, y + 0.035, z + 0.03)), (1 - this.aside) * (1 - this.reach));
      }
      if (i) p.lerp(grip, this.reach);
      h.scale.setScalar(narrow ? 0.8 : 1);
      h.position.copy(p);
      h.quaternion.copy(this.camera.quaternion);
    });
  }
  // A heap of `n` cans in something round.
  heapOf(x, y, z, n, r, size, flat, yaw = 0) {
    const each = flat ? 9 : 8, rise = flat ? size * 0.16 : size * 0.43;
    for (let i = 0; i < n; i++) {
      const layer = Math.floor(i / each), a = i * 2.39996 + layer, d = r * Math.sqrt((i % each + 0.5) / each) * Math.max(0.3, 1.08 - layer * (flat ? 0.06 : 0.15));
      this.live.add(x + Math.cos(a + yaw) * d, y + layer * rise, z + Math.sin(a + yaw) * d, size, i * 5 + 1, flat, flat ? 0.15 * Math.sin(i) : 1.1 + i, i, flat ? 0.15 * Math.cos(i * 2) : i * 2);
    }
  }
  placeCarry(sim, dt) {
    const { carry } = this, { me } = sim, g = carry.group;
    const busy = Object.keys(PLACES).some(id => sim.near(id));
    this.aside += ((busy ? 1 : 0) - this.aside) * Math.min(1, dt * 6);
    if (carry.held) {
      const narrow = this.camera.aspect < 0.8;
      g.position.copy(this.before(0, (sim.ups.carry ? -0.3 : -0.24) - (narrow ? 0.14 : 0), (sim.ups.carry ? -0.88 : -0.76) - (narrow ? 0.13 : 0)));
      g.scale.setScalar(carry.hole ? 0.72 : 1);
      g.rotation.set(0, me.yaw, 0);
      // Out of the way of the lever.
      if (sim.ups.carry) g.position.y -= Math.max(this.reach, sim.near('press') ? this.aside : 0) * 0.5;
    } else {
      const s = Math.sin(me.yaw), c = Math.cos(me.yaw), narrow = this.camera.aspect < 0.8;
      const right = this.aside * (narrow ? 1.1 : 1.25), reach = 1.12 + carry.hold[1], ahead = reach + (1.5 - reach) * this.aside;
      g.position.set(me.x + right * c - ahead * s, 0, me.z - right * s - ahead * c);
      g.rotation.set(0, me.yaw, Math.sin(this.steps) * 0.015);
    }
    g.updateMatrixWorld();
  }
  drawCarry(sim) {
    const { carry } = this, { me } = sim, g = carry.group;
    if (carry.hole) return void carry.rings?.forEach(m => { m.rotation.y = -this.time * 1.6; });
    const flat = sim.flats > 0 ? 1 : 0, n = flat ? sim.flats : sim.raw, room = flat ? sim.room * FLAT : sim.room;
    const count = Math.min(n, Math.ceil(n / room * (carry.held ? (sim.ups.carry ? 12 : 8) : 40))), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    for (const side of carry.twin ? [1, -1] : [1]) {
      const x = carry.at[0] * side;
      this.heapOf(g.position.x + x * c, g.position.y + carry.at[1], g.position.z - x * s, count, carry.r, carry.held ? 0.17 : 0.24, flat, -me.yaw);
    }
  }
  drawHelpers(sim, dt) {
    for (const [id, list] of this.helpers) {
      const spot = HELPER_SPOTS[id];
      for (const h of list) {
        h.hop = Math.max(0, h.hop - dt);
        const t = this.time + h.off * 3, turns = t / spot.beat, quiet = sim.last || this.show > 0, beat = quiet ? (id === 'moon' ? 0.5 : 0) : turns % 1;
        h.model.move(quiet ? 0 : t, beat);
        h.model.group.position.y = h.at[1] + Math.abs(Math.sin(h.hop * 8)) * h.hop * 0.8;
        const landed = Math.floor(turns);
        if (landed !== h.landed && !quiet) {
          h.landed = landed;
          this.landed?.(id);
          if (id !== 'moon' && id !== 'roller') this.burst([h.at[0], 0.2, h.at[2] + (spot.front ?? 0)], 4, [0xa39a8c, 0x8b8f93], { speed: spot.wide * 2, up: 2 + spot.wide, size: 0.04 * (1 + spot.wide) });
        }
        if (!spot.wide) continue;
        const a = h.model.group.rotation.y, front = spot.front ?? 0, n = id === 'raccoon' ? 1 : 6;
        for (let i = 0; i < n; i++) {
          const x = n === 1 ? 0 : (i % 3 - 1) * spot.wide * 0.42, z = front + (n === 1 ? 0 : (i > 2 ? 0.35 : -0.35) * Math.min(1, spot.wide * 0.5)), flat = beat < 0.35 ? 1 : 0, size = n === 1 ? 0.34 : 0.3 + spot.wide * 0.06;
          this.live.add(h.at[0] + x * Math.cos(a) + z * Math.sin(a), size * (flat ? 0.08 : 0.5), h.at[2] - x * Math.sin(a) + z * Math.cos(a), size, i + landed, flat);
        }
      }
    }
  }
  drawBits(dt) {
    const { o } = this;
    this.bit.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= 7 * dt;
        b.x += b.vx * dt;
        b.y = Math.max(0.03, b.y + b.vy * dt);
        b.z += b.vz * dt;
        o.position.set(b.x, b.y, b.z);
        o.rotation.set(b.life * 9, b.life * 7, i);
        {
        const s = Math.max(0.0001, b.size * Math.min(1, b.life / b.whole * 2));
        o.scale.set(s, s * 0.16, s * 0.7);
      }
      } else o.scale.setScalar(0);
      o.updateMatrix();
      this.bits.setMatrixAt(i, o.matrix);
    });
    this.bits.instanceMatrix.needsUpdate = true;
  }
  // Gives up some sharpness, and then shadows, if the machine cannot keep up.
  pace(dt) {
    this.slow = Math.max(0, this.slow + (dt > 1 / 38 ? dt : -dt * 0.5));
    if (this.slow < 2.5) return;
    this.slow = 0;
    if (this.sharp > 1) {
      this.sharp = Math.max(1, this.sharp - 0.35);
      this.resize();
    } else this.sun.castShadow = false;
  }
}

// Small pictures of models for buttons, drawn once each by a renderer that is then thrown away.
function pictures(makers, size = 144) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 500), sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  scene.environment = sky();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const box = new THREE.Box3(), mid = new THREE.Vector3(), all = new THREE.Vector3(), out = {};
  for (const [id, make] of Object.entries(makers)) {
    const g = make();
    scene.add(g);
    g.updateMatrixWorld(true);
    box.setFromObject(g);
    // The Moon's rope would make the Moon tiny.
    if (id === 'moon') box.max.y = 18.5;
    box.getCenter(mid);
    box.getSize(all);
    const far = Math.max(all.length() * 2.05, all.y * 2.6);
    camera.position.set(mid.x + far * 0.42, mid.y + far * 0.3, mid.z + far * 0.86);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL();
    scene.remove(g);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
