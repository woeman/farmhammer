// The gatehouse from the road, before dawn. The gate is freshly painted and shut, and the ways in are the broken ends of the wall.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_OPEN_GATE } from '../../missions/the-open-gate.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, main, sentinel, spire, strew } from './gothic.js';
import { FLOOR, bale, hedge, lamp, pickFrom, stones, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';

export function buildOuterGate(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(306), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_OPEN_GATE, gate = spot(cellAt(3, 4));
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'open' && colRow(cell)[1] > 4 && Math.abs(x - gate.x) > 1.8) tufts(pile, between, x, z, { count: 4, tall: 0.3, color: '#6c7450' });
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
  // They have lit the old gatehouse up like a shop. It was never meant to be white.
  front(pile, gate.x, -11.2, { wide: 7.4, high: 9.4, door: true, light: 'cold' });
  for (const s of [-1, 1]) { spire(pile, gate.x + s * 8.4, gate.z - 0.4, 9.4, { wide: 1.8, light: 'cold' }); sentinel(pile, s * 6.4, -9, { turn: -s * 0.3, light: 'cold' }); banner(pile, between, gate.x + s * 6.7, gate.z + 1.1, 4.8, { color: '#2c3346', long: 2.6 }); main(pile, s * 9.2, 2.6, s * 9.2, 12, { light: 'cold' }); }
  strew(pile, [['crypt', -7, -2.4, 0.6], ['graves', 6.4, -1.6, -0.4], ['graves', -4.5, 2.6, 0.4, 0.95], ['pot', 4.4, 2.1], ['stook', 5.5, 3.1, 1], ['tower', 11, -8, -0.5, 1.15]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'grass', colors: ['#1f2a30', '#38423e'] }, tile: { is: 'slabs', colors: ['#3a3e4a', '#62646a'] }, other: { is: 'earth', colors: ['#30271f', '#594a3a'] }, cover: (cell, kind, col, row) => (row < 4 && kind !== 'rough' ? 'tile' : kind === 'rough' || Math.abs(spot(cell).x - gate.x) < 1.8 ? 'other' : 'land'), joint: 0.95, frames: 0.5, seal: 0.35, wet: 0.7, water: 0.2, outside: 0.75,
      windows: [[gate.x, -10.4, 1.8, 8]], windowColors: ['#a4c0ff', '#ffb060'],
      places: { other: [[gate.x, 11, 2.4, 5, 1]], water: [[gate.x - 0.5, 4.6, 0.6, 1.4, 0.8], [gate.x + 1, 9.6, 2.6, 1.2, 1]], dark: [[gate.x, gate.z, 9, 1.2, 0.5], [-8, 5, 1.4, 6, 0.55], [8, 5, 1.4, 6, 0.55]] } },
    mist: 0.9, drift: [{ is: 'light', count: 50 }], cold: [[gate.x, 3.6, -11.4, 6.5]], shafts: { windows: [[gate.x, 0.8, 5.6, -11.4, 1.7, 9]], color: '#a4c0ff', strength: 0.12 },
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(gate.x, 2.8, gate.z + 1.8), lamps: [new Vector3(-6.9, 3.4, -5.2), new Vector3(7, 3.4, -3.4)] },
    exits: [{ cell: cellAt(1, 0), points: [[spot(1).x, -8.4], [-5, -13], [-9, -22]] }, { cell: cellAt(5, 0), points: [[spot(5).x, -8.4], [5, -13], [7, -24]] }],
    wild: { herd: ['sheep', 'sheep', 'sheep', 'goose', 'goose', 'hen'], birds: { kind: 'rooks', count: 14 } },
    wayOut: [[0, -8.4], [0, -13], [1, -24]],
    air: { sky: ['#070d1c', '#25304e', '#8a4c48'], clouds: 1, stars: 0.5, moon: ['#a4c0f8', 2.8], rim: ['#ff8f5c', 2.1], fill: ['#56709e', '#30281f', 1], fog: '#1a2236', finish: { haze: 1.4, light: 1.35, contrast: 1.2, color: 1.02, shade: '#04060c', glow: 0.8 } },
    // Clarion brings the sun up exactly on time.
    warmer: { sky: ['#5d86ba', '#f3c294', '#ffe0a4'], stars: 0, moon: ['#ffe4b8', 4.4], rim: ['#ffc070', 4], fill: ['#cfd6e8', '#8a6a44', 1.8], fog: '#c79f82' },
    warmth: ({ round, over }) => (over === 'won' ? 1 : Math.min(0.5, Math.max(0, round - 1) * 0.1)),
  };
}

function block(pile, between, x, z) {
  for (let y = 0; y < 3; y++) for (let k = 0; k < 2; k++) pile.add('stone', new BoxGeometry(0.88, 0.5, between(1.05, 1.2)), pickFrom(['#6a655d', '#5f5b55', '#756d61'], between), { at: [x + (k - 0.5) * 0.9 + (y % 2 ? 0.12 : -0.08), 0.32 + y * 0.52, z] });
  pile.add('stone', new BoxGeometry(1.86, 0.16, 1.26), '#8a8170', { at: [x, 1.68, z] });
}
