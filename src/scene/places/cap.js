// The half-built mill on a windy night: a stone ring, scaffolding, and a rope that goes up into the dark.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_CAP } from '../../missions/the-cap.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, rib, stack, strew } from './gothic.js';
import { FLOOR, lamp, pickFrom, risers, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';

const CHALK = ['#c9c2b1', '#bdb5a3', '#d5cebd'];

export function buildCap(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(29), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_CAP, mill = spot(cellAt(3, 4));
  risers(pile, between, terrain);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), far = Math.hypot(x - mill.x, z - mill.z);
    if (kind === 'bale') pile.put('crates', x, FLOOR, z, between(-0.4, 0.4), 0.85);
    else if (kind === 'rough') stones(pile, between, x, z, { count: 9, color: '#c9c2b1', size: [0.1, 0.24] });
    else if (kind !== 'wall' && far > 3.6) tufts(pile, between, x, z, { count: 5, color: pickFrom(['#6d7a42', '#7b8449', '#5f6f3b'], between) });
  });
  // The mill so far: a round of good straight stone, open at the top.
  for (let y = 0; y < 3; y++) for (let i = 0; i < 10; i++) {
    const a = ((i + (y % 2) / 2) / 10) * Math.PI * 2;
    pile.add('stone', new BoxGeometry(0.5, 0.36, 0.28), pickFrom(CHALK, between), { at: [mill.x + Math.cos(a) * (0.82 - y * 0.05), 0.3 + y * 0.38, mill.z + Math.sin(a) * (0.82 - y * 0.05)], turn: [0, -a + Math.PI / 2, 0] });
  }
  pile.add('glow', new CylinderGeometry(0.3, 0.3, 0.06, 12), '#ffb04a', { at: [mill.x, 0.5, mill.z] });
  pile.add('brass', new TorusGeometry(0.62, 0.06, 6, 20), '#b98a3e', { at: [mill.x, 1.36, mill.z], turn: [Math.PI / 2, 0, 0] });
  // Building things, all over the hill.
  for (const [x, z, turn] of [[-7.2, -5, 0.2], [7.3, 1.4, -0.3]]) for (let k = 0; k < 4; k++) pile.add('wood', new BoxGeometry(0.3, 0.2, 3), pickFrom(['#7a5c38', '#8a6a42'], between), { at: [x + (k % 2) * 0.36, 0.12 + Math.floor(k / 2) * 0.22, z], turn: [0, turn, 0] });
  for (const [x, z] of [[-7, 4.8], [7.2, -5.6]]) for (let y = 0; y < 2; y++) for (let i = 0; i < 3 - y; i++) pile.add('stone', new BoxGeometry(0.6, 0.4, 0.5), pickFrom(CHALK, between), { at: [x + (i - 1 + y / 2) * 0.64, 0.2 + y * 0.42, z], turn: [0, between(-0.1, 0.1), 0] });
  pile.put('rack', -7.3, 0, 0.6, Math.PI / 2, 0.9);
  for (let i = 0; i < 70; i++) { const a = between(0, 6.3), r = between(8, 11); tufts(pile, between, Math.cos(a) * r, Math.sin(a) * r, { count: 4, y: 0, tall: 0.6 }); }
  pile.add('stone', new IcosahedronGeometry(0.9, 1), '#8b8577', { at: [8, 0.3, 6.4], scale: [1.2, 0.8, 1] });
  pile.add('stone', new ConeGeometry(0.5, 0.5, 6), '#8b8577', { at: [-7.9, 0.2, 7.2] });
  lamp(pile, -6.9, -7.4); lamp(pile, 6.9, 7.4);
  // The iron for the top came out of this: half a cathedral of scaffold, and the stacks that fed it.
  front(pile, 0.4, -11.4, { wide: 7, high: 9.4, door: true });
  for (const s of [-1, 1]) { stack(pile, s * 8.8, -7.6, 8.6); rib(pile, s * 9, 0.4, s, { high: 7.6 }); rib(pile, s * 9, 5, s, { high: 7 }); banner(pile, between, s * 5, -9.2, 5.8, { long: 3.2 }); }
  const chalk = (cell) => Math.hypot(spot(cell).x - mill.x, spot(cell).z - mill.z) < 3.6;
  strew(pile, [['church', -9.4, -5.4, 0.5, 1.15], ['mine', 8.4, -4.2, -0.5, 1.1], ['graves', -4.4, 2.5, 0.3], ['pot', 4.2, 2.1], ['crates', 5.4, 3.1, 0.6], ['lantern', 1.6, 3, 0.6, 0.85]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'grass', colors: ['#1c2438', '#333a40'] }, tile: { is: 'grass', colors: ['#2e3a4c', '#4b5350'] }, other: { is: 'chalk', colors: ['#6d6a74', '#9c968e'] }, cover: (cell) => (chalk(cell) ? 'other' : 'tile'), fall: { from: 11, most: 6 }, joint: 0.95, frames: 0.6, seal: 0.9, wet: 0.35, outside: 0.8,
      windows: [[0.4, -10.8, 1.7, 8]], windowColors: ['#ff9d45', '#ff9d45'], places: { dark: [[mill.x, mill.z, 1.3, 1.2, 0.6], [-8.6, 0, 1.4, 9, 0.5], [8.6, 0, 1.4, 9, 0.5]], other: [[0.4, -10, 2.4, 2.4, 1]] } },
    mist: 0.7, drift: [{ is: 'gold', count: 110 }, 'seeds'], halos: [[mill.x, 1.2, mill.z, 2.6], [0.4, 3.5, -11.8, 6]], shafts: { windows: [[0.4, 0.6, 5.6, -11.6, 1.6, 9]], color: '#ff9a45', strength: 0.1 },
  });
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(mill.x, 2.2, mill.z + 1), lamps: [new Vector3(-6.9, 3.4, -7.4), new Vector3(6.9, 3.4, 7.4)] },
    wild: { herd: ['sheep', 'sheep', 'goose', 'hen', 'hen', 'dog'], birds: { kind: 'rooks', count: 14 } },
    wayOut: [[0.9, -8.6], [2, -13], [5, -22], [9, -36]],
    air: { sky: ['#050918', '#16264e', '#6a4030'], clouds: 1, rift: 1, moon: ['#8fb4ff', 3.8], rim: ['#ff9a48', 2.4], fill: ['#4a62ac', '#302418', 1], fog: '#101a34', finish: { haze: 1.4, light: 1.4, contrast: 1.2, color: 1.06, shade: '#02040e', glow: 0.8 } },
    // One bare arm turns, and for a moment the whole hill is gold.
    warmer: { sky: ['#2a2238', '#8a5a3a', '#ffb45a'], stars: 0.4, moon: ['#ffd9a0', 3.4], rim: ['#ffb56a', 4.2], fill: ['#c9b090', '#8a6030', 2], fog: '#6a4a34' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : (goal.hauls ?? 0) * 0.015),
  };
}
