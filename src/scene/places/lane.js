// A sunken lane between high banks, at sunrise.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { MARKET_WAGON } from '../../missions/market-wagon.js';
import { FLOOR, bale, board, hedge, land, pickFrom, stones, tufts } from './pieces.js';
import { Pile, backdrop } from '../yard.js';

export function buildLane(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(31), between = (a, b) => a + random() * (b - a);
  const { terrain } = MARKET_WAGON, onRoad = (cell) => cell % 7 === 3;
  land(pile, '#454a2c');
  board(pile, between, terrain, {
    surface: 'mud', tones: ['#8a6f4c', '#7f6646', '#93774f'], rise: '#7b7f4a', rough: '#5c4932',
    lie(cell, kind, x, z) {
      if (!onRoad(cell)) return false;
      // The road itself: worn setts, with two wheel ruts.
      pile.add('stone', new CylinderGeometry(0.93, 0.98, 0.18, 6), pickFrom(['#8d8674', '#827b6b', '#978e79'], between), { at: [x, 0.07, z] });
      return true;
    },
  });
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
      pile.add('mud', new IcosahedronGeometry(1.7, 1), pickFrom(['#555c34', '#5f6539', '#4c5330'], between), { at: [s * between(8.4, 8.9), 0.2, z], scale: [1, between(0.7, 0.95), 1], turn: [0, between(0, 3), 0] });
      tufts(pile, between, s * 7.5, z, { count: 5, tall: 0.55, y: 0.6, color: '#8a9350' });
    }
    hedge(pile, between, s * 9.4, -9.5, s * 9.4, 9.5, { high: 2.5, thick: 0.75 });
  }
  pile.put('tree', -9.6, 0.4, -8.6, 1, 0.9); pile.put('tree', 9.8, 0.4, 3, 3.4, 0.8); pile.put('barn', 17, -0.1, -28, -0.6);
  // The painted sign to market.
  pile.add('wood', new CylinderGeometry(0.09, 0.11, 2.7, 6), '#6a4c2a', { at: [6.7, 1.35, 6.9] });
  pile.add('wood', new BoxGeometry(1.7, 0.5, 0.1), '#d8c9a4', { at: [6.2, 2.35, 7], turn: [0, 0.1, 0.05] });
  pile.add('iron', new BoxGeometry(1.2, 0.09, 0.03), '#2a0a08', { at: [6.2, 2.42, 7.07], turn: [0, 0.1, 0.05] });
  pile.add('iron', new BoxGeometry(0.7, 0.09, 0.03), '#2a0a08', { at: [6.2, 2.24, 7.07], turn: [0, 0.1, 0.05] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between));
  return {
    root,
    lights: { shed: new Vector3(0, 5, -9), lamps: [new Vector3(-7, 4, -6), new Vector3(7, 4, -6)] },
    wayOut: [[0, -8.4], [0, -13], [1, -24], [4, -40]],
    air: { sky: ['#4d6a94', '#d59a7a', '#ffc98a'], stars: 0, moon: ['#ffd9a8', 4.2], rim: ['#ff9f5a', 2.6], fill: ['#b9c6e6', '#7a6040', 1.9], fog: '#c99a7c' },
  };
}
