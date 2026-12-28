// Crabwise: sound effects and music, all synthesised. Nothing is loaded.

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
    if (!Context) return;
    this.ctx = new Context();
    const squash = this.ctx.createDynamicsCompressor();
    squash.connect(this.ctx.destination);
    this.out = this.ctx.createGain();
    this.out.gain.value = this.on ? 0.55 : 0;
    this.out.connect(squash);
    this.tune = this.ctx.createGain();
    this.tune.gain.value = 0.32;
    this.tune.connect(this.out);
    const noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = noise;
    this.beat = 0;
    this.nextBeat = this.ctx.currentTime + 0.1;
  }
  setOn(on) {
    this.on = on;
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.03);
  }

  tone(
    freq,
    { to = freq, at = 0, length = 0.12, volume = 0.2, shape = 'triangle', out = this.out, attack = 0.005 } = {},
  ) {
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  hiss({ freq = 1200, at = 0, length = 0.08, volume = 0.2, q = 1, type = 'bandpass', out = this.out } = {}) {
    const t = this.ctx.currentTime + at;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(out);
    src.start(t, Math.random() * 0.8);
    src.stop(t + length + 0.02);
  }
  // A crowd makes hundreds of sounds a second. This keeps each kind to a sensible number.
  ready(name, gap) {
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -9) < gap) return false;
    this.last[name] = now;
    return true;
  }

  shot() {
    if (this.ctx && this.ready('shot', 0.065))
      this.hiss({ freq: 1500 + Math.random() * 900, length: 0.045, volume: 0.1 });
  }
  react(event) {
    if (!this.ctx) return;
    const chord = (notes, gap, options) => notes.forEach((n, i) => this.tone(n, { at: i * gap, ...options }));
    switch (event.type) {
      case 'kill':
        if (this.ready('kill', 0.05))
          this.tone(330 + Math.random() * 160, { to: 110, length: 0.07, volume: 0.09, shape: 'square' });
        break;
      case 'lost':
        if (this.ready('lost', 0.09)) this.tone(260, { to: 90, length: 0.22, volume: 0.2, shape: 'sawtooth' });
        break;
      case 'shell':
      case 'burst':
        if (this.ready('boom', 0.09)) {
          this.hiss({ freq: 320, length: 0.25, volume: 0.35, type: 'lowpass' });
          this.tone(110, { to: 45, length: 0.2, volume: 0.25 });
        }
        break;
      case 'charge':
        if (this.ready('charge', 0.05)) this.tone(520 + event.value * 38, { length: 0.09, volume: 0.12 });
        break;
      case 'gate':
        if (event.offer.value < 0) chord([330, 247, 196], 0.09, { length: 0.2, volume: 0.2, shape: 'sawtooth' });
        else chord([392, 523, 659, 784], 0.06, { length: 0.22, volume: 0.17 });
        break;
      case 'wreck':
        this.hiss({ freq: 700, length: 0.3, volume: 0.35, type: 'lowpass' });
        chord([523, 659, 880], 0.07, { length: 0.2, volume: 0.15 });
        break;
      case 'level':
        chord([440, 554, 659, 880], 0.08, { length: 0.35, volume: 0.16 });
        break;
      case 'boss':
        chord([82, 78], 0.45, { length: 0.8, volume: 0.4, shape: 'sawtooth', attack: 0.05 });
        break;
      case 'crash':
      case 'slam':
        this.hiss({ freq: 200, length: 0.4, volume: 0.6, type: 'lowpass' });
        this.tone(90, { to: 32, length: 0.4, volume: 0.45 });
        break;
      case 'splat':
        if (this.ready('splat', 0.08)) this.hiss({ freq: 600, length: 0.14, volume: 0.25, type: 'lowpass' });
        break;
      case 'shut':
        this.tone(180, { to: 70, length: 0.25, volume: 0.3, shape: 'square' });
        break;
      case 'bossDown':
        this.hiss({ freq: 260, length: 1, volume: 0.6, type: 'lowpass' });
        chord([294, 370, 440, 587, 740, 880], 0.1, { length: 0.6, volume: 0.17 });
        break;
      case 'horn':
        for (const [freq, volume] of [
          [98, 0.4],
          [99.2, 0.3],
          [147, 0.2],
        ])
          this.tone(freq, { to: freq * 0.96, length: 1.5, volume, shape: 'sawtooth', attack: 0.09 });
        break;
      case 'breach':
        if (this.ready('breach', 0.25)) chord([196, 185], 0.11, { length: 0.14, volume: 0.22, shape: 'square' });
        break;
      case 'over':
        chord([294, 262, 220, 147], 0.24, { length: 0.6, volume: 0.22 });
        break;
    }
  }

  // An original shanty in D dorian, eight bars of 6/8. Each number is semitones above D; null rests.
  static TUNE = [
    0,
    null,
    0,
    3,
    null,
    5,
    7,
    null,
    7,
    5,
    null,
    3,
    5,
    null,
    5,
    7,
    null,
    9,
    10,
    null,
    9,
    7,
    null,
    null,
    12,
    null,
    12,
    10,
    null,
    9,
    7,
    null,
    9,
    10,
    null,
    7,
    5,
    null,
    3,
    2,
    null,
    5,
    0,
    null,
    null,
    0,
    null,
    null,
  ];
  static BASS = [0, 0, 5, 7, 0, 10, 5, 0];
  music(playing, tense) {
    if (!this.ctx || !this.on) return;
    const step = tense ? 0.135 : 0.158;
    // After a pause or a hidden tab, carry on from now rather than catching up.
    if (this.nextBeat < this.ctx.currentTime) this.nextBeat = this.ctx.currentTime + 0.02;
    while (playing && this.nextBeat < this.ctx.currentTime + 0.12) {
      const at = this.nextBeat - this.ctx.currentTime;
      const i = this.beat % 48;
      const verse = Math.floor(this.beat / 48) % 4;
      const root = 146.83;
      const pitch = n => root * Math.pow(2, n / 12);
      const note = Sound.TUNE[i];
      if (note !== null && verse !== 0) {
        for (const detune of [1, 1.006])
          this.tone(pitch(note + 12) * detune, {
            at,
            length: step * 1.9,
            volume: 0.13,
            shape: 'sawtooth',
            out: this.tune,
            attack: 0.02,
          });
        if (verse === 3)
          this.tone(pitch(note + 19), { at, length: step * 1.5, volume: 0.08, shape: 'triangle', out: this.tune });
      }
      if (i % 3 === 0) {
        const bass = Sound.BASS[Math.floor(i / 6)] - 12;
        this.tone(pitch(i % 6 ? bass + 7 : bass), { at, length: step * 2, volume: 0.42, out: this.tune });
      }
      // Boots on stone, and a tambourine on the off beat.
      if (i % 6 === 0) this.tone(95, { to: 42, at, length: 0.13, volume: 0.7, out: this.tune, shape: 'sine' });
      if (i % 6 === 3) this.hiss({ at, freq: 2600, length: 0.07, volume: 0.32, out: this.tune });
      if (tense && i % 2) this.hiss({ at, freq: 7000, length: 0.03, volume: 0.16, out: this.tune });
      this.beat++;
      this.nextBeat += step;
    }
  }
}
