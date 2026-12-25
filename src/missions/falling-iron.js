// Campaign 1, mission 2: Falling Iron. The design is docs/campaign-1/2-falling-iron.md.
// Three grafts fall out of the sky. Reach them before the Squire's men carry one off.
import { COLS, cellAt } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { find, sideOf, unitAt } from '../battle/units.js';

const terrain = readPlan(`
  . . . . . . .
  . ~ ~ . ~ ~ .
  . . . . . . .
  ~ ~ . . . ~ ~
  . . ^ ^ . . .
  . . . . . . .
  # ~ . . . ~ #
  . . . . . . .
  . . . . . . .`);

/** Where each graft lands, and in which round. */
const LANDS = [{ round: 1, at: [1, 5] }, { round: 3, at: [5, 4] }, { round: 5, at: [3, 2] }];
const TOP = Array.from({ length: COLS }, (_, col) => cellAt(col, 0));
const carried = (state, unit) => state.goal.grafts.find((g) => g.by === unit.id);

export const FALLING_IRON = {
  id: 'falling-iron',
  terrain,
  start: [['boxer', 3, 8], ['tallow', 2, 8], ['hand', 1, 1], ['hand', 5, 1]],
  waves: [
    { round: 2, units: [['hand', 2, 0], ['hand', 4, 0]] },
    { round: 4, units: [['hand', 2, 0], ['hand', 3, 0], ['fowler', 4, 0]] },
  ],
  // A graft is 'coming', then 'down' on its hex, then 'held' by a man until he runs, or 'ours' for good.
  goal: { found: 0, lifted: false, grafts: LANDS.map(({ round, at }) => ({ round, cell: cellAt(...at), is: round === 1 ? 'down' : 'coming', by: null })) },

  rules: {
    settle(state, { end }) { if (state.goal.found === state.goal.grafts.length) end('won'); },
    moved(state, unit, { say }) {
      const graft = state.goal.grafts.find((g) => g.is === 'down' && g.cell === unit.cell);
      if (!graft || carried(state, unit)) return;
      if (sideOf(unit) === 'fold') {
        graft.is = 'ours';
        state.goal.found++;
        say('take', { unit: unit.id, cell: unit.cell, found: state.goal.found });
      } else {
        Object.assign(graft, { is: 'held', by: unit.id });
        state.goal.lifted = true;
        say('lift', { unit: unit.id });
      }
    },
    gone(state, unit, { say }) {
      const graft = carried(state, unit);
      if (!graft) return;
      Object.assign(graft, { is: 'down', by: null, cell: unit.cell });
      say('drop', { cell: unit.cell });
    },
    newRound(state, tell) {
      for (const graft of state.goal.grafts.filter((g) => g.is === 'coming' && g.round === state.round)) {
        graft.is = 'down';
        tell.say('land', { cell: graft.cell });
        const under = unitAt(state, graft.cell);
        if (under) FALLING_IRON.rules.moved(state, under, tell);
      }
    },
    /** Whoever starts his turn on the top edge with a graft is away with it. */
    humansTurn(state, { end }) {
      if (state.goal.grafts.some((g) => g.is === 'held' && TOP.includes(find(state, g.by).cell))) end('lost', 'graft');
    },
    burden: (state, unit) => (carried(state, unit) ? 1 : 0),
    handsFull: carried,
    /** Men would rather have a graft than a fight. Fowlers would rather have a fight. */
    lure(state, unit) {
      if (carried(state, unit)) return TOP;
      if (unit.kind === 'fowler') return null;
      return state.goal.grafts.filter((g) => g.is === 'down').map((g) => g.cell);
    },
    goalText({ goal }) {
      const held = goal.grafts.some((g) => g.is === 'held');
      return `Grafts ${goal.found} of ${goal.grafts.length}${held ? '. A man has one. Make him drop it!' : ''}`;
    },
    urgent: ({ goal }) => goal.grafts.some((g) => g.is === 'held'),
    hint: (state) => (state.round === 1 ? 'Something fell in the field. End a move on its hex to pick it up.'
      : state.goal.grafts.some((g) => g.is === 'coming' && g.round === state.round + 1) ? 'Another graft lands next round, on the lit hex.' : null),
    signs: ({ goal, round }) => goal.grafts.map((g, i) => ({
      down: { kind: 'graft', cell: g.cell }, held: { kind: 'graft', by: g.by }, coming: g.round === round + 1 && { kind: 'soon', cell: g.cell, text: 'Next round' },
    }[g.is] || null)).map((sign, i) => sign && { id: `graft${i}`, ...sign }).filter(Boolean),
  },

  words: {
    place: 'The top field', turn: 'The Deedholders', enemies: 'The Squire\'s men are moving.',
    help: [
      ['Get the grafts.', 'End a move on one to pick it up. They land in rounds 1, 3 and 5, and the hex is lit one round before.'],
      ['Don\'t let one go.', 'A man who lifts a graft heads for the far edge. Make him run and he drops it.'],
      ['Mind the Light.', 'It pays for signatures. You gain some each round, and 1 for each man who runs.'],
      ['Major\'s Dream', 'costs 5 Light, once a battle. Every ally recovers 3 Grit and every human loses 1 Nerve.'],
    ],
    cast: ['boxer', 'tallow', 'nettle', 'quill', 'gilt'], placeAfter: 'barn-awake',
    before: [
      'Dusk in the top field. Boxer has dug the grave with one arm, and it is perfectly square. Nobody knows what to say.',
      ['Augusta Gilt', 'He was the oldest of us, and he never once told us what to do. I found it very annoying.'],
      ['Augusta Gilt', 'I\'d give a year\'s dinners to be annoyed by him tomorrow.'],
      'Under the earth, a light comes on. Boxer kneels and lifts out the skull. Amber burns in its eyes.',
      ['Nettle', 'Is he... is that him?'],
      ['Tallow', 'No. That\'s a lamp somebody left on for us.'],
      'Something falls out of the sky and hits the field like a dropped anvil. Black iron, brass, amber glass. It unfolds beside Boxer and waits, the way a good dog waits.',
      ['Quill', 'It is approximately the length of your arm, Boxer. It is exactly the length of your arm.'],
      ['Boxer', 'Does it want something?'],
      ['Tallow', 'I don\'t know. It doesn\'t say.'],
      ['Boxer', 'Well. It came all this way.'],
      'He puts it on. The fingers close one at a time. He bends an old ploughshare round the skull, like a man folding a letter, and hands Tallow a lantern.',
      ['Tallow', 'More of it\'s coming down. And there are lights in the lane.'],
      ['Boxer', 'How many?'],
      ['Tallow', 'Fewer than us. More than two. Come on.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Tallow', 'The skull warms up when we\'re brave. Each round, a little more. Spend it on each other.'] },
      { on: (e) => e.type === 'take' && e.found === 1, say: ['Tallow', 'This one\'s got a hoof like a goat\'s. Oh, she\'ll be unbearable.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 2, say: ['Hired Hand', 'Squire says anything that falls on his land is his!'] },
      { on: (e) => e.type === 'lift', say: ['Boxer', 'He\'s carrying it. Stop him and he\'ll drop it.'], teaches: true },
      { on: (e) => e.type === 'take' && e.found === 2, say: ['Boxer', 'It has rivets in. Quill likes rivets.'] },
      { on: (e) => e.type === 'run', say: ['Tallow', 'Look at the light! It liked that.'] },
      { on: (e) => e.type === 'light' && e.value >= 5, say: ['Tallow', 'It\'s nearly full. I think he\'s got one more dream in him.'], teaches: true },
      { on: (e, s) => e.type === 'wave' && s.round === 4, say: ['Fowler', 'It\'s rock salt, lads! It only stings! Mostly!'] },
      { on: (e) => e.type === 'take' && e.found === 3, say: ['Tallow', 'That\'s all of them. Home, before he sends the rest.'] },
    ],
    after: [
      'The long barn. Two grafts lie on the straw. Nettle and Quill stand in front of them, pretending not to be excited.',
      ['Nettle', 'It\'s just a leg. I\'ve got legs.'],
      ['Tallow', 'You\'ve got three and a limp.'],
      ['Nettle', 'I\'ve got three and a STYLE.'],
      'She puts it on. She jumps over the hay cart. She jumps back over the hay cart.',
      ['Quill', 'Mine appears to be a rivet gun. I have never wanted anything before. It\'s very distracting.'],
      ['Augusta Gilt', 'They\'re wonderful. They\'re also from a stranger, and we don\'t know the price.'],
      ['Augusta Gilt', 'From now on, let\'s look each one over before anybody wears it. That\'s all. Just look.'],
      ['Tallow', 'That\'s fair.'],
      ['Boxer', 'It doesn\'t hurt. If anybody\'s wondering.'],
    ],
    glimpse: 'A long line of animals crossing a dark field, each with a lantern. One goes out. The two beside it lean in, and nobody stops walking.',
    won: ['All three, and home', 'Whatever is sending them, it knew the size of everybody\'s feet.'],
    lost: { graft: ['One got away', 'A man went over the hedge with a graft under his arm. The sky might have another. Try again.'], '': ['Back to the barn', 'The squad is bruised, not beaten, and the sky is still falling.'] },
  },
};
