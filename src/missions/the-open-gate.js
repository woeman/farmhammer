// Campaign 3, mission 6: The Open Gate. The design is docs/campaign-3/6-the-open-gate.md.
// The gatehouse again, from the wrong side. Boxer stands in the road and knocks, and everyone in there knows that knock.
import { cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, find } from '../battle/units.js';

const terrain = readPlan(`
  . . . . . . .
  . B . . . B .
  . . . . . . .
  . . . . . . .
  ~ # # # # # ~
  . . . . . . .
  . C . . . C .
  . . . . . . .
  . . . . . . .`);

export const GATE = cellAt(3, 4), WINCH = cellAt(2, 2);
const TURNS = 3, KNOCK = 1;

/** Boxer has one thing to do, and it isn't an order. */
const busy = (state) => Object.assign(find(state, 'boxer'), { moved: true, acted: true });

export const THE_OPEN_GATE = {
  id: 'the-open-gate',
  terrain,
  start: [['boxer', 3, 5], ['nettle', 1, 7], ['clarion', 5, 7], ['marrow', 3, 7],
    ['ox', 3, 3], ['latchkeeper', 1, 3], ['latchkeeper', 5, 3], ['crier', 4, 2]],
  waves: [
    { round: 2, units: [['trustee', 2, 0], ['latchkeeper', 4, 0]] },
    { round: 4, units: [['ram', 1, 0], ['crier', 5, 0]] },
  ],
  reserves: [{ round: 1, units: [['ram', 5, 0], ['ram', 2, 1]] }, { round: 2, units: [['trustee', 5, 0]] }],
  light: { start: 3, most: 6 },
  skull: false,
  lamp: 'boxer',
  worn: { boxer: { hp: 12 } },
  squad: {
    fixed: ['boxer'], choose: 3, from: ['tallow', 'nettle', 'quill', 'pockets', 'clarion', 'marrow'], suggest: ['nettle', 'clarion', 'marrow'], places: [[3, 5], [1, 7], [5, 7], [3, 7]],
    note: 'Boxer stays at the gate and knocks.',
  },
  goal: { turns: 0, knocks: 0, grit: 12 },

  rules: {
    setUp: busy,
    newRound: busy,
    settle(state, { end, leave }) {
      const boxer = find(state, 'boxer');
      state.goal.grit = boxer.hp;
      if (boxer.out) { end('lost', 'boxer'); return; }
      if (active(state, 'fold').length === 1) { end('lost', 'alone'); return; }
      if (state.goal.turns < TURNS && (state.waves.length || active(state, 'humans').length)) return;
      leave();
      end('won');
    },
    rooted: (state, unit) => unit.kind === 'boxer',
    /** Three slow beats, as every round of the squad's ends. They know who that is. */
    squadDone(state, { say, hurt }) {
      state.goal.knocks++;
      say('knock', { unit: 'boxer', cell: GATE, times: state.goal.knocks });
      hurt(active(state, 'humans').map((unit) => ({ unit, amount: KNOCK })), 'knock');
    },
    job: (state, unit) => (unit.kind !== 'boxer' && distance(unit.cell, WINCH) <= 1 ? { id: 'winch', name: 'Turn the winch', small: `${state.goal.turns} of ${TURNS}` } : null),
    work(state, unit, { say }) {
      state.goal.turns++;
      say('wind', { unit: unit.id, cell: WINCH, turns: state.goal.turns });
    },
    goalText: (state) => `Winch ${state.goal.turns} of ${TURNS}. ${active(state, 'humans').length} to wake${state.waves.length ? ', more coming' : ''}`,
    urgent: (state) => find(state, 'boxer').hp <= 4,
    hint: (state) => (state.round === 1 ? 'Boxer knocks when you end the turn. Everyone in there loses 1 Hold. The ways in are at the two ends of the wall.'
      : state.round === 2 ? 'Get someone to the winch and turn it 3 times, or wake them all.' : null),
    signs: ({ goal, over }) => [{ id: 'gate', kind: over === 'won' ? 'gateopen' : 'gate', cell: GATE }, { id: 'winch', kind: 'winch', cell: WINCH, text: `Winch ${goal.turns}/${TURNS}` }],
  },

  words: {
    place: 'The gatehouse', turn: 'The Wintered', enemies: 'They are keeping the gate shut.',
    help: [
      ['Open the gate.', 'Turn the winch 3 times, or wake everyone once the last of them has come. A hero on the winch or next to it uses their act.'],
      ['Boxer knocks', 'each time you end the turn. Everyone in there loses 1 Hold or Nerve, whatever their Guard.'],
      ['He can\'t move or hit,', 'and he can be hurt. If he goes down, or all three of the others do, it\'s over for tonight.'],
      ['The gate stops everything.', 'The ways in are the broken ends of the wall.'],
      ['Boxer has the lamp.', 'Hand it on, once a round, to a hero next to him. The first time each hero takes it gives 1 Light.'],
    ],
    cast: ['boxer', 'nettle', 'tallow', 'pockets', 'clarion'],
    stand: [[3, 6], [2, 7], [4, 7], [3, 8], [4, 5]],
    before: [
      'The road, still dark. Nineteen animals, a few woken friends, and one lamp. In front of them is the gate, freshly painted, with a lock on it as big as a loaf.',
      ['Nettle', 'We could go over it. Marrow could go THROUGH it.'],
      ['Pockets', 'I could have that lock off before you\'ve finished being angry.'],
      ['Boxer', 'I\'d like to knock.'],
      ['Nettle', '...To KNOCK?'],
      ['Boxer', 'It\'s their gate as well. If you break it, they\'ll be frightened. If you knock, they can open it.'],
      ['Tallow', 'And if they don\'t?'],
      ['Boxer', 'Then I\'ll knock again.'],
      'On top of the wall, Clarion has found the place where he stood last time. He looks at the sky.',
      ['Clarion', 'Not yet. I\'ll tell you when. On time. Not a minute before.'],
    ],
    lines: [
      { on: (e) => e.type === 'knock' && e.times === 1, say: ['Boxer', 'Morning. It\'s only me.'] },
      { on: (e) => e.type === 'knock' && e.times === 1, say: ['Latchkeeper', 'The gate is closed. The gate is... I know that knock.'] },
      { on: (e) => e.type === 'knock' && e.times === 2, say: ['Boxer', 'It\'s Boxer. Is everyone all right in there?'] },
      { on: (e) => e.type === 'wave' && e.units.some((id) => id.startsWith('trustee')), say: ['Trustee', 'He\'s working for the Company! It was on the NEWS!'] },
      { on: (e) => e.type === 'knock' && e.times === 3, say: ['Boxer', 'I\'m not cross. I\'d just like to come home.'] },
      { on: (e) => e.type === 'wind' && e.turns === 1, say: ['Quill', 'It turns! Somebody\'s OILED it! Somebody was LISTENING!'], teaches: true },
      { on: (e) => e.type === 'hurt' && e.unit === 'boxer', say: ['Boxer', 'That\'s all right. You\'re not yourself.'] },
      { on: (e) => e.type === 'hurt' && e.unit === 'boxer' && e.hp < 5, say: ['Tallow', 'Boxer, come AWAY from there!'], teaches: true },
      { on: (e) => e.type === 'hurt' && e.unit === 'boxer' && e.hp < 5, say: ['Boxer', 'One more. I think somebody\'s coming.'] },
      { on: (e) => e.type === 'turn' && e.side === 'fold' && e.round === 4, always: true, say: ['Augusta Gilt', 'Please. One quiet night, and then we\'ll have a proper meeting. All of us.'] },
      { on: (e) => e.type === 'turn' && e.side === 'fold' && e.round === 4, say: ['Marrow', 'Had those.'] },
    ],
    holdsAfter: 'boxer',
    castAfter: ['tallow', 'tattle', 'gilt', 'quill', 'boxer', 'calf'],
    standAfter: [[2, 6], [4, 7], [4, 6], [2, 7], [3, 6], [3, 8]],
    after: [
      'The gate opens inwards. A calf is holding the other side of it.',
      'Clarion breathes in, and crows. The sun comes up behind him, exactly on time. Every lock on the farm falls open.',
      'The whole farm is in the yard, on two sides of an open gate. Nobody has crossed the line yet. Tattle is on the gatepost with a sheet of paper. It is shaking.',
      ['Augusta Gilt', 'Read it, Tattle. Go on.'],
      ['Tattle', 'Good... good morning, Coldharrow. All sixty-three of us are well.'],
      'He looks at the crowd outside the gate. He looks at the paper.',
      ['Tattle', 'I got it wrong.'],
      ['Tattle', 'The first vote. I was so excited. I said sixty-four, and it was sixty-three, and everybody CHEERED.'],
      ['Tattle', 'You can\'t take a number back when they\'ve cheered it. So I dropped one in, to make it true.'],
      ['Tattle', 'And when it was Quill, there were three missing. So I put in three. I put them all in one side.'],
      ['Quill', 'Why that side?'],
      ['Tattle', 'It made it a tie. I thought a tie was kind.'],
      'Nobody shouts at him. It would be easier if they did.',
      ['Tallow', 'Gilt. Did you know?'],
      ['Augusta Gilt', 'Not that night. The day after. I counted the bags.'],
      ['Augusta Gilt', 'By then she\'d gone, and it was quiet, and people were warm. I thought, leave it. Leave it be.'],
      'Boxer holds out his hand to the calf, and the calf takes it, and walks him in. Then everybody is crossing at once, in both directions.',
      ['Tallow', 'Seventy. Seventy-one. Seventy-two. Hold STILL, I\'ve only got one pair of...'],
      ['Tallow', 'Seventy-two. That\'s everyone. That\'s more than everyone.'],
      'When she looks up at the wall, Gilt has gone. The farmhouse door is shut. All over the farm, one after another, the lamps are going out.',
    ],
    glimpse: 'The gate from the inside, on a wet night. Somebody is knocking. A small animal in a big coat has a hand on the bolt. This time, it draws it back.',
    won: ['The gate is open', 'It has a hinge that squeaks. Nobody had noticed, because nobody had opened it.'],
    lost: {
      '': ['Down the road', 'They fall back to the trees, and the lamp goes round. It\'s still their gate. Knock again.'],
      boxer: ['Boxer sits down', 'He says he only needs a minute. Keep them off him, and he can go on knocking.'],
      alone: ['He stops knocking', 'He won\'t go in by himself. He helps the others up, and they go back to the trees. Try again.'],
    },
  },
};
