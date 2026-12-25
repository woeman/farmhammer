// Plays the battle by itself, many times, to check the balance:
//   node tools/autoplay.js [battles] [mission] [heroes,with,commas]
import { pathToFileURL } from 'node:url';
import { DIRECTIONS, distance } from '../src/battle/hex.js';
import { LEVERS, STRAIN_CHOKE, STRAIN_SAFE, canPull, driveLine, driver } from '../src/battle/machine.js';
import { nextHumanAction } from '../src/battle/ai.js';
import { MISSIONS, startWith } from '../src/battle/missions.js';
import { act, active, approachMachine, canAttack, canDream, createBattle, find, jobFor, movesFor, sheet, signatureCells } from '../src/battle/rules.js';
import { seeded } from '../src/battle/random.js';

/** How good a position looks to the animals. `care` is how much they mind being hit back. */
function worth(state, care) {
  if (state.over) return state.over === 'won' ? 1e4 : -1e4;
  let score = state.light * 1.2;
  for (const u of state.units) {
    if (sheet(u).side === 'humans') score -= u.out ? 0 : 9 + u.hp * 1.5;
    else score += u.out ? -14 : u.hp * 0.8;
  }
  score += GOALS[state.mission]?.(state) ?? 0;
  const humans = active(state, 'humans');
  if (state.machine) {
    const { strain, chains, fire } = state.machine, last = fire === 1;
    score += driver(state).hp * 1.2 - chains.length * (last ? 0 : 2);
    if (!last) score -= strain * 0.5;
    if (strain > STRAIN_SAFE) score -= driver(state).hp <= 4 ? 200 : 6;
    if (strain > STRAIN_CHOKE && !last) score -= 30;
    if (last) score -= humans.length * 12;
  }
  if (!humans.length) return score;
  for (const a of active(state, 'fold')) {
    const gaps = humans.map((h) => distance(h.cell, a.cell) - sheet(h).stride - sheet(h).reach);
    score -= Math.min(...humans.map((h) => distance(h.cell, a.cell))) * 0.4;
    score -= care * gaps.filter((g) => g <= 0).length * (4 - sheet(a).guard) * (a.hp < 5 ? 1.6 : 0.8) * 0.5;
  }
  return score;
}

/** How well each mission's own goal is going, for a player who has read it. */
const GOALS = {
  'long-barn': ({ goal, units }) => goal.step * 40 - (goal.step === 0 ? distance(units[0].cell, 45) : goal.step === 4 ? distance(units[0].cell, 3) : 0) * 3,
  'falling-iron'(state) {
    const heroes = active(state, 'fold'), near = (cell) => Math.min(...heroes.map((h) => distance(h.cell, cell)));
    return state.goal.grafts.reduce((sum, g) => sum + (g.is === 'ours' ? 40 : g.is === 'held' ? -25 : g.is === 'down' ? -near(g.cell) * 4 : g.round === state.round + 1 ? -near(g.cell) * 2 : 0), 0);
  },
  'market-wagon'({ goal, ...state }) {
    const road = (goal.at + 2) * 7 + 3, blocked = active(state, 'fold').some((h) => h.cell === road);
    const beside = active(state, 'fold').filter((h) => Math.min(distance(h.cell, goal.at * 7 + 3), distance(h.cell, goal.at * 7 + 10)) === 1).length;
    return -goal.pins * 9 - goal.at * 4 + (blocked ? 12 : 0) + beside * 4;
  },
  gatehouse: (state) => -active(state, 'humans').reduce((sum, h) => sum + Math.max(0, 6 - distance(h.cell, 59)) ** 2 * (distance(h.cell, 59) ? 0.7 : 3), 0),
};

/** One hero's best turn: maybe a move, then maybe a hit or a signature. */
function options(state, unit, signatures) {
  const out = [];
  for (const cell of [null, ...movesFor(state, unit).keys()]) {
    const first = cell === null ? [] : [{ type: 'move', unit: unit.id, to: cell }];
    const there = cell === null ? state : act(state, first[0]).state;
    if (there.over) { out.push({ actions: first, state: there }); continue; }
    const me = find(there, unit.id);
    const then = [{ type: 'wait', unit: unit.id }];
    for (const foe of active(there, 'humans')) if (canAttack(there, me, foe)) then.push({ type: 'attack', unit: unit.id, target: foe.id });
    if (signatures) for (const c of signatureCells(there, me)) if (sheet(me).signature.id !== 'barricade') then.push({ type: 'signature', unit: unit.id, cell: c });
    if (jobFor(there, me) && !jobFor(there, me).off) then.push({ type: 'use', unit: unit.id });
    for (const last of then) out.push({ actions: [...first, last], state: act(there, last).state });
  }
  const beside = approachMachine(state, unit);
  if (beside !== null) {
    const walk = beside === unit.cell ? [] : [{ type: 'move', unit: unit.id, to: beside }];
    const there = walk.length ? act(state, walk[0]).state : state;
    for (const chain of state.machine.chains) { const cut = { type: 'cut', unit: unit.id, chain }; out.push({ actions: [...walk, cut], state: act(there, cut).state }); }
  }
  return out;
}

/** Every lever that could be pulled now, each way it could point. */
function pulls(state) {
  const out = [];
  for (const lever of Object.keys(LEVERS)) {
    if (!canPull(state, lever)) continue;
    for (const direction of LEVERS[lever].aimed ? DIRECTIONS : [null]) {
      if (lever === 'drive' && driveLine(state, direction).length < 2) continue;
      const action = { type: 'lever', lever, direction };
      out.push({ actions: [action], state: act(state, action).state });
    }
  }
  return out;
}

/** What this player does next on the animals' turn: a list of actions to take together. */
export function choose(state, random, { care = 0.3, slip = 3, signatures = true } = {}) {
  if (signatures && canDream(state)) return [{ type: 'dream' }];
  const ready = active(state, 'fold').filter((u) => !u.acted);
  let best = null;
  for (const option of pulls(state)) {
    const score = worth(option.state, care) + random() * slip;
    if (score > (best?.score ?? (ready.length ? -Infinity : worth(state, care)))) best = { ...option, score };
  }
  for (const unit of ready) for (const option of options(state, unit, signatures)) {
    const score = worth(option.state, care) + random() * slip;
    if (!best || score > best.score) best = { ...option, score };
  }
  return best?.actions ?? [{ type: 'end' }];
}

export function playBattle(seed, { mission = 'tool-yard', heroes = null, ...player } = {}) {
  const random = seeded(seed);
  let state = heroes ? createBattle(mission, startWith(mission, heroes)) : createBattle(mission);
  const tally = { heroesDown: 0, signatures: {}, levers: {} };
  while (!state.over && state.round < 40) {
    const actions = state.turn === 'humans' ? [nextHumanAction(state, random)] : choose(state, random, player);
    for (const action of actions) {
      if (state.over) break;
      if (state.turn === 'fold' && action.type === 'dream') tally.dream = state.round;
      if (action.type === 'lever') tally.levers[action.lever] = (tally.levers[action.lever] ?? 0) + 1;
      if (action.type === 'signature') tally.signatures[action.unit] = (tally.signatures[action.unit] ?? 0) + 1;
      ({ state } = act(state, action));
    }
  }
  return {
    ...tally, result: state.over ?? 'stuck', why: state.why, extra: state.goal, rounds: state.round, left: active(state, 'humans').length, grit: driver(state)?.hp ?? null,
    heroesDown: state.units.filter((u) => sheet(u).side === 'fold' && u.out && !u.aboard).length,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const battles = Number(process.argv[2] ?? 100), mission = process.argv[3] ?? 'tool-yard', heroes = process.argv[4]?.split(',') ?? null;
  if (!MISSIONS[mission]) throw new Error(`Choose a mission: ${Object.keys(MISSIONS).join(', ')}`);
  const players = {
    'careful, uses signatures': { care: 0.6, slip: 2 },
    'average, uses signatures': { care: 0.3, slip: 8 },
    'average, attacks only': { care: 0.3, slip: 8, signatures: false },
    'careless': { care: 0, slip: 22 },
  };
  for (const [name, player] of Object.entries(players)) {
    const played = Array.from({ length: battles }, (_, i) => playBattle(i + 1, { ...player, mission, heroes }));
    const won = played.filter((p) => p.result === 'won');
    const mean = (list, get) => (list.length ? (list.reduce((s, p) => s + get(p), 0) / list.length).toFixed(1) : '-');
    const uses = {};
    for (const p of played) for (const [k, n] of Object.entries({ ...p.signatures, ...p.levers })) uses[k] = (uses[k] ?? 0) + n / battles;
    console.log(`${name}: won ${Math.round((100 * won.length) / battles)}%, ${mean(won, (p) => p.rounds)} rounds, ${mean(won, (p) => p.heroesDown)} heroes down in a win, stuck ${played.filter((p) => p.result === 'stuck').length}`, Object.fromEntries(Object.entries(uses).map(([k, n]) => [k, n.toFixed(1)])));
    const lost = played.filter((p) => p.result === 'lost');
    if (lost.some((p) => p.why)) console.log(`   lost: ${lost.filter((p) => p.why === 'fire').length} when the fire went out, with ${mean(lost.filter((p) => p.why === 'fire'), (p) => p.left)} men left; ${lost.filter((p) => p.why === 'boxer').length} with Boxer spent. Boxer keeps ${mean(won, (p) => p.grit)} Grit in a win.`);
  }
}
