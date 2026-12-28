// Counterpane: everything 3D. Reads a Game (see sim.js) and draws it. It never changes the rules.

const TOP = 0.13; // height of a puffed-up patch, where things stand
const PATH_TOP = 0.05;
const MOST = { foes: 220, shots: 260, puffs: 420, rings: 60, beams: 60, puddles: 60 };

const FABRIC = {
  'nine-patch': { a: ['#345c7c', '#2c4f6c'], b: ['#b4513f', '#c98a3b'], pale: '#cdbf9f', path: '#f1e6cc', edge: '#8c3d33' },
  'log-cabin': { a: ['#5b9470', '#48805f'], b: ['#b9623a', '#d0a24c'], pale: '#cfc7a2', path: '#f0e7d0', edge: '#3a6a52' },
  'flying-geese': { a: ['#6a4a78', '#583e69'], b: ['#3f8286', '#c77a6a'], pale: '#b3a0b4', path: '#f2e8da', edge: '#4a335a' },
};
// The light turns through the night: lamplight, midnight, the hour before dawn, and morning.
const NIGHT = [
  { sky: '#1d2c47', sun: '#ffd9a0', power: 2.5, fill: '#8fa4c8', ground: '#7a5a48', fillPower: 1.5 },
  { sky: '#121c36', sun: '#c3d4ff', power: 2.1, fill: '#7f96cf', ground: '#4a4468', fillPower: 1.65 },
  { sky: '#2a2f55', sun: '#d9cdfa', power: 2.1, fill: '#98a0dc', ground: '#6b5470', fillPower: 1.6 },
  { sky: '#e9a98a', sun: '#ffe0b0', power: 3, fill: '#ffe6d6', ground: '#a87a68', fillPower: 1.8 },
];

const mix = (a, b, k) => a + (b - a) * k;
const limit = (n, low, high) => Math.min(high, Math.max(low, n));

// ---------------------------------------------------------------- the quilt's cloth

function drawQuilt(quilt) {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = COLS * S;
  canvas.height = ROWS * S;
  const g = canvas.getContext('2d');
  const cloth = FABRIC[quilt.id];
  // One piece of printed cotton.
  const piece = (x, y, w, h, color, print, clip) => {
    g.save();
    g.beginPath();
    if (clip) clip();
    else g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 0.16;
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineWidth = 2;
    if (print % 5 === 1) for (let i = 6; i < w; i += 14) for (let j = 6; j < h; j += 14) g.fillRect(x + i + ((j / 14) & 1) * 7, y + j, 4, 4);
    if (print % 5 === 2) for (let i = 4; i < w; i += 10) g.fillRect(x + i, y, 3, h);
    if (print % 5 === 3) for (let i = 0; i < Math.max(w, h); i += 16) { g.fillRect(x + i, y, 6, h); g.fillRect(x, y + i, w, 6); }
    if (print % 5 === 4)
      for (let i = 10; i < w; i += 22)
        for (let j = 10; j < h; j += 22)
          for (let p = 0; p < 5; p++) {
            g.beginPath();
            g.arc(x + i + Math.cos(p * 1.257) * 4, y + j + Math.sin(p * 1.257) * 4, 2.6, 0, 7);
            g.fill();
          }
    g.restore();
  };
  const stitch = (points, color, dash = [9, 7], width = 2.5) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.setLineDash(dash);
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.setLineDash([]);
  };
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const [x, y] = [c * S, r * S];
      const key = c + r * COLS;
      const n = c * 7 + r * 11;
      if (quilt.path.has(key)) {
        piece(x, y, S, S, cloth.path, 0);
        continue;
      }
      const base = cloth.a[(c + r) % 2];
      const bright = cloth.b[(c + r * 2) % 2];
      piece(x, y, S, S, base, 1 + (n % 4));
      if (quilt.id === 'nine-patch') {
        const t = S / 3;
        for (const [i, j] of (c + r) % 2 ? [[1, 1]] : [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) piece(x + i * t, y + j * t, t, t, i === 1 ? cloth.pale : bright, n + i);
      } else if (quilt.id === 'log-cabin') {
        const t = S / 7;
        for (let i = 0; i < 3; i++) {
          const [low, size] = [i * t, S - i * 2 * t];
          piece(x + low, y + low, size, t, i % 2 ? cloth.a[0] : cloth.a[1], n + i);
          piece(x + low, y + low, t, size, i % 2 ? cloth.a[1] : cloth.a[0], n + i + 1);
          piece(x + low, y + low + size - t, size, t, i % 2 ? cloth.pale : cloth.b[1], n + i + 2);
          piece(x + low + size - t, y + low + t, t, size - t, i % 2 ? cloth.b[1] : cloth.pale, n + i + 3);
        }
        piece(x + 3 * t, y + 3 * t, t, t, cloth.b[0], 0);
      } else {
        const up = (c + r) % 2;
        for (const i of [0, 1]) {
          const h = S / 2;
          const [px, py] = up ? [x + i * h, y] : [x, y + i * h];
          piece(px, py, up ? h : S, up ? S : h, i ? bright : cloth.pale, n + i, () => {
            if (up) { g.moveTo(px, py); g.lineTo(px + h, py + h); g.lineTo(px, py + S); }
            else { g.moveTo(px, py + h); g.lineTo(px + h, py); g.lineTo(px + S, py + h); }
            g.closePath();
          });
        }
      }
      g.globalAlpha = 0.55;
      stitch([[x + 8, y + 8], [x + S - 8, y + 8], [x + S - 8, y + S - 8], [x + 8, y + S - 8], [x + 8, y + 8]], '#f7edd6', [7, 7], 2);
      g.globalAlpha = 1;
    }
  // Running stitches show which way the path goes, with an arrowhead every other patch.
  for (const path of quilt.paths) {
    for (const side of [-0.36, 0.36]) {
      const way = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
      const line = path.points.map((p, i, all) => {
        const come = i ? way(all[i - 1], p) : [0, 0];
        const go = i < all.length - 1 ? way(p, all[i + 1]) : [0, 0];
        return [(p[0] - (come[1] + go[1]) * side) * S, (p[1] + (come[0] + go[0]) * side) * S];
      });
      stitch(line, '#c9a878', [10, 9], 3);
    }
    const at = {};
    for (let d = 1.5; d < path.length; d += 2) {
      path.place(d, 0, at);
      const [x, y, dx, dy] = [at.x * S, at.z * S, at.dx * 13, at.dz * 13];
      stitch([[x - dx - dy, y - dy + dx], [x + dx * 0.4, y + dy * 0.4], [x - dx + dy, y - dy - dx]], '#c0533f', [], 5);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ---------------------------------------------------------------- the world

class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 80);
    this.toCamera = new THREE.Vector3(0, 0, 1); // along the ground, for turning faces to the player
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = motion.matches;
    motion.addEventListener('change', () => (this.still = motion.matches));
    this.time = 0;
    this.shake = 0;
    this.morning = 0;

    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.e = new THREE.Euler();
    this.p = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.c = new THREE.Color();
    this.ray = new THREE.Raycaster();
    this.at = {};

    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false });
    this.bright = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.ghostly = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });
    this.added = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    this.models = new Map();
    this.towers = new Map(); // tower id → its Group
    this.puffs = [];
    this.rings = [];
    this.beams = [];
    this.addLights();
    this.addBed();
    this.addCrowds();
    this.addMarks();
    this.quilt = -1;
    this.show(0);
  }

  // ---- building the scene

  // Merges a model's parts once and keeps the result.
  model(name, make) {
    if (!this.models.has(name)) {
      const { solid, glow } = make();
      this.models.set(name, { solid: mergeGeometries(solid), glow: glow?.length ? mergeGeometries(glow) : null });
    }
    return this.models.get(name);
  }
  still3d(parts, x, y, z, turn = 0, size = 1) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), this.solid);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.scale.setScalar(size);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  addLights() {
    this.fill = new THREE.HemisphereLight('#fff', '#888', 1.5);
    this.sun = new THREE.DirectionalLight('#fff', 2.4);
    this.sun.position.set(1, 13, -4);
    this.sun.target.position.set(6.5, 0, 4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 30 });
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.fill, this.sun, this.sun.target);
  }
  addBed() {
    const wood = '#6d4530';
    const dark = '#553424';
    const parts = [
      slab(16.4, 1.2, 9.6, '#e8dcc4', 6.6, -1.75, 4), slab(17, 0.7, 9.4, wood, 6.6, -2.4, 4),
      slab(0.4, 2.6, 9.9, wood, 15, -2.4, 4), slab(0.5, 0.25, 10.2, dark, 15, 0.2, 4), slab(0.35, 1.9, 9.9, wood, -1.75, -2.4, 4), slab(0.45, 0.2, 10.2, dark, -1.75, -0.5, 4),
      ...[-0.9, 8.9].flatMap(z => [tube(0.2, 0.24, 3.1, dark, 15, -3, z), ball(0.3, wood, 15, 0.35, z), tube(0.18, 0.22, 2.6, dark, -1.75, -3, z), ball(0.26, wood, -1.75, -0.2, z)]),
    ];
    this.scene.add(this.still3d(parts, 0, 0, 0));
    // Two pillows, plumped and pinched at the corners.
    for (const [z, turn] of [[2.15, 0.05], [5.95, -0.04]]) {
      const g = new THREE.BoxGeometry(2.2, 0.8, 3.5, 12, 6, 16);
      const at = g.attributes.position;
      for (let i = 0; i < at.count; i++) {
        const [x, zz] = [at.getX(i) / 1.1, at.getZ(i) / 1.75];
        const full = (1 - x ** 4 * 0.75) * (1 - zz ** 4 * 0.75);
        at.setXYZ(i, at.getX(i) * (1 - zz * zz * 0.07), at.getY(i) * full, at.getZ(i) * (1 - x * x * 0.05));
      }
      g.computeVertexNormals();
      const pillow = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#fbf1dc' }));
      pillow.position.set(13.55, -0.1, z);
      pillow.rotation.y = turn;
      pillow.castShadow = pillow.receiveShadow = true;
      this.scene.add(pillow);
    }
    this.sleeper = this.still3d(sleeper(), 13.15, 0.12, 0);
    this.scene.add(this.sleeper);
  }
  // Puffs each patch up between its seams, but keeps the path flat.
  quiltSurface(quilt) {
    const EDGE = 1; // the plain border around the patches
    const N = 8;
    const g = new THREE.PlaneGeometry(COLS + EDGE * 2, ROWS + EDGE * 2, (COLS + EDGE * 2) * N, (ROWS + EDGE * 2) * N).rotateX(-Math.PI / 2);
    g.translate(COLS / 2, 0, ROWS / 2);
    const at = g.attributes.position;
    const uv = g.attributes.uv;
    const colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const out = Math.max(-x, x - COLS, -z, z - ROWS);
      const [c, r] = [Math.floor(x + 1e-6), Math.floor(z + 1e-6)];
      const [u, v] = [(x - c) * 2 - 1, (z - r) * 2 - 1];
      const puff = (1 - u ** 6) * (1 - v ** 6);
      let y = quilt.path.has(c + r * COLS) && c >= 0 && c < COLS ? 0.03 : puff * (TOP - 0.01);
      if (out > 0) y = 0.06 * Math.sin(Math.min(1, out) * Math.PI) - Math.max(0, out - 0.75) * 1.2;
      at.setY(i, y);
      uv.setXY(i, limit(x / COLS, 0, 1), 1 - limit(z / ROWS, 0, 1));
      const shade = out > 0 ? 1 : 0.78 + 0.22 * Math.min(1, y / 0.05);
      colors.fill(shade, i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }
  show(index) {
    this.clear();
    if (index === this.quilt) return;
    this.quilt = index;
    const quilt = QUILTS[index];
    if (this.cloth) {
      this.scene.remove(this.cloth);
      for (const mesh of this.cloth.children) {
        mesh.geometry.dispose();
        if (mesh.material !== this.solid) {
          mesh.material.map?.dispose();
          mesh.material.dispose();
        }
      }
    }
    this.cloth = new THREE.Group();
    const top = new THREE.Mesh(this.quiltSurface(quilt), new THREE.MeshLambertMaterial({ map: drawQuilt(quilt), vertexColors: true }));
    top.receiveShadow = true;
    this.cloth.add(top);
    // A border of one colour covers the stretched edge of the cloth.
    const { edge } = FABRIC[quilt.id];
    this.cloth.add(this.still3d([
      ...[-0.56, 8.56].map(z => slab(14.2, 0.14, 1.06, edge, 6, -0.03, z)), slab(1.06, 0.14, 8, edge, -0.56, -0.03, 4), slab(1.06, 0.14, 8, edge, 12.56, -0.03, 4),
      ...[-1.12, 9.12].map(z => slab(14.3, 1.25, 0.1, edge, 6, -1.2, z)), slab(0.1, 1.1, 10.2, edge, -1.12, -1.05, 4),
    ], 0, 0, 0));
    for (const route of quilt.routes) {
      const start = route[0][1] + 0.5;
      const end = route[route.length - 1][1] + 0.5;
      const mat = [slab(1.1, 0.03, 0.98, FABRIC[quilt.id].path, -0.55, 0.1, start), slab(1.1, 0.03, 0.98, FABRIC[quilt.id].path, 12.55, 0.1, end)];
      this.cloth.add(this.still3d(mat, 0, 0, 0));
      this.sleeper.position.z = end;
    }
    for (const [c, r, what] of quilt.blocked) {
      if (what === 'cat') this.cloth.add(this.still3d(cat(), c + 0.85, TOP - 0.03, r + 0.5, 0, 0.92));
      if (what === 'book') this.cloth.add(this.still3d(book(), c + 0.5, TOP - 0.02, r + 0.5));
    }
    this.scene.add(this.cloth);
  }
  crowd(geometry, material, most, colored = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, most);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colored) mesh.setColorAt(0, this.c.set('#fff'));
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    return mesh;
  }
  addCrowds() {
    this.foes = {};
    for (const [type, make] of Object.entries(DREAMS)) {
      const { solid, glow } = this.model(`foe ${type}`, make);
      const most = FOES[type].boss ? 12 : MOST.foes;
      const body = this.crowd(solid, this.solid, most);
      body.castShadow = true;
      this.foes[type] = { body, glow: glow && this.crowd(glow, this.bright, most), most };
    }
    const pin = mergeGeometries([part(new THREE.CylinderGeometry(0.012, 0.004, 0.36, 5), '#ffffff', 0, 0, 0, { rz: -Math.PI / 2 }), ball(0.05, '#ffd25e', -0.18, 0, 0, {}, 7)]);
    this.shots = {
      pin: this.crowd(pin, this.bright, MOST.shots),
      lob: this.crowd(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshLambertMaterial(), MOST.shots),
      star: this.crowd(mergeGeometries(star(0.15, '#ffffff', 0, 0, 0, { rx: -Math.PI / 2 })), this.bright, MOST.shots),
    };
    this.puffMesh = this.crowd(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshLambertMaterial(), MOST.puffs);
    this.ringMesh = this.crowd(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), this.added, MOST.rings);
    this.beamMesh = this.crowd(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), this.added, MOST.beams);
    this.puddleMesh = this.crowd(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false }), MOST.puddles);
    const plate = new THREE.PlaneGeometry(1, 1);
    this.barBack = this.crowd(plate, new THREE.MeshBasicMaterial({ color: '#15131f', depthTest: false }), MOST.foes, false);
    this.barFill = this.crowd(plate, new THREE.MeshBasicMaterial({ depthTest: false }), MOST.foes);
    this.barBack.renderOrder = 5;
    this.barFill.renderOrder = 6;
  }
  addMarks() {
    // A soft pool of light under anything that shines.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const g = canvas.getContext('2d');
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(255,205,110,.55)');
    fade.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    this.pool = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.poolShape = new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2);

    this.reach = new THREE.Group();
    this.reachDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false }));
    this.reachEdge = new THREE.Mesh(new THREE.RingGeometry(0.985, 1.01, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }));
    this.reach.add(this.reachDisc, this.reachEdge);
    this.reach.visible = false;
    const frame = [[0, -0.47, 1, 0.06], [0, 0.47, 1, 0.06], [-0.47, 0, 0.06, 1], [0.47, 0, 0.06, 1]].map(([x, z, w, d]) => part(new THREE.BoxGeometry(w, 0.02, d), '#ffffff', x, 0, z));
    this.mark = new THREE.Mesh(mergeGeometries(frame), new THREE.MeshBasicMaterial({ depthWrite: false }));
    this.mark.visible = false;
    this.ghost = new THREE.Mesh(undefined, this.ghostly);
    this.ghost.visible = false;
    this.scene.add(this.reach, this.mark, this.ghost);
  }
  clear() {
    for (const group of this.towers?.values() ?? []) this.scene.remove(group);
    this.towers.clear();
    this.puffs.length = this.rings.length = this.beams.length = 0;
  }

  // Small pictures of every thing and dream, for buttons and cards.
  pictures() {
    const size = 144;
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight('#fff2dc', 2.6);
    light.position.set(2, 4, 3);
    scene.add(new THREE.HemisphereLight('#ffffff', '#b0a090', 2), light);
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    const found = {};
    const box = new THREE.Box3();
    const take = (name, make, turn) => {
      const { solid, glow } = this.model(name, make);
      const group = new THREE.Group();
      group.add(new THREE.Mesh(solid, this.solid));
      if (glow) group.add(new THREE.Mesh(glow, this.bright));
      group.rotation.y = turn;
      scene.add(group);
      box.setFromObject(group);
      box.getCenter(this.p);
      const across = box.getSize(this.s).length();
      camera.position.set(this.p.x, this.p.y + across * 0.75, this.p.z + across * 1.72);
      camera.lookAt(this.p);
      this.renderer.render(scene, camera);
      found[name] = this.canvas.toDataURL();
      scene.remove(group);
    };
    for (const [id, make] of Object.entries(THINGS)) take(id, make, -0.5);
    for (const [id, make] of Object.entries(DREAMS)) take(`foe ${id}`, make, -0.75);
    this.resize();
    return found;
  }

  // ---- camera

  // Fills the stage with the bed. On a tall screen the pillow goes at the top, on a wide one at the right.
  resize() {
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    const { camera } = this;
    camera.aspect = w / h;
    this.tall = w / h < 1.05;
    const tilt = this.tall ? 1.02 : 0.98; // radians above the horizon
    const back = this.tall ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1);
    this.toCamera.copy(back);
    const away = back.clone().multiplyScalar(Math.cos(tilt)).setY(Math.sin(tilt));
    const look = new THREE.Vector3(6.5, 0, 4);
    const corners = [];
    for (const x of [-0.75, 14.3]) for (const z of [-0.1, 8.1]) for (const y of [0, 0.5]) corners.push(new THREE.Vector3(x, y, z));
    const bounds = far => {
      camera.position.copy(look).addScaledVector(away, far);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const seen = corners.map(v => v.clone().project(camera));
      const [xs, ys] = [seen.map(v => v.x), seen.map(v => v.y)];
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    };
    let far = 30;
    for (let i = 0; i < 6; i++) {
      // Finds the distance at which the bed just fits, then moves the view to its middle, and repeats.
      let [near, most] = [6, 70];
      for (let j = 0; j < 18; j++) {
        far = (near + most) / 2;
        const [l, r, b, t] = bounds(far);
        if (r - l < 1.98 && t - b < 1.96) most = far;
        else near = far;
      }
      const [l, r, b, t] = bounds(far);
      const half = Math.tan((camera.fov * Math.PI) / 360) * far;
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), back);
      look.addScaledVector(right, ((l + r) / 2) * half * camera.aspect);
      look.addScaledVector(back, (-(b + t) / 2) * (half / Math.sin(tilt)));
    }
    bounds(far);
    this.home = camera.position.clone();
  }
  // The patch under a point on the screen. With `tops`, a tall thing whose top is there wins.
  pick(x, y, game, tops = false) {
    const box = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera({ x: ((x - box.left) / box.width) * 2 - 1, y: 1 - ((y - box.top) / box.height) * 2 }, this.camera);
    const { origin, direction } = this.ray.ray;
    const patch = height => {
      const k = (height - origin.y) / direction.y;
      const [c, r] = [Math.floor(origin.x + direction.x * k), Math.floor(origin.z + direction.z * k)];
      return c >= 0 && r >= 0 && c < COLS && r < ROWS ? { c, r } : null;
    };
    const ground = patch(TOP);
    if (tops && !(ground && game.towerAt(ground.c, ground.r))) {
      const high = patch(0.6);
      if (high && game.towerAt(high.c, high.r)) return high;
    }
    return ground;
  }

  // ---- effects

  puff(x, y, z, color, n, speed = 1) {
    if (this.still) n = Math.ceil(n / 3);
    for (let i = 0; i < n && this.puffs.length < MOST.puffs; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.4 + Math.random()) * speed;
      this.puffs.push({ x, y, z, vx: Math.cos(a) * s, vy: (1 + Math.random() * 1.6) * speed, vz: Math.sin(a) * s, left: 1, k: 1.6 + Math.random(), size: 0.6 + Math.random() * 0.9, color });
    }
  }
  ring(x, z, from, to, color, time = 0.4) {
    if (this.rings.length < MOST.rings) this.rings.push({ x, z, from, to, color, age: 0, time });
  }
  react(e) {
    if (e.type === 'beam') {
      const look = FORMS[e.tower.form].look;
      if (this.beams.length < MOST.beams) this.beams.push({ from: e.tower, high: { lighthouse: 0.95, candelabra: 0.95 }[look] ?? 0.55, x: e.x, z: e.z, y: this.heightOf(e.foe), age: 0, time: look === 'candelabra' ? 0.2 : 0.16, wide: look === 'lighthouse' ? 0.13 : look === 'candelabra' ? 0.03 + e.heat * 0.022 : 0.06, color: look === 'candelabra' ? '#ff9a4a' : '#ffe08a' });
    } else if (e.type === 'pulse') {
      const { range, look } = FORMS[e.tower.form];
      this.ring(e.tower.x, e.tower.z, 0.3, range, e.nap ? '#b8a4ff' : look === 'gramophone' ? '#58c9ac' : '#3f9a86', 0.55);
    } else if (e.type === 'splash') {
      this.ring(e.x, e.z, 0.2, e.r, '#c9703a', 0.3);
      this.puff(e.x, 0.15, e.z, e.puddle ? '#7a4a2f' : '#c98548', 7, 0.9);
    } else if (e.type === 'spark') this.puff(e.x, 0.35, e.z, '#ffe08a', 2, 0.7);
    else if (e.type === 'pop') {
      const boss = FOES[e.foe.type].boss;
      this.puff(e.foe.x, 0.35, e.foe.z, KIND_COLOR[e.foe.kind] || '#dfe3ee', boss ? 60 : 7, boss ? 2 : 1);
      if (boss) this.ring(e.foe.x, e.foe.z, 0.4, 3, '#a89a70', 0.8);
    } else if (e.type === 'shift') this.ring(e.foe.x, e.foe.z, 0.3, 1.3, KIND_COLOR[e.foe.kind], 0.5);
    else if (e.type === 'leak') {
      this.shake = Math.min(1, this.shake + 0.25 + e.harm * 0.05);
      this.puff(12.6, 0.4, e.foe.z, '#ffffff', 8);
    } else if (e.type === 'place' || e.type === 'upgrade') {
      this.ring(e.tower.x, e.tower.z, 0.2, 0.9, '#ffe6a8', 0.35);
      this.puff(e.tower.x, 0.2, e.tower.z, '#f6ecd6', 8, 0.8);
      const group = this.towers.get(e.tower.id);
      if (group) group.userData.born = this.time;
    } else if (e.type === 'sell') this.puff(e.tower.x, 0.3, e.tower.z, '#f6ecd6', 12);
  }
  heightOf(f) {
    return PATH_TOP + { moth: 0.75, mare: 0.8, under: 0.6, draught: 0.7 }[f.type] || PATH_TOP + 0.35;
  }

  // ---- one frame

  put(mesh, i, x, y, z, { turn = 0, roll = 0, sx = 1, sy = sx, sz = sx, color } = {}) {
    this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, turn, roll)), this.s.set(sx, sy, sz));
    mesh.setMatrixAt(i, this.m);
    if (color) mesh.setColorAt(i, color);
  }
  done(mesh, n) {
    mesh.count = n;
    mesh.visible = n > 0;
    if (!n) return;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  // `alpha` is how far the frame lies between the last two steps. `marks` says what the player points at.
  draw(game, alpha, dt, marks = {}) {
    this.time += dt;
    this.drawLight(game, dt);
    this.drawTowers(game, dt);
    this.drawFoes(game, alpha);
    this.drawShots(game, alpha);
    this.drawEffects(game, dt);
    this.drawMarks(game, marks);
    const { camera } = this;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    camera.position.copy(this.home);
    if (!this.still && this.shake) {
      camera.position.x += Math.sin(this.time * 61) * this.shake * 0.12;
      camera.position.z += Math.sin(this.time * 47) * this.shake * 0.12;
    }
    this.sleeper.scale.y = this.still ? 1 : 1 + Math.sin(this.time * 1.4) * 0.025;
    this.renderer.render(this.scene, camera);
  }
  drawLight(game, dt) {
    // Morning only breaks when the night is won.
    const target = game.over === 'won' ? 3 : (Math.min(game.wave, LAST_WAVE) / LAST_WAVE) * 2;
    this.morning = this.still ? target : mix(this.morning, target, Math.min(1, dt * 0.8));
    const i = Math.min(2, Math.floor(this.morning));
    const [a, b, k] = [NIGHT[i], NIGHT[i + 1], this.morning - i];
    const blend = (color, key) => color.set(a[key]).lerp(this.c.set(b[key]), k);
    blend(this.sun.color, 'sun');
    blend(this.fill.color, 'fill');
    blend(this.fill.groundColor, 'ground');
    this.sun.intensity = mix(a.power, b.power, k);
    this.fill.intensity = mix(a.fillPower, b.fillPower, k);
    this.scene.background ||= new THREE.Color();
    blend(this.scene.background, 'sky');
  }
  drawTowers(game, dt) {
    for (const [id, group] of this.towers)
      if (!game.towers.some(t => t.id === id)) {
        this.scene.remove(group);
        this.towers.delete(id);
      }
    for (const t of game.towers) {
      let group = this.towers.get(t.id);
      if (!group) {
        group = new THREE.Group();
        group.position.set(t.x, TOP - 0.02, t.z);
        group.userData = { born: this.time, turn: 0, form: null };
        this.scene.add(group);
        this.towers.set(t.id, group);
      }
      const data = group.userData;
      const form = FORMS[t.form];
      if (data.form !== t.form) {
        data.form = t.form;
        group.clear();
        const { solid, glow } = this.model(form.look, THINGS[form.look]);
        const body = new THREE.Mesh(solid, this.solid);
        body.castShadow = body.receiveShadow = true;
        data.top = new THREE.Group();
        data.top.add(body);
        if (glow) data.top.add(new THREE.Mesh(glow, this.bright));
        group.add(data.top);
        if (form.elements.includes('light') || form.look === 'samovar') {
          const pool = new THREE.Mesh(this.poolShape, this.pool);
          pool.position.y = 0.03;
          group.add(pool);
        }
        if (!form.next.length) {
          const trim = this.model('heirloom', () => ({ solid: [hoop(0.4, 0.035, '#ffcf4d', 0, 0.03, 0, flat), ...around(8, a => ball(0.05, '#fff4d0', Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4, {}, 7))] }));
          group.add(new THREE.Mesh(trim.solid, this.solid));
        }
      }
      // Turn the front towards the target, or towards the player when idle. Mobiles just drift round.
      let want = Math.atan2(-this.toCamera.z, this.toCamera.x) + 0.5;
      if (t.lookX !== undefined && game.out.length) want = Math.atan2(-t.lookZ, t.lookX);
      if (form.look === 'mobile') data.turn = this.still ? 0 : this.time * 0.6;
      else if (!['box1', 'box2', 'candelabra'].includes(form.look) || !game.out.length) {
        const gap = Math.atan2(Math.sin(want - data.turn), Math.cos(want - data.turn));
        data.turn += gap * Math.min(1, dt * 14);
      }
      data.top.rotation.y = data.turn;
      const age = (this.time - data.born) * 3.2;
      const pop = this.still || age > 1 ? 1 : 1 + Math.sin(age * Math.PI) * 0.28;
      // A little squash on every shot.
      const kick = this.still ? 0 : Math.max(0, t.wait * form.rate - 0.72) * 0.35;
      group.scale.set(pop * (1 + kick * 0.5), pop * (1 - kick), pop * (1 + kick * 0.5));
    }
  }
  drawFoes(game, alpha) {
    const n = {};
    let bars = 0;
    for (const type in this.foes) n[type] = 0;
    const barWay = this.camera.quaternion;
    for (const f of game.foes) {
      const { body, glow, most } = this.foes[f.type];
      if (f.gone || n[f.type] >= most) continue;
      const type = FOES[f.type];
      const i = n[f.type]++;
      const at = f.route.place(mix(f.was, f.d, alpha), f.lane, this.at);
      // Faces lean towards the player, or they would mostly be seen from the side.
      const turn = Math.atan2(-(at.dz + this.toCamera.z * 0.75), at.dx + this.toCamera.x * 0.75);
      const napping = f.nap > 0;
      const pace = this.still || napping ? 0 : 1;
      const beat = this.time * (4 + type.speed * 5) + f.id * 1.7;
      let y = PATH_TOP + (type.flies ? 0.55 + Math.sin(this.time * 3 + f.id) * 0.06 * pace : Math.abs(Math.sin(beat)) * 0.07 * pace * (type.boss ? 0.6 : 1));
      const squash = type.flies ? 1 : 1 + Math.sin(beat * 2) * 0.05 * pace;
      const grown = (type.boss ? 1.1 : 1.22) * Math.min(1, 0.35 + f.d * 1.2);
      const wing = type.flies && pace ? 0.45 + 0.55 * Math.abs(Math.sin(this.time * 17 + f.id)) : 1;
      const color = this.c.set('#ffffff');
      if (f.type === 'mare') color.set(KIND_COLOR[f.kind]).lerp(new THREE.Color('#ffffff'), 0.25).multiplyScalar(1.5);
      const glowColor = this.tint ||= new THREE.Color();
      glowColor.copy(color);
      if (napping) color.multiplyScalar(0.5);
      else if (f.slowFor > 0) color.lerp(this.cold ||= new THREE.Color('#5fcfb4'), 0.5);
      if (f.burnFor > 0) color.lerp(this.hot ||= new THREE.Color('#ff7a30'), 0.45);
      if (game.time - f.hurtAt < 0.09) color.multiplyScalar(2.2);
      const shape = { turn, roll: type.boss ? 0 : Math.sin(beat) * 0.09 * pace, sx: grown, sy: grown * squash, sz: grown * wing, color };
      this.put(body, i, at.x, y, at.z, shape);
      if (glow) this.put(glow, i, at.x, y, at.z, { ...shape, color: glowColor });
      if (f.hp < f.maxHp && bars < MOST.foes && !type.boss) {
        const wide = 0.3 + type.size * 0.9;
        const high = y + type.size * 2 + 0.36;
        const left = Math.max(0.02, f.hp / f.maxHp);
        this.barBack.setMatrixAt(bars, this.m.compose(this.p.set(at.x, high, at.z), barWay, this.s.set(wide + 0.05, 0.12, 1)));
        // The fill shrinks towards its left end, which is a different way for each camera.
        const shift = (wide * (left - 1)) / 2;
        this.p.set(shift, 0, 0.001).applyQuaternion(barWay);
        this.p.x += at.x;
        this.p.y += high;
        this.p.z += at.z;
        this.barFill.setMatrixAt(bars, this.m.compose(this.p, barWay, this.s.set(wide * left, 0.07, 1)));
        this.barFill.setColorAt(bars, this.c.set(KIND_COLOR[f.kind] || '#fff4e2'));
        bars++;
      }
    }
    for (const type in this.foes) {
      this.done(this.foes[type].body, n[type]);
      if (this.foes[type].glow) this.done(this.foes[type].glow, n[type]);
    }
    this.done(this.barBack, bars);
    this.done(this.barFill, bars);
  }
  drawShots(game, alpha) {
    const n = { pin: 0, lob: 0, star: 0 };
    for (const s of game.shots) {
      if (n[s.kind] >= MOST.shots) continue;
      const [x, z] = [mix(s.wasX ?? s.x, s.x, alpha), mix(s.wasZ ?? s.z, s.z, alpha)];
      const i = n[s.kind]++;
      if (s.kind === 'pin') this.put(this.shots.pin, i, x, 0.4, z, { turn: Math.atan2(-s.vz, s.vx), sx: s.form.pointed ? 1.9 : 1, color: this.c.set('#ffffff') });
      else if (s.kind === 'star') this.put(this.shots.star, i, x, 0.55, z, { turn: s.age * 9, sx: 1, color: this.c.set(s.id % 2 ? '#ffe27a' : '#8ff0d6') });
      else {
        const k = Math.min(1, s.age / s.flight);
        this.put(this.shots.lob, i, x, mix(0.7, PATH_TOP, k) + Math.sin(k * Math.PI) * 0.9, z, { sx: s.form.splash, color: this.c.set(s.form.puddle ? '#7a4a2f' : '#d98a3e') });
      }
    }
    for (const kind in n) this.done(this.shots[kind], n[kind]);
  }
  drawEffects(game, dt) {
    let n = 0;
    for (const p of this.puffs) {
      p.left -= dt * p.k;
      p.vy -= dt * 5;
      p.x += p.vx * dt;
      p.y = Math.max(0.08, p.y + p.vy * dt);
      p.z += p.vz * dt;
      if (p.left > 0) this.put(this.puffMesh, n++, p.x, p.y, p.z, { turn: p.left * 6, sx: p.size * Math.min(1, p.left * 2), color: this.c.set(p.color) });
    }
    this.puffs = this.puffs.filter(p => p.left > 0);
    this.done(this.puffMesh, n);

    n = 0;
    for (const r of this.rings) {
      r.age += dt;
      const k = Math.min(1, r.age / r.time);
      this.put(this.ringMesh, n++, r.x, TOP + 0.05, r.z, { sx: this.still ? r.to : mix(r.from, r.to, 1 - (1 - k) ** 2), sy: 1, color: this.c.set(r.color).multiplyScalar(1 - k) });
    }
    this.rings = this.rings.filter(r => r.age < r.time);
    this.done(this.ringMesh, n);

    n = 0;
    for (const b of this.beams) {
      b.age += dt;
      const [x, y, z] = [b.x - b.from.x, b.y - b.high, b.z - b.from.z];
      const flatWay = Math.hypot(x, z);
      const thin = b.wide * (1 - b.age / b.time) + 0.012;
      this.put(this.beamMesh, n++, b.from.x, b.high, b.from.z, { turn: Math.atan2(-z, x), roll: Math.atan2(y, flatWay), sx: Math.hypot(x, y, z), sy: thin, sz: thin, color: this.c.set(b.color).multiplyScalar(Math.max(0, 1.2 - b.age / b.time)) });
    }
    this.beams = this.beams.filter(b => b.age < b.time);
    this.done(this.beamMesh, n);

    n = 0;
    for (const p of game.puddles) {
      if (n >= MOST.puddles) break;
      const k = Math.min(1, p.left * 2.5, (p.last - p.left) * 8);
      this.put(this.puddleMesh, n, p.x, TOP + 0.012 + n * 0.0007, p.z, { sx: p.r * Math.max(0.01, k), sy: 1, color: this.c.set('#6b3d26') });
      n++;
    }
    this.done(this.puddleMesh, n);
  }
  drawMarks(game, { patch, form, tower, bad }) {
    const shown = tower ? FORMS[tower.form] : form && FORMS[form];
    const at = tower ? [tower.x, tower.z] : patch && [patch.c + 0.5, patch.r + 0.5];
    this.mark.visible = !!at;
    this.reach.visible = !!(at && shown && !bad);
    this.ghost.visible = !!(at && form && !tower);
    if (!at) return;
    const color = bad ? '#ff5c4d' : (shown && ELEMENT_COLOR[shown.elements[0]]) || '#fff4e2';
    this.mark.position.set(at[0], TOP + 0.02, at[1]);
    this.mark.material.color.set(color);
    if (shown) {
      this.reach.position.set(at[0], TOP + 0.04, at[1]);
      this.reach.scale.set(shown.range, 1, shown.range);
      this.reachDisc.material.color.set(color);
      this.reachEdge.material.color.set(color);
    }
    if (this.ghost.visible) {
      this.ghost.geometry = this.model(shown.look, THINGS[shown.look]).solid;
      this.ghost.position.set(at[0], TOP, at[1]);
      this.ghost.rotation.y = Math.atan2(-this.toCamera.z, this.toCamera.x) + 0.5;
    }
  }
}
