// The land of campaign 3: the farm in midwinter, from the lower yard round by the old wood and back to its own front door.
// land.js lends its brushes and draws the picture.
import { CapsuleGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from '../../vendor/three.js';

export const PLACES = {
  'the-lamp-round': [-6, 30], 'the-treadwheel': [9, 18], 'the-count': [-8.5, 5], 'the-low-road': [8.5, -7],
  'the-amber-wood': [-8, -20], 'the-open-gate': [8.5, -32], 'the-last-furrow': [-7.5, -44], 'the-farmhouse': [3, -61],
};
export const PONDS = [[15, 31, 2.8], [-17, -7, 2.2], [17.5, -21, 2]];
export const HEDGES = [[-21, 21, -9, 19], [-3, 10, 4, 9], [-20, -9, -10, -10], [10, -46, 20, -45], [-20, -55, -9, -56]];
/** How white the fields are, from 0 to 1. */
export const SNOW = 0.62;

const CHALK = ['#d8d1c0', '#c6beab', '#e6e0d0'], TIMBER = ['#8a6a42', '#7a5c38', '#94734a'], STONE = ['#8d8678', '#7c776d', '#9a9180'], BRICK = ['#a39b8c', '#8d8678', '#b0a797'], SLATE = ['#3b3f4d', '#444857'];

export const height = (x, z, bump) => bump(x, z, 3, -66, 17) * 5.5 + bump(x, z, -8, -49, 11) * 3 + bump(x, z, 9, 14, 9) * 2.4;

export function build({ near, warm, lamp, wall, tree, fir, hall, box, pick, won }) {
  const drift = (x, z, size) => near(x, z)('stone', new DodecahedronGeometry(1, 1), '#dfe6f4', [0, 0, 0], [0, 0, 0], [size, size * 0.3, size * 0.7]);

  // 1. The lower yard: two rows of stalls, a trough, and the lamps being taken in.
  let [x, z] = PLACES['the-lamp-round'];
  for (const side of [-1, 1]) {
    const put = near(x + side * 4.6, z - 3.4, side * -0.28);
    hall(put, { w: 3.4, h: 2.4, d: 7.4, rise: 2, bays: 4 });
    for (let i = 0; i < 3; i++) put('glow', box(0.26, 0.36, 0.26), '#fff', [-side * 1.95, 1.7, -2.4 + i * 2.4]);
  }
  let put = near(x, z - 1.4, 0.2);
  put('stone', box(2.6, 0.7, 1), STONE[0], [0, 0.4, 0]); put('water', box(2.2, 0.06, 0.6), '#b9cbe0', [0, 0.78, 0]);
  wall([[x - 3, z - 7.6], [x + 3, z - 7.6]], 1.5);
  drift(x - 1.6, z - 5.4, 1.5); drift(x + 1.9, z - 4.6, 1.1);
  warm(x, 3, z - 1.4, 66, 13); warm(x + 1, 2.4, z - 5, 30, 9);

  // 2. The mill, with nothing in its sails.
  [x, z] = PLACES['the-treadwheel'];
  mill(near(x + 0.4, z - 4.4), { box, pick, crack: false });
  for (const [a, b] of [[-3.4, 0.4], [3.6, -0.6]]) for (let i = 0; i < 3; i++) near(x + a, z + b, a)('hay', new CapsuleGeometry(0.42, 0.5, 3, 8), '#c9b78c', [(i % 2) * 0.8, 0.4 + (i === 2 ? 0.7 : 0), i === 1 ? 0.2 : 0], [0, 0, 1.4]);
  drift(x - 4.4, z - 3.6, 1.4);
  warm(x, 3, z - 0.6, 70, 13); warm(x + 0.4, 9, z, 40, 10);

  // 3. The back of the farmhouse, with one window lit and the kitchen door ajar.
  [x, z] = PLACES['the-count'];
  put = near(x, z - 4, 0.3);
  hall(put, { w: 6, h: 4.2, d: 5.4, rise: 3.8, walls: 'stone', bays: 3, tones: BRICK });
  for (const side of [-1, 1]) { put('stone', box(0.9, 4, 0.9), STONE[1], [side * 1.9, 7.4, -1]); for (const o of [-0.22, 0.22]) put('stone', new CylinderGeometry(0.15, 0.18, 0.7, 6), '#5d4a40', [side * 1.9 + o, 9.7, -1]); }
  put('stone', box(2.4, 0.3, 1.4), STONE[2], [0, 0.2, 3.3]);
  for (const [a, b] of [[-3.9, 0.6], [4.2, -0.4]]) { const barrel = near(x + a, z + b); barrel('wood', new CylinderGeometry(0.5, 0.5, 1.2, 10), '#6b5138', [0, 0.6, 0]); barrel('iron', new TorusGeometry(0.51, 0.05, 4, 14).rotateX(Math.PI / 2), '#2b2d33', [0, 0.8, 0]); }
  warm(x + 0.8, 2.6, z + 0.2, 60, 12);

  // 4. The low road to the bridge, and the Thunderplough being walked along it.
  [x, z] = PLACES['the-low-road'];
  put = near(x - 0.4, z - 6.6, -0.1);
  put('water', box(15, 0.1, 2.6), '#1a1c1e', [0, 0.3, 0]);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; for (const side of [-1, 1]) put('stone', box(0.9, 0.7, 0.5), pick(STONE), [Math.cos(a) * 2.7, 0.5 + Math.sin(a) * 1.3, side * 1.3], [0, 0, a + Math.PI / 2]); }
  put('stone', box(5, 0.3, 2.4), STONE[0], [0, 1.6, 0]);
  put = near(x + 0.3, z - 2, 0.12);
  put('iron', new CylinderGeometry(0.85, 0.85, 3, 12).rotateX(Math.PI / 2), '#3f424b', [0, 1.7, 0]); put('iron', new CylinderGeometry(0.2, 0.28, 1.8, 8), '#25272c', [0, 3.1, -0.9]);
  for (const side of [-1, 1]) { put('iron', new TorusGeometry(1.1, 0.24, 6, 16).rotateY(Math.PI / 2), '#2b2d33', [side * 1.2, 1.1, 0.9]); put('iron', new TorusGeometry(0.6, 0.16, 6, 12).rotateY(Math.PI / 2), '#2b2d33', [side * 1, 0.6, -1.2]); put('wood', new CylinderGeometry(0.07, 0.07, 3.2, 5).rotateX(Math.PI / 2), '#6b5138', [side * 0.7, 1.1, -2.8]); }
  put('ember', new IcosahedronGeometry(0.36, 1), '#fff', [0, 1.7, 1.55]);
  for (const [a, b] of [[-4.6, -2.6], [5, -3.4], [-5, 1.2]]) tree(x + a, z + b, 1.7);
  drift(x - 3, z - 0.6, 1.2);
  warm(x, 3, z - 0.4, 62, 12);

  // 5. The old wood, its standing stones, and lamp posts nobody on the farm put there.
  [x, z] = PLACES['the-amber-wood'];
  for (const [a, b, s] of [[-7, -5, 2.1], [-5, -8, 2.3], [-8, -1.4, 1.8], [5.4, -7.4, 2.2], [7, -4, 1.9], [-1.6, -9.6, 2.1], [2.4, -9.4, 2], [-8.8, 2, 1.6], [7.4, 0, 1.6]]) fir(x + a, z + b, s);
  for (let i = 0; i < 7; i++) { const a = -0.5 - (i / 6) * 2.15; near(x + Math.cos(a) * 3.9, z - 2.2 + Math.sin(a) * 3.2, -a)('stone', box(0.6, 2.2 + (i % 3) * 0.5, 0.95), pick(['#6f7468', '#7d8274', '#636a62']), [0, 1.1, 0], [0, 0, (i % 2) * 0.12 - 0.06]); }
  for (const [a, b] of [[-2.6, 0], [2.8, -0.4]]) lamp(x + a, z + b, 2.6);
  put = near(x, z - 2.6);
  put('wood', new CylinderGeometry(0.12, 0.2, 3.6, 7), '#4e3b2a', [0, 1.8, 0]); put('amber', new IcosahedronGeometry(0.46, 1), '#fff', [0, 4, 0]); put('iron', new ConeGeometry(0.6, 0.5, 6), '#2b2d33', [0, 4.7, 0]);
  warm(x, 3.4, z - 1.6, 80, 14);

  // 6. The gate, shut, in the wall that runs right across the farm. They are outside it now.
  [x, z] = PLACES['the-open-gate'];
  wall([[23, z - 3], [x + 3.4, z - 1.8]], 2.4); wall([[x - 3.4, z - 1.8], [-2, z - 2.8], [-6, z - 2.2]], 2.4); wall([[-10, z - 2.4], [-22, z - 3]], 1.4);
  put = near(x, z - 1.8, -0.05);
  for (const side of [-1, 1]) {
    put('stone', box(2.5, 6, 2.8), STONE[0], [side * 2.3, 3, 0]);
    for (let i = 0; i < 26; i++) put('stone', box(0.55 + (i % 4) * 0.1, 0.4, 0.14), pick(STONE), [side * 2.3 + ((i * 0.37) % 1.7) - 0.85, 0.3 + (i * 0.53) % 5.3, 1.42]);
    for (const a of [-0.9, 0, 0.9]) for (const b of [-1.1, 1.1]) put('stone', box(0.5, 0.7, 0.5), STONE[1], [side * 2.3 + a, 6.3, b]);
    put('stone', new ConeGeometry(1.5, 3.6, 4), SLATE[0], [side * 2.3, 7.9, 0], [0, Math.PI / 4, 0]);
    put('window', box(0.5, 1.4, 0.1), '#fff', [side * 2.3, 3.9, 1.46]);
  }
  put('stone', box(2.4, 1.6, 2.2), STONE[1], [0, 4.7, 0]);
  for (let i = -4; i <= 4; i++) put('wood', box(0.24, 3.8, 0.2), pick(TIMBER), [won ? (i < 0 ? -1.1 : 1.1) : i * 0.26, 1.9, won ? 0.6 + Math.abs(i) * 0.24 : 0.7]);
  for (const [a, b] of [[-9.4, 0.2], [-7.6, -0.4], [-8.4, 1]]) near(a + 0.6, z + b, a)('stone', new DodecahedronGeometry(0.6, 0), pick(STONE), [0, 0.3, 0]);
  warm(x, 3, z + 1.4, 66, 13);

  // 7. Harrow Hill: the cracked mill, and four lines of light running down from it.
  [x, z] = PLACES['the-last-furrow'];
  mill(near(x - 1.4, z - 6), { box, pick, crack: true });
  for (const [a, b] of [[-4.4, 1.6], [-1.4, 2.4], [2, 2.2], [5, 0.8]]) for (let i = 0; i < 9; i++) {
    const t = i / 8, post = near(x - 1.4 + (a + 1.4) * t, z - 3 + (b + 3) * t);
    post('ember', new SphereGeometry(0.17, 8, 6), '#fff', [0, 0.32, 0]);
    if (i % 4 === 2) post('iron', new CylinderGeometry(0.2, 0.26, 0.3, 6), '#2b2d33', [0, 0.1, 0]);
  }
  for (let i = -5; i <= 5; i++) near(x + 1 + i * 0.95, z - 0.6 + Math.sin(i) * 0.15, 0.1)('mud', new CylinderGeometry(0.36, 0.46, 1, 6).rotateX(Math.PI / 2).rotateY(1.57), '#4a3626', [0, 0.08, 0]);
  warm(x, 3, z - 1, 74, 14); warm(x - 1.4, 9, z - 2, 60, 11);

  // 8. The farmhouse, from the front, with every light on the farm inside it.
  [x, z] = PLACES['the-farmhouse'];
  hall(near(x, z - 4.4), { w: 7, h: 5.4, d: 6, rise: 5, walls: 'stone', bays: 3, tones: BRICK, round: true });
  put = near(x, z - 4.4);
  for (const side of [-1, 1]) {
    hall(near(x + side * 5.6, z - 4.8), { w: 4.2, h: 4, d: 5, rise: 3.6, walls: 'stone', bays: 2, tones: BRICK, door: false });
    put('stone', box(1, 6.4, 1), STONE[1], [side * 2.9, 9, -1.4]);
    lamp(x + side * 1.6, z + 1.8, 1.8); lamp(x + side * 5, z + 0.6, 1.8);
  }
  put('stone', box(4.4, 0.5, 1.8), STONE[2], [0, 0.3, 3.9]); for (const a of [-1.8, -0.7, 0.7, 1.8]) put('stone', new CylinderGeometry(0.14, 0.17, 2.6, 7), CHALK[1], [a, 1.7, 4.6]);
  put('stone', box(4.6, 0.3, 1.9), SLATE[1], [0, 3.1, 4]);
  warm(x, 3, z + 3, 80, 16); warm(x - 6, 3, z + 1, 30, 9); warm(x + 6, 3, z + 1, 30, 9);
}

/** The finished mill, its sails standing still. `crack` splits it down the front, with the light inside showing. */
function mill(put, { box, pick, crack }) {
  const TALL = 9.6, wide = (y) => 3 - (y / TALL) * 1.3, split = (y) => Math.PI / 2 + Math.sin(y * 1.9) * 0.13;
  for (let y = 0.3; y < TALL; y += 0.62) {
    const stone = y < 3.4, r = wide(y), n = Math.round(r * 5.2);
    for (let i = 0; i < n; i++) {
      const a = ((i + (Math.round(y / 0.62) % 2) / 2) / n) * 6.283;
      if (crack && Math.abs(a - split(y)) < 0.17) continue;
      put(stone ? 'stone' : 'wood', box((6.4 * r) / n - 0.05, 0.6, 0.5), pick(stone ? CHALK : TIMBER), [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a + Math.PI / 2, 0]);
    }
    if (crack) put('ember', box(0.7, 0.66, 0.1), '#fff', [Math.cos(split(y)) * r, y, Math.sin(split(y)) * r - 0.4]);
  }
  if (!crack) { put('window', box(1.2, 2, 0.2), '#fff', [0, 1.2, wide(1.2) + 0.26]); for (const y of [4.8, 7.4]) put('window', box(0.7, 1.1, 0.2), '#fff', [0, y, wide(y) + 0.24]); }
  put('stone', new CylinderGeometry(2.1, 2.1, 0.7, 14), '#5d4631', [0, TALL + 0.3, 0]); put('stone', new ConeGeometry(2.4, 2.7, 14), '#444857', [0, TALL + 2, 0]);
  put('iron', new CapsuleGeometry(0.3, 1.1, 4, 8).rotateX(Math.PI / 2), '#a27a35', [0, TALL + 0.6, 2.5]);
  for (let k = 0; k < 4; k++) {
    const a = (crack ? 0.2 : 0.62) + (k * Math.PI) / 2, along = (r, off) => [Math.cos(a) * r - Math.sin(a) * off, TALL + 0.6 + Math.sin(a) * r + Math.cos(a) * off, 3.2];
    put('wood', box(6.2, 0.24, 0.2), '#6b5138', along(3.1, 0), [0, 0, a]);
    if (!crack || k % 2) put('hay', box(4.4, 1.3, 0.05), '#d8c9a4', along(3.8, 0.75), [0, 0, a]);
    for (let i = 0; i < 5; i++) put('wood', box(0.1, 1.4, 0.12), '#5d4631', along(1.7 + i, 0.7), [0, 0, a]);
  }
}
