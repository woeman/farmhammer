// Campaign 2, mission 4: The Cap. The design is docs/campaign-2/4-the-cap.md.
// Boxer holds the rope and cannot move, so for once everybody else is the front line.
import { distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { standing } from '../battle/company.js';
import { active, find } from '../battle/units.js';

const terrain = readPlan(`
  . . . . . . .
  . B . . . B .
  . . . ~ . . .
  . . . . . . .
  . . . # . . .
  . . . . . . .
  B . . . . . B
  . . . . . . .
  . . . . . . .`);

const HAULS = 10;
const beside = (state, unit) => { const boxer = find(state, 'boxer'); return boxer && !boxer.out && distance(boxer.cell, unit.cell) === 1; };

export const THE_CAP = {
  id: 'the-cap',
  terrain,
  squad: { fixed: ['boxer', 'quill'], choose: 2, from: ['tallow', 'nettle', 'pockets', 'clarion', 'marrow'], suggest: ['tallow', 'nettle'], places: [[3, 7], [3, 6], [2, 6], [4, 5]], note: 'Boxer has the rope, so he can\'t walk. Nettle is good at shoving men away from him.' },
  start: [['boxer', 3, 7], ['quill', 3, 6], ['tallow', 2, 6], ['nettle', 4, 5], ['navvy', 2, 1], ['navvy', 4, 1], ['blaster', 3, 0]],
  waves: [
    { round: 2, units: [['chainman', 0, 3], ['surveyor', 6, 3]] },
    { round: 3, units: [['blaster', 5, 0], ['navvy', 1, 0], ['navvy', 3, 0]] },
    { round: 4, units: [['tractor', 3, 0], ['blaster', 1, 0], ['navvy', 5, 0]] },
    { round: 5, units: [['chainman', 0, 5], ['navvy', 6, 5]] },
  ],
  light: { plan: true },
  worn: { boxer: { hp: 12 } },
  props: [['leg', 2, 3], ['leg', 4, 4], ['leg', 2, 5]],
  goal: { hauls: 0, helped: false, legs: 3 },

  rules: {
    settle(state, { end }) {
      if (state.goal.hauls >= HAULS) end('won');
      else if (find(state, 'boxer')?.out) end('lost', 'boxer');
      else if (active(state, 'fold').every((u) => u.kind === 'boxer')) end('lost');
    },
    newRound(state) { state.goal.helped = false; },
    rooted: (state, unit) => unit.kind === 'boxer',
    propBroke(state, prop, { end }) { state.goal.legs--; if (!state.goal.legs) end('lost', 'legs'); },
    job(state, unit) {
      if (unit.kind === 'boxer') return { id: 'haul', name: 'Haul', small: `${state.goal.hauls} of ${HAULS}` };
      if (!beside(state, unit)) return null;
      return state.goal.helped ? { id: 'haul', off: true, name: 'Help haul', small: 'One helper a round' } : { id: 'haul', name: 'Help haul', small: `${state.goal.hauls} of ${HAULS}` };
    },
    work(state, unit, { say }) {
      state.goal.hauls++;
      if (unit.kind !== 'boxer') state.goal.helped = true;
      say('haul', { unit: unit.id, hauls: state.goal.hauls, helper: unit.kind !== 'boxer' });
    },
    /** The tractor goes for the legs. Everyone else goes for whoever is in the way. */
    lure: (state, unit) => (unit.kind === 'tractor' ? standing(state, 'leg').map((p) => p.cell) : null),
    kept: ({ goal }) => ({ legs: goal.legs }),
    goalText: ({ goal }) => `Hauls ${goal.hauls} of ${HAULS}. ${goal.legs} ${goal.legs === 1 ? 'leg' : 'legs'} standing`,
    urgent: (state) => state.goal.legs === 1 || state.charges.length > 0 || find(state, 'boxer')?.hp < 5,
    hint: (state) => (state.charges.length ? 'A charge goes off when you end the turn. Walk beside it and pull the fuse.'
      : state.round === 1 ? 'Boxer can haul once a round, and one hero beside him can help. Everyone else keeps the Company away.' : null),
    signs: ({ goal }) => [{ id: 'cap', kind: 'cap', hauls: goal.hauls, most: HAULS }],
  },

  words: {
    place: 'The half-built mill', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Haul 10 times.', 'Boxer can haul instead of hitting, and once a round a hero beside him can help with 1 more.'],
      ['Guard Boxer.', 'He has the rope and can\'t walk. If he goes down, so does the cap.'],
      ['Save the legs.', 'A charge breaks one, and a tractor needs two hits. Lose all 3 and the mill is lost. Each one saved lights a lamp in later battles.'],
      ['The farm\'s plan', 'starts here. Shared light gives you 4 at the start. Stored light gives you 2, and a store to open once.'],
    ],
    cast: ['boxer', 'quill', 'tallow', 'hasp'],
    castAfter: ['boxer', 'quill', 'tallow', 'gilt', 'marrow', 'nettle'],
    before: [
      'The cap creaks overhead. Boxer has the rope round his shoulders and his hooves dug in. He looks almost happy.',
      ['Quill', 'Ten good pulls, and it\'s on. Is it too heavy?'],
      ['Boxer', 'No. It\'s nice. I know what it\'s for.'],
      ['Quill', 'You know what everything\'s for. It\'s the best thing about you.'],
      ['Tallow', 'Lanterns on the slope! They\'ve come up in the DARK, the weasels!'],
      ['Hasp', 'Ferrets, madam. Weasels are a different family.'],
      'He has been standing there for some time. Nobody saw him come.',
      ['Quill', 'Boxer, let it down, we\'ll have to...'],
      ['Boxer', 'If I let it down, it\'ll break. You go. I\'ll be here.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Navvy', 'Evening! Don\'t get up!'] },
      { on: (e) => e.type === 'haul', say: ['Boxer', 'That\'s one.'] },
      { on: (e) => e.type === 'haul' && e.helper, say: ['Boxer', 'That\'s better. That\'s a lot better with two.'] },
      { on: (e) => e.type === 'lay', say: ['Quill', 'Not the legs! I\'ve only got three!'], teaches: true },
      { on: (e, s) => e.type === 'break' && s.goal.legs === 2, say: ['Quill', 'It\'ll stand on two. It will. I did the sums for two.'] },
      { on: (e, s) => e.type === 'break' && s.goal.legs === 1, say: ['Quill', 'I did NOT do the sums for one!'], teaches: true },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'boxer' && e.hp < 5 && e.hp > 0, say: ['Tallow', 'Boxer, let go!'], teaches: true },
      { on: (e, s, u) => e.type === 'hurt' && u.kind === 'boxer' && e.hp < 5 && e.hp > 0, say: ['Boxer', 'I can\'t. It\'d come down on you.'] },
      { on: (e) => e.type === 'haul' && e.hauls === 7, say: ['Quill', 'Three more! I can see the seat!'] },
      { on: (e, s, u) => e.type === 'down' && u.kind === 'boxer', say: ['Tallow', 'Get clear! Leave the mill, get BOXER!'] },
    ],
    after: [
      'A deep iron clank. The cap is on. The wind stops sounding angry and starts sounding useful.',
      'One bare sail-arm turns, slowly, by itself. A thread of amber light runs down the middle of the mill, and for a moment the entire hill is gold.',
      ['Quill', 'That\'s it. That\'s only one arm. That\'s with no sails.'],
      ['Marrow', 'Pretty.'],
      ['Nettle', 'Marrow said PRETTY. Write that down. What\'s the date?'],
      'Boxer is still holding the rope. Tallow opens his fingers, one at a time.',
      ['Boxer', 'Did everyone get back?'],
      ['Tallow', 'We never went anywhere, love. We\'re all here.'],
      'Gilt is kneeling by one of the legs. She holds up a burnt end of fuse.',
      ['Augusta Gilt', 'An arm\'s length further, and it would have come down on forty of us.'],
      ['Augusta Gilt', 'I want the Latchkeepers up here at night. Hasp has offered. Quill, is that all right?'],
      ['Quill', 'I... yes. Of course. As long as I\'ve got a key.'],
      ['Augusta Gilt', 'You\'ll have the first one.'],
    ],
    glimpse: 'A mill, finished, on the same hill, all its sails turning. There is a small door at the bottom, and a queue.',
    won: ['The cap is on', 'It turned. Only once, and only one arm, but everybody saw it.'],
    lost: {
      boxer: ['Boxer let go', 'The cap came down softly, on the grass, and so did he. Give him a minute. Try again.'],
      legs: ['Nothing to stand on', 'All three legs are down. There is timber left, and Quill is already measuring it. Try again.'],
      '': ['Back to the barn', 'The squad is bruised, not beaten. Boxer is still holding the rope.'],
    },
  },
};
