// Turns the free community models into the figures on the board: trims them, gives them a simple
// skeleton so they can walk and strike, frees what they carry, and adds grafts from our own shapes.
//
// Not needed to run the game. To use it:
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node tools/build-cast.mjs [names...]
// Sizes below are in the community models' own units: standing on y = 0, facing +Z, about 1.9 tall.
import { stat } from 'node:fs/promises';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { squeeze } from './squeeze-models.mjs';
import { BoxGeometry, Color, CylinderGeometry, Quaternion, SphereGeometry, Vector3 } from '../vendor/three.js';

const IN = 'assets/models/community', OURS = 'assets/models/standins', OUT = 'assets/models/cast';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far a point is from a line between two points. */
function gap(p, a, b) {
  const d = b.map((v, i) => v - a[i]), t = Math.min(1, Math.max(0, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0)));
  return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t));
}
const mix = (a, b, t) => a + (b - a) * t;

/**
 * from:   the community model
 * tris:   how many triangles to keep
 * tall:   its height in the game
 * hips, waist, neck: heights where the legs, body and head bend
 * arm:    the arm that strikes, from shoulder to hand, and how thick it is, seen from the front
 *         `front` leaves alone whatever hangs behind that depth
 * stiff:  points the legs must not pull, such as a cloak or a shield
 * rigid:  points that move with the body alone
 * tool:   what they carry and can let go of: `is` picks its points, and `at` is where the hand holds it
 * gear:   shapes of our own: [part of a stand-in, bone, place, turn, size]
 * cut:    points to throw away
 * shape:  moves or tints a point, given as { p, c }
 * dye:    changes a texture pixel in place
 * own:    plain shapes, in the model's units: a rod [from, to, radius, radius], a box [width, height, depth] or an egg [size, turn] placed `at`
 * add:    another model to join on, with its own `cut` and `shape`
 */
const IRON = '#3a3d44', BRASS = '#b98a3e', AMBER = '#ffb04a', WOOD = '#7a5a34';
const HUMAN = { tris: 7000, hips: 0.88, waist: 1.02, neck: 1.6 };
const BOWLER = (y, z) => [
  { bone: 'head', kind: 'soft', color: '#23282a', rod: [[0, y, z], [0, y + 0.02, z], 0.19, 0.18] },
  { bone: 'head', kind: 'soft', color: '#23282a', rod: [[0, y + 0.02, z], [0, y + 0.1, z], 0.135, 0.13] },
  { bone: 'head', kind: 'soft', color: '#23282a', egg: [0.13, 0.08, 0.13], at: [0, y + 0.1, z] },
  { bone: 'head', kind: 'brass', color: BRASS, rod: [[0, y + 0.02, z], [0, y + 0.05, z], 0.138, 0.138] },
];

const CAST = {
  tallow: {
    from: 'farmhand-woman', tall: 2.12, tris: 7000, hips: 0.9, waist: 1.05, neck: 1.5, middle: 0.03, deep: -0.08, top: 1.86,
    cut: ([, y]) => y > 1.53,
    // Her hands become dark, like a ewe's feet, and the blue apron takes the Fold's red.
    shape({ p: [x, y, z], c }) { if (z > 0.1 && y > 0.84 && y < 1.1 && x < 0.08) c.splice(0, 3, 0.16, 0.13, 0.12); },
    dye([r, g, b]) { if (b < r + 6 || b < 40) return [r, g, b]; const l = (r + g + b) / 3; return [l * 1.35, l * 0.42, l * 0.34]; },
    add: [{
      from: 'sheep', tris: 4500,
      cut: ([, y, z]) => z < 0.4 || y < 0.86 || (z - 0.4) + (y - 0.86) * 0.5 < 0.12,
      shape(v) {
        // Her neck points forward on all fours, so tip it up.
        const [x, y, z] = v.p, a = -0.5, dy = y - 1.0, dz = z - 0.52, k = 0.92;
        v.p = [0.04 + x * k, 1.42 + (dy * Math.cos(a) - dz * Math.sin(a)) * k, -0.09 + (dy * Math.sin(a) + dz * Math.cos(a)) * k];
        v.n = [v.n[0], v.n[1] * Math.cos(a) - v.n[2] * Math.sin(a), v.n[1] * Math.sin(a) + v.n[2] * Math.cos(a)];
        v.bone = v.p[1] > 1.56 ? 'head' : 'body';
      },
    }],
  },
  nettle: {
    from: 'goat-brawler', tall: 2.3, tris: 9000, hips: 0.85, waist: 1.0, neck: 1.5,
    arm: { from: [0.34, 1.42], to: [0.5, 0.72], thick: 0.15 },
    gear: [{ file: 'figures', part: 'nettle-arm', bone: 'arm', place: [0.47, 0.98, 0.1], tool: true }],
  },
  quill: {
    from: 'goose-scarf', tall: 2.0, floor: 0.23, tris: 7000, hips: 0.55, waist: 0.75, neck: 1.35, cut: ([, y]) => y < 0.24,
    arm: { from: [-0.28, 1.2], to: [-0.4, 0.7], thick: 0.13 },
    gear: [{ file: 'figures', part: 'quill-arm', bone: 'arm', place: [-0.37, 0.84, 0.3], tool: true }],
  },
  pockets: {
    from: 'otter-cloaked', tall: 1.75, tris: 9000, hips: 0.55, waist: 0.75, neck: 1.35,
    arm: { from: [0.22, 1.15], to: [0.36, 0.7], thick: 0.13, front: 0.05 },
    stiff: ([x, , z]) => x < -0.3 || x > 0.3 || z < -0.1,
    // An otter made into a rat: a longer, greyer face, round ears and a thin tail.
    shape(v) {
      const [x, y, z] = v.p;
      if (y > 1.32 && y < 1.68 && z > 0.3) {
        const far = z - 0.3, t = Math.min(1, far / 0.19);
        v.p = [mix(x, -0.12, t * 0.45), mix(y, 1.47, t * 0.4), z + far * 0.85];
      }
      if (y > 1.36) v.c = z > 0.2 ? [0.6, 0.52, 0.47] : [0.85, 0.78, 0.72];
      if (x < -0.42 && y < 0.4) { const t = smooth(-0.42, -0.62, x); v.p = [x * (1 + t * 0.15), mix(y, 0.05 + (y - 0.12) * 0.35, t), z]; v.c = [mix(1, 2.2, t), mix(1, 1.4, t), mix(1, 1.3, t)]; }
    },
    own: [-1, 1].flatMap((s) => [
      { bone: 'head', kind: 'soft', color: '#5a4e46', egg: [0.13, 0.14, 0.03], at: [-0.1 + s * 0.2, 1.74, 0.12] },
      { bone: 'head', kind: 'soft', color: '#b77a6c', egg: [0.1, 0.11, 0.03], at: [-0.1 + s * 0.2, 1.735, 0.135] },
    ]).concat([{ bone: 'head', kind: 'soft', color: '#b77a6c', egg: [0.035, 0.03, 0.03], at: [-0.12, 1.48, 0.65] }]),
  },
  clarion: {
    from: 'rooster-knight', tall: 2.2, tris: 10000, hips: 0.6, waist: 0.8, neck: 1.4,
    arm: { from: [-0.32, 1.25], to: [-0.62, 0.4], thick: 0.16, front: -0.1 },
    rigid: ([x, y, z]) => x > 0.33 && z > 0 && y < 1.2,
    stiff: ([x, , z]) => Math.abs(x) > 0.36 || z < -0.15 || z > 0.45,
  },
  marrow: {
    from: 'cow-highland', tall: 2.62, tris: 7200, hips: 0.5, waist: 0.95, neck: 1.44,
    arm: { from: [-0.3, 1.36], to: [-0.52, 1.1], thick: 0.19 },
    stiff: ([, y]) => y > 0.4,
    // Her sword goes, and a milk churn that fires goes in its place.
    tool: { is: (p) => (p[2] > 0.18 && p[0] < -0.26 && ((p[1] > 0.86 && p[1] < 1.03) || p[1] < 0.87)) || (p[1] > 1.19 && gap(p, [-0.54, 1.2, 0.29], [-0.58, 1.52, 0.27]) < 0.08), drop: true },
    // The green cloth takes the Fold's red.
    dye([r, g, b]) { const l = Math.max(r, g, b); return g > r + 1 && g >= b - 5 && l < 66 ? [l * 1.5, l * 0.5, l * 0.4] : [r, g, b]; },
    own: [
      { bone: 'arm', tool: [-0.53, 1.08, 0.36], kind: 'iron', color: IRON, rod: [[0, -0.34, -0.12], [0, 0.3, 0.1], 0.13, 0.15] },
      { bone: 'arm', tool: true, kind: 'iron', color: '#4a4d54', rod: [[0, 0.3, 0.1], [0, 0.42, 0.14], 0.15, 0.1] },
      { bone: 'arm', tool: true, kind: 'iron', color: '#4a4d54', rod: [[0, 0.42, 0.14], [0, 0.56, 0.19], 0.1, 0.145] },
      { bone: 'arm', tool: true, kind: 'glow', color: AMBER, rod: [[0, 0.555, 0.188], [0, 0.566, 0.192], 0.11, 0.11] },
      ...[[-0.3, -0.106], [-0.02, -0.01], [0.24, 0.079]].map(([y, z]) => ({ bone: 'arm', tool: true, kind: 'brass', color: BRASS, rod: [[0, y - 0.025, z - 0.009], [0, y + 0.025, z + 0.009], 0.162, 0.162] })),
    ],
  },
  hand: {
    ...HUMAN, from: 'farmhand-pitchfork', tall: 2.12,
    arm: { from: [-0.17, 1.42], to: [-0.33, 1.12], thick: 0.13 },
    tool: { is: (p) => (p[1] > 1.55 ? p[0] < -0.2 : gap(p, [-0.36, 1.6, 0.03], [-0.265, 0, -0.06]) < 0.055), at: [-0.33, 1.12, 0] },
  },
  gateman: {
    ...HUMAN, from: 'farmer-staff', tall: 2.2,
    tool: { is: ([x, y, z]) => z > 0.2 && y < 1.02 && x > -0.05 && x < 0.18, drop: true },
    gear: [{ file: 'figures', part: 'gateman-arm', bone: 'body', place: [0.02, 0.72, 0.36], tool: true }],
  },
  fowler: { ...HUMAN, from: 'fowler-trapper', tall: 2.15, tris: 8000 },
  foreman: {
    ...HUMAN, from: 'foreman-vest', tall: 2.3,
    arm: { from: [0.2, 1.48], to: [0.31, 0.86], thick: 0.12 },
    own: [
      { bone: 'arm', tool: [0.3, 0.88, 0.17], kind: 'wood', color: WOOD, rod: [[0, -0.12, 0], [0, 0.06, 0], 0.03, 0.026] },
      { bone: 'arm', tool: true, kind: 'brass', color: BRASS, rod: [[0, -0.3, 0], [0, -0.11, 0], 0.11, 0.045] },
    ],
  },
  thrale: {
    ...HUMAN, from: 'squire-gentleman', tall: 2.55, tris: 7800, neck: 1.62,
    arm: { from: [-0.2, 1.45], to: [-0.39, 0.86], thick: 0.11, front: -0.06 },
    stiff: ([x, , z]) => Math.abs(x) > 0.24 || z < -0.1,
    // The deed, rolled up in his fist. He lets go of it when he runs.
    own: [
      { bone: 'body', tool: [0.07, 1.03, 0.33], kind: 'soft', color: '#efe3c2', rod: [[-0.17, -0.06, 0], [0.2, 0.07, 0.02], 0.045, 0.045] },
      { bone: 'body', tool: true, kind: 'soft', color: '#b03024', rod: [[-0.015, -0.005, 0], [0.03, 0.011, 0.002], 0.051, 0.051] },
    ],
  },
  /* People of the farm who don't fight. They stand in scenes and in The Walk. */
  gilt: {
    from: 'pig-coat', tall: 2.1, tris: 8000, hips: 0.35, waist: 0.6, neck: 1.3,
    arm: { from: [-0.42, 1.1], to: [-0.6, 0.62], thick: 0.17 },
    // Her ledger, held to her chest.
    own: [
      { bone: 'body', kind: 'soft', color: '#5a2a24', box: [0.42, 0.5, 0.09], at: [0.14, 0.86, 0.57] },
      { bone: 'body', kind: 'soft', color: '#ece4cc', box: [0.4, 0.47, 0.07], at: [0.155, 0.86, 0.57] },
      { bone: 'body', kind: 'brass', color: BRASS, box: [0.05, 0.12, 0.1], at: [0.34, 0.86, 0.57] },
    ],
  },
  hasp: {
    from: 'otter-waistcoat', tall: 2.0, tris: 8000, hips: 0.7, waist: 0.85, neck: 1.42,
    arm: { from: [-0.09, 1.25], to: [-0.2, 0.72], thick: 0.11 },
    // An otter made into a ferret: a paler coat, a dark mask, and a ring of keys.
    shape(v) { const [, y, z] = v.p; if (y > 1.45) v.c = y > 1.6 && y < 1.74 && z > 0.12 ? [0.42, 0.36, 0.34] : [1.45, 1.35, 1.15]; },
    own: [
      ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return { bone: 'arm', kind: 'brass', color: BRASS, egg: [0.03, 0.03, 0.02], at: [-0.2 + Math.cos(a) * 0.09, 0.62 + Math.sin(a) * 0.09, 0.12] }; }),
      ...[-0.07, 0, 0.07].map((o) => ({ bone: 'arm', kind: 'iron', color: '#9aa0a8', rod: [[-0.2 + o, 0.54, 0.12], [-0.2 + o * 1.7, 0.3, 0.14], 0.014, 0.022] })),
    ],
  },
  /* Campaign 3: neighbours whose grafts give the orders, and the pigs who took the jobs that came with coats.
     Their white lamps are not here. The game adds those, because they turn amber when someone wakes: see scene/actors.js. */
  ram: {
    from: 'goat-brawler', tall: 2.4, tris: 7500, hips: 0.85, waist: 1.0, neck: 1.5,
    arm: { from: [0.34, 1.42], to: [0.5, 0.72], thick: 0.15 },
    // A goat made into a ram: pale wool.
    dye([r, g, b]) { const l = (r + g + b) / 3; return [l * 1.3 + 50, l * 1.25 + 46, l * 1.15 + 38].map((v) => Math.min(235, v)); },
    // The iron on his brow.
    own: [
      { bone: 'head', kind: 'iron', color: IRON, box: [0.15, 0.17, 0.05], at: [0, 1.72, 0.2] },
      { bone: 'body', kind: 'iron', color: IRON, rod: [[0, 1.38, 0.0], [0, 1.44, 0.03], 0.25, 0.22] },
    ],
  },
  ox: {
    from: 'cow-highland', tall: 2.75, tris: 7500, hips: 0.5, waist: 0.95, neck: 1.44,
    arm: { from: [-0.3, 1.36], to: [-0.52, 1.1], thick: 0.19 },
    stiff: ([, y]) => y > 0.4,
    tool: { is: (p) => (p[2] > 0.18 && p[0] < -0.26 && ((p[1] > 0.86 && p[1] < 1.03) || p[1] < 0.87)) || (p[1] > 1.19 && gap(p, [-0.54, 1.2, 0.29], [-0.58, 1.52, 0.27]) < 0.08), drop: true },
    dye([r, g, b]) { const l = (r + g + b) / 3; return [mix(l, r, 0.45) * 1.1 + 8, mix(l, g, 0.45) * 1.02 + 6, mix(l, b, 0.45) + 6]; },
    // His yoke.
    own: [
      { bone: 'body', kind: 'wood', color: '#8a6238', rod: [[-0.62, 1.5, -0.05], [0.62, 1.5, -0.05], 0.075, 0.075] },
      ...[-0.6, -0.3, 0.3, 0.6].map((x) => ({ bone: 'body', kind: 'iron', color: IRON, rod: [[x - 0.03, 1.5, -0.05], [x + 0.03, 1.5, -0.05], 0.095, 0.095] })),
    ],
  },
  crier: {
    from: 'magpie', tall: 1.9, tris: 6000, hips: 0.75, waist: 0.95, neck: 1.42, floor: 0.55, cut: ([, y]) => y < 0.56,
    dye([r, g, b]) { const l = (r + g + b) / 3; return l > 90 ? [l * 0.5, l * 0.52, l * 0.58] : [r, g, b]; },
  },
  trustee: {
    from: 'pig-apron', tall: 2.25, tris: 7500, hips: 0.45, waist: 0.75, neck: 1.38,
    // Without the knife, or the ticket on his ear.
    cut: ([x, y, z]) => (z > 0.31 && y > 0.5 && y < 0.82 && x > -0.34 && x < 0.05) || (x < -0.27 && y > 1.5 && y < 1.74),
    arm: { from: [-0.42, 1.2], to: [-0.6, 0.72], thick: 0.15 },
    // The apron becomes the front of a good grey coat, with one very shiny button.
    dye([r, g, b]) { return b > r + 6 ? [b * 0.95, b * 0.92, b * 1.02] : r > 150 && b > 120 ? [r * 0.42, g * 0.42, b * 0.47] : [r, g, b]; },
    own: [{ bone: 'body', kind: 'brass', color: '#e8c060', egg: [0.05, 0.05, 0.03], at: [0, 1.02, 0.31] }],
  },
  /* Two who only stand in scenes: the old mare who has the lamp, and Marrow's calf, who holds the gate. */
  damson: {
    from: 'farmhand-woman', tall: 2.4, tris: 4600, hips: 0.9, waist: 1.05, neck: 1.5, middle: 0.03, deep: -0.08, top: 1.95,
    cut: ([, y]) => y > 1.5,
    shape({ p: [x, y, z], c }) { if (z > 0.1 && y > 0.84 && y < 1.1 && x < 0.08) c.splice(0, 3, 0.3, 0.26, 0.25); },
    dye([r, g, b]) { if (b < r + 6 || b < 40) return [r * 0.8, g * 0.72, b * 0.8]; const l = (r + g + b) / 3; return [l * 0.95, l * 0.42, l * 0.8]; },
    add: [{
      from: 'horse', tris: 2400,
      cut: ([, y, z]) => z < 0.24 || (z - 0.34) * 0.62 + (y - 1.2) * 0.78 < 0,
      dye([r, g, b]) { const l = (r + g + b) / 3; return [mix(l, r, 0.2) * 1.15 + 34, mix(l, g, 0.2) * 1.12 + 33, mix(l, b, 0.2) * 1.1 + 34]; }, // She has gone grey.
      shape(v) {
        const [x, y, z] = v.p, a = -0.5, dy = y - 1.22, dz = z - 0.36, k = 0.95, [nx, ny, nz] = v.n;
        v.p = [0.04 + x * k, 1.42 + (dy * Math.cos(a) - dz * Math.sin(a)) * k, -0.1 + (dy * Math.sin(a) + dz * Math.cos(a)) * k];
        v.n = [nx, ny * Math.cos(a) - nz * Math.sin(a), ny * Math.sin(a) + nz * Math.cos(a)];
        v.bone = v.p[1] > 1.58 ? 'head' : 'body';
      },
    }],
    // A grey shawl, pinned with brass.
    own: [
      { bone: 'body', kind: 'soft', color: '#6d6a72', rod: [[0.03, 1.3, -0.09], [0.03, 1.5, -0.1], 0.27, 0.17] },
      { bone: 'body', kind: 'soft', color: '#7b7780', rod: [[0.03, 1.22, -0.08], [0.03, 1.32, -0.09], 0.29, 0.27] },
      { bone: 'body', kind: 'brass', color: BRASS, egg: [0.035, 0.035, 0.02], at: [0.03, 1.38, 0.13] },
    ],
  },
  calf: {
    from: 'otter-waistcoat', tall: 1.5, tris: 5500, hips: 0.7, waist: 0.85, neck: 1.42, middle: 0.18, top: 1.9,
    cut: ([x, y]) => y > 1.45 || (x < -0.16 && y < 0.52),
    dye([r, g, b]) { return [r * 1.12 + 8, g * 0.98 + 4, b * 0.86]; },
    add: [{
      from: 'cow', tris: 2500,
      // Without the horns. He hasn't any yet.
      cut: ([x, y, z]) => z < 0.42 || y < 0.72 || (Math.abs(x) > 0.1 && y > 1.2) || (z - 0.42) + (y - 0.8) * 0.5 < 0.08,
      shape(v) {
        const [x, y, z] = v.p, a = -0.35, dy = y - 0.95, dz = z - 0.5, k = 1.05, [nx, ny, nz] = v.n;
        v.p = [0.18 + x * k, 1.5 + (dy * Math.cos(a) - dz * Math.sin(a)) * k, 0.06 + (dy * Math.sin(a) + dz * Math.cos(a)) * k];
        v.n = [nx, ny * Math.cos(a) - nz * Math.sin(a), ny * Math.sin(a) + nz * Math.cos(a)];
        v.bone = 'head';
      },
    }],
  },
  straw: {
    from: 'scarecrow', tall: 2.0, tris: 4000, hips: 0.25, waist: 0.4, neck: 0.78,
    arm: { from: [0.2, 0.71], to: [0.46, 0.68], thick: 0.09 },
    gear: [{ file: 'rebellion', part: 'straw-arm', bone: 'arm', place: [0.42, 0.72, 0.09], tool: true }],
  },
  tallstraw: {
    from: 'scarecrow', tall: 2.45, top: 0.95, tris: 4000, hips: 0.25, waist: 0.4, neck: 0.78,
    dye: ([r, g, b]) => [r * 0.62, g * 0.58, b * 0.72],
    arm: { from: [0.2, 0.71], to: [0.46, 0.68], thick: 0.09 },
    gear: [{ file: 'rebellion', part: 'tallstraw-arm', bone: 'arm', place: [0.42, 0.72, 0.09], tool: true }],
    own: [
      { bone: 'head', kind: 'iron', color: '#1d1b20', rod: [[0, 0.9, 0], [0, 1.12, 0], 0.085, 0.1] },
      { bone: 'head', kind: 'iron', color: '#1d1b20', rod: [[0, 0.893, 0], [0, 0.907, 0], 0.16, 0.16] },
      { bone: 'head', kind: 'brass', color: '#7d2a22', rod: [[0, 0.908, 0], [0, 0.94, 0], 0.089, 0.091] },
    ],
  },
  /* The Improvement Company: bottle green, brass, and tools that are always clean. */
  navvy: {
    ...HUMAN, from: 'farmer-staff', tall: 2.2, dye: ([r, g, b]) => (b > r + 4 ? [r * 0.62, g * 0.98, b * 0.58] : [r, g, b]),
    arm: { from: [-0.05, 1.3, 0], to: [0.2, 1.24], thick: 0.2, front: 0.1 },
    tool: { is: ([x, y, z]) => z > 0.2 && y < 1.13 && x > -0.05 && x < 0.18, at: [0.08, 1.12, 0.24] },
  },
  surveyor: {
    ...HUMAN, from: 'foreman-vest', tall: 2.2, dye: ([r, g, b]) => (r < 110 && r >= b ? [r * 0.75, g * 1.25, b * 1.05] : [r, g, b]),
    shape(v) { if (v.p[1] > 1.62 && v.p[2] < 0.06) v.c = [1.3, 0.85, 0.9]; },
    arm: { from: [0.2, 1.48], to: [0.31, 0.86], thick: 0.12 },
    own: [
      ...Array.from({ length: 6 }, (_, i) => ({ bone: 'arm', tool: i ? true : [0.33, 0.87, 0.17], kind: 'soft', color: i % 2 ? '#e8e2d0' : '#b8371f', rod: [[0, i * 0.36 - 0.86, 0], [0, i * 0.36 - 0.5, 0], 0.028, 0.028] })),
      { bone: 'arm', tool: true, kind: 'brass', color: BRASS, rod: [[0, 1.3, 0], [0, 1.42, 0], 0.045, 0.02] },
    ],
  },
  chainman: {
    ...HUMAN, from: 'farmhand-pitchfork', tall: 2.3, dye: ([r, g, b]) => (r > g && g > b && r < 125 ? [r * 0.6, g * 1.05, b * 0.95] : [r, g, b]),
    shape(v) { if (v.p[1] > 1.58) v.c = [1.5, 0.9, 0.85]; },
    arm: { from: [-0.17, 1.42], to: [-0.33, 1.12], thick: 0.13 },
    tool: { is: (p) => (p[1] > 1.55 ? p[0] < -0.2 : gap(p, [-0.36, 1.6, 0.03], [-0.265, 0, -0.06]) < 0.055), drop: true },
    own: [
      // Links, hung over his shoulder and swinging from his hand.
      ...Array.from({ length: 15 }, (_, i) => { const t = i / 14; return { bone: 'body', kind: 'iron', color: '#7c828c', egg: i % 2 ? [0.04, 0.032, 0.012] : [0.034, 0.024, 0.026], at: [0.2 - t * 0.38, 1.56 - t * 0.55, 0.12 + Math.sin(t * Math.PI) * 0.05] }; }),
      ...Array.from({ length: 10 }, (_, i) => ({ bone: 'arm', tool: i ? true : [-0.33, 1.12, 0.05], kind: 'iron', color: '#7c828c', egg: i % 2 ? [0.012, 0.055, 0.034] : [0.034, 0.055, 0.012], at: [0, -i * 0.09, 0] })),
      { bone: 'arm', tool: true, kind: 'iron', color: '#4a4d54', egg: [0.065, 0.065, 0.065], at: [0, -0.9, 0] },
    ],
  },
  blaster: {
    ...HUMAN, from: 'blacksmith', tall: 2.15,
    arm: { from: [-0.24, 1.5], to: [-0.34, 0.92], thick: 0.13 },
    own: [
      // A powder keg under one arm, goggles, and a slow match that is nearly always controlled.
      { bone: 'body', kind: 'wood', color: '#8a5a2c', rod: [[0.36, 0.86, 0.16], [0.36, 1.26, 0.16], 0.15, 0.15] },
      ...[0.93, 1.19].map((y) => ({ bone: 'body', kind: 'iron', color: IRON, rod: [[0.36, y - 0.025, 0.16], [0.36, y + 0.025, 0.16], 0.16, 0.16] })),
      { bone: 'body', kind: 'soft', color: '#d8c9a4', rod: [[0.36, 1.26, 0.16], [0.4, 1.42, 0.18], 0.012, 0.012] },
      { bone: 'head', kind: 'soft', color: '#2b2420', rod: [[0, 1.83, 0.0], [0, 1.86, 0.0], 0.112, 0.105] },
      ...[-1, 1].flatMap((s) => [
        { bone: 'head', kind: 'brass', color: BRASS, rod: [[s * 0.045, 1.845, 0.08], [s * 0.045, 1.85, 0.125], 0.042, 0.042] },
        { bone: 'head', kind: 'glow', color: AMBER, rod: [[s * 0.045, 1.85, 0.12], [s * 0.045, 1.85, 0.13], 0.03, 0.03] },
      ]),
      { bone: 'arm', tool: [-0.35, 0.92, 0.1], kind: 'wood', color: WOOD, rod: [[0, -0.1, 0], [0, 0.42, 0.06], 0.022, 0.018] },
      { bone: 'arm', tool: true, kind: 'glow', color: AMBER, egg: [0.04, 0.06, 0.04], at: [0, 0.45, 0.06] },
    ],
  },
  clerk: {
    ...HUMAN, from: 'fowler-longcoat', tall: 2.1, dye: ([r, g, b]) => { const k = r > 100 ? 1.1 : 1.95; return [r * k, g * k, b * k * 1.06]; },
    arm: { from: [-0.24, 1.45], to: [-0.38, 1.22], thick: 0.13 },
    tool: { is: ([x, y, z]) => x < -0.33 && (y > 1.36 || y < 1.1) || gap([x, y, z], [-0.4, 1.86, 0.16], [-0.4, 0.1, 0]) < 0.045 || (x > 0.28 && y < 0.72), drop: true },
    own: [
      { bone: 'arm', tool: [-0.37, 1.3, 0.2], kind: 'soft', color: '#7d2a22', box: [0.24, 0.33, 0.025], at: [0, 0.05, -0.03] },
      { bone: 'arm', tool: true, kind: 'soft', color: '#ece4cc', box: [0.22, 0.31, 0.05], at: [0.005, 0.05, 0] },
      { bone: 'arm', tool: true, kind: 'soft', color: '#7d2a22', box: [0.24, 0.33, 0.025], at: [0, 0.05, 0.03] },
      ...BOWLER(1.8, 0.03),
    ],
  },
  tractor: {
    from: 'steam-roller', tall: 1.95, top: 1.3, tris: 12000, color: 768, hips: 0.02, waist: 3, neck: 4, rigid: () => true,
    // Shorter and taller than it was, so that it stands on one hex and still looks down on people.
    shape(v) { const [x, y, z] = v.p; v.p = [x, y > 0.62 ? 0.62 + (y - 0.62) * 1.7 : y, z * 0.78]; },
    dye: ([r, g, b]) => (r > 150 && b < g ? [r * 0.5, g * 0.68, b * 0.62] : [r, g, b]),
    own: [
      ...[-1, 1].map((s) => ({ bone: 'hips', kind: 'brass', color: BRASS, box: [0.02, 0.13, 0.27], at: [s * 0.16, 0.54, 0.3] })),
      { bone: 'hips', kind: 'brass', color: BRASS, rod: [[0, 0.58, 0.58], [0, 0.58, 0.7], 0.06, 0.08] },
      { bone: 'hips', kind: 'glow', color: AMBER, rod: [[0, 0.58, 0.695], [0, 0.58, 0.705], 0.066, 0.066] },
      { bone: 'hips', kind: 'glow', color: AMBER, box: [0.2, 0.12, 0.03], at: [0, 0.62, -0.1] },
    ],
  },
  slate: {
    from: 'director-velvet', tall: 2.2, tris: 9000, hips: 0.9, waist: 1.05, neck: 1.58, top: 1.9,
    dye([r, g, b]) { const l = (r + g + b) / 3; return l > 130 ? [r, g, b] : [l * 1.9 + 14, l * 1.95 + 16, l * 2.05 + 20]; },
    arm: { from: [-0.17, 1.42], to: [-0.5, 1.08], thick: 0.12 },
    own: [
      { bone: 'arm', tool: [-0.47, 1.06, 0.04], kind: 'soft', color: '#2f4a3a', box: [0.05, 0.4, 0.3], at: [-0.01, -0.02, 0.08] },
      { bone: 'arm', tool: true, kind: 'soft', color: '#ece4cc', box: [0.035, 0.38, 0.29], at: [-0.01, 0.0, 0.09] },
      { bone: 'head', kind: 'soft', color: '#4a4f57', rod: [[0, 1.815, -0.02], [0, 1.83, -0.02], 0.17, 0.165] },
      { bone: 'head', kind: 'soft', color: '#4a4f57', rod: [[0, 1.83, -0.02], [0, 1.94, -0.02], 0.115, 0.1] },
      { bone: 'head', kind: 'brass', color: BRASS, rod: [[0, 1.83, -0.02], [0, 1.855, -0.02], 0.118, 0.117] },
    ],
  },
};

await MeshoptSimplifier.ready;

/** Reads a model as plain lists of points, with one texture set. */
async function read(name) {
  const doc = await io.read(`${IN}/${name}.glb`);
  const node = doc.getRoot().listNodes().find((n) => n.getMesh()), prim = node.getMesh().listPrimitives()[0], m = node.getWorldMatrix(), material = prim.getMaterial();
  const get = (key, i) => prim.getAttribute(key).getElement(i, []);
  const points = Array.from({ length: prim.getAttribute('POSITION').getCount() }, (_, i) => {
    const [x, y, z] = get('POSITION', i), [nx, ny, nz] = get('NORMAL', i);
    const turn = (a, b, c, w) => [0, 1, 2].map((k) => m[k] * a + m[k + 4] * b + m[k + 8] * c + m[k + 12] * w);
    const n = turn(nx, ny, nz, 0), l = Math.hypot(...n) || 1;
    return { p: turn(x, y, z, 1), n: n.map((v) => v / l), uv: get('TEXCOORD_0', i), c: [1, 1, 1] };
  });
  return { points, index: [...prim.getIndices().getArray()], material };
}

/** Keeps the triangles whose three points all pass. */
const keep = ({ points, index }, test) => {
  const ok = points.map(test), out = [];
  for (let i = 0; i < index.length; i += 3) if (ok[index[i]] && ok[index[i + 1]] && ok[index[i + 2]]) out.push(index[i], index[i + 1], index[i + 2]);
  return out;
};

function shrink(points, index, target, rough = false) {
  if (index.length / 3 <= target) return index;
  const at = new Float32Array(points.flatMap((v) => v.p)), extra = new Float32Array(points.flatMap((v) => [...v.uv, ...v.n]));
  let list = new Uint32Array(index);
  for (const [error, flags] of [[0.02, []], [0.06, ['Prune', 'Permissive']]]) {
    if (list.length / 3 < target * 1.1) break;
    [list] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, extra, 5, [4, 4, 0.3, 0.3, 0.3], null, target * 3, error, flags);
  }
  // For something seen by the dozen from far away: seams in its skin may close.
  if (rough && list.length / 3 > target * 1.1) [list] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, extra, 5, [1, 1, 0.1, 0.1, 0.1], null, target * 3, 0.2, ['Prune', 'Permissive']);
  return [...list];
}

const BONES = ['hips', 'body', 'head', 'legL', 'legR', 'arm'];

/** How much each bone pulls on a point. */
function weigh(cast, p) {
  const [x, y] = p, w = [0, 0, 0, 0, 0, 0];
  const leg = cast.stiff?.(p) ? 0 : 1 - smooth(cast.hips - 0.22, cast.hips + 0.02, y), left = smooth(-0.07, 0.07, x - (cast.middle ?? 0));
  const body = smooth(cast.waist - 0.1, cast.waist + 0.15, y), head = smooth(cast.neck - 0.06, cast.neck + 0.08, y);
  const { arm } = cast;
  if (cast.rigid?.(p)) return { joints: [1, 0, 0, 0], weights: [1, 0, 0, 0] };
  const pull = arm && p[2] > (arm.front ?? -9) ? 1 - smooth(arm.thick * 0.75, arm.thick * 1.25, gap([x, y], arm.from, arm.to)) : 0;
  w[5] = pull;
  w[3] = leg * left * (1 - pull); w[4] = leg * (1 - left) * (1 - pull);
  w[2] = head * (1 - pull) * (1 - leg);
  w[1] = body * (1 - head) * (1 - pull) * (1 - leg);
  w[0] = Math.max(0, 1 - w.reduce((a, b) => a + b, 0));
  const top = w.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = top.reduce((s, [v]) => s + v, 0);
  return { joints: top.map(([, i]) => i), weights: top.map(([v]) => v / sum) };
}

async function build(name) {
  const cast = CAST[name], doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(name);
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const parts = [];
  for (const part of [cast, ...(cast.add ?? [])]) {
    const model = await read(part.from);
    if (part.cut) model.index = keep(model, (v) => !part.cut(v.p));
    if (part.shape) model.points.forEach((v) => part.shape(v));
    parts.push({ ...model, part });
  }
  const top = Math.max(...parts.flatMap(({ points, index }) => index.map((i) => points[i].p[1]))), floor = cast.floor ?? 0, size = cast.tall / ((cast.top ?? top) - floor);
  const [mx, mz] = [cast.middle ?? 0, cast.deep ?? 0];
  const inGame = ([x, y, z]) => [(x - mx) * size, (y - floor) * size, (z - mz) * size];

  // The skeleton. Every bone rests unturned, so the game only has to think about small turns.
  const pivots = {
    hips: [mx, cast.hips, mz], body: [mx, cast.waist, mz], head: [mx, cast.neck, mz], legL: [mx + 0.1, cast.hips, mz], legR: [mx - 0.1, cast.hips, mz],
    arm: cast.arm ? [cast.arm.from[0], cast.arm.from[1], cast.arm.from[2] ?? mz] : [mx, cast.waist, mz],
  };
  const at = Object.fromEntries(BONES.map((b) => [b, inGame(pivots[b])])), bones = {};
  for (const [bone, parent] of [['hips', null], ['body', 'hips'], ['head', 'body'], ['legL', 'hips'], ['legR', 'hips'], ['arm', 'body']]) {
    bones[bone] = doc.createNode(bone).setTranslation(at[bone].map((v, i) => v - (parent ? at[parent][i] : 0)));
    (parent ? bones[parent] : scene).addChild(bones[bone]);
  }
  const skin = doc.createSkin().setSkeleton(bones.hips).setInverseBindMatrices(accessor('MAT4', new Float32Array(BONES.flatMap((b) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at[b].map((v) => -v), 1]))));
  BONES.forEach((b) => skin.addJoint(bones[b]));

  const body = doc.createMesh('body');
  const primitive = (points, index, material, origin = null) => {
    const used = [...new Set(index)], move = new Map(used.map((v, i) => [v, i])), list = used.map((i) => points[i]);
    const prim = doc.createPrimitive().setMaterial(material).setIndices(accessor('SCALAR', new Uint16Array(index.map((i) => move.get(i)))))
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(list.flatMap((v) => inGame(v.p).map((n, i) => n - (origin?.[i] ?? 0))))))
      .setAttribute('NORMAL', accessor('VEC3', new Float32Array(list.flatMap((v) => v.n))))
      .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(list.flatMap((v) => v.uv))));
    if (points.some((v) => v.c.some((k) => k !== 1))) prim.setAttribute('COLOR_0', accessor('VEC3', new Float32Array(list.flatMap((v) => v.c))));
    if (!origin) {
      const pulls = list.map((v) => (v.bone ? { joints: [BONES.indexOf(v.bone), 0, 0, 0], weights: [1, 0, 0, 0] } : weigh(cast, v.p)));
      prim.setAttribute('JOINTS_0', accessor('VEC4', new Uint8Array(pulls.flatMap((w) => w.joints)))).setAttribute('WEIGHTS_0', accessor('VEC4', new Float32Array(pulls.flatMap((w) => w.weights))));
    }
    return prim;
  };
  const hold = (mesh, bone, place) => {
    const node = doc.createNode('tool').setMesh(mesh).setTranslation(place.map((v, i) => v - at[bone][i]));
    bones[bone].addChild(node);
    return node;
  };

  for (const { points, index, material: source, part } of parts) {
    const material = doc.createMaterial(part.from).setRoughnessFactor(source.getRoughnessFactor()).setMetallicFactor(source.getMetallicFactor());
    for (const [slot, detail] of [['BaseColor', false], ['Normal', true], ['MetallicRoughness', true], ['Emissive', true]]) {
      const texture = source[`get${slot}Texture`]();
      if (!texture) continue;
      let image = Buffer.from(texture.getImage());
      const wide = detail ? (cast.detail ?? 256) : (cast.color ?? 640);
      if (!detail && part.dye) {
        const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        for (let i = 0; i < data.length; i += 3) { const c = part.dye([data[i], data[i + 1], data[i + 2]]); data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; }
        image = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
      }
      image = await sharp(image).resize(wide, wide, { fit: 'fill' }).webp({ quality: detail ? 72 : 80 }).toBuffer();
      material[`set${slot}Texture`](doc.createTexture(slot).setImage(new Uint8Array(image)).setMimeType('image/webp'));
      if (slot === 'Emissive') material.setEmissiveFactor(source.getEmissiveFactor());
    }
    let rest = index;
    if (part.tool) {
      const mine = keep({ points, index }, (v) => part.tool.is(v.p)), set = new Set();
      for (let i = 0; i < mine.length; i += 3) set.add(mine.slice(i, i + 3).join());
      rest = [];
      for (let i = 0; i < index.length; i += 3) if (!set.has(index.slice(i, i + 3).join())) rest.push(index[i], index[i + 1], index[i + 2]);
      if (!part.tool.drop) {
        const place = inGame(part.tool.at), mesh = doc.createMesh('tool').addPrimitive(primitive(points, shrink(points, mine, 900), material, place));
        hold(mesh, cast.arm ? 'arm' : 'body', place);
      }
    }
    body.addPrimitive(primitive(points, shrink(points, rest, part.tris), material));
  }
  scene.addChild(doc.createNode('figure').setMesh(body).setSkin(skin));

  // Our own iron, brass and harvestlight, shaped by tools/sculpt-figures.js.
  const kinds = {}, ownMeshes = {};
  for (const { file, part, bone, place, turn = [0, 0, 0, 1], scale = 1, tool = false } of cast.gear ?? []) {
    const other = await io.read(`${OURS}/${file}.glb`), source = other.getRoot().listNodes().find((n) => n.getName() === part), mesh = doc.createMesh(part), grow = source.getWorldScale();
    for (const p of source.getMesh().listPrimitives()) {
      const kind = p.getMaterial().getName(), copy = doc.createPrimitive().setMaterial(kinds[kind] ??= doc.createMaterial(kind)).setIndices(accessor('SCALAR', p.getIndices().getArray().slice()));
      for (const key of p.listSemantics()) {
        const a = p.getAttribute(key), list = Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, []).map((v, k) => (key === 'POSITION' ? v * grow[k] : v))).flat();
        copy.setAttribute(key, accessor(a.getType(), new Float32Array(list)));
      }
      mesh.addPrimitive(copy);
    }
    const node = hold(mesh, bone, inGame(place)).setRotation(turn).setScale([scale, scale, scale]);
    if (!tool) node.setName('gear');
  }

  let held = null;
  for (const { bone, tool, kind, color, rod, egg, box, at: middle = [0, 0, 0] } of cast.own ?? []) {
    const g = rod ? new CylinderGeometry(rod[3], rod[2], new Vector3(...rod[0]).distanceTo(new Vector3(...rod[1])), 12) : box ? new BoxGeometry(...box) : new SphereGeometry(1, ...(Math.max(...egg) < 0.06 ? [8, 6] : [14, 10]));
    if (rod) {
      const [a, b] = rod.map((v) => (Array.isArray(v) ? new Vector3(...v) : v));
      g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(...a.add(b).multiplyScalar(0.5).toArray());
    } else if (egg) g.scale(...egg);
    g.translate(...middle).scale(size, size, size);
    if (Array.isArray(tool)) held = inGame(tool);
    const paint = new Color(color).toArray(), copy = doc.createPrimitive().setMaterial(kinds[kind] ??= doc.createMaterial(kind)).setIndices(accessor('SCALAR', new Uint16Array(g.index.array)));
    if (!tool) g.translate(...inGame([0, 0, 0]));
    for (const [key, name, type] of [['POSITION', 'position', 'VEC3'], ['NORMAL', 'normal', 'VEC3'], ['TEXCOORD_0', 'uv', 'VEC2']]) copy.setAttribute(key, accessor(type, new Float32Array(g.attributes[name].array)));
    copy.setAttribute('COLOR_0', accessor('VEC3', new Float32Array(Array.from({ length: g.attributes.position.count }, () => paint).flat())));
    const key = `${bone}${tool ? '-tool' : ''}`, mesh = ownMeshes[key] ??= doc.createMesh(key);
    if (!mesh.listPrimitives().length) hold(mesh, bone, tool ? held : [0, 0, 0]).setName(tool ? 'tool' : 'gear');
    mesh.addPrimitive(copy);
  }

  await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ pattern: /^(NORMAL|TEXCOORD|COLOR|WEIGHTS)/, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8, quantizeWeight: 8 }));
  const file = `${OUT}/${name}.glb`;
  await io.write(file, doc);
  await squeeze(file);
  const count = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  console.log(`${name}: ${count} triangles, ${Math.round((await stat(file)).size / 1024)} KB`);
}

/** Scenery and livestock that stand still, several to a file: [community model, height, triangles]. */
const SETS = {
  props: {
    hay: ['hay-round', 1.1, 1500], cart: ['wagon-hay', 2.3, 5000], trough: ['trough-metal', 0.85, 2000], drystone: ['wall-stone', 1.1, 2600],
    fence: ['fence-rail', 1.3, 1200], tree: ['tree-gnarled', 5.2, 4000], crates: ['barrels-crates', 1.5, 3000], rack: ['tool-rack', 2, 4000], plough: ['plough', 1.4, 3000], barn: ['barn-timber', 9, 7000],
  },
  // The sails are a piece of their own, resting on their hub, so that they can turn.
  mill: {
    mill: ['windmill-timber', 3.1, 6000, { turn: 24, is: ([x, y, z]) => !(z > 0.385 && y > 0.5) && !(y < 0.04 && Math.hypot(x, z) > 0.62), top: 1.55 }],
    sails: ['windmill-timber', 3.1, 2600, { turn: 24, is: ([, y, z]) => z > 0.385 && y > 0.5, top: 1.55, hub: [-0.09, 1.227, 0.45] }],
  },
  chapel: { chapel: ['chapel-ruin', 10, 8000] },
  livestock: { pony: ['horse', 2.05, 6000], hen: ['hen', 0.62, 1500], sheep: ['sheep', 1.15, 2500], pig: ['pig', 0.95, 2200], goose: ['goose', 0.95, 1500] },
  // For The Door, where the whole farm sits in the yard at once: the same animals with far less detail.
  crowd: { hen: ['hen', 0.62, 420], goose: ['goose', 0.95, 480], sheep: ['sheep', 1.15, 850], pig: ['pig', 0.95, 800], dog: ['dog', 1.0, 900], calf: ['cow', 1.15, 950], pony: ['horse', 2.05, 1500] },
  house: { farmhouse: ['farmhouse-brick', 9.6, 8000] },
};

async function buildSet(name) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(name);
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  for (const [key, [from, tall, tris, part]] of Object.entries(SETS[name])) {
    const { points, index, material: source } = await read(from);
    if (part) {
      const a = (part.turn * Math.PI) / 180, spin = ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
      for (const v of points) { v.p = spin(v.p); v.n = spin(v.n); }
    }
    const list = shrink(points, part ? keep({ points, index }, (v) => part.is(v.p)) : index, tris, name === 'crowd');
    const used = [...new Set(list)], move = new Map(used.map((v, i) => [v, i])), size = tall / (part?.top ?? Math.max(...used.map((i) => points[i].p[1])));
    if (part?.hub) for (const i of used) points[i].p = points[i].p.map((v, k) => v - part.hub[k]);
    const material = doc.createMaterial(key).setRoughnessFactor(source.getRoughnessFactor()).setMetallicFactor(source.getMetallicFactor());
    for (const [slot, wide] of [['BaseColor', name === 'crowd' ? 256 : ['barn', 'pony', 'mill', 'farmhouse', 'chapel'].includes(key) ? 640 : 384], ['Normal', name === 'crowd' ? 128 : 256], ['MetallicRoughness', 128]]) {
      const texture = source[`get${slot}Texture`]();
      if (texture) material[`set${slot}Texture`](doc.createTexture(slot).setImage(new Uint8Array(await sharp(Buffer.from(texture.getImage())).resize(wide, wide, { fit: 'fill' }).webp({ quality: 76 }).toBuffer())).setMimeType('image/webp'));
    }
    const prim = doc.createPrimitive().setMaterial(material).setIndices(accessor('SCALAR', new Uint16Array(list.map((i) => move.get(i)))));
    for (const [semantic, field, type, k] of [['POSITION', 'p', 'VEC3', size], ['NORMAL', 'n', 'VEC3', 1], ['TEXCOORD_0', 'uv', 'VEC2', 1]]) prim.setAttribute(semantic, accessor(type, new Float32Array(used.flatMap((i) => points[i][field].map((v) => v * k)))));
    const node = doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim));
    if (part?.hub) node.setTranslation(part.hub.map((v) => v * size));
    scene.addChild(node);
  }
  await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ pattern: /^(NORMAL|TEXCOORD)/, quantizeNormal: 8, quantizeTexcoord: 12 }));
  await io.write(`assets/models/${name}.glb`, doc);
  await squeeze(`assets/models/${name}.glb`);
  console.log(`${name}: ${Math.round((await stat(`assets/models/${name}.glb`)).size / 1024)} KB`);
}

/**
 * Pieces that share one picture, so that a place can join as many as it likes and still draw them all at once. Each entry is [community model, height, triangles, turn].
 * `tile` is how wide each piece's part of the picture is.
 */
const ATLASES = {
  relics: { tile: 448, pieces: {
    tracery: ['arch-tracery', 7, 2600], mossarch: ['arch-mossy', 4.6, 2200], arches: ['arches-ivy', 3.4, 3600], church: ['church-ruin', 8.6, 4200],
    crypt: ['crypt', 3.6, 2600], graves: ['graves', 2.1, 2600], tower: ['tower-ruin', 11, 3800], hangtree: ['tree-hanging', 6.4, 3800],
    rootree: ['tree-roots', 5.4, 3600], well: ['well-stone', 2.3, 1500], stook: ['sheaf-stook', 1.7, 1100], pot: ['campfire-pot', 1.7, 1300],
    lantern: ['lantern-post', 3.1, 1100], scarecrow: ['scarecrow', 2.3, 1300], mine: ['mine-mouth', 4.4, 2400], cliff: ['cliff', 5, 2200],
  } },
  herd: { tile: 256, pieces: {
    hen: ['hen', 0.62, 480], rooster: ['rooster-black', 0.82, 1000], goose: ['goose', 0.95, 520], sheep: ['sheep', 1.12, 950],
    pig: ['pig', 0.95, 1000], cow: ['cow-brown', 1.75, 1500, 90], dog: ['dog', 0.95, 850], calf: ['cow', 1.1, 950],
  } },
};

async function buildAtlas(name) {
  const { tile, pieces } = ATLASES[name], keys = Object.keys(pieces), across = Math.ceil(Math.sqrt(keys.length)), down = Math.ceil(keys.length / across);
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(name), pictures = { BaseColor: [], Normal: [] };
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const material = doc.createMaterial(name).setRoughnessFactor(0.9).setMetallicFactor(0);
  for (const [i, key] of keys.entries()) {
    const [from, tall, tris, turn = 0] = pieces[key], { points, index, material: source } = await read(from), col = i % across, row = Math.floor(i / across);
    const a = (turn * Math.PI) / 180, spin = ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
    const list = shrink(points, index, tris, true), used = [...new Set(list)], move = new Map(used.map((v, k) => [v, k])), size = tall / Math.max(...used.map((k) => points[k].p[1]));
    const inside = (v) => Math.min(0.998, Math.max(0.002, v));
    const prim = doc.createPrimitive().setMaterial(material).setIndices(accessor('SCALAR', new Uint16Array(list.map((k) => move.get(k)))));
    prim.setAttribute('POSITION', accessor('VEC3', new Float32Array(used.flatMap((k) => spin(points[k].p).map((v) => v * size)))));
    prim.setAttribute('NORMAL', accessor('VEC3', new Float32Array(used.flatMap((k) => spin(points[k].n)))));
    prim.setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(used.flatMap((k) => [(col + inside(points[k].uv[0])) / across, (row + inside(points[k].uv[1])) / down]))));
    scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)));
    for (const [slot, wide] of [['BaseColor', tile], ['Normal', tile / 2]]) {
      const texture = source[`get${slot}Texture`]();
      if (texture) pictures[slot].push({ input: await sharp(Buffer.from(texture.getImage())).resize(wide, wide, { fit: 'fill' }).removeAlpha().png().toBuffer(), left: col * wide, top: row * wide });
    }
  }
  for (const [slot, wide, background] of [['BaseColor', tile, '#444444'], ['Normal', tile / 2, '#8080ff']]) {
    const picture = await sharp({ create: { width: across * wide, height: down * wide, channels: 3, background } }).composite(pictures[slot]).webp({ quality: slot === 'Normal' ? 40 : 52, effort: 6 }).toBuffer();
    material[`set${slot}Texture`](doc.createTexture(slot).setImage(new Uint8Array(picture)).setMimeType('image/webp'));
  }
  await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ pattern: /^(NORMAL|TEXCOORD)/, quantizeNormal: 8, quantizeTexcoord: 14 }));
  await io.write(`assets/models/${name}.glb`, doc);
  await squeeze(`assets/models/${name}.glb`);
  console.log(`${name}: ${Math.round((await stat(`assets/models/${name}.glb`)).size / 1024)} KB`);
}

for (const name of process.argv.length > 2 ? process.argv.slice(2) : [...Object.keys(CAST), ...Object.keys(SETS), ...Object.keys(ATLASES)]) await (ATLASES[name] ? buildAtlas(name) : SETS[name] ? buildSet(name) : build(name));
