// The 3D picture (`World`). It reads a Sim and never changes it.
// Each player has a camera of their own, and their arrow is on a layer that only that camera sees.

const NIGHT = 0x173f45;
const KINDS = { cart: 0xffd23f, guest: 0xff8ae2, candle: 0xffffff };
const CHUNK = 32; // Candles are drawn in squares of this many cells. It must be a multiple of PATCH.
const FLYING = 360;
const BITS = 420;

// ---- candles ----
// One small shape, drawn for every candle that stands. The shader gives each its place, colour and flicker.
const candleShape = (() => {
  const at = [], normal = [], part = [], SIDES = 5;
  const point = (p, n, k) => { at.push(...p); normal.push(...n); part.push(k); };
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = [i, i + 1].map(k => (k / SIDES) * TURN), p = [Math.sin(a), Math.cos(a)], q = [Math.sin(b), Math.cos(b)];
    const A = [p[0], 0, p[1]], B = [q[0], 0, q[1]], C = [q[0], 1, q[1]], D = [p[0], 1, p[1]];
    for (const [v, n] of [[A, A], [B, B], [C, B], [A, A], [C, B], [D, A]]) point(v, [n[0], 0, n[2]], 0);
    for (const v of [[0, 1, 0], D, C]) point(v, [0, 1, 0], 0);
  }
  for (let i = 0; i < 4; i++) {
    const [a, b] = [i, i + 1].map(k => (k / 4) * TURN), A = [Math.sin(a), 0.35, Math.cos(a)], B = [Math.sin(b), 0.35, Math.cos(b)];
    for (const v of [A, B, [0, 1, 0], B, A, [0, 0, 0]]) point(v, [0, 1, 0], 1);
  }
  const array = (list, n) => new THREE.BufferAttribute(new Float32Array(list), n);
  return { position: array(at, 3), normal: array(normal, 3), part: array(part, 1) };
})();
const candlePaint = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 }, uSize: { value: 1 }, uReach: { value: 1 },
    uWho: { value: [new THREE.Vector2(1e5, 0), new THREE.Vector2(1e5, 0)] },
    uWax: { value: [0xffffff, 0xff9dbd, 0x9ad8ff, 0xffe58a].map(c => new THREE.Color(c)) },
  },
  vertexShader: `
    attribute float part; attribute vec4 spot;
    uniform float uTime, uSize, uReach; uniform vec2 uWho[2];
    varying float vPart, vUp, vKind, vSeed, vLit; varying vec3 vAt;
    void main() {
      float kind = spot.z, seed = spot.w;
      float tall = (.5 + seed * .14) * uSize * (kind > 2.5 ? 1.35 : 1.), thick = .085 * uSize * (kind > 2.5 ? 1.35 : 1.);
      vec3 p = position;
      vec3 n = normal;
      if (part < .5) { p.xz *= thick; p.y *= tall; }
      else {
        float f = .8 + .3 * sin(uTime * (7. + seed * 6.) + seed * 40.);
        p.xz *= thick * .85; p.y = p.y * .24 * uSize * f + tall + .02;
        p.x += (p.y - tall) * .25 * sin(uTime * 3. + seed * 30.);
      }
      // Candles lean away from whoever comes by.
      vec2 lean = vec2(0.);
      for (int i = 0; i < 2; i++) { vec2 d = spot.xy - uWho[i]; float l = length(d); lean += d / max(l, .01) * max(0., 1. - l / uReach) * .55; }
      p.xz += lean * p.y;
      vPart = part; vUp = part < .5 ? position.y : p.y - tall; vKind = kind; vSeed = seed; vAt = p;
      vLit = .62 + .3 * max(0., dot(n, normalize(vec3(.5, .55, .65)))) + .14 * n.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(p.x + spot.x, p.y, p.z + spot.y, 1.);
    }`,
  fragmentShader: `
    uniform vec3 uWax[4]; uniform float uTime, uSize;
    varying float vPart, vUp, vKind, vSeed, vLit; varying vec3 vAt;
    void main() {
      vec3 c;
      if (vPart > .5) c = mix(vec3(1., .85, .35), vec3(1., .3, .04), clamp(vUp / (.24 * uSize), 0., 1.));
      else {
        int k = int(floor(vSeed * 3.999));
        c = k == 0 ? uWax[0] : k == 1 ? uWax[1] : k == 2 ? uWax[2] : uWax[3];
        if (vKind > 3.5) c = vUp > .72 ? vec3(1., .75, .1) : vec3(.85, .05, .1);
        else if (vKind > 2.5) c = vec3(1., .62, .06) * (1.1 + .3 * sin(uTime * 4. + vSeed * 40.));
        else if (vKind > 1.5) c = mix(vec3(1.), vec3(.85, .04, .2), step(.5, fract(vUp * 3.5 + atan(vAt.x, vAt.z) * .16)));
        c *= vLit * (.55 + .5 * vUp);
        c += vec3(.5, .22, .03) * smoothstep(.7, 1., vUp);
      }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});

// The top of the cake: icing, writing, sprinkles, and a warm glow where candles still stand.
const icingPaint = () => new THREE.ShaderMaterial({
  uniforms: {
    uIcing: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uGlow: { value: null }, uWords: { value: null },
    uHalf: { value: 1 }, uR: { value: 1 },
  },
  vertexShader: `
    attribute float rim; varying vec2 vAt; varying float vRim;
    void main() { vAt = position.xz; vRim = rim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
    uniform vec3 uIcing, uTrim; uniform sampler2D uGlow, uWords; uniform float uHalf, uR;
    varying vec2 vAt; varying float vRim;
    vec3 hash(vec2 p) { vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
    void main() {
      vec3 c = uIcing * (.94 + .05 * sin(vAt.x * .9 + sin(vAt.y * .7) * 2.) + .03 * sin(vAt.y * 2.1));
      float w = smoothstep(.35, .65, texture2D(uWords, vec2(vAt.x, -vAt.y) / (2. * uR) + .5).r);
      c = mix(c, uTrim, w);
      // Sprinkles: one short line in some of the squares.
      vec2 cell = floor(vAt * 1.25), f = fract(vAt * 1.25) - .5; vec3 h = hash(cell + 200.);
      if (h.x > .72 && w < .5) {
        float a = h.y * 6.283; vec2 d = vec2(cos(a), sin(a)); f -= (h.yz - .5) * .4;
        float l = length(f - d * clamp(dot(f, d), -.11, .11)), k = fract(h.z * 7.);
        vec3 s = k < .25 ? vec3(1., .2, .4) : k < .5 ? vec3(.15, .6, 1.) : k < .75 ? vec3(1., .75, .1) : vec3(.25, .8, .35);
        c = mix(s, c, smoothstep(.045, .065, l));
      }
      float glow = min(1., texture2D(uGlow, (vAt + uHalf) / (2. * uHalf)).r * 4.);
      c = c * mix(1., .55, glow) + vec3(.34, .13, .02) * glow;
      c *= .82 + .18 * smoothstep(0., .02, 1. - vRim);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});
const clothPaint = () => new THREE.ShaderMaterial({
  uniforms: { uNight: { value: new THREE.Color(NIGHT) }, uFar: { value: 100 }, uCheck: { value: 2 }, uR: { value: 1 } },
  vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform vec3 uNight; uniform float uFar, uCheck, uR; varying vec2 vAt;
    void main() {
      vec2 p = vAt / uCheck, w = fwidth(p) * .7, s = smoothstep(.5 - w, .5 + w, abs(fract(p) - .5) * 2.);
      float soft = clamp(1. - max(w.x, w.y) * 1.2, 0., 1.);
      vec3 c = mix(vec3(.9, .82, .7), vec3(.62, .05, .1), mix(.5, (s.x + s.y) * .5, soft));
      float d = length(vAt);
      c *= .5 + .5 * smoothstep(uR * .85, uR * 1.45, d);
      gl_FragColor = vec4(mix(c * .72, uNight, smoothstep(uFar * .35, uFar, d)), 1.);
      #include <colorspace_fragment>
    }`,
});

const wordsTexture = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return cake => {
    const c = canvas.getContext('2d'), { words, shape } = cake.def;
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 1024);
    c.fillStyle = c.strokeStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // A piped line that follows the edge.
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.setLineDash([26, 24]);
    for (const [k, on] of [[0.86, true], [HOLE + 0.12, shape === 'ring']]) {
      if (!on) continue;
      c.beginPath();
      for (let i = 0; i <= 360; i++) {
        const a = (i / 360) * TURN, r = 512 * k * (k > 0.5 ? cake.edge(a) : 1);
        c.lineTo(512 + Math.sin(a) * r, 512 - Math.cos(a) * r);
      }
      c.stroke();
    }
    const wide = { heart: 0.92, star: 0.72, bear: 1.1, square: 1.3 }[shape] ?? 1.15, long = Math.max(...words.map(w => w.length), 1);
    const size = Math.min(230, (wide * 780) / long, 640 / Math.max(1, words.length));
    c.font = `900 ${size}px ui-rounded, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif`;
    words.forEach((w, i) => c.fillText(w, 512, 512 + (i - (words.length - 1) / 2) * size * 1.02 - (shape === 'heart' ? 50 : 0), wide * 700));
    texture.needsUpdate = true;
    return texture;
  };
})();

const ease = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(NIGHT);
    this.renderer.autoClear = false;
    this.scene = new THREE.Scene();
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
    this.sun.position.set(0.5, 0.9, 0.6);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd79a8a, 1.8), this.sun);
    this.cameras = [0, 1].map(i => {
      const c = new THREE.PerspectiveCamera(46, 1, 0.3, 3000);
      c.layers.enable(i + 1);
      return c;
    });
    this.m = new THREE.Matrix4();
    this.v = new THREE.Vector3();
    this.slim = new THREE.Vector3();
    this.c = new THREE.Color();
    this.time = 0;
    this.sharp = 2;
    this.slow = 0;
    this.far = [0, 0];
    this.back = 1; // From 0, following the players, to 1, showing the whole cake.
    this.eating = -1; // Seconds since Gramps began to eat, or below 0.
    this.players = [];
    this.jellies = [];
    this.pies = new Map();
    this.decals = [];
    this.things = [];
    this.rockets = [];
    this.party = [];
    this.chunks = [];

    this.cakeGroup = group(this.scene);
    this.icing = icingPaint();
    this.cloth = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), clothPaint());
    this.cloth.rotation.x = -Math.PI / 2;
    this.scene.add(this.cloth);
    this.gramps = grampsModel();
    this.scene.add(this.gramps.group);
    this.props = group(this.scene);
    for (let i = 0; i < 10; i++) {
      const c = [0xff4d8d, 0xffc13a, 0x3fa9f5, 0x8ad14a, 0xb46bff][i % 5], m = i % 3 ? balloonModel(c) : presentModel(c);
      this.props.add(m);
    }
    // Candles in the air on their way to a train.
    this.fly = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshLambertMaterial({ emissive: 0x442211 }), FLYING);
    this.flying = Array.from({ length: FLYING }, () => ({ t: 1, x: 0, z: 0, i: 0, k: 0, up: 0 }));
    this.nextFly = 0;
    // Confetti, crumbs, smoke and sparks.
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: 0x443833 }), BITS);
    this.bit = Array.from({ length: BITS }, () => ({ life: 0, whole: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, fall: 0 }));
    this.nextBit = 0;
    for (const m of [this.fly, this.bits]) {
      m.frustumCulled = false;
      for (let i = 0; i < m.count; i++) m.setColorAt(i, this.c.set(0xffffff));
      this.scene.add(m);
    }
    this.shade = new THREE.MeshBasicMaterial({ color: 0x2a0a10, transparent: true, opacity: 0.3, depthWrite: false });
  }

  // ---- a new cake ----
  setCake(sim) {
    const { cake } = sim, { def, r } = cake;
    this.cake = cake;
    for (const o of [...this.cakeGroup.children]) {
      this.cakeGroup.remove(o);
      if (o.userData.own) o.geometry.dispose();
    }
    for (const c of this.chunks) c?.mesh.geometry.dispose();
    for (const list of [this.players.flatMap(p => p.wagons.map(w => w.group)), this.jellies.map(j => j.group), [...this.pies.values()], this.decals, this.rockets.map(k => k.group), this.party.map(p => p.group)]) for (const o of list) this.scene.remove(o);
    this.players.forEach(p => { p.wagons = []; p.trail = []; });
    this.jellies = [];
    this.pies.clear();
    this.decals = [];
    this.rockets = [];
    this.party = [];
    this.cakeGroup.scale.setScalar(1);
    this.cakeGroup.position.set(0, 0, 0);
    this.cakeGroup.visible = true;
    this.eating = -1;
    this.high = 1.4 + Math.min(9, r * 0.13);

    this.glow?.dispose();
    this.glow = new THREE.DataTexture(cake.patches, cake.pn, cake.pn, THREE.RedFormat);
    this.glow.minFilter = this.glow.magFilter = THREE.LinearFilter;
    this.glow.needsUpdate = true;
    const u = this.icing.uniforms;
    u.uGlow.value = this.glow;
    u.uWords.value = wordsTexture(cake);
    u.uIcing.value.set(def.icing);
    u.uTrim.value.set(def.trim);
    u.uHalf.value = cake.half;
    u.uR.value = r;
    this.body(cake);
    this.cloth.position.y = -this.high;
    Object.assign(this.cloth.material.uniforms.uCheck, { value: Math.max(3, r * 0.16) });
    this.cloth.material.uniforms.uR.value = r;
    this.cloth.material.uniforms.uFar.value = r * 4 + 60;

    // Chunks of candles are made when somebody first comes near.
    this.cn = cake.n / PATCH / (CHUNK / PATCH);
    this.cn = Math.ceil(this.cn);
    this.chunks = new Array(this.cn * this.cn).fill(null);
    candlePaint.uniforms.uSize.value = Math.min(1.5, Math.max(0.92, cake.gap / 0.46));

    this.things = [];
    const thing = (t, m, size = 1, kind) => { m.position.set(t.x, 0, t.z); m.scale.setScalar(size); this.cakeGroup.add(m); this.things.push({ t, m, size, kind }); };
    for (const c of cake.carts) {
      const m = cartModel();
      put(m, HOOP, paint(0xffd23f, { glow: 0.7 }), [0, 0.06, 0], [2.3, 2.3, 1], [Math.PI / 2, 0, 0]);
      thing(c, m, 1, 'cart');
    }
    for (const n of cake.numbers) if (!n.out) thing(n, digitModel(n.digit), 1.05, 'number');
    for (const g of cake.guests) if (!g.found) { const p = characterModel(g.who); thing(g, p.group, 1.05, 'guest'); }

    const s = (this.big = Math.max(1.7, Math.min(18, r * 0.2)));
    this.gramps.group.scale.setScalar(s);
    this.home = -cake.edge(0) * r - s * 1.9;
    this.gramps.group.position.set(0, -this.high, this.home);
    this.props.children.forEach((m, i) => {
      // On both sides, but not in front, where the party is.
      const a = Math.PI + (i % 2 ? 1 : -1) * (0.7 + (i >> 1) * 0.33), d = r * (1.42 + (i % 3) * 0.12) + 2;
      m.position.set(Math.sin(a) * d, -this.high, Math.cos(a) * d);
      m.scale.setScalar(Math.max(1.2, r * 0.13));
      m.rotation.y = i;
    });
    this.far = [0, 0];
  }
  // The top, the side and the cream of the cake.
  body(cake) {
    const N = 360, { r, hole, def } = cake, out = i => { const a = (i / N) * TURN; return [Math.sin(a), -Math.cos(a), cake.edge(a) * r]; };
    const top = new THREE.BufferGeometry(), at = [], rim = [], index = [];
    for (let i = 0; i <= N; i++) {
      const [x, z, d] = out(i);
      for (const k of [0, 0.5, 0.94, 1]) {
        const e = hole * r + (d - hole * r) * k;
        at.push(x * e, 0, z * e);
        rim.push(k === 1 ? 1 : 0.9);
      }
      if (i) for (let k = 0; k < 3; k++) { const b = i * 4 + k, a = b - 4; index.push(a, b + 1, a + 1, a, b, b + 1); }
    }
    top.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    top.setAttribute('rim', new THREE.BufferAttribute(new Float32Array(rim), 1));
    // Seen from above, whichever way round the triangles go.
    top.setIndex([...index, ...index.map((_, i) => index[i - (i % 3) + 2 - (i % 3)])]);
    const mesh = new THREE.Mesh(top, this.icing);
    mesh.userData.own = true;
    mesh.frustumCulled = false;
    this.cakeGroup.add(mesh);

    const h = this.high, sponge = def.sponge, cream = 0xfff6e6, drip = i => h * (0.2 + 0.1 * Math.sin(i * 0.52) + 0.07 * Math.sin(i * 1.31 + 1));
    const wall = (edge, inward) => {
      const g = new THREE.BufferGeometry(), p = [], c = [], n = [], ix = [], color = new THREE.Color();
      const rows = i => [[0, def.icing], [drip(i), def.icing], [drip(i), sponge], [h * 0.52, sponge], [h * 0.52, cream], [h * 0.64, cream], [h * 0.64, sponge], [h, sponge]];
      for (let i = 0; i <= N; i++) {
        const [x, z, d] = edge(i), [x2, z2, d2] = edge(i + 1), [x0, z0, d0] = edge(i - 1);
        let nx = z2 * d2 - z0 * d0, nz = -(x2 * d2 - x0 * d0);
        const l = Math.hypot(nx, nz) || 1, side = (nx * x + nz * z > 0) === !inward ? 1 : -1;
        nx *= side / l;
        nz *= side / l;
        for (const [y, k] of rows(i)) {
          p.push(x * d, -y, z * d);
          n.push(nx, 0.15, nz);
          color.set(k);
          c.push(color.r, color.g, color.b);
        }
        if (i) for (let k = 0; k < 7; k += 2) { const b = i * 8 + k, a = b - 8; ix.push(a, a + 1, b + 1, a, b + 1, b, a, b + 1, a + 1, a, b, b + 1); }
      }
      for (const [name, list] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3));
      g.setIndex(ix);
      const m = new THREE.Mesh(g, (this.wallPaint ??= new THREE.MeshLambertMaterial({ vertexColors: true })));
      m.userData.own = true;
      m.frustumCulled = false;
      this.cakeGroup.add(m);
    };
    wall(out, false);
    if (hole) wall(i => { const [x, z] = out(i); return [x, z, hole * r]; }, true);
    // Blobs of cream along the edge, evenly spaced.
    const size = 0.34 + r * 0.004, spots = [];
    for (const [edge, on] of [[a => cake.edge(a) * r - size * 0.4, true], [() => hole * r + size * 0.4, !!hole]]) {
      if (!on) continue;
      let gone = size * 2;
      for (let i = 0, last = null; i < 7200; i++) {
        const a = (i / 7200) * TURN, x = Math.sin(a) * edge(a), z = -Math.cos(a) * edge(a);
        if (last) gone += Math.hypot(x - last[0], z - last[1]);
        last = [x, z];
        if (gone < size * 1.75) continue;
        gone = 0;
        spots.push([x, z]);
      }
    }
    const blobs = new THREE.InstancedMesh((r < 40 ? BALL : (this.blob ??= new THREE.SphereGeometry(1, 9, 6))), paint(def.icing === cream || def.icing > 0xfff000 ? 0xff9dbd : 0xfff8ee), spots.length);
    spots.forEach(([x, z], i) => blobs.setMatrixAt(i, this.m.makeScale(size, size * 0.85, size).setPosition(x, size * 0.25, z)));
    blobs.frustumCulled = false;
    this.cakeGroup.add(blobs);
  }
  chunk(k) {
    const { cake } = this, cx = k % this.cn, cz = Math.floor(k / this.cn), size = CHUNK * cake.gap;
    let c = this.chunks[k];
    if (!c) {
      const g = new THREE.InstancedBufferGeometry(), most = CHUNK * CHUNK;
      for (const name in candleShape) g.setAttribute(name, candleShape[name]);
      const spot = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
      spot.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('spot', spot);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3((cx + 0.5) * size - cake.half, 0.4, (cz + 0.5) * size - cake.half), size * 0.75 + 0.5);
      c = this.chunks[k] = { mesh: new THREE.Mesh(g, candlePaint), spot, fresh: true };
      this.cakeGroup.add(c.mesh);
    }
    if (c.fresh) {
      const a = c.spot.array;
      let n = 0;
      for (let r = cz * CHUNK; r < Math.min(cake.n, (cz + 1) * CHUNK); r++) for (let i = r * cake.n + cx * CHUNK, end = Math.min((r + 1) * cake.n, i + CHUNK); i < end; i++) {
        const kind = cake.cells[i];
        if (!kind) continue;
        a[n++] = cake.x(i);
        a[n++] = cake.z(i);
        a[n++] = kind;
        a[n++] = (Math.imul(i + 3, 0x27d4eb2f) >>> 16) / 65536;
      }
      c.mesh.geometry.instanceCount = n / 4;
      c.empty = !n;
      c.spot.needsUpdate = true;
      c.fresh = false;
    }
    return c;
  }
  candles(sim) {
    const { cake } = this, size = CHUNK * cake.gap, per = CHUNK / PATCH;
    if (cake.dirty.size) {
      for (const p of cake.dirty) {
        const c = this.chunks[Math.floor(Math.floor(p / cake.pn) / per) * this.cn + Math.floor((p % cake.pn) / per)];
        if (c) c.fresh = true;
      }
      cake.dirty.clear();
      this.glow.needsUpdate = true;
    }
    const whole = cake.count <= 20000;
    for (let k = 0; k < this.chunks.length; k++) {
      const x = ((k % this.cn) + 0.5) * size - cake.half, z = (Math.floor(k / this.cn) + 0.5) * size - cake.half;
      const near = whole || sim.players.some((p, i) => Math.hypot(p.x - x, p.z - z) < this.view(sim, i) + size * 0.75);
      const c = near ? this.chunk(k) : this.chunks[k];
      if (c) c.mesh.visible = near && !c.empty;
    }
  }
  // How far the camera of a player stands off, and how far it can see.
  off(sim) {
    const aspect = this.aspect ?? 1;
    // An upright view is narrow, so it stands further back.
    return (6.9 + sim.wide * 3.3) * (aspect < 1 ? Math.min(1.55, 1 / Math.sqrt(aspect)) : 1);
  }
  view(sim) { return this.off(sim) * Math.max(1.35, 0.75 * (this.aspect ?? 1) + 0.6); }

  dress(sim) {
    for (const p of this.players) for (const o of [p.group, p.shadow, p.arrow, ...p.wagons.map(w => w.group)]) this.scene.remove(o);
    this.players = sim.players.map((_, i) => {
      const g = group(this.scene), rider = characterModel(sim.looks[i]);
      g.add(rider.group);
      const shadow = put(this.scene, (this.disc ??= new THREE.CircleGeometry(1, 20)), this.shade, [0, 0.03, 0], [1], [-Math.PI / 2, 0, 0]);
      const arrow = group(this.scene), own = new THREE.MeshBasicMaterial({ color: 0xffffff });
      put(arrow, SPIKE, own, [0, 0, 0.35], [0.42, 0.6, 0.12], [Math.PI / 2, 0, 0]);
      put(arrow, BOX, own, [0, 0, -0.15], [0.3, 0.1, 0.5]);
      arrow.traverse(o => o.layers.set(i + 1));
      return { group: g, rider, shadow, arrow, own, level: -1, seen: null, look: 0, wagons: [], trail: [], fill: 0 };
    });
  }
  resize(w, h, two) {
    this.size = { w, h, two };
    this.aspect = two ? (w > h ? w / 2 / h : w / (h / 2)) : w / h;
    const most = Math.sqrt(3.4e6 / (w * h));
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

  // ---- effects ----
  puff(x, y, z, n, { colors = [0xffffff], speed = 2, size = 0.12, life = 0.7, up = 2, fall = 7, spread = 0.3 } = {}) {
    for (let i = 0; i < n; i++) {
      const id = (this.nextBit = (this.nextBit + 1) % BITS), b = this.bit[id], a = Math.random() * TURN, v = speed * Math.sqrt(Math.random());
      const s = Math.random() * spread;
      Object.assign(b, { x: x + Math.sin(a) * s, y, z: z + Math.cos(a) * s, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: up * (0.5 + Math.random()), fall, size: size * (0.6 + Math.random() * 0.8) });
      b.life = b.whole = life * (0.6 + Math.random() * 0.7);
      this.bits.setColorAt(id, this.c.set(colors[i % colors.length]));
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  // Candles jump out of the cake. Not all of them, once there are hundreds at a time.
  jump(cells, i) {
    const { cake } = this, step = Math.max(1, cells.length / 16);
    for (let k = 0; k < cells.length; k += step) {
      const c = cells[Math.floor(k)], id = (this.nextFly = (this.nextFly + 1) % FLYING), f = this.flying[id];
      Object.assign(f, { t: 0, x: cake.x(c), z: cake.z(c), i, k: Math.random(), up: 1 + Math.random() * 1.4 });
      this.fly.setColorAt(id, this.c.set([0xffffff, 0xff8fb3, 0x8fd3ff, 0xffe27a][c % 4]));
    }
    this.fly.instanceColor.needsUpdate = true;
  }
  splat(x, z, r) {
    if (this.decals.length > 14) this.scene.remove(this.decals.shift());
    const own = new THREE.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, depthWrite: false });
    const d = group(this.scene, [x, 0.035, z]);
    for (let i = 0; i < 9; i++) { const a = i * 0.78, s = i ? 0.62 : 0; put(d, this.disc, own, [Math.sin(a) * r * s, i * 0.001, Math.cos(a) * r * s], [r * (i ? 0.22 + (i % 3) * 0.08 : 0.66)], [-Math.PI / 2, 0, 0]); }
    d.userData = { life: 5, own };
    this.decals.push(d);
    this.puff(x, 0.3, z, 26, { colors: [0xfff3b8, 0xffe27a, 0xffffff], speed: 3 + r, up: 4, size: 0.2, life: 0.8, spread: r * 0.5 });
  }
  rocket(x, z, far = false) {
    const g = rocketModel();
    g.position.set(x, 0.4, z);
    g.scale.setScalar(far ? 1.3 : 1);
    this.scene.add(g);
    this.rockets.push({ group: g, t: 0, spin: Math.random() * 6 });
  }

  // ---- every frame ----
  walk(b, dt, moving, fast) {
    b.step += dt * fast;
    const s = Math.sin(b.step * 9), on = moving ? 1 : 0;
    b.body.position.y = moving ? Math.abs(s) * 0.1 : Math.abs(Math.sin(this.time * 2 + b.step)) * 0.02;
    b.body.rotation.z = moving ? s * 0.13 : 0;
    b.feet.forEach((f, i) => { f.position.z = 0.08 + (i ? 1 : -1) * s * 0.16 * on; });
    b.arms.forEach((a, i) => { a.rotation.x = moving ? -0.7 + s * 0.3 * (i ? 1 : -1) : 0; });
  }
  follow(sim, i, dt) {
    const p = sim.players[i], o = this.players[i], { wide } = sim, moving = p.go > 0;
    if (o.level !== sim.level) {
      if (o.tool) o.group.remove(o.tool.group);
      o.level = sim.level;
      o.tool = toolModel(o.level);
      o.group.add(o.tool.group);
    }
    const { tool, rider } = o, size = wide * [1, 1, 0.95, 0.95, 0.92, 0.85, 0.78, 0.7, 0.68, 0.62][o.level], bob = tool.float ? 0.25 + Math.sin(this.time * 3) * 0.1 : 0;
    o.group.position.set(p.x, bob, p.z);
    o.group.rotation.y = Math.atan2(p.fx, p.fz);
    tool.group.scale.setScalar(size);
    if (tool.ride) {
      rider.group.position.set(0, tool.ride[1] * size, tool.ride[2] * size);
      rider.group.scale.setScalar(1 + (wide - 0.8) * 0.3);
    }
    this.walk(rider, dt, moving && !tool.ride, 1.1 + sim.speed * 0.04);
    for (const s of tool.spin) s.rotation.x += dt * (moving ? 9 : 0.8);
    for (const b of tool.blades ?? []) b.rotation.y += dt * (moving ? 16 : 4);
    if (!tool.ride) tool.group.position.y = p.busy > 0.5 ? Math.sin(this.time * 26) * 0.05 : 0;
    o.shadow.position.set(p.x, 0.03, p.z);
    o.shadow.scale.setScalar(tool.ride ? size * 0.75 : 0.42);

    // The train follows in its own tracks.
    const ws = 1 + (wide - 0.8) * 0.14, gap = 0.8 * ws, first = tool.ride ? size * 0.75 + gap * 0.6 : 0.85, { trail } = o;
    if (!trail.length || Math.hypot(trail[0][0] - p.x, trail[0][1] - p.z) > 0.12) {
      trail.unshift([p.x, p.z]);
      if (trail.length > 170) trail.pop();
    }
    while (o.wagons.length < sim.wagons) {
      const w = wagonModel(o.wagons.length + i * 3);
      this.scene.add(w.group);
      o.wagons.push(w);
    }
    o.fill += (p.load / sim.room - o.fill) * Math.min(1, dt * 9);
    let k = 0, gone = 0, last = [p.x, p.z];
    o.wagons.forEach((w, n) => {
      const want = first + n * gap;
      while (k < trail.length - 1 && gone + Math.hypot(trail[k][0] - last[0], trail[k][1] - last[1]) < want) {
        gone += Math.hypot(trail[k][0] - last[0], trail[k][1] - last[1]);
        last = trail[k++];
      }
      const [tx, tz] = trail[k], d = Math.hypot(tx - last[0], tz - last[1]) || 1, more = want - gone;
      let dx = (tx - last[0]) / d, dz = (tz - last[1]) / d;
      if (!dx && !dz) { dx = -p.fx; dz = -p.fz; }
      w.group.position.set(last[0] + dx * more, 0, last[1] + dz * more);
      w.group.rotation.y = Math.atan2(-dx, -dz);
      w.group.scale.setScalar(ws * (p.full ? 1 + Math.sin(this.time * 9 + n) * 0.05 : 1));
      const full = Math.min(1, Math.max(0, o.fill * o.wagons.length - n));
      w.load.visible = full > 0.04;
      w.load.scale.set(1, 0.35 + full * 0.75, 1);
    });

    // Looking for the nearest candle means looking at every patch, so not in every frame.
    if ((o.look -= dt) <= 0) {
      o.look = 0.2;
      o.seen = sim.guide(i);
    }
    o.arrow.visible = !!o.seen && this.back < 0.1;
    if (o.arrow.visible) {
      const dx = o.seen.x - p.x, dz = o.seen.z - p.z, d = Math.hypot(dx, dz) || 1, far = Math.min(d, 1.6 + wide * 1.1 + Math.sin(this.time * 7) * 0.14);
      o.arrow.position.set(p.x + (dx / d) * far, 1.5 + (o.seen.kind === 'cart' ? 0.3 : 0) + wide * 0.2, p.z + (dz / d) * far);
      o.arrow.rotation.y = Math.atan2(dx, dz);
      o.arrow.scale.setScalar(0.8 + wide * 0.22);
      o.own.color.set(KINDS[o.seen.kind]);
    }
  }
  update(sim, dt) {
    this.time += dt;
    const u = candlePaint.uniforms, here = !sim.finished && this.eating < 0;
    u.uTime.value = this.time % 1000;
    u.uReach.value = sim.wide * 0.9 + 0.5;
    [0, 1].forEach(i => u.uWho.value[i].set(...(sim.players[i] ? [sim.players[i].x, sim.players[i].z] : [1e5, 0])));
    this.candles(sim);
    sim.players.forEach((p, i) => {
      this.follow(sim, i, dt);
      const o = this.players[i];
      for (const m of [o.group, o.shadow, ...o.wagons.map(w => w.group)]) m.visible = here;
      if (!here) o.arrow.visible = false;
    });

    while (this.jellies.length < sim.jellies.length) {
      const j = jellyModel(this.jellies.length);
      this.scene.add(j.group);
      this.jellies.push(j);
    }
    this.jellies.forEach((o, k) => {
      const j = sim.jellies[k];
      o.group.visible = here && !!j;
      if (!j) return;
      const t = ease(j.t * 1.25), high = Math.sin(t * Math.PI), s = sim.jellyWide * 0.95, squash = j.t > 0.8 || j.t < 0.08 ? 0.72 + Math.sin(this.time * 24 + k) * 0.06 : 1 + high * 0.16;
      o.group.position.set(j.x0 + (j.x1 - j.x0) * t, high * (0.9 + s * 0.5), j.z0 + (j.z1 - j.z0) * t);
      o.group.rotation.y = Math.sin(k * 3 + this.time * 0.5) * 0.7;
      o.body.scale.set(s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash));
    });

    for (const [p, o] of this.pies) if (!sim.pies.includes(p)) { this.scene.remove(o); this.pies.delete(p); }
    for (const p of sim.pies) {
      if (!this.pies.has(p)) { const o = pieModel(); this.scene.add(o); this.pies.set(p, o); }
      const o = this.pies.get(p);
      o.position.set(p.x0 + (p.x - p.x0) * p.t, 1 + Math.sin(p.t * Math.PI) * 2.6 - p.t * 0.8, p.z0 + (p.z - p.z0) * p.t);
      o.rotation.set(p.t * 9, p.t * 4, 0);
      o.scale.setScalar(0.7 + sim.pieWide * 0.35);
    }
    for (const d of [...this.decals]) {
      d.userData.life -= dt;
      d.userData.own.opacity = Math.min(0.9, d.userData.life * 0.45);
      if (d.userData.life <= 0) { this.scene.remove(d); d.userData.own.dispose(); this.decals.splice(this.decals.indexOf(d), 1); }
    }
    for (const b of sim.bangs) if (Math.random() < dt * 60) this.puff(b.x, 0.7, b.z, 1, { colors: [0xffd23f, 0xffffff, 0xff7a2f], speed: 2, up: 3, size: 0.1, life: 0.35 });
    for (const k of [...this.rockets]) {
      k.t += dt;
      const g = k.group;
      g.position.y += dt * (4 + k.t * 34);
      g.position.x += Math.sin(k.t * 12 + k.spin) * dt * 1.5;
      g.rotation.y += dt * 9;
      if (Math.random() < dt * 40) this.puff(g.position.x, g.position.y - 0.4, g.position.z, 1, { colors: [0xffe27a, 0xffffff], speed: 0.5, up: -1, size: 0.13, life: 0.5, fall: 0 });
      if (k.t > 0.95) { this.scene.remove(g); this.rockets.splice(this.rockets.indexOf(k), 1); }
    }

    for (const { t, m, size, kind } of this.things) {
      if (kind === 'cart') { m.visible = !sim.finished; m.getObjectByName('sign').rotation.y = this.time * 1.6; }
      else if (kind === 'number') {
        m.visible = !t.out;
        m.rotation.z = t.tug ? Math.sin(this.time * 34) * 0.16 * t.tug : Math.sin(this.time * 2 + t.x) * 0.03;
        m.position.y = t.tug ? t.tug ** 3 * 0.7 : 0;
      } else {
        // Lost guests jump up and down to be seen.
        m.visible = !t.found;
        m.position.y = Math.max(0, Math.sin(this.time * 5 + t.x)) * 0.35;
        m.scale.setScalar(size);
      }
    }
    if (sim.sneeze && sim.sneeze.wait <= 0) {
      const s = sim.sneeze;
      this.puff(s.x + (Math.random() - 0.5) * sim.sneezeWide, 0.5, s.z, 5, { colors: [0xd8fff0, 0xffffff, 0x9fe8c8], speed: 1.5, up: 3, size: 0.24, life: 0.7, spread: sim.sneezeWide * 0.4 });
    }

    for (let i = 0; i < FLYING; i++) {
      const f = this.flying[i];
      let size = 0;
      if (f.t < 1) {
        f.t += dt * 2.3;
        const o = this.players[f.i], w = o?.wagons[Math.min(o.wagons.length - 1, Math.floor(o.fill * o.wagons.length))];
        if (w && f.t < 1) {
          const t = f.t * f.t, to = w.group.position, tilt = f.t * 9 + f.k * 6;
          size = 0.5 * u.uSize.value;
          this.v.set(f.x + (to.x - f.x) * t, 0.4 + Math.sin(f.t * Math.PI) * f.up, f.z + (to.z - f.z) * t);
          this.slim.set(0.17 * size, size, 0.17 * size);
          this.m.makeRotationX(tilt).scale(this.slim).setPosition(this.v);
          this.fly.setMatrixAt(i, this.m);
        }
      }
      if (!size) this.fly.setMatrixAt(i, this.m.makeScale(0, 0, 0));
    }
    this.fly.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < BITS; i++) {
      const b = this.bit[i];
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= b.fall * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
      }
      const s = b.life > 0 ? b.size * Math.min(1, (b.life / b.whole) * 1.6) : 0;
      this.m.makeRotationY(b.life * 6 + i).scale(this.v.set(s, s, s)).setPosition(b.x, b.y, b.z);
      this.bits.setMatrixAt(i, this.m);
    }
    this.bits.instanceMatrix.needsUpdate = true;
    this.idle(sim);
  }
  // Gramps breathes, looks at the players, sneezes and blows.
  idle(sim) {
    if (this.eating >= 0) return;
    const { neck, head, jaw } = this.gramps, s = sim.sneeze, near = sim.players[0];
    const look = Math.atan2(near.x, near.z - this.home) * 0.6;
    let up = Math.sin(this.time * 1.4) * 0.03, open = 0.05 + Math.max(0, Math.sin(this.time * 0.7)) * 0.05;
    if (s?.wait > 0) { up = -0.35 * (1 - s.wait / 1.7); open = 0.4 * (1 - s.wait / 1.7); } else if (s) { up = 0.4; open = 0.5; }
    if (sim.blow) { up = 0.3; open = 0.35; }
    neck.rotation.set(up, look, 0);
    head.rotation.x = up * 0.6;
    jaw.rotation.x = open;
  }
  // The end of a cake: the party looks on while Gramps eats it. Says 'bite', 'burp' and 'end' as they happen.
  feast(sim, dt) {
    const { r } = this.cake, s = this.big, was = this.eating, { group: g, neck, head, jaw } = this.gramps;
    if (was < 0) {
      this.eating = 0;
      for (const d of this.decals.splice(0)) this.scene.remove(d);
      const wide = Math.min(1, sim.guests.length / 10) * r * 0.95 + (sim.guests.length > 1 ? r * 0.12 : 0), size = Math.max(1.1, r * 0.11);
      this.party = sim.guests.map((who, i) => {
        const p = characterModel(who), back = i % 2, n = sim.guests.length;
        p.group.scale.setScalar(size);
        p.group.position.set(n > 1 ? ((i / (n - 1)) * 2 - 1) * wide : 0, -this.high, this.cake.edge(Math.PI) * r + size * (1.1 + (back ? 0 : 1.1)));
        this.scene.add(p.group);
        return p;
      });
      return null;
    }
    this.eating += dt;
    const t = this.eating, BITES = [1.7, 2.8, 3.9], hit = b => was < b && t >= b;
    this.party.forEach((p, i) => {
      const k = this.time * 7 + i * 0.9;
      p.group.position.y = -this.high + Math.max(0, Math.sin(k)) * 0.35 * p.group.scale.x;
      p.group.rotation.y = Math.PI + Math.sin(k * 0.5) * 0.7 + (t > 4.6 ? Math.PI * ease((t - 4.6) * 2) : 0);
      p.arms.forEach((a, n) => { a.rotation.z = (n ? 1 : -1) * 2.3; });
    });
    // Each bite is a lunge: near at the moment of biting.
    let lunge = 0;
    for (const b of BITES) lunge = Math.max(lunge, 1 - Math.min(1, Math.abs(t - b) / 0.55));
    const e = ease(lunge), chew = t > BITES[0] && t < 5 ? Math.abs(Math.sin(t * 11)) * 0.22 : 0;
    g.position.set(0, -this.high + e * this.high * 0.6, this.home + e * (-this.home - s * 1.2) * 0.8);
    neck.rotation.set(e * 0.75, 0, 0);
    head.rotation.x = -e * 0.35 + (t > 5 ? -0.25 : 0);
    jaw.rotation.x = Math.max(e * 0.85, chew) + (t > 5 && t < 5.7 ? 0.6 : 0);
    const eaten = BITES.filter(b => t >= b).length, size = [1, 0.72, 0.42, 0][eaten];
    this.cakeGroup.scale.setScalar(Math.max(0.001, size));
    this.cakeGroup.position.set(0, -this.high * (1 - size), 0);
    this.cakeGroup.visible = eaten < 3;
    if (BITES.some(hit)) {
      const { icing, sponge } = this.cake.def;
      this.puff(0, 0, 0, 90, { colors: [icing, sponge, 0xfff6e6], speed: r * 1.6, up: r * 0.8, fall: r * 1.8, size: Math.max(0.3, r * 0.055), life: 1.2, spread: r * 0.5 });
      return 'bite';
    }
    if (hit(5)) { this.puff(0, s * 4, this.home + s * 2, 14, { colors: [0xffffff, 0xd8fff0], speed: s, up: s * 0.6, fall: 0, size: s * 0.3, life: 1.2 }); return 'burp'; }
    return hit(6) ? 'end' : null;
  }

  aim(sim, i, aspect, dt) {
    const p = sim.players[i], c = this.cameras[i], { r } = this.cake;
    this.far[i] += (this.off(sim) - this.far[i]) * (this.far[i] ? Math.min(1, dt * 3) : 1);
    const far = this.far[i], e = ease(this.back), out = Math.max(15, r * 2.6) * Math.max(1, 1.15 / aspect);
    c.position.set(p.x, far * 0.8, p.z + far * 0.6).lerp(this.v.set(Math.sin(this.time * 0.15) * out * 0.12, out * 0.72, out * 0.95), e);
    c.up.set(0, 1, 0);
    c.lookAt(this.v.set(p.x * (1 - e), 0.3 * (1 - e) + e * r * 0.1, (p.z - far * 0.09) * (1 - e) + e * r * 0.16));
    c.aspect = aspect;
    c.near = Math.max(0.3, far * 0.03);
    c.updateProjectionMatrix();
    return c;
  }
  draw(sim, dt) {
    const { w, h } = this.size, r = this.renderer, want = sim.finished || this.title ? 1 : 0;
    this.back += (want - this.back) * Math.min(1, dt * 2.6);
    if (Math.abs(want - this.back) < 0.002) this.back = want;
    const two = this.size.two && !want;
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
      r.render(this.scene, this.aim(sim, i, vw / vh, dt));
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
    scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc99a90, 1.9));
    studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 0.1, 200) };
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
// Bare hands make a poor picture, so there a candle takes their place.
const toolPicture = level => picture(`tool ${level}`, () => (level ? toolModel(level).group : candleModel()), level ? [0.35, -0.7] : [0.2, 0]);
const guestPicture = who => picture(`guest ${who}`, () => characterModel(who).group, [0.05, -0.3]);
const grampsPicture = () => picture('gramps', () => grampsModel().head, [0.05, -0.25], 1.3);
const shopPicture = id => picture(`shop ${id}`, shopModel[id], [0.3, -0.6]);
