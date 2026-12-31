// Draws a Sim and never changes it. `happen(event)` takes what the rules report.

const SKY = 0x3a2850;
const JUICE = { spud: 0xe0b878, carrot: 0xff8a30, onion: 0xeeb0d8, chilli: 0xf03a2a, pumpkin: 0xff9330, garlic: 0xf4efe2, marrow: 0x8fc65a, gold: 0xffd23a };
const MAX_BITS = 460;
const MAX_SPLATS = 90;
const TERRACE = 0.7;       // how high the neighbours stand
const PITCH = 0.92;        // how steeply the camera looks down
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const paper = (w, h, draw) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(SKY);
    this.camera = new THREE.PerspectiveCamera(36, 1, 1, 200);
    this.time = this.shake = this.spin = this.bang = this.blink = 0;
    const sun = new THREE.DirectionalLight(0xffd0a0, 2.3), moon = new THREE.DirectionalLight(0x9a8aff, 0.9);
    sun.position.set(-9, 12, 8);
    moon.position.set(8, 9, -10);
    this.scene.add(sun, moon, new THREE.HemisphereLight(0xd8ccff, 0x6a4a5a, 1.9));

    this.crowd = new THREE.MeshLambertMaterial({ vertexColors: true });
    const clear = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const disc = new THREE.CylinderGeometry(1, 1, 0.01, 24);
    this.shades = this.many(disc, clear(0x1a0e20, 0.3), MAX_VEG + 80);
    this.shades.renderOrder = 1;
    this.splats = this.many(disc, clear(0xffffff, 0.55), MAX_SPLATS);
    this.herds = {};
    for (const kind in VEG_SHAPES) this.herds[kind] = this.many(VEG_SHAPES[kind](), this.crowd, kind === 'gold' ? 2 : kind === 'pumpkin' || kind === 'garlic' ? 160 : MAX_VEG);
    this.troops = {};
    for (const kind in CREW_SHAPES) this.troops[kind] = this.many(CREW_SHAPES[kind](), this.crowd, CREW_MAX);
    this.stars = this.many(TINY, new THREE.MeshBasicMaterial(), 120);
    this.balls = this.many(KNOB, new THREE.MeshLambertMaterial(), MAX_SHOTS * 3);
    this.forks = this.many(forkShape(), this.crowd, 60);
    this.bits = this.many(TINY, new THREE.MeshLambertMaterial(), MAX_BITS);
    this.rings = this.many(new THREE.TorusGeometry(1, 0.05, 5, 28).rotateX(Math.PI / 2), clear(0xffffff, 0.7), 30);
    this.bitList = [];
    this.splatList = [];
    this.ringList = [];
    this.bosses = {};
    this.gaits = new WeakMap();
    this.buildPlace();

    // The player's circle, with a mallet or a broom in it.
    this.hoop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 44).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.95, depthTest: false }));
    this.hoop.renderOrder = 6;
    this.disc = new THREE.Mesh(disc, clear(0xfff0a0, 0.13));
    this.disc.renderOrder = 2;
    this.mallet = new THREE.Mesh(malletShape(), this.crowd);
    this.broom = new THREE.Mesh(broomShape(), this.crowd);
    this.scene.add(this.hoop, this.disc, this.mallet, this.broom);
    this.point = new THREE.Vector3();
    this.color = new THREE.Color();
    this.ray = new THREE.Raycaster();
    this.floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.colors = new Map();
  }
  many(shape, material, count) {
    const mesh = new THREE.InstancedMesh(shape, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor.array.fill(1);
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    return mesh;
  }
  buildPlace() {
    const chance = dice(11), add = (shape, material, at, size, turn) => {
      const mesh = pose(new THREE.Mesh(shape, material), at, size, turn);
      this.scene.add(mesh);
      return mesh;
    };
    // Freshly dug beds, in rows, with a trodden strip in front of the blades.
    const soil = paper(1024, 1024, (c, w) => {
      c.fillStyle = '#76503f';
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 13; i++) {
        c.fillStyle = i % 2 ? '#65432f' : '#6d4a37';
        c.fillRect(0, i * 79, w, 54);
        c.fillStyle = '#5a3a2c';
        c.fillRect(0, i * 79 + 54, w, 7);
      }
      for (let i = 0; i < 900; i++) {
        c.fillStyle = ['#8a6048', '#54362a', '#94705a', '#6d8a3f'][i % 9 ? i % 3 : 3];
        c.beginPath();
        c.arc(chance.upTo(w), chance.upTo(w), 2 + chance.upTo(4), 0, 7);
        c.fill();
      }
      c.fillStyle = '#b08a6460';
      c.fillRect(0, w * 0.9, w, w * 0.1);
    });
    add(new THREE.PlaneGeometry(HALF * 2 + 2, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: soil }), [0, 0, -13]);
    const lawn = paper(512, 512, (c, w) => {
      c.fillStyle = '#4c6b4e';
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = ['#3f5c46', '#587a55', '#456549'][i % 3];
        c.fillRect(chance.upTo(w), chance.upTo(w), 3 + chance.upTo(5), 8 + chance.upTo(8));
      }
    });
    lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping;
    lawn.repeat.set(9, 9);
    add(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: lawn }), [0, -0.03, -20]);
    const put1 = (name, x, z, turn = 0, size = 1) => add(PROPS[name].made ??= PROPS[name](), this.crowd, [x, 0, z], [size], [0, turn, 0]);
    put1('shed', -12.4, -17, 0.35, 1.25);
    put1('glass', 12, -11, -0.12, 1.15);
    put1('crow', -10.2, -7, 0.4);
    put1('crow', 10.4, -21, -0.3);
    put1('barrow', -10.6, -1.4, -0.7);
    put1('patch', 10.4, -4, 0.5, 1.2);
    put1('patch', -9.8, -12, 1.4);
    put1('patch', 15, -2, 2, 1.4);
    for (const [x, z, s] of [[-17, -8, 1.2], [18, -16, 1.4], [-20, -22, 1.5], [15, -26, 1.2], [-9.5, -28, 1.1], [22, -5, 1.2], [-24, -3, 1.3]]) put1('tree', x, z, x, s);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put1('lamp', s * 8.7, -2.5 - i * 6.6);
    for (let i = 0; i < 16; i++) put1('hedge', i * 4.4 - 33, -30.5, chance.fraction(), 1.25);
    for (let i = 0; i < 5; i++) put1('sign', i * 3 - 6, -26.4, chance.fraction() * 0.6 - 0.3);
    for (let i = 0; i < 22; i++) put1('hedge', (i % 2 ? 1 : -1) * (24 + chance.fraction() * 8), -28 + i * 1.6, 1.4, 1.2);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(BOX, paint(i % 2 ? 0x8a5a3a : 0x7a4e32), [s * 8.1, 0.18, -1.6 - i * 2.8], [0.25, 0.4, 2.7]);

    // The shredder, the gate behind it, and the terrace.
    add(shredderShape(), this.crowd);
    this.steel = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff3a10, emissiveIntensity: 0 });
    const roller = rollerShape(HALF * 2 + 1);
    this.rollers = [add(roller, this.steel, [0, 0.42, 0.22]), add(roller, this.steel, [0, 0.42, 0.95])];
    this.twin = add(roller, this.steel, [0, 0.16, TWIN_AT], [1, 0.75, 0.75]);
    this.gateSkin = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.gate = add(gateShape(), this.gateSkin, [0, 0, 1.95]);
    const deck = paper(512, 256, (c, w, h) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ['#a4745a', '#99694f', '#ad7d62'][i % 3];
        c.fillRect(0, i * 32, w, 32);
        c.fillStyle = '#704936';
        c.fillRect(0, i * 32, w, 3);
        c.fillRect((i * 150) % w, i * 32, 3, 32);
      }
    });
    deck.wrapS = THREE.RepeatWrapping;
    deck.repeat.set(3, 1);
    const plank = new THREE.MeshLambertMaterial({ map: deck });
    add(BOX, plank, [0, TERRACE / 2, 4.6], [HALF * 2 + 3, TERRACE, 4.9]);
    add(BOX, paint(0x6f4429), [0, 0.3, 7.3], [HALF * 2 + 3.4, 0.6, 0.6]);
    for (let i = 0; i < 4; i++) add(BOX, paint(0x5a3a50), [0, -0.05, 8.4 + i * 1.3], [40, 0.1, 1.1]);
    this.heap = add(KNOB, paint(0x6b4428, { flat: true }), [9.6, 0, 3.6]);
    // Fairy lights round the terrace.
    for (let i = 0; i < 17; i++) add(TINY, paint([0xffd23a, 0xff7a4a, 0x7ad8ff][i % 3], { glow: 1 }), [i * 1.04 - 8.3, 0.62 + Math.abs(Math.sin(i * 0.8)) * 0.12, 7.62], [0.13]);
  }

  // Room for the field, in pixels: the panel and the buttons take the rest.
  resize(inset = this.inset ?? { right: 0, bottom: 0, top: 0 }) {
    this.inset = inset;
    const { w, h } = fitView(this.renderer, this.camera);
    this.size = { w, h };
    const wide = Math.max(120, w - inset.right), high = Math.max(120, h - inset.bottom - inset.top);
    // As close as both the width at the blades and the length of the field allow.
    const half = Math.tan(this.camera.fov * Math.PI / 360), seen = high / h, back = Math.max(8.9 / (half * (wide / h)), 13.6 / (half * seen));
    this.look = { back, z: -7.4 };
    this.camera.setViewOffset(w, h, inset.right / 2, (inset.bottom - inset.top) / 2, w, h);
    this.camera.updateProjectionMatrix();
    this.scene.fog = new THREE.Fog(SKY, back + 16, back + 60);
    this.aim();
  }
  aim(jx = 0, jy = 0) {
    const { back, z } = this.look;
    this.camera.position.set(jx, Math.sin(PITCH) * back + jy, z + Math.cos(PITCH) * back);
    this.camera.lookAt(jx, 0, z);
    this.camera.updateMatrixWorld();
  }
  // The place on the field under a point on the page, and the other way round.
  under(x, y) {
    this.ray.setFromCamera({ x: x / this.size.w * 2 - 1, y: 1 - y / this.size.h * 2 }, this.camera);
    const hit = this.ray.ray.intersectPlane(this.floor, this.point);
    return hit ? { x: Math.max(-HALF, Math.min(HALF, hit.x)), z: Math.max(FAR + 2, Math.min(0.3, hit.z)) } : null;
  }
  spot(x, y, z) {
    this.point.set(x, y, z).project(this.camera);
    return { x: (this.point.x + 1) / 2 * this.size.w, y: (1 - this.point.y) / 2 * this.size.h };
  }

  // For a new season.
  clear() {
    this.bitList = [];
    this.splatList = [];
    this.ringList = [];
  }

  // ---- what happens ----
  happen(e) {
    if (e.type === 'shred') {
      const big = e.boss ? 60 : Math.round(4 + e.size * 6);
      this.burst(e.x, 0.7, 0.5, big, JUICE[e.kind], 7 + e.size * 3, 0.1 + e.size * 0.12, 0.9);
      this.spin = Math.min(3, this.spin + 0.15);
      if (e.boss) this.shake = 1;
    } else if (e.type === 'squash') {
      this.burst(e.x, 0.4, e.z, 4, JUICE[e.kind], 4, 0.12);
      this.splat(e.x, e.z, e.size * (0.9 + Math.random() * 0.5), JUICE[e.kind]);
    } else if (e.type === 'rot') this.burst(e.x, 0.2, e.z, 3, 0x6b4a34, 2, 0.12);
    else if (e.type === 'thump') {
      this.bang = 1;
      if (e.n) this.ring(e.x, e.z, 0.4, this.reach, 0xfff0a0, 0.22);
    } else if (e.type === 'boom') {
      this.ring(e.x, e.z, 0.3, e.r, 0xc8f07a, 0.35);
      this.burst(e.x, 0.4, e.z, 9, 0x8fd04a, 6, 0.16);
    } else if (e.type === 'pop') {
      this.ring(e.x, e.z, 0.3, e.r, 0xff6a2a, 0.4);
      this.burst(e.x, 0.6, e.z, 12, 0xffb02a, 7, 0.18);
    } else if (e.type === 'vinegar') {
      this.ring(e.x, e.z, 0.3, 2.2, 0xd8f08a, 0.4);
    } else if (e.type === 'trick') {
      const color = { muck: 0x9a6a3a, gust: 0xe8f4ff, cold: 0x9ae0ff, turbo: 0xff7a3a }[e.id];
      if (e.id === 'muck') {
        this.shake = Math.max(this.shake, 0.6);
        this.burst(e.x, 0.8, e.z, 70, 0x7a4a2a, 13, 0.3);
        this.splat(e.x, e.z, 3, 0x4a2c1c);
        this.ring(e.x, e.z, 0.5, 3.2, color, 0.45);
      } else if (e.id === 'gust') for (let i = 0; i < 3; i++) this.ring(e.x, e.z + i, 0.5, 4.6 - i, color, 0.5 + i * 0.15);
      else if (e.id === 'cold') for (let i = 0; i < 8; i++) this.ring((i % 2 ? 1 : -1) * 3.4, -2.5 - i * 2.7, 0.3, 3.2, color, 0.5 + i * 0.08);
      else this.spin = 3;
    } else if (e.type === 'bite') {
      this.blink = 1;
      this.burst(e.x, 0.8, 1.7, 3, 0xa87148, 5, 0.15);
    } else if (e.type === 'found') {
      this.ring(e.x, e.z, 0.4, 3, 0xffd23a, 0.7);
      this.burst(e.x, 1, e.z, 36, 0xffd23a, 9, 0.18);
    } else if (e.type === 'split') this.burst(e.x, 2, e.z, 24, 0xe0b878, 8, 0.24);
    else if (e.type === 'stopped') {
      this.ring(e.x, e.z, 1, 4, 0xffffff, 0.5);
      this.shake = Math.max(this.shake, 0.4);
    } else if (e.type === 'fire') {
      this.shake = Math.max(this.shake, 0.4);
      for (let i = 0; i < 6; i++) this.burst(e.x * (1 - i / 6), 2 + Math.sin(i / 2) * 2, e.z * (1 - i / 6), 5, 0xff7a1a, 3, 0.26);
    } else if (e.type === 'lost') this.shake = 1;
  }
  ring(x, z, from, to, color, last) {
    if (this.ringList.length < 30) this.ringList.push({ x, z, from, to, color, last, t: 0 });
  }
  splat(x, z, size, color) {
    if (this.splatList.length >= MAX_SPLATS) this.splatList.shift();
    this.splatList.push({ x, z, size, color, t: 0, long: 0.7 + Math.random() * 0.5 });
  }
  burst(x, y, z, count, color, speed, size, forward = 0) {
    const r = Math.random;
    for (let i = 0; i < count && this.bitList.length < MAX_BITS; i++) {
      const a = r() * 7, v = speed * (0.3 + r() * 0.7);
      this.bitList.push({ x: x + (r() - 0.5) * 0.4, y, z, vx: Math.cos(a) * v * 0.45, vy: v * (0.5 + r() * 0.6), vz: Math.sin(a) * v * 0.45 + forward * v * 0.35, spin: r() * 6, t: 0.5 + r() * 0.5, size: size * (0.5 + r()), color });
    }
  }

  // ---- every frame ----
  // Places one of a crowd: turned by `yaw`, tipped forward by `pitch`, leaning by `roll`.
  place(mesh, i, x, y, z, sx, sy = sx, sz = sx, yaw = 0, pitch = 0, roll = 0) {
    const m = mesh.instanceMatrix.array, o = i * 16;
    const cy = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    m[o] = (cy * cr + s * sp * sr) * sx; m[o + 1] = cp * sr * sx; m[o + 2] = (-s * cr + cy * sp * sr) * sx; m[o + 3] = 0;
    m[o + 4] = (-cy * sr + s * sp * cr) * sy; m[o + 5] = cp * cr * sy; m[o + 6] = (s * sr + cy * sp * cr) * sy; m[o + 7] = 0;
    m[o + 8] = s * cp * sz; m[o + 9] = -sp * sz; m[o + 10] = cy * cp * sz; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
  }
  tint(mesh, i, r, g = r, b = r) {
    const a = mesh.instanceColor.array;
    a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b;
  }
  shadeOf(color) {
    if (!this.colors.has(color)) this.colors.set(color, new THREE.Color(color));
    return this.colors.get(color);
  }
  paintOne(mesh, i, color, more = 1) {
    const c = this.shadeOf(color);
    this.tint(mesh, i, c.r * more, c.g * more, c.b * more);
  }
  done(mesh, count) {
    mesh.count = count;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, count * 16);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.clearUpdateRanges();
    mesh.instanceColor.addUpdateRange(0, count * 3);
    mesh.instanceColor.needsUpdate = true;
  }
  draw(sim, dt) {
    this.time += dt;
    this.reach = sim.stats.reach;
    this.dark = 0;
    this.drawVeg(sim, dt);
    this.drawCrew(sim);
    this.drawShots(sim);
    this.drawHand(sim, dt);
    this.drawEffects(sim, dt);
    this.done(this.shades, this.dark);
    this.spin += ((sim.turbo ? 3 : 0.8 + sim.heat * 0.6) - this.spin) * Math.min(1, dt * 3);
    this.rollers[0].rotation.x += this.spin * dt * 7;
    this.rollers[1].rotation.x -= this.spin * dt * 7;
    this.twin.visible = !!sim.perk('twin');
    this.twin.rotation.x += dt * 9;
    this.steel.emissiveIntensity = sim.turbo ? 0.75 : sim.level('hot') ? sim.heat * 0.3 : 0;
    this.blink = Math.max(0, this.blink - dt * 4);
    this.gateSkin.emissive.setRGB(this.blink * 0.7, 0, 0);
    // The gate leans as it gives way.
    const { horde } = sim;
    this.gate.rotation.x = horde ? (1 - Math.max(0, horde.gate / horde.max)) * 0.5 : 0;
    const heap = Math.min(2.6, 0.6 + Math.log10(1 + sim.mulch) * 0.2);
    this.heap.scale.set(heap, heap * 0.8, heap);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const jolt = calm.matches || !dt ? 0 : this.shake * this.shake * 0.5;
    this.aim((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    this.renderer.render(this.scene, this.camera);
  }
  shade(x, z, size) {
    if (this.dark < MAX_VEG + 80) this.place(this.shades, this.dark++, x, 0.02, z, size, 1, size);
  }
  drawVeg(sim, dt) {
    const counts = Object.fromEntries(Object.keys(this.herds).map(k => [k, 0]));
    let stars = 0, bossSeen = null;
    const cold = sim.cold > 0;
    for (const v of sim.veg) {
      const s = v.size * 1.25;
      if (v.boss) { bossSeen = v; continue; }
      const mesh = this.herds[v.kind], i = counts[v.kind];
      if (i >= mesh.instanceMatrix.count) continue;
      counts[v.kind]++;
      let gait = this.gaits.get(v);
      if (!gait) this.gaits.set(v, gait = { t: v.wander * 3, down: 0, up: v.z > FAR + 3 ? 1 : 0 });
      gait.t += dt * (cold ? 1 : 4 + v.speed * 3);
      gait.up = Math.min(1, gait.up + dt * 2.5);
      const grow = v.gold ? 1 : gait.up, glow = v.hurt > 0 ? 1.9 : 1;
      if (v.flat) {
        gait.down = Math.min(1, gait.down + dt * 6);
        // On its back, face to the sky, browner as it rots.
        const age = Math.min(1, v.flat / 3), at = v.z > -0.6 ? 0.35 : 0;
        this.place(mesh, i, v.x, 0.3 * s + at, v.z + 0.9 * s, s * 0.95, s * 0.8, s * 0.55, Math.sin(v.wander * 5) * 0.8, -1.45 * gait.down, 0);
        this.tint(mesh, i, 0.45 + age * 0.55, 0.38 + age * 0.62, 0.35 + age * 0.65);
        if (stars < 118 && v.flat > 1.5) for (let k = 0; k < 2; k++) {
          const a = this.time * 5 + k * Math.PI + v.wander;
          this.place(this.stars, stars, v.x + Math.cos(a) * s * 0.8, 1.3 * s + 0.25, v.z - s * 0.6 + Math.sin(a) * s * 0.5, 0.08);
          this.tint(this.stars, stars++, 1, 0.85, 0.2);
        }
        this.shade(v.x, v.z, s * 1.15);
        continue;
      }
      const step = Math.sin(gait.t), eaten = v.chewed ? 0.3 + 0.7 * v.hp / v.max : 1, dip = v.chewed ? -s * 1.2 * (1 - v.hp / v.max) : 0;
      const yaw = v.gold ? v.way * Math.PI / 2 : Math.sin(gait.t * 0.31) * 0.25, sweep = v.swept ? 0.5 : 0;
      this.place(mesh, i, v.x + (v.chewed ? (Math.random() - 0.5) * 0.1 : 0), Math.abs(step) * 0.1 * s + dip - (1 - grow) * s * 2.4, v.z + (v.chewed ? 0.15 : 0), s, s * (1 + step * 0.04), s, yaw, 0.12 + sweep * 0.6 + (v.chewed ? 0.4 * (1 - eaten) : 0), step * 0.16);
      const wet = v.wet ? 0.75 : 1;
      if (cold) this.tint(mesh, i, 0.6 * glow, 0.85 * glow, 1.25 * glow);
      else this.tint(mesh, i, wet * glow, (v.wet ? 0.92 : 1) * glow, (v.wet ? 1.15 : 1) * glow);
      this.shade(v.x, v.z, s * 0.95);
      if (v.kind === 'garlic' && !sim.has('garlic', 'black') && dt && Math.random() < dt * 5) this.bitList.length < MAX_BITS && this.bitList.push({ x: v.x + Math.random() * 2 - 1, y: 1, z: v.z + Math.random() * 2 - 1, vx: 0, vy: 1.6, vz: 0, spin: 0, t: 0.8, size: 0.16, color: 0xb8e06a, light: true });
    }
    for (const kind in this.herds) this.done(this.herds[kind], counts[kind]);
    this.done(this.stars, stars);
    for (const id in this.bosses) this.bosses[id].visible = bossSeen?.boss === id;
    if (!bossSeen) return;
    const v = bossSeen, b = this.bosses[v.boss] ??= this.makeBoss(v.boss), step = Math.sin(this.time * (v.mood === 'charge' ? 16 : 4)), glow = v.mood === 'glow' ? 0.55 + 0.4 * Math.sin(this.time * 18) : v.hurt ? 0.2 : 0;
    b.position.set(v.x, Math.abs(step) * 0.2, v.z);
    b.scale.set(v.size, v.size * (v.mood === 'glow' ? 0.9 : 1), v.size);
    b.rotation.set(v.mood === 'charge' ? 0.4 : 0.08, 0, step * 0.09);
    b.material.emissive.setRGB(glow, glow * 0.5, 0.05 * glow);
    this.shade(v.x, v.z, v.size * 1.1);
  }
  makeBoss(id) {
    const mesh = new THREE.Mesh(BOSS_SHAPES[id](), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.scene.add(mesh);
    return mesh;
  }
  drawCrew(sim) {
    const counts = Object.fromEntries(Object.keys(this.troops).map(k => [k, 0]));
    for (const t of sim.troops) {
      const i = counts[t.kind]++, kick = Math.max(0, 1 - t.fired * 5), mesh = this.troops[t.kind];
      this.place(mesh, i, t.x, TERRACE + Math.abs(Math.sin(this.time * 3 + t.x * 5)) * 0.03 + sim.heat * Math.abs(Math.sin(this.time * 11 + t.x * 3)) * 0.12, t.z + kick * 0.14, 0.62, 0.62, 0.62, -(t.look ?? 0) * 0.8, kick * 0.12, 0);
    }
    for (const kind in this.troops) this.done(this.troops[kind], counts[kind]);
  }
  drawShots(sim) {
    let balls = 0, forks = 0;
    const ball = (x, y, z, size, color) => {
      if (balls >= MAX_SHOTS * 3) return;
      this.place(this.balls, balls, x, y, z, size);
      this.paintOne(this.balls, balls++, color);
    };
    for (const s of sim.shots) {
      if (s.t < 0) continue;
      const k = s.t / s.last, from = s.kind === 'chunk' ? 0.3 : TERRACE + 1, x = s.x + (s.toX - s.x) * k, z = s.z + (s.toZ - s.z) * k, high = { pea: 0.3, hose: 0.7, fork: 0.5, mortar: 7, bees: 1.2, chunk: 1.4 }[s.kind], y = from * (1 - k) + 0.6 * k + Math.sin(k * Math.PI) * high;
      if (s.kind === 'fork') {
        if (forks < 60) this.place(this.forks, forks++, x, y, z, s.lucky ? 1.6 : 1.1, undefined, undefined, Math.atan2(s.x - s.toX, s.z - s.toZ), 0, 0);
      } else if (s.kind === 'pea') ball(x, y, z, s.lucky ? 0.26 : 0.15, s.lucky ? 0xffe03a : 0x9af04a);
      else if (s.kind === 'mortar') ball(x, y, z, 0.36, 0x6fb83a);
      else if (s.kind === 'chunk') ball(x, y, z, 0.2, 0x8fd04a);
      else if (s.kind === 'hose') for (let i = 0; i < 3; i++) ball(x + (s.x - s.toX) * i * 0.03, y + i * 0.05, z + (s.z - s.toZ) * i * 0.03, 0.17 - i * 0.03, 0x7ad0ff);
      else for (let i = 0; i < 3; i++) ball(x + Math.sin(this.time * 20 + i * 2) * 0.25, y + Math.cos(this.time * 23 + i * 2) * 0.2, z + i * 0.15, 0.1, i % 2 ? 0x3a2430 : 0xffc21a);
    }
    this.done(this.balls, balls);
    this.done(this.forks, forks);
  }
  drawHand(sim, dt) {
    const h = sim.hand, r = sim.stats.reach, sweeping = (h.down || h.flick > 0) && (h.speed ?? 0) > 2.5;
    this.hoop.position.set(h.x, 0.08, h.z);
    this.hoop.scale.set(r, 1, r);
    this.hoop.material.color.setHex(sweeping ? 0x9af0ff : 0xfff0a0);
    this.hoop.material.opacity = h.down ? 1 : 0.55;
    this.disc.position.set(h.x, 0.05, h.z);
    this.disc.scale.set(r, 1, r);
    this.disc.visible = h.down;
    this.bang = Math.max(0, this.bang - dt * 6);
    this.mallet.visible = h.down && !sweeping;
    this.broom.visible = sweeping;
    this.mallet.position.set(h.x, (1 - this.bang) * 1.3, h.z + (1 - this.bang) * 0.4);
    this.mallet.rotation.x = (1 - this.bang) * 0.7;
    const wide = Math.max(1, r * 0.8);
    this.broom.scale.set(wide, 1, 1);
    this.broom.position.set(h.x, 0, h.z);
    this.broom.rotation.z = Math.sin(this.time * 14) * 0.08;
  }
  drawEffects(sim, dt) {
    let n = 0;
    for (const s of this.splatList) {
      s.t += dt;
      const size = s.size * Math.min(1, 0.5 + s.t * 5) * Math.min(1, (9 - s.t) / 3);
      if (size <= 0) continue;
      this.place(this.splats, n, s.x, 0.012 + n * 0.0002, s.z, size, 1, size * s.long);
      this.paintOne(this.splats, n++, s.color, 0.55);
    }
    this.splatList = this.splatList.filter(s => s.t < 9);
    for (const p of sim.puddles) if (n < MAX_SPLATS) {
      this.place(this.splats, n, p.x, 0.035, p.z, p.r * Math.min(1, p.left), 1, p.r * Math.min(1, p.left));
      this.paintOne(this.splats, n++, 0x7aa02a, 0.8);
    }
    this.done(this.splats, n);
    n = 0;
    for (const r of this.ringList) {
      r.t += dt;
      const k = Math.min(1, r.t / r.last), size = r.from + (r.to - r.from) * (1 - (1 - k) ** 2);
      this.place(this.rings, n, r.x, 0.15, r.z, size, 1 + (1 - k) * 2, size);
      this.paintOne(this.rings, n++, r.color, 1 - k * 0.6);
    }
    this.ringList = this.ringList.filter(r => r.t < r.last);
    this.done(this.rings, n);
    n = 0;
    for (const b of this.bitList) {
      b.t -= dt;
      if (!b.light) b.vy -= 20 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < 0.06) { b.y = 0.06; b.vy *= -0.3; b.vx *= 0.6; b.vz *= 0.6; }
      const size = b.size * Math.min(1, Math.max(0, b.t) * 4);
      this.place(this.bits, n, b.x, b.y, b.z, size, size, size, b.spin + b.t * 5, b.t * 6);
      this.paintOne(this.bits, n++, b.color);
    }
    this.bitList = this.bitList.filter(b => b.t > 0);
    this.done(this.bits, n);
  }
}
