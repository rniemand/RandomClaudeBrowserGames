// Kit: cobbles, bricks, plaster, tiles and wood that catch snow, and `Kit`, which joins many shapes into one mesh for each material. Made for Rest in Paint, and used by its packs.
// Needs: basics.js, random.js, textures.js, scene.js.
Assets.kit('rest-in-paint', () => {
  // ---- noise that repeats without seams, from 0 to 1 ----
  const GRAIN = 256, { cloudy } = grainOf(GRAIN, 0.55);
  const FINE = cloudy(32, 32, 3, 1), BROAD = cloudy(4, 4, 6, 2), STREAK = cloudy(4, 64, 3, 3);

  // Most of these cover a surface again and again. Whoever makes one says how often.
  const picture = (w, h, draw, { data = false, repeat = true } = {}) => canvasTexture(w, h, draw, { data, repeat: repeat ? 1 : 0 });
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
  const tint = (hex, by) => `rgb(${[16, 8, 0].map(s => clamp(Math.round((hex >> s & 255) * by), 0, 255)).join()})`;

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
    soft(material, w, h, d, r, at, turn) { return this.add(new THREE.RoundedBoxGeometry(w, h, d, 3, r), material, at, [1], turn); }
    rod(material, r, length, at, turn, r2 = r, sides = 16) { return this.add(new THREE.CylinderGeometry(r2, r, length, sides), material, at, [1], turn); }
    build(shadow = true) {
      const group = new THREE.Group();
      for (const [material, list] of this.piles) {
        const mesh = new THREE.Mesh(THREE.mergeGeometries(list), material);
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
  const townPaints = once(() => {
    const walls = [bricks(0x9a4f3a), plaster(0xd9c9a4), bricks(0xb08a5c), plaster(0xb9c4bc), plaster(0xd7a98c), bricks(0x7d4238)], roofs = [tiles(0x8a4a34), tiles(0x59606b)];
    const cream = solid(0xe9e2d0, 0.7), stone = plaster(0xa9a296), oak = wood(0x8a6238), pale = wood(0xb08c5a), warm = lit(0xffc978, 1.5);
    const doors = [0x2f5d50, 0x7d2f35, 0x2d4a73, 0xc08a2d].map(c => solid(c, 0.4));
    return { walls, roofs, cream, stone, oak, pale, warm, doors };
  });
  // A house front `w` metres wide that faces the local +z.
  function townHouse(kit, { fraction, pick }, w, h, style, shop) {
    const { walls, roofs, cream, stone, oak, warm, doors } = townPaints();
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
  }
  function church(kit) {
    const { roofs, stone, oak, warm } = townPaints();
    kit.box(stone, 9, 8, 18, [0, 4, -10]).box(roofs[1], 6.6, 0.3, 18.6, [-2.6, 10, -10], [0, 0, 0.85]).box(roofs[1], 6.6, 0.3, 18.6, [2.6, 10, -10], [0, 0, -0.85]);
    kit.box(stone, 5.4, 15, 5.4, [0, 7.5, 0]).add(new THREE.ConeGeometry(4.1, 9, 4), roofs[1], [0, 19.5, 0], [1], [0, Math.PI / 4, 0]).box(stone, 5.9, 0.5, 5.9, [0, 15, 0]);
    kit.add(new THREE.CylinderGeometry(1.25, 1.25, 0.2, 28), lit(0xffe6b0, 1.1), [0, 12.2, 2.75], [1], [Math.PI / 2, 0, 0]).box(iron(), 0.14, 0.95, 0.06, [0, 12.6, 2.9]).box(iron(), 0.75, 0.13, 0.06, [0.33, 12.2, 2.9]);
    kit.add(extrude([[-1.1, 0], [1.1, 0], [1.1, 2.2], [0.6, 3], [0, 3.5], [-0.6, 3], [-1.1, 2.2]], 0.3), oak, [0, 0, 2.75]);
    for (const s of [-1, 1]) for (const y of [6]) kit.add(extrude([[-0.4, 0], [0.4, 0], [0.4, 1.6], [0, 2.3], [-0.4, 1.6]], 0.2), warm, [s * 1.4, y, 2.68]);
  }
  // A thing in the street: a fountain, van, car, crates, hay, bench, planter, barrels, stall or lamp.
  function streetThing(kit, s, { fraction, pick }) {
    const { stone, oak, pale } = townPaints();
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
  // A trunk with branches, and cards with leaves on them.
  function leafyTree(fraction) {
    const leaves = LEAVES();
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
    const tree = t.build(), crown = new THREE.Mesh(THREE.mergeGeometries(cards), leaves);
    crown.castShadow = true;
    tree.add(crown);
    return tree;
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

  return { GRAIN, BROAD, picture, surface, grey, tint, SNOW, solid, lit, iron, Kit, extrude, townPaints, townHouse, church,
    streetThing, leafyTree, LEAVES };
});
