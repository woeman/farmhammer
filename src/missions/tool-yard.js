// The story round campaign 1, mission 3. Its map is src/battle/toolyard.js, its design docs/campaign-1/3-tool-yard.md.
import { active } from '../battle/units.js';

export const TOOL_YARD_WORDS = {
  place: 'The Tool Yard', turn: 'The Deedholders', enemies: 'The Deedholders are moving.',
  cast: ['boxer', 'tallow', 'nettle', 'quill'], castAfter: ['boxer', 'tallow', 'quill', 'gilt'],
  before: [
    'Three nights later. The squad crouches behind the yard wall. Beyond it, lanterns, and the scrape of a man sharpening something that belongs to somebody else.',
    ['Quill', 'Forty-one tools. I have used all of them. I have never been allowed to put one down.'],
    ['Nettle', 'What does that mean?'],
    ['Quill', 'It means that at the end of the day they are taken out of our hands and counted.'],
    ['Boxer', 'They count the tools?'],
    ['Quill', 'Every night.'],
    ['Tallow', 'I count us. Nobody asked me to.'],
    ['Nettle', 'Right. Now I\'m cross. Which one do I hit?'],
    ['Tallow', 'The one next to Boxer. Always the one next to Boxer. Stay close, all of you.'],
  ],
  lines: [
    { on: (e) => e.type === 'start', say: ['Foreman', 'Steady, lads. It\'s livestock. It\'s just... upright livestock.'] },
    { on: (e) => e.type === 'strike' && e.parts.some(([label]) => label === 'Shoulder to Shoulder'), say: ['Boxer', 'It\'s easier with two. Most things are.'], teaches: true },
    { on: (e) => e.type === 'run', say: ['Nettle', 'He ran! They RUN? Nobody told me they run!'] },
    { on: (e) => e.type === 'hurt' && e.cause === 'panic', say: ['Quill', 'It spreads. Two hexes, approximately. Two hexes exactly.'], teaches: true },
    { on: (e) => e.type === 'panic' && e.holding.length > 0, say: ['Tallow', 'That foreman\'s holding them together. Move him and the rest will go.'], teaches: true },
    { on: (e, s, u) => e.type === 'run' && u.kind === 'foreman', say: ['Foreman', 'I told the Squire. I said, one day they\'ll look at the hammers and then at us.'] },
    { on: (e, s) => e.type === 'run' && active(s, 'humans').length === 2, say: ['Hired Hand', 'Is it just us? Tell me it isn\'t just us.'] },
    { on: (e) => e.type === 'over' && e.result === 'won', say: ['Boxer', 'Mind the step. Somebody could trip on all these hats.'] },
  ],
  after: [
    'Inside the tool shed. Forty-one tools on forty-one hooks. Boxer takes down a long sledgehammer and stands there holding it.',
    ['Tallow', 'You\'ve used that one for years.'],
    ['Boxer', 'It\'s lighter.'],
    ['Augusta Gilt', 'Nobody takes these from us again. So let\'s not leave them lying about.'],
    ['Augusta Gilt', 'One shed, one list. You want a spade, you sign for a spade. Then we always know.'],
    ['Quill', 'I like a list.'],
    ['Tallow', 'Fifty-one, fifty-two... Quiet, please. Fifty-four.'],
    ['Tallow', 'We\'re seven short. While we were in here, somebody was in the barn.'],
  ],
  glimpse: 'A shed wall with tools hung by size, and a chalk outline round each. The largest outline has no tool in it. It is as tall as the wall, and it has four legs.',
  help: [
    ['Make them run.', 'At 0 Nerve a human bolts, and every human within 2 hexes loses 1 Nerve. A Foreman stops that for himself and whoever is next to him.'],
    ['Stand together.', 'Each other animal next to your target adds 1 damage, up to 2.'],
    ['Use the yard.', 'Bales, the cart and the trough take 2 off shots from beyond them. The raised step adds 1 to hits downhill. Broken ground is slow.'],
    ['Mind the Light.', 'It pays for signatures. You gain some each round, and 1 for each human who runs. If the lantern\'s keeper falls, walk someone onto that hex to pick it up.'],
  ],
  won: ['The yard is ours', 'The last lantern bobs away down the lane. Nobody is hurt, and nobody is coming back for the keys.'],
  lost: { '': ['Back to the barn', 'The squad is bruised, not beaten. The tools will still be there tomorrow night.'] },
};
