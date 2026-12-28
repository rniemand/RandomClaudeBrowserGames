// Undertow: sound effects, all synthesised. Nothing is loaded.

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
  // Many things can happen at once. This keeps each kind to a sensible number.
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
    if (!this.ctx || !this.on) return;
    const vary = 0.94 + Math.random() * 0.12;
    if (e.type === 'turn' || e.type === 'reroll') { if (this.ready('dice', 0.1)) for (let i = 0; i < 6; i++) this.hiss({ freq: 1500 + Math.random() * 1800, at: i * 0.055 + Math.random() * 0.03, length: 0.03, volume: 0.13, q: 4 }); }
    else if (e.type === 'station' || e.type === 'held') { if (this.ready('clunk', 0.04)) { this.tone(150 * vary, { to: 80, length: 0.09, volume: 0.2, shape: 'square' }); this.hiss({ freq: 2600, length: 0.03, volume: 0.08, q: 5 }); } }
    else if (e.type === 'hit' && this.ready('hit', 0.05)) {
      const heavy = Math.min(1, e.n / 25);
      this.tone(170 * vary, { to: 42, length: 0.2 + heavy * 0.35, volume: 0.2 + heavy * 0.2, shape: 'sine' });
      this.hiss({ freq: 700, to: 140, length: 0.16 + heavy * 0.3, volume: 0.12 + heavy * 0.12, type: 'lowpass' });
    } else if (e.type === 'brace' && this.ready('brace', 0.06)) this.chord([220 * vary, 331 * vary], 0.03, { length: 0.25, volume: 0.09 });
    else if (e.type === 'air' && e.n > 0 && this.ready('air', 0.1)) this.hiss({ freq: 900, to: 3200, length: 0.35, volume: 0.09, q: 0.7 });
    else if (e.type === 'mend' && e.n > 0 && this.ready('mend', 0.1)) this.chord([392, 494, 587], 0.05, { length: 0.2, volume: 0.1 });
    else if (e.type === 'bleed' && this.ready('bleed', 0.05)) this.hiss({ freq: 3400, to: 900, length: 0.14, volume: 0.12, q: 2 });
    else if (e.type === 'hurt' && this.ready('hurt', 0.05)) {
      if (e.n > 0) { this.tone(105 * vary, { to: 36, length: 0.4, volume: 0.36, shape: 'sawtooth' }); this.hiss({ freq: 420, to: 90, length: 0.35, volume: 0.2, type: 'lowpass' }); }
      else this.tone(320 * vary, { to: 270, length: 0.18, volume: 0.13, shape: 'square' });
    } else if (e.type === 'miss' && this.ready('miss', 0.05)) this.hiss({ freq: 500, to: 2200, length: 0.2, volume: 0.1 });
    else if (['foul', 'ink', 'leak', 'rage', 'guard', 'heal'].includes(e.type) && this.ready('odd', 0.08)) this.tone(130 * vary, { to: e.type === 'rage' ? 210 : 98, length: 0.3, volume: 0.13, shape: 'sawtooth' });
    else if (e.type === 'dead' && this.ready('dead', 0.08)) { this.tone(240, { to: 48, length: 0.7, volume: 0.18, shape: 'triangle' }); this.hiss({ freq: 1800, to: 300, length: 0.6, volume: 0.1 }); }
    else if (e.type === 'fight') this.chord([98, 92.5], 0.22, { length: 0.6, volume: 0.2, shape: 'triangle' });
    else if (e.type === 'took') this.chord([330, 440, 554], 0.07, { length: 0.25, volume: 0.12 });
    else if (e.type === 'dive') { this.tone(1180, { length: 1.4, volume: 0.07, shape: 'sine' }); this.tone(1180, { at: 0.5, length: 1.2, volume: 0.025, shape: 'sine' }); }
    else if (e.type === 'cork') this.chord([523, 784], 0.08, { length: 0.4, volume: 0.16 });
    else if (e.type === 'home') this.chord([262, 330, 392, 523, 659, 784], 0.2, { length: 1.2, volume: 0.15 });
    else if (e.type === 'lost') this.chord([196, 185, 147, 98], 0.3, { length: 1.1, volume: 0.2 });
    else if (e.type === 'no' && this.ready('no', 0.1)) this.tone(120, { to: 100, length: 0.1, volume: 0.12, shape: 'square' });
  }
}
