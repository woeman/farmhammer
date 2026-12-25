// Cuts the farmers' recorded taunts into one small MP3 per voice in assets/audio/voices, and writes src/ui/voice-list.js to match.
// The recordings are too big to keep here. Needs ffmpeg with libmp3lame and rubberband.
// Run: node tools/make-voices.mjs <folder of recordings> [voice ...]   (no names means everything)
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';

const RATE = 44100, GAP = 0.15, LOUD = -17, TOP = 0.84;
/** For each voice: its recording, anything done to it, and where each line starts and ends in seconds. The words are in src/missions/taunts.js. */
const VOICES = {
  // The same speaker is somebody else in another game, so the Foreman is made bigger and deeper all through.
  yorkshire: { from: 'foreman', filter: 'rubberband=pitch=0.9:formant=shifted:pitchq=quality,highpass=f=80', cuts: { gravy: [0, 2.83], bap: [3.48, 5.45], field: [6.12, 8.47], oats: [9.18, 11.47], graft: [12.14, 14.38], nan: [15.05, 18.28], book: [18.94, 22.03], hour: [22.69, 25.22], supervise: [25.89, 28.84] } },
  dales: { from: 'gateman-2', cuts: { shut: [0, 2.14], job: [3.15, 6.84], nil: [7.78, 11.2], paint: [12.09, 14.3], hurdle: [15.39, 18.37], stand: [19.33, 22.11], open: [23.04, 26.7] } },
  cornish: { from: 'fowler-2', cuts: { still: [0, 3.29], pasty: [4.23, 6.63], proper: [7.65, 10.18], jam: [11.3, 15.92], seagulls: [17.15, 20.06], mind: [20.88, 22.13], dreckly: [22.83, 25.96], home: [26.92, 30.49] } },
  scouse: { from: 'scouse', cuts: { chip: [0, 2.77], fours: [3.77, 6.67], mam: [7.5, 10.16], coat: [10.8, 12.47], itch: [13.18, 15.79], livestock: [16.46, 19.38], butties: [20.14, 22.28] } },
  geordie: { from: 'geordie', cuts: { breakfasts: [0, 3.13], bedtime: [3.83, 6.57], news: [7.55, 11.41], spade: [12.33, 14.77], hen: [15.46, 17.97], tea: [18.91, 21.71], engines: [22.71, 25.23] } },
  cockney: { from: 'cockney', cuts: { pound: [0, 3.08], open: [3.87, 5.91], refunds: [6.59, 8.83], whiskers: [9.56, 11.52], pigeon: [12.21, 14.92], bus: [15.8, 19.13], guv: [20, 23] } },
  scots: { from: 'scots', cuts: { numpties: [0, 2.44], haggis: [2.87, 5.42], sideways: [9.57, 12.09], knee: [16.12, 18.39], weather: [19.22, 21.63], rain: [22.53, 25.75], mammy: [26.52, 29.24] } },
  welsh: { from: 'welsh', cuts: { hiding: [0, 2.92], hairy: [3.6, 5.87], note: [6.44, 10.03], singing: [10.58, 12.78], mam: [13.3, 15.96], tidy: [16.49, 19.51], choir: [20.06, 22.4] } },
  brummie: { from: 'brummie-1', cuts: { over: [0, 2.13], break: [3.41, 6.58], one: [8.11, 11.33], typical: [12.75, 15.49], ironed: [16.88, 19.93], postman: [21.15, 23.51], tara: [24.89, 29.9] } },
};

const root = new URL('../', import.meta.url).pathname, folder = `${root}assets/audio/voices/`;
const [recordings, ...names] = process.argv.slice(2);
if (!recordings) throw new Error('Say where the recordings are.');
mkdirSync(folder, { recursive: true });

function ffmpeg(args, input) {
  const { status, stdout, stderr } = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { input, maxBuffer: 1 << 28 });
  if (status) throw new Error(`ffmpeg failed: ${stderr}`);
  return { stdout, said: String(stderr) };
}
const raw = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1'];
const samples = (buffer) => new Float32Array(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length));
/** One line: cut out, long pauses shortened, and as loud as all the others. */
function line(from, [start, end], filter) {
  const pad = 0.06, first = Math.max(0, start - pad);
  const { stdout } = ffmpeg(['-ss', String(first), '-t', String(end + pad - first), '-i', `${recordings}/${from}.mp3`,
    '-af', [filter, 'silenceremove=stop_periods=-1:stop_duration=0.32:stop_threshold=-42dB', 'afade=t=in:d=0.015'].filter(Boolean).join(','), ...raw, '-']);
  const loud = Number(ffmpeg([...raw, '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], stdout).said.match(/Integrated loudness:\s+I:\s+(-?[\d.]+)/)[1]);
  const gain = 10 ** ((LOUD - loud) / 20), knee = 0.5;
  const out = samples(stdout).map((x) => { const y = Math.abs(x * gain); return Math.sign(x) * (y < knee ? y : knee + (TOP - knee) * Math.tanh((y - knee) / (TOP - knee))); });
  const tail = Math.round(0.04 * RATE);
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail;
  return out;
}

const list = names.length ? { ...(await import('../src/ui/voice-list.js')).VOICE_CUTS } : {};
for (const [voice, { from, filter, cuts }] of Object.entries(VOICES)) {
  if (names.length && !names.includes(voice)) continue;
  const parts = [];
  let at = GAP;
  parts.push(new Float32Array(Math.round(GAP * RATE)));
  list[voice] = {};
  for (const [id, cut] of Object.entries(cuts)) {
    const said = line(from, cut, filter), length = said.length / RATE;
    list[voice][id] = [Number(at.toFixed(3)), Number(length.toFixed(3))];
    parts.push(said, new Float32Array(Math.round(GAP * RATE)));
    at += length + GAP;
  }
  const file = `${folder}${voice}.mp3`;
  ffmpeg([...raw, '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', file], Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength))));
  console.log(voice, `${at.toFixed(1)} s`, `${Math.round(statSync(file).size / 1024)} KB`);
}

const body = Object.entries(list).map(([voice, cuts]) => `  ${voice}: { ${Object.entries(cuts).map(([id, [start, length]]) => `${id}: [${start}, ${length}]`).join(', ')} },`).join('\n');
writeFileSync(`${root}src/ui/voice-list.js`, `// Made by tools/make-voices.mjs. For each voice in assets/audio/voices: where each line starts, and how long it lasts, in seconds.\nexport const VOICE_CUTS = {\n${body}\n};\n`);
