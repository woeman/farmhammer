// A white bowl of chalk under a low red sun.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { CHALK_QUARRY } from '../../missions/chalk-quarry.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, board, lamp, land, pickFrom, stones, tufts } from './pieces.js';

const CHALK = ['#d8d1c0', '#cbc3b0', '#e2dccd', '#bfb7a5'];

export function buildQuarry(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(63), between = (a, b) => a + random() * (b - a);
  const { terrain } = CHALK_QUARRY;
  land(pile, '#857d6c');
  board(pile, between, terrain, { tones: ['#a8a08e', '#9d9584', '#b1a996', '#958d7d'], rise: '#c9c2b0', rough: '#857d6c' });
  const block = (x, y, z, w, h, d, turn = 0) => pile.add('stone', new BoxGeometry(w, h, d), pickFrom(CHALK, between), { at: [x, y, z], turn: [0, turn, 0] });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') { block(x, 0.8, z, 1.6, 1.6, 1.5, between(-0.1, 0.1)); block(x + 0.15, 1.9, z - 0.1, 1.2, 0.7, 1.1, between(-0.3, 0.3)); }
    if (kind === 'bale') { pile.put('crates', x, FLOOR, z, between(-0.3, 0.3), 0.85); }
    if (kind === 'rough') stones(pile, between, x, z, { count: 10, color: '#cbc3b0', size: [0.12, 0.28] });
    else if (kind !== 'wall' && between(0, 1) < 0.35) stones(pile, between, x, z, { count: 2, color: '#e2dccd', size: [0.05, 0.1], y: kind === 'step' ? 0.58 : 0.17 });
  });
  // The cut faces, in steps. They are low beside the board and rise behind it.
  for (const s of [-1, 1]) for (let z = -9; z < 9; z += 1.7) {
    const back = Math.max(0, -z / 9);
    block(s * 8.7, 0.7, z, 2, 1.5 + back, 1.66); block(s * 10.4, 1.4 + back, z, 1.8, 2.8 + back * 2, 1.66);
    if (between(0, 1) < 0.5) stones(pile, between, s * 7.4, z, { count: 6, color: '#d8d1c0', size: [0.1, 0.32], y: 0.05 });
    tufts(pile, between, s * 10.4, z, { count: 6, y: 2.8 + back * 2, tall: 0.5, color: '#6d7a42' });
  }
  for (let x = -11; x <= 11; x += 1.9) {
    if (Math.abs(x - 0.6) < 2.6) continue; // The cart road in.
    block(x, 1.2, -10, 1.86, 2.6, 1.8); block(x, 2.6, -11.6, 1.86, 5.4 + between(-0.4, 0.4), 1.8);
    tufts(pile, between, x, -11.6, { count: 7, y: 5.2, tall: 0.6, color: '#6d7a42' });
  }
  // A crane, sledges and tools. Everything has gone white.
  pile.add('wood', new CylinderGeometry(0.14, 0.2, 5.4, 7), '#9a8a68', { at: [7.6, 2.7, -7.6] });
  pile.add('wood', new CylinderGeometry(0.1, 0.13, 4.2, 6), '#a8987a', { at: [6.2, 4.6, -7.4], turn: [0, 0, 1.05] });
  pile.add('iron', new CylinderGeometry(0.025, 0.025, 2.6, 4), '#55585e', { at: [4.4, 4.2, -7.4] });
  block(4.4, 2.6, -7.4, 0.9, 0.6, 0.7, 0.3);
  for (const [x, z, turn] of [[-6.9, 7.6, 0.3], [6.9, 7.9, -0.5]]) {
    for (const o of [-0.4, 0.4]) pile.add('wood', new BoxGeometry(0.16, 0.16, 2), '#8c7a58', { at: [x + o, 0.12, z], turn: [0, turn, 0] });
    block(x, 0.5, z, 1, 0.5, 1.2, turn);
  }
  pile.put('rack', -7.1, 0, -6.6, 1.1);
  lamp(pile, -6.9, -8.2); lamp(pile, 7.3, 4.4);
  pile.add('stone', new IcosahedronGeometry(0.8, 0), '#d8d1c0', { at: [-7.6, 0.3, 4.6] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(4.4, 4, -7), lamps: [new Vector3(-6.9, 3.4, -8.2), new Vector3(7.3, 3.4, 4.4)] },
    wayOut: [[0.6, -8.8], [0.6, -13], [-2, -24], [-6, -40]],
    air: { sky: ['#2b2438', '#8a4238', '#ff8a4a'], stars: 0.2, moon: ['#ffdcb8', 2.1], rim: ['#ff7a42', 2.2], fill: ['#8f97b4', '#5c5048', 0.8], fog: '#4c3a3e' },
  };
}
