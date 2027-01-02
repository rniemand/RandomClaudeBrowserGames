// What things are made of, the snow that goes away when it is cleared, and the skies. Every picture is worked out here, none is loaded.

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
