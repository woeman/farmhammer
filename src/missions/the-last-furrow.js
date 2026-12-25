// Campaign 3, mission 7: The Last Furrow. The design is docs/campaign-3/7-the-last-furrow.md.
// Boxer rings the bell himself, and the Thunderplough does the work it was made for. This time he doesn't pull alone.
import { cellAt, colRow, step } from '../battle/hex.js';
import { besideMachine, toll } from '../battle/machine.js';
import { standing } from '../battle/company.js';
import { readPlan } from '../battle/plan.js';

const terrain = readPlan(`
  . . . . . . .
  . . . . . . .
  . . . . . . .
  . B . . . B .
  . . . . . . .
  . . . . . . .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . . . . . . .
  . . . . . . .
  . . . . . . .
  . . . . . . .`);

export const MILL_TOP = cellAt(3, 1);
const MAINS = [[3, 7], [1, 5], [5, 5], [3, 3]], ALL = 3;
export const CLAY = 3; // Strain that each main puts on, as it breaks.
export const EASE = 2; // Strain that one hero on a rope takes off.
const left = (state) => standing(state, 'main').length;

/** The first main, and the way to it, while the player is still finding out how the thing steers. */
function firstWay(state) {
  const cells = [];
  for (let at = state.machine.cell; colRow(at)[1] > 7;) { at = step(at, colRow(at)[1] % 2 ? 4 : 5); cells.push(at); }
  return cells.slice(1);
}

export const THE_LAST_FURROW = {
  id: 'the-last-furrow',
  terrain,
  start: [['boxer', 3, 12], ['quill', 2, 8], ['clarion', 4, 8], ['marrow', 3, 8],
    ['tractor', 1, 4], ['tractor', 5, 4], ['ox', 3, 5], ['ram', 2, 4], ['latchkeeper', 4, 4], ['trustee', 3, 4]],
  waves: [
    { round: 2, units: [['navvy', 1, 0], ['navvy', 5, 0], ['chainman', 2, 0]] },
    { round: 3, units: [['ram', 0, 6], ['latchkeeper', 6, 6]] },
    { round: 4, units: [['tractor', 4, 0], ['chainman', 2, 0]] },
  ],
  props: [...MAINS.map((at) => ['main', ...at]), ['oldmill', 3, 1]],
  // Nobody has to be driven off here, so an empty furnace always means the work wasn't finished.
  bell: ({ plan }) => ({ round: 1, at: [3, 11], fire: 5, strain: 0, ease: plan !== 'store', mayRemain: -1 }),
  light: { start: 4, most: 6 },
  skull: false,
  worn: { boxer: { hp: 8 } },
  squad: {
    fixed: ['boxer'], choose: 3, from: ['tallow', 'nettle', 'quill', 'pockets', 'clarion', 'marrow'], suggest: ['quill', 'clarion', 'marrow'], places: [[3, 12], [2, 8], [4, 8], [3, 8]],
    note: 'Boxer is in the harness.',
  },
  goal: { cut: 0, pulling: [], together: false },

  rules: {
    setUp(state, tell) {
      toll(state, tell);
      state.store = state.farm.plan === 'store' ? 'full' : null;
    },
    openStore(state, { say }) {
      state.machine.strain = 0;
      say('ease', { strain: 0 });
    },
    storeText: 'All the Strain, once',
    /** Each main is a yard down in clay, and he feels every one of them. */
    settle(state, { say, end }) {
      const cut = MAINS.length - left(state);
      if (cut > state.goal.cut) {
        state.machine.strain += (cut - state.goal.cut) * CLAY;
        state.goal.cut = cut;
        say('clay', { cut, strain: state.machine.strain });
      }
      if (!left(state)) end('won');
    },
    newRound(state) { state.goal.pulling = []; },
    job(state, unit) {
      if (!besideMachine(state, unit.cell)) return null;
      const { strain } = state.machine;
      return { id: 'heave', name: 'Pull with him', small: strain ? `Strain −${Math.min(EASE, strain)}` : 'No Strain yet', off: !strain };
    },
    work(state, unit, { say }) {
      const { machine, goal } = state;
      machine.strain = Math.max(0, machine.strain - EASE);
      goal.pulling.push(unit.id);
      const all = goal.pulling.length === ALL;
      goal.together ||= all;
      say('heave', { unit: unit.id, strain: machine.strain, all });
    },
    goalText: (state) => `Mains cut ${MAINS.length - left(state)} of ${MAINS.length}`,
    urgent: (state) => state.machine.fire <= 2,
    hint(state) {
      if (state.machine.choked) return null;
      if (state.machine.pulled.includes('drive') && state.machine.strain) return 'A hero next to the machine can pull with him, and take 2 Strain off.';
      return state.round === 1 ? 'Pull Drive, and walk him through the iron main.' : state.machine.fire === 1 ? `Last round of fire, and ${left(state)} to cut.` : null;
    },
    signs(state) {
      if (!state.machine || state.round > 1 || state.over || left(state) < MAINS.length) return [];
      return firstWay(state).map((cell) => ({ id: `way-${cell}`, kind: 'way', cell }));
    },
    pullers: ({ goal }) => goal.pulling,
  },

  words: {
    place: 'Harrow Hill and the long pasture', turn: 'The house and the Company', enemies: 'They are coming for his legs.',
    help: [
      ['Drive through all 4 mains.', 'Only the Thunderplough can break them. The fire lasts 5 rounds.'],
      ['Pull with him.', 'A hero next to the machine can use their act to take a rope. Each one takes 2 Strain off, and any number can pull.'],
      ['Each main puts 3 Strain on', 'as it breaks. They are a yard deep in clay.'],
      ['Strain above 5', 'when a round ends takes 2 Grit from Boxer. Above 8, the furnace chokes and next round has no levers.'],
      ['Chains', 'make Drive shorter, one hex for each. A hero next to the machine can cut one.'],
      ['The mill stays up.', 'The machine won\'t walk over it, and nobody wants it to.'],
    ],
    cast: ['boxer', 'tallow', 'quill', 'nettle', 'deacon'],
    stand: [[3, 6], [2, 7], [4, 7], [2, 5], [4, 5]],
    before: [
      'Dusk. The yard. Every lamp is dark. On the hill, the mill is so bright that it hurts to look at. All its light runs down four pipes into the farmhouse windows.',
      ['Quill', 'She\'s pulled all of it into the house. All of it, for the whole farm. It\'ll go white by morning.'],
      ['Deacon', 'It\'s starting again. I can hear it. It says to go home and lie down.'],
      ['Quill', 'Every graft on the farm will do what that house wants. Ours as well.'],
      ['Nettle', 'So we smash the mill.'],
      ['Quill', 'No! ...No. It\'s a good mill. It\'s the pipes. If we cut them, the light goes in the ground.'],
      ['Quill', 'It came out of the ground. It would go everywhere. But they\'re a yard deep in clay.'],
      'Everybody has the same thought. Nobody wants to say it. They are all careful not to look at Boxer.',
      ['Boxer', 'You\'d want a plough.'],
      ['Tallow', 'No.'],
      ['Boxer', 'I\'d like to, Tallow. It\'s been a fort and it\'s been a gun. Nobody\'s ever let it plough.'],
      ['Tallow', 'It\'ll take whatever you give it.'],
      ['Boxer', 'Then don\'t let me give it on my own.'],
      'He holds out a rope. Tallow looks at it. Behind her, the whole farm is already picking up the others.',
      'Boxer reaches up and rings the bell himself. One clear note.',
    ],
    lines: [
      { on: (e) => e.type === 'start', always: true, say: ['Boxer', 'Right. Shall we?'] },
      { on: (e) => e.type === 'heave', always: true, say: ['Boxer', 'Oh. Who\'s that? That\'s a lot better.'] },
      { on: (e) => e.type === 'heave', say: ['Tallow', 'It\'s all of us, you daft horse. Walk!'], teaches: true },
      { on: (e, s) => e.type === 'drive' && cut(e) && left(s) === 3, say: ['Quill', 'Look at it RUN! It\'s going down to the calves\' stall!'], teaches: true },
      { on: (e) => e.type === 'wake', always: true, say: ['Deacon', 'He\'s up! Give him a rope!'] },
      { on: (e) => e.type === 'chain', say: ['Nettle', 'Chains again! Don\'t they ever have a NEW idea?'] },
      { on: (e) => e.type === 'turn' && e.side === 'fold' && e.round === 2, say: ['Director Slate', 'That is Company plant! You are ploughing Company PLANT!'] },
      { on: (e, s) => e.type === 'drive' && cut(e) && left(s) <= 2, always: true, say: ['Augusta Gilt', 'Stop! You\'ll lose it all! We\'ll have nothing put by!'] },
      { on: (e, s) => e.type === 'drive' && cut(e) && left(s) <= 2, always: true, say: ['Boxer', 'It isn\'t lost, Augusta. It\'s just not in a cupboard.'] },
      { on: (e) => e.type === 'lever' && e.strain > 5, say: ['Tallow', 'It\'s drinking him! Everybody PULL!'], teaches: true },
      { on: (e, s) => e.type === 'drive' && cut(e) && left(s) === 1, always: true, say: ['Boxer', 'It\'s not heavy. It\'s never been heavy, has it? It was just only me.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && left(s) === 1, say: ['Clarion', 'One more! Straight on! Follow the... follow HIM!'], teaches: true },
      { on: (e) => e.type === 'over' && e.result === 'lost', always: true, say: ['Tallow', 'Stop. Stop. We\'ve got him. We\'ll do it in the morning, and we\'ll do it properly.'] },
    ],
    castAfter: ['boxer', 'tallow', 'quill', 'marrow', 'nettle'],
    after: [
      'The furrows fill. The whole hillside lights up, in lines, like a page being written on.',
      'The Thunderplough has stopped at the top of the hill. In the yard, lamps are coming on by themselves. Everywhere, grafts are turning from white to gold.',
      'The stable door opens. Boxer climbs down. Nobody has to carry him. He stands and looks back at the furrows.',
      ['Boxer', 'Did everyone get back?'],
      ['Tallow', 'Everyone. And you?'],
      'He checks. He has never been asked before.',
      ['Boxer', 'Yes. I think so.'],
      ['Boxer', 'They\'re not very straight.'],
      ['Marrow', 'Straight enough.'],
      'Quill has her hand on the mill. It is still turning. The crack is full of light.',
      ['Quill', 'It\'ll never hold a drop now. It just goes straight through.'],
      ['Quill', 'That\'s perfect. That\'s what I should have built.'],
      'Down the hill, one house is still lit, and it is still white. There are two shadows on the curtain, sitting at a table. One of them is holding a pen.',
    ],
    glimpse: 'The Thunderplough with its paint still wet and no war in it at all. Six animals walk in the traces, side by side. There is room for a seventh.',
    won: ['The whole hill is lit', 'Four furrows, not very straight, all the way down to the yard. You can read by them.'],
    lost: {
      '': ['Back to the yard', 'Everyone takes hold of the ropes, and they bring him home. The hill will be there tomorrow night.'],
      boxer: ['Boxer lets go', 'They got to him before it took too much. Pull with him, and cut the chains sooner.'],
      fire: ['The fire goes out', 'There was still a main in the ground. Drive has to reach all four before the furnace is cold.'],
    },
  },
};

/** Whether this walk of the machine's broke a main. */
function cut(event) { return event.flat.some((id) => id.startsWith('main')); }
