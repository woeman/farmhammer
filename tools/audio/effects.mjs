// The sound effects. Each one is rendered alone, then packed into a single file.
import { footfall } from './music.mjs';
import { Mix, anvil, bell, choir, chop, drum, glow, gurdy, gust, hertz, hoof, horns, make, organ, random, strings, throb } from './synth.mjs';

const TAU = Math.PI * 2;
const dry = { send: 0.06 };
const wood = (pitch = 1) => make(0.12, (t) => (Math.sin(TAU * 620 * pitch * t) * Math.exp(-t * 70) + 0.5 * Math.sin(TAU * 1480 * pitch * t) * Math.exp(-t * 110)) * Math.min(1, t * 2500));
const thud = (low = 70) => drum({ low, drop: 90, length: 0.45, skin: 0.9 });
const crunch = (length = 0.2, at = 900) => gust(length, () => at, (t) => Math.exp(-t * 18 / (length * 5)), { q: 0.7 });
const clank = (pitch, ring = 0.5) => anvil({ pitch, ring });

/** name: [seconds, peak level, recipe] */
export const EFFECTS = {
  // The squad and the yard
  tap: [0.15, 0.3, (m) => m.add(wood(), 0, { gain: 0.6, ...dry })],
  step: [0.6, 0.4, (m) => { [0, 0.16, 0.34].forEach((t, i) => m.add(hoof({ pitch: 0.9 + 0.12 * (i % 2), dirt: 1.2 }), t, { gain: 0.8 - i * 0.1, pan: i * 0.2 - 0.2, ...dry })); }],
  hit: [0.7, 0.75, (m) => { m.add(thud(62), 0, { gain: 0.9, send: 0.1 }).add(crunch(0.22, 1100), 0, { gain: 0.7, send: 0.12 }).add(wood(0.55), 0.004, { gain: 0.5, ...dry }); }],
  heavy: [1.8, 0.95, (m) => { m.add(gust(0.14, (t) => 500 + 5000 * t, (t) => 0.5 * (t / 0.14) ** 2), 0, { gain: 0.5, ...dry }).add(drum({ low: 40, drop: 120, length: 1.1, skin: 1 }), 0.13, { gain: 1.1, send: 0.25 }).add(clank(0.62, 1.5), 0.13, { gain: 0.6, send: 0.3 }).add(crunch(0.4, 700), 0.14, { gain: 0.8, send: 0.2 }); }],
  shot: [0.9, 0.75, (m) => { m.add(thud(105), 0, { gain: 0.6, send: 0.15 }).add(gust(0.35, (t) => 5200 - 9000 * t, (t) => Math.exp(-t * 24), { q: 0.6 }), 0, { gain: 0.9, send: 0.25 }).add(clank(1.5, 0.4), 0.05, { gain: 0.3, send: 0.3 }); }],
  run: [1.3, 0.5, (m) => { // Tools dropped, then boots, getting further away.
    [[0, 1.3], [0.09, 1.75], [0.2, 1.05]].forEach(([t, p]) => m.add(clank(p, 0.35), t, { gain: 0.4, send: 0.2 }));
    for (let i = 0; i < 8; i++) m.add(hoof({ pitch: 1.5, dirt: 1.6 }), 0.2 + i * 0.115, { gain: 0.75 * 0.8 ** i, pan: i * 0.09, send: 0.05 + i * 0.05 });
  }],
  panic: [0.9, 0.45, (m) => { m.add(gust(0.5, (t) => 1100 + 1500 * Math.sin(t * 6), (t) => 0.7 * Math.sin(Math.min(1, t / 0.5) * Math.PI) ** 2, { q: 2 }), 0, { gain: 0.6, send: 0.2 }); [0, 0.09, 0.18, 0.27, 0.36].forEach((t, i) => m.add(chop(hertz(i % 2 ? 'Eb4' : 'D4'), 0.08), t, { gain: 0.6, send: 0.25 })); }],
  heal: [2, 0.45, (m) => { ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => m.add(glow(hertz(n), 0.15, { release: 1.2 }), i * 0.075, { gain: 0.4, pan: i * 0.3 - 0.45, send: 0.5 })); m.add(choir(hertz('D4'), 0.5, { vowel: 'oo', attack: 0.2, release: 0.8 }), 0, { gain: 0.4, send: 0.5 }); }],
  brace: [1.3, 0.65, (m) => { [[0, 0.55], [0.1, 0.72], [0.19, 0.5]].forEach(([t, p]) => m.add(clank(p, 0.7), t, { gain: 0.5, send: 0.2 }).add(thud(80), t, { gain: 0.4, ...dry })); m.add(organ(hertz('D2'), 0.6, { reeds: 1.5 }), 0.18, { gain: 0.5, send: 0.3 }); }],
  build: [1.1, 0.6, (m) => { [0, 0.21, 0.4].forEach((t, i) => m.add(wood(0.5 + i * 0.05), t, { gain: 0.9, send: 0.15 }).add(clank(1.25 + i * 0.1, 0.25), t, { gain: 0.35, send: 0.2 }).add(thud(95), t, { gain: 0.4, ...dry })); }],
  down: [1.8, 0.6, (m) => { m.add(strings(hertz('D3'), 0.5, { attack: 0.03, release: 0.7 }), 0, { gain: 0.6, send: 0.3 }).add(strings(hertz('Eb3'), 0.35, { attack: 0.03, release: 0.6 }), 0, { gain: 0.45, send: 0.3 }).add(thud(48), 0.28, { gain: 1, send: 0.2 }).add(crunch(0.35, 500), 0.29, { gain: 0.7, ...dry }).add(clank(0.5, 0.6), 0.33, { gain: 0.3, send: 0.2 }); }],
  dream: [5, 0.8, (m) => {
    m.add(bell(hertz('D3'), { ring: 4.8 }), 0, { gain: 0.7, send: 0.6 });
    ['D3', 'A3', 'D4', 'F4'].forEach((n) => m.add(choir(hertz(n), 2.2, { vowel: 'ah', attack: 0.9, release: 1.6 }), 0.1, { gain: 0.4, send: 0.6 }));
    ['A5', 'F5', 'D5', 'E5', 'C5', 'A4'].forEach((n, i) => m.add(glow(hertz(n), 0.2, { release: 1.5 }), 0.5 + i * 0.2, { gain: 0.22, pan: i % 2 ? 0.6 : -0.6, send: 0.8 }));
    m.add(drum({ low: 38, length: 1.8, skin: 0.4 }), 0, { gain: 0.8, send: 0.4 });
  }],
  turn: [1.8, 0.35, (m) => { m.add(bell(hertz('D4'), { ring: 1.8, strike: 0.5 }), 0, { gain: 0.7, send: 0.35 }).add(drum({ low: 60, length: 0.5, skin: 0.3 }), 0, { gain: 0.3, send: 0.2 }); }],
  // Boxer's war machine
  toll: [5.5, 0.95, (m) => { m.add(bell(hertz('D2'), { ring: 5.4 }), 0, { gain: 1, send: 0.6 }).add(bell(hertz('D3'), { ring: 4.5, strike: 1 }), 0, { gain: 0.9, send: 0.6 }).add(bell(hertz('D4'), { ring: 3 }), 0, { gain: 0.3, send: 0.6 }).add(drum({ low: 36, length: 1.8 }), 0, { gain: 0.6, send: 0.4 }); }],
  stomp: [1.8, 0.95, (m) => footfall(m, 0, { gain: 1 })],
  furrow: [3, 0.9, (m) => { // The share going through ground and walls.
    m.add(gust(2.4, (t) => 130 + 60 * Math.sin(t * 9), (t) => 1.8 * Math.min(1, t * 6) * Math.min(1, (2.4 - t) * 2), { q: 0.8, kind: 'low' }), 0, { gain: 0.8, send: 0.15 });
    m.add(gust(2.2, (t) => 1500 + 500 * Math.sin(t * 21), (t) => 0.35 * Math.min(1, t * 4) * Math.min(1, (2.2 - t) * 2) * (0.6 + 0.4 * Math.sin(t * 47)), { q: 4 }), 0.05, { gain: 0.6, send: 0.25 });
    for (let i = 0; i < 9; i++) m.add(i % 3 ? wood(0.3 + random() * 0.3) : thud(60 + random() * 30), 0.15 + i * 0.22 + random() * 0.08, { gain: 0.8, pan: random() - 0.5, send: 0.2 });
    m.add(throb(hertz('D2'), 2.2, { bite: 14 }), 0, { gain: 0.5, ...dry });
  }],
  thresh: [2, 0.85, (m) => { for (let i = 0; i < 16; i++) { const t = 1.6 * (i / 16) ** 0.85; m.add(gust(0.12, () => 1500 + 2200 * (i / 16), (u) => Math.exp(-u * 30)), t, { gain: 0.9, pan: i % 2 ? 0.4 : -0.4, send: 0.15 }).add(clank(0.9 + 0.03 * i, 0.14), t, { gain: 0.3, send: 0.15 }).add(thud(75), t, { gain: i % 2 ? 0.25 : 0.5, ...dry }); } }],
  stand: [2.2, 0.75, (m) => { m.add(gust(1.5, (t) => 3800 - 1900 * t, (t) => 0.7 * Math.min(1, t * 30) * Math.exp(-t * 2.6), { q: 0.6 }), 0.1, { gain: 0.7, send: 0.25 }).add(clank(0.38, 1.6), 0, { gain: 0.6, send: 0.3 }).add(thud(42), 0, { gain: 0.9, send: 0.2 }); }],
  choke: [2.6, 0.75, (m) => { [0, 0.24, 0.62, 1.15].forEach((t, i) => m.add(thud(52 - i * 4), t, { gain: 0.9 - i * 0.15, send: 0.2 }).add(gust(0.4, () => 900 - i * 150, (u) => Math.exp(-u * 13)), t, { gain: 0.9 - i * 0.15, send: 0.2 })); m.add(horns(hertz('Eb2'), 0.5, { release: 1.3, blare: 0.6 }), 1.1, { gain: 0.5, send: 0.3 }); m.add(gust(1.4, (t) => 3000 - 1700 * t, (t) => 0.4 * Math.exp(-t * 2.8)), 1.15, { gain: 0.6, send: 0.3 }); }],
  chain: [1.2, 0.6, (m) => { for (let i = 0; i < 9; i++) m.add(clank(1.5 + random() * 0.9, 0.22), i * 0.055 + random() * 0.02, { gain: 0.35, pan: i * 0.1 - 0.4, send: 0.12 }); m.add(clank(0.8, 0.6), 0.55, { gain: 0.6, send: 0.25 }).add(thud(85), 0.55, { gain: 0.5, ...dry }); }],
  // Blows
  whoosh: [0.35, 0.3, (m) => m.add(gust(0.3, (t) => 500 + 2600 * Math.sin(Math.min(1, t / 0.24) * Math.PI) ** 2, (t) => Math.sin(Math.min(1, t / 0.28) * Math.PI) ** 2, { q: 1.4 }), 0, { gain: 0.9, ...dry })],
  crash: [2.4, 0.95, (m) => { m.add(drum({ low: 33, drop: 140, length: 1.9, skin: 1 }), 0, { gain: 1.2, send: 0.35 }).add(crunch(0.6, 520), 0, { gain: 1, send: 0.3 }).add(clank(0.42, 1.9), 0.01, { gain: 0.6, send: 0.4 }).add(bell(hertz('D3'), { ring: 2.2, strike: 0.8 }), 0.02, { gain: 0.35, send: 0.5 }); for (let i = 0; i < 7; i++) m.add(wood(0.4 + random() * 0.6), 0.12 + i * 0.07 + random() * 0.05, { gain: 0.45 * 0.85 ** i, pan: random() - 0.5, send: 0.2 }); }],
  // The coming of the iron: see src/scene/films
  tear: [6.5, 0.9, (m) => { // A crack running down the sky, and then all of it giving way.
    m.add(gust(3, (t) => 2600 + 2400 * Math.sin(t * 31) * Math.sin(t * 7), (t) => 0.7 * Math.min(1, t * 2) * Math.exp(-((t - 1.6) ** 2)), { q: 5 }), 0, { gain: 0.5, send: 0.5 });
    for (let i = 0; i < 26; i++) { const t = 2.6 * (i / 26) ** 0.7; m.add(crunch(0.08 + random() * 0.12, 1400 + random() * 2600), t, { gain: 0.3 + 0.6 * (i / 26), pan: random() * 1.2 - 0.6, send: 0.4 }); }
    m.add(drum({ low: 28, drop: 150, length: 3, skin: 0.7 }), 2.7, { gain: 1.3, send: 0.5 }).add(clank(0.3, 3), 2.7, { gain: 0.5, send: 0.7 });
    ['D2', 'A2', 'D3', 'F3', 'A3'].forEach((n, i) => m.add(choir(hertz(n), 2.2, { vowel: 'ah', attack: 0.7, release: 1.3 }), 2.6, { gain: 0.42, pan: i * 0.3 - 0.6, send: 0.7 }));
    m.add(organ(hertz('D2'), 2.2, { reeds: 2, release: 1.3 }), 2.7, { gain: 0.6, send: 0.6 });
  }],
  fallen: [4.5, 0.97, (m) => { m.add(drum({ low: 26, drop: 170, length: 3.6, skin: 1 }), 0, { gain: 1.4, send: 0.4 }).add(crunch(1.1, 420), 0, { gain: 1.1, send: 0.4 }).add(clank(0.26, 3.6), 0.02, { gain: 0.8, send: 0.7 }).add(bell(hertz('D2'), { ring: 4 }), 0.03, { gain: 0.6, send: 0.7 }); for (let i = 0; i < 12; i++) m.add(thud(60 + random() * 60), 0.5 + random() * 1.4, { gain: 0.3 * random() + 0.1, pan: random() - 0.5, send: 0.2 }); }],
  unfold: [4, 0.75, (m) => { m.add(gust(1.8, (t) => 4200 - 1500 * t, (t) => 0.7 * Math.min(1, t * 20) * Math.exp(-t * 2.2), { q: 0.7 }), 0, { gain: 0.6, send: 0.35 }); for (let i = 0; i < 6; i++) m.add(clank(0.6 + i * 0.09, 0.9), 0.75 + i * 0.23, { gain: 0.45, pan: i * 0.24 - 0.6, send: 0.45 }); m.add(choir(hertz('D3'), 1.6, { vowel: 'oo', attack: 0.8, release: 1.4 }), 0.9, { gain: 0.5, send: 0.7 }).add(choir(hertz('A3'), 1.6, { vowel: 'ah', attack: 0.8, release: 1.4 }), 1, { gain: 0.4, send: 0.7 }); }],
  lock: [1.6, 0.9, (m) => { m.add(clank(0.72, 1.3), 0.02, { gain: 0.9, send: 0.45 }).add(clank(1.44, 0.5), 0.025, { gain: 0.4, send: 0.4 }).add(drum({ low: 46, drop: 130, length: 0.7, skin: 1 }), 0, { gain: 1, send: 0.2 }).add(crunch(0.12, 2400), 0, { gain: 0.5, send: 0.2 }).add(gust(0.5, () => 5200, (t) => 0.5 * Math.exp(-t * 9), { q: 0.7 }), 0.06, { gain: 0.4, send: 0.3 }); }],
  kindle: [5.5, 0.95, (m) => { // A breath in, and the furnace takes.
    m.add(gust(0.5, (t) => 300 + 5000 * t * t, (t) => 1.6 * (t / 0.5) ** 2, { q: 0.8 }), 0, { gain: 0.6, send: 0.3 }).add(drum({ low: 30, drop: 160, length: 2.6, skin: 0.9 }), 0.24, { gain: 1.2, send: 0.4 }).add(gust(3, (t) => 260 + 90 * Math.sin(t * 23), (t) => 1.5 * Math.min(1, t * 12) * Math.exp(-t * 1.1), { q: 0.6, kind: 'low' }), 0.24, { gain: 0.8, send: 0.25 });
    ['D2', 'D3', 'A3', 'D4', 'F#4'].forEach((n, i) => m.add(horns(hertz(n), 1.9, { attack: 0.03, release: 1.4, blare: 1.7 }), 0.26, { gain: 0.42, pan: i * 0.24 - 0.5, send: 0.55 }));
    ['A3', 'D4', 'F#4', 'A4'].forEach((n, i) => m.add(choir(hertz(n), 2.4, { vowel: 'ah', attack: 0.15, release: 1.8 }), 0.26, { gain: 0.42, pan: 0.5 - i * 0.3, send: 0.75 }));
    m.add(bell(hertz('D3'), { ring: 4.6, strike: 1 }), 0.26, { gain: 0.6, send: 0.6 }).add(throb(hertz('D2'), 3.4, { bite: 12 }), 0.4, { gain: 0.45, send: 0.1 });
  }],
  // The heroes' signatures. Each opens with its own sound: see src/scene/feats.js
  bulwark: [2.4, 0.95, (m) => { m.add(horns(hertz('D2'), 0.9, { release: 1.1, blare: 1.3 }), 0.1, { gain: 0.6, send: 0.45 }).add(organ(hertz('D2'), 1.1, { reeds: 1.8, release: 0.9 }), 0.55, { gain: 0.6, send: 0.5 }).add(organ(hertz('A2'), 1, { reeds: 1.2, release: 0.9 }), 0.6, { gain: 0.45, send: 0.5 }).add(clank(0.34, 1.7), 0.55, { gain: 0.9, send: 0.45 }).add(drum({ low: 36, drop: 130, length: 1.3, skin: 1 }), 0.55, { gain: 1.1, send: 0.3 }); }],
  vigil: [2.8, 0.55, (m) => { ['D4', 'A4', 'D5', 'F#5'].forEach((n, i) => m.add(choir(hertz(n), 1.1, { vowel: 'ah', attack: 0.3, release: 1.1 }), 0.05 + i * 0.1, { gain: 0.4, pan: i * 0.3 - 0.45, send: 0.7 })); m.add(bell(hertz('D5'), { ring: 2.4, strike: 0.4 }), 0, { gain: 0.4, send: 0.6 }); ['A5', 'D6', 'F#6'].forEach((n, i) => m.add(glow(hertz(n), 0.2, { release: 1.3 }), 0.35 + i * 0.09, { gain: 0.25, pan: 0.4 - i * 0.4, send: 0.7 })); }],
  stampede: [2, 0.85, (m) => { [0, 0.15].forEach((t) => m.add(crunch(0.16, 700), t + 0.38, { gain: 0.8, ...dry })); for (let i = 0; i < 10; i++) m.add(hoof({ pitch: 0.7 + 0.12 * (i % 3), dirt: 1.3 }), 0.72 + i * 0.075, { gain: 0.5 + i * 0.05, pan: (i % 2) * 0.3 - 0.15, send: 0.12 }); m.add(horns(hertz('F2'), 0.7, { release: 0.5, blare: 1.6 }), 0.5, { gain: 0.5, send: 0.3 }).add(horns(hertz('C3'), 0.5, { release: 0.5, blare: 1.6 }), 0.72, { gain: 0.45, send: 0.3 }); }],
  rivets: [1.4, 0.75, (m) => { [0, 0.11, 0.22].forEach((t, i) => m.add(thud(110), t, { gain: 0.6, ...dry }).add(clank(1.7 + i * 0.2, 0.5), t + 0.01, { gain: 0.6, pan: i * 0.4 - 0.4, send: 0.3 }).add(gust(0.16, (u) => 5200 - 14000 * u, (u) => Math.exp(-u * 34), { q: 0.6 }), t, { gain: 0.7, send: 0.2 })); m.add(throb(hertz('D3'), 0.5, { bite: 20 }), 0.25, { gain: 0.25, send: 0.3 }); }],
  snip: [0.9, 0.6, (m) => { m.add(gust(0.3, (t) => 1800 + 9000 * t, (t) => 0.8 * Math.sin(Math.min(1, t / 0.28) * Math.PI) ** 2, { q: 2 }), 0, { gain: 0.6, send: 0.3 }).add(clank(3.1, 0.3), 0.14, { gain: 0.6, send: 0.3 }).add(clank(3.8, 0.4), 0.21, { gain: 0.7, send: 0.35 }).add(chop(hertz('D5'), 0.07), 0.22, { gain: 0.4, send: 0.3 }).add(chop(hertz('Eb5'), 0.07), 0.3, { gain: 0.35, send: 0.3 }); }],
  crow: [3, 0.9, (m) => { // A fanfare that is nearly a crow: up, up, hold, and over the top.
    [['D4', 0.12, 0], ['A4', 0.12, 0.15], ['D5', 0.85, 0.3], ['A4', 0.2, 1.2]].forEach(([n, l, t]) => { m.add(horns(hertz(n), l, { attack: 0.02, release: 0.35, blare: 1.8 }), t, { gain: 0.6, send: 0.45 }); m.add(gurdy(hertz(n), l, { buzz: 0.9, attack: 0.02, release: 0.2 }), t, { gain: 0.25, send: 0.3 }); });
    ['D3', 'A3', 'F#4'].forEach((n) => m.add(choir(hertz(n), 1.2, { vowel: 'ah', attack: 0.2, release: 1 }), 0.35, { gain: 0.4, send: 0.6 })); m.add(bell(hertz('D4'), { ring: 2.4 }), 0.35, { gain: 0.35, send: 0.5 }).add(drum({ low: 44, length: 1.2, skin: 0.7 }), 0.35, { gain: 0.6, send: 0.3 }); }],
  churn: [1.8, 0.8, (m) => { [0, 0.2, 0.38].forEach((t, i) => m.add(thud(58 + i * 8), t, { gain: 0.7, send: 0.15 }).add(clank(0.7 + i * 0.12, 0.3), t, { gain: 0.35, send: 0.25 })); m.add(horns(hertz('A1'), 0.8, { release: 0.6, blare: 0.8 }), 0, { gain: 0.6, send: 0.4 }).add(thud(90), 0.62, { gain: 1, send: 0.2 }).add(gust(0.4, (t) => 3000 - 4000 * t, (t) => Math.exp(-t * 14), { q: 0.7 }), 0.62, { gain: 0.8, send: 0.2 }); }],
  splat: [1.6, 0.95, (m) => { m.add(drum({ low: 38, drop: 120, length: 1.1, skin: 0.8 }), 0, { gain: 1.1, send: 0.25 }).add(gust(0.7, (t) => 1500 - 1300 * t, (t) => Math.exp(-t * 6), { q: 0.8 }), 0, { gain: 1, send: 0.2 }); for (let i = 0; i < 9; i++) m.add(gust(0.07, () => 500 + random() * 1500, (u) => Math.exp(-u * 45), { q: 3 }), 0.16 + i * 0.08 + random() * 0.05, { gain: 0.6 * 0.88 ** i, pan: random() - 0.5, send: 0.15 }); }],
};
export const renderEffect = ([seconds, , recipe]) => {
  const mix = new Mix(seconds, { room: 1.6 });
  recipe(mix);
  return mix.render();
};
