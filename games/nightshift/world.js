// Nightshift: draws a Night. Never changes it. Uses shared/scene.js and page.js.

const PITCH = 63 * DEGREE, FOV = 17 * DEGREE;
const RAYS = 44;
const smooth = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));

class World {
  constructor(canvas, marks) {
    this.canvas = canvas;
    this.marks = marks; // the element that holds what floats over heads
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1d2036);
    this.camera = new THREE.PerspectiveCamera(FOV / DEGREE, 1, 1, 400);
    this.scene.add(new THREE.HemisphereLight(0xfff2e2, 0x4a4668, 2.1));
    this.moon = new THREE.DirectionalLight(0xfff0dc, 1.8);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    this.moon.shadow.bias = -0.002;
    this.scene.add(this.moon, this.moon.target);
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 };
    this.look = { x: 0, z: 0 };
    this.time = 0;
    this.size = { w: 1, h: 1 };
    this.disc = new THREE.RingGeometry(0.975, 1, 72).rotateX(-Math.PI / 2);
    this.v = new THREE.Vector3();
  }

  begin(night, coat) {
    if (this.room) {
      this.scene.remove(this.room);
      // Only what was made for this floor. Shapes and paints from scene.js are shared.
      for (const thing of this.own) thing.dispose();
    }
    this.room = new THREE.Group();
    this.scene.add(this.room);
    this.own = [];
    this.night = night;
    this.house = building(night.floor);
    this.house.children.forEach(m => this.own.push(m.geometry, m.material));
    this.room.add(this.house);

    this.vases = [];
    night.floor.map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== 'v') return;
      const model = vaseModel(x + y);
      model.position.set(x + 0.5, 0.23, y + 0.5);
      this.room.add(model);
      this.vases.push({ x, y, model, fall: 0 });
    }));
    this.loot = lootModel(night.floor.id);
    this.loot.position.set(night.loot.x, 0.12, night.loot.y);
    this.room.add(this.loot);

    this.cat = catModel(coat);
    this.room.add(this.cat);
    // A pale disc under the cat, so that it is easy to find in any coat.
    this.under = this.flat(new THREE.CircleGeometry(0.42, 32).rotateX(-Math.PI / 2), 0xffffff, 0.4, 0.012);
    this.reach = this.flat(this.disc, 0xffe9a8, 0.8, 0.03, false);
    this.reach.visible = false;
    this.door = this.flat(this.disc, 0xffffff, 0.9, 0.04, false);

    this.guards = night.guards.map((g, i) => {
      const model = guardModel(i, g.sleeps);
      this.room.add(model);
      if (model.chair) { model.chair.position.set(g.x, 0, g.y); model.chair.rotation.y = -g.a; this.room.add(model.chair); }
      return { model, beam: this.beam(), step: 0 };
    });
    this.cams = night.cams.map(c => {
      const model = cameraModel();
      model.position.set(c.x, 1.05, c.y);
      this.room.add(model);
      this.own.push(model.lamp.material);
      return { model, beam: this.beam() };
    });
    this.drawRounds(night);
    this.marks.replaceChildren(...night.guards.map(() => element('i', { className: 'mark' })), ...night.cams.map(() => element('i', { className: 'mark' })));
    this.rings = [];
    this.bits = [];
    this.facing = night.cat.a;
    this.stride = 0;
    this.sit = 0;
    this.snap = true;
    this.lightUp();
  }
  flat(shape, color, opacity, y, own = true) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.y = y;
    this.own.push(material);
    if (own) this.own.push(shape);
    this.room.add(mesh);
    return mesh;
  }
  // The rounds each guard walks, as dots on the floor.
  drawRounds(night) {
    const spots = [];
    for (const g of night.guards) {
      if (g.stops.length < 2) continue;
      let at = g.stops[0], left = 0;
      for (let i = 1; i <= g.stops.length; i++) for (const to of night.way(at, g.stops[i % g.stops.length])) {
        const far = Math.hypot(to.x - at.x, to.y - at.y);
        for (; left < far; left += 0.5) spots.push([at.x + ((to.x - at.x) * left) / far, at.y + ((to.y - at.y) * left) / far]);
        left -= far;
        at = to;
      }
    }
    if (!spots.length) return;
    const shape = new THREE.CircleGeometry(0.055, 8).rotateX(-Math.PI / 2), material = new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.6, depthWrite: false });
    const dots = new THREE.InstancedMesh(shape, material, spots.length), o = new THREE.Object3D();
    spots.forEach(([x, z], i) => { o.position.set(x, 0.01, z); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); });
    this.own.push(shape, material, dots);
    this.room.add(dots);
  }
  // A fan of light. Its edge is where `ray()` says the light stops, so what is lit is what is seen.
  beam() {
    const g = new THREE.BufferGeometry(), n = RAYS + 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8), 4));
    const index = [];
    for (let i = 0; i < RAYS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.position.y = 0.035;
    this.own.push(g, material);
    this.room.add(mesh);
    return mesh;
  }
  drawBeam(mesh, who, kind, [r, g, b], strong) {
    const at = mesh.geometry.attributes.position.array, color = mesh.geometry.attributes.color.array;
    for (let i = 0; i <= RAYS; i++) {
      const a = who.a + kind.half * ((i / RAYS) * 2 - 1), far = this.night.ray(who.x, who.y, a, kind.range);
      at.set([who.x, 0, who.y, who.x + Math.cos(a) * far, 0, who.y + Math.sin(a) * far], i * 6);
      color.set([r, g, b, strong, r, g, b, strong * (1 - 0.55 * (far / kind.range))], i * 8);
    }
    mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.color.needsUpdate = true;
  }
  lightUp() {
    const { w, h } = this.night;
    const far = Math.max(w, h) * 0.75;
    this.moon.position.set(w / 2 - 6, 18, h / 2 - 5);
    this.moon.target.position.set(w / 2, 0, h / 2);
    Object.assign(this.moon.shadow.camera, { left: -far, right: far, top: far, bottom: -far, near: 1, far: 45 });
    this.moon.shadow.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------ what happens
  happen(e) {
    if (e.type === 'noise') {
      const color = { steps: 0xffffff, squeak: 0xffb84d, alarm: 0x59e0d0 }[e.what] ?? 0xff7d5e;
      const mesh = this.flat(this.disc, color, 0.9, 0.05, false);
      mesh.position.set(e.x, 0.05, e.y);
      this.rings.push({ mesh, radius: e.radius, t: 0, long: e.what === 'steps' ? 0.45 : 0.9 });
    } else if (e.type === 'swipe') {
      const v = this.vases.find(v => v.x === e.x && v.y === e.y);
      if (v) v.fall = 0.001;
    } else if (e.type === 'crash') {
      const i = this.vases.findIndex(v => v.x + 0.5 === e.x && v.y + 0.5 === e.y);
      const [v] = this.vases.splice(i, 1);
      this.room.remove(v.model);
      const color = paint(VASES[(v.x + v.y) % VASES.length]);
      for (let n = 0; n < 14; n++) this.toss(e.x, 0.2, e.y, n % 3 ? color : paint(CREAM), 2.4, true);
    } else if (e.type === 'grab') {
      this.room.remove(this.loot);
      this.loot.position.set(0, 0, 0);
      this.cat.pack.add(this.loot);
      for (let n = 0; n < 12; n++) this.toss(e.x ?? this.night.loot.x, 0.4, this.night.loot.y, paint(GOLD, { glow: 0.6 }), 1.6, false);
    }
  }
  toss(x, y, z, material, force, stays) {
    const a = Math.random() * 6.28, f = force * (0.3 + Math.random() * 0.7);
    const mesh = put(this.room, BOX, material, [x, y, z], [0.06 + Math.random() * 0.09, 0.03, 0.05 + Math.random() * 0.07], [Math.random() * 6, Math.random() * 6, 0]);
    this.bits.push({ mesh, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: 1.5 + Math.random() * 1.8, stays, t: 0 });
  }

  // ------------------------------------------------ every frame
  resize() {
    this.size = fitView(this.renderer, this.camera);
    this.snap = true;
  }
  aim(dt, cat, follow) {
    const { w, h } = this.size, { left, right, top, bottom } = this.inset, { night } = this;
    const roomW = Math.max(80, w - left - right), roomH = Math.max(80, h - top - bottom);
    // The whole floor if its tiles stay big enough, or else as much as fits around the cat.
    const whole = Math.min(roomW / (night.w * 1.06 + 0.3), roomH / (night.h * 0.95 + 1));
    const px = follow ? Math.max(whole, Math.min(w, h) < 520 ? 33 : 38) : whole;
    const far = h / (2 * Math.tan(FOV / 2) * px);
    const spanX = roomW / px / 1.06 - 0.3, spanZ = (roomH / px - 1) / 0.95;
    const within = (at, size, span) => (span >= size ? size / 2 : limit(at, span / 2, size - span / 2));
    const x = within(cat.x, night.w, spanX), z = within(cat.y, night.h, spanZ);
    this.look.x = this.snap ? x : smooth(this.look.x, x, 7, dt);
    this.look.z = this.snap ? z : smooth(this.look.z, z, 7, dt);
    this.snap = false;
    const c = this.camera;
    c.position.set(this.look.x, Math.sin(PITCH) * far, this.look.z + Math.cos(PITCH) * far);
    c.lookAt(this.look.x, 0, this.look.z);
    c.setViewOffset(w, h, -(left - right) / 2, -(top - bottom) / 2, w, h);
    c.updateMatrixWorld();
  }
  // Where the page shows a point of the map.
  spot(x, y, up = 0) {
    this.v.set(x, up, y).project(this.camera);
    return { x: ((this.v.x + 1) / 2) * this.size.w, y: ((1 - this.v.y) / 2) * this.size.h };
  }
  between(o, part) {
    const was = o.was ?? o;
    return { x: was.x + (o.x - was.x) * part, y: was.y + (o.y - was.y) * part, a: was.a + wrap(o.a - was.a) * part };
  }

  draw(dt, part, playing, follow) {
    const { night } = this;
    this.time += dt;
    const t = this.time, cat = this.between(night.cat, part);
    this.aim(dt, cat, follow);

    // The cat.
    const model = this.cat;
    model.visible = this.under.visible = playing;
    this.facing += wrap(night.cat.a - this.facing) * (1 - Math.exp(-18 * dt));
    const here = night.tile(night.cat.x, night.cat.y), low = here.hides || here.flap ? 0.78 : 1;
    const up = here.plinth ? 0.23 : 0;
    model.position.set(cat.x, smooth(model.position.y, up, 16, dt), cat.y);
    model.rotation.y = -this.facing;
    this.sit = smooth(this.sit, night.cat.posing ? 1 : 0, 12, dt);
    model.scale.set(1, smooth(model.scale.y, low, 14, dt), 1);
    this.stride += night.cat.speed * dt * 7;
    const pace = Math.min(1, night.cat.speed / 2);
    model.legs.forEach((leg, i) => { leg.position.y = 0.08 + Math.max(0, Math.sin(this.stride + (i === 0 || i === 3 ? 0 : Math.PI))) * 0.07 * pace; });
    model.body.position.y = Math.abs(Math.sin(this.stride)) * 0.03 * pace;
    model.body.rotation.z = this.sit * 0.6; // chin up, like a statue
    model.head.rotation.z = -this.sit * 0.5;
    model.tail.forEach((joint, i) => { joint.rotation.z = (i ? 0.12 : 0.75) - this.sit * (i ? 0.3 : -0.4); joint.rotation.x = this.sit > 0.5 ? 0 : Math.sin(t * 2.4 - i * 0.7) * (0.12 + pace * 0.1); });
    this.under.position.set(cat.x, up + 0.045, cat.y);
    this.under.material.color.setHex(night.cat.hidden ? 0x8ff0c4 : 0xffffff);
    this.under.material.opacity = night.cat.hidden ? 0.75 : 0.35;
    if (this.house.tables) this.house.tables.material.opacity = smooth(this.house.tables.material.opacity, playing && here.hides ? 0.22 : 1, 12, dt);

    // Things.
    if (!night.has) { this.loot.rotation.y = t * 0.9; this.loot.position.y = 0.2 + Math.sin(t * 2) * 0.05; }
    const target = playing && night.phase === 'play' ? night.target() : null;
    this.reach.visible = !!target;
    if (target) { this.reach.position.set(target.x + 0.5, 0.04, target.y + 0.5); this.reach.scale.setScalar(CRASH); }
    const goal = night.has ? night.exit : night.loot;
    this.door.position.set(goal.x, 0.04, goal.y);
    this.door.scale.setScalar(0.55 + 0.25 * ((t * 0.8) % 1));
    this.door.material.opacity = 0.9 * (1 - ((t * 0.8) % 1));
    for (const v of this.vases) {
      const near = target && v.x === target.x && v.y === target.y;
      if (v.fall) { v.fall += dt; v.model.rotation.z = -v.fall * 3.4; v.model.position.x = v.x + 0.5 + v.fall * 0.9; v.model.position.y = 0.23 + 0.1 * v.fall - v.fall * v.fall * 1.2; }
      else v.model.rotation.z = near ? Math.sin(t * 16) * 0.06 : 0;
    }

    // Who is on duty.
    night.guards.forEach((g, i) => {
      const { model, beam } = this.guards[i], at = this.between(g, part), look = this.guards[i];
      model.position.set(at.x, 0, at.y);
      model.rotation.y = -at.a;
      if (g.walking) look.step += dt * (g.mode === 'chase' ? 15 : 8);
      const swing = g.walking ? Math.sin(look.step) : 0;
      model.feet.forEach((f, n) => { f.position.x = 0.06 + swing * (n ? 0.12 : -0.12); });
      model.body.position.y = g.asleep ? -0.12 + Math.sin(t * 1.6) * 0.012 : Math.abs(swing) * 0.03;
      model.body.rotation.z = smooth(model.body.rotation.z, g.asleep ? -0.22 : g.mode === 'chase' ? -0.14 : 0, 10, dt);
      beam.visible = !g.asleep;
      const hot = g.mode === 'chase', wary = g.mode !== 'patrol';
      if (beam.visible) this.drawBeam(beam, { x: at.x, y: at.y, a: at.a }, GUARD, hot ? [1, 0.16, 0.08] : wary ? [1, 0.36, 0.03] : [1, 0.68, 0.1], hot ? 0.75 : 0.85);
      const sign = night.phase === 'caught' ? '!' : hot ? '!' : g.asleep ? 'z' : wary ? '?' : g.notice > 0.02 ? '·' : '';
      this.mark(i, sign, hot ? 1 : g.notice, hot ? 'hot' : g.asleep ? 'asleep' : 'wary', this.spot(at.x, at.y, 1.5));
    });
    night.cams.forEach((c, i) => {
      const { model, beam } = this.cams[i], on = c.rest <= 0, at = this.between(c, part);
      model.rotation.y = -at.a;
      model.lamp.material.color.setHex(on ? (c.notice > 0.02 ? 0xff5040 : 0x59e0d0) : 0x555566);
      beam.visible = on;
      if (on) this.drawBeam(beam, at, CAMERA, c.sight ? [1, 0.4, 0.3] : [0.2, 0.9, 0.85], 0.55);
      this.mark(night.guards.length + i, on && c.notice > 0.02 ? '·' : '', c.notice, 'wary', this.spot(c.x, c.y, 1.6));
    });

    // Rings of sound, and pieces.
    this.rings = this.rings.filter(r => {
      r.t += dt / r.long;
      if (r.t >= 1) { this.room.remove(r.mesh); r.mesh.material.dispose(); return false; }
      r.mesh.scale.setScalar(Math.max(0.01, r.radius * (1 - (1 - r.t) ** 3)));
      r.mesh.material.opacity = 1 - r.t * r.t;
      return true;
    });
    this.bits = this.bits.filter(b => {
      b.t += dt;
      const p = b.mesh.position;
      if (p.y > 0.03 || b.vy > 0) { b.vy -= 11 * dt; p.x += b.vx * dt; p.z += b.vz * dt; p.y = Math.max(0.03, p.y + b.vy * dt); b.mesh.rotation.x += dt * 9; } else if (b.stays) { b.mesh.rotation.x = 0; b.mesh.rotation.z = 0; return true; }
      if (b.t > 0.9 && !b.stays) { this.room.remove(b.mesh); return false; }
      return true;
    });
    this.renderer.render(this.scene, this.camera);
  }
  mark(i, sign, full, kind, at) {
    const el = this.marks.children[i];
    if (el.textContent !== sign) el.textContent = sign;
    el.className = `mark ${kind}${sign ? ' on' : ''}`;
    el.style.setProperty('--full', full.toFixed(2));
    el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
  }
}
