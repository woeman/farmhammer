// The long barn, as the Fallow remembers it: a chapel with no roof, straw underfoot, and a moon where the end wall was.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { LONG_BARN } from '../../missions/long-barn.js';
import { Pile, backdrop } from '../yard.js';
import { front, rib, sentinel, strew } from './gothic.js';
import { FLOOR, bale, pickFrom, risers, tomb, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';

/** `awake` is the same barn on an ordinary evening, for scenes: a roof over it, lanterns lit, and somewhere to lie down. */
export function buildBarn(kit, { awake = false } = {}) {
  const root = new Group(), pile = new Pile(), random = seeded(5), between = (a, b) => a + random() * (b - a);
  const { terrain } = LONG_BARN;
  risers(pile, between, terrain);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), row = Math.floor(cell / 7);
    if (kind === 'wall') {
      if (awake && row === 8) return; // The player looks in from there.
      if (row === 0 || row === 8) tomb(pile, x, z, { high: row ? 0.95 : 1.3 });
      else pillar(pile, x, z);
    } else if (between(0, 1) < 0.7) tufts(pile, between, x, z, { count: 5, spread: 0.85, color: pickFrom(['#8a6a34', '#a27f3e'], between), tall: 0.16 });
  });
  // The side walls are low, so nobody is ever hidden behind them.
  for (const s of [-1, 1]) {
    wall(pile, between, s * 7.6, -7.4, s * 7.6, 7.2, 1.7, { tones: ['#6f695f', '#5f5b55', '#7a7265'] });
    for (const z of [-4.5, -0.2, 4.1]) {
      pile.add('stone', new BoxGeometry(0.9, 3.2, 0.9), '#67625a', { at: [s * 7.7, 1.6, z] });
      pile.add('stone', new ConeGeometry(0.74, 0.9, 4), '#55524e', { at: [s * 7.7, 3.6, z], turn: [0, Math.PI / 4, 0] });
    }
    bale(pile, s * 6.5, 0, -7.6, s * 0.2); bale(pile, s * 5, 0, -8, -s * 0.1);
  }
  // The great door, with nothing behind it but light.
  front(pile, spot(3).x, -8.9, { wide: 7.4, high: 9.6, door: true });
  pile.add('ember', new BoxGeometry(3.4, 5.6, 0.1), '#ffffff', { at: [spot(3).x, 2.9, -10.6] });
  if (!awake) for (const s of [-1, 1]) { rib(pile, s * 8.4, -5.6, s, { high: 7.5 }); rib(pile, s * 8.4, 0.6, s, { high: 7 }); sentinel(pile, s * 6.9, 8.4, { turn: Math.PI - s * 0.5, k: 0.72 }); }
  if (awake) roof(pile);
  if (awake) for (const z of [-7, -3.4, 0.2]) for (const s of [-1, 1]) pile.lamps.push([spot(3).x + s * 3.1, 4.1, z]);
  const x = spot(3).x;
  strew(pile, [['stook', -4.7, 1.9, 0.4], ['stook', 4.9, 2.2, -0.5, 1.1], ['lantern', 3.3, 2.6, 0.6, 0.8], ['crates', -3, 2.7, 0.7], ...(awake ? [] : [['trough', 0.2, 2.4, 1.5]]), ['stook', -5.6, -1.2, 1], ['stook', 5.6, -1.4, 2]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'earth', colors: ['#2a2320', '#3d342c'] }, tile: { is: 'slabs', colors: ['#4d463e', '#756a58'] }, other: 'straw', cover: (cell, kind, col, row) => (kind === 'open' && (cell * 7) % 5 === 1 && row < 8 ? 'other' : 'tile'), joint: 0.9, frames: 0.75, seal: 1, wet: 0.2,
      windows: [[x, -8.6, 1.5, 11], [x - 2.85, -8.6, 0.4, 5], [x + 2.85, -8.6, 0.4, 5]], windowColors: ['#ff9d45', '#ffc27a'], places: { other: [[-6.6, -6, 2, 3, 1], [6.6, -6, 2, 3, 1], [-6.8, 6, 1.6, 3, 1]], dark: [[-8, 0, 1.6, 9, 0.7], [8, 0, 1.6, 9, 0.7]] } },
    mist: awake ? 0.2 : 0.55, drift: awake ? ['dust'] : ['gold', 'dust'], shafts: { windows: [[x, 0.6, 6, -9, 1.7, 13], [x - 2.85, 1.2, 4.6, -9, 0.45, 8], [x + 2.85, 1.2, 4.6, -9, 0.45, 8]], color: '#ff9a45', strength: awake ? 0.05 : 0.16 },
    halos: [[x, 3.6, -9, 6]],
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(spot(3).x, 3, -7), lamps: [new Vector3(-6.2, 3, 3), new Vector3(6.2, 3, -2)] },
    wild: { herd: ['hen', 'hen', 'hen', 'rooster', 'calf', 'goose'], birds: { kind: 'bats', count: 9, over: [0, 6, -4, 5] } },
    wayOut: [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]],
    air: awake ? { finish: { haze: 1.1, light: 1.3, contrast: 1.12, color: 1.05, shade: '#0a0406', glow: 0.7 }, sky: ['#0c1222', '#1c2033', '#3a2a2a'], stars: 0.6, moon: ['#ffcf96', 2.6], rim: ['#ffad5c', 2.6], fill: ['#8f8494', '#5a4028', 1.3], fog: '#2a2028' } : { sky: ['#120d1e', '#3b2436', '#b0602c'], clouds: 1, rift: 1, moon: ['#a99bd0', 2.1], rim: ['#ff9a45', 3], fill: ['#6e6488', '#4a3020', 0.85], fog: '#2c1c24', finish: { haze: 1.5, light: 1.3, contrast: 1.22, color: 1.06, shade: '#0a040c', glow: 0.8 } },
    // The dream grows warmer with every light he reaches.
    warmer: { moon: ['#ffd9a0', 3.6], rim: ['#ffb56a', 4.2], fill: ['#a3a0a8', '#8a6030', 1.5] },
    warmth: ({ goal }) => (awake ? 0 : goal.step / 8),
  };
}

function roof(pile) {
  const x = spot(3).x;
  for (const z of [-7, -3.4, 0.2]) {
    pile.add('wood', new BoxGeometry(15.6, 0.42, 0.42), '#5f4526', { at: [x, 5.6, z] });
    for (const s of [-1, 1]) {
      pile.add('wood', new BoxGeometry(0.46, 5.6, 0.46), '#6a4c2a', { at: [x + s * 6.6, 2.8, z] });
      pile.add('wood', new BoxGeometry(9.2, 0.38, 0.38), '#5f4526', { at: [x + s * 3.9, 7.7, z], turn: [0, 0, -s * 0.52] });
      pile.add('wood', new BoxGeometry(2.6, 0.3, 0.3), '#5f4526', { at: [x + s * 5.8, 4.9, z], turn: [0, 0, s * 0.8] });
    }
    // Lanterns, hung from the beams.
    for (const s of [-1, 1]) {
      pile.add('iron', new CylinderGeometry(0.02, 0.02, 1.2, 4), '#2d2f34', { at: [x + s * 3.1, 4.9, z] });
      pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [x + s * 3.1, 4.1, z] });
      pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [x + s * 3.1, 4.5, z] });
    }
  }
  const bed = spot(45);
  bale(pile, bed.x - 0.7, FLOOR, bed.z - 1.7, 0.1); bale(pile, bed.x + 0.9, FLOOR, bed.z - 1.8, -0.2);
  const bucket = [spot(59).x + 0.95, spot(59).z + 0.6];
  pile.add('iron', new CylinderGeometry(0.26, 0.19, 0.42, 12), '#6a6e76', { at: [bucket[0], FLOOR + 0.21, bucket[1]] });
  pile.add('iron', new TorusGeometry(0.25, 0.02, 5, 14, Math.PI), '#43464c', { at: [bucket[0], FLOOR + 0.42, bucket[1]] });
}

/** A broken pillar with a ring of iron, no taller than Boxer. */
function pillar(pile, x, z) {
  pile.add('stone', new CylinderGeometry(0.78, 0.86, 0.4, 8), '#8a8170', { at: [x, FLOOR + 0.15, z] });
  pile.add('stone', new CylinderGeometry(0.52, 0.6, 2.1, 8), '#9a907c', { at: [x, 1.35, z] });
  pile.add('stone', new CylinderGeometry(0.36, 0.52, 0.5, 5), '#8a8170', { at: [x + 0.08, 2.55, z], turn: [0.12, 0.3, 0.1] });
  pile.add('iron', new TorusGeometry(0.58, 0.05, 6, 14), '#3a3d44', { at: [x, 1.7, z], turn: [Math.PI / 2, 0, 0] });
  pile.add('glow', new ConeGeometry(0.07, 0.22, 6), '#ffb04a', { at: [x, 1.95, z + 0.62] });
  pile.add('iron', new BoxGeometry(0.2, 0.06, 0.3), '#3a3d44', { at: [x, 1.8, z + 0.6] });
}
