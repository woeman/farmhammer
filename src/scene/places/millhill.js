// The mill on Harrow Hill in winter: the frozen pasture below it, the hill on the longest night, and the morning after.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, PlaneGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { millOf } from '../../missions/ring-it-yourself.js';
import { ground } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { lamp, pickFrom, stones, tufts } from './pieces.js';
import { FROST, SNOW, makeMill, snowfall } from './winter.js';

const PINE = ['#24352f', '#2c4038', '#1f2e2a'];

/** A fir, with snow on it if there is any about. */
export function fir(pile, x, z, tall, between, snowy = true) {
  pile.add('wood', new CylinderGeometry(0.12, 0.18, 0.8, 6), '#4a3a2a', { at: [x, 0.4, z] });
  for (let k = 0; k < 4; k++) {
    const r = tall * (0.32 - k * 0.065), y = tall * (0.24 + k * 0.2);
    pile.add('hay', new ConeGeometry(r, tall * 0.34, 7), pickFrom(PINE, between), { at: [x, y, z], turn: [0, k, 0] });
    if (snowy) pile.add('soft', new ConeGeometry(r * 0.72, tall * 0.2, 7), '#dfe6ee', { at: [x, y + tall * 0.085, z], turn: [0, k + 0.4, 0] });
  }
}

/** Four straight lines of black smoke, a long way off. */
function smokes(pile) {
  for (const [x, lean] of [[-14, 0.05], [-5, 0.03], [5.5, 0.06], [15, 0.04]]) for (let k = 0; k < 7; k++) {
    pile.add('far', new IcosahedronGeometry(0.7 + k * 0.28, 1), k < 3 ? '#1c1a1c' : '#2c2a2e', { at: [x + k * lean * 9, 2.4 + k * 1.75, -40], scale: [1, 1.5, 0.6] });
  }
}

/** The long pasture in hard frost, at sunrise, with the mill behind the squad. */
export function buildFrost(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(51), between = (a, b) => a + random() * (b - a);
  pile.add('snow', new PlaneGeometry(110, 110, 20, 20), '#5b6a5f', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.1, -10] });
  // White hedges down both sides, and a low wall the farm is standing on.
  for (const s of [-1, 1]) for (let z = -9; z < 15; z += 1.15) {
    const size = between(0.65, 0.95);
    pile.add('hay', new IcosahedronGeometry(size, 1), pickFrom(['#5c7066', '#6a7e73', '#536459'], between), { at: [s * (8.3 + between(-0.2, 0.3)), size * 0.5, z], turn: [z, between(0, 3), 0], scale: [1, between(0.8, 1.1), 1.1] });
    pile.add('soft', new IcosahedronGeometry(size * 0.72, 1), '#d5dfdc', { at: [s * 8.3, size * 0.85, z], turn: [between(0, 3), z, 0], scale: [1, 0.55, 1] });
  }
  for (let i = 0; i < 46; i++) tufts(pile, between, (i % 2 ? 1 : -1) * between(6.6, 7.4), between(-8, 14), { count: 4, y: 0, tall: 0.4, color: '#dbe5e1' });
  for (const [x, z] of [[-9.6, -8], [10.4, -6], [-10.6, 2], [10.8, 7]]) pile.put('tree', x, 0, z, x, 0.95);
  smokes(pile);
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { day: true, mill: false }));
  const mill = makeMill(kit, -5.4, 16, { size: 1.5, turn: 0.35 });
  root.add(mill.root);
  let angle = 0;
  return {
    root,
    lights: { shed: new Vector3(0, 5, 17), lamps: [new Vector3(-5, 3, 17.6), new Vector3(5.5, 3, 15)] },
    wayOut: [[0, -8.8], [0.6, -14], [-3, -26], [-8, -42]],
    ...ground(kit, root, FROST),
    air: { sky: ['#4f6c94', '#d8a68c', '#ffd2a0'], stars: 0, moon: ['#ffe0bd', 3], rim: ['#ffb077', 2.6], fill: ['#b4c6e2', '#6c6a62', 1.35], fog: '#b9a69e' },
    tick(dt) { angle += dt * 0.0004; mill.turn(angle); },
  };
}

/** The snowy hilltop. Its edge falls away on every side, and the wood starts below it. */
function hilltop(kit, root, seed, { rows, dark }) {
  const pile = new Pile(), random = seeded(seed), between = (a, b) => a + random() * (b - a), deep = rows > 9 ? 1.45 : 1.05, middle = rows > 9 ? 3 : 0;
  pile.add('snow', new PlaneGeometry(110, 110, 20, 20), dark ? '#5d6b84' : '#7d899b', { turn: [-Math.PI / 2, 0, 0], at: [0, -1.5, -10] });
  pile.add('snow', new CylinderGeometry(10.6, 24, 1.45, 30), dark ? '#73819b' : '#8591a3', { at: [0, -0.8, middle], scale: [1, 1, deep] });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = between(12, 15.5), x = Math.cos(a) * r, z = middle + Math.sin(a) * r * deep;
    if (z > middle + 5 && Math.abs(x) < 9) continue; // Nothing between the player and the board.
    fir(pile, x, z, between(2.6, 4.4), between);
  }
  for (let i = 0; i < 40; i++) tufts(pile, between, (i % 2 ? 1 : -1) * between(6.5, 9), middle + between(-9, 9) * deep, { count: 3, y: -0.05, tall: 0.42, color: '#a59f80' });
  for (const [x, z] of [[-7.4, -5], [7.2, 2.6], [-7.6, 6.4]]) { stones(pile, between, x, z, { count: 5, size: [0.25, 0.5], color: '#8f9094' }); pile.add('soft', new IcosahedronGeometry(0.5, 1), '#e6ebf1', { at: [x, 0.25, z], scale: [1.4, 0.4, 1] }); }
  // Building things nobody has had time to tidy away.
  for (let k = 0; k < 4; k++) pile.add('wood', new BoxGeometry(0.3, 0.2, 3), '#8a6a42', { at: [7.3 + (k % 2) * 0.36, 0.12 + Math.floor(k / 2) * 0.22, -3.4], turn: [0, -0.25, 0] });
  return { pile, between, random };
}

/** Harrow Hill on the longest night. The mill stands in the middle, with its sails still. */
export function buildLongestNight(kit) {
  const root = new Group(), { pile, between, random } = hilltop(kit, root, 71, { rows: 13, dark: true }), at = spot(cellAt(3, 6));
  // Lanterns coming out of the trees, more than anyone can count.
  for (let i = 0; i < 34; i++) { const x = between(-17, 17); pile.add('glow', new IcosahedronGeometry(between(0.05, 0.1), 0), '#ffb04a', { at: [x, between(-0.6, 0.8), -11 - Math.abs(x) * 0.3 - between(0, 7)] }); }
  lamp(pile, -6.9, 0.4); lamp(pile, 6.7, 7.4);
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));
  const mill = makeMill(kit, at.x, at.z, { size: 1.02 }), snow = snowfall(random, { middle: 3, deep: 36, count: 320 });
  root.add(mill.root, snow.flakes);
  return {
    root,
    lights: { shed: new Vector3(at.x, 2.4, at.z + 1.6), lamps: [new Vector3(-6.9, 3.4, 0.4), new Vector3(6.7, 3.4, 7.4)] },
    wayOut: [[0.4, -8.8], [1.4, -13], [-3, -24], [-9, -40]],
    ...ground(kit, root, SNOW),
    air: { sky: ['#0a1022', '#1f2942', '#3a3a52'], moon: ['#b4c6ff', 2.5], rim: ['#ffb56a', 1.5], fill: ['#7c90c4', '#4c4a5c', 0.95], fog: '#1d2539' },
    // When the sluice opens, the whole hill is lit from inside the mill.
    warmer: { sky: ['#1a2036', '#4a4450', '#a8744a'], moon: ['#ffdcb0', 2.9], rim: ['#ffb56a', 3.6], fill: ['#a9a4bc', '#8a6a4a', 1.4], fog: '#4c4148' },
    warmth: ({ goal, over }) => (over === 'won' ? 0.55 : goal.sluice ? 1 : 0),
    dress(state) {
      const { hp } = millOf(state) ?? { hp: 5 };
      mill.crack(Boolean(state.goal.sluice) || state.over === 'won');
      mill.lean(hp > 2 ? 0 : hp ? 0.3 : 1);
    },
    tick: snow.fall,
  };
}

/** The top of the hill in thin sun. The mill is cracked and pegged, and one sail knocks. */
export function buildMorningAfter(kit) {
  const root = new Group(), { pile, between } = hilltop(kit, root, 83, { rows: 9, dark: false }), at = spot(cellAt(2, 8));
  // Quill's ladder and rope, and her pot of glue.
  for (const s of [-0.16, 0.16]) pile.add('wood', new CylinderGeometry(0.035, 0.035, 3, 5), '#a08058', { at: [at.x + 1.05 + s * 0.4, 1.4, at.z + 0.55 + s], turn: [0, 0, 0.32] });
  for (let k = 0; k < 7; k++) pile.add('wood', new BoxGeometry(0.05, 0.05, 0.36), '#a08058', { at: [at.x + 1.42 - k * 0.125, 0.3 + k * 0.37, at.z + 0.55] });
  // What yesterday left: a furrow, and hats.
  for (const [x, z] of [[-6.8, -2], [6.7, -5.6], [7, 5.4], [-6.9, 2.4]]) { pile.add('hay', new CylinderGeometry(0.2, 0.2, 0.2, 10), '#3c3a3c', { at: [x, 0.16, z] }); pile.add('hay', new CylinderGeometry(0.36, 0.36, 0.04, 12), '#3c3a3c', { at: [x, 0.08, z] }); }
  for (let i = 0; i < 9; i++) pile.add('mud', new IcosahedronGeometry(0.34, 0), '#6a5140', { at: [-7.3 + i * 0.12, 0.08, -6 + i * 1.4], turn: [i, i, 0], scale: [1.2, 0.6, 1] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { day: true, mill: false }));
  const mill = makeMill(kit, at.x, at.z, { size: 1.02 });
  mill.crack(true);
  mill.lean(0.18);
  root.add(mill.root);
  let turning = false, angle = 0;
  return {
    root,
    lights: { shed: new Vector3(at.x + 0.4, 2.2, at.z + 1.8), lamps: [new Vector3(-6.5, 3, 2), new Vector3(6.5, 3, 5)] },
    wayOut: [[0.4, -8.8], [1.4, -13], [-3, -24], [-9, -40]],
    ...ground(kit, root, SNOW),
    air: { sky: ['#6f8db6', '#c9d2dc', '#f3e2c4'], stars: 0, moon: ['#ffe9c8', 2.1], rim: ['#ffd9a4', 1.5], fill: ['#a9bee0', '#77747a', 0.8], fog: '#c3cad4' },
    dress(state) { turning = state.over === 'won'; },
    tick(dt, time) {
      if (turning) mill.turn(angle += dt * 0.0011); else mill.turn(angle = Math.max(0, Math.sin(time * 1.7)) ** 6 * 0.13);
    },
  };
}
