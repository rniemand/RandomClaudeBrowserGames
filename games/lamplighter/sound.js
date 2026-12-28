// Lamplighter: sound effects, all synthesised. Nothing is loaded.

class Sound {
  constructor() {
    this.on = true;
    this.last = {};
  }
  // Browsers only allow sound after a click or key press, so this is called from one.
  start() {
    if (this.ctx) {
      if (this.on) this.ctx.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || !this.on) return;
    this.ctx = new Context();
    const squash = this.ctx.createDynamicsCompressor();
    squash.connect(this.ctx.destination);
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(squash);
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  setOn(on) {
    this.on = on;
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.03);
  }
  tone(freq, { to = freq, at = 0, length = 0.12, volume = 0.2, shape = 'triangle' } = {}) {
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  hiss({ freq = 1200, to = freq, at = 0, length = 0.08, volume = 0.2, q = 1, type = 'bandpass' } = {}) {
    const t = this.ctx.currentTime + at;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t, Math.random() * 0.8);
    src.stop(t + length + 0.02);
  }
  play(name, n = 0) {
    if (!this.ctx || !this.on) return;
    const vary = 0.97 + Math.random() * 0.06;
    if (name === 'put') { this.tone(1500 * vary, { to: 1420, length: 0.16, volume: 0.09, shape: 'sine' }); this.hiss({ freq: 2400, length: 0.04, volume: 0.12, q: 3 }); }
    else if (name === 'turned') { this.hiss({ freq: 1800, to: 2600, length: 0.06, volume: 0.12, q: 5 }); this.tone(980 * vary, { length: 0.07, volume: 0.06, shape: 'sine' }); }
    else if (name === 'took') this.tone(760 * vary, { to: 420, length: 0.12, volume: 0.09, shape: 'sine' });
    else if (name === 'lit') {
      // Each lantern in a row rings a step higher.
      const note = 392 * [1, 1.125, 1.25, 1.5, 1.6667, 2][Math.min(n, 6) - 1 || 0];
      this.tone(note, { length: 0.9, volume: 0.15, shape: 'sine' });
      this.tone(note * 2.01, { length: 0.5, volume: 0.05, shape: 'sine' });
      this.hiss({ freq: 700, to: 2600, length: 0.18, volume: 0.06, q: 0.8 });
    } else if (name === 'woke') { this.tone(430 * vary, { to: 760, length: 0.13, volume: 0.09, shape: 'sawtooth' }); this.tone(760 * vary, { to: 370, at: 0.13, length: 0.28, volume: 0.09, shape: 'sawtooth' }); }
    else if (name === 'solved') [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, { at: 0.12 + i * 0.13, length: 1.6, volume: 0.12, shape: 'sine' }));
    else if (name === 'no') this.tone(190, { to: 150, length: 0.09, volume: 0.13, shape: 'triangle' });
  }
}
