// Where each mission happens: how to build it, and the light and air it has.
import { buildYard } from '../yard.js';
import { buildBarn } from './barn.js';
import { buildField } from './field.js';
import { buildGate } from './gate.js';
import { buildLane } from './lane.js';

/** The night the yard was made for. A place only lists what is different. */
export const NIGHT = {
  sky: ['#0c1222', '#26283f', '#5a3524'], stars: 1, glow: '#ff8c33',
  moon: '#a9bfff', moonPower: 3.3, rim: '#ffad5c', rimPower: 1.6, high: '#7d8fc4', low: '#4a3420', fill: 1.1, fog: '#1b1d2c',
};
const DREAM = { sky: ['#1a1726', '#4a3a48', '#c0753a'], moon: '#d8cfc4', moonPower: 2.3, rim: '#ffb56a', rimPower: 2, high: '#a3a0a8', low: '#5a4530', fill: 1.1, fog: '#3a2f34' };
const SUNRISE = { sky: ['#4d6a94', '#d59a7a', '#ffc98a'], stars: 0, moon: '#ffd9a8', moonPower: 4.2, rim: '#ff9f5a', rimPower: 2.6, high: '#b9c6e6', low: '#7a6040', fill: 1.9, fog: '#c99a7c' };
const DAWN = { sky: ['#5d78a8', '#f0b48a', '#ffd79a'], stars: 0, moon: '#ffe0b0', moonPower: 4.4, rim: '#ffb45c', rimPower: 4, high: '#c4cbe0', low: '#80603c', fill: 1.8, fog: '#b48a72' };

export const PLACES = {
  'long-barn': { build: buildBarn, air: DREAM, warmer: { moon: '#ffd9a0', moonPower: 3.6, rimPower: 4.2, low: '#8a6030', fill: 1.5 }, warmth: ({ goal }) => goal.step / 4 },
  'falling-iron': { build: buildField, air: { fill: 1.25, moonPower: 3.6 } },
  'tool-yard': { build: buildYard, air: {} },
  'market-wagon': { build: buildLane, air: SUNRISE },
  gatehouse: { build: buildGate, air: {}, warmer: DAWN, warmth: ({ round, over }) => (over === 'won' ? 1 : Math.max(0, round - 2) * 0.1) },
};
