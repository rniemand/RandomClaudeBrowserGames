import { HW, HH, Z_PX } from './raster.js';
import { T, valueNoise } from './map.js';
import { UNITS, BUILDINGS, ABILITIES, rng, clamp } from './data.js';
import {
  unitSprite,
  buildingSprite,
  treeSprite,
  rockSprite,
  decorSprite,
  STAGES,
  WALK_F,
  ATK_F,
  DIE_F,
  TEAM_CSS,
} from './models.js';

const GP = 32; // ground texture pixels per tile
const PAL = {
  green: {
    [T.GRASS]: [
      [92, 128, 58],
      [122, 146, 70],
    ],
    [T.DIRT]: [
      [142, 112, 74],
      [160, 130, 88],
    ],
    [T.SAND]: [
      [178, 158, 108],
      [196, 176, 126],
    ],
    [T.ROCK]: [
      [92, 92, 84],
      [112, 110, 98],
    ],
    [T.ASH]: [
      [82, 74, 70],
      [100, 90, 82],
    ],
    [T.PAVE]: [
      [128, 126, 118],
      [146, 142, 132],
    ],
    deep: [38, 84, 112],
    shallow: [84, 146, 158],
  },
  autumn: {
    [T.GRASS]: [
      [128, 120, 58],
      [154, 134, 70],
    ],
    [T.DIRT]: [
      [134, 102, 68],
      [152, 120, 82],
    ],
    [T.SAND]: [
      [172, 148, 102],
      [190, 166, 118],
    ],
    [T.ROCK]: [
      [94, 86, 78],
      [114, 104, 92],
    ],
    [T.ASH]: [
      [70, 60, 58],
      [90, 74, 68],
    ],
    [T.PAVE]: [
      [126, 120, 112],
      [144, 136, 124],
    ],
    deep: [40, 74, 98],
    shallow: [92, 134, 142],
  },
  snow: {
    [T.GRASS]: [
      [196, 208, 222],
      [226, 234, 242],
    ],
    [T.DIRT]: [
      [146, 136, 130],
      [172, 163, 156],
    ],
    [T.SAND]: [
      [164, 162, 160],
      [186, 186, 186],
    ],
    [T.ROCK]: [
      [104, 108, 116],
      [128, 132, 140],
    ],
    [T.ASH]: [
      [92, 86, 86],
      [112, 104, 102],
    ],
    [T.PAVE]: [
      [134, 136, 142],
      [156, 158, 164],
    ],
    deep: [52, 88, 118],
    shallow: [146, 190, 208],
  },
  ash: {
    [T.GRASS]: [
      [86, 80, 62],
      [104, 94, 70],
    ],
    [T.DIRT]: [
      [104, 84, 72],
      [122, 100, 84],
    ],
    [T.SAND]: [
      [112, 92, 80],
      [130, 108, 90],
    ],
    [T.ROCK]: [
      [54, 48, 52],
      [70, 60, 62],
    ],
    [T.ASH]: [
      [76, 68, 68],
      [96, 84, 80],
    ],
    [T.PAVE]: [
      [72, 64, 70],
      [88, 78, 82],
    ],
    deep: [150, 48, 14],
    shallow: [244, 140, 40],
  },
};
export const VOID = '#080a0f';

export class Renderer {
  constructor(cv) {
    this.cv = cv;
    this.g = cv.getContext('2d', { alpha: false });
    this.cam = { x: 20, y: 20, zoom: 1 };
    this.shake = 0;
    this.dpr = 1;
    this.reset();
    this.glow = this.blob('255,190,90');
    this.smoke = this.blob('60,56,58');
    this.dust = this.blob('190,165,120');
    this.green = this.blob('170,255,90');
    this.cool = this.blob('170,225,255');
  }
  blob(rgb) {
    const c = new OffscreenCanvas(64, 64),
      g = c.getContext('2d'),
      r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},1)`);
    r.addColorStop(0.35, `rgba(${rgb},.55)`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return c.transferToImageBitmap();
  }
  reset() {
    this.parts = [];
    this.corpses = [];
    this.marks = [];
    this.texts = [];
    this.beams = [];
    this.scars = [];
    this.t = 0;
  }
  resize() {
    const d = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = d;
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.cv.width = Math.round(this.W * d);
    this.cv.height = Math.round(this.H * d);
  }
  setWorld(w) {
    this.w = w;
    this.reset();
    const m = w.map,
      n = m.n;
    this.buildGround(m);
    this.fogC = new OffscreenCanvas(n, n);
    this.fogG = this.fogC.getContext('2d');
    this.fogA = new Float32Array(n * n).fill(255);
    this.fogI = this.fogG.createImageData(n, n);
    this.updateFog(1);
    this.var = new Uint8Array(n * n);
    const r = rng(m.seed + 5);
    for (let i = 0; i < n * n; i++) this.var[i] = r() * 256;
  }
  p(x, y, z = 0) {
    const c = this.cam,
      k = c.zoom;
    return [
      this.W / 2 + (x - y - (c.x - c.y)) * HW * k,
      this.H / 2 + (x + y - (c.x + c.y)) * HH * k - z * Z_PX * k,
    ];
  }
  inv(sx, sy) {
    const c = this.cam,
      k = c.zoom,
      a = (sx - this.W / 2) / HW / k + (c.x - c.y),
      b = (sy - this.H / 2) / HH / k + (c.x + c.y);
    return [(a + b) / 2, (b - a) / 2];
  }

  buildGround(m) {
    const n = m.n,
      q = 16,
      S = n * q,
      pal = PAL[m.theme],
      base = new OffscreenCanvas(S, S),
      bg = base.getContext('2d'),
      id = bg.createImageData(S, S),
      D = id.data,
      N = valueNoise(m.seed + 9),
      wt = new Float32Array(8),
      fine = new Float32Array(4096);
    for (let i = 0; i < 4096; i++) fine[i] = Math.random();
    const ter = (x, y) => m.ter[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)];
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const wx = x / q,
          wy = y / q,
          jx = N(wx * 1.6, wy * 1.6) - 0.5,
          jy = N(wx * 1.6 + 40, wy * 1.6 + 7) - 0.5,
          px = wx + jx * 0.75 - 0.5,
          py = wy + jy * 0.75 - 0.5,
          ix = Math.floor(px),
          iy = Math.floor(py),
          fx = px - ix,
          fy = py - iy;
        wt.fill(0);
        wt[ter(ix, iy)] += (1 - fx) * (1 - fy);
        wt[ter(ix + 1, iy)] += fx * (1 - fy);
        wt[ter(ix, iy + 1)] += (1 - fx) * fy;
        wt[ter(ix + 1, iy + 1)] += fx * fy;
        const ww = wt[T.WATER],
          big = N(wx * 0.22 + 3, wy * 0.22),
          mid = N(wx * 0.9, wy * 0.9 + 30),
          f = fine[(x * 31 + y * 57 + ((x * y) & 255)) & 4095];
        let r = 0,
          g = 0,
          b = 0,
          s = 0;
        const t = clamp(big * 0.65 + mid * 0.5 - 0.08, 0, 1);
        for (let k = 0; k < 7; k++) {
          if (k === T.WATER || !wt[k]) continue;
          const v = wt[k] ** 3,
            A = pal[k];
          r += (A[0][0] + (A[1][0] - A[0][0]) * t) * v;
          g += (A[0][1] + (A[1][1] - A[0][1]) * t) * v;
          b += (A[0][2] + (A[1][2] - A[0][2]) * t) * v;
          s += v;
        }
        if (s) {
          r /= s;
          g /= s;
          b /= s;
        }
        const l = 0.9 + f * 0.13 + (mid - 0.5) * 0.12;
        r *= l;
        g *= l;
        b *= l;
        if (ww > 0.28) {
          const a = pal[T.SAND][0],
            e = m.theme === 'ash' ? 0.55 : 0.92;
          if (ww < 0.5) {
            const k = clamp((ww - 0.28) / 0.14, 0, 1);
            r += (a[0] * e - r) * k;
            g += (a[1] * e - g) * k;
            b += (a[2] * e - b) * k;
          } else {
            const k = clamp((ww - 0.5) / 0.5, 0, 1) ** 0.7,
              c0 = pal.shallow,
              c1 = pal.deep,
              fo = ww < 0.56 ? 0.35 : 0;
            r = c0[0] + (c1[0] - c0[0]) * k + mid * 10;
            g = c0[1] + (c1[1] - c0[1]) * k + mid * 12;
            b = c0[2] + (c1[2] - c0[2]) * k + mid * 12;
            r += (255 - r) * fo;
            g += (250 - g) * fo;
            b += (235 - b) * fo;
          }
        }
        const o = (y * S + x) * 4;
        D[o] = r;
        D[o + 1] = g;
        D[o + 2] = b;
        D[o + 3] = 255;
      }
    bg.putImageData(id, 0, 0);
    const c = new OffscreenCanvas(n * GP, n * GP),
      g = c.getContext('2d'),
      R = rng(m.seed + 77);
    g.imageSmoothingQuality = 'high';
    g.drawImage(base, 0, 0, n * GP, n * GP);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x,
          t = m.ter[i],
          X = x * GP,
          Y = y * GP;
        if (t === T.GRASS) {
          for (let k = 0; k < 5; k++) {
            const u = X + R() * GP,
              v = Y + R() * GP;
            g.strokeStyle =
              m.theme === 'snow'
                ? R() < 0.12
                  ? 'rgba(120,112,92,.45)'
                  : 'rgba(255,255,255,.3)'
                : R() < 0.5
                  ? 'rgba(40,64,24,.35)'
                  : 'rgba(200,214,120,.28)';
            g.lineWidth = 1.2;
            g.beginPath();
            for (let j = -1; j <= 1; j++) {
              g.moveTo(u + j, v + j);
              g.lineTo(u - 3 + j * 2.4, v - 3 - j * 2.4);
            }
            g.stroke();
          }
          if (R() < 0.05 && m.theme === 'green')
            for (let k = 0; k < 4; k++) {
              g.fillStyle = ['#f3e9a2', '#f2f2f2', '#d99ad0'][(x + y) % 3];
              g.beginPath();
              g.arc(X + R() * GP, Y + R() * GP, 1.5, 0, 7);
              g.fill();
            }
          if (m.theme === 'autumn')
            for (let k = 0; k < 3; k++) {
              g.fillStyle = ['rgba(196,98,34,.6)', 'rgba(214,160,52,.6)', 'rgba(150,64,30,.5)'][k];
              g.fillRect(X + R() * GP, Y + R() * GP, 2.4, 2.4);
            }
        } else if (t === T.DIRT || t === T.SAND)
          for (let k = 0; k < 4; k++) {
            g.fillStyle = R() < 0.5 ? 'rgba(60,42,24,.25)' : 'rgba(230,210,170,.22)';
            g.beginPath();
            g.ellipse(X + R() * GP, Y + R() * GP, 1 + R() * 2, 1 + R() * 1.6, R() * 3, 0, 7);
            g.fill();
          }
        else if (t === T.PAVE) {
          g.strokeStyle = 'rgba(30,26,28,.4)';
          g.lineWidth = 1.4;
          const h = GP / 2;
          for (let a = 0; a < 2; a++)
            for (let b = 0; b < 2; b++) {
              g.fillStyle = `rgba(${R() < 0.5 ? '255,250,230' : '20,16,20'},${R() * 0.13})`;
              g.fillRect(X + a * h, Y + b * h, h, h);
              g.strokeRect(X + a * h + (R() - 0.5) * 2, Y + b * h + (R() - 0.5) * 2, h, h);
            }
        } else if (t === T.ASH && R() < 0.13) {
          g.strokeStyle = R() < 0.3 && m.theme === 'ash' ? 'rgba(255,120,30,.55)' : 'rgba(24,18,20,.45)';
          g.lineWidth = 1.5;
          let u = X + R() * GP,
            v = Y + R() * GP;
          g.beginPath();
          g.moveTo(u, v);
          for (let k = 0; k < 4; k++) {
            u += (R() - 0.5) * 20;
            v += (R() - 0.5) * 20;
            g.lineTo(u, v);
          }
          g.stroke();
        }
        if (m.tree[i]) {
          const s = g.createRadialGradient(X + 16, Y + 16, 2, X + 16, Y + 16, 24);
          s.addColorStop(0, 'rgba(26,30,14,.32)');
          s.addColorStop(1, 'rgba(26,30,14,0)');
          g.fillStyle = s;
          g.fillRect(X - 10, Y - 10, 52, 52);
        }
      }
    this.ground = c.transferToImageBitmap();
    // Minimap terrain
    const mm = new OffscreenCanvas(n, n),
      mg = mm.getContext('2d');
    mg.drawImage(base, 0, 0, n, n);
    this.mmBase = mm;
  }
  updateFog(k) {
    const { w, fogA: A, fogI } = this,
      n = w.n;
    if (!w.fog) return;
    const D = fogI.data;
    for (let i = 0; i < n * n; i++) {
      const t = w.vis[i] ? 0 : w.exp[i] ? 118 : 255;
      A[i] += (t - A[i]) * k;
      const o = i * 4;
      D[o] = 8;
      D[o + 1] = 10;
      D[o + 2] = 15;
      D[o + 3] = A[i];
    }
    this.fogG.putImageData(fogI, 0, 0);
  }
  iso(s) {
    const [x, y] = this.p(0, 0),
      k = (this.cam.zoom * this.dpr) / s;
    this.g.setTransform(HW * k, HH * k, -HW * k, HH * k, (x + this.sx) * this.dpr, (y + this.sy) * this.dpr);
  }
  flat() {
    this.g.setTransform(this.dpr, 0, 0, this.dpr, this.sx * this.dpr, this.sy * this.dpr);
  }
  spr(s, x, y, z = 1) {
    const k = (this.cam.zoom * z) / s.s;
    this.g.drawImage(s.img, x - s.ox * k, y - s.oy * k, s.w * k, s.h * k);
  }
  shd(s, x, y, z = 1) {
    const h = s.sh;
    if (!h) return;
    const k = this.cam.zoom * z;
    this.g.drawImage(h.img, x - h.ox * k, y - h.oy * k, h.img.width * k, h.img.height * k);
  }
  seen(x, y) {
    const w = this.w;
    if (!w.fog) return true;
    const i = w.nav.cell(x, y);
    return i >= 0 && w.vis[i] > 0;
  }

  // ---------- effects ----------
  add(o) {
    if (this.parts.length < 900)
      this.parts.push({ z: 0.3, vx: 0, vy: 0, vz: 0, g: 0, r: 0.1, life: 0.6, grow: 0, a: 1, ...o, t: 0 });
  }
  burst(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = Math.random() * (o.sp || 1.5);
      this.add({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        vz: Math.random() * (o.up || 2),
        g: 5,
        ...o,
        life: (o.life || 0.5) * (0.6 + Math.random() * 0.7),
      });
    }
  }
  fx(e) {
    const { x, y } = e;
    if (x != null && !['ping', 'attacked'].includes(e.t) && !this.seen(x, y)) return;
    switch (e.t) {
      case 'hit':
        this.burst(x, y, e.cls === 'fort' ? 3 : 4, {
          z: 0.55,
          c: e.cls === 'heavy' || e.cls === 'fort' ? '#ffe9a8' : '#c8402c',
          r: 0.035,
          life: 0.3,
          sp: 2,
        });
        break;
      case 'die': {
        const d = UNITS[e.type];
        if (d.cls === 'siege') {
          this.burst(x, y, 16, { c: '#7a5530', r: 0.08, life: 0.9, sp: 2.4, up: 4 });
          this.boom(x, y, 0.8);
        } else {
          this.corpses.push({
            x,
            y,
            type: e.type,
            owner: e.owner,
            dir: Math.round(e.face / (Math.PI / 4)) & 7,
            t: 0,
          });
          this.burst(x, y, 5, {
            z: 0.5,
            c: d.id[0] === 'c' ? '#ff8a30' : '#a83224',
            r: 0.04,
            life: 0.45,
            sp: 1.4,
          });
        }
        break;
      }
      case 'collapse':
        this.boom(x, y, e.size * 0.8);
        this.burst(x, y, 26, { c: '#8d8478', r: 0.1, life: 1.2, sp: e.size * 1.5, up: 5 });
        for (let i = 0; i < 14; i++)
          this.add({
            x: x + (Math.random() - 0.5) * e.size,
            y: y + (Math.random() - 0.5) * e.size,
            img: this.dust,
            r: 0.6,
            grow: 0.8,
            vz: 0.5,
            life: 1.8,
            a: 0.6,
          });
        this.scars.push({ x, y, r: e.size * 0.55, t: 0 });
        this.shake = Math.min(10, this.shake + e.size * 1.6);
        break;
      case 'impact':
        if (e.kind === 'rock') {
          this.burst(x, y, 9, { c: '#a59a88', r: 0.06, life: 0.6, sp: 2.4, up: 3.5 });
          this.puff(x, y, 4);
          this.shake = Math.min(6, this.shake + 1.2);
        } else if (e.kind === 'magma') {
          this.boom(x, y, e.splash);
          this.shake = Math.min(6, this.shake + 1.2);
        } else if (e.kind === 'hex')
          for (let i = 0; i < 6; i++)
            this.add({
              x: x + (Math.random() - 0.5) * 0.8,
              y: y + (Math.random() - 0.5) * 0.8,
              img: this.green,
              add: 1,
              r: 0.22,
              vz: 0.8,
              life: 0.5,
            });
        else if (e.kind === 'ember') this.add({ x, y, z: 0.5, img: this.glow, add: 1, r: 0.3, life: 0.2 });
        break;
      case 'heal':
        for (let i = 0; i < 4; i++)
          this.add({
            x: x + (Math.random() - 0.5) * 0.5,
            y: y + (Math.random() - 0.5) * 0.5,
            img: this.cool,
            add: 1,
            r: 0.1,
            vz: 1.2,
            life: 0.7,
          });
        break;
      case 'rank':
        this.texts.push({ x, y, s: 'Promoted', c: '#ffd76a', t: 0 });
        for (let i = 0; i < 12; i++)
          this.add({
            x: x + Math.cos(i) * 0.4,
            y: y + Math.sin(i) * 0.4,
            z: 0.2,
            img: this.glow,
            add: 1,
            r: 0.12,
            vz: 1.6,
            life: 0.8,
          });
        break;
      case 'deposit':
        this.texts.push({ x, y, s: '+' + e.n, c: e.res === 'gold' ? '#ffd34d' : '#d9b07a', t: 0 });
        break;
      case 'timber':
        this.puff(x, y, 4);
        this.burst(x, y, 6, {
          c: this.w.map.theme === 'autumn' ? '#c8702a' : '#5a9440',
          r: 0.05,
          z: 1,
          life: 0.8,
        });
        break;
      case 'built':
      case 'place':
        this.puff(x, y, 8, 1.4);
        break;
      case 'rally':
        this.beams.push({
          k: 'ring',
          x,
          y,
          R: ABILITIES.rally.radius,
          t: 0,
          T: 0.7,
          c: e.f === 'm' ? '255,226,130' : '255,110,40',
        });
        break;
      case 'lance':
        this.beams.push({
          k: 'aim',
          x,
          y,
          R: ABILITIES.lance.radius,
          t: 0,
          T: e.T || 0.65,
          f: e.f,
          c: e.f === 'm' ? '255,240,170' : '255,120,40',
        });
        break;
      case 'kindle':
      case 'fade':
        this.boom(x, y, 0.5);
        break;
      case 'hearth':
        this.beams.push({ k: 'ring', x, y, R: 4, t: 0, T: 0.9, c: e.owner ? '150,210,255' : '255,130,50' });
        if (!e.owner) this.boom(x, y, 1);
        break;
      case 'lancehit':
        this.beams.push({ k: 'beam', x, y, t: 0, T: 0.45 });
        this.boom(x, y, 1.6);
        this.burst(x, y, 22, { c: '#ffd98a', r: 0.06, sp: 5, up: 5, life: 0.7 });
        this.scars.push({ x, y, r: 1.3, t: 0 });
        this.shake = Math.min(10, this.shake + 7);
        break;
    }
  }
  puff(x, y, n, s = 0.4) {
    for (let i = 0; i < n; i++)
      this.add({
        x: x + (Math.random() - 0.5) * s,
        y: y + (Math.random() - 0.5) * s,
        z: 0.1,
        img: this.dust,
        r: 0.22,
        grow: 0.5,
        vz: 0.4,
        life: 0.8,
        a: 0.5,
      });
  }
  boom(x, y, r) {
    for (let i = 0; i < 9; i++)
      this.add({
        x: x + (Math.random() - 0.5) * r,
        y: y + (Math.random() - 0.5) * r,
        z: 0.2,
        img: this.glow,
        add: 1,
        r: r * 0.5,
        grow: 0.7,
        vz: 0.8,
        life: 0.35 + Math.random() * 0.25,
      });
    for (let i = 0; i < 5; i++)
      this.add({
        x: x + (Math.random() - 0.5) * r,
        y: y + (Math.random() - 0.5) * r,
        z: 0.4,
        img: this.smoke,
        r: r * 0.4,
        grow: 0.8,
        vz: 1.1,
        life: 1.3,
        a: 0.55,
      });
  }
  mark(x, y, c) {
    this.marks.push({ x, y, c, t: 0 });
  }

  // ---------- frame ----------
  draw(al, dt, ui) {
    const { g, w, cam } = this,
      z = cam.zoom,
      n = w.n;
    this.t += dt;
    this.shake *= Math.pow(0.004, dt);
    this.sx = (Math.random() - 0.5) * this.shake;
    this.sy = (Math.random() - 0.5) * this.shake;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = VOID;
    g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'medium';
    this.iso(GP);
    g.drawImage(this.ground, 0, 0);
    g.strokeStyle = VOID;
    g.lineWidth = GP * 0.5;
    g.strokeRect(0, 0, n * GP, n * GP);
    this.flat();
    // Visible tile span, walked in depth order.
    const [ax, ay] = this.inv(0, -20),
      [bx, by] = this.inv(this.W, this.H + 110 * z),
      [lx, ly] = this.inv(-60 * z, 0),
      [rx, ry] = this.inv(this.W + 60 * z, 0),
      s0 = Math.floor(ax + ay),
      s1 = Math.ceil(bx + by),
      d0 = Math.floor(lx - ly),
      d1 = Math.ceil(rx - ry);
    const list = [],
      m = w.map,
      exp = w.exp,
      fog = w.fog,
      wat = [];
    for (let s = Math.max(0, s0); s <= Math.min(2 * n - 2, s1); s++)
      for (let d = Math.max(d0, -s, s - 2 * n + 2); d <= d1 && d <= s && d <= 2 * n - 2 - s; d++) {
        if ((s + d) & 1) continue;
        const x = (s + d) >> 1,
          y = (s - d) >> 1,
          i = y * n + x;
        if (fog && !exp[i]) continue;
        if (m.tree[i]) list.push({ d: s + 1, k: 0, x, y, i });
        else if (m.ter[i] === T.ROCK) list.push({ d: s + 1, k: 1, x, y, i });
        else if (m.ter[i] === T.WATER) wat.push(x, y, i);
      }
    this.water(wat);
    // Ground marks
    for (const c of this.scars) {
      c.t += dt;
      const [x, y] = this.p(c.x, c.y);
      g.globalAlpha = 0.5 * clamp(1 - c.t / 40, 0, 1);
      g.fillStyle = '#17110f';
      g.beginPath();
      g.ellipse(x, y, c.r * HW * 1.3 * z, c.r * HH * 1.3 * z, 0, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    this.scars = this.scars.filter(c => c.t < 40);
    for (const c of this.corpses) {
      c.t += dt;
      const [x, y] = this.p(c.x, c.y);
      if (!this.seen(c.x, c.y)) continue;
      g.globalAlpha = clamp((9 - c.t) / 3, 0, 1);
      this.spr(
        unitSprite(c.type, w.players[c.owner].color, c.dir, 'd', Math.min(DIE_F - 1, Math.floor(c.t * 11))),
        x,
        y,
      );
    }
    g.globalAlpha = 1;
    this.corpses = this.corpses.filter(c => c.t < 9);
    // Collect entities
    const blds = [],
      us = [];
    for (const b of w.blds)
      if (
        !fog ||
        b.seen ||
        w.vis[w.nav.cell(b.x, b.y)] ||
        b.owner === 0 ||
        (b.type === 'mine' && this.anyExp(b))
      )
        blds.push(b);
    for (const b of w.ghosts) blds.push(b);
    for (const u of w.units) {
      if (!this.seen(u.x, u.y) && u.owner !== 0) continue;
      const X = u.px + (u.x - u.px) * al,
        Y = u.py + (u.y - u.py) * al,
        q = this.p(X, Y);
      if (q[0] < -80 || q[0] > this.W + 80 || q[1] < -60 || q[1] > this.H + 100) continue;
      const o = { d: X + Y, k: 3, u, X, Y, sx: q[0], sy: q[1], s: this.unitSpr(u) };
      us.push(o);
      list.push(o);
    }
    for (const b of blds) {
      const q = this.p(b.x, b.y);
      if (q[0] < -200 * z || q[0] > this.W + 200 * z || q[1] < -150 * z || q[1] > this.H + 260 * z) continue;
      list.push({
        d: b.x + b.y,
        k: 2,
        b,
        sx: q[0],
        sy: q[1],
        s: buildingSprite(
          b.type,
          w.players[b.owner]?.color ?? 0,
          b.done === false ? Math.min(STAGES - 1, Math.floor(b.prog * STAGES)) : STAGES,
        ),
      });
    }
    for (const o of w.decor || [])
      if (!fog || exp[w.nav.cell(o.x, o.y)]) {
        const q = this.p(o.x, o.y);
        list.push({
          d: o.x + o.y,
          k: 4,
          sx: q[0],
          sy: q[1],
          s: decorSprite(o.kind === 'hearth' ? o.kind + o.owner : o.kind),
        });
        const hot = o.kind === 'pit' || o.owner === 0;
        if (hot && Math.random() < dt * 14)
          this.add({ x: o.x, y: o.y, z: 0.5, img: this.glow, add: 1, r: 0.26, vz: 1.4, life: 0.55 });
        if ((o.kind !== 'hearth' || o.owner === 1) && Math.random() < 0.1)
          this.add({
            x: o.x + (Math.random() - 0.5) * 2,
            y: o.y + (Math.random() - 0.5) * 2,
            z: 0.1,
            img: hot ? this.glow : this.cool,
            add: 1,
            r: 0.09,
            vz: 0.9,
            life: 1.2,
          });
      }
    // Resolve scenery sprites, then all shadows beneath everything
    g.globalAlpha = 0.34;
    for (const o of list) {
      if (o.k < 2) {
        const v = this.var[o.i],
          jx = ((v & 7) / 7 - 0.5) * 0.42,
          jy = (((v >> 3) & 7) / 7 - 0.5) * 0.42;
        const q = this.p(o.x + 0.5 + (o.k ? 0 : jx), o.y + 0.5 + (o.k ? 0 : jy));
        o.sx = q[0];
        o.sy = q[1];
        o.s = o.k ? rockSprite(m.theme, v & 3) : treeSprite(m.theme, ((v * 7) >> 4) % 3, (v >> 5) & 1);
      }
      this.shd(o.s, o.sx, o.sy);
    }
    g.globalAlpha = 1;
    this.groundUI(ui, al, blds);
    list.sort((a, b) => a.d - b.d);
    for (const o of list) {
      if (o.k === 3) {
        const u = o.u;
        if (u.rally > 0) {
          g.globalAlpha = 0.35 + 0.15 * Math.sin(this.t * 8 + u.id);
          g.globalCompositeOperation = 'lighter';
          g.drawImage(this.glow, o.sx - 24 * z, o.sy - 30 * z, 48 * z, 40 * z);
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = 1;
        }
        this.spr(o.s, o.sx, o.sy);
        if (u.slow > 0) {
          g.globalAlpha = 0.4;
          g.drawImage(this.green, o.sx - 14 * z, o.sy - 10 * z, 28 * z, 18 * z);
          g.globalAlpha = 1;
        }
      } else {
        this.spr(o.s, o.sx, o.sy);
        if (o.k === 2) this.bldFx(o.b, dt);
      }
    }
    // Faint copy of units hidden behind buildings
    const bl = list.filter(o => o.k === 2);
    g.globalAlpha = 0.38;
    for (const o of us)
      for (const b of bl) {
        const h = b.b.size;
        if (b.d > o.d && Math.abs(b.sx - o.sx) < h * 27 * z && b.sy - o.sy < h * 34 * z) {
          this.spr(o.s, o.sx, o.sy);
          break;
        }
      }
    g.globalAlpha = 1;
    this.shots(al);
    this.particles(dt);
    this.beamsDraw(dt);
    if (w.map.theme === 'snow') this.snowfall();
    if (fog) {
      this.updateFog(1 - Math.pow(0.002, dt));
      this.iso(1);
      g.imageSmoothingEnabled = true;
      g.drawImage(this.fogC, 0, 0);
      this.flat();
    }
    this.overlay(us, bl, dt, ui);
  }
  anyExp(b) {
    const w = this.w;
    for (const i of w.cells(b.tx, b.ty, b.size)) if (w.exp[i]) return true;
    return false;
  }
  unitSpr(u) {
    const col = this.w.players[u.owner].color,
      dir = Math.round(u.face / (Math.PI / 4)) & 7;
    let v = 0;
    if (u.def.role === 'worker')
      v =
        (u.carry ? (u.carry.res === 'gold' ? 1 : 2) : 0) +
        (u.order?.res === 'wood' || u.order?.t === 'repair' ? 3 : 0);
    if (u.atk) {
      const a = u.atk,
        p = a.t >= 0 ? ((a.T - a.t) / a.T) * 0.6 : 0.6 + (-a.t / 4) * 0.4;
      return unitSprite(u.type, col, dir, 'a', clamp(Math.round(p * (ATK_F - 1)), 0, ATK_F - 1), v);
    }
    if (u.working)
      return unitSprite(u.type, col, dir, 'a', Math.floor((this.w.tick + u.id * 3) / 3) % ATK_F, v);
    if (u.moving)
      return unitSprite(
        u.type,
        col,
        dir,
        'w',
        Math.floor(u.walk * (u.def.role === 'cav' ? 4.2 : 6)) % WALK_F,
        v,
      );
    return unitSprite(u.type, col, dir, 'i', 0, v);
  }
  snowfall() {
    // drifts with the camera so it reads as weather, not as a screen overlay
    const { g } = this,
      c = this.cam,
      z = c.zoom,
      W = this.W + 40,
      H = this.H + 40,
      sx = (c.x - c.y) * 32 * z,
      sy = (c.x + c.y) * 16 * z,
      m = (a, b) => ((a % b) + b) % b,
      n = this.w.map.n;
    g.save();
    g.beginPath();
    for (const q of [
      [0, 0],
      [n, 0],
      [n, n],
      [0, n],
    ])
      g.lineTo(...this.p(...q));
    g.clip();
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.beginPath();
    for (let i = 0; i < 130; i++) {
      const k = 0.5 + (i % 5) / 5,
        r = (0.8 + k) * 1.1,
        x = m(i * 397.3 - sx * k + this.t * 14 * k + Math.sin(this.t * 0.7 + i) * 12, W) - 20,
        y = m(i * 211.7 - sy * k + this.t * 46 * k, H) - 20;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 6.2832);
    }
    g.fill();
    g.restore();
  }
  water(a) {
    const { g } = this,
      z = this.cam.zoom,
      lava = this.w.map.theme === 'ash';
    g.lineWidth = 1.3 * z;
    g.strokeStyle = lava ? 'rgba(255,214,110,.5)' : 'rgba(214,240,246,.3)';
    g.beginPath();
    for (let k = 0; k < a.length; k += 3) {
      const v = this.var[a[k + 2]],
        ph = this.t * 0.35 + v / 40,
        f = ph - Math.floor(ph),
        s = Math.sin(f * Math.PI);
      if (v % 3 === 0 || s < 0.15) continue;
      const [x, y] = this.p(
          a[k] + 0.3 + (v & 3) / 8 + f * 0.3,
          a[k + 1] + 0.4 + ((v >> 2) & 3) / 8 - f * 0.1,
        ),
        L = 9 * z * s;
      g.moveTo(x - L, y);
      g.quadraticCurveTo(x, y - 3 * z * s, x + L, y);
    }
    g.stroke();
  }
  bldFx(b, dt) {
    if (b.hp == null || !this.seen(b.x, b.y)) return;
    const f = b.hp / b.maxhp,
      R = Math.random,
      off = () => (R() - 0.5) * b.size * 0.7;
    if (b.done && f < 0.65 && R() < dt * 7)
      this.add({
        x: b.x + off(),
        y: b.y + off(),
        z: 0.9,
        img: this.smoke,
        r: 0.28,
        grow: 0.5,
        vz: 1.3,
        life: 1.6,
        a: 0.5,
      });
    if (b.done && f < 0.4 && R() < dt * 22)
      this.add({
        x: b.x + off(),
        y: b.y + off(),
        z: 0.5 + R() * 0.6,
        img: this.glow,
        add: 1,
        r: 0.24,
        vz: 1.4,
        life: 0.45,
      });
    const t = b.type;
    if (b.done && (t === 'm_smithy' || t === 'c_smithy' || t === 'c_workshop') && R() < dt * 3)
      this.add({
        x: b.x + (t[0] === 'm' ? -1 : -0.45),
        y: b.y + (t[0] === 'm' ? -0.95 : -0.45),
        z: 2.1,
        img: this.smoke,
        r: 0.16,
        grow: 0.4,
        vz: 0.9,
        vx: 0.2,
        life: 1.8,
        a: 0.35,
      });
    if (b.done && (t === 'c_pyre' || t === 'c_throne' || t === 'c_hall') && R() < dt * 14) {
      const k = t === 'c_pyre' ? 0.4 : 0.3;
      this.add({
        x: b.x + (R() - 0.5) * k - (t === 'c_throne' ? 0.5 : 0),
        y: b.y + (R() - 0.5) * k - (t === 'c_throne' ? 0.5 : 0),
        z: t === 'c_pyre' ? 1.1 : t === 'c_throne' ? 2.4 : 2.1,
        img: this.glow,
        add: 1,
        r: 0.28,
        vz: 1.5,
        life: 0.6,
      });
    }
  }
  shots(al) {
    const { g } = this,
      z = this.cam.zoom,
      at = (s, t) => {
        const k = clamp(t / s.T, 0, 1);
        return [
          s.x0 + (s.tx - s.x0) * k,
          s.y0 + (s.ty - s.y0) * k,
          s.z0 + (0.45 - s.z0) * k + s.arc * 4 * k * (1 - k) * 0.5,
        ];
      };
    for (const s of this.w.shots) {
      const a = at(s, s.t + al),
        b = at(s, s.t + al - 0.6);
      if (!this.seen(a[0], a[1])) continue;
      const [x, y] = this.p(...a),
        [u, v] = this.p(...b);
      if (s.kind === 'arrow') {
        const L = Math.hypot(x - u, y - v) || 1,
          dx = ((x - u) / L) * 13 * z,
          dy = ((y - v) / L) * 13 * z;
        g.strokeStyle = '#4a3420';
        g.lineWidth = 1.8 * z;
        g.beginPath();
        g.moveTo(x - dx, y - dy);
        g.lineTo(x, y);
        g.stroke();
        g.strokeStyle = '#f4f0e4';
        g.lineWidth = 2.6 * z;
        g.beginPath();
        g.moveTo(x - dx, y - dy);
        g.lineTo(x - dx * 0.7, y - dy * 0.7);
        g.stroke();
      } else if (s.kind === 'rock') {
        g.fillStyle = '#5d5b5c';
        g.beginPath();
        g.arc(x, y, 5.5 * z, 0, 7);
        g.fill();
        g.fillStyle = '#a5a29c';
        g.beginPath();
        g.arc(x - 1.4 * z, y - 1.6 * z, 3.2 * z, 0, 7);
        g.fill();
      } else {
        const big = s.kind === 'magma' ? 15 : 9,
          im = s.kind === 'hex' ? this.green : this.glow;
        g.globalCompositeOperation = 'lighter';
        g.drawImage(im, x - big * z, y - big * z, big * 2 * z, big * 2 * z);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = s.kind === 'hex' ? '#eaffc0' : '#fff0c0';
        g.beginPath();
        g.arc(x, y, big * 0.24 * z, 0, 7);
        g.fill();
        if (Math.random() < 0.5) this.add({ x: a[0], y: a[1], z: a[2], img: im, add: 1, r: 0.13, life: 0.3 });
      }
    }
  }
  particles(dt) {
    const { g } = this,
      z = this.cam.zoom;
    let k = 0;
    for (const p of this.parts) {
      p.t += dt;
      if (p.t >= p.life) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.g * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vx = p.vy = p.vz = 0;
      }
      this.parts[k++] = p;
      const [x, y] = this.p(p.x, p.y, p.z);
      if (x < -50 || y < -50 || x > this.W + 50 || y > this.H + 50) continue;
      const f = 1 - p.t / p.life,
        r = (p.r + p.grow * p.t) * 45 * z;
      if (p.img) {
        g.globalAlpha = p.a * f;
        if (p.add) g.globalCompositeOperation = 'lighter';
        g.drawImage(p.img, x - r, y - r, r * 2, r * 2);
        g.globalCompositeOperation = 'source-over';
      } else {
        g.globalAlpha = Math.min(1, f * 2);
        g.fillStyle = p.c;
        g.fillRect(x - r / 2, y - r / 2, r, r);
      }
    }
    this.parts.length = k;
    g.globalAlpha = 1;
  }
  beamsDraw(dt) {
    const { g } = this,
      z = this.cam.zoom;
    for (const b of this.beams) {
      b.t += dt;
      const f = clamp(b.t / b.T, 0, 1),
        [x, y] = this.p(b.x, b.y);
      if (b.k === 'ring') {
        g.strokeStyle = `rgba(${b.c},${1 - f})`;
        g.lineWidth = 5 * z * (1 - f) + 1;
        g.beginPath();
        g.ellipse(x, y, b.R * f * HW * 1.41 * z, b.R * f * HH * 1.41 * z, 0, 0, 7);
        g.stroke();
      }
      if (b.k === 'aim') {
        g.fillStyle = `rgba(${b.c},${0.12 + f * 0.25})`;
        g.strokeStyle = `rgba(${b.c},.9)`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x, y, b.R * HW * 1.41 * z, b.R * HH * 1.41 * z, 0, 0, 7);
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(x, y, b.R * (1 - f) * HW * 1.41 * z, b.R * (1 - f) * HH * 1.41 * z, 0, 0, 7);
        g.stroke();
      }
      if (b.k === 'beam') {
        const w = 60 * z * (1 - f),
          gr = g.createLinearGradient(x - w, 0, x + w, 0);
        gr.addColorStop(0, 'rgba(255,230,150,0)');
        gr.addColorStop(0.5, `rgba(255,250,220,${1 - f})`);
        gr.addColorStop(1, 'rgba(255,230,150,0)');
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = gr;
        g.fillRect(x - w, -20, w * 2, y + 20);
        g.globalCompositeOperation = 'source-over';
      }
    }
    this.beams = this.beams.filter(b => b.t < b.T);
  }
  ring(x, y, r, c, lw = 1.8) {
    const { g } = this,
      z = this.cam.zoom;
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.beginPath();
    g.ellipse(x, y, r * HW * 1.41 * z, r * HH * 1.41 * z, 0, 0, 7);
    g.stroke();
  }
  diamond(tx, ty, s, stroke, fill) {
    const { g } = this,
      a = this.p(tx, ty),
      b = this.p(tx + s, ty),
      c = this.p(tx + s, ty + s),
      d = this.p(tx, ty + s);
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.lineTo(...c);
    g.lineTo(...d);
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  tone(o) {
    const w = this.w;
    return o === 0 ? '#7dff8a' : w.players[o] ? (w.hostile(0, o) ? '#ff5b4a' : '#7fd0ff') : '#ffd75e';
  }
  groundUI(ui, al, blds) {
    if (!ui) return;
    const { g, w } = this;
    for (const h of w.decor || [])
      if (h.kind === 'hearth' && (!w.fog || w.exp[w.nav.cell(h.x, h.y)])) {
        const [x, y] = this.p(h.x, h.y),
          R = 3.6 * 45.25 * this.cam.zoom,
          C = ['rgba(255,140,60,.8)', 'rgba(120,190,255,.8)'],
          arc = (c, w, k) => {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath();
            g.ellipse(x, y, R, R / 2, 0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * k);
            g.stroke();
          };
        arc(C[h.owner] || 'rgba(230,220,200,.35)', 2, 1);
        if (h.cap > 0 && h.side >= 0) arc(C[h.side], 6, h.cap);
      }
    g.lineWidth = 2;
    for (const id of ui.sel) {
      const e = w.get(id);
      if (!e) continue;
      if (e.b) {
        this.diamond(e.tx - 0.1, e.ty - 0.1, e.size + 0.2, this.tone(e.owner));
        if (e.rally && e.owner === 0) {
          const [x, y] = this.p(e.rally.x, e.rally.y),
            [u, v] = this.p(e.x, e.y);
          g.setLineDash([6, 5]);
          g.strokeStyle = 'rgba(255,255,255,.4)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(u, v);
          g.lineTo(x, y);
          g.stroke();
          g.setLineDash([]);
        }
      } else {
        const [x, y] = this.p(e.px + (e.x - e.px) * al, e.py + (e.y - e.py) * al);
        this.ring(x, y, e.def.r * 1.15, this.tone(e.owner));
      }
    }
    const h = ui.hover && w.get(ui.hover);
    if (h && !ui.sel.includes(h.id)) {
      g.globalAlpha = 0.7;
      if (h.b) this.diamond(h.tx, h.ty, h.size, this.tone(h.owner));
      else {
        const [x, y] = this.p(h.x, h.y);
        this.ring(x, y, h.def.r * 1.15, this.tone(h.owner));
      }
      g.globalAlpha = 1;
    }
    // Queued construction sites
    for (const u of w.units)
      if (u.owner === 0 && u.def.role === 'worker')
        for (const o of [u.order, ...u.queue])
          if (o && o.t === 'build') {
            const s = BUILDINGS[o.type].size;
            this.diamond(o.x, o.y, s, 'rgba(140,255,160,.8)', 'rgba(120,255,140,.12)');
            g.globalAlpha = 0.4;
            const [x, y] = this.p(o.x + s / 2, o.y + s / 2);
            this.spr(buildingSprite(o.type, w.players[0].color), x, y);
            g.globalAlpha = 1;
          }
    for (const m of this.marks) {
      const [x, y] = this.p(m.x, m.y),
        f = m.t / 0.45;
      g.globalAlpha = 1 - f;
      this.ring(x, y, 0.45 * (1 - f * 0.7), m.c, 2.5);
      g.globalAlpha = 1;
    }
  }
  bar(x, y, w, f, c, h = 4) {
    const { g } = this;
    g.fillStyle = 'rgba(8,8,10,.8)';
    g.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    g.fillStyle = c;
    g.fillRect(x - w / 2, y, w * clamp(f, 0, 1), h);
  }
  overlay(us, bl, dt, ui) {
    const { g, w } = this,
      z = this.cam.zoom,
      hc = f => (f > 0.6 ? '#5fdc5f' : f > 0.3 ? '#ffc93c' : '#ff5140'),
      sel = new Set(ui ? ui.sel : []),
      all = ui && ui.bars;
    for (const o of us) {
      const u = o.u,
        f = u.hp / u.maxhp,
        hero = u.def.role === 'hero';
      if (!ui && !hero) continue;
      const top =
        o.sy -
        (u.def.role === 'cav'
          ? u.type[0] === 'm'
            ? 66
            : 44
          : hero
            ? 54
            : u.def.role === 'siege'
              ? 52
              : 45) *
          z;
      if (sel.has(u.id) || f < 0.995 || hero || all || ui?.hover === u.id) {
        const W = (u.def.r > 0.4 ? 34 : hero ? 38 : 24) * Math.max(0.8, z);
        this.bar(o.sx, top, W, f, u.owner === 0 ? hc(f) : w.hostile(0, u.owner) ? '#ff5140' : '#7fd0ff');
        if (hero) this.bar(o.sx, top + 5, W, u.mana / u.def.mana, '#58a6ff', 2.5);
      }
      for (let r = 0; r < u.rank; r++) {
        g.strokeStyle = '#ffd76a';
        g.lineWidth = 2;
        const X = o.sx + (r - (u.rank - 1) / 2) * 9,
          Y = top - 5;
        g.beginPath();
        g.moveTo(X - 3.5, Y);
        g.lineTo(X, Y - 3);
        g.lineTo(X + 3.5, Y);
        g.stroke();
      }
    }
    if (ui)
      for (const { b, sx, sy } of bl) {
        if (b.hp == null || b.type === 'mine') continue;
        const f = b.hp / b.maxhp;
        if (!sel.has(b.id) && f > 0.995 && b.done && !b.queue?.length) continue;
        const W = b.size * 24 * z,
          Y = sy - (b.size * 22 + 34) * z;
        if (!b.done) {
          this.bar(sx, Y, W, b.prog, '#ffd34d', 5);
          continue;
        }
        if (sel.has(b.id) || f < 0.995) this.bar(sx, Y, W, f, b.owner === 0 ? hc(f) : '#ff5140', 5);
        if (b.owner === 0 && b.queue.length)
          this.bar(sx, Y + 8, W, b.queue[0].t / b.queue[0].T, '#8fd2ff', 3);
      }
    g.textAlign = 'center';
    g.font = '700 13px "Segoe UI",system-ui,sans-serif';
    for (const t of this.texts) {
      t.t += dt;
      const [x, y] = this.p(t.x, t.y, 1 + t.t * 0.8);
      g.globalAlpha = clamp(2 - t.t * 1.8, 0, 1);
      g.strokeStyle = 'rgba(0,0,0,.75)';
      g.lineWidth = 3;
      g.strokeText(t.s, x, y);
      g.fillStyle = t.c;
      g.fillText(t.s, x, y);
    }
    g.globalAlpha = 1;
    this.texts = this.texts.filter(t => t.t < 1.1);
    for (const m of this.marks) m.t += dt;
    this.marks = this.marks.filter(m => m.t < 0.45);
    if (!ui) return;
    const md = ui.mode;
    if (md && ui.mouse) {
      const [x, y] = this.inv(ui.mouse[0], ui.mouse[1]);
      if (md.k === 'build') {
        const s = BUILDINGS[md.type].size,
          tx = Math.round(x - s / 2),
          ty = Math.round(y - s / 2),
          ok = w.canPlace(md.type, tx, ty, 0);
        for (let j = 0; j < s; j++)
          for (let i = 0; i < s; i++) {
            const c = (ty + j) * w.n + tx + i,
              free = ok || (w.map.inb(tx + i, ty + j) && !w.nav.block[c] && w.exp[c]);
            this.diamond(
              tx + i,
              ty + j,
              1,
              null,
              free && ok ? 'rgba(110,255,130,.32)' : free ? 'rgba(255,210,80,.3)' : 'rgba(255,70,50,.45)',
            );
          }
        const [px, py] = this.p(tx + s / 2, ty + s / 2);
        g.globalAlpha = 0.62;
        this.spr(buildingSprite(md.type, w.players[0].color), px, py);
        g.globalAlpha = 1;
        if (BUILDINGS[md.type].dmg)
          this.ring(px, py, BUILDINGS[md.type].range + s / 2, 'rgba(255,255,255,.45)', 1.5);
      }
      if (md.k === 'cast') {
        const [px, py] = this.p(x, y);
        this.ring(px, py, ABILITIES[md.ab].radius, '#ffe28a', 2.5);
      }
    }
    for (const id of sel) {
      const b = w.get(id);
      if (!b || !b.b || !b.rally || b.owner !== 0) continue;
      const [x, y] = this.p(b.rally.x, b.rally.y);
      g.strokeStyle = '#2a1c10';
      g.lineWidth = 3 * z;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 34 * z);
      g.stroke();
      g.fillStyle = TEAM_CSS[w.players[0].color];
      g.beginPath();
      g.moveTo(x, y - 34 * z);
      g.lineTo(x + 19 * z, y - 27 * z + Math.sin(this.t * 5) * 2);
      g.lineTo(x, y - 19 * z);
      g.closePath();
      g.fill();
      g.lineWidth = 1;
      g.stroke();
    }
    for (const id of sel) {
      const b = w.get(id);
      if (b && b.b && b.def.dmg && b.done) {
        const [x, y] = this.p(b.x, b.y);
        this.ring(x, y, w.bRange(b), 'rgba(255,255,255,.3)', 1.2);
      }
    }
    if (ui.drag) {
      const [a, b, c, d] = ui.drag;
      g.fillStyle = 'rgba(125,255,138,.1)';
      g.strokeStyle = '#7dff8a';
      g.lineWidth = 1.5;
      g.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
      g.strokeRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
    }
  }
  minimap(cv, pings) {
    const g = cv.getContext('2d'),
      W = cv.width,
      H = cv.height,
      w = this.w,
      n = w.n,
      kx = W / (2 * n),
      ky = H / (2 * n),
      pt = (x, y) => [(x - y) * kx + W / 2, (x + y) * ky];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(kx, ky, -kx, ky, W / 2, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.mmBase, 0, 0);
    g.fillStyle =
      w.map.theme === 'ash'
        ? 'rgba(30,24,24,.75)'
        : w.map.theme === 'autumn'
          ? 'rgba(110,62,24,.75)'
          : w.map.theme === 'snow'
            ? 'rgba(44,78,72,.8)'
            : 'rgba(28,62,26,.8)';
    const t = w.map.tree,
      rk = w.map.ter;
    g.beginPath();
    for (let i = 0; i < n * n; i++) if (t[i]) g.rect(i % n, (i / n) | 0, 1.05, 1.05);
    g.fill();
    g.fillStyle = 'rgba(60,58,56,.9)';
    g.beginPath();
    for (let i = 0; i < n * n; i++) if (rk[i] === T.ROCK) g.rect(i % n, (i / n) | 0, 1.05, 1.05);
    g.fill();
    for (const h of w.decor || [])
      if (h.kind === 'hearth') {
        g.fillStyle = ['#ff8a3c', '#78beff'][h.owner] || '#d8cfbc';
        g.beginPath();
        g.arc(h.x, h.y, 2.4, 0, 7);
        g.fill();
      }
    if (w.fog) g.drawImage(this.fogC, 0, 0);
    for (const b of [...w.blds, ...w.ghosts]) {
      if (w.fog && b.owner !== 0 && b.hp != null && !b.seen) continue;
      g.fillStyle = b.owner < 0 ? '#ffd23c' : TEAM_CSS[w.players[b.owner].color];
      g.fillRect(b.tx, b.ty, b.size, b.size);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const u of w.units) {
      if (u.owner !== 0 && !this.seen(u.x, u.y)) continue;
      const [x, y] = pt(u.x, u.y);
      g.fillStyle = u.owner === 0 ? '#c9ffd0' : TEAM_CSS[w.players[u.owner].color];
      g.fillRect(x - 1.6, y - 1.6, 3.4, 3.4);
    }
    for (const p of pings) {
      const [x, y] = pt(p.x, p.y),
        f = (p.t * 1.4) % 1;
      g.strokeStyle = p.c;
      g.globalAlpha = 1 - f;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x, y, 4 + f * 18, 0, 7);
      g.stroke();
      g.globalAlpha = 1;
    }
    const c = [
      [0, 0],
      [this.W, 0],
      [this.W, this.H - 150],
      [0, this.H - 150],
    ].map(q => pt(...this.inv(...q)));
    g.strokeStyle = '#fff';
    g.lineWidth = 1.6;
    g.beginPath();
    c.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    g.stroke();
  }
}
