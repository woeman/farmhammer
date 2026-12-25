// The Thunderplough: the bell that wakes it, its four levers, its Strain, and the chains men
// hook on its legs. It is never a unit. While Boxer drives it, his Grit is what keeps it going.
import { DIRECTIONS, around, cellAt, distance, linesBetween, spot, step, within } from './hex.js';
import { PROPS, propAt, standing } from './company.js';
import { ROSTER } from './roster.js';
import { sheet } from './units.js';

export const STRAIN_CHOKE = 8; // Above this, the furnace chokes and the next round is lost.
export const STRAIN_SAFE = 5;  // A round that ends above this costs Boxer Grit.
export const STRAIN_COST = 2;
const STRAIN_AFTER_CHOKE = 4;
const PULLS = 2;
const LONGEST = 4;
const THRESH_REACH = 3;
const RECOVER = 4;
const WAKES_WITH = 6; // The least Grit Boxer has when he is woken early.

export const LEVERS = {
  drive: { name: 'Drive', strain: 2, nerve: 6, aimed: true, text: 'Walks up to 4 hexes in a line. Whoever is in the way is thrown aside and loses 6 Nerve. Leaves a trench that shelters the squad.' },
  thresh: { name: 'Thresh', strain: 2, nerve: 5, aimed: true, text: 'Every man within 3 hexes in front loses 5 Nerve.' },
  toll: { name: 'Toll', strain: 3, nerve: 2, grit: 2, text: 'Every man on the map loses 2 Nerve. The heroes on foot recover 2 Grit.' },
  stand: { name: 'Stand', strain: -3, text: 'Hits on the machine do half damage until next round.' },
};

const isHuman = (unit) => ROSTER[unit.kind].side === 'humans';
const present = (state) => state.units.filter((u) => !u.out);
export const driver = (state) => state.units.find((u) => u.aboard);
/** Whoever still has to be driven off before the fire goes out: everyone, or only the kind the mission counts. */
export const stillHere = (state) => present(state).filter((u) => isHuman(u) && (!state.bell.counts || u.kind === state.bell.counts));

/* ---------- Asking about it ---------- */

/** The seven hexes the machine stands on. */
export const footprint = (cell) => [cell, ...around(cell)];
export const isUnderMachine = (state, cell) => Boolean(state.machine) && distance(state.machine.cell, cell) <= 1;
export const besideMachine = (state, cell) => Boolean(state.machine) && distance(state.machine.cell, cell) === 2;

export function canPull(state, lever) {
  const { machine } = state;
  if (!machine || state.over || state.turn !== 'fold' || machine.choked || machine.pulled.length >= PULLS || machine.pulled.includes(lever)) return false;
  return lever !== 'drive' || DIRECTIONS.some((d) => driveLine(state, d).length > 1);
}
export const pullsLeft = (state) => (state.machine && !state.machine.choked ? PULLS - state.machine.pulled.length : 0);

/** The centres the machine would walk through, starting where it stands. Each chain takes one hex off. */
export function driveLine(state, direction) {
  const { machine } = state, line = [machine.cell];
  while (line.length <= LONGEST - machine.chains.length) {
    const next = step(line.at(-1), direction);
    if (next === null || around(next).length < 6 || footprint(next).some((c) => state.terrain[c] === 'dark' || PROPS[propAt(state, c)?.kind]?.stays)) break;
    line.push(next);
  }
  return line;
}

/** Every hex the machine would flatten on the way, not counting the ones it already stands on. */
export function driveSweep(state, direction) {
  const start = new Set(footprint(state.machine.cell)), swept = new Set();
  for (const centre of driveLine(state, direction)) for (const cell of footprint(centre)) if (!start.has(cell)) swept.add(cell);
  return [...swept];
}

export function threshCells(state, direction) {
  const { cell } = state.machine, from = spot(cell), to = heading(direction);
  return within(cell, THRESH_REACH + 1).filter((other) => {
    if (distance(cell, other) < 2 || state.terrain[other] === 'dark') return false;
    const at = spot(other), x = at.x - from.x, z = at.z - from.z;
    return (x * to.x + z * to.z) / Math.hypot(x, z) > 0.49; // Up to 60 degrees to either side.
  });
}

/** Which way a direction points on the ground. */
export function heading(direction) {
  const angle = (direction * Math.PI) / 3;
  return { x: Math.cos(angle), z: Math.sin(angle) };
}

/** Whether a man standing at `cell` could hit the machine. */
export function canBatter(state, unit, cell = unit.cell) {
  const far = distance(cell, state.machine.cell) - 1;
  if (far > ROSTER[unit.kind].reach) return false;
  return linesBetween(cell, state.machine.cell).some((line) => line.every((c) => state.terrain[c] !== 'wall'));
}
export const batterDamage = (state, unit) => {
  const { guard, blinkers } = sheet(driver(state));
  const full = Math.max(1, sheet(unit).power - guard - (blinkers && !state.machine.struck ? 2 : 0));
  // A tractor's ram is all weight, so bracing for it helps more.
  return state.machine.standing ? Math.max(1, (sheet(unit).machine ? Math.floor : Math.ceil)(full / 2)) : full;
};

/** Whether the bell should ring now that a round is over: at its hour, or sooner once a hero is down. */
/** Whether the squad can ring for Boxer now: only where there is a rope, and before anyone has moved. */
export const canRing = (state) => Boolean(state.bell?.rope) && !state.machine && !state.over && state.turn === 'fold' && state.round >= state.bell.rope && present(state).every((u) => isHuman(u) || (!u.moved && !u.acted));
/** What Boxer would have in the harness if the bell rang now. The longer he sleeps, the more it is. */
export const restedGrit = (state) => Math.max(WAKES_WITH, state.bell.rest * state.round);

export const bellDue = (state) => Boolean(state.bell) && !state.machine && (state.round >= state.bell.round || (state.round >= state.bell.earliest && state.units.some((u) => u.out && !isHuman(u))));

/* ---------- Changing the battle. `tell` is what the rules lend: { say, hurt, heal, end } ---------- */

/** The free hex nearest to `cell`, leaving out any that `avoid` holds. */
export function nearestFree(state, cell, avoid = new Set()) {
  const taken = new Set(present(state).map((u) => u.cell));
  const from = spot(cell);
  const free = state.terrain.map((_, c) => c).filter((c) => ['open', 'rough', 'step', 'trench'].includes(state.terrain[c]) && !taken.has(c) && !avoid.has(c) && !isUnderMachine(state, c) && !state.barricades.includes(c) && !propAt(state, c));
  const far = (c) => distance(c, cell) * 100 + Math.hypot(spot(c).x - from.x, spot(c).z - from.z);
  return free.sort((a, b) => far(a) - far(b))[0];
}

/** Moves everyone out of the machine's way. Returns who went where. */
function clearTheWay(state, cells) {
  const under = new Set(cells), moved = [];
  for (const unit of present(state).filter((u) => under.has(u.cell))) {
    const from = unit.cell;
    unit.cell = nearestFree(state, from, under);
    moved.push({ unit: unit.id, from, to: unit.cell });
  }
  if (state.lantern.cell !== null && under.has(state.lantern.cell)) state.lantern.cell = nearestFree(state, state.lantern.cell, under);
  return moved;
}

/** The bell tolls: Boxer leaves the board, the others get up, and the machine walks on. */
export function toll(state, { say, join }, rung = false) {
  const { at, fire, rest, strain: warm = 0 } = state.bell, cell = cellAt(...at);
  // An early bell brings the later waves forward too, so the fire always burns for the same fight.
  const early = state.bell.rope ? 0 : state.bell.round - state.round;
  state.waves = state.waves.map((w) => ({ ...w, round: w.round - early }));
  say('bell', { rung });
  const boxer = state.units.find((u) => u.kind === 'boxer') ?? join('boxer', cell);
  boxer.hp = rest ? Math.min(sheet(boxer).hp, restedGrit(state)) : sheet(boxer).hp;
  boxer.out = boxer.aboard = true;
  say('harness', { unit: boxer.id });

  const lit = state.terrain.flatMap((kind, c) => (kind === 'dark' ? [c] : []));
  for (const c of lit) state.terrain[c] = 'open';
  state.machine = { cell, direction: null, strain: warm, pulled: [], chains: [], fire, choked: false, standing: false, strained: false };
  state.barricades = state.barricades.filter((c) => !isUnderMachine(state, c));
  state.charges = state.charges.filter((c) => !isUnderMachine(state, c.cell));
  for (const c of footprint(cell)) state.terrain[c] = 'open';
  say('grow', { cells: lit });

  const moved = clearTheWay(state, footprint(cell));
  for (const unit of state.units.filter((u) => !isHuman(u) && !u.aboard)) {
    const most = sheet(unit).hp;
    if (unit.out) {
      unit.out = false;
      unit.hp = RECOVER;
      unit.cell = nearestFree(state, cellAt(at[0], at[1] - 2));
      say('rise', { unit: unit.id, hp: unit.hp, cell: unit.cell });
    } else if (unit.hp < most) {
      const amount = Math.min(RECOVER, most - unit.hp);
      unit.hp += amount;
      say('heal', { unit: unit.id, amount, hp: unit.hp });
    }
  }
  // The lantern stays with the squad on foot.
  const keeper = state.units.find((u) => u.id === state.lantern.carrier);
  // Where Gilt has the skull, there is no lantern to keep.
  if ((state.lantern.carrier || state.lantern.cell !== null) && (!keeper || keeper.out)) {
    const next = state.units.find((u) => u.kind === 'tallow') ?? present(state).find((u) => !isHuman(u));
    state.lantern = { carrier: next.id, cell: null };
    say('lantern', { unit: next.id });
  }
  say('arrive', { cell, moved });
}

export function pull(state, { lever, direction }, { say, hurt, heal }) {
  const { machine } = state, { nerve, grit, strain } = LEVERS[lever];
  machine.pulled.push(lever);
  machine.strain = Math.max(0, machine.strain + strain);
  if (LEVERS[lever].aimed) machine.direction = direction;
  say('lever', { lever, direction, strain: machine.strain });
  const men = () => present(state).filter(isHuman);

  if (lever === 'drive') {
    const path = driveLine(state, direction), swept = new Set(driveSweep(state, direction));
    const struck = present(state).filter((u) => swept.has(u.cell));
    const broken = [...swept].filter((c) => state.terrain[c] !== 'open' && state.terrain[c] !== 'trench');
    for (const c of broken) state.terrain[c] = 'open';
    const crushed = state.barricades.filter((c) => swept.has(c));
    state.barricades = state.barricades.filter((c) => !swept.has(c));
    machine.cell = path.at(-1);
    for (const c of path.slice(0, -1)) state.terrain[c] = 'trench';
    const thrown = clearTheWay(state, [...swept, ...footprint(path[0]), ...footprint(machine.cell)]);
    // Stacks and charges are trodden flat, and the charges go out.
    const flat = standing(state).filter((p) => swept.has(p.cell)), trodden = state.charges.filter((c) => swept.has(c.cell)).map((c) => c.cell);
    for (const prop of flat) prop.hp = 0;
    state.charges = state.charges.filter((c) => !swept.has(c.cell));
    say('drive', { path, direction, broken, crushed, thrown, flat: flat.map((p) => p.id), trodden });
    dropChains(state, struck.map((u) => u.id), say);
    hurt(struck.filter(isHuman).map((unit) => ({ unit, amount: nerve })), 'plough');
  } else if (lever === 'thresh') {
    const cells = new Set(threshCells(state, direction));
    say('thresh', { direction, cells: [...cells] });
    hurt(men().filter((u) => cells.has(u.cell)).map((unit) => ({ unit, amount: nerve })), 'thresh');
  } else if (lever === 'toll') {
    say('toll');
    for (const unit of present(state).filter((u) => !isHuman(u))) heal(unit, grit);
    hurt(men().filter((u) => !sheet(u).machine).map((unit) => ({ unit, amount: nerve })), 'toll');
  } else {
    machine.standing = true;
    say('stand');
  }
}

/** Takes chains off, because they were cut or because their men have gone. */
export function dropChains(state, ids, say) {
  for (const id of ids) {
    if (!state.machine?.chains.includes(id)) continue;
    state.machine.chains = state.machine.chains.filter((c) => c !== id);
    say('unchain', { chain: id });
  }
}

export function hookChain(state, unit, { say }) {
  state.machine.chains.push(unit.id);
  say('chain', { unit: unit.id });
}

/** Takes Grit from Boxer in the machine. */
export function strain(state, amount, cause, { say, end }, by = null) {
  const boxer = driver(state);
  boxer.hp = Math.max(0, boxer.hp - amount);
  say('batter', { by, amount, hp: boxer.hp, cause });
  if (boxer.hp === 0) end('lost', 'boxer');
}

/** Settles the machine as a round ends: what the Strain costs, and how much fire is left. */
export function endMachineRound(state, tell) {
  const { machine } = state, { say, end } = tell;
  machine.choked = false;
  if (machine.strain > STRAIN_SAFE) {
    machine.strained = true;
    strain(state, STRAIN_COST, 'strain', tell);
    if (state.over) return;
  }
  if (machine.strain > STRAIN_CHOKE) {
    machine.choked = true;
    machine.strain = STRAIN_AFTER_CHOKE;
    say('choke');
  }
  machine.pulled = [];
  machine.standing = machine.struck = false;
  // When the farm shares its light, everyone pulls with him.
  if (state.bell.ease && machine.strain) { machine.strain--; say('ease', { strain: machine.strain }); }
  machine.fire--;
  say('fire', { left: machine.fire });
  if (machine.fire === 0) {
    end(stillHere(state).length <= state.bell.mayRemain ? 'won' : 'lost', 'fire');
  }
}
