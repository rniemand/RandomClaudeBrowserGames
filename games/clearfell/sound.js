// Clearfell: sound effects, all synthesised. Nothing is loaded.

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
  // A big crew makes hundreds of sounds a second. This keeps each kind to a sensible number.
  ready(name, gap) {
    if (!this.ctx || !this.on) return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -9) < gap) return false;
    this.last[name] = now;
    return true;
  }
  chord(notes, gap, options) {
    notes.forEach((n, i) => this.tone(n, { at: i * gap, ...options }));
  }
  react(e) {
    const vary = 0.9 + Math.random() * 0.2;
    if (e.type === 'chop' && this.ready('chop', 0.05)) {
      this.tone(190 * vary, { to: 80, length: 0.09, volume: 0.4 });
      this.hiss({ freq: 1700 * vary, length: 0.05, volume: 0.35, q: 2 });
    } else if (e.type === 'fell' && this.ready('fell', e.by === 'crew' ? 0.16 : 0.07)) {
      const volume = e.by === 'crew' ? 0.07 : 0.22;
      this.hiss({ freq: 2600 * vary, to: 500, length: 0.28, volume: volume * 0.7 });
      this.tone(105 * vary, { to: 48, at: 0.3, length: 0.16, volume });
    } else if (e.type === 'pay' && this.ready('pay', 0.22)) this.tone(880 * vary, { to: 1170 * vary, length: 0.09, volume: 0.05, shape: 'sine' });
    else if (e.type === 'chain' && e.by !== 'crew' && this.ready('chain', 0.3)) this.chord([392, 494, 587, 784].slice(0, Math.min(4, e.n - 2)), 0.06, { length: 0.16, volume: 0.12 });
    else if (e.type === 'buy' && this.ready('buy', 0.04)) this.chord([523, 784], 0.05, { length: 0.1, volume: 0.14 });
    else if (e.type === 'mill' && this.ready('mill', 0.1)) this.hiss({ freq: 900, to: 2400, length: 0.5, volume: 0.25, q: 6 });
    else if (e.type === 'amber' && this.ready('amber', 0.1)) this.chord([659, 831, 988, 1319, 1661], 0.06, { length: 0.4, volume: 0.13, shape: 'sine' });
    else if (e.type === 'gale' && this.ready('gale', 0.1)) this.hiss({ freq: 300, to: 1400, length: 1.5, volume: 0.9, q: 0.7 });
    else if (e.type === 'goal' && this.ready('goal', 0.4)) this.chord([523, 659, 784], 0.09, { length: 0.3, volume: 0.12 });
    else if (e.type === 'cleared' && this.ready('cleared', 0.5)) this.chord([392, 523, 659, 784, 1047], 0.13, { length: 0.7, volume: 0.17 });
  }
}
