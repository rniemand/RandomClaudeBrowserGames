// Lamplighter: everything 3D. Reads what it is told and never changes the game.

const SPEED = 24; // squares a second that the light travels when shown
const OUTSIDE = 11; // how far beyond the wall the ray can be seen
const mix = (a, b, t) => a + (b - a) * t;

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.5, 120);
    this.scene.fog = new THREE.Fog(0, 20, 60);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x4a4468, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    // A fixed set of lamps, since adding lights later would rebuild every material.
    this.lamps = Array.from({ length: 6 }, () => new THREE.PointLight(0xffb74f, 0, 3.6, 1.3));
    this.scene.add(this.sky, this.sun, this.sun.target, ...this.lamps);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = motion.matches;
    motion.addEventListener('change', () => { this.still = motion.matches; });

    this.t = 0;
    this.night = 0; // 0 at dusk, 1 once the town is lit
    this.dark = false;
    this.town = null;
    this.front = 0; // how far along the light has got, as drawn
    this.inset = { left: 0, top: 0, right: 0, bottom: 0 };
    this.at = new THREE.Vector3();
    this.colors = [[0x7a86c9, 0x20254d], [0xffb27d, 0x8a9be0], [0x6fa277, 0x2f4d58], [0x6b6190, 0x1a1c3a]].map(pair => pair.map(c => new THREE.Color(c)));

    this.meadowPaint = new THREE.MeshLambertMaterial();
    const meadow = put(this.scene, new THREE.PlaneGeometry(160, 160), this.meadowPaint, [0, -0.2, 0], [1], [-Math.PI / 2, 0, 0]);
    meadow.castShadow = false;
    this.scene.background = new THREE.Color();

    this.softPaint = this.glowPaint(this.makeSoft(true));
    this.tailPaint = this.glowPaint(this.makeSoft(false));
    this.corePaint = new THREE.MeshBasicMaterial({ color: 0xfff6d2, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
    this.haloTexture = this.makeHalo();
    this.flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.beams = [];
    this.motes = this.makeDots(110, 0.07, 0xffe9ae);
    this.flies = this.makeDots(70, 0.13, 0xd9ff8f);
    this.flies.home = Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, r = 4 + ((i * 1.7) % 8); return [Math.cos(a) * r, 0.4 + (i % 5) * 0.25, Math.sin(a) * r]; });

    this.marker = this.makeMarker();
    this.ghosts = { mirror: buildMirror(), prism: buildPrism() };
    for (const ghost of Object.values(this.ghosts)) { ghost.visible = false; this.scene.add(ghost); }
    this.tint();
  }

  // ---------------------------------------------------------------- small parts

  glowPaint(map, color = 0xffc768, opacity = 0.75) {
    return new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  }
  paper(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
  }
  // Bright along the middle and gone at both sides. If not `even`, it also fades out towards its own +z.
  makeSoft(even) {
    const [w, h] = [64, even ? 1 : 64];
    const c = this.paper(w, h);
    const image = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const off = Math.abs((x + 0.5) / w - 0.5) * 2;
      const n = 255 * (1 - off) ** 2.4 * (even ? 1 : (1 - y / h) ** 1.4);
      image.data.set([n, n, n, 255], (y * w + x) * 4);
    }
    c.putImageData(image, 0, 0);
    return new THREE.CanvasTexture(c.canvas);
  }
  makeHalo() {
    const c = this.paper(64, 64);
    const wash = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    wash.addColorStop(0, '#fff');
    wash.addColorStop(0.25, '#888');
    wash.addColorStop(0.6, '#222');
    wash.addColorStop(1, '#000');
    c.fillStyle = wash;
    c.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c.canvas);
  }
  makeDots(n, size, color) {
    const geometry = new THREE.BufferGeometry();
    const spots = new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3);
    geometry.setAttribute('position', spots);
    const dots = new THREE.Points(geometry, new THREE.PointsMaterial({ size, color, map: this.haloTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    dots.frustumCulled = false;
    this.scene.add(dots);
    return { n, spots, dots };
  }
  makeMarker() {
    const g = new THREE.Group();
    const line = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    for (const s of [-1, 1]) {
      put(g, BOX, line, [0, 0, s * 0.45], [0.95, 0.02, 0.05]);
      put(g, BOX, line, [s * 0.45, 0, 0], [0.05, 0.02, 0.85]);
    }
    g.position.y = 0.03;
    g.visible = false;
    this.scene.add(g);
    return g;
  }
  spot(cell) {
    const { size } = this.town;
    return [(cell % size) - (size - 1) / 2, Math.floor(cell / size) - (size - 1) / 2];
  }

  // ---------------------------------------------------------------- the town

  show(town) {
    if (this.stuff) {
      this.scene.remove(this.stuff);
      this.stuff.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    }
    this.town = town;
    this.stuff = new THREE.Group();
    this.scene.add(this.stuff);
    this.pieces = new Map();
    this.lanterns = [];
    this.cats = [];
    this.houses = [];
    this.bolted = new Map();
    this.glints = [];
    this.light = null;
    this.front = 0;
    this.night = this.dark ? 1 : 0;
    const { size, ground, from } = town;
    const { upTo } = dice(town.mark);
    const half = (size - 1) / 2;

    const slabs = [], tiles = [], walls = [], curbs = [];
    ground.forEach((g, cell) => {
      const [x, z] = this.spot(cell);
      if (g === GROUND.water) { this.addWater(x, z, 1, 1, upTo); return; }
      slabs.push([[x, -0.2, z], [1, 0.36, 1], 0x4f4a6c]);
      const shade = g === GROUND.open ? [0xaaa1bb, 0xa29ab6, 0xb2a7be][upTo(3)] : g === GROUND.house ? 0x7c7596 : 0x8d84a6;
      tiles.push([[x, -0.02, z], [0.94, 0.06, 0.94], shade]);
      let thing = null;
      if (g === GROUND.house) { thing = buildHouse(upTo); this.houses.push({ cell, thing, x, z }); }
      else if (g === GROUND.lantern) { thing = buildLantern(); this.addLantern(cell, thing, x, z); }
      else if (g === GROUND.cat) { thing = buildCat(this.cats.length); this.cats.push({ cell, thing, since: 9, awake: false }); }
      else if (g !== GROUND.open) { thing = buildMirror(true); thing.rotation.y = this.lean(g); this.bolted.set(cell, thing); }
      if (thing) { thing.position.x = x; thing.position.z = z; this.stuff.add(thing); }
    });

    // The wall, with gaps for the canal and for the gate where the ray comes in.
    const wet = (x, y) => x >= 0 && y >= 0 && x < size && y < size && ground[y * size + x] === GROUND.water;
    const line = [...Array(size).keys()];
    const upright = line.every(y => line.some(x => wet(x, y))), level = line.every(x => line.some(y => wet(x, y)));
    const [fx, fz] = this.spot(from.cell);
    const gate = [fx - DX[from.dir], fz - DY[from.dir]];
    const around = [];
    for (let i = -1; i <= size; i++) { around.push([i, -1], [i, size]); if (i >= 0 && i < size) around.push([-1, i], [size, i]); }
    for (const [x, y] of around) {
      const outX = x < 0 ? -1 : x >= size ? 1 : 0, outY = y < 0 ? -1 : y >= size ? 1 : 0;
      const flows = (upright && outY && !outX && wet(x, y - outY)) || (level && outX && !outY && wet(x - outX, y));
      const [wx, wz] = [x - half, y - half];
      if (flows) { this.addWater(wx + outX * 11, wz + outY * 11, outX ? 23 : 1, outY ? 23 : 1, upTo); continue; }
      slabs.push([[wx - outX * 0.24, -0.2, wz - outY * 0.24], [outX ? 0.52 : 1, 0.38, outY ? 0.52 : 1], 0x5d5779]);
      if (wx === gate[0] && wz === gate[1]) continue;
      walls.push([[wx - outX * 0.24, 0.08, wz - outY * 0.24], [outX ? 0.26 : 1, 0.26, outY ? 0.26 : 1], 0x857a9b]);
      if ((x + y + size) % 2 === 0 || (outX && outY)) curbs.push([[wx - outX * 0.24, 0.24, wz - outY * 0.24], [0.34, 0.1, 0.34], 0x988cab]);
    }
    const side = [DY[from.dir], DX[from.dir]];
    for (const s of [-1, 1]) {
      const at = [gate[0] + DX[from.dir] * 0.24 + side[0] * s * 0.5, gate[1] + DY[from.dir] * 0.24 + side[1] * s * 0.5];
      put(this.stuff, BOX, paint(0x988cab), [at[0], 0.3, at[1]], [0.32, 0.75, 0.32]);
      put(this.stuff, HIP, paint(0x7d3b4c, { flat: true }), [at[0], 0.67, at[1]], [0.44, 0.3, 0.44]);
    }
    // A lane runs out from the gate, along the ray.
    const lane = put(this.stuff, this.flat, paint(0x9a8a86), [gate[0] - DX[from.dir] * 12, -0.19, gate[1] - DY[from.dir] * 12], [side[0] ? 0.9 : 24, 1, side[1] ? 0.9 : 24]);
    lane.castShadow = false;

    this.many(BOX, slabs);
    this.many(BOX, tiles);
    this.many(BOX, walls);
    this.many(BOX, curbs);
    this.plant(upTo, (x, z) => {
      const ray = side[0] ? Math.abs(x - gate[0]) : Math.abs(z - gate[1]);
      const water = ground.some((g, i) => { const [wx, wz] = this.spot(i); return g === GROUND.water && ((upright && Math.abs(wx - x) < 1.1) || (level && Math.abs(wz - z) < 1.1)); });
      return ray > 1.2 && !water;
    });

    // The low sun stands behind the ray, a little to one side.
    const turn = Math.atan2(-DX[from.dir], -DY[from.dir]) + 0.5;
    this.sun.position.set(Math.sin(turn) * 10, 9, Math.cos(turn) * 10);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -(size * 0.8 + 1.5);
    cam.right = cam.top = size * 0.8 + 1.5;
    cam.near = 1;
    cam.far = 32;
    cam.updateProjectionMatrix();
    this.lamps.forEach((lamp, i) => { const l = this.lanterns[i]; lamp.intensity = 0; if (l) lamp.position.set(l.x, 0.75, l.z + 0.1); });
    this.lightHouses();
    this.tint();
    this.fit();
    this.renderer.shadowMap.needsUpdate = true;
  }
  many(geometry, list, options) {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geometry, paint(0xffffff, options), list.length);
    const pose = new THREE.Object3D(), color = new THREE.Color();
    list.forEach(([at, scale, tone], i) => {
      pose.position.set(...at);
      pose.scale.set(...scale);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, color.set(tone));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.stuff.add(mesh);
  }
  addWater(x, z, w, d, upTo) {
    const water = put(this.stuff, this.flat, paint(0x3f78a8, { glow: 0.12 }), [x, -0.16, z], [w, 1, d]);
    water.castShadow = false;
    for (let i = 0; i < Math.max(w, d) * 2; i++) {
      const glint = put(this.stuff, this.flat, this.glintPaint ??= new THREE.MeshBasicMaterial({ color: 0xffd9b0, transparent: true, opacity: 0.45, depthWrite: false }),
        [x + (upTo(80) / 100 - 0.4) * w, -0.14, z + (upTo(80) / 100 - 0.4) * d], [0.2, 1, 0.025]);
      this.glints.push(glint);
    }
  }
  addLantern(cell, thing, x, z) {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloTexture, color: 0xffbf5e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
    halo.position.set(0, BEAM_Y, 0);
    halo.scale.setScalar(1.9);
    thing.add(halo);
    this.lanterns.push({ cell, thing, halo, x, z, lit: false, glow: 0 });
  }
  plant(upTo, allowed) {
    const trunks = [], cones = [], balls = [];
    const edge = this.town.size / 2 + 1.1;
    for (let i = 0; i < 190; i++) {
      const [x, z] = [(upTo(4000) / 100 - 20) * 0.85, upTo(3400) / 100 - 21];
      if ((Math.abs(x) < edge && Math.abs(z) < edge) || !allowed(x, z)) continue;
      const tall = 0.7 + upTo(60) / 100;
      const tone = [0x4d7a5e, 0x3f6a63, 0x5f8558, 0x45605f][upTo(4)];
      // Only low bushes grow in front, where a tree would hide the town.
      if (z > 0 && Math.abs(z) < edge + 1.5 && Math.abs(x) < edge) { balls.push([[x, -0.1, z], [0.22, 0.18, 0.22], tone]); continue; }
      trunks.push([[x, 0, z], [0.06, 0.4, 0.06], 0x59424f]);
      if (upTo(5) < 3) cones.push([[x, tall * 0.55 + 0.1, z], [0.36 * tall, tall, 0.36 * tall], tone]);
      else balls.push([[x, tall * 0.5 + 0.05, z], [0.38 * tall, 0.42 * tall, 0.38 * tall], tone]);
    }
    this.many(ROD, trunks);
    this.many(SPIKE, cones, { flat: true });
    this.many(BALL, balls);
  }
  lean(mark) { return mark === '/' ? Math.PI / 4 : -Math.PI / 4; }
  lightHouses() {
    for (const h of this.houses) h.thing.userData.light(this.dark || this.lanterns.some(l => l.lit && Math.hypot(l.x - h.x, l.z - h.z) < 2.1));
  }

  // ---------------------------------------------------------------- pieces and light

  get settled() { return !!this.light && this.front >= this.reach; }
  // `light` comes from shine(). The part of it that has not changed stays, and the rest sets off again from there.
  update(pieces, light, dark) {
    for (const [cell, piece] of this.pieces) if (kindOf(pieces[cell] ?? '') !== piece.kind || !(cell in pieces)) { this.stuff.remove(piece.thing); this.pieces.delete(cell); }
    for (const [key, mark] of Object.entries(pieces)) {
      const cell = Number(key);
      const kind = kindOf(mark);
      let piece = this.pieces.get(cell);
      if (!piece) {
        const thing = kind === 'prism' ? buildPrism() : buildMirror();
        const [x, z] = this.spot(cell);
        thing.position.set(x, 0, z);
        if (kind === 'mirror') thing.rotation.y = this.lean(mark);
        this.stuff.add(thing);
        piece = { kind, thing, drop: this.light && !this.still ? 1 : 0 };
        this.pieces.set(cell, piece);
      }
      piece.turn = kind === 'mirror' ? this.lean(mark) : 0;
      if (this.still) piece.thing.rotation.y = piece.turn;
    }
    const old = this.light;
    this.light = light;
    this.reach = Math.max(...light.runs.map(r => r.at + r.long)) + 1;
    if (!old) this.front = 0;
    else this.front = Math.min(this.front, this.same(old.runs, light.runs));
    this.dark = dark;
    if (this.still) this.front = this.reach;
    this.drawRuns();
    this.renderer.shadowMap.needsUpdate = true;
  }
  // How far along two sets of runs are alike.
  same(a, b) {
    const name = r => `${r.cell} ${r.dir} ${r.at}`;
    const theirs = new Map(b.map(r => [name(r), r]));
    let far = Infinity;
    for (const r of a) {
      const twin = theirs.get(name(r));
      theirs.delete(name(r));
      if (!twin) far = Math.min(far, r.at);
      else if (twin.long !== r.long || twin.end !== r.end) far = Math.min(far, r.at + Math.min(r.long, twin.long));
    }
    for (const r of theirs.values()) far = Math.min(far, r.at);
    return far;
  }
  drawRuns() {
    for (const beam of this.beams) this.scene.remove(beam.g);
    this.beams = this.light.runs.map(run => {
      const g = new THREE.Group();
      const first = run.cell < 0;
      const [x, z] = first ? this.spot(this.town.from.cell).map((n, i) => n - [DX, DY][i][run.dir]) : this.spot(run.cell);
      g.position.set(x, BEAM_Y, z);
      g.rotation.y = Math.atan2(DX[run.dir], DY[run.dir]); // its own +z now points along the light
      const soft = put(g, this.flat, this.softPaint);
      const core = put(g, BOX, this.corePaint);
      const long = run.long + (run.end === 'house' || run.end === 'wall' ? 0.56 : 0);
      let tail = null;
      if (run.end === 'wall') tail = put(g, this.flat, this.tailPaint, [0, 0, long + 1.25], [0.6, 1, 2.5]);
      if (first) put(g, this.flat, this.tailPaint, [0, 0, -OUTSIDE / 2], [0.8, 1, OUTSIDE], [0, Math.PI, 0]);
      this.scene.add(g);
      return { g, run, long, soft, core, tail };
    });
    this.stretch();
  }
  // Shows the light as having got everywhere already.
  arrive() {
    this.front = this.reach;
    this.stretch();
  }
  stretch() {
    for (const { g, run, long, soft, core, tail } of this.beams) {
      const shown = Math.min(long, this.front - run.at);
      g.visible = shown > 0 || run.cell < 0;
      const n = Math.max(0.001, shown);
      soft.scale.set(0.62, 1, n);
      core.scale.set(0.05, 0.05, n);
      soft.position.z = core.position.z = n / 2;
      if (tail) tail.visible = shown >= long;
    }
  }

  // ---------------------------------------------------------------- the player's hand

  mark(cell) {
    this.marker.visible = cell >= 0;
    if (cell >= 0) { const [x, z] = this.spot(cell); this.marker.position.set(x, 0.03, z); }
  }
  // Shows a piece being carried, at a point on the screen. Null puts it away. `from` is the square it left.
  carry(what, clientX, clientY, from = -1) {
    for (const [kind, ghost] of Object.entries(this.ghosts)) ghost.visible = !!what && kindOf(what) === kind;
    for (const [cell, piece] of this.pieces ?? []) piece.thing.visible = !what || cell !== from;
    if (!what) return;
    const at = this.ground(clientX, clientY);
    const ghost = this.ghosts[kindOf(what)];
    if (at) ghost.position.set(at.x, 0.25, at.z);
    ghost.rotation.y = what === '^' ? 0 : this.lean(what);
  }
  // Where a point on the screen meets the town, at about the height of a piece's foot.
  ground(clientX, clientY) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.at.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2, 0.5).unproject(this.camera);
    const ray = this.at.sub(this.camera.position);
    if (ray.y >= 0) return null;
    const t = (0.18 - this.camera.position.y) / ray.y;
    return { x: this.camera.position.x + ray.x * t, z: this.camera.position.z + ray.z * t };
  }
  cellAt(clientX, clientY) {
    const at = this.town && this.ground(clientX, clientY);
    if (!at) return -1;
    const { size } = this.town;
    const [x, y] = [Math.round(at.x + (size - 1) / 2), Math.round(at.z + (size - 1) / 2)];
    return x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x;
  }

  // ---------------------------------------------------------------- view

  resize() {
    const box = this.renderer.domElement.parentElement;
    this.w = Math.max(1, box.clientWidth);
    this.h = Math.max(1, box.clientHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(this.w, this.h, false);
    this.fit();
  }
  // Brings the camera as close as it can with the whole town inside the free part of the view.
  fit() {
    if (!this.town || !this.w) return;
    const { camera, w, h, inset } = this;
    const [freeW, freeH] = [Math.max(80, w - inset.left - inset.right), Math.max(80, h - inset.top - inset.bottom)];
    const lift = freeW > freeH ? 1.06 : 1.14;
    camera.aspect = w / h;
    camera.clearViewOffset();
    const e = this.town.size / 2 + 0.45;
    const box = away => {
      camera.position.set(0, Math.sin(lift) * away, Math.cos(lift) * away);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const xs = [], ys = [];
      for (const x of [-e, e]) for (const z of [-e, e]) for (const y of [0, 0.7]) { this.at.set(x, y, z).project(camera); xs.push((this.at.x * w) / 2); ys.push((-this.at.y * h) / 2); }
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    };
    let near = e * 2, far = 90;
    for (let i = 0; i < 24; i++) {
      const middle = (near + far) / 2;
      const [l, r, t, b] = box(middle);
      if (r - l > freeW || b - t > freeH) near = middle; else far = middle;
    }
    const [, , t, b] = box(far);
    this.away = far;
    camera.setViewOffset(w, h, (inset.right - inset.left) / 2, (t + b) / 2 - (inset.top - inset.bottom) / 2, w, h);
    camera.updateMatrixWorld();
    this.scene.fog.near = far + 5;
    this.scene.fog.far = far + 34;
  }
  tint() {
    const n = this.night;
    const [sky, sun, grass, far] = this.colors.map(([a, b]) => new THREE.Color().lerpColors(a, b, n));
    this.sky.color.copy(sky);
    this.sky.intensity = mix(2.1, 2.3, n);
    this.sun.color.copy(sun);
    this.sun.intensity = mix(2.3, 0.55, n);
    this.meadowPaint.color.copy(grass);
    this.scene.background.copy(far);
    this.scene.fog.color.copy(far);
  }

  // Returns what the light has just reached: lanterns and cats.
  draw(dt) {
    this.t += dt;
    const { t } = this;
    const news = [];
    if (this.light) {
      if (this.front < this.reach) {
        this.front += dt * SPEED;
        this.front = Math.min(this.front, this.reach);
        this.stretch();
      }
      let changed = false;
      this.lanterns.forEach((l, i) => {
        const lit = (this.light.lit.get(l.cell) ?? Infinity) <= this.front;
        if (lit !== l.lit) { l.lit = lit; changed = true; if (lit) news.push({ type: 'lit', cell: l.cell }); }
        l.glow = this.still ? +lit : mix(l.glow, +lit, Math.min(1, dt * (lit ? 9 : 5)));
        const flicker = this.still ? 1 : 1 + Math.sin(t * 7 + i * 2) * 0.03 + Math.sin(t * 17 + i) * 0.02;
        l.thing.userData.glow(l.glow);
        l.halo.material.opacity = l.glow * 0.6 * flicker;
        if (this.lamps[i]) this.lamps[i].intensity = l.glow * flicker * mix(2.6, 4.2, this.night);
      });
      if (changed) this.lightHouses();
      for (const c of this.cats) {
        const awake = (this.light.woken.get(c.cell) ?? Infinity) <= this.front;
        if (awake !== c.awake) { c.awake = awake; c.since = 0; c.thing.userData.wake(awake); if (awake) news.push({ type: 'woke', cell: c.cell }); }
        c.since += dt;
        if (!this.still) c.thing.userData.move(t, c.since);
      }
      const met = cell => (this.light.met.get(cell) ?? Infinity) <= this.front;
      for (const [cell, thing] of this.bolted) thing.userData.glow(met(cell));
      for (const [cell, p] of this.pieces) {
        p.thing.userData.glow(met(cell));
        if (p.drop > 0) { p.drop = Math.max(0, p.drop - dt / 0.16); p.thing.position.y = p.drop ** 2 * 0.5; if (!p.drop) this.renderer.shadowMap.needsUpdate = true; }
        const off = p.turn - p.thing.rotation.y;
        if (Math.abs(off) > 0.001) { p.thing.rotation.y += off * Math.min(1, dt * 18); this.renderer.shadowMap.needsUpdate = true; }
      }
      this.drift(t);
    }
    // Night falls only after the light has arrived.
    const target = this.dark && this.front >= (this.reach ?? 0) ? 1 : 0;
    if (this.night !== target) {
      this.night = this.still ? target : target > this.night ? Math.min(1, this.night + dt / 1.8) : Math.max(0, this.night - dt / 0.6);
      this.tint();
    }
    if (!this.still) this.glints.forEach((g, i) => { g.scale.x = 0.05 + Math.max(0, Math.sin(t * 1.1 + i * 1.9)) * 0.24; });
    this.marker.scale.setScalar(this.still ? 1 : 1 + Math.sin(t * 5) * 0.02);
    this.renderer.render(this.scene, this.camera);
    return news;
  }
  drift(t) {
    const { motes, flies } = this;
    const total = this.beams.reduce((sum, b) => sum + b.long, 0);
    for (let i = 0; i < motes.n; i++) {
      // Each mote keeps to one place in the light and wanders about it.
      let along = ((i * 0.618034 + t * 0.004 * (1 + (i % 3))) % 1) * total;
      const beam = this.beams.find(b => (along < b.long ? true : ((along -= b.long), false)));
      if (!beam || beam.run.at + along > this.front) { motes.spots.setXYZ(i, 0, -99, 0); continue; }
      const off = Math.sin(t * 0.5 + i * 1.7) * 0.2;
      const d = beam.run.dir;
      motes.spots.setXYZ(i, beam.g.position.x + DX[d] * along + DY[d] * off, BEAM_Y + Math.sin(t * 0.7 + i * 2.3) * 0.14, beam.g.position.z + DY[d] * along + DX[d] * off);
    }
    motes.spots.needsUpdate = true;
    flies.dots.visible = this.night > 0;
    flies.dots.material.opacity = this.night * 0.9;
    if (this.night > 0) {
      flies.home.forEach(([x, y, z], i) => flies.spots.setXYZ(i, x + Math.sin(t * 0.4 + i) * 0.6, y + Math.sin(t * 0.9 + i * 2) * 0.25, z + Math.cos(t * 0.3 + i * 1.3) * 0.6));
      flies.spots.needsUpdate = true;
    }
  }
}
