// Draws a Sim. Never changes it.

const WADS = 240, BALES = 60;
const COATS = { blower: 0xffffff, vacuum: 0xe7c98a, jet: 0xffa14a, tornado: 0xbfd8e6, beam: 0x7dff5a };
const BEAMS = [null, null, null, 'blower', 'vacuum', 'jet', 'tornado', 'beam'];

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 20, 400);
    this.camera = new THREE.PerspectiveCamera(66, 1, 0.05, 2000);
    this.camera.rotation.order = 'YXZ';
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.soft = new THREE.AmbientLight(0xfff1dc, 0.8);
    this.scene.add(this.camera, this.sun, this.sun.target, this.soft);
    this.time = 0;
    this.slow = 0;
    this.sharp = Math.min(devicePixelRatio, 2);
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.skies = new Map();
    this.v = new THREE.Vector3();
    this.o = new THREE.Object3D();
    this.place = group();
    this.scene.add(this.place);
    // What the player holds. It hangs on the camera.
    this.held = group();
    this.camera.add(this.held);
    this.toolNow = -1;
    this.swing = this.dip = this.kick = this.still = 0;
    // Wads of hay in the air.
    const { fraction } = dice(9), straws = Array.from({ length: 9 }, (_, i) => part(BOX, [0xe2b04a, 0xf3d27c, 0xc98f32][i % 3], [(fraction() - 0.5) * 0.3, (fraction() - 0.5) * 0.3, (fraction() - 0.5) * 0.3], [0.03, 0.03, 0.75], [fraction() * 6, fraction() * 6, 0]));
    this.wads = new THREE.InstancedMesh(mergeGeometries(straws), new THREE.MeshLambertMaterial({ vertexColors: true }), WADS);
    this.wads.frustumCulled = false;
    this.wad = Array.from({ length: WADS }, () => ({ t: 1, life: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), high: 1, size: 1 }));
    this.nextWad = 0;
    this.scene.add(this.wads);
    // The stream of air, or whatever it is, from a tool to the hay.
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.12, 1, 24, 6, true), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaMap: canvasTexture(128, 128, c => {
      for (let x = 0; x < 128; x++) { const v = Math.round(60 + STREAKS[x * 2 * GRAIN + 40] * 195); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, 0, 1, 128); }
    }, { data: true, repeat: 1 }), opacity: 0.3 }));
    this.scene.add(this.stream);
    this.twister = group();
    for (let i = 0; i < 9; i++) put(this.twister, RING, material('twist', () => new THREE.MeshBasicMaterial({ color: 0xdfeef5, transparent: true, opacity: 0.45, depthWrite: false })), [Math.sin(i * 1.3) * 0.08, i * 0.24, Math.cos(i * 1.3) * 0.08], [0.14 + i * 0.1, 0.14 + i * 0.1, 0.5], [PI / 2, 0, 0]);
    this.scene.add(this.twister);
    // A star over whatever glitters.
    const star = canvasTexture(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [at, a] of [[0, 1], [0.12, 0.85], [0.3, 0.25], [1, 0]]) g.addColorStop(at, `rgba(255,246,214,${a})`);
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#fff';
      for (const [w, h] of [[64, 3.5], [3.5, 64]]) { c.beginPath(); c.moveTo(64 - w, 64); c.lineTo(64, 64 - h); c.lineTo(64 + w, 64); c.lineTo(64, 64 + h); c.fill(); }
    });
    this.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    this.scene.add(this.star);
    this.loot = [];
  }
  resize() {
    const box = this.renderer.domElement.parentElement, w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 78 : 66;
    this.camera.updateProjectionMatrix();
  }

  // ---- a new heap ----
  reset(sim) {
    const { place, n, hay } = sim, { R } = place, mood = MOODS[place.place];
    this.place.traverse(m => { if (m.isMesh && m.userData.own) { m.geometry.dispose(); m.material.dispose(); } });
    this.heights?.dispose();
    this.place.clear();
    this.n = n;
    this.size = 1 + R * 0.045;
    if (!this.skies.has(place.place)) this.skies.set(place.place, skyPicture(mood));
    this.scene.background = this.scene.environment = this.skies.get(place.place);
    this.scene.environmentIntensity = place.place === 'barn' ? 0.55 : 0.75;
    this.scene.fog.color.setRGB(...mood.haze.map(v => v / 255), THREE.SRGBColorSpace);
    this.scene.fog.near = mood.far * 0.15;
    this.scene.fog.far = mood.far * 1.5;
    this.sun.color.set(mood.light);
    this.sun.intensity = mood.bright;
    this.soft.intensity = mood.shade;
    const half = Math.min(R * 1.7 + 6, 60), len = Math.hypot(...mood.sun);
    this.sun.position.set(...mood.sun).multiplyScalar(half * 2.4 / len);
    Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.5, far: half * 5 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.03 + half * 0.0012;
    this.scenery(sim);

    // The hay: one sheet, its corners moved up and down.
    const flat = new Float32Array(GRID * GRID * 3), uv = new Float32Array(GRID * GRID * 2), index = [];
    for (let j = 0, i = 0; j < GRID; j++) for (let k = 0; k < GRID; k++, i++) {
      const x = k * hay.cell - hay.half, z = j * hay.cell - hay.half;
      flat.set([x, 0, z], i * 3);
      uv.set([x / 1.7, z / 1.7], i * 2);
      if (j < GRID - 1 && k < GRID - 1) index.push(i, i + GRID, i + 1, i + 1, i + GRID, i + GRID + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(flat, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(flat.length), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    this.sheet = new THREE.Mesh(g, hayPaint());
    this.sheet.castShadow = this.sheet.receiveShadow = true;
    this.sheet.frustumCulled = false;
    this.sheet.userData.own = true;
    this.place.add(this.sheet);
    this.heights = new THREE.DataTexture(hay.h, GRID, GRID, THREE.RedFormat, THREE.FloatType);
    this.straws = [this.fuzz(hay, 9, 0.3, 7500, R)];
    if (R > 5) this.straws.push(this.fuzz(hay, 42, 1, 5000, R));
    hay.changed = true;
    this.lay(hay);

    // What is buried. It is really there, so its top can show before it is free.
    this.things = sim.items.map((item, i) => {
      const big = this.size * 0.9, m = item.type === 'needle' ? needleModel(n) : item.type === 'find' ? findModel(item.id) : item.type === 'egg' ? bake(egg()) : ANIMALS[item.id]();
      if (item.type === 'needle' && n < 7) { m.scale.setScalar(0.45 * big); m.rotation.set(0.5, i, 0.3); }
      else if (item.type !== 'needle') m.scale.setScalar(big * (item.type === 'helper' ? 0.9 : 0.8));
      const y = item.type === 'needle' && n === 7 ? 0 : Math.min(item.y - 0.3 * big, item.top - 0.65 * big);
      m.position.set(item.x, y, item.z);
      m.rotation.y = item.type === 'needle' ? 0.6 : i * 2;
      m.visible = !item.taken && item.type !== 'helper';
      this.place.add(m);
      return m;
    });
    this.loot = [];
    this.golden = null;
    this.crew = new Map();
    this.hamlet = null;
    this.found = sim.over ? 9 : 0;
    this.stars = 0;
    for (const w of this.wad) w.t = w.life;
    this.still = 0;
  }
  fuzz(hay, tile, long, count, R) {
    const { fraction } = dice(33), g = new THREE.InstancedBufferGeometry(), lies = new Float32Array(count * 4);
    for (let i = 0; i < lies.length; i++) lies[i] = fraction();
    // One straw: two long thin triangles. x is across, z along.
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.028, 0, 0, 0.028, 0, 0, 0.02, 0, 1, -0.02, 0, 1]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setAttribute('aLies', new THREE.InstancedBufferAttribute(lies, 4));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = count;
    const m = new THREE.Mesh(g, strawPaint(this.heights, { half: hay.half, cell: hay.cell, tile, long, reach: R * 1.15 }));
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.userData.own = true;
    this.place.add(m);
    return m;
  }
  lay(hay) {
    if (!hay.changed) return;
    hay.changed = false;
    const { h, cell } = hay, { position, normal } = this.sheet.geometry.attributes, p = position.array, q = normal.array;
    for (let j = 0, i = 0; j < GRID; j++) for (let k = 0; k < GRID; k++, i++) {
      p[i * 3 + 1] = h[i];
      const x = h[k ? i - 1 : i] - h[k < GRID - 1 ? i + 1 : i], z = h[j ? i - GRID : i] - h[j < GRID - 1 ? i + GRID : i], l = Math.hypot(x, cell * 2, z);
      q[i * 3] = x / l;
      q[i * 3 + 1] = cell * 2 / l;
      q[i * 3 + 2] = z / l;
    }
    position.needsUpdate = normal.needsUpdate = this.heights.needsUpdate = true;
  }

  // ---- the farm around it ----
  scenery(sim) {
    const { place, edge, n } = sim, { R } = place, still = group(), barn = place.place === 'barn', { fraction } = dice(100 + n), s = this.size;
    const floor = put(this.place, new THREE.PlaneGeometry(2600, 2600), grass(300), [0, -0.03, 0], [1], [-PI / 2, 0, 0]);
    floor.castShadow = false;
    const yard = put(this.place, new THREE.CircleGeometry(barn ? 24 : edge + 3, 60), earth(barn ? 8 : Math.round(edge / 3)), [0, -0.01, 0], [1], [-PI / 2, 0, 0]);
    yard.castShadow = false;
    this.mill = null;
    if (barn) {
      const house = barnHouse(22, 5.5, 22, { open: 0.42 });
      // The door is on the side of the sun.
      house.rotation.y = -PI / 2 - 0.0;
      still.add(house);
      const boards = put(still, new THREE.PlaneGeometry(21.6, 21.6), planks(0xb79468, 5, 5), [0, 0, 0], [1], [-PI / 2, 0, 0]);
      boards.castShadow = false;
      for (const x of [-6, 6]) for (const z of [-9.2, 9.2]) put(still, BOX, timber(0x8a6844), [x, 3.5, z], [0.4, 7, 0.4]);
      for (const x of [-6, 0, 6]) { put(still, BOX, timber(0x8a6844), [x, 5.6, 0], [0.35, 0.35, 21]); rod(still, timber(0x8a6844), [x, 5.6, -5], [x, 8.4, 0], 0.13); rod(still, timber(0x8a6844), [x, 5.6, 5], [x, 8.4, 0], 0.13); }
      // A ladder, a wheel and a horseshoe, as in every barn.
      for (const x of [3.2, 4]) rod(still, timber(0xb8935e), [x, 0, -9.4], [x, 5.4, -10.7], 0.05);
      for (let i = 1; i < 9; i++) rod(still, timber(0xb8935e), [3.2, i * 0.58, -9.4 - i * 0.14], [4, i * 0.58, -9.4 - i * 0.14], 0.035);
      put(still, RING, timber(0x8a5c34), [-3.5, 1.1, -10.6], [1.05, 1.05, 0.8]);
      for (let i = 0; i < 4; i++) put(still, BOX, timber(0x8a5c34), [-3.5, 1.1, -10.6], [0.09, 2, 0.09], [0, 0, i * PI / 4]);
      put(still, new THREE.TorusGeometry(0.28, 0.06, 8, 20, PI * 1.4), metal(0x6b6f75), [0, 3.2, -10.8], [1], [0, 0, PI * 1.3]);
      // Dusty sunlight through the door.
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(15, 8.5), material('shaft', () => new THREE.MeshBasicMaterial({ color: 0xffdf9c, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
      for (let i = 0; i < 4; i++) { const m = shaft.clone(); m.position.set(-5.5, 1.8, -2.6 + i * 1.7); m.rotation.set(0, 0.42, -0.5); this.place.add(m); }
      for (const [x, z] of [[-9.6, -6.5], [-9.6, 6.8], [9.6, 7.5]]) { const k = group(); put(k, TUBE, timber(0x8a5c34), [0, 0.45, 0], [0.4, 0.9, 0.4]); for (const y of [0.15, 0.75]) put(k, RING, metal(0x6b6f75), [0, y, 0], [0.4, 0.4, 0.25], [PI / 2, 0, 0]); k.position.set(x, 0, z); still.add(k); }
    } else {
      still.add(fence(edge + 1.2));
      const out = (make, a, far, turn = 0, size = 1) => { const g = make(); g.position.set(Math.sin(a) * (edge + far), 0, -Math.cos(a) * (edge + far)); g.rotation.y = -a + turn; g.scale.setScalar(size); return g; };
      still.add(out(() => barnHouse(12, 4.5, 15), -0.55, 15, 0.2, 1 + R * 0.012), out(silo, -0.95, 13, 0, 1 + R * 0.012), out(tractor, 0.75, 4, 1.1));
      this.mill = out(windmill, 0.5, 26, 0, 1 + R * 0.018);
      this.place.add(this.mill);
      if (place.place !== 'yard') for (let i = 0; i < 26; i++) { const a = fraction() * 6.3, d = edge + 12 + fraction() * 60; put(still, TUBE, balePaint(), [Math.cos(a) * d, 0.75, Math.sin(a) * d], [0.75, 1.3, 0.75], [0, fraction() * 6, PI / 2]); }
    }
    // Hills and trees.
    const near = barn ? 24 : edge + 8;
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + fraction() * 0.3, d = near + 170 + fraction() * 120 + R * 3, w = 60 + fraction() * 70; const m = put(still, ROUND, plain([0x7fa04e, 0x8cae58, 0x6f9448, 0xb9a556][i % 4], 1), [Math.cos(a) * d, -6, Math.sin(a) * d], [w, 16 + fraction() * 22, w * 0.8]); m.castShadow = false; }
    for (const kind of ['oak', 'fir']) {
      const places = [];
      while (places.length < (kind === 'oak' ? 110 : 90)) {
        const a = fraction() * 2 * PI, d = near + 6 + fraction() ** 1.4 * 190, x = Math.cos(a) * d, z = Math.sin(a) * d;
        // Not in front of the barn, the mill or the sun.
        if (!barn && z < 0 && Math.abs(Math.atan2(x, -z)) < 1.15 && d < near + 45) continue;
        places.push([x, z, 0.8 + fraction() * 0.9]);
      }
      this.place.add(forest(places, kind));
    }

    // The baler, and a wall of bales that grows behind the heap.
    this.baler = group(balerModel());
    this.baler.position.set(R * 0.8 + 2, 0, R * 0.85 + 1.6);
    this.baler.rotation.y = -0.6;
    this.baler.scale.setScalar(s);
    this.place.add(this.baler);
    this.hopper = this.baler.position.clone().setY(2.1 * s);
    this.bales = new THREE.InstancedMesh(BALE, balePaint(), BALES);
    this.bales.castShadow = this.bales.receiveShadow = true;
    this.bales.frustumCulled = false;
    this.place.add(this.bales);
    this.baled = -1;
    this.baleAt = Array.from({ length: BALES }, (_, i) => {
      const r = edge + (barn ? 0.75 : 0.2), step = 1.5 * s / r, row = Math.floor(i / 20), k = i % 20 - 9.5 + (row % 2) * 0.35;
      return [Math.sin(k * step) * r, (row + 0.5) * 0.76 * s, -Math.cos(k * step) * r, -k * step];
    });

    // Who is asking, and what they brought.
    this.who = ANIMALS[place.who]();
    const wz = R * 1.15 + 1.5;
    this.who.position.set(-1.45, 0, wz);
    this.who.rotation.y = 0.5;
    this.who.scale.setScalar({ hedgehog: 1.25, tree: 1.15, hamster: 1.15, duck: 1.15, rooster: 1.1, goose: 1.05 }[place.who] ?? 1);
    this.place.add(this.who);
    this.rocket = null;
    if (place.who === 'rooster') { const g = gramophone(); g.position.set(-3, 0, wz - 0.4); g.rotation.y = 0.6; still.add(g); for (const x of [-4.8, -4]) { put(still, SOFT, plain(0x2b2d33), [x, 0.9, wz - 1.3], [0.75, 1.8, 0.6]); for (const y of [0.5, 1.25]) { put(still, TUBE, plain(0x54565c), [x, y, wz - 0.99], [0.27, 0.05, 0.27], [PI / 2, 0, 0]); put(still, ROUND, plain(0x1c1d20), [x, y, wz - 0.97], [0.12, 0.12, 0.05]); } } }
    if (place.who === 'duck') { const water = put(this.place, new THREE.CircleGeometry(3.2, 40), material('pond', () => standard({ color: 0x3f7f9c, roughness: 0.08, metalness: 0.3 })), [-4.9, 0.015, wz + 0.3], [1], [-PI / 2, 0, 0]); water.castShadow = false; for (let i = 0; i < 18; i++) put(still, ROUND, plain(0x9a958a), [-4.9 + Math.cos(i * 0.35) * 3.25, 0.06, wz + 0.3 + Math.sin(i * 0.35) * 3.25], [0.3, 0.17, 0.25]); const b = boat(); b.position.set(-4.9, 0, wz); b.rotation.y = 0.5; still.add(b); }
    if (place.who === 'hamster') { this.rocket = rocket(); this.rocket.position.set(-R * 0.75 - 7, 0, R * 0.95 + 1); this.place.add(this.rocket); }
    if (place.who === 'cat') for (const [x, z] of [[-3.4, 0], [-6.4, 1.6]]) { put(still, BOX, timber(0xf0cf8a), [x, 0.5, wz + z], [1.5, 1, 1.5]); put(still, SOFT, metal(0xf0c24b, 0.3), [x, 1.3, wz + z], [0.55, 0.9, 0.8]); put(still, ROUND, metal(0xf0c24b, 0.3), [x, 1.95, wz + z + 0.2], [0.34]); for (const e of [-1, 1]) put(still, SPIKE, metal(0xf0c24b, 0.3), [x + e * 0.2, 2.3, wz + z + 0.2], [0.11, 0.3, 0.08]); }
    if (place.who === 'hedgehog') for (let i = 0; i < 7; i++) { const x = -2.8 - i * 0.55, z = wz + Math.sin(i * 2) * 0.5; rod(still, plain(0xf3ead6), [x, 0, z], [x, 0.3 + i % 3 * 0.1, z], 0.08); put(still, ROUND, plain(0xcf3a30), [x, 0.34 + i % 3 * 0.1, z], [0.25, 0.16, 0.25]); }
    if (place.who === 'tree') this.place.add(forest([[-3.5, wz - 0.4, 0.5], [-4.9, wz + 0.8, 0.62], [-3.2, wz + 1.6, 0.4]], 'fir'));
    bake(still);
    this.place.add(still);
  }

  // ---- news from the rules ----
  throwWad(from, to, { life = 0.8, high = 1.5, size = 1, spread = 0.5 } = {}) {
    const w = this.wad[this.nextWad = (this.nextWad + 1) % WADS], r = () => (Math.random() - 0.5) * 2 * spread;
    Object.assign(w, { t: 0, life: life * (0.8 + Math.random() * 0.5), high: high * (0.6 + Math.random() * 0.8), size: size * (0.6 + Math.random() * 0.8) });
    w.from.set(from.x + r(), from.y + 0.1 + Math.abs(r()) * 0.3, from.z + r());
    w.to.copy(to);
  }
  happen(e, sim) {
    if (e.type === 'dig') {
      const mine = e.who === 'you', sneeze = e.who === 'sneeze', slow = TOOLS[sim.tool].beat > 0.2, s = clamp(e.r * 0.7, 0.45, 3.2), high = 1.2 + e.r * 1.3;
      if (sneeze) {
        for (let i = 0; i < 90; i++) { const a = Math.random() * 6.3, d = e.r * (1 + Math.random() * 2.5); this.throwWad(e, this.v.set(e.x + Math.cos(a) * d, 0, e.z + Math.sin(a) * d), { life: 1.5, high: 3 + e.r * 1.6, size: s, spread: e.r * 0.6 }); }
        return;
      }
      if (mine) { this.swing = 1; }
      const count = mine ? (slow ? 7 : 3) : 1, kind = mine && BEAMS[sim.tool];
      if (kind === 'vacuum') this.held.getWorldPosition(this.v);
      for (let i = 0; i < count; i++) this.throwWad(e, kind === 'vacuum' ? this.v : kind === 'beam' ? this.v.set(e.x, e.y + 30, e.z) : this.hopper, { high: kind === 'vacuum' ? 0.2 : kind === 'beam' ? 0 : high, size: s, spread: e.r * 0.6, life: kind === 'vacuum' ? 0.35 : 0.6 + Math.min(1, sim.place.R * 0.03) });
    } else if (['egg', 'find', 'wake'].includes(e.type)) {
      const i = sim.items.findIndex(o => o.x === e.x && o.z === e.z), m = this.things[i];
      if (!m) return;
      if (e.type === 'wake') { m.visible = false; this.loot.push({ m: null }); return; }
      this.loot.push({ m, t: 0, from: m.position.clone() });
    } else if (e.type === 'sneeze') this.kick = 1;
    else if (e.type === 'land') this.dip = 1;
    else if (e.type === 'needle') this.found = 0.001;
    else if (e.type === 'last') { this.golden = lastStraw(); this.golden.scale.setScalar(1.3); this.place.add(this.golden); }
    else if (e.type === 'cleared' && this.golden) { this.loot.push({ m: this.golden, t: 0, from: this.golden.position.clone() }); this.golden = null; }
  }
  // Which way to turn to see a place: 1 left, -1 right, 0 if it is in view.
  turnTo({ x, z }, sim) {
    const a = Math.atan2(-(x - sim.x), -(z - sim.z)) - sim.yaw, by = Math.atan2(Math.sin(a), Math.cos(a)), side = Math.atan(Math.tan(this.camera.fov * PI / 360) * this.camera.aspect);
    return Math.abs(by) < side * 0.9 ? 0 : Math.sign(by);
  }
  // The direction of a point on the screen, both from -1 to 1.
  line(x, y) {
    this.v.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    return [this.v.x, this.v.y, this.v.z];
  }

  // ---- every frame ----
  draw(sim, dt) {
    this.time += dt;
    const t = this.time, { hay, place } = sim, s = this.size;
    this.lay(hay);
    // The eyes.
    this.dip = Math.max(0, this.dip - dt * 4);
    this.kick = Math.max(0, this.kick - dt * 1.3);
    const moved = Math.hypot(sim.x - (this.px ?? sim.x), sim.z - (this.pz ?? sim.z));
    [this.px, this.pz] = [sim.x, sim.z];
    this.step = (this.step ?? 0) + Math.min(moved, 1) * 2.2;
    const bob = this.calm ? 0 : Math.sin(this.step * 2) * 0.03 * Math.min(1, moved / Math.max(dt, 0.001)), jolt = this.calm ? 0 : Math.sin(Math.min(1, (1 - this.kick) * 3) * PI) * (this.kick > 0 ? 0.28 : 0);
    this.camera.position.set(sim.x, sim.y + EYE + bob - Math.sin(this.dip * PI) * 0.16, sim.z);
    this.camera.rotation.set(sim.pitch - jolt, sim.yaw, 0);
    this.camera.updateMatrixWorld();
    for (const m of this.straws) m.material.userData.me.value.set(sim.x - Math.sin(sim.yaw) * m.material.userData.grid.value.z * 0.28, sim.z - Math.cos(sim.yaw) * m.material.userData.grid.value.z * 0.28, 0);

    // What is in the hands.
    if (this.toolNow !== sim.tool) {
      this.toolNow = sim.tool;
      this.held.clear();
      this.held.add(toolModel(sim.tool));
      this.held.scale.setScalar(sim.tool ? 0.85 : 0.78);
      this.held.traverse(m => { m.castShadow = false; });
    }
    const beat = TOOLS[sim.tool].beat, pull = beat > 0.2 ? sim.pull / beat : 0, hum = sim.busy && beat < 0.2 ? Math.sin(t * 70) * 0.006 : 0, narrow = this.camera.aspect < 0.8;
    this.held.position.set((sim.tool ? 0.24 : 0.14) * (narrow ? 0.72 : 1), -0.3 + bob * 0.5 + hum - Math.sin(pull * PI) * 0.03, -0.5 - Math.sin(pull * PI) * 0.3);
    this.held.rotation.set(0.1 - Math.sin(pull * PI) * 0.45, 0.07, 0);
    this.held.visible = !this.hideHands;

    // Its stream.
    const kind = BEAMS[sim.tool], on = sim.busy && kind && sim.aim;
    this.stream.visible = !!on && kind !== 'tornado';
    this.twister.visible = !!on && kind === 'tornado';
    if (on) {
      const { x, y, z } = sim.aim;
      if (kind === 'tornado') {
        this.twister.position.set(x, y - 0.3, z);
        this.twister.rotation.y = -t * 14;
        this.twister.scale.setScalar(sim.wide * 0.75);
      } else {
        this.held.localToWorld(from3.set(0, 0, -0.6));
        to3.set(x, y, z).sub(from3);
        const long = to3.length();
        this.stream.position.copy(from3).addScaledVector(to3, 0.5);
        this.stream.quaternion.setFromUnitVectors(UP, to3.normalize());
        this.stream.scale.set(sim.wide * 0.6, long, sim.wide * 0.6);
        this.stream.material.color.set(COATS[kind]);
        this.stream.material.opacity = kind === 'beam' ? 0.5 : kind === 'jet' ? 0.4 : 0.22;
        this.stream.material.alphaMap.offset.set(t * (kind === 'beam' ? 0.4 : 2), 0);
      }
    }

    // Hay in the air.
    for (let i = 0; i < WADS; i++) {
      const w = this.wad[i], { o } = this, k = w.t / w.life;
      if (k >= 1) { o.scale.setScalar(0); o.position.set(0, -9, 0); } else {
        w.t += dt;
        o.position.lerpVectors(w.from, w.to, k);
        o.position.y += Math.sin(k * PI) * w.high;
        o.rotation.set(i + k * 7, i * 2 + k * 5, 0);
        o.scale.setScalar(w.size * Math.min(1, k * 8) * (1 - k * 0.5));
      }
      o.updateMatrix();
      this.wads.setMatrixAt(i, o.matrix);
    }
    this.wads.instanceMatrix.needsUpdate = true;

    // Bales.
    const baled = Math.floor(sim.done * BALES + 1e-6);
    if (baled !== this.baled) {
      const { o } = this;
      for (let i = 0; i < BALES; i++) {
        const [x, y, z, turn] = this.baleAt[i];
        o.position.set(x, y, z);
        o.rotation.set(0, turn, 0);
        o.scale.setScalar(i < baled ? s : 0);
        o.updateMatrix();
        this.bales.setMatrixAt(i, o.matrix);
      }
      this.bales.instanceMatrix.needsUpdate = true;
      this.thump = this.baled >= 0 && baled > this.baled;
      this.baled = baled;
      this.puff = 1;
    }
    this.puff = Math.max(0, (this.puff ?? 0) - dt * 3);
    this.baler.scale.set(s * (1 + this.puff * 0.06), s * (1 - this.puff * 0.09 + (sim.busy ? Math.sin(t * 40) * 0.008 : 0)), s);

    // Things flying to the player.
    for (const l of this.loot) {
      if (!l.m) continue;
      l.t += dt / 1.3;
      const k = smooth(0.35, 1, l.t);
      this.v.set(0, -0.35, -1).applyMatrix4(this.camera.matrixWorld);
      l.m.position.copy(l.from).setY(l.from.y + Math.sin(Math.min(1, l.t * 2.4) * PI / 2) * 0.9 * s).lerp(this.v, k);
      l.m.rotation.set(0, l.t * 9, 0);
      l.m.scale.multiplyScalar(k > 0.6 ? 1 - dt * 5 : 1);
      if (l.t >= 1) { l.m.visible = false; l.m = null; }
    }
    this.loot = this.loot.filter(l => l.m);
    if (this.golden) { this.golden.rotation.y = t; }

    // The needle: a glint while it is nearly free, then it floats and turns.
    const needle = sim.needle, m = this.things[0], depth = hay.high(needle.x, needle.z) - needle.y, last = sim.last;
    this.star.visible = last || (!needle.taken && depth < 0.12 + place.R * 0.05);
    if (last) this.star.position.set(0.2, 1.1, 0);
    else if (needle.seen && !needle.taken && this.n < 7) {
      const up = Math.max(hay.high(needle.x, needle.z), needle.y) + 0.35 * s;
      m.position.y += (up + Math.sin(t * 2) * 0.08 - m.position.y) * Math.min(1, dt * 4);
      m.rotation.set(0.25, t * 1.6, 0);
      const size = m.scale.x + (0.95 * s - m.scale.x) * Math.min(1, dt * 3);
      m.scale.setScalar(size);
      this.star.position.copy(m.position).setY(m.position.y + 0.6 * size);
    } else this.star.position.set(needle.x, this.n === 7 ? 20 : hay.high(needle.x, needle.z) + 0.1, needle.z);
    this.star.scale.setScalar((needle.seen || last ? 1.5 : 0.7) * s * (this.n === 7 && !last ? 1.4 : 1) * (0.75 + Math.sin(t * 5) * 0.25));
    this.star.material.rotation = t * 0.6;
    if (needle.taken && this.n < 7 && m.visible) {
      this.found += dt;
      this.v.set(0, -0.1, -1.5).applyMatrix4(this.camera.matrixWorld);
      m.position.lerp(this.v, Math.min(1, dt * 5));
      m.scale.setScalar(Math.max(0.001, m.scale.x + (0.55 - m.scale.x) * Math.min(1, dt * 4)));
      m.rotation.y = t * 4;
      if (this.found > 2.2) m.visible = false;
    } else if (needle.taken) this.found += dt;
    if (this.rocket && needle.taken) { const k = Math.max(0, this.found - 2.5); this.rocket.position.y = k * k * 5; this.rocket.visible = k < 9; if (k > 0 && k < 5) this.throwWad(this.rocket.position, this.v.set(this.rocket.position.x + (Math.random() - 0.5) * 16, 0, this.rocket.position.z + (Math.random() - 0.5) * 16), { life: 1.2, high: 0.5, size: 2, spread: 1 }); }

    // The ring.
    sniffed.value.set(sim.ring?.x ?? 0, sim.ring?.z ?? 0, sim.ring?.r ?? 0, Math.sin(t * 3));

    this.drawAnimals(sim, dt);
    if (this.mill) this.mill.userData.arms.rotation.z = -t * 0.45;
    this.renderer.render(this.scene, this.camera);
  }
  // Legs that go, and a head that nods while it eats.
  amble(g, going, busy, at) {
    const { legs, head } = g.userData;
    legs.forEach((l, i) => { l.rotation.x = going ? Math.sin(at * 9 + (i === 1 || i === 2 ? PI : 0)) * 0.55 : 0; });
    head.rotation.x = busy ? 0.45 + Math.sin(at * 7) * 0.3 : Math.sin(at * 1.3) * 0.05;
  }
  drawAnimals(sim, dt) {
    const t = this.time, { hay } = sim, s = this.size;
    for (const a of sim.crew) {
      let all = this.crew.get(a);
      if (!all) {
        all = Array.from({ length: a.id === 'hens' ? 3 : 1 }, () => { const g = ANIMALS[a.id](); g.scale.setScalar(s * (a.id === 'mole' ? 1.4 : 1)); this.place.add(g); return g; });
        this.crew.set(a, all);
      }
      all.forEach((g, i) => {
        const x = a.x + (i ? Math.cos(i * 2.5 + 1) * 0.9 * s : 0), z = a.z + (i ? Math.sin(i * 2.5 + 1) * 0.9 * s : 0), down = a.id === 'mole' ? 0.16 * s : 0.04;
        const fresh = g.userData.y === undefined, y = Math.max(0, hay.high(x, z) - down);
        g.userData.y = fresh ? y : g.userData.y + (y - g.userData.y) * Math.min(1, dt * 6);
        g.position.set(x, g.userData.y + (a.busy ? Math.abs(Math.sin(t * 8 + i)) * 0.05 * s : 0), z);
        g.rotation.y = a.yaw + i * 0.9;
        this.amble(g, !a.busy, a.busy, t + i);
      });
    }
    // Hamlet keeps to the player, and goes to the middle of his ring to point.
    if (sim.helpers.pig) {
      if (!this.hamlet) { this.hamlet = ANIMALS.pig(); this.hamlet.position.set(sim.x + 2.9, 0, sim.z - 3.4); this.place.add(this.hamlet); this.hamY = 0; }
      const p = this.hamlet.position, ring = sim.ring, tx = ring ? ring.x : sim.x - Math.sin(sim.yaw) * 3.4 + Math.cos(sim.yaw) * 2.9, tz = ring ? ring.z : sim.z - Math.cos(sim.yaw) * 3.4 - Math.sin(sim.yaw) * 2.9;
      const dx = tx - p.x, dz = tz - p.z, far = Math.hypot(dx, dz), go = far > (this.hamGoes ? 0.2 : 1.4);
      this.hamGoes = go;
      // Bigger when he is far away on a big heap, or nobody would see him there.
      this.hamlet.scale.setScalar(Math.min(s, 0.72 + Math.max(0, Math.hypot(p.x - sim.x, p.z - sim.z) - 5) * 0.06));
      if (go) { const step = Math.min(far, sim.speed * 1.4 * dt); p.x += dx / far * step; p.z += dz / far * step; this.hamlet.rotation.y = Math.atan2(dx, dz); }
      this.hamY += (Math.max(0, hay.high(p.x, p.z) - 0.05) - this.hamY) * Math.min(1, dt * 7);
      p.y = this.hamY + (!go && ring ? Math.abs(Math.sin(t * 6)) * 0.12 * s : 0);
      this.amble(this.hamlet, go, !go && !!ring, t);
    }
    if (sim.helpers.mouse) {
      if (!this.boss) this.boss = ANIMALS.mouse();
      if (this.boss.parent !== this.place) this.place.add(this.boss);
      this.boss.position.set(this.baler.position.x, 1.45 * s, this.baler.position.z + 0.75 * s);
      this.boss.scale.setScalar(2);
      this.boss.rotation.y = Math.sin(t) * 0.6;
    }
    this.who.position.y = sim.over ? Math.abs(Math.sin(t * 6)) * 0.22 : 0;
    this.who.userData.head.rotation.x = Math.sin(t * 1.7) * 0.07;
    this.who.rotation.y = Math.atan2(sim.x - this.who.position.x, sim.z - this.who.position.z);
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
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.02, 500), sun = new THREE.DirectionalLight(0xffffff, 2.6), sky = skyPicture(MOODS.yard);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  scene.environment = sky;
  scene.environmentIntensity = 0.8;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const box = new THREE.Box3(), mid = new THREE.Vector3(), all = new THREE.Vector3(), out = {};
  for (const [id, make] of Object.entries(makers)) {
    const g = make();
    scene.add(g);
    g.updateMatrixWorld(true);
    box.setFromObject(g);
    box.getCenter(mid);
    box.getSize(all);
    const far = Math.max(all.length() * 1.9, all.y * 2.6);
    camera.position.set(mid.x + far * 0.36, mid.y + far * 0.26, mid.z + far * 0.88);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL();
    scene.remove(g);
  }
  sky.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
