// Thinks for the squad away from the page, so that the picture never waits for it. watch.js talks to it, and can also use it without a worker.
import { nextHumanAction } from '../battle/ai.js';
import { MISSIONS, startWith } from '../battle/missions.js';
import { dealHour, isNight, readNight } from '../battle/night.js';
import { seeded } from '../battle/random.js';
import { act, createBattle, useBoard } from '../battle/rules.js';
import { decide, graftsBefore } from './player.js';

/** Whoever is playing each battle, by the chapter's id: { random, player }. The next chapter is opened while the last is still on. */
const minds = new Map();

/** Makes sure this side of the wall has the Night Rota's battle as well. */
const deal = (id) => { if (isNight(id) && !MISSIONS[id]) { const { key, hour } = readNight(id); dealHour(key, hour); } };

/**
 * The battle a chapter starts with. `from` is the round it is joined in: the ones before it are played here, by the same player, and nobody sees them.
 * { id, mission, heroes, grafts, tempers, plan, from, seed, player }
 */
export function open({ id, mission, heroes = null, grafts = graftsBefore(mission), tempers = {}, plan = 'share', night = null, from = 1, seed = 1, player: how = {} }) {
  deal(mission);
  const mind = { random: seeded(seed), player: how };
  minds.set(id, mind);
  let state = createBattle(mission, heroes ? startWith(mission, heroes) : undefined, { plan, grafts, tempers, ...(night && { night }) });
  while (!state.over && (state.round < from || state.turn !== 'fold')) state = step(state, mind);
  return state;
}
/** Plays one order of either side. */
export function step(state, { random, player }) {
  for (const action of state.turn === 'humans' ? [nextHumanAction(state)] : decide(state, random, player)) if (!state.over) state = act(state, action).state;
  return state;
}
export function think(state, id) {
  const { random, player } = minds.get(id);
  deal(state.mission);
  useBoard(state);
  return decide(state, random, player);
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = ({ data: { n, open: chapter, state, id } }) => {
    try { postMessage({ n, answer: chapter ? open(chapter) : think(state, id) }); } catch (error) { postMessage({ n, error: String(error) }); }
  };
}
