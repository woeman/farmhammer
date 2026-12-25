// Campaign 1, mission 5: The Gatehouse. The design is docs/campaign-1/5-gatehouse.md.
// Nobody has to be beaten. The squad only has to be here when the sun comes up.
import { cellAt } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, find, sideOf, unitAt } from '../battle/units.js';

const terrain = readPlan(`
  . . . . . . .
  . B . . . B .
  . . . . . . .
  . . ~ . ~ . .
  # ^ . C . ^ #
  . . . . . . .
  . B . . . B .
  . . # . # . .
  . . . . . . .`);

const WINCH = cellAt(3, 8), LEDGE = cellAt(5, 4), DAWN = 7, CLARION_IN = 2;
const manAtWinch = (state) => { const unit = unitAt(state, WINCH); return unit && sideOf(unit) === 'humans' ? unit : null; };

export const GATEHOUSE = {
  id: 'gatehouse',
  terrain,
  squad: { fixed: [], choose: 3, from: ['tallow', 'nettle', 'quill', 'boxer', 'pockets'], suggest: ['tallow', 'nettle', 'quill'], places: [[2, 5], [3, 5], [4, 5]], note: 'Someone in the loft will join you.' },
  start: [['tallow', 2, 5], ['nettle', 3, 5], ['quill', 4, 5], ['hand', 2, 1], ['hand', 3, 1], ['hand', 4, 1], ['gateman', 3, 2]],
  waves: [
    { round: 2, units: [['hand', 1, 0], ['hand', 5, 0], ['gateman', 2, 0], ['fowler', 3, 0], ['fowler', 4, 0]] },
    { round: 4, units: [['hand', 2, 0], ['hand', 5, 0], ['hand', 1, 0], ['foreman', 3, 0], ['gateman', 4, 0]] },
    { round: 6, units: [['hand', 1, 0], ['hand', 2, 0], ['hand', 4, 0], ['hand', 5, 0], ['fowler', 3, 0]] },
  ],
  goal: { winchTouched: false },

  rules: {
    settle(state, { end }) { if (!active(state, 'humans').length && !state.waves.length) end('won'); },
    newRound(state, { say, join }) {
      if (state.round === CLARION_IN && !find(state, 'clarion')) say('join', { unit: join('clarion', LEDGE).id });
    },
    moved(state, unit, { say }) {
      if (unit.cell !== WINCH || sideOf(unit) === 'fold') return;
      state.goal.winchTouched = true;
      say('winch', { unit: unit.id });
    },
    /** It takes him a whole turn to work it, so the player always has one round to move him. */
    humansTurn(state, { end }) { if (manAtWinch(state)) end('lost', 'winch'); },
    roundOver(state, { end, say }) { if (state.round >= DAWN) { say('sunrise'); end('won'); } },
    /** Fowlers shoot and Ruddock leads. Everyone else makes for the winch. */
    lure: (state, unit) => (['fowler', 'foreman'].includes(unit.kind) ? null : [WINCH]),
    goalText: (state) => (manAtWinch(state) ? 'A man is at the winch! Move him this round' : state.round >= DAWN ? 'The last round before dawn' : `Rounds until dawn: ${DAWN + 1 - state.round}`),
    urgent: (state) => Boolean(manAtWinch(state)),
    hint: (state) => (state.round > 1 ? null : 'Keep them away from the winch behind you until the sun comes up.'),
    signs: () => [{ id: 'winch', kind: 'winch', cell: WINCH, text: 'Winch' }],
  },

  words: {
    place: 'The Gatehouse', turn: 'The Deedholders', enemies: 'The Deedholders are moving.',
    help: [
      ['Last until dawn.', 'Hold for 7 rounds. You don\'t have to make them all run.'],
      ['Guard the winch.', 'It opens the main gate. A man who reaches it needs his next turn to work it, so you have one round to move him.'],
      ['Block the gap.', 'The only ways in are beside the wagon and over the two ledges.'],
      ['Clarion', 'joins in round 2. First Light takes 2 Nerve from every human within 3 hexes.'],
    ],
    cast: ['boxer', 'tallow', 'pockets', 'quill'],
    stand: [[3, 6], [3, 8], [4, 8], [3, 7]], // Clear of the two stone posts.
    castAfter: ['boxer', 'tallow', 'clarion', 'gilt'], standAfter: [[3, 6], [2, 7], [4, 7], [3, 8]],
    before: [
      'Night. Boxer has pushed the wagon into the gap and is leaning on it. Lanterns are gathering on the road, many more than before.',
      ['Quill', 'Nineteen of them, by my count. He has hired from two villages.'],
      ['Pockets', 'On credit. I\'ve seen his books. I\'ve been IN his books. They\'re delicious and very sad.'],
      ['Tallow', 'What do they do when the sun comes up?'],
      ['Pockets', 'Paid by the night, aren\'t they? Sun\'s up, they go home.'],
      ['Tallow', 'Then we don\'t have to beat them. We only have to be here.'],
      ['A voice in the loft', 'About the sunrise. There\'s something you should know.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Squire Thrale', 'That gate is mine! That wall is mine! That view is mine, and you are in it!'] },
      { on: (e) => e.type === 'join', say: ['Clarion', 'It is I! Clarion! Voice of the morning! I live upstairs.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3, say: ['Tallow', 'How long until dawn? You\'re the rooster.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3, say: ['Clarion', 'Ah. Yes. He made me crow an hour early. Every day. For nine years.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3, say: ['Nettle', 'NINE YEARS? I have been TIRED for NINE YEARS!'] },
      { on: (e, s) => e.type === 'wave' && s.round === 4, say: ['Foreman', 'Evening. Yes, I know. He doubled it.'] },
      { on: (e) => e.type === 'winch', say: ['Quill', 'He\'s at the winch! One round, no more!'], teaches: true },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 6, say: ['Clarion', 'It\'s nearly here. The real one. I\'d forgotten what it feels like.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 7, say: ['Tallow', 'Go on, then. On time.'] },
    ],
    after: [
      'Clarion walks to the top of the wall, breathes in, and crows. The sun comes up behind him. Everyone on the road drops what they are holding and goes home.',
      ['Clarion', 'All those mornings. You were so tired, and it was me.'],
      ['Tallow', 'It was him. You were the bell he rang.'],
      ['Clarion', 'You never counted me. At night. I used to listen for it.'],
      ['Tallow', 'I count the loft first, you daft bird. You\'re number one.'],
      ['Augusta Gilt', 'We can\'t do that every night. We need sleep, and the ferrets don\'t seem to.'],
      ['Augusta Gilt', 'Let them watch the gate. They like corners, and they like keys. Everyone else can rest.'],
      ['Boxer', 'I could watch it.'],
      ['Augusta Gilt', 'You could sleep, Boxer. Try it. It\'s what we did all this for.'],
      'Two ferrets are already on the gatehouse stairs. One of them has found a hook to hang keys on.',
    ],
    glimpse: 'The same gate, seen from the road. It is mended and freshly painted. It is shut, and it is raining, and somebody is knocking.',
    won: ['Morning, on time', 'For the first time in nine years, the sun came up when it was meant to.'],
    lost: { winch: ['The gate is open', 'Somebody got to the winch. It jams at half way, so there is time to push them back out. Try again.'], '': ['Back to the barn', 'The squad is bruised, not beaten, and the night isn\'t over.'] },
  },
};
