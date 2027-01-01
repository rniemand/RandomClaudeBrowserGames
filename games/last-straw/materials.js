// What things are made of, the hay, and the skies. Every picture is worked out here, none is loaded.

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
        out[y * GRAIN + x] += mix(mix(grid[a + l], grid[a + r], tx), mix(grid[b + l], grid[b + r], tx), ty) * loud;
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

// ---- surfaces. They are shared: never change one, clone it ----
const once = make => { let made; return () => (made ??= make()); };
const grainMap = once(() => pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 2 }));
const woodMap = once(() => pixels(i => { const v = 0.55 + STREAKS[i] * 0.3 + BROAD[i] * 0.15; return [v, v * 0.97, v * 0.93]; }, { repeat: 1 }));
// Upright boards with a dark gap between them.
const boardMap = once(() => pixels((i, x, y) => { const k = x % 32, v = (k < 2 ? 0.32 : 0.72 + (Math.floor(x / 32) * 37 % 11) / 11 * 0.2) + STREAKS[x * GRAIN + y] * 0.16; return [v, v, v]; }, { repeat: 1 }));
const made = new Map();
const material = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
const standard = options => new THREE.MeshStandardMaterial(options);
const plain = (color, roughness = 0.6) => material(`plain${color},${roughness}`, () => standard({ color, roughness }));
const fur = color => material(`fur${color}`, () => standard({ color, bumpMap: grainMap(), bumpScale: 2.5, roughness: 0.95 }));
const metal = (color = 0xb9bec4, roughness = 0.3) => material(`metal${color},${roughness}`, () => standard({ color, roughness, metalness: 0.9 }));
const timber = color => material(`wood${color}`, () => standard({ color, map: woodMap(), roughness: 0.85 }));
const planks = (color, u = 1, v = 1) => material(`planks${color},${u},${v}`, () => { const map = boardMap().clone(); map.repeat.set(u, v); return standard({ color, map, roughness: 0.85 }); });
const lamp = (color, glow = 1.2) => material(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4 }));
const glassy = (color, opacity = 0.35) => material(`glass${color},${opacity}`, () => standard({ color, roughness: 0.05, transparent: true, opacity, depthWrite: false }));
const ground = (key, wide, each) => material(`ground${key}${wide}`, () => { const map = pixels(each, { repeat: 1 }); map.repeat.setScalar(wide); return standard({ map, roughness: 1 }); });
const grass = wide => ground('grass', wide, i => { const v = FINE[i] * 0.3 + BROAD[i] * 0.4; return [0.27 + v * 0.3, 0.43 + v * 0.3, 0.13 + v * 0.16]; });
const earth = wide => ground('earth', wide, i => { const v = FINE[i] * 0.3 + BROAD[i] * 0.35; return [0.47 + v * 0.32, 0.36 + v * 0.3, 0.24 + v * 0.25]; });

// ---- hay ----
// Straws lying across each other, seamless. Each is drawn again at the other side where it sticks out.
const strawMap = once(() => canvasTexture(1024, 1024, (c, w) => {
  const { fraction } = dice(21);
  c.fillStyle = '#a5762b';
  c.fillRect(0, 0, w, w);
  c.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const late = i / 5200, x = fraction() * w, y = fraction() * w, a = fraction() * 7, long = 40 + fraction() * 110, dx = Math.cos(a) * long, dy = Math.sin(a) * long, tone = fraction();
    const light = 34 + late * 26 + tone * 12, lines = [[`hsl(36 60% ${light * 0.5}% / .55)`, 8, 2.5], [`hsl(${39 + tone * 9} ${58 + tone * 16}% ${light}%)`, 4.5 + fraction() * 2.5, 0], [`hsl(47 80% ${light + 16}% / .8)`, 1.4, -1.2]];
    for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
      const X = x + ox, Y = y + oy;
      if (Math.max(X, X + dx) < -9 || Math.min(X, X + dx) > w + 9 || Math.max(Y, Y + dy) < -9 || Math.min(Y, Y + dy) > w + 9) continue;
      for (const [style, wide, off] of lines) {
        c.strokeStyle = style;
        c.lineWidth = wide;
        c.beginPath();
        c.moveTo(X + off, Y + off);
        c.lineTo(X + dx + off, Y + dy + off);
        c.stroke();
      }
    }
  }
}, { repeat: 1 }));
// The ring Hamlet draws: x, z and how wide. No ring is a width of 0.
const sniffed = { value: null };
function hayPaint() {
  sniffed.value ??= new THREE.Vector4();
  const m = standard({ map: strawMap(), bumpMap: strawMap(), bumpScale: 3, roughness: 0.8, envMapIntensity: 0.75 });
  m.onBeforeCompile = shader => {
    shader.uniforms.ring = sniffed;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vLies; void main() { vLies = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec4 ring; varying vec3 vLies; void main() { if (vLies.y < 0.012 + texture2D(map, vMapUv * 0.7).g * 0.05) discard;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // Light and dark patches, so that a big heap does not look like a carpet.
        diffuseColor.rgb *= vec3(1.16, 0.97, 0.68) * (0.55 + 1.15 * texture2D(map, vMapUv * 0.09).g);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (ring.z > 0.0) {
          float off = distance(vLies.xz, ring.xy), wide = 0.05 + ring.z * 0.045;
          totalEmissiveRadiance += vec3(1.0, 0.12, 0.45) * ((1.0 - smoothstep(wide * 0.5, wide, abs(off - ring.z))) * 0.95 + step(off, ring.z) * 0.13 * (1.0 + ring.w));
        }`);
  };
  return m;
}
// Loose straws that stick out of the hay around the player. The same few thousand are used over and over as the player walks.
function strawPaint(heights, { half, cell, tile, long, reach }) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const uniforms = m.userData = { heights: { value: heights }, grid: { value: new THREE.Vector4(half, cell, tile, long) }, me: { value: new THREE.Vector3() }, reach: { value: reach } };
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `attribute vec4 aLies; uniform sampler2D heights; uniform vec4 grid; uniform vec3 me; uniform float reach; varying vec3 vTone;
        float spot(ivec2 i) { return texelFetch(heights, clamp(i, ivec2(0), ivec2(${GRID - 1})), 0).r; }
        float high(vec2 p) {
          vec2 u = (p + grid.x) / grid.y, f = fract(u); ivec2 i = ivec2(floor(u));
          return mix(mix(spot(i), spot(i + ivec2(1, 0)), f.x), mix(spot(i + ivec2(0, 1)), spot(i + ivec2(1, 1)), f.x), f.y);
        }
        void main() {`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `
        vec2 p = me.xy + mod(aLies.xy * grid.z - me.xy, grid.z) - grid.z * 0.5;
        float turn = aLies.z * 6.2832, far = distance(p, me.xy) / grid.z * 2.0, size = grid.w * (0.5 + aLies.w * 0.9) * (1.0 - smoothstep(0.75, 1.0, far)) * smoothstep(grid.w * 9.0 - 3.0, grid.w * 9.0, distance(p, cameraPosition.xz));
        vec2 way = vec2(cos(turn), sin(turn)), tip = p + way * size;
        float here = high(p), there = high(tip), rise = fract(aLies.w * 7.3) * 0.6;
        // Where the hay is gone, a few straws are left on the floor.
        if (here < 0.03) { if (fract(aLies.w * 31.0) > 0.16 || length(p) > reach) size = 0.0; here = 0.01; there = 0.012; rise = 0.0; }
        vec2 side = vec2(-way.y, way.x) * position.x * grid.w;
        vec3 transformed = vec3(mix(p, tip, position.z), 0.0).xzy;
        transformed.xz += side;
        transformed.y = mix(here, there, position.z) + rise * size * position.z + 0.005;
        if (size == 0.0) transformed = vec3(0.0, -50.0, 0.0);
        vTone = mix(vec3(0.42, 0.23, 0.04), mix(vec3(0.88, 0.53, 0.11), vec3(1.0, 0.77, 0.3), fract(aLies.w * 13.0)), 0.35 + position.z * 0.65);`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vTone; void main() {').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;');
  };
  return m;
}

// ---- skies. Colours are from 0 to 255: `top` overhead and `haze` at the horizon ----
const MOODS = {
  barn: { top: [84, 148, 214], haze: [226, 232, 226], clouds: 0.4, sun: [-11, 8, 5], light: 0xffe2b0, bright: 4, shade: 1.5, far: 400 },
  yard: { top: [66, 138, 214], haze: [214, 230, 236], clouds: 0.45, sun: [-8, 11, 7], light: 0xfff0d2, bright: 3, shade: 0.7, far: 420 },
  field: { top: [58, 126, 206], haze: [236, 228, 200], clouds: 0.5, sun: [9, 9, 8], light: 0xffe6b8, bright: 3.1, shade: 0.7, far: 620 },
  dusk: { top: [70, 82, 158], haze: [255, 190, 128], clouds: 0.55, sun: [-10, 5.5, 9], light: 0xffc07c, bright: 3.2, shade: 0.9, far: 900 },
};
function skyPicture({ top, haze, clouds, sun }) {
  const w = 1024, h = 512, t = canvasTexture(w, h, c => {
    const image = c.createImageData(w, h), d = image.data, len = Math.hypot(...sun), [sx, sy, sz] = sun.map(v => v / len);
    const at = (u, v) => {
      const x = ((u % 1) + 1) % 1 * GRAIN, y = ((v % 1) + 1) % 1 * GRAIN, x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, p = (a, b) => BROAD[(b % GRAIN) * GRAIN + a % GRAIN];
      return mix(mix(p(x0, y0), p(x0 + 1, y0), tx), mix(p(x0, y0 + 1), p(x0 + 1, y0 + 1), tx), ty);
    };
    for (let j = 0; j < h; j++) {
      const up = Math.sin((0.5 - (j + 0.5) / h) * Math.PI), flat = Math.sqrt(1 - up * up);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w - 0.5) * Math.PI * 2, x = Math.cos(a) * flat, z = Math.sin(a) * flat, o = (j * w + i) * 4;
        d[o + 3] = 255;
        // Below is grass and hay, which light things warmly from underneath.
        if (up < 0) { for (let k = 0; k < 3; k++) d[o + k] = mix(haze[k], [150, 134, 84][k], Math.min(1, -up * 5)); continue; }
        const near = Math.max(0, x * sx + up * sy + z * sz), high = up ** 0.5, u = x / (up + 0.18), v = z / (up + 0.18), thick = at(u * 0.13 + 0.2, v * 0.13) * 0.7 + at(u * 0.45, v * 0.45 + 0.4) * 0.3;
        const cloud = smooth(0.78 - clouds * 0.5, 1.02 - clouds * 0.45, thick) * smooth(0, 0.16, up), shade = 1 - smooth(0.5, 0.95, thick) * 0.2, glow = near ** 90 * 90 + near ** 8 * 26;
        for (let k = 0; k < 3; k++) d[o + k] = mix(mix(haze[k], top[k], high), mix(haze[k], 252, 0.6) * shade, cloud) + glow * (1 - k * 0.2);
      }
    }
    c.putImageData(image, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
