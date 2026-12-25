// Every battle that can be played, by its id in src/campaign/missions.js.
//   terrain: one kind for each hex, from readPlan. Its length sets how tall the board is.
//   start:   [who, column, row]
//   waves:   [{ round, units: [who, column, row] }], arriving as the humans' turn of that round begins
//   before, after: scenes for src/ui/story.js
//   lines:   what is said during the battle, by moment: [[speaker, line], ...]. Each is said once.
//   ending:  { won, lost, why: {} } as [title, text], where `why` holds other endings by state.why
//   bell:    when and where the Thunderplough wakes, for missions that have it (see machine.js)
//   squad:   { fixed, choose, from, suggest, places }, for missions where the player picks who goes
//   light:   how much Light the squad starts with (2 unless it says), or null for a mission without the lantern.
//            { start, most } also changes the limit. { plan: true } follows the farm's plan from campaign 2,
//            and `lamps: true` adds 1 for each leg saved in The Cap
//   worn:    { hero: { hp } }, what is different about a hero for this mission, such as Boxer's 12 Grit
//   props:   things that can be broken, [[kind, column, row, hp?]], or a function of state.farm. See company.js
//   choice:  something the farm decides after the first win: { id, ask, options, after }. See src/missions/timber-road.js
//   goal:    the mission's own data, copied into state.goal
//   words:   (`prologue` and `epilogue` are scenes somewhere else, told before `before` and after `after`:
//            { place, cast, stand, lying, scene, flicker }, where `place` is a name in SCENERY in src/render/lit.js)
//            { place, before, after, lines, ... } the story, from src/missions/
//   rules:   what makes it more than a plain fight. All optional. `tell` is { say, hurt, heal, end, join, clear, leave }:
//     settle(state, tell)        ends the battle when the goal is met; without it, the last human to run ends it
//     moved(state, unit, tell)   someone ended a move          gone(state, unit, tell)   someone is leaving the board
//     newRound / squadDone / humansTurn / roundOver (state, tell)   the clock. squadDone is before charges and waves
//     job(state, unit)           { name, small } if this hero has a job to do here, or a list with an `id` each;
//                                work(state, unit, tell, job) does it
//     chore(state, unit)         the same as job, for a human. `order` decides when he does it, with { type: 'use' }
//     inTheWay(state)            cells that something is parked on
//     rooted(state, unit)        someone who can't walk
//     propBroke(state, prop, tell)   a stack, a leg or the mill has just broken
//     kept(state)                what a win saves for later: { stone, beams, legs }
//     burden(state, unit)        Stride lost to whatever they carry
//     lure(state, unit), handsFull(state, unit), prize(state, target), order(state, unit)   how the humans think
//     canMeddle(state, unit, cell), meddle(state, unit, tell)   what a human can do here besides hitting
//     goalText(state), hint(state), marks(state)               what the player is told and shown
import { BELL } from './bell.js';
import { START, TERRAIN } from './toolyard.js';
import { FALLING_IRON } from '../missions/falling-iron.js';
import { GATEHOUSE } from '../missions/gatehouse.js';
import { THE_DEED } from '../missions/the-deed.js';
import { THRESHING_FLOOR } from '../missions/threshing-floor.js';
import { LONG_BARN } from '../missions/long-barn.js';
import { MARKET_WAGON } from '../missions/market-wagon.js';
import { CHALK_QUARRY } from '../missions/chalk-quarry.js';
import { STAKES } from '../missions/stakes-in-the-hill.js';
import { THE_CAP } from '../missions/the-cap.js';
import { TIMBER_ROAD } from '../missions/timber-road.js';
import { TOOL_YARD_WORDS } from '../missions/tool-yard.js';

export const MISSIONS = {
  'long-barn': LONG_BARN,
  'falling-iron': FALLING_IRON,
  'tool-yard': { id: 'tool-yard', terrain: TERRAIN, start: START, words: TOOL_YARD_WORDS },
  'market-wagon': MARKET_WAGON,
  gatehouse: GATEHOUSE,
  'threshing-floor': THRESHING_FLOOR,
  'the-bell': BELL,
  'stakes-in-the-hill': STAKES,
  'chalk-quarry': CHALK_QUARRY,
  'timber-road': TIMBER_ROAD,
  'the-cap': THE_CAP,
  'the-deed': THE_DEED,
};

/** The opening positions for a mission where the player picked these heroes. */
export function startWith(id, heroes) {
  const { start, squad } = MISSIONS[id];
  return [...heroes.map((hero, i) => [hero, ...squad.places[i]]), ...start.slice(squad.places.length)];
}
