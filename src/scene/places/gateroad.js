// The farm road from the barn door to the gate. Quill walks it at dusk, in snow, at the end of campaign 2, and Gilt leaves
// by it at first light, with the snow gone, at the end of campaign 3.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, pickFrom, tufts, wall } from './pieces.js';
import { SNOW, snowfall } from './winter.js';

const ROWS = 9;

export function buildGateRoad(kit, { thawed = false } = {}) {
  const root = new Group(), pile = new Pile(), random = seeded(119), between = (a, b) => a + random() * (b - a);
  pile.add(thawed ? 'mud' : 'snow', new PlaneGeometry(110, 110, 20, 20), thawed ? '#54583e' : '#707c92', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.06, -10] });
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < 7; col++) {
    const { x, z } = spot(cellAt(col, row)), road = col > 1 && col < 5;
    pile.add(thawed ? 'mud' : 'snow', new CylinderGeometry(0.94, 0.98, 0.18, 6), pickFrom(road ? ['#6d6562', '#746b68', '#665f5c'] : thawed ? ['#5f6a40', '#667146', '#59633c'] : SNOW.tones, between), { at: [x, road ? 0.07 : 0.1, z] });
    if (!road) tufts(pile, between, x, z, { count: 2, tall: 0.3, color: thawed ? '#8f9c5a' : '#a9a88c' });
  }
  // Two ruts, all the way down, where the wagon came home.
  for (const s of [-0.55, 0.55]) for (let z = -7; z < 11; z += 1.1) pile.add('mud', new BoxGeometry(0.17, 0.03, 1.12), '#6f625c', { at: [spot(3).x + 0.43 + s, FLOOR + 0.005, z], turn: [0, between(-0.05, 0.05), 0] });
  const gateZ = spot(cellAt(3, 0)).z - 1.4, gateX = spot(3).x + 0.43;
  for (const s of [-1, 1]) {
    wall(pile, between, s * 6.9, -6.2, s * 6.9, 8.4, 1.2, { tones: ['#77767a', '#6b6a70', '#828186'], posts: false });
    if (!thawed) pile.add('soft', new BoxGeometry(0.8, 0.12, 14.8), '#e3e9f0', { at: [s * 6.9, 1.27, 1.1] });
    // The wall the gate is in.
    const from = gateX + s * 1.75, to = s * 14;
    wall(pile, between, Math.min(from, to), gateZ, Math.max(from, to), gateZ, 1.7, { tones: ['#77767a', '#6b6a70', '#828186'], posts: false });
    if (!thawed) pile.add('soft', new BoxGeometry(Math.abs(to - from), 0.13, 0.82), '#a9b2c0', { at: [(from + to) / 2, 1.82, gateZ] });
    pile.add('stone', new BoxGeometry(0.62, 2.1, 0.62), '#8a8890', { at: [gateX + s * 1.55, 1.05, gateZ] });
    pile.add('soft', new BoxGeometry(0.74, 0.14, 0.74), '#7f8794', { at: [gateX + s * 1.55, 2.16, gateZ] });
    pile.add('iron', new CylinderGeometry(0.03, 0.03, 0.5, 5), '#2d2f34', { at: [gateX + s * 1.55, 2.4, gateZ] });
    pile.add('glow', new CylinderGeometry(0.13, 0.1, 0.32, 6), '#ffb04a', { at: [gateX + s * 1.55, 2.62, gateZ] });
    pile.add('iron', new ConeGeometry(0.2, 0.2, 6), '#2d2f34', { at: [gateX + s * 1.55, 2.87, gateZ] });
    pile.put('tree', s * 10.4, 0, -2 + s * 3, s, 0.9);
    pile.put('tree', s * 9.6 + 1, 0, -13 - s * 2, s * 2, 1);
  }
  // Bare trees out past the gate, and the road going to them.
  for (const [x, z, k] of [[-6, -17, 1.1], [4.6, -19, 1], [9.4, -23, 1.2], [-11, -25, 1.3], [0.8, -29, 1.2]]) pile.put('tree', x, 0, z, x, k);
  pile.add(thawed ? 'mud' : 'snow', new PlaneGeometry(2.8, 26), '#625d62', { turn: [-Math.PI / 2, 0, 0], at: [gateX, -0.03, gateZ - 13] });
  pile.build(kit, root);
  // The gate, freshly painted, hung on its left post.
  const gate = new Group(), bars = new Pile();
  for (const y of [0.35, 0.75, 1.15, 1.5]) bars.add('wood', new BoxGeometry(2.5, 0.14, 0.09), '#e9e4d6', { at: [1.25, y, 0] });
  for (const x of [0.06, 1.25, 2.44]) bars.add('wood', new BoxGeometry(0.13, 1.35, 0.11), '#e9e4d6', { at: [x, 0.95, 0] });
  bars.add('wood', new BoxGeometry(2.7, 0.12, 0.08), '#e9e4d6', { at: [1.25, 0.93, 0.02], turn: [0, 0, 0.43] });
  bars.build(kit, gate);
  gate.position.set(gateX - 1.25, 0, gateZ);
  root.add(gate);
  const swing = (k) => { gate.rotation.y = (k - 1) * 1.6; };
  swing(0);
  // Her spanner, on the gatepost, once she has put it there.
  const spanner = new Group(), iron = new Pile();
  iron.add('iron', new BoxGeometry(0.52, 0.07, 0.09), '#a9aeb8', {});
  iron.add('iron', new TorusGeometry(0.11, 0.045, 6, 12, 4.4), '#a9aeb8', { at: [0.33, 0, 0], turn: [Math.PI / 2, 0, 0.9] });
  iron.add('brass', new SphereGeometry(0.05, 7, 6), '#d8a855', { at: [-0.26, 0, 0] });
  iron.build(kit, spanner);
  spanner.position.set(gateX + 1.5, 2.28, gateZ + 0.2);
  spanner.rotation.y = 0.5;
  spanner.visible = false;
  root.add(spanner, ...backdrop(kit, between, { day: thawed }));
  // The scarf Gilt gives her: red wool, and long. It waits out of sight until she does.
  const scarf = new Group(), wool = new Pile();
  wool.add('soft', new TorusGeometry(0.2, 0.085, 7, 14), '#b8382a', { turn: [Math.PI / 2 - 0.15, 0, 0], at: [0, 1.36, 0.06] });
  wool.add('soft', new BoxGeometry(0.15, 0.62, 0.06), '#a83024', { at: [0.13, 1.06, 0.27], turn: [-0.12, 0, 0.12] });
  wool.add('soft', new BoxGeometry(0.15, 0.7, 0.06), '#b8382a', { at: [-0.12, 1.05, -0.2], turn: [0.16, 0, -0.1] });
  wool.build(kit, scarf);
  scarf.visible = false;
  root.add(scarf);
  const snow = snowfall(random, { count: 320, deep: 30, middle: -2 });
  if (!thawed) root.add(snow.flakes);
  return {
    root, swing, spanner, scarf,
    lights: { shed: new Vector3(gateX, 2.6, 11), lamps: [new Vector3(gateX - 1.55, 2.6, gateZ + 0.5), new Vector3(gateX + 1.55, 2.6, gateZ + 0.5)] },
    /** Where she goes when the gate is behind her. */
    away: [[gateX, gateZ - 1.6], [gateX + 0.2, gateZ - 7], [gateX - 0.6, gateZ - 14], [gateX - 3, gateZ - 24]],
    wayOut: [[gateX, gateZ - 2], [gateX, gateZ - 14]],
    reset() { swing(0); spanner.visible = scarf.visible = false; root.add(scarf); },
    air: thawed ? { sky: ['#5d6f92', '#b9a2ae', '#f0c49a'], stars: 0.06, moon: ['#cdd4ee', 2.3], rim: ['#ffc08a', 2.2], fill: ['#aab4d4', '#7a7058', 1.25], fog: '#a29aa6' } : { sky: ['#2a3350', '#6d6a8a', '#d89a86'], stars: 0.2, moon: ['#b9c4ee', 2.1], rim: ['#ffb08a', 1.7], fill: ['#8f9cc6', '#6d6870', 1.05], fog: '#6b6c86' },
    tick: snow.fall,
  };
}
