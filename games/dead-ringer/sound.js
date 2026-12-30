// Dead Ringer: the sounds, on top of shared/sound.js, and a low hum under each floor.

const HUMS = { [-1]: [98, 147, 196], 0: [55, 82.4, 110], 1: [61.7, 92.5, 138.6], 2: [51.9, 77.8, 123.5], 3: [58.3, 87.3, 130.8], 4: [49, 73.4, 103.8], 5: [51.9, 82.4, 123.5], 6: [46.2, 69.3, 92.5], 7: [43.7, 65.4, 87.3] };
// The music makes itself up: a short phrase of steps along a scale, played a few times with small changes, then a new one.
// step: seconds. rest: how much of it is silence.
const TUNES = {
  [-1]: { root: 196, scale: [0, 2, 4, 7, 9, 12, 14], step: 0.42, rest: 0.45, shape: 'triangle' },
  0: { root: 220, scale: [0, 2, 3, 7, 8, 12], step: 0.62, rest: 0.55, shape: 'sine' },
  1: { root: 246.9, scale: [0, 3, 5, 7, 10, 12], step: 0.55, rest: 0.55, shape: 'sine' },
  2: { root: 207.7, scale: [0, 1, 5, 7, 8, 12], step: 0.7, rest: 0.5, shape: 'triangle' },
  3: { root: 233.1, scale: [0, 2, 3, 7, 9, 12], step: 0.66, rest: 0.6, shape: 'sine' },
  4: { root: 196, scale: [0, 1, 3, 7, 8, 11], step: 0.5, rest: 0.5, shape: 'triangle' },
  5: { root: 207.7, scale: [0, 2, 3, 5, 7, 8, 12], step: 0.58, rest: 0.5, shape: 'triangle' },
  6: { root: 185, scale: [0, 3, 5, 6, 10, 12], step: 0.4, rest: 0.35, shape: 'triangle' },
  7: { root: 174.6, scale: [0, 2, 3, 6, 7, 11, 12], step: 0.58, rest: 0.45, shape: 'sine' },
};
class Sound extends Synth {
  // ---- music ----
  // Call it every frame. mood: 0 at peace, 1 a boss is awake, 2 it is angry.
  music(mood) {
    if (!this.ctx || !this.on || !this.tunes || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!this.tune) this.tuneUp();
    if ((mood > 0) !== (this.mood > 0)) this.next = Math.max(now, Math.min(this.next, now + 0.1));
    this.mood = mood;
    // After a pause it goes on from now, and does not make up for what was missed.
    if (this.next < now - 0.5) this.next = now + 0.1;
    while (this.next < now + 0.2) this.next += this.beat(this.next, mood);
  }
  tuneUp() {
    // Everything goes through a soft echo.
    this.tune = this.ctx.createGain();
    this.tune.gain.value = 0.45;
    const echo = this.ctx.createDelay(1), back = this.ctx.createGain();
    echo.delayTime.value = 0.38;
    back.gain.value = 0.38;
    this.tune.connect(this.out);
    this.tune.connect(echo);
    echo.connect(back).connect(echo);
    back.connect(this.out);
    this.next = this.ctx.currentTime + 1.5;
    this.count = 0;
  }
  // Plays one step at the time t, and says how long it is.
  beat(t, mood) {
    const tune = TUNES[this.floor ?? -1], { scale, root } = tune, i = this.count++ % 8, pitch = k => root * 2 ** (scale[Math.max(0, Math.min(scale.length - 1, k))] / 12);
    if (mood) {
      // Under a boss: a low figure that keeps running.
      const step = mood > 1 ? 0.18 : 0.24, k = [0, 0, 2, 0, 0, 1, 0, 3][i];
      this.note(t, pitch(k) / 2, { length: step * 1.5, volume: 0.075, shape: 'triangle' });
      if (i % 4 === 0) this.note(t, pitch(k) / 4, { length: step * 3.5, volume: 0.1, shape: 'sine' });
      if (mood > 1 && i % 2) this.note(t, pitch(4 - (i >> 1)), { length: 0.3, volume: 0.03, shape: 'triangle' });
      this.phrase = null;
      return step;
    }
    // A boss may fall in the middle of a phrase.
    if (!i || !this.phrase) {
      this.turns = (this.turns ?? 0) + 1;
      if (!this.phrase || this.turns % 4 === 0) {
        let k = Math.floor(Math.random() * scale.length);
        this.phrase = Array.from({ length: 8 }, (_, j) => { k = Math.max(0, Math.min(scale.length - 1, k + Math.floor(Math.random() * 5) - 2)); return j && Math.random() < tune.rest ? null : k; });
      } else this.phrase[1 + Math.floor(Math.random() * 7)] = Math.random() < tune.rest ? null : Math.floor(Math.random() * scale.length);
      if (this.turns % 2) this.note(t, root / 2, { length: tune.step * 7, volume: 0.05, shape: 'sine', rise: 0.5 });
    }
    // Every fourth time it draws breath.
    const k = this.turns % 4 === 3 && i > 3 ? null : this.phrase[i];
    if (k !== null) this.note(t + Math.random() * 0.02, pitch(k), { length: 1.5, volume: 0.036 + Math.random() * 0.014, shape: tune.shape });
    return tune.step;
  }
  note(t, freq, { length, volume, shape, rise = 0.012 }) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.tune);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  start() {
    super.start();
    if (this.ctx && !this.hum) {
      this.hum = this.ctx.createGain();
      this.hum.gain.value = 0;
      const soft = this.ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 260;
      soft.connect(this.hum).connect(this.out);
      this.voices = [0, 1, 2].map(i => {
        const osc = this.ctx.createOscillator(), sway = this.ctx.createOscillator(), depth = this.ctx.createGain();
        osc.type = i ? 'triangle' : 'sawtooth';
        sway.frequency.value = 0.07 + i * 0.05;
        sway.connect(depth).connect(osc.detune);
        depth.gain.value = 9;
        osc.connect(soft);
        osc.start();
        sway.start();
        return osc;
      });
      this.place(this.floor ?? -1);
    }
  }
  place(floor) {
    this.floor = floor;
    if (!this.hum) return;
    const t = this.ctx.currentTime;
    this.voices.forEach((v, i) => v.frequency.setTargetAtTime(HUMS[floor][i], t, 1.2));
    this.hum.gain.setTargetAtTime(floor < 0 ? 0.035 : 0.075, t, 1.5);
  }
  // A cracked bell: tones that do not quite agree.
  bell(low = 110, volume = 0.22) {
    for (const [k, v, l] of [[1, 1, 3.2], [2.01, 0.6, 2.4], [2.43, 0.45, 1.8], [3.02, 0.35, 1.3], [4.17, 0.2, 0.8]]) this.tone(low * k, { length: l, volume: volume * v, shape: 'sine' });
  }
  play(name, more = {}) {
    const p = 0.92 + Math.random() * 0.16;
    if (name === 'swing') { if (this.ready(name, 0.08)) this.hiss({ freq: 900 * p, to: 2400, length: 0.13, volume: 0.13, q: 1.5 }); }
    else if (name === 'loose') { if (this.ready(name, 0.06)) { this.tone(330 * p, { to: 160, length: 0.07, volume: 0.12 }); this.hiss({ freq: 3000, to: 1200, length: 0.1, volume: 0.08 }); } }
    else if (name === 'spark') { if (this.ready(name, 0.06)) this.tone(880 * p, { to: 330, length: 0.11, volume: 0.08, shape: 'sawtooth' }); }
    else if (name === 'hit') { if (this.ready(name, 0.045)) { this.tone((more.crit ? 190 : 140) * p, { to: 60, length: 0.09, volume: more.crit ? 0.28 : 0.16 }); this.hiss({ freq: 1500 * p, to: 500, length: 0.05, volume: more.crit ? 0.2 : 0.1 }); } }
    else if (name === 'slain') { if (this.ready(name, 0.06)) { this.hiss({ freq: 700 * p, to: 150, length: 0.22, volume: 0.17, type: 'lowpass' }); this.tone(230 * p, { to: 70, length: 0.2, volume: 0.09, shape: 'sawtooth' }); } }
    else if (name === 'ouch') { if (this.ready(name, 0.18)) { this.tone(170 * p, { to: 75, length: 0.16, volume: 0.24, shape: 'square' }); } }
    else if (name === 'blast') { if (this.ready(name, 0.07)) { this.hiss({ freq: 900, to: 90, length: 0.38, volume: 0.3, type: 'lowpass' }); this.tone(95 * p, { to: 35, length: 0.3, volume: 0.26 }); } }
    else if (name === 'frost') { if (this.ready(name, 0.1)) { this.chord([1568, 2093, 2637, 3136].map(n => n * p), 0.03, { length: 0.4, volume: 0.05, shape: 'sine' }); this.hiss({ freq: 5000, to: 2500, length: 0.4, volume: 0.09 }); } }
    else if (name === 'shout') { if (this.ready(name)) this.chord([196, 247, 294], 0.02, { length: 0.5, volume: 0.13, shape: 'sawtooth' }); }
    else if (name === 'bolt') { if (this.ready(name, 0.07)) this.hiss({ freq: 4200 * p, to: 700, length: 0.12, volume: 0.12, q: 0.7 }); }
    else if (name === 'dash') { if (this.ready(name)) this.hiss({ freq: 500, to: 1800, length: 0.25, volume: 0.17 }); }
    else if (name === 'blink') { if (this.ready(name, 0.1)) this.tone(300, { to: 1300, length: 0.16, volume: 0.09, shape: 'sine' }); }
    else if (name === 'snap') { if (this.ready(name, 0.05)) { this.hiss({ freq: 2500, length: 0.04, volume: 0.28 }); this.tone(240, { to: 90, length: 0.12, volume: 0.2, shape: 'square' }); } }
    else if (name === 'foeshot') { if (this.ready(name, 0.09)) this.tone(420 * p, { to: 200, length: 0.14, volume: 0.05, shape: 'sawtooth' }); }
    else if (name === 'growl') { if (this.ready(name, 0.2)) this.tone(110 * p, { to: 160, length: 0.35, volume: 0.09, shape: 'sawtooth' }); }
    else if (name === 'gold') { if (this.ready(name, 0.05)) this.chord([1319 * p, 1760 * p], 0.045, { length: 0.1, volume: 0.07 }); }
    else if (name === 'orb') { if (this.ready(name, 0.05)) this.chord([392, 523], 0.05, { length: 0.16, volume: 0.11, shape: 'sine' }); }
    else if (name === 'drink') { if (this.ready(name)) this.chord([330, 294, 392], 0.08, { length: 0.11, volume: 0.13, shape: 'sine' }); }
    else if (name === 'smash') { if (this.ready(name, 0.05)) this.hiss({ freq: 2200 * p, to: 900, length: 0.14, volume: 0.2 }); }
    else if (name === 'take') { if (this.ready(name)) this.tone(260, { to: 390, length: 0.09, volume: 0.13 }); }
    else if (name === 'wear') { if (this.ready(name)) { this.hiss({ freq: 1800, to: 700, length: 0.09, volume: 0.16 }); this.tone(196, { to: 262, length: 0.12, volume: 0.13 }); } }
    else if (name === 'drop') { if (this.ready(name, 0.04)) [() => this.tone(330, { length: 0.08, volume: 0.05 }), () => this.chord([523, 659], 0.05, { length: 0.12, volume: 0.07 }), () => this.chord([659, 880, 1047], 0.06, { length: 0.22, volume: 0.1 }), () => { this.chord([392, 523, 659, 784, 1047], 0.08, { length: 0.9, volume: 0.15, shape: 'sine' }); }][more.rarity ?? 0](); }
    else if (name === 'smith') { if (this.ready(name)) for (const at of [0, 0.16]) { this.tone(1200 * p, { to: 1150, length: 0.25, volume: 0.13, at, shape: 'square' }); this.hiss({ freq: 3500, length: 0.04, volume: 0.2, at }); } }
    else if (name === 'level') { if (this.ready(name)) this.chord([392, 494, 587, 784], 0.09, { length: 0.55, volume: 0.15 }); }
    else if (name === 'shrine') { if (this.ready(name)) this.chord([294, 440, 587], 0.07, { length: 0.8, volume: 0.13, shape: 'sine' }); }
    else if (name === 'no') { if (this.ready(name, 0.35)) this.tone(150, { to: 130, length: 0.1, volume: 0.1, shape: 'square' }); }
    else if (name === 'drum') { if (this.ready(name, 0.2)) { this.tone(more.angry ? 74 : 62, { to: 38, length: 0.24, volume: 0.17, shape: 'sine' }); if (more.off) this.tone(58, { to: 38, length: 0.18, volume: 0.1, at: 0.22, shape: 'sine' }); } }
    else if (name === 'heart') { if (this.ready(name, 0.4)) for (const at of [0, 0.17]) this.tone(52, { to: 36, length: 0.13, volume: 0.2, at, shape: 'sine' }); }
    else if (name === 'robber') { if (this.ready(name)) this.chord([784, 988, 784, 1175], 0.07, { length: 0.09, volume: 0.09, shape: 'square' }); }
    else if (name === 'fled') { if (this.ready(name)) this.chord([523, 440, 330], 0.1, { length: 0.16, volume: 0.1 }); }
    else if (name === 'streak') { if (this.ready(name)) this.chord([392, 523, 659, 784], 0.06, { length: 0.18, volume: 0.1 }); }
    else if (name === 'better') { if (this.ready(name)) this.chord([523, 784], 0.07, { length: 0.16, volume: 0.1 }); }
    else if (name === 'press') { if (this.ready(name, 0.03)) this.tone(420, { length: 0.04, volume: 0.05 }); }
    else if (name === 'died') { if (this.ready(name)) { this.chord([220, 185, 147, 110], 0.22, { length: 0.7, volume: 0.17, shape: 'sawtooth' }); } }
    else if (name === 'toll') { if (this.ready(name, 0.3)) this.bell(110, more.volume ?? 0.22); }
    else if (name === 'win') { if (this.ready(name)) { this.bell(82, 0.3); this.chord([262, 330, 392, 523, 659], 0.25, { length: 1.6, volume: 0.12, at: 1.2, shape: 'sine' }); } }
  }
}
