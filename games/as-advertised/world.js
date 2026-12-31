// Draws a Run and never changes it. `happen(event)` takes what the rules report.

const THEMES = [
  { name: 'dungeon', floor: '#3a3238', gap: '#251f26', wall: 0x4a3f48, sky: 0x1b1520, light: 0xffe2c0, below: 0x6a5a78, lamp: 0xff9a3a, boss: 0x9c2438 },
  { name: 'snow', floor: '#a9bccd', gap: '#8ba2b8', wall: 0x7f97b0, sky: 0xb4c8da, light: 0xffffff, below: 0x8fa8c8, lamp: 0x6ad8ff, boss: 0x2c5fae },
  { name: 'desert', floor: '#c99a5c', gap: '#ac7d45', wall: 0xb98048, sky: 0xe9bd80, light: 0xfff0d0, below: 0xa8794e, lamp: 0xff6a2a, boss: 0x1f7a6a },
  { name: 'neon', floor: '#25244a', gap: '#5a3fb0', wall: 0x2c2560, sky: 0x140f30, light: 0xdcd6ff, below: 0x6a4fc0, lamp: 0xff4fd0, boss: 0x7a22c0 },
  { name: 'lava', floor: '#43282a', gap: '#d1491c', wall: 0x522c2c, sky: 0x2e0f10, light: 0xffd0a8, below: 0xa04a3a, lamp: 0xffb02a, boss: 0x2b2b38 },
];
const themeOf = number => THEMES[Math.floor((number - 1) / 4) % THEMES.length];
const BLUE = 0x1f6dff, GOLD = 0xffc21f, RED = 0xe5262f, GREEN = 0x18b24a;
const signColor = s => !isGood(s) ? RED : s.op === 'gun' ? GREEN : s.op === 'times' || s.n >= 99 ? GOLD : BLUE;
const SHOWN = 280;      // soldiers drawn at most
const MAX_SKULLS = 260, MAX_BITS = 420, MAX_SHOTS = 160;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const paper = (w, h, draw) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};
const FONT = '"Arial Black", "Arial Rounded MT Bold", Impact, system-ui, sans-serif';
const drawText = (c, w, h, text, target) => {
  c.clearRect(0, 0, w, h);
  let size = h * 0.86;
  c.font = `900 ${size}px ${FONT}`;
  const room = w * (target ? 0.7 : 0.9), wide = c.measureText(text).width;
  if (wide > room) c.font = `900 ${size *= room / wide}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.2;
  c.strokeStyle = '#1a1426';
  c.fillStyle = '#fff';
  const x = target ? w * 0.6 : w / 2, y = h * 0.54;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
  if (!target) return;
  for (const [r, color] of [[0.3, '#fff'], [0.21, '#1a1426'], [0.12, '#fff']]) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(h * 0.38, h / 2, h * r, 0, 7);
    c.fill();
  }
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 130);
    this.view = 0;       // where the camera looks, across
    this.shake = 0;
    this.time = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.position.set(-5, 12, 8);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x777777, 1.7);
    this.scene.add(this.sun, this.sky);
    const crowd = new THREE.MeshLambertMaterial({ vertexColors: true });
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
    this.near = many(skeletonShape(), crowd, MAX_FOES);
    this.far = many(farShape(), crowd, MAX_FOES);
    this.squad = many(soldierShape(), crowd, SHOWN);
    this.skulls = many(skullShape(), crowd, MAX_SKULLS);
    this.bits = many(BOX, new THREE.MeshLambertMaterial(), MAX_BITS);
    this.boards = many(boardShape(), crowd, 160);
    this.shots = many(BOX, new THREE.MeshBasicMaterial({ fog: false }), MAX_SHOTS);
    const soft = paper(64, 64, (c, w) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#ffffffff');
      g.addColorStop(0.4, '#ffffff60');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    });
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const shine = () => new THREE.MeshBasicMaterial({ map: soft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.glows = many(flat, shine(), MAX_SHOTS);
    this.pool = new THREE.Mesh(flat, shine()); // light on the ground under the squad
    this.scene.add(this.pool);
    this.writing = new Map();
    this.plate = new THREE.PlaneGeometry(3.5, 1.3);
    this.plates = [];
    this.stripes = paper(64, 64, (c, w) => {
      c.fillStyle = '#ffd21f';
      c.fillRect(0, 0, w, w);
      c.fillStyle = '#1a1822';
      for (const x of [-64, 0, 64]) {
        c.beginPath();
        c.moveTo(x, w); c.lineTo(x + 32, w); c.lineTo(x + 96, 0); c.lineTo(x + 64, 0);
        c.fill();
      }
    });
    this.stripes.wrapS = this.stripes.wrapT = THREE.RepeatWrapping;
    this.marks = [0, 1, 2, 3].map(() => {
      const group = new THREE.Group();
      const paintOf = opacity => new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(2, 2.2, 40).rotateX(-Math.PI / 2), paintOf(0.95));
      const fill = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40).rotateX(-Math.PI / 2), paintOf(0.45));
      const rock = new THREE.Mesh(this.skulls.geometry, crowd);
      rock.scale.setScalar(3.4);
      group.add(ring, fill, rock);
      group.visible = false;
      this.scene.add(group);
      return { group, fill, rock };
    });
    this.color = new THREE.Color();
    this.tints = FOES.map(f => new THREE.Color(f.color));
    this.point = new THREE.Vector3();
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.size = { w, h };
    // The squad's end of the street keeps about the same width on a tall screen, and the same height on a wide one.
    const half = Math.max(0.36, Math.min(0.72, 0.32 / (w / h)));
    this.camera.fov = Math.atan(half) * 360 / Math.PI;
    this.camera.updateProjectionMatrix();
  }
  reset(run) {
    this.view = 0;
    this.people = [];
    this.skullList = [];
    this.bitList = [];
    this.hideFoes = false;
    if (this.stage) {
      this.scene.remove(this.stage);
      this.stage.traverse(o => {
        if (o.userData.own) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    }
    for (const t of this.writing.values()) { t.map.dispose(); t.dispose(); }
    this.writing.clear();
    for (const p of this.plates) p.visible = false;
    const theme = this.theme = themeOf(run.number);
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.sky, 48, 104);
    this.sun.color.set(theme.light);
    this.sky.groundColor.set(theme.below);
    this.stage = new THREE.Group();
    this.scene.add(this.stage);
    this.build(run, theme);
    this.boss = makeBoss(theme.boss);
    this.boss.group.children[0].traverse(o => { if (o.geometry) o.userData.own = true; });
    this.stage.add(this.boss.group);
  }
  build(run, theme) {
    const chance = dice(run.number * 77);
    const own = (shape, material, at) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.set(...at);
      mesh.userData.own = true;
      this.stage.add(mesh);
      return mesh;
    };
    // Flagstones of uneven size.
    const stone = paper(512, 512, (c, w) => {
      c.fillStyle = theme.gap;
      c.fillRect(0, 0, w, w);
      for (let row = 0; row < 8; row++) for (let x = (row % 2) * 40 - 80; x < w;) {
        const wide = chance.between(60, 120);
        c.fillStyle = theme.floor;
        c.globalAlpha = 1;
        c.fillRect(x + 2, row * 64 + 2, wide - 4, 60);
        c.fillStyle = chance.upTo(2) ? '#fff' : '#000';
        c.globalAlpha = chance.fraction() * 0.09;
        c.fillRect(x + 2, row * 64 + 2, wide - 4, 60);
        c.globalAlpha = 0.09;
        c.fillStyle = '#fff';
        c.fillRect(x + 2, row * 64 + 2, wide - 4, 4);
        x += wide;
      }
    });
    stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
    stone.repeat.set(4, 14);
    own(new THREE.PlaneGeometry(40, 140).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: stone }), [0, 0, -50]);

    const striped = (w, h, d, at, along) => {
      const map = this.stripes.clone();
      map.repeat.set(along, 1);
      return own(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ map }), at);
    };
    for (const side of [-1, 1]) {
      const rail = striped(0.24, 0.24, 84, [side * 2.92, 0.86, MOUTH - 42], 90);
      rail.material.color.set(0xdddddd);
      put(this.stage, BOX, paint(0x565666), [side * 2.92, 0.38, MOUTH - 42], [0.2, 0.76, 84]);
      put(this.stage, ROD, paint(0x9a9aae), [side * 2.92, 0.75, MOUTH], [0.26, 1.5, 0.26]);
      put(this.stage, BALL, paint(theme.lamp, { glow: 1 }), [side * 2.92, 1.65, MOUTH], [0.24]);
      put(this.stage, BOX, paint(theme.wall), [side * 11.6, 1.7, -48], [2, 3.4, 130]);
      put(this.stage, BOX, paint(theme.wall, { flat: true }), [side * 10.5, 0.2, -48], [0.7, 0.4, 130]);
      for (let z = 4; z > -92; z -= 9) {
        put(this.stage, BOX, paint(theme.wall, { flat: true }), [side * 10.5, 1.9, z], [0.9, 3.8, 1.2]);
        put(this.stage, ROD, paint(0x3a3038), [side * 9.95, 1.9, z], [0.09, 0.9, 0.09]);
        put(this.stage, SPIKE, paint(theme.lamp, { glow: 1 }), [side * 9.95, 2.65, z], [0.26, 0.7, 0.26]);
        const at = z - chance.between(2, 6);
        if (chance.upTo(2)) {
          put(this.stage, ROD, paint(0x8a5530), [side * 9.6, 0.5, at], [0.45, 1, 0.45]);
          put(this.stage, ROD, paint(0x50505e), [side * 9.6, 0.5, at], [0.48, 0.14, 0.48]);
        } else for (let i = 0; i < 4; i++) put(this.stage, BALL, paint(0xe2d8c6), [side * (9.4 + chance.fraction() * 0.7), 0.2, at + i * 0.4], [0.24]);
      }
    }
    this.doors = run.lanes.map(lane => {
      if (!lane.door) return null;
      const group = new THREE.Group();
      group.position.set(lane.x + lane.side * 0.05, 0, MOUTH);
      this.stage.add(group);
      put(group, BOX, paint(0x646b80), [0, 1.1, 0], [4.9, 1.7, 0.3]);
      put(group, BOX, paint(0x454a5c), [0, 1.1, 0.16], [4.5, 1.3, 0.02]);
      for (const y of [0.22, 1.98]) {
        const bar = striped(4.95, 0.22, 0.36, [0, y, 0], 9);
        group.add(bar);
      }
      const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 128 });
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      const text = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.37), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }));
      text.userData.own = true;
      text.position.set(0, 1.12, 0.2);
      group.add(text);
      return { group, canvas, map, said: '', bump: 0 };
    });
  }
  write(s) {
    const text = signText(s), key = text + (s.step ? '@' : '');
    if (!this.writing.has(key)) {
      // Signs that count up would fill the memory with old numbers.
      if (this.writing.size > 90) {
        const [old, material] = this.writing.entries().next().value;
        material.map.dispose();
        material.dispose();
        this.writing.delete(old);
      }
      const map = paper(320, 120, (c, w, h) => drawText(c, w, h, text, s.step));
      this.writing.set(key, new THREE.MeshBasicMaterial({ map, transparent: true }));
    }
    return this.writing.get(key);
  }

  // ---- what happens ----
  happen(e, run) {
    if (e.type === 'dead') this.pop(e);
    else if (e.type === 'clang') this.burst(e.x, 1.1, e.z + 0.3, 2, 0xffe08a, 3);
    else if (e.type === 'sign') {
      this.burst(run.x, 0.8, 0, 14, e.good ? (e.op === 'gun' ? GREEN : GOLD) : RED, 6);
      this.flash = e.good ? 1 : 0;
      this.flashColor = e.op === 'gun' ? GREEN : GOLD;
    } else if (e.type === 'bite') this.burst(run.x, 0.6, -run.radius * 0.8, Math.min(8, e.n), 0x3f8cff, 5);
    else if (e.type === 'door') {
      this.burst(e.x, 1, MOUTH, 40, 0x8a90a8, 11, 0.4);
      this.burst(e.x, 1, MOUTH, 26, GOLD, 10, 0.25);
      this.shake = 0.5;
    } else if (e.type === 'slam') {
      this.burst(e.x, 0.3, 0, 34, 0xf3e6d0, 9, 0.28);
      this.shake = e.hit ? 0.8 : 0.4;
    } else if (e.type === 'won') {
      const { boss } = run;
      this.hideFoes = true;
      this.shake = 1;
      this.burst(boss.x, 2.5, boss.z, 90, GOLD, 14, 0.35);
      this.burst(boss.x, 2.5, boss.z, 70, this.theme.boss, 12, 0.5);
      for (let k = 0; k < Math.min(run.n, 160); k++) this.pop({ x: run.fx[k], z: run.fz[k], kind: run.kind[k] });
    }
  }
  pop({ x, z, kind }) {
    if (z < -60 || this.skullList.length >= MAX_SKULLS) return;
    const r = Math.random;
    this.skullList.push({ x, y: 0.8 * FOES[kind].size, z, vx: (r() - 0.5) * 5, vy: 3 + r() * 5, vz: -1 - r() * 4, spin: r() * 6, turn: (r() - 0.5) * 18, t: 0.75, size: FOES[kind].size, kind });
  }
  burst(x, y, z, count, color, speed, size = 0.16) {
    const r = Math.random;
    for (let i = 0; i < count && this.bitList.length < MAX_BITS; i++) {
      const a = r() * 7, v = speed * (0.3 + r() * 0.7);
      this.bitList.push({ x, y, z, vx: Math.cos(a) * v * 0.6, vy: v * (0.4 + r() * 0.6), vz: Math.sin(a) * v * 0.6, spin: r() * 6, turn: r() * 12, t: 0.5 + r() * 0.4, size: size * (0.6 + r()), color });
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
  draw(run, dt) {
    this.time += dt;
    this.drawFoes(run);
    this.drawSquad(run, dt);
    this.drawSigns(run, dt);
    this.drawBoss(run);
    this.drawShots(run, dt);
    this.drawPieces(dt);
    this.view += (run.x * 0.72 - this.view) * Math.min(1, dt * 7);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const jolt = calm.matches ? 0 : this.shake * this.shake * 0.5;
    const jump = () => (Math.random() - 0.5) * jolt;
    this.camera.position.set(this.view + jump(), 14 + jump(), 11.5);
    this.camera.lookAt(this.view + jump(), 0, -7.2);
    this.renderer.render(this.scene, this.camera);
  }
  drawFoes(run) {
    let near = 0, far = 0;
    if (!this.hideFoes) for (let k = 0; k < run.n; k++) {
      const x = run.fx[k], z = run.fz[k], kind = run.kind[k], seed = run.seed[k];
      const size = FOES[kind].size * (1.08 + seed * 0.14);
      const step = this.time * (z > MOUTH ? 13 : 9) / Math.sqrt(size) + seed * 40;
      const close = z > -38, mesh = close ? this.near : this.far, i = close ? near++ : far++;
      const yaw = (z > MOUTH ? Math.atan2(run.x - x, -z) : 0) + Math.sin(step) * 0.16;
      this.place(mesh, i, x, Math.abs(Math.sin(step)) * 0.09 * size, z, size, size, size, yaw, Math.sin(step) * 0.11);
      this.tint(mesh, i, this.tints[kind], run.hurt[k] > 0 ? 2.6 : 0.9 + seed * 0.16);
    }
    this.done(this.near, near);
    this.done(this.far, far);
  }
  drawSquad(run, dt) {
    const shown = Math.min(SHOWN, run.count), R = run.radius, { people } = this;
    while (people.length < shown) people.push({ x: run.x + (Math.random() - 0.5) * R, z: 0.6, size: 0 });
    people.length = shown;
    const grown = Math.min(1, dt * 9);
    people.forEach((p, i) => {
      const r = R * Math.sqrt((i + 0.3) / shown), a = i * 2.39996;
      const tx = run.x + Math.cos(a) * r, tz = Math.sin(a) * r * 0.8;
      const ease = Math.min(1, dt * (16 - 6 * i / SHOWN));
      const move = tx - p.x;
      p.x += move * ease;
      p.z += (tz - p.z) * ease;
      p.size += (1.12 - p.size) * grown;
      const step = this.time * 14 + i;
      this.place(this.squad, i, p.x, Math.abs(Math.sin(step)) * 0.06, p.z, p.size, p.size, p.size, Math.max(-0.4, Math.min(0.4, -move * 0.5)), Math.sin(step) * 0.05);
    });
    this.done(this.squad, run.over === 'lost' ? 0 : shown);
    this.flash = Math.max(0, (this.flash ?? 0) - dt * 2.2);
    this.pool.position.set(run.x, 0.05, 0);
    this.pool.scale.setScalar((R + 1.4) * 2.6);
    this.pool.material.color.set(this.flash > 0 ? this.flashColor : GUNS[run.gun].color).multiplyScalar(0.22 + this.flash * 0.8);
    this.pool.visible = run.over !== 'lost';
  }
  drawSigns(run, dt) {
    let n = 0;
    run.lanes.forEach((lane, which) => {
      for (const s of lane.signs) {
        if (s.taken || s.z > 7) continue;
        if (s.z < -84) break;
        const sway = lane.door > 0 ? 0 : Math.sin(this.time * 6 + s.z) * 0.02;
        this.place(this.boards, n, lane.x, 0, s.z, 1, 1, 1, 0, sway);
        this.tint(this.boards, n, this.color.set(signColor(s)));
        let plate = this.plates[n];
        if (!plate) {
          plate = this.plates[n] = new THREE.Mesh(this.plate);
          this.scene.add(plate);
        }
        plate.visible = true;
        plate.material = this.write(s);
        plate.position.set(lane.x, 0.94, s.z + 0.07);
        plate.rotation.z = sway;
        n++;
      }
      const door = this.doors[which];
      if (!door) return;
      door.group.visible = lane.door > 0;
      const said = Math.ceil(lane.door).toLocaleString();
      door.bump = Math.max(0, door.bump - dt * 8);
      if (said !== door.said) {
        door.said = said;
        door.bump = 1;
        drawText(door.canvas.getContext('2d'), 384, 128, said);
        door.map.needsUpdate = true;
      }
      door.group.position.z = MOUTH - door.bump * 0.12;
    });
    for (let i = n; i < this.plates.length; i++) this.plates[i].visible = false;
    this.done(this.boards, n);
  }
  drawBoss(run) {
    const b = run.boss, { group, body, arms, skin } = this.boss;
    group.visible = run.over !== 'won' && b.z > -98;
    group.position.set(b.x, 0, b.z);
    group.scale.setScalar(1.35);
    const step = this.time * 4.5, soon = b.marks[0];
    body.position.y = Math.abs(Math.sin(step)) * 0.12;
    body.rotation.z = Math.sin(step) * 0.05;
    arms.forEach((arm, i) => { arm.rotation.x = soon ? -2.9 : Math.sin(step + i * Math.PI) * 0.6; });
    skin.emissive.set(b.hurt > 0 ? 0x66443a : 0);
    this.marks.forEach((mark, i) => {
      const m = b.marks[i];
      mark.group.visible = !!m && !run.over;
      if (!m) return;
      const done = 1 - m.t / 1.05;
      mark.group.position.set(m.x, 0.06, 0);
      mark.fill.scale.setScalar(Math.max(0.01, done));
      // It falls in the last moment, below the camera.
      mark.rock.visible = m.t < 0.4;
      mark.rock.position.y = 1 + Math.max(0, m.t) * 22;
      mark.rock.rotation.x = m.t * 5;
    });
  }
  drawShots(run) {
    const g = GUNS[run.gun], count = Math.min(MAX_SHOTS, run.bullets.length), wide = g.wide * 0.42;
    this.color.set(g.color);
    const inner = this.white ??= new THREE.Color(0xfff6d8);
    for (let i = 0; i < count; i++) {
      const b = run.bullets[i];
      this.place(this.shots, i, b.x, 0.5, b.z, wide, wide, 1.1);
      this.tint(this.shots, i, inner);
      this.place(this.glows, i, b.x, 0.48, b.z, wide * 6, 1, 3.4);
      this.tint(this.glows, i, this.color);
    }
    this.done(this.shots, count);
    this.done(this.glows, count);
  }
  drawPieces(dt) {
    const move = list => {
      let n = 0;
      for (const p of list) {
        p.t -= dt;
        if (p.t <= 0) continue;
        p.vy -= 22 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.12) { p.y = 0.12; p.vy *= -0.45; }
        p.spin += p.turn * dt;
        list[n++] = p;
      }
      list.length = n;
    };
    move(this.skullList);
    move(this.bitList);
    this.skullList.forEach((p, i) => {
      const size = p.size * Math.min(1, p.t * 5);
      this.place(this.skulls, i, p.x, p.y, p.z, size, size, size, p.spin, p.spin);
      this.tint(this.skulls, i, this.tints[p.kind]);
    });
    this.bitList.forEach((p, i) => {
      const size = p.size * Math.min(1, p.t * 4);
      this.place(this.bits, i, p.x, p.y, p.z, size, size, size, p.spin, p.spin);
      this.tint(this.bits, i, this.color.set(p.color));
    });
    this.done(this.skulls, this.skullList.length);
    this.done(this.bits, this.bitList.length);
  }
  // Where a place in the street is on the screen, in CSS pixels.
  spot(x, y, z) {
    this.point.set(x, y, z).project(this.camera);
    return { x: (this.point.x + 1) / 2 * this.size.w, y: (1 - this.point.y) / 2 * this.size.h };
  }
}
