// Campaign 3, mission 2: The Treadwheel. The design is docs/campaign-3/2-the-treadwheel.md.
// Marrow is in the wheel and can't stop. Pull off the belts, keep out of what she throws, and get her back.
import { cellAt, distance, within } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active } from '../battle/units.js';
import { RATIONS } from './lamp-round.js';

const terrain = readPlan(`
  # # . . . # #
  # . . . . . #
  . . . . . . .
  . # . . . # .
  . . . . . . .
  . . . . . . .
  # . . . . . #
  # . . . . . #
  # # . . . # #`);

const WHEEL = cellAt(3, 3);
const BELTS = [[1, 2], [5, 2], [1, 5], [4, 5]].map((at) => cellAt(...at));
const PULLS = 4;   // Hold that one belt takes off her, whatever her Guard.
const CURDLE = 3;  // Grit it costs a hero, whatever theirs.

const marrow = (state) => state.units.find((u) => u.kind === 'treadmarrow');
const beltNear = ({ goal }, cell) => BELTS.find((belt) => goal.belts.includes(belt) && distance(belt, cell) <= 1);
const under = (state, cell) => state.goal.mark !== null && distance(state.goal.mark, cell) <= 1;

/** The hex where she would catch the most heroes, and of those, the ones with least Grit. */
function aim(state) {
  const heroes = active(state, 'fold');
  let best = null;
  state.terrain.forEach((kind, cell) => {
    if (kind === 'wall') return;
    const caught = heroes.filter((u) => distance(u.cell, cell) <= 1);
    if (!caught.length) return;
    const score = caught.length * 100 - caught.reduce((sum, u) => sum + u.hp, 0) + (caught.some((u) => u.cell === cell) ? 5 : 0);
    if (!best || score > best.score) best = { cell, score };
  });
  return best?.cell ?? null;
}

export const THE_TREADWHEEL = {
  id: 'the-treadwheel',
  terrain,
  start: [['tallow', 3, 7], ['nettle', 2, 8], ['pockets', 4, 8], ['clarion', 3, 8], ['treadmarrow', 3, 3], ['latchkeeper', 1, 4], ['latchkeeper', 5, 4], ['trustee', 3, 1]],
  waves: [{ round: 2, units: [['ram', 3, 0]] }, { round: 3, units: [['ram', 2, 0]] }, { round: 4, units: [['latchkeeper', 3, 0]] }],
  light: RATIONS,
  skull: false,
  goal: { belts: BELTS, off: 0, mark: null, missed: 0 },

  rules: {
    settle(state, { end, leave }) {
      if (!marrow(state)?.out) return;
      leave();
      end('won');
    },
    rooted: (state, unit) => unit.kind === 'treadmarrow',
    /** Her Curdle lands before anyone else on her side moves. */
    humansTurn(state, { say, hurt }) {
      const { mark } = state.goal, her = marrow(state);
      if (mark === null || her.out) return;
      const caught = active(state, 'fold').filter((u) => distance(u.cell, mark) <= 1);
      state.goal.mark = null;
      if (!caught.length) state.goal.missed++;
      say('curdle', { unit: her.id, cell: mark, units: caught.map((u) => u.id), missed: !caught.length });
      for (const u of caught) u.hitched = 'slow';
      hurt(caught.map((unit) => ({ unit, amount: CURDLE })), 'curdle');
    },
    order: (state, unit) => (unit.kind === 'treadmarrow' ? { type: 'wait', unit: unit.id } : null),
    /** She picks her next hex as the enemy turn ends, so there is always a full turn to walk out. */
    roundOver(state, { say }) {
      if (marrow(state).out) return;
      state.goal.mark = aim(state);
      if (state.goal.mark !== null) say('doom', { unit: marrow(state).id, cell: state.goal.mark });
    },
    blast: (state, cell) => (under(state, cell) ? CURDLE : 0),
    blastText: (state, name) => `Marrow's Curdle lands here when you end the turn. It takes ${CURDLE} from ${name}.`,
    job: (state, unit) => (beltNear(state, unit.cell) === undefined ? null : { id: 'belt', name: 'Pull the belt', small: `Takes ${PULLS} Hold` }),
    work(state, unit, { say, hurt }) {
      const belt = beltNear(state, unit.cell);
      state.goal.belts = state.goal.belts.filter((b) => b !== belt);
      state.goal.off++;
      say('belt', { unit: unit.id, cell: belt, left: state.goal.belts.length });
      hurt([{ unit: marrow(state), amount: PULLS }], 'belt', unit);
    },
    goalText: (state) => `Marrow: ${marrow(state)?.hp ?? 0} Hold. Belts off ${state.goal.off} of ${BELTS.length}`,
    urgent: (state) => active(state, 'fold').some((u) => under(state, u.cell)),
    hint: (state) => (active(state, 'fold').some((u) => under(state, u.cell)) ? 'Someone is standing where her Curdle will land. Walk them out of the striped hexes.'
      : state.round === 1 ? 'Wake Marrow. Hit the iron, or stand by a belt and pull it off.' : null),
    signs: ({ goal, over, units }) => [
      { id: 'wheel', kind: 'treadwheel', cell: WHEEL, pace: over ? 0 : 0.25 + 0.75 * ((units.find((u) => u.kind === 'treadmarrow')?.hp ?? 0) / 36) },
      ...BELTS.map((cell, i) => ({ id: `belt${i}`, kind: 'belt', cell, to: WHEEL, off: !goal.belts.includes(cell), text: goal.belts.includes(cell) ? 'Belt' : '' })),
      ...(goal.mark === null ? [] : [{ id: 'mark', kind: 'doom', cell: goal.mark, cells: within(goal.mark, 1).filter((c) => terrain[c] !== 'wall'), text: 'Lands next', warn: true }]),
    ],
  },

  words: {
    place: 'The floor of the mill', turn: 'The Wintered', enemies: 'The wheel goes round.',
    help: [
      ['Wake Marrow.', 'She has 36 Hold. The others stop when she does.'],
      ['Pull the belts.', `A hero on a belt's hex or next to it can use their act to pull it off. Each takes ${PULLS} Hold, whatever her Guard.`],
      ['Watch the striped hexes.', `Her Curdle lands there when you end the turn. It costs ${CURDLE} Grit, and 2 Stride next turn. You always have a turn to walk out.`],
      ['The Trustee', 'keeps whoever is beside him in line. They ignore Waking until he goes.'],
      ['There is no skull.', 'Gilt has it. The squad still gains 1 Light each round.'],
    ],
    cast: ['tallow', 'nettle', 'clarion', 'pockets', 'trustee'],
    stand: [[3, 6], [2, 7], [4, 7], [3, 8], [5, 6]],
    before: [
      'The mill door. No wind at all. Snow is falling perfectly straight. From inside comes a slow, heavy, even tread.',
      ['Tallow', 'She said she\'d do an hour. That was Monday.'],
      ['Pockets', 'It\'s Thursday.'],
      ['Nettle', 'She HATES that wheel. Eleven years she walked one for Thrale. Why would she offer?'],
      ['Tallow', 'Because Gilt asked who could. And everyone looked at the floor.'],
      ['Clarion', 'Marrow! It\'s us! You can get down now!'],
      'The tread doesn\'t change. A Trustee opens the door a little. He is wearing a coat with a very shiny button.',
      ['Trustee', 'She\'s doing marvellously. We\'d rather she wasn\'t distracted.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', always: true, say: ['Marrow', 'Round.'] },
      { on: (e) => e.type === 'start', say: ['Tallow', 'Marrow. You can stop. Nobody\'s cross.'] },
      { on: (e) => e.type === 'doom', say: ['Pockets', 'She\'s aiming! She\'s never missed! MOVE!'], teaches: true },
      { on: (e) => e.type === 'curdle' && e.missed, say: ['Clarion', 'She gave us time. She never gives anybody time. She\'s in there!'] },
      { on: (e) => e.type === 'belt', say: ['Pockets', 'One belt! Listen, the wheel\'s lighter!'], teaches: true },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'treadmarrow' && e.hp, always: true, say: ['Marrow', 'Round. ...Round.'] },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'treadmarrow' && e.hp && e.hp < 24, say: ['Nettle', 'You kicked a man through a hedge once! It was the best day of my LIFE!'] },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'treadmarrow' && e.hp && e.hp < 12, always: true, say: ['Marrow', 'Every step sounds like...'] },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'treadmarrow' && e.hp && e.hp < 12, say: ['Tallow', 'Like wood. All but one. Come on. You were the one I could hear.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', always: true, say: ['Marrow', 'That one.'] },
      { on: (e) => e.type === 'over' && e.result === 'lost', always: true, say: ['Tallow', 'We\'ll come back. Tell her we\'re coming back. She\'ll hear.'] },
    ],
    castAfter: ['marrow', 'tallow', 'nettle', 'pockets', 'gilt'],
    after: ({ farm }) => [
      'The wheel creaks to a stop. It is the quietest the farm has been for weeks. Marrow stands in it with her head down. The light on her graft goes amber, slowly, from the edges.',
      ['Marrow', 'How long?'],
      ['Tallow', 'Three days.'],
      ['Marrow', 'It said round. So I went round.'],
      ['Marrow', 'It was easier than Thrale. That\'s what was wrong with it.'],
      'Nobody knows what to say. Nettle leans on her. It is the only thing she can think of. Marrow lets her.',
      'Pockets has gone up the ladder. He looks into the place where the light is kept.',
      farm?.plan === 'store' ? ['Pockets', 'The cistern\'s full. It\'s brimming. And it\'s white right to the bottom.'] : ['Pockets', 'All the pipes are shut. All but one. It goes to the farmhouse.'],
      ['Pockets', 'We\'ve been freezing for six weeks. There\'s a year of light up here.'],
      'Gilt is waiting outside, with a blanket.',
      ['Augusta Gilt', 'She could have hurt you all. She ought to rest somewhere we can keep an eye on her.'],
      ['Marrow', 'No.'],
      ['Augusta Gilt', 'Marrow, I only...'],
      ['Marrow', 'I\'ll rest where I like.'],
      'They walk home. Tallow goes to tell Boxer about it, because he likes to hear that people are all right.',
      'His stall is swept. His collar isn\'t on the hook.',
    ],
    glimpse: 'The inside of a mill. A cow, a horse and two goats are walking the wheel together, on a day with no wind. They are telling each other a joke. It isn\'t a very good one.',
    won: ['She stopped', 'One step on one loose board, and then nothing at all. It is a very good sound.'],
    lost: { '': ['Out in the snow', 'She is still walking. So are you. Try again.'] },
  },
};
