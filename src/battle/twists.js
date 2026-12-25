// What makes one night on the rota different from the next. See night.js, which deals them out.
//   name, text   what the player is told      say    who grumbles about it as the battle starts: [[hero, line], ...]
//   foes         how much bigger (or smaller) the other side is than usual
//   light        { start, most }, instead of the usual 2 and 6
//   rough        how many more broken hexes the map has      behind   reinforcements come from behind the squad
//   fit(numbers, side)   someone's numbers, changed         weather   what the place does about it: see places/night.js
//   and any hook from missions.js. `goal` is where they keep what they remember.
import { around, distance } from './hex.js';
import { active, sheet, sideOf } from './units.js';

const IRON = 3, FALLS = 3, FAR = 3;
const isFoe = (side) => side === 'humans';

export const TWISTS = {
  fog: {
    name: 'Ground Fog', text: `Nobody, on either side, can hit further than ${FAR} hexes.`, weather: 'fog', foes: 1,
    fit: (s) => ({ reach: Math.min(s.reach, FAR) }),
    say: [['Quill', 'I can see my rivets leave. I can\'t see them arrive.'], ['Nettle', 'Good. Now they have to come and say it to my face.'], ['Marrow', 'It\'s a cloud. I\'ve sat in worse.']],
  },
  iron: {
    name: 'Iron Weather', text: `Scrap falls out of the sky. When you end your turn it lands on the striped hexes and takes ${IRON} from whoever is there, on either side.`, weather: 'embers', foes: 1.1,
    say: [['Pockets', 'It\'s raining spanners. This is the best night of my life.'], ['Tallow', 'Eyes up, everyone. Off the stripes.'], ['Boxer', 'It\'s only little bits.']],
    setUp(state, random) { state.goal.falls = aimed(state, random); },
    newRound(state, tell, random) { state.goal.falls = aimed(state, random); },
    squadDone(state, { say, hurt }) {
      const { falls } = state.goal, under = active(state).filter((u) => falls.includes(u.cell));
      state.goal.falls = [];
      for (const cell of falls) say('land', { cell });
      hurt(under.map((unit) => ({ unit, amount: IRON })), 'iron');
    },
    blast: (state, cell) => (state.goal.falls.includes(cell) ? IRON : 0),
    blastText: (state, name) => `Iron lands here when you end the turn. It takes ${IRON} from ${name}.`,
    signs: ({ goal, round }) => goal.falls.map((cell, i) => ({ id: `iron-${round}-${i}`, kind: 'doom', cell, cells: [cell] })),
    hint: (state) => (active(state, 'fold').some((u) => state.goal.falls.includes(u.cell)) ? 'Someone is on a striped hex. Iron lands there when you end the turn.' : state.round === 1 ? 'Iron lands on the striped hexes when you end the turn. It isn\'t fussy about sides.' : null),
  },
  pay: {
    name: 'Double Pay', text: 'Everyone against you has 2 more Nerve or Hold. Each one who leaves is worth 1 more Light.', foes: 0.95,
    fit: (s, side) => (isFoe(side) ? { hp: s.hp + 2 } : {}),
    gone(state, unit, { say }) {
      if (state.light >= state.lightMost) return;
      state.light++;
      say('light', { value: state.light });
    },
    say: [['Pockets', 'They\'re on double! I\'m on turnips!'], ['Nettle', 'Twice the money. Same knees.'], ['Clarion', 'I have never once been offered double.']],
  },
  moon: {
    name: 'Harvest Moon', text: 'You start with 5 Light. Everyone against you hits for 1 more.', light: { start: 5, most: 6 }, weather: 'moon', foes: 1.05,
    fit: (s, side) => (isFoe(side) ? { power: s.power + 1 } : {}),
    say: [['Clarion', 'Would you look at that moon. It\'s practically me.'], ['Tallow', 'The skull\'s wide awake. So is everybody else.'], ['Marrow', 'Bright. Hm.']],
  },
  oil: {
    name: 'Low Oil', text: 'You start with no Light, and can hold 4 at most.', light: { start: 0, most: 4 }, weather: 'dark', foes: 0.85,
    say: [['Tallow', 'There\'s a spoonful left. Make it a good spoonful.'], ['Boxer', 'I know where everything is. I think.'], ['Pockets', 'Whoever used the last of it, I\'d like it known that it was me.']],
  },
  mud: {
    name: 'Heavy Going', text: 'It has rained for a week. Broken ground is everywhere, and it takes 2 Stride to cross.', rough: 13, weather: 'rain', foes: 1.1,
    say: [['Nettle', 'What mud? Oh. YOU lot.'], ['Boxer', 'I\'ve lost a shoe. It\'s all right. I\'ve three.'], ['Quill', 'I waterproofed the gun. I did not waterproof the goose.']],
  },
  loose: {
    name: 'Loose Nerves', text: 'There are a lot more of them, but each has 2 less Nerve or Hold.', foes: 1.45,
    fit: (s, side) => (isFoe(side) ? { hp: Math.max(2, s.hp - 2) } : {}),
    say: [['Clarion', 'What a crowd! They\'ve all come to see ME!'], ['Marrow', 'Lots of them. Close together. Good.'], ['Boxer', 'They look worried. I\'m sorry they\'re worried.']],
  },
  frost: {
    name: 'Hard Frost', text: 'Everyone, on both sides, has 1 less Stride, but never less than 2.', weather: 'snow', foes: 1,
    fit: (s) => ({ stride: Math.min(s.stride, Math.max(2, s.stride - 1)) }),
    say: [['Nettle', 'I can\'t feel my feet. I can still use them.'], ['Quill', 'The trigger\'s frozen. I\'ve sat on it. We don\'t discuss it.'], ['Tallow', 'Small steps. Nobody gets left out in this.']],
  },
  coats: {
    name: 'Thick Coats', text: 'Everyone, on both sides, has 1 more Guard.', weather: 'snow', foes: 0.9,
    fit: (s) => ({ guard: s.guard + 1 }),
    say: [['Tallow', 'I grow mine. They had to queue for theirs.'], ['Pockets', 'This coat\'s got nine pockets. I\'m going to cry.'], ['Boxer', 'It\'s a blanket. It\'s got my name on it.']],
  },
  gate: {
    name: 'The Back Gate', text: 'Somebody left it open. Everyone who arrives later comes in behind you.', behind: true, foes: 0.95,
    say: [['Quill', 'I fixed that latch. I FIXED that latch.'], ['Nettle', 'Who was last through the back gate? Actually, don\'t answer that.'], ['Marrow', 'Something\'s behind us. It isn\'t hay.']],
  },
  bellies: {
    name: 'Full Bellies', text: 'Your squad has 3 more Grit each, and there are more people to spend it on.', foes: 1.25,
    fit: (s, side) => (isFoe(side) ? {} : { hp: s.hp + 3 }),
    say: [['Boxer', 'I had two suppers. I didn\'t know the second one was somebody\'s.'], ['Marrow', 'Four stomachs. All of them ready.'], ['Clarion', 'I may be too full to be magnificent. No. No, I\'m not.']],
  },
};

/** Where the iron lands next: by one of the squad, by one of the others, and somewhere on its own. */
function aimed(state, random) {
  const cells = new Set(), pick = (list) => list[Math.floor(random() * list.length)];
  const ground = (cell) => ['open', 'rough', 'step'].includes(state.terrain[cell]);
  for (const side of ['fold', 'humans']) {
    const them = active(state, side);
    if (!them.length) continue;
    const { cell } = pick(them);
    cells.add(random() < 0.6 ? cell : pick([cell, ...around(cell).filter(ground)]));
  }
  const middle = state.terrain.map((_, cell) => cell).filter((cell) => ground(cell) && !cells.has(cell) && active(state).some((u) => distance(u.cell, cell) <= 2));
  while (cells.size < FALLS && middle.length) cells.add(pick(middle));
  return [...cells];
}

/** Someone's numbers with tonight's twists laid over them, as a `fit` for units.js. `more` is laid on first. */
export function refit(unit, twists, more = {}) {
  let numbers = { ...sheet(unit), ...more };
  const fit = { ...unit.fit, ...more };
  for (const twist of twists) {
    const change = twist.fit?.(numbers, sideOf(unit)) ?? {};
    Object.assign(fit, change);
    numbers = { ...numbers, ...change };
  }
  return fit;
}
