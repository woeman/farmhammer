// Every battle that can be played, by its id in src/campaign/missions.js.
//   terrain: one kind for each hex, from readPlan. Its length sets how tall the board is.
//   start:   [who, column, row], and after that what is different about this one, such as { name: 'Deacon' }
//   waves:   [{ round, units: [who, column, row] }], arriving as the humans' turn of that round begins
//   reserves: more waves, only for a player who has found most of the grafts (see SEASONED in rules.js)
//   before, after: scenes for src/ui/story.js
//   lines:   what is said during the battle, by moment: [[speaker, line], ...]. Each is said once.
//   ending:  { won, lost, why: {} } as [title, text], where `why` holds other endings by state.why
//   bell:    when and where the Thunderplough wakes, for missions that have it (see machine.js), or a function of state.farm:
//            { round, earliest, at, fire, mayRemain }, and any of: strain, what it starts with; ease, Strain falls by 1 each round;
//            counts, the only kind that has to be gone when the fire is; rope, the first round the squad may ring it themselves;
//            rest, Boxer's Grit in the harness for each round he slept
//   squad:   { fixed, choose, from, suggest, places }, for missions where the player picks who goes
//   light:   how much Light the squad starts with (2 unless it says), or null for a mission without the lantern.
//            { start, most } also changes the limit. { plan: true } follows the farm's plan from campaign 2,
//            and `lamps: true` adds 1 for each leg saved in The Cap. `share`, `store` and `gives` change what each plan starts with
//            and what the store holds
//   skull:   false where Gilt has the skull. There is no lantern then, and no Major's Dream, but still 1 Light a round
//   lamp:    who starts with Damson's lamp, or null when the lantern is somewhere on the board. See lamp.js
//   worn:    { hero: { hp } }, what is different about a hero for this mission, such as Boxer's 12 Grit
//   props:   things that can be broken, [[kind, column, row, hp?]], or a function of state.farm. See company.js
//   choice:  something the farm decides after the first win: { id, ask, options, after }. See src/missions/timber-road.js
//   goal:    the mission's own data, copied into state.goal
//   words:   (`prologue` and `epilogue` are scenes somewhere else, told before `before` and after `after`:
//            { place, cast, stand, lying, scene, flicker }, where `place` is a name in SCENERY in src/render/lit.js)
//            { place, before, after, lines, ... } the story, from src/missions/
//   rules:   what makes it more than a plain fight. All optional. `tell` is { say, hurt, heal, end, join, clear, leave, wake, arrivals }:
//     setUp(state, tell)         arranges the board before the player sees it
//     openStore(state, tell)     what the farm's store does here, instead of giving Light; storeText says so on the button
//     pullers(state)             who is on a rope
//     named(unit)                someone whose name is always over their head
//     settle(state, tell)        ends the battle when the goal is met; without it, the last human to run ends it
//     moved(state, unit, tell, path)   someone ended a move          gone(state, unit, tell)   someone is leaving the board
//     newRound / squadDone / humansTurn / roundOver (state, tell)   the clock. squadDone is before charges and waves
//     job(state, unit)           { name, small } if this hero has a job to do here, or a list with an `id` each;
//                                work(state, unit, tell, job) does it
//     chore(state, unit)         the same as job, for a human. `order` decides when he does it, with { type: 'use' }
//     inTheWay(state)            cells that something is parked on
//     rooted(state, unit)        someone who can't walk
//     propBroke(state, prop, tell)   a stack, a leg or the mill has just broken
//     propHolds(state, prop, tell)   says yes when something that should have broken did not
//     withstood(state, unit, tell)   a hero hit this human, who is still here
//     woken(state, tell)             the bell has tolled
//     kept(state)                what a win saves for later: { stone, beams, legs }
//     burden(state, unit)        Stride lost to whatever they carry
//     lure(state, unit), handsFull(state, unit), prize(state, target)   how the humans think
//     order(state, unit, { walkMap, reachable })               the next action for this human, or nothing to let them think
//     goalText(state), hint(state), signs(state)               what the player is told and shown
//     blast(state, cell)         what the mission will do to a hero on this hex next turn, if anything
//     creaks(state, cell)        a loud floorboard. Heroes walk round these when they can
//     engine(state)              where the Thunderplough is, when somebody else has it: { cell, strain }
//     quiet(state)               nobody will hit back yet      careful(state)   what to say before a turn ends badly
//     dark(state)                there is no Light yet, so nothing about it is shown
//     skip                       { text, ask, about, yes } for a battle that is all lessons: a button that wins it at once
//     lesson(state)              { id, title, text, light, shows } a word to explain now. The game waits. `shows` gives marks for the board,
//                                and `light` makes the lamps at the top glow
//     point(state, { chosen, aiming, plan })   what to tap next: { cell, text } or { signature: true }. `plan` is a list of actions
//     canMeddle(state, unit, cell), meddle(state, unit, tell)   what a human can do here besides hitting
import { BELL } from './bell.js';
import { START, TERRAIN } from './toolyard.js';
import { BLACK_SMOKE } from '../missions/black-smoke.js';
import { COMPANY_CAMP } from '../missions/company-camp.js';
import { THE_COUNT } from '../missions/count.js';
import { THE_AMBER_WOOD } from '../missions/the-amber-wood.js';
import { THE_FARMHOUSE } from '../missions/the-farmhouse.js';
import { THE_LAST_FURROW } from '../missions/the-last-furrow.js';
import { THE_OPEN_GATE } from '../missions/the-open-gate.js';
import { THE_LAMP_ROUND } from '../missions/lamp-round.js';
import { THE_LOW_ROAD } from '../missions/low-road.js';
import { THE_TREADWHEEL } from '../missions/treadwheel.js';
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
import { RING_IT_YOURSELF } from '../missions/ring-it-yourself.js';
import { THE_BILL } from '../missions/the-bill.js';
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
  'black-smoke': BLACK_SMOKE,
  'company-camp': COMPANY_CAMP,
  'ring-it-yourself': RING_IT_YOURSELF,
  'the-bill': THE_BILL,
  'the-lamp-round': THE_LAMP_ROUND,
  'the-treadwheel': THE_TREADWHEEL,
  'the-count': THE_COUNT,
  'the-low-road': THE_LOW_ROAD,
  'the-amber-wood': THE_AMBER_WOOD,
  'the-open-gate': THE_OPEN_GATE,
  'the-last-furrow': THE_LAST_FURROW,
  'the-farmhouse': THE_FARMHOUSE,
};

/** The opening positions for a mission where the player picked these heroes. */
export function startWith(id, heroes) {
  const { start, squad } = MISSIONS[id];
  return [...heroes.map((hero, i) => [hero, ...squad.places[i]]), ...start.slice(squad.places.length)];
}
