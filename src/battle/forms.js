// How far each creature has come from the farm animal it was. This is only about looks: no rule asks.
//
// Everyone starts plain, with no iron at all, and changes for good at certain missions. A mission always shows them as they were at that point in the
// story, even when it is played again, so nothing about it needs saving. Anyone who is not listed has no stages. The figures are in scene/wardrobe.js, dressed from scene/regalia.js and scene/augments.js.
import { CAMPAIGNS } from '../campaign/missions.js';
import { isNight } from './night.js';

/** What a hero's stages are called, and the first mission that they are seen in. */
export const STAGES = {
  boxer: [['First Iron', 'falling-iron'], ['Kindled Heart', 'gatehouse'], ['Broad Back', 'stakes-in-the-hill'], ['The Lit Eye', 'company-camp'], ['The Whole Horse', 'the-amber-wood']],
  // These follow their grafts: each stage is seen from the mission after the one that wins it. See battle/grafts.js.
  tallow: [['Lambing Lamp', 'tool-yard'], ['Shepherd\'s Glass', 'chalk-quarry'], ['Long Crook', 'the-bill'], ['The Whole Flock', 'the-open-gate']],
  nettle: [['Drover\'s Knee', 'market-wagon'], ['Carter\'s Bell', 'the-cap'], ['Lamplighter\'s Eye', 'the-treadwheel'], ['The Whole Goat', 'the-open-gate']],
  quill: [['Weathercock Eye', 'threshing-floor'], ['Long Road Boots', 'the-amber-wood'], ['Passed Flame', 'the-open-gate'], ['The Whole Goose', 'the-last-furrow']],
  pockets: [['Cellar Ear', 'the-bell'], ['Burglar\'s Wrist', 'ring-it-yourself'], ['Honest Weight', 'the-low-road'], ['The Whole Rat', 'the-open-gate']],
  clarion: [['Bell Throat', 'the-deed'], ['Gale Spurs', 'black-smoke'], ['True Hour', 'the-last-furrow'], ['The Whole Dawn', 'the-farmhouse']],
  marrow: [['Quarry Shoes', 'timber-road'], ['Quiet Heart', 'the-count'], ['Listening Post', 'the-farmhouse'], ['The Whole Herd', 'the-farmhouse']],
  // The Squire's men come to work in what they own, until the iron falls on his land as well. Everybody after them was issued with theirs.
  hand: [['Squire\'s Iron', 'tool-yard']],
  foreman: [['Squire\'s Iron', 'tool-yard']],
  gateman: [['Squire\'s Iron', 'tool-yard']],
  fowler: [['Squire\'s Iron', 'tool-yard']],
};

const ORDER = CAMPAIGNS.flatMap(({ missions }) => missions.map(({ id }) => id));

/** A hero's stage in a mission, from 0. Nothing for somebody without stages, or where everyone is at their last one: on the title screen and the Night Rota. */
export function formIn(kind, mission) {
  const now = ORDER.indexOf(mission);
  if (!STAGES[kind] || now < 0 || isNight(mission)) return undefined;
  return STAGES[kind].filter(([, from]) => ORDER.indexOf(from) <= now).length;
}
