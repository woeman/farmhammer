// The gatehouse from the road, before dawn. The gate is freshly painted and shut, and the ways in are the broken ends of the wall.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_OPEN_GATE } from '../../missions/the-open-gate.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, bale, board, hedge, lamp, land, pickFrom, stones, tufts, wall } from './pieces.js';

const SETTS = ['#7a7468', '#6e6a62', '#857c6c', '#776c5b'], VERGE = ['#5b6147', '#545b42', '#62684c'];

export function buildOuterGate(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(306), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_OPEN_GATE, gate = spot(cellAt(3, 4));
  land(pile, '#383a2c');
  board(pile, between, terrain, {
    tones: SETTS,
    lie(cell, kind, x, z) {
      const [col, row] = colRow(cell);
      if (row < 4 || kind === 'rough') return false;
      const road = Math.abs(x - gate.x) < 1.8;
      pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.18, 6), road ? pickFrom(['#7d6547', '#745d41', '#846b4c'], between) : pickFrom(VERGE, between), { at: [x, 0.07, z] });
      if (!road && kind === 'open') tufts(pile, between, x, z, { count: 6, color: '#7c8258' });
      if (road && col === 3) for (const s of [-0.4, 0.4]) pile.add('water', new BoxGeometry(0.13, 0.02, 0.9), '#2c3846', { at: [x + s, FLOOR + 0.004, z] });
      return true;
    },
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'bale') bale(pile, x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'cart') pile.put('crates', x, FLOOR, z, between(-0.4, 0.4), 0.78);
    if (kind === 'rough') stones(pile, between, x, z, { count: 11, size: [0.12, 0.32], color: '#7a7368' });
    if (kind === 'wall' && cell !== cellAt(3, 4)) block(pile, between, x, z);
  });
  // The towers on each side of the gate, low enough to see over.
  for (const s of [-1, 1]) {
    const x = gate.x + s * 1.35;
    pile.add('stone', new BoxGeometry(0.7, 2.3, 1.3), '#6d675e', { at: [x, 1.15, gate.z] });
    pile.add('stone', new BoxGeometry(0.86, 0.2, 1.46), '#8a8170', { at: [x, 2.38, gate.z] });
    pile.add('iron', new CylinderGeometry(0.03, 0.03, 0.4, 5), '#2d2f34', { at: [x, 2.66, gate.z + 0.3] });
    pile.add('cold', new CylinderGeometry(0.13, 0.1, 0.3, 6), '#ffffff', { at: [x, 2.92, gate.z + 0.3] });
    pile.add('iron', new ConeGeometry(0.2, 0.2, 6), '#2d2f34', { at: [x, 3.16, gate.z + 0.3] });
    wall(pile, between, s * 7.6, gate.z, s * 15, gate.z, 1.8, { thick: 1, posts: false });
    wall(pile, between, s * 7.7, -7.8, s * 7.7, gate.z - 1, 1.3, { posts: false });
    hedge(pile, between, s * 7.8, 1.6, s * 7.8, 8.4);
  }
  lamp(pile, -6.9, -5.2); lamp(pile, 7, -3.4);
  pile.put('barn', -11, -0.1, -19, 0.4); pile.put('tree', 10.6, 0, 6.5, 1.4, 0.9); pile.put('tree', -10.8, 0, 4, 2.6, 0.85);
  pile.build(kit, root);
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(gate.x, 2.8, gate.z + 1.8), lamps: [new Vector3(-6.9, 3.4, -5.2), new Vector3(7, 3.4, -3.4)] },
    exits: [{ cell: cellAt(1, 0), points: [[spot(1).x, -8.4], [-5, -13], [-9, -22]] }, { cell: cellAt(5, 0), points: [[spot(5).x, -8.4], [5, -13], [7, -24]] }],
    wayOut: [[0, -8.4], [0, -13], [1, -24]],
    air: { sky: ['#1a2744', '#4a4a66', '#a06a58'], stars: 0.5, moon: ['#b9c8f4', 2.8], rim: ['#ff9d6a', 1.7], fill: ['#8b9ccc', '#5a4a3c', 1.25], fog: '#3c3d52' },
    // Clarion brings the sun up exactly on time.
    warmer: { sky: ['#5d86ba', '#f3c294', '#ffe0a4'], stars: 0, moon: ['#ffe4b8', 4.4], rim: ['#ffc070', 4], fill: ['#cfd6e8', '#8a6a44', 1.8], fog: '#c79f82' },
    warmth: ({ round, over }) => (over === 'won' ? 1 : Math.min(0.5, Math.max(0, round - 1) * 0.1)),
  };
}

function block(pile, between, x, z) {
  for (let y = 0; y < 3; y++) for (let k = 0; k < 2; k++) pile.add('stone', new BoxGeometry(0.88, 0.5, between(1.05, 1.2)), pickFrom(['#6a655d', '#5f5b55', '#756d61'], between), { at: [x + (k - 0.5) * 0.9 + (y % 2 ? 0.12 : -0.08), 0.32 + y * 0.52, z] });
  pile.add('stone', new BoxGeometry(1.86, 0.16, 1.26), '#8a8170', { at: [x, 1.68, z] });
}
