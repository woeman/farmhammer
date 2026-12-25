// Everybody's voice: a noise for each word, made on the spot, so that a goose sounds like a goose without anyone recording one.
/** pitch in hertz, `bleat` and `rough` shake it (speed, depth), `mouth` is the two notes the mouth lets through, `long` is a word's length in seconds. */
const VOICES = {
  boxer: { pitch: 84, wave: 'sawtooth', mouth: [380, 900], long: 0.17, level: 1.2 },
  tallow: { pitch: 285, wave: 'sawtooth', mouth: [620, 1500], bleat: [11, 0.4], long: 0.12 },
  nettle: { pitch: 225, wave: 'sawtooth', mouth: [820, 2100], bleat: [19, 0.6], long: 0.1 },
  quill: { pitch: 370, wave: 'square', mouth: [980, 1900], long: 0.095, level: 0.75 },
  gilt: { pitch: 175, wave: 'sawtooth', mouth: [520, 1300], long: 0.13 },
  pockets: { pitch: 560, wave: 'triangle', mouth: [1300, 2700], long: 0.07 },
  clarion: { pitch: 330, wave: 'sawtooth', mouth: [900, 2300], long: 0.14 },
  marrow: { pitch: 96, wave: 'sawtooth', mouth: [300, 720], long: 0.24, level: 1.2 },
  major: { pitch: 98, wave: 'sawtooth', mouth: [420, 980], bleat: [6, 0.18], long: 0.16 },
  thrale: { pitch: 205, wave: 'square', mouth: [600, 1500], bleat: [9, 0.2], long: 0.12, level: 0.8 },
  hasp: { pitch: 440, wave: 'triangle', mouth: [1100, 2400], long: 0.08 },
  foreman: { pitch: 118, wave: 'square', mouth: [440, 1050], long: 0.12, level: 0.75 },
  thimble: { pitch: 150, wave: 'sawtooth', mouth: [480, 1200], long: 0.12 },
  slate: { pitch: 238, wave: 'triangle', mouth: [700, 1900], long: 0.1 },
  surveyor: { pitch: 205, wave: 'triangle', mouth: [640, 1700], long: 0.09 },
  penny: { pitch: 215, wave: 'triangle', mouth: [600, 1550], long: 0.1, level: 0.9 },
  trustee: { pitch: 138, wave: 'sawtooth', mouth: [500, 1150], long: 0.13 },
  tattle: { pitch: 470, wave: 'sawtooth', mouth: [1100, 2600], long: 0.08, level: 0.8 },
  deacon: { pitch: 122, wave: 'sawtooth', mouth: [460, 1100], bleat: [7, 0.3], long: 0.17 },
  damson: { pitch: 128, wave: 'sawtooth', mouth: [430, 980], long: 0.16 },
  hand: { pitch: 162, wave: 'square', mouth: [560, 1250], long: 0.1, level: 0.7 },
};
const WAYS = { shout: [1.3, 1.9, 1.35], whisper: [1.12, 0.4, 0.8], soft: [0.94, 0.65, 1.15], say: [1, 1, 1] }; // Pitch, loudness, length.

let hiss = null;
function noise(ctx) {
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}

/** One word, or one long noise when `stretch` is over 1. */
export function utter(ctx, out, kind, how = 'say', { stretch = 1, lift = 0 } = {}) {
  const voice = VOICES[kind] ?? VOICES.hand, [high, loud, slow] = WAYS[how] ?? WAYS.say;
  const now = ctx.currentTime + 0.01, long = voice.long * slow * stretch, level = 0.3 * loud * (voice.level ?? 1);
  const pitch = voice.pitch * high * (1 + lift + (Math.random() - 0.5) * 0.2);
  const shape = ctx.createGain();
  shape.gain.setValueAtTime(0, now);
  shape.gain.linearRampToValueAtTime(level, now + 0.015);
  shape.gain.setValueAtTime(level, now + long * 0.6);
  shape.gain.linearRampToValueAtTime(0, now + long);
  shape.connect(out);
  const from = how === 'whisper' ? ctx.createBufferSource() : ctx.createOscillator();
  if (how === 'whisper') { from.buffer = noise(ctx); from.loop = true; } else {
    from.type = voice.wave;
    from.frequency.setValueAtTime(pitch * 0.94, now);
    from.frequency.linearRampToValueAtTime(pitch * 1.07, now + long * 0.35);
    from.frequency.linearRampToValueAtTime(pitch * 0.86, now + long);
  }
  for (const [i, note] of voice.mouth.entries()) {
    const mouth = ctx.createBiquadFilter(), part = ctx.createGain();
    mouth.type = 'bandpass';
    mouth.Q.value = 4;
    mouth.frequency.setValueAtTime(note * 0.75, now);
    mouth.frequency.linearRampToValueAtTime(note * (1 + Math.random() * 0.25), now + long * 0.4);
    part.gain.value = (i ? 0.7 : 1.3) * (how === 'whisper' ? 2.2 : 1);
    from.connect(mouth).connect(part).connect(shape);
  }
  if (voice.bleat && how !== 'whisper') {
    const shake = ctx.createOscillator(), depth = ctx.createGain();
    shake.frequency.value = voice.bleat[0];
    depth.gain.value = level * voice.bleat[1];
    shake.connect(depth).connect(shape.gain);
    shake.start(now); shake.stop(now + long * 0.9);
  }
  from.start(now, ...(how === 'whisper' ? [Math.random() * 0.4] : []));
  from.stop(now + long + 0.02);
}

/** Somebody eating paper. */
export function munch(ctx, out) {
  for (let i = 0; i < 3; i++) {
    const now = ctx.currentTime + 0.01 + i * 0.05 + Math.random() * 0.015, from = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), shape = ctx.createGain();
    from.buffer = noise(ctx);
    tone.type = 'bandpass'; tone.frequency.value = 1700 + Math.random() * 1500; tone.Q.value = 1.2;
    shape.gain.setValueAtTime(0.32, now);
    shape.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    from.connect(tone).connect(shape).connect(out);
    from.start(now, Math.random() * 0.4); from.stop(now + 0.06);
  }
}
