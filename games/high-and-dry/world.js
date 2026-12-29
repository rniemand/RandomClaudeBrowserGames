// Everything three.js: the sea, the sky, the city and the camera. Reads the game and never changes it.
// The hill stands still and the sea goes down round it. The camera follows the sea, so the city seems to rise.

// How each sea looks at the start, after half the terraces and near the end. In between, the looks are mixed.
// top and low: the sky. el: height of the sun. night: how much lamps and stars show.
const LOOKS = {
  dawn: [
    { top: 0x33498c, low: 0xffb491, sun: 0xff9d66, el: 0.13, deep: 0x17476e, shal: 0x46b3ad, night: 0.7 },
    { top: 0x2f86d6, low: 0xc9ebf4, sun: 0xfff0cf, el: 0.6, deep: 0x0b6496, shal: 0x3fd0c6, night: 0 },
    { top: 0x2c2f70, low: 0xff9470, sun: 0xff8a55, el: 0.12, deep: 0x182c5c, shal: 0x2f98a0, night: 1 },
  ],
  lagoon: [
    { top: 0x2f7f86, low: 0xf6e3a8, sun: 0xffdf9a, el: 0.2, deep: 0x0d6a70, shal: 0x5fe0bb, night: 0.35 },
    { top: 0x1f9ac0, low: 0xd4f7e6, sun: 0xfffbe0, el: 0.75, deep: 0x068a92, shal: 0x74f0cf, night: 0 },
    { top: 0x123f5c, low: 0x8ff0c0, sun: 0xd8ffb0, el: 0.14, deep: 0x064a56, shal: 0x35d3a6, night: 1 },
  ],
  amber: [
    { top: 0x7a4a7c, low: 0xffc56a, sun: 0xffa53c, el: 0.12, deep: 0x5b3a62, shal: 0xe8a25e, night: 0.6 },
    { top: 0xd9854f, low: 0xffe3a6, sun: 0xffd27a, el: 0.36, deep: 0x8a4f5e, shal: 0xf5bb6b, night: 0.1 },
    { top: 0x4b2460, low: 0xff7a45, sun: 0xff6a30, el: 0.09, deep: 0x3b1f52, shal: 0xd8745a, night: 1 },
  ],
  ice: [
    { top: 0x4a66a8, low: 0xf3d4e2, sun: 0xffd9d0, el: 0.14, deep: 0x23507e, shal: 0x9ad8e6, night: 0.45 },
    { top: 0x74aee0, low: 0xf4fbff, sun: 0xffffff, el: 0.42, deep: 0x2d74a4, shal: 0xb2ecf2, night: 0 },
    { top: 0x0c1c44, low: 0x3f7f9c, sun: 0xb8e6ff, el: 0.25, deep: 0x0d2c50, shal: 0x5fc4cf, night: 1, aurora: 1 },
  ],
  rose: [
    { top: 0x7a5aa8, low: 0xffc2c8, sun: 0xffa7a0, el: 0.14, deep: 0x5c4a8c, shal: 0xf0a0b0, night: 0.5 },
    { top: 0x7fb4ea, low: 0xffe4e4, sun: 0xfff2e2, el: 0.6, deep: 0x5a7fbc, shal: 0xf7b9c0, night: 0 },
    { top: 0x3d2a72, low: 0xff86a4, sun: 0xff7d92, el: 0.11, deep: 0x38296c, shal: 0xd67ba4, night: 1 },
  ],
  night: [
    { top: 0x0b0f33, low: 0x4a4a92, sun: 0xb9c8ff, el: 0.35, deep: 0x0a1240, shal: 0x3f7fd0, night: 1, glow: 1 },
    { top: 0x0d1440, low: 0x5b63b8, sun: 0xcad6ff, el: 0.6, deep: 0x0b1650, shal: 0x4a9ae0, night: 1, glow: 1 },
    { top: 0x12093a, low: 0x8a4fa8, sun: 0xe0c0ff, el: 0.3, deep: 0x120a44, shal: 0x7a6af0, night: 1, glow: 1, aurora: 0.6 },
  ],
};
const ENDING = { top: 0x3d7fd0, low: 0xffd3a4, sun: 0xffd08a, el: 0.24, deep: 0x0f5a86, shal: 0x4fd0c4, night: 0.35 };
const COLOR_KEYS = ['top', 'low', 'sun', 'deep', 'shal'];

const SKY = `
uniform vec3 uTop, uLow, uSun, uSunAt;
vec3 skyAt(vec3 d) {
  vec3 c = mix(uLow, uTop, pow(smoothstep(-0.01, 0.42, d.y), 0.75));
  float s = max(dot(d, uSunAt), 0.0);
  return c + uSun * (pow(s, 5.0) * 0.16 + pow(s, 40.0) * 0.4) * smoothstep(-0.1, 0.05, d.y);
}
float rnd(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y);
}
`;
const MAP = 144; // width of the piece of ground that the sea knows about

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 1, 3000);
    this.composer = new THREE.EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new THREE.RenderPass(this.scene, this.camera));
    const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 1);
    const { setSize } = bloom;
    bloom.setSize = (w, h) => setSize.call(bloom, w / 2, h / 2); // looks the same and costs a quarter
    this.composer.addPass(bloom);
    this.composer.addPass(new THREE.OutputPass());

    // Shared by every shader.
    const color = () => ({ value: new THREE.Color() });
    this.u = { uTime: { value: 0 }, uSea: { value: 0 }, uNight: { value: 0 }, uTop: color(), uLow: color(), uSun: color(), uDeep: color(), uShal: color(), uSunAt: { value: new THREE.Vector3() }, uAurora: { value: 0 }, uGlow: { value: 0 }, uPour: { value: 0 }, uShore: { value: 6 }, uSpan: { value: 6 }, uBreath: { value: -1 }, uMark: { value: 0.7 }, uBand: { value: 0.08 }, uRush: { value: 0 }, uNear: { value: 20 }, uRings: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, 0)) } };
    this.calm = false;
    this.turn = 5.05; // where the camera is
    this.tilt = 0.15;
    this.zoom = 1;
    this.spinning = 0;
    this.shake = 0;
    this.quality = 0;
    this.covered = this.slide = 0.07; // how far up the city sits, as a share of the height
    this.pace = { seen: -90, sum: 0, before: 0 };
    this.nextRing = 0;
    this.crowds = {};
    this.shown = '';
    this.wonders = [];
    this.stage = -1;
    this.sea = 0.25;
    this.fall = 0;
    this.near = 8;
    this.look = null;

    this.lights();
    this.material = this.cityMaterial();
    this.hill = new THREE.Mesh(makeHill(), this.material);
    this.hill.castShadow = this.hill.receiveShadow = true;
    this.scene.add(this.hill);
    this.crowd('arch', layArches(), 0);
    this.citadel = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.citadel.position.y = TOP;
    this.citadel.castShadow = this.citadel.receiveShadow = true;
    this.scene.add(this.citadel);
    this.makeSky();
    this.makeSea();
    this.makeFalls();
    this.makeSpray();
    this.makeLife();
    this.makeRocks();
  }

  lights() {
    this.sunlight = new THREE.DirectionalLight(0xffffff, 3);
    this.sunlight.castShadow = true;
    this.sunlight.shadow.mapSize.set(2048, 2048);
    this.sunlight.shadow.normalBias = 0.06;
    this.sunlight.shadow.bias = -0.0006;
    this.skylight = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    this.scene.add(this.sunlight, this.sunlight.target, this.skylight);
  }

  // Matt colours that glow at night, pop up when built, and fade into the sea below its surface.
  cityMaterial(extra = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = `attribute float glow; attribute float born; uniform float uTime; varying float vGlow; varying vec3 vAt;\n${s.vertexShader}`
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float age = clamp((uTime - born) * 1.6, 0.0, 1.0);
            float pop = 1.0 + 2.7 * pow(age - 1.0, 3.0) + 1.7 * pow(age - 1.0, 2.0);
            transformed *= vec3(mix(0.4, 1.0, age), max(pop, 0.001), mix(0.4, 1.0, age));
          #endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vGlow = glow;
          vec4 at4 = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            at4 = instanceMatrix * at4;
          #endif
          vAt = (modelMatrix * at4).xyz;`);
      s.fragmentShader = `uniform float uTime, uSea, uNight, uRush, uNear; uniform vec3 uDeep, uShal, uLow; varying float vGlow; varying vec3 vAt;\n${s.fragmentShader}`
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * (vGlow < 0.0 ? -vGlow * (1.0 + 0.5 * uRush) : vGlow * uNight);')
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          float under = uSea - vAt.y;
          // Wet stone, just above the water.
          gl_FragColor.rgb *= 1.0 - 0.32 * smoothstep(-0.55, -0.1, under) * step(under, 0.0);
          if (under > 0.0) {
            vec2 q = vAt.xz * 1.3;
            float net = sin(q.x + sin(q.y * 1.3 + uTime * 0.9)) + sin(q.y * 1.1 + sin(q.x * 0.9 - uTime * 0.7));
            gl_FragColor.rgb += gl_FragColor.rgb * smoothstep(1.1, 2.0, net) * 0.8 * exp(-under * 0.5);
            gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(vec3(1.0), uShal * 1.6, 0.6), uDeep, 1.0 - exp(-under * 0.34));
          }
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uLow, 0.75 * smoothstep(100.0, 480.0, distance(vAt, cameraPosition) - uNear));`);
    };
    return m;
  }

  // ---------------------------------------------------------------- crowds of the same piece

  // `list` holds [piece, x, z, turn, size, tint, y?]. `born` is when each pops up.
  crowd(piece, list, born) {
    let c = this.crowds[piece];
    if (!c || c.instanceMatrix.count < list.length) {
      const g = c ? c.geometry : PIECES[piece]();
      if (c) {
        this.scene.remove(c);
        c.dispose();
      }
      const room = Math.ceil(list.length * 1.4) + 8;
      // A shape of its own, because three.js keeps the old attribute otherwise.
      const own = g.clone();
      own.setAttribute('born', new THREE.InstancedBufferAttribute(new Float32Array(room), 1));
      g.dispose();
      c = this.crowds[piece] = new THREE.InstancedMesh(own, this.material, room);
      c.setColorAt(0, new THREE.Color(1, 1, 1));
      c.castShadow = c.receiveShadow = true;
      c.frustumCulled = false;
      this.scene.add(c);
    }
    const it = new THREE.Object3D();
    const tint = new THREE.Color();
    const { array } = c.geometry.attributes.born;
    list.forEach(([, x, z, turn, size, color, y], i) => {
      pose(it, [x, y ?? groundAt(x, z), z], [size], [0, turn, 0]);
      it.updateMatrix();
      c.setMatrixAt(i, it.matrix);
      c.setColorAt(i, tint.set(color));
      array[i] = typeof born === 'number' ? born : born[i];
    });
    c.count = list.length;
    c.instanceMatrix.needsUpdate = c.instanceColor.needsUpdate = c.geometry.attributes.born.needsUpdate = true;
  }
  // Brings the city in line with the game. What is new or has changed pops up.
  build(sim) {
    const tiers = Object.fromEntries(KIND_IDS.map(k => [k, doubled(sim.levels[k])]));
    const now = Array.from({ length: LAST }, (_, i) => {
      const p = sim.plots[i];
      // Only the first five doublings show.
      return p ? `${p.kind}${p.grand ? '!' : ''}${Math.min(5, tiers[p.kind])}` : '';
    });
    const key = now.join() + sim.wonders.join();
    if (key === this.shown) return;
    const first = !this.shown;
    this.shown = key;
    const time = this.u.uTime.value;
    const lists = Object.fromEntries(Object.keys(PIECES).filter(k => k !== 'arch').map(k => [k, []]));
    const births = {};
    now.forEach((k, i) => {
      if (this.plots?.[i] !== k) (this.births ??= {})[i] = first ? -9 : time;
      layOut(i, sim.plots[i], Math.min(5, tiers[sim.plots[i]?.kind] ?? 0)).forEach((o, n) => {
        lists[o[0]].push(o);
        (births[o[0]] ??= []).push(this.births[i] + (first ? 0 : Math.min(0.7, n * 0.025)));
      });
    });
    this.plots = now;
    for (const o of laySummit()) {
      lists[o[0]].push(o);
      (births[o[0]] ??= []).push(-9);
    }
    for (const k in lists) if (lists[k].length || this.crowds[k]) this.crowd(k, lists[k], births[k] ?? 0);
    this.buildWonders(sim, first ? -9 : time);
    this.shadowsUntil = time + 1.6;
  }
  buildWonders(sim, time) {
    const same = this.wonders.length <= sim.wonders.length && this.wonders.every((w, i) => w.id === sim.wonders[i]);
    if (!same) {
      for (const w of this.wonders) this.scene.remove(w.group);
      this.wonders = [];
    }
    for (let i = this.wonders.length; i < sim.wonders.length && i < SITES.length; i++) {
      const id = sim.wonders[i];
      const site = SITES[i];
      const { still, spin, beam, at, axis, speed } = GREAT[id]();
      const group = pose(new THREE.Group(), [site.x, site.y, site.z], [site.size], [0, Math.PI / 2 - site.angle, 0]);
      const mesh = shape => {
        const m = new THREE.Mesh(shape, this.material);
        m.castShadow = m.receiveShadow = true;
        return m;
      };
      group.add(mesh(still));
      let moving = spin && mesh(spin);
      if (beam) {
        moving = new THREE.Group();
        const light = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        for (const s of [1, -1]) {
          const g = new THREE.CylinderGeometry(0.12, 2.6, 22, 20, 1, true);
          // Bright at the lamp, nothing at the far end.
          g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, (_, i) => (g.attributes.position.getY(i) > 0 ? [0.5, 0.4, 0.2] : [0, 0, 0])).flat()), 3));
          const cone = new THREE.Mesh(g, light);
          cone.rotation.z = (s * Math.PI) / 2;
          cone.position.x = s * 11;
          moving.add(cone);
        }
      }
      if (moving) {
        moving.position.set(...at);
        group.add(moving);
      }
      this.scene.add(group);
      this.wonders.push({ id, group, moving, axis, speed, born: time, size: site.size });
    }
  }

  // ---------------------------------------------------------------- sky and sea

  makeSky() {
    const material = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `${SKY}
        uniform vec3 uDeep; uniform float uTime, uNight, uAurora; varying vec3 vDir;
        float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return s; }
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = skyAt(d);
          float s = dot(d, uSunAt);
          c += uSun * smoothstep(0.9988, 0.9993, s) * 5.0;
          if (d.y > 0.0) {
            if (uNight > 0.02) {
              vec2 g = vec2(atan(d.z, d.x) * 60.0, asin(d.y) * 75.0);
              vec2 cell = floor(g);
              float r = rnd(cell);
              vec2 off = fract(g) - 0.5 - 0.6 * (vec2(rnd(cell + 3.0), rnd(cell + 7.0)) - 0.5);
              float star = step(0.86, r) * smoothstep(0.11, 0.0, length(off)) * (0.6 + 0.4 * sin(uTime * (1.0 + 3.0 * r) + r * 50.0));
              c += vec3(1.0, 0.95, 0.85) * star * uNight * smoothstep(0.03, 0.35, d.y) * 1.6;
            }
            if (uAurora > 0.01) {
              float x = atan(d.z, d.x);
              float wave = 0.13 + 0.05 * sin(x * 3.0 + uTime * 0.12) + 0.03 * sin(x * 7.0 - uTime * 0.2);
              float veil = exp(-pow((d.y - wave) * (d.y > wave ? 6.0 : 26.0), 2.0)) * (0.55 + 0.45 * noise(vec2(x * 26.0, uTime * 0.4)));
              c += mix(vec3(0.1, 0.95, 0.6), vec3(0.6, 0.25, 0.95), smoothstep(wave, wave + 0.18, d.y)) * veil * uAurora * 0.75;
            }
            // Clouds on a flat layer, lit from the side of the sun.
            vec2 p = d.xz / (d.y + 0.13) * 1.15 + uTime * 0.006;
            float a = fbm(p);
            float thick = smoothstep(0.5, 0.78, a);
            float lit = clamp((a - fbm(p + uSunAt.xz * 0.16)) * 3.2 + 0.55, 0.0, 1.0);
            vec3 cloud = mix(mix(uTop, uLow, 0.55), uLow * 0.55 + uSun * 0.62, lit);
            c = mix(c, cloud, thick * smoothstep(0.01, 0.1, d.y) * 0.85);
          }
          // Below the horizon it stands in for deep water, which the sea lets through.
          else c = mix(uLow, uDeep, smoothstep(0.0, 0.06, -d.y));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
    dome.frustumCulled = false;
    dome.renderOrder = -1;
    this.scene.add(dome);
  }
  makeSea() {
    const n = 384;
    const data = new Uint16Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = THREE.DataUtils.toHalfFloat(groundAt(((i + 0.5) / n - 0.5) * MAP, ((j + 0.5) / n - 0.5) * MAP));
    const map = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.HalfFloatType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const material = new THREE.ShaderMaterial({
      uniforms: Object.assign(this.u, { uMap: { value: map } }), transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `${SKY}
        uniform sampler2D uMap; uniform vec3 uDeep, uShal; uniform vec3 uRings[4];
        uniform float uTime, uSea, uNight, uGlow, uShore, uSpan, uBreath, uMark, uBand, uRush;
        varying vec3 vAt;
        float ground(vec2 p) { vec2 q = p / ${MAP.toFixed(1)} + 0.5; return any(greaterThan(abs(q - 0.5), vec2(0.499))) ? -60.0 : texture2D(uMap, q).r; }
        float dry(vec2 p) { return smoothstep(-0.25, 0.1, ground(p) - uSea); }
        void main() {
          vec2 p = vAt.xz;
          vec3 toEye = cameraPosition - vAt;
          float far = length(toEye);
          vec3 v = toEye / far;
          float t = uTime;
          // Ripples: a few long swells and finer noise that fades out with distance.
          float fine = 1.0 / (1.0 + far * 0.012);
          float drift = 5.0 * noise(p * 0.035);
          vec2 slope = 0.05 * fine * fine * vec2(cos(p.x * 0.23 + p.y * 0.11 + t * 0.7 + drift), cos(p.y * 0.27 - p.x * 0.08 + t * 0.6 + drift * 1.3));
          vec2 far2 = p * 0.09 + t * 0.06;
          slope += 0.09 * (vec2(noise(far2 + vec2(0.4, 0.0)), noise(far2 + vec2(0.0, 0.4))) - noise(far2));
          vec2 a = p * 0.55 + vec2(t * 0.22, -t * 0.13), b = p * 1.35 - vec2(t * 0.17, t * 0.29);
          slope += 0.16 * fine * (vec2(noise(a + vec2(0.4, 0.0)), noise(a + vec2(0.0, 0.4))) - noise(a));
          slope += 0.17 * fine * (vec2(noise(b + vec2(0.4, 0.0)), noise(b + vec2(0.0, 0.4))) - noise(b));
          vec3 n = normalize(vec3(-slope.x, 0.42, -slope.y));

          float depth = uSea - ground(p);
          float murk = 1.0 - exp(-max(depth, 0.0) * 0.32);
          float tones = noise(p * 0.07 + t * 0.03) * 0.5 + noise(p * 0.21 - t * 0.05) * 0.3;
          vec3 c = mix(uShal, uDeep, murk) * (0.78 + 0.5 * tones);
          vec3 back = reflect(-v, n);
          back.y = abs(back.y);
          float fresnel = 0.03 + 0.8 * pow(1.0 - max(dot(v, n), 0.0), 4.0);
          c = mix(c, skyAt(back), fresnel);
          float shine = max(dot(back, uSunAt), 0.0);
          c += uSun * (pow(shine, 260.0) * 3.0 + pow(shine, 28.0) * 0.1);

          // Foam where the water meets stone.
          float close = 0.0, wide = 0.0;
          for (int i = 0; i < 8; i++) {
            vec2 o = vec2(cos(float(i) * 0.7854), sin(float(i) * 0.7854));
            close += dry(p + o * 0.55);
            wide += dry(p + o * 1.7);
          }
          float churn = noise(p * 2.6 + vec2(t * 0.5, -t * 0.35));
          float foam = smoothstep(0.35, 0.9, close / 8.0 * 1.7 + churn * 0.55) * step(0.01, close);
          foam += 0.55 * smoothstep(0.62, 0.8, wide / 8.0 + churn * 0.5 + 0.13 * sin(wide * 1.6 - t * 1.6)) * step(0.01, wide);

          // Rings: the breath that is being drawn, the mark, and the waves that go out.
          float angle = atan(p.y, p.x);
          float r = length(p) / (1.0 + 0.05 * sin(3.0 * angle + 1.0) + 0.035 * sin(5.0 * angle + 2.2) + 0.02 * sin(8.0 * angle));
          float wobble = (churn - 0.5) * 0.25;
          float light = 0.0;
          vec3 ring = vec3(0.0);
          float reach = (r - uShore) / uSpan;
          float gold = smoothstep(uBand + 0.012, uBand - 0.012, abs(reach - uMark));
          float edge = smoothstep(0.016, 0.0, abs(abs(reach - uMark) - uBand));
          float holding = step(0.0, uBreath);
          ring += vec3(1.0, 0.72, 0.22) * (gold * (0.16 + 0.34 * holding) + edge * (0.35 + 0.9 * holding));
          if (uBreath >= 0.0) {
            float on = gold > 0.5 && abs(uBreath - uMark) < uBand ? 1.0 : 0.0;
            float w = 0.016 + 0.02 * on;
            ring += mix(vec3(0.75, 1.0, 1.0), vec3(1.0, 0.85, 0.4), on) * (smoothstep(w, 0.0, abs(reach - uBreath)) * 2.4 + 0.3 * smoothstep(uBreath - 0.35, uBreath, reach) * step(reach, uBreath));
          }
          for (int i = 0; i < 4; i++) {
            float d = r + wobble * 3.0 - uRings[i].x;
            float w = 0.5 + uShore * 0.035;
            float crest = exp(-d * d / (w * w)) + 0.35 * smoothstep(-w * 7.0, 0.0, d) * step(d, 0.0) * smoothstep(0.35, 0.75, churn);
            foam += crest * min(uRings[i].y, 1.0);
            ring += vec3(1.0, 0.7, 0.25) * crest * uRings[i].z;
          }
          vec3 white = mix(uLow, vec3(1.0), 0.55) * (1.0 - 0.45 * uNight) + vec3(0.1, 0.65, 0.9) * uGlow * 0.9;
          foam = clamp(foam, 0.0, 1.0);
          c = mix(c, white, foam * 0.85);
          c += ring;
          // Far away the sea becomes sky.
          vec3 flat3 = normalize(vec3(-v.x, 0.015, -v.z));
          c = mix(c, skyAt(flat3), smoothstep(150.0, 850.0, far));
          float alpha = clamp(0.3 + murk * 0.72 + fresnel * 0.6 + foam + dot(ring, vec3(0.4)), 0.0, 1.0);
          if (depth < -0.3) discard;
          gl_FragColor = vec4(c, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.water = new THREE.Mesh(new THREE.CircleGeometry(2000, 48).rotateX(-Math.PI / 2), material);
    this.water.renderOrder = 1;
    this.water.frustumCulled = false;
    this.scene.add(this.water);
  }
  // Water that pours off the edges when the city rises. A few falls never stop.
  makeFalls() {
    const chance = dice(11);
    const list = [];
    for (let turn = 1.01; turn < TURNS + 1; ) {
      const plot = plotAt(turn - 1);
      const top = highOf(plot) + 0.16;
      const below = turn < TURNS ? highOf(plotAt(turn)) : FLOOR;
      const r = ramp(turn) * bulge(turn * TAU);
      const wide = 0.5 + chance.fraction() * (0.7 + turn * 0.25);
      list.push({ turn, r: r + 0.42, top, tall: top - below, wide, always: chance.fraction() < 0.16 ? 0.9 : 0 });
      turn += (wide + 0.6 + chance.fraction() * 2.6) / (TAU * r);
    }
    const g = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, -0.5, 0);
    const info = new Float32Array(list.length * 3);
    const material = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 info; varying vec2 vUv; varying vec3 vInfo; varying float vHigh;
        void main() { vUv = uv; vInfo = info; vec3 q = position; q.z += 0.55 * sqrt(-q.y); vec4 p = modelMatrix * instanceMatrix * vec4(q, 1.0); vHigh = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `${SKY}
        uniform float uTime, uSea, uPour, uNight; uniform vec3 uShal; varying vec2 vUv; varying vec3 vInfo; varying float vHigh;
        void main() {
          float lift = vInfo.z - uSea;
          // Only what has just come up pours, most of all right above the sea.
          float on = max(vInfo.x * step(0.0, lift), uPour * smoothstep(-0.2, 0.4, lift) * smoothstep(9.0, 2.0, lift));
          float down = (1.0 - vUv.y) * vInfo.y;
          float s = noise(vec2(vUv.x * 7.0 + vInfo.z * 9.0, down * 0.8 - uTime * 3.4)) * 0.6 + noise(vec2(vUv.x * 17.0, down * 1.6 - uTime * 5.0)) * 0.4;
          float side = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float a = on * side * smoothstep(0.28, 0.62, s + 0.18) * step(uSea - 0.1, vHigh);
          if (a < 0.01) discard;
          vec3 c = mix(uShal * 1.1, vec3(1.0), 0.45 + 0.5 * s) * mix(vec3(1.0), uLow, 0.35) * (1.0 - 0.4 * uNight);
          gl_FragColor = vec4(c, a * 0.88);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const falls = new THREE.InstancedMesh(g, material, list.length);
    const it = new THREE.Object3D();
    list.forEach((f, i) => {
      const angle = f.turn * TAU;
      pose(it, [Math.cos(angle) * f.r, f.top, Math.sin(angle) * f.r], [f.wide, f.tall, 1], [0, Math.PI / 2 - angle, 0]);
      it.updateMatrix();
      falls.setMatrixAt(i, it.matrix);
      info.set([f.always, f.tall, f.top], i * 3);
    });
    g.setAttribute('info', new THREE.InstancedBufferAttribute(info, 3));
    falls.renderOrder = 2;
    falls.frustumCulled = false;
    this.scene.add(falls);
  }

  // ---------------------------------------------------------------- spray and sparks

  makeSpray() {
    const n = (this.sprayRoom = 900);
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['speed', 3], ['info', 3], ['tone', 3]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size), size));
    // None of them lives yet.
    for (let i = 0; i < n; i++) g.attributes.info.setXYZ(i, -99, 1, 1);
    this.sprayNext = 0;
    this.uSize = { value: 1 };
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: this.u.uTime, uSize: this.uSize }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 speed, info, tone; uniform float uTime, uSize; varying vec3 vTone; varying float vLeft;
        void main() {
          float age = uTime - info.x; vLeft = 1.0 - age / info.y; vTone = tone;
          vec3 p = position + speed * age + vec3(0.0, -4.0, 0.0) * age * age * step(0.0, info.z);
          vec4 e = viewMatrix * vec4(p, 1.0);
          gl_Position = vLeft > 0.0 && age >= 0.0 ? projectionMatrix * e : vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = uSize * abs(info.z) * (0.5 + 0.5 * vLeft) / -e.z;
        }`,
      fragmentShader: `varying vec3 vTone; varying float vLeft;
        void main() {
          float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)) * min(1.0, vLeft * 2.0) * 0.85;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vTone, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.spray = new THREE.Points(g, material);
    this.spray.frustumCulled = false;
    this.spray.renderOrder = 3;
    this.scene.add(this.spray);
  }
  // `size` below 0 floats instead of falling.
  toss(count, make) {
    const { position, speed, info, tone } = this.spray.geometry.attributes;
    for (let i = 0; i < (this.calm ? count / 4 : count); i++) {
      const k = this.sprayNext++ % this.sprayRoom;
      const { at, go, life, size, color, wait = 0 } = make(i);
      position.setXYZ(k, ...at);
      speed.setXYZ(k, ...go);
      info.setXYZ(k, this.u.uTime.value + wait, life, size);
      tone.setXYZ(k, ...color);
    }
    for (const a of [position, speed, info, tone]) a.needsUpdate = true;
  }
  shoreSplash(count, power) {
    const scale = 0.5 + this.u.uShore.value / 22;
    this.toss(count, () => {
      const angle = Math.random() * TAU;
      const r = this.u.uShore.value * bulge(angle) * (0.9 + Math.random() * 0.12);
      const up = (1.5 + Math.random() * 4) * power * scale;
      return { at: [Math.cos(angle) * r, this.sea, Math.sin(angle) * r], go: [Math.cos(angle) * up * 0.35, up, Math.sin(angle) * up * 0.35], life: 0.7 + Math.random() * 0.8, size: (0.12 + 0.16 * Math.random()) * scale, color: [0.85, 0.97, 1], wait: Math.random() * 0.35 };
    });
  }
  sparks(count, [x, y, z], spread, color = [2.6, 1.7, 0.6]) {
    this.toss(count, () => {
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * spread;
      return { at: [x + Math.cos(a) * r, y + Math.random() * spread * 0.4, z + Math.sin(a) * r], go: [Math.cos(a) * 0.4, 0.8 + Math.random() * 2.2, Math.sin(a) * 0.4], life: 1 + Math.random() * 1.6, size: -(0.07 + 0.1 * Math.random()) * (1 + spread * 0.07), color, wait: Math.random() * 0.5 };
    });
  }
  ring(strength, gold) {
    const v = this.u.uRings.value[this.nextRing++ % 4];
    v.set(this.u.uShore.value + this.u.uSpan.value * 0.1, strength, gold);
  }

  // ---------------------------------------------------------------- people, boats, gulls, the manta and what is below

  makeLife() {
    const simple = (bits, n) => {
      const g = join(bits);
      g.setAttribute('born', new THREE.InstancedBufferAttribute(new Float32Array(n).fill(-9), 1));
      const m = new THREE.InstancedMesh(g, this.material, n);
      m.frustumCulled = false;
      m.count = 0;
      this.scene.add(m);
      return m;
    };
    this.people = simple([bit(TAPER, 0xffffff, [0, 0.17, 0], [0.1, 0.34, 0.1]), bit(BLOB, 0xe8b48a, [0, 0.42, 0], [0.08])], 150);
    const chance = dice(3);
    const tint = new THREE.Color();
    this.walkers = Array.from({ length: 150 }, (_, i) => {
      this.people.setColorAt(i, tint.set(chance.pick([0xe8604a, 0x3a86c8, 0xffc94d, 0x5fb06a, 0xffffff, 0xb06fd0])));
      return { at: chance.fraction(), speed: (chance.fraction() < 0.5 ? -1 : 1) * (0.25 + 0.3 * chance.fraction()), lane: 0.86 + 0.08 * chance.fraction() };
    });
    this.boats = simple([bit(BLOB, WOOD, [0, 0.1, 0], [0.36, 0.24, 1]), bit(BOX, STONE, [0, 0.3, 0], [0.4, 0.06, 1.3]), bit(BOX, WOOD, [0, 1.1, 0.1], [0.06, 1.8, 0.06]), bit(CONE, 0xffffff, [0, 1.25, -0.28], [0.04, 1.5, 0.7]), bit(CONE, ROOF, [0, 1.05, 0.5], [0.04, 1.1, 0.42]), bit(BLOB, LAMP, [0, 0.55, -0.8], [0.09], undefined, 3)], 16);
    // Two wings each, that beat by themselves.
    this.gulls = simple([bit(BLOB, 0xffffff, [0, 0, 0], [0.07, 0.06, 0.24]), bit(BOX, 0xffffff, [0, 0.02, 0], [0.95, 0.025, 0.15]), bit(BOX, 0x6d7488, [0.5, 0.02, 0], [0.13, 0.025, 0.1]), bit(BOX, 0x6d7488, [-0.5, 0.02, 0], [0.13, 0.025, 0.1])], 24);

    // The manta: a sheet whose edges beat.
    const g = new THREE.PlaneGeometry(2, 2, 12, 6).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      const out = Math.abs(x);
      p.setZ(i, z * (0.75 - 0.68 * out ** 1.4) + out * 0.42 - (z > 0.9 ? 0.2 : 0));
      const spot2 = Math.sin(x * 9) * Math.sin(z * 8) > 0.35;
      colors.set(spot2 ? [0.9, 2.6, 2.8] : [0.05 + 0.1 * out, 0.32 + 0.5 * out, 0.62 + 0.6 * out], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.mantaBase = p.array.slice();
    this.manta = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }));
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 2.2, 5).rotateX(Math.PI / 2).translate(0, 0, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.9, 1.2) }));
    this.manta.add(tail);
    this.manta.frustumCulled = false;
    this.manta.visible = false;
    this.manta.renderOrder = 2;
    this.scene.add(this.manta);
    this.mantaAt = new THREE.Vector3();
  }
  // Rocks far out, so that the sea has a size.
  makeRocks() {
    const chance = dice(21);
    const bits = [bit(TAPER, 0xffffff, [0, 0.6, 0], [0.62, 2.1, 0.55]), bit(TAPER, 0xe6e6ee, [0.62, 0.2, 0.25], [0.45, 1.2, 0.4], [0, 0.5, 0.08]), bit(TAPER, 0xf4f4fa, [-0.55, 0.3, -0.25], [0.36, 1.7, 0.4], [0.06, 0.4, 0.1]), bit(BLOB, 0xf4ffdc, [0, 1.64, 0], [0.5, 0.16, 0.44]), bit(BLOB, 0xeaf8d0, [0.58, 0.82, 0.25], [0.36, 0.12, 0.32]), bit(BLOB, 0xf4ffdc, [-0.64, 1.14, -0.2], [0.28, 0.12, 0.3])];
    const g = join(bits);
    g.setAttribute('born', new THREE.InstancedBufferAttribute(new Float32Array(26).fill(-9), 1));
    this.rocks = new THREE.InstancedMesh(g, this.cityMaterial(), 26);
    this.rocks.frustumCulled = false;
    this.rockAt = Array.from({ length: 26 }, () => ({ angle: chance.fraction() * TAU, r: 185 + chance.fraction() * 260, size: 5 + chance.fraction() * 17, turn: chance.fraction() * TAU, tall: 0.6 + chance.fraction() }));
    this.scene.add(this.rocks);
  }
  moveLife(sim, dt, time) {
    const it = (this.it ??= new THREE.Object3D());
    const { level } = sim;
    const dryTurns = level ? turnOf(level) : 0;
    const n = level ? Math.min(150, Math.round(8 + level * 3)) : 0;
    for (let i = 0; i < n; i++) {
      const w = this.walkers[i];
      w.at = (w.at + (w.speed * dt) / (TAU * ramp(w.at * dryTurns + 1) * Math.max(1, dryTurns)) + 1) % 1;
      const turn = w.at * dryTurns;
      const [x, z] = spot(turn, w.lane);
      pose(it, [x, highOf(plotAt(turn)) + (this.calm ? 0 : Math.abs(Math.sin(time * 7 + i)) * 0.06), z], [1 + ringOf(plotAt(turn)) * 0.06]);
      it.updateMatrix();
      this.people.setMatrixAt(i, it.matrix);
    }
    this.people.count = n;
    this.people.instanceMatrix.needsUpdate = true;

    const boats = level < 3 ? 0 : Math.min(16, 1 + Math.floor(level / 5) + 2 * sim.plots.filter(p => p.kind === 'harbour').length);
    const shore = this.u.uShore.value;
    const span = this.u.uSpan.value;
    const size = 0.8 + shore * 0.022;
    for (let i = 0; i < boats; i++) {
      const way = i % 2 ? 1 : -1;
      const r = shore + span * (0.75 + ((i * 0.37) % 1) * 1.5);
      const angle = i * 2.4 + (way * time * 1.1) / r;
      pose(it, [Math.cos(angle) * r, this.sea + 0.1 + 0.08 * Math.sin(time + i), Math.sin(angle) * r], [size], [0.05 * Math.sin(time * 1.2 + i), -angle + (way > 0 ? Math.PI : 0), 0.08 * Math.sin(time * 0.9 + i * 2)]);
      it.updateMatrix();
      this.boats.setMatrixAt(i, it.matrix);
    }
    this.boats.count = boats;
    this.boats.instanceMatrix.needsUpdate = true;

    const gulls = Math.min(24, 4 + level);
    const high = TOP + 2 + this.stageShown * 1.6;
    for (let i = 0; i < gulls; i++) {
      const r = 3 + (i % 6) * 1.1 + shore * 0.3 * ((i % 3) / 2);
      const angle = time * (0.22 + (i % 5) * 0.03) + i * 1.7;
      const tip = this.calm ? 0 : Math.sin(time * 5 + i * 2) * Math.max(0, Math.sin(time * 0.4 + i));
      pose(it, [Math.cos(angle) * r, high + (i % 7) * 0.8 + Math.sin(time * 0.5 + i) * 0.7, Math.sin(angle) * r], [size * (1 - 0.35 * Math.abs(tip)), size, size], [0, -angle, 0.35 + tip * 0.35]);
      it.updateMatrix();
      this.gulls.setMatrixAt(i, it.matrix);
    }
    this.gulls.count = gulls;
    this.gulls.instanceMatrix.needsUpdate = true;

    this.manta.visible = sim.mantaHere > 0 || this.mantaFade > 0;
    this.mantaFade = sim.mantaHere > 0 ? 1 : Math.max(0, (this.mantaFade ?? 0) - dt * 1.5);
    if (this.manta.visible) {
      const s = 1.5 + shore * 0.085;
      const r = shore + span * 0.62;
      // Keeps to the side that the camera can see.
      const angle = this.turn + Math.sin(time * 0.32) * 0.75;
      const leap = Math.sin(time * 1.15);
      const y = this.sea + (sim.mantaHere > 0 ? 0.8 + Math.max(-0.4, leap) * 1.9 * s * 0.5 : -3 * (1 - this.mantaFade));
      const way = Math.cos(time * 0.32) > 0 ? 1 : -1;
      this.manta.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      this.manta.scale.setScalar(s);
      this.manta.rotation.set(0, -angle + (way > 0 ? Math.PI : 0), 0);
      this.manta.rotateX(Math.cos(time * 1.15) * 0.4);
      this.manta.rotateZ(way * 0.25);
      const p = this.manta.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(this.mantaBase[i * 3]) ** 1.6 * 0.55 * Math.sin(time * 3.4 - this.mantaBase[i * 3 + 2]));
      p.needsUpdate = true;
      this.mantaAt.copy(this.manta.position);
      if (Math.random() < dt * 14) this.sparks(1, [this.manta.position.x, y, this.manta.position.z], s * 0.8, [0.5, 1.8, 2.2]);
    }

    for (const w of this.wonders) {
      const age = limit((time - w.born) / 2.2, 0, 1);
      const pop = 1 + 2.2 * (age - 1) ** 3 + 1.2 * (age - 1) ** 2;
      w.group.scale.set(w.size, w.size * Math.max(0.01, pop), w.size);
      if (w.moving) w.moving.rotation[w.axis] = time * w.speed;
    }
    this.moveTurtle(sim, dt, time);
  }
  moveTurtle(sim, dt, time) {
    if (sim.level < LAST - 4) {
      if (this.turtle) this.turtle.group.visible = false;
      return;
    }
    if (!this.turtle) {
      const shapes = makeTurtle();
      const group = new THREE.Group();
      const add = (shape, parent = group) => {
        const m = new THREE.Mesh(shape, this.material);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      add(shapes.shell);
      const head = new THREE.Group();
      add(shapes.head, head);
      const eyes = [1, -1].map(s => {
        const e = add(shapes.eye, head);
        e.position.set(23, 3.4, s * 6.1);
        e.rotation.y = s > 0 ? 0.35 : Math.PI - 0.35;
        return e;
      });
      group.add(head);
      const flippers = [[-0.75, shapes.front], [0.75, shapes.front], [-2.35, shapes.back], [2.35, shapes.back]].map(([a, shape], i) => {
        const f = add(shape);
        f.position.set(Math.cos(a) * (RIM - 1), FLOOR - 1, Math.sin(a) * (RIM - 1));
        return { f, a, i };
      });
      this.scene.add(group);
      this.turtle = { group, head, eyes, flippers, awake: 0 };
    }
    const t = this.turtle;
    t.group.visible = true;
    const up = sim.level === LAST;
    t.awake = limit(t.awake + (up ? dt / 5 : -dt), 0, 1);
    const ease = t.awake * t.awake * (3 - 2 * t.awake);
    t.head.position.set(RIM + 2, FLOOR - 13 + 15 * ease + (this.calm ? 0 : Math.sin(time * 0.5) * 1.1 * ease), 0);
    t.head.rotation.set(0, Math.sin(time * 0.17) * 0.12 * ease, 0.1 * ease + 0.03 * Math.sin(time * 0.4));
    // The eyes open last, and blink now and then.
    const lid = limit((t.awake - 0.72) / 0.2, 0.03, 1) * (Math.sin(time * 0.71) > 0.992 ? 0.1 : 1);
    for (const e of t.eyes) e.scale.set(1, lid, 1);
    for (const { f, a, i } of t.flippers) {
      const beat = this.calm ? 0 : Math.sin(time * 0.6 + (i > 1 ? 1.5 : 0));
      f.rotation.set(0, -a + beat * 0.16 * Math.sign(a), -0.1 + beat * 0.07);
    }
  }

  // ---------------------------------------------------------------- the look, the camera and each frame

  // The look to have now, mixed from the table by how far the city is.
  aim(sim) {
    if (sim.level === LAST) return ENDING;
    const x = limit((turnOf(sim.level) / 5) * 2, 0, 2);
    const three = LOOKS[sim.sea];
    const [a, b] = [three[Math.min(1, Math.floor(x))], three[Math.min(1, Math.floor(x)) + 1]];
    // Halfway between a pink sky and a blue one everything is grey, so that part goes by quickly.
    const m = THREE.MathUtils.smoothstep(x - Math.min(1, Math.floor(x)), 0.25, 0.75);
    const mix = { el: a.el + (b.el - a.el) * m, night: a.night + (b.night - a.night) * m, aurora: (a.aurora ?? 0) * (1 - m) + (b.aurora ?? 0) * m, glow: a.glow ?? 0 };
    for (const k of COLOR_KEYS) mix[k] = new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), m);
    return mix;
  }
  setLook(sim, dt) {
    const to = this.aim(sim);
    const k = this.look ? 1 - Math.exp(-dt * 0.7) : 1;
    this.look ??= { el: 0, night: 0, aurora: 0, glow: 0 };
    const { u } = this;
    for (const n of ['el', 'night', 'aurora', 'glow']) this.look[n] += ((to[n] ?? 0) - this.look[n]) * k;
    for (const [n, name] of [['top', 'uTop'], ['low', 'uLow'], ['sun', 'uSun'], ['deep', 'uDeep'], ['shal', 'uShal']]) u[name].value.lerp((this.mixed ??= new THREE.Color()).set(to[n]), k);
    u.uNight.value = this.look.night;
    u.uAurora.value = this.look.aurora;
    u.uGlow.value = this.look.glow;
    const { el } = this.look;
    const west = 2.5;
    u.uSunAt.value.set(Math.cos(west) * Math.cos(el), Math.sin(el), Math.sin(west) * Math.cos(el)).normalize();
    // The light comes from higher and more from the side than the sun is drawn.
    // Otherwise the city would be dark whenever the sun is in the picture.
    const high = Math.max(el, 0.42);
    this.lightAt = (this.lightAt ?? new THREE.Vector3()).set(Math.cos(west + 1.1) * Math.cos(high), Math.sin(high), Math.sin(west + 1.1) * Math.cos(high));
    this.sunlight.color.copy(u.uSun.value).lerp(this.mixed.set(0xffffff), 0.25);
    this.sunlight.intensity = 3.3 - 1.3 * this.look.night;
    this.skylight.color.copy(u.uTop.value).lerp(this.mixed.set(0xffffff), 0.45);
    this.skylight.groundColor.copy(u.uLow.value).lerp(u.uShal.value, 0.3);
    this.skylight.intensity = 1.75 - 0.35 * this.look.night;
    const place = this.rockSea !== sim.sea;
    if (place) {
      this.rockSea = sim.sea;
      this.rocks.material.color.set({ dawn: 0xa8929c, lagoon: 0x93ab86, amber: 0xc08a6c, ice: 0xe8f6ff, rose: 0xe8b0b6, night: 0x6a66a4 }[sim.sea]);
      const it = new THREE.Object3D();
      this.rockAt.forEach((r, i) => {
        pose(it, [Math.cos(r.angle) * r.r, 0, Math.sin(r.angle) * r.r], [r.size, r.size * r.tall, r.size], [0, r.turn, 0]);
        it.updateMatrix();
        this.rocks.setMatrixAt(i, it.matrix);
      });
      this.rocks.instanceMatrix.needsUpdate = true;
    }
    this.rocks.position.y = this.sea; // they are always as high above the water
  }
  // Where the water should stand.
  seaFor(sim) {
    if (sim.level === LAST) return FLOOR - 0.6;
    return highOf(sim.level) + 0.3 - (0.25 * sim.lift) / sim.need;
  }
  draw(sim, dt, time) {
    const { u } = this;
    u.uTime.value = time;
    const stage = sim.level === LAST ? 6 : Math.floor(turnOf(sim.level) + 1e-9);
    if (stage !== this.stage) {
      this.stage = stage;
      this.citadel.geometry.dispose();
      this.citadel.geometry = makeCitadel(stage);
      this.shadowsUntil = time + 1.6;
    }
    this.stageShown = stage;
    this.build(sim);

    // The sea sinks with a bounce, and draws back a little during a breath.
    const holding = sim.breath !== null;
    const target = this.seaFor(sim);
    const jump = Math.abs(target - this.sea) > 4 && sim.level !== LAST;
    if (this.fresh || jump) {
      this.sea = target;
      this.fall = 0;
      this.fresh = false;
      this.look = jump ? this.look : null;
      this.near = null;
    } else {
      const slow = sim.level === LAST ? 0.12 : 1;
      this.fall += ((target - this.sea) * 26 * slow - this.fall * 6 * Math.sqrt(slow)) * dt;
      this.sea += this.fall * dt;
    }
    const outer = sim.level === LAST ? RIM + 4 : ramp(turnOf(sim.level) + 1) + 0.4;
    const ease = 1 - Math.exp(-dt * 1.6);
    u.uShore.value = this.near === null ? outer : u.uShore.value + (outer - u.uShore.value) * ease;
    u.uSpan.value = 3.2 + u.uShore.value * 0.42;
    this.drawn = (this.drawn ?? 0) + ((holding ? Math.min(1, sim.breath) : 0) - (this.drawn ?? 0)) * (1 - Math.exp(-dt * (holding ? 9 : 14)));
    u.uSea.value = this.sea - this.drawn * 0.2;
    this.water.position.y = u.uSea.value;
    u.uBreath.value = holding ? sim.breath : -1;
    u.uMark.value = sim.mark;
    u.uBand.value = sim.band;
    u.uRush.value += ((sim.wave > 0 ? 1 : 0) - u.uRush.value) * ease;
    u.uPour.value *= Math.exp(-dt * 0.45);
    for (const r of u.uRings.value) {
      if (r.y <= 0.001 && r.z <= 0.001) continue;
      r.x += dt * (7 + u.uShore.value * 0.9);
      const fade = Math.exp(-dt * 1.5);
      r.y *= fade;
      r.z *= fade;
    }
    if (sim.wave > 0 && Math.random() < dt * 25) {
      const a = Math.random() * TAU;
      const r = u.uShore.value * Math.random();
      this.sparks(1, [Math.cos(a) * r, this.sea + 2, Math.sin(a) * r], 1 + r * 0.1);
    }

    this.setLook(sim, dt);
    this.moveLife(sim, dt, time);
    this.moveCamera(sim, dt, time);

    // Shadows are only drawn again when something that throws them has moved.
    const moved = Math.abs(this.look.el - (this.shadowEl ?? 9)) > 0.004 || Math.abs(this.sea - (this.shadowSea ?? 99)) > 0.06 || time < (this.shadowsUntil ?? 0);
    if (moved && this.quality < 3) {
      this.shadowEl = this.look.el;
      this.shadowSea = this.sea;
      const reach = u.uShore.value * 1.15 + 4;
      this.sunlight.target.position.set(0, this.sea * 0.5, 0);
      this.sunlight.position.copy(this.lightAt).multiplyScalar(160).add(this.sunlight.target.position);
      const cam = this.sunlight.shadow.camera;
      Object.assign(cam, { left: -reach, right: reach, top: reach, bottom: -reach, near: 40, far: 300 });
      cam.updateProjectionMatrix();
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.info.reset();
    if (this.quality < 2) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
    this.keepPace(dt);
  }
  moveCamera(sim, dt, time) {
    const last = sim.level === LAST;
    this.turn += (this.calm ? 0 : 0.025) * dt + this.spinning * dt * 1.3;
    // Once, at the end: comes round to look it in the eye.
    if (this.meet > 0) {
      this.meet -= dt;
      this.turn += Math.atan2(Math.sin(0.85 - this.turn), Math.cos(0.85 - this.turn)) * (1 - Math.exp(-dt * 0.9));
    }
    const shore = this.u.uShore.value;
    const high = TOP + 3.4 + this.stageShown * 2.5 + 3 - this.sea;
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    // Far enough to fit the shore with the mark round it, and the citadel.
    const wide = last ? 98 : shore + this.u.uSpan.value * 0.72;
    const want = Math.max(wide / (half * Math.min(this.camera.aspect, 1.9)), (high * 0.62) / half + shore * 0.5) * 1.03;
    this.near = this.near === null || !this.near ? want : this.near + (want - this.near) * (1 - Math.exp(-dt * 1.1));
    const d = this.near * this.zoom;
    this.u.uNear.value = d;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const jolt = this.calm ? 0 : this.shake * this.shake * d * 0.006;
    const look = this.sea + high * (this.camera.aspect < 1 ? 0.3 : 0.4);
    const tilt = this.tilt + this.drawn * 0.012;
    this.camera.position.set(Math.cos(this.turn) * Math.cos(tilt) * d + Math.sin(time * 61) * jolt, Math.max(this.sea + 1.5, look + Math.sin(tilt) * d + Math.sin(time * 53) * jolt), Math.sin(this.turn) * Math.cos(tilt) * d);
    this.camera.lookAt(0, look, 0);
    // The city sits above the middle, clear of the cards.
    this.slide += (this.covered - this.slide) * (1 - Math.exp(-dt * 5));
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    this.camera.setViewOffset(w, h, 0, h * this.slide, w, h);
  }

  // ---------------------------------------------------------------- what happened

  heaved(grade, wave) {
    const k = { perfect: 1, good: 0.6, weak: 0.3 }[grade];
    this.ring(wave ? 1.6 : k, grade === 'perfect' ? (wave ? 1.6 : 0.55) : 0);
    this.fall -= 1.6 * k;
    this.u.uPour.value = Math.max(this.u.uPour.value, k * 0.5);
    this.shoreSplash(wave ? 220 : 60 * k, wave ? 1.6 : 0.6 + 0.5 * k);
    this.shake = Math.max(this.shake, wave ? 1 : grade === 'perfect' ? 0.45 : 0);
    if (wave) this.sparks(140, [0, this.sea + 2, 0], this.u.uShore.value * 0.8);
  }
  rose(terrace) {
    this.u.uPour.value = terrace ? 1.8 : 1.15;
    this.fall -= 2.5;
    this.shake = Math.max(this.shake, terrace ? 1.2 : 0.7);
    this.ring(1.2, terrace ? 1.4 : 0);
    this.shoreSplash(terrace ? 320 : 130, terrace ? 1.7 : 1.15);
    if (terrace) this.sparks(200, [0, this.sea + 3, 0], this.u.uShore.value * 0.8);
  }
  placed(type, at, count) {
    if (type === 'wonder') {
      const s = SITES[Math.min(count, SITES.length) - 1];
      this.sparks(160, [s.x, Math.max(s.y, this.sea), s.z], 3 * s.size);
      this.ring(0.8, 1);
      this.shake = 1;
    } else {
      const [x, z] = spot((turnOf(at) + turnOf(at + 1)) / 2, 0.5);
      this.sparks(40, [x, highOf(at), z], 1.6 + ringOf(at) * 0.8);
    }
  }
  // Is this place on the screen, in pixels, on the manta?
  onManta(x, y) {
    if (!this.manta.visible) return false;
    const p = this.mantaAt.clone().project(this.camera);
    const box = this.renderer.domElement.getBoundingClientRect();
    return Math.hypot(((p.x + 1) / 2) * box.width - x, ((1 - p.y) / 2) * box.height - y) < Math.max(48, box.height * 0.1);
  }

  // ---------------------------------------------------------------- size and speed

  resize() {
    const { w, h } = fitView(this.renderer, this.camera);
    const ratio = Math.min(devicePixelRatio, [2, 1, 1, 0.75][this.quality]);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    this.uSize.value = (h * ratio) / Math.tan((this.camera.fov * Math.PI) / 360);
  }
  // Steps the quality down when frames are slow: sharpness first, then bloom, then shadows and more sharpness.
  keepPace(dt) {
    const p = this.pace;
    if (++p.seen <= 0) return;
    p.sum += dt;
    if (p.seen < 90) return;
    const mean = p.sum / p.seen;
    p.sum = 0;
    p.seen = -20;
    if (mean <= 1 / 38) p.before = 0;
    else if (this.quality < 3) {
      p.before ||= mean;
      this.setQuality(this.quality + 1);
    } else {
      // Hardly faster at the lowest, so something else sets the limit, and the game can as well look good.
      if (p.before && mean > p.before * 0.9) this.setQuality(0);
      p.seen = -Infinity;
    }
  }
  setQuality(q) {
    this.quality = q;
    this.sunlight.castShadow = q < 3;
    this.resize();
  }
}

// Small pictures of quarters and wonders for the cards, drawn from the same shapes.
function takePictures() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(176, 176, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(0xfff0d8, 3);
  sun.position.set(3, 5, 4);
  scene.add(sun, new THREE.HemisphereLight(0xcfe8ff, 0xffd9b0, 1.8));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const pictures = {};
  const shoot = (id, items, middle, far) => {
    const group = new THREE.Group();
    for (const [shape, at, size, turn] of items) group.add(pose(new THREE.Mesh(shape, material), at, [size ?? 1], [0, turn ?? 0, 0]));
    scene.add(group);
    camera.position.set(far * 0.55, middle + far * 0.42, far * 0.75);
    camera.lookAt(0, middle, 0);
    renderer.render(scene, camera);
    pictures[id] = renderer.domElement.toDataURL();
    scene.remove(group);
    for (const [shape] of items) shape.dispose();
  };
  const p = k => PIECES[k]();
  shoot('home', [[p('house2'), [-0.6, 0, 0.1]], [p('house3'), [0.55, 0, -0.5]], [p('house1'), [0.5, 0, 0.75], 1, 0.3], [p('tree'), [-0.6, 0, 1.05]]], 0.85, 7.6);
  shoot('market', [[p('hall'), [0, 0, -0.7]], [p('stall'), [-0.7, 0, 0.75]], [p('stall'), [0.6, 0, 0.8]], [p('lamp'), [0, 0, 1.2]]], 0.75, 7.4);
  shoot('belfry', [[p('belfry'), [0, 0, 0]], [p('cypress'), [1, 0, 0.5]], [p('cypress'), [-1, 0, 0.5]]], 2.5, 15);
  shoot('garden', [[p('fountain'), [0, 0, 0.2]], [p('blossom'), [-1, 0, -0.5], 1.3], [p('blossom'), [1, 0, -0.6], 1.4], [p('bed'), [0, 0, 1.4]]], 0.65, 7.6);
  shoot('harbour', [[p('ship'), [-0.4, 0, 0.3], 1.1, 0.6], [p('crane'), [1, 0, -0.5], 0.9]], 1.3, 9);
  shoot('library', [[p('library'), [0, 0, 0]]], 1.4, 11);
  shoot('observatory', [[p('observatory'), [0, 0, 0]]], 1.35, 10);
  for (const id in WONDERS) {
    const { still, spin, at } = GREAT[id]();
    shoot(id, [[still], ...(spin ? [[spin, at]] : [])], 3.1, 20);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return pictures;
}
