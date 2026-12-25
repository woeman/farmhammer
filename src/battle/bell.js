// The Bell: campaign 1, mission 7. The battle where the Thunderplough wakes.
// It starts on 11 rows. The last two are dark until the machine lights them.
import { readPlan } from './plan.js';

export const BELL = {
  id: 'the-bell',
  terrain: readPlan(`
    . . . . . . .
    . B . . . B .
    . . . . . . .
    . . # . # . .
    . . . . . . .
    ~ . . . . . ~
    . B . ^ . B .
    . . . . . . .
    . . ~ . ~ . .
    . . . . . . .
    . . . . . . .
    x x x x x x x
    x x x x x x x`),
  start: [
    ['boxer', 3, 8], ['tallow', 3, 10], ['nettle', 2, 9], ['quill', 4, 9],
    ['hand', 1, 3], ['hand', 3, 3], ['hand', 5, 3], ['hand', 2, 4], ['gateman', 3, 4], ['gateman', 4, 4],
    ['fowler', 1, 2], ['fowler', 5, 2], ['foreman', 3, 2],
  ],
  waves: [
    { round: 3, units: [['hand', 1, 0], ['hand', 3, 0], ['hand', 5, 0], ['gateman', 2, 0]] },
    { round: 4, units: [['hand', 2, 0], ['hand', 4, 0], ['fowler', 3, 0]] },
    { round: 5, units: [['hand', 2, 0], ['gateman', 3, 0], ['foreman', 4, 0]] },
  ],
  bell: { round: 3, at: [3, 11], fire: 4, mayRemain: 3 },
};
