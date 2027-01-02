// The instruments of Murmuration. Everything is worked out in the browser. Needs basics.js, sound.js and tune.js.
// sound.notes(list, when) plays notes of a Song. tools/listen.html plays and measures each voice by itself.

// Voices that are struck or plucked and then ring out. They are worked out once for every third pitch.
// `parts`: [times the frequency, how loud, seconds until it is almost gone]. `side` is where it sits, `room` how much echo.
const harmonics = (count, loud, ring) => Array.from({ length: count }, (_, i) => [i + 1, loud(i + 1), ring(i + 1)]);
const STRUCK = {
  harp: { parts: harmonics(9, k => Math.abs(Math.sin(k * 0.66)) / k ** 1.1, k => 2.4 / (1 + k * 0.35)), volume: 0.3, side: 0.35, room: 0.5 },
  piano: { parts: harmonics(9, k => 1 / k ** 1.45, k => 2.6 / (1 + k * 0.3)).map(([r, a, t]) => [r * (1 + r * r * 0.0003), a, t]), volume: 0.24, side: -0.3, room: 0.35, knock: 0.05 },
  marimba: { parts: [[1, 1, 0.75], [3.93, 0.28, 0.2], [9.4, 0.08, 0.07]], volume: 0.36, side: 0.4, room: 0.35, knock: 0.08 },
  bells: { parts: [[0.5, 0.3, 4.5], [1, 1, 3.6], [2, 0.55, 2.4], [3, 0.22, 1.5], [4.2, 0.16, 0.9], [5.4, 0.08, 0.5]], volume: 0.13, side: -0.45, room: 0.9 },
  glass: { parts: [[1, 1, 2.8], [1.003, 0.6, 2.8], [2.76, 0.1, 0.9], [4.1, 0.05, 0.5]], attack: 0.03, volume: 0.13, side: 0.5, room: 0.9 },
  bass: { parts: harmonics(7, k => 1 / k ** 1.15, k => 1.6 / (1 + k * 0.4)), volume: 0.42, side: 0, room: 0.08, knock: 0.12 },
  mote: { parts: [[1, 1, 1.5], [2, 0.22, 0.9], [4, 0.24, 0.5], [6.1, 0.05, 0.15]], volume: 0.38, side: 0, room: 0.6 },
};
// Voices that last. `wave` is how loud each harmonic is, or 'saw'. `tops` cuts what is that many times higher, `cut` what is above it.
const HELD = {
  air: { wave: [1, 0.4, 0.2, 0.08], spread: 6, cut: 900, attack: 0.9, fade: 1.2, volume: 0.085, side: 0, room: 0.5 },
  cellos: { wave: 'saw', spread: 7, cut: 1300, attack: 0.35, fade: 0.6, volume: 0.085, side: -0.25, room: 0.5 },
  choir: { wave: 'saw', spread: 9, vowel: [[620, 1], [1080, 0.55], [2500, 0.2]], attack: 0.5, fade: 0.8, volume: 0.21, side: 0.2, room: 0.8, sway: 0.006 },
  horns: { wave: [1, 0.72, 0.5, 0.28, 0.14, 0.07], cut: 1500, attack: 0.2, fade: 0.45, volume: 0.09, side: -0.4, room: 0.65 },
  tuba: { wave: [1, 0.85, 0.6, 0.36, 0.2, 0.1], cut: 900, attack: 0.03, fade: 0.14, volume: 0.2, side: -0.1, room: 0.15 },
  flute: { wave: [1, 0.24, 0.1, 0.03], attack: 0.06, fade: 0.16, volume: 0.135, side: 0.1, room: 0.6, sway: 0.007, breath: 0.35 },
  whistle: { wave: [1, 0.06], attack: 0.05, fade: 0.16, volume: 0.115, side: 0, room: 0.7, sway: 0.009 },
  accordion: { wave: [1, 0.7, 0.55, 0.42, 0.3, 0.22, 0.12, 0.08], spread: 8, cut: 3600, attack: 0.04, fade: 0.1, volume: 0.1, side: 0.15, room: 0.35 },
  fiddle: { wave: 'saw', tops: 5, attack: 0.07, fade: 0.15, volume: 0.16, side: -0.15, room: 0.5, sway: 0.008 },
};
// What the guests sing: a shape, how high, how it slides and how nasal it is.
const CALLS = {
  gull: { shape: 'sawtooth', up: 12, slide: 0.72, cut: 2600, volume: 0.06, length: 0.26 },
  goose: { shape: 'sawtooth', up: 0, slide: 1.12, cut: 1100, volume: 0.16, length: 0.16 },
  owl: { shape: 'sine', up: 0, slide: 0.94, cut: 900, volume: 0.12, length: 0.34 },
  parakeet: { shape: 'triangle', up: 24, slide: 1.3, cut: 6000, volume: 0.09, length: 0.09 },
  swan: { shape: 'triangle', up: 0, slide: 1.05, cut: 1600, volume: 0.13, length: 0.3 },
  flamingo: { shape: 'sawtooth', up: 7, slide: 0.9, cut: 1500, volume: 0.1, length: 0.12 },
  toucan: { shape: 'square', up: 0, slide: 0.85, cut: 1300, volume: 0.08, length: 0.08 },
  pelican: { shape: 'square', up: -12, slide: 0.8, cut: 700, volume: 0.12, length: 0.2 },
  hen: { shape: 'square', up: 12, slide: 1.35, cut: 1900, volume: 0.07, length: 0.09 },
  penguin: { shape: 'sawtooth', up: 0, slide: 1.02, cut: 2100, volume: 0.09, length: 0.2 },
};
const hertz = midi => 440 * 2 ** ((midi - 69) / 12);

class Sound extends Synth {
  constructor() {
    super();
    this.level = 0.8;
    this.ready_ = new Map();
    this.wanted = [];
    this.late = null;
  }
  wire() {
    const { ctx } = this;
    // All music goes through the veil, which closes when the flock draws together.
    this.veil = ctx.createBiquadFilter();
    this.veil.type = 'lowpass';
    this.veil.frequency.value = 16000;
    this.veil.Q.value = 0.3;
    this.veil.connect(this.out);
    // The evening is a wide room: noise that dies away, different in each ear and duller towards the end.
    const length = Math.floor(ctx.sampleRate * 2.6), room = ctx.createBuffer(2, length, ctx.sampleRate);
    for (const side of [0, 1]) {
      const data = room.getChannelData(side);
      let soft = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.42 * t);
        data[i] = soft * (1 - t) ** 3.2 * Math.min(1, i / 500);
      }
    }
    this.room = ctx.createConvolver();
    this.room.buffer = room;
    const back = ctx.createGain();
    back.gain.value = 1;
    this.room.connect(back).connect(this.veil);
    this.strips = {};
    this.waves = {};
    // Wings: soft noise that never stops.
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    this.windTone = ctx.createBiquadFilter();
    this.windTone.type = 'bandpass';
    this.windTone.Q.value = 0.6;
    this.windTone.frequency.value = 500;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.connect(this.windTone).connect(this.wind).connect(this.out);
    source.start();
  }
  // Where a voice stands: its volume, its side and its echo.
  strip(name, { side = 0, room = 0.3 } = {}) {
    if (this.strips[name]) return this.strips[name];
    const { ctx } = this, strip = ctx.createGain(), send = ctx.createGain();
    send.gain.value = room;
    const pan = ctx.createStereoPanner?.();
    if (pan) pan.pan.value = side;
    const last = pan ? strip.connect(pan) : strip;
    last.connect(this.veil);
    last.connect(send).connect(this.room);
    return (this.strips[name] = strip);
  }
  // How the flock flies, for what is not notes: each 0 to 1.
  flight(close, speed, many) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.veil.frequency.setTargetAtTime(16000 * 0.05 ** close, t, 0.15);
    this.wind.gain.setTargetAtTime(0.012 + 0.03 * many * (0.4 + speed), t, 0.3);
    this.windTone.frequency.setTargetAtTime(350 + speed * 700 + close * 500, t, 0.3);
  }

  // ---- notes ----
  // The rules keep their own time, which runs evenly but not exactly as the sound card does. This is where `time` is on its clock.
  when(time, now) {
    if (!this.ctx) return 0;
    const gap = this.ctx.currentTime - now;
    this.late = this.late === null || Math.abs(gap - this.late) > 0.09 ? gap : this.late + (gap - this.late) * 0.05;
    return Math.max(this.ctx.currentTime, time + this.late);
  }
  notes(list, when, step) {
    if (!this.ctx || !this.on) return;
    for (const n of list) this.note(n, when + (n.late ?? 0) * step, n.l * step);
  }
  note({ v, p, a }, t, length) {
    if (own(STRUCK, v)) this.struck(v, p, a, t, length);
    else if (own(HELD, v)) this.held(v, p, a, t, length);
    else if (v.startsWith('call-')) this.call(v.slice(5), p, a, t);
    else this.hit(v, p, a, t, length);
  }
  struck(name, midi, loud, t, length) {
    const spec = STRUCK[name], near = Math.round(midi / 3) * 3, { ctx } = this;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = this.buffer(name, near);
    source.playbackRate.value = 2 ** ((midi - near) / 12);
    gain.gain.setValueAtTime(loud * loud * spec.volume * 1.4, t);
    // It rings on after its length, but not for ever.
    const stop = t + Math.max(length * 1.5, 0.5);
    gain.gain.setTargetAtTime(0, stop, 0.25);
    source.connect(gain).connect(this.strip(name, spec));
    source.start(t);
    source.stop(stop + 1.2);
  }
  buffer(name, midi) {
    const key = `${name} ${midi}`;
    if (this.ready_.has(key)) return this.ready_.get(key);
    const { parts, attack = 0.002, knock = 0 } = STRUCK[name], rate = 22050, f = hertz(midi);
    const length = Math.ceil(rate * Math.min(3.2, Math.max(...parts.map(q => q[2])) * 1.1)), buffer = this.ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
    for (const [ratio, loud, ring] of parts) {
      if (f * ratio > 9500) continue;
      // Each turn of a circle is the one before, turned a little and made a little smaller. Far quicker than asking for a sine.
      const w = 2 * Math.PI * f * ratio / rate, fade = Math.exp(-4.6 / (ring * (440 / Math.max(110, f)) ** 0.35 * rate)), c = Math.cos(w) * fade, s = Math.sin(w) * fade;
      let x = loud, y = 0;
      for (let i = 0; i < length; i++) {
        data[i] += y;
        [x, y] = [x * c - y * s, x * s + y * c];
      }
    }
    const whole = parts.reduce((sum, q) => sum + q[1], 0) ** 0.7, rise = attack * rate;
    for (let i = 0; i < length; i++) {
      data[i] = data[i] / whole * Math.min(1, i / rise) * Math.min(1, (length - i) / 2000);
      if (knock && i < 500) data[i] += (Math.random() * 2 - 1) * knock * (1 - i / 500) ** 2;
    }
    this.ready_.set(key, buffer);
    return buffer;
  }
  // Works out a voice before it is wanted, a little every frame, so that nothing stutters when it joins.
  prepare(names) {
    for (const name of names) if (own(STRUCK, name)) {
      const [low, high] = { bass: [33, 45], piano: [48, 84], harp: [51, 87], bells: [72, 90], glass: [75, 96], marimba: [54, 84], mote: [60, 96] }[name];
      for (let p = low; p <= high; p += 3) this.wanted.push([name, p]);
    }
  }
  tend() {
    if (this.ctx && this.wanted.length) this.buffer(...this.wanted.shift());
  }
  wave(list) {
    const key = list.join();
    return (this.waves[key] ??= this.ctx.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list])));
  }
  held(name, midi, loud, t, length) {
    const spec = HELD[name], { ctx } = this, f = hertz(midi), { attack, fade } = spec;
    const gain = ctx.createGain(), top = loud * spec.volume, end = Math.max(t + attack, t + length - 0.03), stop = end + fade * 2;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(top, t + attack);
    gain.gain.setValueAtTime(top, end);
    gain.gain.setTargetAtTime(0, end, fade / 3);
    gain.connect(this.strip(name, spec));
    let into = gain;
    if (spec.cut || spec.tops) {
      into = ctx.createBiquadFilter();
      into.type = 'lowpass';
      into.Q.value = 0.5;
      into.frequency.value = Math.min(spec.cut ?? 9000, f * (spec.tops ?? 99));
      into.connect(gain);
    } else if (spec.vowel) {
      into = ctx.createGain();
      for (const [freq, much] of spec.vowel) {
        const band = ctx.createBiquadFilter(), part = ctx.createGain();
        band.type = 'bandpass';
        band.frequency.value = freq;
        band.Q.value = 5;
        part.gain.value = much;
        into.connect(band).connect(part).connect(gain);
      }
    }
    let sway = null;
    if (spec.sway) {
      // A little vibrato, once the note has settled.
      const turn = ctx.createOscillator();
      sway = ctx.createGain();
      turn.frequency.value = 5.1;
      sway.gain.setValueAtTime(0, t);
      sway.gain.linearRampToValueAtTime(f * spec.sway, t + attack + 0.35);
      turn.connect(sway);
      turn.start(t);
      turn.stop(stop);
    }
    for (const off of spec.spread ? [-spec.spread, spec.spread] : [0]) {
      const osc = ctx.createOscillator();
      if (spec.wave === 'saw') osc.type = 'sawtooth';
      else osc.setPeriodicWave(this.wave(spec.wave));
      osc.frequency.value = f;
      osc.detune.value = off;
      sway?.connect(osc.frequency);
      osc.connect(into);
      osc.start(t);
      osc.stop(stop);
    }
    if (spec.breath) {
      const air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), part = ctx.createGain();
      air.buffer = this.noise;
      air.loop = true;
      band.type = 'bandpass';
      band.frequency.value = f * 2;
      band.Q.value = 3;
      part.gain.value = spec.breath;
      air.connect(band).connect(part).connect(gain);
      air.start(t, Math.random() * 0.8);
      air.stop(stop);
    }
  }
  call(name, midi, loud, t) {
    const spec = CALLS[name];
    if (!spec) return;
    const { ctx } = this, osc = ctx.createOscillator(), cut = ctx.createBiquadFilter(), gain = ctx.createGain(), f = hertz(midi + spec.up);
    osc.type = spec.shape;
    osc.frequency.setValueAtTime(f * (spec.slide > 1 ? 1 / spec.slide : 1), t);
    osc.frequency.exponentialRampToValueAtTime(f * Math.min(1, spec.slide), t + spec.length * (spec.slide > 1 ? 0.3 : 1));
    if (spec.slide > 1) osc.frequency.linearRampToValueAtTime(f, t + spec.length * 0.5);
    cut.type = 'lowpass';
    cut.frequency.value = spec.cut;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud * spec.volume, t + 0.02);
    gain.gain.setTargetAtTime(0, t + spec.length * 0.7, 0.05);
    osc.connect(cut).connect(gain).connect(this.strip('calls', { side: 0.25, room: 0.5 }));
    osc.start(t);
    osc.stop(t + spec.length + 0.4);
  }
  // Drums, by number, and the rush of wings.
  hit(name, k, loud, t, length) {
    const at = Math.max(0, t - this.ctx.currentTime), out = this.strip(name, { side: { blocks: 0.3, brushes: -0.1 }[name] ?? 0, room: { drum: 0.4, roll: 0.5, wave: 0.6, blocks: 0.3 }[name] ?? 0.15 }), a = loud;
    const low = (from, to, long, volume) => this.tone(from, { to, at, length: long, volume, shape: 'sine', out });
    const air = (freq, long, volume, type = 'bandpass', q = 0.8) => this.hiss({ freq, at, length: long, volume, type, q, out });
    if (name === 'brushes') {
      if (k === 1) low(105, 46, 0.22, 0.36 * a);
      else if (k === 2) air(2600, 0.19, 0.38 * a, 'bandpass', 0.5);
      else air(7500, 0.05, 0.15 * a, 'highpass');
    } else if (name === 'blocks') {
      if (k === 3) air(5200, 0.06, 0.15 * a);
      else {
        low(k === 1 ? 640 : 900, k === 1 ? 600 : 860, 0.09, 0.2 * a);
        air(1800, 0.02, 0.14 * a);
      }
    } else if (name === 'drum') {
      if (k === 1) { low(88, 43, 0.6, 0.46 * a); air(170, 0.2, 0.25 * a, 'lowpass'); } else { low(120, 66, 0.28, 0.34 * a); air(300, 0.08, 0.12 * a, 'lowpass'); }
    } else if (name === 'roll') {
      low(74, 52, 0.16, 0.3 * a);
      air(240, 0.1, 0.14 * a, 'lowpass');
    } else if (name === 'boom') low(hertz(k) * 1.5, hertz(k), 1.4, 0.34 * a);
    else if (name === 'wave') {
      this.hiss({ freq: 500, to: 3200, at, length: 0.35, volume: 0.1 * a, q: 0.6, out });
      this.hiss({ freq: 3600, to: 500, at: at + 0.25, length: Math.max(0.8, length), volume: 0.16 * a, q: 0.5, out });
    }
  }

  // ---- what is not music ----
  play(name) {
    if (!this.ready(name, 0.1)) return;
    const out = this.strip('effects', { room: 0.6 });
    if (name === 'join') {
      this.hiss({ freq: 700, to: 2600, length: 0.7, volume: 0.14, q: 0.5, out });
      for (let i = 0; i < 7; i++) this.hiss({ freq: 1500, at: 0.1 + i * 0.07, length: 0.05, volume: 0.07, q: 0.8, out });
    } else if (name === 'stray') this.hiss({ freq: 1000, to: 2400, length: 0.35, volume: 0.1, q: 0.6, out });
    else if (name === 'falcon') for (const at of [0, 0.3, 0.6]) this.tone(2500, { to: 1900, at, length: 0.24, volume: 0.05, shape: 'sawtooth', attack: 0.03, out });
    else if (name === 'scatter') for (let i = 0; i < 6; i++) this.hiss({ freq: 900 + i * 300, at: i * 0.06, length: 0.22, volume: 0.11, q: 0.6, out });
    else if (name === 'press') this.tone(880, { length: 0.07, volume: 0.05, shape: 'sine', out });
  }
}
