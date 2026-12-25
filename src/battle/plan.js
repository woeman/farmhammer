// Reads a battlefield drawn with one mark for each hex, 7 to a row:
//   . open   ~ rough (costs 2 Stride)   ^ raised (+1 damage downhill)
//   # wall (blocks moves and shots)   B bale, C cart, T trough (block moves, give cover)
//   P pit (blocks moves, not shots)   x dark (not part of the board yet)
const KINDS = { '.': 'open', '~': 'rough', '^': 'step', '#': 'wall', B: 'bale', C: 'cart', T: 'trough', x: 'dark', P: 'pit' };

export const readPlan = (plan) => plan.trim().split(/\s+/).map((mark) => KINDS[mark]);
