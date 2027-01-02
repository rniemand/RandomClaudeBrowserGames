// Kit: worn paint, rust, steel, timber, cans by the thousand (`CanField`), hoses, struts and signs. Made for Can Do, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('can-do', () => {
  const DARK = 0x24272b, STEEL = 0xb9bec3;

  // ---- noise that repeats without seams, from 0 to 1 ----
  const GRAIN = 512, { cloudy, pixels } = grainOf(GRAIN);
  const FINE = cloudy(32, 32, 4, 11), BROAD = cloudy(4, 4, 6, 12), STREAKS = cloudy(4, 128, 3, 13);

  // ---- surfaces. Textures repeat by the metre, see fix() in models.js. ----
  // Roughness is in the green channel and metal in the blue, as three.js wants them.
  const chip = i => smooth(0.71, 0.75, BROAD[i] * 0.4 + FINE[i] * 0.62);
  const wornMaps = once(() => ({
    map: pixels(i => { const k = chip(i), d = 0.8 + BROAD[(i * 7 + 90) % FINE.length] * 0.1 + FINE[i] * 0.1; return [d * (1 - k) + 0.42 * k, d * (1 - k) + 0.27 * k, d * (1 - k) + 0.2 * k]; }, { repeat: 0.8 }),
    roughnessMap: pixels(i => [0, 0.36 + BROAD[i] * 0.28 + chip(i) * 0.35, 0], { data: true, repeat: 0.8 }),
    bumpMap: pixels(i => { const v = 0.75 - chip(i) * 0.6 + FINE[i] * 0.08; return [v, v, v]; }, { data: true, repeat: 0.8 }),
  }));
  const steelMaps = once(() => ({
    map: pixels(i => { const v = 0.74 + STREAKS[i] * 0.16 + BROAD[i] * 0.1; return [v, v, v]; }, { repeat: 1.3 }),
    roughnessMap: pixels(i => [0, 0.5 + STREAKS[i] * 0.25 + BROAD[i] * 0.35, 1], { data: true, repeat: 1.3 }),
  }));
  const rustMaps = once(() => ({
    map: pixels(i => { const a = BROAD[i], b = FINE[i]; return [0.3 + a * 0.24 + b * 0.12, 0.17 + a * 0.13 + b * 0.07, 0.11 + a * 0.05 + b * 0.05]; }, { repeat: 0.7 }),
    bumpMap: pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 0.7 }),
  }));
  const woodMaps = once(() => ({
    map: pixels((i, x, y) => {
      const v = STREAKS[i] * 0.55 + STREAKS[(y * 3 % GRAIN) * GRAIN + x] * 0.3 + BROAD[i] * 0.25;
      return [0.4 + v * 0.36, 0.35 + v * 0.34, 0.29 + v * 0.31];
    }, { repeat: 0.9 }),
    bumpMap: pixels(i => [STREAKS[i], STREAKS[i], STREAKS[i]], { data: true, repeat: 0.9 }),
  }));
  const stoneMaps = once(() => ({
    map: pixels(i => { const v = 0.62 + BROAD[i] * 0.22 + FINE[i] * 0.16; return [v, v * 0.98, v * 0.94]; }, { repeat: 0.35 }),
    bumpMap: pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 0.7 }),
  }));
  // Zinc sheet, with rust running down from the top and up from the ground.
  const zincMaps = once(() => ({
    map: pixels((i, x, y) => {
      const v = y / GRAIN, run = STREAKS[(x % GRAIN) * GRAIN + (y >> 2)], edge = Math.max(smooth(0.35, 0, v), smooth(0.72, 1, v));
      const k = smooth(0.42, 0.75, run * 0.55 + edge * 0.27 + BROAD[i] * 0.3), z = 0.62 + BROAD[i] * 0.2 + FINE[i] * 0.08;
      return [z * (1 - k) + 0.46 * k, z * (1 - k) + 0.3 * k, z * (1 - k) + 0.21 * k];
    }),
  }));

  // Painted iron that has seen some work.
  const worn = color => keep(`worn${color}`, () => standard({ color, ...wornMaps(), roughness: 1, bumpScale: 1.2 }));
  const steel = (color = STEEL, roughness = 0.62) => keep(`steel${color},${roughness}`, () => standard({ color, ...steelMaps(), roughness, metalness: 1 }));
  const chrome = () => keep('chrome', () => standard({ color: 0xdfe2e4, roughness: 0.14, metalness: 1 }));
  const rusty = (color = 0xffffff) => keep(`rust${color}`, () => standard({ color, ...rustMaps(), roughness: 0.88, metalness: 0.25, bumpScale: 1.5 }));
  const timber = (color = 0xffffff) => keep(`wood${color}`, () => standard({ color, ...woodMaps(), roughness: 0.82, bumpScale: 1 }));
  const stone = (color = 0xffffff) => keep(`stone${color}`, () => standard({ color, ...stoneMaps(), roughness: 0.94, bumpScale: 1.5 }));
  const zinc = (color = 0xffffff) => keep(`zinc${color}`, () => standard({ color, ...zincMaps(), roughness: 0.58, metalness: 0.45, side: THREE.DoubleSide }));
  const rubber = (color = 0x1b1c1e) => keep(`rubber${color}`, () => standard({ color, roughness: 0.86 }));
  const glass = () => keep('glass', () => standard({ color: 0x141a1d, roughness: 0.06, metalness: 0.55 }));
  const lamp = (color, glow = 1.2) => keep(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.3 }));
  // Smooth paint, plastic, glaze. `both` shows the inside too.
  const plain = (color, { roughness = 0.42, metalness = 0, both = false, flat = false } = {}) =>
    keep(`plain${[color, roughness, metalness, both, flat]}`, () => standard({ color, roughness, metalness, flatShading: flat, side: both ? THREE.DoubleSide : THREE.FrontSide }));
  const GOLD = standard({ color: 0xe0ab3a, roughness: 0.24, metalness: 1 });
  const hazard = () => keep('hazard', () => standard({
    roughness: 0.62,
    map: canvasTexture(256, 256, c => {
      c.fillStyle = '#c79a1b';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#1d1d1c';
      for (let i = -2; i < 3; i++) {
        c.beginPath();
        c.moveTo(i * 128, 256);
        c.lineTo(i * 128 + 64, 256);
        c.lineTo(i * 128 + 320, 0);
        c.lineTo(i * 128 + 256, 0);
        c.fill();
      }
      c.fillStyle = 'rgba(70,50,35,.5)';
      for (let i = 0; i < 90; i++) c.fillRect((i * 97) % 256, (i * 53) % 256, 1 + i % 6, 1 + i % 3);
    }, { repeat: 3 }),
  }));

  const RED = 0x9c2722, YELLOW = 0xc4921c;

  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent?.add(g);
    return g;
  };
  const RING = new THREE.TorusGeometry(1, 0.12, 8, 28);

  // Like put() in shared/scene.js, but boxes get soft edges, rods are rounder, and pictures on both keep their size in metres.
  const shapes = new Map();
  function fix(parent, shape, material, at, size = [1], turn) {
    if (shape !== BOX && shape !== ROD) return put(parent, shape, material, at, size, turn);
    const [w, h = w, d = w] = size, key = [shape === BOX, w, h, d].join();
    if (!shapes.has(key)) {
      let g;
      if (shape === BOX) g = new THREE.RoundedBoxGeometry(w, h, d, 1, Math.min(Math.min(w, h, d) * 0.22, 0.014 + Math.min(w, h, d) * 0.02));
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
  // A flat outline made `deep` thick, with soft edges.
  function slab(points, deep, soft = 0.02) {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    // Gentle bends are smoothed, corners stay sharp.
    return THREE.toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: deep - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 2, curveSegments: 6 }), 0.62).translate(0, 0, -deep / 2 + soft);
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
      const all = THREE.mergeGeometries(list.map(m => {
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
    const g = lathe([[0, -0.45], [0.17, -0.47], [0.205, -0.5], [0.225, -0.49], [0.288, -0.415], [0.288, 0.375], [0.235, 0.465], [0.242, 0.498], [0.222, 0.5], [0.214, 0.462], [0, 0.462]], 13), { position: p, uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const y = p.getY(i), wall = Math.hypot(p.getX(i), p.getZ(i)) > 0.28;
      uv.setY(i, wall ? CAN_EDGE + 0.02 + (1 - CAN_EDGE - 0.03) * (y + 0.415) / 0.79 : CAN_EDGE * 0.4);
    }
    const bare = s => { for (let i = 0; i < s.attributes.uv.count; i++) s.attributes.uv.setXY(i, 0.5, CAN_EDGE * 0.4); return s; };
    return THREE.mergeGeometries([g.toNonIndexed(), bare(new THREE.BoxGeometry(0.09, 0.014, 0.15).toNonIndexed().translate(0, 0.474, 0.02))]);
  })();
  // Pressed flat: 0.15 high, its wall folded up like a concertina and nowhere quite round.
  const FLAT_CAN = (() => {
    const g = lathe([[0, -0.066], [0.22, -0.072], [0.27, -0.052], [0.345, -0.045], [0.27, -0.022], [0.365, -0.008], [0.28, 0.012], [0.35, 0.03], [0.262, 0.046], [0.236, 0.07], [0.215, 0.054], [0, 0.05]], 15), { position: p, uv } = g.attributes;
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

  const ANVIL = 0.92; // The height the cans stand on.
  function gauge(parent, at, r = 0.07) {
    fix(parent, ROD, steel(0x8d9195), at, [r, 0.05, r], [Math.PI / 2, 0, 0]);
    fix(parent, ROD, plain(0xe8e6dc), [at[0], at[1], at[2] + 0.024], [r * 0.84, 0.006, r * 0.84], [Math.PI / 2, 0, 0]);
    fix(parent, BOX, plain(0xa01f1a), [at[0] + r * 0.2, at[1] + r * 0.2, at[2] + 0.03], [r * 0.9, 0.007, 0.004], [0, 0, 0.8]);
  }
  // An open drum, `r` wide and `h` high.
  const drumShape = lathe([[0, 0.02], [0.97, 0.02], [0.97, 1], [1.02, 1.01], [1.03, 0.985], [1, 0.97], [1, 0.69], [1.03, 0.67], [1, 0.65], [1, 0.36], [1.03, 0.34], [1, 0.32], [1, 0.02], [1.02, 0], [0, 0]], 32);

  // ---- what cans are carried in ----
  const TYRE = lathe([[0.55, -0.42], [0.8, -0.5], [0.95, -0.42], [1, -0.2], [1, 0.2], [0.95, 0.42], [0.8, 0.5], [0.55, 0.42]], 30);
  const RIM = lathe([[0, -0.1], [0.3, -0.1], [0.5, 0.12], [0.55, 0.4], [0.6, 0.42], [0.6, -0.42], [0, -0.42]], 24);
  function wheelAt(parent, x, y, z, r, w, turn = [0, 0, Math.PI / 2], hub = steel(0x8f9397)) {
    put(parent, TYRE, rubber(), [x, y, z], [r, w, r], turn);
    put(parent, RIM, hub, [x, y, z], [r, w, r], turn);
  }

  const PERCH = 2.62; // On top of the sign.

  return { DARK, GRAIN, pixels, FINE, BROAD, rustMaps, worn, steel, chrome, rusty, timber, stone, zinc, rubber, glass, lamp,
    plain, GOLD, hazard, RED, YELLOW, group, RING, fix, along, UP, strut, hose, slab, bolts, NUT, bake, sign, INKS, CAN, CanField,
    ANVIL, gauge, drumShape, TYRE, wheelAt, PERCH };
});
