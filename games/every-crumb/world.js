// Every Crumb: everything drawn in 3D. Reads the game's state and never changes it.

const FRONT = 11; // the glass: the soil is cut open here
const SIDE = 15;
const BACK = -14;
const DEEP = -11;
const CELL = { w: 3.7, h: 2.32, top: -0.95 };
const NO_DOME = 1e5;

const LOOKS = [
  { sky: ['#bcd8dc', '#eaf0e2'], dome: NO_DOME, plot: null, ant: 1.05 },
  { sky: ['#9fd0ea', '#e8f3d8'], dome: NO_DOME, plot: null, ant: 0.86 },
  { sky: ['#8ec9ea', '#f3f0cf'], dome: NO_DOME, plot: '#8a6541', plots: { flower: 0.5, cabbage: 0.6, compost: 0.4 }, ant: 0.68 },
  { sky: ['#a7c4e0', '#f6dfc4'], dome: NO_DOME, plot: '#86b95a', plots: { house: 1.1, tree: 0.7, bakery: 0.5 }, ant: 0.5 },
  { sky: ['#8fb0d2', '#f3d3b8'], dome: 110, plot: '#cfc7b6', plots: { block: 0.6, tower: 0.6, market: 0.6, stadium: 0.7, palace: 0.8 }, ant: 0.4 },
  { sky: ['#86bfe6', '#f5ead0'], dome: 62, plot: '#6f9f4c', plots: { wood: 0.6, hill: 0.7, castle: 0.7, peak: 0.8 }, ant: 0.34 },
  { sky: ['#0d1226', '#2b2350'], dome: 30, plot: '#7fb35a', plots: { jungle: 1.3, capital: 1.1, range: 1.2, volcano: 0.9, pyramid: 1.1, lastcrumb: 1 }, ant: 0.3 },
];
const PLOT_TINT = { ice: '#eef7fb', pyramid: '#e3c983', capital: '#a9bd72', range: '#97a578', volcano: '#6e6660', lastcrumb: '#9ccb6a' };
const TINTS = {
  car: ['#ffffff', '#8fb8ff', '#ffe08a', '#b9ffd0', '#e8e8f4'],
  house: ['#ffffff', '#ffe9d6', '#e0ecff', '#f1ffe6'],
  block: ['#ffffff', '#ffe2c4', '#e2d9ff'],
  crumb: ['#ffffff', '#fff0d9', '#f3dcc0'],
  flower: ['#ffffff', '#ffe4ff', '#fff3cf'],
};
const ANT_COLORS = { garden: '#2a1c14', leaf: '#8c3a1a', army: '#5a1712', honey: '#b06d14', weaver: '#6c741c', trap: '#40305c' };
const SAND = '#e8cd92';
const SCENT = '#ff4fa0';
const MAX_ANTS = 3600;
const LOW_ANTS = 420; // up to this many, ants are drawn in full detail
const NEST_ANTS = 70;

const glsl = hex => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

const NOISE = `
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}`;

// What each place's bare ground looks like before the ants get to it.
const GROUND = `
vec3 ground(vec2 p, float n) {
  #if PLACE == 0
    vec2 q = p + vec2(3.2, 1.0); q.x += step(1.0, mod(q.y / 9.0, 2.0)) * 4.0;
    vec2 e = abs(fract(q / vec2(11.0, 9.0)) - 0.5) * vec2(11.0, 9.0);
    float gap = min(5.5 - e.x, 4.5 - e.y) + (n - 0.5) * 0.25;
    vec3 slab = mix(${glsl('#9fb0b3')}, ${glsl('#b9c5c2')}, hash2(floor(q / vec2(11.0, 9.0))) * 0.7 + n * 0.3) * (0.93 + 0.14 * hash2(floor(p * 9.0)));
    return mix(mix(${glsl('#5d7f3f')}, ${glsl('#7a9c4c')}, n), slab, smoothstep(0.16, 0.24, gap));
  #elif PLACE == 1
    vec2 c = step(0.5, fract(p / 2.4));
    vec3 cloth = mix(${glsl('#fdf6ec')}, ${glsl('#e2412f')}, (c.x + c.y) * 0.5) * (0.96 + 0.05 * sin(p.x * 26.0) * sin(p.y * 26.0));
    vec3 grass = mix(${glsl('#6fae46')}, ${glsl('#8cc65a')}, n) * (0.9 + 0.2 * hash2(floor(p * 5.0)));
    float d = max(abs(p.x + p.y * 0.05) - 13.2, abs(p.y + 1.6) - 10.8) + sin(p.x * 1.3 + p.y) * 0.12;
    return mix(cloth, grass, smoothstep(-0.03, 0.03, d));
  #elif PLACE == 2
    vec3 lawn = mix(${glsl('#79b84c')}, ${glsl('#92cc5e')}, step(0.5, fract((p.x + p.y * 0.35) / 3.6)));
    lawn *= 0.9 + 0.2 * hash2(floor(p * 5.0));
    float path = abs(p.x - sin(p.y * 0.35) * 2.2) - 0.75;
    vec2 s = fract(vec2(p.x, p.y * 0.75)) - 0.5;
    return mix(lawn, ${glsl('#c9c2ae')} * (0.94 + 0.1 * n), step(path, 0.0) * step(length(s * vec2(0.7, 1.0)), 0.42));
  #elif PLACE == 3
    vec3 road = ${glsl('#6d7078')} * (0.94 + 0.1 * hash2(floor(p * 8.0)));
    float z = p.y - 5.4 - sin(p.x * 0.16) * 0.8;
    float line = step(abs(z), 0.09) * step(0.45, fract(p.x / 1.9));
    vec3 pave = ${glsl('#cbbfae')} * (0.95 + 0.07 * step(0.94, max(fract(p.x), fract(p.y))) * -1.0);
    return mix(mix(road, vec3(0.95), line), pave, smoothstep(1.68, 1.72, abs(z)));
  #elif PLACE == 4
    vec2 g = abs(fract(p / vec2(3.7, 3.3)) - 0.5) * vec2(3.7, 3.3);
    float edge = min(1.85 - g.x, 1.65 - g.y);
    float mid = step(edge, 0.05) * step(0.5, fract((g.x > 1.8 ? p.y : p.x) * 1.4));
    vec3 pave = mix(${glsl('#b8b0a4')}, ${glsl('#a7a199')}, n) * (0.93 + 0.12 * hash2(floor(p / vec2(3.7, 3.3))));
    return mix(mix(${glsl('#5b606b')}, vec3(0.85), mid), pave, step(0.42, edge));
  #elif PLACE == 5
    vec2 q = p + vec2(sin(p.y * 0.5), sin(p.x * 0.4)) * 0.7;
    vec2 cell = floor(q / vec2(3.1, 2.5)); vec2 f = fract(q / vec2(3.1, 2.5));
    float h = hash2(cell);
    vec3 field = h < 0.25 ? ${glsl('#d9bd55')} : h < 0.5 ? ${glsl('#93bd56')} : h < 0.72 ? ${glsl('#b3cb6a')} : h < 0.86 ? ${glsl('#c08f55')} : ${glsl('#7fae4e')};
    field *= 0.94 + 0.08 * step(0.5, fract((h > 0.5 ? q.x : q.y) * 3.0));
    float hedge = min(min(f.x, 1.0 - f.x) * 3.1, min(f.y, 1.0 - f.y) * 2.5);
    vec3 land = mix(${glsl('#4c7c39')}, field, smoothstep(0.05, 0.12, hedge));
    float river = abs(p.x + 3.5 - sin(p.y * 0.42) * 3.0 - sin(p.y * 0.17) * 2.0);
    return mix(mix(${glsl('#5aaed0')}, ${glsl('#ead9a4')}, smoothstep(0.36, 0.4, river)), land, smoothstep(0.46, 0.5, river));
  #else
    float w = noise2(p * 0.8 + 7.0);
    return mix(${glsl('#1f6fb0')}, ${glsl('#3d95cc')}, w) + 0.02 * sin(p.x * 5.0 + w * 9.0);
  #endif
}`;

class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 1, 600);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b59a78', 1.65));
    this.sun = new THREE.DirectionalLight('#fff0d2', 2.5);
    this.sun.position.set(-14, 26, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 70 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);
    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.time = 0;
    this.frame = 0;
    this.look = { turn: 0, tilt: 0, zoom: 1, x: 0, y: 0 };
    this.aim = { ...this.look };
    this.models = {};
    this.puffs = [];
    this.selected = -1;
    this.hover = -1;
    this.quality = 1;
    this.addAnts();
    this.addNestFace();
    this.addBits();
  }

  // ---- shape of the ground
  height(x, z) {
    const R = this.R;
    if (R === NO_DOME) return 0;
    return Math.sqrt(Math.max(0, R * R - x * x - (z - 2) ** 2)) - this.base;
  }
  normal(x, z, out) {
    return this.R === NO_DOME ? out.set(0, 1, 0) : out.set(x, this.height(x, z) + this.base, z - 2).normalize();
  }

  // ---- one place's ground, soil and food
  show(sim, travel) {
    const old = this.place;
    this.sim = sim;
    this.index = sim.place;
    const look = (this.kind = LOOKS[sim.place]);
    this.R = look.dome;
    this.base = this.R === NO_DOME ? 0 : Math.sqrt(this.R ** 2 - 81 - 169);
    this.centre = this.R === NO_DOME ? V(0, -NO_DOME, 0) : V(0, -this.base, 2);
    this.antUniforms.uCentre.value.copy(this.centre);
    document.body.style.setProperty('--sky1', look.sky[0]);
    document.body.style.setProperty('--sky2', look.sky[1]);
    this.place = new THREE.Group();
    this.scene.add(this.place);
    this.addGround();
    this.addFoods();
    this.addGuards();
    this.routes = [];
    this.marked = '';
    this.resetAnts();
    this.guest && this.dropGuest();
    this.nestKey = '';
    this.setHole();
    if (old) {
      if (travel) this.travel = { old, t: 0 };
      else this.discard(old);
    }
    this.renderer.shadowMap.needsUpdate = true;
  }
  discard(group) {
    this.scene.remove(group);
    group.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.geometry.userData.kept) o.geometry.dispose();
      if (o.material && o.material !== this.solid) o.material.dispose();
      o.customDepthMaterial?.dispose();
    });
  }
  addGround() {
    const { R, place } = this;
    const planet = this.index === 6;
    let geometry;
    if (planet) {
      // The whole globe, with its front sliced off to show the nest.
      const cut = Math.acos((FRONT - 2) / R);
      geometry = new THREE.SphereGeometry(R, 180, 130, 0, Math.PI * 2, cut, Math.PI - cut);
      geometry.rotateX(Math.PI / 2);
      geometry.translate(0, -this.base, 2);
    } else {
      geometry = new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK, 140, 118);
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, 0, (FRONT + BACK) / 2);
      const at = geometry.attributes.position;
      for (let i = 0; i < at.count; i++) at.setY(i, this.height(at.getX(i), at.getZ(i)));
      geometry.computeVertexNormals();
    }
    const at = geometry.attributes.position;
    const n = at.count;
    const plot = new Float32Array(n * 3);
    const mix = new Float32Array(n);
    this.near = new Int16Array(n);
    this.near2 = new Int16Array(n); // the food next nearest, and how far this point is from the line between the two
    this.edge = new Float32Array(n);
    this.gap = new Float32Array(n);
    this.bare = new Float32Array(n);
    const { items } = this.sim;
    const { foods } = PLACES[this.index];
    const spots = items.map(o => ({ x: o.x, y: this.height(o.x, o.z), z: o.z, r: o.size / 2, wide: this.kind.plots?.[foods[o.kind].id] || (this.index === 6 && 1), color: new THREE.Color(PLOT_TINT[foods[o.kind].id] || this.kind.plot || '#fff') }));
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      let [gap, near, gap2, near2, plotGap, best] = [1e9, 0, 1e9, 0, 1e9, null];
      spots.forEach((s, k) => {
        const d = Math.hypot(x - s.x, y - s.y, z - s.z) - s.r;
        if (d < gap) [gap2, near2, gap, near] = [gap, near, d, k];
        else if (d < gap2) [gap2, near2] = [d, k];
        if (s.wide && d - s.wide < plotGap) [plotGap, best] = [d - s.wide, s];
      });
      this.near[i] = near;
      this.gap[i] = gap;
      this.near2[i] = near2;
      this.edge[i] = Math.min(0.5, (gap2 - gap) * 0.7);
      mix[i] = best ? clamp(0.5 - plotGap * 0.7, 0, 1) : 0;
      if (planet) {
        // The far side has land too, though nobody can reach a crumb of it until the end.
        const far = clamp((gap - 3) / 4, 0, 1);
        mix[i] = Math.max(mix[i], far * clamp(Math.sin(x * 0.31 + 1) + Math.sin(y * 0.27 + z * 0.2) + Math.sin(z * 0.33 - x * 0.12) - 0.1, 0, 1));
      }
      if (best) plot.set([best.color.r, best.color.g, best.color.b], i * 3);
    }
    geometry.setAttribute('aPlot', new THREE.BufferAttribute(plot, 3));
    geometry.setAttribute('aMix', new THREE.BufferAttribute(mix, 1));
    this.bareAt = new THREE.BufferAttribute(this.bare, 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aBare', this.bareAt);
    this.ground = geometry;
    this.setBare(true);

    const material = new THREE.MeshLambertMaterial();
    material.defines = { PLACE: this.index };
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aPlot; attribute float aMix; attribute float aBare; varying vec3 vPlot; varying float vMix; varying float vBare; varying vec3 vAt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlot = aPlot; vMix = aMix; vBare = aBare; vAt = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPlot; varying float vMix; varying float vBare; varying vec3 vAt;\n${NOISE}\n${GROUND}`)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 at = vAt.xz + vec2(0.0, vAt.y * ${planet ? '0.9' : '0.0'});
          float n = noise2(at * 1.7) * 0.65 + noise2(at * 5.3) * 0.35;
          vec3 shown = ground(at, n);
          shown = mix(shown, vPlot * (0.92 + 0.14 * n), smoothstep(0.44, 0.52, vMix + (n - 0.5) * 0.3));
          float eaten = vBare + (n - 0.5) * 0.55;
          vec3 sand = ${glsl(SAND)} * (0.9 + 0.2 * n);
          shown = mix(shown, sand * 0.72, smoothstep(0.4, 0.46, eaten));
          shown = mix(shown, sand, smoothstep(0.47, 0.52, eaten));
          diffuseColor.rgb = shown;`,
        );
    };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    place.add(mesh);
    this.addSoil(planet);
  }
  // The cut face, its sides, and around it the plastic frame of a toy ant farm.
  addSoil(planet) {
    const at = [];
    const colors = [];
    const [pale, dark, line] = [SAND, '#c99a5c', '#b98a50'].map(c => new THREE.Color(c));
    const c = new THREE.Color();
    const push = (x, y, z) => {
      at.push(x, y, z);
      const wave = Math.sin(x * 0.35 + z * 0.2) * 0.3 + Math.sin(x * 0.9 + 2) * 0.12;
      c.copy(pale).lerp(dark, clamp(-y / 13, 0, 1));
      if (Math.sin((y + wave) * 2.6) > 0.72) c.lerp(line, 0.4);
      colors.push(c.r, c.g, c.b);
    };
    const strip = (a, b, bottom, steps) => {
      // a and b are ends of the top edge, each [x, z].
      for (let i = 0; i < steps; i++) {
        const [p, q] = [i / steps, (i + 1) / steps].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        const [tp, tq] = [this.height(...p), this.height(...q)];
        for (let k = 0; k < 40; k++) {
          const [y0, y1] = [k / 40, (k + 1) / 40];
          const [p0, p1, q0, q1] = [tp + (bottom - tp) * y0, tp + (bottom - tp) * y1, tq + (bottom - tq) * y0, tq + (bottom - tq) * y1];
          push(p[0], p0, p[1]), push(p[0], p1, p[1]), push(q[0], q0, q[1]);
          push(q[0], q0, q[1]), push(p[0], p1, p[1]), push(q[0], q1, q[1]);
        }
      }
    };
    if (planet) {
      const radius = Math.sqrt(this.R ** 2 - (FRONT - 2) ** 2);
      const disc = new THREE.RingGeometry(0.01, radius, 120, 60).toNonIndexed().attributes.position;
      for (let i = 0; i < disc.count; i++) {
        const [x, y] = [disc.getX(i), disc.getY(i) - this.base];
        push(x, y, FRONT);
        // Deeper than any colony has dug, the planet is hot.
        const hot = clamp((9 - Math.hypot(x, y + this.base)) / 2.5, 0, 1);
        const k = colors.length - 3;
        c.setRGB(...colors.slice(k)).lerp(new THREE.Color('#ff7a2e'), hot).toArray(colors, k);
      }
    } else {
      strip([-SIDE, FRONT], [SIDE, FRONT], DEEP, 60);
      strip([-SIDE, BACK], [-SIDE, FRONT], DEEP, 24);
      strip([SIDE, FRONT], [SIDE, BACK], DEEP, 24);
      const green = '#1f8f52';
      const frame = [B(SIDE * 2 + 1.6, 0.9, 1.5, green, 0, DEEP - 0.5, FRONT - 0.1), B(SIDE * 2 + 3, 0.5, 5, '#187544', 0, DEEP - 0.95, FRONT - 1.4), B(0.8, -DEEP + 0.5, 1.1, green, -SIDE - 0.35, DEEP - 0.2, FRONT), B(0.8, -DEEP + 0.5, 1.1, green, SIDE + 0.35, DEEP - 0.2, FRONT), S(0.62, '#2bab66', -SIDE - 0.35, 0.5, FRONT, 1, 1, 1, 2), S(0.62, '#2bab66', SIDE + 0.35, 0.5, FRONT, 1, 1, 1, 2)];
      this.place.add(new THREE.Mesh(mergeGeometries(frame), this.solid));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    this.place.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
    if (planet) {
      const stars = new Float32Array(1500);
      for (let i = 0; i < 500; i++) {
        const a = Math.random() * TURN;
        const y = Math.random() * 2 - 1;
        const r = Math.sqrt(1 - y * y);
        stars.set([Math.cos(a) * r * 260, y * 260, Math.sin(a) * r * 260], i * 3);
      }
      const sky = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(stars, 3));
      this.place.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: '#fff4d8', size: 2, sizeAttenuation: false })));
    }
  }
  // The ground goes bare where food has gone. Returns whether anything is still changing.
  setBare(now) {
    const { items } = this.sim;
    let busy = false;
    for (let i = 0; i < this.bare.length; i++) {
      const o = items[this.near[i]];
      const eaten = 1 - o.left / o.full;
      const other = items[this.near2[i]].left <= 0;
      const want = o.left <= 0 ? (other ? 1 : 0.5 + this.edge[i]) : Math.max(other ? 0.5 - this.edge[i] : 0, clamp(eaten * 1.2 - Math.max(0, this.gap[i]) * 0.45, 0, 0.9));
      const v = this.bare[i];
      if (Math.abs(want - v) < 0.004) continue;
      this.bare[i] = now ? want : v + (want - v) * 0.06;
      busy = true;
    }
    if (busy) this.bareAt.needsUpdate = true;
    return busy;
  }
  model(id) {
    if (!this.models[id]) {
      this.models[id] = model(id);
      this.models[id].userData.kept = true;
    }
    return this.models[id];
  }
  // Food vanishes in bites, from the top down.
  biteMaterial(Material, top) {
    const material = new Material(Material === THREE.MeshDepthMaterial ? {} : { vertexColors: true, side: THREE.DoubleSide });
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aEaten; varying float vEaten; varying vec3 vRaw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEaten = aEaten; vRaw = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vEaten; varying vec3 vRaw;
          float bitten(vec3 p) {
            vec3 q = p * 3.3, i = floor(q - 0.5);
            float d = 9.0;
            for (int k = 0; k < 8; k++) {
              vec3 c = i + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
              vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
              d = min(d, distance(q, c + 0.25 + h * 0.5));
            }
            return p.y / ${top.toFixed(3)} * 0.6 + (1.0 - min(d, 1.0)) * 0.4;
          }`,
        )
        .replace(
          Material === THREE.MeshDepthMaterial ? '#include <map_fragment>' : '#include <color_fragment>',
          `#include <${Material === THREE.MeshDepthMaterial ? 'map' : 'color'}_fragment>
          if (vEaten > 0.004) {
            float over = bitten(vRaw) - (1.0 - vEaten * 0.97);
            if (over > 0.0) discard;
            ${Material === THREE.MeshDepthMaterial ? '' : 'if (over > -0.022) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.78), 0.65); if (!gl_FrontFacing) diffuseColor.rgb = diffuseColor.rgb * 0.55 + vec3(0.16, 0.1, 0.05);'}
          }`,
        );
    };
    material.customProgramCacheKey = () => `bite${top.toFixed(3)}`;
    return material;
  }
  addFoods() {
    const { items } = this.sim;
    this.foods = PLACES[this.index].foods.map((food, kind) => {
      const list = items.map((o, i) => i).filter(i => items[i].kind === kind);
      const geometry = this.model(food.id).clone();
      const top = geometry.boundingBox.max.y;
      const eaten = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('aEaten', eaten);
      const mesh = new THREE.InstancedMesh(geometry, this.biteMaterial(THREE.MeshLambertMaterial, top), list.length);
      mesh.customDepthMaterial = this.biteMaterial(THREE.MeshDepthMaterial, top);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const tints = TINTS[food.id];
      list.forEach((i, k) => {
        mesh.setMatrixAt(k, this.stand(items[i], items[i].turn, items[i].size));
        if (tints) mesh.setColorAt(k, new THREE.Color(tints[i % tints.length]));
      });
      this.place.add(mesh);
      return { mesh, list, eaten, top };
    });
    this.tops = items.map(o => this.foods[o.kind].top * o.size);
  }
  stand(at, turn, size, lift = 0) {
    const up = this.normal(at.x, at.z, V(0, 1, 0));
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn));
    return new THREE.Matrix4().compose(V(at.x, this.height(at.x, at.z) - 0.02, at.z).addScaledVector(up, lift), q, V(size, size, size));
  }
  addGuards() {
    this.guards = [];
    this.sim.items.forEach((o, i) => {
      if (!o.guard || o.guard.hp <= 0) return;
      const mesh = new THREE.Mesh(this.model(o.guard.id), this.solid);
      const to = Math.atan2(HOLE.z - o.z, HOLE.x - o.x);
      const reach = o.size / 2 + 1.1;
      const at = { x: clamp(o.x + Math.cos(to) * reach, -FIELD.x, FIELD.x), z: o.z + Math.sin(to) * reach };
      const size = 1.9 + o.guard.power * 1.1;
      mesh.castShadow = true;
      mesh.matrixAutoUpdate = false;
      this.place.add(mesh);
      this.guards.push({ i, mesh, at, size, face: -to, flies: o.guard.id === 'wasp', fall: 0 });
    });
  }
  setHole() {
    if (!this.hole) {
      this.hole = new THREE.Group();
      this.hole.add(new THREE.Mesh(mergeGeometries([part(new THREE.TorusGeometry(0.75, 0.32, 6, 16).rotateX(Math.PI / 2).scale(1.15, 0.8, 1), '#dcbb7c', 0, 0.02, 0), ...each(9, (i, a) => S(0.13, '#c9a261', Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.05, 1, 1, 1, 0)), C(0.72, 0.72, 0.02, 14, '#3a2418', 0, 0.08)]), this.solid));
      this.scene.add(this.hole);
    }
    this.hole.position.set(HOLE.x, this.height(HOLE.x, HOLE.z), HOLE.z);
  }

  // ---- the nest, painted on a sheet just in front of the soil
  addNestFace() {
    this.paper = document.createElement('canvas');
    this.scaleN = 64;
    this.paper.width = 30 * this.scaleN;
    this.paper.height = 14.6 * this.scaleN;
    this.paperTexture = new THREE.CanvasTexture(this.paper);
    this.paperTexture.colorSpace = THREE.SRGBColorSpace;
    this.paperTexture.anisotropy = 4;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(30, 14.6), new THREE.MeshBasicMaterial({ map: this.paperTexture, transparent: true, depthWrite: false }));
    this.face.position.set(0, 3.7 - 7.3, FRONT + 0.03);
    this.scene.add(this.face);
  }
  cellAt(cell) {
    return { x: ((cell % COLS) - 3) * CELL.w, y: CELL.top - (row(cell) + 0.5) * CELL.h };
  }
  // The tunnels ants take: each chamber's neighbour on the shortest way out.
  tunnels() {
    const { nest, queue } = this.sim;
    const from = { [GATE]: -1 };
    const list = [GATE];
    for (const i of list)
      for (const j of neighbours(i))
        if (!(j in from) && (nest[j] || queue.some(q => q.cell === j))) {
          from[j] = i;
          list.push(j);
        }
    return from;
  }
  paintNest() {
    const { sim } = this;
    const key = [sim.nest, sim.queue.map(q => [q.cell, Math.floor((q.left / q.work) * 16)]), this.selected, sim.rows, this.index, sim.dug].join('|');
    if (key === this.nestKey) return;
    this.nestKey = key;
    this.ways = this.tunnels();
    const k = this.scaleN;
    const g = this.paper.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.paper.width, this.paper.height);
    g.setTransform(k, 0, 0, k, 15 * k, 3.7 * k); // now in units, with y pointing down
    const at = cell => {
      const p = this.cellAt(cell);
      return [p.x, -p.y];
    };
    const rnd = dice(77).fraction;
    const blob = (x, y, w, h) => {
      g.beginPath();
      g.ellipse(x, y, w, h, 0, 0, TURN);
      g.fill();
    };
    // Soil too hard to dig yet.
    if (sim.rows < ROWS) {
      const y = -CELL.top + sim.rows * CELL.h + 0.08;
      g.fillStyle = 'rgba(105, 72, 42, 0.42)';
      g.fillRect(this.index === 6 ? -13.4 : -15, y, this.index === 6 ? 26.8 : 30, 11 - y);
      g.fillStyle = 'rgba(80, 52, 30, 0.35)';
      for (let i = 0; i < 70; i++) blob(-13 + rnd() * 26, y + 0.2 + rnd() * (10.3 - y), 0.2 + rnd() * 0.4, 0.12 + rnd() * 0.22);
    }
    // Tunnels.
    const top = this.height(0, FRONT);
    const way = (width, color) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = 'round';
      for (const j in this.ways) {
        const i = this.ways[j];
        const [x, y] = at(+j);
        g.beginPath();
        if (i < 0) g.moveTo(0, -top + 0.1);
        else g.moveTo(...at(i));
        g.lineTo(x, y);
        g.stroke();
      }
    };
    way(0.78, '#a8763f');
    way(0.56, '#4a2d1c');
    sim.nest.forEach((kind, cell) => {
      const [x, y] = at(cell);
      const digging = sim.queue.find(q => q.cell === cell);
      if (kind || digging) {
        const size = kind ? 1 : 0.35 + 0.6 * (1 - digging.left / digging.work);
        const [w, h] = kind === 'gate' ? [1, 0.6] : [1.62 * size, 0.92 * size];
        g.fillStyle = '#a8763f';
        blob(x, y, w + 0.1, h + 0.1);
        g.fillStyle = kind ? '#4a2d1c' : '#6b4427';
        blob(x, y, w, h);
        g.save();
        g.beginPath();
        g.ellipse(x, y, w, h, 0, 0, TURN);
        g.clip();
        if (kind) this.furnish(g, kind, x, y, rnd, blob);
        g.restore();
      }
      if (!kind && !digging && sim.canDig(cell)) {
        g.setLineDash([0.22, 0.2]);
        g.lineWidth = 0.08;
        g.strokeStyle = 'rgba(86, 54, 28, 0.75)';
        g.beginPath();
        g.ellipse(x, y, 1.45, 0.8, 0, 0, TURN);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = 'rgba(86, 54, 28, 0.75)';
        g.fillRect(x - 0.24, y - 0.045, 0.48, 0.09);
        g.fillRect(x - 0.045, y - 0.24, 0.09, 0.48);
      }
      if (cell === this.selected) {
        g.lineWidth = 0.16;
        g.strokeStyle = '#e5352b';
        g.beginPath();
        g.ellipse(x, y, 1.72, 1.02, 0, 0, TURN);
        g.stroke();
      }
      if (CHAMBERS[kind]) {
        const bonus = Math.round((sim.worth(cell) / (SPECIES[sim.species].chamber || 1) - 1) * 100);
        if (bonus > 0) {
          g.font = '800 0.5px system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const text = `+${bonus}%`;
          const half = g.measureText(text).width / 2 + 0.16;
          g.fillStyle = '#fff3cf';
          g.beginPath();
          g.roundRect(x + 1.2 - half, y - 1.06, half * 2, 0.6, 0.2);
          g.fill();
          g.fillStyle = '#7a1f16';
          g.fillText(text, x + 1.2, y - 0.74);
        }
      }
    });
    this.paperTexture.needsUpdate = true;
  }
  furnish(g, kind, x, y, rnd, blob) {
    const some = (n, w, h, fn) => {
      for (let i = 0; i < n; i++) fn(x + (rnd() * 2 - 1) * w, y + (rnd() * 2 - 1) * h, i);
    };
    const floor = color => {
      g.fillStyle = color;
      blob(x, y + 0.85, 1.7, 0.6);
    };
    if (kind === 'gallery') {
      floor('#6d4629');
      g.fillStyle = '#d9b071';
      for (let i = 0; i < 4; i++) g.fillRect(x - 1.15 + i * 0.7, y - 0.8, 0.11, 1.35);
    } else if (kind === 'nursery') {
      floor('#7c5330');
      some(20, 1, 0.26, (a, b, i) => {
        g.fillStyle = i % 4 ? '#fff9ec' : '#f1dfc0';
        g.beginPath();
        g.ellipse(a, b + 0.3, 0.2, 0.125, rnd() * 3, 0, TURN);
        g.fill();
      });
    } else if (kind === 'larder') {
      floor('#7c5330');
      some(20, 1.05, 0.25, (a, b, i) => {
        g.fillStyle = ['#e8a94a', '#e23b3b', '#ffffff', '#8f55b0', '#f7c542'][i % 5];
        const s = 0.2 + rnd() * 0.14;
        g.fillRect(a - s / 2, b + 0.26, s, s);
      });
    } else if (kind === 'garden') {
      floor('#5d7a35');
      some(17, 1.1, 0.35, (a, b, i) => {
        g.fillStyle = i % 3 ? '#e9efd9' : '#b7d3a4';
        blob(a, b + 0.24, 0.24, 0.19);
      });
    } else if (kind === 'barracks') {
      floor('#7d2c20');
      g.strokeStyle = '#f0a48f';
      g.lineWidth = 0.13;
      for (const s of [-0.62, 0.05, 0.72]) {
        for (const d of [-1, 1]) {
          g.beginPath();
          g.moveTo(x + s + d * 0.28, y - 0.45);
          g.quadraticCurveTo(x + s + d * 0.34, y + 0.2, x + s - d * 0.1, y + 0.45);
          g.stroke();
        }
      }
    } else if (kind === 'gland') {
      floor('#8c2f63');
      g.strokeStyle = '#ff8cc3';
      g.lineWidth = 0.11;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(x - 0.9 + i * 0.6, y + 0.1, 0.24, 0, 5);
        g.stroke();
      }
    } else if (kind === 'queen') {
      floor('#8a5a30');
      g.fillStyle = ANT_COLORS[this.sim.species];
      blob(x - 0.62, y + 0.12, 0.72, 0.42);
      blob(x + 0.22, y + 0.1, 0.26, 0.2);
      blob(x + 0.66, y + 0.02, 0.23, 0.22);
      g.fillStyle = 'rgba(255, 220, 160, 0.4)';
      for (const s of [-1, -0.7, -0.4]) g.fillRect(x + s, y - 0.24, 0.08, 0.72);
      g.fillStyle = '#ffc93a';
      g.beginPath();
      g.moveTo(x + 0.48, y - 0.18);
      for (const [a, b] of [[0.44, -0.5], [0.58, -0.36], [0.67, -0.56], [0.77, -0.36], [0.9, -0.5], [0.86, -0.18]]) g.lineTo(x + a, y + b);
      g.fill();
      g.strokeStyle = ANT_COLORS[this.sim.species];
      g.lineWidth = 0.07;
      for (const s of [0.05, 0.25, 0.45]) {
        g.beginPath();
        g.moveTo(x + s, y + 0.2);
        g.lineTo(x + s - 0.12, y + 0.62);
        g.stroke();
      }
    }
  }

  // ---- ants
  addAnts() {
    const n = MAX_ANTS + NEST_ANTS;
    this.pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); // x, y, z, heading
    this.gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); // steps, size, 1 when on the cut face
    this.load = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); // colour, size
    this.antUniforms = { uCentre: { value: V(0, -NO_DOME, 0) }, uAnt: { value: new THREE.Color() } };
    const place = carry => `
      vec3 up = aGait.z > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(aPose.xyz - uCentre);
      vec3 ahead = aGait.z > 0.5 ? vec3(cos(aPose.w), sin(aPose.w), 0.0) : vec3(cos(aPose.w), 0.0, sin(aPose.w));
      ahead = normalize(ahead - up * dot(ahead, up));
      mat3 frame = mat3(ahead, up, cross(ahead, up));
      vec3 raw = position${carry ? ' * aLoad.w' : ''};
      ${carry ? 'raw += vec3(0.44, 0.3, 0.0);' : 'raw.x += aLeg * sin(aGait.x) * 0.09; raw.y += abs(aLeg) * max(0.0, cos(aGait.x) * sign(aLeg)) * 0.05;'}`;
    const patch = carry => shader => {
      Object.assign(shader.uniforms, this.antUniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec4 aPose; attribute vec3 aGait; uniform vec3 uCentre; uniform vec3 uAnt; ${carry ? 'attribute vec4 aLoad;' : 'attribute float aLeg;'}`)
        .replace('#include <beginnormal_vertex>', `${place(carry)}\nvec3 objectNormal = frame * normal;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = aPose.xyz + frame * raw * aGait.y;')
        .replace('#include <color_vertex>', carry ? 'vColor = vec4(aLoad.rgb, 1.0);' : 'vColor = vec4(color.rgb * uAnt, 1.0);');
    };
    const make = (geometry, carry) => {
      const g = new THREE.InstancedBufferGeometry();
      g.index = geometry.index;
      for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
      g.setAttribute('aPose', this.pose).setAttribute('aGait', this.gait);
      if (carry) g.setAttribute('aLoad', this.load);
      g.instanceCount = 0;
      const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: carry ? THREE.FrontSide : THREE.DoubleSide });
      material.onBeforeCompile = patch(carry);
      material.customProgramCacheKey = () => `ant${carry}`;
      const mesh = new THREE.Mesh(g, material);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      return mesh;
    };
    this.fineAnts = make(antModel(false), false);
    this.plainAnts = make(antModel(true), false);
    this.loads = make(part(new THREE.IcosahedronGeometry(0.17, 0), '#fff', 0, 0, 0), true);
    // Each ant: where on its route it is, which way it is going and what it carries.
    this.a = { target: new Int16Array(n), t: new Float32Array(n), back: new Uint8Array(n), lane: new Float32Array(n), pace: new Float32Array(n), role: new Uint8Array(n), wait: new Float32Array(n) };
    this.walkers = 0;
    this.nestAnts = Array.from({ length: NEST_ANTS }, () => ({ path: [], leg: 0, t: 0, x: 0, y: 0, wait: Math.random() * 4 }));
  }
  resetAnts() {
    const { a } = this;
    for (let i = 0; i < a.t.length; i++) {
      a.target[i] = -1;
      a.t[i] = 0;
      a.back[i] = 0;
      a.lane[i] = (Math.random() + Math.random() - 1) * 0.5;
      a.pace[i] = 0.85 + Math.random() * 0.3;
      a.wait[i] = Math.random() * 1.5;
    }
    this.walkers = 0;
    for (const w of this.nestAnts) w.path.length = 0;
    this.antUniforms.uAnt.value.set(ANT_COLORS[this.sim.species]);
  }
  // A path from the nest to a food, bent around whatever stands in the way.
  route(target) {
    if (this.routes[target]) return this.routes[target];
    const { items } = this.sim;
    const end = items[target];
    const n = 25;
    const to = Math.atan2(end.z - HOLE.z, end.x - HOLE.x);
    const stop = { x: end.x - Math.cos(to) * end.size * 0.36, z: end.z - Math.sin(to) * end.size * 0.36 };
    const p = Array.from({ length: n }, (_, i) => ({ x: HOLE.x + ((stop.x - HOLE.x) * i) / (n - 1), z: HOLE.z + ((stop.z - HOLE.z) * i) / (n - 1) }));
    const blocks = items.filter((o, i) => i !== target && o.left > 0);
    for (let pass = 0; pass < 36; pass++) {
      for (let i = 1; i < n - 1; i++) {
        const q = p[i];
        q.x += ((p[i - 1].x + p[i + 1].x) / 2 - q.x) * 0.5;
        q.z += ((p[i - 1].z + p[i + 1].z) / 2 - q.z) * 0.5;
        for (const o of blocks) {
          const r = o.size * 0.5 + 0.35;
          const [dx, dz] = [q.x - o.x, q.z - o.z];
          const d = Math.hypot(dx, dz);
          if (d >= r) continue;
          // Slide to the side of the straight line that the block's middle is not on.
          const s = (o.x - HOLE.x) * Math.sin(to) - (o.z - HOLE.z) * Math.cos(to) > 0 ? -1 : 1;
          q.x += ((d > 0.05 ? dx / d : 0) + Math.sin(to) * s * 0.8) * (r - d) * 0.8;
          q.z += ((d > 0.05 ? dz / d : 0) - Math.cos(to) * s * 0.8) * (r - d) * 0.8;
        }
        q.x = clamp(q.x, -SIDE + 0.6, SIDE - 0.6);
        q.z = clamp(q.z, BACK + 0.6, FRONT - 0.7);
      }
    }
    let length = 0;
    for (let i = 0; i < n; i++) {
      const q = p[i];
      q.y = this.height(q.x, q.z);
      const next = p[Math.min(n - 1, i + 1)];
      const prev = p[Math.max(0, i - 1)];
      q.a = Math.atan2(next.z - prev.z, next.x - prev.x);
      if (i) length += Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z);
    }
    const kind = PLACES[this.index].foods[end.kind];
    return (this.routes[target] = { p, length: Math.max(1, length), color: new THREE.Color(FOOD_COLORS[kind.id] || '#e8c48a') });
  }
  antCount() {
    const { ants } = this.sim;
    const out = ants * (1 - this.sim.share.nurse * 0.7 - this.sim.share.dig * 0.5);
    return Math.floor(Math.min(MAX_ANTS * this.quality, out < 50 ? out : 50 * (out / 50) ** 0.36));
  }
  moveAnts(dt) {
    const { a, sim } = this;
    const { items } = sim;
    const [pose, gait, load] = [this.pose.array, this.gait.array, this.load.array];
    const want = this.travel ? 0 : this.antCount();
    this.walkers += clamp(want - this.walkers, -40, Math.max(1, want * dt * 0.7));
    const n = Math.max(0, Math.floor(this.walkers));
    // Which food the next ants out of the nest will go for.
    const open = [];
    let sum = 0;
    items.forEach((o, i) => {
      if (o.left <= 0 || !(o.ants > 0)) return;
      sum += o.ants;
      open.push([sum, i]);
    });
    const size = this.kind.ant;
    const speed = Math.min(7, 2 + sim.fx.speed * 0.35) * (0.6 + size * 0.4);
    const fight = sim.fight ? this.guards.find(g => g.i === sim.fight.i) : null;
    const soldiers = Math.floor(n * clamp(sim.share.guard * 0.8, 0, 0.45));
    let k = 0;
    for (let i = 0; i < n; i++) {
      let x, y, z, w;
      let shown = size;
      if (i < soldiers) {
        // Soldiers stand around the nest, or around what they are fighting.
        const c = fight ? fight.at : HOLE;
        const spread = Math.abs(Math.sin(i * 78.233) * 437.585) % 1;
        const angle = i * 2.39996 + this.time * (fight ? 0.7 : 0.12) * (i % 2 ? 1 : -1);
        const r = fight ? fight.size * 0.42 + spread * (0.8 + size) : 1.6 + spread * (1 + Math.min(1.2, soldiers * 0.004));
        const tx = clamp(c.x + Math.cos(angle) * r * 1.2, -SIDE + 0.4, SIDE - 0.4);
        let tz = c.z + Math.sin(angle) * r;
        if (tz > FRONT - 0.4) tz = 2 * FRONT - 0.8 - tz;
        x = pose[k * 4] || HOLE.x;
        z = pose[k * 4 + 2] || HOLE.z;
        const [dx, dz] = [tx - x, tz - z];
        const d = Math.hypot(dx, dz);
        const go = Math.min(1, (speed * 1.6 * dt) / Math.max(d, 0.001));
        x += dx * go;
        z += dz * go;
        y = this.height(x, z);
        w = fight && d < 0.7 ? Math.atan2(c.z - z, c.x - x) : Math.atan2(dz, dx);
        gait[k * 3] += Math.min(d, speed * 1.6 * dt) * (16 / size) + (fight ? dt * 9 : 0);
        shown = size * 1.3;
        load[k * 4 + 3] = 0;
        a.target[i] = -1;
        a.wait[i] = 0;
      } else {
        if (a.wait[i] > 0) {
          a.wait[i] -= dt;
          if (a.target[i] < 0 || a.t[i] <= 0) {
            gait[k * 3 + 1] = 0;
            load[k * 4 + 3] = 0;
            pose[k * 4] = 0;
            k++;
            continue;
          }
        }
        if (a.target[i] < 0) {
          if (!open.length) {
            gait[k * 3 + 1] = 0;
            load[k * 4 + 3] = 0;
            k++;
            continue;
          }
          const pick = Math.random() * sum;
          a.target[i] = open.find(o => o[0] >= pick)?.[1] ?? open[0][1];
          a.t[i] = 0;
          a.back[i] = 0;
        }
        const o = items[a.target[i]];
        const way = this.route(a.target[i]);
        const boost = o.scent > 0 ? 1.5 : 1;
        if (a.wait[i] <= 0) {
          const step = (speed * boost * a.pace[i] * dt) / way.length;
          a.t[i] += a.back[i] ? -step : step;
          gait[k * 3] += (step * way.length * 16) / size;
          if (a.t[i] >= 1) {
            a.t[i] = 1;
            a.back[i] = 1;
            a.wait[i] = 0.25 + Math.random() * 0.3;
            const tint = 0.8 + Math.random() * 0.4;
            load.set([way.color.r * tint, way.color.g * tint, way.color.b * tint, o.left > 0 || Math.random() < 0.5 ? 0.8 + Math.random() * 0.5 : 0], k * 4);
          } else if (a.back[i] && a.t[i] <= 0) {
            a.target[i] = -1;
            a.wait[i] = Math.random() * 0.8;
          }
        }
        if (!a.back[i]) load[k * 4 + 3] = 0;
        const f = clamp(a.t[i], 0, 1) * (way.p.length - 1);
        const j = Math.min(way.p.length - 2, Math.floor(f));
        const [p, q] = [way.p[j], way.p[j + 1]];
        const u = f - j;
        // Out on one side of the trail and home on the other, fanning out at the food.
        const wide = (a.lane[i] * (0.7 + a.t[i] * o.size * 0.55) + (a.back[i] ? 0.13 : -0.13) + Math.sin(f * 1.3 + i) * 0.06) * Math.min(1, a.t[i] * 6);
        x = p.x + (q.x - p.x) * u - Math.sin(p.a) * wide;
        z = p.z + (q.z - p.z) * u + Math.cos(p.a) * wide;
        z = Math.min(z, FRONT - 0.25);
        y = this.R === NO_DOME ? 0 : this.height(x, z);
        w = p.a + (a.back[i] ? Math.PI : 0) + Math.cos(f * 1.3 + i) * 0.12;
      }
      pose[k * 4] = x;
      pose[k * 4 + 1] = y;
      pose[k * 4 + 2] = z;
      pose[k * 4 + 3] = w;
      gait[k * 3 + 1] = shown;
      gait[k * 3 + 2] = 0;
      k++;
    }
    k = this.moveNestAnts(dt, k);
    const fine = k < LOW_ANTS && size > 0.55;
    this.fineAnts.visible = fine;
    this.plainAnts.visible = !fine;
    for (const m of [this.fineAnts, this.plainAnts, this.loads]) m.geometry.instanceCount = k;
    for (const b of [this.pose, this.gait, this.load]) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, k * b.itemSize);
      b.needsUpdate = true;
    }
    this.shownAnts = k;
  }
  moveNestAnts(dt, k) {
    if (this.travel || !this.ways) return k;
    const [pose, gait, load] = [this.pose.array, this.gait.array, this.load.array];
    const cells = Object.keys(this.ways).map(Number).filter(c => c !== GATE);
    const n = Math.min(NEST_ANTS, Math.floor(4 + this.sim.dug * 3), Math.ceil(this.sim.ants));
    const door = this.height(0, FRONT);
    for (let i = 0; i < n; i++) {
      const w = this.nestAnts[i];
      if (w.path.length < 2) {
        // A walk from one end of the tunnels to a chamber and back.
        let c = cells[Math.floor(Math.random() * cells.length)] ?? GATE;
        const path = [];
        const spread = () => (Math.random() - 0.5) * 0.34;
        const end = this.cellAt(c);
        path.push({ x: end.x + (Math.random() * 2 - 1) * 1.05, y: end.y - 0.15 + spread() });
        while (c >= 0 && c !== undefined) {
          const p = this.cellAt(c);
          path.push({ x: p.x + spread(), y: p.y + spread() });
          c = this.ways[c];
        }
        path.push({ x: spread(), y: door - 0.1 });
        w.path = [...path].reverse().concat(path.slice(0, -1));
        w.leg = 0;
        w.t = 0;
        w.carry = Math.random() < 0.6;
      }
      const [p, q] = [w.path[w.leg], w.path[w.leg + 1]];
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 0.01;
      w.t += (dt * 2.4) / d;
      const u = Math.min(1, w.t);
      const half = w.leg < w.path.length / 2 - 1;
      pose.set([p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, FRONT + 0.05, Math.atan2(q.y - p.y, q.x - p.x)], k * 4);
      gait[k * 3] += dt * 34;
      gait[k * 3 + 1] = Math.max(0.42, this.kind.ant * 0.62);
      gait[k * 3 + 2] = 1;
      const c = NEST_LOAD;
      load.set([c.r, c.g, c.b, w.carry && half ? 0.9 : 0], k * 4);
      k++;
      if (w.t >= 1) {
        w.t = 0;
        if (++w.leg >= w.path.length - 1) w.path = [];
      }
    }
    return k;
  }

  // ---- scent trails
  addBits() {
    this.trails = Array.from({ length: 8 }, () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 2 * 3), 3));
      g.setAttribute('aAlong', new THREE.BufferAttribute(new Float32Array(25 * 2 * 2), 2));
      g.setIndex(Array.from({ length: 24 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]).flat());
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uScent: { value: 1 }, uColor: { value: new THREE.Color(SCENT) } },
        vertexShader: 'attribute vec2 aAlong; varying vec2 vAlong; void main() { vAlong = aAlong; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vAlong; uniform float uTime, uScent; uniform vec3 uColor;
          void main() {
            float across = 1.0 - abs(vAlong.y);
            float dash = smoothstep(0.35, 0.6, abs(fract(vAlong.x * 0.8 - uTime * 1.6 - across * 0.35) - 0.5) * 2.0);
            gl_FragColor = vec4(uColor, smoothstep(0.0, 0.5, across) * (0.22 + 0.5 * dash) * (0.25 + 0.75 * uScent));
            #include <colorspace_fragment>
          }`,
      });
      const mesh = new THREE.Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      return mesh;
    });
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: false }));
    this.halo.renderOrder = 4;
    this.halo.visible = false;
    this.scene.add(this.halo);
    this.chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial(), 220);
    this.chips.frustumCulled = false;
    this.chips.count = 0;
    this.chips.setColorAt(0, new THREE.Color());
    this.scene.add(this.chips);
  }
  drawTrails() {
    const { items } = this.sim;
    const list = this.travel ? [] : items.map((o, i) => i).filter(i => items[i].scent > 0).slice(0, this.trails.length);
    const key = list.join();
    this.trails.forEach((mesh, k) => {
      mesh.visible = k < list.length;
      if (!mesh.visible) return;
      mesh.material.uniforms.uTime.value = this.time;
      mesh.material.uniforms.uScent.value = items[list[k]].scent;
      if (key === this.marked && this.routes[list[k]] === mesh.userData.way) return;
      const way = (mesh.userData.way = this.route(list[k]));
      const at = mesh.geometry.attributes.position;
      const along = mesh.geometry.attributes.aAlong;
      way.p.forEach((p, i) => {
        for (const s of [-1, 1]) {
          const [x, z] = [p.x - Math.sin(p.a) * s * 0.42, p.z + Math.cos(p.a) * s * 0.42];
          at.setXYZ(i * 2 + (s + 1) / 2, x, this.height(x, z) + 0.05, z);
          along.setXY(i * 2 + (s + 1) / 2, (way.length * i) / 24, s);
        }
      });
      at.needsUpdate = along.needsUpdate = true;
    });
    this.marked = key;
  }
  burst(x, z, color, n = 14, power = 1) {
    const y = this.height(x, z) + 0.4;
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.puffs.length < 220; i++) {
      const a = Math.random() * TURN;
      const v = (1 + Math.random() * 3) * power;
      this.puffs.push({ x, y, z, vx: Math.cos(a) * v, vy: (3 + Math.random() * 4) * power, vz: Math.sin(a) * v, life: 0.9 + Math.random() * 0.5, c });
    }
  }
  drawChips(dt) {
    this.puffs = this.puffs.filter(p => (p.life -= dt) > 0);
    const m = new THREE.Matrix4();
    this.puffs.forEach((p, i) => {
      p.vy -= 16 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = Math.min(1, p.life * 2);
      m.makeRotationY(p.life * 7).scale(V(s, s, s)).setPosition(p.x, Math.max(this.height(p.x, p.z), p.y), p.z);
      this.chips.setMatrixAt(i, m);
      this.chips.setColorAt(i, p.c);
    });
    this.chips.count = this.puffs.length;
    this.chips.instanceMatrix.needsUpdate = this.chips.instanceColor.needsUpdate = true;
  }

  // ---- visitors
  drawGuest() {
    const { guest } = this.sim;
    if (!guest || this.travel) return this.dropGuest();
    if (!this.guest) {
      this.guest = new THREE.Mesh(this.model(`guest${this.index}`), this.solid);
      this.guest.castShadow = true;
      this.guest.matrixAutoUpdate = false;
      this.scene.add(this.guest);
      this.guestSpin = 0;
    }
    const flies = this.index !== 0 && this.index !== 2;
    const lift = flies ? 2.4 + Math.sin(this.time * 2.5) * 0.35 : Math.abs(Math.sin(this.time * 9)) * 0.08;
    this.guestSpin *= 0.9;
    const wobble = 1 + this.guestSpin * 0.35;
    this.guest.matrix.copy(this.stand(guest, guest.from > 0 ? Math.PI : 0, 2.1 * wobble, lift));
    this.guestLift = lift;
  }
  dropGuest() {
    if (!this.guest) return;
    this.scene.remove(this.guest);
    this.guest = null;
  }
  drawGuards(dt) {
    for (const g of this.guards) {
      const o = this.sim.items[g.i];
      const fighting = this.sim.fight?.i === g.i;
      const beaten = o.guard.hp <= 0;
      g.hurt = Math.max(0, (g.hurt || 0) - dt * 4);
      if (beaten) g.fall = Math.min(1, g.fall + dt * 0.9);
      if (beaten && g.fall >= 1) {
        g.mesh.visible = false;
        continue;
      }
      const bob = Math.sin(this.time * (fighting ? 13 : 2) + g.i);
      const m = this.stand(g.at, g.face + bob * (fighting ? 0.25 : 0.06), g.size * (1 + g.hurt * 0.12) * (1 - g.fall * g.fall), g.flies ? 0.8 + bob * 0.2 : fighting ? Math.abs(bob) * 0.3 : 0);
      if (beaten) m.multiply(new THREE.Matrix4().makeRotationX(g.fall * 2.6));
      g.mesh.matrix.copy(m);
    }
  }

  // ---- camera
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || (w === this.w && h === this.h && this.dpr === devicePixelRatio)) return;
    [this.w, this.h, this.dpr] = [w, h, devicePixelRatio];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  turnBy(dx, dy) {
    this.aim.turn = clamp(this.aim.turn - dx * 0.005, -0.75, 0.75);
    this.aim.tilt = clamp(this.aim.tilt + dy * 0.004, -0.4, 0.75);
  }
  panBy(dx, dy) {
    const k = (2 * this.far * Math.tan((14 * Math.PI) / 180)) / this.h;
    this.aim.x -= dx * k;
    this.aim.y += dy * k;
    this.keepIn();
  }
  zoomBy(factor, px = this.w / 2, py = this.h / 2) {
    const before = this.aim.zoom;
    this.aim.zoom = clamp(before * factor, 0.55, 5);
    // Keep what is under the pointer where it is.
    const k = (2 * this.fit * Math.tan((14 * Math.PI) / 180)) / this.h;
    const shift = 1 / before - 1 / this.aim.zoom;
    this.aim.x += (px - this.w / 2) * k * shift;
    this.aim.y -= (py - this.h / 2) * k * shift;
    this.keepIn();
  }
  keepIn() {
    const room = Math.max(0, 1 - 1 / this.aim.zoom);
    this.aim.x = clamp(this.aim.x, -16 * room, 16 * room);
    this.aim.y = clamp(this.aim.y, -12 * room, 10 * room);
  }
  home() {
    Object.assign(this.aim, { turn: 0, tilt: 0, zoom: 1, x: 0, y: 0 });
  }
  place3(dt) {
    const l = this.look;
    for (const k in l) l[k] += (this.aim[k] - l[k]) * Math.min(1, dt * 9);
    const tall = this.w / this.h < 1;
    const up = (tall ? 0.66 : 0.56) + l.tilt;
    const dir = V(Math.sin(l.turn) * Math.cos(up), Math.sin(up), Math.cos(l.turn) * Math.cos(up));
    const right = V(Math.cos(l.turn), 0, -Math.sin(l.turn));
    const over = new THREE.Vector3().crossVectors(dir, right);
    // Stand just far enough back for the whole block to fit.
    const tanY = Math.tan((14 * Math.PI) / 180);
    const tanX = tanY * this.camera.aspect;
    const middle = V(0, -3.2, 0);
    let far = 0;
    const p = V(0, 0, 0);
    for (const x of [-SIDE - 1.2, SIDE + 1.2])
      for (const [y, z] of [[DEEP - 1, FRONT], [2.5, BACK], [1, FRONT]]) {
        p.set(x, y, z).sub(middle);
        const near = p.dot(dir);
        far = Math.max(far, Math.abs(p.dot(right)) / tanX + near, Math.abs(p.dot(over)) / (tanY * 0.93) + near);
      }
    this.fit = far;
    this.far = far / l.zoom;
    middle.addScaledVector(right, l.x).addScaledVector(over, l.y);
    this.camera.position.copy(middle).addScaledVector(dir, this.far);
    this.camera.lookAt(middle);
    this.camera.updateMatrixWorld();
  }
  screen(x, y, z) {
    const p = V(x, y, z).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h };
  }
  screenOf(i) {
    const o = this.sim.items[i];
    return this.screen(o.x, this.height(o.x, o.z) + this.tops[i], o.z);
  }
  // What lies under a point on the screen, with some slack for fingers.
  pick(px, py) {
    if (this.travel) return null;
    const { items, guest } = this.sim;
    const unit = this.h / (2 * Math.tan((14 * Math.PI) / 180) * this.far); // pixels to a unit
    const near = (x, lift, z, r) => {
      const s = this.screen(x, this.height(x, z) + lift, z);
      return Math.hypot(s.x - px, s.y - py) / Math.max(r * unit, 17);
    };
    if (guest && near(guest.x, this.guestLift + 0.8, guest.z, 1.7) < 1.15) return { type: 'guest' };
    let best = 1.12;
    let found = null;
    for (const g of this.guards) {
      if (items[g.i].guard.hp <= 0) continue;
      const d = near(g.at.x, g.size * 0.35, g.at.z, g.size * 0.6) * 0.8;
      if (d < best) [best, found] = [d, { type: 'guard', i: g.i }];
    }
    items.forEach((o, i) => {
      if (o.left <= 0) return;
      const d = near(o.x, this.tops[i] * 0.4, o.z, o.size * 0.55);
      if (d < best) [best, found] = [d, { type: o.guard && o.guard.hp > 0 ? 'guard' : 'food', i }];
    });
    if (found) return found;
    const ray = V((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const t = (FRONT - this.camera.position.z) / ray.z;
    if (t > 0) {
      const at = this.camera.position.clone().addScaledVector(ray, t);
      const c = Math.floor(at.x / CELL.w + 3.5);
      const r = Math.floor((CELL.top - at.y) / CELL.h);
      if (at.y < CELL.top && c >= 0 && c < COLS && r >= 0 && r < ROWS) return { type: 'cell', i: r * COLS + c };
    }
    return null;
  }

  // ---- a frame
  draw(dt) {
    if (!this.sim) return;
    this.time += dt;
    this.frame++;
    this.resize();
    this.place3(dt);
    if (this.travel) this.travelOn(dt);
    this.paintNest();
    for (const f of this.foods) {
      let changed = false;
      f.list.forEach((i, k) => {
        const o = this.sim.items[i];
        const eaten = 1 - o.left / o.full;
        if (Math.abs(f.eaten.array[k] - eaten) < 0.001 && !(o.left <= 0 && f.eaten.array[k] < 1)) return;
        f.eaten.array[k] = eaten;
        if (o.left <= 0) {
          f.mesh.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
          f.mesh.instanceMatrix.needsUpdate = true;
        }
        changed = true;
      });
      if (changed) f.eaten.needsUpdate = true;
    }
    if (this.frame % 3 === 0) this.setBare();
    this.moveAnts(dt);
    this.drawTrails();
    this.drawGuards(dt);
    this.drawGuest();
    this.drawChips(dt);
    const o = this.sim.items[this.hover];
    this.halo.visible = !!o && o.left > 0 && !this.travel;
    if (this.halo.visible) {
      const r = o.size * 0.62 + 0.15 + Math.sin(this.time * 5) * 0.04;
      this.halo.matrixAutoUpdate = false;
      this.halo.matrix.copy(this.stand(o, 0, r, 0.1));
    }
    if (this.frame % 4 === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
  // Pulls back until the old place is a bare speck by the nest and the new one fills the view.
  travelOn(dt) {
    const tr = this.travel;
    tr.t = Math.min(1, tr.t + dt / 3.2);
    const e = tr.t * tr.t * (3 - 2 * tr.t);
    const s = 16 ** -e;
    const about = (group, k, lift) => {
      const y = this.height(HOLE.x, HOLE.z);
      group.scale.setScalar(k);
      group.position.set(HOLE.x * (1 - k), y * (group === this.place ? 1 - k : 1) + lift, HOLE.z * (1 - k));
    };
    about(tr.old, s, 0.03);
    about(this.place, s * 16, 0);
    this.face.visible = this.hole.visible = tr.t > 0.86;
    if (tr.t >= 1) {
      this.discard(tr.old);
      this.place.scale.setScalar(1);
      this.place.position.set(0, 0, 0);
      this.travel = null;
    }
  }
}

const TURN = Math.PI * 2;
const NEST_LOAD = new THREE.Color('#fff3d9');
const FOOD_COLORS = {
  crumb: '#e0ab66', sugar: '#ffffff', seed: '#d8cfb8', fly: '#6d8f9c', raisin: '#7a4058', biscuit: '#dfa65c',
  berry: '#ea4a45', cheese: '#f7c542', egg: '#fff6e0', sandwich: '#f0c68b', grape: '#8b4fb0', pie: '#dda55c', cake: '#ff9dbb',
  flower: '#ff8fb5', cabbage: '#a6d274', bush: '#6cab54', gnome: '#dc3a2e', compost: '#8a6238', shed: '#c58a50', apple: '#e3402f',
  bin: '#5d9a6e', tree: '#6cab54', car: '#e86a55', house: '#f2dfc0', icecream: '#ffc2d8', bakery: '#e8c48a',
  block: '#d9a27e', tower: '#9fc4dc', park: '#8cc65a', market: '#f2f2ea', stadium: '#e6e2da', palace: '#f3e4bf',
  wood: '#4f9468', farm: '#e6c14a', town: '#f4e3c5', hill: '#94bf63', castle: '#c4c0b4', peak: '#dfe5ea',
  jungle: '#52a045', capital: '#aebccc', range: '#a39a9c', ice: '#eaf8ff', volcano: '#ff8c3a', pyramid: '#e3bd6b', lastcrumb: '#f0c68b',
};
