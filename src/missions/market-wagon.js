// Campaign 1, mission 4: Market Wagon. The design is docs/campaign-1/4-market-wagon.md.
// A wagon full of friends rolls down a narrow lane. Stand in the road, and pull its wheels off.
import { ROWS, cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, find, sideOf, unitAt } from '../battle/units.js';

const terrain = readPlan(`
  # # . . . # #
  # ~ . . . ~ #
  . B . . . B .
  . ~ . . . ~ .
  # ^ . . . ^ #
  . ~ . . . ~ .
  . B . . . B .
  # ~ . . . ~ #
  # # . . . # #`);

const ROAD = 3, PINS = 8, POCKETS_IN = 2;
const road = (row) => (row >= 0 && row < ROWS ? cellAt(ROAD, row) : null);
/** The wagon, and Thimble the pony in front of it. */
const parked = ({ goal }) => [road(goal.at), road(goal.at + 1)].filter((cell) => cell !== null);
const ahead = ({ goal }) => road(goal.at + 2);

export const MARKET_WAGON = {
  id: 'market-wagon',
  terrain,
  squad: { fixed: ['boxer'], choose: 2, from: ['tallow', 'nettle', 'quill'], suggest: ['tallow', 'nettle'], places: [[3, 6], [2, 6], [4, 6]], note: 'Someone is already on the wagon, and will join you.' },
  start: [['boxer', 3, 6], ['tallow', 2, 6], ['nettle', 4, 6], ['hand', 2, 1], ['hand', 4, 1], ['gateman', 3, 2], ['fowler', 2, 0], ['hand', 2, 3], ['hand', 4, 3]],
  waves: [
    // Through the gaps in the hedges, beside the squad and then beside the wagon.
    { round: 2, units: [['hand', 0, 5], ['hand', 6, 5]] },
    { round: 3, units: [['hand', 0, 3], ['gateman', 6, 3]] },
    { round: 4, units: [['gateman', 4, 0], ['hand', 2, 0]] },
  ],
  goal: { at: 0, pins: PINS },

  rules: {
    inTheWay: parked,
    settle(state, { end }) {
      if (!state.goal.pins || (!active(state, 'humans').length && !state.waves.length)) end('won');
    },
    newRound(state, { say, join }) {
      if (state.round === POCKETS_IN && !find(state, 'pockets')) say('join', { unit: join('pockets', road(state.goal.at)).id });
    },
    humansTurn(state, { say, end, clear }) {
      const next = ahead(state), someone = next !== null && unitAt(state, next);
      if (someone && sideOf(someone) === 'fold') { say('halt', { unit: someone.id }); return; }
      if (next !== null) clear(next); // His own men step aside, and a barricade is only planks.
      state.goal.at++;
      say('roll', { at: state.goal.at });
      if (state.goal.at === ROWS - 1) end('lost', 'wagon');
    },
    job(state, unit) {
      if (!parked(state).some((cell) => distance(cell, unit.cell) === 1)) return null;
      if (active(state, 'humans').some((h) => distance(h.cell, unit.cell) === 1)) return { off: true, name: 'Pull a pin', small: 'A man is too close' };
      return { name: unit.kind === 'pockets' ? 'Pull 2 pins' : 'Pull a pin', small: `${state.goal.pins} left` };
    },
    work(state, unit, { say }) {
      state.goal.pins = Math.max(0, state.goal.pins - (unit.kind === 'pockets' ? 2 : 1));
      say('pin', { unit: unit.id, left: state.goal.pins });
    },
    /** The men want the road clear more than anything. */
    prize: (state, target) => (target.cell === ahead(state) ? 26 : 0),
    goalText: ({ goal }) => `${goal.pins} ${goal.pins === 1 ? 'pin' : 'pins'} left. Off the farm in ${ROWS - 1 - goal.at} ${ROWS - 1 - goal.at === 1 ? 'roll' : 'rolls'}`,
    urgent: ({ goal }) => goal.at >= 5,
    hint: (state) => (state.round > 1 ? null : 'Stand in front of the pony and the wagon stops. Beside it, a hero can pull a wheel pin.'),
    signs: (state) => [
      { id: 'wagon', kind: 'wagon', at: state.goal.at, pins: state.goal.pins },
      ahead(state) !== null && { id: 'next', kind: 'next', cell: ahead(state) },
    ].filter(Boolean),
  },

  words: {
    place: 'The sunken lane', turn: 'The wagon rolls', enemies: 'The Deedholders are moving.',
    help: [
      ['Pull all 8 pins.', 'A hero beside the wagon or the pony can pull one instead of hitting, if no man stands next to them. Pockets pulls two.'],
      ['Stand in the road.', 'The pony won\'t walk over anyone, so the wagon stops while a hero is on the outlined hex.'],
      ['Don\'t let it leave.', 'The wagon rolls 1 hex each round, and it is lost when it reaches the bottom of the lane.'],
      ['Stand together.', 'Each other animal next to your target adds 1 damage, up to 2.'],
    ],
    cast: ['boxer', 'tallow', 'nettle', 'quill'],
    castAfter: ['boxer', 'tallow', 'nettle', 'pockets'],
    before: [
      'Behind the hedge, at sunrise. Boxer has run all night, and the others have run to keep up with him.',
      ['Tallow', 'Seven of ours in that wagon. The hens from the end stall. Both calves. Old Bramble.'],
      ['Nettle', 'What does Thrale get for them?'],
      ['Quill', 'Going by last year\'s prices, slightly less than he owes for the wagon.'],
      ['Boxer', 'I\'ll stand in the road.'],
      ['Nettle', 'That\'s the plan? Stand in the road?'],
      ['Boxer', 'It\'s a narrow road.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Hired Hand', 'Keep her rolling! We get paid at the bottom!'] },
      { on: (e) => e.type === 'halt', say: ['Thimble', 'Oh, thank goodness. Don\'t move. I\'m not going to move either.'] },
      { on: (e) => e.type === 'join', say: ['Pockets', 'Morning! I was here for the grain. I\'ve been under it since Tuesday.'] },
      { on: (e) => e.type === 'join', say: ['Pockets', 'I\'ll do your wheels for a favour. I\'ll write it down. You can owe me.'] },
      { on: (e) => e.type === 'pin', say: ['Quill', 'There are eight. I built it. I was told to build it.'] },
      { on: (e) => e.type === 'pin' && e.left <= 4 && e.left > 0, say: ['Pockets', 'She\'s wobbling. Nobody sneeze.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 4, say: ['Gateman', 'Who said I do wagons? I don\'t do wagons!'] },
      { on: (e) => e.type === 'roll' && e.at === 5, say: ['Tallow', 'That\'s the main road down there! We\'re running out of lane!'], teaches: true },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Pockets', 'And that is why you never leave a wagon with a rat.'] },
    ],
    after: [
      'The wagon sits flat on the road with its wheels beside it. Seven animals stand blinking in the sun. Tallow touches each one on the head.',
      ['Tallow', 'Fifty-five. Fifty-six. Hello, Bramble. Fifty-seven...'],
      ['Tallow', 'Sixty-one. That\'s everyone.'],
      ['Thimble', 'I don\'t belong to your farm. I just pull things.'],
      ['Tallow', 'Sixty-two.'],
      ['Pockets', 'I\'m not staying either, to be clear. I\'ve got business. I\'ve got a ledger.'],
      ['Tallow', 'Sixty-three.'],
      ['Pockets', '...Is there breakfast?'],
      ['Augusta Gilt', 'They were gone half a night before anyone knew. That can\'t happen again.'],
      ['Augusta Gilt', 'We\'ll keep a book. Every name, every night. If your name\'s in it, we\'ll come for you.'],
      ['Boxer', 'Even without a book.'],
      ['Augusta Gilt', 'Of course, Boxer. But with one.'],
      'Boxer picks up the front of the wagon. The others look at him.',
      ['Boxer', 'The gate\'s broken. This would fill the gap.'],
    ],
    glimpse: 'A road seen from the back of a cart, getting smaller. A big shape in harness walks behind for as long as it can. Then the road bends.',
    won: ['Nobody was sold', 'All four wheels came off at once. Thimble had been hoping for that for years.'],
    lost: { wagon: ['The wagon got through', 'It made the main road. Boxer knows a short cut across the fields. Try again.'], '': ['Back to the hedge', 'The squad is bruised, not beaten, and the wagon is slow.'] },
  },
};
