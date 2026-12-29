// The 3D picture (`World`). It reads a Sim and never changes it.
// Each player has a camera of their own, and their arrow is on a layer that only that camera sees.

const LIFT = 0.34; // How high a full layer of dust stands.
const DEEP = 1.7; // The dust that 255 stands for in the dust attribute.
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const SUITS = [0xff5a43, 0x1fa8a0];
const KINDS = { bin: 0xffd23f, star: 0xff8ae2, chest: 0xff5a8a, dust: 0x8fe3ff };

// Dust is drawn over a surface that differs from moon to moon.
const moonMaterial = def => new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 }, uLight: { value: new THREE.Vector3(0, 1, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) },
    uR: { value: def.r ?? 8 }, uLook: { value: def.look },
    uA: { value: new THREE.Color(def.colors[0]) }, uB: { value: new THREE.Color(def.colors[1]) }, uC: { value: new THREE.Color(def.colors[2]) },
  },
  vertexShader: `
    attribute float dust;
    uniform float uR;
    varying float vDust; varying vec3 vDir; varying vec3 vNormal2; varying vec3 vWorld;
    void main() {
      vDust = dust * ${DEEP.toFixed(2)};
      vDir = normalize(position);
      vNormal2 = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position + vDir * ${LIFT} * smoothstep(0.0, 1.4, vDust) * 1.25, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform float uTime, uR; uniform int uLook; uniform vec3 uA, uB, uC, uLight, uUp;
    varying float vDust; varying vec3 vDir; varying vec3 vNormal2; varying vec3 vWorld;
    vec3 hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(hash3(i).x, hash3(i + vec3(1,0,0)).x, f.x), mix(hash3(i + vec3(0,1,0)).x, hash3(i + vec3(1,1,0)).x, f.x), f.y),
                 mix(mix(hash3(i + vec3(0,0,1)).x, hash3(i + vec3(1,0,1)).x, f.x), mix(hash3(i + vec3(0,1,1)).x, hash3(i + vec3(1,1,1)).x, f.x), f.y), f.z);
    }
    // The distance to the nearest scattered point, to the second nearest, and a number for the point.
    vec3 spots(vec3 p) {
      vec3 b = floor(p), o = vec3(9.);
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
        vec3 c = b + vec3(x, y, z), h = hash3(c + 50.);
        float d = distance(p, c + .15 + h * .7);
        if (d < o.x) o = vec3(d, o.x, h.y); else if (d < o.y) o.y = d;
      }
      return o;
    }
    float shine = 0.;
    vec3 under(vec3 d) {
      vec3 p = d * uR; float lon = atan(d.z, d.x) / 6.28318, lat = asin(clamp(d.y, -1., 1.)) / 3.14159 + .5;
      if (uLook == 0) {
        vec3 c = mix(uA, uC, noise(p * 1.6) * .7); c *= .88 + .2 * noise(p * 7.);
        vec3 s = spots(p * .62); return mix(uB * (1. + .9 * smoothstep(.2, .0, s.x)), c, smoothstep(.3, .34, s.x + (noise(p * 3.) - .5) * .1));
      }
      if (uLook == 1) {
        vec3 s = spots(p * .5); float r = .16 + s.z * .22;
        vec3 c = mix(uA, uC, noise(p) * .6); c = mix(uC, c, smoothstep(r + .02, r + .07, s.x));
        return mix(uB * (.75 + s.x), c, smoothstep(r - .015, r + .015, s.x));
      }
      if (uLook == 2) {
        float w = sin(lon * 6.28318 * floor(uR * .8 + 2.) + (noise(p * 1.4) - .5) * 3.2);
        shine = .35; return mix(uB, mix(uA, uC, smoothstep(.45, 1., w) * .7), smoothstep(-.3, .05, w));
      }
      if (uLook == 3) {
        float k = floor(mod(lon * 6. + 6., 6.)); shine = .5;
        if (abs(d.y) > .955) return vec3(1.);
        return mod(k, 2.) > .5 ? vec3(.95) : (k < 1. ? uA : k < 3. ? uC : mix(uA, vec3(1., .75, .05), step(.5, uB.g)));
      }
      if (uLook == 4) {
        vec3 s = spots(p * .55); shine = 1.;
        vec3 c = mix(uA, s.z > .5 ? uB : uC, abs(s.z - .5) * 1.7);
        return mix(vec3(1.), c * (.65 + .6 * fract(s.z * 7.)), smoothstep(.02, .07, s.y - s.x));
      }
      if (uLook == 5) {
        float z = lat * floor(uR * .9 + 3.) + abs(fract(lon * 16.) - .5) * .7, k = mod(floor(z), 4.); shine = .3;
        vec3 c = k < 1. ? uA : k < 2. ? uB : k < 3. ? uC : vec3(1.);
        return mix(vec3(1.), c, smoothstep(.04, .07, min(fract(z), 1. - fract(z))));
      }
      float rows = floor(uR * 2.6), row = floor(lat * rows), ring = max(4., floor(sin((row + .5) / rows * 3.14159) * rows * 2.));
      vec2 cell = vec2(floor((lon + .5) * ring), row), f = vec2(fract((lon + .5) * ring), fract(lat * rows));
      vec3 h = hash3(vec3(cell, 3.)); shine = 1.;
      float on = .5 + .5 * sin(uTime * (1. + h.x * 2.) + h.y * 30.);
      vec3 c = mix(uA * (.45 + h.z * .6), h.x > .5 ? uB : uC, pow(on, 6.) * .9);
      float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); return mix(vec3(.12, .1, .25), c, smoothstep(.03, .08, e));
    }
    void main() {
      vec3 p = vDir * uR; float grain = noise(p * 5.), soft = noise(p * .9);
      float h = vDust + (grain - .5) * .16, on = smoothstep(.13, .24, h);
      // The dust's own bumps and edges tilt the light.
      vec3 n = normalize(vNormal2), dx = dFdx(vWorld), dy = dFdy(vWorld);
      float hh = (smoothstep(.0, .9, vDust) * .5 + grain * .07 * on);
      vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
      vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2);
      n = normalize(abs(det) * n - g * .8);
      vec3 c = vec3(0.);
      if (on < 1.) c = under(vDir);
      vec3 dusty = mix(vec3(.27, .24, .43), vec3(.50, .45, .68), soft * .75 + grain * .25);
      c = mix(c, dusty, on); shine *= 1. - on;
      c *= mix(1., .72, smoothstep(.02, .13, h) * (1. - on));
      float lit = max(0., dot(n, uLight));
      vec3 view = normalize(cameraPosition - vWorld);
      float spec = pow(max(0., dot(n, normalize(uLight + view))), 40.) * shine;
      float rim = pow(1. - max(0., dot(normalize(vNormal2), view)), 3.);
      c = c * (.42 + .16 * dot(n, uUp) + .78 * lit) + spec * .6 + rim * vec3(.22, .2, .5) * .5;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x17123a);
    this.renderer.autoClear = false;
    this.scene = new THREE.Scene();
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8577c9, 1.7);
    this.sun = new THREE.DirectionalLight(0xfff4dd, 2.2);
    this.scene.add(this.hemi, this.sun);
    this.cameras = [0, 1].map(i => {
      const c = new THREE.PerspectiveCamera(46, 1, 0.3, 400);
      c.layers.enable(i + 1);
      return c;
    });
    this.sky();
    this.far = [0, 0];
    this.back = 0; // From 0, following the bunnies, to 1, showing the whole moon.
    this.spin = 0;
    this.time = 0;
    this.sharp = 2;
    this.slow = 0;
    this.players = [];
    this.kits = [];
    this.balls = new Map();
    this.chests = [];
    this.bins = [];
    this.star = starModel();
    this.beam = put(this.scene, new THREE.CylinderGeometry(0.25, 0.7, 9, 12, 1, true), paint(0xfff0a0, { glow: 1, clear: 0.28 }));
    this.scene.add(this.star);
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555066 }), 300);
    this.bits.frustumCulled = false;
    this.bit = Array.from({ length: 300 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0, whole: 1 }));
    for (let i = 0; i < 300; i++) this.bits.setColorAt(i, new THREE.Color(0xffffff));
    this.nextBit = 0;
    this.scene.add(this.bits);
    this.m = new THREE.Matrix4();
    this.shade = new THREE.MeshBasicMaterial({ color: 0x1a1038, transparent: true, opacity: 0.35, depthWrite: false });
  }
  sky() {
    const at = new Float32Array(2100);
    for (let i = 0; i < 700; i++) at.set(anywhere(Math.random).map(v => v * 190), i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    this.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6d8, size: 2.4, sizeAttenuation: false })));
    for (const [d, r, sea, land] of [[[0.4, 0.35, -0.85], 16, 0x3aa0ff, 0x59d87a], [[-0.8, -0.3, 0.5], 9, 0xff9e6b, 0xffc79a]]) {
      const earth = group(this.scene, unit(d).map(v => v * 120), [r]);
      put(earth, BALL, paint(sea, { glow: 0.35 }));
      for (let i = 0; i < 9; i++) put(earth, BALL, paint(land, { glow: 0.3 }), unit([Math.sin(i * 2.4), Math.sin(i * 1.7) * 0.9, Math.cos(i * 2.4)]).map(v => v * 0.72), [0.34, 0.26, 0.32]);
    }
  }
  setMoon(sim) {
    const { moon } = sim;
    if (this.ball) {
      this.scene.remove(this.ball);
      this.ball.geometry.dispose();
      this.ball.material.dispose();
    }
    const g = new THREE.BufferGeometry(), at = new Float32Array(moon.points);
    for (let i = 0; i < moon.count; i++) for (let k = 0; k < 3; k++) at[i * 3 + k] *= moon.r + moon.ground[i];
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(moon.index3), 1));
    g.computeVertexNormals();
    this.dust = new THREE.BufferAttribute(new Uint8Array(moon.count), 1, true);
    this.dust.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('dust', this.dust);
    this.ball = new THREE.Mesh(g, moonMaterial(moon));
    this.ball.frustumCulled = false;
    this.scene.add(this.ball);
    moon.fresh = true;

    for (const b of [...this.bins, ...this.chests]) this.scene.remove(b);
    this.bins = moon.binAt.map((b, i) => {
      const m = i ? binModel() : rocketModel();
      put(m, RING, paint(0xffd23f, { glow: 0.7 }), [0, 0.08, 0], [2.1, 2.1, 1], [Math.PI / 2, 0, 0]);
      this.scene.add(m);
      this.stand(m, moon, b, along([0.3, 0.2, 1], b));
      return m;
    });
    this.chests = sim.chests.map(c => {
      const m = chestModel();
      m.visible = false;
      this.scene.add(m);
      this.stand(m, moon, c.at, along([0.3, 0.2, 1], c.at));
      m.userData.size = 0;
      return m;
    });
    for (const k of this.kits) this.scene.remove(k.group);
    this.kits = [];
    for (const b of this.balls.values()) this.scene.remove(b.group);
    this.balls.clear();
    this.back = 0;
  }
  // Puts an object on the ground, facing along `f`.
  stand(object, moon, at, f, up = 0) {
    const y = V(at), z = V(f), x = y.clone().cross(z);
    object.position.copy(y).multiplyScalar(moon.r + moon.height(at) + up);
    object.quaternion.setFromRotationMatrix(this.m.makeBasis(x, y, z));
  }
  dress(sim) {
    for (const p of this.players) this.scene.remove(p.group, p.shadow, p.arrow);
    this.players = sim.players.map((_, i) => {
      const { fur, hat } = sim.looks[i];
      const g = group(this.scene), rider = bunnyModel(FURS[fur], SUITS[i], hat), sack = sackModel();
      g.add(rider.group);
      rider.body.add(sack);
      sack.position.set(0, 0.62, -0.42);
      const shadow = put(this.scene, new THREE.CircleGeometry(1, 20), this.shade);
      shadow.renderOrder = 1;
      const arrow = group(this.scene);
      const own = new THREE.MeshBasicMaterial({ color: 0xffffff });
      put(arrow, SPIKE, own, [0, 0, 0.35], [0.42, 0.6, 0.12], [Math.PI / 2, 0, 0]);
      put(arrow, BOX, own, [0, 0, -0.15], [0.3, 0.1, 0.5]);
      arrow.traverse(o => o.layers.set(i + 1));
      return { group: g, rider, sack, shadow, arrow, own, level: -1, step: 0, seen: null, look: 0, fat: 0 };
    });
  }
  resize(w, h, two) {
    this.size = { w, h, two };
    const most = Math.sqrt(3.2e6 / (w * h));
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.sharp, most));
    this.renderer.setSize(w, h, false);
  }
  // Draws less sharply on a machine that cannot keep up.
  pace(dt) {
    if (dt > 0.07) return; // The page is in the background, or something else held it up.
    this.slow = this.slow * 0.98 + dt * 0.02;
    if (this.slow > 0.024 && this.sharp > 1 && this.time > 4) {
      this.sharp -= 0.5;
      this.slow = 0;
      this.resize(this.size.w, this.size.h, this.size.two);
    }
  }
  puff(at, n, { color = 0xcfc6ea, speed = 2, size = 0.14, life = 0.6, up = 2, spread = 0.4 } = {}) {
    const y = V(at).normalize(), c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const id = (this.nextBit = (this.nextBit + 1) % this.bit.length), b = this.bit[id];
      b.p.copy(V(at)).add(V(anywhere(Math.random)).multiplyScalar(spread));
      b.v.copy(V(anywhere(Math.random))).multiplyScalar(speed * (0.4 + Math.random() * 0.6)).addScaledVector(y, up);
      b.life = b.whole = life * (0.7 + Math.random() * 0.6);
      b.size = size * (0.6 + Math.random() * 0.8);
      this.bits.setColorAt(id, c);
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  spot(moon, at, up = 0.4) { return mix(at, moon.r + moon.height(at) + up, at, 0); }

  hopAlong(b, dt, moving, pace) {
    b.step = (b.step ?? 0) + dt * pace;
    const s = Math.sin(b.step * 9), swing = moving ? 1 : 0;
    b.body.position.y = moving ? Math.abs(s) * 0.13 : Math.sin(this.time * 3) * 0.015;
    b.body.rotation.z = moving ? s * 0.07 : 0;
    b.feet.forEach((f, i) => { f.position.z = 0.08 + (i ? 1 : -1) * s * 0.16 * swing; });
    b.ears.forEach((e, i) => { e.rotation.x = -0.12 - (moving ? 0.35 + s * 0.12 : Math.sin(this.time * 2 + i) * 0.05); });
    if (b.spin) b.spin.rotation.y += dt * (moving ? 20 : 3);
  }
  update(sim, dt) {
    const { moon } = sim;
    this.time += dt;
    if (moon.fresh) {
      const a = this.dust.array;
      for (let i = 0; i < moon.count; i++) a[i] = Math.min(255, moon.dust[i] * (255 / DEEP));
      this.dust.needsUpdate = true;
      moon.fresh = false;
    }
    this.ball.material.uniforms.uTime.value = this.time;
    this.back += ((sim.blow ? 1 : 0) - this.back) * Math.min(1, dt * 1.6);
    if (sim.blow) this.spin += dt * 0.35;
    else this.spin = 0;

    sim.players.forEach((p, i) => {
      const o = this.players[i];
      if (o.level !== sim.ups.tool) {
        if (o.tool) o.group.remove(o.tool.group);
        o.level = sim.ups.tool;
        o.tool = toolModel(o.level);
        o.group.add(o.tool.group);
      }
      const { tool, rider } = o, moving = p.go > 0 && p.z <= 0;
      this.stand(o.group, moon, p.at, p.f, p.z);
      if (tool.seat) rider.group.position.set(0, tool.seat[0], tool.seat[1]);
      this.hopAlong({ ...rider, step: o.step }, dt, moving && !tool.seat, 1.2);
      o.step += dt * 1.2;
      for (const s of tool.spin) s.rotation.x += dt * (moving ? 9 : 1.5);
      if (tool.blades) tool.blades.rotation.y += dt * 16;
      if (!tool.seat && moving) tool.group.rotation.y = Math.sin(o.step * 9) * 0.12;
      const wide = sim.zooming ? 1.4 : 1;
      tool.group.scale.x += (wide - tool.group.scale.x) * Math.min(1, dt * 8);
      const fill = 0.25 + (p.bag / sim.room) * 0.95;
      o.fat += (fill - o.fat) * Math.min(1, dt * 8);
      o.sack.scale.setScalar(o.fat * (p.wasFull ? 1 + Math.sin(this.time * 9) * 0.05 : 1));

      this.stand(o.shadow, moon, p.at, p.f, 0.06 + LIFT * Math.min(1, moon.depth(p.at, 0.4)));
      o.shadow.rotateX(-Math.PI / 2);
      o.shadow.scale.setScalar((tool.seat ? 1.1 : 0.45) / (1 + p.z * 0.4));
      if (p.sweeping > 0.5 && Math.random() < dt * 28) {
        const f = sim.brush(p, sim.tool.wide * 0.9), side = cross(p.at, p.f);
        this.puff(this.spot(moon, unit(mix(f, 1, side, ((Math.random() * 2 - 1) * sim.wide) / moon.r)), 0.3), 1, { speed: 0.8, up: 1.6, size: 0.17 });
      }
      if (sim.zooming && Math.random() < dt * 40) this.puff(this.spot(moon, p.at, 0.6), 1, { color: [0xff8ae2, 0xffd23f, 0x4df0ff][Math.floor(Math.random() * 3)], speed: 1, up: 1, size: 0.12, life: 0.8 });

      // Looking for the nearest dust means looking at every cell, so not in every frame.
      if ((o.look -= dt) <= 0) {
        o.look = 0.25;
        o.seen = sim.guide(i);
      }
      o.arrow.visible = !!o.seen && this.back < 0.1;
      if (o.arrow.visible) {
        const d = along(mix(o.seen.at, 1, p.at, -1), p.at), far = 1.7 + sim.tool.wide * 0.6 + Math.sin(this.time * 7) * 0.12;
        const at = unit(mix(p.at, 1, d, far / moon.r));
        this.stand(o.arrow, moon, at, along(d, at), 1.1);
        o.own.color.set(KINDS[o.seen.kind]);
      }
    });

    while (this.kits.length < sim.kits.length) {
      const k = kitModel(this.kits.length);
      k.group.scale.setScalar(0.72);
      this.scene.add(k.group);
      this.kits.push(k);
    }
    sim.kits.forEach((k, i) => {
      const o = this.kits[i];
      this.stand(o.group, moon, k.at, k.f);
      this.hopAlong(o, dt, !!k.to, 1.1);
      if (k.sweeping > 0.4 && Math.random() < dt * 9) this.puff(this.spot(moon, sim.brush(k, 0.6), 0.3), 1, { speed: 0.6, up: 1.3 });
    });

    for (const [b, o] of this.balls) if (!sim.balls.includes(b)) {
      this.scene.remove(o.group);
      this.balls.delete(b);
    }
    for (const b of sim.balls) {
      if (!this.balls.has(b)) {
        const o = ballModel();
        this.scene.add(o.group);
        this.balls.set(b, o);
      }
      const o = this.balls.get(b);
      this.stand(o.group, moon, b.at, b.f, 0.15 + Math.abs(Math.sin(this.time * (b.scared ? 14 : 5))) * (b.scared ? 0.35 : 0.12));
      o.body.rotation.z = Math.sin(this.time * (b.scared ? 20 : 3)) * 0.12;
    }

    sim.chests.forEach((c, i) => {
      const o = this.chests[i];
      o.visible = c.seen && !c.found;
      if (o.visible) {
        o.userData.size = Math.min(1, o.userData.size + dt * 2.5);
        o.scale.setScalar(o.userData.size * (1 + Math.sin(this.time * 6) * 0.05));
      }
    });
    this.bins.forEach(b => { const s = b.getObjectByName('sign'); if (s) s.rotation.y = this.time * 1.5; });

    const s = sim.star;
    this.star.visible = !!s;
    this.beam.visible = !!s && s.fall <= 0;
    if (s) {
      const f = along([0.2, 1, 0.3], s.at), fall = Math.max(0, s.fall);
      this.stand(this.star, moon, s.at, f, 1 + fall * 14 + Math.sin(this.time * 4) * 0.12);
      this.star.rotateY(this.time * 2.5);
      this.star.scale.setScalar(s.left < 5 && fall <= 0 ? 0.6 + Math.abs(Math.sin(this.time * 6)) * 0.5 : 1.15);
      this.stand(this.beam, moon, s.at, f, 4.5);
      if (fall > 0) this.puff(this.star.position.toArray(), 1, { color: 0xffe27a, speed: 0.8, up: 0.5, size: 0.22, life: 0.7 });
    }

    for (let i = 0; i < this.bit.length; i++) {
      const b = this.bit[i];
      if (b.life > 0) {
        b.life -= dt;
        b.v.addScaledVector(b.p, (-4 * dt) / b.p.length());
        b.p.addScaledVector(b.v, dt);
      }
      const size = Math.max(0, b.life / b.whole) * b.size;
      this.m.makeScale(size, size, size).setPosition(b.p);
      this.bits.setMatrixAt(i, this.m);
    }
    this.bits.instanceMatrix.needsUpdate = true;
  }

  aim(sim, i, w, h, dt) {
    const { moon } = sim, p = sim.players[i], c = this.cameras[i], aspect = w / h;
    // An upright view is narrow, so it stands further back.
    const want = (6.6 + sim.tool.wide * 2.6) * (aspect < 1 ? Math.min(1.45, 1 / Math.sqrt(aspect)) : 1);
    this.far[i] += (want - this.far[i]) * (this.far[i] ? Math.min(1, dt * 3) : 1);
    const far = this.far[i], up = V(p.at), ahead = V(p.cam), ground = moon.r;
    const near = up.clone().multiplyScalar(ground + far * 0.86).addScaledVector(ahead, -far * 0.62);
    const look = up.clone().multiplyScalar(ground + 0.4).addScaledVector(ahead, far * 0.1);
    if (this.back > 0.002) {
      const e = this.back * this.back * (3 - 2 * this.back), out = moon.r * (3.1 * Math.max(1, 0.95 / aspect));
      const side = V(cross(p.cam, p.at)), a = this.spin;
      const whole = up.clone().multiplyScalar(Math.cos(a) * 0.8).addScaledVector(side, Math.sin(a) * 0.8).addScaledVector(ahead, -0.6).multiplyScalar(out);
      near.lerp(whole, e);
      if (near.length() < moon.r * 1.3) near.setLength(moon.r * 1.3);
      look.lerp(new THREE.Vector3(), e);
    }
    c.up.copy(ahead).addScaledVector(up, 0.3).normalize();
    c.position.copy(near);
    c.lookAt(look);
    c.aspect = aspect;
    c.updateProjectionMatrix();
    // Daylight goes along with the view, so nobody sweeps in the dark.
    const top = near.clone().normalize();
    const light = top.clone().addScaledVector(V(cross(p.cam, p.at)), 0.65).addScaledVector(ahead, 0.45).normalize();
    this.sun.position.copy(light);
    this.hemi.position.copy(top);
    this.ball.material.uniforms.uLight.value.copy(light);
    this.ball.material.uniforms.uUp.value.copy(top);
    return c;
  }
  draw(sim, dt) {
    const { w, h, two } = this.size, r = this.renderer;
    r.setScissorTest(false);
    r.setViewport(0, 0, w, h);
    r.clear();
    const wide = w > h;
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const vw = two && wide ? w / 2 : w, vh = two && !wide ? h / 2 : h;
      const x = wide ? i * vw : 0, y = two && !wide ? (1 - i) * vh : 0;
      r.setViewport(x, y, vw, vh);
      r.setScissor(x, y, vw, vh);
      r.setScissorTest(true);
      r.render(this.scene, this.aim(sim, i, vw, vh, dt));
    }
  }
}

// Small pictures of models, for buttons. Each is made once.
const pictures = new Map();
let studio = null;
function picture(key, make, turn = [0.25, -0.5], size = 1.15) {
  if (pictures.has(key)) return pictures.get(key);
  if (!studio) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(192, 192, false);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(2, 3, 4);
    scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x9a8fd0, 1.9));
    studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 0.1, 100) };
  }
  const { renderer, scene, camera } = studio, holder = group(scene, [0, 0, 0], [1], [turn[0], turn[1], 0]);
  holder.add(make());
  const ball = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
  camera.position.copy(ball.center).add(new THREE.Vector3(0, 0, (ball.radius * 4.9) / size));
  camera.lookAt(ball.center);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  scene.remove(holder);
  pictures.set(key, url);
  return url;
}
const moonPicture = i => {
  const def = moonAt(i);
  return picture(`moon ${def.id}`, () => {
    const g = new THREE.SphereGeometry(1, 48, 32);
    g.setAttribute('dust', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count), 1, true));
    const m = moonMaterial({ ...def, r: 7 });
    m.uniforms.uLight.value.set(0.4, 0.6, 0.7).normalize();
    m.uniforms.uTime.value = 2;
    return new THREE.Mesh(g, m);
  }, [0.25, -0.5], 1.7);
};
const toolPicture = level => picture(`tool ${level}`, () => toolModel(level).group, [0.35, -0.7]);
const hatPicture = id => picture(`hat ${id}`, () => hatModel(id));
const bunnyPicture = (i, { fur, hat }) => picture(`bunny ${i} ${fur} ${hat}`, () => bunnyModel(FURS[fur], SUITS[i], hat).group, [0.05, -0.35]);
