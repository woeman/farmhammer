// A sunken lane between high banks, at sunrise.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { MARKET_WAGON } from '../../missions/market-wagon.js';
import { banner, front, main, sentinel, strew } from './gothic.js';
import { FLOOR, bale, hedge, pickFrom, risers, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';
import { Pile, backdrop } from '../yard.js';

export function buildLane(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(31), between = (a, b) => a + random() * (b - a);
  const { terrain } = MARKET_WAGON, onRoad = (cell) => cell % 7 === 3;
  risers(pile, between, terrain, { surface: 'mud', tones: ['#5a4a2e'] });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') {
      pile.add('mud', new IcosahedronGeometry(1, 1), '#5d6338', { at: [x, 0.35, z], scale: [1.05, 0.95, 0.95], turn: [0, between(0, 3), 0] });
      hedge(pile, between, x - 0.4, z, x + 0.4, z, { high: 1.9, thick: 0.5 });
    }
    if (kind === 'bale') bale(pile, x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'rough') { stones(pile, between, x, z, { count: 8 }); tufts(pile, between, x, z, { count: 4, y: 0.08 }); }
    if (kind === 'step' || (kind === 'open' && !onRoad(cell) && between(0, 1) < 0.6)) tufts(pile, between, x, z, { count: kind === 'step' ? 9 : 4, color: '#7d8a48', y: kind === 'step' ? 0.58 : 0.16 });
  });
  // Banks, with a hedge along the top of each.
  for (const s of [-1, 1]) {
    for (let z = -9.5; z < 10; z += 1.5) {
      pile.add('mud', new IcosahedronGeometry(1.7, 1), pickFrom(['#4a4228', '#51492c', '#40391f'], between), { at: [s * between(8.4, 8.9), 0.2, z], scale: [1, between(0.7, 0.95), 1], turn: [0, between(0, 3), 0] });
      tufts(pile, between, s * 7.5, z, { count: 5, tall: 0.55, y: 0.6, color: '#8a9350' });
    }
    hedge(pile, between, s * 9.4, -9.5, s * 9.4, 9.5, { high: 2.5, thick: 0.75 });
  }
  pile.put('tree', -9.6, 0.4, -8.6, 1, 0.9); pile.put('tree', 9.8, 0.4, 3, 3.4, 0.8); 
  // The gate the lane goes under, left from when it was a street, and the banners of whoever is selling.
  front(pile, 0, -10.8, { wide: 7, high: 8.8, door: true });
  for (const s of [-1, 1]) { banner(pile, between, s * 7.3, -8.6, 5.4, { long: 3.2 }); sentinel(pile, s * 8.6, 1.6, { turn: -s * 1.3, k: 0.95 }); main(pile, s * 10.6, -14, s * 10.6, 10, { r: 0.55, y: 1.9 }); }
  // The painted sign to market.
  pile.add('wood', new CylinderGeometry(0.09, 0.11, 2.7, 6), '#6a4c2a', { at: [6.7, 1.35, 6.9] });
  pile.add('wood', new BoxGeometry(1.7, 0.5, 0.1), '#d8c9a4', { at: [6.2, 2.35, 7], turn: [0, 0.1, 0.05] });
  pile.add('iron', new BoxGeometry(1.2, 0.09, 0.03), '#2a0a08', { at: [6.2, 2.42, 7.07], turn: [0, 0.1, 0.05] });
  pile.add('iron', new BoxGeometry(0.7, 0.09, 0.03), '#2a0a08', { at: [6.2, 2.24, 7.07], turn: [0, 0.1, 0.05] });
  strew(pile, [['well', 4.2, 2.3, 0.3], ['stook', -4.4, 1.9, 0.4], ['stook', -5.3, 2.9, 1.2, 1.15], ['crates', 2, 3, 0.5], ['mossarch', -8.6, -4.2, 0.5, 1.2], ['tower', 10.5, -8, -0.5, 1.1], ['graves', -7.4, -1.4, 0.5]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'grass', colors: ['#2c2c22', '#4c4a30'] }, tile: { is: 'earth', colors: ['#3c3832', '#666048'] }, other: { is: 'slabs', colors: ['#48474a', '#727070'] }, cover: (cell, kind) => (onRoad(cell) && kind !== 'rough' ? 'other' : 'tile'), joint: 0.9, frames: 0.35, wet: 0.35, water: 0.1, dapple: 0.45,
      windows: [[0, -10.4, 1.8, 13]], windowColors: ['#ffb060', '#ffb060'], places: { other: [[0, -12, 2.2, 6, 1], [0, 11, 2, 5, 1]], water: [[1, 9, 1.6, 1.2, 0.8]], dark: [[-8.4, 0, 1.7, 10, 0.55], [8.4, 0, 1.7, 10, 0.55]] } },
    mist: 0.75, drift: ['leaves', 'pollen'], rays: { places: [[-3.6, -3, 1.5], [-0.8, 0.4, 1.8], [2.8, -4.4, 1.4], [4.4, 2.2, 1.7]], from: [-0.35, 0.62, -0.62], color: '#ff9d4a', strength: 0.13 }, halos: [[0, 3.4, -11.6, 6]],
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { sun: [-7, 11, -15], shed: new Vector3(0, 5, -9), lamps: [new Vector3(-7, 4, -6), new Vector3(7, 4, -6)] },
    wild: { herd: ['goose', 'goose', 'hen', 'hen', 'dog', 'pig'], birds: { kind: 'rooks', count: 12 } },
    wayOut: [[0, -8.4], [0, -13], [1, -24], [4, -40]],
    air: { sky: ['#1c1a34', '#8a3a30', '#ffa050'], clouds: 1, rift: 0.3, stars: 0, moon: ['#ffa864', 4], rim: ['#93a8dc', 1.9], fill: ['#5a6ca0', '#3a2a24', 1.1], fog: '#43242a', finish: { haze: 1.2, light: 1.3, contrast: 1.2, color: 1.03, shade: '#10060a', glow: 0.8 } },
  };
}
