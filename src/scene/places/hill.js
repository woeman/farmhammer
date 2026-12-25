// Harrow Hill before dawn: long grass over chalk, an old ring of stones, and the whole farm asleep below.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { STAKES } from '../../missions/stakes-in-the-hill.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, board, land, pickFrom, stones, tufts } from './pieces.js';

const GRASS = ['#6d7a42', '#7b8449', '#5f6f3b'];

export function buildHill(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(44), between = (a, b) => a + random() * (b - a);
  const { terrain } = STAKES;
  land(pile, '#39422a', -1.4);
  // The hill itself, falling away on every side.
  pile.add('mud', new CylinderGeometry(11.5, 24, 1.4, 28), '#48532f', { at: [0, -0.72, 0] });
  board(pile, between, terrain, {
    surface: 'mud', tones: ['#66733f', '#5e6b3a', '#6f7a45', '#626f3c'], rise: '#858b56', rough: '#4a4a30',
    lie(cell, kind, x, z) {
      if (kind !== 'rough') return false;
      pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.1, 6), '#565337', { at: [x, 0.04, z] });
      tufts(pile, between, x, z, { count: 16, spread: 0.85, tall: 0.62, y: 0.08, color: '#9a9358' });
      stones(pile, between, x, z, { count: 3, color: '#cfc9b8' });
      return true;
    },
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'bale') {
      // Weathered boulders, about as high as a man's chest.
      pile.add('stone', new IcosahedronGeometry(0.72, 1), '#8f897b', { at: [x, 0.55, z], scale: [1.05, 0.95, 0.85], turn: [0.2, between(0, 3), 0.1] });
      stones(pile, between, x, z, { count: 4, spread: 0.85, color: '#7d776b' });
    } else if (kind !== 'rough') tufts(pile, between, x, z, { count: kind === 'step' ? 8 : 5, color: pickFrom(GRASS, between), y: kind === 'step' ? 0.58 : FLOOR });
  });
  // An old ring in the grass, just the size of a mill. Nobody has asked about it yet.
  const top = spot(24);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (i % 5 === 3) continue;
    pile.add('stone', new BoxGeometry(0.5, 0.2, 0.3), pickFrom(['#b9b3a2', '#a7a090'], between), { at: [top.x + Math.cos(a) * 2.72, 0.52, top.z + Math.sin(a) * 2.72], turn: [between(-0.1, 0.1), -a + Math.PI / 2, between(-0.12, 0.12)] });
  }
  // Long grass round the edge, bent by the wind that never stops here.
  for (let i = 0; i < 90; i++) {
    const a = between(0, 6.3), r = between(8, 11), x = Math.cos(a) * r, z = Math.sin(a) * r * 1.05;
    tufts(pile, between, x, z, { count: 4, y: 0, tall: 0.7, color: pickFrom(GRASS, between) });
  }
  for (const [x, z, s] of [[-7.6, -6.4, 1], [7.7, 5.2, 0.9], [-7.9, 3.4, 0.7]]) pile.add('stone', new IcosahedronGeometry(s, 1), '#8b8577', { at: [x, 0.3, z], turn: [0, x, 0.2], scale: [1.2, 0.8, 1] });
  // What the Surveyors carried up: a striped pole, a box of flags and a folding table.
  for (let k = 0; k < 5; k++) pile.add('wood', new CylinderGeometry(0.06, 0.06, 0.5, 6), k % 2 ? '#e8e2d2' : '#b8402c', { at: [6.9, 0.25 + k * 0.5, -6.8] });
  pile.put('crates', -6.9, 0, -8.2, 0.5, 0.7);
  pile.put('tree', 8.8, -0.2, -8.6, 1.2, 0.8);
  // The farm far below, with a few lamps still lit.
  for (const [x, z, w, d, h] of [[-15, -26, 4, 7, 3], [-6, -31, 3, 3, 2.4], [9, -28, 5, 4, 3], [17, -35, 6, 4, 4]]) {
    pile.add('wood', new BoxGeometry(w, h, d), '#2f2a28', { at: [x, h / 2 - 1.4, z] });
    pile.add('stone', new ConeGeometry(w * 0.75, h * 0.8, 4), '#262733', { at: [x, h * 1.4 - 1.4, z], turn: [0, Math.PI / 4, 0] });
    pile.add('glow', new BoxGeometry(0.4, 0.6, 0.1), '#ffb04a', { at: [x + 0.4, h * 0.4 - 1.4, z + d / 2 + 0.05] });
  }
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(0, 5, -9), lamps: [new Vector3(-6.5, 3, 2), new Vector3(6.5, 3, -4)] },
    wayOut: [[0.6, -8.8], [2, -13], [5, -22], [9, -36]],
    air: { sky: ['#0c1326', '#28304c', '#5c3f42'], moon: ['#a9bfff', 3.6], rim: ['#c08a7a', 1.4], fill: ['#8494c8', '#4a4028', 1.35], fog: '#1f2438' },
    // It gets light, whether the stakes are out or not.
    warmer: { sky: ['#4d6a94', '#d59a7a', '#ffc98a'], stars: 0, moon: ['#ffd9a8', 4], rim: ['#ff9f5a', 2.8], fill: ['#b9c6e6', '#7a6040', 1.8], fog: '#c99a7c' },
    warmth: ({ round, over }) => (over === 'won' ? 1 : Math.max(0, Math.min(1, (round - 1) / 5)) ** 1.5),
  };
}
