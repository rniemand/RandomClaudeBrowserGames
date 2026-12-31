// Draws a Sim. It never changes the Sim. The ground is one sheet: a small picture of squares (`mask`) tells the shader where
// it still lies, so rolling it up costs next to nothing.

const SPAN = 2 * HALF, BITS = 160, TILT = 0.92; // How steeply the camera looks down, in radians.
const UP = new THREE.Vector3(0, 1, 0);

const GLSL = `
uniform sampler2D uMask; uniform float uBend, uThick, uTime;
float bendAt(vec2 p) { float d = min(dot(p, p), uBend * uBend * .998); return -d / (uBend + sqrt(uBend * uBend - d)); }
float maskAt(vec2 p) { return texture2D(uMask, p / ${SPAN.toFixed(1)} + .5).r; }`;

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color();
    this.scene.fog = new THREE.Fog(0, 1, 100);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.3, 1200);
    this.sky = new THREE.HemisphereLight(0xcfe0ee, 0x6d6350, 1.5);
    this.sun = new THREE.DirectionalLight(0xfff0d6, 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.002;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.sky, this.sun, this.sun.target);
    this.sharp = Math.min(devicePixelRatio, 2);
    this.slow = 0;
    this.time = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.focus = { x: 0, z: 0 };
    this.near = 1; // How far the camera is, as a share of the usual distance.
    this.zoom = null;
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    this.makeGround();
    this.makeActors();
  }

  // ---- what is made once ----
  makeGround() {
    this.mask = new THREE.DataTexture(new Uint8Array(N * N), N, N, THREE.RedFormat);
    this.mask.magFilter = this.mask.minFilter = THREE.LinearFilter;
    this.soft = new Float32Array(N * N);
    this.uniforms = {
      uMask: { value: this.mask }, uTop: { value: null }, uUnder: { value: null }, uGrain: { value: grainMap() }, uUnderScale: { value: 0.2 }, uUnderMove: { value: 0 }, uBend: { value: 4000 }, uThick: { value: 0.18 },
      uCut: { value: new THREE.Color() }, uBeam: { value: new THREE.Vector3() }, uLine: { value: 1 }, uTime: { value: 0 }, uHigh: { value: 0.3 }, uRoll: { value: new THREE.Vector3(0, 0, -1) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uDust: { value: new THREE.Color(1, 1, 1) },
    };
    // Finer squares in the middle, coarse ones far out.
    const g = new THREE.PlaneGeometry(2, 2, 190, 190), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const wide = v => Math.sign(v) * (Math.abs(v) < 0.92 ? Math.abs(v) / 0.92 * 25 : 25 + ((Math.abs(v) - 0.92) / 0.08) ** 1.6 * 95);
      p.setXYZ(i, wide(p.getX(i)), 0, wide(p.getY(i)));
    }
    // Turned over by the swap of axes.
    const index = g.index.array;
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    const material = new THREE.MeshLambertMaterial();
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vP;${GLSL}`)
        .replace('#include <begin_vertex>', `vec3 transformed = position; vP = position.xz;
          float far = length(vP), most = uBend * .985; if (far > most) { vP *= most / far; transformed.xz = vP; }
          transformed.y = bendAt(vP) + uThick * smoothstep(.25, .75, maskAt(vP));`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP; uniform sampler2D uTop, uUnder, uGrain; uniform vec3 uCut, uBeam, uTint, uDust; uniform float uUnderScale, uUnderMove, uLine;${GLSL}`)
        .replace('#include <color_fragment>', `
          vec3 g1 = texture2D(uGrain, vP * .43).rgb, g2 = texture2D(uGrain, vP * .11 + .3).rgb;
          float m = maskAt(vP), far = length(vP), ragged = m + (g1.r - .5) * .34 * (1. - abs(m * 2. - 1.));
          float top = smoothstep(.46, .56, ragged), rim = smoothstep(.2, .5, ragged) * (1. - top);
          vec3 above = texture2D(uTop, vP / ${SPAN.toFixed(1)} + .5).rgb * (.62 + g1.r * .5 + g2.g * .28) * uTint;
          float sunny = smoothstep(uBeam.z, uBeam.z * .72, distance(vP, uBeam.xy)) * step(.1, uBeam.z);
          above = mix(above, above * vec3(1.95, 1.75, 1.15) + vec3(.05, .035, .0), sunny);
          float out1 = smoothstep(${(EDGE + 0.25).toFixed(2)}, ${(EDGE + 0.45).toFixed(2)}, far) * uLine;
          above *= 1. - out1 * .3;
          above = mix(above, vec3(.86, .84, .78), smoothstep(.16, .09, abs(far - ${(EDGE + 0.35).toFixed(2)})) * uLine * (.72 + g1.r * .4));
          vec3 below = texture2D(uUnder, vP * uUnderScale + uUnderMove).rgb * (.78 + g2.g * .45) * uDust;
          float shade = smoothstep(.3, .75, maskAt(vP + vec2(-.34, -.22))) + smoothstep(.2, .7, maskAt(vP + vec2(-.12, -.08)));
          below *= 1. - .3 * min(shade, 1.6);
          diffuseColor.rgb = mix(mix(below, uCut * (.5 + g1.r * .8), rim), above, top);`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          vec2 e = vec2(.22, 0.), slope = vec2(maskAt(vP + e.xy) - maskAt(vP - e.xy), maskAt(vP + e.yx) - maskAt(vP - e.yx)) * uThick * 2.;
          slope += (vec2(texture2D(uGrain, vP * .43 + vec2(.012, 0.)).r, texture2D(uGrain, vP * .43 + vec2(0., .012)).r) - g1.r) * mix(1.1, .8, top);
          float flat1 = min(dot(vP, vP) / (uBend * uBend), .97);
          normal = normalize((viewMatrix * vec4(normalize(vec3(vP.x / uBend - slope.x, sqrt(1. - flat1), vP.y / uBend - slope.y)), 0.)).xyz);`);
    };
    this.ground = new THREE.Mesh(g, material);
    this.ground.frustumCulled = false;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // Blades of grass in tufts. They stand only where the mask says there is ground, and duck in front of the roll.
    const blades = [], { fraction } = dice(5);
    for (let i = 0; i < 6; i++) {
      const a = fraction() * 6.28, x = Math.cos(i * 1.05) * 0.13 * fraction(), z = Math.sin(i * 1.05) * 0.13 * fraction(), w = 0.022 + fraction() * 0.014, h = 0.65 + fraction() * 0.5, lx = Math.cos(a) * 0.2, lz = Math.sin(a) * 0.2;
      const dx = Math.sin(a) * w, dz = -Math.cos(a) * w;
      blades.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx * 0.3 + dx * 0.7, h * 0.6, z + lz * 0.3 + dz * 0.7, x - dx, 0, z - dz, x + lx * 0.3 + dx * 0.7, h * 0.6, z + lz * 0.3 + dz * 0.7, x + lx, h, z + lz);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.BufferAttribute(new Float32Array(blades), 3));
    tuft.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(blades.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const straw = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    straw.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vTint; uniform sampler2D uTop; uniform float uHigh; uniform vec3 uBeam, uRoll, uTint;${GLSL}`)
        .replace('#include <begin_vertex>', `vec2 at = instanceMatrix[3].xz; float up = smoothstep(.45, .7, maskAt(at));
          vec3 transformed = position * vec3(1., uHigh * up, 1.);
          transformed.xz += vec2(sin(uTime * 1.5 + at.x * .5 + at.y * .35), cos(uTime * 1.1 + at.y * .6)) * position.y * position.y * .07 * up;
          transformed.xz *= up;
          float near = uRoll.z > 0. ? smoothstep(uRoll.z + .9, uRoll.z, distance(at, uRoll.xy)) : 0.; transformed.y *= 1. - near * .6;
          transformed.y += bendAt(at) + uThick * .9;
          float sunny = smoothstep(uBeam.z, uBeam.z * .72, distance(at, uBeam.xy)) * step(.1, uBeam.z);
          vTint = texture2D(uTop, at / ${SPAN.toFixed(1)} + .5).rgb * (.6 + position.y * .95) * uTint * mix(vec3(1.), vec3(1.8, 1.65, 1.15), sunny);`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;')
        // Both sides of a blade catch the light from above.
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    this.grass = new THREE.InstancedMesh(tuft, straw, 7000);
    this.grass.frustumCulled = false;
    this.grass.receiveShadow = true;
    this.thin = 1;
    this.scene.add(this.grass);
    // Pegs around the place.
    this.pegs = new THREE.InstancedMesh(join([part(ROD, 0xb08a5a, [0, 0.35, 0], [0.06, 0.8, 0.06]), part(LOW, 0xb0402f, [0, 0.76, 0], [0.09, 0.09, 0.09])]), SKIN, 36);
    this.pegs.castShadow = true;
    this.pegs.frustumCulled = false;
    this.scene.add(this.pegs);
    const star = new THREE.BufferGeometry(), spots = new Float32Array(900 * 3), chance = dice(8);
    for (let i = 0; i < 900; i++) {
      const y = chance.fraction() * 2 - 1, a = chance.fraction() * 6.28, r = Math.sqrt(1 - y * y);
      spots.set([Math.cos(a) * r * 700, y * 700, Math.sin(a) * r * 700], i * 3);
    }
    star.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    this.stars = new THREE.Points(star, new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
    this.scene.add(this.stars);
  }
  makeActors() {
    const { scene } = this, still = g => { const m = new THREE.Mesh(g, SKIN); m.castShadow = m.receiveShadow = true; return m; };
    this.rocket = new THREE.Group();
    this.rocket.add(still(rocketShape()));
    this.pile = Array.from({ length: 11 }, () => { const m = still(join(rug(0.27, 0.95))); this.rocket.add(m); return m; });
    const places = [[-1.35, 0, -0.32], [-1.35, 0, 0.24], [-1.35, 0, 0.8], [-1.35, 0.46, -0.04], [-1.35, 0.46, 0.52], [-1.35, 0.92, 0.24], [1.35, 0, -0.32], [1.35, 0, 0.24], [1.35, 0, 0.8], [1.35, 0.46, -0.04], [1.35, 0.46, 0.52]];
    this.pile.forEach((m, i) => m.position.set(...places[i]));
    scene.add(this.rocket);
    // The roll: a drum with a spiral on both ends, and whatever got rolled up with it.
    this.drum = new THREE.MeshLambertMaterial();
    this.ends = new THREE.MeshLambertMaterial();
    const tube = new THREE.CylinderGeometry(1, 1, 1, 28, 1, false).rotateZ(Math.PI / 2);
    this.makeRoll = () => {
      const group = new THREE.Group(), axle = new THREE.Group(), body = new THREE.Mesh(tube, [this.drum, this.ends, this.ends]);
      body.castShadow = body.receiveShadow = true;
      axle.add(body);
      group.add(axle);
      scene.add(group);
      return { group, axle, body, stuck: [], turn: 0, t: 1 };
    };
    this.roll = this.makeRoll();
    this.machine = new THREE.Mesh(BOX, SKIN);
    this.machine.castShadow = true;
    this.roll.group.add(this.machine);
    this.flying = Array.from({ length: 4 }, this.makeRoll);
    this.nextFly = 0;
    this.moles = new THREE.InstancedMesh(join([moleShape(), ...rug(0.2, 0.75, 0, 0.2, 0.62)]), SKIN, UPS.moles.most);
    this.moles.castShadow = true;
    this.moles.frustumCulled = false;
    scene.add(this.moles);
    this.hares = Array.from({ length: 3 }, (_, i) => { const m = still(hareShape()); m.position.set([1.1, -1, 0.5][i], 0, [1.2, 1.4, -1.5][i]); m.rotation.y = i * 0.8 - 0.6; this.rocket.add(m); return m; });
    this.find = new THREE.Mesh(BOX, SKIN);
    this.find.visible = false;
    this.findT = 0;
    scene.add(this.find);
    this.bits = new THREE.InstancedMesh(LOW, new THREE.MeshLambertMaterial(), BITS);
    this.bits.frustumCulled = false;
    this.bit = Array.from({ length: BITS }, () => ({ life: 0 }));
    this.nextBit = 0;
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, this.c.set(0xffffff));
    scene.add(this.bits);
    this.things = [];
    this.shapes = new Map();
    // The planet, as seen from the Moon.
    this.home = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshLambertMaterial({ fog: false }));
    this.home.scale.setScalar(26);
    scene.add(this.home);
  }

  // ---- a new place, or another game ----
  place(sim, zoom = false) {
    const { kind } = sim, look = LOOKS[kind];
    for (const t of [this.top, this.under, this.spiral]) t?.dispose();
    this.top = placePicture(sim.layout);
    this.under = underPicture(kind);
    this.look = look;
    const soil = this.under.clone();
    soil.repeat.set(4, 1);
    this.drum.map?.dispose();
    this.drum.map = soil;
    this.drum.needsUpdate = this.ends.needsUpdate = true;
    const mid = [[0x7f9a44], [0x8a9a48], [0x7c9a4a], [0x8a9a55], [0x90a060], [0x7a8a50], [0xb09a66], [0x3f6c9c]][kind][0], a = new THREE.Color(mid), b = new THREE.Color(look.cut), sRGB = c => { const h = c.getHex(); return [h >> 16, h >> 8 & 255, h & 255]; }, [ra, rb] = [sRGB(a), sRGB(b)];
    this.spiral = drawn(128, (x, y, o) => {
      const dx = x - 63.5, dy = y - 63.5, r = Math.hypot(dx, dy) / 64, s = (r * 4.5 - Math.atan2(dy, dx) / 6.2832 + 9) % 1, k = 0.8 + pick(FINE, x * 3, y * 3) * 0.4;
      set(o, ...(s < 0.36 ? ra : rb), k);
    });
    this.ends.map = this.spiral;
    const { fraction } = dice(sim.place + 3), { grass, o } = this;
    this.blades = look.blades;
    for (let i = 0, n = 0; n < look.blades; i++) {
      const r = Math.sqrt(fraction()) * (EDGE + 5), t = fraction() * 6.283, x = Math.cos(t) * r, z = Math.sin(t) * r;
      // None on water or stones. Outside, the picture is a mirror of the inside.
      const fold = v => (Math.abs(v) > HALF ? Math.sign(v) * (2 * HALF) - v : v);
      if (i < 40000 && sim.layout.tough(fold(x), fold(z)) > -0.012) continue;
      o.position.set(x, 0, z);
      o.quaternion.identity();
      o.scale.set(1.1, 0.7 + fraction() * 0.6, 1.1);
      o.updateMatrix();
      grass.setMatrixAt(n++, o.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
    for (const t of this.things) this.scene.remove(t.mesh), t.mesh.dispose();
    this.things = [];
    for (const k of new Set(sim.layout.things.map(t => t.kind))) {
      const list = sim.layout.things.map((t, i) => ({ ...t, i, show: 0 })).filter(t => t.kind === k), mesh = new THREE.InstancedMesh(this.shape(k), SKIN, list.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.things.push({ mesh, list });
    }
    this.machine.geometry = this.shape(`machine${kind}`, MACHINES[kind]);
    this.focus.x = this.focus.z = 0;
    this.zoom = zoom ? { t: 0, long: this.calm ? 0.8 : 3, from: 0.125, to: 1 } : null;
    this.near = zoom ? 0.125 : 1;
    if (!this.home.material.map) this.home.material.map = kind === 7 ? this.top.clone() : placePicture(new Layout(7), 256);
    this.view(sim, true);
  }
  shape(id, make = THINGS[id]) { return this.shapes.get(id) ?? this.shapes.set(id, make()).get(id); }
  // The planet or the Moon.
  view(sim, now = false) {
    const { uniforms: u, look } = this, { moon } = sim;
    this.onMoon = moon;
    u.uTop.value = this.top;
    u.uUnder.value = moon ? moonPicture() : this.under;
    u.uUnderScale.value = moon ? 1 / SPAN : sim.kind === 7 ? 0.09 : 0.2;
    u.uUnderMove.value = moon ? 0.5 : 0;
    u.uBend.value = this.bend = moon ? MOON_BEND : look.bend;
    u.uThick.value = look.thick;
    u.uCut.value.setHex(look.cut);
    u.uTint.value.set(...TINTS[sim.planet % TINTS.length]);
    // The Moon's own grey is in the picture already.
    u.uDust.value.set(moon && sim.planet ? FACES[sim.planet % FACES.length][0] : 0xffffff).multiplyScalar(moon && sim.planet ? 1.35 : 1);
    u.uLine.value = moon || sim.kind === 7 ? 0 : 1;
    u.uHigh.value = look.high;
    this.grass.count = Math.floor(look.blades * this.thin);
    const space = moon || sim.kind === 7;
    this.scene.background.setHex(space ? 0x03040a : look.haze);
    this.scene.fog.color.setHex(space ? 0x03040a : look.haze);
    this.stars.visible = space;
    this.home.visible = moon;
    this.sky.intensity = moon ? 0.75 : 1.5;
    this.sun.intensity = moon ? 3.7 : 3.1;
    this.sky.color.setHex(space ? 0xb9c6e0 : 0xcfe0ee);
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * 6.2832;
      this.stand(this.o, Math.cos(a) * (EDGE + 0.35), Math.sin(a) * (EDGE + 0.35), 0);
      this.o.scale.setScalar(moon || sim.kind > 5 ? 0 : 1);
      this.o.updateMatrix();
      this.pegs.setMatrixAt(i, this.o.matrix);
    }
    this.pegs.instanceMatrix.needsUpdate = true;
    this.focus.x = this.focus.z = 0;
    for (const f of this.flying) f.t = 1;
    for (const b of this.bit) b.life = 0;
    if (now) for (const t of this.things) for (const thing of t.list) thing.show = this.stays(sim, thing.c) ? 1 : 0;
    this.maskFrom(sim, true);
  }
  stays(sim, c) { return (sim.moon ? sim.site : sim.field)[c] === 1; }
  maskFrom(sim, now, dt = 0) {
    const { soft, mask } = this, grid = sim.moon ? sim.site : sim.field, d = mask.image.data, k = now ? 1 : 1 - Math.exp(-dt * 16);
    let changed = now;
    for (let c = 0; c < N * N; c++) {
      let want = grid[c];
      if (!INSIDE[c]) {
        const x = at(c % N), z = at(Math.floor(c / N)), r = Math.hypot(x, z), k = (EDGE - 0.5) / r;
        // The rim of the whole world goes along with the squares beside it.
        want = r > EDGE && sim.kind === 7 && !sim.moon ? grid[cellAt(x * k, z * k)] : (r > SPOT) === !sim.moon ? 1 : 0;
      }
      if (soft[c] === want) continue;
      soft[c] += (want - soft[c]) * k;
      if (Math.abs(want - soft[c]) < 0.01) soft[c] = want;
      d[c] = soft[c] * 255;
      changed = true;
    }
    if (now) for (let c = 0; c < N * N; c++) d[c] = soft[c] * 255;
    if (changed) mask.needsUpdate = true;
  }

  // ---- where things are ----
  height(x, z) {
    const d = Math.min(x * x + z * z, this.bend * this.bend * 0.998);
    return -d / (this.bend + Math.sqrt(this.bend * this.bend - d));
  }
  // Puts an object upright on the bent ground, facing `a`.
  stand(object, x, z, a, lift = 0) {
    const y = this.height(x, z);
    this.v.set(x, y + this.bend, z).normalize();
    object.quaternion.setFromUnitVectors(UP, this.v).multiply(this.q.setFromAxisAngle(UP, a));
    object.position.set(x + this.v.x * lift, y + this.v.y * lift, z + this.v.z * lift);
    return object;
  }
  // Where a point of the screen, from -1 to 1, meets the ground.
  hit(px, py) {
    const from = this.camera.position, d = this.w.set(px, py, 0.5).unproject(this.camera).sub(from).normalize();
    if (d.y > -0.02) d.y = -0.02;
    let x = 0, z = 0, y = this.height(this.focus.x, this.focus.z);
    for (let i = 0; i < 9; i++) {
      const t = (y - from.y) / d.y;
      x = from.x + d.x * t;
      z = from.z + d.z * t;
      const r = Math.hypot(x, z), most = EDGE + 6;
      if (r > most) x *= most / r, z *= most / r;
      y += (this.height(x, z) - y) * 0.7;
    }
    return { x, z };
  }
  // And the other way round, in pixels.
  spot(x, z, lift = 0) {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    this.v.set(x, this.height(x, z) + lift, z).project(this.camera);
    return { x: (this.v.x + 1) / 2 * w, y: (1 - this.v.y) / 2 * h };
  }
  pan(dx, dz) {
    this.focus.x += dx;
    this.focus.z += dz;
    this.fence();
  }
  fence() {
    const r = Math.hypot(this.focus.x, this.focus.z), most = EDGE - 4;
    if (r > most) this.focus.x *= most / r, this.focus.z *= most / r;
  }
  resize() {
    // Every pixel of ground costs a fair bit of work, so there is a limit to them.
    const { w, h } = fitView(this.renderer, this.camera);
    this.renderer.setPixelRatio(Math.min(this.sharp, Math.sqrt(2.6e6 / (w * h))));
    this.renderer.setSize(w, h, false);
  }
  // Lowers the quality step by step if the machine is slow.
  pace(dt) {
    this.slow = Math.max(0, this.slow + (dt > 1 / 38 ? dt : -dt * 0.5));
    if (this.slow < 2.5) return;
    this.slow = 0;
    if (this.sharp > 1.3) this.sharp = Math.max(1.3, this.sharp - 0.35), this.resize();
    else if (this.thin > 0.5) this.thin = 0.5, this.grass.count = Math.floor(this.look.blades * this.thin);
    else if (this.sharp > 1) this.sharp = 1, this.resize();
    else this.sun.castShadow = false;
  }

  // ---- effects ----
  burst(x, z, n, colors, { speed = 2, up = 2.6, size = 0.06, spread = 0.5, y = 0.2 } = {}) {
    for (let i = 0; i < n; i++) {
      const b = this.bit[this.nextBit], a = Math.random() * 6.28, s = Math.random() * speed, long = 0.45 + Math.random() * 0.4;
      Object.assign(b, { life: long, whole: long, x: x + (Math.random() - 0.5) * spread, y: this.height(x, z) + y, z: z + (Math.random() - 0.5) * spread, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.4 + Math.random() * 0.8), size: size * (0.6 + Math.random() * 0.9) });
      this.bits.setColorAt(this.nextBit, this.c.setHex(colors[Math.floor(Math.random() * colors.length)]));
      this.nextBit = (this.nextBit + 1) % BITS;
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  happen(e, sim) {
    const { cut } = this.look, gold = [0xf0c64a, 0xffe9a8, 0xf0a52a];
    if (e.type === 'peel' && Math.random() < 0.8) this.burst(e.x, e.z, e.sunny ? 4 : 3, e.sunny ? gold : [cut, cut, 0x6f8a3c], { spread: sim.width * 0.9 });
    if (e.type === 'laid' && !e.all && Math.random() < 0.6) this.burst(e.x, e.z, 3, [0xb9b5ac, 0x8e8b84, 0x8fae52], { spread: sim.laying * 0.9, up: 1.6 });
    if (e.type === 'thing') this.burst(e.x, e.z, 7, [0xffffff, 0xf0c64a, cut], { up: 4 });
    if (e.type === 'find') {
      this.find.geometry = this.shape(FINDS[e.id].id, () => join(FOUND[FINDS[e.id].id]()));
      Object.assign(this, { findT: 2.6, findAt: [e.x, e.z] });
      this.burst(e.x, e.z, 24, gold, { up: 6, speed: 3.5, size: 0.09 });
    }
    if (e.type === 'roll') {
      const f = this.flying[this.nextFly];
      this.nextFly = (this.nextFly + 1) % this.flying.length;
      Object.assign(f, { t: 0, from: [e.x, e.z], a: e.a ?? 0, r: this.radius(e.cells, sim.width), w: sim.width });
      this.stick(f, e.things, sim);
      this.stick(this.roll, [], sim);
      if (e.perfect) this.burst(e.x, e.z, 18, gold, { up: 5, speed: 3, size: 0.08 });
    }
    if (e.type === 'thing') this.stick(this.roll, sim.stroke && !sim.moon ? [...sim.stroke.things, e.i] : [], sim);
    if (e.type === 'done') for (let i = 0; i < 6; i++) this.burst((Math.random() - 0.5) * 9 + this.focus.x, (Math.random() - 0.5) * 9 + this.focus.z, 20, [0xf0c64a, 0xb0483e, 0x6f9ab4, 0xffffff, 0x7d9a45], { up: 9, speed: 4, size: 0.12 });
  }
  // What stood on the ground now sticks out of the roll.
  stick(roll, things, sim) {
    for (const m of roll.stuck) roll.axle.remove(m);
    roll.stuck = things.slice(-5).map((i, n) => {
      const thing = sim.layout.things[i], m = new THREE.Mesh(this.shape(thing.kind), SKIN), a = n * 2.4 + 1;
      m.castShadow = true;
      Object.assign(m.userData, { a, x: ((n * 0.37 + 0.3) % 1 - 0.5) * 0.7 });
      m.scale.setScalar(0.62);
      roll.axle.add(m);
      return m;
    });
  }
  radius(cells, width) { return Math.sqrt(0.035 + cells * SQUARE / width * 0.11); }
  shapeRoll(roll, r, w) {
    roll.body.scale.set(w, r, r);
    roll.axle.position.y = r;
    roll.axle.rotation.x = roll.turn;
    for (const m of roll.stuck) {
      const { a, x } = m.userData;
      m.position.set(x * w, Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      m.rotation.set(a, 0, 0);
    }
  }
  // The camera moves out until all of a finished place is in view.
  zoomOut() { this.zoom = { t: 0, long: this.calm ? 0.4 : 2.4, from: 1, to: 3, home: true }; }

  // ---- every frame ----
  draw(sim, dt) {
    const { camera, focus, o } = this, { stroke } = sim, u = this.uniforms;
    this.time += dt;
    u.uTime.value = this.calm ? 0 : this.time;
    if (sim.moon !== this.onMoon) this.view(sim, true);
    this.maskFrom(sim, false, dt);
    u.uBeam.value.set(sim.beam.x, sim.beam.z, sim.moon ? 0 : sim.beam.r);
    if (this.zoom) {
      const z = this.zoom, k = smooth(0, 1, (z.t += dt) / z.long);
      this.near = z.from * (z.to / z.from) ** k;
      if (z.home) focus.x *= Math.exp(-dt * 2.5), focus.z *= Math.exp(-dt * 2.5);
      if (z.t >= z.long && z.to === 1) this.zoom = null;
    }
    // Follows the roll, so a finger held near the edge keeps going.
    if (stroke) {
      const k = 1 - Math.exp(-dt * 1.7), a = stroke.a ?? 0, ahead = stroke.a === null ? 0 : 1.5;
      focus.x += (stroke.x + Math.sin(a) * ahead - focus.x) * k;
      focus.z += (stroke.z + Math.cos(a) * ahead - focus.z) * k;
      this.fence();
    }
    const aspect = camera.aspect, wide = 13.5 + sim.width * 1.8, far = wide / (2 * Math.tan(camera.fov * Math.PI / 360)) / Math.min(1, aspect * 0.95) * this.near;
    this.far = far;
    // On the far side of a round place it looks down more steeply, or it would see only the rim.
    const y = this.height(focus.x, focus.z), tilt = Math.min(1.45, TILT + 0.8 * Math.asin(Math.max(0, -focus.z) / this.bend));
    camera.position.set(focus.x, y + Math.sin(tilt) * far, focus.z + Math.cos(tilt) * far);
    camera.lookAt(focus.x, y, focus.z);
    camera.near = Math.max(0.1, far * 0.05);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const space = sim.moon || sim.kind === 7;
    this.scene.fog.near = space ? 900 : far * 1.15;
    this.scene.fog.far = space ? 1000 : far * 3.6;
    this.home.position.set(focus.x * 0.6 - far * 0.45, y - far * 0.75, focus.z - far * 0.6 - 95);
    this.home.rotation.set(0.7, this.time * 0.03, 0);
    this.stars.position.copy(camera.position);
    this.sun.target.position.set(focus.x, y, focus.z);
    this.sun.position.set(focus.x - 13, y + 20, focus.z - 8);
    const s = this.sun.shadow.camera, reach = Math.min(22, wide * 0.62 / Math.min(1, aspect) * Math.min(1, this.near * 1.5));
    if (s.right !== reach) Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 }).updateProjectionMatrix();

    // Things on the ground pop up on the Moon, and are gone here once rolled up.
    for (const { mesh, list } of this.things) {
      list.forEach((t, i) => {
        const want = this.stays(sim, t.c) ? 1 : 0;
        t.show = want ? Math.min(1, t.show + dt * 3.5) : 0;
        const k = t.show, bounce = k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.45) : 1;
        this.stand(o, t.x, t.z, t.turn, this.look.thick);
        o.scale.setScalar(Math.max(0.0001, t.size * bounce * 1.25));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.drawRoll(sim, dt);
    // The rocket in the middle, with a roll beside it for each one loaded.
    const { rocket } = this, grow = smooth(0.3, 0.9, this.near);
    this.stand(rocket, 0, 0, 0.35, sim.moon ? this.look.thick : 0);
    rocket.scale.setScalar(Math.max(0.001, grow * 1.05));
    const rolls = sim.load.cells / sim.rollCells;
    this.pile.forEach((m, i) => { m.visible = i < Math.ceil(rolls - 0.05); });
    this.hares.forEach((m, i) => { m.visible = sim.moon && sim.ups.hares > 0; m.position.y = this.calm ? 0 : Math.abs(Math.sin(this.time * 4 + i * 2)) * 0.22; });
    const { moles } = this;
    moles.count = sim.moon ? 0 : sim.moles.length;
    for (let i = 0; i < moles.count; i++) {
      const m = sim.moles[i], hop = m.busy ? Math.abs(Math.sin(this.time * 9 + i)) * 0.05 : Math.abs(Math.sin(this.time * 5 + i)) * 0.25;
      this.stand(o, m.x, m.z, m.busy ? m.a : this.time + i, (this.calm ? 0 : hop) + this.look.thick * 0.4);
      o.scale.setScalar(1.15 * grow + 0.001);
      o.updateMatrix();
      moles.setMatrixAt(i, o.matrix);
    }
    moles.instanceMatrix.needsUpdate = true;
    if (this.findT > 0) {
      this.findT -= dt;
      const t = 2.6 - this.findT;
      this.stand(this.find, ...this.findAt, t * 2.2, 0.4 + smooth(0, 0.6, t) * 1.8);
      this.find.scale.setScalar(1.9 * smooth(0, 0.3, t) * smooth(0, 0.35, this.findT) + 0.001);
    }
    this.find.visible = this.findT > 0;
    this.bit.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= 9 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      }
      o.position.set(b.x ?? 0, b.y ?? 0, b.z ?? 0);
      o.quaternion.identity();
      o.scale.setScalar(b.life > 0 ? b.size * Math.min(1, b.life / b.whole * 2) : 0.00001);
      o.updateMatrix();
      this.bits.setMatrixAt(i, o.matrix);
    });
    this.bits.instanceMatrix.needsUpdate = true;
    this.renderer.render(this.scene, camera);
  }
  drawRoll(sim, dt) {
    const { roll } = this, s = sim.stroke;
    roll.group.visible = !!s;
    this.uniforms.uRoll.value.z = -1;
    if (s) {
      const w = sim.moon ? sim.laying : sim.width, r = this.radius(sim.moon ? Math.min(sim.load.cells, 320) : s.cells, sim.moon ? w * 0.8 : w);
      const moved = s.moved - (roll.last ?? 0);
      roll.last = s.moved;
      // It turns the other way when it is laid out.
      if (moved > 0) roll.turn += moved / r;
      roll.shown = (roll.shown ?? r) + (r - (roll.shown ?? r)) * (1 - Math.exp(-dt * 14));
      this.stand(roll.group, s.x, s.z, s.a ?? Math.PI, sim.moon ? 0.02 : this.look.thick * 0.35);
      this.shapeRoll(roll, roll.shown, w);
      this.machine.position.set(0, roll.shown * 0.55 - 0.1, -roll.shown * 0.75);
      const busy = moved > 0 && !this.calm ? Math.sin(this.time * 34) * 0.02 : 0;
      this.machine.scale.setScalar(Math.max(1, w / 2.1) * 1.05);
      this.machine.position.y += busy;
      this.uniforms.uRoll.value.set(s.x + Math.sin(s.a ?? 0) * 0.4, s.z + Math.cos(s.a ?? 0) * 0.4, w * 0.5);
    } else roll.last = 0, roll.shown = undefined;
    for (const f of this.flying) {
      f.group.visible = f.t < 1;
      if (f.t >= 1) continue;
      f.t = Math.min(1, f.t + dt * 1.7);
      const k = f.t * f.t * (3 - 2 * f.t), [x, z] = f.from, small = 1 - k * 0.6;
      f.turn += dt * 9;
      this.stand(f.group, x * (1 - k), z * (1 - k), f.a + k * 5, Math.sin(f.t * Math.PI) * 4.2);
      f.group.scale.setScalar(small);
      this.shapeRoll(f, f.r, f.w);
    }
  }
}

// Small pictures of models for buttons, drawn once each by a renderer that is then thrown away.
function pictures(makers, size = 144) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100), sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.position.set(2, 5, 4);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.8));
  const mesh = new THREE.Mesh(BOX, SKIN), mid = new THREE.Vector3(), out = {};
  scene.add(mesh);
  for (const [id, make] of Object.entries(makers)) {
    const g = mesh.geometry = make();
    g.computeBoundingSphere();
    mid.copy(g.boundingSphere.center);
    const far = g.boundingSphere.radius * 4.7;
    camera.position.set(mid.x + far * 0.45, mid.y + far * 0.4, mid.z + far * 0.8);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL();
    g.dispose();
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
