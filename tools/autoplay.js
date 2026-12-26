// Plays the battle by itself, many times, to check the balance:
//   node tools/autoplay.js [battles] [mission] [heroes,with,commas] [share|store] [round to ring in] [earned|none] [first|second|none|boxer=push,nettle=back]
// The squad wears the grafts that earlier missions give, as a real player's would, unless you say `none`.
// The last choice is the heroes' tempers: everybody's first one, everybody's second, nobody's, or a list. Nobody's is the default.
// The player itself is in src/watch/player.js.
import { pathToFileURL } from 'node:url';
import { driver } from '../src/battle/machine.js';
import { nextHumanAction } from '../src/battle/ai.js';
import { MISSIONS, startWith } from '../src/battle/missions.js';
import { act, active, createBattle, sheet } from '../src/battle/rules.js';
import { CAMPAIGNS } from '../src/campaign/missions.js';
import { seeded } from '../src/battle/random.js';
import { decide, graftsBefore, tempersFrom } from '../src/watch/player.js';

export { decide, graftsBefore, tempersFrom };

const campaignOf = (mission) => CAMPAIGNS.find((c) => c.missions.some((m) => m.id === mission));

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
