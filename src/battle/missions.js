// Every battle that can be played, by its id in src/campaign/missions.js.
//   terrain: one kind for each hex, from readPlan. Its length sets how tall the board is.
//   start:   [who, column, row]
//   waves:   [{ round, units: [who, column, row] }], arriving as the humans' turn of that round begins
//   before, after: scenes for src/ui/story.js
//   lines:   what is said during the battle, by moment: [[speaker, line], ...]. Each is said once.
//   ending:  { won, lost, why: {} } as [title, text], where `why` holds other endings by state.why
//   bell:    when and where the Thunderplough wakes, for missions that have it (see machine.js)
import { BELL } from './bell.js';
import { START, TERRAIN } from './toolyard.js';

export const MISSIONS = {
  'tool-yard': { id: 'tool-yard', terrain: TERRAIN, start: START,
    ending: {
      won: ['The yard is ours', 'The last lantern bobs away down the lane. Nobody is hurt, and nobody is coming back for the keys.'],
      lost: ['Back to the barn', 'The squad is bruised, not beaten. The tools will still be there tomorrow night.'],
    } },
  'the-bell': BELL,
};
