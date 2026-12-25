// What the Improvement Company brings: charges with a fuse, things on the board that can be
// broken, and the clerk's overtime. Asked and changed through rules.js, like everything else.
import { around, distance, within } from './hex.js';
import { active, sheet, unitAt } from './units.js';

export const BLAST = 3;       // What a charge takes from everyone beside it, whatever their Guard.
export const OVERTIME_REACH = 2;

/** Things that can be broken. `charge` and `tractor` are what one blast or one blow takes off them, and `hand` what a man on foot does, if he can.
 * Whatever has none of these can't be hurt that way. `stays` is for what the Thunderplough won't walk over; it treads the rest flat. */
export const PROPS = {
  stone: { name: 'Stone stack', hp: 2, charge: 2, tractor: 1 },
  leg: { name: 'Mill leg', hp: 2, charge: 2, tractor: 1 },
  mill: { name: 'The mill', hp: 4, charge: 3, tractor: 3, hand: 1, stays: true },
  main: { name: 'Iron main', hp: 1 },
  oldmill: { name: 'The mill', hp: 1, stays: true },
};

/** Sets out a mission's things: [[kind, column, row, hp?], ...]. */
export const setOut = (props, cellAt) => props.map(([kind, col, row, hp = PROPS[kind].hp], i) => ({ id: `${kind}${i + 1}`, kind, cell: cellAt(col, row), hp }));

export const standing = (state, kind) => (state.props ?? []).filter((p) => p.hp > 0 && (!kind || p.kind === kind));
export const propAt = (state, cell) => standing(state).find((p) => p.cell === cell);

/** Every hex a charge on `cell` reaches. */
export const blastCells = (cell) => within(cell, 1);
export const inBlast = (state, cell) => state.charges.some((c) => distance(c.cell, cell) <= 1);
/** The charge a hero at `cell` could put out. */
export const chargeNear = (state, cell) => state.charges.find((c) => distance(c.cell, cell) <= 1) ?? null;

/** Who breaks this: a tractor, a man by hand, or nobody. */
export const smashCause = (unit, prop) => (sheet(unit).machine ? (PROPS[prop.kind].tractor ? 'tractor' : null) : PROPS[prop.kind].hand && !sheet(unit).lays ? 'hand' : null);
/** Whether someone could hit this thing from `from`. */
export const canSmash = (unit, prop, from = unit.cell) => smashCause(unit, prop) !== null && prop.hp > 0 && distance(from, prop.cell) === 1;

/** Takes strength off something, and says so when it breaks. */
export function hitProp(state, prop, cause, { say }, broke, holds) {
  const hit = PROPS[prop.kind][cause];
  if (!hit) return;
  prop.hp = Math.max(0, prop.hp - hit);
  say('crack', { prop: prop.id, hp: prop.hp, cause });
  if (prop.hp || holds?.(state, prop)) return;
  say('break', { prop: prop.id, kind: prop.kind, cell: prop.cell, cause });
  broke?.(state, prop);
}

/** Every charge goes off, one after another. */
export function detonate(state, tell, broke, holds) {
  const { charges } = state;
  state.charges = [];
  for (const { cell } of charges) {
    if (state.over) return;
    tell.say('blast', { cell });
    for (const prop of standing(state).filter((p) => distance(p.cell, cell) <= 1)) hitProp(state, prop, 'charge', tell, broke, holds);
    tell.hurt(active(state).filter((u) => distance(u.cell, cell) <= 1).map((unit) => ({ unit, amount: BLAST })), 'blast');
  }
}

/** Clerks cheer up whoever is near them. Boilers can't be cheered up. */
export function overtime(state, { say, heal }) {
  for (const clerk of active(state, 'humans').filter((u) => sheet(u).overtime)) {
    const near = active(state, 'humans').filter((u) => u.id !== clerk.id && !sheet(u).machine && u.hp < sheet(u).hp && distance(u.cell, clerk.cell) <= OVERTIME_REACH);
    if (!near.length) continue;
    say('overtime', { unit: clerk.id, units: near.map((u) => u.id) });
    for (const unit of near) heal(unit, 1);
  }
}

/** Where a blaster standing at `from` could put a charge: empty hexes beside him. */
export const chargeCells = (state, from, free, self) => around(from).filter((c) => free(c) && (unitAt(state, c) ?? { id: self }).id === self && !state.charges.some((o) => o.cell === c));
