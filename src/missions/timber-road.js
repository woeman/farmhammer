// Campaign 2, mission 3: The Timber Road. The design is docs/campaign-2/3-timber-road.md.
// Walk beside the wagon and it rolls home. Afterwards the farm decides what the mill's light is for.
import { cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, sideOf, unitAt } from '../battle/units.js';

const terrain = readPlan(`
  # . . . . . #
  . . ~ . ~ . .
  # . . . . . #
  . B . . . B .
  # . ~ . ~ . #
  . . . . . . .
  # . . . . . #
  . . B . B . .
  . . . . . . .`);

const ROAD = 3, BEAMS = 6, NEEDED = 2;
const pony = ({ goal }) => cellAt(ROAD, goal.at), wagon = ({ goal }) => cellAt(ROAD, goal.at + 1);
const ahead = ({ goal }) => (goal.at ? cellAt(ROAD, goal.at - 1) : null);
const escorted = (state) => active(state, 'fold').some((u) => distance(u.cell, pony(state)) === 1 || distance(u.cell, wagon(state)) === 1);

export const TIMBER_ROAD = {
  id: 'timber-road',
  terrain,
  squad: { fixed: [], choose: 4, from: ['boxer', 'tallow', 'nettle', 'pockets', 'quill', 'clarion', 'marrow'], suggest: ['boxer', 'tallow', 'nettle', 'pockets'], places: [[2, 6], [4, 6], [2, 8], [4, 8]], note: 'Nettle, Marrow and Pockets are best against a tractor.' },
  start: [['boxer', 2, 6], ['tallow', 4, 6], ['nettle', 2, 8], ['pockets', 4, 8], ['chainman', 2, 2], ['chainman', 4, 2], ['navvy', 3, 3], ['chainman', 3, 2]],
  waves: [
    { round: 2, units: [['navvy', 0, 3], ['navvy', 6, 3], ['surveyor', 4, 0]] },
    { round: 3, units: [['tractor', 3, 0], ['navvy', 2, 0], ['navvy', 4, 0]] },
    { round: 4, units: [['navvy', 0, 3], ['chainman', 6, 3]] },
    { round: 5, units: [['navvy', 0, 5], ['navvy', 6, 5], ['chainman', 3, 0]] },
  ],
  light: { start: 0, most: 4 },
  worn: { boxer: { hp: 12 } },
  goal: { at: 6, beams: BEAMS }, // `at` is the pony's row. The wagon is one row behind.

  rules: {
    inTheWay: (state) => [pony(state), wagon(state)],
    settle(state, { end }) {
      if (state.goal.beams < NEEDED) end('lost', 'beams'); else if (state.goal.at === 0) end('won');
    },
    squadDone(state, { say, end, clear }) {
      if (!escorted(state)) { say('idle'); return; }
      const next = ahead(state), someone = unitAt(state, next);
      if (someone && sideOf(someone) === 'humans') { say('halt', { unit: someone.id }); return; }
      clear(next);
      state.goal.at--;
      say('roll', { at: state.goal.at });
      if (!state.goal.at) end('won');
    },
    /** Anyone on foot beside the wagon can throw a beam off. */
    canMeddle: (state, unit, cell) => unit.kind !== 'tractor' && state.goal.beams > 0 && distance(cell, wagon(state)) === 1,
    meddle(state, unit, { say, end }) {
      state.goal.beams--;
      say('beam', { unit: unit.id, left: state.goal.beams });
      if (state.goal.beams < NEEDED) end('lost', 'beams');
    },
    /** Navvies want the timber. The tractor wants the road, unless a hero beside it leads it off. */
    lure(state, unit) {
      if (unit.kind === 'navvy') return [wagon(state)];
      if (unit.kind !== 'tractor') return null;
      const led = active(state, 'fold').some((u) => u.cell % 7 !== ROAD && distance(u.cell, unit.cell) === 1);
      return led ? null : [ahead(state) ?? pony(state)];
    },
    kept: ({ goal }) => ({ beams: goal.beams }),
    goalText: ({ goal }) => `${goal.beams} ${goal.beams === 1 ? 'beam' : 'beams'} on the wagon. ${goal.at} ${goal.at === 1 ? 'hex' : 'hexes'} to go`,
    urgent: ({ goal }) => goal.beams <= 3,
    hint(state) {
      const next = ahead(state), someone = next !== null && unitAt(state, next);
      if (someone && sideOf(someone) === 'humans') return 'Someone is in the road. The wagon can\'t roll until they are gone.';
      if (state.round === 1) return 'End the turn with a hero beside Thimble or the wagon, and it rolls 1 hex up the road.';
      return escorted(state) ? null : 'Nobody is with the wagon. It only rolls with a hero beside it.';
    },
    signs: (state) => [
      { id: 'timber', kind: 'timber', at: state.goal.at, beams: state.goal.beams, text: `${state.goal.beams} beams` },
      ahead(state) !== null && { id: 'next', kind: 'next', cell: ahead(state) },
    ].filter(Boolean),
  },

  words: {
    place: 'The timber road', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Bring the wagon home.', 'It rolls 1 hex up the road when you end the turn with a hero beside Thimble or the wagon.'],
      ['Keep the road clear.', 'Anyone from the Company standing on the outlined hex stops it. A hero there just steps aside.'],
      ['Guard the beams.', 'A man beside the wagon can throw one off. You need 2, and more make the mill stronger later.'],
      ['Chainmen', 'hitch whoever they hit, who then has 2 less Stride. The steam tractor can\'t be scared or pushed.'],
    ],
    cast: ['boxer', 'nettle', 'pockets', 'quill'],
    before: [
      'Six long beams on the wagon that once carried animals to market. The word MARKET has been painted over. It now says MILL.',
      ['Thimble', 'I want it known that I hate this wagon.'],
      ['Thimble', 'I also want it known that I asked to pull it. It\'s going somewhere good now.'],
      ['Pockets', 'I put the wheels back on. All eight pins. I counted them in, which hurt.'],
      ['Quill', 'Six beams. I need two. I would very much like six.'],
      ['Nettle', 'What\'s that thumping?'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Chainman', 'Road\'s closed for improvement!'] },
      { on: (e) => e.type === 'start', say: ['Nettle', 'So\'s your face.'] },
      { on: (e) => e.type === 'hitch', say: ['Tallow', 'They\'ve got a chain on you! Go slow, we\'ll come to you!'], teaches: true },
      { on: (e) => e.type === 'beam', say: ['Thimble', 'That\'s coming out of somebody\'s sail!'] },
      { on: (e, s) => e.type === 'wave' && s.round === 3, say: ['Boxer', 'It\'s pulling all that by itself.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 3, say: ['Pockets', 'It\'s got a boiler, big lad. It hasn\'t got a heart. Watch.'] },
      { on: (e, s, u) => e.type === 'run' && u.kind === 'tractor', say: ['Tractor driver', 'She was on hire! There\'s a DEPOSIT!'] },
      { on: (e) => e.type === 'roll' && e.at === 2, say: ['Thimble', 'I can smell the hill! Don\'t anybody stop!'] },
      { on: (e, s) => e.type === 'over' && e.result === 'won' && s.goal.beams === BEAMS, say: ['Thimble', 'Six! All six! Somebody tell Quill to sit down first!'] },
      { on: (e, s) => e.type === 'over' && e.result === 'won' && s.goal.beams < BEAMS, say: ['Thimble', 'It\'s enough. She said it only had to be enough.'] },
    ],
    castAfter: ['boxer', 'tallow', 'quill', 'gilt'], placeAfter: 'barn-awake',
    after: [
      'The long barn, at night. The wagon stands inside, dripping. Quill has drawn the mill on the wall in chalk, taller than Boxer. Everyone is there.',
      ['Quill', 'It will make light every hour the wind blows. A pipe to every stall. Nobody has to ask.'],
      ['Augusta Gilt', 'And the night the wind drops? We all remember the Bell. We used a month in a night.'],
      ['Augusta Gilt', 'Put it by. A cistern under the floor. Then when they come, and they will, we\'re ready.'],
      ['Quill', 'A thing you keep in a hole isn\'t light. It\'s just something you own.'],
      ['Augusta Gilt', 'A thing you\'ve used up isn\'t anything. I\'ve got sixty-three to keep alive, Quill.'],
      ['Quill', 'So have I!'],
      'It is the first time anybody has heard her shout. Nobody speaks. They both look at Boxer.',
      ['Boxer', 'I think you\'re both right. I don\'t know what you do when that happens.'],
      ['Tallow', 'You vote. And then you help, whichever it is.'],
    ],
    glimpse: 'A barn full of animals, and two of them shouting. We can\'t hear the words. Behind them, on the wall, there is a drawing of a mill. It is very old, and it is very like Quill\'s.',
    won: ['Home, and dripping', 'The timber is in the barn, and the drawing on the wall is starting to look possible.'],
    lost: { beams: ['Not enough timber', 'One beam won\'t make a sail. The road is still there, and so is the wood. Try again.'], '': ['Back to the barn', 'The squad is bruised, not beaten, and Thimble has asked to go again.'] },
  },

  /** The farm's plan. It stays for the rest of the campaign. */
  choice: {
    id: 'plan',
    ask: 'An empty bucket, and you hold the last nail. What is the mill\'s light for?',
    small: 'The farm keeps this plan until you start The Windmill again.',
    options: [
      { id: 'share', name: 'Share it', who: 'Quill\'s plan', line: 'Light for everyone, as it comes.', effects: ['Start each battle with 4 Light', 'The Thunderplough loses 1 Strain every round'] },
      { id: 'store', name: 'Store it', who: 'Gilt\'s plan', line: 'Light put by, for the worst night.', effects: ['Start with 2 Light, and open the store once a battle for 4 more', 'The Thunderplough starts stronger'] },
    ],
    after: {
      share: [
        ['Tattle', 'Thirty-nine for sharing! Twenty-five for storing! The farm has spoken!'],
        ['Augusta Gilt', 'Then we share it, and I\'ll make sure it works. Give me the pipe plan.'],
        ['Augusta Gilt', 'One plan, and everybody behind it. Half a mill is no use to anyone.'],
        'Tallow is still looking into the bucket. Her lips are moving. She starts again from the beginning.',
      ],
      store: [
        ['Tattle', 'Forty for storing! Twenty-four for sharing! The farm has spoken!'],
        ['Quill', 'Then I\'ll build you the best cistern you ever saw. I\'ll need more stone.'],
        ['Augusta Gilt', 'One plan, and everybody behind it. Half a mill is no use to anyone.'],
        'Tallow is still looking into the bucket. Her lips are moving. She starts again from the beginning.',
      ],
    },
  },
};
