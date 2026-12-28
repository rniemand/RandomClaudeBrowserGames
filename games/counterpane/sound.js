// Counterpane: sound effects, all synthesised. Nothing is loaded.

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
  // A busy quilt makes dozens of sounds a second. This keeps each kind to a sensible number.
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
    const vary = 0.94 + Math.random() * 0.12;
    if (e.type === 'shot' && this.ready(FORMS[e.tower.form].attack, 0.07)) {
      const { attack } = FORMS[e.tower.form];
      if (attack === 'pin') this.hiss({ freq: 4200 * vary, to: 1800, length: 0.05, volume: 0.07, q: 3 });
      if (attack === 'lob') this.tone(260 * vary, { to: 420, length: 0.12, volume: 0.07, shape: 'sine' });
      if (attack === 'star') this.chord([1319 * vary, 1760 * vary], 0.04, { length: 0.18, volume: 0.03, shape: 'sine' });
    } else if (e.type === 'beam' && this.ready('beam', 0.09)) this.tone(880 * vary, { to: 620, length: 0.09, volume: 0.035, shape: 'sine' });
    else if (e.type === 'pulse' && this.ready('pulse', 0.12)) {
      // Music boxes play a slow tune of their own, one note a pulse.
      const tune = [784, 659, 523, 587, 659, 523, 440, 392];
      this.tone(tune[(this.bar = ((this.bar ?? -1) + 1) % tune.length)] * (e.nap ? 2 : 1), { length: 0.6, volume: 0.06, shape: 'sine' });
    } else if (e.type === 'splash' && this.ready('splash', 0.08)) this.hiss({ freq: 1100 * vary, to: 300, length: 0.18, volume: 0.14, q: 0.8 });
    else if (e.type === 'pop' && FOES[e.foe.type].boss) this.chord([262, 330, 392, 523, 659], 0.09, { length: 0.6, volume: 0.16 });
    else if (e.type === 'pop' && this.ready('pop', 0.05)) this.tone(420 * vary * (1.25 - FOES[e.foe.type].size), { to: 760 * vary, length: 0.07, volume: 0.09 });
    else if (e.type === 'leak' && this.ready('leak', 0.12)) this.tone(220, { to: 92, length: 0.35, volume: 0.24 });
    else if (e.type === 'place') this.chord([392, 523], 0.05, { length: 0.12, volume: 0.16 });
    else if (e.type === 'upgrade') this.chord([523, 659, 784], 0.06, { length: 0.18, volume: 0.14 });
    else if (e.type === 'sell') this.chord([523, 392], 0.06, { length: 0.12, volume: 0.14 });
    else if (e.type === 'wave') this.chord([196, 262], 0.14, { length: 0.4, volume: 0.15 });
    else if (e.type === 'boss' && this.ready('boss', 1)) this.chord([98, 104, 92], 0.25, { length: 0.8, volume: 0.24, shape: 'sawtooth' });
    else if (e.type === 'cleared' && this.ready('cleared', 0.4)) this.chord([523, 659, 784], 0.1, { length: 0.35, volume: 0.1 });
    else if (e.type === 'won') this.chord([392, 523, 659, 784, 1047, 1319], 0.16, { length: 0.9, volume: 0.16 });
    else if (e.type === 'lost') this.chord([392, 330, 262, 196], 0.24, { length: 0.7, volume: 0.16 });
    else if (e.type === 'no' && this.ready('no', 0.1)) this.tone(160, { to: 130, length: 0.1, volume: 0.12 });
  }
}
