// The Bell: campaign 1, mission 7. The battle where the Thunderplough wakes.
// It starts on 11 rows. The last two are dark until the machine lights them.
import { readPlan } from './plan.js';

export const BELL = {
  id: 'the-bell',
  terrain: readPlan(`
    . . . . . . .
    . B . . . B .
    . . . . . . .
    . . # . # . .
    . . . . . . .
    ~ . . . . . ~
    . B . ^ . B .
    . . . . . . .
    . . ~ . ~ . .
    . . . . . . .
    . . . . . . .
    x x x x x x x
    x x x x x x x`),
  start: [
    ['boxer', 3, 9], ['tallow', 3, 10], ['nettle', 2, 10], ['quill', 4, 10],
    ['hand', 1, 2], ['hand', 3, 1], ['hand', 5, 2], ['hand', 2, 2], ['gateman', 3, 2], ['gateman', 4, 2],
    ['fowler', 1, 0], ['fowler', 5, 0], ['foreman', 3, 0],
  ],
  // The last two waves come through the side hedges, close enough to reach the machine's legs.
  waves: [
    { round: 3, units: [['hand', 1, 2], ['hand', 3, 2], ['hand', 5, 2], ['gateman', 2, 2], ['fowler', 4, 2], ['hand', 0, 6], ['hand', 6, 6]] },
    { round: 4, units: [['hand', 0, 8], ['hand', 6, 8], ['hand', 0, 6], ['gateman', 6, 6], ['fowler', 3, 3], ['fowler', 3, 4]] },
    { round: 5, units: [['hand', 0, 7], ['gateman', 6, 7], ['hand', 6, 9], ['hand', 0, 9], ['foreman', 3, 4], ['gateman', 0, 5]] },
  ],
  bell: { round: 3, earliest: 2, at: [3, 11], fire: 4, mayRemain: 3 },

  cast: ['boxer', 'tallow', 'nettle', 'pockets', 'clarion'],
  castAfter: ['boxer', 'tallow', 'nettle', 'quill', 'gilt', 'marrow'], lyingAfter: ['boxer'], standAfter: [[3, 7], [2, 7], [4, 7], [2, 5], [3, 5], [4, 5]],
  glimpse: 'A stall with a big horse asleep in it, and a harness on the wall. A stranger in a good coat is counting his hooves, and writing the number down.',
  before: [
    'The long pasture at night. The whole far hedge is lanterns. Behind the squad, the farm is awake and nobody is speaking.',
    ['Clarion', 'I make it twenty-eight. I would like to make it fewer.'],
    ['Pockets', 'He\'s sold the silver. He\'s sold the CHAIRS. He\'s standing up to eat.'],
    ['Tallow', 'Boxer. You went down to it again last night.'],
    ['Boxer', 'I tried the harness. It fits.'],
    ['Tallow', 'Did it wake?'],
    ['Boxer', 'No. I don\'t think it wakes for one.'],
    ['Nettle', 'Then we do it the usual way. Shoulder to shoulder. Come on, big lad.'],
  ],
  after: [
    'Dawn. The Thunderplough has stopped in the pasture with a long furrow behind it. The stable door in its chest is open. Boxer is on his knees in the harness.',
    ['Nettle', 'You did it! You enormous, wonderful... Boxer?'],
    ['Boxer', 'Did everyone get back?'],
    ['Tallow', 'Everyone. Sixty-three. You can let go now.'],
    ['Boxer', 'I can\'t find the buckle.'],
    'It takes four of them to carry him. Nobody says how light he is.',
    ['Quill', 'It took its strength from him. I should have measured that first.'],
    ['Augusta Gilt', 'He saved every one of us. And we spent a month of light in a night.'],
    ['Augusta Gilt', 'So we save it. A little from everyone, put by, for the night we need him again.'],
    ['Marrow', 'Need him.'],
    ['Augusta Gilt', 'Need it. I meant it.'],
  ],
  lines: {
    start: [['Squire Thrale', 'Double pay for whoever brings me that skull!']],
    round2: [['Quill', 'We can\'t win this. I have checked it three ways.'], ['Boxer', 'Then we\'ll do it a fourth way. Stay close.']],
    bell: [['Foreman', 'What was that?']],
    harness: [['Boxer', 'It\'s asking for me. I\'ll not be long.']],
    arrive: [['Nettle', 'Oh, you BEAUTY.']],
    lever: [['Boxer', 'It\'s heavy. It\'s all right. I know how to pull heavy.']],
    chain: [['Tallow', 'They\'re chaining the legs! Get them off him!']],
    strain: [['Tallow', 'Boxer, ease off! It\'ll take whatever you give it!'], ['Boxer', 'I\'ve got a bit more.']],
    choke: [['Quill', 'It\'s choked! Give it a round, it needs air!']],
    lastFire: [['Nettle', 'The fire\'s going down! Finish it!']],
    gaveUp: [['Hired Hand', 'How many of us are there? ...Right. Night, all.']],
    wentOut: [['Tallow', 'He\'s cold. Everyone to Boxer. We\'ll come back to this.']],
  },
  ending: {
    won: ['The pasture is ours', 'Every man for ten miles is walking home. The machine stands in its own furrow, ticking as it cools.'],
    lost: ['Back to the barn', 'The squad is carried home before the men can close in. The field will still be there tomorrow night.'],
    why: {
      boxer: ['Boxer lets go', 'The harness gave him back before it took too much. Ease the Strain, and cut the chains sooner.'],
      fire: ['The fire goes out', 'Too many men were still standing when the furnace went cold. No more than 3 can be left.'],
    },
  },
};
