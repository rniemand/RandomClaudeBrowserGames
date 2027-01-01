// Draws a Sim in first person. It never changes the Sim.

const EYE = 1.6;
const NEXT_Z = -(WALL_D + ROOM_L); // Where the wall of the next room stands.
const GLIDE = 2.6; // Seconds to climb through.
const DUST = 260, PUFFS = 50;

// The blocks of a wall that can be seen.
class WallMesh {
  constructor(id) {
    this.id = id;
    this.mesh = new THREE.InstancedMesh(BOX, wallPaint(id), SIZE);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.o = new THREE.Object3D();
    this.version = -1;
  }
  update(sim) {
    if (this.version === sim.version) return;
    this.version = sim.version;
    const { mesh, o } = this, { blocks, hurt } = sim, layer = WIDE * HIGH, colors = mesh.instanceColor.array;
    let count = 0;
    for (let n = 0; n < SIZE; n++) {
      if (!blocks[n]) continue;
      const i = n % WIDE, j = Math.floor(n / WIDE) % HIGH;
      const seen = n < layer || !blocks[n - layer] || (i && !blocks[n - 1]) || (i < WIDE - 1 && !blocks[n + 1]) || (j && !blocks[n - WIDE]) || (j < HIGH - 1 && !blocks[n + WIDE]);
      if (!seen) continue;
      const h = Math.min(1, hurt[n]), a = (n * 7919 % 13 - 6) / 6, b = (n * 104729 % 11 - 5) / 5, loose = h ** 1.5;
      o.position.set(spotX(n) + a * loose * 0.012, spotY(n) + b * loose * 0.012, spotZ(n) - loose * 0.05 * (1 + a * 0.5));
      o.rotation.set(a * loose * 0.24, b * loose * 0.24, (a + b) * loose * 0.1);
      // The smallest of overlaps, so that no light shows through a whole wall.
      o.scale.setScalar(CELL * (1.001 - loose * 0.05));
      o.updateMatrix();
      mesh.setMatrixAt(count, o.matrix);
      colors[count * 3] = h;
      colors[count * 3 + 1] = blocks[n] === GOLD ? 0.5 : blocks[n] === FIND ? 1 : 0;
      colors[count * 3 + 2] = (n * 31 % 17) / 17;
      count++;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  dispose() {
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene();
    this.scene.environment = around();
    this.scene.environmentIntensity = 0.55;
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.05, 120);
    this.scene.add(this.camera);
    this.sun = new THREE.DirectionalLight(0xfff0dc, 2.1);
    this.sun.position.set(-3.2, 5.4, 5.5);
    this.sun.target.position.set(0, 1, -0.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -5.2, right: 5.2, top: 4, bottom: -4, near: 0.5, far: 16 });
    this.lamp = new THREE.PointLight(0xffe0b0, 14, 12, 1.6);
    this.beyond = new THREE.PointLight(0xffd9a0, 26, 13, 1.5);
    this.scene.add(this.sun, this.sun.target, this.lamp, this.beyond);
    this.time = this.shake = this.slow = this.glide = 0;
    this.sharp = Math.min(devicePixelRatio, 2);
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lean = { x: 0, y: EYE };
    this.hole = { x: 0, y: 1.4 };
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    const many = (shape, material, n) => {
      const m = new THREE.InstancedMesh(shape, material, n);
      m.setColorAt(0, this.c.set(0xffffff));
      m.frustumCulled = false;
      m.count = 0;
      this.scene.add(m);
      return m;
    };
    this.bits = many(BOX, new THREE.MeshStandardMaterial({ roughness: 0.75, map: grain() }), BITS + 60);
    this.bits.castShadow = this.bits.receiveShadow = true;
    this.dust = many(BOX, new THREE.MeshStandardMaterial({ roughness: 0.7 }), DUST);
    this.specks = [];
    const soft = picture(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    this.smoke = many(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.55 }), PUFFS);
    this.puffs = [];
    // A weak spot: cracks that glow.
    this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: picture(256, 256, c => {
      const { fraction } = dice(4), g = c.createRadialGradient(128, 128, 4, 128, 128, 84);
      g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(0.25, 'rgba(255,190,60,.55)'); g.addColorStop(1, 'rgba(255,140,20,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
      for (const [color, w] of [['rgba(255,140,20,.8)', 8], ['#fff6cf', 3]]) { const again = dice(4); c.strokeStyle = color; c.lineWidth = w; for (let i = 0; i < 9; i++) { let a = i / 9 * 6.283, x = 128, y = 128; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (again.fraction() - 0.5) * 1.1; x += Math.cos(a) * 21; y += Math.sin(a) * 21; c.lineTo(x, y); } c.stroke(); } }
    }) }));
    this.spot.renderOrder = 3;
    this.scoopRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.8, depthWrite: false }));
    this.scoopRing.rotation.x = Math.PI / 2;
    this.rings = [0, 1, 2].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, depthWrite: false })));
    this.ringT = 1;
    this.ball = ballModel();
    this.ball.visible = false;
    this.roll = null;
    this.vacuum = vacuumModel();
    this.pecker = peckerModel();
    this.peck = 0;
    this.scene.add(this.spot, this.scoopRing, ...this.rings, this.ball, this.vacuum, this.pecker.group);
    // Hands and tools hang on the camera.
    this.hands = group(this.camera);
    this.tools = Object.fromEntries(TOOLS.map(t => {
      const g = group(this.hands);
      if (t.id === 'fists') g.userData.gloves = [-1, 1].map(s => { const m = gloveModel(s); m.scale.setScalar(0.72); g.add(m); return m; });
      else {
        g.add(g.userData.model = toolModel(t.id));
        g.userData.model.scale.setScalar(0.64);
      }
      // They are close to the eye, and their shadows would fall on the wall as giants.
      g.traverse(m => { m.castShadow = false; });
      return [t.id, g];
    }));
    this.hit = { t: 1, side: 1, at: new THREE.Vector3(0, 0, -2) };
    this.gone = []; // The room and wall just left, while climbing.
  }

  // ---- rooms ----
  reset(sim) {
    for (const g of [this.here, this.next, this.wall?.mesh, ...this.gone]) if (g) this.scene.remove(g);
    this.wall?.dispose();
    this.gone = [];
    this.glide = 0;
    this.party = false;
    this.specks = [];
    this.puffs = [];
    this.here = this.room(sim.wall % WALLS.length);
    this.enter(sim);
  }
  room(n) {
    const g = n === WALLS.length ? gardenModel() : roomModel(n);
    this.scene.add(g);
    return g;
  }
  // The room one stands in is there. Adds its wall, and what lies behind.
  enter(sim) {
    const n = sim.wall % WALLS.length;
    this.here.position.z = 0;
    this.wall = new WallMesh(sim.kind.id);
    this.scene.add(this.wall.mesh);
    this.next = this.room(n + 1);
    this.next.position.z = NEXT_Z;
    this.garden = n + 1 === WALLS.length;
    this.scene.background = this.garden ? gardenSky() : new THREE.Color(0x14110e);
    if (!this.garden) {
      // The wall after this one, seen from afar through the hole.
      this.far = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W, WALL_H), new THREE.MeshStandardMaterial({ map: frontOf(WALLS[n + 1].id), roughness: 0.8 }));
      this.far.position.set(0, WALL_H / 2, 0);
      this.next.add(this.far);
    } else this.far = null;
    this.lamp.color.set(ROOM_LOOKS[n].glow);
    this.beyond.color.set(this.garden ? 0xfff2d8 : ROOM_LOOKS[n + 1].glow);
  }
  climb(e, sim) {
    for (const g of this.gone) this.scene.remove(g);
    this.gone = [this.here, this.wall.mesh];
    for (const g of this.gone) g.position.z = -NEXT_Z;
    this.oldWall = this.wall;
    this.here = this.next;
    if (this.far) this.here.remove(this.far);
    this.glide = GLIDE;
    this.through = { ...this.hole };
    this.party = e.won;
    if (e.won) this.here.position.z = 0;
    else this.enter(sim);
    if (e.won) { this.wall = null; this.next = null; this.scene.background = gardenSky(); this.scene.environment = gardenSky(); this.scene.environmentIntensity = 1; }
  }
  // After the party: back to a cellar.
  again(sim) {
    this.scene.environment = around();
    this.scene.environmentIntensity = 0.55;
    this.reset(sim);
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera), wide = w / h;
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    // Upright screens stand further back and see more up and down.
    this.back = wide > 1.2 ? 4.5 : wide > 0.9 ? 5 : 6.1;
    this.wide = wide;
    this.camera.fov = Math.max(52, Math.min(74, 2 * Math.atan(2.75 / this.back / wide) * 180 / Math.PI));
    this.camera.updateProjectionMatrix();
    // Hands stay in view on narrow screens.
    this.reach = Math.min(0.42, Math.tan(this.camera.fov * Math.PI / 360) * wide * 0.62);
  }
  // A line of sight through a place on the screen, x and y from -1 to 1.
  sight(x, y) {
    const from = this.camera.position, to = this.v.set(x, y, 0.5).unproject(this.camera).sub(from).normalize();
    return [from.toArray(), to.toArray()];
  }

  // ---- effects ----
  speck(at, n, colors, { speed = 2, up = 2, size = 0.035, life = 0.8, spread = 0.1, ahead = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.specks.length >= DUST) this.specks.shift();
      const a = Math.random() * 6.283, s = Math.random() * speed;
      this.specks.push({ x: at[0] + (Math.random() - 0.5) * spread, y: at[1] + (Math.random() - 0.5) * spread, z: at[2], vx: Math.cos(a) * s, vy: Math.sin(a) * s + up * Math.random(), vz: ahead * (0.5 + Math.random() * 1.5), size: size * (0.5 + Math.random()), life, whole: life, color: colors[i % colors.length], spin: a });
    }
  }
  puff(x, y, z, size, color = 0xd8cfc0) {
    if (this.puffs.length >= PUFFS) this.puffs.shift();
    this.puffs.push({ x, y, z, size, t: 0, color, turn: Math.random() * 6 });
  }
  happen(e, sim) {
    const { bits } = sim.kind;
    if (e.type === 'hit' || e.type === 'throw') {
      if (e.type === 'throw' || e.tool !== 'ball') {
        this.hit.t = 0;
        this.hit.side *= -1;
        this.hit.at.set(e.x, e.y, e.z);
      }
      if (e.type === 'throw') this.roll = { t: 0, time: e.time, to: [e.x, e.y, e.z], after: 0 };
      else {
        const strong = { fists: 0.25, mallet: 0.55, drill: 0.12, horn: 0.5, ball: 0.9 }[e.tool];
        this.shake = Math.max(this.shake, strong);
        if (e.tool !== 'drill' || Math.random() < 0.4) this.speck([e.x, e.y, e.z + 0.05], e.tool === 'drill' ? 3 : 7, bits, { size: 0.03 });
        if (e.broke > 2) this.puff(e.x, e.y, e.z + 0.25, 0.5 + Math.min(1.4, e.broke * 0.05), this.c.set(bits[0]).lerp(new THREE.Color(0xffffff), 0.5).getHex());
        if (e.tool === 'horn') { this.ringT = 0; this.rings.forEach(r => r.position.set(e.x, e.y, 0.15)); }
      }
    }
    if (e.type === 'burst') { this.shake = 1; this.speck([e.x, e.y, e.z + 0.1], 34, [0xffd35a, 0xfff3c4, 0xf08a24], { speed: 4, size: 0.04, life: 0.9 }); this.puff(e.x, e.y, e.z + 0.3, 1.6, 0xffd9a0); }
    if (e.type === 'wallop') { this.shake = 1.6; this.speck([e.x, e.y, 0.2], 90, [0xffd35a, 0xe2562a, 0xffffff, ...bits], { speed: 6, up: 3, size: 0.06, life: 1.2 }); for (let i = 0; i < 7; i++) this.puff(e.x + Math.sin(i * 2) * 0.7, e.y + Math.cos(i * 2) * 0.6, 0.4, 1.8); this.hit.t = 0; this.hit.at.set(e.x, e.y, e.z); }
    if (e.type === 'fell') { this.shake = Math.max(this.shake, 0.9); for (let i = 0; i < 5; i++) this.puff(e.x + (i - 2) * 0.4, 0.3, 0.5, 1.3); }
    if (e.type === 'gold') this.speck([e.x, e.y, 0.1], 16, [0xffcf4a, 0xffefb0], { up: 3, size: 0.035, life: 1 });
    if (e.type === 'find') this.speck([e.x, e.y, 0.2], 40, [0x38b3b0, 0xffffff, 0xffcf4a], { speed: 3, up: 4, size: 0.05, life: 1.4 });
    if (['open', 'whole'].includes(e.type)) this.confetti();
    if (e.type === 'peck') this.peck = 1;
    if (e.type === 'scoop') for (const [x, y, z, color] of e.from.slice(0, 30)) {
      if (this.specks.length >= DUST) this.specks.shift();
      this.specks.push({ x, y, z, color, size: 0.09, life: 0.42, whole: 0.42, spin: x * 9, home: e.by === 'hand' ? null : [sim.vacuum.x, 0.1, sim.vacuum.z], from: [x, y, z] });
    }
    if (e.type === 'climb') this.climb(e, sim);
  }
  confetti() {
    this.speck([this.camera.position.x, 2.9, this.camera.position.z - 2.6], 120, [0xc9302c, 0x2b62b4, 0xe2b11f, 0x2f8f4e, 0xf3efe4], { speed: 2.6, up: 2.5, size: 0.05, life: 2.4, spread: 2.4, ahead: 0.1 });
  }

  // ---- every frame ----
  draw(sim, dt) {
    this.time += dt;
    const { time, scene } = this;
    if (this.wall) this.wall.update(sim);
    if (this.glide > 0 && (this.glide -= dt) <= 0) {
      for (const g of this.gone) scene.remove(g);
      this.gone = [];
      this.oldWall?.dispose();
      this.oldWall = null;
    }
    this.eye(sim, dt);
    if (sim.through && this.wall && this.holeVersion !== sim.version) this.middle(sim);
    const still = this.glide <= 0 && !this.party;

    const { spot } = sim;
    this.spot.visible = !!spot && !this.party;
    if (spot) { this.spot.position.set(spot.x, spot.y, spot.z + 0.015); this.spot.scale.setScalar(Math.min(1, spot.t * 5) * (0.95 + Math.sin(time * 7) * 0.09) * (spot.t > SPOT_LASTS - 1.5 ? 0.75 + 0.25 * Math.sin(time * 22) : 1)); this.spot.rotation.z = spot.n; }

    const to = sim.ray && still ? sim.cast(sim.ray.from, sim.ray.to) : null;
    this.scoopRing.visible = !!to?.floor;
    if (to?.floor) { this.scoopRing.position.set(to.floor[0], 0.03, to.floor[1]); this.scoopRing.scale.setScalar(sim.scoopR); }

    this.ringT = Math.min(1, this.ringT + dt * 2.6);
    this.rings.forEach((r, i) => { const t = Math.max(0, this.ringT * 1.3 - i * 0.15); r.visible = this.ringT < 1 && t > 0 && t < 1; r.scale.setScalar(0.1 + t * 1.2); r.material.opacity = 1 - t; });

    this.vacuum.visible = sim.ups.vacuum > 0 && !this.party;
    pose(this.vacuum, [sim.vacuum.x, 0, sim.vacuum.z], [1], [0, sim.vacuum.yaw, 0]);
    this.peck = Math.max(0, this.peck - dt * 5);
    const n = sim.peckAt;
    this.pecker.group.visible = sim.ups.pecker > 0 && n >= 0 && !this.party;
    if (this.pecker.group.visible) {
      const p = this.pecker.group.position, far = Math.hypot(spotX(n) - p.x, spotY(n) - p.y);
      p.lerp(this.w.set(spotX(n), spotY(n), spotZ(n) + CELL / 2 + 0.06), 1 - Math.exp(-dt * 7));
      p.z += Math.min(0.5, far) * 0.06;
      this.pecker.head.rotation.x = -0.5 * Math.sin(this.peck * Math.PI) + (far < 0.05 ? Math.max(0, Math.sin(time * 30)) * 0.12 : 0);
    }
    this.drawBits(sim, dt);
    this.drawHands(sim, dt);
    if (this.roll) {
      const r = this.roll, k = (r.t += dt) / r.time;
      if (k < 1) { const a = this.hands.localToWorld(this.w.set(this.reach * 0.8, -0.3, -0.8)); this.ball.position.set(a.x + (r.to[0] - a.x) * k, a.y + (r.to[1] - a.y) * k + Math.sin(k * Math.PI) * 0.2, a.z + (r.to[2] - a.z) * k); }
      else { r.after += dt; this.ball.position.y = Math.max(0.15, this.ball.position.y - r.after * 9 * dt); this.ball.position.z += dt * 1.6; }
      this.ball.rotation.x -= dt * 14;
      this.ball.visible = true;
      if (r.after > 0.7) this.roll = null;
    } else this.ball.visible = false;
    this.renderer.render(scene, this.camera);
  }
  // The middle of the hole, where one climbs through.
  middle(sim) {
    this.holeVersion = sim.version;
    let x = 0, y = 0, n = 0;
    for (let c = 0; c < WIDE * HIGH; c++) {
      let open = true;
      for (let k = 0; k < DEEP && open; k++) open = !sim.blocks[c + k * WIDE * HIGH];
      if (open) { x += spotX(c); y += spotY(c); n++; }
    }
    if (n) this.hole = { x: x / n, y: y / n };
  }
  eye(sim, dt) {
    const { camera, lean, time } = this;
    this.shake = Math.max(0, this.shake - dt * 4.5);
    // Leans towards what one points at. Narrow screens, which see less of the wall, move further.
    const to = sim.ray, k = 1 - Math.exp(-dt * 2.2), most = Math.max(0.35, 3.1 - this.back * Math.tan(camera.fov * Math.PI / 360) * this.wide + 0.2);
    let aim = 0;
    if (to && sim.held && to.to[2] < 0) aim = Math.max(-1, Math.min(1, (to.from[0] - to.to[0] / to.to[2] * to.from[2]) / 3));
    else if (to) aim = lean.x / most;
    lean.x += (aim * most - lean.x) * k;
    const jolt = this.calm ? 0 : this.shake * 0.02;
    let x = lean.x, y = EYE, z = this.back, pitch = -0.055;
    if (this.glide > 0) {
      // Up to the hole, through its middle, and on to the next wall.
      const t = 1 - this.glide / GLIDE, e = t * t * (3 - 2 * t), from = this.back - NEXT_Z, at = (from + NEXT_Z) / (from - this.back), { through } = this;
      z = from + (this.back - from) * e;
      // The hole is at -NEXT_Z.
      const near = Math.max(0, 1 - Math.abs(z + NEXT_Z + WALL_D / 2) / 3.4), soft = near * near * (3 - 2 * near);
      x = lean.x * (1 - e) + (through.x - lean.x * (1 - e)) * soft;
      y = EYE + (Math.max(0.5, Math.min(3.2, through.y)) - EYE) * soft;
      y += this.calm ? 0 : Math.sin(z * 3.2) * 0.035;
      if (at < 0) pitch = 0;
      lean.x *= 1 - dt;
    }
    camera.position.set(x + Math.sin(time * 61) * jolt, y + Math.sin(time * 73) * jolt, z);
    camera.rotation.set(pitch, -x * 0.02, Math.sin(time * 47) * jolt * 0.25);
    camera.updateMatrixWorld();
    this.lamp.position.set(0, 2.9, 3.2);
    this.beyond.position.set(0, 2.6, NEXT_Z + 3.4);
    if (this.party) this.sun.position.set(-3.2, 5.4, 6.5);
  }
  drawBits(sim, dt) {
    const { o, c, bits, dust, smoke } = this, lie = this.party ? [] : sim.bits;
    lie.forEach((b, i) => {
      // Bits that lie close together look heaped.
      const h = b.gold ? 0.13 : CELL * 0.62 * b.size;
      o.position.set(b.x, b.rest ? h * 0.5 + (i % 5) * 0.012 : b.y, b.z);
      o.rotation.set(b.rest ? (i % 3) * 0.09 : b.spin, b.spin, b.rest ? 0 : b.spin * 0.7);
      o.scale.setScalar(h);
      o.updateMatrix();
      bits.setMatrixAt(i, o.matrix);
      c.set(b.gold ? 0xffb92e : b.color);
      if (!b.gold) c.multiplyScalar(1.15);
      bits.setColorAt(i, c);
    });
    bits.count = lie.length;
    bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;

    this.specks = this.specks.filter(s => (s.life -= dt) > 0);
    const purse = this.w.set(-this.reach * 1.6, -0.1, -1.1).applyMatrix4(this.camera.matrixWorld).toArray();
    this.specks.forEach((s, i) => {
      if (s.from) {
        const k = 1 - s.life / s.whole, to = s.home ?? purse;
        o.position.set(...s.from.map((v, a) => v + (to[a] - v) * k * k + (a === 1 ? Math.sin(k * Math.PI) * (s.home ? 0.1 : 0.5) : 0)));
      } else {
        s.vy -= 7 * dt;
        s.x += s.vx * dt; s.y = Math.max(0.02, s.y + s.vy * dt); s.z += s.vz * dt;
        o.position.set(s.x, s.y, s.z);
      }
      o.rotation.set(s.spin + s.life * 9, s.life * 7, s.spin);
      o.scale.setScalar(s.size * Math.min(1, s.life / s.whole * 3));
      o.updateMatrix();
      dust.setMatrixAt(i, o.matrix);
      dust.setColorAt(i, c.set(s.color));
    });
    dust.count = this.specks.length;
    dust.instanceMatrix.needsUpdate = dust.instanceColor.needsUpdate = true;

    this.puffs = this.puffs.filter(p => (p.t += dt * 1.7) < 1);
    this.puffs.forEach((p, i) => {
      o.position.set(p.x, p.y + p.t * 0.25, p.z + p.t * 0.3);
      o.rotation.set(0, 0, p.turn);
      o.scale.setScalar(p.size * Math.sin(Math.sqrt(p.t) * Math.PI) ** 0.7);
      o.updateMatrix();
      smoke.setMatrixAt(i, o.matrix);
      smoke.setColorAt(i, c.set(p.color));
    });
    smoke.count = this.puffs.length;
    smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true;
  }
  drawHands(sim, dt) {
    const { hit, time, tools, reach } = this, id = sim.gear.id, busy = this.glide > 0 || this.party;
    hit.t = Math.min(1, hit.t + dt * Math.max(3.2, sim.rate * 1.1));
    this.hands.visible = !this.party;
    this.hands.position.y = busy ? -0.25 : Math.sin(time * 1.7) * 0.006;
    for (const t in tools) tools[t].visible = t === id;
    // Out quickly, back slowly.
    const out = hit.t < 0.22 ? hit.t / 0.22 : 1 - ((hit.t - 0.22) / 0.78) ** 0.7, g = tools[id].userData;
    const to = this.camera.worldToLocal(this.w.copy(hit.at)), far = to.length();
    to.multiplyScalar(Math.min(1.7, far * 0.5) / far);
    const down = -0.36;
    if (id === 'fists') g.gloves.forEach((m, i) => {
      const s = i ? 1 : -1, k = s === hit.side ? Math.max(0, out) : 0;
      m.position.set(s * reach * (1 - k) + to.x * k, down * (1 - k) + to.y * k, -0.85 * (1 - k) + to.z * k);
      m.rotation.set((1 - k) * 0.35 + to.y * k * 0.3, -s * 0.25 * (1 - k) - to.x * k * 0.4, -s * k * 0.5);
    });
    else if (id === 'mallet') {
      const k = Math.max(0, out);
      g.model.position.set(reach * (1 - k) + to.x * k * 0.55, down - 0.1 + (to.y * 0.7 + 0.1) * k, -0.85 - k * 0.45);
      g.model.rotation.set(0.25 - k * 1.45, 0.1, -0.2 * (1 - k) - (0.1 - to.x * 0.2) * k);
    } else if (id === 'drill') {
      const on = hit.t < 1 || (sim.held && sim.cool > 0) ? 1 : 0;
      g.on = (g.on ?? 0) + (on - (g.on ?? 0)) * Math.min(1, dt * 12);
      const k = g.on;
      g.model.position.set(reach * 0.75 * (1 - k) + to.x * k * 0.62 + (this.calm ? 0 : Math.sin(time * 90) * 0.006 * k), down * 0.9 + (to.y * 0.62 - down * 0.5) * k, -0.75 - k * 0.3);
      g.model.rotation.set(0.1 + to.y * 0.35 * k, 0.12 - to.x * 0.35 * k, 0);
      g.model.userData.spin.rotation.z -= dt * 40 * k;
    } else if (id === 'horn') {
      const k = Math.max(0, out);
      g.model.position.set(reach * 0.35, down * 0.75, -0.72 - k * 0.1);
      g.model.rotation.set(0.14 + to.y * 0.3, 0.16 - to.x * 0.4, 0.2);
      g.model.userData.slide.position.z = -0.02 + k * 0.16;
    } else {
      const k = Math.max(0, out);
      g.model.position.set(reach * 0.85, down + k * 0.12, -0.85 - k * 0.35);
      g.model.rotation.set(-k * 0.6, 0, 0);
      // The ball itself is on its way.
      g.model.visible = !this.roll || this.roll.after > 0.25;
    }
  }
  // Lowers the sharpness, then drops the shadows, if the machine is slow.
  pace(seconds) {
    this.slow += (seconds > 1 / 38 ? 1 : -1.5) * seconds;
    this.slow = Math.max(0, this.slow);
    if (this.slow < 2.5) return;
    this.slow = 0;
    if (this.sharp > 1) { this.sharp = Math.max(1, this.sharp - 0.35); this.resize(); }
    else if (this.sun.castShadow) this.sun.castShadow = false;
    else if (this.sharp > 0.7) { this.sharp = 0.7; this.resize(); }
  }
}

// Pictures for buttons, from the same models.
function pictures(renderer, makers) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.01, 20), out = {}, size = 148;
  scene.environment = around();
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-2, 4, 5);
  scene.add(sun);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.setClearColor(0, 0);
  const flat = document.createElement('canvas');
  flat.width = flat.height = size;
  for (const [id, make] of Object.entries(makers)) {
    const model = make();
    const holder = group(scene);
    holder.add(model);
    const box = new THREE.Box3().setFromObject(holder), mid = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
    const d = r / Math.sin(14 * Math.PI / 180) * 0.88;
    camera.position.set(mid.x + d * 0.42, mid.y + d * 0.3, mid.z + d * 0.86);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    const c = flat.getContext('2d');
    c.clearRect(0, 0, size, size);
    c.drawImage(renderer.domElement, 0, 0);
    out[id] = flat.toDataURL();
    scene.remove(holder);
  }
  return out;
}
