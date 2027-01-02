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

// The models are in the library, shared/assets/.
const { box, ball } = Assets.kit('crabwise');
const FOE_SHAPES = Assets.table('shore-', ['crab', 'ghost', 'hermit', 'urchin', 'lobster']);
const CREW_SHAPES = Assets.table('sailor-', ['hand', 'harpooner', 'stoker', 'gunner']);
const giantShape = Assets.maker('shore-giant');
const FOE_SIZE = { crab: 1, ghost: 0.85, hermit: 1.35, urchin: 1.15, lobster: 1.35 };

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
    this.still = calm.matches;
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
    const random = dice(7).fraction;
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
    const post = Assets.make('causeway-post');
    place(posts, post, this.solid, o => (this.p.x = o.x)).castShadow = true;
    const lamp = Assets.make('causeway-lamp');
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
    for (const [type, shape] of Object.entries(FOE_SHAPES)) {
      this.foes[type] = this.crowd(shape(), type === 'crab' || type === 'ghost' ? 480 : 240);
      this.foes[type].setColorAt(0, this.c.set('#fff')); // creates the colour buffer
    }
    this.crew = {};
    for (const [type, shape] of Object.entries(CREW_SHAPES)) this.crew[type] = this.crowd(shape(), CREW_MAX);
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
        this.postShape ||= Assets.make('causeway-poles', ROAD);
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
        this.wreckShape ||= Assets.make('causeway-wreck');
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
    const shapes = giantShape(kind);
    const group = new THREE.Group();
    const body = new THREE.InstancedMesh(shapes.body, this.solid, 1);
    body.setMatrixAt(0, new THREE.Matrix4());
    body.setColorAt(0, new THREE.Color('#fff'));
    body.castShadow = true;
    body.frustumCulled = false;
    group.add(body);
    const claws = shapes.claws.map(shape => {
      const claw = new THREE.Mesh(shape, this.solid);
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
