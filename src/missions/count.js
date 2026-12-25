// Campaign 3, mission 3: The Count. The design is docs/campaign-3/3-the-count.md.
// Three things to find in a dark house, thin floorboards, and dinner going on upstairs.
import { cellAt, colRow, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, sideOf } from '../battle/units.js';
import { RATIONS } from './lamp-round.js';

const terrain = readPlan(`
  . . . . . . .
  . # # . # # .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . # # . # # .
  . . . . . . .`);
const HOME = 7; // The first of the two rows by the scullery door.

export const CREAKS = [[3, 2], [1, 4], [3, 4], [5, 4], [3, 6]].map((at) => cellAt(...at));
export const FINDS = {
  book: { name: 'Read the book', small: 'Everyone\'s names', sign: 'Book', cell: cellAt(1, 0) },
  bucket: { name: 'Take the bucket', small: 'It\'s full of nails', sign: 'Bucket', cell: cellAt(5, 0) },
  desk: { name: 'Search the desk', small: 'Top drawer', sign: 'Desk', cell: cellAt(0, 5) },
};
const MOST = 5;     // Noise that wakes the house.
const PUDDING = 4;  // From this round, each squad turn adds 1.
/** Who comes down the back stairs once it wakes: at once, and twice more. */
const STAIRS = [['latchkeeper', 0, 0], ['latchkeeper', 6, 0]], AGAIN = [0, 2, 4];

const left = ({ goal }) => Object.keys(FINDS).filter((id) => !goal.found.includes(id));
const inside = (state) => active(state, 'fold').filter((u) => colRow(u.cell)[1] < HOME).length;

function noise(state, amount, { say }, why, cell = null) {
  if (state.goal.awake || !amount) return;
  state.goal.noise += amount;
  say('noise', { amount, noise: state.goal.noise, why, cell });
}

function rouse(state, { say, arrivals }) {
  if (state.goal.awake) return;
  state.goal.awake = state.round;
  state.waves = AGAIN.map((later) => ({ round: state.round + later, units: STAIRS }));
  say('alarm', {});
  if (state.turn === 'humans') arrivals();
}

export const THE_COUNT = {
  id: 'the-count',
  terrain,
  start: [['pockets', 3, 8], ['tallow', 2, 8], ['clarion', 4, 8], ['latchkeeper', 0, 3], ['latchkeeper', 6, 5], ['crier', 4, 4], ['trustee', 2, 2], ['ox', 3, 1], ['latchkeeper', 5, 2], ['latchkeeper', 1, 6]],
  light: RATIONS,
  skull: false,
  squad: {
    fixed: ['pockets', 'tallow'], choose: 1, from: ['nettle', 'clarion', 'marrow'], suggest: ['clarion'], places: [[3, 8], [2, 8], [4, 8]],
    absent: ['boxer', 'His stall is swept. That is why you are going.'],
  },
  goal: { found: [], noise: 0, awake: null },

  rules: {
    settle(state, { end }) { if (!left(state).length && !inside(state) && active(state, 'fold').length) end('won'); },
    creaks: (state, cell) => !state.goal.awake && CREAKS.includes(cell),
    moved(state, unit, tell, path) {
      if (sideOf(unit) !== 'fold') return;
      for (const cell of path.slice(1)) if (CREAKS.includes(cell)) noise(state, 1, tell, 'creak', cell);
    },
    gone(state, unit, tell) { noise(state, 1, tell, 'stir', unit.cell); },
    /** Hit someone who is dozing and don't quite wake them, and they shout. */
    withstood(state, unit, tell) { rouse(state, tell); },
    squadDone(state, tell) {
      if (state.round >= PUDDING) noise(state, 1, tell, 'pudding');
      if (state.goal.noise >= MOST) rouse(state, tell);
    },
    job: (state, unit) => left(state).filter((id) => distance(FINDS[id].cell, unit.cell) === 1).map((id) => ({ id, name: FINDS[id].name, small: FINDS[id].small })),
    work(state, unit, { say }, { id }) {
      state.goal.found.push(id);
      say('find', { unit: unit.id, find: id, cell: FINDS[id].cell, left: left(state).length });
    },
    inTheWay: () => Object.values(FINDS).map((f) => f.cell),
    order: (state, unit) => (state.goal.awake ? null : { type: 'wait', unit: unit.id }),
    quiet: (state) => !state.goal.awake,
    careful(state) {
      const { awake, noise: now } = state.goal, next = now + (state.round >= PUDDING ? 1 : 0);
      return !awake && next >= MOST ? `That makes ${next} Noise. End the turn like this, and the whole house wakes.` : null;
    },
    goalText(state) {
      const to = left(state).length, { awake, noise: now } = state.goal;
      return `${to ? `Found ${3 - to} of 3` : inside(state) ? `Out! ${inside(state)} still inside` : 'All found'}. ${awake ? 'They are awake!' : `Noise ${Math.min(now, MOST)} of ${MOST}`}`;
    },
    urgent: ({ goal }) => Boolean(goal.awake) || goal.noise >= MOST - 1,
    hint: (state) => (!left(state).length ? 'Get everyone back to the two bottom rows.'
      : state.goal.awake ? 'They know. Find the rest and get out.'
        : state.round === 1 ? 'Stand next to a thing to search it. The marked boards creak, and 5 Noise wakes the house.'
          : state.round >= PUDDING - 1 ? 'Dinner is nearly over. From round 4, each turn adds 1 Noise.' : 'Everyone is dozing. Leave them be, or wake them with one hit.'),
    signs: (state) => [
      ...Object.entries(FINDS).map(([id, { cell, sign }]) => ({ id, kind: id, cell, done: state.goal.found.includes(id), text: state.goal.found.includes(id) ? '' : sign })),
      ...(state.goal.awake ? [] : [{ id: 'creaks', kind: 'creaks', cell: CREAKS[0], cells: CREAKS }]),
    ],
  },

  words: {
    place: 'The farmhouse, downstairs', caught: 'The house will wake', turn: 'The house', enemies: 'Nobody has noticed.',
    help: [
      ['Find three things.', 'Stand next to the book, the bucket or the desk, and use a hero\'s act.'],
      ['Then get out.', 'Everyone still standing has to be in the bottom two rows.'],
      ['Mind the boards.', 'Each marked board a hero steps on or crosses adds 1 Noise. Heroes take the quietest way by themselves.'],
      ['5 Noise wakes the house', 'when your turn ends. From round 4, each turn adds 1. So does waking an animal.'],
      ['Hit hard or not at all.', 'One who wakes from a single hit goes home quietly. One who doesn\'t will shout.'],
    ],
    cast: ['pockets', 'tallow', 'hasp'],
    stand: [[4, 8], [4, 6], [3, 8]], // Clear of the tables.
    before: [
      'Under the kitchen window. Upstairs, glasses clink. Tallow is very quiet, which is not like her.',
      ['Pockets', 'In, look, out. I know this house. I\'ve been in every wall of it.'],
      ['Tallow', 'The book will have his name in it. She said so. "If your name\'s in it, we\'ll come for you."'],
      ['Pockets', 'Tallow. What if his name\'s crossed out?'],
      ['Tallow', 'Then I\'ll want to see the handwriting.'],
      'The scullery door opens before Pockets has touched it. Hasp is on the other side with a very small candle.',
      ['Hasp', 'Good evening. I\'m on my rounds. I shall be going the other way.'],
      ['Pockets', 'Why?'],
      ['Hasp', 'He used to say good night to me, sir. The horse. Nobody else ever has.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Pockets', 'Edges of the boards. Never the middle.'] },
      { on: (e) => e.type === 'noise' && e.why === 'creak', say: ['Tallow', 'Sorry. Sorry.'], teaches: true },
      { on: (e) => e.type === 'noise' && e.why === 'pudding', say: ['From upstairs', 'Is that the pudding? Oh, how lovely.'] },
      { on: (e) => e.type === 'find' && e.find === 'book', say: ['Tallow', 'Quill. Thimble. Bramble. Pip. And... no. No, no.'], teaches: true },
      { on: (e) => e.type === 'find' && e.find === 'bucket', say: ['Pockets', 'Two bags. Somebody\'s kept them. Why would you keep them?'], teaches: true },
      { on: (e) => e.type === 'find' && e.find === 'desk', say: ['Pockets', 'It\'s a receipt. Tallow, it\'s a RECEIPT.'], teaches: true },
      { on: (e) => e.type === 'alarm', say: ['Crier', 'THIEVES! Thieves in the house! Thieves with FAMILIAR FACES!'] },
      { on: (e) => e.type === 'find' && e.left === 0, say: ['Tallow', 'I\'ve got it. Out. I can\'t be in here any more.'], teaches: true },
      { on: (e, s) => e.type === 'over' && e.result === 'won' && !s.goal.awake, say: ['Tallow', 'Not one of them looked up. They were laughing.'], teaches: true },
      { on: (e, s) => e.type === 'over' && e.result === 'won' && s.goal.awake, say: ['Pockets', 'Run now, cry later. That\'s professional advice.'], teaches: true },
    ],
    castAfter: ['pockets', 'tallow', 'gilt'],
    after: [
      'The long hall, on the way out. A row of portraits. Tallow holds up her candle to each one, and they go back in time.',
      ['Tallow', 'That\'s Thrale. That\'s his father. That\'s a grandfather. Same nose.'],
      ['Pockets', 'Who\'s this one? He\'s got a lovely coat, but look at his...'],
      'The last portrait is almost black with age. A good coat, a gold chain, a hand resting on a chair. It isn\'t a hand. It is a hoof.',
      ['Tallow', 'Same nose.'],
      'Outside, behind the woodpile. Pockets tips the two bags onto the snow and sorts them by touch.',
      ['Pockets', '"Stay." Thirty-two. All different. Old ones, bent ones. One\'s been chewed.'],
      ['Pockets', '"Go." Thirty-two. Twenty-nine are old. And three are brand new, out of the same box.'],
      ['Tallow', 'Thirty-two to twenty-nine.'],
      ['Tallow', 'She won. Quill won. We walked her to the gate, and she\'d WON.'],
      'A door opens, and there is Gilt with a lamp, in her stockings. She sees the paper in Tallow\'s hand. She doesn\'t call anybody.',
      ['Augusta Gilt', 'I asked him, Tallow. I sat with him and I told him all of it. The debt, the season, the Company.'],
      ['Augusta Gilt', 'He said, "Will it keep everyone safe?" And I said yes. And he said, "All right, then."'],
      ['Tallow', 'Of COURSE he did!'],
      ['Augusta Gilt', 'One season. It clears everything. I didn\'t trick him. I want you to know that I didn\'t.'],
      ['Tallow', 'You knew what he\'d say. That\'s what the trick was.'],
      ['Augusta Gilt', '...They left an hour ago. By the low road.'],
      'She stands there a moment longer. Then she goes in, and shuts the door quietly, so as not to wake anyone.',
    ],
    glimpse: 'A painter\'s studio. The sitter is trying on a coat. It doesn\'t fit yet. "Leave out the hooves?" asks the painter. "No," says the sitter. "Not this time."',
    won: ['It was in the book', 'Five names crossed out. The ink on the last one is still wet.'],
    lost: { '': ['Out through the scullery', 'Hasp holds the door, and looks the other way. Dinner will be just as long tomorrow. Try again.'] },
  },
};
