// Synthesised effects, the wash of the sea, and a breath that rises while it is held. See shared/sound.js.

const NOTES = [196, 220, 262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
class Sound extends Synth {
  start() {
    const had = !!this.ctx;
    super.start();
    if (had || !this.ctx) return;
    const { ctx } = this;
    // The sea: soft noise that swells and fades.
    const sea = ctx.createBufferSource();
    sea.buffer = this.noise;
    sea.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 420;
    const wash = ctx.createGain();
    wash.gain.value = 0.05;
    const slow = ctx.createOscillator();
    slow.frequency.value = 0.11;
    const depth = ctx.createGain();
    depth.gain.value = 0.03;
    slow.connect(depth).connect(wash.gain);
    sea.connect(low).connect(wash).connect(this.out);
    sea.start();
    slow.start();
    this.voice = ctx.createOscillator();
    this.voice.type = 'triangle';
    this.voiceGain = ctx.createGain();
    this.voiceGain.gain.value = 0;
    this.voice.connect(this.voiceGain).connect(this.out);
    this.voice.start();
  }
  // Called every frame. `breath` is null when none is held.
  hold(breath, onMark) {
    if (!this.voice) return;
    const now = this.ctx.currentTime;
    this.voiceGain.gain.setTargetAtTime(breath === null ? 0 : onMark ? 0.11 : 0.05, now, 0.02);
    if (breath !== null) this.voice.frequency.setTargetAtTime(130 * 2 ** (breath * 1.3), now, 0.02);
  }
  play(name, n = 0) {
    if (name === 'perfect' && this.ready('perfect', 0.05)) {
      this.chord([NOTES[2 + n], NOTES[4 + n]].filter(Boolean), 0.06, { length: 0.45, volume: 0.16 });
      this.hiss({ freq: 900, to: 260, length: 0.7, volume: 0.16, type: 'lowpass' });
    } else if (name === 'good' && this.ready('good', 0.05)) {
      this.tone(NOTES[2], { length: 0.25, volume: 0.12 });
      this.hiss({ freq: 700, to: 240, length: 0.5, volume: 0.11, type: 'lowpass' });
    } else if (name === 'weak' && this.ready('weak', 0.05)) this.hiss({ freq: 380, to: 160, length: 0.35, volume: 0.13, type: 'lowpass' });
    else if (name === 'wave' && this.ready('wave', 0.5)) {
      this.hiss({ freq: 300, to: 2400, length: 1.1, volume: 0.22, type: 'lowpass' });
      this.chord([262, 392, 523, 659, 784, 1047], 0.08, { length: 0.8, volume: 0.13 });
    } else if (name === 'level' && this.ready('level', 0.12)) {
      const k = n % 5;
      this.chord([NOTES[k], NOTES[k + 2], NOTES[k + 5], NOTES[k + 7]], 0.07, { length: 0.6, volume: 0.13 });
      this.hiss({ freq: 1800, to: 300, length: 1.3, volume: 0.14, type: 'lowpass' });
    } else if (name === 'terrace' && this.ready('terrace', 1)) {
      this.tone(65, { length: 1.8, volume: 0.35, shape: 'sine' });
      this.chord([196, 294, 392, 494, 587, 784, 988, 1175], 0.12, { length: 1.3, volume: 0.13 });
      this.hiss({ freq: 1400, to: 120, length: 2.2, volume: 0.25, type: 'lowpass' });
    } else if (name === 'build' && this.ready('build', 0.05)) this.chord([523, 659, 880], 0.05, { length: 0.16, volume: 0.1 });
    else if (name === 'wonder' && this.ready('wonder', 0.5)) this.chord([330, 440, 554, 659, 880, 1109], 0.1, { length: 1, volume: 0.13 });
    else if (name === 'buy' && this.ready('buy', 0.04)) this.chord([988, 1319], 0.045, { length: 0.08, volume: 0.07, shape: 'sine' });
    else if (name === 'mile' && this.ready('mile', 0.2)) this.chord([587, 784, 988, 1175], 0.06, { length: 0.35, volume: 0.12 });
    else if (name === 'no' && this.ready('no', 0.15)) this.tone(150, { to: 120, length: 0.08, volume: 0.09 });
    else if (name === 'manta' && this.ready('manta', 1)) this.chord([440, 587, 523], 0.32, { length: 0.9, volume: 0.1, shape: 'sine' });
    else if (name === 'gift' && this.ready('gift', 0.3)) this.chord([587, 740, 880, 1175, 1480], 0.07, { length: 0.5, volume: 0.12, shape: 'sine' });
    else if (name === 'dive' && this.ready('dive', 1)) {
      this.tone(220, { to: 45, length: 2.4, volume: 0.3, shape: 'sine' });
      this.hiss({ freq: 1600, to: 90, length: 2.6, volume: 0.35, type: 'lowpass' });
    } else if (name === 'end' && this.ready('end', 1)) {
      this.tone(49, { to: 65, length: 4, volume: 0.4, shape: 'sine' });
      this.chord([131, 196, 262, 330, 392, 523, 659, 784, 1047, 1319], 0.22, { at: 0.8, length: 2.2, volume: 0.12 });
    }
  }
}
