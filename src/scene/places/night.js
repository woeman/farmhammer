// The Night Rota's battlefields. Nobody laid these out: battle/night.js deals a map, and this dresses it as one of five
// kinds of ground, under whatever the night's weather is.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { COLS, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { CART_TURN, Pile, backdrop } from '../yard.js';
import { banner, front, main, rib, sentinel, spire, stack, strew } from './gothic.js';
import { FLOOR, bale, hedge, lamp, pickFrom, risers, stones, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';

const BARK = ['#5c4630', '#6a5238', '#4f3c2a'], CHALK = ['#d8d1c0', '#cbc3b0', '#e2dccd'];
const SIDES = [-1, 1];
/** Every edge has a gap at the top, where people come in and run away. */
const GAP = 2.4;

/* Things that stand on a hex. Each is drawn by the kind of ground it is on. */

function stump(pile, between, x, z) {
  pile.add('wood', new CylinderGeometry(0.52, 0.76, 1.8, 9), pickFrom(BARK, between), { at: [x, 0.9, z] });
  pile.add('wood', new CylinderGeometry(0.46, 0.46, 0.04, 9), '#c9a56c', { at: [x, 1.82, z] });
  for (let k = 0; k < 5; k++) pile.add('wood', new CylinderGeometry(0.07, 0.2, 0.9, 5), '#4f3c2a', { at: [x + Math.cos(k * 1.26) * 0.72, 0.16, z + Math.sin(k * 1.26) * 0.72], turn: [Math.sin(k * 1.26) * 1.1, 0, -Math.cos(k * 1.26) * 1.1] });
}
function logs(pile, between, x, z) {
  for (const [dz, dy] of [[-0.46, 0], [0, 0], [0.46, 0], [-0.23, 0.4], [0.23, 0.4]]) {
    pile.add('wood', new CylinderGeometry(0.23, 0.24, 1.6, 8), pickFrom(BARK, between), { at: [x, FLOOR + 0.24 + dy, z + dz], turn: [0, 0, Math.PI / 2] });
    pile.add('wood', new CylinderGeometry(0.19, 0.19, 1.63, 8), '#c9a56c', { at: [x, FLOOR + 0.24 + dy, z + dz], turn: [0, 0, Math.PI / 2] });
  }
}
function boulder(pile, between, x, z, high = 1) {
  pile.add('stone', new IcosahedronGeometry(0.78, 1), '#8f897b', { at: [x, 0.5 * high, z], scale: [1.05, high, 0.9], turn: [0.2, between(0, 3), 0.1] });
  stones(pile, between, x, z, { count: 4, spread: 0.85, color: '#7d776b' });
}
function chalk(pile, between, x, z) {
  for (const [y, w, h] of [[0.8, 1.55, 1.6], [1.9, 1.15, 0.7]]) pile.add('stone', new BoxGeometry(w, h, w * 0.94), pickFrom(CHALK, between), { at: [x, y, z], turn: [0, between(-0.2, 0.2), 0] });
}
/** A stub of old wall, as wide as its hex. */
const stub = (pile, between, x, z) => wall(pile, between, x - 0.78, z, x + 0.78, z, 1.86, { posts: false, thick: 0.9 });

/**
 * How each ground looks: its floor (see floors.js), what a wall and a bale are on it, what grows there (`grass`, and how often),
 * and `edge(pile, between)`, everything round the outside.
 */
const LOOKS = {
  yard: {
    floor: { land: { is: 'earth', colors: ['#2a2420', '#463a30'] }, tile: { is: 'slabs', colors: ['#42424a', '#68645f'] }, other: { is: 'earth', colors: ['#33281f', '#574736'] }, frames: 0.6, seal: 0.7 }, wall: stub, bale: (p, b, x, z) => bale(p, x, FLOOR, z, b(-0.3, 0.3)),
    edge(pile, between) {
      for (const s of SIDES) { wall(pile, between, s * 8.4, -9.4, s * 8.4, 5, 1.8); wall(pile, between, s * 8.4, -9.4, s * GAP, -9.4, 2.4); }
      pile.put('crates', -7.1, 0, -6.4, 1.2, 0.8); pile.put('rack', -7.6, 0, 0.4, Math.PI / 2); pile.put('crates', 7.3, 0, 3, -1.3, 0.8);
    },
  },
  field: {
    floor: { land: { is: 'grass', colors: ['#1f281e', '#363f28'] }, tile: { is: 'grass', colors: ['#323d2a', '#58603a'] }, other: { is: 'earth', colors: ['#2c211b', '#4a3728'] }, frames: 0.35, furrows: 1 }, rise: '#4a4a30', grass: ['#6d7a42', '#5a6a38', '#8a8548'], often: 0.8,
    wall: (p, b, x, z) => hedge(p, b, x - 0.45, z, x + 0.45, z, { high: 1.5, thick: 0.6 }), bale: (p, b, x, z) => bale(p, x, FLOOR, z, b(-0.3, 0.3)),
    edge(pile, between) {
      for (const s of SIDES) { hedge(pile, between, s * 7.9, -8.6, s * 7.9, 7); hedge(pile, between, s * 7.9, -8.8, s * (GAP + 0.5), -8.8); }
      pile.put('tree', -9.4, 0, -9.4, 0.4); pile.put('tree', 9.4, 0, 1.2, 2.2, 0.8); pile.put('plough', 7.1, 0, 8.2, -0.7);
    },
  },
  hill: {
    floor: { land: { is: 'grass', colors: ['#262b20', '#40452c'] }, tile: { is: 'grass', colors: ['#3a4028', '#636440'] }, other: { is: 'chalk', colors: ['#57555a', '#807b74'] }, frames: 0.35, fall: { from: 10, most: 7 } }, rise: '#4a4a30', grass: ['#6d7a42', '#7b8449', '#9a9358'], often: 0.8,
    wall: (p, b, x, z) => boulder(p, b, x, z, 2), bale: (p, b, x, z) => boulder(p, b, x, z),
    edge(pile, between) {
      for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; tufts(pile, between, s * between(6.9, 10.5), between(-9, 10), { count: 4, y: 0, tall: 0.7, color: '#8a8a50' }); }
      for (const [x, z, s] of [[-7.8, -6.4, 1], [7.9, 5.2, 0.9], [-8.1, 3.4, 0.7], [8.4, -5, 1.1]]) pile.add('stone', new IcosahedronGeometry(s, 1), '#8b8577', { at: [x, 0.3, z], turn: [0, x, 0.2], scale: [1.2, 0.8, 1] });
      pile.put('drystone', -7.3, 0, -8.6, 0.1); pile.put('drystone', 7.3, 0, -8.6, -0.1); pile.put('tree', 9.6, 0, -8.8, 1.2, 0.8);
    },
  },
  chalk: {
    floor: { land: { is: 'gravel', colors: ['#3a3632', '#605850'] }, tile: { is: 'chalk', colors: ['#5e5a54', '#8c8476'] }, other: { is: 'gravel', colors: ['#4c4640', '#746a5e'] }, frames: 0.45, seal: 0.45 },
    wall: chalk, bale: (p, b, x, z) => p.put('crates', x, FLOOR, z, b(-0.3, 0.3), 0.85), rubble: '#cbc3b0',
    edge(pile, between) {
      const block = (x, y, z, w, h, d) => pile.add('stone', new BoxGeometry(w, h, d), pickFrom(CHALK, between), { at: [x, y, z] });
      for (const s of SIDES) for (let z = -9; z < 8; z += 1.7) { const back = Math.max(0, -z / 9); block(s * 8.8, 0.7, z, 2, 1.5 + back, 1.66); block(s * 10.5, 1.4 + back, z, 1.8, 2.8 + back * 2, 1.66); }
      for (let x = -11; x <= 11; x += 1.9) if (Math.abs(x - 0.6) > GAP + 0.2) block(x, 1.4 + between(0, 0.5), -10, 1.86, 3, 1.8);
      pile.put('rack', -7.1, 0, 6.6, 1.1);
    },
  },
  wood: {
    floor: { land: { is: 'earth', colors: ['#231c16', '#3e3022'] }, tile: { is: 'grass', colors: ['#343420', '#5c5430'] }, other: { is: 'earth', colors: ['#2a2018', '#4a3826'] }, frames: 0.35, dapple: 0.6 }, rise: '#443c28', grass: ['#5d6b38', '#6f7a40', '#8a6a34'], often: 0.6,
    wall: stump, bale: logs,
    edge(pile, between) {
      for (const s of SIDES) {
        for (const [z, size] of s < 0 ? [[-9, 1], [-2.4, 0.9]] : [[-8, 0.95], [-0.6, 0.85], [6.4, 0.8]]) pile.put('tree', s * (9.6 + (z % 2)), 0, z, z * 2.1 + s, size);
        for (const z of [-6.5, -0.5, 5]) stump(pile, between, s * between(7.6, 8.2), z);
        logs(pile, between, s * 7.3, 7.8);
      }
      for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1; tufts(pile, between, s * between(6.9, 10), between(-9, 9), { count: 3, y: 0, tall: 0.5, color: '#6b6a38' }); }
    },
  },
};

/* The light. The sky moves on as the hours go by, and starts again each night. */
const HOURS = [
  { sky: ['#0c0c20', '#40243c', '#c2502c'], stars: 0.5, moon: ['#bcb8f0', 3.2], rim: ['#ff8a4a', 2.6], fill: ['#5e6494', '#38281e', 1], fog: '#281a28' }, // The last of the light.
  { sky: ['#050a18', '#182446', '#5a3a3c'], stars: 1, moon: ['#a4bcf8', 3.5], rim: ['#ffa256', 2], fill: ['#5468a0', '#30281e', 1], fog: '#121a30' },
  { sky: ['#03060f', '#0e1a36', '#263456'], stars: 1, moon: ['#9ab6ff', 3.7], rim: ['#7fa0ff', 2.2], fill: ['#4a62a4', '#262630', 1], fog: '#0c1426' }, // The middle of the night.
  { sky: ['#081420', '#1c3c48', '#6a7060'], stars: 0.6, moon: ['#aed4dc', 3.4], rim: ['#ffb070', 1.6], fill: ['#56808c', '#2c2e24', 1.05], fog: '#142a30' },
  { sky: ['#16163a', '#74344a', '#ff8a4a'], stars: 0.2, moon: ['#ffc4a0', 3.2], rim: ['#ff8a52', 3], fill: ['#686c9c', '#3e2c24', 1.05], fog: '#46283a' }, // Nearly morning.
];
const WEATHER = {
  clear: {}, embers: { rim: ['#ff6a3a', 3.2], sky: ['#0e0814', '#40161c', '#b8401e'], fog: '#2a1216' },
  fog: { sky: ['#0c141c', '#2c3a44', '#5a6468'], stars: 0, fog: '#26323a', fill: ['#6a7e90', '#30302c', 1.2] },
  rain: { sky: ['#070c14', '#1a2630', '#40464a'], stars: 0, fog: '#141f28', fill: ['#566c84', '#2a2824', 1.1] },
  snow: { stars: 0.2, moon: ['#a4baf4', 2.5], fill: ['#50669c', '#343440', 0.9] },
  moon: { sky: ['#120c20', '#4a2628', '#d9802c'], moon: ['#ffcf90', 3.8], rim: ['#ffb040', 3] },
  dark: { sky: ['#020409', '#080e1c', '#1a2036'], moon: ['#8fa8e8', 2.9], fill: ['#3e5088', '#1e1c24', 0.95], fog: '#080c18' },
};
const FINISH = { haze: 1.4, light: 1.35, contrast: 1.2, color: 1.03, shade: '#04050c', glow: 0.8 };
/** What hangs in the air, for `setUp`. */
const AIRS = {
  clear: { mist: 0.7, drift: [{ is: 'gold', count: 50 }] }, embers: { mist: 0.6, mistColor: '#4a1e1a', drift: [{ is: 'gold', count: 170 }, 'ash'] }, fog: { mist: 2.2, drift: ['light'] },
  rain: { mist: 0.8, rain: 480 }, snow: { mist: 0.6, drift: ['snow'] }, moon: { mist: 0.6, drift: ['pollen', { is: 'gold', count: 60 }] }, dark: { mist: 0.9, drift: ['fireflies'] },
};
const SNOWED = { land: { is: 'snow', colors: ['#2c3448', '#4c5870'] }, tile: { is: 'snow', colors: ['#46506a', '#75819a'] }, glitter: 1 };

/** What the old farm left standing round this field. The hour picks it, so that no two in a night are alike. */
const RUINS = [
  (pile, between) => { front(pile, 0.4, -12, { wide: 7.4, high: 9.4, door: true }); for (const s of SIDES) { sentinel(pile, s * 6.4, -10.4, { turn: -s * 0.3 }); rib(pile, s * 9.6, -1, s, { high: 7.4 }); rib(pile, s * 9.6, 4, s, { high: 8 }); } },
  (pile, between) => { front(pile, 0.4, -12.6, { wide: 8, high: 10, light: 'cold' }); for (const s of SIDES) { stack(pile, s * 9.4, -9.6, 8.4); main(pile, s * 9.4, -7, s * 9.4, 10, { r: 0.45, y: 0.6 }); banner(pile, between, s * 5, -10.8, 5.6, { long: 3 }); } },
  (pile, between) => { front(pile, 0.4, -12, { wide: 6.6, high: 10, door: true, towers: false }); for (const s of SIDES) { for (const z of [-6, -1.6, 2.8, 7.2]) rib(pile, s * 9.5, z, s, { high: 7.6 + (z % 2) }); spire(pile, s * 6.6, -11.4, 9.6, { wide: 1.5 }); banner(pile, between, s * 4.6, -11, 5.2, { long: 2.8 }); } },
];

/** Builds the place for one hour of a night, from its entry in MISSIONS. */
/** What else has been left round the board, and which beasts are out in it. See `strew`. */
const STREWN = [
  [['well', 4.3, 2.3, 0.4], ['stook', -4.6, 1.9, 0.4], ['stook', -5.5, 2.9, 1.2], ['graves', 6, -1.6, -0.4]],
  [['pot', -4.3, 2.1], ['lantern', 4.5, 2.2, -0.6, 0.85], ['graves', -5.6, -1.6, 0.4], ['hangtree', 7.4, -2.8, 2]],
  [['rootree', -4.8, 2.8, 0.4, 0.62], ['graves', 4.5, 2.5, -0.3], ['crypt', 6.4, -2.6, -0.5], ['hangtree', -7.6, -2.6, 0.6]],
  [['scarecrow', -4.8, 1.8, 0.2], ['stook', 4.8, 2, 0.6], ['crates', 5.4, 3.1, 0.4], ['mossarch', -7.2, -3, 0.5, 1.15]],
];
const HERDS = [['sheep', 'sheep', 'sheep', 'goose', 'hen'], ['pig', 'pig', 'hen', 'hen', 'rooster'], ['dog', 'goose', 'goose', 'sheep', 'sheep'], ['cow', 'calf', 'hen', 'hen', 'goose']];

export function buildNight(kit, { terrain, ground, weather, hour, key }) {
  const root = new Group(), pile = new Pile(), random = seeded(hour * 977 + Number(String(key).replace(/\D/g, ''))), between = (a, b) => a + random() * (b - a);
  const look = LOOKS[ground], snowy = weather === 'snow';
  risers(pile, between, terrain, look.rise ? { surface: 'mud', tones: [look.rise] } : {});
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), pair = terrain[cell - 1] !== kind || cell % COLS === 0;
    if (kind === 'wall') look.wall(pile, between, x, z);
    if (kind === 'bale') look.bale(pile, between, x, z);
    if ((kind === 'cart' || kind === 'trough') && pair) pile.put(kind, x + 0.866, FLOOR, z, kind === 'cart' ? CART_TURN : 0);
    if (kind === 'rough') {
      stones(pile, between, x, z, { count: 7, color: look.rubble ?? '#6e6a62' });
      if (weather !== 'rain' && look.grass) tufts(pile, between, x, z, { count: 4, y: 0.08, color: '#8a7f4a' });
    } else if (look.grass && (kind === 'open' || kind === 'step') && between(0, 1) < look.often) tufts(pile, between, x, z, { count: kind === 'step' ? 8 : 5, color: snowy ? '#a9a88c' : pickFrom(look.grass, between), y: kind === 'step' ? 0.58 : FLOOR });
  });
  look.edge(pile, between);
  RUINS[(hour - 1) % RUINS.length](pile, between);
  strew(pile, STREWN[(hour * 2 + weather.length) % STREWN.length]);
  lamp(pile, -6.9, -8.2); lamp(pile, 7.1, 6.4);
  const cold = (hour - 1) % RUINS.length === 1, glow = cold ? '#a4c0ff' : '#ff9d45', pools = terrain.flatMap((kind, cell) => (kind === 'rough' ? [[spot(cell).x, spot(cell).z, 0.9, 0.75, 1]] : []));
  setUp(kit, root, pile, between, {
    floor: { terrain, ...look.floor, ...(snowy && SNOWED), cover: (cell, kind) => (kind === 'rough' ? 'other' : 'tile'), joint: 0.95, wet: weather === 'rain' ? 0.95 : 0.35, water: weather === 'rain' ? 0.4 : 0.06, rainfall: weather === 'rain' ? 1 : 0, outside: 0.75,
      windows: [[0.4, -11, 1.7, 9]], windowColors: [glow, glow], places: { water: weather === 'rain' ? pools : [], dark: SIDES.map((s) => [s * 8.4, 0, 1.4, 9, 0.5]) } },
    ...AIRS[weather], [cold ? 'cold' : 'halos']: [[0.4, 3.7, -12.3, 6]], shafts: { windows: [[0.4, 0.8, 5.8, -12.2, 1.7, 9]], color: glow, strength: 0.1 },
  });
  root.add(...backdrop(kit, between, { mill: ground !== 'wood' }));
  return {
    root, passing: true,
    lights: { shed: new Vector3(0.4, 4.4, -8.8), lamps: [new Vector3(-6.9, 3.4, -8.2), new Vector3(7.1, 3.4, 6.4)] },
    wild: { seed: hour + 3, ...(ground === 'field' && { keep: [[-2.6, -12, 2.6, -7.6], [-5.4, 7.8, 5.4, 10]] }), herd: HERDS[hour % HERDS.length], birds: { kind: 'rooks', count: 14 } },
    wayOut: [[0.4, -8.6], [0.6, -13], [-2, -24], [-7, -40]],
    air: { clouds: 1, rift: 0.5, finish: FINISH, ...HOURS[(hour - 1) % HOURS.length], ...WEATHER[weather] },
  };
}
