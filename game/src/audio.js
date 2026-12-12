// Procedural WebAudio sounds: no audio files, no network.
// Every effect is a short oscillator envelope shaped in code.

let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) { enabled = on; }
export function soundEnabled() { return enabled; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.06); },
  select() { tone(880, 0.08, 'triangle', 0.07, 1175); },
  shuffle() { tone(392, 0.06, 'triangle', 0.05, 523); tone(523, 0.06, 'triangle', 0.05, 659, 0.05); },
  card() { tone(520, 0.1, 'triangle', 0.09, 780); },
  hit() { tone(180, 0.16, 'sawtooth', 0.1, 70); tone(90, 0.2, 'sine', 0.14, 45); },
  hurt() { tone(140, 0.22, 'square', 0.07, 80); },
  block() { tone(320, 0.12, 'triangle', 0.1, 240); tone(480, 0.1, 'sine', 0.06, 380, 0.03); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.1); },
  gold() { tone(988, 0.09, 'triangle', 0.08); tone(1319, 0.14, 'triangle', 0.08, null, 0.07); },
  reward() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, null, i * 0.09)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'sine', 0.1, null, i * 0.16)); },
  victory() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.1, null, i * 0.12)); },
  turn() { tone(440, 0.09, 'sine', 0.06, 554); },
};
