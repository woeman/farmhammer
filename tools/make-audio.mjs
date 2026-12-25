// Renders all music and sound effects into assets/audio, and writes src/ui/audio-list.js to match.
// Needs ffmpeg with libmp3lame. Run: node tools/make-audio.mjs [name ...]   (no names means everything)
import { spawnSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { EFFECTS, renderEffect } from './audio/effects.mjs';
import { SCORES } from './audio/music.mjs';
import { RATE, reseed } from './audio/synth.mjs';

const root = new URL('../', import.meta.url).pathname;
const folder = `${root}assets/audio/`;
const LEAD = 0.1;    // Loops start this far in, past any silence the MP3 format adds.
const GAP = 0.12;    // Silence between effects, for the same reason.
mkdirSync(folder, { recursive: true });

function wav([left, right]) {
  const data = Buffer.alloc(44 + left.length * 8);
  data.write('RIFF', 0); data.writeUInt32LE(36 + left.length * 8, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(3, 20); data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 8, 28); data.writeUInt16LE(8, 32); data.writeUInt16LE(32, 34);
  data.write('data', 36); data.writeUInt32LE(left.length * 8, 40);
  for (let i = 0; i < left.length; i++) { data.writeFloatLE(left[i], 44 + i * 8); data.writeFloatLE(right[i], 48 + i * 8); }
  return data;
}
function ffmpeg(input, args) {
  const { status, stderr } = spawnSync('ffmpeg', ['-hide_banner', '-y', '-i', '-', ...args], { input, maxBuffer: 1 << 28 });
  if (status) throw new Error(`ffmpeg failed: ${stderr}`);
  return String(stderr);
}
const loudness = (sides) => Number(ffmpeg(wav(sides), ['-af', 'ebur128', '-f', 'null', '-']).match(/Integrated loudness:\s+I:\s+(-?[\d.]+)/)[1]);
/** Turns it up and rounds off the peaks, so nothing clips. */
const level = (sides, gain) => sides.map((side) => side.map((x) => {
  const y = Math.abs(x * gain), knee = 0.55, top = 0.86;
  return Math.sign(x) * (y < knee ? y : knee + (top - knee) * Math.tanh((y - knee) / (top - knee)));
}));
const peak = (sides) => sides.reduce((most, side) => side.reduce((m, x) => Math.max(m, Math.abs(x)), most), 0);
const encode = (name, sides, rate) => ffmpeg(wav(sides), ['-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', `${folder}${name}.mp3`]);

function makeTrack(name) {
  const { score, loud, length } = SCORES[name];
  reseed(7);
  const mix = score();
  let sides = mix.render();
  // Twice, because rounding the peaks takes a little loudness away.
  let gain = 10 ** ((loud - loudness(sides)) / 20);
  gain *= 10 ** ((loud - loudness(level(sides, gain))) / 20);
  sides = level(sides, gain);
  const seconds = Number((mix.size / RATE).toFixed(5));
  if (mix.loop) {
    // A little of the end goes before the start, and of the start after the end.
    const pad = Math.round(LEAD * RATE);
    sides = sides.map((side) => Float32Array.from({ length: side.length + pad * 3 }, (_, i) => side[(i - pad + side.length) % side.length]));
  }
  encode(name, sides, '96k');
  report(name, seconds, loudness(sides), peak(sides));
  return mix.loop ? { loop: [LEAD, LEAD + seconds] } : { length: Number((length ?? seconds).toFixed(5)) };
}

function makeEffects() {
  const parts = [], list = {};
  let at = GAP;
  for (const [name, recipe] of Object.entries(EFFECTS)) {
    reseed(11);
    const sides = renderEffect(recipe);
    parts.push([at, level(sides, recipe[1] / peak(sides))]);
    list[name] = [Number(at.toFixed(3)), recipe[0]];
    at += recipe[0] + GAP;
  }
  const sheet = [0, 1].map((side) => {
    const out = new Float32Array(Math.ceil(at * RATE));
    for (const [from, sides] of parts) out.set(sides[side], Math.round(from * RATE));
    return out;
  });
  encode('effects', sheet, '96k');
  report('effects', at, loudness(sheet), peak(sheet));
  return list;
}

const report = (name, seconds, loud, most) => console.log(`${name}: ${seconds.toFixed(1)} s, ${loud} LUFS, peak ${most.toFixed(2)}, ${Math.round(statSync(`${folder}${name}.mp3`).size / 1024)} KB`);
const makeOne = (name) => (name === 'effects' ? makeEffects() : makeTrack(name));

if (!isMainThread) parentPort.postMessage(makeOne(workerData));
else {
  const file = `${root}src/ui/audio-list.js`, names = [...Object.keys(SCORES), 'effects'];
  let old = { tracks: {}, effects: {} };
  try { old = JSON.parse(readFileSync(file, 'utf8').match(/= (\{[\s\S]*\});/)[1]); } catch { /* The first run. */ }
  const wanted = process.argv.length > 2 ? process.argv.slice(2) : names, made = {}, waiting = [...wanted];
  // Three at a time.
  await Promise.all([0, 1, 2].map(async () => {
    while (waiting.length) {
      const name = waiting.shift();
      made[name] = await new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: name }).on('message', done).on('error', fail));
    }
  }));
  const tracks = Object.fromEntries(Object.keys(SCORES).map((name) => [name, made[name] ?? old.tracks[name]]));
  const lines = (group) => Object.entries(group).map(([name, value]) => `    "${name}": ${JSON.stringify(value)}`).join(',\n');
  writeFileSync(file, `// Written by tools/make-audio.mjs. Times are in seconds.\nexport const AUDIO = {\n  "tracks": {\n${lines(tracks)}\n  },\n  "effects": {\n${lines(made.effects ?? old.effects)}\n  }\n};\n`);
}
