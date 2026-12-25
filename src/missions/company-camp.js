// Campaign 2, mission 6: The Company Camp. The design is docs/campaign-2/6-company-camp.md.
// Four quiet jobs among the grey tents. Nobody moves until somebody raises the alarm.
import { cellAt, colRow, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';

const terrain = readPlan(`
  . B . . . B .
  . . . . . . .
  . C C . C C .
  . . . . . . .
  ~ . . T . . ~
  . . . . . . .
  . C . . . C .
  . . . . . . .
  . . . . . . .`);
const HOME = 7; // The first of the two rows that are out of the camp.

export const JOBS = {
  powder: { name: 'Wet the powder', small: 'One bucket', sign: 'Powder', cell: cellAt(1, 1) },
  boiler: { name: 'Loosen a nut', small: 'Just the one', sign: 'Boiler', cell: cellAt(5, 1) },
  plans: { name: 'Take the plans', small: 'And the folder', sign: 'Plans', cell: cellAt(3, 3) },
  urn: { name: 'Empty the urn', small: 'All of it', sign: 'Tea', cell: cellAt(5, 4) },
};
export const LAMPLIGHT = [[2, 3], [4, 3], [2, 4], [3, 5], [2, 5], [3, 1]].map(([col, row]) => cellAt(col, row));
/** Who comes when the alarm goes up: at once, and twice more. */
const ALARM = [['navvy', 2, 0], ['navvy', 4, 0]], AGAIN = [0, 2, 4];

const seen = (state) => active(state, 'fold').filter((u) => LAMPLIGHT.includes(u.cell));
const left = ({ goal }) => Object.keys(JOBS).filter((id) => !goal.done.includes(id));
const away = (state) => active(state, 'fold').filter((u) => colRow(u.cell)[1] < HOME).length;

function raise(state, { say, arrivals }) {
  if (state.goal.alarm) return;
  state.goal.alarm = state.round;
  state.waves = AGAIN.map((later) => ({ round: state.round + later, units: ALARM }));
  say('alarm', {});
  if (state.turn === 'humans') arrivals();
}

export const COMPANY_CAMP = {
  id: 'company-camp',
  terrain,
  start: [['pockets', 3, 8], ['tallow', 2, 8], ['nettle', 4, 8], ['navvy', 2, 1], ['surveyor', 4, 1], ['chainman', 3, 2], ['navvy', 1, 4], ['clerk', 4, 5]],
  light: { plan: true },
  squad: { fixed: ['pockets'], choose: 2, from: ['tallow', 'nettle', 'quill', 'clarion', 'marrow'], suggest: ['tallow', 'nettle'], note: 'Boxer is asleep. Let him be.', places: [[3, 8], [2, 8], [4, 8]] },
  goal: { done: [], alarm: null },

  rules: {
    settle(state, { end }) { if (!left(state).length && !away(state) && active(state, 'fold').length) end('won'); },
    humansTurn(state, tell) { if (seen(state).length) raise(state, tell); },
    withstood(state, unit, tell) { raise(state, tell); },
    job: (state, unit) => left(state).filter((id) => distance(JOBS[id].cell, unit.cell) === 1).map((id) => ({ id, name: JOBS[id].name, small: JOBS[id].small })),
    work(state, unit, { say }, { id }) {
      state.goal.done.push(id);
      say('job', { unit: unit.id, job: id, cell: JOBS[id].cell, left: left(state).length });
    },
    inTheWay: () => Object.values(JOBS).map((j) => j.cell),
    order: (state, unit) => (state.goal.alarm ? null : { type: 'wait', unit: unit.id }),
    quiet: (state) => !state.goal.alarm,
    careful(state) {
      const lit = state.goal.alarm ? [] : seen(state);
      return lit.length ? 'Someone is standing in lamplight. End the turn like this, and the whole camp wakes.' : null;
    },
    goalText(state) {
      const jobs = left(state).length;
      return `${jobs ? `Jobs ${4 - jobs} of 4` : `All done. ${away(state)} still to get out`}${state.goal.alarm ? '. They are awake!' : ''}`;
    },
    urgent: (state) => Boolean(state.goal.alarm),
    hint: (state) => (!left(state).length ? 'Get everyone back to the two bottom rows.'
      : state.goal.alarm ? 'They know. Finish the jobs and get out.'
        : state.round === 1 ? 'Stand next to a job to do it. You can cross the striped lamplight, but don\'t end your turn in it.'
          : 'If you hit a man and he doesn\'t run, he will shout.'),
    signs: (state) => [
      ...Object.entries(JOBS).map(([id, { cell, sign }]) => {
        const done = state.goal.done.includes(id);
        return { id, kind: done ? `${id}-done` : id, cell, text: done ? '' : sign };
      }),
      ...(state.goal.alarm ? [] : LAMPLIGHT.map((cell) => ({ id: `lamp${cell}`, kind: 'lamplight', cell }))),
    ],
  },

  words: {
    place: 'The Company\'s camp', turn: 'The camp', enemies: 'Nobody has noticed.',
    help: [
      ['Do four quiet jobs.', 'Stand next to one and use a hero\'s act: the powder, the boiler, the plans and the tea.'],
      ['Then get out.', 'Everyone still standing has to be in the bottom two rows.'],
      ['Stay out of the lamps.', 'Ending your turn on a striped hex raises the alarm. Walking across one is safe.'],
      ['Hit hard or not at all.', 'A man who runs from one hit goes home quietly. One who stays will shout.'],
    ],
    cast: ['pockets', 'tallow', 'nettle', 'hasp'], castAfter: ['pockets', 'tallow', 'gilt', 'hasp'],
    before: [
      'A ditch, with a view of the camp. Hasp, the ferret, is already in it. Nobody saw him arrive.',
      ['Hasp', 'Good evening. Miss Gilt thought you might like some company. In case of doors.'],
      ['Pockets', 'I\'ve never needed help with a door in my life.'],
      ['Hasp', 'No, sir. I expect that\'s why she thought of it.'],
      ['Tallow', 'Four things, then out. Nobody plays the hero.'],
      ['Nettle', 'What if there\'s a really good opportunity to play the hero?'],
      ['Tallow', 'Nettle.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Pockets', 'Stay out of the lamps. Walk where it\'s rude to walk.'] },
      { on: (e, s) => e.type === 'run' && !s.goal.alarm, say: ['Navvy', 'I\'m not even going to ask. Good night.'] },
      { on: (e) => e.type === 'job' && e.job === 'powder', say: ['Pockets', 'One bucket. Very sad. No more bangs.'] },
      { on: (e) => e.type === 'job' && e.job === 'boiler', say: ['Pockets', 'A nut for my collection.'] },
      { on: (e) => e.type === 'job' && e.job === 'urn', say: ['Navvy', 'The urn\'s empty. Lads? The URN. It\'s EMPTY.'] },
      { on: (e) => e.type === 'job' && e.job === 'plans', say: ['Pockets', 'Got the folder. There\'s a letter in it. That\'s odd. That\'s one of our envelopes.'] },
      { on: (e) => e.type === 'alarm', say: ['Clerk', 'ANIMALS! In the CAMP! Without an APPOINTMENT!'] },
      { on: (e) => e.type === 'alarm', say: ['Nettle', 'Oh no. An opportunity.'] },
      { on: (e) => e.type === 'job' && e.left === 0, say: ['Tallow', 'That\'s four. Out, out, out.'], teaches: true },
    ],
    after: ({ goal }) => [
      goal.alarm ? ['Tallow', 'One, two, three. That\'s all of us. Next time, quieter.'] : ['Hasp', 'Beautifully done, sir. I hardly heard you. I did hear you.'],
      'The ditch again. Pockets holds the letter up to Tallow\'s lantern.',
      ['Pockets', '"To The Farmhouse, Coldharrow. Thank you for your enquiry about our terms."'],
      ['Tallow', 'The farmhouse is locked. There\'s nobody in the farmhouse.'],
      ['Pockets', '"We look forward to doing business. W. Slate, Director." It\'s dated the week of the vote.'],
      ['Hasp', 'May I take care of that for you, sir?'],
      ['Pockets', 'No. You may not.'],
    ],
    epilogue: { place: 'barn-awake', cast: ['gilt', 'tallow', 'pockets'], stand: [[3, 6], [2, 7], [4, 7]], scene: [
      'The barn, before dawn. Gilt reads the letter twice. She isn\'t angry. She sits down.',
      ['Augusta Gilt', 'Yes. I wrote to them. I asked what they\'d want for leaving us alone.'],
      ['Augusta Gilt', 'I\'d ask anybody. I\'d ask the devil, if it kept Boxer out of that machine.'],
      ['Tallow', 'You could have told us.'],
      ['Augusta Gilt', 'I should have. I didn\'t want to frighten anyone. That was wrong of me, and I\'m sorry.'],
      ['Pockets', 'What did they want?'],
      ['Augusta Gilt', 'The hill.'],
      'Nobody says anything. Up on the hill, there is a light on in the mill, and somebody hammering.',
      ['Augusta Gilt', 'Let the post come to me first from now on. Then at least it\'s only one of us who worries.'],
    ] },
    glimpse: 'A letter on a kitchen table, folded in three. The seal is a hoof mark. Somebody has written on the outside, very neatly: "Agreed."',
    won: ['Four jobs, and home', 'In the morning there will be no powder, no plans and no tea. The tea is what they will talk about.'],
    lost: { '': ['Back to the ditch', 'The squad gets away in the dark, one at a time. The camp will be just as careless tomorrow night.'] },
  },
};
