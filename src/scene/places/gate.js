// The farm gate from inside: a thick wall with the market wagon jammed in the gap, a ledge each side, and the winch yard behind.
import { BoxGeometry, ConeGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { GATEHOUSE } from '../../missions/gatehouse.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, main, sentinel, spire, stack, strew } from './gothic.js';
import { FLOOR, bale, basket, hedge, risers, stones, tomb, tufts, wall, wheel } from './pieces.js';
import { setUp } from './setting.js';

export function buildGate(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(44), between = (a, b) => a + random() * (b - a);
  const { terrain } = GATEHOUSE;
  risers(pile, between, terrain);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), row = colRow(cell)[1];
    if (kind === 'bale') bale(pile, x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'open' && row < 4 && Math.abs(colRow(cell)[0] - 3) > 1) tufts(pile, between, x, z, { count: 5, tall: 0.24, color: '#5a6040' });
    if (kind === 'rough') stones(pile, between, x, z, { count: 9 });
    if (kind === 'cart') jammedWagon(pile, x, z);
    if (kind === 'step') for (const s of [-1, 1]) pile.add('stone', new BoxGeometry(0.34, 0.5, 0.3), '#8a8170', { at: [x + s * 0.5, 0.8, z - 0.72] });
    if (kind === 'wall' && row === 4) tower(pile, x, z);
    if (kind === 'wall' && row === 7) tomb(pile, x, z);
  });
  const gateZ = spot(28).z;
  wall(pile, between, -15, gateZ, -6.6, gateZ, 2.4, { thick: 1.1, posts: false }); wall(pile, between, 6.6, gateZ, 15, gateZ, 2.4, { thick: 1.1, posts: false });
  for (const s of [-1, 1]) { wall(pile, between, s * 7.7, 1.4, s * 7.7, 7.6, 1.6); hedge(pile, between, s * 7.7, -8.4, s * 7.7, -1.8); }
  basket(pile, -6.9, 3.4, 2.5); basket(pile, 7, 3.4, 2.5); basket(pile, -6.6, -7.4, 2.5);
  // The gatehouse was a church's worth of stone before it was a gate. This is what is left on each side, and what it looks out at.
  for (const s of [-1, 1]) { spire(pile, s * 8.6, gateZ - 0.2, 9.5, { wide: 1.9 }); banner(pile, between, s * 6.9, gateZ + 1.1, 4.8, { long: 2.6 }); stack(pile, s * 11, 5, 8); sentinel(pile, s * 6.6, -9.4, { turn: -s * 0.25, k: 1.05 }); main(pile, s * 9.3, -13, s * 9.3, gateZ - 1.6, { r: 0.5, y: 0.7 }); }
  front(pile, 0.4, -11.4, { wide: 7, high: 8.8, door: true });
  const verge = (cell) => colRow(cell)[1] < 4;
  strew(pile, [['pot', -4.2, 2.1], ['crates', 4.6, 1.9, 0.4], ['lantern', -2.4, 2.8, 2.4, 0.85], ['stook', 5.2, 3.1, 1], ['tower', -11, -7, 0.5, 1.15], ['graves', 6.6, -1.6, -0.4]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'grass', colors: ['#222b26', '#3a4430'] }, tile: { is: 'slabs', colors: ['#45444c', '#6b6564'] }, other: { is: 'earth', colors: ['#40322a', '#63503c'] }, cover: (cell, kind, col) => (kind === 'rough' ? 'other' : !verge(cell) ? 'tile' : Math.abs(col - 3) < 2 ? 'other' : 'land'), joint: 0.95, frames: 0.55, seal: 0.5, wet: 0.6, water: 0.2, outside: 0.75,
      places: { other: [[0, -11, 3, 5, 1]], water: [[-1.6, 5.6, 1, 0.7, 0.6], [2.2, 3.4, 0.9, 0.7, 0.6], [0.6, -4.6, 0.8, 1.2, 0.6], [1, 9.4, 3.4, 1.4, 1]], dark: [[0, gateZ, 9, 1.4, 0.55], [-8.2, 4, 1.4, 6, 0.6], [8.2, 4, 1.4, 6, 0.6]] } },
    mist: 0.9, drift: [{ is: 'ash', count: 60 }], halos: [[0.4, 3.6, -11.8, 6]],
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(0, 3, 6.6), lamps: [new Vector3(-6.9, 3.4, 3.4), new Vector3(7, 3.4, 3.4)] },
    wild: { herd: ['sheep', 'sheep', 'sheep', 'dog', 'hen', 'hen'], birds: { kind: 'rooks', count: 14, perch: [[4.6, 1.5, 9], [-2.4, 2.6, 9.8]] } },
    wayOut: [[0, -8.4], [0, -13], [1, -24], [4, -40]],
    air: { sky: ['#060a1c', '#1c2a58', '#8a4a34'], clouds: 1, rift: 0.8, stars: 0.6, moon: ['#93b0ff', 3.6], rim: ['#ff9a45', 1.8], fill: ['#5a72b8', '#3a2a22', 1], fog: '#141c38', finish: { haze: 1.4, light: 1.35, contrast: 1.2, color: 1.05, shade: '#04060e', glow: 0.75 } },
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
