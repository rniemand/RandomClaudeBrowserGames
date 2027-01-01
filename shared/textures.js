// Shared: pictures for three.js materials, worked out in the browser instead of loaded. Load it, with `defer`, after
// random.js and before the file that makes the materials.
//
//   const GRAIN = 256, { cloudy, pixels } = grainOf(GRAIN);
//   const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 6, 12);                  two kinds of noise
//   const wood = once(() => pixels(i => [0.6 + FINE[i] * 0.2, 0.4, 0.2], { repeat: 2 }));
//   const sign = canvasTexture(256, 64, (c, w, h) => { c.fillRect(0, 0, w, h); });     draw with a canvas
//   new THREE.MeshStandardMaterial({ map: wood() });
//
// canvasTexture(w, h, draw, options)  a texture from draw(c, w, h). Options: `data` for bump and roughness pictures, which
//                                     are not colours; `repeat`, a number or [across, up], to cover a surface again and
//                                     again; `sharp`, the anisotropy, 8 if left out.
// grainOf(size, fade)                 tools for square pictures of `size` points. `fade` is how loud each finer layer of
//                                     noise is beside the one before, 0.5 if left out. It gives:
//   cloudy(fx, fy, octaves, seed)     noise from 0 to 1 that repeats without seams, as a Float32Array of size × size.
//                                     `fx` and `fy` are how many blobs fit across and down. The same seed gives the same.
//   pixels(each, options)             a texture from each(i, x, y), which gives [r, g, b] or one grey, from 0 to 1.
//                                     Three.js wants roughness in green and metal in blue.
// once(make)                          a function that calls make() the first time only. Textures are slow to make.
// clamp(v, a, b), smooth(a, b, v), mix(a, b, k)   the usual ones. `a` and `b` of clamp are 0 and 1 if left out.
//
// index.html must name these three.js classes, in both lists: CanvasTexture, RepeatWrapping, SRGBColorSpace

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const once = make => { let made; return () => (made ??= make()); };

function canvasTexture(w, h, draw, { data = false, repeat = 0, sharp = 8 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = sharp;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...(Array.isArray(repeat) ? repeat : [repeat, repeat]));
  }
  return t;
}

const grainOf = (size, fade = 0.5) => ({
  cloudy(fx, fy, octaves, seed) {
    const { fraction } = dice(seed), out = new Float32Array(size * size);
    let loud = 1, least = Infinity, most = -Infinity;
    for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= fade) {
      const grid = Float32Array.from({ length: fx * fy }, () => fraction());
      for (let y = 0; y < size; y++) {
        const v = y / size * fy, y0 = Math.floor(v), ty = (v - y0) ** 2 * (3 - 2 * (v - y0)), a = y0 % fy * fx, b = (y0 + 1) % fy * fx;
        for (let x = 0; x < size; x++) {
          const u = x / size * fx, x0 = Math.floor(u), tx = (u - x0) ** 2 * (3 - 2 * (u - x0)), l = x0 % fx, r = (x0 + 1) % fx;
          out[y * size + x] += mix(mix(grid[a + l], grid[a + r], tx), mix(grid[b + l], grid[b + r], tx), ty) * loud;
        }
      }
    }
    for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
    return out.map(v => (v - least) / (most - least));
  },
  pixels: (each, options) => canvasTexture(size, size, c => {
    const image = c.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const v = each(i, i % size, Math.floor(i / size)), [r, g, b] = Array.isArray(v) ? v : [v, v, v];
      image.data.set([r * 255, g * 255, b * 255, 255], i * 4);
    }
    c.putImageData(image, 0, 0);
  }, options),
});
