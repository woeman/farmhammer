// The timber road in the rain, between wet trees and stacked logs.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { TIMBER_ROAD } from '../../missions/timber-road.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, board, hedge, lamp, land, pickFrom, stones, tufts } from './pieces.js';

const BARK = ['#5c4630', '#6a5238', '#4f3c2a'], HIGH = 14;

/** Cut logs lying side by side, with pale ends. */
function logs(pile, between, x, y, z, { rows = 2, long = 1.7, turn = 0 } = {}) {
  for (let r = 0; r < rows; r++) for (let i = 0; i < rows + 1 - r; i++) {
    const off = (i - (rows - r) / 2) * 0.46, at = [x + Math.sin(turn + Math.PI / 2) * off, y + 0.24 + r * 0.4, z + Math.cos(turn + Math.PI / 2) * off];
    const g = new CylinderGeometry(0.23, 0.24, long, 9).rotateX(Math.PI / 2).rotateY(turn), end = new CylinderGeometry(0.19, 0.19, long + 0.03, 9).rotateX(Math.PI / 2).rotateY(turn);
    pile.add('wood', g, pickFrom(BARK, between), { at });
    pile.add('wood', end, '#c9a56c', { at });
  }
}

function rain(between) {
  const at = [];
  for (let i = 0; i < 420; i++) { const x = between(-10, 10), y = between(0, HIGH), z = between(-11, 11); at.push(x, y, z, x - 0.05, y + between(0.35, 0.7), z - 0.03); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  const paint = new LineBasicMaterial({ color: '#b9c8e6', transparent: true, opacity: 0.34, depthWrite: false });
  return [0, HIGH].map((up) => { const drops = new LineSegments(shape, paint); drops.position.y = up; drops.frustumCulled = false; return drops; });
}

export function buildRoad(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(87), between = (a, b) => a + random() * (b - a);
  const { terrain } = TIMBER_ROAD, onRoad = (cell) => cell % 7 === 3;
  land(pile, '#2c3323');
  board(pile, between, terrain, {
    surface: 'mud', tones: ['#5f5a3a', '#575335', '#676040'], rough: '#3c3224',
    lie(cell, kind, x, z) {
      if (!onRoad(cell)) return false;
      // Mud and split logs, with water standing in the ruts.
      pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.18, 6), '#6b5438', { at: [x, 0.07, z] });
      for (const o of [-0.45, 0, 0.45]) pile.add('wood', new CylinderGeometry(0.14, 0.14, 1.5, 6), pickFrom(BARK, between), { at: [x, 0.09, z + o], turn: [0, between(-0.05, 0.05), Math.PI / 2] });
      for (const o of [-0.62, 0.62]) pile.add('water', new BoxGeometry(0.16, 0.02, 1.1), '#33465a', { at: [x + o * 0.9, 0.172, z] });
      return true;
    },
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') {
      // Great trees, cut off above the heads of the squad so that nobody is hidden.
      pile.add('wood', new CylinderGeometry(0.52, 0.78, 2, 9), pickFrom(BARK, between), { at: [x, 1, z] });
      pile.add('wood', new CylinderGeometry(0.46, 0.46, 0.04, 9), '#c9a56c', { at: [x, 2.01, z] });
      for (let k = 0; k < 5; k++) pile.add('wood', new CylinderGeometry(0.07, 0.2, 0.9, 5), '#4f3c2a', { at: [x + Math.cos(k * 1.26) * 0.75, 0.16, z + Math.sin(k * 1.26) * 0.75], turn: [Math.sin(k * 1.26) * 1.1, 0, -Math.cos(k * 1.26) * 1.1] });
    }
    if (kind === 'bale') logs(pile, between, x, FLOOR, z, { turn: Math.PI / 2 + between(-0.15, 0.15) });
    if (kind === 'rough') {
      pile.add('water', new CylinderGeometry(0.62, 0.62, 0.03, 12), '#3a4e64', { at: [x, 0.1, z], scale: [1, 1, 0.7] });
      stones(pile, between, x, z, { count: 5, size: [0.08, 0.18] });
    } else if (!onRoad(cell) && kind === 'open') tufts(pile, between, x, z, { count: 5, color: pickFrom(['#5d6b38', '#6f7a40', '#8a6a34'], between) });
  });
  for (const s of [-1, 1]) {
    hedge(pile, between, s * 8.3, -9, s * 8.3, 8.6, { high: 1.6, thick: 0.8 });
    for (const [z, size] of [[-9, 1], [-3.8, 0.85], [2, 0.95], [7.2, 0.8]]) pile.put('tree', s * (10 + (z % 2)), 0, z, z * 2.1 + s, size);
    logs(pile, between, s * 7.2, 0, s * 4.6 - 1.4, { rows: 3, long: 2.6 });
  }
  // The Company's notice, as big as the road.
  for (const x of [-3.1, -1.1]) pile.add('wood', new CylinderGeometry(0.07, 0.09, 2.2, 6), '#5f4526', { at: [x, 1.1, -8.5] });
  pile.add('wood', new BoxGeometry(2.5, 0.95, 0.09), '#e8e2d2', { at: [-2.1, 1.85, -8.45] });
  for (const [y, w] of [[2.08, 1.9], [1.84, 1.5], [1.6, 2]]) pile.add('iron', new BoxGeometry(w, 0.09, 0.03), '#2f4a3a', { at: [-2.1, y, -8.38] });
  lamp(pile, 6.9, -8.4); lamp(pile, -6.9, 8.2);
  pile.build(kit, root);
  const drops = rain(between);
  root.add(...backdrop(kit, between, { mill: false }), ...drops);
  return {
    root,
    lights: { shed: new Vector3(0.6, 4, -8.6), lamps: [new Vector3(6.9, 3.4, -8.4), new Vector3(-6.9, 3.4, 8.2)] },
    wayOut: [[0.9, -8.6], [0.9, -13], [2, -24], [5, -40]],
    air: { sky: ['#1b2230', '#3a4454', '#5d6470'], stars: 0, moon: ['#b9cbe6', 3.1], rim: ['#c9b89a', 1.3], fill: ['#93a4c0', '#4a4634', 1.7], fog: '#3a4452' },
    /** The rain keeps falling. The two sheets follow each other down. */
    tick(dt, time) { const down = (time * 13) % HIGH; drops[0].position.y = -down; drops[1].position.y = HIGH - down; },
  };
}
