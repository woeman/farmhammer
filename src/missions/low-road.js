// Campaign 3, mission 4: The Low Road. The design is docs/campaign-3/4-the-low-road.md.
// The Company is walking the Thunderplough away with Boxer in it. The next lever is always shown, and it never lies.
import { cellAt, colRow, distance, spot, step, within } from '../battle/hex.js';
import { footprint, nearestFree } from '../battle/machine.js';
import { readPlan } from '../battle/plan.js';
import { active, sheet, sideOf } from '../battle/units.js';
import { RATIONS } from './lamp-round.js';

const terrain = readPlan(`
  # . . . . . #
  . . . . . . .
  . . . . . . .
  ~ . . . . . ~
  . . . . . . .
  . . . . . . .
  . . . . . . .
  ~ . . . . . ~
  . . . . . . .
  . . . . . . .
  B . . . . . B
  . . . . . . .
  . . . . . . .`);

/** What Mr Penny's men pull, round by round, before anyone else on their side moves. */
const ORDER = ['furrow', 'thresh', 'furrow', 'toll'];
const LEVERS = { furrow: 'It walks here', thresh: 'It threshes here', toll: '' };
const PACES = 2, BITE = 3, REACH = 3, RALLY = 2, BUCKLES = 8, A_ROUND = 2, BRIDGE = 1;
const QUILL = { round: 3, at: cellAt(0, 8) };

const lever = (round) => ORDER[(round - 1) % ORDER.length];
const row = (cell) => colRow(cell)[1];

/** The centres it will walk through, straight up the road from where it stands. */
function road(at) {
  const path = [at];
  while (path.length <= PACES && row(path.at(-1)) > BRIDGE) path.push(step(path.at(-1), row(path.at(-1)) % 2 ? 4 : 5));
  return path;
}
/** The hexes it will tread on that it isn't standing on now. */
function swept(at) {
  const here = new Set(footprint(at));
  return [...new Set(road(at).flatMap(footprint))].filter((c) => !here.has(c));
}
/** Everything within reach in front of it. Beside it and behind it are always safe. */
function threshed(at) {
  const from = spot(at);
  return within(at, REACH + 1).filter((cell) => {
    const { x, z } = spot(cell);
    return distance(at, cell) > 1 && (from.z - z) / Math.hypot(x - from.x, z - from.z) > 0.49;
  });
}
/** The hexes the next lever will hit. */
export function next(state) {
  const id = lever(state.round), { at } = state.goal;
  return { id, cells: id === 'furrow' ? swept(at) : id === 'thresh' ? threshed(at) : [] };
}
const beside = ({ goal }, cell) => distance(goal.at, cell) === 2;

const PULL = {
  furrow(state, { say, hurt }) {
    const { goal } = state, path = road(goal.at), under = new Set(path.flatMap(footprint)), hit = swept(goal.at);
    const struck = active(state, 'fold').filter((u) => hit.includes(u.cell));
    const broken = hit.filter((c) => state.terrain[c] !== 'open' && state.terrain[c] !== 'trench'), crushed = state.barricades.filter((c) => under.has(c));
    for (const c of broken) state.terrain[c] = 'open';
    state.barricades = state.barricades.filter((c) => !under.has(c));
    goal.at = path.at(-1);
    for (const c of path.slice(0, -1)) state.terrain[c] = 'trench';
    const thrown = [];
    for (const unit of active(state).filter((u) => under.has(u.cell))) {
      const from = unit.cell;
      unit.cell = nearestFree(state, from, under);
      thrown.push({ unit: unit.id, from, to: unit.cell });
    }
    if (struck.length) goal.caught = true;
    say('drive', { path, direction: null, broken, crushed, thrown, flat: [], trodden: [] });
    hurt(struck.map((unit) => ({ unit, amount: BITE })), 'plough');
  },
  thresh(state, { say, hurt }) {
    const cells = threshed(state.goal.at), struck = active(state, 'fold').filter((u) => cells.includes(u.cell));
    if (struck.length) state.goal.caught = true;
    say('thresh', { direction: null, cells });
    hurt(struck.map((unit) => ({ unit, amount: BITE })), 'thresh');
  },
  toll(state, { say, heal }) {
    say('toll');
    for (const man of active(state, 'humans')) if (!sheet(man).machine && !sheet(man).wintered) heal(man, RALLY);
  },
};

export const THE_LOW_ROAD = {
  id: 'the-low-road',
  terrain,
  start: [['tallow', 2, 11], ['nettle', 4, 11], ['clarion', 1, 12], ['marrow', 5, 12], ['navvy', 1, 9], ['navvy', 5, 9], ['chainman', 1, 6], ['chainman', 5, 6], ['latchkeeper', 3, 5]],
  waves: [{ round: 2, units: [['navvy', 0, 4], ['navvy', 6, 4], ['chainman', 0, 6]] }, { round: 3, units: [['navvy', 0, 4], ['navvy', 6, 4], ['surveyor', 3, 1]] }, { round: 4, units: [['tractor', 3, 0], ['chainman', 1, 0]] }],
  joins: ['quill'],
  light: RATIONS,
  skull: false,
  squad: {
    fixed: ['tallow'], choose: 3, from: ['nettle', 'pockets', 'clarion', 'marrow'], suggest: ['nettle', 'clarion', 'marrow'], places: [[2, 11], [4, 11], [1, 12], [5, 12]],
    absent: ['boxer', 'In the harness. You are going to get him.'],
  },
  goal: { at: cellAt(3, 8), buckles: BUCKLES, undone: 0, caught: false },

  rules: {
    settle(state, { end, leave }) {
      if (state.goal.buckles) return;
      leave();
      end('won');
    },
    /** The lever comes first, and then everyone on foot. */
    humansTurn(state, tell) {
      PULL[lever(state.round)](state, tell);
      if (!state.over && row(state.goal.at) <= BRIDGE) tell.end('lost', 'bridge');
    },
    newRound(state, { join, say }) {
      state.goal.undone = 0;
      if (state.round === QUILL.round) say('join', { unit: join('quill', QUILL.at).id });
      if (row(state.goal.at) <= BRIDGE + 1) say('bridge');
    },
    inTheWay: ({ goal }) => footprint(goal.at),
    engine: ({ goal, over }) => ({ cell: goal.at, cold: over !== 'won' }),
    job: (state, unit) => (state.goal.buckles && sideOf(unit) === 'fold' && beside(state, unit.cell) ? { id: 'buckle', name: 'Undo a buckle', small: state.goal.undone < A_ROUND ? `${state.goal.buckles} left` : 'No more this round', off: state.goal.undone >= A_ROUND } : null),
    work(state, unit, { say }) {
      state.goal.buckles--;
      state.goal.undone++;
      say('buckle', { unit: unit.id, left: state.goal.buckles });
    },
    /** Men with nothing better to do stand between the squad and the harness. */
    prize: (state, target) => (beside(state, target.cell) ? 8 : 0),
    blast: (state, cell) => (next(state).cells.includes(cell) ? BITE : 0),
    blastText: (state, name) => `The machine ${next(state).id === 'furrow' ? 'walks' : 'threshes'} here when you end the turn. It takes ${BITE} from ${name}.`,
    goalText: ({ goal }) => `Buckles ${BUCKLES - goal.buckles} of ${BUCKLES}. ${row(goal.at) - BRIDGE} hexes to the bridge`,
    urgent: ({ goal }) => row(goal.at) <= BRIDGE + 3,
    hint(state) {
      const { id } = next(state), trouble = active(state, 'fold').some((u) => next(state).cells.includes(u.cell));
      if (trouble) return `Someone is in front of it. It ${id === 'furrow' ? 'walks' : 'threshes'} over the striped hexes when you end the turn.`;
      if (state.round === 1) return 'Stand next to the machine and undo a buckle. The striped hexes are where it goes next.';
      return id === 'toll' ? 'They ring the bell next. Every man gets 2 Nerve back, but nobody is hit.' : null;
    },
    signs(state) {
      if (state.over) return [];
      const { id, cells } = next(state);
      return cells.length ? [{ id: `next-${state.round}`, kind: 'doom', cell: cells.reduce((a, b) => (spot(b).z < spot(a).z ? b : a)), cells, text: LEVERS[id], warn: true }] : [];
    },
  },

  words: {
    place: 'The low road', turn: 'The Company', enemies: 'Mr Penny\'s men are pulling a lever.',
    help: [
      ['Undo 8 buckles.', 'A hero next to the machine can use their act to undo one. It never stands still, so only 2 will come undone in a round.'],
      ['It walks 2 hexes up the road', 'in rounds 1, 3, 5 and 7. In round 7 it reaches the bridge, and Boxer is gone.'],
      ['The striped hexes never lie.', `They show what its next lever will hit, for ${BITE} Grit. Beside it and behind it are always safe.`],
      ['Don\'t hit the machine.', 'There is only a friend in there.'],
      ['You don\'t have to beat the men.', 'They only have to be kept off the heroes at the harness.'],
    ],
    cast: ['tallow', 'nettle', 'pockets', 'clerk'],
    before: [
      'A bank above the road. Below, the Thunderplough walks slowly past. Its lamps are white. A man in a bowler hat walks beside it with a watch and a clipboard. He keeps looking up at the stable door.',
      ['Mr Penny', 'Comfortable in there, sir? Not long now. There\'s a good... I\'m sorry. I don\'t know what one says.'],
      ['Boxer', 'It\'s all right. Mind the ditch on your left.'],
      ['Nettle', 'He\'s giving them DIRECTIONS.'],
      ['Tallow', 'Eight buckles on that harness. I\'ve done them up. I can undo them.'],
      ['Pockets', 'And if he won\'t come out?'],
      ['Tallow', 'One thing at a time.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Tallow', 'BOXER!'] },
      { on: (e) => e.type === 'start', always: true, say: ['Boxer', 'Tallow? You shouldn\'t be out. It\'s cold.'] },
      { on: (e) => e.type === 'start', always: true, say: ['Boxer', 'It\'s going to go forward. Get out from the front. Please.'] },
      { on: (e) => e.type === 'buckle', always: true, say: ['Boxer', 'What are you doing? I said I\'d go.'] },
      { on: (e) => e.type === 'buckle', say: ['Tallow', 'I know what you said!'] },
      { on: (e) => e.type === 'turn' && e.side === 'fold' && e.round === 2, say: ['Mr Penny', 'Could everyone stand back? It\'s rather large, and I\'m rather new.'] },
      { on: (e) => e.type === 'join', say: ['Quill', 'Left rear leg, top strap! It sticks! Hit it with something!'] },
      { on: (e) => e.type === 'join', say: ['Nettle', 'QUILL! You\'re ALIVE! You\'re THIN!'] },
      { on: (e) => e.type === 'join', say: ['Quill', 'I am approximately both. Hit the strap!'] },
      { on: (e) => e.type === 'toll', always: true, say: ['Boxer', 'They\'re ringing it. They shouldn\'t ring it. It isn\'t theirs.'] },
      { on: (e) => e.type === 'buckle' && e.left === 4, always: true, say: ['Boxer', 'Tallow, if I get out, who pays?'] },
      { on: (e) => e.type === 'buckle' && e.left === 2, say: ['Tallow', 'Nobody! Nobody PAYS! You\'re not a price!'], teaches: true },
      { on: (e) => e.type === 'turn' && e.side === 'fold' && e.round === 6, say: ['Clarion', 'That\'s the bridge up ahead! We\'re running out of road!'], teaches: true },
      { on: (e, s) => e.type === 'over' && s.why === 'bridge', always: true, say: ['Boxer', 'It\'s all right. Go home. It\'s all right.'] },
    ],
    castAfter: ['boxer', 'tallow', 'nettle', 'quill', 'marrow'],
    stand: [[4, 10], [5, 10], [4, 12], [5, 12], [4, 9]], // Beside the machine, where the scene's camera can see them.
    after: [
      'The last buckle falls. The white light goes out. The stable door swings open.',
      'The Company\'s men have gone up the road, at speed. Mr Penny is last. He takes off his hat to the machine, puts it on again, and runs.',
      'Boxer is still in the harness, with every strap undone. He hasn\'t moved.',
      ['Boxer', 'Did everyone get back?'],
      'Tallow climbs up to the door. She is shaking.',
      ['Tallow', 'No.'],
      ['Boxer', 'Who\'s missing?'],
      ['Tallow', 'You are. You great lump. YOU are. I had fifty-eight, and I went round again, and it was you.'],
      ['Tallow', 'You always ask. Nobody ever told you that you were in it.'],
      'He thinks about that for a long time.',
      ['Boxer', 'Oh.'],
      'He climbs out. It takes a while. When he is standing in the road, he sees who is holding the lamp.',
      ['Boxer', 'Quill. They said you were away on the farm\'s business.'],
      ['Quill', 'I was, in a way. Hello, Boxer. I missed you by exactly a lot.'],
      'From the farm, on the still air, comes Tattle\'s voice. It is early, and it is already the news.',
      ['Tattle', 'Shut the gate! Five of ours have gone over to the Company! Shut the gate!'],
      ['Nettle', 'Gone over to the... We just CHASED them down the...'],
      ['Marrow', 'Shut.'],
      'They hear it close. Behind Quill, between the trees, there are other lamps. Every one is amber.',
      ['Quill', 'Come and meet some people. It isn\'t far. Bring him slowly.'],
    ],
    glimpse: 'The same road, long ago. A big horse in harness, walking away beside a man in a good coat. An old mare stands at the gate. She isn\'t waving. She is counting.',
    won: ['He was the one missing', 'The machine stands at the edge of the wood with its door open. Nobody is in it.'],
    lost: {
      '': ['Up the bank', 'The squad drops into the ditch as the lamps go by. It can still be caught. Try again.'],
      bridge: ['Over the bridge', 'The white lamps get smaller. You can still catch him. Go again.'],
    },
  },
};
