// Dead Ringer: draws a Sim and never changes it. The ground is x and z here, and x and y in the rules.
// Only what the hero can see is lit: `veil` is a small picture with one dot per cell that all materials of the floor look up.

const LAMPS = 5, SLANT = Math.SQRT1_2;
const LOOKS = { fire: 0xff8a2d, poison: 0x9be04a, gas: 0x9be04a, storm: 0xb9a8ff, spark: 0xc8b8ff, frost: 0x9fe0ff, cold: 0x9fe0ff, ink: 0x9a6aff, bramble: 0x6fae3a, volley: 0xf1ead8, quake: 0xe8c890, slam: 0xff5a3d, bone: 0xf1ead8, shout: 0xffe06a, arrow: 0xf1ead8, light: 0xffe9a0, foe: 0xff5a3d };
const LIBRARY = FLOORS.findIndex(f => f.id === 'library'); // Its walls are full of books.
const FURNACE = FLOORS.findIndex(f => f.id === 'foundry'); // Its pools glow.
const ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));

class World {
  constructor(canvas, over) {
    this.canvas = canvas;
    this.over = over;
    this.pen = over.getContext('2d');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0);
    this.camera = new THREE.PerspectiveCamera(34, 1, 1, 90);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x333344, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 });
    this.sun.shadow.bias = -0.002;
    this.sun.shadow.normalBias = 0.03;
    this.lamp = new THREE.PointLight(0xffc07a, 14, 13, 1.5);
    this.flare = new THREE.PointLight(0xffffff, 0, 9, 1.6);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.lamp, this.flare);
    this.lamps = Array.from({ length: LAMPS }, () => { const l = new THREE.PointLight(0xff9a45, 0, 7.5, 1.6); this.scene.add(l); return l; });
    this.look = { x: 0, z: 0 };
    this.zoom = 1;
    this.shake = 0;
    this.time = 0;
    this.size = { w: 1, h: 1 };
    this.v = new THREE.Vector3();
    this.uniforms = { uVeil: { value: null }, uSize: { value: 1 }, uHero: { value: new THREE.Vector3() } };
    this.stone = this.veil(new THREE.MeshLambertMaterial({ color: 0xffffff }), true);
    this.flags = this.veil(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    this.litter = this.veil(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.shelved = this.veil(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), true);
    this.earth = this.veil(new THREE.MeshLambertMaterial({ color: 0x3c4a33 }));
    this.water = this.veil(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    this.moved = new THREE.Object3D();
    this.tint = new THREE.Color();
    this.disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
    this.rim = new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2);
    this.sweep = new THREE.RingGeometry(0.35, 1, 24, 1, -1.1, 2.2).rotateX(-Math.PI / 2);
    this.shaft = new THREE.CylinderGeometry(0.07, 0.07, 1, 8, 1, true);
    this.makeBits();
    this.shotLooks = {
      arrow: [[part(BOX, WOOD, [0, 0, 0], [0.025, 0.025, 0.5]), part(SPIKE, 0xd8d2c4, [0, 0, 0.28], [0.04, 0.1, 0.04], [Math.PI / 2, 0, 0]), part(BOX, 0xf1ead8, [0, 0, -0.22], [0.09, 0.02, 0.1])], []],
      spark: [[], [part(GEM, 0xd8ccff, [0, 0, 0], [0.12]), part(GEM, 0x8f7aff, [0, 0, -0.13], [0.08])]],
      fire: [[], [part(GEM, 0xffc34d, [0, 0, 0.03], [0.16]), part(GEM, 0xff7a1e, [0, 0, -0.12], [0.15]), part(GEM, 0xc43a14, [0, 0, -0.27], [0.1])]],
      bone: [[part(ROD, BONE, [0, 0, 0], [0.035, 0.32, 0.035], [Math.PI / 2, 0, 0]), part(BALL, BONE, [0, 0, 0.17], [0.07]), part(BALL, BONE, [0, 0, -0.17], [0.07])], []],
      poison: [[], [part(BALL, 0x9be04a, [0, 0, 0], [0.15]), part(BALL, 0xd8ff8a, [0.04, 0.05, 0.04], [0.06])]],
      cold: [[], [part(GEM, 0xd8f6ff, [0, 0, 0.02], [0.08, 0.08, 0.24]), part(GEM, 0x8fd8ff, [0, 0, -0.1], [0.1, 0.1, 0.16])]],
      ink: [[], [part(BALL, 0x9a6aff, [0, 0, 0], [0.15]), part(BALL, 0x4a2a8a, [0, 0.03, -0.13], [0.1]), part(BALL, 0xe0ccff, [0.05, 0.06, 0.05], [0.045])]],
      storm: [[], [part(GEM, 0xb9a8ff, [0, 0, 0], [0.17]), part(HOOP, 0xffe9a0, [0, 0, 0], [0.22])]],
    };
  }
  // Makes a material that is dark where the hero has not looked. `cut` opens walls that hide the hero.
  veil(material, cut = false) {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 spot = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot;
        #endif
        vSpot = (modelMatrix * spot).xyz;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vSpot; uniform sampler2D uVeil; uniform float uSize; uniform vec3 uHero;`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb *= texture2D(uVeil, vSpot.xz / uSize).r * 1.25;
        ${cut ? `vec2 off = vSpot.xz - uHero.xz;
        float along = dot(off, vec2(0.7071, 0.7071)), aside = abs(off.x - off.y) * 0.7071;
        if (vSpot.y > 0.3 && along > 0.1 && along < 2.6 && aside < 1.2 - along * 0.2) discard;` : ''}`);
    };
    material.customProgramCacheKey = () => `veil${cut}`;
    return material;
  }
  resize() {
    this.size = fitView(this.renderer, this.camera);
    const k = Math.min(devicePixelRatio, 2);
    this.over.width = this.size.w * k;
    this.over.height = this.size.h * k;
    this.pen.setTransform(k, 0, 0, k, 0, 0);
  }

  // ---- a floor ----
  begin(sim) {
    if (this.place) {
      this.scene.remove(this.place);
      for (const o of this.own) o.dispose();
    }
    this.sim = sim;
    this.here = sim.here;
    this.own = [];
    this.place = new THREE.Group();
    this.scene.add(this.place);
    const { map } = sim.here, theme = this.theme = THEMES[map.floor], { grid } = map, { w, h } = grid;
    this.scene.background.setHex(map.floor < 0 ? theme.dark : 0); // What nobody has seen is black, and so is what lies around it.
    this.hemi.color.setHex(theme.sky); this.hemi.groundColor.setHex(theme.soil); this.hemi.intensity = theme.hemi * 1.6;
    this.sun.color.setHex(theme.sunColor); this.sun.intensity = theme.sun * 1.5;
    this.lamp.color.setHex(theme.lamp);
    this.shade = new Uint8Array(w * h);
    this.shades = new Float32Array(w * h);
    this.veilMap = new THREE.DataTexture(this.shade, w, h, THREE.RedFormat);
    this.veilMap.magFilter = this.veilMap.minFilter = THREE.LinearFilter;
    this.own.push(this.veilMap);
    this.uniforms.uVeil.value = this.veilMap;
    this.uniforms.uSize.value = w;
    // Cells under the relic and the village's furniture count as rock, but are drawn as ground.
    this.bare = [];
    if (map.relic) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) this.bare.push(Math.floor(map.relic.y + j) * w + Math.floor(map.relic.x + i));
    const under = new Set(this.bare);
    for (const p of map.props ?? []) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) under.add(Math.floor(p.y - p.h / 2 + j) * w + Math.floor(p.x - p.w / 2 + i));
    const chance = dice(map.seed + 77), ground = [], walls = [], pools = [], floors = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = grid.at(x, y);
      if (under.has(y * w + x)) ground.push([x, y]);
      else if (c === FLOOR) { ground.push([x, y]); floors.push([x, y]); }
      else if (c === POOL) pools.push([x, y]);
      else {
        let edge = false;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (grid.at(x + i, y + j) !== ROCK) edge = true;
        if (edge) walls.push([x, y]);
      }
    }
    const village = map.floor < 0, slab = new THREE.BoxGeometry(0.98, 0.2, 0.98), soil = new THREE.BoxGeometry(1, 0.2, 1);
    this.own.push(slab, soil);
    const shades = (base, spread) => { this.tint.setHex(base); const k = 1 - spread + chance.fraction() * spread * 2; return this.tint.multiplyScalar(k); };
    this.crowd(map.floor === 2 || village ? soil : slab, this.flags, ground, ([x, y], o) => { o.position.set(x + 0.5, -0.1 - (village || map.floor === 2 ? 0 : chance.fraction() * 0.025), y + 0.5); return shades(village && Math.hypot(x - 14.5, y - 13) < 4.5 ? 0x7d7462 : theme.ground, 0.13); }, false);
    if (!village) {
      const block = new THREE.BoxGeometry(1, 1, 1);
      this.own.push(block);
      const tall = walls.map(() => 1.12 + chance.fraction() * (map.floor === 2 ? 0.55 : 0.12));
      this.crowd(block, this.stone, walls, (_, o, i) => { const [x, y] = walls[i]; o.scale.set(1, tall[i], 1); o.position.set(x + 0.5, tall[i] / 2 - 0.05, y + 0.5); return shades(theme.wall, 0.1); }, true);
      // A dark cap, so that the tops of walls do not look like floor.
      const cap = new THREE.BoxGeometry(1.001, 0.04, 1.001);
      this.own.push(cap);
      this.crowd(cap, this.stone, walls, ([x, y], o, i) => { o.position.set(x + 0.5, tall[i] - 0.05, y + 0.5); return shades(theme.top, 0.08); }, false);
    }
    if (map.floor === LIBRARY) {
      // Books along the sides of walls that face the viewer.
      const shape = THREE.mergeGeometries(booksModel()), faces = walls.flatMap(([x, y]) => [grid.at(x, y + 1) === FLOOR && [x + 0.5, y + 1, 0], grid.at(x + 1, y) === FLOOR && [x + 1, y + 0.5, Math.PI / 2]].filter(Boolean));
      this.own.push(shape);
      this.crowd(shape, this.shelved, faces, ([x, y, turn], o) => { o.position.set(x, 0, y); o.rotation.y = turn; return this.tint.setScalar(0.75 + chance.fraction() * 0.35); }, false);
    }
    if (pools.length) {
      const sheet = new THREE.BoxGeometry(1, 0.1, 1);
      this.own.push(sheet);
      this.water.emissive.setHex(theme.pool);
      this.water.emissiveIntensity = map.floor === FURNACE ? 0.85 : 0.25;
      this.pools = { list: pools, mesh: this.crowd(sheet, this.water, pools, ([x, y], o) => { o.position.set(x + 0.5, -0.28, y + 0.5); return shades(theme.pool, 0.08); }, false) };
    } else this.pools = null;
    if (village) this.dressVillage(map, chance, w, h);
    else LITTER[map.floor].forEach((make, k) => {
      const shape = THREE.mergeGeometries(make()), spots = floors.filter(([x, y]) => chance.fraction() < 0.035 && (grid.at(x - 1, y) === ROCK || grid.at(x, y - 1) === ROCK || k));
      this.own.push(shape);
      if (spots.length) this.crowd(shape, this.litter, spots, ([x, y], o) => { o.position.set(x + 0.3 + chance.fraction() * 0.4, 0, y + 0.3 + chance.fraction() * 0.4); o.rotation.y = chance.fraction() * 6; o.scale.setScalar(0.8 + chance.fraction() * 0.6); return this.tint.setHex(0xffffff); }, true);
    });
    this.relic = null;
    if (map.relic) {
      const [plain, lit] = RELICS[map.floor](), shape = THREE.mergeGeometries(plain), glow = THREE.mergeGeometries(lit), mesh = new THREE.Mesh(shape, this.litter);
      mesh.castShadow = mesh.receiveShadow = true;
      this.relic = new THREE.Group();
      this.relic.add(mesh, new THREE.Mesh(glow, MATTER.glow));
      // It faces the viewer.
      this.relic.rotation.y = map.floor === FURNACE ? 0 : Math.PI / 4;
      this.relic.position.set(map.relic.x, 0, map.relic.y);
      this.place.add(this.relic);
      this.own.push(shape, glow);
    }
    this.torches = map.torches.map(t => { const m = THINGS.torch(theme.torch); m.position.set(t.x, 0, t.y); m.rotation.y = t.a; this.place.add(m); return { ...t, m }; });
    if (map.floor === FURNACE) for (let i = 0; i < pools.length; i += 9) this.torches.push({ x: pools[i][0] + 0.5, y: pools[i][1] + 0.5, low: true });
    this.things = new Map();
    this.rigs = new Map();
    this.shots = new Map();
    this.zones = new Map();
    this.drops = new Map();
    this.pets = new Map();
    this.guests = new Map();
    this.mates = new Map();
    this.traps = new Map();
    this.peek = this.hover = null;
    this.fading = [];
    this.numbers = [];
    this.bolts = [];
    this.bitList.length = 0;
    this.dress(sim);
    this.look = { x: sim.me.x, z: sim.me.y };
    this.reveal(1);
  }
  crowd(shape, material, list, set, shadow) {
    const mesh = new THREE.InstancedMesh(shape, material, list.length), o = this.moved;
    list.forEach((item, i) => {
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      const color = set(item, o, i);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (color) mesh.setColorAt(i, color);
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.place.add(mesh);
    this.own.push(mesh);
    return mesh;
  }
  dressVillage(map, chance, w, h) {
    map.houses.forEach((house, i) => { const m = houseModel(house, i); m.position.set(house.x + house.w / 2, 0, house.y + house.h / 2); this.place.add(m); });
    for (const p of map.props) { const m = PROPS[p.kind](); m.position.set(p.x, 0, p.y); this.place.add(m); }
    const soil = put(this.place, this.disc, this.earth, [w / 2, -0.12, h / 2], [30, 1, 30]);
    soil.castShadow = false;
    const spots = [];
    for (let i = 0; i < 90; i++) {
      const a = chance.fraction() * Math.PI * 2, d = 12.6 + chance.fraction() * 8;
      const x = 15 + Math.cos(a) * d, y = 15 + Math.sin(a) * d;
      // Nothing tall between the village and the viewer.
      if (x + y < 41) spots.push([x, y]);
    }
    const tree = THREE.mergeGeometries(treeModel());
    this.own.push(tree);
    this.crowd(tree, MATTER.plain, spots, ([x, y], o) => { o.position.set(x, 0, y); o.scale.setScalar(0.9 + chance.fraction() * 0.8); return this.tint.setHex(0xffffff); }, true);
    // What is left of the chapel, round the hole.
    const ruin = mergedMesh([part(BOX, 0x6d6a76, [-3.4, 0.8, -1.6], [0.5, 1.6, 0.5]), part(BOX, 0x7d7a86, [-3.4, 0.5, 0.2], [0.45, 1, 3]), part(BOX, 0x6d6a76, [3.4, 1.2, -1.6], [0.5, 2.4, 0.5]), part(BOX, 0x7d7a86, [3.4, 0.35, 0.1], [0.45, 0.7, 2.8]), part(BOX, 0x7d7a86, [-1.6, 0.6, -1.8], [3, 1.2, 0.45]), part(BOX, 0x75727e, [2, 1, -1.8], [2.4, 2, 0.45]), part(BOX, 0x7d7a86, [0.4, 0.3, -1.8], [1.2, 0.6, 0.45])]);
    ruin.position.set(15, 0, 6);
    this.place.add(ruin);
  }
  dress(sim) {
    const { hero } = sim, key = `${hero.cls} ${hero.gear.weapon?.kind} ${hero.gear.weapon?.rarity} ${hero.gear.weapon?.tier} ${hero.gear.chest?.tier}`;
    if (this.heroRig?.key === key && this.heroRig.root.parent === this.place) return;
    if (this.heroRig) this.heroRig.root.removeFromParent();
    const cloth = clothOf(hero);
    const rig = this.heroRig = makeRig(`hero ${hero.cls} ${cloth}`, () => HEROES[hero.cls](cloth));
    rig.key = key;
    if (hero.gear.weapon) (hero.cls === 'poacher' ? rig.armL : rig.armR).add(heldWeapon(hero.gear.weapon));
    this.place.add(rig.root);
    if (!this.ring) { this.ring = new THREE.Mesh(this.rim, new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.45, depthWrite: false })); this.halo = new THREE.Group(); }
    this.ring.position.y = 0.03;
    this.ring.scale.setScalar(0.42);
    rig.root.add(this.ring);
  }

  // A picture of a hero as they are dressed, on a canvas of its own. It borrows a corner of the big one, so call it between frames.
  portrait(hero, w, h, bust = false) {
    if (!this.studio) {
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.5, 20), sun = new THREE.DirectionalLight(0xffe2b8, 3.2);
      scene.background = new THREE.Color(0x100d18);
      sun.position.set(-2, 3, 4);
      scene.add(sun, new THREE.HemisphereLight(0xb9c4ff, 0x3a2a30, 2.2));
      this.studio = { scene, camera };
    }
    const { scene, camera } = this.studio, { renderer } = this, cloth = clothOf(hero), rig = makeRig(`hero ${hero.cls} ${cloth}`, () => HEROES[hero.cls](cloth)), out = document.createElement('canvas');
    if (hero.gear.weapon) (hero.cls === 'poacher' ? rig.armL : rig.armR).add(heldWeapon(hero.gear.weapon));
    rig.root.rotation.y = hero.cls === 'poacher' ? 0.5 : -0.45;
    (hero.cls === 'poacher' ? rig.armL : rig.armR).rotation.x = hero.cls === 'witch' ? -0.25 : -0.7;
    scene.add(rig.root);
    camera.position.set(0, bust ? 1.25 : 1.4, bust ? 2 : 4);
    camera.lookAt(0, bust ? 0.82 : 0.72, 0);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, w, h);
    renderer.render(scene, camera);
    const k = renderer.getPixelRatio();
    out.width = w * k; out.height = h * k;
    out.getContext('2d').drawImage(this.canvas, 0, this.canvas.height - h * k, w * k, h * k, 0, 0, w * k, h * k);
    out.className = 'portrait';
    out.setAttribute('aria-hidden', 'true');
    rig.root.removeFromParent();
    renderer.setViewport(0, 0, this.size.w, this.size.h);
    if (this.place) renderer.render(this.scene, this.camera);
    return out;
  }

  // ---- sparks and flashes ----
  makeBits() {
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 420);
    this.bits.frustumCulled = false;
    this.bits.setColorAt(0, new THREE.Color(1, 1, 1));
    this.bitList = [];
    this.scene.add(this.bits);
  }
  burst(x, y, z, color, n, { speed = 3, size = 0.07, life = 0.5, up = 2, fall = 8 } = {}) {
    for (let i = 0; i < n && this.bitList.length < 420; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7);
      this.bitList.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.3 + Math.random()), size: size * (0.6 + Math.random() * 0.8), life: life * (0.6 + Math.random() * 0.6), t: 0, color, fall });
    }
  }
  // Something that grows and fades. `shape` is shared, the material is its own.
  flashOf(shape, color, { x, y, h = 0.05, from = 0.2, to = 1, life = 0.35, opacity = 0.7, turn = 0, tall }) {
    const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.set(x, h, y);
    m.rotation.y = turn;
    this.place.add(m);
    this.fading.push({ m, t: 0, life, from, to, opacity, tall });
  }
  light(x, y, color, power = 25) { this.flare.position.set(x, 1.2, y); this.flare.color.setHex(color); this.flare.intensity = power; }
  number(x, y, text, color, big) { if (this.numbers.length < 60) this.numbers.push({ x: x + (Math.random() - 0.5) * 0.5, y, h: 1.2, text, color, big, t: 0 }); }
  happen(e) {
    const seen = e.x === undefined || this.sim.litAt(e);
    const c = LOOKS[e.look] ?? 0xffffff;
    if (e.what === 'hit') {
      if (!seen) return;
      this.burst(e.x, 0.6, e.y, LOOKS[e.type] ?? 0xffe9c0, e.crit ? 7 : 3, { life: 0.28 });
      if (e.crit) { this.shake = Math.max(this.shake, 0.05); this.flashOf(GEM, 0xffe9a0, { x: e.x, y: e.y, h: 0.7, from: 0.15, to: 0.6, life: 0.14, opacity: 0.8 }); }
    } else if (e.what === 'slain') this.topple(e.foe);
    else if (e.what === 'swing') this.flashOf(this.sweep, e.big ? 0xffc34d : 0xfff1d8, { x: e.x, y: e.y, h: 0.55, from: e.r * 0.75, to: e.r, life: 0.16, opacity: e.hit ? 0.6 : 0.3, turn: -e.a });
    else if (e.what === 'spin') { this.flashOf(this.rim, 0xffe0b0, { x: e.x, y: e.y, h: 0.5, from: e.r * 0.3, to: e.r, life: 0.25, opacity: 0.9 }); this.flashOf(this.disc, 0xd84a3a, { x: e.x, y: e.y, from: e.r * 0.4, to: e.r, life: 0.22, opacity: 0.35 }); }
    else if (e.what === 'nova') { this.flashOf(this.rim, c, { x: e.x, y: e.y, h: 0.3, from: 0.4, to: e.r, life: 0.4, opacity: 1 }); this.flashOf(this.disc, c, { x: e.x, y: e.y, from: 0.4, to: e.r, life: 0.45, opacity: 0.4 }); this.light(e.x, e.y, c); if (e.look === 'frost') for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; this.burst(e.x + Math.cos(a) * e.r * 0.7, 0.2, e.y + Math.sin(a) * e.r * 0.7, 0xd8f4ff, 2, { speed: 1, up: 3, size: 0.1 }); } }
    else if (e.what === 'blast') { if (!seen) return; this.flashOf(this.disc, c, { x: e.x, y: e.y, from: e.r * 0.5, to: e.r, life: 0.3, opacity: 0.6 }); this.flashOf(DOME, c, { x: e.x, y: e.y, h: 0, from: e.r * 0.25, to: e.r * 0.75, life: 0.24, opacity: 0.45 }); this.burst(e.x, 0.3, e.y, c, 12, { speed: e.r * 2.2, up: 3 }); this.light(e.x, e.y, c); this.shake = Math.max(this.shake, 0.07 * e.r); }
    else if (e.what === 'bolt') this.bolts.push({ x: e.x, y: e.y, h: e.sky ? 6 : 0.7, tx: e.tx, ty: e.ty, t: 0 });
    else if (e.what === 'blink') { this.burst(e.x, 0.6, e.y, e.foe ? 0xb9a8ff : 0xd8ffb0, 16, { speed: 2 }); this.burst(e.tx, 0.6, e.ty, e.foe ? 0xb9a8ff : 0xd8ffb0, 16, { speed: 2 }); }
    else if (e.what === 'smash') this.burst(e.x, 0.3, e.y, 0xa8683f, 14, { speed: 2.4, size: 0.11 });
    else if (e.what === 'snap') { this.flashOf(this.rim, 0xffffff, { x: e.x, y: e.y, from: 0.2, to: e.r, life: 0.25, opacity: 1 }); this.burst(e.x, 0.2, e.y, 0xc3cedd, 10); }
    else if (e.what === 'spent') { if (seen) this.burst(e.x, 0.6, e.y, c, 3, { speed: 1.4, life: 0.25 }); }
    else if (e.what === 'rise') this.burst(e.x, 0.2, e.y, 0x7a6a55, 10, { speed: 1.6 });
    else if (e.what === 'mend') this.burst(e.x, 0.8, e.y, 0x8fe0a0, 18, { speed: 1.4, up: 2.2, life: 0.7 });
    else if (e.what === 'saved') { this.burst(e.x, 0.6, e.y, 0xffe9a0, 30, { speed: 2.4, up: 4, life: 0.9 }); this.flashOf(this.rim, 0xffe9a0, { x: e.x, y: e.y, h: 0.2, from: 0.3, to: 3, life: 0.7, opacity: 1 }); }
    else if (e.what === 'lamp') { this.burst(e.x, 1, e.y, 0xffe9a0, 16, { speed: 1.6 }); this.light(e.x, e.y, 0xffe9a0); }
    else if (e.what === 'toll') { this.flashOf(this.rim, 0xffe9a0, { x: e.x, y: e.y, h: 0.4, from: 0.5, to: 11, life: 1.2, opacity: 0.8 }); this.shake = 0.2; }
    else if (e.what === 'level') { const { me } = this.sim; this.flashOf(this.rim, 0xffe06a, { x: me.x, y: me.y, h: 0.1, from: 0.3, to: 3.4, life: 0.8, opacity: 1 }); this.flashOf(this.shaft, 0xffe9a0, { x: me.x, y: me.y, h: 2.5, from: 9, to: 1, life: 0.9, opacity: 0.6, tall: 5 }); this.burst(me.x, 0.4, me.y, 0xffe06a, 30, { speed: 3, up: 5, life: 0.9 }); this.light(me.x, me.y, 0xffe06a, 40); }
    else if (e.what === 'ouch') this.shake = Math.max(this.shake, Math.min(0.22, (e.n / this.sim.s.maxLife) * 0.9));
    else if (e.what === 'angry') { this.shake = 0.3; const { foe } = e; this.flashOf(this.rim, 0xff5a3d, { x: foe.x, y: foe.y, h: 0.3, from: 0.5, to: 6, life: 0.7, opacity: 1 }); this.light(foe.x, foe.y, 0xff5a3d, 45); }
    else if (e.what === 'boss') { this.peek = { foe: e.foe, t: 0 }; this.shake = 0.18; }
    else if (e.what === 'rung' || e.what === 'vigil') { this.flashOf(this.rim, 0xffe9a0, { x: e.x, y: e.y, h: 0.3, from: 0.3, to: 7, life: 0.9, opacity: 0.8 }); this.light(e.x, e.y, 0xffe9a0, 30); }
    else if (e.what === 'kept') { this.flashOf(this.shaft, 0xffe9a0, { x: e.x, y: e.y, h: 2.5, from: 9, to: 1, life: 0.9, opacity: 0.6, tall: 5 }); this.burst(e.x, 0.4, e.y, 0xffd24a, 34, { speed: 3, up: 5, life: 0.9 }); this.light(e.x, e.y, 0xffe06a, 45); }
    else if (e.what === 'fled') this.burst(e.x, 0.4, e.y, 0x8a8290, 18, { speed: 1.6, fall: 0, life: 0.8, size: 0.13 });
    else if (e.what === 'gold') this.burst(this.sim.me.x, 0.5, this.sim.me.y, 0xffd24a, 5, { speed: 1, up: 2.4, life: 0.4, size: 0.05 });
    else if (e.what === 'drink' || e.what === 'orb') { const { me } = this.sim; this.flashOf(this.rim, 0xff6a5a, { x: me.x, y: me.y, h: 0.1, from: 1.2, to: 0.3, life: 0.4, opacity: 0.8 }); this.burst(me.x, 0.3, me.y, 0xff8d7a, 10, { speed: 0.7, up: 3, fall: 0, life: 0.6 }); }
    else if (e.what === 'shrine') { const { me } = this.sim, color = SHRINES[e.shrine].color; this.flashOf(this.rim, color, { x: me.x, y: me.y, h: 0.1, from: 0.3, to: 3, life: 0.7, opacity: 1 }); this.burst(me.x, 0.4, me.y, color, 22, { speed: 2, up: 4, life: 0.8 }); this.light(me.x, me.y, color, 35); }
    else if (e.what === 'chest') this.burst(e.x, 0.5, e.y, 0xffe06a, 16, { up: 4 });
  }
  topple(foe) {
    const rig = this.rigs.get(foe);
    if (!rig) return;
    this.rigs.delete(foe);
    if (!this.sim.litAt(foe)) { rig.root.removeFromParent(); return; }
    rig.skins.forEach(s => { s.material = MATTER.plain; });
    rig.halo?.removeFromParent();
    this.fading.push({ rig, t: 0, life: foe.boss ? 2.2 : 0.8, m: rig.root, spin: (Math.random() - 0.5) * 2 });
    this.burst(foe.x, 0.4, foe.y, { rimer: 0xbfe6f8, shardling: 0xbfe6f8, snowman: 0xeef6fa, iceman: 0xbfe6f8, leaf: 0xf0e6c8, clerk: 0x9a6aff, reader: 0xf0e6c8, registrar: 0xf0e6c8, cogling: 0xe8c04a, cuckoo: 0x3f7fa8, striker: 0xe8c04a, clockmaker: 0xe8c04a, imp: 0xff8a2d, slag: 0xff8a2d, founder: 0xff8a2d, sporeling: 0xc8ff8a, boneling: BONE }[foe.id] ?? 0xb7a88c, foe.boss ? 60 : foe.rank ? 20 : 8, { speed: foe.boss ? 5 : 2.6, up: foe.boss ? 6 : 2.5, size: 0.09 });
  }

  // On a slow machine, draws fewer dots.
  pace(dt) {
    this.slow = (this.slow ?? 0) + (dt > 0.028 ? 1 : dt < 0.02 ? -0.5 : 0);
    if (this.slow < 0) this.slow = 0;
    if (this.slow < 90 || document.hidden) return;
    this.slow = 0;
    const now = this.renderer.getPixelRatio();
    if (now > 0.8) { this.renderer.setPixelRatio(Math.max(0.75, now * 0.8)); this.renderer.setSize(this.size.w, this.size.h, false); }
  }

  // ---- one frame ----
  reveal(dt) {
    const { sim, shades, shade } = this, { lit, seen, map } = sim.here, { w } = map.grid, k = dt >= 1 ? 1 : 1 - Math.exp(-9 * dt), village = map.floor < 0;
    for (let i = 0; i < shade.length; i++) {
      let to = 0;
      if (village) to = 0.85;
      else if (lit[i]) { const d = Math.hypot((i % w) + 0.5 - sim.me.x, Math.floor(i / w) + 0.5 - sim.me.y) / sim.eyes; to = 0.8 * (1.1 - d * d * 0.62); } else if (seen[i]) to = 0.13;
      shades[i] += (Math.min(0.8, to) - shades[i]) * k;
      shade[i] = shades[i] * 255;
    }
    // No one sees into the middle of the relic, so all of it is as light as its lightest edge.
    if (this.relic) {
      const best = Math.max(...this.bare.map(i => shades[i]));
      for (const i of this.bare) shade[i] = best * 255;
      this.relic.children[1].visible = best > 0.08;
    }
    this.veilMap.needsUpdate = true;
  }
  stance(rig, { moved = 0, t = 0, act = 0, kind, dt }) {
    rig.phase += moved * dt * 3.4 / Math.sqrt(rig.size);
    const go = Math.min(1, moved / 1.2), s = Math.sin(rig.phase) * 0.75 * go, hover = rig.floats ? Math.sin(t * 2.4 + rig.phase) * 0.07 + 0.12 : 0;
    if (rig.legL) rig.legL.rotation.x = s;
    if (rig.legR) rig.legR.rotation.x = -s;
    rig.hull.position.y = Math.abs(Math.cos(rig.phase)) * 0.04 * go * rig.size + hover;
    if (rig.armL) rig.armL.rotation.set(-s * 0.8 - rig.reach, 0, 0);
    if (rig.armR) rig.armR.rotation.set(s * 0.8 - rig.reach, 0, 0);
    if (rig.tail) { rig.tail.rotation.y = Math.sin(t * 9 + rig.phase) * 0.5; rig.armL.rotation.x = -s; rig.armR.rotation.x = s; }
    rig.hull.rotation.x = rig.lean * go * 1.2;
    rig.hull.rotation.z = 0;
    if (rig.head) rig.head.rotation.set(0, Math.sin(t * 0.9 + rig.phase * 0.1) * 0.12, 0);
    if (!kind) return;
    // act runs from 0 to 1. The blow lands at about 0.4.
    const lift = act < 0.4 ? act / 0.4 : 1 - (act - 0.4) / 0.6, hit = act > 0.4 ? 1 - (act - 0.4) / 0.6 : 0;
    if (kind === 'swing' || kind === 'bite' || kind === 'slam') { if (rig.armR) rig.armR.rotation.set(act < 0.4 ? -2.6 * lift : -0.2 - 0.8 * hit, 0, act < 0.4 ? -0.4 * lift : 0.7 * hit); if (kind === 'slam' && rig.armL) rig.armL.rotation.x = act < 0.4 ? -2.6 * lift : -0.9 * hit; rig.hull.rotation.x += act < 0.4 ? -0.18 * lift : 0.32 * hit; }
    else if (kind === 'bow') { rig.armL.rotation.set(-1.5, 0.1, 0); rig.armR.rotation.set(-1.4, 0, act < 0.4 ? 0.6 * lift : 0); }
    else if (kind === 'cast' || kind === 'shoot' || kind === 'lob' || kind === 'call') { if (rig.armR) rig.armR.rotation.x = kind === 'call' ? -2.8 * lift : -1.7 * lift; if (rig.armL && kind !== 'shoot') rig.armL.rotation.x = -2.4 * lift; }
    else if (kind === 'run') { if (rig.armL && !rig.tail) { rig.armL.rotation.x = 0.9; rig.armR.rotation.x = 0.9; } rig.hull.rotation.x += act < 0.4 ? -0.25 : 0.35; }
    else if (kind === 'roll') { rig.hull.rotation.x = act * TAU; rig.hull.position.y = 0.35 * Math.sin(act * Math.PI); }
    else if (kind === 'burst') rig.hull.scale.setScalar(rig.size * (1 + act * 0.5 + Math.sin(t * 40) * 0.05));
  }
  aim(rig, face, dt) {
    const to = Math.PI / 2 - face, now = rig.root.rotation.y;
    rig.root.rotation.y = now + (((to - now + Math.PI) % TAU + TAU) % TAU - Math.PI) * (1 - Math.exp(-16 * dt));
  }
  // Keeps one model for each thing in a list, and drops those that are gone.
  keep(map, list, make) {
    const now = new Set(list);
    for (const [k, m] of map) if (!now.has(k)) { (m.root ?? m).removeFromParent(); m.own?.forEach(o => o.dispose()); map.delete(k); }
    for (const k of list) if (!map.has(k)) { const m = make(k); map.set(k, m); this.place.add(m.root ?? m); }
  }
  draw(sim, dt, frozen) {
    if (sim.here !== this.here) this.begin(sim);
    const { me } = sim, { map, foes } = sim.here;
    this.time += dt;
    const t = this.time;
    if (!frozen) this.reveal(dt);
    this.dress(sim);
    this.drawHero(sim, dt, t);
    this.keep(this.rigs, foes.filter(f => !f.dead), f => {
      const rig = makeRig(f.id === 'ringer' ? `ringer ${sim.hero.cls}` : f.id, f.id === 'ringer' ? () => lookalike(sim.hero.cls) : CREATURES[f.id]);
      if (f.id === 'ringer') (sim.hero.cls === 'poacher' ? rig.armL : rig.armR).add(heldWeapon({ kind: sim.cls.weapon, tier: 4, rarity: 3 }));
      if (f.rank || f.boss) {
        rig.halo = new THREE.Mesh(this.rim, this.haloPaint(f));
        rig.halo.scale.setScalar(f.r + 0.25);
        rig.halo.position.y = 0.03;
        rig.root.add(rig.halo);
      }
      rig.size *= [1, 1.14, 1.35][f.rank];
      rig.hull.scale.setScalar(rig.size);
      rig.root.rotation.y = Math.PI / 2 - f.face;
      return rig;
    });
    for (const [f, rig] of this.rigs) {
      const see = sim.litAt(f);
      rig.root.visible = see;
      if (!see) continue;
      rig.root.position.set(f.x, 0, f.y);
      this.aim(rig, f.face, dt);
      const m = f.flash > 0 ? MATTER.struck : f.stun > 0 || f.slow > 0.1 ? MATTER.frozen : MATTER.plain;
      if (rig.skins[0].material !== m) rig.skins.forEach(s => { s.material = m; });
      const a = f.act;
      if (rig.wasBurst) { rig.hull.scale.setScalar(rig.size); rig.wasBurst = false; }
      if (a?.kind === 'burst') rig.wasBurst = true;
      this.stance(rig, { moved: f.stun > 0 ? 0 : f.moved ?? 0, t, act: a ? (a.t < a.at ? (a.t / a.at) * 0.4 : 0.4 + ((a.t - a.at) / Math.max(0.01, a.dur - a.at)) * 0.6) : 0, kind: a?.kind, dt });
      // What is struck gives a little.
      const flat = f.flash > 0 && a?.kind !== 'burst';
      if (flat || rig.flat) rig.hull.scale.set(rig.size * (flat ? 1.07 : 1), rig.size * (flat ? 0.9 : 1), rig.size * (flat ? 1.07 : 1));
      rig.flat = flat;
      if (f.def.ai === 'flee' && Math.random() < dt * 14) this.burst(f.x, 0.9, f.y, 0xffd24a, 1, { speed: 0.7, up: 1.5, life: 0.6, size: 0.06 });
      if (f.burnLeft > 0 && Math.random() < dt * 8) this.burst(f.x, 0.7, f.y, 0xff9a3d, 1, { speed: 0.5, up: 1.5, fall: 0, size: 0.08 });
    }
    this.drawThings(sim, t);
    this.drawFlying(sim, dt, t);
    this.drawFading(dt);
    this.drawPick(sim);
    this.drawAir(sim, dt);
    this.lightUp(sim, dt, t);
    this.moveCamera(sim, dt);
    this.renderer.render(this.scene, this.camera);
    this.drawOver(sim, dt);
  }
  // A ring round what the pointer is on.
  drawPick(sim) {
    if (!this.pick) { this.pick = new THREE.Mesh(this.rim, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })); this.scene.add(this.pick); }
    const o = this.hover;
    this.pick.visible = !!o && !o.dead && !o.used;
    if (!this.pick.visible) return;
    this.pick.material.color.setHex(o.life ? 0xff8a6a : 0xffe9b0);
    this.pick.position.set(o.x, 0.045, o.y);
    this.pick.scale.setScalar(o.life ? o.r + 0.15 : { person: 0.5, way: 0.95, down: 1.2, portal: 0.6, gong: 0.6 }[o.type] ?? 0.55);
  }
  // Dust, drips, spores, embers: a few at a time, near the hero and only where it is light.
  drawAir(sim, dt) {
    const f = sim.here.map.floor, { me } = sim;
    if (me.moved > 2 && Math.random() < dt * 7) this.burst(me.x, 0.05, me.y, this.theme.ground, 1, { speed: 0.5, up: 0.8, fall: 1.5, life: 0.5, size: 0.08 });
    if (f < 0 && Math.random() < dt * 7) this.burst(6.7, 3, 10, 0x77727c, 1, { speed: 0.12, up: 0.9, fall: -0.1, life: 2.6, size: 0.2 });
    if (Math.random() > dt * 9) return;
    const x = me.x + (Math.random() - 0.5) * 15, y = me.y + (Math.random() - 0.5) * 15;
    if (f >= 0 && !sim.litAt({ x, y })) return;
    if (f === 3) this.burst(x, 2.6, y, 0xffffff, 1, { speed: 0.3, up: 0, fall: 0.35, life: 3, size: 0.055 });
    else if (f === 1) this.burst(x, 2.6, y, 0x9fe6e0, 1, { speed: 0.02, up: 0, fall: 7, life: 1, size: 0.05 });
    else if (f === FURNACE) this.burst(x, 0.1, y, Math.random() < 0.5 ? 0xff7a1e : 0xffc34d, 1, { speed: 0.5, up: 1, fall: -0.4, life: 2.2, size: 0.05 });
    else this.burst(x, 0.3 + Math.random() * 1.4, y, { [-1]: 0xe8ff9a, 0: 0x8f8ba0, 2: 0xc8ff8a, 5: 0xf0e6c8, 6: 0xb08a3c, 7: 0xffe9a0 }[f], 1, { speed: 0.35, up: 0.25, fall: 0, life: 3, size: 0.045 });
  }
  haloPaint(f) {
    this.halos ??= [0x6fa8ff, 0xffd24a, 0xff5a3d].map(color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    return this.halos[f.boss ? 2 : f.rank - 1];
  }
  drawHero(sim, dt, t) {
    const { me } = sim, rig = this.heroRig, { act } = me;
    rig.root.position.set(me.x, 0, me.y);
    this.aim(rig, me.face, dt);
    const kind = !act ? undefined : act.roll ? 'roll' : act.dash ? 'run' : act.cast !== undefined ? 'cast' : sim.hero.cls === 'poacher' ? 'bow' : sim.hero.cls === 'witch' ? 'shoot' : 'swing';
    this.stance(rig, { moved: me.dead ? 0 : me.moved ?? 0, t, act: act ? Math.min(1, act.t / act.dur) : 0, kind, dt });
    rig.fall = ease(rig.fall ?? 0, me.dead ? 1 : 0, me.dead ? 5 : 40, dt);
    if (rig.fall > 0.01) { rig.hull.rotation.x = -rig.fall * 1.5; rig.hull.position.y = 0.12 * rig.fall; }
    const m = me.hurt > 0.1 ? MATTER.struck : me.slow > 0 ? MATTER.frozen : MATTER.plain;
    if (rig.skins[0].material !== m) rig.skins.forEach(s => { s.material = m; });
    // The ghostly axes, the storm and the way home.
    const n = me.axes?.n ?? 0;
    this.ghosts ??= [0, 1].map(() => { const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }); put(g, BOX, glow, [0, 0, 0], [0.05, 0.05, 0.9]); put(g, BOX, glow, [0.2, 0, 0.3], [0.4, 0.04, 0.34]); this.scene.add(g); return g; });
    this.ghosts.forEach((g, i) => { g.visible = i < n; if (i < n) { const a = me.axes.a + (i * TAU) / n; g.position.set(me.x + Math.cos(a) * me.axes.r, 0.6, me.y + Math.sin(a) * me.axes.r); g.rotation.y = -a * 3; } });
    if (!this.cloud) { this.cloud = new THREE.Group(); const grey = paint(0x4a4666, { clear: 0.8 }); for (const p of [[0, 0, 0, 0.5], [0.45, -0.05, 0.1, 0.36], [-0.42, -0.04, 0.05, 0.38], [0.1, 0.05, -0.35, 0.36]]) put(this.cloud, BALL, grey, p, [p[3], p[3] * 0.55, p[3]]); this.scene.add(this.cloud); }
    this.cloud.visible = !!me.storm;
    this.cloud.position.set(me.x, 2.5 + Math.sin(t * 2) * 0.08, me.y);
    if (me.recall > 0 && Math.random() < dt * 60) this.burst(me.x + Math.random() - 0.5, 0.1, me.y + Math.random() - 0.5, 0x9fd8ff, 1, { speed: 0.3, up: 3.5, fall: 0 });
    if (me.hue > 0 && Math.random() < dt * 12) this.burst(me.x, 0.3, me.y, 0xffe06a, 1, { speed: 1, up: 2, fall: 0 });
    this.keep(this.pets, sim.pets, () => makeRig('hound', CREATURES.hound));
    for (const [p, dog] of this.pets) { dog.root.position.set(p.x, 0, p.y); this.aim(dog, p.face, dt); this.stance(dog, { moved: p.moved ?? 0, t, act: 1 - (p.bite ?? 0) / 0.2, kind: p.bite > 0 ? 'run' : undefined, dt }); }
    // Whoever came along. Knocked down, they lie on their back.
    this.keep(this.mates, sim.mate ? [sim.mate] : [], m => makeRig(`mate ${m.id}`, m.id === 'cat' ? CREATURES.cat : PERSONS[m.def.look]));
    for (const [m, rig] of this.mates) {
      const { act } = m;
      rig.root.position.set(m.x, 0, m.y);
      this.aim(rig, m.face, dt);
      this.stance(rig, { moved: m.moved, t, act: act ? Math.min(1, act.t / act.dur) : 0, kind: act?.kind, dt });
      if (m.down > 0) { rig.hull.rotation.x = -1.5; rig.hull.position.y = 0.16; }
      for (const s of rig.skins) s.material = m.flash > 0 ? MATTER.struck : MATTER.plain;
    }
    // Somebody who is being led to the stairs.
    this.keep(this.guests, sim.here.guest ? [sim.here.guest] : [], g => makeRig(`person ${g.id}`, PERSONS[g.id]));
    for (const [g, rig] of this.guests) { rig.root.position.set(g.x, 0, g.y); this.aim(rig, g.face, dt); this.stance(rig, { moved: g.moved, t, act: 0, dt }); }
    this.keep(this.traps, sim.traps, () => mergedMesh([part(HOOP, IRON2, [0, 0.05, 0], [0.32, 0.32, 0.3], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(SPIKE, IRON, [Math.cos(i * 0.785) * 0.3, 0.12, Math.sin(i * 0.785) * 0.3], [0.04, 0.15, 0.04])), part(ROD, 0xb8433a, [0, 0.05, 0], [0.09, 0.04, 0.09])]));
    for (const [p, m2] of this.traps) m2.position.set(p.x, 0, p.y);
  }
  drawThings(sim, t) {
    const { things, floor, seed } = sim.here.map;
    this.keep(this.things, things, thing => {
      if (thing.type === 'lost') { const g = TASKS[thing.task](); g.add(makeRig(`person ${thing.id}`, PERSONS[thing.id]).root); g.rotation.y = Math.PI / 4; g.position.set(thing.x, 0, thing.y); return g; }
      const m = thing.type === 'person' ? makeRig(`person ${thing.id}`, PERSONS[thing.id]).root : thing.type === 'shrine' ? THINGS.shrine(SHRINES[thing.shrine].color, thing.used) : thing.type === 'down' && floor < 0 ? THINGS.crack() : THINGS[thing.type](thing.used);
      m.position.set(thing.x, 0, thing.y);
      if (thing.type === 'person') m.rotation.y = Math.PI / 4;
      if (thing.type === 'chest' || thing.type === 'stash') m.rotation.y = Math.PI / 4;
      m.used = thing.used;
      return m;
    });
    for (const [thing, m] of this.things) {
      if (m.used !== thing.used) { m.removeFromParent(); this.things.delete(thing); continue; }
      const i = Math.floor(thing.y) * sim.here.map.grid.w + Math.floor(thing.x);
      m.visible = floor < 0 || sim.here.lit[i] === 1 || (sim.here.seen[i] === 1 && thing.type !== 'urn');
      if (thing.type === 'shrine' && !thing.used && m.children[1]) m.children[1].position.y = Math.sin(t * 2) * 0.05;
      if (thing.type === 'portal') m.rotation.y = Math.PI / 4 + Math.sin(t) * 0.1;
      if (thing.type === 'fire') { m.children[1].scale.set(1 + Math.sin(t * 11) * 0.06, 1 + Math.sin(t * 8) * 0.12, 1); }
    }
  }
  drawFlying(sim, dt, t) {
    this.keep(this.shots, sim.here.shots, b => {
      const [plain, lit] = this.shotLooks[b.look] ?? this.shotLooks.bone;
      if (!built.has(`shot ${b.look}`)) built.set(`shot ${b.look}`, { plain: plain.length ? THREE.mergeGeometries(plain) : null, lit: lit.length ? THREE.mergeGeometries(lit) : null });
      const g = built.get(`shot ${b.look}`);
      return new THREE.Mesh(g.plain ?? g.lit, g.plain ? MATTER.struck : MATTER.glow);
    });
    for (const [b, m] of this.shots) {
      m.position.set(b.x, 0.62, b.y);
      m.rotation.set(0, Math.PI / 2 - b.a, b.look === 'arrow' ? 0 : t * 9);
      if (b.look === 'bone') m.rotation.x = t * 14;
      m.visible = sim.litAt(b);
      if (b.look === 'fire' && Math.random() < dt * 30) this.burst(b.x, 0.62, b.y, 0xff8a2d, 1, { speed: 0.4, up: 0.5, fall: 0, life: 0.3 });
    }
    this.keep(this.zones, sim.here.zones, z => {
      const c = z.fuse > 0 && z.foe ? 0xff4a2d : LOOKS[z.look] ?? 0xffffff, g = new THREE.Group();
      const paintOf = opacity => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false });
      g.fill = new THREE.Mesh(this.disc, paintOf(0.3));
      g.edge = new THREE.Mesh(this.rim, paintOf(0.8));
      g.own = [g.fill.material, g.edge.material];
      g.edge.position.y = 0.01;
      g.add(g.fill, g.edge);
      if (z.look === 'bramble') {
        const n = Math.round(z.r * z.r * 5);
        const list = Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = Math.sqrt(i / n) * z.r * 0.95; return part(SPIKE, [0x4a7a2c, 0x5f8f35, 0x3b6326][i % 3], [Math.cos(a) * d, 0.18, Math.sin(a) * d], [0.06, 0.4 + (i % 4) * 0.09, 0.06], [Math.sin(i) * 0.5, 0, Math.cos(i * 1.7) * 0.5]); });
        const shape = THREE.mergeGeometries(list);
        g.thorns = new THREE.Mesh(shape, MATTER.plain);
        g.thorns.castShadow = true;
        g.own.push(shape);
        g.add(g.thorns);
      }
      return g;
    });
    for (const [z, g] of this.zones) {
      g.position.set(z.x, 0.035, z.y);
      const waiting = z.fuse > 0;
      if (!waiting && z.foe && !g.lit) { g.lit = true; const c = LOOKS[z.look] ?? 0xff5a3d; g.fill.material.color.setHex(c); g.edge.material.color.setHex(c); }
      g.fill.scale.setScalar(waiting ? z.r * (1 - z.fuse / z.warn) : z.r);
      g.edge.scale.setScalar(z.r);
      g.fill.material.opacity = waiting ? (z.foe ? 0.42 : 0.15) : 0.2 + Math.sin(t * 6) * 0.05;
      g.edge.material.opacity = waiting ? (z.foe ? 0.95 : 0.2) : 0.35;
      if (g.thorns) g.thorns.scale.y = Math.min(1, z.t * 5, z.left * 3);
      if (!waiting && z.look === 'fire' && Math.random() < dt * 14 * z.r) { const a = Math.random() * TAU, d = Math.random() * z.r; this.burst(z.x + Math.cos(a) * d, 0.1, z.y + Math.sin(a) * d, Math.random() < 0.5 ? 0xff8a2d : 0xffc34d, 1, { speed: 0.2, up: 2, fall: 0, size: 0.12 }); }
      if (!waiting && (z.look === 'gas' || z.look === 'poison') && Math.random() < dt * 9 * z.r) { const a = Math.random() * TAU, d = Math.random() * z.r; this.burst(z.x + Math.cos(a) * d, 0.1, z.y + Math.sin(a) * d, 0x9be04a, 1, { speed: 0.2, up: 1, fall: 0, size: 0.1 }); }
      if (z.look === 'volley' && Math.random() < dt * 60) { const a = Math.random() * TAU, d = Math.random() * z.r; this.bolts.push({ x: z.x + Math.cos(a) * d - 0.6, y: z.y + Math.sin(a) * d - 0.3, h: 3.4, tx: z.x + Math.cos(a) * d, ty: z.y + Math.sin(a) * d, t: 0, arrow: true }); }
    }
    this.keep(this.drops, sim.here.drops, d => {
      const g = d.item ? new THREE.Group() : d.gold ? mergedMesh([0, 1, 2, 3].map(i => part(ROD, GOLD, [Math.cos(i * 2) * 0.08, 0.03 + i * 0.02, Math.sin(i * 2) * 0.08], [0.08, 0.03, 0.08]))) : mergedMesh([], [part(BALL, 0xff4a4a, [0, 0.2, 0], [0.13]), part(BALL, 0xffb0a0, [0.04, 0.25, 0.04], [0.04])]);
      if (d.item) {
        g.own = [];
        if (d.item.slot === 'weapon') { const m = heldWeapon(d.item); m.position.y = 0.42; m.rotation.x = 0.1; g.add(m); } else {
          const color = setOf(d.item) ? 0x4fb86c : [0x8a8580, 0x5d7fc9, 0xc9a93a, 0xe07a2a][d.item.rarity];
          g.add(mergedMesh(d.item.slot === 'ring' || d.item.slot === 'neck' ? [part(HOOP, GOLD, [0, 0.09, 0], [0.1, 0.1, 0.12], [1.2, 0, 0]), part(GEM, color, [0, 0.17, 0.03], [0.05])] : [part(BOX, color, [0, 0.09, 0], [0.32, 0.16, 0.26]), part(BOX, WOOD2, [0, 0.12, 0], [0.34, 0.05, 0.1])]));
        }
        if (d.item.rarity > 1) {
          const m = new THREE.MeshBasicMaterial({ color: colorOf(d.item), transparent: true, opacity: d.item.rarity === 3 ? 0.5 : 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
          g.own.push(m);
          const beam = put(g, this.shaft, m, [0, d.item.rarity === 3 ? 3 : 1.2, 0], [d.item.rarity === 3 ? 1.4 : 0.8, d.item.rarity === 3 ? 6 : 2.4, d.item.rarity === 3 ? 1.4 : 0.8]);
          beam.castShadow = false;
        }
      }
      return g;
    });
    for (const [d, g] of this.drops) {
      const k = Math.min(1, d.t / 0.35);
      g.position.set(d.fx + (d.x - d.fx) * k, Math.sin(k * Math.PI) * 0.9, d.fy + (d.y - d.fy) * k);
      g.rotation.y = d.item ? d.x * 3 : t * 2;
      g.visible = sim.here.seen[Math.floor(d.y) * sim.here.map.grid.w + Math.floor(d.x)] === 1;
    }
    // Bits and bolts share one crowd of little boxes.
    const o = this.moved;
    let n = 0;
    for (const b of this.bitList) {
      b.t += dt;
      b.vy -= b.fall * dt;
      b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt;
      if (n >= 420) continue;
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(b.t * 7, b.t * 5, 0);
      o.scale.setScalar(b.size * Math.max(0, 1 - b.t / b.life));
      o.updateMatrix();
      this.bits.setMatrixAt(n, o.matrix);
      this.bits.setColorAt(n++, this.tint.setHex(b.color));
    }
    this.bitList = this.bitList.filter(b => b.t < b.life);
    for (const b of this.bolts) {
      b.t += dt;
      const steps = b.arrow ? 1 : 6, part0 = b.arrow ? Math.min(1, b.t / 0.16) : 0;
      let px = b.x + (b.tx - b.x) * part0, py = b.h * (1 - part0) + 0.2, pz = b.y + (b.ty - b.y) * part0;
      for (let i = 1; i <= steps && n < 420; i++) {
        const k = b.arrow ? Math.min(1, part0 + 0.16) : i / steps, shake = b.arrow || i === steps ? 0 : 0.28;
        const x = b.x + (b.tx - b.x) * k + (Math.random() - 0.5) * shake, y = b.arrow ? b.h * (1 - k) + 0.05 : b.h + (0.6 - b.h) * k + (Math.random() - 0.5) * shake, z = b.y + (b.ty - b.y) * k + (Math.random() - 0.5) * shake;
        o.position.set((x + px) / 2, (y + py) / 2, (z + pz) / 2);
        o.up.set(0, 1, 0.01);
        o.lookAt(x, y, z);
        o.scale.set(0.045, 0.045, Math.hypot(x - px, y - py, z - pz) || 0.01);
        o.updateMatrix();
        this.bits.setMatrixAt(n, o.matrix);
        this.bits.setColorAt(n++, this.tint.setHex(b.arrow ? 0xf1ead8 : 0xd8ccff));
        px = x; py = y; pz = z;
      }
    }
    this.bolts = this.bolts.filter(b => b.t < (b.arrow ? 0.18 : 0.14));
    this.bits.count = n;
    this.bits.instanceMatrix.needsUpdate = true;
    this.bits.instanceColor.needsUpdate = true;
  }
  drawFading(dt) {
    for (const f of this.fading) {
      f.t += dt;
      const k = Math.min(1, f.t / f.life);
      if (f.rig) {
        f.rig.hull.rotation.x = -Math.min(1, k * 2.4) * 1.5;
        f.rig.hull.rotation.z = f.spin * Math.min(1, k * 2);
        f.rig.root.position.y = k > 0.55 ? -(k - 0.55) * 1.3 * f.rig.size : 0;
      } else {
        const s = f.from + (f.to - f.from) * (1 - (1 - k) ** 2);
        f.m.scale.set(s, f.tall ?? s, s);
        f.m.material.opacity = f.opacity * (1 - k);
      }
      if (k >= 1) { f.m.removeFromParent(); if (!f.rig) f.m.material.dispose(); }
    }
    this.fading = this.fading.filter(f => f.t < f.life);
  }
  lightUp(sim, dt, t) {
    const { me } = sim, village = sim.village, flicker = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.02;
    this.lamp.position.set(me.x - 0.3, 1.9, me.y - 0.3);
    this.lamp.intensity = (village ? 5 : 15) * flicker * (me.dead ? 0.3 : 1);
    this.uniforms.uHero.value.set(me.x, 0, me.y);
    this.flare.intensity = ease(this.flare.intensity, 0, 9, dt);
    const near = village ? [{ x: 15, y: 13.5 }, { x: 8.8, y: 12.6 }, { x: 15, y: 6.2, cold: true }] : this.torches.map(o => ({ o, d: Math.hypot(o.x - me.x, o.y - me.y) })).sort((a, b) => a.d - b.d).slice(0, LAMPS).filter(e => e.d < 15).map(e => e.o);
    this.lamps.forEach((l, i) => {
      const o = near[i];
      if (!o) { l.intensity = 0; return; }
      if (l.at !== o && !village) { l.at = o; l.intensity = 0; }
      l.position.set(o.x + (o.low ? 0 : 0.35), o.low ? 0.6 : 1.15, o.y + (o.low ? 0 : 0.35));
      l.color.setHex(o.cold ? 0x8a6aff : this.theme.torch);
      l.intensity = ease(l.intensity, (village ? 9 : 7) * (1 + Math.sin(t * 12 + i * 2) * 0.1), 6, dt);
    });
    for (const o of this.torches) if (o.m) {
      const c = Math.floor(o.y) * sim.here.map.grid.w + Math.floor(o.x);
      o.m.visible = sim.here.seen[c] === 1;
      if (o.m.children[1]) o.m.children[1].scale.y = 1 + Math.sin(t * 13 + o.x) * 0.05;
    }
    if (this.pools) this.water.emissiveIntensity = (sim.here.map.floor === FURNACE ? 0.85 : 0.25) + Math.sin(t * 1.7) * 0.08;
    // The shadow map moves in whole steps, or shadows would crawl.
    const x = Math.round(me.x), z = Math.round(me.y);
    this.sun.position.set(x - 9, 20, z - 3);
    this.sun.target.position.set(x, 0, z);
  }
  moveCamera(sim, dt) {
    const { me } = sim, k = this.snap ? 1 : 1 - Math.exp(-9 * dt);
    this.snap = false;
    // A glance at a boss that wakes, and back.
    let gx = me.x, gz = me.y;
    if (this.peek) {
      const { foe } = this.peek, part = 0.5 * Math.sin(Math.min(1, (this.peek.t += dt) / 1.8) * Math.PI);
      gx += Math.max(-4, Math.min(4, (foe.x - me.x) * part)); gz += Math.max(-4, Math.min(4, (foe.y - me.y) * part));
      if (this.peek.t >= 1.8 || foe.dead) this.peek = null;
    }
    this.look.x += (gx - this.look.x) * k;
    this.look.z += (gz - this.look.z) * k;
    if (Math.hypot(me.x - this.look.x, me.y - this.look.z) > 8) { this.look.x = me.x; this.look.z = me.y; }
    const tall = this.size.h / this.size.w, far = (18.5 + Math.max(0, tall - 0.8) * 9) * this.zoom;
    this.shake = ease(this.shake, 0, 7, dt);
    const j = this.still ? 0 : this.shake, sx = (Math.random() - 0.5) * j, sz = (Math.random() - 0.5) * j;
    this.camera.position.set(this.look.x + far * 0.62 * SLANT + sx, far * 0.785, this.look.z + far * 0.62 * SLANT + sz);
    this.camera.lookAt(this.look.x + sx, 0.3, this.look.z + sz);
    this.camera.updateMatrixWorld();
  }

  // ---- between the page and the ground ----
  toScreen(x, y, h = 0) {
    this.v.set(x, h, y).project(this.camera);
    return { x: ((this.v.x + 1) / 2) * this.size.w, y: ((1 - this.v.y) / 2) * this.size.h, off: this.v.z > 1 || Math.abs(this.v.x) > 1.1 || Math.abs(this.v.y) > 1.1 };
  }
  toGround(px, py) {
    this.v.set((px / this.size.w) * 2 - 1, 1 - (py / this.size.h) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    const k = -this.camera.position.y / this.v.y;
    return { x: this.camera.position.x + this.v.x * k, y: this.camera.position.z + this.v.z * k };
  }
  foeAt(px, py) {
    let best = null;
    for (const f of this.sim.here.foes) {
      if (f.dead || !this.sim.litAt(f)) continue;
      const p = this.toScreen(f.x, f.y, 0.55 * (f.boss ? 1.7 : 1)), one = this.toScreen(f.x, f.y, 1.55 * (f.boss ? 1.7 : 1)), d = Math.hypot(p.x - px, p.y - py) / Math.max(18, Math.abs(one.y - p.y) * (0.7 + f.r * 0.6));
      if (d < 1 && (!best || d < best.d)) best = { f, d };
    }
    return best?.f ?? null;
  }
  // An arrow over the place to go to next, or at the edge of the view on the side where it lies.
  drawGoal(sim) {
    const o = this.goal, { pen } = this, { w, h } = this.size;
    if (!o || between(o, sim.me) < 2.2) return;
    const p = this.toScreen(o.x, o.y, o.high ?? 1.1), box = { l: 60, r: w - 60, t: Math.min(h * 0.34, 210), b: h - Math.min(h * 0.3, 190) }, bob = Math.sin(this.time * 4) * 4;
    let { x, y } = p, a = Math.PI / 2;
    if (p.off || x < box.l || x > box.r || y < box.t || y > box.b) {
      // Behind the camera the picture is turned round, so the way there is worked out on the ground.
      const dx = o.x - sim.me.x, dy = o.y - sim.me.y, c = { x: w / 2, y: h / 2 };
      a = Math.atan2((dx + dy) * 0.75, dx - dy);
      const k = Math.min(Math.abs(((Math.cos(a) > 0 ? box.r : box.l) - c.x) / (Math.cos(a) || 1e-6)), Math.abs(((Math.sin(a) > 0 ? box.b : box.t) - c.y) / (Math.sin(a) || 1e-6)));
      x = c.x + Math.cos(a) * k;
      y = c.y + Math.sin(a) * k;
    }
    pen.save();
    pen.translate(x + Math.cos(a) * bob, y + Math.sin(a) * bob);
    pen.rotate(a);
    pen.beginPath();
    pen.moveTo(13, 0); pen.lineTo(-8, -11); pen.lineTo(-3, 0); pen.lineTo(-8, 11);
    pen.closePath();
    pen.lineWidth = 4;
    pen.strokeStyle = '#000b';
    pen.stroke();
    pen.fillStyle = '#ffd24a';
    pen.fill();
    pen.restore();
  }
  drawOver(sim, dt) {
    const { pen } = this, { w, h } = this.size;
    pen.clearRect(0, 0, w, h);
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    for (const f of sim.here.foes) {
      if (f.dead || f.boss || !f.awake || (f.life >= f.max && !f.rank) || !sim.litAt(f)) continue;
      const p = this.toScreen(f.x, f.y, 1.25 * (f.rank ? 1.35 : 1) * (f.def.r > 0.5 ? 1.25 : 1));
      if (p.off) continue;
      const wide = f.rank ? 54 : 32;
      pen.fillStyle = '#000a';
      pen.fillRect(p.x - wide / 2 - 1, p.y - 1, wide + 2, f.rank ? 7 : 5);
      pen.fillStyle = f.rank === 2 ? '#ffd24a' : f.rank ? '#7fb0ff' : '#e0523f';
      pen.fillRect(p.x - wide / 2, p.y, wide * Math.max(0, f.life / f.max), f.rank ? 5 : 3);
      if (f.rank === 2) { pen.font = '700 13px Georgia, serif'; pen.lineWidth = 3; pen.strokeStyle = '#000b'; pen.strokeText(f.name, p.x, p.y - 6); pen.fillText(f.name, p.x, p.y - 6); }
    }
    if (sim.mate) {
      const m = sim.mate, p = this.toScreen(m.x, m.y, m.id === 'cat' ? 0.8 : 1.45);
      if (!p.off) {
        pen.fillStyle = '#000a';
        pen.fillRect(p.x - 19, p.y - 1, 38, 6);
        pen.fillStyle = m.down > 0 ? '#8a8596' : '#6fdc8c';
        pen.fillRect(p.x - 18, p.y, 36 * (m.down > 0 ? 1 - m.down / MATE_DOWN : m.life / m.max), 4);
      }
    }
    // A mark over whoever has something to tell.
    if (sim.village) for (const t of sim.here.map.things) {
      if (!sim.waiting(t)) continue;
      const p = this.toScreen(t.x, t.y, (t.type === 'person' ? 2.25 : 1.75) + Math.sin(this.time * 4) * 0.06);
      if (p.off) continue;
      pen.font = '900 30px Georgia, serif';
      pen.lineWidth = 5;
      pen.strokeStyle = '#2a1a08';
      pen.strokeText('!', p.x, p.y);
      pen.fillStyle = '#ffd24a';
      pen.fillText('!', p.x, p.y);
    }
    this.drawGoal(sim);
    for (const n of this.numbers) {
      n.t += dt;
      const p = this.toScreen(n.x, n.y, n.h + n.t * 1.1);
      if (p.off) continue;
      pen.globalAlpha = Math.min(1, (0.9 - n.t) * 3);
      pen.font = `800 ${n.big ? 23 : 15}px Georgia, serif`;
      pen.lineWidth = 3;
      pen.strokeStyle = '#000b';
      pen.strokeText(n.text, p.x, p.y);
      pen.fillStyle = n.color;
      pen.fillText(n.text, p.x, p.y);
    }
    pen.globalAlpha = 1;
    this.numbers = this.numbers.filter(n => n.t < 0.88);
  }
}
