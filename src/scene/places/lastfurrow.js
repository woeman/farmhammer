// Harrow Hill at dusk, from the long pasture up to the mill, with four white pipes running down to the house. What the plough turns over glows.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { ground, ploughed } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, rib, sentinel, stack, strew } from './gothic.js';
import { pickFrom, tufts } from './pieces.js';
import { setUp } from './setting.js';

const THAW = { tuft: '#7c8060', step: '#4a4030', dry: ['#8a8458', '#968e68'], earth: ['#5d3a21', '#7a5132'] };

export function buildLastFurrow(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(307), between = (a, b) => a + random() * (b - a), top = spot(cellAt(3, 1));
  // What is left of the snow, in the shade.
  for (let i = 0; i < 26; i++) pile.add('snow', new CylinderGeometry(between(0.5, 1.2), between(0.7, 1.4), 0.08, 9), '#8b98b0', { at: [(i % 2 ? 1 : -1) * between(6.9, 12), 0, between(-9, 17)], scale: [1, 1, between(0.5, 0.9)], turn: [0, between(0, 3), 0] });
  for (const s of [-1, 1]) {
    for (let z = -9; z < 17; z += 1.15) {
      const size = between(0.6, 0.95);
      pile.add('hay', new IcosahedronGeometry(size, 1), pickFrom(['#33402f', '#3c4a36', '#2c382a'], between), { at: [s * (8.4 + between(-0.2, 0.3)), size * 0.5, z], turn: [z, between(0, 3), 0], scale: [1, between(0.8, 1.1), 1.1] });
    }
    for (let i = 0; i < 20; i++) tufts(pile, between, s * between(6.6, 7.6), between(-8, 16), { count: 4, y: 0, tall: 0.4, color: '#8f9468' });
  }
  // The mains come up out of the ground at the edge of the field, on their way down to the house.
  for (const [x, z, long, turn] of [[-7.4, 1.6, 5.4, 0.16], [7.4, 1.6, 5.4, -0.16], [-6.9, 9.4, 5, 0.1], [7, 9.4, 5, -0.1]]) {
    pile.add('iron', new CylinderGeometry(0.24, 0.24, long, 10), '#4a4d54', { at: [x, 0.16, z], turn: [Math.PI / 2, 0, turn] });
    for (let k = -2; k <= 2; k++) pile.add('cold', new BoxGeometry(0.1, 0.05, long / 7), '#ffffff', { at: [x - k * 0.17 * Math.sign(turn) * Math.abs(turn) * 6, 0.41, z + (k * long) / 5.6] });
  }
  // The heap of stones that the mill stands on.
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; pile.add('stone', new IcosahedronGeometry(0.22, 0), '#a7a090', { at: [top.x + Math.cos(a) * 1.02, 0.18, top.z + Math.sin(a) * 1.02], turn: [a, a, 0], scale: [1.2, 0.7, 1] }); }
  house(pile);
  // Everything the farm ever was stands round this field: ribs down both sides, and the great door at the top of it, with the sky torn open above.
  front(pile, 0, -13, { wide: 8.4, high: 11, door: true });
  for (const s of [-1, 1]) { for (const [z, high] of [[-5, 8.4], [0, 7.4], [5, 8.4], [10, 7.4]]) rib(pile, s * 9.2, z, s, { high }); sentinel(pile, s * 6.6, -9.6, { turn: -s * 0.3, k: 1.1 }); banner(pile, between, s * 5.2, -11, 6.4, { long: 3.4 }); stack(pile, s * 11.4, -11, 9); }
  strew(pile, [['church', -10.4, -6, 0.6, 1.25], ['tower', 11, -7, -0.5, 1.2], ['graves', -5.6, -1.4, 0.4], ['graves', 5.8, -1.8, -0.4], ['stook', -4.8, 2, 0.4], ['stook', 5, 2.3, 1.2]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'grass', colors: ['#1f1e24', '#38352f'] }, tile: { is: 'grass', colors: ['#33362e', '#58553a'] }, other: { is: 'earth', colors: ['#2a1812', '#5c3a22'] }, cover: ploughed, joint: 0.95, frames: 0.45, wet: 0.4, veins: 2, outside: 0.8,
      windows: [[0, -12, 1.9, 10]], windowColors: ['#ff8a40', '#ffb04a'], places: { other: [[0, -11.6, 2.2, 2.6, 1]], dark: [[-8.6, 2, 1.4, 13, 0.55], [8.6, 2, 1.4, 13, 0.55]] } },
    mist: 0.9, deep: 8, drift: [{ is: 'gold', count: 150 }, { is: 'ash', count: 60 }], halos: [[0, 4.2, -13.4, 7.5]], shafts: { windows: [[0, 0.8, 6.6, -13.4, 1.9, 11]], color: '#ff9040', strength: 0.13 },
  });
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(top.x, 3, top.z + 1.8), lamps: [new Vector3(-6.5, 3, 5), new Vector3(6.5, 3, 11)], colors: ['#cfe0ff', '#cfe0ff', '#ffb35c'] },
    wild: { herd: ['cow', 'sheep', 'sheep', 'pig', 'goose', 'hen', 'hen'], birds: { kind: 'rooks', count: 18 } },
    wayOut: [[0, -8.8], [0.6, -14], [-3, -26], [-8, -42]],
    ...ground(kit, root, floor, THAW),
    air: { sky: ['#080616', '#30204c', '#a0402c'], clouds: 1, rift: 1, stars: 0.8, moon: ['#b0a8f0', 2.7], rim: ['#ff8a4c', 2.6], fill: ['#565a88', '#382a22', 1], fog: '#22182c', finish: { haze: 1.4, light: 1.35, contrast: 1.22, color: 1.05, shade: '#07040c', glow: 0.85 } },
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
