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
  // The last two waves come through the side hedges, close enough to reach the machine's legs.
  waves: [
    { round: 3, units: [['hand', 1, 2], ['hand', 3, 2], ['hand', 5, 2], ['gateman', 2, 2], ['fowler', 4, 2], ['hand', 0, 6], ['hand', 6, 6]] },
    { round: 4, units: [['hand', 0, 8], ['hand', 6, 8], ['hand', 0, 6], ['gateman', 6, 6], ['fowler', 3, 3], ['fowler', 3, 4]] },
    { round: 5, units: [['hand', 0, 7], ['gateman', 6, 7], ['hand', 6, 9], ['hand', 0, 9], ['foreman', 3, 4], ['gateman', 0, 5]] },
  ],
  bell: { round: 3, at: [3, 11], fire: 4, mayRemain: 3 },
};
