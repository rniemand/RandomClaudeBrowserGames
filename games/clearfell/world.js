// Clearfell: everything drawn in 3D. Reads the game's state and never changes it.

const LOOKS = {
  pine: { sky: ['#a9dbe8', '#eaf6e4'], ground: '#8fc25c', low: '#79ad4e', rock: '#9aa39a', water: '#3f9fc4', stump: '#e8c48d' },
  maple: { sky: ['#f3c9a0', '#fdeed3'], ground: '#b9ab55', low: '#a3924a', rock: '#8d8379', water: '#4a86a8', stump: '#e9b980' },
  palm: { sky: ['#7fd3d6', '#fff0c9'], ground: '#efd08a', low: '#e2bd72', rock: '#c19468', water: '#25a9b8', stump: '#d9a868' },
  fir: { sky: ['#8fa9d6', '#e9eefb'], ground: '#eef3fa', low: '#d8e3f1', rock: '#8792a8', water: '#7fb6d9', stump: '#d7b48a' },
  char: { sky: ['#3a2430', '#c8623c'], ground: '#5a4a4c', low: '#4b3d42', rock: '#2f282d', water: '#f07a2b', stump: '#e0793a' },
  cap: { sky: ['#3f3a72', '#c79ad0'], ground: '#5f8f7c', low: '#507d71', rock: '#6a5f86', water: '#7f5fc0', stump: '#f3e3d3' },
  glass: { sky: ['#17324f', '#6fc3cf'], ground: '#3d5f7d', low: '#34536f', rock: '#223a54', water: '#9ee8e4', stump: '#c5f3ee' },
  giant: { sky: ['#5d8f86', '#f4e7b0'], ground: '#6f9a4d', low: '#5f8742', rock: '#7d7f6c', water: '#3b8a94', stump: '#efc68b' },
};
const PAINT = '#ff5a1f'; // marking paint, used for everything that belongs to the player

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vec = a => new THREE.Vector3(a[0], a[1], a[2]);
const UP = V(0, 1, 0);

// Joins coloured shapes into one flat-shaded geometry. Lower parts are drawn darker.
function build(parts, { shade = 0.45, height = 1.6 } = {}) {
  const list = parts.map(([geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    g.computeVertexNormals();
    const c = new THREE.Color(color);
    const at = g.attributes.position;
    const colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const k = 1 - shade + shade * clamp(at.getY(i) / height, 0, 1);
      colors.set([c.r * k, c.g * k, c.b * k], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  });
  return mergeGeometries(list);
}
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const rod = (a, b, h, n = 5) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

const TREES = {
  pine: () => build([[rod(0.08, 0.11, 0.4), '#7a5233', 0, 0.2], [cone(0.52, 0.8), '#2f8f55', 0, 0.68], [cone(0.42, 0.72), '#38a05f', 0, 1.1, 0, 0, 0.5], [cone(0.28, 0.6), '#4bb46c', 0, 1.52, 0, 0, 1]]),
  maple: () => build([[rod(0.08, 0.12, 0.6), '#7b4a35', 0, 0.3], [ball(0.52), '#ffffff', 0, 0.98], [ball(0.34), '#f4e6da', 0.24, 1.32, 0.1]]),
  palm: () =>
    build([
      [rod(0.07, 0.12, 1.35), '#b98a55', 0.05, 0.67, 0, 0, 0, -0.08],
      ...[0, 1, 2, 3, 4, 5].map(i => {
        const g = cone(0.17, 0.85, 3);
        g.scale(1, 1, 0.35);
        g.rotateZ(-Math.PI / 2 - 0.35);
        g.translate(0.4, -0.08, 0);
        return [g, i % 2 ? '#4fae5a' : '#3f9850', 0.1, 1.42, 0, 0, (i * TAU) / 6];
      }),
      [ball(0.1), '#8a5a35', 0.1, 1.3, 0.1],
    ]),
  fir: () => build([[rod(0.08, 0.11, 0.35), '#6f5443', 0, 0.17], [cone(0.5, 0.7), '#4d7f86', 0, 0.6], [cone(0.4, 0.34), '#f6fbff', 0, 0.86], [cone(0.37, 0.7), '#4d7f86', 0, 1.1, 0, 0, 0.5], [cone(0.27, 0.42), '#ffffff', 0, 1.42, 0, 0, 0.5]]),
  char: () =>
    build([
      [rod(0.05, 0.14, 1.5), '#2b2226', 0, 0.75],
      [cone(0.05, 0.7, 4), '#38292b', 0.2, 1.05, 0, 0, 0, -0.8],
      [cone(0.05, 0.6, 4), '#38292b', -0.18, 0.85, 0.05, 0, 0, 0.9],
      [ball(0.07), '#ff8a3c', 0, 0.45, 0.1],
      [ball(0.055), '#ffb14e', 0.44, 1.3],
      [cone(0.09, 0.3, 4), '#ff6a2b', 0, 1.6],
    ], { shade: 0.1 }),
  cap: () => {
    const top = new THREE.SphereGeometry(0.5, 8, 4, 0, TAU, 0, Math.PI / 2);
    top.scale(1, 0.8, 1);
    return build([[rod(0.12, 0.17, 0.95, 6), '#f0e2d2', 0, 0.47], [top, '#ffffff', 0, 0.85], [cone(0.49, 0.12, 8), '#e8c8d8', 0, 0.86, 0, Math.PI], [ball(0.09), '#fff8ea', 0.24, 1.14, 0.12], [ball(0.07), '#fff8ea', -0.2, 1.18, 0.16], [ball(0.08), '#fff8ea', 0, 1.13, -0.26]]);
  },
  glass: () => {
    const shard = (r, h) => {
      const g = new THREE.OctahedronGeometry(1);
      g.scale(r, h, r);
      return g;
    };
    return build([[shard(0.3, 0.95), '#d9fbff', 0, 0.9], [shard(0.16, 0.55), '#a8eef2', 0.24, 0.5, 0.05, 0, 0, -0.45], [shard(0.15, 0.5), '#c3d8ff', -0.22, 0.45, -0.08, 0.2, 0, 0.5]]);
  },
  giant: () => build([[rod(0.12, 0.22, 0.95, 7), '#8a5a3c', 0, 0.47], [ball(0.44, 1), '#5fa04c', 0, 1.12], [ball(0.31), '#6fb158', 0.32, 0.98, 0.1], [ball(0.3), '#558f45', -0.3, 1, -0.12], [ball(0.28), '#7fc163', 0.02, 1.46, 0.06]]),
};
// Tints multiply the tree's own colours.
const TINTS = {
  pine: ['#ffffff', '#e6f2d8', '#d3ecdf', '#f3ffd6'],
  maple: ['#ffb02e', '#f2772b', '#d8432c', '#ffcf4a', '#b98f3a'],
  palm: ['#ffffff', '#efffd9', '#ffeccb'],
  fir: ['#ffffff', '#e2ecff', '#d7f2f2'],
  char: ['#ffffff', '#d8c8c8'],
  cap: ['#e8637f', '#f08f5a', '#b277e0', '#f2b8c8'],
  glass: ['#ffffff', '#b9f3e6', '#cfd6ff', '#8fe1ff'],
  giant: ['#ffffff', '#f3ffd0', '#dff5e0'],
};

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8c93b8', 1.7));
    const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
    sun.position.set(-5, 8, 7);
    this.scene.add(sun);
    this.turn = new THREE.Quaternion();
    this.zoom = 1;
    this.area = { x: 0, y: 0, w: 1, h: 1 };
    this.globe = new THREE.Group();
    this.scene.add(this.globe);
    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.fallers = [];
    this.shakers = new Map();
    this.chips = [];
    this.puffs = [];
    this.spin = 0;
    this.m = new THREE.Matrix4();
    this.makeKit();
  }
  instanced(geometry, count, material = this.solid) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  }
  // Things that are the same on every world.
  makeKit() {
    const S = { shade: 0.25, height: 0.7 };
    this.kit = new THREE.Group();
    this.globe.add(this.kit);
    const man = build([[box(0.11, 0.2, 0.13), '#2f4a63', -0.07, 0.1], [box(0.11, 0.2, 0.13), '#2f4a63', 0.07, 0.1], [box(0.3, 0.27, 0.2), PAINT, 0, 0.33], [box(0.31, 0.05, 0.21), '#fff6d8', 0, 0.33], [box(0.19, 0.17, 0.18), '#e9b48b', 0, 0.56], [box(0.24, 0.08, 0.26), '#fff6d8', 0, 0.68, 0.02]], S);
    const axe = build([[rod(0.02, 0.02, 0.5, 4), '#8d5f39', 0, 0.2], [box(0.05, 0.12, 0.2), '#dfe8ec', 0, 0.42, 0.07]], { shade: 0 });
    const log = build([[rod(0.075, 0.075, 0.62, 6), '#a06b41', 0, 0, 0, Math.PI / 2], [rod(0.06, 0.06, 0.63, 6), '#f0cf9a', 0, 0, 0, Math.PI / 2]], { shade: 0 });
    this.men = this.instanced(man, 100);
    this.axes = this.instanced(axe, 100);
    this.logs = this.instanced(log, 400);
    this.chipMesh = this.instanced(build([[box(0.1, 0.05, 0.14), '#ffffff']], { shade: 0 }), 260);
    this.puffMesh = this.instanced(ball(0.2), 60, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
    this.kit.add(this.men, this.axes, this.logs, this.chipMesh, this.puffMesh);

    // The player's own axe. Its head grows with the reach upgrade.
    this.bigAxe = new THREE.Group();
    this.bigHead = new THREE.Mesh(build([[box(0.16, 0.62, 0.5), PAINT, 0, 1.75, 0.12], [box(0.1, 0.84, 0.3), '#f2f7f8', 0, 1.75, 0.5]], { shade: 0 }), this.solid);
    this.bigAxe.add(new THREE.Mesh(build([[rod(0.07, 0.09, 2.1, 6), '#c08a55', 0, 1]], { shade: 0 }), this.solid), this.bigHead);
    this.bigAxe.visible = false;
    this.swing = 1;

    const ring = new THREE.BufferGeometry();
    this.ringAt = new Float32Array(65 * 2 * 3);
    ring.setAttribute('position', new THREE.BufferAttribute(this.ringAt, 3));
    ring.setIndex(Array.from({ length: 64 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]).flat());
    const see = o => new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, ...o });
    this.ring = new THREE.Mesh(ring, see({ color: PAINT, opacity: 0.9, depthTest: false }));
    this.wind = new THREE.Mesh(ring.clone(), see({ color: '#ffffff', opacity: 0.8 }));
    this.ring.frustumCulled = this.wind.frustumCulled = false;
    this.ring.renderOrder = 3;
    this.ring.visible = this.wind.visible = false;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 7, 10, 1, true), see({ color: '#ffb300', opacity: 0.45, blending: THREE.AdditiveBlending }));
    this.beam.visible = false;
    this.kit.add(this.bigAxe, this.ring, this.wind, this.beam);

    this.millBody = build([[box(1.3, 0.62, 0.95), '#c98f58', 0, 0.31], [box(1.02, 0.1, 1.2), PAINT, -0.27, 0.86, 0, 0, 0, 0.52], [box(1.02, 0.1, 1.2), '#ff7a45', 0.27, 0.86, 0, 0, 0, -0.52], [box(0.9, 0.36, 0.8), '#b57c49', 0, 0.75], [box(0.2, 0.75, 0.2), '#7d6b60', 0.42, 1, -0.25], [box(0.34, 0.42, 0.04), '#4b3526', -0.3, 0.21, 0.48], [box(0.5, 0.12, 0.5), '#8f6440', 0.95, 0.1, 0.1]], S);
    this.millBlade = build([[rod(0.3, 0.3, 0.05, 12), '#eef4f5', 0, 0, 0, Math.PI / 2], [box(0.12, 0.12, 0.07), PAINT]], { shade: 0 });
  }

  // ---- one world's ground, trees and stumps
  show(sim) {
    if (this.ground) {
      this.globe.remove(this.ground);
      this.ground.traverse(o => {
        if (o.geometry && o.geometry !== this.millBody && o.geometry !== this.millBlade) o.geometry.dispose();
        if (o.material && o.material !== this.solid) o.material.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
    }
    this.sim = sim;
    const g = (this.g = sim.globe);
    const kind = g.type.tree;
    const look = (this.look = LOOKS[kind]);
    this.ground = new THREE.Group();
    this.globe.add(this.ground);
    document.body.style.setProperty('--sky1', look.sky[0]);
    document.body.style.setProperty('--sky2', look.sky[1]);

    const land = new THREE.IcosahedronGeometry(1, 30);
    const at = land.attributes.position;
    const colors = new Float32Array(at.count * 3);
    const [cGround, cLow, cRock] = [look.ground, look.low, look.rock].map(c => new THREE.Color(c));
    const c = new THREE.Color();
    for (let i = 0; i < at.count; i++) {
      const p = [at.getX(i), at.getY(i), at.getZ(i)];
      const h = g.height(p);
      const dip = clamp((g.sea + 0.12 - h) * 1.6, 0, 1);
      const rise = clamp((h - g.rock) * 1.5, 0, 1.1);
      const r = g.R - dip * 0.75 + rise * g.size;
      at.setXYZ(i, p[0] * r, p[1] * r, p[2] * r);
      c.copy(cGround).lerp(cLow, 0.5 + 0.5 * Math.sin(h * 7)).lerp(cRock, clamp((h - g.rock + 0.12) * 6, 0, 1));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    land.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    land.computeVertexNormals();
    this.ground.add(new THREE.Mesh(land, this.solid));
    const water = new THREE.MeshLambertMaterial({ color: look.water, emissive: look.water, emissiveIntensity: kind === 'char' ? 0.8 : 0.15 });
    this.ground.add(new THREE.Mesh(new THREE.IcosahedronGeometry(g.R - 0.24, 24), water));

    const tree = TREES[kind]();
    this.trees = this.instanced(tree, g.count);
    this.trees.count = g.count;
    this.falling = this.instanced(tree, 300);
    this.stumps = this.instanced(build([[rod(0.13, 0.17, 0.16, 7), look.stump, 0, 0.08]], { shade: 0 }), g.count);
    this.base = [];
    this.tint = [];
    const rnd = dice(g.index * 31 + 7).fraction;
    const tints = TINTS[kind].map(t => new THREE.Color(t));
    for (let i = 0; i < g.count; i++) {
      const up = vec(g.trees[i]);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, up).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rnd() * TAU));
      const s = (0.85 + rnd() * 0.4) * g.size;
      this.base.push({ p: up.multiplyScalar(g.R - 0.03), q, s });
      const tone = tints[Math.floor(rnd() * tints.length)].clone().multiplyScalar(0.88 + rnd() * 0.2);
      this.tint.push(tone);
      this.trees.setColorAt(i, tone);
      this.falling.setColorAt(i % 300, tone);
      this.setTree(i, sim.hp[i] > 0 ? 1 : 0);
      if (sim.hp[i] <= 0) this.addStump(i);
    }
    this.ground.add(this.trees, this.falling, this.stumps);
    this.fallers.length = 0;
    this.shakers.clear();
    this.mills = [];
    this.amberTree = -1;
    this.syncMills();
  }
  setTree(i, scale, tilt) {
    const b = this.base[i];
    const s = b.s * scale;
    this.trees.setMatrixAt(i, this.m.compose(b.p, tilt ? tilt.clone().multiply(b.q) : b.q, V(s, s, s)));
    this.trees.instanceMatrix.needsUpdate = true;
  }
  addStump(i) {
    const b = this.base[i];
    this.stumps.setMatrixAt(this.stumps.count++, this.m.compose(b.p, b.q, V(b.s, b.s, b.s)));
    this.stumps.instanceMatrix.needsUpdate = true;
  }
  syncMills() {
    for (const m of this.mills) if (!this.sim.mills.includes(m.of)) this.ground.remove(m.group);
    this.mills = this.sim.mills.map(of => {
      const known = this.mills.find(m => m.of === of);
      if (known) return known;
      const group = new THREE.Group();
      const blade = new THREE.Mesh(this.millBlade, this.solid);
      blade.position.set(0.98, 0.3, 0.1);
      group.add(new THREE.Mesh(this.millBody, this.solid), blade);
      group.position.copy(vec(of.p).multiplyScalar(this.g.R - 0.04));
      group.quaternion.setFromUnitVectors(UP, vec(of.p));
      this.ground.add(group);
      return { of, group, blade, age: 0, bump: 0 };
    });
  }

  // ---- things that happen
  fell(e) {
    const { i, dir, by, depth } = e;
    let wait = Math.min(depth, 12) * 0.11;
    if (by === 'gale' && this.windFrom) wait += this.g.distance(this.windFrom, this.g.trees[i]) / 22;
    this.shakers.delete(i);
    this.setTree(i, 0);
    this.addStump(i);
    if (this.fallers.length < 300) this.fallers.push({ i, axis: vec(this.g.trees[i]).cross(vec(dir)).normalize(), t: -wait, landed: false });
  }
  hit(e) {
    if (this.shakers.size < 160) this.shakers.set(e.i, { t: 0, axis: vec(this.g.trees[e.i]).cross(vec(e.dir)).normalize() });
  }
  spray(p, n, color, lift = 0.6) {
    const up = vec(p);
    for (let k = 0; k < n && this.chips.length < 260; k++) {
      const side = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);
      this.chips.push({ p: up.clone().multiplyScalar(this.g.R + lift), v: side.addScaledVector(up, 2.5 + Math.random() * 2.5), t: 0, up, color: new THREE.Color(color), r: Math.random() * TAU });
    }
  }
  blow(e) {
    this.windFrom = e.p;
    this.windNow = { p: e.p, reach: e.reach, t: 0 };
  }
  setAmber(i) {
    if (i === this.amberTree) return;
    if (this.amberTree >= 0) this.trees.setColorAt(this.amberTree, this.tint[this.amberTree]);
    if (i >= 0) {
      this.trees.setColorAt(i, new THREE.Color(3, 1.5, 0.25));
      this.beam.position.copy(vec(this.g.trees[i]).multiplyScalar(this.g.R + 3));
      this.beam.quaternion.setFromUnitVectors(UP, vec(this.g.trees[i]));
    }
    this.trees.instanceColor.needsUpdate = true;
    this.amberTree = i;
  }

  // ---- where the player looks and points
  rotate(dx, dy) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0));
    this.turn.premultiply(q).normalize();
  }
  face(p, share = 1) {
    const now = vec(p).applyQuaternion(this.turn);
    const to = new THREE.Quaternion().setFromUnitVectors(now, V(0, 0, 1));
    this.turn.premultiply(new THREE.Quaternion().slerp(to, share)).normalize();
  }
  get view() {
    return V(0, 0, 1).applyQuaternion(this.turn.clone().invert()).toArray();
  }
  resize(area) {
    this.area = area;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.aim();
  }
  aim() {
    const { x, y, w, h } = this.area;
    const [W, H] = [innerWidth, innerHeight];
    const reach = (this.g?.R || 6) + 2.1 * (this.g?.size || 1);
    this.radius = (Math.min(w, h) / 2) * 0.97 * this.zoom;
    const k = (this.radius * Math.tan((this.camera.fov * Math.PI) / 360)) / (H / 2);
    this.camera.aspect = W / H;
    this.camera.position.z = reach * Math.sqrt(1 + 1 / (k * k));
    this.camera.near = Math.max(0.2, this.camera.position.z - reach * 1.5);
    this.camera.far = this.camera.position.z + reach * 1.2;
    this.center = [x + w / 2, y + h / 2];
    this.camera.setViewOffset(W, H, W / 2 - this.center[0], H / 2 - this.center[1], W, H);
    this.camera.updateMatrixWorld();
  }
  // The spot on the globe under a screen position, or null.
  pick(x, y) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
    const at = ray.ray.intersectSphere(new THREE.Sphere(V(0, 0, 0), this.g.R + 0.35), V(0, 0, 0));
    return at ? at.normalize().applyQuaternion(this.turn.clone().invert()).toArray() : null;
  }
  // Screen position of a spot on the globe, or null when it is round the back.
  project(p, lift = 1.5) {
    const v = vec(p).applyQuaternion(this.turn);
    if (v.z < 0.15) return null;
    v.multiplyScalar(this.g.R + lift).project(this.camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  }
  drawRing(mesh, p, reach, width) {
    const at = mesh.geometry.attributes.position;
    const up = vec(p);
    const side = vec(awayFrom(p, [0.31, 0.74, 0.6]));
    const other = up.clone().cross(side);
    for (let i = 0; i < 65; i++) {
      const a = (i / 64) * TAU;
      for (let k = 0; k < 2; k++) {
        const angle = Math.max(0, reach - k * width) / this.g.R;
        const v = up.clone().multiplyScalar(Math.cos(angle));
        v.addScaledVector(side, Math.cos(a) * Math.sin(angle)).addScaledVector(other, Math.sin(a) * Math.sin(angle));
        v.multiplyScalar(this.g.R + 0.3);
        at.setXYZ(i * 2 + k, v.x, v.y, v.z);
      }
    }
    at.needsUpdate = true;
    mesh.visible = true;
  }

  // pointer: { p, reach, color, axe } or null
  render(dt, pointer) {
    const { sim, g, m } = this;
    this.spin += dt;
    this.setAmber(sim.amber ? sim.amber.i : -1);
    this.beam.visible = this.amberTree >= 0;
    this.beam.material.opacity = 0.35 + 0.15 * Math.sin(this.spin * 5);

    for (const [i, s] of this.shakers) {
      s.t += dt;
      const k = s.t / 0.28;
      if (k >= 1) this.shakers.delete(i);
      this.setTree(i, 1, k < 1 ? new THREE.Quaternion().setFromAxisAngle(s.axis, Math.sin(k * 9) * 0.16 * (1 - k)) : null);
    }

    let n = 0;
    this.fallers = this.fallers.filter(f => (f.t += dt) < 1.35);
    for (const f of this.fallers) {
      const b = this.base[f.i];
      const k = clamp(f.t / 0.5, 0, 1);
      if (k >= 1 && !f.landed) {
        f.landed = true;
        if (this.fallers.length < 60) this.spray(g.trees[f.i], 2, this.look.low, 0.2);
      }
      const bounce = f.t > 0.5 ? Math.sin(clamp((f.t - 0.5) / 0.22, 0, 1) * Math.PI) * 0.09 : 0;
      const q = new THREE.Quaternion().setFromAxisAngle(f.axis, k * k * 1.48 - bounce).multiply(b.q);
      const s = b.s * (1 - clamp((f.t - 0.95) / 0.4, 0, 1));
      this.falling.setMatrixAt(n, m.compose(b.p, q, V(s, s, s)));
      this.falling.setColorAt(n++, this.tint[f.i]);
    }
    this.falling.count = n;
    this.falling.instanceMatrix.needsUpdate = true;
    this.falling.instanceColor.needsUpdate = true;

    this.drawCrew();
    for (const mill of this.mills) {
      mill.age += dt;
      mill.bump = Math.max(0, mill.bump - dt * 4);
      mill.blade.rotation.z -= dt * (4 + mill.bump * 14);
      const grow = Math.min(1, mill.age * 3);
      mill.group.scale.set(grow * (1 + mill.bump * 0.06), grow * (1 + mill.bump * 0.14), grow * (1 + mill.bump * 0.06)).multiplyScalar(Math.sqrt(g.size));
      if (mill.bump > 0.9 && this.puffs.length < 60) this.puffs.push({ p: mill.group.localToWorld(V(0.42, 1.45, -0.25)).applyQuaternion(this.turn.clone().invert()), t: 0 });
    }
    this.puffs = this.puffs.filter(p => (p.t += dt) < 1.4);
    this.puffs.forEach((p, i) => {
      p.p.addScaledVector(p.p.clone().normalize(), dt * 0.8);
      const s = 0.5 + p.t * 0.9 - Math.max(0, p.t - 0.9) * 2.4;
      this.puffMesh.setMatrixAt(i, m.compose(p.p, new THREE.Quaternion(), V(s, s, s)));
    });
    this.puffMesh.count = this.puffs.length;
    this.puffMesh.instanceMatrix.needsUpdate = true;

    this.chips = this.chips.filter(c => (c.t += dt) < 0.75);
    this.chips.forEach((c, i) => {
      c.v.addScaledVector(c.up, -14 * dt);
      c.p.addScaledVector(c.v, dt);
      const s = 1 - c.t / 0.8;
      this.chipMesh.setMatrixAt(i, m.compose(c.p, new THREE.Quaternion().setFromAxisAngle(V(0.6, 0.64, 0.48), c.r + c.t * 14), V(s, s, s)));
      this.chipMesh.setColorAt(i, c.color);
    });
    this.chipMesh.count = this.chips.length;
    this.chipMesh.instanceMatrix.needsUpdate = true;
    if (this.chipMesh.instanceColor) this.chipMesh.instanceColor.needsUpdate = true;

    this.wind.visible = false;
    if (this.windNow) {
      const w = this.windNow;
      w.t += dt;
      const r = w.t * 22;
      if (r > w.reach + 4) this.windNow = null;
      else {
        this.drawRing(this.wind, w.p, r, Math.min(r, 1.6));
        this.wind.material.opacity = 0.75 * (1 - r / (w.reach + 4));
      }
    }

    this.swing = Math.min(1, this.swing + dt * 4.5);
    this.ring.visible = this.bigAxe.visible = false;
    if (pointer?.p) {
      this.drawRing(this.ring, pointer.p, pointer.reach, 0.1 + g.R * 0.007);
      this.ring.material.color.set(pointer.color || PAINT);
      if (pointer.axe) {
        // Drawn upright on the screen, whichever way the globe is turned, and falling to the left.
        const scale = (0.75 + pointer.reach * 0.22) * (0.7 + g.R * 0.03);
        const k = this.swing;
        const angle = k < 0.35 ? -0.7 + (k / 0.35) * 2 : 1.3 - ((k - 0.35) / 0.65) * 2;
        const back = this.turn.clone().invert();
        this.bigAxe.position.copy(vec(pointer.p).multiplyScalar(g.R + 0.4)).add(V(1.1 * scale, -0.5 * scale, 1.4 * scale).applyQuaternion(back));
        this.bigAxe.quaternion.copy(back).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, angle))).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2));
        this.bigAxe.scale.setScalar(scale);
        this.bigHead.scale.set(1, 1, 1 + sim.goods.reach * 0.09);
        this.bigAxe.visible = true;
      }
    }

    this.aim();
    this.globe.quaternion.copy(this.turn);
    this.renderer.render(this.scene, this.camera);
  }
  drawCrew() {
    const { sim, g, m } = this;
    const size = 1.05 * Math.sqrt(g.size);
    let logs = 0;
    const crew = sim.crew.slice(0, 100);
    crew.forEach((w, i) => {
      const k = clamp((sim.time - w.t0) / Math.max(0.001, w.t1 - w.t0), 0, 1);
      const chopping = w.task === 'chop';
      let p = w.to;
      if (w.task === 'out' || w.task === 'home') p = between(w.from, w.to, k);
      const heading = w.from === w.to ? awayFrom(p, [0.3, 0.9, 0.1]) : awayFrom(p, dot(p, w.from) > 0.99999 ? w.to.map(c => -c) : w.from);
      const up = vec(p);
      const ahead = vec(heading);
      const pos = up.clone().multiplyScalar(g.R);
      // Stand beside the tree, or a little apart from the others at the mill.
      if (chopping) pos.addScaledVector(ahead, -0.5 * g.size);
      const side = up.clone().cross(ahead);
      if (!chopping) pos.addScaledVector(side, ((i % 5) - 2) * 0.13);
      const walking = w.task === 'out' || w.task === 'home';
      if (walking) pos.addScaledVector(up, Math.abs(Math.sin(sim.time * 9 + i)) * 0.09);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, ahead));
      const s = V(size, size, size);
      this.men.setMatrixAt(i, m.compose(pos, q, s));
      const lift = chopping ? (k < 0.75 ? -0.9 * (k / 0.75) : -0.9 + ((k - 0.75) / 0.25) * 2.4) : 0.5;
      const hand = V(0.2, 0.32, 0.12).multiplyScalar(size).applyQuaternion(q).add(pos);
      this.axes.setMatrixAt(i, m.compose(hand, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), lift)), s));
      for (let l = 0; l < Math.min(w.load, 4) && logs < 400; l++) {
        const on = V(-0.2 + (l % 2) * 0.14, 0.52 + Math.floor(l / 2) * 0.14, -0.05).multiplyScalar(size).applyQuaternion(q).add(pos);
        this.logs.setMatrixAt(logs++, m.compose(on, q, s));
      }
    });
    this.men.count = this.axes.count = crew.length;
    this.logs.count = logs;
    this.men.instanceMatrix.needsUpdate = this.axes.instanceMatrix.needsUpdate = this.logs.instanceMatrix.needsUpdate = true;
  }
}
