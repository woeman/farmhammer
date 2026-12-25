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
  // Old Major's grave, just beyond the bottom corner.
  pile.add('mud', new BoxGeometry(2.4, 0.28, 1.5), '#4a3626', { at: [5.4, 0.1, 8.1] });
  pile.add('stone', new BoxGeometry(0.9, 1.1, 0.24), '#8a8170', { at: [6.9, 0.55, 8.1], turn: [0, 1.4, 0.06] });
  // A bare tree in the far corner.
  pile.add('wood', new CylinderGeometry(0.16, 0.34, 3.4, 6), '#3b2f25', { at: [-8.6, 1.7, -9.6], turn: [0.05, 0, 0.1] });
  for (const [a, h, l] of [[0.9, 3, 1.9], [-0.8, 2.7, 1.7], [0.3, 3.4, 1.6], [-1.2, 3.3, 1.2]]) pile.add('wood', new CylinderGeometry(0.03, 0.1, l, 5), '#3b2f25', { at: [-8.8 - Math.sin(a) * l * 0.45, h + Math.cos(a) * l * 0.35, -9.6], turn: [between(-0.4, 0.4), 0, a] });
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
    lights: { shed: new Vector3(5.4, 1.6, 7.6), lamps: [new Vector3(-6.9, 3.4, -7.6), new Vector3(7, 3.4, 5.6)] },
    wayOut: [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]],
    air: { moon: ['#a9bfff', 3.6], fill: ['#7d8fc4', '#4a3420', 1.25] },
  };
}
