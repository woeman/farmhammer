// The rules of battle, with no drawing and no dice. A state is plain data, so it can be
// saved, copied and undone. `act` never changes the state it is given: it returns a new one
// and the list of things that happened, which the screen plays back.
import { COLS, DIRECTIONS, around, cellAt, distance, linesBetween, setRows, step, within } from './hex.js';
import { BLAST, canSmash, chargeCells, chargeNear, detonate, hitProp, inBlast, overtime, propAt, setOut, smashCause } from './company.js';
import { batterDamage, bellDue, besideMachine, canBatter, canPull, canRing, driveLine, dropChains, endMachineRound, hookChain, isUnderMachine, nearestFree, pull, strain, toll } from './machine.js';
import { MISSIONS } from './missions.js';
import { canHand, firstBearer, passTo } from './lamp.js';
import { ROSTER } from './roster.js';
import { active, find, sheet, sideOf, unitAt } from './units.js';
import { fitsFrom } from './grafts.js';

export { active, find, sheet, sideOf, unitAt };
export { bearer, canHand, hasLamp, handsFor, lampSpent } from './lamp.js';
export { BLAST, PROPS, blastCells, canSmash, chargeNear, inBlast, propAt, standing } from './company.js';

export const SAVE_VERSION = 3;
export const LIGHT_MAX = 6;
export const DREAM_COST = 5;
export const SEASONED = 12; // With this many grafts found, the squad meets a mission's reserves too. One campaign alone gives fewer.
export const STORE = 4; // What the farm's store gives when it is opened.
const HITCH = 2;
const PANIC_REACH = 2;
const DAWN_REACH = 3;
const WARMTH = 4; // Grit that Warm Light gives back.
const COVER = 2;
const BARRICADES = 2;
const CURDLED = 2; // Stride lost by whoever Marrow's Curdle catches.
const NOTE_REACH = 5; // How far Clarion's One Long Note carries.
const FUMBLE = 2; // Power lost by someone holding his trousers up.

function muster(kind, cell, number, worn = null, own = null) {
  const fit = own ? { ...worn, ...own } : worn;
  const unit = { id: ROSTER[kind].side === 'fold' ? kind : `${kind}${number}`, kind, cell, hp: 0, moved: false, acted: false, out: false, braced: false, ...(fit && { fit }) };
  unit.hp = sheet(unit).hp;
  return unit;
}

/** What the farm brings to a battle when nobody says: a middling campaign 2. */
const FARM = { plan: 'share', stone: 2, beams: 4, legs: 2, grafts: [], tempers: {} };

/** How a battle's Light begins: { light, lightMost, store }. A mission's `light` can be a number, { start, most }, or { plan, lamps, share, store, gives }. */
function startLight(light, farm) {
  if (light === null) return { light: 0, lightMost: LIGHT_MAX, store: null };
  if (typeof light === 'number') return { light, lightMost: LIGHT_MAX, store: null };
  const { start, most = LIGHT_MAX, plan, lamps, share = 4, store = 2, gives = STORE } = light;
  if (!plan) return { light: start, lightMost: most, store: null };
  return { light: Math.min(most, (farm.plan === 'store' ? store : share) + (lamps ? farm.legs : 0)), lightMost: most, store: farm.plan === 'store' ? 'full' : null, gives };
}

/** Tallow carries the lantern if she came. In a mission with no Light, or without the skull, there is no lantern. */
const keeper = (units, light, skull) => (light === null || !skull ? null : (units.find((u) => u.kind === 'tallow') ?? units.find((u) => sideOf(u) === 'fold'))?.id ?? null);

/**
 * Sets up a mission from missions.js. `start` can place other units on its board.
 * `farm` is what earlier missions left: { plan: 'share' | 'store' | null, stone, beams, legs, grafts, tempers }.
 */
export function createBattle(id = 'tool-yard', start = MISSIONS[id].start, farm = null) {
  const { terrain, waves = [], reserves = [], bell = null, goal = null, light = 2, skull = true, lamp, props = [], worn = {}, rules } = MISSIONS[id];
  farm = { ...FARM, ...farm };
  const suit = (part) => (typeof part === 'function' ? part(farm) : part); // Some parts of a mission depend on what the farm has.
  const fits = fitsFrom(farm.grafts, worn, farm.tempers);
  const count = {};
  const units = start.map(([kind, col, row, own]) => muster(kind, cellAt(col, row), count[kind] = (count[kind] ?? 0) + 1, fits[kind], own));
  const state = { version: SAVE_VERSION, mission: id, round: 1, turn: 'fold', ...startLight(light, farm), farm, dreamed: false, terrain: [...terrain], barricades: [], props: setOut(suit(props), cellAt), charges: [], waves: farm.grafts.length >= SEASONED ? [...waves, ...reserves] : waves, bell: suit(bell), machine: null, lantern: lamp === undefined ? { carrier: keeper(units, light, skull), cell: null } : firstBearer(units, lamp), units, goal: structuredClone(goal), over: null, why: null };
  useBoard(state);
  // Some battles have already begun when the player arrives, so the mission has the first word.
  if (rules?.setUp) opening(state, rules);
  return state;
}

/** Makes the board the size this battle needs. Call it before asking about a state that was loaded. */
export const useBoard = (state) => setRows(state.terrain.length / COLS);

/* ---------- Asking about a state ---------- */

/** What makes a mission different from a plain fight. Every hook is optional: see missions.js. */
export const hooks = (state) => MISSIONS[state.mission].rules ?? {};
/** Whether the player has Light to look after yet. */
export const showsLight = (state) => MISSIONS[state.mission].light !== null && !hooks(state).dark?.(state);
const dawnReach = (unit) => (sheet(unit).carries ?? DAWN_REACH) + (sheet(unit).note ? NOTE_REACH - DAWN_REACH : 0);
const dazzled = (state, unit) => active(state, 'humans').filter((u) => !sheet(u).machine && distance(u.cell, unit.cell) <= dawnReach(unit));
/** Enemies who can be frightened, on the hexes around this one. */
const beside = (state, cell) => active(state, 'humans').filter((u) => !sheet(u).machine && distance(u.cell, cell) === 1);
/** Power, less whatever keeps their hands busy. */
const powerOf = (unit) => Math.max(0, sheet(unit).power - (unit.fumbles ? FUMBLE : 0));
export const guardOf = (unit) => (unit.bare ? 0 : sheet(unit).guard);
export const strideOf = (state, unit) => (unit.stuck ? 0 : Math.max(1, sheet(unit).stride - (unit.hitched ? HITCH : 0) - (unit.slow ? CURDLED : 0) - (hooks(state).burden?.(state, unit) ?? 0)));

export function terrainAt(state, cell) {
  return isUnderMachine(state, cell) ? 'machine' : hooks(state).inTheWay?.(state).includes(cell) ? 'wagon' : state.barricades.includes(cell) ? 'barricade' : propAt(state, cell) ? 'prop' : state.terrain[cell];
}
/** Things that block the way but not shots, and shelter whoever is behind them. People can shoot between the machine's legs. */
const LOW = new Set(['bale', 'cart', 'trough', 'barricade', 'machine', 'wagon', 'prop']);
const CLOSED = new Set([...LOW, 'wall', 'dark', 'pit']);
const standable = (state, cell) => !CLOSED.has(terrainAt(state, cell));
const isFree = (state, cell) => cell !== null && standable(state, cell) && !unitAt(state, cell);

/** Everywhere a unit could walk now: cell -> { cost, from }. Allies let each other through. */
export function reachable(state, unit, stride = strideOf(state, unit)) {
  const found = new Map([[unit.cell, { cost: 0, from: null }]]);
  if (hooks(state).rooted?.(state, unit)) return found;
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

/** Whether this battle has Old Major's lantern in it at all. */
export const hasSkull = (state) => MISSIONS[state.mission].skull !== false;

export function movesFor(state, unit) {
  if (unit.moved || unit.acted || unit.out) return new Map();
  const found = reachable(state, unit);
  for (const cell of found.keys()) if (unitAt(state, cell)) found.delete(cell);
  return found;
}

/** The way someone would walk to a hex they can reach. Where floors creak, a hero takes the quietest way that is short enough. */
export function pathTo(state, unit, cell) {
  const { creaks } = hooks(state);
  if (creaks && sideOf(unit) === 'fold') return quietPath(state, unit, cell, creaks);
  const found = reachable(state, unit);
  const path = [];
  for (let at = cell; at !== null; at = found.get(at).from) path.unshift(at);
  return path;
}

function quietPath(state, unit, cell, creaks) {
  const found = reachable(state, unit), start = { cell: unit.cell, cost: 0, noise: 0, from: null };
  const stride = strideOf(state, unit), best = new Map(), open = [start];
  while (open.length) {
    open.sort((a, b) => a.noise - b.noise || a.cost - b.cost);
    const here = open.shift();
    if (here.cell === cell) {
      const path = [];
      for (let at = here; at; at = at.from) path.unshift(at.cell);
      return path;
    }
    if ((best.get(here.cell) ?? Infinity) <= here.cost) continue; // A quieter way was at least as short.
    best.set(here.cell, here.cost);
    for (const next of around(here.cell)) {
      const cost = here.cost + (terrainAt(state, next) === 'rough' && unit.kind !== 'nettle' ? 2 : 1);
      if (found.has(next) && cost <= stride) open.push({ cell: next, cost, noise: here.noise + (creaks(state, next) ? 1 : 0), from: here });
    }
  }
  throw new Error('no way there');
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
export const canAttack = (state, unit, target, from = unit.cell) => !sheet(unit).lays && !target.out && sideOf(target) !== sideOf(unit) && canHit(state, unit, from, target.cell);

/** The exact damage, with each reason for it. */
export function damage(state, unit, target, { bonus = null } = {}) {
  const { power } = sheet(unit), guard = guardOf(target);
  const parts = [['Power', power]];
  const add = (label, value) => { if (value) parts.push([label, value]); };
  if (unit.kind === 'quill' && !unit.moved) add('Steady', 1);
  if (sideOf(unit) === 'fold') {
    // Someone made to doubt neither gives nor gets it.
    const beside = unit.doubt ? [] : active(state, 'fold').filter((ally) => ally.id !== unit.id && !ally.doubt && distance(ally.cell, target.cell) === 1);
    add('Shoulder to Shoulder', Math.min(2, beside.length));
  }
  if (terrainAt(state, unit.cell) === 'step' && terrainAt(state, target.cell) !== 'step') add('High ground', 1);
  if (sideOf(unit) === 'humans' && target.marked) add('Marked', 1);
  if (unit.fumbles) add('One hand busy', -FUMBLE);
  if (bonus) add(...bonus);
  const trench = sideOf(target) === 'fold' && terrainAt(state, target.cell) === 'trench' && distance(unit.cell, target.cell) > 1;
  if (trench) add('Trench', -COVER); else if (!sheet(unit).sharp && sight(state, unit.cell, target.cell, sheet(unit).lobs).cover) add('Cover', -COVER);
  add('Guard', -guard);
  add('Kindled Heart', Math.min(guard, sheet(unit).pries ?? 0));
  if (target.braced) add('Lean on Me', -2);
  if (distance(unit.cell, target.cell) > 1) add('Cellar Ear', -(sheet(target).hears ?? 0));
  if (sheet(target).blinkers && !target.struck) add('Blinkers', -2);
  return { total: Math.max(1, parts.reduce((sum, [, v]) => sum + v, 0)), parts };
}

/** Foremen and Trustees keep whoever is beside them in line. */
const inCharge = (unit) => unit.kind === 'foreman' || Boolean(sheet(unit).orders);
/** Those who hold their ground when others run or wake. */
export function steady(state, unit) {
  return inCharge(unit) || Boolean(sheet(unit).unmoved) || active(state, 'humans').some((u) => inCharge(u) && distance(u.cell, unit.cell) === 1);
}

/** Nettle's charge at a target: where she stops, where the target is shoved and which enemy that knocks into, or null. */
export function charge(state, unit, target) {
  for (const direction of DIRECTIONS) {
    const path = [unit.cell];
    for (let at = step(unit.cell, direction); at !== null && path.length <= 5; at = step(at, direction)) {
      if (at === target.cell) {
        const push = [at], moves = !sheet(target).machine && !sheet(target).yoked;
        let blocked = false;
        while (push.length <= (sheet(unit).shove ?? 2) && !blocked) {
          const next = step(push.at(-1), direction);
          if (isFree(state, next) && moves) push.push(next); else blocked = true;
        }
        // Whoever the target is knocked into, for a hero who plays skittles.
        const past = blocked && moves ? step(push.at(-1), direction) : null, into = past === null ? null : unitAt(state, past);
        return { path, push, blocked, into: into && sideOf(into) === 'humans' ? into : null };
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
  if (signature.id === 'warm') return active(state, 'fold').filter((u) => distance(u.cell, unit.cell) <= (sheet(unit).warmth ?? 2) && (u.hp < sheet(u).hp || (sheet(unit).glares && beside(state, u.cell).length))).map((u) => u.cell);
  if (signature.id === 'braces') return active(state, 'humans').filter((u) => canAttack(state, unit, u)).map((u) => u.cell);
  if (signature.id === 'dawn') {
    const lit = dazzled(state, unit);
    if (sheet(unit).note) return lit.map((u) => u.cell);
    return lit.length ? [unit.cell] : [];
  }
  if (signature.id === 'curdle') return within(unit.cell, sheet(unit).reach).filter((cell) => canHit(state, unit, unit.cell, cell) && terrainAt(state, cell) !== 'wall' && terrainAt(state, cell) !== 'dark' && curdled(state, cell).length);
  if (signature.id === 'headlong') return active(state, 'humans').filter((u) => charge(state, unit, u)).map((u) => u.cell);
  return within(unit.cell, 3).filter((cell) => isFree(state, cell) && state.lantern.cell !== cell);
}

/** The jobs this unit could do from where they stand, besides fighting: [{ id, name, small, off }]. A mission's own may be one, a list or null. Humans have chores instead. */
export function jobsFor(state, unit) {
  if (unit.acted || unit.out) return [];
  if (sideOf(unit) !== 'fold') return [hooks(state).chore?.(state, unit)].flat().filter(Boolean);
  const fuse = chargeNear(state, unit.cell);
  return [fuse && { id: 'fuse', name: 'Pull the fuse', small: 'Puts it out' }, ...[hooks(state).job?.(state, unit)].flat()].filter(Boolean);
}
export const jobFor = (state, unit) => jobsFor(state, unit)[0] ?? null;

/** Whether the farm's store of Light can be opened now. */
export const canOpenStore = (state) => state.turn === 'fold' && !state.over && state.store === 'full';

/** Where a blaster could set a charge down from `from`. */
export const layCells = (state, unit, from = unit.cell) => (sheet(unit).lays ? chargeCells(state, from, (c) => standable(state, c), unit.id) : []);

/** Where Quill's second barricade goes: beside the first, no nearer to her, and as near the enemy as it can be. Null when there is no room. */
function fenceCell(state, unit, cell) {
  const foes = active(state, 'humans'), near = (c) => Math.min(...foes.map((u) => distance(u.cell, c)));
  const free = around(cell).filter((c) => isFree(state, c) && state.lantern.cell !== c && distance(c, unit.cell) >= distance(cell, unit.cell));
  return free.sort((a, b) => distance(a, unit.cell) - distance(b, unit.cell) || near(a) - near(b))[0] ?? null;
}

/** Every human that Curdle would catch if it landed on this hex. */
const curdled = (state, cell) => active(state, 'humans').filter((u) => distance(u.cell, cell) <= 1);

export const canDream = (state) => hasSkull(state) && state.turn === 'fold' && !state.over && !state.dreamed && state.light >= DREAM_COST && Boolean(state.lantern.carrier);

/** Every cell a unit could hit next turn, for showing its threat. Friends in the way may move first. */
export function threat(state, unit) {
  const cells = new Set();
  if (sheet(unit).lays) return cells; // His charges give a round's warning.
  for (const from of reachable(state, unit).keys()) for (const to of within(from, sheet(unit).reach)) if (standable(state, to) && (from === to || canHit(state, unit, from, to))) cells.add(to);
  return cells;
}

/**
 * What could happen to a hero on the humans' next turn, for each of these cells they might stand on:
 * cell -> { count, down, blast }. `count` is how many humans could hit them there, `blast` whether a
 * charge goes off beside it or the mission is about to land something there, and `down` says
 * whether that is enough to bring them down. Cover is left out, so this errs on the safe side.
 */
export function danger(state, hero, cells) {
  const without = { ...state, units: state.units.filter((u) => u.id !== hero.id) };
  const guard = sheet(hero).guard + (hero.braced ? 2 : 0);
  const found = new Map(cells.map((cell) => [cell, { count: 0, hurt: 0, marks: 0 }]));
  for (const human of active(state, 'humans')) {
    const reach = threat(without, human);
    for (const [cell, sum] of found) if (reach.has(cell)) { sum.count++; if (sheet(human).marks) sum.marks++; sum.hurt += Math.max(1, powerOf(human) - guard); }
  }
  return new Map([...found].map(([cell, { count, hurt, marks }]) => {
    const blast = inBlast(state, cell), due = hooks(state).blast?.(state, cell) ?? 0, marked = marks || hero.marked ? count - (hero.marked ? 0 : 1) : 0;
    return [cell, { count, ...((blast || due > 0) && { blast: true }), down: hurt + marked + (blast ? BLAST : 0) + due >= hero.hp }];
  }));
}

/* ---------- Changing a state ---------- */

/**
 * Plays one action:
 *   { type: 'move', unit, to }          { type: 'attack', unit, target }
 *   { type: 'signature', unit, cell }   { type: 'wait', unit }
 *   { type: 'dream' }                   { type: 'end' }
 *   { type: 'use', unit, job }          does a job from jobsFor, such as pulling a pin. Without `job`, the first
 *   { type: 'store' }                   opens the farm's store of Light
 *   { type: 'hand', to }                the hero with Damson's lamp hands it to the ally next to them. See lamp.js
 * for the Company:
 *   { type: 'lay', unit, cell }         { type: 'smash', unit, prop }
 *   { type: 'meddle', unit }            does whatever the mission lets its humans do, such as throwing a beam off
 * and while the Thunderplough is up:
 *   { type: 'lever', lever, direction } { type: 'cut', unit, chain }
 *   { type: 'chain', unit }             { type: 'batter', unit }
 * and where the squad has the bell rope:
 *   { type: 'ring' }
 * and where a battle is only lessons:
 *   { type: 'skip' }
 */
export function act(before, action) {
  return change(before, action.type, (plays) => plays[action.type](), action);
}
/** Lets a mission arrange its first moments. Nobody has seen anything yet, so what happened is not kept. */
function opening(state, rules) {
  Object.assign(state, change(state, 'opening', (_, tell, next) => rules.setUp(next, tell)).state);
}

function change(before, name, doing, action = { type: name }) {
  useBoard(before);
  const state = structuredClone(before);
  const events = [];
  const say = (type, more) => events.push({ type, ...more });
  const must = (ok, why) => { if (!ok) throw new Error(`${action.type}: ${why}`); };
  must(!state.over, 'the battle is over');
  const own = hooks(state);

  const gainLight = (amount) => {
    const value = Math.max(state.light, Math.min(state.lightMost, state.light + amount)); // The store can fill it past the brim.
    if (value !== state.light) { state.light = value; say('light', { value }); }
  };
  const spend = (cost) => { must(state.light >= cost, 'not enough Light'); state.light -= cost; say('light', { value: state.light }); };
  const pickUp = (unit) => {
    if (sideOf(unit) !== 'fold' || state.lantern.cell !== unit.cell) return;
    takeLantern(unit);
    say('lantern', { unit: unit.id });
  };
  /** Damson's lamp warms everyone the first time they hold it. The skull never did. */
  const takeLantern = (unit) => { if (passTo(state, unit.id)) gainLight(1); };

  /** Takes Nerve or Grit away from several units at once, then settles who runs and who panics. */
  const hurt = (hits, cause, by = null) => {
    const reach = PANIC_REACH + (by?.kind === 'clarion' ? 1 : 0);
    const running = [];
    const lose = ({ unit, amount }, why) => {
      if (unit.out || unit.hp <= 0) return;
      unit.hp = Math.max(own.unfallen && sideOf(unit) === 'fold' ? 1 : 0, unit.hp - amount);
      say('hurt', { unit: unit.id, amount, hp: unit.hp, cause: why });
      // Two who share one Nerve lose it together.
      const partner = sheet(unit).shares && active(state).find((u) => u.id !== unit.id && sheet(u).shares === sheet(unit).shares);
      if (partner) { partner.hp = unit.hp; say('shared', { unit: partner.id, hp: unit.hp }); }
      for (const spent of [unit, partner]) if (spent && spent.hp === 0) running.push(spent);
    };
    for (const hit of hits) lose(hit, cause);
    while (running.length) {
      const unit = running.shift();
      unit.out = true;
      if (sideOf(unit) === 'fold') {
        say('down', { unit: unit.id });
        if (state.lantern.carrier === unit.id) {
          Object.assign(state.lantern, { carrier: null, cell: unit.cell });
          say('lantern', { cell: unit.cell });
        }
        continue;
      }
      own.gone?.(state, unit, tell);
      if (sheet(unit).hollow) { say('heap', { unit: unit.id }); continue; }
      // An animal whose graft lets go wakes up and walks home. Anyone else runs.
      const waking = Boolean(sheet(unit).wintered);
      say(waking ? 'wake' : 'run', { unit: unit.id });
      dropChains(state, [unit.id], say);
      const eye = active(state, 'fold').find((u) => sheet(u).lamplighter && !u.lit && distance(u.cell, unit.cell) === 1);
      if (eye) eye.lit = true;
      gainLight(eye ? 2 : 1);
      const shaken = active(state, 'humans').filter((u) => u.hp > 0 && !sheet(u).hollow && !sheet(u).machine && distance(u.cell, unit.cell) <= reach);
      const holding = shaken.filter((u) => steady(state, u));
      if (shaken.length) say('panic', { from: unit.cell, reach, holding: holding.map((u) => u.id), ...(waking && { waking }) });
      for (const other of shaken) if (!holding.includes(other)) lose({ unit: other, amount: 1 }, 'panic');
    }
    if (state.over) return;
    if (by && sideOf(by) === 'fold' && state.turn === 'fold') for (const { unit } of hits) if (sideOf(unit) === 'humans' && !unit.out) own.withstood?.(state, unit, tell);
    if (!own.settle && !active(state, 'humans').length && !state.waves.length) end('won');
    else if (!active(state, 'fold').length) {
      if (state.bell && !state.machine) wake(); else end('lost');
    }
  };
  const end = (result, why = null) => { state.over = result; state.why = why; say('over', { result }); };
  /** Everyone still here on the human side goes home, with no Panic and no Light. */
  const leave = () => { for (const unit of active(state, 'humans')) { unit.out = true; say(sheet(unit).wintered ? 'wake' : 'run', { unit: unit.id }); } };
  /** The bell tolls by itself. In the humans' turn that cuts them short, and the squad goes next. */
  const wake = () => {
    toll(state, tell);
    own.woken?.(state, tell);
    if (state.turn === 'humans') newRound();
  };
  const broke = (s, prop) => own.propBroke?.(s, prop, tell), holds = (s, prop) => own.propHolds?.(s, prop, tell) ?? false;
  const tell = { say, hurt, heal, end, join, clear, leave, wake, arrivals: () => arrivals(), strikeProp: (prop, cause) => hitProp(state, prop, cause, { say }, broke, holds) };
  /** Someone new steps onto the board, on this hex or the nearest free one. */
  function join(kind, cell, { ready: fresh = true } = {}) {
    const human = ROSTER[kind].side === 'humans';
    const unit = muster(kind, nearestFree(state, cell, new Set(own.inTheWay?.(state))), human ? state.units.filter((u) => u.kind === kind).length + 1 : 1, human ? null : fitsFrom(state.farm?.grafts, MISSIONS[state.mission].worn, state.farm?.tempers)[kind]);
    unit.acted = !fresh;
    state.units.push(unit);
    return unit;
  }

  /** A ram's blow moves whoever it lands on straight back, if there is room. Nobody moves Boxer. */
  function butt(ram, hero) {
    if (hero.kind === 'boxer') return;
    const direction = DIRECTIONS.find((d) => step(ram.cell, d) === hero.cell), to = direction === undefined ? null : step(hero.cell, direction);
    if (!isFree(state, to)) return;
    const path = [hero.cell, to];
    hero.cell = to;
    say('push', { unit: hero.id, path, blocked: false });
    pickUp(hero);
  }

  /** Throws everyone around the middle of a Curdle outwards. Whoever could be moved but has no room is hit harder. */
  function splash(middle, caught, hits) {
    const thrown = [];
    for (const hit of hits) {
      const { unit } = hit, direction = DIRECTIONS.find((d) => step(middle, d) === unit.cell);
      if (direction === undefined || sheet(unit).machine || sheet(unit).yoked) continue;
      const to = step(unit.cell, direction), room = isFree(state, to);
      thrown.push({ unit: unit.id, path: room ? [unit.cell, to] : [unit.cell], blocked: !room });
      if (room) unit.cell = to; else hit.amount++;
    }
    if (thrown.length) say('splash', { cell: middle, thrown });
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
    for (const u of state.units) {
      u.braced = u.moved = u.acted = false;
      delete u.pushesBack; delete u.stuck; delete u.fumbles;
      delete u.marked; delete u.struck; delete u.slow; delete u.lit;
    }
    say('turn', { side: 'fold', round: state.round });
    if (state.lantern.carrier) gainLight(1 + (state.lantern.carrier === 'tallow' ? 1 : 0)); else if (!hasSkull(state) && MISSIONS[state.mission].light !== null) gainLight(1);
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
      own.moved?.(state, unit, tell, path);
    },
    attack() {
      const unit = ready(), target = find(state, action.target);
      must(target && canAttack(state, unit, target), 'cannot reach that target');
      const { total, parts } = damage(state, unit, target), close = distance(unit.cell, target.cell) === 1;
      unit.acted = true;
      say('strike', { unit: unit.id, target: target.id, amount: total, parts });
      hurt([{ unit: target, amount: total }], 'strike', unit);
      if (target.out || sideOf(target) !== 'fold' || state.turn === 'fold') return;
      target.struck = true;
      if (sheet(unit).marks && !target.marked) { target.marked = true; say('mark', { unit: target.id, by: unit.id }); }
      if (sheet(unit).hitches && !target.hitched) { target.hitched = true; say('hitch', { unit: target.id, by: unit.id }); }
      if (sheet(unit).doubts && !target.doubt) { target.doubt = true; say('doubt', { unit: target.id, by: unit.id }); }
      if (sheet(unit).levies && state.light) { state.light--; say('levy', { unit: target.id, by: unit.id }); say('light', { value: state.light }); }
      if (sheet(unit).butts) butt(unit, target);
      if (target.braced && target.pushesBack && close) {
        say('pushback', { unit: target.id, target: unit.id });
        hurt([{ unit, amount: target.pushesBack }], 'pushback', target);
      }
    },
    use() {
      const unit = ready(), jobs = jobsFor(state, unit), job = action.job ? jobs.find((j) => j.id === action.job) : jobs[0];
      must(job && !job.off, 'nothing to do from here');
      unit.acted = true;
      if (job.id !== 'fuse') { own.work(state, unit, tell, job); return; }
      const { cell } = chargeNear(state, unit.cell);
      state.charges = state.charges.filter((c) => c.cell !== cell);
      say('fuse', { unit: unit.id, cell });
    },
    hand() {
      must(canHand(state, action.to), 'nobody there to hand it to');
      const from = state.lantern.carrier, to = find(state, action.to);
      state.lantern.round = state.round;
      say('hand', { unit: to.id, from, first: !state.lantern.held.includes(to.id), count: new Set([...state.lantern.held, to.id]).size });
      takeLantern(to);
    },
    store() {
      must(canOpenStore(state), 'the store is not there to open');
      state.store = 'spent';
      if (own.openStore) { say('store', { value: state.light }); own.openStore(state, tell); return; }
      state.light += state.gives ?? STORE;
      say('store', { value: state.light });
      say('light', { value: state.light });
    },
    lay() {
      const unit = ready();
      must(layCells(state, unit).includes(action.cell), 'no room for a charge there');
      unit.acted = true;
      state.charges.push({ cell: action.cell, by: unit.id });
      say('lay', { unit: unit.id, cell: action.cell });
    },
    meddle() {
      const unit = ready();
      must(sideOf(unit) === 'humans' && own.canMeddle?.(state, unit, unit.cell), 'nothing to meddle with');
      unit.acted = true;
      own.meddle(state, unit, tell);
    },
    smash() {
      const unit = ready(), prop = state.props.find((p) => p.id === action.prop);
      must(prop && canSmash(unit, prop), 'nothing to break there');
      unit.acted = true;
      say('smash', { unit: unit.id, prop: prop.id });
      tell.strikeProp(prop, smashCause(unit, prop));
    },
    signature() {
      const unit = ready(), mine = sheet(unit), { signature } = mine;
      must(signature && signatureCells(state, unit).includes(action.cell), 'cannot be used there');
      spend(signature.cost);
      unit.acted = true;
      say('signature', { unit: unit.id, id: signature.id, cell: action.cell, ...(mine.temper && { temper: mine.temper }) });
      if (signature.id === 'lean') {
        const braced = active(state, 'fold').filter((u) => distance(u.cell, unit.cell) <= (mine.covers ?? 1));
        for (const u of braced) { u.braced = true; if (mine.pushesBack) u.pushesBack = mine.pushesBack; }
        say('brace', { units: braced.map((u) => u.id) });
      } else if (signature.id === 'warm') {
        const warmed = unitAt(state, action.cell);
        heal(warmed, mine.warms ?? WARMTH);
        const missing = (u) => sheet(u).hp - u.hp;
        const next = mine.passes && active(state, 'fold').filter((u) => u !== warmed && missing(u) > 0 && distance(u.cell, warmed.cell) <= 2).sort((a, b) => missing(b) - missing(a))[0];
        if (next) { say('passed', { unit: next.id, from: warmed.id }); heal(next, mine.passes); }
        const near = mine.glares ? beside(state, warmed.cell) : [];
        if (near.length) { say('glare', { unit: warmed.id, units: near.map((u) => u.id) }); hurt(near.map((u) => ({ unit: u, amount: mine.glares })), 'glare', unit); }
      } else if (signature.id === 'barricade') {
        const second = mine.fences ? fenceCell(state, unit, action.cell) : null, built = second === null ? [action.cell] : [action.cell, second];
        for (const cell of built) { state.barricades.push(cell); say('build', { cell, by: unit.id }); }
        if (mine.warms) for (const u of active(state, 'fold')) if (built.some((cell) => distance(u.cell, cell) === 1)) heal(u, mine.warms);
        while (state.barricades.length > (mine.fences ?? BARRICADES)) say('clear', { cell: state.barricades.shift() });
        const near = mine.rivets ? beside(state, action.cell) : [];
        if (near.length) { say('rivets', { unit: unit.id, cell: action.cell, units: near.map((u) => u.id) }); hurt(near.map((u) => ({ unit: u, amount: mine.rivets })), 'rivets', unit); }
      } else if (signature.id === 'braces') {
        const target = unitAt(state, action.cell), { total, parts } = damage(state, unit, target);
        say('strike', { unit: unit.id, target: target.id, amount: total, parts });
        target.bare = state.round + 1;
        if (mine.trousers) target.fumbles = true;
        say('bare', { unit: target.id });
        hurt([{ unit: target, amount: total }], 'strike', unit);
        if (mine.fingers && target.out) { say('fingers', { unit: unit.id, target: target.id }); gainLight(mine.fingers); }
      } else if (signature.id === 'dawn') {
        const lit = mine.note ? [unitAt(state, action.cell)] : dazzled(state, unit);
        say('dawn', { unit: unit.id, units: lit.map((u) => u.id), ...(mine.note && { note: true }) });
        if (mine.chorus) for (const u of active(state, 'fold')) if (u !== unit && distance(u.cell, unit.cell) <= dawnReach(unit)) heal(u, mine.chorus);
        hurt(lit.map((u) => ({ unit: u, amount: mine.note ?? 2 })), 'dawn', unit);
      } else if (signature.id === 'curdle') {
        const caught = curdled(state, action.cell), hits = caught.map((u) => ({ unit: u, amount: damage(state, unit, u).total }));
        say('curdle', { unit: unit.id, cell: action.cell, units: caught.map((u) => u.id) });
        for (const u of caught) if (mine.solid) u.stuck = true; else u.slow = true;
        if (mine.splashes) splash(action.cell, caught, hits);
        hurt(hits, 'strike', unit);
      } else {
        const target = unitAt(state, action.cell);
        const { path, push, blocked, into } = charge(state, unit, target), began = unit.cell;
        unit.cell = path.at(-1);
        if (path.length > 1) say('move', { unit: unit.id, path, rush: true });
        pickUp(unit);
        const { total, parts } = damage(state, unit, target, { bonus: blocked ? ['Nowhere to go', 2] : null });
        say('strike', { unit: unit.id, target: target.id, amount: total, parts, heavy: true });
        target.cell = push.at(-1);
        say('push', { unit: target.id, path: push, blocked });
        const other = mine.skittles && into ? into : null;
        if (other) say('skittle', { unit: other.id, by: target.id });
        hurt([{ unit: target, amount: total }, ...(other ? [{ unit: other, amount: mine.skittles }] : [])], 'strike', unit);
        own.moved?.(state, unit, tell, path);
        if (mine.springs && !unit.out && unit.cell !== began) {
          say('leap', { unit: unit.id, path: [unit.cell, began] });
          unit.cell = began;
          own.moved?.(state, unit, tell, [began]);
        }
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
      hurt(active(state, 'humans').filter((u) => !sheet(u).machine).map((unit) => ({ unit, amount: 1 })), 'dream');
    },
    end() {
      if (state.turn === 'fold') {
        state.turn = 'humans';
        for (const u of state.units) {
          u.moved = u.acted = false;
          if (u.bare <= state.round) delete u.bare;
          delete u.hitched; delete u.doubt;
        }
        say('turn', { side: 'humans', round: state.round });
        own.squadDone?.(state, tell);
        if (state.over) return;
        detonate(state, tell, broke, holds);
        if (state.over || state.turn === 'fold') return; // A blast can wake the machine, and that ends their turn.
        overtime(state, tell);
        arrivals();
        own.humansTurn?.(state, tell);
        return;
      }
      if (state.machine) endMachineRound(state, tell);
      own.roundOver?.(state, tell);
      if (state.over) return;
      if (bellDue(state)) wake(); else newRound();
    },
    skip() {
      must(own.skip, 'this battle has to be fought');
      end('won');
    },
    ring() {
      must(canRing(state), 'the rope is not to be pulled now');
      toll(state, tell, true);
      own.woken?.(state, tell);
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
      const amount = batterDamage(state, unit);
      state.machine.struck = true;
      strain(state, amount, 'strike', tell, unit.id);
    },
  };
  function heal(unit, most) {
    const amount = Math.min(most, sheet(unit).hp - unit.hp);
    unit.hp += amount;
    if (amount) say('heal', { unit: unit.id, amount, hp: unit.hp });
  }

  must(name === 'opening' || plays[name], 'unknown action');
  doing(plays, tell, state);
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
