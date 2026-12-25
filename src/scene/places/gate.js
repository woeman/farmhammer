// The farm gate from inside: a thick wall with the market wagon jammed in the gap, a ledge each side, and the winch yard behind.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { GATEHOUSE } from '../../missions/gatehouse.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, bale, board, hedge, lamp, land, pickFrom, stones, tufts, wall, wheel } from './pieces.js';

export function buildGate(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(44), between = (a, b) => a + random() * (b - a);
  const { terrain } = GATEHOUSE;
  land(pile, '#33331f');
  board(pile, between, terrain, {
    tones: ['#7a7468', '#6e6a62', '#857c6c', '#776c5b'], rise: '#a0967f',
    lie(cell, kind, x, z) {
      if (colRow(cell)[1] > 3 || kind === 'rough') return false;
      // Outside the wall it is only a road and a verge.
      const road = Math.abs(colRow(cell)[0] - 3) < 2;
      pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.18, 6), road ? pickFrom(['#7d6547', '#745d41'], between) : pickFrom(['#565b38', '#4f5634'], between), { at: [x, 0.07, z] });
      if (!road) tufts(pile, between, x, z, { count: 6 });
      return true;
    },
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), row = colRow(cell)[1];
    if (kind === 'bale') bale(pile, x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'rough') stones(pile, between, x, z, { count: 9 });
    if (kind === 'cart') jammedWagon(pile, x, z);
    if (kind === 'step') for (const s of [-1, 1]) pile.add('stone', new BoxGeometry(0.34, 0.5, 0.3), '#8a8170', { at: [x + s * 0.5, 0.8, z - 0.72] });
    if (kind === 'wall' && row === 4) tower(pile, x, z);
    if (kind === 'wall' && row === 7) { pile.add('stone', new BoxGeometry(1.2, 1.5, 1.1), '#6f695f', { at: [x, 0.8, z] }); pile.add('stone', new BoxGeometry(1.35, 0.2, 1.25), '#8a8170', { at: [x, 1.62, z] }); pile.add('glow', new ConeGeometry(0.1, 0.26, 6), '#ffb04a', { at: [x, 1.86, z] }); }
  });
  const gateZ = spot(28).z;
  wall(pile, between, -15, gateZ, -6.6, gateZ, 2.4, { thick: 1.1, posts: false }); wall(pile, between, 6.6, gateZ, 15, gateZ, 2.4, { thick: 1.1, posts: false });
  for (const s of [-1, 1]) { wall(pile, between, s * 7.7, 1.4, s * 7.7, 7.6, 1.6); hedge(pile, between, s * 7.7, -8.4, s * 7.7, -1.8); }
  lamp(pile, -6.9, 3.4); lamp(pile, 7, 3.4); lamp(pile, -6.6, -7.4);
  pile.build(kit, root);
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(0, 3, 6.6), lamps: [new Vector3(-6.9, 3.4, 3.4), new Vector3(7, 3.4, 3.4)] },
    wayOut: [[0, -8.4], [0, -13], [1, -24], [4, -40]],
    // Dawn comes up a little with each round, and all at once when they win.
    warmer: { sky: ['#5d78a8', '#f0b48a', '#ffd79a'], stars: 0, moon: ['#ffe0b0', 4.4], rim: ['#ffb45c', 4], fill: ['#c4cbe0', '#80603c', 1.8], fog: '#b48a72' },
    warmth: ({ round, over }) => (over === 'won' ? 1 : Math.max(0, round - 2) * 0.1),
  };
}

function tower(pile, x, z) {
  pile.add('stone', new BoxGeometry(1.5, 2.6, 1.5), '#67625a', { at: [x, 1.3, z] });
  pile.add('stone', new BoxGeometry(1.75, 0.3, 1.75), '#8a8170', { at: [x, 2.7, z] });
  pile.add('stone', new ConeGeometry(1.15, 1.1, 4), '#4d4a47', { at: [x, 3.4, z], turn: [0, Math.PI / 4, 0] });
  pile.add('glow', new BoxGeometry(0.24, 0.55, 0.05), '#ffb04a', { at: [x, 1.7, z + 0.77] });
}

/** What is left of the market wagon, on its side across the gap. */
function jammedWagon(pile, x, z) {
  pile.add('wood', new BoxGeometry(1.75, 1.15, 1.1), '#7a3b26', { at: [x, 0.8, z], turn: [0.06, 0.1, 0.08] });
  for (const o of [-0.6, 0, 0.6]) pile.add('wood', new BoxGeometry(0.12, 1.3, 1.2), '#4d3820', { at: [x + o, 0.84, z], turn: [0.06, 0.1, 0.08] });
  pile.add('wood', new BoxGeometry(1.95, 0.12, 1.3), '#5f4526', { at: [x, 1.46, z], turn: [0.06, 0.1, 0.08] });
  wheel(pile, x - 0.5, 0.6, z + 0.78, { r: 0.55, turn: [-0.3, 0, 0] });
  pile.add('iron', new IcosahedronGeometry(0.16, 0), '#43464c', { at: [x + 0.6, 0.3, z + 0.8] });
}
