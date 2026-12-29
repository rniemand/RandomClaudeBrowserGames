// Well Preserved: the 3D picture (`World`). It reads a Sim and never changes it.
// Cell (x, y) of the garden stands at x, z = y. The grid is always square to the screen, so belts can be drawn with a finger.

const LOOKS = {
  summer: { grass: ['#8ccf62', '#82c65a'], path: '#e8cf9a', edge: '#c9a86a', out: 0x5c9c49, soil: 0x9a6b45, flowers: [0xffffff, 0xffb3c8, 0xfff08a], tree: 'tree', mist: 0xe9e4f5 },
  brick: { grass: ['#a5cf6b', '#9ac562'], path: '#ecc9a4', edge: '#c98e63', out: 0xa65a42, soil: 0x8a4a38, flowers: [0xff8f6b, 0xffffff, 0xffd35c], tree: 'tree', mist: 0xf1e2e0 },
  water: { grass: ['#79c98d', '#6fc085'], path: '#e6dbb0', edge: '#b9ab78', out: 0x3f8f8a, soil: 0x6f7d62, flowers: [0xc7b0ff, 0xffffff, 0x9fe0ff], tree: 'tree', mist: 0xdcecf5 },
  autumn: { grass: ['#d9b25a', '#d0a851'], path: '#f0dcb4', edge: '#b98650', out: 0xa8703a, soil: 0x7e4f34, flowers: [0xe8623a, 0xffe08a, 0xc9402f], tree: 'tree', leaf: 0xe88a3a, mist: 0xf3e6dc },
  frost: { grass: ['#dbe9f2', '#d0e0ec'], path: '#b9c8da', edge: '#8fa4bd', out: 0x8fa9c4, soil: 0x7a8ba6, flowers: [0xffffff, 0xaecbff, 0xe9f4ff], tree: 'fir', mist: 0xd2d6ee },
};
const TILT = 0.98; // how far down the camera looks, in radians
const WIDE = 0.56; // of a belt
const BRIDGE = 0.36; // how high a belt that crosses another goes
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const TURN = [-Math.PI / 2, Math.PI, Math.PI / 2, 0]; // turns something that points up the screen into a direction

// Many copies of one shape, drawn in one go. Fill it with add() between start() and end().
class Crowd {
  constructor(scene, geometry, material, most, shadow = false) {
    this.mesh = new THREE.InstancedMesh(geometry, material, most);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.count = 0;
    this.most = most;
    this.n = 0;
    scene.add(this.mesh);
  }
  start() { this.n = 0; }
  add(x, y, z, turn = 0, sx = 1, sy = sx, sz = sx, color = null, tip = 0, roll = 0) {
    if (this.n >= this.most) return;
    const o = Crowd.dummy;
    o.position.set(x, y, z);
    o.rotation.set(tip, turn, roll, 'YXZ');
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    this.mesh.setMatrixAt(this.n, o.matrix);
    if (color !== null) this.mesh.setColorAt(this.n, color.isColor ? color : Crowd.color.set(color));
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
Crowd.dummy = new THREE.Object3D();
Crowd.color = new THREE.Color();

const canvasTexture = (w, h, draw) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // Only what stands still casts a real shadow.
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xb9a58a, 1.7);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.bright = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.plain = new THREE.MeshBasicMaterial();
    this.matt = new THREE.MeshLambertMaterial();
    this.land = new THREE.Group();
    this.scene.add(this.land);
    this.shapes = new Map();
    this.look = { x: 0, z: 0, far: 20 }; // where the camera looks, and from how far
    this.cover = 100; // pixels at the bottom that the dock and panel hide
    this.time = 0;
    this.slow = 0;
    this.sharp = Math.min(window.devicePixelRatio || 1, 2);
    this.size = { w: 1, h: 1 };
    this.night = 0;
    this.ray = new THREE.Raycaster();
    this.flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.spotVector = new THREE.Vector3();

    // ---- things that move, drawn anew every frame ----
    const s = this.scene, crowd = (g, m, most, shadow) => new Crowd(s, g, m, most, shadow);
    this.jars = crowd(JAR(), this.solid, 900);
    this.lids = crowd(JAR_LID(), this.solid, 900);
    this.fruit = crowd(LUMP, this.matt, 700);
    this.pests = {};
    for (const k of Object.keys(PEST_MODELS)) this.pests[k] = crowd(PEST_MODELS[k](), this.solid, k === 'aphid' ? 320 : 160);
    this.blobs = crowd(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c1430, transparent: true, opacity: 0.24, depthWrite: false }), 420);
    this.bars = crowd(BOX, this.plain, 420);
    this.bits = crowd(PEBBLE, this.matt, 420);
    this.bitList = [];
    this.splats = crowd(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 90);
    this.splatList = [];
    this.warn = crowd(join([part(SPIKE, 0xffffff, [0, 0.3, 0], [0.07, 0.3, 0.07], [Math.PI, 0, 0]), part(BALL, 0xffffff, [0, 0.06, 0], [0.055])]), this.plain, 90);
    this.arrows = crowd(this.arrowShape(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthTest: false }), 160);
    this.arrows.mesh.renderOrder = 5;
    this.heads = {};
    for (const k of ['glove', 'paddle', 'blade', 'slingerHead', 'ladleHead', 'sprinklerHead']) this.heads[k] = crowd(THING_MODELS[k](), this.solid, 160);
    this.soup = crowd(LID, this.matt, 160);
    this.eyes = crowd(nestEyes(), this.bright, 4);
    this.mist = crowd(LUMP, this.matt, 900);
    this.mistLeft = [];
    this.glows = crowd(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      map: canvasTexture(64, 64, (g, w) => {
        const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        r.addColorStop(0, '#ffb75a');
        r.addColorStop(1, '#000');
        g.fillStyle = r;
        g.fillRect(0, 0, w, w);
      }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0,
    }), 60);

    // ---- belts ----
    this.rubber = canvasTexture(64, 64, (g, w) => {
      g.fillStyle = '#7b5a45';
      g.fillRect(0, 0, w, w);
      g.fillStyle = '#8d6a52';
      g.fillRect(0, 6, w, 20);
      g.fillRect(0, 38, w, 20);
      g.strokeStyle = '#f3dcae';
      g.lineWidth = 6;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(18, 42);
      g.lineTo(32, 26);
      g.lineTo(46, 42);
      g.stroke();
    });
    this.rubber.wrapS = this.rubber.wrapT = THREE.RepeatWrapping;
    const half = new THREE.PlaneGeometry(WIDE, 0.5).rotateX(-Math.PI / 2);
    this.beltTops = new Crowd(s, half, new THREE.MeshLambertMaterial({ map: this.rubber }), 1800);
    this.beltTops.mesh.receiveShadow = true;
    this.beltSides = new Crowd(s, join([part(BOX, 0x6a4632, [-WIDE / 2 - 0.03, 0.02, 0], [0.07, 0.13, 0.5]), part(BOX, 0x6a4632, [WIDE / 2 + 0.03, 0.02, 0], [0.07, 0.13, 0.5])]), this.solid, 1800, true);
    this.beltMids = new Crowd(s, new THREE.BoxGeometry(WIDE + 0.12, 0.1, WIDE + 0.12), new THREE.MeshLambertMaterial({ color: 0x7b5a45 }), 900, true);

    // ---- marks on the ground ----
    const mark = (g, opacity) => {
      const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }));
      m.visible = false;
      m.renderOrder = 3;
      s.add(m);
      return m;
    };
    this.disc = mark(new THREE.CircleGeometry(1, 56), 0.17);
    this.ring = mark(new THREE.RingGeometry(0.975, 1, 64), 0.9);
    this.square = mark(new THREE.RingGeometry(0.62, 0.72, 4, 1, Math.PI / 4), 0.95);
    this.cross = [mark(new THREE.PlaneGeometry(1, 0.06), 0.28), mark(new THREE.PlaneGeometry(0.06, 1), 0.28)];
    this.hints = crowd(new THREE.RingGeometry(0.4, 0.49, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false }), 80);
    this.ghost = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72 }));
    this.ghost.visible = false;
    s.add(this.ghost);
    this.statics = new Map();
  }
  arrowShape() {
    const s = new THREE.Shape();
    s.moveTo(0, 0.3).lineTo(0.27, 0.02).lineTo(0.1, 0.02).lineTo(0.1, -0.28).lineTo(-0.1, -0.28).lineTo(-0.1, 0.02).lineTo(-0.27, 0.02).lineTo(0, 0.3);
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  }
  shape(key, make) {
    if (!this.shapes.has(key)) this.shapes.set(key, make());
    return this.shapes.get(key);
  }
  model(k, level = 0) { return this.shape(`${k} ${level}`, () => THING_MODELS[k](level)); }

  // ---------------------------------------------------------------- the garden

  // Sets out a new garden.
  enter(sim) {
    this.sim = sim;
    const look = LOOKS[sim.garden.look];
    this.colors = look;
    for (const m of [...this.land.children]) {
      this.land.remove(m);
      if (m.userData.own) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    }
    for (const c of this.statics.values()) { this.scene.remove(c.mesh); c.mesh.dispose(); }
    this.statics.clear();
    this.bitList.length = this.splatList.length = 0;
    const { w, h } = sim, own = (g, m, at, shadow) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(...at);
      mesh.receiveShadow = shadow;
      mesh.userData.own = true;
      this.land.add(mesh);
      return mesh;
    };
    const map = canvasTexture(w * 64, h * 64, g => this.paintGround(g, sim, look));
    own(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map }), [(w - 1) / 2, 0, (h - 1) / 2], true);
    own(new THREE.BoxGeometry(w + 0.5, 0.6, h + 0.5), new THREE.MeshLambertMaterial({ color: look.soil }), [(w - 1) / 2, -0.32, (h - 1) / 2], false);
    own(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: look.out }), [w / 2, -0.6, h / 2], false);

    // What never changes.
    const still = (key, make, most, shadow = true) => {
      const c = new Crowd(this.scene, this.shape(key, make), this.solid, most, shadow);
      c.mesh.receiveShadow = true;
      this.statics.set(`land ${key}`, c);
      return c;
    };
    const r = seeded(sim.seed + 7), tufts = still('tuft', LAND.tuft, 240, false), flowers = still('flower', LAND.flower, 160, false), lilies = still('lily', LAND.lily, 40, false), posts = still('post', LAND.post, 120);
    this.woods = [];
    const tint = look.leaf ? new THREE.Color(look.leaf).multiplyScalar(1.5) : new THREE.Color(1, 1, 1);
    for (let i = 0; i < sim.size; i++) {
      const x = i % w, z = Math.floor(i / w), ground = sim.ground[i];
      if (ground === 'tree') this.woods.push([look.tree, i, [x + r(-0.08, 0.08), 0, z + r(-0.08, 0.08), r(0, 6), r(0.85, 1.05), r(0.85, 1.1), undefined, tint]]);
      else if (ground === 'rock') this.woods.push(['rock', i, [x, 0, z, r(0, 6), r(1, 1.25)]]);
      else if (ground === 'water' && r(0, 1) < 0.5) lilies.add(x + r(-0.2, 0.2), 0.01, z + r(-0.2, 0.2), r(0, 6));
      else if (ground === 'grass' && !sim.bush[i]) {
        if (r(0, 1) < 0.4) tufts.add(x + r(-0.4, 0.4), 0, z + r(-0.4, 0.4), 0, r(0.7, 1.2), undefined, undefined, look.tree === 'fir' ? 0xd8ffff : look.leaf ? 0xffe0a0 : 0xffffff);
        if (r(0, 1) < 0.22) flowers.add(x + r(-0.42, 0.42), 0, z + r(-0.42, 0.42), r(0, 6), r(0.8, 1.3), undefined, undefined, look.flowers[Math.floor(r(0, 3))]);
      }
    }
    for (let x = 0; x < w; x++) for (const z of [-0.72, h - 0.28]) posts.add(x - 0.5, 0, z);
    for (let z = 0; z < h; z++) for (const x of [-0.72, w - 0.28]) posts.add(x, 0, z + 0.5, Math.PI / 2);
    for (const c of [tufts, flowers, lilies, posts]) c.end();

    this.mistLeft = sim.hidden.map(on => (on ? 1 : 0));
    this.mistSpots = sim.hidden.map(() => ({ x: r(-0.16, 0.16), z: r(-0.16, 0.16), s: r(0.76, 0.95), a: r(0, 6), y: r(0.2, 0.42) }));
    this.mist.mesh.material = this.shape(`mist ${look.mist}`, () => new THREE.MeshLambertMaterial({ color: look.mist, emissive: look.mist, emissiveIntensity: 0.16 }));

    const { shadow } = this.sun, reach = Math.hypot(w, h) / 2 + 1;
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 80 });
    shadow.camera.updateProjectionMatrix();
    this.sun.target.position.set(w / 2, 0, h / 2);
    this.sun.position.set(w / 2 - 9, 24, h / 2 + 7);
    this.sun.target.updateMatrixWorld();
    this.layout = -1;
    this.dirty = true;
    this.home();
  }
  paintGround(g, sim, look) {
    const S = 64, { w, h } = sim, r = seeded(sim.seed + 3);
    for (let i = 0; i < sim.size; i++) {
      const x = i % w, y = Math.floor(i / w);
      g.fillStyle = look.grass[(x + y) % 2];
      g.fillRect(x * S, y * S, S, S);
    }
    g.globalAlpha = 0.07;
    for (let n = 0; n < w * h * 2; n++) {
      g.fillStyle = n % 2 ? '#fff' : '#1f3a20';
      g.beginPath();
      g.ellipse(r(0, w * S), r(0, h * S), r(6, 26), r(4, 14), r(0, 3), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    // Paths, wider first in the edge colour.
    g.lineCap = g.lineJoin = 'round';
    for (const [color, wide] of [[look.edge, 0.82], [look.path, 0.66]]) {
      g.strokeStyle = color;
      g.lineWidth = wide * S;
      for (const road of sim.roads) {
        g.beginPath();
        road.forEach(([x, y], n) => (n ? g.lineTo((x + 0.5) * S, (y + 0.5) * S) : g.moveTo((x + 0.5) * S, (y + 0.5) * S)));
        const [x, y] = road.at(-1);
        g.lineTo((x + 0.5 + Math.sign(sim.home.x + 0.5 - x) * 0.6) * S, (y + 0.5) * S);
        g.stroke();
      }
    }
    g.fillStyle = look.edge;
    for (const road of sim.roads) for (const [x, y] of road) for (let n = 0; n < 3; n++) { g.beginPath(); g.ellipse((x + 0.5) * S + r(-19, 19), (y + 0.5) * S + r(-19, 19), r(2, 4), r(1.5, 3), 0, 0, 7); g.fill(); }
    // Ponds: neighbouring cells flow together.
    for (const [color, grow] of [['#d9cf9c', 0.56], ['#4fa8cf', 0.46], ['#6cc3e0', 0.34]]) {
      g.fillStyle = color;
      for (let i = 0; i < sim.size; i++) {
        if (sim.ground[i] !== 'water') continue;
        const x = i % w, y = Math.floor(i / w), cx = (x + 0.5) * S, cy = (y + 0.5) * S, k = grow * S;
        g.beginPath();
        g.arc(cx, cy, k, 0, 7);
        g.fill();
        if (x + 1 < w && sim.ground[i + 1] === 'water') g.fillRect(cx, cy - k, S, k * 2);
        if (y + 1 < h && sim.ground[i + w] === 'water') g.fillRect(cx - k, cy, k * 2, S);
        if (x + 1 < w && y + 1 < h && [i + 1, i + w, i + w + 1].every(j => sim.ground[j] === 'water')) g.fillRect(cx, cy, S, S);
      }
    }
  }
  // Draws what stands still again, after building.
  refresh() {
    const { sim } = this, w = sim.w, sets = new Map();
    const add = (key, make, ...at) => {
      if (!this.statics.has(key)) {
        const c = new Crowd(this.scene, make(), key.includes('flame') ? this.bright : this.solid, 170, true);
        c.mesh.receiveShadow = true;
        this.statics.set(key, c);
      }
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(at);
    };
    // What the mist hides is not drawn, or it would stick out.
    for (const [k, i, at] of this.woods) if (!sim.hidden[i]) add(k, () => this.shape(k, LAND[k]), ...at);
    for (let i = 0; i < sim.size; i++) {
      if (!sim.bush[i] || sim.hidden[i] || sim.belts[i] || (sim.at[i] && sim.at[i].k !== 'picker')) continue;
      const kind = sim.bush[i], held = sim.at[i] ? 0.86 : 1;
      add(`bush ${kind}`, () => this.shape(`bush ${kind}`, () => bushModel(kind)), i % w, 0, Math.floor(i / w), (i * 1.7) % 6, held);
    }
    for (const i of sim.tins) add('tin', () => this.shape('tin', LAND.tin), i % w, 0, Math.floor(i / w), 0.4, 1);
    add('stall 0', () => this.model('stall'), sim.home.x + 0.5, 0, sim.home.y + 0.5);
    for (const n of sim.hives) if (n.hp > 0) add('nest 0', () => this.model('nest'), n.x + 0.5, 0, n.y + 0.5, 0, 0.98);
    for (const b of sim.things) {
      add(`${b.k} ${b.level}`, () => this.model(b.k, b.level), b.x, 0, b.y);
      if (b.k === 'lantern') add('flame', () => this.shape('flame', flame), b.x, 0, b.y);
    }
    for (const [key, c] of this.statics) {
      if (key.startsWith('land')) continue;
      c.start();
      for (const at of sets.get(key) ?? []) c.add(...at);
      c.end();
    }
    this.drawBelts();
    this.layout = sim.layout;
    this.dirty = false;
    this.renderer.shadowMap.needsUpdate = true;
  }
  drawBelts() {
    const { sim } = this, { beltTops, beltSides, beltMids } = this, w = sim.w;
    for (const c of [beltTops, beltSides, beltMids]) c.start();
    const steep = Math.atan2(BRIDGE, 0.5), long = Math.hypot(BRIDGE, 0.5) / 0.5;
    for (let i = 0; i < sim.size; i++) {
      const cell = sim.belts[i];
      if (!cell) continue;
      const x = i % w, z = Math.floor(i / w), feeds = sim.feeds(i);
      let layer = 0;
      cell.forEach((lane, n) => {
        const piece = (d, side) => {
          // side -1 is the way in, 1 the way out.
          const [dx, dz] = DIRS[d], up = n ? BRIDGE / 2 : 0, tip = n ? -steep * side : 0;
          const y = 0.1 + up + layer++ * 0.003, k = n ? long : 1;
          beltTops.add(x + dx * 0.25 * side, y + 0.012, z + dz * 0.25 * side, TURN[d], 1, 1, k, null, tip);
          beltSides.add(x + dx * 0.25 * side, y - 0.01, z + dz * 0.25 * side, TURN[d], 1, 1, k, null, tip);
        };
        const ins = cell.length === 2 ? [lane.outs[0]] : feeds.length ? feeds : [];
        for (const d of ins) if (cell.length === 2 || !lane.outs.includes(back(d))) piece(d, -1);
        for (const d of lane.outs) piece(d, 1);
        if (!n) beltMids.add(x, 0.05, z);
      });
    }
    for (const c of [beltTops, beltSides, beltMids]) c.end();
  }

  // ---------------------------------------------------------------- the camera

  resize(w, h) {
    this.size = { w, h };
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.sim) this.hold();
  }
  // From how far the camera shows this many cells from left to right.
  farFor(cells) { return cells / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect); }
  get cells() { return this.look.far * 2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect; }
  // Shows the stall and the land around it, with cells big enough for a finger.
  home() {
    const { sim } = this, { w } = this.size;
    const cells = clamp(w / 62, 6.6, Math.min(17, sim.w + 1));
    const left = sim.home.x < sim.w / 2;
    this.look.far = this.farFor(cells);
    this.look.x = sim.home.x + 0.5 + (left ? 1 : -1) * Math.max(0, cells / 2 - 3);
    this.look.z = sim.home.y + 0.8;
    this.hold();
  }
  // Keeps the garden in view.
  hold() {
    const { look, sim } = this, most = Math.max(this.farFor(sim.w + 2), (sim.h + 5) / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * 1.05));
    look.far = clamp(look.far, this.farFor(Math.max(4.5, this.size.w / 130)), most);
    const cells = this.cells, side = Math.max(0, sim.w / 2 - cells / 2 + 1.5);
    look.x = clamp(look.x, (sim.w - 1) / 2 - side, (sim.w - 1) / 2 + side);
    const deep = (cells / this.camera.aspect) / Math.sin(TILT), end = Math.max(0, sim.h / 2 - deep / 2 + 2.6);
    look.z = clamp(look.z, (sim.h - 1) / 2 - end, (sim.h - 1) / 2 + end + 0.4 + (this.cover / this.size.w) * cells);
    this.camera.position.set(look.x, Math.sin(TILT) * look.far, look.z + Math.cos(TILT) * look.far);
    this.camera.lookAt(look.x, 0, look.z);
    this.camera.updateMatrixWorld();
  }
  // Where a place on the screen is on the ground.
  ground(px, py) {
    this.ray.setFromCamera(this.spotVector.set((px / this.size.w) * 2 - 1, 1 - (py / this.size.h) * 2, 0), this.camera);
    const at = this.ray.ray.intersectPlane(this.flat, new THREE.Vector3());
    return at ? { x: at.x, z: at.z } : { x: -99, z: -99 };
  }
  cell(px, py) {
    const { x, z } = this.ground(px, py), cx = Math.round(x), cy = Math.round(z);
    return cx < 0 || cy < 0 || cx >= this.sim.w || cy >= this.sim.h ? -1 : cx + cy * this.sim.w;
  }
  // Moves the ground along with a finger, and zooms around it.
  drag(from, to, zoom = 1) {
    const a = this.ground(...from);
    this.look.far /= zoom;
    this.hold();
    const b = this.ground(...to);
    if (Math.abs(a.x - b.x) > 40 || Math.abs(a.z - b.z) > 40) return;
    this.look.x += a.x - b.x;
    this.look.z += a.z - b.z;
    this.hold();
  }
  screen(x, y, z) {
    const v = this.spotVector.set(x, y, z).project(this.camera);
    return [((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h];
  }

  // ---------------------------------------------------------------- effects

  puff(x, y, z, n, { color = 0xffffff, speed = 1.6, up = 1.6, size = 0.08, life = 0.5, spread = 0.1, fall = 5 } = {}) {
    for (let i = 0; i < n && this.bitList.length < 400; i++) {
      const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.7);
      this.bitList.push({ x: x + Math.cos(a) * spread, y, z: z + Math.sin(a) * spread, vx: Math.cos(a) * s, vy: up * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * s, life, whole: life * (0.8 + Math.random() * 0.5), size: size * (0.6 + Math.random() * 0.8), color: new THREE.Color(color), fall });
    }
  }
  splat(x, z, color, size = 0.28) {
    if (this.splatList.length > 80) this.splatList.shift();
    this.splatList.push({ x, z, size, color: new THREE.Color(color), life: 2.2 });
  }
  moveBits(dt) {
    this.bits.start();
    for (const b of this.bitList) {
      b.life -= dt;
      b.vy -= b.fall * dt;
      b.x += b.vx * dt;
      b.y = Math.max(0.03, b.y + b.vy * dt);
      b.z += b.vz * dt;
      if (b.life > 0) this.bits.add(b.x, b.y, b.z, b.life * 5, b.size * Math.min(1, (b.life / b.whole) * 1.6), undefined, undefined, b.color);
    }
    this.bitList = this.bitList.filter(b => b.life > 0);
    this.bits.end();
    this.splats.start();
    for (const s of this.splatList) {
      s.life -= dt;
      if (s.life > 0) this.splats.add(s.x, 0.02, s.z, s.x * 9, s.size * Math.min(1, s.life * 1.5), 1, s.size * 0.8 * Math.min(1, s.life * 1.5), s.color);
    }
    this.splatList = this.splatList.filter(s => s.life > 0);
    this.splats.end();
  }

  // ---------------------------------------------------------------- every frame

  // Something a belt carries, or a tower throws.
  goods(k, x, y, z, spin = 0, size = 1) {
    const item = ITEMS[k];
    if (item.step) {
      this.jars.add(x, y, z, spin, size, undefined, undefined, tintOf(k), 0, spin);
      this.lids.add(x, y, z, spin, size, undefined, undefined, lidOf(k), 0, spin);
    } else {
      const [a, b, c] = FRUIT_LOOK[k];
      this.fruit.add(x, y + 0.1, z, spin + x * 2, a * size, b * size, c * size, FRUIT[k].color);
    }
  }
  draw(dt, playing, speed = 1) {
    const { sim } = this;
    this.time += dt;
    const t = this.time;
    if (this.layout !== sim.layout || this.dirty) this.refresh();

    // Light: day, a short dusk, night and a short dawn.
    const into = sim.time - DAY, dark = sim.boss && sim.dark ? 1 : into > 0 ? clamp(into / 4, 0, 1) * clamp((NIGHT - into) / 4, 0, 1) : clamp((sim.time - DAY + 5) / 5, 0, 1) * 0.25;
    this.night += (dark - this.night) * Math.min(1, dt * 2.5);
    const n = this.night, mix = (c, day, night) => c.set(day).lerp(Crowd.color.set(night), n);
    mix(this.hemi.color, 0xffffff, 0x8ea2ff);
    mix(this.hemi.groundColor, 0xb9a58a, 0x6a6aa6);
    this.hemi.intensity = 1.75 - n * 0.25;
    mix(this.sun.color, 0xfff1d6, 0xaab8ff);
    this.sun.intensity = 2.2 - n * 1.15;
    this.scene.background ??= new THREE.Color();
    mix(this.scene.background, this.colors.out, 0x1b2448);

    // ---- belts and what is on them ----
    if (playing) this.rubber.offset.y = (this.rubber.offset.y - sim.beltSpeed * dt * speed * 2) % 1;
    for (const c of [this.jars, this.lids, this.fruit]) c.start();
    for (const [i, lane] of sim.lanes) {
      const x = i % sim.w, z = Math.floor(i / sim.w), high = sim.belts[i]?.[1] === lane;
      for (const item of lane.items) {
        const first = item.t < 0.5, d = first ? item.from : item.to ?? item.from, k = item.t - 0.5;
        this.goods(item.k, x + DIRS[d][0] * k, 0.12 + (high ? BRIDGE * (1 - Math.abs(k) * 2) : 0), z + DIRS[d][1] * k);
      }
    }

    // ---- machines ----
    for (const k in this.heads) this.heads[k].start();
    this.warn.start();
    this.soup.start();
    this.glows.start();
    for (const b of sim.things) {
      const live = playing ? t : 0;
      if (b.out && !b.to.length) this.warn.add(b.x, 0.95 + Math.sin(t * 4) * 0.05, b.y, 0, 1.15, undefined, undefined, 0xffb020);
      if (b.k === 'picker') {
        const busy = b.out.length < 2, dip = busy ? Math.sin(b.work * Math.PI) : 0;
        this.heads.glove.add(b.x + Math.sin(b.x * 3 + t * 0) * 0.02, 0.62 - dip * 0.24, b.y, dip * 1.2, 0.95);
        if (b.out.length) this.goods(b.fruit, b.x, 0.67, b.y, 0, 1.05);
      } else if (b.k === 'pan') {
        const cooks = b.doing ?? Object.keys(b.stock).find(k => b.stock[k]);
        if (cooks) this.soup.add(b.x, 0.583, b.y, 0, 0.31, 0.025, 0.31, tintOf(cooks));
        this.heads.paddle.add(b.x, 0.42, b.y, b.doing ? b.work * 6.283 : 0.6);
        if (b.doing && playing && Math.random() < dt * 3) this.puff(b.x, 0.7, b.y, 1, { color: 0xffffff, speed: 0.15, up: 0.9, size: 0.1, life: 0.9, fall: -0.2 });
      } else if (b.k === 'blender') this.heads.blade.add(b.x, 0.62, b.y, b.doing ? live * 14 : 0.4);
      else if (b.k === 'lantern') this.glows.add(b.x, 0.04, b.y, 0, 7, 1, 7);
      else {
        const kick = clamp(b.wait * sim.rate(b), 0, 1);
        if (b.k === 'slinger') this.heads.slingerHead.add(b.x - Math.cos(b.aim) * kick * 0.07, 0.52, b.y - Math.sin(b.aim) * kick * 0.07, -b.aim);
        else if (b.k === 'ladle') this.heads.ladleHead.add(b.x, 0.6, b.y, -b.aim, 1, undefined, undefined, null, 0, -Math.max(0, kick - 0.45) * 2.2);
        else this.heads.sprinklerHead.add(b.x, 0.52, b.y, b.wait > 0 ? live * 9 : live * 0.8);
        if (!b.load.length) this.warn.add(b.x, 0.98 + Math.sin(t * 4) * 0.05, b.y, 0, 1.15, undefined, undefined, 0xff3b30);
        else this.goods(b.load[0].k, b.x, b.k === 'slinger' ? 0.62 : 0.56, b.y, 0, 0.62);
      }
    }
    this.glows.add(sim.home.x + 0.5, 0.04, sim.home.y + 0.7, 0, 6.5, 1, 6.5);
    this.glows.end();
    this.glows.mesh.material.opacity = n * 0.3;
    for (const k in this.heads) this.heads[k].end();
    this.warn.end();
    this.soup.end();

    // ---- the stall's shelf and the nests ----
    const { home } = sim;
    for (let j = 0; j < Math.min(20, sim.shelf); j++) this.goods(Object.keys(FRUIT)[(j * 7) % 3].toUpperCase(), home.x + 0.5 - 0.72 + (j % 10) * 0.16, j < 10 ? 1.03 : 0.65, home.y - 0.05, 0, 0.62);
    this.eyes.start();
    for (const h of sim.hives) if (h.hp > 0 && Math.sin(t * 1.3) > -0.96) this.eyes.add(h.x + 0.5, 0, h.y + 0.5);
    this.eyes.end();

    // ---- pests ----
    for (const k in this.pests) this.pests[k].start();
    this.blobs.start();
    this.bars.start();
    for (const p of sim.pests) this.drawPest(p, playing ? t : 0);
    for (const k in this.pests) this.pests[k].end();
    for (const h of sim.hives) if (h.hp > 0 && h.hp < h.max && !sim.hidden[h.x + h.y * sim.w]) this.bar(h.x + 0.5, 2.3, h.y + 0.5, 1.6, h.hp / h.max, 0xff7a4d);
    this.bars.end();

    // ---- shots ----
    for (const s of sim.shots) {
      const k = clamp(s.t / s.length, 0, 1), high = s.lob ? 1.7 : 0.35;
      this.goods(s.item, s.x + (s.tx - s.x) * k, 0.62 - 0.45 * k + Math.sin(k * Math.PI) * high, s.y + (s.ty - s.y) * k, s.t * 11, 0.95);
    }
    for (const c of [this.jars, this.lids, this.fruit]) c.end();
    this.blobs.end();
    this.moveBits(dt);
    this.drawMist(dt);
    this.renderer.render(this.scene, this.camera);
  }
  drawPest(p, t) {
    const boss = BOSS_LOOK[p.k], k = boss ? boss[0] : p.k, size = boss ? boss[1] : 1.25;
    const color = Crowd.color.setRGB(1, 1, 1);
    if (p.burnT > 0) color.setRGB(1.35, 0.72, 0.5);
    else if (p.slowT > 0) color.setRGB(1.1, 0.6, 0.85);
    else if (p.zest > 0) color.setRGB(1.2, 1.15, 0.5);
    const beat = Math.sin(t * PESTS[p.k].speed * 14 + p.side * 40 + p.d * 2), y = p.fly ? 0.95 + Math.sin(t * 3 + p.side * 30) * 0.08 : 0;
    const long = p.fly ? 1 : 1 + beat * 0.07;
    this.pests[k].add(p.x, y, p.y, -p.a, size * long, size * (p.fly ? 1 : 1 - beat * 0.05), size, color);
    if (p.fly) this.pests.wings.add(p.x, y, p.y, -p.a, size, size * (0.4 + Math.abs(Math.sin(t * 34)) * 1.1), size);
    if (boss) this.pests.crown.add(p.x + Math.cos(p.a) * boss[2][0] * size, y + boss[2][1] * size, p.y + Math.sin(p.a) * boss[2][0] * size, 0, size * 0.75);
    this.blobs.add(p.x, 0.03, p.y, 0, 0.24 * size * (k === 'aphid' ? 0.5 : 1), 1, 0.17 * size * (k === 'aphid' ? 0.5 : 1));
    if (p.hp < p.max && (boss || !this.sim.hidden[Math.round(p.x) + Math.round(p.y) * this.sim.w])) this.bar(p.x, y + (boss ? 0.62 * size : 0.62), p.y, boss ? 1.3 : k === 'aphid' ? 0.28 : 0.5, p.hp / p.max, boss ? 0xff5a7a : 0x7be07b);
  }
  bar(x, y, z, wide, part, color) {
    this.bars.add(x, y, z, 0, wide + 0.06, 0.12, 0.02, 0x2b1a2a, -0.6);
    this.bars.add(x - (wide * (1 - part)) / 2, y + 0.012, z + 0.018, 0, Math.max(0.001, wide * part), 0.07, 0.02, color, -0.6);
  }
  drawMist(dt) {
    const { sim } = this;
    this.mist.start();
    for (let i = 0; i < sim.size; i++) {
      if (!sim.hidden[i] && this.mistLeft[i] > 0) this.mistLeft[i] = Math.max(0, this.mistLeft[i] - dt * 1.7);
      const left = this.mistLeft[i];
      if (left <= 0) continue;
      const m = this.mistSpots[i], s = m.s * left, puff = Math.sin(this.time * 0.6 + i * 1.3) * 0.05;
      this.mist.add((i % sim.w) + m.x, m.y + puff + (1 - left) * 0.7, Math.floor(i / sim.w) + m.z, m.a, s, s * 0.72, s);
    }
    this.mist.end();
  }

  // ---------------------------------------------------------------- marks

  // Shows where a new thing would go. `fits` colours it.
  showGhost(k, i, fits, reach) {
    const on = k !== null && i >= 0;
    this.ghost.visible = on;
    for (const c of this.cross) c.visible = on;
    if (!on) return this.showRange(null);
    const x = i % this.sim.w, z = Math.floor(i / this.sim.w);
    this.ghost.geometry = this.model(k);
    this.ghost.position.set(x, 0.02, z);
    this.ghost.material.emissive.set(fits ? 0x0a3a10 : 0x7a0a10);
    const color = fits ? 0xffffff : 0xff3b30, { w, h } = this.sim;
    this.cross[0].position.set((w - 1) / 2, 0.03, z);
    this.cross[0].scale.set(w, 1, 14);
    this.cross[1].position.set(x, 0.03, (h - 1) / 2);
    this.cross[1].scale.set(14, 1, h);
    for (const c of this.cross) { c.material.color.set(color); c.material.opacity = 0.16; }
    this.showRange({ x, z, reach, color, box: true });
  }
  showRange(at) {
    this.disc.visible = this.ring.visible = !!at?.reach;
    this.square.visible = !!at?.box;
    if (!at) return;
    for (const m of [this.disc, this.ring, this.square]) {
      m.position.set(at.x, 0.05, at.z);
      m.material.color.set(at.color ?? 0xffffff);
    }
    if (at.reach) {
      this.disc.scale.set(at.reach, 1, at.reach);
      this.ring.scale.set(at.reach, 1, at.reach);
    }
    const s = at.big ? 2 : 1;
    this.square.scale.set(s, 1, s);
  }
  // The belt being drawn, as arrows.
  showTrail(trail, fits) {
    this.arrows.start();
    for (let j = 1; j < (trail?.length ?? 0); j++) {
      const i = trail[j], d = this.sim.way(trail[j - 1], i), out = j < trail.length - 1 ? this.sim.way(i, trail[j + 1]) : d;
      const last = j === trail.length - 1, on = last && (this.sim.at[i] || this.sim.belts[i]);
      this.arrows.add(i % this.sim.w, 0.3, Math.floor(i / this.sim.w), TURN[out], on ? 1.5 : 1.15, 1, on ? 1.5 : 1.15, !fits ? 0xff3b30 : on ? 0xffd23f : 0xffffff);
    }
    this.arrows.end();
  }
  // Rings on cells to try, such as bushes for a picker.
  showHints(cells) {
    this.hints.start();
    const s = 1 + Math.sin(this.time * 5) * 0.09;
    for (const i of cells) this.hints.add(i % this.sim.w, 0.06, Math.floor(i / this.sim.w), 0, s);
    this.hints.end();
  }
  // Lowers the sharpness on a slow machine.
  pace(dt) {
    if (dt > 0.07 || dt <= 0) return; // The page is in the background, or something else held it up.
    this.slow = this.slow * 0.98 + dt * 0.02;
    if (this.slow > 0.024 && this.sharp > 1 && this.time > 4) {
      this.sharp = Math.max(1, this.sharp - 0.5);
      this.slow = 0;
      this.resize(this.size.w, this.size.h);
    }
  }
}

// Small pictures of models, for buttons. Each is made once.
const pictures = new Map();
let studio = null;
function picture(key, make, turn = [0.45, -0.6], size = 1.15) {
  if (pictures.has(key)) return pictures.get(key);
  if (!studio) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(144, 144, false);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2.3);
    sun.position.set(-2, 4, 4);
    scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc9a58a, 1.8));
    studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 0.1, 100), material: new THREE.MeshLambertMaterial({ vertexColors: true }) };
  }
  const { renderer, scene, camera, material } = studio, holder = new THREE.Group();
  holder.rotation.set(turn[0], turn[1], 0);
  for (const g of make()) holder.add(g.isObject3D ? g : new THREE.Mesh(g, material));
  scene.add(holder);
  const ball = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
  camera.position.copy(ball.center).add(new THREE.Vector3(0, 0, (ball.radius * 4.9) / size));
  camera.lookAt(ball.center);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  scene.remove(holder);
  pictures.set(key, url);
  return url;
}
const moved = (g, y) => { const m = g.clone(); m.translate(0, y, 0); return m; };
const thingPicture = (k, level = 0) => picture(`thing ${k} ${level}`, () => {
  const top = { slinger: ['slingerHead', 0.52], ladle: ['ladleHead', 0.6], sprinkler: ['sprinklerHead', 0.52], pan: ['paddle', 0.42], blender: ['blade', 0.62], picker: ['glove', 0.6] }[k];
  return [THING_MODELS[k](level), ...(top ? [moved(THING_MODELS[top[0]](), top[1])] : []), ...(k === 'lantern' ? [flame()] : [])];
}, [0.45, -0.6], 1.3);
const pestPicture = k => {
  const boss = BOSS_LOOK[k], base = boss ? boss[0] : k;
  return picture(`pest ${k}`, () => {
    const list = [PEST_MODELS[base]()];
    if (base === 'wasp') list.push(PEST_MODELS.wings());
    if (boss) { const c = PEST_MODELS.crown(); c.scale(0.75, 0.75, 0.75); c.translate(boss[2][0], boss[2][1], 0); list.push(c); }
    return list;
  }, [0.35, -0.6], 1.35);
};
const itemPicture = k => picture(`item ${k}`, () => {
  const mesh = (g, color, size) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, vertexColors: !size })); if (size) m.scale.set(...size); return m; };
  return ITEMS[k].step ? [mesh(JAR(), tintOf(k)), mesh(JAR_LID(), ITEMS[k].step > 1 ? lidOf(k) : 0xfff0d2)] : [mesh(LUMP, FRUIT[k].color, FRUIT_LOOK[k])];
}, [0.35, -0.4], 1.3);
const placePicture = k => picture(`place ${k}`, () => [k === 'nest' ? THING_MODELS.nest() : THING_MODELS.stall()], [0.4, -0.5], 1.3);
const bushPicture = k => picture(`bush ${k}`, () => [bushModel(k)], [0.35, -0.5], 1.3);
