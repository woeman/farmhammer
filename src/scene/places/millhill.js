// The mill on Harrow Hill in winter: the frozen pasture below it, the hill on the longest night, and the morning after.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { millOf } from '../../missions/ring-it-yourself.js';
import { ground, ploughed } from '../pasture.js';
import { Pile, backdrop } from '../yard.js';
import { front, main, rib, sentinel, stack, strew } from './gothic.js';
import { lamp, pickFrom, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';
import { FROST, SNOW, makeMill } from './winter.js';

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
  // White hedges down both sides, and a low wall the farm is standing on.
  for (const s of [-1, 1]) for (let z = -9; z < 15; z += 1.15) {
    const size = between(0.65, 0.95);
    pile.add('hay', new IcosahedronGeometry(size, 1), pickFrom(['#5c7066', '#6a7e73', '#536459'], between), { at: [s * (8.3 + between(-0.2, 0.3)), size * 0.5, z], turn: [z, between(0, 3), 0], scale: [1, between(0.8, 1.1), 1.1] });
    pile.plants.clump(between, s * 8.3, size * 0.55, z, [size, size, size * 1.1], { count: 40, low: ['#6f8592', '#8fa3ae'], high: ['#c3cfd8', '#dfe8ee'] });
  }
  for (let i = 0; i < 46; i++) tufts(pile, between, (i % 2 ? 1 : -1) * between(6.6, 7.4), between(-8, 14), { count: 4, y: 0, tall: 0.4, color: '#dbe5e1' });
  for (const [x, z] of [[-9.6, -8], [10.4, -6], [-10.6, 2], [10.8, 7]]) pile.put('tree', x, 0, z, x, 0.95);
  smokes(pile);
  // The old furnaces at the top of the pasture, cold until this morning. Somebody has lit them.
  front(pile, 0, -13.8, { wide: 8, high: 9.6, door: true });
  pile.add('ember', new BoxGeometry(3.6, 5.4, 0.1), '#ffffff', { at: [0, 2.8, -15.8] });
  for (const s of [-1, 1]) { stack(pile, s * 7.4, -12.4, 9.4, { r: 0.95 }); stack(pile, s * 10.4, -10.4, 7.8); main(pile, s * 9.4, -9, s * 9.4, 12, { r: 0.45, y: 0.6 }); sentinel(pile, s * 8.8, -5, { turn: -s * 0.9 }); }
  strew(pile, [['graves', -6, -1.6, 0.4], ['graves', 5.8, -1.8, -0.4], ['tower', -12, -7, 0.5, 1.2], ['stook', 4.8, 2, 0.5], ['lantern', 2.6, 2.6, 0.6, 0.85], ['crates', 5.4, 3.2, 0.4]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'snow', colors: ['#333d48', '#56646f'] }, tile: { is: 'grass', plain: 0.3, colors: ['#46524f', '#717f76'] }, other: { is: 'earth', colors: ['#2c1f18', '#584234'] }, cover: ploughed, joint: 0.9, frames: 0.35, wet: 0.2, glitter: 1, veins: 1, outside: 0.8,
      windows: [[0, -12.8, 1.8, 9]], windowColors: ['#ff8a3c', '#ff8a3c'], places: { other: [[0, -12, 2.4, 3, 1]], dark: [[-8.4, 1, 1.4, 13, 0.5], [8.4, 1, 1.4, 13, 0.5]] } },
    mist: 0.9, drift: [{ is: 'ash', count: 130 }, { is: 'gold', count: 40 }], deep: 6, rays: { places: [[-3.6, -2, 1.8], [0.4, 3, 2], [4.4, -1, 1.7]], from: [0.5, 0.45, -0.6], color: '#ff9a68', strength: 0.13 }, halos: [[0, 3.6, -14, 6.5]],
  });
  root.add(...backdrop(kit, between, { day: true, mill: false }));
  const mill = makeMill(kit, -5.4, 16, { size: 1.5, turn: 0.35 });
  root.add(mill.root);
  let angle = 0;
  return {
    root,
    lights: { sun: [10, 10, -12], shed: new Vector3(0, 5, 17), lamps: [new Vector3(-5, 3, 17.6), new Vector3(5.5, 3, 15)] },
    wild: { herd: ['sheep', 'sheep', 'sheep', 'dog', 'goose', 'hen'], birds: { kind: 'rooks', count: 16 } },
    wayOut: [[0, -8.8], [0.6, -14], [-3, -26], [-8, -42]],
    ...ground(kit, root, floor, FROST),
    air: { sky: ['#1c2036', '#7a4a50', '#ff9a68'], clouds: 1, rift: 0.3, stars: 0, moon: ['#ffb490', 3.6], rim: ['#86a8f0', 2], fill: ['#5a6c94', '#3a3234', 0.95], fog: '#3a2c36', finish: { haze: 1.5, light: 1.2, contrast: 1.2, color: 1.04, shade: '#0a0610', glow: 0.75 } },
    tick(dt) { angle += dt * 0.0004; mill.turn(angle); },
  };
}

/** The snowy hilltop. Its edge falls away on every side, and the wood starts below it. */
function hilltop(kit, root, seed, { rows, dark }) {
  const pile = new Pile(), random = seeded(seed), between = (a, b) => a + random() * (b - a), deep = rows > 9 ? 1.45 : 1.05, middle = rows > 9 ? 3 : 0;
  // The iron crown of the hill, under the snow: ribs all round, and beasts at the four corners.
  for (const s of [-1, 1]) {
    for (let k = 0; k < (rows > 9 ? 5 : 4); k++) rib(pile, s * 9, (k - (rows > 9 ? 2 : 1.6)) * 4.6 + 0.6, s, { high: 7 + (k % 2) * 1.2, light: dark ? 'glow' : 'cold' });
    sentinel(pile, s * 7.4, -8.6 - (rows - 9) * 0.6, { turn: -s * 0.4 });
  }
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
  const root = new Group(), { pile, between } = hilltop(kit, root, 71, { rows: 13, dark: true }), at = spot(cellAt(3, 6));
  // Lanterns coming out of the trees, more than anyone can count.
  for (let i = 0; i < 34; i++) { const x = between(-17, 17); pile.add('glow', new IcosahedronGeometry(between(0.05, 0.1), 0), '#ffb04a', { at: [x, between(-0.6, 0.8), -11 - Math.abs(x) * 0.3 - between(0, 7)] }); }
  lamp(pile, -6.9, 0.4); lamp(pile, 6.7, 7.4);
  front(pile, 0, -13.2, { wide: 7.6, high: 9.4, door: true });
  strew(pile, [['church', -11, -7, 0.6, 1.2], ['hangtree', 7.6, -2.8, 2], ['graves', -5.4, -1.6, 0.4], ['pot', -4.4, 2], ['rootree', 4.8, 2.9, 0.6, 0.62], ['lantern', -1.8, 2.8, 2.2, 0.85]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'snow', colors: ['#2c3448', '#4c5870'] }, tile: { is: 'snow', colors: ['#46506a', '#75819a'] }, other: { is: 'earth', colors: ['#2a1f1c', '#54403a'] }, cover: ploughed, fall: { from: 12.5, most: 6, deep: 1.25 }, joint: 0.9, frames: 0.6, seal: 1, wet: 0.2, glitter: 1, veins: 1,
      windows: [[0, -12.4, 1.8, 9]], windowColors: ['#ff9d45', '#ff9d45'], places: { dark: [[at.x, at.z, 1.8, 1.6, 0.5]] } },
    mist: 0.8, drift: [{ is: 'snow', count: 620, speed: 1.5, wind: [2.2, 0.7] }, { is: 'gold', count: 60 }], deep: 8, halos: [[at.x, 1.8, at.z + 0.6, 3.6], [0, 3.5, -13.4, 6.5]],
  });
  root.add(...backdrop(kit, between, { mill: false }));
  const mill = makeMill(kit, at.x, at.z, { size: 1.02 });
  root.add(mill.root);
  return {
    root,
    lights: { shed: new Vector3(at.x, 2.4, at.z + 1.6), lamps: [new Vector3(-6.9, 3.4, 0.4), new Vector3(6.7, 3.4, 7.4)] },
    wild: { herd: ['sheep', 'sheep', 'sheep', 'pig', 'goose', 'dog'], birds: { kind: 'rooks', count: 14 } },
    wayOut: [[0.4, -8.8], [1.4, -13], [-3, -24], [-9, -40]],
    ...ground(kit, root, floor, SNOW),
    air: { sky: ['#03071a', '#12224e', '#3c3a70'], clouds: 1, rift: 1, moon: ['#a4baf4', 2.4], rim: ['#ffa04e', 2.2], fill: ['#465c94', '#302c38', 0.8], fog: '#101830', finish: { haze: 1.7, light: 1.35, contrast: 1.22, color: 1.05, shade: '#02040e', glow: 0.8 } },
    // When the sluice opens, the whole hill is lit from inside the mill.
    warmer: { sky: ['#1a2036', '#4a4450', '#a8744a'], moon: ['#ffdcb0', 2.9], rim: ['#ffb56a', 3.6], fill: ['#a9a4bc', '#8a6a4a', 1.4], fog: '#4c4148' },
    warmth: ({ goal, over }) => (over === 'won' ? 0.55 : goal.sluice ? 1 : 0),
    dress(state) {
      const { hp } = millOf(state) ?? { hp: 5 };
      mill.crack(Boolean(state.goal.sluice) || state.over === 'won');
      mill.lean(hp > 2 ? 0 : hp ? 0.3 : 1);
    },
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
  front(pile, 0, -11.4, { wide: 7.2, high: 9, door: true, light: 'cold' });
  strew(pile, [['mossarch', -7.6, -3, 0.5, 1.2], ['graves', 6, -1.8, -0.4], ['pot', 4.3, 2.1], ['stook', -4.7, 1.9, 0.4], ['stook', -5.6, 2.9, 1.2], ['tower', 11, -8, -0.5, 1.15]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'snow', colors: ['#3e4858', '#66748a'] }, tile: { is: 'snow', colors: ['#586274', '#8893a4'] }, other: { is: 'earth', colors: ['#3a2c26', '#6a5448'] }, cover: ploughed, fall: { from: 10.5, most: 6 }, joint: 0.85, frames: 0.5, seal: 0.4, wet: 0.2, glitter: 1, veins: 0.6,
      places: { dark: [[at.x, at.z, 1.8, 1.6, 0.5]], other: [[-6.4, 0, 0.9, 7, 0.8]] } },
    mist: 0.5, drift: ['light', { is: 'snow', count: 90, speed: 0.4 }], rays: { places: [[-3.8, -1.6, 1.8], [0, 2, 2], [4.2, -2.6, 1.7]], from: [0.55, 0.5, -0.5], color: '#ffd0a0', strength: 0.13 }, halos: [[at.x, 1.8, at.z + 0.6, 3]],
  });
  root.add(...backdrop(kit, between, { day: true, mill: false }));
  const mill = makeMill(kit, at.x, at.z, { size: 1.02 });
  mill.crack(true);
  mill.lean(0.18);
  root.add(mill.root);
  let turning = false, angle = 0;
  return {
    root,
    lights: { sun: [11, 10, -10], shed: new Vector3(at.x + 0.4, 2.2, at.z + 1.8), lamps: [new Vector3(-6.5, 3, 2), new Vector3(6.5, 3, 5)] },
    wild: { herd: ['sheep', 'sheep', 'goose', 'goose', 'hen', 'hen', 'calf'], birds: { kind: 'doves', count: 14 } },
    wayOut: [[0.4, -8.8], [1.4, -13], [-3, -24], [-9, -40]],
    ...ground(kit, root, floor, SNOW),
    air: { sky: ['#152444', '#56688e', '#eca878'], clouds: 1, stars: 0, moon: ['#ffcf9c', 2.8], rim: ['#8fb4ff', 1.8], fill: ['#7f98cc', '#585668', 0.8], fog: '#465270', finish: { haze: 1.3, light: 1.15, contrast: 1.2, color: 1.04, shade: '#050812', glow: 0.7 } },
    dress(state) { turning = state.over === 'won'; },
    tick(dt, time) {
      if (turning) mill.turn(angle += dt * 0.0011); else mill.turn(angle = Math.max(0, Math.sin(time * 1.7)) ** 6 * 0.13);
    },
  };
}
