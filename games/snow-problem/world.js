// Draws a Sim, from the eyes of the player or from behind. It never changes the Sim.

const CHUNKS = 420;
const FLAKES = 500;

// What is around the jobs of each place. `floor` is what the snow lies on, `near` how many metres one picture of it covers.
// `around` are buildings set down by themselves: [what, room it needs, gap to the snow, how many at most]. They look at the job.
// `homes` are set by hand, for a job of the place: [what, x, z, turn, options].
const SCENES = {
  path: { floor: concrete, near: 2.4, trees: 60, around: [['house', 6.5, 5, 7]], homes: [
    [['house', 1.6, -10.3, 0, { door: -1.6 }]], [['house', 3.2, -11.9, 0, { door: -1.6 }]], [['house', 1.6, -11.4, 0, { door: -1.6 }]],
  ] },
  drive: { floor: concrete, near: 5, trees: 60, around: [['house', 7.5, 5, 7]], homes: [
    [['house', -2.3, -10.5, 0, { garage: 3.4 }]], [['house', -3.1, -11.2, 0, { garage: 5 }]], [['house', -3.4, -12.5, 0, { garage: 5.6 }]],
  ] },
  walk: { floor: concrete, near: 2.5, trees: 90, around: [['house', 6.6, 2.5, 12]], homes: [
    [-10, 0, 10].map(z => ['house', -11.9, z - 1.6, Math.PI / 2, { door: -1.6 }]),
  ] },
  close: { floor: asphalt, near: 4, trees: 110, around: [['house', 7.2, 4, 16]] },
  school: { floor: asphalt, near: 5, trees: 110, around: [['school', 24, 3, 1], ['house', 7, 8, 12]] },
  main: { floor: asphalt, near: 5, trees: 50, around: [['shop', 5.9, 0.6, 46], ['block', 12, 14, 22]] },
  mall: { floor: asphalt, near: 7, trees: 130, around: [['store', 31, 2, 1], ['block', 11, 26, 9], ['house', 8, 12, 10]] },
  highway: { floor: asphalt, near: 8, trees: 420, around: [['house', 8, 32, 14], ['block', 12, 60, 5]] },
  airport: { floor: concrete, near: 12, trees: 260, around: [['terminal', 62, 6, 1], ['hangar', 20, 14, 5], ['block', 12, 120, 8]] },
  north: { floor: asphalt, near: 12, trees: 420, around: [['lodge', 10, 12, 26]] },
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 20, 400);
    this.camera = new THREE.PerspectiveCamera(66, 1, 0.1, 2600);
    this.camera.rotation.order = 'YXZ';
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0008;
    // Takes some of the blue out of the shade.
    this.scene.add(this.sun, this.sun.target, this.soft = new THREE.AmbientLight(0xfff1e2, 0.8));
    this.time = 0;
    this.sharp = Math.min(devicePixelRatio, 2);
    this.slow = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.behind = false;
    this.out = 0; // From 0, in the seat, to 1, behind it.
    this.skies = new Map();
    this.o = new THREE.Object3D();
    this.v = new THREE.Vector3();
    this.place = new THREE.Group(); // Everything of this job.
    this.scene.add(this.place);
    this.chunks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), drift(), CHUNKS);
    this.chunks.frustumCulled = false;
    this.chunks.castShadow = true;
    this.chunk = Array.from({ length: CHUNKS }, () => ({ t: 1, wait: 0 }));
    this.nextChunk = 0;
    this.scene.add(this.chunks);
    this.bits = new THREE.InstancedMesh(BOX, standard({ roughness: 0.5 }), 160);
    this.bits.frustumCulled = false;
    this.bit = Array.from({ length: 160 }, () => ({ life: 0 }));
    this.nextBit = 0;
    for (let i = 0; i < 160; i++) this.bits.setColorAt(i, new THREE.Color(0xffffff));
    this.scene.add(this.bits);
    const spots = new Float32Array(FLAKES * 3);
    for (let i = 0; i < spots.length; i++) spots[i] = Math.random();
    this.flakeAt = spots.slice();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    this.flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false, map: canvasTexture(32, 32, c => {
      const r = c.createRadialGradient(16, 16, 2, 16, 16, 16);
      r.addColorStop(0, '#fff');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = r;
      c.fillRect(0, 0, 32, 32);
    }) }));
    this.flakes.frustumCulled = false;
    this.scene.add(this.flakes);
    this.gold = flakeModel();
    this.scene.add(this.gold);
    const shine = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.beam = put(this.scene, new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), shine(0xffd25e, 0.22));
    this.arrow = put(this.scene, SPIKE, lamp(0xffb020, 0.8), [0, 0, 0], [1], [Math.PI, 0, 0]);
    this.aim = put(this.scene, new THREE.RingGeometry(0.72, 1, 32).rotateX(-Math.PI / 2), shine(0x38d16a, 0.85));
    this.aim.material.depthTest = false;
    this.ready = false;
  }

  // ---- one job ----
  reset(sim) {
    this.clear();
    const { ground } = sim;
    if (!ground) return;
    const { job } = ground, { p, k, place } = job, mood = MOODS[place.id], scene = SCENES[place.id], tool = MACHINES[p];
    this.job = job;
    this.tool = tool;
    this.p = p;
    if (!this.skies.has(place.id)) this.skies.set(place.id, skyPicture(mood));
    this.scene.background = this.scene.environment = this.skies.get(place.id);
    this.scene.environmentIntensity = mood.shade * 0.72;
    this.soft.intensity = mood.night ? 0.5 : 0.8;
    this.scene.fog.color.setRGB(...mood.haze.map(v => v / 255), THREE.SRGBColorSpace);
    this.scene.fog.near = mood.far * 0.08;
    this.scene.fog.far = mood.far * 1.6;
    this.sun.color.set(mood.light);
    this.sun.intensity = mood.bright;
    this.half = 11 + tool.ahead * 6;
    Object.assign(this.sun.shadow.camera, { left: -this.half, right: this.half, top: this.half, bottom: -this.half, near: 1, far: this.half * 8 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.02 + this.half * 0.0012;
    this.toSun = new THREE.Vector3(...mood.sun).normalize().multiplyScalar(this.half * 4);

    this.lay(ground, scene);
    this.scenery(ground, scene, mood);
    // The machine, and who drives it.
    this.model = toolModel(p);
    this.place.add(this.model.group);
    this.friends = [];
    this.pull = this.roll = 0;
    this.room = 1;
    this.town = null;
    this.goal = null;
    this.look = 0;
    this.behindYaw = sim.me.yaw;
    for (const c of this.chunk) c.t = 1;
    for (const b of this.bit) b.life = 0;
    this.flakes.visible = !!mood.flakes;
    this.flakes.material.size = 0.035 + tool.ahead * 0.014;
    this.ready = true;
  }
  clear() {
    this.ready = false;
    // Only what was made for this job. Models share their materials and some shapes.
    for (const thing of this.own ?? []) thing.dispose();
    this.own = [];
    this.place.clear();
  }
  // The floor and the snow on it.
  lay(ground, scene) {
    const { nx, nz, cell, x0, z0, kind, job } = ground, { depth } = job.place, wide = nx * cell, long = nz * cell, mx = x0 + wide / 2, mz = z0 + long / 2, { own, place } = this;
    const floorPaint = grounded(scene.floor, wide, long, scene.near), floor = new THREE.Mesh(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), floorPaint);
    floor.position.set(mx, 0, mz);
    floor.receiveShadow = true;
    place.add(floor);
    own.push(floorPaint, floorPaint.map, floorPaint.bumpMap, floor.geometry);
    const marks = group();
    for (const [x, z, w, d, color, turn = 0] of job.marks ?? []) {
      const m = put(marks, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.paint(color), [x, 0.008 + cell * 0.01, z], [1], [0, turn, 0]);
      m.castShadow = false;
    }
    if (marks.children.length) {
      place.add(bake(marks));
      own.push(...marks.children.map(m => m.geometry));
    }

    // How high snow lies where nobody clears it.
    this.top = depth * 3.5 + 0.35;
    this.base = new Float32Array(nx * nz);
    this.shown = new Float32Array(nx * nz);
    for (let i = 0; i < kind.length; i++) {
      const a = i % nx, b = Math.floor(i / nx), rim = Math.min(a, b, nx - 1 - a, nz - 1 - b);
      this.base[i] = kind[i] === SNOWBANK ? depth * (1 + (BROAD[(b * 3 % GRAIN) * GRAIN + a * 3 % GRAIN] - 0.35) * 0.55 * Math.min(1, rim / 4)) : 0;
      this.shown[i] = this.height(ground, i);
    }
    this.picture = new Uint8Array(nx * nz * 4);
    this.heights = new THREE.DataTexture(this.picture, nx, nz);
    this.heights.minFilter = this.heights.magFilter = THREE.LinearFilter;
    this.fill(ground, 1);
    const scale = 1.6 * Math.max(1, Math.sqrt(cell / 0.1)), paint = snowPaint(wide, long, this.heights, { top: this.top, cell, scale });
    // The corners of the mesh are the middles of the squares. Its picture coordinates run the way the squares do.
    const g = new THREE.PlaneGeometry(wide - cell, long - cell, nx - 1, nz - 1).rotateX(-Math.PI / 2), { uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % nx + 0.5) / nx, (Math.floor(i / nx) + 0.5) / nz);
    const snow = this.snow = new THREE.Mesh(g, paint);
    snow.position.set(mx, 0, mz);
    snow.receiveShadow = true;
    snow.frustumCulled = false;
    place.add(snow);
    own.push(this.heights, paint, paint.map, paint.bumpMap, g);
    // And all round it, as far as one can see.
    const far = 1500 + Math.max(wide, long), rim = cell * 0.5;
    for (const [x, z, w, d] of [[mx, z0 + rim - far / 2, far * 2 + wide, far], [mx, z0 + long - rim + far / 2, far * 2 + wide, far], [x0 + rim - far / 2, mz, far, long - cell], [x0 + wide - rim + far / 2, mz, far, long - cell]]) {
      const m = snowPaint(w, d, null, { scale }), flat = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
      flat.position.set(x, depth, z);
      flat.receiveShadow = true;
      place.add(flat);
      own.push(m, m.map, m.bumpMap, flat.geometry);
    }
  }
  paint(color) {
    return material(`mark${color}`, () => standard({ color, map: paintMap(), roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  height(ground, i) { return ground.kind[i] === CLEAR ? ground.snow[i] * ground.job.place.depth : this.base[i] + ground.bank[i]; }
  // Snow goes at once and comes softly.
  fill(ground, k) {
    const { picture, shown, base, top } = this, { kind, snow, ice, bank } = ground, { depth } = ground.job.place, nx = ground.nx, last = kind.length - nx;
    for (let i = 0; i < kind.length; i++) {
      const x = i % nx, want = kind[i] === CLEAR ? snow[i] * depth : i < nx || i >= last || !x || x === nx - 1 ? depth : base[i] + bank[i], now = shown[i];
      shown[i] = want < now ? want : now + (want - now) * k;
      picture[i * 4] = Math.min(255, shown[i] / top * 255 + 0.5);
      picture[i * 4 + 1] = ice[i] * 255;
      picture[i * 4 + 2] = kind[i] ? 255 : 0;
      picture[i * 4 + 3] = 255;
    }
    this.heights.needsUpdate = true;
  }
  scenery(ground, scene, mood) {
    const { job, things, cell } = ground, { p, k } = job, { fraction } = dice(hash(`around ${job.n}`)), { place, own } = this, gap = (x, z) => Math.min(...job.area.map(s => off(s, x, z)));
    const still = group();
    for (const [i, t] of things.entries()) {
      const m = thingModel(t.what, i + job.n, t.what === 'lamp' ? [1, 1, 1, 1, 1.3, 1.4, 2, 2.4, 3.5, 4][p] : 1);
      m.position.set(t.x, 0, t.z);
      m.rotation.y = t.turn;
      still.add(m);
    }
    this.walls = [];
    const taken = [], set = (what, x, z, turn, n, options, r) => {
      const b = buildingModel(what, n, options);
      b.position.set(x, 0, z);
      b.rotation.y = turn;
      this.walls.push(new THREE.Box3().setFromObject(b).expandByScalar(0.5));
      still.add(b);
      taken.push([x, z, r]);
    };
    for (const [i, [what, x, z, turn, options]] of (scene.homes?.[k] ?? []).entries()) set(what, x, z, turn, job.n + i, options, 7.5);
    const reach = job.area.map(reachOf), x1 = Math.min(...reach.map(r => r[0])), x2 = Math.max(...reach.map(r => r[1])), z1 = Math.min(...reach.map(r => r[2])), z2 = Math.max(...reach.map(r => r[3]));
    for (const [what, r, room, most] of scene.around) {
      const wide = r + room, span = what === 'block' ? 40 : r * 0.5;
      // The one school or store stands where one sees it when the job starts.
      const alone = most === 1;
      for (let tries = 0, n = 0; n < most && tries < 1600; tries++) {
        const x = alone ? (x1 + x2) / 2 + (fraction() - 0.5) * tries * 0.1 : x1 - wide - span + fraction() * (x2 - x1 + (wide + span) * 2), z = alone ? z1 - wide + 2 - fraction() * span : z1 - wide - span + fraction() * (z2 - z1 + (wide + span) * 2), d = gap(x, z);
        // A long building needs room only behind its front.
        const need = alone ? { school: 11, store: 15, terminal: 20 }[what] + room : wide - r * 0.3;
        if (d < need || d > need + span + (alone ? 60 : 0) || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r)) continue;
        const e = 0.5, dx = gap(x + e, z) - gap(x - e, z), dz = gap(x, z + e) - gap(x, z - e);
        set(what, x, z, alone ? 0 : Math.atan2(-dx, -dz), n + job.n, undefined, r);
        n++;
      }
    }
    if (job.place.id === 'highway') {
      const names = [[['MAPLE HILL', '4 km'], ['NORTH POLE', '5 312 km']], [['REST STOP', 'COCOA'], ['AIRPORT', '12 km']], [['TOLL', '25 ¢'], ['SNOW', 'PROBLEM']]][k];
      const spots = k === 0 ? [[13, 120, 20], [-13, -60, 20]] : k === 1 ? [[-31, 130, 24], [1.5, -40, 21]] : [[13, 150, 20], [-13, -130, 20]];
      for (const [x, z, w] of spots) { const g = gantryModel(w, names); g.position.set(x, 0, z); still.add(g); }
    }
    bake(still);
    for (const m of still.children) { m.frustumCulled = false; own.push(m.geometry); }
    place.add(still);

    // Pines, many of one.
    const pine = group(), spread = 30 + Math.min(260, Math.max(x2 - x1, z2 - z1) * 0.7), trees = [];
    pineShape(pine, 1);
    bake(pine);
    for (let tries = 0; trees.length < scene.trees && tries < 6000; tries++) {
      const x = x1 - spread + fraction() * (x2 - x1 + spread * 2), z = z1 - spread + fraction() * (z2 - z1 + spread * 2), tall = 4 + fraction() * 6 + p * 0.4, d = gap(x, z);
      if (d < tall * 0.3 + cell * 3 + 1.5 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + tall * 0.25)) continue;
      trees.push([x, z, tall, fraction() * 6]);
    }
    for (const part of pine.children) {
      const many = new THREE.InstancedMesh(part.geometry, part.material, trees.length);
      trees.forEach(([x, z, tall, turn], i) => {
        pose(this.o, [x, 0, z], [tall], [0, turn, 0]).updateMatrix();
        many.setMatrixAt(i, this.o.matrix);
      });
      many.castShadow = many.receiveShadow = true;
      many.frustumCulled = false;
      place.add(many);
      own.push(many, part.geometry);
    }
    // Hills in the haze.
    const hill = standard({ color: mood.night ? 0x8fa6c8 : 0xe3e9f1, roughness: 1 });
    own.push(hill);
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2, far = Math.max(x2 - x1, z2 - z1) * 0.6 + 260 + mood.far * 0.45;
      const m = put(place, BALL, hill, [Math.cos(a) * far, -6, Math.sin(a) * far], [far * 0.42, 22 + i * 7 % 5 * 13 + far * 0.03, far * 0.2], [0, Math.PI / 2 - a, 0]);
      m.castShadow = m.receiveShadow = false;
    }
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    // Upright screens see less to the sides, so they get a wider view.
    this.camera.fov = Math.max(62, Math.min(84, 2 * Math.atan(Math.tan(0.56) / (w / h)) * 180 / Math.PI));
    this.camera.updateProjectionMatrix();
  }

  // ---- effects ----
  // `n` lumps of snow fly from one place to another.
  toss(from, to, n, size, wide, high, time = 0.7) {
    for (let i = 0; i < n; i++) {
      const c = this.chunk[this.nextChunk], s = Math.random() - 0.5;
      Object.assign(c, { t: 0, wait: Math.random() * 0.16, time: time * (0.8 + Math.random() * 0.4), from: [from[0] + s * wide[0], from[1] + Math.random() * size * 3, from[2] + s * wide[1]], to: [to[0] + s * wide[0] * 0.6 + (Math.random() - 0.5) * size * 9, to[1], to[2] + s * wide[1] * 0.6 + (Math.random() - 0.5) * size * 9], high: high * (0.7 + Math.random() * 0.6), size: size * (0.35 + Math.random()), turn: Math.random() * 6 });
      this.nextChunk = (this.nextChunk + 1) % CHUNKS;
    }
  }
  burst(x, y, z, n, colors, size) {
    for (let i = 0; i < n; i++) {
      const b = this.bit[this.nextBit], a = Math.random() * 6.28, s = Math.random() * size * 45;
      Object.assign(b, { life: 1.1 + Math.random() * 0.7, x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: size * (40 + Math.random() * 50), size: size * (0.6 + Math.random() * 0.8) });
      this.bits.setColorAt(this.nextBit, new THREE.Color(colors[i % colors.length]));
      this.nextBit = (this.nextBit + 1) % this.bit.length;
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  happen(e, sim) {
    if (!this.ready) return;
    const { me } = sim, { tool, model } = this, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), bx = me.x + fx * tool.ahead, bz = me.z + fz * tool.ahead, size = 0.05 + tool.w * 0.025, party = [0xd9372c, 0xe7b73d, 0x46b36a, 0x4a8fd6, 0xffffff];
    if (e.type === 'throw') this.toss([bx, model.high * 0.6, bz], [e.x, this.top * 0.3, e.z], Math.round(40 + 130 * e.share), size * 1.6, [-fz * tool.w * 0.85, fx * tool.w * 0.85], 0.7 + tool.range * 0.22, 0.55 + this.p * 0.06);
    if (e.type === 'toss') {
      const f = sim.friends[e.k];
      this.toss([f.x, model.high * 0.4, f.z], [e.x, this.top * 0.25, e.z], 16, size * 1.1, [0.2, 0.2], 0.6 + tool.range * 0.14, 0.6 + this.p * 0.05);
    }
    if (e.type === 'scrape' && Math.random() < 0.55) {
      const s = Math.random() < 0.5 ? -1 : 1, w = sim.width / 2 * s;
      this.toss([bx - fz * w, model.high * 0.2, bz + fx * w], [bx - fz * w * 1.25 + fx * tool.ahead * 0.5, 0.02, bz + fx * w * 1.25 + fz * tool.ahead * 0.5], 2, size * 0.7, [0.05, 0.05], model.high * 0.4, 0.35);
    }
    if (e.type === 'chop' && Math.random() < 0.4) this.burst(bx, 0.1, bz, 3, [0xbfe3f5, 0xffffff], size * 0.7);
    if (e.type === 'gold') this.burst(e.x, tool.ahead * 0.6, e.z, 40, [0xffc640, 0xffe9a8], size);
    if (e.type === 'find' || e.type === 'done' || e.type === 'cocoa') this.burst(bx, tool.ahead * 0.7, bz, e.type === 'done' ? 90 : 50, party, size * 1.1);
    if (e.type === 'town') {
      const g = toolModel(5, COATS[2]).group, across = this.job.p === 1;
      this.town = { g, t: 0, across, x: across ? e.x : 0, z: across ? e.z + 4.4 : e.z };
      this.place.add(g);
    }
    if (e.type === 'buy') for (const f of this.friends) this.place.remove(f.group);
    if (e.type === 'buy') this.friends = [];
  }
  // How far to turn to see something, or 0 if it is in view already.
  turnTo(x, z, sim) {
    const { me } = sim, d = Math.atan2(me.x - x, me.z - z) - me.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)), half = Math.atan(Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect);
    return Math.abs(turn) < half * 0.9 ? 0 : turn;
  }
  // The closest bit of snow, once there is little of it.
  leftover(sim) {
    const { ground, me } = sim;
    if (sim.progress < 0.72) return null;
    let best = Infinity, at = null;
    for (let i = 0; i < ground.snow.length; i++) {
      if (ground.snow[i] + ground.ice[i] < 0.15) continue;
      const x = ground.x(i), z = ground.z(i), d = (x - me.x) ** 2 + (z - me.z) ** 2;
      if (d < best) { best = d; at = { x, z }; }
    }
    return at;
  }

  // ---- every frame ----
  draw(sim, dt) {
    this.time += dt;
    if (!this.ready || !sim.ground) return;
    const { ground, me } = sim, { time, tool, model, p } = this, { ahead } = tool;
    this.fill(ground, Math.min(1, dt * 3.2));
    // The machine.
    // The rules let the blade reach into a car, so that no corner is out of reach. Here it stays in front of it.
    let deep = 0;
    for (let k = 1; k <= 8 && !deep; k++) {
      const i = ground.at(me.x - Math.sin(me.yaw) * ahead * k / 8, me.z - Math.cos(me.yaw) * ahead * k / 8);
      if (i >= 0 && ground.kind[i] === BLOCKED) deep = ahead * (1.15 - k / 8);
    }
    this.pull += (deep - this.pull) * Math.min(1, dt * 9);
    const mx = me.x + Math.sin(me.yaw) * this.pull, mz = me.z + Math.cos(me.yaw) * this.pull;
    model.group.position.set(mx, 0, mz);
    model.group.rotation.y = me.yaw;
    this.roll += me.go * dt;
    const share = sim.load / sim.cap, turning = model.spin.length ? time * (Math.abs(me.go) > 0.1 ? 9 : 2) : 0;
    for (const w of model.wheels) w.rotation.x = -this.roll / w.r;
    for (const s of model.spin) s.rotation.x = -turning;
    model.blade.scale.x = sim.width / tool.w;
    const full = Math.max(0.0001, share);
    model.heap.visible = share > 0.01;
    model.heap.scale.set(tool.w * 0.97 * full ** 0.2, model.high * 0.92 * full ** 0.55, Math.max(0.3, model.high * 1.25) * full ** 0.5);
    model.blade.position.y = this.calm ? 0 : Math.sin(this.roll * 9 / ahead) * 0.006 * ahead * Math.min(1, Math.abs(me.go));
    if (model.beacon) model.beacon.scale.setScalar(0.7 + 0.5 * Math.max(0, Math.sin(time * 7)));
    this.walk(model.kid, p < 3 ? this.roll : 0);

    this.eye(sim, dt);
    const inside = this.out < 0.25;
    model.hide.visible = !inside;
    if (model.kid) model.kid.body.visible = !inside, model.kid.legs.forEach(l => { l.visible = !inside; });
    this.drawFriends(sim, dt);
    this.drawTown(dt);

    // The sun goes along, in steps, so that shadows do not shimmer.
    const step = this.half / 12, cx = Math.round((me.x - Math.sin(me.yaw) * this.half * 0.55) / step) * step, cz = Math.round((me.z - Math.cos(me.yaw) * this.half * 0.55) / step) * step;
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(cx, 0, cz).add(this.toSun);

    const { flake } = sim, big = 0.45 + ahead * 0.28;
    this.gold.visible = this.beam.visible = !!flake;
    if (flake) {
      pose(this.gold, [flake.x, big * 1.25 + Math.sin(time * 2.4) * big * 0.15, flake.z], [big], [0, time * 1.8, 0]);
      pose(this.beam, [flake.x, big * 8, flake.z], [big * 0.5, big * 16, big * 0.5]);
    }
    if ((this.look -= dt) <= 0) {
      this.look = 0.5;
      this.goal = this.leftover(sim);
    }
    this.arrow.visible = !!this.goal && !sim.over && Math.hypot(this.goal.x - me.x, this.goal.z - me.z) > ahead * 1.6;
    if (this.goal) pose(this.arrow, [this.goal.x, ahead * (0.8 + Math.sin(time * 4) * 0.08) + 0.3, this.goal.z], [0.05 + ahead * 0.06, 0.14 + ahead * 0.17, 0.05 + ahead * 0.06], [Math.PI, time * 2, 0]);
    const { aim } = sim, near = aim && aim.far <= sim.range;
    this.aim.visible = !!aim && share > 0.25 && !sim.over;
    if (aim) {
      const r = tool.w * 0.34 * (near ? 1 + Math.sin(time * 6) * 0.08 : 0.8);
      pose(this.aim, [aim.x, this.shown[aim.i] + 0.06 + tool.w * 0.05, aim.z], [r, 1, r]);
      this.aim.material.color.set(near ? 0x38d16a : 0xf2f4f7);
      this.aim.material.opacity = near ? 0.9 : 0.5;
    }
    this.drawChunks(dt);
    this.drawFlakes(dt);
    this.renderer.render(this.scene, this.camera);
  }
  walk(kid, far) {
    if (!kid || this.p > 2) return;
    kid.legs.forEach((l, i) => { l.rotation.x = Math.sin(far * 5 + i * Math.PI) * 0.45; });
  }
  eye(sim, dt) {
    const { camera, tool, p } = this, { me } = sim, [high, back, down] = VIEWS[p], { ahead } = tool;
    this.out += ((this.behind ? 1 : 0) - this.out) * Math.min(1, dt * 5);
    const k = this.out < 0.01 ? 0 : this.out > 0.99 ? 1 : this.out, bob = this.calm || p > 2 ? 0 : Math.abs(Math.sin(this.roll * 2.5)) * 0.022;
    // The view from behind comes round a little later than the machine.
    const d = me.yaw - this.behindYaw;
    this.behindYaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4);
    const yaw = mix(me.yaw, me.yaw - Math.atan2(Math.sin(me.yaw - this.behindYaw), Math.cos(me.yaw - this.behindYaw)), k), far = mix(back, 1.6 + ahead * 2.1, k), up = mix(high + bob, 1.5 + ahead * 1.35, k), narrow = camera.aspect < 0.8;
    // From behind it comes closer and higher rather than stand in a house.
    let room = 1;
    if (k) for (let s = 0.2; s <= 1 && room === 1; s += 0.1) {
      const x = me.x + Math.sin(yaw) * far * s, z = me.z + Math.cos(yaw) * far * s;
      if (this.walls.some(w => x > w.min.x && x < w.max.x && z > w.min.z && z < w.max.z && up < w.max.y)) room = s - 0.1;
    }
    this.room += (room - this.room) * (room < this.room ? 1 : Math.min(1, dt * 3));
    const away = far * this.room + this.pull;
    camera.position.set(me.x + Math.sin(yaw) * away, up + (1 - this.room) * ahead * 0.8 * k, me.z + Math.cos(yaw) * away);
    camera.rotation.set(mix(down, -0.44 - (1 - this.room) * 0.35, k) - (narrow ? 0.03 : 0), yaw, this.calm || k ? 0 : -me.spin * 0.012);
    const near = mix(p < 3 ? 0.06 : 0.2, 0.3, k);
    if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  drawFriends(sim, dt) {
    const { p, tool } = this;
    while (this.friends.length < sim.friends.length) {
      const k = this.friends.length, n = p < 3 ? 0 : p - 1, model = toolModel(n, COATS[1 + k % (COATS.length - 1)]), size = Math.min(1.35, tool.w * 0.54 / MACHINES[n].w);
      model.group.scale.setScalar(size);
      this.place.add(model.group);
      this.friends.push({ ...model, size, ahead: MACHINES[n].ahead * size * 0.85, n, x: null, far: 0 });
    }
    this.friends.forEach((f, k) => {
      const at = sim.friends[k];
      const go = f.x === null ? 0 : Math.hypot(at.x - f.x, at.z - f.z);
      f.x = at.x;
      f.z = at.z;
      f.far += go;
      f.group.position.set(at.x + Math.sin(at.yaw) * f.ahead, 0, at.z + Math.cos(at.yaw) * f.ahead);
      f.group.rotation.y = at.yaw;
      const share = Math.min(1, at.held / (sim.tool.cap * 0.3));
      f.heap.visible = share > 0.02;
      f.heap.scale.set(MACHINES[f.n].w * 0.9, f.high * share ** 0.5 + 0.001, f.high * 1.1 * share ** 0.5 + 0.001);
      for (const w of f.wheels) w.rotation.x = -f.far / f.size / w.r;
      for (const s of f.spin) s.rotation.x = -this.time * 8;
      if (f.beacon) f.beacon.scale.setScalar(0.7 + 0.5 * Math.max(0, Math.sin(this.time * 7 + k)));
      if (f.kid && f.n < 3) this.walk(f.kid, f.far);
      // Nobody stands in front of the player's own eyes.
      f.group.visible = this.out > 0.25 || Math.hypot(f.group.position.x - sim.me.x, f.group.position.z - sim.me.z) > tool.w * 0.6;
    });
  }
  drawTown(dt) {
    const { town } = this;
    if (!town) return;
    town.t += dt;
    const k = -34 + town.t * 15;
    town.g.position.set(town.across ? k : town.x, 0, town.across ? town.z : -k);
    town.g.rotation.y = town.across ? -Math.PI / 2 : 0;
    if (Math.random() < dt * 30) this.toss([town.g.position.x, 0.6, town.g.position.z], [town.across ? town.g.position.x : town.x + 4, 0.2, town.across ? town.z - 3.5 : town.g.position.z], 4, 0.16, [0.5, 0.5], 1.4);
    if (town.t > 5) {
      this.place.remove(town.g);
      this.town = null;
    }
  }
  drawChunks(dt) {
    const { o } = this;
    this.chunk.forEach((c, i) => {
      if (c.t < 1 && (c.wait -= dt) <= 0) {
        c.t = Math.min(1, c.t + dt / c.time);
        const { t, from, to } = c, at = n => from[n] + (to[n] - from[n]) * t;
        pose(o, [at(0), at(1) + Math.sin(t * Math.PI) * c.high, at(2)], [c.t >= 1 ? 0 : c.size], [t * 5 + c.turn, c.turn, t * 4]);
      } else o.scale.setScalar(0);
      o.updateMatrix();
      this.chunks.setMatrixAt(i, o.matrix);
    });
    this.chunks.instanceMatrix.needsUpdate = true;
    this.bit.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= b.size * 130 * dt;
        b.x += b.vx * dt;
        b.y = Math.max(0.02, b.y + b.vy * dt);
        b.z += b.vz * dt;
        const s = b.size * Math.min(1, Math.max(0, b.life) * 2);
        pose(o, [b.x, b.y, b.z], [s, s * 0.2, s * 0.8], [b.life * 8, b.life * 6, i]);
      } else o.scale.setScalar(0);
      o.updateMatrix();
      this.bits.setMatrixAt(i, o.matrix);
    });
    this.bits.instanceMatrix.needsUpdate = true;
  }
  drawFlakes(dt) {
    if (!this.flakes.visible) return;
    const at = this.flakeAt, { position } = this.flakes.geometry.attributes, wide = 9 + this.tool.ahead * 5, { x, y, z } = this.camera.position, wrap = (v, mid) => mid + ((v - mid) % wide + wide * 1.5) % wide - wide / 2;
    for (let i = 0; i < FLAKES; i++) {
      at[i * 3 + 1] -= dt * (0.05 + i % 7 * 0.008);
      at[i * 3] += Math.sin(this.time * 0.9 + i) * dt * 0.02;
      position.setXYZ(i, wrap(at[i * 3] * wide, x), wrap(at[i * 3 + 1] * wide, y), wrap(at[i * 3 + 2] * wide, z));
    }
    position.needsUpdate = true;
  }
  // Gives up some sharpness, and then shadows, if the machine cannot keep up.
  pace(dt) {
    this.slow = Math.max(0, this.slow + (dt > 1 / 38 ? dt : -dt * 0.5));
    if (this.slow < 2.5) return;
    this.slow = 0;
    if (this.sharp > 1) {
      this.sharp = Math.max(1, this.sharp - 0.35);
      this.resize();
    } else this.sun.castShadow = false;
  }
}

// Small pictures of models for buttons, drawn once each by a renderer that is then thrown away.
function pictures(makers, size = 144) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 500), sun = new THREE.DirectionalLight(0xffffff, 2.6), sky = skyPicture(MOODS.school);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  scene.environment = sky;
  scene.environmentIntensity = 0.8;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const box = new THREE.Box3(), mid = new THREE.Vector3(), all = new THREE.Vector3(), out = {};
  for (const [id, make] of Object.entries(makers)) {
    const g = make();
    scene.add(g);
    g.updateMatrixWorld(true);
    box.setFromObject(g);
    box.getCenter(mid);
    box.getSize(all);
    const far = Math.max(all.length() * 1.75, all.y * 2.6);
    camera.position.set(mid.x + far * 0.42, mid.y + far * 0.34, mid.z + far * 0.84);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL();
    scene.remove(g);
  }
  sky.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
