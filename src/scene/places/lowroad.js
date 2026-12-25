// The low road before dawn: thaw and mud, a wood on both sides, and a bridge at the far end.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { ground, ploughed } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { chain, front, rib, sentinel, strew } from './gothic.js';
import { fir } from './millhill.js';
import { pickFrom, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';

/** Mud with the snow going from it. */
const THAW = { tuft: '#7f7d62', step: '#4a4034', dry: ['#7d7556', '#8f9088'], earth: ['#543c2a', '#6d5138'] };

export function buildLowRoad(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(241), between = (a, b) => a + random() * (b - a);
  const bridge = spot(cellAt(3, 0)), foot = spot(cellAt(3, 12)).z;
  // Banks, patched with old snow, and the wood standing on them.
  for (const s of [-1, 1]) {
    for (let z = -8.6; z < foot + 2; z += 1.5) {
      pile.add('mud', new IcosahedronGeometry(1.6, 1), pickFrom(['#4d5142', '#565a48', '#474b3e'], between), { at: [s * between(8.1, 8.6), 0, z], scale: [1, between(0.55, 0.8), 1.05], turn: [0, between(0, 3), 0] });
      if (between(0, 1) < 0.55) pile.add('soft', new IcosahedronGeometry(between(0.5, 0.9), 1), '#c9d3df', { at: [s * between(7.6, 8.4), between(0.75, 0.95), z + 0.4], scale: [1.2, 0.35, 1], turn: [0, z, -s * 0.3] });
      tufts(pile, between, s * 7.2, z, { count: 4, y: 0.1, tall: 0.45, color: '#9a9776' });
    }
    for (let z = -11; z < foot - 1; z += 2.7) fir(pile, s * between(9.8, 11.6), z, between(2.8, 4.2), between, false);
    for (const z of [-10, -5.6, 1, 6.6]) fir(pile, s * between(8.8, 9.6), z, between(1.6, 2.4), between, false);
    stones(pile, between, s * 7, s * 3 + 2, { count: 6, size: [0.15, 0.35], color: '#77776f' });
  }
  // The bridge, with nothing on the other side of it but road.
  for (let k = 0; k < 11; k++) pile.add('wood', new BoxGeometry(6, 0.16, 0.62), pickFrom(['#6a5238', '#5c4630', '#755b3f'], between), { at: [bridge.x, 0.08, bridge.z - 1.5 - k * 0.68], turn: [0, between(-0.02, 0.02), 0] });
  for (const s of [-1, 1]) {
    for (const z of [-1.4, -4.4, -7.4]) { pile.add('wood', new BoxGeometry(0.36, 2, 0.36), '#5c4630', { at: [bridge.x + s * 3, 0.9, bridge.z + z] }); pile.add('soft', new BoxGeometry(0.42, 0.1, 0.42), '#c9d3df', { at: [bridge.x + s * 3, 1.94, bridge.z + z] }); }
    for (const y of [0.8, 1.4]) pile.add('wood', new BoxGeometry(0.16, 0.18, 6.4), '#6a5238', { at: [bridge.x + s * 3, y, bridge.z - 4.4] });
  }
  // The Company's lamps along the rail. White, like everything of theirs now.
  for (const s of [-1, 1]) { pile.add('iron', new CylinderGeometry(0.05, 0.05, 0.6, 5), '#2d2f34', { at: [bridge.x + s * 3, 2.2, bridge.z - 1.4] }); pile.add('cold', new CylinderGeometry(0.15, 0.11, 0.34, 6), '#ffffff', { at: [bridge.x + s * 3, 2.6, bridge.z - 1.4] }); }
  // A signpost, pointing home.
  pile.add('wood', new CylinderGeometry(0.08, 0.1, 2.4, 6), '#6a4c2a', { at: [6.9, 1.2, foot - 1] });
  pile.add('wood', new BoxGeometry(1.4, 0.36, 0.08), '#c9b98f', { at: [6.7, 2.1, foot - 0.95], turn: [0, 0.2, -0.05] });
  // The bridge goes through the oldest thing on the road. It had a door once.
  front(pile, bridge.x, bridge.z - 4.6, { wide: 8, high: 10, door: true, light: 'cold' });
  for (const s of [-1, 1]) { sentinel(pile, bridge.x + s * 5, bridge.z - 1.6, { turn: -s * 0.3, light: 'cold' }); for (let z = -4; z < foot; z += 5) rib(pile, s * 9, z, s, { high: 7.6, light: 'cold' }); chain(pile, [bridge.x + s * 3, 3, bridge.z - 1.4], [bridge.x + s * 4, 6.4, bridge.z - 4.4], { sag: 1, link: 0.3 }); }
  strew(pile, [['tower', -10, -8, 0.5, 1.2], ['hangtree', 7.4, -2.6, 2, 1], ['graves', -5.4, -1.6, 0.3], ['graves', 4.5, 2.4, -0.4], ['rootree', -5.2, 2.7, 0.8, 0.62], ['church', 12, -7, -0.6, 1.2]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'earth', colors: ['#1c1f24', '#363a3c'] }, tile: { is: 'earth', colors: ['#38352f', '#665c4a'] }, other: { is: 'earth', colors: ['#1d1512', '#4a372a'] }, cover: ploughed, joint: 0.95, frames: 0.45, wet: 0.95, water: 0.5, veins: 1, outside: 0.75,
      windows: [[bridge.x, bridge.z - 3.8, 1.8, 12]], windowColors: ['#a4c0ff', '#ffa860'],
      places: { water: [[-4.6, -2, 1.5, 0.8, 0.9], [3.8, 3.4, 1.2, 1.1, 0.9], [-3, 8.4, 1.6, 0.9, 0.9], [5.4, 9.8, 1, 1.6, 0.8], [0, bridge.z - 4.6, 14, 2.8, 1], [1, foot + 2, 3.6, 1.3, 1]], dark: [[-8, 3, 1.4, 13, 0.6], [8, 3, 1.4, 13, 0.6]] } },
    mist: 1.3, deep: 8, drift: [{ is: 'light', count: 50 }, 'ash'], cold: [[bridge.x, 3.8, bridge.z - 4.8, 7]], shafts: { windows: [[bridge.x, 0.8, 6, bridge.z - 4.8, 1.8, 12]], color: '#9dbcff', strength: 0.12 },
  });
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(0, 3, 0), lamps: [new Vector3(bridge.x - 3, 2.8, bridge.z - 1.2), new Vector3(bridge.x + 3, 2.8, bridge.z - 1.2)], colors: ['#ff9a3c', '#b9cfff', '#b9cfff'] },
    wild: { herd: ['sheep', 'sheep', 'pig', 'goose', 'goose', 'hen'], birds: { kind: 'rooks', count: 16 } },
    wayOut: [[bridge.x, bridge.z - 1.6], [bridge.x, bridge.z - 9], [bridge.x + 2, -24], [6, -42]],
    ...ground(kit, root, floor, THAW),
    air: { sky: ['#060a14', '#1c2438', '#6c4a40'], clouds: 1, stars: 0.3, moon: ['#a8bee8', 3], rim: ['#ff9a62', 1.7], fill: ['#586c90', '#2c2822', 1.05], fog: '#161c2a', finish: { haze: 1.8, light: 1.35, contrast: 1.2, color: 0.96, shade: '#04060a', glow: 0.8 } },
    // Dawn, when he climbs down.
    warmer: { sky: ['#4a5c86', '#c08a74', '#ffc08a'], moon: ['#ffdcb0', 3.2], rim: ['#ffa866', 2.6], fill: ['#a8b0d0', '#6a5a44', 1.4], fog: '#8a6c68' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : ((8 - goal.buckles) / 8) * 0.35),
  };
}
