// The farmhouse at night, downstairs: small dark rooms, thick carpets, thin floorboards, and cold light under one door.
import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_COUNT } from '../../missions/count.js';
import { Pile } from '../yard.js';
import { FLOOR, board, pickFrom } from './pieces.js';

const BOARDS = ['#6f4f35', '#664830', '#78573b'], RED = ['#6e2a2c', '#65262a', '#763034'], PANEL = '#4a3024', PAPER = ['#4d5a50', '#48554c'];

export function buildFarmhouse(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(233), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_COUNT;
  pile.add('mud', new PlaneGeometry(80, 80), '#0d0c12', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.2, -8] });
  pile.add('wood', new BoxGeometry(16.4, 0.16, 16.6), '#3b2a1e', { at: [0, -0.06, 0] });
  board(pile, between, terrain, {
    tones: BOARDS, surface: 'wood',
    lie(cell, kind, x, z) {
      const [col, row] = colRow(cell);
      // One long carpet up the hall, and the scullery's stone flags at the bottom.
      const surface = row > 6 ? 'stone' : 'wood', tone = row > 6 ? pickFrom(['#7a7672', '#6e6b68', '#85817b'], between) : pickFrom(BOARDS, between);
      pile.add(surface, new CylinderGeometry(0.93, 0.98, 0.18, 6), tone, { at: [x, 0.07, z] });
      if (row <= 6 && kind !== 'wall') {
        for (const o of [-0.45, 0, 0.45]) pile.add('wood', new BoxGeometry(1.35 - Math.abs(o) * 0.8, 0.012, 0.025), '#3c281a', { at: [x, FLOOR + 0.005, z + o] });
        if (col === 0 || col === 6) pile.add('soft', new CylinderGeometry(0.72, 0.72, 0.03, 6), pickFrom(RED, between), { at: [x, FLOOR + 0.012, z] });
      }
      return true;
    },
  });
  terrain.forEach((kind, cell) => { if (kind === 'wall') partition(pile, between, spot(cell), cell); });
  outside(pile, between);
  furniture(pile, between);
  pile.build(kit, root);
  root.add(kit.sky(new SphereGeometry(85, 32, 20)));
  const x = spot(3).x, door = spot(cellAt(3, 0));
  return {
    root,
    lights: { shed: new Vector3(door.x, 1.5, -7), lamps: [new Vector3(-6, 2.6, 2.2), new Vector3(5.6, 2.4, 6.4)], colors: ['#b9cfff', '#b9cfff', '#ffb35c'] },
    // Those who wake go out the back, and those who run go out by the front.
    exits: [{ cell: cellAt(3, 8), points: [[spot(cellAt(3, 8)).x, 7.6], [spot(cellAt(3, 8)).x, 10], [spot(cellAt(3, 8)).x + 2, 18]] }, { cell: cellAt(0, 0), points: [[-6.8, -6.2], [-9, -6.4], [-14, -9]] }, { cell: cellAt(6, 0), points: [[6.6, -6.2], [9, -6.4], [14, -9]] }],
    wayOut: [[x, 7.6], [x, 18]],
    air: { sky: ['#070a14', '#0d1120', '#161a2a'], stars: 0.4, moon: ['#a9bfff', 2.5], rim: ['#9db8ff', 1.1], fill: ['#8894c0', '#5c4436', 1.2], fog: '#0f1220' },
    // Every lamp in the house, once it wakes.
    warmer: { moon: ['#e4ecff', 3.8], rim: ['#dfe8ff', 2.4], fill: ['#c8d4f4', '#74605a', 1.6], fog: '#262c40' },
    warmth: ({ goal }) => (goal.awake ? 1 : 0),
  };
}

/** An inside wall, cut away at the height of a chair rail so that nobody is hidden. */
export function partition(pile, between, { x, z }, cell) {
  pile.add('soft', new BoxGeometry(1.72, 1.3, 0.62), PAPER[cell % 2], { at: [x, 0.8, z] });
  pile.add('wood', new BoxGeometry(1.76, 0.5, 0.7), PANEL, { at: [x, 0.38, z] });
  pile.add('wood', new BoxGeometry(1.8, 0.12, 0.76), '#7d5636', { at: [x, 1.5, z] });
  if (cell % 3 === 0) return;
  // What stands on it: a clock, a vase, a candlestick with no candle.
  if (cell % 3 === 1) { pile.add('brass', new CylinderGeometry(0.05, 0.16, 0.42, 8), '#c9984a', { at: [x + 0.3, 1.76, z] }); pile.add('soft', new CylinderGeometry(0.045, 0.045, 0.2, 6), '#e8e2d2', { at: [x + 0.3, 2.05, z] }); }
  else { pile.add('soft', new SphereGeometry(0.2, 10, 8), pickFrom(['#3f5f7a', '#7a4a3a'], between), { at: [x - 0.25, 1.78, z] }); pile.add('soft', new CylinderGeometry(0.09, 0.07, 0.2, 8), '#c9b98f', { at: [x - 0.25, 2.03, z] }); }
}

/** The outer walls: tall at the back, with the portraits, and low down the sides. */
function outside(pile, between) {
  const z = -7.35;
  pile.add('soft', new BoxGeometry(16.2, 4.6, 0.3), '#3f4b45', { at: [0, 2.3, z - 0.3] });
  pile.add('wood', new BoxGeometry(16.2, 1.1, 0.2), PANEL, { at: [0, 0.65, z - 0.06] });
  for (const y of [1.24, 4.5]) pile.add('wood', new BoxGeometry(16.2, 0.16, 0.3), '#7d5636', { at: [0, y, z - 0.04] });
  // The dining room door is shut. The light under it is white.
  const x = spot(3).x;
  pile.add('wood', new BoxGeometry(2, 3.4, 0.2), '#5a3522', { at: [x, 1.8, z] });
  for (const s of [-1, 1]) { pile.add('wood', new BoxGeometry(0.2, 3.5, 0.34), '#8a6240', { at: [x + s * 1.06, 1.8, z + 0.02] }); for (const y of [1, 2.5]) pile.add('wood', new BoxGeometry(0.7, 1.1, 0.06), '#6b4230', { at: [x + s * 0.45, y, z + 0.12] }); }
  pile.add('wood', new BoxGeometry(2.4, 0.24, 0.36), '#8a6240', { at: [x, 3.6, z + 0.02] });
  pile.add('cold', new BoxGeometry(1.9, 0.1, 0.08), '#ffffff', { at: [x, 0.2, z + 0.14] });
  pile.add('brass', new SphereGeometry(0.08, 8, 6), '#d8a855', { at: [x + 0.7, 1.7, z + 0.2] });
  // Four generations of Thrales. The last picture is nearly black.
  [[-5.4, '#6a5a48', '#c79a7c'], [-3.1, '#4f4436', '#b98a6c'], [2.3, '#3a3228', '#8d6a52'], [4.6, '#1c1814', '#3a2c24']].forEach(([at, back, face]) => {
    pile.add('brass', new BoxGeometry(1.25, 1.65, 0.1), '#a87f3a', { at: [at, 2.75, z - 0.06] });
    pile.add('soft', new BoxGeometry(1.02, 1.42, 0.12), back, { at: [at, 2.75, z - 0.04] });
    pile.add('soft', new BoxGeometry(0.66, 0.5, 0.13), '#2a1f1c', { at: [at, 2.3, z - 0.03] });
    pile.add('soft', new SphereGeometry(0.19, 9, 7), face, { at: [at, 2.82, z + 0.02], scale: [1, 1.2, 0.3] });
  });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) pile.add('soft', new BoxGeometry(0.4, between(0.98, 1.02), 1.72), PAPER[k % 2], { at: [s * 7.3, 0.5, -6.6 + k * 1.66] });
    pile.add('wood', new BoxGeometry(0.54, 0.14, 15), '#7d5636', { at: [s * 7.3, 1.06, 0] });
    // The back stairs come down on both sides.
    for (let k = 0; k < 6; k++) pile.add('wood', new BoxGeometry(0.42, 0.3 + k * 0.34, 1.4), k % 2 ? '#6f4f35' : '#78573b', { at: [s * (7.05 + k * 0.42), 0.15 + k * 0.17, -5.9] });
  }
}

function furniture(pile, between) {
  // A lamp that is white, because all of them are now, and one candle that isn't.
  pile.add('wood', new CylinderGeometry(0.42, 0.42, 0.07, 14), '#6b3a22', { at: [-6.5, 0.9, 2.4] }); pile.add('wood', new CylinderGeometry(0.06, 0.22, 0.86, 8), '#5a2f1c', { at: [-6.5, 0.46, 2.4] });
  pile.add('brass', new CylinderGeometry(0.1, 0.17, 0.26, 10), '#b98a3e', { at: [-6.5, 1.06, 2.4] }); pile.add('cold', new SphereGeometry(0.17, 10, 8), '#ffffff', { at: [-6.5, 1.36, 2.4] });
  pile.add('wood', new BoxGeometry(0.7, 0.9, 1.3), '#6b4a2c', { at: [6.6, 0.45, 6.4] }); pile.add('soft', new CylinderGeometry(0.05, 0.06, 0.3, 7), '#e8e2d2', { at: [6.5, 1.06, 6.3] }); pile.add('glow', new SphereGeometry(0.06, 7, 6), '#ffb04a', { at: [6.5, 1.28, 6.3], scale: [0.8, 1.7, 0.8] });
  // The scullery: a copper, some pans and a mop.
  pile.add('brass', new CylinderGeometry(0.5, 0.42, 0.7, 14), '#b9743e', { at: [-6.5, 0.4, 6.4] }); pile.add('brass', new TorusGeometry(0.5, 0.05, 6, 18), '#d08a50', { at: [-6.5, 0.75, 6.4], turn: [Math.PI / 2, 0, 0] });
  pile.add('wood', new CylinderGeometry(0.03, 0.03, 1.7, 5), '#a08058', { at: [-6.9, 0.9, 7.2], turn: [0, 0, 0.2] });
  for (const [x, z] of [[-6.6, -3.4], [6.6, -1.6], [6.6, 1.5]]) {
    pile.add('soft', new BoxGeometry(0.66, 0.2, 0.7), '#7a3236', { at: [x, 0.55, z] }); pile.add('soft', new BoxGeometry(0.14, 0.8, 0.7), '#6e2a2c', { at: [x + Math.sign(x) * 0.3, 0.95, z] });
    for (const a of [-0.25, 0.25]) for (const b of [-0.28, 0.28]) pile.add('wood', new CylinderGeometry(0.04, 0.04, 0.46, 5), '#4a2a1a', { at: [x + a, 0.23, z + b] });
  }
  for (let i = 0; i < 5; i++) pile.add('iron', new CylinderGeometry(0.16, 0.13, 0.12, 10), '#5b5f67', { at: [-1.6 + i * 0.7, 0.24, 7.5], turn: [between(-0.1, 0.1), 0, 0] });
}
