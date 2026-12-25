// The top field at night: furrows, a low rise, broken hedges, and a square grave with a lamp on it.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { FALLING_IRON } from '../../missions/falling-iron.js';
import { Pile, backdrop } from '../yard.js';
import { board, hedge, lamp, land, pickFrom, stones, tufts } from './pieces.js';

export function buildField(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(12), between = (a, b) => a + random() * (b - a);
  land(pile, '#2f3322');
  board(pile, between, FALLING_IRON.terrain, {
    surface: 'mud', tones: ['#59623a', '#505a35', '#626840', '#565b38'], rise: '#737a48',
    lie(cell, kind, x, z) {
      if (kind !== 'rough') return false;
      // Ploughed: dark ridges with water lying between them.
      pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.1, 6), '#3d2c1f', { at: [x, 0.04, z] });
      for (const o of [-0.52, -0.17, 0.18, 0.53]) pile.add('mud', new CylinderGeometry(0.11, 0.15, 1.5 - Math.abs(o) * 0.9, 5), '#5d432e', { at: [x + o, 0.11, z], turn: [Math.PI / 2, 0, 0] });
      pile.add('water', new BoxGeometry(0.1, 0.02, 1), '#1d2b36', { at: [x, 0.105, z] });
      return true;
    },
  });
  FALLING_IRON.terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') hedge(pile, between, x - 0.5, z, x + 0.5, z, { high: 1.5, thick: 0.6 });
    else if (kind !== 'rough') tufts(pile, between, x, z, { count: kind === 'step' ? 9 : 6, color: pickFrom(['#6d7a42', '#5a6a38', '#8a8548'], between), y: kind === 'step' ? 0.58 : 0.16 });
  });
  // Hedges all round, with the gap the men come through at the top.
  hedge(pile, between, -7.7, -8, -7.7, 8); hedge(pile, between, 7.8, -8, 7.8, 5);
  hedge(pile, between, -7.7, -8.6, -2.6, -8.6); hedge(pile, between, 3.4, -8.6, 7.8, -8.6);
  for (const x of [-2.4, 3.1]) pile.add('wood', new BoxGeometry(0.3, 2, 0.3), '#5f4526', { at: [x, 1, -8.6] });
  lamp(pile, -6.9, -7.6); lamp(pile, 7, 5.6);
  // Old Major's grave, just below the bottom row.
  pile.add('mud', new BoxGeometry(2.4, 0.28, 1.5), '#4a3626', { at: [0, 0.1, 9.2] });
  pile.add('stone', new BoxGeometry(0.9, 1.1, 0.24), '#8a8170', { at: [1.6, 0.55, 9.2], turn: [0, 1.4, 0.06] });
  // Bare trees in the corners, and a plough nobody came back for.
  pile.put('tree', -8.4, 0, -9.4, 0.4); pile.put('tree', 8.9, 0, -7.2, 2.2, 0.8); pile.put('tree', -9.4, 0, 6.2, 4, 0.7);
  pile.put('plough', 6.9, 0, 8.3, -0.7); pile.put('barn', -15, -0.1, -24, 0.7);
  for (let i = 0; i < 60; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1, x = side * between(6.7, 11), z = between(-9, 10);
    tufts(pile, between, x, z, { count: 3, y: 0, tall: 0.5 });
  }
  for (const [x, z] of [[-6.8, 6.9], [7, -6.8]]) stones(pile, between, x, z, { count: 5, size: [0.2, 0.42] });
  pile.add('stone', new IcosahedronGeometry(0.7, 0), '#6a655d', { at: [8.6, 0.2, 1.5] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(0, 4.2, 9.6), lamps: [new Vector3(-6.9, 3.4, -7.6), new Vector3(7, 3.4, 5.6)] },
    wayOut: [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]],
    air: { moon: ['#b4c6ff', 4.6], fill: ['#8fa0d0', '#54422a', 1.7] },
  };
}
