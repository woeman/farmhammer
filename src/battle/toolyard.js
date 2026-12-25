// The Tool Yard: campaign 1, mission 3, and the first playable battle.
import { readPlan } from './plan.js';

export const TERRAIN = readPlan(`
  . . . . ^ ^ ^
  . . . . . ^ .
  . C C . . . .
  . . . . B B .
  . ~ . # . . .
  B ~ . . . ~ .
  . . . . T T .
  . . B . . . .
  . . . . . . .`);

/** [who, column, row] */
export const START = [
  ['boxer', 3, 6], ['tallow', 3, 8], ['nettle', 1, 7], ['quill', 4, 7],
  ['hand', 1, 1], ['hand', 4, 2], ['hand', 6, 2], ['gateman', 3, 1], ['fowler', 5, 1], ['foreman', 3, 0],
];
