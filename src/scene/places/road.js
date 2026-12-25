// The timber road in the rain, between wet trees and stacked logs.
import { BoxGeometry, CylinderGeometry, Group, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { TIMBER_ROAD } from '../../missions/timber-road.js';
import { Pile, backdrop } from '../yard.js';
import { front, main, rib, sentinel, strew } from './gothic.js';
import { FLOOR, hedge, lamp, pickFrom, risers, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';

const BARK = ['#5c4630', '#6a5238', '#4f3c2a'];

/** Cut logs lying side by side, with pale ends. */
function logs(pile, between, x, y, z, { rows = 2, long = 1.7, turn = 0 } = {}) {
  for (let r = 0; r < rows; r++) for (let i = 0; i < rows + 1 - r; i++) {
    const off = (i - (rows - r) / 2) * 0.46, at = [x + Math.sin(turn + Math.PI / 2) * off, y + 0.24 + r * 0.4, z + Math.cos(turn + Math.PI / 2) * off];
    const g = new CylinderGeometry(0.23, 0.24, long, 9).rotateX(Math.PI / 2).rotateY(turn), end = new CylinderGeometry(0.19, 0.19, long + 0.03, 9).rotateX(Math.PI / 2).rotateY(turn);
    pile.add('wood', g, pickFrom(BARK, between), { at });
    pile.add('wood', end, '#c9a56c', { at });
  }
}

export function buildRoad(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(87), between = (a, b) => a + random() * (b - a);
  const { terrain } = TIMBER_ROAD, onRoad = (cell) => cell % 7 === 3;
  risers(pile, between, terrain, { surface: 'mud', tones: ['#4a3c28'] });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') {
      // Great trees, cut off above the heads of the squad so that nobody is hidden.
      pile.add('wood', new CylinderGeometry(0.52, 0.78, 2, 9), pickFrom(BARK, between), { at: [x, 1, z] });
      pile.add('wood', new CylinderGeometry(0.46, 0.46, 0.04, 9), '#c9a56c', { at: [x, 2.01, z] });
      for (let k = 0; k < 5; k++) pile.add('wood', new CylinderGeometry(0.07, 0.2, 0.9, 5), '#4f3c2a', { at: [x + Math.cos(k * 1.26) * 0.75, 0.16, z + Math.sin(k * 1.26) * 0.75], turn: [Math.sin(k * 1.26) * 1.1, 0, -Math.cos(k * 1.26) * 1.1] });
    }
    if (kind === 'bale') logs(pile, between, x, FLOOR, z, { turn: Math.PI / 2 + between(-0.15, 0.15) });
    if (kind === 'rough') stones(pile, between, x, z, { count: 5, size: [0.08, 0.18] }); else if (!onRoad(cell) && kind === 'open') tufts(pile, between, x, z, { count: 5, color: pickFrom(['#5d6b38', '#6f7a40', '#8a6a34'], between) });
  });
  for (const s of [-1, 1]) {
    hedge(pile, between, s * 8.3, -9, s * 8.3, 8.6, { high: 1.6, thick: 0.8 });
    for (const [z, size] of [[-9, 1], [-3.8, 0.85], [2, 0.95], [7.2, 0.8]]) pile.put('tree', s * (10 + (z % 2)), 0, z, z * 2.1 + s, size);
    logs(pile, between, s * 7.2, 0, s * 4.6 - 1.4, { rows: 3, long: 2.6 });
  }
  // The wood grew up through a nave. Its ribs still go down both sides of the road, and the far end is still lit.
  for (const s of [-1, 1]) { for (const z of [-7.4, -2.6, 2.2, 7]) rib(pile, s * 8.7, z, s, { high: 7.8 }); main(pile, s * 6.9, -13, s * 9.4, -9.4, { r: 0.5, y: 0.7 }); sentinel(pile, s * 5.6, -9.8, { turn: -s * 0.3, k: 0.9 }); }
  front(pile, 0.9, -11.6, { wide: 6.6, high: 9, door: true });
  // The Company's notice, as big as the road.
  for (const x of [-3.1, -1.1]) pile.add('wood', new CylinderGeometry(0.07, 0.09, 2.2, 6), '#5f4526', { at: [x, 1.1, -8.5] });
  pile.add('wood', new BoxGeometry(2.5, 0.95, 0.09), '#e8e2d2', { at: [-2.1, 1.85, -8.45] });
  for (const [y, w] of [[2.08, 1.9], [1.84, 1.5], [1.6, 2]]) pile.add('iron', new BoxGeometry(w, 0.09, 0.03), '#2f4a3a', { at: [-2.1, y, -8.38] });
  lamp(pile, 6.9, -8.4); lamp(pile, -6.9, 8.2);
  strew(pile, [['hangtree', -5.8, -2.8, 0.4, 0.95], ['hangtree', 6.2, -3.4, 2.4, 0.9], ['rootree', -4.4, 2.8, 0.2, 0.62], ['graves', 4.4, 2.6, -0.3, 0.9], ['mossarch', 10, -6, -0.6, 1.3], ['hangtree', 9.6, 0.5, 1, 0.9]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'earth', colors: ['#1f2620', '#353a2c'] }, tile: { is: 'grass', colors: ['#2b3a30', '#4c553c'] }, other: { is: 'planks', wide: 3.4, colors: ['#3a2c20', '#5f4832'] }, cover: (cell, kind) => (kind === 'rough' ? 'land' : onRoad(cell) ? 'other' : 'tile'), joint: 0.9, frames: 0.35, wet: 0.95, water: 0.45, rainfall: 1, outside: 0.75,
      windows: [[0.9, -11, 1.6, 9]], windowColors: ['#ff9a45', '#ff9a45'],
      places: { other: [[0.9, -11, 1.8, 3, 1]], water: [...terrain.flatMap((kind, cell) => (kind === 'rough' ? [[spot(cell).x, spot(cell).z, 1, 0.85, 1]] : [])), [-6.9, -3, 0.9, 2.2, 0.9], [6.8, 4, 0.9, 2, 0.9], [0.6, 9.6, 3.4, 1.4, 1]], dark: [[-8.6, 0, 1.6, 10, 0.6], [8.6, 0, 1.6, 10, 0.6]] } },
    mist: 0.9, rain: 520, halos: [[0.9, 3.4, -12, 5.5]], shafts: { windows: [[0.9, 0.6, 5.4, -11.8, 1.6, 9]], color: '#ff9a45', strength: 0.1 },
  });
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(0.6, 4, -8.6), lamps: [new Vector3(6.9, 3.4, -8.4), new Vector3(-6.9, 3.4, 8.2)] },
    wild: { herd: ['pig', 'pig', 'hen', 'hen', 'rooster', 'goose'], birds: { kind: 'rooks', count: 14, perch: [[-5.4, 5.4, -9.4], [5.8, 5.2, -10], [-4.4, 2.8, 9.4]] } },
    wayOut: [[0.9, -8.6], [0.9, -13], [2, -24], [5, -40]],
    air: { sky: ['#070d12', '#1c2c30', '#4a4a3c'], clouds: 1, stars: 0, moon: ['#9cc4c8', 3.4], rim: ['#ff9a4a', 1.4], fill: ['#56807c', '#2c2a1c', 1.15], fog: '#16241f', finish: { haze: 1.7, light: 1.35, contrast: 1.2, color: 0.98, shade: '#030806', glow: 0.75 } },
  };
}
