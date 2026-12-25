// The lower yard at midnight, in old snow: a row of stable doors, two troughs, and three lamps still burning.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_LAMP_ROUND } from '../../missions/lamp-round.js';
import { Pile, backdrop } from '../yard.js';
import { chain, front, main, sentinel, spire, strew } from './gothic.js';
import { FLOOR, pickFrom, stones, wall } from './pieces.js';
import { setUp } from './setting.js';

const SNOWY = '#68748a', PLANK = ['#6a4c30', '#5f4329', '#745536'];

export function buildLowerYard(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(203), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_LAMP_ROUND, exitsAt = [0, 1, 3, 5, 6].map((col) => spot(col).x);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'rough') stones(pile, between, x, z, { count: 5, size: [0.08, 0.16], color: '#8f929d' });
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
  // The stables were the crypt once. The church they belonged to still stands over the roof, dark, with somebody's cold light in it.
  front(pile, 0.4, -12.6, { wide: 8, high: 11, light: 'cold' });
  for (const s of [-1, 1]) { sentinel(pile, s * 7.4, -5.8, { turn: -s * 0.7, k: 0.85 }); chain(pile, [s * 7.2, 4.6, -7.2], [s * 1.4, 5.4, -9], { sag: 1.3, link: 0.34 }); spire(pile, s * 8.7, 5.6, 7.4, { wide: 1.3, light: 'cold' }); main(pile, s * 8.7, -5, s * 8.7, 4.4, { light: 'cold' }); }
  strew(pile, [['well', -4.3, 2.3, 0.3], ['stook', 4.6, 1.9, 0.5], ['stook', 5.5, 2.9, 1.4], ['crates', 2.2, 2.9, 0.7], ['lantern', -2.2, 3, 2.3, 0.85], ['trough', 0.2, 2.2, 1.5]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'snow', colors: ['#1f2636', '#3c475c'] }, tile: { is: 'slabs', colors: ['#333848', '#5a5f6e'] }, other: { is: 'snow', colors: ['#444f66', '#6d7a92'] }, cover: (cell, kind) => (kind === 'rough' ? 'land' : 'tile'), joint: 0.95, frames: 0.6, seal: 0.35, wet: 0.85, water: 0.15, glitter: 0.8, outside: 0.7,
      windows: exitsAt.map((x) => [x, -7.6, 0.55, 3.4]), windowColors: ['#ffb04a', '#ffb04a'],
      places: { other: [[-5.6, 5.4, 1.4, 1, 0.8], [5.8, -2.6, 1, 1.4, 0.8], [-2.8, -0.8, 0.8, 0.5, 0.6], [3.4, 6.2, 1.2, 0.6, 0.7]], water: terrain.flatMap((kind, cell) => (kind === 'rough' ? [[spot(cell).x, spot(cell).z, 0.9, 0.7, 1]] : [])), dark: [[0, -8.6, 9, 1.6, 0.5], [-7.9, 0, 1.2, 9, 0.55], [7.9, 0, 1.2, 9, 0.55]] } },
    mist: 0.8, drift: [{ is: 'snow', count: 260, speed: 0.6 }], cold: [[0.4, 6, -12.4, 6]],
  });
  root.add(...backdrop(kit, between, { mill: false }));
  const x = spot(3).x;
  return {
    root,
    lights: { shed: new Vector3(x, 2.4, -6.6), lamps: [new Vector3(spot(cellAt(1, 3)).x, 1.6, spot(cellAt(1, 3)).z), new Vector3(spot(cellAt(5, 3)).x, 1.6, spot(cellAt(5, 3)).z)] },
    // Everyone goes home by a stable door.
    exits: [0, 1, 3, 5, 6].map((col) => ({ cell: cellAt(col, 0), points: [[spot(col).x, -7.2], [spot(col).x, -8.6], [spot(col).x, -10.4]] })),
    wild: { herd: ['pig', 'pig', 'hen', 'hen', 'rooster', 'sheep'], birds: { kind: 'rooks', count: 12 } },
    wayOut: [[x, -7.2], [x, -10.4]],
    air: { sky: ['#03060f', '#0f1c38', '#28365c'], clouds: 1, rift: 0.4, stars: 1, moon: ['#93b6ff', 3], rim: ['#8fb4ff', 1.9], fill: ['#4a66a4', '#2e3040', 0.95], fog: '#0c152a', finish: { haze: 1.5, light: 1.35, contrast: 1.2, color: 1, shade: '#02040a', glow: 0.8 } },
    // As they wake, the yard warms up.
    warmer: { sky: ['#121426', '#2e2a40', '#6a4a3a'], rim: ['#ffb56a', 2.3], fill: ['#9a94b4', '#7a6048', 1.25], fog: '#2a2634' },
    warmth: ({ units, over }) => { const cold = units.filter((u) => ['latchkeeper', 'ram', 'crier'].includes(u.kind)); return over === 'won' ? 1 : cold.length ? (cold.filter((u) => u.out).length / 10) * 0.8 : 0; },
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
  pile.add('soft', new BoxGeometry(17.3, 0.3, 3), '#4a5468', { at: [0, 4.24, -8.95], turn: [0.42, 0, 0] });
  for (let x = -7.6; x < 8; x += between(0.5, 1.1)) pile.add('soft', new ConeGeometry(0.05, between(0.25, 0.6), 5), '#b9c8dc', { at: [x, 3.0, -7.18], turn: [Math.PI, 0, 0] });
}
