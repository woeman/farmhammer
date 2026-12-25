// Every sound is made on the spot, so there is nothing to download.
let ctx = null, out = null, on = true;

export const sound = {
  get on() { return on; },
  set on(value) { on = value; if (out) out.gain.value = on ? 0.5 : 0; },
  /** Browsers only allow sound after a tap, so call this from one. */
  wake() {
    if (!ctx) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      out = ctx.createGain();
      out.gain.value = on ? 0.5 : 0;
      out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  play(name) { if (ctx && on && ctx.state === 'running') SOUNDS[name]?.(ctx.currentTime); },
};

function tone(at, from, to, length, loud, type = 'sine') {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

let hiss = null;
function noise(at, length, loud, low, sharp = 1) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = hiss;
  filter.type = 'bandpass';
  filter.frequency.value = low;
  filter.Q.value = sharp;
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at, Math.random() * 0.5);
  source.stop(at + length + 0.02);
}

const bell = (t, pitch, loud, length) => [1, 2.01, 2.76, 5.4].forEach((k, i) => tone(t, pitch * k, pitch * k * 0.998, length / (1 + i * 0.7), loud / (1 + i * 1.4)));

const SOUNDS = {
  tap: (t) => tone(t, 520, 390, 0.06, 0.12, 'triangle'),
  step: (t) => { noise(t, 0.09, 0.35, 260); noise(t + 0.17, 0.09, 0.28, 220); },
  hit: (t) => { tone(t, 150, 46, 0.22, 0.9); noise(t, 0.14, 0.7, 900); },
  heavy: (t) => { tone(t, 120, 32, 0.42, 1); noise(t, 0.28, 0.9, 500); bell(t, 196, 0.12, 0.8); },
  shot: (t) => { noise(t, 0.2, 1, 1500, 0.5); tone(t, 240, 60, 0.14, 0.6, 'square'); },
  run: (t) => { tone(t, 420, 880, 0.16, 0.2, 'sawtooth'); tone(t + 0.15, 860, 500, 0.22, 0.16, 'sawtooth'); },
  panic: (t) => { tone(t, 300, 170, 0.32, 0.22, 'triangle'); },
  heal: (t) => [523, 659, 784].forEach((f, i) => tone(t + i * 0.08, f, f, 0.4, 0.18)),
  brace: (t) => { bell(t, 130, 0.35, 0.9); noise(t, 0.1, 0.4, 400); },
  build: (t) => [0, 0.11, 0.2].forEach((d) => { noise(t + 0.12 + d, 0.06, 0.8, 1900, 3); tone(t + 0.12 + d, 210, 120, 0.07, 0.4, 'square'); }),
  down: (t) => { tone(t, 220, 60, 0.6, 0.5, 'triangle'); noise(t + 0.35, 0.2, 0.5, 200); },
  dream: (t) => { bell(t, 98, 0.6, 3); [196, 247, 294, 392].forEach((f, i) => tone(t + 0.3 + i * 0.12, f, f * 1.01, 1.9, 0.14)); },
  turn: (t) => bell(t, 262, 0.22, 1.1),
  won: (t) => [262, 330, 392, 523].forEach((f, i) => bell(t + i * 0.17, f, 0.32, 1.7)),
  lost: (t) => [262, 220, 175].forEach((f, i) => bell(t + i * 0.3, f, 0.3, 1.6)),
};
