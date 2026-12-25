// Campaign 2, mission 1: Stakes in the Hill. The design is docs/campaign-2/1-stakes-in-the-hill.md.
// The Company is measuring the farm. Pull its stakes out before the sun shows it all six flags.
import { cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';

const terrain = readPlan(`
  . . . . . . .
  . ~ . . . ~ .
  . . ^ . ^ . .
  . ~ ^ ^ ^ ~ .
  . . ^ ^ ^ . .
  B . . . . . B
  . ~ . . . ~ .
  . . . . . . .
  . . . . . . .`);

const SUNRISE = 6;
const STAKES_AT = [[1, 1], [5, 1], [1, 3], [4, 3], [2, 5], [4, 5]];
const inReach = (state, cell) => state.goal.stakes.find((s) => !s.out && distance(s.cell, cell) <= 1);
const left = ({ goal }) => goal.stakes.filter((s) => !s.out).length;

export const STAKES = {
  id: 'stakes-in-the-hill',
  terrain,
  squad: { fixed: ['quill'], choose: 3, from: ['tallow', 'nettle', 'boxer', 'pockets', 'clarion', 'marrow'], suggest: ['tallow', 'nettle', 'boxer'], places: [[3, 7], [2, 7], [4, 7], [3, 8]], note: 'Fast heroes reach the far stakes sooner.' },
  start: [['quill', 3, 7], ['tallow', 2, 7], ['nettle', 4, 7], ['boxer', 3, 8], ['surveyor', 2, 2], ['surveyor', 4, 2], ['navvy', 1, 4], ['navvy', 5, 4], ['navvy', 3, 3], ['chainman', 3, 1]],
  waves: [
    { round: 2, units: [['navvy', 2, 0], ['surveyor', 4, 0]] },
    { round: 3, units: [['navvy', 0, 3], ['navvy', 6, 3]] },
    { round: 4, units: [['navvy', 1, 0], ['navvy', 5, 0]] },
  ],
  light: { start: 0, most: 4 },
  worn: { boxer: { hp: 12 } },
  goal: { stakes: STAKES_AT.map((at) => ({ cell: cellAt(...at), out: false })) },

  rules: {
    settle(state, { end }) { if (!left(state)) end('won'); },
    roundOver(state, { say, end }) { if (state.round >= SUNRISE) { say('sunrise'); end('lost', 'sunrise'); } },
    job: (state, unit) => (inReach(state, unit.cell) ? { id: 'stake', name: 'Pull the stake', small: `${left(state)} left` } : null),
    work(state, unit, { say }) {
      const stake = inReach(state, unit.cell);
      stake.out = true;
      say('stake', { unit: unit.id, cell: stake.cell, left: left(state) });
    },
    goalText(state) {
      const rounds = SUNRISE + 1 - state.round, n = left(state);
      return `${n} ${n === 1 ? 'stake' : 'stakes'} left. ${rounds > 1 ? `Sunrise in ${rounds} rounds` : 'The last round before sunrise!'}`;
    },
    urgent: (state) => state.round >= SUNRISE - 1,
    hint: (state) => (state.round > 1 ? null : 'Stand on or beside a stake, then tap Pull the stake. It takes the place of a hit.'),
    signs: ({ goal }) => goal.stakes.map(({ cell, out }, i) => ({ id: `stake${i}`, kind: out ? 'pulled' : 'stake', cell })),
  },

  words: {
    place: 'Harrow Hill', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Pull all 6 stakes.', 'A hero on a stake or beside it can pull it instead of hitting. The men don\'t all have to run.'],
      ['Beat the sunrise.', 'If a stake is still standing when round 6 ends, the hill is measured and the battle is lost.'],
      ['Mind the Surveyors.', 'Whoever one of them hits is Marked, and takes 1 more from every other human that turn.'],
      ['The light is low.', 'You start with no Light and can only hold 4, so Major\'s Dream is out of reach.'],
    ],
    cast: ['quill', 'tallow', 'nettle', 'surveyor'], castAfter: ['boxer', 'quill', 'nettle', 'gilt'],
    prologue: { place: 'barn-awake', cast: ['boxer', 'tallow', 'quill'], stand: [[3, 6], [2, 7], [4, 7]], scene: [
      'The long barn, late. Half the lamps are out. Quill\'s graft arm ticks and stops. She taps it, and it starts again.',
      ['Quill', 'That\'s the fourth time tonight. Everyone\'s is doing it. We are running down.'],
      ['Tallow', 'We\'ve been saving. We\'ve been sitting in the dark, saving.'],
      ['Quill', 'Saving doesn\'t make any more of it. I have checked.'],
      ['Boxer', 'The lantern was brighter up the hill. When I walked it round.'],
      ['Quill', 'Brighter by how much?'],
      ['Boxer', 'I could see my feet.'],
      'Quill is already putting her boots on.',
    ] },
    before: [
      'On the hilltop the skull burns twice as bright. There are also some men there.',
      ['Surveyor', 'Oh! Good morning. Would you mind awfully not standing on the line?'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Surveyor', 'We\'ve a permit! It\'s a very good one! It has a ribbon!'] },
      { on: (e) => e.type === 'start', say: ['Nettle', 'I\'ll have the ribbon first.'] },
      { on: (e) => e.type === 'mark', say: ['Quill', 'They\'re calling out your range. Keep moving, or drop the one with the pole.'], teaches: true },
      { on: (e) => e.type === 'stake', say: ['Quill', 'Harrow Hill, minus one.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3, say: ['Tallow', 'It\'s getting light. What happens when it\'s light?'], teaches: true },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3, say: ['Quill', 'They can see all their flags. Then it\'s a map, and maps are hard to get rid of.'], teaches: true },
      { on: (e) => e.type === 'stake' && e.left === 3, say: ['Navvy', 'They\'re taking the POINTY bits out! We just PUT those in!'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Surveyor', 'I\'ll have to tell the Director it\'s a different hill.'] },
      { on: (e) => e.type === 'sunrise', say: ['Surveyor', 'Lovely. That\'s all we need. Pack up, gentlemen!'] },
    ],
    after: [
      'Sunrise on the hilltop. Quill has stopped helping. She is holding one hand in the air, and the lantern in the other.',
      ['Quill', 'It comes up through the hill. The light. And there\'s always wind here.'],
      ['Quill', 'If something turned up here, it would draw it like a pump. For everyone. Every day.'],
      ['Nettle', 'She\'s gone fast. She only goes fast when it\'s good.'],
      ['Quill', 'A mill! A windmill! Approximately... eleven point four metres!'],
      'Gilt has climbed the hill with a blanket for each of them. She reads the flag on a pulled stake.',
      ['Augusta Gilt', '"The Improvement Company." They bought Thrale\'s debts. They think they bought us.'],
      ['Augusta Gilt', 'It\'s a wonderful idea, Quill. Build it. I\'ll find you everything you need.'],
      ['Augusta Gilt', 'And when they come back, let one of us do the talking. Six of us shouted at once.'],
    ],
    glimpse: 'The same hill, in another autumn. There is a ring of old stones in the grass, just the size of a mill. Somebody has planted flowers in it.',
    won: ['A different hill', 'Six holes in the grass, and one very good idea.'],
    lost: { sunrise: ['It\'s a map now', 'The sun came up and they saw all their flags. Maps can be spoiled, though. Try again.'], '': ['Back to the barn', 'The squad is bruised, not beaten, and it is still dark on the hill.'] },
  },
};
