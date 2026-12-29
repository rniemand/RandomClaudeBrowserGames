// Switchback: everything 3D. Reads the road and the run, and never changes them.

const CELL = 4; // metres between points of the ground
const FLAT = 13.5; // the ground is level with the road this far out, so that it never pokes through
const CHUNK = 130; // scenery is grouped by this many metres, so that what is out of sight is not drawn
const PUFFS = 150;
const SKIDS = 500;
const smoothly = t => { const n = limit(t, 0, 1); return n * n * (3 - 2 * n); };
const nearer = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)); // moves smoothly, whatever the frame rate
const wrap = a => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

// Light and colour. A road's `light` picks one.
const LOOKS = [
  { name: 'morning', top: 0x79b8c9, low: 0xffe2bd, sun: 0xffe0b0, bright: 2.5, sky: 0xdff2ff, soil: 0xa88a62, fill: 1.7, at: [-0.7, 0.62, 0.35], grass: [0x9aa04e, 0xb7a64f], far: 0x8fb3b5 },
  { name: 'noon', top: 0x4f9fd0, low: 0xd8f0ee, sun: 0xfff4dc, bright: 2.7, sky: 0xe2f4ff, soil: 0xa89470, fill: 1.8, at: [0.45, 1, 0.3], grass: [0x86a24c, 0xa9ad55], far: 0x86aebb },
  { name: 'evening', top: 0x6d86b8, low: 0xffc48f, sun: 0xffbd7a, bright: 2.6, sky: 0xe7dcf0, soil: 0xa67856, fill: 1.6, at: [0.8, 0.5, -0.25], grass: [0x9c954a, 0xb9964a], far: 0xa393ab },
  { name: 'mist', top: 0xb9cfd0, low: 0xeeeee2, sun: 0xfff0d6, bright: 1.7, sky: 0xf2f7f6, soil: 0xa09880, fill: 2.3, at: [-0.4, 0.9, 0.5], grass: [0x8f9f62, 0xa6a468], far: 0xb4c6c4, thick: true },
];

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 90, 420);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x998866, 1.7);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 190 });
    this.scene.add(this.sky, this.sun, this.sun.target);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = motion.matches;
    motion.addEventListener('change', () => { this.still = motion.matches; });

    this.t = 0;
    this.shake = 0;
    this.lean = this.nod = 0;
    this.eye = null; // the camera's direction along the ground
    this.inset = { left: 0, bottom: 0 };
    this.v = new THREE.Vector3();
    this.pose = new THREE.Object3D();
    this.tone = new THREE.Color();

    this.dome = this.makeDome();
    this.far = this.makeFar();
    this.cart = buildCart(0xd9482f, 0xfff0cf);
    this.ghostPaint = new THREE.MeshLambertMaterial({ color: 0xf4fbff, emissive: 0x6fa3b5, transparent: true, opacity: 0.42, depthWrite: false });
    this.ghost = buildCart(0, 0, this.ghostPaint);
    this.scene.add(this.cart, this.ghost);
    this.puffs = this.makePuffs();
    this.skids = this.makeSkids();
  }

  // ---------------------------------------------------------------- small parts

  picture(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  makeDome() {
    const geometry = new THREE.SphereGeometry(1400, 24, 16);
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
    const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -2;
    dome.frustumCulled = false;
    this.scene.add(dome);
    return dome;
  }
  // Mountains across the valley. They keep their distance from the camera.
  makeFar() {
    const g = new THREE.Group();
    this.farPaints = [0, 1].map(() => new THREE.MeshBasicMaterial({ fog: false }));
    const snow = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    this.farPaints.push(snow);
    for (let i = 0; i < 34; i++) {
      const row = i % 2, a = (i / 34) * Math.PI * 2 + ((i * 7) % 5) * 0.03;
      const tall = 260 + ((i * 53) % 170) + row * 130, wide = 330 + ((i * 37) % 150);
      const away = 900 + row * 230;
      const at = [Math.sin(a) * away, -270, Math.cos(a) * away];
      put(g, CONE, this.farPaints[row], [at[0], at[1] + tall / 2, at[2]], [wide * 1.5, tall, wide], [0, i, 0]).castShadow = false;
      if (row) put(g, CONE, snow, [at[0], at[1] + tall * 0.86 + 1, at[2]], [wide * 0.43, tall * 0.285, wide * 0.285], [0, i, 0]).castShadow = false;
    }
    this.scene.add(g);
    return g;
  }
  makePuffs() {
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false }), PUFFS);
    mesh.setColorAt(0, this.tone.set(0xffffff));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, next: 0, list: Array.from({ length: PUFFS }, () => ({ life: 0, x: 0, y: 0, z: 0 })) };
  }
  puff(x, y, z, { color = 0xe6d3b0, big = 0.5, life = 0.6, up = 0.8, side = 0.8, vx = 0, vz = 0, fall = 0 } = {}) {
    const { puffs } = this;
    const i = puffs.next = (puffs.next + 1) % PUFFS;
    const r = () => Math.random() - 0.5;
    puffs.list[i] = { x: x + r() * 0.3, y, z: z + r() * 0.3, vx: vx + r() * side, vy: up * (0.6 + Math.random() * 0.8), vz: vz + r() * side, life, full: life, big: big * (0.7 + Math.random() * 0.6), fall, spin: Math.random() * 6 };
    puffs.mesh.setColorAt(i, this.tone.set(color));
    puffs.mesh.instanceColor.needsUpdate = true;
  }
  movePuffs(dt) {
    const { mesh, list } = this.puffs;
    list.forEach((p, i) => {
      p.life -= dt;
      const on = p.life > 0;
      if (on) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.fall * dt; }
      const k = on ? 1 - p.life / p.full : 0;
      this.pose.position.set(p.x, p.y, p.z);
      this.pose.rotation.set(p.spin, p.spin + this.t, 0);
      this.pose.scale.setScalar(on ? p.big * (p.fall ? 1 : Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI)) : 0);
      this.pose.updateMatrix();
      mesh.setMatrixAt(i, this.pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  makeSkids() {
    const geometry = new THREE.BufferGeometry();
    const spots = new THREE.BufferAttribute(new Float32Array(SKIDS * 4 * 3), 3);
    geometry.setAttribute('position', spots);
    geometry.setIndex(Array.from({ length: SKIDS }, (_, i) => [0, 1, 2, 2, 1, 3].map(n => n + i * 4)).flat());
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x4d3524, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, spots, next: 0, last: [null, null] };
  }
  skid(wheel, x, y, z) {
    const { spots, last } = this.skids;
    const from = last[wheel];
    if (from && Math.hypot(x - from.x, z - from.z) < 0.35) return;
    last[wheel] = { x, y, z };
    if (!from) return;
    const dx = x - from.x, dz = z - from.z, long = Math.hypot(dx, dz) || 1;
    const sx = (-dz / long) * 0.09, sz = (dx / long) * 0.09;
    const i = this.skids.next * 4;
    this.skids.next = (this.skids.next + 1) % SKIDS;
    spots.setXYZ(i, from.x - sx, from.y, from.z - sz);
    spots.setXYZ(i + 1, from.x + sx, from.y, from.z + sz);
    spots.setXYZ(i + 2, x - sx, y, z - sz);
    spots.setXYZ(i + 3, x + sx, y, z + sz);
    spots.needsUpdate = true;
  }

  // ---------------------------------------------------------------- a road

  // Many copies of one shape. `list` holds [position, scale, colour, turn].
  many(geometry, list, { flat = false, shadow = true } = {}) {
    const chunks = new Map();
    for (const item of list) {
      const key = Math.floor(item[0][2] / CHUNK);
      if (!chunks.has(key)) chunks.set(key, []);
      chunks.get(key).push(item);
    }
    for (const part of chunks.values()) {
      const mesh = new THREE.InstancedMesh(geometry, paint(0xffffff, flat), part.length);
      part.forEach(([at, scale, color, turn = [0, 0, 0]], i) => {
        this.pose.position.set(...at);
        this.pose.scale.set(...scale);
        this.pose.rotation.set(...turn);
        this.pose.updateMatrix();
        mesh.setMatrixAt(i, this.pose.matrix);
        mesh.setColorAt(i, this.tone.set(color));
      });
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.stuff.add(mesh);
    }
  }
  // Strips along the whole road. Each is [left, right, colour, drop], where left and right are functions of the sample,
  // and `drop` is how far below the road its right-hand side is.
  strips(bands) {
    const { road } = this;
    for (let start = 0; start < road.n - 1; start += 60) {
      const end = Math.min(road.n - 1, start + 60);
      const spots = [], tones = [], index = [];
      for (const [left, right, color, drop = 0] of bands) for (let i = start; i <= end; i++) {
        const k = spots.length / 3;
        this.tone.set(color).multiplyScalar(0.965 + ((i * 7919) % 13) * 0.005);
        for (const [d, y] of [[left(i), 0], [right(i), -drop]]) {
          spots.push(road.x[i] - road.fz[i] * d, road.y[i] + y, road.z[i] + road.fx[i] * d);
          tones.push(this.tone.r, this.tone.g, this.tone.b);
        }
        if (i < end) index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(spots), 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tones), 3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, this.stripPaint ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.receiveShadow = true;
      this.stuff.add(mesh);
    }
  }

  show(road) {
    if (this.stuff) {
      this.scene.remove(this.stuff);
      this.stuff.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        else if (o.isMesh && o.geometry.index && o.material === this.stripPaint) o.geometry.dispose();
        if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); }
      });
      this.ground.geometry.dispose();
    }
    this.road = road;
    this.stuff = new THREE.Group();
    this.scene.add(this.stuff);
    this.look = LOOKS[road.light];
    this.tint();
    this.wipe();
    const { upTo } = dice(road.seed ^ 0x5eed);

    this.makeGround(upTo);
    const { look } = this;
    const out = i => road.wide[i] + VERGE.wide;
    // Bands side by side, from the middle out: road, worn track, road, painted edge, grass. None overlap, so none flicker.
    const bands = [[() => -0.8, () => 0.8, 0xd9c09a]];
    for (const s of [-1, 1]) {
      const add = (a, b, color) => bands.push(s < 0 ? [i => -b(i), i => -a(i), color] : [a, b, color]);
      add(() => 0.8, () => 2.1, 0xe4cfab);
      add(() => 2.1, i => road.wide[i] - 0.28, 0xd9c09a);
      add(i => road.wide[i] - 0.28, i => road.wide[i], 0xfff8e8);
      add(i => road.wide[i], i => out(i) + 0.5, look.grass[1]);
      // The road is held up by a wall of its own on the downhill side.
      bands.push([i => s * (out(i) + 0.5), i => s * (out(i) + 1), 0xa89c88, 11]);
    }
    this.strips(bands);
    this.addWalls(upTo);
    this.addLeaves(upTo);
    this.addSigns();
    this.addPlants(upTo);
    this.addPlaces(upTo);
  }

  // The mountain: level beside the road, falling smoothly from one stretch of it to the next.
  makeGround(upTo) {
    const { road, look } = this;
    const edge = 130;
    const x0 = Math.min(...road.x) - edge, z0 = Math.min(...road.z) - edge;
    const nx = Math.ceil((Math.max(...road.x) + edge - x0) / CELL), nz = Math.ceil((Math.max(...road.z) + edge - z0) / CELL);
    const high = new Float32Array((nx + 1) * (nz + 1)), away = new Float32Array(high.length);
    const some = [];
    for (let i = 0; i < road.n; i += 2) some.push(i);
    const bump = [1, 2, 3].map(() => upTo(100));
    let along = road.n - 1;
    for (let b = 0; b <= nz; b++) {
      const z = z0 + b * CELL;
      while (along > 0 && road.z[along] < z) along--;
      for (let a = 0; a <= nx; a++) {
        const x = x0 + a * CELL;
        let near = 1e9, sum = 0, weight = 0, most = 1e9;
        for (const i of some) {
          const dx = road.x[i] - x, dz = road.z[i] - z, q = dx * dx + dz * dz;
          if (q < near) near = q;
          if (q > 8100) continue;
          const w = 1 / (q * q + 20);
          sum += w * road.y[i];
          weight += w;
          most = Math.min(most, road.y[i] - 0.4 + 1.5 * Math.max(0, Math.sqrt(q) - FLAT));
        }
        near = Math.sqrt(near);
        const lumps = Math.sin(x * 0.031 + bump[0]) * Math.cos(z * 0.027 + bump[1]) * 9 + Math.sin(x * 0.083 + z * 0.06 + bump[2]) * 3;
        const wild = road.y[along] + (road.x[along] - x) * 0.16 + lumps * smoothly((near - 20) / 40);
        const tame = weight ? sum / weight + lumps * 0.4 * smoothly((near - 16) / 20) : wild;
        const i = b * (nx + 1) + a;
        high[i] = Math.min(most, blend(tame, wild, smoothly((near - 28) / 60)));
        away[i] = near;
      }
    }
    this.map = { x0, z0, nx, nz, high, away };
    const spots = new Float32Array(high.length * 3), tones = new Float32Array(high.length * 3), index = [];
    const [grassy, dry] = look.grass.map(c => new THREE.Color(c)), rock = new THREE.Color(0xcbbfa9), rust = new THREE.Color(0xc08a45);
    for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) {
      const i = b * (nx + 1) + a;
      spots.set([x0 + a * CELL, high[i], z0 + b * CELL], i * 3);
      const right = high[a < nx ? i + 1 : i], down = high[b < nz ? i + nx + 1 : i];
      const steep = Math.hypot(right - high[i], down - high[i]) / CELL;
      const patch = Math.sin(a * 0.21 + bump[0]) * Math.sin(b * 0.17 + bump[1]);
      this.tone.lerpColors(grassy, dry, limit(0.5 + patch * 0.5 + upTo(20) / 100, 0, 1));
      if (patch < -0.45) this.tone.lerp(rust, 0.35);
      this.tone.lerp(rock, smoothly((steep - 0.55) / 0.4)).multiplyScalar(0.94 + upTo(12) / 100);
      tones.set([this.tone.r, this.tone.g, this.tone.b], i * 3);
      if (a < nx && b < nz) index.push(i, i + nx + 1, i + 1, i + 1, i + nx + 1, i + nx + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    this.ground = new THREE.Mesh(geometry, this.groundPaint ??= new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.ground.receiveShadow = true;
    this.stuff.add(this.ground);
  }
  // The height of the ground, or how far it is from the road, at any point.
  read(list, x, z) {
    const { x0, z0, nx, nz } = this.map;
    const a = limit((x - x0) / CELL, 0, nx - 0.001), b = limit((z - z0) / CELL, 0, nz - 0.001);
    const i = Math.floor(b) * (nx + 1) + Math.floor(a), p = a % 1, q = b % 1;
    return blend(blend(list[i], list[i + 1], p), blend(list[i + nx + 1], list[i + nx + 2], p), q);
  }
  // A point beside the road: `i` samples along it and `d` metres right of the middle.
  beside(i, d) { const { road } = this; return [road.x[i] - road.fz[i] * d, road.y[i], road.z[i] + road.fx[i] * d]; }

  addWalls(upTo) {
    const { road } = this;
    const stones = [], bales = [];
    const tight = i => road.marks.some(m => m.what === 'hairpin' && i * GAP > m.from - 6 && i * GAP < m.to + 8);
    for (let i = 1; i < road.n - 1; i++) for (const s of [-1, 1]) {
      const d = s * (road.wide[i] + VERGE.wide + 0.35);
      const [x, y, z] = this.beside(i, d);
      // Stretches on the outside of a bend are longer than on the inside.
      const long = GAP * (1 - road.bend[i] * d) + 0.12;
      if (tight(i) && road.bend[i] * s < 0) {
        bales.push([[x, y + 0.45, z], [0.9, 0.95 + upTo(20) / 100, long * 0.96], [0xe8bf5a, 0xdcae48, 0xf0cc70][upTo(3)], [0, -road.a[i] + (upTo(20) - 10) / 130, 0]]);
      } else {
        const tall = 0.55 + upTo(28) / 100;
        stones.push([[x, y + tall / 2 - 0.1, z], [0.55, tall + 0.2, long], [0xb9ad98, 0xa89c88, 0xc7bca8, 0x9d927f][upTo(4)], [0, -road.a[i], 0]]);
      }
    }
    this.many(BOX, stones);
    this.many(BOX, bales);
  }
  addLeaves(upTo) {
    const list = [];
    for (const l of this.road.leaves) for (let n = 0; n < 190; n++) {
      const s = l.from + (upTo(1000) / 1000) * (l.to - l.from), d = l.low + (upTo(1000) / 1000) * (l.high - l.low);
      const i = Math.min(this.road.n - 1, Math.round(s / GAP));
      const [x, , z] = this.beside(i, d);
      // Its own place along the road, since samples are 2 m apart.
      const over = s - i * GAP;
      const wide = 0.35 + upTo(40) / 100;
      list.push([[x + this.road.fx[i] * over, this.road.y[i] - this.road.drop[i] * over + 0.03, z + this.road.fz[i] * over], [wide, 0.05, wide], [0xd8571f, 0xe07b22, 0xb8431c, 0xe9a02c, 0x9a3a1c][upTo(5)], [0, upTo(60) / 10, 0]]);
    }
    this.many(LUMP, list, { shadow: false });
  }
  // Boards with arrows on the outside of tight bends, facing whoever is coming.
  addSigns() {
    const { road } = this;
    this.arrows ??= [-1, 1].map(way => new THREE.MeshLambertMaterial({ map: this.picture(128, 128, (c, w, h) => {
      c.fillStyle = '#c8322e';
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      c.scale(way, 1);
      c.strokeStyle = '#fff6e3';
      c.lineWidth = 24;
      c.lineJoin = 'miter';
      c.beginPath();
      c.moveTo(-22, -40);
      c.lineTo(20, 0);
      c.lineTo(-22, 40);
      c.stroke();
    }) }));
    for (const m of road.marks) {
      if (Math.abs(m.turn) < 450) continue;
      const way = Math.sign(m.turn), n = m.what === 'hairpin' ? 4 : 2;
      for (let k = 0; k < n; k++) {
        const i = Math.min(road.n - 1, Math.round((m.from + (m.to - m.from) * (0.12 + (k * 0.6) / n)) / GAP));
        const [x, y, z] = this.beside(i, -way * (road.wide[i] + VERGE.wide + 1));
        const g = new THREE.Group();
        g.position.set(x, y, z);
        const board = put(g, BOX, this.arrows[way < 0 ? 0 : 1], [0, 1.75, 0], [1.5, 1.5, 0.1]);
        board.castShadow = true;
        put(g, BOX, paint(0x6b4428), [0, 0.5, -0.1], [0.16, 2, 0.12]);
        // Turned towards the road a little before it.
        const [px, , pz] = this.beside(Math.max(0, i - 9), 0);
        g.rotation.y = Math.atan2(px - x, pz - z);
        this.stuff.add(g);
      }
    }
  }
  addPlants(upTo) {
    const { road, map, look } = this;
    const trunks = [], cones = [], rocks = [], wool = [], faces = [];
    const wide = map.nx * CELL, long = map.nz * CELL;
    const golds = [0xe39a2d, 0xd9822b, 0xc9651f, 0xeab043, 0xb9521f], greens = [0x4e7350, 0x3f6550, 0x5d8052];
    const tries = Math.min(5200, Math.round((wide * long) / 55));
    for (let n = 0; n < tries; n++) {
      const x = map.x0 + (upTo(10000) / 10000) * wide, z = map.z0 + (upTo(10000) / 10000) * long;
      const off = this.read(map.away, x, z);
      if (off < 13 || off > 105) continue;
      const y = this.read(map.high, x, z);
      const clump = Math.sin(x * 0.045 + road.seed) * Math.cos(z * 0.04);
      const roll = upTo(100);
      if (roll < 6) { const big = 0.6 + upTo(24) / 10; rocks.push([[x, y + big * 0.15, z], [big * 1.4, big, big], [0xc7bca8, 0xb3a793, 0xd4cab8][upTo(3)], [upTo(6), upTo(6), 0]]); continue; }
      if (roll < 10 && off < 45) {
        const turn = upTo(60) / 10, [sx, sz] = [Math.sin(turn), Math.cos(turn)];
        wool.push([[x, y + 0.6, z], [0.8, 0.75, 1.15], 0xfaf3e6, [0, turn, 0]]);
        faces.push([[x + sx * 0.62, y + 0.8, z + sz * 0.62], [0.36, 0.42, 0.46], 0x4a3b3a, [0, turn, 0]]);
        for (const [a, b] of [[-1, -1], [1, 1]]) faces.push([[x + a * 0.2 * sz + b * sx * 0.3, y + 0.12, z - a * 0.2 * sx + b * sz * 0.3], [0.12, 0.5, 0.12], 0x4a3b3a]);
        continue;
      }
      if (clump < -0.25 || (off < 18 && roll < 60)) continue;
      const tall = 5 + upTo(50) / 10, gold = upTo(10) < 7;
      const color = (gold ? golds : greens)[upTo(gold ? 5 : 3)];
      trunks.push([[x, y + 0.8, z], [0.34, 2.6, 0.34], 0x6b4a35]);
      cones.push([[x, y + 1.4 + tall * 0.3, z], [tall * 0.5, tall * 0.62, tall * 0.5], color, [0, upTo(6), 0]]);
      cones.push([[x, y + 1.4 + tall * 0.66, z], [tall * 0.34, tall * 0.56, tall * 0.34], color, [0, upTo(6), 0]]);
    }
    this.many(ROD, trunks, { shadow: false });
    this.many(CONE, cones, { flat: true });
    this.many(LUMP, rocks, { flat: true });
    this.many(BALL, wool);
    this.many(BALL, faces, { shadow: false });
    this.motesOf = look.name === 'evening' || look.name === 'morning';
  }
  addPlaces(upTo) {
    const { road } = this;
    const stand = (thing, i, d, turn = 0) => { const [x, y, z] = this.beside(i, d); thing.position.set(x, y, z); thing.rotation.y = -road.a[i] + turn; this.stuff.add(thing); return thing; };
    const cloth = (text, back, front) => this.picture(1024, 128, (c, w, h) => {
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
      c.fillStyle = front;
      for (let i = 0; i < 40; i++) { c.fillRect(i * 32, 0, 16, 14); c.fillRect(i * 32 + 16, h - 14, 16, 14); }
      c.font = '700 74px Rockwell, "Roboto Slab", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 4, w - 60);
    });
    const at = s => Math.round(s / GAP);
    const start = at(road.start) + 2, end = at(road.finish);
    const wide = i => road.wide[i] + VERGE.wide + 0.4;
    stand(buildBanner(wide(start), cloth(road.name.toUpperCase(), '#fff6e3', '#8a3b22')), start, 0);
    stand(buildBanner(wide(end), cloth('BREAKFAST', '#c8322e', '#fff6e3'), 0xffffff), end, 0);
    // The bakery at the top, with its smoking chimney.
    const bakery = stand(buildHouse(0xf6e3bf, 0x9c4a33, 7, 4, 8), 4, 15.5, 0.25);
    this.chimney = [bakery.position.x, bakery.position.y + 7.4, bakery.position.z];
    // The village at the bottom.
    const walls = [0xf6ead2, 0xf3d6b8, 0xe9e2d0, 0xf0c9a8], roofs = [0x9c4a33, 0xb5583a, 0x7d4a3f, 0x5f6a72];
    for (let n = 0; n < 9; n++) {
      const i = end - 4 + n * 5, s = n % 2 ? -1 : 1;
      stand(buildHouse(walls[upTo(4)], roofs[upTo(4)], 5 + upTo(3), 3 + upTo(20) / 10, 6 + upTo(2)), Math.min(i, road.n - 2), s * (14.5 + upTo(4)), (upTo(10) - 5) / 20 + (s > 0 ? 0 : Math.PI));
    }
    // Hungry villagers behind the walls.
    const coats = [0x3f7f8c, 0xc8322e, 0xffc94d, 0x5a7a4a, 0x7a5a86, 0xe88b4a];
    const bodies = [], heads = [];
    this.crowd = [];
    for (let n = 0; n < 70; n++) {
      const i = Math.min(road.n - 2, end - 12 + upTo(34)), s = upTo(2) ? 1 : -1;
      const [x, y, z] = this.beside(i, s * (wide(i) + 0.7 + upTo(24) / 10));
      const tall = 0.85 + upTo(30) / 100;
      bodies.push([[x, y + 0.6 * tall, z], [0.62, 1.3 * tall, 0.5], coats[upTo(6)]]);
      heads.push([[x, y + 1.45 * tall, z], [0.4, 0.44, 0.4], [0xf0c8a0, 0xc98f63, 0x8a5a3c, 0xf5d7b8][upTo(4)]]);
    }
    this.many(CONE, bodies);
    this.many(BALL, heads);
    // Bunting where the clock is read on the way down.
    const flags = [];
    for (const s of road.splits.slice(0, 3)) {
      const i = at(s), w = wide(i);
      const g = new THREE.Group();
      for (const k of [-1, 1]) put(g, ROD, paint(0xf7f0e0), [k * w, 2, 0], [0.16, 6.4, 0.16]);
      stand(g, i, 0);
      for (let n = 1; n < 16; n++) {
        const d = (n / 8 - 1) * w, [x, y, z] = this.beside(i, d);
        flags.push([[x, y + 4.9 - (1 - (d / w) ** 2) * 0.9, z], [0.75, 0.75, 0.05], coats[n % 5], [Math.PI, road.a[i], 0]]);
      }
    }
    this.many(CONE, flags, { shadow: false });
  }

  tint() {
    const { look } = this;
    const top = new THREE.Color(look.top), low = new THREE.Color(look.low);
    const { position, color } = this.dome.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      this.tone.lerpColors(low, top, smoothly(position.getY(i) / 1400 / 0.55));
      color.setXYZ(i, this.tone.r, this.tone.g, this.tone.b);
    }
    color.needsUpdate = true;
    this.scene.background = low;
    this.scene.fog.color.copy(low);
    this.scene.fog.near = look.thick ? 40 : 110;
    this.scene.fog.far = look.thick ? 300 : 620;
    this.sky.color.set(look.sky);
    this.sky.groundColor.set(look.soil);
    this.sky.intensity = look.fill;
    this.sun.color.set(look.sun);
    this.sun.intensity = look.bright;
    this.farPaints.forEach((p, i) => p.color.set([look.far, look.far, 0xffffff][i]).lerp(low, [0.18, 0.5, look.thick ? 0.6 : 0.25][i]));
  }
  // Clears the marks and dust of the last run, and lets the camera jump to its new place.
  wipe() {
    this.eye = null;
    this.shake = this.lean = this.nod = 0;
    this.rolled = 0;
    this.skids.last = [null, null];
    this.skids.spots.array.fill(0);
    this.skids.spots.needsUpdate = true;
    for (const p of this.puffs.list) p.life = 0;
  }

  // ---------------------------------------------------------------- what happens

  happen(e, at) {
    if (e.type === 'hit') {
      this.shake = Math.min(1, e.force / 14);
      const { road } = this;
      const i = Math.min(road.n - 1, Math.round(at.s / GAP));
      for (let n = 0; n < 5 + e.force; n++) this.puff(at.x - road.fz[i] * e.side, at.y + 0.5, at.z + road.fx[i] * e.side, { color: n % 3 ? 0xf0cc70 : 0xc7bca8, big: 0.28, up: 4, side: 5, fall: 12, life: 0.7 });
    } else if (e.type === 'kick') {
      for (let n = 0; n < 9 * e.level; n++) this.puff(at.x - Math.sin(at.a) * 1.2, at.y + 0.5, at.z + Math.cos(at.a) * 1.2, { color: e.level > 1 ? 0xff8a5c : 0xffe08a, big: 0.75, up: 1.4, side: 4, life: 0.55 });
    } else if (e.type === 'land') {
      this.shake = Math.min(0.5, e.force * 0.4);
      for (let n = 0; n < 8; n++) this.puff(at.x, at.y + 0.1, at.z, { side: 6, up: 1 });
    }
  }

  resize() {
    const box = this.renderer.domElement.parentElement;
    this.w = Math.max(1, box.clientWidth);
    this.h = Math.max(1, box.clientHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(this.w, this.h, false);
  }

  // `cart` is { x, y, z, a, speed, vx, vz, slip, turn, wheel, level, brake, air, verge, leafy }. `ghost` is { x, y, z, a } or null.
  // `view` is 'chase', 'tour' or 'end'.
  draw(dt, cart, ghost, view) {
    this.t += dt;
    const { t, camera, road } = this;
    const fast = limit(cart.speed / 32, 0, 1);
    const [fx, fz] = [Math.sin(cart.a), -Math.cos(cart.a)];
    this.rolled = (this.rolled ?? 0) + cart.speed * dt * (cart.brake ? 0.25 : 1);
    this.lean = nearer(this.lean, limit(cart.turn * cart.speed * 0.008 + cart.slip * -0.12, -0.28, 0.28), 9, dt);
    this.nod = nearer(this.nod, cart.brake ? -0.07 : 0, 8, dt);
    const slope = (road.drop[limit(Math.round(cart.s / GAP), 0, road.n - 1)] ?? 0) * Math.cos(wrap(cart.a - road.a[limit(Math.round(cart.s / GAP), 0, road.n - 1)]));
    const rattle = this.still || !dt ? 0 : Math.sin(t * 61) * 0.012 * fast * (cart.verge ? 4 : 1);
    this.cart.position.set(cart.x, cart.y + rattle, cart.z);
    this.cart.rotation.set(-Math.atan(slope) * (cart.air ? 0.4 : 1), -cart.a, 0, 'YXZ');
    this.cart.userData.pose({ rolled: this.rolled, steer: cart.wheel, lean: this.lean, nod: this.nod, look: cart.wheel * 0.5 + cart.slip * 0.5, t: this.still ? 0 : t, wind: fast });

    // Dust, steam and marks.
    if (dt > 0) {
      const sliding = !cart.air && cart.speed > 5 && (Math.abs(cart.slip) > 0.14 || cart.brake);
      for (const [n, s] of [-1, 1].entries()) {
        const x = cart.x - fx * 0.78 - fz * s * 0.68, z = cart.z - fz * 0.78 + fx * s * 0.68;
        if (sliding && !cart.verge) this.skid(n, x, cart.ground + 0.035, z);
        else this.skids.last[n] = null;
        const color = cart.leafy ? 0xd8571f : cart.verge ? 0x9a9450 : [0xe9d8b8, 0xffd052, 0xff7040][cart.level];
        const often = cart.leafy || cart.verge || sliding ? 32 : 0;
        if (!cart.air && cart.speed > 4 && Math.random() < often * dt) this.puff(x, cart.y + 0.12, z, { color, big: cart.leafy ? 0.3 : 0.5 + cart.level * 0.12, life: 0.5, vx: cart.vx * 0.25, vz: cart.vz * 0.25, up: cart.leafy ? 3 : 0.9, fall: cart.leafy ? 6 : 0 });
      }
      // The loaf steams, thickly at the start and thinly when it has cooled.
      if (Math.random() < dt * 10 * (cart.warm ?? 1)) this.puff(cart.x - fx * 0.7, cart.y + 1.35, cart.z - fz * 0.7, { color: 0xffffff, big: 0.26, life: 0.7, up: 1.1, side: 0.3, vx: cart.vx * 0.7, vz: cart.vz * 0.7 });
      if (Math.random() < dt * 4) this.puff(...this.chimney, { color: 0xffffff, big: 1.6, life: 2.6, up: 1.8, side: 0.8, vx: 0.8 });
      this.movePuffs(dt);
    }

    this.ghost.visible = !!ghost;
    if (ghost) {
      this.ghost.position.set(ghost.x, ghost.y, ghost.z);
      this.ghost.rotation.set(-0.12, -ghost.a, 0, 'YXZ');
      this.ghost.userData.pose({ rolled: this.rolled, t, wind: 0.8 });
      // It fades when it is close, so that it does not hide the road.
      this.ghostPaint.opacity = limit((Math.hypot(ghost.x - cart.x, ghost.z - cart.z) - 1.8) / 9, 0, 0.46);
    }

    // The camera follows where the cart is going rather than where it points, so that a slide can be seen.
    const tallView = this.w / this.h < 0.8;
    const going = cart.speed > 2 ? Math.atan2(cart.vx, -cart.vz) : cart.a;
    const want = going + limit(wrap(cart.a - going), -1, 1) * 0.3 + cart.turn * 0.1;
    this.eye = this.eye === null ? want : this.eye + wrap(want - this.eye) * (1 - Math.exp(-5.5 * dt));
    let [angle, back, up, ahead] = [this.eye, tallView ? 8.6 : 7, tallView ? 4.6 : 3.3, 7];
    if (view === 'tour') [angle, back, up, ahead] = [this.eye + 0.55 + Math.sin(t * 0.11) * 0.5, 13, 5.5, 2];
    if (view === 'end') [angle, back, up, ahead] = [this.eye + 2.6 + (this.still ? 0 : Math.sin(t * 0.2) * 0.3), 6.5, 2.6, 0];
    const [sx, sz] = [Math.sin(angle), -Math.cos(angle)];
    this.shake = Math.max(0, this.shake - dt * 2.6);
    const jolt = this.still ? 0 : this.shake * 0.35;
    const cx = cart.x - sx * back, cz = cart.z - sz * back;
    const floor = this.read(this.map.high, cx, cz) + 1.6;
    camera.position.set(cx + Math.sin(t * 47) * jolt, Math.max(cart.y + up, floor) + Math.sin(t * 59) * jolt, cz);
    camera.lookAt(this.v.set(cart.x + sx * ahead, cart.y + (view === 'chase' ? 0.7 : 1), cart.z + sz * ahead));
    const open = (tallView ? 74 : 60) + (view === 'chase' && !this.still ? fast * fast * 13 : 0);
    camera.fov = dt ? nearer(camera.fov, open, 5, dt) : open;
    camera.aspect = this.w / this.h;
    // Menus cover part of the view, so the cart is moved into the rest.
    if (this.inset.left || this.inset.bottom) camera.setViewOffset(this.w, this.h, -this.inset.left / 2, this.inset.bottom / 2, this.w, this.h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    this.dome.position.copy(camera.position);
    this.far.position.set(camera.position.x, camera.position.y, camera.position.z);
    // The sun's shadow covers only what is near. It moves in steps, so that edges do not swim.
    const step = 4, ax = Math.round((cart.x + sx * 26) / step) * step, az = Math.round((cart.z + sz * 26) / step) * step;
    this.sun.target.position.set(ax, cart.y, az);
    this.sun.position.set(ax + this.look.at[0] * 90, cart.y + this.look.at[1] * 90, az + this.look.at[2] * 90);
    this.renderer.render(this.scene, camera);
  }
}
