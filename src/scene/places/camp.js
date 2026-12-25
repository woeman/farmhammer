// The Company's camp on a clear, still night: grey tents, a tea urn, and pools of lamplight to stay out of.
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { COMPANY_CAMP } from '../../missions/company-camp.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, main, rib, sentinel, strew } from './gothic.js';
import { FLOOR, hedge, lamp, pickFrom, risers, stones, tufts, wheel } from './pieces.js';
import { setUp } from './setting.js';

const CANVAS = ['#5a5f6a', '#646a74', '#525762'];

/** A ridge tent, `long` from end to end, with a warm glow through its door if someone is in. */
function tent(pile, x, z, { long = 2.7, wide = 1.7, high = 1.6, turn = 0, tone = CANVAS[0], lit = false }) {
  const w = wide / 2, l = long / 2, y = FLOOR;
  const faces = [[-l, 0, w], [l, 0, w], [l, high, 0], [-l, 0, w], [l, high, 0], [-l, high, 0], [l, 0, -w], [-l, 0, -w], [-l, high, 0], [l, 0, -w], [-l, high, 0], [l, high, 0], [l, 0, w], [l, 0, -w], [l, high, 0], [-l, 0, -w], [-l, 0, w], [-l, high, 0]];
  const cloth = new BufferGeometry();
  cloth.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat()), 3));
  cloth.computeVertexNormals();
  pile.add('soft', cloth, tone, { at: [x, y, z], turn: [0, turn, 0] });
  const seam = (dx, s) => { const [sx, sz] = at(dx, s * w * 0.5); pile.add('soft', new BoxGeometry(0.035, Math.hypot(w, high), 0.03), '#3c404a', { at: [sx, y + high / 2 + 0.01, sz], turn: [-s * Math.atan2(w, high), turn, 0] }); };
  const at = (dx, dz) => [x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)];
  // Poles, guy ropes and pegs.
  for (const s of [-1, 1]) {
    const [px, pz] = at(s * (l + 0.03), 0);
    pile.add('wood', new CylinderGeometry(0.035, 0.035, high + 0.3, 5), '#6a5238', { at: [px, y + high / 2 + 0.12, pz] });
    for (const o of [-1, 1]) { const [gx, gz] = at(s * (l - 0.15), o * (w + 0.14)); pile.add('wood', new CylinderGeometry(0.025, 0.02, 0.24, 4), '#4d3820', { at: [gx, y + 0.08, gz], turn: [o * 0.4, turn, 0] }); }
  }
  pile.add('soft', new BoxGeometry(long + 0.06, 0.05, 0.1), '#5f646e', { at: [x, y + high, z], turn: [0, turn, 0] });
  for (const dx of [-l * 0.36, l * 0.36]) for (const s of [-1, 1]) seam(dx, s);
  if (!lit) return;
  const [dx, dz] = at(0.35, w * 0.52);
  pile.add('glow', new ConeGeometry(0.22, 0.72, 3), '#ffb04a', { at: [dx, y + 0.42, dz + 0.06], turn: [-0.45, turn, 0], scale: [1, 1, 0.12] });
}

/** A stool, a hat and somebody's boots. */
function stool(pile, x, z) {
  pile.add('wood', new CylinderGeometry(0.2, 0.2, 0.06, 9), '#7a5c38', { at: [x, FLOOR + 0.38, z] });
  for (let k = 0; k < 3; k++) pile.add('wood', new CylinderGeometry(0.025, 0.03, 0.4, 4), '#5f4526', { at: [x + Math.cos(k * 2.1) * 0.14, FLOOR + 0.18, z + Math.sin(k * 2.1) * 0.14] });
}

export function buildCamp(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(66), between = (a, b) => a + random() * (b - a), { terrain } = COMPANY_CAMP;
  risers(pile, between, terrain, { surface: 'mud', tones: ['#4a4632'] });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), [col, row] = colRow(cell);
    if (kind === 'bale') pile.put('crates', x, FLOOR, z, between(-0.5, 0.5), 0.72);
    if (kind === 'cart' && terrain[cell - 1] !== 'cart') {
      if (terrain[cell + 1] === 'cart') tent(pile, x + 0.866, z, { tone: CANVAS[col % 3], lit: col < 3 });
      else tent(pile, x, z, { long: 1.45, wide: 1.45, high: 1.45, tone: CANVAS[row % 3], lit: true, turn: Math.PI / 2 });
    }
    if (kind === 'trough') { // The surveyor's own desk, which goes everywhere with him.
      pile.add('wood', new BoxGeometry(1.3, 0.08, 0.7), '#8a6a42', { at: [x, FLOOR + 0.72, z] });
      for (const [dx, dz] of [[-0.55, -0.27], [0.55, -0.27], [-0.55, 0.27], [0.55, 0.27]]) pile.add('wood', new BoxGeometry(0.07, 0.72, 0.07), '#5f4526', { at: [x + dx, FLOOR + 0.36, z + dz] });
      pile.add('soft', new CylinderGeometry(0.11, 0.11, 0.16, 10), '#d9d4c4', { at: [x + 0.4, FLOOR + 0.84, z + 0.1] });
      pile.add('glow', new CylinderGeometry(0.09, 0.09, 0.24, 6), '#ffb04a', { at: [x - 0.42, FLOOR + 0.9, z] });
      pile.add('iron', new ConeGeometry(0.15, 0.14, 6), '#2d2f34', { at: [x - 0.42, FLOOR + 1.08, z] });
      stool(pile, x + 0.1, z + 0.62);
    }
    if (kind === 'rough') { tufts(pile, between, x, z, { count: 12, tall: 0.5, y: 0.08, color: '#7a7c54' }); stones(pile, between, x, z, { count: 3 }); }
    if (kind === 'open' && col !== 3) tufts(pile, between, x, z, { count: 3, tall: 0.2, color: '#6d7350' });
  });
  // More of the camp on both sides: tents, a cook fire that has gone low, washing, and a sign about the washing.
  for (const s of [-1, 1]) for (const [z, turn] of [[-5.4, 0.1], [-1.4, -0.12], [2.8, 0.08]]) tent(pile, s * 9, z, { turn: Math.PI / 2 + s * turn, tone: pickFrom(CANVAS, between), lit: z < 0, long: 2.5 });
  for (const x of [-4.6, 0.4, 5]) tent(pile, x, -10.4, { tone: pickFrom(CANVAS, between), long: 3, lit: x > 4 });
  for (let i = 0; i < 7; i++) pile.add('stone', new IcosahedronGeometry(0.16, 0), '#5d5952', { at: [-6.9 + Math.cos(i * 0.9) * 0.45, 0.08, 1 + Math.sin(i * 0.9) * 0.45] });
  pile.add('glow', new IcosahedronGeometry(0.2, 0), '#ffb04a', { at: [-6.9, 0.1, 1], scale: [1.2, 0.5, 1.2] });
  for (const z of [-3.6, -0.6]) pile.add('wood', new CylinderGeometry(0.05, 0.06, 2, 5), '#6a5238', { at: [6.7, 1, z] });
  pile.add('hay', new CylinderGeometry(0.015, 0.015, 3, 4), '#c9b98a', { at: [6.7, 1.85, -2.1], turn: [Math.PI / 2, 0, 0] });
  for (const [z, tone, h] of [[-3, '#8a4a3a', 0.6], [-2.3, '#c9c2b1', 0.75], [-1.5, '#4a5a74', 0.55]]) pile.add('soft', new BoxGeometry(0.04, h, 0.5), tone, { at: [6.7, 1.84 - h / 2, z] });
  pile.add('wood', new BoxGeometry(0.9, 0.5, 0.06), '#cfc8b4', { at: [6.6, 1, 6.6], turn: [0, -0.3, 0] });
  pile.add('wood', new BoxGeometry(0.08, 1.2, 0.08), '#5f4526', { at: [6.6, 0.5, 6.55] });
  hedge(pile, between, -8.6, 7.4, -7, 9.4, { high: 1 }); hedge(pile, between, 8.6, 7.4, 7.4, 9.4, { high: 1 });
  lamp(pile, -6.4, -3.4); lamp(pile, 6.5, 2.3);
  pile.fires.push([-6.9, 0.5, 1, 0.5]);
  // They pitched it in front of something they had not read about, because the ground was level.
  front(pile, 0.4, -13.4, { wide: 8, high: 10, light: 'cold' });
  for (const s of [-1, 1]) { sentinel(pile, s * 5.6, -12, { turn: -s * 0.3, k: 1.1, light: 'cold' }); rib(pile, s * 10.6, -4, s, { high: 8, light: 'cold' }); rib(pile, s * 10.6, 2, s, { high: 7.4, light: 'cold' }); main(pile, s * 7.6, -12.6, s * 16, -12.6, { light: 'cold' }); banner(pile, between, s * 6.8, -7.2, 5, { color: '#2c3346', long: 2.6 }); }
  const path = (cell, kind, col, row) => col === 3 && kind === 'open' && row < 7;
  strew(pile, [['pot', -4.2, 2.1], ['well', 4.4, 2.3, 0.5], ['lantern', -1.8, 3, 2.2, 0.85], ['graves', 6.8, -2.2, -0.5], ['hangtree', -7.4, -2.4, 0.8]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'grass', colors: ['#17202c', '#2c3836'] }, tile: { is: 'grass', colors: ['#28343c', '#45503f'] }, other: { is: 'planks', wide: 3.4, colors: ['#3c3026', '#665340'] }, cover: (cell, kind, col, row) => (path(cell, kind, col, row) ? 'other' : 'tile'), joint: 0.9, frames: 0.45, wet: 0.5, water: 0.1, outside: 0.7,
      windows: [[0.4, -12.4, 1.8, 8], [-2.7, -12.4, 0.5, 5], [3.5, -12.4, 0.5, 5]], windowColors: ['#8fb4ff', '#8fb4ff'], places: { other: [[0.4, -9, 0.9, 3.4, 1]], dark: [[-9, -1, 2, 7, 0.55], [9, -1, 2, 7, 0.55]] } },
    mist: 1, drift: ['fireflies'], cold: [[0.4, 4, -13.2, 6.5]], shafts: { windows: [[0.4, 1, 6.4, -13.2, 1.9, 8]], color: '#7fa4ff', strength: 0.12 },
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(spot(24).x, 2.6, spot(24).z), lamps: [new Vector3(-6.4, 3.4, -3.4), new Vector3(6.5, 3.4, 2.3)] },
    wild: { herd: ['dog', 'dog', 'hen', 'hen', 'goose', 'pig'], birds: { kind: 'rooks', count: 12 } },
    wayOut: [[0, -8.4], [0.8, -13], [4, -24], [9, -40]],
    air: { sky: ['#03060f', '#101d38', '#2c3048'], clouds: 1, rift: 0.4, moon: ['#8fb0ff', 3], rim: ['#ff9d4c', 1.6], fill: ['#46609c', '#2a281e', 1], fog: '#0e1628', finish: { haze: 1.5, light: 1.4, contrast: 1.2, color: 1.04, shade: '#02040a', glow: 0.8 } },
    // Every lamp in the camp goes up at once.
    warmer: { moon: ['#ffd9a8', 3.2], rim: ['#ffa050', 3], fill: ['#b0a4a0', '#6a5030', 1.5], fog: '#3a3034' },
    warmth: ({ goal }) => (goal.alarm ? 0.8 : 0),
  };
}

/* ---------- The four jobs ---------- */

const barrel = (pile, x, z, y = 0, tone = '#6b4a2c') => {
  pile.add('wood', new CylinderGeometry(0.25, 0.25, 0.62, 10), tone, { at: [x, y + 0.31, z] });
  for (const o of [0.14, 0.48]) pile.add('iron', new TorusGeometry(0.255, 0.025, 5, 14), '#33353a', { at: [x, y + o, z], turn: [Math.PI / 2, 0, 0] });
};

/** What stands on each job's hex, before and after someone has seen to it. Each adds to a Pile, at 0, 0. */
export const JOB_THINGS = {
  powder(pile, done) {
    for (const [x, z] of [[-0.32, -0.2], [0.3, -0.24], [0, 0.3]]) barrel(pile, x, z);
    barrel(pile, 0, -0.05, 0.62);
    pile.add('soft', new BoxGeometry(0.3, 0.2, 0.02), '#c0402a', { at: [0, 0.94, 0.21] });
    if (!done) return;
    pile.add('water', new CylinderGeometry(0.84, 0.84, 0.03, 14), '#2f4352', { at: [0, 0.02, 0] });
    pile.add('iron', new CylinderGeometry(0.2, 0.15, 0.3, 9), '#7a7f88', { at: [0.55, 0.16, 0.42], turn: [0, 0.4, 1.4] });
  },
  boiler(pile, done) {
    pile.add('iron', new CylinderGeometry(0.4, 0.4, 1.35, 14), '#3c4a44', { at: [0, 0.78, 0], turn: [0, 0, Math.PI / 2] });
    for (const o of [-0.45, 0, 0.45]) pile.add('brass', new TorusGeometry(0.41, 0.03, 6, 18), '#b98a3e', { at: [o, 0.78, 0], turn: [0, Math.PI / 2, 0] });
    pile.add('iron', new CylinderGeometry(0.11, 0.14, 0.75, 9), '#2d2f34', { at: [-0.42, 1.5, 0] });
    pile.add('brass', new SphereGeometry(0.15, 10, 8), '#d8a855', { at: [0.18, 1.2, 0] });
    for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) wheel(pile, x, 0.34, s * 0.42, { r: 0.3, surface: 'iron' });
    if (!done) { pile.add('glow', new CylinderGeometry(0.13, 0.13, 0.04, 10), '#ffb04a', { at: [0.69, 0.72, 0], turn: [0, 0, Math.PI / 2] }); return; }
    pile.add('brass', new CylinderGeometry(0.09, 0.09, 0.08, 6), '#d8a855', { at: [0.6, 0.05, 0.62] }); // Just the one.
    pile.add('water', new CylinderGeometry(0.4, 0.4, 0.03, 12), '#2f4352', { at: [0.4, 0.02, 0.1] });
  },
  plans(pile, done) {
    if (done) { pile.add('soft', new BoxGeometry(0.24, 0.01, 0.3), '#d9d4c4', { at: [0.3, 0.02, 0.4], turn: [0, 0.5, 0] }); }
    pile.add('wood', new BoxGeometry(1.1, 0.07, 0.72), '#7a5c38', { at: [0, 0.74, 0], turn: [0.16, 0, 0] });
    for (const s of [-1, 1]) for (const o of [-0.2, 0.2]) pile.add('wood', new BoxGeometry(0.06, 0.8, 0.06), '#5f4526', { at: [s * 0.42, 0.37, o], turn: [o * 1.6, 0, 0] });
    if (done) return;
    pile.add('soft', new BoxGeometry(0.9, 0.02, 0.56), '#e9e2cf', { at: [0, 0.79, 0.01], turn: [0.16, 0.06, 0] });
    for (const [x, z, w, d] of [[-0.1, 0, 0.5, 0.02], [0.1, 0.1, 0.02, 0.3], [-0.2, -0.12, 0.24, 0.02]]) pile.add('soft', new BoxGeometry(w, 0.012, d), '#44608a', { at: [x, 0.803 - z * 0.16, z], turn: [0.16, 0.06, 0] });
    pile.add('soft', new CylinderGeometry(0.05, 0.05, 0.7, 8), '#d9d4c4', { at: [0.1, 0.9, -0.28], turn: [0, 0.1, Math.PI / 2] });
  },
  urn(pile, done) {
    pile.add('wood', new BoxGeometry(1.1, 0.07, 0.7), '#8a6a42', { at: [0, 0.66, 0] });
    for (const [x, z] of [[-0.46, -0.27], [0.46, -0.27], [-0.46, 0.27], [0.46, 0.27]]) pile.add('wood', new BoxGeometry(0.07, 0.66, 0.07), '#5f4526', { at: [x, 0.33, z] });
    const tilt = done ? 1.4 : 0, y = done ? 0.95 : 1.02;
    pile.add('brass', new CylinderGeometry(0.27, 0.23, 0.62, 14), '#c39a4c', { at: [-0.16, y, 0], turn: [0, 0, tilt] });
    if (!done) { pile.add('brass', new SphereGeometry(0.26, 12, 8), '#d8b060', { at: [-0.16, 1.32, 0], scale: [1, 0.5, 1] }); pile.add('brass', new SphereGeometry(0.06, 7, 6), '#d8b060', { at: [-0.16, 1.5, 0] }); }
    for (let k = 0; k < 4; k++) pile.add('soft', new CylinderGeometry(0.07, 0.055, 0.1, 8), '#e9e2cf', { at: [0.24 + (k % 2) * 0.18, 0.74, -0.12 + Math.floor(k / 2) * 0.22] });
    if (done) pile.add('water', new CylinderGeometry(0.55, 0.55, 0.03, 12), '#5a3a22', { at: [-0.5, 0.02, 0.2] });
  },
};
