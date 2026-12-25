// How the humans think. They look one turn ahead and choose the best hit they can see.
import { around, distance, spot } from './hex.js';
import { planAtMachine } from './machine-ai.js';
import { act, active, blastCells, canAttack, canSmash, damage, find, hooks, inBlast, layCells, reachable, sheet, sight, standing, terrainAt, unitAt } from './rules.js';

// Surveyors mark first. Blasters go before the crowd, so there is room for a charge.
const ORDER = ['slate', 'director', 'augusta', 'treadmarrow', 'crier', 'surveyor', 'blaster', 'chainman', 'tractor', 'latchkeeper', 'ram', 'ox', 'trustee', 'navvy', 'clerk', 'fowler', 'hand', 'gateman', 'foreman', 'thrale', 'straw', 'tallstraw'];

/** Steps to walk from every cell to the nearest of `goals`, ignoring whoever stands in the way. */
function walkMap(state, goals) {
  const far = new Map(goals.map((g) => [g, 0])), open = [...goals];
  while (open.length) {
    const here = open.shift();
    for (const next of around(here)) {
      if (far.has(next) || !['open', 'rough', 'step', 'trench'].includes(terrainAt(state, next))) continue;
      far.set(next, far.get(here) + 1);
      open.push(next);
    }
  }
  return far;
}

/** The next action for the human side: one step of one person's turn, or the end of the turn. */
export function nextHumanAction(state, random = null) {
  const waiting = active(state, 'humans').filter((u) => !u.acted).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  if (!waiting.length) return { type: 'end' };
  // Finish the one who has walked before starting another.
  const unit = waiting.find((u) => u.moved) ?? waiting[0];
  const own = hooks(state).order?.(state, unit, { walkMap, reachable });
  if (own) return own;
  if (state.machine) {
    const { cell, action } = planAtMachine(state, unit, walkMap, random);
    return cell !== unit.cell ? { type: 'move', unit: unit.id, to: cell } : action ?? { type: 'wait', unit: unit.id };
  }
  const plan = sheet(unit).lays ? chooseCharge(state, unit, random) : choose(state, unit, random);
  if (plan.cell !== unit.cell) return { type: 'move', unit: unit.id, to: plan.cell };
  if (plan.lay !== undefined) return { type: 'lay', unit: unit.id, cell: plan.lay };
  if (plan.prop) return { type: 'smash', unit: unit.id, prop: plan.prop };
  if (plan.meddle) return { type: 'meddle', unit: unit.id };
  return plan.target ? { type: 'attack', unit: unit.id, target: plan.target } : { type: 'wait', unit: unit.id };
}

/** Where to stand and set a charge down: beside whatever can be broken, away from friends, and out of reach of fists. */
function chooseCharge(state, unit, random) {
  const animals = active(state, 'fold'), props = standing(state), friends = active(state, 'humans').filter((u) => u.id !== unit.id);
  const cells = unit.moved ? [unit.cell] : [...reachable(state, unit).keys()].filter((c) => c === unit.cell || !unitAt(state, c));
  const walk = walkMap(state, (props.length ? props : animals).map((t) => t.cell));
  let best = null;
  for (const cell of cells) {
    const near = animals.filter((a) => distance(a.cell, cell) === 1).length;
    const place = -(walk.get(cell) ?? 20) * 3 - near * 3 + (random ? random() * 3 : 0);
    const options = [{ cell, score: place }];
    for (const lay of layCells(state, unit, cell)) {
      const blast = new Set(blastCells(lay)), worth = (list, value) => list.filter((t) => blast.has(t.cell)).reduce((sum, t) => sum + value(t), 0);
      // One charge is enough for one thing, so the next goes somewhere else.
      const gain = worth(props, (p) => (inBlast(state, p.cell) ? 4 : 30)) + worth(animals, () => 6) - worth(friends, () => 4) - near * 2 - animals.filter((a) => distance(a.cell, lay) === 1).length * 3;
      if (gain > 0) options.push({ cell, lay, score: place + gain });
    }
    for (const option of options) if (!best || option.score > best.score) best = option;
  }
  return best;
}

function choose(state, unit, random) {
  const animals = active(state, 'fold');
  const cells = unit.moved ? [unit.cell] : [...reachable(state, unit).keys()].filter((c) => c === unit.cell || !unitAt(state, c));
  const walk = walkMap(state, animals.map((a) => a.cell));
  // Some missions give people somewhere better to be than next to an animal.
  const goals = hooks(state).lure?.(state, unit), lured = goals?.length ? walkMap(state, goals) : null;
  const busy = lured && hooks(state).handsFull?.(state, unit), prize = hooks(state).prize;
  const gun = sheet(unit).reach > 2, leads = unit.kind === 'foreman' || sheet(unit).overtime || sheet(unit).orders;
  const foreman = active(state, 'humans').find((u) => u.kind === 'foreman');
  let best = null;
  for (const cell of cells) {
    const near = animals.filter((a) => distance(a.cell, cell) === 1).length;
    let place = -(walk.get(cell) ?? 20) * 2;
    if (lured) place = -(lured.get(cell) ?? 20) * 9;
    else if (gun) place = -Math.abs((walk.get(cell) ?? 20) - sheet(unit).reach) * 2 - near * 8 + (terrainAt(state, cell) === 'step' ? 3 : 0);
    else place -= near > 1 ? near * 3 : 0;
    if (leads) place += active(state, 'humans').filter((u) => u.id !== unit.id && distance(u.cell, cell) === 1).length * 3 - near * 4;
    else if (foreman && distance(foreman.cell, cell) === 1) place += 2;
    if (animals.some((a) => sheet(a).reach > 1 && distance(a.cell, cell) > 1 && sight(state, a.cell, cell).cover)) place += 2;
    if (inBlast(state, cell)) place -= 6;
    if (random) place += random() * 4;
    const options = [{ cell, target: null, score: place }];
    if (hooks(state).canMeddle?.(state, unit, cell)) options.push({ cell, target: null, meddle: true, score: place + 46 });
    for (const prop of standing(state)) if (canSmash(unit, prop, cell)) options.push({ cell, target: null, prop: prop.id, score: place + 48 - prop.hp * 3 });
    for (const target of busy ? [] : animals) {
      if (!canAttack(state, unit, target, cell)) continue;
      const there = cell === unit.cell ? state : act(state, { type: 'move', unit: unit.id, to: cell }).state;
      const hit = damage(there, find(there, unit.id), find(there, target.id)).total;
      options.push({ cell, target: target.id, score: place + (lured ? 6 : 40) + hit * (lured ? 1 : 6) + (prize?.(state, target) ?? 0) + (hit >= target.hp ? 40 : 0) + (state.lantern.carrier === target.id ? 3 : 0) + (sheet(unit).marks && !target.marked ? 6 : 0) + (sheet(unit).hitches && !target.hitched ? 5 : 0) + (sheet(unit).doubts && !target.doubt ? 5 : 0) + (1 - target.hp / sheet(target).hp) * 6 });
    }
    for (const option of options) if (!best || option.score > best.score) best = option;
  }
  return best;
}

/** Which way someone at `cell` should look: towards the nearest foe. */
export function facing(state, unit) {
  const foes = active(state).filter((u) => sheet(u).side !== sheet(unit).side);
  if (!foes.length) return null;
  const near = foes.reduce((a, b) => (distance(a.cell, unit.cell) <= distance(b.cell, unit.cell) ? a : b));
  const from = spot(unit.cell), to = spot(near.cell);
  return Math.atan2(to.x - from.x, to.z - from.z);
}
