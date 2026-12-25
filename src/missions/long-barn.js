// Campaign 1, mission 1: The Long Barn. The design is docs/campaign-1/1-long-barn.md.
// It teaches one thing at a time, and cannot be lost: moving and hitting on straw, then Nerve, Panic and Light on dreamed-up men.
// Every step is an entry in STEPS. The rules `skip`, `lesson` and `point` are explained in src/battle/missions.js.
import { COLS, cellAt, distance, within } from '../battle/hex.js';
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
const WARM_TO = 8; // Boxer's Grit when Tallow finds him, so there is something for Warm Light to do.
/** The men come up at whichever end of the barn Boxer isn't. */
const faraway = (state, north, south) => (Math.floor(find(state, 'boxer').cell / COLS) > 3 ? north : south);

/**
 * What to do, in order. `figures` rise when the step begins, and beating them all ends it. Those who `freeze` never move or hit.
 * A `lesson` stops the game to explain one word. It lasts three short lines on a small phone. `shows` marks hexes meanwhile.
 */
const STEPS = [
  { reach: [3, 6], goal: 'Walk to the light', hint: 'Tap Boxer, then tap the hex with the light.' },
  { figures: () => [['straw', 3, 4]], freeze: true, goal: 'Knock down the straw figure', hint: 'Tap Boxer, then tap the figure to see the hit. Tap it again to do it.' },
  { figures: () => [['straw', 2, 3], ['straw', 4, 3]], goal: 'Knock down both', hint: 'These two hit back. When Boxer has moved and hit, tap End turn.' },
  { figures: () => [['tallstraw', 3, 1]], goal: 'Knock down the tall one', hint: 'Guard takes 1 off each hit, so he needs two.' },
  {
    figures: (state) => faraway(state, [['hand', 3, 2, 5]], [['hand', 3, 6, 5]]), freeze: true, goal: 'Take his Nerve to 0', hint: 'The number over his head is his Nerve. Hit him until it is gone.',
    lesson: { title: 'Nerve', text: 'Straw falls over. Men have Nerve, the number over their heads. At 0 a man drops everything and runs home. Nobody gets killed.', shows: (state) => active(state, 'humans').map((u) => [u.cell, 'target']) },
  },
  {
    figures: (state) => faraway(state, [['hand', 3, 2, 5], ['hand', 2, 1, 1], ['hand', 4, 1, 1]], [['hand', 3, 6, 5], ['hand', 2, 7, 1], ['hand', 4, 7, 1]]), freeze: true, goal: 'Start a Panic', hint: 'Frighten the one in the middle, and see who else goes.',
    lesson: { title: 'Panic', text: 'When a man runs, every man within 2 hexes loses 1 Nerve. If that was his last, he runs too, and it spreads again.', shows: (state) => { const { cell } = bravest(state); return [...within(cell, 2).filter((c) => terrain[c] !== 'wall').map((c) => [c, 'wave']), [cell, 'target']]; } },
  },
  {
    friend: true, goal: 'Mend Boxer with Warm Light', hint: 'Tap Tallow, then Warm Light, then Boxer.',
    lesson: { title: 'Light', text: 'The lamps at the top are Light. It pays for each hero\'s special move. You gain some every round, and 1 for each man who runs.', light: true, shows: (state) => [[find(state, 'tallow').cell, 'power']] },
  },
  {
    figures: (state) => faraway(state, [['hand', 2, 2], ['hand', 4, 2], ['hand', 3, 0]], [['hand', 2, 6], ['hand', 4, 6], ['hand', 3, 8]]), goal: 'Make all three run',
    hint: ({ light }) => (light >= 2 ? 'You have Light to spend. Lean on Me guards them both, and Warm Light mends.' : 'Put Tallow next to a man, then hit him with Boxer. A friend beside him adds 1.'),
  },
  { reach: [3, 0], goal: 'Walk Boxer through the door', hint: 'The way is open. Boxer goes first.' },
];
const LIGHT_STEP = STEPS.findIndex((s) => s.friend), DOOR = STEPS.length - 1;
/** The one to frighten first, for the most Panic. */
const bravest = (state) => active(state, 'humans').reduce((a, b) => (b.hp > a.hp ? b : a));

export const LONG_BARN = {
  id: 'long-barn',
  terrain,
  start: [['boxer', ...START]],
  light: 0,
  goal: { step: 0, lookedBack: false, tired: null },

  rules: {
    unfallen: true, // At 1 Grit, nobody here loses any more.
    /** Tallow brings the lantern with her, later. Major is still alive, so his Dream has to wait for the next mission. */
    setUp(state) { state.lantern = { carrier: null, cell: null }; state.dreamed = true; },
    dark: ({ goal }) => goal.step < LIGHT_STEP,
    settle(state, tell) {
      const { goal } = state, step = STEPS[goal.step], boxer = find(state, 'boxer');
      if (goal.step === DOOR && boxer.cell === cellAt(...START)) goal.lookedBack = true;
      const done = step.reach ? boxer.cell === cellAt(...step.reach) : step.friend ? boxer.hp > goal.tired : !active(state, 'humans').length;
      if (!done) return;
      if (++goal.step === STEPS.length) { tell.end('won'); return; }
      const { figures, friend } = STEPS[goal.step];
      tell.say('step', { step: goal.step });
      if (figures) {
        const rising = figures(state).map(([kind, col, row, nerve]) => { const unit = tell.join(kind, cellAt(col, row)); if (nerve) unit.hp = nerve; return unit.id; });
        tell.say('rise', { units: rising });
      }
      if (friend) {
        if (boxer.hp > WARM_TO) tell.hurt([{ unit: boxer, amount: boxer.hp - WARM_TO }], 'tired');
        goal.tired = boxer.hp;
        const tallow = tell.join('tallow', boxer.cell);
        tell.say('join', { unit: tallow.id });
        state.lantern.carrier = tallow.id;
        tell.say('lantern', { unit: tallow.id });
        state.light = 2;
        tell.say('light', { value: state.light });
      }
      for (const hero of active(state, 'fold')) hero.moved = hero.acted = false; // Each step starts fresh, so the player never has to wait to try it.
    },
    order: (state, unit) => (STEPS[state.goal.step].freeze ? { type: 'wait', unit: unit.id } : null),
    goalText: ({ goal }) => STEPS[goal.step]?.goal ?? '',
    hint: (state) => { const { hint } = STEPS[state.goal.step] ?? {}; return typeof hint === 'function' ? hint(state) : hint; },
    signs: ({ goal }) => [
      STEPS[goal.step]?.reach && { id: 'light', kind: 'light', cell: cellAt(...STEPS[goal.step].reach) },
    ].filter(Boolean),

    skip: { text: 'Skip lessons', ask: 'Skip the lessons?', about: 'Boxer wakes up, and the story goes on. You can come back to this dream from the map.', yes: 'Wake up' },
    lesson: ({ goal }) => (STEPS[goal.step]?.lesson ? { id: goal.step, ...STEPS[goal.step].lesson } : null),
    /** What to tap next, until the player has done each thing once. */
    point(state, { chosen, aiming, plan }) {
      const { goal } = state, { reach, freeze, friend } = STEPS[goal.step], boxer = find(state, 'boxer');
      if (friend) {
        const tallow = find(state, 'tallow');
        if (tallow.acted) return null;
        if (chosen !== tallow.id) return { cell: tallow.cell, text: 'Tap Tallow' };
        if (state.light < 2 || distance(tallow.cell, boxer.cell) > 2) return null;
        return aiming || plan ? { cell: boxer.cell, text: plan ? 'Tap again' : 'Tap Boxer' } : { signature: true };
      }
      if (goal.step > 1 && !freeze) return null;
      if (reach ? boxer.moved : boxer.acted) return null;
      if (chosen !== boxer.id) return { cell: boxer.cell, text: 'Tap Boxer' };
      if (reach) return { cell: cellAt(...reach), text: 'Tap here' };
      const { cell, id } = bravest(state);
      return plan ? { cell: find(state, plan.at(-1).target ?? id).cell, text: 'Tap again' } : { cell, text: 'Tap him' };
    },
  },

  words: {
    place: 'The dream', turn: 'The dream', enemies: 'The dream is moving.',
    help: [
      ['Move, then hit.', 'Each round, a hero can walk once and then act once.'],
      ['See it first.', 'Tap an enemy to see exactly what a hit will do. Tap again to do it.'],
      ['Nerve.', 'Straw falls over. Men have Nerve, and at 0 they run home.'],
      ['Panic.', 'When a man runs, every man within 2 hexes loses 1 Nerve.'],
      ['Light', 'pays for signatures. You gain some each round, and 1 for each man who runs.'],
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
      { on: (e) => e.type === 'step' && e.step === 4, say: ['Old Major', 'Mind yourself, lad. This one isn\'t straw. He\'s got a mother.'] },
      { on: (e) => e.type === 'step' && e.step === 5, say: ['Boxer', 'I only wanted to ask him the way.'] },
      { on: (e) => e.type === 'step' && e.step === 5, say: ['Old Major', 'Three more. Each one\'s only here because the other two are.'] },
      { on: (e) => e.type === 'step' && e.step === 6, say: ['Boxer', 'I only hit the one.'] },
      { on: (e) => e.type === 'join', say: ['Tallow', 'I only shut my eyes for a minute. Boxer, you look worn out. And whose lantern is this?'] },
      { on: (e) => e.type === 'join', say: ['Old Major', 'Handsome, isn\'t it? I feel I know the face.'] },
      { on: (e) => e.type === 'step' && e.step === 7, say: ['Tallow', 'You never say when it hurts. You just get quieter.'] },
      { on: (e) => e.type === 'step' && e.step === 7, say: ['Old Major', 'Here\'s the rest of them. Stand close, you two. It\'s the only trick we ever had.'] },
      { on: (e, s) => e.type === 'run' && s.goal.step === 7, say: ['Tallow', 'Look at the lantern! It liked that.'] },
      { on: (e) => e.type === 'step' && e.step === DOOR, say: ['Boxer', 'It\'s warm. Who left a light on?'] },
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
