// Every Crumb: every sound is made on the spot. Nothing plays until the first press, as browsers ask.

class Sound {
  constructor() {
    this.on = true;
    this.last = {};
  }
  wake() {
    if (!this.on) return;
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      this.ctx = new Context();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.35;
      this.out.connect(this.ctx.destination);
      const n = this.ctx.sampleRate;
      this.hiss = this.ctx.createBuffer(1, n, n);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  // Limits how often one kind of sound may play.
  ready(name, gap) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -9) < gap) return false;
    this.last[name] = now;
    return true;
  }
  note(freq, { at = 0, length = 0.15, volume = 0.3, type = 'triangle', to = freq } = {}) {
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + length + 0.02);
  }
  crunch(freq, { at = 0, length = 0.05, volume = 0.3, q = 2 } = {}) {
    const t = this.ctx.currentTime + at;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.hiss;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.8, length + 0.02);
  }
  play(name) {
    const tune = (notes, step, options) => notes.forEach((n, i) => this.note(220 * 2 ** (n / 12), { at: i * step, ...options }));
    const sounds = {
      munch: [0.09, () => this.crunch(1400 + Math.random() * 1600, { volume: 0.1, length: 0.035 })],
      mark: [0.05, () => this.note(520, { to: 900, length: 0.16, type: 'sine', volume: 0.28 })],
      gone: [0.12, () => { this.crunch(900, { length: 0.12, volume: 0.35 }); this.note(330, { to: 495, length: 0.12, volume: 0.16 }); }],
      buy: [0.04, () => tune([12, 19], 0.06, { length: 0.12, volume: 0.2 })],
      no: [0.1, () => this.note(170, { to: 120, length: 0.14, type: 'square', volume: 0.08 })],
      dig: [0.1, () => [0, 0.07, 0.15].forEach(at => this.crunch(420, { at, length: 0.07, volume: 0.4, q: 1 }))],
      dug: [0.1, () => { this.crunch(300, { length: 0.2, volume: 0.5, q: 1 }); tune([7, 12], 0.09, { volume: 0.22, length: 0.2 }); }],
      hit: [0.03, () => { this.crunch(700, { length: 0.06, volume: 0.45, q: 1 }); this.note(190, { to: 90, length: 0.08, volume: 0.25 }); }],
      fight: [0.3, () => [0, 0.11, 0.22].forEach(at => this.note(130, { at, to: 80, length: 0.12, type: 'sawtooth', volume: 0.16 }))],
      won: [0.3, () => tune([0, 4, 7, 12], 0.09, { length: 0.25, volume: 0.26 })],
      lost: [0.3, () => tune([7, 3, 0], 0.16, { length: 0.28, volume: 0.2 })],
      craving: [0.3, () => tune([12, 16], 0.13, { type: 'sine', length: 0.3, volume: 0.2 })],
      pleased: [0.3, () => tune([12, 16, 19, 24], 0.07, { type: 'sine', length: 0.25, volume: 0.24 })],
      goal: [0.3, () => tune([7, 12, 16], 0.1, { length: 0.35, volume: 0.22 })],
      cleared: [0.5, () => tune([0, 4, 7, 12, 16, 19, 24], 0.1, { length: 0.5, volume: 0.24 })],
      travel: [0.5, () => { this.note(880, { to: 90, length: 2.6, type: 'sine', volume: 0.25 }); this.crunch(500, { length: 2.2, volume: 0.14, q: 0.6 }); }],
      fly: [0.5, () => { for (let i = 0; i < 12; i++) this.crunch(2400 + i * 160, { at: i * 0.06, length: 0.05, volume: 0.16 }); tune([0, 7, 12, 19], 0.18, { type: 'sine', length: 0.5, volume: 0.2 }); }],
    };
    const [gap, run] = sounds[name];
    if (this.ready(name, gap)) run();
  }
}
