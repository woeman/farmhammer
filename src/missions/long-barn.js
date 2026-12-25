// Campaign 1, mission 1: The Long Barn. The design is docs/campaign-1/1-long-barn.md.
// It teaches one thing at a time, and cannot be lost.
import { cellAt } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, find } from '../battle/units.js';

const terrain = readPlan(`
  # # . ^ . # #
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  # # . . . # #`);

const START = [3, 8];
/** What to do, in order. `figures` rise when the step begins, and beating them all ends it. */
const STEPS = [
  { reach: [3, 6], goal: 'Walk to the light', hint: 'Tap Boxer, then tap the hex with the light.' },
  { figures: [['straw', 3, 4]], goal: 'Knock down the straw figure', hint: 'Tap Boxer, then tap the figure to see the hit. Tap it again to do it.' },
  { figures: [['straw', 2, 3], ['straw', 4, 3]], goal: 'Knock down both', hint: 'These two hit back. When Boxer has moved and hit, tap End turn.' },
  { figures: [['tallstraw', 3, 1]], goal: 'Knock down the tall one', hint: 'Guard takes 1 off each hit, so he needs two.' },
  { reach: [3, 0], goal: 'Walk through the door', hint: 'The way is open.' },
];

export const LONG_BARN = {
  id: 'long-barn',
  terrain,
  start: [['boxer', ...START]],
  light: null,
  goal: { step: 0, lookedBack: false },

  rules: {
    unfallen: true, // At 1 Grit, Boxer stops losing it.
    settle(state, { say, end, join }) {
      const { goal } = state, step = STEPS[goal.step], boxer = find(state, 'boxer');
      if (goal.step === STEPS.length - 1 && boxer.cell === cellAt(...START)) goal.lookedBack = true;
      if (step.reach ? boxer.cell !== cellAt(...step.reach) : active(state, 'humans').length) return;
      if (++goal.step === STEPS.length) { end('won'); return; }
      boxer.moved = boxer.acted = false; // Each step starts fresh, so the player never has to wait to try it.
      say('step', { step: goal.step });
      const { figures } = STEPS[goal.step];
      if (figures) say('rise', { units: figures.map(([kind, col, row]) => join(kind, cellAt(col, row)).id) });
    },
    /** The first figure only stands there. */
    order: (state, unit) => (state.goal.step === 1 ? { type: 'wait', unit: unit.id } : null),
    goalText: ({ goal }) => STEPS[goal.step]?.goal ?? '',
    hint: ({ goal }) => STEPS[goal.step]?.hint,
    signs: ({ goal }) => [
      STEPS[goal.step]?.reach && { id: 'light', kind: 'light', cell: cellAt(...STEPS[goal.step].reach) },
    ].filter(Boolean),
  },

  words: {
    place: 'The dream', turn: 'The straw figures', enemies: 'The straw is moving.',
    help: [
      ['Move, then hit.', 'Each round, a hero can walk once and then act once.'],
      ['See it first.', 'Tap an enemy to see exactly what a hit will do. Tap again to do it.'],
      ['You can\'t lose here.', 'It is only a dream.'],
    ],
    cast: ['boxer', 'tallow', 'nettle', 'quill'],
    castAfter: ['boxer', 'tallow', 'nettle', 'gilt'],
    before: [
      'The long barn, late. Rain on the roof. Every animal on the farm is here. Boxer stands at the back, so as not to block anyone\'s view. His right arm hangs useless.',
      ['Old Major', 'Come in where you can hear. I\'ve one story left and not much wind to tell it.'],
      ['Old Major', 'I was born in this barn. So was the debt on it. Only one of us was ever fed properly.'],
      ['Nettle', 'Is this the story?'],
      ['Old Major', 'This is me getting comfortable, Nettle.'],
      ['Old Major', 'Last night I got up and walked out, and there was no wall. No hedge. No far side.'],
      ['Old Major', 'Just a field, resting, under a harvest moon. Nobody had asked it for anything in years.'],
      ['Old Major', 'And it was listening.'],
      ['Quill', 'What did it say?'],
      ['Old Major', 'Not a word. That\'s how I knew it wasn\'t selling something.'],
      ['Boxer', 'Where is it?'],
      ['Old Major', 'Shut your eyes, lad. Walk until you can\'t smell the rain.'],
    ],
    lines: [
      { on: (e) => e.type === 'step' && e.step === 1, say: ['Old Major', 'That\'s it. One foot, then the other. You\'ve done it all your life.'] },
      { on: (e) => e.type === 'step' && e.step === 1, say: ['Old Major', 'There\'s always something in the way. Look close. It\'s only straw.'] },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'boxer', say: ['Boxer', 'They hit softer than they look.'] },
      { on: (e) => e.type === 'step' && e.step === 3, say: ['Old Major', 'That one\'s got a hat. They\'re no harder for the hat.'] },
      { on: (e) => e.type === 'step' && e.step === 4, say: ['Boxer', 'It\'s warm. Who left a light on?'] },
      { on: (e, s) => e.type === 'move' && s.goal.lookedBack, say: ['Old Major', 'Checking on us? We\'re still here. Go on.'] },
    ],
    after: [
      'Grey light. The rain has stopped. Boxer is asleep on his feet. Everyone else is waking, except one.',
      ['Tallow', 'Fifty-nine. Sixty. Sixty-one.'],
      ['Tallow', 'I\'ll do it again.'],
      ['Boxer', 'Major?'],
      ['Tallow', 'Let him be, Boxer. He\'s finished his story.'],
      ['Augusta Gilt', 'Then he\'ll be buried by us, not by Thrale\'s men with a cart. Tonight, in the top field.'],
      ['Augusta Gilt', 'We\'ll need someone to dig, someone to watch the lane, and someone to sleep. I\'ll say who.'],
      ['Boxer', 'I\'ll dig.'],
      ['Nettle', 'You\'ve got one arm.'],
      ['Boxer', 'It\'s a good one.'],
    ],
    glimpse: 'A young boar with both tusks whole, pulling a plough. There is nobody behind it. He keeps a straight line anyway, because he likes the look of one.',
    won: ['It was only straw', 'Boxer opens his eyes. It is morning, and the barn is very quiet.'],
  },
};
