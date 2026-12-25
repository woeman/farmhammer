// The rules of battle, with no drawing and no dice. A state is plain data, so it can be
// saved, copied and undone. `act` never changes the state it is given: it returns a new one
// and the list of things that happened, which the screen plays back.
import { DIRECTIONS, around, cellAt, distance, linesBetween, step, within } from './hex.js';
import { ROSTER } from './roster.js';
import { START, TERRAIN } from './toolyard.js';

export const SAVE_VERSION = 1;
export const LIGHT_MAX = 6;
export const DREAM_COST = 5;
const PANIC_REACH = 2;
const COVER = 2;
const BARRICADES = 2;

export function createBattle(start = START) {
  const count = {};
  const units = start.map(([kind, col, row]) => {
    count[kind] = (count[kind] ?? 0) + 1;
    return { id: ROSTER[kind].side === 'fold' ? kind : `${kind}${count[kind]}`, kind, cell: cellAt(col, row), hp: ROSTER[kind].hp, moved: false, acted: false, out: false, braced: false };
  });
  return { version: SAVE_VERSION, round: 1, turn: 'fold', light: 2, dreamed: false, barricades: [], lantern: { carrier: 'tallow', cell: null }, units, over: null };
}

/* ---------- Asking about a state ---------- */

export const sheet = (unit) => ROSTER[unit.kind];
export const sideOf = (unit) => ROSTER[unit.kind].side;
export const find = (state, id) => state.units.find((u) => u.id === id);
export const active = (state, side) => state.units.filter((u) => !u.out && (!side || sideOf(u) === side));
export const unitAt = (state, cell) => state.units.find((u) => !u.out && u.cell === cell);

export function terrainAt(state, cell) {
  return state.barricades.includes(cell) ? 'barricade' : TERRAIN[cell];
}
const LOW = new Set(['bale', 'cart', 'trough', 'barricade']);
const standable = (state, cell) => !LOW.has(terrainAt(state, cell)) && terrainAt(state, cell) !== 'wall';
const isFree = (state, cell) => cell !== null && standable(state, cell) && !unitAt(state, cell);

/** Everywhere a unit could walk now: cell -> { cost, from }. Allies let each other through. */
export function reachable(state, unit, stride = sheet(unit).stride) {
  const found = new Map([[unit.cell, { cost: 0, from: null }]]);
  const open = [unit.cell];
  while (open.length) {
    open.sort((a, b) => found.get(a).cost - found.get(b).cost);
    const here = open.shift();
    for (const next of around(here)) {
      if (!standable(state, next)) continue;
      const other = unitAt(state, next);
      if (other && sideOf(other) !== sideOf(unit)) continue;
      const cost = found.get(here).cost + (terrainAt(state, next) === 'rough' && unit.kind !== 'nettle' ? 2 : 1);
      if (cost > stride || cost >= (found.get(next)?.cost ?? Infinity)) continue;
      found.set(next, { cost, from: here });
      open.push(next);
    }
  }
  return found;
}

export function movesFor(state, unit) {
  if (unit.moved || unit.acted || unit.out) return new Map();
  const found = reachable(state, unit);
  for (const cell of found.keys()) if (unitAt(state, cell)) found.delete(cell);
  return found;
}

function pathTo(state, unit, cell) {
  const found = reachable(state, unit);
  const path = [];
  for (let at = cell; at !== null; at = found.get(at).from) path.unshift(at);
  return path;
}

/** Whether a shot gets through, and whether the target has cover. The shooter takes the better line. */
export function sight(state, from, to) {
  const lines = linesBetween(from, to).filter((cells) => cells.every((c) => terrainAt(state, c) !== 'wall'));
  return {
    clear: lines.length > 0,
    cover: distance(from, to) > 1 && lines.every((cells) => cells.some((c) => LOW.has(terrainAt(state, c)) && distance(c, to) === 1)),
  };
}

export function canAttack(state, unit, target, from = unit.cell) {
  return !target.out && sideOf(target) !== sideOf(unit) && distance(from, target.cell) <= sheet(unit).reach && sight(state, from, target.cell).clear;
}

/** The exact damage, with each reason for it. */
export function damage(state, unit, target, { bonus = null } = {}) {
  const { power } = sheet(unit), { guard } = sheet(target);
  const parts = [['Power', power]];
  const add = (label, value) => { if (value) parts.push([label, value]); };
  if (unit.kind === 'quill' && !unit.moved) add('Steady', 1);
  if (sideOf(unit) === 'fold') {
    const beside = active(state, 'fold').filter((ally) => ally.id !== unit.id && distance(ally.cell, target.cell) === 1);
    add('Shoulder to Shoulder', Math.min(2, beside.length));
  }
  if (terrainAt(state, unit.cell) === 'step' && terrainAt(state, target.cell) !== 'step') add('High ground', 1);
  if (bonus) add(...bonus);
  if (sight(state, unit.cell, target.cell).cover) add('Cover', -COVER);
  add('Guard', -guard);
  if (target.braced) add('Lean on Me', -2);
  return { total: Math.max(1, parts.reduce((sum, [, v]) => sum + v, 0)), parts };
}

/** Humans who hold their ground when others run. */
export function steady(state, unit) {
  return unit.kind === 'foreman' || active(state, 'humans').some((u) => u.kind === 'foreman' && distance(u.cell, unit.cell) === 1);
}

/** Nettle's charge at a target: where she stops and where the target is shoved, or null. */
export function charge(state, unit, target) {
  for (const direction of DIRECTIONS) {
    const path = [unit.cell];
    for (let at = step(unit.cell, direction); at !== null && path.length <= 5; at = step(at, direction)) {
      if (at === target.cell) {
        const push = [at];
        let blocked = false;
        while (push.length < 3 && !blocked) {
          const next = step(push.at(-1), direction);
          if (isFree(state, next)) push.push(next); else blocked = true;
        }
        return { path, push, blocked };
      }
      if (!isFree(state, at)) break;
      path.push(at);
    }
  }
  return null;
}

/** What a hero's signature can be aimed at: a list of cells. Empty when it cannot be used. */
export function signatureCells(state, unit) {
  const { signature } = sheet(unit);
  if (!signature || unit.acted || unit.out || state.light < signature.cost) return [];
  if (signature.id === 'lean') return [unit.cell];
  if (signature.id === 'warm') return active(state, 'fold').filter((u) => distance(u.cell, unit.cell) <= 2 && u.hp < sheet(u).hp).map((u) => u.cell);
  if (signature.id === 'headlong') return active(state, 'humans').filter((u) => charge(state, unit, u)).map((u) => u.cell);
  return within(unit.cell, 3).filter((cell) => isFree(state, cell) && state.lantern.cell !== cell);
}

export const canDream = (state) => state.turn === 'fold' && !state.over && !state.dreamed && state.light >= DREAM_COST && Boolean(state.lantern.carrier);

/** Every cell a unit could hit next turn, for showing its threat. Friends in the way may move first. */
export function threat(state, unit) {
  const cells = new Set();
  for (const from of reachable(state, unit).keys()) for (const to of within(from, sheet(unit).reach)) if (standable(state, to) && sight(state, from, to).clear) cells.add(to);
  return cells;
}

/**
 * What could happen to a hero on the humans' next turn, for each of these cells they might stand on:
 * cell -> { count, down }. `count` is how many humans could hit them there, and `down` says
 * whether that is enough to bring them down. Cover is left out, so this errs on the safe side.
 */
export function danger(state, hero, cells) {
  const without = { ...state, units: state.units.filter((u) => u.id !== hero.id) };
  const guard = sheet(hero).guard + (hero.braced ? 2 : 0);
  const found = new Map(cells.map((cell) => [cell, { count: 0, hurt: 0 }]));
  for (const human of active(state, 'humans')) {
    const reach = threat(without, human);
    for (const [cell, sum] of found) if (reach.has(cell)) { sum.count++; sum.hurt += Math.max(1, sheet(human).power - guard); }
  }
  return new Map([...found].map(([cell, { count, hurt }]) => [cell, { count, down: hurt >= hero.hp }]));
}

/* ---------- Changing a state ---------- */

/**
 * Plays one action:
 *   { type: 'move', unit, to }          { type: 'attack', unit, target }
 *   { type: 'signature', unit, cell }   { type: 'wait', unit }
 *   { type: 'dream' }                   { type: 'end' }
 */
export function act(before, action) {
  const state = structuredClone(before);
  const events = [];
  const say = (type, more) => events.push({ type, ...more });
  const must = (ok, why) => { if (!ok) throw new Error(`${action.type}: ${why}`); };
  must(!state.over, 'the battle is over');

  const gainLight = (amount) => {
    const value = Math.min(LIGHT_MAX, state.light + amount);
    if (value !== state.light) { state.light = value; say('light', { value }); }
  };
  const spend = (cost) => { must(state.light >= cost, 'not enough Light'); state.light -= cost; say('light', { value: state.light }); };
  const pickUp = (unit) => {
    if (sideOf(unit) !== 'fold' || state.lantern.cell !== unit.cell) return;
    state.lantern = { carrier: unit.id, cell: null };
    say('lantern', { unit: unit.id });
  };

  /** Takes Nerve or Grit away from several units at once, then settles who runs and who panics. */
  const hurt = (hits, cause) => {
    const running = [];
    const lose = ({ unit, amount }, why) => {
      if (unit.out || unit.hp <= 0) return;
      unit.hp = Math.max(0, unit.hp - amount);
      say('hurt', { unit: unit.id, amount, hp: unit.hp, cause: why });
      if (unit.hp === 0) running.push(unit);
    };
    for (const hit of hits) lose(hit, cause);
    while (running.length) {
      const unit = running.shift();
      unit.out = true;
      if (sideOf(unit) === 'fold') {
        say('down', { unit: unit.id });
        if (state.lantern.carrier === unit.id) {
          state.lantern = { carrier: null, cell: unit.cell };
          say('lantern', { cell: unit.cell });
        }
        continue;
      }
      say('run', { unit: unit.id });
      gainLight(1);
      const shaken = active(state, 'humans').filter((u) => u.hp > 0 && distance(u.cell, unit.cell) <= PANIC_REACH);
      const holding = shaken.filter((u) => steady(state, u));
      if (shaken.length) say('panic', { from: unit.cell, holding: holding.map((u) => u.id) });
      for (const other of shaken) if (!holding.includes(other)) lose({ unit: other, amount: 1 }, 'panic');
    }
    if (!active(state, 'humans').length) state.over = 'won';
    else if (!active(state, 'fold').length) state.over = 'lost';
    if (state.over) say('over', { result: state.over });
  };

  const ready = () => {
    const unit = find(state, action.unit);
    must(unit && !unit.out && sideOf(unit) === state.turn, 'not this unit\'s turn');
    must(!unit.acted, 'already acted');
    return unit;
  };

  const plays = {
    move() {
      const unit = ready();
      must(movesFor(state, unit).has(action.to), 'cannot reach that hex');
      const path = pathTo(state, unit, action.to);
      unit.cell = action.to;
      unit.moved = true;
      say('move', { unit: unit.id, path });
      pickUp(unit);
    },
    attack() {
      const unit = ready(), target = find(state, action.target);
      must(target && canAttack(state, unit, target), 'cannot reach that target');
      const { total, parts } = damage(state, unit, target);
      unit.acted = true;
      say('strike', { unit: unit.id, target: target.id, amount: total, parts });
      hurt([{ unit: target, amount: total }], 'strike');
    },
    signature() {
      const unit = ready(), { signature } = sheet(unit);
      must(signature && signatureCells(state, unit).includes(action.cell), 'cannot be used there');
      spend(signature.cost);
      unit.acted = true;
      say('signature', { unit: unit.id, id: signature.id, cell: action.cell });
      if (signature.id === 'lean') {
        const braced = active(state, 'fold').filter((u) => distance(u.cell, unit.cell) <= 1);
        for (const u of braced) u.braced = true;
        say('brace', { units: braced.map((u) => u.id) });
      } else if (signature.id === 'warm') {
        heal(unitAt(state, action.cell), 4);
      } else if (signature.id === 'barricade') {
        state.barricades.push(action.cell);
        say('build', { cell: action.cell });
        if (state.barricades.length > BARRICADES) say('clear', { cell: state.barricades.shift() });
      } else {
        const target = unitAt(state, action.cell);
        const { path, push, blocked } = charge(state, unit, target);
        unit.cell = path.at(-1);
        if (path.length > 1) say('move', { unit: unit.id, path, rush: true });
        pickUp(unit);
        const { total, parts } = damage(state, unit, target, { bonus: blocked ? ['Nowhere to go', 2] : null });
        say('strike', { unit: unit.id, target: target.id, amount: total, parts, heavy: true });
        target.cell = push.at(-1);
        say('push', { unit: target.id, path: push, blocked });
        hurt([{ unit: target, amount: total }], 'strike');
      }
    },
    wait() {
      const unit = ready();
      unit.acted = true;
      say('wait', { unit: unit.id });
    },
    dream() {
      must(canDream(state), 'the skull is not ready');
      spend(DREAM_COST);
      state.dreamed = true;
      say('dream', { unit: state.lantern.carrier });
      for (const u of active(state, 'fold')) heal(u, 3);
      hurt(active(state, 'humans').map((unit) => ({ unit, amount: 2 })), 'dream');
    },
    end() {
      if (state.turn === 'fold') {
        state.turn = 'humans';
      } else {
        state.turn = 'fold';
        state.round++;
        for (const u of state.units) u.braced = false;
      }
      for (const u of state.units) u.moved = u.acted = false;
      say('turn', { side: state.turn, round: state.round });
      if (state.turn === 'fold' && state.lantern.carrier) gainLight(1 + (state.lantern.carrier === 'tallow' ? 1 : 0));
    },
  };
  function heal(unit, most) {
    const amount = Math.min(most, sheet(unit).hp - unit.hp);
    unit.hp += amount;
    if (amount) say('heal', { unit: unit.id, amount, hp: unit.hp });
  }

  must(plays[action.type], 'unknown action');
  plays[action.type]();
  return { state, events };
}

/** The best hex to attack a target from, for a hero who has not moved yet: most damage, then cover, then the shortest walk. */
export function approach(state, unit, target) {
  let best = null;
  for (const [cell, { cost }] of movesFor(state, unit)) {
    if (!canAttack(state, unit, target, cell)) continue;
    const there = act(state, { type: 'move', unit: unit.id, to: cell }).state;
    const me = find(there, unit.id);
    const exposed = active(there, 'humans').filter((h) => h.id !== target.id && canAttack(there, h, me)).length;
    const score = damage(there, me, target).total * 100 - exposed * 10 + distance(cell, target.cell) * 2 - cost;
    if (!best || score > best.score) best = { cell, score };
  }
  return best?.cell ?? null;
}
