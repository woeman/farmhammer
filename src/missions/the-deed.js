// Campaign 1, mission 8: The Deed, and the end of the campaign. The design is docs/campaign-1/8-the-deed.md.
// One frightened man on a porch, and nobody as big as Boxer to stand at the front.
import { cellAt } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, sheet } from '../battle/units.js';
import { canAttack } from '../battle/rules.js';

const terrain = readPlan(`
  # # . ^ . # #
  # . ^ ^ ^ . #
  . . . . . . .
  . # B . B # .
  . . . . . . .
  ~ . . . . . ~
  . # B . B # .
  . . . . . . .
  . . . . . . .`);

const CALLS_BELOW = 10, LOST_BELOW = 5;
const SIDES = [[1, 1], [5, 1]];
const squire = (state) => state.units.find((u) => u.kind === 'thrale');

export const THE_DEED = {
  id: 'the-deed',
  terrain,
  squad: {
    fixed: ['tallow'], choose: 3, from: ['nettle', 'quill', 'marrow', 'pockets', 'clarion'], suggest: ['nettle', 'quill', 'marrow'], places: [[3, 8], [2, 7], [4, 7], [3, 7]],
    note: 'Take someone who can stand at the front, or hit from far away.',
    absent: ['boxer', 'Asleep in the straw. His collar is on its hook.'],
  },
  start: [['tallow', 3, 8], ['nettle', 2, 7], ['quill', 4, 7], ['marrow', 3, 7], ['thrale', 3, 1], ['hand', 3, 3], ['fowler', 1, 2], ['fowler', 4, 2]],
  goal: { roused: false, called: null, lost: false, withMen: false },

  rules: {
    settle(state, { say, end, join, leave }) {
      const thrale = squire(state), { goal } = state;
      if (!thrale) return;
      if (thrale.out) {
        goal.withMen = active(state, 'humans').length > 0;
        leave();
        end('won');
        return;
      }
      if (!goal.roused && thrale.hp < sheet(thrale).hp) { goal.roused = true; say('roused', { unit: thrale.id }); }
      if (!goal.called && thrale.hp < CALLS_BELOW) {
        goal.called = SIDES.map(([col, row]) => join('hand', cellAt(col, row), { ready: false }).id);
        say('call', { unit: thrale.id });
        say('wave', { units: [...goal.called], aside: true });
      }
      if (!goal.lost && thrale.hp < LOST_BELOW) { goal.lost = true; say('waver', { unit: thrale.id }); }
    },
    /** The two he calls have only just come round the house, so they wait a turn like any other arrival. */
    humansTurn(state) {
      if (!state.goal.called?.length) return;
      for (const unit of state.units) if (state.goal.called.includes(unit.id)) unit.acted = true;
      state.goal.called = [];
    },
    /** He will not leave the porch until somebody hurts his feelings. */
    order(state, man) {
      if (man.kind !== 'thrale' || state.goal.roused) return null;
      const near = active(state, 'fold').filter((a) => canAttack(state, man, a)).sort((a, b) => a.hp - b.hp)[0];
      return near ? { type: 'attack', unit: man.id, target: near.id } : { type: 'wait', unit: man.id };
    },
    goalText: (state) => `Squire Thrale: ${squire(state)?.hp ?? 0} Nerve`,
    hint: (state) => (state.round > 1 ? null : 'Make Thrale run, and his men go with him. He hits hard, and Boxer isn\'t here, so use the hedges.'),
  },

  words: {
    place: 'The farmhouse garden', turn: 'The Deedholders', enemies: 'The Deedholders are moving.',
    help: [
      ['Make Thrale run.', 'Everyone still with him goes too. You don\'t have to beat his men first.'],
      ['He holds the porch', 'until something costs him Nerve. Then he comes down and goes for the squad.'],
      ['He will call for help.', 'The first time he drops below 10 Nerve, two Hired Hands come round the sides of the house.'],
      ['Panic works on him.', 'Each man who runs within 2 hexes of Thrale takes 1 Nerve from him.'],
      ['There is no Boxer.', 'Take turns at the front. Crates take 2 off shots, and hedges stop them.'],
    ],
    cast: ['tallow', 'nettle', 'quill', 'marrow', 'thrale'],
    stand: [[3, 8], [3, 6], [4, 7], [2, 7], [3, 1]],
    castAfter: ['tallow', 'nettle', 'quill', 'pockets'],
    prologue: {
      place: 'barn-awake', cast: ['boxer', 'tallow'], stand: [[4, 8], [5, 7]], lying: ['boxer'],
      scene: [
        'The barn. Boxer is lying down, which nobody has seen before. Tallow is tying the lantern to her harness.',
        ['Boxer', 'I\'ll be up in a minute.'],
        ['Tallow', 'You\'ll be up on Thursday.'],
        ['Boxer', 'Who\'ll stand at the front?'],
        ['Tallow', 'We\'ll take turns. It turns out there\'s a lot of front. We never noticed.'],
        ['Boxer', 'Don\'t be hard on him. He\'ll be frightened.'],
      ],
    },
    before: [
      'The farmhouse garden. Chairs and clocks in crates. Thrale stands on the porch in his best coat, with a rolled deed in his fist.',
      ['Squire Thrale', 'Not one step further! I have it in writing!'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Squire Thrale', 'Four hundred acres and all fixtures! You are FIXTURES!'] },
      { on: (e) => e.type === 'start', say: ['Marrow', 'Say that again, but closer.'] },
      { on: (e, s, u) => e.type === 'run' && u.kind === 'hand' && !s.over, say: ['Hired Hand', 'You owe me for March!'] },
      { on: (e, s, u) => e.type === 'run' && u.kind === 'fowler' && !s.over, say: ['Fowler', 'You owe me for the SALT!'] },
      { on: (e) => e.type === 'roused', say: ['Squire Thrale', 'My grandfather owned your grandfather!'] },
      { on: (e) => e.type === 'roused', say: ['Nettle', 'My grandfather ate your grandfather\'s hat.'] },
      { on: (e) => e.type === 'call', say: ['Squire Thrale', 'To me! Anyone! There\'s a clock in it for you!'] },
      { on: (e) => e.type === 'call', say: ['Hired Hand', 'Is it a good clock?'] },
      { on: (e) => e.type === 'waver', say: ['Squire Thrale', 'What am I supposed to do now? What do I DO?'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Tallow', 'You could start by saying good morning.'] },
    ],
    after: [
      'Thrale runs. He gets as far as the garden wall, stops, looks at the house, and takes off his hat to it. Then he climbs over and goes.',
      'The deed is lying on the path. Quill unrolls it on the porch steps, and the others look over her shoulder.',
      ['Quill', 'One house. Six barns. Sixty-two head of livestock, with fittings.'],
      ['Nettle', 'Fittings.'],
      ['Quill', 'There\'s a name under his. It\'s been scraped off with a knife. It\'s very old.'],
      ['Pockets', 'Can you read it?'],
      ['Quill', 'No. But that isn\'t a person\'s mark. That\'s a hoof.'],
    ],
    epilogue: {
      place: 'barn-awake', cast: ['boxer', 'tallow', 'nettle', 'pockets', 'marrow', 'gilt'], stand: [[3, 6], [2, 7], [4, 7], [3, 8], [5, 6], [4, 8]], flicker: 'For one second',
      scene: [
        'Evening, in the long barn. Boxer is on his feet, leaning on a bale. An empty bucket stands on the floor. Each animal has a nail.',
        ['Tattle', 'The question! What\'s to be done with the farmhouse? A nail in the bucket to lock it up!'],
        ['Nettle', 'I say we eat the curtains.'],
        ['Tallow', 'I don\'t want to live in it. I don\'t want anyone to live in it. It makes people strange.'],
        ['Boxer', 'Lock it. Leave it empty. The barn\'s warm.'],
        'One at a time, they walk past the bucket. The nails ring as they fall.',
        ['Tattle', 'Sixty-four nails! Every one for locking up! Nobody against!'],
        ['Tallow', 'Sixty-three.'],
        ['Tattle', 'Sixty-four! I counted them twice!'],
        ['Tallow', 'I counted us.'],
        ['Pockets', 'Somebody dropped two. It\'s dark. It\'s a party. Have some turnip.'],
        'Boxer turns the key in the white door. It is a big iron key and it looks small in his hand. He doesn\'t seem to know what to do with it.',
        ['Augusta Gilt', 'I\'ll look after that, if you like. Somebody ought to know where it is.'],
        ['Boxer', 'That\'s kind of you.'],
        'He gives it to her. Behind them, the farm is singing something with no words yet.',
        'In its lantern, the skull burns steady amber. For one second, it flickers.',
      ],
    },
    glimpse: 'A sow reads by a good lamp in a chair that is a little too small for her. The door is locked. The key is on the inside. The lamp is not amber.',
    won: ['The farm is ours', 'End of campaign 1, The Rebellion. Nobody owns anybody tonight.'],
    lost: { '': ['Back to the hedge', 'He is still on the porch, and still frightened. Take turns at the front, and try again.'] },
  },
};
