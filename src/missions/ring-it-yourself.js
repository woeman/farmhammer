// Campaign 2, mission 7: Ring It Yourself. The design is docs/campaign-2/7-ring-it-yourself.md.
// The Company comes for the mill, and the player decides how long Boxer gets to sleep.
import { around, cellAt, distance } from '../battle/hex.js';
import { readPlan } from '../battle/plan.js';
import { active, sheet } from '../battle/units.js';
import { rollOn } from './black-smoke.js';

const terrain = readPlan(`
  . . . . . . .
  . . B . B . .
  . . . . . . .
  ~ . . . . . ~
  . . # . # . .
  . . . . . . .
  . B . . . B .
  . . . ~ . . .
  . . . . . . .
  . . . . . . .
  . . ^ . ^ . .
  . . . . . . .
  . . . . . . .`);
const MILL = cellAt(3, 6), STONES = [[3, 5], [2, 5], [4, 6]], SOUND = 4;
/** Who turns up if the squad clears the hill before anyone has rung. */
const LAST = [['chainman', 3, 0], ['navvy', 2, 0], ['navvy', 4, 0]];
const SLUICE = { boxer: 6, heroes: 4, humans: 2 };
export const millOf = (state) => state.props.find((p) => p.kind === 'mill');

export const RING_IT_YOURSELF = {
  id: 'ring-it-yourself',
  terrain,
  start: [
    ['quill', 3, 7], ['tallow', 2, 7], ['nettle', 2, 6], ['marrow', 3, 8],
    ['navvy', 1, 3], ['navvy', 3, 3], ['navvy', 5, 3], ['chainman', 2, 2], ['surveyor', 4, 2], ['clerk', 3, 1],
  ],
  waves: [
    { round: 2, units: [['navvy', 2, 0], ['navvy', 3, 0], ['navvy', 6, 0], ['blaster', 4, 0]] },
    { round: 3, units: [['tractor', 3, 0], ['navvy', 1, 0], ['navvy', 0, 2], ['surveyor', 5, 0]] },
    { round: 4, units: [['chainman', 2, 0], ['chainman', 4, 0], ['navvy', 1, 0], ['navvy', 5, 0], ['tractor', 3, 0]] },
    { round: 5, units: [['clerk', 3, 0], ['navvy', 2, 0], ['navvy', 4, 0], ['blaster', 1, 0]] },
  ],
  props: ({ stone, beams }) => [['mill', 3, 6, SOUND + Math.floor(beams / 2)], ...STONES.slice(0, stone).map((at) => ['stone', ...at])],
  bell: ({ plan }) => ({ round: 6, rope: 3, rest: 2, at: [3, 11], fire: 4, strain: plan === 'store' ? 0 : 2, ease: plan !== 'store', mayRemain: 3 }),
  light: { plan: true, lamps: true },
  worn: { boxer: { hp: 12 } },
  squad: { fixed: ['quill'], choose: 3, from: ['tallow', 'nettle', 'pockets', 'clarion', 'marrow'], suggest: ['tallow', 'nettle', 'marrow'], note: 'Boxer is asleep.', places: [[3, 7], [2, 7], [2, 6], [3, 8]] },
  goal: { sluice: false, woke: null },

  rules: {
    settle(state, tell) {
      if (state.waves.length || active(state, 'humans').length) return;
      if (state.machine) { tell.end('won'); return; }
      // The hill is clear, but it was never going to be that easy.
      const units = LAST.map(([kind, col, row]) => tell.join(kind, cellAt(col, row)).id);
      tell.say('wave', { units });
      tell.wake();
    },
    /** The bell never lets the mill fall before Boxer has had his chance. */
    propHolds(state, prop, { wake }) {
      if (prop.kind !== 'mill' || state.machine) return false;
      prop.hp = 1;
      wake();
      return true;
    },
    propBroke(state, prop, { end }) { if (prop.kind === 'mill') end('lost', 'mill'); },
    woken(state) {
      const mill = millOf(state);
      mill.hp = Math.max(2, mill.hp);
      state.goal.woke = state.round;
    },
    order: (state, unit, ways) => (unit.kind === 'tractor' ? toMill(state, unit, ways) : null),
    /** Navvies came to take the mill down. Until the machine is up, they would rather do that than fight. */
    lure: (state, unit) => (unit.kind === 'navvy' && !state.machine ? around(MILL) : null),
    job: (state, unit) => (unit.kind === 'quill' && state.machine && !state.goal.sluice && distance(unit.cell, MILL) === 1 ? { id: 'sluice', name: 'Open the sluice', small: 'All the light in the mill' } : null),
    work(state, unit, { say, heal, hurt }) {
      state.goal.sluice = true;
      state.machine.strain = 0;
      const boxer = state.units.find((u) => u.aboard), grit = Math.min(SLUICE.boxer, sheet(boxer).hp - boxer.hp);
      boxer.hp += grit;
      say('sluice', { unit: unit.id, cell: MILL, grit });
      for (const hero of active(state, 'fold')) heal(hero, SLUICE.heroes);
      hurt(active(state, 'humans').filter((u) => !sheet(u).machine).map((man) => ({ unit: man, amount: SLUICE.humans })), 'sluice');
    },
    goalText: (state) => `Mill ${millOf(state).hp}. ${state.waves.length ? 'More are coming' : `${active(state, 'humans').length} on the hill`}`,
    urgent: (state) => millOf(state).hp <= 2,
    hint: (state) => (state.machine ? null : state.round === 1 ? 'Keep them off the mill. Any man next to it can break something.'
      : state.round < 3 ? 'Blue rings show where more will come.' : null),
    signs: ({ goal }) => (goal.sluice ? [{ id: 'crack', kind: 'crack', cell: MILL }] : []),
  },

  words: {
    place: 'Harrow Hill', turn: 'The Company', enemies: 'The Company is moving.',
    help: [
      ['Hold the mill.', 'A man next to it takes 1 off its Soundness. A tractor or a charge takes 3.'],
      ['The bell rope is yours.', 'From round 3 you can ring for Boxer, before anyone moves. The longer he sleeps, the stronger he is.'],
      ['If nobody rings,', 'the bell tolls after round 6, or when the squad or the mill would fall.'],
      ['The sluice', 'works once. With the machine up, Quill can open it from next to the mill: no Strain, and strength for everyone.'],
      ['When the fire goes out,', '3 men or fewer may be left on the hill.'],
    ],
    cast: ['quill', 'tallow', 'nettle', 'pockets'], castAfter: ['quill', 'tallow', 'boxer', 'gilt'],
    before: [
      'Snow, on the longest night. Quill is on the mill steps, tightening something. Lanterns are coming out of the trees below, more than anyone can count.',
      ['Pockets', 'Their powder\'s damp, their boilers wobble, and they\'ve had no tea for a week.'],
      ['Clarion', 'So they\'re weaker?'],
      ['Pockets', 'So they\'re FURIOUS.'],
      ['Nettle', 'Do we wake him?'],
      'They all look back at the barn. Through the door they can see Boxer, asleep, with a hen on him.',
      ['Tallow', 'Not yet. Every minute he sleeps is a minute he keeps.'],
      ['Quill', 'I ran the bell rope up here. We decide this time. Not that thing.'],
      ['Tallow', 'Then we hold. As long as we can. And then a bit longer.'],
    ],
    lines: [
      { on: (e) => e.type === 'start', say: ['Director Slate', 'Good evening! We\'ve come about the hill!'] },
      { on: (e) => e.type === 'crack' && e.prop.startsWith('mill'), say: ['Quill', 'Every one of those is a week\'s work! Get AWAY from her!'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 3 && !s.machine, say: ['Tallow', 'We can ring now. Or we can give him another minute.'], teaches: true },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 4 && !s.machine, say: ['Nettle', 'I\'m all right! I\'m fine! Let him sleep!'] },
      { on: (e, s) => e.type === 'turn' && e.side === 'fold' && s.round === 5 && !s.machine, say: ['Marrow', 'Still here.'] },
      { on: (e, s) => e.type === 'down' && !s.machine, say: ['Nettle', 'Don\'t you DARE ring it for me.'] },
      { on: (e) => e.type === 'bell' && e.rung, say: ['Quill', 'I\'m sorry, Boxer. I\'m sorry. We need you.'] },
      { on: (e) => e.type === 'bell' && !e.rung, say: ['Tallow', 'Nobody touched the rope. He heard us.'] },
      { on: (e) => e.type === 'arrived', say: ['Boxer', 'You should have called me.'] },
      { on: (e) => e.type === 'arrived', say: ['Tallow', 'We were trying not to.'] },
      { on: (e) => e.type === 'lever' && e.strain > 5, say: ['Quill', 'It\'s drinking him. There\'s a whole mill of light here, and it\'s drinking HIM!'] },
      { on: (e, s) => e.type === 'sluice' && s.farm.plan !== 'store', say: ['Quill', 'It\'s everybody\'s! So everybody\'s going to hold him up!'] },
      { on: (e, s) => e.type === 'sluice' && s.farm.plan === 'store', say: ['Quill', 'This is the worst night! This is what it\'s FOR!'] },
      { on: (e) => e.type === 'sluice', say: ['Boxer', 'Oh. That\'s warm.'] },
      { on: (e) => e.type === 'over' && e.result === 'won', say: ['Navvy', 'That\'s it. I\'m going into canals.'] },
      { on: (e, s) => e.type === 'over' && s.why === 'mill', say: ['Quill', 'Leave it. Leave it! Is anyone under it?'] },
    ],
    after: ({ goal }) => [
      'The Company is gone from the hill. Snow is falling through the light. The Thunderplough stands beside the mill like a tired animal beside a tree.',
      ...(goal.sluice ? [] : [
        ['Tallow', 'He\'s not waking. Quill, he\'s COLD. The fire\'s out and he\'s gone cold with it.'],
        ['Quill', 'Stand back from the mill.'],
        ['Hasp', 'I can\'t let you touch that, miss. It\'s not on the list.'],
        ['Quill', 'Then look the other way. It\'s what you\'re for.'],
        'She throws the lever. The light of the whole mill goes down the hill at once and into the harness. With a sound like ice on a pond, the mill cracks from top to bottom.',
      ]),
      ['Boxer', 'Did everyone get back?'],
      ['Tallow', 'Yes. Yes. Everyone.'],
      ['Boxer', 'Oh, Quill. Your mill.'],
      ['Quill', 'It\'s only a mill.'],
      'She looks at it for a while.',
      ['Quill', 'It\'s only a mill.'],
      'Animals are coming up the hill with lamps that have gone out. Gilt is with them. She looks at the crack, then at Boxer, then at Quill.',
      ['Augusta Gilt', 'I\'d have done the same. I want you to know that.'],
      ['Augusta Gilt', 'But they\'ll ask what happened, and they should be told properly. There ought to be an inquiry.'],
    ],
    glimpse: 'A mill with a crack down one side. The door at the bottom has a new lock on it. The queue is still there, in the snow, but it has stopped moving.',
    won: ['The hill is ours', 'It is still snowing. Down in the valley the last lanterns are going home by the shortest way.'],
    lost: {
      '': ['Back to the barn', 'The squad is carried down in the snow. The mill is still up there, and so is the night.'],
      mill: ['The mill comes down', 'Nobody was under it. Keep the tractors off it, and don\'t let a charge burn beside it.'],
      boxer: ['Boxer lets go', 'He gave what he had, and he hadn\'t slept long. Let him rest longer, or open the sluice.'],
      fire: ['The fire goes out', 'Too many were still on the hill when the furnace went cold. No more than 3 can be left.'],
    },
  },
};

/** Tractors go for the mill, whatever is in between. */
function toMill(state, unit, ways) {
  if (distance(unit.cell, MILL) === 1) return { type: 'smash', unit: unit.id, prop: millOf(state).id };
  if (!unit.moved) {
    const free = [...ways.reachable(state, unit).keys()].filter((c) => distance(c, MILL) === 1 && !active(state).some((u) => u.cell === c));
    if (free.length) return { type: 'move', unit: unit.id, to: free[0] };
  }
  return rollOn(state, unit, ways, [MILL]);
}
