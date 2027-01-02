// Shared: 3D models as flat pictures for a 2D canvas, from a small renderer in software. It needs no three.js, and a game
// that draws on a 2D canvas can show hundreds of its pictures at once. Load it with `defer` before the game's scripts.
//
//   const mesh = new Sprites.Mesh().cyl(0, 0, 0, 0.3, 0.2, 1, { c: 0x8a5d36, p: 'wood' });
//   const spr = Sprites.bake(mesh, { scale: 2 });
//   g.drawImage(spr.img, x - spr.ox / spr.s, y - spr.oy / spr.s, spr.w / spr.s, spr.h / spr.s);
//
// Mesh              a model made of box(), cyl(), ball(), limb(), roof(), quad() and tri(). at() and push() move what follows.
//                   z is up, and it looks along x. One unit is a tile, `HW` * 2 wide on the canvas at a scale of 1.
//                   A material is { c: 0xrrggbb, p: 'brick', e: 0.5 }: its colour, one of the patterns brick, wood, tile,
//                   thatch, rock, leaf and fur, and how much it glows, from 0 to 1. Only `c` is a must.
// bake(mesh, {...}) { img, ox, oy, s, w, h, sh }: a picture seen from above at a slant, the place in it where the model stands, its
//                   scale, its size, and its shadow { img, ox, oy }. Options: `scale`; `ss`, how finely it is drawn; `shadow`;
//                   `selfShadow`, for buildings; `clip`, a height above which nothing is drawn.
// toObject(mesh)    the same model for three.js: y is up, and it looks along z. Loses the patterns.
// fromShape(g)      a Mesh of a three.js geometry coloured by vertex, so that models made for three.js can be baked too.
//                   Assets.sprite(id, options, ...) does all of it for a model in the library.
// HW, HH, Z_PX      half the width and height of a tile on the canvas, and the height of one unit
//
// toObject() needs these three.js classes: BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial.

const Sprites = (() => {
  const HW = 32; // half tile on screen
  const HH = 16;
  const SC = HW * Math.SQRT2,
    ZS = SC * Math.cos(Math.PI / 6); // pixels per world unit, and per unit height
  const Z_PX = ZS;
  const Lv = (() => {
    const v = [-0.16, 0.56, 0.8],
      l = Math.hypot(...v);
    return v.map(c => c / l);
  })();

  const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  // Material: { c: 0xrrggbb, p?: 'brick'|'wood'|'tile'|'thatch'|'rock'|'leaf'|'fur', e?: emissive 0..1 }
  class Mesh {
    constructor() {
      this.isSpriteMesh = true;
      this.P = [];
      this.N = [];
      this.M = [];
      this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
      this.st = [];
    }
    push(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, s = 1) {
      this.st.push(this.m);
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch),
        cr = Math.cos(roll),
        sr = Math.sin(roll);
      // yaw about z, then pitch about y (positive lifts +x), then roll about x
      const r = [
          cy * cp,
          -sy * cr - cy * sp * sr,
          sy * sr - cy * sp * cr,
          sy * cp,
          cy * cr - sy * sp * sr,
          -cy * sr - sy * sp * cr,
          sp,
          cp * sr,
          cp * cr,
        ].map(v => v * s),
        a = this.m,
        o = [];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) o.push(a[i * 4] * r[j] + a[i * 4 + 1] * r[3 + j] + a[i * 4 + 2] * r[6 + j]);
        o.push(a[i * 4] * x + a[i * 4 + 1] * y + a[i * 4 + 2] * z + a[i * 4 + 3]);
      }
      this.m = o;
      return this;
    }
    pop() {
      this.m = this.st.pop();
      return this;
    }
    at(x, y, z, yaw, fn, pitch = 0, roll = 0, s = 1) {
      this.push(x, y, z, yaw, pitch, roll, s);
      fn(this);
      return this.pop();
    }
    v(p, n) {
      const m = this.m;
      this.P.push(
        m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
        m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
        m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11],
      );
      const x = m[0] * n[0] + m[1] * n[1] + m[2] * n[2],
        y = m[4] * n[0] + m[5] * n[1] + m[6] * n[2],
        z = m[8] * n[0] + m[9] * n[1] + m[10] * n[2],
        l = Math.hypot(x, y, z) || 1;
      this.N.push(x / l, y / l, z / l);
    }
    tri(a, b, c, mat, na, nb, nc) {
      if (!na) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        na = nb = nc = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      }
      this.v(a, na);
      this.v(b, nb);
      this.v(c, nc);
      this.M.push(mat);
    }
    quad(a, b, c, d, mat) {
      this.tri(a, b, c, mat);
      this.tri(a, c, d, mat);
      return this;
    }
    // Box centred on x,y sitting on z. tx/ty scale the top.
    box(x, y, z, w, d, h, mat, tx = 1, ty = tx) {
      const a = w / 2,
        b = d / 2,
        A = a * tx,
        B = b * ty,
        p = [
          [x - a, y - b, z],
          [x + a, y - b, z],
          [x + a, y + b, z],
          [x - a, y + b, z],
          [x - A, y - B, z + h],
          [x + A, y - B, z + h],
          [x + A, y + B, z + h],
          [x - A, y + B, z + h],
        ];
      this.quad(p[4], p[5], p[6], p[7], mat);
      this.quad(p[1], p[2], p[6], p[5], mat);
      this.quad(p[2], p[3], p[7], p[6], mat);
      this.quad(p[3], p[0], p[4], p[7], mat);
      this.quad(p[0], p[1], p[5], p[4], mat);
      this.quad(p[3], p[2], p[1], p[0], mat);
      return this;
    }
    cyl(x, y, z, r0, r1, h, mat, s = 12) {
      const sl = (r0 - r1) / (h || 1e-6);
      for (let i = 0; i < s; i++) {
        const a = (i / s) * 6.28319,
          b = ((i + 1) / s) * 6.28319,
          ca = Math.cos(a),
          sa = Math.sin(a),
          cb = Math.cos(b),
          sb = Math.sin(b),
          na = [ca, sa, sl],
          nb = [cb, sb, sl];
        const p = [x + ca * r0, y + sa * r0, z],
          q = [x + cb * r0, y + sb * r0, z],
          t = [x + ca * r1, y + sa * r1, z + h],
          u = [x + cb * r1, y + sb * r1, z + h];
        if (s <= 6) {
          this.quad(p, q, u, t, mat);
        } else {
          this.tri(p, q, u, mat, na, nb, nb);
          if (r1 > 0.001) this.tri(p, u, t, mat, na, nb, na);
        }
        if (r1 > 0.001) this.tri(t, u, [x, y, z + h], mat);
        if (r0 > 0.001) this.tri(q, p, [x, y, z], mat);
      }
      return this;
    }
    ball(x, y, z, rx, ry, rz, mat, s = 10, from = -1) {
      // from: -1 whole, 0 upper half
      const R = Math.max(4, s >> 1),
        f0 = from < 0 ? -Math.PI / 2 : 0,
        pt = (i, j) => {
          const f = f0 + ((Math.PI / 2 - f0) * j) / R,
            a = (i / s) * 6.28319,
            c = Math.cos(f),
            n = [Math.cos(a) * c, Math.sin(a) * c, Math.sin(f)];
          return [
            [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz],
            [n[0] / rx, n[1] / ry, n[2] / rz],
          ];
        };
      for (let j = 0; j < R; j++)
        for (let i = 0; i < s; i++) {
          const a = pt(i, j),
            b = pt(i + 1, j),
            c = pt(i + 1, j + 1),
            d = pt(i, j + 1);
          this.tri(a[0], b[0], c[0], mat, a[1], b[1], c[1]);
          if (j < R - 1) this.tri(a[0], c[0], d[0], mat, a[1], c[1], d[1]);
        }
      return this;
    }
    limb(a, b, r0, r1, mat, s = 7) {
      // round bar between two points
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        L = Math.hypot(...d) || 1e-6,
        t = d.map(v => v / L),
        q = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      let u = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]];
      const l = Math.hypot(...u);
      u = u.map(v => v / l);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const n = i => {
          const g = (i / s) * 6.28319,
            c = Math.cos(g),
            e = Math.sin(g);
          return [u[0] * c + w[0] * e, u[1] * c + w[1] * e, u[2] * c + w[2] * e];
        },
        P = (o, m, r) => [o[0] + m[0] * r, o[1] + m[1] * r, o[2] + m[2] * r];
      for (let i = 0; i < s; i++) {
        const m = n(i),
          k = n(i + 1);
        this.tri(P(a, m, r0), P(a, k, r0), P(b, k, r1), mat, m, k, k);
        this.tri(P(a, m, r0), P(b, k, r1), P(b, m, r1), mat, m, k, m);
        this.tri(P(b, m, r1), P(b, k, r1), b, mat);
        this.tri(P(a, k, r0), P(a, m, r0), a, mat);
      }
      return this;
    }
    // Pitched roof: ridge along x (or y), sitting on z, with gable ends in gm.
    roof(x, y, z, w, d, h, mat, gm, alongY = false, ins = 0) {
      this.push(x, y, z, alongY ? Math.PI / 2 : 0);
      if (alongY) [w, d] = [d, w];
      const a = w / 2,
        b = d / 2,
        r = a - ins,
        t = 0.05;
      this.quad([a, b, 0], [-a, b, 0], [-r, 0, h], [r, 0, h], mat);
      this.quad([-a, -b, 0], [a, -b, 0], [r, 0, h], [-r, 0, h], mat);
      this.quad([a, b, -t], [-a, b, -t], [-a, b, 0], [a, b, 0], mat);
      this.quad([-a, -b, -t], [a, -b, -t], [a, -b, 0], [-a, -b, 0], mat);
      this.tri([a, -b, 0], [a, b, 0], [r, 0, h], ins ? mat : gm);
      this.tri([-a, b, 0], [-a, -b, 0], [-r, 0, h], ins ? mat : gm);
      return this.pop();
    }
  }

  const h2 = (x, y) => {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const fr = v => v - Math.floor(v);
  function pattern(p, x, y, z, nx, ny, nz) {
    const u = Math.abs(nx) > Math.abs(ny) ? y : x;
    let r, a, b;
    switch (p) {
      case 'brick':
        if (nz > 0.8) {
          a = Math.floor(x * 5);
          b = Math.floor(y * 5);
          return 0.9 + h2(a, b) * 0.18 - (fr(x * 5) < 0.1 || fr(y * 5) < 0.1 ? 0.16 : 0);
        }
        r = Math.floor(z * 7.5);
        a = u * 4 + (r & 1) * 0.5;
        return 0.86 + h2(Math.floor(a), r) * 0.26 - (fr(z * 7.5) < 0.16 || fr(a) < 0.09 ? 0.2 : 0);
      case 'wood':
        a = nz > 0.8 ? x * 7 : u * 7;
        return (
          0.86 +
          h2(Math.floor(a), 7) * 0.24 -
          (fr(a) < 0.13 ? 0.24 : 0) +
          (h2(Math.floor(a * 6), Math.floor(z * 5)) - 0.5) * 0.08
        );
      case 'tile':
        r = Math.floor(z * 9);
        a = (Math.abs(nx) > Math.abs(ny) ? y : x) * 6 + (r & 1) * 0.5;
        return 0.8 + fr(z * 9) * 0.22 + h2(Math.floor(a), r) * 0.16 - (fr(a) < 0.1 ? 0.12 : 0);
      case 'thatch':
        return 0.8 + h2(Math.floor(u * 26), Math.floor(z * 5)) * 0.28 - (fr(z * 5) < 0.12 ? 0.15 : 0);
      case 'rock':
        return (
          0.8 +
          h2(Math.floor(x * 7 + z * 3), Math.floor(y * 7 - z * 4)) * 0.2 +
          h2(Math.floor(x * 19), Math.floor(z * 19 + y * 13)) * 0.14
        );
      case 'leaf':
        return 0.72 + h2(Math.floor(x * 13 + z * 5), Math.floor(y * 13 + z * 9)) * 0.5;
      case 'fur':
        return 0.82 + h2(Math.floor(x * 24 + z * 9), Math.floor(y * 24)) * 0.3;
    }
    return 1;
  }

  const newCanvas = (w, h) => new OffscreenCanvas(w, h);
  // Bake to { img, ox, oy, s }: draw img at (sx-ox, sy-oy) scaled by 1/s.
  function bake(
    mesh,
    { scale = 1.5, ss = 2, clip = 1e9, shadow = true, selfShadow = false, view = 0 } = {},
  ) {
    const S = scale * ss,
      { P, N, M } = mesh,
      nv = P.length / 3,
      X = new Float32Array(nv),
      Y = new Float32Array(nv),
      D = new Float32Array(nv);
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    const kx = HW * S,
      ky = HH * S,
      kz = ZS * S;
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3],
        y = P[i * 3 + 1],
        z = P[i * 3 + 2];
      X[i] = (x - y) * kx;
      Y[i] = (x + y) * ky - z * kz;
      D[i] = (x + y) * 0.612 + z * 0.5;
      if (X[i] < x0) x0 = X[i];
      if (X[i] > x1) x1 = X[i];
      if (Y[i] < y0) y0 = Y[i];
      if (Y[i] > y1) y1 = Y[i];
    }
    const pad = 2 * ss;
    x0 = Math.floor((x0 - pad) / ss) * ss;
    y0 = Math.floor((y0 - pad) / ss) * ss;
    const W = Math.ceil((x1 + pad - x0) / ss) * ss,
      H = Math.ceil((y1 + pad - y0) / ss) * ss;
    const zb = new Float32Array(W * H).fill(-1e9),
      col = new Uint8ClampedArray(W * H * 3);
    // Optional light-space depth map for self shadowing.
    let sm = null,
      sw = 0,
      sx0 = 1e9,
      sy0 = 1e9;
    const RS = 26,
      Lx = Lv[0],
      Ly = Lv[1],
      Lz = Lv[2],
      hl = Math.hypot(Lx, Ly),
      ux = -Ly / hl,
      uy = Lx / hl,
      vx = (-Lx * Lz) / hl,
      vy = (-Ly * Lz) / hl,
      vz = hl;
    if (selfShadow) {
      let a1 = -1e9,
        b1 = -1e9;
      const A = new Float32Array(nv),
        B = new Float32Array(nv),
        C = new Float32Array(nv);
      for (let i = 0; i < nv; i++) {
        const x = P[i * 3],
          y = P[i * 3 + 1],
          z = P[i * 3 + 2];
        A[i] = (x * ux + y * uy) * RS;
        B[i] = (x * vx + y * vy + z * vz) * RS;
        C[i] = x * Lx + y * Ly + z * Lz;
        sx0 = Math.min(sx0, A[i]);
        sy0 = Math.min(sy0, B[i]);
        a1 = Math.max(a1, A[i]);
        b1 = Math.max(b1, B[i]);
      }
      sx0 = Math.floor(sx0) - 1;
      sy0 = Math.floor(sy0) - 1;
      sw = Math.ceil(a1 - sx0) + 2;
      const sh = Math.ceil(b1 - sy0) + 2;
      sm = new Float32Array(sw * sh).fill(-1e9);
      for (let t = 0; t < M.length; t++) {
        const i = t * 3;
        if (Math.min(P[i * 3 + 2], P[i * 3 + 5], P[i * 3 + 8]) > clip) continue;
        tri(
          A[i] - sx0,
          B[i] - sy0,
          A[i + 1] - sx0,
          B[i + 1] - sy0,
          A[i + 2] - sx0,
          B[i + 2] - sy0,
          sw,
          sh,
          (o, a, b, c) => {
            const d = C[i] * a + C[i + 1] * b + C[i + 2] * c;
            if (d > sm[o]) sm[o] = d;
          },
        );
      }
    }
    for (let t = 0; t < M.length; t++) {
      const i = t * 3,
        j = i * 3,
        mat = M[t],
        c = mat.c,
        cr = (c >> 16) & 255,
        cg = (c >> 8) & 255,
        cb = c & 255,
        e = mat.e || 0,
        pt = mat.p;
      const fx = N[j] + N[j + 3] + N[j + 6],
        fy = N[j + 1] + N[j + 4] + N[j + 7],
        fz = N[j + 2] + N[j + 5] + N[j + 8],
        back = fx * 0.612 + fy * 0.612 + fz * 0.5 < 0 && clip > 1e8;
      if (back && fx * 0.612 + fy * 0.612 + fz * 0.5 < -0.9) continue;
      tri(
        X[i] - x0,
        Y[i] - y0,
        X[i + 1] - x0,
        Y[i + 1] - y0,
        X[i + 2] - x0,
        Y[i + 2] - y0,
        W,
        H,
        (o, a, b, g) => {
          const d = D[i] * a + D[i + 1] * b + D[i + 2] * g;
          if (d <= zb[o]) return;
          const x = P[j] * a + P[j + 3] * b + P[j + 6] * g,
            y = P[j + 1] * a + P[j + 4] * b + P[j + 7] * g,
            z = P[j + 2] * a + P[j + 5] * b + P[j + 8] * g;
          if (z > clip) return;
          zb[o] = d;
          let nx = N[j] * a + N[j + 3] * b + N[j + 6] * g,
            ny = N[j + 1] * a + N[j + 4] * b + N[j + 7] * g,
            nz = N[j + 2] * a + N[j + 5] * b + N[j + 8] * g;
          const l = 1 / (Math.hypot(nx, ny, nz) || 1);
          nx *= l;
          ny *= l;
          nz *= l;
          let df = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
          if (sm && df > 0) {
            const q =
              Math.round((x * vx + y * vy + z * vz) * RS - sy0) * sw + Math.round((x * ux + y * uy) * RS - sx0);
            if (sm[q] > x * Lx + y * Ly + z * Lz + 0.07) df *= 0.25;
          }
          const am = 0.4 + 0.16 * nz + 0.07 * nx,
            ao = 0.78 + Math.min(0.22, Math.max(0, z) * 0.7),
            k = (pt ? pattern(pt, x, y, z, nx, ny, nz) : 1) * ao,
            lit = (am + df * 0.82) * (1 - e) + e * 1.15,
            q = o * 3;
          col[q] = cr * k * (lit + df * 0.06 * (1 - e));
          col[q + 1] = cg * k * lit;
          col[q + 2] = cb * k * (lit + (am - 0.3) * 0.12);
        },
      );
    }
    const w = W / ss,
      h = H / ss,
      img = newCanvas(w, h),
      ctx = img.getContext('2d'),
      id = ctx.createImageData(w, h),
      out = id.data;
    // Edge darkening on silhouettes and depth steps, then downsample.
    const edge = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const o = y * W + x,
          z = zb[o];
        if (z < -1e8) continue;
        const m = Math.min(zb[o - 1], zb[o + 1], zb[o - W], zb[o + W]);
        edge[o] = m < -1e8 ? 2 : m < z - 0.16 ? 1 : 0;
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let r = 0,
          g = 0,
          b = 0,
          n = 0;
        for (let j = 0; j < ss; j++)
          for (let i = 0; i < ss; i++) {
            const o = (y * ss + j) * W + x * ss + i;
            if (zb[o] < -1e8) continue;
            const k = edge[o] === 2 ? 0.38 : edge[o] ? 0.62 : 1;
            r += col[o * 3] * k;
            g += col[o * 3 + 1] * k;
            b += col[o * 3 + 2] * k;
            n++;
          }
        if (n) {
          const o = (y * w + x) * 4;
          out[o] = r / n;
          out[o + 1] = g / n;
          out[o + 2] = b / n;
          out[o + 3] = (255 * n) / (ss * ss);
        }
      }
    ctx.putImageData(id, 0, 0);
    const spr = { img: img.transferToImageBitmap(), ox: -x0 / ss, oy: -y0 / ss, s: scale, w, h };
    if (shadow) spr.sh = bakeShadow(mesh, clip);
    return spr;
  }
  function tri(ax, ay, bx, by, cx, cy, W, H, fn) {
    const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(ar) < 1e-6) return;
    const iv = 1 / ar;
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)),
      x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          c = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * iv,
          b = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) * iv,
          a = 1 - b - c;
        if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
        fn(y * W + x, a, b, c);
      }
    }
  }
  function bakeShadow(mesh, clip) {
    const { P, M } = mesh,
      n = P.length / 3,
      q = new Float32Array(n * 2);
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const z = Math.min(Math.max(0, P[i * 3 + 2]), clip) * 0.8,
        x = P[i * 3] - (Lv[0] / Lv[2]) * z,
        y = P[i * 3 + 1] - (Lv[1] / Lv[2]) * z,
        X = (x - y) * HW,
        Y = (x + y) * HH;
      q[i * 2] = X;
      q[i * 2 + 1] = Y;
      x0 = Math.min(x0, X);
      x1 = Math.max(x1, X);
      y0 = Math.min(y0, Y);
      y1 = Math.max(y1, Y);
    }
    x0 = Math.floor(x0) - 4;
    y0 = Math.floor(y0) - 4;
    const c = newCanvas(Math.ceil(x1 - x0) + 5, Math.ceil(y1 - y0) + 5),
      g = c.getContext('2d');
    g.translate(-x0, -y0);
    g.beginPath();
    for (let t = 0; t < M.length; t++) {
      if (P[t * 9 + 2] > clip && P[t * 9 + 5] > clip && P[t * 9 + 8] > clip) continue;
      const i = t * 6,
        a = (q[i + 2] - q[i]) * (q[i + 5] - q[i + 1]) - (q[i + 3] - q[i + 1]) * (q[i + 4] - q[i]);
      g.moveTo(q[i], q[i + 1]);
      if (a > 0) {
        g.lineTo(q[i + 2], q[i + 3]);
        g.lineTo(q[i + 4], q[i + 5]);
      } else {
        g.lineTo(q[i + 4], q[i + 5]);
        g.lineTo(q[i + 2], q[i + 3]);
      }
      g.closePath();
    }
    g.fillStyle = '#0b1020';
    g.fill();
    return { img: c.transferToImageBitmap(), ox: -x0, oy: -y0 };
  }

  // ---- to and from three.js ----
  function toObject(mesh) {
    const group = new THREE.Group(), tone = new THREE.Color();
    for (const glows of [false, true]) {
      const at = [], normals = [], colors = [];
      mesh.M.forEach((mat, t) => {
        if ((mat.e || 0) > 0.5 !== glows) return;
        tone.set(mat.c);
        for (let i = t * 9; i < t * 9 + 9; i += 3) {
          at.push(mesh.P[i + 1], mesh.P[i + 2], mesh.P[i]);
          normals.push(mesh.N[i + 1], mesh.N[i + 2], mesh.N[i]);
          colors.push(tone.r, tone.g, tone.b);
        }
      });
      if (!at.length) continue;
      const g = new THREE.BufferGeometry();
      for (const [name, list] of [['position', at], ['normal', normals], ['color', colors]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3));
      const m = new THREE.Mesh(g, glows ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.castShadow = m.receiveShadow = !glows;
      group.add(m);
    }
    return group;
  }
  // `size` is how many units of the sprite one unit of the geometry takes.
  function fromShape(g, size = 1) {
    const mesh = new Mesh(), { position, normal, color } = g.attributes, tone = new THREE.Color(), known = new Map();
    const at = (a, i, k = 1) => [a.getZ(i) * k, a.getX(i) * k, a.getY(i) * k];
    for (let n = 0; n < (g.index ?? position).count; n += 3) {
      const [a, b, c] = [n, n + 1, n + 2].map(i => (g.index ? g.index.getX(i) : i));
      const hue = color ? tone.setRGB(Math.min(1, color.getX(a)), Math.min(1, color.getY(a)), Math.min(1, color.getZ(a))).getHex() : 0xcccccc;
      if (!known.has(hue)) known.set(hue, { c: hue });
      mesh.tri(at(position, a, size), at(position, b, size), at(position, c, size), known.get(hue), at(normal, a), at(normal, b), at(normal, c));
    }
    return mesh;
  }

  return { HW, HH, Z_PX, hex, Mesh, bake, toObject, fromShape };
})();
