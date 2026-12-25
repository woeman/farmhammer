// Plays the battle by itself, many times, to check the balance:
//   node tools/autoplay.js [battles] [mission] [heroes,with,commas] [share|store] [round to ring in] [earned|none] [first|second|none|boxer=push,nettle=back]
// The squad wears the grafts that earlier missions give, as a real player's would, unless you say `none`.
// The last choice is the heroes' tempers: everybody's first one, everybody's second, nobody's, or a list. Nobody's is the default.
import { pathToFileURL } from 'node:url';
import { DIRECTIONS, around, distance } from '../src/battle/hex.js';
import { LEVERS, STRAIN_CHOKE, STRAIN_SAFE, canPull, canRing, driveLine, driver, stillHere } from '../src/battle/machine.js';
import { nextHumanAction } from '../src/battle/ai.js';
import { MISSIONS, startWith } from '../src/battle/missions.js';
import { isNight } from '../src/battle/night.js';
import { act, active, approachMachine, canAttack, canDream, canOpenStore, createBattle, find, hooks, inBlast, jobsFor, movesFor, sheet, signatureCells, terrainAt } from '../src/battle/rules.js';
import { CAMPAIGNS } from '../src/campaign/missions.js';
import { GRAFTS } from '../src/battle/grafts.js';
import { TEMPERS } from '../src/battle/tempers.js';
import { JOBS, LAMPLIGHT } from '../src/missions/company-camp.js';
import { FINDS } from '../src/missions/count.js';
import { next } from '../src/missions/low-road.js';
import { MANTEL } from '../src/missions/the-farmhouse.js';
import { WINCH } from '../src/missions/the-open-gate.js';
import { POSTS } from '../src/missions/the-amber-wood.js';
import { bearer, handsFor, lampSpent } from '../src/battle/lamp.js';
import { millOf } from '../src/missions/ring-it-yourself.js';
import { seeded } from '../src/battle/random.js';

/** How good a position looks to the animals. `care` is how much they mind being hit back. */
function worth(state, care) {
  if (state.over) return state.over === 'won' ? 1e4 : -1e4;
  let score = state.light * 1.2;
  for (const u of state.units) {
    if (sheet(u).side === 'humans') score -= u.out ? 0 : 9 + u.hp * 1.5;
    else score += u.out ? -14 : u.hp * 0.8;
  }
  score += (isNight(state.mission) ? night : GOALS[state.mission])?.(state) ?? 0;
  const humans = active(state, 'humans');
  if (state.machine) {
    const { strain, chains, fire } = state.machine, last = fire === 1 && state.bell.mayRemain >= 0;
    score += driver(state).hp * 1.2 - chains.length * (last ? 0 : 2);
    if (!last) score -= strain * 0.5;
    if (strain > STRAIN_SAFE) score -= driver(state).hp <= 4 ? 200 : 6;
    if (strain > STRAIN_CHOKE && !last) score -= 30;
    if (last) score -= stillHere(state).length * 12;
  }
  // A charge goes off as soon as the turn ends, so count what it will do.
  for (const u of active(state)) if (inBlast(state, u.cell)) score += sheet(u).side === 'humans' ? 4 : -4 * (1 + care);
  for (const { cell } of state.charges) for (const p of state.props) if (p.hp > 0 && distance(p.cell, cell) <= 1) score -= 26;
  if (!humans.length || hooks(state).quiet?.(state)) return score; // Nobody hits back while they are asleep.
  for (const a of active(state, 'fold')) {
    const gaps = humans.map((h) => distance(h.cell, a.cell) - sheet(h).stride - sheet(h).reach);
    score -= Math.min(...humans.map((h) => distance(h.cell, a.cell))) * 0.4;
    score -= care * gaps.filter((g) => g <= 0).length * (4 - sheet(a).guard) * (a.hp < 5 ? 1.6 : 0.8) * 0.5;
  }
  return score;
}

/** What it costs to leave heroes where enough humans could bring them down. */
const exposed = (state) => active(state, 'fold').reduce((sum, a) => {
  const hurt = active(state, 'humans').filter((h) => distance(h.cell, a.cell) <= sheet(h).stride + sheet(h).reach).reduce((s, h) => s + Math.max(1, sheet(h).power - sheet(a).guard), 0);
  return sum + (hurt >= a.hp ? 9 : 0);
}, 0);
/** Steps on foot to a hex, going round whatever is in the way. */
function steps(state, from, to) {
  const far = new Map([[from, 0]]), open = [from];
  while (open.length) {
    const here = open.shift();
    for (const next of around(here)) {
      if (next === to) return far.get(here) + 1;
      if (far.has(next) || !['open', 'rough', 'step'].includes(terrainAt(state, next))) continue;
      far.set(next, far.get(here) + 1);
      open.push(next);
    }
  }
  return 20;
}

/** Heroes standing where the mission is about to land something. */
const caught = (state) => active(state, 'fold').filter((u) => hooks(state).blast(state, u.cell)).length;

/** How well each mission's own goal is going, for a player who has read it. */
const GOALS = {
  'long-barn': ({ goal, units }) => goal.step * 120 - (goal.step === 0 ? distance(units[0].cell, 45) : goal.step === 8 ? distance(units[0].cell, 3) : 0) * 3,
  'falling-iron'(state) {
    const heroes = active(state, 'fold'), near = (cell) => Math.min(...heroes.map((h) => distance(h.cell, cell)));
    return state.goal.grafts.reduce((sum, g) => sum + (g.is === 'ours' ? 40 : g.is === 'held' ? -25 : g.is === 'down' ? -near(g.cell) * 4 : g.round === state.round + 1 ? -near(g.cell) * 2 : 0), 0);
  },
  'market-wagon'({ goal, ...state }) {
    const road = (goal.at + 2) * 7 + 3, blocked = active(state, 'fold').some((h) => h.cell === road);
    const beside = active(state, 'fold').filter((h) => Math.min(distance(h.cell, goal.at * 7 + 3), distance(h.cell, goal.at * 7 + 10)) === 1).length;
    return -goal.pins * 9 - goal.at * 4 + (blocked ? 12 : 0) + beside * 4;
  },
  'stakes-in-the-hill'({ goal, ...state }) {
    const heroes = active(state, 'fold'), up = goal.stakes.filter((s) => !s.out);
    return -up.reduce((sum, s) => sum + 16 + Math.min(...heroes.map((h) => distance(h.cell, s.cell))) * 2.5, 0);
  },
  'chalk-quarry': ({ goal }) => goal.left * 30,
  'timber-road'({ goal, ...state }) {
    const at = [goal.at * 7 + 3, goal.at * 7 + 10], heroes = active(state, 'fold');
    const near = Math.min(...heroes.map((h) => Math.min(...at.map((c) => distance(h.cell, c)))));
    const inWay = active(state, 'humans').some((h) => h.cell === at[0] - 7), beside = active(state, 'humans').filter((h) => distance(h.cell, at[1]) <= 2).length;
    return goal.beams * 12 - goal.at * 14 + (near <= 1 ? 10 : -near * 3) - (inWay ? 10 : 0) - beside * 4;
  },
  'the-cap': ({ goal, units }) => goal.hauls * 13 + goal.legs * 22 + (units.find((u) => u.kind === 'boxer')?.hp ?? 0) * 1.4,
  gatehouse: (state) => -active(state, 'humans').reduce((sum, h) => sum + Math.max(0, 6 - distance(h.cell, 59)) ** 2 * (distance(h.cell, 59) ? 0.7 : 3), 0),
  // Digging matters most, then being where the digging is, and keeping men away from it.
  'threshing-floor'(state) {
    const by = (cell, side) => active(state, side).filter((u) => distance(u.cell, cell) === 1).length, marrow = find(state, 'marrow');
    return state.goal.dug * 9 + by(31, 'fold') * 2 - by(31, 'humans') * 5 - (marrow && !marrow.out ? Math.max(0, distance(marrow.cell, 28) - 1) * 2 : 0);
  },
  'the-deed'(state) { const thrale = state.units.find((u) => u.kind === 'thrale'); return (thrale ? -thrale.hp * 1.5 : 0) + (state.goal.called ? 36 : 0); }, // The two he calls are part of the plan, not a setback.
  'black-smoke': (state) => -active(state, 'humans').filter((u) => u.kind === 'tractor').reduce((sum, u) => sum + 18 + u.hp * 2 + Math.floor(u.cell / 7) + (state.machine ? distance(u.cell, state.machine.cell) * 0.6 : 0), 0) - exposed(state),
  'company-camp'(state) {
    const heroes = active(state, 'fold'), left = Object.keys(JOBS).filter((id) => !state.goal.done.includes(id));
    // Each job wants someone near it. With them all done, everyone wants to be home.
    const near = left.length ? left.reduce((sum, id) => sum + Math.min(...heroes.map((h) => steps(state, h.cell, JOBS[id].cell))), 0) : heroes.reduce((sum, h) => sum + Math.max(0, 7 - Math.floor(h.cell / 7)), 0);
    return state.goal.done.length * 60 - near * 2.5 - (state.goal.alarm ? 45 + exposed(state) : heroes.filter((h) => LAMPLIGHT.includes(h.cell)).length * 30);
  },
  'ring-it-yourself': (state) => millOf(state).hp * 5 + (state.goal.sluice ? -12 : 0) - exposed(state),
  'the-lamp-round': ({ goal }) => goal.lamps.reduce((sum, l) => sum - (l.is === 'gone' ? 25 : l.is === 'held' ? 12 : 0), 0),
  'the-treadwheel'(state) {
    const heroes = active(state, 'fold'), her = state.units.find((u) => u.kind === 'treadmarrow');
    return -her.hp * 1.5 - state.goal.belts.reduce((sum, b) => sum + 2 + Math.min(...heroes.map((h) => distance(h.cell, b))), 0) - caught(state) * 6;
  },
  'the-count'(state) {
    const heroes = active(state, 'fold'), left = Object.keys(FINDS).filter((id) => !state.goal.found.includes(id));
    const near = left.length ? left.reduce((sum, id) => sum + Math.min(...heroes.map((h) => steps(state, h.cell, FINDS[id].cell))), 0) : heroes.reduce((sum, h) => sum + Math.max(0, 7 - Math.floor(h.cell / 7)), 0);
    return state.goal.found.length * 60 - near * 2.5 - state.goal.noise * 7 - (state.goal.awake ? 30 + exposed(state) : 0);
  },
  'the-low-road'(state) {
    const heroes = active(state, 'fold');
    return (8 - state.goal.buckles) * 26 - heroes.reduce((sum, h) => sum + Math.max(0, distance(h.cell, state.goal.at) - 2) * 3, 0) - caught(state) * (next(state).id === 'furrow' ? 7 : 5);
  },
  // The lamp has to be near a dark post, in the hands of somebody it hasn't gone dim on.
  'the-amber-wood'(state) {
    const dark = POSTS.filter((p) => !state.goal.lit.includes(p)), at = bearer(state)?.cell ?? state.lantern.cell;
    const heroes = active(state, 'fold'), next = lampSpent(state) ? heroes.filter((h) => h.id !== state.lantern.carrier) : [{ cell: at }];
    const near = Math.min(...next.map((h) => Math.min(...dark.map((p) => steps(state, h.cell, p)), 20)), 20);
    const loose = state.lantern.cell === null ? 0 : 10 + Math.min(...heroes.map((h) => distance(h.cell, at))) * 3;
    // Someone to hand it to, and nobody on their own.
    return state.goal.lit.length * 45 - near * 4 - loose - (lampSpent(state) ? 6 + Math.min(...next.map((h) => distance(h.cell, at)), 6) * 2 : 0) + state.lantern.held.length * 3 - exposed(state);
  },
  'the-open-gate'(state) {
    const heroes = active(state, 'fold').filter((h) => h.kind !== 'boxer'), boxer = find(state, 'boxer');
    return state.goal.turns * 45 + boxer.hp * 2 - Math.min(...heroes.map((h) => steps(state, h.cell, WINCH)), 20) * 3 - heroes.reduce((sum, h) => sum + steps(state, h.cell, WINCH), 0) * 0.6;
  },
  'the-last-furrow'(state) {
    const up = state.props.filter((p) => p.kind === 'main' && p.hp > 0), { machine } = state;
    const near = up.length ? Math.min(...up.map((p) => distance(p.cell, machine.cell))) : 0, spread = up.reduce((sum, p) => sum + distance(p.cell, machine.cell), 0);
    const beside = active(state, 'fold').reduce((sum, h) => sum + Math.max(0, distance(h.cell, machine.cell) - 2), 0);
    return -up.length * 90 - near * 5 - spread * 1.5 - beside * 1.5 - machine.chains.length * 6 - machine.strain * 1.5;
  },
  'the-farmhouse'(state) {
    const both = active(state, 'humans').filter((u) => sheet(u).shares), heroes = active(state, 'fold');
    // They have one Nerve, which `worth` has counted twice.
    return -(both[0]?.hp ?? 0) * 3 + (state.goal.taken ? 25 : -Math.min(...heroes.map((h) => distance(h.cell, MANTEL))) * 1.5) - heroes.reduce((sum, h) => sum + Math.min(...both.map((m) => distance(h.cell, m.cell)), 9), 0) - exposed(state) * 0.5;
  },
  'the-bill': (state) => -(find(state, 'slate1')?.hp ?? 0) * 4 - active(state, 'humans').filter((u) => u.kind === 'tractor').reduce((sum, u) => sum + 16 + u.hp, 0) - exposed(state),
};

/** The Night Rota: get to the grafts, and get off the stripes. */
const night = (state) => {
  const heroes = active(state, 'fold'), { finds, found, falls } = state.goal;
  return found * 34 - finds.reduce((sum, cell) => sum + Math.min(...heroes.map((h) => distance(h.cell, cell)), 9), 0) * 1.5 - heroes.filter((u) => falls.includes(u.cell)).length * 5;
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
    if (signatures) for (const c of signatureCells(there, me)) if ((sheet(me).signature.id !== 'barricade' || sheet(me).rivets)) then.push({ type: 'signature', unit: unit.id, cell: c });
    for (const job of jobsFor(there, me)) if (!job.off) then.push({ type: 'use', unit: unit.id, job: job.id });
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

/** Hands the lamp on when that helps: to someone new, or to anyone when it has gone dim. */
function passOn(state, care) {
  const best = handsFor(state).map((u) => ({ type: 'hand', to: u.id })).map((action) => ({ action, score: worth(act(state, action).state, care) })).sort((a, b) => b.score - a.score)[0];
  return best && best.score > worth(state, care) ? best.action : null;
}

/** The grafts a player has when they first reach a mission. */
export function graftsBefore(mission) {
  const order = CAMPAIGNS.flatMap((c) => c.missions.map((m) => m.id));
  return order.slice(0, order.indexOf(mission)).filter((id) => GRAFTS[id]);
}

/** Tempers by hero, from `first`, `second` or a list such as `boxer=push,nettle=back`. */
export const tempersFrom = (say = 'none') => (say === 'none' ? {} : Object.fromEntries(['first', 'second'].includes(say) ? Object.entries(TEMPERS).map(([hero, two]) => [hero, Object.keys(two)[say === 'first' ? 0 : 1]]) : say.split(',').map((pair) => pair.split('='))));

const campaignOf = (mission) => CAMPAIGNS.find((c) => c.missions.some((m) => m.id === mission));

/** The animals' next orders: a list of actions for one hero or one lever, or the end of the turn. */
export function decide(state, random, { care = 0.3, slip = 3, signatures = true, ring = 5 } = {}) {
  if (canRing(state) && state.round >= ring) return [{ type: 'ring' }];
  if (canOpenStore(state) && (hooks(state).openStore ? state.machine.strain > STRAIN_SAFE + 1 && !active(state, 'fold').some((u) => !u.acted) : state.round > 1 && state.light < 2)) return [{ type: 'store' }];
  if (signatures && canDream(state)) return [{ type: 'dream' }];
  const hand = passOn(state, care);
  if (hand) return [hand];
  const ready = active(state, 'fold').filter((u) => !u.acted);
  // A lever is a choice, not a duty: with nobody left to act, only pull one that helps.
  let best = ready.length ? null : { actions: [{ type: 'end' }], score: worth(state, care) };
  for (const option of [...pulls(state), ...ready.flatMap((unit) => options(state, unit, signatures))]) {
    const score = worth(option.state, care) + random() * slip;
    if (!best || score > best.score) best = { ...option, score };
  }
  return best.actions;
}

export function playBattle(seed, { mission = 'tool-yard', heroes = null, farm = null, ...player } = {}) {
  const random = seeded(seed);
  let state = createBattle(mission, heroes ? startWith(mission, heroes) : undefined, farm);
  const tally = { signatures: {}, levers: {} };
  while (!state.over && state.round < 40) {
    const actions = state.turn === 'humans' ? [nextHumanAction(state, random)] : decide(state, random, player);
    for (const a of actions) {
      if (state.over) break; // A walk can end a battle too.
      if (a.type === 'dream') tally.dream = state.round;
      if (a.type === 'signature') tally.signatures[a.unit] = (tally.signatures[a.unit] ?? 0) + 1;
      if (a.type === 'lever') tally.levers[a.lever] = (tally.levers[a.lever] ?? 0) + 1;
      if (a.type === 'use' && a.job) tally.levers[a.job] = (tally.levers[a.job] ?? 0) + 1;
      if (a.type === 'hand') tally.levers.hand = (tally.levers.hand ?? 0) + 1;
      if (a.type === 'cut') tally.levers.cut = (tally.levers.cut ?? 0) + 1;
      ({ state } = act(state, a));
    }
  }
  return {
    ...tally, state, result: state.over ?? 'stuck', why: state.why, extra: state.goal, rounds: state.round, grit: driver(state)?.hp ?? null,
    left: active(state, 'humans').length, heroesDown: state.units.filter((u) => sheet(u).side === 'fold' && u.out && !u.aboard).length,
  };
}

/** The squads a player could pick for a mission, as lists of heroes. */
export function squadsFor(id) {
  const { fixed, choose, from } = MISSIONS[id].squad;
  const pick = (list, n) => (n === 0 ? [[]] : list.flatMap((x, i) => pick(list.slice(i + 1), n - 1).map((rest) => [x, ...rest])));
  return pick(from, choose).map((heroes) => [...fixed, ...heroes]);
}
/**
 * The squads that lose every one of twelve careful battles, ringing in rounds 3 to 5 where they can. There should be none.
 * They wear only the grafts of their own campaign, because a player may skip ahead to it without the others.
 */
export const hopeless = (id) => squadsFor(id).filter((heroes) => ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some((seed) => playBattle(seed, { mission: id, heroes, farm: { plan: 'share', grafts: graftsBefore(id).filter((from) => campaignOf(from) === campaignOf(id)) }, care: 0.6, slip: 2, ring: 3 + (seed % 3) }).result === 'won'));

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const battles = Number(process.argv[2] ?? 100), mission = process.argv[3] ?? 'tool-yard', heroes = process.argv[4] ? process.argv[4].split(',') : null, farm = { plan: process.argv[5] || 'share', grafts: process.argv[7] === 'none' ? [] : graftsBefore(mission), tempers: tempersFrom(process.argv[8]) }, ring = Number(process.argv[6] ?? 5);
  if (!MISSIONS[mission]) throw new Error(`Choose a mission: ${Object.keys(MISSIONS).join(', ')}`);
  const players = {
    'careful, uses signatures': { care: 0.6, slip: 2 },
    'average, uses signatures': { care: 0.3, slip: 8 },
    'average, attacks only': { care: 0.3, slip: 8, signatures: false },
    'careless': { care: 0, slip: 22 },
  };
  for (const [name, player] of Object.entries(players)) {
    const played = Array.from({ length: battles }, (_, i) => playBattle(i + 1, { ...player, mission, heroes, farm, ring }));
    const won = played.filter((p) => p.result === 'won');
    const mean = (list, get) => (list.length ? (list.reduce((s, p) => s + get(p), 0) / list.length).toFixed(1) : '-');
    const uses = {};
    for (const p of played) for (const [k, n] of Object.entries({ ...p.signatures, ...p.levers })) uses[k] = (uses[k] ?? 0) + n / battles;
    console.log(`${name}: won ${Math.round((100 * won.length) / battles)}%, ${mean(won, (p) => p.rounds)} rounds, ${mean(won, (p) => p.heroesDown)} heroes down in a win, stuck ${played.filter((p) => p.result === 'stuck').length}`, Object.fromEntries(Object.entries(uses).map(([k, n]) => [k, n.toFixed(1)])));
    const lost = played.filter((p) => p.result === 'lost');
    if (MISSIONS[mission].bell && lost.length) console.log(`   lost: ${lost.filter((p) => p.why === 'fire').length} when the fire went out, with ${mean(lost.filter((p) => p.why === 'fire'), (p) => p.left)} men left; ${lost.filter((p) => p.why === 'boxer').length} with Boxer spent. Boxer keeps ${mean(won, (p) => p.grit)} Grit in a win.`);
  }
}
