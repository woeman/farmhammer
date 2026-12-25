// Every battle that can be played, by its id in src/campaign/missions.js.
//   terrain: one kind for each hex, from readPlan. Its length sets how tall the board is.
//   start:   [who, column, row]
//   waves:   [{ round, units: [who, column, row] }], arriving as the humans' turn of that round begins
//   bell:    when and where the Thunderplough wakes, for missions that have it (see machine.js)
import { BELL } from './bell.js';
import { START, TERRAIN } from './toolyard.js';

export const MISSIONS = {
  'tool-yard': { id: 'tool-yard', terrain: TERRAIN, start: START },
  'the-bell': BELL,
};
