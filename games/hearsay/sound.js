// Hearsay: small synthesised sounds of pen, pencil, page and stamp.
class Sound {
  constructor() { this.on = true; this.ctx = null; }
  // Browsers only allow sound after the player has done something, so this is called on the first tap or key.
  wake() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    if (!this.ctx) {
      this.ctx = new Context();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.3;
      this.out.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate / 2, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  fade(node, at, loud, long) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    node.connect(gain).connect(this.out);
    node.start(at);
    node.stop(at + long + 0.02);
  }
  tone(freq, after, long, loud, type = 'triangle') {
    const at = this.ctx.currentTime + after;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    this.fade(osc, at, loud, long);
    return osc;
  }
  scratch(after, long, loud, freq) {
    const at = this.ctx.currentTime + after;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(at);
    src.stop(at + long);
  }
  play(what) {
    if (!this.on || !this.ctx) return;
    const thump = after => { this.tone(95, after, 0.22, 0.9, 'sine'); this.scratch(after, 0.06, 0.5, 700); };
    ({
      pick: () => this.scratch(0, 0.04, 0.35, 1800),
      honest: () => { this.scratch(0, 0.05, 0.6, 2600); this.scratch(0.06, 0.1, 0.6, 3200); },
      liar: () => { this.scratch(0, 0.07, 0.7, 2200); this.scratch(0.1, 0.07, 0.7, 2000); },
      clear: () => this.scratch(0, 0.16, 0.35, 900),
      page: () => { this.scratch(0, 0.22, 0.5, 1400); this.scratch(0.12, 0.2, 0.3, 2600); },
      hint: () => { this.tone(523, 0, 0.25, 0.3); this.tone(659, 0.1, 0.35, 0.3); },
      wrong: () => { this.tone(196, 0, 0.3, 0.5); this.tone(156, 0.18, 0.5, 0.5); },
      right: () => { thump(0); [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.25 + i * 0.12, 0.5, 0.35)); },
    })[what]?.();
  }
}
