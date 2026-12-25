// The top field at night: furrows, a low rise, broken hedges, and a square grave with a lamp on it.
import { BoxGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { FALLING_IRON } from '../../missions/falling-iron.js';
import { Pile, backdrop } from '../yard.js';
import { front, main, rib, sentinel, wreckage } from './gothic.js';
import { hedge, lamp, pickFrom, risers, stones, tufts } from './pieces.js';
import { setUp } from './setting.js';

export function buildField(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(12), between = (a, b) => a + random() * (b - a);
  risers(pile, between, FALLING_IRON.terrain, { surface: 'mud', tones: ['#4a4a30'] });
  FALLING_IRON.terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') hedge(pile, between, x - 0.5, z, x + 0.5, z, { high: 1.5, thick: 0.6 });
    else if (kind !== 'rough') tufts(pile, between, x, z, { count: kind === 'step' ? 9 : 5, color: pickFrom(['#5d6f4a', '#4c6048', '#7a7a4a'], between), y: kind === 'step' ? 0.58 : 0.16, tall: 0.24 });
  });
  // Hedges all round, with the gap the men come through at the top.
  hedge(pile, between, -7.7, -8, -7.7, 8); hedge(pile, between, 7.8, -8, 7.8, 5);
  hedge(pile, between, -7.7, -8.6, -2.6, -8.6); hedge(pile, between, 3.4, -8.6, 7.8, -8.6);
  for (const x of [-2.4, 3.1]) pile.add('wood', new BoxGeometry(0.3, 2, 0.3), '#5f4526', { at: [x, 1, -8.6] });
  lamp(pile, -6.9, -7.6); lamp(pile, 7, 5.6);
  // Old Major's grave, just below the bottom row.
  pile.add('mud', new BoxGeometry(2.4, 0.28, 1.5), '#4a3626', { at: [0, 0.1, 9.2] });
  pile.add('stone', new BoxGeometry(0.9, 1.1, 0.24), '#8a8170', { at: [1.6, 0.55, 9.2], turn: [0, 1.4, 0.06] });
  // Bare trees in the corners, and a plough nobody came back for.
  pile.put('tree', -8.4, 0, -9.4, 0.4); pile.put('tree', 8.9, 0, -7.2, 2.2, 0.8); pile.put('tree', -9.4, 0, 6.2, 4, 0.7);
  pile.put('plough', 6.9, 0, 8.3, -0.7);
  // Something fell here long before the iron did: the bones of a machine as big as a church, and the main that fed it.
  for (const [z, high] of [[-7.4, 7.4], [-3.4, 8.2], [0.8, 7.2]]) rib(pile, -8.9, z, -1, { high });
  for (const [z, high] of [[-5.2, 7.8], [3.6, 6.6]]) rib(pile, 9.1, z, 1, { high });
  front(pile, 0.4, -11.6, { wide: 7.4, high: 9, door: true });
  pile.add('ember', new BoxGeometry(3.4, 5, 0.1), '#ffffff', { at: [0.4, 2.6, -13.4] });
  main(pile, -15, -10.6, -3.2, -10.2); main(pile, 4.2, -10.2, 16, -10.8);
  sentinel(pile, -4.6, -10.4, { turn: 0.3, k: 0.85 }); sentinel(pile, 5.2, -10.4, { turn: -0.3, k: 0.85 });
  wreckage(pile, between, -7.6, 3.6); wreckage(pile, between, 8.2, -1.4);
  pile.relic('hangtree', -5.4, 0, -9.7, 0.5, 0.8).relic('tower', 11, 0, -15, -0.5, 1.2).relic('graves', -3.2, 0, 9.4, 0.3, 1.1).relic('graves', 4.6, 0, 9.8, -0.4, 0.9).relic('scarecrow', 5.3, 0, -7.9, -0.2, 1.1).relic('rootree', -7.6, 0, 9.6, 1, 0.8);
  for (let i = 0; i < 60; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1, x = side * between(6.7, 11), z = between(-9, 10);
    tufts(pile, between, x, z, { count: 3, y: 0, tall: 0.5 });
  }
  for (const [x, z] of [[-6.8, 6.9], [7, -6.8]]) stones(pile, between, x, z, { count: 5, size: [0.2, 0.42] });
  pile.add('stone', new IcosahedronGeometry(0.7, 0), '#6a655d', { at: [8.6, 0.2, 1.5] });
  setUp(kit, root, pile, between, {
    floor: { terrain: FALLING_IRON.terrain, land: { is: 'grass', colors: ['#1d2a22', '#33422c'] }, tile: { is: 'grass', colors: ['#2f4032', '#54633f'] }, other: { is: 'earth', colors: ['#2c211b', '#4a3728'] }, cover: (cell, kind) => (kind === 'rough' ? 'other' : 'tile'), furrows: 1, joint: 0.95, frames: 0.3, wet: 0.75, water: 0.12, outside: 0.7,
      places: { water: FALLING_IRON.terrain.flatMap((kind, cell) => (kind === 'rough' ? [[spot(cell).x, spot(cell).z, 0.9, 0.8, 0.75]] : [])), other: [[0, 9.4, 4, 2, 1], [0.4, -9.6, 2.4, 2, 1]], dark: [[-8, 0, 1.5, 9, 0.6], [8, -1, 1.5, 7, 0.6]] } },
    mist: 1, drift: ['fireflies'],
    shafts: { windows: [[0.4, 0.8, 5.6, -11.8, 1.8, 9]], color: '#ff9a45', strength: 0.1 }, halos: [[0.4, 3.6, -11.6, 6]],
  });
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(0, 4.2, 9.6), lamps: [new Vector3(-6.9, 3.4, -7.6), new Vector3(7, 3.4, 5.6)] },
    wild: { keep: [[-2, -12, 2.8, -7.6], [-5.4, 7.8, 5.4, 10]], herd: ['sheep', 'sheep', 'sheep', 'hen', 'hen', 'rooster', 'pig'], birds: { kind: 'rooks', count: 14, perch: [[-5.4, 4.6, -9.3], [5.3, 2.5, -7.9], [-3.2, 2.3, 9.4], [-4.4, 1.7, -8.6]] } },
    wayOut: [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]],
    air: { sky: ['#040a14', '#12302e', '#6a4422'], clouds: 1, rift: 0.7, stars: 0.6, moon: ['#9fdcd0', 3.9], rim: ['#ffa04e', 1.5], fill: ['#4f8a88', '#2a2a1a', 1], fog: '#0f2222', finish: { haze: 1.5, light: 1.4, contrast: 1.2, color: 1.05, shade: '#02080a', glow: 0.75 } },
  };
}
