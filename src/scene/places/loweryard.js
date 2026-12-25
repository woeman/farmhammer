// The lower yard at midnight, in old snow: a row of stable doors, two troughs, and three lamps still burning.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_LAMP_ROUND } from '../../missions/lamp-round.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, board, land, pickFrom, stones, wall } from './pieces.js';
import { snowfall } from './winter.js';

const SETTS = ['#7d7f8a', '#73757f', '#878994', '#6b6e79'], SNOWY = '#a9b7cd', PLANK = ['#6a4c30', '#5f4329', '#745536'];

export function buildLowerYard(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(203), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_LAMP_ROUND;
  land(pile, '#5c6678');
  board(pile, between, terrain, { tones: SETTS, rough: '#4d4d55' });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    // Old snow, trodden into the gaps.
    if (kind === 'open') for (let i = 0; i < 2; i++) { const a = between(0, 6.3); pile.add('mud', new CylinderGeometry(between(0.2, 0.34), between(0.3, 0.42), 0.04, 9), '#8f9db4', { at: [x + Math.cos(a) * 0.6, FLOOR + 0.01, z + Math.sin(a) * 0.6], scale: [1.3, 1, 0.8], turn: [0, a, 0] }); }
    if (kind === 'rough') { pile.add('water', new CylinderGeometry(0.7, 0.7, 0.03, 12), '#5a6f8c', { at: [x, 0.1, z], scale: [1, 1, 0.75] }); stones(pile, between, x, z, { count: 5, size: [0.08, 0.16], color: '#8f929d' }); }
    if (kind === 'trough') { pile.put('trough', x, FLOOR, z, between(-0.1, 0.1)); pile.add('soft', new BoxGeometry(1.1, 0.06, 0.36), SNOWY, { at: [x, FLOOR + 0.84, z] }); }
    if (kind === 'cart') { pile.put('cart', x, FLOOR, z, Math.PI / 2 + between(-0.12, 0.12), 0.72); pile.add('soft', new CylinderGeometry(0.42, 0.75, 0.2, 9), SNOWY, { at: [x, FLOOR + 1.66, z] }); }
    if (kind === 'bale') { pile.put('hay', x, FLOOR, z, between(-0.3, 0.3)); pile.add('soft', new CylinderGeometry(0.42, 0.62, 0.16, 9), SNOWY, { at: [x, FLOOR + 1.06, z], scale: [1, 1, 0.75] }); }
    if (kind === 'wall') { pile.add('stone', new BoxGeometry(1.5, 2.2, 1.3), '#6d6a72', { at: [x, 1.1, z] }); pile.add('soft', new BoxGeometry(1.6, 0.14, 1.4), SNOWY, { at: [x, 2.27, z] }); }
  });
  stalls(pile, between);
  for (const s of [-1, 1]) {
    wall(pile, between, s * 7.5, -6.6, s * 7.5, 7.6, 1.25, { tones: ['#6d6a72', '#625f68', '#77747d'], posts: false });
    pile.add('soft', new BoxGeometry(0.85, 0.13, 14.4), SNOWY, { at: [s * 7.5, 1.34, 0.5] });
    pile.put('tree', s * 10.4, 0, -1 + s * 4, s * 1.7, 0.85);
  }
  pile.put('crates', 6.4, 0, 7.4, 0.5, 0.75); pile.put('barn', -15, -0.1, -20, 0.5);
  // A shovel, left standing where somebody stopped.
  pile.add('wood', new CylinderGeometry(0.035, 0.035, 1.5, 5), '#a08058', { at: [-6.5, 0.8, 3.4], turn: [0.1, 0, 0.12] });
  pile.build(kit, root);
  const snow = snowfall(random, { count: 200, strength: 0.7 });
  root.add(...backdrop(kit, between, { mill: false }), snow.flakes);
  const x = spot(3).x;
  return {
    root,
    lights: { shed: new Vector3(x, 2.4, -6.6), lamps: [new Vector3(spot(cellAt(1, 3)).x, 1.6, spot(cellAt(1, 3)).z), new Vector3(spot(cellAt(5, 3)).x, 1.6, spot(cellAt(5, 3)).z)] },
    // Everyone goes home by a stable door.
    exits: [0, 1, 3, 5, 6].map((col) => ({ cell: cellAt(col, 0), points: [[spot(col).x, -7.2], [spot(col).x, -8.6], [spot(col).x, -10.4]] })),
    wayOut: [[x, -7.2], [x, -10.4]],
    air: { sky: ['#0a1022', '#1c2540', '#343a58'], stars: 1, moon: ['#b4c8ff', 3], rim: ['#9db8ff', 1.5], fill: ['#7f95cc', '#54546a', 1.15], fog: '#1a2238' },
    // As they wake, the yard warms up.
    warmer: { sky: ['#121426', '#2e2a40', '#6a4a3a'], rim: ['#ffb56a', 2.3], fill: ['#9a94b4', '#7a6048', 1.25], fog: '#2a2634' },
    warmth: ({ units, over }) => { const cold = units.filter((u) => ['latchkeeper', 'ram', 'crier'].includes(u.kind)); return over === 'won' ? 1 : cold.length ? (cold.filter((u) => u.out).length / 10) * 0.8 : 0; },
    tick: snow.fall,
  };
}

/** Seven stable doors under one long roof, with a warm crack of light over those that are open. */
function stalls(pile, between) {
  pile.add('wood', new BoxGeometry(16.4, 3.6, 0.3), '#3a2d22', { at: [0, 1.8, -9.4] });
  for (let col = 0; col < 7; col++) {
    const { x } = spot(col), open = ![2, 4].includes(col), z = -7.9;
    for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.2, 3.1, 0.3), '#4a3725', { at: [x + s * 0.72, 1.55, z] });
    pile.add('wood', new BoxGeometry(1.64, 0.26, 0.34), '#4a3725', { at: [x, 3.1, z] });
    pile.add('iron', new BoxGeometry(1.3, 2.9, 0.1), '#0b0c12', { at: [x, 1.5, z - 0.5] });
    for (const y of open ? [0.62] : [0.62, 2]) {
      for (let i = 0; i < 4; i++) pile.add('wood', new BoxGeometry(0.3, 1.16, 0.08), pickFrom(PLANK, between), { at: [x - 0.47 + i * 0.315 + (open ? 1.02 : 0), y, z + (open ? 0.22 : 0.02)] });
      pile.add('iron', new BoxGeometry(1.22, 0.09, 0.1), '#33353a', { at: [x + (open ? 1.02 : 0), y + 0.3, z + (open ? 0.24 : 0.05)] });
    }
    if (open) pile.add('glow', new BoxGeometry(1.1, 0.07, 0.05), '#ffb04a', { at: [x, 2.92, z - 0.42] });
  }
  // The roof, with a foot of snow on it.
  pile.add('stone', new BoxGeometry(17.2, 0.24, 3.4), '#3b3f4d', { at: [0, 3.95, -8.8], turn: [0.42, 0, 0] });
  pile.add('soft', new BoxGeometry(17.3, 0.3, 3), '#8d9bb4', { at: [0, 4.24, -8.95], turn: [0.42, 0, 0] });
  for (let x = -7.6; x < 8; x += between(0.5, 1.1)) pile.add('soft', new ConeGeometry(0.05, between(0.25, 0.6), 5), '#b9c8dc', { at: [x, 3.0, -7.18], turn: [Math.PI, 0, 0] });
}
