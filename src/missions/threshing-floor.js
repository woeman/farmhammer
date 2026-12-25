// Campaign 1, mission 6: Under the Threshing Floor. The design is docs/campaign-1/6-threshing-floor.md.
// Something is buried in the middle of the barn, and men come in at both ends to bury it again.
import { around, cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, find, sheet, sideOf } from '../battle/units.js';

const terrain = readPlan(`
  # # . . . # #
  . . . . . . .
  . B . . . B .
  . . . . . . .
  . . . P . . .
  . . . . . . .
  . B . . . B .
  . . . . . . .
  # # . . . # #`);

export const PIT = cellAt(3, 4), WHEEL = cellAt(0, 4), DIGS = 12;
const MARROW_IN = 2;
/** How much of it can be seen: 0 to 3. */
export const shown = ({ dug }) => Math.floor(dug / 4);
const byPit = (unit) => distance(unit.cell, PIT) === 1;
const byWheel = (unit) => distance(unit.cell, WHEEL) <= 1;
const canHitSomeone = (state, man) => active(state, 'fold').some((a) => distance(a.cell, man.cell) <= sheet(man).reach);

export const THRESHING_FLOOR = {
  id: 'threshing-floor',
  terrain,
  squad: { fixed: ['boxer'], choose: 2, from: ['tallow', 'quill', 'nettle', 'pockets', 'clarion'], suggest: ['tallow', 'quill'], places: [[2, 4], [4, 4], [3, 5]], note: 'Marrow is on her treadwheel, and will join you.' },
  start: [['boxer', 2, 4], ['tallow', 4, 4], ['quill', 3, 5], ['hand', 2, 0], ['hand', 4, 0], ['hand', 3, 8]],
  waves: [
    { round: 2, units: [['gateman', 3, 8], ['hand', 4, 8], ['fowler', 3, 0]] },
    { round: 3, units: [['hand', 4, 0]] },
    { round: 4, units: [['hand', 2, 0], ['hand', 4, 0], ['foreman', 3, 0]] },
    { round: 5, units: [['gateman', 2, 8], ['hand', 3, 8], ['hand', 4, 8]] },
    { round: 7, units: [['hand', 2, 0], ['hand', 4, 8], ['fowler', 4, 0]] },
  ],
  goal: { dug: 0, slipped: false },

  rules: {
    settle(state, { end }) {
      if (state.goal.dug >= DIGS || (!active(state, 'humans').length && !state.waves.length)) end('won');
    },
    newRound(state, { say, join }) {
      if (state.round === MARROW_IN && !find(state, 'marrow')) say('join', { unit: join('marrow', cellAt(1, 4)).id });
    },
    job(state, unit) {
      if (unit.kind === 'marrow' && byWheel(unit)) return { name: 'Walk the wheel', small: 'Digs 2' };
      return byPit(unit) ? { name: 'Dig', small: `${state.goal.dug} of ${DIGS}` } : null;
    },
    /** A man beside the pit with nobody to hit shovels some of it back. */
    chore: (state, man) => (state.goal.dug && byPit(man) && !canHitSomeone(state, man) ? { name: 'Shovel it back' } : null),
    order(state, man) { return this.chore(state, man) ? { type: 'use', unit: man.id } : null; },
    work(state, unit, { say }) {
      const before = shown(state.goal), by = sideOf(unit) === 'humans' ? -1 : unit.kind === 'marrow' && byWheel(unit) ? 2 : 1;
      state.goal.dug = Math.min(DIGS, state.goal.dug + by);
      if (by < 0) state.goal.slipped = true;
      say('dig', { unit: unit.id, by, dug: state.goal.dug, wheel: by === 2, found: shown(state.goal) > before ? shown(state.goal) : 0 });
    },
    /** Whoever cannot reach an animal this turn makes for the pit. */
    lure(state, man) {
      if (!state.goal.dug || ['fowler', 'foreman'].includes(man.kind)) return null;
      const { stride, reach } = sheet(man);
      return active(state, 'fold').some((a) => distance(a.cell, man.cell) <= stride + reach) ? null : around(PIT);
    },
    goalText: ({ goal }) => `Dug out: ${goal.dug} of ${DIGS}`,
    hint: (state) => (state.round > 2 ? null : state.round === 2 ? 'On the wheel or beside it, Marrow digs 2 at a time. Nobody else is heavy enough.' : 'Men are at both doors. A hero beside the pit can dig instead of hitting.'),
    signs: () => [{ id: 'pit', kind: 'pit', cell: PIT }, { id: 'wheel', kind: 'wheel', cell: WHEEL, text: 'Treadwheel' }],
  },

  words: {
    place: 'The threshing barn', turn: 'The Deedholders', enemies: 'The Deedholders are moving.',
    help: [
      ['Dig 12.', 'A hero beside the pit can dig 1 instead of hitting. Marrow digs 2 when she walks her treadwheel.'],
      ['Keep men off the edge.', 'A man beside the pit who has nobody to hit shovels 1 back in.'],
      ['Watch both doors.', 'More men come in at the top and the bottom. Blue rings show where, one round before.'],
      ['Marrow', 'joins in round 2. She hits from 2 to 5 hexes away, over anything, but not right next to her.'],
    ],
    cast: ['boxer', 'tallow', 'quill', 'nettle', 'pockets', 'marrow'],
    stand: [[3, 6], [2, 7], [4, 7], [3, 8], [4, 8], [2, 3]],
    castAfter: ['boxer', 'tallow', 'quill', 'nettle', 'gilt', 'marrow', 'clarion'], standAfter: [[3, 6], [2, 7], [4, 7], [3, 8], [4, 8], [2, 5], [4, 5]],
    before: [
      'The threshing barn. Marrow is walking her treadwheel, although nothing is attached to it. Nobody has told her to stop, and nobody has quite dared to.',
      ['Boxer', 'You can get down now, Marrow. We\'ve taken the farm. Most of it.'],
      ['Marrow', 'I heard.'],
      ['Tallow', 'Then why are you still walking?'],
      ['Marrow', 'Listening. Eleven years I\'ve gone round this floor. Every step sounds like wood.'],
      ['Marrow', 'Except that one.'],
      'She stops. Boxer knocks on the floor with one iron knuckle. Far below, something rings.',
      ['Quill', 'That is a bell. That is a bell and approximately four hundred tons of something else.'],
      ['Boxer', 'It\'s harness.'],
      ['Nettle', 'How can you tell?'],
      ['Boxer', 'I don\'t know. My shoulders can.'],
      ['Pockets', 'Sorry to spoil it, but there\'s a gap in that wall with an ear in it. HAD an ear in it.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Hired Hand', 'Both doors! Squire wants that hole filled in!'] },
      { on: (e) => e.type === 'join', say: ['Marrow', 'I\'ve been patient. That\'s finished now.'] },
      { on: (e) => e.type === 'curdle', say: ['Pockets', 'What was IN that? No. Don\'t tell me.'] },
      { on: (e) => e.type === 'dig' && e.by < 0, say: ['Quill', 'They\'re un-digging! Get them away from the edge!'], teaches: true },
      { on: (e) => e.type === 'dig' && e.found === 1, say: ['Quill', 'Bell metal. Older than the barn. Older than the FARM.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 4, say: ['Foreman', 'Eleven years I walked past that cow. I never once said good morning.'] },
      { on: (e) => e.type === 'dig' && e.found === 2, say: ['Boxer', 'There\'s a door in its chest. A stable door.'] },
      { on: (e, s) => e.type === 'wave' && s.round === 5, say: ['Tallow', 'Behind us! Turn round, turn round!'], teaches: true },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Marrow', 'There. Told you. That one.'] },
    ],
    after: [
      'The dust settles. In the pit, on its knees, is a machine as tall as the barn: four iron legs, a ploughshare for a prow, a crooked belfry full of organ pipes.',
      'It is cold and dark. Somebody buried it carefully.',
      ['Nettle', 'Who puts a thing like that in the ground?'],
      ['Tallow', 'Somebody who hoped nobody would need it again.'],
      ['Quill', 'There\'s a word on the plate. "Thunderplough." There\'s a harness, and no driver\'s seat.'],
      ['Boxer', 'You wouldn\'t sit. You\'d walk, and it would walk.'],
      ['Clarion', 'Does it go?'],
      ['Boxer', 'Not yet. It\'s asleep.'],
      ['Augusta Gilt', 'Let\'s keep this between us. Not a secret. Just quiet, until we know what it is.'],
      ['Tallow', 'The others will ask what the noise was.'],
      ['Augusta Gilt', 'Then we\'ll tell them soon. When there\'s something good to tell.'],
      ['Marrow', 'I always counted my steps. Did you ever count me?'],
      ['Tallow', 'Every night. You were the one I could hear.'],
    ],
    glimpse: 'A farm like this one, a long time ago. Its lamps burn white. An old mare shovels earth over something huge, slowly, the way you would tuck in a child.',
    won: ['That one', 'It took eleven years of walking to find it, and one afternoon to dig it up.'],
    lost: { '': ['Back to the barn', 'The squad is bruised, not beaten, and the hole is still there. Try again.'] },
  },
};
