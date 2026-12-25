// Campaign 2, mission 8: The Bill. The design is docs/campaign-2/8-the-bill.md.
// Director Slate fears costs, not Panic. Then the farm holds an inquiry, and Quill walks to the gate.
import { cellAt } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { sheet } from '../battle/units.js';

const terrain = readPlan(`
  ~ . . . . . ~
  . . . . . . .
  . B . . . B .
  . . . ~ . . .
  . # . . . # .
  . . . . . . .
  . . ^ . ^ . .
  . . ^ ^ . . .
  . . . . . . .`);
const MILL = cellAt(2, 8), STONES = [[2, 5], [4, 5], [3, 5]];
const COST = 4, SHIFT_AT = 10, SHIFT = [['navvy', 0, 2], ['clerk', 6, 2]], TRACTORS = 2;
const slateOf = (state) => state.units.find((u) => u.kind === 'slate');

export const THE_BILL = {
  id: 'the-bill',
  terrain,
  start: [['quill', 3, 6], ['tallow', 3, 8], ['nettle', 1, 7], ['marrow', 4, 7], ['slate', 3, 0], ['tractor', 3, 2]],
  waves: [{ round: 2, units: [['navvy', 5, 0], ['clerk', 1, 0], ['chainman', 5, 1]] }, { round: 3, units: [['tractor', 1, 0], ['navvy', 4, 0]] }],
  props: ({ stone }) => STONES.slice(0, stone).map((at) => ['stone', ...at]),
  light: { plan: true, lamps: true },
  squad: { fixed: ['quill', 'tallow'], choose: 2, from: ['nettle', 'pockets', 'clarion', 'marrow'], suggest: ['nettle', 'marrow'], note: 'Boxer is asleep.', places: [[3, 6], [3, 8], [1, 7], [4, 7]] },
  goal: { stopped: 0, roused: false, shift: false },

  rules: {
    settle(state, { hurt, join, say, end }) {
      const slate = slateOf(state), { goal } = state;
      if (!slate) return;
      for (const stopped = state.units.filter((u) => u.kind === 'tractor' && u.out).length; goal.stopped < stopped;) {
        goal.stopped++;
        if (slate.out) continue;
        say('bill', { unit: slate.id, amount: COST });
        hurt([{ unit: slate, amount: COST }], 'bill');
      }
      if (slate.out) { end('won'); return; }
      if (slate.hp < sheet(slate).hp) goal.roused = true;
      if (slate.hp < SHIFT_AT && !goal.shift) {
        goal.shift = true;
        say('whistle', { unit: slate.id });
        say('wave', { units: SHIFT.map(([kind, col, row]) => join(kind, cellAt(col, row)).id) });
      }
    },
    /** She holds her place until something costs her. */
    rooted: (state, unit) => unit.kind === 'slate' && !state.goal.roused,
    inTheWay: () => [MILL],
    goalText: (state) => `Slate ${slateOf(state)?.hp ?? 0} Nerve. Tractors stopped ${state.goal.stopped} of ${TRACTORS}`,
    hint: (state) => (state.round === 1 ? 'Make Slate leave. Hit her, or stop her tractors: each one costs her 4 Nerve.' : null),
  },

  words: {
    place: 'The top of Harrow Hill', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Make Director Slate leave.', 'Everyone still with her goes too.'],
      ['Costs, not fear.', 'Panic does nothing to her. Each tractor that stops takes 4 off her Nerve.'],
      ['Second shift.', 'The first time she falls below 10 Nerve, two more men come from the sides.'],
    ],
    cast: ['quill', 'tallow', 'slate'], castAfter: ['quill', 'tallow', 'gilt', 'hasp'],
    before: [
      'Morning, and thin sun. Quill hasn\'t slept. She is up the mill with a pot of glue and a great deal of rope. Tallow is holding the ladder.',
      ['Tallow', 'Come down and eat something.'],
      ['Quill', 'It\'ll turn. It\'ll turn crooked, but it\'ll turn. I only need the morning.'],
      ['Director Slate', 'Then I am sorry to interrupt.'],
      'She is alone at the front, in a clean grey coat, with a folder. A tractor idles behind her like a taxi.',
      ['Director Slate', 'Eight tractors. Two hundred and nine hats. One tea urn. I\'ve brought the bill.'],
      ['Director Slate', 'Or I can take the mill, and we\'ll call it settled. I\'m told it\'s cracked. I\'m not fussy.'],
      ['Quill', 'Told by whom?'],
      ['Director Slate', 'Oh, one hears things. Shall we?'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Director Slate', 'Do take your time. I\'m charging by the hour.'] },
      { on: (e, s, u) => e.type === 'strike' && u?.kind === 'slate', say: ['Director Slate', 'That\'s coming off your side of the page.'] },
      { on: (e, s, u) => e.type === 'run' && !['tractor', 'slate'].includes(u?.kind), say: ['Director Slate', 'He was temporary.'] },
      { on: (e) => e.type === 'bill', say: ['Director Slate', 'That one was NEW.'] },
      { on: (e) => e.type === 'bill', say: ['Pockets', 'She felt that! Break the EXPENSIVE things!'], teaches: true },
      { on: (e, s, u) => e.type === 'hurt' && u?.kind === 'slate' && e.hp > 0, say: ['Director Slate', 'I see. I shall have to do this myself. I usually do.'] },
      { on: (e) => e.type === 'whistle', say: ['Director Slate', 'Second shift, please!'] },
      { on: (e, s, u) => e.type === 'hurt' && u?.kind === 'slate' && e.hp > 0 && e.hp < 5, say: ['Director Slate', 'This hill is becoming very poor value.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Director Slate', 'No. It doesn\'t add up any more. Good day to you.'] },
    ],
    after: [
      'Slate closes the folder, puts the cap back on her pen, and walks down the hill. At the bottom, she thinks nobody can see her, and she runs.',
      'Quill pulls out the last peg. The sails catch. The mill groans, leans, and turns.',
      ['Quill', 'There. There! Oh, look at it. Everybody, look!'],
      'Windows light up all the way down the hill. The light is a little paler than it was. Everyone is too happy to say so.',
    ],
    epilogue: [{ place: 'barn-awake', cast: ['quill', 'gilt', 'tallow', 'hasp'], stand: [[3, 6], [2, 7], [4, 7], [3, 8]], scene: ({ farm }) => [
      'The long barn, that evening. Everyone is here but Boxer, who is asleep. The bucket is on the floor. Quill stands beside it, still covered in glue.',
      ['Augusta Gilt', 'I don\'t like this any more than you do. We\'ll ask what happened, and that\'s all.'],
      ['Tattle', 'Question the first! Did Quill open the sluice without asking?'],
      ['Quill', 'Yes.'],
      ['Tattle', 'Question the second! Did it crack the mill?'],
      ['Quill', 'Yes. I\'d do it again.'],
      ...(farm.plan === 'store' ? [
        ['A hen', 'We saved that light. All of us. We went without for it.'],
        ['Quill', 'I know. You saved it for the worst night. That was the worst night.'],
      ] : [
        ['A hen', 'Our pipe went cold. In the snow. The chicks were in there.'],
        ['Quill', 'I know. I\'m sorry. He\'d gone cold too.'],
      ]),
      ['Tallow', 'She saved Boxer\'s life!'],
      ['Augusta Gilt', 'She did. And next time it might be a mill with children asleep beside it.'],
      ['Augusta Gilt', 'I don\'t know what\'s right. So let\'s do what we always do. A nail to stay. A nail to go.'],
      { choose: 'You hold a nail. The bucket has two sides.', options: ['A nail to stay', 'A nail to go'] },
      ['Tattle', 'Thirty-two to stay! Thirty-two to go! A tie!'],
      ['Tallow', 'Sixty-four.'],
      ['Tattle', 'That is correct!'],
      ['Tallow', 'Boxer\'s asleep. Quill wasn\'t given a nail. It should be sixty-one.'],
      ['Tallow', 'It\'s always sixty-four. It doesn\'t matter who\'s in the room.'],
      'Nobody answers. It has been a long night, and they are tired, and the light is very bright.',
      ['Hasp', 'There\'s a rule for ties, miss. In the book. "The farm shall take the careful course."'],
      ['Quill', 'I don\'t remember that rule.'],
      ['Hasp', 'It\'s quite a new page.'],
      ['Augusta Gilt', '...Then I suppose that\'s what it says. Quill, I\'m so sorry. Take whatever you need.'],
    ] },
    { walk: true }, // See ui/walk.js.
    { place: 'barn-awake', cast: ['boxer', 'tallow'], stand: [[4, 8], [5, 7]], lying: ['boxer'], scene: [
      'In the barn, Boxer wakes up.',
      ['Boxer', 'Did everyone get back?'],
      'Tallow opens her mouth. She looks at him, and shuts it again.',
    ] },
    { place: 'farmhouse-snow', cast: ['gilt', 'tallow', 'hasp'], stand: [[3, 6], [2, 7], [4, 7]], scene: [
      'The next morning. The mill turns. Tattle is on the roof with the news.',
      ['Tattle', 'Good morning, Coldharrow! The mill is mended! All sixty-three of us are well!'],
      ['Tallow', 'Sixty-two.'],
      'Two Latchkeepers are carrying a desk across the yard. The white farmhouse door is open. Gilt holds it with her foot, because her arms are full of ledgers.',
      ['Augusta Gilt', 'It\'s only for the paperwork. There\'s no room in the barn, and the ink freezes.'],
      ['Augusta Gilt', 'Come and see me any time. Just knock.'],
      'The door closes. Upstairs, a lamp goes on. In the barn, the skull in its lantern turns, very slightly, to look at the house.',
      'END OF CAMPAIGN 2',
    ] }],
    glimpse: 'A road in the snow, seen from the trees. A goose is walking along it with a scarf on. Between the trunks, other animals are watching her. One of them holds up a lamp. It is amber.',
    won: ['The mill turns', 'Slate has gone, and nobody owes anybody anything. The light is on in every window.'],
    lost: { '': ['Back to the barn', 'Slate makes a small note in the margin. She will be here all day, and so will the hill.'] },
  },
};
