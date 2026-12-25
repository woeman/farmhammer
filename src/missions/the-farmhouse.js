// Campaign 3, mission 8: The Farmhouse. The design is docs/campaign-3/8-the-farmhouse.md.
// Two people in good grey coats, one deed, seven pages. They have one Nerve between them. What comes after is in the-door.js.
import { cellAt, distance } from '../battle/hex.js';
import { passTo } from '../battle/lamp.js';
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';
import { THE_ROAD } from './the-door.js';

const terrain = readPlan(`
  . . . . . . .
  . B . . . B .
  . . . . . . .
  . . C C . . .
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . . . . . . .
  # # . . . # #`);

export const MANTEL = cellAt(3, 0), PAGES = 7;
const UP_AT = 18, COST = 3, MASTERS = ['augusta', 'director'];
const masters = (state) => active(state, 'humans').filter((u) => MASTERS.includes(u.kind));
const isMaster = (unit) => MASTERS.includes(unit.kind);

export const THE_FARMHOUSE = {
  id: 'the-farmhouse',
  terrain,
  start: [['tallow', 2, 8], ['boxer', 3, 7], ['clarion', 4, 8], ['marrow', 3, 8],
    ['augusta', 2, 2], ['director', 4, 2], ['trustee', 3, 4], ['latchkeeper', 1, 4], ['latchkeeper', 5, 4]],
  waves: [
    { round: 3, units: [['trustee', 0, 0]] },
    { round: 5, units: [['clerk', 6, 0], ['navvy', 0, 0]] },
  ],
  reserves: [{ round: 1, units: [['navvy', 0, 0], ['navvy', 6, 0]] }],
  light: { start: 3, most: 6 },
  lamp: null, // Gilt has it, in a glass case. See `work`.
  squad: { fixed: ['tallow', 'boxer'], choose: 2, from: ['nettle', 'quill', 'pockets', 'clarion', 'marrow'], suggest: ['clarion', 'marrow'], places: [[2, 8], [3, 7], [4, 8], [3, 8]] },
  goal: { pages: 0, up: false, taken: false },

  rules: {
    settle(state, { end, leave, say }) {
      const both = masters(state), { goal } = state;
      if (!both.length) { leave(); end('won'); return; }
      if (both[0].hp <= UP_AT && !goal.up) { goal.up = true; say('getup', { units: both.map((u) => u.id) }); }
    },
    /** A Trustee who runs is money wasted. */
    gone(state, unit, { hurt }) {
      const slate = masters(state).find((u) => u.kind === 'director');
      if (unit.kind === 'trustee' && slate) hurt([{ unit: slate, amount: COST }], 'bill');
    },
    roundOver(state, { say, end }) {
      state.goal.pages++;
      say('page', { page: state.goal.pages, of: PAGES });
      if (state.goal.pages === PAGES) end('lost', 'signed');
    },
    rooted: (state, unit) => isMaster(unit) && !state.goal.up,
    inTheWay: () => [MANTEL],
    job: (state, unit) => (!state.goal.taken && distance(unit.cell, MANTEL) === 1 ? { id: 'skull', name: 'Take the lantern', small: 'Break the glass' } : null),
    work(state, unit, { say }) {
      state.goal.taken = true;
      passTo(state, unit.id);
      say('glass', { unit: unit.id, cell: MANTEL });
      say('lantern', { unit: unit.id });
    },
    goalText: (state) => `Gilt and Slate ${masters(state)[0]?.hp ?? 0} Nerve. Page ${state.goal.pages} of ${PAGES}`,
    urgent: ({ goal }) => goal.pages >= PAGES - 2,
    hint: (state) => (state.round === 1 ? 'Gilt and Slate have one Nerve between them. A hit on either counts against both.'
      : state.round === 2 && !state.goal.taken ? 'The skull is in a glass case at the top of the room. Get next to it and take it back.'
        : state.goal.pages === PAGES - 1 ? 'They sign the last page when this round ends.' : null),
    signs: ({ goal }) => [{ id: 'deed', kind: 'deed', cell: cellAt(3, 3), pages: goal.pages }, { id: 'case', kind: goal.taken ? 'caseopen' : 'case', cell: MANTEL }],
    /** Both of them always have their names over their heads. */
    named: isMaster,
  },

  words: {
    place: 'The farmhouse dining room', turn: 'The new masters', enemies: 'A pen is scratching.',
    help: [
      ['Make them both leave.', 'Gilt and Slate have one Nerve of 32 between them. Anything that hurts either one comes off it.'],
      ['Seven pages.', 'They sign one at the end of each round. After the seventh, the farm is sold.'],
      ['Costs.', 'Each Trustee who runs takes 3 off their Nerve. Nobody else running does anything to them.'],
      ['They sit until 18.', 'At 18 Nerve or less they get up from the table and come for you.'],
      ['The skull is in the glass case', 'at the top of the room. A hero next to it can use their act to take it. Then it gives Light again, and there is Major\'s Dream.'],
    ],
    cast: ['boxer', 'tallow', 'hasp', 'gilt', 'slate'],
    stand: [[4, 7], [3, 7], [2, 6], [2, 2], [3, 2]],
    before: [
      'The white front door. Hasp is standing in front of it with a ring of keys. Behind him is another ferret, asleep on his feet, with amber light creeping up his collar.',
      ['Hasp', 'I was told to keep this door shut, sir. Madam. Nobody told me who for.'],
      ['Boxer', 'Morning, Hasp.'],
      ['Hasp', '...Good morning, sir.'],
      'He looks at the keys for a while. Then he turns round and unlocks it.',
      ['Hasp', 'I\'ve never opened one before. Isn\'t that funny? I\'ve only ever done the other thing.'],
      'The dining room. Two figures at the table look up.',
      ['Director Slate', 'Do wipe your feet. We\'re nearly finished.'],
      ['Augusta Gilt', 'Tallow. Boxer. Oh, you\'re up. You look so much better.'],
      ['Augusta Gilt', 'It\'s a good agreement. Nobody would have to be cold again. I got it down to twelve clauses.'],
      ['Tallow', 'Who does it say we belong to?'],
      'Nobody answers. Slate turns over a page.',
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Director Slate', 'Clause one. The livestock.'] },
      { on: (e) => e.type === 'start', say: ['Nettle', 'She did NOT just say livestock.'], teaches: true },
      { on: (e) => e.type === 'page' && e.page === 1, say: ['Director Slate', 'Initial here, please. And here.'] },
      { on: (e) => e.type === 'hurt' && e.unit.startsWith('augusta'), always: true, say: ['Augusta Gilt', 'I kept you ALIVE! Every one of you! I did the sums!'] },
      { on: (e) => e.type === 'hurt' && e.unit.startsWith('director') && e.cause !== 'bill', say: ['Director Slate', 'I bought this farm once before, you know. It was no trouble at all.'] },
      { on: (e) => e.type === 'run' && e.unit.startsWith('trustee'), say: ['Director Slate', 'I was told they were reliable.'] },
      { on: (e) => e.type === 'getup', always: true, say: ['Augusta Gilt', 'You don\'t know what it\'s like! Lying there, counting what\'s left!'] },
      { on: (e) => e.type === 'getup', always: true, say: ['Tallow', 'I count every NIGHT!'] },
      { on: (e) => e.type === 'strike' && e.unit === 'boxer' && e.target.startsWith('augusta'), say: ['Boxer', 'I don\'t want to do this, Augusta. Put the pen down.'] },
      { on: (e) => e.type === 'glass', say: ['Tallow', 'There you are. You\'re cold. Come here.'], teaches: true },
      { on: (e) => e.type === 'page' && e.page === PAGES - 1, say: ['Quill', 'One page left! Get them AWAY from that table!'], teaches: true },
      { on: (e) => e.type === 'hurt' && MASTERS.some((k) => e.unit.startsWith(k)) && e.hp > 0 && e.hp <= 6, always: true, say: ['Tallow', 'It\'s the graft, Gilt. It\'s giving you orders. Let us take it off.'] },
      { on: (e) => e.type === 'hurt' && MASTERS.some((k) => e.unit.startsWith(k)) && e.hp > 0 && e.hp <= 6, always: true, say: ['Augusta Gilt', 'There\'s no graft.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', always: true, say: ['Augusta Gilt', 'There\'s no graft, Tallow. I never wore one. It was only ever me.'] },
      { on: (e, s) => e.type === 'over' && s.why === 'signed', say: ['Director Slate', 'Lovely. Do shut the door as you go out.'] },
    ],
    glimpse: 'Nothing. The lantern is dark. If you wait, somebody comes and puts a flower in it.',
    holdsAfter: 'tallow',
    castAfter: ['tallow', 'gilt', 'slate', 'boxer', 'hasp'],
    standAfter: [[3, 7], [2, 6], [3, 4], [4, 7], [4, 8]],
    after: [
      'The pen is on the floor. The Latchkeepers are sitting by the wall, blinking. Slate puts on her hat. She looks at the deed, and at the page that isn\'t signed.',
      ['Director Slate', 'Well. I don\'t think I shall buy it a third time. It doesn\'t seem to stay bought.'],
      'Gilt hasn\'t moved. She is looking at the skull in Tallow\'s arms.',
      ['Augusta Gilt', 'It never said anything.'],
      ['Augusta Gilt', 'I told everyone it did. I sat up with it every night. I asked it if I was doing it right.'],
      ['Augusta Gilt', 'I\'d have done anything it told me. It just looked at me.'],
      ['Tallow', 'You could have asked us.'],
      ['Augusta Gilt', 'You\'d have said no.'],
      ['Tallow', 'Yes.'],
      'She thinks about that. She takes the big iron key off the chain round her neck and looks for someone to give it to. Boxer holds out his hand. Then he puts it on the table and leaves it there.',
      ['Boxer', 'You don\'t have to go. You could just stop.'],
      ['Augusta Gilt', 'I don\'t know how to live in the barn any more. I try to imagine it. I get as far as the straw.'],
      ['Augusta Gilt', 'I was good at the start. Wasn\'t I? You\'d tell me.'],
      ['Boxer', 'You were the best of us. On the first night. I remember.'],
    ],
    epilogue: THE_ROAD,
    door: true, // The story goes on from here in the-door.js, and it is the player who opens it.
    won: ['The house is empty', 'There are seven pages on the table. One of them isn\'t signed.'],
    lost: {
      '': ['Out into the yard', 'Somebody has shut the door behind you. There is still ink in the pen. Go back in.'],
      signed: ['The seventh page', 'They have signed for all of it. It isn\'t dry yet. Go back in, and leave them less time to write.'],
    },
  },
};
