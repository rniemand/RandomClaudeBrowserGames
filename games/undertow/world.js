// Undertow: everything 3D. Reads what it is told and never changes the game.

const WATERS = [
  { top: 0x9fe0cf, mid: 0x3f9ba0, low: 0x14505f, sky: 1.9, sun: 1.7, ground: 0x4f7566 },
  { top: 0x2b7590, mid: 0x154a68, low: 0x08233a, sky: 1.25, sun: 1.0, ground: 0x24465a },
  { top: 0x0e2a3e, mid: 0x081a29, low: 0x04090f, sky: 0.85, sun: 0.65, ground: 0x1b2833 },
];
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const BOAT_X = -3.9;

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    this.scene.fog = new THREE.Fog(0, 14, 46);
    this.sky = new THREE.HemisphereLight(0xe6fff8, 0x27404a, 1.5);
    this.sun = new THREE.DirectionalLight(0xfff6dc, 1.5);
    this.sun.position.set(-3, 9, 7);
    this.scene.add(this.sky, this.sun);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = motion.matches;
    motion.addEventListener('change', () => { this.still = motion.matches; });

    this.t = 0;
    this.shake = 0;
    this.water = 0; // zone as drawn, which slides between whole numbers
    this.zone = 0;
    this.sink = 0; // 1 at the start of a descent, 0 on arrival
    this.foes = [];
    this.shots = [];
    this.gone = [];
    this.at = new THREE.Vector3();

    const paper = document.createElement('canvas');
    paper.width = 2;
    paper.height = 128;
    this.paper = paper.getContext('2d');
    this.backdrop = new THREE.CanvasTexture(paper);
    this.backdrop.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.backdrop;

    this.fade = this.makeFade();
    this.posing = false; // on the title screen the boat keeps clear of the words
    this.berth = [BOAT_X, 0];
    this.land = [this.shelf(), this.drop(), this.trench()];
    for (const land of this.land) this.scene.add(land);
    this.makeSpecks();
    this.beam = this.makeBeam();
    this.setBoat('dogfish');
    this.tint();
    this.resize();
  }
  resize() {
    const box = this.renderer.domElement.parentElement;
    const [w, h] = [Math.max(1, box.clientWidth), Math.max(1, box.clientHeight)];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Far enough back for 13.6 units across and 7 up, whichever is tighter.
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    this.away = Math.max(13.6 / (2 * tan * this.camera.aspect), 7.6 / (2 * tan));
    this.camera.updateProjectionMatrix();
    // Measured from the boat, so that a tall screen, seen from further off, is no murkier.
    this.scene.fog.near = this.away + 1;
    this.scene.fog.far = this.away + 31;
    this.size = { w, h };
  }

  // ---------------------------------------------------------------- scenery

  shelf() {
    const g = new THREE.Group();
    const sand = new THREE.PlaneGeometry(90, 40, 60, 24);
    const p = sand.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.6) * 0.25 + Math.cos(p.getY(i) * 0.9 + p.getX(i) * 0.3) * 0.3);
    sand.computeVertexNormals();
    put(g, sand, paint(0xb9ab7c, { flat: true }), [0, -5.2, -14], [1], [-Math.PI / 2, 0, 0]);
    this.sway = [];
    for (let i = 0; i < 26; i++) {
      const [x, z] = [-20 + ((i * 7.3) % 41), -5 - ((i * 3.7) % 15)];
      const tall = 5 + (i % 4);
      const weed = chain(g, [x, -5.2, z], { joints: tall, radius: 0.16, length: 0.62, color: i % 3 ? 0x47743f : 0x7a7f35, turn: [Math.PI, 0, 0] });
      this.sway.push(t => weed(t + i, 0.09, 0.9));
    }
    for (let i = 0; i < 16; i++) put(g, LUMP, paint(i % 2 ? 0x6d7a66 : 0x81745c, { flat: true }), [-19 + i * 2.7, -5.1, -6 - ((i * 5.1) % 13)], [0.7 + (i % 3) * 0.5, 0.6 + (i % 4) * 0.4, 0.8], [i, i * 2, 0]);
    this.shafts = [];
    for (let i = 0; i < 6; i++) {
      const light = new THREE.MeshBasicMaterial({ color: 0xd8fff0, map: this.fade, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
      this.shafts.push(put(g, new THREE.CylinderGeometry(0.5, 1.7, 26, 4, 1, true), light, [-11 + i * 4.6, 3, -9 - (i % 3) * 2], [1, 1, 0.1], [0, 0, 0.38]));
    }
    return g;
  }
  drop() {
    const g = new THREE.Group();
    // The cliff falls away on the left. Ledges keep a few sponges and one lost ship.
    for (let i = 0; i < 46; i++) {
      const y = -13 + ((i * 2.9) % 26);
      put(g, LUMP, paint([0x3a4e5c, 0x2f4250, 0x46596a][i % 3], { flat: true }), [-15 + ((i * 3.3) % 9) + y * -0.18, y, -11 - ((i * 1.7) % 7)], [2.2 + (i % 3) * 0.7, 1.5 + (i % 4) * 0.4, 1.8], [i, i * 1.7, i * 0.6]);
    }
    for (let i = 0; i < 12; i++) put(g, new THREE.CylinderGeometry(0.4, 0.16, 1.1, 9, 1, true), paint(i % 2 ? 0xb8674e : 0xc0a04f, { flat: true }), [-9.5 + ((i * 2.3) % 5), -9 + ((i * 4.1) % 17), -7.5 - (i % 3)], [1], [0.2, 0, Math.sin(i) * 0.4]);
    const ship = new THREE.Group();
    ship.position.set(10.5, -4.6, -17);
    ship.rotation.set(0.1, -0.5, 0.35);
    g.add(ship);
    const hull = paint(0x4b4038, { flat: true });
    put(ship, new THREE.CapsuleGeometry(1.5, 7, 4, 8), hull, [0, 0, 0], [0.8, 1, 0.75], [0, 0, Math.PI / 2]);
    for (const x of [-2.4, 0.4, 3]) { put(ship, ROD, hull, [x, 2.7, 0], [0.11, 4, 0.11]); put(ship, ROD, hull, [x, 3.4, 0], [0.07, 2.2, 0.07], [Math.PI / 2, 0, 0]); }
    return g;
  }
  trench() {
    const g = new THREE.Group();
    this.vents = [];
    for (let i = 0; i < 13; i++) {
      const [x, z, h] = [-16 + i * 2.8, -8 - ((i * 4.3) % 9), 3 + ((i * 2.7) % 5)];
      put(g, new THREE.CylinderGeometry(0.35, 1.0, h, 7), paint(0x2c3036, { flat: true }), [x, -5.4 + h / 2, z], [1], [0, i, Math.sin(i * 3) * 0.12]);
      const glow = put(g, BALL, paint(i % 3 ? 0xff7a33 : 0xffb14a, { glow: 1.3 }), [x, -5.35 + h, z], [0.3, 0.12, 0.3]);
      if (i % 2) this.vents.push(glow);
    }
    for (let i = 0; i < 22; i++) put(g, LUMP, paint(0x20262d, { flat: true }), [-22 + i * 2.1, -5.6, -5 - ((i * 3.1) % 12)], [1.6, 0.8 + (i % 3) * 0.5, 1.5], [i, i, 0]);
    // Eyes in the dark that shut now and then.
    this.watchers = [];
    for (let i = 0; i < 9; i++) {
      const pair = new THREE.Group();
      pair.position.set(-13 + ((i * 6.7) % 27), -2 + ((i * 2.3) % 7), -15 - (i % 4));
      for (const x of [-0.18, 0.18]) put(pair, BALL, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8ef0c8 : 0xffd27a, fog: false }), [x, 0, 0], [0.06]);
      g.add(pair);
      this.watchers.push(pair);
    }
    return g;
  }
  makeSpecks() {
    // The first part of the list is drifting snow, the rest is bubbles waiting to be used.
    this.snow = 170;
    this.specks = Array.from({ length: 430 }, (_, i) => (i < this.snow
      ? { x: (Math.random() - 0.5) * 26, y: (Math.random() - 0.5) * 16, z: -9 + Math.random() * 13, vy: -0.12 - Math.random() * 0.15, life: 1 }
      : { x: 0, y: -99, z: 0, vx: 0, vy: 0, life: 0 }));
    const geometry = new THREE.BufferGeometry();
    this.spots = new THREE.BufferAttribute(new Float32Array(this.specks.length * 3), 3);
    geometry.setAttribute('position', this.spots);
    const paper = document.createElement('canvas');
    paper.width = paper.height = 32;
    const c = paper.getContext('2d');
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath();
    c.arc(16, 16, 13, 0, 7);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.stroke();
    const dots = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.12, map: new THREE.CanvasTexture(paper), transparent: true, opacity: 0.65, depthWrite: false, fog: false }));
    dots.frustumCulled = false;
    this.scene.add(dots);
    this.nextBubble = this.snow;
  }
  bubbles(x, y, n, spread = 0.3, vx = 0) {
    for (let i = 0; i < n; i++) {
      const s = this.specks[this.nextBubble];
      this.nextBubble = this.nextBubble + 1 < this.specks.length ? this.nextBubble + 1 : this.snow;
      Object.assign(s, { x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread, z: (Math.random() - 0.5) * spread + 0.4, vx: vx + (Math.random() - 0.5) * spread * 2, vy: 0.8 + Math.random() * 1.6, life: 0.8 + Math.random() * 1.2 });
    }
  }
  // White at the top of a shape and black at the bottom, so that added light runs out before its edge.
  makeFade() {
    const paper = document.createElement('canvas');
    paper.width = 1;
    paper.height = 64;
    const c = paper.getContext('2d');
    const wash = c.createLinearGradient(0, 0, 0, 64);
    wash.addColorStop(0, '#fff');
    wash.addColorStop(0.45, '#777');
    wash.addColorStop(0.92, '#000');
    c.fillStyle = wash;
    c.fillRect(0, 0, 1, 64);
    return new THREE.CanvasTexture(paper);
  }
  makeBeam() {
    const cone = new THREE.ConeGeometry(1.5, 8, 24, 1, true);
    cone.translate(0, -4, 0);
    return new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0xfff0bd, map: this.fade, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  }
  tint() {
    const a = WATERS[Math.floor(this.water)], b = WATERS[Math.min(WATERS.length - 1, Math.floor(this.water) + 1)];
    const t = this.water % 1;
    const color = k => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t);
    const wash = this.paper.createLinearGradient(0, 0, 0, 128);
    wash.addColorStop(0, `#${color('top').getHexString()}`);
    wash.addColorStop(0.45, `#${color('mid').getHexString()}`);
    wash.addColorStop(1, `#${color('low').getHexString()}`);
    this.paper.fillStyle = wash;
    this.paper.fillRect(0, 0, 2, 128);
    this.backdrop.needsUpdate = true;
    this.scene.fog.color = color('mid').lerp(color('low'), 0.35);
    this.sky.intensity = mix(a.sky, b.sky, t);
    this.sky.groundColor = color('ground');
    this.sun.intensity = mix(a.sun, b.sun, t);
    this.beam.material.opacity = 0.14 + this.water * 0.09;
  }

  // ---------------------------------------------------------------- cast

  setBoat(id) {
    if (this.boatId === id) return;
    this.boatId = id;
    if (this.boat) this.scene.remove(this.boat);
    this.boat = buildBoat(id);
    this.beam.position.set(...this.boat.userData.lamp);
    this.beam.rotation.z = Math.PI / 2 - 0.06;
    this.boat.add(this.beam);
    this.boat.scale.setScalar(1.05);
    this.lunge = 0;
    this.sunk = 0;
    this.scene.add(this.boat);
  }
  // `fresh` creatures swim in, others are simply there.
  setFoes(foes, fresh) {
    for (const foe of this.foes) this.scene.remove(foe.body);
    const spots = { 1: [3.7], 2: [2.0, 5.2], 3: [1.1, 3.6, 6.0] }[foes.length] ?? [];
    this.foes = foes.map(({ id, hp }, i) => {
      const body = buildMonster(id);
      const big = FOES[id].boss;
      const size = big ? 1.12 : foes.length === 3 ? 0.95 : 1.15;
      body.scale.setScalar(size);
      const foe = { id, body, size, x: spots[i], y: big ? -0.1 : [0, 0.35, -0.3][i], z: 0, high: MONSTERS[id].height * size, coming: fresh ? 1 : 0, lunge: 0, flinch: 0, dead: hp > 0 ? 0 : 1, t: i * 2.3 };
      body.visible = hp > 0;
      this.scene.add(body);
      return foe;
    });
  }
  descend(zone) {
    this.zone = zone;
    if (this.still) this.water = zone;
    this.sink = this.still ? 0 : 1;
  }
  // Goes straight there, as when a dive is picked up again.
  arrive(zone) {
    this.zone = this.water = zone;
    this.sink = 0;
    this.sunk = 0;
  }
  shoot(kind, i) {
    const foe = this.foes[i];
    if (!foe || this.still) return;
    const colors = { torpedo: 0xd9d2bd, twin: 0xd9d2bd, coil: 0x9df3ff, cannon: 0xffffff, charges: 0x3d4448, valve: 0xffb45a };
    const color = colors[kind] ?? 0xe8c36a;
    const body = put(this.scene, kind === 'charges' ? BALL : new THREE.CapsuleGeometry(0.09, 0.42, 4, 10), paint(color, { glow: kind === 'coil' || kind === 'valve' ? 1 : 0.15 }), [0, 0, 0], [kind === 'charges' ? 0.2 : kind === 'cannon' ? 2 : 1.2], [0, 0, Math.PI / 2]);
    this.shots.push({ body, foe, t: 0, arc: kind === 'charges' ? 1.4 : 0 });
    this.lunge = -0.5;
  }
  flinch(i, hard) {
    const foe = this.foes[i];
    if (!foe) return;
    foe.flinch = 1;
    this.bubbles(foe.x - 0.4, foe.y, hard ? 16 : 7, 0.7);
  }
  lungeFoe(i) {
    if (this.foes[i]) this.foes[i].lunge = 1;
  }
  kill(i) {
    const foe = this.foes[i];
    if (!foe || foe.dead) return;
    foe.dead = 0.001;
    this.bubbles(foe.x, foe.y, 40, 1.4);
  }
  jolt(n) {
    if (!this.still) this.shake = Math.min(1, this.shake + 0.15 + n * 0.035);
    this.bubbles(BOAT_X + 0.6, 0, 6 + Math.min(20, n), 1.1);
  }
  sinkBoat() {
    this.sunk = 0.001;
    this.bubbles(BOAT_X, 0, 60, 2);
  }

  // Where a point in the scene falls on the stage, in pixels.
  project(x, y) {
    this.at.set(x, y, 0).project(this.camera);
    return [((this.at.x + 1) / 2) * this.size.w, ((1 - this.at.y) / 2) * this.size.h];
  }

  draw(dt) {
    this.t += dt;
    const { t } = this;
    this.sink = Math.max(0, this.sink - dt / 1.7);
    if (this.water !== this.zone) {
      const step = dt / 1.7;
      this.water = Math.abs(this.zone - this.water) <= step ? this.zone : this.water + Math.sign(this.zone - this.water) * step;
      this.tint();
    }
    const falling = ease(this.sink);
    this.land.forEach((land, i) => {
      const off = i - this.water;
      land.visible = Math.abs(off) < 0.999;
      land.position.y = -off * 24 - (off === 0 ? falling * 7 : 0);
    });
    if (this.land[0].visible) {
      for (const sway of this.sway) sway(t);
      this.shafts.forEach((s, i) => { s.material.opacity = 0.12 + Math.sin(t * 0.5 + i * 1.9) * 0.06; });
    }
    if (this.land[2].visible) this.watchers.forEach((w, i) => { w.scale.y = Math.sin(t * 0.7 + i * 2.1) > 0.75 ? 0.05 : 1; });

    this.boat.userData.move(this.sunk ? 0 : t * (1 + falling * 2));
    this.lunge = mix(this.lunge, 0, Math.min(1, dt * 6));
    if (this.sunk) this.sunk = Math.min(1, this.sunk + dt / 3);
    const slide = Math.min(1, dt * 2.5);
    this.berth[0] = mix(this.berth[0], this.posing ? 2.2 : BOAT_X, slide);
    this.berth[1] = mix(this.berth[1], this.posing ? -1 : 0, slide);
    this.boat.position.set(this.berth[0] + this.lunge, this.berth[1] + Math.sin(t * 0.9) * 0.12 - this.sunk ** 2 * 9, 0);
    this.boat.rotation.set(Math.sin(t * 0.7) * 0.04 + this.sunk * 0.8, 0.22, Math.sin(t * 0.8) * 0.03 - falling * 0.4 - this.sunk * 0.7);

    for (const foe of this.foes) {
      foe.t += dt;
      foe.coming = Math.max(0, foe.coming - dt / 1.1);
      foe.lunge = Math.max(0, foe.lunge - dt / 0.45);
      foe.flinch = Math.max(0, foe.flinch - dt / 0.35);
      if (foe.dead) {
        foe.dead = Math.min(1, foe.dead + dt / 1.3);
        if (foe.dead === 1) foe.body.visible = false;
      }
      const bite = Math.sin(foe.lunge * Math.PI) * 1.5;
      foe.body.position.set(foe.x + ease(foe.coming) * 8 - bite + foe.flinch * 0.25, foe.y + Math.sin(foe.t * 1.1) * 0.13 - foe.dead ** 2 * 7, foe.z);
      foe.body.rotation.set(foe.dead * 2.4, 0.25, foe.flinch * -0.14 + bite * 0.05);
      foe.body.userData.move(foe.dead ? foe.t * 0.2 : foe.t);
    }

    for (const shot of this.shots) {
      shot.t += dt / 0.24;
      const k = Math.min(1, shot.t);
      shot.body.position.set(mix(BOAT_X + 1.6, shot.foe.x - 0.4, k), mix(-0.2, shot.foe.y, k) + Math.sin(k * Math.PI) * shot.arc, 0.3);
      if (Math.random() < 0.7) this.bubbles(shot.body.position.x - 0.3, shot.body.position.y, 1, 0.1);
      if (k === 1) this.scene.remove(shot.body);
    }
    this.shots = this.shots.filter(s => s.t < 1);

    if (Math.random() < dt * 5) this.bubbles(this.boat.position.x - 1.7, this.boat.position.y, 1, 0.2, -0.6);
    this.specks.forEach((s, i) => {
      if (i < this.snow) {
        s.y += (s.vy + falling * 14) * dt;
        s.x += Math.sin(t * 0.5 + i) * dt * 0.12;
        if (s.y < -8) s.y = 8;
        if (s.y > 8) s.y = -8;
      } else if (s.life > 0) {
        s.life -= dt;
        s.x += s.vx * dt;
        s.vx *= 1 - Math.min(1, dt * 2);
        s.y += (s.vy + falling * 8) * dt;
        if (s.life <= 0) s.y = -99;
      }
      this.spots.setXYZ(i, s.x, s.y, s.z);
    });
    this.spots.needsUpdate = true;

    this.shake = Math.max(0, this.shake - dt * 2.4);
    const jar = this.shake ** 2 * 0.35;
    this.camera.position.set(Math.sin(t * 0.21) * 0.25 + (Math.random() - 0.5) * jar, 0.5 + (Math.random() - 0.5) * jar, this.away);
    this.camera.lookAt(0.25, 0, 0);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
}
