// Shared: synthesised sound. Nothing is loaded. Load it before the game's own sound.js, which adds the sounds:
//
//   class Sound extends Synth {
//     play(name) {
//       if (name === 'coin' && this.ready('coin', 0.05)) this.chord([523, 784], 0.05, { length: 0.1 });
//       else if (name === 'crash' && this.ready('crash', 0.1)) this.hiss({ freq: 700, to: 140, length: 0.3, type: 'lowpass' });
//     }
//   }
//   const sound = new Sound();
//   sound.on = save.sound;
//   sound.listen();
//
// listen()                    starts sound at the first press, as browsers insist. Call it once.
// setOn(on)                   turns sound on or off. Call it from a click or key press.
// ready(name, gap)            false if sound is off or not started, or if `name` was last ready under `gap` seconds ago.
//                             Ask it before every sound: tone, hiss and chord fail if sound has not started.
// tone(freq, options)         one note, sliding to the frequency `to`
// hiss(options)               filtered noise, for knocks, splashes and wind
// chord(notes, gap, options)  several tones, each `gap` seconds after the one before
//
// Times are in seconds, and `at` is how long to wait. Frequencies must be above 0.
// For music or sounds that never stop, extend start() and connect to `this.out` once `this.ctx` exists.

class Synth {
  constructor() {
    this.on = true;
    this.last = {};
  }
  listen() {
    // A finger counts as a press only when it lifts.
    for (const type of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(type, () => this.start(), { capture: true });
  }
  start() {
    if (!this.on) return;
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    this.ctx = new Context();
    // Keeps many sounds at once from crackling.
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
    this.start();
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.03);
  }
  ready(name, gap = 0) {
    if (!this.ctx || !this.on) return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -Infinity) < gap) return false;
    this.last[name] = now;
    return true;
  }
  tone(freq, { to = freq, at = 0, length = 0.12, volume = 0.2, shape = 'triangle' } = {}) {
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), t + 0.005);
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
    gain.gain.setValueAtTime(Math.max(0.0001, volume), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t, Math.random() * 0.8);
    src.stop(t + length + 0.02);
  }
  chord(notes, gap, options) {
    notes.forEach((n, i) => this.tone(n, { ...options, at: (options?.at ?? 0) + i * gap }));
  }
}
