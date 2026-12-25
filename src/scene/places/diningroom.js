// The farmhouse dining room just before sunrise: one long table, a great many candles, and a glass case where the clock used to be.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, PlaneGeometry, SphereGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { MANTEL, THE_FARMHOUSE } from '../../missions/the-farmhouse.js';
import { Pile } from '../yard.js';
import { partition } from './farmhouse.js';
import { FLOOR, pickFrom } from './pieces.js';

const BOARDS = ['#7a5638', '#70502f', '#83603f'], CARPET = ['#6e2a2c', '#65262a', '#763034'], PANEL = '#4a3024', RAIL = '#7d5636';

export function buildDiningRoom(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(308), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_FARMHOUSE;
  pile.add('mud', new PlaneGeometry(80, 80), '#0d0c12', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.2, -8] });
  pile.add('wood', new BoxGeometry(16.4, 0.16, 16.6), '#3b2a1e', { at: [0, -0.06, 0] });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), [col, row] = colRow(cell), rug = row > 0 && row < 7 && col > 0 && col < 6;
    pile.add('wood', new CylinderGeometry(0.93, 0.98, 0.18, 6), pickFrom(BOARDS, between), { at: [x, 0.07, z] });
    if (rug) { pile.add('soft', new CylinderGeometry(0.9, 0.9, 0.03, 6), pickFrom(CARPET, between), { at: [x, FLOOR + 0.012, z] }); pile.add('soft', new CylinderGeometry(0.2, 0.2, 0.012, 6), '#b98a4a', { at: [x, FLOOR + 0.032, z] }); }
    if (kind === 'wall') partition(pile, between, { x, z }, cell);
    if (kind === 'bale') sideboard(pile, between, x, z);
  });
  table(pile, between);
  walls(pile, between);
  pile.build(kit, root);
  root.add(kit.sky(new SphereGeometry(85, 32, 20)));
  const door = spot(cellAt(3, 8)), hearth = spot(MANTEL);
  return {
    root,
    lights: { shed: new Vector3(hearth.x, 1.6, hearth.z + 1.2), lamps: [new Vector3(-0.2, 2.6, spot(cellAt(3, 3)).z), new Vector3(5.8, 2.4, 4.6)], colors: ['#cfe0ff', '#e4ecff', '#ffb35c'] },
    exits: [{ cell: cellAt(3, 8), points: [[door.x, 7.6], [door.x, 10], [door.x + 2, 18]] }, { cell: cellAt(0, 0), points: [[-6.8, -6.2], [-9, -6.4], [-14, -9]] }, { cell: cellAt(6, 0), points: [[6.6, -6.2], [9, -6.4], [14, -9]] }],
    wayOut: [[door.x, 7.6], [door.x, 18]],
    air: { sky: ['#1a2036', '#3a3a52', '#7a5a58'], stars: 0.2, moon: ['#dfe6ff', 3], rim: ['#b9cbff', 1.7], fill: ['#a9b4dc', '#6c5444', 1.35], fog: '#1a1c2c' },
    // Sunrise comes through the windows as the pages go by, and all at once when it is over.
    warmer: { sky: ['#6d94c4', '#f6cfa0', '#ffe6b0'], stars: 0, moon: ['#ffe2b4', 4.6], rim: ['#ffc478', 3.8], fill: ['#d8d4dc', '#9a7450', 1.8], fog: '#a88a74' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : (goal?.pages ?? 0) * 0.05 + (goal?.taken ? 0.12 : 0)),
  };
}

/** Something heavy with plates on it, chest high. */
function sideboard(pile, between, x, z) {
  pile.add('wood', new BoxGeometry(1.5, 0.95, 0.85), '#5f3a24', { at: [x, FLOOR + 0.47, z] });
  pile.add('wood', new BoxGeometry(1.62, 0.09, 0.96), '#83502f', { at: [x, FLOOR + 0.98, z] });
  for (const s of [-1, 1]) { pile.add('wood', new BoxGeometry(0.62, 0.7, 0.05), '#74482c', { at: [x + s * 0.36, FLOOR + 0.46, z + 0.44] }); pile.add('brass', new SphereGeometry(0.045, 7, 5), '#d8a855', { at: [x + s * 0.1, FLOOR + 0.5, z + 0.49] }); }
  for (let i = 0; i < 3; i++) pile.add('soft', new CylinderGeometry(0.2, 0.15, 0.05, 12), '#dfe4ec', { at: [x - 0.42, FLOOR + 1.05 + i * 0.05, z] });
  candle(pile, x + 0.42, FLOOR + 1.02, z, between(0.18, 0.3));
}

function candle(pile, x, y, z, tall) {
  pile.add('brass', new CylinderGeometry(0.05, 0.12, 0.16, 8), '#c9984a', { at: [x, y + 0.08, z] });
  pile.add('soft', new CylinderGeometry(0.04, 0.04, tall, 6), '#efe9da', { at: [x, y + 0.16 + tall / 2, z] });
  pile.add('cold', new SphereGeometry(0.055, 6, 5), '#ffffff', { at: [x, y + 0.22 + tall, z], scale: [0.8, 1.8, 0.8] });
}

/** It fills two hexes of the board, and there is a chair at each long side. */
function table(pile, between) {
  const a = spot(cellAt(2, 3)), b = spot(cellAt(3, 3)), x = (a.x + b.x) / 2, z = a.z, wide = b.x - a.x + 1.5;
  pile.add('wood', new BoxGeometry(wide, 0.12, 1.25), '#6b3a22', { at: [x, FLOOR + 0.88, z] });
  pile.add('soft', new BoxGeometry(wide * 0.94, 0.02, 0.86), '#34503f', { at: [x, FLOOR + 0.95, z] });
  for (const s of [-1, 1]) for (const t of [-0.45, 0.45]) pile.add('wood', new CylinderGeometry(0.08, 0.06, 0.86, 7), '#5a2f1c', { at: [x + s * (wide / 2 - 0.2), FLOOR + 0.43, z + t] });
  for (const dx of [-1.25, 0.2]) candle(pile, x + dx, FLOOR + 0.96, z - 0.3, between(0.16, 0.24));
  // Tea for two, and nobody has touched it.
  for (const dx of [-0.7, -0.35]) { pile.add('soft', new CylinderGeometry(0.13, 0.13, 0.02, 10), '#e8edf4', { at: [x + dx, FLOOR + 0.97, z + 0.2] }); pile.add('soft', new CylinderGeometry(0.07, 0.05, 0.1, 9), '#e8edf4', { at: [x + dx, FLOOR + 1.03, z + 0.2] }); }
}

function walls(pile, between) {
  const z = -7.35, x = spot(MANTEL).x;
  pile.add('soft', new BoxGeometry(16.2, 4.4, 0.3), '#4c3a40', { at: [0, 2.2, z - 0.3] });
  pile.add('wood', new BoxGeometry(16.2, 1.1, 0.2), PANEL, { at: [0, 0.65, z - 0.06] });
  for (const y of [1.24, 4.3]) pile.add('wood', new BoxGeometry(16.2, 0.16, 0.3), RAIL, { at: [0, y, z - 0.04] });
  // The chimney breast and its white fire.
  pile.add('stone', new BoxGeometry(3, 4.4, 0.5), '#6d675e', { at: [x, 2.2, z - 0.05] });
  pile.add('iron', new BoxGeometry(1.5, 1.2, 0.1), '#0c0d12', { at: [x, 0.76, z + 0.22] });
  for (const [dx, h] of [[-0.35, 0.5], [0, 0.75], [0.35, 0.45]]) pile.add('cold', new ConeGeometry(0.17, h, 6), '#ffffff', { at: [x + dx, 0.24 + h / 2, z + 0.28] });
  pile.add('wood', new BoxGeometry(3.3, 0.16, 0.6), '#83502f', { at: [x, 1.52, z + 0.16] });
  // Tall windows, with curtains that somebody has had her eye on since autumn.
  for (const at of [-5.2, -2.9, 4.2, 6.3]) {
    pile.add('wood', new BoxGeometry(1.5, 2.3, 0.1), '#e4ddd0', { at: [at, 2.75, z - 0.1] });
    pile.add('soft', new BoxGeometry(1.24, 2.04, 0.12), '#7f8fb4', { at: [at, 2.75, z - 0.08] });
    pile.add('wood', new BoxGeometry(0.06, 2.04, 0.14), '#e4ddd0', { at: [at, 2.75, z - 0.07] });
    pile.add('wood', new BoxGeometry(1.24, 0.06, 0.14), '#e4ddd0', { at: [at, 2.9, z - 0.07] });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) pile.add('soft', new CylinderGeometry(0.1, 0.13, 2.7, 7), k % 2 ? '#2f5a4a' : '#386a56', { at: [at + s * (0.72 + k * 0.13), 2.6, z + 0.05] });
    pile.add('brass', new CylinderGeometry(0.035, 0.035, 2.3, 6), '#c9984a', { at: [at, 3.98, z + 0.08], turn: [0, 0, Math.PI / 2] });
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) pile.add('soft', new BoxGeometry(0.4, between(0.98, 1.02), 1.72), k % 2 ? '#5a444a' : '#523e44', { at: [s * 7.3, 0.5, -6.6 + k * 1.66] });
    pile.add('wood', new BoxGeometry(0.54, 0.14, 15), RAIL, { at: [s * 7.3, 1.06, 0] });
  }
}
