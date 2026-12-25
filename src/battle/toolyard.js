// The Tool Yard: campaign 1, mission 3, and the first playable battle.
//   . open   ~ rough (costs 2 Stride)   ^ raised step (+1 damage downhill)
//   # wall (blocks moves and shots)   B bale, C cart, T trough (block moves, give cover)
const PLAN = `
  . . . . ^ ^ ^
  . . . . . ^ .
  . C C . . . .
  . . . . B B .
  . ~ . # . . .
  B ~ . . . ~ .
  . . . . T T .
  . . B . . . .
  . . . . . . .`;

const KINDS = { '.': 'open', '~': 'rough', '^': 'step', '#': 'wall', B: 'bale', C: 'cart', T: 'trough' };
export const TERRAIN = PLAN.trim().split(/\s+/).map((mark) => KINDS[mark]);

/** [who, column, row] */
export const START = [
  ['boxer', 3, 6], ['tallow', 3, 8], ['nettle', 1, 7], ['quill', 4, 7],
  ['hand', 1, 1], ['hand', 4, 2], ['hand', 6, 2], ['gateman', 3, 1], ['fowler', 5, 1], ['foreman', 3, 0],
];
