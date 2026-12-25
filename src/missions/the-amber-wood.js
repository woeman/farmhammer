// Campaign 3, mission 5: The Amber Wood. The design is docs/campaign-3/5-the-amber-wood.md.
// Four iron posts on an old road, and a lamp that only stays lit if it is handed on. See battle/lamp.js.
import { cellAt, distance } from '../battle/hex.js';
import { bearer, lampSpent } from '../battle/lamp.js';
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';

const terrain = readPlan(`
  . # . . . # .
  . . . # . . .
  . ~ . . . ~ .
  # . . . . . #
  . . . # . . .
  . ~ . . . ~ .
  # . . . . . #
  . . . ~ . . .
  . . . . . . .`);

/** The posts, from the hollow up the old road. */
export const POSTS = [[1, 6], [5, 4], [1, 3], [4, 1]].map((at) => cellAt(...at));

const postBeside = (state, cell) => POSTS.find((post) => distance(post, cell) === 1 && !state.goal.lit.includes(post));

export const THE_AMBER_WOOD = {
  id: 'the-amber-wood',
  terrain,
  start: [['quill', 3, 8], ['tallow', 2, 7], ['nettle', 4, 7], ['marrow', 2, 8],
    ['latchkeeper', 2, 2], ['latchkeeper', 4, 2], ['ram', 3, 3], ['crier', 3, 0], ['ox', 3, 2]],
  waves: [
    { round: 2, units: [['ram', 0, 2], ['latchkeeper', 6, 2]] },
    { round: 3, units: [['trustee', 3, 0], ['ox', 2, 0]] },
    { round: 5, units: [['latchkeeper', 0, 5], ['latchkeeper', 6, 5], ['ram', 3, 0]] },
  ],
  light: { start: 3, most: 6 },
  skull: false,
  lamp: 'quill',
  squad: {
    fixed: ['quill'], choose: 3, from: ['tallow', 'nettle', 'pockets', 'clarion', 'marrow'], suggest: ['tallow', 'nettle', 'marrow'], places: [[3, 8], [2, 7], [4, 7], [2, 8]],
    absent: ['boxer', 'Asleep by the fire, with a hen on his head.'],
  },
  goal: { lit: [] },

  rules: {
    settle(state, { end, leave }) {
      if (state.goal.lit.length < POSTS.length) return;
      leave();
      end('won');
    },
    inTheWay: () => POSTS,
    job(state, unit) {
      if (state.lantern.carrier !== unit.id || !postBeside(state, unit.cell)) return null;
      const dim = lampSpent(state);
      return { id: 'post', name: 'Light the post', small: dim ? 'Hand the lamp on first' : `${POSTS.length - state.goal.lit.length} still dark`, off: dim };
    },
    work(state, unit, { say }) {
      const post = postBeside(state, unit.cell);
      state.goal.lit.push(post);
      state.lantern.dim = true;
      say('post', { unit: unit.id, cell: post, lit: state.goal.lit.length });
    },
    goalText: ({ goal }) => `Lamp posts ${goal.lit.length} of ${POSTS.length}`,
    hint(state) {
      if (state.lantern.cell !== null) return 'The lamp is down. Walk someone onto its hex to pick it up.';
      if (lampSpent(state)) return 'The lamp has gone dim. Hand it to someone else, and it can light another post.';
      const { carrier, round } = state.lantern;
      if (state.round === 1 && round === 0) return 'Tap Quill, then hand the lamp to whoever is next to her. It is free, once a round.';
      return postBeside(state, bearer(state).cell) ? null : carrier && 'Get the lamp next to a dark post.';
    },
    signs: ({ goal }) => POSTS.map((cell, i) => ({ id: `post${i}`, kind: goal.lit.includes(cell) ? 'postlit' : 'post', cell })),
    /** They want the lamp back, so they go for whoever has it. */
    prize: (state, target) => (state.lantern.carrier === target.id ? 4 : 0),
  },

  words: {
    place: 'The amber wood', turn: 'The Wintered', enemies: 'They have come to take everyone home.',
    help: [
      ['Light all 4 posts.', 'The hero with the lamp stands next to one and uses their act.'],
      ['Hand it on.', 'Once a round, the lamp can go to an ally next to whoever has it. It is free, and it doesn\'t use up a move or an act.'],
      ['The first time', 'each hero takes the lamp, the squad gains 1 Light.'],
      ['Nobody lights two in a row.', 'After a post, the lamp goes dim until somebody else is holding it.'],
      ['If its keeper goes down,', 'the lamp waits on that hex for the next hero to walk there.'],
    ],
    cast: ['quill', 'tallow', 'damson', 'boxer'], lying: ['boxer'], holds: 'damson',
    stand: [[4, 7], [3, 6], [2, 7], [4, 5]],
    before: [
      'A hollow in the wood, three nights later. A small fire. Boxer is asleep, with Pip the hen on his head. Around the fire are strangers. Tallow is walking round the circle, touching each one on the head.',
      ['Tallow', 'Seventeen. Eighteen.'],
      'She comes to Quill, and stops. She puts her hand on Quill\'s head, and leaves it there.',
      ['Tallow', 'Nineteen.'],
      ['Quill', 'You said I would be.'],
      'An old blind mare sits nearest the fire. She has the lamp. She holds it out to a one-eared hare without turning her head, and the hare takes it.',
      ['Damson', 'You\'re wondering how it stays that colour.'],
      ['Quill', 'I\'ve measured it every night for six weeks. It doesn\'t fade. It ought to fade.'],
      ['Damson', 'Nobody\'s had it two nights running. Not since my grandmother carried it out of that gate.'],
      ['Damson', 'Keep it, and it goes cold. Hand it on, and it doesn\'t. That\'s all there is to know about it.'],
      ['Quill', 'That\'s the price. That\'s what it never told us.'],
      ['Damson', 'It isn\'t a price, girl. It\'s just what light is like.'],
      'One of the old dogs lifts his head. There are white lights between the trees.',
      ['Tallow', 'They\'ve come to take us home.'],
      ['Damson', 'There are four posts on the old road. Light them, and they\'ll see where they\'re walking.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Trustee', 'You\'re all forgiven! Come back and it won\'t be mentioned!'] },
      { on: (e) => e.type === 'start', say: ['Nettle', 'Forgiven for WHAT?'], teaches: true },
      { on: (e) => e.type === 'hand', say: ['Quill', 'It\'s brighter. It got brighter when I let go of it.'] },
      { on: (e) => e.type === 'post' && e.lit === 1, say: ['Damson', 'That\'s one. Who\'s next?'], always: true },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && lampSpent(s), say: ['Tallow', 'It\'s gone dim on you. Pass it over, quick!'], teaches: true },
      { on: (e) => e.type === 'wave' && e.units.some((id) => id.startsWith('trustee')), say: ['Trustee', 'Miss Gilt says nothing more will be said! She\'s put it in writing!'] },
      { on: (e) => e.type === 'wake' && e.unit.startsWith('ox'), say: ['Ox', 'Is that a fire? Can I sit by it? Only for a bit.'] },
      { on: (e) => e.type === 'post' && e.lit === 3, say: ['Clarion', 'One more! I can see the whole road!'], teaches: true },
      { on: (e) => ['hand', 'lantern'].includes(e.type) && e.count === 4, say: ['Tallow', 'There. Now it\'s everybody\'s.'], teaches: true },
    ],
    castAfter: ['quill', 'damson', 'tallow', 'boxer', 'pockets'], lyingAfter: ['boxer'], holdsAfter: 'pockets',
    standAfter: [[4, 7], [2, 7], [3, 6], [4, 5], [2, 5]],
    after: [
      'The fourth post catches. Light runs down the old road like water, all the way to the gate.',
      'Every Wintered animal in the wood stops, and turns to look. One by one, their locks fall open.',
      'Later, the hollow is crowded. Woken animals are sitting with strangers, eating soup. Nobody has asked them anything. The lamp is going round.',
      ['Quill', 'I wanted it to run to everybody. Gilt wanted some put by.'],
      ['Quill', 'You\'ve done both. It\'s one lamp. You keep it, and you never keep it. I should have drawn THAT.'],
      ['Tallow', 'What happened to your grandmother\'s farm?'],
      ['Damson', 'We won. Same as you. Drove the masters off, sang about it for a week.'],
      ['Damson', 'Then somebody looked after the key.'],
      ['Damson', 'He was good at it. He got tired. A Company wrote to him, and he wrote back. "Agreed."'],
      ['Damson', 'They took the mill. They took my grandmother\'s brother, in harness. She buried the machine.'],
      ['Pockets', 'And him? The one with the key?'],
      ['Damson', 'He stayed in the house. So did his children. They forgot they\'d ever been anything else.'],
      ['Tallow', 'Same nose.'],
      'Boxer is awake. Nobody knows how long he has been listening.',
      ['Boxer', 'Did anybody ever go back for them? The ones inside?'],
      ['Damson', 'No. We were frightened, and we had a nice fire.'],
      ['Boxer', 'I think we\'d better go back.'],
    ],
    glimpse: 'A field with no edges. A line of animals is walking across it with one lamp between them. Far behind, small and plain, there is a boar, taking his turn.',
    won: ['The old road is lit', 'You can see it from the farm, if anyone there is still looking out of the window.'],
    lost: { '': ['Back to the fire', 'Somebody moves up to make room, and somebody else takes the lamp. The posts are still there. Try again.'] },
  },
};
