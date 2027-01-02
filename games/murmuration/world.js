// Draws a Flight and never changes it: the sky, the land, and up to 1,700 birds that follow the leader. Needs three.js, models.js and sim.js.

// Each sky at the start, in the middle and at the end: straight up, along the horizon, away from the sun, the sun itself, clouds.
const SKY = [
  [[0x6fa3d8, 0xffd08a, 0xc9c6dc, 0xfff0b8, 0xffe3b0], [0x4a5c9e, 0xff9a52, 0x8f7fae, 0xffc46a, 0xf0785a], [0x141a42, 0x5a4a86, 0x2a2d5c, 0xd8875e, 0x3a3566]],
  [[0x87a6de, 0xffc2b8, 0xd6c2e0, 0xffe6cf, 0xffd3d6], [0x6a5aa8, 0xff7f8a, 0xa67cb4, 0xffb08e, 0xf0608c], [0x1b1745, 0x6c3f7d, 0x322a60, 0xe07a86, 0x4a2f66]],
  [[0x8f9be0, 0xf0c8e8, 0xb9b6e2, 0xffe9dc, 0xe8cdf2], [0x5548a0, 0xd07ad0, 0x7a68b8, 0xffb4b4, 0xa85cc0], [0x15123e, 0x54408c, 0x28265c, 0xc080b0, 0x3a2c70]],
  [[0x7f9fc0, 0xffbf7a, 0xd0b8b0, 0xffe2a0, 0xffd2a0], [0x54506e, 0xff7a3c, 0x94707c, 0xffa850, 0xd85a3c], [0x1c1834, 0x7a4050, 0x352a48, 0xe06a40, 0x50304a]],
  [[0x76b8c8, 0xf6e8a0, 0xbcd4cc, 0xfff4c0, 0xf0f0c0], [0x3c7890, 0xf0b86a, 0x74988e, 0xffd880, 0xd09a78], [0x0e2444, 0x2f6a78, 0x1c3e5a, 0xc0a070, 0x244a62]],
  [[0xa9c0dc, 0xffe6cc, 0xdde0ec, 0xfff6e0, 0xfff0e4], [0x7c8cc0, 0xffbfa0, 0xb8b0d0, 0xffdcb0, 0xf2a8a8], [0x1c2650, 0x66628e, 0x363e6c, 0xd8a090, 0x484a78]],
].map(stages => stages.map(list => list.map(c => new THREE.Color(c))));
// Fields of each season, and hedges.
const FIELDS = [
  [0x7fae55, 0x92bd5f, 0x6a9c4e, 0xb9c76a, 0xa8b85a, 0x5f9050],
  [0xc9b558, 0xe0c566, 0x8fae52, 0xa9b556, 0xd6b04e, 0x74994a],
  [0xb98a4e, 0xc99a52, 0x94864a, 0xa97446, 0xd0aa62, 0x7f8248],
  [0xdfe6ee, 0xd3dce8, 0xe9eef4, 0xc8d3df, 0xd9dfe2, 0xbcc9d4],
];
const HEDGES = [0x3c6a3c, 0x46682f, 0x6a5230, 0x7f8f9f];
const SHAPE = { wide: 3600, cells: 260 };
const MAX_BIRDS = 1760;

const SKY_CODE = /* glsl */`
  uniform vec3 uTop, uLow, uAway, uSun, uCloud, uSunAt;
  uniform float uNight, uTime;
  float spot(vec2 p) { p = fract(p * vec2(0.1031, 0.1097)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float bumps(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(spot(i), spot(i + vec2(1, 0)), f.x), mix(spot(i + vec2(0, 1)), spot(i + vec2(1, 1)), f.x), f.y); }
  float cloudy(vec2 p) { return bumps(p) * 0.5 + bumps(p * 2.1 + 7.0) * 0.28 + bumps(p * 4.3 + 3.0) * 0.14 + bumps(p * 8.7) * 0.08; }
  vec3 skyColor(vec3 d, float clouds) {
    float h = max(d.y, 0.0), s = max(dot(d, uSunAt), 0.0);
    float toward = dot(normalize(d.xz + vec2(1e-4)), normalize(uSunAt.xz)) * 0.5 + 0.5;
    vec3 c = mix(mix(uAway, uLow, toward * toward), uTop, pow(smoothstep(0.0, 0.8, h), 0.62));
    c += uSun * (pow(s, 7.0) * 0.28 + pow(s, 70.0) * 0.45) * (1.0 - uNight * 0.7);
    if (clouds > 0.0) {
      vec2 q = d.xz / (h + 0.16), side = vec2(-uSunAt.z, uSunAt.x);
      // Long bands across the sunset.
      q = vec2(dot(q, side) * 0.55, dot(q, uSunAt.xz) * 1.7) + uTime * 0.006;
      float k = smoothstep(0.5, 0.78, cloudy(q)) * smoothstep(0.015, 0.16, h) * clouds;
      c = mix(c, mix(uCloud, uSun, pow(s, 4.0) * 0.7), k * 0.72);
    }
    c = mix(c, uSun * 1.25, smoothstep(0.9986, 0.9991, s) * (1.0 - uNight));
    return c;
  }`;

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 1, 0.5, 5000);
    this.scene.fog = new THREE.Fog(0xffffff, 380, 1750);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.air = new THREE.HemisphereLight(0xffffff, 0x888888, 1.4);
    this.scene.add(this.sun, this.air);
    this.slow = pacer();
    this.sharp = 2;
    this.time = 0;
    this.turn = 0;
    this.swing = 0;
    this.v = new THREE.Vector3();
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    this.sky = Object.fromEntries(['uTop', 'uLow', 'uAway', 'uSun', 'uCloud'].map(k => [k, { value: new THREE.Color() }]));
    Object.assign(this.sky, { uSunAt: { value: new THREE.Vector3(0, 0.1, -1) }, uNight: { value: 0 }, uTime: { value: 0 } });
    this.makeSky();
    this.makeWater();
    this.makeBirds();
    this.makeSparks();
    this.falcon = makeFalcon();
    this.falcon.scale.setScalar(4);
    this.scene.add(this.falcon);
    this.land = null;
  }
  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    this.size = { w, h };
    if (this.sharp < 2) this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.sharp));
    if (this.sharp < 2) this.renderer.setSize(w, h, false);
    // Upright, a phone would see only the middle of the flock.
    this.camera.fov = clamp(56 / Math.min(1, this.camera.aspect * 1.1) ** 0.55, 50, 76);
    this.camera.updateProjectionMatrix();
    this.pixels = this.renderer.domElement.height / (2 * Math.tan(this.camera.fov * Math.PI / 360));
  }

  // ---- things that stay from one evening to the next ----
  makeSky() {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4200, 40, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.sky,
      vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vAt; ${SKY_CODE} void main() { gl_FragColor = vec4(skyColor(normalize(vAt), 1.0), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    dome.renderOrder = -2;
    dome.frustumCulled = false;
    this.dome = dome;
    const at = [], size = [], { fraction } = dice(5);
    for (let i = 0; i < 700; i++) {
      const a = fraction() * Math.PI * 2, e = Math.asin(0.06 + fraction() * 0.94);
      at.push(Math.sin(a) * Math.cos(e) * 4000, Math.sin(e) * 4000, Math.cos(a) * Math.cos(e) * 4000);
      size.push(1 + fraction() ** 4 * 2.6);
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    shape.setAttribute('size', new THREE.BufferAttribute(new Float32Array(size), 1));
    this.stars = new THREE.Points(shape, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, uniforms: { ...this.sky, uSharp: { value: 1 } },
      vertexShader: 'attribute float size; uniform float uTime, uSharp; varying float vOn; void main() { vOn = 0.7 + 0.3 * sin(uTime * 2.0 + position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * 2.0 * uSharp; }',
      fragmentShader: 'uniform float uNight; varying float vOn; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.97, 0.88, smoothstep(0.5, 0.15, d) * vOn * uNight); }',
    }));
    this.stars.renderOrder = -1;
    this.stars.frustumCulled = false;
    dome.add(this.stars);
    this.scene.add(dome);
  }
  makeWater() {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(SHAPE.wide, SHAPE.wide), new THREE.ShaderMaterial({
      uniforms: this.sky,
      vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 vAt; ${SKY_CODE} void main() {
        vec3 look = normalize(vAt - cameraPosition);
        float far = length(vAt - cameraPosition), calm = 1.0 / (1.0 + far * 0.012);
        vec2 p = vAt.xz * 0.16;
        vec2 wave = vec2(bumps(p + uTime * 0.5) - 0.5, bumps(p.yx + 9.0 - uTime * 0.43) - 0.5) * 0.2 * calm;
        vec3 off = reflect(look, normalize(vec3(wave.x, 1.0, wave.y)));
        off.y = abs(off.y);
        vec3 c = skyColor(normalize(off), 0.0);
        gl_FragColor = vec4(mix(c * 0.8, uLow, smoothstep(500.0, 1700.0, far) * 0.5), 1.0);
        #include <colorspace_fragment>
      }`,
    }));
    water.rotation.x = -Math.PI / 2;
    this.scene.add(water);
  }
  makeBirds() {
    const shape = starlingShape();
    // Their colour comes from who they play with, so the model's own is only light and dark.
    const c = shape.attributes.color;
    for (let i = 0; i < c.count; i++) { const k = 0.75 + c.getY(i) * 6; c.setXYZ(i, k, k, k); }
    this.phase = new Float32Array(MAX_BIRDS);
    this.beatOf = new Float32Array(MAX_BIRDS);
    shape.setAttribute('aFlap', new THREE.InstancedBufferAttribute(this.phase, 1));
    const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.flap = { value: 0 };
    this.glow = { value: 0 };
    paint.onBeforeCompile = shader => {
      shader.uniforms.uFlap = this.flap;
      shader.uniforms.uGlow = this.glow;
      shader.vertexShader = `attribute float aFlap; uniform float uFlap;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float beat = sin(uFlap * (1.0 + 0.16 * sin(aFlap * 7.0)) + aFlap * 6.28);
        // Some glide now and then.
        beat *= smoothstep(-0.5, 0.1, sin(uFlap * 0.09 + aFlap * 40.0));
        transformed.y += abs(position.x) * (0.12 + beat * 0.75);
        transformed.x *= 1.0 - abs(beat) * 0.16;`);
      shader.fragmentShader = `uniform float uGlow;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * uGlow;');
    };
    this.flock = new THREE.InstancedMesh(shape, paint, MAX_BIRDS);
    this.flock.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_BIRDS * 3), 3);
    this.flock.frustumCulled = false;
    this.scene.add(this.flock);
    this.p = new Float32Array(MAX_BIRDS * 3);
    this.s = new Float32Array(MAX_BIRDS * 3);
    this.off = new Float32Array(MAX_BIRDS * 3);
    this.lag = new Float32Array(MAX_BIRDS);
    this.group = new Int16Array(MAX_BIRDS);
    const { fraction } = dice(11);
    for (let i = 0; i < MAX_BIRDS; i++) {
      const a = fraction() * Math.PI * 2, y = fraction() * 2 - 1, r = Math.cbrt(0.06 + 0.94 * fraction()), k = Math.sqrt(1 - y * y) * r;
      this.off.set([Math.sin(a) * k, y * r, Math.cos(a) * k], i * 3);
      this.phase[i] = fraction();
      this.lag[i] = fraction() ** 1.5;
    }
    this.trail = Array.from({ length: 90 }, () => ({ x: 0, y: 0, z: 0, a: 0, rate: 0 }));
  }
  // Soft round lights of any colour: notes in the air, windows, sparkles.
  makeSparks() {
    const MOST = 700, shape = new THREE.BufferGeometry();
    this.spark = { at: new Float32Array(MOST * 3), color: new Float32Array(MOST * 4), size: new Float32Array(MOST), n: 0, most: MOST };
    shape.setAttribute('position', new THREE.BufferAttribute(this.spark.at, 3));
    shape.setAttribute('aColor', new THREE.BufferAttribute(this.spark.color, 4));
    shape.setAttribute('aSize', new THREE.BufferAttribute(this.spark.size, 1));
    this.sparks = new THREE.Points(shape, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uPixels: { value: 600 } },
      vertexShader: 'attribute vec4 aColor; attribute float aSize; uniform float uPixels; varying vec4 vColor; void main() { vColor = aColor; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(aSize * uPixels / -p.z, 2.0, 220.0); }',
      fragmentShader: 'varying vec4 vColor; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.34, 0.2, d), halo = pow(max(0.0, 1.0 - d), 2.0) * 0.6; gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), core * 0.35), max(core, halo) * vColor.a);\n#include <colorspace_fragment>\n}',
    }));
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 3;
    this.scene.add(this.sparks);
    this.flying = [];
  }
  light(x, y, z, color, size, clear = 1) {
    const s = this.spark;
    if (s.n >= s.most) return;
    this.c.set(color);
    s.at[s.n * 3] = x; s.at[s.n * 3 + 1] = y; s.at[s.n * 3 + 2] = z;
    s.color[s.n * 4] = this.c.r; s.color[s.n * 4 + 1] = this.c.g; s.color[s.n * 4 + 2] = this.c.b; s.color[s.n * 4 + 3] = clear;
    s.size[s.n++] = size;
  }

  // ---- an evening ----
  reset(flight) {
    const { evening } = flight;
    if (this.evening !== evening) this.build(evening);
    for (const g of this.guests ?? []) this.scene.remove(g.object);
    this.guests = [];
    for (const id of flight.song.guests) this.addGuest(id);
    this.stray = flight.guest ? this.addGuest(flight.guest.id, true) : null;
    this.flying = [];
    this.fright = 0;
    this.flash = {};
    this.count(flight);
    for (const t of this.trail) Object.assign(t, { x: flight.x, y: flight.y, z: flight.z, a: flight.a, rate: 0 });
    this.trailAt = 0;
    this.turn = flight.a;
    this.eye = null;
    for (let i = 0; i < this.birds; i++) {
      const g = this.group[i], from = g === 0 ? flight : g > 0 ? this.homes[g - 1] : this.fields[-g - 1];
      for (let k = 0; k < 3; k++) { this.p[i * 3 + k] = [from.x, from.y, from.z][k] + this.off[i * 3 + k] * 14; this.s[i * 3 + k] = 0; }
    }
  }
  addGuest(id, waiting = false) {
    const object = makeGuest(id), g = { id, object, waiting, x: 0, y: 0, z: 0, fresh: true };
    object.scale.setScalar(1.7);
    this.scene.add(object);
    this.guests.push(g);
    return g;
  }
  // Every bird belongs to the flock (0), to a roost (1 and up) or to a small flock (-1 and down) until it joins.
  count(flight) {
    let n = 0;
    const fill = (many, group, color) => { for (let i = 0; i < many && n < MAX_BIRDS; i++) { this.group[n] = group; this.beatOf[n] = color; n++; } };
    fill(45, 0, -1);
    flight.places.forEach((p, i) => fill(p.n, i + 1, i));
    flight.strays.forEach((s, i) => fill(s.n, -i - 1, -1));
    fill(15, 0, -1);
    this.birds = n;
    this.homes = flight.places.map(p => ({ x: p.x, y: this.topOf(p), z: p.z }));
    this.fields = flight.strays;
    this.tints = flight.places.map(p => new THREE.Color(PLAYERS[p.id].color));
  }
  topOf(p) { return p.y + this.tall[p.place] + 9; }
  build(evening) {
    this.evening = evening;
    if (this.land) {
      this.scene.remove(this.land);
      for (const thing of this.thrown) thing.dispose();
    }
    this.land = new THREE.Group();
    this.thrown = [];
    this.scene.add(this.land);
    const { season } = evening, chance = dice(hash(`murmuration looks ${evening.seed}`)), { fraction } = chance;
    const mine = thing => (this.thrown.push(thing), thing);

    // The ground, finer than the river is wide.
    const ground = mine(new THREE.PlaneGeometry(SHAPE.wide, SHAPE.wide, SHAPE.cells, SHAPE.cells)), at = ground.attributes.position, colors = new Float32Array(at.count * 3);
    ground.rotateX(-Math.PI / 2);
    for (let i = 0; i < at.count; i++) {
      const h = evening.land(at.getX(i), at.getZ(i));
      at.setY(i, h);
      // Wet and dark along the water.
      const wet = 0.62 + 0.38 * smooth(0.3, 3.5, h);
      colors.set([wet, wet, wet * 1.03], i * 3);
    }
    ground.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    ground.computeVertexNormals();
    this.land.add(new THREE.Mesh(ground, mine(new THREE.MeshLambertMaterial({ vertexColors: true, map: mine(this.fieldPicture(season, chance)) }))));

    // Trees in hedges and in clumps.
    const spots = [[], [], []];
    const plant = (x, z, size) => {
      const h = evening.land(x, z);
      if (h < 2 || evening.places.some(p => Math.hypot(p.x - x, p.z - z) < 34)) return;
      spots[chance.upTo(3)].push([x, h - 0.4, z, size * (0.8 + fraction() * 0.5), fraction() * 6]);
    };
    for (let i = 0; i < 46; i++) {
      const a = fraction() * 6.3, r = Math.sqrt(fraction()) * 1250, x = Math.sin(a) * r, z = Math.cos(a) * r, n = chance.between(3, 9);
      for (let k = 0; k < n; k++) plant(x + (fraction() - 0.5) * 58, z + (fraction() - 0.5) * 58, 8.5);
    }
    for (let i = 0; i < 26; i++) {
      const a = fraction() * 6.3, r = Math.sqrt(fraction()) * 900, x = Math.sin(a) * r, z = Math.cos(a) * r, way = fraction() * 6.3;
      for (let k = 0; k < 8; k++) if (fraction() < 0.8) plant(x + Math.sin(way) * k * 17, z + Math.cos(way) * k * 17, 6.5);
    }
    keep(`trees ${season === 1 ? 0 : season}`, () => treeShapes(season)).forEach((shape, i) => this.crowd(shape, spots[i], mine));
    // Reeds round the water where the night is spent, sheep, and a few houses with their lights on.
    const { lake } = evening;
    this.crowd(keep('reeds', reedShape), Array.from({ length: 34 }, () => {
      const a = fraction() * 6.3, r = lake.r * (0.25 + 0.72 * Math.sqrt(fraction()));
      return [lake.x + Math.sin(a) * r, -0.6, lake.z + Math.cos(a) * r, 5 + fraction() * 3, a];
    }), mine);
    const flockOf = [], houses = [];
    for (let i = 0; i < 6; i++) {
      const x = (fraction() - 0.5) * 1000, z = (fraction() - 0.5) * 1200;
      for (let k = 0; k < 6; k++) {
        const u = x + (fraction() - 0.5) * 34, w = z + (fraction() - 0.5) * 34, h = evening.land(u, w);
        if (h > 3) flockOf.push([u, h, w, 3.4, fraction() * 6]);
      }
    }
    for (let i = 0; i < 16; i++) {
      const at = evening.pick(chance, 1050, 80), h = at && evening.land(at.x, at.z);
      if (h > 4) houses.push([at.x, h - 0.5, at.z, 10, fraction() * 6]);
    }
    this.crowd(keep('sheep', sheepShape), flockOf, mine);
    this.crowd(keep('house', houseShape), houses, mine);
    this.windows = houses.map(([x, y, z]) => ({ x, y: y + 5, z, on: 0.45 + fraction() * 0.35 }));

    // The roosts, each in a shaft of light until it has been visited.
    this.tall = {};
    this.roosts = evening.places.map(p => {
      const [make, size] = ROOSTS[p.place], holder = new THREE.Group(), body = Assets.toObject(keep(`roost ${p.place}`, make));
      const box = new THREE.Box3().setFromObject(body);
      this.tall[p.place] = box.max.y * size;
      holder.add(body);
      holder.position.set(p.x, p.y - (p.y ? 0.6 : 0), p.z);
      holder.rotation.y = p.turn;
      holder.scale.setScalar(size);
      const shaft = new THREE.Mesh(keep('shaft', () => new THREE.CylinderGeometry(13, 13, 260, 28, 1, true).translate(0, 130, 0)), mine(new THREE.MeshBasicMaterial({
        color: new THREE.Color(PLAYERS[p.id].color).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, alphaMap: keep('fade', () => canvasTexture(4, 128, (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#000');
          g.addColorStop(0.55, '#555');
          g.addColorStop(1, '#fff');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        }, { data: true })),
      })));
      shaft.position.set(p.x, p.y, p.z);
      shaft.renderOrder = 2;
      this.land.add(holder, shaft);
      return { holder, shaft, size };
    });

    // The phrases: a string of notes, joined by a thread.
    this.threads = evening.trails.map(t => {
      const line = new THREE.Line(mine(new THREE.BufferGeometry().setFromPoints(t.notes.map(n => new THREE.Vector3(n.x, n.y, n.z)))), mine(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })));
      this.land.add(line);
      return line;
    });
    const a = evening.sun, low = 0.11;
    this.sunWay = [Math.sin(a), low, -Math.cos(a)];
  }
  crowd(shape, spots, mine) {
    if (!spots.length) return;
    const mesh = mine(new THREE.InstancedMesh(shape, keep('crowd', () => new THREE.MeshLambertMaterial({ vertexColors: true })), spots.length));
    spots.forEach(([x, y, z, size, turn], i) => {
      pose(this.o, [x, y, z], [size], [0, turn, 0]).updateMatrix();
      mesh.setMatrixAt(i, this.o.matrix);
    });
    this.land.add(mesh);
  }
  // Fields with their furrows, and hedges between them.
  fieldPicture(season, { fraction }) {
    const size = 1024, scale = SHAPE.wide / size, tones = FIELDS[season].map(c => [c >> 16, (c >> 8) & 255, c & 255]), hedge = HEDGES[season], dark = [hedge >> 16, (hedge >> 8) & 255, hedge & 255];
    const { cloudy } = grainOf(256), broad = keep('broad', () => cloudy(5, 5, 4, 21)), turn = fraction() * 3, c0 = Math.cos(turn), s0 = Math.sin(turn), salt = Math.floor(fraction() * 999);
    const CELL = [105, 78];
    return canvasTexture(size, size, c => {
      const image = c.createImageData(size, size), { data } = image;
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        const k = broad[((j >> 1) & 255) * 256 + ((i >> 1) & 255)], warp = (k - 0.5) * 90, x = i * scale, z = j * scale;
        const u = (x * c0 + z * s0 + warp) / CELL[0], row = Math.floor(u), v = (z * c0 - x * s0 + warp * 0.6 + row * 37) / CELL[1], col = Math.floor(v);
        const h = Math.imul(row * 73856093 ^ col * 19349663 ^ salt, 2654435761) >>> 0, tone = tones[h % tones.length], fu = u - row, fv = v - col;
        const edge = Math.min(Math.min(fu, 1 - fu) * CELL[0], Math.min(fv, 1 - fv) * CELL[1]), line = (h >> 8) % 3 ? Math.sin((h >> 12) % 2 ? fu * 70 : fv * 52) * 0.05 : 0;
        const mixed = edge < 2.6 && (h >> 16) % 5 ? 1 : 0, light = 0.9 + k * 0.2 + line + (((i * 7 + j * 13) % 5) - 2) * 0.008, o = (j * size + i) * 4;
        for (let q = 0; q < 3; q++) data[o + q] = (mixed ? dark[q] : tone[q]) * light;
        data[o + 3] = 255;
      }
      c.putImageData(image, 0, 0);
    });
  }

  // ---- what happens ----
  // The voices that sound now: their roost hops, and their birds light up.
  sounded(notes) { for (const { v, a } of notes) this.flash[v] = Math.max(this.flash[v] ?? 0, a); }
  happen(e, flight) {
    const burst = (x, y, z, color, many, fast) => { for (let i = 0; i < many; i++) this.flying.push({ x, y, z, color, u: (Math.random() - 0.5) * fast, v: (Math.random() - 0.3) * fast, w: (Math.random() - 0.5) * fast, left: 0.6 + Math.random() * 0.8 }); };
    if (e.type === 'mote') burst(e.x, e.y, e.z, 0xfff0a0, 7, 22);
    else if (e.type === 'join') burst(e.place.x, this.topOf(e.place), e.place.z, PLAYERS[e.place.id].color, 40, 60);
    else if (e.type === 'burst') burst(flight.x, flight.y, flight.z, 0xffe9b8, Math.round(e.strength * 46), 75);
    else if (e.type === 'scatter') this.fright = 1;
    else if (e.type === 'guest') {
      this.stray.waiting = false;
      burst(this.stray.x, this.stray.y, this.stray.z, 0xffffff, 24, 40);
    }
  }

  // ---- every frame ----
  draw(flight, dt) {
    this.time += dt;
    const k = flight.progress;
    this.paintSky(k);
    this.follow(flight, dt);
    this.spark.n = 0;
    for (const v in this.flash) this.flash[v] *= Math.exp(-5 * dt);
    this.drawPlaces(flight, k);
    this.drawBirds(flight, dt, k);
    this.drawOthers(flight, dt);
    this.drawLights(flight, dt, k);
    this.renderer.render(this.scene, this.camera);
    if (dt && this.sharp > 1 && !document.hidden && this.slow(dt)) {
      this.sharp = this.sharp > 1.5 ? 1.5 : 1;
      this.resize();
    }
  }
  paintSky(k) {
    const stages = SKY[this.evening.sky], i = k < 0.5 ? 0 : 1, t = ease(clamp(k * 2 - i)), { sky } = this;
    ['uTop', 'uLow', 'uAway', 'uSun', 'uCloud'].forEach((name, j) => sky[name].value.copy(stages[i][j]).lerp(stages[i + 1][j], t));
    const [x, , z] = this.sunWay, up = mix(0.17, -0.1, smooth(0, 0.85, k));
    sky.uSunAt.value.set(x, up, z).normalize();
    this.night = sky.uNight.value = smooth(0.55, 1, k);
    sky.uTime.value = this.time;
    // The land is lit by the sky, and mist takes its colour too.
    this.sun.color.copy(sky.uSun.value);
    this.sun.position.set(x, Math.max(0.16, up + 0.12), z);
    this.sun.intensity = mix(2.3, 0.25, smooth(0.3, 0.95, k));
    this.air.color.copy(sky.uTop.value).lerp(sky.uAway.value, 0.6);
    this.air.groundColor.copy(sky.uLow.value).multiplyScalar(0.6);
    this.air.intensity = mix(2.1, 1.7, k);
    this.scene.fog.color.copy(sky.uAway.value).lerp(sky.uLow.value, 0.5);
  }
  follow(flight, dt) {
    // Where the leader has been, thirty times a second.
    this.trailAt += dt * 30;
    while (this.trailAt >= 1) {
      this.trailAt--;
      const t = this.trail.pop();
      Object.assign(t, { x: flight.x, y: flight.y, z: flight.z, a: flight.a, rate: flight.rate });
      this.trail.unshift(t);
    }
    this.round = 1.72 * Math.cbrt(Math.min(flight.birds, MAX_BIRDS));
    // The camera follows a little late, so the flock leans into its turns. For the night it stands still at the water.
    const { lake } = this.evening, rest = ease(flight.landing), { camera } = this;
    this.turn += turnBetween(this.turn, flight.a) * (1 - Math.exp(-1.9 * (1 - rest) * dt));
    const back = mix(46 + this.round * 2.5 - flight.gather * 12 + flight.boost * 9, 128, rest), a = this.turn + this.swing;
    // Seen from the side, the middle of the flock is some way behind its leader.
    const mid = this.swing ? this.trail[Math.round(6 + this.round * 0.5)] : flight;
    const at = { x: mix(mid.x, lake.x, rest), y: mix(flight.y, 9, rest), z: mix(mid.z, lake.z, rest) };
    const x = at.x - Math.sin(a) * back, z = at.z + Math.cos(a) * back, ground = Math.max(1, this.evening.land(x, z));
    const y = Math.max(ground + 7, mix(flight.y - 9 - this.round * 0.35 - flight.rise * 0.35, 30, rest));
    this.eye = this.eye === null ? y : approach(this.eye, y, 3, dt);
    camera.position.set(x, this.eye, z);
    const roll = flight.home ? 0 : -flight.rate * 0.05;
    camera.up.set(Math.sin(roll) * Math.cos(a), 1, Math.sin(roll) * Math.sin(a));
    camera.lookAt(at.x + Math.sin(a) * 22, at.y + 3 + this.round * 0.1 * (1 - rest), at.z - Math.cos(a) * 22);
    camera.updateMatrixWorld();
    this.dome.position.copy(camera.position);
  }
  drawPlaces(flight) {
    flight.places.forEach((p, i) => {
      const { holder, shaft, size } = this.roosts[i], on = this.flash[p.id] ?? 0, hop = p.joined ? on * 0.09 : 0;
      holder.scale.set(size * (1 - hop * 0.5), size * (1 + hop), size * (1 - hop * 0.5));
      const want = p.joined ? 0.05 + on * 0.3 : flight.home ? 0 : 0.42 + Math.sin(this.time * 2 + i) * 0.08;
      shaft.material.opacity = want;
      shaft.visible = want > 0.01;
    });
    flight.trails.forEach((t, i) => { this.threads[i].visible = !t.known && !flight.home; });
  }
  drawBirds(flight, dt, k) {
    const { p, s, off, lag, group, trail, round, birds, time } = this, matrix = this.flock.instanceMatrix.array, color = this.flock.instanceColor.array;
    const open = 1 - flight.gather * 0.62 + Math.sin(Math.min(1, flight.boost) * Math.PI) * 0.75, spin = time * 0.33, cs = Math.cos(spin), sn = Math.sin(spin);
    const long = 1.45 + 0.3 * Math.sin(time * 0.41), wide = 1.15 + 0.3 * Math.sin(time * 0.53 + 1), high = 0.62 + 0.14 * Math.sin(time * 0.37 + 2);
    const quick = 1 - Math.exp(-5.5 * dt), { lake } = this.evening, { landing } = flight;
    this.fright = Math.max(0, this.fright - dt / 9);
    this.flap.value += dt * (17 + flight.boost * 10);
    // By night the birds shine in the colours of what they play.
    this.glow.value = 0.25 + this.night * 0.9;
    let n = 0;
    for (let i = 0; i < birds; i++) {
      const j = i * 3, g = group[i], ox = off[j], oy = off[j + 1], oz = off[j + 2];
      if (i >= birds - 15 && i - (birds - 15) >= flight.birds - this.sum(flight)) continue;
      const joined = g === 0 || (g > 0 ? flight.places[g - 1].joined : flight.strays[-g - 1].joined);
      let tx, ty, tz, fast = 82;
      if (joined) {
        const t = trail[Math.min(trail.length - 1, Math.floor(lag[i] * (26 + round * 0.9) * (1 - flight.gather * 0.5)))], sa = Math.sin(t.a), ca = Math.cos(t.a);
        // Each layer turns at its own speed, and a wave runs through them all.
        const qx = ox * cs - oz * sn, qz = ox * sn + oz * cs, roll = Math.sin(qz * 2.6 - time * 1.9 + oy);
        const side = qx * round * wide * open, ahead = qz * round * long * open, up = (oy * high + roll * 0.2) * round * open - side * t.rate * 0.42;
        tx = t.x + ca * side + sa * ahead;
        tz = t.z + sa * side - ca * ahead;
        ty = t.y + up;
        if (this.fright && (i * 7) % 10 < 3) {
          tx += ox * 120 * this.fright;
          ty += Math.abs(oy) * 40 * this.fright;
          tz += oz * 120 * this.fright;
        }
        if (landing && (i % 97) / 97 < landing * 1.5 - 0.1) {
          tx = lake.x + ox * lake.r * 0.8;
          tz = lake.z + oz * lake.r * 0.8;
          ty = 3.2 + oy;
          fast = 38;
        }
      } else {
        // Waiting above the roof, round and round.
        const from = g > 0 ? this.homes[g - 1] : this.fields[-g - 1], r = (g > 0 ? 17 : 11) * (0.55 + 0.45 * Math.abs(oy)), turn = time * (1.1 + lag[i] * 0.3) + this.phase[i] * 6.28;
        tx = from.x + Math.sin(turn) * r;
        tz = from.z + Math.cos(turn) * r;
        ty = from.y + oy * (g > 0 ? 6 : 5) + Math.sin(turn * 2 + ox) * 1.5;
        fast = 30;
      }
      // Towards its place, no faster than a bird can.
      let u = (tx - p[j]) * 3.1, v = (ty - p[j + 1]) * 3.1, w = (tz - p[j + 2]) * 3.1;
      const speed = Math.hypot(u, v, w);
      if (speed > fast) { u *= fast / speed; v *= fast / speed; w *= fast / speed; }
      s[j] += (u - s[j]) * quick;
      s[j + 1] += (v - s[j + 1]) * quick;
      s[j + 2] += (w - s[j + 2]) * quick;
      p[j] += s[j] * dt;
      p[j + 1] = Math.max(1, p[j + 1] + s[j + 1] * dt);
      p[j + 2] += s[j + 2] * dt;

      // Nose along its way, wings level but for a lean. Written out, as it happens 1,700 times a frame.
      let fx = s[j], fy = s[j + 1] * 0.7, fz = s[j + 2];
      const f = Math.hypot(fx, fy, fz);
      if (f > 0.5) { fx /= f; fy /= f; fz /= f; } else { fx = Math.sin(flight.a); fy = 0; fz = -Math.cos(flight.a); }
      const flat = Math.hypot(fx, fz) || 1, lean = joined ? -flight.rate * 0.7 + Math.sin(time * 1.3 + this.phase[i] * 9) * 0.25 : 0.5;
      const rx = fz / flat, rz = -fx / flat, ux = -fx * fy / flat, uy = flat, uz = -fz * fy / flat, cl = Math.cos(lean), sl = Math.sin(lean);
      const size = 1.42 + 0.34 * Math.sin(ox * 4 + oz * 3 - time * 2.4), m = n * 16;
      matrix[m] = (rx * cl + ux * sl) * size; matrix[m + 1] = uy * sl * size; matrix[m + 2] = (rz * cl + uz * sl) * size; matrix[m + 3] = 0;
      matrix[m + 4] = (ux * cl - rx * sl) * size; matrix[m + 5] = uy * cl * size; matrix[m + 6] = (uz * cl - rz * sl) * size; matrix[m + 7] = 0;
      matrix[m + 8] = fx * size; matrix[m + 9] = fy * size; matrix[m + 10] = fz * size; matrix[m + 11] = 0;
      matrix[m + 12] = p[j]; matrix[m + 13] = p[j + 1]; matrix[m + 14] = p[j + 2]; matrix[m + 15] = 1;

      const who = this.beatOf[i], tint = who >= 0 ? this.tints[who] : null, on = who >= 0 ? this.flash[flight.places[who].id] ?? 0 : Math.max(this.flash.mote ?? 0, this.flash.whistle ?? 0) * 0.8;
      // A wave of light from the front to the back of the flock with each note.
      const shine = Math.min(1, on * 1.3), dark = 0.045 + this.night * 0.13;
      const r = tint ? tint.r : 0.8, gr = tint ? tint.g : 0.72, b = tint ? tint.b : 0.9, much = dark + shine * 0.75;
      color[n * 3] = 0.018 + r * much; color[n * 3 + 1] = 0.016 + gr * much; color[n * 3 + 2] = 0.04 + b * much;
      n++;
    }
    drawMany(this.flock, n);
  }
  // How many are in the flock without the few who come after the falcon.
  sum(flight) {
    if (this.summed?.at !== this.time) {
      let n = 45 - flight.away;
      for (const p of flight.places) if (p.joined) n += p.n;
      for (const s of flight.strays) if (s.joined) n += s.n;
      if (flight.guest?.joined) n++;
      this.summed = { at: this.time, n };
    }
    return this.summed.n;
  }
  drawOthers(flight, dt) {
    const { time } = this;
    this.guests.forEach((g, i) => {
      let x, y, z;
      if (g.waiting) ({ x, y, z } = flight.guest);
      else {
        // In two rows at the sides of the flock, where they can be seen.
        const t = this.trail[Math.min(89, 4 + (i % 5) * 7)], side = (i % 2 ? 1 : -1) * (this.round * 1.05 + 5 + Math.floor(i / 2) * 2.5) * clamp(this.camera.aspect + 0.3, 0.7, 1), up = Math.sin(time * 0.9 + i * 2) * 2.5 + 3 + (i % 3) * 2;
        x = t.x + Math.cos(t.a) * side;
        z = t.z + Math.sin(t.a) * side;
        y = t.y + up;
        if (flight.landing) y = Math.max(4, y - flight.landing * 8);
      }
      if (g.fresh) Object.assign(g, { x, y, z, fresh: false });
      const ease = 1 - Math.exp(-3 * dt), u = (x - g.x) * ease, v = (y - g.y) * ease, w = (z - g.z) * ease;
      g.x += u; g.y += v; g.z += w;
      g.object.position.set(g.x, g.y, g.z);
      if (dt && Math.hypot(u, w) > 0.01) g.object.rotation.set(-Math.atan2(v, Math.hypot(u, w)) * 0.6, Math.atan2(u, w), 0, 'YXZ');
      g.object.userData.move?.(time + i);
      const hop = (this.flash[`call-${g.id}`] ?? 0) * 0.5;
      g.object.scale.setScalar(1.7 + hop);
    });
    const h = flight.hunter;
    this.falcon.visible = !!h && (h.state === 'circling' || h.state === 'leaving');
    if (this.falcon.visible) {
      const u = h.x - this.falcon.position.x, v = h.y - this.falcon.position.y, w = h.z - this.falcon.position.z;
      if (dt && Math.hypot(u, v, w) > 0.01) this.falcon.rotation.set(-Math.atan2(v, Math.hypot(u, w)), Math.atan2(u, w), 0, 'YXZ');
      this.falcon.position.set(h.x, h.y, h.z);
      this.falcon.userData.move?.(h.k > 0.1 ? 0.2 : time * 0.5);
    }
  }
  drawLights(flight, dt, k) {
    const { time } = this;
    if (!flight.home) for (const t of flight.trails) if (!t.known) {
      // The next one to catch is the brightest.
      for (const n of t.notes) if (!n.got) this.light(n.x, n.y + Math.sin(time * 2 + n.x) * 0.5, n.z, 0xffe27a, 7.5 + Math.sin(time * 4 + n.z) * 0.7, 0.95);
    }
    if (flight.guest && !flight.guest.joined && !flight.home) this.light(flight.guest.x, flight.guest.y, flight.guest.z, 0xffffff, 26 + Math.sin(time * 3) * 4, 0.45);
    for (const w of this.windows) if (k > w.on) this.light(w.x, w.y, w.z, 0xffc060, 11, 0.85 * smooth(w.on, w.on + 0.04, k));
    flight.places.forEach((p, i) => {
      const on = this.flash[p.id] ?? 0;
      if (p.joined) this.light(p.x, p.y + this.tall[p.place] * 0.6, p.z, PLAYERS[p.id].color, 34 + on * 40, 0.16 + on * 0.5 + this.night * 0.2);
    });
    if (flight.home) this.light(flight.evening.lake.x, 10, flight.evening.lake.z, 0xfff0c0, 90 + Math.sin(time * 2) * 8, 0.4 * (1 - flight.landing));
    for (const s of flight.stars) {
      const far = 1600, { x, y, z } = this.camera.position;
      this.light(x + Math.sin(s.a) * Math.cos(s.e) * far, y + Math.sin(s.e) * far, z - Math.cos(s.a) * Math.cos(s.e) * far, 0xfff6d0, 46 + Math.sin(time * 3 + s.e * 20) * 8 + (this.flash.mote ?? 0) * 20, 0.95);
    }
    this.flying = this.flying.filter(f => (f.left -= dt) > 0);
    for (const f of this.flying) {
      f.x += f.u * dt;
      f.y += f.v * dt;
      f.z += f.w * dt;
      f.v -= 9 * dt;
      this.light(f.x, f.y, f.z, f.color, 3.2, Math.min(1, f.left * 2));
    }
    const { geometry, material } = this.sparks;
    geometry.setDrawRange(0, this.spark.n);
    for (const name of ['position', 'aColor', 'aSize']) geometry.attributes[name].needsUpdate = true;
    material.uniforms.uPixels.value = this.pixels;
    this.stars.material.uniforms.uSharp.value = this.renderer.getPixelRatio();
  }
  // Where the next roost is on the screen: { x, y, behind } in CSS pixels.
  spot(x, y, z) { return onScreen(this.v.set(x, y, z), this.camera, this.size); }
}
