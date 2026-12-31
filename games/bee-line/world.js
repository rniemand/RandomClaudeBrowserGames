// Draws a Flight and never changes it. `happen(event)` takes what the rules report.

const PLACES = [
  { sky: 0xbfe8f5, light: 0xfff6dc, below: 0x7fb060, ground: '#79bd58', dark: '#6bb04d', spot: '#93d06c' },
  { sky: 0xf6dfb8, light: 0xfff0d0, below: 0xa07048, ground: '#9a6844', dark: '#83553a', spot: '#b07c54' },
  { sky: 0xffc9a0, light: 0xffe0b0, below: 0x8a9a50, ground: '#86c25a', dark: '#6fae4c', spot: '#a4d470' },
];
const LEAVES = [0x2f8a4a, 0x2a7a3c, 0xb0602a]; // hedges, by season
const PETALS = [0xff7fae, 0xffffff, 0xb79bff, 0xffa24a, 0x7fd0ff];
const SHARDS = { ant: 0x8c2a1a, beetle: 0x2f6fb8, wasp: 0xff8a1a, snail: 0xc4553a };
const DEPTH = 84;       // the length of garden that stands beside the path
const MAX_BITS = 460;
const HIGH = 0.95;      // how high the bees fly
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const paper = (w, h, draw) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};
const FONT = '"Baloo 2", "Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 120);
    this.view = 0;
    this.shake = 0;
    this.time = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1);
    this.sun.position.set(-6, 12, 7);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x777777, 1.9);
    this.scene.add(this.sun, this.sky);
    const crowd = this.crowd = new THREE.MeshLambertMaterial({ vertexColors: true });
    const many = (shape, material, count) => {
      const mesh = new THREE.InstancedMesh(shape, material, count);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, new THREE.Color(1, 1, 1));
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor.array.fill(1);
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.scene.add(mesh);
      return mesh;
    };
    const clear = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const round = new THREE.CylinderGeometry(0.5, 0.5, 0.01, 14);
    this.shades = many(round, clear(0x1f2a1a, 0.24), MAX_BEES + MAX_ANTS + 80);
    this.shades.renderOrder = 1;
    this.swarm = many(beeShape(), crowd, MAX_BEES + 8);
    this.wings = many(wingShape(), clear(0xffffff, 0.7), MAX_BEES + 60);
    this.herds = {
      ant: many(antShape(), crowd, MAX_ANTS), beetle: many(beetleShape(), crowd, 60),
      wasp: many(waspShape(), crowd, 50), snail: many(snailShape(), crowd, 12),
    };
    this.blossoms = many(blossomShape(), crowd, 260);
    this.bushes = many(bushShape(0xffffff), crowd, 260);
    this.buds = many(budShape(), crowd, 24);
    this.bits = many(TINY, new THREE.MeshLambertMaterial(), MAX_BITS);
    this.grains = many(TINY, new THREE.MeshBasicMaterial({ fog: false }), 400);
    this.stings = many(new THREE.ConeGeometry(0.2, 0.9, 7).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial(), 160);
    const soft = paper(64, 64, (c, w) => {
      const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
      g.addColorStop(0, '#ffffffff');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    });
    this.halo = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, color: 0xfff2a8 }));
    this.scene.add(this.halo);
    this.crown = new THREE.Mesh(crownShape(), crowd);
    this.scene.add(this.crown);

    // Things there are only a few of are made once and lent out again and again.
    this.hoops = Array.from({ length: 8 }, () => {
      const ring = new THREE.Mesh(hoopShape.made ??= hoopShape(), crowd);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthTest: false }));
      plate.position.set(0, 3.45, 0);
      plate.renderOrder = 5;
      ring.add(plate);
      this.scene.add(ring);
      return { ring, plate };
    });
    const web = paper(256, 160, (c, w, h) => {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      const x = w / 2, y = h / 2;
      for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * 0.5236) * w * 0.52, y + Math.sin(i * 0.5236) * h * 0.52); c.stroke(); }
      for (let r = 0.16; r < 0.55; r += 0.12) {
        c.beginPath();
        for (let i = 0; i <= 12; i++) c.lineTo(x + Math.cos(i * 0.5236) * w * r, y + Math.sin(i * 0.5236) * h * r);
        c.stroke();
      }
    });
    this.webs = Array.from({ length: 8 }, () => {
      const group = new THREE.Group();
      const net = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.3), new THREE.MeshBasicMaterial({ map: web, transparent: true, side: 2, depthWrite: false }));
      net.position.y = 1.2;
      group.add(net);
      for (const s of [-1, 1]) put(group, ROD, paint(0x7a5236), [s * 1.9, 1.25, 0], [0.09, 2.6, 0.09], [0, 0, s * 0.08]);
      put(group, BALL, paint(INK), [0.5, 1.5, 0.1], [0.22, 0.26, 0.16]);
      this.scene.add(group);
      return group;
    });
    this.lanes = Array.from({ length: 6 }, () => {
      const back = new THREE.Mesh(flat, clear(0xff1f3d, 0.5)), front = new THREE.Mesh(flat, clear(0xff1f3d, 0.6));
      this.scene.add(back, front);
      return { back, front };
    });
    this.tongue = new THREE.Mesh(BOX, paint(0xff6f8f));
    this.scene.add(this.tongue);
    this.words = new Map();
    this.color = new THREE.Color();
    this.white = new THREE.Color(1, 1, 1);
    this.point = new THREE.Vector3();
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.size = { w, h };
    const half = Math.max(0.38, Math.min(0.74, 0.34 / (w / h)));
    this.camera.fov = Math.atan(half) * 360 / Math.PI;
    this.camera.updateProjectionMatrix();
  }
  reset(flight) {
    this.bitList = [];
    this.bigger = new Map();
    this.gone = false;
    this.offset ??= 0;
    if (this.boss) this.dropBoss();
    const part = partOf(flight.stage);
    this.leaf = new THREE.Color(LEAVES[flight.season]);
    if (this.part === part) return;
    this.part = part;
    const place = PLACES[part];
    this.scene.background = new THREE.Color(place.sky);
    this.scene.fog = new THREE.Fog(place.sky, 40, 72);
    this.sun.color.set(place.light);
    this.sky.groundColor.set(place.below);
    if (this.stage) {
      this.scene.remove(this.stage);
      this.ground.material.map.dispose();
      this.ground.material.dispose();
      this.ground.geometry.dispose();
      for (const p of this.props) p.geometry.dispose();
    }
    this.stage = new THREE.Group();
    this.scene.add(this.stage);
    const chance = dice(part + 5);
    const map = paper(512, 512, (c, w) => {
      c.fillStyle = place.ground;
      c.fillRect(0, 0, w, w);
      c.fillStyle = place.dark;
      if (part === 0) for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse(chance.upTo(w), 20 + chance.upTo(w - 40), 14 + chance.upTo(20), 8 + chance.upTo(10), 0, 0, 7); c.fill(); }
      if (part === 1) for (let i = 0; i < 8; i++) c.fillRect(0, i * 64, w, 26);
      if (part === 2) for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 64, w);
      c.fillStyle = place.spot;
      for (let i = 0; i < 170; i++) { c.beginPath(); c.arc(chance.upTo(w), 6 + chance.upTo(w - 12), 2 + chance.upTo(3), 0, 7); c.fill(); }
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 6);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map }));
    this.ground.position.z = -42;
    this.stage.add(this.ground);
    const shapes = PROPS[part].map(make => make());
    this.props = [];
    for (let i = 0; i < 26; i++) {
      const mesh = new THREE.Mesh(shapes[chance.upTo(shapes.length)], this.crowd), side = i % 2 ? 1 : -1;
      mesh.position.x = side * (9.6 + chance.fraction() * 4.5);
      mesh.rotation.y = chance.fraction() * 0.8 - 0.4;
      mesh.scale.setScalar(0.8 + chance.fraction() * 0.5);
      mesh.userData.at = i * DEPTH / 26 + chance.fraction();
      this.stage.add(mesh);
      this.props.push(mesh);
    }
  }
  dropBoss() {
    this.scene.remove(this.boss.group);
    this.boss.group.traverse(o => o.geometry?.dispose());
    this.boss.skin.dispose();
    this.boss = null;
  }
  word(text) {
    if (!this.words.has(text)) this.words.set(text, paper(160, 80, (c, w, h) => {
      c.font = `800 62px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 14;
      c.strokeStyle = '#33202e';
      c.fillStyle = '#ffe27a';
      c.strokeText(text, w / 2, h * 0.55);
      c.fillText(text, w / 2, h * 0.55);
    }));
    return this.words.get(text);
  }

  // ---- what happens ----
  happen(e, flight) {
    if (e.type === 'squash') this.burst(e.x, 0.4, e.z, e.kind === 'ant' ? 4 : 16, SHARDS[e.kind], e.kind === 'ant' ? 4 : 7, e.kind === 'ant' ? 0.1 : 0.17);
    else if (e.type === 'join') this.burst(e.x, HIGH, e.z, Math.min(12, 3 + e.n), HONEY, 4);
    else if (e.type === 'fall') this.burst(e.x, HIGH, e.z, 5, HONEY, 4, 0.13);
    else if (e.type === 'coat') this.burst(e.x, HIGH, e.z, 5, 0xffffff, 4, 0.1);
    else if (e.type === 'clink') this.burst(e.x, 0.8, e.z + 0.3, 1, 0xffffff, 3, 0.08);
    else if (e.type === 'full') this.burst(e.x, 1.4, e.z, 26, 0xff7fae, 7, 0.16);
    else if (e.type === 'open') this.burst(e.x, 1.2, e.z, 22, e.what === 'bud' ? 0xff86bd : 0xffffff, 7, 0.18);
    else if (e.type === 'ram') for (let i = 0; i < 5; i++) this.burst(e.x, 0.8, e.z - i * 1.8, 5, 0xfff2a8, 6, 0.16);
    else if (e.type === 'lash') {
      this.shake = 0.5;
      this.burst(e.x, 0.2, 0, 14, 0xffffff, 6, 0.14);
    } else if (e.type === 'raid') this.shake = Math.max(this.shake, 0.18);
    else if (e.type === 'bossdown') {
      this.gone = true;
      this.shake = 1;
      for (const color of [HONEY, 0xff7fae, 0xffffff]) this.burst(e.x, 1.8, e.z, 60, color, 13, 0.26);
    }
  }
  burst(x, y, z, count, color, speed, size = 0.12) {
    const r = Math.random;
    for (let i = 0; i < count && this.bitList.length < MAX_BITS; i++) {
      const a = r() * 7, v = speed * (0.3 + r() * 0.7);
      this.bitList.push({ x, y, z, vx: Math.cos(a) * v * 0.6, vy: v * (0.4 + r() * 0.6), vz: Math.sin(a) * v * 0.6, spin: r() * 6, t: 0.4 + r() * 0.4, size: size * (0.6 + r()), color });
    }
  }

  // ---- every frame ----
  // Places one of a crowd: turned by `yaw`, then leaning by `roll`.
  place(mesh, i, x, y, z, sx, sy, sz, yaw = 0, roll = 0) {
    const m = mesh.instanceMatrix.array, o = i * 16;
    const c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
    m[o] = c * cr * sx; m[o + 1] = sr * sx; m[o + 2] = -s * cr * sx; m[o + 3] = 0;
    m[o + 4] = -c * sr * sy; m[o + 5] = cr * sy; m[o + 6] = s * sr * sy; m[o + 7] = 0;
    m[o + 8] = s * sz; m[o + 9] = 0; m[o + 10] = c * sz; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
  }
  tint(mesh, i, color, more = 1) {
    const a = mesh.instanceColor.array;
    a[i * 3] = color.r * more; a[i * 3 + 1] = color.g * more; a[i * 3 + 2] = color.b * more;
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
  shade(x, z, wide, long = wide) {
    if (this.dark < this.shades.instanceMatrix.count) this.place(this.shades, this.dark++, x, 0.03, z, wide, 1, long);
  }
  draw(flight, dt) {
    this.time += dt;
    this.offset += flight.scroll * dt;
    this.dark = 0;
    this.flap = 0;
    this.ground.material.map.offset.y = this.offset / 20 % 1;
    for (const p of this.props) {
      p.position.z = (p.userData.at + this.offset) % DEPTH - DEPTH + 13;
      p.rotation.z = Math.sin(this.time * 1.2 + p.userData.at) * 0.03;
    }
    this.drawBees(flight, dt);
    this.drawHerds(flight);
    this.drawThings(flight);
    this.drawBoss(flight, dt);
    this.drawGrains(flight);
    this.drawBits(dt);
    this.done(this.shades, this.dark);
    this.done(this.wings, this.flap);
    this.view += (flight.x * 0.36 - this.view) * Math.min(1, dt * 5);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const jolt = calm.matches ? 0 : this.shake * this.shake * 0.5, jump = () => (Math.random() - 0.5) * jolt;
    this.camera.position.set(this.view + jump(), 13 + jump(), 11);
    this.camera.lookAt(this.view + jump(), 0, -6.2);
    this.renderer.render(this.scene, this.camera);
  }
  wing(x, y, z, size, seed) {
    if (this.flap < MAX_BEES + 60) this.place(this.wings, this.flap++, x, y, z, size, size * (0.5 + Math.abs(Math.sin(this.time * 55 + seed * 9))), size);
  }
  drawBees(flight, dt) {
    let i = 0;
    const blink = flight.safe > 0 ? 1.7 : 1;
    for (const b of flight.bees) {
      // How it was a moment ago tells which way it leans.
      const lean = Math.max(-0.7, Math.min(0.7, (b.x - (b.was ?? b.x)) * 5));
      if (dt) b.was = b.x;
      b.lean = (b.lean ?? 0) + (lean - (b.lean ?? 0)) * Math.min(1, dt * 10);
      b.size = Math.min(1, (b.size ?? 0.2) + dt * 4);
      const y = HIGH + Math.sin(this.time * 7 + b.id * 20) * 0.1, size = b.size * (i ? 1.22 : 1.5);
      this.place(this.swarm, i, b.x, y, b.z, size, size, size, -b.lean * 0.7, -b.lean);
      this.tint(this.swarm, i, this.white, blink);
      this.wing(b.x, y, b.z, size, b.id);
      this.shade(b.x, b.z + 0.25, 0.4, 0.55);
      if (!i) {
        this.crown.position.set(b.x, y + 0.27, b.z - 0.3);
        this.crown.scale.setScalar(size);
      }
      i++;
    }
    for (const g of flight.guards) {
      this.place(this.swarm, i, g.x, 1.1, g.z, 2.3, 2.3, 2.3, -this.time * 2.6);
      this.tint(this.swarm, i++, this.white, 1.2);
      this.wing(g.x, 1.1, g.z, 2.3, i);
      this.shade(g.x, g.z + 0.3, 0.9);
    }
    this.crown.visible = flight.bees.length > 0;
    this.done(this.swarm, i);
    this.halo.position.set(flight.x, 0.05, flight.z);
    this.halo.scale.setScalar(Math.max(0.01, flight.safe) * 26);
    this.halo.material.opacity = Math.max(0, flight.safe) * 2;
    this.halo.visible = flight.safe > 0;
  }
  drawHerds(flight) {
    const count = { ant: 0, beetle: 0, wasp: 0, snail: 0 };
    for (const a of flight.ants) {
      const mesh = this.herds[a.kind], i = count[a.kind];
      if (i >= mesh.instanceMatrix.count) continue;
      count[a.kind]++;
      const step = this.time * 13 + a.seed * 30, flies = a.kind === 'wasp', size = a.kind === 'snail' ? 1 : 0.95 + a.seed * 0.2;
      const y = flies ? HIGH + 0.2 + Math.sin(this.time * 9 + a.seed * 9) * 0.12 : Math.abs(Math.sin(step)) * 0.05;
      const shiver = flies && a.aim && !a.dive ? Math.sin(this.time * 60) * 0.07 : 0;
      this.place(mesh, i, a.x + shiver, y, a.z, size, size, size, Math.sin(step) * (a.kind === 'ant' ? 0.18 : 0.05), a.kind === 'snail' ? 0 : Math.sin(step) * 0.05);
      this.tint(mesh, i, this.white, a.hurt > 0 ? 2.4 : 1);
      if (flies) this.wing(a.x + shiver, y, a.z, 1.7, a.seed);
      this.shade(a.x, a.z, a.kind === 'ant' ? 0.55 : a.kind === 'snail' ? 1.6 : 1.1, a.kind === 'snail' ? 3 : undefined);
    }
    for (const kind in count) this.done(this.herds[kind], count[kind]);
  }
  drawThings(flight) {
    let blossoms = 0, bushes = 0, buds = 0, hoops = 0, webs = 0;
    for (const t of flight.things) {
      if (t.z < -VIEW) continue;
      const seed = Math.abs(t.x * 37 + (t.at ?? 0) * 11) % 5;
      if (t.type === 'blossom') {
        if (blossoms >= 260) continue;
        this.place(this.blossoms, blossoms, t.x, Math.sin(this.time * 3 + seed) * 0.05, t.z, 1.25, 1.25, 1.25, seed);
        this.tint(this.blossoms, blossoms++, this.color.set(PETALS[seed | 0]));
        this.shade(t.x, t.z, 0.9);
      } else if (t.type === 'hedge') {
        for (let x = -9.4; x < 9.5 && bushes < 260; x += 0.78) {
          // Bushes stay out of the gap by their own width, so what looks free is free.
          if (t.gaps.some(([at, half]) => Math.abs(x - at) < half + 0.42)) continue;
          const s = 0.92 + (Math.abs(x * 7) % 1) * 0.25;
          this.place(this.bushes, bushes, x, 0, t.z, s, s, s, Math.sin(x * 9) * 0.5, Math.sin(this.time * 2 + x) * 0.03);
          this.tint(this.bushes, bushes++, this.leaf, 0.9 + (Math.abs(x * 3) % 1) * 0.25);
        }
      } else if (t.type === 'bud' && buds < 24) {
        const hurt = this.fresh(flight, t), s = 1 + (1 - t.hp / t.most) * 0.35;
        this.place(this.buds, buds, t.x, 0, t.z, s, s, s, seed, Math.sin(this.time * 2 + seed) * 0.05);
        this.tint(this.buds, buds++, this.white, hurt ? 1.6 : 1);
        this.shade(t.x, t.z, 1.4);
      } else if (t.type === 'web' && webs < this.webs.length) {
        const g = this.webs[webs++];
        g.visible = true;
        g.position.set(t.x, 0, t.z);
        g.children[0].material.opacity = 0.35 + 0.6 * t.hp / t.most;
        g.children[0].scale.setScalar(this.fresh(flight, t) ? 1.05 : 1);
      } else if (t.type === 'hoop' && hoops < this.hoops.length) {
        const { ring, plate } = this.hoops[hoops++];
        ring.visible = true;
        ring.position.set(t.x, 0, t.z);
        ring.rotation.z = 0;
        plate.visible = !t.used;
        plate.material.map = this.word(`+${t.room}`);
        this.shade(t.x, t.z, 2.8, 0.5);
      }
    }
    for (let i = hoops; i < this.hoops.length; i++) this.hoops[i].ring.visible = false;
    for (let i = webs; i < this.webs.length; i++) this.webs[i].visible = false;
    this.done(this.blossoms, blossoms);
    this.done(this.bushes, bushes);
    this.done(this.buds, buds);
  }
  fresh(flight, t) {
    return flight.time - (t.hurt ?? -9) < 0.09;
  }
  drawBoss(flight, dt) {
    const b = flight.boss;
    if (b && !this.boss && !this.gone) {
      this.boss = makeBoss(b.id);
      this.scene.add(this.boss.group);
    }
    if (this.boss && (this.gone || !b)) this.dropBoss();
    if (this.boss) {
      const { group, skin, parts } = this.boss, open = b.open > 0;
      group.position.set(b.x, b.id === 'hornet' ? Math.sin(this.time * 4) * 0.2 : 0, b.z);
      group.rotation.z = b.id === 'mower' ? (Math.random() - 0.5) * 0.03 : 0;
      skin.emissive.set(b.hurt > 0 ? 0x4a3a2a : open ? 0x3a2408 : 0);
      if (parts.throat) {
        const swell = open ? 1.25 + Math.sin(this.time * 14) * 0.15 : 0.8;
        parts.throat.scale.setScalar(parts.throat.scale.x + (swell - parts.throat.scale.x) * Math.min(1, dt * 10));
        const ready = flight.strips.some(s => !s.done) ? 0.9 : 1;
        parts.body.scale.set(1 / ready, ready + Math.sin(this.time * 3) * 0.02, 1);
      }
      if (parts.left) for (const [wing, s] of [[parts.left, -1], [parts.right, 1]]) wing.rotation.z = Math.sin(this.time * 60) * 0.5 * s;
      if (parts.blade) parts.blade.position.x = Math.sin(this.time * 40) * 0.2;
      this.shade(b.x, b.z, b.size * 2.3, b.size * 1.9);
    }
    this.lanes.forEach(({ back, front }, i) => {
      const s = flight.strips[i];
      back.visible = front.visible = !!s && !flight.over;
      if (!s) return;
      const long = 24, near = -8;
      back.position.set(s.x, 0.06, near);
      back.scale.set(s.wide * 2, 1, long);
      const full = Math.min(1, 1 - s.t / s.most);
      front.position.set(s.x, 0.07, near - long / 2 + long * full / 2);
      front.scale.set(s.wide * 2, 1, Math.max(0.01, long * full));
      front.material.opacity = s.done ? 0.9 : 0.6;
    });
    // Wasps show where they will dive, in the same way.
    const free = this.lanes.slice(flight.strips.length), aim = flight.ants.filter(a => a.aim);
    free.forEach(({ back }, i) => {
      const a = aim[i];
      if (!a || flight.over) return;
      back.visible = true;
      back.position.set(a.x, 0.06, a.z / 2 + 4);
      back.scale.set(1.2, 1, 8 - a.z);
    });
    const lash = flight.strips.find(s => s.done && s.by === 'tongue');
    this.tongue.visible = !!lash && !!b;
    if (this.tongue.visible) {
      const from = b.z + 1.8, to = 5;
      this.tongue.position.set((b.x + lash.x) / 2, 0.8, (from + to) / 2);
      this.tongue.scale.set(1.5, 0.35, to - from);
      this.tongue.rotation.y = Math.atan2(lash.x - b.x, to - from);
    }
    flight.stings.slice(0, 160).forEach((s, i) => {
      this.place(this.stings, i, s.x, HIGH, s.z, 1, 1, 1, Math.atan2(s.vx, s.vz));
      this.tint(this.stings, i, this.color.set(b?.id === 'mower' ? 0x3f9a3a : 0xc01c3c));
      this.shade(s.x, s.z, 0.35, 0.8);
    });
    this.done(this.stings, Math.min(160, flight.stings.length));
  }
  drawGrains(flight) {
    const n = Math.min(400, flight.pollen.length), size = 0.16 + 0.08 * flight.has('big');
    this.color.set(flight.line ? 0xffffff : 0xffe04a);
    for (let i = 0; i < n; i++) {
      const p = flight.pollen[i];
      this.place(this.grains, i, p.x, 0.75, p.z, size, size, flight.line ? 0.5 : 0.24, 0);
      this.tint(this.grains, i, this.color);
    }
    this.done(this.grains, n);
  }
  drawBits(dt) {
    let n = 0;
    for (const p of this.bitList) {
      p.t -= dt;
      if (p.t <= 0) continue;
      p.vy -= 16 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.08) { p.y = 0.08; p.vy *= -0.4; }
      const size = p.size * Math.min(1, p.t * 4);
      this.place(this.bits, n, p.x, p.y, p.z, size, size, size, p.spin + this.time * 8, p.spin);
      this.tint(this.bits, n, this.color.set(p.color));
      this.bitList[n++] = p;
    }
    this.bitList.length = n;
    this.done(this.bits, n);
  }
  // Where a place in the garden is on the screen, in CSS pixels, and back.
  spot(x, y, z) {
    this.point.set(x, y, z).project(this.camera);
    return { x: (this.point.x + 1) / 2 * this.size.w, y: (1 - this.point.y) / 2 * this.size.h };
  }
  under(px, py) {
    const eye = this.camera.position;
    this.point.set(px / this.size.w * 2 - 1, 1 - py / this.size.h * 2, 0.5).unproject(this.camera).sub(eye);
    const t = (HIGH - eye.y) / Math.min(-0.01, this.point.y);
    return { x: eye.x + this.point.x * t, z: eye.z + this.point.z * t };
  }
}
