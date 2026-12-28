// Flow-field navigation. A field is a Dijkstra distance map from a goal; every unit going there shares it.
const S2 = Math.SQRT2;
export class Nav {
  constructor(n, blockedFn) {
    this.n = n;
    this.block = new Uint8Array(n * n);
    this.comp = new Int32Array(n * n);
    for (let i = 0; i < n * n; i++) this.block[i] = blockedFn(i) ? 1 : 0;
    this.fields = new Map();
    this.time = 0;
    this.relabel();
    this.hd = new Float32Array(n * n * 8 + 8);
    this.hi = new Int32Array(n * n * 8 + 8);
  }
  relabel() {
    const { n, block, comp } = this;
    comp.fill(-1);
    let c = 0;
    const st = [];
    for (let s = 0; s < n * n; s++) {
      if (block[s] || comp[s] >= 0) continue;
      comp[s] = c;
      st.push(s);
      while (st.length) {
        const i = st.pop(),
          x = i % n;
        if (x > 0 && !block[i - 1] && comp[i - 1] < 0) {
          comp[i - 1] = c;
          st.push(i - 1);
        }
        if (x < n - 1 && !block[i + 1] && comp[i + 1] < 0) {
          comp[i + 1] = c;
          st.push(i + 1);
        }
        if (i >= n && !block[i - n] && comp[i - n] < 0) {
          comp[i - n] = c;
          st.push(i - n);
        }
        if (i < n * n - n && !block[i + n] && comp[i + n] < 0) {
          comp[i + n] = c;
          st.push(i + n);
        }
      }
      c++;
    }
    this.next = c;
    this.fields.clear();
  }
  // Blocking cells can split regions, so relabel; opening one only needs that when it joins two regions.
  set(cells, blocked) {
    if (blocked) {
      for (const i of cells) this.block[i] = 1;
      this.relabel();
      return;
    }
    const { n, comp, block } = this;
    let merge = false;
    for (const i of cells) {
      block[i] = 0;
      const x = i % n;
      let c = -1;
      for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) {
        if (j < 0 || j >= n * n || block[j]) continue;
        if (c < 0) c = comp[j];
        else if (comp[j] !== c) merge = true;
      }
      comp[i] = c < 0 ? this.next++ : c;
    }
    if (merge) this.relabel();
  }
  cell(x, y) {
    const n = this.n;
    x = Math.floor(x);
    y = Math.floor(y);
    return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
  }
  free(x, y) {
    const i = this.cell(x, y);
    return i >= 0 && !this.block[i];
  }
  // Nearest open cell to (x,y), optionally restricted to a connected region.
  nearest(x, y, comp = -1, maxR = 80) {
    const n = this.n,
      cx = Math.floor(x),
      cy = Math.floor(y);
    let best = -1,
      bd = 1e9;
    for (let r = 0; r <= maxR; r++) {
      if (r - 1 > bd) break;
      for (let yy = cy - r; yy <= cy + r; yy++) {
        const edge = yy === cy - r || yy === cy + r;
        for (let xx = cx - r; xx <= cx + r; xx += edge || r === 0 ? 1 : 2 * r) {
          if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
          const i = yy * n + xx;
          if (this.block[i] || (comp >= 0 && this.comp[i] !== comp)) continue;
          const d = Math.hypot(xx + 0.5 - x, yy + 0.5 - y);
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
      }
    }
    return best;
  }
  field(rect, comp) {
    // rect: [x0,y0,x1,y1] in cells, exclusive end
    const key = rect.join() + ':' + comp;
    let f = this.fields.get(key);
    if (f && this.time - f.born < 20) {
      f.used = this.time;
      return f;
    }
    const { n, block } = this,
      seeds = [];
    const [x0, y0, x1, y1] = rect;
    const point = x1 - x0 === 1 && y1 - y0 === 1 && !block[y0 * n + x0];
    if (point) {
      if (this.comp[y0 * n + x0] === comp) seeds.push(y0 * n + x0);
    } else
      for (let y = y0 - 1; y <= y1; y++)
        for (let x = x0 - 1; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= n || y >= n || ((x < x0 || x >= x1) && (y < y0 || y >= y1))) continue;
          const i = y * n + x;
          if (!block[i] && this.comp[i] === comp) seeds.push(i);
        }
    const reach = seeds.length > 0;
    if (!reach) {
      const i = this.nearest((x0 + x1) / 2, (y0 + y1) / 2, comp);
      if (i >= 0) seeds.push(i);
    }
    f = { d: this.dijkstra(seeds), reach, born: this.time, used: this.time };
    if (this.fields.size > 90) {
      let ok,
        ot = 1e9;
      for (const [k, v] of this.fields)
        if (v.used < ot) {
          ot = v.used;
          ok = k;
        }
      this.fields.delete(ok);
    }
    this.fields.set(key, f);
    return f;
  }
  dijkstra(seeds) {
    const { n, block, hd, hi } = this,
      D = new Float32Array(n * n).fill(Infinity);
    let sz = 0;
    const push = (d, i) => {
      let k = sz++;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hd[p] <= d) break;
        hd[k] = hd[p];
        hi[k] = hi[p];
        k = p;
      }
      hd[k] = d;
      hi[k] = i;
    };
    for (const s of seeds) {
      D[s] = 0;
      push(0, s);
    }
    while (sz) {
      const d = hd[0],
        i = hi[0];
      sz--;
      if (sz) {
        const ld = hd[sz],
          li = hi[sz];
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= sz) break;
          if (c + 1 < sz && hd[c + 1] < hd[c]) c++;
          if (hd[c] >= ld) break;
          hd[k] = hd[c];
          hi[k] = hi[c];
          k = c;
        }
        hd[k] = ld;
        hi[k] = li;
      }
      if (d > D[i]) continue;
      const x = i % n,
        l = x > 0 && !block[i - 1],
        r = x < n - 1 && !block[i + 1],
        u = i >= n && !block[i - n],
        w = i < n * n - n && !block[i + n];
      const rl = (j, c) => {
        const q = d + c;
        if (q < D[j]) {
          D[j] = q;
          push(q, j);
        }
      };
      if (l) rl(i - 1, 1);
      if (r) rl(i + 1, 1);
      if (u) rl(i - n, 1);
      if (w) rl(i + n, 1);
      if (l && u && !block[i - n - 1]) rl(i - n - 1, S2);
      if (r && u && !block[i - n + 1]) rl(i - n + 1, S2);
      if (l && w && !block[i + n - 1]) rl(i + n - 1, S2);
      if (r && w && !block[i + n + 1]) rl(i + n + 1, S2);
    }
    return D;
  }
  los(x0, y0, x1, y1, max = 12) {
    const dx = x1 - x0,
      dy = y1 - y0,
      L = Math.hypot(dx, dy);
    if (L > max) return false;
    if (L < 0.01) return true;
    const st = Math.ceil(L / 0.22),
      ox = (-dy / L) * 0.24,
      oy = (dx / L) * 0.24;
    for (let s = 0; s <= st; s++) {
      const x = x0 + (dx * s) / st,
        y = y0 + (dy * s) / st;
      if (!this.free(x + ox, y + oy) || !this.free(x - ox, y - oy)) return false;
    }
    return true;
  }
  // Next waypoint from (x,y) down the field: the furthest visible cell on the way. null at the end.
  follow(f, x, y) {
    const n = this.n,
      D = f.d;
    let i = this.cell(x, y);
    if (i < 0 || D[i] === Infinity || D[i] === 0) return null;
    let wx = 0,
      wy = 0,
      got = false;
    for (let s = 0; s < 9; s++) {
      const cx = i % n,
        cy = (i / n) | 0;
      let b = -1,
        bd = D[i];
      for (let yy = -1; yy <= 1; yy++)
        for (let xx = -1; xx <= 1; xx++) {
          const X = cx + xx,
            Y = cy + yy;
          if ((!xx && !yy) || X < 0 || Y < 0 || X >= n || Y >= n) continue;
          const j = Y * n + X;
          if (D[j] >= bd) continue;
          if (xx && yy && (this.block[cy * n + X] || this.block[Y * n + cx])) continue;
          b = j;
          bd = D[j];
        }
      if (b < 0) break;
      const X = (b % n) + 0.5,
        Y = ((b / n) | 0) + 0.5;
      if (got && !this.los(x, y, X, Y)) break;
      wx = X;
      wy = Y;
      got = true;
      i = b;
      if (D[i] === 0) break;
    }
    return got ? [wx, wy] : null;
  }
}
