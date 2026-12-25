// The low road before dawn: thaw and mud, a wood on both sides, and a bridge at the far end.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, PlaneGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { ground } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { fir } from './millhill.js';
import { pickFrom, stones, tufts } from './pieces.js';

/** Mud with the snow going from it. */
const THAW = { tones: ['#8a7458', '#94805f', '#806c52', '#9a8767'], tuft: '#a3a184', step: '#8d8c78', dry: ['#8d8566', '#b4b6ac'], cut: '#2e2017', earth: ['#543c2a', '#6d5138'] };

export function buildLowRoad(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(241), between = (a, b) => a + random() * (b - a);
  const bridge = spot(cellAt(3, 0)), foot = spot(cellAt(3, 12)).z;
  pile.add('mud', new PlaneGeometry(110, 110, 20, 20), '#4f5650', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.1, -10] });
  // Banks, patched with old snow, and the wood standing on them.
  for (const s of [-1, 1]) {
    for (let z = -8.6; z < foot + 2; z += 1.5) {
      pile.add('mud', new IcosahedronGeometry(1.6, 1), pickFrom(['#4d5142', '#565a48', '#474b3e'], between), { at: [s * between(8.1, 8.6), 0, z], scale: [1, between(0.55, 0.8), 1.05], turn: [0, between(0, 3), 0] });
      if (between(0, 1) < 0.55) pile.add('soft', new IcosahedronGeometry(between(0.5, 0.9), 1), '#c9d3df', { at: [s * between(7.6, 8.4), between(0.75, 0.95), z + 0.4], scale: [1.2, 0.35, 1], turn: [0, z, -s * 0.3] });
      tufts(pile, between, s * 7.2, z, { count: 4, y: 0.1, tall: 0.45, color: '#9a9776' });
    }
    for (let z = -11; z < foot - 1; z += 2.7) fir(pile, s * between(9.8, 11.6), z, between(2.8, 4.2), between, false);
    for (const [z, k] of [[-9, 0.95], [-1.6, 0.85], [5.8, 0.9]]) pile.put('tree', s * (9.4 + (z % 1)), 0.2, z + s, z + s, k);
    stones(pile, between, s * 7, s * 3 + 2, { count: 6, size: [0.15, 0.35], color: '#77776f' });
  }
  // The bridge, with nothing on the other side of it but road.
  for (let k = 0; k < 11; k++) pile.add('wood', new BoxGeometry(6, 0.16, 0.62), pickFrom(['#6a5238', '#5c4630', '#755b3f'], between), { at: [bridge.x, 0.08, bridge.z - 1.5 - k * 0.68], turn: [0, between(-0.02, 0.02), 0] });
  for (const s of [-1, 1]) {
    for (const z of [-1.4, -4.4, -7.4]) { pile.add('wood', new BoxGeometry(0.36, 2, 0.36), '#5c4630', { at: [bridge.x + s * 3, 0.9, bridge.z + z] }); pile.add('soft', new BoxGeometry(0.42, 0.1, 0.42), '#c9d3df', { at: [bridge.x + s * 3, 1.94, bridge.z + z] }); }
    for (const y of [0.8, 1.4]) pile.add('wood', new BoxGeometry(0.16, 0.18, 6.4), '#6a5238', { at: [bridge.x + s * 3, y, bridge.z - 4.4] });
  }
  pile.add('water', new BoxGeometry(60, 0.06, 5.4), '#25364a', { at: [0, -0.04, bridge.z - 4.6] });
  // The Company's lamps along the rail. White, like everything of theirs now.
  for (const s of [-1, 1]) { pile.add('iron', new CylinderGeometry(0.05, 0.05, 0.6, 5), '#2d2f34', { at: [bridge.x + s * 3, 2.2, bridge.z - 1.4] }); pile.add('cold', new CylinderGeometry(0.15, 0.11, 0.34, 6), '#ffffff', { at: [bridge.x + s * 3, 2.6, bridge.z - 1.4] }); }
  // A signpost, pointing home.
  pile.add('wood', new CylinderGeometry(0.08, 0.1, 2.4, 6), '#6a4c2a', { at: [6.9, 1.2, foot - 1] });
  pile.add('wood', new BoxGeometry(1.4, 0.36, 0.08), '#c9b98f', { at: [6.7, 2.1, foot - 0.95], turn: [0, 0.2, -0.05] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));
  return {
    root,
    lights: { shed: new Vector3(0, 3, 0), lamps: [new Vector3(bridge.x - 3, 2.8, bridge.z - 1.2), new Vector3(bridge.x + 3, 2.8, bridge.z - 1.2)], colors: ['#ff9a3c', '#b9cfff', '#b9cfff'] },
    wayOut: [[bridge.x, bridge.z - 1.6], [bridge.x, bridge.z - 9], [bridge.x + 2, -24], [6, -42]],
    ...ground(kit, root, THAW),
    air: { sky: ['#141c34', '#3a4260', '#8a6a6a'], stars: 0.5, moon: ['#b4c6f4', 3.1], rim: ['#c9b0b4', 1.6], fill: ['#8c9cc8', '#544c40', 1.25], fog: '#2a3048' },
    // Dawn, when he climbs down.
    warmer: { sky: ['#4a5c86', '#c08a74', '#ffc08a'], moon: ['#ffdcb0', 3.2], rim: ['#ffa866', 2.6], fill: ['#a8b0d0', '#6a5a44', 1.4], fog: '#8a6c68' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : ((8 - goal.buckles) / 8) * 0.35),
  };
}
