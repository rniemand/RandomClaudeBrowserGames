// What things are made of: worn paint, steel, rust, timber, gravel and the sky. Every picture is worked out here, none is loaded.

// ---- the ground ----
function gravel() {
  const { fraction } = dice(21), size = 1024, stones = [];
  for (let i = 0; i < 9000; i++) stones.push({ x: fraction() * size, y: fraction() * size, r: 1 + fraction() ** 7 * 8, a: fraction() * 3.14, s: 0.55 + fraction() * 0.4, v: fraction() });
  stones.sort((a, b) => a.r - b.r);
  const each = (c, draw) => { for (const p of stones) for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) if (Math.abs(p.x + ox - 512) < 530 && Math.abs(p.y + oy - 512) < 530) draw(p, p.x + ox, p.y + oy); };
  const base = (c, shade) => {
    const small = document.createElement('canvas');
    small.width = small.height = GRAIN;
    const s = small.getContext('2d'), image = s.createImageData(GRAIN, GRAIN);
    for (let i = 0; i < FINE.length; i++) image.data.set([...shade(i), 255], i * 4);
    s.putImageData(image, 0, 0);
    c.drawImage(small, 0, 0, size, size);
  };
  const oval = (c, x, y, r, s, a) => { c.beginPath(); c.ellipse(x, y, r, r * s, a, 0, 6.3); c.fill(); };
  const map = canvasTexture(size, size, c => {
    base(c, i => { const v = 88 + BROAD[i] * 34 + FINE[i] * 34; return [v, v * 0.91, v * 0.79]; });
    each(c, (p, x, y) => {
      c.fillStyle = 'rgba(48,42,36,.35)';
      oval(c, x + p.r * 0.15, y + p.r * 0.2, p.r * 1.12, p.s, p.a);
      const v = 98 + p.v * 58;
      c.fillStyle = `rgb(${v},${v * (0.93 + p.v * 0.05)},${v * (0.82 + (p.v * 7 % 1) * 0.14)})`;
      oval(c, x, y, p.r, p.s, p.a);
    });
  }, { repeat: 1 });
  const bumpMap = canvasTexture(size, size, c => {
    base(c, i => { const v = 50 + FINE[i] * 70; return [v, v, v]; });
    each(c, (p, x, y) => {
      for (const [k, v] of [[1, 120], [0.75, 170], [0.45, 205]]) {
        c.fillStyle = `rgb(${v},${v},${v})`;
        oval(c, x, y, p.r * k, p.s, p.a);
      }
    });
  }, { data: true, repeat: 1 });
  for (const t of [map, bumpMap]) t.repeat.set(900 / 3.4, 900 / 3.4);
  return standard({ map, bumpMap, bumpScale: 1.6, roughness: 1, envMapIntensity: 0.8, vertexColors: true });
}

// ---- the sky: what one sees above, what lights the shade, and what steel mirrors ----
const SUN = [11, 14, 10];
const HAZE = 0xb4c0c6;
const sky = once(() => {
  const w = 1536, h = 768, t = canvasTexture(w, h, c => {
    const image = c.createImageData(w, h), d = image.data, len = Math.hypot(...SUN), [sx, sy, sz] = SUN.map(v => v / len);
    const at = (u, v) => {
      const x = ((u % 1) + 1) % 1 * GRAIN, y = ((v % 1) + 1) % 1 * GRAIN, x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
      const p = (a, b) => BROAD[(b % GRAIN) * GRAIN + a % GRAIN];
      return (p(x0, y0) * (1 - tx) + p(x0 + 1, y0) * tx) * (1 - ty) + (p(x0, y0 + 1) * (1 - tx) + p(x0 + 1, y0 + 1) * tx) * ty;
    };
    for (let j = 0; j < h; j++) {
      const up = Math.sin((0.5 - (j + 0.5) / h) * Math.PI), flat = Math.sqrt(1 - up * up);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w - 0.5) * Math.PI * 2, x = Math.cos(a) * flat, z = Math.sin(a) * flat, o = (j * w + i) * 4;
        if (up < 0) {
          const k = Math.min(1, -up * 6);
          d[o] = 180 - 76 * k; d[o + 1] = 192 - 97 * k; d[o + 2] = 198 - 116 * k; d[o + 3] = 255;
          continue;
        }
        const near = Math.max(0, x * sx + up * sy + z * sz), high = Math.pow(up, 0.55), u = x / (up + 0.16), v = z / (up + 0.16);
        const thick = at(u * 0.13 + 0.2, v * 0.13) * 0.72 + at(u * 0.47, v * 0.47 + 0.4) * 0.28;
        const cloud = smooth(0.44, 0.7, thick) * smooth(0.02, 0.2, up) * 0.93, shade = 1 - smooth(0.55, 0.9, thick) * 0.3, glow = near ** 60 * 70 + near ** 6 * 22;
        const c1 = [180 - 104 * high, 192 - 68 * high, 198 - 24 * high], c2 = [232 * shade, 234 * shade, 238 * shade];
        for (let k = 0; k < 3; k++) d[o + k] = c1[k] + (c2[k] - c1[k]) * cloud + glow * (1 - k * 0.12);
        d[o + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
});
// A soft dark patch where something heavy meets the ground.
const blotch = once(() => new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false,
  map: canvasTexture(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, 'rgba(18,15,12,.72)');
    g.addColorStop(0.55, 'rgba(18,15,12,.42)');
    g.addColorStop(1, 'rgba(18,15,12,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
}));
// A broad-leaved tree on nothing, seen from the side: clumps of small leaves, lit from above, with sky showing between.
function treePicture(kind) {
  const { fraction } = dice(40 + kind), size = 1024;
  return canvasTexture(size, size, c => {
    c.strokeStyle = '#3a332b';
    c.lineCap = 'round';
    const clumps = [], branch = (x, y, a, long, w) => {
      const x2 = x + Math.cos(a) * long, y2 = y - Math.sin(a) * long;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + x2) / 2 + (fraction() - 0.5) * long * 0.2, (y + y2) / 2, x2, y2);
      c.stroke();
      if (long < 160) clumps.push([x2, y2, 34 + fraction() * 40]);
      if (long < 74) return;
      for (let i = 0; i < 3; i++) branch(x2, y2, a + (fraction() - 0.5) * 1.8, long * (0.6 + fraction() * 0.2), w * 0.6);
    };
    branch(512, 1024, 1.57 + (fraction() - 0.5) * 0.12, 215 + kind * 14, 30);
    // The far side first, darker.
    clumps.sort((p, q) => q[1] - p[1]);
    for (const back of [true, false]) for (const [x, y, r] of clumps) for (let i = 0; i < (back ? 120 : 170); i++) {
      const a = fraction() * 6.3, d = Math.sqrt(fraction()) * r * (back ? 1.15 : 1), px = x + Math.cos(a) * d * 1.25, py = y + Math.sin(a) * d * 0.8;
      if (px < 8 || px > 1016 || py < 8) continue;
      const v = (back ? 0.42 : 0.74 - Math.sin(a) * d / r * 0.34) + (fraction() - 0.5) * 0.3 + (560 - y) / 2600, warm = fraction() * 14;
      c.fillStyle = `rgb(${66 * v + warm},${76 * v + 8},${38 * v + 5})`;
      c.beginPath();
      c.ellipse(px, py, 2.6 + fraction() * 3, 1.5 + fraction() * 1.6, fraction() * 3, 0, 6.3);
      c.fill();
    }
  });
}
// Rain water in a dip: smooth and dark, so that it mirrors the sky.
const puddle = once(() => standard({
  color: 0x4a4034, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
  map: canvasTexture(256, 256, c => {
    const image = c.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) {
      const x = i % 256, y = i >> 8, d = Math.hypot(x - 128, y - 128) / 128;
      image.data.set([255, 255, 255, 240 * smooth(0.05, 0.1, 0.62 - d + (BROAD[(y * 2) * GRAIN + x * 2] - 0.5) * 0.9)], i * 4);
      if (d > 0.97) image.data[i * 4 + 3] = 0;
    }
    c.putImageData(image, 0, 0);
  }),
}));
// Two ruts pressed by wheels, 1 metre of picture to 1 of ground.
const ruts = once(() => {
  const m = standard({ color: 0x4d443a, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: canvasTexture(256, 256, c => {
    for (const x of [40, 176]) for (let y = 0; y < 256; y += 8) for (let k = 0; k < 5; k++) {
      c.fillStyle = `rgba(255,255,255,${0.22 + BROAD[(y * 2) * GRAIN + x + k * 9] * 0.42})`;
      c.fillRect(x + k * 8, y + (k % 2) * 4, 7, 5);
    }
  }, { repeat: 1 }) });
  return m;
});
