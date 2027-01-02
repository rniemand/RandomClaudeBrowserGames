// Which models of the shared library Rest in Paint uses. They live in shared/assets/: change or add them there.
const { GRAIN, BROAD, picture, surface, grey, tint, SNOW, solid, lit, iron, Kit, extrude, townPaints, townHouse, church,
  streetThing, leafyTree, LEAVES } = Assets.kit('rest-in-paint');
const zombieShapes = Assets.maker('sleepy-zombie-parts');
const buildBlaster = Assets.maker('paint-blaster');
const dropModel = Assets.maker('paint-drop');
const sprinklerModel = Assets.maker('paint-sprinkler');

// What everything looks like: surfaces, the street, zombies, blasters. Every picture is worked out here, none is loaded.

// ---- surfaces of the town ----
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

// The whole town, laid out where the rules have their walls.
function buildTown() {
  const kit = new Kit(), chance = dice(42), { fraction } = chance, { walls, roofs, stone, oak, cream } = townPaints();

  kit.box(cobbles(), 24, 0.2, 60, [0, -0.1, -14]).box(cobbles(), 14, 0.2, 4, [-18, -0.1, -31]).box(cobbles(), 14, 0.2, 4, [18, -0.1, -9]);
  for (const [z0, z1] of [[-44, -33], [-29, 12]]) kit.box(slabs(), 2, 0.12, z1 - z0, [-11.1, 0.0, (z0 + z1) / 2]);
  for (const [z0, z1] of [[-44, -11], [-7, 12]]) kit.box(slabs(), 2, 0.12, z1 - z0, [11.1, 0.0, (z0 + z1) / 2]);
  // The churchyard and the country behind it.
  kit.box(grass(), 90, 0.2, 60, [0, -0.08, -74]).box(slabs(), 3.2, 0.1, 26, [0, 0.02, -56]);
  for (let i = 0; i < 9; i++) kit.add(BALL, grass(), [(i - 4) * 26, -9, -112 - (i % 3) * 9], [22, 15 + (i * 5 % 7), 16]);

  // Rows of houses, as wide as the walls the zombies walk around.
  let style = 0;
  const row = (side, z0, z1, n) => {
    const w = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      kit.from(side * 12, 0, z0 + (i + 0.5) * w, side < 0 ? Math.PI / 2 : -Math.PI / 2);
      townHouse(kit, chance, w, 5 + fraction() * 2, style++, style % 3 === 1);
    }
  };
  row(-1, -44, -33, 2); row(-1, -29, 12, 6); row(1, -44, -11, 5); row(1, -7, 12, 3);
  for (const x of [-7.7, 0, 7.7]) { kit.from(x, 0, 15, Math.PI); townHouse(kit, chance, 7.7, 5.4 + (x ? 0 : 1), style++, !x); }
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
  church(kit);
  kit.from();

  // Things in the street.
  for (const s of SOLIDS) {
    kit.from(s.x, 0, s.z);
    streetThing(kit, s, chance);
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

  for (const [x, z, size] of [[-11, -50, 1.15], [12, -49, 1], [-9, -60, 1.3], [10, -62, 1.35], [-17, -66, 1.4], [18, -68, 1.5], [-26, -58, 1.3], [27, -56, 1.4], [-30, -75, 1.7], [31, -78, 1.7]]) {
    const tree = leafyTree(fraction);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(size);
    tree.rotation.y = fraction() * 6;
    town.add(tree);
  }
  return town;
}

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
