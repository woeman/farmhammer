// Questions about who is in a battle, that both the rules and the missions ask.
import { ROSTER } from './roster.js';

/** Someone's numbers. `fit` holds what is different about this one: their grafts, or how worn out they are. */
export const sheet = (unit) => (unit.fit ? { ...ROSTER[unit.kind], ...unit.fit } : ROSTER[unit.kind]);
export const sideOf = (unit) => ROSTER[unit.kind].side;
export const find = (state, id) => state.units.find((u) => u.id === id);
export const active = (state, side) => state.units.filter((u) => !u.out && (!side || sideOf(u) === side));
export const unitAt = (state, cell) => state.units.find((u) => !u.out && u.cell === cell);
