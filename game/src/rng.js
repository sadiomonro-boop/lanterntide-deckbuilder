// Seeded randomness: every run is reproducible from its seed string,
// and different seeds produce visibly different maps, draws and rewards.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seedText) {
    this.state = hashSeed(String(seedText)) || 1;
    this.seedText = String(seedText);
  }

  // mulberry32 step: small, fast, good enough for shuffles and map layout.
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(probability) {
    return this.next() < probability;
  }

  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Sample n distinct items without replacement.
  sample(list, n) {
    return this.shuffle(list).slice(0, Math.min(n, list.length));
  }

  // A labelled child stream, so one subsystem's rolls never shift another's.
  fork(label) {
    return new Rng(`${this.seedText}:${label}:${this.int(0, 999999)}`);
  }
}

export function randomSeedText() {
  const words = ['tide', 'lantern', 'harbor', 'kelp', 'moon', 'reef', 'gull', 'foam', 'anchor', 'dusk'];
  const a = words[Math.floor(Math.random() * words.length)];
  const b = words[Math.floor(Math.random() * words.length)];
  return `${a}-${b}-${Math.floor(Math.random() * 9000 + 1000)}`;
}
