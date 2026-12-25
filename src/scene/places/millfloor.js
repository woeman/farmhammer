// The round floor of the mill at dusk. The wheel fills the middle of it, and white light drips from the ceiling like water.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, distance, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_TREADWHEEL } from '../../missions/treadwheel.js';
import { Pile, backdrop } from '../yard.js';
import { FLOOR, board, land, pickFrom, stones } from './pieces.js';
import { snowfall } from './winter.js';

const STONE = ['#8f8a80', '#827d74', '#9b958a'], PLANKS = ['#7a5c3a', '#6e5232', '#856543', '#755636'];

export function buildMillFloor(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(219), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_TREADWHEEL, middle = spot(cellAt(3, 3)), centre = { x: 0, z: 0.4 };
  land(pile, '#8d99ae');
  pile.add('stone', new CylinderGeometry(8.7, 8.9, 0.14, 40), '#4b423a', { at: [centre.x, -0.02, centre.z] });
  board(pile, between, terrain, {
    tones: PLANKS, surface: 'wood',
    // The floorboards run round the wheel in rings.
    lie(cell, kind, x, z) {
      if (kind === 'wall') return true;
      const ring = distance(cell, cellAt(3, 3)), turn = Math.atan2(x - middle.x, z - middle.z);
      pile.add('wood', new CylinderGeometry(0.93, 0.98, 0.18, 6), PLANKS[ring % 4], { at: [x, 0.07, z] });
      if (ring) for (const o of [-0.3, 0.3]) pile.add('wood', new BoxGeometry(1.25, 0.012, 0.03), '#4a3622', { at: [x + Math.sin(turn) * o, FLOOR + 0.006, z + Math.cos(turn) * o], turn: [0, turn, 0] });
      return true;
    },
  });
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
  pile.build(kit, root);
  const snow = snowfall(random, { count: 160, wide: 10, deep: 10, middle: -15, high: 9 });
  root.add(...backdrop(kit, between, { mill: false }), snow.flakes);
  const drops = falling(kit, root, random);
  const x = spot(3).x;
  return {
    root,
    lights: { shed: new Vector3(middle.x, 4.4, middle.z + 0.6), lamps: [new Vector3(-5.4, 3, 2.6), new Vector3(5.4, 3, 2.6)], colors: ['#b9cfff', '#b9cfff', '#ffb35c'] },
    wayOut: [[x, -7.4], [x, -10], [x, -14], [-3, -24], [-9, -40]],
    air: { sky: ['#3a4a6e', '#8d86a4', '#d9b0a0'], stars: 0, moon: ['#cfdcff', 2.6], rim: ['#c4d4ff', 1.7], fill: ['#a4b2d8', '#6a5644', 1.35], fog: '#6d7590' },
    // Her light comes back, and the room's with it.
    warmer: { moon: ['#ffe0b4', 3], rim: ['#ffb56a', 2.8], fill: ['#c0b0ac', '#8a6644', 1.45], fog: '#80706c' },
    warmth: ({ units, over }) => (over === 'won' ? 1 : 1 - Math.min(1, (units.find((u) => u.kind === 'treadmarrow')?.hp ?? 0) / 36)) * 0.9,
    tick(dt, time) { snow.fall(dt, time); drops(dt); },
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
  for (const [x, z] of LEAKS) for (const [r, y] of [[0.42, 0.19], [0.2, 0.2]]) pile.add('cold', new CylinderGeometry(r, r, 0.012, 14), '#ffffff', { at: [x, y, z], scale: [1.2, 1, 0.8] });
}
/** The drips themselves. */
function falling(kit, root, random) {
  const pile = new Pile(), drops = LEAKS.map(([x, z]) => ({ x, z, y: random() * 6 }));
  pile.add('cold', new SphereGeometry(0.07, 6, 5), '#ffffff', { scale: [0.8, 1.7, 0.8] });
  const all = drops.map((d) => { const one = new Group(); pile.build(kit, one); root.add(one); one.position.set(d.x, d.y, d.z); return one; });
  return (dt) => all.forEach((one, i) => { const y = one.position.y - Math.min(dt, 60) * (0.0032 + i * 0.0002); one.position.y = y < 0.2 ? 5.5 + random() * 3 : y; });
}
