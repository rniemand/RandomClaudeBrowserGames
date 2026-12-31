// Everything in the yard. Models face +z and stand on y = 0 unless they say otherwise.

// The colours of confetti. The cans have their own, in INKS.
const LABELS = [0xb3262b, 0x1f5796, 0x2d7a48, 0xd0701f, 0xc9ccd0, 0xc9a13a, 0x8e2f4e, 0x2b8088];
const RED = 0x9c2722, YELLOW = 0xc4921c;

const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
};
const RING = new THREE.TorusGeometry(1, 0.12, 8, 28);
const TUB = new THREE.CylinderGeometry(1, 0.8, 1, 28, 1, true);

// Like put() in shared/scene.js, but boxes get soft edges, rods are rounder, and pictures on both keep their size in metres.
const shapes = new Map();
function fix(parent, shape, material, at, size = [1], turn) {
  if (shape !== BOX && shape !== ROD) return put(parent, shape, material, at, size, turn);
  const [w, h = w, d = w] = size, key = [shape === BOX, w, h, d].join();
  if (!shapes.has(key)) {
    let g;
    if (shape === BOX) g = new RoundedBoxGeometry(w, h, d, 1, Math.min(Math.min(w, h, d) * 0.22, 0.014 + Math.min(w, h, d) * 0.02));
    else g = new THREE.CylinderGeometry(w, w, h, w < 0.045 ? 10 : 28).scale(1, 1, d / w);
    const { position: p, normal: n, uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
      // The grain of steel and timber runs along u, so along the longer side.
      let a, b;
      if (shape === ROD) [a, b] = ny > 0.9 ? [x, z] : [y, uv.getX(i) * w * 6.283];
      else {
        [a, b] = nx > ny && nx > nz ? [z, y] : ny > nz ? [x, z] : [x, y];
        const [la, lb] = nx > ny && nx > nz ? [d, h] : ny > nz ? [w, d] : [w, h];
        if (lb > la) [a, b] = [b, a];
      }
      uv.setXY(i, a + w * 3.7 + h * 1.3, b + d * 2.9 + h * 0.7);
    }
    shapes.set(key, g);
  }
  return put(parent, shapes.get(key), material, at, [1], turn);
}
const along = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// A rod from one point to another.
function strut(parent, material, a, b, r) {
  along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const m = fix(parent, ROD, material, a.map((v, i) => (v + b[i]) / 2), [r, Math.round(along.length() * 1000) / 1000, r]);
  m.quaternion.setFromUnitVectors(UP, along.normalize());
  return m;
}
const hose = (parent, material, points, r) => {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return put(parent, new THREE.TubeGeometry(path, 20, r, 8), material);
};
// A round thing from its outline: [radius, height] from the bottom up.
const turned = (outline, sides = 28) => new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);
// A flat outline made `deep` thick, with soft edges.
function slab(points, deep, soft = 0.02) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  // Gentle bends are smoothed, corners stay sharp.
  return toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: deep - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 2, curveSegments: 6 }), 0.62).translate(0, 0, -deep / 2 + soft);
}
const bolts = (parent, list, r = 0.018, turn = [Math.PI / 2, 0, 0]) => {
  for (const p of list) put(parent, NUT, steel(0x8b8f93), p, [r, r * 0.8, r], turn);
};
const NUT = new THREE.CylinderGeometry(1, 1, 1, 6);
// Joins what shares a material, so that fine detail costs little to draw. Whatever moves by itself needs a group of its own.
function bake(g) {
  const kinds = new Map();
  for (const m of [...g.children]) {
    if (!m.isMesh) bake(m);
    else if (!m.isInstancedMesh && !m.children.length) kinds.set(m.material, [...(kinds.get(m.material) ?? []), m]);
  }
  for (const [material, list] of kinds) {
    if (list.length < 2) continue;
    const all = mergeGeometries(list.map(m => {
      m.updateMatrix();
      const one = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return one.applyMatrix4(m.matrix);
    }));
    for (const m of list) g.remove(m);
    put(g, all, material);
  }
  return g;
}

// A board with words, `w` wide.
function sign(lines, w, h, back, ink) {
  const map = canvasTexture(512, Math.round(512 * h / w), (c, cw, ch) => {
    c.fillStyle = back;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = ink;
    c.lineWidth = 4;
    c.strokeRect(12, 12, cw - 24, ch - 24);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = ch * 0.66 / lines.length;
    const font = () => { c.font = `700 ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`; };
    font();
    size *= Math.min(1, (cw - 80) / Math.max(...lines.map(l => c.measureText(l).width)));
    font();
    lines.forEach((l, i) => c.fillText(l, cw / 2, ch * (0.53 + (i - (lines.length - 1) / 2) * 0.38)));
    // Weather: grime, and scratches down to the metal.
    const { fraction } = dice(lines[0].length);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? `rgba(60,42,28,${fraction() * 0.22})` : `rgba(190,190,185,${fraction() * 0.3})`;
      c.fillRect(fraction() * cw, fraction() * ch, 1 + fraction() * 14, 1 + fraction() * 3);
    }
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, 'rgba(50,36,24,.35)');
    g.addColorStop(0.3, 'rgba(50,36,24,0)');
    g.addColorStop(1, 'rgba(50,36,24,.3)');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}

// ---- cans ----
// A can is 1 high and 0.58 wide, centred on its middle. Eight brands, whose print is worked out while drawing:
// the picture holds how light it is (red), how much of the brand's ink it takes (green) and how bare the metal is (blue).
const INKS = [0xa5161c, 0x123f86, 0x17683a, 0xd2600f, 0xbfc4c9, 0x1b1c20, 0x7a1638, 0x0f6f78];
const CAN_EDGE = 0.06; // This much of the picture, at the bottom, is bare metal for the ends.
const CAN = (() => {
  const g = turned([[0, -0.45], [0.17, -0.47], [0.205, -0.5], [0.225, -0.49], [0.288, -0.415], [0.288, 0.375], [0.235, 0.465], [0.242, 0.498], [0.222, 0.5], [0.214, 0.462], [0, 0.462]], 13), { position: p, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const y = p.getY(i), wall = Math.hypot(p.getX(i), p.getZ(i)) > 0.28;
    uv.setY(i, wall ? CAN_EDGE + 0.02 + (1 - CAN_EDGE - 0.03) * (y + 0.415) / 0.79 : CAN_EDGE * 0.4);
  }
  const bare = s => { for (let i = 0; i < s.attributes.uv.count; i++) s.attributes.uv.setXY(i, 0.5, CAN_EDGE * 0.4); return s; };
  return mergeGeometries([g.toNonIndexed(), bare(new THREE.BoxGeometry(0.09, 0.014, 0.15).toNonIndexed().translate(0, 0.474, 0.02))]);
})();
// Pressed flat: 0.15 high, its wall folded up like a concertina and nowhere quite round.
const FLAT_CAN = (() => {
  const g = turned([[0, -0.066], [0.22, -0.072], [0.27, -0.052], [0.345, -0.045], [0.27, -0.022], [0.365, -0.008], [0.28, 0.012], [0.35, 0.03], [0.262, 0.046], [0.236, 0.07], [0.215, 0.054], [0, 0.05]], 15), { position: p, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), wall = r > 0.255;
    const dent = wall ? 1 + Math.sin(a * 3 + y * 40) * 0.05 + Math.sin(a * 7 - y * 90) * 0.045 : 1 + Math.sin(a * 2 + 1) * 0.03;
    p.setXYZ(i, x * dent, y + Math.sin(a * 2 + 0.6) * 0.012 + (wall ? Math.sin(a * 5 + r * 30) * 0.012 : 0), z * dent);
    uv.setY(i, wall ? 0.12 + (y + 0.052) * 8.5 : CAN_EDGE * 0.4);
  }
  const out = g.toNonIndexed();
  out.computeVertexNormals();
  return out;
})();
const canPrint = once(() => canvasTexture(512, 1024, (c, w, h) => {
  // From the bottom up, as uv goes: brand 0 first. Colours are channels: white print is rgb(240,0,60).
  const names = ['COLA', 'TONIC', 'LIME', 'ORANGE'];
  names.forEach((name, i) => {
    const top = h - (i + 1) * h / 4, high = h / 4, foot = top + high * (1 - CAN_EDGE);
    c.save();
    c.beginPath();
    c.rect(0, top, w, high);
    c.clip();
    c.fillStyle = 'rgb(245,255,90)';
    c.fillRect(0, top, w, high);
    const white = 'rgb(238,0,20)', dark = 'rgb(110,255,60)', silver = 'rgb(215,0,235)';
    c.fillStyle = i % 2 ? silver : dark;
    if (i === 0) { c.beginPath(); c.moveTo(0, top + 170); c.bezierCurveTo(130, top + 90, 300, top + 260, w, top + 170); c.lineTo(w, top + 215); c.bezierCurveTo(300, top + 300, 130, top + 130, 0, top + 215); c.fill(); }
    if (i === 1) { c.fillRect(0, top + 26, w, 10); c.fillRect(0, top + 200, w, 22); }
    if (i === 2) for (let k = 0; k < 9; k++) c.fillRect(k * 57, top, 20, high);
    if (i === 3) { c.beginPath(); c.arc(128, top + 122, 92, 0, 7); c.arc(384, top + 122, 92, 0, 7); c.fill(); }
    c.fillStyle = white;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic 800 62px "Helvetica Neue", Arial, sans-serif';
    for (const x of [128, 384]) {
      c.fillText(name, x, top + 118, 190);
      c.fillRect(x - 60, top + 156, 120, 4);
    }
    // The small print and the bar code.
    c.fillStyle = white;
    for (let k = 0; k < 8; k++) c.fillRect(238, top + 60 + k * 11, 34 - (k * 7) % 13, 4);
    c.fillRect(490, top + 70, 22, 60);
    c.fillStyle = 'rgb(20,0,0)';
    for (let k = 0; k < 9; k++) c.fillRect(492, top + 73 + k * 6, 18, 1 + k % 3);
    c.fillStyle = 'rgb(205,0,255)';
    c.fillRect(0, foot, w, high);
    c.fillRect(0, top, w, 7);
    c.restore();
  });
}, { data: true }));
const canPaint = once(() => {
  const m = new THREE.MeshStandardMaterial({ map: canPrint(), roughness: 0.34, metalness: 1 });
  m.onBeforeCompile = shader => {
    shader.uniforms.inks = { value: INKS.map(c => new THREE.Color(c)) };
    // The brand travels in the red of the instance's colour, and dirt in the green.
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 inks[8];\nvoid main() {')
      .replace('#include <map_fragment>', `
        int brand = int(floor(vColor.r + 0.5));
        float row = mod(float(brand), 4.0);
        vec4 print = texture2D(map, vec2(vMapUv.x, (row + clamp(vMapUv.y, 0.01, 0.99)) / 4.0));
        diffuseColor.rgb = print.r * mix(vec3(1.0), inks[brand], print.g) * vColor.g;`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + (1.0 - vColor.g) * 0.5;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(0.35, 0.95, print.b);');
  };
  return m;
});
// Many cans drawn at once. begin(), then add() each, then end().
class CanField {
  constructor(parent, most) {
    this.most = most;
    this.whole = new THREE.InstancedMesh(CAN, canPaint(), most);
    this.flat = new THREE.InstancedMesh(FLAT_CAN, canPaint(), most);
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    for (const m of [this.whole, this.flat]) {
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      m.setColorAt(0, this.c.setRGB(0, 1, 0));
      m.count = 0;
      parent.add(m);
    }
  }
  begin() { this.whole.count = this.flat.count = 0; }
  // `size` is the height, `flat` from 0 (whole) to 1 (crushed), `clean` from 0 to 1.
  add(x, y, z, size, k, flat = 0, rx = 0, ry = 0, rz = 0, clean = 0.86 + k * 13 % 7 * 0.02) {
    const { o } = this, crushed = flat > 0.6, m = crushed ? this.flat : this.whole, wide = crushed ? size : size * (1 + flat * 0.22);
    if (m.count >= this.most) return;
    o.position.set(x, y, z);
    o.scale.set(wide, size * (1 - flat * 0.85) / (crushed ? 0.15 : 1), wide);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    m.setMatrixAt(m.count, o.matrix);
    m.setColorAt(m.count, this.c.setRGB(k % 8, clean, 0));
    m.count++;
  }
  end(shadow = true) {
    for (const m of [this.whole, this.flat]) {
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      m.castShadow = shadow;
    }
  }
}
function oneCan(k, material) {
  if (material) {
    const m = new THREE.Mesh(CAN, material);
    m.castShadow = true;
    return m;
  }
  const g = group(), field = new CanField(g, 1);
  g.remove(field.flat);
  field.begin();
  field.add(0, 0, 0, 1, k);
  field.end();
  return g;
}
// A square of heaped cans, photographed from above. It repeats without seams.
function heapMaps(renderer) {
  const size = 1024, wide = 17, { fraction } = dice(7), scene = new THREE.Scene(), field = new CanField(scene, 3200);
  field.begin();
  for (let i = 0; i < 2100; i++) {
    const x = (fraction() - 0.5) * wide, z = (fraction() - 0.5) * wide, y = (i / 2100) * 1.6, k = Math.floor(fraction() * 8), flat = fraction() < 0.22 ? 1 : 0;
    const turn = [1.57 + (fraction() - 0.5) * 1.1, fraction() * 6.3, fraction() * 6.3], clean = 0.45 + fraction() * 0.5;
    for (const ox of [-wide, 0, wide]) for (const oz of [-wide, 0, wide]) if (Math.abs(x + ox) < wide / 2 + 0.7 && Math.abs(z + oz) < wide / 2 + 0.7) field.add(x + ox, y, z + oz, 1, k, flat, flat ? turn[0] - 1.57 : turn[0], turn[1], turn[2], clean);
  }
  field.end();
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 25 });
  scene.add(sun);
  scene.environment = sky();
  scene.background = new THREE.Color(0x1a1a1a);
  const camera = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 0.1, 20);
  camera.position.y = 8;
  camera.rotation.x = -Math.PI / 2;
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  const tone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const shoot = data => canvasTexture(size, size, c => { renderer.render(scene, camera); c.drawImage(renderer.domElement, 0, 0); }, { data, repeat: 1 });
  const map = shoot(false);
  scene.overrideMaterial = new THREE.MeshNormalMaterial();
  scene.background = new THREE.Color().setRGB(0.5, 0.5, 1, THREE.SRGBColorSpace);
  const normalMap = shoot(true);
  renderer.toneMapping = tone;
  sun.shadow.map?.dispose();
  return { map, normalMap };
}

// ---- the press ----
const PRESS_COLORS = [0x39473f, 0x3f4d5a, 0x27476b, 0x2f5a45, 0x8a4a1f, 0x4a4d52, 0x7d2622, 0x2a5d66, 0x34383e, 0x5b4a3a, 0x6b2019, 0x2b2d30];
const ANVIL = 0.92; // The height the cans stand on.
function gauge(parent, at, r = 0.07) {
  fix(parent, ROD, steel(0x8d9195), at, [r, 0.05, r], [Math.PI / 2, 0, 0]);
  fix(parent, ROD, plain(0xe8e6dc), [at[0], at[1], at[2] + 0.024], [r * 0.84, 0.006, r * 0.84], [Math.PI / 2, 0, 0]);
  fix(parent, BOX, plain(0xa01f1a), [at[0] + r * 0.2, at[1] + r * 0.2, at[2] + 0.03], [r * 0.9, 0.007, 0.004], [0, 0, 0.8]);
}
function pressModel(level) {
  const g = group(), wide = 0.42 + 0.03 * level, frame = worn(PRESS_COLORS[level]), bright = steel(0xc6cacd, 0.45), dark = worn(DARK), bare = chrome();
  // A workbench of planks on angle iron.
  for (let i = 0; i < 4; i++) fix(g, BOX, timber([0xb9a48a, 0xa8947b, 0xc2ad92, 0xb09a80][i]), [0, 0.79, -0.375 + i * 0.25], [wide * 2 + 0.5, 0.09, 0.242]);
  for (const x of [-1, 1]) for (const z of [-0.4, 0.4]) {
    fix(g, BOX, dark, [x * (wide + 0.12), 0.37, z], [0.07, 0.74, 0.07]);
    fix(g, BOX, steel(0x85898c), [x * (wide + 0.12), 0.01, z], [0.15, 0.02, 0.15]);
  }
  for (const z of [-0.4, 0.4]) fix(g, BOX, dark, [0, 0.7, z], [wide * 2 + 0.3, 0.07, 0.04]), fix(g, BOX, dark, [0, 0.2, z], [wide * 2 + 0.3, 0.05, 0.04]);
  fix(g, BOX, timber(0x8d7c68), [0, 0.24, 0], [wide * 2 + 0.2, 0.03, 0.8]);
  // The anvil, the frame and its crown.
  fix(g, BOX, frame, [0, ANVIL - 0.065, 0], [wide * 2 + 0.3, 0.05, 0.86]);
  fix(g, BOX, steel(0x9b9fa3, 0.55), [0, ANVIL - 0.02, 0], [wide * 1.8, 0.04, 0.78]);
  for (const x of [-1, 1]) {
    const px = x * (wide + 0.06);
    fix(g, BOX, frame, [px, 1.38, 0], [0.09, 1.06, 0.26]);
    for (const z of [-0.13, 0.13]) fix(g, BOX, frame, [px, 1.38, z], [0.15, 1.06, 0.035]);
    fix(g, ROD, bare, [x * (wide - 0.05), 1.36, -0.3], [0.026, 0.95, 0.026]);
    bolts(g, [[px - 0.05, 0.93, 0.155], [px + 0.05, 0.93, 0.155], [px - 0.05, 1.8, 0.155], [px + 0.05, 1.8, 0.155]]);
  }
  fix(g, BOX, frame, [0, 1.87, 0], [wide * 2 + 0.3, 0.17, 0.3]);
  fix(g, BOX, frame, [0, 1.965, 0], [wide * 2 + 0.36, 0.03, 0.36]);
  fix(g, BOX, frame, [0, 1.775, 0], [wide * 2 + 0.1, 0.03, 0.36]);
  bolts(g, [-0.8, -0.4, 0.4, 0.8].map(x => [x * wide, 1.87, 0.155]), 0.022);
  const plate = sign([`${PRESS[level].plate.toLocaleString('en')} PER PULL`], Math.min(0.5, wide * 0.6), 0.09, '#1d1f21', '#c9ccce');
  plate.position.set(0, 1.87, 0.157);
  g.add(plate);
  const ram = group(g, 0, 1.6, 0);
  fix(ram, ROD, bare, [0, 0.42, 0], [level < 5 ? 0.055 : 0.085, 0.72, level < 5 ? 0.055 : 0.085]);
  fix(ram, ROD, dark, [0, 0.1, 0], [0.12, 0.08, 0.12]);
  fix(ram, BOX, level > 7 ? hazard() : frame, [0, 0.055, 0], [wide * 1.76, 0.07, 0.76]);
  fix(ram, BOX, bright, [0, 0.01, 0], [wide * 1.72, 0.04, 0.72]);
  for (const x of [-1, 1]) fix(ram, ROD, steel(0x85898c), [x * (wide - 0.05), 0.08, -0.3], [0.045, 0.12, 0.045]);
  // What drives it grows with the press.
  const top = group(g, 0, 1.98, 0), sides = make => [-1, 1].forEach(x => make(x * wide * 0.7, x));
  fix(top, ROD, dark, [0, 0.06, 0], [0.13, 0.14, 0.13]);
  if (level > 0) fix(top, ROD, frame, [0, 0.2, 0], [0.09, 0.32, 0.09]), fix(top, ROD, dark, [0, 0.37, 0], [0.1, 0.03, 0.1]);
  if (level > 1 && level < 5) sides(x => {
    // Springs that lift the plate.
    for (let i = 0; i < 6; i++) put(top, RING, steel(0x7d8185), [x, 0.03 + i * 0.045, 0], [0.055], [Math.PI / 2, 0, 0]);
    fix(top, ROD, bare, [x, 0.17, 0], [0.018, 0.36, 0.018]);
  });
  if (level > 2 && level < 7) for (const x of level > 3 ? [-0.36, 0.36] : [0.36]) {
    // Flywheels.
    put(top, RING, frame, [x * wide * 0.9, 0.22, -0.02], [0.2, 0.2, 0.28], [0, Math.PI / 2, 0]);
    fix(top, ROD, dark, [x * wide * 0.9, 0.22, -0.02], [0.04, 0.09, 0.04], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 3; i++) fix(top, BOX, frame, [x * wide * 0.9, 0.22, -0.02], [0.03, 0.38, 0.035], [i * Math.PI / 3, 0, 0]);
  }
  if (level > 4) sides((x, s) => {
    // Oil cylinders.
    fix(top, ROD, level > 8 ? worn(YELLOW) : frame, [x, 0.17, 0], [0.095, 0.34, 0.095]);
    fix(top, ROD, steel(0x85898c), [x, 0.35, 0], [0.105, 0.035, 0.105]);
    fix(top, ROD, steel(0x85898c), [x, 0.02, 0], [0.115, 0.04, 0.115]);
    hose(top, rubber(), [[x, 0.36, 0.02], [x * 0.85, 0.5, 0.03], [x * 0.35, 0.46, 0.06], [s * 0.08, 0.3, 0.05]], 0.016);
  });
  if (level > 5) gauge(top, [wide * 0.34, 0.12, 0.16]);
  if (level > 7) gauge(top, [-wide * 0.34, 0.12, 0.16]);
  if (level > 8) sides(x => { fix(top, ROD, steel(0x9a9ea2), [x * 1.36, 0.16, -0.02], [0.06, 0.5, 0.06]); put(top, BALL, steel(0x9a9ea2), [x * 1.36, 0.41, -0.02], [0.06]); });
  if (level > 9) sides(x => { fix(top, ROD, dark, [x * 0.62, 0.05, 0.1], [0.04, 0.06, 0.04]); fix(top, ROD, lamp(0xff8a1c, 1.6), [x * 0.62, 0.11, 0.1], [0.032, 0.07, 0.032]); });
  if (level > 10) for (const x of [-1, 1]) fix(g, BOX, bright, [x * (wide + 0.145), 1.38, 0], [0.02, 0.9, 0.2]);
  // The lever turns about the side of the frame.
  const lever = group(g, wide + 0.2, 1.45, 0);
  fix(lever, ROD, dark, [0, 0, 0], [0.085, 0.13, 0.085], [0, 0, Math.PI / 2]);
  fix(lever, ROD, bright, [0.03, 0, 0], [0.045, 0.12, 0.045], [0, 0, Math.PI / 2]);
  fix(lever, ROD, bare, [0, 0, 0.45], [0.021, 0.92, 0.021], [Math.PI / 2, 0, 0]);
  fix(lever, ROD, rubber(0x5e1613), [0, 0, 0.93], [0.034, 0.24, 0.034], [Math.PI / 2, 0, 0]);
  put(lever, BALL, rubber(0x5e1613), [0, 0, 1.05], [0.042]);
  const motor = group(g, -wide - 0.3, 1.5, 0);
  fix(motor, ROD, worn(0x3c5a6e), [0, 0, -0.02], [0.16, 0.34, 0.16], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) fix(motor, BOX, worn(0x3c5a6e), [Math.cos(i * Math.PI / 6) * 0.165, Math.sin(i * Math.PI / 6) * 0.165, -0.02], [0.035, 0.008, 0.28], [0, 0, i * Math.PI / 6]);
  fix(motor, BOX, dark, [0, 0.19, -0.02], [0.13, 0.08, 0.14]);
  fix(motor, BOX, dark, [0.12, -0.17, -0.02], [0.3, 0.04, 0.26]);
  const wheel = group(motor, 0, 0, 0.19);
  wheel.rotation.x = Math.PI / 2;
  fix(wheel, ROD, dark, [0, 0, 0], [0.1, 0.05, 0.1]);
  for (const a of [0, 1.05, 2.09]) fix(wheel, BOX, bright, [0, 0.027, 0], [0.17, 0.008, 0.02], [0, a, 0]);
  bake(g);
  return { group: g, ram, lever, motor, wheel, wide };
}
// An open drum, `r` wide and `h` high.
const drumShape = turned([[0, 0.02], [0.97, 0.02], [0.97, 1], [1.02, 1.01], [1.03, 0.985], [1, 0.97], [1, 0.69], [1.03, 0.67], [1, 0.65], [1, 0.36], [1.03, 0.34], [1, 0.32], [1, 0.02], [1.02, 0], [0, 0]], 32);
function tubModel(color, r, h) {
  const g = group();
  put(g, drumShape, worn(color), [0, 0, 0], [r, h, r]);
  return g;
}

// ---- what cans are carried in ----
const TYRE = turned([[0.55, -0.42], [0.8, -0.5], [0.95, -0.42], [1, -0.2], [1, 0.2], [0.95, 0.42], [0.8, 0.5], [0.55, 0.42]], 30);
const RIM = turned([[0, -0.1], [0.3, -0.1], [0.5, 0.12], [0.55, 0.4], [0.6, 0.42], [0.6, -0.42], [0, -0.42]], 24);
function wheelAt(parent, x, y, z, r, w, turn = [0, 0, Math.PI / 2], hub = steel(0x8f9397)) {
  put(parent, TYRE, rubber(), [x, y, z], [r, w, r], turn);
  put(parent, RIM, hub, [x, y, z], [r, w, r], turn);
}
// A thin plastic bag that sags, open at the top.
const BAG = (() => {
  const g = turned([[0, -0.5], [0.6, -0.49], [0.92, -0.38], [1.02, -0.12], [0.95, 0.2], [0.84, 0.5]], 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 5 + y * 7) * 0.045 + Math.sin(a * 11 - y * 5) * 0.03;
    p.setXYZ(i, x * k, y + Math.sin(a * 4) * 0.02 * (y + 0.5), z * k);
  }
  g.computeVertexNormals();
  return g;
})();
// `at` is the middle of the cans in it and `r` how far they spread. `held` ones hang from the hands, others roll in front.
function carryModel(level) {
  const g = group(), dark = worn(DARK), metal = steel(0xa9adb1, 0.45);
  const wheel = (x, z, r = 0.14) => wheelAt(g, x, r, z, r, r * 0.55);
  const bag = (x, color, s = 1) => {
    const m = plain(color, { roughness: 0.38, both: true });
    put(g, BAG, m, [x, -0.3 * s, 0], [0.19 * s, 0.42 * s, 0.13 * s]);
    for (const z of [-0.09, 0.09]) hose(g, m, [[x - 0.09 * s, -0.12 * s, z * s], [x - 0.06 * s, 0.01, z * s * 0.4], [x + 0.06 * s, 0.01, z * s * 0.4], [x + 0.09 * s, -0.12 * s, z * s]], 0.0045);
  };
  const box = (m, w, h, d, y, lean = 0.1) => {
    fix(g, BOX, m, [0, y, 0], [w, 0.03, d]);
    for (const x of [-1, 1]) fix(g, BOX, m, [x * (w / 2 + h * lean / 2), y + h / 2, 0], [0.028, h, d + h * lean], [0, 0, -x * lean]), fix(g, BOX, m, [x * (w / 2 + h * lean), y + h, 0], [0.06, 0.03, d + h * lean * 2 + 0.05]);
    for (const z of [-1, 1]) fix(g, BOX, m, [0, y + h / 2, z * (d / 2 + h * lean / 2)], [w + h * lean, h, 0.028], [z * lean, 0, 0]), fix(g, BOX, m, [0, y + h, z * (d / 2 + h * lean)], [w + h * lean * 2 + 0.05, 0.03, 0.06]);
  };
  const out = more => (bake(g), { group: g, ...more });
  if (level === 0) return out({ held: true, at: [0, -0.02, 0], r: 0.13 });
  if (level === 1) return bag(0.2, 0xc9cbca), out({ held: true, at: [0.2, -0.13, 0], r: 0.075 });
  if (level === 2) return bag(-0.3, 0x47607a), bag(0.3, 0xc9cbca), out({ held: true, at: [0.3, -0.13, 0], r: 0.075, twin: true });
  if (level === 3) {
    [[-0.42, 0x4d6b57], [-0.24, 0xc9cbca], [0.24, 0x47607a], [0.42, 0x2a2b2e]].forEach(([x, c]) => bag(x, c, 1.1));
    return out({ held: true, at: [0.3, -0.12, 0], r: 0.12, twin: true });
  }
  if (level >= 9) {
    const rings = [];
    for (const x of level === 11 ? [-0.27, 0.27] : [0]) {
      if (level === 9) {
        put(g, BAG, plain(0x4a3a2a, { roughness: 0.75, both: true }), [x, -0.22, 0], [0.21, 0.4, 0.17]);
        put(g, RING, plain(0x2e241a, { roughness: 0.7 }), [x, -0.03, 0], [0.18, 0.145, 0.12], [Math.PI / 2, 0, 0]);
      } else {
        put(g, TUB, zinc(0xd5d8da), [x, -0.24, 0], [0.22, 0.3, 0.22]);
        put(g, RING, metal, [x, -0.09, 0], [0.22, 0.22, 0.07], [Math.PI / 2, 0, 0]);
        put(g, ROD, new THREE.MeshBasicMaterial({ color: 0 }), [x, -0.1, 0], [0.214, 0.002, 0.214]);
        // Light going round the edge, slowly drawn in.
        const ring = group(g, x, -0.085, 0);
        put(ring, new THREE.TorusGeometry(0.175, 0.012, 6, 40, 4.9), lamp(0xffb36b, 1.6), [0, 0, 0], [1, 1, 0.4], [Math.PI / 2, 0, 0]);
        put(ring, new THREE.TorusGeometry(0.13, 0.007, 6, 40, 3.8), lamp(0x9fc4ff, 1.2), [0, 0.012, 0], [1, 1, 0.4], [Math.PI / 2, 0, 1]);
        rings.push(ring);
      }
    }
    return out({ held: true, at: [0, 0, 0], r: 0.1, hole: true, rings });
  }
  if (level === 4) {
    box(worn(0x2f5a45), 0.56, 0.28, 0.72, 0.38, 0.16);
    wheelAt(g, 0, 0.2, -0.56, 0.2, 0.1);
    for (const x of [-1, 1]) {
      strut(g, dark, [x * 0.12, 0.2, -0.56], [x * 0.24, 0.36, 0.1], 0.018);
      strut(g, dark, [x * 0.24, 0.36, 0.1], [x * 0.29, 0.56, 0.95], 0.018);
      strut(g, rubber(), [x * 0.288, 0.55, 0.92], [x * 0.3, 0.59, 1.1], 0.026);
      strut(g, dark, [x * 0.25, 0.38, 0.2], [x * 0.25, 0.02, 0.34], 0.016);
    }
    return out({ at: [0, 0.5, 0], r: 0.25, hold: [0.58, 1.04, 0.298] });
  }
  if (level === 5) {
    const wire = (a, b, r = 0.005) => strut(g, chrome(), a, b, r);
    for (let i = 0; i < 6; i++) { const y = 0.5 + i * 0.085; for (const x of [-0.33, 0.33]) wire([x, y, -0.48], [x, y, 0.48]); for (const z of [-0.48, 0.48]) wire([-0.33, y, z], [0.33, y, z]); }
    for (let i = 0; i < 13; i++) for (const x of [-0.33, 0.33]) wire([x, 0.5, -0.48 + i * 0.08], [x, 0.93, -0.48 + i * 0.08]);
    for (let i = 0; i < 9; i++) for (const z of [-0.48, 0.48]) wire([-0.32 + i * 0.08, 0.5, z], [-0.32 + i * 0.08, 0.93, z]);
    for (let i = 0; i < 9; i++) wire([-0.32 + i * 0.08, 0.5, -0.48], [-0.32 + i * 0.08, 0.5, 0.48]);
    for (const x of [-0.33, 0.33]) { wire([x, 0.94, -0.48], [x, 0.94, 0.48], 0.011); wire([x, 0.94, 0.48], [x, 1.02, 0.6], 0.012); }
    for (const z of [-0.48, 0.48]) wire([-0.33, 0.94, z], [0.33, 0.94, z], 0.011);
    strut(g, plain(0x8d1f1b), [-0.33, 1.02, 0.6], [0.33, 1.02, 0.6], 0.018);
    for (const x of [-0.26, 0.26]) {
      strut(g, metal, [x, 0.17, -0.42], [x, 0.22, 0.42], 0.014);
      strut(g, metal, [x, 0.22, 0.42], [x * 1.2, 0.5, 0.3], 0.014);
      strut(g, metal, [x, 0.17, -0.42], [x * 1.2, 0.5, -0.4], 0.014);
      for (const z of [-0.4, 0.4]) wheel(x, z, 0.07);
    }
    return out({ at: [0, 0.6, 0], r: 0.27, hold: [1.02, 0.6, 0.22] });
  }
  if (level === 6) {
    const m = plain(0x2b4233, { roughness: 0.62 });
    box(m, 0.56, 0.85, 0.6, 0.16, 0.055);
    for (const x of [-0.2, 0, 0.2]) fix(g, BOX, m, [x, 0.55, 0.335], [0.03, 0.7, 0.03], [0.055, 0, 0]);
    wheel(-0.27, 0.3);
    wheel(0.27, 0.3);
    strut(g, m, [-0.28, 1.04, 0.44], [0.28, 1.04, 0.44], 0.02);
    for (const x of [-0.28, 0.28]) strut(g, m, [x, 1.0, 0.34], [x, 1.04, 0.44], 0.02);
    return out({ at: [0, 0.8, 0], r: 0.24, hold: [1.04, 0.44, 0.19] });
  }
  if (level === 7) {
    const enamel = plain(0xe4e2da, { roughness: 0.16, both: true });
    put(g, turned([[0, 0.25], [0.55, 0.26], [0.8, 0.34], [0.93, 0.55], [1, 0.78], [1.06, 0.8], [1.07, 0.775], [1.02, 0.75]], 36), enamel, [0, 0, 0], [0.42, 1, 0.72]);
    strut(g, chrome(), [0, 0.6, -0.72], [0, 1.02, -0.72], 0.02);
    hose(g, chrome(), [[0, 1, -0.72], [0, 1.1, -0.69], [0, 1.1, -0.58], [0, 1.03, -0.55]], 0.018);
    for (const x of [-0.08, 0.08]) strut(g, chrome(), [x, 0.93, -0.72], [x * 1.8, 0.93, -0.72], 0.014);
    fix(g, BOX, rusty(), [0, 0.24, 0], [0.5, 0.05, 1.05]);
    for (const x of [-0.27, 0.27]) for (const z of [-0.42, 0.42]) wheel(x, z, 0.12);
    return out({ at: [0, 0.55, 0], r: 0.27, hold: [0.79, 0.73, 0.16] });
  }
  box(worn(0x9a7a22), 0.86, 0.6, 1, 0.26, 0.12);
  for (const x of [-0.4, 0.4]) for (const z of [-0.42, 0.42]) wheel(x, z, 0.13);
  for (const x of [-1, 1]) for (const z of [-0.3, 0, 0.3]) fix(g, BOX, worn(0x9a7a22), [x * 0.5, 0.56, z], [0.035, 0.56, 0.06], [0, 0, -x * 0.12]);
  strut(g, dark, [-0.4, 0.95, 0.62], [0.4, 0.95, 0.62], 0.02);
  for (const x of [-0.4, 0.4]) strut(g, dark, [x, 0.84, 0.56], [x, 0.95, 0.62], 0.02);
  return out({ at: [0, 0.62, 0], r: 0.36, hold: [0.95, 0.62, 0.26] });
}
// A leather work glove, half closed, and a sleeve.
function handModel(side) {
  const g = group(), hide = material('hide', () => standard({ color: 0x7d5c3c, ...leather(), roughness: 0.9 })), cuff = material('cuff', () => standard({ color: 0x2f3a48, ...rustGrain(), roughness: 0.95 }));
  const bone = (a, b, r) => {
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const m = put(g, new THREE.CapsuleGeometry(r, along.length(), 6, 14), hide, a.map((v, i) => (v + b[i]) / 2));
    m.quaternion.setFromUnitVectors(UP, along.normalize());
  };
  put(g, BALL, hide, [0, 0.004, 0.025], [0.052, 0.032, 0.066]);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.0255, far = [0.0, 0.008, 0.006, -0.006][side > 0 ? 3 - i : i];
    bone([x, 0.012, -0.02], [x, 0.014, -0.066 - far], 0.0145);
    bone([x, 0.014, -0.066 - far], [x, -0.018, -0.088 - far], 0.0138);
    bone([x, -0.018, -0.088 - far], [x, -0.04, -0.066 - far], 0.013);
  }
  bone([-side * 0.04, 0, 0.03], [-side * 0.066, -0.012, -0.012], 0.0185);
  bone([-side * 0.066, -0.012, -0.012], [-side * 0.052, -0.026, -0.05], 0.016);
  const arm = group(g, 0, -0.01, 0.07);
  arm.rotation.x = Math.PI / 2 - 0.28;
  put(arm, turned([[0.04, -0.03], [0.047, 0.02], [0.056, 0.08], [0.059, 0.085], [0.054, 0.09]], 20), hide);
  put(arm, turned([[0.046, 0.07], [0.05, 0.09], [0.052, 0.2], [0.058, 0.3], [0.066, 0.6], [0.075, 1.15]], 20), cuff);
  bake(g);
  g.scale.setScalar(1.18);
  g.traverse(m => { m.castShadow = false; });
  return g;
}

// ---- the truck and the magpie who buys ----
function magpieModel() {
  const g = group(), black = plain(0x0d0f14, { roughness: 0.36 }), white = plain(0xe3e2dc, { roughness: 0.8 }), leg = plain(0x15161a, { roughness: 0.6 });
  // The body leans, from the tail up to the neck.
  const body = group(g, 0, 0.27, 0);
  body.rotation.x = 0.62;
  put(body, turned([[0, -0.2], [0.05, -0.16], [0.095, -0.07], [0.112, 0.02], [0.1, 0.1], [0.07, 0.17], [0, 0.22]], 22), black);
  put(body, BALL, white, [0, -0.02, 0.035], [0.099, 0.13, 0.092]);
  fix(body, BOX, black, [0, -0.36, -0.045], [0.062, 0.42, 0.012], [0.05, 0, 0]);
  fix(body, BOX, plain(0x123a34, { roughness: 0.25, metalness: 0.4 }), [0, -0.33, -0.054], [0.04, 0.36, 0.01], [0.05, 0, 0]);
  const head = group(g, 0, 0.47, 0.12);
  put(head, BALL, black, [0, 0, 0], [0.068, 0.066, 0.078]);
  put(head, SPIKE, black, [0, -0.012, 0.11], [0.021, 0.1, 0.021], [Math.PI / 2 + 0.08, 0, 0]);
  for (const x of [-1, 1]) {
    put(head, BALL, plain(0x050505, { roughness: 0.05 }), [x * 0.056, 0.014, 0.036], [0.012]);
    strut(g, leg, [x * 0.045, 0.2, 0.02], [x * 0.045, 0.01, 0.03], 0.007);
    for (const a of [-0.5, 0, 0.5]) strut(g, leg, [x * 0.045, 0.008, 0.03], [x * 0.045 + Math.sin(a) * 0.05, 0.004, 0.03 + Math.cos(a) * 0.05], 0.005);
  }
  const wings = [-1, 1].map(x => {
    const w = group(g, x * 0.09, 0.35, 0.04);
    put(w, BALL, plain(0x16305e, { roughness: 0.22, metalness: 0.45 }), [x * 0.012, -0.1, -0.075], [0.016, 0.06, 0.18], [-0.75, 0, 0]);
    put(w, BALL, white, [x * 0.016, -0.015, -0.01], [0.016, 0.035, 0.07], [-0.75, 0, 0]);
    return w;
  });
  bake(g);
  g.scale.setScalar(1.35);
  return { group: g, head, wings };
}
// A mudguard: part of a hoop, 1 wide.
const ARCH = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, Math.PI - 1.25, 2.5).rotateX(Math.PI / 2);
const PERCH = 2.62; // On top of the sign.
function truckModel() {
  const g = group(), body = worn(0x35566b), dark = worn(DARK), black = plain(0x17191b, { roughness: 0.6 });
  // The bed faces +z, where the player stands. The cab is on the right.
  for (const z of [-0.38, 0.38]) fix(g, BOX, dark, [0, 0.6, z], [3.5, 0.14, 0.09]);
  for (let i = 0; i < 6; i++) fix(g, BOX, timber(i % 2 ? 0x9c8b78 : 0x8d7d6b), [-0.6, 0.75, -0.7 + i * 0.28], [2.36, 0.05, 0.27]);
  fix(g, BOX, dark, [-0.6, 0.7, 0], [2.4, 0.06, 1.72]);
  for (const x of [-1.4, -0.6, 0.2]) fix(g, BOX, dark, [x, 0.66, 0], [0.07, 0.07, 1.6]);
  const side = (x, y, z, w, h, turned) => {
    fix(g, BOX, body, [x, y, z], turned ? [0.045, h, w] : [w, h, 0.045]);
    for (const e of [-1, 1]) fix(g, BOX, body, turned ? [x, y + e * h / 2, z] : [x, y + e * h / 2, z], turned ? [0.075, 0.04, w] : [w, 0.04, 0.075]);
    for (let i = 0; i < 5; i++) { const o = (i / 4 - 0.5) * (w - 0.08); fix(g, BOX, body, turned ? [x, y, z + o] : [x + o, y, z], turned ? [0.075, h, 0.05] : [0.05, h, 0.075]); }
  };
  side(-0.6, 1.02, -0.84, 2.4, 0.5);
  side(-1.79, 1.02, 0, 1.7, 0.5, true);
  side(0.58, 1.12, 0, 1.7, 0.7, true);
  side(-0.6, 0.87, 0.84, 2.4, 0.2);
  // The cab, seen from the side.
  put(g, slab([[0.68, 0.62], [0.68, 2.2], [0.76, 2.28], [1.46, 2.28], [1.56, 2.2], [1.84, 1.45], [1.95, 1.32], [1.97, 0.62]], 1.7, 0.045), body);
  for (const z of [-1, 1]) {
    put(g, slab([[0.86, 1.46], [0.86, 2.08], [1.44, 2.08], [1.67, 1.46]], 0.03, 0.008), glass(), [0, 0, z * 0.848]);
    fix(g, BOX, black, [1.25, 1.38, z * 0.856], [0.9, 0.02, 0.015]);
    for (const x of [0.78, 1.72]) fix(g, BOX, black, [x, 1.05, z * 0.853], [0.012, 0.78, 0.012]);
    fix(g, BOX, chrome(), [0.92, 1.28, z * 0.875], [0.13, 0.025, 0.025]);
    strut(g, black, [1.72, 1.5, z * 0.84], [1.8, 1.62, z * 1.02], 0.014);
    fix(g, BOX, black, [1.8, 1.72, z * 1.03], [0.05, 0.28, 0.15]);
    fix(g, ROD, chrome(), [1.985, 0.98, z * 0.6], [0.125, 0.05, 0.125], [0, 0, Math.PI / 2]);
    fix(g, ROD, lamp(0xf3efe0, 0.25), [2.008, 0.98, z * 0.6], [0.105, 0.03, 0.105], [0, 0, Math.PI / 2]);
    fix(g, BOX, lamp(0xd9780f, 0.3), [1.985, 0.98, z * 0.78], [0.03, 0.12, 0.07]);
  }
  put(g, slab([[-0.62, -0.31], [-0.62, 0.31], [0.62, 0.31], [0.62, -0.31]], 0.03, 0.008), glass(), [1.728, 1.79, 0], [1], [0, Math.PI / 2, 0]).rotation.set(0, Math.PI / 2, 0);
  g.children.at(-1).rotateX(-0.36);
  fix(g, BOX, black, [1.975, 0.98, 0], [0.03, 0.3, 0.86]);
  for (let i = 0; i < 5; i++) fix(g, BOX, steel(0x7f8387), [1.992, 0.86 + i * 0.06, 0], [0.02, 0.018, 0.84]);
  fix(g, BOX, steel(0x7f8387), [2.02, 0.6, 0], [0.12, 0.18, 1.74]);
  const plate = sign(['CR4 NNN'], 0.4, 0.1, '#d8d6cc', '#1a1a1a');
  plate.position.set(2.09, 0.6, 0);
  plate.rotation.y = Math.PI / 2;
  g.add(plate);
  for (const x of [-1.1, 1.3]) for (const z of [-0.74, 0.74]) {
    wheelAt(g, x, 0.42, z, 0.42, 0.26, [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], steel(0x9a9c9c));
    bolts(g, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * 0.09, 0.42 + Math.sin(i * 1.047) * 0.09, z + Math.sign(z) * -0.018]), 0.014);
    put(g, ARCH, plain(0x17191b, { roughness: 0.6, both: true }), [x, 0.42, z * 1.02], [0.5, 0.5, 0.3]);
  }
  fix(g, ROD, dark, [0.1, 0.5, 0.62], [0.17, 0.6, 0.17], [0, 0, Math.PI / 2]);
  const board = sign(['CASH', 'FOR CANS'], 2.1, 0.95, '#c8b98f', '#23211c');
  board.position.set(-0.6, 2.1, -0.8);
  g.add(board);
  fix(g, BOX, timber(0x8d7d6b), [-0.6, 2.1, -0.835], [2.16, 1.01, 0.04]);
  for (const x of [-1.5, 0.3]) fix(g, BOX, dark, [x, 1.6, -0.88], [0.05, 2, 0.05]);
  const bird = magpieModel();
  bird.group.position.set(-0.6, PERCH, -0.82);
  g.add(bird.group);
  bake(g);
  return { group: g, bird };
}

// ---- the helpers ----
// Each has move(t, beat): `t` in seconds, and `beat` from 0 to 1 over one crush, which lands at 0.
const down = beat => Math.max(0, Math.sin(beat * Math.PI)); // 0 on the ground, 1 at the top.
// Lifted slowly and then let go.
const drop = beat => (beat < 0.78 ? smooth(0, 0.62, beat) : 1 - ((beat - 0.78) / 0.22) ** 2);
const HELPER_MODELS = {
  // A small stamper on compressed air.
  raccoon() {
    const g = group(), frame = worn(0x2f5a45), dark = worn(DARK);
    fix(g, BOX, steel(0x8b8f93), [0, 0.012, 0], [0.5, 0.024, 0.5]);
    fix(g, BOX, frame, [0, 0.03, -0.42], [0.56, 0.06, 0.42]);
    fix(g, BOX, frame, [0, 0.62, -0.42], [0.18, 1.2, 0.2]);
    fix(g, BOX, frame, [0, 1.2, -0.2], [0.2, 0.16, 0.62]);
    for (const x of [-0.07, 0.07]) fix(g, BOX, frame, [x, 1.0, -0.28], [0.02, 0.3, 0.12], [0.75, 0, 0]);
    fix(g, ROD, steel(0xa9adb1), [0, 1.24, 0], [0.09, 0.46, 0.09]);
    for (const y of [1.02, 1.46]) fix(g, BOX, dark, [0, y, 0], [0.21, 0.04, 0.21]);
    for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) fix(g, ROD, chrome(), [x, 1.24, z], [0.008, 0.46, 0.008]);
    // The air tank beside it.
    fix(g, ROD, worn(RED), [0.52, 0.28, -0.4], [0.17, 0.62, 0.17], [Math.PI / 2, 0, 0]);
    for (const z of [-0.71, -0.09]) put(g, BALL, worn(RED), [0.52, 0.28, z], [0.17, 0.17, 0.07]);
    for (const z of [-0.6, -0.2]) fix(g, BOX, dark, [0.52, 0.06, z], [0.26, 0.12, 0.05]);
    gauge(g, [0.52, 0.52, -0.22], 0.05);
    hose(g, rubber(), [[0.52, 0.45, -0.4], [0.5, 0.95, -0.45], [0.25, 1.35, -0.25], [0.07, 1.44, -0.05]], 0.014);
    const ram = group(g);
    fix(ram, ROD, chrome(), [0, 0.52, 0], [0.028, 0.9, 0.028]);
    fix(ram, ROD, steel(0x9b9fa3), [0, 0.09, 0], [0.2, 0.05, 0.2]);
    return { group: bake(g), move: (t, beat) => { ram.position.y = down(beat) * 0.42; } };
  },
  // A blacksmith's power hammer.
  hammer() {
    const g = group(), iron = worn(0x39434b), dark = worn(DARK);
    fix(g, BOX, iron, [0, 0.12, -0.75], [0.95, 0.24, 1]);
    put(g, slab([[-1.2, 0.2], [-1.2, 1.9], [-0.95, 2.2], [0.75, 2.2], [0.85, 2.1], [0.85, 1.7], [0.7, 1.55], [-0.1, 1.5], [-0.42, 1.25], [-0.42, 0.5], [-0.25, 0.2]], 0.44, 0.05), iron, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
    fix(g, BOX, iron, [0, 1.85, 0.55], [0.5, 0.78, 0.44]);
    bolts(g, [-0.18, 0.18].flatMap(x => [1.55, 1.85, 2.15].map(y => [x, y, 0.775])), 0.028);
    fix(g, ROD, dark, [0, 2.3, 0.55], [0.2, 0.2, 0.2]);
    fix(g, BOX, worn(0x3c5a6e), [0, 0.5, -1.35], [0.5, 0.5, 0.4]);
    fix(g, BOX, steel(0x8b8f93), [0, 0.012, 0.55], [0.7, 0.024, 0.6]);
    const wheel = group(g, 0.3, 1.5, -0.85);
    put(wheel, RING, dark, [0, 0, 0], [0.42, 0.42, 0.8], [0, Math.PI / 2, 0]);
    fix(wheel, ROD, dark, [-0.02, 0, 0], [0.07, 0.18, 0.07], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 3; i++) fix(wheel, BOX, dark, [0, 0, 0], [0.05, 0.82, 0.07], [i * Math.PI / 3, 0, 0]);
    const ram = group(g, 0, 0, 0.55);
    fix(ram, BOX, steel(0xb1b5b8, 0.4), [0, 0.95, 0], [0.26, 1.3, 0.24]);
    fix(ram, BOX, steel(0x7d8185), [0, 0.18, 0], [0.62, 0.24, 0.5]);
    return { group: bake(g), move: (t, beat) => { ram.position.y = down(beat) * 0.62; wheel.rotation.x = t * 7; } };
  },
  // A hydraulic press with four posts.
  elephant() {
    const g = group(), frame = worn(0xa8791c), dark = worn(DARK);
    fix(g, BOX, frame, [0, 0.06, 0.5], [2.5, 0.12, 2]);
    fix(g, BOX, steel(0x85898c), [0, 0.125, 0.5], [1.9, 0.02, 1.4]);
    for (const x of [-1.05, 1.05]) for (const z of [-0.3, 1.3]) {
      fix(g, ROD, chrome(), [x, 1.6, z], [0.085, 3.1, 0.085]);
      for (const y of [0.16, 2.78, 3.36]) put(g, NUT, dark, [x, y, z], [0.16, 0.1, 0.16]);
    }
    fix(g, BOX, frame, [0, 3.05, 0.5], [2.5, 0.5, 2]);
    fix(g, ROD, frame, [0, 3.65, 0.5], [0.42, 0.75, 0.42]);
    fix(g, ROD, dark, [0, 4.04, 0.5], [0.46, 0.08, 0.46]);
    put(g, NUT, steel(0x85898c), [0, 4.12, 0.5], [0.12, 0.1, 0.12]);
    // The pump behind it.
    fix(g, BOX, worn(0x39434b), [0, 0.7, -1.2], [1.5, 1.2, 0.8]);
    fix(g, ROD, worn(0x3c5a6e), [-0.2, 1.52, -1.2], [0.24, 0.7, 0.24], [0, 0, Math.PI / 2]);
    gauge(g, [0.5, 1.1, -0.79], 0.11);
    hose(g, rubber(), [[0.45, 1.3, -1.2], [0.6, 2.2, -1], [0.7, 3.3, -0.7], [0.4, 3.8, 0.2]], 0.045);
    const plate = group(g, 0, 0, 0.5);
    fix(plate, ROD, chrome(), [0, 1.65, 0], [0.24, 2.4, 0.24]);
    fix(plate, BOX, hazard(), [0, 0.42, 0], [2.4, 0.26, 1.86]);
    fix(plate, BOX, steel(0x9b9fa3), [0, 0.24, 0], [1.9, 0.12, 1.4]);
    for (const x of [-1.05, 1.05]) for (const z of [-0.8, 0.8]) fix(plate, ROD, dark, [x, 0.42, z], [0.15, 0.36, 0.15]);
    return { group: bake(g), move: (t, beat) => { plate.position.y = drop(beat) * 1.5; } };
  },
  roller() {
    const g = group(), b = group(g), dark = worn(DARK), body = worn(0xa8791c), black = plain(0x17191b, { roughness: 0.6 });
    const drum = group(b, 0, 0.7, 1.2);
    fix(drum, ROD, steel(0x9da1a4, 0.55), [0, 0, 0], [0.7, 1.7, 0.7], [0, 0, Math.PI / 2]);
    for (const x of [-0.852, 0.852]) {
      fix(drum, ROD, body, [x, 0, 0], [0.55, 0.012, 0.55], [0, 0, Math.PI / 2]);
      bolts(drum, Array.from({ length: 8 }, (_, i) => [x * 1.008, Math.cos(i * 0.785) * 0.4, Math.sin(i * 0.785) * 0.4]), 0.035, [0, 0, Math.PI / 2]);
    }
    put(b, slab([[-1.5, 0.75], [-1.5, 1.45], [-0.95, 1.5], [-0.8, 1.15], [0.1, 1.15], [0.2, 1.4], [0.42, 1.4], [0.45, 0.75]], 1.15, 0.05), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
    for (const x of [-1, 1]) {
      fix(b, BOX, body, [x * 0.93, 0.82, 0.78], [0.09, 0.22, 1.1]);
      fix(b, BOX, body, [x * 0.76, 0.95, 0.3], [0.4, 0.3, 0.16]);
      wheelAt(b, x * 0.72, 0.65, -1.05, 0.65, 0.42, [0, 0, -x * Math.PI / 2], body);
      for (const z of [0.2, -1.35]) fix(b, BOX, dark, [x * 0.52, 2, z], [0.06, 1.35, 0.06]);
      fix(b, ROD, lamp(0xf3efe0, 0.3), [x * 0.42, 1.28, 0.46], [0.08, 0.03, 0.08], [Math.PI / 2, 0, 0]);
    }
    fix(b, BOX, body, [0, 2.68, -0.58], [1.25, 0.08, 1.8]);
    fix(b, ROD, lamp(0xff8a1c, 1.4), [0.4, 2.8, -0.2], [0.06, 0.14, 0.06]);
    fix(b, BOX, black, [0, 1.3, -0.68], [0.5, 0.12, 0.46]);
    fix(b, BOX, black, [0, 1.62, -0.92], [0.5, 0.55, 0.1], [-0.12, 0, 0]);
    strut(b, dark, [0, 1.35, 0.25], [0, 1.72, 0.02], 0.025);
    put(b, RING, black, [0, 1.73, 0.01], [0.17, 0.17, 0.16], [-1, 0, 0]);
    strut(b, dark, [0.4, 1.4, 0.32], [0.4, 2.1, 0.32], 0.035);
    return { group: bake(g), move: t => { b.position.z = Math.sin(t * 0.8) * 2.2; drum.rotation.x = Math.sin(t * 0.8) * 3.1; } };
  },
  // An excavator that pats cans flat with its bucket.
  dinosaur() {
    const g = group(), body = worn(0xa8791c), dark = worn(DARK), track = rubber(0x232323), far = -3.6;
    for (const x of [-1.05, 1.05]) {
      put(g, slab([[-1.55, 0], [-1.9, 0.3], [-1.75, 0.72], [-1.4, 0.88], [1.4, 0.88], [1.75, 0.72], [1.9, 0.3], [1.55, 0]], 0.56, 0.03), track, [x, 0, far], [1], [0, Math.PI / 2, 0]);
      for (let i = 0; i < 15; i++) for (const y of [0.01, 0.89]) fix(g, BOX, dark, [x, y, far - 1.5 + i * 0.214], [0.6, 0.05, 0.1]);
      for (let i = 0; i < 5; i++) fix(g, ROD, dark, [x, 0.42, far - 1.4 + i * 0.7], [0.27, 0.62, 0.27], [0, 0, Math.PI / 2]);
    }
    fix(g, ROD, dark, [0, 1, far], [0.75, 0.3, 0.75]);
    fix(g, BOX, body, [0, 1.3, far - 0.2], [2.5, 0.3, 3]);
    put(g, slab([[-1.7, 0], [-1.85, 0.3], [-1.8, 1.05], [-1.5, 1.2], [-0.2, 1.2], [-0.1, 0]], 2.4, 0.06), body, [0, 1.45, far], [1], [0, -Math.PI / 2, 0]);
    for (let i = 0; i < 6; i++) fix(g, BOX, dark, [1.21, 1.75 + i * 0.1, far - 1.1], [0.03, 0.04, 0.8]);
    put(g, slab([[-0.1, 0], [-0.1, 1.6], [0.0, 1.68], [0.85, 1.68], [1.1, 0.9], [1.1, 0]], 0.95, 0.05), body, [-0.72, 1.45, far], [1], [0, -Math.PI / 2, 0]);
    put(g, slab([[0.02, 0.75], [0.02, 1.55], [0.8, 1.55], [0.98, 0.9], [0.98, 0.75]], 0.98, 0.01), glass(), [-0.72, 1.45, far], [1], [0, -Math.PI / 2, 0]);
    const front = fix(g, BOX, glass(), [-0.72, 2.72, far + 1.0], [0.8, 0.75, 0.03]);
    front.rotation.x = -0.31;
    fix(g, ROD, dark, [0.7, 2.85, far - 1.2], [0.07, 0.5, 0.07]);
    // The arm swings as one piece about its foot.
    const arm = group(g, 0.25, 1.9, far + 0.9), outline = [[0, -0.2], [-0.15, 0.1], [0.9, 1.75], [1.35, 2.05], [2.35, 1.95], [2.4, 1.7], [1.5, 1.6], [0.35, -0.1]];
    put(arm, slab(outline, 0.34, 0.04), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
    put(arm, slab([[2.05, 2.25], [2.45, 2.2], [3.3, -0.35], [3.05, -0.45], [2.1, 1.6]], 0.26, 0.03), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
    for (const x of [-0.22, 0.22]) {
      strut(arm, dark, [x, -0.15, 0.55], [x, 0.75, 1], 0.075);
      strut(arm, chrome(), [x, 0.75, 1], [x, 1.45, 1.35], 0.045);
    }
    strut(arm, dark, [0, 1.95, 0.9], [0, 2.3, 1.6], 0.08);
    strut(arm, chrome(), [0, 2.3, 1.6], [0, 2.35, 2.1], 0.048);
    put(arm, slab([[2.35, -1.72], [2.3, -1.3], [2.65, -0.45], [3.4, -0.4], [3.95, -1.1], [4.05, -1.72]], 2.1, 0.05), worn(0x3a3b3c), [-0.25, 0, 0], [1], [0, -Math.PI / 2, 0]);
    for (let i = 0; i < 5; i++) fix(arm, BOX, steel(0x85898c), [-1.15 + i * 0.45, -1.66, 4.08], [0.14, 0.09, 0.26]);
    return { group: bake(g), move: (t, beat) => { arm.rotation.x = -drop(beat) * 0.62; } };
  },
  // A block of steel that falls down a tower.
  robot() {
    const g = group(), iron = rusty(0xd8c4b4), dark = worn(DARK), high = 14;
    fix(g, BOX, stone(), [0, 0.1, 0.6], [6.4, 0.2, 5]);
    fix(g, BOX, steel(0x85898c), [0, 0.21, 0.6], [4.8, 0.03, 3.4]);
    for (const x of [-2.8, 2.8]) for (const z of [-1, 2.2]) {
      fix(g, BOX, iron, [x, high / 2, z], [0.26, high, 0.26]);
      fix(g, BOX, stone(), [x, 0.35, z], [0.8, 0.5, 0.8]);
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.4 + i * 2.7;
      for (const x of [-2.8, 2.8]) { strut(g, iron, [x, y, -1], [x, y + 2.7, 2.2], 0.06); strut(g, iron, [x, y, 2.2], [x, y + 2.7, -1], 0.06); fix(g, BOX, iron, [x, y + 2.7, 0.6], [0.16, 0.16, 3.2]); }
      strut(g, iron, [-2.8, y, -1], [2.8, y + 2.7, -1], 0.06);
      strut(g, iron, [2.8, y, -1], [-2.8, y + 2.7, -1], 0.06);
    }
    for (const z of [-1, 2.2]) fix(g, BOX, worn(0xa8791c), [0, high, z], [6.1, 0.5, 0.3]);
    for (const x of [-1.2, 1.2]) fix(g, BOX, worn(0xa8791c), [x, high + 0.3, 0.6], [0.3, 0.4, 3.8]);
    fix(g, ROD, dark, [0, high + 0.75, 0.6], [0.55, 2, 0.55], [0, 0, Math.PI / 2]);
    fix(g, BOX, worn(0x39434b), [2, high + 0.8, 0.6], [1, 1, 1.2]);
    for (const x of [-2.8, 2.8]) fix(g, ROD, lamp(0xff3a1c, 1.6), [x, high + 0.4, 2.2], [0.1, 0.2, 0.1]);
    const block = group(g, 0, 0, 0.6), cable = group(g, 0, 0, 0.6);
    fix(block, BOX, worn(0x4a4d52), [0, 2.1, 0], [4.7, 3, 2.7]);
    fix(block, BOX, hazard(), [0, 0.75, 0], [4.76, 0.5, 2.76]);
    fix(block, BOX, steel(0x85898c), [0, 0.35, 0], [4.5, 0.32, 2.6]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) fix(block, BOX, dark, [x * 2.45, 3, z * 1], [0.3, 0.7, 0.4]);
    const words = sign(['40 TONNES'], 2.8, 0.8, '#4a4d52', '#d3d0c4');
    words.position.set(0, 2.3, 1.365);
    block.add(words);
    for (const x of [-0.35, 0.35]) fix(cable, ROD, steel(0x5d6164), [x, 0.5, 0], [0.045, 1, 0.045]);
    return { group: bake(g), move: (t, beat) => { block.position.y = drop(beat) * 7; const from = block.position.y + 3.6; cable.position.y = from; cable.scale.y = high + 0.4 - from; } };
  },
  moon() {
    const g = group(), b = group(g);
    put(b, new THREE.SphereGeometry(9, 64, 40), moonSkin(), [0, 9, 0], [1], [0.2, -1.2, 0]);
    fix(b, ROD, worn(DARK), [0, 18.1, 0], [1.5, 0.6, 1.5]);
    put(b, RING, steel(0x7d8185), [0, 19.4, 0], [1.1, 1.1, 1.8]);
    fix(b, ROD, steel(0x5d6164), [0, 80, 0], [0.28, 120, 0.28]);
    return { group: g, move: (t, beat) => { b.position.y = down(beat) * 15; b.rotation.y = Math.sin(t * 0.4) * 0.3; } };
  },
};
const moonSkin = once(() => {
  const { fraction } = dice(5), w = 1024, h = 512, pits = [];
  for (let i = 0; i < 300; i++) pits.push({ x: fraction() * w, y: 30 + fraction() * (h - 60), r: 2 + fraction() ** 6 * 46 });
  const seas = (c, tone) => { for (let i = 0; i < 26; i++) { const x = 250 + fraction() * 420, y = 110 + fraction() * 230, r = 24 + fraction() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, tone); g.addColorStop(1, 'rgba(70,70,74,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } };
  const base = (c, low, more) => { const image = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = low + (BROAD[(y % GRAIN) * GRAIN + x % GRAIN] * 0.6 + FINE[(y % GRAIN) * GRAIN + x % GRAIN] * 0.4) * more; image.data.set([v, v * 0.985, v * 0.95, 255], (y * w + x) * 4); } c.putImageData(image, 0, 0); };
  const ring = (c, p, dark, light) => {
    const wide = p.r / Math.max(0.3, Math.sin(p.y / h * Math.PI)) / p.r;
    for (const ox of [-w, 0, w]) {
      if (p.x + ox < -80 || p.x + ox > w + 80) continue;
      c.save();
      c.translate(p.x + ox, p.y);
      c.scale(wide, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, p.r * 1.5);
      for (const [k, v] of [[0, dark], [0.35, dark], [0.66, light], [1, 'rgba(150,150,146,0)']]) g.addColorStop(k, v);
      c.fillStyle = g;
      c.fillRect(-p.r * 1.5, -p.r * 1.5, p.r * 3, p.r * 3);
      c.restore();
    }
  };
  return standard({
    roughness: 1, bumpScale: 4, emissive: 0x24241f,
    map: canvasTexture(w, h, c => { base(c, 132, 84); seas(c, 'rgba(70,70,74,.5)'); pits.forEach(p => ring(c, p, 'rgba(96,95,92,.35)', 'rgba(214,212,204,.22)')); }),
    bumpMap: canvasTexture(w, h, c => { base(c, 110, 50); pits.forEach(p => ring(c, p, 'rgba(50,50,50,.6)', 'rgba(225,225,225,.5)')); }, { data: true }),
  });
});
// Where they stand, seconds for one crush, how wide the cans under them lie, and where friends of the same kind go.
const HELPER_SPOTS = {
  raccoon: { at: [-5.6, 0, -8.4], beat: 0.9, wide: 0.5, more: [[-7, 0, -7.8], [-6.7, 0, -9.7]] },
  hammer: { at: [5.4, 0, -9], beat: 0.8, wide: 0.6, front: 0.55, more: [[6.9, 0, -8.6], [8.4, 0, -8.2]] },
  elephant: { at: [-10, 0, -13], beat: 1.6, wide: 1.3, front: 0.5, more: [[-13.8, 0, -12], [-6.4, 0, -15]] },
  roller: { at: [9.5, 0, -14], beat: 1, wide: 2.4, front: 1, more: [[13, 0, -13], [6.4, 0, -16]] },
  dinosaur: { at: [-16.5, 0, -21], beat: 1.9, wide: 2, front: 0.5, more: [[-24, 0, -19], [-9.5, 0, -23]] },
  robot: { at: [18, 0, -27], beat: 2.6, wide: 3.5, front: 0.6, more: [[29, 0, -25], [8, 0, -30]] },
  moon: { at: [0, 24, -62], beat: 3.6, wide: 0, more: [] },
};

// ---- things that sound like cans but are not ----
// Each is about half a metre high, and looks like something found in a junk shop.
// A stuffed bird on a wooden foot. `lean` is how far forward it bends.
function stuffed(g, { coat, belly, beak, legs, long = [0.022, 0.09], lean = 0.6, neck = 0, tail = 0.26, size = 1 }) {
  const b = group(g, 0, 0.05, 0), feathers = plain(coat, { roughness: 0.75 }), under = plain(belly, { roughness: 0.85 }), dark = plain(0x15171b, { roughness: 0.7 });
  fix(g, ROD, timber(0x6b4a33), [0, 0.02, 0], [0.15, 0.04, 0.13]);
  b.scale.setScalar(size);
  const body = group(b, 0, 0.2, -0.02);
  body.rotation.x = lean;
  put(body, turned([[0, -0.17], [0.045, -0.13], [0.084, -0.06], [0.1, 0.01], [0.09, 0.08], [0.062, 0.14], [0, 0.18]], 24), feathers);
  put(body, BALL, under, [0, 0.0, 0.028], [0.085, 0.12, 0.08]);
  fix(body, BOX, feathers, [0, -0.13 - tail / 2, -0.035], [0.055, tail, 0.012]);
  const top = [0, 0.33 + neck, 0.1 + neck * 0.35];
  if (neck) hose(b, feathers, [[0, 0.24, 0.08], [0, 0.3, 0.15], [0, 0.34 + neck * 0.5, 0.1], top], 0.032);
  else put(b, BALL, feathers, [0, 0.3, 0.075], [0.066, 0.08, 0.07]);
  put(b, BALL, feathers, top, [0.056, 0.055, 0.066]);
  put(b, SPIKE, plain(beak, { roughness: 0.4 }), [0, top[1] - 0.008, top[2] + 0.05 + long[1] / 2], [long[0], long[1], long[0] * 1.2], [Math.PI / 2 + 0.1, 0, 0]);
  for (const x of [-1, 1]) {
    put(b, BALL, plain(0x050505, { roughness: 0.05 }), [x * 0.049, top[1] + 0.013, top[2] + 0.025], [0.009]);
    put(b, BALL, feathers, [x * 0.088, 0.2, -0.05], [0.018, 0.055, 0.14], [-0.95 + lean * 0.4, 0, 0]);
    put(b, BALL, dark, [x * 0.092, 0.15, -0.11], [0.013, 0.03, 0.1], [-0.95 + lean * 0.4, 0, 0]);
    strut(b, plain(legs, { roughness: 0.6 }), [x * 0.035, 0.12, 0], [x * 0.035, -0.01, 0.01], 0.006);
    for (const a of [-0.5, 0, 0.5]) strut(b, plain(legs, { roughness: 0.6 }), [x * 0.035, -0.006, 0.01], [x * 0.035 + Math.sin(a) * 0.04, -0.008, 0.01 + Math.cos(a) * 0.04], 0.005);
  }
  return { b, top };
}
const FIND_MODELS = {
  candle(g) {
    const wax = plain(0xe4d9bd, { roughness: 0.55 });
    put(g, turned([[0, 0.01], [0.17, 0.01], [0.21, 0.045], [0.2, 0.05], [0.16, 0.025], [0, 0.025]]), steel(0xa38a55), [0, 0, 0]);
    put(g, RING, steel(0xa38a55), [0.23, 0.05, 0], [0.04, 0.04, 0.05]);
    put(g, turned([[0, 0.02], [0.095, 0.02], [0.082, 0.05], [0.076, 0.1], [0.074, 0.36], [0.062, 0.375], [0.05, 0.355], [0, 0.35]]), wax, [0, 0, 0]);
    for (const [a, y] of [[0.4, 0.27], [2.1, 0.2], [3.9, 0.3]]) put(g, BALL, wax, [Math.cos(a) * 0.073, y, Math.sin(a) * 0.073], [0.012, 0.07, 0.012]);
    fix(g, ROD, plain(0x1a1614), [0, 0.38, 0], [0.004, 0.06, 0.004]);
    put(g, turned([[0, 0], [0.018, 0.02], [0.02, 0.04], [0.01, 0.08], [0, 0.11]], 12), lamp(0xffb45a, 2.2), [0, 0.39, 0]);
  },
  candy(g) {
    const path = new THREE.CatmullRomCurve3([[0, 0.02, 0], [0, 0.2, 0], [0, 0.4, 0], [0.025, 0.48, 0], [0.09, 0.52, 0], [0.155, 0.48, 0], [0.17, 0.41, 0]].map(p => new THREE.Vector3(...p)));
    const skin = material('candy', () => standard({ roughness: 0.18, map: canvasTexture(256, 64, c => {
      c.fillStyle = '#ece6da';
      c.fillRect(0, 0, 256, 64);
      for (let i = -1; i < 9; i++) for (const [o, w, color] of [[0, 15, '#a3161a'], [21, 3, '#a3161a']]) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(i * 32 + o, 0);
        c.lineTo(i * 32 + o + w, 0);
        c.lineTo(i * 32 + o + w + 32, 64);
        c.lineTo(i * 32 + o + 32, 64);
        c.fill();
      }
    }) }));
    put(g, new THREE.TubeGeometry(path, 50, 0.036, 16), skin);
    for (const p of [[0, 0.02, 0], [0.17, 0.41, 0]]) put(g, BALL, plain(0xece6da, { roughness: 0.18 }), p, [0.036, 0.012, 0.036]);
  },
  canary(g) { stuffed(g, { coat: 0xc99a1c, belly: 0xd8b548, beak: 0xb98a6a, legs: 0x9a7058, long: [0.016, 0.05], tail: 0.2, size: 1.2 }); },
  cannon(g) {
    const iron = worn(0x33363a), gun = group(g, 0, 0.27, 0);
    gun.rotation.x = Math.PI / 2 - 0.22;
    put(gun, turned([[0, -0.3], [0.03, -0.29], [0.03, -0.25], [0.1, -0.23], [0.1, -0.19], [0.088, -0.18], [0.082, 0], [0.09, 0.005], [0.09, 0.025], [0.074, 0.03], [0.062, 0.26], [0.078, 0.29], [0.078, 0.32], [0.04, 0.325], [0.038, 0.2], [0, 0.2]]), iron);
    fix(g, ROD, iron, [0, 0.21, 0.02], [0.018, 0.36, 0.018], [0, 0, Math.PI / 2]);
    for (const x of [-0.06, 0.06]) strut(g, timber(0x7d5f45), [x, 0.22, 0.05], [x * 0.6, 0.03, -0.36], 0.024);
    for (const x of [-0.16, 0.16]) {
      put(g, RING, timber(0x7d5f45), [x, 0.19, 0.02], [0.165, 0.165, 0.2], [0, Math.PI / 2, 0]);
      fix(g, ROD, iron, [x, 0.19, 0.02], [0.03, 0.05, 0.03], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 5; i++) fix(g, ROD, timber(0x7d5f45), [x, 0.19, 0.02], [0.009, 0.32, 0.009], [i * Math.PI / 5, 0, 0]);
    }
  },
  cantaloupe(g) {
    const rind = material('rind', () => {
      const lines = (c, back, ink) => {
        const { fraction } = dice(9);
        c.fillStyle = back;
        c.fillRect(0, 0, 512, 256);
        c.strokeStyle = ink;
        for (let i = 0; i < 1500; i++) {
          let x = fraction() * 512, y = fraction() * 256;
          c.lineWidth = 1 + fraction() * 1.8;
          c.beginPath();
          c.moveTo(x, y);
          for (let k = 0; k < 4; k++) c.lineTo(x += (fraction() - 0.5) * 17, y += (fraction() - 0.5) * 15);
          c.stroke();
        }
        c.strokeStyle = 'rgba(70,85,45,.5)';
        c.lineWidth = 5;
        for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 57, 0); c.lineTo(i * 57, 256); c.stroke(); }
      };
      return standard({ roughness: 0.9, bumpScale: 2, map: canvasTexture(512, 256, c => lines(c, '#a08a55', '#cdbf97')), bumpMap: canvasTexture(512, 256, c => lines(c, '#555', '#ddd'), { data: true }) });
    });
    put(g, new THREE.SphereGeometry(1, 36, 24), rind, [0, 0.215, 0], [0.235, 0.215, 0.235], [0.12, 0, 0.1]);
    strut(g, timber(0x6f7350), [0.02, 0.42, 0.02], [0.05, 0.48, 0.03], 0.014);
  },
  toucan(g) {
    const { b, top } = stuffed(g, { coat: 0x101216, belly: 0x15171b, beak: 0xc06a17, legs: 0x4a5a66, long: [0.036, 0.23], lean: 0.45, size: 1.1 });
    put(b, BALL, plain(0xddd8c6, { roughness: 0.85 }), [0, top[1] - 0.05, top[2] + 0.014], [0.05, 0.07, 0.055]);
    put(b, BALL, plain(0x111111, { roughness: 0.4 }), [0, top[1] - 0.03, top[2] + 0.25], [0.012, 0.014, 0.03]);
  },
  canoe(g) {
    // Ribs from end to end, each a half round.
    const shape = new THREE.PlaneGeometry(1, 1, 36, 14), p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, a = p.getY(i) * Math.PI, k = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6));
      p.setXYZ(i, u * 0.42 * (1 - Math.abs(Math.cos(a)) * 0.05), 0.2 + Math.abs(u) ** 4 * 0.07 - Math.cos(a) * (0.05 + k * 0.09), Math.sin(a) * 0.115 * k);
    }
    shape.computeVertexNormals();
    put(g, shape, material('hull', () => { const m = timber(0x9a6a44).clone(); m.side = THREE.DoubleSide; m.roughness = 0.45; return m; }));
    for (const x of [-0.17, 0.17]) fix(g, BOX, timber(0xb79a6c), [x, 0.19, 0], [0.05, 0.012, 0.19]);
    for (const x of [-0.2, 0.2]) fix(g, BOX, timber(0x6b4a33), [x, 0.045, 0], [0.03, 0.09, 0.16]);
    strut(g, timber(0xb79a6c), [-0.3, 0.2, 0.05], [0.24, 0.27, -0.04], 0.009);
    fix(g, BOX, timber(0xb79a6c), [0.29, 0.277, -0.05], [0.14, 0.055, 0.01], [0, 0.16, 0.13]);
  },
  pelican(g) {
    const { b, top } = stuffed(g, { coat: 0xd9d6cc, belly: 0xe2dfd6, beak: 0xb98a3c, legs: 0x8a6a3a, long: [0.02, 0.28], lean: 0.85, neck: 0.09, tail: 0.1, size: 1.02 });
    put(b, BALL, plain(0xc29a55, { roughness: 0.5 }), [0, top[1] - 0.045, top[2] + 0.13], [0.022, 0.04, 0.1], [0.12, 0, 0]);
  },
  candelabra(g) {
    const wax = plain(0xe4d9bd, { roughness: 0.55 }), flame = turned([[0, 0], [0.011, 0.012], [0.012, 0.025], [0.006, 0.05], [0, 0.068]], 10);
    put(g, turned([[0, 0], [0.14, 0], [0.14, 0.015], [0.09, 0.03], [0.03, 0.06], [0.018, 0.1], [0.03, 0.13], [0.018, 0.16], [0.014, 0.26], [0.028, 0.29], [0.014, 0.32], [0.014, 0.37], [0, 0.37]]), GOLD);
    for (const s of [-1, 1]) hose(g, GOLD, [[0, 0.24, 0], [s * 0.08, 0.19, 0], [s * 0.17, 0.2, 0], [s * 0.21, 0.29, 0]], 0.011);
    for (const x of [-0.21, 0, 0.21]) {
      const y = x ? 0.29 : 0.37;
      put(g, turned([[0, 0], [0.02, 0], [0.05, 0.02], [0.046, 0.022], [0.024, 0.012], [0.024, 0.04], [0, 0.04]], 18), GOLD, [x, y, 0]);
      fix(g, ROD, wax, [x, y + 0.09, 0], [0.016, 0.13, 0.016]);
      put(g, flame, lamp(0xffb45a, 2.2), [x, y + 0.158, 0]);
    }
  },
  // A bronze figure, one leg in the air.
  cancan(g) {
    const bronze = steel(0x8a5f38, 0.6);
    fix(g, ROD, stone(0x4a4a4a), [0, 0.025, 0], [0.13, 0.05, 0.13]);
    const skirt = turned([[0.1, 0.17], [0.15, 0.165], [0.19, 0.2], [0.13, 0.25], [0.07, 0.3], [0.036, 0.335], [0.04, 0.37], [0.047, 0.41], [0.03, 0.435], [0.014, 0.445], [0.013, 0.465], [0, 0.465]], 48), p = skirt.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(Math.atan2(z, x) * 12) * 0.11 * smooth(0.3, 0.2, y); p.setXYZ(i, x * k, y + (z > 0 ? z * smooth(0.32, 0.2, y) * 0.5 : 0), z * k); }
    skirt.computeVertexNormals();
    const both = material('bronze', () => { const m = bronze.clone(); m.side = THREE.DoubleSide; return m; });
    put(g, skirt, both);
    put(g, BALL, bronze, [0, 0.495, 0.004], [0.028, 0.035, 0.031]);
    put(g, BALL, bronze, [0, 0.525, -0.014], [0.024, 0.02, 0.024]);
    strut(g, bronze, [-0.03, 0.22, 0], [-0.03, 0.06, 0], 0.014);
    put(g, BALL, bronze, [-0.03, 0.058, 0.016], [0.013, 0.01, 0.032]);
    strut(g, bronze, [0.03, 0.27, 0.05], [0.05, 0.37, 0.19], 0.018);
    strut(g, bronze, [0.05, 0.37, 0.19], [0.06, 0.5, 0.25], 0.013);
    put(g, BALL, bronze, [0.061, 0.525, 0.257], [0.012, 0.032, 0.014]);
    for (const s of [-1, 1]) { strut(g, bronze, [s * 0.044, 0.41, 0], [s * 0.115, 0.35, 0.02], 0.011); strut(g, bronze, [s * 0.115, 0.35, 0.02], [s * 0.125, 0.27, 0.075], 0.009); }
  },
};
const findModel = id => {
  const g = group();
  FIND_MODELS[id](g);
  return bake(g);
};

// ---- what the mountain hides ----
function machineModel() {
  const g = group(), red = plain(0x8d1f1b, { roughness: 0.38 }), dark = plain(0x17191b, { roughness: 0.5 });
  const box = (m, at, size) => fix(g, BOX, m, at, size);
  box(red, [0, 23, 0], [28, 46, 18]);
  box(plain(DARK, { roughness: 0.6 }), [0, 1, 0], [29, 2, 19]);
  box(dark, [-4, 27, 9], [18, 25, 0.5]);
  for (const [x, y, w, h] of [[-4, 39.6, 19, 0.7], [-4, 14.4, 19, 0.7], [-13.3, 27, 0.7, 25.6], [5.3, 27, 0.7, 25.6]]) box(steel(), [x, y, 9.5], [w, h, 1]);
  for (let y = 0; y < 4; y++) {
    box(steel(0x85898c), [-4, 17 + y * 6, 9.9], [17.6, 0.35, 1.4]);
    box(lamp(0xfff2d8, 1.1), [-4, 22.4 + y * 5.75, 9.4], [17, 0.2, 0.3]);
    for (let x = 0; x < 5; x++) g.add(pose(oneCan(x + y * 3), [-10.6 + x * 3.3, 19.4 + y * 6, 10.1], [4.3], [0, 4.7, 0]));
  }
  const name = sign(['ENDLESS FIZZ'], 24, 5.4, '#d8d2bf', '#8d1f1b');
  name.position.set(0, 42.8, 9.1);
  g.add(name);
  box(plain(DARK, { roughness: 0.6 }), [9.8, 27, 9.1], [6, 24, 0.5]);
  for (let i = 0; i < 4; i++) box(plain(INKS[i]), [9.8, 35 - i * 4, 9.5], [4, 2.4, 0.6]);
  box(steel(), [9.8, 14.6, 9.3], [3, 0.4, 0.5]);
  box(dark, [0, 8, 8.8], [20, 7, 0.8]);
  box(steel(), [0, 4.2, 10], [22, 0.6, 3]);
  bake(g);
  const stuck = put(g, BALL, lamp(0xff2a1c, 1.6), [9.8, 18.4, 9.4], [1.6, 1.6, 0.8]);
  return { group: g, stuck };
}

// ---- pictures for the shop ----
const PICTURES = {
  press: level => pressModel(level).group,
  carry: level => {
    if (level) return carryModel(level).group;
    const g = group();
    g.add(pose(handModel(-1), [-0.12, 0, 0]), pose(handModel(1), [0.12, 0, 0]));
    return g;
  },
  speed() {
    // An oil can with a long spout.
    const g = group(), tin = worn(0x8d2a22);
    put(g, turned([[0, 0], [0.29, 0], [0.31, 0.02], [0.31, 0.05], [0.295, 0.07], [0.295, 0.3], [0.31, 0.32], [0.3, 0.35], [0.2, 0.44], [0.1, 0.5], [0.075, 0.52], [0.075, 0.58], [0, 0.58]], 36), tin);
    strut(g, steel(), [0, 0.56, 0], [0.12, 0.72, 0], 0.03);
    put(g, turned([[0.03, 0], [0.012, 0.62], [0.009, 0.62], [0, 0.6]], 16), steel(), [0.12, 0.72, 0], [1], [0, 0, -0.75]);
    hose(g, tin, [[-0.29, 0.28, 0], [-0.45, 0.34, 0], [-0.44, 0.52, 0], [-0.24, 0.53, 0], [-0.07, 0.53, 0]], 0.02);
    put(g, BALL, plain(0x2a1c0a, { roughness: 0.06 }), [0.555, 1.06, 0], [0.024, 0.034, 0.024]);
    return g;
  },
  shoes() {
    // Work boots, laced up.
    const g = group(), hide = plain(0x6b4a2f, { roughness: 0.72 }), sole = rubber();
    const round = (points, n) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getSpacedPoints(n).slice(0, n).map(p => [p.x, p.y]);
    const outline = round([[-0.25, 0.07], [-0.27, 0.22], [-0.23, 0.4], [-0.24, 0.6], [-0.1, 0.62], [0.02, 0.6], [0.03, 0.42], [0.09, 0.31], [0.22, 0.25], [0.33, 0.19], [0.35, 0.1], [0.28, 0.06], [0, 0.06]], 60);
    for (const x of [-0.17, 0.17]) {
      put(g, slab(outline, 0.24, 0.07), hide, [x, 0, 0], [1], [0, -Math.PI / 2, 0]);
      put(g, slab(round([[-0.3, 0.02], [-0.3, 0.07], [0, 0.075], [0.37, 0.075], [0.4, 0.05], [0.36, 0.01], [0.05, 0.0], [-0.02, 0.03], [-0.1, 0]], 40), 0.25, 0.02), sole, [x, 0, 0], [1], [0, -Math.PI / 2, 0]);
      put(g, RING, plain(0x4d3421, { roughness: 0.8 }), [x, 0.655, -0.11], [0.095, 0.115, 0.16], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) { const k = i / 5, y = 0.37 + k * 0.26, z = 0.145 - k * 0.055; strut(g, plain(0xc2a878), [x - 0.05, y, z], [x + 0.05, y + (i % 2 ? 0.018 : -0.018), z], 0.008); }
    }
    return g;
  },
  shine() {
    const g = group();
    g.add(pose(oneCan(1), [0, 0.5, 0], [1], [0.15, 0, -0.2]));
    return g;
  },
  lucky() {
    const g = group();
    put(g, new THREE.TorusGeometry(0.35, 0.12, 10, 20, Math.PI), plain(RED), [0, 0.45, 0]);
    for (const x of [-0.35, 0.35]) fix(g, ROD, plain(RED), [x, 0.35, 0], [0.12, 0.22, 0.12]), fix(g, ROD, steel(), [x, 0.17, 0], [0.125, 0.16, 0.125]);
    g.add(pose(oneCan(0, GOLD), [0, 0.2, 0], [0.4], [0, 0, 0.5]));
    return g;
  },
  chute() {
    const g = group();
    fix(g, BOX, steel(), [0, 0.5, 0], [0.5, 0.05, 1.4], [0.6, 0, 0]);
    for (const x of [-0.27, 0.27]) fix(g, BOX, worn(YELLOW), [x, 0.56, 0], [0.05, 0.16, 1.4], [0.6, 0, 0]);
    for (const z of [-0.4, 0.2]) g.add(pose(oneCan(z > 0 ? 0 : 2), [0, 0.6 - z * 0.66, z], [0.4, 0.07, 0.4], [0.6, 0, 0]));
    return g;
  },
  motor() {
    const g = pressModel(1).motor;
    g.position.set(0, 0.3, 0);
    return g;
  },
  belt() {
    const g = group();
    fix(g, BOX, worn(DARK), [0, 0.5, 0], [1.7, 0.08, 0.5]);
    for (const x of [-0.85, 0, 0.85]) fix(g, ROD, steel(), [x, 0.45, 0], [0.1, 0.56, 0.1], [Math.PI / 2, 0, 0]), fix(g, BOX, worn(YELLOW), [x * 0.8, 0.2, 0], [0.06, 0.4, 0.4]);
    [-0.5, 0, 0.5].forEach((x, i) => g.add(pose(oneCan(i), [x, 0.75, 0], [0.42])));
    return g;
  },
};
