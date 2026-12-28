// Every sound is synthesised. Nothing is loaded.
export class Audio {
  constructor() {
    this.vol = { sfx: 0.7, music: 0.45 };
    this.last = {};
    this.heat = 0;
  }
  start() {
    if (this.c) {
      if (this.c.state === 'suspended') this.c.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = (this.c = new C()),
      k = c.createDynamicsCompressor();
    k.threshold.value = -16;
    k.connect(c.destination);
    this.sfx = c.createGain();
    this.mus = c.createGain();
    this.sfx.connect(k);
    this.mus.connect(k);
    const n = c.sampleRate * 1.5,
      b = (this.noise = c.createBuffer(1, n, c.sampleRate)),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const L = c.sampleRate * 1.8,
      ir = c.createBuffer(2, L, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const q = ir.getChannelData(ch);
      for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3;
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.3;
    this.rev.connect(rg);
    rg.connect(this.mus);
    this.apply();
    this.nt = c.currentTime + 0.3;
    this.bar = 0;
    this.step = 0;
    this.timer = setInterval(() => this.compose(), 100);
  }
  apply() {
    if (this.c) {
      this.sfx.gain.value = this.vol.sfx;
      this.mus.gain.value = this.vol.music * 0.55;
    }
  }
  ok(k, gap) {
    const t = performance.now();
    if (t - (this.last[k] || 0) < gap) return false;
    this.last[k] = t;
    return true;
  }
  tone(f, d, { type = 'sine', v = 0.2, to = f, a = 0.004, at = 0, out = this.sfx, lp = 0, rev = 0 } = {}) {
    const c = this.c,
      t = c.currentTime + at,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    let n = o;
    if (lp) {
      const q = c.createBiquadFilter();
      q.frequency.value = lp;
      o.connect(q);
      n = q;
    }
    n.connect(g);
    g.connect(out);
    if (rev) g.connect(this.rev);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  hiss(d, { v = 0.2, f = 1500, to = f, q = 1, type = 'bandpass', at = 0, out = this.sfx } = {}) {
    const c = this.c,
      t = c.currentTime + at,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(b);
    b.connect(g);
    g.connect(out);
    s.start(t, Math.random());
    s.stop(t + d + 0.02);
  }
  play(k, v = 1) {
    if (!this.c || v < 0.03) return;
    const r = 0.9 + Math.random() * 0.2;
    switch (k) {
      case 'hit':
        if (this.ok(k, 45)) {
          this.tone(1900 * r, 0.09, { type: 'triangle', v: 0.09 * v, to: 1200 });
          this.tone(3300 * r, 0.06, { v: 0.05 * v });
          this.hiss(0.05, { v: 0.16 * v, f: 3200 });
        }
        break;
      case 'thud':
        if (this.ok(k, 60)) this.hiss(0.09, { v: 0.3 * v, f: 420 * r, q: 0.8 });
        break;
      case 'arrow':
        if (this.ok(k, 50)) this.hiss(0.13, { v: 0.13 * v, f: 2600 * r, to: 900, q: 2 });
        break;
      case 'ember':
        if (this.ok(k, 60)) this.hiss(0.2, { v: 0.13 * v, f: 700 * r, to: 1800, q: 1 });
        break;
      case 'hex':
        if (this.ok(k, 80)) this.tone(520 * r, 0.25, { type: 'sawtooth', v: 0.05 * v, to: 190, lp: 1400 });
        break;
      case 'launch':
        if (this.ok(k, 90)) {
          this.tone(120, 0.22, { type: 'triangle', v: 0.22 * v, to: 60 });
          this.hiss(0.2, { v: 0.12 * v, f: 500 });
        }
        break;
      case 'boom':
        if (this.ok(k, 80)) {
          this.hiss(0.55, { v: 0.55 * v, f: 700, to: 70, type: 'lowpass', q: 0.3 });
          this.tone(95, 0.45, { v: 0.4 * v, to: 32 });
        }
        break;
      case 'chop':
        if (this.ok(k, 120)) {
          this.hiss(0.05, { v: 0.16 * v, f: 1100 * r, q: 2 });
          this.tone(230 * r, 0.06, { type: 'triangle', v: 0.1 * v, to: 140 });
        }
        break;
      case 'mine':
        if (this.ok(k, 160)) this.tone(2300 * r, 0.1, { type: 'triangle', v: 0.05 * v });
        break;
      case 'hammer':
        if (this.ok(k, 140)) {
          this.tone(900 * r, 0.06, { type: 'square', v: 0.03 * v });
          this.hiss(0.04, { v: 0.14 * v, f: 1800, q: 2 });
        }
        break;
      case 'coin':
        if (this.ok(k, 140)) {
          this.tone(1500, 0.07, { v: 0.05 * v });
          this.tone(2100, 0.12, { v: 0.05 * v, at: 0.05 });
        }
        break;
      case 'die':
        if (this.ok(k, 90)) {
          this.tone(190 * r, 0.28, { type: 'sawtooth', v: 0.1 * v, to: 80, lp: 800 });
          this.hiss(0.12, { v: 0.15 * v, f: 300 });
        }
        break;
      case 'growl':
        if (this.ok(k, 90)) this.tone(130 * r, 0.32, { type: 'sawtooth', v: 0.13 * v, to: 55, lp: 600 });
        break;
      case 'heal':
        if (this.ok(k, 260)) [660, 880].forEach((f, i) => this.tone(f, 0.3, { v: 0.035 * v, at: i * 0.07 }));
        break;
      case 'built':
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', v: 0.11, at: i * 0.08 }));
        break;
      case 'ready':
        if (this.ok(k, 300)) {
          this.tone(587, 0.16, { type: 'triangle', v: 0.1 });
          this.tone(784, 0.24, { type: 'triangle', v: 0.1, at: 0.1 });
        }
        break;
      case 'upgrade':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.tone(f, 0.4, { type: 'triangle', v: 0.09, at: i * 0.07 }),
        );
        break;
      case 'err':
        if (this.ok(k, 300)) {
          this.tone(170, 0.13, { type: 'square', v: 0.06, lp: 900 });
          this.tone(130, 0.18, { type: 'square', v: 0.06, at: 0.1, lp: 900 });
        }
        break;
      case 'click':
        this.tone(700, 0.035, { type: 'triangle', v: 0.07 });
        break;
      case 'horn':
        if (this.ok(k, 5000))
          for (const [f, a, d] of [
            [147, 0, 0.5],
            [220, 0.4, 1],
          ]) {
            this.tone(f, d, { type: 'sawtooth', v: 0.13, a: 0.06, at: a, lp: 850 });
            this.tone(f * 1.005, d, { type: 'sawtooth', v: 0.1, a: 0.06, at: a, lp: 700 });
          }
        break;
      case 'rally':
        [220, 277, 330, 440].forEach((f, i) =>
          this.tone(f, 0.7, { type: 'sawtooth', v: 0.09 * v, a: 0.03, at: i * 0.06, lp: 1500 }),
        );
        break;
      case 'lance':
        this.tone(300, 0.65, { v: 0.13 * v, to: 1700 });
        this.hiss(0.65, { v: 0.08 * v, f: 500, to: 5000 });
        break;
      case 'win':
        [
          [392, 0],
          [523, 0.16],
          [659, 0.32],
          [784, 0.48],
          [1046, 0.8],
        ].forEach(([f, a]) => {
          this.tone(f, 0.9, { type: 'sawtooth', v: 0.1, a: 0.02, at: a, lp: 2200 });
          this.tone(f / 2, 0.9, { type: 'triangle', v: 0.12, at: a });
        });
        break;
      case 'lose':
        [
          [330, 0],
          [294, 0.35],
          [262, 0.7],
          [196, 1.1],
        ].forEach(([f, a]) => this.tone(f, 1.2, { type: 'sawtooth', v: 0.09, a: 0.05, at: a, lp: 900 }));
        break;
      case 'obj':
        [659, 880].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', v: 0.09, at: i * 0.12 }));
        break;
    }
  }
  // Short wordless reply, pitched by unit type.
  voice(type, cmd) {
    if (!this.c || !this.ok('voice', 420)) return;
    const base =
        {
          worker: 190,
          melee: 125,
          ranged: 165,
          cav: 115,
          caster: 210,
          siege: 98,
          hero: 135,
          vessa: 255,
          marshal: 105,
        }[type.slice(2)] || 140,
      cin = type[0] === 'c',
      f = base * (cin ? 0.72 : 1) * (0.94 + Math.random() * 0.12),
      n = cmd ? 2 : 1 + (Math.random() < 0.5),
      c = this.c;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * 0.12,
        o = c.createOscillator(),
        g = c.createGain(),
        a = c.createBiquadFilter(),
        b = c.createBiquadFilter(),
        m = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * (i ? 0.9 : 1.06), t);
      o.frequency.linearRampToValueAtTime(f * (cmd ? 0.82 : 1.12), t + 0.11);
      const v = [
        [660, 1100],
        [440, 1900],
        [560, 900],
      ][Math.floor(Math.random() * 3)];
      a.type = b.type = 'bandpass';
      a.frequency.value = v[0];
      b.frequency.value = v[1];
      a.Q.value = b.Q.value = 6;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(cin ? 0.5 : 0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(a);
      o.connect(b);
      a.connect(m);
      b.connect(m);
      m.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.16);
    }
  }
  pluck(f, at, v) {
    this.tone(f, 1.3, { type: 'triangle', v, at, out: this.mus, rev: 1 });
    this.tone(f * 2, 0.5, { v: v * 0.35, at, out: this.mus });
  }
  compose() {
    // D dorian lute over a drone; drums join when fighting is close
    const c = this.c;
    if (c.state !== 'running' || this.vol.music <= 0) {
      this.nt = c.currentTime + 0.2;
      return;
    }
    if (this.nt < c.currentTime) this.nt = c.currentTime + 0.1;
    this.heat *= 0.985;
    while (this.nt < c.currentTime + 0.4) {
      const at = this.nt - c.currentTime,
        S = [0, 2, 3, 5, 7, 9, 10],
        CH = [0, 3, 6, 4, 0, 5, 3, 4],
        s = this.step % 8,
        ch = CH[(this.step >> 3) % 8],
        D = 146.83,
        N = d => D * 2 ** (Math.floor(d / 7) + S[((d % 7) + 7) % 7] / 12),
        hot = this.heat > 0.35;
      if (s === 0) {
        for (const k of [0, 2, 4])
          this.tone(N(ch + k - 7), 3.4, {
            type: 'sawtooth',
            v: 0.028,
            a: 0.9,
            at,
            out: this.mus,
            lp: 620,
            rev: 1,
          });
        this.tone(N(ch - 14), 3.2, { v: 0.13, a: 0.1, at, out: this.mus });
      }
      if (s % 2 === 0 || Math.random() < 0.3) {
        if (Math.random() < 0.8) this.pluck(N(ch + [0, 2, 4, 7, 4, 2, 9, 4][s]), at, 0.1);
      }
      if ((this.step >> 5) % 2 && s % 4 === 0 && Math.random() < 0.8)
        this.pluck(N(ch + 7 + [0, 2, 4][Math.floor(Math.random() * 3)]), at, 0.11);
      if (hot) {
        const v = Math.min(1, this.heat);
        if (s % 4 === 0) this.tone(78, 0.3, { v: 0.5 * v, to: 42, at, out: this.mus });
        if ([3, 6, 7].includes(s)) this.tone(120, 0.16, { v: 0.22 * v, to: 70, at, out: this.mus });
        if (s % 2) this.hiss(0.05, { v: 0.06 * v, f: 5000, at, out: this.mus });
      }
      this.nt += hot ? 0.235 : 0.3;
      this.step++;
    }
  }
}
