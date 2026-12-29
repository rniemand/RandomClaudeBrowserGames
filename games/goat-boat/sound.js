// The game's sounds, all synthesised, and the voice that reads words out.

class Sounds extends Synth {
  play(name) {
    if (!this.ready(name, 0.05)) return;
    if (name === 'pick') this.tone(520, { to: 640, length: 0.05, volume: 0.1 });
    else if (name === 'spell') {
      this.tone(300, { to: 1300, length: 0.22, volume: 0.1, shape: 'sine' });
      this.chord([784, 988, 1175, 1568], 0.05, { at: 0.14, length: 0.16, volume: 0.08 });
    } else if (name === 'new') this.chord([659, 784, 1047], 0.08, { at: 0.4, length: 0.18, volume: 0.1 });
    else if (name === 'fizz') {
      this.hiss({ freq: 900, length: 0.28, volume: 0.25 });
      this.tone(240, { to: 110, length: 0.25, volume: 0.1 });
    } else if (name === 'back') this.tone(560, { to: 300, length: 0.1, volume: 0.1 });
    else if (name === 'no') this.chord([311, 262], 0.14, { length: 0.18, volume: 0.12 });
    else if (name === 'yes') this.chord([523, 659, 784, 1047, 784, 1047], 0.1, { length: 0.2, volume: 0.12 });
  }
}
// Only voices on the device itself, so that nothing is sent anywhere.
const canSpeak = 'speechSynthesis' in window;
function sayAloud(text) {
  if (!canSpeak) return;
  const voices = speechSynthesis.getVoices().filter(v => v.localService && v.lang.startsWith('en'));
  if (!voices.length) return;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.voice = voices.find(v => v.default) ?? voices[0];
  words.lang = words.voice.lang;
  words.rate = 0.9;
  speechSynthesis.speak(words);
}
if (canSpeak) speechSynthesis.getVoices(); // Asks some browsers to load them.
