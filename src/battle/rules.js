// The rules of battle, with no drawing and no dice. A state is plain data, so it can be
// saved, copied and undone. `act` never changes the state it is given: it returns a new one
// and the list of things that happened, which the screen plays back.
import { COLS, DIRECTIONS, around, cellAt, distance, linesBetween, setRows, step, within } from './hex.js';
import { batterDamage, bellDue, besideMachine, canBatter, canPull, driveLine, dropChains, endMachineRound, hookChain, isUnderMachine, nearestFree, pull, strain, toll } from './machine.js';
import { MISSIONS } from './missions.js';
import { ROSTER } from './roster.js';
import { active, find, sheet, sideOf, unitAt } from './units.js';

export { active, find, sheet, sideOf, unitAt };

export const SAVE_VERSION = 2;
export const LIGHT_MAX = 6;
export const DREAM_COST = 5;
const PANIC_REACH = 2;
export const DAWN_REACH = 3;
const COVER = 2;
const BARRICADES = 2;
const CURDLED = 2; // Stride lost by whoever Marrow's Curdle catches.

const muster = (kind, cell, number) => ({ id: ROSTER[kind].side === 'fold' ? kind : `${kind}${number}`, kind, cell, hp: ROSTER[kind].hp, moved: false, acted: false, out: false, braced: false });

/** Tallow carries the lantern if she came. In a mission with no Light, there is no lantern. */
const keeper = (units, light) => (light === null ? null : (units.find((u) => u.kind === 'tallow') ?? units.find((u) => sideOf(u) === 'fold'))?.id ?? null);

/** Sets up a mission from missions.js. `start` can place other units on its board. */
export function createBattle(id = 'tool-yard', start = MISSIONS[id].start) {
  const { terrain, waves = [], bell = null, goal = null, light = 2 } = MISSIONS[id];
  const count = {};
  const units = start.map(([kind, col, row]) => muster(kind, cellAt(col, row), count[kind] = (count[kind] ?? 0) + 1));
  const state = { version: SAVE_VERSION, mission: id, round: 1, turn: 'fold', light: light ?? 0, dreamed: false, terrain: [...terrain], barricades: [], waves, bell, machine: null, lantern: { carrier: keeper(units, light), cell: null }, units, goal: structuredClone(goal), over: null, why: null };
  useBoard(state);
  return state;
}

/** Makes the board the size this battle needs. Call it before asking about a state that was loaded. */
export const useBoard = (state) => setRows(state.terrain.length / COLS);

/* ---------- Asking about a state ---------- */

/** What makes a mission different from a plain fight. Every hook is optional: see missions.js. */
export const hooks = (state) => MISSIONS[state.mission].rules ?? {};
export const guardOf = (unit) => (unit.bare ? 0 : sheet(unit).guard);
export const strideOf = (state, unit) => Math.max(1, sheet(unit).stride - (hooks(state).burden?.(state, unit) ?? 0) - (unit.slow ? CURDLED : 0));

export function terrainAt(state, cell) {
  return isUnderMachine(state, cell) ? 'machine' : hooks(state).inTheWay?.(state).includes(cell) ? 'wagon' : state.barricades.includes(cell) ? 'barricade' : state.terrain[cell];
}
/** Things that block the way but not shots, and shelter whoever is behind them. People can shoot between the machine's legs. */
const LOW = new Set(['bale', 'cart', 'trough', 'barricade', 'machine', 'wagon']);
const CLOSED = new Set([...LOW, 'wall', 'dark', 'pit']);
const standable = (state, cell) => !CLOSED.has(terrainAt(state, cell));
const isFree = (state, cell) => cell !== null && standable(state, cell) && !unitAt(state, cell);

/** Everywhere a unit could walk now: cell -> { cost, from }. Allies let each other through. */
export function reachable(state, unit, stride = strideOf(state, unit)) {
  const found = new Map([[unit.cell, { cost: 0, from: null }]]);
  const open = [unit.cell];
  while (open.length) {
    open.sort((a, b) => found.get(a).cost - found.get(b).cost);
    const here = open.shift();
    for (const next of around(here)) {
      if (!standable(state, next)) continue;
      const other = unitAt(state, next);
      if (other && sideOf(other) !== sideOf(unit) && unit.kind !== 'pockets') continue;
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

/** Whether a shot gets through, and whether the target has cover. The shooter takes the better line. `lobs` goes over walls. */
export function sight(state, from, to, lobs = false) {
  const lines = linesBetween(from, to).filter((cells) => lobs || cells.every((c) => terrainAt(state, c) !== 'wall'));
  return {
    clear: lines.length > 0,
    cover: distance(from, to) > 1 && lines.every((cells) => cells.some((c) => LOW.has(terrainAt(state, c)) && distance(c, to) === 1)),
  };
}

/** Whether a unit could hit something on `to` from `from`. */
function canHit(state, unit, from, to) {
  const { reach, near = 1, lobs } = sheet(unit), far = distance(from, to);
  return far >= near && far <= reach && sight(state, from, to, lobs).clear;
}
export const canAttack = (state, unit, target, from = unit.cell) => !target.out && sideOf(target) !== sideOf(unit) && canHit(state, unit, from, target.cell);

/** The exact damage, with each reason for it. */
export function damage(state, unit, target, { bonus = null } = {}) {
  const { power } = sheet(unit), guard = guardOf(target);
  const parts = [['Power', power]];
  const add = (label, value) => { if (value) parts.push([label, value]); };
  if (unit.kind === 'quill' && !unit.moved) add('Steady', 1);
  if (sideOf(unit) === 'fold') {
    const beside = active(state, 'fold').filter((ally) => ally.id !== unit.id && distance(ally.cell, target.cell) === 1);
    add('Shoulder to Shoulder', Math.min(2, beside.length));
  }
  if (terrainAt(state, unit.cell) === 'step' && terrainAt(state, target.cell) !== 'step') add('High ground', 1);
  if (bonus) add(...bonus);
  const trench = sideOf(target) === 'fold' && terrainAt(state, target.cell) === 'trench' && distance(unit.cell, target.cell) > 1;
  if (trench) add('Trench', -COVER); else if (sight(state, unit.cell, target.cell, sheet(unit).lobs).cover) add('Cover', -COVER);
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
  if (signature.id === 'braces') return active(state, 'humans').filter((u) => canAttack(state, unit, u)).map((u) => u.cell);
  if (signature.id === 'dawn') return active(state, 'humans').some((u) => distance(u.cell, unit.cell) <= DAWN_REACH) ? [unit.cell] : [];
  if (signature.id === 'curdle') return within(unit.cell, sheet(unit).reach).filter((cell) => canHit(state, unit, unit.cell, cell) && terrainAt(state, cell) !== 'wall' && terrainAt(state, cell) !== 'dark' && curdled(state, cell).length);
  if (signature.id === 'headlong') return active(state, 'humans').filter((u) => charge(state, unit, u)).map((u) => u.cell);
  return within(unit.cell, 3).filter((cell) => isFree(state, cell) && state.lantern.cell !== cell);
}

/** Every human that Curdle would catch if it landed on this hex. */
const curdled = (state, cell) => active(state, 'humans').filter((u) => distance(u.cell, cell) <= 1);

/** The mission's own job this hero could do from where they stand: { name, small }, or null. Humans have chores instead. */
export const jobFor = (state, unit) => (unit.acted || unit.out ? null : hooks(state)[sideOf(unit) === 'fold' ? 'job' : 'chore']?.(state, unit) ?? null);

export const canDream = (state) => state.turn === 'fold' && !state.over && !state.dreamed && state.light >= DREAM_COST && Boolean(state.lantern.carrier);

/** Every cell a unit could hit next turn, for showing its threat. Friends in the way may move first. */
export function threat(state, unit) {
  const cells = new Set();
  for (const from of reachable(state, unit).keys()) for (const to of within(from, sheet(unit).reach)) if (standable(state, to) && (from === to || canHit(state, unit, from, to))) cells.add(to);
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
 *   { type: 'use', unit }               does the mission's own job, such as pulling a pin
 * and while the Thunderplough is up:
 *   { type: 'lever', lever, direction } { type: 'cut', unit, chain }
 *   { type: 'chain', unit }             { type: 'batter', unit }
 */
export function act(before, action) {
  useBoard(before);
  const state = structuredClone(before);
  const events = [];
  const say = (type, more) => events.push({ type, ...more });
  const must = (ok, why) => { if (!ok) throw new Error(`${action.type}: ${why}`); };
  must(!state.over, 'the battle is over');
  const own = hooks(state);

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
  const hurt = (hits, cause, by = null) => {
    const reach = PANIC_REACH + (by?.kind === 'clarion' ? 1 : 0);
    const running = [];
    const lose = ({ unit, amount }, why) => {
      if (unit.out || unit.hp <= 0) return;
      unit.hp = Math.max(own.unfallen && sideOf(unit) === 'fold' ? 1 : 0, unit.hp - amount);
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
      own.gone?.(state, unit, tell);
      if (sheet(unit).hollow) { say('heap', { unit: unit.id }); continue; }
      say('run', { unit: unit.id });
      dropChains(state, [unit.id], say);
      gainLight(1);
      const shaken = active(state, 'humans').filter((u) => u.hp > 0 && !sheet(u).hollow && distance(u.cell, unit.cell) <= reach);
      const holding = shaken.filter((u) => steady(state, u));
      if (shaken.length) say('panic', { from: unit.cell, reach, holding: holding.map((u) => u.id) });
      for (const other of shaken) if (!holding.includes(other)) lose({ unit: other, amount: 1 }, 'panic');
    }
    if (state.over) return;
    if (!own.settle && !active(state, 'humans').length && !state.waves.length) end('won');
    else if (!active(state, 'fold').length) {
      if (state.bell && !state.machine) { toll(state, tell); newRound(); } else end('lost');
    }
  };
  const end = (result, why = null) => { state.over = result; state.why = why; say('over', { result }); };
  /** Everyone still here on the human side goes home, with no Panic and no Light. */
  const leave = () => { for (const unit of active(state, 'humans')) { unit.out = true; say('run', { unit: unit.id }); } };
  const tell = { say, hurt, heal, end, join, clear, leave };
  /** Someone new steps onto the board, on this hex or the nearest free one. */
  function join(kind, cell, { ready: fresh = true } = {}) {
    const human = ROSTER[kind].side === 'humans';
    const unit = muster(kind, nearestFree(state, cell, new Set(own.inTheWay?.(state))), human ? state.units.filter((u) => u.kind === kind).length + 1 : 1);
    unit.acted = !fresh;
    state.units.push(unit);
    return unit;
  }

  /** Makes room on a hex: whoever or whatever is there goes to the nearest free one. */
  function clear(cell) {
    const avoid = new Set([cell, ...(own.inTheWay?.(state) ?? [])]), someone = unitAt(state, cell);
    if (someone) {
      someone.cell = nearestFree(state, cell, avoid);
      say('move', { unit: someone.id, path: [cell, someone.cell] });
    }
    if (state.lantern.cell === cell) { state.lantern.cell = nearestFree(state, cell, avoid); say('lantern', { cell: state.lantern.cell }); }
    if (state.barricades.includes(cell)) { state.barricades = state.barricades.filter((c) => c !== cell); say('clear', { cell }); }
  }

  /** Brings on the wave that is due. Whoever arrives has to wait until next round to act. */
  const arrivals = () => {
    for (const wave of state.waves.filter((w) => w.round <= state.round)) {
      const units = wave.units.map(([kind, col, row]) => {
        return join(kind, cellAt(col, row), { ready: false }).id;
      });
      say('wave', { units });
    }
    state.waves = state.waves.filter((w) => w.round > state.round);
  };
  const newRound = () => {
    state.turn = 'fold';
    state.round++;
    for (const u of state.units) { u.braced = u.moved = u.acted = false; delete u.slow; }
    say('turn', { side: 'fold', round: state.round });
    if (state.lantern.carrier) gainLight(1 + (state.lantern.carrier === 'tallow' ? 1 : 0));
    own.newRound?.(state, tell);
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
      own.moved?.(state, unit, tell);
    },
    attack() {
      const unit = ready(), target = find(state, action.target);
      must(target && canAttack(state, unit, target), 'cannot reach that target');
      const { total, parts } = damage(state, unit, target);
      unit.acted = true;
      say('strike', { unit: unit.id, target: target.id, amount: total, parts });
      hurt([{ unit: target, amount: total }], 'strike', unit);
    },
    use() {
      const unit = ready();
      must(jobFor(state, unit) && !jobFor(state, unit).off, 'nothing to do from here');
      unit.acted = true;
      own.work(state, unit, tell);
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
      } else if (signature.id === 'braces') {
        const target = unitAt(state, action.cell), { total, parts } = damage(state, unit, target);
        say('strike', { unit: unit.id, target: target.id, amount: total, parts });
        target.bare = state.round + 1;
        say('bare', { unit: target.id });
        hurt([{ unit: target, amount: total }], 'strike', unit);
      } else if (signature.id === 'dawn') {
        const lit = active(state, 'humans').filter((u) => distance(u.cell, unit.cell) <= DAWN_REACH);
        say('dawn', { unit: unit.id, units: lit.map((u) => u.id) });
        hurt(lit.map((u) => ({ unit: u, amount: 2 })), 'dawn', unit);
      } else if (signature.id === 'curdle') {
        const caught = curdled(state, action.cell), hits = caught.map((u) => ({ unit: u, amount: damage(state, unit, u).total }));
        say('curdle', { unit: unit.id, cell: action.cell, units: caught.map((u) => u.id) });
        for (const u of caught) u.slow = true;
        hurt(hits, 'strike', unit);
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
        hurt([{ unit: target, amount: total }], 'strike', unit);
        own.moved?.(state, unit, tell);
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
      hurt(active(state, 'humans').map((unit) => ({ unit, amount: 1 })), 'dream');
    },
    end() {
      if (state.turn === 'fold') {
        state.turn = 'humans';
        for (const u of state.units) {
          u.moved = u.acted = false;
          if (u.bare <= state.round) delete u.bare;
        }
        say('turn', { side: 'humans', round: state.round });
        arrivals();
        own.humansTurn?.(state, tell);
        return;
      }
      if (state.machine) endMachineRound(state, tell);
      own.roundOver?.(state, tell);
      if (state.over) return;
      if (bellDue(state)) toll(state, tell);
      newRound();
    },
    lever() {
      must(canPull(state, action.lever), 'cannot be pulled now');
      must(action.lever !== 'drive' || driveLine(state, action.direction).length > 1, 'no room that way');
      pull(state, action, tell);
    },
    cut() {
      const unit = ready();
      must(sideOf(unit) === 'fold' && besideMachine(state, unit.cell) && state.machine.chains.includes(action.chain), 'no chain in reach');
      unit.acted = true;
      say('cut', { unit: unit.id });
      dropChains(state, [action.chain], say);
    },
    chain() {
      const unit = ready();
      must(sideOf(unit) === 'humans' && besideMachine(state, unit.cell) && !state.machine.chains.includes(unit.id), 'cannot hook a chain');
      unit.acted = true;
      hookChain(state, unit, tell);
    },
    batter() {
      const unit = ready();
      must(state.machine && sideOf(unit) === 'humans' && canBatter(state, unit), 'cannot reach the machine');
      unit.acted = true;
      strain(state, batterDamage(state, unit), 'strike', tell, unit.id);
    },
  };
  function heal(unit, most) {
    const amount = Math.min(most, sheet(unit).hp - unit.hp);
    unit.hp += amount;
    if (amount) say('heal', { unit: unit.id, amount, hp: unit.hp });
  }

  must(plays[action.type], 'unknown action');
  plays[action.type]();
  if (!state.over) own.settle?.(state, tell);
  return { state, events };
}

/** The nearest hex beside the machine that a hero can walk to and cut a chain from, or null. */
export function approachMachine(state, unit) {
  if (unit.acted || !state.machine?.chains.length) return null;
  const ways = [[unit.cell, { cost: 0 }], ...movesFor(state, unit)].filter(([cell]) => besideMachine(state, cell));
  const risk = (cell) => active(state, 'humans').filter((h) => distance(h.cell, cell) === 1).length;
  return ways.sort((a, b) => a[1].cost - b[1].cost || risk(a[0]) - risk(b[0]))[0]?.[0] ?? null;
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
