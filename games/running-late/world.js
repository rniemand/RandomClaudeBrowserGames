// The 3D picture (`World`). It reads a Sim and never changes it.
// The front of the engine is always at x = 0 and the country slides past. x is along the line, z towards the viewer.

const LANE = [0, 5.2, 7, 8.8]; // How far from the line a lump lies, by its `z`.
const ARM = [-4.2, 1.5, 1.5];
const mixed = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const smooth = (low, high, v) => { const t = clamp((v - low) / (high - low), 0, 1); return t * t * (3 - 2 * t); };
const carX = i => -8.4 - (COLS * CELL.w) / 2 - i * CAR;
const roomAt = (car, floor, col) => [carX(car) + (col - (COLS - 1) / 2) * CELL.w, DECK_Y + floor * CELL.h, 0];

const SKY = {
  vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
  fragmentShader: `
    uniform float uAlt, uTime, uDim; uniform vec3 uHaze; uniform float uHazy; varying vec3 vDir;
    float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(vec3(i, 1.)), hash(vec3(i + vec2(1, 0), 1.)), f.x), mix(hash(vec3(i + vec2(0, 1), 1.)), hash(vec3(i + vec2(1, 1), 1.)), f.x), f.y); }
    void main() {
      vec3 d = normalize(vDir), s = normalize(vec3(cos(uAlt), sin(uAlt), -.62));
      float day = smoothstep(.02, .5, uAlt), lit = smoothstep(-.5, .05, uAlt), along = .5 + .5 * d.x, h = max(d.y, 0.);
      vec3 zenith = mix(vec3(.025, .03, .10), mix(vec3(.16, .20, .42), vec3(.30, .55, .82), day), lit * (.35 + .65 * along));
      vec3 edge = mix(vec3(.10, .07, .19), mix(vec3(1., .46, .20), vec3(1., .86, .62), day), pow(along, 1.5) * (.12 + .88 * lit));
      vec3 pink = mix(vec3(.12, .07, .22), vec3(.82, .34, .42), pow(along, 1.2) * lit * (1. - day * .7));
      vec3 c = mix(edge, pink, smoothstep(.0, .22, h)); c = mix(c, zenith, smoothstep(.08, .62, h));
      float a = max(dot(d, s), 0.);
      vec3 hot = mix(vec3(1., .55, .22), vec3(1., .95, .8), day);
      c += hot * (pow(a, 8.) * .28 + pow(a, 90.) * .5) * (.25 + .75 * lit);
      c = mix(c, hot * 1.5, smoothstep(.9972, .9982, a));
      vec2 q = d.xz / (h + .12); float cloud = noise(q * 1.3 + uTime * .01) * .6 + noise(q * vec2(3., 5.)) * .4;
      c = mix(c, c * 1.12 + hot * .16 * along * lit, smoothstep(.55, .8, cloud) * smoothstep(.03, .15, h) * .8);
      vec3 cell = floor(d * 330.); float star = step(.9985, hash(cell));
      c += star * (.4 + .6 * hash(cell + 3.)) * smoothstep(.02, .3, h) * clamp(1. - along * lit * 1.9 - day, 0., 1.);
      c = mix(c, uHaze, uHazy * (1. - smoothstep(.0, .7, h) * .5)) * uDim;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x885566, 60, 200);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 700);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6a5a5a, 1);
    this.sun = new THREE.DirectionalLight(0xffc890, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 1024);
    Object.assign(this.sun.shadow.camera, { left: -44, right: 26, top: 22, bottom: -22, near: 1, far: 140 });
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.06;
    this.fill = new THREE.DirectionalLight(0xffe0c0, 0.5);
    this.fill.position.set(-3, 4, 12);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.fill);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ ...SKY, side: THREE.BackSide, depthWrite: false, uniforms: { uAlt: { value: 0 }, uTime: { value: 0 }, uDim: { value: 1 }, uHaze: { value: new THREE.Color(0) }, uHazy: { value: 0 } } }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);

    const lambert = more => new THREE.MeshLambertMaterial({ vertexColors: true, ...more });
    this.solid = lambert();
    this.faceted = lambert({ flatShading: true });
    this.ways = { // How a room looks in trouble.
      broken: lambert({ color: 0x5a4a48 }), frozen: lambert({ color: 0x8fb4e8, emissive: 0x16283f }), hot: lambert({ color: 0xffa070, emissive: 0x3a1004 }), fitting: lambert({ color: 0xd8e4ff, transparent: true, opacity: 0.55 }),
    };
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.unlit = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x3a3634 });
    this.ghost = { yes: new THREE.MeshBasicMaterial({ color: 0x9dffb8, transparent: true, opacity: 0.3, depthWrite: false }), best: new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.55, depthWrite: false }) };
    this.edge = new THREE.MeshBasicMaterial({ color: 0xffe08a });

    this.train = new THREE.Group();
    this.scene.add(this.train);
    this.cars = [];
    this.rooms = new Map();
    this.folk = [];
    this.ghosts = [];
    this.lands = [];
    this.items = new Map();
    this.line();
    this.tools();
    this.air();
    this.trip = 0;
    this.time = 0;
    this.mode = 'drive';
    this.pan = null; // Where the build view looks, along the line. null is the end of the train.
    this.zoom = 1;
    this.cover = 0; // The share of the height hidden by the drawer.
    this.shake = 0;
    this.eye = new THREE.Vector3(-30, 14, 30);
    this.look = new THREE.Vector3(0, 2, 0);
    this.sharp = 2;
    this.slow = 0;
    this.v = new THREE.Vector3();
    this.select = null;
  }
  mesh(parent, geometry, material, at = [0, 0, 0], shade = true) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...at);
    m.castShadow = m.receiveShadow = shade;
    parent.add(m);
    return m;
  }
  line() {
    for (const z of [-0.95, 0.95]) put(this.scene, BOX, paint(0x9a8f88), [20, 0.13, z], [340, 0.16, 0.12]);
    const sleepers = this.sleepers = new THREE.InstancedMesh(BOX, paint(0x5a4335), 200);
    this.m = new THREE.Matrix4();
    for (let i = 0; i < 200; i++) sleepers.setMatrixAt(i, this.m.makeScale(0.42, 0.12, 2.9).setPosition(i * 1.3 - 100, 0.02, 0));
    sleepers.receiveShadow = true;
    sleepers.frustumCulled = false;
    this.scene.add(sleepers);
    this.station = new THREE.Group();
    this.mesh(this.station, platformShape(), this.solid);
    this.mesh(this.station, platformGlow(), this.glow, [0, 0, 0], false);
    this.scene.add(this.station);
    // Bridges and tunnels: the same frame again and again.
    const top = DECK_Y + 2 * CELL.h + 0.55;
    const bridge = merge([part(BOX, 0x5f5a58, [0, top + 0.7, -1], [1.6, 1.1, 14]), part(BOX, 0x8a4a38, [0, top + 0.05, -1], [1.8, 0.2, 14]), part(BOX, 0x6f6864, [0, top / 2, -6], [2.2, top + 1, 1.6])]);
    this.bridges = [0, 1, 2, 3].map(() => this.mesh(this.scene, bridge, this.solid));
    const bore = merge([part(BOX, 0x4a4440, [0, 5, -4.8], [21, 13, 1]), part(BOX, 0x5a524c, [0, 5, -4.2], [1.4, 13, 0.8]), part(BOX, 0x4a4440, [0, 11.4, 0], [21, 0.6, 10]), part(BOX, 0x5a524c, [0, 10.9, 0], [1.4, 0.8, 10]), part(BOX, 0x3a3634, [0, -0.2, 58], [21, 0.4, 122])]);
    const lampG = merge([part(BALL, 0xffc070, [5, 6.6, -4.2], [0.3]), part(BOX, 0xffb060, [-5, 1.4, -4.27], [0.8, 0.25, 0.05])]);
    this.bores = Array.from({ length: 10 }, () => {
      const g = new THREE.Group();
      this.mesh(g, bore, this.solid);
      this.mesh(g, lampG, this.glow, [0, 0, 0], false);
      this.scene.add(g);
      return g;
    });
  }
  tools() {
    this.wheels = new THREE.InstancedMesh(wheelShape(), this.solid, 64);
    this.wheels.frustumCulled = false;
    this.train.add(this.wheels);
    const orange = paint(0xe0862c), dark = paint(0x33302f);
    put(this.train, ROD, dark, [ARM[0], 1.25, 1.5], [0.42, 0.5, 0.42]);
    this.bones = [put(this.train, BOX, orange), put(this.train, BOX, orange)];
    this.joint = put(this.train, BALL, dark, [0, 0, 0], [0.24]);
    this.claw = new THREE.Group();
    for (const a of [0, 2.1, 4.2]) put(this.claw, BOX, dark, [Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.3], [0.1, 0.65, 0.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
    put(this.claw, BALL, dark, [0, 0.12, 0], [0.24]);
    this.train.add(this.claw);
    this.hand = new THREE.Vector3(ARM[0] + 2, 3.4, 3);
    this.charge = put(this.scene, BALL, paint(0xffb040, { glow: 1 }), [0, 0, 0], [0.32]);
    this.ring = new THREE.TorusGeometry(1, 0.07, 6, 24);
    this.cone = put(this.train, new THREE.ConeGeometry(1, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }), [8.5, 2.1, -0.15], [3.2, 18, 3.2], [0, 0, Math.PI / 2 - 0.05]);
  }
  air() {
    this.puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), 160);
    this.puffs.frustumCulled = false;
    this.puff = Array.from({ length: 160 }, () => ({ life: 0, all: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0 }));
    for (let i = 0; i < 160; i++) this.puffs.setColorAt(i, new THREE.Color(0xffffff));
    this.nextPuff = 0;
    this.scene.add(this.puffs);
    const at = new Float32Array(1500);
    for (let i = 0; i < 500; i++) at.set([Math.random() * 90 - 45, Math.random() * 26, Math.random() * 50 - 30], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    this.flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.8 }));
    this.flakes.frustumCulled = false;
    this.scene.add(this.flakes);
  }
  blow(at, n, { color = 0xffffff, size = 0.4, speed = 2, up = 1.5, life = 1.2 } = {}) {
    for (let i = 0; i < n; i++) {
      const k = this.nextPuff = (this.nextPuff + 1) % this.puff.length, b = this.puff[k];
      b.life = b.all = life * (0.7 + Math.random() * 0.6);
      b.size = size * (0.6 + Math.random() * 0.8);
      b.p.set(...at);
      b.v.set((Math.random() - 0.5) * speed, up * (0.5 + Math.random()), (Math.random() - 0.5) * speed);
      this.puffs.setColorAt(k, new THREE.Color(color));
      this.puffs.instanceColor.needsUpdate = true;
    }
  }
  setLand(region) {
    if (this.land === region) return;
    this.land = region;
    for (const l of this.lands) {
      this.scene.remove(l);
      l.geometry.dispose();
    }
    this.lands = [0, 1, 2].map(v => this.mesh(this.scene, landShape(region, v), this.faceted));
    for (const l of this.lands) l.castShadow = false;
    const far = farShape(region);
    this.fars = [0, 1].map(() => {
      const m = this.mesh(this.scene, far, this.faceted, [0, 0, 0], false);
      m.frustumCulled = false;
      this.lands.push(m);
      return m;
    });
    if (region === 3) {
      const sea = this.mesh(this.scene, new THREE.BoxGeometry(400, 0.2, 260), new THREE.MeshLambertMaterial({ color: 0x3f86a0, emissive: 0x0c2836 }), [30, -2.7, -20], false);
      sea.receiveShadow = true;
      this.lands.push(sea);
    }
  }
  // Brings the train in line with the rules: cars, rooms, plants and people.
  sync(sim) {
    const { s } = sim;
    if (this.kind !== s.engine) {
      this.kind = s.engine;
      if (this.engine) this.train.remove(this.engine);
      this.engine = new THREE.Group();
      this.mesh(this.engine, engineShape(s.engine).solid, this.solid);
      this.mesh(this.engine, engineShape(s.engine).glow, this.glow, [0, 0, 0], false);
      this.train.add(this.engine);
      this.ploughed = -1;
    }
    if (this.ploughed !== s.fittings.plough) {
      this.ploughed = s.fittings.plough;
      if (this.blade) this.engine.remove(this.blade);
      this.blade = this.ploughed ? this.mesh(this.engine, ploughShape(this.ploughed), this.solid) : null;
    }
    while (this.cars.length > s.cars.length) this.train.remove(this.cars.pop());
    while (this.cars.length < s.cars.length) this.cars.push(this.mesh(this.train, carShape(), this.solid, [carX(this.cars.length), 0, 0]));
    const seen = new Set();
    for (const l of sim.list) {
      const key = `${l.car} ${l.floor} ${l.col}`, plant = l.room.id === 'planter' ? l.room.plant ?? 'beans' : null;
      let r = this.rooms.get(key);
      if (r && (r.room !== l.room || r.plant !== plant)) {
        this.train.remove(r.group);
        r = null;
      }
      if (!r) {
        const shape = roomShape(l.room.id), group = new THREE.Group();
        group.position.set(...roomAt(l.car, l.floor, l.col));
        r = { room: l.room, plant, group, body: this.mesh(group, shape.solid, this.solid), shine: shape.glow && this.mesh(group, shape.glow, this.glow, [0, 0, 0], false) };
        if (plant) r.crop = this.mesh(group, plant === 'beans' ? roomShape('beans').solid : plantShape(plant), this.solid);
        if (l.room.id === 'wind') r.spin = this.mesh(group, roomShape('blades').solid, this.solid, [0.25, 2.15, 0]);
        this.train.add(group);
        this.rooms.set(key, r);
      }
      seen.add(key);
      const body = this.ways[l.why] ?? this.solid;
      r.body.material = body;
      if (r.crop) {
        r.crop.material = body;
        const size = plant === 'beans' || l.happy ? 1 : 0.62;
        r.crop.scale.y += (size - r.crop.scale.y) * 0.05;
      }
      if (r.shine) r.shine.material = l.why && l.why !== 'full' ? this.unlit : this.glow;
      const pop = l.room.fit > 0 ? 0.92 + 0.08 * Math.sin(this.time * 9) : 1;
      r.group.scale.set(1, pop, 1);
      if (r.spin) r.spin.rotation.x = this.wind;
    }
    for (const [key, r] of this.rooms) if (!seen.has(key)) {
      this.train.remove(r.group);
      this.rooms.delete(key);
    }
    // People stand where they work. The rest are in the bunks and the parlour.
    const spots = [];
    for (const l of sim.list) if (l.def.hands && l.work) spots.push([l, 0.72, 0.75]);
    for (const l of sim.list) if (l.room.id === 'bunks') spots.push([l, -0.5, 0.75], [l, 0.25, 0.9]);
    s.people.forEach((p, i) => {
      let f = this.folk[i];
      if (f?.name !== p.name) {
        if (f) this.train.remove(f.mesh);
        f = this.folk[i] = { name: p.name, mesh: this.mesh(this.train, personShape(hash(p.name) % 24), this.solid) };
      }
      const spot = spots[i];
      f.mesh.visible = !!spot;
      if (!spot) return;
      const [l, x, z] = spot, [rx, ry] = roomAt(l.car, l.floor, l.col), busy = l.def.hands ? 7 : 1.6;
      f.mesh.position.set(rx + x + Math.sin(this.time * 0.7 + i * 2) * 0.12, ry + 0.1 + Math.abs(Math.sin(this.time * busy + i)) * (l.def.hands ? 0.06 : 0.02), z);
      f.mesh.rotation.y = Math.sin(this.time * 0.5 + i) * 0.7 + (l.def.hands ? 2.6 : 0);
    });
    while (this.folk.length > s.people.length) this.train.remove(this.folk.pop().mesh);
  }
  // Boxes where a room could go: [[car, floor, col, best]].
  offer(places) {
    while (this.ghosts.length < places.length) {
      const g = this.mesh(this.train, BOX, this.ghost.yes, [0, 0, 0], false);
      g.scale.set(CELL.w - 0.15, CELL.h - 0.15, CELL.d - 0.1);
      g.renderOrder = 3;
      this.ghosts.push(g);
    }
    this.places = places;
    this.ghosts.forEach((g, i) => {
      g.visible = i < places.length;
      if (!g.visible) return;
      const [x, y, z] = roomAt(...places[i]);
      g.position.set(x, y + CELL.h / 2, z);
      g.material = places[i][3] ? this.ghost.best : this.ghost.yes;
    });
  }
  // A frame around the chosen room.
  frame(place) {
    if (!this.framed) {
      this.framed = new THREE.Group();
      const { w, h, d } = CELL;
      for (const y of [0, h]) { for (const z of [-d / 2, d / 2]) this.mesh(this.framed, BOX, this.edge, [0, y, z], false).scale.set(w, 0.07, 0.07); }
      for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) this.mesh(this.framed, BOX, this.edge, [x, h / 2, z], false).scale.set(0.07, h, 0.07);
      this.train.add(this.framed);
    }
    this.framed.visible = !!place;
    if (place) this.framed.position.set(...roomAt(...place));
  }

  // ---- finding things under a finger ----
  toScreen(x, y, z) {
    this.v.set(x, y, z).project(this.camera);
    return { x: (this.v.x + 1) / 2 * this.w, y: (1 - this.v.y) / 2 * this.h, behind: this.v.z > 1 };
  }
  itemAt(sim, x, y, reach = 36) {
    let best = null, near = 1;
    for (const i of sim.s.items) {
      if (i.taken) continue;
      const a = sim.ahead(i);
      if (a < -20 || a > 130) continue;
      const p = this.toScreen(a, i.kind === 'rock' ? 0.9 : 0.4, LANE[i.z]);
      if (p.behind) continue;
      const size = Math.max(reach, Math.abs(this.toScreen(a + 1, 0.4, LANE[i.z]).x - p.x) * 1.1), d = Math.hypot(p.x - x, p.y - y) / size;
      if (d < near) [best, near] = [i, d];
    }
    return best;
  }
  // The nearest of some places ([car, floor, col]) that the ray through a point of the screen meets.
  placeAt(places, x, y) {
    const from = this.camera.position, to = this.v.set(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.camera).sub(from).normalize().clone();
    let best = null, near = Infinity;
    for (const place of places) {
      const [cx, cy] = roomAt(...place), low = [cx - CELL.w / 2, cy, -CELL.d / 2], high = [cx + CELL.w / 2, cy + CELL.h, CELL.d / 2];
      let t0 = 0, t1 = Infinity;
      ['x', 'y', 'z'].forEach((k, i) => {
        const a = (low[i] - from[k]) / to[k], b = (high[i] - from[k]) / to[k];
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      });
      if (t0 < t1 && t0 < near) [best, near] = [place, t0];
    }
    return best;
  }

  resize() {
    ({ w: this.w, h: this.h } = fitView(this.renderer, this.camera));
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.sharp));
    this.renderer.setSize(this.w, this.h, false);
  }
  // Draws less sharply on a machine that cannot keep up.
  pace(dt) {
    if (document.hidden || dt >= 0.1) return;
    this.slow = clamp(this.slow + (dt > 1 / 38 ? dt : -dt), 0, 3);
    if (this.slow >= 3 && this.sharp > 0.8) {
      this.sharp = Math.max(0.8, Math.min(this.sharp, devicePixelRatio) - 0.35);
      this.slow = 0;
      if (this.sharp <= 1) this.sun.shadow.mapSize.set(1024, 512);
      this.resize();
    }
  }
  aim(sim, dt) {
    const tall = this.camera.aspect < 0.85, n = sim.s.cars.length;
    let eye, look;
    if (this.mode === 'build') {
      const half = Math.tan(this.camera.fov / 2 * Math.PI / 180), open = 1 - this.cover;
      const long = Math.min(n * CAR + 2, tall ? CAR * mixed(1.35, 2.3, (this.camera.aspect - 0.46) / 0.2) : 40), high = FLOORS * CELL.h + 3.4;
      const far = Math.max(long / 2 / (half * this.camera.aspect), high / 2 / (half * open)) / this.zoom + 2;
      const left = carX(n - 1) - CAR / 2, right = carX(0) + CAR / 2;
      this.pan = clamp(this.pan ?? (left + Math.min(long / 2, (right - left) / 2)), left, right);
      const y = 4.1 - this.cover * half * far;
      look = [this.pan, y, 0];
      eye = [this.pan + 1.2, y + far * 0.16, far * 0.985];
    } else if (this.mode === 'title') {
      const a = this.time * 0.05;
      look = tall ? [-7, 0, 0] : [-13, 3.4, 0];
      eye = [-13 + Math.sin(a) * 7, 6, tall ? 34 : 30];
    } else {
      // Along the line, so that salvage is seen coming. Narrow screens look more steeply down it.
      const a = clamp((this.camera.aspect - 0.45) / 1.15, 0, 1);
      look = [8, mixed(3, 2, a), mixed(4.4, 6.3, a)];
      eye = [mixed(-36, -27, a), mixed(16, 9.5, a), mixed(8, 17, a)];
    }
    const t = this.jump ? 1 : 1 - Math.exp(-dt * 4);
    this.jump = false;
    this.eye.lerp(this.v.set(...eye), t);
    this.look.lerp(this.v.set(...look), t);
    this.camera.position.copy(this.eye);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.y += Math.sin(this.time * 60) * this.shake * 0.4;
    }
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
  }
  weather(sim, dt) {
    const { s } = sim, { line } = sim.here;
    this.eve = this.eve === undefined ? s.eve : this.eve + (s.eve - this.eve) * Math.min(1, dt * 1.5);
    const alt = this.eve / 30 * 0.5 + 0.075, day = smooth(0.02, 0.5, alt), up = smooth(-0.5, 0.05, alt), bore = line === 'tunnel' ? 1 : 0;
    this.bore = mixed(this.bore ?? 0, bore, dt * 2);
    const u = this.sky.material.uniforms, dim = 1 - this.bore * 0.85;
    u.uAlt.value = alt;
    u.uTime.value = this.time;
    u.uDim.value = dim;
    const hazy = { dust: 0.75, snap: 0.5, gale: 0.2 }[line] ?? 0;
    u.uHazy.value += (hazy - u.uHazy.value) * Math.min(1, dt);
    const night = 0.25 + 0.75 * up;
    u.uHaze.value.set(line === 'dust' ? 0xb07a4a : line === 'snap' ? 0x8f9fb8 : 0x8a8aa0).multiplyScalar(night);
    const fog = this.scene.fog;
    fog.color.setRGB(mixed(0.045, mixed(0.62, 0.86, day), up), mixed(0.035, mixed(0.3, 0.72, day), up), mixed(0.1, mixed(0.27, 0.62, day), up)).lerp(u.uHaze.value, u.uHazy.value).multiplyScalar(dim);
    fog.near = 55 - u.uHazy.value * 30;
    fog.far = 215 - u.uHazy.value * 110;
    this.sun.color.setRGB(1, mixed(0.62, 0.95, day), mixed(0.42, 0.85, day));
    this.sun.intensity = (0.25 + 2.3 * up + 0.7 * day) * dim * (line === 'dust' ? 0.6 : line === 'flare' ? 1.3 : 1);
    this.sun.position.set(26 - 6, 9 + 26 * smooth(-0.3, 0.6, alt), 24);
    this.sun.target.position.set(-6, 0, 0);
    this.hemi.color.setRGB(mixed(0.42, 1, up), mixed(0.5, 0.86, up), mixed(0.95, 0.86, up));
    this.hemi.groundColor.setRGB(0.42, 0.33, 0.36);
    this.hemi.intensity = (0.95 + 0.75 * up) * (1 - this.bore * 0.45);
    this.fill.intensity = 0.75 - 0.35 * up;

    for (const [i, b] of this.bores.entries()) {
      b.visible = line === 'tunnel';
      b.position.x = ((i * 21 - this.trip) % 210 + 210) % 210 - 70;
    }
    for (const [i, b] of this.bridges.entries()) {
      b.visible = line === 'low';
      b.position.x = ((i * 60 - this.trip) % 240 + 240) % 240 - 70;
    }
    // Snow, dust, or streaks of wind.
    const f = this.flakes, kind = { dust: [0xd8a870, 0.2, 6, 0.4], snap: [0xffffff, 0.2, 3, 3], gale: [0xe8f0ff, 0.1, 34, 0.5] }[line] ?? (this.land === 4 && line !== 'tunnel' ? [0xffffff, 0.15, 1, 2] : null);
    f.visible = !!kind;
    if (kind) {
      f.material.color.set(kind[0]);
      f.material.size = kind[1];
      f.position.x = this.look.x;
      const at = f.geometry.attributes.position;
      for (let i = 0; i < 500; i++) {
        let x = at.getX(i) - (s.speed + kind[2] * (0.7 + i % 7 * 0.1)) * dt, y = at.getY(i) - kind[3] * dt * (0.6 + i % 5 * 0.2);
        if (x < -45) x += 90;
        if (y < 0) y += 26;
        at.setXY(i, x, y);
      }
      at.needsUpdate = true;
    }
  }
  beside(sim, dt) {
    const { s } = sim, seen = new Set();
    for (const i of s.items) {
      const a = sim.ahead(i), held = s.arm?.n === i.n && i.kind !== 'rock' && s.arm.left / s.arm.time < 0.45;
      if (i.taken || a > 170) continue;
      seen.add(i.n);
      let m = this.items.get(i.n);
      if (!m) {
        m = new THREE.Group();
        const body = this.mesh(m, goodsShape(i.kind, i.look), this.faceted);
        body.scale.setScalar(i.big ? 2.1 : 1.45);
        body.rotation.y = i.look * 2;
        const ring = new THREE.Mesh(this.ring, paint(TINT[i.kind], { glow: 1, clear: 0.999 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.1;
        m.add(ring);
        m.userData = { body, ring };
        this.items.set(i.n, m);
        this.scene.add(m);
      }
      const { body, ring } = m.userData;
      m.position.set(a, this.land === 3 ? -0.25 : 0, LANE[i.z]);
      if (held) m.position.copy(this.hand).setY(this.hand.y - 1);
      ring.visible = !held;
      const size = (i.kind === 'rock' ? 2.1 : i.big ? 2 : 1.45) * (i.marked ? 1.15 + 0.12 * Math.sin(this.time * 8) : 0.85);
      ring.scale.set(size, size, i.marked ? 3.4 : 1.6);
      if (i.kind === 'rock') body.scale.setScalar(0.8 + 0.2 * i.hp);
    }
    for (const [n, m] of this.items) if (!seen.has(n)) {
      this.scene.remove(m);
      this.items.delete(n);
    }
    // The arm swings out, takes hold and swings back. At a rock it throws a charge instead.
    const item = s.arm && s.items.find(i => i.n === s.arm.n), done = s.arm ? 1 - s.arm.left / s.arm.time : 0, goal = this.v.set(ARM[0] + 2.4, 3.5, 3);
    this.charge.visible = item?.kind === 'rock' && done > 0.25;
    if (item && item.kind !== 'rock') {
      const t = done < 0.55 ? smooth(0, 0.5, done) : 1 - smooth(0.6, 1, done);
      goal.lerp(new THREE.Vector3(sim.ahead(item), 1.1, LANE[item.z]), t);
      goal.y += Math.sin(t * Math.PI) * 1.6;
    } else if (item) {
      goal.set(ARM[0] + 1 + 2 * smooth(0.1, 0.25, done), 4.4, 1.6);
      const t = smooth(0.25, 1, done);
      this.charge.position.set(mixed(ARM[0] + 3, sim.ahead(item), t), mixed(4.4, 1, t) + Math.sin(t * Math.PI) * 6, mixed(1.6, 0, t));
    }
    this.hand.lerp(goal, 1 - Math.exp(-dt * 16));
    const from = new THREE.Vector3(...ARM), mid = from.clone().lerp(this.hand, 0.5);
    mid.y += Math.max(1.2, 3.4 - from.distanceTo(this.hand) * 0.12);
    this.joint.position.copy(mid);
    this.claw.position.copy(this.hand);
    [[from, mid, 0.34], [mid, this.hand, 0.24]].forEach(([p, q, w], i) => {
      const bone = this.bones[i];
      bone.position.copy(p).lerp(q, 0.5);
      bone.scale.set(w, w, p.distanceTo(q));
      bone.lookAt(q);
    });
  }
  update(sim, dt) {
    const { s } = sim, going = dt > 0;
    this.time += dt || 0.0001;
    this.wind = (this.wind ?? 0) + dt * (1 + s.speed * 0.5) * (sim.here.line === 'gale' ? 2 : 1);
    this.trip += s.speed * dt;
    this.setLand(sim.region);
    this.sync(sim);
    this.weather(sim, dt);
    this.beside(sim, dt || 0.016);
    const span = 3 * WIDE;
    this.lands.slice(0, 3).forEach((l, i) => {
      l.position.x = ((i * WIDE - this.trip) % span + span) % span - 150;
      l.visible = this.bore < 0.5;
    });
    this.fars.forEach((l, i) => { l.position.x = ((i * 480 - this.trip * 0.15) % 960 + 960) % 960 - 480; l.visible = this.bore < 0.5; });
    this.sleepers.position.x = -(this.trip % 1.3);
    const ahead = sim.length - s.dist;
    this.station.position.x = ahead - 14;
    this.station.visible = ahead < 170;
    // Wheels: three large ones on the engine and four on every car.
    let k = 0;
    const turn = -this.trip / 0.42, q = this.q ??= new THREE.Object3D();
    const wheel = (x, size) => {
      q.position.set(x, 0.24 + 0.42 * size - 0.03, 1.02);
      q.scale.set(size, size, 1);
      q.rotation.z = turn / size;
      q.updateMatrix();
      this.wheels.setMatrixAt(k++, q.matrix);
    };
    for (const x of [-1.6, -3.5, -5.4]) wheel(x, 1.45);
    for (let c = 0; c < s.cars.length; c++) for (const x of [-3.05, -1.95, 1.95, 3.05]) wheel(carX(c) + x, 0.95);
    this.wheels.count = k;
    this.wheels.instanceMatrix.needsUpdate = true;
    this.train.position.y = going ? Math.sin(this.time * 11) * 0.012 * Math.min(1, s.speed / 10) : 0;
    this.cone.visible = this.eve < -6 || this.bore > 0.5;
    // Smoke from the engine and every boiler at work.
    if (going && (this.smoke = (this.smoke ?? 0) - dt) <= 0) {
      this.smoke = 0.12;
      if (Math.random() < 0.6) this.blow([-1.5, 3.8, -0.15], 1, { color: 0xb8aeb0, size: 0.32, speed: 0.3, up: 1.6, life: 1.8 });
      for (const l of sim.list) {
        if (l.room.id === 'boiler' && l.work > 0.2 && Math.random() < 0.5) {
          const [x, y] = roomAt(l.car, l.floor, l.col);
          this.blow([x + 0.7, y + 2.3, -1.5], 1, { color: 0xd8d0d0, size: 0.35, speed: 0.3, up: 1.8, life: 2 });
        }
        if (l.why === 'broken' && Math.random() < 0.3) {
          const [x, y] = roomAt(l.car, l.floor, l.col);
          this.blow([x, y + 1.2, 1], 1, { color: 0x4a4444, size: 0.3, speed: 0.4, up: 1.6, life: 1.4 });
        }
      }
    }
    this.puff.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.p.addScaledVector(b.v, dt);
        b.p.x -= s.speed * 0.7 * dt;
      }
      const size = b.life > 0 ? b.size * (1.6 - b.life / b.all) * Math.min(1, b.life / b.all * 3) : 0;
      this.puffs.setMatrixAt(i, this.m.makeScale(size, size, size).setPosition(b.p));
    });
    this.puffs.instanceMatrix.needsUpdate = true;
  }
  draw(sim, dt) {
    this.aim(sim, dt);
    this.renderer.render(this.scene, this.camera);
  }
}
