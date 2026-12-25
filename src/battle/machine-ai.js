// What the men do once the Thunderplough is up: forget the squad and rush its legs with chains.
import { distance } from './hex.js';
import { besideMachine, canBatter, footprint } from './machine.js';
import { active, canAttack, canSmash, reachable, sheet, standing, unitAt } from './rules.js';

/** Where a man goes and what he does there: { cell, action }. */
export function planAtMachine(state, unit, walkMap, random = null) {
  const { cell: centre, chains } = state.machine;
  const cells = unit.moved ? [unit.cell] : [...reachable(state, unit).keys()].filter((c) => c === unit.cell || !unitAt(state, c));
  const ring = state.terrain.map((_, c) => c).filter((c) => besideMachine(state, c) && !['wall', 'bale', 'cart', 'trough', 'dark'].includes(state.terrain[c]));
  const walk = walkMap(state, ring.length ? ring : footprint(centre));
  const heroes = active(state, 'fold'), hooked = chains.includes(unit.id), gun = sheet(unit).reach > 2;
  let best = null;
  for (const cell of cells) {
    const near = heroes.filter((h) => distance(h.cell, cell) === 1).length;
    let score = -(walk.get(cell) ?? 20) * 3 - near * 2 + (random ? random() * 3 : 0), action = null;
    if (besideMachine(state, cell) && !hooked && !gun && !sheet(unit).machine) { action = { type: 'chain', unit: unit.id }; score += 60; }
    else if (canBatter(state, unit, cell)) { action = { type: 'batter', unit: unit.id }; score += 45 + (gun ? distance(cell, centre) * 6 : 0); }
    else if (standing(state, 'mill').some((mill) => canSmash(unit, mill, cell))) { action = { type: 'smash', unit: unit.id, prop: standing(state, 'mill')[0].id }; score += 40; }
    else {
      const target = heroes.filter((h) => canAttack(state, unit, h, cell)).sort((a, b) => a.hp - b.hp)[0];
      if (target) { action = { type: 'attack', unit: unit.id, target: target.id }; score += 12; }
    }
    if (!best || score > best.score) best = { cell, action, score };
  }
  return best;
}
