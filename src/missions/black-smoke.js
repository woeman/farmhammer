// Campaign 2, mission 5: Black Smoke. The design is docs/campaign-2/5-black-smoke.md.
// Four steam tractors march on the mill, and Boxer goes back into the Thunderplough to stop them.
import { COLS, ROWS, cellAt, colRow, distance } from '../battle/hex.js';
import { besideMachine } from '../battle/machine.js';
import { readPlan } from '../battle/plan.js';
import { active, unitAt } from '../battle/units.js';

const terrain = readPlan(`
  . . . . . . .
  . . . . . . .
  . B . . . B .
  . . . . . . .
  ~ . . # . . ~
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . . ~ . ~ . .
  . B . . . B .
  . . . . . . .
  . . ^ . ^ . .
  . ^ ^ ^ ^ ^ .`);
const TRACTORS = 4;
const bottom = () => Array.from({ length: COLS }, (_, col) => cellAt(col, ROWS - 1));
export const tractorsLeft = (state) => active(state, 'humans').filter((u) => u.kind === 'tractor').length + state.waves.flatMap((w) => w.units).filter(([kind]) => kind === 'tractor').length;

/** A tractor's next action on its way to `goals`: it rams or hits whatever it can get at, and otherwise rolls on. */
export function rollOn(state, unit, { walkMap, reachable }, goals) {
  const cells = unit.moved ? [unit.cell] : [...reachable(state, unit).keys()].filter((c) => c === unit.cell || !unitAt(state, c));
  const walk = walkMap(state, goals), far = (cell) => walk.get(cell) ?? 30;
  const near = (cell) => (state.machine && besideMachine(state, cell) ? { type: 'batter', unit: unit.id }
    : active(state, 'fold').filter((h) => distance(h.cell, cell) === 1).sort((a, b) => a.hp - b.hp).map((h) => ({ type: 'attack', unit: unit.id, target: h.id }))[0]);
  const best = cells.map((cell) => ({ cell, action: near(cell) })).sort((a, b) => Boolean(b.action) - Boolean(a.action) || (b.action?.type === 'batter') - (a.action?.type === 'batter') || far(a.cell) - far(b.cell))[0];
  return best.cell !== unit.cell ? { type: 'move', unit: unit.id, to: best.cell } : best.action ?? { type: 'wait', unit: unit.id };
}

export const BLACK_SMOKE = {
  id: 'black-smoke',
  terrain,
  start: [
    ['boxer', 3, 8], ['tallow', 2, 9], ['nettle', 4, 9], ['marrow', 3, 10],
    ['tractor', 1, 1], ['tractor', 3, 1], ['tractor', 5, 1], ['navvy', 2, 4], ['navvy', 4, 4], ['chainman', 3, 3],
  ],
  waves: [
    { round: 3, units: [['tractor', 3, 0], ['chainman', 1, 0]] },
    { round: 4, units: [['clerk', 2, 0], ['navvy', 4, 0], ['navvy', 0, 0], ['navvy', 6, 0]] },
  ],
  bell: ({ plan }) => ({ round: 2, earliest: 1, at: [3, 11], fire: plan === 'store' ? 5 : 4, ease: plan !== 'store', mayRemain: 0, counts: 'tractor' }),
  light: { plan: true },
  worn: { boxer: { hp: 12 } },
  squad: {
    fixed: ['boxer'], choose: 3, from: ['tallow', 'nettle', 'quill', 'pockets', 'clarion', 'marrow'], suggest: ['tallow', 'nettle', 'marrow'],
    note: 'Tractors shrug off weak hits. Bring Power.', places: [[3, 8], [2, 9], [4, 9], [3, 10]],
  },
  goal: { tractors: TRACTORS },

  rules: {
    settle(state, { end }) { state.goal.tractors = tractorsLeft(state); if (!state.goal.tractors) end('won'); },
    roundOver(state, { end }) { if (!state.over && active(state, 'humans').some((u) => u.kind === 'tractor' && colRow(u.cell)[1] === ROWS - 1)) end('lost', 'mill'); },
    order: (state, unit, ways) => (unit.kind === 'tractor' ? rollOn(state, unit, ways, bottom()) : null),
    goalText: (state) => (state.machine ? `Tractors ${tractorsLeft(state)}` : `Tractors ${tractorsLeft(state)}. They're coming for the mill`),
    urgent: (state) => active(state, 'humans').some((u) => u.kind === 'tractor' && colRow(u.cell)[1] >= ROWS - 4),
    hint: (state) => (state.machine ? null : state.round === 1 ? 'Four tractors are coming, and nothing in them can be scared. Slow them down until the bell.' : 'Hold on. Boxer has heard the bell before.'),
  },

  words: {
    place: 'The long pasture', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Stop four tractors.', 'Panic does nothing to them. Hit them hard, or drive the Thunderplough through them.'],
      ['Guard the mill.', 'If a tractor ends a round on the bottom row, the battle is lost.'],
      ['The bell', 'tolls after round 2, or sooner if a hero goes down. Then Boxer drives, and the fire burns for 4 rounds, or 5 if the farm stores its light.'],
      ['Tractors ram.', 'One that ends up beside the machine takes 2 off Boxer\'s Grit. Stand makes it 1.'],
    ],
    cast: ['boxer', 'tallow', 'nettle', 'quill', 'gilt', 'clarion'], castAfter: ['boxer', 'tallow', 'pockets', 'gilt'],
    before: [
      'Dawn, in hard frost. Every animal is on the wall, looking the same way. Four straight lines of black smoke, and a sound like slow drums.',
      ['Clarion', 'They\'re in STEP. I didn\'t know you could teach a kettle to march.'],
      ['Quill', 'Each one is the weight of the barn. They\'ll go through the mill and not notice.'],
      ['Augusta Gilt', 'Then this is what the bell is for. I\'d hoped we\'d have longer.'],
      ['Tallow', 'Boxer. You don\'t have to.'],
      ['Boxer', 'It\'s all right. I\'ve been down to see it. It knows my name now.'],
      ['Nettle', 'That is not as comforting as you think it is.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Director Slate', 'Good morning! Please move to one side. Thank you!'] },
      { on: (e) => e.type === 'start', say: ['Marrow', 'No.'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 2, say: ['Quill', 'They don\'t scare! There\'s nothing in there TO scare!'], teaches: true },
      { on: (e) => e.type === 'harness', say: ['Boxer', 'Keep back from the front of it. I can\'t always feel the front.'] },
      { on: (e, s) => e.type === 'hurt' && e.cause === 'plough' && kindOf(s, e.unit) === 'tractor', say: ['Tractor driver', 'IT\'S GOT HOOVES! WHY HAS IT GOT HOOVES?'] },
      { on: (e, s) => e.type === 'hurt' && e.cause === 'plough' && kindOf(s, e.unit) === 'tractor', say: ['Nettle', 'That\'s my FRIEND, that is!'] },
      { on: (e) => e.type === 'chain', say: ['Tallow', 'Chains! Get them off him!'], teaches: true },
      { on: (e) => e.type === 'lever' && e.strain > 5, say: ['Boxer', 'It\'s asking for a bit more. I\'ve got a bit.'] },
      { on: (e) => e.type === 'batter' && e.hp > 0 && e.hp < 5, say: ['Tallow', 'Boxer! Stand still! Just STAND!'], teaches: true },
      { on: (e, s) => e.type === 'run' && s.goal.tractors === 1, say: ['Quill', 'One left! Finish it before the fire does!'], teaches: true },
    ],
    /** Slate has timed it, and her watch is right. */
    after: ({ burned }) => [
      ['Director Slate', `How interesting. Stop the clock, would you, Mr Penny? How long was that? ${WATCH[burned] ?? 'No time at all'}.`],
      'Four dead tractors, steaming. The Thunderplough has stopped halfway up the field. The harness is empty, because Boxer has fallen out of it.',
      ['Boxer', 'Did everyone get back?'],
      ['Tallow', 'Everyone. Look at me. How many of me are there?'],
      ['Boxer', '...I like both of you.'],
      'On the far wall, a woman in a grey coat has not run. She closes a small notebook and lifts her hat to them. She doesn\'t hurry until she is round the corner.',
      ['Pockets', 'Who\'s THAT? She wasn\'t scared. She was shopping.'],
    ],
    epilogue: { place: 'barn-awake', cast: ['boxer', 'gilt', 'tallow'], stand: [[4, 8], [2, 7], [4, 7]], lying: ['boxer'], scene: ({ farm }) => [
      'Evening. Gilt sits by Boxer\'s stall. She has been there all day. She has brought her ledger, and hasn\'t opened it.',
      ['Augusta Gilt', 'He keeps getting up. Twice today he\'s tried to go down to it.'],
      ['Augusta Gilt', 'I want to lock the harness away until he\'s well. I know how that sounds. Tell me I\'m wrong.'],
      ['Tallow', 'You\'re not wrong.'],
      `The farm is happy tonight. There is singing. ${farm.plan === 'store' ? 'High in the mill, one window glows.' : 'Every window glows, all the way down the hill.'}`,
    ] },
    glimpse: 'The Thunderplough, new and shining, with garlands on it. A crowd is cheering. The horse in the harness is looking at the ground.',
    won: ['Four tractors, stopped', 'The Company will want them back. It will have to come and carry them.'],
    lost: {
      '': ['Back to the barn', 'The mill can be built again. Everyone is home, and that is what counts.'],
      mill: ['It reached the hill', 'A tractor got to the bottom of the field. Slow the leaders, and drive through the rest.'],
      boxer: ['Boxer lets go', 'The mill can be built again. Get him out of there. Ease the Strain, and Stand when they ram.'],
      fire: ['The fire goes out', 'A tractor was still running when the furnace went cold. Every pull has to stop one.'],
    },
  },
};
const kindOf = (state, id) => state.units.find((u) => u.id === id)?.kind;
const WATCH = { 1: 'One minute', 2: 'Two minutes', 3: 'Three minutes', 4: 'Four minutes', 5: 'Five minutes' };
