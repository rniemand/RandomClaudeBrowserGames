// Draws a Sim and never changes it.

const SKINS = [0xa3b88c, 0x93b096, 0xaeb79c, 0x9aada4, 0xb4b98e], SHIRTS = [0x5b7089, 0x8a4f45, 0x6d7a4c, 0x8c7a5c, 0x74597a, 0x4f7a78, 0xa08a4e, 0x9a9890], TROUSERS = [0x3d4350, 0x4c4236, 0x35424a, 0x574a40, 0x40403c], HAIRS = [0x3a2c22, 0x6b5136, 0x8c8a84, 0x22201f, 0x8a4a2a, 0xc2a878];
const OUTFIT = {
  jogger: { hat: 'band', hatColor: 0xe0483a, top: 'jumper', shirt: 0xc65a35, legs: 0x3a4a78 },
  bucket: { hat: 'bucket', hatColor: 0xb9c2c9 },
  gardener: { hat: 'straw', hatColor: 0xd9b765, top: 'shirt', shirt: 0x7c8f4e, legs: 0x4a5a78 },
  builder: { hat: 'hardhat', hatColor: 0xf2b41c, top: 'shirt', shirt: 0x5a6a80, legs: 0x3f4a5c, over: 'vest', overColor: 0xf07a1c },
  mayor: { hat: 'tophat', hatColor: 0x2a2a33, top: 'suit', shirt: 0x3d4257, legs: 0x2f3240, over: 'chain', overColor: 0xe8b53a },
  cook: { hat: 'chefhat', hatColor: 0xf4f1ea, top: 'shirt', shirt: 0xe6e2da, legs: 0x55585e, over: 'apron', overColor: 0xf6f3ec },
  mover: { hat: 'flatcap', hatColor: 0x6a5a48, top: 'jumper', shirt: 0x4a7a9a, legs: 0x4c4236 },
};
const ROOM = 48, BITS = 260, DROPS = 320, DECALS = 80, FLOWERS = 140;
const tone = new THREE.Color(), spare = new THREE.Object3D(), NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = new THREE.Vector3(0, 0, 1), side = new THREE.Vector3(), spun = new THREE.Quaternion();

// Many of the same part, each with a place, a colour and paint of its own.
class Crowd {
  constructor(scene) {
    const cloth = painted(), metal = painted({ metalness: 0.8, roughness: 0.42 });
    this.parts = {};
    for (const [name, shape] of Object.entries(zombieShapes())) {
      const mesh = new THREE.InstancedMesh(shape, name === 'bucket' || name === 'chain' ? metal : cloth, ROOM * (/thigh|shin|arm/.test(name) ? 2 : 1));
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 3), 3);
      mesh.paint = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 4), 4);
      shape.setAttribute('aPaint', mesh.paint);
      mesh.room = mesh.count;
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.parts[name] = mesh;
      scene.add(mesh);
    }
    // One set of joints, moved for every zombie in turn.
    const joint = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
    const j = this.j = { root: new THREE.Object3D() };
    j.tilt = joint(j.root, 0, 0, 0);
    j.hips = joint(j.tilt, 0, 0.92, 0);
    j.torso = joint(j.hips, 0, 0.02, 0);
    j.head = joint(j.torso, 0, 0.585, 0.01);
    j.arms = [-1, 1].map(s => joint(j.torso, s * 0.205, 0.455, 0));
    j.elbows = j.arms.map(a => joint(a, 0, -0.25, 0));
    j.legs = [-1, 1].map(s => joint(j.hips, s * 0.088, -0.04, 0));
    j.knees = j.legs.map(l => joint(l, 0, -0.42, 0));
  }
  begin() { for (const p of Object.values(this.parts)) p.count = 0; }
  end() { for (const p of Object.values(this.parts)) { p.visible = p.count > 0; p.instanceMatrix.needsUpdate = p.instanceColor.needsUpdate = p.paint.needsUpdate = true; } }
  put(name, joint, color, paint) {
    const mesh = this.parts[name];
    if (mesh.count >= mesh.room) return;
    mesh.setMatrixAt(mesh.count, joint.matrixWorld);
    mesh.instanceColor.setXYZ(mesh.count, ...tone.set(color));
    mesh.paint.setXYZW(mesh.count++, ...paint);
  }
  zombie(q, time) {
    const { j } = this, s = q.seed, pickOf = (list, k) => list[Math.floor(s * k * 97) % list.length];
    const run = q.kind === 'jogger', w = q.step * (run ? 1.35 : 2), swing = Math.sin(w), other = Math.sin(w + Math.PI), limp = 0.6 + s * 0.4, idle = Math.sin(time * 1.6 + s * 20);
    const amp = run ? 0.85 : 0.42;
    j.root.position.set(q.x, 0, q.z);
    j.root.rotation.set(0, q.yaw, 0);
    j.root.scale.setScalar(q.scale);
    j.tilt.rotation.set(0, 0, 0);
    j.tilt.position.set(0, 0, 0);
    j.hips.position.y = 0.92 - Math.abs(swing) * 0.025;
    j.hips.rotation.set(0, swing * 0.12, swing * (run ? 0.03 : 0.07));
    j.torso.rotation.set((run ? 0.2 : 0.14) - q.hurt * 0.5, -swing * 0.2 + q.hurt * Math.sin(time * 40) * 0.1, -swing * 0.06 + (s - 0.5) * 0.2);
    j.head.rotation.set(-0.05 + idle * 0.05 - q.hurt * 0.5, idle * 0.12, (s - 0.5) * 0.6 + swing * 0.07);
    j.legs[0].rotation.set(-swing * amp, 0, 0.03);
    j.legs[1].rotation.set(-other * amp * limp, 0, -0.03);
    // A knee bends while its leg comes forward.
    j.knees[0].rotation.x = Math.max(0, Math.cos(w)) * amp * (run ? 1.6 : 1) + 0.06;
    j.knees[1].rotation.x = Math.max(0, Math.cos(w + Math.PI)) * amp * limp * (run ? 1.6 : 1) + 0.06;
    const reach = s < 0.33 ? [1.35, 1.2] : s < 0.66 ? [1.25, 0.25] : [0.35, 1.1];
    for (const i of [0, 1]) {
      const back = i ? swing : other;
      j.arms[i].rotation.set(run ? back * 0.9 : -reach[i] + idle * 0.08 + back * 0.12, 0, (i ? 1 : -1) * (run ? 0.16 : 0.1));
      j.elbows[i].rotation.set(run ? -1.5 : -0.25 - (1.4 - reach[i]) * 0.2, 0, 0);
    }
    const t = q.t, both = (x, e, z = 0.15) => { for (const i of [0, 1]) { j.arms[i].rotation.set(x, 0, (i ? 1 : -1) * z); j.elbows[i].rotation.x = e; } };
    if (q.state === 'rise') {
      const up = smooth(0, 1.3, t);
      j.tilt.position.y = -1.9 * (1 - up);
      both(mix(-2.9, -1.2, smooth(0.9, 1.6, t)), -0.2 - 0.3 * Math.sin(t * 9) ** 2);
      j.torso.rotation.z += Math.sin(t * 8) * 0.12 * (1 - up);
    } else if (q.state === 'swing') {
      const x = t < 0.5 ? mix(-1, -2.6, smooth(0, 0.45, t)) : mix(-2.6, -0.9, smooth(0.5, 0.68, t));
      both(x, -0.35, t < 0.5 ? 0.35 : 0.02);
      j.torso.rotation.x = t < 0.5 ? -0.15 : 0.35 * (1 - smooth(0.7, 1.1, t));
    } else if (q.state === 'throw') {
      j.arms[1].rotation.x = t < 0.7 ? mix(-0.5, -3.3, smooth(0, 0.55, t)) : mix(-3.3, -0.9, smooth(0.7, 0.86, t));
      j.elbows[1].rotation.x = t < 0.7 ? -1 : -0.1;
      j.torso.rotation.set(t < 0.7 ? -0.2 : 0.3, t < 0.7 ? -0.4 : 0.3, 0);
    } else if (q.state === 'call') {
      both(-2.8 + Math.sin(t * 12) * 0.15, -0.3, 0.35);
      j.torso.rotation.x = -0.25;
    } else if (q.state === 'charge') {
      if (t < 0.9) { j.torso.rotation.x = 0.5; j.torso.rotation.z = Math.sin(t * 40) * 0.05; both(0.7, -0.4); } else { j.torso.rotation.x = 0.6; both(0.9, -0.2, 0.4); }
      j.head.rotation.x = -0.4;
    } else if (q.state === 'down') {
      // Over backwards with a small bounce, then a good night's sleep.
      const fall = smooth(0, 0.55, t), bounce = t > 0.55 ? Math.abs(Math.sin((t - 0.55) * 9)) * Math.exp(-(t - 0.55) * 7) * 0.12 : 0;
      j.tilt.rotation.x = -Math.PI / 2 * fall ** 2 + bounce;
      j.tilt.rotation.z = (s - 0.5) * 0.5 * fall;
      j.tilt.position.y = 0.13 * fall - smooth(2.4, 3.15, t) * 0.5;
      both(mix(-1.2, -0.1, smooth(0.2, 0.8, t)), -0.2, mix(0.2, 0.9, fall));
      for (const i of [0, 1]) { j.legs[i].rotation.set(0, 0, (i ? 1 : -1) * 0.14); j.knees[i].rotation.x = 0.1; }
      j.hips.position.y = 0.92;
      j.hips.rotation.set(0, 0, 0);
      j.torso.rotation.set(Math.sin(t * 3) * 0.02, 0, 0);
      j.head.rotation.set(-0.1, (s - 0.5) * 1.2, 0);
    }
    j.root.updateMatrixWorld(true);
    const look = OUTFIT[q.boss?.id ?? q.kind] ?? {}, c = tone.set(q.color), paint = [c.r, c.g, c.b, Math.floor(s * 60) + 0.01 + q.paint * 0.97];
    const skin = pickOf(SKINS, 1), shirt = look.shirt ?? pickOf(SHIRTS, 1.7), legs = look.legs ?? pickOf(TROUSERS, 2.3), hair = pickOf(HAIRS, 3.1);
    this.put(look.top ?? pickOf(['shirt', 'jumper', 'suit', 'shirt'], 2.9), j.torso, shirt, paint);
    this.put('hips', j.hips, legs, paint);
    this.put('head', j.head, skin, paint);
    for (const i of [0, 1]) {
      this.put('uparm', j.arms[i], shirt, paint); this.put('forearm', j.elbows[i], skin, paint);
      this.put('thigh', j.legs[i], legs, paint); this.put('shin', j.knees[i], legs, paint);
    }
    const covered = look.hat && look.hat !== 'band' && (q.kind !== 'bucket' || q.hat > 0);
    this.put(covered ? 'bald' : pickOf(['mop', 'bun', 'bald', 'mop'], 3.7), j.head, hair, paint);
    if (look.hat && (q.kind !== 'bucket' || q.hat > 0)) this.put(look.hat, j.head, look.hatColor, q.kind === 'bucket' ? [...paint.slice(0, 3), Math.floor(s * 60) + 0.01 + 0.8 * (1 - within(q.hat / (q.max * KINDS.bucket.hat), 0, 1))] : paint);
    if (look.over) this.put(look.over, j.torso, look.overColor, paint);
  }
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.08, 260);
    this.camera.rotation.order = 'YXZ';
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 30, 170);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.position.set(13, 27, 14);
    this.sun.target.position.set(0, 0, -18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -24, near: 1, far: 100 });
    this.scene.add(this.sun, this.sun.target);
    // Light from below, as cobbles throw some back.
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8468, 0.35));
    for (const [x, z] of [[-9.4, -5], [9.4, -11.2], [-9.4, -28]]) { const l = new THREE.PointLight(0xffc070, 22, 13, 1.8); l.position.set(x, 3.9, z); this.scene.add(l); }
    this.scene.add(buildTown());
    this.crowd = new Crowd(this.scene);

    const many = (shape, material, n, shadow) => {
      const mesh = new THREE.InstancedMesh(shape, material, n);
      mesh.frustumCulled = false;
      mesh.castShadow = !!shadow;
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      for (let i = 0; i < n; i++) mesh.setMatrixAt(i, NOWHERE);
      this.scene.add(mesh);
      return mesh;
    };
    const wet = new THREE.MeshStandardMaterial({ roughness: 0.18 });
    this.balls = many(new THREE.SphereGeometry(1, 12, 9), wet, 140);
    this.drips = many(new THREE.SphereGeometry(1, 7, 5), wet, DROPS);
    this.drops = Array.from({ length: DROPS }, () => ({ life: 0 }));
    this.nextDrop = 0;
    this.decals = [1, 2, 3].map(seed => {
      const m = many(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: splatPicture(seed), transparent: true, depthWrite: false, roughness: 0.22, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), DECALS);
      m.receiveShadow = true;
      m.renderOrder = 1;
      return m;
    });
    this.nextDecal = 0;
    // Where a zombie fell asleep, a flower comes up.
    this.stems = many(mergeGeometries([part(ROD, 0x4f8a3a, [0, 0.12, 0], [0.008, 0.24, 0.008]), part(BALL, 0x5f9a44, [0.05, 0.07, 0], [0.05, 0.008, 0.02], [0, 0, 0.6]), part(BALL, 0x5f9a44, [-0.045, 0.1, 0.01], [0.045, 0.008, 0.02], [0, 0.4, -0.6]), part(BALL, 0xf2c83a, [0, 0.25, 0.012], [0.024])]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), FLOWERS, true);
    this.petals = many(mergeGeometries(Array.from({ length: 7 }, (_, i) => part(BALL, 0xffffff, [Math.cos(i * 0.9) * 0.05, 0.25 + Math.sin(i * 0.9) * 0.05, 0], [0.033, 0.022, 0.008], [0, 0, i * 0.9]))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), FLOWERS, true);
    this.flowers = [];
    this.bits = many(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS);
    this.bitAt = Array.from({ length: BITS }, () => [Math.random() * 30, Math.random() * 11, Math.random() * 34, Math.random() * 6]);
    this.turnips = Array.from({ length: 14 }, () => {
      const g = new THREE.Group();
      g.turnip = new Kit().add(BALL, solid(0xd9a9c4, 0.5), [0, 0, 0], [0.13, 0.12, 0.13]).add(SPIKE, solid(0xeadfe0, 0.6), [0, -0.15, 0], [0.04, 0.14, 0.04], [Math.PI, 0, 0]).add(SPIKE, solid(0x5f9a3c, 0.8), [0, 0.17, 0], [0.05, 0.18, 0.02]).build();
      g.pie = new Kit().rod(solid(0xc98a45, 0.7), 0.17, 0.08, [0, 0, 0], [], 0.21, 22).add(BALL, solid(0xfff3de, 0.7), [0, 0.04, 0], [0.18, 0.08, 0.18]).add(BALL, solid(0xd0253a, 0.3), [0, 0.13, 0], [0.04]).build();
      g.add(g.turnip, g.pie);
      this.scene.add(g);
      return g;
    });
    this.tins = Array.from({ length: 5 }, () => { const m = dropModel('rainbow'); m.scale.setScalar(0.5); this.scene.add(m); return m; });
    this.loot = Object.fromEntries(['heart', 'rainbow', 'purse'].map(k => [k, Array.from({ length: 6 }, () => { const m = dropModel(k); this.scene.add(m); return m; })]));
    this.lids = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(this.crowd.parts.bucket.geometry.clone(), solid(0xb9c2c9, 0.4, 0.8)); m.geometry.deleteAttribute('aPaint'); m.life = 0; m.castShadow = true; this.scene.add(m); return m; });
    this.sprinklers = SPRINKLERS.map(s => { const m = sprinklerModel(); m.position.set(s.x, s.y - 0.1, s.z); this.scene.add(m); return m; });
    const zed = picture(64, 64, c => { c.font = 'bold 54px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#2a3560'; c.strokeText('z', 32, 46); c.fillStyle = '#fff'; c.fillText('z', 32, 46); }, { repeat: false });
    this.zeds = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zed, transparent: true, depthWrite: false })); s.life = 0; s.visible = false; this.scene.add(s); return s; });
    this.mist = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.life = 0; m.visible = false; this.scene.add(m); return m; });

    // What the player holds is drawn over everything, so that it never pokes into a wall.
    this.hands = new THREE.Scene();
    this.handCamera = new THREE.PerspectiveCamera(50, 1, 0.01, 6);
    this.handSun = new THREE.DirectionalLight(0xffffff, 3);
    this.handSun.position.set(1.5, 3, 2);
    this.hands.add(this.handSun, new THREE.HemisphereLight(0xffffff, 0x8a7a68, 0.5));
    this.guns = {};
    this.kick = this.bob = this.shake = this.swayX = this.swayY = 0;
    this.quality = 1;
    this.slow = this.watched = 0;
    this.time = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    if (this.quality < 1) { this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.quality); this.renderer.setSize(w, h, false); }
    this.size = { w, h };
    this.tall = w / h < 1;
    this.handCamera.aspect = w / h;
    this.handCamera.fov = this.tall ? 62 : 50;
    this.handCamera.updateProjectionMatrix();
  }
  dress(dawns) {
    const s = SEASONS[dawns % SEASONS.length];
    if (this.season === s) return;
    this.season = s;
    this.sky?.dispose();
    this.sky = skyPicture(s);
    for (const scene of [this.scene, this.hands]) scene.environment = this.sky;
    this.scene.background = this.sky;
    this.scene.environmentIntensity = this.hands.environmentIntensity = s.air;
    this.scene.fog.color.set(s.fog);
    this.sun.color.set(s.sun);
    this.handSun.color.set(s.sun);
    this.sun.intensity = s.bright;
    this.handSun.intensity = s.bright * 0.8;
    SNOW.value = s.snow;
    LEAVES().color.set(s.leaf);
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, tone.set(s.bits[i % s.bits.length]));
    this.bits.instanceColor.needsUpdate = true;
  }
  reset(sim) {
    this.dress(sim.dawns);
    this.flowers = [];
    for (const list of [this.stems, this.petals, ...this.decals]) { for (let i = 0; i < list.count; i++) list.setMatrixAt(i, NOWHERE); list.instanceMatrix.needsUpdate = true; }
    for (const m of [...this.lids, ...this.zeds, ...this.mist]) m.life = 0;
    for (const d of this.drops) d.life = 0;
    this.lost = 0;
  }
  // ---- paint in the air and on things ----
  spray(x, y, z, color, n, speed, size = 0.028, up = 1.5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = speed * Math.random();
      Object.assign(this.drops[this.nextDrop], { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (Math.random() - 0.3) * speed + up, life: 0.9, size: size * (0.5 + Math.random()) });
      this.drips.setColorAt(this.nextDrop, tone.set(color));
      this.nextDrop = (this.nextDrop + 1) % DROPS;
    }
    this.drips.instanceColor.needsUpdate = true;
  }
  splat(x, y, z, n, color, size) {
    const i = this.nextDecal++, mesh = this.decals[i % 3], at = Math.floor(i / 3) % DECALS;
    // Slightly off the wall, each a little further, so that they do not flicker.
    const off = 0.012 + (i % 40) * 0.0004 + (n[1] ? 0.055 * (Math.abs(x) > 10 || z < -44) : 0.07 * (Math.abs(x) > 11.8));
    spare.position.set(x + n[0] * off, (n[1] && y < 0.06 ? 0 : y) + n[1] * off, z + n[2] * off);
    spare.quaternion.setFromUnitVectors(UP, side.set(...n)).multiply(spun.setFromAxisAngle(UP, Math.random() * 6.28));
    spare.scale.setScalar(size * (0.8 + Math.random() * 0.5));
    spare.updateMatrix();
    mesh.setMatrixAt(at, spare.matrix);
    mesh.setColorAt(at, tone.set(color));
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  flower(x, z, color) {
    const i = (this.planted = ((this.planted ?? -1) + 1) % FLOWERS);
    this.flowers[i] = { x, z, t: -2.6, turn: (Math.random() - 0.5) * 1.6, size: 0.9 + Math.random() * 0.7 };
    this.petals.setColorAt(i, tone.set(color));
    this.petals.instanceColor.needsUpdate = true;
  }
  happen(e, sim) {
    if (e.type === 'fire') { this.kick = 1; this.spray(...this.tip(sim), PAINTS[Math.floor(Math.random() * 8)], 2, 0.8, 0.01, 0.2); }
    if (e.type === 'hit') this.spray(e.x, e.y, e.z, e.color, e.head ? 11 : 6, e.head ? 3.4 : 2.4);
    if (e.type === 'splat') { this.splat(e.x, e.y, e.z, e.n, e.color, 0.5); this.spray(e.x + e.n[0] * 0.1, e.y + 0.05, e.z + e.n[2] * 0.1, e.color, 4, 1.8); }
    if (e.type === 'swat' || e.type === 'mush') this.spray(e.x, e.y, e.z, e.color ?? 0xe8cfd8, 12, 3);
    if (e.type === 'mush' && e.y < 0.2) this.splat(e.x, 0, e.z, [0, 1, 0], 0xd9c0b0, 0.8);
    if (e.type === 'splosh') {
      for (let i = 0; i < 6; i++) this.spray(e.x, e.y + 0.2, e.z, e.bomb ? PAINTS[(i * 3) % 8] : e.color, e.bomb ? 12 : 6, e.bomb ? 7 : 5, 0.05, 3);
      for (let i = 0; i < (e.bomb ? 9 : 3); i++) { const a = Math.random() * 6.28, r = Math.random() * e.reach * 0.75; this.splat(within(e.x + Math.cos(a) * r, -11.8, 11.8), 0, e.z + Math.sin(a) * r, [0, 1, 0], e.bomb ? PAINTS[(i * 3) % 8] : e.color, e.bomb ? 1.9 : 1.4); }
      const m = this.mist.find(b => b.life <= 0) ?? this.mist[0];
      m.life = 1; m.reach = e.reach; m.position.set(e.x, e.y + 0.3, e.z); m.material.color.set(e.color);
      this.shake = Math.max(this.shake, e.bomb ? 0.5 : 0.2);
    }
    if (e.type === 'rest') {
      this.spray(e.x, 1.1, e.z, e.color, 14, 3.5, 0.034);
      this.splat(e.x, 0, e.z, [0, 1, 0], e.color, 1.5);
      if (Math.abs(e.x) < 11.6 && e.z > -56) this.flower(e.x, e.z, e.color);
      for (let i = 0; i < 2; i++) { const s = this.zeds.find(b => b.life <= 0); if (s) { s.life = 2.6 + i * 0.6; s.wait = 0.8 + i * 0.6; s.position.set(e.x, 0.5, e.z); } }
    }
    if (e.type === 'hat') { const m = this.lids.find(l => l.life <= 0) ?? this.lids[0]; Object.assign(m, { life: 4, vx: (Math.random() - 0.5) * 3, vy: 5, vz: -2 }); m.position.set(e.x, e.y, e.z); }
    if (e.type === 'hug') this.shake = 1;
    if (e.type === 'pick') for (let i = 0; i < 4; i++) this.spray(sim.me.x, 1, sim.me.z - 0.5, PAINTS[i * 2], 5, 3);
    if (e.type === 'clear') for (let i = 0; i < 8; i++) this.spray(sim.me.x - Math.sin(sim.me.yaw) * 5 + (i - 3.5), 3.2, sim.me.z - Math.cos(sim.me.yaw) * 5, PAINTS[i], 14, 4, 0.045, 3);
  }
  // The end of the barrel, in the street.
  tip(sim) {
    const gun = this.guns[sim.gun];
    if (!gun) return [sim.me.x, sim.me.y + EYE, sim.me.z];
    side.copy(gun.tip).applyMatrix4(gun.matrixWorld);
    side.applyEuler(this.camera.rotation).add(this.camera.position);
    return [side.x, side.y, side.z];
  }
  hold(sim, dt) {
    for (const id in this.guns) this.guns[id].visible = id === sim.gun;
    const gun = (this.guns[sim.gun] ??= (() => { const g = buildBlaster(sim.gun); g.scale.setScalar(0.86); this.hands.add(g); return g; })()), { me } = sim;
    this.kick = Math.max(0, this.kick - dt * 9);
    const speed = Math.hypot(me.vx, me.vz);
    this.bob += speed * dt * 1.9;
    const turn = Math.atan2(Math.sin(me.yaw - (this.lastYaw ?? me.yaw)), Math.cos(me.yaw - (this.lastYaw ?? me.yaw)));
    this.swayX += (within(turn / Math.max(dt, 0.004) * 0.012, -0.06, 0.06) - this.swayX) * Math.min(1, dt * 8);
    this.swayY += (within((me.pitch - (this.lastPitch ?? me.pitch)) / Math.max(dt, 0.004) * 0.012, -0.05, 0.05) - this.swayY) * Math.min(1, dt * 8);
    this.lastYaw = me.yaw;
    this.lastPitch = me.pitch;
    const walk = Math.min(1, speed / 4) * (me.y > 0.01 && me.vy ? 0 : 1);
    let dip = 0, roll = 0;
    if (sim.reloading > 0) { const p = 1 - sim.reloading / sim.reloadTime; dip = Math.sin(p * Math.PI); roll = dip * 0.7 + Math.sin(p * 25) * 0.05 * dip; }
    const away = Math.max(sim.swap / 0.35, sim.phase === 'fight' ? 0 : sim.phase === 'down' ? 1 : 0.35), strong = { dabber: 0.7, spreader: 1.7, longshot: 1.6, lobber: 1.6, rainbow: 0.45 }[sim.gun] ?? 0.6;
    gun.position.set(
      (this.tall ? 0.1 : 0.19) + Math.sin(this.bob) * 0.008 * walk + this.swayX,
      (this.tall ? -0.23 : -0.19) - Math.abs(Math.cos(this.bob)) * 0.009 * walk - dip * 0.09 - away * 0.28 + this.swayY + Math.sin(this.time * 1.4) * 0.002,
      -0.55 + this.kick * 0.045 * strong,
    );
    gun.rotation.set(this.kick * 0.09 * strong - dip * 0.35 - away * 0.5, 0.05 + this.swayX * 1.5, roll + this.swayX * 1.4);
    if (gun.spin) { this.whirl = mix(this.whirl ?? 0, sim.input.fire && sim.phase === 'fight' ? 22 : 0, Math.min(1, dt * 5)); gun.spin.rotation.z += this.whirl * dt; }
    gun.updateMatrixWorld(true);
  }
  draw(sim, dt) {
    this.time += dt;
    const { me } = sim, { camera, time } = this;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.lost = sim.phase === 'down' ? Math.min(1, (this.lost ?? 0) + dt * 1.3) : 0;
    const zoom = this.zoomed = mix(this.zoomed ?? 1, sim.blaster.zoom ?? 1, Math.min(1, dt * 9)), wide = this.tall ? 76 : 57;
    camera.fov = 2 * Math.atan(Math.tan(wide / 2 * Math.PI / 180) * zoom) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    const walk = Math.min(1, Math.hypot(me.vx, me.vz) / 4) * (me.y > 0.01 && me.vy ? 0 : 1);
    camera.position.set(me.x, me.y + EYE + Math.sin(this.bob * 2) * 0.022 * walk - this.lost * 0.9, me.z);
    // Being caught means sitting down, not falling over.
    camera.rotation.set(me.pitch + this.kick * 0.006 + Math.sin(time * 47) * 0.012 * this.shake, me.yaw + Math.sin(time * 39) * 0.012 * this.shake, Math.sin(time * 31) * 0.02 * this.shake + this.lost * 0.12);

    this.crowd.begin();
    for (const q of sim.zombies) this.crowd.zombie(q, time);
    this.crowd.end();

    const { balls } = this, from = this.tip(sim);
    let n = 0;
    for (const s of sim.shots) {
      if (n >= 140) break;
      const k = s.mine ? Math.max(0, 1 - s.age / 0.14) : 0, stretch = Math.min(2.4, 1 + Math.hypot(s.vx, s.vy, s.vz) * 0.015), size = s.splash ? 0.085 : 0.036;
      spare.position.set(s.x + (from[0] - me.x) * k, s.y + (from[1] - me.y - EYE) * k, s.z + (from[2] - me.z) * k);
      spare.quaternion.setFromUnitVectors(UP, side.set(s.vx, s.vy, s.vz).normalize());
      spare.scale.set(size, size, size * stretch);
      spare.updateMatrix();
      balls.setMatrixAt(n, spare.matrix);
      balls.setColorAt(n++, tone.set(s.color));
    }
    balls.count = n;
    balls.instanceMatrix.needsUpdate = balls.instanceColor.needsUpdate = true;

    if (Math.random() < dt * 30) this.spray(0, 2.35, -18, 0x9fd4ea, 1, 1.3, 0.03, 1.6);
    for (let i = 0; i < DROPS; i++) {
      const d = this.drops[i];
      if (d.life <= 0) { if (!d.gone) { this.drips.setMatrixAt(i, NOWHERE); d.gone = true; } continue; }
      d.gone = false;
      d.life -= dt;
      d.vy -= 12 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < 0.02) { d.y = 0.02; d.vx = d.vz = d.vy = 0; }
      spare.position.set(d.x, d.y, d.z);
      spare.quaternion.identity();
      spare.scale.setScalar(d.size * Math.min(1, d.life * 3));
      spare.updateMatrix();
      this.drips.setMatrixAt(i, spare.matrix);
    }
    this.drips.instanceMatrix.needsUpdate = true;

    let grew = false;
    this.flowers.forEach((f, i) => {
      if (f.done) return;
      f.t += dt;
      if (f.t <= 0) return;
      const k = Math.min(1, f.t / 0.7);
      grew = true;
      f.done = k === 1;
      spare.position.set(f.x, 0, f.z);
      spare.rotation.set(-0.15, f.turn, 0);
      spare.scale.setScalar(f.size * (k + Math.sin(k * Math.PI) * 0.25));
      spare.updateMatrix();
      this.stems.setMatrixAt(i, spare.matrix);
      this.petals.setMatrixAt(i, spare.matrix);
    });
    if (grew) this.stems.instanceMatrix.needsUpdate = this.petals.instanceMatrix.needsUpdate = true;

    // Leaves, snow, petals or fireflies, in a box that goes along with the player.
    const { fall } = this.season, flies = fall < 0;
    for (let i = 0; i < BITS; i++) {
      const b = this.bitAt[i], [ox, , oz, p] = b;
      b[1] -= (flies ? Math.sin(time + p) * 0.12 : fall * (0.7 + p * 0.1)) * dt;
      if (b[1] < 0) b[1] += 11;
      const wrap = (v, c, size) => c + ((v - c) % size + size * 1.5) % size - size / 2;
      spare.position.set(wrap(ox + Math.sin(time * 0.5 + p) * 1.2 + time * 0.25, me.x, 30), flies ? b[1] * 0.35 + 0.3 : b[1], wrap(oz + Math.cos(time * 0.4 + p * 2) * 1.2, me.z - 6, 34));
      spare.rotation.set(time * (0.8 + p * 0.15) + p, p * 3, time * 0.6 + p);
      if (this.season.snow) spare.rotation.copy(camera.rotation);
      spare.scale.setScalar(flies ? 0.035 * Math.max(0, Math.sin(time * 1.7 + p * 5)) * (i % 4 === 0) : this.season.snow ? 0.035 : i % 2 ? 0.075 : 0);
      spare.updateMatrix();
      this.bits.setMatrixAt(i, spare.matrix);
    }
    this.bits.instanceMatrix.needsUpdate = true;

    this.turnips.forEach((m, i) => {
      const l = sim.lobs[i];
      if (!(m.visible = !!l)) return;
      m.position.set(l.x, l.y, l.z);
      m.rotation.set(time * 5 + i, i, 0);
      m.pie.visible = l.pie;
      m.turnip.visible = !l.pie;
    });
    this.tins.forEach((m, i) => { const t = sim.tins[i]; if ((m.visible = !!t)) { m.position.set(t.x, t.y, t.z); m.rotation.set(time * 9, 0, time * 4); } });
    for (const kind in this.loot) {
      const list = sim.drops.filter(d => d.kind === kind);
      this.loot[kind].forEach((m, i) => {
        const d = list[i];
        if (!(m.visible = !!d && (d.life > 4 || Math.sin(d.life * 12) > -0.3))) return;
        m.position.set(d.x, 0.62 + Math.sin(time * 2.5 + i) * 0.08, d.z);
        m.rotation.y = time * 1.6 + i;
      });
    }
    for (const m of this.lids) {
      m.visible = (m.life -= dt) > 0;
      if (!m.visible) continue;
      m.vy -= 14 * dt;
      m.position.x += m.vx * dt; m.position.y += m.vy * dt; m.position.z += m.vz * dt;
      if (m.position.y < 0.14) { m.position.y = 0.14; m.vy = Math.abs(m.vy) > 1 ? -m.vy * 0.4 : 0; m.vx *= 0.6; m.vz *= 0.6; }
      m.rotation.x += (Math.abs(m.vx) + Math.abs(m.vy)) * dt * 2;
      m.rotation.z += m.vx * dt * 2;
    }
    for (const s of this.zeds) {
      if ((s.wait -= dt) > 0) continue;
      s.life -= dt;
      s.visible = s.life > 0 && s.life < 2.4;
      if (!s.visible) continue;
      s.position.y += dt * 0.55;
      s.position.x += Math.sin(s.life * 4) * dt * 0.2;
      s.scale.setScalar(0.2 + (2.4 - s.life) * 0.1);
      s.material.opacity = Math.min(1, s.life);
    }
    for (const m of this.mist) {
      m.visible = (m.life -= dt * 2.6) > 0;
      if (!m.visible) continue;
      m.scale.setScalar(m.reach * (1 - m.life ** 3));
      m.material.opacity = m.life * 0.4;
    }
    this.sprinklers.forEach((m, i) => { m.visible = i < sim.ever.sprinkler; if (m.visible) m.head.rotation.y = Math.sin(time * 1.2 + i) * 1.6 + 3.1; });

    this.hold(sim, dt);
    this.renderer.clear();
    this.renderer.render(this.scene, camera);
    this.renderer.clearDepth();
    this.renderer.render(this.hands, this.handCamera);
  }
  // Where a place in the street is on the screen, from 0 to 1, or null if it is behind.
  onScreen(x, y, z) {
    side.set(x, y, z).project(this.camera);
    return side.z > 1 ? null : [(side.x + 1) / 2, (1 - side.y) / 2];
  }
  // Lowers the sharpness on a slow machine, then the shadows.
  pace(dt) {
    if (document.hidden || dt <= 0) return;
    this.watched += dt;
    this.slow += dt > 1 / 40 ? dt : 0;
    if (this.watched < 4) return;
    if (this.slow > 2.6) {
      if (this.quality > 0.55) { this.quality -= 0.2; this.resize(); }
      else if (this.sun.castShadow) this.sun.castShadow = false;
    }
    this.watched = this.slow = 0;
  }
}
