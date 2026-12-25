// Campaign 3, mission 1: The Lamp Round. The design is docs/campaign-3/1-the-lamp-round.md.
// Neighbours with cold grafts are collecting the lamps. The squad hits the iron, never the animal.
import { COLS, cellAt, colRow, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';

const terrain = readPlan(`
  . . # . # . .
  . . . . . . .
  . B . . . B .
  . . . . . . .
  T . . ~ . . T
  . . . . . . .
  . C . . . C .
  . . . . . . .
  . . . . . . .`);

/** Where the lamps stand, and the way they are taken: to the doors along the top. */
const LAMPS = [[1, 3], [3, 3], [5, 3]];
const DOORS = Array.from({ length: COLS }, (_, col) => cellAt(col, 0)).filter((cell) => terrain[cell] === 'open');
/** Rations: a small lantern this winter, fuller if the farm shares and with something put by if it stores. */
export const RATIONS = { plan: true, share: 3, store: 1, gives: 3, most: 4 };

const carried = (state, unit) => state.goal.lamps.find((l) => l.by === unit.id);
const left = ({ goal }) => goal.lamps.filter((l) => l.is !== 'gone').length;

export const THE_LAMP_ROUND = {
  id: 'the-lamp-round',
  terrain,
  start: [['tallow', 3, 7], ['nettle', 2, 7], ['clarion', 4, 7], ['marrow', 3, 8],
    ['ram', 3, 2, { name: 'Deacon', role: 'A ram who says grace over everything' }], ['latchkeeper', 1, 1], ['latchkeeper', 5, 1], ['latchkeeper', 3, 1], ['ram', 4, 4], ['ram', 2, 4]],
  waves: [
    { round: 2, units: [['latchkeeper', 1, 0], ['latchkeeper', 3, 0], ['crier', 5, 0], ['ram', 6, 1]] },
    { round: 3, units: [['ram', 3, 0], ['latchkeeper', 5, 0], ['latchkeeper', 1, 0], ['crier', 6, 0]] },
  ],
  light: RATIONS,
  squad: {
    fixed: ['tallow'], choose: 3, from: ['nettle', 'pockets', 'clarion', 'marrow'], suggest: ['nettle', 'clarion', 'marrow'], places: [[3, 7], [2, 7], [4, 7], [3, 8]],
    absent: ['quill', 'Away on the farm\'s business. Her spanner is on its hook.'], note: 'Boxer is asleep. Let him be.',
  },
  // A lamp is 'down' on its hex, 'held' by a Latchkeeper, or 'gone' for good.
  goal: { lamps: LAMPS.map((at) => ({ cell: cellAt(...at), is: 'down', by: null })) },

  rules: {
    settle(state, { end }) { if (!active(state, 'humans').length && !state.waves.length && active(state, 'fold').length) end('won'); },
    moved(state, unit, { say }) {
      if (unit.kind !== 'latchkeeper') return;
      const held = carried(state, unit);
      if (held && DOORS.includes(unit.cell)) {
        Object.assign(held, { is: 'gone', by: null });
        unit.out = true;
        say('slip', { unit: unit.id, left: left(state) });
        return;
      }
      const lamp = state.goal.lamps.find((l) => l.is === 'down' && l.cell === unit.cell);
      if (!lamp || held) return;
      Object.assign(lamp, { is: 'held', by: unit.id });
      say('lift', { unit: unit.id });
    },
    gone(state, unit, { say }) {
      const lamp = carried(state, unit);
      if (!lamp) return;
      Object.assign(lamp, { is: 'down', by: null, cell: unit.cell });
      say('drop', { cell: unit.cell });
    },
    burden: (state, unit) => (carried(state, unit) ? 1 : 0),
    handsFull: carried,
    /** Whoever is nearest to a lamp goes for it, and the others keep the squad busy. */
    lure(state, unit) {
      if (unit.kind !== 'latchkeeper') return null;
      if (carried(state, unit)) return DOORS;
      const keepers = active(state, 'humans').filter((u) => u.kind === 'latchkeeper' && !carried(state, u));
      const mine = state.goal.lamps.filter((l) => l.is === 'down' && keepers.every((k) => k.id === unit.id || distance(k.cell, l.cell) > distance(unit.cell, l.cell) || (distance(k.cell, l.cell) === distance(unit.cell, l.cell) && k.id > unit.id)));
      return mine.length ? mine.map((l) => l.cell) : null;
    },
    goalText(state) {
      const still = active(state, 'humans').length, held = state.goal.lamps.some((l) => l.is === 'held');
      return `${still} to wake${state.waves.length ? ', more coming' : ''}. ${held ? 'A lamp is being taken!' : `Lamps ${left(state)} of ${LAMPS.length}`}`;
    },
    urgent: ({ goal }) => goal.lamps.some((l) => l.is === 'held'),
    hint: (state) => (state.goal.lamps.some((l) => l.is === 'held') ? 'Wake a Latchkeeper who has a lamp, and he puts it down where he is.'
      : state.round === 1 ? 'Hit the iron, not the ram. When an animal\'s Hold runs out, it wakes and walks home.' : null),
    signs: ({ goal }) => goal.lamps.map((l, i) => (l.is === 'gone' ? null : { id: `lamp${i}`, kind: 'lamp', ...(l.is === 'held' ? { by: l.by } : { cell: l.cell }) })).filter(Boolean),
  },

  words: {
    place: 'The lower yard', turn: 'The Wintered', enemies: 'The cold grafts are giving orders.',
    help: [
      ['Wake them all.', 'These are your neighbours. Their grafts have gone cold and give the orders. Every hit lands on the iron, never on them.'],
      ['Hold', 'is how tightly the graft has them. At 0 it lets go, and they wake up and walk home.'],
      ['Waking spreads.', 'Each one who wakes takes 1 Hold from every other within 2 hexes.'],
      ['Mind the lamps.', 'A Latchkeeper who ends his move on one lifts it and heads for the doors at the top.'],
      ['Mind your Light.', 'A Latchkeeper\'s hit takes 1. The squad can hold only 4 this winter.'],
    ],
    cast: ['tallow', 'nettle', 'marrow', 'hasp'],
    stand: [[3, 5], [2, 7], [4, 7], [3, 6]], // So that nobody hides behind the last to come.
    before: [
      'A bright, cold morning, six weeks after Quill left. Tattle is on the barn roof. Every line of the news is a number, and every number has gone up.',
      ['Tattle', 'Good morning, Coldharrow! Light is up a tenth! Warmth is up a fifth! All sixty-three are well!'],
      ['Nettle', 'I\'ve got ice in my beard. Is that up a fifth as well?'],
      ['Tattle', 'And on this day, brave Augusta Gilt faced Squire Thrale on his own front steps!'],
      ['Marrow', 'That was us.'],
      ['Tattle', '...It\'s been a very good story for us!'],
      'Night. Tallow is walking past the stalls. She has a hand on each door as she counts.',
      ['Tallow', 'Fifty-seven. Fifty-eight. Fifty-nine.'],
      ['Tallow', 'Thimble\'s stall is empty. And Bramble\'s. And little Pip\'s.'],
      ['Hasp', 'Moved, madam. To somewhere more suitable. It\'s in the book.'],
      ['Tallow', 'Nobody told me.'],
      ['Hasp', 'No, madam. It\'s in the book.'],
      'Across the yard, a lamp goes out. A big ram is walking away with it. His horns are cased in new iron, and the light in it is white.',
      ['Nettle', 'That\'s Deacon. Oi! Deacon! He\'d say grace over a bucket. Why won\'t he look round?'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Deacon', 'Lamps are collected for cleaning. Return to your stall.'] },
      { on: (e) => e.type === 'start', say: ['Tallow', 'That\'s not him talking. Deacon, love, it\'s Tallow. I count you eleventh.'] },
      { on: (e, s) => e.type === 'strike' && s.units.find((u) => u.id === e.target)?.kind === 'ram', say: ['Marrow', 'Iron\'s cold.'] },
      { on: (e) => e.type === 'levy', say: ['Pockets', 'Did that ferret just TAX me?'] },
      { on: (e) => e.type === 'wake', say: ['Nettle', 'He\'s back! You just have to knock!'] },
      { on: (e) => e.type === 'wake', say: ['Tallow', 'Gently! They\'re ours! Every one of them is ours!'] },
      { on: (e) => e.type === 'wake' && e.unit === 'ram1', say: ['Deacon', 'For what we are about to receive... Oh. Hello. Why am I holding a lamp?'] },
      { on: (e) => e.type === 'panic' && e.waking, say: ['Clarion', 'They can hear each other! Wake one and the next one stirs!'], teaches: true },
      { on: (e, s) => e.type === 'wave' && e.units.some((id) => id.startsWith('crier')), say: ['Crier', 'Tallow\'s lost count! She\'s been wrong for weeks! Everybody says so!'] },
      { on: (e) => e.type === 'slip', say: ['Tallow', 'That was the calves\' lamp. They don\'t like the dark.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Deacon', 'I could hear you. It was like being at the bottom of a well, being told to walk.'] },
    ],
    castAfter: ['tallow', 'gilt', 'clarion', 'ram'],
    after: [
      'The yard is full of animals sitting in the snow, rubbing their eyes. Gilt comes down from the farmhouse in a long grey coat. She has run. She hasn\'t stopped to do it up.',
      ['Augusta Gilt', 'Is anybody hurt? Deacon? Oh, thank goodness.'],
      ['Augusta Gilt', 'It\'s the grafts. They get cold and they get... strict. I\'m having them looked at.'],
      ['Tallow', 'What are you having them told to do?'],
      ['Augusta Gilt', 'To keep us alive until spring. I\'m doing sums every night, Tallow. They don\'t come out.'],
      'The skull in Tallow\'s lantern has turned to look at Gilt. Everyone sees it. So does Gilt.',
      ['Augusta Gilt', 'It does that. It\'s spoken to me. I didn\'t like to say.'],
      ['Tallow', 'It doesn\'t speak. It never has.'],
      ['Augusta Gilt', 'Not to you. Let me keep it by me for a while. If it has any advice, I need it more than anyone.'],
      'Tallow looks round at the faces. They are cold, and they want it to be true. She unties the lantern.',
      ['Augusta Gilt', 'And Clarion. If you could crow an hour earlier. Only until the thaw.'],
      'A very long silence.',
      ['Clarion', 'No.'],
      ['Augusta Gilt', 'It\'s just an hour.'],
      ['Clarion', 'It always was.'],
    ],
    glimpse: 'A row of stalls with a lamp in each. Someone is walking along the row, collecting them, and thanking everybody by name.',
    won: ['Everyone is awake', 'They are cold, and sorry, and themselves. Tallow walks each one to its own door.'],
    lost: { '': ['Back to the stalls', 'Somebody shuts the door and says good night. The lamps are still out there. Try again.'] },
  },
};
