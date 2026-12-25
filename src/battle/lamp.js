// Damson's lamp: it stays amber for as long as nobody keeps it. It uses the lantern's place in a state, with more to
// remember: `held` lists everyone who has had it, `round` is when it was last handed on, and `dim` is whether the hero
// holding it has lit something with it. A mission has the lamp when it names who starts with it: `lamp: 'quill'`.
import { distance } from './hex.js';
import { MISSIONS } from './missions.js';
import { active, find } from './units.js';

/** What `state.lantern` starts as. Nobody has it when a mission says `lamp: null`: it is somewhere on the board. */
export const firstBearer = (units, kind) => {
  const carrier = units.find((u) => u.kind === kind)?.id ?? null;
  return { carrier, cell: null, held: carrier ? [carrier] : [], round: 0, dim: false };
};

export const hasLamp = (state) => Boolean(MISSIONS[state.mission].lamp);
export const bearer = (state) => (state.lantern.carrier ? find(state, state.lantern.carrier) : null);
/** Whether the lamp has dimmed in the hands of whoever has it. */
export const lampSpent = (state) => Boolean(state.lantern.dim);

/** Everyone the lamp could go to now. It is free, even for a hero who has acted, but only once a round. */
export function handsFor(state) {
  const from = bearer(state);
  if (!hasLamp(state) || !from || state.turn !== 'fold' || state.over || state.lantern.round === state.round) return [];
  return active(state, 'fold').filter((u) => u.id !== from.id && distance(u.cell, from.cell) === 1);
}
export const canHand = (state, id) => handsFor(state).some((u) => u.id === id);

/** Puts the lantern or the lamp in someone's hands. Says whether the lamp was new to them. */
export function passTo(state, id) {
  const { lantern } = state;
  Object.assign(lantern, { carrier: id, cell: null });
  if (!lantern.held) return false;
  lantern.dim = false;
  if (lantern.held.includes(id)) return false;
  lantern.held.push(id);
  return hasLamp(state);
}
