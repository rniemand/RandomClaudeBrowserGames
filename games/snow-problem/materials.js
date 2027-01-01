// What things are made of, the snow that goes away when it is cleared, and the skies. Every picture is worked out here, none is loaded.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;

// ---- noise that repeats without seams, from 0 to 1 ----
const GRAIN = 256;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.5) {
    const grid = Float32Array.from({ length: fx * fy }, () => fraction());
    for (let y = 0; y < GRAIN; y++) {
      const v = y / GRAIN * fy, y0 = Math.floor(v), ty = (v - y0) ** 2 * (3 - 2 * (v - y0)), a = y0 % fy * fx, b = (y0 + 1) % fy * fx;
      for (let x = 0; x < GRAIN; x++) {
        const u = x / GRAIN * fx, x0 = Math.floor(u), tx = (u - x0) ** 2 * (3 - 2 * (u - x0)), l = x0 % fx, r = (x0 + 1) % fx;
        const top = mix(grid[a + l], grid[a + r], tx), low = mix(grid[b + l], grid[b + r], tx);
        out[y * GRAIN + x] += mix(top, low, ty) * loud;
      }
    }
  }
  for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
  return out.map(v => (v - least) / (most - least));
}
const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 6, 12), STREAKS = cloudy(4, 64, 3, 13);

function canvasTexture(w, h, draw, { data = false, repeat = 0 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(repeat);
  }
  return t;
}
// `each(i, x, y)` gives a colour as [r, g, b] from 0 to 1.
const pixels = (each, options) => canvasTexture(GRAIN, GRAIN, c => {
  const image = c.createImageData(GRAIN, GRAIN);
  for (let i = 0; i < GRAIN * GRAIN; i++) {
    const [r, g, b] = each(i, i % GRAIN, Math.floor(i / GRAIN));
    image.data.set([r * 255, g * 255, b * 255, 255], i * 4);
  }
  c.putImageData(image, 0, 0);
}, options);

// ---- surfaces. Textures repeat by the metre, see fix() in models.js. They are shared: never change one, clone it. ----
const once = make => { let made; return () => (made ??= make()); };
const grey = (list, options) => pixels(i => [list[i], list[i], list[i]], { data: true, ...options });
const grainMap = once(() => grey(FINE, { repeat: 1.4 }));
const streakMap = once(() => grey(STREAKS, { repeat: 0.9 }));
const paintMap = once(() => pixels(i => { const v = 0.84 + BROAD[i] * 0.1 + FINE[i] * 0.06; return [v, v, v]; }, { repeat: 0.5 }));
const roughMap = once(() => pixels(i => [0, 0.45 + BROAD[i] * 0.35, 1], { data: true, repeat: 0.6 }));
const woodMap = once(() => pixels(i => { const v = STREAKS[i] * 0.5 + BROAD[i] * 0.3; return [0.5 + v * 0.45, 0.48 + v * 0.44, 0.45 + v * 0.42]; }, { repeat: 0.9 }));
// Clapboard: each board throws a thin shadow on the one below.
const boardMap = once(() => pixels((i, x, y) => { const k = (y % 32) / 32, v = (k < 0.09 ? 0.55 : 0.88 + k * 0.08) + FINE[i] * 0.05; return [v, v, v]; }, { repeat: 0.62 }));
const brickMap = once(() => pixels((i, x, y) => {
  const row = Math.floor(y / 16), gap = y % 16 < 2 || (x + (row % 2) * 16) % 32 < 2, k = Math.floor((x + (row % 2) * 16) / 32) * 7 + row * 13, v = 0.72 + (k * 37 % 17) / 17 * 0.25 + FINE[i] * 0.08;
  return gap ? [1.1, 1.3, 1.4].map(c => c * 0.62) : [v, v, v];
}, { repeat: 0.55 }));

const made = new Map();
const material = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
const standard = options => new THREE.MeshStandardMaterial(options);
const worn = (color, roughness = 0.5) => material(`worn${color},${roughness}`, () => standard({ color, map: paintMap(), roughness, metalness: 0.1, bumpMap: grainMap(), bumpScale: 0.25 }));
const steel = (color = 0xa9afb5) => material(`steel${color}`, () => standard({ color, roughnessMap: roughMap(), roughness: 0.75, metalness: 0.95 }));
const timber = (color = 0xa58d72) => material(`wood${color}`, () => standard({ color, map: woodMap(), bumpMap: streakMap(), roughness: 0.85 }));
const boards = color => material(`boards${color}`, () => standard({ color, map: boardMap(), roughness: 0.8 }));
const bricks = color => material(`bricks${color}`, () => standard({ color, map: brickMap(), roughness: 0.92 }));
const plaster = color => material(`plaster${color}`, () => standard({ color, map: paintMap(), bumpMap: grainMap(), bumpScale: 1, roughness: 0.95 }));
const cloth = color => material(`cloth${color}`, () => standard({ color, bumpMap: grainMap(), bumpScale: 1.6, roughness: 0.95 }));
const rubber = (color = 0x1a1b1d) => material(`rubber${color}`, () => standard({ color, roughness: 0.88 }));
const plain = (color, roughness = 0.45) => material(`plain${color},${roughness}`, () => standard({ color, roughness, side: THREE.DoubleSide }));
const glass = () => material('glass', () => standard({ color: 0x17222b, roughness: 0.08, metalness: 0.6 }));
const lamp = (color, glow = 1.6) => material(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4 }));
const drift = once(() => standard({ color: 0xeef3fa, bumpMap: grainMap(), bumpScale: 1.2, roughness: 0.95 }));
const striped = once(() => standard({ roughness: 0.4, map: canvasTexture(64, 64, c => {
  c.fillStyle = '#f1efe9';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#b3221f';
  for (let i = -1; i < 2; i++) {
    c.beginPath();
    c.moveTo(0, i * 64 + 64);
    c.lineTo(0, i * 64 + 32);
    c.lineTo(64, i * 64 + 64);
    c.lineTo(64, i * 64 + 96);
    c.fill();
  }
}, { repeat: 0.5 }) }));
const hazard = once(() => standard({ roughness: 0.6, map: canvasTexture(128, 128, c => {
  c.fillStyle = '#d39f1c';
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#1c1c1b';
  for (let i = -1; i < 2; i++) {
    c.beginPath();
    c.moveTo(i * 128, 128);
    c.lineTo(i * 128 + 64, 128);
    c.lineTo(i * 128 + 192, 0);
    c.lineTo(i * 128 + 128, 0);
    c.fill();
  }
}, { repeat: 1.4 }) }));

// ---- the ground under the snow ----
// `scale` is how many metres one picture covers.
const asphalt = once(() => standard({
  roughness: 0.82,
  map: pixels(i => { const v = 0.19 + BROAD[i] * 0.07 + FINE[i] * 0.1; return [v, v * 1.01, v * 1.04]; }, { repeat: 1 }),
  bumpMap: grey(FINE, { repeat: 1 }), bumpScale: 1,
}));
const concrete = once(() => standard({
  roughness: 0.9,
  map: pixels((i, x, y) => { const v = (x % 128 < 2 || y % 128 < 2 ? 0.3 : 0.47) + BROAD[i] * 0.1 + FINE[i] * 0.07; return [v, v * 0.985, v * 0.95]; }, { repeat: 1 }),
  bumpMap: grey(FINE, { repeat: 1 }), bumpScale: 0.6,
}));
const grounded = (make, wide, long, scale) => {
  const m = make().clone();
  for (const k of ['map', 'bumpMap']) { m[k] = m[k].clone(); m[k].repeat.set(wide / scale, long / scale); }
  return m;
};

// ---- the snow ----
// `heights` is a picture of the ground: how high the snow lies in red, up to `top` metres, ice in green, and what has to be cleared in blue. null is snow that just lies there.
const snowMap = once(() => pixels(i => { const v = 0.93 + BROAD[i] * 0.05 + FINE[i] * 0.02; return [v, v, v]; }, { repeat: 1 }));
const snowBump = once(() => pixels(i => { const v = FINE[i] * 0.45 + BROAD[i] * 0.55; return [v, v, v]; }, { data: true, repeat: 1 }));
function snowPaint(wide, long, heights, { top = 1, cell = 1, scale = 2 } = {}) {
  const m = standard({ color: 0xe9eff8, roughness: 0.93, map: snowMap().clone(), bumpMap: snowBump().clone(), bumpScale: 2.2, envMapIntensity: 0.85 });
  for (const t of [m.map, m.bumpMap]) t.repeat.set(wide / scale, long / scale);
  if (!heights) return m;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { heights: { value: heights }, top: { value: top }, cell: { value: cell }, dot1: { value: new THREE.Vector2(1 / heights.image.width, 1 / heights.image.height) } });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `uniform sampler2D heights; uniform float top, cell; uniform vec2 dot1; varying vec2 vAt; varying float vFlat;
        float high(vec2 at) { return texture2D(heights, at).r * top; }
        void main() { vAt = uv;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normalize(vec3(
        high(uv - vec2(dot1.x, 0.0)) - high(uv + vec2(dot1.x, 0.0)), cell * 2.0, high(uv - vec2(0.0, dot1.y)) - high(uv + vec2(0.0, dot1.y))));
        vFlat = smoothstep(0.7, 0.95, objectNormal.y);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y + high(uv), position.z);');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform sampler2D heights; uniform float top; varying vec2 vAt; varying float vFlat;
        void main() {
          vec3 lies = texture2D(heights, vAt).rgb;
          // The edge crumbles instead of being cut with a knife.
          float crumb = texture2D(bumpMap, vBumpMapUv * 3.1).r;
          bool gone = lies.r * top < top * (0.012 + crumb * 0.035);
          bool icy = gone && lies.g * (0.65 + crumb * 0.7) > 0.3;
          if (gone && !icy) discard;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        // An orange line goes round the job, as if sprayed on the snow.
        if (!icy) diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.0), vec3(0.86, 0.93, 1.0), lies.b), vec3(0.95, 0.36, 0.1), 0.8 * vFlat * smoothstep(0.46, 0.3, abs(lies.b - 0.5)) * step(0.3, crumb));
        if (icy) diffuseColor.rgb = mix(vec3(0.36, 0.55, 0.68), vec3(0.72, 0.85, 0.93), smoothstep(0.45, 0.7, crumb));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = icy ? 0.12 : roughness;');
  };
  return m;
}

// ---- skies ----
// `sun` points to it. `clouds` from 0 to 1. Colours are [r, g, b] from 0 to 255: `top` overhead and `haze` at the horizon.
const MOODS = {
  path: { top: [62, 118, 190], haze: [206, 220, 232], clouds: 0.45, sun: [-9, 10, 6], light: 0xffecd0, bright: 3, shade: 0.75, far: 260 },
  drive: { top: [120, 146, 172], haze: [212, 220, 227], clouds: 0.9, sun: [8, 12, 7], light: 0xfff4e4, bright: 2, shade: 0.95, far: 220, flakes: true },
  walk: { top: [70, 112, 178], haze: [246, 214, 178], clouds: 0.5, sun: [-12, 6, -7], light: 0xffd3a0, bright: 3.1, shade: 0.75, far: 300 },
  close: { top: [88, 108, 164], haze: [250, 198, 150], clouds: 0.55, sun: [12, 6, -6], light: 0xffc48c, bright: 3.1, shade: 0.75, far: 340 },
  school: { top: [48, 108, 188], haze: [204, 222, 238], clouds: 0.3, sun: [9, 12, 8], light: 0xfff0da, bright: 3.1, shade: 0.75, far: 480 },
  main: { top: [70, 78, 138], haze: [238, 172, 160], clouds: 0.6, sun: [-10, 6, 9], light: 0xffb99a, bright: 2.5, shade: 0.85, far: 520 },
  mall: { top: [128, 146, 166], haze: [206, 214, 222], clouds: 0.95, sun: [7, 13, 6], light: 0xffffff, bright: 1.9, shade: 1, far: 620, flakes: true },
  highway: { top: [84, 102, 126], haze: [176, 190, 204], clouds: 0.9, sun: [10, 10, -4], light: 0xf2f1ec, bright: 2, shade: 1, far: 620, flakes: true },
  airport: { top: [56, 92, 160], haze: [255, 206, 160], clouds: 0.5, sun: [-12, 6, -5], light: 0xffcf9e, bright: 3.1, shade: 0.8, far: 1300 },
  north: { top: [14, 26, 62], haze: [70, 110, 150], clouds: 0.1, sun: [8, 11, 7], light: 0xb9d2ff, bright: 2.3, shade: 1.5, far: 1100, night: true, flakes: true },
};
function skyPicture({ top, haze, clouds, sun, night }) {
  const w = 1024, h = 512, t = canvasTexture(w, h, c => {
    const image = c.createImageData(w, h), d = image.data, len = Math.hypot(...sun), [sx, sy, sz] = sun.map(v => v / len), { fraction } = dice(5);
    const at = (u, v) => {
      const x = ((u % 1) + 1) % 1 * GRAIN, y = ((v % 1) + 1) % 1 * GRAIN, x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, p = (a, b) => BROAD[(b % GRAIN) * GRAIN + a % GRAIN];
      return mix(mix(p(x0, y0), p(x0 + 1, y0), tx), mix(p(x0, y0 + 1), p(x0 + 1, y0 + 1), tx), ty);
    };
    const white = night ? [52, 66, 96] : haze.map((v, k) => mix(v, 246 + k * 3, 0.55));
    for (let j = 0; j < h; j++) {
      const up = Math.sin((0.5 - (j + 0.5) / h) * Math.PI), flat = Math.sqrt(1 - up * up);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w - 0.5) * Math.PI * 2, x = Math.cos(a) * flat, z = Math.sin(a) * flat, o = (j * w + i) * 4;
        d[o + 3] = 255;
        // Below is snow, which lights everything from underneath.
        if (up < 0) { for (let k = 0; k < 3; k++) d[o + k] = mix(haze[k], night ? [46, 62, 92][k] : haze[k] * 0.55 + 90, Math.min(1, -up * 5)); continue; }
        const near = Math.max(0, x * sx + up * sy + z * sz), high = up ** 0.5, u = x / (up + 0.18), v = z / (up + 0.18), thick = at(u * 0.13 + 0.2, v * 0.13) * 0.7 + at(u * 0.45, v * 0.45 + 0.4) * 0.3;
        const cloud = smooth(0.78 - clouds * 0.5, 1.02 - clouds * 0.45, thick) * smooth(0, 0.16, up), shade = 1 - smooth(0.5, 0.95, thick) * 0.25, glow = (near ** 90 * 90 + near ** 8 * 26) * (night ? 0.5 : 1);
        // Northern lights hang in curtains.
        const wave = night ? Math.sin(a * 2.2 + Math.sin(a * 5) * 0.5) * 0.12 + 0.42 : 0, curtain = night ? smooth(0.17, 0, Math.abs(up - wave - 0.06)) * (up > wave ? 1 : smooth(0.05, 0, wave - up)) * (0.35 + at(a * 1.3, 0.3) * 0.9) * smooth(0.2, 0.7, Math.sin(a * 1.5 + 1) * 0.5 + 0.5) : 0;
        const green = [60, 235, 150], star = night && fraction() > 0.9988 ? 120 + fraction() * 135 : 0;
        for (let k = 0; k < 3; k++) d[o + k] = mix(mix(haze[k], top[k], high), white[k] * shade, cloud) + glow * (1 - k * 0.16) + curtain * green[k] * 0.85 + star * (1 - cloud);
      }
    }
    c.putImageData(image, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
