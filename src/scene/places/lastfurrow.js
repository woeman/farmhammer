// Harrow Hill at dusk, from the long pasture up to the mill, with four white pipes running down to the house. What the plough turns over glows.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, PlaneGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { ground } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { pickFrom, tufts } from './pieces.js';

const THAW = { surface: 'mud', tones: ['#5b6a4a', '#647351', '#536244', '#6a7856', '#5f6d4d'], tuft: '#a3ab7c', step: '#7e8a64', dry: ['#9a9468', '#b3ab80'], cut: '#3b2414', earth: ['#5d3a21', '#7a5132'], lit: true };

export function buildLastFurrow(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(307), between = (a, b) => a + random() * (b - a), top = spot(cellAt(3, 1));
  pile.add('mud', new PlaneGeometry(110, 110, 20, 20), '#3a4433', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.1, -10] });
  // What is left of the snow, in the shade.
  for (let i = 0; i < 26; i++) pile.add('snow', new CylinderGeometry(between(0.5, 1.2), between(0.7, 1.4), 0.08, 9), '#8b98b0', { at: [(i % 2 ? 1 : -1) * between(6.9, 12), 0, between(-9, 17)], scale: [1, 1, between(0.5, 0.9)], turn: [0, between(0, 3), 0] });
  for (const s of [-1, 1]) {
    for (let z = -9; z < 17; z += 1.15) {
      const size = between(0.6, 0.95);
      pile.add('hay', new IcosahedronGeometry(size, 1), pickFrom(['#33402f', '#3c4a36', '#2c382a'], between), { at: [s * (8.4 + between(-0.2, 0.3)), size * 0.5, z], turn: [z, between(0, 3), 0], scale: [1, between(0.8, 1.1), 1.1] });
    }
    for (let i = 0; i < 20; i++) tufts(pile, between, s * between(6.6, 7.6), between(-8, 16), { count: 4, y: 0, tall: 0.4, color: '#8f9468' });
    pile.put('tree', s * 10.8, 0, -4 + s * 5, s, 0.95);
  }
  // The mains come up out of the ground at the edge of the field, on their way down to the house.
  for (const [x, z, long, turn] of [[-7.4, 1.6, 5.4, 0.16], [7.4, 1.6, 5.4, -0.16], [-6.9, 9.4, 5, 0.1], [7, 9.4, 5, -0.1]]) {
    pile.add('iron', new CylinderGeometry(0.24, 0.24, long, 10), '#4a4d54', { at: [x, 0.16, z], turn: [Math.PI / 2, 0, turn] });
    for (let k = -2; k <= 2; k++) pile.add('cold', new BoxGeometry(0.1, 0.05, long / 7), '#ffffff', { at: [x - k * 0.17 * Math.sign(turn) * Math.abs(turn) * 6, 0.41, z + (k * long) / 5.6] });
  }
  // The heap of stones that the mill stands on.
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; pile.add('stone', new IcosahedronGeometry(0.22, 0), '#a7a090', { at: [top.x + Math.cos(a) * 1.02, 0.18, top.z + Math.sin(a) * 1.02], turn: [a, a, 0], scale: [1.2, 0.7, 1] }); }
  house(pile);
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(top.x, 3, top.z + 1.8), lamps: [new Vector3(-6.5, 3, 5), new Vector3(6.5, 3, 11)], colors: ['#cfe0ff', '#cfe0ff', '#ffb35c'] },
    wayOut: [[0, -8.8], [0.6, -14], [-3, -26], [-8, -42]],
    ...ground(kit, root, THAW),
    air: { sky: ['#121a34', '#3a3656', '#8a4e44'], stars: 0.8, moon: ['#b4c4f6', 2.7], rim: ['#ff9f6a', 1.8], fill: ['#8797cc', '#544a3c', 1.2], fog: '#2a2a42' },
    // Every main he cuts lets more of the light out.
    warmer: { sky: ['#1c2140', '#6a4a4a', '#d8874a'], moon: ['#ffdcae', 3.4], rim: ['#ffb35c', 3.6], fill: ['#d0b494', '#a8743c', 1.7], fog: '#5a4236' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : (goal?.cut ?? 0) * 0.22),
  };
}

/** The farmhouse behind the squad, with every window white. It is only seen when the camera comes down low. */
function house(pile) {
  pile.add('far', new BoxGeometry(12, 6, 0.6), '#12121c', { at: [0, 3, 30] });
  for (const s of [-1, 1]) pile.add('far', new BoxGeometry(8, 0.4, 2), '#171722', { at: [s * 3.2, 7.1, 30], turn: [0, 0, -s * 0.5] });
  for (const x of [-4, -1.4, 1.4, 4]) for (const y of [2, 4.4]) pile.add('cold', new BoxGeometry(1, 1.3, 0.2), '#ffffff', { at: [x, y, 29.6] });
  pile.add('stone', new ConeGeometry(0.4, 1, 4), '#1c1c26', { at: [4, 8.2, 30] });
}
