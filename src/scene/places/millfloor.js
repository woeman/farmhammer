// The round floor of the mill at dusk. The wheel fills the middle of it, and white light drips from the ceiling like water.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_TREADWHEEL } from '../../missions/treadwheel.js';
import { Pile, backdrop } from '../yard.js';
import { chain, rib } from './gothic.js';
import { pickFrom, stones } from './pieces.js';
import { setUp } from './setting.js';

const STONE = ['#55524f', '#4a4846', '#605c57'];

export function buildMillFloor(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(219), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_TREADWHEEL, middle = spot(cellAt(3, 3)), centre = { x: 0, z: 0.4 };
  terrain.forEach((kind, cell) => {
    if (kind !== 'wall') return;
    const { x, z } = spot(cell), [col, row] = colRow(cell);
    if (row !== 3) return;
    // The two great posts that hold the stones up, cut away above everyone's heads.
    pile.add('wood', new CylinderGeometry(0.5, 0.58, 2.4, 10), '#5f4526', { at: [x, 1.2, z] });
    for (const y of [0.4, 2]) pile.add('iron', new TorusGeometry(0.55, 0.06, 6, 18), '#43464c', { at: [x, y, z], turn: [Math.PI / 2, 0, 0] });
    pile.add('wood', new CylinderGeometry(0.49, 0.49, 0.05, 10), '#a8845a', { at: [x, 2.42, z] });
    pile.add('iron', new CylinderGeometry(0.03, 0.03, 0.4, 5), '#2d2f34', { at: [x + (col < 3 ? 0.55 : -0.55), 1.75, z + 0.2] });
  });
  roundWall(pile, between, centre);
  stores(pile, between);
  drips(pile, between);
  // Iron ribs hold the round wall up, and the mains come in between them.
  for (const s of [-1, 1]) { for (const z of [-4, 0.6, 5.2]) rib(pile, s * 8, z, s, { high: 6.8, light: 'cold' }); chain(pile, [s * 3, 5.4, -5.4], [s * 7.4, 4.4, -2.4], { sag: 1.6, link: 0.34 }); for (let i = 0; i < 4; i++) { pile.add('iron', new CylinderGeometry(0.17, 0.17, 6.2 - i * 0.7, 7), '#2e2f36', { at: [spot(3).x + s * (3.4 + i * 0.5), 3.1 - i * 0.35, -6.9 + i * 0.42] }); pile.add('cold', new BoxGeometry(0.08, 0.6, 0.06), '#ffffff', { at: [spot(3).x + s * (3.4 + i * 0.5), 3.6 - i * 0.35, -6.72 + i * 0.42] }); } }
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'snow', colors: ['#242b3c', '#434e64'] }, tile: { is: 'planks', colors: ['#38291e', '#5e4734'] }, other: { is: 'slabs', colors: ['#34323a', '#55525a'] }, joint: 0.8, frames: 0.55, seal: 1, wet: 0.45,
      windows: [[-4.4, -5.6, 0.7, 10], [spot(3).x, -7.6, 1.3, 7], [4.8, -5.6, 0.7, 10]], windowColors: ['#a8c4ff', '#ffb466'],
      places: { other: [[centre.x, centre.z, 8.9, 8.9, 1]], water: LEAKS.map(([lx, lz]) => [lx, lz, 0.9, 0.7, 0.9]), dark: [[-7.2, 0, 1.4, 6.5, 0.6], [7.2, 0, 1.4, 6.5, 0.6]] } },
    mist: 0.4, drift: ['light', { is: 'dust', count: 90 }], cold: [[middle.x, 1.6, middle.z, 5], ...LEAKS.map(([lx, lz]) => [lx, 0.4, lz, 1])], shafts: { windows: [[-4.4, 1.9, 3.6, -7.2, 0.4, 12], [4.8, 1.9, 3.6, -7.2, 0.4, 12]], color: '#a8c4ff', strength: 0.14 },
  });
  root.add(...backdrop(kit, between, { mill: false }));
  const drops = falling(kit, root, random);
  const x = spot(3).x;
  return {
    root,
    lights: { shed: new Vector3(middle.x, 4.4, middle.z + 0.6), lamps: [new Vector3(-5.4, 3, 2.6), new Vector3(5.4, 3, 2.6)], colors: ['#b9cfff', '#b9cfff', '#ffb35c'] },
    wild: { herd: ['hen', 'hen', 'hen', 'rooster'], birds: { kind: 'bats', count: 10, over: [0, 6, -3, 4.5] } },
    wayOut: [[x, -7.4], [x, -10], [x, -14], [-3, -24], [-9, -40]],
    air: { sky: ['#0e1830', '#33405e', '#7a6070'], clouds: 1, stars: 0, moon: ['#a8c4ff', 2.7], rim: ['#b4ccff', 2.2], fill: ['#5f76ac', '#33291f', 0.95], fog: '#1a2238', finish: { haze: 1.3, light: 1.35, contrast: 1.2, color: 1.02, shade: '#04060e', glow: 0.8 } },
    // Her light comes back, and the room's with it.
    warmer: { moon: ['#ffe0b4', 3], rim: ['#ffb56a', 2.8], fill: ['#c0b0ac', '#8a6644', 1.45], fog: '#80706c' },
    warmth: ({ units, over }) => (over === 'won' ? 1 : 1 - Math.min(1, (units.find((u) => u.kind === 'treadmarrow')?.hp ?? 0) / 36)) * 0.9,
    tick(dt) { drops(dt); },
  };
}

/** The wall of the mill: high at the back, with the door in it, and low where the player looks in. */
function roundWall(pile, between, { x: cx, z: cz }) {
  const R = 8.35, n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R, back = (1 - Math.cos(a)) / 2; // 0 at the player's side, 1 at the door.
    if (Math.abs(x - spot(3).x) < 1.5 && z < 0) continue;
    const high = 0.5 + back ** 2.2 * 5.2;
    for (let y = 0, k = 0; y < high; y += 0.62, k++) pile.add('stone', new BoxGeometry(1.29, 0.58, 0.62), pickFrom(STONE, between), { at: [x + Math.cos(a) * (k % 2 ? 0.1 : -0.1), y + 0.3, z - Math.sin(a) * (k % 2 ? 0.1 : -0.1)], turn: [0, a, 0] });
  }
  const x = spot(3).x, z = cz - R;
  for (const s of [-1, 1]) {
    pile.add('stone', new BoxGeometry(0.6, 4, 0.9), '#a29c90', { at: [x + s * 1.35, 2, z] });
    // The door is open. There is only snow outside.
    pile.add('wood', new BoxGeometry(1.15, 3.4, 0.12), '#6b4a2c', { at: [x + s * 2.1, 1.75, z + 0.75], turn: [0, -s * 0.5, 0] });
  }
  pile.add('stone', new BoxGeometry(3.4, 0.7, 0.9), '#a29c90', { at: [x, 4.2, z] });
  // Tall windows, with the last of the day in them.
  for (const a of [Math.PI - 0.62, Math.PI + 0.62, Math.PI - 1.05, Math.PI + 1.05]) pile.add('cold', new BoxGeometry(0.6, 1.7, 0.1), '#ffffff', { at: [cx + Math.sin(a) * (R - 0.34), 2.7, cz + Math.cos(a) * (R - 0.34)], turn: [0, a, 0] });
  // Beams overhead at the back only, so nothing hides the floor.
  pile.add('wood', new BoxGeometry(12.6, 0.42, 0.42), '#4d3820', { at: [cx, 5.4, cz - 5.9] });
  for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.36, 0.36, 3), '#4d3820', { at: [s * 3, 5.6, cz - 7] });
}

/** Sacks, millstones and Quill's old bench along the wall. */
function stores(pile, between) {
  for (const [x, z] of [[-6.9, -3.2], [-7.3, -2.4], [6.8, -3.4], [7.3, 4.3], [-6.4, 5.2]]) {
    pile.add('soft', new SphereGeometry(0.5, 9, 7), pickFrom(['#b6a37e', '#a8946e', '#c2b08c'], between), { at: [x, 0.42, z], scale: [1, 1.1, 0.85], turn: [0, x, 0.1] });
    pile.add('soft', new ConeGeometry(0.16, 0.26, 6), '#8f7c58', { at: [x, 1, z] });
  }
  for (const [x, z, y] of [[6.9, 1.6, 0.2], [6.9, 1.6, 0.5]]) { pile.add('stone', new CylinderGeometry(0.85, 0.85, 0.28, 18), y > 0.3 ? '#b0a898' : '#9a9284', { at: [x, y, z] }); pile.add('iron', new CylinderGeometry(0.16, 0.16, 0.3, 8), '#33353a', { at: [x, y + 0.02, z] }); }
  pile.put('rack', -7.2, 0, 1.2, Math.PI / 2, 0.9);
  stones(pile, between, 5.6, 6.4, { count: 5, size: [0.08, 0.18], color: '#8f8a80' });
  for (const [x, z] of [[-5.5, 2.7], [5.5, 2.7]]) { pile.add('iron', new CylinderGeometry(0.05, 0.08, 2.3, 6), '#2d2f34', { at: [x * 1.2, 1.15, z] }); pile.add(x < 0 ? 'cold' : 'glow', new CylinderGeometry(0.16, 0.12, 0.4, 6), x < 0 ? '#ffffff' : '#ffb04a', { at: [x * 1.2, 2.45, z] }); pile.add('iron', new ConeGeometry(0.3, 0.34, 6), '#2d2f34', { at: [x * 1.2, 2.82, z] }); }
}

const LEAKS = [[-3.4, -5.2], [2.7, -5.4], [-5.9, 0.4], [6, -0.6], [-2.6, 6.2]];
/** Pools of light on the floor, under each leak. */
function drips(pile) {
  for (const [x, z] of LEAKS) for (const [r, y] of [[0.13, 0.2]]) pile.add('cold', new CylinderGeometry(r, r, 0.012, 14), '#ffffff', { at: [x, y, z], scale: [1.2, 1, 0.8] });
}
/** The drips themselves. */
function falling(kit, root, random) {
  const pile = new Pile(), drops = LEAKS.map(([x, z]) => ({ x, z, y: random() * 6 }));
  pile.add('cold', new SphereGeometry(0.07, 6, 5), '#ffffff', { scale: [0.8, 1.7, 0.8] });
  const all = drops.map((d) => { const one = new Group(); pile.build(kit, one); root.add(one); one.position.set(d.x, d.y, d.z); return one; });
  return (dt) => all.forEach((one, i) => { const y = one.position.y - Math.min(dt, 60) * (0.0032 + i * 0.0002); one.position.y = y < 0.2 ? 5.5 + random() * 3 : y; });
}
