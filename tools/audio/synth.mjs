// A small software synthesiser: instruments, a room to play them in, and a mixing desk. Plain maths, no samples.
export const RATE = 44100;
const TAU = Math.PI * 2;

let seed = 1;
export const reseed = (value) => { seed = value >>> 0; };
export function random() {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const spread = (amount) => (random() * 2 - 1) * amount;
const hiss = () => random() * 2 - 1;

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'Bb3' or 'F#4' to hertz. */
export function hertz(note) {
  const [, letter, bend, octave] = note.match(/^([A-G])([#b]?)(\d)$/);
  return 440 * 2 ** ((STEPS[letter] + (bend === '#' ? 1 : bend === 'b' ? -1 : 0) + (octave - 4) * 12 - 9) / 12);
}

/* ---------- Building blocks ---------- */

const samples = (seconds) => Math.max(1, Math.round(seconds * RATE));
export const make = (seconds, fn) => {
  const out = new Float32Array(samples(seconds));
  for (let i = 0; i < out.length; i++) out[i] = fn(i / RATE, i);
  return out;
};
/** Rises over `attack`, holds, then falls over `release` once `length` is up. */
const swell = (t, length, attack, release) => {
  const up = t < attack ? Math.sin((t / attack) * Math.PI / 2) : 1;
  const down = t > length ? Math.max(0, 1 - (t - length) / release) ** 2 : 1;
  return up * down;
};

/** A state-variable filter. Call with the input and a cutoff; read low, band or high. */
export function filter(q = 0.7) {
  let a = 0, b = 0, g = 0, last = -1;
  const k = 1 / q;
  const self = { low: 0, band: 0, high: 0, run(x, cutoff) {
    if (cutoff !== last) { g = Math.tan(Math.PI * Math.min(cutoff, RATE * 0.45) / RATE); last = cutoff; }
    const high = (x - (g + k) * a - b) / (1 + g * (g + k));
    const band = g * high + a, low = g * band + b;
    a = g * high + band;
    b = g * band + low;
    self.low = low; self.band = band * k; self.high = high;
    return self;
  } };
  return self;
}

/** A sawtooth without the harsh digital edge. */
function saw(phase, step) {
  let value = 2 * phase - 1;
  if (phase < step) { const t = phase / step; value -= t + t - t * t - 1; }
  else if (phase > 1 - step) { const t = (phase - 1) / step; value -= t * t + t + t + 1; }
  return value;
}

/** Several slightly mistuned players on one note, spread left to right. */
function section(freq, seconds, { players = 5, detune = 0.004, vibrato = 0.003, rate = 5.2, width = 0.8 }) {
  const n = samples(seconds), left = new Float32Array(n), right = new Float32Array(n);
  for (let p = 0; p < players; p++) {
    const tuned = freq * (1 + (players > 1 ? (p / (players - 1) * 2 - 1) * detune : 0) + spread(detune * 0.3));
    const pan = players > 1 ? (((p * 2) % players) / (players - 1) * 2 - 1) * width : 0;
    const l = Math.cos((pan + 1) * Math.PI / 4) / Math.sqrt(players), r = Math.sin((pan + 1) * Math.PI / 4) / Math.sqrt(players);
    const wobble = rate * (1 + spread(0.12)), start = random() * TAU;
    let phase = random();
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const step = tuned * (1 + vibrato * Math.min(1, t * 2.5) * Math.sin(start + TAU * wobble * t)) / RATE;
      phase += step;
      if (phase >= 1) phase -= 1;
      const value = saw(phase, step);
      left[i] += value * l;
      right[i] += value * r;
    }
  }
  return [left, right];
}
/** Runs both sides through `each(x, t, side)`, where `side` keeps that side's filters. */
function shape(sides, filters, each) {
  return sides.map((signal) => {
    const own = filters();
    for (let i = 0; i < signal.length; i++) signal[i] = each(signal[i], i / RATE, own, i);
    return signal;
  });
}

/* ---------- Instruments: (hertz, seconds) => sound ---------- */

export function strings(freq, length, { attack = 0.35, release = 0.6, bright = 5 } = {}) {
  const top = Math.min(6500, freq * bright + 500);
  return shape(section(freq, length + release, { players: 6, detune: 0.0045 }), () => filter(0.6),
    (x, t, f) => f.run(x, top).low * swell(t, length, attack, release) * 0.55);
}

/** Short, dug-in bow strokes. */
export function chop(freq, length, { bright = 9 } = {}) {
  return shape(section(freq, length + 0.12, { players: 5, detune: 0.005, vibrato: 0 }), () => [filter(0.8), filter(0.9)],
    (x, t, [a, b], i) => {
      const rasp = hiss() * 0.25 * Math.exp(-t * 60);
      const cut = 350 + freq * bright * Math.exp(-(i & ~31) / RATE * 9);
      return (a.run(x + rasp, cut).low + b.run(x, 420).band * 0.25) * swell(t, length * 0.6, 0.006, 0.18) * Math.exp(-t * 3) * 0.9;
    });
}

const VOWELS = {
  ah: [[640, 1], [1080, 0.55], [2500, 0.2], [3300, 0.09]],
  oh: [[430, 1], [800, 0.42], [2400, 0.09], [3100, 0.04]],
  oo: [[310, 1], [720, 0.2], [2300, 0.03]],
};
export function choir(freq, length, { vowel = 'oh', attack = 0.5, release = 0.9 } = {}) {
  const parts = VOWELS[vowel];
  return shape(section(freq, length + release, { players: 7, detune: 0.007, vibrato: 0.0055, rate: 4.8, width: 1 }),
    () => ({ mouth: parts.map(() => filter(5)), chest: filter(0.7), air: filter(1.2) }),
    (x, t, f) => {
      let out = f.chest.run(x, Math.max(260, freq * 1.3)).low * 0.45;
      parts.forEach(([at, loud], p) => { out += f.mouth[p].run(x, at).band * loud; });
      out += f.air.run(hiss(), 2600).band * 0.02;
      return out * swell(t, length, attack, release) * 0.6;
    });
}

export function horns(freq, length, { attack = 0.07, release = 0.3, blare = 1 } = {}) {
  return shape(section(freq, length + release, { players: 4, detune: 0.003, vibrato: 0.002, width: 0.5 }), () => [filter(0.8), filter(1.5)],
    (x, t, [a, b], i) => {
      const u = (i & ~31) / RATE, push = swell(u, length, attack * 1.6, release);
      const y = a.run(x, 220 + freq * (1.5 + 4.5 * blare * push) * (1 - 0.3 * Math.min(1, u / Math.max(length, 0.1)))).low;
      return Math.tanh((y + b.run(y, 520).band * 0.3) * 1.5) * swell(t, length, attack, release) * 0.6;
    });
}

/** Organ pipes: steady harmonics with a puff of air at the start. */
export function organ(freq, length, { reeds = 0.4, release = 0.25 } = {}) {
  const stops = [[0.5, 0.55], [1, 1], [2, 0.6], [3, 0.24], [4, 0.36], [6, 0.13], [8, 0.17], [5, 0.12 * reeds], [7, 0.12 * reeds], [9, 0.09 * reeds], [10, 0.07 * reeds]]
    .filter(([k]) => freq * k < 9000);
  const air = [filter(2), filter(2)];
  return [0, 1].map((side) => {
    const tuned = stops.map(([k, loud]) => [TAU * freq * k * (1 + spread(0.0012)), loud, random() * TAU]);
    return make(length + release, (t) => {
      let out = 0;
      for (const [w, loud, from] of tuned) out += Math.sin(from + w * t) * loud;
      out += air[side].run(hiss(), Math.min(6000, freq * 3)).band * (0.5 * Math.exp(-t * 28) + 0.02);
      return out * swell(t, length, 0.035, release) * 0.32;
    });
  });
}

/** A cranked farm fiddle: a buzzing string that breathes as the wheel turns. */
export function gurdy(freq, length, { buzz = 0.5, attack = 0.05, release = 0.2, crank = 2.4 } = {}) {
  const turn = random() * TAU;
  return shape(section(freq, length + release, { players: 2, detune: 0.0018, vibrato: 0.0025, rate: 5.6, width: 0.3 }), () => [filter(3), filter(4), filter(3), filter(0.7)],
    (x, t, [a, b, c, d]) => {
      const wheel = 0.82 + 0.18 * Math.sin(turn + TAU * crank * t);
      const y = d.run(x, Math.min(7000, freq * 9)).low;
      const body = a.run(y, 480).band * 0.8 + b.run(y, 1150).band * 0.6 + c.run(y, 2700).band * 0.55 * buzz + y * 0.22;
      return Math.tanh(body * (1.2 + buzz * Math.exp(-t * 14))) * wheel * swell(t, length, attack, release) * 0.55;
    });
}

/** A cast bell: partials that don't line up, each fading at its own speed. */
export function bell(freq, { ring = 6, strike = 1 } = {}) {
  const partials = [[0.5, 0.5, 1.3], [1, 0.8, 1], [1.19, 0.6, 0.72], [1.5, 0.28, 0.6], [2, 0.75, 0.5], [2.52, 0.3, 0.32], [2.67, 0.24, 0.3], [3.01, 0.3, 0.24], [4.17, 0.2, 0.15], [5.43, 0.14, 0.1], [6.8, 0.09, 0.06]]
    .filter(([k]) => freq * k < 15000);
  return [0, 1].map((side) => {
    const tuned = partials.map(([k, loud, stay]) => [TAU * freq * k * (1 + spread(0.0013)), loud * (k > 2.2 ? strike : 1), 6.9 / (ring * stay), random() * TAU]);
    return make(ring, (t) => {
      let out = 0;
      for (const [w, loud, fade, from] of tuned) { const now = loud * Math.exp(-t * fade); if (now > 1e-5) out += Math.sin(from + w * t) * now; }
      return (out + hiss() * 0.5 * strike * Math.exp(-t * 350)) * Math.min(1, t * 900) * Math.min(1, (ring - t) * 4) * 0.28;
    });
  });
}

/** Harvestlight: a warm, glassy glow. */
export function glow(freq, length, { attack = 0.02, release = 1.4 } = {}) {
  return [0, 1].map(() => {
    const a = TAU * freq * (1 + spread(0.002)), from = random() * TAU;
    return make(length + release, (t) => {
      const shimmer = Math.sin(a * 3.01 * t) * 0.9 * Math.exp(-t * 3.5) + Math.sin(a * 2 * t) * 0.2;
      return (Math.sin(from + a * t + shimmer) + 0.3 * Math.sin(a * 0.5 * t)) * swell(t, length, attack, release) * (0.85 + 0.15 * Math.sin(TAU * 4.3 * t + from)) * 0.4;
    });
  });
}

/** The machines underneath: a low electric throb. */
export function throb(freq, length, { bite = 8 } = {}) {
  return shape(section(freq, length + 0.1, { players: 3, detune: 0.006, vibrato: 0, width: 0.4 }), () => filter(2.2),
    (x, t, f, i) => Math.tanh(f.run(x, 90 + freq * bite * Math.exp(-(i & ~31) / RATE * 11)).low * 1.6) * swell(t, length, 0.004, 0.09) * 0.6);
}

/* ---------- Things that are struck ---------- */

export function drum({ low = 48, drop = 95, length = 1.3, skin = 0.6 } = {}) {
  const slap = filter(0.9), body = filter(3);
  let phase = 0;
  return make(length, (t) => {
    phase += TAU * (low + drop * Math.exp(-t * 26)) / RATE;
    const n = hiss();
    const out = Math.sin(phase) * Math.exp(-t * (4.2 / length)) + slap.run(n, 1300).low * skin * Math.exp(-t * 55) + body.run(n, low * 3.2).band * skin * 0.9 * Math.exp(-t * 13);
    return Math.tanh(out * 1.5) * Math.min(1, t * 1500) * Math.min(1, (length - t) * 20) * 0.75;
  });
}
export function hoof({ pitch = 1, dirt = 0.6 } = {}) {
  const knock = filter(9), hollow = filter(7), gravel = filter(1);
  return make(0.22, (t) => {
    const n = hiss();
    return (knock.run(n * Math.exp(-t * 240), 720 * pitch).band * 7 + hollow.run(n * Math.exp(-t * 200), 330 * pitch).band * 8 + gravel.run(n, 2600).band * dirt * 0.35 * Math.exp(-t * 34) + Math.sin(TAU * 95 * pitch * t) * 0.7 * Math.exp(-t * 32)) * Math.min(1, (0.22 - t) * 30) * 0.6;
  });
}
export function anvil({ pitch = 1, ring = 1.6, hard = 1 } = {}) {
  const partials = [[412, 0.5, 5], [1130, 0.9, 3.2], [1719, 0.6, 3.8], [2614, 0.8, 4.4], [3492, 0.5, 6], [4710, 0.4, 8], [6120, 0.28, 11], [8200, 0.15, 16]];
  return [0, 1].map(() => {
    const tuned = partials.map(([f, loud, fade]) => [TAU * f * pitch * (1 + spread(0.003)), loud, fade * 1.6 / ring, random() * TAU]);
    return make(ring, (t) => {
      let out = hiss() * 1.4 * hard * Math.exp(-t * 260);
      for (const [w, loud, fade, from] of tuned) out += Math.sin(from + w * t) * loud * Math.exp(-t * fade);
      return out * Math.min(1, t * 3000) * Math.min(1, (ring - t) * 8) * 0.22;
    });
  });
}
/** Filtered noise whose colour and loudness follow two curves. */
export function gust(length, cutoff, loud, { q = 1, kind = 'band' } = {}) {
  return [0, 1].map(() => {
    const f = filter(q);
    return make(length, (t, i) => f.run(hiss(), cutoff((i & ~31) / RATE))[kind] * loud(t));
  });
}

/* ---------- The mixing desk ---------- */

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, cos = new Float64Array(half), sin = new Float64Array(half);
    for (let k = 0; k < half; k++) { cos[k] = Math.cos(TAU * k / size); sin[k] = -Math.sin(TAU * k / size); }
    for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
      const a = i + k, b = a + half;
      const x = re[b] * cos[k] - im[b] * sin[k], y = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - x; im[b] = im[a] - y;
      re[a] += x; im[a] += y;
    }
  }
}
function convolve(signal, room) {
  let n = 1;
  while (n < signal.length + room.length) n <<= 1;
  const re = new Float64Array(n), im = new Float64Array(n);
  re.set(signal);
  im.set(room);
  fft(re, im);
  // Both signals are real, so one transform holds the two spectra; multiply them and transform back.
  const outRe = new Float64Array(n), outIm = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const m = (n - k) % n;
    const ar = (re[k] + re[m]) / 2, ai = (im[k] - im[m]) / 2, br = (im[k] + im[m]) / 2, bi = (re[m] - re[k]) / 2;
    outRe[k] = ar * br - ai * bi;
    outIm[k] = -(ar * bi + ai * br);
  }
  fft(outRe, outIm);
  return outRe.map((x) => x / n);
}

/** A stone barn the size of a chapel. */
function barn(seconds) {
  const tone = filter(0.6);
  const room = make(seconds, (t, i) => (t < 0.018 ? 0 : tone.run(hiss(), 700 + 5200 * Math.exp(-(i & ~63) / RATE * 3.2)).low * Math.exp(-t * 6.9 / seconds)));
  let power = 0;
  for (const x of room) power += x * x;
  return room.map((x) => x / Math.sqrt(power));
}

export class Mix {
  /** A looping mix wraps every tail back to its start, so it can repeat without a seam. */
  constructor(seconds, { loop = false, room = 2.8 } = {}) {
    this.size = samples(seconds);
    this.loop = loop;
    this.room = room;
    this.dry = [0, 1].map(() => new Float32Array(this.size));
    this.wet = [0, 1].map(() => new Float32Array(this.size));
  }

  add(sound, at, { gain = 1, pan = 0, send = 0.25 } = {}) {
    const stereo = Array.isArray(sound), from = Math.round(at * RATE);
    const sides = stereo ? sound : [sound, sound];
    const levels = stereo ? [Math.min(1, 1 - pan), Math.min(1, 1 + pan)] : [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];
    sides.forEach((signal, side) => {
      const dry = this.dry[side], wet = this.wet[side], level = gain * levels[side];
      for (let i = 0; i < signal.length; i++) {
        let k = from + i;
        if (this.loop) k = ((k % this.size) + this.size) % this.size;
        else if (k < 0) continue;
        else if (k >= this.size) break;
        dry[k] += signal[i] * level;
        wet[k] += signal[i] * level * send;
      }
    });
    return this;
  }

  /** The finished left and right sides, before their level is set. */
  render() {
    return this.dry.map((dry, side) => {
      const tail = convolve(this.wet[side], barn(this.room)), out = Float32Array.from(dry);
      for (let i = 0; i < tail.length; i++) {
        if (i < this.size) out[i] += tail[i];
        else if (this.loop) out[i % this.size] += tail[i];
        else break;
      }
      // Take out rumble no speaker can play. A loop runs the filter in on its own ending first.
      const rumble = filter(0.7);
      if (this.loop) for (let i = this.size - RATE; i < this.size; i++) rumble.run(out[i], 32);
      for (let i = 0; i < out.length; i++) out[i] = rumble.run(out[i], 32).high;
      // Phone speakers have no bass, so lean the balance towards what they can play.
      const bottom = filter(0.6), top = filter(0.6);
      if (this.loop) for (let i = this.size - RATE; i < this.size; i++) { bottom.run(out[i], 120); top.run(out[i], 1500); }
      for (let i = 0; i < out.length; i++) out[i] += top.run(out[i], 1500).high * 0.9 - bottom.run(out[i], 120).low * 0.45;
      if (!this.loop) { const fade = RATE * 0.6; for (let i = 0; i < fade && i < out.length; i++) out[out.length - 1 - i] *= Math.min(1, i / fade); }
      return out;
    });
  }
}
