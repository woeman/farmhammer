// Campaign 2, mission 2: The Chalk Quarry. The design is docs/campaign-2/2-chalk-quarry.md.
// Blasters set charges beside the cut stone. Pull the fuses, and keep at least one stack standing.
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';

const terrain = readPlan(`
  # # . . . # #
  # . . . . . #
  . . ^ . ^ . .
  . ~ . . . ~ .
  . . . . . . .
  . . B . B . .
  ~ . . . . . ~
  . . . . . . .
  . . . . . . .`);

const LAST = 6;

export const CHALK_QUARRY = {
  id: 'chalk-quarry',
  terrain,
  squad: { fixed: ['boxer'], choose: 3, from: ['tallow', 'quill', 'pockets', 'nettle', 'clarion', 'marrow'], suggest: ['tallow', 'quill', 'pockets'], places: [[3, 4], [2, 6], [4, 6], [3, 7]], note: 'Anyone can pull a fuse. Fast heroes get to more of them.' },
  start: [['boxer', 3, 4], ['tallow', 2, 6], ['quill', 4, 6], ['pockets', 3, 7], ['navvy', 2, 2], ['navvy', 4, 2], ['blaster', 1, 2], ['blaster', 5, 2], ['navvy', 3, 1]],
  waves: [
    { round: 2, units: [['blaster', 2, 0], ['navvy', 4, 0], ['surveyor', 3, 0]] },
    { round: 3, units: [['clerk', 3, 0], ['navvy', 2, 0], ['blaster', 4, 0], ['surveyor', 3, 1]] },
    { round: 4, units: [['blaster', 4, 0], ['blaster', 2, 0], ['navvy', 3, 0], ['navvy', 3, 1]] },
    { round: 5, units: [['blaster', 3, 0], ['surveyor', 4, 0]] },
  ],
  light: { start: 0, most: 4 },
  worn: { boxer: { hp: 12 } },
  props: [['stone', 1, 5], ['stone', 3, 5], ['stone', 5, 5]],
  goal: { left: 3 },

  rules: {
    settle(state, { end }) { if (!active(state, 'humans').length && !state.waves.length && !state.charges.length) end('won'); },
    roundOver(state, { end }) { if (state.round >= LAST) end('won'); },
    propBroke(state, prop, { end }) { state.goal.left--; if (!state.goal.left) end('lost', 'stone'); },
    kept: ({ goal }) => ({ stone: goal.left }),
    goalText({ goal, round }) {
      const rounds = LAST + 1 - round;
      return `${goal.left} of 3 stacks standing. ${rounds > 1 ? `${rounds} rounds to go` : 'The last round'}`;
    },
    urgent: ({ charges }) => charges.length > 0,
    hint: ({ charges, round }) => (charges.length ? `${charges.length === 1 ? 'A charge goes' : `${charges.length} charges go`} off when you end the turn. Walk beside one and pull the fuse.`
      : round === 1 ? 'Blasters are after the stone. Make them run before they set a charge, or pull the fuse after.' : null),
  },

  words: {
    place: 'The chalk quarry', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Keep a stack standing.', 'Hold until round 6 ends with at least one. Every stack you save shelters you in later battles.'],
      ['Pull the fuse.', 'A charge goes off when your turn ends. A hero on it or beside it can put it out instead of hitting.'],
      ['Or stand back.', 'A charge takes 3 from everyone in its marked hexes, whatever their Guard. That includes the men.'],
      ['The Clerk', 'gives 1 Nerve back to every human within 2 hexes, each enemy turn. Get him first.'],
    ],
    cast: ['boxer', 'tallow', 'quill', 'nettle'],
    before: [
      'The quarry floor. The whole farm has been cutting stone in turns, and the stacks are perfectly square. Boxer has been standing guard since Sunday.',
      ['Quill', 'Have you been up there all night? Again?'],
      ['Boxer', 'They sleep better if somebody\'s standing up.'],
      ['Tallow', 'That\'s four nights. I counted.'],
      ['Boxer', 'Is the stone straight?'],
      ['Quill', 'To within half a millimetre. Boxer, go to bed.'],
      ['Blaster', 'MORNING ALL! QUARRY\'S SHUTTING! MIND YOUR HEADS!'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Blaster', 'Nobody panic! It\'s only controlled! It\'s nearly always controlled!'] },
      { on: (e) => e.type === 'lay', say: ['Quill', 'That\'s a six-second fuse. Somebody pull it out!'], teaches: true },
      { on: (e) => e.type === 'fuse', say: ['Blaster', 'Oi! That\'s Company string!'] },
      { on: (e) => e.type === 'break', say: ['Boxer', 'That was good stone.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 3, say: ['Clerk', 'Overtime is approved! Time and a half! Chins up, everyone!'] },
      { on: (e, s) => e.type === 'wave' && s.round === 3, say: ['Pockets', 'He\'s cheering them up with ARITHMETIC. Get him first.'], teaches: true },
      { on: (e, s, u) => e.type === 'hurt' && e.cause === 'blast' && u.kind !== 'boxer' && /\d$/.test(u.id), say: ['Navvy', 'Whose side is that thing ON?'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 5, say: ['Tallow', 'One more push. They\'re nearly out of string.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Blaster', 'That\'s the end of the box. Anyone got a lift to the station?'] },
    ],
    castAfter: ['boxer', 'tallow', 'quill', 'gilt', 'marrow'],
    after: [
      'Evening. The stone is going up the hill on rollers, with every animal on the farm on the ropes, a few to each. Boxer starts towards a rope, and Tallow steps in front of him.',
      ['Tallow', 'No. Sit. There are sixty-two of us, and it\'s only stone.'],
      ['Boxer', 'What do I do, then?'],
      ['Tallow', 'You watch. You say "well done". It\'s a real job. I do it all day.'],
      'He thinks about it. A hen goes past, pulling.',
      ['Boxer', 'Well done.'],
      'Gilt is writing in a ledger. She turns it round so they can all see the page.',
      ['Augusta Gilt', 'Everyone\'s hours, side by side. Boxer has stood four watches in a row.'],
      ['Augusta Gilt', 'If we write the work down, nobody can do too much. Or be asked to.'],
      ['Quill', 'That\'s sensible.'],
      ['Marrow', 'Who writes down yours?'],
      ['Augusta Gilt', 'You do, Marrow. Here\'s the pencil.'],
      'Marrow takes it. She does write it down, every day, for eleven days. Then there is a new ledger, and it stays on Gilt\'s desk.',
    ],
    glimpse: 'White stone, cut square, going up a hill on rollers. The animals on the ropes are singing. It is the same stone. Some of these blocks are already old.',
    won: ['Good straight stone', 'Everyone is white from ears to boots, and the mill has somewhere to stand.'],
    lost: { stone: ['No stone left', '"We\'ll cut some more," says Boxer. "I\'ll keep watch." Try again.'], '': ['Back to the barn', 'The squad is bruised, dusty and not beaten. The chalk isn\'t going anywhere.'] },
  },
};
