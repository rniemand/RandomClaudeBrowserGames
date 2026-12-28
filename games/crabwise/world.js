// Crabwise: everything 3D. Reads a Run (see sim.js) and draws it. It never changes the rules.

const LOOK = {
  // The day turns as the waves pass: dawn, noon, dusk, night. Each entry blends into the next.
  days: [
    { sky: '#f2c9a5', deep: '#1f6f78', shallow: '#4fa39d', sun: '#ffd9a8', sunPower: 2.6, sky2: '#fbe4cc', fill: 1.5 },
    { sky: '#b9dfe0', deep: '#15707f', shallow: '#4fb7ad', sun: '#fff3dc', sunPower: 3.0, sky2: '#dff3f2', fill: 1.7 },
    { sky: '#e58f6a', deep: '#234a66', shallow: '#4d7f8c', sun: '#ffb07a', sunPower: 2.6, sky2: '#f7c2a0', fill: 1.3 },
    { sky: '#1d2f4a', deep: '#0c2036', shallow: '#24506a', sun: '#a9c8ff', sunPower: 1.7, sky2: '#6f8fc0', fill: 1.35 },
  ],
  wavesPerDay: 16,
  stone: ['#b5ab98', '#a89e8c', '#c0b7a5', '#9d9484', '#aca18b'],
};

// Glues coloured parts into one geometry. `step` makes a part move like a leg; its value sets the timing.
function part(geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], step = 0 } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...size),
    ),
  );
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('aStep', new THREE.BufferAttribute(new Float32Array(n).fill(step), 1));
  return g;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const tube = (top, bottom, h, n = 8) => new THREE.CylinderGeometry(top, bottom, h, n);

// `up` tips the pincers from pointing ahead (0) towards the sky (1), which suits the big ones.
const clawParts = (side, c, k = 1, up = 0) => [
  part(tube(0.07, 0.09, 0.45, 5), c.dark, { at: [side * 0.55, 0.32, 0.38], turn: [1.2, 0, side * -0.5] }),
  part(ball(0.2 * k, 7, 5), c.shell, { at: [side * 0.68, 0.42, 0.66], size: [0.95, 0.8, 1.25] }),
  part(new THREE.ConeGeometry(0.11 * k, 0.4 * k, 5), c.shell, {
    at: [side * (0.76 + up * 0.06), 0.46 + up * 0.3 * k, 0.96 - up * 0.2],
    turn: [1.5 - up, 0, side * (0.35 - up * 0.6)],
  }),
  part(new THREE.ConeGeometry(0.08 * k, 0.34 * k, 5), c.pale, {
    at: [side * 0.58, 0.42 + up * 0.3 * k, 0.94 - up * 0.2],
    turn: [1.5 - up, 0, side * (up * 0.5 - 0.25)],
  }),
];
const legParts = c =>
  [-1, 1].flatMap(side =>
    [0, 1, 2].flatMap(i => {
      const step = 1 + i * 2.1 + (side > 0 ? 3.1 : 0);
      const z = 0.22 - i * 0.26;
      return [
        part(box(0.42, 0.08, 0.09), c.shell, { at: [side * 0.62, 0.34, z], turn: [0, 0, side * 0.35], step }),
        part(box(0.08, 0.4, 0.07), c.dark, { at: [side * 0.86, 0.2, z - 0.03], turn: [0, 0, side * 0.35], step }),
      ];
    }),
  );
const eyeParts = (c, y = 0.6, z = 0.36) =>
  [-1, 1].flatMap(side => [
    part(tube(0.03, 0.03, 0.2, 4), c.dark, { at: [side * 0.15, y, z] }),
    part(ball(0.075, 6, 5), '#1b1b22', { at: [side * 0.15, y + 0.13, z] }),
  ]);
const crabParts = (c, claws = true) => [
  part(ball(0.5, 9, 6), c.shell, { at: [0, 0.38, 0], size: [1.15, 0.56, 0.86] }),
  part(ball(0.44, 8, 5), c.pale, { at: [0, 0.29, 0.06], size: [1.1, 0.45, 0.85] }),
  ...eyeParts(c),
  ...legParts(c),
  ...(claws ? [...clawParts(-1, c), ...clawParts(1, c, 1.3)] : []),
];
const spiralShell = (color, band, k = 1) =>
  [0, 1, 2, 3].map(i =>
    part(ball(0.62 - i * 0.14, 9, 6), i % 2 ? band : color, {
      at: [i * 0.13 * k, (0.72 + i * 0.3) * k, (-0.28 - i * 0.17) * k],
      size: [k, 0.82 * k, k],
      turn: [0, 0, -0.25],
    }),
  );
const lobsterParts = c => [
  part(ball(0.4, 8, 6), c.shell, { at: [0, 0.42, 0.15], size: [0.9, 0.75, 1.3] }),
  ...[0, 1, 2].map(i =>
    part(ball(0.34 - i * 0.06, 7, 5), i % 2 ? c.dark : c.shell, {
      at: [0, 0.36, -0.4 - i * 0.32],
      size: [1, 0.7, 0.8],
    }),
  ),
  part(box(0.7, 0.06, 0.34), c.dark, { at: [0, 0.32, -1.4] }),
  ...[-1, 1].map(s =>
    part(tube(0.015, 0.03, 1.3, 4), c.dark, { at: [s * 0.3, 0.85, 0.95], turn: [0.9, 0, s * -0.35] }),
  ),
  ...eyeParts(c, 0.68, 0.5),
  ...legParts(c),
];

const TINTS = {
  crab: { shell: '#e2502c', dark: '#a8321f', pale: '#f6a878' },
  ghost: { shell: '#f3e9d6', dark: '#c9a98c', pale: '#ffffff' },
  hermit: { shell: '#c8553b', dark: '#7e2f2a', pale: '#eeb08c' },
  lobster: { shell: '#8f2347', dark: '#5c1636', pale: '#e58a86' },
  king: { shell: '#c93a26', dark: '#7c1d1c', pale: '#f0a070' },
};

const FOE_PARTS = {
  crab: () => crabParts(TINTS.crab),
  ghost: () => crabParts(TINTS.ghost),
  hermit: () => [
    ...eyeParts(TINTS.hermit, 0.55, 0.5),
    ...legParts(TINTS.hermit),
    ...clawParts(-1, TINTS.hermit),
    ...clawParts(1, TINTS.hermit, 1.4),
    ...spiralShell('#d8c39a', '#8d6f52'),
  ],
  urchin: () => {
    const spikes = [];
    const n = 34;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * i + 1) / n;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y);
      const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const turn = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir),
      );
      spikes.push(
        part(new THREE.ConeGeometry(0.06, 0.5, 4), i % 3 ? '#6b3fa0' : '#b98be0', {
          at: dir.multiplyScalar(0.58).toArray(),
          turn: [turn.x, turn.y, turn.z],
        }),
      );
    }
    return [part(ball(0.42, 9, 7), '#3d2466'), ...spikes];
  },
  lobster: () => [
    ...lobsterParts(TINTS.lobster),
    ...clawParts(-1, TINTS.lobster, 1.35),
    ...clawParts(1, TINTS.lobster, 1.35),
  ],
};
const FOE_SIZE = { crab: 1, ghost: 0.85, hermit: 1.35, urchin: 1.15, lobster: 1.35 };

// The crew faces away from the camera, so backs and hats matter most.
const sailor = (coat, trim, extra) => [
  ...[-1, 1].map(s => part(box(0.15, 0.34, 0.18), '#22344f', { at: [s * 0.11, 0.17, 0], step: s > 0 ? 1 : 4.14 })),
  part(tube(0.17, 0.29, 0.58, 8), coat, { at: [0, 0.58, 0] }),
  part(tube(0.295, 0.3, 0.07, 8), trim, { at: [0, 0.36, 0] }),
  part(ball(0.155, 8, 6), '#e9b48f', { at: [0, 0.98, -0.02] }),
  ...extra,
];
const souwester = color => [
  part(tube(0.12, 0.19, 0.17, 8), color, { at: [0, 1.1, 0] }),
  part(tube(0.2, 0.28, 0.05, 8), color, { at: [0, 1.02, 0.05], turn: [0.25, 0, 0] }),
];
const CREW_PARTS = {
  hand: () =>
    sailor('#f2a516', '#22344f', [
      ...souwester('#ffd84d'),
      part(tube(0.125, 0.195, 0.05, 8), '#22344f', { at: [0, 1.055, 0] }),
      part(box(0.12, 0.12, 0.34), '#f7b71d', { at: [0.2, 0.68, -0.2] }),
      part(tube(0.035, 0.045, 0.7, 6), '#3a3f49', { at: [0.14, 0.72, -0.5], turn: [1.57, 0, 0] }),
    ]),
  harpooner: () =>
    sailor('#f4f1e6', '#c8362f', [
      part(ball(0.17, 8, 5), '#c8362f', { at: [0, 1.06, 0.01], size: [1, 0.8, 1] }),
      part(tube(0.175, 0.17, 0.08, 8), '#f4f1e6', { at: [0, 0.74, 0] }),
      part(tube(0.025, 0.025, 1.7, 5), '#7a5a3a', { at: [0.27, 0.85, -0.35], turn: [1.45, 0, 0] }),
      part(new THREE.ConeGeometry(0.07, 0.24, 4), '#dfe6ea', { at: [0.27, 0.95, -1.25], turn: [-1.65, 0, 0] }),
    ]),
  stoker: () =>
    sailor('#2f8f86', '#1d5c5a', [
      part(ball(0.18, 8, 6), '#2b3a44', { at: [0, 1.02, 0] }),
      part(tube(0.17, 0.17, 0.5, 9), '#c96a2b', { at: [0, 0.66, 0.29] }),
      part(tube(0.175, 0.175, 0.05, 9), '#f0c26a', { at: [0, 0.78, 0.29] }),
      part(tube(0.05, 0.05, 0.3, 6), '#5b3a26', { at: [0.1, 1.02, 0.33] }),
      part(tube(0.11, 0.05, 0.5, 7), '#c9a24b', { at: [0.17, 0.62, -0.4], turn: [-1.57, 0, 0] }),
    ]),
  gunner: () =>
    sailor('#2d4674', '#e9e2cf', [
      part(tube(0.2, 0.17, 0.09, 8), '#f4f1e6', { at: [0, 1.12, 0] }),
      part(tube(0.17, 0.17, 0.06, 8), '#1d2c4a', { at: [0, 1.06, 0] }),
      part(tube(0.2, 0.13, 0.6, 9), '#b98a36', { at: [0.05, 0.98, -0.32], turn: [-0.9, 0, 0] }),
      part(tube(0.22, 0.22, 0.06, 9), '#e0b75c', { at: [0.05, 1.17, -0.55], turn: [-0.9, 0, 0] }),
    ]),
};

const GATE_STYLE = {
  good: { back: '#1c3f66', edge: '#f7b71d', text: '#ffffff' },
  boost: { back: '#1d6a5f', edge: '#ffffff', text: '#ffffff' },
  bad: { back: '#a4271f', edge: '#f6d9c8', text: '#ffffff' },
};
const LOOT_NAME = { pearls: 'Pearls', crew: 'Castaways', rush: 'Double fire', horn: 'Horn charge' };

function gateWords(o) {
  if (o.kind === 'crew') {
    const n = Math.abs(o.value);
    const who = o.value < 0 ? (n === 1 ? 'leaves' : 'leave') : n === 1 ? CREW[o.unit].name : CREW[o.unit].plural;
    return [o.value < 0 ? `−${n}` : `+${n}`, who];
  }
  if (o.kind === 'dmg') return [`+${o.value}%`, 'damage'];
  if (o.kind === 'rate') return [`+${o.value}%`, 'rate of fire'];
  if (o.kind === 'rush') return [`${o.value} s`, 'double fire'];
  return [`+${o.value}`, 'town wall'];
}

class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#f2c9a5', 42, 96);
    this.scene.background = new THREE.Color('#f2c9a5');
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 260);
    this.clock = { value: 0 };
    this.shake = 0;
    this.flash = 0;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.e = new THREE.Euler();
    this.p = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.c = new THREE.Color();
    this.ray = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.solid = this.makeSolid();
    this.addLights();
    this.addSea();
    this.addCauseway();
    this.addPeople();
    this.addEffects();
    this.boss = null;
    this.gateRows = new Map();
    this.wreckMeshes = new Map();
    this.hazardMeshes = [];
    this.resize();
  }

  // Lit, flat-shaded material whose `aStep` parts swing like legs.
  makeSolid() {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75 });
    material.onBeforeCompile = shader => {
      shader.uniforms.uTime = this.clock;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aStep;\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
          if (aStep > 0.5) {
            float beat = uTime * 13.0 + aStep + instanceMatrix[3][0] * 2.0;
            transformed.y += max(0.0, sin(beat)) * 0.16;
            transformed.z += cos(beat) * 0.12;
          }
          #endif`,
        );
    };
    return material;
  }
  addLights() {
    this.fill = new THREE.HemisphereLight('#ffffff', '#4d6a6a', 1.5);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.6);
    this.sun.position.set(-16, 24, 6);
    this.sun.target.position.set(0, 0, -16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -26, near: 1, far: 80 });
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.fill, this.sun, this.sun.target);
  }
  addSea() {
    this.seaUniforms = {
      uTime: this.clock,
      uScroll: { value: 0 },
      uDeep: { value: new THREE.Color() },
      uShallow: { value: new THREE.Color() },
      uSky: { value: new THREE.Color() },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: this.seaUniforms,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.0);
          vPos = p.xyz;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `
        varying vec3 vPos;
        uniform float uTime, uScroll;
        uniform vec3 uDeep, uShallow, uSky;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec2 p = vec2(vPos.x, vPos.z - uScroll);
          float shore = abs(vPos.x) - 8.2;
          float swell = noise(p * vec2(0.16, 0.34) + vec2(uTime * 0.25, uTime * 0.1));
          float ripple = noise(p * vec2(0.7, 1.5) - vec2(uTime * 0.5, 0.0));
          vec3 color = mix(uDeep, uShallow, smoothstep(0.35, 0.75, swell) * 0.55 + exp(-shore * 0.35) * 0.6);
          float crest = smoothstep(0.05, 0.0, abs(swell + ripple * 0.18 - 0.68)) * smoothstep(0.3, 0.6, ripple);
          float lap = 0.9 + 0.7 * sin(uTime * 1.3 + p.y * 0.3) + noise(p * 1.4) * 1.6;
          float foam = smoothstep(lap, lap - 0.35, shore) * (0.55 + 0.45 * step(0.42, noise(p * 3.0 + uTime * 0.4)));
          if (shore < -0.8) { color = uDeep * 0.35; foam = crest = 0.0; }
          color = mix(color, vec3(1.0), clamp(crest * 0.35 + foam * 0.75, 0.0, 0.85) * (0.35 + 0.65 * uSky.g));
          float depth = distance(vPos, cameraPosition);
          gl_FragColor = vec4(mix(color, uSky, smoothstep(42.0, 96.0, depth)), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), material);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.9, -80);
    this.scene.add(sea);
  }
  addCauseway() {
    // One 64 m stretch repeated three times, so sliding it back by 64 m is invisible.
    const random = makeRandom(7);
    const LENGTH = 64;
    this.stretch = LENGTH;
    this.road = new THREE.Group();
    const stones = [];
    const posts = [];
    const rocks = [];
    for (let z = 0; z < LENGTH; z += 2) {
      let x = -ROAD - 0.6;
      while (x < ROAD + 0.5) {
        const w = Math.min(1.6 + random() * 1.6, ROAD + 0.6 - x);
        stones.push({
          x: x + w / 2,
          z: z + (random() - 0.5) * 0.1,
          w: w - 0.07,
          y: random() * 0.05,
          color: LOOK.stone[Math.floor(random() * 5)],
        });
        x += w;
      }
    }
    for (let z = 0; z < LENGTH; z += 8)
      for (const side of [-1, 1]) posts.push({ x: side * (ROAD + 0.45), z, lamp: z % 32 === (side > 0 ? 0 : 16) });
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1;
      const far = random() < 0.4;
      rocks.push({
        x: side * (ROAD + 1.4 + random() * (far ? 22 : 1.6)),
        z: random() * LENGTH,
        r: 0.5 + random() * (far ? 1.9 : 0.8),
        a: random() * 6,
      });
    }

    const copies = 3;
    const place = (list, geometry, material, set) => {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length * copies);
      let i = 0;
      for (let k = 0; k < copies; k++) {
        for (const item of list) {
          this.p.set(0, 0, item.z + 16 - (k + 1) * LENGTH);
          this.e.set(0, 0, 0);
          this.s.set(1, 1, 1);
          set(item);
          mesh.setMatrixAt(i, this.m.compose(this.p, this.q.setFromEuler(this.e), this.s));
          if (item.color) mesh.setColorAt(i, this.c.set(item.color));
          i++;
        }
      }
      mesh.frustumCulled = false;
      this.road.add(mesh);
      return mesh;
    };
    const stone = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
    place(stones, box(1, 1.2, 1.93), stone, o => {
      this.p.x = o.x;
      this.p.y = -0.62 + o.y;
      this.s.x = o.w;
    }).receiveShadow = true;
    const post = this.merge([
      part(tube(0.13, 0.17, 1.1, 7), '#6b4d34', { at: [0, 0.5, 0] }),
      part(tube(0.18, 0.18, 0.1, 7), '#f3ede0', { at: [0, 0.9, 0] }),
      part(box(0.05, 0.05, 8), '#d9c7a0', { at: [0, 0.78, 4] }),
    ]);
    place(posts, post, this.solid, o => (this.p.x = o.x)).castShadow = true;
    const lamp = this.merge([
      part(tube(0.06, 0.09, 3, 6), '#25364e', { at: [0, 1.5, 0] }),
      part(tube(0.3, 0.12, 0.12, 6), '#25364e', { at: [0, 3.45, 0] }),
    ]);
    const lamps = posts.filter(p => p.lamp);
    const outside = o => (this.p.x = o.x + Math.sign(o.x) * 0.1);
    place(lamps, lamp, this.solid, outside).castShadow = true;
    this.lampGlow = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
    place(lamps, ball(0.2, 8, 6), this.lampGlow, o => {
      outside(o);
      this.p.y = 3.2;
    });
    const rockShape = new THREE.IcosahedronGeometry(1, 0);
    place(
      rocks,
      rockShape,
      new THREE.MeshStandardMaterial({ color: '#5d6462', flatShading: true, roughness: 1 }),
      o => {
        this.p.x = o.x;
        this.p.y = -0.8;
        this.e.set(o.a, o.a * 2, 0);
        this.s.set(o.r, o.r * 0.8, o.r);
      },
    );
    this.scene.add(this.road);
  }
  merge(parts) {
    return mergeGeometries(parts);
  }
  crowd(geometry, max, material = this.solid, shadow = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, max);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.castShadow = shadow;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }
  addPeople() {
    this.foes = {};
    for (const [type, parts] of Object.entries(FOE_PARTS)) {
      this.foes[type] = this.crowd(this.merge(parts()), type === 'crab' || type === 'ghost' ? 480 : 240);
      this.foes[type].setColorAt(0, this.c.set('#fff')); // creates the colour buffer
    }
    this.crew = {};
    for (const [type, parts] of Object.entries(CREW_PARTS)) this.crew[type] = this.crowd(this.merge(parts()), CREW_MAX);
  }
  addEffects() {
    const glow = color => new THREE.MeshBasicMaterial({ color, fog: false });
    this.shotMeshes = {
      hand: this.crowd(box(0.09, 0.09, 0.8), 900, glow('#fff0b0'), false),
      harpooner: this.crowd(box(0.08, 0.08, 1.7), 500, glow('#e9fbff'), false),
    };
    this.balls = this.crowd(ball(0.24, 8, 6), 80, new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.4 }));
    this.globs = this.crowd(ball(0.3, 8, 6), 80, glow('#b7f07a'), false);
    this.bits = [];
    this.bitMesh = this.crowd(box(1, 1, 1), 700, new THREE.MeshStandardMaterial({ roughness: 0.8 }), false);
    this.bitMesh.setColorAt(0, this.c.set('#fff'));
    this.puffs = [];
    this.puffMesh = this.crowd(
      new THREE.IcosahedronGeometry(1, 1),
      260,
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        roughness: 1,
      }),
      false,
    );
    this.rings = [];
    this.flashes = this.crowd(new THREE.IcosahedronGeometry(0.17, 0), CREW_MAX, glow('#fff2a8'), false);
  }

  // ---- short-lived effects

  bit(x, y, z, color, power = 1, size = 0.16) {
    if (this.bits.length >= 700) this.bits.shift();
    const a = Math.random() * Math.PI * 2;
    const v = (1.5 + Math.random() * 4) * power;
    this.bits.push({
      x,
      y,
      z,
      vx: Math.cos(a) * v,
      vz: Math.sin(a) * v,
      vy: (3 + Math.random() * 5) * power,
      size: size * (0.6 + Math.random() * 0.8),
      life: 0.5 + Math.random() * 0.5,
      spin: Math.random() * 6,
      color,
    });
  }
  puff(x, y, z, vx, vz, size, life) {
    if (this.puffs.length >= 260) this.puffs.shift();
    this.puffs.push({ x, y, z, vx, vz, size, life, t: 0 });
  }
  ring(x, z, r, color, life = 0.45) {
    const mesh = new THREE.Mesh(
      (this.ringShape ||= new THREE.RingGeometry(0.86, 1, 40)),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.12, z);
    this.scene.add(mesh);
    this.rings.push({ mesh, r, life, t: 0 });
  }
  bump(amount) {
    if (!this.still) this.shake = Math.min(1, Math.max(this.shake, amount));
  }
  react(event) {
    const { x, z } = event;
    if (event.type === 'kill') {
      const color = { crab: '#e2502c', ghost: '#f3e9d6', hermit: '#d8c39a', urchin: '#6b3fa0', lobster: '#8f2347' }[
        event.foe
      ];
      const n = event.foe === 'crab' || event.foe === 'ghost' ? 4 : 9;
      for (let i = 0; i < n; i++) this.bit(x, 0.5, z, i % 4 === 3 ? '#ffffff' : color);
    } else if (event.type === 'lost') {
      for (let i = 0; i < 6; i++) this.bit(x, 0.8, z, i % 2 ? '#f7b71d' : '#22344f');
      this.bump(0.18);
    } else if (event.type === 'shell' || event.type === 'burst') {
      this.ring(x, z, event.r, event.type === 'shell' ? '#ffd98a' : '#cfa2ff');
      for (let i = 0; i < 5; i++)
        this.puff(x + Math.random() - 0.5, 0.5, z + Math.random() - 0.5, 0, 0, 1 + Math.random() * 0.6, 0.45);
    } else if (event.type === 'slam') {
      this.bump(0.8);
      for (let i = 0; i < 26; i++)
        this.bit(x + (Math.random() - 0.5) * 3, 0.2, z - 6 + Math.random() * 10, '#a89e8c', 1.2, 0.24);
    } else if (event.type === 'splat') {
      this.ring(x, z, 1.6, '#b7f07a', 0.35);
      for (let i = 0; i < 6; i++) this.bit(x, 0.2, z, '#b7f07a', 0.8);
    } else if (event.type === 'wreck' || event.type === 'crash') {
      for (let i = 0; i < 24; i++) this.bit(x, 0.8, z, i % 5 ? '#7a5a3a' : '#f3ede0', 1.2, 0.3);
      this.ring(x, z, 3, '#ffffff');
    } else if (event.type === 'bossDown') {
      for (let i = 0; i < 90; i++)
        this.bit(
          x + (Math.random() - 0.5) * 5,
          1.5,
          z + (Math.random() - 0.5) * 3,
          i % 3 ? '#c93a26' : '#f0a070',
          1.9,
          0.42,
        );
      for (let i = 1; i < 4; i++) this.ring(x, z, 5 * i, '#ffffff', 0.4 + i * 0.2);
      this.bump(1);
    } else if (event.type === 'horn') {
      this.ring(this.lastX || 0, 0, 46, '#ffffff', 0.8);
      this.ring(this.lastX || 0, 0, 34, '#ffd043', 0.8);
      this.bump(0.6);
    } else if (event.type === 'gate') {
      this.ring(this.lastX || 0, 0, 5, event.offer.value < 0 ? '#ff7a5c' : '#ffd043', 0.5);
    } else if (event.type === 'breach' && event.n > 10) {
      this.bump(1);
    }
  }
  clearRun() {
    for (const row of this.gateRows.values()) this.scene.remove(row.group);
    for (const mesh of this.wreckMeshes.values()) this.scene.remove(mesh);
    for (const ring of this.rings) this.scene.remove(ring.mesh);
    this.gateRows.clear();
    this.wreckMeshes.clear();
    this.rings = [];
    this.bits = [];
    this.puffs = [];
  }

  // ---- signs

  makeSign(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round((512 * height) / width);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, fog: false }),
    );
    return { mesh, canvas, texture, key: '' };
  }
  paintSign(sign, [big, small], style, key) {
    if (sign.key === key) return;
    sign.key = key;
    const { canvas } = sign;
    const g = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    g.clearRect(0, 0, w, h);
    g.fillStyle = style.edge;
    g.beginPath();
    g.roundRect(0, 0, w, h, 26);
    g.fill();
    g.fillStyle = style.back;
    g.beginPath();
    g.roundRect(11, 11, w - 22, h - 22, 17);
    g.fill();
    g.fillStyle = style.text;
    g.textAlign = 'center';
    const fit = (text, size, weight, y) => {
      const font = n => `${weight} ${n}px Bahnschrift, "DIN Alternate", "Avenir Next", "Roboto", sans-serif`;
      g.font = font(size);
      const wide = g.measureText(text).width;
      if (wide > w - 60) g.font = font((size * (w - 60)) / wide);
      g.fillText(text, w / 2, y);
    };
    fit(big, h * 0.56, 700, h * 0.56);
    fit(small, h * 0.24, 600, h * 0.86);
    sign.texture.needsUpdate = true;
  }
  drawGates(run) {
    const live = new Set(run.gates.map(g => g.id));
    for (const [id, row] of this.gateRows) {
      if (live.has(id)) continue;
      this.scene.remove(row.group);
      for (const sign of row.signs) {
        sign.texture.dispose();
        sign.mesh.material.dispose();
        sign.mesh.geometry.dispose();
      }
      this.gateRows.delete(id);
    }
    for (const gate of run.gates) {
      let row = this.gateRows.get(gate.id);
      if (!row) {
        const group = new THREE.Group();
        const signs = [-1, 1].map(side => {
          const sign = this.makeSign(6.2, 2.7);
          sign.mesh.position.set((side * ROAD) / 2, 2.5, 0);
          sign.mesh.rotation.x = -0.28;
          group.add(sign.mesh);
          return sign;
        });
        this.postShape ||= this.merge(
          [-1, 0, 1].map(s => part(tube(0.12, 0.15, 4, 7), '#f3ede0', { at: [s * (ROAD - 0.15), 2, -0.15] })),
        );
        const posts = new THREE.Mesh(this.postShape, this.solid);
        posts.castShadow = true;
        group.add(posts);
        const strips = [-1, 1].map(side => {
          const strip = new THREE.Mesh(
            (this.stripShape ||= new THREE.PlaneGeometry(6.6, 1.6)),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }),
          );
          strip.rotation.x = -Math.PI / 2;
          strip.position.set((side * ROAD) / 2, 0.09, 0);
          group.add(strip);
          return strip;
        });
        this.scene.add(group);
        row = { group, signs, strips, seen: [0, 0], pop: [0, 0] };
        this.gateRows.set(gate.id, row);
      }
      row.group.position.z = gate.z;
      gate.offers.forEach((o, i) => {
        const style = GATE_STYLE[o.value < 0 ? 'bad' : o.kind === 'crew' ? 'good' : 'boost'];
        this.paintSign(row.signs[i], gateWords(o), style, `${o.kind}${o.value}`);
        row.strips[i].material.color.set(o.value < 0 ? '#e0432f' : '#ffd043');
        if (o.value !== row.seen[i]) row.pop[i] = 1;
        row.seen[i] = o.value;
        row.pop[i] = Math.max(0, row.pop[i] - this.dt * 5);
        row.signs[i].mesh.scale.setScalar(1 + row.pop[i] * 0.09);
        // The signs clear out of the way as the crew walks under them.
        row.signs[i].mesh.material.opacity = clamp(-gate.z / 5, 0.15, 1);
      });
    }
  }
  drawWrecks(run) {
    const live = new Set(run.wrecks.map(w => w.id));
    for (const [id, mesh] of this.wreckMeshes) {
      if (live.has(id)) continue;
      this.scene.remove(mesh);
      this.wreckMeshes.delete(id);
    }
    for (const w of run.wrecks) {
      let mesh = this.wreckMeshes.get(w.id);
      if (!mesh) {
        this.wreckShape ||= this.merge([
          part(box(2.6, 0.9, 1.3), '#7a5a3a', { at: [0, 0.45, 0] }),
          part(box(2.9, 0.16, 1.5), '#5d4229', { at: [0, 0.9, 0], turn: [0, 0, 0.05] }),
          part(tube(0.5, 0.5, 1.1, 9), '#8f6a42', { at: [-0.7, 1.4, 0], turn: [1.57, 0.3, 0] }),
          part(box(0.9, 0.8, 0.9), '#a57f50', { at: [0.65, 1.35, 0], turn: [0, 0.4, 0] }),
          part(tube(0.07, 0.09, 2.6, 6), '#5d4229', { at: [1.1, 1.7, -0.3], turn: [0.2, 0, -0.5] }),
        ]);
        mesh = new THREE.Group();
        const hull = new THREE.Mesh(this.wreckShape, this.solid);
        hull.castShadow = true;
        mesh.add(hull);
        mesh.sign = this.makeSign(2.7, 1.25);
        mesh.sign.mesh.position.set(0, 3, 0);
        mesh.sign.mesh.rotation.x = -0.35;
        mesh.add(mesh.sign.mesh);
        this.scene.add(mesh);
        this.wreckMeshes.set(w.id, mesh);
      }
      const jolt = w.hit < 0.1 ? 0.06 : 0;
      mesh.position.set(w.x + (Math.random() - 0.5) * jolt, 0, w.z);
      this.paintSign(
        mesh.sign,
        [String(Math.ceil(w.hp)), LOOT_NAME[w.loot]],
        { back: '#4a3421', edge: '#f3ede0', text: '#ffffff' },
        String(Math.ceil(w.hp)),
      );
    }
  }
  drawHazards(run) {
    while (this.hazardMeshes.length < run.hazards.length) {
      const make = opacity =>
        new THREE.Mesh(
          undefined,
          new THREE.MeshBasicMaterial({ color: '#ff3b24', transparent: true, opacity, depthWrite: false }),
        );
      const pair = { area: make(0.28), fill: make(0.45) };
      pair.area.rotation.x = pair.fill.rotation.x = -Math.PI / 2;
      this.scene.add(pair.area, pair.fill);
      this.hazardMeshes.push(pair);
    }
    this.laneShape ||= new THREE.PlaneGeometry(2, 32);
    this.spotShape ||= new THREE.CircleGeometry(1, 28);
    let globs = 0;
    this.hazardMeshes.forEach((pair, i) => {
      const h = run.hazards[i];
      pair.area.visible = pair.fill.visible = !!h;
      if (!h) return;
      const k = clamp(h.t / h.T, 0, 1);
      const lane = h.shape === 'lane';
      pair.area.geometry = pair.fill.geometry = lane ? this.laneShape : this.spotShape;
      const size = lane ? h.w : h.r;
      pair.area.position.set(h.x, 0.1, lane ? -10 : h.z);
      pair.fill.position.set(h.x, 0.11, lane ? -10 : h.z);
      pair.area.scale.set(size, lane ? 1 : size, 1);
      pair.fill.scale.set(size * k, lane ? 1 : size * k, 1);
      if (!lane)
        this.put(
          this.globs,
          globs++,
          h.x0 + (h.x - h.x0) * k,
          0.6 + Math.sin(k * Math.PI) * 7,
          h.z0 + (h.z - h.z0) * k,
        );
    });
    this.show(this.globs, globs);
  }

  // ---- crowds

  put(mesh, i, x, y, z, turnY = 0, size = 1, turnX = 0) {
    if (i >= mesh.instanceMatrix.count) return;
    this.p.set(x, y, z);
    this.q.setFromEuler(this.e.set(turnX, turnY, 0, 'YXZ'));
    this.s.setScalar(size);
    mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.s));
  }
  show(mesh, n) {
    mesh.count = Math.min(n, mesh.instanceMatrix.count);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  drawFoes(run) {
    const n = { crab: 0, ghost: 0, hermit: 0, urchin: 0, lobster: 0 };
    for (const f of run.foes) {
      const mesh = this.foes[f.type];
      const i = n[f.type]++;
      const size = FOE_SIZE[f.type];
      const wobble = f.stun > 0 ? Math.sin(this.clock.value * 30 + f.id) * 0.25 : Math.sin(f.id * 7) * 0.25;
      if (f.type === 'urchin') this.put(mesh, i, f.x, 0.72, f.z, 0, size, f.z * 1.4);
      else this.put(mesh, i, f.x, 0.02, f.z, wobble, size);
      const lit = f.hit < 0.08 ? 2.6 : 1;
      if (i < mesh.instanceMatrix.count) mesh.setColorAt(i, this.c.setRGB(lit, lit, lit));
    }
    for (const type in n) this.show(this.foes[type], n[type]);
  }
  drawCrew(run) {
    const n = { hand: 0, harpooner: 0, stoker: 0, gunner: 0 };
    let flashes = 0;
    const lean = clamp((run.x - (this.lastX ?? run.x)) / Math.max(this.dt, 0.001) / 40, -0.35, 0.35);
    this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * Math.min(1, this.dt * 12);
    this.lastX = run.x;
    for (const c of run.crew) {
      const bob = Math.abs(Math.sin(this.clock.value * 13 + c.id)) * 0.05;
      const kick = c.fired < 0.07 && c.type !== 'stoker' ? 0.09 : 0;
      this.put(this.crew[c.type], n[c.type]++, c.x, bob + 0.02, c.z + kick, -this.lean, 1.12);
      if (c.fired < 0.045 && c.type === 'hand')
        this.put(this.flashes, flashes++, c.x + 0.16, 0.85, c.z - 1, Math.random() * 6, 0.7 + Math.random());
      if (c.type === 'stoker' && c.fired < 0.02 && Math.random() < 0.7) {
        this.puff(c.x + 0.15, 0.7, c.z - 1, (Math.random() - 0.5) * 3, -11 - Math.random() * 5, 0.5, 0.6);
      }
      if (c.type === 'gunner' && c.fired < 0.02) this.puff(c.x, 1.4, c.z - 0.7, 0, -1, 0.5, 0.4);
    }
    for (const type in n) this.show(this.crew[type], n[type]);
    this.show(this.flashes, flashes);

    const used = { hand: 0, harpooner: 0 };
    for (const s of run.shots) this.put(this.shotMeshes[s.type], used[s.type]++, s.x, 0.8, s.z, Math.atan2(s.vx, s.vz));
    for (const type in used) this.show(this.shotMeshes[type], used[type]);
    run.shells.forEach((s, i) => {
      const k = s.t / s.T;
      this.put(this.balls, i, s.x0 + (s.x - s.x0) * k, 1.2 + Math.sin(k * Math.PI) * 6 - k, s.z0 + (s.z - s.z0) * k);
    });
    this.show(this.balls, run.shells.length);
  }
  drawBits() {
    const dt = this.dt;
    const slide = this.moving ? SCROLL * dt : 0;
    this.bits = this.bits.filter(b => (b.life -= dt) > 0);
    this.bits.forEach((b, i) => {
      b.vy -= 18 * dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt + slide;
      b.y += b.vy * dt;
      if (b.y < 0.08 && Math.abs(b.x) < ROAD + 0.6) [b.y, b.vy] = [0.08, -b.vy * 0.3];
      this.put(this.bitMesh, i, b.x, b.y, b.z, b.spin + b.life * 6, b.size * Math.min(1, b.life * 4), b.spin);
      this.bitMesh.setColorAt(i, this.c.set(b.color));
    });
    this.show(this.bitMesh, this.bits.length);

    this.puffs = this.puffs.filter(p => (p.t += dt) < p.life);
    this.puffs.forEach((p, i) => {
      p.x += p.vx * dt;
      p.z += p.vz * dt + slide * 0.5;
      const k = p.t / p.life;
      this.put(
        this.puffMesh,
        i,
        p.x,
        p.y + k * 0.5,
        p.z,
        p.t * 3,
        p.size * (0.4 + k * 1.3) * (k > 0.6 ? (1 - k) / 0.4 : 1),
      );
    });
    this.show(this.puffMesh, this.puffs.length);

    this.rings = this.rings.filter(r => {
      r.t += dt;
      const k = r.t / r.life;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        return false;
      }
      r.mesh.scale.setScalar(0.2 + r.r * (1 - (1 - k) * (1 - k)));
      r.mesh.material.opacity = 1 - k;
      return true;
    });
  }

  // ---- boss

  buildBoss(kind) {
    const c = kind === 'lobster' ? { shell: '#d4313a', dark: '#7d1430', pale: '#f3a08a' } : TINTS.king;
    const parts = kind === 'lobster' ? lobsterParts(c) : crabParts(c, false);
    if (kind === 'queen') parts.push(...spiralShell('#e6d3a6', '#3f8f8a', 1.15));
    if (kind === 'king') {
      // Barnacles and a crown of old mooring posts.
      for (let i = 0; i < 7; i++) {
        const a = -1.2 + i * 0.4;
        parts.push(
          part(tube(0.035, 0.075, 0.2 + (i % 2) * 0.12, 6), i % 2 ? '#f0d9a8' : '#e6b04a', {
            at: [Math.sin(a) * 0.46, 0.68, -0.1 + Math.cos(a) * 0.12],
            turn: [0, 0, -Math.sin(a) * 0.5],
          }),
        );
      }
    }
    const group = new THREE.Group();
    const body = new THREE.InstancedMesh(this.merge(parts), this.solid, 1);
    body.setMatrixAt(0, new THREE.Matrix4());
    body.setColorAt(0, new THREE.Color('#fff'));
    body.castShadow = true;
    body.frustumCulled = false;
    group.add(body);
    const claws = [-1, 1].map(side => {
      const claw = new THREE.Mesh(this.merge(clawParts(side, c, side > 0 ? 1.7 : 1.35, 1)), this.solid);
      claw.castShadow = true;
      group.add(claw);
      return claw;
    });
    group.scale.setScalar(kind === 'lobster' ? 4.6 : 4.9);
    this.scene.add(group);
    return { group, body, claws, kind };
  }
  drawBoss(run) {
    const b = run.boss;
    if (this.boss && (!b || this.boss.kind !== b.kind)) {
      this.scene.remove(this.boss.group);
      this.boss.body.geometry.dispose();
      for (const claw of this.boss.claws) claw.geometry.dispose();
      this.boss = null;
    }
    if (!b) return;
    this.boss ||= this.buildBoss(b.kind);
    const { group, body, claws } = this.boss;
    const t = this.clock.value;
    const shut = b.shut > 0;
    group.position.set(b.x, shut ? -0.7 : Math.sin(t * 5) * 0.12, b.z);
    group.rotation.y = b.stun > 0 ? Math.sin(t * 34) * 0.1 : Math.sin(t * 1.4) * 0.07;
    // One claw goes up as the slam winds up, then comes down.
    const lift = b.arm > 0 ? Math.sin(Math.min(1, (1.25 - b.arm) / 1.05) * Math.PI) : 0;
    claws[0].rotation.x = shut ? 0.5 : Math.sin(t * 3) * 0.06;
    claws[1].rotation.x = shut ? 0.5 : -lift * 1.1 + Math.sin(t * 3 + 2) * 0.06;
    const lit = b.hit < 0.05 ? (shut ? 1.15 : 1.5) : b.rage ? 1.3 : 1;
    body.setColorAt(0, this.c.setRGB(lit, shut ? lit * 0.8 : lit, shut ? lit * 0.8 : lit));
    body.instanceColor.needsUpdate = true;
  }

  // ---- frame

  resize() {
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Tall screens step back so the whole width of the causeway stays in view.
    this.back = clamp(1.25 / this.camera.aspect, 1, 2.3);
    // `inset` is how much of the left side a menu covers; the view is centred in what is left.
    if (this.inset && this.inset < w * 0.8) this.camera.setViewOffset(w, h, -this.inset / 2, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }
  // Where on the causeway a point on the screen is.
  pointAt(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      { x: ((clientX - r.left) / r.width) * 2 - 1, y: 1 - ((clientY - r.top) / r.height) * 2 },
      this.camera,
    );
    const hit = this.ray.ray.intersectPlane(this.ground, new THREE.Vector3());
    return hit ? hit.x : 0;
  }
  setDay(run) {
    const days = LOOK.days;
    const t = ((run.wave - 1 + Math.min(1, run.waveTime / WAVE_TIME)) / LOOK.wavesPerDay) * days.length;
    const a = days[Math.floor(t) % days.length];
    const b = days[(Math.floor(t) + 1) % days.length];
    const k = t % 1;
    const mix = (color, key) => color.set(a[key]).lerp(this.c.set(b[key]), k);
    const num = key => a[key] + (b[key] - a[key]) * k;
    mix(this.scene.background, 'sky');
    this.scene.fog.color.copy(this.scene.background);
    this.seaUniforms.uSky.value.copy(this.scene.background);
    mix(this.seaUniforms.uDeep.value, 'deep');
    mix(this.seaUniforms.uShallow.value, 'shallow');
    mix(this.sun.color, 'sun');
    mix(this.fill.color, 'sky2');
    this.sun.intensity = num('sunPower');
    this.fill.intensity = num('fill');
  }
  render(run, dt, moving) {
    this.dt = dt;
    this.moving = moving;
    this.clock.value += dt;
    this.seaUniforms.uScroll.value = run.distance % 4096;
    this.road.position.z = run.distance % this.stretch;
    this.setDay(run);
    this.drawGates(run);
    this.drawWrecks(run);
    this.drawHazards(run);
    this.drawFoes(run);
    this.drawCrew(run);
    this.drawBoss(run);
    this.drawBits();

    this.shake = Math.max(0, this.shake - dt * 2.4);
    const jolt = this.shake * this.shake * 0.7;
    this.sway = (this.sway || 0) + (run.x * 0.28 - (this.sway || 0)) * Math.min(1, dt * 5);
    this.camera.position.set(
      this.sway + (Math.random() - 0.5) * jolt,
      13 * this.back + (Math.random() - 0.5) * jolt,
      7.5 + 7.5 * this.back,
    );
    this.camera.lookAt(this.sway * 0.8, 0, -10.5 + (this.back - 1) * 5);
    this.renderer.render(this.scene, this.camera);
  }
}
