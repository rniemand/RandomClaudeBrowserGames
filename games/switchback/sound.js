// Switchback: sound, all synthesised. Nothing is loaded.

class Sound {
  constructor() {
    this.on = true;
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
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // Sounds that never stop, only grow louder and quieter.
    this.rumble = this.loop('lowpass', 160, 1);
    this.wind = this.loop('bandpass', 700, 0.6);
    this.scrape = this.loop('bandpass', 1500, 3);
    this.rustle = this.loop('highpass', 3200, 0.5);
  }
  setOn(on) {
    this.on = on;
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.03);
  }
  loop(type, freq, q) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.out);
    src.start(0, Math.random());
    return { src, filter, gain };
  }
  // Called every frame with the cart, or null when nothing is moving.
  roll(cart) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const set = (part, volume, freq) => { part.gain.gain.setTargetAtTime(volume, now, 0.05); if (freq) part.filter.frequency.setTargetAtTime(freq, now, 0.05); };
    const fast = cart ? limit(cart.speed / 30, 0, 1.2) : 0;
    const down = cart && !cart.air ? 1 : 0;
    set(this.rumble, down * fast * (cart?.verge ? 1.5 : 0.9), 90 + fast * 200);
    set(this.wind, fast * fast * 0.16, 400 + fast * 700);
    const slide = cart && down && cart.speed > 4 ? limit((Math.abs(cart.slip) - 0.1) * 1.6, 0, 1) + (cart.brake ? 0.18 : 0) : 0;
    set(this.scrape, slide * 0.26, 900 + slide * 700 + (cart?.level ?? 0) * 350);
    set(this.rustle, cart?.leafy && down ? 0.3 : 0);
  }
  tone(freq, { to = freq, at = 0, length = 0.12, volume = 0.2, shape = 'triangle' } = {}) {
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  hiss({ freq = 1200, to = freq, at = 0, length = 0.1, volume = 0.2, q = 1, type = 'bandpass' } = {}) {
    const t = this.ctx.currentTime + at;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t, Math.random());
    src.stop(t + length + 0.02);
  }
  // A cowbell: two notes that do not agree.
  bell(freq, at = 0, volume = 0.14) {
    this.tone(freq, { at, length: 0.35, volume, shape: 'square' });
    this.tone(freq * 1.48, { at, length: 0.25, volume: volume * 0.7, shape: 'square' });
  }
  bleat(at = 0) {
    for (let i = 0; i < 6; i++) this.tone(430 - i * 12, { to: 380 - i * 12, at: at + i * 0.065, length: 0.06, volume: 0.09, shape: 'sawtooth' });
  }
  play(name, n = 0) {
    if (!this.ctx || !this.on) return;
    const vary = 0.95 + Math.random() * 0.1;
    if (name === 'ready') this.bell(520);
    else if (name === 'go') { this.bell(780, 0, 0.18); this.bleat(0.1); }
    else if (name === 'wound') this.tone(n > 1 ? 1180 : 880, { length: 0.1, volume: 0.1, shape: 'sine' });
    else if (name === 'kick') { this.hiss({ freq: 500, to: 2600, length: 0.4, volume: 0.22 * n, q: 0.8 }); this.tone(220 * vary, { to: 660, length: 0.25, volume: 0.1 }); }
    else if (name === 'hit') {
      this.tone(120 * vary, { to: 50, length: 0.2, volume: Math.min(0.5, n * 0.05) });
      this.hiss({ freq: 500, to: 200, length: 0.18, volume: Math.min(0.5, n * 0.05), type: 'lowpass' });
      if (n > 7) this.bleat(0.12);
    } else if (name === 'land') this.tone(100 * vary, { to: 55, length: 0.16, volume: 0.3 });
    else if (name === 'split') { this.bell(n ? 780 : 580, 0, 0.09); if (n) this.bell(980, 0.09, 0.09); }
    else if (name === 'finish') { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, { at: i * 0.12, length: 0.5, volume: 0.16 })); this.bleat(0.55); }
    else if (name === 'medal') [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, { at: 0.7 + i * 0.1, length: 0.9, volume: 0.12, shape: 'sine' }));
  }
}
