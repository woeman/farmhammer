// The land of campaign 2: from the staked-out knoll, by quarry, wood and camp, up to the mill on Harrow Hill.
// land.js lends its brushes and draws the picture.
import { BoxGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from '../../vendor/three.js';

export const PLACES = {
  'stakes-in-the-hill': [-5, 30], 'chalk-quarry': [9, 17], 'timber-road': [-9, 4], 'the-cap': [8.5, -8],
  'black-smoke': [-8, -20], 'company-camp': [9, -31], 'ring-it-yourself': [-7.5, -44], 'the-bill': [3, -60],
};
export const PONDS = [[15, 31, 2.8], [-16, -7, 2.2], [17, -18, 2]];
export const HEDGES = [[-21, 21, -9, 19], [-3, 10, 4, 9], [-20, -11, -9, -12], [-1, -14, 4, -15], [-2, -36, 3, -37], [-20, -53, -9, -54], [10, -46, 20, -45]];

const CHALK = ['#d8d1c0', '#c6beab', '#e6e0d0'], TIMBER = ['#8a6a42', '#7a5c38', '#94734a'];

export const height = (x, z, bump) => bump(x, z, 3, -66, 18) * 7 + bump(x, z, -5, 27, 9) * 2 - bump(x, z, 11, 14, 7) * 2.2;

/** `stage` is how far the mill has got: 0 a ring in the grass, 1 stone, 2 a frame, 3 the cap and its sails. */
export function build({ near, warm, lamp, wall, tree, fir, box, pick, between, won, stage }) {
  // 1. The knoll, with the Company's flags in it.
  let [x, z] = PLACES['stakes-in-the-hill'];
  for (const [a, b] of [[-4.6, -5.4], [-1, -7.4], [3, -5.8], [-3, -1.6], [2.2, -2.2], [5, -1]]) {
    const put = near(x + a, z + b);
    for (let k = 0; k < 5; k++) put('wood', new CylinderGeometry(0.11, 0.11, 0.6, 6), k % 2 ? '#e8e2d2' : '#b8402c', [0, 0.3 + k * 0.6, 0]);
    put('hay', box(1.3, 0.8, 0.06), won ? '#d9b25a' : '#cfe0d0', [0.7, 2.6, 0], [0, 0.2, 0.05]);
    put('hay', box(1.3, 0.2, 0.08), won ? '#8d2a1c' : '#2f7a58', [0.7, 2.6, 0], [0, 0.2, 0.05]);
  }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; if (i % 5 !== 3) near(x + Math.cos(a) * 2.3, z - 4 + Math.sin(a) * 2.3, -a)('stone', box(0.4, 0.45, 0.8), pick(CHALK), [0, 0.15, 0]); }
  warm(x, 3, z - 2.6, 60, 12); warm(x + 3, 2.6, z - 5, 30, 9);

  // 2. The chalk quarry: white steps cut into the land, and three stacks ready to go.
  [x, z] = PLACES['chalk-quarry'];
  for (let r = 0; r < 3; r++) for (let i = -8; i <= 8; i++) {
    const a = (i / 8) * 1.75, reach = 5.4 + r * 1.35, put = near(x + 2 + Math.sin(a) * reach, z - 3.4 - Math.cos(a) * reach * 0.8, -a);
    put('stone', box(1.45, 1.6 + r * 1.3, 1.3), pick(CHALK), [0, 0.6 + r * 0.65, 0]);
  }
  for (const [a, b] of [[-1.2, -2.4], [1.8, -4.2], [4.4, -1.8]]) for (let y = 0; y < 3; y++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) near(x + a, z + b, 0.2)('stone', box(0.82, 0.6, 0.82), pick(CHALK), [i * 0.88 - 0.44, 0.35 + y * 0.64, k * 0.88 - 0.44]);
  let put = near(x + 6, z - 5.6);
  put('wood', new CylinderGeometry(0.16, 0.24, 7, 7), '#7a5c38', [0, 3.5, 0]); put('wood', new CylinderGeometry(0.1, 0.16, 5, 6), '#8a6a42', [-1.7, 6, 0], [0, 0, 1.05]); put('stone', box(0.9, 0.7, 0.9), CHALK[2], [-3.7, 4.4, 0]);
  warm(x + 1.4, 3, z - 1.6, 70, 13);

  // 3. The wood and its road, with the wagon loaded.
  [x, z] = PLACES['timber-road'];
  for (const [a, b, s] of [[-6.6, -6, 1.9], [-4.6, -8, 2.1], [-7.6, -2.4, 1.7], [4.8, -7.6, 2], [6.8, -5, 1.7], [-1.6, -9.4, 1.9], [2, -9.8, 1.8], [-8.6, 1, 1.6]]) fir(x + a, z + b, s);
  for (const [a, b, turn] of [[-4.2, -2.6, 0.3], [4.6, -2.2, -0.4]]) for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) {
    put = near(x + a, z + b, turn);
    put('wood', new CylinderGeometry(0.42, 0.42, 3.4, 9).rotateX(Math.PI / 2), pick(['#5c4630', '#6a5238']), [(i - (2 - r) / 2) * 0.86, 0.42 + r * 0.74, 0]);
    put('wood', new CylinderGeometry(0.34, 0.34, 3.46, 9).rotateX(Math.PI / 2), '#c9a56c', [(i - (2 - r) / 2) * 0.86, 0.42 + r * 0.74, 0]);
  }
  put = near(x + 0.2, z - 3.4, 0.24);
  put('wood', box(1.9, 0.3, 4), '#4d3820', [0, 1.1, 0]);
  for (let i = 0; i < 6; i++) put('wood', box(0.46, 0.44, 5), pick(TIMBER), [(i % 3 - 1) * 0.52, 1.5 + Math.floor(i / 3) * 0.48, 0]);
  for (const side of [-1, 1]) for (const end of [-1, 1]) put('wood', new TorusGeometry(0.72, 0.13, 5, 14).rotateY(Math.PI / 2), '#3d2d1d', [side * 1.15, 0.74, end * 1.3]);
  put('glow', box(0.3, 0.44, 0.3), '#fff', [0.9, 2.5, 2.2]);
  warm(x, 3, z - 0.8, 60, 12);

  // 4. Where the cap was built: a tall tripod with the cap hanging from it.
  [x, z] = PLACES['the-cap'];
  put = near(x, z - 3.6);
  for (let k = 0; k < 3; k++) put('wood', new CylinderGeometry(0.16, 0.24, 9, 7).translate(0, 4.5, 0).rotateZ(0.36), pick(TIMBER), [Math.cos(k * 2.094 + 0.5) * 3.1, 0, -Math.sin(k * 2.094 + 0.5) * 3.1], [0, k * 2.094 + 0.5, 0]);
  put('hay', new CylinderGeometry(0.06, 0.06, 2.6, 5), '#d8c08a', [0, 7, 0]);
  put('wood', new CylinderGeometry(1.9, 2.1, 0.7, 12), '#7a5c38', [0, 3.1, 0]); put('stone', new ConeGeometry(2.2, 2.3, 12), '#4b5064', [0, 4.6, 0]); put('ember', new IcosahedronGeometry(0.34, 1), '#fff', [0, 3.2, 2.2]);
  for (const [a, b] of [[-3.4, 2], [3.6, 1.6]]) for (let k = 0; k < 4; k++) near(x + a, z - 2 + b, a)('wood', box(0.5, 0.34, 3.2), pick(TIMBER), [(k % 2) * 0.6, 0.2 + Math.floor(k / 2) * 0.38, 0]);
  warm(x, 3, z - 0.6, 66, 13);

  // 5. The long pasture, with four tractors' smoke coming over it.
  [x, z] = PLACES['black-smoke'];
  for (const [a, b, turn] of [[-5, -5.6, 0.1], [-1.6, -7, -0.1], [2, -6.4, 0.1], [5.4, -5, -0.2]]) {
    put = near(x + a, z + b, turn);
    put('iron', new CylinderGeometry(0.62, 0.62, 2.2, 10).rotateX(Math.PI / 2), '#3c4a44', [0, 1.3, 0]); put('iron', new CylinderGeometry(0.16, 0.2, 1.5, 8), '#25272c', [0, 2.4, 0.7]);
    for (const s of [-1, 1]) { put('iron', new TorusGeometry(0.85, 0.2, 6, 14).rotateY(Math.PI / 2), '#2b2d33', [s * 0.85, 0.9, -0.8]); put('iron', new TorusGeometry(0.45, 0.14, 6, 12).rotateY(Math.PI / 2), '#2b2d33', [s * 0.7, 0.5, 0.9]); }
    put('ember', new IcosahedronGeometry(0.22, 1), '#fff', [0, 1.3, 1.2]);
    for (let k = 0; k < 9; k++) put('leaf', new DodecahedronGeometry(0.4 + k * 0.14, 1), won ? '#4a3a38' : '#20222b', [Math.sin(k * 1.7) * 0.25 + k * 0.17, 3.4 + k * 0.72, 0.7 - k * 0.1]);
  }
  for (let i = -5; i <= 5; i++) near(x + i * 1.1, z - 1.6 + Math.sin(i) * 0.2, 0.1)('mud', new CylinderGeometry(0.4, 0.5, 1.2, 6).rotateX(Math.PI / 2).rotateY(1.57), '#4a3626', [0, 0.1, 0]);
  warm(x, 3, z - 1.6, 60, 13);

  // 6. The Company's camp: tents in perfect rows.
  [x, z] = PLACES['company-camp'];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    put = near(x - 4 + i * 4 + r * 1.6, z - 2.2 - r * 5.6, 0.25);
    put('hay', new CylinderGeometry(1.5, 1.5, 2.9, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), i === 1 && r ? '#c7d6c8' : '#aeb7a6', [0, 0.75, 0]);
    put('window', new ConeGeometry(0.42, 1.3, 3), '#fff', [0, 0.65, 1.42], [0, 0.52, 0]);
  }
  put = near(x + 5.4, z + 0.2); put('wood', new CylinderGeometry(0.09, 0.12, 6, 6), '#5d4631', [0, 3, 0]); put('hay', box(2, 1.2, 0.06), '#2f7a58', [1.05, 5.2, 0], [0, 0, -0.05]);
  wall([[x - 7, z + 0.8], [x - 3, z + 1.2]], 0.8);
  warm(x, 3, z - 0.4, 64, 14);

  // 7. The bell on its frame, nearest to the hill.
  [x, z] = PLACES['ring-it-yourself'];
  put = near(x, z - 3, 0.1);
  for (const side of [-1, 1]) for (const lean of [-1, 1]) put('wood', box(0.34, 6, 0.34), '#5d4631', [side * 1.9, 2.9, lean * 0.8], [lean * -0.26, 0, 0]);
  put('wood', box(4.8, 0.42, 0.42), '#6b5138', [0, 5.8, 0]);
  put('iron', new CylinderGeometry(0.5, 1.35, 2.1, 14), '#a27a35', [0, 4.3, 0]); put('iron', new SphereGeometry(0.5, 12, 8), '#a27a35', [0, 5.4, 0]); put('ember', new IcosahedronGeometry(0.3, 1), '#fff', [0, 3.1, 0]);
  for (const [a, b] of [[-5, -2], [5.4, -4], [-4.4, 1.6]]) near(x + a, z + b, a)('stone', box(2.6, 1.1, 0.7), pick(CHALK), [0, 0.5, 0]);
  warm(x, 3, z - 0.6, 66, 14);

  // 8. The mill on Harrow Hill, as far as it has got.
  [x, z] = PLACES['the-bill'];
  let turn = 0;
  mill(near(x, z - 5.6), { box, stage, pick: (list) => list[(turn++ * 7) % list.length] }); // Its own order of colours, so that nothing after it moves as it grows.
  for (const side of [-1, 1]) { lamp(x + side * 2.2, z + 1.6, 1.9); lamp(x + side * 5.4, z - 1.6, 1.9); }
  for (let k = 0; k < 5; k++) near(x - 6.6, z - 4 + k * 0.1, 0.2)('wood', box(0.44, 0.34, 3.6), pick(TIMBER), [(k % 3) * 0.5, 0.2 + Math.floor(k / 3) * 0.36, 0]);
  warm(x, 3.4, z - 1, stage ? 90 : 40, 17); if (stage > 1) warm(x, 10, z - 0.5, 80, 13);
  tree(x + 9, z - 4, 1.8);
}

function mill(put, { box, stage, pick }) {
  const TALL = 11, wide = (y) => 3.5 - (y / TALL) * 1.5;
  if (!stage) { for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; if (i % 6 !== 4) put('stone', box(1, 0.6, 0.6), pick(CHALK), [Math.cos(a) * 3.4, 0.4, Math.sin(a) * 3.4], [0, -a + Math.PI / 2, 0]); } return; }
  const top = stage === 1 ? 3.4 : TALL;
  for (let y = 0.3; y < top; y += 0.62) {
    const stone = y < 3.6, r = wide(y), n = Math.round(r * 5.2);
    if (!stone && stage < 3) continue;
    for (let i = 0; i < n; i++) {
      const a = ((i + (Math.round(y / 0.62) % 2) / 2) / n) * 6.283;
      put(stone ? 'stone' : 'wood', box((6.4 * r) / n - 0.05, 0.6, 0.5), pick(stone ? CHALK : TIMBER), [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a + Math.PI / 2, 0]);
    }
  }
  put('window', box(1.3, 2.2, 0.2), '#fff', [0, 1.3, wide(1.3) + 0.26]);
  if (stage === 1) return;
  // The frame: eight posts and their rings, with scaffolding round it until the boards go on.
  if (stage === 2) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; put('wood', new CylinderGeometry(0.17, 0.2, TALL - 3, 6).rotateZ(0.13).rotateY(-a), pick(TIMBER), [Math.cos(a) * wide(7), 7, Math.sin(a) * wide(7)]); }
    for (const y of [4.6, 6.8, 9, 10.8]) put('wood', new TorusGeometry(wide(y), 0.13, 5, 16).rotateX(Math.PI / 2), TIMBER[0], [0, y, 0]);
    for (const side of [-1, 1]) for (const at of [2.6, 3.8]) put('wood', new CylinderGeometry(0.09, 0.11, 9, 5), '#6a4c2a', [side * at, 4.5, 2.6]);
    for (const y of [3.4, 6.2, 8.8]) for (const side of [-1, 1]) put('wood', box(2, 0.14, 1), '#94734a', [side * 3.2, y, 2.6]);
    put('ember', new IcosahedronGeometry(0.6, 1), '#fff', [0, 4.4, 0]);
    return;
  }
  for (const y of [5.2, 8.4]) put('window', box(0.8, 1.2, 0.2), '#fff', [0, y, wide(y) + 0.24]);
  put('stone', new CylinderGeometry(2.4, 2.4, 0.7, 14), '#5d4631', [0, TALL + 0.3, 0]); put('stone', new ConeGeometry(2.7, 3, 14), '#444857', [0, TALL + 2.1, 0]);
  put('iron', new CylinderGeometry(0.05, 0.05, 1.8, 5), '#2b2d33', [0, TALL + 4.2, 0]);
  put('iron', new CapsuleGeometry(0.34, 1.2, 4, 8).rotateX(Math.PI / 2), '#a27a35', [0, TALL + 0.6, 2.9]); put('ember', new IcosahedronGeometry(0.42, 1), '#fff', [0, TALL + 0.6, 3.9]);
  for (let k = 0; k < 4; k++) {
    const a = 0.45 + (k * Math.PI) / 2, along = (r, off) => [Math.cos(a) * r - Math.sin(a) * off, TALL + 0.6 + Math.sin(a) * r + Math.cos(a) * off, 3.7];
    put('wood', box(7.4, 0.26, 0.2), '#6b5138', along(3.7, 0), [0, 0, a]);
    put('hay', box(5.4, 1.5, 0.05), '#d8c9a4', along(4.5, 0.85), [0, 0, a]);
    for (let i = 0; i < 6; i++) put('wood', box(0.1, 1.6, 0.12), '#5d4631', along(1.9 + i, 0.8), [0, 0, a]);
    put('wood', box(5.5, 0.1, 0.12), '#5d4631', along(4.5, 1.6), [0, 0, a]);
  }
}
