// What everything looks like: surfaces, the street, zombies, blasters. Every picture is worked out here, none is loaded.

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = within((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- noise that repeats without seams, from 0 to 1 ----
const GRAIN = 256;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.55) {
    const grid = Float32Array.from({ length: fx * fy }, () => fraction());
    for (let i = 0; i < out.length; i++) {
      const u = i % GRAIN / GRAIN * fx, v = Math.floor(i / GRAIN) / GRAIN * fy, x = Math.floor(u), y = Math.floor(v);
      const tx = smooth(0, 1, u - x), ty = smooth(0, 1, v - y), r = (x + 1) % fx, a = y * fx, b = (y + 1) % fy * fx;
      out[i] += mix(mix(grid[a + x], grid[a + r], tx), mix(grid[b + x], grid[b + r], tx), ty) * loud;
    }
  }
  for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
  return out.map(v => (v - least) / (most - least));
}
const FINE = cloudy(32, 32, 3, 1), BROAD = cloudy(4, 4, 6, 2), STREAK = cloudy(4, 64, 3, 3);

function picture(w, h, draw, { data = false, repeat = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Dirt over a drawing: darkens and lightens it by the noise.
const weather = (c, w, h, noise, by) => {
  const small = document.createElement('canvas');
  small.width = small.height = GRAIN;
  const s = small.getContext('2d'), image = s.createImageData(GRAIN, GRAIN);
  for (let i = 0; i < noise.length; i++) {
    const v = noise[i] - 0.5;
    image.data.set([v > 0 ? 255 : 0, v > 0 ? 245 : 0, v > 0 ? 230 : 0, Math.abs(v) * by * 255], i * 4);
  }
  s.putImageData(image, 0, 0);
  c.drawImage(small, 0, 0, w, h);
};
// A colour picture and a bump picture from one drawing. `draw(c, w, h, bump)` runs twice with the same luck.
const surface = (draw, { size = 512, metres = 2, dirt = 0.5, ...options } = {}) => {
  const make = bump => {
    const t = picture(size, size, (c, w, h) => {
      draw(c, w, h, bump, dice(7));
      weather(c, w, h, FINE, bump ? 0.35 : dirt * 0.5);
      if (!bump) weather(c, w, h, BROAD, dirt);
    }, { data: bump });
    t.repeat.setScalar(1 / metres);
    return t;
  };
  return snowy(new THREE.MeshStandardMaterial({ map: make(false), bumpMap: make(true), bumpScale: 2.5, roughness: 0.92, ...options }));
};
const grey = v => `rgb(${v},${v},${v})`;
const tint = (hex, by) => `rgb(${[16, 8, 0].map(s => within(Math.round((hex >> s & 255) * by), 0, 255)).join()})`;

// ---- snow lies on whatever faces up ----
const SNOW = { value: 0 };
const snowy = material => {
  material.onBeforeCompile = shader => {
    shader.uniforms.uSnow = SNOW;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;\nvarying vec3 vPlace;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uSnow > 0.) {
          float up = inverseTransformDirection(normal, viewMatrix).y;
          float patchy = sin(vPlace.x * 1.7 + sin(vPlace.z * 1.3)) * sin(vPlace.z * 1.1 + sin(vPlace.x * 2.1)) * .5 + sin(vPlace.x * 5.1 + vPlace.z * 4.3) * .12;
          float trodden = smoothstep(9.5, 5., abs(vPlace.x)) * step(vPlace.y, .05) * .5;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .91, .98), uSnow * smoothstep(.45, .8, up + patchy * .22 - trodden));
        }`);
  };
  return material;
};

// ---- surfaces of the town ----
const once = make => { let made; return () => (made ??= make()); };
const cobbles = once(() => surface((c, w, h, bump, { fraction }) => {
  c.fillStyle = bump ? grey(40) : '#4a443e';
  c.fillRect(0, 0, w, h);
  const rows = 14, size = h / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < 11; x++) {
    const sx = w / 11, px = (x + (y % 2) / 2) * sx, v = 0.72 + fraction() * 0.4, wob = fraction() * 3;
    for (const ox of [0, -w]) {
      c.fillStyle = bump ? grey(150 + v * 60) : tint([0x8b857c, 0x7d7a76, 0x94897a, 0x81827f][Math.floor(wob * 1.33)], v);
      c.beginPath();
      c.roundRect(px + ox + 2, y * size + 2 + wob / 2, sx - 4 - wob, size - 4, 9);
      c.fill();
      if (bump) { c.fillStyle = grey(225); c.beginPath(); c.roundRect(px + ox + 8, y * size + 8, sx - 17, size - 16, 7); c.fill(); }
    }
  }
}, { metres: 2.6, dirt: 0.55 }));
const slabs = once(() => surface((c, w, h, bump, { fraction }) => {
  c.fillStyle = bump ? grey(30) : '#5b5650';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    c.fillStyle = bump ? grey(170 + fraction() * 40) : tint(0xa39c90, 0.85 + fraction() * 0.25);
    c.fillRect(x * w / 4 + 2, y * h / 4 + 2, w / 4 - 4, h / 4 - 4);
  }
}, { metres: 2.8, dirt: 0.45 }));
const bricks = color => surface((c, w, h, bump, { fraction }) => {
  c.fillStyle = bump ? grey(60) : '#a59a8c';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 8; x++) for (const ox of [0, -w]) {
    c.fillStyle = bump ? grey(190) : tint(color, 0.78 + ((x * 7 + y * 13 + x * y) % 10) / 22);
    c.fillRect((x + (y % 2) / 2) * w / 8 + 2 + ox, y * h / 20 + 1.5, w / 8 - 4, h / 20 - 3);
  }
  fraction();
}, { metres: 1.7 });
const plaster = color => surface((c, w, h, bump) => { c.fillStyle = bump ? grey(150) : tint(color, 1); c.fillRect(0, 0, w, h); }, { metres: 4, dirt: 0.42, bumpScale: 1.2 });
const tiles = color => surface((c, w, h, bump, { fraction }) => {
  for (let y = 0; y < 10; y++) for (let x = -1; x < 10; x++) {
    const v = 0.72 + fraction() * 0.35, px = (x + (y % 2) / 2) * w / 10, py = y * h / 10;
    const g = c.createLinearGradient(0, py, 0, py + h / 10);
    g.addColorStop(0, bump ? grey(40) : tint(color, v * 0.55));
    g.addColorStop(0.35, bump ? grey(130) : tint(color, v));
    g.addColorStop(1, bump ? grey(230) : tint(color, v * 1.08));
    c.fillStyle = g;
    c.fillRect(px, py, w / 10 - 1.5, h / 10);
  }
}, { metres: 2.2 });
const wood = color => surface((c, w, h, bump, { fraction }) => {
  for (let y = 0; y < 8; y++) {
    c.fillStyle = bump ? grey(150 + fraction() * 50) : tint(color, 0.8 + fraction() * 0.35);
    c.fillRect(0, y * h / 8, w, h / 8);
    c.fillStyle = bump ? grey(40) : 'rgba(25,15,8,.7)';
    c.fillRect(0, y * h / 8, w, 3);
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(30,18,8,${0.05 + fraction() * 0.12})`; c.fillRect(0, y * h / 8 + fraction() * h / 8, w, 1 + fraction() * 2); }
  }
}, { metres: 1.2, dirt: 0.4 });
const grass = once(() => surface((c, w, h, bump, { fraction }) => {
  c.fillStyle = bump ? grey(80) : '#4d5f30';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    const v = fraction();
    c.strokeStyle = bump ? grey(90 + v * 150) : tint([0x5d7436, 0x6d8440, 0x55692f, 0x7f8a48][i % 4], 0.7 + v * 0.5);
    const x = fraction() * w, y = fraction() * h;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (fraction() - 0.5) * 7, y - 5 - fraction() * 8); c.stroke();
  }
}, { metres: 3, dirt: 0.5 }));

const mats = new Map();
const keep = (key, make) => mats.get(key) ?? mats.set(key, make()).get(key);
const solid = (color, roughness = 0.6, metalness = 0, more = {}) => keep(`s${[color, roughness, metalness, Object.entries(more)]}`, () => snowy(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more })));
const lit = (color, glow = 1) => keep(`l${color},${glow}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4 }));
const iron = () => solid(0x23262a, 0.5, 0.7), pane = () => solid(0x1d2a38, 0.08, 0.6);

// ---- many shapes joined into one mesh for each material ----
class Kit {
  constructor() {
    this.piles = new Map();
    this.base = new THREE.Matrix4();
    this.spot = new THREE.Object3D();
  }
  // What follows is placed relative to this spot.
  from(x = 0, y = 0, z = 0, turn = 0) {
    this.spot.position.set(x, y, z);
    this.spot.rotation.set(0, turn, 0);
    this.spot.scale.setScalar(1);
    this.spot.updateMatrix();
    this.base.copy(this.spot.matrix);
    return this;
  }
  add(shape, material, at, size, turn) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const p = pose(this.spot, at, size, turn);
    p.updateMatrix();
    g.applyMatrix4(p.matrix).applyMatrix4(this.base);
    if (!this.piles.has(material)) this.piles.set(material, []);
    this.piles.get(material).push(g);
    return this;
  }
  // Pictures on a box keep their size in metres.
  box(material, w, h, d, at, turn) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) { const [a, b] = sizes[i >> 2]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
    return this.add(g, material, at, [1], turn);
  }
  soft(material, w, h, d, r, at, turn) { return this.add(new RoundedBoxGeometry(w, h, d, 3, r), material, at, [1], turn); }
  rod(material, r, length, at, turn, r2 = r, sides = 16) { return this.add(new THREE.CylinderGeometry(r2, r, length, sides), material, at, [1], turn); }
  build(shadow = true) {
    const group = new THREE.Group();
    for (const [material, list] of this.piles) {
      const mesh = new THREE.Mesh(mergeGeometries(list), material);
      mesh.castShadow = mesh.receiveShadow = shadow && !material.transparent;
      group.add(mesh);
    }
    return group;
  }
}
const extrude = (points, depth, bevel = 0.03) => {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, bevelEnabled: bevel > 0 });
  g.translate(0, 0, bevel - depth / 2);
  return g;
};

// ---- the street ----
function buildTown() {
  const kit = new Kit(), { fraction, pick } = dice(42);
  const walls = [bricks(0x9a4f3a), plaster(0xd9c9a4), bricks(0xb08a5c), plaster(0xb9c4bc), plaster(0xd7a98c), bricks(0x7d4238)], roofs = [tiles(0x8a4a34), tiles(0x59606b)];
  const cream = solid(0xe9e2d0, 0.7), stone = plaster(0xa9a296), oak = wood(0x8a6238), pale = wood(0xb08c5a), warm = lit(0xffc978, 1.5);
  const doors = [0x2f5d50, 0x7d2f35, 0x2d4a73, 0xc08a2d].map(c => solid(c, 0.4));

  kit.box(cobbles(), 24, 0.2, 60, [0, -0.1, -14]).box(cobbles(), 14, 0.2, 4, [-18, -0.1, -31]).box(cobbles(), 14, 0.2, 4, [18, -0.1, -9]);
  for (const [z0, z1] of [[-44, -33], [-29, 12]]) kit.box(slabs(), 2, 0.12, z1 - z0, [-11.1, 0.0, (z0 + z1) / 2]);
  for (const [z0, z1] of [[-44, -11], [-7, 12]]) kit.box(slabs(), 2, 0.12, z1 - z0, [11.1, 0.0, (z0 + z1) / 2]);
  // The churchyard and the country behind it.
  kit.box(grass(), 90, 0.2, 60, [0, -0.08, -74]).box(slabs(), 3.2, 0.1, 26, [0, 0.02, -56]);
  for (let i = 0; i < 9; i++) kit.add(BALL, grass(), [(i - 4) * 26, -9, -112 - (i % 3) * 9], [22, 15 + (i * 5 % 7), 16]);

  // A house front `w` metres wide that faces the local +z.
  const house = (w, h, style, shop) => {
    const wall = walls[style % walls.length], roof = roofs[style % 2], d = 8, rows = h > 5.6 ? 2 : 1;
    kit.box(wall, w, h, d, [0, h / 2, -d / 2]);
    kit.box(stone, w + 0.04, 0.5, 0.12, [0, 0.25, 0.02]);
    kit.box(cream, w + 0.1, 0.16, 0.24, [0, h, 0.06]);
    // The roof slopes towards the street.
    const rise = 2.4, slope = Math.atan2(rise, d / 2), long = Math.hypot(rise, d / 2) + 0.35;
    kit.box(roof, w + 0.2, 0.14, long, [0, h + rise / 2, -d / 4 + 0.12], [slope, 0, 0]).box(roof, w + 0.2, 0.14, long, [0, h + rise / 2, -d * 0.75 - 0.12], [-slope, 0, 0]);
    for (const s of [-1, 1]) kit.add(extrude([[0, 0], [d, 0], [d / 2, rise]], 0.12, 0), wall, [s * (w / 2 - 0.06), h, 0], [1], [0, Math.PI / 2, 0]);
    kit.box(walls[0], 0.8, 1.7, 0.6, [w * 0.28, h + rise + 0.1, -d / 2]);
    for (const s of [-0.17, 0.17]) kit.rod(solid(0x9a5a40, 0.8), 0.12, 0.4, [w * 0.28 + s, h + rise + 1.1, -d / 2]);
    const window = (x, y, ww, wh, on) => {
      kit.box(cream, ww + 0.24, wh + 0.24, 0.12, [x, y, 0.03]).box(on ? warm : pane(), ww, wh, 0.06, [x, y, 0.08]);
      kit.box(cream, 0.05, wh, 0.05, [x, y, 0.12]).box(cream, ww, 0.05, 0.05, [x, y + wh * 0.12, 0.12]).box(stone, ww + 0.4, 0.09, 0.28, [x, y - wh / 2 - 0.14, 0.12]);
      if (!on && fraction() < 0.6) {
        kit.box(oak, ww, 0.2, 0.22, [x, y - wh / 2 + 0.02, 0.24]);
        for (let i = 0; i < 6; i++) kit.add(BALL, solid(pick([0xd8433b, 0xf2c23a, 0xe884b0, 0x5f8a3c]), 0.8), [x + (i / 5 - 0.5) * ww * 0.85, y - wh / 2 + 0.17 + fraction() * 0.06, 0.26], [0.09]);
      }
    };
    const doorX = w * (style % 2 ? 0.28 : -0.28);
    if (shop) {
      window(-doorX * 0.5, 1.5, w * 0.5, 1.6, true);
      const cloth = solid(pick([0xa8362c, 0x2f6b56, 0x3a5a8c]), 0.8), white = solid(0xe8e2d4, 0.8), wide = w * 0.6, strips = 9;
      for (let i = 0; i < strips; i++) kit.box(i % 2 ? cloth : white, wide / strips, 0.05, 1.3, [-doorX * 0.5 + (i / (strips - 1) - 0.5) * wide * (1 - 1 / strips), 2.75, 0.62], [0.42, 0, 0]);
    } else window(-doorX, 1.55, w * 0.26, 1.3, fraction() < 0.5);
    kit.box(cream, 1.3, 2.35, 0.14, [doorX, 1.17, 0.03]).box(pick(doors), 1, 2.1, 0.1, [doorX, 1.05, 0.08]).add(BALL, solid(0xd8a53a, 0.3, 1), [doorX + 0.36, 1.05, 0.17], [0.045]);
    for (const [x, y] of [[-0.22, 1.55], [0.22, 1.55], [-0.22, 0.6], [0.22, 0.6]]) kit.box(pick(doors), 0.32, 0.6, 0.03, [doorX + x, y, 0.14]);
    kit.box(stone, 1.6, 0.18, 0.5, [doorX, 0.08, 0.25]);
    for (let r = 0; r < rows; r++) for (let i = 0; i < 3; i++) window((i - 1) * w * 0.31, 3.75 + r * 2.1, 0.95, 1.25, fraction() < 0.3);
    kit.rod(iron(), 0.05, h, [w / 2 - 0.12, h / 2, 0.08]);
  };
  // Rows of houses, as wide as the walls the zombies walk around.
  let style = 0;
  const row = (side, z0, z1, n) => {
    const w = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      kit.from(side * 12, 0, z0 + (i + 0.5) * w, side < 0 ? Math.PI / 2 : -Math.PI / 2);
      house(w, 5 + fraction() * 2, style++, style % 3 === 1);
    }
  };
  row(-1, -44, -33, 2); row(-1, -29, 12, 6); row(1, -44, -11, 5); row(1, -7, 12, 3);
  for (const x of [-7.7, 0, 7.7]) { kit.from(x, 0, 15, Math.PI); house(7.7, 5.4 + (x ? 0 : 1), style++, !x); }
  kit.from().box(walls[2], 26, 3, 1, [0, 1.5, 11.6]).box(stone, 26, 0.18, 1.3, [0, 3.05, 11.6]);
  // The dark ends of the alleys.
  kit.box(oak, 0.3, 3, 4, [-22, 1.5, -31]).box(oak, 0.3, 3, 4, [22, 1.5, -9]);

  // Churchyard wall, gate, graves and church.
  for (const s of [-1, 1]) {
    kit.box(walls[2], 9, 1.9, 0.7, [s * 9, 0.95, -44.4]).box(stone, 9.1, 0.16, 0.95, [s * 9, 1.97, -44.4]).box(stone, 0.9, 2.9, 0.95, [s * 4.6, 1.45, -44.4]).add(BALL, stone, [s * 4.6, 3.15, -44.4], [0.4]);
    kit.box(walls[2], 0.7, 1.9, 14, [s * 14.8, 0.95, -51]).box(stone, 0.95, 0.16, 14, [s * 14.8, 1.97, -51]);
    for (let i = 0; i < 9; i++) kit.rod(iron(), 0.025, 1.9 + i * 0.05, [s * (4 + i * 0.03), 1, -44.9 - i * 0.24]);
    kit.box(iron(), 0.05, 0.06, 2.1, [s * 4.12, 1.8, -45.9], [0, s * -0.12, 0]).box(iron(), 0.05, 0.06, 2.1, [s * 4.12, 0.3, -45.9], [0, s * -0.12, 0]);
  }
  kit.add(new THREE.TorusGeometry(4.6, 0.06, 6, 30, Math.PI), iron(), [0, 2.9, -44.4], [1, 0.35, 1]);
  const slab = extrude([[-0.4, 0], [0.4, 0], [0.4, 0.75], [0.28, 1], [0, 1.12], [-0.28, 1], [-0.4, 0.75]], 0.18);
  for (let i = 0; i < 40; i++) {
    const x = (i % 8 - 3.5) * 3.4 + (fraction() - 0.5), z = -48.5 - Math.floor(i / 8) * 3.1 - fraction();
    if (Math.abs(x) < 2.2) continue;
    if (i % 5 === 2) kit.box(stone, 0.2, 1.3, 0.16, [x, 0.65, z], [0, 0, (fraction() - 0.5) * 0.15]).box(stone, 0.75, 0.2, 0.16, [x, 0.95, z]);
    else kit.add(slab, stone, [x, -0.05, z], [1, 0.8 + fraction() * 0.4, 1], [(fraction() - 0.5) * 0.16, (fraction() - 0.5) * 0.3, (fraction() - 0.5) * 0.18]);
  }
  kit.from(0, 0, -78);
  kit.box(stone, 9, 8, 18, [0, 4, -10]).box(roofs[1], 6.6, 0.3, 18.6, [-2.6, 10, -10], [0, 0, 0.85]).box(roofs[1], 6.6, 0.3, 18.6, [2.6, 10, -10], [0, 0, -0.85]);
  kit.box(stone, 5.4, 15, 5.4, [0, 7.5, 0]).add(new THREE.ConeGeometry(4.1, 9, 4), roofs[1], [0, 19.5, 0], [1], [0, Math.PI / 4, 0]).box(stone, 5.9, 0.5, 5.9, [0, 15, 0]);
  kit.add(new THREE.CylinderGeometry(1.25, 1.25, 0.2, 28), lit(0xffe6b0, 1.1), [0, 12.2, 2.75], [1], [Math.PI / 2, 0, 0]).box(iron(), 0.14, 0.95, 0.06, [0, 12.6, 2.9]).box(iron(), 0.75, 0.13, 0.06, [0.33, 12.2, 2.9]);
  kit.add(extrude([[-1.1, 0], [1.1, 0], [1.1, 2.2], [0.6, 3], [0, 3.5], [-0.6, 3], [-1.1, 2.2]], 0.3), oak, [0, 0, 2.75]);
  for (const s of [-1, 1]) for (const y of [6]) kit.add(extrude([[-0.4, 0], [0.4, 0], [0.4, 1.6], [0, 2.3], [-0.4, 1.6]], 0.2), warm, [s * 1.4, y, 2.68]);
  kit.from();

  // Things in the street.
  for (const s of SOLIDS) {
    kit.from(s.x, 0, s.z);
    if (s.kind === 'fountain') {
      kit.add(new THREE.LatheGeometry([[2.05, 0], [2.3, 0], [2.3, 0.1], [2.18, 0.16], [2.18, 0.6], [2.32, 0.66], [2.32, 0.78], [1.95, 0.78], [1.95, 0.35], [0, 0.35]].map(p => new THREE.Vector2(...p)), 40), stone);
      kit.add(new THREE.CylinderGeometry(1.95, 1.95, 0.05, 40), solid(0x4d8fa8, 0.05, 0.3), [0, 0.58, 0]);
      kit.add(new THREE.LatheGeometry([[0.45, 0.3], [0.45, 0.7], [0.22, 0.85], [0.2, 1.5], [0.35, 1.6], [0.95, 1.8], [1, 1.88], [0.3, 1.8], [0.16, 2], [0.2, 2.2], [0, 2.35]].map(p => new THREE.Vector2(...p)), 28), stone);
    }
    if (s.kind === 'van' || s.kind === 'car') {
      const van = s.kind === 'van', L = s.d, paintwork = solid(van ? 0xc9d6d2 : 0x9c3b2e, 0.3, 0.25), dark = solid(0x17191c, 0.8);
      const side = van
        ? [[-L / 2, 0.45], [L / 2 - 0.1, 0.45], [L / 2, 0.9], [L / 2 - 0.35, 1.15], [L / 2 - 0.95, 2.05], [L / 2 - 1.3, 2.2], [-L / 2 + 0.1, 2.2], [-L / 2, 2]]
        : [[-L / 2, 0.4], [L / 2, 0.4], [L / 2, 0.75], [L / 2 - 0.9, 0.92], [L / 2 - 1.5, 1.32], [-0.9, 1.35], [-1.5, 0.95], [-L / 2, 0.85]];
      kit.from(s.x, 0, s.z, Math.PI / 2).add(extrude(side, s.w, 0.07), paintwork);
      if (van) kit.box(pane(), 0.06, 0.95, s.w - 0.3, [L / 2 - 0.62, 1.6, 0], [0, 0, 0.6]).box(solid(0xe0672a, 0.4), 2.6, 0.5, s.w + 0.02, [-0.7, 1.5, 0]).box(pane(), 0.7, 0.6, s.w + 0.03, [L / 2 - 1.55, 1.68, 0]);
      else kit.box(pane(), 1.7, 0.3, s.w + 0.03, [-0.15, 1.1, 0]).box(pane(), 0.05, 0.62, s.w - 0.25, [L / 2 - 1.18, 1.14, 0], [0, 0, 0.98]);
      for (const z of [-1, 1]) {
        for (const x of [-L / 2 + 0.85, L / 2 - 0.85]) kit.rod(dark, 0.36, 0.24, [x, 0.36, z * (s.w / 2 - 0.1)], [Math.PI / 2, 0, 0], 0.36, 24).rod(solid(0xb4b8bc, 0.3, 1), 0.19, 0.26, [x, 0.36, z * (s.w / 2 - 0.1)], [Math.PI / 2, 0, 0]);
        kit.box(lit(0xffeec0, 0.7), 0.06, 0.16, 0.3, [L / 2 + 0.01, 0.72, z * (s.w / 2 - 0.3)]).box(lit(0xc02820, 0.5), 0.06, 0.2, 0.2, [-L / 2 - 0.01, 0.8, z * (s.w / 2 - 0.25)]);
      }
      kit.box(dark, 0.14, 0.16, s.w - 0.1, [L / 2, 0.45, 0]).box(dark, 0.14, 0.16, s.w - 0.1, [-L / 2, 0.45, 0]);
    }
    if (s.kind === 'crates') {
      const crate = (w, x, y, z, turn) => { kit.box(pale, w, w, w, [x, y + w / 2, z], [0, turn, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box(oak, 0.09, w + 0.03, 0.09, [x + Math.cos(turn) * a * w / 2 + Math.sin(turn) * b * w / 2, y + w / 2, z - Math.sin(turn) * a * w / 2 + Math.cos(turn) * b * w / 2], [0, turn, 0]); };
      crate(0.8, -0.5, 0, 0.3, 0); crate(0.75, 0.45, 0, -0.1, 0.2); crate(0.6, -0.3, 0.8, 0.2, 0.4);
    }
    if (s.kind === 'hay') {
      const straw = solid(0xc9a24a, 1);
      kit.soft(straw, 1.15, 0.6, 1.1, 0.08, [-0.6, 0.3, 0]).soft(straw, 1.15, 0.6, 1.1, 0.08, [0.6, 0.3, 0.05], [0, 0.08, 0]);
      if (s.h > 1) kit.soft(straw, 1.15, 0.6, 1.1, 0.08, [0.05, 0.9, 0], [0, -0.15, 0]);
      for (let i = 0; i < 90; i++) kit.box(solid(pick([0xe0bf66, 0xb8923c]), 1), 0.012, 0.012, 0.3, [(fraction() - 0.5) * 2.3, fraction() * (s.h > 1 ? 1.18 : 0.6), (fraction() - 0.5) * 1.2], [fraction() * 3, fraction() * 3, 0]);
    }
    if (s.kind === 'bench') {
      for (let i = 0; i < 4; i++) kit.box(oak, 0.11, 0.04, 2, [-0.2 + i * 0.13, 0.45, 0]);
      const back = s.x < 0 ? -0.3 : 0.3;
      for (let i = 0; i < 3; i++) kit.box(oak, 0.04, 0.1, 2, [back * (1 + i * 0.06), 0.58 + i * 0.13, 0]);
      for (const z of [-0.8, 0.8]) kit.box(iron(), 0.6, 0.05, 0.06, [0, 0.41, z]).box(iron(), 0.05, 0.42, 0.06, [-0.24, 0.21, z]).box(iron(), 0.05, 0.42, 0.06, [0.24, 0.21, z]).box(iron(), 0.05, 0.5, 0.06, [back, 0.62, z]);
    }
    if (s.kind === 'planter') {
      kit.box(oak, 1.4, 0.6, 1.4, [0, 0.3, 0]).box(solid(0x3a2a1c, 1), 1.25, 0.05, 1.25, [0, 0.6, 0]);
      for (let i = 0; i < 45; i++) kit.add(BALL, solid(pick([0x4f7a35, 0x5f8a3c, 0x46702f, 0xe05a4a, 0xf0c040, 0xf4ede0]), 0.8), [(fraction() - 0.5) * 1.2, 0.66 + fraction() * 0.22, (fraction() - 0.5) * 1.2], [0.06 + fraction() * 0.05]);
    }
    if (s.kind === 'barrels') for (const [x, z] of [[-0.38, 0], [0.38, 0.08]]) {
      kit.add(new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.37, 0.5], [0.3, 1], [0.26, 1], [0.26, 0.95], [0, 0.95]].map(p => new THREE.Vector2(...p)), 20), oak, [x, 0, z]);
      for (const y of [0.15, 0.85]) kit.add(new THREE.TorusGeometry(0.325, 0.02, 6, 24), iron(), [x, y, z], [1], [Math.PI / 2, 0, 0]);
    }
    if (s.kind === 'stall') {
      kit.box(oak, 3.1, 0.08, 1.6, [0, 0.95, 0]).box(pale, 3.1, 0.85, 0.06, [0, 0.45, 0.76]);
      for (const x of [-1.5, 1.5]) for (const z of [-0.75, 0.75]) kit.box(oak, 0.09, 2.5, 0.09, [x, 1.25, z]);
      for (let i = 0; i < 9; i++) kit.box(solid(i % 2 ? 0xe8e2d4 : 0x3b7a5a, 0.85), 0.37, 0.05, 2.1, [(i - 4) * 0.37, 2.6, 0], [0.2, 0, 0]);
      for (let i = 0; i < 60; i++) kit.add(BALL, solid([0xc8372c, 0xe08a2a, 0x7f9a3c][Math.floor(i / 20)], 0.45), [-1.3 + Math.floor(i / 20) + fraction() * 0.75, 1.04 + fraction() * 0.1, (fraction() - 0.5) * 1.2], [0.085]);
    }
    if (s.kind === 'lamp') {
      kit.rod(iron(), 0.14, 0.5, [0, 0.25, 0], [], 0.09).rod(iron(), 0.05, 3.4, [0, 2, 0]).rod(iron(), 0.05, 0.12, [0, 3.7, 0], [], 0.2, 4).rod(lit(0xffd890, 2.2), 0.13, 0.42, [0, 3.97, 0], [], 0.2, 4).rod(iron(), 0.27, 0.22, [0, 4.28, 0], [], 0.03, 4);
    }
  }
  // Lights strung over the street, so that it looks like a place people like.
  kit.from();
  const colors = [0xffb347, 0xff6b5a, 0x7fd0ff, 0xa8e06a];
  for (const [z, h] of [[-6, 5.3], [-14, 5.6], [-23, 5.4], [-33.5, 5.6]]) {
    let last = null;
    for (let i = 0; i <= 26; i++) {
      const x = (i / 13 - 1) * 12, y = h - 1.3 * (1 - (x / 12) ** 2);
      if (last) { const dx = x - last[0], dy = y - last[1]; kit.rod(iron(), 0.012, Math.hypot(dx, dy), [(x + last[0]) / 2, (y + last[1]) / 2, z], [0, 0, Math.atan2(dy, dx) - Math.PI / 2], 0.012, 4); }
      if (i % 2) kit.add(BALL, lit(colors[(i >> 1) % 4], 1.8), [x, y - 0.12, z], [0.075, 0.1, 0.075]);
      last = [x, y];
    }
  }
  const town = kit.build();

  // Trees: a trunk with branches, and cards with leaves on them.
  const leaves = LEAVES();
  for (const [x, z, size] of [[-11, -50, 1.15], [12, -49, 1], [-9, -60, 1.3], [10, -62, 1.35], [-17, -66, 1.4], [18, -68, 1.5], [-26, -58, 1.3], [27, -56, 1.4], [-30, -75, 1.7], [31, -78, 1.7]]) {
    const t = new Kit(), bark = solid(0x4c3b2c, 0.95), cards = [];
    t.rod(bark, 0.28, 3, [0, 1.5, 0], [], 0.17, 9);
    for (let i = 0; i < 6; i++) t.rod(bark, 0.1, 2.2, [Math.cos(i * 1.05) * 0.75, 3.3, Math.sin(i * 1.05) * 0.75], [Math.sin(i * 1.05) * 0.75, 0, -Math.cos(i * 1.05) * 0.75], 0.03, 6);
    for (let i = 0; i < 80; i++) {
      const a = fraction() * 6.28, b = Math.acos(fraction() * 2 - 1), r = 1.1 + fraction() * 1.05, at = [Math.sin(b) * Math.cos(a) * r * 1.1, 4.4 + Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r * 1.1];
      const card = new THREE.PlaneGeometry(1.5, 1.5);
      pose(t.spot, at, [1], [fraction() * 3, fraction() * 6, fraction() * 3]).updateMatrix();
      card.applyMatrix4(t.spot.matrix);
      // Lit as if the crown were one round thing.
      const p = card.attributes.position, n = card.attributes.normal;
      for (let v = 0; v < 4; v++) { const d = Math.hypot(p.getX(v), p.getY(v) - 4, p.getZ(v)); n.setXYZ(v, p.getX(v) / d, (p.getY(v) - 4) / d, p.getZ(v) / d); }
      cards.push(card);
    }
    const tree = t.build(), crown = new THREE.Mesh(mergeGeometries(cards), leaves);
    crown.castShadow = true;
    tree.add(crown);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(size);
    tree.rotation.y = fraction() * 6;
    town.add(tree);
  }
  return town;
}
const LEAVES = once(() => new THREE.MeshStandardMaterial({
  color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.5,
  map: picture(256, 256, c => {
    const { fraction } = dice(9);
    for (let i = 0; i < 150; i++) {
      const a = fraction() * 6.28, r = Math.sqrt(fraction()) * 104;
      c.save();
      c.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
      c.rotate(fraction() * 6.28);
      c.fillStyle = grey(140 + Math.floor(fraction() * 115));
      c.beginPath(); c.ellipse(0, 0, 13, 6, 0, 0, 7); c.fill();
      c.restore();
    }
  }, { repeat: false }),
}));

// ---- the time of day and year. A new one comes with every dawn. ----
const SEASONS = [
  { name: 'Autumn evening', top: 0x2b3f78, mid: 0xb7799a, low: 0xffc08a, cloud: 0xff9c86, sun: 0xffcf9a, bright: 3.4, air: 1, fog: 0xc99a90, leaf: 0xd9822f, snow: 0, bits: [0xd9702a, 0xe8a83a, 0xa8482a], fall: 0.6, stars: 0.3 },
  { name: 'Snowy night', top: 0x1a2a58, mid: 0x5f7fb4, low: 0xe9c0bc, cloud: 0x9fb4dc, sun: 0xdfe8ff, bright: 2.7, air: 1.15, fog: 0x93a5c6, leaf: 0xdfe8f2, snow: 1, bits: [0xffffff], fall: 0.9, stars: 0.8 },
  { name: 'Spring morning', top: 0x4f8fd6, mid: 0xc9dcec, low: 0xffe3bd, cloud: 0xffffff, sun: 0xfff0d2, bright: 3.8, air: 1.1, fog: 0xd8dde0, leaf: 0xf2a8c2, snow: 0, bits: [0xffc2d8, 0xffe0ea], fall: 0.45, stars: 0 },
  { name: 'Summer moonlight', top: 0x101f4a, mid: 0x2f5a8c, low: 0x7fb4b8, cloud: 0x46689a, sun: 0xc4d8ff, bright: 2.7, air: 1.15, fog: 0x4e7490, leaf: 0x5f9a50, snow: 0, bits: [0xfff29a], fall: -0.12, stars: 1 },
];
function skyPicture(season) {
  const { fraction } = dice(5), rgb = hex => [hex >> 16, hex >> 8 & 255, hex & 255];
  const t = picture(1024, 512, (c, w, h) => {
    const image = c.createImageData(w, h), [top, mid, low, cloud] = ['top', 'mid', 'low', 'cloud'].map(k => rgb(season[k]));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const up = 1 - y / (h / 2), i = (y * w + x) * 4;
      const a = up < 0 ? 0 : smooth(0, 0.32, up), b = smooth(0.2, 0.9, up);
      // Clouds lie flatter near the horizon.
      const cy = Math.floor(260 / (Math.max(0, up) + 0.22)), n = BROAD[(cy % GRAIN) * GRAIN + (x >> 2)] * 0.7 + BROAD[((cy * 2) % GRAIN) * GRAIN + (x >> 1) % GRAIN] * 0.3;
      const k = up > 0.02 ? smooth(0.52, 0.8, n) * 0.75 * smooth(0.02, 0.12, up) : 0;
      for (let j = 0; j < 3; j++) image.data[i + j] = mix(mix(mix(low[j], mid[j], a), top[j], b), cloud[j], k) * (up < 0 ? 0.55 : 1);
      image.data[i + 3] = 255;
    }
    c.putImageData(image, 0, 0);
    for (let i = 0; i < 420 * season.stars; i++) { c.fillStyle = `rgba(255,250,230,${0.3 + fraction() * 0.7})`; c.fillRect(fraction() * w, fraction() ** 1.5 * h * 0.36, 1.3, 1.3); }
    // The moon stands over the church, at -z.
    const mx = w * 0.315, my = h * 0.36;
    const g = c.createRadialGradient(mx, my, 6, mx, my, 60);
    g.addColorStop(0, 'rgba(255,248,225,.55)'); g.addColorStop(1, 'rgba(255,248,225,0)');
    c.fillStyle = g; c.fillRect(mx - 80, my - 80, 160, 160);
    c.fillStyle = '#fff8e4'; c.beginPath(); c.ellipse(mx, my, 9.4, 8.6, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(200,190,170,.5)';
    for (const [x, y, r] of [[-3, -2, 2.3], [2, 2.5, 1.8], [2, -4, 1.2], [-2, 4.2, 1.4]]) { c.beginPath(); c.arc(mx + x, my + y, r, 0, 7); c.fill(); }
  }, { repeat: false });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// ---- zombies. Parts are drawn many at a time. The colours here are times the colour of the wearer. ----
const lathe = (points, sides = 18) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), sides);
const join = (...parts) => mergeGeometries(parts);
const ragged = g => {
  // Pulls every other point of the lowest ring down, for a torn hem.
  const p = g.attributes.position;
  let low = Infinity;
  for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i));
  for (let i = 0; i < p.count; i++) if (p.getY(i) < low + 1e-3) p.setY(i, low - 0.05 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3.7)));
  return g;
};
function zombieShapes() {
  const body = [[0.001, -0.02], [0.145, -0.02], [0.15, 0.08], [0.165, 0.2], [0.19, 0.34], [0.195, 0.42], [0.16, 0.5], [0.075, 0.55], [0.055, 0.6], [0.001, 0.6]];
  const trunk = part(lathe(body, 22), 0xffffff, [], [1.16, 1, 0.76]);
  const hem = part(ragged(lathe([[0.172, 0.1], [0.176, -0.06]], 22)), 0xeeeeee, [], [1.16, 1, 0.8]);
  const collar = part(new THREE.TorusGeometry(0.075, 0.022, 8, 20), 0xd8d8d8, [0, 0.545, 0.005], [1.1, 1, 1], [Math.PI / 2 - 0.15, 0, 0]);
  const buttons = [0.1, 0.2, 0.3, 0.4].map(y => part(BALL, 0x333333, [0, y, 0.128 + y * 0.055], [0.012]));
  const patch = part(BOX, 0x9a9a9a, [0.09, 0.3, 0.128], [0.1, 0.09, 0.02], [-0.1, 0.35, 0.1]);
  const stripes = [0.06, 0.18, 0.3, 0.42].map(y => part(lathe([[0.158 + y * 0.09, y - 0.028], [0.162 + y * 0.09, y + 0.028]], 22), 0x707070, [], [1.17, 1, 0.78]));
  const tie = [part(BOX, 0x3a3030, [0.01, 0.36, 0.148], [0.055, 0.28, 0.015], [-0.12, 0, 0.12]), part(BOX, 0x3a3030, [0, 0.52, 0.12], [0.045, 0.045, 0.03])];
  const leg = (r1, r2, l) => part(lathe([[0.001, 0.02], [r1 * 0.8, 0.02], [r1, -0.03], [mix(r1, r2, 0.5) * 1.03, -l / 2], [r2, -l], [0.001, -l]], 14), 0xffffff);
  const finger = (x, l, bend) => part(new THREE.CapsuleGeometry(0.011, l, 3, 6), 0xf0f0f0, [x, -0.33 - l / 2, 0.012 + bend * 0.02], [1], [-bend, 0, x * 2]);
  const forearm = join(
    part(lathe([[0.001, 0.02], [0.036, 0.015], [0.046, -0.06], [0.034, -0.2], [0.026, -0.25], [0.001, -0.25]], 12), 0xffffff),
    part(BALL, 0xf4f4f4, [0, -0.295, 0], [0.042, 0.055, 0.022]), finger(-0.03, 0.05, 0.5), finger(-0.01, 0.062, 0.35), finger(0.01, 0.06, 0.45), finger(0.03, 0.045, 0.6),
    part(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), 0xf0f0f0, [0.045, -0.29, 0.01], [1], [-0.3, 0, 0.7]),
  );
  const uparm = join(part(lathe([[0.001, 0.055], [0.045, 0.04], [0.066, 0], [0.056, -0.14], [0.052, -0.22], [0.001, -0.22]], 14), 0xffffff), part(ragged(lathe([[0.053, -0.18], [0.06, -0.27]], 14)), 0xe8e8e8), part(ROD, 0xb9cfa0, [0, -0.25, 0], [0.034, 0.12, 0.034]));

  // The head, pulled into shape: a jaw, cheeks and hollows for the eyes.
  const skull = new THREE.SphereGeometry(1, 34, 26), p = skull.attributes.position;
  const dent = (x, y, z, ax, ay, az, r) => Math.exp(-((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2) / (r * r));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const push = 1 - 0.16 * (dent(x, y, z, 0.36, 0.08, 0.92, 0.26) + dent(x, y, z, -0.36, 0.08, 0.92, 0.26)) + 0.06 * dent(x, y, z, 0, 0.34, 0.95, 0.4) - 0.07 * (dent(x, y, z, 0.7, -0.45, 0.6, 0.35) + dent(x, y, z, -0.7, -0.45, 0.6, 0.35)) + 0.09 * dent(x, y, z, 0, -0.8, 0.65, 0.35);
    const jaw = y < -0.1 ? 1 - 0.32 * smooth(-0.1, -1, y) : 1;
    x *= push * jaw; z *= push * (y < -0.1 && z < 0 ? jaw : 1); y *= push;
    p.setXYZ(i, x * 0.098, y * 0.132, z * 0.116);
  }
  skull.computeVertexNormals();
  const eye = (x, size) => [
    part(BALL, 0x8f7f86, [x, 0.012, 0.088], [size * 1.35, size * 1.15, 0.018]), part(BALL, new THREE.Color(1.5, 1.38, 1.75), [x, 0.012, 0.094], [size]), part(BALL, 0x20201a, [x * 0.93, 0.008, 0.094 + size * 0.86], [size * 0.42, size * 0.42, size * 0.25]),
    // Heavy lids: these people should be in bed.
    part(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.15), 0xb0a8b0, [x, 0.012, 0.094], [size * 1.09], [0.42, 0, x * 1.5]), part(BOX, 0x4a4038, [x * 1.05, 0.047, 0.104], [0.042, 0.009, 0.012], [0, x * 4, x * -4]),
  ];
  const head = join(
    part(skull, 0xffffff, [0, 0.1, 0.012]), part(ROD, 0xe6e6e6, [0, -0.015, -0.01], [0.046, 0.1, 0.046]),
    ...[...eye(0.036, 0.021), ...eye(-0.036, 0.0185)].map(g => g.translate(0, 0.1, 0.012)),
    part(new THREE.SphereGeometry(1, 12, 10), 0xe8dcd8, [0, 0.082, 0.134], [0.016, 0.026, 0.022], [-0.25, 0, 0]), part(BALL, 0xdccccc, [0, 0.066, 0.142], [0.019, 0.013, 0.015]),
    part(BALL, 0x2a2430, [0.003, 0.032, 0.105], [0.034, 0.015, 0.016], [0, 0, 0.08]), part(BOX, new THREE.Color(1.4, 1.25, 1.2), [0.012, 0.042, 0.117], [0.012, 0.011, 0.006]), part(BOX, new THREE.Color(1.4, 1.25, 1.2), [-0.012, 0.022, 0.116], [0.01, 0.01, 0.006]),
    ...[-1, 1].flatMap(s => [part(BALL, 0xf0f0f0, [s * 0.1, 0.095, 0], [0.012, 0.032, 0.022], [0, s * 0.4, 0]), part(BALL, 0xa89a9a, [s * 0.107, 0.095, 0.006], [0.007, 0.02, 0.012], [0, s * 0.4, 0])]),
  );
  const { fraction } = dice(3);
  // None of it hangs in the face.
  const tuft = (n, spread, long, from) => Array.from({ length: n }, (_, i) => i).filter(i => Math.sin(i * 2.4) * Math.sin(Math.sqrt((i + 0.5) / n) * spread) < 0.5).map(i => {
    const a = i * 2.4, b = Math.sqrt((i + 0.5) / n) * spread, x = Math.sin(b) * Math.cos(a), z = Math.sin(b) * Math.sin(a), y = Math.cos(b);
    return part(SPIKE, i % 3 ? 0xffffff : 0xbbbbbb, [x * 0.1, from + y * 0.132, z * 0.116 - 0.004], [0.026, long * (0.7 + fraction() * 0.6), 0.02], [z * 1.7 + fraction() * 0.5, fraction() * 3, -x * 1.7 + (fraction() - 0.5) * 0.6]);
  });
  const cap = (down, color = 0xdddddd) => part(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, 0, down), color, [0, 0.102, -0.004], [0.112, 0.15, 0.128], [-0.55, 0, 0]);
  const metal = (points, sides) => lathe(points, sides);
  return {
    shirt: join(trunk, hem, collar, ...buttons, patch), jumper: join(trunk, hem, collar, ...stripes), suit: join(trunk, hem, collar, ...tie, patch),
    hips: part(lathe([[0.001, 0.05], [0.15, 0.05], [0.155, -0.03], [0.11, -0.1], [0.001, -0.12]], 20), 0xffffff, [], [1.14, 1, 0.8]),
    thigh: leg(0.088, 0.066, 0.42),
    shin: join(leg(0.066, 0.05, 0.33), part(ragged(lathe([[0.055, -0.26], [0.066, -0.36]], 14)), 0xe0e0e0), part(new THREE.CapsuleGeometry(0.045, 0.13, 4, 10), 0x2c2824, [0, -0.41, 0.045], [1, 1, 0.85], [Math.PI / 2, 0, 0]), part(BOX, 0x181614, [0, -0.442, 0.045], [0.085, 0.022, 0.23])),
    uparm, forearm, head,
    mop: join(cap(1.42), ...tuft(70, 1.75, 0.09, 0.1)), bun: join(cap(1.5), part(BALL, 0xe8e8e8, [0, 0.21, -0.09], [0.05]), ...tuft(26, 1.5, 0.05, 0.1)), bald: join(...tuft(5, 0.3, 0.09, 0.1), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => part(BALL, 0xffffff, [s * 0.092, 0.1 + i * 0.012, -0.02 - i * 0.03], [0.022, 0.034, 0.03])))),
    bucket: part(metal([[0.115, 0], [0.12, 0], [0.124, 0.008], [0.155, 0.235], [0.001, 0.235]], 26).rotateX(Math.PI).translate(0, 0.25, 0), 0xffffff, [0, 0.055, 0.004], [1], [0.06, 0, 0.09]),
    hardhat: join(part(new THREE.SphereGeometry(1, 22, 10, 0, 6.29, 0, 1.5), 0xffffff, [0, 0.13, 0], [0.128, 0.125, 0.145]), part(ROD, 0xf0f0f0, [0, 0.142, 0.035], [0.135, 0.012, 0.165]), part(BOX, 0xffffff, [0, 0.24, 0], [0.03, 0.04, 0.2])),
    straw: join(part(lathe([[0.001, 0.12], [0.08, 0.115], [0.105, 0.05], [0.112, 0], [0.24, -0.025], [0.245, -0.03], [0.112, -0.01]], 24), 0xffffff, [0, 0.17, 0]), part(lathe([[0.112, 0.045], [0.117, 0]], 24), 0x7a4a3a, [0, 0.172, 0])),
    band: part(new THREE.TorusGeometry(0.105, 0.018, 8, 24), 0xffffff, [0, 0.165, 0.008], [1, 1.12, 1.4], [Math.PI / 2 - 0.1, 0, 0]),
    tophat: join(part(lathe([[0.001, 0.24], [0.115, 0.24], [0.105, 0.12], [0.108, 0.01], [0.175, 0.004], [0.178, -0.006], [0.1, -0.006]], 26), 0xffffff, [0, 0.185, 0]), part(lathe([[0.108, 0.055], [0.111, 0.012]], 26), new THREE.Color(5, 0.8, 0.8), [0, 0.186, 0])),
    chefhat: join(part(ROD, 0xf2f2f2, [0, 0.24, 0], [0.108, 0.12, 0.118]), ...Array.from({ length: 9 }, (_, i) => part(BALL, 0xffffff, [Math.cos(i * 0.7) * 0.075 * (i < 8), 0.33 + (i === 8) * 0.03, Math.sin(i * 0.7) * 0.075 * (i < 8)], [0.068]))),
    flatcap: join(part(BALL, 0xffffff, [0, 0.205, 0.01], [0.13, 0.05, 0.14], [0.12, 0, 0]), part(BALL, 0xcccccc, [0, 0.182, 0.13], [0.085, 0.014, 0.06], [0.2, 0, 0])),
    apron: join(part(BOX, 0xffffff, [0, 0.3, 0.148], [0.22, 0.32, 0.012], [-0.08, 0, 0]), part(lathe([[0.2, 0.12], [0.215, -0.3]], 22).scale(1, 1, 0.8), 0xf4f4f4), part(BOX, 0xd8d8d8, [0, 0.05, 0.166], [0.17, 0.1, 0.012])),
    chain: join(part(new THREE.TorusGeometry(0.13, 0.014, 6, 26), 0xffffff, [0, 0.43, 0.075], [1, 1.25, 1], [-0.28, 0, 0]), part(ROD, 0xffffff, [0, 0.27, 0.16], [0.045, 0.015, 0.045], [Math.PI / 2, 0, 0])),
    vest: join(part(lathe([[0.172, 0.02], [0.178, 0.2], [0.204, 0.34], [0.208, 0.43], [0.15, 0.51]], 22).scale(1.16, 1, 0.78), 0xffffff), ...[0.12, 0.27].map(y => part(lathe([[0.186 + y * 0.05, y], [0.189 + y * 0.05, y + 0.045]], 22).scale(1.16, 1, 0.79), new THREE.Color(0.9, 1.6, 4)))),
  };
}
// Cloth and skin with paint on it. How much, and what colour, is told for each zombie apart.
const painted = options => {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, ...options });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPaint;\nvarying vec4 vPaint;\nvarying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = aPaint;\nvSkin = position * vec3(1., 1., 1.) + floor(aPaint.w) * vec3(1.7, .9, 2.3);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vPaint;
      varying vec3 vSkin;
      float rnd(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float soft(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3. - 2. * f);
        return mix(mix(mix(rnd(i), rnd(i + vec3(1,0,0)), f.x), mix(rnd(i + vec3(0,1,0)), rnd(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(rnd(i + vec3(0,0,1)), rnd(i + vec3(1,0,1)), f.x), mix(rnd(i + vec3(0,1,1)), rnd(i + vec3(1,1,1)), f.x), f.y), f.z);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dirt = soft(vSkin * 14.) * .6 + soft(vSkin * 47.) * .4;
        diffuseColor.rgb *= .72 + dirt * .5;
        float much = fract(vPaint.w);
        float blot = soft(vSkin * 9.) * .65 + soft(vSkin * 23.) * .35;
        float wet = much < .02 ? 0. : smoothstep(0., .04, blot - (.78 - much * .52));
        diffuseColor.rgb = mix(diffuseColor.rgb, vPaint.rgb, wet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .22, wet);');
  };
  return material;
};

// ---- blasters, held in front. The barrel points to -z. `tip` is where the paint comes out. ----
function buildBlaster(id) {
  const kit = new Kit(), black = solid(0x24272c, 0.55, 0.2), grip = solid(0x15171a, 0.85), alu = solid(0xb9c0c6, 0.32, 1), dark = solid(0x4a5058, 0.38, 0.9);
  const shell = c => solid(c, 0.32, 0.15), clear = keep('clear', () => new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }));
  const { fraction } = dice(id.length * 7), F = [Math.PI / 2, 0, 0];
  // A clear hopper full of paintballs.
  const hopper = (x, y, z, w, h, d, n = 40) => {
    kit.add(BALL, clear, [x, y, z], [w, h, d]);
    for (let i = 0; i < n; i++) { const a = fraction() * 6.28, b = Math.acos(fraction() * 2 - 1), r = 0.82 * Math.cbrt(fraction()); kit.add(new THREE.SphereGeometry(1, 10, 8), solid(PAINTS[i % 8], 0.25), [x + Math.sin(b) * Math.cos(a) * w * r, Math.min(y + h * 0.35, y + Math.cos(b) * h * r), z + Math.sin(b) * Math.sin(a) * d * r], [0.011]); }
  };
  const handle = (z, y = -0.075) => kit.soft(grip, 0.036, 0.125, 0.05, 0.012, [0, y, z], [0.28, 0, 0]).add(new THREE.TorusGeometry(0.03, 0.005, 6, 16, Math.PI), black, [0, y + 0.045, z - 0.05], [1, 1.1, 1], [Math.PI, Math.PI / 2, 0]).box(alu, 0.007, 0.026, 0.008, [0, y + 0.036, z - 0.042], [-0.3, 0, 0]);
  const rings = (r, from, to, n, m = black) => { for (let i = 0; i < n; i++) kit.rod(m, r, 0.006, [0, 0.02, mix(from, to, i / (n - 1))], F, r, 20); };
  let tip = -0.4, left = [-0.01, -0.03, -0.2];
  if (id === 'dabber') {
    kit.soft(shell(0x2f7f8f), 0.046, 0.06, 0.24, 0.014, [0, 0.015, 0.01]).rod(alu, 0.014, 0.18, [0, 0.022, -0.18], F).rod(dark, 0.018, 0.05, [0, 0.022, -0.27], F).soft(black, 0.05, 0.02, 0.2, 0.006, [0, -0.02, 0.01]);
    handle(0.09); hopper(0, 0.085, 0.02, 0.038, 0.036, 0.062, 26); kit.rod(dark, 0.013, 0.04, [0, 0.05, 0.02]); rings(0.0165, -0.12, -0.2, 4);
    kit.box(alu, 0.006, 0.014, 0.006, [0, 0.05, -0.275]).box(alu, 0.024, 0.012, 0.006, [0, 0.052, 0.12]);
    tip = -0.3; left = null;
  }
  if (id === 'rattler') {
    kit.soft(shell(0xd8642a), 0.05, 0.066, 0.36, 0.014, [0, 0.015, 0]).soft(black, 0.054, 0.03, 0.22, 0.008, [0, -0.022, -0.09]).rod(dark, 0.015, 0.3, [0, 0.022, -0.32], F).rod(black, 0.022, 0.09, [0, 0.022, -0.45], F);
    rings(0.0195, -0.2, -0.38, 8, alu); handle(0.11); kit.rod(shell(0x3a4048), 0.032, 0.22, [0, -0.01, 0.29], F, 0.032, 24).add(BALL, shell(0x3a4048), [0, -0.01, 0.4], [0.032]);
    hopper(0, 0.115, 0.02, 0.055, 0.05, 0.085, 60); kit.rod(dark, 0.016, 0.05, [0, 0.06, 0.01]);
    tip = -0.5; left = [0, -0.05, -0.17];
  }
  if (id === 'spreader') {
    kit.soft(solid(0x7a4a2a, 0.5), 0.05, 0.075, 0.3, 0.02, [0, -0.02, 0.24], [0.12, 0, 0]).soft(dark, 0.058, 0.075, 0.26, 0.012, [0, 0.012, 0]);
    for (const x of [-0.021, 0.021]) kit.rod(dark, 0.021, 0.42, [x, 0.03, -0.32], F).rod(alu, 0.0225, 0.02, [x, 0.03, -0.53], F, 0.028);
    kit.soft(solid(0x7a4a2a, 0.5), 0.075, 0.05, 0.17, 0.018, [0, -0.012, -0.28]); for (let i = 0; i < 6; i++) kit.box(black, 0.077, 0.052, 0.005, [0, -0.012, -0.22 - i * 0.024]);
    handle(0.1, -0.07); hopper(0, 0.095, 0.02, 0.05, 0.036, 0.07, 40);
    tip = -0.55; left = [0, -0.05, -0.28];
  }
  if (id === 'longshot') {
    kit.soft(shell(0x3f6b3a), 0.048, 0.06, 0.42, 0.014, [0, 0.01, 0]).rod(dark, 0.014, 0.6, [0, 0.02, -0.48], F).rod(black, 0.021, 0.1, [0, 0.02, -0.8], F).soft(shell(0x3f6b3a), 0.044, 0.085, 0.2, 0.014, [0, -0.025, 0.28]).soft(black, 0.046, 0.1, 0.02, 0.008, [0, -0.025, 0.385]);
    handle(0.12); kit.rod(black, 0.019, 0.2, [0, 0.09, -0.02], F).rod(black, 0.027, 0.06, [0, 0.09, -0.15], F).rod(black, 0.024, 0.05, [0, 0.09, 0.1], F).rod(solid(0x3a6fd8, 0.05, 0.8), 0.023, 0.004, [0, 0.09, -0.181], F).box(alu, 0.014, 0.035, 0.02, [0, 0.058, -0.06]).box(alu, 0.014, 0.035, 0.02, [0, 0.058, 0.04]);
    kit.rod(clear, 0.024, 0.12, [0.045, 0.0, -0.04], F).rod(alu, 0.026, 0.012, [0.045, 0, 0.025], F).rod(alu, 0.026, 0.012, [0.045, 0, -0.105], F);
    for (let i = 0; i < 6; i++) kit.add(new THREE.SphereGeometry(1, 10, 8), solid(PAINTS[i], 0.25), [0.045, 0, 0.01 - i * 0.02], [0.013]);
    tip = -0.86; left = [0, -0.04, -0.26];
  }
  if (id === 'lobber') {
    kit.soft(shell(0xc8a02a), 0.07, 0.07, 0.3, 0.018, [0, 0, 0.06]).rod(dark, 0.046, 0.36, [0, 0.03, -0.26], F, 0.046, 24).rod(alu, 0.052, 0.03, [0, 0.03, -0.44], F, 0.052, 24).rod(grip, 0.04, 0.004, [0, 0.03, -0.456], F, 0.04, 24);
    kit.rod(black, 0.082, 0.11, [0, 0.01, -0.03], F, 0.082, 24);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; kit.rod(solid(PAINTS[i], 0.3), 0.022, 0.12, [Math.cos(a) * 0.055, 0.01 + Math.sin(a) * 0.055, -0.03], F); }
    handle(0.15); kit.soft(black, 0.045, 0.08, 0.16, 0.016, [0, -0.02, 0.28]); kit.box(alu, 0.03, 0.03, 0.008, [0, 0.095, -0.36]);
    tip = -0.47; left = [0, -0.05, -0.26];
  }
  if (id === 'rainbow') {
    kit.soft(shell(0xe9e6df), 0.09, 0.1, 0.3, 0.025, [0, 0, 0.06]).rod(dark, 0.05, 0.05, [0, 0.01, -0.12], F, 0.05, 24);
    for (let i = 0; i < 7; i++) kit.box(solid(PAINTS[i], 0.3), 0.092, 0.012, 0.012, [0, 0.0, -0.05 + i * 0.03]);
    handle(0.17, -0.09); hopper(0, 0.115, 0.05, 0.065, 0.06, 0.1, 80);
    tip = -0.55; left = [0, -0.05, -0.02];
  }
  const model = new THREE.Group(), body = kit.build(false);
  model.add(body);
  if (id === 'rainbow') {
    const spin = new Kit();
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; spin.rod(alu, 0.0105, 0.4, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.33], F).rod(solid(PAINTS[i], 0.3), 0.0135, 0.03, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.52], F); }
    spin.rod(black, 0.047, 0.014, [0, 0, -0.27], F, 0.047, 24).rod(black, 0.047, 0.014, [0, 0, -0.46], F, 0.047, 24);
    model.spin = spin.build(false);
    model.spin.position.y = 0.01;
    model.add(model.spin);
  }
  // Two gloves and the sleeves of a raincoat.
  const arms = new Kit(), glove = solid(0x8a5f38, 0.85), coat = solid(0xe0b02c, 0.55), cuff = solid(0xc4961f, 0.6);
  const hand = (x, y, z, s) => {
    arms.soft(glove, 0.05, 0.075, 0.062, 0.02, [x + s * 0.018, y, z], [0.2, 0, 0]);
    for (let i = 0; i < 4; i++) arms.add(new THREE.CapsuleGeometry(0.0115, 0.04, 4, 8), glove, [x - s * 0.012, y + 0.028 - i * 0.021, z - 0.03], [1], [0, 0.25 * s, Math.PI / 2]);
    arms.add(new THREE.CapsuleGeometry(0.0125, 0.035, 4, 8), glove, [x - s * 0.02, y + 0.038, z + 0.012], [1], [1.1, 0, 0.3 * s]);
  };
  const sleeve = (from, to) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), long = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.036, 0.062, long, 16).rotateX(-Math.PI / 2), ring = new THREE.CylinderGeometry(0.041, 0.042, 0.035, 16).rotateX(-Math.PI / 2).translate(0, 0, -long / 2 + 0.02);
    const o = new THREE.Object3D();
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.lookAt(b);
    o.updateMatrix();
    arms.add(g.applyMatrix4(o.matrix), coat).add(ring.rotateY(0).applyMatrix4(o.matrix), cuff);
  };
  const back = { dabber: 0.09, rattler: 0.11, spreader: 0.1, longshot: 0.12, lobber: 0.15, rainbow: 0.17 }[id];
  hand(0, -0.08, back, 1);
  sleeve([0.03, -0.1, back + 0.05], [0.12, -0.24, back + 0.4]);
  if (left) { hand(left[0], left[1] - 0.005, left[2], -1); sleeve([left[0] - 0.03, left[1] - 0.03, left[2] + 0.04], [left[0] - 0.24, left[1] - 0.24, left[2] + 0.42]); }
  model.add(arms.build(false));
  model.tip = new THREE.Vector3(0, 0.022, tip);
  return model;
}

// ---- things lying about ----
function dropModel(kind) {
  const kit = new Kit();
  if (kind === 'heart') {
    const s = new THREE.Shape();
    s.moveTo(0, -0.28); s.bezierCurveTo(-0.46, 0.05, -0.28, 0.36, 0, 0.16); s.bezierCurveTo(0.28, 0.36, 0.46, 0.05, 0, -0.28);
    kit.add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 }), lit(0xf0325a, 0.45), [0, 0, -0.04]);
  }
  if (kind === 'rainbow') {
    kit.rod(solid(0xc4cad0, 0.25, 1), 0.2, 0.46, [0, 0, 0], [], 0.2, 28);
    for (let i = 0; i < 6; i++) kit.rod(lit(PAINTS[i], 0.5), 0.206, 0.055, [0, 0.14 - i * 0.055, 0], [], 0.206, 28);
    kit.rod(lit(0xffffff, 0.3), 0.18, 0.02, [0, 0.235, 0], [], 0.18, 28).add(new THREE.TorusGeometry(0.2, 0.01, 6, 20, Math.PI), iron(), [0, 0.2, 0]);
  }
  if (kind === 'purse') {
    const gold = solid(0xf0b83a, 0.25, 1, { emissive: 0x7a4a00, emissiveIntensity: 0.5 });
    for (const [x, z, n] of [[-0.14, 0, 5], [0.13, 0.05, 3], [0, -0.16, 7]]) for (let i = 0; i < n; i++) kit.rod(gold, 0.12, 0.04, [x + Math.sin(i * 3) * 0.012, i * 0.045 - 0.2, z], [], 0.12, 24);
  }
  return kit.build();
}
function sprinklerModel() {
  const base = new Kit(), top = new Kit(), brass = solid(0xc89a3a, 0.3, 1), red = solid(0xc23a2a, 0.35);
  for (let i = 0; i < 3; i++) base.rod(iron(), 0.02, 0.5, [Math.cos(i * 2.09) * 0.13, -0.3, Math.sin(i * 2.09) * 0.13], [Math.sin(i * 2.09) * -0.5, 0, Math.cos(i * 2.09) * 0.5]);
  base.rod(red, 0.09, 0.16, [0, -0.06, 0]);
  top.rod(brass, 0.05, 0.1, [0, 0.06, 0]).rod(brass, 0.025, 0.3, [0, 0.1, 0.14], [Math.PI / 2, 0, 0]).rod(iron(), 0.036, 0.04, [0, 0.1, 0.3], [Math.PI / 2, 0, 0]).add(BALL, solid(0x3f8fd8, 0.2), [0, 0.2, -0.02], [0.09]);
  const model = base.build();
  model.head = top.build();
  model.add(model.head);
  return model;
}
const splatPicture = seed => picture(256, 256, c => {
  const { fraction } = dice(seed);
  c.fillStyle = '#fff';
  c.translate(128, 128);
  c.beginPath();
  for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = 52 + 14 * Math.sin(a * 3 + seed) + 10 * Math.sin(a * 7 + seed * 2) + 6 * Math.sin(a * 13); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.fill();
  for (let i = 0; i < 26; i++) {
    const a = fraction() * 6.283, r = 55 + fraction() * 62, s = 2 + fraction() * 8;
    c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); c.fill();
    if (i % 3 === 0) { c.lineWidth = s * 0.9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); }
  }
}, { repeat: false });
